/**
 * Small helpers shared by the pastimes written against the kit: a mouth
 * shape to say a line with, points on a prop, the ground under the avatar,
 * a pulse, sparkles, a startle and a snooze. Several keep their working
 * state in a scratch object at module scope, filled in again each call, as
 * they run every frame.
 */
import type { Targets } from '../expressions';
import { bell, type PastimeStage, type StageKit } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { clamp, lerp } from '../spring';

export const RAD = Math.PI / 180;

/** What `stage` hands back. One object, refilled, since the caller reads it at once. */
export const SAID: PastimeStage = { mouth: null, head: null };

export const MOUTH_SHAPE: [number, number] = [0, 0];

export const HUSH: PastimeStage = { mouth: null, head: null };

export function say(open: number, grin: number): PastimeStage {
  MOUTH_SHAPE[0] = open;
  MOUTH_SHAPE[1] = grin;
  SAID.mouth = MOUTH_SHAPE;
  return SAID;
}

/** A point worked out each frame. */
export const PT = { x: 0, y: 0 };

/** Where a point of a prop lands once the prop is put at (x, y), turned `rot` degrees and scaled. */
export function pointOn(x: number, y: number, rot: number, scale: number, lx: number, ly: number): void {
  const c = Math.cos(rot * RAD);
  const s = Math.sin(rot * RAD);
  PT.x = x + scale * (lx * c - ly * s);
  PT.y = y + scale * (lx * s + ly * c);
}

/**
 * A straight run of line, string or tea from one point to another: a sprite
 * ten units long, turned to point and stretched with `sx`. `put` pulls every
 * point toward the body by the same amount as things come out, so the
 * stretch is scaled by it too and the ends stay joined.
 */
export function span(kit: StageKit, kind: SpriteKind, x0: number, y0: number, x1: number, y1: number, opacity = 1): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy);
  if (length < 0.3 || kit.size < 0.02) return;
  kit.put(kind, x0, y0, Math.atan2(dy, dx) / RAD, 1, opacity, (length * clamp(kit.out, 0, 1)) / (10 * kit.size));
}

/** Where to put something that stays where it is in the world while the body sways: an easel, a pond. */
export const groundX = (kit: StageKit, x: number): number => x - kit.body.x;

export const groundY = (kit: StageKit, y: number): number => y - kit.body.y;

/** Names for `pulse`, made once. */
export const TICKS: readonly string[] = Array.from({ length: 120 }, (_, i) => `~${i}`);

/**
 * True once at each of `count` evenly spaced moments between `from` and `to`.
 * Like `every`, but on the story's own clock, and several can run at once.
 * `slot` keeps one run of them apart from another in the same pastime.
 */
export function pulse(kit: StageKit, from: number, to: number, count: number, slot: number): boolean {
  if (kit.q < from || kit.q >= to) return false;
  const step = (to - from) / count;
  const j = Math.floor((kit.q - from) / step);
  return kit.once(TICKS[slot + j] ?? '~', from + j * step);
}

/** Little sparkles round a point. */
export function sparkle(kit: StageKit, x: number, y: number, count: number, reach: number): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.4;
    kit.spawn({ kind: i % 2 ? 'glint' : 'spark', life: 620, x: x + reach * Math.cos(a), y: y + reach * Math.sin(a), scale0: 0.6, scale1: 1.5, spin: 180 });
  }
}

/** A short "!" mark of surprise over its head. */
export function startle(kit: StageKit): void {
  if (kit.emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
}

/** Zs floating up while it sleeps. */
export function snooze(kit: StageKit): void {
  if (kit.emotes.sleep) kit.spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
}

export const NONE: readonly number[] = [];

/** What its mouth does this frame. One object, reused: nothing is made per frame. */
export const SAY: PastimeStage = { mouth: null, head: null };

export const OPEN: [number, number] = [0, 0];

export function mouth(open: number, grin = 0): PastimeStage {
  OPEN[0] = open;
  OPEN[1] = grin;
  SAY.mouth = OPEN;
  SAY.head = null;
  return SAY;
}

export function hush(): PastimeStage {
  SAY.mouth = null;
  SAY.head = null;
  return SAY;
}

/** Turn its eyes toward a point near it, in body units, by `amount`. */
export function eyesOn(p: Targets, x: number, y: number, amount: number): void {
  if (amount <= 0) return;
  p.gazeX = lerp(p.gazeX, clamp(x / 34, -1, 1), amount);
  p.gazeY = lerp(p.gazeY, clamp(y / 30, -1, 1), amount);
}

/**
 * Where a moving thing is this frame. Filled in by the `…At` functions below
 * and read straight away, so one object serves them all.
 */
export const SPOT = { x: 0, y: 0, rot: 0, scale: 1, opacity: 1, sx: 1, air: false };

export function place(x: number, y: number, rot = 0, scale = 1, opacity = 1, sx = 1, air = false): void {
  SPOT.x = x;
  SPOT.y = y;
  SPOT.rot = rot;
  SPOT.scale = scale;
  SPOT.opacity = opacity;
  SPOT.sx = sx;
  SPOT.air = air;
}

/** A hop from one point to another, `height` above the higher of the two. */
export function hop(x0: number, y0: number, x1: number, y1: number, u: number, height: number): void {
  SPOT.x = lerp(x0, x1, u);
  SPOT.y = lerp(y0, y1, u) - 4 * height * u * (1 - u);
  SPOT.air = u > 0 && u < 1;
}

/** A quick beat: up fast at `t`, gone by `t + len`. */
export const blip = (q: number, t: number, len = 0.04): number => bell(q, t - 0.008, t, t + len * 0.4, t + len);
