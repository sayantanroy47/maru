/**
 * Sprite pack for the superpowers in ../../superpowers/journeys-and-mountain-roads.ts: journeys and a mountain road. A silent
 * shadowy guest offering gold, a broom flight by moonlight with a cat and a
 * radio, a ramshackle walking house on bird legs, a run along the backs of
 * fish-shaped storm waves, a digital giant crowned with stolen icons, and a
 * little white-and-black hatchback with a paper cup of water in its holder.
 *
 * Every name here starts with `p21`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; several sub-paths share one `d` where a
 * drawing needs more detail. Anything dark has a light edge, so it still
 * reads on the dark theme.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, O, r2, spritePack, star } from '../../shape-kit';

// ── helpers, run once at load ────────────────────────────────────────────────

/** A rectangle with rounded corners. */
function rounded(x0: number, y0: number, x1: number, y1: number, r: number): string {
  return (
    `M${r2(x0 + r)} ${y0}H${r2(x1 - r)}Q${x1} ${y0} ${x1} ${r2(y0 + r)}V${r2(y1 - r)}Q${x1} ${y1} ${r2(x1 - r)} ${y1}` +
    `H${r2(x0 + r)}Q${x0} ${y1} ${x0} ${r2(y1 - r)}V${r2(y0 + r)}Q${x0} ${y0} ${r2(x0 + r)} ${y0}Z`
  );
}

/** A lumpy gold nugget at (x, y), `s` its size. */
function nugget(x: number, y: number, s: number, turn: number): string {
  const pts: readonly (readonly [number, number])[] = [
    [-3.8, 1.4],
    [-3, -1.8],
    [-0.6, -3.4],
    [2.6, -2.6],
    [3.8, 0.4],
    [2.4, 2.8],
    [-1, 3.2],
  ];
  const c = Math.cos(turn);
  const sn = Math.sin(turn);
  let d = '';
  pts.forEach(([px, py], i) => {
    const rx = (px * c - py * sn) * s + x;
    const ry = (px * sn + py * c) * s + y;
    d += `${i === 0 ? 'M' : 'L'}${r2(rx)} ${r2(ry)}`;
  });
  return d + 'Z';
}

/** A heap of nuggets, as one path, and the glints on them. */
function pile(spots: readonly (readonly [number, number, number])[]): { body: string; shade: string; glint: string } {
  let body = '';
  let shade = '';
  let glint = '';
  spots.forEach(([x, y, s], i) => {
    body += nugget(x, y, s, i * 1.3);
    shade += nugget(x + 0.9 * s, y + 0.9 * s, s * 0.55, i * 1.3);
    glint += `M${r2(x - 1.6 * s)} ${r2(y - 1.2 * s)}L${r2(x + 0.4 * s)} ${r2(y - 2 * s)}`;
  });
  return { body, shade, glint };
}

const PILE_A = pile([
  [-3, -1, 0.9],
  [3, -0.6, 0.8],
]);
const PILE_B = pile([
  [-5.6, -0.4, 0.85],
  [0, -0.8, 0.95],
  [5.4, -0.2, 0.8],
  [-2, -5.2, 0.8],
]);
const PILE_C = pile([
  [-7, 0, 0.85],
  [-1.6, -0.6, 0.95],
  [4.4, -0.2, 0.9],
  [8.6, 0.6, 0.7],
  [-4.4, -5.6, 0.85],
  [1.6, -6.4, 0.9],
  [-1, -11, 0.8],
]);

/** Seven-segment numerals, upright, for the countdown. */
const SEGMENTS: readonly string[] = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const SEG: Record<string, readonly [number, number, number, number]> = {
  a: [-2.4, -4.8, 2.4, -4.8],
  b: [2.4, -4.8, 2.4, 0],
  c: [2.4, 0, 2.4, 4.8],
  d: [-2.4, 4.8, 2.4, 4.8],
  e: [-2.4, 0, -2.4, 4.8],
  f: [-2.4, -4.8, -2.4, 0],
  g: [-2.4, 0, 2.4, 0],
};
function segPath(n: number, ox: number): string {
  let d = '';
  for (const s of SEGMENTS[n] ?? '') {
    const end = SEG[s];
    if (!end) continue;
    d += `M${r2(end[0] + ox)} ${end[1]}L${r2(end[2] + ox)} ${end[3]}`;
  }
  return d;
}
function digit(n: number): Shape[] {
  const d = segPath(n, 0);
  return [
    { d, stroke: 'fxRed', width: 3.6, opacity: 0.35 },
    { d, stroke: 'fxRed', width: 2 },
    { d, stroke: 'fxWhite', width: 0.6, opacity: 0.7 },
  ];
}

/** A stepped, pixelated circle: every cell of a grid whose centre is inside `r`. */
function pixelDisc(r: number, cell: number): string {
  let d = '';
  const n = Math.ceil(r / cell);
  for (let i = -n; i < n; i++) {
    for (let j = -n; j < n; j++) {
      const cx = (i + 0.5) * cell;
      const cy = (j + 0.5) * cell;
      if (cx * cx + cy * cy > r * r) continue;
      d += `M${r2(i * cell)} ${r2(j * cell)}h${cell}v${cell}h${-cell}Z`;
    }
  }
  return d;
}

/** The hairpin, in the world: top lane at y = -96, bottom lane at y = 0, turning round (48, -48). */
export const HAIRPIN = { cx: 48, cy: -48, r: 48, rail: 76, from: -96 } as const;
/** How far past `from` the straights run on, fading out into the dark. */
const ROAD_TAIL = 40;
const TOP_Y = HAIRPIN.cy - HAIRPIN.r;
const BOTTOM_Y = HAIRPIN.cy + HAIRPIN.r;
const ROAD = `M${HAIRPIN.from} ${TOP_Y}H${HAIRPIN.cx}A${HAIRPIN.r} ${HAIRPIN.r} 0 0 1 ${HAIRPIN.cx} ${BOTTOM_Y}H${HAIRPIN.from}`;
/** The two straights running on past `from`, in four steps that fade the road out instead of ending it on a hard edge. */
function roadTail(step: number): string {
  const x0 = HAIRPIN.from - (step * ROAD_TAIL) / 4;
  const x1 = HAIRPIN.from - ((step + 1) * ROAD_TAIL) / 4;
  return `M${x0} ${TOP_Y}H${x1}M${x0} ${BOTTOM_Y}H${x1}`;
}
/** Dashes down the middle of the road. */
function roadDashes(): string {
  let d = '';
  for (let x = HAIRPIN.from + 10; x < HAIRPIN.cx; x += 20) d += `M${x} ${TOP_Y}H${x + 10}M${x} ${BOTTOM_Y}H${x + 10}`;
  for (let i = 1; i < 16; i += 2) {
    const a0 = -Math.PI / 2 + (i / 16) * Math.PI;
    const a1 = -Math.PI / 2 + ((i + 0.6) / 16) * Math.PI;
    d +=
      `M${r2(HAIRPIN.cx + HAIRPIN.r * Math.cos(a0))} ${r2(HAIRPIN.cy + HAIRPIN.r * Math.sin(a0))}` +
      `L${r2(HAIRPIN.cx + HAIRPIN.r * Math.cos(a1))} ${r2(HAIRPIN.cy + HAIRPIN.r * Math.sin(a1))}`;
  }
  return d;
}
/** The road's edge lines, white, just inside each side. */
function roadEdges(): string {
  const a = HAIRPIN.r + 19;
  const b = HAIRPIN.r - 19;
  return (
    `M${HAIRPIN.from} ${HAIRPIN.cy - a}H${HAIRPIN.cx}A${a} ${a} 0 0 1 ${HAIRPIN.cx} ${HAIRPIN.cy + a}H${HAIRPIN.from}` +
    `M${HAIRPIN.from} ${HAIRPIN.cy - b}H${HAIRPIN.cx}A${b} ${b} 0 0 1 ${HAIRPIN.cx} ${HAIRPIN.cy + b}H${HAIRPIN.from}`
  );
}
/** The guard rail round the outside of the bend, and its posts. */
const RAIL = `M-60 ${HAIRPIN.cy - HAIRPIN.rail}H${HAIRPIN.cx}A${HAIRPIN.rail} ${HAIRPIN.rail} 0 0 1 ${HAIRPIN.cx} ${HAIRPIN.cy + HAIRPIN.rail}H-60`;
function railPosts(): string {
  let d = '';
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI / 2 + (i / 16) * Math.PI;
    d += circle(r2(HAIRPIN.cx + HAIRPIN.rail * Math.cos(a)), r2(HAIRPIN.cy + HAIRPIN.rail * Math.sin(a)), 1.5);
  }
  return d;
}
function railReflectors(): string {
  let d = '';
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 16) * Math.PI;
    d += circle(r2(HAIRPIN.cx + (HAIRPIN.rail - 2.4) * Math.cos(a)), r2(HAIRPIN.cy + (HAIRPIN.rail - 2.4) * Math.sin(a)), 1.8);
  }
  return d;
}
/** Pine tops seen from above, a cluster about 70 across. */
const PINES = [
  [-24, -8, 13],
  [0, -16, 11],
  [22, -4, 14],
  [-8, 12, 12],
  [16, 16, 10],
  [-30, 14, 9],
]
  .map(([x = 0, y = 0, r = 10]) => circle(x, y, r))
  .join('');
