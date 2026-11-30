/** The built-in feeling `confused`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp } from '../spring';
import { type BuiltInFeeling, holdOf } from './act';

export const confusedFeeling: BuiltInFeeling = {
  pose(p, m) {
    const e = m.elapsed;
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
      kit.spawn({ kind: 'question', born: now, life: 1_700, x: -24, y: -36, vx: -2, vy: -4, scale0: 0.5, scale1: 0.62 });
      kit.spawn({ kind: 'question', born: now + 320, life: 1_500, x: 26, y: -42, vx: 2, vy: -4, scale0: 0.4, scale1: 0.5 });
    }
  },
};
