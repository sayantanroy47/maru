/** The built-in pastime `plane`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** The paper plane's loop the loop: climbing, round once, and down onto its head. */
function loopFlight(u: number): { x: number; y: number } {
  const centre = { x: 32, y: -52 };
  const r = 15;
  if (u < 0.25) {
    const t = smoothstep(0, 0.25, u);
    return { x: lerp(29, centre.x, t) + 6 * Math.sin(t * Math.PI), y: lerp(-2, centre.y + r, t) };
  }
  if (u < 0.6) {
    // Round from the bottom of the circle, up its right side and over the top.
    const a = Math.PI / 2 - ((u - 0.25) / 0.35) * Math.PI * 2;
    return { x: centre.x + r * Math.cos(a), y: centre.y + r * Math.sin(a) };
  }
  const t = (u - 0.6) / 0.2;
  const s = t * t;
  return { x: lerp(centre.x, 3, s) - 10 * Math.sin(t * Math.PI), y: lerp(centre.y + r, -30, s) - 12 * Math.sin(t * Math.PI) };
}

/**
 * The paper plane: held, drawn back, thrown round its head. Then it is
 * caught, or it flies into its face, or it never comes back.
 */
function planeAt(q: number, v: string): { x: number; y: number; rot: number; opacity: number } {
  const hand = { x: 29, y: -2 };
  if (q < 0.3) {
    // Held up, then drawn back for the throw.
    const back = smoothstep(0.18, 0.29, q);
    return { x: hand.x + 5 * back, y: hand.y + 5 * back, rot: -18 - 14 * back, opacity: 1 };
  }
  const u = clamp((q - 0.3) / 0.6, 0, 1);
  // Once round: out to the right, over the top, down the left, back across the front.
  const loop = (t: number): { x: number; y: number; heading: number } => {
    const theta = -(t * Math.PI * 2);
    return {
      x: 46 * Math.cos(theta),
      y: -16 + 27 * Math.sin(theta),
      heading: (Math.atan2(-27 * Math.cos(theta), 46 * Math.sin(theta)) * 180) / Math.PI + 20,
    };
  };
  if (v === 'loop') {
    // Up, a loop the loop, a dive, and nose first into the top of its head.
    if (u >= 0.8) {
      const wobble = 14 * Math.sin((u - 0.8) * 90) * (1 - smoothstep(0.8, 0.95, u));
      return { x: 3, y: -30, rot: 125 + wobble, opacity: 1 };
    }
    const here = loopFlight(u);
    const ahead = loopFlight(Math.min(0.8, u + 0.01));
    const heading = (Math.atan2(ahead.y - here.y, ahead.x - here.x) * 180) / Math.PI;
    return { x: here.x, y: here.y, rot: u > 0.795 ? 125 : heading + 32, opacity: 1 };
  }
  const out = smoothstep(0, 0.14, u);
  if (v === 'lost' && u > 0.5) {
    // It keeps going.
    const gone = smoothstep(0.5, 0.9, u);
    const from = loop(0.5);
    return { x: from.x - 80 * gone, y: from.y - 34 * gone, rot: 200, opacity: 1 - smoothstep(0.5, 1, gone) };
  }
  if (v === 'bonk' && u > 0.5) {
    // Straight back into its face, then to the floor.
    const from = loop(0.5);
    const hit = smoothstep(0.5, 0.7, u);
    const fall = smoothstep(0.72, 0.86, u);
    return {
      x: lerp(from.x, -6, hit) - 8 * fall,
      y: lerp(lerp(from.y, -8, hit), 24, fall * fall),
      rot: lerp(from.heading, 10, hit) + 100 * fall,
      opacity: 1 - smoothstep(0.92, 1, u),
    };
  }
  if (u >= 1) return { x: hand.x, y: hand.y, rot: -18, opacity: 1 };
  const at = loop(u);
  const join = Math.min(out, 1 - smoothstep(0.86, 1, u));
  return { x: lerp(hand.x, at.x, join), y: lerp(hand.y, at.y, join), rot: lerp(-18, at.heading, join), opacity: 1 };
}

