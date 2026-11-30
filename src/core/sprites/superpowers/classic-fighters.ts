/**
 * Sprite pack for the superpowers in ../../superpowers/classic-fighters.ts: classic fighting moves. The world they
 * happen in (a ground line, a great boulder, a spire of rock, a hill), shaped
 * hands (a finger gun, a fist, a V), light (a bolt of blue-white light, a
 * traced constellation and its shooting stars, a red sphere, its beam and the
 * dome it leaves), a cleaver of a sword and the black crescent it throws, a
 * whirlwind of dust, a long ragged coat and a slim black blade, a sword with
 * its edge on the inside of its curve and the nine star-points of its strikes.
 * Every name here starts with `p10`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each. Light is drawn with the `glow…`,
 * `soft…` and `beam…` paints, layered haze, body, white core.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, O, r2, spritePack, star } from '../../shape-kit';

// ── the world: a great boulder and its stump ──
const BIG_ROCK = 'M-38 0C-42 -14 -36 -34 -22 -46C-11 -56 8 -60 21 -52C34 -44 42 -27 40 -10L38 0Z';
const BIG_ROCK_SHADE = 'M21 -52C34 -44 42 -27 40 -10L38 0H19C27 -14 29 -34 21 -52Z';
const STUMP = 'M-32 0L-27 -10L-18 -14L-10 -9L-2 -16L8 -12L16 -17L24 -10L32 0Z';

// ── the finger gun, a hand of the avatar's own colour ──
const GUN_FINGER = 'M2 -5.2H13.2A1.8 1.8 0 0 1 13.2 -1.6H2Z';
const GUN_THUMB = 'M-2.8 -4L-2.4 -10.6A1.7 1.7 0 0 1 0.9 -10.4L0.8 -4Z';
const GUN_FIST = 'M-6 -3Q-6 -5.4 -3.6 -5.4H3Q5.8 -5.4 5.8 -2.6V3.4Q5.8 6.4 2.8 6.4H-3.4Q-6 6.4 -6 3.8Z';
const GUN_FIST_SHADE = 'M-5.6 3Q0 4.8 5.4 3V3.4Q5.4 6 2.8 6H-3.4Q-5.6 6 -5.6 3.8Z';

/** A round fist seen side-on, knuckles to +x: one soft shape, a little wider at the knuckles. */
const PUNCH = 'M-6.8 -1.6C-6.8 -6 -3.6 -8.2 0.4 -8.2C3.6 -8.2 6.4 -7.4 7.8 -5C9.2 -2.8 9.3 1.4 8.4 4C7.4 6.8 4.6 8.2 1 8.2C-2.6 8.2 -5.6 7 -6.4 4.4C-6.9 2.8 -6.8 0.6 -6.8 -1.6Z';
const PUNCH_SHADE = 'M-6.4 3.6Q0 6.4 8.6 3.2Q7.8 7.4 1 7.8C-2.6 7.8 -5.4 6.8 -6.2 4.4Z';
const PUNCH_THUMB = 'M-4.6 1.6Q1.4 0.4 5.4 2.4Q6.6 4.6 4.2 5.6Q-1 6.4 -4.8 4.6Q-6 3 -4.6 1.6Z';
/** The knuckles: three soft creases along the front. */
const PUNCH_KNUCKLES = 'M5.4 -5.6Q7.2 -4.6 7.6 -3M6 -1.4Q7.8 -0.6 8.1 1';

// ── stars of the traced constellation ──
const TWINKLE = star(4, 8, 1.4, 0);
/** Light standing up off the body, as tall again as the body: its inner flame. */
const COSMOS_CORE = 'M-26 24C-34 10 -29 -6 -22 -16C-20 -6 -15 -10 -12 -26C-6 -22 -4 -32 0 -46C4 -32 8 -34 10 -22C16 -26 21 -14 20 -6C28 -12 32 8 26 24Q0 30 -26 24Z';
/** The flame's outline only, open at the bottom, so no line runs along the ground. */
const COSMOS_RIM = 'M-40 10C-46 -6 -40 -18 -32 -30C-31 -18 -26 -22 -24 -42C-16 -36 -12 -50 -4 -70C2 -52 9 -56 14 -38C20 -46 27 -36 26 -24C36 -32 45 -10 40 10';
/** The haze behind the flame: an ellipse, so its soft paint fades to nothing at every edge. */
const COSMOS_HAZE = ellipse(0, -16, 50, 52);

// ── cracks running out from the struck points over `p10Rock` ──
const CRACK_A = 'M-14 -30L-21 -36L-27 -38M-14 -30L-9 -24L-12 -17M6 -40L10 -47L8 -54M6 -40L0 -35';
const CRACK_B = CRACK_A + 'M18 -18L25 -22L32 -21M18 -18L15 -10L18 -3M-4 -14L-9 -8L-7 0M-24 -14L-31 -10L-36 -12M12 -48L18 -54';
const CRACK_C =
  CRACK_B + 'M24 -32L31 -36L36 -30M-27 -38L-30 -46M-12 -17L-4 -14M0 -35L-6 -44L-14 -50M15 -10L6 -6L-4 -14M32 -21L38 -14M-36 -12L-38 -4';

