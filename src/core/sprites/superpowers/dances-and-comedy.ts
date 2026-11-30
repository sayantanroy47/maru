/**
 * Sprite pack for the superpowers in ../../superpowers/dances-and-comedy.ts: three dances (an ending-credits line
 * dance, a cheer routine with pom-poms, a soft swaying idol dance), a stage
 * fright meltdown, a princely welcome in rose petals, a taste that sweeps it
 * off its feet, and a splash of cold water that turns it into a panda.
 *
 * Every name here starts with `p24`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; several sub-paths share one `d` where a
 * drawing needs more detail.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, rays, spritePack, star, sunburst, tilted } from '../../shape-kit';

/** A rectangle as path data. */
const rect = (x: number, y: number, w: number, h: number): string => `M${x} ${y}h${w}v${h}h${-w}Z`;

// ── hands ────────────────────────────────────────────────────────────────────

/** A round fist with the index finger pointing straight up (-y), knuckles shaded. Turn it to point anywhere. */
const POINT: readonly Shape[] = [
  { d: 'M-2.1 -2.4V-12.6A2.1 2.1 0 0 1 2.1 -12.6V-2.4Z', fill: 'body', stroke: 'outline', width: 1.4 },
  { d: circle(0, 0, 5.4), fill: 'body', stroke: 'outline', width: 1.5 },
  { d: 'M-4.6 2.2Q0 6 4.6 2.2Q2.6 5.4 0 5.4Q-2.6 5.4 -4.6 2.2Z', fill: 'shade', opacity: 0.7 },
  { d: 'M-2.4 -2.2Q0.4 -0.6 2.6 -2.4', stroke: 'outline', width: 1, opacity: 0.6 },
  { d: 'M-0.9 -11.6V-6', stroke: 'fxWhite', width: 0.9, opacity: 0.45 },
];

// ── the small copies dancing behind in a line ────────────────────────────────
// Drawn at full size (radius 26) and placed at a fraction of it. Arms are a
// thick inked stroke behind the body; hands round at the ends.

const MINI_SHADE = circle(0, 0, 26);
const MINI_BODY = circle(-1.6, -1.8, 24);
const MINI_EYES = 'M-10.4 -9.5V4.5M10.4 -9.5V4.5';
const MINI_WINK = 'M-15.4 -1.4Q-10.4 -6.4 -5.4 -1.4M10.4 -9.5V4.5';

function mini(arms: string, hands: string, fingers: string, eyes = MINI_EYES, armsInFront = false): readonly Shape[] {
  const armShapes: Shape[] = [
    { d: arms, stroke: 'outline', width: 8.6 },
    { d: arms, stroke: 'body', width: 5 },
  ];
  const body: Shape[] = [
    { d: MINI_SHADE, fill: 'shade', stroke: 'outline', width: 2.4 },
    { d: MINI_BODY, fill: 'body' },
    { d: tilted(-9, -14, 7, 3.6, -30), fill: 'fxWhite', opacity: 0.4 },
    { d: eyes, stroke: 'eye', width: eyes === MINI_EYES ? 8.4 : 5 },
    { d: 'M-4 11Q0 15 4 11', stroke: 'eye', width: 2.4 },
    { d: ellipse(-17, 8, 4.6, 2.6) + ellipse(17, 8, 4.6, 2.6), fill: 'fxPink', opacity: 0.45 },
  ];
  const ends: Shape[] = [
    { d: fingers, stroke: 'outline', width: 4.4 },
    { d: hands, fill: 'body', stroke: 'outline', width: 2.6 },
  ];
  return armsInFront ? [...body, ...armShapes, ...ends] : [...armShapes, ...body, ...ends];
}

// ── music notes ──────────────────────────────────────────────────────────────
const NOTE_HEAD = tilted(-2.4, 4, 3.4, 2.5, -24);
const NOTE_STEM = 'M0.6 3.4V-9Q6 -7 6.4 -1.6Q4.6 -5 0.6 -5.4';
const NOTES_HEADS = tilted(-6, 5, 3.2, 2.4, -24) + tilted(5, 3, 3.2, 2.4, -24);
const NOTES_STEMS = 'M-3 4.4V-8L8 -10.4V2.4M-3 -8L8 -10.4V-7L-3 -4.6Z';

