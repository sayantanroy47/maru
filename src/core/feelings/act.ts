/**
 * What the built-in feelings share: their shape, which is a pack's feeling
 * (`FeelingDef`) without the length and the lift, and the timing and effects
 * several of them use. One file each beside this one holds the feelings.
 *
 * A feeling's length and what it does to its inner life are not in its
 * file: the engine needs them, and it imports no drawing code. They live with
 * the names in `events.ts` (`EMOTION_MS`, `EMOTION_LIFTS`).
 */
import type { FeelingDef, FeelingKit, FeelingMoment } from '../registry';
import { smoothstep } from '../spring';

/** A built-in feeling: a pack's feeling, written in the same shape, whose length and lift are kept with its name. */
export type BuiltInFeeling = Omit<FeelingDef, 'ms' | 'lifts' | 'title'>;

/** A particle with nothing moving it: one definition, shared with the pastimes. */
export { FREE } from '../pastime-kit';

/** Bored: when the tumbleweed sets off across the ledge, and how long it takes. */
export const TUMBLE_FROM_MS = 380;
export const TUMBLE_MS = 1_250;
export const SIDES = [-1, 1] as const;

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
export function holdOf(m: FeelingMoment): number {
  return m.still ? 1 : smoothstep(0, 0.14, m.q) * (1 - smoothstep(0.8, 1, m.q));
}

/** A wobble of `amount` every `period` ms, nothing with motion reduced. */
export function wobbleOf(m: FeelingMoment): (period: number, amount: number) => number {
  return (period, amount) => (m.still ? 0 : amount * Math.sin((m.elapsed / period) * Math.PI * 2));
}

/** A hop up and back down over the first third of the act. */
export function hopOf(m: FeelingMoment): number {
  return m.still ? 0 : Math.sin(Math.PI * Math.min(1, m.q * 3.2));
}

// ── effects as a feeling begins ────────────────────────────────────────────

/** Sparkles round the body, one every 130 ms. */
export function twinkle(kit: FeelingKit, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = kit.random() * Math.PI * 2;
    const reach = 32 + kit.random() * 18;
    kit.spawn({
      kind: i % 2 === 0 ? 'glint' : 'spark',
      born: kit.now + i * 130,
      life: 520,
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach - 8,
      scale0: 0.6,
      scale1: 1.6,
      spin: 160,
    });
  }
}

/** Drops of sweat off both sides, one every 260 ms. Nothing when sweat drops are switched off. */
export function drops(kit: FeelingKit, count: number): void {
  if (!kit.emotes.sweat) return;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    kit.spawn({ kind: 'drop', born: kit.now + i * 260, life: 900, x: side * 21, y: -14, vx: side * 3, vy: 6, gravity: 26, scale0: 1.1, scale1: 1.3, rot0: side * 14 });
  }
}
