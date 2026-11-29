/** The built-in feeling `confused`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp } from '../spring';
import { type BuiltInFeeling, holdOf } from './act';

export const confusedFeeling: BuiltInFeeling = {
  pose(p, m) {
    const e = m.raw;
    const still = m.still;
    const hold = holdOf(m);
    p.asym = lerp(p.asym, 0.75, hold);
    p.lid = lerp(p.lid, 0, hold);
    p.rot += 12 * hold;
    p.gazeX = lerp(p.gazeX, still ? 0.3 : 0.55 * Math.sin((e / 900) * Math.PI * 2), hold);
    p.gazeY = lerp(p.gazeY, -0.3, hold);
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) {
      kit.pop('question', now, -24, -36, 1_700, 0.5, 0.62, -2, -4);
      kit.pop('question', now + 320, 26, -42, 1_500, 0.4, 0.5, 2, -4);
    }
  },
};
