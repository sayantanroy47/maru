/** The built-in pastime `meditate`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { asleep, blend, fierce, halfLid, happy, wide } from '../expressions';
import { bell, type BuiltInPastime, NOTHING } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/**
 * Meditating, a fly: in from the side, round its head, a rest on top of it,
 * away from the swat, zipping about, and off. `ride` is 1 while it sits on
 * the head, so it moves with the body.
 */
function gnatAt(q: number, e: number): { x: number; y: number; opacity: number; ride: number } {
  if (q < 0.22) return { x: 70, y: -30, opacity: 0, ride: 0 };
  if (q < 0.42) {
    const t = smoothstep(0.22, 0.3, q);
    const a = e / 260;
    return { x: lerp(70, 30 * Math.cos(a), t), y: lerp(-30, -12 + 18 * Math.sin(a * 1.6), t), opacity: smoothstep(0.22, 0.25, q), ride: 0 };
  }
  if (q < 0.52) return { x: 3, y: -30, opacity: 1, ride: 1 };
  if (q < 0.82) {
    // Zigzagging out of reach.
    return { x: 30 * Math.sin(e / 150) + 8 * Math.sin(e / 47), y: -34 + 10 * Math.cos(e / 110), opacity: 1, ride: 0 };
  }
  const t = smoothstep(0.82, 0.92, q);
  return { x: lerp(30 * Math.sin(e / 150), -80, t), y: lerp(-34, -70, t), opacity: 1 - smoothstep(0.88, 0.92, q), ride: 0 };
}

/** Meditating, levitating: how high it has risen. */
function levitation(q: number): number {
  const up = smoothstep(0.24, 0.58, q) * 16;
  const wobble = -5 * bell(q, 0.63, 0.65, 0.68, 0.72);
  return (up + wobble) * (1 - smoothstep(0.76, 0.88, q));
}

