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
import { Spring, clamp, lerp } from './spring';
import type { SuperKit, SuperpowerDef } from './superpower-kit';
import { SUPERPOWERS } from './superpowers/index';

export { SUPERPOWERS } from './superpowers/index';
export type { SuperKit, SuperpowerDef } from './superpower-kit';

/** Every superpower's name, in the order the packs list them. */
export const SUPERPOWER_NAMES: readonly string[] = Object.keys(SUPERPOWERS);

/** What a superpower asks of the body this frame, beyond what it draws. */
export interface SuperStage extends PastimeStage {
  tint: { paint: Paint; amount: number } | null;
  flash: number;
  size: number;
  fade: number;
}

const NOTHING: SuperStage = { mouth: null, head: null, tint: null, flash: 0, size: 1, fade: 1 };
const FREE = { x: 0, y: 0, vx: 0, vy: 0, gravity: 0, wobble: 0, wobbleRate: 0, scale0: 1, scale1: 1, rot0: 0, spin: 0 };

type Reach = { x: number; y: number; wx?: number; wy?: number };

interface Running {
  name: string;
  def: SuperpowerDef;
  since: number;
  /** The state it began in: needing the user afterwards ends it. */
  needed: boolean;
}

export class Superpowers {
  private current: Running | null = null;
  private stoppedAt: number | null = null;
  private readonly presence = new Spring(0, 320, 28);
  private seenAsk = 0;
  /** The ones not yet played this time round. */
  private bag: string[] = [];
  private last: string | null = null;
  private fired = new Set<string>();
  private nextTickAt = 0;
  private flip = 1;
  private started = false;
  private readonly out: SuperStage = { mouth: null, head: null, tint: null, flash: 0, size: 1, fade: 1 };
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
          this.nextTickAt = now;
          this.flip = 1;
          this.presence.value = 0;
          this.started = true;
        }
      }
    }

    this.presence.target = this.current && this.stoppedAt === null ? 1 : 0;
    if (still) this.presence.snap();
    else this.presence.step(ctx.dt);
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

  /** What it does to the face and body. */
  pose(p: Targets, ctx: FlairContext): void {
    const current = this.current;
    if (!current) return;
    const e = (this.stoppedAt ?? ctx.now) - current.since;
    const k = clamp(this.presence.value, 0, 1);
    current.def.pose(p, { q: clamp(e / current.def.ms, 0, 1), e, v: '', k, mood: 'easy', ctx });
  }

  /** Put its drawings in the frame and say what the body, mouth and head do. */
  stage(ctx: FlairContext, body: BodyState, held: SpriteFrame[], hands: Reach[], backdrop: SpriteFrame[], top: SpriteFrame[]): SuperStage {
    const current = this.current;
    const out = clamp(this.presence.value, 0, 1.15);
    if (!current || out < 0.02) return NOTHING;
    const { now, config } = ctx;
    const emotes = config.behavior.emotes;
    const live = this.stoppedAt === null;
    const e = (this.stoppedAt ?? now) - current.since;
    const q = clamp(e / current.def.ms, 0, 1);
    const k = clamp(out, 0, 1);
    const size = config.look.propScale * out;
    const result = this.out;
    result.mouth = null;
    result.head = null;
    result.tint = null;
    result.flash = 0;
    result.size = 1;
    result.fade = 1;

    const spawn = (particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void =>
      this.host.spawn({ ...FREE, born: now, ...particle, x: body.x + (particle.x ?? 0), y: body.y + (particle.y ?? 0) });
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
      every: (ms) => {
        if (!live || now < this.nextTickAt) return false;
        this.nextTickAt = now + ms;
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
      shout,
    };
    const stage = current.def.stage(kit);
    if (stage) {
      result.mouth = stage.mouth;
      result.head = stage.head;
    }
    return result;
  }
}