const PINE_LIGHT = [
  [-27, -12, 6],
  [-3, -19, 5],
  [19, -8, 6],
  [-11, 8, 5],
  [13, 12, 4],
]
  .map(([x = 0, y = 0, r = 5]) => circle(x, y, r))
  .join('');

// ── the silent guest ─────────────────────────────────────────────────────────

const GUEST =
  'M-17 0C-19 -28 -17 -56 -13.4 -70C-11 -84 11 -84 13.4 -70C17 -56 19 -28 17 0Q12 -3 8 0Q4 -3 0 0Q-4 -3 -8 0Q-12 -3 -17 0Z';
const GUEST_CORE = 'M-10 -2C-12 -26 -10 -52 -8 -64C-6 -74 6 -74 8 -64C10 -52 12 -26 10 -2Z';
const HANDS = 'M-12.4 -2.4Q-13 9 0 10.4Q13 9 12.4 -2.4Q9 0 5.6 -1.6Q2.6 0.6 0 -0.8Q-2.6 0.6 -5.6 -1.6Q-9 0 -12.4 -2.4Z';

// ── the broom flight ─────────────────────────────────────────────────────────

const CAT_BODY =
  'M-6 0Q-8.6 -5 -6 -9.4Q-4.6 -11.6 -1.6 -12Q-2 -15.6 -0.6 -18.4L1.4 -15.6Q3.4 -16.2 5.2 -15.4L7.2 -18.4Q8.4 -15 7.6 -12.4Q9 -10 7.2 -8Q5.4 -6.6 4 -7.6Q5.4 -4 4.6 0Z';
const CAT_TAIL = 'M-6 -1.6Q-13 -2 -14 -7Q-14.6 -11 -11.6 -12.6';
const CAT_CLING =
  'M-7 0L-8.6 -3L-7.4 -5L-9 -7.6L-6.4 -8.6L-6.6 -11.6L-3.6 -11.4L-2.4 -16.6L0 -13.4L3.4 -14L5.6 -17L6.4 -12.6L9 -10L7 -8.4L8.2 -6L5.6 -5.6L6 0Z';
const BRISTLES = 'M-28 -2.6L-50 -9L-54 -2L-55 4L-50 9L-28 3Z';
const STREAMER_A = 'M0 0C-8 -6 -14 6 -22 0C-27 -4 -31 2 -36 -1';
const STREAMER_B = 'M0 0C-7 5 -14 -6 -21 -1C-26 3 -31 -3 -36 1';
const TREE_CROWN =
  'M-22 -24Q-31 -34 -23 -44Q-27 -58 -13 -62Q-6 -77 6 -70Q20 -75 22 -60Q33 -52 26 -40Q32 -27 22 -22Q10 -16 0 -20Q-12 -16 -22 -24Z';
/** Stars scattered over the night sky. */
const STARS_BIG = [
  [-140, -70],
  [-96, -112],
  [-40, -86],
  [30, -128],
  [150, -100],
  [120, -20],
  [-120, -10],
  [176, -50],
]
  .map(([x = 0, y = 0]) => star(4, 3, 0.7, -90, x, y))
  .join('');
const STARS_SMALL = [
  [-160, -40],
  [-70, -60],
  [-20, -130],
  [60, -40],
  [100, -140],
  [-60, -130],
  [180, -120],
  [10, -60],
  [-100, -80],
  [140, -70],
]
  .map(([x = 0, y = 0]) => circle(x, y, 0.9))
  .join('');
/** The town: a row of gabled houses and a clock tower, about 220 wide, standing on the origin. */
const TOWN = (() => {
  const houses: readonly (readonly [number, number, number])[] = [
    [-110, 18, 14],
    [-90, 14, 20],
    [-74, 20, 12],
    [-52, 16, 24],
    [-34, 14, 16],
    [-18, 18, 20],
    [12, 16, 14],
    [30, 20, 22],
    [52, 14, 16],
    [68, 18, 26],
    [88, 16, 14],
    [106, 18, 19],
  ];
  let roofs = '';
  let windows = '';
  for (const [x, w, h] of houses) {
    roofs += `M${x} 0V${-h}L${x + w / 2} ${-h - w * 0.45}L${x + w} ${-h}V0Z`;
    windows += rounded(x + 3, -h + 4, x + 6.4, -h + 8, 0.6);
    if (h > 15) windows += rounded(x + w - 7, -h + 10, x + w - 3.6, -h + 14, 0.6);
  }
  // The clock tower.
  roofs += 'M-4 0V-44L1 -56L6 -44V0Z';
  windows += circle(1, -38, 2.6);
  return { roofs, windows };
})();
// ── the walking house ────────────────────────────────────────────────────────

/** The heap of iron behind it, round its own body: lumpy, patched, about 110 wide. */
const CASTLE_MASS =
  'M-44 24Q-54 10 -50 -6Q-56 -18 -44 -28Q-42 -40 -28 -40Q-22 -50 -8 -46Q4 -54 16 -46Q30 -50 38 -38Q52 -34 50 -18Q60 -6 52 8Q54 20 44 26Q0 34 -44 24Z';
const CASTLE_SHADOW = 'M50 -18Q60 -6 52 8Q54 20 44 26Q0 34 -44 24Q-20 22 10 18Q36 14 44 -4Q48 -12 50 -18Z';
const CASTLE_SEAMS = 'M-48 -6H-32V12M-40 -28L-26 -20M30 -36L24 -20H44M-10 -46V-36M36 6H50M-50 14H-36M18 -46L20 -36';
const CASTLE_RUST = 'M-46 4Q-38 0 -34 8Q-40 15 -46 11ZM34 -32Q42 -34 45 -26Q39 -21 34 -26ZM-26 -38Q-18 -42 -14 -38Q-18 -34 -26 -35Z';
const CASTLE_RIVETS = [
  [-47, -4],
  [-34, -4],
  [-34, 10],
  [-47, 12],
  [26, -20],
  [42, -20],
  [-24, -22],
  [38, 4],
]
  .map(([x = 0, y = 0]) => circle(x, y, 1))
  .join('');
/** A wooden room bolted on the left, a turret on the right, a mast. */
const CASTLE_ROOMS = 'M-64 -22H-46V-6H-64ZM50 -14H62V-2H50ZM28 -40V-62H40V-40Z';
const CASTLE_ROOFS = 'M-66 -22L-55 -33L-44 -22ZM26 -62L34 -77L42 -62ZM48 -14L56 -21L64 -14Z';
const CASTLE_DOME = 'M-24 -41A12 12 0 0 1 0 -41Z';
const CASTLE_WINDOWS =
  rounded(-60, -19, -56, -14, 0.8) + rounded(-53, -19, -49, -14, 0.8) + rounded(31, -56, 35, -50, 0.8) + rounded(53, -11, 57, -6, 0.6) + rounded(-14, -40, -10, -36, 0.6);
