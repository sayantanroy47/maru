/**
 * Sprite pack for superpower pack 08: a cursed wind in a sealed palm, a
 * sacred longbow, a great bone boomerang, a charge wrapped in woodblock fire,
 * and a little wooden box with someone small inside.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most MAX_SPRITE_SHAPES shapes
 * each. Names must not repeat a name in another pack or in the core set; new
 * drawings carry the pack's prefix, `p08…`.
 *
 * Long things that are stretched into place (a bow string, a streak of light,
 * a wind line, a scorched groove) are drawn one unit shape (50) long along +x,
 * so the superpower can turn them with `rot` and stretch them with `sx`.
 */
import type { Shape } from '../shapes';
import { circle, ellipse, O, r2, spritePack, star, tilted } from '../shape-kit';

/** Every point of an absolute path (M, L, Q, C, Z only) moved by `fn`. Built once, at load. */
function morph(d: string, fn: (x: number, y: number) => readonly [number, number]): string {
  return d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (_, a: string, b: string) => {
    const [x, y] = fn(Number(a), Number(b));
    return `${r2(x)} ${r2(y)}`;
  });
}
const shrink = (d: string, k: number, cx: number, cy: number): string => morph(d, (x, y) => [cx + (x - cx) * k, cy + (y - cy) * k]);

/** A polyline through points made by `at(t)` for t in 0..1. */
function polyline(n: number, at: (t: number) => readonly [number, number]): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i / n);
    d += `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`;
  }
  return d;
}

/**
 * A licking tongue of fire standing on the origin, `h` tall and about `w`
 * wide, leaning a little to the right as it curls: outlined like a print.
 */
const TONGUE =
  'M-1 0C-1.5 -0.25 -0.8 -0.45 -0.75 -0.62C-0.55 -0.46 -0.25 -0.44 -0.22 -0.58C-0.12 -0.76 0.28 -0.86 0.08 -1' +
  'C0.72 -0.82 1.08 -0.56 0.8 -0.34C1.08 -0.4 1.22 -0.5 1.28 -0.64C1.62 -0.36 1.42 -0.1 1 0Z';
const tongue = (w: number, h: number, dx = 0, dy = 0): string => morph(TONGUE, (x, y) => [dx + (x * w) / 2, dy + y * h]);

// ── the cursed wind in the palm ──────────────────────────────────────────────
// A ringed monk's staff standing on its foot (the origin), its head at the top.
const STAFF_LOOP = 'M0 -50C-9.6 -52 -10.4 -62 -5.4 -67.4Q0 -72.4 5.4 -67.4C10.4 -62 9.6 -52 0 -50Z';
const STAFF_RINGS = circle(-8.8, -55.4, 3.1) + circle(8.8, -55.4, 3.1) + circle(-7.6, -61.2, 2.7) + circle(7.6, -61.2, 2.7);
// A fist wrapped in dark cloth, the origin at its middle.
const FIST = 'M-5.6 -1C-5.6 -5 -3 -6 0 -6C3.4 -6 5.8 -4.6 5.8 -0.6C5.8 3.6 3.4 5.6 0 5.6C-3.4 5.6 -5.6 3.4 -5.6 -1Z';
const FIST_FOLDS = 'M-3.4 -3.4Q0 -1.6 3.6 -3.6M-4 1.4Q0 3 4.2 1M-5 -1.4H-2.6';
// Prayer beads wound twice round it.
let fistBeads = '';
let fistShine = '';
for (let i = 0; i < 7; i++) {
  const x = -5.4 + i * 1.8;
  const y1 = -2.2 + i * 0.55;
  const y2 = 1.8 + i * 0.6;
  fistBeads += circle(r2(x), r2(y1), 1.15) + circle(r2(x + 0.4), r2(y2), 1.15);
  fistShine += circle(r2(x - 0.35), r2(y1 - 0.4), 0.38) + circle(r2(x + 0.05), r2(y2 - 0.4), 0.38);
}
// The open palm, fingers up and spread, seen palm-on; the origin at the middle of the palm.
const FINGER_X = [-5, -1.6, 1.8, 5.2];
const FINGER_TIP = [-11.6, -14, -13.6, -11];
const FINGER_LEAN = [-1.6, -0.5, 0.5, 1.6];
const FINGERS =
  FINGER_X.map((x, i) => {
    const tip = FINGER_TIP[i] as number;
    const lean = FINGER_LEAN[i] as number;
    return `M${r2(x - 1.45)} -3L${r2(x - 1.45 + lean)} ${tip}Q${r2(x - 1.45 + lean)} ${r2(tip - 1.6)} ${r2(x + lean)} ${r2(tip - 1.6)}Q${r2(x + 1.45 + lean)} ${r2(tip - 1.6)} ${r2(x + 1.45 + lean)} ${tip}L${r2(x + 1.45)} -3Z`;
  }).join('') + 'M5 1L11 -4.4Q12.6 -5.4 13 -3.6L6.4 4Z';
const PALM = 'M-6.6 -3.4Q-6.8 -5.4 0 -5.4Q6.8 -5.4 6.8 -3Q7.4 4 5.2 6.4H-5.2Q-7.4 4 -6.6 -3.4Z';
const CUFF = 'M-5.6 5.6H5.6L6.4 13H-6.4Z';
// Arms of black wind spiralling into the void.
let voidArms = '';
for (let a = 0; a < 5; a++) {
  const from = (a / 5) * Math.PI * 2;
  voidArms += polyline(12, (t) => {
    const r = 30 - 21 * t;
    const th = from + t * 2.6;
    return [r * Math.cos(th), r * Math.sin(th)];
  });
}
// A loop of beads hanging from the hand that holds them (the origin).
let loopBeads = '';
let loopShine = '';
for (let i = 1; i < 14; i++) {
  const th = -Math.PI / 2 + (i / 14) * Math.PI * 2;
  const x = 4.4 * Math.cos(th);
  const y = 9 + 9 * Math.sin(th);
  loopBeads += circle(r2(x), r2(y), 1.3);
  loopShine += circle(r2(x - 0.4), r2(y - 0.45), 0.42);
}
// A wasp flying to the right: wings up, wings down.
const WASP_BODY = ellipse(-6, 1, 6, 3.6);
const WASP_HEAD = circle(1, 0, 2.9) + circle(5.2, -0.4, 2.7);
const WASP_STRIPES = 'M-9 -2.2V4.2M-5.6 -2.6V4.6M-2.4 -2.2V4.2';
// A little tree standing on its foot (the origin): it bends from the foot.
const TREE_TRUNK = 'M-4.4 0C-3 -8 -2.6 -20 -2.2 -34L2.2 -34C2.6 -20 3 -8 4.4 0Z';
const TREE_BOUGHS = 'M-1.6 -26L-9 -34M1.4 -22L8.6 -31M0 -33L-3 -42M0.6 -34L4.6 -43';
const CANOPY =
  'M-20 -36C-27 -38 -27 -48 -19 -50C-20 -59 -9 -63 -3 -58C1 -66 14 -64 15 -56C23 -56 25 -45 19 -41C21 -34 12 -30 6 -33C1 -28 -9 -29 -11 -33C-15 -30 -21 -32 -20 -36Z';
