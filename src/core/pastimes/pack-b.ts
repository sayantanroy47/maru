/**
 * Pastime pack B: origami, yoyo, cube, cat, icecream, karaoke, soccer.
 *
 * Each is a `PastimeDef` (see ../pastime-kit.ts): a short story that turns
 * out one of several ways. The versions part early, so every ending has a
 * middle of its own: the crane, the crumpled ball, the paper cut and the
 * frog are each folded differently long before they are finished.
 *
 * Timings are fractions of the pastime (`q`, 0..1). Beats are built from
 * `bell` and `smoothstep`, as in ../pastimes.ts.
 */
import type { PastimeName } from '../events';
import { asleep, blend, fierce, halfLid, happy, sad, squeeze, wide, type Targets } from '../expressions';
import { MOUTH, bell, type PastimeDef, type PastimeStage, type StageKit } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';

// ── shared ──────────────────────────────────────────────────────────────────

/** What its mouth does this frame. One object, reused: nothing is made per frame. */
const SAY: PastimeStage = { mouth: null, head: null };
const OPEN: [number, number] = [0, 0];

function mouth(open: number, grin = 0): PastimeStage {
  OPEN[0] = open;
  OPEN[1] = grin;
  SAY.mouth = OPEN;
  SAY.head = null;
  return SAY;
}

function hush(): PastimeStage {
  SAY.mouth = null;
  SAY.head = null;
  return SAY;
}

/** Turn its eyes toward a point near it, in body units, by `amount`. */
function eyesOn(p: Targets, x: number, y: number, amount: number): void {
  if (amount <= 0) return;
  p.gazeX = lerp(p.gazeX, clamp(x / 34, -1, 1), amount);
  p.gazeY = lerp(p.gazeY, clamp(y / 30, -1, 1), amount);
}

/**
 * Where a moving thing is this frame. Filled in by the `…At` functions below
 * and read straight away, so one object serves them all.
 */
const SPOT = { x: 0, y: 0, rot: 0, scale: 1, opacity: 1, sx: 1, air: false };

function place(x: number, y: number, rot = 0, scale = 1, opacity = 1, sx = 1, air = false): void {
  SPOT.x = x;
  SPOT.y = y;
  SPOT.rot = rot;
  SPOT.scale = scale;
  SPOT.opacity = opacity;
  SPOT.sx = sx;
  SPOT.air = air;
}

/** A hop from one point to another, `height` above the higher of the two. */
function hop(x0: number, y0: number, x1: number, y1: number, u: number, height: number): void {
  SPOT.x = lerp(x0, x1, u);
  SPOT.y = lerp(y0, y1, u) - 4 * height * u * (1 - u);
  SPOT.air = u > 0 && u < 1;
}

/** A point along a cubic curve. */
const cubic = (a: number, b: number, c: number, d: number, u: number): number => {
  const v = 1 - u;
  return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
};

/** A quick beat: up fast at `t`, gone by `t + len`. */
const blip = (q: number, t: number, len = 0.04): number => bell(q, t - 0.008, t, t + len * 0.4, t + len);

// ── origami ─────────────────────────────────────────────────────────────────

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

