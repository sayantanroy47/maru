/**
 * Sprite pack for superpower pack 25. Every name here starts with `p25`, so
 * no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { O, circle, ellipse, noise, r2, rays, star, tilted } from '../shape-kit';
import type { Shape } from '../shapes';

// ── the clap that swaps places ──────────────────────────────────────────────

const STONE = 'M-6.8 1.4L-4.6 -4.8L1.6 -6.8L6.4 -2.8L6.6 3.4L1.4 6.4L-4.4 5.6Z';
/** Tufts and pebbles along the ground line. */
const GROUND_BITS =
  'M-196 0l2 -4.4l1.6 3.6l2 -5l1.4 5.8M-118 0l1.8 -3.8l1.6 3.4l2 -4.6l1.2 5M-34 0l1.6 -3.4l1.8 3M58 0l2 -4.6l1.4 3.8l2 -5l1.4 5.8M146 0l1.8 -4l1.6 3.4l2 -4.8l1.2 5.4M206 0l1.6 -3.2l1.8 3';

// ── the rabbits ─────────────────────────────────────────────────────────────

/** A small white rabbit sitting up, facing `s` (1 is +x). Feet on y = 0. */
function bunnySit(s: number): Shape[] {
  const x = (v: number): number => r2(v * s);
  const silhouette =
    ellipse(x(-1), -5.4, 7, 5.4) +
    circle(x(4.4), -11.4, 4.2) +
    circle(x(-7.8), -5, 2.1) +
    tilted(x(2.6), -18, 5.6, 1.8, -90 - 12 * s) +
    tilted(x(6.2), -17.6, 5.4, 1.8, -90 + 10 * s);
  return [
    { d: silhouette, stroke: 'outline', width: 2.8 },
    { d: silhouette, fill: 'fxWhite' },
    { d: tilted(x(2.6), -18, 3.8, 0.7, -90 - 12 * s) + tilted(x(6.2), -17.6, 3.6, 0.7, -90 + 10 * s), fill: 'fxPink', opacity: 0.85 },
    { d: `M${x(-3)} -0.2H${x(2.6)}M${x(-5.6)} -6Q${x(-3)} -3 ${x(0)} -4.4`, stroke: 'fxGrey', width: 1 },
    { d: circle(x(6), -12, 1.15), fill: 'fxRed' },
    { d: circle(x(8.4), -10.4, 0.8), fill: 'fxPink' },
  ];
}

/** The same rabbit at full stretch mid-hop, ears laid back, facing `s`. Centred on its middle. */
function bunnyHop(s: number): Shape[] {
  const x = (v: number): number => r2(v * s);
  const silhouette =
    tilted(0, 0, 8.6, 4.4, -12 * s) +
    circle(x(7.6), -3.8, 3.9) +
    circle(x(-8.4), -1.6, 1.9) +
    tilted(x(1.6), -6.4, 5.4, 1.5, 18 * s) +
    tilted(x(2.4), -8.6, 5, 1.5, 34 * s) +
    tilted(x(-9), 3.4, 3.6, 1.4, 10 * s) +
    ellipse(x(8.6), 3, 2.2, 1.2);
  return [
    { d: silhouette, stroke: 'outline', width: 2.8 },
    { d: silhouette, fill: 'fxWhite' },
    { d: tilted(x(2), -6.6, 3.6, 0.6, 18 * s), fill: 'fxPink', opacity: 0.85 },
    { d: `M${x(-4)} 1.6Q${x(0)} 3.4 ${x(4)} 2`, stroke: 'fxGrey', width: 1 },
    { d: circle(x(8.8), -4.4, 1.1), fill: 'fxRed' },
    { d: circle(x(11.2), -3, 0.75), fill: 'fxPink' },
  ];
}

const CROWD_ROWS = 6;

/**
 * A wall of rabbits piled along the ground, base on y = 0: rows of them from
 * the top of the pile (furthest back, drawn first) down to the ground (in
 * front), so each row's outlines show over the one behind. Two seeds give two
 * drawings to flick between, so the pile churns.
 */
function rabbitCrowd(seed: number, wide: number, high: number): Shape[] {
  const shapes: Shape[] = [{ d: ellipse(0, 1.4, wide + 10, 6), fill: 'softBlack', opacity: 0.8 }];
  let inner = '';
  let eyes = '';
  let backs = '';
  for (let row = 0; row < CROWD_ROWS; row++) {
    const down = row / (CROWD_ROWS - 1);
    let d = '';
    for (let col = -15; col <= 15; col++) {
      const x = col * 8.6 + (row % 2) * 4.3 + (noise(col + row * 31, seed) - 0.5) * 4;
      if (Math.abs(x) > wide - 4) continue;
      // How high the pile stands here: a long, low wave, highest in the middle.
      const top = high * Math.max(0, 1 - (x / wide) ** 2) ** 0.75;
      if (top < 14 + 10 * (1 - down)) continue;
      const feet = r2(-(top - 13) * (1 - down) - 1 + 2 * noise(col * 5 + row, seed + 11));
      const s = noise(col * 3 + row * 7, seed + 5) > 0.5 ? 1 : -1;
      const tip = noise(col + row * 13, seed + 2) * 14 - 7;
      const cx = r2(x);
      d +=
        ellipse(cx, r2(feet - 5), 6.4, 5) +
        circle(r2(x + 4 * s), r2(feet - 9.6), 3.8) +
        tilted(r2(x + 2.4 * s), r2(feet - 16.4), 4.8, 1.6, -90 - 14 * s + tip) +
        tilted(r2(x + 5.4 * s), r2(feet - 16), 4.6, 1.6, -90 + 8 * s + tip);
      inner += tilted(r2(x + 2.4 * s), r2(feet - 16.4), 3.2, 0.6, -90 - 14 * s + tip);
      eyes += circle(r2(x + 5.6 * s), r2(feet - 10.2), 0.95);
      backs += `M${r2(x - 5 * s)} ${r2(feet - 2.4)}Q${r2(x - 2 * s)} ${r2(feet - 7.4)} ${r2(x + 2 * s)} ${r2(feet - 8)}`;
    }
    shapes.push({ d, stroke: 'outline', width: 2.3 }, { d, fill: 'fxWhite' });
  }
  shapes.push({ d: backs, stroke: 'fxGrey', width: 0.9, opacity: 0.55 });
  shapes.push({ d: inner, fill: 'fxPink', opacity: 0.85 });
  shapes.push({ d: eyes, fill: 'fxRed' });
  return shapes;
}