const CANOPY_SHADE =
  'M-21 -38C-17 -35 -12 -36 -10 -38C-7 -34 2 -34 6 -37C11 -34 17 -36 19 -41C21 -34 12 -30 6 -33C1 -28 -9 -29 -11 -33C-15 -30 -21 -32 -21 -38Z';
// A tuft of grass standing on the origin.
const GRASS = 'M-5 0Q-6 -6 -8.6 -10Q-3.6 -6.4 -1.6 0ZM-1.6 0Q-1.4 -8 0.4 -13.4Q2.4 -7.4 2 0ZM1.8 0Q4.6 -5.4 8.4 -8.6Q6 -3.4 5.4 0Z';

// ── the sacred bow ───────────────────────────────────────────────────────────
// A longbow standing on its grip (the origin), the grip well below its middle,
// its belly toward the target on the right. At rest, and fully drawn.
const BOW_REST = 'M-2.6 -60C6.4 -46 8.4 -19 2 0C4.6 8 3.4 18 -1.6 23';
const BOW_DRAWN = 'M-11 -55C6 -46 10.6 -19 2 0C6.6 8 3 18 -7 21';
/** Where the string is tied, at rest and drawn: the superpower uses these. */
export const BOW_TIPS = {
  rest: { top: { x: -2.6, y: -60 }, bottom: { x: -1.6, y: 23 } },
  drawn: { top: { x: -11, y: -55 }, bottom: { x: -7, y: 21 } },
};
const BOW_GRIP = 'M-0.6 -4.6H4.6V5.2H-0.6Z';
// The arrow, its nock on the origin, its head at +47.
const FLETCH = 'M1.6 0L4.4 -3.8H12.4L10.4 0ZM1.6 0L4.4 3.8H12.4L10.4 0Z';
// A coil of light round the arrow's flight, 50 long.
const helix = (phase: number): string => polyline(30, (t) => [50 * t, 6.4 * Math.sin(t * Math.PI * 9 + phase) * Math.min(1, t * 5)]);
// A cloud of dark miasma: two drawings to flick between.
const MIASMA_A =
  'M-21 6C-29 4 -27 -9 -18 -8.6C-20 -19 -6 -23 -2 -14.6C2 -23 16 -21 15.4 -11.6C24.6 -12.6 26.4 2 19.4 5.4C22.4 12.6 12 16.6 6 12.4C2 18.6 -10 17.6 -12 11.4C-18 14.4 -25 10.4 -21 6Z';
const MIASMA_B =
  'M-22 3C-28 -3 -22 -12 -15 -10C-14 -20 -1 -21 1 -13C6 -21 19 -17 17 -8C26 -7 25 6 18 7C19 15 8 17 3 12C-2 18 -13 16 -13 10C-20 12 -26 8 -22 3Z';
const MIASMA_CURLS = 'M-13 5Q-13 -2 -7.6 -2Q-3.4 -2 -4.4 2.4M7 -9.6Q12.6 -10.6 12.6 -5.4Q12.6 -1.4 8.6 -2.4M-2 11.6Q3 6.6 8.6 10.6';
// Two slanted, glaring eyes in the cloud.
const GLARE = 'M-9.6 -4.6L-2.4 -1.4L-3.6 1.2L-9.4 -1.6ZM9.6 -4.6L2.4 -1.4L3.6 1.2L9.4 -1.6Z';

// ── the bone boomerang ───────────────────────────────────────────────────────
// Broad and bent like a great bone, knuckled at both ends, the grip at its elbow (the origin).
const BOOMERANG =
  'M-44 -1Q-22 -17 0 -17Q22 -17 44 -1C50 -5 57 1 53 7C56 12 50 18 45 14Q22 -1 0 -1Q-22 -1 -45 14C-50 18 -56 12 -53 7C-57 1 -50 -5 -44 -1Z';
const BOOMERANG_SHADE = 'M-45 14Q-22 -1 0 -1Q22 -1 45 14C48 15 51 14 52 11Q22 -6 0 -6Q-22 -6 -52 11C-51 14 -48 15 -45 14Z';
const BOOMERANG_SHINE = 'M-38 -3Q-20 -13 -9 -14M9 -14Q20 -13 38 -3';
const BOOMERANG_GRAIN = 'M-47 4Q-49 8 -46 11M47 4Q49 8 46 11M-30 -6Q-28 -3 -30 0M30 -6Q28 -3 30 0M-18 -9Q-16 -6 -18 -4M18 -9Q16 -6 18 -4';
const STRAP = 'M-6.4 -17.6H6.4V-0.4H-6.4Z';
const STRAP_WRAP = 'M-6.4 -14L6.4 -16.4M-6.4 -9.6L6.4 -12M-6.4 -5.2L6.4 -7.6M-6.4 -1L6.4 -3.4';

// ── the two-tailed cat ───────────────────────────────────────────────────────
// Sitting on the origin, facing right.
const CAT_TAILS = 'M-5 -2Q-13 -3 -13 -11Q-13 -16 -9.4 -15.6M-5 -1Q-16 0.6 -17.6 -7Q-18 -12.6 -14.4 -12.4';
const CAT_BODY =
  'M-6.4 0Q-8.4 -8 -3 -10.2Q3 -11.4 5.4 -6.4Q7.2 -2.4 6.4 0Z' + circle(4.4, -12.4, 5.2) + 'M0.2 -15.6L-0.4 -21.6L4 -17.2ZM6.2 -17L9 -21.6L9.4 -15Z';
const CAT_MARKS = 'M-0.4 -21.6L-0.1 -19L1.8 -20ZM9 -21.6L7.8 -19.6L9.3 -19.2Z' + 'M6.6 -16L7.4 -15L6.6 -14L5.8 -15Z';
const CAT_DUCK_BODY =
  'M-8 0Q-9 -5 -3 -6.4Q3 -7 6 -4Q8 -2 7.4 0Z' + ellipse(5, -6, 5.6, 4.2) + 'M-0.4 -7.6L-6 -10L-1.6 -5ZM4 -9.6L0.4 -13L5.8 -9.8Z';