// ── the cleaver of a sword: lying along +x, the grip on the origin ──
const CLEAVER = 'M0 -8.4H70L82 2L77 10H0Z';
const CLEAVER_SPINE = 'M0 -8.4H70L73.6 -5.4H0Z';
const CLEAVER_EDGE = 'M0 7.4H76.6L77 10H0Z';
const LONG_GRIP = 'M-17 -2.8H0V2.8H-17Z';
const LONG_WRAP = 'M-16.4 -2.4L-13 2.4M-13 -2.4L-16.4 2.4M-12 -2.4L-8.6 2.4M-8.6 -2.4L-12 2.4M-7.6 -2.4L-4.2 2.4M-4.2 -2.4L-7.6 2.4M-3.2 -2.4L0 2.4M0 -2.4L-3.2 2.4';
/** Dark energy licking up off the blade. Two drawings, flicked between. */
function bladeFlames(seed: number): string {
  let d = 'M0 10';
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const x = 2 + (74 * i) / n;
    const tip = -18 - 8 * Math.abs(Math.sin(i * 1.7 + seed));
    d += `Q${r2(x - 4)} ${r2(tip + 2)} ${r2(x + 1)} ${r2(tip)}Q${r2(x + 3)} ${r2(tip + 6)} ${r2(x + 3.6)} -9`;
  }
  d += 'Q88 -4 86 3Q83 13 76 14L0 14Z';
  return d;
}
/** A crescent of black energy, standing tall, bulging toward +x. */
const CRESCENT = 'M-6 -104Q50 -70 42 -30Q36 -4 -6 0Q8 -24 8 -50Q8 -78 -6 -104Z';
const CRESCENT_HAZE = 'M-14 -114Q62 -72 48 -26Q40 6 -14 6Q8 -24 6 -52Q4 -84 -14 -114Z';
const CRESCENT_RIM = 'M-6 -104Q50 -70 42 -30Q36 -4 -6 0';
const CRESCENT_CORE = 'M2 -88Q32 -64 28 -34Q24 -16 6 -8Q20 -28 20 -50Q20 -72 2 -88Z';
// ── a spire of rock, whole and cut down the middle ──
const CRAG = 'M-30 0L-26 -40L-20 -70L-14 -100L-6 -124L2 -130L10 -118L16 -92L22 -60L28 -30L32 0Z';
const CRAG_SHADE = 'M10 -118L16 -92L22 -60L28 -30L32 0H14L18 -30L12 -64L10 -96Z';
const CRAG_SEAM = 'M2 -130L-2 -100L4 -70L-2 -40L3 -10L0 0';
const CRAG_L = 'M-30 0L-26 -40L-20 -70L-14 -100L-6 -124L2 -130L-2 -100L4 -70L-2 -40L3 -10L0 0Z';
const CRAG_R = 'M2 -130L10 -118L16 -92L22 -60L28 -30L32 0L0 0L3 -10L-2 -40L4 -70L-2 -100Z';
/** The swing's trail: a sector from straight up round to forward and down, about the hands. */
const SWING = 'M-4 -92A92 92 0 0 1 80 38L44 20A50 50 0 0 0 -3 -50Z';
const SWING_OUTER = 'M-4 -92A92 92 0 0 1 80 38';

// ── the whirlwind of dust and power: from the ground (y 0) to far out of the picture (y -330) ──
function pillar(seed: number): string {
  let d = 'M-36 0';
  for (let i = 0; i <= 12; i++) {
    const y = -(330 * i) / 12;
    const w = 36 + 28 * (i / 12) + 6 * Math.sin(i * 2.1 + seed);
    d += 'L' + r2(-w) + ' ' + r2(y);
  }
  for (let i = 12; i >= 0; i--) {
    const y = -(330 * i) / 12;
    const w = 36 + 28 * (i / 12) + 6 * Math.sin(i * 1.7 + seed + 2);
    d += 'L' + r2(w) + ' ' + r2(y);
  }
  return d + 'Z';
}
function windBands(seed: number): string {
  let d = '';
  for (let i = 0; i < 12; i++) {
    const y = -8 - 27 * i + 5 * Math.sin(seed + i);
    const w = 34 + 26 * (i / 12);
    d += 'M' + r2(-w + 5 * Math.sin(i + seed)) + ' ' + r2(y) + 'Q0 ' + r2(y - 12) + ' ' + r2(w - 4 * Math.cos(i + seed)) + ' ' + r2(y - 5);
  }
  return d;
}

// ── a cloud of dust ──
function billow(seed: number, r: number): string {
  let d = '';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + seed;
    const rr = r * (0.42 + 0.18 * Math.sin(i * 2.3 + seed));
    d += circle(r2(Math.cos(a) * r * 0.62), r2(Math.sin(a) * r * 0.52), r2(rr));
  }
  return d + circle(0, 0, r * 0.6);
}

// ── the long ragged coat, worn behind the body so only its edges show ──
const COAT =
  'M-14 -22Q-24 -22 -30 -16Q-29 -13 -29 -10Q-33 8 -40 24Q-56 27 -74 27L-68 24L-80 22L-66 20L-50 18L-62 15L-44 14Q-36 -2 -34 -6L-33 0Q-36 18 -34 28L-24 26L-16 29L-6 27L6 29L16 26L26 29L33 26Q36 12 30 -10Q29 -13 30 -16Q24 -22 14 -22Z';
const COAT_LINING = 'M-33 0Q-36 18 -34 28L-30 27Q-31 14 -29 -2ZM30 -6Q34 12 33 26L29 27Q30 12 27 -6Z';
const COAT_FOLDS = 'M-28 2L-30 24M-46 20L-64 22M30 2L31 22M-54 16L-70 20';
/** Light catching the coat's outer edges: the collar and the long trailing hem. */
const COAT_SHEEN = 'M-29 -14Q-31 -4 -34 6M-44 15Q-58 19 -72 23M30 -14Q32 -4 32 8';
const BLACK_BLADE = 'M10 -2.6L60 -3Q65 -3.2 67 -5.6Q65.4 0 59.6 2L10 2.6Z';

// ── a leaf, whole and cut down its middle ──
const LEAF_L = 'M0 -7Q-7 0 0 7Z';
const LEAF_R = 'M0 -7Q7 0 0 7Z';

