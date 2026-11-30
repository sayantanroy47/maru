/** The built-in pastime `yoyo`, written against the kit (`../pastime-kit.ts`). */
import { asleep, blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type PastimeDef } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';
import { eyesOn, hush, mouth, place, SPOT } from './stage-helpers';

/** Where the hand holds the string. */
const YH = { x: 28, y: -7 };

const YO_LEN = 28;

/** 0..1..0: one throw down and back, from `start`, taking `dur`. */
function plunge(q: number, start: number, dur: number): number {
  const u = (q - start) / dur;
  if (u <= 0 || u >= 1) return 0;
  return Math.pow(Math.sin(Math.PI * u), 0.7);
}

/** Two easy throws to warm up: the same in every version. */
const warmUp = (q: number): number => Math.max(plunge(q, 0.06, 0.12), plunge(q, 0.2, 0.12));

/**
 * Where the yo-yo is. `air` says it is spinning; `sx` says whether the
 * string still runs from the hand to it (1) or not (0).
 */
function yoyoAt(q: number, e: number, v: string): void {
  const depth = warmUp(q);
  const hang = 5;
  if (q < 0.34) {
    place(YH.x, YH.y + hang + YO_LEN * depth, e * 1.2, 1, 1, 1, depth > 0.05);
    return;
  }
  switch (v) {
    case 'trick': {
      if (q < 0.6) {
        // Round the world: a loop in front of it and behind, seen edge on.
        const u = smoothstep(0.34, 0.6, q);
        const theta = Math.PI / 2 - u * Math.PI * 4;
        const depthwise = Math.sin(theta - Math.PI / 2);
        place(YH.x + 4 + 7 * Math.cos(theta), YH.y + 25 * Math.sin(theta), e * 1.5, 1 + 0.25 * depthwise, 1, 1, true);
        return;
      }
      if (q < 0.68) {
        const d = plunge(q, 0.6, 0.08);
        place(YH.x, YH.y + hang + YO_LEN * d, e * 1.5, 1, 1, 1, true);
        return;
      }
      // Caught, and held up to be admired.
      const show = smoothstep(0.7, 0.76, q);
      place(lerp(YH.x, 24, show), lerp(YH.y + 2, -14, show), 0, 1, 1, 0, false);
      return;
    }
    case 'tangle': {
      if (q < 0.52) {
        // Whirled round its whole body, faster and faster.
        const u = Math.pow(clamp((q - 0.34) / 0.18, 0, 1), 1.4);
        const theta = -0.3 - u * Math.PI * 4;
        place(36 * Math.cos(theta), -2 + 30 * Math.sin(theta), e * 2, 1, 1, Math.cos(theta) > 0.3 ? 1 : 0, true);
        return;
      }
      // Tied up, the yo-yo dangling off the end.
      place(32, 27 + 1.5 * Math.sin(e / 300), 0, 1, 1, 0, false);
      return;
    }
    case 'bonk': {
      if (q < 0.4) {
        // Wound up, held in the hand.
        place(YH.x, YH.y + 6 + 4 * smoothstep(0.34, 0.4, q), 0, 1, 1, 0, false);
        return;
      }
      if (q < 0.52) {
        const up = 1 - Math.pow(1 - smoothstep(0.4, 0.48, q), 2);
        place(lerp(YH.x, 16, up), lerp(YH.y + 10, -62, up), e * 1.5, 1, 1, 1, true);
        return;
      }
      if (q < 0.56) {
        const fall = Math.pow(smoothstep(0.52, 0.56, q), 2);
        place(lerp(16, 2, fall), lerp(-62, -33, fall), e * 1.5, 1, 1, 1, true);
        return;
      }
      // Off its head and onto the floor.
      const u = smoothstep(0.56, 0.66, q);
      place(lerp(2, -30, u), lerp(-33, 24, u) - 4 * 18 * u * (1 - u), e * (1 - u) * 1.5, 1, 1, 1, false);
      return;
    }
    case 'snap': {
      if (q < 0.4) {
        place(YH.x, YH.y + 5 - 9 * smoothstep(0.34, 0.4, q), 0, 1, 1, 0, false);
        return;
      }
      if (q < 0.43) {
        const d = smoothstep(0.4, 0.43, q);
        place(YH.x, YH.y + 4 + (YO_LEN + 2) * d, e * 2, 1, 1, 1, true);
        return;
      }
      if (q < 0.47) {
        // Free: straight on down.
        const d = Math.pow(smoothstep(0.43, 0.47, q), 2);
        place(YH.x + 1, lerp(YH.y + 34, 24, d), e * 2, 1, 1, 0, true);
        return;
      }
      // Rolling away along the ledge, out of reach.
      const u = smoothstep(0.47, 0.72, q);
      const x = lerp(YH.x + 1, 96, u);
      place(x, 24 - 3 * Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u), x * 9, 1, 1 - smoothstep(0.66, 0.72, q), 0, true);
      return;
    }
    case 'sleeper': {
      if (q < 0.36) {
        const d = smoothstep(0.34, 0.36, q);
        place(YH.x, YH.y + hang + YO_LEN * d, e * 1.5, 1, 1, 1, true);
        return;
      }
      // Sleeping at the bottom of the string: spinning, spinning, until it stops.
      const dead = q >= 0.7;
      const swing = dead ? 4 * Math.sin((q - 0.7) * 60) * (1 - smoothstep(0.7, 0.8, q)) : 0;
      // It yanks; nothing comes back but a bounce.
      const yank = 6 * bell(q, 0.8, 0.805, 0.82, 0.86);
      place(YH.x + swing, YH.y + hang + YO_LEN - yank, dead ? 0 : e * 2.2, 1, 1, 1, !dead);
      return;
    }
  }
  place(YH.x, YH.y + hang, 0, 1, 1, 1, false);
}

