/** The built-in feeling `exhausted`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE } from './act';

export const exhaustedFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    // One last wobble, then it melts into a puddle.
    const sway = bump(at, 150, 190);
    const melt = smoothstep(240, 900, at);
    p.rot += (5 * sway - 5 * melt) * k;
    p.stretch += (0.03 * sway - 0.26 * melt) * k;
    p.pear += 0.6 * melt * k;
    p.y += 4 * melt * k;
    p.open = lerp(p.open, 0.55, k);
    p.dash = lerp(p.dash, 0, k);
    p.lid = lerp(p.lid, 0.55, k);
    p.slant = lerp(p.slant, 6, k);
    p.gazeY = lerp(p.gazeY, 0.5, k);
    p.hi = lerp(p.hi, 0.2, melt * k);
    p.lit = lerp(p.lit, 0.7, melt * k);
  },
  mouth(m) {
    const e = m.raw;
    return [0.2 + 0.25 * smoothstep(300, 900, e), 0];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) {
      // Its soul slips out of the top of its head and wanders off.
      kit.emit({ ...FREE, kind: 'soul', born: now + 620, life: 2_000, x: 3, y: -22, vx: 4, vy: -11, wobble: 4, wobbleRate: 3, scale0: 1, scale1: 1.8 });
    }
    kit.say('ぐったり', 32, -36, 'paper', 8, 1, 450);
  },
  glyph(m) {
    // Nobody home.
    if (!(m.still || (m.raw > 520 && m.q < 0.88))) return null;
    return { kind: 'eyeHollow', scale: 1 };
  },
};
