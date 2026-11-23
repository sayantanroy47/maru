/**
 * Pastime pack A: movie, fishing, kite, painting, cards, magic, tea.
 *
 * Each is a `PastimeDef` (see ../pastime-kit.ts), told the way the originals
 * in ../pastimes.ts are: beats built from `bell` and `smoothstep`, the face in
 * `pose`, props and hands and one-shot effects in `stage`. Every version
 * parts from the others well before the end, so what happens in the middle
 * already tells you how it will turn out.
 *
 * Both functions run every frame, so the working state they share lives in a
 * few scratch objects at module scope rather than being allocated each time.
 */
import type { PastimeName } from '../events';
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide, type Targets } from '../expressions';
import { MOUTH, bell, type PastimeDef, type PastimeStage, type StageKit } from '../pastime-kit';
import { noise } from '../shape-kit';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';

const RAD = Math.PI / 180;

// ── shared helpers ───────────────────────────────────────────────────────────

/** What `stage` hands back. One object, refilled, since the caller reads it at once. */
const SAID: PastimeStage = { mouth: null, head: null };
const MOUTH_SHAPE: [number, number] = [0, 0];
const HUSH: PastimeStage = { mouth: null, head: null };
function say(open: number, grin: number): PastimeStage {
  MOUTH_SHAPE[0] = open;
  MOUTH_SHAPE[1] = grin;
  SAID.mouth = MOUTH_SHAPE;
  return SAID;
}

/** Chewing: the mouth working open and shut. */
const chomp = (e: number, rate = 85): number => 0.14 + 0.2 * Math.abs(Math.sin(e / rate));

/** A point worked out each frame. */
const PT = { x: 0, y: 0 };

/** Where a point of a prop lands once the prop is put at (x, y), turned `rot` degrees and scaled. */
function pointOn(x: number, y: number, rot: number, scale: number, lx: number, ly: number): void {
  const c = Math.cos(rot * RAD);
  const s = Math.sin(rot * RAD);
  PT.x = x + scale * (lx * c - ly * s);
  PT.y = y + scale * (lx * s + ly * c);
}

/**
 * A straight run of line, string or tea from one point to another: a sprite
 * ten units long, turned to point and stretched with `sx`. `put` pulls every
 * point toward the body by the same amount as things come out, so the
 * stretch is scaled by it too and the ends stay joined.
 */
function span(kit: StageKit, kind: SpriteKind, x0: number, y0: number, x1: number, y1: number, opacity = 1): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy);
  if (length < 0.3 || kit.size < 0.02) return;
  kit.put(kind, x0, y0, Math.atan2(dy, dx) / RAD, 1, opacity, (length * clamp(kit.out, 0, 1)) / (10 * kit.size));
}

/** Where to put something that stays where it is in the world while the body sways: an easel, a pond. */
const groundX = (kit: StageKit, x: number): number => x - kit.body.x;
const groundY = (kit: StageKit, y: number): number => y - kit.body.y;

/** Names for `pulse`, made once. */
const TICKS: readonly string[] = Array.from({ length: 120 }, (_, i) => `~${i}`);

/**
 * True once at each of `count` evenly spaced moments between `from` and `to`.
 * Like `every`, but on the story's own clock, and several can run at once.
 * `slot` keeps one run of them apart from another in the same pastime.
 */
function pulse(kit: StageKit, from: number, to: number, count: number, slot: number): boolean {
  if (kit.q < from || kit.q >= to) return false;
  const step = (to - from) / count;
  const j = Math.floor((kit.q - from) / step);
  return kit.once(TICKS[slot + j] ?? '~', from + j * step);
}

/** Popcorn flying out of something. */
function kernels(kit: StageKit, x: number, y: number, count: number, up: number, spread: number): void {
  for (let i = 0; i < count; i++) {
    kit.spawn({
      kind: 'kernel',
      life: 760 + 300 * kit.random(),
      x: x + (kit.random() - 0.5) * 8,
      y,
      vx: (kit.random() - 0.5) * spread,
      vy: -up * (0.6 + 0.6 * kit.random()),
      gravity: 150,
      spin: (kit.random() - 0.5) * 600,
      scale0: 1.1,
      scale1: 1,
    });
  }
}

/** Water thrown up in drops. */
function splash(kit: StageKit, x: number, y: number, count: number, up = 30): void {
  for (let i = 0; i < count; i++) {
    kit.spawn({ kind: 'drop', life: 560, x, y, vx: (i - (count - 1) / 2) * 13, vy: -up - 12 * kit.random(), gravity: 150, scale0: 0.6, scale1: 0.5 });
  }
}

/** A ring spreading on the water. */
const ripple = (kit: StageKit, x: number, y: number): void =>
  kit.spawn({ kind: 'wavelet', life: 950, x, y, scale0: 0.4, scale1: 1.7 });

/** Little sparkles round a point. */
function sparkle(kit: StageKit, x: number, y: number, count: number, reach: number): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.4;
    kit.spawn({ kind: i % 2 ? 'glint' : 'spark', life: 620, x: x + reach * Math.cos(a), y: y + reach * Math.sin(a), scale0: 0.6, scale1: 1.5, spin: 180 });
  }
}

