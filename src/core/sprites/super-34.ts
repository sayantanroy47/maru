/**
 * Sprite pack for superpower pack 34: a half-demon swordsman's look (dog
 * ears, long silver hair, a red robe), a great fang of a sword, a storm beast
 * and the twisters that drill back into it.
 *
 * Every name here starts with `p34`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (16) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 *
 * Long things that are stretched into place (a blast, a twister) are drawn
 * lying along +x from their origin, so the move can turn them with `rot` and
 * stretch them with `sx`.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, noise, r2, star, tilted } from '../shape-kit';

// ── the half-demon's look ────────────────────────────────────────────────────
// Dog ears on top of the head, in body coordinates.
const EARS = 'M-17.4 -18.6Q-23.4 -31 -19.6 -42.4Q-10.6 -37.4 -5.4 -25Z' + 'M17.4 -18.6Q23.4 -31 19.6 -42.4Q10.6 -37.4 5.4 -25Z';
const EARS_IN = 'M-15.6 -21Q-19.6 -30.6 -18 -37.8Q-12 -33.6 -8.6 -25.6Z' + 'M15.6 -21Q19.6 -30.6 18 -37.8Q12 -33.6 8.6 -25.6Z';
const EARS_SHADE = 'M-17.4 -18.6Q-23.4 -31 -19.6 -42.4Q-20.4 -31 -14.4 -20.4Z' + 'M5.4 -25Q10.6 -37.4 19.6 -42.4Q12.6 -34 8.4 -23.4Z';

// Silver bangs over the brow, side locks framing the face; clear of the eyes.
const FRINGE =
  'M-26.4 -4Q-28.4 -22 -15 -28.6Q0 -33.4 15 -28.6Q28.4 -22 26.4 -4L24.4 10Q22.6 0 19 -6Q17 -10 14.6 -11.6Q14.6 -17 12.6 -21' +
  'Q9.6 -15 5.6 -11Q5 -17 2.4 -22Q-0.6 -15 -4.4 -11Q-5 -17 -7.4 -21.4Q-10 -15 -14 -11.6Q-16.4 -10 -19 -6Q-22.6 0 -24.4 10Z';
const FRINGE_SHADE =
  'M-24.4 10Q-22.6 0 -19 -6Q-16.4 -10 -14 -11.6Q-10 -15 -7.4 -21.4Q-5 -17 -4.4 -11Q-0.6 -15 2.4 -22Q5 -17 5.6 -11Q9.6 -15 12.6 -21' +
  'Q14.6 -17 14.6 -11.6Q17 -10 19 -6Q22.6 0 24.4 10L24 -10L14 -24L0 -26L-14 -24L-24 -10Z';
const FRINGE_STRANDS = 'M-21 -18Q-20 -10 -22 0M-11 -26Q-9 -20 -10.6 -15M-2 -28Q0 -22 -1.6 -16M8 -27Q9 -21 8.4 -15M19 -21Q19.6 -12 21.6 -2';
const FRINGE_SHEEN = 'M-16 -26.4Q-6 -30.4 6 -29.6Q-4 -28.4 -14 -25Z';

// Long hair behind the head: the crown and upper locks, then the long lower locks flaring to the ground.
const MANE_TOP = 'M-27 0Q-31 -16 -24 -26Q-26 -32 -19 -32Q-14 -38 -6 -34Q0 -40 7 -34Q15 -38 19 -32Q26 -32 24 -26Q31 -16 27 0Z';
const MANE_TOP_LINES = 'M-24 -22Q-28 -12 -27 -2M-12 -33Q-16 -30 -18 -26M4 -36Q8 -33 10 -30M24 -22Q28 -12 27 -2';
const MANE_LOW =
  'M-27.4 -4Q-33 8 -35 22L-31 18L-30.4 25L-25.6 19L-22 25L-14 14L14 14L22 25L25.6 19L30.4 25L31 18L35 22Q33 8 27.4 -4Z';
const MANE_LOW_LINES = 'M-29 2Q-32 12 -33 20M-25 6Q-27 14 -28 21M29 2Q32 12 33 20M25 6Q27 14 28 21';

// A red robe: two lapels crossing over a white under-collar, filling the bottom of the body.
const ROBE = 'M-22.5 13L-12.4 12L0 23.4L12.4 12L22.5 13A26 26 0 0 1 -22.5 13Z';
const ROBE_COLLAR = 'M-12.4 12L0 23.4L12.4 12L9.4 12.2L0 20.4L-9.4 12.2Z';
const ROBE_SHADE = 'M6 25A26 26 0 0 0 22.5 13L16.4 14.4Q14 21 6 25Z';
const ROBE_FOLDS = 'M-17 15Q-14 19 -12 23.4M17 15Q14.6 19 12.6 23.6M-5 22.6L-3.6 25.6M4 22.8L5 25.6';

// ── the great fang of a sword ────────────────────────────────────────────────
// Grip at the origin, the blade out along +x: broad, curved, a fang more than a sword.
const FANG_BLADE = 'M9 -5.6Q34 -8.6 58 -9Q68 -10 76 -19Q78 -6 70 3Q58 13.4 34 13Q18 12.4 9 7.4Z';
const FANG_BACK = 'M9 -5.6Q34 -8.6 58 -9Q68 -10 76 -19Q70 -6 58 -4.6Q34 -3.6 9 -1Z';
const FANG_EDGE = 'M12 9.6Q30 12 46 11.4Q62 9 72.6 -1.6';
const FANG_FULLER = 'M12 -1.6Q36 -4 58 -5.4';
const FANG_RUFF =
  'M4 -11Q1 -14.6 4.4 -16.4Q8.4 -15 9 -12Q12.4 -15 14.6 -11Q18.6 -9.4 15.4 -5Q19 -2 15.4 1.6Q19 5.6 14.6 7.6Q14 12.6 9.6 11.2Q6.4 15 3.6 11.4Q0 10.4 2.6 7.4Q-0.6 3.6 2.4 1Q-0.6 -2.4 2.4 -5Q-0.4 -8.4 4 -11Z';
const FANG_RUFF_LINES = 'M6 -10Q9 -7 8.6 -3M6 4Q9 6 8.4 9M11 -6Q13 -3 12 0M11 3Q13 5 12 7';
const FANG_HILT = 'M-15 -2.8H1V2.8H-15Z';
const FANG_WRAP = 'M-13 -2.8L-10.6 2.8M-10.6 -2.8L-13 2.8M-8 -2.8L-5.6 2.8M-5.6 -2.8L-8 2.8M-3 -2.8L-0.6 2.8M-0.6 -2.8L-3 2.8';

// A battered old sword: a thin chipped blade, rust, a frayed wrap.
const RUSTY_BLADE = 'M3 -1.8L14 -2.2L15 -1.2L16.4 -2.4L27 -2.6L28.4 -1.6L30 -2.8L36 -1.6L37.4 0.4L30 1.4L22 1.2L21 2.2L19.6 1.2L3 1.8Z';

// ── the storm beast far off ──────────────────────────────────────────────────
// A towering mass of dark cloud, its base on the ground (the origin), a horned head reaching left.
const BEAST =
  'M-60 0Q-76 -12 -64 -28Q-78 -46 -58 -58Q-64 -74 -50 -80Q-62 -98 -84 -110L-128 -112L-112 -122L-136 -138Q-112 -150 -86 -152' +
  'Q-70 -150 -62 -138Q-50 -120 -36 -112Q-24 -132 -2 -122Q16 -136 34 -120Q54 -126 60 -104Q80 -98 74 -76Q92 -62 78 -44Q92 -26 80 -12Q86 0 72 0Z';
const BEAST_BILLOWS = 'M-44 -60Q-30 -70 -14 -64M-10 -100Q6 -110 22 -100M30 -80Q46 -90 60 -78M-40 -30Q-24 -40 -6 -32M20 -46Q36 -56 52 -44M-56 -10Q-40 -18 -24 -10M10 -16Q28 -24 44 -14M-70 -122Q-60 -112 -58 -98';
const BEAST_MOUTH = 'M-84 -110L-128 -112L-112 -122L-136 -138L-100 -134Q-92 -122 -84 -110Z';
const BEAST_HORNS = 'M-82 -150Q-80 -170 -62 -182Q-70 -166 -70 -148Z' + 'M-70 -146Q-58 -164 -38 -168Q-50 -156 -58 -140Z';
const BEAST_TEETH = 'M-124 -136L-121 -131L-118 -135L-115 -130L-112 -134M-122 -113L-119 -117L-116 -113L-113 -117';

// ── a twister drilling along +x, tail at the origin, head at 100 ─────────────
// Two ribbons of light wound round its axis, read from the side as waves that
// narrow to the tail: drawn in three phases to cycle, so the twist travels.
const spiralRadius = (x: number): number => (x < 86 ? 5 + 17 * Math.sin((x / 86) * (Math.PI / 2)) : 22 * Math.sqrt(Math.max(0, 1 - ((x - 86) / 14) ** 2)));
const spiralBody = (): string => {
  let top = 'M0 -5';
  let bottom = '';
  for (let x = 4; x <= 100; x += 4) top += `L${x} ${r2(-spiralRadius(x))}`;
  for (let x = 100; x >= 0; x -= 4) bottom += `L${x} ${r2(spiralRadius(x))}`;
  return top + bottom + 'Z';
};
const ribbon = (phase: number): string => {
  let d = '';
  for (let x = 0; x <= 96; x += 2) {
    const y = spiralRadius(x) * 0.92 * Math.sin((x / 19) * Math.PI * 2 + phase);
    d += `${x === 0 ? 'M' : 'L'}${x} ${r2(y)}`;
  }
  return d;
};
const SPIRAL = spiralBody();

const spiral = (phase: number): Shape[] => [
  { d: ellipse(54, 0, 58, 34), fill: 'softGold', opacity: 0.7 },
  { d: SPIRAL, fill: 'softPurple' },
  { d: 'M0 -4Q50 -10 94 -9Q100 0 94 9Q50 10 0 4Z', fill: 'beamPurple' },
  { d: ribbon(phase + Math.PI), stroke: 'fxPurple', width: 4.4, opacity: 0.85 },
  { d: ribbon(phase + Math.PI), stroke: 'fxPink', width: 1.2, opacity: 0.8 },
  { d: ribbon(phase), stroke: 'fxOrange', width: 7, opacity: 0.35 },
  { d: ribbon(phase), stroke: 'fxGold', width: 4.2 },
  { d: ribbon(phase), stroke: 'fxWhite', width: 1.4 },
  { d: ribbon(phase + Math.PI / 2), stroke: 'fxGold', width: 1.6, opacity: 0.55 },
  { d: SPIRAL, stroke: 'fxGold', width: 1.2, opacity: 0.55 },
  { d: ellipse(90, 0, 14, 20), fill: 'glowWhite' },
  { d: 'M82 -20Q104 -12 104 0Q104 12 82 20', stroke: 'fxWhite', width: 1.8, opacity: 0.85 },
  { d: 'M88 -12Q98 -6 96 2M84 10Q94 8 96 2', stroke: 'fxGold', width: 1.4, opacity: 0.9 },
];

// A whirlpool of wind and dark energy round the blade.
const whirlArms = (count: number, turn: number, reach: number): string => {
  let d = '';
  for (let i = 0; i < count; i++) {
    const start = (i / count) * Math.PI * 2 + turn;
    d += `M${r2(4 * Math.cos(start))} ${r2(4 * Math.sin(start))}`;
    for (let s = 1; s <= 8; s++) {
      const t = s / 8;
      const a = start + t * 2.6;
      const r = 4 + reach * t;
      d += `L${r2(r * Math.cos(a))} ${r2(r * Math.sin(a))}`;
    }
  }
  return d;
};
const WHIRL_GOLD = whirlArms(4, 0, 38);
const WHIRL_PURPLE = whirlArms(4, Math.PI / 4, 34);

// ── the crystal blade and its spears ─────────────────────────────────────────
const CRYSTAL_CROWN = 'M12 -5L15 -13L19 -6L24 -16L28 -7L34 -18L38 -8L45 -19L49 -9L56 -20L60 -10L68 -24L71 -12L76 -19Q70 -10 58 -9Q34 -8.6 9 -5.6Z';
const CRYSTAL_FACETS = 'M15 -13L18 2L24 -16L27 6M34 -18L36 8M45 -19L46 10M56 -20L55 10M68 -24L64 6M9 7L28 -2L46 10L60 -4L72 0';
const SPEAR = 'M0 0L7 -3.6L31 -2.6L40 0L31 2.6L7 3.6Z';
const SPEAR_TOP = 'M0 0L7 -3.6L31 -2.6L40 0Z';

/** A rounded lump of rock: corners jittered round an ellipse. */
const blob = (cx: number, cy: number, rx: number, ry: number, seed: number): string => {
  let d = '';
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.86 + 0.18 * noise(i, seed);
    d += `${i === 0 ? 'M' : 'L'}${r2(cx + rx * k * Math.cos(a))} ${r2(cy + ry * k * Math.sin(a))}`;
  }
  return d + 'Z';
};
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [-44, -16, 21, 17], [-12, -18, 23, 19], [20, -17, 22, 18], [48, -14, 17, 15],
  [-28, -47, 21, 17], [4, -49, 22, 18], [34, -45, 19, 16], [-12, -76, 18, 15], [18, -76, 17, 14],
];
const WALL = ROCKS.map(([x, y, rx, ry], i) => blob(x, y, rx, ry, i + 3)).join('');
const WALL_SHADE = ROCKS.map(([x, y, rx, ry], i) => blob(x + rx * 0.22, y + ry * 0.26, rx * 0.72, ry * 0.66, i + 3)).join('');
const WALL_LIGHT = ROCKS.map(([x, y, rx, ry]) => `M${r2(x - rx * 0.6)} ${r2(y - ry * 0.3)}Q${r2(x - rx * 0.3)} ${r2(y - ry * 0.8)} ${r2(x + rx * 0.1)} ${r2(y - ry * 0.75)}`).join('');
const WALL_CRACKS = 'M-46 -28L-40 -18L-46 -10L-38 -2M-12 -34L-6 -22L-14 -14L-8 -4M22 -30L28 -20L20 -10M-28 -62L-22 -52L-28 -42M6 -64L12 -54L4 -44L10 -36M-12 -88L-6 -78L-12 -70M18 -86L24 -76';

