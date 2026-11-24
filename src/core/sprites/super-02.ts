/**
 * Sprite pack for superpower pack 02: two orbs that merge into a third, a
 * starry void, black sparks, a lean quick form and a shopkeeper's sweets.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, noise, r2, rays, star, sunburst } from '../shape-kit';

// ── hands with fingers: a round palm and capsule fingers, outlined like the kit's own hand ──
// Each finger is drawn twice: a fat outline stroke, then a thinner body-coloured stroke on top.
const FINGER_OUT = 4.6;
const FINGER_IN = 2.8;


/** Thin wedges of light closing in on the middle from every side, between two radii. */
function converge(count: number, seed: number, inner: number, outer: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (noise(i, seed) - 0.5) * 0.2;
    const from = inner + noise(i, seed + 1) * 6;
    const to = outer - noise(i, seed + 2) * 10;
    const half = 0.03 + noise(i, seed + 3) * 0.03;
    d +=
      `M${r2(Math.cos(angle) * from)} ${r2(Math.sin(angle) * from)}` +
      `L${r2(Math.cos(angle - half) * to)} ${r2(Math.sin(angle - half) * to)}` +
      `L${r2(Math.cos(angle + half) * to)} ${r2(Math.sin(angle + half) * to)}Z`;
  }
  return d;
}

/** A field of small stars in an upper half-disc: none lower than `maxY`, so nothing falls below the ground. */
function skyDust(count: number, radius: number, seed: number, size: number, maxY: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const angle = noise(i, seed) * Math.PI * 2;
    const reach = Math.sqrt(noise(i, seed + 1)) * radius;
    const y = -Math.abs(Math.sin(angle) * reach * 0.8) + maxY;
    d += circle(r2(Math.cos(angle) * reach), r2(y), r2((0.45 + noise(i, seed + 2) * 0.6) * size));
  }
  return d;
}

/** Long thin wedges of light streaming outward from the middle and upward (never down below the ground), the same every run. */
function streams(count: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const angle = Math.PI - 0.35 + (i / count) * (Math.PI + 0.7) + (noise(i, seed) - 0.5) * 0.1;
    const inner = 50 + noise(i, seed + 1) * 40;
    const outer = inner + 40 + noise(i, seed + 2) * 70;
    const half = 0.004 + noise(i, seed + 3) * 0.008;
    d +=
      `M${r2(Math.cos(angle) * inner)} ${r2(Math.sin(angle) * inner)}` +
      `L${r2(Math.cos(angle - half) * outer)} ${r2(Math.sin(angle - half) * outer)}` +
      `L${r2(Math.cos(angle + half) * outer)} ${r2(Math.sin(angle + half) * outer)}Z`;
  }
  return d;
}

/** Four-pointed twinkles at fixed places. */
function twinkles(points: readonly (readonly [number, number, number])[]): string {
  let d = '';
  for (const [x, y, s] of points) {
    d += `M${x} ${r2(y - s)}Q${r2(x + s * 0.18)} ${r2(y - s * 0.18)} ${r2(x + s)} ${y}Q${r2(x + s * 0.18)} ${r2(y + s * 0.18)} ${x} ${r2(y + s)}Q${r2(x - s * 0.18)} ${r2(y + s * 0.18)} ${r2(x - s)} ${y}Q${r2(x - s * 0.18)} ${r2(y - s * 0.18)} ${x} ${r2(y - s)}Z`;
  }
  return d;
}

/** A filled bar from (x0, y0) to (x1, y1): for `beam…` and `soft…` paints, which need a box with height. */
const rect = (x0: number, y0: number, x1: number, y1: number): string => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;

/** Arms curling from `r0` out to `r1`, turning `turn` radians on the way: a swirl. */
function spiral(arms: number, r0: number, r1: number, turn: number, phase: number): string {
  let d = '';
  for (let a = 0; a < arms; a++) {
    for (let k = 0; k <= 8; k++) {
      const radius = r0 + ((r1 - r0) * k) / 8;
      const angle = phase + (a / arms) * Math.PI * 2 + (turn * k) / 8;
      d += `${k === 0 ? 'M' : 'L'}${r2(Math.cos(angle) * radius)} ${r2(Math.sin(angle) * radius)}`;
    }
  }
  return d;
}

/** Forked crackle leaping off a rim of radius `r`, `count` of them, the same every run. */
function crackle(count: number, r: number, reach: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + noise(i, seed) * 0.9;
    let x = Math.cos(angle) * r;
    let y = Math.sin(angle) * r;
    d += `M${r2(x)} ${r2(y)}`;
    for (let s = 1; s <= 3; s++) {
      const out = r + (reach * s) / 3;
      const wobble = (noise(i * 7 + s, seed + 3) - 0.5) * 0.5;
      x = Math.cos(angle + wobble) * out;
      y = Math.sin(angle + wobble) * out;
      d += `L${r2(x)} ${r2(y)}`;
    }
  }
  return d;
}

