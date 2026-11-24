/**
 * Superpowers: spectacular special moves, played one at a time when asked
 * for and only when switched on (`behavior.superpowers`). Asking without a
 * name plays one at random, and none comes round again until all have played.
 *
 * Anything real cuts one short: a turn ending, a failure, the agent needing
 * the user. Reduced motion never plays one.
 */
import type { Targets } from './expressions';
import type { BodyState, FlairContext, FlairHost, ParticleSpec, SpriteFrame } from './flair';
import type { PastimeStage } from './pastime-kit';
import type { Paint, SpriteKind } from './shapes';
import { jitter } from './physics';
import { RepeatTimers } from './repeat';
import { Spring, clamp, lerp } from './spring';
import type { SuperKit, SuperpowerDef } from './superpower-kit';
import { SUPERPOWERS } from './superpowers/index';

export { SUPERPOWERS } from './superpowers/index';
export type { SuperKit, SuperpowerDef } from './superpower-kit';

/** Every superpower's name, in the order the packs list them. */
export const SUPERPOWER_NAMES: readonly string[] = Object.keys(SUPERPOWERS);

/** What people see for a superpower: its plain-English title. An unknown id gives itself back. */
export function superpowerTitle(id: string): string {
  return SUPERPOWERS[id]?.title ?? id;
}

/**
 * The zoom to draw a superpower's camera at on an avatar `size` pixels wide,
 * when the moves were framed for one `stage` pixels wide (see
 * `behavior.superpowerStage`). A close-up is kept as framed. A pull-back on a
 * smaller avatar keeps the picture as big on screen as it was framed, but never
 * shrinks the avatar below its own size. A renderer applies this to
 * `frame.camera.zoom`.
 */
export function stageZoom(zoom: number, size: number, stage: number): number {
  if (!(zoom < 1) || !(size > 0) || !(stage > size)) return zoom;
  return Math.min(1, (zoom * stage) / size);
}

/**
 * How far through its beats a superpower is, `e` milliseconds in. For one
 * written at its present length that is simply `e / ms`. For one that has been
 * made longer, the beats marked `quick` pass at the speed they were written
 * for and everything else is slowed to fill the time.
 */
export function beatsAt(def: SuperpowerDef, e: number): number {
  // A move with no length is over as soon as it starts.
  if (!(def.ms > 0)) return 1;
  const script = def.scriptMs;
  if (!script || script <= 0 || script === def.ms) return clamp(e / def.ms, 0, 1);
  const quick = def.quick ?? NO_QUICK;
  let quickMs = 0;
  for (const [from, to] of quick) quickMs += Math.max(0, to - from) * script;
  const slowScript = script - quickMs;
  const slowReal = def.ms - quickMs;
  // Nothing sensible to stretch: play it evenly.
  if (slowScript <= 0 || slowReal <= 0) return clamp(e / def.ms, 0, 1);
  const stretch = slowReal / slowScript;
  let real = 0;
  let at = 0;
  for (const [from, to] of quick) {
    const slow = Math.max(0, from - at) * script * stretch;
    if (e <= real + slow) return clamp(at + (e - real) / (script * stretch), 0, 1);
    real += slow;
    const fast = Math.max(0, to - from) * script;
    if (e <= real + fast) return clamp(from + (e - real) / script, 0, 1);
    real += fast;
    at = to;
  }
  return clamp(at + (e - real) / (script * stretch), 0, 1);
}
const NO_QUICK: readonly (readonly [number, number])[] = [];

/** What a superpower asks of the body this frame, beyond what it draws. */
export interface SuperStage extends PastimeStage {
  tint: { paint: Paint; amount: number } | null;
  flash: number;
  size: number;
  fade: number;
  /** The eyes in another colour; null for their own. */
  eyes: Paint | null;
  /** Where the picture looks from; null for the plain view. */
  camera: { x: number; y: number; zoom: number; rot: number; cut?: boolean } | null;
}

const NOTHING: SuperStage = { mouth: null, head: null, tint: null, flash: 0, size: 1, fade: 1, eyes: null, camera: null };
const FREE = { x: 0, y: 0, vx: 0, vy: 0, gravity: 0, wobble: 0, wobbleRate: 0, scale0: 1, scale1: 1, rot0: 0, spin: 0 };