// ── the monk and the slayer ──────────────────────────────────────────────────
const MONK_ROBE = 'M-24.6 8.6L-10 12L0 21L10 12L24.6 8.6A26 26 0 0 1 -24.6 8.6Z';
const MONK_KESA = 'M-24.6 8.6Q-19 7.4 -13 11.4L-1 25.8Q-8 25.6 -14 23.4Q-21 19.6 -24.6 8.6Z';
const STAFF_TOP = 'M0 -40Q-9.4 -45 -8 -55Q-5.4 -63.6 0 -66Q5.4 -63.6 8 -55Q9.4 -45 0 -40Z';
const STAFF_RINGS = circle(-9.4, -47, 2.6) + circle(-10.2, -53.6, 2.6) + circle(9.4, -47, 2.6) + circle(10.2, -53.6, 2.6);
const BEADS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return circle(r2(7.2 * Math.cos(a)), r2(5.4 * Math.sin(a)), 1.5);
}).join('');

// The slayer pal, at the avatar's own size, facing left: a giant bone boomerang across its back, a high ponytail.
const PAL_BOOMERANG = 'M10 -44Q34 -40 40 -14Q44 12 30 34L22 30Q32 10 28 -10Q24 -30 6 -36Z';
const PAL_BOOMERANG_SHADE = 'M24 -28Q36 -12 30 14L24 12Q28 -8 18 -24Z';
const PAL_TAIL = 'M8 -24Q16 -34 26 -30Q34 -24 34 -8Q33 4 38 12Q28 8 26 -4Q24 -18 14 -20Z';
const PAL_RIBBON = 'M7 -26L13 -30L12 -21Z';
const PAL_HAIR = 'M-25.6 -6Q-27 -22 -14 -27.8Q0 -32.4 14 -27.8Q26 -22 25.6 -6L22 -14L18 -9L14 -18L9 -10L4 -19L-1 -11L-6 -19L-11 -10L-16 -18L-20 -8L-23.6 -14Z';
const PAL_SUIT = 'M-23 12.4Q0 17 23 12.4A26 26 0 0 1 -23 12.4Z';
const PAL_ARMOUR = 'M-20 14.6Q-12 16.4 -4 16.6L-6 24Q-14 22.6 -18 20Z' + 'M20 14.6Q12 16.4 4 16.6L6 24Q14 22.6 18 20Z';
// A big open palm, fingers spread up, palm at the origin.
const PALM =
  'M-7 6Q-9 -2 -8 -6L-9.4 -16Q-9.4 -18.4 -7.4 -18.4Q-5.6 -18.4 -5.4 -16L-4.4 -9L-4 -19.4Q-3.8 -21.6 -1.8 -21.6Q0.2 -21.6 0.2 -19.4L0.4 -9.4L1.6 -18.6' +
  'Q2 -20.6 4 -20.4Q5.8 -20 5.6 -18L4.6 -8.6L7.4 -14.6Q8.4 -16.4 10 -15.6Q11.6 -14.6 10.6 -12.6L7.6 -4Q11 -5 13 -2.6Q13.6 -1 12 0Q8 2 6.4 6Q0 9 -7 6Z';

