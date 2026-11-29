/** The built-in feeling `greet`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, happy } from '../expressions';
import { type BuiltInFeeling, holdOf, hopOf } from './act';

export const greetFeeling: BuiltInFeeling = {
  pose(p, m) {
    const hold = holdOf(m);
    const hop = hopOf(m);
    blend(p, happy, hold * 0.9);
    p.rot += 8 * hold;
    p.y -= 4 * hop;
  },
  mouth(_m) {
    return [0.7, 1];
  },
  handsFirst: true,
  reach(m, reach) {
    const swing = m.still ? 0 : Math.sin(m.t * 13);
    reach.push({ x: 29, y: -17, wx: 6 * swing, wy: -2 * Math.abs(swing) });
    return true;
  },
  begin(kit) {
    kit.say('やあ', -30, -42, 'paper', -10, 1.2);
  },
};
