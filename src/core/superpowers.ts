/**
 * Superpowers: spectacular special moves, played one at a time when asked
 * for and only when switched on (`behavior.superpowers`). Asking without a
 * name plays one at random, and none comes round again until all have played.
 *
 * Anything real cuts one short: a turn ending, a failure, the agent needing
 * the user. Reduced motion never plays one. Asking for one while another is
 * playing stops that one and plays the new one as the old fades, the camera
 * gliding from one framing to the next.
 *
 * The moves themselves are most of the library's code, so they are not part
 * of it until they are wanted: the first time `behavior.superpowers` is on,
 * they are fetched (`loadSuperpowers`), and a request made meanwhile waits
 * for them.
 */
import type { AvatarConfig } from './config';
import type { Targets } from './expressions';
import type { BodyState, FlairContext, FlairHost, ParticleSpec, SpriteFrame } from './flair';
import type { PastimeStage } from './pastime-kit';
import { registerSprites, type Paint, type Shape, type SpriteKind } from './shapes';
import { jitter } from './physics';
import { RepeatTimers } from './repeat';
import { Spring, clamp, lerp } from './spring';
import type { Costume, SuperKit, SuperpowerDef } from './superpower-kit';

export type { Costume, SuperKit, SuperpowerDef } from './superpower-kit';

/** What the superpowers bring: every move, and every drawing they use. */
export interface SuperpowerLibrary {
  moves: Readonly<Record<string, SuperpowerDef>>;
  sprites: Readonly<Record<string, readonly Shape[]>>;
}

/**
 * Every superpower that has been loaded, by name. Empty until
 * `loadSuperpowers` has finished or `registerSuperpowers` was called; read
 * it when you need it rather than copying it at start-up.
 */
export const SUPERPOWERS: Record<string, SuperpowerDef> = {};

const names: string[] = [];
/** The name of every superpower that has been loaded, in the order the packs list them. Empty until they are. */
export const SUPERPOWER_NAMES: readonly string[] = names;

/** How many of the moves came from packs (`registerPack`). They do not stand in for the built-in library, which is still fetched. */
let packMoves = 0;

/** Whether the superpowers are here to be played. */
export function superpowersLoaded(): boolean {
  return names.length > packMoves;
}

/** Add a pack's moves (`registerPack` calls this), counted apart so the built-in library is still fetched when wanted. */
export function registerPackSuperpowers(moves: Readonly<Record<string, SuperpowerDef>>): void {
  const before = names.length;
  registerSuperpowers({ moves, sprites: {} });
  packMoves += names.length - before;
}

/**
 * Make these superpowers available: the moves, and the drawings they use. A
 * name already there keeps the move it has. `loadSuperpowers` calls this
 * with the built-in library; call it yourself with `SUPERPOWER_LIBRARY` from
 * `maru-kit/superpowers` to carry them in your own bundle from the start.
 */
export function registerSuperpowers(library: SuperpowerLibrary): void {
  if (library === null || typeof library !== 'object') return;
  if (library.sprites !== null && typeof library.sprites === 'object') registerSprites(library.sprites);
  const moves = library.moves;
  if (moves === null || typeof moves !== 'object') return;
  for (const name of Object.keys(moves)) {
    const def = moves[name];
    if (!def || Object.hasOwn(SUPERPOWERS, name)) continue;
    SUPERPOWERS[name] = def;
    names.push(name);
  }
}

let loading: Promise<void> | null = null;

/**
 * Fetch the built-in superpowers, once. It happens by itself the first time
 * an avatar with `behavior.superpowers` on is drawn; call it earlier (when
 * the setting is switched on, say) to have them ready before the first one
 * is asked for. A fetch that failed is tried again the next time this is
 * called.
 */
