/** The built-in feeling `curious`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, wide } from '../expressions';
import { clamp, easeOutBack, lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump } from './act';

export const curiousFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // Perks up, then leans right in with its head on one side and one eye
    // gone big; a moment later the head tips the other way. Hm? Hm?
    const perk = bump(at, 140, 160);
    const lean = smoothstep(240, 520, at);
    const other = smoothstep(1_050, 1_250, at);
    p.stretch += (0.08 * perk + 0.05 * lean) * k;
    p.y -= (2.4 * perk + (still ? 0 : 0.8 * Math.abs(Math.sin(at / 95))) * lean) * k;
    p.x += 3.6 * lean * k;
    p.rot += lerp(15, -11, other) * lean * k;
    blend(p, wide, 0.7 * k);
    p.asym = lerp(p.asym, -0.45, lean * k);
    p.magnify = Math.max(p.magnify, 0.4 * lean * k);
    p.gazeX = lerp(p.gazeX, 0.7, lean * k);
    p.gazeY = lerp(p.gazeY, 0.35, lean * k);
  },
  mouth(_m) {
    return [0.2, 0];
  },
  begin(kit) {
    kit.letter('ジーッ', -34, -36, -8, { tone: 'paper', scale: 1, delay: 420 });
  },
  marks(m) {
    const { at, still, body, worn, fade, rad } = m;
    // A sprout that grows out of the top of its head and curls into a question.
    const grow = still ? 1 : easeOutBack(clamp((at - 280) / 380, 0, 1));
    if (grow <= 0.01) return;
    const sway = still ? 0 : 9 * Math.sin(at / 260);
    worn.push({
      kind: 'curiousSprout',
      x: Math.sin(rad) * 24.6,
      y: -Math.cos(rad) * 24.6,
      scale: 1.25 * grow,
      rot: body.rot + sway,
      opacity: fade,
    });
  },
};
