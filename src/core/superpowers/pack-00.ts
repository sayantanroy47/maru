/**
 * Superpower pack 00: the worked example. Read it before writing one.
 *
 * A superpower is staged in beats, each a `bell()` or `smoothstep()` of `q`
 * (0..1 through the move). `pose` bends the face and body; `stage` draws.
 * Everything is multiplied by presence (`k` in pose; the kit does it for
 * `back`, `front`, `tint`, `grow` and `fade`), so the move eases in and out.
 */
import { blend, fierce, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

/**
 * The golden transformation. Fists clenched, head down, shaking with the
 * strain while rubble lifts off the ground; its hair flickers gold twice;
 * then it throws its head back and roars, and stands transformed: upright
 * golden spikes, a blaze of golden aura, lightning crawling over it.
 */
const spikeBurst: SuperpowerDef = {
  ms: 4_600,
  pose(p, { q, e, k }) {
    const strain = bell(q, 0, 0.04, 0.2, 0.235);
    const roar = bell(q, 0.2, 0.235, 0.33, 0.4);
    const on = smoothstep(0.225, 0.26, q) * (1 - smoothstep(0.88, 0.97, q));
    const calm = on * (1 - roar);
    // The strain: hunched, eyes screwed shut, trembling harder and harder.
    blend(p, squeeze, strain * k);
    p.pear += 0.24 * strain * k;
    p.y += 1.6 * strain * k;
    p.x += (0.6 + 1.2 * smoothstep(0, 0.2, q)) * Math.sin(e / 26) * strain * k;
    // The roar: head thrown back, stretched tall.
    blend(p, wide, roar * k);
    p.rot -= 11 * roar * k;
    p.stretch += 0.09 * roar * k;
    p.y -= 3.4 * roar * k;
    // Transformed: fierce, level, hovering a little off the ground and humming.
    blend(p, fierce, calm * k);
    p.gazeX = lerp(p.gazeX, 0, on * k);
    p.gazeY = lerp(p.gazeY, -0.05, on * k);
    p.y -= 2.6 * calm * k;
    p.x += 0.45 * Math.sin(e / 19) * calm * k;
    p.blush *= 1 - on * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const strain = bell(q, 0, 0.04, 0.2, 0.235);
    const roar = bell(q, 0.2, 0.235, 0.33, 0.4);
    const on = smoothstep(0.225, 0.26, q) * (1 - smoothstep(0.88, 0.97, q));
    // Twice the gold shows through before it holds.
    const flicker = Math.max(bell(q, 0.11, 0.116, 0.136, 0.142), bell(q, 0.162, 0.168, 0.19, 0.196));
    const gold = Math.max(flicker, on);

    // Fists clenched at its sides, shaking with the rest of it.
    const shake = 1.1 * Math.sin(e / 26) * strain;
    kit.hand(-25 + shake, 11 - 3 * roar);
    kit.hand(25 + shake, 11 - 3 * roar);

    // Rubble lifting off the ground while the power builds.
    if (strain > 0.5 && kit.every(150)) {
      kit.spawn({ kind: 'pebble', life: 900, x: -34 + 68 * kit.random(), y: 25, vy: -20 - 16 * kit.random(), scale0: 0.8 + 0.6 * kit.random(), scale1: 0.6, spin: 120 * kit.flip() });
    }

    if (gold > 0.01) {
      kit.back('goldSpikes', 0, -5 - 1.5 * roar, 0, 1 + 0.06 * roar, gold);
      // A touch of light on the body itself. Keep a tint faint: a strong one muddies the avatar's own colour.
      kit.tint('fxWhite', 0.12 * gold);
    }
    if (on > 0.01) {
      // The aura flips every few frames, the way a held cel is redrawn to flicker.
      const flip = Math.floor(e / 70) % 2 === 0 ? 1 : -1;
      kit.back('goldAura', 0, 0, 0, 1.04 + 0.05 * Math.sin(e / 90), 0.9 * on, flip);
      if (roar < 0.3 && kit.every(380)) {
        kit.spawn({ kind: 'bolt', life: 190, x: -30 + 60 * kit.random(), y: -26 + 44 * kit.random(), scale0: 0.8, scale1: 1.1, rot0: 360 * kit.random() });
      }
    }

    // The burst: an impact frame, a shockwave, the yell.
    kit.flash(bell(q, 0.222, 0.232, 0.244, 0.29));
    if (kit.once('burst', 0.232)) {
      kit.spawn({ kind: 'shockRing', life: 520, scale0: 0.5, scale1: 2.7 });
      kit.shout('うおおおっ!', -34, -44, -10, 'fxGold', 1.45, 1_200);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + 0.4;
        kit.spawn({ kind: 'spark', life: 520, x: 20 * Math.cos(angle), y: 20 * Math.sin(angle), vx: 60 * Math.cos(angle), vy: 60 * Math.sin(angle), scale0: 1.2, scale1: 0.4, spin: 200 });
      }
    }

    return { mouth: roar > 0.05 ? [0.95 * roar, 0.15] : strain > 0.3 ? [0.16, 0] : null, head: null };
  },
};

export const SUPERPOWERS_00: Record<string, SuperpowerDef> = { spikeBurst };