export const planePastime: BuiltInPastime = {
  ms: 6_400,
  versions: [
    { name: 'caught', feelings: ['proud', 'joy', 'smug'], weight: 3 },
    { name: 'bonk', feelings: ['embarrassed', 'shock', 'laugh'] },
    { name: 'lost', feelings: ['sad', 'greet', 'sulk'] },
    // A loop the loop, and a landing on its head.
    { name: 'loop', feelings: ['laugh', 'confused', 'awe'] },
  ],
  leans: { day: 1.5, happy: 1.4 },
  pose(p, m) {
    const { q, v, k } = m;
    const flight = planeAt(q, v);
    const watching = bell(q, 0.04, 0.12, 0.9, 0.97) * k;
    p.gazeX = lerp(p.gazeX, clamp(flight.x / 38, -1, 1), watching);
    p.gazeY = lerp(p.gazeY, clamp(flight.y / 30, -1, 1), watching);
    p.rot += clamp(flight.x / 46, -1, 1) * 5 * watching;
    blend(p, wide, 0.35 * bell(q, 0.3, 0.36, 0.66, 0.7) * k);
    if (v === 'bonk') {
      const hit = bell(q, 0.72, 0.73, 0.8, 0.88);
      blend(p, squeeze, hit * k);
      p.x += 4 * bell(q, 0.72, 0.73, 0.76, 0.82) * k;
      p.rot += 9 * hit * k;
    } else if (v === 'lost') {
      blend(p, sad, smoothstep(0.78, 0.86, q) * 0.7 * k);
    } else if (v === 'loop') {
      // Following it round the loop with its whole head, then: it is on its head.
      p.rot += 7 * Math.sin((q - 0.45) * 18) * bell(q, 0.45, 0.5, 0.64, 0.68) * k;
      const hit = bell(q, 0.775, 0.785, 0.82, 0.86) * k;
      const up = bell(q, 0.82, 0.86, 0.98, 1.1) * k;
      blend(p, squeeze, hit);
      p.y += 3 * hit;
      p.stretch -= 0.12 * hit;
      blend(p, wide, up * 0.7);
      p.gazeX = lerp(p.gazeX, 0, up);
      p.gazeY = lerp(p.gazeY, -1, up);
      p.slant += 8 * up * (1 - smoothstep(0.9, 0.95, q));
      blend(p, happy, smoothstep(0.9, 0.95, q) * k);
      p.blush = Math.max(p.blush, 0.6 * smoothstep(0.9, 0.95, q) * k);
    } else {
      blend(p, happy, smoothstep(0.9, 0.95, q) * k);
    }
  },
  stage(kit) {
    const { q, e, v, put, once, every, spawn, letter, hands } = kit;
    const flight = planeAt(q, v);
    if (flight.opacity > 0.02) put('plane', flight.x, flight.y, flight.rot, 1.7, flight.opacity);
    if (q < 0.34) hands.push({ x: flight.x + 2, y: flight.y + 6 });
    else if (q < 0.42) hands.push({ x: 33, y: -12 });
    if (once('throw', 0.31)) {
      spawn({ kind: 'puff', life: 420, x: 30, y: 2, vx: -8, vy: -2, scale0: 0.6, scale1: 1.2 });
      letter('ひゅー', 30, -34, 10);
    }
    if (v === 'bonk') {
      if (once('bonk', 0.72)) {
        spawn({ kind: 'burst', life: 240, x: -6, y: -8, scale0: 0.6, scale1: 1.1 });
        letter('ぺちっ', -34, -30, -10);
      }
      if (q > 0.8 && q < 0.95) hands.push({ x: -8, y: -12, wx: 1.5 * Math.sin(e / 70) });
      return { mouth: q > 0.34 && q < 0.72 ? [0.3, 0.2] : q < 0.84 && q >= 0.72 ? [0.5, 0] : null, head: null };
    }
    if (v === 'loop') {
      if (q > 0.42 && q < 0.66 && every(70)) spawn({ kind: 'dust', life: 420, x: flight.x, y: flight.y, scale0: 0.7, scale1: 0.2 });
      if (once('kurun', 0.5)) letter('くるん', -32, -40, -8);
      if (once('stick', 0.78)) {
        spawn({ kind: 'burst', life: 220, x: 3, y: -26, scale0: 0.4, scale1: 0.8 });
        letter('ぷすっ', 28, -40, 10);
      }
      if (once('laugh', 0.92)) letter('えへへ', -32, -30, -8);
      if (q > 0.86 && q < 0.97) hands.push({ x: 10, y: -24, wx: 1.2 * Math.sin(e / 70) });
      return { mouth: q > 0.34 && q < 0.77 ? [0.3, 0.2] : q < 0.86 && q >= 0.77 ? [0.5, 0] : q >= 0.9 ? [0.4, 1] : null, head: null };
    }
    if (v === 'lost') {
      if (once('bye', 0.76)) letter('あ〜', -32, -32, -8);
      if (q > 0.78 && q < 0.95) hands.push({ x: -29, y: -17, wx: 5 * Math.sin(e / 80) });
      return { mouth: q > 0.34 && q < 0.9 ? [0.3, 0] : null, head: null };
    }
    if (q > 0.86) hands.push({ x: 28, y: 6 });
    if (once('catch', 0.93)) spawn({ kind: 'glint', life: 460, x: 30, y: -6, scale0: 0.6, scale1: 1.5, spin: 160 });
    return { mouth: q > 0.34 && q < 0.86 ? [0.3, 0.2] : q >= 0.93 ? [0.4, 1] : null, head: null };
  },
};
