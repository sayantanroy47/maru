/** The built-in feeling `mischief`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { clamp, easeOutBack, lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, FREE } from './act';

export const mischiefFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // Hunches down and checks nobody is looking, left, right, then the grin,
    // snickering into its hands.
    const hunch = smoothstep(0, 240, at);
    const grin = smoothstep(620, 760, at);
    const shifty = still ? 0.25 : at < 380 ? -0.85 : at < 640 ? 0.85 : 0.25;
    p.stretch -= 0.08 * hunch * k;
    p.pear += 0.26 * hunch * k;
    p.y += (1.2 * hunch - (still ? 0 : 1.3 * Math.abs(Math.sin(at / 75))) * grin) * k;
    p.rot += (still ? 0 : 3 * Math.sin(at / 350)) * grin * k;
    p.open = lerp(p.open, 0.85, k);
    p.dash = lerp(p.dash, 0, k);
    p.lid = lerp(p.lid, 0.3 + 0.22 * grin, k);
    p.slant = lerp(p.slant, -16 * grin, k);
    p.asym = lerp(p.asym, 0, k);
    p.gazeX = lerp(p.gazeX, shifty, k);
    p.gazeY = lerp(p.gazeY, 0.1, k);
  },
  mouth(m) {
    const e = m.elapsed;
    const now = m.now;
    // A sly half-smile, then the snicker breaks out of one side of it.
    return e < 620 ? [0.12, 0.7, 1] : [0.55 + 0.1 * Math.sin(now / 75), 1, 0.55];
  },
  hands(m) {
    const s = (period: number): number => (m.still ? 0 : Math.sin(m.elapsed / period));
    // Rubbing its hands together off to one side: under the chin, two round
    // hands read as a snout.
    return [{ x: 19, y: 17, wx: 1.8 * s(45) }, { x: 25, y: 13, wx: -1.8 * s(45), wy: 1.2 * s(45) }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    // The horns catch the light as the grin spreads.
    if (manga) kit.spawn({ ...FREE, kind: 'glint', born: now + 780, life: 480, x: 20, y: -32, scale0: 0.6, scale1: 1.6, spin: 200 });
    kit.letter('ニシシ', 32, -42, 8, { tone: 'error', scale: 1.05, delay: 640 });
  },
  marks(m) {
    const { at, still, body, worn, fade } = m;
    // Imp's horns pop up out of its head with the grin.
    const grow = still ? 1 : easeOutBack(clamp((at - 640) / 300, 0, 1));
    if (grow <= 0.01) return;
    worn.push({ kind: 'impHorns', x: 0, y: -8 * (1 - grow), scale: 1, rot: body.rot, opacity: clamp(grow * 2, 0, 1) * fade });
  },
};
