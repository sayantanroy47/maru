/** The built-in feeling `shy`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE } from './act';

export const shyFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // Shrinks a little, eyes lowered, swaying; sneaks one peek up at you,
    // then looks away again.
    const shrink = smoothstep(0, 360, at);
    const peek = bump(at, 1_000, 190);
    p.stretch -= 0.05 * shrink * k;
    p.y += 1.2 * shrink * k;
    p.pear += 0.12 * shrink * k;
    p.rot += (still ? 3 : 4 * Math.sin(at / 480)) * shrink * k;
    p.blush = Math.max(p.blush, k);
    p.open = lerp(p.open, 0.8, k);
    p.dash = lerp(p.dash, 0, k);
    p.slant = lerp(p.slant, 12, k);
    p.lid = lerp(p.lid, 0.34 - 0.26 * peek, k);
    p.asym = lerp(p.asym, 0, k);
    p.gazeX = lerp(p.gazeX, -0.25 + 0.3 * peek, k);
    p.gazeY = lerp(p.gazeY, 0.75 - 0.9 * peek, k);
  },
  mouth(_m) {
    return [0.12, 0.6];
  },
  hands(m) {
    const s = (period: number): number => (m.still ? 0 : Math.sin(m.elapsed / period));
    // Hands to its hot cheeks, rocking a little.
    return [{ x: -24, y: 9, wy: 1.2 * s(240) }, { x: 24, y: 9, wy: -1.2 * s(240) }];
  },
  begin(kit) {
    const { now } = kit;
    const { love } = kit.emotes;
    if (love) kit.spawn({ ...FREE, kind: 'heart', born: now + 1_000, life: 1_000, x: 20, y: -26, vy: -10, wobble: 2, wobbleRate: 5, scale0: 0.6, scale1: 1 });
    kit.letter('もじもじ', 32, -40, 8, { tone: 'love', scale: 0.95, delay: 200 });
  },
  marks(m) {
    const { body, worn, fade } = m;
    worn.push({ kind: 'shyLines', x: body.eyeShiftX * 0.7, y: body.eyeShiftY * 0.5, scale: 1, rot: body.rot, opacity: fade });
  },
};