// ── the hammer and nails ────────────────────────────────────────────────────

/** Three long nails fanned up out of a fist, from the fist at the origin. */
const NAIL_PATHS = 'M-3.4 -1L-9.6 -25M0 -2L0 -27.6M3.4 -1L9.4 -24.6';
/** The great boulder, its base on y = 0, and the jagged line it splits along. */
const BOULDER = 'M-36 0C-40 -12 -40 -30 -30 -44C-20 -58 0 -64 16 -58C32 -51 40 -34 39 -16C38.6 -8 37 -3 34 0Z';
const SPLIT_LINE = 'L-26 -31L-14 -25L-2 -32L10 -26L24 -31L39.2 -21';
const BOULDER_TOP = `M-38.6 -27C-38.4 -33 -35 -39 -30 -44C-20 -58 0 -64 16 -58C32 -51 40 -34 39.2 -21L24 -31L10 -26L-2 -32L-14 -25L-26 -31Z`;
const BOULDER_BASE = `M-38.6 -27${SPLIT_LINE}C38.8 -12 37.4 -4 34 0H-36C-39.4 -9 -40 -18 -38.6 -27Z`;
const BOULDER_SHADE = 'M16 -58C32 -51 40 -34 39 -16C38.6 -8 37 -3 34 0H24C30 -16 30 -40 16 -58Z';
const BOULDER_LIGHT = 'M-30 -40C-24 -50 -12 -57 0 -58C-10 -53 -20 -46 -25 -36Z';
const BOULDER_GRAIN = 'M-20 -14L-14 -11L-15 -6M6 -46L10 -41M14 -12L20 -9L19 -4M-28 -38L-24 -35M-32 -10L-28 -8';
/** Cracks running from the three nails across the stone and along the line it will split on. */
const ROCK_CRACK =
  'M-36 -44L-28 -40L-22 -43L-14 -36L-6 -40L2 -34M-39 -31L-26 -31L-14 -25L-2 -32L10 -26L24 -31L39 -21M-38 -18L-28 -20L-20 -15L-10 -18L-2 -12L8 -15M-14 -36L-14 -25M-2 -32L2 -34L6 -44L12 -50M10 -26L14 -17L22 -14M-20 -15L-18 -6';
/** Black, sketchy lines along the edges of the blue energy. */
const SKETCH_EDGE = 'M-16 -5L-11 -3.4L-7 -6.2L-2 -3.8L3 -6.4L8 -4L13 -5.6L17 -2.4M-16 5L-11 3.4L-7 6.2L-2 3.8L3 6.4L8 4L13 5.6L17 2.4';
const CRACKLE = 'M-9 0.6L-5 -3L-2 2.4L2 -2.6L5 1.6L9 -1';

// ── the takeover ────────────────────────────────────────────────────────────

/** A brush stroke from one point to another, fat in the middle and pointed at both ends. */
function taper(x1: number, y1: number, x2: number, y2: number, fat: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / len) * fat;
  const ny = ((x2 - x1) / len) * fat;
  return `M${r2(x1)} ${r2(y1)}Q${r2(mx + nx)} ${r2(my + ny)} ${r2(x2)} ${r2(y2)}Q${r2(mx - nx)} ${r2(my - ny)} ${r2(x1)} ${r2(y1)}Z`;
}
/** Both sides at once, mirrored about x = 0. */
const both = (x1: number, y1: number, x2: number, y2: number, fat: number): string => taper(x1, y1, x2, y2, fat) + taper(-x1, y1, -x2, y2, -fat);

/** The ink markings, in face units (the eyes at ±10.4, -2.5): first the inner ends of the cheek bars. */
const MARKS_START = both(16.4, 4.4, 21, 3.8, 2.4) + both(16.8, 8.8, 20.6, 9, 2);
/** The cheek bars full length, two on each side, out to the edge of the face. */
const MARKS_CHEEKS = both(15.6, 4.6, 25.6, 2.8, 3) + both(16.2, 9.6, 24.6, 10.2, 2.6);
/** The brow: a bar across with a point dropping to the nose, and a shorter arc above. */
const MARKS_BROW =
  'M-10 -17Q0 -21.8 10 -17Q4.8 -15.4 1.8 -15.2L0 -11L-1.8 -15.2Q-4.8 -15.4 -10 -17Z' + taper(-5.4, -22.6, 5.4, -22.6, -2.2);
/** The temples, the last to come through. */
const MARKS_TEMPLES = both(15.4, -13.2, 22, -15.8, 2.2);
/** Down its sides and across its lower half, in body units. */
const MARKS_SIDES = both(-24.6, 9.6, -18.4, 18.8, -2.8) + both(-21.4, 15.6, -14.4, 22.4, -2.6) + taper(-6, 21.4, 6, 21.4, 2.2);
// ── the faces it peels off ──────────────────────────────────────────────────
// Each mask is drawn from its left edge, the hinge it peels about: the face's
// centre is at (22, 0), its eyes at (11.6, -2.5) and (32.4, -2.5).

const MASK = ellipse(22, 0.4, 22.6, 17.2);
const MASK_BASE: Shape = { d: MASK, fill: 'body', stroke: 'outline', width: 1.1 };

// ── the giant folding multi-tool ────────────────────────────────────────────

const TOOL_HANDLE = 'M0 -8H-51Q-58 -8 -58 0Q-58 8 -51 8H0Q8 8 8 0Q8 -8 0 -8Z';

// ── chopsticks ──────────────────────────────────────────────────────────────

const STICKS_OPEN = 'M0 -1.6L23 -5.2M0 1.4L23 3.6';
const STICKS_SHUT = 'M0 -1.6L23 -0.7M0 1.4L23 0.7';
const STICKS_GRIP = 'M0 -1.6L23.4 -2.3M0 1.4L23.4 2.3';
const STRANDS = 'M20.6 0Q18.4 5 20.8 9Q23 13 20.4 17.4M22.8 0.4Q25.2 5 23.2 9.6Q21.6 13 23.6 16.8M21.6 0.2Q21.2 6.4 22 12.6';