type Reach = { x: number; y: number; wx?: number; wy?: number };

interface Running {
  name: string;
  def: SuperpowerDef;
  since: number;
  /** The state it began in: needing the user afterwards ends it. */
  needed: boolean;
}

/** How quickly the camera glides to a new framing: critically damped, settled in about 0.35 s. */
const CAMERA_STIFFNESS = 160;
const CAMERA_DAMPING = 2 * Math.sqrt(CAMERA_STIFFNESS);

export class Superpowers {
  private current: Running | null = null;
  private stoppedAt: number | null = null;
  private readonly presence = new Spring(0, 320, 28);
  private seenAsk = 0;
  /** The ones not yet played this time round. */
  private bag: string[] = [];
  private last: string | null = null;
  private fired = new Set<string>();
  /** The timers behind `every`: one per call (see `RepeatTimers`). */
  private readonly timers = new RepeatTimers();
  private flip = 1;
  private started = false;
  private readonly out: SuperStage = { mouth: null, head: null, tint: null, flash: 0, size: 1, fade: 1, eyes: null, camera: null };
  private readonly view = { x: 0, y: 0, zoom: 1, rot: 0, cut: false };
  /** The stage while only the camera is still gliding home after a move. */
  private readonly coast: SuperStage = { mouth: null, head: null, tint: null, flash: 0, size: 1, fade: 1, eyes: null, camera: null };
  /**
   * The camera glides to where a move asks it to be instead of jumping: zoom
   * (as its logarithm, so pushing in and pulling back feel the same), pan and
   * lean, each critically damped and settled in about a third of a second. On
   * a small avatar sitting on a text box an instant cut reads as a glitch.
   */
  private readonly camZoom = new Spring(0, CAMERA_STIFFNESS, CAMERA_DAMPING);
  private readonly camX = new Spring(0, CAMERA_STIFFNESS, CAMERA_DAMPING);
  private readonly camRot = new Spring(0, CAMERA_STIFFNESS, CAMERA_DAMPING);
  /** What is left of the last jolt, in units of shake. */
  private trauma = 0;
  private readonly wash: { paint: Paint; amount: number } = { paint: 'paper', amount: 0 };

  constructor(private readonly host: FlairHost) {}

  /** The superpower playing now, if any. */
  get active(): string | null {
    return this.current?.name ?? null;
  }

  /** True on the one frame a superpower begins, so whatever else was playing can make way. */
  get justStarted(): boolean {
    return this.started;
  }

  /** Decide whether one starts, carries on or stops. Call once a frame. */
  update(ctx: FlairContext): void {
    const { view, now, still, config } = ctx;
    this.started = false;

    if (this.current && this.stoppedAt === null) {
      const over = now - this.current.since >= this.current.def.ms;
      const interrupted =
        still ||
        !config.behavior.superpowers ||
        // Something real happened after it began: that matters more.
        (view.reaction !== null && view.reactionSince > this.current.since && view.reaction !== 'poke' && view.reaction !== 'wake') ||
        (view.state === 'needs_input' && !this.current.needed) ||
        view.state === 'offline';
      if (over || interrupted) this.stoppedAt = Math.min(now, this.current.since + this.current.def.ms);
    }
    if (this.current && this.stoppedAt !== null && this.presence.value < 0.04) {
      this.current = null;
      this.stoppedAt = null;
    }

    const ask = view.superAsk;
    if (ask && ask.at !== this.seenAsk) {
      this.seenAsk = ask.at;
      // A request that sat unseen (the avatar was not being drawn) has gone stale.
      if (now - ask.at <= 4_000 && !still && config.behavior.superpowers && SUPERPOWER_NAMES.length > 0) {
        const name = ask.name !== null && Object.hasOwn(SUPERPOWERS, ask.name) ? ask.name : this.draw();
        const def = name === null ? undefined : SUPERPOWERS[name];
        if (name !== null && def) {
          this.current = { name, def, since: now, needed: view.state === 'needs_input' };
          this.stoppedAt = null;
          this.last = name;
          this.fired.clear();
          this.timers.reset(`superpower ${name}`);
          this.flip = 1;
          this.presence.value = 0;
          this.trauma = 0;
          for (const spring of [this.camZoom, this.camX, this.camRot]) {
            spring.value = 0;
            spring.velocity = 0;
            spring.target = 0;
          }
          this.started = true;
        }
      }
    }

    this.presence.target = this.current && this.stoppedAt === null ? 1 : 0;
    if (still) this.presence.snap();
    else this.presence.step(ctx.dt);
    // A jolt dies away in about a third of a second.
    this.trauma = still || !this.current ? 0 : this.trauma * Math.exp(-9 * ctx.dt);
    if (this.trauma < 0.05) this.trauma = 0;
  }

