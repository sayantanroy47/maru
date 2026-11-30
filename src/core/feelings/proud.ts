/** The built-in feeling `proud`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, halfLid } from '../expressions';
import { lerp } from '../spring';
import { type BuiltInFeeling, FREE, holdOf } from './act';

export const proudFeeling: BuiltInFeeling = {
  pose(p, m) {
    const hold = holdOf(m);
    blend(p, halfLid, hold);
    p.gazeX = lerp(p.gazeX, 0.3, hold);
    p.gazeY = lerp(p.gazeY, -0.35, hold);
    p.rot -= 7 * hold;
    p.pear -= 0.35 * hold;
    p.stretch += 0.05 * hold;
  },
  mouth(_m) {
    return [0.3, 1];
  },
  hands(_m) {
    // Hands on hips.
    return [{ x: -27, y: 10 }, { x: 27, y: 10 }];
  },
  begin(kit) {
    const { now } = kit;
    kit.spawn({ ...FREE, kind: 'glint', born: now + 200, life: 700, x: 24, y: -24, scale0: 1.4, scale1: 3, spin: 120 });
    kit.letter('フフン', -30, -40, -10, { tone: 'paper' });
  },
};
