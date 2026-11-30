/** The built-in feeling `disgust`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE } from './act';

export const disgustFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // Leans in to see what it is, then recoils hard and shudders.
    const peer = bump(at, 110, 150);
    const recoil = smoothstep(170, 320, at);
    const shudder = still ? 0 : bump(at, 540, 240) * Math.sin(at / 20);
    p.x += (1.6 * peer - 5.4 * recoil + 1.3 * shudder) * k;
    p.rot += (5 * peer - 14 * recoil) * k;
    p.stretch += (0.03 * peer - 0.1 * recoil + 0.03 * shudder) * k;
    p.pear += 0.16 * recoil * k;
    p.open = lerp(p.open, 0.75, recoil * k);
    p.dash = lerp(p.dash, 0, k);
    p.lid = lerp(p.lid, 0.4, recoil * k);
    p.asym = lerp(p.asym, 0.55, recoil * k);
    p.slant = lerp(p.slant, -10, recoil * k);
    p.gazeX = lerp(p.gazeX, 0.8, k);
    p.gazeY = lerp(p.gazeY, 0.45, k);
    p.lit = lerp(p.lit, 0.7, recoil * k);
  },
  mouth(_m) {
    // Curled down on one side.
    return [0.3, 0.55, -0.7];
  },
  hands(m) {
    const at = m.elapsed;
    const still = m.still;
    const s = (period: number): number => (m.still ? 0 : Math.sin(m.elapsed / period));
    // Pushing it away.
    if (!still && at < 170) return null;
    return [{ x: 31, y: 0, wx: 1.2 * s(20) }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) {
      for (let i = 0; i < 2; i++) {
        kit.spawn({ ...FREE, kind: 'stinkWisp', born: now + i * 380, life: 1_300, x: 40 + i * 6, y: 14, vy: -12, wobble: 2, wobbleRate: 5, scale0: 0.9, scale1: 1.3 });
      }
    }
    kit.letter('うえっ', -34, -40, -10, { tone: 'leaf', scale: 1.2, delay: 200 });
  },
  marks(m) {
    const { at, still, body, worn, fade } = m;
    const drain = still ? 1 : smoothstep(200, 450, at);
    worn.push({ kind: 'queasyLines', x: 0, y: 0, scale: 1, rot: body.rot, opacity: drain * fade });
  },
};
