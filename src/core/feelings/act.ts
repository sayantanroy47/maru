/**
 * How a built-in feeling is acted: the shape every one of them takes, one
 * file each beside this one, and what the avatar hands them while they play.
 *
 * It is the shape of a pack's feeling (`FeelingDef`), with what the built-in
 * ones also do and a pack's cannot yet: marks that stay while it plays
 * (`marks`), eyes replaced by a symbol (`glyph`), hands placed without a new
 * array each frame (`reach`), and a richer kit for what it does as it begins.
 * Those are the gaps left between a pack and the library's own content.
 *
 * A feeling's length and what it does to its inner life are not here: the
 * engine needs them, and it imports no drawing code. They live with the names
 * in `events.ts` (`EMOTION_MS`, `EMOTION_LIFTS`).
 *
 * Nothing here imports the renderer at run time, only its types.
 */
import type { Targets } from '../expressions';
import type { BodyState, ParticleSpec, SpriteFrame } from '../flair';
import type { FeelingKit, FeelingMoment, FeelingTraits } from '../registry';
import type { Paint, SpriteKind } from '../shapes';
import { smoothstep } from '../spring';

/** A hand to place: in body units around the body's centre, with an optional wobble. */
export type Reach = { x: number; y: number; wx?: number; wy?: number };

/**
 * One moment of a feeling, as a pack's feeling sees it (`e`, `q`, `k`,
 * `still`, `now`) and with what the built-in ones also read: the time since
 * it began however motion is set (`raw`), and the clock in seconds (`t`, 0
 * with motion reduced).
 */
export interface FeelingAt extends FeelingMoment {
  raw: number;
  t: number;
}

/** Where a feeling's lasting marks go, and how far they are faded in, for `marks`. */
export interface MarksAt {
  /** Milliseconds since it began. */
  at: number;
  /** 0..1 through the act. */
  q: number;
  still: boolean;
  body: BodyState;
  emotes: SpriteFrame[];
  backdrop: SpriteFrame[];
  worn: SpriteFrame[];
  /** 0..1: faded in over the first 200 ms, out over the end. */
  fade: number;
  /** Hand-inked loops flick between two drawings on this. */
  flick: boolean;
  /** The body's turn, in radians. */
  rad: number;
}

/** What a built-in feeling may do as it begins: a pack's kit, and more. */
export interface EffectsKit extends FeelingKit {
  /** Let a particle go exactly as given. */
  emit(particle: ParticleSpec): void;
  /** A symbol that pops up and drifts. */
  pop(kind: SpriteKind, at: number, x: number, y: number, life: number, scale0: number, scale1: number, vx?: number, vy?: number): void;
  /** A lettered sound effect in a tone of its own, `delay` ms after it begins. */
  say(text: string, x: number, y: number, tone: Paint, rot: number, scale?: number, delay?: number): void;
  /** Sparkles round the body. */
  twinkle(count: number): void;
  /** Drops of sweat off both sides. */
  drops(count: number): void;
  /** Flash the body this bright. */
  flash(strength: number): void;
}

/** A built-in feeling: how it is acted. See the file comment. */
export interface BuiltInFeeling {
  /** Marks it brings while it plays, as a pack's feeling names them. */
  traits?: FeelingTraits;
  /** Shape the face and body. Called every frame while it plays. */
  pose(p: Targets, m: FeelingAt): void;
  /** How the mouth is held. Left out, it stays shut. Only called with motion on. */
  mouth?(m: FeelingAt): readonly [number, number] | readonly [number, number, number];
  /** Place its hands in `reach`, and say whether it did. */
  reach?(m: FeelingAt, reach: Reach[]): boolean;
  /** Its hands win over waving for an answer and over the powered form's fists. */
  handsFirst?: boolean;
  /** Marks and particles, fired once as it begins. */
  begin?(kit: EffectsKit): void;
  /** Marks that stay while it plays, redrawn every frame. Only with `emotes.manga`. */
  marks?(m: MarksAt): void;
  /** Eyes replaced by a symbol while it plays, or null for its own eyes. Only with `emotes.manga`. */
  glyph?(m: FeelingAt): { kind: SpriteKind; scale: number } | null;
}

// ── shared by the feelings and the renderer ────────────────────────────────

/** A particle with nothing moving it: spread first, then say what changes. */
export const FREE = { x: 0, y: 0, vx: 0, vy: 0, gravity: 0, wobble: 0, wobbleRate: 0, scale0: 1, scale1: 1, rot0: 0, spin: 0 };

/** With motion reduced, the later feelings are held at this moment of their act. */
export const STILL_AT_MS = 900;
export const SIDES = [-1, 1] as const;
/** Bored: when the tumbleweed sets off across the ledge, and how long it takes. */
export const TUMBLE_FROM_MS = 380;
export const TUMBLE_MS = 1_250;

/** In quickly, held, and out over the last part of the act. */
export function feelingEnvelope(e: number, q: number): number {
  return smoothstep(0, 200, e) * (1 - smoothstep(0.82, 1, q));
}

/** A smooth rise and fall, 0 to 1 to 0, peaking at `at` and `half` ms wide on each side. */
export function bump(e: number, at: number, half: number): number {
  const x = (e - at) / half;
  return x <= -1 || x >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * x);
}

/** How far across the tumbleweed has rolled, 0..1, or -1 when it is not out. */
export function tumbleAt(e: number): number {
  const k = (e - TUMBLE_FROM_MS) / TUMBLE_MS;
  return k < 0 || k > 1 ? -1 : k;
}

// ── the first feelings' timing: eased in, held, eased out over the act ─────

/** How fully one of the first feelings is held: in over the first 14% of it, out over the last 20%. */
export function holdOf(m: FeelingAt): number {
  return m.still ? 1 : smoothstep(0, 0.14, m.q) * (1 - smoothstep(0.8, 1, m.q));
}

/** A wobble of `amount` every `period` ms, nothing with motion reduced. */
export function wobbleOf(m: FeelingAt): (period: number, amount: number) => number {
  return (period, amount) => (m.still ? 0 : amount * Math.sin((m.raw / period) * Math.PI * 2));
}

/** A hop up and back down over the first third of the act. */
export function hopOf(m: FeelingAt): number {
  return m.still ? 0 : Math.sin(Math.PI * Math.min(1, m.q * 3.2));
}
