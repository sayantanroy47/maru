/** The built-in pastime `icecream`, written against the kit (`../pastime-kit.ts`). */
import { blend, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type PastimeDef } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';
import { blip, eyesOn, hush, mouth, place, SPOT } from './stage-helpers';

/** The cone in its right hand, and at its mouth. */
const CONE_REST = { x: 24, y: 8 };

const CONE_LICK = { x: 14, y: 21, rot: -28 };

/** Which drawing of the ice cream, set by `iceAt` with the rest in SPOT; null once eaten. */
let iceKind: SpriteKind | null = 'iceCone';

/** 0..1..0: the cone brought to its mouth for a lick or a bite at `t`. */
const lick = (q: number, t: number): number => bell(q, t - 0.05, t - 0.015, t + 0.015, t + 0.05);

/** Put the cone `at` of the way to its mouth. */
function cone(at: number, rot = 0): void {
  place(lerp(CONE_REST.x, CONE_LICK.x, at), lerp(CONE_REST.y, CONE_LICK.y, at), lerp(0, CONE_LICK.rot, at) + rot);
}

/** Where the top of the scoop is, for a cone placed in SPOT. */
const scoopX = (): number => SPOT.x + 9 * Math.sin((SPOT.rot * Math.PI) / 180);

const scoopY = (): number => SPOT.y - 9 * Math.cos((SPOT.rot * Math.PI) / 180);

const YUM_TIMES = [0.16, 0.28, 0.42, 0.56, 0.7] as const;

function iceAt(q: number, e: number, v: string): void {
  iceKind = 'iceCone';
  switch (v) {
    case 'yum': {
      let near = 0;
      for (const t of YUM_TIMES) near = Math.max(near, lick(q, t));
      cone(near, 4 * Math.sin(e / 400) * (1 - near));
      iceKind = q < 0.42 ? 'iceCone' : q < 0.56 ? 'iceBitten' : q < 0.7 ? 'iceLast' : q < 0.72 ? 'iceEmpty' : null;
      // The last of the cone, in one.
      if (q >= 0.68 && q < 0.72) SPOT.scale = 1 - smoothstep(0.69, 0.72, q);
      return;
    }
    case 'freeze': {
      const windUp = bell(q, 0.22, 0.25, 0.27, 0.28);
      cone(Math.max(lick(q, 0.16), bell(q, 0.27, 0.29, 0.31, 0.34)), -10 * windUp);
      iceKind = q < 0.3 ? 'iceCone' : 'iceLast';
      if (q > 0.42 && q < 0.8) SPOT.x += 1.2 * Math.sin(e / 22);
      return;
    }
    case 'dropped': {
      const toward = smoothstep(0.12, 0.2, q) * (1 - smoothstep(0.42, 0.5, q));
      cone(0.6 * toward, 8 * Math.sin(e / 40) * bell(q, 0.2, 0.21, 0.23, 0.24));
      if (q >= 0.24) {
        iceKind = 'iceEmpty';
        SPOT.y += 3 * smoothstep(0.42, 0.5, q);
        SPOT.rot += 12 * smoothstep(0.42, 0.5, q);
      }
      return;
    }
    case 'melted': {
      // Turned this way and that: where to start?
      const admiring = bell(q, 0.04, 0.08, 0.38, 0.42);
      const phase = ((q - 0.08) / 0.3) * Math.PI * 2;
      const frantic = bell(q, 0.42, 0.44, 0.6, 0.62);
      place(lerp(CONE_REST.x, 22, admiring), lerp(CONE_REST.y, 1, admiring), 0, 1, 1, admiring > 0.5 ? Math.sign(Math.cos(phase)) * Math.max(0.45, Math.abs(Math.cos(phase))) : 1);
      if (frantic > 0) {
        SPOT.x = lerp(SPOT.x, 20 + 4 * Math.sin(e / 45), frantic);
        SPOT.y = lerp(SPOT.y, 21, frantic);
        SPOT.rot = lerp(0, -20 + 10 * Math.sin(e / 60), frantic);
      }
      if (q > 0.62) {
        const sag = smoothstep(0.66, 0.74, q);
        SPOT.x = lerp(SPOT.x, 22, sag);
        SPOT.y = lerp(SPOT.y, 13, sag);
        SPOT.rot = lerp(SPOT.rot, 14, sag);
      }
      iceKind = q < 0.26 ? 'iceCone' : q < 0.52 ? 'iceMelt' : q < 0.62 ? 'iceMeltMore' : 'iceEmpty';
      return;
    }
    case 'catch': {
      cone(lick(q, 0.14), 8 * Math.sin(e / 40) * bell(q, 0.22, 0.23, 0.25, 0.26));
      if (q >= 0.26) iceKind = 'iceEmpty';
      if (q > 0.56) {
        // Held up like a trophy.
        const raise = smoothstep(0.56, 0.62, q);
        SPOT.x = lerp(SPOT.x, 24, raise);
        SPOT.y = lerp(SPOT.y, -20, raise);
        SPOT.rot = lerp(SPOT.rot, 12, raise);
      }
      return;
    }
  }
  cone(0);
}

