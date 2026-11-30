/** The built-in feeling `love`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, happy } from '../expressions';
import { type BuiltInFeeling, FREE, holdOf, wobbleOf } from './act';

export const loveFeeling: BuiltInFeeling = {
  traits: { heartEyes: true },
  pose(p, m) {
    const hold = holdOf(m);
    const wobble = wobbleOf(m);
    blend(p, happy, hold);
    p.blush = Math.max(p.blush, hold);
    p.rot += wobble(900, 7) * hold;
    p.stretch += 0.03 * hold;
    p.pear += 0.2 * hold;
  },
  mouth(_m) {
    return [0.35, 0.9];
  },
  begin(kit) {
    const { now } = kit;
    const { love } = kit.emotes;
    if (love) {
      for (let i = 0; i < 6; i++) {
        kit.spawn({
          ...FREE,
          kind: 'heart',
          born: now + i * 240,
          life: 1_400,
          x: (kit.random() * 2 - 1) * 26,
          y: -22,
          vx: (kit.random() * 2 - 1) * 5,
          vy: -17,
          wobble: 3,
          wobbleRate: 5,
          scale0: 0.9,
          scale1: 1.6,
          rot0: (kit.random() * 2 - 1) * 14,
        });
      }
    }
    kit.letter('ドキドキ', -32, -38, -10, { tone: 'love' });
  },
};