// ── the fire charge ──────────────────────────────────────────────────────────
// A white cloak behind the body, its hem licked with red and gold flame.
const CLOAK = 'M-21 -15Q-34 2 -40 28H40Q34 2 21 -15Z';
let hemFire = 'M-40 28';
let hemMid = '';
let hemCore = '';
for (let i = 0; i < 8; i++) {
  const x = -40 + i * 10;
  const tall = i % 2 === 0 ? 17 : 12;
  hemFire += `C${x + 1} ${28 - tall * 0.4} ${x + 3} ${28 - tall * 0.7} ${x + 1} ${28 - tall}C${x + 7} ${28 - tall * 0.7} ${x + 9} ${28 - tall * 0.3} ${x + 10} 28`;
  hemMid += tongue(5, tall * 0.62, x + 5, 28);
  hemCore += tongue(2.4, tall * 0.3, x + 5, 28);
}
hemFire += 'Z';
// A mane of golden hair flaring up like fire behind the head, red at every tip.
// Each lock rises from the head at an angle (degrees from straight up), swells, and curls outward to a point.
const LOCKS: readonly (readonly [number, number, number])[] = [
  [-84, 40, -16], [-62, 50, -18], [-38, 56, -16], [-14, 58, -10], [10, 59, 8], [34, 56, 15], [58, 50, 18], [82, 41, 16],
];
let mane = '';
for (const [a, reach, curl] of LOCKS) {
  const at = (deg: number, r: number): string => `${r2(r * Math.sin((deg * Math.PI) / 180))} ${r2(-r * Math.cos((deg * Math.PI) / 180))}`;
  mane += `M${at(a - 13, 16)}Q${at(a - 15 + curl * 0.1, reach * 0.62)} ${at(a + curl, reach)}Q${at(a + 16 + curl * 0.5, reach * 0.66)} ${at(a + 13, 16)}Z`;
}
const MANE_STREAKS = 'M-20 -14Q-30 -24 -36 -30M-9 -20Q-14 -34 -16 -44M2 -22Q4 -36 6 -46M14 -18Q22 -30 26 -38M24 -10Q34 -18 40 -22';
// The fire dragon that wraps the charge, drawn like an old print: bands of red,
// orange and gold inside a hard outline. Its head faces +x, the origin at its neck.
const DRAGON_HEAD = 'M-4 -10C2 -22 18 -25 26 -17C32 -15 40 -15 46 -11C53 -9 53 0 46 0L30 0C24 2 16 4 10 6C4 8 -4 6 -8 0Z';
const DRAGON_JAW = 'M10 6C18 10 30 16 42 16C47 16 47 21 41 22C30 24 14 20 4 12Z';
const DRAGON_MOUTH = 'M10 5L47 0L44 15C32 15 20 11 10 5Z';
const DRAGON_TEETH = 'M33 0L35 5L37 0ZM41 0L42.6 4.4L44.2 0ZM29 13.4L31 8.6L33 14.2ZM37 15.2L39 10.6L40.6 15.6Z';
const DRAGON_HORNS = 'M8 -18C0 -30 -12 -36 -26 -35C-15 -30 -7 -24 1 -13ZM17 -21C11 -35 1 -43 -12 -46C-3 -39 4 -31 10 -18Z';
const DRAGON_MANE =
  'M-4 -9C-14 -18 -26 -17 -38 -26C-30 -16 -32 -10 -44 -6C-33 -3 -29 2 -38 12C-25 9 -16 9 -8 3Z';
const DRAGON_MANE_IN = 'M-8 -6C-16 -10 -22 -10 -30 -16M-10 -1C-20 -2 -26 -2 -34 -5M-9 3C-18 5 -24 7 -30 9';
const DRAGON_WHISKER = 'M47 -5C58 -3 61 10 52 18C47 23 48 29 55 31M20 7C14 16 4 20 -6 18';
// One link of its body, lying along +x toward the head: a lens of fire with flames licking back off its spine.
const SEG = 'M-13 0C-10 -10 8 -11 14 0C8 10 -10 9 -13 0Z';
const SEG_SPINE = 'M6 -7C2 -17 -6 -23 -20 -26C-12 -20 -10 -15 -12 -10C-8 -12 -4 -10 -3 -5Z';

// ── the little box ───────────────────────────────────────────────────────────
// A wooden box standing on its foot (the origin), a doorway in its front.
const BOX = 'M-15 0V-38H15V0Z';
const BOX_LID = 'M-17.4 -38H17.4V-43H-17.4Z';
const DOOR_GAP = 'M-10 -6V-30H10V-6Z';
const BOX_PLANKS = 'M-15 -32H-10M10 -32H15M-15 -19H-10M10 -19H15M-15 -6H15';
// A paw of a hand reaching down from above to pat, palm down, fingers to the left.
const PAT =
  'M14 -7Q4 -9 -4 -6.6L-10.6 -5.6Q-13.4 -5 -13 -3Q-12.6 -1.6 -10 -1.8L-7 -2.2L-11.4 -0.8Q-14 0 -13.4 2Q-12.6 3.4 -10.4 2.8L-6.4 1.8L-9.6 3.6Q-11.6 5 -10.6 6.4Q-9.4 7.6 -7.6 6.4L-2 4Q4 5 14 4Z';

