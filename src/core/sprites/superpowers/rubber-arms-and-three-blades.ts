/**
 * Sprite pack for the superpowers in ../../superpowers/rubber-arms-and-three-blades.ts: a rubber arm and its fist, jet trails,
 * a giant blown-up fist, a cloud collar and pop-out eyes, a bent bolt held
 * like a stick, a bandana and three blades, a boulder cut in four, a dark
 * pulse of will, small fainted onlookers, and a raised forearm with a mark.
 * Every name here starts with `p13`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, spritePack, star } from '../../shape-kit';

// ── the rubber arm ──────────────────────────────────────────────────────────

/** One unit of stretched arm, 10 long along +x: stretch it with `sx`, thicken it with `scale`. */
const TUBE = 'M0 -3.6H10V3.6H0Z';
/** A fist punching toward +x, knuckles on the right. */
const FIST = 'M-4 -6.4H3Q6.4 -6.4 7.4 -4.6Q8.8 -3.2 7.6 -1.6Q8.8 0 7.6 1.6Q8.8 3.2 7.4 4.6Q6.4 6.4 3 6.4H-4Q-7 6.4 -7 3.4V-3.4Q-7 -6.4 -4 -6.4Z';
const FIST_SHADE = 'M-6.6 2.2Q0 4.6 7.6 2.4Q7.6 6 3.6 6.2H-4Q-6.6 6 -6.6 3.4Z';
const THUMB = 'M-1.4 -5V-11.6Q-1.4 -14 1.2 -14Q3.8 -14 3.8 -11.6V-5Z';
const KNUCKLES = 'M7.6 -1.6H4M7.6 1.6H4M7.4 4.6H4M-3 -6Q-2.4 -1.6 2.6 -1.4';
/** The same fist, three and a half times the size, for the blown-up arm. */
const BIG = 3.5;
const scaled = (d: string, by: number): string => d.replace(/-?\d+(\.\d+)?/g, (n) => String(r2(Number(n) * by)));

// ── the rock pillar ─────────────────────────────────────────────────────────

/** Move a path made only of M, L, Q, C and Z (coordinates in pairs). */
const moved = (d: string, dx: number, dy: number): string => {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (n) => String(r2(Number(n) + (i++ % 2 === 0 ? dx : dy))));
};
const PILLAR = 'M-22 0L-24 -30L-20 -62L-23 -96L-16 -122L-4 -132L10 -128L19 -112L24 -84L20 -52L24 -22L22 0Z';
const STUMP = 'M-22 0L-24 -30L-23 -36L-8 -30L6 -38L23 -30L24 -22L22 0Z';
const PILLAR_TOP = moved('M-23 -36L-20 -62L-23 -96L-16 -122L-4 -132L10 -128L19 -112L24 -84L20 -52L23 -30L6 -38L-8 -30Z', 0, 80);

// ── the cloud collar and the white hair ─────────────────────────────────────

const CLOUD_BACK =
  circle(-34, 6, 9) + circle(-27, -4, 8) + circle(-39, 15, 7.4) + circle(-20, -12, 6.6) +
  circle(34, 6, 9) + circle(27, -4, 8) + circle(39, 15, 7.4) + circle(20, -12, 6.6);
const CLOUD_FRONT =
  circle(-27, 17, 6.4) + circle(-18, 21, 6.6) + circle(-7, 23.4, 6.6) + circle(5, 23.4, 6.6) + circle(16, 21.4, 6.6) + circle(26, 17.4, 6.4);
const HAIR =
  'M-24 -6C-31 -18 -27 -30 -21 -36C-21 -28 -17 -29 -14 -40C-9 -33 -5 -39 -1 -50C3 -40 7 -38 12 -45C14 -35 18 -32 23 -37C28 -28 30 -16 24 -6Z';

// ── the rubbered bolt ───────────────────────────────────────────────────────

