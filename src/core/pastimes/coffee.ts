/** The built-in pastime `coffee`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** Coffee: what happens when, for each way it can go. */
function coffeeBeats(q: number, v: string): { sip: number; burn: number; blow: number; sigh: number; peer: number } {
  if (v === 'hot') {
    return {
      sip: Math.max(bell(q, 0.14, 0.22, 0.27, 0.3), bell(q, 0.76, 0.82, 0.88, 0.92)),
      burn: bell(q, 0.3, 0.32, 0.4, 0.46),
      blow: bell(q, 0.46, 0.5, 0.68, 0.72),
      sigh: bell(q, 0.92, 0.94, 0.97, 0.995),
      peer: 0,
    };
  }
  if (v === 'empty') {
    return { sip: bell(q, 0.14, 0.22, 0.34, 0.4), burn: 0, blow: 0, sigh: 0, peer: bell(q, 0.44, 0.52, 0.84, 0.92) };
  }
  return {
    sip: Math.max(bell(q, 0.14, 0.22, 0.36, 0.42), bell(q, 0.56, 0.64, 0.76, 0.82)),
    burn: 0,
    blow: 0,
    sigh: Math.max(bell(q, 0.42, 0.46, 0.52, 0.56), bell(q, 0.82, 0.86, 0.92, 0.96)),
    peer: 0,
  };
}

/** Bitter coffee: a first sip, and a brave second one once the sugar is in. */
function bitterSip(q: number): number {
  return Math.max(bell(q, 0.14, 0.2, 0.25, 0.28), bell(q, 0.72, 0.78, 0.85, 0.88));
}

/** When each sugar cube lands in the mug. */
const SUGAR_PLOPS = [
  ['plop0', 0.5],
  ['plop1', 0.58],
  ['plop2', 0.66],
] as const;

/** How long each cube is held up before it lands. */
const SUGAR_HOLD = 0.07;

/** Which sugar cube is on its way in, or -1. */
function sugarIndex(q: number): number {
  for (let i = 0; i < SUGAR_PLOPS.length; i++) {
    const when = SUGAR_PLOPS[i]?.[1] ?? 0;
    if (q >= when - SUGAR_HOLD && q < when + 0.006) return i;
  }
  return -1;
}

/** How far the current sugar cube is through being held up and dropped, 0..1. */
function sugarDrop(q: number): number {
  const i = sugarIndex(q);
  if (i < 0) return 0;
  const when = SUGAR_PLOPS[i]?.[1] ?? 0;
  return clamp((q - (when - SUGAR_HOLD)) / (SUGAR_HOLD + 0.006), 0, 1);
}

