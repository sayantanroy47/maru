/** The built-in feeling `cry`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, sad } from '../expressions';
import { lerp } from '../spring';
import { type BuiltInFeeling, holdOf, wobbleOf } from './act';

export const cryFeeling: BuiltInFeeling = {
  traits: { gloom: 'tears' },
  pose(p, m) {
    const hold = holdOf(m);
    const wobble = wobbleOf(m);
    blend(p, sad, hold);
    p.gazeY = lerp(p.gazeY, 0.3, hold);
    p.stretch -= 0.06 * hold;
    p.pear += 0.35 * hold;
    p.x += wobble(110, 0.8) * hold;
  },
  mouth(m) {
    const now = m.now;
    return [0.55 + 0.15 * Math.sin(now / 60), 0.2];
  },
  begin(kit) {
    kit.letter('うわーん', 30, -42, 10, { tone: 'drop', scale: 1.2 });
  },
};
