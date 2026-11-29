/** The built-in feeling `no`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp } from '../spring';
import { type BuiltInFeeling, holdOf, wobbleOf } from './act';

export const noFeeling: BuiltInFeeling = {
  pose(p, m) {
    const hold = holdOf(m);
    const wobble = wobbleOf(m);
    // Eyes shut, head shaking.
    p.open = lerp(p.open, 0, hold);
    p.dash = lerp(p.dash, 1, hold);
    p.w = lerp(p.w, 0.44, hold);
    p.lean = lerp(p.lean, 0, hold);
    p.x += wobble(250, 3.4) * hold;
    p.rot += wobble(250, -8) * hold;
  },
  begin(kit) {
    kit.letter('ブンブン', 30, -40, 8, { tone: 'paper', scale: 0.9 });
  },
};
