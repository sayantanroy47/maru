/** The built-in pastime `sneeze`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';

/** A chain of sneezes: when each one goes, and how hard. The fourth is the big one; the last, a tiny afterthought. */
const CHAIN_SNEEZES = [
  [0.24, 0.6],
  [0.33, 0.75],
  [0.43, 0.9],
  [0.54, 1.3],
  [0.9, 0.4],
] as const;

const CHAIN_WORDS = ['くしゅ', 'くしゅん', 'へっくし', 'ぶぇっくしょん!!', 'くちゅ'] as const;

export const sneezePastime: BuiltInPastime = {
  ms: 4_400,
  versions: [
    { name: 'big', feelings: ['embarrassed', 'shock', 'laugh'], weight: 3 },
    { name: 'false', feelings: ['confused', 'nervous', 'sulk'] },
    // One, two, three, four, and it cannot stop.
    { name: 'chain', feelings: ['exhausted', 'confused', 'laugh'] },
    // Held in with both hands: it puffs up, and lets out a squeak.
    { name: 'stifled', feelings: ['relieved', 'proud', 'embarrassed'] },
  ],
  leans: {},
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'chain') {
      // One after another, each one throwing it a different way, the fourth the biggest.
      let gasp = 0;
      let achoo = 0;
      let side = 1;
      for (let i = 0; i < CHAIN_SNEEZES.length; i++) {
        const [when, power] = CHAIN_SNEEZES[i] ?? [0, 0];
        gasp = Math.max(gasp, bell(q, when - 0.07, when - 0.015, when - 0.002, when + 0.004) * Math.min(1, power));
        const hit = bell(q, when, when + 0.008, when + 0.045, when + 0.075) * power;
        if (hit > achoo) {
          achoo = hit;
          side = i % 2 ? -1 : 1;
        }
      }
      gasp *= k;
      achoo *= k;
      // Watery-eyed and helpless between them.
      const wrecked = bell(q, 0.26, 0.3, 0.58, 0.62) * k;
      p.slant += 9 * wrecked;
      p.lid = Math.max(p.lid, 0.22 * wrecked);
      p.blush = Math.max(p.blush, 0.6 * wrecked);
      blend(p, squeeze, gasp * 0.6 + achoo);
      p.slant += 10 * gasp;
      p.stretch += 0.07 * gasp - 0.09 * achoo;
      p.rot += -7 * gasp + 13 * side * achoo;
      p.y += -2 * gasp + 4 * achoo;
      const daze = bell(q, 0.6, 0.64, 0.82, 0.84) * k;
      blend(p, halfLid, daze * 0.7);
      p.lid = Math.max(p.lid, 0.4 * daze);
      p.rot += 7 * Math.sin(e / 170) * daze;
      p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 170), daze);
      const done = smoothstep(0.92, 0.97, q) * k;
      blend(p, halfLid, done * 0.8);
      p.slant += 8 * done;
      p.pear += 0.25 * done;
      p.blush = Math.max(p.blush, 0.6 * Math.max(daze, done));
      return;
    }
    if (v === 'stifled') {
      const gasp = Math.max(bell(q, 0.08, 0.16, 0.2, 0.26), bell(q, 0.26, 0.33, 0.36, 0.38)) * k;
      const hold = bell(q, 0.36, 0.4, 0.58, 0.6) * k;
      const strain = smoothstep(0.38, 0.58, q) * hold;
      const muffle = bell(q, 0.6, 0.605, 0.63, 0.68) * k;
      const safe = smoothstep(0.68, 0.76, q) * k;
      blend(p, squeeze, gasp * 0.6 + hold);
      p.slant += 10 * gasp;
      p.stretch += 0.07 * gasp - 0.06 * hold;
      p.rot -= 7 * gasp;
      // Puffing up with it.
      p.pear += 0.45 * strain;
      p.square += 0.2 * strain;
      p.x += 1.4 * Math.sin(e / 30) * strain;
      p.blush = Math.max(p.blush, 1.1 * strain);
      blend(p, wide, muffle);
      p.y -= 4 * muffle;
      p.stretch += 0.1 * muffle;
      blend(p, happy, safe);
      blend(p, halfLid, safe * 0.4);
      p.rot -= 6 * safe;
      p.blush = Math.max(p.blush, 0.6 * safe);
      return;
    }
    const gasp = Math.max(bell(q, 0.08, 0.16, 0.2, 0.26), bell(q, 0.3, 0.4, 0.44, 0.5), bell(q, 0.52, 0.6, 0.62, 0.64)) * k;
    blend(p, squeeze, gasp * 0.6);
    p.slant += 10 * gasp;
    p.stretch += 0.07 * gasp;
    p.rot -= 7 * gasp;
    p.y -= 2 * gasp;
    if (v === 'false') {
      // It never came.
      const puzzled = bell(q, 0.64, 0.68, 0.92, 0.98) * k;
      p.gazeX = lerp(p.gazeX, 0.8 * Math.sin((q - 0.66) * 26), puzzled);
      p.slant += 8 * puzzled;
      p.rot += 6 * puzzled;
    } else {
      const achoo = bell(q, 0.64, 0.66, 0.72, 0.8) * k;
      const after = smoothstep(0.8, 0.88, q) * k;
      blend(p, squeeze, achoo);
      p.stretch -= 0.1 * achoo;
      p.rot += 14 * achoo;
      p.y += 4 * achoo;
      blend(p, halfLid, after * 0.7);
      p.blush = Math.max(p.blush, 0.6 * after);
    }
  },
  stage(kit) {
    const { q, e, v, now, once, every, spawn, letter, sweat, hands } = kit;
    if (v === 'chain') {
      let open = 0;
      for (let i = 0; i < CHAIN_SNEEZES.length; i++) {
        const [when, power] = CHAIN_SNEEZES[i] ?? [0, 0];
        open = Math.max(open, 0.5 * bell(q, when - 0.07, when - 0.015, when - 0.002, when) * Math.min(1, power), bell(q, when, when + 0.006, when + 0.03, when + 0.06) * Math.min(1, power));
        if (!once(`achoo${i}`, when)) continue;
        const side = i % 2 ? -1 : 1;
        const big = power > 1;
        letter(CHAIN_WORDS[i] ?? 'くしゅん', (big ? 0 : 26) * side + (big ? -6 : 0), big ? -42 : -32 - 4 * i, 10 * side);
        for (let j = 0; j < (big ? 4 : 2); j++) {
          spawn({ kind: 'puff', life: 520, x: MOUTH.x + 6 * side, y: MOUTH.y + 2, vx: (18 + 10 * j) * side, vy: 6 - 6 * j, scale0: 0.6 * power, scale1: 1.2 * power });
        }
        if (big) kit.ripple(now, 28, 64, 0.7, 520);
      }
      if (once('ha', 0.12)) letter('は…', 22, -30, 6);
      if (once('zubi', 0.66)) letter('ずび', -30, -28, -8);
      if (q > 0.62 && q < 0.82) hands.push({ x: 14, y: 7, wx: 1.4 * Math.sin(e / 60) });
      return { mouth: open > 0.05 ? [0.95 * open, 0.2] : q > 0.62 && q < 0.84 ? [0.14, 0] : null, head: null };
    }
    if (v === 'stifled') {
      const gasp = Math.max(bell(q, 0.08, 0.16, 0.2, 0.26), bell(q, 0.26, 0.33, 0.36, 0.38));
      if (once('ha1', 0.1)) letter('は', 22, -30, 6);
      if (once('ha2', 0.28)) letter('はっ…', 26, -34, 10);
      // Both hands clamped over its mouth.
      if (q > 0.35 && q < 0.66) hands.push({ x: 1, y: 12.5, wx: 0.8 * Math.sin(e / 30) }, { x: 5, y: 15, wx: -0.8 * Math.sin(e / 30) });
      if (once('mm', 0.44)) letter('むぐぐ', -36, -30, -10);
      if (q > 0.42 && q < 0.58 && every(260)) sweat();
      if (once('pshu', 0.6)) {
        // It has to come out somewhere.
        for (const side of [-1, 1]) spawn({ kind: 'puff', life: 560, x: 18 * side, y: -22, vx: 14 * side, vy: -16, scale0: 0.5, scale1: 1.2 });
        letter('ぷしゅっ', 28, -38, 10);
      }
      if (once('safe', 0.74)) {
        spawn({ kind: 'glint', life: 520, x: 24, y: -20, scale0: 0.6, scale1: 1.4, spin: 160 });
        letter('セーフ', -32, -30, -8);
      }
      return { mouth: gasp > 0.05 ? [0.5 * gasp, 0] : q > 0.74 ? [0.32, 1] : null, head: null };
    }
    const gasp = Math.max(bell(q, 0.08, 0.16, 0.2, 0.26), bell(q, 0.3, 0.4, 0.44, 0.5), bell(q, 0.52, 0.6, 0.62, 0.64));
    if (once('ha1', 0.1)) letter('は', 22, -30, 6);
    if (once('ha2', 0.32)) letter('はっ', 26, -34, 10);
    if (v === 'false') {
      if (once('huh', 0.7)) {
        spawn({ kind: 'question', life: 1_000, x: 24, y: -30, vy: -3, scale0: 0.4, scale1: 0.5 });
        letter('あれ?', -32, -30, -10);
      }
      return { mouth: gasp > 0.05 ? [0.5 * gasp, 0] : q > 0.66 && q < 0.92 ? [0.18, 0] : null, head: null };
    }
    const achoo = bell(q, 0.64, 0.66, 0.72, 0.8);
    if (once('achoo', 0.65)) {
      letter('くしゅん!', 22, -36, 12);
      kit.ripple(now, 28, 58, 0.6, 480);
      for (const side of [-1, 1]) {
        spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * side, y: MOUTH.y + 2, vx: 26 * side, vy: 6, scale0: 0.7, scale1: 1.4 });
      }
    }
    // A hand to its nose afterwards.
    if (q > 0.82 && q < 0.97) hands.push({ x: 5, y: 9, wx: 1.2 * Math.sin(e / 70) });
    return { mouth: achoo > 0.05 ? [0.95 * achoo, 0.2] : gasp > 0.05 ? [0.5 * gasp, 0] : null, head: null };
  },
};