/** The pal's body and gear, with a face of your choosing on top. */
const pal = (face: Shape[]): Shape[] => [
  { d: PAL_BOOMERANG, fill: 'fxWhite', stroke: 'outline', width: O },
  { d: PAL_BOOMERANG_SHADE, fill: 'woodLight', opacity: 0.8 },
  { d: PAL_TAIL, fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
  { d: PAL_RIBBON, fill: 'fxPink', stroke: 'outline', width: 1 },
  { d: circle(0, 0, 26), fill: 'shade', stroke: 'outline', width: 1.3 },
  { d: circle(-1.6, -1.8, 24), fill: 'body' },
  { d: PAL_SUIT, fill: 'fxBlack', stroke: 'outline', width: 1.2 },
  { d: PAL_ARMOUR, fill: 'fxPink', stroke: 'outline', width: 1 },
  { d: PAL_HAIR, fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
  ...face,
];

// ── the old flea ─────────────────────────────────────────────────────────────
// Feet at the origin, about 21 tall: a robe, a bald dome with a topknot, a big nose, four little arms.
const FLEA_ROBE = 'M-4.6 -1Q-5.4 -6 -3.6 -9.4L3.6 -9.4Q5.4 -6 4.6 -1Z';
const FLEA_ARMS = 'M-3.4 -8.4Q-7 -10 -8.2 -12.6M3.4 -8.4Q7 -10 8.2 -12.6M-4 -5.4Q-7.4 -5 -8.4 -2.6M4 -5.4Q7.4 -5 8.4 -2.6';
const FLEA_SIP_ARMS = 'M-3.6 -8Q-7 -9 -8 -12.4M3.4 -8.4Q0 -12 -4 -12.6M-4 -5.4Q-7.4 -5 -8.4 -2.6M4 -5.4Q2 -9 -3 -9.6';
const FLEA_LEGS = 'M-2 -1L-2.6 0.4L-4.4 0.6M2 -1L2.6 0.4L4.4 0.6';

// ── the long night ───────────────────────────────────────────────────────────
const STAR_POINTS: readonly (readonly [number, number, number])[] = [
  [-180, -150, 1.4], [-140, -96, 1], [-108, -170, 1.8], [-70, -128, 1.1], [-36, -186, 1.3], [-10, -110, 0.9], [24, -156, 1.6], [58, -124, 1],
  [88, -180, 1.2], [118, -104, 1.4], [150, -160, 1], [182, -128, 1.7], [-160, -60, 0.9], [-90, -70, 1.2], [140, -64, 1], [70, -76, 0.8],
  [-50, -60, 0.8], [190, -84, 1], [-196, -110, 1.1], [100, -140, 0.8],
];
const STARS_A = STAR_POINTS.filter((_, i) => i % 2 === 0).map(([x, y, r]) => circle(x, y, r)).join('');
const STARS_B = STAR_POINTS.filter((_, i) => i % 2 === 1).map(([x, y, r]) => circle(x, y, r)).join('');
const TWINKLES = [[-108, -170], [24, -156], [182, -128], [-70, -128], [118, -104]].map(([x, y]) => star(4, 5.4, 1, -90, x, y)).join('');
const CRESCENT = 'M2 -14A14 14 0 1 0 2 14A11 11 0 1 1 2 -14Z';
const CRESCENT_THIN = 'M5 -14A14 14 0 1 0 5 14A12.6 12.6 0 1 1 5 -14Z';
const TRUNK = 'M-10 0Q-16 2 -20 0Q-12 -6 -9 -20L-8 -76Q-18 -86 -28 -88Q-16 -92 -6 -84L-4 -100L4 -100L5 -86Q16 -96 26 -94Q14 -88 7 -76L9 -20Q12 -6 20 0Q16 2 10 0Z';
const CANOPY = 'M-58 -96Q-70 -118 -50 -128Q-50 -152 -24 -152Q-12 -172 10 -162Q32 -172 44 -150Q68 -148 62 -124Q78 -110 60 -94Q40 -84 20 -92Q0 -84 -20 -92Q-42 -84 -58 -96Z';
const HUDDLE = 'M-26.4 2Q-20 -6 -12 3Q0 7 12 3Q20 -6 26.4 2Q28 18 22 26Q0 30 -22 26Q-28 18 -26.4 2Z';

// ── the lord and the great hound ─────────────────────────────────────────────
const MOON_MARK = 'M-4.6 -22.6Q-4 -17.4 0 -16.4Q4 -17.4 4.6 -22.6Q2.6 -19.4 0 -19.2Q-2.6 -19.4 -4.6 -22.6Z';
const STRIPES =
  'M16.4 1.4L24.4 -0.8L24.6 1.6L16.8 3.6Z' + 'M16.8 6.4L24.6 4.8L24.6 7.2L17.2 8.6Z' + 'M-16.4 1.4L-24.4 -0.8L-24.6 1.6L-16.8 3.6Z' + 'M-16.8 6.4L-24.6 4.8L-24.6 7.2L-17.2 8.6Z';
const BOA_FRONT = 'M-27 -8Q-22 -12 -17 -7Q-13 -1 -15 6Q-12 12 -16 18Q-16 25 -22 26Q-27 22 -28 16Q-31 10 -28 4Q-31 -2 -27 -8Z';
const BOA_LINES = 'M-23 -6Q-19 -2 -20 3M-22 8Q-18 12 -19 17M-25 18Q-22 21 -21 24';
const boaTrail = (swing: number): string =>
  `M-22 -8Q${-40 - swing} -6 ${-46 - swing} 8Q${-52 - swing * 1.4} 20 ${-62 - swing * 1.8} 24Q${-66 - swing * 1.8} 20 ${-60 - swing * 1.6} 16` +
  `Q${-58 - swing * 1.6} 22 ${-50 - swing * 1.2} 24Q${-42 - swing} 18 ${-38 - swing * 0.8} 10Q-30 0 -20 2Z`;
// The hound, side on, facing right, its paws on the ground (the origin), about 140 tall at the back.
const HOUND_BODY =
  'M-96 -112Q-30 -136 30 -128Q52 -130 62 -140L84 -108Q98 -82 84 -62Q80 -40 82 -20Q86 -4 92 0L62 0Q62 -30 56 -44Q10 -46 -30 -44' +
  'Q-44 -44 -50 -36Q-46 -14 -38 0L-66 0Q-70 -20 -84 -40Q-112 -58 -112 -86Q-112 -104 -96 -112Z';
const HOUND_FAR_LEGS = 'M44 -56Q50 -30 52 -2L30 0Q34 -26 28 -52Z' + 'M-62 -50Q-58 -24 -52 -2L-76 0Q-78 -24 -84 -46Z';
const HOUND_TAIL = 'M-104 -100Q-140 -100 -156 -130Q-166 -160 -146 -178Q-150 -158 -140 -148Q-150 -148 -150 -138Q-136 -126 -124 -122Q-116 -112 -96 -110Z';
const HOUND_RUFF = 'M36 -130L46 -118L52 -134L60 -116L70 -130L72 -112L86 -120L82 -102L96 -100L86 -88L94 -76L80 -72Q70 -96 46 -112Z';
const HOUND_SHADE = 'M-50 -36Q-30 -44 10 -46Q40 -46 56 -44L56 -56Q20 -60 -20 -58Q-60 -56 -84 -40Z';
const HOUND_FUR = 'M-80 -96Q-60 -104 -40 -100M-30 -112Q-10 -118 10 -114M-60 -80Q-40 -86 -20 -82M64 -40L70 -34M-96 -60L-100 -52M-142 -150Q-150 -150 -152 -160M84 -6L88 -12M-40 -6L-44 -12';
const HOUND_PAWS = 'M62 0L66 -6L70 0L74 -6L78 0L82 -6L86 0M-66 0L-62 -6L-58 0L-54 -6L-50 0L-46 -6L-42 0';
// The head: its origin at the top of the neck, the snout reaching right.
const HEAD = 'M-16 6Q-24 -14 -14 -34L-10 -56L2 -40Q12 -46 24 -44L40 -62L38 -36Q54 -30 76 -22Q84 -18 80 -10Q72 -4 56 -2L36 4Q16 14 -2 12Z';
const HEAD_JAW = 'M20 2Q40 -2 60 -4Q66 0 60 4Q40 8 20 8Z';
const HEAD_OPEN = 'M-16 6Q-24 -14 -14 -34L-10 -56L2 -40Q12 -46 24 -44L40 -62L38 -36Q54 -34 78 -34Q86 -30 82 -22Q70 -18 48 -12L36 -6Q16 14 -2 12Z';
const JAW_OPEN = 'M28 0Q48 4 68 18Q72 24 66 26Q44 22 22 10Z';
const MOUTH_OPEN = 'M36 -8Q60 -14 80 -24L68 18Q48 4 30 0Z';
const FANGS = 'M50 -3L52 6L55 -3.4M62 -4L63.6 4L66 -4.4M70 -5.6L71 0L73 -6';
const FANGS_OPEN = 'M56 -14L58 -2L61 -15M70 -19L71.6 -8L74 -20M48 6L52 -4L55 8M60 14L64 4L66 16';
const HEAD_EARS = 'M-10 -56L2 -40L-6 -36Z' + 'M40 -62L38 -36L30 -42Z';
const HEAD_STRIPES = 'M30 -14L46 -18L46 -15L31 -11Z' + 'M30 -6L46 -10L46 -7L32 -3Z';
const HEAD_MOON = 'M14 -40Q15 -33 20 -31.6Q25 -33 26 -40Q23 -35.4 20 -35.2Q17 -35.4 14 -40Z';
// The imp: feet at the origin, facing left, about 25 tall; a staff taller than him topped with two carved heads.
const IMP_ROBE = 'M-6 -1Q-7 -8 -5 -12L5 -12Q7 -8 6 -1Z';
const IMP_HEAD = 'M-8 -16Q-9 -24 -1 -25Q7 -25 6 -16Q5 -12 -2 -12Q-8 -12 -8 -16Z';
const IMP_BEAK = 'M-8 -18Q-12 -18 -12.6 -16Q-11 -14 -7 -15Z';
const STAFF2 = 'M8 2L9.4 -28';
const STAFF2_HEADS = circle(7.4, -31.6, 2.6) + circle(11.6, -31.6, 2.6);
const imp = (feet: string): Shape[] => [
  { d: feet, stroke: 'outline', width: 1.6 },
  { d: STAFF2, stroke: 'outline', width: 2.4 },
  { d: STAFF2, stroke: 'wood', width: 1.2 },
  { d: STAFF2_HEADS, fill: 'woodLight', stroke: 'outline', width: 0.8 },
  { d: 'M5 -33.6Q7.4 -36 10 -33.6', stroke: 'fxBlack', width: 1.6 },
  { d: IMP_ROBE, fill: 'fxBrown', stroke: 'outline', width: 1 },
  { d: 'M-5.4 -7H5.4', stroke: 'fxBlack', width: 1.4 },
  { d: IMP_HEAD, fill: 'fxGreen', stroke: 'outline', width: 1 },
  { d: IMP_BEAK, fill: 'fxGold', stroke: 'outline', width: 0.8 },
  { d: 'M-3 -24.6Q-1 -29 3 -27Q2 -25 1 -24.6Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.6 },
  { d: circle(-4.6, -19.4, 2.4) + circle(0.4, -19.6, 2.4), fill: 'fxGold', stroke: 'outline', width: 0.7 },
  { d: circle(-5.2, -19.4, 0.9) + circle(-0.2, -19.6, 0.9), fill: 'outline' },
  { d: 'M5 -10L8.6 -12', stroke: 'fxGreen', width: 2 },
];

// The blast's crackle: a wavy line along the bar.
const crackle = (seed: number, amp: number): string => {
  let d = 'M0 0';
  for (let x = 5; x <= 50; x += 5) d += `L${x} ${r2((noise(x, seed) - 0.5) * 2 * amp)}`;
  return d;
};

// A soft shock ring: a thin bright line inside two wide faint bands, so it has no hard edge.
const softRing = (paint: 'fxWhite' | 'fxGold' | 'fxRed' | 'fxGreen' | 'fxCyan' | 'fxPurple'): Shape[] => [
  { d: circle(0, 0, 30), stroke: paint, width: 12, opacity: 0.06 },
  { d: circle(0, 0, 30), stroke: paint, width: 7, opacity: 0.1 },
  { d: circle(0, 0, 30), stroke: paint, width: 3.6, opacity: 0.18 },
  { d: circle(0, 0, 30), stroke: paint, width: 1.4, opacity: 0.32 },
];

// The red mark of a slap: a palm with four long fingers and a thumb, spread.
const PRINT_PALM = ellipse(0, -1, 6.4, 5.8);
const PRINT_FINGERS =
  tilted(-5.6, -9.6, 1.5, 5, -14) + tilted(-2, -11.4, 1.55, 5.6, -5) + tilted(1.8, -11.2, 1.55, 5.4, 5) + tilted(5.2, -9, 1.45, 4.6, 16) + tilted(8.2, 0, 1.6, 4.4, 58);

const sprites = {
  /** White dog ears with pink insides, worn on top of the head (body coordinates). */
  p34Ears: [
    { d: EARS, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: EARS_SHADE, fill: 'fxGrey', opacity: 0.35 },
    { d: EARS_IN, fill: 'fxPink', opacity: 0.85 },
    { d: 'M-16 -24Q-17.6 -30 -17 -35M16 -24Q17.6 -30 17 -35', stroke: 'fxWhite', width: 1.1, opacity: 0.7 },
    { d: EARS, stroke: 'outline', width: O },
  ],
  /** Silver bangs over the brow and two locks framing the face, drawn over the body (body coordinates). */
  p34Fringe: [
    { d: FRINGE, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: FRINGE_SHADE, fill: 'fxGrey', opacity: 0.32 },
    { d: FRINGE_STRANDS, stroke: 'fxGrey', width: 1, opacity: 0.75 },
    { d: FRINGE_SHEEN, fill: 'fxWhite' },
    { d: FRINGE, stroke: 'outline', width: O },
  ],
  /** The same bangs gone black, a cold blue sheen and a pale rim so they hold on a dark page. */
  p34FringeDark: [
    { d: FRINGE, fill: 'fxBlack', stroke: 'fxGrey', width: O + 0.6 },
    { d: FRINGE, stroke: 'outline', width: 0.9 },
    { d: FRINGE_STRANDS, stroke: 'fxBlue', width: 1, opacity: 0.6 },
    { d: FRINGE_SHEEN, fill: 'fxBlue', opacity: 0.55 },
  ],
  /** The crown and upper locks of long silver hair, behind the head (body coordinates). */
  p34ManeTop: [
    { d: MANE_TOP, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: MANE_TOP, fill: 'fxGrey', opacity: 0.18 },
    { d: MANE_TOP_LINES, stroke: 'fxGrey', width: 1.1, opacity: 0.8 },
  ],
  p34ManeTopDark: [
    { d: MANE_TOP, fill: 'fxBlack', stroke: 'fxGrey', width: O + 0.6 },
    { d: MANE_TOP, stroke: 'outline', width: 0.9 },
    { d: MANE_TOP_LINES, stroke: 'fxBlue', width: 1.1, opacity: 0.7 },
  ],
  /** The long lower locks, flaring out to just above the ground (body coordinates). */
  p34ManeLow: [
    { d: MANE_LOW, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: MANE_LOW, fill: 'fxGrey', opacity: 0.22 },
    { d: MANE_LOW_LINES, stroke: 'fxGrey', width: 1.1, opacity: 0.8 },
  ],
  p34ManeLowDark: [
    { d: MANE_LOW, fill: 'fxBlack', stroke: 'fxGrey', width: O + 0.6 },
    { d: MANE_LOW, stroke: 'outline', width: 0.9 },
    { d: MANE_LOW_LINES, stroke: 'fxBlue', width: 1.1, opacity: 0.7 },
  ],
  /** A red robe over the bottom of the body: lapels crossed over a white under-collar (body coordinates). */
  p34Robe: [
    { d: ROBE, fill: 'fxRed', stroke: 'outline', width: O },
    { d: ROBE_SHADE, fill: 'fxBlack', opacity: 0.22 },
    { d: ROBE_COLLAR, fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: ROBE_FOLDS, stroke: 'outline', width: 1, opacity: 0.45 },
    { d: 'M-20 14.4Q-16 13.6 -13 13.4', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],

  /** The great fang of a sword, grip at the origin, blade out along +x, a ruff of white fur at the hilt. */
  p34Fang: [
    { d: FANG_HILT, fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: FANG_WRAP, stroke: 'woodLight', width: 0.9, opacity: 0.8 },
    { d: ellipse(1.6, 0, 2.2, 5.6), fill: 'metalShade', stroke: 'outline', width: 1.1 },
    { d: FANG_BLADE, fill: 'metal', stroke: 'outline', width: O },
    { d: FANG_BACK, fill: 'metalShade', opacity: 0.75 },
    { d: FANG_FULLER, stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: FANG_EDGE, stroke: 'fxWhite', width: 2.2, opacity: 0.95 },
    { d: 'M66 -6L73 -14', stroke: 'fxWhite', width: 1.4, opacity: 0.9 },
    { d: FANG_BLADE, stroke: 'outline', width: O },
    { d: FANG_RUFF, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: FANG_RUFF_LINES, stroke: 'fxGrey', width: 0.9, opacity: 0.8 },
  ],
  /** Light pouring off the fang: laid over it when the wind gathers. */
  p34FangGlow: [
    { d: ellipse(42, 2, 44, 20), fill: 'softGold', opacity: 0.9 },
    { d: FANG_BLADE, stroke: 'fxGold', width: 3.4, opacity: 0.8 },
    { d: FANG_EDGE, stroke: 'fxWhite', width: 1.6 },
  ],
  /** A battered old sword: a thin chipped blade spotted with rust, grip at the origin. */
  p34Rusty: [
    { d: 'M-11 -2H1V2H-11Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-9 -2L-7 2M-6 -2L-4 2M-3 -2L-1 2', stroke: 'woodLight', width: 0.8, opacity: 0.6 },
    { d: 'M-10.6 2Q-12 5 -10 7M-8 2Q-8.6 4.6 -7 6', stroke: 'woodLight', width: 0.7, opacity: 0.7 },
    { d: ellipse(1.6, 0, 1.6, 4), fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: RUSTY_BLADE, fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: 'M5 -0.6L34 -0.4', stroke: 'metal', width: 0.8, opacity: 0.7 },
    { d: circle(9, 0.2, 1) + circle(18, -0.8, 1.2) + circle(25, 0.6, 0.9) + circle(32, -0.4, 0.8), fill: 'fxBrown', opacity: 0.9 },
    { d: circle(13, 0.8, 0.6) + circle(29, 0.4, 0.6), fill: 'fxOrange', opacity: 0.6 },
  ],

  /** A towering beast of dark storm cloud, its base on the ground (the origin), its horned head reaching left. */
  p34Beast: [
    { d: ellipse(-20, -80, 120, 100), fill: 'softPurple', opacity: 0.8 },
    { d: ellipse(4, 0, 90, 7), fill: 'fxBlack', opacity: 0.35 },
    { d: BEAST, fill: 'fxBlack', opacity: 0.94 },
    { d: BEAST, fill: 'fxPurple', opacity: 0.16 },
    { d: BEAST_HORNS, fill: 'fxBlack', stroke: 'fxPurple', width: 1.8 },
    { d: BEAST_BILLOWS, stroke: 'fxPurple', width: 2.2, opacity: 0.75 },
    { d: BEAST_MOUTH, fill: 'fxPurple', opacity: 0.55 },
    { d: BEAST_TEETH, stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
    { d: BEAST, stroke: 'fxPurple', width: 2.8 },
    { d: BEAST, stroke: 'fxPink', width: 0.9, opacity: 0.6 },
    { d: ellipse(-94, -140, 10, 6), fill: 'glowRed' },
    { d: 'M-102 -142L-88 -140L-92 -137Z', fill: 'fxRed', stroke: 'fxGold', width: 0.6 },
    { d: 'M-12 -60L-4 -48L-10 -44L-2 -30M30 -96L38 -86L32 -82M50 -40L56 -30L50 -26', stroke: 'fxPink', width: 1.3, opacity: 0.75 },
  ],
  /** Dark power gathering in the beast's open maw. */
  p34Maw: [
    { d: circle(0, 0, 26), fill: 'glowPurple' },
    { d: circle(0, 0, 11), fill: 'glowBlack' },
    { d: star(8, 15, 5), stroke: 'fxPink', width: 1, opacity: 0.8 },
  ],
  /** A blast of dark power, one unit (50) long along +x: a black heart, purple rims, crackling. Stretch with `sx`. */
  p34BlastA: [
    { d: 'M0 -24H50V24H0Z', fill: 'softPurple', opacity: 0.9 },
    { d: 'M0 -15H50V15H0Z', fill: 'beamBlack' },
    { d: 'M0 -15H50V-10H0Z' + 'M0 10H50V15H0Z', fill: 'fxPurple', opacity: 0.45 },
    { d: crackle(1, 7), stroke: 'fxPink', width: 1.2, opacity: 0.85 },
    { d: crackle(2, 9), stroke: 'fxPurple', width: 1.8, opacity: 0.7 },
  ],
  p34BlastB: [
    { d: 'M0 -26H50V26H0Z', fill: 'softPurple', opacity: 0.9 },
    { d: 'M0 -14H50V14H0Z', fill: 'beamBlack' },
    { d: 'M0 -14H50V-9H0Z' + 'M0 9H50V14H0Z', fill: 'fxPurple', opacity: 0.45 },
    { d: crackle(3, 7), stroke: 'fxPink', width: 1.2, opacity: 0.85 },
    { d: crackle(4, 9), stroke: 'fxPurple', width: 1.8, opacity: 0.7 },
  ],
  /** The roiling head of the blast, where it meets something. */
  p34BlastHead: [
    { d: circle(0, 0, 34), fill: 'softPurple' },
    { d: circle(0, 0, 22), fill: 'glowBlack' },
    { d: star(11, 26, 12, -80), fill: 'fxPurple', opacity: 0.45 },
    { d: star(9, 22, 9, -70), stroke: 'fxPink', width: 1.2, opacity: 0.8 },
    { d: circle(0, 0, 6), fill: 'fxBlack', stroke: 'fxPurple', width: 1 },
  ],
  /** A twister of golden wind wrapped round dark purple, drilling along +x: two phases to flick between. */
  p34SpiralA: spiral(0),
  p34SpiralB: spiral((Math.PI * 2) / 3),
  p34SpiralC: spiral((Math.PI * 4) / 3),
  /** A whirlpool of golden wind and dark purple, spun round the blade. Turn it with `rot`. */
  p34Whirl: [
    { d: circle(0, 0, 44), fill: 'softGold', opacity: 0.6 },
    { d: circle(0, 0, 20), fill: 'glowPurple', opacity: 0.9 },
    { d: WHIRL_PURPLE, stroke: 'fxPurple', width: 5, opacity: 0.7 },
    { d: WHIRL_PURPLE, stroke: 'fxPink', width: 1.4, opacity: 0.8 },
    { d: WHIRL_GOLD, stroke: 'fxOrange', width: 6, opacity: 0.35 },
    { d: WHIRL_GOLD, stroke: 'fxGold', width: 3.4 },
    { d: WHIRL_GOLD, stroke: 'fxWhite', width: 1.2 },
  ],
  /** The trail of the upward cut: a crescent from low in front up over the head. Origin at the grip. */
  p34Smear: [
    { d: 'M60 30A67 67 0 0 0 -24 -62L-16 -48A52 52 0 0 1 46 22Z', fill: 'softGold', opacity: 0.9 },
    { d: 'M64 24A68 68 0 0 0 -20 -64L-17 -58A62 62 0 0 1 58 22Z', fill: 'fxGold', opacity: 0.7 },
    { d: 'M66 20A69 69 0 0 0 -14 -66L-13 -63A66 66 0 0 1 63 19Z', fill: 'fxWhite' },
  ],
  /** A torn scrap of the beast's dark cloud, flung off when it bursts. */
  p34CloudBit: [
    { d: 'M-11 5C-16.5 5 -16.5 -2.4 -11 -2.4C-12 -8.6 -3.6 -11.4 -0.6 -6.8C2.4 -12.4 10.8 -10.4 10.4 -3.6C15.6 -3.6 15.6 5 10.4 5Z', fill: 'fxBlack', opacity: 0.85 },
    { d: 'M-11 5C-16.5 5 -16.5 -2.4 -11 -2.4C-12 -8.6 -3.6 -11.4 -0.6 -6.8C2.4 -12.4 10.8 -10.4 10.4 -3.6C15.6 -3.6 15.6 5 10.4 5Z', stroke: 'fxPurple', width: 1.4 },
  ],

  // ── the crystal blade ──────────────────────────────────────────────────────
  /** The fang turned to crystal: the same broad blade, faceted pale blue-white, a crown of crystal points along its back. */
  p34FangDiamond: [
    { d: FANG_HILT, fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: FANG_WRAP, stroke: 'woodLight', width: 0.9, opacity: 0.8 },
    { d: ellipse(1.6, 0, 2.2, 5.6), fill: 'metalShade', stroke: 'outline', width: 1.1 },
    { d: ellipse(44, -4, 44, 24), fill: 'softCyan', opacity: 0.8 },
    { d: CRYSTAL_CROWN, fill: 'fxCyan', stroke: 'fxBlue', width: 1.2 },
    { d: FANG_BLADE, fill: 'fxWhite', stroke: 'fxBlue', width: O },
    { d: FANG_BLADE, fill: 'fxCyan', opacity: 0.45 },
    { d: FANG_BACK, fill: 'fxBlue', opacity: 0.3 },
    { d: CRYSTAL_FACETS, stroke: 'fxBlue', width: 0.9, opacity: 0.7 },
    { d: FANG_EDGE, stroke: 'fxWhite', width: 2.4 },
    { d: 'M24 -16L26 -10M45 -19L46 -12M68 -24L68 -16', stroke: 'fxWhite', width: 1.4 },
    { d: FANG_RUFF, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: FANG_RUFF_LINES, stroke: 'fxGrey', width: 0.9, opacity: 0.8 },
  ],
  /** A long spear of crystal, tail at the origin, point at 40 along +x. */
  p34Spear: [
    { d: ellipse(22, 0, 24, 7), fill: 'softCyan', opacity: 0.8 },
    { d: SPEAR, fill: 'fxCyan', stroke: 'fxBlue', width: 1.1 },
    { d: SPEAR_TOP, fill: 'fxWhite', opacity: 0.75 },
    { d: 'M7 -3.6L7 3.6M31 -2.6L31 2.6', stroke: 'fxBlue', width: 0.7, opacity: 0.7 },
    { d: 'M9 -0.4L36 -0.2', stroke: 'fxWhite', width: 0.9 },
  ],
  /** A wall of boulders piled on the ground (the origin), about 95 tall. */
  p34Wall: [
    { d: ellipse(2, 0, 70, 6), fill: 'fxBlack', opacity: 0.3 },
    { d: WALL, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: WALL, fill: 'fxBrown', opacity: 0.28 },
    { d: WALL_SHADE, fill: 'fxBlack', opacity: 0.22 },
    { d: WALL_LIGHT, stroke: 'fxWhite', width: 1.8, opacity: 0.5 },
    { d: WALL, stroke: 'outline', width: O },
  ],
  /** Cracks spreading through the wall, laid over it. */
  p34WallCracks: [
    { d: WALL_CRACKS, stroke: 'outline', width: 1.6 },
    { d: WALL_CRACKS, stroke: 'fxCyan', width: 0.6, opacity: 0.8 },
  ],
  /** A lump on its head, where the shard came down. */
  p34Bump: [
    { d: 'M-7 1Q-7 -9 0 -9.6Q7 -9 7 1Z', fill: 'fxPink', stroke: 'outline', width: 1.3 },
    { d: 'M-3.6 -5Q-2 -7.4 0.6 -7.4', stroke: 'fxWhite', width: 1.3, opacity: 0.85 },
  ],

  // ── the monk and the slayer ────────────────────────────────────────────────
  /** A black robe under a purple stole draped from one shoulder, worn on the body (body coordinates). */
  p34MonkRobe: [
    { d: MONK_ROBE, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: MONK_ROBE, stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
    { d: 'M-10 12L0 21L10 12L7.6 12.4L0 18.4L-7.6 12.4Z', fill: 'fxWhite', stroke: 'outline', width: 0.9 },
    { d: MONK_KESA, fill: 'fxPurple', stroke: 'outline', width: 1.2 },
    { d: 'M-19 12L-9 23.6M-22.4 13.6L-14 22.6', stroke: 'fxPink', width: 0.8, opacity: 0.6 },
    { d: circle(-13, 12.4, 1.6), fill: 'fxGold', stroke: 'outline', width: 0.7 },
    { d: 'M-24 10Q-20 9 -15 12', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
  ],
  /** A monk's staff, gripped at the origin: a wooden shaft, a pointed loop of metal at the top hung with rings. */
  p34Staff: [
    { d: 'M-1.4 30H1.4V-40H-1.4Z', fill: 'wood', stroke: 'outline', width: 1.1 },
    { d: 'M0.4 28V-38', stroke: 'woodLight', width: 0.8, opacity: 0.7 },
    { d: STAFF_TOP, stroke: 'outline', width: 4 },
    { d: STAFF_TOP, stroke: 'fxGold', width: 2.2 },
    { d: 'M0 -66L0 -72', stroke: 'fxGold', width: 2.2 },
    { d: 'M0 -42V-62', stroke: 'fxGold', width: 1.4 },
    { d: STAFF_RINGS, stroke: 'outline', width: 2.8 },
    { d: STAFF_RINGS, stroke: 'fxGold', width: 1.4 },
    { d: 'M-2 -41H2', stroke: 'fxGold', width: 2.4 },
  ],
  /** Prayer beads wound round a hand, a tassel hanging: centred on the hand. */
  p34Beads: [
    { d: BEADS, fill: 'fxPurple', stroke: 'outline', width: 0.8 },
    { d: BEADS, fill: 'fxBlack', opacity: 0.3 },
    { d: 'M0 5.4L1 11M-1 11.4L3 11.4L2.4 14L-0.4 14Z', fill: 'fxPurple', stroke: 'fxPurple', width: 1 },
  ],
  /** The slayer pal, the avatar's size, facing left: calm, pink shadow on its lids. */
  p34Pal: pal([
    { d: 'M-19 -10Q-15.4 -12.6 -11.8 -10M-0.8 -10Q2.6 -12.6 6 -10', stroke: 'fxPink', width: 2 },
    { d: 'M-15.4 -8V3M2.6 -8V3', stroke: 'eye', width: 7 },
    { d: circle(-16.4, -5.6, 1.6) + circle(1.6, -5.6, 1.6), fill: 'paper' },
  ]),
  /** The pal, cross: eyes narrowed to angry slashes, a vein. */
  p34PalCross: pal([
    { d: 'M-20 -6L-11 -2M7 -6L-2 -2', stroke: 'eye', width: 4.4 },
    { d: 'M-12 8Q-7 5 -2 8', stroke: 'eye', width: 1.8 },
    { d: 'M12 -20L16 -16M16 -20L12 -16M14 -21.4V-14.6', stroke: 'fxRed', width: 1.8 },
  ]),
  /** The pal, turned away in a huff, eyes shut. */
  p34PalHuff: pal([
    { d: 'M-19 -2Q-15 -5 -11 -2M-1 -2Q3 -5 7 -2', stroke: 'eye', width: 3 },
    { d: 'M-8 9Q-5 7 -2 9', stroke: 'eye', width: 1.6 },
  ]),
  /** A big open palm, fingers up, mid-swing (the palm at the origin). */
  p34Palm: [
    { d: PALM, fill: 'body', stroke: 'outline', width: O },
    { d: 'M-4.4 -9L-4 -3M0.4 -9.4L0.6 -3M4.6 -8.6L3.6 -3', stroke: 'outline', width: 0.8, opacity: 0.4 },
    { d: 'M-6 2Q0 5 5 2', stroke: 'paper', width: 1, opacity: 0.4 },
  ],
  /** The red mark of a palm and five fingers, glowing faintly on a cheek. */
  p34Print: [
    { d: ellipse(1, -4, 15, 15), fill: 'softRed', opacity: 0.32 },
    { d: PRINT_PALM + PRINT_FINGERS, fill: 'fxRed', opacity: 0.88 },
    { d: PRINT_PALM + PRINT_FINGERS, stroke: 'fxRed', width: 0.7 },
    { d: 'M-3 -2Q0 0 3 -2M-4 2Q0 3.4 4 2', stroke: 'fxPink', width: 0.7, opacity: 0.6 },
  ],
  /** Soft shock rings, one per colour: a beat after a hit, with no hard edge. */
  p34Ring: softRing('fxWhite'),
  p34RingGold: softRing('fxGold'),
  p34RingRed: softRing('fxRed'),
  p34RingGreen: softRing('fxGreen'),
  p34RingCyan: softRing('fxCyan'),
  p34RingPurple: softRing('fxPurple'),
  /** A small soft burst where something is squashed: a pale glow and a few short red ticks. */
  p34Squish: [
    { d: circle(0, 0, 16), fill: 'softWhite', opacity: 0.4 },
    { d: circle(0, 0, 10), fill: 'softRed', opacity: 0.35 },
    { d: circle(0, 0, 4), fill: 'glowWhite' },
    { d: 'M0 -7L0 -12M6 -4L10 -7M6 4L10 7M-6 4L-10 7M-6 -4L-10 -7', stroke: 'fxRed', width: 1.4, opacity: 0.7 },
  ],
  /** The burst of a slap landing: a white star ringed with red. */
  p34Smack: [
    { d: star(12, 22, 8), fill: 'fxRed', opacity: 0.6 },
    { d: star(12, 18, 7, -75), fill: 'fxWhite', stroke: 'fxRed', width: 1.2 },
    { d: circle(0, 0, 5), fill: 'glowWhite' },
  ],

  // ── the old flea ───────────────────────────────────────────────────────────
  /** The old flea standing, feet at the origin: little robe, bald dome and topknot, big nose, four arms. */
  p34Flea: [
    { d: FLEA_LEGS, stroke: 'outline', width: 0.9 },
    { d: FLEA_ARMS, stroke: 'outline', width: 1.8 },
    { d: FLEA_ARMS, stroke: 'woodLight', width: 0.9 },
    { d: FLEA_ROBE, fill: 'fxBlue', stroke: 'outline', width: 0.9 },
    { d: 'M-3.6 -9.4L0 -5L3.6 -9.4M-4.6 -3H4.6', stroke: 'fxWhite', width: 0.6, opacity: 0.8 },
    { d: circle(0, -13.6, 4.6), fill: 'woodLight', stroke: 'outline', width: 0.9 },
    { d: 'M-0.6 -18.4Q0 -21.4 2.4 -20.6Q1.6 -19 0.8 -18.2Z', fill: 'fxGrey', stroke: 'outline', width: 0.6 },
    { d: circle(-3.4, -12.2, 2.2), fill: 'wood', stroke: 'outline', width: 0.8 },
    { d: circle(-0.4, -14.6, 0.7) + circle(2.2, -14.6, 0.7), fill: 'outline' },
    { d: 'M-1.4 -10.4Q0.6 -9.4 2.4 -10.6', stroke: 'fxGrey', width: 0.7 },
    { d: 'M-2.4 -16.6Q-0.4 -18 2 -16.8', stroke: 'fxWhite', width: 0.6, opacity: 0.7 },
  ],
  /** Drinking: leaning in, its nose pressed to the skin, eyes shut in bliss. */
  p34FleaSip: [
    { d: FLEA_LEGS, stroke: 'outline', width: 0.9 },
    { d: FLEA_SIP_ARMS, stroke: 'outline', width: 1.8 },
    { d: FLEA_SIP_ARMS, stroke: 'woodLight', width: 0.9 },
    { d: FLEA_ROBE, fill: 'fxBlue', stroke: 'outline', width: 0.9 },
    { d: circle(-1.6, -13, 4.6), fill: 'woodLight', stroke: 'outline', width: 0.9 },
    { d: 'M-1.6 -17.8Q-1 -20.8 1.4 -20Q0.6 -18.4 -0.2 -17.6Z', fill: 'fxGrey', stroke: 'outline', width: 0.6 },
    { d: 'M-5 -12.4Q-8.4 -13 -9.6 -11.4Q-8.6 -9.6 -5 -10.4Z', fill: 'wood', stroke: 'outline', width: 0.8 },
    { d: 'M-3.4 -14.6Q-2.4 -15.6 -1.4 -14.6M0.2 -14.6Q1.2 -15.6 2.2 -14.6', stroke: 'outline', width: 0.7 },
    { d: circle(-0.6, -11.4, 1), fill: 'fxPink', opacity: 0.7 },
  ],
  /** Full: swollen into a round red ball, a tiny head on top, little arms and legs sticking out. */
  p34FleaFull: [
    { d: 'M-7.4 -4L-10 -2M7.4 -4L10 -2M-7 -10L-10 -12M7 -10L10 -12M-3 -0.6L-3.4 1M3 -0.6L3.4 1', stroke: 'outline', width: 1.2 },
    { d: circle(0, -7.6, 8), fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: circle(1.6, -6, 6), fill: 'fxBlack', opacity: 0.15 },
    { d: 'M-4.4 -12Q-1.4 -14.4 2 -13.4', stroke: 'fxWhite', width: 1.4, opacity: 0.85 },
    { d: circle(-0.4, -17, 3.4), fill: 'woodLight', stroke: 'outline', width: 0.8 },
    { d: circle(-3, -16, 1.6), fill: 'wood', stroke: 'outline', width: 0.6 },
    { d: 'M-1.4 -18Q-0.6 -18.8 0.2 -18M1 -18Q1.8 -18.8 2.6 -18', stroke: 'outline', width: 0.6 },
    { d: 'M0 -20.4Q0.6 -22.4 2.4 -21.8', stroke: 'fxGrey', width: 1 },
  ],
  /** Flattened paper-thin, seen face on: a cut-out of the flea, arms splayed, eyes spirals. Centred. */
  p34FleaFlat: [
    { d: 'M-10 -4L-15 -9M10 -4L15 -9M-10 1L-16 2M10 1L16 2M-4 8L-7 13M4 8L7 13', stroke: 'outline', width: 1.6 },
    { d: 'M-10 -4L-15 -9M10 -4L15 -9M-10 1L-16 2M10 1L16 2M-4 8L-7 13M4 8L7 13', stroke: 'woodLight', width: 0.7 },
    { d: 'M-10.6 -5Q-11.6 4 -8 9H8Q11.6 4 10.6 -5Z', fill: 'fxBlue', stroke: 'fxWhite', width: 1.4 },
    { d: 'M-10.6 -5Q-11.6 4 -8 9H8Q11.6 4 10.6 -5Z', stroke: 'outline', width: 0.6 },
    { d: 'M-6 -5L0 1L6 -5M-9 5H9', stroke: 'fxWhite', width: 0.6, opacity: 0.8 },
    { d: ellipse(0, -9, 9, 6.6), fill: 'woodLight', stroke: 'fxWhite', width: 1.4 },
    { d: ellipse(0, -9, 9, 6.6), stroke: 'outline', width: 0.6 },
    { d: 'M-0.6 -15.4Q0.4 -19 3.4 -18', stroke: 'fxGrey', width: 1.2 },
    { d: 'M-5.4 -10.4Q-3.8 -12 -2.6 -10.4Q-3.6 -9 -4.2 -10.2M2.6 -10.4Q4.2 -12 5.4 -10.4Q4.4 -9 3.8 -10.2', stroke: 'outline', width: 0.7 },
    { d: ellipse(0, -7, 2.6, 1.8), fill: 'wood', stroke: 'outline', width: 0.5 },
    { d: 'M-3 -4.6Q0 -3.4 3 -4.6', stroke: 'outline', width: 0.6 },
  ],
  /** Lying flat on the ground (the origin), seen edge on: a thin sheet with a face. */
  p34FleaLie: [
    { d: 'M-10 -1.2H10V0H-10Z', fill: 'fxBlue', stroke: 'outline', width: 0.7 },
    { d: ellipse(-10.4, -1, 3.4, 1.2), fill: 'woodLight', stroke: 'outline', width: 0.6 },
    { d: 'M-12 -3L-11 -1.6M-9 -3.4L-9 -2', stroke: 'outline', width: 0.6 },
  ],
  /** Bowing low, its hands together. */
  p34FleaBow: [
    { d: FLEA_LEGS, stroke: 'outline', width: 0.9 },
    { d: 'M-4.6 -1Q-6 -6 -4 -9L3 -7Q5 -4 4.6 -1Z', fill: 'fxBlue', stroke: 'outline', width: 0.9 },
    { d: 'M-4 -7Q-7 -6 -7.6 -4M-3.4 -5Q-6 -3 -7 -2M2 -6Q-1 -5 -6.4 -4.6M2.4 -4Q-1 -3 -6 -2.6', stroke: 'woodLight', width: 1 },
    { d: circle(-6, -9, 4.4), fill: 'woodLight', stroke: 'outline', width: 0.9 },
    { d: 'M-6 -13.4Q-6.6 -16.4 -4 -16', stroke: 'fxGrey', width: 1.1 },
    { d: circle(-8.6, -6.4, 2), fill: 'wood', stroke: 'outline', width: 0.7 },
    { d: 'M-7.6 -10Q-6.6 -11 -5.6 -10M-4.6 -10.4Q-3.6 -11.4 -2.6 -10.4', stroke: 'outline', width: 0.6 },
  ],
  /** Hopping off, a bundle on a stick over its shoulder. */
  p34FleaHop: [
    { d: 'M-2 -1L-4 1M2 -1L4 1.4', stroke: 'outline', width: 0.9 },
    { d: 'M-4 -6Q-7 -4 -8 -2M4 -6Q7 -4 8 -2M-3.4 -8.4Q-5 -11 -4 -13', stroke: 'outline', width: 1.6 },
    { d: 'M-4 -6Q-7 -4 -8 -2M4 -6Q7 -4 8 -2M-3.4 -8.4Q-5 -11 -4 -13', stroke: 'woodLight', width: 0.8 },
    { d: 'M-4 -13L-12 -22', stroke: 'wood', width: 1.2 },
    { d: circle(-13, -23.4, 3.8), fill: 'fxGreen', stroke: 'outline', width: 0.9 },
    { d: circle(-14, -24, 0.6) + circle(-12, -22.4, 0.6) + circle(-12, -25, 0.5), fill: 'fxWhite' },
    { d: 'M-15 -20.6L-16.6 -18.6M-11 -20.4L-9.4 -18.4', stroke: 'fxGreen', width: 1 },
    { d: FLEA_ROBE, fill: 'fxBlue', stroke: 'outline', width: 0.9 },
    { d: circle(0.6, -13.6, 4.6), fill: 'woodLight', stroke: 'outline', width: 0.9 },
    { d: 'M0 -18.4Q0.6 -21.4 3 -20.6Q2.2 -19 1.4 -18.2Z', fill: 'fxGrey', stroke: 'outline', width: 0.6 },
    { d: circle(4, -12.2, 2.2), fill: 'wood', stroke: 'outline', width: 0.8 },
    { d: circle(1, -14.6, 0.7) + circle(3.2, -14.6, 0.7), fill: 'outline' },
  ],

  // ── the long night ─────────────────────────────────────────────────────────
  /**
   * A night sky, soft at every edge and sized for a medium shot: centred well
   * above the body, fading out at the sides, the top and down to the ground.
   * Scale it by one over the zoom so it stays the same size in the picture.
   */
  p34Night: [
    { d: ellipse(0, -88, 84, 116), fill: 'softBlack', opacity: 0.9 },
    { d: ellipse(0, -100, 70, 96), fill: 'softBlue', opacity: 0.3 },
    { d: ellipse(-10, -70, 56, 60), fill: 'softPurple', opacity: 0.14 },
  ],
  /** Stars: half of them, to twinkle against the other half. */
  p34StarsA: [{ d: STARS_A, fill: 'fxWhite' }],
  p34StarsB: [{ d: STARS_B, fill: 'fxWhite', opacity: 0.85 }],
  p34Twinkles: [
    { d: TWINKLES, fill: 'fxWhite' },
    { d: TWINKLES, stroke: 'fxCyan', width: 0.6, opacity: 0.6 },
  ],
  /** A thin crescent moon with a pale glow, and a thinner one for the last of it. */
  p34Moon: [
    { d: circle(-4, 0, 26), fill: 'softGold', opacity: 0.55 },
    { d: CRESCENT, fill: 'fxWhite' },
    { d: CRESCENT, stroke: 'fxGold', width: 0.8, opacity: 0.7 },
  ],
  p34MoonThin: [
    { d: circle(-6, 0, 18), fill: 'softGold', opacity: 0.35 },
    { d: CRESCENT_THIN, fill: 'fxWhite' },
  ],
  /** A tree at night, its roots on the ground (the origin): trunk and dark crown, rim-lit by the sky. */
  p34Tree: [
    { d: ellipse(0, 0, 34, 4), fill: 'fxBlack', opacity: 0.35 },
    { d: CANOPY, fill: 'softGreen', opacity: 0.35 },
    { d: CANOPY, fill: 'fxBlack', opacity: 0.85 },
    { d: CANOPY, stroke: 'fxBlue', width: 1.6, opacity: 0.8 },
    { d: 'M-40 -120Q-26 -130 -12 -124M10 -146Q26 -150 36 -140M-20 -102Q0 -108 20 -100', stroke: 'fxBlue', width: 1.2, opacity: 0.6 },
    { d: TRUNK, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: TRUNK, fill: 'fxBlack', opacity: 0.45 },
    { d: 'M-6 -10L-5 -70M3 -30L4 -60', stroke: 'fxBlack', width: 1.2, opacity: 0.6 },
    { d: TRUNK, stroke: 'fxBlue', width: 0.8, opacity: 0.6 },
  ],
  /** Its red robe pulled up round it like a blanket, to just under its eyes (body coordinates). */
  p34Huddle: [
    { d: HUDDLE, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M2 28Q16 24 22 26Q28 18 26.4 2Q24 -2 20 -2Q24 10 16 22Q10 26 2 28Z', fill: 'fxBlack', opacity: 0.22 },
    { d: 'M-12 3Q0 7 12 3L10 6Q0 9.6 -10 6Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: 'M-18 8Q-16 16 -18 24M-6 12Q-4 18 -6 26M8 12Q10 18 8 26', stroke: 'outline', width: 1, opacity: 0.4 },
  ],
  /** The first light of dawn low on the ground, soft at every edge (the origin is its middle). */
  p34Dawn: [
    { d: ellipse(0, 0, 60, 30), fill: 'softOrange', opacity: 0.6 },
    { d: ellipse(4, 6, 38, 18), fill: 'softGold', opacity: 0.8 },
  ],
  /** A shaft of morning light, one unit (100) long along +x. */
  p34Ray: [
    { d: ellipse(55, 0, 50, 12), fill: 'softGold', opacity: 0.8 },
    { d: ellipse(62, 0, 36, 5), fill: 'softWhite', opacity: 0.7 },
  ],
  /** A soft green-white light where the great hound forms out of the mist and sinks back into it (feet at the origin). */
  p34HoundHaze: [
    { d: ellipse(0, -96, 150, 104), fill: 'softGreen', opacity: 0.55 },
    { d: ellipse(10, -100, 96, 72), fill: 'softWhite', opacity: 0.7 },
  ],

  // ── the lord and the great hound ───────────────────────────────────────────
  /** Worn in body coordinates: a crescent on its brow, two stripes on each cheek, white fur over its shoulder. */
  p34Lord: [
    { d: MOON_MARK, fill: 'fxBlue', stroke: 'fxWhite', width: 0.9 },
    { d: MOON_MARK, fill: 'fxPurple', opacity: 0.45 },
    { d: STRIPES, fill: 'fxPink', stroke: 'fxPurple', width: 0.6 },
    { d: BOA_FRONT, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: BOA_LINES, stroke: 'fxGrey', width: 1.1 },
  ],
  /** The long fur boa trailing from its shoulder, behind it: at rest and mid-flick. */
  p34BoaA: [
    { d: boaTrail(0), fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-34 2Q-40 10 -46 16M-42 12Q-48 18 -56 20', stroke: 'fxGrey', width: 1.1 },
  ],
  p34BoaB: [
    { d: boaTrail(10), fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-36 2Q-46 10 -54 16M-46 12Q-56 18 -68 20', stroke: 'fxGrey', width: 1.1 },
  ],
  /** Poison mist curling round: green-yellow, soft-edged. Turn it with `rot`. */
  p34Mist: [
    { d: ellipse(0, 0, 44, 30), fill: 'softGreen', opacity: 0.85 },
    { d: ellipse(14, -8, 26, 18), fill: 'softGold', opacity: 0.5 },
    { d: 'M-36 4Q-30 -20 0 -22Q26 -20 30 0M-24 14Q0 24 24 12M-10 -8Q4 -14 14 -4', stroke: 'fxGreen', width: 2.4, opacity: 0.7 },
    { d: 'M-36 4Q-30 -20 0 -22Q26 -20 30 0', stroke: 'fxGold', width: 0.8, opacity: 0.7 },
  ],
  /** A towering whirlwind of poison mist, its foot on the ground (the origin). */
  p34Cyclone: [
    { d: ellipse(0, -90, 70, 110), fill: 'softGreen', opacity: 0.8 },
    { d: 'M-14 0Q-20 -60 -50 -170Q0 -186 50 -170Q20 -60 14 0Z', fill: 'softGreen' },
    { d: 'M-18 -20Q10 -30 20 -24M-24 -56Q14 -70 28 -60M-34 -96Q20 -112 38 -98M-44 -136Q24 -154 48 -138M-48 -164Q20 -180 50 -168', stroke: 'fxGreen', width: 3.4, opacity: 0.75 },
    { d: 'M-18 -20Q10 -30 20 -24M-24 -56Q14 -70 28 -60M-34 -96Q20 -112 38 -98M-44 -136Q24 -154 48 -138', stroke: 'fxGold', width: 1.1, opacity: 0.8 },
    { d: 'M14 -40Q-10 -34 -20 -38M24 -80Q-12 -72 -30 -78M34 -120Q-14 -112 -40 -118', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** The great white hound's body, side on, facing right, paws on the ground (the origin); its head goes on at the neck. */
  p34HoundBody: [
    { d: ellipse(-10, 0, 120, 8), fill: 'fxBlack', opacity: 0.3 },
    { d: HOUND_FAR_LEGS, fill: 'fxWhite', stroke: 'outline', width: O + 0.4 },
    { d: HOUND_FAR_LEGS, fill: 'fxGrey', opacity: 0.45 },
    { d: HOUND_TAIL, fill: 'fxWhite', stroke: 'outline', width: O + 0.4 },
    { d: 'M-140 -148Q-146 -160 -146 -170M-128 -130Q-138 -134 -144 -140', stroke: 'fxGrey', width: 1.4 },
    { d: HOUND_BODY, fill: 'fxWhite', stroke: 'outline', width: O + 0.6 },
    { d: HOUND_SHADE, fill: 'fxGrey', opacity: 0.35 },
    { d: 'M-112 -86Q-108 -66 -84 -40Q-70 -20 -66 0L-60 0Q-70 -30 -96 -60Z', fill: 'fxGrey', opacity: 0.3 },
    { d: HOUND_FUR, stroke: 'fxGrey', width: 1.4, opacity: 0.85 },
    { d: HOUND_PAWS, stroke: 'outline', width: 1.2 },
    { d: HOUND_RUFF, fill: 'fxWhite', stroke: 'outline', width: O + 0.4 },
    { d: 'M52 -118Q60 -104 70 -96M66 -122Q74 -108 82 -98', stroke: 'fxGrey', width: 1.2 },
    { d: 'M70 -44L80 -48L80 -44L70 -40Z' + 'M-58 -32L-48 -36L-48 -32L-58 -28Z', fill: 'fxPink', stroke: 'fxPurple', width: 0.5 },
    { d: 'M-90 -108Q-40 -128 28 -122', stroke: 'fxWhite', width: 2, opacity: 0.9 },
  ],
  /** The hound's head, mouth shut over its fangs: red eye, crescent on the brow, stripes on the cheek. Origin at the top of the neck. */
  p34HoundHead: [
    { d: HEAD, fill: 'fxWhite', stroke: 'outline', width: O + 0.4 },
    { d: HEAD_EARS, fill: 'fxPink', opacity: 0.6 },
    { d: 'M-16 6Q-6 -6 20 2L36 4Q16 14 -2 12Z', fill: 'fxGrey', opacity: 0.4 },
    { d: HEAD_JAW, stroke: 'outline', width: 1.2 },
    { d: FANGS, fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: HEAD_STRIPES, fill: 'fxPink', stroke: 'fxPurple', width: 0.6 },
    { d: HEAD_MOON, fill: 'fxBlue', stroke: 'fxWhite', width: 0.8 },
    { d: ellipse(40, -26, 9, 6), fill: 'glowRed' },
    { d: 'M33 -27Q40 -32 47 -27Q40 -23 33 -27Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: circle(41.4, -27, 1.6), fill: 'fxCyan' },
    { d: circle(79, -16, 3), fill: 'outline' },
    { d: ellipse(60, 6, 6, 3), fill: 'glowGreen', opacity: 0.9 },
  ],
  /** The same head, jaws thrown open in a roar, green light in its throat. */
  p34HoundRoar: [
    { d: MOUTH_OPEN, fill: 'glowGreen' },
    { d: JAW_OPEN, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: HEAD_OPEN, fill: 'fxWhite', stroke: 'outline', width: O + 0.4 },
    { d: HEAD_EARS, fill: 'fxPink', opacity: 0.6 },
    { d: FANGS_OPEN, fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: HEAD_STRIPES, fill: 'fxPink', stroke: 'fxPurple', width: 0.6 },
    { d: HEAD_MOON, fill: 'fxBlue', stroke: 'fxWhite', width: 0.8 },
    { d: ellipse(40, -28, 10, 7), fill: 'glowRed' },
    { d: 'M33 -29Q40 -35 47 -29Q40 -25 33 -29Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: circle(41.4, -29, 1.6), fill: 'fxCyan' },
    { d: circle(80, -28, 3), fill: 'outline' },
  ],
  /** A gush of poison breath, one unit (50) long along +x. */
  p34Poison: [
    { d: 'M0 -16H50V16H0Z', fill: 'softGreen' },
    { d: 'M0 -8H50V8H0Z', fill: 'beamGreen' },
    { d: circle(12, -6, 2.2) + circle(30, 5, 2.6) + circle(42, -4, 1.8), stroke: 'fxGold', width: 1, opacity: 0.8 },
  ],
  /** A tuft of green grass on the ground (the origin), and the same withered. */
  p34Grass: [
    { d: 'M-8 0Q-9 -8 -12 -12Q-6 -8 -4 0M-3 0Q-3 -10 -1 -16Q1 -8 2 0M3 0Q6 -8 10 -12Q8 -6 8 0', fill: 'fxGreen', stroke: 'outline', width: 1.1 },
    { d: 'M-1 -12Q0 -6 0 -1', stroke: 'fxWhite', width: 0.7, opacity: 0.5 },
  ],
  p34GrassWilt: [
    { d: 'M-8 0Q-12 -4 -16 -2Q-10 -2 -4 0M-3 0Q-2 -8 4 -9Q0 -6 2 0M3 0Q8 -4 12 -1Q8 -1 8 0', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-12 -3Q-10 -2 -8 -2', stroke: 'fxGrey', width: 0.7, opacity: 0.6 },
  ],
  /** The little green imp waddling left, feet at the origin, with his staff of two carved heads. Two steps. */
  p34ImpA: imp('M-3 -1L-6 0.6M3 -1L2 1'),
  p34ImpB: imp('M-3 -1L-4 1M3 -1L6 0.4'),
  /** The imp flattened on the ground (the origin), his staff dropped beside him. */
  p34ImpFlat: [
    { d: 'M2 -1L30 -3', stroke: 'outline', width: 2.4 },
    { d: 'M2 -1L30 -3', stroke: 'wood', width: 1.2 },
    { d: circle(32.6, -3.4, 2.6) + circle(32.6, 1.4, 2.6), fill: 'woodLight', stroke: 'outline', width: 0.8 },
    { d: ellipse(0, -1.6, 12, 2.4), fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: ellipse(-10, -2, 7, 2.6), fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: 'M-13 -2.6Q-12 -3.6 -11 -2.6M-9 -2.6Q-8 -3.6 -7 -2.6', stroke: 'outline', width: 0.7 },
  ],
  /** A teal pupil, for an eye turned red. */
  p34Iris: [{ d: ellipse(0, 0, 2.2, 3.4), fill: 'fxCyan', stroke: 'outline', width: 0.6 }],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_34: Record<keyof typeof sprites, readonly Shape[]> = sprites;