const CHIMNEYS = 'M-38 -34L-41 -64H-32L-31 -36ZM6 -46L11 -82H18L15 -46ZM-56 -26L-58 -42H-52L-52 -26Z';
const CHIMNEY_CAPS = 'M-43 -68H-30V-63H-43ZM9 -86H20V-81H9ZM-60 -45H-50V-41H-60Z';
/** The lower jaw under its face: a riveted plate with a grin of iron teeth. */
const JAW = 'M-36 15Q0 24 36 15L33 32Q0 40 -33 32Z';
const TEETH = (() => {
  let d = '';
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 7.5;
    const y = 16.6 + 2.6 * (1 - ((x / 34) * (x / 34)));
    d += `M${r2(x - 2.8)} ${r2(y)}L${r2(x)} ${r2(y + 6)}L${r2(x + 2.8)} ${r2(y)}Z`;
  }
  return d;
})();

const THIGH = 'M-2.4 -6.6Q6 -8 16 -2.8L16 2.8Q6 8 -2.4 6.6Q-6.8 0 -2.4 -6.6Z';
const SHIN = 'M0 -2.8L19 -1.5L19 1.5L0 2.8Z';
/** Toes of a hen's foot seen from the side, lying flat: the long middle toe, a side toe, the hind toe. */
const TALON_TOES = 'M0 0Q8 0.4 15 1.2M0 0.4Q6 0.8 10.4 1.4M0 0.4Q-5 0.6 -8 1.2';
const TALON_CLAWS = 'M14.6 0.2Q17.8 0.4 18.6 2.6Q16.6 1.8 14.6 2.2ZM10 0.4Q12.8 0.8 13.4 2.8Q11.8 2 9.8 2.4ZM-7.6 0.2Q-10.6 0.4 -11.2 2.4Q-9.4 1.8 -7.6 2.2Z';

/** Far hills and the meadow ground, soft at the ends: about 440 wide, its ground line at the origin. */
const HILLS = 'M-220 0Q-170 -42 -112 -22Q-64 -54 -4 -26Q58 -60 120 -24Q172 -44 220 0Z';
const HILLS_NEAR = 'M-200 0Q-150 -22 -96 -8Q-40 -26 20 -10Q80 -28 140 -8Q176 -16 200 0Z';
/** One stretch of meadow, 160 long: grass tufts, a stone, two flowers. */
const TUFTS = 'M-70 0L-72 -5M-68 0L-67 -6M-66 0L-63 -4M-20 0L-23 -6M-18 0L-18 -7M-16 0L-13 -5M30 0L28 -5M32 0L33 -7M34 0L37 -4M62 0L60 -6M64 0L66 -5';
// ── the fish-shaped storm wave ───────────────────────────────────────────────

/** A great fish of a wave, about 210 long, swimming right, its belly on the waterline at the origin. */
const FISH = 'M-92 -10Q-60 -40 -20 -56Q20 -67 58 -52Q86 -40 94 -18Q99 -6 92 0H-90Z';
const FISH_TAIL = 'M-88 -6L-120 -36Q-110 -14 -118 8L-86 0Z';
const FISH_SHADE = 'M-90 0Q-40 -18 20 -16Q70 -14 92 0Z';
const FISH_STREAKS = 'M-66 -26Q-30 -44 10 -48M-50 -14Q-10 -30 40 -32M20 -22Q50 -26 74 -18M-96 -20Q-104 -14 -108 -4';
const FISH_FOAM = 'M-80 -24Q-50 -46 -18 -56Q16 -66 50 -56Q70 -50 84 -36';
const FISH_FIN = 'M-14 -57Q-10 -80 10 -84Q22 -84 26 -74Q14 -78 8 -70Q4 -64 8 -60Z';
const FISH_GILL = 'M64 -40Q56 -24 64 -8';
/** A run of choppy crest along the sea's surface, from `x0` to `x1`, the surface at the origin. */
function seaCrest(x0: number, x1: number): string {
  let d = `M${x0} 0`;
  for (let x = x0; x < x1; x += 20) d += `Q${x + 5} -7 ${x + 10} -2Q${x + 15} -6 ${x + 20} 0`;
  return d;
}
/** The crown of a splash: five tongues of water thrown up and out. */
const SPLASH_CROWN =
  'M-24 0Q-22 -8 -28 -18Q-17 -11 -13 -4Q-13 -16 -9 -27Q-4 -13 -2 -4Q0 -20 4 -31Q7 -15 6 -4Q10 -16 17 -23Q15 -9 14 -2Q20 -10 29 -15Q23 -5 24 0Z';
/** A dark headland on the right with the coast road along its top. */
const CLIFF = 'M-70 40Q-50 10 -30 0L60 -6Q90 -4 110 10Q130 30 120 60Q30 80 -70 40Z';

// ── the digital giant ────────────────────────────────────────────────────────

const PIXEL_DISC = pixelDisc(29, 4.4);
/** Ticks round the halo, every fifteen degrees. */
const HALO_TICKS = (() => {
  let d = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 2 === 0 ? 36 : 35;
    d += `M${r2(r0 * Math.cos(a))} ${r2(r0 * Math.sin(a))}L${r2(40 * Math.cos(a))} ${r2(40 * Math.sin(a))}`;
  }
  return d;
})();
/** The grid floor: lines across it, close together far off, and lines running toward the horizon. */
const GRID_FAR = (() => {
  let d = '';
  for (const y of [-4, -9, -15]) d += `M${-170 - y * 2} ${y}H${170 + y * 2}`;
  return d;
})();
const GRID_NEAR = (() => {
  let d = '';
  for (const y of [6, 15, 27]) d += `M${-190 + y * 2} ${y}H${190 - y * 2}`;
  for (let x = -180; x <= 180; x += 30) d += `M${r2(x * 0.45)} -15L${x} ${r2(30 - Math.abs(x) * 0.08)}`;
  return d;
})();

// ── the hatchback and the cup ────────────────────────────────────────────────

const CUP = 'M-6.6 -7L6.6 -7L5 7Q0 8.6 -5 7Z';
const CUP_BANDS = 'M-6.2 -4.2Q0 -3 6.2 -4.2M-5.4 4.2Q0 5.4 5.4 4.2';

