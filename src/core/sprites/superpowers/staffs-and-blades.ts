/**
 * Sprite pack for the superpowers in ../../superpowers/staffs-and-blades.ts: staffs, blades and the worlds they
 * open. Every name here starts with `p16`, so no two packs can pick the same
 * name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each. Blades are drawn lying down, the hand on
 * the origin and the point to the right; turn them with `rot`. Light is drawn
 * with the `soft…`, `glow…` and `beam…` paints, bars of light lying flat.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, spritePack, star } from '../../shape-kit';

/** A circle wound the other way from `circle`, so it cuts a hole in a shape drawn with it. */
const hole = (cx: number, cy: number, r: number): string =>
  `M${r2(cx - r)} ${cy}a${r} ${r} 0 1 1 ${r2(r * 2)} 0a${r} ${r} 0 1 1 ${r2(-r * 2)} 0Z`;

/** A rectangle from (x0, y0) to (x1, y1). */
const rect = (x0: number, y0: number, x1: number, y1: number): string => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;

/** A bar lying along x from x0 to x1, `h` high either side, its ends rounded off. */
const bar = (x0: number, x1: number, h: number): string =>
  `M${x0} 0Q${x0} ${-h} ${r2(x0 + h)} ${-h}H${r2(x1 - h)}Q${x1} ${-h} ${x1} 0Q${x1} ${h} ${r2(x1 - h)} ${h}H${r2(x0 + h)}Q${x0} ${h} ${x0} 0Z`;

// ── the flower field ────────────────────────────────────────────────────────

/** A blossom of `n` round petals about (cx, cy). */
function petals(cx: number, cy: number, n: number, reach: number, size: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    d += circle(r2(cx + Math.cos(a) * reach), r2(cy + Math.sin(a) * reach), size);
  }
  return d;
}

/**
 * A clump of small meadow flowers standing on the origin, about 30 wide: a
 * tuft of grass, stems, leaves, and heads in white, pale blue, pink and
 * yellow, each colour one shape. `seed` gives each clump its own mix.
 */
function clump(seed: number): Shape[] {
  const colours = ['fxWhite', 'fxCyan', 'fxPink', 'fxGold'] as const;
  const heads = ['', '', '', ''];
  let stems = '';
  let leaves = '';
  let hearts = '';
  let grass = 'M-16 1';
  for (let g = 0; g < 9; g++) {
    const x = -15 + g * 3.7;
    const tall = 2 + 2.6 * noise(g, seed + 9);
    grass += `L${r2(x + 1.2)} ${r2(-tall)}L${r2(x + 2.4)} 0`;
  }
  grass += 'L16 1Z';
  for (let i = 0; i < 6; i++) {
    const x = r2(-12.5 + i * 5 + (noise(i, seed) - 0.5) * 2.6);
    const tall = r2(7 + 8 * noise(i, seed + 1));
    const lean = r2((noise(i, seed + 4) - 0.5) * 3);
    const tx = r2(x + lean);
    stems += `M${x} 0Q${r2(x - 1 + lean * 0.3)} ${r2(-tall * 0.5)} ${tx} ${-tall}`;
    const side = i % 2 === 0 ? 1 : -1;
    leaves += `M${x} ${r2(-tall * 0.3)}Q${r2(x + 3.6 * side)} ${r2(-tall * 0.5)} ${r2(x + 4.6 * side)} ${r2(-tall * 0.3)}Q${r2(x + 2.4 * side)} ${r2(-tall * 0.16)} ${x} ${r2(-tall * 0.3)}Z`;
    const c = Math.floor(noise(i, seed + 2) * 4) % 4;
    heads[c] += petals(tx, -tall, 5, 1.8, 1.65);
    hearts += circle(tx, -tall, 1);
  }
  const shapes: Shape[] = [
    { d: grass, fill: 'fxGreen', stroke: 'outline', width: 0.4 },
    { d: stems, stroke: 'fxGreen', width: 1.1 },
    { d: leaves, fill: 'fxGreen', stroke: 'outline', width: 0.4 },
  ];
  for (let c = 0; c < 4; c++) {
    if (heads[c]) shapes.push({ d: heads[c] ?? '', fill: colours[c], stroke: 'outline', width: 0.45 });
  }
  shapes.push({ d: hearts, fill: 'fxOrange' });
  return shapes;
}

// The staff: a long dark-red shaft, gold fittings, a gold crescent holding a red jewel, a red ribbon.
const CRESCENT = 'M-9 -46A9.4 9.4 0 1 0 9 -46L6.4 -47.2A6.8 6.8 0 1 1 -6.4 -47.2Z';
const RIBBON = 'M0 -33.6C-3 -32 -6.6 -31 -9 -26L-7.4 -24.4L-5.6 -26.6C-4 -29.4 -2 -31.4 0 -32.4C2.2 -31.6 4.4 -30 5.8 -27.2L7.6 -25.6L8.8 -27.6C6.4 -31.4 3.4 -32.8 0 -33.6Z';

// ── stone ───────────────────────────────────────────────────────────────────

/** Cracks running down from the crown, in three stages, each holding the one before. */
const CRACK_1 = 'M0 -25.8L-1.6 -21L1.2 -18L-0.8 -14M-1.6 -21L-5.6 -19.4';
const CRACK_2 = CRACK_1 + 'M-0.8 -14L-3.6 -8.4L-1.4 -3M1.2 -18L6 -16.4L8.4 -11.6M-5.6 -19.4L-10 -20.6L-14.4 -17.4M6 -16.4L9.6 -20.6L13.6 -21';
const CRACK_3 =
  CRACK_2 +
  'M-1.4 -3L-4.4 3L-2 9L-5 15.6M8.4 -11.6L14 -8L19 -10.4M-14.4 -17.4L-19 -12L-22.6 -12.6M-2 9L4 13L7.6 19.4M14 -8L16.4 -2L21.6 2.4M-4.4 3L-12 6L-16 12.4M-19 -12L-20 -5L-24.4 -2';
