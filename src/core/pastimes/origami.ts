/** The built-in pastime `origami`, written against the kit (`../pastime-kit.ts`). */
import { blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, MOUTH, type PastimeDef } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import { eyesOn, hop, hush, mouth, place, SPOT } from './stage-helpers';

/** A point along a cubic curve. */
const cubic = (a: number, b: number, c: number, d: number, u: number): number => {
  const v = 1 - u;
  return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
};

const FOLD1 = 0.15;

const FOLD2 = 0.31;

const REVEAL = 0.56;

/** 0..1: the paper turned edge-on for an instant as a fold goes over. */
const creasing = (q: number, at: number): number => bell(q, at - 0.03, at - 0.004, at + 0.004, at + 0.03);

/** The third fold: a blur of hands that ends in the reveal. Only when it gets that far. */
const flurry = (q: number, v: string): number => (v === 'crane' || v === 'frog' ? bell(q, 0.4, 0.43, 0.53, REVEAL) : 0);

/** The crane: lifted up to be admired, blown off its palm, once round its head and down on top. */
function craneAt(q: number, e: number): void {
  if (q < 0.78) {
    // Out to the side first, then up, so it never passes over its eyes.
    const out = smoothstep(REVEAL, 0.59, q);
    const up = smoothstep(0.575, 0.62, q);
    place(lerp(0, 27, out), lerp(15, -12, up) - 1.2 * Math.sin(e / 260) * bell(q, 0.6, 0.64, 0.72, 0.76), lerp(0, -6, up));
    return;
  }
  if (q < 0.93) {
    const u = smoothstep(0.78, 0.93, q);
    const x = cubic(27, 58, -46, 2, u);
    const ahead = cubic(27, 58, -46, 2, Math.min(1, u + 0.02));
    // Gliding, with a flutter: a paper crane cannot really flap.
    place(x, cubic(-12, -66, -66, -29.5, u), 12 * Math.sin(e / 85) * (1 - u), 1, 1, ahead > x ? -1 : 1, true);
    return;
  }
  place(2, -29.5 + 0.6 * Math.sin(e / 400), 0);
}

/** The frog: sits in its palm, then hops onto its head, down to the ledge, and away. */
function frogAt(q: number): void {
  if (q < 0.7) {
    place(lerp(0, 29, smoothstep(REVEAL, 0.59, q)), lerp(21, -3, smoothstep(0.575, 0.62, q)));
    return;
  }
  if (q < 0.76) {
    place(0, 0, -16);
    hop(29, -3, 1, -25.6, smoothstep(0.7, 0.76, q), 20);
    return;
  }
  if (q < 0.82) {
    place(1, -25.6);
    return;
  }
  if (q < 0.88) {
    place(0, 0, 18);
    hop(1, -25.6, -34, 26, smoothstep(0.82, 0.88, q), 14);
    return;
  }
  if (q < 0.92) {
    place(-34, 26);
    return;
  }
  const u = clamp((q - 0.92) / 0.07, 0, 1);
  place(0, 0, 14, 1, 1 - smoothstep(0.6, 1, u));
  hop(-34, 26, -72, 26, u, 12);
}

const BLOWS: readonly (readonly [string, number])[] = [
  ['blow1', 0.52],
  ['blow2', 0.56],
  ['blow3', 0.6],
];

