/** The built-in pastime `workout`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, fierce, halfLid, happy, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

export const workoutPastime: BuiltInPastime = {
  ms: 7_200,
  versions: [
    { name: 'strong', feelings: ['determined', 'proud', 'excited'], weight: 2 },
    { name: 'wiped', feelings: ['sleepy', 'sad', 'cry', 'exhausted'] },
    // The dumbbell does not move. At all.
    { name: 'heavy', feelings: ['sulk', 'exhausted', 'embarrassed'] },
  ],
  leans: { morning: 1.8, night: 0.3, stressed: 3, tired: 0.2 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'heavy') {
      const ready = bell(q, 0.06, 0.1, 0.16, 0.2) * k;
      const strain = bell(q, 0.2, 0.24, 0.5, 0.52) * k;
      const grow = smoothstep(0.2, 0.5, q);
      const heave = bell(q, 0.52, 0.54, 0.58, 0.585) * k;
      const flung = bell(q, 0.585, 0.59, 0.62, 0.66) * k;
      const sit = bell(q, 0.64, 0.68, 0.82, 0.84) * k;
      const sulk = smoothstep(0.84, 0.9, q) * k;
      blend(p, fierce, ready);
      p.gazeY = lerp(p.gazeY, 0.8, Math.max(ready, strain, sit));
      p.gazeX = lerp(p.gazeX, 0, Math.max(ready, strain));
      blend(p, squeeze, Math.max(strain, heave));
      p.stretch += (0.06 + 0.06 * grow) * strain + 0.16 * heave;
      p.y -= 2 * strain + 4 * heave;
      p.x += (0.4 + 1.2 * grow) * Math.sin(e / 28) * strain;
      p.blush = Math.max(p.blush, (0.4 + 0.8 * grow) * strain + heave);
      // The grip goes: over backwards.
      blend(p, wide, flung);
      p.y -= 8 * flung;
      p.rot -= 30 * flung;
      p.x -= 6 * flung;
      p.stretch -= 0.12 * bell(q, 0.62, 0.63, 0.66, 0.7) * k;
      p.slant += 9 * sit;
      p.pear += 0.3 * sit;
      blend(p, halfLid, sulk);
      p.lid = Math.max(p.lid, 0.45 * sulk);
      p.slant -= 6 * sulk;
      p.rot += 8 * sulk;
      p.gazeX = lerp(p.gazeX, -0.8, sulk);
      p.pear += 0.25 * sulk;
      return;
    }
    const wiped = v === 'wiped';
    const count = wiped ? 3 : 4;
    const reps = bell(q, 0.08, 0.1, 0.1 + count * 0.175, 0.12 + count * 0.175) * k;
    const phase = clamp((q - 0.1) / 0.7, 0, 0.999) * 4;
    const down = Math.sin(Math.PI * (phase % 1)) * reps;
    blend(p, fierce, 0.6 * reps);
    p.y += 4.5 * down;
    p.stretch -= 0.13 * down;
    p.gazeX *= 1 - reps;
    if (wiped) {
      // Down for the fourth, and staying there.
      const flat = smoothstep(0.64, 0.72, q) * k;
      p.y += 5 * flat;
      p.stretch -= 0.16 * flat - 0.02 * Math.sin(e / 160) * flat;
      p.pear += 0.4 * flat;
      blend(p, halfLid, flat * 0.8);
      p.slant += 8 * flat;
    } else {
      const flex = smoothstep(0.84, 0.9, q) * k;
      blend(p, happy, flex * 0.6);
      p.pear -= 0.3 * flex;
      p.stretch += 0.04 * flex;
    }
  },
  stage(kit) {
    const { q, e, v, put, once, every, spawn, letter, sweat, hands } = kit;
    if (v === 'heavy') {
      // On the floor in front of it, and there it stays: it only ever trembles.
      const strain = bell(q, 0.2, 0.24, 0.5, 0.52);
      const heave = bell(q, 0.52, 0.54, 0.58, 0.585);
      const tremble = 0.4 * Math.sin(e / 25) * (strain + heave);
      put('dumbbell', tremble, 23 - 1.5 * heave, 0, 1.05);
      if (q > 0.18 && q < 0.585) hands.push({ x: -14, y: 23 - 1.5 * heave, wx: 0.6 * Math.sin(e / 28) * strain }, { x: 14, y: 23 - 1.5 * heave, wx: -0.6 * Math.sin(e / 28) * strain });
      else if (q > 0.585 && q < 0.66) hands.push({ x: -32, y: -18 }, { x: 32, y: -18 });
      else if (q > 0.7 && q < 0.82) hands.push({ x: 12, y: 15 + 2.5 * Math.max(0, Math.sin(e / 70)) });
      if (once('yosh', 0.1)) letter('よしっ', 28, -34, 10);
      if (once('gunu', 0.3)) letter('ぐぬぬ…', -36, -30, -10);
      if (q > 0.3 && q < 0.52 && every(300)) sweat();
      if (once('fun', 0.53)) letter('ふんっ!!', 28, -38, 12);
      if (once('slip', 0.59)) {
        for (const side of [-1, 1]) spawn({ kind: 'puff', life: 420, x: 14 * side, y: 20, vx: 18 * side, vy: -10, scale0: 0.5, scale1: 1 });
        letter('すぽっ', -34, -32, -10);
      }
      if (once('thud', 0.63)) for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 12 * side, y: 25, vx: 16 * side, vy: -6, scale0: 1, scale1: 1.6 });
      if (once('tsun', 0.72)) letter('ツンツン', 32, -24, 10);
      if (once('mou', 0.88)) letter('もういい…', -36, -30, -8);
      const grit = bell(q, 0.2, 0.24, 0.585, 0.6);
      return { mouth: grit > 0.05 ? [0.16, 0] : bell(q, 0.585, 0.59, 0.62, 0.66) > 0.1 ? [0.5, 0] : q > 0.86 ? [0.1, 0] : null, head: null };
    }
    const wiped = v === 'wiped';
    const count = wiped ? 3 : 4;
    const reps = bell(q, 0.08, 0.1, 0.1 + count * 0.175, 0.12 + count * 0.175);
    const phase = clamp((q - 0.1) / 0.7, 0, 0.999) * 4;
    const down = Math.sin(Math.PI * (phase % 1)) * reps;
    for (let i = 0; i < count; i++) {
      if (!once(`rep${i}`, 0.1 + (i + 0.5) * 0.175)) continue;
      letter(String(i + 1), i % 2 ? -30 : 28, -32, 0);
      if (i >= 2) sweat();
    }
    if (wiped) {
      const flat = smoothstep(0.64, 0.72, q);
      if (flat > 0.3) hands.push({ x: -29, y: 17 }, { x: 29, y: 17 });
      else hands.push({ x: -24, y: 6 - 14 * down }, { x: 24, y: 6 - 14 * down });
      if (once('pant', 0.76)) letter('ぜぇぜぇ', 28, -22, 8);
      if (flat > 0.8 && every(620)) sweat();
      return { mouth: flat > 0.3 ? [0.3 + 0.2 * Math.abs(Math.sin(e / 160)), 0] : down > 0.6 ? [0.3, 0] : null, head: null };
    }
    const flex = smoothstep(0.84, 0.9, q);
    if (flex > 0.3) hands.push({ x: -27, y: -15 }, { x: 27, y: -15 });
    else hands.push({ x: -24, y: 6 - 14 * down }, { x: 24, y: 6 - 14 * down });
    if (once('flex', 0.86)) spawn({ kind: 'glint', life: 520, x: 30, y: -24, scale0: 0.7, scale1: 1.7, spin: 180 });
    return { mouth: flex > 0.3 ? [0.5, 1] : down > 0.6 ? [0.3, 0] : null, head: null };
  },
};