const BOLT_A = 'M-34 0L-25 -5L-17 3L-8 -6L1 3L10 -5L19 3L27 -4L34 1';
const SKY_BOLT = 'M-6 -240L8 -200L-10 -166L6 -130L-8 -96L10 -62L-6 -30L0 0';
const SKY_FORKS = 'M8 -200L24 -186L30 -164M6 -130L-14 -116L-20 -96M10 -62L26 -50';
const BOLT_B = 'M-34 1C-26 -8 -20 8 -11 -3C-3 -12 3 9 12 -2C19 -10 25 8 34 -1';

// ── the three blades and the boulder ────────────────────────────────────────

/** A blade with its grip at the origin: grip from -5 to 4, guard, then the blade out along +x. */
const GRIP = 'M-5.4 -1.7H4V1.7H-5.4Q-6.4 0 -5.4 -1.7Z';
const GRIP_WRAP = 'M-4 -1.7L-2.4 1.7M-2.4 -1.7L-4 1.7M-0.6 -1.7L1 1.7M1 -1.7L-0.6 1.7';
const BLADE = 'M5.4 -1.3H32Q37 -1.3 39.4 0.8L35 1.4H5.4Z';
/** The boulder, sitting on its base at the origin, and the three parallel cuts through it. */
const ROCK = 'M-20 0L-23 -9L-21 -20L-14 -30L-3 -36L9 -35L18 -28L23 -17L23 -6L20 0Z';
const ROCK_A = 'M-20 0L-20.5 -1.4L23 -15.4L23 -6L20 0Z';
const ROCK_B = 'M-20.5 -1.4L-23 -9L-22.7 -10.7L19.7 -24.3L23 -17L23 -15.4Z';
const ROCK_C = 'M-22.7 -10.7L-21 -20L-19.8 -21.6L12.8 -32.1L18 -28L19.7 -24.3Z';
const ROCK_D = 'M-19.8 -21.6L-14 -30L-3 -36L9 -35L12.8 -32.1Z';
const CUTS = 'M-34 2.9L34 -18.9M-34 -7.1L34 -28.9M-34 -17.1L34 -38.9';

// ── the pulse of will ───────────────────────────────────────────────────────

/** The arc of the wave: half an ellipse 30 out each side and 22 high, its feet on the origin. */
const ARC = 'M-30 0C-30 -29.3 30 -29.3 30 0';
/** The same arc with a fine crackle along it, different for each seed. */
function crackleArc(seed: number): string {
  const count = 28;
  let d = '';
  for (let i = 0; i <= count; i++) {
    const a = Math.PI + (i / count) * Math.PI;
    const j = i === 0 || i === count ? 0 : (i % 2 === 0 ? 1 : -1) * (0.4 + 0.9 * noise(i, seed));
    d += `${i === 0 ? 'M' : 'L'}${r2(Math.cos(a) * (30 + j))} ${r2(Math.sin(a) * (22 + j))}`;
  }
  return d;
}
const ARC_A = crackleArc(3);
const ARC_B = crackleArc(8);
const SPARK_A = 'M-9 -4L-3 2L1 -4L6 3L10 -1';
const SPARK_B = 'M-10 1L-5 -4L-1 3L4 -3L9 2';

// ── the back view and the raised arm ────────────────────────────────────────

const BODY_LIGHT = 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z';
/** A forearm raised straight up from the origin (the elbow), fist at the top. */
const FOREARM = 'M-4.4 2Q-4.6 -14 -4 -26H4Q4.6 -14 4.4 2Q0 4 -4.4 2Z';
const ARM_FIST = 'M-5.6 -27Q-6 -35.4 0 -35.6Q6 -35.4 5.6 -27Q0 -24.6 -5.6 -27Z';
const ARM_KNUCKLES = 'M-3.2 -33.6V-31M0 -34.4V-31.6M3.2 -33.6V-31';
const WRAPS = 'M-4.5 -20.4L4.4 -22.4M-4.5 -16.6L4.5 -18.6M-4.6 -12.8L4.6 -14.8M-4.6 -9L4.6 -11';
const WRAP_BAND = 'M-4.7 -23.4L4.4 -25L4.6 -9.4L-4.6 -7.6Z';
const X_MARK = 'M-2.8 -21L2.8 -12.4M2.8 -21L-2.8 -12.4';