export const origamiPastime: PastimeDef = {
  ms: 9_000,
  versions: [
    { name: 'crane', feelings: ['proud', 'joy', 'love'], weight: 2 },
    { name: 'crumple', feelings: ['angry', 'sulk', 'determined'] },
    { name: 'papercut', feelings: ['cry', 'sad', 'angry'] },
    { name: 'frog', feelings: ['confused', 'laugh', 'curious'] },
  ],
  leans: { evening: 1.6, night: 1.2, happy: 1.2, stressed: 0.6 },

  pose(p, { q, e, v, k }) {
    const cut = v === 'papercut';
    const until = cut ? FOLD2 : v === 'crumple' ? 0.54 : REVEAL;
    // Head down over the paper, concentrating.
    const folding = bell(q, 0.04, 0.1, until - 0.01, until + 0.02) * k;
    p.gazeY = lerp(p.gazeY, 0.85, folding);
    p.gazeX = lerp(p.gazeX, 0.15 * Math.sin(e / 520), folding);
    p.slant -= 6 * folding;
    p.lid = Math.max(p.lid, 0.2 * folding);
    p.y += 1.4 * folding;
    p.rot += 3 * Math.sin(e / 760) * folding;
    // Each crease pressed down with a nod.
    p.y += 1.8 * (creasing(q, FOLD1) + (cut ? 0 : creasing(q, FOLD2))) * k;
    const blur = flurry(q, v) * k;
    p.x += 0.9 * Math.sin(e / 35) * blur;
    blend(p, fierce, 0.4 * blur);

    switch (v) {
      case 'crane': {
        const tada = bell(q, REVEAL, 0.575, 0.6, 0.64) * k;
        const admire = bell(q, 0.6, 0.64, 0.72, 0.76) * k;
        const blow = bell(q, 0.73, 0.75, 0.78, 0.8) * k;
        const flight = bell(q, 0.78, 0.8, 0.92, 0.94) * k;
        const perched = smoothstep(0.92, 0.95, q) * k;
        blend(p, wide, tada);
        p.y -= 3 * tada;
        p.stretch += 0.05 * tada;
        eyesOn(p, 27, -14, Math.max(tada, admire, blow));
        blend(p, happy, admire);
        p.rot -= 5 * admire;
        p.pear += 0.24 * blow;
        craneAt(q, e);
        eyesOn(p, SPOT.x, SPOT.y, flight);
        p.rot += clamp(SPOT.x / 40, -1, 1) * 6 * flight;
        // It has landed on its head: eyes rolled up to it, holding very still.
        p.gazeY = lerp(p.gazeY, -1, perched);
        p.gazeX *= 1 - perched;
        blend(p, wide, 0.3 * perched * (1 - smoothstep(0.97, 0.99, q)));
        blend(p, happy, smoothstep(0.97, 0.99, q) * k);
        p.rot *= 1 - perched;
        p.blush = Math.max(p.blush, 0.6 * Math.max(admire, perched));
        break;
      }
      case 'crumple': {
        const huh = bell(q, FOLD2, 0.33, 0.37, 0.4) * k;
        const struggle = bell(q, 0.38, 0.42, 0.52, 0.55) * k;
        const scrunch = bell(q, 0.54, 0.56, 0.62, 0.65) * k;
        const toss = bell(q, 0.64, 0.665, 0.7, 0.75) * k;
        const sulk = smoothstep(0.74, 0.8, q) * k;
        p.slant += 12 * huh;
        p.gazeY = lerp(p.gazeY, 0.95, huh);
        blend(p, fierce, struggle);
        p.x += 1.1 * Math.sin(e / 30) * struggle;
        p.blush = Math.max(p.blush, 0.5 * struggle);
        blend(p, squeeze, scrunch);
        p.stretch -= 0.07 * scrunch;
        p.x += 1.5 * Math.sin(e / 26) * scrunch;
        blend(p, fierce, toss);
        p.rot -= 16 * toss;
        p.x -= 2 * toss;
        blend(p, halfLid, 0.9 * sulk);
        eyesOn(p, -30, 10, sulk);
        p.pear += 0.25 * sulk;
        p.slant -= 7 * sulk;
        p.rot += 6 * sulk;
        break;
      }
      case 'papercut': {
        const jolt = bell(q, FOLD2, FOLD2 + 0.006, 0.35, 0.4) * k;
        const stare = bell(q, 0.34, 0.38, 0.5, 0.52) * k;
        const welling = smoothstep(0.38, 0.48, q) * k;
        const blowing = bell(q, 0.5, 0.52, 0.6, 0.63) * k;
        const after = smoothstep(0.64, 0.7, q) * k;
        blend(p, wide, jolt);
        p.y -= 4 * jolt;
        p.x += 1.4 * Math.sin(e / 30) * jolt;
        p.stretch += 0.07 * jolt;
        eyesOn(p, 30, -8, Math.max(stare, blowing));
        blend(p, sad, welling);
        // Bottom lip going.
        p.x += 0.35 * Math.sin(e / 40) * welling * (1 - after);
        p.pear += 0.22 * blowing + 0.18 * after;
        eyesOn(p, 28, -6, after);
        p.y -= 1.4 * Math.max(0, Math.sin(e / 260)) * after;
        p.blush = Math.max(p.blush, 0.45 * welling);
        break;
      }
      case 'frog': {
        frogAt(q);
        const stare = bell(q, REVEAL, 0.58, 0.68, 0.7) * k;
        const tilt = bell(q, 0.61, 0.64, 0.68, 0.7) * k;
        const follow = bell(q, 0.68, 0.7, 0.97, 1) * k;
        const landed = bell(q, 0.758, 0.765, 0.79, 0.82) * k;
        const gone = smoothstep(0.93, 0.98, q) * k;
        blend(p, wide, 0.8 * stare);
        eyesOn(p, 29, -12, stare);
        p.slant += 6 * stare;
        p.rot += 11 * tilt;
        eyesOn(p, SPOT.x, SPOT.y - 6, follow);
        p.gazeY = lerp(p.gazeY, -1, landed);
        blend(p, wide, landed);
        p.y += 2.5 * landed;
        p.stretch -= 0.06 * landed;
        p.slant += 9 * gone;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size, emotes } = kit;
    const cut = v === 'papercut';
    const crumple = v === 'crumple';
    const sheetUntil = cut ? FOLD2 : crumple ? 0.54 : REVEAL;

    // The sheet, folded and folded again, between both hands.
    if (q < sheetUntil) {
      const kind: SpriteKind = q < FOLD1 ? 'origamiSheet' : q < FOLD2 ? 'origamiFold' : crumple ? 'origamiMess' : 'origamiFoldTwo';
      const blur = flurry(q, v);
      const struggle = crumple ? bell(q, 0.38, 0.42, 0.52, 0.55) : 0;
      const flat = 1 - 0.9 * Math.max(creasing(q, FOLD1), cut ? 0 : creasing(q, FOLD2));
      const sx = flat * (1 - 0.5 * Math.max(blur, struggle) * (0.5 + 0.5 * Math.sin(e / 38)));
      const rot = 4 * Math.sin(e / 600) + 14 * Math.sin(e / 52) * blur + 9 * Math.sin(e / 33) * struggle;
      kit.put(kind, 0, 15, rot, 1, 1, sx);
      const reach = Math.max(5, (kind === 'origamiFoldTwo' ? 8 : 12.5) * Math.abs(sx) * size);
      const busy = Math.max(blur, struggle);
      kit.hand(-reach, 17, 2.4 * Math.sin(e / 41) * busy, 2.6 * Math.sin(e / 33) * busy);
      kit.hand(reach, 17, -2.4 * Math.sin(e / 37) * busy, 2.6 * Math.cos(e / 29) * busy);
      if (kit.once('pita1', FOLD1)) kit.letter('ぺたっ', 30, -30, 10);
      if (!cut && kit.once('pita2', FOLD2)) kit.letter(crumple ? 'ぐしゃ…' : 'すっ', 30, -30, 10);
      if (blur > 0.5 && kit.every(150)) {
        kit.spawn({ kind: 'dust', life: 420, x: 14 * kit.flip(), y: 14, vx: 16 * kit.flip(), vy: -10, scale0: 0.6, scale1: 1.3 });
      }
      if (kit.once('shuba', 0.43) && blur > 0) kit.letter('シュババ', -34, -30, -10);
    }

    switch (v) {
      case 'crane':
      case 'frog': {
        if (q < REVEAL) return mouth(0.12 + 0.1 * flurry(q, v), 0);
        if (kit.once('pon', REVEAL)) {
          kit.spawn({ kind: 'burst', life: 220, x: 0, y: 14, scale0: 0.3, scale1: 0.65 });
          for (let i = 0; i < 4; i++) {
            kit.spawn({ kind: 'puff', life: 520, x: 0, y: 14, vx: (i < 2 ? -1 : 1) * (14 + 10 * (i % 2)), vy: -8 - 8 * (i % 2), scale0: 0.6, scale1: 1.2 });
          }
          kit.letter('ぽんっ', 30, -32, 10);
        }
        if (v === 'crane') {
          craneAt(q, e);
          kit.put('origamiCrane', SPOT.x, SPOT.y, SPOT.rot, 1, 1, SPOT.sx);
          if (q < 0.78) kit.hand(SPOT.x, SPOT.y + 7 * size);
          if (kit.once('sparkle', 0.6) && emotes.celebrate) {
            kit.spawn({ kind: 'glint', life: 560, x: 32, y: -16, scale0: 0.6, scale1: 1.6, spin: 160 });
            kit.spawn({ kind: 'glint', life: 560, x: 12, y: -24, scale0: 0.4, scale1: 1.2, spin: 160 });
          }
          if (kit.once('fu', 0.745)) {
            kit.spawn({ kind: 'puff', life: 600, x: MOUTH.x + 6, y: MOUTH.y - 2, vx: 20, vy: -14, scale0: 0.5, scale1: 1.2 });
            kit.letter('ふっ', -30, -28, -8);
          }
          if (kit.once('pata', 0.8)) kit.letter('ふわっ', -34, -36, -10);
          if (SPOT.air && kit.every(120)) {
            kit.spawn({ kind: 'glint', life: 420, x: SPOT.x, y: SPOT.y - 6, scale0: 0.5, scale1: 0.2, spin: 90 });
          }
          if (kit.once('landed', 0.93)) {
            kit.spawn({ kind: 'glint', life: 560, x: 14, y: -40, scale0: 0.6, scale1: 1.6, spin: 160 });
            if (emotes.love) kit.spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
          }
          const flying = q >= 0.78 && q < 0.93;
          return q < 0.6 ? mouth(0.5, 0.6) : q < 0.73 ? mouth(0.3, 1) : q < 0.79 ? mouth(0.28, 0) : flying ? mouth(0.35, 0.3) : mouth(0.2, 1);
        }
        // An origami frog. That was not the plan.
        frogAt(q);
        kit.put(SPOT.air ? 'origamiFrogHop' : 'origamiFrog', SPOT.x, SPOT.y, SPOT.rot, 0.95, SPOT.opacity);
        if (q < 0.7) kit.hand(SPOT.x, SPOT.y + 3 * size);
        if (kit.once('huh', 0.62)) {
          kit.spawn({ kind: 'question', life: 1_000, x: 8, y: -36, vy: -3, scale0: 0.4, scale1: 0.5 });
          kit.letter('…カエル?', -34, -30, -10);
        }
        if (kit.once('hop1', 0.7)) kit.letter('ぴょん', 28, -36, 10);
        if (kit.once('onhead', 0.76)) kit.spawn({ kind: 'dust', life: 380, x: 1, y: -27, vx: 8, vy: -6, scale0: 0.5, scale1: 1 });
        if (kit.once('hop2', 0.82)) kit.letter('ぴょん', -32, -34, -10);
        if (kit.once('hop3', 0.92)) kit.letter('ぴょこ', -40, 0, -8);
        return q < 0.7 ? mouth(0.22, 0) : q < 0.82 && q > 0.755 ? mouth(0.5, 0) : q > 0.93 ? mouth(0.3, 0) : mouth(0.2, 0);
      }

      case 'crumple': {
        if (q < 0.54) {
          if (kit.once('sweat', 0.4)) kit.sweat();
          if (kit.once('gunu', 0.44)) {
            kit.letter('ぐぬぬ', -34, -30, -10);
            if (emotes.manga) kit.spawn({ kind: 'anger', life: 1_100, x: -20, y: -24, scale0: 0.8, scale1: 1 });
          }
          return q > FOLD2 && q < 0.4 ? mouth(0.25, 0) : q > 0.4 ? mouth(0.16, 0) : mouth(0.12, 0);
        }
        if (q < 0.66) {
          // Screwed up between both hands, then drawn back for the throw.
          const back = smoothstep(0.6, 0.66, q);
          const squash = 0.12 * Math.sin(e / 35) * (1 - back);
          const x = lerp(0, 28, back);
          const y = lerp(15, 2, back);
          kit.put('origamiBall', x, y, 10 * Math.sin(e / 50), 1.1 - squash, 1, 1 + squash);
          if (back < 0.5) {
            kit.hand(-8, 16, 1.4 * Math.sin(e / 30), 0);
            kit.hand(8, 16, -1.4 * Math.sin(e / 30), 0);
          } else kit.hand(x + 3, y + 6);
          if (kit.once('kusha', 0.545)) {
            kit.letter('クシャッ', 30, -32, 10);
            for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dust', life: 360, x: -8 + 8 * i, y: 12, vx: -12 + 12 * i, vy: -12, scale0: 0.5, scale1: 1.1 });
          }
          return mouth(0.3, 0);
        }
        // Over its shoulder, and not looking where it lands.
        const u = smoothstep(0.66, 0.8, q);
        if (u < 1) {
          kit.put('origamiBall', lerp(28, -54, u), lerp(2, 12, u) - 4 * 50 * u * (1 - u), 720 * u, 1.1 - 0.35 * u, 1 - smoothstep(0.75, 0.8, q));
        }
        // The throwing arm follows through, up over its head and clear of its eyes.
        if (q < 0.72) kit.hand(lerp(28, 14, smoothstep(0.66, 0.7, q)), lerp(6, -26, smoothstep(0.66, 0.7, q)));
        else {
          // Hands on hips: hmph.
          kit.hand(-27, 10);
          kit.hand(27, 10);
        }
        if (kit.once('poi', 0.67)) kit.letter('ポイッ', 28, -34, 10);
        if (kit.once('kotsun', 0.8)) {
          kit.spawn({ kind: 'dust', life: 420, x: -50, y: 18, vx: -8, vy: -8, scale0: 0.6, scale1: 1.2 });
          kit.letter('ぽてっ', -40, 4, -10);
        }
        if (kit.once('fun', 0.84)) kit.letter('ふんっ', 28, -30, 10);
        return q < 0.72 ? mouth(0.4, 0) : mouth(0.1, 0);
      }

      case 'papercut': {
        if (q < FOLD2) return mouth(0.12, 0);
        if (kit.once('cut', FOLD2)) {
          kit.spawn({ kind: 'bolt', life: 380, x: 16, y: 12, scale0: 1, scale1: 1.5 });
          kit.spawn({ kind: 'burst', life: 220, x: 14, y: 14, scale0: 0.4, scale1: 0.8 });
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
          kit.letter('ピッ', 30, -30, 10);
        }
        if (kit.once('ow', 0.36)) kit.letter('いたっ…', -36, -30, -10);
        // The paper flutters down and lies there.
        const u = smoothstep(FOLD2, 0.46, q);
        kit.put('origamiFold', lerp(0, -6, u) + 9 * Math.sin(u * Math.PI * 2.5) * (1 - u), lerp(15, 24.2, u), lerp(0, 180, u) + 25 * Math.sin(u * Math.PI * 3) * (1 - u), 1, 1 - smoothstep(0.92, 1, q));
        // Its finger: flung up, blown on, patched.
        if (q < 0.5) {
          const shake = 1 - smoothstep(0.34, 0.5, q);
          kit.hand(30, -6, 1.8 * Math.sin(e / 24) * shake, 0);
        } else if (q < 0.62) {
          kit.hand(19, 2);
        } else {
          kit.hand(28, -6, 0, 0.6 * Math.sin(e / 300));
          if (q > 0.62 && q < 0.66) kit.hand(14, 0, 1.5 * Math.sin(e / 40), 0);
        }
        if (q > 0.645) kit.put('origamiPlaster', 25.4, -10.6, -38, 0.85 * smoothstep(0.645, 0.66, q));
        for (const [name, when] of BLOWS) {
          if (kit.once(name, when)) kit.spawn({ kind: 'puff', life: 480, x: MOUTH.x + 6, y: MOUTH.y - 2, vx: 18, vy: -9, scale0: 0.4, scale1: 0.9 });
        }
        if (kit.once('fufu', 0.52)) kit.letter('ふー ふー', 30, -32, 10);
        if (kit.once('peta', 0.645)) kit.letter('ペタ', 32, -18, 10);
        if (kit.once('gusu', 0.76)) kit.letter('ぐすっ', -32, -30, -10);
        if (q > 0.4 && q < 0.95 && kit.every(560)) kit.tear();
        const jolt = bell(q, FOLD2, FOLD2 + 0.006, 0.35, 0.4);
        return jolt > 0.1 ? mouth(0.6 * jolt, 0) : q < 0.5 ? mouth(0.16 + 0.06 * Math.sin(e / 60), 0) : q < 0.62 ? mouth(0.26, 0) : mouth(0.14, 0);
      }
    }
    return hush();
  },
};