/** The fine crazing all over a figure turned to stone: long branching lines, as on an old statue. */
const CRAZE =
  'M-24 -8L-19 -10L-16 -6L-11 -7M-16 -6L-17 -1M-22 9L-17 8L-15 12L-10 13M-15 12L-16 17M8 22L12 18L17 19L20 14M17 19L18 23' +
  'M20 -14L16 -12L17 -7L22 -5M17 -7L13 -4M-8 -23L-10 -19L-7 -16M4 -24L6 -20L10 -21';
/** Small chips and speckles on stone, in body coordinates. */
const SPECKLE =
  circle(-15, -14, 0.9) + circle(-6, -19, 0.7) + circle(12, -16, 0.8) + circle(18, -4, 0.9) + circle(-19, 6, 0.8) + circle(-8, 16, 0.9) + circle(9, 18, 0.7) + circle(16, 9, 0.8) + circle(3, -8, 0.6) + circle(-2, 20, 0.6);

// ── the sword world ─────────────────────────────────────────────────────────

/** A gear of `teeth` teeth: the rim's outer and inner radius. */
function gear(teeth: number, outer: number, inner: number): string {
  let d = '';
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [a - step * 0.5, inner],
      [a - step * 0.22, inner],
      [a - step * 0.16, outer],
      [a + step * 0.16, outer],
      [a + step * 0.22, inner],
    ];
    for (let j = 0; j < pts.length; j++) {
      const [t, r] = pts[j] as [number, number];
      d += `${i === 0 && j === 0 ? 'M' : 'L'}${r2(Math.cos(t) * r)} ${r2(Math.sin(t) * r)}`;
    }
  }
  return d + 'Z';
}
/** Holes between the spokes, wound against the rim so they cut through. */
function gearHoles(rim: number, hub: number, spokes: number): string {
  let d = '';
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * Math.PI * 2 + 0.2;
    const a1 = ((i + 1) / spokes) * Math.PI * 2 - 0.2;
    const p = (a: number, r: number): string => `${r2(Math.cos(a) * r)} ${r2(Math.sin(a) * r)}`;
    d += `M${p(a0, hub)}A${hub} ${hub} 0 0 1 ${p(a1, hub)}L${p(a1, rim)}A${rim} ${rim} 0 0 0 ${p(a0, rim)}Z`;
  }
  return d;
}
const GEAR = gear(16, 30, 25.6);
const GEAR_HOLES = gearHoles(21, 7.4, 6);

/** Hills with swords planted all over them, as dark silhouettes: from x0 to x1, `count` swords, the hill's crest at `top`. */
function hillSwords(x0: number, x1: number, count: number, top: number, sizeMin: number, sizeMax: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / count + 4 * (noise(i, seed) - 0.5);
    const base = top + 10 * (1 - Math.cos((x / (x1 - x0)) * Math.PI * 1.6)) * 0.5 + 2 * noise(i, seed + 2);
    const tall = sizeMin + (sizeMax - sizeMin) * noise(i, seed + 4);
    const lean = (noise(i, seed + 6) - 0.5) * 0.6;
    const tx = x + lean * tall;
    const ty = base - tall;
    const w = tall * 0.07;
    // A blade sunk in the hill, a crossguard, a grip.
    d += `M${r2(x - w)} ${r2(base)}L${r2(tx - w)} ${r2(ty)}L${r2(tx + w)} ${r2(ty)}L${r2(x + w)} ${r2(base)}Z`;
    d += `M${r2(tx - w * 4)} ${r2(ty + w)}H${r2(tx + w * 4)}V${r2(ty - w * 0.6)}H${r2(tx - w * 4)}Z`;
    d += `M${r2(tx - w * 0.8)} ${r2(ty)}V${r2(ty - tall * 0.22)}H${r2(tx + w * 0.8)}V${r2(ty)}Z`;
  }
  return d;
}
const FAR_HILL = 'M-160 26C-130 12 -100 0 -60 2C-26 -4 8 -8 40 -1C76 -6 104 -6 130 8C144 16 152 22 160 26Z';
const NEAR_HILL = 'M-150 26C-120 20 -96 15 -54 19C-26 16 0 17 28 15C70 20 110 16 150 26Z';

/** A coat's two long tails flaring out behind it, in body coordinates. Two drawings to flutter between. */
const MANTLE_A = 'M-20 -6C-28 4 -36 18 -46 30L-36 28L-30 34C-24 22 -18 12 -10 6ZM20 -6C28 4 34 16 40 28L32 26L26 32C22 20 16 12 10 6Z';
const MANTLE_B = 'M-20 -6C-30 6 -40 16 -50 26L-40 26L-34 31C-26 20 -18 12 -10 6ZM20 -6C30 6 38 14 46 24L36 24L30 30C24 20 16 12 10 6Z';

// ── light and strokes ───────────────────────────────────────────────────────

/** A stroke of light 40 long, centred on the origin and tapered at both ends; stretch it with `sx`. */
const STROKE_OUT = 'M-21 0Q-10 -5 0 -5.4Q10 -5 21 0Q10 5 0 5.4Q-10 5 -21 0Z';
const STROKE_MID = 'M-20 0Q-10 -2.4 0 -2.6Q10 -2.4 20 0Q10 2.4 0 2.6Q-10 2.4 -20 0Z';
const STROKE_CORE = 'M-18 0Q0 -0.8 18 0Q0 0.8 -18 0Z';

// ── threads ─────────────────────────────────────────────────────────────────