const sprites = {
  // ── the silent guest ──────────────────────────────────────────────────────
  /** A tall, translucent shadow standing on its feet at the origin, about 84 tall: smoky at the edge, darker at the heart. */
  p21GuestBody: [
    { d: ellipse(0, -40, 24, 50), fill: 'softBlack', opacity: 0.75 },
    { d: GUEST, fill: 'fxBlack', opacity: 0.55 },
    { d: GUEST_CORE, fill: 'fxBlack', opacity: 0.4 },
    { d: 'M-6 -60C-7 -40 -6 -20 -5 -4M4 -58C5 -38 5 -18 4 -3', stroke: 'fxBlack', width: 2, opacity: 0.35 },
    { d: GUEST, stroke: 'fxGrey', width: 1.3, opacity: 0.55 },
    { d: 'M11 -72Q16.6 -46 15.4 -10', stroke: 'fxWhite', width: 1.6, opacity: 0.28 },
    { d: 'M-12 -74Q-15 -60 -15.6 -40', stroke: 'fxWhite', width: 1, opacity: 0.15 },
  ],
  /** Its pale mask, centred on the origin: a plain oval, two small dark eyes, a faint line above each, a soft shadow side. */
  p21GuestMask: [
    { d: ellipse(0, 0, 8.6, 11.4), fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: 'M2.6 -10.6Q8.6 -6 8 2Q7 9 1 11.2Q6 4 5.4 -3Q4.6 -8 2.6 -10.6Z', fill: 'fxGrey', opacity: 0.35 },
    { d: ellipse(0, 3, 6.6, 6.4), fill: 'fxGrey', opacity: 0.12 },
    { d: ellipse(-3.6, -2, 1.8, 1.1) + ellipse(3.6, -2, 1.8, 1.1), fill: 'fxBlack' },
    { d: 'M-5.6 -5.6Q-3.6 -7 -1.6 -5.6M1.6 -5.6Q3.6 -7 5.6 -5.6', stroke: 'fxGrey', width: 1 },
    { d: 'M-1.6 6.4H1.6', stroke: 'fxGrey', width: 1 },
    { d: 'M-5.4 -7.6Q-3 -10 0 -10.2', stroke: 'fxWhite', width: 1, opacity: 0.9 },
  ],
  /** One shadowy arm, one unit (50) long along +x from the shoulder: stretch it with `sx`. */
  p21ShadowArm: [
    { d: 'M0 -8Q25 -6 50 -5L50 5Q25 6 0 8Z', fill: 'softBlack', opacity: 0.7 },
    { d: 'M0 -5.6Q25 -4.2 50 -3.4L50 3.4Q25 4.2 0 5.6Z', fill: 'fxBlack', opacity: 0.72 },
    { d: 'M0 -5.6Q25 -4.2 50 -3.4', stroke: 'fxGrey', width: 1, opacity: 0.6 },
    { d: 'M0 5.6Q25 4.2 50 3.4', stroke: 'fxGrey', width: 0.8, opacity: 0.3 },
  ],
  /** Two shadowy hands cupped together, palms up, held out. The gold sits on the rim at y = -2. */
  p21CuppedHands: [
    { d: HANDS, fill: 'fxBlack', opacity: 0.85 },
    { d: HANDS, stroke: 'fxGrey', width: 1.1, opacity: 0.7 },
    { d: 'M-12.4 -2.4Q-13.6 -6 -10.6 -6.2Q-9.6 -4 -9 -1M12.4 -2.4Q13.6 -6 10.6 -6.2Q9.6 -4 9 -1', fill: 'fxBlack', opacity: 0.85, stroke: 'fxGrey', width: 0.9 },
    { d: 'M-9 3Q0 7 9 3', stroke: 'fxGrey', width: 0.8, opacity: 0.5 },
    { d: 'M-10 -1Q0 2.6 10 -1', stroke: 'fxGold', width: 1.1, opacity: 0.55 },
  ],
  /** Gold's own light, cast on the hands and the face looking at it. */
  p21GoldLight: [
    { d: circle(0, 0, 30), fill: 'softGold', opacity: 0.7 },
    { d: circle(0, 0, 13), fill: 'glowGold', opacity: 0.9 },
  ],
  /** A single gold nugget, with a shadow side and a glint. */
  p21Nugget: [
    { d: nugget(0, 0, 1, 0), fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: 'M0.4 0.2L3.8 0.4L2.4 2.8L-1 3.2Z', fill: 'fxOrange', opacity: 0.6 },
    { d: 'M-1.6 -1.6L0.6 -2.4', stroke: 'fxWhite', width: 1 },
  ],
  /** A few nuggets in the hands; then more; then a heap. */
  p21GoldPileA: [
    { d: PILE_A.body, fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: PILE_A.shade, fill: 'fxOrange', opacity: 0.55 },
    { d: PILE_A.glint, stroke: 'fxWhite', width: 1 },
  ],
  p21GoldPileB: [
    { d: PILE_B.body, fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: PILE_B.shade, fill: 'fxOrange', opacity: 0.55 },
    { d: PILE_B.glint, stroke: 'fxWhite', width: 1 },
  ],
  p21GoldPileC: [
    { d: ellipse(0, -4, 15, 10), fill: 'softGold' },
    { d: PILE_C.body, fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: PILE_C.shade, fill: 'fxOrange', opacity: 0.55 },
    { d: PILE_C.glint, stroke: 'fxWhite', width: 1.1 },
    { d: star(4, 3.2, 0.7, -90, -1, -13) + star(4, 2.4, 0.5, -90, 7, -6), fill: 'fxWhite' },
  ],
  /** What a nugget was all along: a clod of dirt. */
  p21Dirt: [
    { d: 'M-3.8 1.6Q-4 -1.6 -1.6 -2.4Q0 -3.6 2 -2.4Q4 -1.6 3.8 1.2Q2 2.6 -1 2.4Q-3 2.6 -3.8 1.6Z', fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: circle(-1.4, -0.6, 0.6) + circle(1.4, 0.4, 0.5), fill: 'fxBlack', opacity: 0.4 },
  ],
  /** A red paper lantern hanging by its cord from above the origin, glowing warm. */
  p21Lantern: [
    { d: circle(0, 0, 34), fill: 'softOrange', opacity: 0.55 },
    { d: 'M0 -30V-12', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, 0, 10, 12.4), fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: ellipse(-1, -1, 6.6, 9), fill: 'glowOrange', opacity: 0.85 },
    { d: 'M-9.4 -4.6Q0 -2.6 9.4 -4.6M-10 0Q0 2 10 0M-9.4 4.6Q0 6.6 9.4 4.6', stroke: 'outline', width: 0.8, opacity: 0.45 },
    { d: rounded(-5.6, -14.4, 5.6, -11, 1) + rounded(-5.6, 11, 5.6, 14.4, 1), fill: 'fxBlack', stroke: 'fxGrey', width: 0.8 },
    { d: 'M0 14.4V20M-1.2 20H1.2', stroke: 'fxGold', width: 1.2 },
  ],
  /** A dark polished floor with a warm sheen, standing at the origin: soft at both ends. */
  p21HallFloor: [
    { d: ellipse(0, 10, 150, 14), fill: 'softBrown', opacity: 0.8 },
    { d: ellipse(0, 1, 140, 3), fill: 'softOrange', opacity: 0.35 },
  ],

  // ── the broom flight ──────────────────────────────────────────────────────
  /** A big red bow, worn on its head, a little to its right. */
  p21Bow: [
    {
      d: 'M-4 -24C-12 -36 -22 -32 -19.6 -24.4C-18 -19.6 -10.4 -21.4 -4 -24ZM-4 -24C4 -36 14 -32 11.6 -24.4C10 -19.6 2.4 -21.4 -4 -24Z',
      fill: 'fxRed',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-8 -26.6Q-13 -29.6 -16.4 -26.6M0 -26.6Q5 -29.6 8.4 -26.6', stroke: 'fxWhite', width: 1, opacity: 0.45 },
    { d: ellipse(-4, -24, 2.8, 3.2), fill: 'fxRed', stroke: 'outline', width: 1.2 },
  ],
  /** An old broom along +x under the seat: the handle runs forward, the straw is behind. */
  p21Broom: [
    { d: 'M-30 0H40', stroke: 'outline', width: 4.6 },
    { d: 'M-30 0H40', stroke: 'wood', width: 2.8 },
    { d: BRISTLES, fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M-30 -1L-50 -5M-30 1L-52 2M-30 0L-51 6M-31 -2L-48 -8', stroke: 'wood', width: 0.9 },
    { d: 'M-28.6 -3.4V3.6M-31.4 -3.2V3.4', stroke: 'fxRed', width: 1.6 },
    { d: 'M-18 -0.8H30', stroke: 'woodLight', width: 0.8, opacity: 0.6 },
  ],
  /** A small transistor radio hanging by its strap from the origin. */
  p21Radio: [
    { d: 'M0 0L-3.6 6M0 0L3.6 6', stroke: 'outline', width: 1.2 },
    { d: 'M4 6.4L9 -2', stroke: 'fxGrey', width: 1.1 },
    { d: rounded(-6, 5.6, 6, 14.6, 2), fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: rounded(-4.6, 7.2, 0.6, 13, 1), fill: 'fxWhite', opacity: 0.85 },
    { d: 'M-3.6 8.6H-0.4M-3.6 10.2H-0.4M-3.6 11.8H-0.4', stroke: 'fxGrey', width: 0.7 },
    { d: circle(3, 10, 1.6), fill: 'fxGold', stroke: 'outline', width: 0.8 },
  ],
  /** Its black cat, sitting on the straw and facing forward, with a pale edge. */
  p21Cat: [
    { d: CAT_TAIL, stroke: 'fxGrey', width: 3.4 },
    { d: CAT_TAIL, stroke: 'fxBlack', width: 2 },
    { d: CAT_BODY, fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
    { d: ellipse(2.6, -12, 1.1, 1.5) + ellipse(6, -11.8, 1, 1.4), fill: 'fxGold' },
    { d: circle(2.9, -11.8, 0.5) + circle(6.2, -11.6, 0.5), fill: 'fxBlack' },
  ],
  /** The cat clinging on, fur on end, eyes wide. */
  p21CatCling: [
    { d: 'M-7 -2Q-13 -6 -11 -13', stroke: 'fxGrey', width: 3.4 },
    { d: 'M-7 -2Q-13 -6 -11 -13', stroke: 'fxBlack', width: 2 },
    { d: CAT_CLING, fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
    { d: circle(1.6, -9.6, 1.9) + circle(5.6, -9.4, 1.8), fill: 'fxWhite' },
    { d: circle(2, -9.4, 0.7) + circle(6, -9.2, 0.7), fill: 'fxBlack' },
  ],
  /** A birdcage with a ribbon, hanging by its ring from the origin: the parcel. */
  p21Cage: [
    { d: 'M0 0V3', stroke: 'outline', width: 1.1 },
    { d: 'M-6 14Q-6.6 4 0 3.6Q6.6 4 6 14Z', fill: 'fxWhite', opacity: 0.25 },
    { d: 'M-6 14Q-6.6 4 0 3.6Q6.6 4 6 14M-3 14Q-3.4 5 0 3.6Q3.4 5 3 14M0 3.6V14', stroke: 'fxGold', width: 1.1 },
    { d: 'M-4.4 11.8Q-2 9 0.6 11.4L1.4 13.8H-4Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.6 },
    { d: rounded(-7.4, 13.4, 7.4, 16.2, 1), fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: 'M0 3.6L-3.4 1.4L-3 5ZM0 3.6L3.4 1.4L3 5Z', fill: 'fxRed', stroke: 'outline', width: 0.8 },
  ],
  /** A red ribbon streaming back from the broom's tail, two ways to flick between. */
  p21StreamerA: [
    { d: STREAMER_A, stroke: 'outline', width: 4 },
    { d: STREAMER_A, stroke: 'fxRed', width: 2.4 },
  ],
  p21StreamerB: [
    { d: STREAMER_B, stroke: 'outline', width: 4 },
    { d: STREAMER_B, stroke: 'fxRed', width: 2.4 },
  ],
  /** A full moon, radius 30, with a wide soft halo: scale it up. */
  p21Moon: [
    { d: circle(0, 0, 64), fill: 'softWhite', opacity: 0.45 },
    { d: circle(0, 0, 40), fill: 'softGold', opacity: 0.4 },
    { d: circle(0, 0, 30), fill: 'fxWhite' },
    { d: 'M12 -26A30 30 0 0 1 12 26A24 30 0 0 0 12 -26Z', fill: 'fxGold', opacity: 0.14 },
    { d: circle(-9, -7, 7) + circle(8, 9, 5) + circle(5, -14, 3.6) + circle(-12, 12, 3), fill: 'fxGrey', opacity: 0.16 },
    { d: circle(-10, -8, 4) + circle(9, 8, 2.6), fill: 'fxGold', opacity: 0.16 },
    { d: circle(0, 0, 30), stroke: 'fxGold', width: 1, opacity: 0.5 },
  ],
  /** The night: a deep blue sky, soft at every edge, with stars. */
  p21NightSky: [
    { d: ellipse(0, 0, 200, 150), fill: 'softBlue', opacity: 0.85 },
    { d: ellipse(0, 30, 180, 110), fill: 'softBlack', opacity: 0.45 },
    { d: STARS_BIG, fill: 'fxWhite', opacity: 0.9 },
    { d: STARS_SMALL, fill: 'fxWhite', opacity: 0.6 },
  ],
  /** A whole tree by night, standing on the origin, about 74 tall. */
  p21Tree: [
    { d: 'M-3.6 0L-2.6 -26H2.6L3.6 0Z', fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: TREE_CROWN, fill: 'leaf', stroke: 'outline', width: O },
    { d: TREE_CROWN, fill: 'fxBlack', opacity: 0.35 },
    { d: 'M-14 -36Q-8 -42 -2 -38M4 -50Q10 -56 16 -50M-16 -54Q-10 -60 -4 -56M8 -30Q14 -34 20 -30', stroke: 'outline', width: 1.1, opacity: 0.5 },
    { d: 'M6 -70Q20 -74 22 -60Q32 -52 26 -40', stroke: 'fxGreen', width: 2, opacity: 0.55 },
    { d: 'M-3 -26Q-8 -22 -11 -21M3 -26Q6 -22 10 -22', stroke: 'outline', width: 1.2 },
  ],
  /** A sleeping town far below: dark roofs, a clock tower, lit windows, a warm glow. Its ground is the origin. */
  p21Town: [
    { d: ellipse(0, -8, 130, 22), fill: 'softGold', opacity: 0.35 },
    { d: TOWN.roofs, fill: 'fxBlack', opacity: 0.8 },
    { d: TOWN.roofs, stroke: 'fxGrey', width: 0.9, opacity: 0.6 },
    { d: TOWN.windows, fill: 'fxGold' },
    { d: ellipse(0, 3, 130, 6), fill: 'softBlack', opacity: 0.8 },
  ],

  // ── the walking house ─────────────────────────────────────────────────────
  /** The ramshackle iron heap round its body: patched plates, rust, a dome, a turret, a bolted-on room. */
  p21CastleBack: [
    { d: CASTLE_ROOMS, fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: CASTLE_ROOFS, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: 'M34 -77V-90M34 -90L42 -87L34 -84', stroke: 'outline', width: 1.2 },
    { d: CASTLE_MASS, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-44 -20Q-38 -36 -24 -36Q-14 -44 0 -40Q-20 -30 -30 -10Q-40 4 -46 0Z', fill: 'metal', opacity: 0.45 },
    { d: CASTLE_SHADOW, fill: 'fxBlack', opacity: 0.28 },
    { d: CASTLE_RUST, fill: 'fxBrown', opacity: 0.75 },
    { d: CASTLE_SEAMS, stroke: 'outline', width: 1, opacity: 0.5 },
    { d: CASTLE_RIVETS, fill: 'outline', opacity: 0.6 },
    { d: CASTLE_DOME, fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: 'M-12 -41A12 12 0 0 1 0 -41Z', fill: 'fxBrown', opacity: 0.45 },
    { d: 'M-20 -44Q-17 -50 -11 -51', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
    { d: CASTLE_WINDOWS, fill: 'fxGold', stroke: 'outline', width: 0.8 },
    { d: 'M-46 -26Q-40 -38 -26 -39M-6 -47Q4 -52 14 -47', stroke: 'fxWhite', width: 1.3, opacity: 0.45 },
  ],
  /** Its stovepipe chimneys and a pipe or two, to rise up out of the heap. */
  p21Chimneys: [
    { d: 'M-50 2Q-62 6 -61 18M46 -26Q58 -30 58 -42', stroke: 'outline', width: 3.6 },
    { d: 'M-50 2Q-62 6 -61 18M46 -26Q58 -30 58 -42', stroke: 'metalShade', width: 2 },
    { d: CHIMNEYS, fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: 'M-36 -40V-60M12 -52L15 -78', stroke: 'fxWhite', width: 1, opacity: 0.45 },
    { d: CHIMNEY_CAPS, fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
  ],
  /** The lower jaw, in front, under its face: a toothy iron grin. */
  p21CastleJaw: [
    { d: JAW, fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M-30 28Q0 35 30 28', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: TEETH, fill: 'paper', stroke: 'outline', width: 1 },
    { d: circle(-28, 26, 1) + circle(28, 26, 1) + circle(0, 31, 1), fill: 'outline' },
    { d: 'M-22 30Q-24 33 -20 34', fill: 'fxBrown', opacity: 0.5 },
  ],
  /** An old cannon barrel poking out to the right of the origin. */
  p21Cannon: [
    { d: 'M0 -3.6L17 -2.6L17 2.6L0 3.6Z', fill: 'metalShade', stroke: 'outline', width: 1.4 },
    { d: 'M15.6 -3.6H19V3.6H15.6Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M2 -1.6H14', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** The upper leg: a fat, plated iron drumstick, 16 long along +x from the hip, like a hen's thigh. */
  p21Thigh: [
    { d: THIGH, fill: 'metal', stroke: 'outline', width: 1.4 },
    { d: 'M-4.6 2.4Q6 7.2 16 1.8L16 2.8Q6 8 -2.4 6.6Q-4.6 4.6 -4.6 2.4Z', fill: 'metalShade', opacity: 0.85 },
    { d: 'M1.4 -6.8Q4.4 0 1.4 6.8M6.4 -7Q9.2 0 6.4 7M11 -5Q13.2 0 11 5', stroke: 'metalShade', width: 1.1 },
    { d: 'M-0.6 -4.4Q6 -6 13 -2.8', stroke: 'fxWhite', width: 1, opacity: 0.45 },
    { d: circle(3.8, -3.4, 0.8) + circle(8.8, -3.8, 0.8) + circle(3.8, 3.4, 0.8) + circle(8.8, 3.8, 0.8), fill: 'outline' },
    { d: circle(0, 0, 3.4), fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: circle(0, 0, 1.2), fill: 'fxWhite', opacity: 0.6 },
  ],
  /** The lower leg: a bare, scaly shank, 19 long along +x from the big backward-bending joint. */
  p21Shin: [
    { d: SHIN, fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: 'M4 -1.8L6 0L4 1.8M8 -1.6L10 0L8 1.6M12 -1.4L14 0L12 1.4M16 -1.3L18 0L16 1.3', stroke: 'metal', width: 0.9 },
    { d: circle(0, 0, 4.2), fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: circle(-1, -1.2, 1.4), fill: 'fxWhite', opacity: 0.5 },
  ],
  /** A big flat hen's foot: three long toes splayed forward and one back, hooked claws, flat on the ground. */
  p21Talon: [
    { d: TALON_TOES, stroke: 'outline', width: 4.6 },
    { d: TALON_TOES, stroke: 'metalShade', width: 2.6 },
    { d: 'M5 -0.4V1.4M9.4 0.2V2.2M4 1.2L4.6 2.6M-4 0.2V1.8', stroke: 'outline', width: 0.7, opacity: 0.8 },
    { d: TALON_CLAWS, fill: 'fxWhite', stroke: 'outline', width: 0.7 },
    { d: circle(0, 0, 2.8), fill: 'metal', stroke: 'outline', width: 1.1 },
  ],
  /** Rolling green hills far off, and the meadow under its feet, soft at both ends. */
  p21Hills: [
    { d: ellipse(0, -10, 230, 70), fill: 'softGreen', opacity: 0.2 },
    { d: HILLS, fill: 'leaf', opacity: 0.28 },
    { d: HILLS_NEAR, fill: 'leaf', opacity: 0.4 },
    { d: ellipse(0, -4, 230, 16), fill: 'softGreen', opacity: 0.35 },
  ],
  /** One stretch of meadow, 160 long, its ground at the origin. */
  p21Meadow: [
    { d: TUFTS, stroke: 'fxGreen', width: 1.4 },
    { d: 'M-46 0Q-46 -5 -40 -5Q-34 -5 -34 0Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: circle(10, -5, 1.4) + circle(46, -4, 1.2), fill: 'fxWhite' },
    { d: circle(10, -5, 0.5) + circle(46, -4, 0.5), fill: 'fxGold' },
  ],

  // ── the fish-shaped storm waves ───────────────────────────────────────────
  /** A great fish of a wave, swimming right: dark indigo water, a crest of foam, a fin of spray, a big round eye. */
  p21FishWave: [
    { d: FISH_TAIL, fill: 'fxBlue', stroke: 'fxCyan', width: 1.3 },
    { d: FISH_TAIL, fill: 'fxBlack', opacity: 0.5 },
    { d: FISH, fill: 'fxBlue' },
    { d: FISH, fill: 'fxBlack', opacity: 0.45 },
    { d: FISH_SHADE, fill: 'fxBlack', opacity: 0.35 },
    { d: FISH_STREAKS, stroke: 'fxCyan', width: 1.6, opacity: 0.45 },
    { d: FISH, stroke: 'fxCyan', width: 1.4, opacity: 0.7 },
    { d: FISH_FOAM, stroke: 'fxWhite', width: 6, opacity: 0.35 },
    { d: FISH_FOAM, stroke: 'fxWhite', width: 3 },
    { d: FISH_FIN, fill: 'fxWhite', stroke: 'fxCyan', width: 1, opacity: 0.9 },
    { d: FISH_GILL, stroke: 'fxCyan', width: 1.6, opacity: 0.6 },
    { d: circle(72, -30, 9), fill: 'fxWhite', stroke: 'outline', width: 1.6 },
    { d: circle(74, -29, 5), fill: 'fxBlack' },
    { d: circle(72.4, -31.6, 1.6), fill: 'fxWhite' },
    { d: 'M92 -6Q86 -3 82 -7', stroke: 'fxWhite', width: 1.4, opacity: 0.7 },
  ],
  /**
   * The heaving storm sea: a shallow, soft band of water between its surface (the origin) and the
   * ground 12 below, fading out at every edge, with a choppy crest that thins away at both ends.
   */
  p21StormSea: [
    { d: ellipse(0, 3, 220, 11), fill: 'softBlue', opacity: 0.9 },
    { d: ellipse(0, 2, 170, 7), fill: 'softCyan', opacity: 0.3 },
    { d: 'M-130 6Q-60 3 0 6Q60 9 130 5', stroke: 'fxCyan', width: 1.2, opacity: 0.35 },
    { d: seaCrest(-200, -140) + seaCrest(140, 200), stroke: 'fxWhite', width: 2, opacity: 0.2 },
    { d: seaCrest(-140, -80) + seaCrest(80, 140), stroke: 'fxWhite', width: 2.2, opacity: 0.5 },
    { d: seaCrest(-80, 80), stroke: 'fxWhite', width: 2.4, opacity: 0.85 },
    { d: seaCrest(-80, 80), stroke: 'fxCyan', width: 0.8, opacity: 0.6 },
  ],
  /** A crown of water thrown up by something dropping into the sea, its base on the waterline at the origin. */
  p21SplashCrown: [
    { d: ellipse(0, 0, 28, 4), fill: 'softCyan', opacity: 0.7 },
    { d: SPLASH_CROWN, fill: 'fxCyan', opacity: 0.8, stroke: 'fxBlue', width: 1.2 },
    { d: SPLASH_CROWN, fill: 'softWhite', opacity: 0.45 },
    { d: 'M-12 -4Q-12 -12 -16 -16M-2 -4Q-2 -16 0 -24M8 -4Q10 -12 14 -16', stroke: 'fxWhite', width: 1.4, opacity: 0.85 },
    { d: ellipse(0, -0.6, 24, 2.6), fill: 'fxWhite', opacity: 0.8 },
    { d: circle(-27, -22, 1.6) + circle(-9, -32, 1.8) + circle(4, -36, 2) + circle(17, -28, 1.6) + circle(29, -19, 1.5), fill: 'fxCyan', stroke: 'fxBlue', width: 0.8 },
  ],
  /** Low, heavy storm cloud: soft dark masses. */
  p21StormSky: [
    { d: ellipse(-120, -10, 120, 46), fill: 'softBlack', opacity: 0.9 },
    { d: ellipse(40, -20, 150, 56), fill: 'softBlack', opacity: 0.9 },
    { d: ellipse(180, 0, 100, 40), fill: 'softGrey', opacity: 0.6 },
    { d: ellipse(-40, 6, 110, 30), fill: 'softGrey', opacity: 0.5 },
  ],
  /** A slanting streak of rain. */
  p21Rain: [{ d: 'M0 0L-3 9L-2.4 9.2L0.6 0.2Z', fill: 'fxCyan', opacity: 0.7 }],
  /** A dark headland with the coast road along its top, guard posts on it. */
  p21Cliff: [
    { d: ellipse(30, 30, 120, 50), fill: 'softBlack', opacity: 0.7 },
    { d: CLIFF, fill: 'leaf', opacity: 0.55 },
    { d: CLIFF, fill: 'fxBlack', opacity: 0.5 },
    { d: 'M-30 0L60 -6Q90 -4 110 10', stroke: 'fxGrey', width: 2.4 },
    { d: 'M-20 -1V-5M0 -2V-6M20 -3V-7M40 -4V-8M60 -5V-9M80 -4V-8', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
  ],
  /** A little car on the coast road, headlights on, driving right. */
  p21LittleCar: [
    { d: 'M14 -6L60 -14L60 6Z', fill: 'beamGold', opacity: 0.8 },
    { d: 'M-12 0V-6Q-11 -8 -6 -8L-4 -13Q-2 -15 4 -15Q9 -15 10 -12L12 -8Q15 -7.6 15 -5V0Z', fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: 'M-3 -8L-1.6 -12.6H3L5.6 -8ZM6.6 -8L5 -12.6H8.4L10 -8Z', fill: 'glass', stroke: 'outline', width: 0.8 },
    { d: circle(-6, 0.6, 3) + circle(8, 0.6, 3), fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: circle(14, -4.6, 1.8), fill: 'glowGold' },
    { d: 'M-12 -4H-10', stroke: 'fxRed', width: 1.6 },
  ],

  // ── the digital giant ─────────────────────────────────────────────────────
  /** A stepped, pixelated disc a little bigger than the body, so its corners poke out. */
  p21PixelEdge: [
    { d: PIXEL_DISC, fill: 'shade' },
    { d: PIXEL_DISC, stroke: 'outline', width: 0.9 },
  ],
  /** Glitch bars sliding across it. */
  p21Glitch: [
    { d: 'M-30 -14H18V-10H-30ZM-12 4H32V7H-12ZM-34 15H6V17.6H-34Z', fill: 'fxCyan', opacity: 0.55 },
    { d: 'M-22 -6H26V-4H-22Z', fill: 'fxPink', opacity: 0.5 },
  ],
  /** One loose pixel. */
  p21Pixel: [{ d: 'M-2 -2H2V2H-2Z', fill: 'fxCyan', stroke: 'outline', width: 0.8 }],
  p21PixelPink: [{ d: 'M-2 -2H2V2H-2Z', fill: 'fxPink', stroke: 'outline', width: 0.8 }],
  /** A great ring of light at radius 34 behind its head, ticked like a dial: turn it slowly. */
  p21Halo: [
    { d: circle(0, 0, 34), stroke: 'fxGold', width: 7, opacity: 0.25 },
    { d: circle(0, 0, 34), stroke: 'fxGold', width: 2.6, opacity: 0.85 },
    { d: circle(0, 0, 34), stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
    { d: HALO_TICKS, stroke: 'fxGold', width: 1.4, opacity: 0.8 },
    { d: circle(0, 0, 29), stroke: 'fxRed', width: 0.8, opacity: 0.5 },
  ],
  /** The bright digital space: a pale cyan haze. */
  p21DataGlow: [
    { d: ellipse(0, 0, 190, 140), fill: 'softCyan', opacity: 0.35 },
    { d: ellipse(0, 10, 130, 90), fill: 'softWhite', opacity: 0.35 },
  ],
  /** A glowing grid floor running off into the distance, its front edge at the origin, soft at the sides. */
  p21DataFloor: [
    { d: ellipse(0, 10, 220, 30), fill: 'softCyan', opacity: 0.55 },
    { d: GRID_FAR, stroke: 'fxCyan', width: 0.8, opacity: 0.35 },
    { d: GRID_NEAR, stroke: 'fxCyan', width: 1.2, opacity: 0.6 },
    { d: 'M-200 0H200', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** A round, soft-edged burst of light: an impact's heart. */
  p21Burst: [
    { d: circle(0, 0, 40), fill: 'softWhite' },
    { d: circle(0, 0, 22), fill: 'glowWhite' },
    { d: star(8, 30, 8), fill: 'fxWhite', opacity: 0.85 },
  ],
  /** The countdown board: a dark panel, the minutes standing at zero, and a red edge. Two digits go in at x = 6 and 14. */
  p21ClockPanel: [
    { d: rounded(-24, -10, 24, 10, 3), fill: 'fxBlack', opacity: 0.85 },
    { d: rounded(-24, -10, 24, 10, 3), stroke: 'fxRed', width: 1.4 },
    { d: segPath(0, -15) + segPath(0, -7), stroke: 'fxRed', width: 2, opacity: 0.85 },
    { d: circle(-1, -2.4, 0.9) + circle(-1, 2.4, 0.9), fill: 'fxRed' },
    { d: 'M-21 -7.4H-16M16 7.4H21', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
  ],
  p21Dig0: digit(0),
  p21Dig1: digit(1),
  p21Dig2: digit(2),
  p21Dig3: digit(3),
  p21Dig4: digit(4),
  p21Dig5: digit(5),
  p21Dig6: digit(6),
  p21Dig7: digit(7),
  p21Dig8: digit(8),
  p21Dig9: digit(9),
  /** Little avatar icons on round white tiles: a pink cat, a green robot, a blue rabbit, a gold star. */
  p21IconCat: [
    { d: circle(0, 0, 5.6), fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: 'M-3.4 -1.4L-3.4 -4.6L-1.4 -2.6Q0 -3 1.4 -2.6L3.4 -4.6L3.4 -1.4Q3.8 2.8 0 3Q-3.8 2.8 -3.4 -1.4Z', fill: 'fxPink', stroke: 'outline', width: 0.7 },
    { d: circle(-1.3, -0.4, 0.55) + circle(1.3, -0.4, 0.55), fill: 'fxBlack' },
  ],
  p21IconBot: [
    { d: circle(0, 0, 5.6), fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: rounded(-3, -2.4, 3, 2.8, 1) + 'M0 -2.4V-4.2', fill: 'fxGreen', stroke: 'outline', width: 0.7 },
    { d: 'M-1.6 -0.6V0.8M1.6 -0.6V0.8', stroke: 'fxBlack', width: 0.9 },
  ],
  p21IconBun: [
    { d: circle(0, 0, 5.6), fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: ellipse(-1.4, -3, 0.9, 2) + ellipse(1.4, -3, 0.9, 2) + circle(0, 0.8, 2.6), fill: 'fxBlue', stroke: 'outline', width: 0.7 },
    { d: circle(-0.9, 0.4, 0.5) + circle(0.9, 0.4, 0.5), fill: 'fxWhite' },
  ],
  p21IconStar: [
    { d: circle(0, 0, 5.6), fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: star(5, 3.8, 1.7), fill: 'fxGold', stroke: 'outline', width: 0.7 },
    { d: circle(-0.8, -0.2, 0.45) + circle(0.8, -0.2, 0.45), fill: 'fxBlack' },
  ],
  /** A big dark fist, knuckles up, raised in triumph, a red glint on its edge. */
  p21Fist: [
    { d: 'M-8 6Q-10 -2 -7 -7Q-3 -10 2 -9Q8 -9 9 -4Q10 2 6 7Q0 9 -8 6Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M-8 6Q-10 -2 -7 -7Q-3 -10 2 -9Q8 -9 9 -4Q10 2 6 7Q0 9 -8 6Z', fill: 'fxBlack', opacity: 0.5 },
    { d: 'M-8.4 -2Q-8 -7 -4 -8.6', stroke: 'fxRed', width: 1, opacity: 0.7 },
    { d: 'M-5 -8.6Q-4 -4 -5.6 -1M0 -9.2Q1 -4.6 -0.6 -1.6M5 -8.6Q5.6 -4 4.2 -1.4', stroke: 'outline', width: 1.1 },
    { d: 'M-8.6 2Q-3 0 2 3.4', stroke: 'outline', width: 1.1 },
    { d: 'M-5 -6.6Q-2 -8.4 1 -7.6', stroke: 'paper', width: 1, opacity: 0.6 },
  ],

  // ── the hatchback and the cup ─────────────────────────────────────────────
  /** A boxy hatchback seen from above, nose to +x: white over black, pop-up lamps raised, its roof open so the driver shows. */
  p21Car: [
    { d: 'M-13 -9.6H-6.6V-7.4H-13ZM6.4 -9.6H12.8V-7.4H6.4ZM-13 7.4H-6.6V9.6H-13ZM6.4 7.4H12.8V9.6H6.4Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.8 },
    { d: rounded(-17.6, -8, 17.6, 8, 3), fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: 'M-15.6 -6.8H13.4Q16 -6.8 16 -4.6V4.6Q16 6.8 13.4 6.8H-15.6Q-16.6 6.8 -16.6 5V-5Q-16.6 -6.8 -15.6 -6.8Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: 'M-15 -5.6Q0 -6.6 12 -5.6', stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
    { d: 'M3.4 -5.8L7.4 -4.6V4.6L3.4 5.8ZM-13.4 -5L-11.4 -5.6V5.6L-13.4 5Z', fill: 'fxBlack', opacity: 0.85 },
    { d: 'M-11 -5.6H3.2V5.6H-11Z', fill: 'glass', stroke: 'outline', width: 0.9 },
    { d: 'M8.6 -4.2H15M8.6 4.2H15', stroke: 'outline', width: 0.9 },
    { d: 'M12 -6.6H15.6V-3.4H12ZM12 3.4H15.6V6.6H12Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.6 },
    { d: circle(14.6, -5, 1.2) + circle(14.6, 5, 1.2), fill: 'fxWhite' },
    { d: circle(-17, -5, 2.6) + circle(-17, 5, 2.6), fill: 'glowRed' },
    { d: 'M-16.8 -6.2V-3.6M-16.8 3.6V6.2', stroke: 'fxRed', width: 1.6 },
  ],
  /** Its headlights cutting the dark ahead of it, along +x from its nose. */
  p21Headlights: [
    { d: 'M0 -6L60 -24L64 0L60 24L0 6Z', fill: 'softWhite', opacity: 0.55 },
    { d: 'M0 -5L44 -12L46 -3L0 -3ZM0 3L46 3L44 12L0 5Z', fill: 'softGold', opacity: 0.5 },
  ],
  /** The mountain hairpin, in the world: dark asphalt, white edge lines, dashes down the middle; its straights fade out into the dark. */
  p21Road: [
    { d: ROAD, stroke: 'fxBlack', width: 50, opacity: 0.14 },
    { d: ROAD, stroke: 'fxGrey', width: 46, opacity: 0.42 },
    { d: roadTail(0), stroke: 'fxGrey', width: 46, opacity: 0.22 },
    { d: roadTail(1), stroke: 'fxGrey', width: 46, opacity: 0.12 },
    { d: roadTail(2), stroke: 'fxGrey', width: 46, opacity: 0.06 },
    { d: roadTail(3), stroke: 'fxGrey', width: 46, opacity: 0.025 },
    { d: roadEdges(), stroke: 'fxWhite', width: 1.4, opacity: 0.7 },
    { d: roadDashes(), stroke: 'fxWhite', width: 1.6, opacity: 0.85 },
  ],
  /** A soft dark wash over the far ends of the two straights, so the road dissolves into the night. */
  p21RoadFade: [{ d: ellipse(0, 0, 44, 96), fill: 'softBlack' }],
  /** The guard rail round the outside of the bend, with its orange reflectors. */
  p21Rail: [
    { d: RAIL, stroke: 'outline', width: 4 },
    { d: RAIL, stroke: 'fxWhite', width: 2 },
    { d: railPosts(), fill: 'fxGrey', stroke: 'outline', width: 0.7 },
    { d: railReflectors(), fill: 'fxOrange', stroke: 'outline', width: 0.6 },
  ],
  /** Dark pine tops seen from above, a cluster. */
  p21Pines: [
    { d: ellipse(0, 2, 50, 34), fill: 'softBlack', opacity: 0.7 },
    { d: PINES, fill: 'leaf', stroke: 'outline', width: 1.3 },
    { d: PINES, fill: 'fxBlack', opacity: 0.45 },
    { d: PINE_LIGHT, fill: 'leaf', opacity: 0.5 },
  ],
  /** A reflector caught in the headlights, streaking past. Drawn along +x. */
  p21ReflectorStreak: [
    { d: 'M-9 -1.6L9 -1L9 1L-9 1.6Z', fill: 'beamOrange' },
    { d: 'M4 -0.6H9V0.6H4Z', fill: 'fxWhite' },
  ],
  /** Tyre smoke: a light, soft-edged puff that thins out instead of going muddy grey. */
  p21TyreSmoke: [
    { d: circle(0, 0, 9), fill: 'softWhite', opacity: 0.5 },
    { d: circle(-3, -2, 5), fill: 'softWhite', opacity: 0.35 },
  ],
  /** A black tyre mark, drawn along +x. */
  p21Skid: [{ d: 'M-6 -0.9L6 -0.9L6 0.9L-6 0.9Z', fill: 'fxBlack', opacity: 0.6 }],
  /** A round close-up panel, like a manga inset, holding the cup. */
  p21CupInset: [
    { d: circle(0, 0, 18), fill: 'softWhite', opacity: 0.6 },
    { d: circle(0, 0, 15), fill: 'fxWhite', stroke: 'outline', width: O },
    { d: circle(0, 0, 12.6), stroke: 'fxGrey', width: 0.9, opacity: 0.7 },
    { d: 'M-9 8H9L8 11.6H-8Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.8 },
  ],
  /** A paper cup in its holder, seen from the side and a little above. */
  p21Cup: [
    { d: CUP, fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: CUP_BANDS, stroke: 'fxGrey', width: 0.9 },
    { d: ellipse(0, -7, 6.6, 1.8), fill: 'paper', stroke: 'outline', width: 1.1 },
  ],
  /** The water in it, level, seen in the mouth of the cup. */
  p21Water: [
    { d: ellipse(0, 0, 5.6, 1.3), fill: 'fxCyan', stroke: 'fxBlue', width: 0.7 },
    { d: 'M-3 -0.2Q-1 -0.8 1 -0.4', stroke: 'fxWhite', width: 0.7 },
  ],
  /** The water sloshed up one side, right to the brim and no further. */
  p21WaterSlosh: [
    { d: 'M-5.6 0.6Q-2 1.6 2 0Q4.6 -1.6 5.8 -3Q6.2 -1 5.6 0.4Q0 2.6 -5.6 0.6Z', fill: 'fxCyan', stroke: 'fxBlue', width: 0.7 },
    { d: 'M1.6 -0.2Q3.6 -1.2 5 -2.4', stroke: 'fxWhite', width: 0.7 },
  ],
  /** Water slopping over the brim and down the side. */
  p21WaterSpill: [
    { d: 'M2 -1Q6 -4.6 8.6 -2.4Q9.6 2 8.4 8Q7.6 10 7 7.4Q7.4 2.6 5.4 0.6Z', fill: 'fxCyan', stroke: 'fxBlue', width: 0.8 },
    { d: circle(10.6, 1, 1.1) + circle(9.6, -4.6, 0.9), fill: 'fxCyan', stroke: 'fxBlue', width: 0.5 },
  ],
  /** A small puddle under it. */
  p21Puddle: [
    { d: ellipse(0, 0, 13, 2.8), fill: 'fxCyan', opacity: 0.55 },
    { d: ellipse(0, 0, 13, 2.8), stroke: 'fxBlue', width: 0.9, opacity: 0.7 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
