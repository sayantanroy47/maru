/**
 * Sprite pack for superpower pack 31: a little sister whose blood burns as
 * pink fire (a vine-marked face, a ribbon, a bamboo muzzle, a thread monster,
 * flame that opens like a flower, a wooden box with a lid), a quiet girl's
 * gold coin (its two faces, its edge, a little friend, a question, a wish,
 * blossoms) and a demon fighter's compass (a snowflake of light laid flat on
 * the ground, its needle, fists of pale-blue light, a dummy that breaks).
 *
 * Every name here starts with `p31`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (16) shapes each; several sub-paths share one `d` where a
 * drawing needs more detail. Long things that are stretched into place (a
 * thread, a leg, a needle) are drawn one unit shape (50) long along +x.
 */
import { O, circle, ellipse, r2 } from '../shape-kit';
import type { Shape } from '../shapes';

const TAU = Math.PI * 2;

/** A closed polygon through points. */
function poly(points: readonly (readonly [number, number])[]): string {
  let d = '';
  for (let i = 0; i < points.length; i++) {
    const p = points[i] as readonly [number, number];
    d += `${i === 0 ? 'M' : 'L'}${r2(p[0])} ${r2(p[1])}`;
  }
  return d + 'Z';
}

/**
 * A tongue of flame standing on (cx, cy), `h` tall and `w` wide, its tip
 * leaning `lean` sideways: two curling sides meeting at a licking point.
 */
function tongue(w: number, h: number, lean = 0, cx = 0, cy = 0): string {
  const hw = w / 2;
  return (
    `M${r2(cx - hw)} ${r2(cy)}` +
    `C${r2(cx - hw * 1.3)} ${r2(cy - h * 0.45)} ${r2(cx - hw * 0.2 + lean * 0.4)} ${r2(cy - h * 0.6)} ${r2(cx + lean)} ${r2(cy - h)}` +
    `C${r2(cx + hw * 0.5 + lean * 0.5)} ${r2(cy - h * 0.62)} ${r2(cx + hw * 1.35)} ${r2(cy - h * 0.4)} ${r2(cx + hw)} ${r2(cy)}` +
    `Q${r2(cx)} ${r2(cy + w * 0.28)} ${r2(cx - hw)} ${r2(cy)}Z`
  );
}

