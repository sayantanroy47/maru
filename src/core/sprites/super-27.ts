/**
 * Sprite pack for superpower pack 27: a butterfly-winged cloak and a needle
 * blade; a jewelled headband, two great notched cleavers on a chain and the
 * little bombs they scatter; a ribbon-thin blade; a boulder that splits down
 * the middle; a dried gourd for breathing practice; and a small green bean
 * with the bandages it makes unnecessary.
 *
 * Every name here starts with `p27`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (16) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { O, circle, ellipse, r2, star, tilted } from '../shape-kit';
import type { Shape } from '../shapes';

// ── the butterfly cloak and the needle blade ────────────────────────────────

/** Where the cloak hangs from, at the back of the neck; the colour bands are the cloak shrunk toward it. */
const ROOT_X = 0;
const ROOT_Y = -24;
/**
 * The right half of a short cloak with a wide hanging sleeve, as a closed
 * outline of cubic segments: across the shoulder, out to the sleeve's end,
 * down it, in under the sleeve and down to the hem.
 */
const CLOAK: readonly (readonly number[])[] = [
  [0, -25],
  [8, -26, 17, -24, 24, -21],
  [29, -19, 35, -18, 40, -17],
  [43, -7, 45, 6, 42, 17],
  [39, 19, 36, 19, 33, 18],
  [32, 22, 32, 26, 31, 30],
  [21, 33, 10, 34, 0, 33],
];

/** The cloak's outline shrunk by `s` toward the back of the neck. */
function cloak(s: number): string {
  const px = (x: number): number => r2(ROOT_X + (x - ROOT_X) * s);
  const py = (y: number): number => r2(ROOT_Y + (y - ROOT_Y) * s);
  let d = '';
  for (const seg of CLOAK) {
    if (seg.length === 2) d += `M${px(seg[0] ?? 0)} ${py(seg[1] ?? 0)}`;
    else d += `C${px(seg[0] ?? 0)} ${py(seg[1] ?? 0)} ${px(seg[2] ?? 0)} ${py(seg[3] ?? 0)} ${px(seg[4] ?? 0)} ${py(seg[5] ?? 0)}`;
  }
  return d + 'Z';
}

/** The black edge of the wing pattern, round the sleeve's end and along the hem. */
const CLOAK_EDGE = 'M40 -17C43 -7 45 6 42 17C39 19 36 19 33 18L31 30C21 33 10 34 0 33';
/** White dots set in the black edge. */
const CLOAK_DOTS =
  circle(42.4, -8, 0.8) +
  circle(43.8, 1, 0.8) +
  circle(43.4, 10, 0.8) +
  circle(38, 18.7, 0.8) +
  circle(31.8, 25, 0.8) +
  circle(24, 31.4, 0.8) +
  circle(15, 33, 0.8) +
  circle(6, 33.2, 0.8);
/** Wing veins fanning out from the shoulder through the coloured bands. */
const CLOAK_VEINS = 'M34 -13L42 -10M36 -9L44 -1M36 -2L44 7M34 6L41 15M28 14L31 25M20 22L22 31M10 25L10 33';
/** Cell shadow on the cloth, under the sleeve. */
const CLOAK_FOLD = 'M28 -12C33 -6 36 4 36 17L33 18C33 9 31 0 26 -7Z';

/** A pair of butterfly wings made of light, wings spread wide. */
const LIGHT_UPPER = 'M0 -1.8C-6 -22.8 -28.8 -28.2 -31.2 -13.2C-32.4 -3 -15 1.2 0 0ZM0 -1.8C6 -22.8 28.8 -28.2 31.2 -13.2C32.4 -3 15 1.2 0 0Z';
const LIGHT_LOWER = 'M0 0C-12 1.8 -24 9 -19.8 19.2C-16.2 25.8 -4.8 18 0 4.2ZM0 0C12 1.8 24 9 19.8 19.2C16.2 25.8 4.8 18 0 4.2Z';
const LIGHT_VEINS = 'M0 -1L-26 -18M0 -1L-29 -8M0 1L-18 16M0 -1L26 -18M0 -1L29 -8M0 1L18 16';

/** A small butterfly, wings open, seen from above. */
const FLY_WINGS = 'M0 -0.6C-2 -7.6 -9.6 -9.4 -10.4 -4.4C-10.8 -1 -5 0.4 0 0ZM0 -0.6C2 -7.6 9.6 -9.4 10.4 -4.4C10.8 -1 5 0.4 0 0Z';
const FLY_LOWER = 'M0 0C-4 0.6 -8 3 -6.6 6.4C-5.4 8.6 -1.6 6 0 1.4ZM0 0C4 0.6 8 3 6.6 6.4C5.4 8.6 1.6 6 0 1.4Z';
const FLY_SPOTS = circle(-5.6, -4.4, 1.6) + circle(5.6, -4.4, 1.6);
/** The same with its wings swept up, half-closed: flick between the two to make it flap. */
const FLY_WINGS_UP = 'M0 -0.6C-1 -8.6 -5 -10.6 -5.8 -6.6C-6.2 -3 -3 0 0 0ZM0 -0.6C1 -8.6 5 -10.6 5.8 -6.6C6.2 -3 3 0 0 0Z';
const FLY_LOWER_UP = 'M0 0C-2.4 0.8 -4.2 3.6 -3.4 5.8C-2.6 7.4 -0.8 5 0 1.4ZM0 0C2.4 0.8 4.2 3.6 3.4 5.8C2.6 7.4 0.8 5 0 1.4Z';

