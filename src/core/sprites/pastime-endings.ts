/**
 * Drawings: props for the new endings of the original pastimes.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 */
import type { Shape } from '../shapes';
import { circle, ellipse, O, spritePack, tilted } from '../shape-kit';

const RAINBOW_BANDS = (r: number): string => `M${-r} 0A${r} ${r} 0 0 1 ${r} 0`;

const STRAND = (phase: number): string => {
  // A noodle hanging from the chopsticks, its wave shifted by `phase` so two frames read as it running upward.
  let d = 'M0 0';
  for (let i = 1; i <= 8; i++) {
    const y = i * 3;
    const x = 2.2 * Math.sin((i + phase) * 1.4);
    d += `L${Math.round(x * 100) / 100} ${y}`;
  }
  return d;
};

const BALLOON_DOG =
  tilted(1, -13, 8.6, 3.6, 0) +
  tilted(-8.6, -18.6, 4.6, 2.9, -62) +
  ellipse(-11.4, -24.2, 4, 3.6) +
  tilted(-16.6, -23, 3.6, 2.2, -8) +
  tilted(-7.2, -6, 4.6, 2, 92) +
  tilted(-2.8, -6, 4.6, 2, 88) +
  tilted(5.4, -6, 4.6, 2, 92) +
  tilted(9.8, -6, 4.6, 2, 88) +
  tilted(11.4, -18, 4.4, 2, -58);