// ── the cheer routine ────────────────────────────────────────────────────────
/** A ring of round lobes round a heart: the shredded fluff of a pom-pom. */
let POM_FLUFF = circle(0, 0, 8.4);
for (let i = 0; i < 12; i++) {
  const t = (i / 12) * Math.PI * 2;
  POM_FLUFF += circle(r2(7.6 * Math.cos(t)), r2(7.6 * Math.sin(t)), 4.4);
}
let POM_SHREDS = '';
for (let i = 0; i < 12; i++) {
  const t = (i / 12) * Math.PI * 2 + 0.26;
  const u = t + 0.22;
  POM_SHREDS += `M${r2(6.2 * Math.cos(t))} ${r2(6.2 * Math.sin(t))}Q${r2(9.4 * Math.cos(u))} ${r2(9.4 * Math.sin(u))} ${r2(10.6 * Math.cos(t))} ${r2(10.6 * Math.sin(t))}`;
}
function pom(paint: 'fxPink' | 'fxGold' | 'fxCyan'): readonly Shape[] {
  return [
    { d: POM_FLUFF, fill: paint, stroke: 'outline', width: 3.2 },
    { d: POM_FLUFF, fill: paint },
    { d: 'M-9 4Q-2 12 8 7Q12 2 11 -3Q8 6 -1 8Q-6 8 -9 4Z', fill: 'fxBlack', opacity: 0.14 },
    { d: POM_SHREDS, stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
    { d: circle(0, 0, 4.4), fill: 'fxWhite', opacity: 0.18 },
    { d: circle(-4, -4.4, 3.2), fill: 'fxWhite', opacity: 0.55 },
  ];
}
/** A round burst of colour behind it for one quick cut: a soft wash, a ring of light, confetti. Never a hard-edged card. */
const CARD_CONFETTI =
  star(5, 5.4, 2.3, -90, -58, -50) + star(5, 4.4, 1.8, -90, 62, -54) + star(5, 4.8, 2, -90, 66, 8) + star(5, 4, 1.7, -90, -64, 14) +
  circle(-34, -66, 2.2) + circle(40, -32, 2) + circle(-48, -10, 1.8) + circle(22, -70, 1.8) + circle(70, -26, 1.6) + circle(-72, -30, 1.8);
const CARD_STREAKS = 'M-80 -6Q-60 -60 -6 -82M80 -18Q66 30 20 46M-70 30Q-74 10 -66 -8';
function card(soft: 'softPink' | 'softGold' | 'softCyan', paint: 'fxPink' | 'fxGold' | 'fxCyan'): readonly Shape[] {
  return [
    { d: circle(0, -10, 104), fill: soft },
    { d: circle(0, -10, 70), fill: soft, opacity: 0.8 },
    { d: circle(0, -10, 36), fill: 'glowWhite', opacity: 0.35 },
    { d: CARD_STREAKS, stroke: 'fxWhite', width: 3, opacity: 0.35 },
    { d: CARD_CONFETTI, fill: 'fxWhite', stroke: paint, width: 0.8, opacity: 0.9 },
  ];
}

// ── the soft idol dance ──────────────────────────────────────────────────────
// A big black hair ribbon, tied on the right side of its head: two round loops, a knot, two tails.
// Written round its knot; `ribbon` moves it there.
const ribbonPath = (raw: string, dx: number, dy: number): string =>
  raw.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_m, x: string, y: string) => `${r2(Number(x) + dx)} ${r2(Number(y) + dy)}`);
