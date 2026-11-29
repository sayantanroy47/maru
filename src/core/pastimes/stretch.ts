/** The built-in pastime `stretch`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';

export const stretchPastime: BuiltInPastime = {
  ms: 5_200,
  versions: [
    { name: 'good', feelings: ['determined', 'joy', 'relieved'], weight: 3 },
    { name: 'cramp', feelings: ['shock', 'cry', 'embarrassed'] },
    // A crack like a dropped tray, then the bliss of it.
    { name: 'crack', feelings: ['relieved', 'shock', 'laugh'] },
    // Up on its toes, further, further, over.
    { name: 'topple', feelings: ['embarrassed', 'laugh', 'confused'] },
  ],
  leans: { morning: 3, tired: 3 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'crack') {
      const up = bell(q, 0.06, 0.3, 0.5, 0.62) * k;
      const jolt = bell(q, 0.355, 0.365, 0.42, 0.48) * k;
      const frozen = bell(q, 0.36, 0.38, 0.5, 0.56) * k;
      const bliss = smoothstep(0.6, 0.7, q) * k;
      blend(p, squeeze, up * 0.95 * (1 - frozen));
      p.stretch += 0.13 * up;
      p.y -= 3.5 * up;
      p.pear -= 0.3 * up;
      p.rot += 5 * Math.sin(e / 420) * up * (1 - frozen);
      // Did something just break?
      blend(p, wide, Math.max(jolt, frozen * 0.8));
      p.slant += 12 * frozen;
      p.x += 0.5 * Math.sin(e / 30) * frozen;
      p.gazeX = lerp(p.gazeX, 0.7 * Math.sin((q - 0.4) * 50), frozen);
      // No: that was wonderful.
      blend(p, happy, bliss);
      blend(p, halfLid, bliss * 0.3);
      p.blush = Math.max(p.blush, 0.7 * bliss);
      p.pear += 0.3 * bliss;
      p.stretch -= 0.05 * bliss;
      p.rot += 4 * Math.sin(e / 500) * bliss;
      return;
    }
    if (v === 'topple') {
      const up = bell(q, 0.06, 0.3, 0.52, 0.56) * k;
      const sway = smoothstep(0.2, 0.5, q) * (1 - smoothstep(0.52, 0.56, q)) * k;
      const over = bell(q, 0.52, 0.58, 0.8, 0.9) * k;
      const lying = bell(q, 0.58, 0.62, 0.8, 0.86) * k;
      const sheepish = smoothstep(0.86, 0.92, q) * k;
      blend(p, squeeze, up * (1 - sway) * 0.95);
      blend(p, wide, sway);
      p.slant += 10 * sway;
      p.stretch += 0.17 * up;
      p.y -= 7 * up;
      p.pear -= 0.35 * up;
      // On its toes, wobbling wider and wider.
      p.rot += (4 + 14 * sway) * Math.sin(e / (260 - 90 * sway)) * up;
      p.x += 3 * Math.sin(e / (260 - 90 * sway)) * sway;
      p.rot += 78 * over;
      p.x += 11 * over;
      p.y += 7 * over;
      p.stretch -= 0.1 * bell(q, 0.56, 0.58, 0.6, 0.64) * k;
      blend(p, halfLid, lying * 0.6);
      p.slant += 6 * lying;
      blend(p, happy, sheepish * 0.8);
      p.blush = Math.max(p.blush, 0.9 * Math.max(lying, sheepish));
      return;
    }
    const cramp = v === 'cramp';
    const up = (cramp ? bell(q, 0.06, 0.3, 0.48, 0.52) : bell(q, 0.06, 0.3, 0.62, 0.78)) * k;
    blend(p, squeeze, up * 0.95);
    p.stretch += 0.13 * up;
    p.y -= 3.5 * up;
    p.pear -= 0.3 * up;
    p.rot += 5 * Math.sin(e / 420) * up;
    if (cramp) {
      const jolt = bell(q, 0.5, 0.52, 0.58, 0.64) * k;
      const sore = bell(q, 0.56, 0.64, 0.9, 0.97) * k;
      blend(p, wide, jolt);
      p.y -= 3 * jolt;
      blend(p, squeeze, sore * 0.6);
      p.slant += 9 * sore;
      p.rot += 13 * sore;
      p.x += 0.8 * Math.sin(e / 50) * sore;
    } else {
      const shake = bell(q, 0.8, 0.84, 0.92, 0.98) * k;
      p.x += 1.7 * Math.sin(e / 38) * shake;
      blend(p, happy, shake);
    }
  },
  stage(kit) {
    const { q, e, v, now, body, emotes, once, every, spawn, letter, sweat, hands } = kit;
    if (v === 'crack') {
      const up = bell(q, 0.06, 0.3, 0.5, 0.62);
      if (up > 0.08) hands.push({ x: -23, y: lerp(8, -37, up) }, { x: 23, y: lerp(8, -37, up) });
      if (once('nobi', 0.16)) letter('のび〜', 30, -34, 10);
      if (once('crack', 0.36)) {
        for (const side of [-1, 1]) spawn({ kind: 'burst', life: 220, x: 20 * side, y: -8, scale0: 0.35, scale1: 0.7 });
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: 0, y: -34, scale0: 0.8, scale1: 1.1 });
        kit.ripple(now, 26, 54, 0.45, 360);
        letter('ボキボキッ', -38, -30, -10);
      }
      if (once('eh', 0.44)) sweat();
      if (once('ahh', 0.64)) {
        spawn({ kind: 'puff', life: 800, x: MOUTH.x + 4, y: MOUTH.y, vx: 10, vy: -5, scale0: 0.7, scale1: 1.5 });
        letter('はぁ〜', 28, -32, 8);
      }
      if (q > 0.64 && every(560)) spawn({ kind: 'glint', life: 700, x: 26 * kit.flip(), y: -24, vy: -6, scale0: 0.5, scale1: 1.2, spin: 120 });
      const yawn = bell(q, 0.18, 0.26, 0.33, 0.355);
      const yelp = bell(q, 0.355, 0.365, 0.42, 0.48);
      return { mouth: yelp > 0.05 ? [0.55 * yelp, 0] : yawn > 0.05 ? [0.8 * yawn, 0] : q > 0.62 ? [0.32, 0.5] : null, head: null };
    }
    if (v === 'topple') {
      const up = bell(q, 0.06, 0.3, 0.52, 0.56);
      const sway = smoothstep(0.2, 0.5, q) * (1 - smoothstep(0.52, 0.56, q));
      if (up > 0.08 && sway < 0.4) hands.push({ x: -23, y: lerp(8, -38, up) }, { x: 23, y: lerp(8, -38, up) });
      else if (up > 0.08) {
        // Windmilling.
        const a = e / 110;
        hands.push({ x: -28 + 6 * Math.cos(a), y: -24 + 7 * Math.sin(a) }, { x: 28 + 6 * Math.cos(a + Math.PI), y: -24 + 7 * Math.sin(a + Math.PI) });
      } else if (q > 0.58 && q < 0.86) hands.push({ x: 36, y: 22 }, { x: 4, y: 26 });
      if (once('nobi', 0.12)) letter('のび〜', 30, -36, 10);
      if (once('oto', 0.4)) {
        sweat();
        letter('おっとっと', -38, -32, -10);
      }
      if (once('dote', 0.58)) {
        for (const side of [-1, 1]) spawn({ kind: 'dust', life: 560, x: 22 + 12 * side, y: 25, vx: 18 * side, vy: -6, scale0: 1, scale1: 1.8 });
        kit.ripple(now, 26, 52, 0.4, 360);
        letter('ドテッ', -34, -26, -10);
      }
      if (once('ehehe', 0.88)) letter('えへへ…', 28, -32, 8);
      const yawn = bell(q, 0.14, 0.22, 0.28, 0.32);
      return { mouth: yawn > 0.05 ? [0.8 * yawn, 0] : sway > 0.4 ? [0.4, 0] : q > 0.58 && q < 0.86 ? [0.2, 0] : q > 0.86 ? [0.3, 1] : null, head: null };
    }
    const cramp = v === 'cramp';
    const up = cramp ? bell(q, 0.06, 0.3, 0.48, 0.52) : bell(q, 0.06, 0.3, 0.62, 0.78);
    if (up > 0.08) hands.push({ x: -23, y: lerp(8, -37, up) }, { x: 23, y: lerp(8, -37, up) });
    if (once('nobi', 0.16)) letter('のび〜', 30, -34, 10);
    const yawn = bell(q, 0.18, 0.34, cramp ? 0.46 : 0.52, cramp ? 0.5 : 0.64);
    if (cramp) {
      if (once('ita', 0.51)) {
        spawn({ kind: 'bolt', life: 380, x: 24, y: 6, scale0: 1, scale1: 1.5 });
        letter('いたっ', -34, -30, -10);
      }
      // A hand on the sore spot.
      if (q > 0.56 && q < 0.96) hands.push({ x: 22, y: 9, wx: 0.8 * Math.sin(e / 60) });
      if (once('sore', 0.66)) sweat();
      const ow = bell(q, 0.5, 0.52, 0.6, 0.66);
      return { mouth: ow > 0.05 ? [0.7 * ow, 0] : yawn > 0.05 ? [0.9 * yawn, 0] : null, head: null };
    }
    if (emotes.manga && once('tear', 0.5)) {
      spawn({ kind: 'drop', life: 700, x: body.eyes[1].x + 6, y: body.eyes[1].y + 2, vy: 10, scale0: 0.6, scale1: 0.8 });
    }
    if (once('ahh', 0.82)) spawn({ kind: 'glint', life: 480, x: 24, y: -22, scale0: 0.6, scale1: 1.4, spin: 160 });
    return { mouth: yawn > 0.05 ? [0.9 * yawn, 0] : null, head: null };
  },
};
