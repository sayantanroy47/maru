/** The built-in pastime `juggle`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** Juggling, bonk: the one ball thrown far too high, and where it is. */
function juggleBonk(q: number): { x: number; y: number; opacity: number } {
  if (q < 0.58) {
    const t = smoothstep(0.5, 0.58, q);
    return { x: lerp(0, 3, t), y: lerp(-20, -120, t), opacity: 1 };
  }
  if (q < 0.66) return { x: 3, y: -120, opacity: 0 };
  if (q < 0.7) {
    const t = (q - 0.66) / 0.04;
    return { x: 3, y: lerp(-120, -31, t * t), opacity: 1 };
  }
  // Off its head, a high bounce out to the side, two smaller ones on the floor.
  const t = clamp((q - 0.7) / 0.22, 0, 1);
  const x = lerp(3, 48, t);
  const arc = t < 0.45 ? -31 - 22 * Math.sin((t / 0.45) * Math.PI) + 56 * (t / 0.45) * (t / 0.45) : 25 - 9 * Math.abs(Math.sin(((t - 0.45) / 0.55) * Math.PI * 2)) * (1 - t);
  return { x, y: Math.min(25, arc), opacity: 1 - smoothstep(0.9, 0.98, q) };
}

/** Where ball `i` of three is, in a cascade between its two hands. */
function juggled(i: number, e: number): { x: number; y: number } {
  const phase = (((e / 1_050 + i / 3) % 1) + 1) % 1;
  const rightward = phase >= 0.5;
  const u = rightward ? (phase - 0.5) * 2 : phase * 2;
  const x = rightward ? lerp(-15, 15, u) : lerp(15, -15, u);
  return { x, y: 14 - 196 * u * (1 - u) };
}