// ── the red sphere and what it does to a hill ──
const HILL = 'M-60 0Q-40 -26 -10 -33Q20 -34 42 -20Q54 -10 62 0Z';
const HILL_SHADE = 'M20 -34Q42 -20 54 -10L62 0H30Q34 -16 20 -34Z';
const V_PALM = 'M-5.4 -2Q-5.4 -4.6 -2.6 -4.6H2.6Q5.4 -4.6 5.4 -2V3Q5.4 6 2.4 6H-2.4Q-5.4 6 -5.4 3Z';
const V_FINGERS = 'M-4.6 -3L-7.6 -13A1.7 1.7 0 0 1 -4.4 -14L-1.4 -4ZM1 -4L3.4 -14A1.7 1.7 0 0 1 6.6 -13.2L4.6 -3Z';

// ── a sword with its edge on the inside of the curve ──
const REV_BLADE = 'M8.6 -2Q34 -2.6 58 -8.6Q57.6 -3.4 54 -1.6Q34 3.2 8.6 2.4Z';
const REV_SPINE = 'M8.6 1Q34 1.6 55 -2.6Q54.6 -1.8 54 -1.6Q34 3.2 8.6 2.4Z';
const REV_EDGE = 'M8.6 -2Q34 -2.6 58 -8.6L57.6 -7.2Q34 -1.4 8.6 -0.8Z';
const TAIL = 'M-16 -20Q-24 -24 -28 -16Q-36 2 -40 24Q-36 30 -32 26Q-28 6 -20 -8Z';
const TAIL_SHADE = 'M-28 -16Q-36 2 -40 24Q-36 30 -32 26Q-34 8 -28 -16Z';
const KATANA_GRIP = 'M-6.6 -2.4H5V2.4H-6.6Z';
const KATANA_WRAP = 'M-6 -2.1L-2.6 2.1M-2.6 -2.1L-6 2.1M-1.8 -2.1L1.6 2.1M1.6 -2.1L-1.8 2.1';

