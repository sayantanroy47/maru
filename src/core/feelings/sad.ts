/** The built-in feeling `sad`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, sad } from '../expressions';
import { lerp } from '../spring';
import { type BuiltInFeeling, holdOf } from './act';

export const sadFeeling: BuiltInFeeling = {
  traits: { gloom: 'cloud' },
  pose(p, m) {
    const hold = holdOf(m);
    blend(p, sad, hold);
    p.gazeY = lerp(p.gazeY, 0.6, hold);
    p.stretch -= 0.07 * hold;
    p.pear += 0.4 * hold;
    p.rot -= 4 * hold;
    p.shadeX *= 1 - hold;
    p.shadeY = lerp(p.shadeY, 5, hold);
  },
  begin(kit) {
    kit.letter('しゅん', 30, -38, 10, { tone: 'drop' });
  },
};
