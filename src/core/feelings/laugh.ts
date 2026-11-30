/** The built-in feeling `laugh`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, squeeze } from '../expressions';
import { type BuiltInFeeling, holdOf, wobbleOf } from './act';

export const laughFeeling: BuiltInFeeling = {
  pose(p, m) {
    const e = m.elapsed;
    const still = m.still;
    const hold = holdOf(m);
    const wobble = wobbleOf(m);
    blend(p, squeeze, hold);
    p.blush = Math.max(p.blush, 0.5 * hold);
    p.y -= still ? 0 : 3.6 * Math.abs(Math.sin(e / 88)) * hold;
    p.stretch += wobble(176, 0.03) * hold;
    p.rot -= 6 * hold;
  },
  mouth(m) {
    const now = m.now;
    return [0.75 + 0.2 * Math.sin(now / 55), 1];
  },
  begin(kit) {
    kit.letter('あはは', 30, -40, 10, { tone: 'spark' });
  },
};