const sprites = {
  // ── shared: the world ──
  /** A long ground line with a little texture, its top on the origin. Place it at (−body x, 26 − body y). */
  p10Ground: [
    { d: 'M-420 -1H560V1.4H-420Z', fill: 'fxGrey', opacity: 0.5 },
    { d: 'M-300 5H-250M-160 7H-120M-40 5H0M80 7H130M200 5H260M330 7H380M450 5H500', stroke: 'fxGrey', width: 1, opacity: 0.35 },
  ],
  /** A whole-picture white-out, for an impact frame. Centre it on the camera. */
  p10WhiteFrame: [{ d: 'M-700 -500H700V500H-700Z', fill: 'fxWhite' }],
  /** A whole-picture black frame. */
  p10BlackFrame: [{ d: 'M-700 -500H700V500H-700Z', fill: 'fxBlack' }],
  /** A great boulder, three times the avatar's height, its base on the origin. */
  p10Rock: [
    { d: ellipse(0, 0, 44, 3.4), fill: 'outline', opacity: 0.25 },
    { d: BIG_ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: BIG_ROCK_SHADE, fill: 'outline', opacity: 0.26 },
    { d: 'M-30 -34C-24 -46 -12 -54 0 -56', stroke: 'fxWhite', width: 2.2, opacity: 0.45 },
    { d: 'M-22 -24L-15 -19L-17 -10M2 -44L7 -35L3 -28M16 -14L23 -9M-8 -8L-2 -5', stroke: 'outline', width: 1.2, opacity: 0.5 },
  ],
  /** What is left of the boulder once it is blown apart: a broken stump, glowing at the break. */
  p10Stump: [
    { d: STUMP, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M14 -17L24 -10L30 0H18L18 -8Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-27 -10L-18 -14L-10 -9L-2 -16L8 -12L16 -17L24 -10', stroke: 'fxCyan', width: 1.6, opacity: 0.8 },
  ],
  /** A scorched patch of ground, its centre on the origin. */
  p10Scorch: [
    { d: ellipse(0, 0, 66, 6), fill: 'softBlack' },
    { d: ellipse(0, 0, 38, 3), fill: 'fxBlack', opacity: 0.55 },
    { d: circle(-20, -1, 1.2) + circle(6, 1, 1) + circle(24, -1, 1.3) + circle(-6, -2, 0.9), fill: 'fxOrange' },
  ],
  /** A big soft puff of smoke. */
  p10Smoke: [
    { d: circle(0, 0, 16), fill: 'softGrey' },
    { d: circle(-4, -3, 9), fill: 'softWhite', opacity: 0.5 },
  ],

  // ── the finger gun ──
  /** A finger gun: fist with the index finger out along +x and the thumb cocked up. The fingertip is at (15, -3.4). */
  p10GunHand: [
    { d: GUN_FINGER, fill: 'body', stroke: 'outline', width: 1.3 },
    { d: GUN_THUMB, fill: 'body', stroke: 'outline', width: 1.3 },
    { d: GUN_FIST, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: GUN_FIST_SHADE, fill: 'shade' },
    { d: 'M5.6 -0.4H2.6M5.6 2.2H2.6M5.4 4.6H2.8', stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: 'M-4 -4.2H1M4 -4.4H11', stroke: 'paper', width: 0.9, opacity: 0.5 },
  ],
  /** Light gathering at the fingertip. Flick between A and B. */
  p10GunOrbA: [
    { d: circle(0, 0, 21), fill: 'softCyan' },
    { d: star(8, 17, 3.4), fill: 'fxCyan', opacity: 0.6 },
    { d: circle(0, 0, 11), fill: 'glowCyan' },
    { d: circle(0, 0, 8), stroke: 'fxBlue', width: 1.3, opacity: 0.8 },
    { d: circle(0, 0, 5.2), fill: 'fxWhite' },
  ],
  p10GunOrbB: [
    { d: circle(0, 0, 22), fill: 'softCyan' },
    { d: star(8, 15, 3, -67), fill: 'fxCyan', opacity: 0.6 },
    { d: circle(0, 0, 11.6), fill: 'glowCyan' },
    { d: circle(0, 0, 8.4), stroke: 'fxBlue', width: 1.3, opacity: 0.8 },
    { d: circle(0.4, 0, 5.6), fill: 'fxWhite' },
  ],
  /** The flash at the fingertip as it fires. */
  p10Muzzle: [
    { d: circle(0, 0, 30), fill: 'softCyan' },
    { d: star(6, 30, 6), fill: 'fxCyan', opacity: 0.75 },
    { d: circle(0, 0, 15), fill: 'glowWhite' },
    { d: star(6, 18, 4, -60), fill: 'fxWhite' },
  ],
  /** The shot's head: a ball of blue-white light nearly as big as the avatar, flying to +x. Flick between A and B. */
  p10BoltA: [
    { d: circle(0, 0, 40), fill: 'softCyan' },
    { d: circle(0, 0, 26), fill: 'glowCyan' },
    { d: circle(0, 0, 21), stroke: 'fxCyan', width: 2.4 },
    { d: circle(2, 0, 14), fill: 'fxWhite' },
    { d: 'M14 -18L24 -26M20 14L30 20M-2 -24L1 -33M4 23L6 31', stroke: 'fxWhite', width: 1.6 },
  ],
  p10BoltB: [
    { d: circle(0, 0, 42), fill: 'softCyan' },
    { d: circle(0, 0, 27), fill: 'glowCyan' },
    { d: circle(0, 0, 22), stroke: 'fxCyan', width: 2.4 },
    { d: circle(2, 0, 15), fill: 'fxWhite' },
    { d: 'M18 -12L30 -16M14 18L20 28M6 -23L12 -32M-4 24L-6 32', stroke: 'fxWhite', width: 1.6 },
  ],
  /** Its tail of light, the head end on the origin, trailing to -x for 110. */
  p10BoltTail: [
    { d: 'M0 -26Q-50 -16 -110 0Q-50 16 0 26Z', fill: 'softCyan' },
    { d: 'M0 -19Q-50 -10 -104 0Q-50 10 0 19Z', fill: 'beamCyan' },
    { d: 'M0 -7Q-40 -3 -80 0Q-40 3 0 7Z', fill: 'fxWhite', opacity: 0.85 },
  ],
  /** Where the shot lands: a burst of blue-white light, its heart on the origin. */
  p10BlastBlue: [
    { d: circle(0, 0, 86), fill: 'softCyan' },
    { d: star(14, 66, 34), fill: 'fxCyan', opacity: 0.4 },
    { d: circle(0, 0, 48), fill: 'glowWhite' },
    { d: circle(0, 0, 46), stroke: 'fxCyan', width: 3 },
    { d: circle(0, 0, 28), fill: 'fxWhite', opacity: 0.92 },
  ],
  /** Light thrown on the ground beneath something bright. */
  p10GroundGlowCyan: [{ d: ellipse(0, 0, 60, 7), fill: 'softCyan' }],

  /** A fist seen side-on, knuckles to +x, the thumb wrapped across the front. */
  p10PunchFist: [
    { d: PUNCH, fill: 'body', stroke: 'outline', width: 1.5 },
    { d: PUNCH_SHADE, fill: 'shade' },
    { d: PUNCH_KNUCKLES, stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: PUNCH_THUMB, fill: 'body', stroke: 'outline', width: 1.1 },
    { d: 'M-4 -6.2Q-1 -7.4 2.6 -7', stroke: 'paper', width: 1, opacity: 0.5 },
  ],
  /** The same fist as a blur of light: the afterimage of a punch too fast to see. */
  p10FistBlur: [
    { d: 'M2 -8Q-10 -6 -20 0Q-10 6 2 8Z', fill: 'softCyan' },
    { d: 'M1 -5.4Q-8 -3.6 -16 0Q-8 3.6 1 5.4Z', fill: 'beamWhite', opacity: 0.8 },
    { d: PUNCH, fill: 'body', stroke: 'outline', width: 1.2, opacity: 0.8 },
    { d: PUNCH_KNUCKLES, stroke: 'outline', width: 0.8, opacity: 0.45 },
    { d: PUNCH, stroke: 'fxWhite', width: 0.9, opacity: 0.65 },
  ],
  /** A star of the traced constellation, lit: a point of white light with a hard four-pointed glint. */
  p10Star: [
    { d: circle(0, 0, 14), fill: 'softCyan' },
    { d: circle(0, 0, 7), fill: 'glowWhite' },
    { d: TWINKLE, fill: 'fxWhite', stroke: 'fxBlue', width: 0.8 },
    { d: circle(0, 0, 1.8), fill: 'fxWhite' },
  ],
  /** The same star before it lights: a faint point. */
  p10StarDim: [
    { d: circle(0, 0, 4), fill: 'softCyan' },
    { d: circle(0, 0, 1.4), fill: 'fxCyan', opacity: 0.8 },
  ],
  /** One unit (10 long, along +x) of the line of light joining two stars: stretch it with `sx`. */
  p10StarLine: [
    { d: 'M0 -2.4H10V2.4H0Z', fill: 'beamCyan' },
    { d: 'M0 -0.45H10V0.45H0Z', fill: 'fxWhite' },
  ],
  /** The bright head of the line as it is drawn across the sky. */
  p10TraceHead: [
    { d: circle(0, 0, 11), fill: 'softCyan' },
    { d: circle(0, 0, 5), fill: 'glowWhite' },
    { d: star(4, 9, 1.2, 0), fill: 'fxWhite' },
  ],
  /** A soft blue-white glow filling the sky behind the finished figure. */
  p10SkyGlow: [{ d: ellipse(0, 0, 110, 70), fill: 'softBlue' }],
  /** Blue-white light standing up off the body like flame. Flip it every few frames; draw it behind the body. */
  p10Cosmos: [
    { d: COSMOS_HAZE, fill: 'softCyan' },
    { d: COSMOS_CORE, fill: 'softCyan', opacity: 0.8 },
    { d: COSMOS_RIM, stroke: 'fxCyan', width: 1.2, opacity: 0.45 },
    { d: COSMOS_CORE, fill: 'softWhite', opacity: 0.6 },
  ],
  /** A shooting star of a punch, its head at the origin, flying to +x: a bar of light 46 long and a white-hot head. */
  p10Meteor: [
    { d: 'M2 -6.4L-52 -1.6V1.6L2 6.4Z', fill: 'beamCyan' },
    { d: circle(0, 0, 9), fill: 'glowWhite' },
    { d: 'M3 -1.4L-36 -0.5V0.5L3 1.4Z', fill: 'fxWhite' },
    { d: circle(0, 0, 3.4), fill: 'fxWhite', stroke: 'fxCyan', width: 1 },
  ],
  /** Where a shooting star strikes: a small hard flash. */
  p10StarHit: [
    { d: circle(0, 0, 12), fill: 'softCyan' },
    { d: star(4, 10, 1.6, 0), fill: 'fxWhite', stroke: 'fxCyan', width: 0.8 },
    { d: star(4, 6, 1, 45), fill: 'fxWhite' },
  ],

  /** A point struck on the boulder, glowing: drawn on `p10Rock`'s own frame. */
  p10Point: [
    { d: circle(0, 0, 7), fill: 'softGold' },
    { d: circle(0, 0, 3.4), fill: 'glowWhite' },
    { d: circle(0, 0, 1.3), fill: 'fxWhite' },
  ],
  /** Cracks running out from the struck points over `p10Rock`, light leaking through them: three stages, each holding the last. */
  p10CrackA: [
    { d: CRACK_A, stroke: 'outline', width: 2.2 },
    { d: CRACK_A, stroke: 'fxGold', width: 0.9 },
  ],
  p10CrackB: [
    { d: CRACK_B, stroke: 'outline', width: 2.2 },
    { d: CRACK_B, stroke: 'fxGold', width: 0.9 },
  ],
  p10CrackC: [
    { d: CRACK_C, stroke: 'softGold', width: 6 },
    { d: CRACK_C, stroke: 'outline', width: 2.4 },
    { d: CRACK_C, stroke: 'fxGold', width: 1.1 },
  ],
  /** What is left of the boulder: a low heap of rubble, its base on the origin. */
  p10Rubble: [
    { d: ellipse(0, 0, 36, 2.6), fill: 'outline', opacity: 0.25 },
    {
      d: 'M-34 0L-30 -7L-22 -10L-18 -16L-8 -18L-2 -13L6 -19L15 -15L20 -9L29 -7L35 0Z',
      fill: 'fxGrey',
      stroke: 'outline',
      width: O,
    },
    { d: 'M6 -19L15 -15L20 -9L29 -7L35 0H14L12 -10Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-22 -10L-17 -3M-8 -18L-9 -8L-2 -13M6 -19L5 -8M20 -9L16 -2M-30 -7L-26 0', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-18 -16L-8 -18M6 -19L15 -15', stroke: 'fxWhite', width: 1.3, opacity: 0.6 },
    { d: 'M-46 0L-43 -5L-38 -4L-37 0ZM40 0L43 -6L48 -4L49 0ZM-56 0L-54 -3L-51 0Z', fill: 'fxGrey', stroke: 'outline', width: 1.1 },
  ],
  /**
   * A cleaver of a sword, longer than the avatar is tall: a broad straight blade
   * with a dark spine and a bright edge, no guard, a white-wrapped grip. Lying
   * along +x, the blade starting at the origin, the grip running back to -17.
   */
  p10Cleaver: [
    { d: CLEAVER, fill: 'metal', stroke: 'outline', width: O },
    { d: CLEAVER_SPINE, fill: 'metalShade' },
    { d: CLEAVER_EDGE, fill: 'fxWhite', opacity: 0.85 },
    { d: 'M8 -1.6L66 -1.6L66 -0.6L8 -0.6Z', fill: 'metalShade', opacity: 0.7 },
    { d: 'M6 -6.8L60 -6.8L60 -6L6 -6Z', fill: 'fxWhite', opacity: 0.45 },
    { d: CLEAVER, stroke: 'outline', width: O },
    { d: LONG_GRIP, fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: LONG_WRAP, stroke: 'fxWhite', width: 1.1, opacity: 0.85 },
  ],
  /** The white cloth trailing from the grip's end, its knot on the origin, streaming to +x. Flick between A and B. */
  p10ClothA: [{ d: 'M0 -1.6Q10 -4 20 -1Q30 2 42 -1L44 2Q32 6 20 3Q10 1 0 1.6Z', fill: 'paper', stroke: 'outline', width: 1 }],
  p10ClothB: [{ d: 'M0 -1.6Q10 1 20 -2Q31 -5 42 0L43 3Q31 0 20 2Q10 5 0 1.6Z', fill: 'paper', stroke: 'outline', width: 1 }],
  /** Black energy with a red rim licking up off the cleaver, on its own frame. Flick between A and B. */
  p10BladeDarkA: [
    { d: bladeFlames(0), fill: 'softRed' },
    { d: bladeFlames(0), fill: 'glowBlack' },
  ],
  p10BladeDarkB: [
    { d: bladeFlames(1.3), fill: 'softRed' },
    { d: bladeFlames(1.3), fill: 'glowBlack' },
  ],
  /** Black power standing up off the body like flame, rimmed in red. Draw it behind the body; flip it to flicker. */
  p10DarkAura: [
    { d: COSMOS_HAZE, fill: 'softRed' },
    { d: ellipse(0, -14, 42, 44), fill: 'softBlack', opacity: 0.85 },
    { d: COSMOS_CORE, fill: 'softBlack' },
    { d: COSMOS_RIM, stroke: 'fxRed', width: 1.2, opacity: 0.45 },
    { d: COSMOS_CORE, fill: 'softRed', opacity: 0.6 },
  ],
  /** The thrown crescent: taller than the avatar, black, a red rim and a red haze, its foot on the origin, flying to +x. */
  p10Crescent: [
    { d: CRESCENT_HAZE, fill: 'softRed' },
    { d: CRESCENT, fill: 'glowBlack' },
    { d: CRESCENT, fill: 'fxBlack', opacity: 0.92 },
    { d: CRESCENT, stroke: 'fxRed', width: 2.6 },
    { d: CRESCENT_CORE, stroke: 'fxRed', width: 1.2, opacity: 0.7 },
    { d: CRESCENT_RIM, stroke: 'fxWhite', width: 1.1, opacity: 0.8 },
  ],
  /** The trail of the downward swing: a black sector edged in red, from overhead round to forward and down, about the hands. */
  p10SwingTrail: [
    { d: SWING, fill: 'softBlack' },
    { d: SWING, fill: 'glowBlack', opacity: 0.6 },
    { d: SWING_OUTER, stroke: 'fxRed', width: 3 },
    { d: SWING_OUTER, stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** A gash torn along the ground, starting at the origin and running to +x for 60. Stretch it with `sx`. */
  p10Trench: [
    { d: 'M0 -3L56 -5L60 0L56 4L0 3Z', fill: 'softRed' },
    { d: 'M0 -0.8L54 -2.2L58 0L54 2L0 0.8Z', fill: 'fxBlack', stroke: 'fxRed', width: 0.7 },
  ],
  /** A tall spire of rock far off, its base on the origin. */
  p10Crag: [
    { d: ellipse(0, 0, 40, 3), fill: 'outline', opacity: 0.25 },
    { d: CRAG, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: CRAG_SHADE, fill: 'outline', opacity: 0.25 },
    { d: 'M-24 -40L-18 -70L-12 -98M-14 -16L-10 -30', stroke: 'fxWhite', width: 1.6, opacity: 0.45 },
    { d: 'M-16 -54L-10 -50L-12 -42M8 -86L12 -78M-6 -20L0 -16', stroke: 'outline', width: 1.2, opacity: 0.5 },
  ],
  /** The spire's two halves once cut down the middle, each on the spire's own frame. */
  p10CragL: [
    { d: CRAG_L, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: CRAG_SEAM, stroke: 'fxRed', width: 2.2 },
    { d: 'M-24 -40L-18 -70L-12 -98', stroke: 'fxWhite', width: 1.6, opacity: 0.45 },
  ],
  p10CragR: [
    { d: CRAG_R, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: CRAG_R, fill: 'outline', opacity: 0.22 },
    { d: CRAG_SEAM, stroke: 'fxRed', width: 2.2 },
  ],
  /** A black burst rimmed in red: where the crescent strikes. */
  p10DarkBlast: [
    { d: circle(0, 0, 80), fill: 'softRed' },
    { d: star(12, 66, 30), fill: 'fxRed', opacity: 0.35 },
    { d: circle(0, 0, 50), fill: 'glowBlack' },
    { d: circle(0, 0, 44), stroke: 'fxRed', width: 3 },
    { d: circle(0, 0, 14), fill: 'glowWhite' },
  ],

  /**
   * A whirlwind of dust and power standing from the ground far up out of the
   * picture, its foot on the origin, light down its heart. Flick between A and B.
   */
  p10HurricaneA: [
    { d: pillar(0), fill: 'softGrey' },
    { d: pillar(0.8), fill: 'softWhite', opacity: 0.55 },
    { d: windBands(0), stroke: 'fxGrey', width: 4, opacity: 0.8 },
    { d: windBands(2), stroke: 'paper', width: 1.6, opacity: 0.7 },
    { d: 'M-12 0H12V-330H-12Z', fill: 'softWhite' },
    { d: ellipse(0, -4, 70, 12), fill: 'softGrey' },
  ],
  p10HurricaneB: [
    { d: pillar(1.5), fill: 'softGrey' },
    { d: pillar(2.4), fill: 'softWhite', opacity: 0.55 },
    { d: windBands(1.2), stroke: 'fxGrey', width: 4, opacity: 0.8 },
    { d: windBands(3.3), stroke: 'paper', width: 1.6, opacity: 0.7 },
    { d: 'M-10 0H10V-330H-10Z', fill: 'softWhite' },
    { d: ellipse(0, -4, 74, 12), fill: 'softGrey' },
  ],
  /** A thick ball of dust, soft at the edges: the cloud that swallows it. */
  p10DustBall: [
    { d: billow(0.3, 34), fill: 'softGrey' },
    { d: billow(1.4, 30), fill: 'fxGrey', opacity: 0.55 },
    { d: billow(2.2, 20), fill: 'softWhite', opacity: 0.6 },
  ],
  /** A flat ring of the dust cloud blown outward round the body. Let it grow and fade as a particle. */
  p10DustRing: [
    { d: ellipse(0, 0, 40, 8), stroke: 'fxGrey', width: 6, opacity: 0.5 },
    { d: ellipse(0, 0, 40, 8), stroke: 'paper', width: 2, opacity: 0.6 },
  ],
  /**
   * A long ragged black coat with a red lining, worn behind the body: the collar
   * stands up beside its head, the front falls open either side, and the hem
   * drags on the ground and trails away behind it in tatters.
   */
  p10Coat: [
    { d: COAT, fill: 'fxBlack', stroke: 'paper', width: 1.5, opacity: 0.95 },
    { d: COAT, fill: 'softGrey', opacity: 0.35 },
    { d: COAT_LINING, fill: 'fxRed' },
    { d: COAT_LINING, fill: 'outline', opacity: 0.35 },
    { d: COAT_FOLDS, stroke: 'fxGrey', width: 1.1, opacity: 0.7 },
    { d: COAT_SHEEN, stroke: 'fxRed', width: 1.4, opacity: 0.6 },
  ],
  /**
   * The afterimage left where it stood when it moves too fast to see: its
   * outline in the coat's colours, black with a red rim and a pale edge. Shrink
   * it rather than fade it.
   */
  p10Ghost: [
    { d: circle(0, 0, 30), fill: 'softRed', opacity: 0.7 },
    { d: circle(0, 0, 26), fill: 'fxBlack', opacity: 0.8 },
    { d: circle(0, 0, 26), stroke: 'fxRed', width: 2.6 },
    { d: circle(0, 0, 27.6), stroke: 'paper', width: 1, opacity: 0.8 },
    { d: 'M-12.4 -10V5M8.4 -10V5', stroke: 'fxRed', width: 3.4, opacity: 0.8 },
  ],
  /** A slim black blade with a small plain guard, lying along +x, the grip on the origin. */
  p10BlackBlade: [
    { d: BLACK_BLADE, fill: 'softWhite', opacity: 0.25 },
    { d: BLACK_BLADE, fill: 'fxBlack', stroke: 'outline', width: 1.4 },
    { d: 'M10 1.2L60 0.4Q64 -0.8 66 -3.4', stroke: 'fxGrey', width: 1.2 },
    { d: 'M10 -1.4L58 -2.2', stroke: 'fxWhite', width: 0.7, opacity: 0.5 },
    { d: 'M-8 -2.3H7V2.3H-8Z', fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: 'M-7.4 -2L-4.4 2M-4.4 -2L-7.4 2M-3.4 -2L-0.4 2M-0.4 -2L-3.4 2M0.6 -2L3.6 2M3.6 -2L0.6 2', stroke: 'fxGrey', width: 0.8 },
    { d: 'M7 -6.4H10V6.4H7Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
  ],
  /** A thin white cut hanging in the air where something went too fast to see. */
  p10ThinSlash: [
    { d: 'M-34 3Q0 -5 34 -3Q0 -1.6 -34 3Z', fill: 'fxWhite', stroke: 'outline', width: 0.6 },
    { d: 'M-24 1.4Q0 -3.4 24 -2.2', stroke: 'fxCyan', width: 0.7, opacity: 0.8 },
  ],
  /** A leaf, whole. */
  p10Leaf: [
    { d: LEAF_L + LEAF_R, fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: 'M0 -6V6', stroke: 'outline', width: 0.7, opacity: 0.6 },
  ],
  /** The leaf's halves, cut down the middle. */
  p10LeafHalfL: [{ d: LEAF_L, fill: 'fxGreen', stroke: 'outline', width: 1 }],
  p10LeafHalfR: [{ d: LEAF_R, fill: 'fxGreen', stroke: 'outline', width: 1 }],

  /** A sphere of red light gathering between its palms: a red haze, a burning heart, a hard rim. Flick between A and B. */
  p10RedOrbA: [
    { d: circle(0, 0, 34), fill: 'softRed' },
    { d: star(10, 30, 14), fill: 'fxRed', opacity: 0.45 },
    { d: circle(0, 0, 21), fill: 'glowRed' },
    { d: circle(0, 0, 17), stroke: 'fxRed', width: 2 },
    { d: circle(0, 0, 10), fill: 'glowWhite' },
    { d: circle(0, 0, 4.4), fill: 'fxWhite' },
  ],
  p10RedOrbB: [
    { d: circle(0, 0, 36), fill: 'softRed' },
    { d: star(10, 28, 13, -72), fill: 'fxOrange', opacity: 0.4 },
    { d: circle(0, 0, 22), fill: 'glowRed' },
    { d: circle(0, 0, 17.6), stroke: 'fxRed', width: 2 },
    { d: circle(0, 0, 10.6), fill: 'glowWhite' },
    { d: circle(0, 0, 4.8), fill: 'fxWhite' },
  ],
  /** A mote of red light drawn in toward the sphere. */
  p10RedMote: [
    { d: circle(0, 0, 5), fill: 'softRed' },
    { d: 'M0 -2.8L1.6 0L0 2.8L-1.6 0Z', fill: 'fxGold', stroke: 'fxRed', width: 0.8 },
  ],
  /** One unit (10 long, along +x) of the red beam: stretch it with `sx`. */
  p10RedBeam: [
    { d: 'M0 -12H10V12H0Z', fill: 'softRed' },
    { d: 'M0 -7H10V7H0Z', fill: 'beamRed' },
    { d: 'M0 -1.6H10V1.6H0Z', fill: 'fxWhite' },
  ],
  /** The great dome of red-orange light where the hill was, standing on the ground at its origin, far bigger than the hill. */
  p10Dome: [
    { d: 'M-150 0A150 130 0 0 1 150 0Z', fill: 'softRed' },
    { d: 'M-108 0A108 100 0 0 1 108 0Z', fill: 'glowOrange' },
    { d: 'M-108 0A108 100 0 0 1 108 0', stroke: 'fxRed', width: 3 },
    { d: 'M-62 0A62 60 0 0 1 62 0Z', fill: 'glowWhite' },
    { d: ellipse(0, 0, 170, 12), fill: 'softOrange' },
  ],
  /** The dome as a hard white shape, for the impact frame drawn on black. */
  p10DomeCut: [
    { d: 'M-80 0A80 76 0 0 1 80 0Z', fill: 'fxWhite' },
    { d: 'M-200 0Q0 -10 200 0Q0 8 -200 0Z', fill: 'fxWhite' },
  ],
  /** The whole sky lit red round the blast. */
  p10SkyRed: [{ d: ellipse(0, 0, 190, 140), fill: 'softRed' }],
  /** A ring of blast running out flat along the ground. Let it grow as a particle. */
  p10BlastRing: [
    // The halo is a stroke: two invisible specks widen its box so the stroke sits inside its gradient, not on the faded edge.
    { d: ellipse(0, 0, 40, 6) + 'M-80 -12h0.01v0.01h-0.01ZM80 12h0.01v0.01h-0.01Z', stroke: 'softOrange', width: 9 },
    { d: ellipse(0, 0, 40, 6), stroke: 'fxOrange', width: 2.6 },
    { d: ellipse(0, 0, 40, 6), stroke: 'fxWhite', width: 1 },
  ],
  /** A green hill with two trees, its foot on the origin, wider than the avatar is tall. */
  p10Hill: [
    { d: HILL, fill: 'leaf', stroke: 'outline', width: O },
    { d: HILL_SHADE, fill: 'outline', opacity: 0.18 },
    { d: 'M-40 -12Q-30 -20 -20 -22M10 -30Q24 -28 34 -18M-14 -8L-10 -10M20 -10L24 -12', stroke: 'outline', width: 1.1, opacity: 0.4 },
    { d: 'M-8 -33V-46M14 -31V-41', stroke: 'wood', width: 2.6 },
    { d: circle(-8, -50, 8) + circle(14, -44, 6.4), fill: 'fxGreen', stroke: 'outline', width: 1.3 },
    { d: circle(-11, -53, 2.6) + circle(12, -46, 2), fill: 'fxWhite', opacity: 0.35 },
  ],
  /** Where the hill was: a scorched hollow, its rim still glowing. */
  p10HillGone: [
    { d: ellipse(0, 0, 80, 7), fill: 'softBlack' },
    { d: 'M-66 0Q-48 -7 -30 -4Q0 8 30 -4Q48 -7 66 0Z', fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    // Each glow its own shape: a gradient fills the box of the whole path.
    { d: ellipse(-40, -5, 16, 4.5), fill: 'softOrange' },
    { d: ellipse(40, -5, 16, 4.5), fill: 'softOrange' },
    { d: ellipse(-40, -5.4, 8, 1.8), fill: 'glowOrange', opacity: 0.8 },
    { d: ellipse(40, -5.4, 8, 1.8), fill: 'glowOrange', opacity: 0.8 },
    { d: 'M-24 0Q0 6 24 0', stroke: 'fxBlack', width: 2, opacity: 0.6 },
  ],
  /** A hand held up in a V for victory, palm out. */
  p10VSign: [
    { d: V_FINGERS, fill: 'body', stroke: 'outline', width: 1.3 },
    { d: V_PALM, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-4 2Q0 4 4 2', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: 'M-3.4 -3H1', stroke: 'paper', width: 0.9, opacity: 0.5 },
  ],

  /**
   * A sword with its edge on the inside of its curve: the blade bends up toward
   * the tip, and the bright edge runs along the top, the inner side, where an
   * ordinary sword has its back. Lying along +x, the grip on the origin.
   */
  p10RevBlade: [
    { d: REV_BLADE, fill: 'metal', stroke: 'outline', width: O },
    { d: REV_SPINE, fill: 'metalShade' },
    { d: REV_EDGE, fill: 'fxWhite' },
    { d: KATANA_GRIP, fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: KATANA_WRAP, stroke: 'fxWhite', width: 0.9, opacity: 0.75 },
    { d: ellipse(7.4, 0, 2.2, 6), fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
  ],
  /** A hard little glint running along an edge. */
  p10EdgeGlint: [
    { d: circle(0, 0, 7), fill: 'glowWhite' },
    { d: star(4, 8, 1, 0), fill: 'fxWhite' },
  ],
  /** One of the nine strikes: a stroke of white light ending in a gold-white head at the origin, coming from -x. */
  p10StrikeStreak: [
    { d: 'M0 -7L-52 -2V2L0 7Z', fill: 'softGold' },
    { d: 'M0 -4.4L-50 -1V1L0 4.4Z', fill: 'beamWhite' },
    { d: circle(0, 0, 8), fill: 'glowWhite' },
    { d: 'M4 0L-34 -0.8V0.8Z', fill: 'fxWhite' },
  ],
  /** Where one of the nine strikes lands: a hard four-pointed flash. */
  p10StrikeStar: [
    { d: circle(0, 0, 13), fill: 'softGold' },
    { d: star(4, 12, 2, 0), fill: 'fxWhite', stroke: 'fxGold', width: 1 },
    { d: star(4, 6, 1.2, 45), fill: 'fxWhite' },
  ],
  /** A long red ponytail tied low behind the head, hanging down its back to the left. Draw it behind the body. */
  p10Ponytail: [
    { d: TAIL, fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: TAIL_SHADE, fill: 'outline', opacity: 0.25 },
    { d: 'M-24 -12Q-32 2 -34 16M-28 -8Q-34 6 -38 20', stroke: 'fxOrange', width: 1, opacity: 0.7 },
    { d: 'M-21 -19L-25 -12', stroke: 'paper', width: 3 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
