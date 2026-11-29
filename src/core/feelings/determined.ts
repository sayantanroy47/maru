/** The built-in feeling `determined`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, fierce } from '../expressions';
import { lerp } from '../spring';
import { type BuiltInFeeling, holdOf, wobbleOf } from './act';

export const determinedFeeling: BuiltInFeeling = {
  traits: { impact: true },
  pose(p, m) {
    const hold = holdOf(m);
    const wobble = wobbleOf(m);
    blend(p, fierce, hold);
    p.gazeX *= 1 - hold;
    p.gazeY = lerp(p.gazeY, 0, hold);
    p.pear -= 0.25 * hold;
    p.stretch += 0.04 * hold;
    p.x += wobble(60, 0.6) * hold;
  },
  reach(_m, reach) {
    // Fists clenched at its sides.
    reach.push({ x: -30, y: 6 }, { x: 30, y: 6 });
    return true;
  },
  begin(kit) {
    kit.flash(0.45);
    kit.say('よし', 30, -42, 'attention', 10, 1.3);
  },
};
