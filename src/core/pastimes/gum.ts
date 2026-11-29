/** The built-in pastime `gum`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** Gum, floating: how high the bubble has lifted it. It drops the instant the bubble goes. */
function gumLift(q: number, e: number): number {
  const up = bell(q, 0.46, 0.58, 0.755, 0.76);
  return (16 + 2.4 * Math.sin(e / 300)) * up;
}

export const gumPastime: BuiltInPastime = {
  ms: 6_600,
  versions: [
    { name: 'popped', feelings: ['embarrassed', 'laugh', 'shock'] },
    { name: 'huge', feelings: ['proud', 'joy', 'smug'] },
    // So big it lifts it off its feet, until it pops.
    { name: 'float', feelings: ['excited', 'shock', 'laugh', 'scared'] },
  ],
  leans: { day: 1.3 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'float') {
      const blow = bell(q, 0.24, 0.3, 0.755, 0.76) * k;
      const rise = gumLift(q, e) * k;
      const peek = bell(q, 0.62, 0.65, 0.72, 0.75) * k;
      const land = bell(q, 0.8, 0.81, 0.84, 0.9) * k;
      const daze = smoothstep(0.84, 0.9, q) * k;
      p.gazeX = lerp(p.gazeX, 0.3, blow);
      p.gazeY = lerp(p.gazeY, 0.3, blow * (1 - peek));
      p.stretch += 0.015 * Math.sin(e / 80) * (1 - smoothstep(0.2, 0.26, q)) * k;
      p.y -= rise;
      p.pear -= 0.25 * clamp(rise / 16, 0, 1);
      p.rot += 6 * Math.sin(e / 380) * clamp(rise / 16, 0, 1);
      // Up here! Then: down there is a long way.
      blend(p, wide, bell(q, 0.48, 0.52, 0.6, 0.64) * k + peek);
      blend(p, happy, bell(q, 0.54, 0.58, 0.6, 0.63) * 0.8 * k);
      p.gazeX = lerp(p.gazeX, -0.7, peek);
      p.gazeY = lerp(p.gazeY, 0.9, peek);
      p.slant += 12 * peek;
      p.x += 1.2 * Math.sin(e / 40) * peek;
      blend(p, wide, bell(q, 0.755, 0.76, 0.8, 0.82) * k);
      blend(p, squeeze, land);
      p.stretch -= 0.2 * land;
      p.y += 3 * land;
      blend(p, halfLid, daze * 0.6);
      p.rot += 7 * Math.sin(e / 160) * daze * (1 - smoothstep(0.94, 1, q));
      p.blush = Math.max(p.blush, 0.7 * daze);
      return;
    }
    const huge = v === 'huge';
    const blow = huge ? bell(q, 0.24, 0.3, 0.84, 0.92) : bell(q, 0.24, 0.3, 0.775, 0.78);
    p.gazeX *= 1 - blow * k;
    p.gazeY = lerp(p.gazeY, 0.75, blow * k);
    p.pear += 0.22 * blow * smoothstep(0.3, 0.75, q) * k;
    p.stretch += 0.015 * Math.sin(e / 80) * (1 - smoothstep(0.2, 0.26, q)) * k;
    if (huge) {
      const pride = smoothstep(0.92, 0.97, q);
      blend(p, halfLid, pride * 0.7 * k);
      p.rot -= 6 * pride * k;
    } else {
      const popped = bell(q, 0.78, 0.785, 0.88, 0.94);
      const sheepish = smoothstep(0.9, 0.96, q);
      blend(p, wide, popped * k);
      p.y -= 3 * popped * k;
      blend(p, happy, sheepish * 0.8 * k);
      p.blush = Math.max(p.blush, 0.8 * Math.max(popped * 0.5, sheepish) * k);
    }
  },
  stage(kit) {
    const { q, e, v, now, body, put, once, every, spawn, letter, sweat, hands } = kit;
    if (v === 'float') {
      const chew = 1 - smoothstep(0.2, 0.26, q);
      const grow = smoothstep(0.26, 0.56, q);
      if (q < 0.76 && grow > 0) {
        // Hanging from its mouth and swelling downward, so its eyes stay clear above it.
        const r = lerp(0.5, 4, grow) + 0.12 * Math.sin(e / 70) * grow;
        // While it is lifted the body is drawn lower than its spring says, so the bubble drops with it.
        put('gum', MOUTH.x + body.eyeShiftX * 0.8 + 16 * grow, MOUTH.y + 16 * grow + 0.6 * gumLift(q, e), 0, r, 1, 1 + 0.05 * Math.sin(e / 110) * grow);
      }
      // Bits of it stuck on its cheeks, peeled off one by one.
      if (q >= 0.76 && q < 0.97) {
        const fade = 1 - smoothstep(0.92, 0.97, q);
        put('gum', -15, 9, 0, 0.55 * fade, 1, 1.4);
        if (q < 0.9) put('gum', 16, 7, 0, 0.5 * fade, 1, 1.3);
        if (q > 0.88) hands.push({ x: 18, y: 8, wx: 1.5 * Math.sin(e / 60) });
      }
      if (once('fuwa', 0.5)) letter('ふわっ', -34, -30, -10);
      if (once('high', 0.64)) {
        sweat();
        letter('たかい…', 28, -30, 10);
      }
      if (once('pop', 0.76)) {
        spawn({ kind: 'burst', life: 260, x: MOUTH.x + 15, y: MOUTH.y + 16, scale0: 1, scale1: 1.7 });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          spawn({ kind: 'puff', life: 520, x: MOUTH.x + 15 + 16 * Math.cos(a), y: MOUTH.y + 16 + 16 * Math.sin(a), vx: 30 * Math.cos(a), vy: 30 * Math.sin(a), scale0: 0.8, scale1: 1.4 });
        }
        kit.ripple(now, 26, 64, 0.6, 400);
        letter('パン!', 26, -36, 12);
      }
      if (once('thud', 0.81)) {
        for (const side of [-1, 1]) spawn({ kind: 'dust', life: 560, x: 14 * side, y: 25, vx: 20 * side, vy: -6, scale0: 1, scale1: 1.8 });
        letter('ドスン', -34, -26, -10);
      }
      if (q > 0.86 && every(700)) spawn({ kind: 'spark', life: 600, x: 18 * kit.flip(), y: -30, vx: -10 * kit.flip(), vy: -2, scale0: 0.5, scale1: 0.9, spin: 300 });
      const mouth: [number, number] | null =
        chew > 0.05 ? [(0.18 + 0.24 * Math.abs(Math.sin(e / 95))) * chew, 0.3] : q < 0.76 ? [0.3, 0] : q < 0.84 ? [0.55, 0] : [0.18, 0];
      return { mouth, head: null };
    }
    const huge = v === 'huge';
    const chew = 1 - smoothstep(0.2, 0.26, q);
    const grow = smoothstep(0.26, huge ? 0.8 : 0.76, q);
    const gone = huge ? q >= 0.93 : q >= 0.78;
    if (!gone && grow > 0) {
      const r = (lerp(0.5, huge ? 4.4 : 3.5, grow) + 0.12 * Math.sin(e / 70) * grow) * (huge ? 1 - smoothstep(0.85, 0.93, q) : 1);
      // It swells forward and down from its mouth, so its eyes peek over the top.
      if (r > 0.05) put('gum', MOUTH.x + body.eyeShiftX * 0.8 + (huge ? 12 : 8) * grow, MOUTH.y + (huge ? 12.5 : 7) * grow, 0, r);
    }
    if (huge) {
      if (once('wow', 0.8)) {
        spawn({ kind: 'glint', life: 560, x: 24, y: -18, scale0: 0.7, scale1: 1.8, spin: 160 });
        letter('おお〜', 26, -34, 10);
      }
    } else if (once('pop', 0.78)) {
      spawn({ kind: 'burst', life: 240, x: MOUTH.x + 8, y: MOUTH.y + 7, scale0: 0.8, scale1: 1.5 });
      for (const side of [-1, 1]) {
        spawn({ kind: 'puff', life: 520, x: MOUTH.x + 8 + 10 * side, y: MOUTH.y + 7, vx: 22 * side, vy: -8, scale0: 0.7, scale1: 1.3 });
      }
      letter('パン', 26, -30, 12);
    }
    const mouth: [number, number] | null =
      chew > 0.05 ? [(0.18 + 0.24 * Math.abs(Math.sin(e / 95))) * chew, 0.3] : !gone ? [0.3, 0] : !huge && q < 0.9 ? [0.5, 0.1] : null;
    return { mouth, head: null };
  },
};
