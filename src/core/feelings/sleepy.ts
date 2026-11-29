/** The built-in feeling `sleepy`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, squeeze } from '../expressions';
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE, holdOf } from './act';

export const sleepyFeeling: BuiltInFeeling = {
  pose(p, m) {
    const e = m.elapsed;
    const still = m.still;
    const hold = holdOf(m);
    // Heavy lids, then a big yawn that scrunches the eyes shut, then they
    // sink closed and the head starts to nod.
    const yawn = still ? 0 : bump(e, 850, 450);
    const nod = still ? 1 : smoothstep(1_250, 1_650, e);
    p.open = lerp(p.open, 0.7, hold);
    p.dash = lerp(p.dash, 0, hold);
    p.lid = lerp(p.lid, 0.58, hold);
    p.slant = lerp(p.slant, 6, hold);
    blend(p, squeeze, yawn * hold);
    // Shut, lids curving down, as when asleep.
    const shut = 0.9 * nod * hold;
    p.open = lerp(p.open, 0, shut);
    p.dash = lerp(p.dash, 1.05, shut);
    p.w = lerp(p.w, 0.44, shut);
    p.arc = lerp(p.arc, 0.5, shut);
    p.pinch = lerp(p.pinch, 0, shut);
    p.lid = lerp(p.lid, 0, shut);
    p.stretch += (0.13 * yawn - 0.05 * nod) * hold;
    p.gazeY = lerp(p.gazeY, 0.5, nod * hold);
    p.rot -= (6 * yawn + (still ? 3 : 3 + 4 * Math.sin(e / 420)) * nod) * hold;
    p.y += 1.5 * nod * hold;
  },
  mouth(m) {
    const e = m.elapsed;
    return [bump(e, 850, 480), 0];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    kit.letter('ふわぁ', 30, -40, 8, { tone: 'paper', scale: 1.05, delay: 500 });
    if (manga) {
      // A tear squeezed out by the yawn, then the first z's drifting up.
      kit.spawn({ kind: 'drop', born: now + 900, life: 800, x: 17, y: -4, vx: 2, vy: 6, scale0: 0.7, scale1: 0.85 });
      for (let i = 0; i < 2; i++) {
        kit.spawn({ ...FREE, kind: 'z', born: now + 1_250 + i * 380, life: 1_100, x: 18 + i * 5, y: -24 - i * 4, vx: 7, vy: -12, wobble: 2, wobbleRate: 4, scale0: 0.6 + i * 0.2, scale1: 1.1 + i * 0.3, rot0: -10 });
      }
    }
  },
};