const origami: PastimeDef = {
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

const BLOWS: readonly (readonly [string, number])[] = [
  ['blow1', 0.52],
  ['blow2', 0.56],
  ['blow3', 0.6],
];

// ── yoyo ────────────────────────────────────────────────────────────────────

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

const yoyo: PastimeDef = {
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

// ── cube ────────────────────────────────────────────────────────────────────

/** How long it twists for, in each version. */
const TWIST_UNTIL: Record<string, number> = { solved: 0.66, oneoff: 0.66, apart: 0.62, peel: 0.46, fluke: 0 };

const cubeTwisting = (q: number, v: string): number => {
  const until = TWIST_UNTIL[v] ?? 0;
  return until > 0 ? bell(q, 0.14, 0.17, until - 0.02, until) : 0;
};

const cube: PastimeDef = {
  ms: 9_000,
  versions: [
    { name: 'solved', feelings: ['proud', 'joy', 'excited'], weight: 2 },
    { name: 'oneoff', feelings: ['angry', 'sulk', 'cry'] },
    { name: 'apart', feelings: ['shock', 'embarrassed', 'laugh'] },
    { name: 'peel', feelings: ['smug', 'mischief', 'proud'] },
    { name: 'fluke', feelings: ['awe', 'shock', 'smug'] },
  ],
  leans: { evening: 1.4, night: 1.2, stressed: 1.4, tired: 0.5 },

  pose(p, { q, e, v, k }) {
    const inspect = bell(q, 0.05, 0.08, 0.13, 0.16) * k;
    const twisting = cubeTwisting(q, v) * k;
    // Turning it over to see how bad it is.
    p.gazeY = lerp(p.gazeY, 0.8, Math.max(inspect, twisting));
    p.gazeX = lerp(p.gazeX, 0.4 * Math.sin(e / 300), inspect);
    p.slant += 6 * inspect;
    // Twisting: eyes narrowed, faster and faster.
    const fever = twisting * smoothstep(0.2, (TWIST_UNTIL[v] ?? 0.6) - 0.04, q);
    blend(p, fierce, 0.35 * twisting + 0.5 * fever);
    p.x += (0.5 + 1.2 * fever) * Math.sin(e / 33) * twisting;
    p.y += 1.2 * twisting;

    switch (v) {
      case 'solved':
      case 'oneoff': {
        const click = bell(q, 0.66, 0.665, 0.7, 0.72) * k;
        const lift = bell(q, 0.71, 0.74, v === 'solved' ? 0.96 : 0.74, v === 'solved' ? 1 : 0.76) * k;
        blend(p, wide, click);
        p.y -= 2 * click;
        blend(p, happy, lift);
        p.stretch += 0.08 * lift;
        p.y -= 4 * lift;
        p.blush = Math.max(p.blush, 0.6 * lift);
        if (v === 'oneoff') {
          const proud = bell(q, 0.7, 0.72, 0.74, 0.76) * k;
          blend(p, happy, proud);
          const notice = bell(q, 0.76, 0.78, 0.82, 0.83) * k;
          const twitch = bell(q, 0.8, 0.81, 0.83, 0.84) * k;
          const rage = smoothstep(0.83, 0.86, q) * k;
          blend(p, wide, notice);
          eyesOn(p, -4, 18, notice);
          p.y += 2 * notice;
          // One eye twitching.
          p.asym = lerp(p.asym, Math.sin(e / 22) > 0 ? 0.8 : -0.2, twitch);
          blend(p, fierce, rage);
          p.x += 2.6 * Math.sin(e / 24) * rage;
          p.stretch += 0.05 * Math.sin(e / 50) * rage;
          p.blush = Math.max(p.blush, rage);
          eyesOn(p, 0, 16, rage);
        }
        break;
      }
      case 'apart': {
        const strain = bell(q, 0.48, 0.52, 0.6, 0.62) * k;
        const pop = bell(q, 0.62, 0.625, 0.7, 0.76) * k;
        const bonk = blip(q, 0.71, 0.05) * k;
        const after = smoothstep(0.78, 0.84, q) * k;
        blend(p, fierce, strain);
        p.x += 1.8 * Math.sin(e / 26) * strain;
        p.stretch -= 0.06 * strain;
        p.blush = Math.max(p.blush, 0.7 * strain);
        blend(p, wide, pop);
        p.y -= 4 * pop;
        p.stretch += 0.08 * pop;
        blend(p, squeeze, bonk);
        p.y += 2 * bonk;
        blend(p, sad, 0.8 * after);
        eyesOn(p, 0, 26, after);
        p.pear += 0.25 * after;
        break;
      }
      case 'peel': {
        const glare = bell(q, 0.46, 0.48, 0.52, 0.54) * k;
        const sigh = bell(q, 0.53, 0.55, 0.56, 0.58) * k;
        const shifty = bell(q, 0.57, 0.59, 0.66, 0.68) * k;
        const peeling = bell(q, 0.66, 0.68, 0.8, 0.82) * k;
        const smug = smoothstep(0.82, 0.86, q) * k;
        blend(p, fierce, glare);
        blend(p, halfLid, sigh);
        p.pear += 0.2 * sigh;
        blend(p, halfLid, 0.8 * shifty);
        p.gazeX = lerp(p.gazeX, q < 0.625 ? -0.95 : 0.95, shifty);
        p.gazeY = lerp(p.gazeY, 0, shifty);
        p.x += 1.5 * shifty * (q < 0.625 ? -1 : 1);
        p.gazeY = lerp(p.gazeY, 0.8, peeling);
        p.slant -= 5 * peeling;
        p.lid = Math.max(p.lid, 0.3 * peeling);
        blend(p, halfLid, 0.85 * smug);
        p.rot -= 7 * smug;
        p.pear -= 0.2 * smug;
        eyesOn(p, 30, -10, smug);
        break;
      }
      case 'fluke': {
        const bored = bell(q, 0.16, 0.2, 0.4, 0.42) * k;
        const notice = bell(q, 0.4, 0.42, 0.43, 0.44) * k;
        const jump = bell(q, 0.44, 0.445, 0.48, 0.52) * k;
        const awe = smoothstep(0.5, 0.56, q) * k;
        blend(p, halfLid, 0.9 * bored);
        p.gazeX = lerp(p.gazeX, -0.7, bored * smoothstep(0.27, 0.3, q));
        p.gazeY = lerp(p.gazeY, -0.4, bored * smoothstep(0.27, 0.3, q));
        p.rot -= 4 * bored;
        eyesOn(p, 0, 20, notice);
        blend(p, wide, Math.max(jump, 0.7 * awe));
        p.y -= 6 * jump;
        p.stretch += 0.08 * jump;
        eyesOn(p, 0, -34, awe);
        p.x += 0.8 * Math.sin(e / 30) * awe;
        p.blush = Math.max(p.blush, 0.7 * awe);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, emotes } = kit;
    const twisting = cubeTwisting(q, v);
    const fever = twisting * smoothstep(0.2, (TWIST_UNTIL[v] ?? 0.6) - 0.04, q);
    const kind = cubeAt(q, e, v);
    if (kind) kit.put(kind, SPOT.x, SPOT.y, SPOT.rot, SPOT.scale, 1, SPOT.sx);
    switch (cubeHands) {
      case 'sides':
        kit.hand(-13.5, 20, 1.6 * Math.sin(e / 41) * twisting, 2 * Math.sin(e / 33) * twisting);
        kit.hand(13.5, 20, -1.6 * Math.sin(e / 37) * twisting, 2 * Math.cos(e / 29) * twisting);
        break;
      case 'up':
        kit.hand(SPOT.x - 12.5, SPOT.y + 2);
        kit.hand(SPOT.x + 12.5, SPOT.y + 2);
        break;
      case 'under':
        kit.hand(SPOT.x, SPOT.y + 12);
        break;
      case 'empty':
        kit.hand(-11, 20);
        kit.hand(11, 20);
        break;
      case 'none':
        break;
    }

    if (twisting > 0.3 && kit.every(lerp(320, 140, fever), 'dust')) {
      kit.spawn({ kind: 'dust', life: 300, x: 13 * kit.flip(), y: 10, vx: 10 * kit.flip(), vy: -10, scale0: 0.5, scale1: 1 });
    }
    if (twisting > 0 && (kit.once('kacha1', 0.18) || kit.once('kacha2', 0.36))) kit.letter('カチャカチャ', -38, -30, -10);

    switch (v) {
      case 'solved':
      case 'oneoff': {
        if (kit.once('click', 0.66)) {
          kit.letter('カチッ', 30, -30, 10);
          kit.spawn({ kind: 'glint', life: 460, x: 12, y: 6, scale0: 0.5, scale1: 1.3, spin: 160 });
        }
        if (kit.once('done', 0.73)) {
          kit.letter('できた!', 28, -36, 10);
          if (emotes.celebrate) {
            for (let i = 0; i < 4; i++) kit.spawn({ kind: i % 2 ? 'glint' : 'spark', life: 620, x: -24 + 16 * i, y: -56 - 6 * (i % 2), scale0: 0.6, scale1: 1.6, spin: 200 });
          }
        }
        if (v === 'solved') {
          if (q > 0.76 && emotes.celebrate && kit.every(380)) {
            kit.spawn({ kind: 'glint', life: 520, x: -16 + 32 * kit.random(), y: -58 + 18 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
          }
          if (kit.once('sweat', 0.55)) kit.sweat();
        } else {
          if (kit.once('n', 0.78)) kit.letter('ん?', -30, -32, -10);
          if (kit.once('wrong', 0.8)) kit.spawn({ kind: 'question', life: 900, x: -14, y: 2, vy: -4, scale0: 0.3, scale1: 0.4 });
          if (kit.once('muki', 0.84)) kit.letter('ムキーッ!', 28, -36, 12);
          if (emotes.manga && q > 0.84 && kit.every(420)) {
            kit.spawn({ kind: 'anger', life: 700, x: kit.flip() * 20, y: -24, scale0: 0.7, scale1: 1.1 });
          }
          if (q > 0.83) return mouth(0.55 + 0.15 * Math.sin(e / 40), 0);
          if (q > 0.76) return mouth(0.2, 0);
        }
        const click = bell(q, 0.66, 0.665, 0.7, 0.72);
        return click > 0.1 ? mouth(0.4, 0) : q > 0.72 ? mouth(0.55, 1) : mouth(0.14 + 0.06 * twisting, 0);
      }
      case 'apart': {
        if (kit.once('bara', 0.62)) {
          kit.spawn({ kind: 'burst', life: 260, x: 0, y: 14, scale0: 0.6, scale1: 1.2 });
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2;
            kit.spawn({
              kind: CUBE_BITS[i % 3] ?? 'cubeBitA',
              life: 900,
              x: 6 * Math.cos(a),
              y: 14 + 6 * Math.sin(a),
              vx: 46 * Math.cos(a),
              vy: -40 + 30 * Math.sin(a),
              gravity: 150,
              spin: (i % 2 ? 1 : -1) * 400,
              scale0: 1,
              scale1: 0.9,
            });
          }
          kit.letter('バラバラッ', 30, -34, 10);
        }
        if (kit.once('rain', 0.7)) {
          // The ones that went straight up come down on its head.
          for (let i = 0; i < 2; i++) {
            kit.spawn({ kind: CUBE_BITS[i] ?? 'cubeBitA', life: 700, x: -6 + 12 * i, y: -32, vx: (i ? 1 : -1) * 18, vy: -30, gravity: 160, spin: 300, scale0: 1, scale1: 0.9 });
          }
          kit.letter('コツッ', -32, -36, -10);
        }
        if (kit.once('sweat', 0.8)) kit.sweat();
        const pop = bell(q, 0.62, 0.625, 0.7, 0.76);
        return pop > 0.1 ? mouth(0.7 * pop, 0) : q > 0.8 ? mouth(0.14, 0) : mouth(0.14 + 0.1 * twisting, 0);
      }
      case 'peel': {
        if (q > 0.66 && q < 0.8 && kit.every(130)) {
          kit.spawn({ kind: STICKERS[Math.floor(kit.random() * 3)] ?? 'cubeStickerA', life: 600, x: 4 * kit.flip(), y: 10, vx: 26 * kit.flip(), vy: -26 - 10 * kit.random(), gravity: 120, spin: 300, scale0: 1, scale1: 0.8 });
        }
        if (kit.once('hmm', 0.5) && emotes.manga) kit.spawn({ kind: 'anger', life: 900, x: -20, y: -24, scale0: 0.7, scale1: 1 });
        if (kit.once('haa', 0.55)) {
          kit.spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
          kit.letter('はぁ…', 28, -30, 8);
        }
        if (kit.once('kyoro', 0.58)) kit.letter('キョロ キョロ', -38, -32, -10);
        if (kit.once('peri', 0.67)) kit.letter('ペリペリ', 30, -30, 10);
        if (kit.once('peta', 0.78)) kit.letter('ペタペタ', -34, -30, -10);
        if (kit.once('funfun', 0.86)) {
          kit.letter('ふふん', -32, -32, -10);
          kit.spawn({ kind: 'glint', life: 560, x: 30, y: -14, scale0: 0.6, scale1: 1.6, spin: 160 });
        }
        return q > 0.86 ? mouth(0.2, 1) : q > 0.54 && q < 0.58 ? mouth(0.3, 0) : mouth(0.14, 0);
      }
      case 'fluke': {
        if (emotes.celebrate && q > 0.52 && kit.every(300)) {
          kit.spawn({ kind: 'glint', life: 520, x: -18 + 36 * kit.random(), y: -56 + 18 * kit.random(), scale0: 0.4, scale1: 1.3, spin: 160 });
        }
        if (kit.once('click', 0.255)) kit.letter('カチッ', 30, -30, 10);
        if (kit.once('fuwa', 0.3)) {
          kit.spawn({ kind: 'puff', life: 800, x: MOUTH.x - 4, y: MOUTH.y, vx: -8, vy: -6, scale0: 0.6, scale1: 1.3 });
          kit.letter('ふぁ〜', -32, -30, -10);
        }
        if (kit.once('eh', 0.44)) {
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
          kit.letter('えっ!?', 28, -36, 10);
        }
        if (kit.once('masaka', 0.6)) kit.letter('まさか…', -36, -34, -10);
        const jump = bell(q, 0.44, 0.445, 0.48, 0.52);
        return jump > 0.1 ? mouth(0.7 * jump, 0) : q > 0.29 && q < 0.33 ? mouth(0.7, 0) : q > 0.52 ? mouth(0.35, 0.2) : hush();
      }
    }
    return hush();
  },
};

/** Drawn big, the way a chibi character holds things. */
const CUBE_SIZE = 1.15;

/** How it holds the cube this frame: set by `cubeAt`. */
let cubeHands: 'sides' | 'up' | 'under' | 'empty' | 'none' = 'sides';

/** Which drawing of the cube, and where (in SPOT). Null once it has come apart. */
function cubeAt(q: number, e: number, v: string): SpriteKind | null {
  const twisting = cubeTwisting(q, v);
  const fever = twisting * smoothstep(0.2, (TWIST_UNTIL[v] ?? 0.6) - 0.04, q);
  // Two scrambles, flicked between ever faster while it twists.
  const period = lerp(150, 60, fever);
  const inspect = bell(q, 0.05, 0.08, 0.13, 0.16);
  let kind: SpriteKind = twisting > 0.3 && Math.floor(e / period) % 2 === 1 ? 'cubeTwisted' : 'cubeMixed';
  place(0, 18, 4 * Math.sin(e / 700) + 26 * Math.sin((q - 0.05) * 40) * inspect + 9 * Math.sin(e / 70) * twisting, CUBE_SIZE, 1, 1 - 0.18 * Math.abs(Math.sin(e / 55)) * twisting);
  cubeHands = 'sides';
  switch (v) {
    case 'solved':
    case 'oneoff': {
      if (q < 0.66) break;
      kind = v === 'solved' ? 'cubeSolved' : 'cubeAlmost';
      const lift = bell(q, 0.71, 0.74, v === 'solved' ? 0.96 : 0.74, v === 'solved' ? 1 : 0.77);
      place(0, lerp(18, -44, lift), 0, CUBE_SIZE);
      if (v === 'oneoff' && q > 0.83) {
        // Shaken, hard.
        SPOT.x = 3.5 * Math.sin(e / 23);
        SPOT.rot = 18 * Math.sin(e / 31);
      }
      if (lift > 0.5) cubeHands = 'up';
      break;
    }
    case 'apart': {
      if (q > 0.48 && q < 0.62) {
        SPOT.scale = CUBE_SIZE * (1 + 0.07 * Math.sin(e / 28));
        SPOT.sx = 1 + 0.08 * Math.sin(e / 21);
      }
      if (q >= 0.62) {
        // Its hands stay where the cube was, for a moment.
        cubeHands = q < 0.8 ? 'empty' : 'none';
        return null;
      }
      break;
    }
    case 'peel': {
      // Picking at the corners.
      if (q > 0.64 && q < 0.82) SPOT.rot = 6 * Math.sin(e / 90);
      if (q >= 0.8) kind = 'cubeCheat';
      if (q >= 0.82) {
        const show = smoothstep(0.82, 0.86, q);
        place(lerp(0, 27, show), lerp(18, 4, show), lerp(0, -8, show), lerp(CUBE_SIZE, 1, show));
        if (show > 0.5) cubeHands = 'under';
      }
      break;
    }
    case 'fluke': {
      const flick = blip(q, 0.25, 0.03);
      if (q >= 0.26) kind = 'cubeSolved';
      SPOT.rot += 30 * flick;
      SPOT.sx = 1 - 0.5 * flick;
      if (q > 0.46) {
        // Held up, trembling, in disbelief.
        const lift = smoothstep(0.46, 0.54, q);
        place(0.8 * Math.sin(e / 28) * lift, lerp(18, -44, lift), 2 * Math.sin(e / 40) * lift, CUBE_SIZE);
        if (lift > 0.5) cubeHands = 'up';
      }
      break;
    }
  }
  return kind;
}
const CUBE_BITS: readonly SpriteKind[] = ['cubeBitA', 'cubeBitB', 'cubeBitC'];
const STICKERS: readonly SpriteKind[] = ['cubeStickerA', 'cubeStickerB', 'cubeStickerC'];

// ── cat ─────────────────────────────────────────────────────────────────────

/** Where the cat sits down beside it, its feet on the ledge. */
const CAT_SEAT = { x: 36, y: 25.5 };
const CAT_SCALE = 0.9;
/** On top of its head. */
const CAT_PERCH = { x: 1, y: -24.6 };

/** Which drawing of the cat this frame: set by `catAt`, with the rest in SPOT. */
let catKind: SpriteKind = 'catSit';

/** Leaving to the right, tail up, without looking back. */
function catLeaves(q: number, e: number, from: number, to: number): void {
  const u = smoothstep(from, to, q);
  catKind = Math.floor(e / 170) % 2 === 0 ? 'catWalk' : 'catStep';
  place(lerp(CAT_SEAT.x, 86, u), CAT_SEAT.y - 0.6 * Math.abs(Math.sin(e / 54)), 0, CAT_SCALE, 1 - smoothstep(to - 0.06, to, q), -1);
}

function catAt(q: number, e: number, v: string): void {
  const walking: SpriteKind = Math.floor(e / 170) % 2 === 0 ? 'catWalk' : 'catStep';
  if (q < 0.2) {
    // In along the ledge, from the right.
    const u = smoothstep(0.01, 0.2, q);
    catKind = u < 0.96 ? walking : 'catSit';
    place(lerp(80, CAT_SEAT.x, u), CAT_SEAT.y - 0.6 * Math.abs(Math.sin(e / 54)) * (1 - u), 0, CAT_SCALE, smoothstep(0, 0.03, q));
    return;
  }
  catKind = 'catSit';
  place(CAT_SEAT.x, CAT_SEAT.y, 0, CAT_SCALE);
  switch (v) {
    case 'purr':
      if (q >= 0.34 && q < 0.7) {
        // Leaning into its hand.
        catKind = 'catPurr';
        SPOT.rot = -9 + 3 * Math.sin(e / 300);
        SPOT.x -= 1;
      } else if (q >= 0.7 && q < 0.78) {
        catKind = walking;
        SPOT.x = lerp(CAT_SEAT.x, 25, smoothstep(0.7, 0.78, q));
      } else if (q >= 0.78) {
        // Curled up against it, breathing.
        catKind = 'catCurl';
        place(25, CAT_SEAT.y, 0, CAT_SCALE * (1 + 0.03 * Math.sin(e / 420)));
      }
      return;
    case 'scratch':
      if (q >= 0.36 && q < 0.47) {
        catKind = 'catHiss';
        SPOT.x += 0.4 * Math.sin(e / 30);
      } else if (q >= 0.47 && q < 0.53) {
        catKind = 'catSwipe';
        SPOT.x -= 3;
      } else if (q >= 0.53 && q < 0.64) {
        catKind = 'catHiss';
      } else if (q >= 0.64) {
        catLeaves(q, e, 0.64, 0.9);
      }
      return;
    case 'snub':
      if (q >= 0.36 && q < 0.6) {
        catKind = 'catSnub';
        // The tail does all the talking.
        SPOT.rot = 2.5 * Math.sin(e / 260);
      } else if (q >= 0.6) {
        catLeaves(q, e, 0.6, 0.86);
      }
      return;
    case 'nap':
      if (q >= 0.28 && q < 0.34) {
        // Crouched, bottom wiggling, eyes on the top of its head.
        SPOT.scale = CAT_SCALE * 0.94;
        SPOT.sx = 1.1;
        SPOT.x += 0.7 * Math.sin(e / 35);
      } else if (q >= 0.34 && q < 0.42) {
        const u = smoothstep(0.34, 0.42, q);
        catKind = 'catLeap';
        place(0, 0, lerp(-28, 22, u), CAT_SCALE);
        hop(CAT_SEAT.x, CAT_SEAT.y, CAT_PERCH.x, CAT_PERCH.y, u, 16);
      } else if (q >= 0.42 && q < 0.5) {
        // Riding down with its head as it squashes under the landing.
        place(CAT_PERCH.x, CAT_PERCH.y + 4 * bell(q, 0.424, 0.434, 0.455, 0.51), 0, CAT_SCALE * 0.85);
      } else if (q >= 0.5 && q < 0.58) {
        // Round and round, treading a bed.
        catKind = walking;
        place(CAT_PERCH.x, CAT_PERCH.y, 0, CAT_SCALE * 0.8, 1, Math.floor(e / 260) % 2 === 0 ? 1 : -1);
      } else if (q >= 0.58) {
        catKind = 'catCurl';
        place(CAT_PERCH.x, CAT_PERCH.y, 0, CAT_SCALE * 0.85 * (1 + 0.03 * Math.sin(e / 520)));
      }
      return;
  }
}

const cat: PastimeDef = {
  ms: 10_000,
  versions: [
    { name: 'purr', feelings: ['love', 'joy', 'grateful'], weight: 2 },
    { name: 'scratch', feelings: ['cry', 'shock', 'sulk'] },
    { name: 'snub', feelings: ['sad', 'sulk', 'confused'] },
    { name: 'nap', feelings: ['love', 'nervous', 'sleepy'] },
  ],
  leans: { morning: 1.3, evening: 1.5, glum: 2.2, tired: 1.4 },
  // A cat dropping by is a good way to say hello.
  greets: ['morning', 'evening'],

  pose(p, { q, e, v, k }) {
    catAt(q, e, v);
    const watch = bell(q, 0.03, 0.06, 0.97, 1) * k;
    eyesOn(p, SPOT.x, SPOT.y - 12 * SPOT.scale, watch);
    const notice = bell(q, 0.04, 0.07, 0.11, 0.14) * k;
    const smitten = bell(q, 0.12, 0.17, 0.27, 0.31) * k;
    const reach = bell(q, 0.26, 0.3, 0.34, 0.36) * k;
    blend(p, wide, notice);
    p.y -= 2.5 * notice;
    blend(p, happy, 0.8 * smitten);
    p.blush = Math.max(p.blush, 0.8 * smitten);
    p.rot += 6 * smitten + 7 * reach;
    p.slant += 6 * reach;
    p.x += 2 * reach;

    switch (v) {
      case 'purr': {
        const petting = bell(q, 0.34, 0.38, 0.7, 0.74) * k;
        const cosy = smoothstep(0.78, 0.84, q) * k;
        blend(p, happy, Math.max(petting, cosy));
        p.blush = Math.max(p.blush, Math.max(petting, cosy));
        p.pear += 0.22 * petting + 0.1 * cosy;
        p.rot += (7 + 4 * Math.sin(e / 300)) * petting;
        p.x += 2 * petting;
        p.y += 1.5 * petting;
        break;
      }
      case 'scratch': {
        const wary = bell(q, 0.36, 0.38, 0.46, 0.47) * k;
        const jolt = bell(q, 0.47, 0.474, 0.5, 0.55) * k;
        const hurt = smoothstep(0.52, 0.58, q) * k;
        blend(p, wide, 0.7 * wary);
        p.slant += 10 * wary;
        p.x -= 1.5 * wary;
        blend(p, wide, jolt);
        p.y -= 5 * jolt;
        p.x -= 4 * jolt;
        p.stretch += 0.08 * jolt;
        blend(p, sad, hurt);
        p.pear += 0.25 * hurt;
        p.y -= 1.6 * Math.max(0, Math.sin(e / 230)) * hurt;
        eyesOn(p, 24, 8, hurt * (1 - smoothstep(0.64, 0.7, q)));
        break;
      }
      case 'snub': {
        const snubbed = bell(q, 0.36, 0.37, 0.43, 0.45) * k;
        const coax = bell(q, 0.44, 0.47, 0.57, 0.6) * k;
        const lonely = smoothstep(0.6, 0.78, q) * k;
        blend(p, wide, 0.6 * snubbed);
        p.slant += 6 * snubbed;
        blend(p, happy, 0.6 * coax);
        p.rot += 8 * coax;
        p.x += 2 * coax;
        p.blush = Math.max(p.blush, 0.5 * coax);
        blend(p, sad, 0.9 * lonely);
        p.pear += 0.3 * lonely;
        p.lid = Math.max(p.lid, 0.2 * smoothstep(0.84, 0.9, q) * k);
        break;
      }
      case 'nap': {
        const uhoh = bell(q, 0.28, 0.3, 0.33, 0.34) * k;
        const leap = bell(q, 0.34, 0.36, 0.41, 0.42) * k;
        const land = bell(q, 0.42, 0.424, 0.45, 0.5) * k;
        const frozen = smoothstep(0.42, 0.46, q) * k;
        const melt = smoothstep(0.66, 0.74, q) * k;
        blend(p, wide, Math.max(0.6 * uhoh, leap));
        p.slant += 6 * uhoh;
        p.stretch -= 0.07 * land;
        p.y += 2.5 * land;
        // Not daring to move a muscle.
        p.rot *= 1 - frozen;
        p.x *= 1 - frozen;
        p.gazeY = lerp(p.gazeY, -1, frozen);
        p.gazeX = lerp(p.gazeX, 0, frozen);
        blend(p, wide, 0.4 * frozen * (1 - melt));
        p.slant += 5 * frozen * (1 - melt);
        blend(p, happy, melt);
        p.blush = Math.max(p.blush, melt);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, emotes } = kit;
    catAt(q, e, v);
    kit.put(catKind, SPOT.x, SPOT.y, SPOT.rot, SPOT.scale, SPOT.opacity, SPOT.sx);

    // A careful hand, held out to it.
    const reaching = smoothstep(0.26, 0.34, q);
    if (q > 0.26 && q < 0.34) kit.hand(lerp(22, 33, reaching), lerp(9, 3, reaching));
    if (kit.once('neko', 0.11)) kit.letter('ねこ…!', -34, -30, -10);
    if (kit.once('nya', 0.21)) kit.letter('にゃ', 44, -8, 10);
    if (kit.once('aww', 0.17) && emotes.love) kit.spawn({ kind: 'heart', life: 1_200, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.6, scale1: 1.1 });
    const watching = bell(q, 0.12, 0.17, 0.27, 0.31);

    switch (v) {
      case 'purr': {
        if (q >= 0.34 && q < 0.7) kit.hand(35, 4, 2.6 * Math.sin(e / 110), Math.sin(e / 90));
        // A hand resting on it, stroking slowly.
        if (q > 0.82 && q < 0.96) kit.hand(24, 17, 2 * Math.sin(e / 400), 0);
        if (kit.once('goro1', 0.4) || kit.once('goro2', 0.58)) kit.letter('ゴロゴロ', 30, -16, 8);
        if (emotes.love && q > 0.38 && q < 0.7 && kit.every(700)) {
          kit.spawn({ kind: 'heart', life: 1_300, x: 20 * kit.flip(), y: -22, vx: 4 * kit.flip(), vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.3 });
        }
        if (emotes.sleep && q > 0.8 && kit.every(1_100)) {
          kit.spawn({ kind: 'z', life: 1_200, x: 30, y: 12, vx: 5, vy: -10, wobble: 2, wobbleRate: 3, scale0: 0.5, scale1: 1 });
        }
        if (kit.once('suya', 0.84)) kit.letter('すぴー', 40, 0, 8);
        return q > 0.34 && q < 0.72 ? mouth(0.35, 1) : q > 0.78 ? mouth(0.25, 1) : watching > 0.3 ? mouth(0.3, 1) : mouth(0.14, 0);
      }
      case 'scratch': {
        if (q >= 0.34 && q < 0.42) kit.hand(31, 0, 0, 0.7 * Math.sin(e / 40));
        else if (q >= 0.42 && q < 0.47) kit.hand(lerp(31, 34, smoothstep(0.42, 0.47, q)), 3);
        else if (q >= 0.47 && q < 0.55) kit.hand(22, -8, 1.8 * Math.sin(e / 24), 0);
        else if (q >= 0.55 && q < 0.95) kit.hand(28, 17, 1.2 * Math.sin(e / 70), 0);
        if (q > 0.48) kit.put('catScratch', 24, 12, 0, 0.9 * smoothstep(0.48, 0.5, q), 1 - smoothstep(0.92, 1, q));
        if (kit.once('shaa', 0.36)) {
          kit.letter('シャーッ!', 40, -26, 10);
          kit.sweat();
        }
        if (kit.once('bari', 0.47)) {
          kit.spawn({ kind: 'burst', life: 200, x: 28, y: 2, scale0: 0.25, scale1: 0.5 });
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
          kit.letter('バリッ', -32, -32, -10);
        }
        if (kit.once('uu', 0.6)) kit.letter('うぅ…', -32, -30, -10);
        if (q > 0.52 && q < 0.95 && kit.every(450)) kit.tear();
        const jolt = bell(q, 0.47, 0.474, 0.5, 0.55);
        return jolt > 0.1 ? mouth(0.7 * jolt, 0) : q > 0.52 ? mouth(0.2 + 0.06 * Math.sin(e / 60), 0) : q > 0.36 ? mouth(0.25, 0) : watching > 0.3 ? mouth(0.3, 1) : mouth(0.14, 0);
      }
      case 'snub': {
        if (q >= 0.34 && q < 0.44) kit.hand(33, -2);
        else if (q >= 0.44 && q < 0.6) kit.hand(25, 4, 3 * Math.sin(e / 110), 0);
        else if (q >= 0.6 && q < 0.86) kit.hand(lerp(30, 27, smoothstep(0.6, 0.8, q)), lerp(8, 15, smoothstep(0.6, 0.8, q)));
        if (kit.once('pui', 0.36)) kit.letter('ぷいっ', 44, -12, 10);
        if (kit.once('oide', 0.45)) kit.letter('おいで〜', -36, -30, -10);
        if (kit.once('suta', 0.62)) kit.letter('スタスタ', 40, 6, 8);
        if (kit.once('hyuu', 0.86)) {
          kit.letter('ひゅ〜', -34, -30, -10);
          if (emotes.manga) kit.spawn({ kind: 'gloom', life: 1_400, x: 0, y: -30, scale0: 1.1, scale1: 1.2 });
        }
        return q > 0.44 && q < 0.6 ? mouth(0.3, 0.6) : q > 0.36 && q < 0.44 ? mouth(0.3, 0) : q > 0.6 ? mouth(0.12, 0) : watching > 0.3 ? mouth(0.3, 1) : mouth(0.14, 0);
      }
      case 'nap': {
        if (q > 0.42 && q < 0.56) {
          // Hovering by its head, not daring to touch.
          kit.hand(-22, -14, 0, 0.6 * Math.sin(e / 50));
          kit.hand(22, -14, 0, 0.6 * Math.cos(e / 50));
        } else if (q >= 0.56 && q < 0.96) {
          kit.hand(-28, 7);
          kit.hand(28, 7);
        }
        if (kit.once('pyon', 0.34)) kit.letter('ぴょん', 40, -20, 10);
        if (kit.once('pofu', 0.42)) {
          kit.spawn({ kind: 'dust', life: 380, x: 0, y: -26, vx: -10, vy: -6, scale0: 0.5, scale1: 1.1 });
          kit.letter('ぽふっ', -32, -36, -10);
        }
        if (kit.once('sweat', 0.5)) kit.sweat();
        if (kit.once('suya', 0.62)) kit.letter('すやぁ…', 28, -44, 8);
        if (emotes.sleep && q > 0.62 && kit.every(900)) {
          kit.spawn({ kind: 'z', life: 1_200, x: 10, y: -40, vx: 6, vy: -10, wobble: 2, wobbleRate: 3, scale0: 0.5, scale1: 1 });
        }
        if (emotes.love && kit.once('heart', 0.76)) kit.spawn({ kind: 'heart', life: 1_300, x: -22, y: -20, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
        const land = bell(q, 0.42, 0.424, 0.45, 0.5);
        return land > 0.1 ? mouth(0.5 * land, 0) : q > 0.66 ? mouth(0.22, 1) : q > 0.44 ? mouth(0.1, 0) : watching > 0.3 ? mouth(0.3, 1) : mouth(0.14, 0);
      }
    }
    return hush();
  },
};

// ── icecream ────────────────────────────────────────────────────────────────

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

const icecream: PastimeDef = {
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

// ── karaoke ─────────────────────────────────────────────────────────────────

/** The microphone, held up to its mouth. */
const MIC = { x: 16, y: 23, rot: -35 };

/** Where the microphone is, in SPOT. */
function micAt(q: number, e: number, v: string): void {
  const slow = v === 'ballad';
  const beat = Math.sin((e / (slow ? 1_300 : 600)) * Math.PI);
  place(MIC.x + 1.2 * beat, MIC.y, MIC.rot + 5 * beat);
  switch (v) {
    case 'highnote': {
      const done = smoothstep(0.82, 0.88, q);
      SPOT.x = lerp(SPOT.x, 25, done);
      SPOT.y = lerp(SPOT.y, 15, done);
      SPOT.rot = lerp(SPOT.rot, -8, done);
      return;
    }
    case 'crack': {
      const lowered = smoothstep(0.62, 0.7, q);
      SPOT.x = lerp(SPOT.x, 24, lowered);
      SPOT.y = lerp(SPOT.y, 21, lowered);
      SPOT.rot = lerp(SPOT.rot, -5, lowered);
      return;
    }
    case 'squeal': {
      // Held out at arm's length, screeching.
      const away = bell(q, 0.4, 0.43, 0.7, 0.74);
      SPOT.x = lerp(SPOT.x, 34 + 1.4 * Math.sin(e / 25), away);
      SPOT.y = lerp(SPOT.y, 6, away);
      SPOT.rot = lerp(SPOT.rot, 18, away);
      const glare = smoothstep(0.8, 0.84, q);
      SPOT.x = lerp(SPOT.x, 22, glare);
      SPOT.y = lerp(SPOT.y, 4, glare);
      SPOT.rot = lerp(SPOT.rot, -10 + 14 * Math.sin(e / 70), glare);
      return;
    }
    case 'blank': {
      const lowered = smoothstep(0.84, 0.9, q);
      SPOT.x = lerp(SPOT.x, 24, lowered);
      SPOT.y = lerp(SPOT.y, 19, lowered);
      SPOT.rot = lerp(SPOT.rot, -10, lowered);
      return;
    }
  }
}

/** Where the head of the microphone is, for one placed in SPOT. */
const grilleX = (): number => SPOT.x + 12.2 * Math.sin((SPOT.rot * Math.PI) / 180);
const grilleY = (): number => SPOT.y - 12.2 * Math.cos((SPOT.rot * Math.PI) / 180);

/** Notes drifting up off its song, every `rate` milliseconds. */
function sing(kit: StageKit, rate: number, rise: number, life: number): void {
  if (kit.emotes.music && kit.every(rate, 'notes')) {
    kit.spawn({ kind: 'note', life, x: 14 + 10 * kit.random(), y: -16, vx: 6 * kit.flip(), vy: -rise, wobble: 3, wobbleRate: 4, scale0: 1.1, scale1: 1.7, rot0: 12 * kit.flip() });
  }
}

/** The big build-up: a breath in, then the note. Shared by the versions that try it. */
const breath = (q: number): number => bell(q, 0.38, 0.44, 0.49, 0.5);

const karaoke: PastimeDef = {
  ms: 9_000,
  versions: [
    { name: 'highnote', feelings: ['proud', 'joy', 'excited'], weight: 2 },
    { name: 'crack', feelings: ['embarrassed', 'shy', 'laugh'] },
    { name: 'ballad', feelings: ['cry', 'love', 'grateful'] },
    { name: 'squeal', feelings: ['shock', 'angry', 'embarrassed'] },
    { name: 'blank', feelings: ['nervous', 'embarrassed', 'panic'] },
  ],
  leans: { evening: 2.4, night: 1.2, morning: 0.4, happy: 2, glum: 1.2 },
  // A song to say hello with, of an evening.
  greets: ['evening'],

  pose(p, { q, e, v, k }) {
    const slow = v === 'ballad';
    const beat = Math.sin((e / (slow ? 1_300 : 600)) * Math.PI);
    const singing = bell(q, 0.04, 0.08, 0.94, 0.98) * k;
    p.rot += (slow ? 5 : 7) * beat * singing;
    p.x += 1.4 * beat * singing;
    p.y -= (slow ? 0.6 : 1.8) * Math.abs(beat) * singing;

    switch (v) {
      case 'highnote':
      case 'crack': {
        const verse = bell(q, 0.06, 0.1, 0.36, 0.4) * k;
        const inhale = breath(q) * k;
        blend(p, happy, 0.9 * verse);
        p.blush = Math.max(p.blush, 0.4 * verse);
        blend(p, squeeze, 0.6 * inhale);
        p.y += 3 * inhale;
        p.stretch -= 0.08 * inhale;
        p.pear -= 0.2 * inhale;
        if (v === 'highnote') {
          const belt = bell(q, 0.5, 0.52, 0.8, 0.84) * k;
          const cool = smoothstep(0.84, 0.88, q) * k;
          blend(p, squeeze, belt);
          p.stretch += 0.14 * belt;
          p.y -= 6 * belt;
          p.x += 1 * Math.sin(e / 28) * belt;
          p.rot *= 1 - 0.7 * belt;
          p.blush = Math.max(p.blush, 0.6 * belt);
          blend(p, halfLid, 0.85 * cool);
          p.rot -= 6 * cool;
          p.pear -= 0.2 * cool;
        } else {
          const belt = bell(q, 0.5, 0.52, 0.55, 0.555) * k;
          const crack = bell(q, 0.555, 0.56, 0.6, 0.62) * k;
          const mortified = smoothstep(0.64, 0.7, q) * k;
          blend(p, squeeze, belt);
          p.stretch += 0.1 * belt;
          p.y -= 4 * belt;
          blend(p, wide, crack);
          p.y -= 4 * crack;
          p.stretch += 0.06 * crack;
          p.rot *= 1 - crack;
          blend(p, happy, 0.7 * mortified);
          p.blush = Math.max(p.blush, mortified);
          p.gazeX = lerp(p.gazeX, -0.8, mortified);
          p.gazeY = lerp(p.gazeY, 0.6, mortified);
          p.stretch -= 0.06 * mortified;
          p.y += 2 * mortified;
          p.rot -= 8 * mortified;
        }
        break;
      }
      case 'ballad': {
        const lost = bell(q, 0.06, 0.12, 0.94, 0.98) * k;
        const moved = smoothstep(0.3, 0.45, q) * k;
        const sobbing = bell(q, 0.55, 0.6, 0.86, 0.9) * k;
        blend(p, asleep, lost * (1 - moved));
        blend(p, sad, moved);
        p.lid = Math.max(p.lid, 0.35 * moved);
        p.blush = Math.max(p.blush, 0.5 * lost);
        p.y -= 2 * Math.max(0, Math.sin(e / 160)) * sobbing;
        p.pear += 0.2 * sobbing;
        break;
      }
      case 'squeal': {
        const tap = bell(q, 0.06, 0.08, 0.17, 0.19) * k;
        const verse = bell(q, 0.22, 0.26, 0.38, 0.4) * k;
        const screech = bell(q, 0.4, 0.41, 0.7, 0.73) * k;
        const dazed = bell(q, 0.72, 0.74, 0.8, 0.82) * k;
        const glare = smoothstep(0.8, 0.84, q) * k;
        eyesOn(p, 10, 14, tap);
        p.rot *= 1 - tap;
        blend(p, happy, 0.9 * verse);
        blend(p, squeeze, screech);
        p.stretch -= 0.07 * screech;
        p.x += 1.8 * Math.sin(e / 20) * screech;
        p.rot -= 9 * screech;
        p.slant += 10 * screech;
        blend(p, halfLid, 0.7 * dazed);
        p.rot += 6 * Math.sin(e / 160) * dazed;
        blend(p, fierce, glare);
        eyesOn(p, 22, -10, glare);
        break;
      }
      case 'blank': {
        const ready = bell(q, 0.06, 0.1, 0.26, 0.28) * k;
        const frozen = bell(q, 0.28, 0.29, 0.36, 0.38) * k;
        const darting = bell(q, 0.36, 0.38, 0.6, 0.62) * k;
        const humming = bell(q, 0.62, 0.64, 0.84, 0.86) * k;
        const sheepish = smoothstep(0.86, 0.9, q) * k;
        blend(p, happy, 0.5 * ready);
        p.y += 1.2 * Math.abs(Math.sin(e / 300)) * ready;
        blend(p, wide, Math.max(frozen, 0.8 * darting));
        p.rot *= 1 - frozen;
        p.x *= 1 - frozen;
        p.gazeX = lerp(p.gazeX, Math.sin(((q - 0.36) / 0.06) * Math.PI) > 0 ? 0.95 : -0.95, darting);
        p.gazeY = lerp(p.gazeY, -0.2, darting);
        p.slant += 10 * darting;
        blend(p, happy, 0.85 * humming);
        p.blush = Math.max(p.blush, Math.max(0.8 * humming, sheepish));
        // Off the beat.
        p.rot += 6 * Math.sin(e / 230) * humming;
        blend(p, happy, 0.7 * sheepish);
        p.rot += 6 * sheepish;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, emotes } = kit;
    micAt(q, e, v);
    kit.put('karaokeMic', SPOT.x, SPOT.y, SPOT.rot, 1);
    kit.hand(SPOT.x + 0.5, SPOT.y + 1);
    const gx = grilleX();
    const gy = grilleY();

    switch (v) {
      case 'highnote':
      case 'crack': {
        if (q > 0.08 && q < 0.38) sing(kit, 520, 13, 1_300);
        if (kit.once('la', 0.12)) kit.letter('ラ〜♪', -32, -30, -10);
        if (kit.once('suu', 0.4)) kit.letter('すぅ…', -32, -30, -10);
        // A fist clenched at its side for the big one.
        if (q > 0.38 && q < 0.5) kit.hand(-27, 8, 0.5 * Math.sin(e / 30), 0);
        if (v === 'highnote') {
          const belting = q > 0.5 && q < 0.82;
          if (belting) {
            // The free arm flung up.
            kit.hand(-28, -24, 1.2 * Math.sin(e / 50), 0);
            sing(kit, 150, 22, 1_100);
            if (emotes.celebrate && kit.every(240)) kit.spawn({ kind: 'glint', life: 480, x: -30 + 60 * kit.random(), y: -46 + 20 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
          }
          if (kit.once('aa1', 0.52) || kit.once('aa2', 0.68)) kit.letter('ア〜〜〜♪', 26, -40, 10);
          if (kit.once('fu', 0.88)) {
            kit.letter('ふっ…', -30, -30, -10);
            kit.spawn({ kind: 'glint', life: 560, x: gx + 4, y: gy - 6, scale0: 0.6, scale1: 1.6, spin: 160 });
          }
          return belting ? mouth(1, 0.3) : breath(q) > 0.3 ? mouth(0.05, 0) : q > 0.84 ? mouth(0.2, 1) : mouth(0.25 + 0.25 * Math.abs(Math.sin(e / 150)), 0.4);
        }
        if (kit.once('aa', 0.505)) kit.letter('ア〜…', 26, -40, 10);
        if (kit.once('crack', 0.555)) {
          kit.letter('ピェッ', -34, -38, -14);
          kit.spawn({ kind: 'burst', life: 200, x: MOUTH.x, y: MOUTH.y - 4, scale0: 0.3, scale1: 0.7 });
          // The notes come out broken, and drop.
          if (emotes.music) {
            for (let i = 0; i < 3; i++) kit.spawn({ kind: 'note', life: 700, x: 8 + 6 * i, y: -10, vx: -6 + 6 * i, vy: -10, gravity: 120, spin: 200 * (i - 1), rot0: 160, scale0: 1.2, scale1: 1 });
          }
        }
        if (kit.once('dots', 0.62)) kit.letter('…', 28, -30, 0);
        if (kit.once('sweat', 0.7)) kit.sweat();
        // Scratching the back of its head.
        if (q > 0.66 && q < 0.96) kit.hand(-24, -17, 1.4 * Math.sin(e / 60), 0);
        const crack = bell(q, 0.555, 0.56, 0.6, 0.62);
        return crack > 0.1 ? mouth(0.75, 0) : q > 0.5 && q < 0.555 ? mouth(0.9, 0.3) : breath(q) > 0.3 ? mouth(0.05, 0) : q > 0.64 ? hush() : mouth(0.25 + 0.25 * Math.abs(Math.sin(e / 150)), 0.4);
      }
      case 'ballad': {
        if (q > 0.08 && q < 0.92) sing(kit, 950, 7, 1_800);
        if (kit.once('tear', 0.42)) kit.tear();
        if (kit.once('uu', 0.5)) kit.letter('うぅ…', -32, -30, -10);
        if (q > 0.55 && q < 0.92) {
          const flood = smoothstep(0.55, 0.62, q) * (1 - smoothstep(0.86, 0.92, q));
          const flick = Math.floor(e / 140) % 2 === 0 ? 1 : -1;
          kit.put('tears', kit.body.eyes[0].x, kit.body.eyes[0].y + 4, 0, 1, flood, flick);
          kit.put('tears', kit.body.eyes[1].x, kit.body.eyes[1].y + 4, 0, 1, flood, -flick);
        }
        // A hand on its heart.
        if (q > 0.6 && q < 0.94) kit.hand(-15, 15);
        if (emotes.love && q > 0.66 && q < 0.9 && kit.every(900)) {
          kit.spawn({ kind: 'heart', life: 1_500, x: -22, y: -20, vx: -3, vy: -8, wobble: 3, wobbleRate: 2, scale0: 0.6, scale1: 1.1 });
        }
        if (kit.once('sniff', 0.92)) kit.letter('ぐすっ', 28, -30, 10);
        return q > 0.06 && q < 0.92 ? mouth(0.22 + 0.1 * Math.sin(e / 300) + (q > 0.55 ? 0.06 * Math.sin(e / 50) : 0), 0) : hush();
      }
      case 'squeal': {
        // Tap, tap: is this on?
        if (q > 0.06 && q < 0.19) kit.hand(gx - 6, gy - 2, 0, -2.2 * Math.max(0, Math.sin(e / 70)));
        if (kit.once('ton', 0.08)) kit.letter('トントン', -34, -30, -10);
        if (kit.once('aa', 0.17)) kit.letter('あー あー', 30, -32, 10);
        if (q > 0.24 && q < 0.4) sing(kit, 480, 13, 1_300);
        const screech = q > 0.4 && q < 0.7;
        if (screech) {
          kit.put('karaokeScreech', gx + 4, gy, -10 + 8 * Math.sin(e / 30), 1.45, Math.floor(e / 60) % 3 === 0 ? 0.4 : 1, 1 + 0.2 * Math.sin(e / 35));
          // A hand clapped over its ear.
          kit.hand(-25, -9, 0.8 * Math.sin(e / 25), 0);
        }
        if (kit.once('kiin', 0.4)) {
          kit.letter('キィィン!!', -36, -36, -12);
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        }
        if (kit.once('kiin2', 0.56)) kit.letter('キィィン', 30, -40, 12);
        if (kit.once('fura', 0.74)) kit.letter('ふら〜', 28, -30, 10);
        if (kit.once('mu', 0.84) && emotes.manga) kit.spawn({ kind: 'anger', life: 1_000, x: -20, y: -24, scale0: 0.8, scale1: 1.1 });
        return q > 0.15 && q < 0.2 ? mouth(0.4, 0) : q > 0.24 && q < 0.4 ? mouth(0.25 + 0.25 * Math.abs(Math.sin(e / 150)), 0.4) : screech ? mouth(0.35, 0) : q > 0.8 ? mouth(0.2, 0) : hush();
      }
      case 'blank': {
        // The backing track plays on regardless.
        if (q > 0.04 && q < 0.86 && emotes.music && kit.every(560)) {
          kit.spawn({ kind: 'note', life: 1_500, x: 44, y: -10 + 16 * kit.random(), vx: -16, vy: -5, wobble: 3, wobbleRate: 4, scale0: 1, scale1: 1.4 });
        }
        if (kit.once('dots', 0.3)) kit.letter('……', 28, -32, 0);
        if (kit.once('sweat1', 0.4) || kit.once('sweat2', 0.5) || kit.once('sweat3', 0.58)) kit.sweat();
        if (kit.once('etto', 0.44)) kit.letter('えっと…', -34, -30, -10);
        if (kit.once('fun', 0.64)) kit.letter('ふんふふ〜ん', 26, -36, 10);
        if (kit.once('ehe', 0.88)) kit.letter('えへへ…', -32, -30, -10);
        return q > 0.28 && q < 0.38 ? mouth(0.6, 0) : q >= 0.38 && q < 0.62 ? mouth(0.2, 0) : q >= 0.62 && q < 0.86 ? mouth(0.12 + 0.06 * Math.sin(e / 90), 0.3) : q >= 0.86 ? mouth(0.35, 0.9) : mouth(0.14, 0.5);
      }
    }
    return hush();
  },
};

// ── soccer ──────────────────────────────────────────────────────────────────

/**
 * Where the ball is when each kind of touch meets it: right foot, left foot,
 * head. The feet kick out wide, so the ball rises and falls beside its face,
 * never across its eyes.
 */
const TOUCH_X = [24, -24, 0] as const;
const TOUCH_Y = [18, 18, -33] as const;
const TOUCH_GAP = 0.062;
const FIRST_TOUCH = 0.12;

/** Which part of it meets the ball each time, for each version: 0 right foot, 1 left foot, 2 head. */
const KEEPIES: Record<string, readonly number[]> = {
  record: [0, 1, 0, 2, 1, 0, 2, 1, 0, 2],
  face: [0, 1, 0, 2, 1, 0],
  away: [0, 1, 0, 2, 1],
  trick: [0, 1, 0, 2, 0],
};

const touchAt = (i: number): number => FIRST_TOUCH + TOUCH_GAP * i;

/** A name for each touch's one-shot count, made once rather than every frame. */
const COUNTED: readonly string[] = Array.from({ length: 12 }, (_, i) => `count${i}`);

/** Where the ball is, in SPOT: `air` while it is up, `opacity` 0 once it has gone. */
function ballAt(q: number, e: number, v: string): void {
  const touches = KEEPIES[v] ?? [];
  const spin = e * 0.5;
  if (q < FIRST_TOUCH) {
    // Held, then dropped onto its foot.
    const drop = smoothstep(0.08, FIRST_TOUCH, q);
    place(lerp(0, TOUCH_X[0], drop), lerp(12, TOUCH_Y[0], drop * drop), 0);
    return;
  }
  const last = touches.length - 1;
  const index = Math.min(last, Math.floor((q - FIRST_TOUCH) / TOUCH_GAP));
  if (index < last) {
    const from = touches[index] ?? 0;
    const to = touches[index + 1] ?? 0;
    const u = (q - touchAt(index)) / TOUCH_GAP;
    const x0 = TOUCH_X[from as 0 | 1 | 2];
    const y0 = TOUCH_Y[from as 0 | 1 | 2];
    const x1 = TOUCH_X[to as 0 | 1 | 2];
    const y1 = TOUCH_Y[to as 0 | 1 | 2];
    // It only crosses over once it is above its head.
    const across = to === 2 ? smoothstep(0.5, 1, u) : from === 2 ? smoothstep(0, 0.5, u) : smoothstep(0.15, 0.85, u);
    const height = from === 2 || to === 2 ? 30 : 66;
    place(lerp(x0, x1, across), lerp(y0, y1, u) - 4 * height * u * (1 - u), spin, 1, 1, 1, true);
    return;
  }
  const t = touchAt(last);
  switch (v) {
    case 'record':
      // Balanced on its head, as long as it likes.
      place(1.2 * Math.sin(e / 300), TOUCH_Y[2], 8 * Math.sin(e / 300));
      return;
    case 'face': {
      if (q < t + 0.09) {
        // Sliced: straight up, out of sight...
        const u = smoothstep(t, t + 0.09, q);
        place(lerp(TOUCH_X[0], 6, smoothstep(0.5, 1, u)), lerp(TOUCH_Y[0], -96, 1 - (1 - u) * (1 - u)), spin, 1, 1, 1, true);
        return;
      }
      if (q < t + 0.17) {
        // ...and back down on its forehead.
        const u = smoothstep(t + 0.09, t + 0.17, q);
        place(lerp(6, 0, u), lerp(-96, -19, u * u), spin, 1, 1, 1, true);
        return;
      }
      // Bounced off, and away along the floor.
      const u = smoothstep(t + 0.17, t + 0.3, q);
      const roll = smoothstep(t + 0.3, t + 0.46, q);
      place(lerp(lerp(0, -40, u), -96, roll), lerp(-19, 19, u) - 4 * 20 * u * (1 - u), -spin, 1, 1 - smoothstep(t + 0.4, t + 0.46, q), 1, true);
      return;
    }
    case 'away': {
      const volley = t + 0.09;
      if (q < volley) {
        // A soft lob, set up for the big one.
        const u = smoothstep(t, volley, q);
        place(lerp(TOUCH_X[1], 24, smoothstep(0.15, 0.85, u)), lerp(TOUCH_Y[1], 12, u) - 4 * 58 * u * (1 - u), spin, 1, 1, 1, true);
        return;
      }
      const u = smoothstep(volley, volley + 0.14, q);
      place(lerp(24, 66, u), lerp(12, -76, 1 - (1 - u) * (1 - u)), spin * 3, lerp(1, 0.12, u), 1 - smoothstep(0.85, 1, u), 1, true);
      return;
    }
    case 'trick': {
      const volley = t + 0.06;
      if (q < volley) {
        const u = smoothstep(t, volley, q);
        place(lerp(TOUCH_X[0], 24, u), lerp(TOUCH_Y[0], 12, u) - 4 * 18 * u * (1 - u), spin, 1, 1, 1, true);
        return;
      }
      if (q < volley + 0.07) {
        // Off to the left, hard, out of sight.
        const u = smoothstep(volley, volley + 0.07, q);
        place(lerp(24, -100, u * u), lerp(12, -46, 1 - (1 - u) * (1 - u) * (1 - u)), -spin * 3, 1, 1 - smoothstep(0.7, 1, u), 1, true);
        return;
      }
      if (q < 0.66) {
        place(-100, -46, 0, 1, 0);
        return;
      }
      if (q < 0.8) {
        // Round the world and back, from the other side, right onto its head.
        const u = smoothstep(0.66, 0.8, q);
        place(lerp(100, 0, u), lerp(-80, TOUCH_Y[2], u) - 4 * 14 * u * (1 - u), -spin * 2, 1, smoothstep(0, 0.15, u), 1, true);
        return;
      }
      place(0.8 * Math.sin(e / 320), TOUCH_Y[2], 6 * Math.sin(e / 320));
      return;
    }
  }
  place(0, 0, 0, 1, 0);
}

/** 0..1: how high the foot that makes touch `i` is lifted at `q`. */
const kick = (q: number, i: number): number => bell(q, touchAt(i) - 0.025, touchAt(i) - 0.004, touchAt(i) + 0.006, touchAt(i) + 0.03);

const soccer: PastimeDef = {
  ms: 9_000,
  versions: [
    { name: 'record', feelings: ['proud', 'joy', 'excited'], weight: 2 },
    { name: 'face', feelings: ['cry', 'embarrassed', 'shock'] },
    { name: 'away', feelings: ['shock', 'sad', 'laugh'] },
    { name: 'trick', feelings: ['smug', 'proud', 'awe'] },
  ],
  leans: { morning: 1.3, day: 2, night: 0.3, happy: 1.8, stressed: 1.3, tired: 0.3 },

  pose(p, { q, e, v, k }) {
    ballAt(q, e, v);
    const touches = KEEPIES[v] ?? [];
    const last = touches.length - 1;
    const playing = bell(q, 0.04, 0.08, touchAt(last) + 0.02, touchAt(last) + 0.05) * k;
    eyesOn(p, SPOT.x, SPOT.y, playing * SPOT.opacity);
    p.slant -= 4 * playing;
    // A bob for every touch: a squash for a header, a lean for a kick.
    let header = 0;
    let lean = 0;
    for (let i = 0; i <= last; i++) {
      const touch = touches[i] ?? 0;
      const hit = bell(q, touchAt(i) - 0.012, touchAt(i), touchAt(i) + 0.004, touchAt(i) + 0.03);
      if (touch === 2) header = Math.max(header, hit);
      else lean += (touch === 0 ? 1 : -1) * hit;
    }
    p.stretch -= 0.07 * header * k;
    p.y += 2.5 * header * k;
    blend(p, squeeze, 0.5 * header * k);
    p.rot += 5 * lean * k;
    const t = touchAt(last);

    switch (v) {
      case 'record': {
        const balance = smoothstep(t, t + 0.03, q) * k;
        p.rot *= 1 - balance;
        p.x += 0.8 * Math.sin(e / 300) * balance;
        p.gazeY = lerp(p.gazeY, -1, balance);
        p.gazeX = lerp(p.gazeX, 0, balance);
        blend(p, happy, smoothstep(t + 0.05, t + 0.09, q) * k);
        p.blush = Math.max(p.blush, 0.7 * balance);
        p.stretch += 0.04 * balance;
        break;
      }
      case 'face': {
        const oops = bell(q, t, t + 0.02, t + 0.09, t + 0.1) * k;
        const incoming = bell(q, t + 0.1, t + 0.12, t + 0.165, t + 0.17) * k;
        const hit = bell(q, t + 0.17, t + 0.172, t + 0.22, t + 0.28) * k;
        const after = smoothstep(t + 0.24, t + 0.3, q) * k;
        blend(p, wide, Math.max(oops, incoming));
        p.gazeY = lerp(p.gazeY, -1, oops);
        p.y += 2 * incoming;
        blend(p, squeeze, hit);
        p.rot -= 14 * hit;
        p.y += 3 * hit;
        p.stretch -= 0.1 * hit;
        blend(p, sad, after);
        p.pear += 0.25 * after;
        p.rot += 4 * Math.sin(e / 220) * after;
        p.gazeX = lerp(p.gazeX, 0.3 * Math.sin(e / 180), after);
        p.gazeY = lerp(p.gazeY, -0.2, after);
        break;
      }
      case 'away': {
        const windUp = bell(q, t + 0.03, t + 0.07, t + 0.085, t + 0.09) * k;
        const boot = bell(q, t + 0.09, t + 0.095, t + 0.14, t + 0.18) * k;
        const gaze = smoothstep(t + 0.09, t + 0.2, q) * k;
        const after = smoothstep(t + 0.26, t + 0.34, q) * k;
        blend(p, fierce, windUp);
        p.rot -= 9 * windUp;
        p.x -= 2 * windUp;
        blend(p, fierce, 0.6 * boot);
        p.rot += 10 * boot;
        p.x += 3 * boot;
        p.stretch += 0.06 * boot;
        eyesOn(p, 60, -70, gaze);
        blend(p, wide, gaze * (1 - after));
        blend(p, sad, 0.7 * after);
        p.lid = Math.max(p.lid, 0.25 * after);
        break;
      }
      case 'trick': {
        const boot = bell(q, t + 0.06, t + 0.065, t + 0.09, t + 0.12) * k;
        const cool = bell(q, t + 0.1, t + 0.13, 0.84, 0.86) * k;
        const land = bell(q, 0.8, 0.805, 0.82, 0.86) * k;
        const wink = smoothstep(0.85, 0.88, q) * k;
        blend(p, fierce, boot);
        p.rot -= 8 * boot;
        // Not even watching.
        blend(p, happy, cool);
        p.rot -= 6 * cool;
        p.pear -= 0.15 * cool;
        p.y -= 1 * cool;
        p.stretch -= 0.06 * land;
        p.y += 2 * land;
        p.wink = Math.max(p.wink, wink);
        p.gazeY = lerp(p.gazeY, -0.9, wink);
        p.slant -= 6 * wink;
        p.blush = Math.max(p.blush, 0.4 * wink);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, emotes } = kit;
    ballAt(q, e, v);
    const touches = KEEPIES[v] ?? [];
    const last = touches.length - 1;
    const t = touchAt(last);
    if (SPOT.opacity > 0.02) kit.put('soccerBall', SPOT.x, SPOT.y, SPOT.rot, SPOT.scale, SPOT.opacity);

    // Its feet, each lifted for the touches it makes.
    let right = 0;
    let left = 0;
    for (let i = 0; i <= last; i++) {
      if (touches[i] === 0) right = Math.max(right, kick(q, i));
      if (touches[i] === 1) left = Math.max(left, kick(q, i));
    }
    let rx = 8 + 12 * right;
    let ry = 25.4 - 3 * right;
    let rr = -30 * right;
    if (v === 'away') {
      const windUp = bell(q, t + 0.03, t + 0.07, t + 0.085, t + 0.09);
      const boot = bell(q, t + 0.09, t + 0.095, t + 0.13, t + 0.17);
      rx += 4 * windUp + 13 * boot;
      ry += -1 * windUp - 9 * boot;
      rr += 30 * windUp - 40 * boot;
    }
    if (v === 'trick') {
      const boot = bell(q, t + 0.055, t + 0.06, t + 0.08, t + 0.11);
      rx += 13 * boot;
      ry -= 9 * boot;
      rr -= 40 * boot;
    }
    kit.put('foot', -8 - 12 * left, 25.4 - 3 * left, 30 * left, 1);
    kit.put('foot', rx, ry, rr, 1);

    // Counting, out loud.
    for (let i = 0; i <= last; i++) {
      if (kit.once(COUNTED[i] ?? 'n', touchAt(i))) {
        const n = i + 1;
        kit.letter(v === 'record' && i === last ? `${n}!!` : `${n}`, (i % 2 ? -1 : 1) * 30, -26 - (i % 3) * 4, (i % 2 ? -1 : 1) * 8);
        if (touches[i] === 2) kit.spawn({ kind: 'dust', life: 300, x: 0, y: -27, vx: 8 * kit.flip(), vy: -4, scale0: 0.4, scale1: 0.9 });
      }
    }

    switch (v) {
      case 'record': {
        const balancing = q > t;
        if (balancing) {
          kit.hand(-28, 0, 0, 2 * Math.sin(e / 300));
          kit.hand(28, 0, 0, -2 * Math.sin(e / 300));
        } else {
          kit.hand(-27, 4, 0, 2 * Math.sin(e / 160));
          kit.hand(27, 4, 0, -2 * Math.sin(e / 160));
        }
        if (kit.once('record', t + 0.04)) {
          kit.letter('しんきろく!', -38, -40, -10);
          if (emotes.celebrate) for (let i = 0; i < 4; i++) kit.spawn({ kind: i % 2 ? 'glint' : 'spark', life: 620, x: -24 + 16 * i, y: -50 - 6 * (i % 2), scale0: 0.6, scale1: 1.6, spin: 200 });
        }
        if (emotes.celebrate && q > t + 0.06 && kit.every(400)) {
          kit.spawn({ kind: 'glint', life: 520, x: -26 + 52 * kit.random(), y: -54 + 16 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
        }
        return q > t + 0.05 ? mouth(0.45, 1) : mouth(0.2, 0.3);
      }
      case 'face': {
        if (q < t + 0.17) {
          kit.hand(-27, 4, 0, 2 * Math.sin(e / 160));
          kit.hand(27, 4, 0, -2 * Math.sin(e / 160));
        } else if (q < 0.96) {
          // Rubbing the sore spot.
          kit.hand(12, -24, 1.4 * Math.sin(e / 60), 0);
        }
        if (q > t + 0.17) kit.put('soccerMark', -1, -18, 0, smoothstep(t + 0.17, t + 0.19, q), 1 - smoothstep(0.92, 1, q));
        if (kit.once('a', t + 0.01)) kit.letter('あっ', -32, -32, -10);
        if (kit.once('bofu', t + 0.17)) {
          kit.spawn({ kind: 'burst', life: 260, x: 0, y: -20, scale0: 0.5, scale1: 1 });
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
          kit.letter('ボフッ', 30, -38, 10);
        }
        if (emotes.dizzy && q > t + 0.22 && q < 0.9 && kit.every(220)) {
          const a = e / 180;
          kit.spawn({ kind: 'spark', life: 360, x: 16 * Math.cos(a), y: -32 + 4 * Math.sin(a), scale0: 0.7, scale1: 0.4, spin: 200 });
        }
        if (q > t + 0.3 && q < 0.95 && kit.every(600)) kit.tear();
        const hit = bell(q, t + 0.17, t + 0.172, t + 0.22, t + 0.28);
        return hit > 0.1 ? mouth(0.6 * hit, 0) : q > t && q < t + 0.17 ? mouth(0.5, 0) : q > t + 0.28 ? mouth(0.2 + 0.05 * Math.sin(e / 60), 0) : mouth(0.2, 0.3);
      }
      case 'away': {
        if (q < t + 0.2) {
          kit.hand(-27, 4, 0, 2 * Math.sin(e / 160));
          kit.hand(27, 4, 0, -2 * Math.sin(e / 160));
        } else if (q < 0.96) {
          // Shading its eyes, looking for it.
          kit.hand(9, -24);
        }
        if (kit.once('doka', t + 0.09)) {
          kit.spawn({ kind: 'burst', life: 220, x: 24, y: 12, scale0: 0.4, scale1: 0.9 });
          kit.letter('ドカッ', -34, -32, -10);
        }
        if (kit.once('kiran', t + 0.23)) {
          kit.spawn({ kind: 'glint', life: 900, x: 66, y: -76, scale0: 0.4, scale1: 2.4, spin: 220 });
          kit.letter('キラーン', 36, -56, 10);
        }
        if (kit.once('aa', t + 0.36)) kit.letter('あ〜あ…', -32, -30, -10);
        if (kit.once('sweat', t + 0.3)) kit.sweat();
        const boot = bell(q, t + 0.09, t + 0.095, t + 0.14, t + 0.18);
        return boot > 0.2 ? mouth(0.7, 0.2) : q > t + 0.2 && q < t + 0.3 ? mouth(0.5, 0) : q > t + 0.3 ? mouth(0.25, 0) : mouth(0.2, 0.3);
      }
      case 'trick': {
        if (q < t + 0.08) {
          kit.hand(-27, 4, 0, 2 * Math.sin(e / 160));
          kit.hand(27, 4, 0, -2 * Math.sin(e / 160));
        } else if (q < 0.97) {
          // Hands on hips: it knows.
          kit.hand(-26, 10);
          kit.hand(26, 10);
        }
        if (kit.once('shu', t + 0.06)) kit.letter('シュッ', -30, -30, -10);
        if (kit.once('fu', t + 0.13)) kit.letter('ふっ', 28, -30, 10);
        if (kit.once('hyuu', 0.68)) kit.letter('ヒュルル…', -38, -36, -10);
        if (kit.once('pita', 0.8)) {
          kit.letter('ピタッ', -32, -40, -10);
          kit.spawn({ kind: 'glint', life: 560, x: 12, y: -44, scale0: 0.6, scale1: 1.6, spin: 160 });
        }
        if (emotes.celebrate && q > 0.84 && kit.every(420)) kit.spawn({ kind: 'glint', life: 520, x: -26 + 52 * kit.random(), y: -54 + 16 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
        return q > t + 0.1 && q < 0.85 ? mouth(0.18, 1) : q >= 0.85 ? mouth(0.3, 1) : mouth(0.2, 0.3);
      }
    }
    return hush();
  },
};

export const PASTIMES_B: Partial<Record<PastimeName, PastimeDef>> = { origami, yoyo, cube, cat, icecream, karaoke, soccer };