/** A short "!" mark of surprise over its head. */
function startle(kit: StageKit): void {
  if (kit.emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
}

/** Zs floating up while it sleeps. */
function snooze(kit: StageKit): void {
  if (kit.emotes.sleep) kit.spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
}

/** The nose bubble of the deeply asleep, breathing in and out. */
function noseBubble(kit: StageKit, amount: number): void {
  if (!kit.emotes.manga || amount < 0.05) return;
  const breath = 0.5 + 0.5 * Math.sin(kit.e / 520);
  kit.put('bubble', 12 + 3 * breath, 8 - 2 * breath, 0, (0.7 + 1.1 * breath) * amount, 0.95);
}

const NONE: readonly number[] = [];

// ── movie ────────────────────────────────────────────────────────────────────
// Popcorn in the dark, a film lighting its face. The screen is where you are,
// so it watches you; the light flickers with each cut. A comedy has it in
// stitches, a weepy has it in bits, a horror has it behind the tub, an action
// film has it so hooked that it knocks the tub over without noticing, and a
// dull one puts it to sleep.

const TUB_X = -24;
const TUB_Y = 16;
const TUB_SCALE = 0.95;
/** Its right hand: resting on its tummy, in the popcorn, at its mouth. */
const SNACK_REST = { x: 7, y: 19 };
const SNACK_DIP = { x: -21, y: 3 };
const SNACK_MOUTH = { x: 3, y: 12.5 };
/** When it reaches for a handful. In the action film the last two are from where the tub used to be. */
const MOVIE_BITES: Record<string, readonly number[]> = {
  comedy: [0.12, 0.23, 0.42, 0.52],
  weepy: [0.12, 0.23, 0.9],
  horror: [0.12, 0.24],
  spilled: [0.1, 0.19, 0.28, 0.45, 0.56],
  dull: [0.13, 0.27],
};
/** How long a shot lasts before the light on its face changes. */
const MOVIE_CUT_MS: Record<string, number> = { comedy: 700, weepy: 1_300, horror: 950, spilled: 230, dull: 1_700 };

const SNACK = { x: 0, y: 0, chew: 0, holding: false };
/** Where its right hand is in the round of tub, mouth, chew. */
function snack(q: number, bites: readonly number[]): typeof SNACK {
  SNACK.x = SNACK_REST.x;
  SNACK.y = SNACK_REST.y;
  SNACK.chew = 0;
  SNACK.holding = false;
  for (const t of bites) {
    const u = (q - t + 0.03) / 0.12;
    if (u < 0 || u > 1) continue;
    const reach = smoothstep(0, 0.22, u);
    const lift = smoothstep(0.38, 0.56, u);
    const back = smoothstep(0.62, 0.8, u);
    const x = lerp(lerp(SNACK_REST.x, SNACK_DIP.x, reach), SNACK_MOUTH.x, lift);
    // The hand swings low on the way up, clear of its eyes.
    const y = lerp(lerp(SNACK_REST.y, SNACK_DIP.y, reach), SNACK_MOUTH.y, lift) + 6 * Math.sin(Math.PI * lift);
    SNACK.x = lerp(x, SNACK_REST.x, back);
    SNACK.y = lerp(y, SNACK_REST.y, back);
    SNACK.chew = bell(u, 0.55, 0.62, 0.9, 1);
    SNACK.holding = reach > 0.9 && lift < 0.97;
  }
  return SNACK;
}

const movie: PastimeDef = {
  ms: 9_600,
  versions: [
    { name: 'comedy', feelings: ['laugh', 'joy', 'love'], weight: 2 },
    { name: 'weepy', feelings: ['cry', 'sad', 'love'] },
    { name: 'horror', feelings: ['scared', 'panic', 'shock'] },
    { name: 'spilled', feelings: ['cry', 'sad', 'angry'] },
    { name: 'dull', feelings: ['bored', 'sleepy'] },
  ],
  leans: { evening: 2.5, night: 2, morning: 0.4, tired: 1.4, glum: 1.3 },

  pose(p: Targets, { q, e, v, k }) {
    // The lights go down, and the film lights its face, cut by cut.
    const dark = bell(q, 0.02, 0.1, 0.9, 0.98) * k;
    const shot = noise(Math.floor(e / (MOVIE_CUT_MS[v] ?? 900)), 7);
    let glow =
      v === 'horror' ? 0.2 + 0.3 * shot : v === 'comedy' ? 0.45 + 0.35 * shot : v === 'spilled' ? 0.25 + 0.6 * shot : v === 'weepy' ? 0.42 + 0.18 * shot : 0.4 + 0.08 * shot;
    if (v === 'horror') glow = lerp(glow, 1, bell(q, 0.6, 0.602, 0.62, 0.68));
    p.lit = lerp(p.lit, glow, dark);
    p.shadeX = lerp(p.shadeX, 3 * (shot - 0.5), dark);
    p.shadeY = lerp(p.shadeY, 1, dark);
    // No sky above it in here, so no highlight on top.
    p.hi = lerp(p.hi, 0.15, dark);
    p.gazeX = lerp(p.gazeX, 0.06, dark);
    p.gazeY = lerp(p.gazeY, -0.14, dark);

    const s = snack(q, MOVIE_BITES[v] ?? NONE);
    if (v !== 'horror') blend(p, happy, 0.45 * s.chew * k);
    p.stretch += 0.02 * Math.sin(e / 90) * s.chew * k;

    switch (v) {
      case 'comedy': {
        const giggle = bell(q, 0.3, 0.315, 0.35, 0.39) * k;
        const laugh = bell(q, 0.56, 0.6, 0.8, 0.86) * k;
        const after = smoothstep(0.86, 0.92, q) * k;
        blend(p, squeeze, Math.max(0.9 * giggle, laugh));
        p.y -= (1.6 * giggle + 3.6 * laugh) * Math.abs(Math.sin(e / 85));
        p.rot -= 4 * giggle + (8 + 3 * Math.sin(e / 120)) * laugh;
        p.stretch += 0.04 * Math.sin(e / 85) * laugh;
        p.blush = Math.max(p.blush, 0.7 * Math.max(giggle, laugh, 0.6 * after));
        blend(p, happy, after);
        break;
      }
      case 'weepy': {
        const moved = bell(q, 0.32, 0.36, 0.95, 0.99) * k;
        const welling = smoothstep(0.38, 0.54, q);
        const sob = bell(q, 0.6, 0.65, 0.86, 0.9) * k;
        const sniff = Math.max(bell(q, 0.55, 0.56, 0.58, 0.61), bell(q, 0.8, 0.81, 0.83, 0.86)) * k;
        // First wide and shining, then it crumples.
        blend(p, round, 0.8 * moved * (1 - welling));
        blend(p, sad, moved * welling);
        blend(p, squeeze, 0.5 * sob);
        p.slant += 8 * moved * welling;
        p.gazeX += 0.07 * Math.sin(e / 37) * moved * welling;
        p.y -= 2.6 * sniff;
        p.stretch += 0.05 * sniff;
        p.y += 1.2 * Math.sin(e / 75) * sob;
        p.pear += 0.2 * sob;
        p.blush = Math.max(p.blush, 0.6 * moved * welling);
        break;
      }
      case 'horror': {
        const tense = bell(q, 0.24, 0.36, 0.59, 0.6) * k;
        const jump = bell(q, 0.6, 0.603, 0.63, 0.68) * k;
        const fright = bell(q, 0.6, 0.603, 0.68, 0.72) * k;
        const cower = bell(q, 0.68, 0.73, 0.88, 0.93) * k;
        const peek = smoothstep(0.89, 0.94, q) * k;
        blend(p, wide, Math.max(0.6 * tense, fright));
        p.slant += 12 * tense + 10 * peek;
        p.stretch -= 0.05 * tense + 0.06 * cower;
        p.pear += 0.15 * tense + 0.2 * cower;
        p.x += 0.5 * Math.sin(e / 31) * tense + 1.3 * Math.sin(e / 27) * cower;
        p.y -= 10 * jump;
        p.stretch += 0.16 * jump;
        blend(p, squeeze, cower);
        // One eye screwed shut, the other peeking.
        p.wink = Math.max(p.wink, peek);
        blend(p, wide, 0.4 * peek);
        p.gazeY = lerp(p.gazeY, 0.05, tense);
        break;
      }
      case 'spilled': {
        const hooked = bell(q, 0.06, 0.12, 0.6, 0.64) * k;
        blend(p, wide, 0.45 * hooked);
        p.slant -= 6 * hooked;
        p.x += 0.5 * Math.sin(e / 40) * hooked;
        p.rot += 3 * hooked;
        p.blush = Math.max(p.blush, 0.35 * hooked);
        // Its empty hand, then the floor.
        const empty = bell(q, 0.62, 0.64, 0.69, 0.71) * k;
        p.gazeX = lerp(p.gazeX, -0.55, empty);
        p.gazeY = lerp(p.gazeY, 0.25, empty);
        p.slant += 8 * empty;
        const down = smoothstep(0.7, 0.73, q) * k;
        p.gazeX = lerp(p.gazeX, -0.7, down);
        p.gazeY = lerp(p.gazeY, 0.95, down);
        blend(p, wide, bell(q, 0.71, 0.72, 0.78, 0.82) * k);
        p.y -= 3 * bell(q, 0.71, 0.72, 0.74, 0.78) * k;
        const dismay = smoothstep(0.8, 0.87, q) * k;
        blend(p, sad, dismay);
        p.pear += 0.3 * dismay;
        p.rot -= 5 * dismay;
        break;
      }
      default: {
        const bored = smoothstep(0.06, 0.3, q) * (1 - smoothstep(0.62, 0.66, q)) * k;
        blend(p, halfLid, 0.9 * bored);
        p.lid = Math.max(p.lid, 0.5 * bored);
        p.slant += 4 * bored;
        p.pear += 0.12 * bored;
        const yawn = bell(q, 0.33, 0.37, 0.44, 0.48) * k;
        blend(p, squeeze, yawn);
        p.stretch += 0.08 * yawn;
        p.y -= 2 * yawn;
        const jolt = bell(q, 0.56, 0.565, 0.6, 0.64) * k;
        const nod = bell(q, 0.48, 0.54, 0.6, 0.62) * k * (1 - jolt);
        blend(p, asleep, nod);
        p.rot += 9 * nod;
        blend(p, wide, 0.7 * jolt);
        p.y -= 3 * jolt;
        const sleep = smoothstep(0.64, 0.72, q) * k;
        blend(p, asleep, sleep);
        p.rot += (12 + 2 * Math.sin(e / 700)) * sleep;
        p.pear += 0.3 * sleep;
        p.y += 2 * sleep;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    const s = snack(q, MOVIE_BITES[v] ?? NONE);
    let tx = TUB_X;
    let ty = TUB_Y;
    let rot = -4;
    let tub: SpriteKind = 'popcorn';
    let hx = s.x;
    let hy = s.y;
    let wy = 0;
    let holding = s.holding;
    /** Whether its left hand stays on the tub. */
    let gripping = true;
    let mouth: PastimeStage = s.chew > 0.05 ? say(chomp(e) * s.chew, 0.3) : HUSH;

    switch (v) {
      case 'comedy': {
        const giggle = bell(q, 0.3, 0.315, 0.35, 0.39);
        const laugh = bell(q, 0.56, 0.6, 0.8, 0.86);
        tx += 1.4 * Math.sin(e / 45) * laugh;
        rot += 10 * Math.sin(e / 95) * laugh;
        // Slapping its knee.
        if (laugh > 0.3) {
          hx = 21;
          hy = 17;
          wy = -3 * Math.abs(Math.sin(e / 85));
        }
        if (laugh > 0.5 && kit.every(130)) {
          pointOn(tx, ty, rot, size * TUB_SCALE, 0, -13);
          kernels(kit, PT.x, PT.y, 1, 55, 60);
        }
        if (kit.once('pfft', 0.31)) {
          kit.letter('ぷっ', 28, -30, 10);
          kernels(kit, MOUTH.x + 3, MOUTH.y, 2, 20, 50);
        }
        if (kit.once('ha', 0.6)) kit.letter('あはは', 28, -32, 10);
        if (kit.once('haha', 0.72)) kit.letter('わははは', -38, -30, -10);
        // Wiping away a tear of laughter.
        const wipe = bell(q, 0.84, 0.86, 0.92, 0.95);
        if (wipe > 0.3) {
          hx = 21;
          hy = -4;
          wy = 1.2 * Math.sin(e / 60);
        }
        if (kit.once('tear', 0.85)) kit.tear();
        if (laugh > 0.05) mouth = say(0.55 + 0.3 * Math.abs(Math.sin(e / 85)), 1);
        else if (giggle > 0.05) mouth = say(0.35, 1);
        else if (q > 0.86) mouth = say(0.3, 1);
        break;
      }
      case 'weepy': {
        // A handful stops half way to its mouth.
        const frozen = bell(q, 0.31, 0.34, 0.47, 0.5);
        if (frozen > 0) {
          hx = lerp(hx, -4, frozen);
          hy = lerp(hy, 16, frozen);
          holding = frozen > 0.5 && q < 0.47;
        }
        if (kit.once('jin', 0.36)) kit.letter('じーん', 28, -32, 8);
        if (kit.once('drop', 0.47)) {
          kit.spawn({ kind: 'kernel', life: 560, x: -4, y: 13, vy: 8, gravity: 170, spin: 240, scale0: 1.1, scale1: 1 });
          kit.letter('ぽろっ', -34, -28, -10);
        }
        // Hugging the tub for comfort.
        const hug = bell(q, 0.58, 0.64, 0.86, 0.9);
        tx = lerp(tx, -5, hug);
        ty = lerp(ty, 21, hug);
        rot = lerp(rot, 0, hug) + 3 * Math.sin(e / 75) * hug;
        if (hug > 0.3) {
          pointOn(tx, ty, rot, size * TUB_SCALE, 10.4, 2);
          hx = PT.x;
          hy = PT.y;
        }
        if (kit.once('sniff1', 0.555)) kit.letter('ぐすっ', -34, -30, -10);
        if (kit.once('uu', 0.66)) kit.letter('うぅっ…', 28, -34, 8);
        if (kit.once('sniff2', 0.805)) kit.letter('ぐすっ', 28, -30, 10);
        if (q > 0.5 && q < 0.9 && kit.every(q > 0.62 ? 280 : 620, 'tears')) kit.tear();
        const sob = bell(q, 0.6, 0.65, 0.86, 0.9);
        const moved = bell(q, 0.34, 0.38, 0.95, 0.99);
        if (s.chew > 0.05) mouth = say(0.7 * chomp(e, 110) * s.chew, 0);
        else if (sob > 0.1) mouth = say(0.3 + 0.12 * Math.abs(Math.sin(e / 75)), 0);
        else if (moved > 0.1) mouth = say(0.1 + 0.05 * Math.sin(e / 50), 0);
        break;
      }
      case 'horror': {
        const hide = bell(q, 0.26, 0.38, 0.95, 0.99);
        const jump = bell(q, 0.6, 0.603, 0.63, 0.68);
        tx = lerp(tx, -6, hide) + 0.5 * Math.sin(e / 29) * hide;
        ty = lerp(ty, 20, hide) - 13 * jump;
        rot += 3 * Math.sin(e / 31) * hide + 22 * Math.sin(e / 40) * jump;
        if (hide > 0.3) {
          pointOn(tx, ty, rot, size * TUB_SCALE, 10.4, 2);
          hx = PT.x;
          hy = PT.y;
        }
        if (kit.once('gogo', 0.3)) kit.letter('ゴゴゴ', -36, -30, -8);
        if (kit.once('sweat1', 0.42)) kit.sweat();
        if (kit.once('gulp', 0.5)) {
          kit.letter('ごくっ', 28, -28, 10);
          kit.sweat();
        }
        if (kit.once('scare', 0.6)) {
          startle(kit);
          kit.letter('ぎゃーっ!', 24, -38, 12);
          // Everything in the tub goes up at once.
          kernels(kit, -6, -4, 12, 90, 110);
        }
        // What went up comes down, on its head too.
        if (q > 0.63 && q < 0.8 && kit.every(90)) {
          kit.spawn({ kind: 'kernel', life: 900, x: -30 + 60 * kit.random(), y: -66, vy: 22, gravity: 130, spin: 300, scale0: 1.1, scale1: 1 });
        }
        if (q > 0.7) kit.put('kernel', 4, -27, 18, 1.2);
        if (kit.once('peek', 0.9)) kit.letter('そーっ', 28, -32, 8);
        const fright = bell(q, 0.6, 0.603, 0.68, 0.72);
        const cower = bell(q, 0.68, 0.73, 0.88, 0.93);
        if (fright > 0.1) mouth = say(0.95 * fright, 0);
        else if (cower > 0.1) mouth = say(0.2 + 0.05 * Math.sin(e / 30), 0);
        else if (hide > 0.3 && q < 0.6) mouth = say(0.12, 0);
        break;
      }
      case 'spilled': {
        // Reaching in without looking, it knocks the tub clean over, and never notices.
        const fall = smoothstep(0.355, 0.41, q);
        if (q >= 0.355) {
          tx = lerp(TUB_X, -31, fall);
          ty = lerp(TUB_Y, 21, fall) - 6 * Math.sin(Math.PI * fall);
          rot = lerp(-4, -95, fall);
          if (fall > 0.25) tub = 'popcornEmpty';
          holding = false;
          gripping = false;
          kit.put('popcornPile', groundX(kit, -18), groundY(kit, 26), 0, smoothstep(0.37, 0.44, q));
        }
        if (kit.once('doki', 0.15)) kit.letter('ドキドキ', 28, -32, 8);
        if (kit.once('spill', 0.37)) {
          kernels(kit, -30, 6, 9, 30, 70);
          kit.letter('ざざーっ', -38, -26, -10);
        }
        if (kit.once('mogu', 0.5)) kit.letter('もぐもぐ', 28, -30, 10);
        // Looking at its hand: nothing in it.
        const empty = bell(q, 0.62, 0.64, 0.69, 0.71);
        if (empty > 0.3) {
          hx = -14;
          hy = 17;
          wy = 0.8 * Math.sin(e / 50);
        }
        if (kit.once('are', 0.635)) kit.letter('あれ?', 28, -32, 8);
        if (kit.once('a', 0.72)) {
          startle(kit);
          kit.letter('あっ', 26, -34, 10);
        }
        if (kit.once('aa', 0.82)) {
          kit.letter('あーあ…', -38, -28, -8);
          kit.sweat();
          if (kit.emotes.manga) kit.spawn({ kind: 'gloom', life: 1_400, x: 0, y: -36, scale0: 0.9, scale1: 1 });
        }
        const hooked = bell(q, 0.06, 0.12, 0.6, 0.64);
        const gasp = bell(q, 0.71, 0.72, 0.78, 0.82);
        if (gasp > 0.05) mouth = say(0.55 * gasp, 0);
        else if (q > 0.8) mouth = say(0.18, 0);
        else if (s.chew <= 0.05 && hooked > 0.3) mouth = say(0.25, 0.7);
        break;
      }
      default: {
        const sleep = smoothstep(0.64, 0.72, q);
        // Its grip loosens and the tub tips, a kernel at a time.
        rot = lerp(-4, -40, smoothstep(0.66, 0.92, q));
        ty += 3 * sleep;
        if (q > 0.74 && kit.every(380)) {
          pointOn(tx, ty, rot, size * TUB_SCALE, -9, -12);
          kit.spawn({ kind: 'kernel', life: 600, x: PT.x, y: PT.y, vx: -6, vy: -4, gravity: 160, spin: 200, scale0: 1.1, scale1: 1 });
        }
        if (kit.once('fua', 0.35)) kit.letter('ふぁ〜', 28, -32, 10);
        if (kit.once('ha', 0.565)) kit.letter('はっ', 26, -34, 10);
        if (kit.once('z1', 0.68) || kit.once('z2', 0.78) || kit.once('z3', 0.88)) snooze(kit);
        if (kit.once('poro', 0.76)) kit.letter('ぽろ…', -36, -26, -8);
        noseBubble(kit, smoothstep(0.84, 0.9, q));
        const yawn = bell(q, 0.33, 0.37, 0.44, 0.48);
        if (yawn > 0.05) mouth = say(0.95 * yawn, 0);
        else if (s.chew > 0.05) mouth = say(chomp(e, 160) * s.chew, 0);
        else if (sleep > 0.5) mouth = say(0.1, 0);
        break;
      }
    }

    kit.put(tub, tx, ty, rot, TUB_SCALE);
    if (holding) kit.put('kernel', hx + 1, hy - 3, 0, 1.1);
    if (gripping) {
      pointOn(tx, ty, rot, size * TUB_SCALE, -10.4, 2);
      kit.hand(PT.x, PT.y);
    } else {
      // Still holding a tub that is not there.
      kit.hand(-33, 17);
    }
    kit.hand(hx, hy, 0, wy);
    return mouth;
  },
};

// ── fishing ──────────────────────────────────────────────────────────────────
// A rod over a little pond just past the ledge. It casts, waits, and then:
// a fine big fish after a proper fight; a fierce fight that lands a tiddler;
// a heavy, steady haul that brings up an old boot; a tug of war that snaps
// the line and sits it down hard; or nothing at all, while a fish leaps
// behind its sleeping back.

const GRIP_X = 21;
const GRIP_Y = 10;
const FLOAT_X = 44;
const FLOAT_Y = 25.4;
const POND_X = 42;
const POND_Y = 27.6;
const ROD_REST = -58;

const fishing: PastimeDef = {
  ms: 10_400,
  versions: [
    { name: 'bigCatch', feelings: ['proud', 'excited', 'joy'], weight: 2 },
    { name: 'tiddler', feelings: ['laugh', 'confused', 'embarrassed'] },
    { name: 'boot', feelings: ['disgust', 'confused', 'sad'] },
    { name: 'snapped', feelings: ['angry', 'shock', 'sad', 'sulk'] },
    { name: 'nothing', feelings: ['bored', 'sleepy', 'sulk'] },
  ],
  leans: { morning: 2, day: 1.4, night: 0.3, glum: 1.3, stressed: 1.6, tired: 1.2 },

  pose(p, { q, e, v, k }) {
    // Casting: back over its shoulder, and out.
    const back = bell(q, 0.01, 0.04, 0.05, 0.075) * k;
    p.rot -= 7 * back;
    p.rot += 5 * bell(q, 0.075, 0.09, 0.1, 0.14) * k;
    // Then eyes on the float.
    const watch = bell(q, 0.1, 0.16, 0.92, 0.98) * k;
    p.gazeX = lerp(p.gazeX, 0.55, watch);
    p.gazeY = lerp(p.gazeY, 0.5, watch);

    switch (v) {
      case 'bigCatch': {
        blend(p, halfLid, 0.3 * bell(q, 0.14, 0.18, 0.26, 0.3) * k);
        const nibble = Math.max(bell(q, 0.3, 0.31, 0.33, 0.35), bell(q, 0.36, 0.37, 0.39, 0.41)) * k;
        blend(p, wide, 0.7 * nibble);
        p.y -= 1.5 * nibble;
        const fight = bell(q, 0.42, 0.44, 0.69, 0.71) * k;
        blend(p, fierce, 0.95 * fight);
        p.rot -= (10 + 3 * Math.sin(e / 90)) * fight;
        p.x -= (2 + Math.sin(e / 50)) * fight;
        p.stretch -= 0.04 * fight;
        p.blush = Math.max(p.blush, 0.4 * fight);
        const heave = bell(q, 0.7, 0.71, 0.74, 0.78) * k;
        blend(p, squeeze, heave);
        p.rot -= 18 * heave;
        p.y -= 4 * heave;
        const joy = smoothstep(0.8, 0.85, q) * k;
        p.gazeX = lerp(p.gazeX, 0.6, joy);
        p.gazeY = lerp(p.gazeY, -0.7, joy);
        blend(p, happy, joy);
        p.y -= 4 * Math.abs(Math.sin(e / 140)) * joy;
        p.blush = Math.max(p.blush, 0.7 * joy);
        break;
      }
      case 'tiddler': {
        const bite = bell(q, 0.16, 0.165, 0.2, 0.22) * k;
        blend(p, wide, bite);
        p.y -= 3 * bite;
        // Everything it has got, for this.
        const fight = bell(q, 0.19, 0.22, 0.45, 0.47) * k;
        blend(p, fierce, fight);
        p.rot -= (12 + 3 * Math.sin(e / 40)) * fight;
        p.x -= (2.5 + 1.2 * Math.sin(e / 33)) * fight;
        p.stretch -= 0.06 * fight;
        p.blush = Math.max(p.blush, 0.5 * fight);
        const heave = bell(q, 0.46, 0.47, 0.5, 0.54) * k;
        blend(p, squeeze, heave);
        p.rot -= 22 * heave;
        p.y -= 6 * heave;
        // A long flat look at what it caught.
        const stare = bell(q, 0.56, 0.6, 0.8, 0.84) * k;
        p.gazeX = lerp(p.gazeX, 0.55, stare);
        p.gazeY = lerp(p.gazeY, -0.55, stare);
        blend(p, halfLid, stare);
        p.lid = Math.max(p.lid, 0.55 * stare);
        p.x += 2 * stare;
        const bye = bell(q, 0.84, 0.87, 0.96, 1) * k;
        blend(p, happy, 0.7 * bye);
        p.blush = Math.max(p.blush, 0.6 * bye);
        break;
      }
      case 'boot': {
        const waiting = bell(q, 0.14, 0.2, 0.36, 0.4) * k;
        blend(p, halfLid, 0.4 * waiting);
        p.rot += 3 * Math.sin(e / 500) * waiting;
        const huh = bell(q, 0.41, 0.43, 0.47, 0.5) * k;
        p.slant += 8 * huh;
        // A slow, heavy, patient haul.
        const pull = bell(q, 0.46, 0.5, 0.66, 0.68) * k;
        blend(p, fierce, 0.6 * pull);
        p.rot -= 8 * pull;
        p.x -= 1.5 * pull;
        const hope = bell(q, 0.68, 0.7, 0.74, 0.76) * k;
        blend(p, wide, 0.5 * hope);
        p.y -= 2 * hope;
        const look = smoothstep(0.72, 0.76, q) * k;
        p.gazeX = lerp(p.gazeX, 0.6, look);
        p.gazeY = lerp(p.gazeY, -0.45, look);
        blend(p, halfLid, 0.8 * bell(q, 0.74, 0.76, 0.8, 0.82) * k);
        const yuck = smoothstep(0.8, 0.85, q) * k;
        blend(p, squeeze, 0.8 * yuck);
        p.slant += 10 * yuck;
        p.rot -= 9 * yuck;
        p.x -= 2 * yuck;
        p.pear += 0.1 * yuck;
        break;
      }
      case 'snapped': {
        const strike = bell(q, 0.24, 0.245, 0.27, 0.3) * k;
        blend(p, wide, strike);
        p.y -= 3 * strike;
        // Dragged toward the water, then digging in.
        const tug = bell(q, 0.26, 0.3, 0.65, 0.66) * k;
        const dragged = smoothstep(0.3, 0.48, q) - 0.7 * smoothstep(0.5, 0.58, q);
        blend(p, fierce, tug);
        p.x += (2 + 4 * dragged + 1.2 * Math.sin(e / 45)) * tug;
        p.rot += (8 * dragged - 6 * (1 - dragged)) * tug;
        p.stretch -= 0.05 * tug;
        p.blush = Math.max(p.blush, 0.5 * tug);
        // Snap: thrown back on its bottom.
        const snap = bell(q, 0.66, 0.665, 0.72, 0.78) * k;
        blend(p, wide, snap);
        p.rot -= 26 * snap;
        p.x -= 6 * snap;
        p.y -= 6 * bell(q, 0.66, 0.665, 0.68, 0.72) * k;
        const stunned = bell(q, 0.76, 0.8, 0.95, 1) * k;
        blend(p, wide, 0.6 * stunned * (1 - smoothstep(0.84, 0.9, q)));
        blend(p, sad, 0.7 * stunned * smoothstep(0.84, 0.9, q));
        p.gazeX = lerp(p.gazeX, 0.5, stunned);
        p.gazeY = lerp(p.gazeY, -0.5, stunned);
        p.slant += 6 * stunned;
        break;
      }
      default: {
        p.rot += 3 * Math.sin(e / 520) * bell(q, 0.14, 0.2, 0.34, 0.38) * k;
        const perk = bell(q, 0.38, 0.39, 0.44, 0.47) * k;
        blend(p, wide, perk);
        p.y -= 2 * perk;
        p.x += 2 * perk;
        p.slant -= 6 * perk;
        const slump = bell(q, 0.47, 0.5, 0.62, 0.66) * k;
        blend(p, halfLid, 0.9 * slump);
        p.pear += 0.2 * slump;
        p.slant += 6 * slump;
        const yawn = bell(q, 0.56, 0.59, 0.63, 0.66) * k;
        blend(p, squeeze, yawn);
        p.stretch += 0.07 * yawn;
        const doze = smoothstep(0.66, 0.74, q) * k;
        blend(p, asleep, doze);
        p.rot += (10 + 2 * Math.sin(e / 700)) * doze;
        p.pear += 0.3 * doze;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    kit.put('pond', groundX(kit, POND_X), groundY(kit, POND_Y), 0, 1);
    const waterX = groundX(kit, FLOAT_X);
    const waterY = groundY(kit, FLOAT_Y);

    const back = bell(q, 0.01, 0.04, 0.05, 0.075);
    let angle = ROD_REST - 54 * back;
    let bent = false;
    // The end of the line: the float bobbing on the water, unless something has it.
    let endX = waterX;
    let endY = waterY + 0.6 * Math.sin(e / 420);
    let floatShown = true;
    let catchKind: SpriteKind | null = null;
    let catchRot = 0;
    let catchOut = 0;
    let arc = 16;
    let loose = false;
    let mouth: PastimeStage = HUSH;

    switch (v) {
      case 'bigCatch': {
        const nibble = Math.max(bell(q, 0.3, 0.31, 0.33, 0.35), bell(q, 0.36, 0.37, 0.39, 0.41));
        endY += 2.4 * nibble;
        angle += 3 * nibble;
        const fight = bell(q, 0.42, 0.44, 0.69, 0.71);
        angle = lerp(angle, -38 + 7 * Math.sin(e / 90), fight);
        angle = lerp(angle, -78, smoothstep(0.7, 0.76, q));
        bent = fight > 0.3;
        if (q > 0.42 && q < 0.7) {
          floatShown = false;
          endX = waterX + 4 * Math.sin(e / 130);
          endY = waterY + 2;
          if (kit.every(260)) ripple(kit, endX, waterY);
        }
        catchOut = smoothstep(0.7, 0.8, q);
        catchKind = 'catchFish';
        catchRot = 16 * Math.sin(e / 65) * (1 - 0.6 * smoothstep(0.86, 1, q));
        if (kit.once('piku1', 0.3) || kit.once('piku2', 0.36)) {
          ripple(kit, waterX, waterY);
          kit.letter('ぴく', -30, -28, -8);
        }
        if (kit.once('strike', 0.42)) {
          startle(kit);
          splash(kit, waterX, waterY - 2, 3, 20);
          kit.letter('グイッ', 28, -34, 10);
        }
        if (kit.once('gugu', 0.52)) kit.letter('ぐぐぐ…', -36, -30, -10);
        if (kit.once('sweat1', 0.56) || kit.once('sweat2', 0.64)) kit.sweat();
        if (kit.once('out', 0.7)) {
          splash(kit, waterX, waterY - 2, 6, 44);
          kit.letter('ザバーッ', -36, -30, -10);
        }
        if (kit.once('big', 0.8)) {
          sparkle(kit, 30, -18, 4, 16);
          kit.letter('でかっ!', -34, -32, -10);
        }
        const heave = bell(q, 0.7, 0.71, 0.74, 0.78);
        if (heave > 0.05) mouth = say(0.7 * heave, 0);
        else if (fight > 0.1) mouth = say(0.28 + 0.08 * Math.abs(Math.sin(e / 70)), 0);
        else if (q > 0.8) mouth = say(0.55, 1);
        break;
      }
      case 'tiddler': {
        if (q > 0.16 && q < 0.46) {
          floatShown = false;
          endX = waterX + 2 * Math.sin(e / 90);
          endY = waterY + 2;
        }
        const fight = bell(q, 0.17, 0.2, 0.45, 0.47);
        // All that heaving, and the rod hardly bends.
        angle = lerp(angle, -52 + 2.5 * Math.sin(e / 45), fight);
        angle = lerp(angle, -96, smoothstep(0.46, 0.5, q));
        angle = lerp(angle, -80, smoothstep(0.52, 0.6, q));
        const release = smoothstep(0.82, 0.88, q);
        angle = lerp(angle, -56, release);
        catchKind = q < 0.84 ? 'tinyFish' : null;
        catchOut = smoothstep(0.46, 0.56, q) * (q < 0.84 ? 1 : 0);
        arc = 30;
        catchRot = 22 * Math.sin(e / 45);
        if (kit.once('kita', 0.16)) {
          startle(kit);
          ripple(kit, waterX, waterY);
          kit.letter('きたっ!', 28, -34, 10);
        }
        if (kit.once('gunu', 0.26)) kit.letter('ぐぬぬ', -34, -30, -10);
        if (kit.once('sweat1', 0.3) || kit.once('sweat2', 0.38)) kit.sweat();
        if (kit.once('out', 0.46)) {
          splash(kit, waterX, waterY - 2, 2, 24);
          kit.letter('ザバッ', -32, -30, -10);
        }
        if (kit.once('pichi', 0.6)) kit.letter('ぴちぴち', 38, -10, 8);
        if (kit.once('chissa', 0.66)) kit.letter('ちっさ…', -34, -32, -8);
        if (kit.once('let', 0.84)) {
          pointOn(GRIP_X, GRIP_Y, angle, size, 48, 0);
          kit.spawn({ kind: 'tinyFish', life: 520, x: PT.x, y: PT.y + 6, vx: 10, vy: 8, gravity: 160, spin: 300, scale0: 1, scale1: 0.9 });
        }
        if (kit.once('plop', 0.9)) {
          ripple(kit, waterX, waterY);
          kit.letter('ばいばい', -34, -30, -8);
        }
        if (fight > 0.1) mouth = say(0.35 + 0.1 * Math.abs(Math.sin(e / 40)), 0);
        else if (bell(q, 0.46, 0.47, 0.5, 0.54) > 0.1) mouth = say(0.7, 0);
        else if (q > 0.85) mouth = say(0.25, 1);
        break;
      }
      case 'boot': {
        // Snagged: the float goes under and stays under.
        endY += 6 * smoothstep(0.4, 0.46, q);
        if (q > 0.44) floatShown = false;
        const pull = bell(q, 0.46, 0.5, 0.67, 0.69);
        angle = lerp(angle, lerp(-44, -66, smoothstep(0.46, 0.68, q)), pull);
        angle = lerp(angle, -74, smoothstep(0.68, 0.74, q));
        bent = pull > 0.3;
        if (q > 0.44 && q < 0.68) endX = lerp(waterX, waterX - 7, smoothstep(0.46, 0.68, q));
        catchKind = 'oldBoot';
        catchOut = smoothstep(0.68, 0.76, q);
        catchRot = 8 * Math.sin(e / 380);
        if (kit.emotes.music && q > 0.16 && q < 0.38 && kit.every(900)) {
          kit.spawn({ kind: 'note', life: 1_300, x: -24, y: -22, vx: -6, vy: -12, wobble: 3, wobbleRate: 4, scale0: 1.1, scale1: 1.6 });
        }
        if (kit.once('n', 0.42)) kit.letter('ん?', 28, -30, 8);
        if (kit.once('yoisho', 0.5)) kit.letter('よいしょ', -36, -30, -10);
        if (kit.once('zuzu', 0.6)) kit.letter('ずずず…', 30, -30, 8);
        if (kit.once('out', 0.68)) {
          splash(kit, waterX - 6, waterY - 2, 4, 30);
          kit.letter('ザバッ', -32, -30, -10);
        }
        if (kit.once('uge', 0.8)) kit.letter('うげっ', -34, -32, -10);
        const yuck = smoothstep(0.8, 0.85, q);
        if (yuck > 0.1) mouth = say(0.35 * yuck, 0);
        else if (pull > 0.3) mouth = say(0.2, 0);
        break;
      }
      case 'snapped': {
        if (q > 0.24) floatShown = false;
        const tug = bell(q, 0.25, 0.29, 0.65, 0.66);
        angle = lerp(angle, -30 + 9 * Math.sin(e / 70), tug);
        bent = tug > 0.3 && q < 0.66;
        if (q > 0.24 && q < 0.66) {
          endX = waterX + 5 * Math.sin(e / 110);
          endY = waterY + 2;
          if (kit.every(240)) ripple(kit, endX, waterY);
        }
        const snapped = smoothstep(0.66, 0.69, q);
        angle = lerp(angle, -104, snapped);
        angle = lerp(angle, -84, smoothstep(0.7, 0.8, q));
        if (q >= 0.66) {
          loose = true;
          // The float, free, drifting off across the pond.
          const drift = smoothstep(0.66, 1, q);
          kit.put('bobber', waterX + 12 * drift, waterY + 0.5 * Math.sin(e / 400), 6 * Math.sin(e / 500), 1, 1 - smoothstep(0.84, 1, q));
        }
        if (kit.once('strike', 0.24)) {
          startle(kit);
          splash(kit, waterX, waterY - 2, 3, 22);
          kit.letter('グイッ!!', 28, -34, 10);
        }
        if (kit.once('gunu', 0.36)) kit.letter('ぐぬぬぬ', -38, -30, -10);
        if (pulse(kit, 0.4, 0.64, 3, 0)) kit.sweat();
        if (kit.once('snap', 0.66)) {
          pointOn(GRIP_X, GRIP_Y, angle, size, 44, 10);
          kit.spawn({ kind: 'burst', life: 240, x: PT.x, y: PT.y, scale0: 0.35, scale1: 0.7 });
          kit.letter('ぷつん', -32, -34, -10);
        }
        if (kit.once('a', 0.82)) kit.letter('あ…', 28, -30, 8);
        const snap = bell(q, 0.66, 0.665, 0.72, 0.78);
        if (snap > 0.1) mouth = say(0.8 * snap, 0);
        else if (tug > 0.1) mouth = say(0.3 + 0.08 * Math.abs(Math.sin(e / 50)), 0);
        else if (q > 0.76) mouth = say(0.2, 0);
        break;
      }
      default: {
        endY += 1.6 * bell(q, 0.38, 0.385, 0.4, 0.42);
        // Its grip goes slack and the rod droops.
        angle = lerp(angle, -26, smoothstep(0.66, 0.8, q));
        if (kit.emotes.music && q > 0.15 && q < 0.36 && kit.every(900)) {
          kit.spawn({ kind: 'note', life: 1_300, x: -24, y: -22, vx: -6, vy: -12, wobble: 3, wobbleRate: 4, scale0: 1.1, scale1: 1.6 });
        }
        if (kit.once('o', 0.385)) {
          ripple(kit, waterX, waterY);
          kit.letter('お?', 28, -32, 10);
        }
        if (kit.once('shiin', 0.48)) kit.letter('しーん', -36, -30, -8);
        if (kit.once('fua', 0.57)) kit.letter('ふぁ〜', 28, -32, 10);
        if (kit.once('z1', 0.7) || kit.once('z2', 0.8) || kit.once('z3', 0.9)) snooze(kit);
        // Behind its back, a fish leaps clean out of the water.
        if (q > 0.78 && q < 0.86) {
          const u = (q - 0.78) / 0.08;
          kit.put('catchFish', groundX(kit, lerp(57, 33, u)), groundY(kit, 28 - 26 * Math.sin(Math.PI * u)), lerp(-60, -120, u), 0.55);
        }
        if (kit.once('leap', 0.78)) {
          splash(kit, groundX(kit, 56), groundY(kit, 26), 3, 26);
          kit.letter('ぴょん', 34, -34, 10);
        }
        if (kit.once('in', 0.86)) {
          splash(kit, groundX(kit, 34), groundY(kit, 26), 3, 20);
          ripple(kit, groundX(kit, 34), groundY(kit, 26.5));
        }
        const perk = bell(q, 0.38, 0.39, 0.44, 0.47);
        const yawn = bell(q, 0.56, 0.59, 0.63, 0.66);
        if (yawn > 0.05) mouth = say(0.9 * yawn, 0);
        else if (perk > 0.1) mouth = say(0.25, 0);
        else if (q > 0.7) mouth = say(0.1, 0);
        break;
      }
    }

    // The rod, and where its tip is.
    kit.put(bent ? 'rodBent' : 'rod', GRIP_X, GRIP_Y, angle);
    pointOn(GRIP_X, GRIP_Y, angle, size, bent ? 44 : 48, bent ? 10 : 0);
    const tipX = PT.x;
    const tipY = PT.y;
    if (q < 0.12) {
      // Cast: from the tip, up and over, to the water.
      const fly = smoothstep(0.06, 0.12, q);
      endX = lerp(tipX, endX, fly);
      endY = lerp(tipY + 7, endY, fly) - 22 * Math.sin(Math.PI * fly);
    }
    if (catchKind && catchOut > 0) {
      endX = lerp(endX, tipX, catchOut);
      endY = lerp(endY, tipY + 6, catchOut) - arc * Math.sin(Math.PI * catchOut);
    }
    if (loose) {
      // What is left of the line, curling from the tip.
      endX = tipX + 3 + 2 * Math.sin(e / 200);
      endY = tipY + 9;
    }
    span(kit, 'reelLine', tipX, tipY, endX, endY);
    if (catchKind && catchOut > 0.02) {
      // The float rides the line above whatever is on the hook.
      kit.put('bobber', lerp(tipX, endX, 0.55), lerp(tipY, endY, 0.55), 0, 0.8);
      kit.put(catchKind, endX, endY, catchRot, 1);
      if (catchKind === 'oldBoot' && catchOut > 0.9 && kit.every(190)) {
        pointOn(endX, endY, catchRot, size, 14, 25);
        kit.spawn({ kind: 'drop', life: 420, x: PT.x, y: PT.y, vy: 20, gravity: 140, scale0: 0.5, scale1: 0.45 });
      }
    } else if (floatShown && !loose) {
      kit.put('bobber', endX, endY, 0, 1);
    }
    if (kit.once('plop', 0.12)) {
      ripple(kit, waterX, waterY);
      kit.letter('ぽちゃ', 34, -10, 8);
    }
    if (floatShown && q > 0.14 && q < 0.4 && kit.every(1_500)) ripple(kit, waterX, waterY);

    // Both hands on the rod, but one free to wave goodbye.
    kit.hand(GRIP_X, GRIP_Y);
    if (v === 'tiddler' && q > 0.88 && q < 0.98) kit.hand(-29, -16, 5 * Math.sin(e / 80));
    else {
      pointOn(GRIP_X, GRIP_Y, angle, size, -8, 0);
      kit.hand(PT.x, PT.y);
    }
    return mouth;
  },
};

// ── kite ─────────────────────────────────────────────────────────────────────
// Out on a string from its right hand. It soars and loops the loop; it turns
// in the wind and wraps it up like a parcel; a gust takes it, string and all;
// or there is simply no wind, however hard it runs.

const KITE = { x: 0, y: 0, rot: 0, scale: 1, opacity: 1, held: true, endX: 0, endY: 0 };
const STRING_X = 24;
const STRING_Y = 2;

/** Where the kite is, for each way it can go. */
function kiteAt(q: number, e: number, v: string): typeof KITE {
  KITE.scale = 1;
  KITE.opacity = 1;
  KITE.held = true;
  if (v === 'noWind') {
    // Held up high, thrown, and down it comes.
    const toss = smoothstep(0.14, 0.19, q);
    const flop = smoothstep(0.19, 0.26, q);
    KITE.x = lerp(lerp(0, 22, toss), 36, flop) + 4 * Math.sin(e / 60) * toss * (1 - flop);
    KITE.y = lerp(lerp(-62, -62, toss), 15, flop * flop);
    KITE.rot = lerp(0, -80, flop) + 20 * Math.sin(e / 70) * toss * (1 - flop);
    // Dragged along the floor.
    const drag = bell(q, 0.28, 0.32, 0.48, 0.52);
    KITE.y -= 2.2 * Math.abs(Math.sin(e / 100)) * drag;
    KITE.rot += 7 * Math.sin(e / 100) * drag;
    // A breath of wind, and then none.
    const breeze = bell(q, 0.68, 0.71, 0.75, 0.78);
    KITE.y -= 11 * breeze;
    KITE.rot = lerp(KITE.rot, -40, breeze);
    return KITE;
  }
  // Up from low on its right as it runs.
  const rise = smoothstep(0.04, 0.3, q);
  KITE.x = lerp(44, 32, rise) + 9 * Math.sin(e / 900) * rise;
  KITE.y = lerp(16, -50, rise) + 6 * Math.sin(e / 650) * rise;
  KITE.rot = lerp(-70, 0, rise) + 10 * Math.sin(e / 700);
  if (v === 'soar' && q > 0.58 && q < 0.68) {
    // Loop the loop.
    const turn = smoothstep(0.58, 0.68, q) * Math.PI * 2;
    KITE.x += 12 * Math.sin(turn);
    KITE.y -= 12 * (1 - Math.cos(turn));
    KITE.rot += (turn * 180) / Math.PI;
  } else if (v === 'tangled' && q > 0.42) {
    // The wind turns, and it comes round and round it.
    const u = smoothstep(0.44, 0.68, q);
    const lurch = smoothstep(0.42, 0.46, q);
    const theta = (-55 + 540 * u) * RAD;
    const radius = lerp(56, 31, u);
    KITE.x = lerp(KITE.x, radius * Math.cos(theta), lurch);
    KITE.y = lerp(KITE.y, radius * Math.sin(theta) - 4, lurch);
    // Tail outward, so it never trails across its face.
    KITE.rot = lerp(KITE.rot, (theta / RAD) - 90, lurch);
    KITE.opacity = q < 0.68 ? 1 : 0;
  } else if (v === 'away' && q > 0.52) {
    // Up and away, smaller and smaller with distance.
    const u = smoothstep(0.52, 1, q);
    KITE.x += 8 * smoothstep(0.52, 0.55, q) + 22 * u;
    KITE.y -= 6 * smoothstep(0.52, 0.55, q) + 14 * u;
    KITE.scale = 1 - 0.65 * u;
    KITE.opacity = 1 - smoothstep(0.9, 1, q);
    KITE.held = q < 0.53;
    KITE.endX = KITE.x - 6 - 4 * u;
    KITE.endY = KITE.y + 36 * KITE.scale + 3 * Math.sin(e / 300);
  }
  return KITE;
}

const kite: PastimeDef = {
  ms: 9_800,
  versions: [
    { name: 'soar', feelings: ['joy', 'excited', 'proud'], weight: 2 },
    { name: 'tangled', feelings: ['embarrassed', 'confused', 'laugh'] },
    { name: 'away', feelings: ['sad', 'cry', 'shock'] },
    { name: 'noWind', feelings: ['sulk', 'bored', 'sad'] },
  ],
  leans: { day: 2.5, morning: 1.4, evening: 0.6, night: 0, happy: 2, glum: 0.6, tired: 0.4 },

  pose(p, { q, e, v, k }) {
    const at = kiteAt(q, e, v);
    if (v === 'noWind') {
      const up = bell(q, 0.03, 0.07, 0.13, 0.16) * k;
      p.stretch += 0.08 * up;
      p.y -= 2 * up;
      p.gazeY = lerp(p.gazeY, -0.8, up);
      blend(p, happy, 0.6 * up);
      const watch = bell(q, 0.16, 0.18, 0.26, 0.28) * k;
      p.gazeX = lerp(p.gazeX, 0.6, watch);
      p.gazeY = lerp(p.gazeY, lerp(-0.7, 0.6, smoothstep(0.19, 0.26, q)), watch);
      // Running up and down, towing it.
      const run = bell(q, 0.28, 0.32, 0.48, 0.52) * k;
      p.x += 6 * Math.sin(e / 230) * run;
      p.y -= 2.4 * Math.abs(Math.sin(e / 115)) * run;
      blend(p, fierce, 0.5 * run);
      p.rot += 6 * Math.cos(e / 230) * run;
      // A wet finger held up to the wind.
      const test = bell(q, 0.52, 0.56, 0.66, 0.68) * k;
      p.gazeX = lerp(p.gazeX, 0.3, test);
      p.gazeY = lerp(p.gazeY, -0.8, test);
      p.slant += 6 * test;
      blend(p, halfLid, 0.4 * test);
      const hope = bell(q, 0.68, 0.7, 0.75, 0.78) * k;
      blend(p, wide, hope);
      p.gazeX = lerp(p.gazeX, 0.7, hope);
      p.gazeY = lerp(p.gazeY, 0.4, hope);
      p.y -= 2 * hope;
      const sulk = smoothstep(0.79, 0.86, q) * k;
      blend(p, halfLid, 0.85 * sulk);
      p.pear += 0.35 * sulk;
      p.rot -= 6 * sulk;
      p.slant += 8 * sulk;
      return;
    }
    // Running with it until it takes.
    const run = bell(q, 0.02, 0.05, 0.24, 0.3) * k;
    p.x -= 5 * Math.sin(e / 130) * run + 3 * run;
    p.y -= 3 * Math.abs(Math.sin(e / 130)) * run;
    p.rot += 6 * Math.sin(e / 130) * run;
    blend(p, happy, 0.6 * run);
    // Eyes on the kite.
    const watch = bell(q, 0.1, 0.2, 0.94, 0.99) * k;
    p.gazeX = lerp(p.gazeX, clamp(at.x / 38, -1, 1), watch);
    p.gazeY = lerp(p.gazeY, clamp(at.y / 40, -1, 1), watch);
    if (v === 'soar') {
      const flying = smoothstep(0.3, 0.36, q) * k;
      blend(p, happy, 0.75 * flying);
      p.blush = Math.max(p.blush, 0.45 * flying);
      p.y -= 1.5 * Math.max(0, Math.sin(e / 300)) * flying;
      blend(p, wide, 0.6 * bell(q, 0.58, 0.6, 0.64, 0.68) * k);
      p.y -= 3 * Math.abs(Math.sin(e / 140)) * smoothstep(0.86, 0.9, q) * k;
    } else if (v === 'tangled') {
      blend(p, happy, 0.6 * bell(q, 0.3, 0.34, 0.4, 0.42) * k);
      const spin = bell(q, 0.42, 0.46, 0.66, 0.68) * k;
      blend(p, wide, spin);
      p.rot += 10 * clamp(at.x / 40, -1, 1) * spin;
      const bonk = bell(q, 0.68, 0.685, 0.72, 0.76) * k;
      blend(p, squeeze, bonk);
      p.stretch -= 0.1 * bonk;
      const tied = smoothstep(0.72, 0.78, q) * k;
      p.stretch -= 0.04 * tied;
      p.x += 1.1 * Math.sin(e / 40) * tied * bell(q, 0.74, 0.76, 0.86, 0.9);
      p.slant += 8 * tied;
      p.gazeY = lerp(p.gazeY, -0.8, tied);
      p.gazeX = lerp(p.gazeX, 0, tied);
      p.blush = Math.max(p.blush, 0.7 * tied);
    } else {
      blend(p, happy, 0.7 * bell(q, 0.3, 0.34, 0.5, 0.52) * k);
      const gust = bell(q, 0.52, 0.53, 0.6, 0.64) * k;
      blend(p, wide, gust);
      const jump = bell(q, 0.54, 0.56, 0.58, 0.62) * k;
      p.y -= 9 * jump;
      p.stretch += 0.1 * jump;
      const gone = smoothstep(0.68, 0.8, q) * k;
      blend(p, sad, 0.9 * gone);
      p.lid = Math.max(p.lid, 0.2 * gone);
      p.pear += 0.2 * gone;
    }
  },

  stage(kit) {
    const { q, e, v } = kit;
    const at = kiteAt(q, e, v);
    let mouth: PastimeStage = HUSH;
    if (v === 'noWind') {
      if (q < 0.15) {
        kit.put('kite', at.x, at.y, at.rot, 1);
        kit.hand(-8, -44);
        kit.hand(8, -44);
      } else {
        kit.put('kite', at.x, at.y, at.rot, 1);
        const test = bell(q, 0.52, 0.56, 0.66, 0.68);
        if (test > 0.3) kit.hand(25, -24, 0, -0.5 * Math.sin(e / 90));
        else kit.hand(STRING_X, STRING_Y);
        span(kit, 'kiteString', STRING_X, STRING_Y, at.x, at.y);
      }
      if (kit.once('ei', 0.14)) kit.letter('えいっ', 28, -34, 10);
      if (kit.once('pesha', 0.26)) {
        kit.spawn({ kind: 'dust', life: 500, x: 36, y: 22, vx: 10, vy: -4, scale0: 1, scale1: 1.6 });
        kit.letter('ぺしゃ', -32, -28, -10);
      }
      if (kit.once('zuru', 0.32)) kit.letter('ずるずる', -38, -30, -10);
      if (q > 0.3 && q < 0.5 && kit.every(260)) {
        kit.spawn({ kind: 'dust', life: 420, x: at.x - 4, y: 23, vx: -8, vy: -4, scale0: 0.8, scale1: 1.4 });
      }
      if (q > 0.36 && q < 0.48 && kit.every(700)) kit.sweat();
      if (kit.once('shin', 0.58)) kit.letter('しーん', -36, -30, -8);
      if (kit.once('fuwa', 0.69)) kit.letter('ふわっ', 30, -30, 10);
      if (kit.once('pata', 0.77)) kit.letter('ぱたっ', 30, -26, 8);
      const run = bell(q, 0.28, 0.32, 0.48, 0.52);
      const hope = bell(q, 0.68, 0.7, 0.75, 0.78);
      if (hope > 0.1) mouth = say(0.4, 0.2);
      else if (run > 0.1) mouth = say(0.3 + 0.1 * Math.abs(Math.sin(e / 115)), 0);
      else if (q < 0.15) mouth = say(0.35, 1);
      return mouth;
    }

    if (at.opacity > 0.02) kit.put('kite', at.x, at.y, at.rot, at.scale, at.opacity);
    if (at.held && at.opacity > 0.5) {
      span(kit, 'kiteString', STRING_X, STRING_Y, at.x, at.y);
    } else if (!at.held && at.opacity > 0.02) {
      span(kit, 'kiteString', at.x, at.y, at.endX, at.endY, at.opacity);
    }
    const run = bell(q, 0.02, 0.05, 0.24, 0.3);
    if (kit.once('run', 0.08)) kit.letter('たたたっ', -38, -28, -10);
    if (kit.once('up', 0.3)) {
      kit.letter('あがった!', -38, -32, -10);
      kit.spawn({ kind: 'glint', life: 520, x: at.x, y: at.y - 18, scale0: 0.6, scale1: 1.5, spin: 160 });
    }

    if (v === 'soar') {
      // A tug on the string now and then.
      kit.hand(STRING_X, STRING_Y, 0, -2.5 * Math.max(0, Math.sin(e / 300)));
      if (kit.once('loop', 0.6)) kit.letter('くるん', -34, -34, -10);
      if (kit.once('oo', 0.68)) sparkle(kit, at.x, at.y, 4, 16);
      if (kit.once('yay', 0.86)) kit.letter('わーい', -36, -30, -10);
      mouth = q > 0.3 ? say(0.35 + 0.1 * Math.max(0, Math.sin(e / 300)), 1) : run > 0.1 ? say(0.3, 0.8) : HUSH;
      return mouth;
    }
    if (v === 'tangled') {
      const wound = smoothstep(0.5, 0.68, q);
      if (wound > 0.02) kit.put('kiteWrap', 0, 0, 0, 1, wound);
      if (q >= 0.68) {
        // Pinned, wriggling.
        kit.put('kiteWreck', 0, -25, -4 + 3 * Math.sin(e / 300), 1.2);
        kit.hand(-25, 14, 0.8 * Math.sin(e / 45));
        kit.hand(25, 14, -0.8 * Math.sin(e / 45));
      } else {
        kit.hand(STRING_X, STRING_Y);
      }
      if (kit.once('hyu', 0.42)) kit.letter('ひゅっ', -34, -34, -10);
      if (kit.once('guru', 0.52)) kit.letter('ぐるぐる', 32, -36, 10);
      if (kit.once('bofu', 0.68)) {
        kit.spawn({ kind: 'burst', life: 240, x: 0, y: -32, scale0: 0.35, scale1: 0.7 });
        kit.letter('ぼふっ', 28, -38, 10);
      }
      if (kit.once('sweat', 0.8)) kit.sweat();
      if (kit.once('mogo', 0.84)) kit.letter('うごけない', -40, -28, -10);
      const spin = bell(q, 0.42, 0.46, 0.66, 0.68);
      if (spin > 0.1) mouth = say(0.45, 0);
      else if (q > 0.72) mouth = say(0.2, 0.2);
      else if (q > 0.3) mouth = say(0.35, 1);
      return mouth;
    }
    // Away: the string slips, a grab at it, and a long look after it.
    const reach = bell(q, 0.53, 0.55, 0.6, 0.64);
    if (reach > 0.3) kit.hand(30, -26, 0, -2 * reach);
    else if (q < 0.53) kit.hand(STRING_X, STRING_Y);
    else if (q > 0.7 && q < 0.95) kit.hand(29, -16, 4 * Math.sin(e / 90));
    if (kit.once('byu', 0.52)) {
      kit.spawn({ kind: 'puff', life: 520, x: -30, y: -20, vx: 60, vy: -10, scale0: 0.8, scale1: 1.5 });
      kit.letter('びゅうっ', -38, -32, -10);
    }
    if (kit.once('a', 0.56)) {
      startle(kit);
      kit.letter('あっ!', 26, -36, 10);
    }
    if (kit.once('aa', 0.76)) kit.letter('あ〜…', -34, -30, -8);
    if (kit.once('tear', 0.86)) kit.tear();
    const gasp = bell(q, 0.52, 0.53, 0.62, 0.66);
    if (gasp > 0.1) mouth = say(0.6 * gasp, 0);
    else if (q > 0.66) mouth = say(0.25, 0);
    else if (q > 0.3) mouth = say(0.35, 1);
    return mouth;
  },
};

// ── painting ─────────────────────────────────────────────────────────────────
// An easel beside it, a palette in its left hand, a brush in its right. It
// sizes up the view like a proper painter and makes a masterpiece; or smears
// it with its own arm and scrubs it into mud; or taps its cheek while it
// thinks and wipes its brow with a loaded brush; or drips a great blot, stares,
// and turns the blot into a little round friend.

const EASEL_X = 39;
const EASEL_Y = 1;
const PALETTE_X = -17;
const PALETTE_Y = 19;
const BRUSH = { x: 0, y: 0, rot: 0 };

/** Move the brush toward a spot, by `w`. The tip is at (x, y); the handle points along `rot`. */
function brushTo(x: number, y: number, rot: number, w: number): void {
  if (w <= 0) return;
  BRUSH.x = lerp(BRUSH.x, x, w);
  BRUSH.y = lerp(BRUSH.y, y, w);
  BRUSH.rot = lerp(BRUSH.rot, rot, w);
}

/** Loading the brush on the palette. */
const dip = (w: number): void => brushTo(PALETTE_X + 3, PALETTE_Y - 5, -24, w);

/** Working the canvas: lively strokes over the middle of it. */
function strokes(cx: number, cy: number, e: number, w: number, reach = 1, pace = 1): void {
  brushTo(cx + 7 * reach * Math.sin((e / 110) * pace), cy - 1 + 5 * reach * Math.sin((e / 170) * pace), 140, w);
}

/** Which canvas is on the easel. */
function canvasFor(q: number, v: string): SpriteKind {
  switch (v) {
    case 'smudge':
      return q < 0.2 ? 'canvasBlank' : q < 0.39 ? 'canvasSketch' : q < 0.62 ? 'canvasSmudge' : 'canvasMess';
    case 'facePaint':
      return q < 0.18 ? 'canvasBlank' : q < 0.7 ? 'canvasSketch' : 'canvasArt';
    case 'accident':
      return q < 0.18 ? 'canvasBlank' : q < 0.4 ? 'canvasSketch' : q < 0.7 ? 'canvasBlot' : 'canvasPal';
    default:
      return q < 0.28 ? 'canvasBlank' : q < 0.6 ? 'canvasSketch' : 'canvasArt';
  }
}

const painting: PastimeDef = {
  ms: 10_000,
  versions: [
    { name: 'masterpiece', feelings: ['proud', 'joy', 'love'], weight: 2 },
    { name: 'smudge', feelings: ['sad', 'angry', 'sulk'] },
    { name: 'facePaint', feelings: ['embarrassed', 'laugh', 'confused'] },
    { name: 'accident', feelings: ['love', 'proud', 'smug', 'joy'] },
  ],
  leans: { day: 1.5, morning: 1.2, happy: 1.6, glum: 1.3, stressed: 0.8 },

  pose(p, { q, e, v, k }) {
    // Mostly, eyes on the canvas.
    const working = bell(q, 0.04, 0.1, 0.9, 0.96) * k;
    p.gazeX = lerp(p.gazeX, 0.75, working);
    p.gazeY = lerp(p.gazeY, -0.05, working);
    switch (v) {
      case 'masterpiece': {
        // Brush held up at arm's length, one eye shut, sizing up the view.
        const measure = bell(q, 0.04, 0.07, 0.13, 0.15) * k;
        p.wink = Math.max(p.wink, measure);
        p.gazeX = lerp(p.gazeX, 0.6, measure);
        p.gazeY = lerp(p.gazeY, -0.5, measure);
        p.slant -= 4 * measure;
        const painting = bell(q, 0.2, 0.24, 0.6, 0.64) * k;
        p.slant -= 6 * painting;
        p.rot += 4 * painting;
        p.blush = Math.max(p.blush, 0.3 * painting);
        // A step back to judge it.
        const judge = bell(q, 0.65, 0.7, 0.78, 0.81) * k;
        p.x -= 3 * judge;
        p.rot -= 7 * judge;
        blend(p, halfLid, 0.7 * judge);
        const delight = smoothstep(0.8, 0.85, q) * k;
        blend(p, happy, delight);
        p.blush = Math.max(p.blush, 0.7 * delight);
        p.y -= 3 * Math.abs(Math.sin(e / 150)) * delight;
        break;
      }
      case 'smudge': {
        const painting = bell(q, 0.1, 0.14, 0.34, 0.36) * k;
        p.slant -= 6 * painting;
        p.rot += 4 * painting;
        const shock = bell(q, 0.4, 0.41, 0.46, 0.49) * k;
        blend(p, wide, shock);
        p.y -= 3 * bell(q, 0.4, 0.41, 0.43, 0.47) * k;
        // Scrubbing at it, faster and faster.
        const scrub = bell(q, 0.48, 0.5, 0.68, 0.71) * k;
        blend(p, fierce, 0.8 * scrub);
        p.x += 0.9 * Math.sin(e / 35) * scrub;
        p.rot += 5 * scrub;
        p.blush = Math.max(p.blush, 0.4 * scrub);
        const dismay = smoothstep(0.72, 0.8, q) * k;
        blend(p, sad, dismay);
        p.pear += 0.3 * dismay;
        p.gazeY = lerp(p.gazeY, 0.2, dismay);
        break;
      }
      case 'facePaint': {
        const painting = bell(q, 0.08, 0.12, 0.28, 0.31) * k;
        p.slant -= 6 * painting;
        // Hmm, tapping its cheek with the brush.
        const think = bell(q, 0.31, 0.34, 0.48, 0.5) * k;
        p.gazeX = lerp(p.gazeX, -0.5, think);
        p.gazeY = lerp(p.gazeY, -0.6, think);
        p.slant += 6 * think;
        p.rot -= 5 * think;
        const idea = bell(q, 0.49, 0.5, 0.53, 0.56) * k;
        blend(p, wide, 0.8 * idea);
        p.y -= 2.5 * idea;
        // Painting with gusto.
        const busy = bell(q, 0.53, 0.56, 0.69, 0.72) * k;
        p.slant -= 8 * busy;
        p.rot += 5 * busy;
        p.y -= 1.2 * Math.abs(Math.sin(e / 120)) * busy;
        p.blush = Math.max(p.blush, 0.4 * busy);
        // Then: what is that on its forehead?
        const notice = bell(q, 0.79, 0.81, 0.86, 0.88) * k;
        p.gazeX = lerp(p.gazeX, 0, notice);
        p.gazeY = lerp(p.gazeY, -1, notice);
        blend(p, wide, 0.8 * notice);
        const sheepish = smoothstep(0.86, 0.91, q) * k;
        blend(p, happy, 0.85 * sheepish);
        p.blush = Math.max(p.blush, 0.9 * sheepish);
        p.rot += 4 * Math.sin(e / 160) * sheepish;
        break;
      }
      default: {
        const painting = bell(q, 0.08, 0.12, 0.28, 0.3) * k;
        p.slant -= 6 * painting;
        const drip = bell(q, 0.37, 0.38, 0.43, 0.46) * k;
        blend(p, wide, drip);
        p.y -= 2.5 * bell(q, 0.39, 0.4, 0.42, 0.46) * k;
        // A long hard look, head on one side, then the other.
        const study = bell(q, 0.44, 0.47, 0.55, 0.57) * k;
        blend(p, wide, 0.4 * study);
        p.slant += 10 * study;
        p.rot += 8 * Math.sin(e / 380) * study;
        const idea = bell(q, 0.56, 0.57, 0.6, 0.63) * k;
        blend(p, wide, idea);
        p.y -= 3 * idea;
        const love = smoothstep(0.72, 0.78, q) * k;
        blend(p, happy, love);
        p.blush = Math.max(p.blush, 0.8 * love);
        p.rot += 5 * Math.sin(e / 250) * love;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    const cx = groundX(kit, EASEL_X);
    const cy = groundY(kit, EASEL_Y);
    kit.put('easel', cx, cy, 0, 1);
    kit.put(canvasFor(q, v), cx, cy, 0, 1);
    kit.put('paintPalette', PALETTE_X, PALETTE_Y, 8, 0.9);

    // The brush starts held up, at rest.
    BRUSH.x = 27;
    BRUSH.y = -6;
    BRUSH.rot = 125;
    let mouth: PastimeStage = HUSH;
    switch (v) {
      case 'masterpiece': {
        brushTo(30, -26, 90, bell(q, 0.04, 0.07, 0.13, 0.15));
        dip(bell(q, 0.15, 0.17, 0.19, 0.21));
        strokes(cx, cy, e, bell(q, 0.21, 0.23, 0.33, 0.35));
        dip(bell(q, 0.35, 0.37, 0.39, 0.41));
        strokes(cx, cy, e, bell(q, 0.41, 0.43, 0.57, 0.58), 0.8, 1.4);
        // The final flourish: one big sweep.
        const flourish = bell(q, 0.57, 0.58, 0.62, 0.64);
        brushTo(cx + lerp(-3, 10, smoothstep(0.58, 0.62, q)), cy - 6 + 4 * Math.sin(smoothstep(0.58, 0.62, q) * Math.PI), 135, flourish);
        if (kit.once('jii', 0.06)) kit.letter('じーっ', -36, -30, -10);
        if (kit.once('sassa', 0.24)) kit.letter('サッサッ', -38, -30, -10);
        if (kit.once('sha', 0.6)) {
          kit.letter('シャッ', 30, -30, 10);
          sparkle(kit, groundX(kit, EASEL_X), groundY(kit, EASEL_Y), 4, 17);
        }
        if (kit.once('fumu', 0.7)) kit.letter('ふむ…', -34, -30, -8);
        if (kit.once('dekita', 0.81)) {
          kit.letter('できた!', -36, -34, -10);
          if (kit.emotes.love) kit.spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
        }
        if (q > 0.81) mouth = say(0.5, 1);
        else if (bell(q, 0.21, 0.23, 0.57, 0.58) > 0.3) mouth = say(0.12, 0.3);
        break;
      }
      case 'smudge': {
        dip(bell(q, 0.05, 0.07, 0.09, 0.11));
        strokes(cx, cy, e, bell(q, 0.11, 0.13, 0.33, 0.35));
        // Off to the palette: its arm drags right across the wet canvas.
        const drag = smoothstep(0.36, 0.4, q);
        brushTo(cx + lerp(10, -9, drag), cy + lerp(-5, 6, drag), 140, bell(q, 0.35, 0.36, 0.4, 0.42));
        // Scrubbing at the smear.
        brushTo(cx + 6 * Math.sin(e / 38), cy + 1 + 3 * Math.sin(e / 55), 140, bell(q, 0.48, 0.5, 0.68, 0.71));
        brushTo(28, 10, 140, smoothstep(0.72, 0.78, q));
        if (kit.once('zuri', 0.39)) kit.letter('ずりっ', 30, -32, 10);
        if (kit.once('a', 0.41)) {
          startle(kit);
          kit.letter('あっ!', -32, -32, -10);
        }
        if (kit.once('goshi', 0.5)) kit.letter('ゴシゴシ', -38, -30, -10);
        if (pulse(kit, 0.52, 0.7, 3, 0)) kit.sweat();
        if (kit.once('aa', 0.78)) {
          kit.letter('あーあ…', -36, -28, -8);
          if (kit.emotes.manga) kit.spawn({ kind: 'gloom', life: 1_400, x: 0, y: -36, scale0: 0.9, scale1: 1 });
        }
        const shock = bell(q, 0.4, 0.41, 0.46, 0.49);
        const scrub = bell(q, 0.48, 0.5, 0.68, 0.71);
        if (shock > 0.1) mouth = say(0.6 * shock, 0);
        else if (scrub > 0.1) mouth = say(0.25, 0);
        else if (q > 0.74) mouth = say(0.15, 0);
        break;
      }
      case 'facePaint': {
        dip(bell(q, 0.04, 0.06, 0.08, 0.1));
        strokes(cx, cy, e, bell(q, 0.1, 0.12, 0.28, 0.3));
        // Tap, tap, tap on its cheek.
        const think = bell(q, 0.31, 0.33, 0.48, 0.5);
        const tap = Math.abs(Math.sin(((q - 0.33) / 0.06) * Math.PI));
        brushTo(17 + 2.5 * tap, 9 - 1.5 * tap, 28, think);
        strokes(cx, cy, e, bell(q, 0.52, 0.54, 0.68, 0.7), 1.1, 1.6);
        // Wiping its brow with the loaded brush.
        const wipe = smoothstep(0.72, 0.76, q);
        brushTo(lerp(15, -7, wipe), lerp(-17, -19, wipe), 12, bell(q, 0.71, 0.72, 0.76, 0.78));
        const dots = smoothstep(0.34, 0.35, q) * 0.6 + smoothstep(0.4, 0.41, q) * 0.2 + smoothstep(0.46, 0.47, q) * 0.2;
        if (dots > 0.02) kit.put('paintDots', 15, 10, 0, 0.7 + 0.5 * dots, clamp(dots * 1.6, 0, 1));
        const smear = smoothstep(0.73, 0.76, q);
        if (smear > 0.02) kit.put('paintSmear', 3, -18.5, -4, 1.7 * smear);
        if (kit.once('uun', 0.33)) kit.letter('うーん', -34, -32, -10);
        if (pulse(kit, 0.34, 0.5, 3, 0)) kit.letter('ぽん', 30, -4, 10);
        if (kit.once('idea', 0.5)) {
          if (kit.emotes.idea) kit.spawn({ kind: 'bulb', life: 900, x: -22, y: -30, vy: -4, scale0: 0.8, scale1: 1.1 });
          kit.letter('ひらめいた', 26, -36, 10);
        }
        if (kit.once('fuu', 0.74)) kit.letter('ふぅ', -32, -30, -8);
        if (kit.once('n', 0.8)) kit.letter('ん?', 28, -34, 10);
        if (kit.once('ehe', 0.88)) {
          kit.letter('えへへ', 28, -32, 10);
          kit.sweat();
        }
        if (q > 0.86) mouth = say(0.4, 1);
        else if (bell(q, 0.79, 0.81, 0.86, 0.88) > 0.2) mouth = say(0.35, 0);
        else if (think > 0.3) mouth = say(0.12, 0);
        break;
      }
      default: {
        dip(bell(q, 0.04, 0.06, 0.08, 0.1));
        strokes(cx, cy, e, bell(q, 0.1, 0.12, 0.27, 0.29));
        // Loaded right up, and held over the canvas a moment too long.
        dip(bell(q, 0.29, 0.31, 0.33, 0.35));
        brushTo(cx - 2, cy - 12, 135, bell(q, 0.35, 0.36, 0.41, 0.43));
        // Two quick dabs: eyes.
        const dab = Math.abs(Math.sin(((q - 0.6) / 0.05) * Math.PI));
        brushTo(cx + (q < 0.65 ? -1.2 : 3.2) + 1.5 * dab, cy - 1.5 - 2 * dab, 140, bell(q, 0.59, 0.6, 0.69, 0.71));
        if (kit.once('drip', 0.37)) {
          kit.spawn({ kind: 'paintDrop', life: 300, x: cx - 2.4, y: cy - 10, vy: 30, gravity: 200, scale0: 1.1, scale1: 1.3 });
        }
        if (kit.once('bota', 0.4)) {
          startle(kit);
          kit.letter('ぼたっ', -34, -32, -10);
        }
        if (kit.once('sweat', 0.45)) kit.sweat();
        if (kit.once('idea', 0.57)) {
          if (kit.emotes.idea) kit.spawn({ kind: 'bulb', life: 900, x: -22, y: -30, vy: -4, scale0: 0.8, scale1: 1.1 });
          kit.letter('そうだ!', 28, -36, 10);
        }
        if (pulse(kit, 0.6, 0.7, 2, 0)) kit.letter('ちょん', 30, -26, 10);
        if (kit.once('pal', 0.71)) {
          sparkle(kit, cx, cy, 4, 16);
          kit.letter('かわいい!', -38, -32, -10);
        }
        if (kit.emotes.love && q > 0.74 && q < 0.95 && kit.every(700)) {
          kit.spawn({ kind: 'heart', life: 1_300, x: 20 * kit.flip(), y: -22, vx: 4 * kit.flip(), vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.2 });
        }
        const drip = bell(q, 0.37, 0.38, 0.43, 0.46);
        if (drip > 0.1) mouth = say(0.55 * drip, 0);
        else if (q > 0.72) mouth = say(0.45, 1);
        break;
      }
    }
    kit.put('artBrush', BRUSH.x, BRUSH.y, BRUSH.rot, 1);
    pointOn(BRUSH.x, BRUSH.y, BRUSH.rot, size, 18, 0);
    kit.hand(PT.x, PT.y);
    kit.hand(PALETTE_X - 8, PALETTE_Y + 3);
    return mouth;
  },
};

// ── cards ────────────────────────────────────────────────────────────────────
// A house of cards on the ledge beside it, built one careful card at a time
// from a little deck on the floor. It stands; or the very last card brings it
// down; or a sneeze builds while it holds a card and blows the lot away; or
// it holds its breath, sets the last one, and tiptoes off before breathing out.

const HOUSE_X = 40;
const HOUSE_Y = 26;
/** Bigger than life, like every prop it holds. */
const HOUSE_SCALE = 1.3;
const DECK_X = 18;
const DECK_Y = 24.4;
/** Where each placement goes, in the house's own coordinates: two pairs, then the top two. */
const SLOT_X: readonly number[] = [-6.6, 6.6, -1.6, 1.6];
const SLOT_Y: readonly number[] = [-5.5, -5.5, -18.4, -18.4];
const SLOT_LEAN: readonly number[] = [0, 0, -20, 20];
const HOUSE_KINDS: readonly SpriteKind[] = ['cardsOne', 'cardsTwo', 'cardsThree', 'cardsHouse'];
/** When each card is set down, and how long the trip to set it takes. */
const CARD_AT: Record<string, readonly number[]> = {
  stands: [0.14, 0.28, 0.44, 0.6],
  collapse: [0.14, 0.27, 0.4, 0.56],
  sneeze: [0.13, 0.26],
  breath: [0.1, 0.2, 0.3, 0.58],
};
const CARD_TAKES: Record<string, readonly number[]> = {
  stands: [0.1, 0.1, 0.12, 0.12],
  collapse: [0.1, 0.1, 0.1, 0.12],
  sneeze: [0.1, 0.1],
  breath: [0.08, 0.08, 0.08, 0.24],
};

const CARD = { x: 0, y: 0, lean: 0, carrying: false, settling: 0, built: 0 };
/** Its right hand, the card in it, and how many are in place. `hx`, `hy` are where the house stands. */
function cardHand(q: number, v: string, hx: number, hy: number, dx: number, dy: number): typeof CARD {
  const times = CARD_AT[v] ?? NONE;
  const takes = CARD_TAKES[v] ?? NONE;
  CARD.x = 24;
  CARD.y = 13;
  CARD.lean = 0;
  CARD.carrying = false;
  CARD.settling = 0;
  CARD.built = 0;
  for (let i = 0; i < times.length; i++) {
    const t = times[i] ?? 0;
    const take = takes[i] ?? 0.1;
    if (q >= t) CARD.built = i + 1;
    const u = (q - t + take) / take;
    if (u < 0 || u > 1.25) continue;
    const sx = hx + HOUSE_SCALE * (SLOT_X[i] ?? 0);
    const sy = hy + HOUSE_SCALE * (SLOT_Y[i] ?? 0);
    const fetch = smoothstep(0, 0.25, u);
    const lift = smoothstep(0.25, 0.5, u);
    const lower = smoothstep(0.5, 1, u);
    const away = smoothstep(1.05, 1.25, u);
    const x = lerp(lerp(lerp(24, dx, fetch), sx, lift), sx, lower);
    const y = lerp(lerp(lerp(13, dy - 2, fetch), sy - 11, lift), sy, lower);
    CARD.x = lerp(x, 24, away);
    CARD.y = lerp(y, 13, away);
    CARD.lean = SLOT_LEAN[i] ?? 0;
    CARD.carrying = u > 0.25 && u < 1;
    CARD.settling = bell(u, 0.5, 0.6, 1, 1.02);
  }
  return CARD;
}

const cards: PastimeDef = {
  ms: 10_400,
  versions: [
    { name: 'stands', feelings: ['proud', 'joy', 'relieved'], weight: 2 },
    { name: 'collapse', feelings: ['shock', 'cry', 'angry', 'sad'] },
    { name: 'sneeze', feelings: ['embarrassed', 'shock', 'sulk'] },
    { name: 'breath', feelings: ['relieved', 'proud', 'smug'] },
  ],
  leans: { evening: 1.6, night: 1.2, stressed: 0.4, tired: 0.6, happy: 1.2 },

  pose(p, { q, e, v, k }) {
    // Steady hands, steady eyes, tongue between its teeth.
    const c = cardHand(q, v, HOUSE_X, HOUSE_Y, DECK_X, DECK_Y);
    const intent = bell(q, 0.04, 0.08, v === 'breath' ? 0.6 : 0.58, v === 'breath' ? 0.62 : 0.62) * k;
    p.gazeX = lerp(p.gazeX, clamp((c.x - 4) / 30, -1, 1), intent);
    p.gazeY = lerp(p.gazeY, clamp(c.y / 26, -1, 1), intent);
    p.slant -= 6 * intent;
    p.lid = Math.max(p.lid, 0.2 * intent);
    p.rot *= 1 - 0.8 * c.settling * k;
    switch (v) {
      case 'stands': {
        const still = bell(q, 0.6, 0.62, 0.68, 0.7) * k;
        blend(p, wide, 0.6 * still);
        const proud = smoothstep(0.72, 0.77, q) * k;
        blend(p, happy, proud);
        p.stretch += 0.05 * proud;
        p.y -= 3 * Math.abs(Math.sin(e / 150)) * proud;
        p.blush = Math.max(p.blush, 0.6 * proud);
        break;
      }
      case 'collapse': {
        const wobble = bell(q, 0.56, 0.58, 0.66, 0.67) * k;
        blend(p, wide, 0.8 * wobble);
        p.slant += 10 * wobble;
        p.x += 0.6 * Math.sin(e / 40) * wobble;
        const crash = bell(q, 0.67, 0.675, 0.76, 0.8) * k;
        blend(p, wide, crash);
        p.y -= 4 * bell(q, 0.67, 0.675, 0.7, 0.74) * k;
        p.stretch += 0.06 * crash;
        const gone = smoothstep(0.8, 0.87, q) * k;
        blend(p, sad, gone);
        p.pear += 0.35 * gone;
        p.gazeX = lerp(p.gazeX, 0.6, gone);
        p.gazeY = lerp(p.gazeY, 0.8, gone);
        break;
      }
      case 'sneeze': {
        // Three gasps that build, then a breath held, then not held.
        const gasp = Math.max(bell(q, 0.36, 0.4, 0.42, 0.44), bell(q, 0.45, 0.49, 0.51, 0.53), bell(q, 0.57, 0.61, 0.62, 0.64)) * k;
        blend(p, squeeze, 0.6 * gasp);
        p.slant += 10 * gasp;
        p.stretch += 0.07 * gasp;
        p.rot -= 7 * gasp;
        p.y -= 2 * gasp;
        blend(p, halfLid, 0.6 * bell(q, 0.53, 0.54, 0.56, 0.57) * k);
        const achoo = bell(q, 0.64, 0.65, 0.7, 0.76) * k;
        blend(p, squeeze, achoo);
        p.stretch -= 0.1 * achoo;
        p.rot += 14 * achoo;
        p.y += 4 * achoo;
        const after = smoothstep(0.76, 0.84, q) * k;
        blend(p, wide, 0.5 * after * (1 - smoothstep(0.86, 0.92, q)));
        blend(p, happy, 0.5 * smoothstep(0.86, 0.92, q) * k);
        p.blush = Math.max(p.blush, 0.9 * after);
        p.gazeX = lerp(p.gazeX, 0.8, after);
        break;
      }
      default: {
        // Cheeks puffed, going redder and redder.
        const holding = bell(q, 0.33, 0.37, 0.84, 0.87) * k;
        p.stretch -= 0.07 * holding;
        p.blush = Math.max(p.blush, smoothstep(0.33, 0.8, q) * holding);
        blend(p, squeeze, 0.35 * holding * bell(q, 0.4, 0.45, 0.56, 0.6));
        const freeze = bell(q, 0.58, 0.59, 0.62, 0.64) * k;
        blend(p, wide, freeze);
        // Tiptoeing off, eyes on it all the way.
        const tiptoe = smoothstep(0.64, 0.84, q);
        p.x -= 13 * tiptoe * k;
        p.y -= 1.6 * Math.abs(Math.sin(e / 110)) * bell(q, 0.64, 0.66, 0.82, 0.84) * k;
        const watch = bell(q, 0.62, 0.64, 0.86, 0.88) * k;
        p.gazeX = lerp(p.gazeX, 0.85, watch);
        p.gazeY = lerp(p.gazeY, 0.35, watch);
        const phew = smoothstep(0.86, 0.9, q) * k;
        blend(p, happy, phew);
        p.stretch += 0.05 * phew;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v } = kit;
    const hx = groundX(kit, HOUSE_X);
    const hy = groundY(kit, HOUSE_Y);
    const dx = groundX(kit, DECK_X);
    const dy = groundY(kit, DECK_Y);
    const c = cardHand(q, v, hx, hy, dx, dy);
    let built = c.built;
    let cx = c.x;
    let cy = c.y;
    let lean = c.lean;
    let carrying = c.carrying;
    let mouth: PastimeStage = c.settling > 0.2 ? say(0.12, 0) : HUSH;
    let houseRot = 0;
    let fallen = false;

    // The deck, lying on the floor.
    kit.put('playingCard', dx, dy - 1.4, 90, 1.2, 1, 0.34);
    kit.put('playingCard', dx + 0.6, dy - 2.8, 90, 1.2, 1, 0.34);

    switch (v) {
      case 'stands': {
        houseRot = 2.2 * Math.sin(e / 70) * bell(q, 0.6, 0.61, 0.64, 0.68);
        if (pulse(kit, 0.14, 0.6, 3, 0)) kit.letter('そーっ', -34, -30, -10);
        if (kit.once('jan', 0.73)) {
          sparkle(kit, hx, hy - 18, 4, 22);
          kit.letter('じゃーん', -38, -34, -10);
        }
        if (q > 0.72) {
          kit.hand(-27, -16);
          kit.hand(27, -16);
          cx = 99;
        }
        if (q > 0.73) mouth = say(0.5, 1);
        break;
      }
      case 'collapse': {
        const wobble = bell(q, 0.56, 0.58, 0.66, 0.67);
        houseRot = (2 + 5 * smoothstep(0.58, 0.66, q)) * Math.sin(e / 65) * wobble;
        fallen = q >= 0.67;
        if (kit.once('aa', 0.6)) kit.letter('あ、あ…', -36, -30, -10);
        if (kit.once('crash', 0.67)) {
          for (let i = 0; i < 7; i++) {
            kit.spawn({
              kind: 'playingCard',
              life: 760,
              x: hx - 12 + 4 * i,
              y: hy - 8 - 14 * kit.random(),
              vx: -12 + 12 * i,
              vy: -40 - 30 * kit.random(),
              gravity: 170,
              spin: (kit.random() - 0.5) * 700,
              scale0: 1,
              scale1: 0.9,
            });
          }
          kit.letter('バサバサッ', -40, -32, -10);
        }
        if (kit.once('sweat', 0.72)) kit.sweat();
        if (kit.once('gloom', 0.84) && kit.emotes.manga) kit.spawn({ kind: 'gloom', life: 1_400, x: 0, y: -36, scale0: 0.9, scale1: 1 });
        if (wobble > 0.1) kit.hand(26, 2, 1.2 * Math.sin(e / 45));
        const crash = bell(q, 0.67, 0.675, 0.76, 0.8);
        if (crash > 0.1) mouth = say(0.75 * crash, 0);
        else if (wobble > 0.1) mouth = say(0.3, 0);
        else if (q > 0.8) mouth = say(0.15, 0);
        break;
      }
      case 'sneeze': {
        // The third card, held over its spot, trembling with the sneeze to come.
        if (q > 0.3 && q < 0.64) {
          const reach = smoothstep(0.3, 0.36, q);
          cx = lerp(24, hx + HOUSE_SCALE * (SLOT_X[2] ?? 0), reach);
          cy = lerp(13, hy + HOUSE_SCALE * (SLOT_Y[2] ?? 0) - 8, reach);
          lean = -20;
          carrying = true;
          cx += 0.7 * Math.sin(e / 33) * smoothstep(0.4, 0.6, q);
        }
        fallen = q >= 0.645;
        if (kit.once('ha1', 0.37)) kit.letter('は…', 26, -32, 6);
        if (kit.once('ha2', 0.46)) kit.letter('はっ…', 28, -34, 10);
        if (kit.once('fu', 0.54)) kit.letter('ふぅ', -32, -30, -8);
        if (kit.once('ha3', 0.58)) kit.letter('はっ…', 26, -34, 10);
        if (kit.once('achoo', 0.645)) {
          kit.letter('くしゅん!', -38, -34, -12);
          for (let i = 0; i < 6; i++) {
            kit.spawn({
              kind: 'playingCard',
              life: 900,
              x: hx - 12 + 5 * i,
              y: hy - 6 - 16 * kit.random(),
              vx: 40 + 30 * kit.random(),
              vy: -50 - 30 * kit.random(),
              gravity: 90,
              spin: 300 + 400 * kit.random(),
              scale0: 1,
              scale1: 0.9,
            });
          }
          for (const side of [-1, 1]) {
            kit.spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * side, y: MOUTH.y + 2, vx: 30, vy: 4 * side, scale0: 0.7, scale1: 1.4 });
          }
        }
        if (kit.once('sweat', 0.8)) kit.sweat();
        // A hand over its mouth, trying to hold it in.
        if (q > 0.47 && q < 0.6) kit.hand(-3, 13);
        if (q > 0.82 && q < 0.97) kit.hand(4, 9, 1.2 * Math.sin(e / 70));
        const gasp = Math.max(bell(q, 0.36, 0.4, 0.42, 0.44), bell(q, 0.45, 0.49, 0.51, 0.53), bell(q, 0.57, 0.61, 0.62, 0.64));
        const achoo = bell(q, 0.64, 0.65, 0.7, 0.76);
        if (achoo > 0.05) mouth = say(0.95 * achoo, 0.2);
        else if (gasp > 0.05) mouth = say(0.5 * gasp, 0);
        break;
      }
      default: {
        houseRot = 1.6 * Math.sin(e / 60) * bell(q, 0.58, 0.59, 0.62, 0.64);
        if (kit.once('mu', 0.34)) kit.letter('むぐっ', -34, -30, -10);
        if (kit.once('sweat1', 0.48) || kit.once('sweat2', 0.56)) kit.sweat();
        if (pulse(kit, 0.66, 0.84, 3, 0)) kit.letter('そろ〜', 30, -28, 10);
        if (kit.once('puha', 0.87)) {
          for (const side of [-1, 1]) {
            kit.spawn({ kind: 'puff', life: 700, x: MOUTH.x + 6 * side, y: MOUTH.y, vx: 18 * side, vy: -6, scale0: 0.8, scale1: 1.6 });
          }
          kit.letter('ぷはーっ', -38, -32, -10);
          sparkle(kit, hx, hy - 18, 4, 22);
        }
        if (q > 0.64 && q < 0.86) {
          kit.hand(-20, 18, 0, -1.2 * Math.abs(Math.sin(e / 110)));
          kit.hand(20, 18, 0, -1.2 * Math.abs(Math.cos(e / 110)));
          cx = 99;
        }
        const phew = bell(q, 0.86, 0.88, 0.94, 0.98);
        if (phew > 0.1) mouth = say(0.5 * phew, 0.4);
        else if (q > 0.94) mouth = say(0.4, 1);
        else if (q > 0.34 && q < 0.86) mouth = HUSH;
        break;
      }
    }

    if (fallen) {
      if (v === 'collapse') kit.put('cardsHeap', hx, hy, 0, HOUSE_SCALE * smoothstep(0.67, 0.69, q));
    } else if (built > 0) {
      built = Math.min(built, HOUSE_KINDS.length);
      kit.put(HOUSE_KINDS[built - 1] ?? 'cardsOne', hx, hy, houseRot, HOUSE_SCALE);
    }
    if (carrying && !fallen) kit.put('playingCard', cx, cy, lean, HOUSE_SCALE, 1, 0.55);
    if (cx < 90) kit.hand(cx + 2, cy + 3);
    return mouth;
  },
};

// ── magic ────────────────────────────────────────────────────────────────────
// A top hat on the floor, a wand in its hand, three taps and the magic words.
// Out comes a rabbit, to a bow; or nothing, twice, and a peer inside; or a
// fish, which lands on its head; or the wand goes limp; or rabbits, and more
// rabbits, everywhere.

const HAT_X = 36;
const HAT_Y = 14;
const HAT_SCALE = 1.05;

/** A puff of magic smoke rising out of the hat. */
function smoke(kit: StageKit, x: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const side = i - (count - 1) / 2;
    kit.spawn({ kind: 'puff', life: 640, x: x + 4 * side, y: y - 3, vx: 7 * side, vy: -22 - 6 * kit.random(), scale0: 0.8, scale1: 1.7 });
  }
}

const magic: PastimeDef = {
  ms: 9_600,
  versions: [
    { name: 'rabbit', feelings: ['proud', 'joy', 'smug'], weight: 2 },
    { name: 'nothing', feelings: ['confused', 'embarrassed', 'sulk'] },
    { name: 'wrong', feelings: ['confused', 'shock', 'laugh'] },
    { name: 'droop', feelings: ['sad', 'embarrassed', 'sulk'] },
    { name: 'bunnies', feelings: ['panic', 'shock', 'laugh'] },
  ],
  leans: { day: 1.3, evening: 1.5, happy: 2.2, glum: 0.6 },
  greets: ['day', 'evening'],

  pose(p, { q, e, v, k }) {
    // The showman's flourish.
    const intro = bell(q, 0.03, 0.06, 0.12, 0.15) * k;
    blend(p, happy, 0.75 * intro);
    p.rot -= 6 * intro;
    p.blush = Math.max(p.blush, 0.3 * intro);
    // Three taps, eyes on the hat.
    const taps = bell(q, 0.16, 0.18, 0.33, 0.35) * k;
    p.gazeX = lerp(p.gazeX, 0.75, taps);
    p.gazeY = lerp(p.gazeY, 0.45, taps);
    p.slant -= 6 * taps;
    p.y -= 1.5 * Math.abs(Math.sin(((q - 0.18) / 0.05) * Math.PI)) * taps;
    // And... wait for it.
    const wait = bell(q, 0.34, 0.36, 0.42, 0.44) * k;
    blend(p, wide, 0.6 * wait);
    p.x += 1.5 * wait;
    p.stretch -= 0.03 * wait;
    p.gazeX = lerp(p.gazeX, 0.75, wait);
    p.gazeY = lerp(p.gazeY, 0.3, wait);
    switch (v) {
      case 'rabbit': {
        const poof = bell(q, 0.44, 0.445, 0.48, 0.52) * k;
        blend(p, wide, poof);
        p.y -= 3 * poof;
        const tada = smoothstep(0.5, 0.55, q) * k;
        blend(p, happy, tada);
        p.blush = Math.max(p.blush, 0.6 * tada);
        // A bow.
        const bow = bell(q, 0.74, 0.78, 0.82, 0.86) * k;
        p.stretch -= 0.06 * bow;
        p.rot += 12 * bow;
        p.y += 2 * bow;
        break;
      }
      case 'nothing': {
        const blank = bell(q, 0.45, 0.47, 0.54, 0.56) * k;
        blend(p, halfLid, 0.4 * blank);
        const again = bell(q, 0.56, 0.58, 0.62, 0.63) * k;
        blend(p, fierce, again);
        p.y -= 2.5 * Math.abs(Math.sin(((q - 0.56) / 0.035) * Math.PI)) * again;
        const wait2 = bell(q, 0.63, 0.65, 0.7, 0.72) * k;
        blend(p, wide, 0.7 * wait2);
        p.x += 1.5 * wait2;
        const deflate = bell(q, 0.72, 0.73, 0.76, 0.78) * k;
        blend(p, halfLid, 0.8 * deflate);
        // Peering in.
        const peer = smoothstep(0.76, 0.82, q) * k;
        p.gazeX = lerp(p.gazeX, 0.7, peer);
        p.gazeY = lerp(p.gazeY, 0.75, peer);
        p.x += 3 * peer;
        p.rot += 9 * peer;
        p.slant += 8 * peer;
        break;
      }
      case 'wrong': {
        const poof = bell(q, 0.44, 0.445, 0.5, 0.54) * k;
        blend(p, wide, poof);
        // Watching it fly up, and then it lands on its head.
        const up = bell(q, 0.45, 0.47, 0.52, 0.54) * k;
        p.gazeY = lerp(p.gazeY, -0.9, up);
        p.gazeX = lerp(p.gazeX, 0.3, up);
        const slap = bell(q, 0.54, 0.545, 0.58, 0.62) * k;
        blend(p, squeeze, slap);
        p.stretch -= 0.12 * slap;
        p.y += 3 * slap;
        const stunned = smoothstep(0.6, 0.65, q) * k;
        p.gazeX = lerp(p.gazeX, 0, stunned);
        p.gazeY = lerp(p.gazeY, -1, stunned);
        blend(p, wide, 0.75 * stunned);
        p.slant += 10 * stunned;
        p.x += 0.5 * Math.sin(e / 55) * stunned;
        break;
      }
      case 'droop': {
        // Looking at the wand, flat-eyed.
        const flop = Math.max(bell(q, 0.2, 0.22, 0.3, 0.31), bell(q, 0.45, 0.47, 0.6, 0.62)) * k;
        blend(p, halfLid, 0.6 * flop);
        p.gazeX = lerp(p.gazeX, 0.5, flop);
        p.gazeY = lerp(p.gazeY, -0.1, flop);
        const shake = Math.max(bell(q, 0.3, 0.31, 0.36, 0.37), bell(q, 0.49, 0.5, 0.57, 0.58)) * k;
        blend(p, fierce, 0.6 * shake);
        p.x += 0.8 * Math.sin(e / 30) * shake;
        blend(p, happy, 0.5 * bell(q, 0.37, 0.38, 0.41, 0.43) * k);
        const glum = smoothstep(0.66, 0.74, q) * k;
        blend(p, sad, 0.85 * glum);
        p.pear += 0.3 * glum;
        p.rot -= 6 * glum;
        break;
      }
      default: {
        const poof = bell(q, 0.44, 0.445, 0.48, 0.52) * k;
        blend(p, wide, poof);
        const tada = bell(q, 0.48, 0.5, 0.55, 0.57) * k;
        blend(p, happy, tada);
        const more = bell(q, 0.56, 0.57, 0.6, 0.62) * k;
        blend(p, wide, more);
        const panic = smoothstep(0.62, 0.66, q) * k;
        blend(p, wide, panic);
        p.slant += 12 * panic;
        p.gazeX = lerp(p.gazeX, 0.9 * Math.sin(e / 140), panic);
        p.gazeY = lerp(p.gazeY, 0.3 * Math.cos(e / 110), panic);
        p.x += 1 * Math.sin(e / 36) * panic;
        p.blush = Math.max(p.blush, 0.4 * panic);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    const hatX = groundX(kit, HAT_X);
    let hatY = groundY(kit, HAT_Y);
    let hatRot = 0;
    let mouth: PastimeStage = HUSH;
    // Taps: the wand lifts between each.
    const taps = bell(q, 0.16, 0.18, 0.33, 0.35);
    let lift = 0.5 - 0.5 * Math.cos(((q - 0.18) / 0.05) * Math.PI * 2);
    let tapping = taps;
    if (v === 'nothing') {
      const again = bell(q, 0.56, 0.57, 0.62, 0.63);
      if (again > tapping) {
        tapping = again;
        lift = 0.5 - 0.5 * Math.cos(((q - 0.56) / 0.03) * Math.PI * 2);
      }
    }
    // The wand: held up, then pointed at the hat.
    let handX = lerp(26, 24, tapping);
    let handY = lerp(-2, -7 - 5 * lift, tapping);
    let wandRot = lerp(-55, 60, tapping);
    let wand: SpriteKind = 'magicWand';
    // Waved in a little circle during the intro.
    const intro = bell(q, 0.03, 0.06, 0.12, 0.15);
    wandRot += 25 * Math.sin(e / 90) * intro;
    let contents: SpriteKind | null = null;
    let cx = hatX;
    let cy = hatY - 9 * HAT_SCALE;
    let crot = 0;
    let leftX = -26;
    let leftY = 12;
    let leftOut = false;

    if (kit.once('jaja', 0.05)) kit.letter('ジャジャーン', -40, -32, -10);
    if (kit.once('words', 0.17)) kit.letter('ちちんぷいぷい', -42, -34, -8);
    if (pulse(kit, 0.18, 0.33, 3, 0)) {
      pointOn(handX, handY, wandRot, size, 19, 0);
      kit.spawn({ kind: 'spark', life: 360, x: PT.x, y: PT.y, scale0: 0.5, scale1: 1.1, spin: 200 });
    }

    switch (v) {
      case 'rabbit': {
        const rise = smoothstep(0.44, 0.5, q);
        if (rise > 0) {
          contents = 'hatRabbit';
          cy += 24 * (1 - rise) - 1.5 * Math.abs(Math.sin(e / 160)) * smoothstep(0.5, 0.55, q);
          crot = 6 * Math.sin(e / 220) * smoothstep(0.5, 0.55, q);
        }
        if (kit.once('pon', 0.44)) {
          smoke(kit, cx, cy, 5);
          sparkle(kit, cx, cy - 12, 4, 14);
          kit.letter('ポンッ', -32, -32, -10);
        }
        if (kit.once('jan', 0.52)) kit.letter('じゃーん', -38, -34, -10);
        if (kit.emotes.love && kit.once('heart', 0.6)) {
          kit.spawn({ kind: 'heart', life: 1_300, x: cx, y: cy - 26, vx: 3, vy: -10, scale0: 0.7, scale1: 1.2 });
        }
        // Presenting it, arms out.
        if (q > 0.52 && q < 0.74) {
          leftOut = true;
          leftX = -29;
          leftY = -10;
        }
        if (q > 0.5) mouth = say(0.5, 1);
        break;
      }
      case 'nothing': {
        if (kit.once('shin', 0.47)) kit.letter('……', 28, -32, 8);
        if (kit.once('ei', 0.56)) kit.letter('えいっ', -32, -32, -10);
        if (kit.once('pusu', 0.72)) {
          kit.spawn({ kind: 'puff', life: 700, x: cx, y: cy - 3, vy: -12, scale0: 0.3, scale1: 0.7 });
          kit.letter('ぷすっ', 36, -16, 8);
        }
        // Lifting the hat to look inside.
        const peer = smoothstep(0.76, 0.84, q);
        hatY -= 6 * peer;
        hatRot = -24 * peer;
        cy = hatY - 9 * HAT_SCALE;
        if (peer > 0.2) {
          pointOn(hatX, hatY, hatRot, size * HAT_SCALE, -11, 3);
          leftX = PT.x;
          leftY = PT.y;
          leftOut = true;
        }
        if (kit.once('are', 0.84)) {
          if (kit.emotes.manga) kit.spawn({ kind: 'question', life: 1_000, x: 24, y: -32, vy: -3, scale0: 0.4, scale1: 0.5 });
          kit.letter('あれ?', -32, -32, -10);
        }
        if (q > 0.76) mouth = say(0.2, 0);
        break;
      }
      case 'wrong': {
        if (kit.once('doron', 0.44)) {
          smoke(kit, cx, cy, 6);
          kit.letter('ドロンッ', -36, -32, -10);
        }
        // Out it flips, and down it comes, on its head.
        const fly = smoothstep(0.44, 0.54, q);
        if (fly > 0 && q < 0.54) {
          contents = null;
          kit.put('catchFish', lerp(cx, -13, fly), lerp(cy, -30, fly) - 34 * Math.sin(Math.PI * fly), lerp(0, -450, fly), 0.8);
        } else if (q >= 0.54) {
          const flap = Math.sin(e / 55);
          kit.put('catchFish', -13, -30 - 1.6 * Math.abs(flap), -90 + 10 * flap, 0.8);
          if (kit.every(260)) kit.spawn({ kind: 'drop', life: 420, x: -6 + 20 * kit.random(), y: -26, vx: (kit.random() - 0.5) * 30, vy: -10, gravity: 150, scale0: 0.5, scale1: 0.45 });
        }
        if (kit.once('pechi', 0.54)) {
          kit.spawn({ kind: 'burst', life: 240, x: 0, y: -30, scale0: 0.35, scale1: 0.7 });
          kit.letter('べちっ', 30, -36, 10);
        }
        if (kit.once('pichi', 0.66)) kit.letter('ぴちぴち', 30, -40, 10);
        if (kit.once('e', 0.76)) kit.letter('え…?', -32, -30, -10);
        if (kit.once('sweat', 0.8)) kit.sweat();
        const slap = bell(q, 0.54, 0.545, 0.58, 0.62);
        if (slap > 0.1) mouth = say(0.6 * slap, 0);
        else if (q > 0.6) mouth = say(0.3, 0);
        break;
      }
      case 'droop': {
        // Limp after the first tap, stiffened by a shake, limp again.
        const limp = (q > 0.2 && q < 0.37) || q > 0.45;
        if (limp) wand = 'wandDroop';
        const shake = Math.max(bell(q, 0.3, 0.31, 0.36, 0.37), bell(q, 0.49, 0.5, 0.57, 0.58));
        // Held up to look at, shaken.
        const look = Math.max(bell(q, 0.2, 0.22, 0.37, 0.4), bell(q, 0.45, 0.47, 0.62, 0.64));
        handX = lerp(handX, 26, look);
        handY = lerp(handY, -10, look);
        wandRot = lerp(wandRot, -10, look) + 22 * Math.sin(e / 32) * shake;
        if (q > 0.62) {
          handX = 25;
          handY = 10;
          wandRot = 20;
        }
        if (kit.once('funya', 0.21)) kit.letter('ふにゃ', 34, -30, 10);
        if (kit.once('pin', 0.37)) kit.letter('ピン!', 30, -32, 10);
        if (kit.once('funya2', 0.46)) kit.letter('ふにゃ…', 34, -30, 10);
        if (kit.once('fizz', 0.64)) {
          pointOn(handX, handY, wandRot, size, 12.6, 9.6);
          kit.spawn({ kind: 'spark', life: 700, x: PT.x, y: PT.y, vy: 14, gravity: 40, scale0: 0.6, scale1: 0.2 });
          kit.letter('しゅん…', -36, -30, -8);
        }
        if (q > 0.66) mouth = say(0.14, 0);
        break;
      }
      default: {
        const rise = smoothstep(0.44, 0.5, q);
        if (rise > 0 && q < 0.7) {
          contents = 'hatRabbit';
          cy += 24 * (1 - rise);
          crot = 8 * Math.sin(e / 120);
        }
        if (pulse(kit, 0.44, 0.76, 6, 0)) {
          smoke(kit, cx, cy, 3);
        }
        // More come, and then more, and off they hop.
        if (q > 0.57 && q < 0.92 && kit.every(q > 0.66 ? 150 : 320, 'drips')) {
          // Off to the right, or high over its head to the left: never across its face.
          const left = kit.random() < 0.35;
          kit.spawn({
            kind: 'hatRabbit',
            life: 1_200,
            x: cx,
            y: cy,
            vx: left ? -60 - 15 * kit.random() : 24 + 40 * kit.random(),
            vy: left ? -125 : -70 - 30 * kit.random(),
            gravity: 190,
            spin: left ? -40 : 40,
            scale0: 0.9,
            scale1: 0.85,
          });
        }
        if (kit.once('jan', 0.5)) kit.letter('じゃーん', -38, -34, -10);
        if (kit.once('e', 0.58)) kit.letter('え?', -30, -32, -10);
        if (kit.once('wawa', 0.68)) kit.letter('わわわっ', -38, -32, -10);
        if (pulse(kit, 0.7, 0.9, 3, 10)) kit.sweat();
        if (q > 0.5 && q < 0.56) {
          leftOut = true;
          leftX = -29;
          leftY = -10;
        }
        if (q > 0.64) {
          leftOut = true;
          leftX = -27;
          leftY = -14 + 3 * Math.sin(e / 70);
        }
        if (q > 0.62) mouth = say(0.55 + 0.15 * Math.abs(Math.sin(e / 80)), 0);
        else if (q > 0.48) mouth = say(0.5, 1);
        break;
      }
    }

    kit.put('hatInside', hatX, hatY, hatRot, HAT_SCALE);
    if (contents) kit.put(contents, cx, cy, crot, 1.15);
    kit.put('magicHat', hatX, hatY, hatRot, HAT_SCALE);
    // The wand is held a little way along, so its end shows past the hand.
    pointOn(handX, handY, wandRot, size, -4, 0);
    kit.put(wand, PT.x, PT.y, wandRot, 1);
    kit.hand(handX, handY);
    if (leftOut || intro > 0.3) kit.hand(intro > 0.3 ? -28 : leftX, intro > 0.3 ? -6 : leftY);
    return mouth;
  },
};

// ── tea ──────────────────────────────────────────────────────────────────────
// A quiet one. A pot of green tea poured into a cup on the floor, the cup
// taken up in both hands. Perfect, with a long contented sigh; too hot, and a
// fanning of the tongue; poured while daydreaming until it runs over; or a tea
// stalk standing upright in the cup, which is very good luck.

/** When it blows on its tea to cool it. */
const BLOWS: readonly (readonly [string, number])[] = [
  ['blow1', 0.39],
  ['blow2', 0.42],
  ['blow3', 0.45],
];

const POT_SCALE = 0.85;
const CUP_X = -16;
const CUP_Y = 16;

const tea: PastimeDef = {
  ms: 9_400,
  versions: [
    { name: 'perfect', feelings: ['relieved', 'love', 'joy'], weight: 2 },
    { name: 'hot', feelings: ['shock', 'cry', 'sulk'] },
    { name: 'spilled', feelings: ['panic', 'embarrassed', 'sad'] },
    { name: 'lucky', feelings: ['awe', 'joy', 'love', 'excited'] },
  ],
  leans: { morning: 1.6, evening: 2, night: 1.2, stressed: 3.5, tired: 2, glum: 1.6 },
  greets: ['morning', 'evening'],

  pose(p, { q, e, v, k }) {
    const long = v === 'spilled';
    // Pouring, eyes on the cup.
    const pour = bell(q, 0.04, 0.08, long ? 0.14 : 0.28, long ? 0.16 : 0.32) * k;
    p.gazeX = lerp(p.gazeX, -0.5, pour);
    p.gazeY = lerp(p.gazeY, 0.6, pour);
    blend(p, halfLid, 0.25 * pour);
    switch (v) {
      case 'perfect': {
        const blow = bell(q, 0.38, 0.4, 0.45, 0.47) * k;
        p.pear += 0.2 * blow;
        p.gazeX = lerp(p.gazeX, 0, blow);
        p.gazeY = lerp(p.gazeY, 0.7, blow);
        const sip = bell(q, 0.48, 0.52, 0.58, 0.61) * k;
        blend(p, happy, sip);
        p.rot -= 4 * sip;
        // The long contented sigh.
        const content = smoothstep(0.6, 0.68, q) * k;
        blend(p, happy, content);
        p.pear += 0.25 * content;
        p.stretch -= 0.03 * content;
        p.blush = Math.max(p.blush, 0.6 * Math.max(sip, content));
        p.rot += 4 * Math.sin(e / 900) * content;
        p.y += 1.5 * content;
        break;
      }
      case 'hot': {
        const sip = bell(q, 0.38, 0.4, 0.43, 0.44) * k;
        blend(p, happy, 0.6 * sip);
        const burn = bell(q, 0.44, 0.445, 0.5, 0.54) * k;
        blend(p, wide, burn);
        p.y -= 5 * burn;
        p.x += 1.3 * Math.sin(e / 38) * burn;
        p.blush = Math.max(p.blush, smoothstep(0.44, 0.48, q) * (1 - smoothstep(0.8, 0.9, q)) * k);
        const fan = bell(q, 0.5, 0.52, 0.62, 0.64) * k;
        blend(p, squeeze, 0.8 * fan);
        p.x += 0.6 * Math.sin(e / 45) * fan;
        const blow = bell(q, 0.64, 0.66, 0.79, 0.81) * k;
        p.pear += 0.25 * blow;
        blend(p, fierce, 0.4 * blow);
        p.gazeX = lerp(p.gazeX, 0, blow);
        p.gazeY = lerp(p.gazeY, 0.7, blow);
        const careful = bell(q, 0.82, 0.84, 0.88, 0.9) * k;
        blend(p, squeeze, 0.6 * careful);
        const flinch = bell(q, 0.9, 0.905, 0.94, 0.98) * k;
        blend(p, wide, 0.7 * flinch);
        p.y -= 2 * flinch;
        break;
      }
      case 'spilled': {
        // Pouring, and miles away.
        const dream = bell(q, 0.14, 0.2, 0.5, 0.52) * k;
        p.gazeX = lerp(p.gazeX, 0.5, dream);
        p.gazeY = lerp(p.gazeY, -0.7, dream);
        blend(p, happy, 0.6 * dream);
        p.blush = Math.max(p.blush, 0.4 * dream);
        p.rot += 4 * Math.sin(e / 600) * dream;
        const jolt = bell(q, 0.52, 0.525, 0.56, 0.6) * k;
        blend(p, wide, jolt);
        p.y -= 4 * jolt;
        const panic = bell(q, 0.55, 0.58, 0.74, 0.77) * k;
        blend(p, wide, 0.8 * panic);
        p.slant += 12 * panic;
        p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 90), panic);
        p.gazeY = lerp(p.gazeY, 0.4, panic);
        p.x += 0.9 * Math.sin(e / 40) * panic;
        const sorry = smoothstep(0.76, 0.82, q) * k;
        blend(p, sad, 0.8 * sorry);
        p.gazeX = lerp(p.gazeX, -0.5, sorry);
        p.gazeY = lerp(p.gazeY, 0.9, sorry);
        p.blush = Math.max(p.blush, 0.7 * sorry);
        p.pear += 0.2 * sorry;
        break;
      }
      default: {
        // About to sip... what is that?
        const peer = bell(q, 0.43, 0.46, 0.55, 0.58) * k;
        p.gazeX = lerp(p.gazeX, 0, peer);
        p.gazeY = lerp(p.gazeY, 0.9, peer);
        blend(p, round, peer * smoothstep(0.45, 0.48, q));
        p.y -= 1.5 * peer;
        // Held up high, in wonder.
        const high = bell(q, 0.58, 0.62, 0.7, 0.74) * k;
        p.gazeX = lerp(p.gazeX, 0, high);
        p.gazeY = lerp(p.gazeY, -0.95, high);
        blend(p, round, high);
        p.stretch += 0.06 * high;
        p.blush = Math.max(p.blush, 0.8 * Math.max(peer, high));
        const glow = smoothstep(0.74, 0.8, q) * k;
        blend(p, happy, glow);
        p.blush = Math.max(p.blush, 0.8 * glow);
        p.rot += 5 * Math.sin(e / 250) * glow;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    const long = v === 'spilled';
    // The pot comes up off the floor, pours, and goes back down.
    const potUp = bell(q, 0.02, 0.06, long ? 0.56 : 0.28, long ? 0.6 : 0.33);
    const tilt = long ? bell(q, 0.06, 0.1, 0.52, 0.54) : bell(q, 0.06, 0.1, 0.24, 0.28);
    const potX = lerp(-40, -31, potUp);
    const potY = lerp(groundY(kit, 18.6), -6, potUp);
    const potRot = 40 * tilt + (long ? 8 * Math.sin(e / 50) * bell(q, 0.54, 0.56, 0.62, 0.66) : 0);
    kit.put('teapot', potX, potY, potRot, POT_SCALE);
    pointOn(potX, potY, potRot, size * POT_SCALE, -18.4, 4.4);
    const handleX = PT.x;
    const handleY = PT.y;

    // The cup: on the floor, then in both hands, and up to its mouth.
    const take = v === 'spilled' ? 0 : smoothstep(0.32, 0.38, q);
    let cupX = lerp(CUP_X, 0, take);
    let cupY = lerp(CUP_Y, 19, take);
    let cupRot = 0;
    let cupKind: SpriteKind = 'teacup';
    let mouth: PastimeStage = HUSH;
    let fanning = false;

    if (tilt > 0.75) {
      pointOn(potX, potY, potRot, size * POT_SCALE, 16.4, -5.6);
      span(kit, 'teaPour', PT.x, PT.y, cupX, cupY - 7 * size);
    }
    if (kit.once('topo', 0.12)) kit.letter('とぽぽ', -40, -26, -10);

    switch (v) {
      case 'perfect': {
        const sip = bell(q, 0.47, 0.52, 0.58, 0.62);
        cupY -= 5 * sip;
        cupRot = -12 * sip;
        for (const [name, when] of BLOWS) {
          if (kit.once(name, when)) kit.spawn({ kind: 'puff', life: 520, x: 2, y: 13, vx: 0, vy: 10, scale0: 0.4, scale1: 0.9 });
        }
        if (kit.once('fu', 0.39)) kit.letter('ふー', 28, -28, 10);
        if (kit.once('zuzu', 0.52)) kit.letter('ずず…', 28, -30, 10);
        if (kit.once('ho', 0.64)) {
          kit.spawn({ kind: 'puff', life: 900, x: MOUTH.x + 4, y: MOUTH.y - 2, vx: 9, vy: -6, scale0: 0.6, scale1: 1.5 });
          kit.letter('ほっ…', 30, -30, 8);
        }
        if (kit.once('glint', 0.7)) kit.spawn({ kind: 'glint', life: 700, x: 22, y: -20, scale0: 0.6, scale1: 1.5, spin: 120 });
        if (kit.emotes.love && kit.once('heart', 0.78)) kit.spawn({ kind: 'heart', life: 1_400, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.2 });
        const sigh = bell(q, 0.62, 0.66, 0.72, 0.78);
        if (sigh > 0.1) mouth = say(0.35 * sigh, 0.5);
        break;
      }
      case 'hot': {
        const sip = bell(q, 0.37, 0.4, 0.43, 0.44);
        cupY -= 5 * sip;
        cupRot = -12 * sip;
        // Jerked away, held out in one hand.
        const away = bell(q, 0.44, 0.45, 0.62, 0.65);
        cupX += -4 * away;
        cupY += 3 * away;
        cupRot += 14 * away;
        fanning = bell(q, 0.5, 0.51, 0.62, 0.63) > 0.3;
        const careful = bell(q, 0.82, 0.84, 0.88, 0.9);
        cupY -= 3 * careful;
        cupRot -= 7 * careful;
        if (kit.once('atsu', 0.44)) {
          startle(kit);
          kit.letter('あつっ!', 28, -36, 12);
        }
        // Steam out of its ears, nearly.
        if (q > 0.45 && q < 0.6 && kit.every(220)) {
          kit.spawn({ kind: 'puff', life: 620, x: 16 * kit.flip(), y: -24, vx: 10 * kit.flip(), vy: -18, scale0: 0.6, scale1: 1.2 });
        }
        if (kit.once('tear', 0.52)) kit.tear();
        if (kit.once('fufu', 0.65)) kit.letter('ふーふー', 30, -28, 10);
        if (pulse(kit, 0.65, 0.8, 6, 0)) kit.spawn({ kind: 'puff', life: 420, x: 2, y: 13, vy: 14, scale0: 0.4, scale1: 0.8 });
        if (kit.once('ttsu', 0.9)) kit.letter('っ…', -30, -30, -10);
        const burn = bell(q, 0.44, 0.445, 0.5, 0.54);
        if (burn > 0.05) mouth = say(0.75 * burn, 0);
        else if (fanning) mouth = say(0.5, 0);
        else if (bell(q, 0.64, 0.66, 0.79, 0.81) > 0.1) mouth = say(0.25, 0);
        break;
      }
      case 'spilled': {
        // The cup brims, and runs over, and over.
        const flood = smoothstep(0.24, 0.52, q);
        if (flood > 0.02) kit.put('teaPuddle', groundX(kit, CUP_X), groundY(kit, 26.3), 0, 0.3 + 1.1 * flood);
        if (q > 0.26 && q < 0.52 && kit.every(240)) {
          const side = kit.flip();
          kit.spawn({ kind: 'drop', life: 420, x: cupX + 8 * side, y: cupY - 7, vx: 8 * side, vy: 4, gravity: 140, scale0: 0.5, scale1: 0.45 });
        }
        if (kit.emotes.music && q > 0.16 && q < 0.48 && kit.every(800)) {
          kit.spawn({ kind: 'note', life: 1_300, x: 24, y: -22, vx: 6, vy: -12, wobble: 3, wobbleRate: 4, scale0: 1.1, scale1: 1.6 });
        }
        if (kit.once('fun', 0.2)) kit.letter('ふんふ〜ん', 28, -34, 8);
        if (kit.once('wa', 0.52)) {
          startle(kit);
          kit.letter('わっ!', 28, -36, 10);
        }
        if (kit.once('awa', 0.58)) kit.letter('あわわ', -38, -30, -10);
        if (pulse(kit, 0.58, 0.76, 3, 0)) kit.sweat();
        if (kit.once('aa', 0.8)) kit.letter('あーあ…', 28, -28, 8);
        const jolt = bell(q, 0.52, 0.525, 0.56, 0.6);
        const panic = bell(q, 0.55, 0.58, 0.74, 0.77);
        if (jolt > 0.1) mouth = say(0.6 * jolt, 0);
        else if (panic > 0.1) mouth = say(0.4 + 0.15 * Math.abs(Math.sin(e / 60)), 0);
        else if (q > 0.16 && q < 0.5) mouth = say(0.2, 0.8);
        else if (q > 0.77) mouth = say(0.15, 0);
        break;
      }
      default: {
        // Nearly to its lips, then down again for a closer look.
        const nearly = bell(q, 0.38, 0.41, 0.42, 0.45);
        cupY -= 4 * nearly;
        const high = bell(q, 0.58, 0.63, 0.7, 0.75);
        cupY = lerp(cupY, -39, high);
        cupRot = 4 * Math.sin(e / 200) * high;
        if (q >= 0.43) cupKind = 'teacupStalk';
        if (kit.once('n', 0.44)) kit.letter('ん?', 28, -30, 10);
        if (kit.once('kira', 0.47)) {
          kit.spawn({ kind: 'glint', life: 620, x: cupX + 1.2, y: cupY - 13 * size, scale0: 0.6, scale1: 1.6, spin: 160 });
          kit.letter('キラッ', -32, -30, -10);
        }
        if (kit.once('waa', 0.62)) kit.letter('わぁ…!', -36, -32, -10);
        if (high > 0.5 && kit.every(260)) {
          kit.spawn({ kind: kit.flip() > 0 ? 'glint' : 'spark', life: 560, x: cupX + 14 * kit.flip(), y: cupY - 6, scale0: 0.5, scale1: 1.3, spin: 160 });
        }
        if (kit.emotes.love && q > 0.76 && q < 0.95 && kit.every(650)) {
          kit.spawn({ kind: 'heart', life: 1_300, x: 20 * kit.flip(), y: -22, vx: 4 * kit.flip(), vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.2 });
        }
        if (high > 0.2 || bell(q, 0.45, 0.48, 0.55, 0.58) > 0.2) mouth = say(0.35, 0.2);
        else if (q > 0.76) mouth = say(0.4, 1);
        break;
      }
    }

    // Steam off the cup, while it is not at its mouth. Held up in front, the
    // steam drifts off to one side, so it never clouds its eyes.
    if (v !== 'spilled' && q > 0.12 && q < 0.92 && cupRot > -6 && cupY > 0 && kit.every(v === 'hot' ? 200 : 420, 'steam')) {
      const held = take > 0.5;
      kit.spawn({
        kind: 'steam',
        life: held ? 700 : 1_200,
        x: held ? cupX + 11 : cupX - 2 + 4 * kit.random(),
        y: cupY - (held ? 9 : 12),
        vx: held ? 13 : -9,
        vy: -9,
        wobble: 2.6,
        wobbleRate: 3.4,
        scale0: 0.7,
        scale1: 1.1,
      });
    }
    kit.put(cupKind, cupX, cupY, cupRot, 0.95);

    // Hands: the pot, then the cup.
    if (potUp > 0.2) kit.hand(handleX, handleY);
    if (take > 0.5 || v === 'spilled') {
      if (v === 'spilled') {
        if (potUp < 0.2) kit.hand(-29, 12);
      } else if (fanning) {
        kit.hand(cupX - 9.5, cupY + 2);
        kit.hand(9, 12, 3 * Math.sin(e / 35));
      } else {
        kit.hand(cupX - 9.5, cupY + 2);
        kit.hand(cupX + 9.5, cupY + 2);
      }
    } else if (potUp > 0.2) {
      // Steadying the cup while it pours.
      kit.hand(cupX + 9, cupY + 4);
    }
    return mouth;
  },
};

export const PASTIMES_A: Partial<Record<PastimeName, PastimeDef>> = { movie, fishing, kite, painting, cards, magic, tea };
