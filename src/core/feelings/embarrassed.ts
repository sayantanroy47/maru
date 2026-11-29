/** The built-in feeling `embarrassed`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp } from '../spring';
import { type BuiltInFeeling, drops, holdOf } from './act';

export const embarrassedFeeling: BuiltInFeeling = {
  pose(p, m) {
    const hold = holdOf(m);
    p.blush = Math.max(p.blush, hold);
    p.gazeX = lerp(p.gazeX, -0.7, hold);
    p.gazeY = lerp(p.gazeY, 0.45, hold);
    p.slant = lerp(p.slant, 10, hold);
    p.open = lerp(p.open, 0.8, hold);
    p.rot += 7 * hold;
    p.stretch -= 0.04 * hold;
  },
  hands(m) {
    // Scratching the back of its head.
    return [{ x: 24, y: -18, wx: m.still ? 0 : 1.3 * Math.sin((m.now / 1000) * 9) }];
  },
  begin(kit) {
    drops(kit, 1);
    kit.letter('てへ', -30, -40, -10, { tone: 'love' });
  },
};
