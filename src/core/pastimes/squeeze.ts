/** The built-in pastime `squeeze`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, fierce, halfLid, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';

export const squeezePastime: BuiltInPastime = {
  ms: 6_400,
  versions: [
    { name: 'calm', feelings: ['joy', 'proud', 'yes', 'relieved'], weight: 2 },
    { name: 'burst', feelings: ['shock', 'embarrassed', 'laugh'] },
    // The ball goes to slime and will not come off its hand.
    { name: 'slime', feelings: ['disgust', 'confused', 'laugh'] },
  ],
  leans: { stressed: 7, happy: 0.4 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'slime') {
      const working = bell(q, 0.08, 0.14, 0.36, 0.38) * k;
      const grip = Math.max(0, Math.sin(e / 260)) * working;
      const squish = bell(q, 0.38, 0.39, 0.44, 0.48) * k;
      const stare = bell(q, 0.44, 0.48, 0.58, 0.6) * k;
      const shake = bell(q, 0.6, 0.62, 0.78, 0.8) * k;
      const yuck = smoothstep(0.44, 0.52, q) * (1 - smoothstep(0.92, 0.98, q)) * k;
      blend(p, fierce, 0.5 * grip);
      p.stretch -= 0.04 * grip;
      p.gazeX = lerp(p.gazeX, 0.6, 0.6 * working);
      p.gazeY = lerp(p.gazeY, 0.4, 0.6 * working);
      blend(p, wide, squish);
      p.y -= 2 * squish;
      // Staring at its dripping hand.
      p.gazeX = lerp(p.gazeX, 0.75, Math.max(stare, shake));
      p.gazeY = lerp(p.gazeY, 0.45, Math.max(stare, shake));
      blend(p, halfLid, yuck);
      p.lid = Math.max(p.lid, 0.4 * yuck);
      p.slant += 8 * yuck;
      p.x += 1.6 * Math.sin(e / 45) * shake;
      p.rot += 6 * Math.sin(e / 45) * shake;
      p.pear += 0.2 * yuck;
      return;
    }
    const burst = v === 'burst';
    const until = burst ? 0.7 : 0.72;
    const working = bell(q, 0.08, 0.14, until - 0.02, until) * k;
    const grip = Math.max(0, Math.sin(e / 260)) * working;
    blend(p, fierce, 0.5 * grip);
    p.stretch -= 0.04 * grip;
    p.gazeX = lerp(p.gazeX, 0.6, 0.6 * working);
    p.gazeY = lerp(p.gazeY, 0.4, 0.6 * working);
    if (burst) {
      const jump = bell(q, 0.7, 0.71, 0.8, 0.88) * k;
      blend(p, wide, jump);
      p.y -= 4 * bell(q, 0.7, 0.71, 0.74, 0.8) * k;
    } else {
      // Letting it all go.
      const out = smoothstep(0.74, 0.84, q) * k;
      blend(p, halfLid, out * 0.8);
      p.pear += 0.25 * out;
      p.stretch -= 0.03 * out;
    }
  },
  stage(kit) {
    const { q, e, v, put, once, every, spawn, letter, sweat, hands } = kit;
    if (v === 'slime') {
      const working = bell(q, 0.08, 0.14, 0.36, 0.38);
      const grip = Math.max(0, Math.sin(e / 260)) * working;
      const shake = bell(q, 0.6, 0.62, 0.78, 0.8);
      const swing = 8 * Math.sin(e / 45) * shake;
      const flung = smoothstep(0.8, 0.86, q);
      if (q < 0.38) {
        put('gum', 22, 11, 0, 1.7 * (1 - 0.22 * grip), 1, 1 + 0.5 * grip);
        hands.push({ x: 24, y: 13, wx: -2 * grip });
      } else {
        // Gone to goo on its hand: it hangs, it stretches, it will not let go, then it does.
        const hx = 24 + swing * (1 - flung);
        const hy = 13 - 2 * Math.abs(swing) / 8;
        const stretch = 1 + 0.25 * Math.sin(e / 160) * (1 - flung);
        const sx = lerp(hx, 46, flung);
        const sy = lerp(hy + 6 * stretch, 25, flung * flung) - 14 * Math.sin(flung * Math.PI);
        put('slime', sx, sy, swing * 2 * (1 - flung), 1.6 * (flung < 1 ? 1 : 0.8), 1 - smoothstep(0.94, 0.99, q), 1 / stretch);
        if (q < 0.92) hands.push({ x: hx, y: hy, wx: 0 });
      }
      if (once('gyu', 0.16)) letter('ぎゅっ', 30, -30, 10);
      if (once('guni', 0.38)) {
        spawn({ kind: 'burst', life: 200, x: 22, y: 11, scale0: 0.4, scale1: 0.7 });
        letter('ぐにゅっ', -34, -30, -10);
      }
      if (q > 0.44 && q < 0.6 && every(420)) spawn({ kind: 'drop', life: 520, x: 24, y: 22, vy: 14, gravity: 40, scale0: 0.5, scale1: 0.4 });
      if (once('eww', 0.5)) letter('うぇ…', 28, -32, 10);
      if (once('bun', 0.62)) letter('ブンブン', -36, -30, -10);
      if (once('becha', 0.86)) {
        for (const side of [-1, 1]) spawn({ kind: 'drop', life: 420, x: 46 + 4 * side, y: 24, vx: 16 * side, vy: -12, gravity: 120, scale0: 0.5, scale1: 0.4 });
        letter('べちゃ', 40, -14, 10);
      }
      const ugh = smoothstep(0.44, 0.5, q);
      return { mouth: bell(q, 0.38, 0.39, 0.44, 0.48) > 0.1 ? [0.45, 0] : ugh > 0.3 && q < 0.95 ? [0.22 + 0.05 * Math.sin(e / 70), 0] : grip > 0.5 ? [0.2, 0] : null, head: null };
    }
    const burst = v === 'burst';
    const until = burst ? 0.7 : 0.72;
    const working = bell(q, 0.08, 0.14, until - 0.02, until);
    const grip = Math.max(0, Math.sin(e / 260)) * working;
    if (q < until) {
      // A ball that gives under its fingers.
      put('gum', 22, 11, 0, 1.7 * (1 - 0.22 * grip), 1, 1 + 0.5 * grip);
      hands.push({ x: 24, y: 13, wx: -2 * grip });
    } else if (!burst && q < 0.94) {
      put('gum', 22, 11, 0, 1.7 * (1 - smoothstep(0.86, 0.94, q)));
      hands.push({ x: 24, y: 13 });
    }
    if (once('gyu', 0.16)) letter('ぎゅっ', 30, -30, 10);
    if (burst) {
      if (once('pop', 0.7)) {
        spawn({ kind: 'burst', life: 260, x: 22, y: 11, scale0: 0.6, scale1: 1.2 });
        letter('ぱんっ', -32, -30, -10);
      }
      if (once('oops', 0.8)) sweat();
      const yelp = bell(q, 0.7, 0.71, 0.8, 0.86);
      return { mouth: yelp > 0.05 ? [0.6 * yelp, 0] : grip > 0.5 ? [0.2, 0] : null, head: null };
    }
    if (once('phew', 0.76)) {
      spawn({ kind: 'puff', life: 800, x: MOUTH.x + 5, y: MOUTH.y, vx: 12, vy: -4, scale0: 0.7, scale1: 1.6 });
      letter('ふぅ…', -32, -30, -8);
    }
    const sigh = bell(q, 0.74, 0.78, 0.86, 0.92);
    return { mouth: sigh > 0.05 ? [0.4 * sigh, 0.4] : grip > 0.5 ? [0.2, 0] : null, head: null };
  },
};