/** A smooth arc of a circle from one angle to another, in degrees. */
function arc(r: number, from: number, to: number): string {
  const a = (from * Math.PI) / 180;
  const b = (to * Math.PI) / 180;
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${r2(Math.cos(a) * r)} ${r2(Math.sin(a) * r)}A${r} ${r} 0 ${large} 1 ${r2(Math.cos(b) * r)} ${r2(Math.sin(b) * r)}`;
}

// The pinching hand: thumb and index meet at the front, the middle finger stands straight up.
const P02_MIDDLE = 'M0.6 -4.2L5.4 -15.2';
const P02_INDEX = 'M3.2 -3.2Q9.4 -9.6 11.4 -5';
const P02_THUMB = 'M3.6 1.8Q10.2 1.8 11.4 -4.2';

/** The lean form's outline for its afterimage: a tall capsule, hair swept back to a point, collar points at the sides. */
const LEAN_GHOST =
  'M-17 -26Q-17 -42 -4 -44L-24 -52L-14 -42Q-6 -48 4 -46Q17 -44 17 -26V8L26 -2L22 18L17 16V22Q17 36 0 36Q-17 36 -17 22V16L-22 18L-26 -2L-17 8Z';
/** Slicked-back hair: a cap over the crown, swept behind into two points. */
const LEAN_HAIR = 'M-20 14Q-22 2 -14 -4Q-4 -10 8 -8Q18 -6 21 4Q23 10 20 14L14 8Q2 3 -12 8L-16 7L-34 4L-19 1L-33 -12L-15 -4Q-18 6 -20 14Z';
/** Pine, its foot at the origin: something for the sphere to erase. */
const P02_PINE = 'M0 -60L-10 -42H-5L-15 -27H-7L-19 -11H19L7 -27H15L5 -42H10Z';
const P02_PINE_SHADE = 'M0 -60L0 -11H19L7 -27H15L5 -42H10Z';

const VOID_TWINKLES = twinkles([
  [-150, -96, 6],
  [124, -120, 5],
  [160, -20, 6],
  [-110, -20, 4.6],
  [-180, -50, 4],
  [70, -150, 4.4],
  [-50, -170, 5],
  [40, -80, 3.4],
  [-80, -2, 3],
]);

/** Black lightning edged in red: a wide soft red, the red edge, the black core. */
const BOLT = (d: string): readonly Shape[] => [
  { d, stroke: 'fxRed', width: 9, opacity: 0.3 },
  { d, stroke: 'fxRed', width: 5.6 },
  { d, stroke: 'fxBlack', width: 3 },
];
// A canvas sandbag, round-cornered.
const BAG = 'M-11 -20Q-12 -23 -8 -23H8Q12 -23 11 -20V20Q12 23 8 23H-8Q-12 23 -11 20Z';
// Short spiky hair.
const PINK_HAIR = 'M-21 -14L-25 -27L-16 -24L-15 -36L-7 -29L-3 -41L3 -30L10 -38L12 -27L21 -31L20 -20L24 -14Z';

/** A goon in a hat and dark glasses, facing left; `out` knocks it cold. */
function GOON(out: boolean): readonly Shape[] {
  return [
    { d: circle(0, 0, 19), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M6 -17Q19 -10 18 4Q15 15 4 18Q14 6 6 -17Z', fill: 'fxBlack', opacity: 0.2 },
    { d: out ? 'M-15 -14Q-14 -27 -2 -29Q9 -28 9 -17Z' : 'M-11 -16Q-11 -30 0 -30Q11 -30 11 -16Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: out ? 'M-22 -10Q-6 -22 14 -16' : 'M-19 -15.6Q0 -20 19 -15.6', stroke: 'fxBlack', width: 4 },
    { d: out ? 'M-13 -16Q-3 -24 8 -19' : 'M-11 -19H11', stroke: 'fxRed', width: 2 },
    {
      d: out ? 'M-17 -2L-5 -6L-4 0Q-10 5 -16 3ZM-1 -6L9 -9L10 -3Q6 1 0 0Z' : 'M-17 -6H-5V0Q-11 4 -17 0ZM-2 -6H9V0Q4 3 -2 0Z',
      fill: 'fxBlack',
      stroke: 'fxGrey',
      width: 1,
    },
    { d: out ? 'M-5 -6L-1 -6' : 'M-5 -4H-2', stroke: 'fxBlack', width: 1.6 },
    { d: out ? 'M-14 -3L-11 -4' : 'M-15 -4L-12 -4.6M0 -4L3 -4.6', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    out ? { d: ellipse(-8, 10, 3, 3.6), fill: 'outline', stroke: 'outline', width: 1.4 } : { d: 'M-13 9Q-8 7 -3 9', stroke: 'outline', width: 1.4 },
  ];
}

// The blindfold: a band wider than the head, so it reads as wrapped round it.
const P02_BAND = 'M-27.5 -10Q0 -14.5 27.5 -10L26.8 10Q0 6 -26.8 10Z';
// Hair standing up in spikes, swept a little to one side.
const P02_HAIR = 'M-25 -4Q-32 -14 -38 -20Q-29 -20 -24 -22Q-31 -34 -34 -42Q-23 -36 -16 -31Q-20 -44 -19 -54Q-11 -44 -4 -37Q-5 -50 -1 -59Q5 -48 8 -38Q12 -48 20 -54Q19 -42 18 -32Q26 -38 34 -40Q30 -30 26 -21Q32 -20 37 -14Q30 -9 25 -4Z';
// The sign: index straight up, middle crossed over it, ring and little folded under the thumb.
const SEAL_INDEX = 'M-2.2 -4.6Q-1 -12 1.8 -19.8';
const SEAL_MIDDLE = 'M2.6 -4.4Q3 -12 -2.8 -18.8';
const SEAL_FOLD = 'M1.4 -0.4Q4.6 -3.6 6.4 0.6M0.2 2Q3.6 -0.4 5.6 3.4';
const SEAL_THUMB = 'M-5.2 0.6Q-1.2 4 3.8 1.4';
// Cracks running out from a point.
const CRACK = 'M0 0L-14 -20L-10 -34L-22 -52M0 0L18 -12L36 -16L52 -30M0 0L6 22L-4 40L2 60M0 0L-26 6L-44 2L-66 12M-14 -20L-30 -18M18 -12L22 2M6 22L22 30M-26 6L-30 20';

const sprites = {
  // ── two orbs and what they make ─────────────────────────────────────────
  /** The pulling orb: a deep blue light whose swirl curls in to a white heart. Spin it. */
  p02Blue: [
    { d: circle(0, 0, 25), fill: 'softBlue', opacity: 0.9 },
    { d: circle(0, 0, 16), fill: 'glowBlue' },
    { d: spiral(4, 21, 4, 2.4, 0), stroke: 'fxBlue', width: 2.6, opacity: 0.85 },
    { d: spiral(4, 19, 4, 2.4, 0), stroke: 'fxCyan', width: 1.4 },
    { d: circle(0, 0, 11.5), stroke: 'fxBlue', width: 2.4 },
    { d: circle(0, 0, 11.5), stroke: 'fxWhite', width: 0.9, opacity: 0.75 },
    { d: spiral(4, 10, 2, 1.8, 0.8), stroke: 'fxWhite', width: 1, opacity: 0.8 },
    { d: circle(0, 0, 4.4), fill: 'fxWhite' },
  ],
  /** The pushing orb: a red light with a hard white rim, its light shoved outward in spikes. */
  p02Red: [
    { d: circle(0, 0, 27), fill: 'softRed', opacity: 0.95 },
    { d: star(12, 27, 12, -90), fill: 'softOrange', opacity: 0.8 },
    { d: star(12, 22, 11, -75), fill: 'fxRed', opacity: 0.55 },
    { d: rays(12, 14, 25), stroke: 'fxRed', width: 2.4 },
    { d: rays(12, 14, 21), stroke: 'fxOrange', width: 1 },
    { d: circle(0, 0, 15), fill: 'glowRed' },
    { d: crackle(6, 11, 6, 5), stroke: 'fxOrange', width: 1.6, opacity: 0.85 },
    { d: circle(0, 0, 11.5), stroke: 'fxRed', width: 2.2 },
    { d: circle(0, 0, 11.5), stroke: 'fxOrange', width: 0.8, opacity: 0.8 },
    { d: circle(0, 0, 8), fill: 'glowWhite' },
    { d: circle(0, 0, 4.2), fill: 'fxWhite' },
  ],
  /** The merged orb, small and seething, held at the fingertips: a trace of blue and red still turning in it. */
  p02VioletA: [
    { d: circle(0, 0, 24), fill: 'softPurple' },
    { d: circle(0, 0, 13), fill: 'glowPurple' },
    { d: arc(8.6, 110, 250), stroke: 'fxCyan', width: 1.8, opacity: 0.85 },
    { d: arc(8.6, -70, 70), stroke: 'fxRed', width: 1.8, opacity: 0.85 },
    { d: circle(0, 0, 10.4), stroke: 'fxPurple', width: 2.2 },
    { d: circle(0, 0, 10.4), stroke: 'fxPink', width: 0.9 },
    { d: crackle(5, 11, 9, 2), stroke: 'fxPurple', width: 2.8, opacity: 0.7 },
    { d: crackle(5, 11, 9, 2), stroke: 'fxWhite', width: 1.1 },
    { d: circle(0, 0, 3.8), fill: 'fxWhite' },
  ],
  /** The same, its crackle leaping from other places: flick between the two. */
  p02VioletB: [
    { d: circle(0, 0, 24), fill: 'softPurple' },
    { d: circle(0, 0, 13.6), fill: 'glowPurple' },
    { d: arc(8.6, 200, 340), stroke: 'fxCyan', width: 1.8, opacity: 0.85 },
    { d: arc(8.6, 20, 160), stroke: 'fxRed', width: 1.8, opacity: 0.85 },
    { d: circle(0, 0, 10.4), stroke: 'fxPurple', width: 2.2 },
    { d: circle(0, 0, 10.4), stroke: 'fxPink', width: 0.9 },
    { d: crackle(6, 11, 10, 9), stroke: 'fxPurple', width: 2.8, opacity: 0.7 },
    { d: crackle(6, 11, 10, 9), stroke: 'fxWhite', width: 1.1 },
    { d: circle(0, 0, 4.2), fill: 'fxWhite' },
  ],
  /** The released sphere: a vast violet mass, white-hot at the heart, crackling at the rim. Radius 40 at scale 1. */
  p02SphereA: [
    { d: circle(0, 0, 66), fill: 'softPurple' },
    { d: circle(0, 0, 47), fill: 'glowPurple' },
    { d: circle(0, 0, 40), fill: 'fxPurple', opacity: 0.42 },
    { d: spiral(3, 38, 12, 2.2, 0.3), stroke: 'fxPink', width: 4, opacity: 0.55 },
    { d: spiral(2, 36, 14, 2.4, 1.2), stroke: 'fxBlue', width: 1.8, opacity: 0.6 },
    { d: spiral(2, 36, 14, 2.4, 2.8), stroke: 'fxRed', width: 1.8, opacity: 0.6 },
    { d: circle(0, 0, 22), fill: 'glowWhite' },
    { d: circle(0, 0, 40), stroke: 'fxWhite', width: 2.6, opacity: 0.9 },
    { d: circle(0, 0, 43), stroke: 'fxPink', width: 1.4, opacity: 0.6 },
    { d: crackle(7, 40, 16, 4), stroke: 'fxPurple', width: 4, opacity: 0.6 },
    { d: crackle(7, 40, 16, 4), stroke: 'fxWhite', width: 1.6 },
    { d: circle(0, 0, 8), fill: 'fxWhite' },
  ],
  p02SphereB: [
    { d: circle(0, 0, 68), fill: 'softPurple' },
    { d: circle(0, 0, 48), fill: 'glowPurple' },
    { d: circle(0, 0, 40), fill: 'fxPurple', opacity: 0.42 },
    { d: spiral(3, 38, 12, 2.2, 1.3), stroke: 'fxPink', width: 4, opacity: 0.55 },
    { d: spiral(2, 36, 14, 2.4, 2.2), stroke: 'fxBlue', width: 1.8, opacity: 0.6 },
    { d: spiral(2, 36, 14, 2.4, 3.8), stroke: 'fxRed', width: 1.8, opacity: 0.6 },
    { d: circle(0, 0, 23), fill: 'glowWhite' },
    { d: circle(0, 0, 40), stroke: 'fxWhite', width: 2.6, opacity: 0.9 },
    { d: circle(0, 0, 43), stroke: 'fxPink', width: 1.4, opacity: 0.6 },
    { d: crackle(8, 40, 18, 11), stroke: 'fxPurple', width: 4, opacity: 0.6 },
    { d: crackle(8, 40, 18, 11), stroke: 'fxWhite', width: 1.6 },
    { d: circle(0, 0, 9), fill: 'fxWhite' },
  ],
  /** Torn air streaming behind the sphere, to -x from its centre. */
  p02Wake: [
    // Soft all round and tapered to points behind, so its tail never ends in a hard edge.
    { d: ellipse(-85, 0, 88, 34), fill: 'softPurple', opacity: 0.7 },
    { d: 'M-130 -21L-10 -26V-16Z', fill: 'beamPink', opacity: 0.7 },
    { d: 'M-150 17L-6 12V22Z', fill: 'beamPink', opacity: 0.7 },
    { d: 'M-110 0L0 -4.5V4.5Z', fill: 'beamWhite', opacity: 0.8 },
  ],
  /** Its light thrown on the ground beneath it. */
  p02FloorGlow: [{ d: ellipse(0, -3, 70, 9), fill: 'softPurple' }],
  /**
   * The scar it leaves: a scorched furrow along the top of the ground, with
   * rubble heaped on its lips, tapering to nothing at both ends. From its left
   * end, 100 long to +x: stretch it with `sx`. The ground line is y = 0; only
   * a faint soft shadow goes below it.
   */
  p02Trench: [
    { d: ellipse(50, 0, 52, 4), fill: 'softBlack', opacity: 0.7 },
    { d: 'M0 0Q12 -3.6 50 -3.8Q88 -3.6 100 0Q88 1.6 50 1.8Q12 1.6 0 0Z', fill: 'fxBlack', opacity: 0.55 },
    { d: 'M2 -0.6Q14 -4.2 50 -4.4Q86 -4.2 98 -0.6', stroke: 'fxGrey', width: 1.1, opacity: 0.55 },
    { d: 'M10 -3L14 -5.6L18 -3.4M30 -4L33 -6.4L37 -4.2M56 -4.2L60 -6.6L63 -4.2M78 -3.6L81 -5.8L85 -3.2', fill: 'fxGrey', opacity: 0.6 },
  ],
  /** The scar's heat: a violet glow along it, faded as it cools. Same length as the scar; soft at both ends. */
  p02TrenchGlow: [
    { d: ellipse(50, -4, 52, 10), fill: 'softPurple' },
    { d: ellipse(50, -1.4, 50, 2.2), fill: 'glowPink' },
  ],
  /** The ground for the wide shots: a soft shadow of earth along the ground line (y = 0), fading out at every edge. */
  p02Ground: [
    { d: ellipse(80, 0, 250, 9), fill: 'softBrown', opacity: 0.45 },
    { d: ellipse(80, -1, 210, 3.2), fill: 'softBrown', opacity: 0.55 },
  ],
  /** A pine, its foot at the origin. */
  p02Pine: [
    { d: rect(-2.8, -13, 2.8, 0), fill: 'wood', stroke: 'outline', width: 1.3 },
    { d: P02_PINE, fill: 'leaf', stroke: 'outline', width: O },
    { d: P02_PINE_SHADE, fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-3 -50L-6 -44M-5 -35L-10 -29M-6 -20L-13 -13', stroke: 'fxWhite', width: 1.2, opacity: 0.4 },
    { d: P02_PINE, stroke: 'outline', width: O },
  ],
  /** A boulder, its foot at the origin. */
  p02Rock: [
    { d: 'M-24 0Q-27 -14 -16 -24Q-4 -33 9 -28Q22 -24 24 -11Q26 -3 22 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M6 -28Q22 -24 24 -11Q26 -3 22 0H2Q12 -12 6 -28Z', fill: 'fxBlack', opacity: 0.22 },
    { d: 'M-18 -16Q-12 -24 -3 -26', stroke: 'fxWhite', width: 1.6, opacity: 0.5 },
    { d: 'M-4 -10L2 -15L1 -20M-12 -4L-7 -8', stroke: 'outline', width: 1.1 },
  ],
  /** A short violet arc of crackle, leaping across a gap. Two drawings to flick between. */
  p02ArcA: [
    { d: 'M-12 2L-6 -3L-2 2L3 -4L8 1L12 -2', stroke: 'fxPurple', width: 3.4, opacity: 0.7 },
    { d: 'M-12 2L-6 -3L-2 2L3 -4L8 1L12 -2', stroke: 'fxWhite', width: 1.2 },
  ],
  p02ArcB: [
    { d: 'M-12 -1L-7 3L-3 -3L1 2L6 -3L12 1', stroke: 'fxPurple', width: 3.4, opacity: 0.7 },
    { d: 'M-12 -1L-7 3L-3 -3L1 2L6 -3L12 1', stroke: 'fxWhite', width: 1.2 },
  ],
  /** A streak of light shooting across the dark, along +x. */
  p02Streak: [
    { d: 'M-40 -1.4H30V1.4H-40Z', fill: 'beamCyan' },
    { d: circle(30, 0, 2.4), fill: 'glowWhite' },
  ],
  /** A mote of violet light, drifting in to the orb. */
  p02Mote: [
    { d: circle(0, 0, 4), fill: 'glowPurple' },
    { d: circle(0, 0, 1.2), fill: 'fxWhite' },
  ],
  /** A rolling cloud of dust, soft-edged. */
  p02Dust: [
    { d: circle(0, 0, 11), fill: 'softGrey', opacity: 0.9 },
    { d: circle(-6, 3, 7), fill: 'softWhite', opacity: 0.35 },
    { d: circle(6, -2, 8), fill: 'softGrey', opacity: 0.8 },
  ],
  /** A hand pinching something at (11.4, -4.6), the middle finger straight up. */
  p02Pinch: [
    { d: P02_MIDDLE, stroke: 'outline', width: FINGER_OUT },
    { d: P02_MIDDLE, stroke: 'body', width: FINGER_IN },
    { d: circle(0, 0, 5), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: P02_INDEX + P02_THUMB, stroke: 'outline', width: FINGER_OUT },
    { d: P02_INDEX + P02_THUMB, stroke: 'body', width: FINGER_IN },
    { d: 'M-3.4 1.4Q-1.6 3 0.2 1.8', stroke: 'outline', width: 1 },
  ],

  // ── the void ────────────────────────────────────────────────────────────
  /** Spiky white hair standing up off the top of its head. Draw it behind the body, at the body's centre. */
  p02Hair: [
    { d: P02_HAIR, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-21 -26Q-26 -32 -29 -38M-10 -32Q-14 -40 -16 -48M2 -36Q1 -44 -1 -52M13 -32Q15 -40 18 -48M22 -24Q27 -30 31 -35', stroke: 'fxGrey', width: 1.7, opacity: 0.55 },
    { d: 'M-16 -30Q-19 -35 -22 -40M-4 -36Q-6 -41 -8 -46M8 -36Q9 -41 11 -45', stroke: 'fxCyan', width: 1, opacity: 0.35 },
  ],
  /** A dark blindfold round its head, centred between the eyes. Narrow it with `sx` when it is pushed up the head. */
  p02Band: [
    { d: P02_BAND, fill: 'fxBlack' },
    { d: 'M-27.5 -10Q0 -14.5 27.5 -10M26.8 10Q0 6 -26.8 10', stroke: 'fxGrey', width: 1.2 },
    { d: 'M-17 -8.6Q0 -11.6 17 -8.6', stroke: 'fxWhite', width: 1.1, opacity: 0.3 },
    { d: 'M-26 3Q-24 0 -22 4M22 4Q24 0 26 3', stroke: 'fxGrey', width: 0.9, opacity: 0.6 },
  ],
  /** A raised hand, index and middle fingers crossed (the middle over the index), ring and little folded down under the thumb. */
  p02Seal: [
    { d: SEAL_INDEX, stroke: 'outline', width: 5 },
    { d: SEAL_INDEX, stroke: 'body', width: 3.1 },
    { d: circle(0, 0, 5.4), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: SEAL_FOLD, stroke: 'outline', width: 4.4 },
    { d: SEAL_FOLD, stroke: 'body', width: 2.6 },
    { d: SEAL_MIDDLE, stroke: 'outline', width: 5 },
    { d: SEAL_MIDDLE, stroke: 'body', width: 3.1 },
    { d: SEAL_THUMB, stroke: 'outline', width: 4.6 },
    { d: SEAL_THUMB, stroke: 'body', width: 2.8 },
  ],
  /** The darkness swelling out of it: a black sphere with stars in it, a corona of cold light round its edge. Radius 100. */
  p02VoidShell: [
    // A soft vignette, not a disc: dark in the middle, fading to nothing at its rim, one thin ring of cold light.
    { d: circle(0, 0, 110), fill: 'softCyan', opacity: 0.4 },
    { d: circle(0, 0, 100), fill: 'softBlack' },
    { d: circle(0, 0, 76), fill: 'softBlack' },
    { d: circle(0, 0, 50), fill: 'softBlack' },
    { d: skyDust(30, 70, 3, 1.4, 20), fill: 'fxWhite', opacity: 0.6 },
    // Only over the top: a dome of light, nothing drawn down through the ground.
    { d: arc(82, 165, 375), stroke: 'fxCyan', width: 1.4, opacity: 0.5 },
  ],
  /**
   * Inside: space, nebulae and stars, a dome over the stage. Soft at every
   * edge, centred well above the ground so almost nothing reaches below it
   * (its origin goes 10 above the ground line; stars stop above it).
   */
  p02VoidSky: [
    { d: ellipse(0, -90, 220, 150), fill: 'softBlack' },
    { d: ellipse(0, -46, 160, 96), fill: 'softBlack' },
    { d: ellipse(0, -24, 110, 62), fill: 'softBlack', opacity: 0.8 },
    { d: ellipse(-70, -80, 90, 34), fill: 'softPurple', opacity: 0.5 },
    { d: ellipse(80, -50, 100, 34), fill: 'softBlue', opacity: 0.5 },
    { d: ellipse(0, -20, 150, 26), fill: 'softCyan', opacity: 0.15 },
    { d: skyDust(130, 170, 11, 1.6, 6), fill: 'fxWhite', opacity: 0.55 },
    { d: skyDust(36, 150, 23, 2.4, 6), fill: 'fxCyan', opacity: 0.6 },
    { d: VOID_TWINKLES, fill: 'fxWhite' },
  ],
  /** The vast black sun at the heart of it: a black disc in a corona of white and cold blue, light streaming off it. */
  p02VoidSun: [
    { d: circle(0, 0, 150), fill: 'softBlue', opacity: 0.4 },
    { d: circle(0, 0, 100), fill: 'glowWhite' },
    { d: circle(0, 0, 90), fill: 'glowCyan', opacity: 0.85 },
    { d: rays(56, 58, 110), stroke: 'fxWhite', width: 0.8, opacity: 0.4 },
    { d: circle(0, 0, 52), fill: 'fxBlack' },
    { d: circle(0, 0, 47), stroke: 'fxBlue', width: 2, opacity: 0.5 },
    { d: circle(0, 0, 52.5), stroke: 'fxWhite', width: 3.2 },
    { d: circle(0, 0, 57), stroke: 'fxCyan', width: 1.4, opacity: 0.8 },
  ],
  /** Light streaming outward through the void, everywhere at once. Two drawings to flick between. */
  p02StreamA: [
    { d: streams(40, 1), fill: 'fxWhite', opacity: 0.4 },
    { d: streams(24, 2), fill: 'fxCyan', opacity: 0.45 },
  ],
  p02StreamB: [
    { d: streams(40, 5), fill: 'fxWhite', opacity: 0.4 },
    { d: streams(24, 6), fill: 'fxCyan', opacity: 0.45 },
  ],
  /** Everything there is to know, pouring into one place from every side. */
  p02Flood: [
    { d: circle(0, 0, 34), fill: 'softCyan', opacity: 0.85 },
    { d: converge(26, 7, 13, 44), fill: 'fxCyan', opacity: 0.7 },
    { d: converge(30, 8, 15, 40), fill: 'fxWhite', opacity: 0.9 },
    { d: circle(0, 0, 14), fill: 'glowWhite', opacity: 0.7 },
  ],
  /** The void cracking, from a point. */
  voidCrack: [
    { d: CRACK, stroke: 'fxCyan', width: 4.4, opacity: 0.5 },
    { d: CRACK, stroke: 'fxWhite', width: 1.8 },
    { d: circle(0, 0, 6), fill: 'glowWhite' },
  ],
  /** A falling shard of the void. */
  voidShard: [
    { d: 'M-9 -5L8 -9L4 9Z', fill: 'fxBlack', stroke: 'fxCyan', width: 2.4, opacity: 0.6 },
    { d: 'M-9 -5L8 -9L4 9Z', fill: 'fxBlack', stroke: 'fxWhite', width: 1.1 },
    { d: circle(1, -2, 1) + circle(4, 3, 0.7), fill: 'fxWhite' },
  ],

  // ── black sparks ────────────────────────────────────────────────────────
  /** Black lightning with a red edge, from its root at the origin outward along +x. */
  blackBoltA: [
    { d: 'M0 0L8 -4L6 -9L17 -12L14 -18L26 -22M8 -4L14 -1L19 2M17 -12L23 -9', stroke: 'fxRed', width: 5.2 },
    { d: 'M0 0L8 -4L6 -9L17 -12L14 -18L26 -22M8 -4L14 -1L19 2M17 -12L23 -9', stroke: 'fxBlack', width: 3 },
  ],
  blackBoltB: [
    { d: 'M0 0L9 3L7 -3L18 0L16 -6L28 -4M9 3L13 9L19 10M18 0L24 4', stroke: 'fxRed', width: 5.2 },
    { d: 'M0 0L9 3L7 -3L18 0L16 -6L28 -4M9 3L13 9L19 10M18 0L24 4', stroke: 'fxBlack', width: 3 },
  ],
  /** Black lightning edged in red, a forked bolt from the origin out along +x, about 56 long. Three shapes to mix. */
  p02BoltA: BOLT('M0 0L12 -5L9 -11L24 -14L20 -22L38 -24L34 -31L54 -37M24 -14L31 -6L42 -7M38 -24L47 -17'),
  p02BoltB: BOLT('M0 0L14 4L11 -3L27 1L24 -6L42 -3L40 -10L62 -8M27 1L33 9L45 11M42 -3L51 3'),
  p02BoltC: BOLT('M0 0L10 -2L8 6L22 4L20 12L36 12L33 20L52 23M22 4L29 -4M36 12L45 6'),
  /** The burst at the point of contact: a black star rimmed in red, a red glow round it, white at the heart. */
  p02Burst: [
    { d: circle(0, 0, 34), fill: 'glowRed' },
    { d: star(12, 27, 10, -80), fill: 'fxRed', opacity: 0.8 },
    { d: star(12, 23, 8.6, -80), fill: 'fxBlack', stroke: 'fxRed', width: 2 },
    { d: star(8, 12, 5, -60), fill: 'fxRed' },
    { d: circle(0, 0, 4.4), fill: 'fxWhite' },
  ],
  /**
   * The impact frame: the picture black, torn by red light from the point of
   * contact. Drawn behind; huge. Round and fading at its edge rather than a
   * rectangle, because it spills over whatever the host shows round the avatar.
   */
  p02Impact: [
    { d: circle(0, 0, 420), fill: 'softBlack' },
    { d: circle(0, 0, 300), fill: 'softBlack' },
    { d: circle(0, 0, 170), fill: 'fxBlack' },
    { d: sunburst(18, 14, 330), fill: 'fxRed', opacity: 0.5 },
    { d: circle(0, 0, 80), fill: 'glowRed' },
    {
      d: 'M0 0L30 -16L26 -34L60 -52L56 -80M0 0L-34 -10L-50 -36L-86 -40M0 0L-20 30L-52 40L-70 74M0 0L36 22L70 18L96 46M0 0L8 -40L-6 -70',
      stroke: 'fxRed',
      width: 5,
    },
    {
      d: 'M0 0L30 -16L26 -34L60 -52L56 -80M0 0L-34 -10L-50 -36L-86 -40M0 0L-20 30L-52 40L-70 74M0 0L36 22L70 18L96 46M0 0L8 -40L-6 -70',
      stroke: 'fxWhite',
      width: 1.4,
    },
  ],
  /** A ring of red force with a black heart line, spreading from a hit. */
  p02RedRing: [
    { d: circle(0, 0, 30), stroke: 'fxRed', width: 4.4 },
    { d: circle(0, 0, 30), stroke: 'fxBlack', width: 1.6 },
    { d: circle(0, 0, 25), stroke: 'fxRed', width: 1.2, opacity: 0.6 },
  ],
  /** A heavy canvas sandbag, standing; drawn round its centre (46 tall, so its foot is 23 below). */
  p02Bag: [
    { d: BAG, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M4 -23H8Q12 -23 11 -20V20Q12 23 8 23H4Q8 0 4 -23Z', fill: 'fxBrown', opacity: 0.4 },
    { d: rect(-11.4, -15, 11.4, -11) + rect(-11.4, 11, 11.4, 15), fill: 'wood', stroke: 'outline', width: 1.1 },
    { d: 'M-7 -8V8M7 -8V8', stroke: 'wood', width: 1, opacity: 0.6 },
    { d: circle(-0.5, -0.5, 5.6), fill: 'paper', stroke: 'fxRed', width: 1.8 },
    { d: circle(-0.5, -0.5, 2), fill: 'fxRed' },
    { d: 'M-8.6 -19V9', stroke: 'fxWhite', width: 1.4, opacity: 0.35 },
    { d: 'M-4 -23L-1 -28H1L4 -23Z', fill: 'wood', stroke: 'outline', width: 1.1 },
  ],
  /** The same bag in the impact frame: a black shape rimmed in red. */
  p02BagInk: [
    { d: BAG, fill: 'fxBlack', stroke: 'fxRed', width: 2 },
    { d: circle(-0.5, -0.5, 5.6), stroke: 'fxRed', width: 1.4 },
  ],
  /** Short spiky hair, pink with darker roots. Draw it behind the body, at the body's centre. */
  p02PinkHair: [
    { d: PINK_HAIR, fill: 'fxPink', stroke: 'outline', width: O },
    { d: 'M-15 -26L-17 -31M-6 -29L-6 -36M4 -30L5 -37M13 -26L16 -31', stroke: 'fxRed', width: 1.5, opacity: 0.45 },
    { d: 'M-10 -30L-11 -33M1 -33L1 -37', stroke: 'fxWhite', width: 1.1, opacity: 0.5 },
  ],
  /** A training dummy: a sack on a post, a target on its chest. It stands on the ledge when drawn at y = 0. */
  sackDummy: [
    { d: 'M-1.7 8V26.4H1.7V8Z' + ellipse(0, 26.6, 7.4, 1.9), fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: 'M-15.6 -7.8H15.6V-4.2H-15.6Z', fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: ellipse(0, 0, 9.8, 12.2), fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-9.2 -5.2Q0 -3 9.2 -5.2M-8.8 6.4Q0 8.6 8.8 6.4', stroke: 'wood', width: 1.3 },
    { d: circle(0, 0.6, 4.2), fill: 'paper', stroke: 'fxRed', width: 1.7 },
    { d: circle(0, 0.6, 1.5), fill: 'fxRed' },
    { d: circle(0, -18.6, 7), fill: 'woodLight', stroke: 'outline', width: O },
  ],

  // ── the lean form and the shop ──────────────────────────────────────────
  /** Round glasses over its eyes, lenses clear. Centre it between the eyes. */
  roundSpecs: [
    { d: circle(-10.4, 0, 9.4) + circle(10.4, 0, 9.4), fill: 'fxWhite', opacity: 0.07 },
    { d: circle(-10.4, 0, 9.4) + circle(10.4, 0, 9.4) + 'M-1.6 -1.6Q0 -3 1.6 -1.6M-19.6 -2L-25 -4.6M19.6 -2L25 -4.6', stroke: 'outline', width: 1.8 },
    { d: 'M-16 -4Q-14.4 -7.4 -10.6 -8M4.8 -4Q6.4 -7.4 10.2 -8', stroke: 'fxWhite', width: 1.3, opacity: 0.8 },
  ],
  /** The same glasses catching the light: blank white lenses, the eyes behind them gone. */
  roundSpecsGlare: [
    { d: circle(-10.4, 0, 9.4) + circle(10.4, 0, 9.4), fill: 'fxWhite', opacity: 0.94 },
    { d: 'M-16.6 4L-6.6 -6M-13 7.4L-4.4 -1.2M4.2 4L14.2 -6M7.8 7.4L16.4 -1.2', stroke: 'fxCyan', width: 1.3, opacity: 0.55 },
    { d: circle(-10.4, 0, 9.4) + circle(10.4, 0, 9.4) + 'M-1.6 -1.6Q0 -3 1.6 -1.6M-19.6 -2L-25 -4.6M19.6 -2L25 -4.6', stroke: 'outline', width: 1.8 },
  ],
  /** Steam coming off it as the fat burns away. */
  steamCurl: [
    {
      d: 'M-5.6 3.6C-9.4 3.6 -9.4 -1.4 -5.4 -1.8C-5.4 -6.6 1.2 -7.2 2.4 -3.2C6.6 -4 8 2 4.4 3.6Z',
      fill: 'fxWhite',
      stroke: 'fxGrey',
      width: 0.9,
      opacity: 0.8,
    },
  ],
  /** A steamed bun, pleated on top. */
  porkBun: [
    { d: 'M-9 3Q-9.6 -7 0 -7.6Q9.6 -7 9 3Q8 6.4 0 6.4Q-8 6.4 -9 3Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-7 3.6Q0 6.4 7 3.6', stroke: 'woodLight', width: 1.6, opacity: 0.8 },
    { d: 'M0 -7Q-1.2 -4.4 0 -2.4M-3.4 -6.2Q-3 -3.8 -1.2 -2.8M3.4 -6.2Q3 -3.8 1.2 -2.8', stroke: 'outline', width: 0.9, opacity: 0.75 },
  ],
  /** The bun with one big bite gone. */
  porkBunBit: [
    {
      d: 'M-9 3Q-9.6 -7 0 -7.6Q4 -7.4 6.4 -5.8Q4.4 -3.6 6 -1.8Q4.4 0.6 6.8 2.4Q6 4.4 7.8 5.2Q5 6.4 0 6.4Q-8 6.4 -9 3Z',
      fill: 'paper',
      stroke: 'outline',
      width: O,
    },
    { d: 'M5.6 -5Q3.8 -3.4 5.2 -1.8Q3.6 0.6 5.8 2.4', stroke: 'fxBrown', width: 1.4, opacity: 0.8 },
    { d: 'M-3.4 -6.2Q-3 -3.8 -1.2 -2.8M0 -7Q-1.2 -4.4 0 -2.4', stroke: 'outline', width: 0.9, opacity: 0.75 },
  ],
  /** A wrapped sweet. */
  sweetWrapped: [
    { d: 'M-4.2 0L-9.4 -4L-9.4 4ZM4.2 0L9.4 -4L9.4 4Z', fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: ellipse(0, 0, 5.2, 4.2), fill: 'fxPink', stroke: 'outline', width: 1.3 },
    { d: 'M-2.4 -3.4L-0.4 3.6M1.6 -3.6L3.4 2.8', stroke: 'fxWhite', width: 1.1 },
  ],
  /** The sweet itself, unwrapped: small, hard and shiny. */
  sweetBall: [
    { d: circle(0, 0, 3.2), fill: 'fxPink', stroke: 'outline', width: 1.1 },
    { d: circle(-1, -1, 1), fill: 'fxWhite' },
  ],
  /** A bullet, nose to +x. */
  bulletShot: [
    { d: 'M-5.4 -2H2.4Q6 -2 6 0Q6 2 2.4 2H-5.4Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M-1.6 -1.8V1.8', stroke: 'metalShade', width: 1.2 },
  ],
  /** Air torn behind something fast, trailing to +x from the origin. */
  speedTrail: [{ d: 'M2 -2.4H30M6 0H40M2 2.4H26', stroke: 'fxGrey', width: 1.2, opacity: 0.85 }],
  /** A shot going off out of sight. */
  muzzleFlash: [
    { d: star(8, 10, 4), fill: 'fxOrange', stroke: 'outline', width: 1.1 },
    { d: star(8, 5.6, 2.4, -70), fill: 'fxWhite' },
  ],
  /** The bright ping where two hard things meet. */
  pingFlash: [
    { d: star(4, 12, 2.2), fill: 'fxWhite', stroke: 'fxOrange', width: 1 },
    { d: rays(8, 8, 13), stroke: 'fxWhite', width: 1.2 },
  ],

  // ── the lean form ───────────────────────────────────────────────────────
  /** A stack of wooden crates, its foot at the origin. */
  p02Crates: [
    { d: rect(-24, -22, 0, 0) + rect(2, -22, 26, 0) + rect(-12, -44, 12, -22), fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-24 -22L0 0M0 -22L-24 0M2 -22L26 0M26 -22L2 0M-12 -44L12 -22M12 -44L-12 -22', stroke: 'wood', width: 2 },
    { d: rect(-24, -22, 0, 0) + rect(2, -22, 26, 0) + rect(-12, -44, 12, -22), stroke: 'outline', width: O },
    { d: 'M-22 -20H-2M4 -20H24M-10 -42H10', stroke: 'fxWhite', width: 1, opacity: 0.4 },
  ],
  /** The same crates smashed to a heap of boards and splinters, its foot at the origin. */
  p02Rubble: [
    { d: 'M-34 0Q-30 -10 -18 -12Q-8 -16 4 -12Q18 -14 28 -6Q34 -2 36 0Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-30 -6L-6 -20L-4 -16L-28 -2Z', fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: 'M2 -10L26 -22L28 -18L4 -6Z', fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: 'M-14 -4L6 -26L9 -24L-10 -2Z', fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: 'M-20 -2L-12 -6M14 -4L22 -8M-2 -8L4 -6', stroke: 'outline', width: 1, opacity: 0.6 },
    { d: circle(20, -3, 3) + circle(-24, -2, 2.4), fill: 'fxGrey', stroke: 'outline', width: 1 },
  ],
  /** A splintered board, flying. */
  p02Plank: [{ d: 'M-6 -1.6H5L6.4 0L5 1.6H-6Z', fill: 'woodLight', stroke: 'outline', width: 1.1 }],
  /** Heat pouring off it as it burns the fat away. Drawn behind. */
  p02Heat: [
    { d: circle(0, 0, 48), fill: 'softOrange', opacity: 0.8 },
    { d: circle(0, -6, 34), fill: 'softRed', opacity: 0.6 },
  ],
  /** A soft puff of steam. */
  p02Steam: [
    { d: circle(0, 0, 9), fill: 'softWhite' },
    { d: circle(3, -3, 6), fill: 'softWhite', opacity: 0.9 },
    { d: circle(-2, 1, 4.6), fill: 'softGrey', opacity: 0.5 },
  ],
  /** A great cloud of steam filling the picture, thickest in the middle. */
  p02SteamCloud: [
    { d: circle(0, 0, 90), fill: 'softWhite' },
    { d: circle(-30, -20, 50) + circle(34, -10, 46) + circle(0, 26, 50), fill: 'softWhite', opacity: 0.9 },
    { d: circle(0, 0, 44), fill: 'softWhite' },
    { d: circle(-12, -8, 26) + circle(16, 6, 24), fill: 'fxWhite', opacity: 0.45 },
    { d: circle(-40, 30, 30) + circle(44, 28, 28), fill: 'softGrey', opacity: 0.45 },
  ],
  /** A smear of light along a dash, 100 long: stretch it with `sx`. */
  p02Swish: [
    // Tapered: it thins to nothing at both ends, fullest just behind where it arrived.
    { d: 'M-50 0Q10 -14 40 -12Q50 -8 50 0Q50 8 40 12Q10 14 -50 0Z', fill: 'beamWhite', opacity: 0.55 },
    { d: 'M-50 0Q10 -4.5 44 -4Q50 -2 50 0Q50 2 44 4Q10 4.5 -50 0Z', fill: 'beamCyan', opacity: 0.8 },
  ],
  /** A pale afterimage of the lean form, hair, collar and glasses, left where it stood an instant ago. */
  p02Ghost: [
    { d: LEAN_GHOST, fill: 'softCyan', opacity: 0.75 },
    { d: LEAN_GHOST, fill: 'fxCyan', opacity: 0.18 },
    { d: LEAN_GHOST, stroke: 'fxWhite', width: 1.8, opacity: 0.9 },
    { d: circle(-8, -10, 6) + circle(8, -10, 6) + 'M-2 -11Q0 -12.4 2 -11', stroke: 'fxWhite', width: 1.4, opacity: 0.9 },
    { d: 'M-11 -6L-4 -3M11 -6L4 -3', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
  ],
  /** Black hair slicked back over the lean form's head, swept to a point behind. Its origin is the top of the head; drawn behind. */
  p02LeanHair: [
    { d: LEAN_HAIR, fill: 'fxBlack', stroke: 'fxGrey', width: 2.2 },
    { d: LEAN_HAIR, fill: 'fxGrey', opacity: 0.3 },
    { d: 'M-12 -3Q0 -9 13 -3M-17 2L-30 -9M-15 6L-31 3', stroke: 'fxGrey', width: 1.3, opacity: 0.75 },
    { d: 'M-6 -5Q4 -8 11 -4', stroke: 'fxWhite', width: 1, opacity: 0.55 },
  ],
  /** A stiff white collar standing out at both sides of the lean form. Drawn behind, centred. */
  p02Collar: [
    { d: 'M-12 -4L-28 -14L-23 7ZM12 -4L28 -14L23 7Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-15 -3L-25 -10M15 -3L25 -10', stroke: 'fxGrey', width: 1, opacity: 0.6 },
    { d: 'M-24 0L-30 12L-16 10ZM24 0L30 12L16 10Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
  ],
  /** A narrow dark tie, its knot at the origin. */
  p02Tie: [
    { d: 'M-2.6 0H2.6L3.4 2.8L1.6 4.2L3 13L0 16.4L-3 13L-1.6 4.2L-3.4 2.8Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: 'M-2 0.8H2', stroke: 'fxGrey', width: 0.8, opacity: 0.7 },
  ],
  /** A hand with one finger pointing up: for pushing glasses up the nose. */
  p02Point: [
    { d: 'M0.8 -3.6L1.8 -14', stroke: 'outline', width: 4.6 },
    { d: circle(0, 0, 4.8), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M0.8 -3.6L1.8 -14', stroke: 'body', width: 2.8 },
    { d: 'M-3.6 -1Q-1.6 1.6 2.4 0.4', stroke: 'outline', width: 1 },
  ],

  // ── the shop ────────────────────────────────────────────────────────────
  /**
   * Shop shelves stacked with goods, its foot at the origin. Drawn behind. Not a
   * room: a soft wash of warm shadow that fades out at every edge, with two
   * shelf boards and their goods floating in it, no frame round them.
   */
  p02Shelf: [
    { d: ellipse(0, -46, 74, 56), fill: 'softBrown', opacity: 0.8 },
    { d: ellipse(0, -40, 52, 36), fill: 'softOrange', opacity: 0.12 },
    { d: 'M-50 -62Q-50 -64 -47 -64H47Q50 -64 50 -62V-61H-50ZM-46 -32Q-46 -34 -43 -34H43Q46 -34 46 -32V-31H-46Z', fill: 'woodLight', stroke: 'outline', width: 1, opacity: 0.85 },
    { d: rect(-44, -75, -37, -64) + rect(-35, -75, -28, -64) + rect(26, -45, 32, -34) + rect(34, -45, 40, -34), fill: 'fxRed', stroke: 'outline', width: 0.9, opacity: 0.85 },
    { d: rect(-22, -80, -6, -64) + rect(-42, -48, -28, -34), fill: 'fxBlue', stroke: 'outline', width: 0.9, opacity: 0.85 },
    { d: 'M2 -64V-73Q2 -76 4 -77V-80H7V-77Q9 -76 9 -73V-64ZM12 -64V-73Q12 -76 14 -77V-80H17V-77Q19 -76 19 -73V-64Z', fill: 'fxGreen', stroke: 'outline', width: 0.9, opacity: 0.85 },
    { d: rect(24, -76, 35, -64) + rect(38, -76, 46, -64), fill: 'fxOrange', stroke: 'outline', width: 0.9, opacity: 0.85 },
    { d: 'M-22 -34V-43Q-22 -46 -17 -46Q-12 -46 -12 -43V-34ZM-8 -34V-43Q-8 -46 -3 -46Q2 -46 2 -43V-34Z', fill: 'paper', stroke: 'outline', width: 0.9, opacity: 0.8 },
    { d: rect(-23, -48, -11, -45.5) + rect(-9, -48, 3, -45.5), fill: 'fxGold', stroke: 'outline', width: 0.7, opacity: 0.85 },
    { d: rect(8, -45, 22, -34), fill: 'fxPink', stroke: 'outline', width: 0.9, opacity: 0.85 },
    { d: rect(-43, -71, -39, -67) + rect(-34, -71, -30, -67) + rect(-19, -75, -9, -71) + rect(27, -72, 33, -69), fill: 'fxWhite', opacity: 0.7 },
  ],
  /** The shop counter, its foot at the origin, its top 12 above. A till at its left end. Narrow enough to sit inside the picture. */
  p02Counter: [
    { d: rect(-42, -9, 40, 0), fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-20 -8V0M0 -8V0M20 -8V0', stroke: 'outline', width: 0.9, opacity: 0.4 },
    { d: rect(-44, -12, 42, -8), fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-43 -12L-41.5 -24H-30.5L-29 -12Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: rect(-40, -22.5, -32, -18.5), fill: 'fxGreen', stroke: 'outline', width: 0.9 },
    { d: circle(-39, -15, 0.8) + circle(-36, -15, 0.8) + circle(-33, -15, 0.8), fill: 'outline' },
    { d: rect(-42, -10.6, 40, -9.6), fill: 'fxWhite', opacity: 0.35 },
  ],
  /** A goon in a hat and dark glasses, facing left. Drawn round its centre (radius 19). */
  p02Goon: GOON(false),
  /** The same goon, knocked out cold: glasses askew, mouth open, hat tipped. */
  p02GoonOut: GOON(true),
  /** A pistol held facing left; its muzzle is at (-14, -2). */
  p02Pistol: [
    { d: 'M-14 -5.4H8V1H-14Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-12 -5.4H6V-3.6H-12Z', fill: 'fxWhite', opacity: 0.4 },
    { d: 'M1 1L8 1L10.4 12L4 12Z', fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: 'M-2 1Q-2 6 2 6', stroke: 'outline', width: 1.2 },
    { d: circle(7, 5, 4.4), fill: 'fxGrey', stroke: 'outline', width: 1.3 },
  ],
  /** A tin can with a red label. */
  p02Can: [
    { d: 'M-5.4 -7.4H5.4V7.4H-5.4Z', fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: rect(-5.4, -2.4, 5.4, 2.4), fill: 'paper' },
    { d: ellipse(0, -7.4, 5.4, 1.6), fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M-3.4 -4.6V5', stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
  ],
  /** A dizzy star. */
  p02Star: [{ d: 'M0 -5L1.4 -1.4L5 0L1.4 1.4L0 5L-1.4 1.4L-5 0L-1.4 -1.4Z', fill: 'fxGold', stroke: 'outline', width: 1 }],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_02: Record<keyof typeof sprites, readonly Shape[]> = sprites;
