/** The built-in feeling `awe`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, wide } from '../expressions';
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, FREE } from './act';

export const aweFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // A slow breath in, rising onto its toes, face up into the light.
    const rise = smoothstep(0, 700, at);
    p.stretch += 0.09 * rise * k;
    p.pear -= 0.3 * rise * k;
    p.y -= (3.6 * rise + (still ? 0 : 0.8 * Math.sin(at / 420))) * k;
    blend(p, wide, k);
    p.gazeX = lerp(p.gazeX, 0, k);
    p.gazeY = lerp(p.gazeY, -0.5, rise * k);
    p.blush = Math.max(p.blush, 0.5 * rise * k);
    p.shadeX *= 1 - k;
    p.shadeY = lerp(p.shadeY, -3, k);
  },
  mouth(m) {
    const now = m.now;
    return [0.55 + 0.05 * Math.sin(now / 300), 0];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) {
      // Motes of light drifting up all round it.
      for (let i = 0; i < 7; i++) {
        kit.spawn({
          ...FREE,
          kind: i % 3 === 0 ? 'spark' : 'glint',
          born: now + 150 + i * 190,
          life: 1_300,
          x: (i % 2 === 0 ? -1 : 1) * (22 + kit.random() * 20),
          y: 8 - kit.random() * 26,
          vy: -14,
          wobble: 2.5,
          wobbleRate: 3,
          scale0: 0.5,
          scale1: 1.1,
          spin: 60,
        });
      }
    }
    kit.letter('わぁ', 32, -44, 10, { tone: 'spark', scale: 1.2, delay: 300 });
  },
  marks(m) {
    const { at, still, body, backdrop, fade } = m;
    const shine = still ? 1 : 0.85 + 0.15 * Math.sin(at / 300);
    backdrop.push({ kind: 'aweBeams', x: body.x * 0.4, y: 0, scale: 1, rot: 0, opacity: smoothstep(0, 600, still ? 600 : at) * shine * fade });
  },
  eyes(m) {
    // Eyes wet with light, swelling a little with each breath.
    if (!(m.still || (m.elapsed > 120 && m.q < 0.86))) return null;
    return { kind: 'eyeShimmer', scale: m.still ? 1.1 : 1.1 + 0.05 * Math.sin(m.elapsed / 420) };
  },
};