// ── the cleavers ────────────────────────────────────────────────────────────

/** A great cleaver, grip at the origin, blade out along +x, a notch cut into its tip. */
const CLEAVER = 'M3.4 -8.4L50 -9.8L57 -4.2L50.6 -0.4L57 3.8L49.6 9.8L3.4 8.2Z';
/** Its back half, in shadow. */
const CLEAVER_SHADE = 'M4 2.4L50.4 3L54 3.8L49.6 9.8L3.4 8.2Z';
/** A cloud of smoke rolling off a blast, curled like a print's. */
const BOOM_LOBES = 'M-22 6C-30 4 -30 -8 -21 -9C-22 -19 -10 -24 -4 -17C-1 -26 13 -26 15 -16C24 -19 31 -9 25 -2C32 4 25 14 17 11C15 20 2 22 -3 15C-9 22 -22 17 -22 6Z';
const BOOM_CURLS = 'M-15 -2C-17 -7 -11 -10 -8 -6M6 -13C9 -17 14 -14 12 -10M14 4C19 3 20 8 16 9M-6 9C-8 13 -3 15 -1 12';
/** A starburst of flame at a blast's heart. */
const BOOM_FLAME = star(12, 16, 7, -90);

// ── the ribbon blade ────────────────────────────────────────────────────────

/** A ribbon segment one unit of ten long: stretch it with `sx` to reach the next point. */
const SEG = 'M0 0H10';

// ── the boulder ─────────────────────────────────────────────────────────────

/** A boulder standing on y = 20, split by a jagged seam down its middle. */
const SEAM = 'L-2 -14L2 -6L-1 2L2 10L-1 20';
const SEAM_UP = 'L2 10L-1 2L2 -6L-2 -14';
const ROCK = 'M-20 20C-24 8 -24 -8 -16 -17C-10 -23 6 -24 14 -18C22 -12 24 4 21 20Z';
const ROCK_LEFT = 'M-20 20C-24 8 -24 -8 -16 -17C-12 -21 -5 -23 1 -22.6' + SEAM + 'Z';
const ROCK_RIGHT = 'M1 -22.6C6 -23 10 -21 14 -18C22 -12 24 4 21 20L-1 20' + SEAM_UP + 'Z';
const ROCK_SHADE = 'M14 -16C21 -9 22 6 20 19L12 19C15 8 15 -6 10 -15Z';
const ROCK_TEXTURE = 'M-15 -6L-11 -3L-12 2M-14 10L-9 12M9 -11L12 -7M8 6L12 9L11 13';
const ROCK_LIGHT = 'M-19 6C-21 -4 -19 -12 -13 -17C-8 -21 0 -22 6 -20C-2 -18 -10 -14 -14 -6C-16 -1 -17 3 -19 6Z';
const ROCK_SPECKS = circle(-8, -10, 0.8) + circle(-4, 8, 0.7) + circle(6, -4, 0.8) + circle(14, 12, 0.7) + circle(-16, 14, 0.7) + circle(10, -14, 0.6);

// ── the gourd ───────────────────────────────────────────────────────────────

/** A dried bottle gourd lying on its side, mouthpiece at the origin, the big bulb out along +x. */
const GOURD =
  'M0 -2.2L7 -2.6C9 -2.8 10 -6 12 -7.6C16 -10 22 -9 24 -5.6C25 -4.6 26 -5 27 -6.6C30 -14 40 -17 46 -15' +
  'C56 -12 58 12 46 15.6C38 18 30 14 27 6.6C26 5 25 4.6 24 5.6C22 9 16 10 12 7.6C10 6 9 2.8 7 2.6L0 2.2Z';
const GOURD_SHADE = 'M30 8C34 14 42 16 48 13C54 10 56 2 55 -2C52 8 42 12 30 8ZM12 5C15 8 21 8 23.6 4.4C20 6 15 6.4 12 5Z';