const sprites = {
  /** One unit of stretched rubber arm along +x, in the body's own colour. */
  p13Tube: [
    { d: TUBE, fill: 'body' },
    { d: 'M0 1H10V3.6H0Z', fill: 'shade' },
    { d: 'M0 -1.8H10', stroke: 'paper', width: 1, opacity: 0.45 },
    { d: 'M0 -3.6H10M0 3.6H10', stroke: 'outline', width: 1.5 },
  ],
  /** A fist punching toward +x: curled fingers on the right, the thumb wrapped over the top. */
  p13Fist: [
    { d: FIST, fill: 'body', stroke: 'outline', width: 1.6 },
    { d: 'M-6.6 2.2Q0 4.6 7.6 2.4Q7.6 6 3.6 6.2H-4Q-6.6 6 -6.6 3.4Z', fill: 'shade', opacity: 0.85 },
    { d: KNUCKLES, stroke: 'outline', width: 1.1, opacity: 0.8 },
    { d: 'M-5.4 -6.2Q1.6 -7.6 5.4 -4.6Q4.6 -2.2 -0.6 -2.6Q-4 -2.8 -5.4 -6.2Z', fill: 'body', stroke: 'outline', width: 1.2 },
    { d: 'M-4.4 -4.8Q-1 -5.8 2.6 -4.8', stroke: 'paper', width: 1.1, opacity: 0.55 },
    { d: 'M7.6 -4.4Q8.6 -3.2 7.8 -1.8', stroke: 'paper', width: 0.9, opacity: 0.5 },
  ],
  /** The blow landing: an orange haze, a white-hot heart and a spiky comic starburst. */
  p13Bam: [
    { d: circle(0, 0, 40), fill: 'softOrange', opacity: 0.8 },
    { d: circle(0, 0, 24), fill: 'glowGold' },
    { d: star(12, 30, 14, -90), fill: 'fxWhite', stroke: 'fxOrange', width: 2.4 },
    { d: star(12, 19, 9, -75), fill: 'fxGold', opacity: 0.85 },
    { d: circle(0, 0, 7), fill: 'fxWhite' },
  ],
  /** A fist with its thumb up, to be bitten. */
  p13Thumb: [
    { d: THUMB, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: FIST, fill: 'body', stroke: 'outline', width: 1.5 },
    { d: FIST_SHADE, fill: 'shade', opacity: 0.85 },
    { d: 'M-6.8 -2.2H3.6M-6.8 0.8H3.6M-6.8 3.6H3.4', stroke: 'outline', width: 1, opacity: 0.7 },
    { d: 'M-0.4 -12Q0.4 -13.2 1.8 -13.2', stroke: 'paper', width: 0.9, opacity: 0.6 },
  ],
  /** The bitten thumb blown up with the rest of the fist: enormous, the thumb still pointing up. */
  p13BigThumb: [
    { d: scaled(THUMB, BIG), fill: 'body', stroke: 'outline', width: O + 0.6 },
    { d: scaled('M2.2 -5.6V-11.6Q2.2 -13 3 -13.4', BIG), stroke: 'shade', width: 3.4, opacity: 0.8 },
    { d: scaled(FIST, BIG), fill: 'body', stroke: 'outline', width: O + 0.6 },
    { d: scaled(FIST_SHADE, BIG), fill: 'shade', opacity: 0.85 },
    { d: scaled('M-6.8 -2.2H3.6M-6.8 0.8H3.6M-6.8 3.6H3.4', BIG), stroke: 'outline', width: O, opacity: 0.7 },
    { d: scaled('M-5 -4.6Q-3 -5.6 -0.4 -5.2', BIG), stroke: 'paper', width: 3.4, opacity: 0.5 },
    { d: scaled('M-0.4 -12Q0.4 -13.2 1.8 -13.2', BIG), stroke: 'paper', width: 2.6, opacity: 0.6 },
    { d: scaled('M-1.6 -10.6L0 -9.4L1.6 -10.6L3 -9.4', BIG), stroke: 'outline', width: 1.6, opacity: 0.7 },
  ],
  /** The blown-up fist, enormous, punching toward +x: tight as a balloon, shining. */
  p13BigFist: [
    { d: scaled(FIST, BIG), fill: 'body', stroke: 'outline', width: O + 0.8 },
    { d: scaled(FIST_SHADE, BIG), fill: 'shade', opacity: 0.85 },
    { d: scaled(KNUCKLES, BIG), stroke: 'outline', width: O, opacity: 0.8 },
    { d: scaled('M-5.4 -6.2Q1.6 -7.6 5.4 -4.6Q4.6 -2.2 -0.6 -2.6Q-4 -2.8 -5.4 -6.2Z', BIG), fill: 'body', stroke: 'outline', width: O + 0.2 },
    { d: scaled('M-4.4 -4.8Q-1 -5.8 2.6 -4.8', BIG), stroke: 'paper', width: 3.2, opacity: 0.55 },
    { d: scaled('M-5.6 -1.4Q-6 1 -5.2 2.4', BIG), stroke: 'paper', width: 2.6, opacity: 0.35 },
    { d: scaled(circle(-3.6, -4.6, 0.8), BIG), fill: 'paper', opacity: 0.8 },
    { d: scaled('M7.6 -4.4Q8.6 -3.2 7.8 -1.8', BIG), stroke: 'paper', width: 2.4, opacity: 0.5 },
  ],
  /** One unit of the blown-up arm along +x, much thicker than the plain one. */
  p13BigTube: [
    { d: 'M0 -9H10V9H0Z', fill: 'body' },
    { d: 'M0 3H10V9H0Z', fill: 'shade' },
    { d: 'M0 -5H10', stroke: 'paper', width: 2.2, opacity: 0.4 },
    { d: 'M0 -9H10M0 9H10', stroke: 'outline', width: O + 0.4 },
  ],
  /** A jet trail, thick at the origin and thinning out to +x. Stretch it with `sx`. */
  p13Jet: [
    { d: 'M0 -7Q5 -4 10 -0.6V0.6Q5 4 0 7Z', fill: 'softPink' },
    { d: 'M0 -4.6Q5 -3 10 -0.4V0.4Q5 3 0 4.6Z', fill: 'beamPink' },
    { d: 'M0 -1.4Q5 -0.7 10 0Q5 0.7 0 1.4Z', fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A wisp of steam: soft white puffs with no edge, rising. */
  p13Steam: [
    { d: circle(0, 0, 9) + circle(6, -5, 6.4) + circle(-5, -6, 5.4), fill: 'softWhite', opacity: 0.6 },
    { d: circle(1, -2, 4.6), fill: 'softWhite', opacity: 0.7 },
  ],
  /** A flush of pink over `p13Fist`, for a fist on a body gone pink. Same origin. */
  p13FistWash: [{ d: FIST, fill: 'fxPink', opacity: 0.55 }],
  /** A few bits of straw knocked loose. */
  p13Straw: [
    { d: 'M-4 -1L4 1M-3 2L3 -2M-1 -3L1 3', stroke: 'outline', width: 2 },
    { d: 'M-4 -1L4 1M-3 2L3 -2M-1 -3L1 3', stroke: 'woodLight', width: 1.1 },
  ],
  /** A pink burst where a blow too fast to see lands: haze, a hot heart, a sharp star. */
  p13JetHit: [
    { d: circle(0, 0, 30), fill: 'softPink' },
    { d: circle(0, 0, 16), fill: 'glowPink' },
    { d: star(8, 22, 6, -90), fill: 'fxWhite', stroke: 'fxPink', width: 1.6 },
    { d: circle(0, 0, 4.4), fill: 'fxWhite' },
  ],

  /** Puffs of white cloud round its shoulders: the half behind it. */
  p13CloudBack: [
    { d: CLOUD_BACK, stroke: 'fxGrey', width: 3 },
    { d: CLOUD_BACK, fill: 'fxWhite' },
    { d: 'M-38 10Q-34 13 -30 10M30 10Q34 13 38 10M-28 -5Q-25 -2 -22 -5M22 -5Q25 -2 28 -5', stroke: 'fxGrey', width: 1, opacity: 0.6 },
  ],
  /** The same collar of cloud: the half that passes in front, low, under its mouth. */
  p13CloudFront: [
    { d: CLOUD_FRONT, stroke: 'fxGrey', width: 3 },
    { d: CLOUD_FRONT, fill: 'fxWhite' },
    { d: 'M-21 22Q-17 24.6 -13 22.4M-2 25Q2 27 6 25M14 23Q18 24.6 21 22', stroke: 'fxGrey', width: 1, opacity: 0.55 },
  ],
  /** White hair standing up like flame over the top of its head. Draw it behind the body. */
  p13WhiteHair: [
    { d: HAIR, fill: 'fxWhite', stroke: 'fxGrey', width: 1.6 },
    { d: 'M-17 -26Q-15 -31 -14 -36M-3 -32Q-1 -40 -1 -45M9 -30Q11 -36 12 -40', stroke: 'fxGrey', width: 1.1, opacity: 0.6 },
  ],
  /** A white ring in the middle of a red eye. */
  p13EyeRing: [{ d: circle(0, 0, 2.3), stroke: 'fxWhite', width: 1.5 }],
  /** A coiled spring 10 long along +x, for an eye on a stalk. Stretch it with `sx`. */
  p13Spring: [
    { d: 'M0 0L1.2 -3L3.7 3L6.2 -3L8.7 3L10 0', stroke: 'outline', width: 2.6 },
    { d: 'M0 0L1.2 -3L3.7 3L6.2 -3L8.7 3L10 0', stroke: 'paper', width: 1.1 },
  ],
  /** An eyeball popped out: red, with a white ring. */
  p13Eyeball: [
    { d: ellipse(0, 0, 6.4, 7.4), fill: 'fxWhite', stroke: 'outline', width: 1.5 },
    { d: circle(0, 0.6, 4.4), fill: 'fxRed' },
    { d: circle(0, 0.6, 2.2), stroke: 'fxWhite', width: 1.2 },
    { d: circle(-2.2, -3.2, 1.1), fill: 'fxWhite' },
  ],
  /** A bolt of lightning held like a stick, two frames to wriggle between: a gold haze, a gold bolt, a white-hot core. */
  p13BoltA: [
    { d: BOLT_A, stroke: 'softGold', width: 16 },
    { d: BOLT_A, stroke: 'fxOrange', width: 7, opacity: 0.85 },
    { d: BOLT_A, stroke: 'fxGold', width: 4.6 },
    { d: BOLT_A, stroke: 'fxWhite', width: 1.8 },
    { d: 'M-34 0L-40 -4M-34 0L-39 5M34 1L40 -3M34 1L39 6', stroke: 'fxGold', width: 1.6 },
  ],
  p13BoltB: [
    { d: BOLT_B, stroke: 'softGold', width: 16 },
    { d: BOLT_B, stroke: 'fxOrange', width: 7, opacity: 0.85 },
    { d: BOLT_B, stroke: 'fxGold', width: 4.6 },
    { d: BOLT_B, stroke: 'fxWhite', width: 1.8 },
    { d: 'M-34 1L-40 -3M-34 1L-38 6M34 -1L40 -5M34 -1L39 4', stroke: 'fxGold', width: 1.6 },
  ],
  /** A bolt of lightning straight down out of the sky, its foot at the origin. */
  p13SkyBolt: [
    { d: SKY_BOLT, stroke: 'softGold', width: 26 },
    { d: SKY_BOLT + SKY_FORKS, stroke: 'fxOrange', width: 6, opacity: 0.8 },
    { d: SKY_BOLT + SKY_FORKS, stroke: 'fxGold', width: 3.6 },
    { d: SKY_BOLT, stroke: 'fxWhite', width: 2 },
    { d: circle(0, 0, 18), fill: 'glowGold' },
  ],
  /** A ring of white light going out, feathered: wide faint strokes under a thin bright one. */
  p13SoftRing: [
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 12, opacity: 0.08 },
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 7, opacity: 0.14 },
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 3.6, opacity: 0.25 },
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 1.4, opacity: 0.5 },
    { d: circle(0, 0, 30), stroke: 'fxGrey', width: 0.6, opacity: 0.35 },
  ],
  /** White light pouring off it as it changes: a wide white haze with a hot heart. */
  p13HaloWhite: [
    { d: circle(0, 0, 70), fill: 'softWhite' },
    { d: circle(0, 0, 38), fill: 'glowWhite', opacity: 0.9 },
  ],

  /** A tall pillar of rock standing on the origin: the giant fist's target. */
  p13Pillar: [
    { d: PILLAR, fill: 'fxGrey', stroke: 'outline', width: O + 0.4 },
    { d: 'M10 -128L19 -112L24 -84L20 -52L24 -22L22 0H12L15 -24L11 -54L15 -86L8 -116Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-18 -66L-15 -94L-10 -116M-19 -20L-17 -44', stroke: 'fxWhite', width: 2, opacity: 0.3 },
    { d: 'M-22 -62L-6 -58L6 -64L20 -52M-23 -96L-8 -92L4 -98L24 -84M-24 -30L-8 -30L6 -36L24 -22', stroke: 'outline', width: 1.2, opacity: 0.4 },
    { d: 'M-8 -76L-4 -70L-7 -64M4 -112L8 -106M-12 -14L-8 -8L-11 -4', stroke: 'outline', width: 1.2, opacity: 0.55 },
  ],
  /** What is left of the pillar after the blow: a broken stump. */
  p13Stump: [
    { d: STUMP, fill: 'fxGrey', stroke: 'outline', width: O + 0.4 },
    { d: 'M12 -34L23 -30L24 -22L22 0H12L15 -24Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-23 -36L-8 -30L6 -38L23 -30', stroke: 'fxWhite', width: 1.6, opacity: 0.5 },
    { d: 'M-12 -14L-8 -8L-11 -4M2 -30L4 -24', stroke: 'outline', width: 1.2, opacity: 0.55 },
  ],
  /** The top of the pillar, broken off, centred on its own middle so it can tumble. */
  p13PillarTop: [
    { d: PILLAR_TOP, fill: 'fxGrey', stroke: 'outline', width: O + 0.4 },
    { d: moved('M10 -128L19 -112L24 -84L20 -52L23 -30L14 -34L15 -56L11 -86L8 -116Z', 0, 80), fill: 'outline', opacity: 0.22 },
    { d: moved('M-23 -36L-8 -30L6 -38L23 -30', 0, 80), stroke: 'fxWhite', width: 1.6, opacity: 0.5 },
    { d: moved('M-22 -62L-6 -58L6 -64L20 -52M-23 -96L-8 -92L4 -98L24 -84', 0, 80), stroke: 'outline', width: 1.2, opacity: 0.4 },
  ],

  /** A dark bandana tied over the top of its head, knot and tails at the side. In body coordinates. */
  p13Bandana: [
    { d: 'M20.4 -14.6L31 -10.4L28.4 -5.4ZM20.6 -14.4L30.4 -19.8L30 -14Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: 'M-22 -11.5C-25 -26 -14 -28.6 0 -28.6C14 -28.6 25 -26 22 -11.5Q0 -22 -22 -11.5Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.4 },
    { d: 'M-14 -24Q-6 -27 2 -26.4M-18 -16Q-10 -20 -4 -19.6M8 -22Q14 -22 18 -18', stroke: 'fxGrey', width: 1, opacity: 0.7 },
    { d: circle(21, -13.4, 3), fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
  ],
  /** A blade, its grip at the origin and the edge running out along +x. */
  p13Katana: [
    { d: BLADE, fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M7 -0.4H33', stroke: 'fxWhite', width: 0.8, opacity: 0.8 },
    { d: GRIP, fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: GRIP_WRAP, stroke: 'outline', width: 0.8, opacity: 0.7 },
    { d: ellipse(4.6, 0, 1.3, 3.4), fill: 'fxGold', stroke: 'outline', width: 1 },
  ],
  /** The boulder, whole. Its origin is the middle of its base. */
  p13Rock: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M9 -35L18 -28L23 -17L23 -6L20 0H12L16 -10L15 -24Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-12 -22L-8 -18L-9 -13M2 -30L5 -26M-14 -6L-10 -8', stroke: 'outline', width: 1.1, opacity: 0.55 },
  ],
  /** The boulder cut in four along the three lines: bottom slice up to the top one. Same origin as the whole. */
  p13RockA: [
    { d: ROCK_A, fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: 'M-20.5 -1.4L23 -15.4', stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
  ],
  p13RockB: [
    { d: ROCK_B, fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: 'M-22.7 -10.7L19.7 -24.3', stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
  ],
  p13RockC: [
    { d: ROCK_C, fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: 'M-19.8 -21.6L12.8 -32.1', stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
  ],
  p13RockD: [
    { d: ROCK_D, fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: 'M-12 -31L-4 -34', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** Three parallel cuts of light through the boulder, on the boulder's origin. */
  p13Slashes: [
    { d: CUTS, stroke: 'fxCyan', width: 6, opacity: 0.3 },
    { d: CUTS, stroke: 'outline', width: 3.4, opacity: 0.5 },
    { d: CUTS, stroke: 'fxWhite', width: 2.2 },
  ],

  /** The pulse of will: a thin, soft arc of pressure standing on the ground (origin), 30 out each side. Flick with `p13WillArcB`. */
  p13WillArcA: [
    { d: ARC, stroke: 'fxRed', width: 3.4, opacity: 0.08 },
    { d: ARC, stroke: 'fxRed', width: 1.8, opacity: 0.16 },
    { d: ARC, stroke: 'fxBlack', width: 1, opacity: 0.35 },
    { d: ARC_A, stroke: 'fxRed', width: 0.45, opacity: 0.8 },
    { d: ARC, stroke: 'fxWhite', width: 0.18, opacity: 0.35 },
  ],
  p13WillArcB: [
    { d: ARC, stroke: 'fxRed', width: 3.4, opacity: 0.08 },
    { d: ARC, stroke: 'fxRed', width: 1.8, opacity: 0.16 },
    { d: ARC, stroke: 'fxBlack', width: 1, opacity: 0.35 },
    { d: ARC_B, stroke: 'fxRed', width: 0.45, opacity: 0.8 },
    { d: ARC, stroke: 'fxWhite', width: 0.18, opacity: 0.35 },
  ],
  /** The air gone heavy round it: a dim dome of pressure, red at the rim. */
  p13WillDome: [
    { d: circle(0, 0, 34), fill: 'softBlack' },
    { d: circle(0, 0, 30), fill: 'softRed', opacity: 0.35 },
  ],
  /** A spark of red-black lightning, two frames: a red haze, a black bolt, a red rim. */
  p13SparkA: [
    { d: SPARK_A, stroke: 'softRed', width: 10 },
    { d: SPARK_A, stroke: 'fxBlack', width: 3.6 },
    { d: SPARK_A, stroke: 'fxRed', width: 1.4 },
  ],
  p13SparkB: [
    { d: SPARK_B, stroke: 'softRed', width: 10 },
    { d: SPARK_B, stroke: 'fxBlack', width: 3.6 },
    { d: SPARK_B, stroke: 'fxRed', width: 1.4 },
  ],
  /** A small onlooker, out cold: eyes rolled up white, foam at its mouth. */
  p13Faint: [
    { d: circle(0, 0, 26), fill: 'shade' },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: BODY_LIGHT, fill: 'paper', opacity: 0.4 },
    { d: ellipse(-10.4, -3, 4.6, 7.4) + ellipse(10.4, -3, 4.6, 7.4), fill: 'fxWhite', stroke: 'eye', width: 2 },
    { d: circle(-3, 12, 3.4) + circle(2.6, 13.4, 3) + circle(0, 9.4, 2.6) + circle(5.6, 10, 2), fill: 'fxWhite', stroke: 'fxGrey', width: 1.2 },
  ],

  /** The sea behind, far off: a soft wash of blue between the horizon and the ground, fading out at every edge, flecks of white. Centre it on the horizon, 24 above the ground. */
  p13Sea: [
    { d: ellipse(0, 12, 92, 12), fill: 'softBlue', opacity: 0.38 },
    { d: ellipse(0, 4, 70, 6), fill: 'softCyan', opacity: 0.3 },
    { d: 'M-66 9H-54M-44 6H-32M24 12H38M50 7H62M-30 17H-18M40 19H50', stroke: 'fxWhite', width: 1.1, opacity: 0.22 },
    { d: 'M-18 15H-6M6 5H16', stroke: 'fxWhite', width: 1.1, opacity: 0.3 },
  ],
  /** Itself seen from behind: no face, only its round back. */
  p13Back: [
    { d: circle(0, 0, 26.6), fill: 'shade' },
    { d: circle(-1.6, -1.8, 24.6), fill: 'body' },
    { d: BODY_LIGHT, fill: 'paper', opacity: 0.4 },
    { d: 'M-8 22Q0 24.4 8 22', stroke: 'shade', width: 1.6, opacity: 0.8 },
  ],
  /** A forearm raised straight up, wrapped in a bandage. The elbow is at the origin. */
  p13ArmWrapped: [
    { d: FOREARM, fill: 'body', stroke: 'outline', width: 1.5 },
    { d: ARM_FIST, fill: 'body', stroke: 'outline', width: 1.5 },
    { d: ARM_KNUCKLES, stroke: 'outline', width: 1, opacity: 0.7 },
    { d: WRAP_BAND, fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: WRAPS, stroke: 'fxGrey', width: 0.9 },
  ],
  /** The same forearm, the bandage gone: a black cross marked on it. */
  p13ArmX: [
    { d: FOREARM, fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M2 -24Q3.6 -14 2.6 0', stroke: 'shade', width: 1.8, opacity: 0.8 },
    { d: ARM_FIST, fill: 'body', stroke: 'outline', width: 1.5 },
    { d: ARM_KNUCKLES, stroke: 'outline', width: 1, opacity: 0.7 },
    { d: X_MARK, stroke: 'fxWhite', width: 4, opacity: 0.7 },
    { d: X_MARK, stroke: 'fxBlack', width: 2.4 },
  ],
  /** A loose strip of bandage, fluttering. */
  p13Strip: [
    { d: 'M0 0Q4 -3.4 8 0T16 0T24 0', stroke: 'outline', width: 4 },
    { d: 'M0 0Q4 -3.4 8 0T16 0T24 0', stroke: 'fxWhite', width: 2.6 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
