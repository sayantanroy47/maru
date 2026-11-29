/** The built-in pastime `stargaze`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, FREE } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** Stargazing, a shower: what it wishes for as they keep coming. */
const SHOWER_WISHES = [
  ['w1', 0.46, 'あれも!'],
  ['w2', 0.56, 'これも!'],
  ['w3', 0.66, 'それも!'],
  ['w4', 0.74, 'まって〜'],
] as const;

/**
 * Stargazing, a shower: the shooting star crossing the sky now, if any. A new
 * one sets off every 0.06 of the way, each on a slightly different line.
 */
function meteorAt(q: number): { x: number; y: number; on: number } {
  if (q < 0.3 || q > 0.82) return { x: 0, y: 0, on: 0 };
  const slot = Math.floor((q - 0.3) / 0.06);
  const t = (q - 0.3 - slot * 0.06) / 0.05;
  if (t > 1) return { x: 0, y: 0, on: 0 };
  const flip = slot % 2 ? -1 : 1;
  const height = -84 + 10 * ((slot * 7) % 4);
  return { x: flip * lerp(-66, 64, t), y: lerp(height, height + 26, t), on: Math.min(1, 4 * t, 4 * (1 - t)) };
}

/**
 * Stargazing, a saucer: a dot zigzagging far off, a swoop down to hover over
 * its head with the light on, a moment, and gone.
 */
function saucerAt(q: number, e: number): { x: number; y: number; scale: number; rot: number; opacity: number } {
  if (q < 0.32) return { x: 0, y: 0, scale: 0, rot: 0, opacity: 0 };
  if (q < 0.48) {
    const t = (q - 0.32) / 0.16;
    return { x: 42 + 10 * Math.sin(t * 18), y: -76 + 5 * Math.sin(t * 27), scale: 0.35, rot: 10 * Math.sin(t * 18), opacity: smoothstep(0.32, 0.35, q) };
  }
  if (q < 0.56) {
    const t = smoothstep(0.48, 0.56, q);
    return { x: lerp(42, 2, t), y: lerp(-76, -52, t) + 10 * Math.sin(t * Math.PI), scale: lerp(0.35, 1.25, t), rot: -18 * Math.sin(t * Math.PI), opacity: 1 };
  }
  if (q < 0.88) return { x: 2 + 2 * Math.sin(e / 300), y: -52 + 1.5 * Math.sin(e / 200), scale: 1.25, rot: 4 * Math.sin(e / 300), opacity: 1 };
  const t = smoothstep(0.88, 0.93, q);
  return { x: lerp(2, -90, t), y: lerp(-52, -96, t), scale: lerp(1.25, 0.5, t), rot: -20 * t, opacity: 1 - smoothstep(0.91, 0.94, q) };
}

