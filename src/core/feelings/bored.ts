/** The built-in feeling `bored`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE, tumbleAt } from './act';

export const boredFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // A long sigh, then a slump; the eyes follow a tumbleweed across without
    // the head bothering to turn, then drift back to nothing.
    const sigh = bump(at, 220, 240);
    const slump = smoothstep(300, 750, at);
    const roll = tumbleAt(at);
    const watch = roll < 0 ? 0 : bump(roll, 0.5, 0.55);
    p.stretch += (0.06 * sigh - 0.09 * slump) * k;
    p.pear += 0.36 * slump * k;
    p.y += 1.6 * slump * k;
    p.rot += (still ? 4 : 5 * Math.sin(at / 700)) * slump * k;
    p.open = lerp(p.open, 0.8, k);
    p.dash = lerp(p.dash, 0, k);
    p.lid = lerp(p.lid, 0.56, k);
    p.slant = lerp(p.slant, 3, k);
    p.asym = lerp(p.asym, 0, k);
    p.gazeX = lerp(p.gazeX, lerp(-0.55, roll < 0 ? 0 : 1 - 2 * roll, watch), k);
    p.gazeY = lerp(p.gazeY, lerp(-0.3, 0.55, watch), k);
  },
  mouth(_m) {
    return [0.1, 0.25];
  },
  hands(_m) {
    // Propping up its cheek.
    return [{ x: -19, y: 13 }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    // A long sigh.
    if (manga) kit.spawn({ ...FREE, kind: 'puff', born: now + 260, life: 1_000, x: 9, y: 12, vx: 12, vy: 2, scale0: 0.5, scale1: 1.3 });
    kit.letter('ひまー', -32, -40, -6, { tone: 'paper', scale: 0.95, delay: 500 });
  },
  marks(m) {
    const { at, still, emotes, fade } = m;
    const roll = still ? 0.62 : tumbleAt(at);
    if (roll < 0) return;
    const hop = Math.abs(Math.sin(roll * Math.PI * 3.2));
    const ends = smoothstep(0, 0.08, roll) * (1 - smoothstep(0.92, 1, roll));
    emotes.push({ kind: 'tumbleweed', x: 62 - 124 * roll, y: 20 - 6 * hop, scale: 1.25, rot: -roll * 760, opacity: ends * fade });
  },
};