export const yoyoPastime: PastimeDef = {
  ms: 8_000,
  versions: [
    { name: 'trick', feelings: ['proud', 'smug', 'joy'], weight: 2 },
    { name: 'tangle', feelings: ['embarrassed', 'confused', 'laugh'] },
    { name: 'bonk', feelings: ['cry', 'shock', 'angry'] },
    { name: 'snap', feelings: ['sad', 'shock', 'sulk'] },
    { name: 'sleeper', feelings: ['sleepy', 'embarrassed', 'laugh'] },
  ],
  leans: { day: 1.4, evening: 1.2, happy: 1.6, tired: 0.6 },

  pose(p, { q, e, v, k }) {
    yoyoAt(q, e, v);
    const x = SPOT.x;
    const y = SPOT.y;
    // It watches the yo-yo, whatever else happens.
    const watch = bell(q, 0.03, 0.08, 0.95, 1) * k;
    eyesOn(p, x, y, watch);
    p.rot += clamp(x / 60, -1, 1) * 4 * watch;
    p.y -= 1.2 * warmUp(q) * k;
    blend(p, happy, 0.35 * bell(q, 0.06, 0.1, 0.3, 0.34) * k);

    switch (v) {
      case 'trick': {
        const loops = bell(q, 0.34, 0.38, 0.58, 0.62) * k;
        const caught = smoothstep(0.68, 0.72, q) * k;
        blend(p, wide, 0.5 * loops);
        p.slant -= 6 * loops;
        p.x += 1.2 * Math.sin(e / 90) * loops;
        blend(p, halfLid, 0.85 * caught);
        p.rot -= 7 * caught;
        p.pear -= 0.2 * caught;
        p.blush = Math.max(p.blush, 0.4 * caught);
        break;
      }
      case 'tangle': {
        const whirl = bell(q, 0.34, 0.38, 0.5, 0.53) * k;
        const stuck = bell(q, 0.52, 0.54, 0.97, 1) * k;
        const struggle = Math.max(bell(q, 0.54, 0.56, 0.66, 0.68), bell(q, 0.8, 0.82, 0.9, 0.92)) * k;
        const deadpan = bell(q, 0.68, 0.7, 0.78, 0.8) * k;
        blend(p, wide, 0.4 * whirl);
        p.rot += 6 * Math.sin(e / 70) * whirl;
        blend(p, wide, bell(q, 0.52, 0.53, 0.56, 0.58) * k);
        blend(p, squeeze, struggle);
        p.x += 2.4 * Math.sin(e / 32) * struggle;
        p.rot += 5 * Math.sin(e / 50) * struggle;
        p.stretch -= 0.05 * stuck;
        blend(p, halfLid, deadpan);
        p.gazeX = lerp(p.gazeX, 0, deadpan);
        p.gazeY = lerp(p.gazeY, 0, deadpan);
        p.blush = Math.max(p.blush, 0.6 * stuck);
        break;
      }
      case 'bonk': {
        const windUp = bell(q, 0.34, 0.37, 0.39, 0.41) * k;
        const proud = bell(q, 0.42, 0.45, 0.51, 0.53) * k;
        const uhoh = bell(q, 0.52, 0.53, 0.555, 0.56) * k;
        const hit = bell(q, 0.56, 0.562, 0.6, 0.66) * k;
        const dazed = smoothstep(0.62, 0.68, q) * k;
        blend(p, fierce, windUp);
        p.y += 2 * windUp;
        blend(p, happy, 0.6 * proud);
        blend(p, wide, uhoh);
        blend(p, squeeze, hit);
        p.stretch -= 0.14 * hit;
        p.y += 4 * hit;
        blend(p, sad, 0.9 * dazed);
        p.gazeX = lerp(p.gazeX, 0.3 * Math.sin(e / 160), dazed);
        p.gazeY = lerp(p.gazeY, -0.3, dazed);
        p.rot += 6 * Math.sin(e / 230) * dazed;
        p.lid = Math.max(p.lid, 0.2 * dazed);
        break;
      }
      case 'snap': {
        const windUp = bell(q, 0.34, 0.37, 0.39, 0.41) * k;
        const snapped = bell(q, 0.43, 0.435, 0.46, 0.5) * k;
        const chase = bell(q, 0.47, 0.5, 0.68, 0.72) * k;
        const look = smoothstep(0.72, 0.78, q) * k;
        blend(p, fierce, windUp);
        p.y -= 3 * windUp;
        blend(p, wide, Math.max(snapped, chase));
        p.y -= 3 * snapped;
        p.rot += 8 * chase;
        p.x += 3 * chase;
        blend(p, sad, look);
        eyesOn(p, 22, -4, look);
        p.pear += 0.25 * look;
        break;
      }
      case 'sleeper': {
        const lull = smoothstep(0.4, 0.7, q) * (1 - smoothstep(0.8, 0.805, q)) * k;
        const out = bell(q, 0.7, 0.74, 0.8, 0.805) * k;
        const jolt = bell(q, 0.8, 0.805, 0.84, 0.88) * k;
        const sheepish = smoothstep(0.87, 0.92, q) * k;
        p.lid = Math.max(p.lid, 0.75 * lull);
        p.rot += 5 * Math.sin(e / 420) * lull;
        p.pear += 0.2 * lull;
        blend(p, asleep, out);
        p.rot += 8 * out;
        p.y += 2 * out;
        blend(p, wide, jolt);
        p.y -= 5 * jolt;
        blend(p, happy, 0.8 * sheepish);
        p.blush = Math.max(p.blush, 0.8 * sheepish);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size, emotes } = kit;
    yoyoAt(q, e, v);
    const x = SPOT.x;
    const y = SPOT.y;
    const scale = SPOT.scale;
    const spinning = SPOT.air;
    const strung = SPOT.sx > 0.5;
    const tangled = v === 'tangle' && q >= 0.4;
    // The hand: tugging at the bottom of each throw.
    const tug = q < 0.34 ? -3 * bell(warmUp(q), 0.85, 1, 1, 1.01) : 0;
    let hx = YH.x;
    let hy = YH.y;
    if (v === 'bonk' && q > 0.34 && q < 0.4) hy += 10 * smoothstep(0.34, 0.4, q);
    if (v === 'snap' && q > 0.34 && q < 0.43) hy -= 8 * bell(q, 0.34, 0.39, 0.4, 0.43);
    if (v === 'snap' && q >= 0.47 && q < 0.72) hx = lerp(YH.x, 36, bell(q, 0.47, 0.52, 0.66, 0.72));
    if (v === 'snap' && q >= 0.72) {
      hx = 20;
      hy = -10;
    }
    if (v === 'trick' && q >= 0.68) {
      hx = x;
      hy = y + 7;
    }
    // After the bonk its arm drops, so the string lies low across it, under its eyes.
    if (v === 'bonk' && q >= 0.58) {
      const drop = smoothstep(0.58, 0.66, q);
      hx = lerp(YH.x, 18, drop);
      hy = lerp(YH.y, 14, drop);
    }

    // The string first, so the yo-yo sits on its end.
    if (strung && !(v === 'tangle' && q >= 0.52)) {
      const dx = x - hx;
      const dy = y - hy;
      const length = Math.hypot(dx, dy);
      if (length > 1) kit.put('yoyoString', hx, hy + tug, (Math.atan2(dy, dx) * 180) / Math.PI, 1, 1, length / Math.max(size, 0.05));
    }
    // What is left of it after it snapped, hanging from its finger.
    if (v === 'snap' && q >= 0.43) {
      const swing = 14 * Math.sin(e / 170) * (1 - smoothstep(0.5, 0.9, q));
      kit.put('yoyoString', hx, hy, 90 + swing, 1, 1, 15 / Math.max(size, 0.05));
    }
    if (tangled) kit.put('yoyoKnot', 0, 0, 0, 1 / Math.max(size, 0.05), smoothstep(0.4, 0.52, q));
    if (v === 'tangle' && q >= 0.52) {
      kit.put('yoyoString', 31.4, 24.6, 80, 1, 1, 3 / Math.max(size, 0.05));
    }
    kit.put(spinning ? 'yoyoSpin' : 'yoyoDisc', x, y, SPOT.rot, scale, SPOT.opacity);
    if (v === 'bonk' && q >= 0.56) {
      const swell = smoothstep(0.56, 0.6, q);
      kit.put('yoyoBump', 1, -25.2, 0, (0.6 + 0.4 * swell + 0.15 * bell(q, 0.58, 0.6, 0.62, 0.66)) / Math.max(size, 0.05), swell);
    }
    // Hands: on the string, or tied down.
    if (!(v === 'tangle' && q >= 0.5)) kit.hand(hx, hy + tug);

    if (kit.once('shu', 0.08)) kit.letter('シュッ', -32, -30, -10);
    switch (v) {
      case 'trick': {
        if (kit.once('world', 0.36)) kit.letter('ブンブン', -36, -30, -10);
        if (q > 0.36 && q < 0.6 && kit.every(130)) kit.spawn({ kind: 'dust', life: 300, x, y, scale0: 0.6, scale1: 0.2 });
        if (kit.once('catch', 0.68)) {
          kit.letter('パシッ', 30, -34, 10);
          kit.spawn({ kind: 'glint', life: 520, x: hx + 4, y: hy - 10, scale0: 0.6, scale1: 1.6, spin: 180 });
        }
        if (kit.once('cool', 0.78) && emotes.celebrate) kit.spawn({ kind: 'glint', life: 560, x: -22, y: -24, scale0: 0.5, scale1: 1.4, spin: 160 });
        return q > 0.36 && q < 0.6 ? mouth(0.35, 0.3) : q >= 0.68 ? mouth(0.25, 1) : mouth(0.15, 0.4);
      }
      case 'tangle': {
        if (kit.once('guru', 0.38)) kit.letter('グルグル', -36, -30, -10);
        if (kit.once('stuck', 0.53)) {
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
          kit.letter('あれ?', 28, -34, 10);
        }
        if (kit.once('sweat1', 0.58) || kit.once('sweat2', 0.84)) kit.sweat();
        if (kit.once('mogo', 0.6)) kit.letter('じたばた', -36, -30, -10);
        if (kit.once('dots', 0.72)) kit.letter('…', 26, -32, 0);
        return q < 0.52 ? mouth(0.35, 0.3) : q < 0.58 ? mouth(0.5, 0) : mouth(0.12, 0);
      }
      case 'bonk': {
        if (kit.once('up', 0.4)) kit.letter('それっ', 28, -34, 10);
        if (kit.once('bonk', 0.56)) {
          kit.spawn({ kind: 'burst', life: 260, x: 2, y: -30, scale0: 0.6, scale1: 1.1 });
          kit.letter('ゴンッ', -34, -36, -10);
        }
        if (emotes.dizzy && q > 0.6 && q < 0.92 && kit.every(220)) {
          const a = e / 180;
          kit.spawn({ kind: 'spark', life: 360, x: 16 * Math.cos(a), y: -34 + 4 * Math.sin(a), scale0: 0.7, scale1: 0.4, spin: 200 });
        }
        if (q > 0.72 && q < 0.95 && kit.every(600)) kit.tear();
        const hit = bell(q, 0.56, 0.562, 0.6, 0.66);
        return hit > 0.1 ? mouth(0.6 * hit, 0) : q > 0.42 && q < 0.52 ? mouth(0.35, 1) : q > 0.66 ? mouth(0.18 + 0.05 * Math.sin(e / 70), 0) : mouth(0.15, 0.3);
      }
      case 'snap': {
        if (kit.once('snap', 0.43)) {
          kit.spawn({ kind: 'burst', life: 200, x: YH.x, y: YH.y + 10, scale0: 0.4, scale1: 0.8 });
          kit.letter('プツン', 30, -32, 10);
        }
        if (kit.once('koro', 0.5)) kit.letter('コロコロ…', 26, 4, 6);
        if (kit.once('aa', 0.6)) kit.letter('あっ…', -32, -30, -10);
        if (kit.once('gloom', 0.78) && emotes.manga) kit.spawn({ kind: 'gloom', life: 1_400, x: 0, y: -30, scale0: 1.1, scale1: 1.2 });
        return q > 0.43 && q < 0.72 ? mouth(0.45, 0) : q >= 0.72 ? mouth(0.14, 0) : mouth(0.15, 0.3);
      }
      case 'sleeper': {
        if (kit.once('shururu', 0.4)) kit.letter('シュルルル', 30, -30, 10);
        if (emotes.sleep && kit.once('z1', 0.64)) kit.spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
        if (emotes.sleep && kit.once('z2', 0.74)) kit.spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
        if (kit.once('pote', 0.71)) kit.letter('…ぽて', 34, 12, 8);
        if (kit.once('ha', 0.8)) {
          kit.letter('はっ', -30, -34, -10);
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 420, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        }
        if (kit.once('sweat', 0.86)) kit.sweat();
        const jolt = bell(q, 0.8, 0.805, 0.84, 0.88);
        return jolt > 0.1 ? mouth(0.5 * jolt, 0) : q > 0.88 ? mouth(0.3, 0.8) : q > 0.5 && q < 0.8 ? mouth(0.1, 0) : mouth(0.15, 0.3);
      }
    }
    return hush();
  },
};
