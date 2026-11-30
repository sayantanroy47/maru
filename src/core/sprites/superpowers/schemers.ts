/**
 * Sprite pack for the superpowers in ../../superpowers/schemers.ts. Every name here starts with `p23`, so
 * no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 *
 * Drawings for seven schemers' moves: a black notebook written in with
 * sweeping strokes, a crisp eaten at a desk as if it were a thunderclap, a
 * detective crouched on a chair stacking sugar, glasses gone white as an idea
 * strikes, a cape and a red-eyed command, a smug little grin, and a bored
 * floating psychic.
 */
import { circle, ellipse, O, spritePack, star } from '../../shape-kit';
import type { Shape } from '../../shapes';

/** The covers of the open black notebook, lying on a desk and seen at a slant. */
const NOTE_PAGES =
  'M-19 -0.6L-15.4 -10.8Q-8 -12.6 0 -10.6Q8 -12.6 15.4 -10.8L19 -0.6Q9 -2.6 0 -0.6Q-9 -2.6 -19 -0.6Z';
/** The open notebook held up to face us. */
const SHOW_PAGES = 'M-22 -14Q-11 -16.4 -0.8 -13.6V14Q-11 12 -22 14ZM0.8 -13.6Q11 -16.4 22 -14V14Q11 12 0.8 14Z';
/** Rows of quick handwriting, kanji-like squiggles. */
const SCRAWL =
  'M-19 -9.4l1.2 -1.4 1 2 1.2 -2.2 0.8 1.6 1.4 -1.8 1 2.2 1.2 -2 1 1.6 1.4 -1.6 1.2 1.8 1.2 -1.2' +
  'M-19 -4.4l1.2 -1.6 1 2 1.2 -2 0.8 1.8 1.4 -2 1 2 1.2 -1.6 1 1.4 1.4 -1.8 1.2 1.6' +
  'M-19 0.6l1.2 -1.4 1 2 1.2 -2.2 0.8 1.6 1.4 -1.8 1 2.2 1.2 -2 1 1.6 1.4 -1.2' +
  'M-19 5.6l1.2 -1.6 1 2 1.2 -2 0.8 1.8 1.4 -2 1 2';
/** A wavy crisp, curled at the edges: an irregular, rippled outline, never a coin. */
const CHIP =
  'M-7 0.4C-7.6 -2.6 -5.6 -4.4 -3.6 -4.2C-2.6 -5.8 0.2 -5.6 1.4 -4.8C3.2 -5.6 5.6 -4 6 -2.2C7.6 -0.8 7 1.8 5.4 2.6C5 4.6 2.4 5.6 0.6 4.6C-1 5.8 -3.8 5 -4.6 3.6C-6.4 3.4 -7.4 2 -7 0.4Z';
/** The curl along one edge of the crisp, in shadow. */
const CHIP_CURL = 'M-7 0.4C-6.4 2.2 -4.8 3.2 -3.2 3.4C-1.4 4.4 0.8 4 2.4 4.4C1.6 5.4 0.4 5.2 0.6 4.6C-1 5.8 -3.8 5 -4.6 3.6C-6.4 3.4 -7.4 2 -7 0.4Z';
/** The same crisp, small, printed on the bag. */
const CHIP_LOGO =
  'M-5.6 -6.4C-6 -8.8 -4.4 -10.2 -2.8 -10C-2 -11.4 0.2 -11.2 1.2 -10.6C2.6 -11.2 4.4 -10 4.8 -8.6C6 -7.4 5.6 -5.4 4.4 -4.8C4 -3.2 2 -2.4 0.6 -3.2C-0.8 -2.2 -3 -2.8 -3.6 -4C-5 -4.2 -5.8 -5.2 -5.6 -6.4Z';
