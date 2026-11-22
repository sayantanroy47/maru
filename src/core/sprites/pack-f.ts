/**
 * Sprite pack F: marks and symbols for feelings and emotes.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 *
 * Marks that sit on the face (`queasyLines`, `chillLines`, `shyLines`,
 * `impHorns`) are drawn in body coordinates, so they go at the body's centre
 * with no offset. Line marks are inked twice, a fat outline under a thin pale
 * stroke, so they read on a dark page and a light one alike.
 */
import type { Shape } from '../shapes';
import { circle, ellipse, star } from '../shape-kit';

// A breath let out: a curl of air with a little tail.
const SIGH = 'M-9 3.4C-6 -0.6 -1.6 5.4 2.6 1.4C5.6 -1.4 4 -5.8 0.6 -4.4C-1.6 -3.4 -0.6 -0.4 1.4 -1';
const SIGH_TAIL = 'M-13.6 6.4H-9.6M-12.4 1.6H-10';
// The lines a manga draws beside a face that is very pleased with itself.
const SMUG = 'M0 -7.4L5.4 -11.6M1.4 0H9M0 7.4L5.4 11.6';
// A stem growing out of the head that curls into a question mark.
const SPROUT_STEM = 'M0 0C0.4 -3 -0.6 -6 0 -9.4';
const SPROUT_HOOK = 'M0 -9.4C0 -11.8 3.6 -12 3.6 -15.4C3.6 -19.6 -3.4 -19.8 -3.4 -15.4';
const SPROUT = SPROUT_STEM + SPROUT_HOOK.replace('M0 -9.4', '');
const SPROUT_LEAF = 'M0.2 -4.6C2.6 -7.4 6.2 -7 7.2 -5.2C5 -3.4 2.4 -3.4 0.2 -4.6Z';
// A dry ball of twigs.
const TUMBLEWEED =
  'M0 -7.4C5 -7.4 7.6 -3.6 7.2 0.6C6.8 5 3 7.6 -0.6 7.4C-5 7.2 -7.6 3.8 -7.2 -0.6C-6.8 -4.6 -3.8 -7.4 0 -7.4Z' +
  'M-6.2 -2.6Q0 -8.6 6.4 -1.4M-5.6 3.2Q1.2 -3.6 6.6 3.8M-3 6.4Q-2.4 -1.6 3.4 -6.4M-6.6 -4.2Q-1 4.8 4.4 6.4' +
  'M-1.4 -7.2Q4.4 -2 2.2 7.2';
// The lines that come down over a face that has gone pale.
const PALE_LINES = 'M-15 -18.6V-12.6M-10 -21.8V-14M-5 -23.4V-14.6M0 -24V-15M5 -23.4V-14.6M10 -21.8V-14M15 -18.6V-12.6';
// The top of the head, where the colour drains from.
const PALE_CAP = 'M-21 -13.4A25 25 0 0 1 21 -13.4Q0 -9.4 -21 -13.4Z';
// Three wavy wisps of a bad smell, rising.
const STINK =
  'M-5 7C-7.4 4 -3 1.6 -5 -1.6C-7 -4.6 -3 -6.6 -4 -9.4' +
  'M0.6 6C-1.8 3 2.6 0.6 0.6 -2.6C-1.4 -5.6 2.6 -7.6 1.6 -10.4' +
  'M6.2 7C3.8 4 8.2 1.6 6.2 -1.6C4.2 -4.6 8.2 -6.6 7.2 -9.4';
// Two little imp's horns, sitting on the top of the head.
const HORNS =
  'M-18.4 -17.6Q-22.6 -24.6 -19.4 -32.4Q-14.6 -26.6 -8.8 -24.2Q-13.4 -20.4 -18.4 -17.6Z' +
  'M18.4 -17.6Q22.6 -24.6 19.4 -32.4Q14.6 -26.6 8.8 -24.2Q13.4 -20.4 18.4 -17.6Z';
const HORN_SHINE = 'M-18.8 -22.6Q-19.6 -26 -18.6 -28.4M14.4 -23Q16.8 -25.4 18 -28';
// Five round petals.
const PETALS = [0, 1, 2, 3, 4]
  .map((i) => {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    return circle(Math.round(Math.cos(a) * 340) / 100, Math.round(Math.sin(a) * 340) / 100, 2.6);
  })
  .join('');
// A fizzing zigzag of excitement.
const FIZZ = 'M-1.6 -8L2 -4.6L-2 -1.4L2 1.8L-2 5L0.8 8';
// Trembling lines beside a frightened body.
const SHIVER = 'M0 -9.6L-2.2 -6.4L2 -3.2L-2.2 0L2 3.2L-2.2 6.4L0 9.6M5.4 -6.4L3.4 -3.6L6.8 -0.8L3.4 2L6.8 4.8L5 7';
// Speed lines streaking off a body in a flap.
const SPEED = 'M0 -9H11M3.4 -3.4H15.6M0 2.2H12.4M4 7.8H14';
// A small, sulky rain cloud.
const RAIN_CLOUD =
  'M-9.4 3.2C-14.4 3.2 -14.6 -3.4 -10 -4.2C-10.2 -9.6 -2.6 -11 -0.2 -6.8C2.4 -11 10.4 -9.6 9.4 -3.8C13.8 -3.4 14 3.2 9.2 3.2Z';
