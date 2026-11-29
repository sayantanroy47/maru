/** The built-in pastime `bubbles`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/**
 * The giant bubble: grown on the wand out to its right, let go, floated up
 * over its head, and lowered down round it, until it pops.
 */
function giantBubble(q: number): { x: number; y: number; scale: number } {
  // Where the wand's ring is while it blows, and the size it gets to there.
  const ring = { x: 31, y: -0.4 };
  const grown = 0.47;
  if (q < 0.26 || q >= 0.875) return { x: 0, y: 0, scale: 0 };
  if (q < 0.57) {
    const s = lerp(0.04, grown, smoothstep(0.26, 0.55, q));
    return { x: ring.x + 24 * s, y: ring.y - 10 * s, scale: s };
  }
  const start = { x: ring.x + 24 * grown, y: ring.y - 10 * grown };
  if (q < 0.66) {
    const t = smoothstep(0.57, 0.66, q);
    return { x: lerp(start.x, 8, t), y: lerp(start.y, -52, t) - 8 * Math.sin(t * Math.PI), scale: grown };
  }
  if (q < 0.76) {
    const t = smoothstep(0.66, 0.76, q);
    return { x: lerp(8, 0, t), y: lerp(-52, -1, t), scale: lerp(grown, 1.08, t) };
  }
  return { x: 0, y: -1 - 1.5 * Math.sin(q * 80), scale: 1.08 };
}

