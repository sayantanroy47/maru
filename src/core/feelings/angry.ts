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
  hands(_m) {
    // Fists clenched at its sides.
    return [{ x: -30, y: 6 }, { x: 30, y: 6 }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) {
      kit.spawn({ kind: 'anger', born: now, life: 1_800, x: -20, y: -24, scale0: 1.4, scale1: 2 });
      kit.spawn({ kind: 'puff', born: now + 100, life: 1_200, x: 24, y: -26, vx: 5, vy: -12, scale0: 1, scale1: 2 });
      kit.spawn({ kind: 'puff', born: now + 380, life: 1_200, x: -26, y: -22, vx: -5, vy: -12, scale0: 0.9, scale1: 1.8 });
    }
    kit.letter('ムカッ', 30, -44, 10, { tone: 'error', scale: 1.25 });
  },
};