/** Part of an ellipse tilted by `deg`, from angle a0 to a1 (radians, round its own centre). */
function arc(rx: number, ry: number, deg: number, a0: number, a1: number, steps = 10): string {
  const t = (deg * Math.PI) / 180;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    d += `${i === 0 ? 'M' : 'L'}${r2(x * Math.cos(t) - y * Math.sin(t))} ${r2(x * Math.sin(t) + y * Math.cos(t))}`;
  }
  return d;
}
const THREADS_A = arc(36, 12, -18, 0.3, 2.9) + arc(33, 14, 24, 3.4, 5.9) + arc(30, 9, 62, 0.8, 3.2) + arc(38, 16, -50, 3.6, 6);
const THREADS_B = arc(35, 13, 12, 3.3, 5.8) + arc(31, 10, -30, 0.2, 2.6) + arc(37, 15, 70, 3.8, 6.1) + arc(29, 12, -64, 0.6, 2.8);

/** Thin wedges bursting out from the middle to well past the edges, uneven like hand-cut paper. */
function sunburstRays(count: number, from: number, to: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (noise(i, seed) - 0.5) * 0.12;
    // Only the rays that run above the ground line (which is 26 below the middle).
    if (Math.sin(a) * to > 22) continue;
    const half = 0.03 + 0.05 * noise(i, seed + 2);
    const start = from + 10 * noise(i, seed + 6);
    d +=
      `M${r2(Math.cos(a) * start)} ${r2(Math.sin(a) * start)}` +
      `L${r2(Math.cos(a - half) * to)} ${r2(Math.sin(a - half) * to)}` +
      `L${r2(Math.cos(a + half) * to)} ${r2(Math.sin(a + half) * to)}Z`;
  }
  return d;
}

/**
 * The band, in body coordinates: it wraps the body round its waist, high at the sides and curving
 * down across the front as a band round a ball does, passing just under the mouth.
 */
const BAND = 'M-25.9 2Q0 26 25.9 2L23.8 11Q0 34 -23.8 11Z';
const BAND_EDGES = 'M-25.9 2Q0 26 25.9 2M23.8 11Q0 34 -23.8 11';
/** Its mark: an almond eye with a jagged brow over it. */
const MARK_EYE = 'M-4.4 19Q0 15.8 4.4 19Q0 22 -4.4 19Z';
const MARK_BROW = 'M-5.2 16.6L-2.6 15.2L0 16.2L2.6 15.2L5.2 16.6L2.6 16.2L0 17.2L-2.6 16.2Z';
/** Two short spikes standing up off the band at its sides, like epaulettes. */
const BAND_SPIKES = 'M-25 3L-30.6 -5L-22 1ZM25 3L30.6 -5L22 1Z';

/**
 * A giant pair of shears, held at the origin by its two finger loops, the blades running right, crossed
 * at a pivot and opened a little. Each blade runs from its loop through the pivot to its point.
 */
const SHEAR_UPPER = 'M0 -6.4L12 -2.2L50 4.8Q60 6.8 70 9.6Q58 10.4 46 9.4L11.4 2.4L-0.6 -2.6Z';
const SHEAR_LOWER = 'M0 6.4L12 2.2L50 -4.8Q60 -6.8 70 -9.6Q58 -10.4 46 -9.4L11.4 -2.4L-0.6 2.6Z';
const SHEAR_EDGES = 'M14 -1.4L50 -6Q60 -7.6 69 -9.4M14 1.4L50 6Q60 7.6 69 9.4';
const SHEAR_LOOPS = circle(-5, -7, 6) + hole(-5, -7, 3.4) + circle(-5, 7, 6) + hole(-5, 7, 3.4);

