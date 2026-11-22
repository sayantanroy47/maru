/**
 * Sprite pack A: props for the first set of new pastimes (movie, fishing,
 * kite, painting, cards, magic, tea).
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 *
 * Thin lines that hang in the air (a fishing line, a kite string) are drawn
 * in `ink`, which follows the theme's text colour, because the outline colour
 * all but vanishes against a dark page.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, star } from '../shape-kit';

// ── movie ────────────────────────────────────────────────────────────────────
// A striped tub, wider at the top, about as big as the mug.
const TUB = 'M-11 -6H11L8.4 13H-8.4Z';
const TUB_STRIPES = 'M-7.4 -6H-4.4L-3.36 13H-5.65ZM-1.5 -6H1.5L1.15 13H-1.15ZM4.4 -6H7.4L5.65 13H3.36Z';
const TUB_RIM = 'M-12 -8.4H12L11.5 -5H-11.5Z';
const TUB_SHADE = 'M8.6 -4.6L6.8 12.2';
const HEAP_BACK = circle(-5, -12.6, 3.3) + circle(0.8, -14.6, 3.5) + circle(6, -12.4, 3.1);
const HEAP_FRONT = circle(-8.4, -8.6, 3.2) + circle(-3, -10, 3.4) + circle(2.6, -10, 3.4) + circle(8, -8.6, 3.1);
const BUTTER = circle(-2.4, -11.6, 1.1) + circle(1.8, -16.2, 1) + circle(7.4, -10, 0.9) + circle(-8, -10, 0.9);

// One popped kernel: a knobbly little cloud.
const KERNEL = circle(-1.5, 0.5, 1.9) + circle(1.4, 0.6, 1.8) + circle(0, -1.3, 2);

// ── fishing ──────────────────────────────────────────────────────────────────
// The rod is drawn lying along +x from the grip, so it can be swung by turning it.
const ROD_GRIP = 'M-9.4 -2.3H3V2.3H-9.4Z';
const ROD_REEL = circle(-1.6, 4.8, 3.2);
const ROD_GUIDES = circle(19, -1.2, 1) + circle(34, -0.8, 0.9);
const BENT_GUIDES = circle(19, -1.4, 1) + circle(33, 2.6, 0.9);

const FISH_BODY = 'M0 0C6 2 8.6 10 7.4 17C6.6 22 3 25 0 26C-3 25 -6.6 22 -7.4 17C-8.6 10 -6 2 0 0Z';
const FISH_TAIL = 'M0 24.4L-7 33.4Q0 30.4 7 33.4Z';
const TINY_BODY = 'M0 0C2.6 1 3.2 4 2.8 6.4C2.4 7.8 1.2 8.8 0 9C-1.2 8.8 -2.4 7.8 -2.8 6.4C-3.2 4 -2.6 1 0 0Z';
const TINY_TAIL = 'M0 8.4L-3 12.2Q0 11.2 3 12.2Z';

const BOOT = 'M-6 0H5L5.6 11.6Q6 14.2 8.6 15.2L13.8 17.2Q16.6 18.4 16.2 21.4V22.6H-6.6Z';

// ── kite ─────────────────────────────────────────────────────────────────────
const KITE_EDGE = 'M0 -15L11 -3L0 17L-11 -3Z';
const KITE_TAIL = 'M0 17Q-5 23 0 29Q5 35 0 41';
const KITE_BOWS = 'M-5.6 21.6L-2.4 23.2L-5.6 24.8ZM0.8 21.6L-2.4 23.2L0.8 24.8Z' + 'M-0.6 33.4L2.6 35L-0.6 36.6ZM5.8 33.4L2.6 35L5.8 36.6Z';

// ── painting ─────────────────────────────────────────────────────────────────
// Every canvas is drawn about the same centre as the easel holds it.
const CANVAS = 'M-12.5 -10.5H12.5V10.5H-12.5Z';
const HORIZON = 'M-11.6 3Q-5 -1.6 1 2.4Q6 -0.4 11.6 2.6';
const SUN_RING = circle(5.8, -4.6, 3.3);
const BLOT = 'M-2.4 -5C1.6 -8.6 7.6 -6 6.6 -1.2C9 1.4 6.2 5.6 3 4.2L2.8 8.4Q1.8 9.8 0.9 8.4L0.6 4.6C-4.2 5.4 -7 0.4 -2.4 -5Z';

// ── cards ────────────────────────────────────────────────────────────────────
// A house of cards stands on its own origin, which sits on the ledge. Each
// leaning card is a thin slanted face; two lean together into an A.
const leanL = (cx: number, base: number): string =>
  `M${cx - 6.4} ${base}H${cx - 3.2}L${cx + 0.4} ${base - 11}H${cx - 2.6}Z`;
const leanR = (cx: number, base: number): string =>
  `M${cx + 6.4} ${base}H${cx + 3.2}L${cx - 0.4} ${base - 11}H${cx + 2.6}Z`;
const pip = (x: number, y: number): string => `M${x} ${y - 1.5}L${x + 1} ${y}L${x} ${y + 1.5}L${x - 1} ${y}Z`;
const FLAT = 'M-13.6 -12.9H13.6V-11H-13.6Z';
const PAIR_L = leanL(-6.6, 0) + leanR(-6.6, 0);
const PAIR_R = leanL(6.6, 0) + leanR(6.6, 0);
const PIPS_L = pip(-9.6, -5) + pip(-3.6, -5);
const PIPS_R = pip(3.6, -5) + pip(9.6, -5);
const TOP_L = leanL(0, -12.9);
const TOP_R = leanR(0, -12.9);

// ── magic ────────────────────────────────────────────────────────────────────
// A top hat held upside down, opening up. The inside is drawn apart from the
// front, so whatever comes out of it can sit between the two.
const HAT_CROWN = 'M-10 -9V8.6Q-10 12.6 0 12.6Q10 12.6 10 8.6V-9Z';
const BRIM_FRONT = 'M-14.4 -9A14.4 4.2 0 0 0 14.4 -9H9.8A9.8 2.6 0 0 1 -9.8 -9Z';

// ── tea ──────────────────────────────────────────────────────────────────────
const CUP = 'M-8.8 -7H8.8L7.6 7.4Q7.2 10 4.6 10H-4.6Q-7.2 10 -7.6 7.4Z';
const CUP_WAVES = 'M-8.2 0.4Q-6.2 -1.8 -4.1 0.4T0 0.4T4.1 0.4T8.2 0.4';

const sprites = {
  // ── movie ──────────────────────────────────────────────────────────────────
  /** A tub of popcorn, heaped. */
  popcorn: [
    { d: HEAP_BACK, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: HEAP_FRONT, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: BUTTER, fill: 'spark', opacity: 0.9 },
    { d: TUB, fill: 'paper', stroke: 'outline', width: O },
    { d: TUB_STRIPES, fill: 'error' },
    { d: TUB_RIM, fill: 'error', stroke: 'outline', width: 1.3 },
    { d: TUB_SHADE, stroke: 'outline', width: 2.2, opacity: 0.18 },
  ],
  /** The same tub with nothing left in it. */
  popcornEmpty: [
    { d: TUB, fill: 'paper', stroke: 'outline', width: O },
    { d: TUB_STRIPES, fill: 'error' },
    { d: TUB_RIM, fill: 'error', stroke: 'outline', width: 1.3 },
    { d: ellipse(0, -8.4, 11.2, 2.2), fill: 'outline', opacity: 0.75 },
    { d: TUB_SHADE, stroke: 'outline', width: 2.2, opacity: 0.18 },
  ],
  /** A spill of popcorn on the floor; the origin is on the floor. */
  popcornPile: [
    { d: circle(-6, -2.6, 2.6) + circle(-1.4, -3.6, 2.8) + circle(3.6, -2.8, 2.6), fill: 'paper', stroke: 'outline', width: 1 },
    { d: circle(-9.6, -1.4, 2.2) + circle(-4, -1.2, 2.4) + circle(1.2, -1.2, 2.4) + circle(6.4, -1.4, 2.2), fill: 'paper', stroke: 'outline', width: 1 },
    { d: circle(-15, -1.2, 1.9) + circle(11.4, -1.4, 1.9) + circle(15.4, -0.8, 1.6), fill: 'paper', stroke: 'outline', width: 1 },
    { d: circle(-1.6, -4.6, 0.9) + circle(4.4, -3.2, 0.8) + circle(-9.4, -2.2, 0.8) + circle(11.6, -2, 0.7), fill: 'spark', opacity: 0.9 },
  ],
  /** One popped kernel, for flying about. */
  kernel: [
    { d: KERNEL, fill: 'paper', stroke: 'outline', width: 0.8 },
    { d: circle(0.5, -1.5, 0.7), fill: 'spark' },
  ],

  // ── fishing ────────────────────────────────────────────────────────────────
  /** A rod lying along +x from its grip; the tip is at (48, 0). */
  rod: [
    { d: 'M3 -1.7L48 -0.75V0.75L3 1.7Z', fill: 'wood', stroke: 'outline', width: 0.8 },
    { d: ROD_GUIDES, stroke: 'outline', width: 0.9 },
    { d: circle(48, 0, 1.3), fill: 'error', stroke: 'outline', width: 0.7 },
    { d: ROD_GRIP, fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: circle(-10, 0, 2.5), fill: 'outline' },
    { d: ROD_REEL, fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-1.6 4.8L2.4 7.6', stroke: 'outline', width: 1.3 },
  ],
  /** The same rod bent hard by something on the line; the tip is at (44, 10). */
  rodBent: [
    { d: 'M3 -1.7Q30 -3.2 43.4 9.4L44.6 10.6Q29 -0.2 3 1.7Z', fill: 'wood', stroke: 'outline', width: 0.8 },
    { d: BENT_GUIDES, stroke: 'outline', width: 0.9 },
    { d: circle(44, 10, 1.3), fill: 'error', stroke: 'outline', width: 0.7 },
    { d: ROD_GRIP, fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: circle(-10, 0, 2.5), fill: 'outline' },
    { d: ROD_REEL, fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-1.6 4.8L2.4 7.6', stroke: 'outline', width: 1.3 },
  ],
  /** A straight length of line, ten long; stretched with `sx` and turned to point. */
  reelLine: [{ d: 'M0 0H10', stroke: 'ink', width: 0.75, opacity: 0.85 }],
  /** A float, sitting on the water line at its origin. */
  bobber: [
    { d: 'M0 -5.4V-9.6', stroke: 'outline', width: 1.6 },
    { d: circle(0, -1.2, 4.3), fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: 'M-4.3 -1.2A4.3 4.3 0 0 1 4.3 -1.2Z', fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-2.4 -3.4Q-1.6 -4.6 -0.2 -4.9', stroke: 'paper', width: 0.9, opacity: 0.8 },
  ],
  /** A ring on the water, spreading. */
  wavelet: [{ d: ellipse(0, 0, 7, 1.8), stroke: 'drop', width: 1.1 }],
  /** A patch of water just past the ledge. */
  pond: [
    { d: ellipse(0, 0, 16, 3.8), fill: 'drop', opacity: 0.32 },
    { d: 'M-11 -0.6H-5M3 1.2H9', stroke: 'drop', width: 1.1, opacity: 0.8 },
  ],
  /** A fine big fish, hanging from the line at its mouth. */
  catchFish: [
    { d: FISH_TAIL, fill: 'love', stroke: 'outline', width: 1.4 },
    { d: FISH_BODY, fill: 'love', stroke: 'outline', width: O },
    { d: 'M-6.8 16C-7.4 10 -5 4.6 -2 3C-3.4 8 -3.6 14 -2.4 23C-4.6 21.6 -6.4 19.4 -6.8 16Z', fill: 'paper', opacity: 0.75 },
    { d: 'M6.6 11.6Q11.6 12.4 10.8 17.4Q8.6 16.2 7 15.8Z', fill: 'love', stroke: 'outline', width: 1.1 },
    { d: 'M-3 14.6Q0 16.2 3 14.6M-3.4 18.8Q0 20.4 3.4 18.8M-4.8 8.6Q-0.6 10.8 4 8.4', stroke: 'outline', width: 0.9, opacity: 0.4 },
    { d: circle(-2.4, 4.8, 2), fill: 'paper', stroke: 'outline', width: 0.9 },
    { d: circle(-2.6, 5, 0.95), fill: 'outline' },
  ],
  /** A tiddler, hanging from the line at its mouth. */
  tinyFish: [
    { d: TINY_TAIL, fill: 'metal', stroke: 'outline', width: 1 },
    { d: TINY_BODY, fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M-1.4 6.4Q0 7.2 1.4 6.4', stroke: 'metalShade', width: 0.8 },
    { d: circle(-0.9, 2.4, 0.75), fill: 'outline' },
  ],
  /** An old boot with a hole in it, hanging from the line by its top. */
  oldBoot: [
    { d: BOOT, fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-4.4 3.6V19', stroke: 'woodLight', width: 1.2, opacity: 0.6 },
    { d: 'M-0.4 4.6L4.6 6M-0.4 8.2L5 9.2M-0.3 11.6L5.8 12.4', stroke: 'paper', width: 1 },
    { d: circle(-2.2, 16.2, 1.9), fill: 'outline' },
    { d: 'M-7.2 22.2H16.6V25.4H-7.2Z', fill: 'outline', stroke: 'outline', width: 1.1 },
    { d: 'M-6.8 -1.4H5.8V2.2H-6.8Z', fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: 'M3 -1Q-1 -5.6 -5.4 -3Q-8.6 0 -7.4 6.4', stroke: 'leaf', width: 1.7 },
  ],

  // ── kite ───────────────────────────────────────────────────────────────────
  /** A diamond kite with a bow-tied tail; the origin is where the spars cross. */
  kite: [
    { d: KITE_TAIL, stroke: 'ink', width: 1 },
    { d: KITE_BOWS, fill: 'spark', stroke: 'outline', width: 0.8 },
    { d: 'M0 -15L-11 -3H0ZM11 -3L0 17V-3Z', fill: 'love' },
    { d: 'M0 -15L11 -3H0ZM-11 -3L0 17V-3Z', fill: 'spark' },
    { d: KITE_EDGE, stroke: 'outline', width: O },
    { d: 'M0 -15V17M-11 -3H11', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-2.4 -11.6L-8 -4.6', stroke: 'paper', width: 1.2, opacity: 0.75 },
  ],
  /** The kite after it came down on its head: folded, a spar snapped. The origin sits on top of the head. */
  kiteWreck: [
    { d: 'M9 1Q15 7 12.6 13.4Q10.6 19.4 15.6 24', stroke: 'ink', width: 1 },
    { d: 'M12.4 22.2L15.6 24L13 26.6ZM18.8 21.4L15.6 24L19 25.6Z', fill: 'spark', stroke: 'outline', width: 0.8 },
    { d: 'M-3 -12.6L-6.4 -19M5.4 -5.4L15.6 -3.4', stroke: 'outline', width: 1.5 },
    { d: 'M-13.4 0.6L-3 -12.6L1.2 -0.6Z', fill: 'love', stroke: 'outline', width: 1.4 },
    { d: 'M1.2 -0.6L-3 -12.6L12.6 -8.4L9 1.6Z', fill: 'spark', stroke: 'outline', width: 1.4 },
    { d: 'M-0.6 -6.2L10.4 -4.2', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  /** Kite string, ten long with a little sag; stretched with `sx` and turned to point. */
  kiteString: [{ d: 'M0 0Q5 1.2 10 0', stroke: 'ink', width: 0.8, opacity: 0.9 }],
  /** String wound round and round it, in body coordinates. Clear of the eyes. */
  kiteWrap: [
    { d: 'M-17.4 -19Q0 -14.6 16 -21M-26.6 9.6Q0 17.4 26.6 5.6M-25 15.6Q0 23.6 24.4 12.4M26.6 5.6Q31.4 11.6 28 19.4', stroke: 'outline', width: 2.4 },
    { d: 'M-17.4 -19Q0 -14.6 16 -21M-26.6 9.6Q0 17.4 26.6 5.6M-25 15.6Q0 23.6 24.4 12.4M26.6 5.6Q31.4 11.6 28 19.4', stroke: 'paper', width: 1 },
  ],

  // ── painting ───────────────────────────────────────────────────────────────
  /** An easel; its origin is the middle of the canvas it holds. Its feet are at y 24. */
  easel: [
    { d: 'M-2 -15L-12.6 24M2 -15L12.6 24M0 -12V23', stroke: 'outline', width: 3.6 },
    { d: 'M-2 -15L-12.6 24M2 -15L12.6 24M0 -12V23', stroke: 'wood', width: 1.8 },
    { d: 'M-15 10.6H15V13.8H-15Z', fill: 'wood', stroke: 'outline', width: 1.3 },
    { d: 'M-3.2 -14.6H3.2V-10.6H-3.2Z', fill: 'wood', stroke: 'outline', width: 1.1 },
  ],
  canvasBlank: [
    { d: CANVAS, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-9 -7.6L-6 -7.6', stroke: 'metalShade', width: 0.8, opacity: 0.5 },
  ],
  /** The first strokes: a hill, a sun. */
  canvasSketch: [
    { d: CANVAS, fill: 'paper', stroke: 'outline', width: O },
    { d: HORIZON, stroke: 'leaf', width: 1.6 },
    { d: SUN_RING, stroke: 'spark', width: 1.4 },
  ],
  /** Finished, and lovely. */
  canvasArt: [
    { d: CANVAS, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-11.6 -9.6H11.6V3H-11.6Z', fill: 'drop', opacity: 0.55 },
    { d: SUN_RING, fill: 'spark', stroke: 'outline', width: 0.9 },
    { d: 'M-8.6 -5.4Q-7.4 -7.6 -5.2 -6.6Q-3.4 -7.8 -2.2 -5.8Q-0.6 -5.6 -1 -4.2H-8.8Q-10 -4.8 -8.6 -5.4Z', fill: 'paper', stroke: 'outline', width: 0.7 },
    { d: 'M-11.6 9.6V3Q-5 -1.6 1 2.4Q6 -0.4 11.6 2.6V9.6Z', fill: 'leaf', stroke: 'outline', width: 1 },
    { d: circle(-5.4, 5.6, 1.4) + circle(-1.4, 7, 1.2) + circle(5.6, 6, 1.3), fill: 'love', stroke: 'outline', width: 0.6 },
  ],
  /** A smear right across it. */
  canvasSmudge: [
    { d: CANVAS, fill: 'paper', stroke: 'outline', width: O },
    { d: HORIZON, stroke: 'leaf', width: 1.6 },
    { d: SUN_RING, stroke: 'spark', width: 1.4 },
    { d: 'M-11.6 4.6Q-6 -4.6 2 -1.6Q7.6 0.2 11.6 -5.4V0.8Q6.6 6.6 0.6 3.8Q-5.6 1.2 -11.6 9.6Z', fill: 'wood', opacity: 0.85 },
    { d: 'M-10 5.2Q-5 -1.2 1.4 0.6M-4 4.6Q2 1.4 9.6 -1.6', stroke: 'metalShade', width: 0.9, opacity: 0.8 },
  ],
  /** The smear, after trying to fix it: worse. */
  canvasMess: [
    { d: CANVAS, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-11.6 -2Q-8 -9.6 0 -7.6Q8 -10.4 11.6 -4V8Q4 10.6 -2 8.4Q-8 10.6 -11.6 6Z', fill: 'wood', opacity: 0.88 },
    { d: 'M-8.6 -3.6Q-2 -7 3.6 -3.4Q7 -1.4 9 -5M-9 2.4Q-3 -1.4 2 2.6Q6 5 9.4 1.6M-6 6.6Q0 4 6 7', stroke: 'metalShade', width: 1.1 },
    { d: circle(-6.6, -5.4, 1.4) + circle(7, 4.6, 1.2), fill: 'leaf', opacity: 0.8 },
  ],
  /** A big drip of paint, right in the middle. */
  canvasBlot: [
    { d: CANVAS, fill: 'paper', stroke: 'outline', width: O },
    { d: HORIZON, stroke: 'leaf', width: 1.6 },
    { d: SUN_RING, stroke: 'spark', width: 1.4 },
    { d: BLOT, fill: 'love', stroke: 'outline', width: 0.9 },
  ],
  /** The blot, given eyes and a blush: a little round friend after all. */
  canvasPal: [
    { d: CANVAS, fill: 'paper', stroke: 'outline', width: O },
    { d: HORIZON, stroke: 'leaf', width: 1.6 },
    { d: SUN_RING, fill: 'spark', stroke: 'outline', width: 0.9 },
    { d: BLOT, fill: 'love', stroke: 'outline', width: 0.9 },
    { d: ellipse(-1.2, -1.4, 0.95, 2.4) + ellipse(3.4, -1.4, 0.95, 2.4), fill: 'outline' },
    { d: circle(-3.4, 1.8, 1) + circle(5.6, 1.8, 1), fill: 'paper', opacity: 0.75 },
    { d: 'M-4.6 -6.6L-6.4 -8.8M-2.6 -7.6L-3 -10', stroke: 'outline', width: 1 },
  ],
  /** A paintbrush, drawn from its loaded tip; the handle runs along +x. */
  artBrush: [
    { d: 'M6.4 -1.3L22.4 -0.8Q24 0 22.4 0.8L6.4 1.3Z', fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: 'M3 -1.9H6.6V1.9H3Z', fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M3 -1.9Q-1 -1.7 -1.8 0Q-1 1.7 3 1.9Z', fill: 'love', stroke: 'outline', width: 1 },
  ],
  /** An artist's palette, thumb hole to the right. */
  paintPalette: [
    { d: 'M-10.4 -1.6C-10.4 -7.8 2 -9 8.2 -6C12.2 -4 11.4 2.2 7.4 2.6C4.4 2.8 5 5.8 2.2 6.8C-4 8.8 -10.4 4.4 -10.4 -1.6Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: ellipse(5.4, -1.4, 1.8, 1.3), fill: 'outline', opacity: 0.8 },
    { d: circle(-6.2, -2.6, 1.9), fill: 'love', stroke: 'outline', width: 0.7 },
    { d: circle(-1.8, -5.2, 1.8), fill: 'drop', stroke: 'outline', width: 0.7 },
    { d: circle(3, -5.6, 1.6), fill: 'spark', stroke: 'outline', width: 0.7 },
    { d: circle(-5.4, 2.8, 1.7), fill: 'leaf', stroke: 'outline', width: 0.7 },
  ],
  /** A fat drop of paint, falling. */
  paintDrop: [
    { d: 'M0 -4.6C2.6 -1 3.4 0.6 3.4 1.9A3.4 3.4 0 0 1 -3.4 1.9C-3.4 0.6 -2.6 -1 0 -4.6Z', fill: 'love', stroke: 'outline', width: 0.9 },
    { d: 'M-1.4 0.6Q-1.6 2.4 -0.2 3', stroke: 'paper', width: 0.9, opacity: 0.8 },
  ],
  /** A stripe of paint across a cheek. */
  paintSmear: [
    { d: 'M-4.4 0.6Q-1.4 -2.2 1.4 -0.4Q3.4 0.8 4.8 -1.4', stroke: 'love', width: 2.4 },
    { d: circle(3.4, 2.2, 0.9), fill: 'drop' },
  ],
  /** Dabs of paint, three colours. */
  paintDots: [
    { d: circle(-3, 0.4, 1.3), fill: 'love', stroke: 'outline', width: 0.5 },
    { d: circle(0.6, -1.2, 1.2), fill: 'drop', stroke: 'outline', width: 0.5 },
    { d: circle(3, 1.2, 1.3), fill: 'leaf', stroke: 'outline', width: 0.5 },
  ],

  // ── cards ──────────────────────────────────────────────────────────────────
  /** The first two cards, leaning together. */
  cardsOne: [
    { d: PAIR_L, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: PIPS_L, fill: 'error' },
  ],
  /** Two pairs and a card laid flat across them. */
  cardsTwo: [
    { d: PAIR_L + PAIR_R, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: PIPS_L + PIPS_R, fill: 'error' },
    { d: FLAT, fill: 'paper', stroke: 'outline', width: 1.1 },
  ],
  /** One card of the top pair in place. */
  cardsThree: [
    { d: PAIR_L + PAIR_R, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: PIPS_L + PIPS_R, fill: 'error' },
    { d: FLAT, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: TOP_L, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: pip(-3, -17.9), fill: 'error' },
  ],
  /** The whole house. */
  cardsHouse: [
    { d: PAIR_L + PAIR_R, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: PIPS_L + PIPS_R, fill: 'error' },
    { d: FLAT, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: TOP_L + TOP_R, fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: pip(-3, -17.9) + pip(3, -17.9), fill: 'error' },
  ],
  /** What is left of it: cards in a heap on the floor. */
  cardsHeap: [
    { d: 'M-15 -1.2L-5.4 -3.6L-4.6 -1.6L-14.2 0.6ZM4 -3L14.6 -2L14.4 0L3.8 -1Z', fill: 'paper', stroke: 'outline', width: 1 },
    { d: 'M-8.6 -5.4L1 -2.2L0.2 -0.2L-9.4 -3.4ZM-1.4 -5.6L8.4 -6.8L8.8 -4.8L-1 -3.6Z', fill: 'paper', stroke: 'outline', width: 1 },
    { d: 'M-4 -8.6L3.6 -4L2.6 -2.4L-5 -7Z', fill: 'paper', stroke: 'outline', width: 1 },
    { d: pip(-10, -1.6) + pip(9.4, -1.4) + pip(-4.2, -3) + pip(3.6, -5.4), fill: 'error' },
  ],
  /** One card, face on. */
  playingCard: [
    { d: 'M-3.6 -5.4H3.6Q4.6 -5.4 4.6 -4.4V4.4Q4.6 5.4 3.6 5.4H-3.6Q-4.6 5.4 -4.6 4.4V-4.4Q-4.6 -5.4 -3.6 -5.4Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: pip(0, 0) + 'M-3 -4.2H-1.6M1.6 4.2H3', fill: 'error', stroke: 'error', width: 0.8 },
  ],

  // ── magic ──────────────────────────────────────────────────────────────────
  /** The inside of the hat: the brim all round, and the dark opening. Drawn first. */
  hatInside: [
    { d: ellipse(0, -9, 14.4, 4.2), fill: 'outline', stroke: 'outline', width: O },
    { d: ellipse(0, -9, 9.8, 2.6), fill: 'mouth' },
  ],
  /** The front of the hat, upside down: drawn over whatever is coming out of it. */
  magicHat: [
    { d: HAT_CROWN, fill: 'outline', stroke: 'outline', width: O },
    { d: 'M-6.8 -6V9.6', stroke: 'metalShade', width: 2.2, opacity: 0.55 },
    { d: 'M-10 -6.6Q0 -4.4 10 -6.6V-2.4Q0 -0.2 -10 -2.4Z', fill: 'error' },
    { d: star(5, 2.2, 1, -90, 5, -4.2), fill: 'spark' },
    { d: BRIM_FRONT, fill: 'outline', stroke: 'outline', width: 1.2 },
    { d: 'M-13 -7Q0 -3.4 13 -7', stroke: 'metalShade', width: 1.1, opacity: 0.85 },
  ],
  /** A wand lying along +x from its end; the hand goes near x 4, the tip is at x 23. */
  magicWand: [
    { d: 'M0 -1.6H23V1.6H0Z', fill: 'outline', stroke: 'outline', width: 1.1 },
    { d: 'M0 -1.6H4.4V1.6H0ZM18.6 -1.6H23V1.6H18.6Z', fill: 'paper', stroke: 'outline', width: 1 },
    { d: 'M5.4 -0.5H17.6', stroke: 'metal', width: 0.9, opacity: 0.75 },
  ],
  /** The same wand gone limp half way along. */
  wandDroop: [
    { d: 'M0 0H9Q15.6 0 16.6 9.6', stroke: 'outline', width: 3.4 },
    { d: 'M0 0H4.4M16.2 6.2Q16.5 8 16.6 9.6', stroke: 'paper', width: 1.4 },
    { d: 'M5.4 -0.5H9Q13 -0.5 14.6 3', stroke: 'metalShade', width: 0.8 },
  ],
  /** A white rabbit, from the shoulders up; the origin is where the hat's opening is. */
  hatRabbit: [
    { d: 'M-4.8 -10.6C-8 -17.6 -7 -24.2 -4.6 -24.6C-2.2 -24.2 -1.4 -17.6 -2 -10.6ZM4.8 -10.6C8 -17.6 7 -24.2 4.6 -24.6C2.2 -24.2 1.4 -17.6 2 -10.6Z', fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: 'M-4 -12C-5.8 -17.4 -5.2 -21.6 -4.6 -22.2C-3.8 -21.6 -3.2 -17.4 -3.2 -12ZM4 -12C5.8 -17.4 5.2 -21.6 4.6 -22.2C3.8 -21.6 3.2 -17.4 3.2 -12Z', fill: 'love', opacity: 0.85 },
    { d: ellipse(0, -5.6, 7, 6.2), fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: circle(-2.6, -6.4, 1.05) + circle(2.6, -6.4, 1.05), fill: 'outline' },
    { d: 'M-0.9 -3.8H0.9L0 -2.8Z', fill: 'love', stroke: 'love', width: 0.6 },
    { d: circle(-4.6, -3.4, 1) + circle(4.6, -3.4, 1), fill: 'love', opacity: 0.5 },
    { d: ellipse(-4.4, 0, 2.2, 1.5) + ellipse(4.4, 0, 2.2, 1.5), fill: 'paper', stroke: 'outline', width: 1.1 },
  ],

  // ── tea ────────────────────────────────────────────────────────────────────
  /** A handleless teacup of green tea. */
  teacup: [
    { d: 'M-5 9.6H5V11.6H-5Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: CUP, fill: 'paper', stroke: 'outline', width: O },
    { d: CUP_WAVES, stroke: 'drop', width: 1.4 },
    { d: 'M6 -4.6L5.2 7', stroke: 'outline', width: 2, opacity: 0.15 },
    { d: ellipse(0, -7, 8.8, 2.3), fill: 'leaf', stroke: 'outline', width: 1.3 },
    { d: 'M-4.6 -7.5Q-1.6 -8.5 1.6 -7.9', stroke: 'paper', width: 0.9, opacity: 0.6 },
  ],
  /** The same cup with a tea stalk standing upright in it: a sign of luck. */
  teacupStalk: [
    { d: 'M-5 9.6H5V11.6H-5Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: CUP, fill: 'paper', stroke: 'outline', width: O },
    { d: CUP_WAVES, stroke: 'drop', width: 1.4 },
    { d: 'M6 -4.6L5.2 7', stroke: 'outline', width: 2, opacity: 0.15 },
    { d: ellipse(0, -7, 8.8, 2.3), fill: 'leaf', stroke: 'outline', width: 1.3 },
    { d: 'M0.6 -6.6L1.2 -13.2', stroke: 'outline', width: 2.8 },
    { d: 'M0.6 -6.8L1.2 -12.9', stroke: 'woodLight', width: 1.2 },
    { d: ellipse(0.7, -6.9, 2.2, 0.6), stroke: 'paper', width: 0.7, opacity: 0.8 },
  ],
  /** A side-handled teapot; the spout's tip is at (16.4, -5.6). */
  teapot: [
    { d: 'M-8.4 1L-18.4 4.4', stroke: 'outline', width: 4.8 },
    { d: 'M-8.4 1L-17.8 4.2', stroke: 'wood', width: 2.6 },
    { d: 'M6.4 -4.6Q11.6 -5.4 15.2 -8.8L17.8 -5.6Q13.6 -1.6 8.6 2.8Z', fill: 'wood', stroke: 'outline', width: 1.3 },
    { d: ellipse(0, 0.6, 10, 8.2), fill: 'wood', stroke: 'outline', width: O },
    { d: ellipse(0, -7, 5.8, 1.9), fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: circle(0, -9.4, 1.6), fill: 'woodLight', stroke: 'outline', width: 1 },
    { d: 'M-6 -3.4Q-6.8 0.4 -5 3.6', stroke: 'woodLight', width: 1.3, opacity: 0.7 },
  ],
  /** A pouring stream of tea, ten long; stretched with `sx` and turned to point. */
  teaPour: [
    { d: 'M0 0H10', stroke: 'outline', width: 3.2 },
    { d: 'M0 0H10', stroke: 'leaf', width: 1.7 },
  ],
  /** Spilled tea on the floor; the origin is on the floor. */
  teaPuddle: [
    { d: ellipse(0, -1.4, 13, 3), fill: 'leaf', stroke: 'outline', width: 1.2, opacity: 0.8 },
    { d: 'M-7.4 -2.2Q-3.4 -3.4 0.6 -2.8', stroke: 'paper', width: 0.9, opacity: 0.6 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_A: Record<keyof typeof sprites, readonly Shape[]> = sprites;