const RAIN_SHINE = 'M-7.4 -3.6Q-6.4 -6.6 -3.4 -6.8';
// Hatched blush, three strokes on each cheek, just under where the cheeks glow.
const SHY = (() => {
  let d = '';
  for (const cx of [-16.4, 16.4]) {
    for (const dx of [-3.4, 0, 3.4]) d += `M${cx + dx - 1.6} 12.6L${cx + dx + 1.6} 6.8`;
  }
  return d;
})();
// Shafts of light falling on it from above.
const BEAMS = 'M-30 -78H-19L-1 14H-19Z' + 'M-11 -78H-2L13 12H0Z' + 'M6 -78H12L25 6H15Z';

const sprites = {
  /** Relieved: a breath let out, drifting away. */
  reliefSigh: [
    { d: SIGH, stroke: 'outline', width: 4 },
    { d: SIGH, stroke: 'paper', width: 2 },
    { d: SIGH_TAIL, stroke: 'outline', width: 1.6, opacity: 0.8 },
  ],
  /** Smug: the lines beside a face that is very pleased with itself. */
  smugLines: [
    { d: SMUG, stroke: 'outline', width: 3.8 },
    { d: SMUG, stroke: 'paper', width: 1.8 },
  ],
  /** Curious: a sprout out of the head that curls into a question mark. Its origin is where it grows from. */
  curiousSprout: [
    { d: SPROUT, stroke: 'outline', width: 4.6 },
    { d: SPROUT_LEAF, fill: 'leaf', stroke: 'outline', width: 1.1 },
    { d: SPROUT_STEM, stroke: 'leaf', width: 2.2 },
    { d: SPROUT_HOOK, stroke: 'attention', width: 2.4 },
  ],
  /** Bored: a ball of dry twigs rolling by. */
  tumbleweed: [
    { d: TUMBLEWEED, stroke: 'outline', width: 2.8 },
    { d: TUMBLEWEED, stroke: 'woodLight', width: 1.2 },
  ],
  /** Awe: shining eyes, wet with light. Replaces each eye. */
  eyeShimmer: [
    { d: ellipse(0, 0, 4.8, 8.4), fill: 'eye', stroke: 'outline', width: 0.8 },
    { d: ellipse(0, 3.4, 3.4, 4), fill: 'drop', opacity: 0.75 },
    { d: circle(-1.5, -3.6, 2.2), fill: 'paper' },
    { d: circle(1.9, 3.6, 1.05), fill: 'paper' },
    { d: star(4, 2.6, 0.7, -90, 2.2, -6.4), fill: 'paper' },
  ],
  /** Exhausted: blank, hollow eyes with nobody home. Replaces each eye. */
  eyeHollow: [{ d: ellipse(0, 0.8, 3.6, 5.2), fill: 'paper', stroke: 'eye', width: 1.6 }],
  /** Disgust: the colour draining green from the top of the face. Body coordinates. */
  queasyLines: [
    { d: PALE_CAP, fill: 'leaf', opacity: 0.3 },
    { d: PALE_LINES, stroke: 'leaf', width: 1.5, opacity: 0.9 },
  ],
  /** Scared: the colour draining blue from the top of the face. Body coordinates. */
  chillLines: [
    { d: PALE_CAP, fill: 'drop', opacity: 0.3 },
    { d: PALE_LINES, stroke: 'drop', width: 1.5, opacity: 0.9 },
  ],
  /** Disgust: wisps of a bad smell. */
  stinkWisp: [
    { d: STINK, stroke: 'outline', width: 3.4 },
    { d: STINK, stroke: 'leaf', width: 1.6 },
  ],
  /** Mischief: little imp's horns on the top of the head. Body coordinates. */
  impHorns: [
    { d: HORNS, fill: 'error', stroke: 'outline', width: 1.4 },
    { d: HORN_SHINE, stroke: 'paper', width: 1, opacity: 0.8 },
  ],
  /** Grateful: a little flower. */
  thanksFlower: [
    { d: PETALS, fill: 'love', stroke: 'outline', width: 0.9 },
    { d: circle(0, 0, 1.9), fill: 'spark', stroke: 'outline', width: 0.8 },
  ],
  /** Excited: a fizzing zigzag. */
  fizzZig: [
    { d: FIZZ, stroke: 'outline', width: 3.6 },
    { d: FIZZ, stroke: 'spark', width: 1.7 },
  ],
  /** Scared: trembling lines. */
  shiverLines: [
    { d: SHIVER, stroke: 'outline', width: 3 },
    { d: SHIVER, stroke: 'paper', width: 1.3 },
  ],
  /** Panic: speed lines off one side. */
  panicLines: [
    { d: SPEED, stroke: 'outline', width: 3 },
    { d: SPEED, stroke: 'paper', width: 1.3 },
  ],
  /** Sulk: a rain cloud of its own, two drawings of the drizzle to flick between. */
  sulkCloudA: [
    { d: 'M-6 6.4L-7.2 10.4M0 7L-1.2 11M6 6.4L4.8 10.4', stroke: 'drop', width: 1.5 },
    { d: RAIN_CLOUD, fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: RAIN_SHINE, stroke: 'metal', width: 1.1 },
  ],
  sulkCloudB: [
    { d: 'M-6.6 9.4L-7.8 13.4M-0.6 10.6L-1.8 14.6M5.4 9.4L4.2 13.4', stroke: 'drop', width: 1.5 },
    { d: RAIN_CLOUD, fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: RAIN_SHINE, stroke: 'metal', width: 1.1 },
  ],
  /** Shy: hatched blush on both cheeks. Body coordinates. */
  shyLines: [{ d: SHY, stroke: 'error', width: 1.2, opacity: 0.85 }],
  /** Awe: shafts of light falling on it. A backdrop. */
  aweBeams: [{ d: BEAMS, fill: 'spark', opacity: 0.22 }],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_F: Record<keyof typeof sprites, readonly Shape[]> = sprites;