const sprites = {
  // ── the cursed wind ──
  /** A ringed monk's staff standing on its foot, gold rings on its head. */
  monkStaff: [
    { d: 'M0 0V-50', stroke: 'outline', width: 4.2 },
    { d: 'M0 -0.6V-50', stroke: 'wood', width: 2.4 },
    { d: 'M-0.6 -2V-48', stroke: 'woodLight', width: 0.7, opacity: 0.6 },
    { d: STAFF_LOOP, stroke: 'outline', width: 4 },
    { d: STAFF_LOOP, stroke: 'fxGold', width: 2 },
    { d: STAFF_RINGS, stroke: 'outline', width: 3.2 },
    { d: STAFF_RINGS, stroke: 'fxGold', width: 1.5 },
    { d: 'M-4 -66Q0 -70 4 -66', stroke: 'fxWhite', width: 0.8, opacity: 0.8 },
    { d: circle(0, -72.6, 2) + 'M-2.4 -50H2.4', fill: 'fxGold', stroke: 'outline', width: 1 },
  ],
  /** The cursed hand: a fist wrapped in dark cloth and sealed with prayer beads. */
  wrapHandSealed: [
    { d: FIST, fill: 'fxBlue', stroke: 'outline', width: 1.4 },
    { d: FIST, fill: 'fxBlack', opacity: 0.5 },
    { d: FIST, stroke: 'fxBlue', width: 0.6, opacity: 0.9 },
    { d: FIST_FOLDS, stroke: 'fxWhite', width: 0.7, opacity: 0.4 },
    { d: fistBeads, fill: 'fxPurple', stroke: 'outline', width: 0.6 },
    { d: fistShine, fill: 'fxWhite', opacity: 0.8 },
    { d: 'M5.4 4.2L7.4 8.6L5.2 9L4.2 4.8Z', fill: 'fxPurple', stroke: 'outline', width: 0.6 },
  ],
  /** The same fist with the beads off: only the cloth. */
  wrapHandBare: [
    { d: FIST, fill: 'fxBlue', stroke: 'outline', width: 1.4 },
    { d: FIST, fill: 'fxBlack', opacity: 0.5 },
    { d: FIST, stroke: 'fxBlue', width: 0.6, opacity: 0.9 },
    { d: FIST_FOLDS, stroke: 'fxWhite', width: 0.7, opacity: 0.4 },
    { d: 'M-4.4 -4.6Q0 -6.8 4.4 -4.6', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
  ],
  /** The hand thrust open, palm out, fingers spread, a black hole at its heart, dark cloth at the wrist. */
  voidPalm: [
    { d: CUFF, fill: 'fxBlue', stroke: 'outline', width: 1.3 },
    { d: CUFF, fill: 'fxBlack', opacity: 0.5 },
    { d: 'M-5.6 8.4H5.6', stroke: 'fxPurple', width: 1.4 },
    { d: FINGERS, fill: 'body', stroke: 'outline', width: 1.2 },
    { d: PALM, fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M-4.6 -9L-4 -4M-1.2 -11L-1 -4.6M2.2 -10.6L2 -4.6M5.6 -8.6L5 -4', stroke: 'shade', width: 0.7, opacity: 0.8 },
    { d: circle(0, 0.4, 4.9), fill: 'glowPurple' },
    { d: circle(0, 0.4, 3.6), fill: 'fxBlack' },
    { d: circle(0, 0.4, 4.2), stroke: 'fxPurple', width: 0.7 },
  ],
  /** The void itself, opened over the palm: black wind spiralling into a black heart with a thin violet rim. Spin it. */
  p08Void: [
    { d: circle(0, 0, 36), fill: 'softBlack', opacity: 0.8 },
    { d: circle(0, 0, 24), fill: 'softPurple', opacity: 0.7 },
    { d: circle(0, 0, 18), fill: 'glowBlack' },
    { d: voidArms, stroke: 'fxPurple', width: 3, opacity: 0.55 },
    { d: voidArms, stroke: 'fxBlack', width: 1.6 },
    { d: voidArms, stroke: 'fxWhite', width: 0.4, opacity: 0.35 },
    { d: circle(0, 0, 9.4), fill: 'fxBlack' },
    { d: circle(0, 0, 10.2), stroke: 'fxPurple', width: 1.4 },
    { d: circle(0, 0, 11.6), stroke: 'fxWhite', width: 0.5, opacity: 0.55 },
  ],
  /** A loop of prayer beads hanging from the hand that holds them, a tassel at the bottom. */
  beadLoop: [
    { d: ellipse(0, 9, 4.4, 9), stroke: 'outline', width: 0.7, opacity: 0.7 },
    { d: 'M0 18.4L-2 24.6H2Z', fill: 'fxPurple', stroke: 'outline', width: 0.7 },
    { d: loopBeads, fill: 'fxPurple', stroke: 'outline', width: 0.6 },
    { d: loopShine, fill: 'fxWhite', opacity: 0.8 },
  ],
  /** A streak of wind, its head at the origin, its tail trailing back along -x. */
  windStreak: [
    { d: 'M0 0L-26 -1.4L-28 0L-26 1.4Z', fill: 'fxWhite', stroke: 'outline', width: 0.7, opacity: 0.85 },
    { d: 'M-2 0H-22', stroke: 'fxGrey', width: 0.6, opacity: 0.8 },
  ],
  /** A long line of wind, 50 long: its head at the origin, its tail along -x. Stretch it with `sx`. */
  p08WindLine: [
    { d: 'M0 0Q-25 -2.6 -50 0Q-25 2.6 0 0Z', fill: 'outline', opacity: 0.4 },
    { d: 'M0 0Q-25 -1.4 -50 0Q-25 1.4 0 0Z', fill: 'fxWhite', opacity: 0.95 },
  ],
  /** A tuft of grass standing on its foot: lean it with `rot`. */
  p08Grass: [
    { d: GRASS, fill: 'fxGreen', stroke: 'outline', width: 0.9 },
    { d: 'M-5.4 -4Q-6 -6.4 -7.4 -8.4M0 -4Q0.4 -8 0.6 -11M4 -2.6Q5.6 -4.6 7.4 -7', stroke: 'fxWhite', width: 0.5, opacity: 0.45 },
  ],
  /** A little tree standing on its foot: lean it with `rot` to bend it. */
  p08Tree: [
    { d: TREE_TRUNK, fill: 'fxBrown', stroke: 'outline', width: 1.4 },
    { d: TREE_BOUGHS, stroke: 'outline', width: 2.4 },
    { d: TREE_BOUGHS, stroke: 'fxBrown', width: 1.2 },
    { d: 'M-1 -4L-0.6 -30', stroke: 'woodLight', width: 0.7, opacity: 0.5 },
    { d: CANOPY, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: CANOPY_SHADE, fill: 'fxBlack', opacity: 0.22 },
    { d: 'M-15 -48Q-12 -53 -6 -53M3 -57Q8 -59 11 -55', stroke: 'fxWhite', width: 1.1, opacity: 0.5 },
  ],
  /** The same tree stripped bare, a last leaf clinging on. */
  p08TreeBare: [
    { d: TREE_TRUNK, fill: 'fxBrown', stroke: 'outline', width: 1.4 },
    { d: TREE_BOUGHS + 'M-9 -34L-12 -38M8.6 -31L12 -34M-3 -42L-6 -46M4.6 -43L6 -48', stroke: 'outline', width: 2.4 },
    { d: TREE_BOUGHS + 'M-9 -34L-12 -38M8.6 -31L12 -34M-3 -42L-6 -46M4.6 -43L6 -48', stroke: 'fxBrown', width: 1.2 },
    { d: 'M12 -34Q15 -36 15 -32Q13 -31 12 -34Z', fill: 'fxGreen', stroke: 'outline', width: 0.7 },
  ],
  /** A poisonous wasp, flying right, wings up. Flick with `hellWaspB`. */
  hellWaspA: [
    { d: tilted(-3, -5.6, 5.4, 2.4, -32) + tilted(0.6, -5.4, 4.2, 2, -64), fill: 'fxWhite', stroke: 'outline', width: 0.8, opacity: 0.85 },
    { d: 'M-1 2.4L-2 6.4M1.6 2.6L2 6.6M4 2L5.6 5.4', stroke: 'outline', width: 0.9 },
    { d: WASP_BODY, fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: WASP_STRIPES, stroke: 'fxBlack', width: 1.5 },
    { d: 'M-11.6 0.4L-15.6 1.4L-11.8 2.4Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.5 },
    { d: WASP_HEAD, fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: circle(6.2, -1, 1.2), fill: 'fxRed' },
  ],
  /** The same wasp, wings down. */
  hellWaspB: [
    { d: tilted(-3, -2.6, 5.4, 1.8, 12) + tilted(0.6, -2, 4.2, 1.6, 34), fill: 'fxWhite', stroke: 'outline', width: 0.8, opacity: 0.85 },
    { d: 'M-1 2.4L-2.4 6M1.6 2.6L1.4 6.4M4 2L6 5', stroke: 'outline', width: 0.9 },
    { d: WASP_BODY, fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: WASP_STRIPES, stroke: 'fxBlack', width: 1.5 },
    { d: 'M-11.6 0.4L-15.6 1.4L-11.8 2.4Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.5 },
    { d: WASP_HEAD, fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: circle(6.2, -1, 1.2), fill: 'fxRed' },
  ],

  // ── the sacred bow ──
  /** A tall longbow at rest, standing on its grip (the origin): the string is drawn apart. */
  yumiRest: [
    { d: BOW_REST, stroke: 'outline', width: 4.6 },
    { d: BOW_REST, stroke: 'wood', width: 2.8 },
    { d: BOW_REST, stroke: 'woodLight', width: 0.9, opacity: 0.75 },
    { d: 'M-2.6 -60L-1 -55M-1.6 23L0.4 19', stroke: 'fxWhite', width: 1.6 },
    { d: BOW_GRIP, fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: 'M-0.6 -2H4.6M-0.6 1H4.6', stroke: 'fxWhite', width: 0.6, opacity: 0.6 },
  ],
  /** The same bow bent at full draw. */
  yumiDrawn: [
    { d: BOW_DRAWN, stroke: 'outline', width: 4.6 },
    { d: BOW_DRAWN, stroke: 'wood', width: 2.8 },
    { d: BOW_DRAWN, stroke: 'woodLight', width: 0.9, opacity: 0.75 },
    { d: 'M-11 -55L-8.4 -51M-7 21L-4.4 18.6', stroke: 'fxWhite', width: 1.6 },
    { d: BOW_GRIP, fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: 'M-0.6 -2H4.6M-0.6 1H4.6', stroke: 'fxWhite', width: 0.6, opacity: 0.6 },
  ],
  /** A bow string, 50 long along +x: turn and stretch it from tip to nock. */
  bowString: [
    { d: 'M0 0H50', stroke: 'outline', width: 1.7, opacity: 0.55 },
    { d: 'M0 0H50', stroke: 'fxWhite', width: 0.8 },
  ],
  /** An arrow, its nock on the origin, white fletching, its head at the right. */
  holyArrow: [
    { d: 'M0 0H41', stroke: 'outline', width: 2.8 },
    { d: 'M0.4 0H41', stroke: 'woodLight', width: 1.3 },
    { d: FLETCH, fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: 'M40 -2.6L47.6 0L40 2.6Z', fill: 'metal', stroke: 'outline', width: 0.9 },
  ],
  /** Pink-white light gathered on the arrowhead (the origin). */
  arrowAura: [
    { d: circle(0, 0, 16), fill: 'softPink' },
    { d: ellipse(-4, 0, 14, 6), fill: 'glowPink' },
    { d: circle(0, 0, 7), fill: 'glowPink' },
    { d: star(4, 12, 1.1, 0), fill: 'fxWhite', opacity: 0.9 },
    { d: star(4, 6, 0.9, 45), fill: 'fxPink', opacity: 0.9 },
    { d: circle(0, 0, 2.4), fill: 'fxWhite' },
  ],
  /** The arrow's flight: a bar of pink-white light, 50 long along +x, thin at its tail and bright at its head. */
  holyStreak: [
    { d: 'M0 -3L50 -13Q58 0 50 13L0 3Z', fill: 'softPink', opacity: 0.8 },
    { d: 'M0 -1.6L50 -7Q55 0 50 7L0 1.6Z', fill: 'beamPink' },
    { d: 'M0 -0.4L50 -1.8Q52 0 50 1.8L0 0.4Z', fill: 'fxWhite' },
  ],
  /** A coil of pink light wound round the flight, 50 long. Flick with `holySpiralB`. */
  holySpiralA: [
    { d: helix(0), stroke: 'fxPink', width: 2 },
    { d: helix(0), stroke: 'fxWhite', width: 0.7 },
  ],
  holySpiralB: [
    { d: helix(Math.PI), stroke: 'fxPink', width: 2 },
    { d: helix(Math.PI), stroke: 'fxWhite', width: 0.7 },
  ],
  /** A roiling cloud of dark purple miasma glaring with red eyes. Flick with `miasmaB`. */
  miasmaA: [
    { d: ellipse(0, 0, 40, 32), fill: 'softPurple', opacity: 0.85 },
    { d: MIASMA_A, fill: 'fxPurple', stroke: 'outline', width: O },
    { d: shrink(MIASMA_A, 0.74, 0, 2), fill: 'fxBlack', opacity: 0.55 },
    { d: shrink(MIASMA_A, 0.42, 0, 2), fill: 'fxBlack', opacity: 0.4 },
    { d: MIASMA_CURLS, stroke: 'fxPurple', width: 1.3 },
    { d: 'M-17 -8Q-12 -12 -6 -12M3 -16Q9 -17 13 -12', stroke: 'fxPink', width: 1.2, opacity: 0.7 },
    { d: ellipse(-6, -1.6, 7, 4) + ellipse(6, -1.6, 7, 4), fill: 'glowRed' },
    { d: GLARE, fill: 'fxRed' },
    { d: 'M-8.4 -3.4L-4 -1.6M8.4 -3.4L4 -1.6', stroke: 'fxGold', width: 0.7 },
  ],
  miasmaB: [
    { d: ellipse(0, 0, 41, 31), fill: 'softPurple', opacity: 0.85 },
    { d: MIASMA_B, fill: 'fxPurple', stroke: 'outline', width: O },
    { d: shrink(MIASMA_B, 0.74, 0, 1), fill: 'fxBlack', opacity: 0.55 },
    { d: shrink(MIASMA_B, 0.42, 0, 1), fill: 'fxBlack', opacity: 0.4 },
    { d: MIASMA_CURLS, stroke: 'fxPurple', width: 1.3 },
    { d: 'M-15 -10Q-9 -14 -3 -13M5 -15Q11 -15 15 -9', stroke: 'fxPink', width: 1.2, opacity: 0.7 },
    { d: ellipse(-6, -1.6, 7, 4) + ellipse(6, -1.6, 7, 4), fill: 'glowRed' },
    { d: GLARE, fill: 'fxRed' },
    { d: 'M-8.4 -3.4L-4 -1.6M8.4 -3.4L4 -1.6', stroke: 'fxGold', width: 0.7 },
  ],
  /** A wisp of miasma torn off the cloud. */
  p08MiasmaWisp: [
    { d: circle(0, 0, 9), fill: 'softPurple' },
    { d: 'M-6 2C-8 -3 -3 -6 0 -3C2 -7 8 -5 7 0C9 3 4 6 1 4C-1 7 -6 6 -6 2Z', fill: 'fxPurple', stroke: 'outline', width: 1 },
  ],
  /** The burst of purifying light where the arrow strikes. */
  purifyFlare: [
    { d: circle(0, 0, 62), fill: 'softPink' },
    { d: star(12, 58, 5), fill: 'fxPink', opacity: 0.55 },
    { d: circle(0, 0, 36), fill: 'glowPink' },
    { d: star(8, 44, 3.6, -67), fill: 'fxWhite', opacity: 0.9 },
    { d: circle(0, 0, 30), stroke: 'fxPink', width: 2.2, opacity: 0.85 },
    { d: circle(0, 0, 12), fill: 'fxWhite' },
  ],
  /** A small pink shard of a jewel, glinting. */
  jewelShard: [
    { d: circle(0, 0, 8), fill: 'softPink' },
    { d: 'M0 -5.4L3.2 -1L1.6 5.4L-2.8 2.6L-2.2 -2.2Z', fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: 'M0 -5.4L0.6 0.6L1.6 5.4M0.6 0.6L-2.8 2.6M0.6 0.6L3.2 -1', stroke: 'fxWhite', width: 0.6, opacity: 0.75 },
    { d: 'M-1.2 -2.4L-0.4 -3.6', stroke: 'fxWhite', width: 0.9 },
  ],

  // ── the bone boomerang ──
  /** An enormous bone boomerang, twice as wide as the body, its strapped grip at the origin. */
  boneBoomerang: [
    { d: BOOMERANG, fill: 'fxWhite', stroke: 'outline', width: 2 },
    { d: BOOMERANG_SHADE, fill: 'woodLight', opacity: 0.95 },
    { d: BOOMERANG_SHADE, fill: 'fxBrown', opacity: 0.18 },
    { d: BOOMERANG_SHINE, stroke: 'fxWhite', width: 1.6, opacity: 0.9 },
    { d: BOOMERANG_GRAIN, stroke: 'outline', width: 1, opacity: 0.4 },
    { d: STRAP, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: STRAP_WRAP, stroke: 'woodLight', width: 1, opacity: 0.8 },
    { d: 'M-6.4 -17.6H6.4', stroke: 'outline', width: 1.6 },
  ],
  /** The blur of the boomerang whirling: spin it with the boomerang. */
  boneWhirl: [
    { d: circle(0, -2, 58), fill: 'softWhite', opacity: 0.4 },
    { d: circle(0, -2, 54), stroke: 'woodLight', width: 10, opacity: 0.3 },
    { d: 'M-54 -2A54 54 0 0 1 -2 -56M54 -2A54 54 0 0 1 2 52', stroke: 'woodLight', width: 9, opacity: 0.8 },
    { d: 'M-54 -2A54 54 0 0 1 -2 -56M54 -2A54 54 0 0 1 2 52', stroke: 'fxWhite', width: 5 },
    { d: 'M-59 -2A59 59 0 0 1 -2 -61M59 -2A59 59 0 0 1 2 57', stroke: 'outline', width: 1.3, opacity: 0.55 },
    { d: 'M-44 -32A54 54 0 0 1 -10 -55M44 28A54 54 0 0 1 10 51', stroke: 'outline', width: 1.1, opacity: 0.35 },
    { d: 'M-50 18A54 54 0 0 1 -53 -10M50 -22A54 54 0 0 1 53 6', stroke: 'fxWhite', width: 2.4, opacity: 0.6 },
  ],
  /** A wisp of straw torn loose. */
  p08StrawBit: [{ d: 'M-4 -0.8L4 -1.4L4.2 0.6L-3.8 1Z', fill: 'woodLight', stroke: 'outline', width: 0.7 }],
  /** A small cream cat with two tails, black-tipped, sitting and facing right. */
  twinCat: [
    { d: CAT_TAILS, stroke: 'outline', width: 3.6 },
    { d: CAT_TAILS, stroke: 'woodLight', width: 2 },
    { d: circle(-9.4, -15.6, 1.4) + circle(-14.4, -12.4, 1.4), fill: 'fxBlack' },
    { d: CAT_BODY, fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: CAT_MARKS, fill: 'fxBlack' },
    { d: 'M4.8 -13.2V-11.6M8 -13.2V-11.6', stroke: 'fxRed', width: 1.3 },
    { d: 'M7.6 -9.6Q8.4 -9 9 -9.6', stroke: 'outline', width: 0.7 },
  ],
  /** The cat ducking flat, ears back, eyes shut. */
  twinCatDuck: [
    { d: 'M-6 -1Q-14 -1 -18 -3M-6 0Q-15 2 -20 1', stroke: 'outline', width: 3.6 },
    { d: 'M-6 -1Q-14 -1 -18 -3M-6 0Q-15 2 -20 1', stroke: 'woodLight', width: 2 },
    { d: circle(-18, -3, 1.4) + circle(-20, 1, 1.4), fill: 'fxBlack' },
    { d: CAT_DUCK_BODY, fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: 'M-6 -10L-4.4 -9.4L-5.4 -8.4ZM0.4 -13L1.6 -11.6L0.2 -11.6Z', fill: 'fxBlack' },
    { d: 'M3.4 -6.4L4.8 -5.6L3.4 -4.8M9 -6.4L7.6 -5.6L9 -4.8', stroke: 'outline', width: 0.9 },
  ],

  // ── the fire charge ──
  /** A white cloak behind the body, in body coordinates, its hem licked with flame. */
  flameCloak: [
    { d: CLOAK, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-34 8H34L40 28H-40Z', fill: 'fxGold', opacity: 0.3 },
    { d: hemFire, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: hemMid, fill: 'fxOrange' },
    { d: hemCore, fill: 'fxGold' },
    { d: 'M-24 -8Q-30 6 -33 18M24 -8Q30 6 33 18', stroke: 'outline', width: 0.9, opacity: 0.35 },
  ],
  /** A mane of golden hair flaring up like fire behind the head, red at the tips. Draw it behind the body. */
  p08Mane: [
    { d: mane, fill: 'fxRed', stroke: 'outline', width: O },
    { d: shrink(mane, 0.8, 0, 0), fill: 'fxOrange' },
    { d: shrink(mane, 0.72, 0, 0), fill: 'fxGold' },
    { d: MANE_STREAKS, stroke: 'fxOrange', width: 1.4, opacity: 0.85 },
    { d: 'M-12 -24Q-16 -32 -18 -38M8 -28Q10 -36 12 -42', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
  ],
  /** A licking tongue of woodblock fire standing on its base (the origin): red, orange, gold, outlined. */
  flameTongue: [
    { d: tongue(14, 26), fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: tongue(9, 17, 0.6, -0.4), fill: 'fxOrange' },
    { d: tongue(4.6, 8.6, 1, -0.4), fill: 'fxGold' },
    { d: 'M-3 -6Q-4.4 -11 -2.6 -15M2.6 -8Q3.6 -12 2.4 -17', stroke: 'outline', width: 0.8, opacity: 0.45 },
  ],
  /**
   * The head of the fire dragon that wraps the charge, facing right, its neck at
   * the origin: open jaws white-hot inside, flame horns and a flame mane swept
   * back, a glaring eye. Painted in hard-edged bands like an old print.
   */
  p08DragonHead: [
    { d: ellipse(14, -4, 58, 44), fill: 'softOrange', opacity: 0.9 },
    { d: DRAGON_MANE, fill: 'fxOrange', stroke: 'outline', width: O },
    { d: DRAGON_MANE_IN, stroke: 'fxGold', width: 1.6 },
    { d: DRAGON_HORNS, fill: 'fxGold', stroke: 'outline', width: O },
    { d: DRAGON_JAW, fill: 'fxRed', stroke: 'outline', width: O },
    { d: DRAGON_MOUTH, fill: 'glowGold' },
    { d: DRAGON_TEETH, fill: 'fxWhite', stroke: 'outline', width: 0.6 },
    { d: DRAGON_HEAD, fill: 'fxRed', stroke: 'outline', width: O },
    { d: shrink(DRAGON_HEAD, 0.72, 24, -8), fill: 'fxOrange' },
    { d: shrink(DRAGON_HEAD, 0.4, 30, -9), fill: 'fxGold' },
    { d: 'M2 -14Q12 -22 24 -19M34 -13Q41 -13 46 -10', stroke: 'fxWhite', width: 1.3, opacity: 0.8 },
    { d: 'M17 -12Q24 -18 31 -12Q24 -9 17 -12Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: circle(25.6, -12.6, 1.9), fill: 'fxRed' },
    { d: 'M14 -15Q24 -23 34 -15M44 -7Q46 -9 48.4 -7', stroke: 'outline', width: 1.6 },
    { d: DRAGON_WHISKER, stroke: 'outline', width: 3.6 },
    { d: DRAGON_WHISKER, stroke: 'fxGold', width: 1.8 },
  ],
  /** One link of the fire dragon's body, lying along +x toward the head, a flame licking back off its spine. */
  p08DragonSeg: [
    { d: ellipse(0, 0, 20, 15), fill: 'softOrange', opacity: 0.8 },
    { d: SEG_SPINE, fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    { d: 'M2 -8C-1 -14 -6 -18 -13 -21', stroke: 'fxGold', width: 1.2 },
    { d: SEG, fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: ellipse(1.4, 0.6, 9.4, 5.2), fill: 'fxOrange' },
    { d: ellipse(2.4, 1.2, 5, 2.4), fill: 'fxGold' },
    { d: 'M-8 -5Q-2 -8 6 -6', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: 'M-7 4Q-4 7 -1 4M2 5Q5 8 8 4', stroke: 'outline', width: 0.8, opacity: 0.55 },
  ],
  /** The same link without the flame on its spine: alternate the two along the body. */
  p08DragonSegPlain: [
    { d: ellipse(0, 0, 20, 15), fill: 'softOrange', opacity: 0.8 },
    { d: SEG, fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: ellipse(1.4, 0.6, 9.4, 5.2), fill: 'fxOrange' },
    { d: ellipse(2.4, 1.2, 5, 2.4), fill: 'fxGold' },
    { d: 'M-8 -5Q-2 -8 6 -6', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: 'M-7 4Q-4 7 -1 4M2 5Q5 8 8 4', stroke: 'outline', width: 0.8, opacity: 0.55 },
  ],
  /** One turn of the fire coiled round the charge, seen nearly edge-on. */
  fireCoil: [
    { d: ellipse(0, 0, 7, 36), stroke: 'outline', width: 5.6, opacity: 0.8 },
    { d: ellipse(0, 0, 7, 36), stroke: 'fxOrange', width: 3.6 },
    { d: 'M7 0A7 36 0 0 1 0 36M-7 0A7 36 0 0 1 0 -36', stroke: 'fxGold', width: 1.6 },
  ],
  /** A groove burnt into the ground, 50 long along +x: charred black, cracked. */
  scorchTrack: [
    { d: 'M0 -1.8L10 -2.6L22 -1.8L36 -2.8L50 -2.2V2.6L36 3.2L22 2.2L10 3L0 2.2Z', fill: 'fxBlack', opacity: 0.62 },
    { d: 'M4 0L12 -1L24 0.6L38 -0.8L48 0.4', stroke: 'fxGrey', width: 0.6, opacity: 0.6 },
  ],
  /** The same groove while it is still burning hot: lay it over the char and fade it. */
  p08GrooveHot: [
    { d: 'M0 -5L50 -6V6L0 5Z', fill: 'softOrange' },
    { d: 'M0 -2L50 -2.4Q51 0 50 2.4L0 2Z', fill: 'beamOrange' },
    { d: 'M0 -0.5L50 -0.7V0.7L0 0.5Z', fill: 'fxGold' },
  ],
  /** A crescent slash of fire, cutting down to the right: white-hot, ringed in orange. */
  p08SlashArc: [
    { d: 'M-34 -24Q8 -14 34 26Q-2 -4 -34 -24Z', fill: 'softOrange' },
    { d: 'M-32 -22Q8 -12 32 24Q2 -6 -32 -22Z', fill: 'fxOrange', opacity: 0.9 },
    { d: 'M-30 -21Q8 -11 30 22Q4 -6 -30 -21Z', fill: 'fxWhite' },
  ],
  /** A copy of the avatar, staring wide-eyed and blazing: for the instant it is a streak of fire. */
  p08BuddyBlaze: [
    { d: circle(0, 0, 26), fill: 'shade' },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-10.4 -9.5V4.5M10.4 -9.5V4.5', stroke: 'eye', width: 9.6 },
    { d: 'M-10.4 -8V3M10.4 -8V3', stroke: 'fxGold', width: 6.4 },
    { d: 'M-10.4 0V3M10.4 0V3', stroke: 'fxRed', width: 6.4, opacity: 0.85 },
    { d: circle(-11.6, -6, 1.7) + circle(9.2, -6, 1.7), fill: 'fxWhite' },
    { d: 'M-6 10Q0 16.4 6 10Z', fill: 'mouth', stroke: 'eye', width: 1.2 },
  ],
  /** An open boxed lunch, rice and beef heaped in it, held on its lap. */
  bentoBox: [
    { d: 'M-11 -4Q-8 -11 -1 -5Z', fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: 'M-2 -4Q2 -10.6 10.6 -4Z', fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: 'M-3 -5.6Q-1 -8 1 -5.6Z' + circle(6, -7, 1.2), fill: 'fxGold', stroke: 'outline', width: 0.6 },
    { d: 'M-12.6 -4.6H12.6L11.4 6H-11.4Z', fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-12.2 -1.6H12.2', stroke: 'fxBlack', width: 1.6 },
    { d: 'M-11 -3.2H11', stroke: 'fxWhite', width: 0.7, opacity: 0.6 },
  ],
  /** A pair of chopsticks, their tips at the origin, running down to the right to the hand. */
  chopsticks: [
    { d: 'M0 0L13 10M1.6 -0.6L14.6 8.4', stroke: 'outline', width: 2.4 },
    { d: 'M0 0L13 10M1.6 -0.6L14.6 8.4', stroke: 'woodLight', width: 1.2 },
  ],
  /** A bite of rice and beef held in the chopsticks. */
  bentoBite: [
    { d: circle(0, 0, 2.6), fill: 'fxWhite', stroke: 'outline', width: 0.9 },
    { d: 'M-1 -2.2Q2 -3.6 3 -0.6Q1.6 0.6 -1 -2.2Z', fill: 'fxBrown', stroke: 'outline', width: 0.6 },
  ],

  // ── the little box ──
  /** A pale wooden box standing on its foot, a dark doorway in its front, straps over it. */
  woodBox: [
    { d: BOX, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M7 -38H15V0H7Z', fill: 'wood', opacity: 0.35 },
    { d: DOOR_GAP, fill: 'fxBlack', opacity: 0.88 },
    { d: DOOR_GAP, stroke: 'wood', width: 1.4 },
    { d: BOX_PLANKS, stroke: 'wood', width: 1.1, opacity: 0.8 },
    { d: 'M-12.4 0V-38M12.4 0V-38', stroke: 'fxBrown', width: 2.4 },
    { d: BOX_LID, fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-16 -41.4H16', stroke: 'woodLight', width: 0.9, opacity: 0.7 },
  ],
  /** The box's little door, hinged on its left edge (the origin), 20 wide: squeeze it with `sx` to swing it. */
  boxDoor: [
    { d: 'M0 -12H20V12H0Z', fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: 'M3 -9H17V9H3Z', stroke: 'wood', width: 1 },
    { d: 'M3 0H17', stroke: 'wood', width: 0.8, opacity: 0.7 },
    { d: circle(16.4, 0, 1.3), fill: 'fxBrown', stroke: 'outline', width: 0.7 },
  ],
  /** Two pink eyes glowing out of the dark. */
  peekEyes: [
    { d: ellipse(-3.6, 0, 4.6, 5.4) + ellipse(3.6, 0, 4.6, 5.4), fill: 'softPink' },
    { d: ellipse(-3.4, 0, 1.7, 2.7) + ellipse(3.4, 0, 1.7, 2.7), fill: 'fxPink' },
    { d: 'M-3.4 -1.5V1.5M3.4 -1.5V1.5', stroke: 'fxRed', width: 0.7 },
    { d: circle(-3.9, -1.1, 0.55) + circle(2.9, -1.1, 0.55), fill: 'fxWhite' },
  ],
  /** A pink ribbon tied in a bow. */
  pinkRibbon: [
    { d: 'M0 0L-8 -5.6Q-10.6 0 -8 5.6ZM0 0L8 -5.6Q10.6 0 8 5.6Z', fill: 'fxPink', stroke: 'outline', width: 1.2 },
    { d: 'M-6.6 -2.6Q-8 0 -6.6 2.6M6.6 -2.6Q8 0 6.6 2.6', stroke: 'fxWhite', width: 0.8, opacity: 0.7 },
    { d: circle(0, 0, 2.3), fill: 'fxPink', stroke: 'outline', width: 1 },
  ],
  /** A short tube of green bamboo held across the mouth, tied behind with red cord. */
  bambooGag: [
    { d: 'M-13.4 -1.6L-17 -4.6M-13.4 1.4L-17.4 -0.6M13.4 -1.6L17 -4.6M13.4 1.4L17.4 -0.6', stroke: 'fxRed', width: 1.4 },
    { d: 'M-12.4 -2.8H12.4Q13.8 -2.8 13.8 0Q13.8 2.8 12.4 2.8H-12.4Q-13.8 2.8 -13.8 0Q-13.8 -2.8 -12.4 -2.8Z', fill: 'fxGreen', stroke: 'outline', width: 1.4 },
    { d: 'M-12.4 0.8H12.4V2.8H-12.4Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-6.6 -2.8V2.8M6.6 -2.8V2.8', stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: 'M-12 -1.2H-7.6M-5.6 -1.2H5.6M7.6 -1.2H12', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
  ],
  /** A tongue of pink flame standing on its base (the origin). */
  pinkFlame: [
    { d: tongue(18, 32, 0, 2), fill: 'softPink' },
    { d: tongue(14, 26), fill: 'fxPink', stroke: 'outline', width: 1.2 },
    { d: tongue(9, 16, 0.6, -0.4), fill: 'fxRed', opacity: 0.35 },
    { d: tongue(5.6, 10, 1, -0.4), fill: 'fxWhite', opacity: 0.85 },
  ],
  /** A stubby leg, 50 long, from the origin (the foot end) back along -x to the hip: stretch it with `sx`. */
  p08Leg: [
    { d: 'M0 -6L-50 -7V7L0 6Z', fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M0 1.6L-50 1.8V7L0 6Z', fill: 'shade', opacity: 0.75 },
    { d: 'M-4 -3.4L-46 -4.2', stroke: 'fxWhite', width: 1, opacity: 0.35 },
  ],
  /** A bare foot kicking along +x, its sole toward the target, toes up; the origin at the ankle. */
  p08KickFoot: [
    { d: 'M-4 -7.2Q2 -8 5 -12Q8 -15.4 10.6 -13.6Q12.6 -12 12.2 -7L12 5.6Q11.6 8.6 8 8.6L-1 8.4Q-5 8 -5.6 3.4Q-6.4 -3 -4 -7.2Z', fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-5.4 2.6Q0 4 12 3.4L12 5.6Q11.6 8.6 8 8.6L-1 8.4Q-5 8 -5.4 2.6Z', fill: 'shade', opacity: 0.8 },
    { d: 'M6.6 -10.4Q8.6 -12.6 10 -11.6M8.4 -8.2Q10.2 -9.2 11 -7.8', stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: 'M-2 -5Q2 -6 4.6 -9', stroke: 'fxWhite', width: 1, opacity: 0.45 },
    { d: 'M15 -12Q18.4 -2 15 8', stroke: 'fxPink', width: 2 },
    { d: 'M18.6 -9Q21 -2 18.6 5', stroke: 'fxPink', width: 1.2, opacity: 0.7 },
  ],
  /** A streak of pink speed trailing a kick: its head at the origin, its tail along -x, 50 long. */
  p08KickTrail: [
    { d: 'M0 -9L-50 -2V2L0 9Z', fill: 'softPink' },
    { d: 'M0 -5Q4 0 0 5L-50 1V-1Z', fill: 'beamPink' },
    { d: 'M0 -1.4L-46 -0.3V0.3L0 1.4Z', fill: 'fxWhite' },
  ],
  /** A big hand reaching down from above to pat, palm down, fingers to the left. */
  patHand: [
    { d: 'M14 -7.4H30V4.4H14Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: PAT, fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M-2 -3.6Q2 -2 6 -3.6', stroke: 'outline', width: 0.8, opacity: 0.4 },
  ],
  /** The sky going dark round the void (or the miasma): a purple dusk with a darker heart, a tint rather than a grey fog on a pale page. */
  p08VoidVeil: [
    { d: circle(0, 0, 130), fill: 'softPurple', opacity: 0.75 },
    { d: circle(0, 0, 80), fill: 'softBlack', opacity: 0.4 },
  ],
  /** The white frame of a kick landing: a pink rim round a white heart, so it still reads on a pale page. */
  p08HitFlash: [
    { d: circle(0, 0, 120), fill: 'softPink', opacity: 0.6 },
    { d: circle(0, 0, 84), fill: 'glowWhite' },
  ],
  /** The bottom half of a boulder cut clean through: a bevelled cut face on top, lit from the left, shaded right and under. */
  p08RockBase: [
    { d: 'M-17 0L17 0C19 6 19 12 16 16.4L-16 16.4C-19 12 -19 6 -17 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-18.2 9C-18 12 -17.4 14.4 -16 16.4L16 16.4C17.6 14.4 18.6 12 18.8 9Z', fill: 'outline', opacity: 0.14 },
    { d: 'M17 0C19 6 19 12 16 16.4L9 16.4C13 10 14 4 12 0Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-15.6 3C-17.2 7 -17 11 -14.8 14.4', stroke: 'fxWhite', width: 1.6, opacity: 0.55 },
    { d: 'M-16.6 1.6Q0 6.2 16.6 1.6', stroke: 'outline', width: 1.2, opacity: 0.4 },
    { d: ellipse(0, 0.2, 16.8, 2.8), fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: ellipse(-1.4, -0.2, 12.6, 1.5), fill: 'fxWhite', opacity: 0.75 },
    { d: 'M-12 9L-8 7M6 6L10 9L9 13', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: circle(-6, 11, 0.9) + circle(3, 13.4, 0.7) + circle(12, 4.6, 0.8), fill: 'outline', opacity: 0.3 },
  ],
  /** The top half of the same boulder: domed, lit from the upper left, its cut face a pale bevelled band along the bottom. */
  p08RockTop: [
    { d: 'M-17 0C-19 -8 -15 -18 -5 -21.4C6 -23.4 15.6 -16 17.6 -6L17 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M8 -19C15 -15 18.6 -6 17 0L11 0C13 -6 12 -12 8 -19Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-14 -9C-12.6 -15 -8 -19 -2 -20', stroke: 'fxWhite', width: 1.8, opacity: 0.6 },
    { d: 'M-11 -12L-7 -9L-8 -5M3 -16L5 -12', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: circle(-3, -10, 0.8) + circle(6, -6, 0.7) + circle(-9, -3.4, 0.7), fill: 'outline', opacity: 0.3 },
    { d: 'M-17 0L17 0L16.8 -3Q0 -5.2 -16.8 -3Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: 'M-14 -1.6Q0 -3 14 -1.6', stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
  ],
  /** The air going hot and dark round the fire: an ember-red dusk, a tint rather than a grey fog on a pale page. */
  p08EmberVeil: [
    { d: circle(0, 0, 130), fill: 'softRed', opacity: 0.6 },
    { d: circle(0, 0, 80), fill: 'softBlack', opacity: 0.35 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_08 = /* @__PURE__ */ spritePack(sprites);