export function loadSuperpowers(): Promise<void> {
  if (superpowersLoaded()) return Promise.resolve();
  loading ??= import('./superpowers/library').then(
    (module) => registerSuperpowers(module.SUPERPOWER_LIBRARY),
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** Whether an avatar has already asked for them: it asks once, and a failure is reported once. */
let fetched = false;

function fetchOnce(): void {
  if (fetched) return;
  fetched = true;
  loadSuperpowers().catch((error: unknown) => {
    if (typeof console !== 'undefined') console.error('[maru] the superpowers could not be loaded:', error);
  });
}

/** A request waits this long for the superpowers to arrive before it is forgotten. */
const LOAD_WAIT_MS = 15_000;
/** A request that sat unseen this long (the avatar was not being drawn) has gone stale. */
const STALE_ASK_MS = 4_000;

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

/** A request made while another move was playing, held until that move has faded. */
interface Queued {
  name: string;
  /** Drawn at random rather than asked for by name, so it goes back in the bag if it is dropped. */
  drawn: boolean;
  /** When it was asked for. */
  at: number;
}

/** What the kit's functions read for the frame being staged, beyond the kit's own data. */
interface Staged {
  k: number;
  held: SpriteFrame[];
  hands: Reach[];
  backdrop: SpriteFrame[];
  top: SpriteFrame[];
  zoom: number;
  lookX: number;
  tilt: number;
  shake: number;
  cutNow: boolean;
}

/** Whether a camera spring is back at rest: no offset and no speed. */
function atRest(spring: Spring): boolean {
  return spring.value === 0 && spring.velocity === 0;
}

/** Puts a camera spring back at rest, as a move starting from nothing finds it. */
function resetSpring(spring: Spring): void {
  spring.value = 0;
  spring.velocity = 0;
  spring.target = 0;
}

/** Eases one camera spring back to rest, snapping at once when motion is reduced. */
function glideHome(spring: Spring, ctx: FlairContext): void {
  spring.target = 0;
  if (ctx.still) spring.snap();
  else spring.step(ctx.dt);
}

/** How quickly the camera glides to a new framing: critically damped, settled in about 0.35 s. */
const CAMERA_STIFFNESS = 160;
const CAMERA_DAMPING = 2 * Math.sqrt(CAMERA_STIFFNESS);

export class Superpowers {
  private current: Running | null = null;
  private stoppedAt: number | null = null;
  private readonly presence = new Spring(0, 320, 28);
  /** The last request handled, by identity: two made in the same millisecond are still two. */
  private seenAsk: object | null = null;
  /** The request that had to wait for the superpowers to be fetched. */
  private waitedAsk: object | null = null;
  /** The ones not yet played this time round. */
  private bag: string[] = [];
  /** The request held while the move playing now fades out. Only the latest is kept. */
  private queued: Queued | null = null;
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
  /** The frame being staged, as the kit's functions read it. `stage` sets it at the top of every frame. */
  private readonly staged: Staged = { k: 0, held: [], hands: [], backdrop: [], top: [], zoom: 1, lookX: 0, tilt: 0, shake: 0, cutNow: false };
  /** The one kit handed to every move: its functions are made once and its data is refreshed each frame. */
  private kit: SuperKit | null = null;

  constructor(private readonly host: FlairHost) {}

  /** The superpower playing now, if any. */
  get active(): string | null {
    return this.current?.name ?? null;
  }

  /** What the move playing now dresses it in, or null: no move, or one played bare. */
  get costume(): Costume | null {
    return this.current?.def.costume ?? null;
  }

  /** True on the one frame a superpower begins, so whatever else was playing can make way. */
  get justStarted(): boolean {
    return this.started;
  }

  /**
   * Decide whether one starts, carries on or stops. Call once a frame. A
   * request made while one is playing waits until that one has faded.
   */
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
      this.playQueued(ctx);
    }

    const wanted = config.behavior.superpowers && !still;
    // Switched on and not here yet: fetch them, so the first one asked for can play.
    if (wanted && !superpowersLoaded()) fetchOnce();

    const ask = view.superAsk;
    // A request made while they are on their way waits for them, for a while.
    const waiting = ask !== null && ask !== this.seenAsk && wanted && !superpowersLoaded() && now - ask.at <= LOAD_WAIT_MS;
    if (waiting) this.waitedAsk = ask;
    if (ask && ask !== this.seenAsk && !waiting) {
      this.seenAsk = ask;
      // A request that sat unseen (the avatar was not being drawn) has gone stale.
      const fresh = now - ask.at <= (this.waitedAsk === ask ? LOAD_WAIT_MS : STALE_ASK_MS);
      if (fresh && wanted && superpowersLoaded()) {
        const asked = ask.name !== null && Object.hasOwn(SUPERPOWERS, ask.name) ? ask.name : null;
        if (this.current) {
          // What is playing stops the usual way, and this request waits for it to fade.
          this.stoppedAt ??= Math.min(now, this.current.since + this.current.def.ms);
          this.hold(asked, ask.at);
        } else {
          const name = asked ?? this.draw();
          const def = name === null ? undefined : SUPERPOWERS[name];
          if (name !== null && def) this.begin(name, def, now, view.state === 'needs_input', false);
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

  /**
   * Starts a move. One asked for on its own starts from rest, camera and all.
   * One held back keeps the camera where it is, so it glides from the old
   * framing to its own.
   */
  private begin(name: string, def: SuperpowerDef, now: number, needed: boolean, fromQueue: boolean): void {
    this.current = { name, def, since: now, needed };
    this.stoppedAt = null;
    this.last = name;
    this.fired.clear();
    this.timers.reset(`superpower ${name}`);
    this.flip = 1;
    this.presence.value = 0;
    this.trauma = 0;
    if (fromQueue) {
      // Only the targets: the first frame of the move sets them, and the springs carry on from where they are.
      this.camZoom.target = 0;
      this.camX.target = 0;
      this.camRot.target = 0;
    } else {
      resetSpring(this.camZoom);
      resetSpring(this.camX);
      resetSpring(this.camRot);
    }
    this.started = true;
  }

  /**
   * Holds a request made while a move is playing, until that move has faded.
   * The one held before is given up for this one: only the latest is kept.
   */
  private hold(asked: string | null, at: number): void {
    if (this.queued) this.release(this.queued);
    const name = asked ?? this.draw();
    this.queued = name === null ? null : { name, drawn: asked === null, at };
  }

  /**
   * Gives a move that was drawn at random back to the bag when its request is
   * dropped or replaced: it has still to play this round.
   */
  private release(queued: Queued): void {
    if (queued.drawn) this.bag.push(queued.name);
  }

  /**
   * Starts the held request once the move before it has faded away, unless
   * superpowers have been switched off or stilled, the request has gone stale,
   * or something real has come up since it was made.
   */
  private playQueued(ctx: FlairContext): void {
    const queued = this.queued;
    if (!queued) return;
    this.queued = null;
    const { view, now, still, config } = ctx;
    const dropped =
      still ||
      !config.behavior.superpowers ||
      now - queued.at > STALE_ASK_MS ||
      (view.reaction !== null && view.reactionSince > queued.at && view.reaction !== 'poke' && view.reaction !== 'wake') ||
      view.state === 'needs_input' ||
      view.state === 'offline';
    const def = SUPERPOWERS[queued.name];
    if (dropped || !def) {
      this.release(queued);
      return;
    }
    this.begin(queued.name, def, now, false, true);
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
    if (atRest(this.camZoom) && atRest(this.camX) && atRest(this.camRot)) return NOTHING;
    glideHome(this.camZoom, ctx);
    glideHome(this.camX, ctx);
    glideHome(this.camRot, ctx);
    if (atRest(this.camZoom) && atRest(this.camX) && atRest(this.camRot)) return NOTHING;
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
    const staged = this.staged;
    staged.k = k;
    staged.held = held;
    staged.hands = hands;
    staged.backdrop = backdrop;
    staged.top = top;
    staged.zoom = 1;
    staged.lookX = 0;
    staged.tilt = 0;
    staged.shake = 0;
    staged.cutNow = false;
    this.timers.frame();

    // The one kit serves every frame: its data is refreshed here before any move reads it.
    const kit = this.kit ?? (this.kit = this.buildKit(body, config));
    kit.q = q;
    kit.e = e;
    kit.v = '';
    kit.out = out;
    kit.mood = 'easy';
    kit.now = now;
    kit.live = live;
    kit.size = size;
    kit.body = body;
    kit.config = config;
    kit.emotes = emotes;
    const stage = current.def.stage(kit);
    // The camera eases in and out with the move; a shake rides on top of it.
    const rumble = (staged.shake + this.trauma) * k;
    this.camZoom.target = Math.log(lerp(1, staged.zoom, k));
    this.camX.target = staged.lookX * k;
    this.camRot.target = staged.tilt * k;
    const glide = (spring: Spring): number => (ctx.still || staged.cutNow ? spring.snap() : spring.step(ctx.dt));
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
      view.cut = staged.cutNow;
      result.camera = view;
    }
    if (stage) {
      result.mouth = stage.mouth;
      result.head = stage.head;
    }
    return result;
  }

  /**
   * The kit every move is handed. Its functions read the frame from `staged`
   * and the kit's own data, which `stage` refreshes each frame, so they never
   * see a stale value and nothing is allocated per frame to make them.
   */
  private buildKit(body: BodyState, config: AvatarConfig): SuperKit {
    const staged = this.staged;
    const result = this.out;
    const spawn = (particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void =>
      this.host.spawn({
        ...FREE,
        born: kit.now,
        ...particle,
        x: kit.body.x + (particle.x ?? 0),
        y: kit.body.y + (particle.y ?? 0),
        floor: particle.floor === undefined ? undefined : kit.body.y + particle.floor,
      });
    const shout: SuperKit['shout'] = (text, x, y, rot, tone = 'paper', scale = 1.25, life = 1_000) => {
      if (!kit.emotes.sfx) return;
      spawn({ kind: 'sfx', text, tone, life, x, y, vy: -5, scale0: scale, scale1: scale * 1.14, rot0: rot });
    };
    const kit: SuperKit = {
      q: 0,
      e: 0,
      v: '',
      out: 0,
      mood: 'easy',
      now: 0,
      live: false,
      size: 1,
      body,
      config,
      emotes: config.behavior.emotes,
      put: (kind, x, y, rot, scale = 1, opacity = 1, sx) =>
        void staged.held.push({ kind: kind as SpriteKind, x: kit.body.x + x * staged.k, y: kit.body.y + lerp(8, y, staged.k), scale: scale * kit.size, sx, rot, opacity }),
      hand: (x, y, wx, wy) => void staged.hands.push({ x, y, wx, wy }),
      draw: (sprite) => void staged.held.push(sprite),
      ripple: (at, from, to, strength, life) => this.host.ripple(at, from, to, strength, life),
      emit: (particle) => this.host.spawn(particle),
      once: (name, when) => {
        if (!kit.live || kit.q < when || this.fired.has(name)) return false;
        this.fired.add(name);
        return true;
      },
      every: (ms, id) => {
        if (!this.timers.due(ms, kit.now, kit.live, id)) return false;
        this.flip = -this.flip;
        return true;
      },
      flip: () => this.flip,
      spawn,
      letter: (text, x, y, rot) => shout(text, x, y, rot, 'paper', 1, 1_000),
      sweat: () => {
        if (kit.emotes.sweat) spawn({ kind: 'drop', life: 800, x: 21, y: -14, vy: 14, scale0: 1, scale1: 1.1 });
      },
      tear: () => {
        const eye = kit.body.eyes[this.flip > 0 ? 1 : 0];
        spawn({ kind: 'drop', life: 700, x: eye.x, y: eye.y + 6, vy: 16, gravity: 30, scale0: 0.6, scale1: 0.7 });
      },
      random: () => this.host.random(),
      back: (kind: SpriteKind, x, y, rot = 0, scale = 1, opacity = 1, sx) =>
        void staged.backdrop.push({ kind, x: kit.body.x + x, y: kit.body.y + y, scale, sx, rot, opacity: opacity * staged.k }),
      front: (kind: SpriteKind, x, y, rot = 0, scale = 1, opacity = 1, sx) =>
        void staged.top.push({ kind, x: kit.body.x + x, y: kit.body.y + y, scale, sx, rot, opacity: opacity * staged.k }),
      tint: (paint, amount) => {
        this.wash.paint = paint;
        this.wash.amount = clamp(amount, 0, 1) * staged.k;
        result.tint = this.wash;
      },
      flash: (amount) => {
        result.flash = Math.max(result.flash, clamp(amount, 0, 1));
      },
      grow: (factor) => {
        // Eased by presence, so it grows into the size and comes back out of it.
        result.size = lerp(1, clamp(factor, 0.05, 6), staged.k);
      },
      fade: (opacity) => {
        result.fade = lerp(1, clamp(opacity, 0, 1), staged.k);
      },
      eyes: (paint) => {
        // Not while the move is still easing in or already easing out.
        if (staged.k > 0.5) result.eyes = paint;
      },
      // `y` is not used any more: the ground stays on the host's ledge.
      camera: (z, x = 0, _y = 0, lean = 0) => {
        staged.zoom = clamp(z, 0.25, 4);
        staged.lookX = x;
        staged.tilt = lean;
      },
      cut: () => {
        if (kit.live) staged.cutNow = true;
      },
      shake: (amount) => {
        staged.shake = Math.max(staged.shake, clamp(amount, 0, 30));
      },
      jolt: (amount) => {
        if (kit.live) this.trauma = Math.max(this.trauma, clamp(amount, 0, 30));
      },
      shout,
    };
    return kit;
  }
}