  /** The next one at random: every one plays before any plays twice, and never the same one twice running. */
  private draw(): string | null {
    if (this.bag.length === 0) this.bag = [...SUPERPOWER_NAMES];
    if (this.bag.length === 0) return null;
    let index = Math.floor(this.host.random() * this.bag.length);
    if (this.bag[index] === this.last && this.bag.length > 1) index = (index + 1) % this.bag.length;
    const [name] = this.bag.splice(index, 1);
    return name ?? null;
  }

  /**
   * After a move, the camera keeps gliding home on its own rather than
   * snapping back the moment the move lets go.
   */
  private homeward(ctx: FlairContext): SuperStage {
    const springs = [this.camZoom, this.camX, this.camRot];
    if (springs.every((spring) => spring.value === 0 && spring.velocity === 0)) return NOTHING;
    for (const spring of springs) {
      spring.target = 0;
      if (ctx.still) spring.snap();
      else spring.step(ctx.dt);
    }
    if (springs.every((spring) => spring.value === 0 && spring.velocity === 0)) return NOTHING;
    const view = this.view;
    view.zoom = Math.exp(this.camZoom.value);
    view.x = this.camX.value;
    view.y = 0;
    view.rot = this.camRot.value;
    view.cut = false;
    const coast = this.coast;
    coast.camera = view;
    return coast;
  }

  /** What it does to the face and body. */
  pose(p: Targets, ctx: FlairContext): void {
    const current = this.current;
    if (!current) return;
    const e = (this.stoppedAt ?? ctx.now) - current.since;
    const k = clamp(this.presence.value, 0, 1);
    current.def.pose(p, { q: beatsAt(current.def, e), e, v: '', k, mood: 'easy', ctx });
  }

