/**
 * Sprite pack for the superpowers in ../../superpowers/machines-and-mechs.ts: machines. A low red motorbike and the
 * light it leaves behind, an iron fist on a rocket flame, a folding jet and
 * its tiny missiles, a blade of pink light, a red horn and mask, and a desk
 * in a dark room. Every name here starts with `p18`, so no two packs can pick
 * the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, O, r2, spritePack, star } from '../../shape-kit';

/** An ellipse wound the other way round, so it cuts a hole in the shape it is part of. */
const hole = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${r2(cx - rx)} ${cy}a${rx} ${ry} 0 1 0 ${r2(rx * 2)} 0a${rx} ${ry} 0 1 0 ${r2(-rx * 2)} 0Z`;

// ── the motorbike: side-on, front to the left, its origin on the ground under its middle ──
const BIKE_SHELL =
  'M-48 -19C-49 -32 -38 -41 -22 -40L-8 -34.6C-4 -33 0 -32.4 4 -32.4L24 -32.4C32 -32.4 39 -35.4 46.4 -32.4L49 -24.6' +
  'C45 -21 41 -21 39.6 -21C38 -27.4 22 -27.4 20.6 -21L12 -21C9 -24.6 -12 -24.6 -15 -19C-17 -28 -43 -28 -45 -19Z';
/** The underside of the shell, in its shadow. */
const BIKE_BELLY =
  'M-48 -19C-48.4 -22 -48 -24 -47 -25.6Q-30 -30 -14 -25L12 -25.4Q30 -28 48.4 -26L49 -24.6C45 -21 41 -21 39.6 -21' +
  'C38 -27.4 22 -27.4 20.6 -21L12 -21C9 -24.6 -12 -24.6 -15 -19C-17 -28 -43 -28 -45 -19Z';

/** A tail of smoke 100 long, thin at the origin and spreading as it goes, its top edge billowing. */
function billow(k: number): string {
  const half = (x: number): number => k * (1.8 + 0.085 * x);
  let d = `M0 ${r2(-half(0))}`;
  for (let x = 0; x < 100; x += 12.5) {
    const mid = x + 6.25;
    d += `Q${r2(mid)} ${r2(-half(mid) - 2.2 * k - 0.04 * mid)} ${r2(x + 12.5)} ${r2(-half(x + 12.5))}`;
  }
  d += `C${r2(100 + 6 * k)} ${r2(-half(100))} ${r2(100 + 6 * k)} ${r2(half(100) * 0.7)} 100 ${r2(half(100) * 0.7)}`;
  for (let x = 100; x > 0; x -= 25) d += `Q${r2(x - 12.5)} ${r2(half(x - 12.5) * 0.7 + 1.2 * k)} ${r2(x - 25)} ${r2(half(x - 25) * 0.7)}`;
  return d + 'Z';
}

// ── the rocket flame: from the nozzle at the origin, streaming out to the left ──
const FLAME = 'M0 -5.4C-9 -8 -22 -5 -42 0C-22 5 -9 8 0 5.4Z';
const FLAME_MID = 'M0 -3.6C-7 -5 -16 -3 -28 0C-16 3 -7 5 0 3.6Z';
const FLAME_CORE = 'M0 -1.8C-5 -2.4 -9 -1.4 -15 0C-9 1.4 -5 2.4 0 1.8Z';

// ── the great boulder, its base on the ground at the origin ──
const ROCK_BIG = 'M-26 0C-30 -12 -26 -30 -12 -38C2 -44 20 -38 26 -24C30 -14 30 -6 27 0Z';
const ROCK_SHADE = 'M14 -38C24 -32 30 -18 28 -6L27 0H14C20 -10 22 -26 14 -38Z';

// ── the wooden post, cut on a slant from upper left to lower right ──
/** The top piece is drawn round its own middle, 32 above the cut post's base, so it can tumble. */
const LOG_TOP = 'M-9 -10V2L9 16V-10Z';
const LOG_BASE = 'M-9 -30L9 -16V0H-9Z';

// ── the missile salvo: each missile's path, shared with the move so its smoke can be drawn in full ──
/** The three target drones, in the world (from where the body stands at rest). */
export const P18_DRONES = [
  [138, -124],
  [156, -84],
  [112, -100],
] as const;
/** How many missiles, and how many steps each one's smoke trail is drawn in. */
export const P18_MISSILES = 12;
export const P18_TRAIL_STEPS = 8;

/** One missile's path: a curve from its pod to a drone, with a corkscrew wound round it. */
export interface P18Missile {
  x0: number;
  y0: number;
  c1x: number;
  c1y: number;
  c2x: number;
  c2y: number;
  x3: number;
  y3: number;
  amp: number;
  turns: number;
  phase: number;
  /** Which drone it ends at. */
  drone: number;
}
export const P18_SALVO: readonly P18Missile[] = Array.from({ length: P18_MISSILES }, (_, i): P18Missile => {
  // Out of the left and right pods in turn, fanning wide and high before they turn on the drones.
  const side = i % 2 === 0 ? -1 : 1;
  const j = i >> 1;
  const drone = i % 3;
  const target = P18_DRONES[drone]!;
  const x0 = 20 * side;
  const y0 = -26;
  return {
    x0,
    y0,
    c1x: x0 + side * (28 + 11 * j),
    c1y: -110 - 16 * (j % 3),
    c2x: 40 + 26 * j - side * 30,
    c2y: -190 + 34 * (j % 2) + 8 * j,
    x3: target[0] - 10 + 4 * (i % 5),
    y3: target[1] - 6 + 3 * (i % 4),
    amp: 7 + 2.4 * (j % 3),
    turns: 2.2 + 0.45 * (j % 3),
    // Each pair winds opposite ways round each other.
    phase: (side > 0 ? 0 : Math.PI) + 0.8 * j,
    drone,
  };
});

/** A point along a missile's corkscrew at `s` (0..1), in the world. */
export function p18MissileAt(m: P18Missile, s: number, out = { x: 0, y: 0 }): { x: number; y: number } {
  const u = 1 - s;
  const bx = u * u * u * m.x0 + 3 * u * u * s * m.c1x + 3 * u * s * s * m.c2x + s * s * s * m.x3;
  const by = u * u * u * m.y0 + 3 * u * u * s * m.c1y + 3 * u * s * s * m.c2y + s * s * s * m.y3;
  const tx = 3 * u * u * (m.c1x - m.x0) + 6 * u * s * (m.c2x - m.c1x) + 3 * s * s * (m.x3 - m.c2x);
  const ty = 3 * u * u * (m.c1y - m.y0) + 6 * u * s * (m.c2y - m.c1y) + 3 * s * s * (m.y3 - m.c2y);
  const len = Math.hypot(tx, ty) || 1;
  const swell = Math.sin(Math.PI * s) ** 0.6;
  const turn = m.phase + Math.PI * 2 * m.turns * s;
  const wind = m.amp * swell * Math.sin(turn);
  // Seen a little from the side, the corkscrew also slides back and forth along the curve.
  const depth = 0.4 * m.amp * swell * Math.cos(turn);
  out.x = bx + (-ty / len) * wind + (tx / len) * depth;
  out.y = by + (tx / len) * wind + (ty / len) * depth;
  return out;
}

/** Each missile's smoke trail drawn up to step n of P18_TRAIL_STEPS: `p18Trail${missile * steps + n - 1}`. */
const TRAILS = {} as Record<`p18Trail${number}`, readonly Shape[]>;
{
  const pt = { x: 0, y: 0 };
  const per = 6;
  for (let i = 0; i < P18_MISSILES; i++) {
    const m = P18_SALVO[i]!;
    for (let n = 1; n <= P18_TRAIL_STEPS; n++) {
      let d = '';
      let old = '';
      const count = n * per;
      for (let c = 0; c <= count; c++) {
        p18MissileAt(m, c / (P18_TRAIL_STEPS * per), pt);
        const seg = `${c === 0 ? 'M' : 'L'}${r2(pt.x)} ${r2(pt.y)}`;
        d += seg;
        // The oldest smoke, near the pods, has spread widest.
        if (c <= count / 2) old += seg;
      }
      TRAILS[`p18Trail${i * P18_TRAIL_STEPS + n - 1}`] = [
        { d: old, stroke: 'fxGrey', width: 8, opacity: 0.22 },
        { d, stroke: 'fxGrey', width: 5.2, opacity: 0.55 },
        // A thin dark edge, so the white line still shows on a pale page.
        { d, stroke: 'outline', width: 4, opacity: 0.4 },
        { d, stroke: 'fxWhite', width: 2.6 },
      ];
    }
  }
}

const sprites = {
  // ── the slide ────────────────────────────────────────────────────────────
  /** A low red motorbike, side-on, front to the left; its origin is on the ground under its middle. The rider sits in the dip at x = 4. */
  p18Bike: [
    { d: ellipse(0, -0.6, 50, 3.4), fill: 'softBlack', opacity: 0.8 },
    { d: circle(-30, -11.5, 11.5) + circle(30, -11.5, 11.5), fill: 'fxBlack', stroke: 'fxGrey', width: 1.8 },
    { d: circle(-30, -11.5, 7) + circle(30, -11.5, 7), fill: 'metal', stroke: 'outline', width: 1 },
    { d: circle(-30, -11.5, 2.4) + circle(30, -11.5, 2.4), fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: 'M30 -11.5L8 -17M-30 -11.5L-22 -31', stroke: 'metalShade', width: 3.6 },
    { d: 'M-10 -25H12L10 -10H-8Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M-8 -21H10M-7 -17H9M-6 -13H8', stroke: 'outline', width: 1, opacity: 0.6 },
    { d: 'M8 -12.4H38', stroke: 'metal', width: 2.8 },
    { d: BIKE_SHELL, fill: 'fxRed', stroke: 'outline', width: O },
    { d: BIKE_BELLY, fill: 'outline', opacity: 0.28 },
    { d: 'M-27 -40L-19 -48.6L-12.6 -47.6L-13.6 -36Z', fill: 'glass', stroke: 'outline', width: 1.2 },
    { d: 'M2 -32.4Q13 -37 26 -32.4Z', fill: 'fxBlack', stroke: 'outline', width: 1.1 },
    { d: 'M-17 -37L-14.6 -41.6L-7 -41.6', stroke: 'outline', width: 2.4 },
    { d: 'M-41 -31Q-33 -38 -21 -37.4M6 -30.4H22M31 -31.6Q38 -33.6 44 -31.4', stroke: 'fxWhite', width: 1.4, opacity: 0.75 },
    { d: 'M-34 -27.6H16', stroke: 'fxWhite', width: 2.4, opacity: 0.9 },
    { d: circle(-45.6, -26.6, 2.6) + 'M45.4 -31.6H48.6V-26.2H45.4Z', fill: 'fxWhite', stroke: 'fxRed', width: 1.2 },
  ],
  /** The tail lamp's light, a red glow round the lamp. */
  p18Lamp: [
    { d: circle(0, 0, 9), fill: 'softRed' },
    { d: circle(0, 0, 4.4), fill: 'glowRed' },
  ],
  /** The headlamp's beam, a soft cone of light thrown forward (to the left) from the lamp at the origin. */
  p18Headlight: [
    { d: 'M0 -2L-70 -16Q-76 0 -70 16L0 2Z', fill: 'softGold', opacity: 0.75 },
    { d: circle(0, 0, 5), fill: 'glowGold' },
  ],
  /** One of three long tails of tyre smoke, 100 long from the origin to the right, widening as it goes. */
  p18SmokeBand: [
    { d: billow(1.9), fill: 'softGrey', opacity: 0.8 },
    { d: billow(1.25), fill: 'fxGrey', opacity: 0.4 },
    { d: billow(1), fill: 'fxWhite', opacity: 0.88 },
    { d: 'M18 0.6Q44 0 70 -1.6M34 3.4Q60 3.6 86 3', stroke: 'fxGrey', width: 1, opacity: 0.5 },
  ],
  /** The red streak a tail lamp leaves at speed: from the lamp at the origin, 100 long to the right. Stretch it with `sx`. */
  p18Tail: [
    { d: 'M0 -5L100 -1V1L0 5Z', fill: 'softRed' },
    { d: 'M0 -2.6L100 -0.8V0.8L0 2.6Z', fill: 'beamRed' },
    { d: 'M0 -0.7L60 -0.2V0.2L0 0.7Z', fill: 'fxWhite', opacity: 0.85 },
  ],
  /** A black rubber mark on the road, 100 long from the origin to the right. */
  p18Skid: [
    { d: 'M0 -1.3H100V1.3H0Z', fill: 'fxBlack', opacity: 0.55 },
    { d: 'M0 -0.4H100', stroke: 'fxGrey', width: 0.6, opacity: 0.5 },
  ],
  /** A lane mark on the road. */
  p18Dash: [{ d: 'M-9 -0.9H9V0.9H-9Z', fill: 'fxGrey', opacity: 0.75 }],

  // ── the rocket fist ──────────────────────────────────────────────────────
  /** An iron fist on its forearm, knuckles to the right; the rocket nozzle at the back of the forearm is at the origin. */
  p18Fist: [
    { d: 'M0 -5.4L4 -7.6V7.6L0 5.4Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M4 -8H19V8H4Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M4 2.6H19V8H4Z', fill: 'outline', opacity: 0.28 },
    { d: 'M7 -8V8M15.4 -8V8', stroke: 'outline', width: 1, opacity: 0.6 },
    { d: 'M6 -5.6H18', stroke: 'metal', width: 1.4, opacity: 0.8 },
    { d: 'M18 -11H31Q38.4 -11 38.4 -4.4V5.4Q38.4 12 31 12H18Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M18 4H38.4V5.4Q38.4 12 31 12H18Z', fill: 'outline', opacity: 0.25 },
    { d: 'M28.4 -5.4H38.4M28.4 0.4H38.4M28.4 6.2H38.4', stroke: 'outline', width: 1.2 },
    { d: 'M19 -11Q26 -16 32.4 -10.4Q29.6 -7 24 -7.6Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M21 -6.6V8M31 -9.4H35.6', stroke: 'fxWhite', width: 1.3, opacity: 0.75 },
    { d: 'M20 -11H31Q36.6 -11 37.8 -6.4', stroke: 'fxWhite', width: 1, opacity: 0.55 },
  ],
  /** The metal socket the fist sits on, sticking out of its side; its open end, at the origin, faces right. */
  p18Cuff: [
    { d: 'M-12 -8.6H0V8.6H-12Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M-12 3H0V8.6H-12Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-8 -8.6V8.6', stroke: 'fxRed', width: 2.4 },
    { d: ellipse(0, 0, 2.8, 8.6), fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: ellipse(0.4, 0, 1.4, 5.6), fill: 'glowOrange', opacity: 0.8 },
    { d: 'M-11 -5.6H-1.6', stroke: 'fxWhite', width: 1.1, opacity: 0.6 },
  ],
  /** A rocket flame streaming back (to the left) from a nozzle at the origin. */
  p18Flame: [
    { d: ellipse(-26, 0, 32, 12), fill: 'softOrange', opacity: 0.8 },
    { d: FLAME, fill: 'fxOrange', stroke: 'fxRed', width: 1 },
    { d: FLAME_MID, fill: 'fxGold' },
    { d: FLAME_CORE, fill: 'fxWhite' },
    { d: circle(-2, 0, 7), fill: 'glowGold' },
  ],
  /** The same flame a frame later, ragged: swap between the two so it flickers. */
  p18FlameB: [
    { d: ellipse(-22, 0, 28, 13), fill: 'softRed', opacity: 0.7 },
    { d: 'M0 -6C-8 -9 -18 -4 -26 -6L-22 -2L-38 1L-22 3L-28 7C-18 4 -8 9 0 6Z', fill: 'fxOrange', stroke: 'fxRed', width: 1 },
    { d: 'M0 -4C-7 -5.4 -14 -2 -24 0C-14 2.4 -7 5.4 0 4Z', fill: 'fxGold' },
    { d: 'M0 -2C-5 -2.6 -10 -1 -17 0C-10 1 -5 2.6 0 2Z', fill: 'fxWhite' },
    { d: circle(-2, 0, 7.6), fill: 'glowGold' },
  ],
  /** A burst of fire with a white heart, at the origin. */
  p18Blast: [
    { d: circle(0, 0, 42), fill: 'softOrange' },
    { d: star(12, 30, 15, -90), fill: 'fxOrange', stroke: 'fxRed', width: 1.3 },
    { d: circle(0, 0, 26), fill: 'glowOrange' },
    { d: star(8, 17, 8, -70), fill: 'fxGold' },
    { d: circle(0, 0, 11), fill: 'glowWhite' },
  ],
  /** The ring of air the blast throws out: orange and dusty, not a hard white line. */
  p18BlastRing: [
    { d: circle(0, 0, 28), stroke: 'fxOrange', width: 7, opacity: 0.22 },
    { d: circle(0, 0, 28), stroke: 'fxGold', width: 2.2, opacity: 0.7 },
    { d: circle(0, 0, 25), stroke: 'fxBrown', width: 1, opacity: 0.45 },
  ],
  /** A small jet of steering air off the knuckles. */
  p18Jetlet: [
    { d: circle(0, 0, 5), fill: 'softCyan' },
    { d: circle(0, 0, 2.4), fill: 'glowWhite' },
  ],
  /** A great boulder, its base on the ground at the origin. */
  p18Rock: [
    { d: ellipse(0, -1, 30, 3.6), fill: 'softBlack', opacity: 0.8 },
    { d: ROCK_BIG, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.26 },
    { d: 'M-18 -30Q-8 -40 6 -38', stroke: 'fxWhite', width: 1.6, opacity: 0.55 },
    { d: 'M-12 -22L-6 -18L-8 -12M8 -30L11 -24M-16 -8L-10 -6M10 -10L15 -6L13 -2', stroke: 'outline', width: 1.2, opacity: 0.55 },
    { d: 'M-24 -2Q-28 -12 -24 -20', stroke: 'fxWhite', width: 1.1, opacity: 0.35 },
  ],
  /** A broken lump of the boulder, round its middle. */
  p18Chunk: [
    { d: 'M-7 -1L-4 -7L4 -8L8 -2L5 6L-5 6Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M4 -8L8 -2L5 6L1 6L3 -2Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-4 -5L2 -6', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** A flatter slab of the boulder. */
  p18Slab: [
    { d: 'M-11 2L-8 -4L6 -6L11 0L8 4L-9 5Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M-9 5L8 4L11 0L-10 2Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-7 -3L4 -4.6', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],

  // ── the folding jet ──────────────────────────────────────────────────────
  /** The jet: a long fighter in its own body colour with its eyes on the nose, wings swept back. Nose to the right. */
  p18Jet: [
    { d: 'M-4 -5L-22 -20L-31 -20L-24 -5Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M-24 -6L-35 -23L-41 -23L-37 -6Z', fill: 'metalShade', stroke: 'outline', width: 1.4 },
    { d: 'M-36 -21L-40.4 -21', stroke: 'fxRed', width: 2.2 },
    { d: 'M-38 -5H-44V5H-38Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M44 0L18 -7.6L-30 -8.4L-38 -5.4V5.4L-30 8.4L18 7.6Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M44 0L18 7.6L-30 8.4L-38 5.4V1.6L-30 3.4L18 2.6Z', fill: 'outline', opacity: 0.2 },
    { d: 'M6 2.6H-18V8.2H6Z', fill: 'metalShade', stroke: 'outline', width: 1.1 },
    { d: 'M28 -3.4Q16 -12.6 0 -7.8L6 -3.6Z', fill: 'glass', stroke: 'outline', width: 1.2 },
    { d: 'M22 -5.6Q16 -8.8 9 -8.4', stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
    { d: 'M-2 4L-23 27L-35 27L-27 5Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-27 5L-35 27L-31 27L-23 5Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-12 16L-17 11M-21 24L-27 16', stroke: 'fxRed', width: 2.4 },
    { d: 'M15 -1.6V2.6M20.4 -1.2V2.2', stroke: 'eye', width: 2.4 },
    { d: 'M36 -1.6L-28 -6', stroke: 'paper', width: 1.1, opacity: 0.55 },
  ],
  /** A thin white trail of vapour off a wingtip, 100 long to the left of the origin. */
  p18Contrail: [{ d: 'M0 -1.6L-100 -0.4V0.4L0 1.6Z', fill: 'beamWhite' }],
  /** Two short robot legs with big thruster feet, hanging from the hips at the origin. */
  p18Legs: [
    { d: 'M-10 0L-11 13L-7 13L-5 0ZM5 0L7 13L11 13L10 0Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M-15 12H-3L-2 20H-16ZM3 12H15L16 20H2Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-15 16H-3L-2 20H-16ZM3 16H15L16 20H2Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-15 20.4H-3M3 20.4H15', stroke: 'fxBlack', width: 1.6 },
    { d: 'M-13 14.4H-6M5 14.4H12', stroke: 'fxRed', width: 1.6 },
    { d: 'M-13 12.6V19M5 12.6V19', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],
  /** Thrust out of the soles of its feet: two short blue-white jets pointing down from the origin, 16 apart. */
  p18FootJets: [
    { d: ellipse(-9, 9, 6, 11) + ellipse(9, 9, 6, 11), fill: 'softCyan' },
    { d: ellipse(-9, 6, 3.4, 7) + ellipse(9, 6, 3.4, 7), fill: 'glowWhite' },
  ],
  /** The wings, folded up on its back once it stands. Draw it behind the body. */
  p18Wings: [
    { d: 'M-12 -6L-40 -36L-33 -39L-4 -16ZM12 -6L40 -36L33 -39L4 -16Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-12 -6L-40 -36L-37 -37.4L-8 -10ZM12 -6L40 -36L37 -37.4L8 -10Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-27 -26L-31 -31M27 -26L31 -31', stroke: 'fxRed', width: 2.4 },
    { d: 'M-8 -20L-14 -46L-9 -46L-2 -24ZM8 -20L14 -46L9 -46L2 -24Z', fill: 'metalShade', stroke: 'outline', width: 1.4 },
    { d: 'M-13.6 -44H-9.6M13.6 -44H9.6', stroke: 'fxRed', width: 2 },
  ],
  /** A missile pod on its shoulder, hatch open, a row of red tips showing. */
  p18Pod: [
    { d: 'M-9 -6H9V6H-9Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M-9 -6L-6 -11H12L9 -6Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-9 2H9V6H-9Z', fill: 'outline', opacity: 0.25 },
    { d: circle(-4.6, 0, 2.2) + circle(0.4, 0, 2.2) + circle(5.4, 0, 2.2), fill: 'fxBlack' },
    { d: circle(-4.6, 0, 1.1) + circle(0.4, 0, 1.1) + circle(5.4, 0, 1.1), fill: 'fxRed' },
    { d: 'M-7 -9.4H9', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],
  /** One tiny missile, nose to the right, its motor burning white-hot at the tail. */
  p18Missile: [
    { d: circle(-5, 0, 6), fill: 'softGold' },
    { d: circle(-5, 0, 3.2), fill: 'glowWhite' },
    { d: 'M-4 -1.4H2.4L5 0L2.4 1.4H-4Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 },
  ],
  /** A length of missile smoke, 10 long from the origin to the right: the bit just behind each missile. */
  p18Smoke: [
    { d: 'M-0.6 -2.3H10.6V2.3H-0.6Z', fill: 'fxGrey', opacity: 0.45 },
    { d: 'M-0.6 -2H10.6V2H-0.6Z', fill: 'outline', opacity: 0.4 },
    { d: 'M-0.6 -1.3H10.6V1.3H-0.6Z', fill: 'fxWhite' },
  ],
  /** A round target drone, harmless, a red ring painted on it. */
  p18Drone: [
    { d: circle(0, 0, 13), fill: 'softRed', opacity: 0.5 },
    { d: 'M-9 -4L-15 -9M9 -4L15 -9M0 -10V-15', stroke: 'metalShade', width: 1.8 },
    { d: circle(0, 0, 9.5), fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-9.5 0A9.5 9.5 0 0 0 9.5 0Q0 4 -9.5 0Z', fill: 'outline', opacity: 0.22 },
    { d: circle(0, 0, 5.6), fill: 'fxWhite', stroke: 'fxRed', width: 2 },
    { d: circle(0, 0, 2), fill: 'fxRed' },
    { d: 'M-6 -5.6Q-3 -8.4 1 -8.4', stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
  ],
  /** Half of a target drone, broken off. */
  p18DroneBit: [
    { d: 'M-9.5 0A9.5 9.5 0 0 1 9.5 0L5 -1L2 2L-2 -1L-6 1.6Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M-5.6 -1A5.6 5.6 0 0 1 5.6 -1', stroke: 'fxRed', width: 2 },
  ],
  ...TRAILS,

  // ── the blade of light ───────────────────────────────────────────────────
  /** A searchlight's beam falling from a lamp high up at the origin. */
  p18Searchlight: [
    { d: 'M-5 0L-46 190Q0 204 46 190L5 0Z', fill: 'softWhite', opacity: 0.5 },
    { d: 'M-2 0L-18 190H18L2 0Z', fill: 'softWhite', opacity: 0.45 },
    { d: circle(0, 0, 7), fill: 'glowWhite' },
  ],
  /** The low flatbed it lies on, its bed at the origin. */
  p18Trailer: [
    { d: circle(-32, 8.6, 4.6) + circle(-21, 8.6, 4.6) + circle(30, 8.6, 4.6), fill: 'fxBlack', stroke: 'fxGrey', width: 1.4 },
    { d: circle(-32, 8.6, 1.6) + circle(-21, 8.6, 1.6) + circle(30, 8.6, 1.6), fill: 'metal' },
    { d: 'M-50 0H50V5.6H-50Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-50 3H50V5.6H-50Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-49 1H49', stroke: 'fxWhite', width: 1, opacity: 0.55 },
    { d: 'M-42 3H-36M-12 3H-6M18 3H24', stroke: 'fxGold', width: 1.4 },
  ],
  /** A golden V crest on its brow, a red jewel at its point. Worn. */
  p18Crest: [
    { d: 'M0 -14L-23 -40L-17.6 -41L0 -21L17.6 -41L23 -40Z', fill: 'fxGold', stroke: 'outline', width: 1.3 },
    { d: 'M0 -14L-23 -40L-21 -40.4L0 -17ZM0 -14L23 -40L21 -40.4L0 -17Z', fill: 'fxOrange', opacity: 0.55 },
    { d: 'M-4 -21L-17 -37M4 -21L17 -37', stroke: 'fxWhite', width: 0.9, opacity: 0.7 },
    { d: circle(0, -17, 3.2), fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: circle(-0.9, -17.9, 1), fill: 'fxWhite', opacity: 0.8 },
  ],
  /** Its eyes switching on: a green cross of light with a white heart. */
  p18EyeFlash: [
    { d: circle(0, 0, 10), fill: 'softGreen' },
    { d: ellipse(0, 0, 20, 1.8), fill: 'glowGreen' },
    { d: ellipse(0, 0, 1.8, 13), fill: 'glowGreen' },
    { d: circle(0, 0, 4.4), fill: 'glowWhite' },
  ],
  /** The hilt, grip at the origin, its emitter to the right. */
  p18Hilt: [
    { d: 'M-7 -2.6H5.6V2.6H-7Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M-7 0.6H5.6V2.6H-7Z', fill: 'outline', opacity: 0.25 },
    { d: 'M5 -3.6H9.4V3.6H5Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M-4.8 -2.6V2.6M-2.2 -2.6V2.6', stroke: 'outline', width: 0.9 },
    { d: 'M1 -2.6H3.4V-0.8H1Z', fill: 'fxPink' },
  ],
  /** A blade of pink light from an emitter at the origin, 46 long to the right. */
  p18Beam: [
    { d: 'M-2 -11H44Q52 -11 52 0Q52 11 44 11H-2Z', fill: 'softPink' },
    { d: 'M0 -4.4H42Q47 -4.4 47 0Q47 4.4 42 4.4H0Z', fill: 'beamPink' },
    { d: 'M0 -1.3H42.4Q44.6 -1.3 44.6 0Q44.6 1.3 42.4 1.3H0Z', fill: 'fxWhite' },
    { d: circle(0, 0, 5), fill: 'glowPink' },
  ],
  /** The same blade a frame later, a shade wider: swap between the two so it hums. */
  p18BeamB: [
    { d: 'M-2 -12.6H45Q54 -12.6 54 0Q54 12.6 45 12.6H-2Z', fill: 'softPink', opacity: 0.85 },
    { d: 'M0 -5H42.6Q48 -5 48 0Q48 5 42.6 5H0Z', fill: 'beamPink' },
    { d: 'M0 -1.6H43Q45.4 -1.6 45.4 0Q45.4 1.6 43 1.6H0Z', fill: 'fxWhite' },
    { d: circle(0, 0, 5.6), fill: 'glowPink' },
  ],
  /** The pink light the blade throws on the ground below it. */
  p18Pool: [{ d: ellipse(0, 0, 40, 5), fill: 'softPink', opacity: 0.8 }],
  /** The pink smear the blade leaves through one cut: an arc round the origin, from overhead to low in front. */
  p18Swish: [
    { d: 'M-6 -62A62 62 0 0 1 56 26L40 19A44 44 0 0 0 -4 -44Z', fill: 'softPink' },
    { d: 'M-5 -56A56 56 0 0 1 51 23L44 20A48 48 0 0 0 -4 -48Z', fill: 'fxPink', opacity: 0.75 },
    { d: 'M-5 -53A53 53 0 0 1 48 22', stroke: 'fxWhite', width: 2, opacity: 0.9 },
  ],
  /** A tall wooden post, whole, standing on the ground at the origin. */
  p18Post: [
    { d: ellipse(0, 0, 14, 2.6), fill: 'softBlack', opacity: 0.7 },
    { d: 'M-9 -42H9V0H-9Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M3 -42H9V0H3Z', fill: 'wood', opacity: 0.7 },
    { d: ellipse(0, -42, 9, 2.6), fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, -42, 4.4, 1.2), stroke: 'woodLight', width: 0.9 },
    { d: 'M-5 -38V-29M-1 -39V-24M-5 -24V-4M-1 -20V-8', stroke: 'wood', width: 1.1 },
    { d: 'M-7.4 -38V-4', stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
    { d: ellipse(0, 0.4, 12, 2), fill: 'wood', stroke: 'outline', width: 1.1 },
  ],
  /** The top of a wooden post, cut off on a slant; its origin is at its middle. */
  p18LogTop: [
    { d: LOG_TOP, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M3 -10V11.3L9 16V-10Z', fill: 'wood', opacity: 0.7 },
    { d: ellipse(0, -10, 9, 2.6), fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, -10, 4.4, 1.2), stroke: 'woodLight', width: 0.9 },
    { d: 'M-5 -6V3M-1 -7V8', stroke: 'wood', width: 1.1 },
    { d: 'M-7.4 -6V1', stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
  ],
  /** The rest of the post, standing on the ground at the origin. */
  p18LogBase: [
    { d: ellipse(0, 0, 14, 2.6), fill: 'softBlack', opacity: 0.7 },
    { d: LOG_BASE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M3 -21.4L9 -16V0H3Z', fill: 'wood', opacity: 0.7 },
    { d: 'M-5 -24V-4M-1 -20V-8', stroke: 'wood', width: 1.1 },
    { d: 'M-7.4 -26V-4', stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
    { d: ellipse(0, 0.4, 12, 2), fill: 'wood', stroke: 'outline', width: 1.1 },
  ],
  /** The glowing line the cut leaves across the post. */
  p18Seam: [
    { d: 'M-14 -34L14 -12', stroke: 'softPink', width: 9 },
    { d: 'M-11.6 -32L11.6 -14', stroke: 'fxPink', width: 3.2 },
    { d: 'M-11 -31.5L11 -14.5', stroke: 'fxWhite', width: 1.2 },
  ],

  // ── the red one ──────────────────────────────────────────────────────────
  /** A single blade horn on its brow and a mask round its eyes, eye holes cut out. Worn. */
  p18Helm: [
    { d: 'M-4.6 -19L1.4 -52L4.6 -19Z', fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: 'M1.4 -52L4.6 -19H0.6Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-1 -22L1.4 -46', stroke: 'fxWhite', width: 1, opacity: 0.75 },
    { d: 'M-7 -20H7L5 -16H-5Z', fill: 'metalShade', stroke: 'outline', width: 1.2 },
    {
      d: 'M-27 -12L-17 -16H17L27 -12L23 8L10 10L0 6L-10 10L-23 8Z' + hole(-10.4, -2.4, 6.4, 10.6) + hole(10.4, -2.4, 6.4, 10.6),
      fill: 'metal',
      stroke: 'outline',
      width: 1.4,
    },
    { d: 'M-27 -12L-23 8L-10 10L0 6L10 10L23 8L27 -12L24 3L10 6L0 2L-10 6L-24 3Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-22 -11L-16 -13.4H-6M6 -13.4H16L22 -11', stroke: 'fxWhite', width: 1.1, opacity: 0.75 },
    { d: 'M0 -15V5', stroke: 'outline', width: 1, opacity: 0.5 },
  ],
  /** A red afterimage of itself, at its own size. */
  p18RedGhost: [
    { d: circle(0, 0, 34), fill: 'softRed' },
    { d: circle(0, 0, 26), fill: 'fxRed', opacity: 0.85 },
    { d: 'M-10.4 -9.5V4.5M10.4 -9.5V4.5', stroke: 'fxPink', width: 8.4 },
    { d: 'M1.4 -19L4 -50L6.6 -19Z', fill: 'fxRed' },
  ],
  /** The red rush it leaves behind: from the origin, 100 long to the right. Turn it to point back along its path. */
  p18RedStreak: [
    { d: 'M0 -24L100 -6V6L0 24Z', fill: 'softRed' },
    { d: 'M0 -5L100 -1V1L0 5Z', fill: 'beamRed' },
  ],
  /** Its eye glinting pink through the mask. */
  p18EyeGlint: [
    { d: circle(0, 0, 9), fill: 'softPink' },
    { d: ellipse(0, 0, 14, 1.4), fill: 'glowPink' },
    { d: circle(0, 0, 3.4), fill: 'glowWhite' },
  ],

  // ── the desk in the dark ─────────────────────────────────────────────────
  /** A hard orange light standing behind it. */
  p18Backlight: [
    { d: circle(0, 0, 62), fill: 'softOrange' },
    { d: circle(0, 0, 36), fill: 'glowOrange', opacity: 0.55 },
  ],
  /**
   * A long dark desk seen from the front and a little above, standing on the ground at the origin: a thick
   * overhanging top lit orange along its back edge by the light behind, two pedestals of drawers with brass
   * pulls, and a shadowed gap between them.
   */
  p18Desk: [
    { d: ellipse(0, 0, 84, 3), fill: 'softBlack', opacity: 0.55 },
    // The gap between the pedestals, deep in shadow, and the panel across its back.
    { d: 'M-34 -12.5H34V0H-34Z', fill: 'outline', opacity: 0.55 },
    { d: 'M-34 -12.5H34V-6H-34Z', fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: 'M-34 -7.4H34V-6H-34Z', fill: 'outline', opacity: 0.35 },
    // The two pedestals, their outer faces turning into shadow.
    { d: 'M-76 -12.5H-34V0H-76ZM34 -12.5H76V0H34Z', fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M-76 -12.5H-70V0H-76ZM70 -12.5H76V0H70ZM-40 -12.5H-34V0H-40ZM34 -12.5H40V0H34Z', fill: 'outline', opacity: 0.3 },
    // Drawer fronts and their brass pulls.
    { d: 'M-68 -10.6H-42V-6.8H-68ZM-68 -5.4H-42V-1.6H-68ZM42 -10.6H68V-6.8H42ZM42 -5.4H68V-1.6H42Z', fill: 'wood', stroke: 'outline', width: 0.9 },
    { d: 'M-58 -8.7H-52M-58 -3.5H-52M52 -8.7H58M52 -3.5H58', stroke: 'fxGold', width: 1.4 },
    // The thick top, overhanging: its front edge, then the surface seen from a little above.
    { d: 'M-82 -16.6H82V-12.5H-82Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-82 -14H82V-12.5H-82Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-74 -21H74L82 -16.6H-82Z', fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M-74 -21H74L76 -19.9H-76Z', fill: 'fxOrange', opacity: 0.75 },
    // A gleam along the polished front edge, and grain in the surface.
    { d: 'M-80 -15.8H80', stroke: 'fxWhite', width: 0.9, opacity: 0.45 },
    { d: 'M-60 -18.6H-20M8 -19.2H50M-34 -17.6H-4', stroke: 'wood', width: 0.9, opacity: 0.8 },
  ],
  /** White-gloved hands, fingers laced in front of its mouth, dark sleeves down to the elbows on the desk top. */
  p18Clasp: [
    { d: 'M-31 14.5L-16 4L-7 10L-19 14.5ZM31 14.5L16 4L7 10L19 14.5Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.3 },
    { d: 'M-28 13.6L-15 6M28 13.6L15 6', stroke: 'fxGrey', width: 1, opacity: 0.6 },
    { d: 'M-17 2.6L-8.6 11M17 2.6L8.6 11', stroke: 'fxWhite', width: 4.2 },
    { d: 'M-17 2.6L-8.6 11M17 2.6L8.6 11', stroke: 'fxGrey', width: 1, opacity: 0.7 },
    {
      d: 'M-15 -2Q-17 6 -11 10.6Q-5 12.6 0 10Q5 12.6 11 10.6Q17 6 15 -2Q13 -6 9 -6Q4.6 -8.4 0 -6Q-4.6 -8.4 -9 -6Q-13 -6 -15 -2Z',
      fill: 'fxWhite',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-15 3Q-15.6 8 -11 10.6Q-5 12.6 0 10Q5 12.6 11 10.6Q15.6 8 15 3Q8 7 0 5.6Q-8 7 -15 3Z', fill: 'fxGrey', opacity: 0.5 },
    {
      d: 'M-12.6 -4.6Q-11.4 -8.4 -8.8 -6.4Q-7.4 -9.6 -4.4 -7.4Q-2.4 -10 0 -7.6Q2.4 -10 4.4 -7.4Q7.4 -9.6 8.8 -6.4Q11.4 -8.4 12.6 -4.6Q6 -2.6 0 -3.4Q-6 -2.6 -12.6 -4.6Z',
      fill: 'fxWhite',
      stroke: 'outline',
      width: 1.2,
    },
    { d: 'M-8.8 -6.4V-1M-4.4 -7.4V-1.6M0 -7.6V-1.6M4.4 -7.4V-1.6M8.8 -6.4V-1', stroke: 'outline', width: 1.1 },
    { d: 'M-6.6 -5V-2M-2.2 -5.6V-2.4M2.2 -5.6V-2.4M6.6 -5V-2', stroke: 'fxGrey', width: 1.4, opacity: 0.8 },
    { d: 'M-13.4 -1Q-14 3 -11.4 6', stroke: 'fxWhite', width: 1.2, opacity: 0.9 },
    { d: 'M0 3.4V9', stroke: 'outline', width: 1, opacity: 0.6 },
  ],
  /** Glasses with tinted lenses that hide its eyes. Worn. */
  p18Glasses: [
    { d: 'M-21 -12H-2V8H-21ZM2 -12H21V8H2Z', fill: 'fxOrange', opacity: 0.94 },
    { d: 'M-21 -1H-2V8H-21ZM2 -1H21V8H2Z', fill: 'fxRed', opacity: 0.3 },
    { d: 'M-21 -12H-2V8H-21ZM2 -12H21V8H2ZM-2 -4Q0 -6 2 -4M-21 -9L-26 -10M21 -9L26 -10', stroke: 'outline', width: 1.5 },
    { d: 'M-18 4L-8 -10M-11 6L-4 -4M5 4L15 -10M12 6L19 -4', stroke: 'fxWhite', width: 1.6, opacity: 0.5 },
  ],
  /** A sheet of white glare across both lenses. */
  p18Glare: [
    { d: 'M-21 -12H-2V8H-21ZM2 -12H21V8H2Z', fill: 'fxWhite', opacity: 0.92 },
    { d: ellipse(-11.5, -2, 14, 12) + ellipse(11.5, -2, 14, 12), fill: 'glowWhite' },
    { d: 'M-21 -12H-2V8H-21ZM2 -12H21V8H2Z', stroke: 'fxGold', width: 1.2 },
  ],
  /** A bar of light that slides across the lenses. */
  p18GlintBar: [
    { d: 'M-2 -12H3L-1 8H-6Z', fill: 'fxWhite', opacity: 0.9 },
    { d: circle(-1.5, -2, 5), fill: 'glowWhite' },
  ],
  /** The corner of a small smile, peeking out beside its hands. */
  p18Smirk: [{ d: 'M0 0Q3.2 2.2 6.4 -1.6', stroke: 'outline', width: 1.8 }],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