export const stargazePastime: BuiltInPastime = {
  ms: 8_400,
  versions: [
    { name: 'wish', feelings: ['love', 'joy', 'proud', 'grateful'], weight: 3 },
    { name: 'missed', feelings: ['confused', 'sad', 'sleepy', 'sulk'] },
    // A whole shower of them: too many wishes to make.
    { name: 'shower', feelings: ['awe', 'excited', 'love'] },
    // That is not a star.
    { name: 'ufo', feelings: ['shock', 'curious', 'scared', 'greet'] },
  ],
  leans: { night: 5, evening: 1.5, morning: 0, day: 0 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'shower') {
      const looking = bell(q, 0.06, 0.16, 0.94, 0.99) * k;
      const shower = bell(q, 0.28, 0.34, 0.78, 0.84) * k;
      const wishing = bell(q, 0.4, 0.46, 0.76, 0.8) * k;
      const awe = smoothstep(0.82, 0.88, q) * k;
      // Darting after one, then the next.
      const star = meteorAt(q);
      p.gazeY = lerp(p.gazeY, -0.9, looking);
      p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 1_400), looking);
      p.gazeX = lerp(p.gazeX, clamp(star.x / 60, -1, 1), shower * star.on);
      p.rot -= 5 * looking;
      blend(p, wide, shower * 0.8);
      p.open += 0.15 * shower;
      p.blush = Math.max(p.blush, 0.6 * shower);
      blend(p, squeeze, wishing * 0.6 * (0.5 + 0.5 * Math.sin(e / 150)));
      p.y -= 2 * Math.abs(Math.sin(e / 150)) * wishing;
      blend(p, wide, awe);
      blend(p, happy, awe * 0.5);
      p.blush = Math.max(p.blush, 0.8 * awe);
      return;
    }
    if (v === 'ufo') {
      const looking = bell(q, 0.06, 0.16, 0.3, 0.34) * k;
      const squint = bell(q, 0.32, 0.36, 0.46, 0.5) * k;
      const swoop = bell(q, 0.48, 0.5, 0.56, 0.58) * k;
      const beamed = bell(q, 0.56, 0.6, 0.7, 0.72) * k;
      const wave = bell(q, 0.72, 0.76, 0.86, 0.88) * k;
      const gone = smoothstep(0.88, 0.92, q) * k;
      const craft = saucerAt(q, e);
      p.gazeY = lerp(p.gazeY, -0.9, looking);
      p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 1_400), looking);
      // Is that a star?
      p.gazeX = lerp(p.gazeX, clamp(craft.x / 50, -1, 1), Math.max(squint, swoop, beamed, wave));
      p.gazeY = lerp(p.gazeY, clamp(craft.y / 40, -1, 1), Math.max(squint, swoop, beamed, wave));
      blend(p, halfLid, squint);
      p.slant += 6 * squint;
      blend(p, wide, Math.max(swoop, beamed));
      p.open += 0.25 * beamed;
      p.y -= 6 * beamed + 1.2 * Math.sin(e / 90) * beamed;
      p.stretch += 0.08 * beamed;
      p.slant += 10 * beamed;
      blend(p, happy, wave * 0.6);
      p.blush = Math.max(p.blush, 0.5 * wave);
      p.gazeX = lerp(p.gazeX, -0.9, gone);
      p.gazeY = lerp(p.gazeY, -0.9, gone);
      blend(p, wide, gone * 0.7);
      return;
    }
    const looking = bell(q, 0.06, 0.16, 0.9, 0.97) * k;
    p.gazeY = lerp(p.gazeY, -0.9, looking);
    p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 1_400), looking);
    p.rot -= 5 * looking;
    p.stretch += 0.03 * looking;
    if (v === 'missed') {
      // A yawn, at exactly the wrong moment.
      const yawn = bell(q, 0.44, 0.48, 0.58, 0.62) * k;
      const puzzled = bell(q, 0.62, 0.68, 0.9, 0.96) * k;
      blend(p, squeeze, yawn);
      p.gazeX = lerp(p.gazeX, 0.8 * Math.sin((q - 0.62) * 22), puzzled);
      p.slant += 8 * puzzled;
    } else {
      const wonder = bell(q, 0.5, 0.52, 0.62, 0.66) * k;
      const wish = bell(q, 0.66, 0.7, 0.9, 0.96) * k;
      blend(p, wide, wonder);
      blend(p, happy, wish);
      p.blush = Math.max(p.blush, 0.5 * wish);
    }
  },
  stage(kit) {
    const { q, e, v, out, now, body, emotes, once, every, spawn, letter, hands, held } = kit;
    if (v === 'shower' || v === 'ufo') {
      const looking = bell(q, 0.06, 0.16, 0.94, 0.99);
      held.push({ kind: 'moon', x: -38, y: -58 + 1.5 * Math.sin(e / 900), scale: 1.1 * clamp(out, 0, 1), rot: -14, opacity: looking });
      if (looking > 0.5 && every(620)) {
        kit.emit({ ...FREE, kind: 'glint', born: now, life: 900, x: -50 + 100 * kit.random(), y: -74 + 30 * kit.random(), scale0: 0.4, scale1: 0.9, spin: 40 });
      }
      if (v === 'shower') {
        // Shooting stars, one after another, faster than wishes.
        const star = meteorAt(q);
        if (star.on > 0) {
          held.push({ kind: 'glint', x: star.x, y: star.y, scale: 1.4, rot: e / 3, opacity: star.on });
          if (every(40)) kit.emit({ ...FREE, kind: 'spark', born: now, life: 300, x: star.x - 3, y: star.y - 1, scale0: 0.6, scale1: 0.15 });
        }
        const second = meteorAt(q - 0.035);
        if (q > 0.5 && second.on > 0) held.push({ kind: 'glint', x: second.x - 20, y: second.y + 10, scale: 1.1, rot: -e / 3, opacity: second.on });
        if (once('wa', 0.32)) letter('わっ', 28, -30, 10);
        if (q > 0.42 && q < 0.78) hands.push({ x: -4, y: 13 }, { x: 4, y: 13 });
        for (const [name, when, text] of SHOWER_WISHES) {
          if (once(name, when)) letter(text, when < 0.6 ? -36 : 30, -30 + 4 * Math.sin(when * 40), when < 0.6 ? -10 : 10);
        }
        if (once('wow', 0.84)) {
          for (const side of [-1, 1]) spawn({ kind: 'glint', life: 700, x: 22 * side, y: -26, scale0: 0.7, scale1: 1.6, spin: 160 });
          letter('すごい…', -32, -30, -8);
        }
        return { mouth: q > 0.3 && q < 0.42 ? [0.45, 0] : q > 0.42 && q < 0.8 ? [(0.18 + 0.14 * Math.abs(Math.sin(e / 110))), 0.2] : q > 0.82 ? [0.4, 0.6] : null, head: null };
      }
      const craft = saucerAt(q, e);
      if (craft.scale > 0.02) {
        const beam = bell(q, 0.56, 0.58, 0.7, 0.72);
        if (beam > 0.02) held.push({ kind: 'beam', x: body.x + craft.x, y: craft.y + 4, scale: (craft.y > -60 ? 1.05 : 0.8) * clamp(out, 0, 1), sx: 1 + 0.08 * Math.sin(e / 40), rot: 0, opacity: beam * (0.75 + 0.25 * Math.sin(e / 50)) });
        held.push({ kind: 'saucer', x: body.x + craft.x, y: craft.y, scale: craft.scale * clamp(out, 0, 1), rot: craft.rot, opacity: craft.opacity });
      }
      if (once('hm', 0.36)) letter('ん?', 30, -34, 10);
      if (once('whoa', 0.5)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        letter('ええっ!?', -36, -30, -10);
      }
      if (once('beam', 0.58)) letter('ピロピロ〜', 34, -12, 10);
      if (q > 0.58 && q < 0.7 && every(160)) spawn({ kind: 'spark', life: 500, x: -14 + 28 * kit.random(), y: 20, vy: -40, scale0: 0.5, scale1: 0.2, spin: 120 });
      if (q > 0.6 && q < 0.7) hands.push({ x: -31, y: -10, wy: 2 * Math.sin(e / 60) }, { x: 31, y: -10, wy: -2 * Math.sin(e / 60) });
      if (q > 0.74 && q < 0.88) hands.push({ x: 29, y: -17, wx: 5 * Math.sin(e / 80) });
      if (once('hi', 0.76)) letter('…やあ', 32, -30, 10);
      if (once('zoom', 0.88)) {
        spawn({ kind: 'puff', life: 520, x: craft.x, y: craft.y, vx: -40, vy: -20, scale0: 0.6, scale1: 1.2 });
        letter('ヒュン', -34, -40, -10);
      }
      const gape = Math.max(bell(q, 0.48, 0.5, 0.56, 0.58), bell(q, 0.56, 0.6, 0.7, 0.72));
      return { mouth: gape > 0.05 ? [0.6 * gape, 0] : q > 0.74 && q < 0.88 ? [0.3, 1] : null, head: null };
    }
    const looking = bell(q, 0.06, 0.16, 0.9, 0.97);
    // A moon, and stars coming out.
    held.push({ kind: 'moon', x: -38, y: -58 + 1.5 * Math.sin(e / 900), scale: 1.1 * clamp(out, 0, 1), rot: -14, opacity: looking });
    if (looking > 0.5 && every(620)) {
      kit.emit({ ...FREE, kind: 'glint', born: now, life: 900, x: -50 + 100 * kit.random(), y: -74 + 30 * kit.random(), scale0: 0.4, scale1: 0.9, spin: 40 });
    }
    // The shooting star.
    const pass = clamp((q - 0.48) / 0.1, 0, 1);
    if (q > 0.48 && q < 0.58) {
      held.push({ kind: 'glint', x: lerp(-64, 62, pass), y: lerp(-76, -52, pass), scale: 1.5, rot: e / 3, opacity: 1 });
      kit.emit({ ...FREE, kind: 'spark', born: now, life: 320, x: lerp(-64, 62, pass) - 4, y: lerp(-76, -52, pass) - 1, scale0: 0.7, scale1: 0.2 });
    }
    if (v === 'missed') {
      const yawn = bell(q, 0.44, 0.48, 0.58, 0.62);
      if (once('huh', 0.64)) letter('あれ?', 28, -32, 8);
      return { mouth: yawn > 0.05 ? [0.85 * yawn, 0] : null, head: null };
    }
    // Hands together: a wish.
    if (q > 0.66 && q < 0.92) hands.push({ x: -4, y: 13 }, { x: 4, y: 13 });
    if (once('wish', 0.68)) letter('おねがい…', 28, -30, 8);
    if (once('granted', 0.9)) spawn({ kind: 'glint', life: 560, x: 0, y: -34, scale0: 0.7, scale1: 1.8, spin: 160 });
    return { mouth: q > 0.5 && q < 0.64 ? [0.4, 0] : null, head: null };
  },
};