const sprites = {
  // ── the clap that swaps places ──────────────────────────────────────────
  /** A topknot: a tight bun of black hair tied on the crown, worn on its head. Body units. */
  p25Topknot: [
    { d: 'M-6.4 -23.6Q-6.6 -28 -3.6 -29.4H3.6Q6.6 -28 6.4 -23.6Q0 -26 -6.4 -23.6Z', fill: 'fxBlack', stroke: 'outline', width: 1.1 },
    { d: 'M-8 -34.4C-8 -40 -4 -42.6 0 -42.6C4 -42.6 8 -40 8 -34.4C8 -30.4 4.4 -28.4 0 -28.4C-4.4 -28.4 -8 -30.4 -8 -34.4Z', fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: 'M-5.6 -36.6C-5 -39.6 -2.6 -41 0.6 -41C-1.8 -39.6 -2.8 -37.6 -3 -34.6Z', fill: 'fxGrey', opacity: 0.9 },
    { d: 'M-6.2 -32.4Q-2 -30.4 3.4 -31.6M-1 -40.8Q3.4 -39.8 5.8 -35.6M-4.6 -26.4Q-1.6 -27.6 1.8 -27.4', stroke: 'fxGrey', width: 0.9, opacity: 0.75 },
    { d: 'M-4.6 -28.8Q0 -30.6 4.6 -28.8V-27.4Q0 -29.2 -4.6 -27.4Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 },
  ],
  /** A ring of displaced air where something has just been swapped in: a crisp white line, no glow. */
  p25SwapPop: [
    { d: circle(0, 0, 26), stroke: 'outline', width: 4 },
    { d: circle(0, 0, 26), stroke: 'fxWhite', width: 2 },
    { d: rays(10, 29, 35), stroke: 'fxWhite', width: 1.6 },
  ],
  /** A long strip of ground with tufts and a soft shadow: where things stand once the camera pulls back. */
  p25Ground: [
    { d: ellipse(0, 4, 240, 8), fill: 'softBlack', opacity: 0.55 },
    { d: 'M-240 0H240', stroke: 'fxGrey', width: 1.2, opacity: 0.5 },
    { d: GROUND_BITS, stroke: 'fxGrey', width: 1.1, opacity: 0.7 },
    { d: circle(-150, 1.6, 1.4) + circle(-70, 2, 1.1) + circle(18, 1.4, 1.3) + circle(104, 2, 1.1) + circle(180, 1.6, 1.4), fill: 'fxGrey', opacity: 0.6 },
  ],
  /** The sharp lines of a clap, round the palms. No light: just the smack. */
  p25ClapLines: [
    { d: rays(12, 9, 19), stroke: 'outline', width: 3.4 },
    { d: rays(12, 9, 19), stroke: 'fxWhite', width: 1.5 },
    { d: rays(6, 21, 25), stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
  ],
  /** A fist-sized stone, thrown up to swap with. */
  p25Stone: [
    { d: STONE, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M1.6 -6.8L6.4 -2.8L6.6 3.4L1.4 6.4L-1 3.2L2 -1Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-4.6 -4.8L1.6 -6.8L0 -3.4L-3.6 -2Z', fill: 'fxWhite', opacity: 0.45 },
    { d: 'M-3.2 0.4L-0.6 1.4M-2.4 3.6L0 3', stroke: 'outline', width: 1, opacity: 0.55 },
  ],

  // ── the rabbits ─────────────────────────────────────────────────────────
  /** Both hands laced into a rabbit's head: two fingers up for the ears, its nose to +x. */
  p25RabbitSign: [
    { d: ellipse(0.6, -2, 16, 18), fill: 'softBlack', opacity: 0.75 },
    { d: 'M-5.2 -2.4C-8.4 -10.6 -7.6 -20 -4 -20.8C-0.6 -21.2 0.4 -11.6 -0.4 -3Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M-4.4 -6Q-5.6 -13 -4 -18.2', stroke: 'shade', width: 1.6 },
    { d: 'M0.6 -2.6C1 -10.6 3.6 -18.4 7 -18.4C9.8 -18.2 9 -9.6 5 -2Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M5.6 -15.6Q4.4 -10.4 2.8 -5.4', stroke: 'shade', width: 1.6 },
    { d: ellipse(-2.6, 2.4, 9.8, 7), fill: 'body', stroke: 'outline', width: O },
    { d: tilted(4.4, 3.8, 8.6, 5.6, -8), fill: 'body', stroke: 'outline', width: O },
    { d: 'M-0.6 7.2Q3 9 8.2 7M-8.4 6Q-6 7.8 -3.4 7.6M-3 1.4Q-1.6 3 -2.8 4.6', stroke: 'shade', width: 1.2 },
    { d: 'M-9.6 -0.6Q-6 -4.2 -1 -3.6M2 -0.6Q7 -2.2 11.4 1.2M-6.4 -17.6Q-5.4 -19.8 -3.4 -19.8M4.6 -16.8Q6 -18 7.6 -17.4', stroke: 'paper', width: 1.1, opacity: 0.6 },
    { d: circle(6, 0.8, 1.3), fill: 'outline' },
  ],
  /** The puppet's shadow on the ground: a rabbit's head with two long ears, lying flat. */
  p25RabbitShadow: [
    { d: ellipse(1, 0, 18, 4.6), fill: 'softPurple', opacity: 0.6 },
    {
      d: 'M-14 0C-14 -3.6 -6.6 -4.6 0 -4.2C4.4 -4 8 -3.2 9.4 -1.8L12 -10L13 -2L17.6 -8.6L15.8 -0.2C13.8 2.6 6.6 3.4 0 3.4C-7.6 3.6 -14 3 -14 0Z',
      fill: 'fxBlack',
      stroke: 'fxPurple',
      width: 0.9,
    },
  ],
  /** Its shadow spread into a pool on the ground: black, with a purple sheen at the rim. Stretch it with `sx`. */
  p25ShadowPool: [
    { d: ellipse(0, 0, 40, 7.6), fill: 'softPurple', opacity: 0.75 },
    { d: ellipse(0, 0, 32, 4.6), fill: 'fxBlack', stroke: 'fxPurple', width: 1.1 },
    { d: 'M-20 -1.4Q-8 -3.2 4 -2.6M10 1.6Q18 1 24 -0.6', stroke: 'fxPurple', width: 0.9, opacity: 0.8 },
  ],
  /** A rabbit sitting up, facing +x; feet on y = 0. */
  p25BunnyR: bunnySit(1),
  /** A rabbit sitting up, facing -x. */
  p25BunnyL: bunnySit(-1),
  /** A rabbit mid-hop, going to +x. */
  p25HopR: bunnyHop(1),
  /** A rabbit mid-hop, going to -x. */
  p25HopL: bunnyHop(-1),
  /** A long wall of rabbits along the ground, base on y = 0, high enough to bury it. Flick with B. */
  p25FloodA: rabbitCrowd(1, 124, 62),
  p25FloodB: rabbitCrowd(2, 124, 62),
  /** A tall mound of them, heaped over it in front. Flick with B. */
  p25MoundA: rabbitCrowd(3, 44, 70),
  p25MoundB: rabbitCrowd(4, 44, 70),

  // ── the hammer and nails ────────────────────────────────────────────────
  /** A claw hammer held at the bottom of its handle (the origin), head up, striking face to +x. */
  p25Hammer: [
    { d: 'M-2 5V-22H2V5Q0 6.8 -2 5Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-2 -1H2M-2 2H2', stroke: 'woodLight', width: 1.1 },
    { d: 'M-4.4 -28.4C-8.6 -28.6 -11.6 -27 -13.4 -23C-10.4 -25.2 -7.4 -25.4 -4.4 -24.8Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M-4.4 -29.6H8.6Q10.4 -29.6 10.4 -27.8V-23.4Q10.4 -21.6 8.6 -21.6H-4.4Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M8.4 -28.6V-22.6', stroke: 'metalShade', width: 1.6 },
    { d: 'M-2.4 -27.6H6.6', stroke: 'fxWhite', width: 1, opacity: 0.75 },
  ],
  /** A fist with three long nails fanned up between its fingers. */
  p25NailFan: [
    { d: NAIL_PATHS, stroke: 'outline', width: 3.6 },
    { d: NAIL_PATHS, stroke: 'metal', width: 1.8 },
    { d: 'M-8.8 -22.6L-3.6 -2.6M0.8 -25V-3M8.8 -22.2L4 -2.4', stroke: 'fxWhite', width: 0.6, opacity: 0.8 },
    { d: 'M-12 -26.6L-7.4 -24.6M-2 -28.4H2M7.2 -24.4L11.8 -26', stroke: 'outline', width: 3 },
    { d: circle(0, 1, 5.8), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-3 -1.4Q-1.6 0 -3 1.4M0 -2Q1.4 -0.4 0 1M3 -1.4Q4.4 0 3 1.4', stroke: 'shade', width: 1 },
  ],
  /** The charge in those nails: a blue glow round each, black crackle along the edges. */
  p25NailFanGlow: [
    { d: ellipse(0, -14, 17, 19), fill: 'softBlue' },
    { d: NAIL_PATHS, stroke: 'fxCyan', width: 5, opacity: 0.55 },
    { d: 'M-13 -24L-10.6 -18L-12.4 -12L-8.6 -6M13 -23L10.4 -17.6L12 -12L8.4 -6M-3.6 -27L-4.6 -20L-2.6 -14', stroke: 'fxBlack', width: 1.3 },
    { d: 'M-11 -26L-7 -19M0 -29V-22M10.6 -25.6L7 -19', stroke: 'fxWhite', width: 1.4, opacity: 0.85 },
  ],
  /** One long nail, point to +x. Lay `p25NailGlow` under it. */
  p25Nail: [
    { d: 'M-13 -1.3H10L15.6 0L10 1.3H-13Z', fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M-15.2 -4H-12.6V4H-15.2Z', fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M-12 -0.5H9.6', stroke: 'fxWhite', width: 0.6, opacity: 0.85 },
  ],
  /** The blue energy wrapped round a nail, sketched in black along its edges; along +x. */
  p25NailGlow: [
    { d: ellipse(1, 0, 23, 9), fill: 'softBlue' },
    { d: ellipse(1, 0, 18, 4.6), fill: 'glowBlue' },
    { d: SKETCH_EDGE, stroke: 'fxBlack', width: 1.5 },
    { d: SKETCH_EDGE, stroke: 'fxCyan', width: 0.5, opacity: 0.8 },
  ],
  /** The streak behind a nail shot like a bullet: a bar of blue light, sketched black at its edges, trailing to -x. */
  p25NailTrail: [
    { d: 'M-80 -4H-6V4H-80Z', fill: 'beamBlue' },
    { d: 'M-70 -5L-52 -3.8L-36 -5.4L-18 -4L-8 -4.8M-66 5L-46 3.8L-28 5.2L-10 4.2', stroke: 'fxBlack', width: 1.1, opacity: 0.85 },
    { d: 'M-60 -0.6H-8V0.6H-60Z', fill: 'fxWhite', opacity: 0.85 },
  ],
  /** A nail driven into stone, only its head and a little shaft showing, glowing; it went in towards +x. */
  p25NailStuck: [
    { d: circle(-5, 0, 12), fill: 'softBlue' },
    { d: circle(-5, 0, 6.4), fill: 'glowBlue' },
    { d: 'M-13 -6L-9 -3.6L-11 -8M-12 6L-8.4 3.6L-9.4 8.4M-1 -6L1.6 -9M-1 6L1.6 9', stroke: 'fxBlack', width: 1.2 },
    { d: 'M0 -3L3 -6M0 3L3 5.6M1 0H4.4', stroke: 'fxBlack', width: 1.3 },
    { d: 'M-11 -1.3H0V1.3H-11Z', fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M-13.2 -4H-10.6V4H-13.2Z', fill: 'metal', stroke: 'outline', width: 1 },
  ],
  /** The energy bursting out of a nail: a blue blast with a white-hot heart, spiked and sketched in black. */
  p25NailBurst: [
    { d: circle(0, 0, 28), fill: 'softBlue' },
    { d: circle(0, 0, 17), fill: 'glowBlue' },
    { d: rays(9, 17, 30), stroke: 'fxBlack', width: 2 },
    { d: star(9, 19, 8, -80), fill: 'fxBlue', stroke: 'fxBlack', width: 2.2, opacity: 0.9 },
    { d: star(7, 11, 5, -60), fill: 'fxCyan' },
    { d: rays(7, 6, 22), stroke: 'fxWhite', width: 1, opacity: 0.9 },
    { d: circle(0, 0, 4.4), fill: 'fxWhite' },
  ],
  /** A flick of black crackle with a blue edge: what the charged energy throws off. */
  p25Crackle: [
    { d: CRACKLE, stroke: 'fxBlue', width: 3 },
    { d: CRACKLE, stroke: 'fxBlack', width: 1.4 },
  ],
  /** The spark of the hammer meeting a nail. */
  p25Clink: [
    { d: rays(8, 5, 13), stroke: 'fxCyan', width: 1.6 },
    { d: star(4, 8, 1.8, -45), fill: 'fxWhite', stroke: 'fxCyan', width: 0.9 },
  ],
  /** The smear of the hammer's swing: a crescent of light over the top, from back left to front right. */
  p25SwingArc: [
    { d: 'M-24 -24Q-8 -40 12 -38Q32 -34 38 -12L33 -12Q28 -30 12 -33Q-6 -34 -20 -21Z', fill: 'fxWhite', opacity: 0.55 },
    { d: 'M-24 -24Q-8 -40 12 -38Q32 -34 38 -12', stroke: 'fxWhite', width: 1.8 },
    { d: 'M-12 -32Q4 -40 20 -36M8 -36Q26 -33 34 -18', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  /** The blue light of the burst, thrown wide over the face of the stone. */
  p25BlueHaze: [
    { d: circle(0, 0, 72), fill: 'softBlue' },
    { d: circle(0, 0, 34), fill: 'glowBlue', opacity: 0.6 },
  ],
  /** A great boulder, its base on y = 0. */
  p25Boulder: [
    { d: ellipse(0, 0.6, 42, 5), fill: 'softBlack' },
    { d: BOULDER, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-36 0C-38 -6 -39 -12 -39.4 -18Q-20 -8 0 -8Q20 -8 38.6 -14C38 -8 36.6 -3 34 0Z', fill: 'outline', opacity: 0.12 },
    { d: BOULDER_SHADE, fill: 'outline', opacity: 0.24 },
    { d: BOULDER_LIGHT, fill: 'fxWhite', opacity: 0.35 },
    { d: BOULDER_GRAIN, stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: 'M-34 -36Q-36 -24 -36 -10', stroke: 'fxWhite', width: 1.2, opacity: 0.4 },
  ],
  /** The boulder's top half, once split; drawn from the same origin as the whole. */
  p25BoulderTop: [
    { d: BOULDER_TOP, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M16 -58C32 -51 40 -34 39.2 -21L30 -27C30 -40 26 -50 16 -58Z', fill: 'outline', opacity: 0.24 },
    { d: BOULDER_LIGHT, fill: 'fxWhite', opacity: 0.35 },
    { d: 'M6 -46L10 -41M-28 -38L-24 -35', stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: `M-38.6 -27${SPLIT_LINE}`, stroke: 'paper', width: 1.4, opacity: 0.7 },
  ],
  /** The boulder's base, left standing; its broken top edge is fresh pale stone. */
  p25BoulderBase: [
    { d: ellipse(0, 0.6, 42, 5), fill: 'softBlack' },
    { d: BOULDER_BASE, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M39.2 -21C38.8 -12 37.4 -4 34 0H24C29 -8 30 -16 30 -26Z', fill: 'outline', opacity: 0.24 },
    { d: 'M-20 -14L-14 -11L-15 -6M14 -12L20 -9L19 -4M-32 -10L-28 -8', stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: `M-38.6 -27${SPLIT_LINE}`, stroke: 'paper', width: 2, opacity: 0.75 },
  ],
  /** Cracks running from the nails across the boulder, blazing blue from inside, sketched black. Same origin as the boulder. */
  p25RockCracks: [
    { d: ROCK_CRACK, stroke: 'softBlue', width: 9 },
    { d: ROCK_CRACK, stroke: 'fxBlack', width: 2.8 },
    { d: ROCK_CRACK, stroke: 'fxCyan', width: 1.3 },
    { d: ROCK_CRACK, stroke: 'fxWhite', width: 0.5 },
  ],
  /** A little straw doll standing on its own two straw legs; feet on y = 0. */
  p25StrawDoll: [
    {
      d: circle(0, -15.4, 4.2) + 'M-2.8 -12L-3.4 -5L-4.2 0H-1.4L0 -3.6L1.4 0H4.2L3.4 -5L2.8 -12ZM-2.8 -9.8H-9.6V-6.8H-2.8ZM2.8 -9.8H9.6V-6.8H2.8Z',
      stroke: 'outline',
      width: 2.6,
    },
    {
      d: circle(0, -15.4, 4.2) + 'M-2.8 -12L-3.4 -5L-4.2 0H-1.4L0 -3.6L1.4 0H4.2L3.4 -5L2.8 -12ZM-2.8 -9.8H-9.6V-6.8H-2.8ZM2.8 -9.8H9.6V-6.8H2.8Z',
      fill: 'woodLight',
    },
    { d: 'M-1.2 -18.6V-12.6M1.2 -18.6V-12.6M-1 -9.4V-4.6M1 -9.4V-4.6M-7.6 -8.3H-4.4M4.4 -8.3H7.6', stroke: 'wood', width: 0.8, opacity: 0.8 },
    { d: 'M-3 -12H3M-3.2 -6H3.2M-6.6 -10V-6.6M6.6 -10V-6.6', stroke: 'wood', width: 1.4 },
    { d: 'M-9.6 -8.3L-11.8 -9.8M-9.6 -8.3L-11.8 -6.8M9.6 -8.3L11.8 -9.8M9.6 -8.3L11.8 -6.8M0 -19.6L-1.2 -22M0 -19.6L1.2 -22', stroke: 'wood', width: 1 },
  ],

  // ── the other one takes over ────────────────────────────────────────────
  /** A small, foul, shrivelled thing, crooked at the joint, a pale nail at its tip and a paper seal round its base; tip up to +x. */
  p25Lump: [
    { d: ellipse(1, -2, 16, 11), fill: 'softPurple', opacity: 0.75 },
    { d: 'M-4 -7Q-2 -9.6 -4 -12.4M2 -8.6Q4 -11.4 2 -14.2M11 -12Q13 -14.4 11.4 -17', stroke: 'fxPurple', width: 1, opacity: 0.8 },
    {
      d: 'M-10 -3.4Q-5 -4.4 -1 -4.4Q1.4 -5.8 3 -5.8L8.6 -9.4Q11.4 -10.8 12.4 -8.2Q12.8 -6.4 10.8 -5.2L5.6 -1.6Q4.6 2.2 1.6 3.4Q-4 4.2 -10 3.4Q-11.2 0 -10 -3.4Z',
      fill: 'fxBrown',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-10 1.4Q-4 2.4 1.6 1.2Q4.2 -0.2 6.6 -2.4L5.6 -1.6Q4.6 2.2 1.6 3.4Q-4 4.2 -10 3.4Z', fill: 'outline', opacity: 0.35 },
    { d: 'M-1.6 -3.8Q-0.6 -0.4 -1.8 3M2 -4.6Q3 -1.6 2.2 2.4M6.6 -6.8Q7.6 -4.8 6.8 -2.8', stroke: 'outline', width: 0.85, opacity: 0.6 },
    { d: 'M-6 -2.8Q-2 -3.6 1.4 -4.2M4 -5.4L8.4 -8.2', stroke: 'fxWhite', width: 0.7, opacity: 0.4 },
    { d: 'M8.2 -9.2Q11 -11 12.3 -8.4L9.8 -7Z', fill: 'paper', stroke: 'outline', width: 0.8 },
    { d: 'M-9.4 -4.6H-5.4V4.4H-9.4Z', fill: 'paper', stroke: 'outline', width: 0.9 },
    { d: 'M-8.2 -3V-0.6M-8.2 0.6V3M-6.6 -2.4L-7 -0.2M-6.6 0.8V2.6', stroke: 'fxRed', width: 0.8 },
  ],
  /** The first marks coming through: the inner ends of the bars on its cheeks. Face units. */
  p25MarksA: [{ d: MARKS_START, fill: 'fxBlack' }],
  /** The cheek bars run out to the edge and the brow comes through. */
  p25MarksB: [{ d: MARKS_CHEEKS + MARKS_BROW, fill: 'fxBlack' }],
  /** All of them on its face: cheeks, brow and temples. */
  p25MarksC: [{ d: MARKS_CHEEKS + MARKS_BROW + MARKS_TEMPLES, fill: 'fxBlack' }],
  /** The marks down its sides, in body units. */
  p25MarksBody: [{ d: MARKS_SIDES, fill: 'fxBlack' }],
  /** A small second eye, still shut: a thick black lid line. */
  p25UnderShut: [{ d: taper(-5, -0.6, 5, -0.6, -1.8), fill: 'fxBlack' }],
  /** The small second eye, open and red, under its lid line. */
  p25UnderOpen: [
    { d: 'M-4.8 0Q0 -3.6 4.8 0Q0 3.4 -4.8 0Z', fill: 'fxRed', stroke: 'fxBlack', width: 1.1 },
    { d: 'M0 -2.2Q0.9 0 0 2.2Q-0.9 0 0 -2.2Z', fill: 'fxBlack' },
    { d: taper(-5.6, -1.4, 5.6, -1.4, -1.9), fill: 'fxBlack' },
  ],
  /** A little grinning mouth that has opened on its cheek, all teeth. */
  p25CheekMouth: [
    { d: 'M-7 -0.8Q0 3.4 7 -0.8Q5 6.8 0 6.8Q-5 6.8 -7 -0.8Z', fill: 'mouth', stroke: 'fxBlack', width: 1.3 },
    { d: 'M-5.4 0.4L-4.4 2.2L-3.2 1.2L-2 2.8L-0.8 1.6L0.4 2.9L1.6 1.6L2.8 2.8L4 1.2L5.2 2.2L6 0.2Q0 3.6 -5.4 0.4Z', fill: 'fxWhite' },
    { d: 'M-3.6 5.4L-2.6 4L-1.4 5.2L0 3.8L1.4 5.2L2.6 4L3.6 5.4', stroke: 'fxWhite', width: 0.9 },
    { d: 'M-7.4 -0.8L-9.4 -2M7.4 -0.8L9.4 -2', stroke: 'fxBlack', width: 1.2 },
  ],
  /** The other one's grin: wide, thin and full of teeth, corners hooked up. Centred where its mouth is. */
  p25GrinA: [
    { d: 'M-11.6 -3.4Q-6 1.2 0 1.4Q6 1.2 11.6 -3.4Q8.4 6.4 0 6.8Q-8.4 6.4 -11.6 -3.4Z', fill: 'mouth', stroke: 'fxBlack', width: 1.5 },
    { d: 'M-10.2 -1.6L-9 0.9L-7.6 -0.1L-6.2 1.9L-4.6 0.8L-3 2.4L-1.4 1.2L0 2.6L1.4 1.2L3 2.4L4.6 0.8L6.2 1.9L7.6 -0.1L9 0.9L10.2 -1.6Q6 1.8 0 2Q-6 1.8 -10.2 -1.6Z', fill: 'fxWhite' },
    { d: 'M-6.6 5.4L-5.4 3.6L-4 5.2L-2.4 3.8L-0.8 5.6L0.8 3.8L2.4 5.6L4 3.8L5.4 5.2L6.6 3.6', stroke: 'fxWhite', width: 1 },
    { d: 'M-11.6 -3.4L-13.6 -6.2M11.6 -3.4L13.6 -6.2', stroke: 'fxBlack', width: 1.4 },
  ],
  /** The same grin flung open in a cackle. */
  p25GrinB: [
    { d: 'M-12 -3.6Q0 2 12 -3.6Q10 11 0 11.6Q-10 11 -12 -3.6Z', fill: 'mouth', stroke: 'fxBlack', width: 1.5 },
    { d: ellipse(0, 8.4, 5.6, 2.6), fill: 'fxRed', opacity: 0.55 },
    { d: 'M-10.6 -1.6L-9.4 1L-8 -0.1L-6.6 2L-5 0.9L-3.4 2.6L-1.6 1.3L0 2.8L1.6 1.3L3.4 2.6L5 0.9L6.6 2L8 -0.1L9.4 1L10.6 -1.6Q6 2 0 2.2Q-6 2 -10.6 -1.6Z', fill: 'fxWhite' },
    { d: 'M-7.4 9.6L-6 7.6L-4.4 9.2L-2.6 7.6L-0.8 9.6L0.8 7.6L2.6 9.6L4.4 7.6L6 9.2L7.4 7.6', stroke: 'fxWhite', width: 1.1 },
    { d: 'M-12 -3.6L-14 -6.6M12 -3.6L14 -6.6', stroke: 'fxBlack', width: 1.4 },
  ],
  /** Black bands round a hand, the marks reaching its wrists. Lay it over a hand. */
  p25HandBands: [{ d: 'M-4.6 -1.4Q0 -3.2 4.6 -1.4L4.2 0.2Q0 -1.4 -4.2 0.2ZM-4 2Q0 0.4 4 2L3.2 3.4Q0 2.2 -3.2 3.4Z', fill: 'fxBlack' }],
  /** A dark red haze rising behind it while the other one is out. */
  p25DarkAura: [
    { d: ellipse(0, -6, 48, 44), fill: 'softRed', opacity: 0.45 },
    { d: ellipse(0, 4, 34, 30), fill: 'softBlack', opacity: 0.6 },
  ],
  /** Speed lines behind a slapping hand, trailing to -x. */
  p25SlapSmear: [
    { d: 'M-22 -4.4H-6M-28 0H-6M-22 4.4H-6', stroke: 'outline', width: 2.6 },
    { d: 'M-22 -4.4H-6M-28 0H-6M-22 4.4H-6', stroke: 'fxWhite', width: 1.2 },
  ],

  // ── the faces it peels off (drawn from the left edge, the hinge) ────────
  /** A gruff old workman: bushy white brows, squinting, a big nose and a walrus moustache. */
  p25MaskA: [
    MASK_BASE,
    { d: 'M7 -10Q11.6 -14.4 17 -10.6Q12.4 -9 7 -10ZM27 -10.6Q32.4 -14.4 37 -10Q31.6 -9 27 -10.6Z', fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: 'M8 -3.6Q11.6 -1.6 15.4 -3.6M28.6 -3.6Q32.4 -1.6 36 -3.6', stroke: 'eye', width: 2.4 },
    { d: ellipse(22, 3.4, 4, 3.4), fill: 'shade', stroke: 'outline', width: 1.1 },
    { d: 'M22 7Q16 6.6 11.6 11.6Q15 10.6 16.4 12.6Q19.6 9.6 22 10.4Q24.4 9.6 27.6 12.6Q29 10.6 32.4 11.6Q28 6.6 22 7Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: 'M4.6 -4.6Q6.2 -1 4.8 2.4M39.4 -4.6Q37.8 -1 39.2 2.4M18 -14.6Q22 -15.8 26 -14.6', stroke: 'shade', width: 1.1 },
  ],
  /** A cool customer: dark glasses with a glint, a lopsided smirk. */
  p25MaskB: [
    MASK_BASE,
    { d: 'M5.6 -7.6H18.6Q18.6 2.4 12 2.4Q5.6 2.4 5.6 -7.6ZM25.4 -7.6H38.4Q38.4 2.4 32 2.4Q25.4 2.4 25.4 -7.6Z', fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: 'M18.6 -6.4Q22 -8.4 25.4 -6.4M5.6 -7.2L1.4 -9M38.4 -7.2L42.6 -9', stroke: 'outline', width: 1.4 },
    { d: 'M8 -5.6L11.4 -1.4M27.8 -5.6L31.2 -1.4', stroke: 'fxCyan', width: 1.3, opacity: 0.8 },
    { d: 'M16.4 11.4Q22 13.4 28.4 9.4', stroke: 'outline', width: 1.6 },
    { d: circle(18, 14.4, 0.5) + circle(21, 15.2, 0.5) + circle(24, 15, 0.5) + circle(27, 14, 0.5), fill: 'outline', opacity: 0.6 },
  ],
  /** A gentleman: one eye behind a gold monocle, a raised brow, a curled moustache. */
  p25MaskC: [
    MASK_BASE,
    { d: 'M7.6 -9.6Q11.6 -11.6 15.6 -9.6M28 -12.6Q32.4 -15.6 37 -12', stroke: 'outline', width: 1.5 },
    { d: circle(11.6, -2.6, 2.2) + circle(32.4, -2.6, 2.4), fill: 'eye' },
    { d: circle(32.4, -2.6, 6.2), fill: 'fxWhite', opacity: 0.25 },
    { d: circle(32.4, -2.6, 6.2) + 'M36.6 2Q38 8 36 13', stroke: 'fxGold', width: 1.5 },
    { d: 'M22 7.6Q17.6 7 14.4 9.6Q11.6 11.6 9.6 9Q9.4 12.4 13 12.4Q17 12.4 22 10Q27 12.4 31 12.4Q34.6 12.4 34.4 9Q32.4 11.6 29.6 9.6Q26.4 7 22 7.6Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
  ],
  /** The inside of a peeled mask: plain, a little shadowed. */
  p25MaskBack: [
    { d: MASK, fill: 'shade', stroke: 'outline', width: 1.2 },
    { d: ellipse(22, 0.4, 18, 13.4), fill: 'outline', opacity: 0.12 },
    { d: 'M8 -6Q22 -11 36 -6', stroke: 'paper', width: 1, opacity: 0.4 },
  ],

  /** A peeled-off face flying free, seen from the inside, centred so it tumbles about its middle. */
  p25MaskFly: [
    { d: ellipse(0, 0, 22.6, 17.2), fill: 'shade', stroke: 'outline', width: 1.3 },
    { d: ellipse(0, 0, 18, 13.4), fill: 'outline', opacity: 0.14 },
    { d: 'M-14 -6Q0 -11 14 -6', stroke: 'paper', width: 1, opacity: 0.45 },
    { d: 'M-21 4Q-14 15 0 17', stroke: 'paper', width: 1.2, opacity: 0.35 },
  ],

  // ── the giant folding multi-tool ────────────────────────────────────────
  /** The tool's great black handle, folded shut, pivot at the origin, grip end to -x. */
  p25ToolBody: [
    { d: TOOL_HANDLE, fill: 'fxBlack', stroke: 'outline', width: 2.4 },
    { d: TOOL_HANDLE, stroke: 'fxGrey', width: 0.9 },
    { d: 'M-50 -8H2M-50 8H2', stroke: 'metal', width: 1.4 },
    { d: 'M-46 -5V5M-41 -5V5M-36 -5V5', stroke: 'fxGrey', width: 0.9, opacity: 0.7 },
    { d: 'M-30 -4.6H-6', stroke: 'fxWhite', width: 1.4, opacity: 0.45 },
    { d: 'M-58 -3.6L-63 -5.2L-62 -1.6ZM-58 2.4L-62.6 4.4L-61 1.2Z', fill: 'metal', stroke: 'outline', width: 0.8 },
    { d: circle(0, 0, 3.2) + circle(-51, 0, 2.2), fill: 'metal', stroke: 'outline', width: 1 },
    { d: circle(-0.8, -0.8, 1), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** Its great clip-pointed blade, from the pivot at the origin out to +x. */
  p25ToolBlade: [
    { d: 'M-3 -6.4H58L86 -2Q80 6 62 8.4H-3Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M4 1.6H60Q76 0.8 84 -1.2Q78 5.6 62 7.6H4Z', fill: 'fxWhite', opacity: 0.38 },
    { d: 'M58 -6.4L86 -2L60 -3.4Z', fill: 'metalShade', opacity: 0.8 },
    { d: 'M10 -2.4H50', stroke: 'metalShade', width: 1.8 },
    { d: 'M6 7.6H60Q78 5.6 85.6 -1.6', stroke: 'fxWhite', width: 1.1 },
    { d: circle(6, 0, 2), fill: 'outline', opacity: 0.55 },
  ],
  /** A long saw blade that folds out of the same tool, teeth along its top. */
  p25ToolSaw: [
    { d: 'M-2 -2.4L3 -7.6L6 -4L9 -7.6L12 -4L15 -7.6L18 -4L21 -7.6L24 -4L27 -7.6L30 -4L33 -7.6L36 -4L39 -7.6L42 -4L45 -7.6L48 -4L51 -7.6L56 -2.4L60 1Q58 4.6 54 4.6H-2Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M4 1.4H52', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: circle(5, 0, 1.6), fill: 'outline', opacity: 0.55 },
  ],
  /** A small spoon that folds out of the same tool, pivot at the origin. */
  p25ToolSpoon: [
    { d: 'M-1 -1.2H15V1.2H-1Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: ellipse(20, 0, 5.4, 3.6), fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M17.4 -1.4Q20 -2.6 22.8 -1.4', stroke: 'fxWhite', width: 0.9, opacity: 0.85 },
  ],
  /** The sweep of a blade flicked open: a band of light round the right side of the pivot, from below to above. */
  p25BladeArc: [
    { d: 'M0 92A92 92 0 0 0 0 -92L0 -80A80 80 0 0 1 0 80Z', fill: 'fxWhite', opacity: 0.6 },
    { d: 'M0 92A92 92 0 0 0 0 -92', stroke: 'fxWhite', width: 2.2 },
    { d: 'M0 74A74 74 0 0 0 0 -74M0 64A64 64 0 0 0 0 -64', stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
    { d: 'M0 92A92 92 0 0 0 0 -92', stroke: 'outline', width: 0.8, opacity: 0.5 },
  ],

  // ── chopsticks ──────────────────────────────────────────────────────────
  /** A pair of chopsticks held at the origin, tips to +x, open. */
  p25SticksOpen: [
    { d: STICKS_OPEN, stroke: 'outline', width: 3 },
    { d: STICKS_OPEN, stroke: 'woodLight', width: 1.5 },
  ],
  /** The same, tips together, noodles hanging from them. */
  p25SticksNoodle: [
    { d: STICKS_SHUT, stroke: 'outline', width: 3 },
    { d: STICKS_SHUT, stroke: 'woodLight', width: 1.5 },
    { d: STRANDS, stroke: 'outline', width: 3 },
    { d: STRANDS, stroke: 'spark', width: 1.5 },
  ],
  /** The same, tips pinched together on nothing: the grip on a caught bullet. */
  p25SticksShut: [
    { d: STICKS_GRIP, stroke: 'outline', width: 3 },
    { d: STICKS_GRIP, stroke: 'woodLight', width: 1.5 },
    { d: 'M2 -1.2L20 -1.9', stroke: 'fxWhite', width: 0.6, opacity: 0.6 },
  ],
  /** A fired bullet, a squat copper slug, its nose to -x. */
  p25Bullet: [
    { d: 'M-6.4 0Q-6.4 -2.7 -2.4 -2.9H5.4V2.9H-2.4Q-6.4 2.7 -6.4 0Z', fill: 'fxOrange', stroke: 'outline', width: 1.1 },
    { d: 'M-2.4 0.9H5.4V2.9H-2.4Q-5.6 2.7 -6.2 1Z', fill: 'fxBrown', opacity: 0.55 },
    { d: 'M3.2 -2.9V2.9', stroke: 'fxBrown', width: 1.2 },
    { d: 'M-4.6 -1.3Q-2.6 -2.2 2.4 -2', stroke: 'fxWhite', width: 0.9, opacity: 0.85 },
  ],
  /** The air torn open behind a bullet crawling through slowed time: a pale wake and ripples, trailing to +x. */
  p25Wake: [
    { d: ellipse(26, 0, 30, 6), fill: 'softWhite', opacity: 0.55 },
    { d: 'M6 -3.4Q30 -2.6 58 -1M6 3.4Q30 2.6 58 1', stroke: 'fxGrey', width: 1, opacity: 0.8 },
    { d: 'M5 -1.2H40V1.2H5Z', fill: 'beamGrey', opacity: 0.9 },
    { d: 'M9 -6Q12 0 9 6M17 -8Q21 0 17 8M27 -9.4Q32 0 27 9.4', stroke: 'fxWhite', width: 1, opacity: 0.7 },
  ],
  /** The flick of the chopsticks: a quick smear of the sweep, out and up to +x. */
  p25FlickSmear: [
    { d: 'M-22 8Q-4 -6 20 -6L18 -1Q-2 0 -18 11Z', fill: 'fxWhite', opacity: 0.45 },
    { d: 'M-22 8Q-4 -6 20 -6M-18 13Q-2 3 16 2', stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
  ],
  /** Time slowed to a crawl: a wide grey hush over the world. */
  p25Hush: [
    { d: ellipse(0, 0, 190, 120), fill: 'softGrey', opacity: 0.55 },
    { d: ellipse(0, 0, 130, 80), fill: 'softBlack', opacity: 0.35 },
  ],
  /** A pistol far across the room, muzzle at the origin pointing to -x, in a dark gloved fist on a dark sleeve from +x. */
  p25Gun: [
    { d: 'M26 -1L96 -9V18L26 10Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: 'M30 -0.4L96 -7.6', stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
    { d: 'M15 0H22L25 13Q21 15 17 13Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
    { d: 'M0 -5.6H25Q27 -5.6 27 -3.6V1.2H0Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M2 -4.2H24', stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
    { d: 'M11 1.2Q11 6 15 6H17', stroke: 'outline', width: 1.3 },
    { d: circle(25, 4, 6.4), fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
    { d: 'M21 1.4Q25 0 29 1.6', stroke: 'fxGrey', width: 0.8, opacity: 0.7 },
  ],
  /** A small glass ashtray on the ground, its base on y = 0. */
  p25Ashtray: [
    { d: 'M-11.4 -6H11.4L9.4 0H-9.4Z', fill: 'glass', stroke: 'outline', width: O },
    { d: ellipse(0, -6, 11.4, 2.8), fill: 'glass', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, -5.8, 8.2, 1.7), fill: 'fxGrey', opacity: 0.8 },
    { d: 'M-4 -8.6V-6.6M4 -8.6V-6.6', stroke: 'outline', width: 1.4 },
    { d: 'M-8.4 -3.6L-7.6 -1.2', stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
  ],
  /** A ripple in the air round something crawling through slowed time. */
  p25AirRing: [
    { d: ellipse(0, 0, 2.4, 7.4), stroke: 'fxGrey', width: 2.4, opacity: 0.5 },
    { d: ellipse(0, 0, 2.4, 7.4), stroke: 'fxWhite', width: 1.1 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_25: Record<keyof typeof sprites, readonly Shape[]> = sprites;
