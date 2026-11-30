/** The built-in feeling `yes`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, happy } from '../expressions';
import { lerp } from '../spring';
import { type BuiltInFeeling, holdOf } from './act';

export const yesFeeling: BuiltInFeeling = {
  pose(p, m) {
    const q = m.q;
    const still = m.still;
    const hold = holdOf(m);
    // Two nods.
    const nod = still ? 0 : Math.max(0, Math.sin(q * Math.PI * 4));
    blend(p, happy, hold * 0.7);
    p.stretch -= 0.1 * nod * hold;
    p.gazeY = lerp(p.gazeY, 0.55, nod * hold);
  },
  begin(kit) {
    kit.letter('うん', 30, -40, 8, { tone: 'paper' });
  },
};
