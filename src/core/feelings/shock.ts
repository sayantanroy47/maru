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
  hands(_m) {
    return [{ x: -28, y: -10 }, { x: 28, y: -10 }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) kit.spawn({ kind: 'shock', born: now, life: 520, x: 0, y: -38, scale0: 1.4, scale1: 2.2 });
    kit.letter('えっ', 30, -44, 10, { tone: 'paper', scale: 1.4 });
  },
};
