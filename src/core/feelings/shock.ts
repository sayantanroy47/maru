/** The built-in feeling `shock`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, round } from '../expressions';
import { type BuiltInFeeling, holdOf, hopOf } from './act';

export const shockFeeling: BuiltInFeeling = {
  traits: { impact: true },
  pose(p, m) {
    const hold = holdOf(m);
    const hop = hopOf(m);
    blend(p, round, hold);
    p.y -= 8 * hop;
    p.stretch += 0.12 * hop;
    p.pear -= 0.3 * hold;
  },
  mouth(_m) {
    return [0.9, 0];
  },
  reach(_m, reach) {
    reach.push({ x: -28, y: -10 }, { x: 28, y: -10 });
    return true;
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) kit.pop('shock', now, 0, -38, 520, 1.4, 2.2);
    kit.say('えっ', 30, -44, 'paper', 10, 1.4);
  },
};