  /** Put its drawings in the frame and say what the body, mouth and head do. */
  stage(ctx: FlairContext, body: BodyState, held: SpriteFrame[], hands: Reach[], backdrop: SpriteFrame[], top: SpriteFrame[]): SuperStage {
    const current = this.current;
    const out = clamp(this.presence.value, 0, 1.15);
    if (!current || out < 0.02) return this.homeward(ctx);
    const { now, config } = ctx;
    const emotes = config.behavior.emotes;
    const live = this.stoppedAt === null;
    const e = (this.stoppedAt ?? now) - current.since;
    const q = beatsAt(current.def, e);
    const k = clamp(out, 0, 1);
    const size = config.look.propScale * out;
    const result = this.out;
    result.mouth = null;
    result.head = null;
    result.tint = null;
    result.flash = 0;
    result.size = 1;
    result.fade = 1;
    result.eyes = null;
    result.camera = null;
    let zoom = 1;
    let lookX = 0;
    let tilt = 0;
    let shake = 0;
    let cutNow = false;
    this.timers.frame();

    const spawn =(particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void =>
      this.host.spawn({
        ...FREE,
        born: now,
        ...particle,
        x: body.x + (particle.x ?? 0),
        y: body.y + (particle.y ?? 0),
        floor: particle.floor === undefined ? undefined : body.y + particle.floor,
      });
    const shout: SuperKit['shout'] = (text, x, y, rot, tone = 'paper', scale = 1.25, life = 1_000) => {
      if (!emotes.sfx) return;
      spawn({ kind: 'sfx', text, tone, life, x, y, vy: -5, scale0: scale, scale1: scale * 1.14, rot0: rot });
    };
    const kit: SuperKit = {
      q,
      e,
      v: '',
      out,
      mood: 'easy',
      now,
      live,
      size,
      body,
      config,
      emotes,
      put: (kind, x, y, rot, scale = 1, opacity = 1, sx) =>
        void held.push({ kind, x: body.x + x * k, y: body.y + lerp(8, y, k), scale: scale * size, sx, rot, opacity }),
      hand: (x, y, wx, wy) => void hands.push({ x, y, wx, wy }),
      once: (name, when) => {
        if (!live || q < when || this.fired.has(name)) return false;
        this.fired.add(name);
        return true;
      },
      every: (ms, id) => {
        if (!this.timers.due(ms, now, live, id)) return false;
        this.flip = -this.flip;
        return true;
      },
      flip: () => this.flip,
      spawn,
      letter: (text, x, y, rot) => shout(text, x, y, rot, 'paper', 1, 1_000),
      sweat: () => {
        if (emotes.sweat) spawn({ kind: 'drop', life: 800, x: 21, y: -14, vy: 14, scale0: 1, scale1: 1.1 });
      },
      tear: () => {
        const eye = body.eyes[this.flip > 0 ? 1 : 0];
        spawn({ kind: 'drop', life: 700, x: eye.x, y: eye.y + 6, vy: 16, gravity: 30, scale0: 0.6, scale1: 0.7 });
      },
      random: () => this.host.random(),
      back: (kind: SpriteKind, x, y, rot = 0, scale = 1, opacity = 1, sx) =>
        void backdrop.push({ kind, x: body.x + x, y: body.y + y, scale, sx, rot, opacity: opacity * k }),
      front: (kind: SpriteKind, x, y, rot = 0, scale = 1, opacity = 1, sx) =>
        void top.push({ kind, x: body.x + x, y: body.y + y, scale, sx, rot, opacity: opacity * k }),
      tint: (paint, amount) => {
        this.wash.paint = paint;
        this.wash.amount = clamp(amount, 0, 1) * k;
        result.tint = this.wash;
      },
      flash: (amount) => {
        result.flash = Math.max(result.flash, clamp(amount, 0, 1));
      },
      grow: (factor) => {
        // Eased by presence, so it grows into the size and comes back out of it.
        result.size = lerp(1, clamp(factor, 0.05, 6), k);
      },
      fade: (opacity) => {
        result.fade = lerp(1, clamp(opacity, 0, 1), k);
      },
      eyes: (paint) => {
        // Not while the move is still easing in or already easing out.
        if (k > 0.5) result.eyes = paint;
      },
      // `y` is not used any more: the ground stays on the host's ledge.
      camera: (z, x = 0, _y = 0, lean = 0) => {
        zoom = clamp(z, 0.25, 4);
        lookX = x;
        tilt = lean;
      },
      cut: () => {
        if (live) cutNow = true;
      },
      shake: (amount) => {
        shake = Math.max(shake, clamp(amount, 0, 30));
      },
      jolt: (amount) => {
        if (live) this.trauma = Math.max(this.trauma, clamp(amount, 0, 30));
      },
      shout,
    };
    const stage = current.def.stage(kit);
    // The camera eases in and out with the move; a shake rides on top of it.
    const rumble = (shake + this.trauma) * k;
    this.camZoom.target = Math.log(lerp(1, zoom, k));
    this.camX.target = lookX * k;
    this.camRot.target = tilt * k;
    const glide = (spring: Spring): number => (ctx.still || cutNow ? spring.snap() : spring.step(ctx.dt));
    const logZoom = glide(this.camZoom);
    const panX = glide(this.camX);
    const lean = glide(this.camRot);
    if (logZoom !== 0 || panX !== 0 || lean !== 0 || rumble > 0.01) {
      const view = this.view;
      view.zoom = Math.exp(logZoom);
      view.x = panX + (rumble > 0 ? jitter(now, 1) * rumble : 0);
      // Up and down is only the shake: the ground stays put (see `Frame.camera`).
      view.y = rumble > 0 ? jitter(now, 2) * rumble : 0;
      view.rot = lean;
      view.cut = cutNow;
      result.camera = view;
    }
    if (stage) {
      result.mouth = stage.mouth;
      result.head = stage.head;
    }
    return result;
  }
}
