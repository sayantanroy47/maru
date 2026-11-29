/** The built-in feeling `grateful`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, happy } from '../expressions';
import { lerp } from '../spring';
import { type BuiltInFeeling, bump, FREE } from './act';

export const gratefulFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    // Straightens up, then a deep bow and a little one after it, eyes
    // closed in a smile.
    const up = bump(at, 130, 150);
    const bow = bump(at, 640, 360) + 0.45 * bump(at, 1_320, 220);
    p.stretch += (0.06 * up - 0.16 * bow) * k;
    p.pear += 0.3 * bow * k;
    p.y += (-2 * up + 3.6 * bow) * k;
    blend(p, happy, k);
    p.gazeX = lerp(p.gazeX, 0, k);
    p.gazeY = lerp(p.gazeY, 0.95, bow * k);
    p.blush = Math.max(p.blush, 0.7 * k);
  },
  mouth(_m) {
    return [0.28, 1];
  },
  hands(m) {
    const at = m.elapsed;
    const still = m.still;
    // Hands straight down at its sides for a proper bow, dipping with it.
    const bow = still ? 0 : bump(at, 640, 360);
    return [{ x: -26, y: 13 + 4 * bow }, { x: 26, y: 13 + 4 * bow }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) {
      // Little flowers popping open around the bow.
      for (let i = 0; i < 6; i++) {
        const angle = ((-160 + i * 28 + (kit.random() * 2 - 1) * 8) * Math.PI) / 180;
        const reach = 34 + kit.random() * 10;
        kit.spawn({
          ...FREE,
          kind: 'thanksFlower',
          born: now + 420 + i * 110,
          life: 1_300,
          x: Math.cos(angle) * reach,
          y: Math.sin(angle) * reach - 4,
          vy: -5,
          wobble: 1.5,
          wobbleRate: 4,
          scale0: 0.9,
          scale1: 1.5,
          rot0: kit.random() * 70,
          spin: 40,
        });
      }
    }
    kit.letter('ペコリ', 34, -40, 8, { tone: 'love', scale: 1.05, delay: 480 });
  },
};