/** Where the falling scoop is, from when it tips off at `from` to `to`, landing at `x`, `y`. */
function falling(q: number, from: number, to: number, x0: number, y0: number, x1: number, y1: number, spin: number): void {
  const u = smoothstep(from, to, q);
  place(lerp(x0, x1, u), lerp(y0, y1, u * u) - 8 * u * (1 - u), spin * u);
}

export const icecreamPastime: PastimeDef = {
  ms: 8_400,
  versions: [
    { name: 'yum', feelings: ['joy', 'love', 'excited'], weight: 2 },
    { name: 'freeze', feelings: ['cry', 'shock', 'laugh'] },
    { name: 'dropped', feelings: ['cry', 'sad', 'angry'] },
    { name: 'melted', feelings: ['sad', 'panic', 'sulk'] },
    { name: 'catch', feelings: ['proud', 'relieved', 'laugh'] },
  ],
  leans: { day: 2.4, evening: 1.3, morning: 0.4, night: 0.5, glum: 1.8, happy: 1.3 },

  pose(p, { q, e, v, k }) {
    iceAt(q, e, v);
    // Eyes on the prize from the start.
    const eager = bell(q, 0.02, 0.06, 0.12, 0.16) * k;
    blend(p, happy, 0.7 * eager);
    p.blush = Math.max(p.blush, 0.6 * eager);
    p.y -= 1.5 * Math.abs(Math.sin(e / 140)) * eager;
    eyesOn(p, SPOT.x, SPOT.y - 9, bell(q, 0.02, 0.06, 0.95, 1) * k * 0.8);

    switch (v) {
      case 'yum': {
        let near = 0;
        for (const t of YUM_TIMES) near = Math.max(near, lick(q, t));
        const savour = bell(q, 0.18, 0.2, 0.66, 0.68) * k;
        const done = smoothstep(0.74, 0.8, q) * k;
        blend(p, happy, Math.max(near * k, savour, done));
        p.blush = Math.max(p.blush, Math.max(savour, done));
        p.rot += 6 * near * k + 4 * Math.sin(e / 260) * savour;
        p.pear += 0.12 * savour * Math.abs(Math.sin(e / 110));
        p.rot += 8 * Math.sin(e / 180) * done;
        p.y -= 2 * Math.abs(Math.sin(e / 180)) * done;
        break;
      }
      case 'freeze': {
        const greedy = bell(q, 0.22, 0.25, 0.28, 0.3) * k;
        const chew = bell(q, 0.31, 0.33, 0.4, 0.42) * k;
        const brr = bell(q, 0.42, 0.43, 0.76, 0.8) * k;
        const after = smoothstep(0.8, 0.86, q) * k;
        blend(p, happy, lick(q, 0.16) * k);
        blend(p, wide, greedy);
        p.y -= 2 * greedy;
        blend(p, happy, chew);
        p.pear += 0.3 * chew;
        blend(p, squeeze, brr);
        p.stretch += 0.07 * brr;
        p.slant += 10 * brr;
        p.x += 1.7 * Math.sin(e / 22) * brr;
        blend(p, halfLid, 0.7 * after);
        blend(p, sad, 0.4 * after);
        p.pear += 0.2 * after;
        p.rot += 5 * Math.sin(e / 300) * after;
        break;
      }
      case 'dropped': {
        const toward = bell(q, 0.12, 0.18, 0.22, 0.24) * k;
        const wobble = bell(q, 0.2, 0.21, 0.23, 0.25) * k;
        const fall = bell(q, 0.24, 0.25, 0.3, 0.31) * k;
        const stare = bell(q, 0.31, 0.32, 0.4, 0.44) * k;
        const crying = smoothstep(0.42, 0.56, q) * k;
        blend(p, happy, toward);
        blend(p, wide, Math.max(wobble, fall, stare));
        eyesOn(p, 34, 22, Math.max(fall, stare, 0.6 * crying));
        p.stretch += 0.05 * stare;
        blend(p, sad, crying);
        p.x += 0.6 * Math.sin(e / 30) * crying * (1 - smoothstep(0.56, 0.6, q));
        p.pear += 0.3 * crying;
        p.y += 1.5 * crying - 1.6 * Math.max(0, Math.sin(e / 200)) * smoothstep(0.56, 0.6, q) * k;
        break;
      }
      case 'melted': {
        const admire = bell(q, 0.04, 0.08, 0.38, 0.4) * k;
        const ah = bell(q, 0.4, 0.405, 0.42, 0.44) * k;
        const panic = bell(q, 0.42, 0.44, 0.6, 0.62) * k;
        const plop = bell(q, 0.62, 0.63, 0.68, 0.72) * k;
        const glum = smoothstep(0.7, 0.78, q) * k;
        blend(p, happy, 0.5 * admire);
        p.blush = Math.max(p.blush, 0.6 * admire);
        p.rot += 5 * Math.sin(e / 330) * admire;
        blend(p, wide, Math.max(ah, 0.8 * panic, plop));
        p.y -= 3 * ah;
        p.slant += 12 * panic;
        p.x += 1.2 * Math.sin(e / 28) * panic;
        eyesOn(p, 26, 24, plop);
        blend(p, halfLid, 0.6 * glum);
        blend(p, sad, 0.6 * glum);
        p.pear += 0.3 * glum;
        eyesOn(p, 22, 6, glum);
        break;
      }
      case 'catch': {
        const wobble = bell(q, 0.22, 0.23, 0.25, 0.26) * k;
        const lunge = bell(q, 0.26, 0.29, 0.34, 0.38) * k;
        const stuffed = bell(q, 0.34, 0.35, 0.48, 0.5) * k;
        const gulp = blip(q, 0.5, 0.04) * k;
        const proud = smoothstep(0.56, 0.62, q) * k;
        blend(p, happy, lick(q, 0.14) * k);
        blend(p, wide, Math.max(wobble, lunge));
        p.x += 5 * lunge;
        p.y += 4 * lunge;
        p.rot += 16 * lunge;
        eyesOn(p, 20, 20, lunge);
        blend(p, squeeze, stuffed);
        p.pear += 0.35 * stuffed;
        p.x += 0.6 * Math.sin(e / 30) * stuffed;
        p.stretch += 0.05 * gulp;
        blend(p, happy, proud);
        p.stretch += 0.05 * proud;
        p.y -= 3 * proud;
        p.blush = Math.max(p.blush, 0.6 * proud);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size, emotes } = kit;
    iceAt(q, e, v);
    const x = SPOT.x;
    const y = SPOT.y;
    const rot = SPOT.rot;
    const tipX = scoopX();
    const tipY = scoopY();
    if (iceKind && SPOT.scale > 0.02) {
      kit.put(iceKind, x, y, rot, 1.12 * SPOT.scale, 1, SPOT.sx);
      // Held low on the cone, so the cone still shows.
      kit.hand(x - 7 * size * Math.sin((rot * Math.PI) / 180), y + 7 * size * Math.cos((rot * Math.PI) / 180));
    }

    switch (v) {
      case 'yum': {
        if (kit.once('pero1', 0.16)) kit.letter('ぺろっ', -32, -30, -10);
        if (kit.once('pero2', 0.28)) kit.letter('ぺろ', 30, -32, 10);
        if (kit.once('hamu', 0.42)) kit.letter('はむっ', -32, -30, -10);
        if (kit.once('saku', 0.7)) kit.letter('サクサク', 30, -32, 10);
        if (kit.once('n', 0.78)) {
          kit.letter('ん〜♡', -32, -32, -10);
          if (emotes.love) kit.spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
        }
        if (emotes.love && q > 0.8 && kit.every(600)) kit.spawn({ kind: 'heart', life: 1_200, x: 22 * kit.flip(), y: -20, vx: 3 * kit.flip(), vy: -10, wobble: 3, wobbleRate: 4, scale0: 0.6, scale1: 1.1 });
        let near = 0;
        for (const t of YUM_TIMES) near = Math.max(near, lick(q, t));
        const chewing = q > 0.44 && q < 0.74 && near < 0.3;
        return near > 0.3 ? mouth(0.55 * near, 0.2) : chewing ? mouth(0.18 + 0.2 * Math.abs(Math.sin(e / 95)), 0.4) : q > 0.76 ? mouth(0.4, 1) : mouth(0.25, 1);
      }
      case 'freeze': {
        if (kit.once('pero', 0.16)) kit.letter('ぺろっ', -32, -30, -10);
        if (kit.once('gabu', 0.3)) {
          kit.letter('がぶっ', 30, -32, 10);
          kit.spawn({ kind: 'burst', life: 200, x: 10, y: 10, scale0: 0.3, scale1: 0.6 });
        }
        if (kit.once('kiin', 0.42) || kit.once('kiin2', 0.6)) kit.letter('キーン', -34, -36, -12);
        if (q > 0.42 && q < 0.8) {
          // A hand clamped to its forehead.
          kit.hand(-9, -19, 0.8 * Math.sin(e / 30), 0);
          if (emotes.manga && kit.every(500)) kit.spawn({ kind: 'gloom', life: 700, x: 0, y: -34, scale0: 0.9, scale1: 1 });
          if (kit.every(260)) kit.spawn({ kind: 'glint', life: 380, x: -22 + 44 * kit.random(), y: -30 + 12 * kit.random(), scale0: 0.4, scale1: 0.9, spin: 120 });
        }
        if (kit.once('sweat', 0.84)) kit.sweat();
        const greedy = bell(q, 0.22, 0.25, 0.28, 0.3);
        return greedy > 0.1 ? mouth(greedy, 0) : lick(q, 0.16) > 0.3 ? mouth(0.5, 0.2) : q > 0.31 && q < 0.42 ? mouth(0.18 + 0.2 * Math.abs(Math.sin(e / 95)), 0.4) : q > 0.42 && q < 0.8 ? mouth(0.3, 0) : mouth(0.15, 0);
      }
      case 'dropped': {
        if (q >= 0.24 && q < 0.31) {
          falling(q, 0.24, 0.31, tipX, tipY, 34, 20, 150);
          kit.put('iceScoop', SPOT.x, SPOT.y, SPOT.rot, 1);
        } else if (q >= 0.31) {
          kit.put('iceSplat', 34, 25.6, 0, 1, 1 - smoothstep(0.94, 1, q));
        }
        if (kit.once('gura', 0.2)) kit.letter('ぐらっ', 34, -30, 10);
        if (kit.once('becha', 0.31)) {
          for (let i = 0; i < 4; i++) kit.spawn({ kind: 'drop', life: 480, x: 30, y: 22, vx: -24 + 16 * i, vy: -20 - 6 * (i % 2), gravity: 140, scale0: 0.5, scale1: 0.4 });
          kit.letter('べちゃっ', 34, 0, 8);
        }
        if (kit.once('gaan', 0.4)) {
          kit.letter('ガーン', -34, -30, -10);
          if (emotes.manga) kit.spawn({ kind: 'gloom', life: 1_600, x: 0, y: -30, scale0: 1.1, scale1: 1.2 });
        }
        // Then the tears come, both eyes, all at once.
        if (q > 0.56 && q < 0.96) {
          const flood = smoothstep(0.56, 0.6, q) * (1 - smoothstep(0.92, 0.96, q));
          const flick = Math.floor(e / 130) % 2 === 0 ? 1 : -1;
          kit.put('tears', kit.body.eyes[0].x, kit.body.eyes[0].y + 4, 0, 1, flood, flick);
          kit.put('tears', kit.body.eyes[1].x, kit.body.eyes[1].y + 4, 0, 1, flood, -flick);
        } else if (q > 0.44 && q <= 0.56 && kit.every(500)) kit.tear();
        return q < 0.24 && q > 0.14 ? mouth(0.5, 0.3) : q < 0.42 && q >= 0.24 ? mouth(0.45, 0) : q >= 0.56 ? mouth(0.55 + 0.12 * Math.sin(e / 80), 0) : mouth(0.2 + 0.05 * Math.sin(e / 50), 0);
      }
      case 'melted': {
        const rate = lerp(760, 170, smoothstep(0.1, 0.6, q));
        if (q > 0.12 && q < 0.62 && kit.every(rate, 'drips')) {
          kit.spawn({ kind: 'drop', life: 520, x: x + 6 * kit.flip() * Math.abs(SPOT.sx), y: y - 2, vy: 18, gravity: 90, scale0: 0.45, scale1: 0.4 });
        }
        if (q >= 0.62 && q < 0.68) {
          falling(q, 0.62, 0.68, tipX, tipY + 4, 32, 21, 30);
          kit.put('iceScoop', SPOT.x, SPOT.y, SPOT.rot, 1, 1, 1.25);
        } else if (q >= 0.68) {
          kit.put('iceSplat', 32, 25.6, 0, 1.05, 1 - smoothstep(0.94, 1, q));
        }
        if (kit.once('doko', 0.1)) kit.letter('どこから…?', -38, -30, -10);
        if (kit.once('a', 0.4)) {
          kit.letter('あっ', 30, -34, 10);
          kit.sweat();
        }
        if (kit.once('wawa', 0.45)) kit.letter('わわわっ', -36, -32, -10);
        if (kit.once('sweat2', 0.52)) kit.sweat();
        if (kit.once('doro', 0.66)) kit.letter('どろっ…', 36, 2, 8);
        const panic = bell(q, 0.42, 0.44, 0.6, 0.62);
        return panic > 0.3 ? mouth(0.45 + 0.15 * Math.sin(e / 45), 0) : q < 0.4 ? mouth(0.3, 1) : q > 0.62 && q < 0.72 ? mouth(0.5, 0) : mouth(0.12, 0);
      }
      case 'catch': {
        if (q >= 0.26 && q < 0.345) {
          // Straight down into its open mouth.
          const u = smoothstep(0.26, 0.345, q);
          // Dropping first, then sliding in at mouth height, under its eye.
          place(lerp(29, 3, u * u), lerp(-4, 13, 1 - (1 - u) * (1 - u)), -40 * u, 1 - 0.6 * smoothstep(0.32, 0.345, q));
          kit.put('iceScoop', SPOT.x, SPOT.y, SPOT.rot, SPOT.scale);
        }
        if (q > 0.27 && q < 0.36) kit.hand(-28, -4);
        if (kit.once('gura', 0.22)) kit.letter('ぐらっ', 34, -30, 10);
        if (kit.once('paku', 0.345)) {
          kit.letter('ぱくっ!', -32, -32, -10);
          kit.spawn({ kind: 'burst', life: 200, x: 2, y: 12, scale0: 0.3, scale1: 0.6 });
        }
        if (kit.once('n', 0.4)) kit.letter('ん〜〜っ', 30, -32, 10);
        if (kit.once('goku', 0.5)) kit.letter('ごくん', -30, -28, -10);
        if (kit.once('safe', 0.6)) {
          kit.letter('セーフ!', -34, -34, -10);
          if (emotes.celebrate) for (let i = 0; i < 3; i++) kit.spawn({ kind: 'glint', life: 560, x: 14 + 10 * i, y: -38 + 4 * (i % 2), scale0: 0.5, scale1: 1.4, spin: 160 });
        }
        const lunge = bell(q, 0.26, 0.29, 0.34, 0.38);
        return lunge > 0.2 ? mouth(lunge, 0) : q > 0.34 && q < 0.5 ? mouth(0.04, 0) : q > 0.56 ? mouth(0.5, 1) : mouth(0.3, 0.4);
      }
    }
    return hush();
  },
};
