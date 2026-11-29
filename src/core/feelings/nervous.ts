/** The built-in feeling `nervous`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp } from '../spring';
import { type BuiltInFeeling, drops, holdOf, wobbleOf } from './act';

export const nervousFeeling: BuiltInFeeling = {
  pose(p, m) {
    const e = m.elapsed;
    const still = m.still;
    const hold = holdOf(m);
    const wobble = wobbleOf(m);
    p.slant = lerp(p.slant, 12, hold);
    p.open = lerp(p.open, 0.8, hold);
    p.gazeX = lerp(p.gazeX, still ? 0.6 : 0.7 * Math.sign(Math.sin(e / 260)), hold);
    p.x += wobble(70, 0.9) * hold;
    p.pear += 0.2 * hold;
  },
  mouth(m) {
    const now = m.now;
    return [0.22 + 0.1 * Math.sin(now / 45), 0.5];
  },
  begin(kit) {
    drops(kit, 4);
    kit.letter('あせあせ', -32, -40, -10, { tone: 'drop', scale: 0.9 });
  },
};
