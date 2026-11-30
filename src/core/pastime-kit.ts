/**
 * What a pastime is made of. A pastime written against this kit lives in a
 * file of its own under `pastimes/` and is registered in `pastimes/index.ts`;
 * one from a pack is registered with `registerPastimes` or `registerPack`.
 *
 * A pastime is a short story. It runs for `ms`, turns out one of several
 * ways (`versions`), and is drawn by two functions called every frame:
 * `pose` shapes the face and body, `stage` places props and hands and fires
 * one-shot effects.
 */
import type { AvatarConfig, AvatarEmotes } from './config';
import type { EmotionId, PastimeMood } from './events';
import type { Targets } from './expressions';
import type { BodyState, FlairContext, ParticleSpec, SpriteFrame } from './flair';
import type { DayPart, LifeMood } from './life';
import type { SpriteKind } from './shapes';
import { smoothstep } from './spring';

/** One way a pastime can turn out, and the feelings that fit that outcome. */
export interface PastimeVersion {
  name: string;
  /** How it may feel about it afterwards: built-in feelings, or ones a pack registered. One is picked at random each time. */
  feelings: readonly EmotionId[];
  /** How often it is picked, relative to the others. Default 1. */
  weight?: number;
}

export interface PastimeStage {
  /**
   * Mouth: how open (0..1), how wide a grin (0..1) and, optionally, how
   * lopsided (-1..1, positive lifts the corner on the side it is looking
   * towards: a smirk), or null to leave it alone.
   */
  mouth: [number, number] | [number, number, number] | null;
  /** Something to wear on its head for the moment. */
  head: SpriteKind | null;
}

/** 0 outside `a..d`, 1 across `b..c`, eased between. The basic beat of a pastime. */
export const bell = (q: number, a: number, b: number, c: number, d: number): number =>
  smoothstep(a, b, q) * (1 - smoothstep(c, d, q));

/** Where its mouth is, near enough, in body units. */
export const MOUTH = { x: 0, y: 11.6 };

/** Where it is in the pastime, for `pose`. The same object every frame, filled in again: do not keep it. */
export interface PoseMoment {
  /** 0..1 through the pastime. */
  q: number;
  /** Milliseconds since it began. */
  e: number;
  /** The version playing: how this one turns out. */
  v: string;
  /** 0..1: how present the pastime is. It eases in at the start and out at the end; scale every effect by it. */
  k: number;
  mood: PastimeMood;
  ctx: FlairContext;
}

/**
 * Everything `stage` needs. Positions are in body units, relative to the
 * body's centre; +x is right, +y is down. The same object every frame, filled
 * in again: do not keep it, or its functions, for later.
 */