export const coffeePastime: BuiltInPastime = {
  ms: 9_000,
  versions: [
    { name: 'good', feelings: ['joy', 'love', 'relieved', 'determined'], weight: 3 },
    { name: 'hot', feelings: ['shock', 'cry', 'embarrassed', 'panic'] },
    { name: 'empty', feelings: ['sad', 'confused', 'sulk'] },
    // Too bitter, so in go the sugar cubes, one, two, three: then it is just right.
    { name: 'bitter', feelings: ['relieved', 'smug', 'joy'] },
  ],
  leans: { morning: 4, night: 0.3, tired: 5 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'bitter') {
      const sip = bitterSip(q);
      const yuck = bell(q, 0.27, 0.29, 0.38, 0.44) * k;
      const sugar = bell(q, 0.42, 0.46, 0.66, 0.7) * k;
      const brave = bell(q, 0.7, 0.74, 0.86, 0.88) * k;
      const bliss = smoothstep(0.86, 0.91, q) * k;
      blend(p, squeeze, yuck);
      p.slant += 12 * yuck;
      p.x += 1.4 * Math.sin(e / 32) * yuck;
      p.stretch -= 0.09 * yuck;
      p.pear += 0.25 * yuck;
      // Counting the sugar in, very seriously.
      p.gazeX = lerp(p.gazeX, 0.75, sugar);
      p.gazeY = lerp(p.gazeY, 0.1 + 0.45 * sugarDrop(q), sugar);
      p.slant -= 8 * sugar;
      // The second sip, one eye shut in case.
      p.wink = Math.max(p.wink, brave);
      p.slant += 6 * brave;
      blend(p, happy, sip * 0.4 * k + bliss);
      p.rot -= 6 * sip * k - 4 * Math.sin(e / 240) * bliss;
      p.blush = Math.max(p.blush, 0.7 * bliss);
      p.stretch += 0.03 * bliss;
      return;
    }
    const b = coffeeBeats(q, v);
    blend(p, happy, b.sip * (v === 'empty' ? 0.3 : 1) * k);
    blend(p, halfLid, b.sigh * 0.7 * k);
    // Too hot.
    blend(p, wide, b.burn * k);
    p.y -= 4 * b.burn * k;
    p.x += 1.3 * Math.sin(e / 40) * b.burn * k;
    p.pear += 0.2 * b.blow * k;
    // Nothing in it.
    p.slant += 9 * b.peer * k;
    p.gazeX = lerp(p.gazeX, 0.6, (1 - b.sip) * k);
    p.gazeY = lerp(p.gazeY, lerp(0.3, -0.25, b.peer), (1 - b.sip) * k);
    p.rot -= 6 * b.sip * k;
    p.blush = Math.max(p.blush, 0.55 * Math.max(b.sip, b.sigh) * (v === 'empty' ? 0 : 1) * k);
    p.stretch += 0.025 * b.sigh * k;
  },
  stage(kit) {
    const { q, e, v, size, emotes, put, once, every, spawn, letter, hands } = kit;
    if (v === 'bitter') {
      const sip = bitterSip(q);
      const yuck = bell(q, 0.27, 0.29, 0.38, 0.44);
      // Held out at arm's length while it recovers.
      const x = lerp(29, 14, sip) + 3 * yuck;
      const y = lerp(11, 8, sip) + 2 * yuck;
      const tilt = -42 * sip + 8 * Math.sin(e / 50) * yuck;
      put('mug', x, y, tilt, 1.05);
      hands.push({ x: x + 14 * size * Math.cos((tilt * Math.PI) / 180), y: y + 2 + 14 * size * Math.sin((tilt * Math.PI) / 180) });
      // One, two, three sugar cubes, each held over the mug and let go.
      const cube = sugarDrop(q);
      const which = sugarIndex(q);
      if (which >= 0) {
        const fall = smoothstep(0.55, 1, cube);
        const cy = lerp(-17, y - 7, fall * fall);
        put('sugarCube', x - 2, cy, 25 * fall, 1.9, 1 - smoothstep(0.92, 1, cube));
        // Pinched from above, then let go.
        hands.push({ x: x - 2, y: -17 - 8 * size - 2 * fall });
      }
      if (sip < 0.4 && every(430)) {
        spawn({ kind: 'steam', life: 1_250, x: x - 2 + 4 * kit.random(), y: y - 14, vy: -9, wobble: 2.6, wobbleRate: 3.4, scale0: 0.75, scale1: 1.3 });
      }
      if (once('yuck', 0.28)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        letter('にがっ', 28, -34, 10);
      }
      for (const [name, when] of SUGAR_PLOPS) {
        if (!once(name, when)) continue;
        for (let i = 0; i < 2; i++) spawn({ kind: 'drop', life: 420, x: x - 4 + 7 * i, y: y - 10, vx: -14 + 28 * i, vy: -20, gravity: 140, scale0: 0.45, scale1: 0.4 });
        letter('ぽちゃ', -32, -28 + 4 * (when > 0.6 ? 1 : 0), -10);
      }
      if (once('sweet', 0.88)) {
        spawn({ kind: 'glint', life: 560, x: 24, y: -20, scale0: 0.7, scale1: 1.6, spin: 160 });
        spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
        letter('あま〜い', 28, -32, 8);
      }
      const yuckMouth = bell(q, 0.28, 0.3, 0.38, 0.42);
      return { mouth: yuckMouth > 0.05 ? [0.3 * yuckMouth, 0] : q > 0.88 ? [0.42, 1] : null, head: null };
    }
    const b = coffeeBeats(q, v);
    let x = lerp(29, 14, b.sip);
    let y = lerp(11, 8, b.sip);
    let tilt = -42 * b.sip;
    if (v === 'empty') {
      // Held up and turned right over, then shaken: nothing.
      x = lerp(x, 27, b.peer);
      y = lerp(y, -9, b.peer);
      tilt = lerp(tilt, -165, b.peer) + 9 * Math.sin(e / 60) * bell(q, 0.58, 0.62, 0.72, 0.78);
    }
    put('mug', x, y, tilt, 1.05);
    hands.push({ x: x + 14 * size * Math.cos((tilt * Math.PI) / 180), y: y + 2 + 14 * size * Math.sin((tilt * Math.PI) / 180) });
    // Steam, while there is coffee and the mug is not at its mouth.
    if (v !== 'empty' && b.sip < 0.4 && every(v === 'hot' ? 240 : 430, 'steam')) {
      spawn({ kind: 'steam', life: 1_250, x: x - 2 + 4 * kit.random(), y: y - 14, vy: -9, wobble: 2.6, wobbleRate: 3.4, scale0: 0.75, scale1: 1.3 });
    }
    if (v === 'hot') {
      if (once('ouch', 0.31)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        letter('あちっ', 28, -34, 10);
      }
      // Blowing on it.
      for (const [name, when] of [['blow1', 0.5], ['blow2', 0.58], ['blow3', 0.66]] as const) {
        if (once(name, when)) spawn({ kind: 'puff', life: 520, x: MOUTH.x + 6, y: MOUTH.y, vx: 22, vy: -3, scale0: 0.5, scale1: 1.1 });
      }
    } else if (v === 'empty') {
      if (once('eh', 0.46)) letter('あれ?', -32, -30, -10);
      if (once('drip', 0.64)) spawn({ kind: 'drop', life: 520, x: x - 4, y: y + 10, vy: 34, scale0: 0.5, scale1: 0.5 });
    } else {
      for (const [name, when] of [['ahh1', 0.45], ['ahh2', 0.85]] as const) {
        if (once(name, when)) spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
      }
      if (once('ho', 0.86)) letter('ほっ', 30, -30, 8);
    }
    const mouth: [number, number] | null =
      b.burn > 0.05 ? [0.7 * b.burn, 0] : b.blow > 0.05 ? [0.3 * b.blow, 0] : b.sigh > 0.05 ? [0.42 * b.sigh, 0.5] : b.peer > 0.3 ? [0.22, 0] : null;
    return { mouth, head: null };
  },
};
