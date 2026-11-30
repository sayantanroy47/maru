/** The built-in feeling `joy`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, happy } from '../expressions';
import { type BuiltInFeeling, holdOf, twinkle, wobbleOf } from './act';

export const joyFeeling: BuiltInFeeling = {
  pose(p, m) {
    const q = m.q;
    const still = m.still;
    const hold = holdOf(m);
    const wobble = wobbleOf(m);
    blend(p, happy, hold);
    p.blush = Math.max(p.blush, 0.7 * hold);
    p.y -= still ? 0 : 7 * Math.abs(Math.sin(q * Math.PI * 3)) * hold;
    p.rot += wobble(520, 6) * hold;
  },
  mouth(_m) {
    return [0.7, 1];
  },
  begin(kit) {
    twinkle(kit, 6);
    kit.letter('わーい', -30, -42, -10, { tone: 'spark' });
  },
};