const sprites = {
  /**
   * The right half of a short white cloak with a wide sleeve, patterned like a
   * butterfly's wing toward its edges: white, then mint, then pink, veined in
   * black, with a black edge dotted white. Mirror it for the left half. In body
   * coordinates; draw it behind the body.
   */
  p27Cloak: [
    { d: cloak(1), fill: 'fxPink' },
    { d: cloak(0.92), fill: 'fxCyan' },
    { d: cloak(0.92), fill: 'fxGreen', opacity: 0.3 },
    { d: cloak(0.8), fill: 'fxWhite' },
    { d: cloak(0.66), fill: 'paper', opacity: 0.45 },
    { d: CLOAK_FOLD, fill: 'outline', opacity: 0.14 },
    { d: CLOAK_VEINS, stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: CLOAK_EDGE, stroke: 'outline', width: 2.4 },
    { d: CLOAK_DOTS, fill: 'fxWhite' },
    { d: cloak(1), stroke: 'outline', width: O },
  ],
  /** A needle blade: a short blade at the guard, then a thin rod to a stinger's point. Grip at the origin, point at +46. */
  p27Stinger: [
    { d: 'M-12 -2H-1V2H-12Z', fill: 'fxPurple', stroke: 'outline', width: 1.1 },
    { d: 'M-10 -2L-7.6 2M-7 -2L-4.6 2M-4 -2L-1.6 2', stroke: 'fxWhite', width: 0.8, opacity: 0.85 },
    { d: 'M1.4 -2.8L13 -2.2L16 0L13 1.8L1.4 2.4Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M2 -1.6L13 -1.2', stroke: 'fxWhite', width: 0.8 },
    { d: 'M2 1L13 0.9', stroke: 'fxPurple', width: 1.1, opacity: 0.8 },
    { d: 'M14 -0.9L39 -0.55L46.6 0L39 0.55L14 0.9Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: 'M18 -0.2L40 0', stroke: 'fxPurple', width: 0.5, opacity: 0.7 },
    { d: circle(0, -3.2, 2.4) + circle(0, 3.2, 2.4) + circle(-1.4, 0, 1.8) + circle(1.4, 0, 1.8), fill: 'fxGold', stroke: 'outline', width: 0.9 },
  ],
  /** A pair of butterfly wings made of violet light: the trail of a leap, the bloom of the last sting. */
  p27WingLight: [
    { d: ellipse(0, 0, 40, 30), fill: 'softPurple', opacity: 0.8 },
    { d: LIGHT_UPPER, fill: 'glowPurple' },
    { d: LIGHT_LOWER, fill: 'glowCyan', opacity: 0.85 },
    { d: LIGHT_UPPER + LIGHT_LOWER, stroke: 'fxPurple', width: 1.6 },
    { d: LIGHT_VEINS, stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
    { d: circle(-24, -16, 2.4) + circle(24, -16, 2.4) + circle(-15, 15, 1.6) + circle(15, 15, 1.6), fill: 'fxWhite' },
    { d: ellipse(0, 1, 1.6, 7), fill: 'fxWhite' },
  ],
  /** A bead of poison left in the target, glowing. */
  p27Poison: [
    { d: circle(0, 0, 6), fill: 'glowPurple' },
    { d: circle(0, 0, 2.4), fill: 'fxPurple', stroke: 'fxWhite', width: 0.8 },
    { d: circle(-0.7, -0.7, 0.7), fill: 'fxWhite' },
  ],
  /** A small purple-and-white butterfly, wings open. */
  p27Fly: [
    { d: FLY_LOWER, fill: 'fxWhite', stroke: 'outline', width: 0.9 },
    { d: FLY_WINGS, fill: 'fxPurple', stroke: 'outline', width: 0.9 },
    { d: FLY_SPOTS, fill: 'fxWhite' },
    { d: 'M0 -2.6V3.4', stroke: 'outline', width: 1.4 },
  ],
  /** The same butterfly with its wings swept up. */
  p27FlyUp: [
    { d: FLY_LOWER_UP, fill: 'fxWhite', stroke: 'outline', width: 0.9 },
    { d: FLY_WINGS_UP, fill: 'fxPurple', stroke: 'outline', width: 0.9 },
    { d: 'M0 -2.6V3.4', stroke: 'outline', width: 1.4 },
  ],
  /** Where the needle went in: a bead of purple. */
  p27Dot: [
    { d: circle(0, 0, 2.6), fill: 'fxPurple', stroke: 'fxWhite', width: 0.9 },
    { d: circle(-0.8, -0.8, 0.8), fill: 'fxWhite' },
  ],
  /** The flash of a single thrust: a burst of violet light with a hard white star. */
  p27Prick: [
    { d: circle(0, 0, 9), fill: 'glowPurple' },
    { d: star(4, 9, 1.4), fill: 'fxWhite', stroke: 'fxPurple', width: 0.8 },
    { d: circle(0, 0, 1.6), fill: 'fxWhite' },
  ],
  /** The streak of a thrust, lying along +x, 40 long: a thin bar of violet light. */
  p27Streak: [{ d: 'M0 -3.4L40 -1.2L40 1.2L0 3.4Z', fill: 'beamPurple' }],

  /** A jewelled headband, in body coordinates: a pale band, pink stones, strings of blue beads at the sides. */
  p27Headband: [
    { d: 'M-21.4 -9.6L-25 6M21.4 -9.6L25 6', stroke: 'outline', width: 1 },
    { d: circle(-22.2, -5.6, 1.3) + circle(-23.2, -1.4, 1.3) + circle(-24.2, 2.8, 1.3) + circle(22.2, -5.6, 1.3) + circle(23.2, -1.4, 1.3) + circle(24.2, 2.8, 1.3) + circle(-25, 6.6, 1.8) + circle(25, 6.6, 1.8), fill: 'fxCyan', stroke: 'outline', width: 0.7 },
    { d: 'M-21.6 -18C-12 -24.4 12 -24.4 21.6 -18L23.6 -11C14 -17.6 -14 -17.6 -23.6 -11Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-20 -15.4C-10 -20.6 10 -20.6 20 -15.4', stroke: 'fxWhite', width: 0.8, opacity: 0.7 },
    { d: circle(-7.4, -17.8, 2.5) + circle(0, -18.6, 2.7) + circle(7.4, -17.8, 2.5), fill: 'fxPink', stroke: 'outline', width: 0.9 },
    { d: circle(-14, -16, 1.3) + circle(-17, -15, 1.3) + circle(-15.6, -18, 1.3), fill: 'fxPink', stroke: 'outline', width: 0.6 },
    { d: circle(-8.2, -18.8, 0.8) + circle(-0.8, -19.8, 0.9) + circle(6.6, -18.8, 0.8), fill: 'fxWhite' },
  ],
  /** One great cleaver, grip at the origin, the broad notched blade out along +x: longer than the whole body. */
  p27Cleaver: [
    { d: circle(-15.6, 0, 2.6), stroke: 'outline', width: 2.6 },
    { d: circle(-15.6, 0, 2.6), stroke: 'metal', width: 1.1 },
    { d: 'M-13.4 -2.8H0V2.8H-13.4Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-12.4 -2.8L-9.8 2.8M-9.6 2.8L-7 -2.8M-6.8 -2.8L-4.2 2.8M-4 2.8L-1.4 -2.8', stroke: 'fxGold', width: 1 },
    { d: CLEAVER, fill: 'metal', stroke: 'outline', width: O },
    { d: CLEAVER_SHADE, fill: 'metalShade' },
    { d: 'M6 -6.6L49 -7.8L53 -4.4', stroke: 'fxWhite', width: 1.4, opacity: 0.85 },
    { d: 'M8 -1.2L46 -1.6', stroke: 'fxWhite', width: 0.7, opacity: 0.5 },
    { d: CLEAVER, stroke: 'outline', width: O },
    { d: 'M0 -11.4H3.8V11.4H0Z', fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: circle(1.9, -7.4, 0.9) + circle(1.9, 7.4, 0.9), fill: 'outline' },
  ],
  /** A run of chain twenty units long: stretch it with `sx`. */
  p27Chain: [
    { d: ellipse(2.5, 0, 2.5, 1.5) + ellipse(9.5, 0, 2.5, 1.5) + ellipse(16.5, 0, 2.5, 1.5), stroke: 'outline', width: 2.4 },
    { d: 'M5 0H7M12 0H14M19 0H20', stroke: 'outline', width: 2.6 },
    { d: ellipse(2.5, 0, 2.5, 1.5) + ellipse(9.5, 0, 2.5, 1.5) + ellipse(16.5, 0, 2.5, 1.5), stroke: 'metal', width: 1 },
    { d: 'M5 0H7M12 0H14M19 0H20', stroke: 'metal', width: 1.2 },
  ],
  /** A little round bomb, dark with a bright rim, its fuse lit. */
  p27Bead: [
    { d: circle(3.4, -7.6, 4), fill: 'glowGold' },
    { d: circle(0, 0, 4.4), fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: 'M-3.2 0.4A3.3 3.3 0 0 0 2 3', stroke: 'fxGrey', width: 0.9, opacity: 0.8 },
    { d: tilted(-1.5, -1.8, 1.6, 0.9, -40), fill: 'fxWhite', opacity: 0.9 },
    { d: 'M2.2 -3.6Q4 -5.4 3.4 -7.4', stroke: 'wood', width: 1.3 },
    { d: star(4, 2.8, 0.8, -90, 3.4, -7.6), fill: 'fxWhite', stroke: 'fxOrange', width: 0.5 },
  ],
  /** A blast, drawn like a woodblock print: light at its heart, a starburst of flame, a cloud of curled smoke round it, bold outlines. */
  p27Blast: [
    { d: circle(0, 0, 36), fill: 'softOrange' },
    { d: BOOM_LOBES, fill: 'fxOrange', stroke: 'outline', width: O },
    { d: BOOM_CURLS, stroke: 'fxRed', width: 1.4 },
    { d: circle(0, -1, 15), fill: 'glowGold' },
    { d: BOOM_FLAME, fill: 'fxGold', stroke: 'fxOrange', width: 1 },
    { d: circle(0, 0, 5), fill: 'fxWhite' },
  ],
  /** Its twin in pink, the colour of the stones on the headband, for blasts in a row. */
  p27BlastB: [
    { d: circle(0, 0, 36), fill: 'softPink' },
    { d: BOOM_LOBES, fill: 'fxPink', stroke: 'outline', width: O },
    { d: BOOM_CURLS, stroke: 'fxPurple', width: 1.4 },
    { d: circle(0, -1, 15), fill: 'glowWhite' },
    { d: BOOM_FLAME, fill: 'fxGold', stroke: 'fxPink', width: 1 },
    { d: circle(0, 0, 5), fill: 'fxWhite' },
  ],
  /** A ring of sound off a blast, like a drumbeat. */
  p27Drum: [
    { d: circle(0, 0, 22), stroke: 'fxGold', width: 2.6 },
    { d: circle(0, 0, 17), stroke: 'fxPink', width: 1.4, opacity: 0.8 },
  ],
  /** A puff of dust kicked up off the ground: a soft grey cloud with a curl of line, like a print's. */
  p27Dust: [
    { d: ellipse(0, 0, 4.6, 3.2), fill: 'softBrown', opacity: 0.55 },
    { d: ellipse(-1.6, -1, 2.6, 2), fill: 'softWhite', opacity: 0.35 },
  ],
  /** Blood rushing to its face: a soft red glow over the lower face, in body coordinates. */
  p27Flush: [
    { d: ellipse(0, 9, 24, 13), fill: 'softRed', opacity: 0.9 },
    { d: 'M-6 -21L-7 -15M-1 -22L-1.4 -16M4 -21.6L4.4 -15.6', stroke: 'fxRed', width: 1.2, opacity: 0.8 },
  ],
  /**
   * A white-out for the two or three frames of a great impact: a great round
   * burst of light, solid white over the middle, fading smoothly to nothing at
   * its edge, so it never leaves a hard edge over whatever lies around.
   */
  p27WhiteOut: [
    { d: circle(0, 0, 150), fill: 'glowWhite' },
    { d: circle(0, 0, 115), fill: 'softWhite' },
    { d: circle(0, 0, 90), fill: 'glowWhite' },
    { d: circle(0, 0, 62), fill: 'softWhite' },
    { d: circle(0, 0, 50), fill: 'glowWhite' },
  ],
  /** A blackened patch the blast leaves on the ground, lying on y = 0. */
  p27Scorch: [
    { d: ellipse(0, 0, 15, 2.8), fill: 'softBlack' },
    { d: ellipse(0, 0, 9, 1.6), fill: 'fxBlack', opacity: 0.55 },
  ],
  /** The sweep of a swung blade: a crescent of pale light, its leading end at angle 0, radius 66. */
  p27Sweep: [
    { d: 'M-23.94 -65.78A70 70 0 0 1 70 0L56 0A56 56 0 0 0 -19.15 -52.62Z', fill: 'softPink', opacity: 0.9 },
    { d: 'M-8.7 -69.5A70 70 0 0 1 70 0L63 0A63 63 0 0 0 -7.83 -62.5Z', fill: 'fxWhite', opacity: 0.75 },
    { d: 'M17.4 -67.8A70 70 0 0 1 70 0', stroke: 'fxPink', width: 1.8 },
    { d: 'M48 -50A70 70 0 0 1 70 0', stroke: 'fxWhite', width: 2.4 },
  ],
  /** A crack torn in the ground, lying on y = 0, running along +x. */
  p27Fissure: [
    { d: 'M-30 0L-18 -1.6L-8 1L4 -1.8L16 1.2L30 -0.6L30 1.4L16 2.8L4 0.6L-8 3L-18 0.4L-30 1.6Z', fill: 'fxBlack', opacity: 0.8 },
    { d: 'M-18 -1L-22 -4M4 -1L6 -5M16 1.6L20 -3', stroke: 'fxBlack', width: 1, opacity: 0.7 },
  ],

  /**
   * The ribbon blade is drawn in passes along its length so it reads as one
   * unbroken ribbon: every segment's dark edge first, then every segment's
   * pink face with its white edge over them. Each is ten long: stretch it with
   * `sx` to reach the next point.
   */
  p27RibbonLine: [{ d: SEG, stroke: 'outline', width: 4.4 }],
  /** The dark edge toward the tip: thinner. */
  p27RibbonLineTip: [{ d: SEG, stroke: 'outline', width: 3.2 }],
  /** The ribbon's face: pink steel with a white edge catching the light. */
  p27RibbonPink: [
    { d: SEG, stroke: 'fxPink', width: 2.8 },
    { d: 'M0 -0.6H10', stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
  ],
  /** Its face toward the tip: thinner, paler, a touch of green at the very end. */
  p27RibbonTip: [
    { d: SEG, stroke: 'fxPink', width: 1.7 },
    { d: SEG, stroke: 'fxWhite', width: 0.7, opacity: 0.8 },
  ],
  /** The light a ribbon segment leaves as it flies: a wide bar of pink light. */
  p27RibbonGlow: [{ d: 'M-2 0C0 -4.4 2 -4.6 5 -4.6C8 -4.6 10 -4.4 12 0C10 4.4 8 4.6 5 4.6C2 4.6 0 4.4 -2 0Z', fill: 'beamPink', opacity: 0.6 }],
  /** A speed line, ten long, lying along +x: pink with a white heart, thin at the start. Stretch it with `sx`. */
  p27SpeedPink: [
    { d: 'M0 -0.6L10 -1.8L10 1.8L0 0.6Z', fill: 'fxPink', opacity: 0.75 },
    { d: 'M2 -0.2L10 -0.6L10 0.6L2 0.2Z', fill: 'fxWhite', opacity: 0.9 },
  ],
  /** The ribbon blade's grip and guard, the blade leaving along +x. */
  p27RibbonHilt: [
    { d: 'M-11 -2.2H-1V2.2H-11Z', fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: 'M-9.6 -2.2L-7.4 2.2M-7 2.2L-4.8 -2.2M-4.4 -2.2L-2.2 2.2', stroke: 'fxPink', width: 0.9 },
    { d: 'M0 -0.4C-1.6 -4.6 3.4 -6.2 3.4 -2.2C3.4 0.6 1 1.6 0 2.4C-1 1.6 -3.4 0.6 -3.4 -2.2C-3.4 -6.2 1.6 -4.6 0 -0.4Z', fill: 'fxGold', stroke: 'outline', width: 0.9 },
  ],
  /** The sweep of the lash, from the grip at the origin: a crescent of pink light from straight up round to the right, 130 long. */
  p27Swath: [
    { d: 'M4.19 -59.9A60 60 0 0 1 59.6 7.3L129 15.8A130 130 0 0 0 9.07 -129.7Z', fill: 'softPink', opacity: 0.55 },
    { d: 'M9.07 -129.7A130 130 0 0 1 129 15.8L111.2 13.6A112 112 0 0 0 7.8 -111.7Z', fill: 'fxPink', opacity: 0.55 },
    { d: 'M8.4 -119.7A120 120 0 0 1 119.1 14.6', stroke: 'fxGreen', width: 1.2, opacity: 0.8 },
    { d: 'M9.07 -129.7A130 130 0 0 1 129 15.8', stroke: 'fxWhite', width: 2.2 },
  ],
  /** A spark off the blade: pink. */
  p27SparkPink: [
    { d: circle(0, 0, 4), fill: 'glowPink' },
    { d: star(4, 3.6, 0.9), fill: 'fxWhite', stroke: 'fxPink', width: 0.5 },
  ],
  /** A spark off the blade: green. */
  p27SparkGreen: [
    { d: circle(0, 0, 4), fill: 'glowGreen' },
    { d: star(4, 3.6, 0.9), fill: 'fxWhite', stroke: 'fxGreen', width: 0.5 },
  ],
  /** A pink heart with a shine. */
  p27Heart: [
    { d: 'M0 5.6C-7.8 0.4 -6 -5.8 -2.9 -5.8C-1.2 -5.8 0 -4.6 0 -3.3C0 -4.6 1.2 -5.8 2.9 -5.8C6 -5.8 7.8 0.4 0 5.6Z', fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: tilted(-2.6, -2.6, 1.5, 0.8, -40), fill: 'fxWhite', opacity: 0.8 },
  ],

  /**
   * A mark on the brow like a scar shaped as a flame: deep red, three tongues
   * licking up and to one side, darker where they meet. Not a drawn fire.
   */
  p27Mark: [
    { d: 'M-4.6 4.4C-6.4 1.4 -5.2 -1.6 -6.8 -4.8C-4.4 -3.4 -3.4 -1.6 -2.8 0C-2.8 -3.4 -3.4 -6.4 -1.6 -9C-0.6 -5.8 0.8 -4 0.6 -1.4C1.8 -3 3.4 -4 3.4 -6.6C5.8 -3.4 6 1.4 3.4 4.4C0.4 6 -2.4 5.8 -4.6 4.4Z', fill: 'fxRed' },
    { d: 'M-3.4 3.2C-3.6 1.4 -2.6 0.6 -2 2M-0.6 3.6C-0.8 0.6 0.2 -0.8 1 1.8M2.2 3.2C2.6 1.4 3.2 0.6 3.4 -1', stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: 'M-4.6 4.4C-2.4 5.8 0.4 6 3.4 4.4C2 5 -2 5.4 -4.6 4.4Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-4.6 4.4C-6.4 1.4 -5.2 -1.6 -6.8 -4.8C-4.4 -3.4 -3.4 -1.6 -2.8 0C-2.8 -3.4 -3.4 -6.4 -1.6 -9C-0.6 -5.8 0.8 -4 0.6 -1.4C1.8 -3 3.4 -4 3.4 -6.6C5.8 -3.4 6 1.4 3.4 4.4C0.4 6 -2.4 5.8 -4.6 4.4Z', fill: 'outline', opacity: 0.28 },
  ],
  /** A boulder standing on y = 20, whole: lit from the upper left, in shadow on the right, a bold outline. */
  p27Rock: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.28 },
    { d: ROCK_LIGHT, fill: 'fxWhite', opacity: 0.22 },
    { d: ROCK_TEXTURE, stroke: 'outline', width: 1.1, opacity: 0.5 },
    { d: ROCK_SPECKS, fill: 'outline', opacity: 0.35 },
    { d: 'M-15 -13C-11 -19 -3 -21 4 -21', stroke: 'fxWhite', width: 1.4, opacity: 0.55 },
    { d: ROCK, stroke: 'outline', width: O },
  ],
  /** The shadow a boulder casts on the ground, lying on y = 0. */
  p27RockShadow: [{ d: ellipse(2, 0, 26, 3.2), fill: 'softBlack' }],
  /** The crack starting at the top. */
  p27CrackTop: [
    { d: 'M1 -22.6L-2 -14L2 -6', stroke: 'outline', width: 2.2 },
    { d: 'M-2 -14L-6 -11', stroke: 'outline', width: 1.2 },
  ],
  /** The crack all the way down. */
  p27Crack: [
    { d: 'M1 -22.6' + SEAM, stroke: 'outline', width: 2.4 },
    { d: 'M-2 -14L-6 -11M2 -6L6 -3M-1 2L-5 5M2 10L5 13', stroke: 'outline', width: 1.2 },
  ],
  /** Its left half. */
  p27RockLeft: [
    { d: ROCK_LEFT, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_LIGHT, fill: 'fxWhite', opacity: 0.22 },
    { d: 'M-15 -6L-11 -3L-12 2M-14 10L-9 12', stroke: 'outline', width: 1.1, opacity: 0.5 },
    { d: 'M-2 -14' + 'L2 -6L-1 2L2 10L-1 20L-5 20L-2 10L-5 2L-2 -6L-6 -14L-3 -22Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-15 -13C-11 -19 -3 -21 1 -22', stroke: 'fxWhite', width: 1.4, opacity: 0.55 },
    { d: ROCK_LEFT, stroke: 'outline', width: O },
  ],
  /** Its right half. */
  p27RockRight: [
    { d: ROCK_RIGHT, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.28 },
    { d: 'M9 -11L12 -7M8 6L12 9L11 13', stroke: 'outline', width: 1.1, opacity: 0.5 },
    { d: 'M1 -22.6L4 -22L1 -14L5 -6L2 2L5 10L2 20L-1 20L2 10L-1 2L2 -6L-2 -14Z', fill: 'fxWhite', opacity: 0.25 },
    { d: ROCK_RIGHT, stroke: 'outline', width: O },
  ],
  /** The instant of a hit: a white star with a bold outline and spikes of impact round it. */
  p27Impact: [
    { d: circle(0, 0, 26), fill: 'glowWhite' },
    { d: star(12, 22, 9), fill: 'fxWhite', stroke: 'outline', width: O },
    { d: star(12, 12, 5, -75), fill: 'fxGold' },
    { d: circle(0, 0, 3.5), fill: 'fxWhite' },
  ],

  /** A dried bottle gourd on its side, mouthpiece at the origin, a red cord round its waist. */
  p27Gourd: [
    { d: GOURD, fill: 'woodLight', stroke: 'outline', width: O },
    { d: GOURD_SHADE, fill: 'wood', opacity: 0.55 },
    { d: tilted(38, -8, 7, 3, -20) + tilted(15, -4.4, 3, 1.4, -25), fill: 'fxWhite', opacity: 0.55 },
    { d: 'M25.6 -5.4Q24.2 0 25.6 5.4', stroke: 'fxRed', width: 2.4 },
    { d: 'M25 5L23 11M26 5L27 11', stroke: 'fxRed', width: 1.2 },
    { d: ellipse(0, 0, 1, 2.2), fill: 'outline' },
  ],
  /** Cracks spreading over the gourd, drawn over it. */
  p27GourdCracks: [
    { d: 'M44 -15.6L41 -8L45 -3L40 4M54 -6L49 -2L51 3M33 11L37 6L35 1M17 -9L19 -4', stroke: 'outline', width: 1.3 },
  ],
  /** A shard of burst gourd: a curved piece of dry shell, pale outside, darker inside. */
  p27Shard: [
    { d: 'M-4 -2.4Q0 -4.4 4.2 -2.6L2 3.4Q-1 2 -3 3.2Z', fill: 'woodLight', stroke: 'outline', width: 0.9 },
    { d: 'M-2.6 1.6Q-0.4 0.8 1.8 2', stroke: 'wood', width: 1.1 },
  ],
  /** The giant gourd in the instant it bursts: a jagged star of shell round a white heart. */
  p27GourdBurst: [
    { d: star(14, 44, 22, -90), fill: 'woodLight', stroke: 'outline', width: O },
    { d: star(14, 30, 14, -77), fill: 'fxWhite' },
    { d: 'M-10 -8L-30 -26M8 -10L22 -34M14 6L38 16M-6 10L-18 34M-16 2L-40 4', stroke: 'outline', width: 1.4 },
    { d: circle(0, 0, 10), fill: 'glowWhite' },
  ],
  /** Two cheeks puffed out with held breath, in body coordinates. */
  p27Cheeks: [
    { d: circle(-8.6, 12.4, 5.4) + circle(8.6, 12.4, 5.4), fill: 'body' },
    { d: 'M-12.6 9Q-14.8 12.4 -12.6 16.2M12.6 9Q14.8 12.4 12.6 16.2', stroke: 'shade', width: 1.2 },
    { d: ellipse(-9.4, 12.4, 3.6, 2) + ellipse(9.4, 12.4, 3.6, 2), fill: 'fxRed', opacity: 0.55 },
    { d: circle(0, 12, 1.6), fill: 'outline' },
  ],

  /** A small green bean, kidney-shaped, with a shine and a darker underside. */
  p27Bean: [
    { d: 'M-6 0.4C-6.4 -3.2 -3.2 -4.4 -1.4 -3C-0.4 -2.3 0.6 -2.3 1.6 -3C3.6 -4.4 6.6 -3 6.2 0.4C5.8 3.6 2.4 4.4 0 4.4C-2.6 4.4 -5.7 3.4 -6 0.4Z', fill: 'fxGreen', stroke: 'outline', width: 1.1 },
    { d: 'M-5.6 1.4C-4.6 3.6 -1.6 3.9 0.2 3.9C2.4 3.9 5 3.3 5.9 1.2C5.6 3.9 2.6 4.4 0 4.4C-2.6 4.4 -5.2 3.6 -5.6 1.4Z', fill: 'outline', opacity: 0.3 },
    { d: tilted(0.1, -1.5, 1.7, 0.65, 0), fill: 'paper', stroke: 'outline', width: 0.5 },
    { d: tilted(-3.6, -1.1, 1.7, 0.7, -30), fill: 'fxWhite', opacity: 0.8 },
    { d: 'M2.6 -1.2Q4.6 -1.4 5 0.6', stroke: 'fxWhite', width: 0.6, opacity: 0.55 },
  ],
  /** The soft green light round the bean in flight. */
  p27BeanGlow: [{ d: circle(0, 0, 9), fill: 'glowGreen', opacity: 0.8 }],
  /** A green crumb of chewed bean. */
  p27Crumb: [{ d: 'M-1.6 -0.4L0.2 -1.7L1.7 0.2L0.3 1.6Z', fill: 'fxGreen', stroke: 'outline', width: 0.6 }],
  /** A thin mattress and a pillow seen from the side, lying on y = 0, the pillow at the left. */
  p27Futon: [
    { d: ellipse(0, 0.6, 56, 3.4), fill: 'softBlack' },
    { d: 'M-50 -6.6Q-50 -9 -46 -9H46Q50 -9 50 -6.6V-1H-50Z', fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-50 -4H50', stroke: 'fxCyan', width: 1.2, opacity: 0.8 },
    { d: 'M-30 -9V-1M-10 -9V-1M10 -9V-1M30 -9V-1', stroke: 'outline', width: 0.8, opacity: 0.3 },
    { d: 'M-50 -1H50V0.6H-50Z', fill: 'fxCyan', stroke: 'outline', width: 1 },
    { d: 'M-48 -12C-48 -19 -28 -19 -26 -12C-26 -8 -48 -8 -48 -12Z', fill: 'fxWhite', stroke: 'outline', width: 1.4 },
    { d: 'M-44 -13Q-37 -16 -30 -13', stroke: 'outline', width: 0.8, opacity: 0.35 },
  ],
  /**
   * Bandages on it lying flat on its back, head to the left, in the
   * picture's own coordinates from the body's centre (lying, the body squashes
   * to about 56 wide and 27 tall, its middle 8 below): a band round the head
   * with its loose end sticking up, a band round the far end, a plaster.
   */
  p27WrapsFlat: [
    { d: 'M-19.4 -0.6C-21.4 -5.6 -18.4 -9.6 -23.4 -13L-20 -14.8C-15.8 -10.4 -17.8 -6 -15.8 -1.8Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: 'M-21.6 -0.4C-24 4 -24 12 -21.6 16.4L-16 18.6C-18.6 12 -18.6 4 -16 -2.6Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M16 -2.6C18.6 4 18.6 12 16 18.6L21.6 16.4C24 12 24 4 21.6 -0.4Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M-22 4.4L-17.6 4M-22.4 9H-17.8M-22 13.6L-17.6 14M17.6 4L22 4.4M17.8 9H22.4M17.6 14L22 13.6', stroke: 'outline', width: 0.8, opacity: 0.45 },
    { d: 'M3.6 -3.4L11.6 0.6L10.6 2.6L2.6 -1.4ZM5.8 2.6L9 -4.6L11 -3.6L7.8 3.6Z', fill: 'paper', stroke: 'outline', width: 0.9 },
  ],
  /**
   * An open hand seen from the front, fingers up and together, the thumb out to
   * +x: for covering its face. Body-coloured, so it reads as its own hand.
   */
  p27Palm: [
    { d: 'M-6.8 1V-7.4A1.7 1.7 0 0 1 -3.4 -7.4V1ZM-3.4 1V-9.2A1.7 1.7 0 0 1 0 -9.2V1ZM0 1V-9A1.7 1.7 0 0 1 3.4 -9V1ZM3.4 1V-6.8A1.7 1.7 0 0 1 6.8 -6.8V1Z', fill: 'body', stroke: 'outline', width: 1.2 },
    { d: tilted(7.4, 3.6, 2.4, 4.4, -32), fill: 'body', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, 2.4, 7.2, 6.4), fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M-6.6 4.2Q-4.6 8.8 0 8.8Q4.6 8.8 6.6 4.2Q6 8 0 8.6Q-6 8 -6.6 4.2Z', fill: 'shade', opacity: 0.7 },
    { d: 'M-1.7 -1.4V-4.6M1.7 -1.4V-4.4', stroke: 'outline', width: 0.7, opacity: 0.4 },
    { d: 'M-5.2 -6.4Q-5.2 -7.8 -4.2 -8M-1.8 -8.2Q-1.8 -9.6 -0.8 -9.8', stroke: 'fxWhite', width: 0.7, opacity: 0.6 },
  ],
  /** A loose strip of bandage, flying off. */
  p27Strip: [{ d: 'M-8 -2C-4 -5 0 1 4 -2C6 -3.4 8 -3 9 -2L9 2C7 1 6 1.4 4 2.4C0 5 -4 -1 -8 2Z', fill: 'paper', stroke: 'outline', width: 1 }],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_27: Record<keyof typeof sprites, readonly Shape[]> = sprites;