export const jugglePastime: BuiltInPastime = {
  ms: 8_000,
  versions: [
    { name: 'caught', feelings: ['proud', 'joy', 'smug'], weight: 2 },
    { name: 'dropped', feelings: ['embarrassed', 'nervous', 'sad'] },
    // One goes too high and comes down on its head.
    { name: 'bonk', feelings: ['confused', 'laugh', 'embarrassed'] },
  ],
  leans: { happy: 3, tired: 0.4, stressed: 0.5 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'bonk') {
      const going = (1 - smoothstep(0.5, 0.53, q)) * k;
      const cocky = bell(q, 0.26, 0.32, 0.48, 0.52) * k;
      const wait = bell(q, 0.52, 0.56, 0.69, 0.7) * k;
      const hit = bell(q, 0.695, 0.705, 0.74, 0.78) * k;
      const daze = bell(q, 0.74, 0.78, 0.9, 0.94) * k;
      const sheepish = smoothstep(0.9, 0.95, q) * k;
      const ball = juggled(0, e);
      p.gazeX = lerp(p.gazeX, clamp(ball.x / 26, -1, 1), going);
      p.gazeY = lerp(p.gazeY, clamp(ball.y / 30, -1, 0.6), going);
      p.slant -= 6 * going * (1 - cocky);
      blend(p, happy, cocky * 0.85);
      p.rot += 6 * Math.sin(e / 300) * cocky;
      p.y -= 1.2 * Math.abs(Math.sin(e / 150)) * going;
      // Where did it go?
      p.gazeY = lerp(p.gazeY, -1, wait);
      p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 240), wait);
      p.slant += 8 * wait;
      p.y -= 2 * wait;
      blend(p, squeeze, hit);
      p.y += 4 * hit;
      p.stretch -= 0.16 * hit;
      blend(p, halfLid, daze * 0.7);
      p.rot += 9 * Math.sin(e / 150) * daze;
      p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 150), daze);
      blend(p, happy, sheepish * 0.8);
      p.blush = Math.max(p.blush, 0.8 * Math.max(cocky * 0.5, sheepish));
      return;
    }
    const going = 1 - smoothstep(0.78, 0.82, q);
    const ending = smoothstep(0.8, 0.86, q);
    const ball = juggled(0, e);
    p.gazeX = lerp(p.gazeX, clamp(ball.x / 26, -1, 1), going * k);
    p.gazeY = lerp(p.gazeY, clamp(ball.y / 30, -1, 0.6), going * k);
    p.slant -= 6 * going * k;
    p.y -= 1.2 * Math.abs(Math.sin(e / 150)) * going * k;
    if (v === 'caught') {
      blend(p, halfLid, ending * 0.8 * k);
      p.rot -= 6 * ending * k;
      p.pear -= 0.3 * ending * k;
    } else {
      blend(p, wide, bell(q, 0.82, 0.84, 0.9, 0.94) * k);
      p.y += 2.5 * bell(q, 0.82, 0.83, 0.86, 0.9) * k;
      blend(p, sad, smoothstep(0.92, 0.97, q) * 0.7 * k);
      p.blush = Math.max(p.blush, 0.7 * smoothstep(0.9, 0.96, q) * k);
    }
  },
  stage(kit) {
    const { q, e, v, now, body, put, once, spawn, letter, sweat, hands, held } = kit;
    if (v === 'bonk') {
      const rising = smoothstep(0, 0.08, q);
      const hold = smoothstep(0.5, 0.54, q);
      for (let i = 0; i < 3; i++) {
        const ball = juggled(i, e);
        let x = ball.x;
        let y = lerp(14, ball.y, rising);
        let opacity = 1;
        if (i === 1 && q >= 0.5) {
          // Thrown far too high, gone, back, straight onto its head, and away.
          const fly = juggleBonk(q);
          x = lerp(x, fly.x, smoothstep(0.5, 0.51, q));
          y = lerp(y, fly.y, smoothstep(0.5, 0.51, q));
          opacity = fly.opacity;
        } else {
          x = lerp(x, i === 0 ? -15 : 15, hold);
          y = lerp(y, 14, hold);
          opacity = 1 - smoothstep(0.93, 0.98, q);
        }
        if (opacity > 0.03) put('gum', x, y, 0, 1.05, opacity);
      }
      const toss = Math.sin(e / 150);
      if (q < 0.5) hands.push({ x: -15, y: 15, wy: -2.4 * Math.max(0, toss) }, { x: 15, y: 15, wy: -2.4 * Math.max(0, -toss) });
      else if (q < 0.72 || q > 0.88) hands.push({ x: -15, y: 15 }, { x: 15, y: 15 });
      else hands.push({ x: -15, y: 15 }, { x: 8, y: -27, wx: 1.6 * Math.sin(e / 60) });
      if (once('ho', 0.3)) letter('ほっ ほっ', 26, -34, 10);
      if (once('up', 0.5)) letter('それっ', -32, -32, -10);
      if (once('huh', 0.6)) letter('あれ?', 28, -34, 10);
      if (once('gon', 0.7)) {
        spawn({ kind: 'burst', life: 220, x: 2, y: -28, scale0: 0.4, scale1: 0.8 });
        kit.ripple(now, 26, 50, 0.4, 320);
        letter('ゴンッ', -34, -36, -10);
      }
      // Stars round its head.
      const dizzy = bell(q, 0.72, 0.75, 0.9, 0.94);
      if (dizzy > 0.05) {
        for (let i = 0; i < 3; i++) {
          const a = e / 260 + (i * Math.PI * 2) / 3;
          held.push({ kind: 'spark', x: body.x + 20 * Math.cos(a), y: body.y - 30 + 5 * Math.sin(a), scale: 1.3 * dizzy, rot: e / 4, opacity: dizzy });
        }
      }
      if (once('ehe', 0.92)) {
        sweat();
        letter('えへ', 28, -32, 8);
      }
      const ow = bell(q, 0.7, 0.71, 0.76, 0.8);
      return { mouth: q < 0.5 ? (q > 0.28 ? [0.3, 1] : [0.18, 0.1]) : ow > 0.05 ? [0.6 * ow, 0] : q < 0.7 ? [0.22, 0] : q > 0.9 ? [0.3, 1] : [0.16, 0], head: null };
    }
    const caught = v === 'caught';
    const ending = smoothstep(0.8, 0.88, q);
    const rising = smoothstep(0, 0.08, q);
    for (let i = 0; i < 3; i++) {
      const ball = juggled(i, e);
      let x = ball.x;
      let y = lerp(14, ball.y, rising);
      let scale = 1.05;
      if (caught) {
        // Into its hands and gone.
        x = lerp(x, i === 1 ? -15 : 15, ending);
        y = lerp(y, 14, ending);
        scale *= 1 - smoothstep(0.86, 0.92, q);
      } else {
        // All over the floor.
        const fall = smoothstep(0.8, 0.86, q);
        const bounce = Math.abs(Math.sin((q - 0.86) * 48)) * 7 * (1 - smoothstep(0.86, 0.97, q));
        x = lerp(x, [-17, 3, 20][i] ?? 0, fall);
        y = lerp(y, 25 - (q > 0.86 ? bounce : 0), fall);
        scale *= 1 - smoothstep(0.95, 1, q);
      }
      if (scale > 0.03) put('gum', x, y, 0, scale);
    }
    const toss = Math.sin(e / 150);
    if (q < 0.92) hands.push({ x: -15, y: 15, wy: -2.4 * Math.max(0, toss) }, { x: 15, y: 15, wy: -2.4 * Math.max(0, -toss) });
    if (once('end', 0.83)) {
      if (caught) {
        spawn({ kind: 'glint', life: 520, x: -22, y: -22, scale0: 0.6, scale1: 1.6, spin: 180 });
        spawn({ kind: 'glint', life: 520, x: 24, y: -18, scale0: 0.5, scale1: 1.4, spin: 180 });
        letter('じゃーん', 26, -34, 10);
      } else {
        spawn({ kind: 'burst', life: 240, x: 2, y: -26, scale0: 0.5, scale1: 1 });
        sweat();
        letter('あっ', 26, -34, 10);
      }
    }
    return { mouth: q < 0.8 ? [0.18, 0.1] : caught ? [0.4 * ending, 1] : [0.5 * bell(q, 0.82, 0.84, 0.9, 0.94), 0], head: null };
  },
};
