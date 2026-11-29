/** The built-in feeling `relieved`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, happy, wide } from '../expressions';
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE } from './act';

export const relievedFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // A breath in, then all of it out: the body sags and the eyes fall shut,
    // brows still worried, because that was close.
    const inhale = bump(at, 200, 220);
    const out = smoothstep(320, 760, at);
    p.stretch += (0.08 * inhale - 0.12 * out) * k;
    p.pear += 0.34 * out * k;
    p.y += (-2.6 * inhale + 2.4 * out) * k;
    blend(p, wide, inhale * k);
    blend(p, happy, out * k);
    p.slant = lerp(p.slant, 16, k);
    p.gazeY = lerp(p.gazeY, -0.3 * inhale, k);
    p.rot += (still ? 2 : 3 * Math.sin(at / 520)) * out * k;
    p.blush = Math.max(p.blush, 0.3 * out * k);
  },
  mouth(m) {
    const e = m.elapsed;
    // Blowing the breath out, then a small easy smile.
    return e < 1_050 ? [0.15 + 0.4 * smoothstep(300, 450, e), 0] : [0.22, 0.9];
  },
  hands(m) {
    const at = m.elapsed;
    const still = m.still;
    // Wiping its brow, across and away.
    if (!still && (at < 220 || at > 1_000)) return null;
    const wipe = still ? 1 : smoothstep(350, 820, at);
    return [{ x: lerp(22, -12, wipe), y: -18 - 3 * Math.sin(Math.PI * wipe) }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga, sweat } = kit.emotes;
    if (manga) {
      // The breath it was holding, let out and drifting off.
      kit.spawn({ ...FREE, kind: 'reliefSigh', born: now + 380, life: 1_400, x: 12, y: 12, vx: 20, vy: -7, wobble: 2, wobbleRate: 4, scale0: 0.9, scale1: 1.9 });
    }
    if (sweat) {
      // Flicked off the brow by the wiping hand.
      kit.spawn({ ...FREE, kind: 'drop', born: now + 760, life: 700, x: -20, y: -18, vx: -34, vy: -26, gravity: 140, scale0: 1, scale1: 0.9, rot0: -30, spin: -120 });
    }
    kit.letter('ほっ', 30, -40, 8, { tone: 'paper', scale: 1.25, delay: 380 });
  },
};
