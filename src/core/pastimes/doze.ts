/** The built-in pastime `doze`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { asleep, blend, halfLid, happy, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

export const dozePastime: BuiltInPastime = {
  ms: 6_400,
  versions: [
    { name: 'caught', feelings: ['embarrassed', 'nervous', 'shy'], weight: 2 },
    { name: 'deep', feelings: ['sleepy', 'relieved', 'joy'] },
    // The falling dream: a jolt that throws it awake.
    { name: 'falling', feelings: ['scared', 'shock', 'relieved', 'panic'] },
    // A nose bubble that breathes with it, until it pops.
    { name: 'bubble', feelings: ['confused', 'embarrassed', 'shock'] },
  ],
  leans: { night: 2.5, morning: 0.5, tired: 5 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'falling' || v === 'bubble') {
      const falling = v === 'falling';
      const until = falling ? 0.655 : 0.8;
      const nod = smoothstep(0.08, 0.5, q) * (1 - smoothstep(until, until + 0.01, q)) * k;
      const sink = nod * (0.8 + 0.2 * Math.sin(e / (falling ? 330 : 520)));
      blend(p, asleep, smoothstep(0.2, 0.45, q) * (1 - smoothstep(until, until + 0.01, q)) * k);
      p.lid = Math.max(p.lid, 0.5 * nod);
      p.rot += 13 * sink;
      p.y += 2.5 * sink;
      p.pear += 0.35 * sink;
      if (falling) {
        // The dream: a frown, a drop, and the jolt.
        const dream = bell(q, 0.56, 0.6, 0.65, 0.655) * k;
        p.slant += 12 * dream;
        p.y += 3 * dream;
        p.x += 0.5 * Math.sin(e / 40) * dream;
        const jolt = bell(q, 0.655, 0.665, 0.7, 0.74) * k;
        const pant = bell(q, 0.7, 0.74, 0.84, 0.88) * k;
        // Wide awake, all at once, and staying that way while its heart races.
        const awake = Math.max(jolt, pant);
        blend(p, wide, awake);
        p.open += 0.3 * awake;
        p.w += 0.2 * awake;
        p.y -= 11 * jolt;
        p.stretch += 0.16 * jolt;
        p.slant += 10 * pant;
        p.gazeX = lerp(p.gazeX, 0.8 * Math.sin((q - 0.7) * 40), pant);
        p.stretch += 0.03 * Math.sin(e / 90) * pant;
        const relief = smoothstep(0.86, 0.92, q) * k;
        blend(p, halfLid, relief * 0.6);
        p.slant += 6 * relief;
        p.pear += 0.3 * relief;
      } else {
        // Breathing in and out through a bubble on its nose.
        p.stretch += 0.03 * Math.sin(e / 520) * nod;
        const pop = bell(q, 0.8, 0.805, 0.84, 0.88) * k;
        blend(p, wide, pop);
        p.y -= 4 * bell(q, 0.8, 0.805, 0.82, 0.86) * k;
        const lost = smoothstep(0.84, 0.88, q) * k;
        p.gazeX = lerp(p.gazeX, 0.7 * Math.sin((q - 0.84) * 30), lost * (1 - smoothstep(0.94, 0.98, q)));
        p.slant += 9 * lost;
        p.lid = Math.max(p.lid, 0.3 * lost);
        p.blush = Math.max(p.blush, 0.6 * lost);
      }
      return;
    }
    const deep = v === 'deep';
    const until = deep ? 0.86 : 0.7;
    const nod = smoothstep(0.08, deep ? 0.5 : 0.66, q) * (1 - smoothstep(until, until + 0.04, q)) * k;
    // Head sinking, catching itself, sinking further.
    const sink = nod * (0.75 + 0.25 * Math.sin(e / 330));
    blend(p, asleep, smoothstep(0.2, 0.5, q) * (1 - smoothstep(until, until + 0.04, q)) * k);
    p.lid = Math.max(p.lid, 0.5 * nod);
    p.rot += 13 * sink;
    p.y += 2.5 * sink;
    p.pear += 0.35 * sink;
    if (deep) {
      blend(p, halfLid, smoothstep(0.9, 0.95, q) * 0.8 * k);
    } else {
      const jolt = bell(q, 0.71, 0.73, 0.8, 0.86) * k;
      const sheepish = smoothstep(0.86, 0.93, q) * k;
      blend(p, wide, jolt);
      p.y -= 5 * jolt;
      p.x += 1.4 * Math.sin(e / 36) * jolt;
      blend(p, happy, sheepish * 0.8);
      p.blush = Math.max(p.blush, 0.8 * Math.max(jolt * 0.5, sheepish));
    }
  },
  stage(kit) {
    const { q, e, v, out, now, body, emotes, once, every, spawn, letter, sweat, hands, held } = kit;
    if (v === 'falling') {
      if (emotes.sleep) {
        for (const [name, when] of [['z1', 0.34], ['z2', 0.46], ['z3', 0.56]] as const) {
          if (once(name, when)) spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
        }
      }
      if (once('fuwa', 0.6)) letter('ふわっ…', -34, -26, -8);
      if (once('biku', 0.656)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 480, x: 0, y: -36, scale0: 0.9, scale1: 1.2 });
        kit.ripple(now, 26, 62, 0.6, 400);
        letter('ビクッ!!', 26, -38, 12);
      }
      if (q > 0.7 && q < 0.86 && every(300)) sweat();
      if (once('phew', 0.88)) {
        spawn({ kind: 'puff', life: 800, x: MOUTH.x + 5, y: MOUTH.y, vx: 12, vy: -4, scale0: 0.7, scale1: 1.5 });
        letter('ゆめか…', -34, -30, -8);
      }
      // Flung out at the jolt, then a hand on its racing heart.
      if (q > 0.655 && q < 0.72) hands.push({ x: -33, y: -18 }, { x: 33, y: -18 });
      else if (q >= 0.72 && q < 0.94) hands.push({ x: -13, y: 19, wy: 0.8 * Math.sin(e / 70) });
      const gasp = bell(q, 0.655, 0.665, 0.72, 0.76);
      const pant = bell(q, 0.72, 0.74, 0.84, 0.88);
      return { mouth: gasp > 0.05 ? [0.7 * gasp, 0] : pant > 0.05 ? [(0.25 + 0.15 * Math.abs(Math.sin(e / 110))) * pant, 0] : null, head: null };
    }
    if (v === 'bubble') {
      const blowing = smoothstep(0.3, 0.36, q) * (q < 0.8 ? 1 : 0);
      if (blowing > 0.02) {
        // It swells away from its nose, so its eyes stay clear.
        const swell = lerp(1, 3.4, smoothstep(0.3, 0.78, q)) * (0.72 + 0.28 * Math.sin(e / 520));
        held.push({ kind: 'bubble', x: body.x + 5 + 3.4 * swell, y: body.y + 9 + 1.6 * swell, scale: swell * blowing * clamp(out, 0, 1), rot: 0, opacity: 1 });
      }
      if (emotes.sleep) {
        for (const [name, when] of [['z1', 0.4], ['z2', 0.54], ['z3', 0.68]] as const) {
          if (once(name, when)) spawn({ kind: 'z', life: 1_200, x: -20, y: -20, vx: -6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
        }
      }
      if (once('suya', 0.36)) letter('すや〜', -34, -30, -8);
      if (once('pop', 0.8)) {
        spawn({ kind: 'burst', life: 220, x: 20, y: 14, scale0: 0.5, scale1: 0.9 });
        for (let i = 0; i < 4; i++) spawn({ kind: 'drop', life: 420, x: 20, y: 14, vx: -20 + 13 * i, vy: -18, gravity: 120, scale0: 0.4, scale1: 0.35 });
        letter('パチン', 28, -34, 10);
      }
      if (once('huh', 0.86)) {
        spawn({ kind: 'question', life: 1_000, x: 24, y: -30, vy: -3, scale0: 0.4, scale1: 0.5 });
        letter('ん…?', -32, -30, -8);
      }
      if (q > 0.9 && q < 0.98) hands.push({ x: 14, y: 7, wx: 1.6 * Math.sin(e / 60) });
      const startle = bell(q, 0.8, 0.805, 0.84, 0.88);
      return { mouth: startle > 0.05 ? [0.5 * startle, 0] : q > 0.4 && q < 0.8 ? [0.12, 0] : q > 0.86 ? [0.16, 0] : null, head: null };
    }
    const deep = v === 'deep';
    if (emotes.sleep) {
      const zs: readonly (readonly [string, number])[] = deep
        ? [['z1', 0.36], ['z2', 0.48], ['z3', 0.6], ['z4', 0.72], ['z5', 0.82]]
        : [['z1', 0.36], ['z2', 0.52], ['z3', 0.66]];
      for (const [name, when] of zs) {
        if (once(name, when)) spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
      }
    }
    if (deep) {
      // Waking slowly, with a yawn.
      const yawn = bell(q, 0.88, 0.91, 0.96, 0.995);
      return { mouth: yawn > 0.05 ? [0.85 * yawn, 0] : null, head: null };
    }
    if (once('ha', 0.72)) {
      letter('はっ', 26, -36, 10);
      if (emotes.manga) spawn({ kind: 'shock', life: 420, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
    }
    if (once('sweat', 0.78)) sweat();
    const gape = bell(q, 0.72, 0.74, 0.8, 0.86);
    return { mouth: gape > 0.05 ? [0.5 * gape, 0] : null, head: null };
  },
};