const sprites = {
  // ── the flower field ──
  /** A long staff, held at the origin: dark-red shaft, gold crescent cradling a red jewel, a red ribbon at its neck. */
  p16Staff: [
    { d: rect(-2, -34, 2, 30), fill: 'fxRed', stroke: 'outline', width: O },
    { d: rect(-0.4, -33, 2, 29), fill: 'fxBlack', opacity: 0.35 },
    { d: 'M-1 -32V27', stroke: 'fxWhite', width: 0.8, opacity: 0.45 },
    { d: rect(-2.7, -36.6, 2.7, -32.2) + rect(-2.6, 25, 2.6, 30.6) + rect(-2.4, -4, 2.4, -1.6), fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: RIBBON, fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: CRESCENT, fill: 'fxGold', stroke: 'outline', width: 1.3 },
    { d: 'M-7.6 -44A8 8 0 0 0 -2 -37.8', stroke: 'fxWhite', width: 0.9, opacity: 0.7 },
    { d: circle(0, -44.4, 4.4), fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: circle(0.8, -43.6, 2.6), fill: 'fxBlack', opacity: 0.25 },
    { d: circle(-1.4, -45.8, 1.2), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** The jewel lit from within, laid over the staff's head. */
  p16JewelGlow: [
    { d: circle(0, -44.4, 20), fill: 'softRed' },
    { d: circle(0, -44.4, 8), fill: 'glowRed' },
    { d: circle(0, -44.4, 3), fill: 'glowWhite' },
  ],
  /** Clumps of meadow flowers standing on the origin, about 30 wide. Grow them from scale 0. */
  p16ClumpA: clump(1),
  p16ClumpB: clump(7),
  p16ClumpC: clump(13),
  p16ClumpD: clump(21),
  /** The green of the meadow spreading along the ground: a soft carpet 200 wide; stretch it with `sx`. */
  p16Meadow: [
    { d: ellipse(0, -3, 100, 8), fill: 'softGreen' },
    { d: ellipse(0, -1, 90, 3), fill: 'softGreen' },
  ],
  /** The light running out along the ground ahead of the blooming: a soft gold seam and sparkles. */
  p16BloomFront: [
    { d: ellipse(0, -5, 26, 6), fill: 'softGold' },
    { d: ellipse(0, -2.4, 13, 2.4), fill: 'glowWhite' },
    { d: star(4, 4, 0.9, -90, -6, -7) + star(4, 3, 0.7, -90, 6, -12) + star(4, 2.4, 0.6, -90, 1, -18), fill: 'fxWhite', stroke: 'fxGold', width: 0.5 },
  ],
  /** A ring of soft light on the ground where the staff touched it, seen edge on. */
  p16MagicRing: [
    { d: ellipse(0, -4, 40, 4), fill: 'softGreen' },
    { d: ellipse(0, -4, 40, 3.6) + ellipse(0, -4, 30, 2.6), stroke: 'fxWhite', width: 0.9, opacity: 0.8 },
    { d: 'M-35 -5.8L-33 -6.8M-20 -7.2L-19 -8.4M0 -7.6L0 -9M20 -7.2L19 -8.4M35 -5.8L33 -6.8', stroke: 'fxWhite', width: 0.9, opacity: 0.8 },
  ],
  /** A drifting petal, pink, white and pale blue. */
  p16Petal: [{ d: 'M0 -2.6Q2.4 -0.4 0 2.6Q-2.4 -0.4 0 -2.6Z', fill: 'fxPink', stroke: 'outline', width: 0.5 }],
  p16PetalW: [{ d: 'M0 -2.6Q2.4 -0.4 0 2.6Q-2.4 -0.4 0 -2.6Z', fill: 'fxWhite', stroke: 'outline', width: 0.5 }],
  p16PetalB: [{ d: 'M0 -2.6Q2.4 -0.4 0 2.6Q-2.4 -0.4 0 -2.6Z', fill: 'fxCyan', stroke: 'outline', width: 0.5 }],
  /** An autumn leaf, falling while the years go by. */
  p16Leaf: [
    { d: 'M0 -3.6Q3.6 -1 0 3.6Q-3.6 -1 0 -3.6Z', fill: 'fxOrange', stroke: 'outline', width: 0.8 },
    { d: 'M0 -2.6V2.8', stroke: 'fxBrown', width: 0.6 },
  ],

  // ── stone ──
  /** A wall of green light, lying along x: turn it upright with rot 90. 260 long. */
  p16GreenWall: [
    { d: bar(-130, 130, 46), fill: 'softGreen' },
    { d: bar(-128, 128, 16), fill: 'beamGreen', opacity: 0.85 },
    { d: bar(-124, 124, 3.6), fill: 'glowWhite', opacity: 0.85 },
  ],
  /** Stone grain and crazing laid over the body, in body coordinates. */
  p16StoneSkin: [
    { d: SPECKLE, fill: 'outline', opacity: 0.35 },
    { d: CRAZE, stroke: 'fxWhite', width: 1.6, opacity: 0.35 },
    { d: CRAZE, stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: 'M-20 -12Q-14 -21 -4 -23.4', stroke: 'fxWhite', width: 1.4, opacity: 0.35 },
  ],
  /** The cracks, spreading from the crown: dark, with a pale lip along one side so they read on any colour. */
  p16Crack1: [
    { d: CRACK_1, stroke: 'fxWhite', width: 2.8, opacity: 0.55 },
    { d: CRACK_1, stroke: 'outline', width: 1.5 },
  ],
  p16Crack2: [
    { d: CRACK_2, stroke: 'fxWhite', width: 2.8, opacity: 0.55 },
    { d: CRACK_2, stroke: 'outline', width: 1.5 },
  ],
  p16Crack3: [
    { d: CRACK_3, stroke: 'softWhite', width: 5 },
    { d: CRACK_3, stroke: 'fxWhite', width: 2.8, opacity: 0.6 },
    { d: CRACK_3, stroke: 'outline', width: 1.6 },
    { d: circle(0, -25.6, 1.4), fill: 'outline' },
  ],
  /** The scars the cracks leave: thin lines down the brow and round one eye, in body coordinates. */
  p16Scars: [{ d: 'M-3 -22L-4.6 -17.4L-3.4 -14L-5 -11M5 -22.4L6.6 -18L5.4 -14.6M-4.6 -17.4L-8 -16M14.6 -11L16.4 -7.6L15.4 -4', stroke: 'outline', width: 1.1, opacity: 0.6 }],
  /** Moss creeping up from the ground, on either side of the body. */
  p16MossL: [
    { d: 'M0 0C-2 -5 1 -9 5 -8C6 -12 11 -12 12 -8C15 -9 17 -5 15 0Z', fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: 'M2 -2C3 -5 6 -6 8 -4C10 -7 13 -6 13 -2Z', fill: 'outline', opacity: 0.2 },
    { d: circle(4, -4, 0.8) + circle(10, -6, 0.7) + circle(13, -2, 0.6), fill: 'fxWhite', opacity: 0.5 },
    { d: 'M6 -8Q4 -14 7 -18M7 -18Q10 -17 9 -14', stroke: 'fxGreen', width: 1.2 },
  ],
  p16MossR: [
    { d: 'M0 0C2 -4 -1 -8 -5 -7C-7 -11 -12 -10 -12 -6C-15 -6 -16 -2 -14 0Z', fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: circle(-5, -3, 0.8) + circle(-10, -4, 0.7), fill: 'fxWhite', opacity: 0.5 },
  ],
  /** Long grass growing up round its feet over the years, standing on the origin, 90 wide. */
  p16Grass: [
    { d: 'M-45 2C-40 -6 -38 -14 -36 -18C-35 -10 -33 -4 -31 0C-28 -8 -25 -16 -22 -20C-21 -10 -20 -4 -18 0C-15 -6 -13 -10 -10 -12C-10 -6 -9 -2 -8 0L8 0C9 -4 10 -9 12 -13C13 -8 14 -4 16 0C18 -8 21 -16 25 -19C25 -11 26 -5 28 0C31 -6 34 -12 38 -15C38 -8 39 -3 45 2Z', fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: 'M-36 -12L-34 -3M-22 -14L-20 -3M25 -13L26 -3M38 -10L37 -2', stroke: 'outline', width: 0.8, opacity: 0.35 },
  ],
  /** A sprout that grows on its crown while it stands as stone. */
  p16Sprout: [
    { d: 'M0 0Q-1 -4 0 -8', stroke: 'fxGreen', width: 1.4 },
    { d: 'M0 -6Q-5 -9 -6 -5Q-3 -3.4 0 -6ZM0 -7.4Q4 -11.6 6.4 -8Q3.6 -5.6 0 -7.4Z', fill: 'fxGreen', stroke: 'outline', width: 0.8 },
  ],
  /** A sun and a moon for the days and nights going by. */
  p16Sun: [
    { d: circle(0, 0, 30), fill: 'softGold' },
    { d: circle(0, 0, 13), fill: 'glowGold' },
    { d: circle(0, 0, 8), fill: 'fxGold', stroke: 'fxOrange', width: 1 },
    { d: circle(-1.4, -1.4, 4.6), fill: 'glowWhite' },
  ],
  p16Moon: [
    { d: circle(0, 0, 22), fill: 'softWhite', opacity: 0.6 },
    { d: 'M2 -8.8A9 9 0 1 0 2 8.8A11 11 0 0 1 2 -8.8Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: circle(-5, -2, 1.1) + circle(-4, 4, 0.8), fill: 'fxGrey', opacity: 0.7 },
  ],
  /** The night: a dark sky over the whole scene, with stars, faded in and out as the days go. */
  p16Night: [
    { d: ellipse(0, -80, 190, 110), fill: 'softBlack', opacity: 0.75 },
    { d: ellipse(0, -90, 160, 90), fill: 'softBlue', opacity: 0.25 },
    { d: circle(-80, -90, 1.2) + circle(-40, -120, 0.9) + circle(50, -100, 1.2) + circle(96, -70, 0.9) + circle(-110, -40, 0.9) + circle(12, -140, 0.9) + circle(130, -120, 1) + circle(-140, -110, 1.1) + circle(70, -150, 0.8), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A chunk of the stone shell, flying off. */
  p16Shard: [
    { d: 'M-4.4 -1.4L-1.4 -4.6L3.8 -3.2L4.6 1.4L0.6 4.2L-3.6 3Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: 'M-3.6 3L0.6 4.2L4.6 1.4L1 1Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-1.4 -3.4L3 -2.4', stroke: 'fxWhite', width: 0.9, opacity: 0.7 },
  ],
  /** A big curved slab of the shell. */
  p16Slab: [
    { d: 'M-10 -3Q0 -8 10 -3L8 3L4 1.6L1 4L-3 2L-7 4Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M-7 4L-3 2L1 4L4 1.6L8 3L9 0Q0 -2 -9 0Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-7 -3.4Q0 -6.6 7 -3.6', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],
  /** One last piece of shell left on its crown like a cap, centred on its own origin: place it 24 above the body's centre. */
  p16ShellCap: [
    { d: 'M-12 1.4Q0 -5.4 12 1.4L9 4L6 2L3 4.6L0 2.4L-3 5L-6 2.6L-9 4.4Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M-7 -0.4Q0 -3.2 6 -0.6', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],

  // ── the sword world ──
  /** A dusk sky over a wasteland of swords: amber, burnt red up high, a hazy sun low on the horizon, far hills bristling with blades. */
  p16DuskSky: [
    // Kept close round the stage: every glow fades to nothing at its edge, and none reaches far below the ground line.
    { d: ellipse(0, -70, 170, 100), fill: 'softOrange' },
    { d: ellipse(0, -50, 125, 74), fill: 'softOrange' },
    { d: ellipse(0, -140, 150, 70), fill: 'softRed' },
    { d: ellipse(30, 8, 130, 20), fill: 'softGold' },
    { d: circle(30, -6, 18), fill: 'glowWhite', opacity: 0.6 },
    { d: 'M-130 -70Q-96 -76 -56 -72Q-96 -66 -130 -70ZM-16 -96Q30 -102 90 -94Q30 -88 -16 -96ZM44 -40Q80 -45 130 -40Q80 -36 44 -40Z', fill: 'fxBrown', opacity: 0.35 },
    { d: FAR_HILL, fill: 'fxBrown', opacity: 0.7 },
    { d: hillSwords(-130, 130, 30, -2, 8, 14, 3), fill: 'fxBrown' },
    { d: hillSwords(-130, 130, 30, -2, 8, 14, 3), fill: 'outline', opacity: 0.45 },
    { d: NEAR_HILL, fill: 'fxBrown' },
    { d: NEAR_HILL, fill: 'fxRed', opacity: 0.25 },
    { d: hillSwords(-130, 130, 18, 19, 12, 20, 11), fill: 'outline', opacity: 0.7 },
    { d: ellipse(0, 25, 140, 2.4), fill: 'softGold' },
  ],
  /** A great bronze gear in the sky, its spokes cut through. Turn it slowly with `rot`. */
  p16Gear: [
    { d: circle(0, 0, 40), fill: 'softGold', opacity: 0.5 },
    { d: GEAR + GEAR_HOLES, fill: 'fxBrown', stroke: 'outline', width: 1.4, opacity: 0.8 },
    { d: GEAR + GEAR_HOLES, fill: 'fxGold', opacity: 0.25 },
    { d: circle(0, 0, 23.4), stroke: 'fxGold', width: 1, opacity: 0.5 },
    { d: circle(0, 0, 4.4), fill: 'fxGold', stroke: 'outline', width: 1, opacity: 0.85 },
  ],
  /** A coat's long red tails behind it, flaring in the wind; two to flutter between. In body coordinates. */
  p16MantleA: [
    { d: MANTLE_A, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-36 28L-30 34L-28 30ZM32 26L26 32L28 28Z', fill: 'fxBlack', opacity: 0.4 },
    { d: 'M-22 2C-28 12 -34 20 -40 28M22 2C27 12 32 20 36 26', stroke: 'fxWhite', width: 1, opacity: 0.35 },
  ],
  p16MantleB: [
    { d: MANTLE_B, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-40 26L-34 31L-32 28ZM36 24L30 30L32 26Z', fill: 'fxBlack', opacity: 0.4 },
    { d: 'M-22 2C-30 12 -38 20 -44 26M22 2C30 12 36 18 40 24', stroke: 'fxWhite', width: 1, opacity: 0.35 },
  ],
  /** Fire running along the ground: tongues of light, white-hot at the root; 30 long, standing on the origin. */
  p16FireRun: [
    { d: ellipse(0, -9, 22, 9), fill: 'softOrange' },
    { d: 'M-15 0C-14 -6 -11 -9 -10 -15C-7 -10 -6 -7 -4 -9C-3 -14 -1 -18 0 -24C2 -17 4 -12 6 -10C7 -13 9 -14 10 -18C12 -11 14 -6 15 0Z', fill: 'glowOrange' },
    { d: 'M-10 0C-9 -4 -7 -6 -6 -9C-4 -6 -2 -5 0 -12C2 -6 4 -5 6 -8C7 -5 8 -3 10 0Z', fill: 'glowGold' },
    { d: ellipse(0, -1.6, 12, 1.8), fill: 'glowWhite' },
  ],
  /** A plain straight sword: grey blade, dark crossguard and grip, a gold pommel. */
  p16Sword: [
    { d: 'M5.4 -2.4L36 -2.4L42 0L36 2.4L5.4 2.4Z', fill: 'metal', stroke: 'outline', width: 1.4 },
    { d: 'M6 0.2L37 0.2L41 0L36 2.4L5.4 2.4Z', fill: 'metalShade', opacity: 0.8 },
    { d: 'M7 -1.2H35', stroke: 'fxWhite', width: 0.7, opacity: 0.85 },
    { d: rect(3.2, -6.6, 5.8, 6.6), fill: 'fxGrey', stroke: 'outline', width: 1.1 },
    { d: rect(-5.4, -1.7, 3.2, 1.7), fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: circle(-6.6, 0, 2), fill: 'fxGold', stroke: 'outline', width: 0.9 },
  ],
  /** The streak a falling sword leaves: a bar of white light, 60 long, its head at the origin, trailing back along -x. */
  p16FallStreak: [
    { d: 'M0 -5L-60 -1.4V1.4L0 5Z', fill: 'softOrange' },
    { d: 'M0 -2.4L-56 -0.4V0.4L0 2.4Z', fill: 'beamWhite' },
  ],

  // ── the sword of light ──
  /** A broad silver blade with a gold fuller, gold crossguard swept up at the tips, a blue grip, a gold pommel. */
  p16HolySword: [
    { d: 'M6 -3.4L42 -3.4L50 0L42 3.4L6 3.4Z', fill: 'metal', stroke: 'outline', width: 1.5 },
    { d: 'M6 0.2L43 0.2L49 0L42 3.4L6 3.4Z', fill: 'metalShade', opacity: 0.7 },
    { d: 'M9 0H40', stroke: 'fxGold', width: 1.2, opacity: 0.9 },
    { d: 'M8 -2H40', stroke: 'fxWhite', width: 0.8, opacity: 0.85 },
    { d: 'M3.6 -8.6Q6.6 -6.6 6.6 -2.8L6.6 2.8Q6.6 6.6 3.6 8.6L2.2 6.8Q4 3.4 4 0Q4 -3.4 2.2 -6.8Z', fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: rect(-6.4, -2, 2.6, 2), fill: 'fxBlue', stroke: 'outline', width: 1 },
    { d: 'M-4 -2V2M-1 -2V2', stroke: 'fxGold', width: 0.7 },
    { d: circle(-8, 0, 2.3), fill: 'fxGold', stroke: 'outline', width: 0.9 },
  ],
  /** Light pouring off the blade, from the guard to past the point. */
  p16BladeLight: [
    { d: 'M0 0C8 -14 44 -16 64 0C44 16 8 14 0 0Z', fill: 'softGold' },
    { d: bar(4, 56, 6), fill: 'beamGold' },
    { d: bar(8, 50, 1.6), fill: 'fxWhite' },
  ],
  /** A pillar of golden light rising from the origin along +x, 260 long: lay it along the raised blade. */
  p16LightPillar: [
    { d: 'M0 -4C40 -26 200 -30 260 -26V26C200 30 40 26 0 4Z', fill: 'softGold' },
    { d: 'M0 -2C40 -13 200 -15 260 -14V14C200 15 40 13 0 2Z', fill: 'beamGold' },
    { d: 'M0 -0.6C40 -3.4 200 -4 260 -2Q262 0 260 2C200 4 40 3.4 0 0.6Z', fill: 'glowWhite', opacity: 0.9 },
    { d: 'M20 -12L50 -14M90 13L130 15M160 -15L200 -16M220 14L250 15', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
  ],
  /** A mote of golden light, drifting up into the blade. */
  p16Mote: [
    { d: circle(0, 0, 4.4), fill: 'softGold' },
    { d: circle(0, 0, 1.8), fill: 'glowWhite' },
  ],
  /** Gold light on the ground round its feet. */
  p16GroundGold: [{ d: ellipse(0, -3, 90, 8), fill: 'softGold' }],
  /**
   * The wave of golden light, lying on the ground from the origin out along
   * +x, 100 long and towering higher towards its head; stretch it with `sx`.
   */
  p16GoldWave: [
    { d: 'M0 2C10 -10 40 -40 100 -62V5C60 6 20 5 0 2Z', fill: 'softGold' },
    { d: 'M0 1C14 -6 46 -28 100 -44V3C60 4 20 3 0 1Z', fill: 'glowGold' },
    { d: 'M4 0C20 -4 50 -16 100 -24V2C60 4 24 4 4 0Z', fill: 'beamWhite' },
    { d: 'M20 -6L60 -22M36 2L90 -6M54 -24L96 -40', stroke: 'fxWhite', width: 1.4, opacity: 0.6 },
  ],
  /** The wave's head where it meets what it hits: a blaze of white-gold. */
  p16GoldHead: [
    { d: ellipse(0, -34, 46, 42), fill: 'softGold' },
    { d: ellipse(0, -26, 26, 29), fill: 'glowGold' },
    { d: ellipse(0, -17, 13, 18), fill: 'glowWhite' },
  ],
  /** A far rock spire standing on the ground at the origin: the target. */
  p16Crag: [
    { d: 'M-24 0L-20 -20L-14 -26L-12 -44L-4 -60L4 -56L10 -40L16 -34L20 -16L26 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M4 -56L10 -40L16 -34L20 -16L26 0L10 0L8 -20L4 -36Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-12 -44L-8 -36L-10 -28M-20 -20L-14 -14M6 -26L2 -18L5 -8', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-4 -60L-11 -45M-14 -26L-19 -19', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
  ],
  /** What is left of it: a scorched hollow, its rim still glowing. */
  p16Crater: [
    { d: ellipse(0, -3, 54, 7), fill: 'softOrange' },
    { d: ellipse(0, -0.6, 36, 2.6), fill: 'fxBlack', opacity: 0.6 },
    // A light-paint stroke: two invisible specks widen its box so the line sits inside its gradient, not on the faded edge.
    { d: 'M-36 1Q0 -6 36 1M-72 -8h0.01v0.01h-0.01ZM72 4h0.01v0.01h-0.01Z', stroke: 'glowGold', width: 2.4 },
  ],

  // ── the dual-blade flurry ──
  /** A pale, glassy blue blade: a straight double edge, faceted, a pale guard. */
  p16PaleBlade: [
    { d: 'M7 -2.8L42 -2.8L49 0L42 2.8L7 2.8Z', fill: 'fxCyan', stroke: 'outline', width: O },
    { d: 'M7 0L44 0L49 0L42 2.8L7 2.8Z', fill: 'fxBlue', opacity: 0.35 },
    { d: 'M9 -1.4H40M20 1.4H30', stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
    { d: rect(4.6, -6.4, 7, 6.4), fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: rect(-6.4, -1.8, 4.6, 1.8), fill: 'fxBlue', stroke: 'outline', width: 1 },
    { d: circle(-7.4, 0, 1.7), fill: 'fxCyan', stroke: 'outline', width: 0.8 },
  ],
  /** The same blade in black, with a pale edge and a pale rim so it shows on a dark page. */
  p16DarkBlade: [
    { d: 'M7 -2.8L42 -2.8L49 0L42 2.8L7 2.8Z', fill: 'fxBlack', stroke: 'fxGrey', width: O },
    { d: 'M8 1.5H42L47 0', stroke: 'fxWhite', width: 0.9, opacity: 0.85 },
    { d: 'M9 -0.6H40', stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
    { d: rect(4.6, -6.4, 7, 6.4), fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
    { d: rect(-6.4, -1.8, 4.6, 1.8), fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: circle(-7.4, 0, 1.7), fill: 'fxGrey', stroke: 'outline', width: 0.8 },
  ],
  /** The skill's light along a blade, laid over it. */
  p16BladeGlow: [
    { d: 'M2 0C10 -12 40 -12 56 0C40 12 10 12 2 0Z', fill: 'softCyan' },
    { d: bar(8, 50, 3.6), fill: 'beamCyan', opacity: 0.85 },
  ],
  /** Strokes of light left hanging in the air, 40 long and centred; stretch with `sx`. Blue for one blade, white-cyan for the other. */
  p16StrokeBlue: [
    { d: STROKE_OUT, fill: 'softBlue' },
    { d: STROKE_MID, fill: 'beamCyan' },
    { d: STROKE_CORE, fill: 'fxWhite' },
  ],
  p16StrokeCyan: [
    { d: STROKE_OUT, fill: 'softCyan' },
    { d: STROKE_MID, fill: 'beamWhite' },
    { d: STROKE_CORE, fill: 'fxWhite' },
  ],
  /** A glassy shard of something that has burst into light: two kinds. */
  p16Poly: [
    { d: 'M-4 -3L5 -4L1 5Z', fill: 'glowCyan' },
    { d: 'M-4 -3L5 -4L1 5Z', stroke: 'fxWhite', width: 0.5, opacity: 0.8 },
  ],
  p16PolyB: [
    { d: 'M-3 -4L4 -2L3 4L-4 2Z', fill: 'glowBlue' },
    { d: 'M-3 -4L4 -2L3 4L-4 2Z', stroke: 'fxCyan', width: 0.5, opacity: 0.8 },
  ],
  /** A floating menu: a pale glass panel with a column of round buttons beside it. */
  p16Menu: [
    { d: circle(-24, -16, 5) + circle(-24, -4, 5) + circle(-24, 8, 5) + circle(-24, 20, 5), fill: 'softCyan' },
    { d: circle(-24, -16, 4) + circle(-24, -4, 4) + circle(-24, 8, 4) + circle(-24, 20, 4), fill: 'paper', stroke: 'fxCyan', width: 1.1, opacity: 0.92 },
    { d: circle(-24, -16, 1.6) + circle(-24, -4, 1.6) + circle(-24, 8, 1.6) + circle(-24, 20, 1.6), fill: 'fxCyan' },
    { d: 'M-15 -20H15Q17 -20 17 -18V18Q17 20 15 20H-15Q-17 20 -17 18V-18Q-17 -20 -15 -20Z', fill: 'paper', stroke: 'fxCyan', width: 1.2, opacity: 0.85 },
    { d: 'M-17 -13H17', stroke: 'fxCyan', width: 1.4 },
    { d: rect(-13, -18, 2, -15.4), fill: 'fxCyan', opacity: 0.8 },
    { d: 'M-12 -6H12M-12 1H9M-12 8H11M-12 15H6', stroke: 'outline', width: 1.4, opacity: 0.45 },
  ],

  // ── the thread transformation ──
  /** A red field split by black diagonals: the whirl. */
  p16RedField: [
    // Kept close round it and above the ground: the glows fade out at every edge, the black slashes stay inside them.
    { d: ellipse(0, -36, 120, 66), fill: 'softRed' },
    { d: ellipse(0, -28, 86, 52), fill: 'softRed' },
    { d: ellipse(0, -8, 52, 34), fill: 'softWhite', opacity: 0.85 },
    { d: 'M-104 -30L-34 -96L-24 -86ZM98 -40L40 10L52 2ZM-80 12L30 -100L42 -90Z', fill: 'fxBlack', opacity: 0.7 },
    { d: 'M-70 -88L-104 -52L-94 -56ZM84 -90L52 -58L62 -62Z', fill: 'fxBlack', opacity: 0.55 },
  ],
  /** The frozen frame: near-black, with thin red rays bursting from the middle. */
  p16FreezeField: [
    // Kept close round it and above the ground: no ray points down through the ground line.
    { d: ellipse(0, -40, 140, 76), fill: 'softBlack' },
    { d: ellipse(0, -34, 104, 60), fill: 'softBlack' },
    { d: sunburstRays(26, 30, 100, 11), fill: 'softRed' },
    { d: sunburstRays(26, 30, 100, 11), fill: 'softRed', opacity: 0.6 },
    { d: ellipse(0, -8, 60, 34), fill: 'softRed' },
    { d: ellipse(0, 24, 100, 2.6), fill: 'softRed' },
  ],
  /** Red threads whipping round in a blur, lit from within; flick between the two. */
  p16ThreadsA: [
    { d: THREADS_A, stroke: 'fxRed', width: 8, opacity: 0.3 },
    { d: THREADS_A, stroke: 'outline', width: 3.4 },
    { d: THREADS_A, stroke: 'fxRed', width: 2.4 },
    { d: THREADS_A, stroke: 'fxPink', width: 1.1, opacity: 0.8 },
    { d: THREADS_A, stroke: 'fxWhite', width: 0.5 },
  ],
  p16ThreadsB: [
    { d: THREADS_B, stroke: 'fxRed', width: 8, opacity: 0.3 },
    { d: THREADS_B, stroke: 'outline', width: 3.4 },
    { d: THREADS_B, stroke: 'fxRed', width: 2.4 },
    { d: THREADS_B, stroke: 'fxPink', width: 1.1, opacity: 0.8 },
    { d: THREADS_B, stroke: 'fxWhite', width: 0.5 },
  ],
  /** A four-pointed star of light that bursts and is gone. */
  p16Flare: [
    { d: circle(0, 0, 8), fill: 'glowRed' },
    { d: star(4, 13, 1.4), fill: 'fxWhite', stroke: 'fxRed', width: 0.7 },
    { d: star(4, 5.5, 1.1, -45), fill: 'fxWhite', opacity: 0.85 },
  ],
  /** The band it ends up in, in body coordinates: black, red-edged, spikes at its shoulders, an eye-shaped mark of its own. */
  p16Band: [
    { d: BAND_SPIKES, fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: BAND, fill: 'fxBlack' },
    { d: BAND_EDGES, stroke: 'fxRed', width: 2 },
    { d: BAND, stroke: 'outline', width: 1.2 },
    { d: MARK_BROW, fill: 'fxRed', stroke: 'outline', width: 0.6 },
    { d: MARK_EYE, fill: 'fxWhite', stroke: 'outline', width: 0.9 },
    { d: circle(0, 19, 1.6), fill: 'fxRed' },
    { d: circle(0, 19, 0.7), fill: 'fxBlack' },
  ],
  /** A giant pair of red shears: two crossed blades on a gold pivot, two black finger loops at the grip. */
  p16Shear: [
    { d: 'M0 0C16 -16 54 -16 74 0C54 16 16 16 0 0Z', fill: 'softRed' },
    { d: SHEAR_LOWER, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M12 2.2L50 -4.8Q60 -6.8 70 -9.6L46 -6L11.4 -0.4Z', fill: 'fxBlack', opacity: 0.35 },
    { d: SHEAR_UPPER, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M12 -2.2L50 4.8Q60 6.8 70 9.6L46 6.2L11.4 0.4Z', fill: 'fxBlack', opacity: 0.2 },
    { d: SHEAR_EDGES, stroke: 'fxWhite', width: 1, opacity: 0.85 },
    { d: SHEAR_LOOPS, fill: 'fxBlack', stroke: 'fxRed', width: 1.3 },
    { d: circle(-5, -7, 6) + circle(-5, 7, 6), stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: circle(12, 0, 2.4), fill: 'fxGold', stroke: 'outline', width: 0.8 },
    { d: circle(11.4, -0.6, 0.8), fill: 'fxWhite', opacity: 0.8 },
  ],
  /** A small red tab with a ring, pulled to set it off. */
  p16Tab: [
    { d: 'M-2 -3H2L3 3H-3Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: circle(0, -5.4, 2.6) + hole(0, -5.4, 1.4), fill: 'fxGold', stroke: 'outline', width: 0.8 },
  ],
  /** A gush of red light. */
  p16RedRays: [
    { d: circle(0, 0, 26), fill: 'softRed' },
    { d: star(10, 22, 6), fill: 'glowRed' },
    { d: star(10, 14, 4, -72), fill: 'glowWhite' },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