const sprites = {
  /** A sugar cube, dropped one at a time into a bitter coffee. */
  sugarCube: [
    { d: 'M-3.2 -1.6L0 -3.4L3.2 -1.6V2.2L0 4L-3.2 2.2Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: 'M0 0.2L3.2 -1.6V2.2L0 4Z', fill: 'metal' },
    { d: 'M-3.2 -1.6L0 0.2L3.2 -1.6M0 0.2V4', stroke: 'outline', width: 0.7 },
    { d: 'M-3.2 -1.6L0 -3.4L3.2 -1.6V2.2L0 4L-3.2 2.2Z', stroke: 'outline', width: 1.1 },
  ],
  /** The bitten cookie turned round: not chocolate. Raisins. */
  cookieRaisin: [
    {
      d: 'M-3.8 -9.8A10.5 10.5 0 1 1 -9.8 3.8Q-6.6 3 -6.9 0.2Q-3.5 0.4 -4 -2.9Q-0.8 -3.5 -1.7 -6.5Q-1.5 -8.8 -3.8 -9.8Z',
      fill: 'woodLight',
      stroke: 'outline',
      width: O,
    },
    {
      d: tilted(3.4, -5, 2.6, 1.8, 20) + tilted(5, 3.6, 2.7, 1.9, -30) + tilted(-2.4, 5.4, 2.4, 1.7, 10) + tilted(0.4, 0.4, 2.2, 1.6, 70),
      fill: 'mouth',
      stroke: 'outline',
      width: 0.7,
    },
    { d: 'M2.4 -5.6Q3.4 -4.6 4.4 -5.4M4 3.2Q5 4.4 6 3.4M-3.2 5Q-2.4 6 -1.6 5.2M0 -0.6Q0.6 0.6 0.8 1.4', stroke: 'paper', width: 0.6, opacity: 0.55 },
  ],
  /**
   * A crumb-sized friend: a round little chick facing left, drawn from its
   * feet so it stands where it is put.
   */
  chick: [
    { d: 'M-1.6 -0.8V0.4M1.4 -0.8V0.4', stroke: 'attention', width: 1.3 },
    { d: 'M0.2 -10.6Q0.6 -13 2.4 -12.6M0.8 -10.4Q2.8 -11.6 3.4 -10', stroke: 'outline', width: 0.9 },
    { d: ellipse(0, -5.4, 5.4, 5.1), fill: 'spark', stroke: 'outline', width: 1.2 },
    { d: 'M0.6 -5Q4.4 -5.6 4.2 -2Q2 -1.2 0.6 -5Z', fill: 'attention', opacity: 0.55 },
    { d: 'M-5.2 -6.6L-8 -5.6L-5.2 -4.4Z', fill: 'attention', stroke: 'outline', width: 0.8 },
    { d: circle(-2.6, -7, 0.85), fill: 'outline' },
    { d: circle(-2.8, -4.4, 0.9), fill: 'love', opacity: 0.7 },
    { d: 'M1.6 -9.2Q3.6 -8.8 4.4 -6.8', stroke: 'paper', width: 0.9, opacity: 0.8 },
  ],
  /** A battery running low, one red bar left. */
  batteryLow: [
    { d: 'M5.8 -1.8H8V1.8H5.8Z', fill: 'outline' },
    { d: 'M-7.4 -4H5.8V4H-7.4Z', fill: 'paper', stroke: 'outline', width: 1.5 },
    { d: 'M-5.8 -2.4H-2.4V2.4H-5.8Z', fill: 'error' },
  ],
  /** The same battery, flat. */
  batteryDead: [
    { d: 'M5.8 -1.8H8V1.8H5.8Z', fill: 'outline' },
    { d: 'M-7.4 -4H5.8V4H-7.4Z', fill: 'paper', stroke: 'outline', width: 1.5 },
    { d: 'M-4.4 -5.6L3 5.6', stroke: 'outline', width: 3 },
    { d: 'M-4.4 -5.6L3 5.6', stroke: 'error', width: 1.5 },
  ],
  /** A balloon twisted into a little dog, held by its belly. */
  balloonDog: [
    { d: BALLOON_DOG, fill: 'love', stroke: 'outline', width: 1.3 },
    { d: circle(-12.4, -25, 0.9), fill: 'outline' },
    { d: circle(-19.8, -23.2, 1.2), fill: 'outline' },
    { d: 'M-3 -15.2Q1 -16.4 5 -15.4M-13.6 -26.4Q-12.4 -27.6 -10.6 -27.4M8.6 -20Q9.8 -21.6 10.8 -22', stroke: 'paper', width: 1.1, opacity: 0.75 },
  ],
  /** The balloon gone soft: a wrinkled skin drooping off its string. */
  balloonLimp: [
    { d: 'M0 0Q-0.6 -6 1.4 -10', stroke: 'outline', width: 1.1 },
    { d: 'M1.4 -10Q4 -13 3 -16Q1.2 -20 -3.6 -18.6Q-8.4 -17 -8 -12.6Q-7.6 -9.6 -4.6 -9.6Q-1.4 -9.6 1.4 -10Z', fill: 'error', stroke: 'outline', width: O },
    { d: 'M-5.6 -15.6Q-3.6 -14.4 -2 -15.8M-6 -12.4Q-4.4 -11.8 -3 -12.8', stroke: 'outline', width: 0.8, opacity: 0.55 },
    { d: 'M0.6 -10.6L2.6 -9.2L1 -8.4Z', fill: 'error', stroke: 'outline', width: 0.9 },
  ],
  /** The same limp skin held by its neck, no string: for blowing it back up. The neck is at the origin. */
  balloonNeck: [
    { d: 'M0 0Q2.6 -3 1.6 -6Q-0.2 -10 -5 -8.6Q-9.8 -7 -9.4 -2.6Q-9 0.4 -6 0.4Q-2.8 0.4 0 0Z', fill: 'error', stroke: 'outline', width: O },
    { d: 'M-7 -5.6Q-5 -4.4 -3.4 -5.8M-7.4 -2.4Q-5.8 -1.8 -4.4 -2.8', stroke: 'outline', width: 0.8, opacity: 0.55 },
    { d: 'M-0.8 -0.6L1.2 0.8L-0.4 1.6Z', fill: 'error', stroke: 'outline', width: 0.9 },
  ],
  /** The umbrella blown inside out: the canopy flipped up into a cup. */
  umbrellaInside: [
    { d: 'M0 -34V2Q0 6.4 -4 6.4', stroke: 'outline', width: 3.3 },
    { d: 'M0 -34V2Q0 6.4 -4 6.4', stroke: 'wood', width: 1.6 },
    {
      d: 'M0 -34Q-14 -38 -24 -57Q-18 -52 -12 -56Q-6 -51 0 -55Q6 -51 12 -56Q18 -52 24 -57Q14 -38 0 -34Z',
      fill: 'love',
      stroke: 'outline',
      width: O,
    },
    { d: 'M0 -34L-12 -55M0 -34V-54M0 -34L12 -55', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: 'M-12 -55.6L-15.4 -60M12 -55.6L14 -61', stroke: 'outline', width: 1.3 },
    { d: 'M-18 -50Q-12 -42 -4 -38.4', stroke: 'paper', width: 1.4, opacity: 0.65 },
  ],
  /** A rainbow, from its feet on either side. */
  rainbow: [
    { d: RAINBOW_BANDS(25.2), stroke: 'outline', width: 20.4 },
    { d: RAINBOW_BANDS(32), stroke: 'error', width: 3.8 },
    { d: RAINBOW_BANDS(28.6), stroke: 'attention', width: 3.8 },
    { d: RAINBOW_BANDS(25.2), stroke: 'spark', width: 3.8 },
    { d: RAINBOW_BANDS(21.8), stroke: 'leaf', width: 3.8 },
    { d: RAINBOW_BANDS(18.4), stroke: 'drop', width: 3.8 },
  ],
  /** A pesky little fly. Its wings flap by being squeezed sideways. */
  gnat: [
    { d: tilted(-2, -3, 2.8, 1.6, -35) + tilted(2, -3, 2.8, 1.6, 35), fill: 'paper', stroke: 'outline', width: 0.8, opacity: 0.9 },
    { d: ellipse(0, 0, 3, 2.3), fill: 'outline' },
    { d: circle(-2.4, -0.6, 1) + circle(2.4, -0.6, 1), fill: 'error' },
  ],
  /** A flying saucer, with someone small at the window. */
  saucer: [
    { d: circle(0, -5.6, 3.6), fill: 'leaf', stroke: 'outline', width: 1 },
    { d: circle(-1.3, -6.2, 0.8) + circle(1.3, -6.2, 0.8), fill: 'outline' },
    { d: 'M-7.6 -3Q-7.6 -12 0 -12Q7.6 -12 7.6 -3Z', fill: 'glass', stroke: 'outline', width: 1.4 },
    { d: 'M-4.6 -6.6Q-4.2 -9.6 -1.4 -10.4', stroke: 'paper', width: 1.1, opacity: 0.85 },
    { d: ellipse(0, 0, 16, 4.8), fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-13.6 1.8Q0 7.4 13.6 1.8', stroke: 'metalShade', width: 1.4 },
    { d: circle(-9, 0.6, 1.4) + circle(0, 1.8, 1.4) + circle(9, 0.6, 1.4), fill: 'spark', stroke: 'outline', width: 0.7 },
  ],
  /** The light under the saucer, from its belly down. */
  beam: [{ d: 'M-5 0H5L17 46H-17Z', fill: 'spark', opacity: 0.3 }],
  /** A plant that did not stop growing: drawn from its base, to stand in a pot. */
  beanstalk: [
    { d: 'M0 0Q-7 -22 2 -38Q10 -54 0 -70', stroke: 'outline', width: 4.4 },
    { d: 'M0 0Q-7 -22 2 -38Q10 -54 0 -70', stroke: 'leaf', width: 2.4 },
    {
      d:
        'M-3.4 -14Q-14 -20 -18 -12Q-10 -8 -3.4 -14Z' +
        'M3 -30Q12 -38 18 -31Q11 -25 3 -30Z' +
        'M-2 -46Q-13 -51 -17 -43Q-9 -39 -2 -46Z' +
        'M5 -56Q14 -62 18 -56Q12 -51 5 -56Z',
      fill: 'leaf',
      stroke: 'outline',
      width: 1.2,
    },
    { d: 'M-15 -13Q-10 -13 -5 -14M14 -31Q10 -30 5 -30', stroke: 'outline', width: 0.7, opacity: 0.45 },
    {
      d: circle(0, -82, 5.2) + circle(6.6, -77.6, 5.2) + circle(4.4, -70.6, 5.2) + circle(-4.4, -70.6, 5.2) + circle(-6.6, -77.6, 5.2),
      fill: 'love',
      stroke: 'outline',
      width: 1.2,
    },
    { d: circle(0, -76, 4.2), fill: 'spark', stroke: 'outline', width: 1 },
    { d: 'M-3 -84Q-1 -86 1.6 -85.4', stroke: 'paper', width: 1.1, opacity: 0.8 },
  ],
  /** A dumbbell far too heavy for it. */
  dumbbell: [
    { d: 'M-12 0H12', stroke: 'outline', width: 4.6 },
    { d: 'M-12 0H12', stroke: 'metal', width: 2.2 },
    { d: 'M-19 -8.6Q-19 -10 -17.6 -10H-13.4Q-12 -10 -12 -8.6V8.6Q-12 10 -13.4 10H-17.6Q-19 10 -19 8.6ZM12 -8.6Q12 -10 13.4 -10H17.6Q19 -10 19 -8.6V8.6Q19 10 17.6 10H13.4Q12 10 12 8.6Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M-15.5 -10V10M15.5 -10V10', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: 'M-15.6 -8Q-14.6 -8.8 -13.6 -8.4M13.6 -8.4Q14.6 -8.8 15.6 -8', stroke: 'paper', width: 1, opacity: 0.6 },
  ],
  /** Breathing fire, pointing right, from the mouth. */
  flame: [
    { d: 'M-3 0Q1 -8 13 -7Q8 -3.6 16 0Q8 3.6 13 7Q1 8 -3 0Z', fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-1 0Q2.4 -4.6 9.6 -4Q6.4 -1.8 11.4 0Q6.4 1.8 9.6 4Q2.4 4.6 -1 0Z', fill: 'attention' },
    { d: 'M0.6 0Q3 -2 6.6 -1.4Q5 0 6.6 1.4Q3 2 0.6 0Z', fill: 'spark' },
  ],
  /** A bowl of noodles in a fiery red broth, chillies floating. */
  bowlSpicy: [
    { d: 'M-6 10.4H6V13.6H-6Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M-15 -3H15Q15 9 6 11H-6Q-15 9 -15 -3Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-12 1.6Q-11 4.4 -8.6 6.2M-4 3.2L-2.4 5.6L-0.8 3.2L0.8 5.6L2.4 3.2L4 5.6', stroke: 'error', width: 1.4 },
    { d: ellipse(0, -3, 15, 3.8), fill: 'error', stroke: 'outline', width: 1.4 },
    { d: 'M-9.6 -3.4Q-6.4 -6.2 -3.2 -3.4Q0 -0.8 3.2 -3.4Q6.4 -6.2 9.6 -3.4', stroke: 'spark', width: 1.7 },
    { d: 'M-8.4 -1.8Q-5.6 -0.6 -4 -2.4M4.6 -1.2Q7 -0.4 8.6 -2.6', stroke: 'attention', width: 2.2 },
    { d: 'M-8.4 -1.8Q-5.6 -0.6 -4 -2.4M4.6 -1.2Q7 -0.4 8.6 -2.6', stroke: 'outline', width: 0.6, opacity: 0.6 },
    { d: 'M-10 -2Q-5 -4.6 0 -4.4', stroke: 'paper', width: 1, opacity: 0.4 },
  ],
  /** One noodle that does not end, hanging from the chopsticks: two frames of it running up. */
  strandA: [
    { d: STRAND(0), stroke: 'outline', width: 3.2 },
    { d: STRAND(0), stroke: 'spark', width: 1.6 },
  ],
  strandB: [
    { d: STRAND(2.2), stroke: 'outline', width: 3.2 },
    { d: STRAND(2.2), stroke: 'spark', width: 1.6 },
  ],
  /** A soap bubble big enough to sit inside: thin-skinned, see-through, with a sheen. */
  bigBubble: [
    { d: circle(0, 0, 30), fill: 'glass', stroke: 'drop', width: 1.4 },
    { d: 'M-21 -14Q-15 -24 -4 -27', stroke: 'paper', width: 2.2, opacity: 0.85 },
    { d: 'M-24 -4Q-24.6 -8 -23.4 -10.6', stroke: 'paper', width: 1.6, opacity: 0.7 },
    { d: 'M14 24Q22 18 25 10', stroke: 'love', width: 1.4, opacity: 0.45 },
    { d: 'M17 21Q23.6 15.4 26 8', stroke: 'spark', width: 1.1, opacity: 0.45 },
  ],
  /** The stress ball gone to slime: a drooping blob with strings. */
  slime: [
    { d: 'M-6 -3Q-6.4 -8 0 -8Q6.4 -8 6 -3Q6 2 4 5Q3.2 10 2 6Q0 4 -1.6 6Q-3 11 -4 5Q-6 2 -6 -3Z', fill: 'love', stroke: 'outline', width: 1.2 },
    { d: 'M-3.4 -5Q-2.4 -6.6 -0.4 -6.8', stroke: 'paper', width: 1, opacity: 0.85 },
    { d: circle(2.4, -2, 0.9) + circle(-1.6, 0.6, 0.6), fill: 'paper', opacity: 0.6 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const PASTIME_ENDING_PROPS = /* @__PURE__ */ spritePack(sprites);

/** Every name in this pack, for tests. */
export const PASTIME_ENDING_PROP_NAMES = Object.keys(sprites) as (keyof typeof sprites)[];