/** A petal of flame pointing out from the origin at `deg`: `len` long, `w` wide. */
function firePetal(deg: number, len: number, w: number, curl = 0.25): string {
  const a = (deg * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const px = -uy;
  const py = ux;
  const at = (s: number, t: number): string => `${r2(ux * s + px * t)} ${r2(uy * s + py * t)}`;
  return (
    `M${at(len * 0.12, 0)}` +
    `C${at(len * 0.35, -w)} ${at(len * 0.75, -w * 0.9)} ${at(len, w * curl)}` +
    `C${at(len * 0.72, w * 0.55)} ${at(len * 0.38, w * 0.8)} ${at(len * 0.12, 0)}Z`
  );
}

/** A five-petalled blossom of radius `r`, each petal notched at its tip. */
function blossom(r: number, turn = -90, cx = 0, cy = 0): string {
  let d = '';
  for (let i = 0; i < 5; i++) {
    const a = ((turn + i * 72) * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const px = -uy;
    const py = ux;
    const at = (s: number, t: number): string => `${r2(cx + ux * s + px * t)} ${r2(cy + uy * s + py * t)}`;
    d +=
      `M${at(r * 0.12, 0)}` +
      `C${at(r * 0.45, -r * 0.55)} ${at(r * 0.98, -r * 0.42)} ${at(r, -r * 0.12)}` +
      `L${at(r * 0.84, 0)}L${at(r, r * 0.12)}` +
      `C${at(r * 0.98, r * 0.42)} ${at(r * 0.45, r * 0.55)} ${at(r * 0.12, 0)}Z`;
  }
  return d;
}

// ── the pink fire ───────────────────────────────────────────────────────────

/** Thorny vine marks climbing the left side of the face, in three stages of growth. */
const VINE_A = 'M-19 21Q-23 17 -24 12Q-25 7 -23 3M-24 12Q-20 12 -19 9Q-18.4 7 -20 6.6M-22.6 17.6L-25.4 18.8M-24.8 8L-27 6.4';
const VINE_B =
  VINE_A + 'M-23 3Q-22 -2 -24 -6Q-25.6 -10 -23.4 -13M-23.4 -2Q-19.4 -2.6 -18.8 -5.6Q-18.6 -8 -20.8 -7.6M-24.6 -8.6L-27.2 -9.2M-22.6 -0.6L-25.4 1';
const VINE_C =
  VINE_B +
  'M-23.4 -13Q-21 -17.6 -16.4 -19.4Q-12 -21 -9 -19M-16.4 -19.4Q-17 -15.4 -14 -15Q-12 -14.8 -12.2 -16.8M-9 -19Q-6.4 -17.4 -7.6 -15.4M-20.6 -16.4L-22.6 -19M-12.8 -20.6L-13.4 -23.4';
const vine = (d: string): Shape[] => [
  { d, stroke: 'fxRed', width: 2.6, opacity: 0.55 },
  { d, stroke: 'fxPink', width: 1.4 },
  { d, stroke: 'fxWhite', width: 0.4, opacity: 0.55 },
];

/** The bamboo muzzle: a short green tube with two nodes, open ends and red cords tied behind. */
const BAMBOO = 'M-12.6 -3.2H12.6Q14.4 -3.2 14.4 0Q14.4 3.2 12.6 3.2H-12.6Q-14.4 3.2 -14.4 0Q-14.4 -3.2 -12.6 -3.2Z';

/** The wooden box, 36 wide and 30 tall, standing on its foot (the origin). */
const BOX = 'M-18 0V-30H18V0Z';
const BOX_PLANKS = 'M-18 -20H18M-18 -10H18M-6 -30V-20M8 -20V-10M-2 -10V0';

/** The thread monster: a tangled dark ball on thread legs, standing on the origin. */
const KNOT = circle(0, -38, 17);
const KNOT_TANGLE =
  'M-12 -44Q-2 -54 10 -46Q16 -38 6 -30Q-6 -24 -12 -34Q-14 -42 -4 -44Q6 -44 6 -36M-14 -34Q-4 -40 12 -34M-8 -50Q2 -40 -6 -28M4 -52Q12 -42 2 -26';
const LEGS_A =
  'M-12 -30Q-30 -40 -38 -22Q-42 -10 -46 0M-14 -36Q-34 -54 -52 -34Q-58 -20 -62 -4M12 -30Q30 -40 38 -22Q42 -10 46 0M14 -36Q34 -54 52 -34Q58 -20 62 -4M-6 -24Q-14 -12 -20 0M6 -24Q14 -12 20 0';
const LEGS_B =
  'M-12 -30Q-28 -44 -40 -24Q-44 -12 -44 0M-14 -36Q-36 -50 -54 -32Q-60 -18 -60 -2M12 -30Q28 -44 40 -24Q44 -12 44 0M14 -36Q36 -50 54 -32Q60 -18 60 -2M-6 -24Q-12 -12 -16 0M6 -24Q12 -12 16 0';
const monster = (legs: string): Shape[] => [
  { d: ellipse(0, 0, 54, 4), fill: 'softPurple', opacity: 0.7 },
  { d: legs, stroke: 'fxPurple', width: 5, opacity: 0.85 },
  { d: legs, stroke: 'fxBlack', width: 2.2 },
  { d: circle(0, -38, 30), fill: 'softPurple', opacity: 0.85 },
  { d: KNOT, fill: 'fxBlack', stroke: 'fxPurple', width: 2.8 },
  // A sickly violet heart glowing through the tangle, and a pale rim light, so it reads against the night.
  { d: circle(0, -38, 13), fill: 'glowPurple', opacity: 0.75 },
  { d: KNOT_TANGLE, stroke: 'fxPurple', width: 1.3, opacity: 0.95 },
  { d: 'M-14.6 -45Q-10 -53.4 0 -54.6', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
  { d: 'M-16 -32Q-10 -22 2 -22Q12 -22 16 -32', stroke: 'fxPurple', width: 1.2, opacity: 0.7 },
  { d: ellipse(-6, -40, 4.6, 3.2) + ellipse(6, -40, 4.6, 3.2), fill: 'glowRed' },
  { d: 'M-9.4 -40.6L-3 -39.4L-6 -38.4ZM9.4 -40.6L3 -39.4L6 -38.4Z', fill: 'fxRed', stroke: 'fxWhite', width: 0.5 },
  { d: 'M-8 -27L-6 -24L-4 -27L-2 -24L0 -27L2 -24L4 -27L6 -24L8 -27', stroke: 'fxWhite', width: 0.7, opacity: 0.7 },
];

const FLAME_A = tongue(14, 30, 3);
const FLAME_B = tongue(13, 27, -3);
const flame = (outer: string, lean: number): Shape[] => [
  { d: tongue(22, 40, lean * 1.4, 0, 3), fill: 'softPink' },
  { d: outer, fill: 'fxPink', stroke: 'fxRed', width: 1, opacity: 0.95 },
  { d: tongue(9, 20, lean * 0.6, -1, -1), fill: 'glowPink' },
  { d: tongue(5, 11, lean * 0.3, -0.6, -1.2), fill: 'fxWhite', opacity: 0.85 },
  { d: tongue(3, 8, -lean, 5, -14) + tongue(2.6, 7, lean, -5, -10), fill: 'fxPink', opacity: 0.8 },
];

/** A flower of fire opening, petal count `n` at length `len`. */
function bloom(n: number, len: number, w: number, inner: number, open: number): Shape[] {
  let outer = '';
  let mid = '';
  for (let i = 0; i < n; i++) {
    const deg = -90 + (i * 360) / n;
    outer += firePetal(deg, len, w, 0.3 * open);
    mid += firePetal(deg + 180 / n, len * inner, w * 0.8, -0.25 * open);
  }
  return [
    { d: circle(0, 0, len * 1.5), fill: 'softPink' },
    { d: circle(0, 0, len * 0.95), fill: 'glowPink', opacity: 0.8 },
    { d: outer, fill: 'fxPink', stroke: 'fxRed', width: 1.1, opacity: 0.95 },
    { d: outer, stroke: 'fxWhite', width: 0.5, opacity: 0.5 },
    { d: mid, fill: 'glowPink' },
    { d: mid, stroke: 'fxPink', width: 0.8 },
    { d: circle(0, 0, len * 0.3), fill: 'glowWhite' },
    { d: circle(0, 0, len * 0.12), fill: 'fxWhite' },
  ];
}

// ── the coin ────────────────────────────────────────────────────────────────

const COIN_R = 7.4;
const coinBase = (): Shape[] => [
  { d: circle(0, 0, COIN_R), fill: 'fxGold', stroke: 'outline', width: 1.3 },
  { d: circle(0.5, 0.6, COIN_R - 1.3), fill: 'fxOrange', opacity: 0.35 },
  { d: circle(0, 0, COIN_R - 1.4), stroke: 'fxBrown', width: 0.7, opacity: 0.7 },
];
const COIN_SHINE = 'M-5.2 -2.6Q-4.6 -5 -2.4 -5.6';

// ── the compass ─────────────────────────────────────────────────────────────

/** How flat the ground is seen: plan-view y is squeezed by this. */
const FLAT = 0.27;
/** The compass's radius on the ground, before it is squeezed. */
const SNOW_R = 100;
const SPOKES = 12;
const onGround = (x: number, y: number): string => `${r2(x)} ${r2(y * FLAT)}`;
const ring = (r: number): string => ellipse(0, 0, r, r * FLAT);

/** The spokes of the snowflake, out to a fraction `reach` of its radius, with their side branches. */
function snowSpokes(reach: number, branches: boolean): string {
  let d = '';
  for (let i = 0; i < SPOKES; i++) {
    const a = (i / SPOKES) * TAU;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const R = SNOW_R * reach;
    d += `M${onGround(ux * SNOW_R * 0.3, uy * SNOW_R * 0.3)}L${onGround(ux * R, uy * R)}`;
    if (!branches) continue;
    for (const [at, len] of [
      [0.5, 0.15],
      [0.7, 0.12],
      [0.86, 0.07],
    ] as const) {
      const s = SNOW_R * at;
      for (const side of [-1, 1]) {
        const b = a + side * 0.75;
        d += `M${onGround(ux * s, uy * s)}L${onGround(ux * s + Math.cos(b) * SNOW_R * len, uy * s + Math.sin(b) * SNOW_R * len)}`;
      }
    }
  }
  return d;
}
/** A small diamond at each spoke's tip: the compass's twelve marks. */
function snowMarks(): string {
  let d = '';
  for (let i = 0; i < SPOKES; i++) {
    const a = (i / SPOKES) * TAU;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const px = -uy;
    const py = ux;
    const s0 = SNOW_R * 1.0;
    const s1 = SNOW_R * 1.13;
    const sm = (s0 + s1) / 2;
    const w = SNOW_R * 0.035;
    d +=
      `M${onGround(ux * s0, uy * s0)}L${onGround(ux * sm + px * w, uy * sm + py * w)}` +
      `L${onGround(ux * s1, uy * s1)}L${onGround(ux * sm - px * w, uy * sm - py * w)}Z`;
  }
  return d;
}
/** Short ticks round the rim between the spokes, like the graduations on a dial. */
function snowTicks(): string {
  let d = '';
  for (let i = 0; i < SPOKES * 4; i++) {
    if (i % 4 === 0) continue;
    const a = (i / (SPOKES * 4)) * TAU;
    const r0 = SNOW_R * 0.92;
    const r1 = SNOW_R * (i % 2 === 0 ? 0.98 : 0.95);
    d += `M${onGround(Math.cos(a) * r0, Math.sin(a) * r0)}L${onGround(Math.cos(a) * r1, Math.sin(a) * r1)}`;
  }
  return d;
}
/** The six-pointed star at the heart of the compass. */
function snowHeart(): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const r = SNOW_R * (i % 2 === 0 ? 0.3 : 0.15);
    pts.push([Math.cos(a) * r, Math.sin(a) * r * FLAT]);
  }
  return poly(pts);
}
const SNOW_SPOKES = snowSpokes(1, true);
const SNOW_MARKS = snowMarks();

/** A tiny snowflake, for the compass breaking up into light. */
const FLAKE = 'M0 -4V4M-3.46 -2L3.46 2M-3.46 2L3.46 -2M-1 -3.4L0 -2.4L1 -3.4M-1 3.4L0 2.4L1 3.4';

/** A fist of the avatar's own kind, seen from the side, punching along +x; the origin at the wrist. */
const FIST = 'M-4 -6.4Q2 -7.6 6.6 -6.2Q9.6 -5 9.6 -1Q9.8 3.8 7 6Q3 7.6 -3 6.6Q-6.4 6 -6.6 0.6Q-6.8 -5.4 -4 -6.4Z';
const KNUCKLES = 'M6.6 -6.2Q4.6 -3.4 7.4 -2.2M7.6 -2.2Q5.8 0.6 8.2 1.8M8.2 1.8Q6.6 4.4 7.6 5.4M-2 -1.6Q1.6 -3.2 4 -1';

/** The bare stripes of a fighter's tattoo, round the sides of the body. */
const STRIPES =
  'M-25.6 -6Q-21 -6.6 -18 -10.4M-25.8 -1Q-21.4 -1 -18.6 -3.6M-25 6Q-21.2 5.4 -18.2 2.8M24.6 -9Q21 -9 18.6 -12.2M25.6 -3Q21.4 -3.6 19 -6.8M25.4 4Q21.4 3.8 18.6 1M-10.6 22.6Q0 18.6 10.6 22.6M-6 25Q0 23 6 25';

const sprites = {
  // ── the pink fire ──
  /** Vine marks, a first tendril up from the chin. Pinned to the body's centre. */
  p31VineA: vine(VINE_A),
  /** Vine marks climbing the cheek. */
  p31VineB: vine(VINE_B),
  /** Vine marks curling right over onto the brow. */
  p31VineC: vine(VINE_C),
  /** A big pink ribbon tied in a bow, its tails hanging; the origin at the knot. */
  p31Ribbon: [
    { d: 'M-1.6 1.4L-5 10.6L-2.4 9.6L-1 12.4L0.8 2ZM1.6 1.4L5.6 9.8L3 9.4L2.4 12.2L-0.4 2Z', fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: 'M0 0C-4 -6 -11 -8.6 -13 -4.4C-14.6 -0.6 -13 4.6 -9 5.4C-5.4 6 -2.4 3 0 0Z', fill: 'fxPink', stroke: 'outline', width: 1.2 },
    { d: 'M0 0C4 -6 11 -8.6 13 -4.4C14.6 -0.6 13 4.6 9 5.4C5.4 6 2.4 3 0 0Z', fill: 'fxPink', stroke: 'outline', width: 1.2 },
    { d: 'M-1 0.6C-4.6 3.6 -7.6 5 -10.4 4.2C-8 3 -5 1.4 -1 0.6ZM1 0.6C4.6 3.6 7.6 5 10.4 4.2C8 3 5 1.4 1 0.6Z', fill: 'fxRed', opacity: 0.35 },
    { d: 'M-2.6 -1.6Q-7 -5.4 -10.6 -4.4M2.6 -1.6Q7 -5.4 10.6 -4.4', stroke: 'fxRed', width: 0.8, opacity: 0.6 },
    { d: 'M-11.4 -3.2Q-11.6 -5.4 -9.4 -5.8M11.4 -3.2Q11.6 -5.4 9.4 -5.8', stroke: 'fxWhite', width: 1, opacity: 0.8 },
    { d: ellipse(0, 0, 2.6, 3), fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: 'M-0.8 -1.6Q0.6 -2 1 -0.6', stroke: 'fxWhite', width: 0.7, opacity: 0.8 },
  ],
  /**
   * A hint of a pink kimono under a dark coat, round the bottom of the body:
   * the coat's two fronts, the pink collar crossing over, a pattern of fine lines.
   */
  p31Collar: [
    { d: 'M-25.4 5.6L-3.4 25.8A26 26 0 0 1 -25.4 5.6Z', fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: 'M25.4 5.6L3.4 25.8A26 26 0 0 0 25.4 5.6Z', fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: 'M-24.2 12L-15 21M-20 18.6L-22 16.4M24.2 12L15 21M20 18.6L22 16.4', stroke: 'fxOrange', width: 0.6, opacity: 0.45 },
    { d: 'M-24.6 8.6L-2.6 25.4L1.6 25.8L-23.4 4.8Z', fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: 'M24.6 8.6L2.6 25.4L-1.6 25.8L23.4 4.8Z', fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: 'M-21 8.8L-17.6 10.2M-16.6 12.6L-13.2 14M-12 16.4L-8.6 17.8M21 8.8L17.6 10.2M16.6 12.6L13.2 14M12 16.4L8.6 17.8', stroke: 'fxWhite', width: 0.6, opacity: 0.7 },
  ],
  /** The bamboo muzzle held across the mouth; the origin at its middle. */
  p31Muzzle: [
    { d: 'M-14 -1.6Q-19 -4 -23 -2.2M-14 1.4Q-19 3.2 -22.6 5.6M14 -1.6Q19 -4 23 -2.2M14 1.4Q19 3.2 22.6 5.6', stroke: 'fxRed', width: 1.5 },
    { d: BAMBOO, fill: 'fxGreen', stroke: 'outline', width: 1.4 },
    { d: 'M-12.6 0.9H12.6Q14.4 0.9 14.4 0Q14.4 3.2 12.6 3.2H-12.6Q-14.4 3.2 -14.4 0Q-14.4 0.9 -12.6 0.9Z', fill: 'fxBlack', opacity: 0.22 },
    { d: 'M-7 -3.2V3.2M7 -3.2V3.2', stroke: 'outline', width: 1.3, opacity: 0.7 },
    { d: 'M-7.8 -3.2V3.2M6.2 -3.2V3.2', stroke: 'fxWhite', width: 0.6, opacity: 0.45 },
    { d: 'M-12 -1.6H-8.6M-5.4 -1.6H5.4M8.6 -1.6H12', stroke: 'fxWhite', width: 0.9, opacity: 0.65 },
    { d: ellipse(-13.6, 0, 1, 2.4) + ellipse(13.6, 0, 1, 2.4), fill: 'fxBrown', opacity: 0.6 },
    { d: ellipse(-13.6, 0, 0.5, 1.4) + ellipse(13.6, 0, 0.5, 1.4), fill: 'fxBlack', opacity: 0.55 },
  ],
  /** A slit pupil, laid over a pink eye. */
  p31Slit: [
    { d: 'M0 -6.6Q1.7 0 0 6.6Q-1.7 0 0 -6.6Z', fill: 'fxBlack', opacity: 0.85 },
    { d: circle(-1.6, -3.6, 0.9), fill: 'fxWhite' },
  ],
  /** The thread monster, its legs braced one way. */
  p31WeaverA: monster(LEGS_A),
  /** The thread monster, its legs braced the other way. */
  p31WeaverB: monster(LEGS_B),
  /** A dark thread, 50 long from the origin along +x, with a faint violet edge so it shows on the dark. */
  p31Thread: [
    { d: 'M0 0Q12.5 -1.6 25 0T50 0', stroke: 'fxPurple', width: 2.8, opacity: 0.45 },
    { d: 'M0 0Q12.5 -1.6 25 0T50 0', stroke: 'fxBlack', width: 1.4 },
  ],
  /** The same thread burning, a bar of pink light 50 long. */
  p31ThreadFire: [
    { d: 'M0 -3.4H50V3.4H0Z', fill: 'softPink' },
    { d: 'M0 -1.5H50V1.5H0Z', fill: 'beamPink' },
  ],
  /** A dark thread wound round and round a little friend: drawn for a body of radius 26, scale it with the friend. */
  p31Wrap: [
    {
      d: 'M-28 -6Q0 4 28 -10M-27 8Q0 16 27 2M-22 18Q0 26 24 14M-26 -16Q-4 -8 24 -20M-12 -26Q-2 2 -16 26M14 -24Q4 4 18 24',
      stroke: 'fxPurple',
      width: 3.4,
      opacity: 0.45,
    },
    {
      d: 'M-28 -6Q0 4 28 -10M-27 8Q0 16 27 2M-22 18Q0 26 24 14M-26 -16Q-4 -8 24 -20M-12 -26Q-2 2 -16 26M14 -24Q4 4 18 24',
      stroke: 'fxBlack',
      width: 1.8,
    },
  ],
  /** A tongue of pink fire, standing on its base. */
  p31FlameA: flame(FLAME_A, 3),
  /** The same tongue a frame later, leaning the other way. */
  p31FlameB: flame(FLAME_B, -3),
  /** The flower of fire still a bud, the instant the blow lands. */
  p31Bloom1: bloom(5, 12, 4.2, 0.6, 0),
  /** The flower of fire opening. */
  p31Bloom2: bloom(7, 22, 6.4, 0.6, 0.6),
  /** The flower of fire full open. */
  p31Bloom3: bloom(9, 32, 7.6, 0.62, 1),
  /** A spark of pink fire. */
  p31Ember: [
    { d: circle(0, 0, 3.4), fill: 'softPink' },
    { d: 'M0 -3L1.4 0L0 3L-1.4 0Z', fill: 'fxPink', stroke: 'fxRed', width: 0.4 },
    { d: circle(0, 0, 0.8), fill: 'fxWhite' },
  ],
  /** A flake of burnt thread, dark with a pink-hot rim. */
  p31Ash: [{ d: 'M-2.4 -0.8L-0.6 -2.2L2.6 -1L1.6 1.6L-1.4 2Z', fill: 'fxBlack', stroke: 'fxPink', width: 0.6 }],
  /** A petal the fire leaves behind as it dies. */
  p31Petal: [
    { d: 'M0 -4.4Q3.4 -3.4 2.8 0.8Q2 3.6 0 4.4Q-2 3.6 -2.8 0.8Q-3.4 -3.4 0 -4.4Z', fill: 'fxPink', stroke: 'fxRed', width: 0.5, opacity: 0.95 },
    { d: 'M-0.9 -4.2L0 -3L0.9 -4.2', stroke: 'fxWhite', width: 0.6 },
    { d: 'M0 -2V2.8', stroke: 'fxWhite', width: 0.5, opacity: 0.6 },
  ],
  /** A small wooden box standing on its foot, its top open, two straps over it. */
  p31Box: [
    { d: ellipse(0, 0.6, 22, 2.4), fill: 'fxBlack', opacity: 0.22 },
    { d: BOX, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M8 -30H18V0H8Z', fill: 'wood', opacity: 0.4 },
    { d: BOX_PLANKS, stroke: 'wood', width: 1, opacity: 0.75 },
    { d: 'M-10.6 0V-30M10.6 0V-30', stroke: 'fxBrown', width: 2.6 },
    { d: 'M-10.6 -16.6V-13.4M10.6 -16.6V-13.4', stroke: 'metal', width: 2.8 },
    { d: 'M-18 -3H-14V0M18 -3H14V0M-18 -27H-14V-30M18 -27H14V-30', stroke: 'metalShade', width: 1.4 },
    { d: 'M-16.4 -28.4V-2', stroke: 'fxWhite', width: 1, opacity: 0.45 },
    { d: 'M-18 -30H18', stroke: 'outline', width: 2.2 },
  ],
  /** The dark inside of the box, seen through the gap under a lifted lid; it sits on the box's rim. */
  p31BoxGap: [{ d: 'M-17 0V-6H17V0Z', fill: 'fxBlack', opacity: 0.92 }],
  /** The box's lid, its bottom edge on the origin. */
  p31Lid: [
    { d: 'M-20 0V-5Q-20 -6.4 -18.6 -6.4H18.6Q20 -6.4 20 -5V0Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-18.4 -4.8H18.4', stroke: 'woodLight', width: 1, opacity: 0.75 },
    { d: 'M-10.6 0V-6.4M10.6 0V-6.4', stroke: 'fxBrown', width: 2.6 },
    { d: 'M-4 -6.4Q-4 -9.6 0 -9.6Q4 -9.6 4 -6.4', stroke: 'outline', width: 1.6 },
  ],
  /** Two pink slit-eyes glowing out of the dark. */
  p31Peek: [
    { d: ellipse(-4.2, 0, 4.8, 3.6) + ellipse(4.2, 0, 4.8, 3.6), fill: 'softPink' },
    { d: ellipse(-4, 0, 2.2, 2.4) + ellipse(4, 0, 2.2, 2.4), fill: 'fxPink' },
    { d: 'M-4 -1.8Q-3.4 0 -4 1.8Q-4.6 0 -4 -1.8ZM4 -1.8Q4.6 0 4 1.8Q3.4 0 4 -1.8Z', fill: 'fxBlack' },
    { d: circle(-4.8, -0.9, 0.5) + circle(3.2, -0.9, 0.5), fill: 'fxWhite' },
  ],

  // ── the coin ──
  /** The coin's front: a flower stamped on gold. */
  p31CoinFront: [
    ...coinBase(),
    { d: blossom(4.6), fill: 'fxGold', stroke: 'fxBrown', width: 0.6 },
    { d: circle(0, 0, 1.2), fill: 'fxOrange', stroke: 'fxBrown', width: 0.4 },
    { d: COIN_SHINE, stroke: 'fxWhite', width: 1, opacity: 0.85 },
  ],
  /** The coin's back: plain, a single bar across a ring. */
  p31CoinBack: [
    ...coinBase(),
    { d: circle(0, 0, 3.6), stroke: 'fxBrown', width: 0.9, opacity: 0.85 },
    { d: 'M-3.6 0H3.6', stroke: 'fxBrown', width: 1.1, opacity: 0.85 },
    { d: COIN_SHINE, stroke: 'fxWhite', width: 1, opacity: 0.85 },
  ],
  /** The coin edge-on, catching the light. */
  p31CoinRim: [
    { d: 'M-7.4 -1.3H7.4Q8.4 -1.3 8.4 0Q8.4 1.3 7.4 1.3H-7.4Q-8.4 1.3 -8.4 0Q-8.4 -1.3 -7.4 -1.3Z', fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: 'M-6 -0.3H5', stroke: 'fxWhite', width: 0.7, opacity: 0.9 },
  ],
  /** A bright twinkle off the spinning coin. */
  p31Twinkle: [
    { d: circle(0, 0, 6), fill: 'glowGold' },
    { d: 'M0 -9L1.1 -1.1L9 0L1.1 1.1L0 9L-1.1 1.1L-9 0L-1.1 -1.1Z', fill: 'fxWhite', stroke: 'fxGold', width: 0.5 },
  ],
  /** A speech bubble with a question in it; its tail points down-left to whoever asks. */
  p31Ask: [
    { d: 'M-9 -9Q-9 -14 -4 -14H6Q11 -14 11 -9V-1Q11 4 6 4H-1L-7 9L-5 4Q-9 4 -9 -1Z', fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: 'M-1.4 -8.4Q-1 -11.4 1.6 -11.2Q4 -11 3.8 -8.8Q3.6 -7.2 1.6 -6.4Q0.8 -6 0.9 -4', stroke: 'outline', width: 1.7 },
    { d: circle(0.9, -1, 1.05), fill: 'outline' },
  ],
  /** A wish in a bubble: the flower face of the coin, an arrow, a heart. */
  p31Wish: [
    { d: 'M-17 -9Q-17 -15 -11 -15H11Q17 -15 17 -9V-2Q17 4 11 4H-6L-13 9L-11 4Q-17 4 -17 -2Z', fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: circle(-9, -5.6, 5), fill: 'fxGold', stroke: 'outline', width: 0.9 },
    { d: blossom(3.2, -90, -9, -5.6), fill: 'fxGold', stroke: 'fxBrown', width: 0.5 },
    { d: 'M-2 -5.6H3M1 -7.6L3.4 -5.6L1 -3.6', stroke: 'outline', width: 1.1 },
    { d: 'M10 -1.4C4 -5 5 -10.4 8 -10.4Q9.4 -10.4 10 -8.8Q10.6 -10.4 12 -10.4C15 -10.4 16 -5 10 -1.4Z', fill: 'fxPink', stroke: 'outline', width: 0.9 },
  ],
  /** A butterfly hair ornament, worn at the side of the head; the origin at its body. */
  p31Butterfly: [
    { d: 'M0 0C-3 -7 -11 -9 -11.6 -4C-12 0 -6 1 0 0ZM0 0C3 -7 11 -9 11.6 -4C12 0 6 1 0 0Z', fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: 'M0 0.4C-3 2 -8.6 3.6 -7.8 7C-6.6 9.6 -2 6 0 0.4ZM0 0.4C3 2 8.6 3.6 7.8 7C6.6 9.6 2 6 0 0.4Z', fill: 'fxPurple', stroke: 'outline', width: 1 },
    { d: 'M-2 -2Q-6 -6.6 -9.6 -5M2 -2Q6 -6.6 9.6 -5', stroke: 'fxWhite', width: 0.8, opacity: 0.8 },
    { d: circle(-7.4, -3.6, 1.3) + circle(7.4, -3.6, 1.3), fill: 'fxWhite', opacity: 0.7 },
    { d: ellipse(0, 0.6, 1.1, 3.4), fill: 'fxBlack', stroke: 'fxWhite', width: 0.4 },
    { d: 'M-0.6 -2.6Q-2 -5.6 -3.6 -6.4M0.6 -2.6Q2 -5.6 3.6 -6.4', stroke: 'outline', width: 0.6 },
  ],
  /** A little friend in a checked coat, eyes open and kind, a small smile. */
  p31Pal: [
    { d: circle(0, 0, 26), fill: 'shade' },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-25.4 5.6L-3.4 25.8A26 26 0 0 1 -25.4 5.6ZM25.4 5.6L3.4 25.8A26 26 0 0 0 25.4 5.6Z', fill: 'fxGreen', stroke: 'outline', width: 1.2 },
    {
      d: 'M-24 9H-19.6V13.4H-24ZM-15.2 13.4H-10.8V17.8H-15.2ZM-19.6 17.8H-15.2V22.2H-19.6ZM-10.8 22.2H-6.4V25H-10.8ZM19.6 9H24V13.4H19.6ZM10.8 13.4H15.2V17.8H10.8ZM15.2 17.8H19.6V22.2H15.2ZM6.4 22.2H10.8V25H6.4Z',
      fill: 'fxBlack',
      opacity: 0.85,
    },
    { d: 'M-10.4 -9.5V4.5M10.4 -9.5V4.5', stroke: 'eye', width: 8.4 },
    { d: circle(-11.8, -7.6, 1.9) + circle(9, -7.6, 1.9), fill: 'paper' },
    { d: 'M-4 12.4Q0 15.6 4 12.4', stroke: 'eye', width: 1.8 },
  ],
  /** The friend looking up, eyes high, mouth a little open. */
  p31PalUp: [
    { d: circle(0, 0, 26), fill: 'shade' },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-25.4 5.6L-3.4 25.8A26 26 0 0 1 -25.4 5.6ZM25.4 5.6L3.4 25.8A26 26 0 0 0 25.4 5.6Z', fill: 'fxGreen', stroke: 'outline', width: 1.2 },
    {
      d: 'M-24 9H-19.6V13.4H-24ZM-15.2 13.4H-10.8V17.8H-15.2ZM-19.6 17.8H-15.2V22.2H-19.6ZM-10.8 22.2H-6.4V25H-10.8ZM19.6 9H24V13.4H19.6ZM10.8 13.4H15.2V17.8H10.8ZM15.2 17.8H19.6V22.2H15.2ZM6.4 22.2H10.8V25H6.4Z',
      fill: 'fxBlack',
      opacity: 0.85,
    },
    { d: 'M-9.6 -14.5V-1.5M11.2 -14.5V-1.5', stroke: 'eye', width: 8.4 },
    { d: circle(-11, -12.6, 1.9) + circle(9.8, -12.6, 1.9), fill: 'paper' },
    { d: ellipse(0.6, 11, 2.6, 2.2), fill: 'eye' },
  ],
  /** The friend beaming, eyes shut in arcs, mouth open in a grin. */
  p31PalHappy: [
    { d: circle(0, 0, 26), fill: 'shade' },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-25.4 5.6L-3.4 25.8A26 26 0 0 1 -25.4 5.6ZM25.4 5.6L3.4 25.8A26 26 0 0 0 25.4 5.6Z', fill: 'fxGreen', stroke: 'outline', width: 1.2 },
    {
      d: 'M-24 9H-19.6V13.4H-24ZM-15.2 13.4H-10.8V17.8H-15.2ZM-19.6 17.8H-15.2V22.2H-19.6ZM-10.8 22.2H-6.4V25H-10.8ZM19.6 9H24V13.4H19.6ZM10.8 13.4H15.2V17.8H10.8ZM15.2 17.8H19.6V22.2H15.2ZM6.4 22.2H10.8V25H6.4Z',
      fill: 'fxBlack',
      opacity: 0.85,
    },
    { d: 'M-15.4 -1.4Q-10.4 -7.4 -5.4 -1.4M5.4 -1.4Q10.4 -7.4 15.4 -1.4', stroke: 'eye', width: 4 },
    { d: 'M-5.6 9.6Q0 9 5.6 9.6Q4.6 16 0 16Q-4.6 16 -5.6 9.6Z', fill: 'eye' },
    { d: ellipse(-17, 6, 3.4, 2) + ellipse(17, 6, 3.4, 2), fill: 'fxPink', opacity: 0.5 },
  ],
  /** One of the friend's little round hands. */
  p31PalHand: [
    { d: circle(0, 0, 4.4), fill: 'body', stroke: 'outline', width: 1.2 },
    { d: 'M-2.4 -1.6Q-1.6 -3 0 -3.2', stroke: 'paper', width: 0.8, opacity: 0.6 },
  ],
  /** A blossom opening round someone who has just been made happy. */
  p31Flower: [
    { d: circle(0, 0, 9), fill: 'softPink', opacity: 0.8 },
    { d: blossom(6.6), fill: 'fxPink', stroke: 'fxRed', width: 0.6 },
    { d: blossom(3.6, -54), fill: 'fxWhite', opacity: 0.55 },
    { d: circle(0, 0, 1.6), fill: 'fxGold', stroke: 'fxOrange', width: 0.5 },
  ],
  /** A paler blossom, for a mixed spray. */
  p31FlowerPale: [
    { d: circle(0, 0, 9), fill: 'softWhite', opacity: 0.8 },
    { d: blossom(6), fill: 'fxWhite', stroke: 'fxPink', width: 0.7 },
    { d: blossom(3, -54), fill: 'fxPink', opacity: 0.4 },
    { d: circle(0, 0, 1.5), fill: 'fxGold', stroke: 'fxOrange', width: 0.5 },
  ],
  /** A wash of open sky behind a coin flipped very high: soft at every edge. */
  p31Sky: [
    { d: ellipse(0, 0, 170, 130), fill: 'softCyan', opacity: 0.5 },
    { d: ellipse(0, 20, 120, 60), fill: 'softBlue', opacity: 0.25 },
  ],

  // ── the compass ──
  /** The compass just forming: its heart and the first stubs of its spokes, flat on the ground. */
  p31SnowA: [
    { d: ring(SNOW_R * 0.5), fill: 'softCyan' },
    { d: snowSpokes(0.5, false), stroke: 'fxBlue', width: 3, opacity: 0.45 },
    { d: snowSpokes(0.5, false), stroke: 'fxCyan', width: 1.8 },
    { d: snowHeart(), fill: 'glowCyan', stroke: 'fxCyan', width: 1.2 },
    { d: ring(SNOW_R * 0.3), stroke: 'fxWhite', width: 1 },
  ],
  /** The compass half drawn: spokes out to the rim, the rim itself not yet closed. */
  p31SnowB: [
    { d: ring(SNOW_R * 0.95), fill: 'softCyan', opacity: 0.85 },
    { d: snowSpokes(0.9, false), stroke: 'fxBlue', width: 3, opacity: 0.45 },
    { d: snowSpokes(0.9, false), stroke: 'fxCyan', width: 1.8 },
    { d: snowSpokes(0.9, false), stroke: 'fxWhite', width: 0.6 },
    { d: snowHeart(), fill: 'glowCyan', stroke: 'fxCyan', width: 1.2 },
    { d: ring(SNOW_R * 0.3), stroke: 'fxWhite', width: 1 },
    { d: ring(SNOW_R * 0.62), stroke: 'fxCyan', width: 0.9, opacity: 0.7 },
  ],
  /**
   * The compass whole: a twelve-pointed snowflake of pale-blue light, 200
   * across, laid flat on the ground and seen in perspective, its spokes
   * branching, a dial of ticks round its rim and a mark at every point.
   */
  p31Snow: [
    { d: ring(SNOW_R * 1.25), fill: 'softCyan', opacity: 0.8 },
    { d: ring(SNOW_R), stroke: 'fxBlue', width: 3.4, opacity: 0.4 },
    { d: SNOW_SPOKES, stroke: 'fxBlue', width: 3, opacity: 0.4 },
    { d: ring(SNOW_R), stroke: 'fxCyan', width: 1.8 },
    { d: ring(SNOW_R * 0.9), stroke: 'fxCyan', width: 0.8, opacity: 0.8 },
    { d: SNOW_SPOKES, stroke: 'fxCyan', width: 1.6 },
    { d: SNOW_SPOKES, stroke: 'fxWhite', width: 0.55 },
    { d: snowTicks(), stroke: 'fxCyan', width: 0.9 },
    { d: SNOW_MARKS, fill: 'fxWhite', stroke: 'fxCyan', width: 0.9 },
    { d: ring(SNOW_R * 0.62), stroke: 'fxCyan', width: 0.9, opacity: 0.7 },
    { d: snowHeart(), fill: 'glowCyan', stroke: 'fxCyan', width: 1.2 },
    { d: ring(SNOW_R * 0.3), stroke: 'fxWhite', width: 1.1 },
    { d: ring(SNOW_R * 0.06), fill: 'fxWhite' },
  ],
  /** The compass's needle: a long diamond of light from the origin along +x, 60 long. */
  p31Needle: [
    { d: ellipse(30, 0, 36, 7), fill: 'softCyan' },
    { d: 'M-8 0L0 -3.2L60 0L0 3.2Z', fill: 'fxWhite', stroke: 'fxCyan', width: 1.2 },
    { d: 'M0 0H58', stroke: 'fxBlue', width: 0.6, opacity: 0.6 },
    { d: circle(0, 0, 3.4), fill: 'glowCyan' },
    { d: circle(0, 0, 1.6), fill: 'fxWhite', stroke: 'fxCyan', width: 0.6 },
  ],
  /** A ring of light spreading flat over the ground. */
  p31GroundRing: [
    { d: ring(30), stroke: 'fxCyan', width: 2.6 },
    { d: ring(30), stroke: 'fxWhite', width: 1 },
    { d: ring(26), stroke: 'fxCyan', width: 1, opacity: 0.5 },
  ],
  /** A ring of light standing up in the air, for a blow that lands: thin, so the fists read through it. */
  p31AirRing: [
    { d: circle(0, 0, 16), fill: 'softCyan', opacity: 0.25 },
    { d: circle(0, 0, 16), stroke: 'fxCyan', width: 1.3, opacity: 0.8 },
  ],
  /** A white-out for an impact frame, feathered: a hot middle falling away softly to nothing, no edge. */
  p31WhiteOut: [
    { d: circle(0, 0, 130), fill: 'softWhite', opacity: 0.3 },
    { d: circle(0, 0, 95), fill: 'softWhite', opacity: 0.35 },
    { d: circle(0, 0, 62), fill: 'softWhite', opacity: 0.45 },
    { d: circle(0, 0, 34), fill: 'softWhite', opacity: 0.6 },
  ],
  /** A small bright sun high in the sky: crisp disc, short rays, a soft glow that stays small. */
  p31Sun: [
    { d: circle(0, 0, 22), fill: 'softGold', opacity: 0.55 },
    { d: poly(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU; const r = i % 2 === 0 ? 15 : 10; return [r * Math.cos(a), r * Math.sin(a)] as const; })), fill: 'fxGold', stroke: 'fxOrange', width: 0.8 },
    { d: circle(0, 0, 8.4), fill: 'fxGold', stroke: 'fxOrange', width: 1 },
    { d: circle(0, 0, 6.4), fill: 'glowGold' },
    { d: circle(-2, -2, 2.4), fill: 'fxWhite', opacity: 0.85 },
  ],
  /** A tiny snowflake of light. */
  p31Flake: [
    { d: circle(0, 0, 4), fill: 'softCyan' },
    { d: FLAKE, stroke: 'fxCyan', width: 1.4 },
    { d: FLAKE, stroke: 'fxWhite', width: 0.5 },
  ],
  /** A fist of pale-blue light, an afterimage of a punch along +x; the origin at the wrist. */
  p31Fist: [
    { d: ellipse(1, 0, 15, 11), fill: 'softCyan' },
    { d: 'M-30 -3.6L-6 -5.4V5.4L-30 3.6Z', fill: 'softCyan' },
    { d: FIST, fill: 'glowCyan', stroke: 'fxCyan', width: 1.2 },
    { d: KNUCKLES, stroke: 'fxWhite', width: 0.9 },
    { d: 'M-3 -5.2Q3 -6.4 6.4 -5', stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** A solid fist of the avatar's own colour, the one that throws the real punch. */
  p31FistSolid: [
    { d: FIST, fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M-6.4 2Q0 5 9 2.6Q9 4.6 7 6Q3 7.6 -3 6.6Q-6.4 6 -6.4 2Z', fill: 'shade', opacity: 0.8 },
    { d: KNUCKLES, stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: 'M-1 -5Q3 -5.8 6 -4.8M-3 -1.4Q-1 -0.6 0 1', stroke: 'fxBlue', width: 1.2 },
  ],
  /** A fighter's tattoo stripes round the sides of the body. Pinned to the body's centre. */
  p31Stripes: [
    { d: STRIPES, stroke: 'fxCyan', width: 2.8, opacity: 0.35 },
    { d: STRIPES, stroke: 'fxBlue', width: 1.6 },
  ],
  /** A stubby leg, 50 long, from the origin (the foot end) back along -x to the hip: stretch it with `sx`. */
  p31Leg: [
    { d: 'M0 -5.6L-50 -6.6V6.6L0 5.6Z', fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M0 1.4L-50 1.8V6.6L0 5.6Z', fill: 'shade', opacity: 0.75 },
    { d: 'M-12 -5.8V5.8M-20 -6V6', stroke: 'fxBlue', width: 1.4 },
  ],
  /** A bare foot kicking along +x, the sole toward the target; the origin at the ankle. */
  p31Foot: [
    { d: 'M-5 -6Q-1 -7.4 4 -8.4Q9 -11 11.4 -9.6Q13.4 -8 12.8 -3Q12.8 3 11.6 6.6Q10.4 9 6.4 8.8Q0 8.4 -4.4 7Q-7.2 5.6 -7.2 0.6Q-7.2 -4.8 -5 -6Z', fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-7 2.8Q0 5 12.4 3.6Q12 5.4 11.6 6.6Q10.4 9 6.4 8.8Q0 8.4 -4.4 7Q-7 5.6 -7 2.8Z', fill: 'shade', opacity: 0.8 },
    { d: 'M10.4 -8.6Q12.4 -6.6 12.4 -4.6M7.6 -8.2Q9.6 -6.6 9.8 -5M5 -7.8Q6.6 -6.4 6.8 -5', stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: 'M-3 -6.6V7.6', stroke: 'fxBlue', width: 1.4 },
    { d: 'M15.4 -12Q19 -2 15.4 8.4', stroke: 'fxCyan', width: 2.2 },
    { d: 'M15.4 -12Q19 -2 15.4 8.4', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A crescent of light swept by a high kick, 50 across, curving over the origin. */
  p31KickArc: [
    { d: 'M-25 6Q-20 -22 6 -24Q22 -24 25 -10Q16 -18 4 -17Q-14 -14 -25 6Z', fill: 'softCyan' },
    { d: 'M-22 4Q-16 -18 5 -20Q18 -20 23 -10Q14 -16 4 -15.4Q-12 -13 -22 4Z', fill: 'fxCyan', opacity: 0.7 },
    { d: 'M-18 0Q-12 -15 4 -17.6Q15 -18 21 -10.4', stroke: 'fxWhite', width: 1.4 },
  ],
  /** The dummy's fighting spirit: a pale-blue flame standing round it, to be read by the needle. */
  p31Spirit: [
    { d: ellipse(0, -24, 22, 30), fill: 'softCyan' },
    { d: tongue(26, 58, 2, 0, 4), fill: 'softCyan', opacity: 0.8 },
    { d: tongue(10, 22, -2, -12, -26) + tongue(9, 18, 2, 12, -22) + tongue(8, 16, 0, 0, -46), stroke: 'fxCyan', width: 1, opacity: 0.8 },
  ],
  /** What is left of the dummy after the kick: its post and crossbar, a few straws still caught on it. */
  p31Post: [
    { d: ellipse(0, 0.6, 9, 1.8), fill: 'fxBlack', opacity: 0.22 },
    { d: 'M0 0V-30', stroke: 'outline', width: 4.6 },
    { d: 'M0 0V-30', stroke: 'wood', width: 3 },
    { d: 'M-14 -24H14', stroke: 'outline', width: 4.2 },
    { d: 'M-14 -24H14', stroke: 'wood', width: 2.6 },
    { d: 'M-6 -24L-9 -19M-4 -24L-4.6 -17.6M3 -24L4.6 -18.4M8 -24L11 -20M-1 -30L-3 -35M1 -30L3 -34.6', stroke: 'woodLight', width: 1.2 },
    { d: 'M-1 -28V-2', stroke: 'woodLight', width: 0.8, opacity: 0.6 },
  ],
  /** The dummy's sack, about to burst: the same shape as the whole dummy's, bulging, straw at its seams. */
  p31Sack: [
    { d: 'M0 0V-30', stroke: 'wood', width: 3.2 },
    { d: 'M-14 -24H14', stroke: 'wood', width: 2.8 },
    { d: 'M-9 -29H9L7.6 -8H-7.6Z', fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M-8.4 -22H8.4M-7.8 -15H7.8', stroke: 'wood', width: 1.2 },
    { d: 'M-9 -26L-12 -27M9 -20L12.4 -19M-7.6 -11L-11 -9M7.8 -12L11 -13', stroke: 'woodLight', width: 1.1 },
    { d: circle(0, -35, 6.4), fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M-6 -37.4L-8.4 -41M6 -37.4L8.4 -41M0 -41.4V-44.6', stroke: 'wood', width: 1.2 },
  ],
  /** The dummy's head, knocked off: a straw ball with a tuft, the origin at its middle. */
  p31Head: [
    { d: circle(0, 0, 6.4), fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M-6 -2.4L-8.4 -6M6 -2.4L8.4 -6M0 -6.4V-9.6M-4 3Q0 5 4 3', stroke: 'wood', width: 1.2 },
    { d: 'M-3.4 -3.4Q-1.4 -5 1 -4.8', stroke: 'fxWhite', width: 0.9, opacity: 0.7 },
  ],
  /** A wisp of straw. */
  p31Straw: [
    { d: 'M-4.6 0.8L4.6 -0.8M-4 -1.6L3.6 1', stroke: 'wood', width: 1.6 },
    { d: 'M-4.6 0.8L4.6 -0.8', stroke: 'woodLight', width: 0.8 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_31: Record<keyof typeof sprites, readonly Shape[]> = sprites;
