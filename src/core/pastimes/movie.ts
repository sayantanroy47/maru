/**
 * The built-in pastime `movie`, written against the kit (`../pastime-kit.ts`).
 *
 * Popcorn in the dark, a film lighting its face. The screen is where you are,
 * so it watches you; the light flickers with each cut. A comedy has it in
 * stitches, a weepy has it in bits, a horror has it behind the tub, an action
 * film has it so hooked that it knocks the tub over without noticing, and a
 * dull one puts it to sleep.
 */
import { asleep, blend, halfLid, happy, round, sad, squeeze, type Targets, wide } from '../expressions';
import { bell, MOUTH, type PastimeDef, type PastimeStage, type StageKit } from '../pastime-kit';
import { noise } from '../shape-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';
import { groundX, groundY, HUSH, NONE, pointOn, PT, say, snooze, startle } from './stage-helpers';

/** Chewing: the mouth working open and shut. */
const chomp = (e: number, rate = 85): number => 0.14 + 0.2 * Math.abs(Math.sin(e / rate));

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

/** The nose bubble of the deeply asleep, breathing in and out. */
function noseBubble(kit: StageKit, amount: number): void {
  if (!kit.emotes.manga || amount < 0.05) return;
  const breath = 0.5 + 0.5 * Math.sin(kit.e / 520);
  kit.put('bubble', 12 + 3 * breath, 8 - 2 * breath, 0, (0.7 + 1.1 * breath) * amount, 0.95);
}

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

export const moviePastime: PastimeDef = {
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