/** The fingers of a hand spread wide, as round strokes from the palm. */
const SPLAY = 'M-2.6 2L-7.6 -8.4M-0.8 0.6L-2.6 -11.6M1.4 0.6L3 -11.4M3.2 2.2L8 -7.6M-4.6 5L-11 2.4';
/** A thought cloud, with its trail of little bubbles running off to the right. */
const CLOUD =
  'M-12 6C-18.4 6 -18.6 -1 -13.4 -2.2C-15.4 -9.6 -6 -11.6 -3 -7.4C-0.8 -12.6 8.4 -12.2 9.4 -6.2C15.6 -8 18.8 0 13.6 3C15.4 8.4 6.4 10.4 3 7.2C0 10.6 -8.4 10.4 -12 6Z';
const CLOUD_TRAIL = circle(17.4, 9.6, 2.4) + circle(22.4, 13.6, 1.5);
/** The chair's frame: two posts and a rail across the back. */
const CHAIR_POSTS = 'M-33 24V-30M33 24V-30M-33 -9Q0 -13 33 -9';
/** Two shins standing up side by side, knees at the top. */
const SHINS = 'M-18.4 25.4C-19.6 14 -18 5.6 -11.4 5C-5 4.6 -3.4 12 -4.2 25.4ZM3 25.4C2.2 12 3.8 4.6 10.2 5C16.8 5.6 18.4 14 17.2 25.4Z';
/** The jagged path of a crack of light. */
const INSIGHT = 'M0 0L18 -3L30 2L46 -4L60 1.4L74 -3L88 1L100 -1';
/** Glasses frames, oval, for the green-tinted pair. */
const OVAL_RIMS =
  ellipse(-10.4, 0, 8.4, 7.6) + ellipse(10.4, 0, 8.4, 7.6) + 'M-2 -1Q0 -2.6 2 -1M-18.8 -1.2L-25 -3.4M18.8 -1.2L25 -3.4';

/**
 * A fan of rays in the upper half only, so nothing reaches down past the
 * ground; two invisible points keep the box (and so a soft paint's falloff)
 * centred on the origin.
 */
function upperBurst(wedges: number, inner: number, outer: number): string {
  let d = `M0 ${outer}h0.01M0 ${-outer}h0.01`;
  const half = Math.PI / wedges / 4;
  for (let i = 0; i < wedges; i++) {
    const angle = Math.PI + ((i + 0.5) / wedges) * Math.PI;
    const r = (n: number): number => Math.round(n * 100) / 100;
    d +=
      `M${r(Math.cos(angle - half * 0.35) * inner)} ${r(Math.sin(angle - half * 0.35) * inner)}` +
      `L${r(Math.cos(angle - half) * outer)} ${r(Math.sin(angle - half) * outer)}` +
      `L${r(Math.cos(angle + half) * outer)} ${r(Math.sin(angle + half) * outer)}` +
      `L${r(Math.cos(angle + half * 0.35) * inner)} ${r(Math.sin(angle + half * 0.35) * inner)}Z`;
  }
  return d;
}