export interface StageKit {
  q: number;
  e: number;
  v: string;
  /** 0..1.15: presence, with a little overshoot as things come out. */
  out: number;
  mood: PastimeMood;
  now: number;
  /** False once it has been told to stop and is putting things away: fire nothing new. */
  live: boolean;
  /** The size props are drawn at: the prop scale times presence. */
  size: number;
  body: BodyState;
  config: AvatarConfig;
  /** Which emotes are switched on. Check before spawning a symbol of that kind. */
  emotes: AvatarEmotes;
  /** Draw a prop: a built-in drawing, or one a pack registered. It comes out from behind the body and goes back the same way. */
  put(kind: SpriteKind | (string & {}), x: number, y: number, rot: number, scale?: number, opacity?: number, sx?: number): void;
  /**
   * Draw a prop exactly as given: where it is in the avatar's own coordinates
   * (add `body.x` and `body.y` to place it on the body), at its own size and
   * opacity, not brought out and put away as `put` does. For what stays out
   * in the world: a puddle, a kite on its string, a beam of light.
   */
  draw(sprite: SpriteFrame): void;
  /** Put a hand somewhere, usually on what it is holding. `wx`, `wy` wiggle it. */
  hand(x: number, y: number, wx?: number, wy?: number): void;
  /** True exactly once, the first frame `q` has passed `when`. For one-shot effects. */
  once(name: string, when: number): boolean;
  /**
   * True at most once every `ms`. For steam, drips, anything that repeats.
   * Each call keeps its own timer, so several can run at once. Name the timer
   * with `id` when the interval changes over time (`every(lerp(150, 45, k), 'volley')`)
   * or when calls sharing an interval are made only on some frames; unnamed,
   * a call is known by its interval and its order among such calls.
   */
  every(ms: number, id?: string): boolean;
  /** Alternates between -1 and 1 each time `every` fires. */
  flip(): number;
  /** Let a particle go: it drifts and fades by itself. `x`, `y` are relative to the body. */
  spawn(particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void;
  /** A lettered sound effect. Does nothing when lettering is switched off. */
  letter(text: string, x: number, y: number, rot: number): void;
  /** A sweat drop by its temple. */
  sweat(): void;
  /** A tear from one eye. */
  tear(): void;
  /** A ripple through the soft body: from one side (`from`, -1..1) to the other (`to`), `strength` 0..1, over `life` ms, starting at `at`. */
  ripple(at: number, from: number, to: number, strength: number, life: number): void;
  /** Let a particle go exactly as given: in the avatar's own coordinates, born when it says. `spawn` places one on the body instead. */
  emit(particle: ParticleSpec): void;
  /** 0..1, from the avatar's own source of chance. Never use Math.random. */
  random(): number;
}

export interface PastimeDef {
  /** How long it takes, in an easy mood. */
  ms: number;
  /** The ways it can turn out. The first is the one where things go well. */
  versions: readonly PastimeVersion[];
  /** What it suits: 1 is neutral, more makes it likelier then, 0 rules it out. */
  leans?: Partial<Record<DayPart | Exclude<LifeMood, 'content'>, number>>;
  /** Times of day when it may be how it says hello. */
  greets?: readonly DayPart[];
  /** Shape the face and body for this moment. Called every frame. */
  pose(p: Targets, at: PoseMoment): void;
  /** Place props and hands, fire effects, and say what the mouth does. Called every frame. */
  stage(kit: StageKit): PastimeStage | null;
  /**
   * What finishing it well does for its inner life: how far it eases fatigue
   * and stress toward nothing, 0..1 each. A negative amount pushes that one up
   * instead, as a workout tires it. (The built-in pastimes keep theirs in
   * `PASTIME_RESTS`, where the engine reads them.)
   */
  rests?: { fatigue?: number; stress?: number };
  /**
   * What it does for its inner life when it does not go well, in the same
   * terms as `rests`: a meditation that keeps being interrupted still calms
   * it a little; a workout tires it either way. Left out, nothing.
   */
  restsBadly?: { fatigue?: number; stress?: number };
  /** It dozes off: while it plays, a hat and glasses slip whenever its eyes are shut (with `behavior.sleepStyle` not `plain`). */
  dozes?: boolean;
  /** What a settings panel calls it. Left out, a name is made from the id. */
  title?: string;
}

// ── the names packs used before there was one shape ────────────────────────

/** @deprecated The same as `PastimeVersion`, which a pack's pastime now uses too. */
export type PackPastimeVersion = PastimeVersion;
/** @deprecated The same as `StageKit`, which a pack's pastime now gets too. */
export type PackStageKit = StageKit;
/** @deprecated The same as `PastimeDef`: a pack's pastime and a built-in one take one shape. */
export type PackPastimeDef = PastimeDef;

// ── the library's own pastimes ──────────────────────────────────────────────

/** A particle with nothing moving it: spread first, then say what changes. */
export const FREE = { x: 0, y: 0, vx: 0, vy: 0, gravity: 0, wobble: 0, wobbleRate: 0, scale0: 1, scale1: 1, rot0: 0, spin: 0 };

/** A stage with nothing on it: the mouth and head left to the rest of the avatar. */
export const NOTHING: PastimeStage = { mouth: null, head: null };