export const meditatePastime: BuiltInPastime = {
  ms: 8_400,
  versions: [
    { name: 'serene', feelings: ['proud', 'yes', 'joy', 'relieved'], weight: 3 },
    { name: 'asleep', feelings: ['sleepy', 'embarrassed'] },
    // A fly will not leave it in peace.
    { name: 'fly', feelings: ['angry', 'sulk', 'exhausted'] },
    // It actually rises.
    { name: 'levitate', feelings: ['awe', 'proud', 'smug'] },
  ],
  leans: { evening: 1.3, stressed: 7 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'fly') {
      const calm = bell(q, 0.06, 0.2, 0.5, 0.53) * k;
      const bother = smoothstep(0.26, 0.5, q) * calm;
      const swat = bell(q, 0.52, 0.53, 0.56, 0.6) * k;
      const chase = bell(q, 0.58, 0.62, 0.8, 0.84) * k;
      const slump = bell(q, 0.84, 0.88, 0.92, 0.94) * k;
      const again = smoothstep(0.93, 0.97, q) * k;
      const fly = gnatAt(q, e);
      blend(p, asleep, calm);
      p.y -= (8 + 1.6 * Math.sin(e / 900)) * calm;
      p.pear += 0.2 * calm;
      p.rot *= 1 - calm;
      // One eye opening, twitching.
      p.asym = lerp(p.asym, 0.8, bother);
      p.open = lerp(p.open, 0.5, bother * 0.6);
      p.slant -= 10 * bother;
      p.x += 0.6 * Math.sin(e / 25) * bell(q, 0.4, 0.42, 0.48, 0.5) * k;
      blend(p, fierce, Math.max(swat, chase));
      p.y += 3 * swat;
      p.gazeX = lerp(p.gazeX, clamp(fly.x / 34, -1, 1), Math.max(chase, bother));
      p.gazeY = lerp(p.gazeY, clamp(fly.y / 30, -1, 1), Math.max(chase, bother));
      p.rot += clamp(fly.x / 40, -1, 1) * 9 * chase;
      blend(p, halfLid, slump);
      p.pear += 0.35 * slump;
      p.slant += 8 * slump;
      blend(p, asleep, again);
      p.slant -= 8 * again;
      return;
    }
    if (v === 'levitate') {
      const calm = bell(q, 0.06, 0.2, 0.9, 0.97) * k;
      const rise = levitation(q) * k;
      const peek = bell(q, 0.6, 0.63, 0.68, 0.7) * k;
      const smug = smoothstep(0.9, 0.95, q) * k;
      blend(p, asleep, calm * (1 - peek));
      p.y -= 8 * calm + rise + 1.6 * Math.sin(e / 900) * calm;
      p.pear += 0.2 * calm;
      p.rot *= 1 - calm;
      // A peek: it is how high?
      blend(p, wide, peek);
      p.gazeY = lerp(p.gazeY, 1, peek);
      p.x += 1 * Math.sin(e / 30) * peek;
      blend(p, halfLid, smug);
      blend(p, happy, smug * 0.4);
      p.rot -= 5 * smug;
      return;
    }
    const dozing = v === 'asleep';
    const calm = (dozing ? bell(q, 0.06, 0.2, 0.5, 0.7) : bell(q, 0.06, 0.2, 0.86, 0.95)) * k;
    const sag = dozing ? bell(q, 0.52, 0.66, 0.86, 0.9) * k : 0;
    blend(p, asleep, Math.max(calm, sag));
    p.y -= (8 + 1.6 * Math.sin(e / 900)) * calm;
    p.pear += 0.2 * calm + 0.3 * sag;
    p.rot = p.rot * (1 - calm) + 14 * sag;
    p.gazeX *= 1 - calm;
    if (dozing) blend(p, wide, bell(q, 0.89, 0.91, 0.95, 0.99) * 0.7 * k);
    else blend(p, happy, smoothstep(0.94, 0.98, q) * k);
  },
  stage(kit) {
    const { q, e, v, out, now, body, emotes, once, every, spawn, letter, sweat, hands, held } = kit;
    if (v === 'fly') {
      const calm = bell(q, 0.06, 0.2, 0.5, 0.53);
      const fly = gnatAt(q, e);
      if (fly.opacity > 0.02) {
        held.push({ kind: 'gnat', x: body.x * fly.ride + fly.x, y: body.y * fly.ride + fly.y, scale: 2.2 * clamp(out, 0, 1), sx: 0.3 + 0.7 * Math.abs(Math.sin(e / 18)), rot: 10 * Math.sin(e / 70), opacity: fly.opacity });
      }
      if (calm > 0.3 && q < 0.52) hands.push({ x: -30, y: 10 }, { x: 30, y: 10 });
      else if (q >= 0.52 && q < 0.58) hands.push({ x: -3, y: -30 }, { x: 3, y: -30 });
      else if (q >= 0.58 && q < 0.84) {
        // Swiping at it, left, right.
        const side = Math.sin(e / 120);
        hands.push({ x: 26 * side, y: -18 + 8 * Math.cos(e / 120) }, { x: -29, y: 8 });
      } else if (q > 0.93) hands.push({ x: -30, y: 10 }, { x: 30, y: 10 });
      if (once('breath', 0.16)) letter('すぅー', 28, -38, 8);
      if (q > 0.22 && q < 0.82 && every(700)) letter('ブーン', 34 * kit.flip(), -40, 8 * kit.flip());
      if (once('twitch', 0.42)) {
        if (emotes.manga) spawn({ kind: 'anger', life: 1_400, x: -20, y: -24, scale0: 0.6, scale1: 1 });
      }
      if (once('swat', 0.53)) {
        spawn({ kind: 'burst', life: 200, x: 0, y: -32, scale0: 0.4, scale1: 0.8 });
        letter('パチン!', -34, -36, -10);
      }
      if (once('miss', 0.57)) letter('…', 28, -30, 0);
      if (once('ugh', 0.88)) {
        sweat();
        letter('はぁ…', -32, -28, -8);
      }
      const yell = bell(q, 0.52, 0.53, 0.58, 0.62);
      return { mouth: yell > 0.05 ? [0.5 * yell, 0] : q > 0.58 && q < 0.84 ? [0.2, 0] : q > 0.84 && q < 0.93 ? [0.28, 0] : null, head: null };
    }
    if (v === 'levitate') {
      const calm = bell(q, 0.06, 0.2, 0.9, 0.97);
      const rise = levitation(q);
      if (calm > 0.3) hands.push({ x: -30, y: 10 }, { x: 30, y: 10 });
      if (rise > 9 && every(140)) {
        // Sparks streaming down from under it as it rises.
        spawn({ kind: 'spark', life: 520, x: -16 + 32 * kit.random(), y: 26, vy: 30, scale0: 0.6, scale1: 0.2, spin: 160 });
      }
      if (calm > 0.6 && every(900)) kit.ripple(now, 30, 70, 0.4, 1_200);
      if (once('breath', 0.16)) letter('すぅー', 28, -38, 8);
      if (once('gogo', 0.34)) letter('ゴゴゴ…', -38, -30, -10);
      if (once('oh', 0.61)) {
        sweat();
        letter('たかっ', 30, -30, 10);
      }
      if (once('land', 0.88)) for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 12 * side, y: 25, vx: 14 * side, vy: -4, scale0: 0.8, scale1: 1.4 });
      if (once('fufu', 0.92)) {
        spawn({ kind: 'glint', life: 560, x: 24, y: -20, scale0: 0.7, scale1: 1.6, spin: 160 });
        letter('ふふん', -32, -30, -8);
      }
      return { mouth: bell(q, 0.6, 0.62, 0.68, 0.7) > 0.1 ? [0.4, 0] : q > 0.92 ? [0.3, 1] : null, head: null };
    }
    const dozing = v === 'asleep';
    const calm = dozing ? bell(q, 0.06, 0.2, 0.5, 0.7) : bell(q, 0.06, 0.2, 0.86, 0.95);
    if (calm > 0.3) hands.push({ x: -30, y: 10 }, { x: 30, y: 10 });
    if (calm > 0.6 && every(1_700)) {
      kit.ripple(now, 30, 64, 0.4, 1_500);
      spawn({ kind: 'glint', life: 900, x: 24 * kit.flip(), y: -30, vy: -6, scale0: 0.5, scale1: 1.3, spin: 60 });
    }
    if (once('breath', 0.16)) letter('すぅー', 28, -38, 8);
    if (dozing) {
      if (emotes.sleep) {
        for (const [name, when] of [['z1', 0.6], ['z2', 0.7], ['z3', 0.8]] as const) {
          if (once(name, when)) spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
        }
      }
      if (once('ha', 0.9)) letter('はっ', 26, -36, 10);
    }
    return NOTHING;
  },
};
