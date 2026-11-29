/** The built-in feeling `angry`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, fierce } from '../expressions';
import { type BuiltInFeeling, holdOf, wobbleOf } from './act';

export const angryFeeling: BuiltInFeeling = {
  traits: { impact: true },
  pose(p, m) {
    const hold = holdOf(m);
    const wobble = wobbleOf(m);
    blend(p, fierce, hold);
    p.square = Math.max(p.square, 0.4 * hold);
    p.pear += 0.2 * hold;
    p.stretch -= 0.05 * hold;
    p.x += wobble(55, 1.2) * hold;
  },
  mouth(_m) {
    return [0.3, 0.7];
  },
  reach(_m, reach) {
    // Fists clenched at its sides.
    reach.push({ x: -30, y: 6 }, { x: 30, y: 6 });
    return true;
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) {
      kit.pop('anger', now, -20, -24, 1_800, 1.4, 2);
      kit.pop('puff', now + 100, 24, -26, 1_200, 1, 2, 5, -12);
      kit.pop('puff', now + 380, -26, -22, 1_200, 0.9, 1.8, -5, -12);
    }
    kit.say('ムカッ', 30, -44, 'error', 10, 1.25);
  },
};