const RIBBON_LOOPS = 'M0 0Q-5 -11 -13 -10Q-18 -6 -15 1Q-10 5 0 0Z' + 'M0 0Q5 -11 13 -10Q18 -6 15 1Q10 5 0 0Z';
const RIBBON_TAILS = 'M-1.4 1.4Q-4 6 -7.4 11L-3.4 10.4L-2 13Q0 7 0.4 2Z' + 'M1.4 1.4Q4 6 6.6 11.4L3 10.6L1.6 13.4Q0.2 7 -0.4 2Z';
const RIBBON_FOLDS = 'M-3 -1.6Q-8 -6 -12 -6.4M-3 0.6Q-8 0 -12 -1.4M3 -1.6Q8 -6 12 -6.4M3 0.6Q8 0 12 -1.4';
const RIBBON_SHINE = 'M-12.6 -8.4Q-9 -9.6 -6 -7M8 -8.6Q11 -9.4 13 -7.6';
function ribbon(dx: number, dy: number): readonly Shape[] {
  return [
    { d: ribbonPath(RIBBON_TAILS, dx, dy), fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: ribbonPath(RIBBON_LOOPS, dx, dy), fill: 'fxBlack', stroke: 'fxGrey', width: 1.3 },
    { d: ribbonPath(RIBBON_FOLDS, dx, dy), stroke: 'fxGrey', width: 0.9, opacity: 0.8 },
    { d: ribbonPath(RIBBON_SHINE, dx, dy), stroke: 'fxWhite', width: 1.3, opacity: 0.7 },
    { d: ribbonPath('M-2.6 -2.4L2.6 -2.4L2.6 2.4L-2.6 2.4Z', dx, dy), fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
  ];
}

// ── the meltdown ─────────────────────────────────────────────────────────────
/** TV-snow dashes over a patch of the face, generated once. */
function snow(seed: number): string {
  let d = '';
  for (let i = 0; i < 34; i++) {
    const x = -22 + 44 * noise(i, seed);
    const y = -16 + 30 * noise(i, seed + 1);
    const w = 2 + 6 * noise(i, seed + 2);
    d += `M${r2(x)} ${r2(y)}h${r2(w)}`;
  }
  return d;
}
const SNOW_A = snow(3);
const SNOW_B = snow(8);
const SNOW_C = snow(13);

const PUDDLE = 'M-36 26Q-38 19 -27 18Q-20 13 -8 14.4Q2 11.4 12 14Q24 13 29 17.6Q40 19 36 26Z';
const PUDDLE_TOP = 'M-30 22Q-26 17.6 -14 17.6Q-2 15 10 17Q22 16.4 28 20Q16 19.4 4 20.6Q-12 19.6 -30 22Z';
const PUDDLE_B = 'M-38 26Q-40 20 -29 19.4Q-18 15 -6 16Q4 13 14 15.6Q26 15 31 18.6Q42 20 38 26Z';
const PUDDLE_DRIPS = 'M-20 19.6Q-21 23 -18.6 24.4M16 18Q17.6 21.6 15 23.4';

const CLAY_A = 'M-22 26Q-28 14 -24 2Q-26 -12 -14 -18Q-6 -26 4 -22Q16 -24 21 -12Q28 -2 24 10Q28 20 20 26Z';
const CLAY_B = 'M-23 26Q-26 12 -22 0Q-22 -14 -12 -20Q-2 -24 6 -20Q18 -22 22 -10Q26 2 23 12Q26 22 21 26Z';
const CLAY_PRINTS_A = 'M-14 -8Q-10 -12 -6 -8M-15 -5Q-10 -10 -5 -5M10 12Q14 9 17 13M9 15Q14 11 18 16M-6 18Q-2 16 2 19';
const CLAY_PRINTS_B = 'M8 -12Q12 -15 15 -11M7 -9Q12 -13 16 -8M-16 10Q-12 7 -9 11M-17 13Q-12 9 -8 14M2 20Q6 18 9 21';

// A cardboard fruit box: the front with its side flaps folded out, and the back wall behind it.
const BOX_FRONT = 'M-25 11H25L24 28H-24Z';
const BOX_FLAPS = 'M-25 11L-21 -1L-33 -5L-38 8Z' + 'M25 11L21 -1L33 -5L38 8Z';
const BOX_TAPE = 'M-3.6 11H3.6V18H-3.6Z';
const BOX_LABEL_FRUIT = tilted(12, 20, 5.4, 3.8, -20);
const BOX_LABEL_LEAF = 'M15 16Q18 12.4 21 13.6Q19 17 15 16Z';
const BOX_BACK = 'M-23 11L-21 -1H21L23 11Z';
const BOX_BACK_FLAP = 'M-21 -1L-19 -11H19L21 -1Z';

// ── the welcome ──────────────────────────────────────────────────────────────
const PETAL = 'M0 -3.6Q4 -2.4 2.8 1.8Q0.6 3.8 0 2.6Q-0.6 3.8 -2.8 1.8Q-4 -2.4 0 -3.6Z';
const ROSE_STEM = 'M0 6Q-1.2 -2 0 -11';
const ROSE_LEAF = 'M-0.4 -1Q6 -6 9 -2.4Q5 1.4 -0.4 -1Z' + 'M0 3Q-6 -0.6 -8 2.6Q-4 5.6 0 3Z';
const ROSE_BLOOM = 'M-7 -15Q-8.4 -23 0 -24.4Q8.4 -23 7 -15Q5 -10.4 0 -10.4Q-5 -10.4 -7 -15Z';
const ROSE_SWIRL = 'M-2.6 -18.6Q0 -22 2.8 -18.4Q1.4 -15.6 -1.4 -16.6M-5.6 -15.6Q-3 -12.4 0 -13.2Q4 -13 5.6 -16.4M-4.4 -21.6Q-6.4 -18 -5 -15.6';
const SPARKLE = 'M0 -5L1.2 -1.2L5 0L1.2 1.2L0 5L-1.2 1.2L-5 0L-1.2 -1.2Z';
const BULB_GLASS = 'M0 -9C5.6 -9 6.8 -2.2 3.4 0.8V3H-3.4V0.8C-6.8 -2.2 -5.6 -9 0 -9Z';
const BULB_SOCKET = 'M-3.4 3H3.4V7.4Q0 9 -3.4 7.4Z';

// ── the taste ────────────────────────────────────────────────────────────────
const WAVE =
  'M-58 30Q-56 0 -34 -22Q-12 -44 16 -46Q40 -46 48 -30Q52 -20 44 -14Q40 -24 30 -26Q18 -27 14 -18Q22 -20 26 -14Q16 -2 18 30Z';
/** The rounded lip of the wave, from the rising face over the curl: the only hard line on it. */
const WAVE_CREST = 'M-50 4Q-40 -18 -22 -32Q-2 -46 18 -46Q38 -46 47 -32Q51 -22 45 -15Q41 -22 33 -24';
const WAVE_BAND = 'M-46 30Q-42 2 -24 -16Q-6 -32 14 -36Q30 -38 40 -30Q24 -32 10 -26Q-14 -14 -24 8Q-30 20 -30 30Z';
const WAVE_FOAM =
  'M-36 -22Q-30 -30 -24 -24Q-18 -36 -10 -30Q-4 -42 6 -36Q12 -48 22 -42Q30 -50 38 -40Q46 -42 48 -32Q40 -36 34 -32Q26 -38 20 -32Q12 -38 6 -30Q-2 -34 -6 -24Q-14 -28 -18 -18Q-26 -24 -30 -14Z';
const WAVE_SPRAY = circle(44, -48, 2.4) + circle(52, -40, 1.8) + circle(36, -54, 1.6) + circle(-40, -30, 1.8) + circle(56, -30, 1.4);
const WING =
  'M0 0Q8 -24 30 -40Q44 -50 58 -50Q54 -44 56 -38Q46 -36 52 -28Q40 -26 46 -18Q34 -16 38 -8Q26 -8 28 0Q16 0 16 6Q6 4 0 0Z';
const WING_FEATHERS = 'M10 -10Q26 -26 50 -40M12 -4Q28 -16 44 -22M14 2Q24 -6 34 -8M6 -14Q16 -32 34 -42';
const BLOOM_PETALS =
  circle(0, -4.4, 3.4) + circle(4.2, -1.4, 3.4) + circle(2.6, 3.6, 3.4) + circle(-2.6, 3.6, 3.4) + circle(-4.2, -1.4, 3.4);
const PLATE = ellipse(0, 0, 16, 4.6);
const OMELETTE = 'M-11 -1Q-11.6 -12 0 -12.4Q11.6 -12 11 -1Q0 2 -11 -1Z';

// ── the splash ───────────────────────────────────────────────────────────────
const BUCKET = 'M-10 -8H10L8 9Q0 11 -8 9Z';
/** A crown of water thrown up off the top of its head as the bucketful lands, over a cap of water. */
const SPLASH_A =
  'M-30 -16Q-42 -32 -36 -48Q-28 -36 -20 -30Q-24 -48 -13 -58Q-10 -42 -4 -33Q-1 -52 6 -60Q9 -42 6 -32Q14 -48 23 -55Q21 -38 16 -29Q28 -40 39 -46Q35 -29 27 -18Q14 -24 0 -24Q-16 -24 -30 -16Z';
const SPLASH_A_LIGHT = 'M-33 -40Q-31 -33 -25 -28M-11 -50Q-9 -40 -6 -35M5 -52Q7 -40 5 -34M20 -47Q18 -38 15 -32M34 -40Q31 -31 26 -24';
const SPLASH_B =
  'M-32 4Q-36 -16 -24 -26Q-10 -18 0 -22Q10 -18 24 -26Q36 -16 32 4Q34 16 30 24Q26 14 22 22Q18 12 12 20Q6 12 0 20Q-6 12 -12 20Q-18 12 -22 22Q-26 14 -30 24Q-34 16 -32 4Z';
const SPLASH_B_LIGHT = 'M-26 -8Q-24 -18 -16 -22M22 -18Q28 -10 28 0M-28 12V18M28 12V18';
// "!?" lettered on the board.
const SIGN_MARK = 'M-7 -31V-22.6M1.4 -27.6Q1.4 -31 5 -31Q8.6 -31 8.6 -27.8Q8.6 -25.4 5 -24.2V-22.2';
const SIGN_DOTS = circle(-7, -19, 1.5) + circle(5, -19, 1.5);
const KETTLE = 'M-10 6Q-12 -6 -6 -9H6Q12 -6 10 6Q0 9 -10 6Z';
const KETTLE_SPOUT = 'M9 -1L18 -9L20 -7L11 4Z';

const sprites = {
  // ── hands ──────────────────────────────────────────────────────────────────
  /** A fist with its index finger up: turn it to point. */
  p24Point: POINT,
  /** A wide soft wash of colour, fading out at its round edge: a backdrop that is never a hard frame. */
  p24HazeCyan: [{ d: circle(0, 0, 100), fill: 'softCyan' }],
  p24HazePink: [{ d: circle(0, 0, 100), fill: 'softPink' }],
  p24HazeGold: [{ d: circle(0, 0, 100), fill: 'softGold' }],
  p24HazeWhite: [{ d: circle(0, 0, 100), fill: 'softWhite' }],
  /** A pool of stage light on the ground, flat and soft-edged. */
  p24FloorGlow: [{ d: ellipse(0, 0, 90, 12), fill: 'softWhite' }, { d: ellipse(0, 0, 48, 6), fill: 'softWhite' }],
  /** A twinkle of light: a soft glow, a white heart, four crisp points. */
  p24Twinkle: [
    { d: circle(0, 0, 9), fill: 'glowWhite' },
    { d: 'M0 -9L1.4 -1.4L9 0L1.4 1.4L0 9L-1.4 1.4L-9 0L-1.4 -1.4Z', fill: 'fxWhite' },
    { d: 'M0 -5.4L0.8 -0.8L5.4 0L0.8 0.8L0 5.4L-0.8 0.8L-5.4 0L-0.8 -0.8Z', fill: 'fxGold', opacity: 0.5 },
  ],
  /** A golden glow, for a pose that shines. */
  p24GlowGold: [{ d: circle(0, 0, 40), fill: 'softGold' }, { d: circle(0, 0, 22), fill: 'glowGold' }],

  // ── the line dance: small copies in step behind it ─────────────────────────
  /** One arm pointing up and out to the right, the other down and out to the left. Flip for the other side. */
  p24MiniPoint: mini('M18 -14L40 -38M-18 12L-40 32', circle(40, -38, 6.4) + circle(-40, 32, 6.4), 'M43 -41L49 -48M-43 35L-49 42'),
  /** Hands on its hips, elbows out. */
  p24MiniHips: mini('M-22 -6L-40 2L-28 12M22 -6L40 2L28 12', circle(-28, 12, 6) + circle(28, 12, 6), 'M0 0'),
  /** Fists rolled round each other in front of its chest. */
  p24MiniRoll: mini('M-22 2Q-12 12 -6 10M22 2Q12 16 6 18', circle(-6, 10, 6.4) + circle(6, 18, 6.4), 'M0 0', MINI_EYES, true),
  /** Both hands thrown up, fingers spread. */
  p24MiniUp: mini('M-18 -16L-32 -44M18 -16L32 -44', circle(-32, -44, 6.4) + circle(32, -44, 6.4), 'M-35 -50L-37 -56M-29 -51L-28 -57M35 -50L37 -56M29 -51L28 -57'),
  /** The finish: one finger straight up at the sky, the other hand on its hip, a wink. */
  p24MiniFinal: mini('M14 -18L20 -50M-22 -6L-40 2L-28 12', circle(20, -50, 6.4) + circle(-28, 12, 6), 'M20.6 -55L21.6 -66', MINI_WINK),

  /** A music note, pink. */
  p24Note: [
    { d: NOTE_STEM, fill: 'fxPink', stroke: 'outline', width: 1.1 },
    { d: NOTE_HEAD, fill: 'fxPink', stroke: 'outline', width: 1.2 },
  ],
  /** Two beamed notes, gold. */
  p24Notes: [
    { d: NOTES_STEMS, stroke: 'outline', width: 2.4 },
    { d: NOTES_STEMS, stroke: 'fxGold', width: 1 },
    { d: NOTES_HEADS, fill: 'fxGold', stroke: 'outline', width: 1.2 },
  ],

  // ── the cheer routine ──────────────────────────────────────────────────────
  /** A pom-pom, pink. It hides the hand that holds it. */
  p24PomPink: pom('fxPink'),
  /** A pom-pom, gold. */
  p24PomGold: pom('fxGold'),
  /** One bright card behind it for one quick cut. */
  p24CardPink: card('softPink', 'fxPink'),
  p24CardGold: card('softGold', 'fxGold'),
  p24CardCyan: card('softCyan', 'fxCyan'),
  /** Whirl lines round it for a spin. */
  p24Whirl: [
    { d: 'M-32 -16Q-40 0 -32 16M32 -16Q40 0 32 16M-26 -24Q-34 -12 -36 -2M26 24Q34 12 36 2', stroke: 'outline', width: 3.6 },
    { d: 'M-32 -16Q-40 0 -32 16M32 -16Q40 0 32 16M-26 -24Q-34 -12 -36 -2M26 24Q34 12 36 2', stroke: 'fxWhite', width: 1.8 },
  ],

  // ── the soft idol dance ────────────────────────────────────────────────────
  /** A big black hair ribbon, worn on the right side of the top of its head. */
  p24Ribbon: ribbon(14, -24),
  /** The same ribbon on its own, for when it slips off: origin at the knot. */
  p24RibbonLoose: ribbon(0, 0),
  /** A soft smear behind a flicking hand: the trail of a fluid move. Origin at the hand. */
  p24Smear: [
    { d: 'M0 -6Q-16 -7 -26 5Q-13 -1 0 6Z', fill: 'softPink' },
    { d: 'M0 -3.6Q-11 -4 -18 2.4Q-9 -0.6 0 3.6Z', fill: 'softWhite' },
    { d: 'M-2 -4.6Q-14 -5.4 -22 3', stroke: 'fxWhite', width: 1, opacity: 0.7 },
  ],
  /** Shimmy lines by both shoulders. */
  p24Shimmy: [
    { d: 'M-36 -18L-31 -22M-39 -11L-33 -13.4M-38 -4L-33 -5M36 -18L31 -22M39 -11L33 -13.4M38 -4L33 -5', stroke: 'outline', width: 3.4 },
    { d: 'M-36 -18L-31 -22M-39 -11L-33 -13.4M-38 -4L-33 -5M36 -18L31 -22M39 -11L33 -13.4M38 -4L33 -5', stroke: 'fxWhite', width: 1.6 },
  ],

  // ── the meltdown ───────────────────────────────────────────────────────────
  /** A spotlight from above: the lamp, a cone of light, a pool on the ground. Drawn behind. */
  p24Spot: [
    { d: 'M-9 -74H9L46 26H-46Z', fill: 'fxWhite', opacity: 0.13 },
    { d: 'M-5 -74H5L30 26H-30Z', fill: 'fxWhite', opacity: 0.12 },
    { d: ellipse(0, 26, 46, 6.4), fill: 'fxWhite', opacity: 0.3 },
    { d: 'M-9 -84H9L7 -74H-7Z', fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, -74, 7, 1.8), fill: 'fxWhite' },
    { d: ellipse(0, -72, 16, 7), fill: 'glowWhite', opacity: 0.9 },
    { d: 'M-7 -82H-2', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** The outline breaking up: slices of the body slid sideways and coloured blocks, two takes to flick between. */
  p24GlitchA: [
    { d: rect(-22, -8, 56, 5) + rect(-36, 12, 48, 4) + rect(-10, -24, 30, 3.4), fill: 'body' },
    { d: rect(-34, -16, 10, 5) + rect(26, 4, 13, 4.4) + rect(-8, 22, 16, 3), fill: 'fxCyan', opacity: 0.85 },
    { d: rect(24, -20, 12, 4) + rect(-31, 4, 9, 5) + rect(4, -30, 10, 3), fill: 'fxPink', opacity: 0.85 },
    { d: rect(-28, -24, 6, 3) + rect(30, 14, 7, 3) + rect(-12, 18, 5, 2.4), fill: 'fxWhite' },
    { d: rect(-38, -2, 5, 6) + rect(33, -10, 4, 5), fill: 'fxBlack', stroke: 'fxWhite', width: 0.6 },
  ],
  p24GlitchB: [
    { d: rect(-34, -14, 52, 4.4) + rect(-16, 8, 52, 5) + rect(-26, 20, 30, 3), fill: 'body' },
    { d: rect(28, -18, 11, 5) + rect(-37, 6, 12, 4) + rect(6, -28, 12, 3), fill: 'fxCyan', opacity: 0.85 },
    { d: rect(-30, -26, 12, 4) + rect(26, 10, 10, 5) + rect(-6, 23, 12, 3), fill: 'fxPink', opacity: 0.85 },
    { d: rect(30, -4, 6, 3) + rect(-34, 16, 7, 3) + rect(12, -24, 5, 2.4), fill: 'fxWhite' },
    { d: rect(36, 2, 5, 6) + rect(-40, -10, 4, 5), fill: 'fxBlack', stroke: 'fxWhite', width: 0.6 },
  ],
  /** TV snow over its face, three takes. */
  p24SnowA: [{ d: SNOW_A, stroke: 'fxWhite', width: 1.6, opacity: 0.9 }, { d: SNOW_B, stroke: 'fxGrey', width: 1.4 }],
  p24SnowB: [{ d: SNOW_B, stroke: 'fxWhite', width: 1.6, opacity: 0.9 }, { d: SNOW_C, stroke: 'fxGrey', width: 1.4 }],
  p24SnowC: [{ d: SNOW_C, stroke: 'fxWhite', width: 1.6, opacity: 0.9 }, { d: SNOW_A, stroke: 'fxGrey', width: 1.4 }],
  /** Its face gone abstract: a patch of its own colour over the eyes, and odd shapes in their place. */
  p24Abstract: [
    { d: ellipse(-0.6, -2.4, 21, 14), fill: 'body' },
    { d: circle(-11, -6, 5.4), stroke: 'eye', width: 2.4 },
    { d: circle(-11, -6, 1.8) + 'M8 2L15 -11L18 3Z', fill: 'eye' },
    { d: 'M-16 7Q-11 3 -6 8Q-1 13 4 8Q8 4 12 9', stroke: 'eye', width: 2 },
    { d: 'M3 -12L7 -8M21 -6L17 -3', stroke: 'eye', width: 1.6 },
  ],
  /** Melted into a puddle of itself, two dazed dot eyes. Two takes to wobble between. */
  p24PuddleA: [
    { d: PUDDLE, fill: 'shade' },
    { d: PUDDLE_TOP, fill: 'body' },
    { d: 'M-22 19.4Q-16 17.4 -10 18', stroke: 'paper', width: 1.4, opacity: 0.5 },
    { d: ellipse(-6, 20.4, 1.6, 2.2) + ellipse(6, 20.4, 1.6, 2.2), fill: 'eye' },
  ],
  p24PuddleB: [
    { d: PUDDLE_B, fill: 'shade' },
    { d: PUDDLE_TOP, fill: 'body' },
    { d: PUDDLE_DRIPS, stroke: 'shade', width: 2 },
    { d: ellipse(-7, 21, 1.6, 1.8) + ellipse(5, 20, 1.6, 2.4), fill: 'eye' },
  ],
  /** A lumpy clay figure of itself, thumbprints and all, mismatched clay-ball eyes. Two takes, as stop motion. */
  p24ClayA: [
    { d: CLAY_A, fill: 'shade', stroke: 'outline', width: 1.2 },
    { d: 'M-18 20Q-22 8 -18 -2Q-18 -14 -8 -16Q2 -20 12 -14Q18 -6 16 6Q18 16 12 20Z', fill: 'body' },
    { d: CLAY_PRINTS_A, stroke: 'shade', width: 1.4, opacity: 0.8 },
    { d: circle(-9, -2, 5.4) + circle(9, -3, 4.6), fill: 'paper', stroke: 'outline', width: 1 },
    { d: circle(-8, -1, 2.4) + circle(10, -2.4, 2), fill: 'eye' },
  ],
  p24ClayB: [
    { d: CLAY_B, fill: 'shade', stroke: 'outline', width: 1.2 },
    { d: 'M-18 20Q-20 8 -17 -2Q-16 -15 -6 -16Q4 -19 12 -12Q18 -2 17 8Q18 17 13 20Z', fill: 'body' },
    { d: CLAY_PRINTS_B, stroke: 'shade', width: 1.4, opacity: 0.8 },
    { d: circle(-8, -3, 4.8) + circle(10, -2, 5.2), fill: 'paper', stroke: 'outline', width: 1 },
    { d: circle(-9, -2, 2) + circle(9, -1, 2.4), fill: 'eye' },
  ],
  /** The front of a cardboard fruit box, side flaps folded out: draw it in front. */
  p24BoxFront: [
    { d: BOX_FLAPS, fill: 'woodLight', stroke: 'outline', width: O },
    { d: BOX_FRONT, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-24 22H24L24 28H-24Z', fill: 'fxBrown', opacity: 0.22 },
    { d: BOX_TAPE, fill: 'fxBrown', opacity: 0.35 },
    { d: BOX_LABEL_FRUIT, fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: BOX_LABEL_LEAF, fill: 'fxGreen', stroke: 'outline', width: 0.8 },
    { d: 'M-20 15H-10M-20 18.4H-13', stroke: 'fxBrown', width: 1.3, opacity: 0.6 },
  ],
  /** The inside back wall and back flap of the same box: draw it behind. */
  p24BoxBack: [
    { d: BOX_BACK_FLAP, fill: 'woodLight', stroke: 'outline', width: O },
    { d: BOX_BACK, fill: 'wood', stroke: 'outline', width: O },
    { d: BOX_BACK, fill: 'fxBlack', opacity: 0.25 },
  ],

  // ── the welcome ────────────────────────────────────────────────────────────
  /** A red rose on a long stem. Origin where the hand holds it. */
  p24Rose: [
    { d: ROSE_STEM, stroke: 'outline', width: 3.6 },
    { d: ROSE_STEM, stroke: 'fxGreen', width: 1.8 },
    { d: ROSE_LEAF, fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: ROSE_BLOOM, fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: ROSE_SWIRL, stroke: 'fxPink', width: 1.2 },
    { d: 'M-3 -11L-5 -8M3 -11L5 -8M0 -10.6V-8', stroke: 'fxGreen', width: 1.4 },
  ],
  /** A rose petal, red, curled: a darker base, a lit edge. */
  p24PetalRed: [
    { d: PETAL, fill: 'fxRed', stroke: 'outline', width: 0.5 },
    { d: 'M-1.6 1.4Q0 -1 1.6 1.4Q0 2.2 -1.6 1.4Z', fill: 'fxBlack', opacity: 0.25 },
    { d: 'M-2 -2.2Q0 -3.2 2 -2.2', stroke: 'fxPink', width: 0.9 },
  ],
  /** A rose petal, pink. */
  p24PetalPink: [
    { d: PETAL, fill: 'fxPink', stroke: 'outline', width: 0.5 },
    { d: 'M-1.6 1.4Q0 -1 1.6 1.4Q0 2.2 -1.6 1.4Z', fill: 'fxRed', opacity: 0.35 },
    { d: 'M-2 -2.2Q0 -3.2 2 -2.2', stroke: 'fxWhite', width: 0.9, opacity: 0.8 },
  ],
  /** One leaf of a tall, grand double door, hinged at its origin (the outer edge), opening to the right; flip it for the other leaf. */
  p24Door: [
    { d: 'M0 26V-46Q2 -64 30 -67V26Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M5 -42Q8 -56 25 -59V-20H5Z' + 'M5 -13H25V19H5Z', fill: 'woodLight', stroke: 'outline', width: 1.1, opacity: 0.85 },
    { d: 'M7 -40Q10 -52 23 -55V-22H7Z' + 'M7 -11H23V17H7Z', fill: 'fxBrown', opacity: 0.18 },
    { d: 'M2.4 24V-46Q4.4 -61.6 28 -64.6', stroke: 'fxGold', width: 1.6 },
    { d: 'M30 -66V26', stroke: 'fxGold', width: 1.4, opacity: 0.8 },
    { d: circle(25, -3, 2.4), fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: 'M9 -36Q11 -46 20 -50', stroke: 'fxWhite', width: 1.2, opacity: 0.35 },
  ],
  /** The light behind closed doors, leaking through the gap: a thin upright glow. */
  p24Gap: [{ d: ellipse(0, 0, 10, 46), fill: 'glowWhite' }, { d: 'M-0.8 -44L0.8 -44L0.8 44L-0.8 44Z', fill: 'fxWhite', opacity: 0.8 }],
  /** A soap-bubble sparkle, the kind that floats round a dreamy prince: a ring, a glint. */
  p24Bubble: [
    { d: circle(0, 0, 5), fill: 'softPink', stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
    { d: 'M-3 -1.4Q-2.4 -3.2 -0.6 -3.6', stroke: 'fxWhite', width: 1.2 },
  ],
  /** A twinkling sparkle, white with a pink edge. */
  p24Sparkle: [{ d: SPARKLE, fill: 'fxWhite', stroke: 'fxPink', width: 0.8 }],
  /** A bare bulb hanging on its cord, off. Origin at the glass. */
  p24BulbOff: [
    { d: 'M0 -9V-40', stroke: 'outline', width: 1.3 },
    { d: BULB_GLASS, fill: 'fxGrey', stroke: 'outline', width: 1.3, opacity: 0.9 },
    { d: BULB_SOCKET, fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-2.6 -6Q-3.6 -3 -2 -1', stroke: 'fxWhite', width: 1.1, opacity: 0.6 },
  ],
  /** The same bulb, switched on. */
  p24BulbOn: [
    { d: circle(0, -3, 26), fill: 'glowGold' },
    { d: rays(10, 11, 17), stroke: 'fxGold', width: 1.8 },
    { d: 'M0 -9V-40', stroke: 'outline', width: 1.3 },
    { d: BULB_GLASS, fill: 'fxGold', stroke: 'outline', width: 1.3 },
    { d: 'M-2 0L-1 -4L0 -1L1 -4L2 0', stroke: 'fxWhite', width: 1 },
    { d: BULB_SOCKET, fill: 'metal', stroke: 'outline', width: 1.2 },
  ],

  // ── the taste ──────────────────────────────────────────────────────────────
  /** A plate with a glossy omelette on it, a zigzag of sauce. Origin at the middle of the plate. */
  p24Plate: [
    { d: PLATE, fill: 'paper', stroke: 'outline', width: O },
    { d: ellipse(0, -0.6, 11.6, 3), stroke: 'fxGrey', width: 0.9, opacity: 0.8 },
    { d: OMELETTE, fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: 'M-6.4 -7.4L-3.2 -9.6L0 -7.4L3.2 -9.6L6.4 -7.4', stroke: 'fxRed', width: 1.8 },
    { d: 'M-7 -4Q-7.4 -8.4 -3.4 -10', stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
    { d: 'M5 -11.6Q7 -14.6 9.6 -13.4Q8 -11 5 -11.6Z', fill: 'fxGreen', stroke: 'outline', width: 0.8 },
  ],
  /** A spoon with a golden bite on it. Origin at the end of the handle; the bowl is up (-y). */
  p24Spoon: [
    { d: 'M0 0V-12', stroke: 'outline', width: 3.4 },
    { d: 'M0 0V-12', stroke: 'metal', width: 1.8 },
    { d: ellipse(0, -15.4, 3.8, 4.6), fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, -16.4, 3, 2.8), fill: 'fxGold', stroke: 'outline', width: 0.9 },
  ],
  /** The same spoon, licked clean. */
  p24SpoonEmpty: [
    { d: 'M0 0V-12', stroke: 'outline', width: 3.4 },
    { d: 'M0 0V-12', stroke: 'metal', width: 1.8 },
    { d: ellipse(0, -15.4, 3.8, 4.6), fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-1.4 -17.6Q-1.8 -15 -0.6 -13', stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** Golden rays bursting out from behind it. */
  p24Rays: [
    { d: sunburst(16, 16, 80), fill: 'softGold' },
    { d: sunburst(16, 10, 50), fill: 'softWhite', opacity: 0.7 },
    { d: circle(0, 0, 30), fill: 'glowWhite', opacity: 0.6 },
  ],
  /** A great wave curling over to the right, foam on its crest. Origin at the middle of its base, lifted 30. */
  p24Wave: [
    { d: ellipse(-4, -2, 66, 50), fill: 'softCyan', opacity: 0.45 },
    { d: WAVE, fill: 'softBlue' },
    { d: WAVE, fill: 'softBlue' },
    { d: WAVE_BAND, fill: 'softCyan' },
    { d: WAVE_CREST, stroke: 'fxBlue', width: 3, opacity: 0.9 },
    { d: WAVE_CREST, stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
    { d: 'M-40 14Q-36 -2 -24 -14M-28 24Q-24 10 -14 0', stroke: 'fxWhite', width: 1.6, opacity: 0.45 },
    { d: WAVE_FOAM, fill: 'fxWhite', stroke: 'fxBlue', width: 1 },
    { d: WAVE_SPRAY, fill: 'fxWhite', stroke: 'fxBlue', width: 0.7 },
  ],
  /** A wing of light reaching up and out to the right from its origin. Flip it for the left. */
  p24Wing: [
    { d: circle(30, -24, 34), fill: 'softGold' },
    { d: WING, stroke: 'fxGold', width: 6, opacity: 0.3 },
    { d: WING, fill: 'fxWhite', stroke: 'fxGold', width: 1.6, opacity: 0.92 },
    { d: WING_FEATHERS, stroke: 'fxGold', width: 1.3, opacity: 0.8 },
  ],
  /** A small flower, pink with a golden heart. */
  p24BloomPink: [
    { d: BLOOM_PETALS, fill: 'fxPink', stroke: 'outline', width: 0.8 },
    { d: circle(0, 0, 2.4), fill: 'fxGold', stroke: 'outline', width: 0.7 },
  ],
  /** A small flower, white with a pink heart. */
  p24BloomWhite: [
    { d: BLOOM_PETALS, fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: circle(0, 0, 2.4), fill: 'fxPink', stroke: 'outline', width: 0.7 },
  ],

  // ── the splash ─────────────────────────────────────────────────────────────
  /** A wooden bucket of water, bound in metal. Origin at its middle. */
  p24Bucket: [
    { d: 'M-10 -8Q0 -24 10 -8', stroke: 'metal', width: 1.6 },
    { d: BUCKET, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-6 -8L-5.2 9.6M0 -8V10M6 -8L5.2 9.6', stroke: 'wood', width: 1, opacity: 0.7 },
    { d: 'M-9.6 -3H9.6M-8.6 5H8.6', stroke: 'metalShade', width: 2 },
    { d: ellipse(0, -8, 10, 2.6), fill: 'fxBlue', stroke: 'outline', width: 1.2 },
  ],
  /** A sheet of cold water landing on its head. */
  p24SplashA: [
    { d: ellipse(0, -30, 44, 30), fill: 'softCyan' },
    { d: SPLASH_A, fill: 'fxCyan', opacity: 0.6 },
    { d: SPLASH_A, stroke: 'fxBlue', width: 1.8 },
    { d: ellipse(0, -21, 27, 7), fill: 'fxCyan', stroke: 'fxBlue', width: 1.4, opacity: 0.7 },
    { d: SPLASH_A_LIGHT, stroke: 'fxWhite', width: 1.8, opacity: 0.9 },
    { d: circle(-44, -56, 2.6) + circle(-24, -66, 2) + circle(14, -70, 2.4) + circle(42, -58, 2.2) + circle(52, -40, 1.8), fill: 'fxCyan', stroke: 'fxBlue', width: 1 },
  ],
  /** The same, a moment later, running down its sides. */
  p24SplashB: [
    { d: SPLASH_B, fill: 'fxCyan', opacity: 0.38 },
    { d: SPLASH_B, stroke: 'fxBlue', width: 1.6, opacity: 0.85 },
    { d: SPLASH_B_LIGHT, stroke: 'fxWhite', width: 1.6, opacity: 0.85 },
  ],
  /** Round black panda ears, worn on its head. */
  p24PandaEars: [
    { d: circle(-17, -21, 7.6) + circle(17, -21, 7.6), fill: 'fxBlack', stroke: 'fxGrey', width: 1.4 },
    { d: circle(-17.6, -22, 3.4) + circle(17.6, -22, 3.4), fill: 'fxGrey', opacity: 0.55 },
  ],
  /** A firm dark ring round the panda's white body: its outline, drawn bolder than the body's own. */
  p24PandaRim: [{ d: circle(0, 0, 25.6), stroke: 'outline', width: 2.6 }],
  /** A small black panda nose and mouth. */
  p24PandaNose: [
    { d: 'M-3 0Q0 -1.6 3 0Q2 2.6 0 2.8Q-2 2.6 -3 0Z', fill: 'fxBlack' },
    { d: 'M0 2.6V4.4M-2.6 5.6Q-1.2 6.4 0 4.4Q1.2 6.4 2.6 5.6', stroke: 'fxBlack', width: 1 },
  ],
  /** A black panda paw, for its hands while it is one. */
  p24PandaPaw: [{ d: circle(0, 0, 4.6), fill: 'fxBlack', stroke: 'fxGrey', width: 1.3 }],
  /** A bright catchlight for an eye. */
  p24Shine: [{ d: circle(0, 0, 1.7), fill: 'fxWhite' }],
  /** A wooden placard on a stick with a startled mark on it. Origin at the bottom of the stick. */
  p24Sign: [
    { d: 'M-1.8 0V-14', stroke: 'outline', width: 4.6 },
    { d: 'M-1.8 0V-14', stroke: 'wood', width: 2.6 },
    { d: 'M-15 -35H15V-13H-15Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-12 -29H-3M4 -18H12M-11 -17H-5', stroke: 'wood', width: 1, opacity: 0.6 },
    { d: SIGN_MARK, stroke: 'outline', width: 2.6 },
    { d: SIGN_DOTS, fill: 'outline' },
  ],
  /** A kettle, tipped to pour from the spout on its right. Origin at its middle. */
  p24Kettle: [
    { d: 'M-6 -9Q0 -19 6 -9', stroke: 'outline', width: 2 },
    { d: KETTLE_SPOUT, fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: KETTLE, fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-5 -9Q0 -12 5 -9Z', fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: 'M-6 -4Q-7 0 -5 3', stroke: 'fxWhite', width: 1.3, opacity: 0.7 },
  ],
  /** A thin stream of hot water, falling straight down from its origin. */
  p24Pour: [
    { d: 'M-1.6 0Q0.6 14 -1.2 30H2Q3.4 14 1.6 0Z', fill: 'fxCyan', stroke: 'fxWhite', width: 0.8, opacity: 0.9 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