export const bubblesPastime: BuiltInPastime = {
  ms: 7_400,
  versions: [
    { name: 'drift', feelings: ['joy', 'love', 'awe'], weight: 3 },
    { name: 'nose', feelings: ['shock', 'laugh', 'embarrassed'] },
    // One slow breath, one enormous bubble, and it settles over it.
    { name: 'giant', feelings: ['awe', 'excited', 'laugh'] },
    // The mixture has dried up: nothing but one sad little bubble.
    { name: 'dud', feelings: ['sulk', 'sad', 'bored'] },
  ],
  leans: { day: 1.3, happy: 2.2 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'giant') {
      // One long, careful breath.
      const blow = bell(q, 0.22, 0.28, 0.54, 0.57) * k;
      const watch = bell(q, 0.56, 0.6, 0.7, 0.72) * k;
      const inside = bell(q, 0.72, 0.76, 0.86, 0.87) * k;
      const pop = bell(q, 0.87, 0.875, 0.9, 0.93) * k;
      const laugh = smoothstep(0.91, 0.95, q) * k;
      p.pear += 0.3 * blow;
      p.stretch += 0.02 * Math.sin(e / 300) * blow;
      p.lid = Math.max(p.lid, 0.2 * blow);
      p.gazeX = lerp(p.gazeX, 0.7, blow);
      p.gazeY = lerp(p.gazeY, -0.2, blow);
      p.slant -= 6 * blow;
      const drift = giantBubble(q);
      blend(p, wide, Math.max(watch, inside) * 0.8);
      p.gazeX = lerp(p.gazeX, clamp(drift.x / 40, -1, 1), watch);
      p.gazeY = lerp(p.gazeY, clamp(drift.y / 40, -1, 1), watch);
      // Inside it, looking all round in wonder.
      p.gazeX = lerp(p.gazeX, 0.8 * Math.sin(e / 300), inside);
      p.gazeY = lerp(p.gazeY, -0.4, inside);
      p.blush = Math.max(p.blush, 0.7 * inside);
      p.y -= 2 * inside;
      blend(p, squeeze, pop);
      blend(p, happy, laugh);
      p.y -= 2.5 * Math.abs(Math.sin(e / 90)) * laugh;
      return;
    }
    if (v === 'dud') {
      const blow1 = bell(q, 0.16, 0.2, 0.26, 0.3) * k;
      const blow2 = bell(q, 0.42, 0.46, 0.54, 0.56) * k;
      const peer = Math.max(bell(q, 0.3, 0.33, 0.37, 0.4), bell(q, 0.6, 0.63, 0.7, 0.72)) * k;
      const sulk = smoothstep(0.74, 0.82, q) * k;
      p.pear += 0.2 * blow1 + 0.45 * blow2;
      p.stretch += 0.04 * blow1;
      blend(p, squeeze, blow2);
      p.blush = Math.max(p.blush, 0.9 * blow2);
      p.x += 0.6 * Math.sin(e / 30) * blow2;
      p.gazeX = lerp(p.gazeX, 0.65, Math.max(blow1, peer));
      p.gazeY = lerp(p.gazeY, 0.1, Math.max(blow1, peer));
      p.slant += 10 * peer;
      p.lid = Math.max(p.lid, 0.15 * peer);
      blend(p, sad, sulk * 0.8);
      p.lid = Math.max(p.lid, 0.35 * sulk);
      p.pear += 0.35 * sulk;
      p.gazeY = lerp(p.gazeY, 0.8, sulk);
      p.gazeX = lerp(p.gazeX, -0.3, sulk);
      return;
    }
    const blow = Math.max(bell(q, 0.14, 0.18, 0.24, 0.28), bell(q, 0.4, 0.44, 0.5, 0.54), bell(q, 0.66, 0.7, 0.76, 0.8));
    const watch = (1 - blow) * smoothstep(0.26, 0.32, q);
    p.stretch += 0.04 * blow * k;
    p.pear += 0.2 * blow * k;
    p.gazeX = lerp(p.gazeX, 0.55, watch * k);
    p.gazeY = lerp(p.gazeY, -0.6, watch * k);
    if (v === 'nose') {
      // One comes back and pops on its nose.
      const coming = bell(q, 0.76, 0.8, 0.84, 0.85) * k;
      const pop = bell(q, 0.84, 0.85, 0.89, 0.93) * k;
      p.gazeX = lerp(p.gazeX, 0.1, coming);
      p.gazeY = lerp(p.gazeY, 0.5, coming);
      blend(p, squeeze, pop);
      p.y -= 2 * pop;
      blend(p, happy, smoothstep(0.93, 0.97, q) * k);
    } else {
      blend(p, happy, smoothstep(0.84, 0.9, q) * k);
    }
  },
  stage(kit) {
    const { q, e, v, out, now, size, body, put, once, spawn, letter, hands, held } = kit;
    if (v === 'giant') {
      const dip = bell(q, 0.08, 0.12, 0.16, 0.2);
      const down = smoothstep(0.58, 0.64, q);
      const wx = 24;
      const wy = 8 + 12 * dip + 8 * down;
      const wr = 40 - 30 * down;
      put('wand', wx, wy, wr, 1.05);
      const a = (wr * Math.PI) / 180;
      hands.push({ x: wx - 10 * Math.sin(a) * size, y: wy + 10 * Math.cos(a) * size });
      const bubble = giantBubble(q);
      if (bubble.scale > 0.02) {
        held.push({ kind: 'bigBubble', x: body.x + bubble.x, y: body.y + bubble.y, scale: bubble.scale * clamp(out, 0, 1), sx: 1 + 0.05 * Math.sin(e / 140), rot: 0, opacity: 1 });
      }
      if (once('chapu', 0.12)) letter('ちゃぷ', 34, -4, 10);
      if (once('fuu', 0.28)) letter('ふぅ〜〜', -36, -30, -10);
      if (once('oo', 0.6)) letter('おお…', -32, -32, -8);
      if (once('waa', 0.78)) {
        spawn({ kind: 'glint', life: 700, x: -20, y: -22, scale0: 0.6, scale1: 1.4, spin: 120 });
        letter('わぁ…', 30, -40, 8);
      }
      if (once('pachin', 0.875)) {
        for (let i = 0; i < 8; i++) {
          const t = (i / 8) * Math.PI * 2;
          spawn({ kind: 'drop', life: 520, x: 30 * Math.cos(t), y: -1 + 30 * Math.sin(t), vx: 26 * Math.cos(t), vy: 26 * Math.sin(t) - 10, gravity: 90, scale0: 0.5, scale1: 0.4 });
        }
        kit.ripple(now, 28, 60, 0.5, 400);
        letter('パチン!', 28, -40, 10);
      }
      const blow = bell(q, 0.22, 0.28, 0.54, 0.57);
      const inside = bell(q, 0.72, 0.76, 0.86, 0.87);
      return { mouth: blow > 0.05 ? [0.2 * blow, 0] : inside > 0.1 ? [0.36, 0.2] : q > 0.9 ? [0.5, 1] : null, head: null };
    }
    if (v === 'dud') {
      const dip = Math.max(bell(q, 0.06, 0.1, 0.12, 0.16), bell(q, 0.36, 0.39, 0.4, 0.43));
      const shake = bell(q, 0.6, 0.62, 0.7, 0.72);
      const droop = smoothstep(0.74, 0.82, q);
      const wx = 24 + 2 * droop;
      const wy = 8 + 10 * dip + 8 * droop;
      const wr = 40 + 28 * Math.sin(e / 45) * shake + 55 * droop;
      put('wand', wx, wy, wr, 1.05);
      const a = (wr * Math.PI) / 180;
      hands.push({ x: wx - 10 * Math.sin(a) * size, y: wy + 10 * Math.cos(a) * size });
      const ringX = wx + 11 * Math.sin(a) * size;
      const ringY = wy - 11 * Math.cos(a) * size;
      // The one sad little bubble, and its end.
      if (q > 0.52 && q < 0.56) held.push({ kind: 'bubble', x: body.x + ringX + 3 * smoothstep(0.52, 0.56, q), y: body.y + ringY - 3 * smoothstep(0.52, 0.56, q), scale: 0.6 * clamp(out, 0, 1), rot: 0, opacity: 1 });
      if (once('fu1', 0.2)) {
        spawn({ kind: 'puff', life: 520, x: ringX, y: ringY, vx: 16, vy: -6, scale0: 0.5, scale1: 1 });
        letter('ふーっ', -34, -30, -10);
      }
      if (once('eh', 0.33)) letter('…あれ?', 30, -32, 8);
      if (once('fu2', 0.47)) {
        for (let i = 0; i < 2; i++) spawn({ kind: 'puff', life: 560, x: ringX, y: ringY, vx: 22 + 8 * i, vy: -8 + 8 * i, scale0: 0.6, scale1: 1.3 });
        letter('ふーーっ!!', -38, -32, -10);
      }
      if (once('puchi', 0.56)) {
        spawn({ kind: 'burst', life: 160, x: ringX + 3, y: ringY - 3, scale0: 0.15, scale1: 0.3 });
        letter('ぷち', 34, -12, 10);
      }
      if (once('furi', 0.61)) letter('ふりふり', 30, -34, 10);
      if (once('shin', 0.78)) letter('しーん…', -34, -30, -8);
      const blow = Math.max(bell(q, 0.16, 0.2, 0.26, 0.3), bell(q, 0.42, 0.46, 0.54, 0.56));
      return { mouth: blow > 0.05 ? [0.22 * blow, 0] : q > 0.76 ? [0.12, 0] : null, head: null };
    }
    const blows = [0.2, 0.46, 0.72] as const;
    const blow = Math.max(...blows.map((when) => bell(q, when - 0.06, when - 0.02, when + 0.04, when + 0.08)));
    // Held out to the side, so the ring is clear of its face.
    put('wand', 24, 8, 40, 1.05);
    hands.push({ x: 24 - 6.4 * size, y: 8 + 7.7 * size });
    blows.forEach((when, index) => {
      if (!once(`blow${index}`, when)) return;
      for (let i = 0; i < 4; i++) {
        spawn({
          kind: 'bubble',
          life: 1_700 + 500 * kit.random(),
          x: 30 + 3 * i,
          y: -1 - 2 * i,
          vx: 8 + 10 * kit.random(),
          vy: -12 - 8 * kit.random(),
          wobble: 4,
          wobbleRate: 2 + 2 * kit.random(),
          scale0: 0.8,
          scale1: 2 + kit.random(),
        });
      }
      if (index === 0) letter('ふーっ', -34, -30, -10);
    });
    if (v === 'nose') {
      // One drifts back and lands on its nose.
      const back = smoothstep(0.74, 0.84, q);
      if (q > 0.74 && q < 0.84) {
        held.push({ kind: 'bubble', x: body.x + lerp(24, 1, back), y: body.y + lerp(-16, 5, back) + 3 * Math.sin(e / 160), scale: lerp(1.6, 2.4, back), rot: 0, opacity: 1 });
      }
      if (once('pachin', 0.84)) {
        spawn({ kind: 'burst', life: 220, x: 1, y: 5, scale0: 0.35, scale1: 0.7 });
        letter('ぱちん', 28, -30, 10);
      }
      return { mouth: blow > 0.05 ? [0.32 * blow, 0] : q > 0.93 ? [0.5, 1] : null, head: null };
    }
    return { mouth: blow > 0.05 ? [0.32 * blow, 0] : q > 0.86 ? [0.4, 1] : null, head: null };
  },
};