const sprites = {
  // ── the black notebook ────────────────────────────────────────────────
  /** A plain wooden desk seen from the front, its top at y 18..23. Place it at the body's own height. */
  p23Desk: [
    { d: 'M-64 23H64V37H-64Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-64 23L-58 18H58L64 23Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-52 29Q-30 27 -10 29M14 32Q34 30 52 32', stroke: 'outline', width: 0.9, opacity: 0.35 },
    { d: 'M-56 19.6H56', stroke: 'paper', width: 0.8, opacity: 0.5 },
  ],
  /** The black notebook lying open on the desk; its origin is the middle of its bottom edge. */
  p23NoteOpen: [
    { d: 'M-21.4 1.2L-17.2 -12.4H17.2L21.4 1.2Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.3 },
    { d: NOTE_PAGES, fill: 'paper', stroke: 'outline', width: 1 },
    { d: 'M0 -10.6V-0.6', stroke: 'outline', width: 0.9, opacity: 0.55 },
    {
      d: 'M-15.6 -8.4H-2.6M-16.6 -5.6H-2.4M-17.6 -2.8H-2.2M2.6 -8.4H15.6M2.4 -5.6H16.6M2.2 -2.8H17.6',
      stroke: 'drop',
      width: 0.5,
      opacity: 0.35,
    },
  ],
  /** One row of hurried writing, 14 long from its origin to the right: stretch it as the pen goes. */
  p23InkRow: [
    {
      d: 'M0 0L1 -1.6L2 0.8L3.2 -1.4L4 1L5.4 -1.2L6.2 0.6L7.6 -1.6L8.4 0.8L9.8 -1L10.6 1L12 -1.4L13 0.6L14 -0.4',
      stroke: 'outline',
      width: 0.85,
    },
  ],
  /** A round scrawl on the page: the outline of what turns out to be a biscuit. */
  p23InkRound: [
    { d: ellipse(0, 0, 5.4, 2.8), stroke: 'outline', width: 0.9 },
    { d: circle(-2, -0.6, 0.55) + circle(1.6, 0.4, 0.55) + circle(0.2, 1.4, 0.5), fill: 'outline' },
  ],
  /** A pen, nib at the origin, the barrel up and to the right. */
  p23Pen: [
    { d: 'M0 0L1.4 -3.6L4.2 -2Z', fill: 'metal', stroke: 'outline', width: 0.9 },
    { d: 'M1.4 -3L13.4 -17.4L16.4 -14.8L4.2 -1.6Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: 'M3.6 -4.4L13.8 -16.4', stroke: 'fxWhite', width: 0.7, opacity: 0.55 },
    { d: 'M11.6 -12.8L14.4 -10.4', stroke: 'fxGold', width: 1.4 },
  ],
  /** The smear of a pen whipped through the air: a crescent, white edged in red. */
  p23Swoosh: [
    { d: 'M-18 6Q0 -13 18 6Q0 -4 -18 6Z', fill: 'softRed', opacity: 0.95 },
    { d: 'M-16 5Q0 -11 16 5Q0 -4 -16 5Z', fill: 'fxRed', opacity: 0.55 },
    { d: 'M-12 3.2Q0 -7.6 12 3.2Q0 -3.2 -12 3.2Z', fill: 'fxWhite', opacity: 0.85 },
  ],
  /** Hard red light behind it, lit from below, red rays thrown out through the dark; every edge fades to nothing. */
  p23RedStage: [
    { d: ellipse(0, -6, 100, 84), fill: 'softBlack', opacity: 0.9 },
    { d: ellipse(0, 14, 82, 50), fill: 'softRed', opacity: 0.95 },
    { d: upperBurst(9, 16, 92), fill: 'softRed', opacity: 0.6 },
    { d: ellipse(0, 18, 46, 24), fill: 'softOrange', opacity: 0.5 },
  ],
  /** Shadow fallen over the top of its head, the light coming from below. Centre it on the body. */
  p23BrowShade: [
    { d: ellipse(0, -30, 40, 22), fill: 'softBlack', opacity: 0.9 },
    { d: ellipse(0, 24, 34, 14), fill: 'softRed', opacity: 0.55 },
  ],
  /** A loose sheet of paper caught in the wind. */
  p23Sheet: [
    { d: 'M-5 -6.4L5.4 -5.2L4.6 6.4Q0 4.6 -5.6 6Z', fill: 'paper', stroke: 'outline', width: 0.9 },
    { d: 'M-3.4 -3H3M-3.6 -0.4H3.2M-3.6 2.2H1.6', stroke: 'outline', width: 0.6, opacity: 0.45 },
  ],
  /** The notebook turned round to face us: writing on the left page, a biscuit drawn on the right. */
  p23NoteShow: [
    { d: 'M-24.4 -16.4H24.4V16.4H-24.4Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.4 },
    { d: SHOW_PAGES, fill: 'paper', stroke: 'outline', width: 1 },
    { d: SCRAWL, stroke: 'outline', width: 0.8, opacity: 0.85 },
    { d: circle(11.4, 0, 7.8), fill: 'fxOrange', stroke: 'outline', width: 1.3, opacity: 0.55 },
    { d: circle(11.4, 0, 7.8), stroke: 'outline', width: 1.3 },
    {
      d: circle(8.6, -2.6, 1.2) + circle(14, -1.4, 1.1) + circle(10.4, 3.2, 1.2) + circle(15, 3.8, 0.9) + circle(7.6, 2.4, 0.7),
      fill: 'outline',
    },
    { d: 'M5.4 -9.4L4 -11.2M17.4 -9.4L18.8 -11.2M20.4 0H22M11.4 -10.4V-12.2', stroke: 'outline', width: 0.9 },
  ],

  // ── the crisp ─────────────────────────────────────────────────────────
  /** A foil bag of crisps, open at the top; its origin is the middle of its bottom. */
  p23ChipBag: [
    {
      d: 'M-11 0L-12.6 -20L-10 -23.2L-6 -21.4L-2 -23.8L2 -21.4L6 -23.8L10 -21.4L12.6 -20L11 0Z',
      fill: 'fxOrange',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-12.2 -15L12.2 -15L11.8 -10L-11.8 -10Z', fill: 'fxGold' },
    { d: 'M-9.6 -20.6Q0 -18.4 9.6 -20.6', stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: CHIP_LOGO, fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: 'M-3.6 -7.4Q-1.6 -8.6 0.4 -7.4T4 -7.2', stroke: 'fxOrange', width: 0.8 },
    { d: 'M-8.6 -18L-7.6 -3M8.4 -17.4L7.6 -3', stroke: 'fxWhite', width: 1.1, opacity: 0.45 },
    { d: 'M-12.2 -15L12.2 -15M-11.8 -10L11.8 -10', stroke: 'outline', width: 0.9 },
  ],
  /** One crisp: pale gold, rippled, its edge curling into shadow, a few toasted spots. */
  p23Chip: [
    { d: CHIP, fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: CHIP, fill: 'fxWhite', opacity: 0.38 },
    { d: CHIP_CURL, fill: 'fxOrange', opacity: 0.55 },
    { d: 'M-5 -1.6Q-3 -3 -1 -1.8T3 -1.8T5.4 -1.2M-4.4 1.4Q-2.4 0 -0.4 1.2T3.6 1.2', stroke: 'fxOrange', width: 0.8, opacity: 0.7 },
    { d: circle(-2.6, -0.2, 0.55) + circle(2, -3.2, 0.45) + circle(3.6, 2, 0.5) + circle(-4.8, 2, 0.4), fill: 'fxBrown', opacity: 0.75 },
    { d: 'M-5.2 -2.6Q-3.8 -4 -1.6 -3.8', stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
    { d: CHIP, stroke: 'outline', width: 1.2 },
  ],
  /** A crumb of crisp, flung out glittering. */
  p23ChipShard: [{ d: 'M-1.6 -1.2L1.8 -1.6L0.2 1.8Z', fill: 'fxGold', stroke: 'outline', width: 0.6 }],
  /** The light the crisp seems to give off in the slow motion. */
  p23ChipGlow: [
    { d: circle(0, 0, 22), fill: 'softGold', opacity: 0.8 },
    { d: circle(0, 0, 12), fill: 'glowGold', opacity: 0.85 },
  ],
  /** The instant of the bite: a burst of golden light. Let it grow and fade as a particle. */
  p23CrunchBurst: [
    { d: circle(0, 0, 20), fill: 'glowGold' },
    { d: star(10, 22, 8), fill: 'fxWhite', opacity: 0.9 },
  ],

  // ── the crouching detective ───────────────────────────────────────────
  /** The back of a wooden chair, behind it. Place it at the body's own height. */
  p23ChairBack: [
    { d: CHAIR_POSTS, stroke: 'outline', width: 6.6 },
    { d: CHAIR_POSTS, stroke: 'wood', width: 3.6 },
    { d: 'M-38 -27Q0 -36 38 -27L38 -35.4Q0 -44.4 -38 -35.4Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-32 -33.6Q0 -41 32 -33.6', stroke: 'woodLight', width: 1.1, opacity: 0.8 },
  ],
  /** The chair's seat edge, resting on the ground, in front of it. */
  p23ChairSeat: [
    { d: 'M-39 20.6H39V26.4H-39Z', fill: 'woodLight', stroke: 'outline', width: O },
  ],
  /** Two knees in dark denim drawn up to its chin, bare toes curled over the seat's edge. Centre it on the body. */
  p23Knees: [
    {
      d: 'M-19 27.4q1.4 -3.4 2.8 0q1.4 -3.4 2.8 0q1.4 -3.4 2.8 0q1.4 -3.4 2.8 0ZM8 27.4q1.4 -3.4 2.8 0q1.4 -3.4 2.8 0q1.4 -3.4 2.8 0q1.4 -3.4 2.8 0Z',
      fill: 'shade',
      stroke: 'outline',
      width: 1.1,
    },
    { d: SHINS, fill: 'fxBlue', stroke: 'outline', width: O },
    { d: SHINS, fill: 'fxBlack', opacity: 0.32 },
    { d: 'M-6.6 24C-5.6 16 -6 10 -8.4 7.4C-4.6 9 -3.6 15 -4.2 24ZM15 24C16 16 15.6 10 13.2 7.4C17 9 18 15 17.4 24Z', fill: 'fxBlack', opacity: 0.3 },
    { d: ellipse(-11.6, 9.4, 3.6, 2.2) + ellipse(9.4, 9.4, 3.6, 2.2), fill: 'fxWhite', opacity: 0.3 },
    { d: 'M-12.6 13V24M8.4 13V24', stroke: 'fxGold', width: 0.6, opacity: 0.5 },
    { d: SHINS, stroke: 'outline', width: O },
  ],
  /** Dark rings under both eyes, from too many sleepless nights. Centre it between the eyes. */
  p23EyeRings: [
    { d: ellipse(-10.4, 1.2, 6.4, 2.6) + ellipse(10.4, 1.2, 6.4, 2.6), fill: 'softPurple', opacity: 0.6 },
    { d: 'M-16.2 0Q-10.4 4.6 -4.6 0M4.6 0Q10.4 4.6 16.2 0', stroke: 'fxPurple', width: 2.6, opacity: 0.85 },
    { d: 'M-14.6 3.6Q-10.4 6.2 -6.2 3.6M6.2 3.6Q10.4 6.2 14.6 3.6', stroke: 'fxPurple', width: 1.3, opacity: 0.55 },
  ],

  // ── the deduction ─────────────────────────────────────────────────────
  /** A red bow tie. */
  p23BowTie: [
    { d: 'M-1.8 -1.6L-9.8 -5.6Q-11.4 0 -9.8 5.6L-1.8 1.6ZM1.8 -1.6L9.8 -5.6Q11.4 0 9.8 5.6L1.8 1.6Z', fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: 'M-2.6 -2.6H2.6V2.6H-2.6Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-8.6 -3.2Q-6 -1.6 -4.4 -1.4M8.6 -3.2Q6 -1.6 4.4 -1.4', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
  ],
  /** Everything behind it gone dark for the moment it understands: deep blue-black, fading out at its edge. */
  p23DarkField: [
    { d: circle(0, 0, 130), fill: 'softBlack', opacity: 0.97 },
    { d: circle(0, -6, 80), fill: 'softBlack', opacity: 0.6 },
    { d: circle(0, -10, 60), fill: 'softBlue', opacity: 0.35 },
  ],
  /** A crack of light that shoots through the dark as the idea lands: 100 long to the right of its origin. */
  p23Insight: [
    { d: ellipse(50, 0, 58, 10), fill: 'softCyan', opacity: 0.85 },
    { d: INSIGHT, stroke: 'fxCyan', width: 5.4, opacity: 0.6 },
    { d: INSIGHT + 'M30 2L36 9L40 7M60 1.4L64 -7L68 -8M88 1L92 7', stroke: 'fxCyan', width: 2.6 },
    { d: INSIGHT, stroke: 'fxWhite', width: 1.8 },
    { d: 'M30 2L36 9M60 1.4L64 -7M88 1L92 7', stroke: 'fxWhite', width: 0.9 },
    { d: circle(100, -1, 4), fill: 'glowCyan' },
  ],
  /** A hand pointing hard to the right, index finger straight out, thumb up; origin at the fist. */
  p23PointHand: [
    { d: 'M2.6 -4H16Q18.6 -4 18.6 -2.3Q18.6 -0.6 16 -0.6H2.6Z', fill: 'body', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, 0.4, 6.6, 5.8), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-2 -4.4Q-0.6 -9 3.4 -8.2Q5.4 -6.8 3.4 -4.2Z', fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M1 1Q4.4 0.6 5.6 2.2M0.4 3.6Q3.6 3.4 4.6 5', stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: 'M-4 -2.6Q-2.6 -4.4 -0.4 -4.6M6 -3.2H14', stroke: 'paper', width: 0.9, opacity: 0.55 },
  ],
  /** The culprit: a figure all in shadow but for its white eyes, rimmed in cold light so it shows on the dark. Its feet are at the origin. */
  p23Culprit: [
    { d: circle(0, -22, 28), fill: 'softBlue', opacity: 0.45 },
    { d: circle(0, -22, 22), fill: 'fxBlack', stroke: 'fxGrey', width: 1.6 },
    { d: 'M-15 -36Q-6 -44 6 -43', stroke: 'fxGrey', width: 1.4, opacity: 0.8 },
    { d: 'M-12.4 -24.6Q-8.4 -28.6 -4 -26.2Q-7.6 -22.8 -12.4 -24.6ZM12.4 -24.6Q8.4 -28.6 4 -26.2Q7.6 -22.8 12.4 -24.6Z', fill: 'fxWhite' },
    { d: 'M-6 -12Q0 -9.6 6 -12', stroke: 'fxWhite', width: 1.3, opacity: 0.85 },
  ],
  /** The same figure, startled: eyes gone round, mouth agape. */
  p23CulpritShock: [
    { d: circle(0, -22, 28), fill: 'softBlue', opacity: 0.45 },
    { d: circle(0, -22, 22), fill: 'fxBlack', stroke: 'fxGrey', width: 1.6 },
    { d: 'M-15 -36Q-6 -44 6 -43', stroke: 'fxGrey', width: 1.4, opacity: 0.8 },
    { d: circle(-8, -25, 4) + circle(8, -25, 4), fill: 'fxWhite' },
    { d: circle(-8, -25, 1.2) + circle(8, -25, 1.2), fill: 'fxBlack' },
    { d: ellipse(0, -12, 3, 3.6), fill: 'fxWhite', opacity: 0.9 },
  ],

  // ── the command ───────────────────────────────────────────────────────
  /** A long dark cape hanging behind it, its red lining showing at the hem. */
  p23CapeRest: [
    { d: 'M-24 -14Q-38 6 -40 29H40Q38 6 24 -14Z', fill: 'fxBlack', stroke: 'fxPurple', width: 1.6 },
    { d: 'M-38.6 23Q0 18 38.6 23L40 29H-40Z', fill: 'fxRed', opacity: 0.9 },
    { d: 'M-31 2Q-35 14 -36 22M31 2Q35 14 36 22', stroke: 'fxPurple', width: 1, opacity: 0.6 },
    { d: 'M-24 -14Q0 -19 24 -14', stroke: 'fxGold', width: 1.8 },
  ],
  /** The same cape flung out to the left in a great billow, its red lining showing. */
  p23CapeSwept: [
    { d: 'M22 -14Q36 6 38 29Q10 31 -18 28Q-44 31 -62 24Q-71 4 -78 -20Q-58 -10 -44 -14Q-30 -17 -20 -14Z', fill: 'fxBlack', stroke: 'fxPurple', width: 1.8 },
    { d: 'M-20 -12Q-36 -9 -52 -10Q-65 -12 -74 -16Q-67 2 -59 20Q-42 17 -26 20Q-18 4 -20 -12Z', fill: 'fxRed', opacity: 0.92 },
    { d: 'M-26 -8Q-34 6 -38 18M-44 -8Q-52 4 -52 17M-60 -11Q-64 0 -62 12', stroke: 'fxBlack', width: 1.2, opacity: 0.4 },
    { d: 'M-70 -14Q-66 0 -60 16', stroke: 'fxPink', width: 1, opacity: 0.6 },
    { d: 'M-24 -14Q0 -19 24 -14', stroke: 'fxGold', width: 1.8 },
  ],
  /** A hand with its fingers spread wide, laid over one eye. */
  p23SplayHand: [
    { d: SPLAY, stroke: 'outline', width: 5.8 },
    { d: ellipse(0, 4, 6.8, 6), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: SPLAY, stroke: 'body', width: 3.2 },
    { d: ellipse(0, 4, 5.9, 5.1), fill: 'body' },
    { d: 'M-3 6.4Q0 8 3 6.4', stroke: 'shade', width: 1.1 },
  ],
  /** A winged mark that glows in the commanding eye. Centre it on the eye. */
  p23Sigil: [
    { d: circle(0, 0, 6.4), fill: 'fxRed', opacity: 0.35 },
    { d: 'M0 -1.2L-5.6 -5.4Q-3.4 -1.2 -4.8 2.4L0 0.8L4.8 2.4Q3.4 -1.2 5.6 -5.4Z', fill: 'fxPink', stroke: 'fxWhite', width: 0.6 },
    { d: 'M-1 1.4L0 5L1 1.4Z', fill: 'fxPink' },
    { d: 'M0 -3.2L1.2 -1.2L0 0.6L-1.2 -1.2Z', fill: 'fxWhite' },
  ],
  /** The winged mark flying as a bird of red light, from one eye to another. */
  p23SigilBird: [
    { d: circle(0, 0, 16), fill: 'softRed' },
    { d: circle(0, 0, 8), fill: 'glowRed' },
    { d: 'M0 -2L-11 -10Q-6.6 -2 -9.4 4.6L0 1.4L9.4 4.6Q6.6 -2 11 -10Z', fill: 'fxRed', stroke: 'fxPink', width: 1 },
    { d: 'M-2 2L0 9L2 2Z', fill: 'fxRed', stroke: 'fxPink', width: 0.8 },
    { d: 'M0 -5L2 -1.8L0 1L-2 -1.8Z', fill: 'fxWhite' },
  ],
  /** A spark of red light trailing the mark. */
  p23RedSpark: [{ d: circle(0, 0, 3), fill: 'glowRed' }],
  /** A ring of red light rolling outward: let it grow and fade as a particle. */
  p23RedRing: [
    { d: circle(0, 0, 30), stroke: 'fxRed', width: 3.4 },
    { d: circle(0, 0, 26), stroke: 'fxPink', width: 1.2, opacity: 0.6 },
  ],
  /** Thin red rims round both eyes of a little copy of it. Place and scale it exactly like that copy. */
  p23RedRims: [
    { d: ellipse(-10.4, -2.5, 6.6, 12.6) + ellipse(10.4, -2.5, 6.6, 12.6), stroke: 'fxRed', width: 2.2 },
    { d: ellipse(-10.4, -2.5, 8.4, 14.4) + ellipse(10.4, -2.5, 8.4, 14.4), stroke: 'fxPink', width: 1, opacity: 0.5 },
  ],

  // ── the smug little grin ──────────────────────────────────────────────
  /** Somebody else's thought, overheard: a cloud of scribble. */
  p23Thought: [
    { d: CLOUD + CLOUD_TRAIL, fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: 'M-10 -1Q-8 -5 -6 -1T-2 -1T2 -1T6 -1T10 -1M-7 3.6Q-5 0.4 -3 3.6T1 3.6T5 3.6', stroke: 'outline', width: 1.2 },
  ],
  /** The same cloud with a thought in it that comes as a shock. */
  p23ThoughtShock: [
    { d: CLOUD + CLOUD_TRAIL, fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: 'M-11 2.6L-7.6 -4L-4.4 2.4L-0.8 -5L2.4 1.6', stroke: 'fxRed', width: 1.6 },
    { d: 'M8 -6.6V-0.4', stroke: 'fxRed', width: 2 },
    { d: circle(8, 3, 1.1), fill: 'fxRed' },
  ],
  /** Two little dark cone-shaped hair clips on top of its head. Place it at the body's centre. */
  p23HairCones: [
    { d: 'M-21.4 -14.6L-12.6 -21.2Q-17.6 -26 -22.8 -27.4Q-23.4 -20.8 -21.4 -14.6Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.3 },
    { d: 'M12.6 -21.2L21.4 -14.6Q23.4 -20.8 22.8 -27.4Q17.6 -26 12.6 -21.2Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.3 },
    { d: 'M-21 -19Q-20.6 -23.4 -21.6 -25.6M20.6 -19.6Q21 -23.4 21.6 -25.6', stroke: 'fxWhite', width: 0.9, opacity: 0.55 },
  ],
  /** A soft rosy glow behind a very pleased face. */
  p23SmugGlow: [{ d: circle(0, 0, 60), fill: 'softPink', opacity: 0.7 }],
  /** Shocked lines dropping down the top of its face. */
  p23ShockLines: [
    {
      d: 'M-15 -20V-9M-10 -23V-6M-5 -24.4V-10M0 -25V-6M5 -24.4V-10M10 -23V-6M15 -20V-9',
      stroke: 'fxPurple',
      width: 1.5,
      opacity: 0.75,
    },
  ],

  // ── the bored psychic ─────────────────────────────────────────────────
  /** Two little pins standing up on its head like antennae. Place it at the body's centre. */
  p23PsiPins: [
    { d: 'M-11 -21L-15.6 -35M11 -21L15.6 -35', stroke: 'outline', width: 3.8 },
    { d: 'M-11 -21L-15.6 -35M11 -21L15.6 -35', stroke: 'fxWhite', width: 2 },
    { d: 'M-13.4 -28.2L-14.4 -31.2M13.4 -28.2L14.4 -31.2', stroke: 'fxCyan', width: 2.6 },
    { d: circle(-16.2, -37.4, 3) + circle(16.2, -37.4, 3), fill: 'fxPink', stroke: 'outline', width: 1.2 },
    { d: circle(-17, -38.4, 0.9) + circle(15.4, -38.4, 0.9), fill: 'fxWhite', opacity: 0.85 },
  ],
  /** Glasses with green-tinted oval lenses and pale frames. Centre it between the eyes. */
  p23GreenSpecs: [
    { d: ellipse(-10.4, 0, 8.4, 7.6) + ellipse(10.4, 0, 8.4, 7.6), fill: 'fxGreen', opacity: 0.3 },
    { d: OVAL_RIMS, stroke: 'outline', width: 2.8 },
    { d: OVAL_RIMS, stroke: 'fxWhite', width: 1.3 },
    { d: 'M-15.4 -3Q-13.4 -5.6 -10.2 -6M5.4 -3Q7.4 -5.6 10.6 -6', stroke: 'fxWhite', width: 1, opacity: 0.75 },
  ],
  /** A soft ring of psychic push round whatever it glances at. */
  p23PsiRing: [
    { d: circle(0, 0, 14), fill: 'softCyan', opacity: 0.3 },
    { d: circle(0, 0, 10), stroke: 'fxCyan', width: 1.6 },
    { d: circle(0, 0, 7), stroke: 'fxGreen', width: 1, opacity: 0.6 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
