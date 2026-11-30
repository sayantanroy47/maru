/**
 * Sprite pack for the superpowers in ../../superpowers/breathing-sword-forms.ts: four breathing sword forms. A thunder
 * dragon of fire and lightning, a pool of dead-calm water, a soft rolling
 * mist, and a gale of claws.
 *
 * Every name here starts with `p30`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { circle, ellipse, noise, O, r2, spritePack, tilted } from '../../shape-kit';
import type { Paint, Shape } from '../../shapes';

// ── helpers ─────────────────────────────────────────────────────────────────

/** A jagged line from one point to another: `n` kinks, each up to `amp` off the straight line. */
function zig(x0: number, y0: number, x1: number, y1: number, n: number, amp: number, seed: number): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  let d = `M${r2(x0)} ${r2(y0)}`;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const off = (i % 2 === 0 ? 1 : -1) * amp * (0.45 + 0.55 * noise(i, seed));
    d += `L${r2(x0 + dx * t + nx * off)} ${r2(y0 + dy * t + ny * off)}`;
  }
  return d + `L${r2(x1)} ${r2(y1)}`;
}

/**
 * A long blade lying along +x, the hand's grip at the origin: a wrapped hilt
 * behind, a guard, a gently curved blade with its edge along the bottom.
 * `edge` colours the tempered edge; `marks` are extra lines on the steel.
 */
function blade(edge: Paint, guard: Paint, marks: Shape[], wrap: Paint = 'fxBlack'): Shape[] {
  return [
    // Hilt: a dark wrap with a diamond pattern, a capped end.
    { d: 'M-12 -2.1L5 -2.1L5 2.1L-12 2.1Q-13.4 0 -12 -2.1Z', fill: wrap, stroke: 'outline', width: 1.1 },
    { d: 'M-10 -2L-7.5 2M-7.5 -2L-5 2M-5 -2L-2.5 2M-2.5 -2L0 2M0 -2L2.5 2M-10 2L-7.5 -2M-7.5 2L-5 -2M-5 2L-2.5 -2M-2.5 2L0 -2M0 2L2.5 -2', stroke: 'fxWhite', width: 0.55, opacity: 0.75 },
    { d: 'M-13.6 -1.8L-12 -1.8L-12 1.8L-13.6 1.8Z', fill: 'metalShade', stroke: 'outline', width: 0.8 },
    // The blade: a slight curve, the back along the top, the point swept up.
    { d: 'M7 -1.6Q30 -2.6 47 -4.6Q51.6 -5 53 -4.1Q50.4 -1.2 46.6 -0.2Q30 1.2 7 1.8Z', fill: 'metal', stroke: 'outline', width: 1.05 },
    // The tempered edge.
    { d: 'M8 0.5Q30 0.1 46.6 -1.6Q50.6 -2.6 52.2 -3.8Q50.2 -1.2 46.6 -0.2Q30 1.2 8 1.8Z', fill: edge, opacity: 0.9 },
    { d: 'M8 -0.6Q30 -1.4 49 -3.6', stroke: 'metalShade', width: 0.6, opacity: 0.8 },
    { d: 'M12 -1.5Q30 -2.3 44 -3.9', stroke: 'fxWhite', width: 0.7, opacity: 0.85 },
    ...marks,
    // Collar and guard.
    { d: 'M5 -2.2L7.6 -2.2L7.6 2.3L5 2.3Z', fill: 'fxGold', stroke: 'outline', width: 0.8 },
    { d: ellipse(5, 0.05, 1.7, 5.2), fill: guard, stroke: 'outline', width: 1.1 },
  ];
}

/** A scabbard lying along -x from its mouth at the origin, dark lacquer with a light edge. */
function scabbard(paint: Paint, trim: Paint): Shape[] {
  return [
    { d: 'M0 -2.6L-50 -3.8Q-54.6 -3.6 -55 0Q-54.6 3.6 -50 3.6L0 2.8Z', fill: paint, stroke: 'outline', width: 1.15 },
    { d: 'M-2 -1.6L-48 -2.6', stroke: 'fxWhite', width: 0.8, opacity: 0.45 },
    { d: 'M-1.4 -2.7L-1.4 2.9M-3.2 -2.8L-3.2 3M-49 -3.6L-49 3.5', stroke: trim, width: 1.1 },
    { d: 'M-20 -3.2L-24 -3.4L-24 3.2L-20 3.1Z', fill: trim, stroke: 'outline', width: 0.7 },
  ];
}

// ── the thunder dragon ──────────────────────────────────────────────────────

/** Lightning running down the steel. */
const THUNDER_MARKS: Shape[] = [{ d: zig(9, 0.1, 47, -2.4, 9, 1.2, 3), stroke: 'fxGold', width: 0.9 }];

/**
 * One link of the dragon's body, lying along +x: a braid of jagged lightning
 * round a white-hot core, a fork or two snapping off it, a flame licking back
 * off its spine. Links overlap along the road and read as one body.
 */
function dragonLink(seed: number): Shape[] {
  const upper = zig(-25, -6.5, 25, -7.5, 6, 4.2, seed);
  const lower = zig(-25, 6.5, 25, 5.5, 6, 4.2, seed + 3);
  const core = zig(-25, 0, 25, -0.6, 8, 3.4, seed + 6);
  const forkA = noise(1, seed) > 0.5 ? -1 : 1;
  const fx = -8 + 14 * noise(2, seed);
  const forks =
    zig(fx, 7 * forkA, fx - 9, 17 * forkA, 3, 2.2, seed + 9) +
    zig(fx - 9, 17 * forkA, fx - 6, 22 * forkA, 2, 1.4, seed + 10) +
    zig(fx + 14, -7 * forkA, fx + 8, -15 * forkA, 2, 1.8, seed + 11);
  const tongue = `M${r2(-4 + 6 * noise(3, seed))} -8C-8 -14 -16 -16 -26 -24C-18 -14 -14 -10 -16 -7Z`;
  return [
    { d: ellipse(0, 0, 30, 19), fill: 'softOrange', opacity: 0.6 },
    { d: tongue, fill: 'fxOrange', stroke: 'fxGold', width: 0.9, opacity: 0.9 },
    { d: ellipse(0, 0, 25, 9.5), fill: 'glowGold' },
    { d: upper + lower, stroke: 'fxRed', width: 4.2, opacity: 0.55 },
    { d: upper + lower, stroke: 'fxOrange', width: 3 },
    { d: upper + lower, stroke: 'fxGold', width: 1.4 },
    { d: forks, stroke: 'fxOrange', width: 1.8 },
    { d: forks, stroke: 'fxGold', width: 0.8 },
    { d: core, stroke: 'fxGold', width: 3.4 },
    { d: core, stroke: 'fxWhite', width: 1.6 },
  ];
}

/** The dragon's head, facing right with its jaws thrown open, the neck at the origin. Made of fire and light. */
const DRAGON_SKULL =
  'M-2 -12C6 -22 18 -28 30 -26C36 -25 40 -21 45 -18L66 -15Q72 -15 74 -11Q76 -6 72 -4L28 0C18 2 6 6 -2 10Z';
const DRAGON_SHADOW = 'M0 -3C12 -6 30 -6 50 -8L73 -6.4Q73.4 -4.6 72 -4L28 0C18 2 6 6 -2 10Z';
const DRAGON_JAW = 'M24 2C34 6 46 12 58 20L67 26Q69 29 65 30L50 27C36 23 22 18 8 12Z';
const DRAGON_MOUTH = 'M25 0.5L72 -4L66 26C50 18 36 10 25 2Z';
const DRAGON_TEETH =
  'M59 -3.2L62.4 6L65 -3.6ZM50 -2.4L52 2L53.6 -2.6ZM42 -1.6L44 2.4L45.6 -1.9ZM34 -0.8L35.6 2.4L37.2 -1Z' +
  'M53 15.6L55.6 7.6L58 17.6ZM43 10.4L45 5.4L47 11.6ZM35 6.6L36.6 3L38.4 7.6Z';
const DRAGON_HORNS =
  zig(27, -25, 6, -44, 3, 2.4, 61) + zig(6, -44, -16, -50, 3, 2, 62) + zig(10, -40, 2, -56, 2, 1.6, 63) +
  zig(36, -25, 24, -50, 3, 2.4, 64) + zig(24, -50, 6, -64, 3, 2, 65) + zig(26, -46, 32, -60, 2, 1.6, 66);
const DRAGON_WHISKERS = zig(72, -6, 46, 14, 4, 2.6, 67) + zig(46, 14, 14, 32, 5, 3, 68) + zig(70, -13, 48, -34, 4, 2.4, 69) + zig(48, -34, 22, -44, 4, 2.6, 70);
const DRAGON_MANE = 'M-2 -12L-26 -32L-12 -15L-38 -20L-10 -6L-40 0L-10 3L-32 18L-4 9L-16 26L0 10Z';


// ── the dead-calm pool ──────────────────────────────────────────────────────

/** How far the cloak reaches to the side at height `y`: it flares from the shoulders to the hem. */
const CLOAK_W: readonly (readonly [number, number])[] = [[-20, 4], [-14, 19], [-4, 24.5], [6, 28], [16, 30], [25, 31]];
function cloakWidth(y: number): number {
  for (let i = 1; i < CLOAK_W.length; i++) {
    const [y0, w0] = CLOAK_W[i - 1] ?? [0, 0];
    const [y1, w1] = CLOAK_W[i] ?? [0, 0];
    if (y <= y1) return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
  }
  return 31;
}
/** Hexagons for the patterned half of the cloak, only where they fall inside it. */
function hexes(r: number, pick: number): string {
  let d = '';
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 14; col++) {
      if ((row * 7 + col * 3) % 3 !== pick) continue;
      const x = 1.2 + col * r * 1.75 + (row % 2) * r * 0.87;
      const y = -17 + row * r * 1.5;
      if (y + r > 25 || x + r * 0.8 > cloakWidth(y)) continue;
      d += 'M' + [0, 1, 2, 3, 4, 5].map((i) => `${r2(x + Math.cos((Math.PI / 3) * i + Math.PI / 6) * r * 0.86)} ${r2(y + Math.sin((Math.PI / 3) * i + Math.PI / 6) * r * 0.86)}`).join('L') + 'Z';
    }
  }
  return d;
}
/** The cloak's outline: shoulders behind the head, flaring to the ground. */
const CLOAK_LEFT = 'M0 -20C-10 -20 -19 -14 -24.5 -4C-28 6 -30 16 -31 25L0 25Z';
const CLOAK_RIGHT = 'M0 -20C10 -20 19 -14 24.5 -4C28 6 30 16 31 25L0 25Z';


// ── the drifting mist ───────────────────────────────────────────────────────

/** Half the width of the great pot at height `y` above its foot (y runs 0 down to -64 at the lip). */
function potWidth(y: number): number {
  const h = -y;
  if (h < 3) return 15 + h * 1.4;
  if (h < 52) return 19 + 14 * Math.sin(((h - 3) / 49) * Math.PI * 0.92);
  if (h < 58) return 21 - (h - 52) * 1.1;
  return 15.4 + (h - 58) * 0.9;
}
/** A straight cut across the pot, as `y = at + slope * x`. */
type Cut = readonly [number, number];
const POT_TOP = -64;
const CUT_LOW: Cut = [-21, -0.16];
const CUT_HIGH: Cut = [-43, -0.13];
const cutY = (c: Cut, x: number): number => c[0] + c[1] * x;

/** The outline of the pot between two cuts (or the foot, or the lip), as a closed path. */
function potSlice(lo: Cut | null, hi: Cut | null): string {
  const N = 18;
  const left: string[] = [];
  const right: string[] = [];
  // Walk up the silhouette; keep the points between the cuts.
  for (let i = 0; i <= N; i++) {
    const y = (POT_TOP * i) / N;
    const w = potWidth(y);
    const inL = (lo === null || y <= cutY(lo, -w)) && (hi === null || y >= cutY(hi, -w));
    const inR = (lo === null || y <= cutY(lo, w)) && (hi === null || y >= cutY(hi, w));
    if (inL) left.push(`${r2(-w)} ${r2(y)}`);
    if (inR) right.push(`${r2(w)} ${r2(y)}`);
  }
  const edge = (c: Cut | null, fallback: number): [string, string] => {
    if (c === null) return [`${r2(-potWidth(fallback))} ${fallback}`, `${r2(potWidth(fallback))} ${fallback}`];
    // Where the cut meets each side, near enough.
    let yl = c[0];
    let yr = c[0];
    for (let n = 0; n < 4; n++) {
      yl = cutY(c, -potWidth(yl));
      yr = cutY(c, potWidth(yr));
    }
    return [`${r2(-potWidth(yl))} ${r2(yl)}`, `${r2(potWidth(yr))} ${r2(yr)}`];
  };
  const [bl, br] = edge(lo, 0);
  const [tl, tr] = edge(hi, POT_TOP);
  return `M${bl}L${left.join('L')}L${tl}L${tr}L${[...right].reverse().join('L')}L${br}Z`;
}

/** A blue band painted round the pot at height `y`, a wave along it, kept to the part between two cuts. */
function potBand(y: number, amp: number, lo: Cut | null, hi: Cut | null): string {
  const w = potWidth(y) - 1.5;
  let d = '';
  let pen = false;
  for (let i = 0; i <= 16; i++) {
    const x = -w + (2 * w * i) / 16;
    const yy = y + amp * Math.sin(i * 1.3);
    const inside = (lo === null || yy < cutY(lo, x) - 1) && (hi === null || yy > cutY(hi, x) + 1);
    if (inside) {
      d += `${pen ? 'L' : 'M'}${r2(x)} ${r2(yy)}`;
      pen = true;
    } else pen = false;
  }
  return d;
}

/** A line running up the pot just inside one side (`inset` < 0 the right side, > 0 the left), kept between two cuts. */
function potSide(lo: Cut | null, hi: Cut | null, inset: number): string {
  let d = '';
  let pen = false;
  for (let i = 1; i < 18; i++) {
    const y = (POT_TOP * i) / 18;
    const x = inset < 0 ? potWidth(y) + inset : -potWidth(y) + inset;
    const inside = (lo === null || y < cutY(lo, x) - 1.2) && (hi === null || y > cutY(hi, x) + 1.2);
    if (inside) {
      d += `${pen ? 'L' : 'M'}${r2(x)} ${r2(y)}`;
      pen = true;
    } else pen = false;
  }
  return d;
}

/** One piece of the pot: white glaze, a blue pattern, a shadow side and a shine. */
function potPiece(lo: Cut | null, hi: Cut | null): Shape[] {
  const body = potSlice(lo, hi);
  const bands = potBand(-8, 0, lo, hi) + potBand(-30, 2.2, lo, hi) + potBand(-36, 2.2, lo, hi) + potBand(-50, 0, lo, hi);
  const fine = potBand(-14, 1.4, lo, hi) + potBand(-24, 1.4, lo, hi) + potBand(-44, 1.2, lo, hi);
  return [
    { d: body, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: bands, stroke: 'fxBlue', width: 2.2 },
    { d: fine, stroke: 'fxBlue', width: 0.9, opacity: 0.8 },
    { d: body, fill: 'fxBlue', opacity: 0.12 },
    { d: potSide(lo, hi, -3.5), stroke: 'fxBlack', width: 4.5, opacity: 0.13 },
    { d: potSide(lo, hi, 4.5), stroke: 'fxWhite', width: 2.4, opacity: 0.9 },
    { d: body, stroke: 'outline', width: O },
  ];
}
/** The fresh face of a cut, a sliver of bare white clay along it. */
function cutFace(c: Cut): string {
  const w = potWidth(c[0]) - 1;
  return `M${-w} ${r2(cutY(c, -w))}L${w} ${r2(cutY(c, w))}`;
}

/** A soft bank of mist lying along the ground, the ground line at y = 0: no edges anywhere. */
function mistBank(seed: number): Shape[] {
  const shapes: Shape[] = [];
  shapes.push({ d: ellipse(0, -10, 110, 22), fill: 'softCyan', opacity: 0.22 });
  for (let i = 0; i < 8; i++) {
    const x = -78 + 22 * i + 14 * (noise(i, seed) - 0.5);
    const rx = 28 + 18 * noise(i, seed + 2);
    const ry = 12 + 10 * noise(i, seed + 4);
    shapes.push({ d: ellipse(r2(x), r2(-ry * 0.55), r2(rx), r2(ry)), fill: i % 3 === 1 ? 'softCyan' : 'softWhite', opacity: i % 3 === 1 ? 0.24 : 0.34 });
  }
  shapes.push({ d: ellipse(0, -8, 90, 14), fill: 'softGreen', opacity: 0.14 });
  return shapes;
}


// ── the gale ────────────────────────────────────────────────────────────────

/** The boulder's outline, round its middle at (0, -36): lumpy, flat-bottomed, foot at the origin. */
function rockOutline(): number[] {
  const pts: number[] = [];
  const n = 22;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + 0.08 * Math.sin(a * 3 + 0.6) + 0.05 * Math.sin(a * 5 + 2.1);
    const x = Math.cos(a) * 44 * r;
    const y = Math.min(0, -36 + Math.sin(a) * 38 * r);
    pts.push(r2(x), r2(y));
  }
  return pts;
}
const ROCK = rockOutline();
/** The line the boulder splits along: through these two points, top-left to bottom-right. */
const SPLIT: readonly [number, number, number, number] = [-20, -78, 18, 2];

/** Keep the part of a polygon (x, y pairs) on one side of the split line: `side` 1 or -1. */
function clipSide(pts: readonly number[], side: number): number[] {
  const [x0, y0, x1, y1] = SPLIT;
  const f = (x: number, y: number): number => side * ((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0));
  const out: number[] = [];
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = pts[i * 2] ?? 0;
    const ay = pts[i * 2 + 1] ?? 0;
    const bx = pts[((i + 1) % n) * 2] ?? 0;
    const by = pts[((i + 1) % n) * 2 + 1] ?? 0;
    const fa = f(ax, ay);
    const fb = f(bx, by);
    if (fa <= 0) out.push(ax, ay);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) {
      const t = fa / (fa - fb);
      out.push(r2(ax + (bx - ax) * t), r2(ay + (by - ay) * t));
    }
  }
  return out;
}
const poly = (pts: readonly number[]): string => {
  let d = '';
  for (let i = 0; i < pts.length; i += 2) d += `${i === 0 ? 'M' : 'L'}${pts[i]} ${pts[i + 1]}`;
  return d + 'Z';
};
/** Lines kept to one side of the split, so each half carries its own cracks. */
function sideLines(lines: readonly (readonly [number, number, number, number])[], side: number): string {
  const [x0, y0, x1, y1] = SPLIT;
  let d = '';
  for (const [ax, ay, bx, by] of lines) {
    const fa = side * ((x1 - x0) * (ay - y0) - (y1 - y0) * (ax - x0));
    const fb = side * ((x1 - x0) * (by - y0) - (y1 - y0) * (bx - x0));
    if (fa <= 0 && fb <= 0) d += `M${ax} ${ay}L${bx} ${by}`;
  }
  return d;
}
const ROCK_CRACKS: readonly (readonly [number, number, number, number])[] = [
  [-34, -50, -26, -44], [-26, -44, -28, -36], [-30, -18, -22, -12], [-12, -66, -6, -60], [24, -58, 32, -52],
  [32, -52, 30, -44], [26, -22, 34, -16], [8, -10, 14, -4], [-40, -30, -36, -26], [10, -40, 16, -36],
];
const ROCK_SHINE: readonly (readonly [number, number, number, number])[] = [[-36, -52, -30, -60], [-30, -60, -20, -67], [-20, -67, -8, -72], [-8, -72, 4, -74]];
/** One half of the boulder (`side` 1 the lower-left, -1 the upper-right), or the whole of it for `side` 0. */
function rockPart(side: number): Shape[] {
  const outline = side === 0 ? ROCK : clipSide(ROCK, side);
  const shade = side === 0 ? clipSideAt(ROCK, 14) : clipSideAt(outline, 14);
  const lines = side === 0 ? sideLines(ROCK_CRACKS, 1) + sideLines(ROCK_CRACKS, -1) : sideLines(ROCK_CRACKS, side);
  const d = poly(outline);
  return [
    { d, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: poly(shade), fill: 'fxBlack', opacity: 0.22 },
    { d: side === 0 ? sideLines(ROCK_SHINE, 1) + sideLines(ROCK_SHINE, -1) : sideLines(ROCK_SHINE, side) || 'M0 0L0 0', stroke: 'fxWhite', width: 2.4, opacity: 0.55 },
    { d: lines, stroke: 'outline', width: 1.3, opacity: 0.7 },
    { d, stroke: 'outline', width: O },
  ];
}
/** The shadow side: the part of a polygon right of `x`. */
function clipSideAt(pts: readonly number[], x: number): number[] {
  const out: number[] = [];
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = pts[i * 2] ?? 0;
    const ay = pts[i * 2 + 1] ?? 0;
    const bx = pts[((i + 1) % n) * 2] ?? 0;
    const by = pts[((i + 1) % n) * 2 + 1] ?? 0;
    if (ax >= x) out.push(ax, ay);
    if ((ax < x && bx > x) || (ax > x && bx < x)) {
      const t = (x - ax) / (bx - ax);
      out.push(r2(x), r2(ay + (by - ay) * t));
    }
  }
  return out;
}

/** A towering whirlwind of cuts: crescents of green and white wind stacked and widening upward. Ground at y = 0. */
function tornado(seed: number): Shape[] {
  let green = '';
  let white = '';
  let back = '';
  for (let i = 0; i < 9; i++) {
    const y = -8 - i * 19;
    const w = 22 + i * 8.5;
    const off = (noise(i, seed) - 0.5) * 16;
    const span = 0.55 + 0.35 * noise(i, seed + 1);
    const x0 = off - w * span;
    const x1 = off + w * span;
    const sag = 6 + 3 * noise(i, seed + 2);
    const lean = (noise(i, seed + 3) - 0.5) * 8;
    // A tapered crescent: the front of a ring of wind, swept round.
    const c = `M${r2(x0)} ${r2(y + lean)}Q${r2(off)} ${r2(y + sag * 2)} ${r2(x1)} ${r2(y - lean)}Q${r2(off)} ${r2(y + sag)} ${r2(x0)} ${r2(y + lean)}Z`;
    if (i % 3 === 1) white += c;
    else green += c;
    // The back of the ring, fainter, curving the other way.
    const bx0 = -off - w * 0.7;
    const bx1 = -off + w * 0.7;
    back += `M${r2(bx0)} ${r2(y + 2)}Q${r2(-off)} ${r2(y - sag * 1.4)} ${r2(bx1)} ${r2(y + 2)}`;
  }
  return [
    { d: 'M-24 0L-100 -180L100 -180L24 0Z', fill: 'softGreen', opacity: 0.35 },
    { d: ellipse(0, -90, 70, 96), fill: 'softWhite', opacity: 0.12 },
    { d: back, stroke: 'fxGreen', width: 1.6, opacity: 0.45 },
    { d: green, fill: 'fxGreen', opacity: 0.85 },
    { d: white, fill: 'fxWhite', opacity: 0.9 },
    { d: green, stroke: 'fxWhite', width: 0.6, opacity: 0.6 },
    { d: ellipse(0, -3, 46, 6), fill: 'softGreen', opacity: 0.45 },
  ];
}

/** A beetle with a great horn, side on, facing right, its legs at the origin: `step` picks the leg positions. */
function beetle(step: number): Shape[] {
  const legs =
    step === 0
      ? 'M-5 1L-8 5L-10 6M0 1.4L-1 5.6L-3 7M5 1L7 5L9 6'
      : 'M-5 1L-6 5.4L-8 7M0 1.4L1 5.6L0 7.4M5 1L8 4.6L11 5';
  return [
    { d: legs, stroke: 'outline', width: 2.2 },
    { d: legs, stroke: 'fxBrown', width: 1.1 },
    { d: 'M-9 0Q-10 -7 -2 -8.4Q6 -9 8 -3Q9 1 4 1.4L-6 1.4Q-9 1.4 -9 0Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-8 -1Q-8 -6 -2 -7.4', stroke: 'fxOrange', width: 1, opacity: 0.7 },
    { d: 'M-4 -6.6Q0 -7.6 3 -6.6', stroke: 'fxWhite', width: 1, opacity: 0.85 },
    { d: 'M-1 -8.2L-1.4 1.2', stroke: 'outline', width: 0.7, opacity: 0.6 },
    { d: 'M7 -3.6Q10 -4 11 -2Q11.6 0.6 9 1.2L6 1.2Z', fill: 'fxBrown', stroke: 'outline', width: 0.9 },
    { d: 'M9.6 -3Q13 -7 12.4 -12Q14.6 -8 13.2 -4Q12 -2.2 10.6 -1.6Z', fill: 'fxBrown', stroke: 'outline', width: 0.9 },
    { d: 'M12.8 -10Q13.4 -7.4 12.6 -5', stroke: 'fxWhite', width: 0.6, opacity: 0.7 },
  ];
}

const sprites = {
  /** The blade of the thunder form: steel with lightning down it, a gold guard. Grip at the origin. */
  p30ThunderBlade: blade('fxGold', 'fxGold', THUNDER_MARKS),
  /** Its scabbard, empty, mouth at the origin. */
  p30ThunderSaya: scabbard('fxBlack', 'fxGold'),
  /** The sheathed sword: hilt and guard forward of the origin, the scabbard running back. */
  p30ThunderSheathed: [
    ...scabbard('fxBlack', 'fxGold'),
    { d: 'M2 -2.1L16 -2.1L16 2.1L2 2.1Z', fill: 'fxBlack', stroke: 'outline', width: 1.1 },
    { d: 'M4 -2L6.5 2M6.5 -2L9 2M9 -2L11.5 2M11.5 -2L14 2M4 2L6.5 -2M6.5 2L9 -2M9 2L11.5 -2M11.5 2L14 -2', stroke: 'fxWhite', width: 0.55, opacity: 0.75 },
    { d: 'M16 -1.8L17.6 -1.8L17.6 1.8L16 1.8Z', fill: 'metalShade', stroke: 'outline', width: 0.8 },
    { d: ellipse(1.4, 0.05, 1.7, 5.2), fill: 'fxGold', stroke: 'outline', width: 1.1 },
  ],
  /** Yellow electricity crackling along the ground round its feet, the ground line at y = 0. */
  p30CrackleA: [
    { d: ellipse(0, -4, 40, 9), fill: 'softGold', opacity: 0.8 },
    { d: zig(-34, -1, -14, -12, 5, 3, 1) + zig(-14, -12, 2, -2, 4, 3, 2) + zig(6, -1, 22, -15, 5, 3, 3) + zig(22, -15, 34, -2, 4, 2.6, 4), stroke: 'fxOrange', width: 2.6 },
    { d: zig(-34, -1, -14, -12, 5, 3, 1) + zig(-14, -12, 2, -2, 4, 3, 2) + zig(6, -1, 22, -15, 5, 3, 3) + zig(22, -15, 34, -2, 4, 2.6, 4), stroke: 'fxGold', width: 1.4 },
    { d: zig(-14, -12, -10, -22, 3, 2, 5) + zig(22, -15, 27, -24, 3, 2, 6) + zig(-26, -6, -32, -14, 3, 1.6, 7), stroke: 'fxGold', width: 1.1 },
    { d: zig(-30, -2, -14, -11, 4, 2.4, 1) + zig(10, -3, 22, -14, 4, 2.4, 3), stroke: 'fxWhite', width: 0.7 },
  ],
  p30CrackleB: [
    { d: ellipse(0, -4, 40, 9), fill: 'softGold', opacity: 0.8 },
    { d: zig(-36, -2, -22, -16, 5, 3, 11) + zig(-22, -16, -6, -3, 4, 3, 12) + zig(0, -2, 14, -10, 4, 3, 13) + zig(14, -10, 32, -3, 5, 2.6, 14), stroke: 'fxOrange', width: 2.6 },
    { d: zig(-36, -2, -22, -16, 5, 3, 11) + zig(-22, -16, -6, -3, 4, 3, 12) + zig(0, -2, 14, -10, 4, 3, 13) + zig(14, -10, 32, -3, 5, 2.6, 14), stroke: 'fxGold', width: 1.4 },
    { d: zig(-22, -16, -18, -26, 3, 2, 15) + zig(14, -10, 10, -21, 3, 2, 16) + zig(28, -4, 36, -12, 3, 1.6, 17), stroke: 'fxGold', width: 1.1 },
    { d: zig(-34, -3, -22, -15, 4, 2.4, 11) + zig(2, -3, 14, -9, 4, 2.4, 13), stroke: 'fxWhite', width: 0.7 },
  ],
  /** The dragon's head: open jaws white-hot inside, horns and mane of forked lightning, a white eye. */
  p30DragonHead: [
    { d: ellipse(26, -8, 52, 38), fill: 'softOrange', opacity: 0.55 },
    { d: DRAGON_MANE, fill: 'fxOrange', stroke: 'fxGold', width: 1.2 },
    { d: DRAGON_HORNS, stroke: 'fxOrange', width: 4.6 },
    { d: DRAGON_HORNS, stroke: 'fxGold', width: 2.4 },
    { d: DRAGON_WHISKERS, stroke: 'fxOrange', width: 2.8 },
    { d: DRAGON_WHISKERS + DRAGON_HORNS, stroke: 'fxWhite', width: 0.8 },
    { d: DRAGON_JAW, fill: 'fxOrange', stroke: 'fxRed', width: 1.4 },
    { d: DRAGON_MOUTH, fill: 'glowWhite' },
    { d: DRAGON_TEETH, fill: 'fxWhite', stroke: 'fxRed', width: 0.6 },
    { d: DRAGON_SKULL, fill: 'fxGold', stroke: 'fxRed', width: 1.4 },
    { d: DRAGON_SHADOW, fill: 'fxOrange' },
    { d: 'M8 -17C16 -23 26 -25 32 -24M47 -15.6L65 -13' + zig(6, -8, 44, -11, 6, 2, 71), stroke: 'fxWhite', width: 1.3, opacity: 0.9 },
    { d: 'M30 -16Q37 -22.4 45 -18.4Q38 -13 30 -16Z', fill: 'fxWhite', stroke: 'fxRed', width: 1 },
    { d: 'M27 -24.6L47 -19.4M38.6 -20.4L39.2 -15M69.6 -10.6L71 -9.4', stroke: 'fxRed', width: 1.8 },
  ],
  p30DragonLinkA: dragonLink(1),
  p30DragonLinkB: dragonLink(7),
  /** The tail: the lightning thins and forks, lying along +x toward the body. */
  p30DragonTail: [
    { d: ellipse(-6, 0, 26, 14), fill: 'softOrange', opacity: 0.7 },
    { d: 'M18 -9L-4 -4L-18 -10L-10 -2L-30 0L-10 2L-20 10L-4 4L18 8Z', fill: 'fxOrange', stroke: 'fxRed', width: 1 },
    { d: 'M16 -4.6L-4 -1.6L-14 -4L-8 0L-14 4L-4 1.8L16 4Z', fill: 'fxGold' },
    { d: zig(18, 0, -28, 0, 7, 2.6, 31), stroke: 'fxWhite', width: 1.6 },
  ],
  /** One great talon of lightning reaching forward, the wrist at the origin. */
  p30DragonClaw: [
    { d: ellipse(8, 4, 18, 13), fill: 'softOrange', opacity: 0.7 },
    { d: 'M-6 -4L8 -2L20 -8L16 -2L24 2L16 4L20 12L8 6L-6 6Z', fill: 'fxOrange', stroke: 'fxRed', width: 1 },
    { d: 'M18 -8L27 -10L22 -6ZM22 2L31 2L24 5ZM18 12L26 16L19 15Z', fill: 'fxWhite', stroke: 'fxGold', width: 0.8 },
    { d: zig(-6, 1, 20, 0, 5, 2, 33), stroke: 'fxWhite', width: 1.1 },
  ],
  /** Sparks the dragon breaks into: a hot gold point. */
  p30Ember: [
    { d: circle(0, 0, 4.4), fill: 'glowGold' },
    { d: 'M0 -3.4L0.8 -0.8L3.4 0L0.8 0.8L0 3.4L-0.8 0.8L-3.4 0L-0.8 -0.8Z', fill: 'fxWhite' },
  ],
  /** A forked spark of lightning, for the air round the dragon. */
  p30Fork: [
    { d: zig(-9, -6, 0, 0, 3, 2, 41) + zig(0, 0, 8, 7, 3, 2, 42) + zig(0, 0, 9, -4, 2, 1.6, 43), stroke: 'fxGold', width: 1.8 },
    { d: zig(-9, -6, 0, 0, 3, 2, 41) + zig(0, 0, 8, 7, 3, 2, 42), stroke: 'fxWhite', width: 0.7 },
  ],
  /** A rise of earth for the target to stand on, the ground line at y = 0. */
  p30Rise: [
    { d: ellipse(0, -1, 74, 6), fill: 'softBlack', opacity: 0.35 },
    { d: 'M-66 0C-50 -2 -40 -15 -12 -16C14 -17 40 -12 66 0Z', fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M-44 -6C-30 -13 -10 -13 12 -13C30 -12 44 -8 56 -3', stroke: 'woodLight', width: 1.2, opacity: 0.5 },
    { d: 'M-40 -8C-28 -15 -8 -16 14 -16C30 -15 42 -11 52 -6L50 -3C38 -8 24 -12 10 -12C-8 -12 -26 -11 -38 -5Z', fill: 'leaf' },
    { d: 'M-32 -10L-30 -16L-28 -10M-20 -13L-17 -20L-15 -13M-4 -15L-2 -21L0 -15M20 -15L23 -21L24 -14M36 -11L39 -17L40 -10', stroke: 'leaf', width: 1.4 },
    { d: 'M-26 -4L-22 -5M2 -6L8 -7M26 -5L30 -4', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  /**
   * A straw training dummy, the upper part: a round straw head, a rope at the
   * neck and the top of the bundle down to a diagonal cut. Its foot is at the
   * origin; draw it with `p30DummyBase` and they make the whole dummy.
   */
  p30DummyTop: [
    { d: 'M-12 -62Q0 -66 12 -62L14 -44L-14 -56Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-9 -61.5L-9 -55.07M-4.5 -61.5L-4.5 -53.14M0 -61.5L0 -51.2M4.5 -61.5L4.5 -49.27M9 -61.5L9 -47.33', stroke: 'wood', width: 0.9, opacity: 0.8 },
    { d: 'M6 -61L12 -60.6L13.4 -46.5L8 -48.6Z', fill: 'wood', opacity: 0.35 },
    { d: 'M-12.6 -59.4Q0 -62.6 12.6 -59.4L12.8 -56.6Q0 -59.6 -12.8 -56.6Z', fill: 'fxBrown', stroke: 'outline', width: 0.9 },
    { d: 'M-14 -56L14 -44', stroke: 'woodLight', width: 1.4 },
    { d: 'M-4 -63L4 -63L3 -66L-3 -66Z', fill: 'fxBrown', stroke: 'outline', width: 0.9 },
    { d: circle(0, -74, 9.6), fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-6 -81Q-9 -74 -6 -67M-2 -83Q-4 -74 -2 -65M2.5 -83Q1 -74 2.5 -65M6.5 -80Q4.5 -74 6.5 -67', stroke: 'wood', width: 0.85, opacity: 0.75 },
    { d: 'M3 -82Q9 -78 9 -72Q8 -68 5 -66Q8 -72 3 -82Z', fill: 'wood', opacity: 0.35 },
    { d: 'M-2 -83L-5 -91M0 -83.6L0 -92M2 -83L5 -91', stroke: 'woodLight', width: 1.6 },
    { d: 'M-2 -83L-5 -91M0 -83.6L0 -92M2 -83L5 -91', stroke: 'wood', width: 0.6 },
    { d: 'M-3.4 -83.4L3.4 -83.4', stroke: 'fxBrown', width: 2 },
  ],
  /** The lower part of the dummy: the bundle from the cut down, a crossbar, rope bands, the post. */
  p30DummyBase: [
    { d: ellipse(0, -1, 14, 2.4), fill: 'softBlack', opacity: 0.5 },
    { d: 'M-2.6 -18L2.6 -18L2.4 0L-2.4 0Z', fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: 'M-27 -40L27 -40L27 -36L-27 -36Z', fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: 'M-14 -56L14 -44L13.5 -18Q0 -14 -13.5 -18Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-9 -52.47L-9 -19M-4.5 -50.54L-4.5 -19M0 -48.6L0 -19M4.5 -46.66L4.5 -19M9 -44.73L9 -19', stroke: 'wood', width: 0.9, opacity: 0.8 },
    { d: 'M7 -45.2L13.8 -44L13.4 -18.6L7.4 -17.2Z', fill: 'wood', opacity: 0.35 },
    { d: 'M-13.8 -41Q0 -38 13.8 -41L13.8 -36.4Q0 -33.4 -13.8 -36.4Z', fill: 'fxBrown', stroke: 'outline', width: 0.9 },
    { d: 'M-13.6 -27Q0 -24 13.6 -27L13.6 -22.6Q0 -19.6 -13.6 -22.6Z', fill: 'fxBrown', stroke: 'outline', width: 0.9 },
    { d: 'M-14 -56L14 -44', stroke: 'woodLight', width: 1.4 },
    { d: 'M-27 -40L-29 -38L-27 -36M27 -40L29 -38L27 -36', stroke: 'outline', width: 1.1 },
  ],
  /** The cut showing an instant before it opens: a hairline of white light along it. */
  p30CutGlint: [
    { d: tilted(0, -50, 30, 5, 23.2), fill: 'softWhite' },
    { d: 'M-22 -59.4L22 -40.6L21 -40.4L-22 -58.8Z', fill: 'fxWhite' },
  ],
  /** A scorched burst where it pushed off, ground line at y = 0, hot cracks running out of it. */
  p30Scorch: [
    { d: ellipse(0, -1.4, 26, 3.4), fill: 'softBlack', opacity: 0.85 },
    { d: ellipse(0, -1, 13, 1.8), fill: 'fxBlack', opacity: 0.6 },
    { d: zig(-4, -1, -24, -0.6, 4, 1.2, 51) + zig(4, -1, 26, -1.4, 4, 1.2, 52) + zig(0, -1.6, 10, -2.6, 3, 0.8, 53), stroke: 'fxOrange', width: 1.2 },
    { d: zig(-4, -1, -16, -0.8, 3, 1, 51) + zig(4, -1, 15, -1.2, 3, 1, 52), stroke: 'fxGold', width: 0.6 },
  ],
  /** The draw: a crescent of gold light where the blade came out and up, lying open to the left. */
  p30DrawArc: [
    { d: 'M-30 18Q-6 -2 34 -22Q4 6 -30 22Z', fill: 'softGold' },
    { d: 'M-30 18Q-6 -2 34 -22', stroke: 'fxOrange', width: 4.4, opacity: 0.7 },
    { d: 'M-30 18Q-6 -2 34 -22', stroke: 'fxGold', width: 2.6 },
    { d: 'M-24 15Q-4 0 30 -19', stroke: 'fxWhite', width: 1.1 },
  ],
  /** Light thrown along the ground, the ground line at y = 0: stretch it with `sx`. */
  p30GroundGold: [{ d: ellipse(0, -2, 100, 7), fill: 'softOrange' }],
  /** A big tear, glistening. */
  p30Tear: [
    { d: 'M0 -4.6Q3.6 0 3.2 2.4Q2.8 5 0 5Q-2.8 5 -3.2 2.4Q-3.6 0 0 -4.6Z', fill: 'fxCyan', stroke: 'outline', width: 0.8, opacity: 0.9 },
    { d: 'M-1.2 1.2Q-1.4 3 0 3.6', stroke: 'fxWhite', width: 0.9 },
  ],
  /** The blade of the water form: blue at the edge, a ripple down the steel. Grip at the origin. */
  p30WaterBlade: blade('fxBlue', 'metalShade', [{ d: 'M10 0.6Q16 -0.6 22 0.4T34 0T46 -1.6', stroke: 'fxCyan', width: 0.8 }]),
  /**
   * A cloak worn behind the body: the left half plain wine red, the right half
   * a pattern of small hexagons in three colours. Only its sides and hem show.
   */
  p30SplitCloak: [
    { d: CLOAK_LEFT, fill: 'fxRed', stroke: 'outline', width: O },
    { d: CLOAK_LEFT, fill: 'fxBlack', opacity: 0.35 },
    { d: 'M-22 -2C-25 8 -27 16 -28 24', stroke: 'fxBlack', width: 1.1, opacity: 0.45 },
    { d: CLOAK_RIGHT, fill: 'fxGold', stroke: 'outline', width: O },
    { d: hexes(2.7, 0), fill: 'fxGreen' },
    { d: hexes(2.7, 1), fill: 'fxOrange' },
    { d: hexes(2.7, 2), fill: 'fxGold', stroke: 'outline', width: 0.5 },
    { d: CLOAK_RIGHT, stroke: 'outline', width: O },
    { d: 'M0 -20L0 25', stroke: 'outline', width: 1.2 },
  ],
  /** A pool of perfectly still water round its feet, ground line at y = 0: no ripples, a mirror's glint. */
  p30Pool: [
    { d: ellipse(0, -1.4, 96, 8), fill: 'softCyan', opacity: 0.55 },
    { d: ellipse(0, -1.4, 74, 5.6), fill: 'softWhite', opacity: 0.55 },
    { d: ellipse(0, -1.6, 56, 3.4), fill: 'softBlue', opacity: 0.35 },
    { d: 'M-58 -3.4Q-30 -4.4 -8 -4.2L-8 -3.6Q-30 -3.8 -58 -2.8Z', fill: 'fxWhite', opacity: 0.7 },
    { d: 'M18 -3.8L46 -3.4L46 -2.9L18 -3.2Z', fill: 'fxWhite', opacity: 0.5 },
  ],
  /**
   * The still water stretching away to the horizon behind it: a soft pale
   * band, a hairline horizon and long flat glints. Fades out at every edge.
   */
  p30CalmSea: [
    { d: ellipse(0, 0, 170, 40), fill: 'softCyan', opacity: 0.28 },
    { d: ellipse(0, 6, 140, 22), fill: 'softWhite', opacity: 0.22 },
    { d: 'M-120 -8Q0 -9.4 120 -8Q0 -7.2 -120 -8Z', fill: 'fxWhite', opacity: 0.55 },
    { d: 'M-80 2Q-60 1.6 -40 2Q-60 2.5 -80 2ZM30 6Q56 5.5 82 6Q56 6.5 30 6ZM-34 14Q-12 13.5 10 14Q-12 14.6 -34 14Z', fill: 'fxWhite', opacity: 0.4 },
  ],
  /** The reach of its blade: a faint arc of still water standing round it, the ground line at y = 0. */
  p30Reach: [
    { d: 'M-66 0A66 66 0 0 1 66 0', stroke: 'fxCyan', width: 3.4, opacity: 0.18 },
    { d: 'M-66 0A66 66 0 0 1 66 0', stroke: 'fxWhite', width: 0.8, opacity: 0.4 },
  ],
  /** A hardened red thread lashing in, its sharp tip at the origin, trailing back along -x. Stretch it with `sx`. */
  p30Thread: [
    { d: 'M-140 1.6Q-70 -4 -2 -1.2L-2 1.2Q-70 -1.6 -140 4.4Z', fill: 'softRed', opacity: 0.6 },
    { d: 'M-140 3Q-70 -2.6 -3 0', stroke: 'fxRed', width: 2 },
    { d: 'M-140 2.4Q-70 -3.2 -3 -0.6', stroke: 'fxPink', width: 0.6, opacity: 0.7 },
    { d: 'M-5 -1.4L2 0L-5 1.4Z', fill: 'fxRed', stroke: 'outline', width: 0.5 },
  ],
  /** A cut length of thread, falling. */
  p30ThreadBit: [
    { d: 'M-9 1Q0 -1.6 9 0.6', stroke: 'outline', width: 2.8, opacity: 0.35 },
    { d: 'M-9 1Q0 -1.6 9 0.6', stroke: 'fxRed', width: 1.9 },
  ],
  /** One flick of the blade: a short white arc of water, a few beads thrown off it. Centred on the cut, lying across +y. */
  p30WaterArc: [
    { d: 'M-16 4Q0 -8 16 4Q0 -3 -16 4Z', fill: 'softCyan' },
    { d: 'M-16 4Q0 -8 16 4', stroke: 'fxCyan', width: 2.8, opacity: 0.7 },
    { d: 'M-13 2.6Q0 -6.4 13 2.6', stroke: 'fxWhite', width: 1.3 },
    { d: circle(-17, 6, 1) + circle(18, 7, 0.8) + circle(10, -5, 0.7), fill: 'fxWhite' },
  ],
  /** One clear drop of water. */
  p30Drop: [
    { d: 'M0 -4.4Q3.2 0 3 2.2Q2.6 4.6 0 4.6Q-2.6 4.6 -3 2.2Q-3.2 0 0 -4.4Z', fill: 'fxCyan', stroke: 'outline', width: 0.7, opacity: 0.85 },
    { d: 'M-1.1 1Q-1.3 2.8 0 3.3', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A single ring spreading on still water, seen flat; grow it as a particle. */
  p30Ripple: [
    { d: ellipse(0, 0, 20, 2.6), stroke: 'fxWhite', width: 0.9 },
    { d: ellipse(0, 0, 17, 2.1), stroke: 'fxCyan', width: 0.6, opacity: 0.6 },
  ],
  /** The blade of the mist form: pale mint steel, misty white at the edge. Grip at the origin. */
  p30MistBlade: blade('fxCyan', 'fxGreen', [{ d: 'M10 -0.2Q26 -1.2 44 -2.6', stroke: 'fxWhite', width: 1.1, opacity: 0.7 }, { d: 'M12 0.9Q28 0.2 45 -1.2', stroke: 'fxGreen', width: 0.6, opacity: 0.7 }]),
  /** Long straight hair hanging behind it to the ground, black fading to mint at the tips. */
  p30MistHair: [
    { d: 'M-4 -28C-22 -27 -31 -12 -32 4C-33 14 -33 20 -34 25L-26 24C-27 14 -24 -4 -12 -18Z', fill: 'fxBlack', stroke: 'fxCyan', width: 0.9 },
    { d: 'M4 -28C22 -27 31 -12 32 4C33 14 33 20 34 25L26 24C27 14 24 -4 12 -18Z', fill: 'fxBlack', stroke: 'fxCyan', width: 0.9 },
    { d: 'M-32.6 10C-33 16 -33.4 21 -34 25L-26 24C-26.4 20 -26.2 15 -25.6 10Z', fill: 'fxCyan', opacity: 0.85 },
    { d: 'M32.6 10C33 16 33.4 21 34 25L26 24C26.4 20 26.2 15 25.6 10Z', fill: 'fxCyan', opacity: 0.85 },
    { d: 'M-33 17C-33.2 20 -33.6 22 -34 25L-26 24C-26.3 22 -26.2 19 -26 17Z', fill: 'fxGreen', opacity: 0.6 },
    { d: 'M33 17C33.2 20 33.6 22 34 25L26 24C26.3 22 26.2 19 26 17Z', fill: 'fxGreen', opacity: 0.6 },
    { d: 'M-28 -10C-30 0 -30 12 -30 22M28 -10C30 0 30 12 30 22M-20 -20C-26 -10 -28 2 -28.4 12', stroke: 'fxGrey', width: 0.7, opacity: 0.6 },
  ],
  /** The great pot, whole, blue on white, its foot at the origin. */
  p30PotWhole: [
    ...potPiece(null, null),
    { d: ellipse(0, POT_TOP, 16.2, 2.6), fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, POT_TOP + 0.6, 12, 1.4), fill: 'fxBlue', opacity: 0.5 },
    { d: ellipse(0, 0, 18, 2.4), fill: 'softBlack', opacity: 0.4 },
  ],
  /** The pot in three pieces, cut on two slants: foot at the origin for each. */
  p30PotLow: [...potPiece(null, CUT_LOW), { d: ellipse(0, 0, 18, 2.4), fill: 'softBlack', opacity: 0.4 }],
  p30PotMid: potPiece(CUT_LOW, CUT_HIGH),
  p30PotTop: [
    ...potPiece(CUT_HIGH, null),
    { d: ellipse(0, POT_TOP, 16.2, 2.6), fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, POT_TOP + 0.6, 12, 1.4), fill: 'fxBlue', opacity: 0.5 },
  ],
  /** Hairlines of light along both cuts, the instant before the pieces part. */
  p30PotCuts: [
    { d: cutFace(CUT_LOW) + cutFace(CUT_HIGH), stroke: 'fxCyan', width: 3.4, opacity: 0.5 },
    { d: cutFace(CUT_LOW) + cutFace(CUT_HIGH), stroke: 'fxWhite', width: 1.2 },
  ],
  p30MistA: mistBank(3),
  p30MistB: mistBank(8),
  p30MistC: mistBank(13),
  /**
   * A long curving slash hanging in the mist, lying open downward, centred on
   * the origin: mint light with a white core, a green haze along it.
   */
  p30MistArc: [
    { d: 'M-46 10Q0 -24 46 10Q0 -12 -46 10Z', fill: 'softCyan', opacity: 0.9 },
    { d: 'M-46 10Q0 -24 46 10', stroke: 'fxGreen', width: 5, opacity: 0.25 },
    { d: 'M-46 10Q0 -24 46 10', stroke: 'fxCyan', width: 2.8, opacity: 0.85 },
    { d: 'M-40 7.4Q0 -20.6 40 7.4', stroke: 'fxWhite', width: 1.2 },
  ],
  /** A wisp of mist breaking off a bank and drifting. */
  p30Wisp: [
    { d: ellipse(0, 0, 26, 10), fill: 'softWhite', opacity: 0.5 },
    { d: ellipse(6, -3, 14, 6), fill: 'softCyan', opacity: 0.35 },
  ],
  /** A small, lazy cloud drifting by, outlined faintly so it holds on a light page. */
  p30Cloud: [
    { d: 'M-22 6Q-30 6 -30 0Q-30 -7 -21 -7Q-20 -15 -10 -15Q-4 -22 6 -18Q14 -22 18 -13Q28 -14 28 -4Q32 6 22 6Z', fill: 'fxWhite', stroke: 'fxCyan', width: 1.2 },
    { d: 'M-20 6Q-6 9 22 6', stroke: 'fxCyan', width: 1, opacity: 0.6 },
    { d: 'M-12 -10Q-6 -14 2 -12', stroke: 'fxCyan', width: 0.9, opacity: 0.5 },
  ],
  /** The blade of the wind form: green at the edge, wind lines down the steel. Grip at the origin. */
  p30WindBlade: blade('fxGreen', 'metalShade', [{ d: 'M12 0.4Q20 -1.6 26 0.2M30 -0.4Q38 -2.4 44 -1.6', stroke: 'fxWhite', width: 0.8, opacity: 0.8 }]),
  /** Wild white hair standing up off the back of its head, swept back by its own wind. */
  p30WildHair: [
    { d: 'M-22 -10L-36 -20L-26 -22L-38 -34L-24 -32L-30 -46L-16 -38L-14 -52L-4 -38L2 -54L8 -38L18 -50L18 -34L30 -42L24 -26L34 -26L22 -12Z', fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-24 -24L-30 -30M-18 -32L-22 -42M-8 -36L-12 -46M4 -38L4 -48M14 -34L18 -42M22 -26L28 -32', stroke: 'fxGrey', width: 1.2, opacity: 0.7 },
  ],
  /** A throbbing vein at the temple: four short curls pointing into a cross. */
  p30Vein: [
    { d: 'M-1.4 -1.4Q-4 -2 -4.6 -5M1.4 -1.4Q2 -4 5 -4.6M1.4 1.4Q4 2 4.6 5M-1.4 1.4Q-2 4 -5 4.6', stroke: 'outline', width: 2.8 },
    { d: 'M-1.4 -1.4Q-4 -2 -4.6 -5M1.4 -1.4Q2 -4 5 -4.6M1.4 1.4Q4 2 4.6 5M-1.4 1.4Q-2 4 -5 4.6', stroke: 'fxRed', width: 1.6 },
  ],
  /** A wide snarl full of clenched teeth, centred on the mouth. */
  p30Snarl: [
    { d: 'M-10 -2.6Q0 -0.4 10 -3.4Q9.6 4 0 5Q-9.2 4.4 -10 -2.6Z', fill: 'mouth', stroke: 'outline', width: 1.3 },
    { d: 'M-8.8 -1.8Q0 0.2 8.8 -2.6L8.4 0.6Q0 2.6 -8.4 1Z', fill: 'fxWhite' },
    { d: 'M-5.6 -1L-5.4 1.4M-2.4 -0.4L-2.4 2M0.8 -0.4L0.8 2M4 -0.8L3.8 1.6M6.8 -1.6L6.6 0.9', stroke: 'outline', width: 0.6 },
    { d: 'M-10 -2.6Q0 -0.4 10 -3.4Q9.6 4 0 5Q-9.2 4.4 -10 -2.6Z', stroke: 'outline', width: 1.3 },
  ],
  p30TornadoA: tornado(5),
  p30TornadoB: tornado(19),
  /** A torn green leaf, whirling. */
  p30Leaf: [
    { d: 'M-6 0Q-2 -4.4 6 -1Q2 3.6 -6 0Z', fill: 'leaf', stroke: 'outline', width: 0.9 },
    { d: 'M-5 0L5 -0.8', stroke: 'fxGreen', width: 0.6, opacity: 0.8 },
  ],
  /** A broad leaf lying on the ground, the ground line at y = 0, for something small to sit on. */
  p30BigLeaf: [
    { d: 'M-16 -1Q-6 -7 12 -4Q16 -2 18 -1Q4 2 -16 -1Z', fill: 'leaf', stroke: 'outline', width: 1.1 },
    { d: 'M-14 -1.2Q0 -3 16 -1.6M-6 -2.4L-2 -5M2 -2.8L6 -5', stroke: 'fxGreen', width: 0.7 },
    { d: 'M-16 -1L-22 1', stroke: 'wood', width: 1.4 },
  ],
  /**
   * The rake: four parallel claws of green wind, each a tapered curve with a
   * white core, lying top to bottom about the origin. Turn it to slant it.
   */
  p30Claw: [
    { d: ellipse(0, 0, 40, 54), fill: 'softGreen', opacity: 0.45 },
    { d: [-24, -8, 8, 24].map((x) => `M${x - 6} -46Q${x + 6} 0 ${x + 4} 46Q${x + 1} 0 ${x - 6} -46Z`).join(''), fill: 'fxGreen' },
    { d: [-24, -8, 8, 24].map((x) => `M${x - 4.6} -40Q${x + 4.4} 0 ${x + 3} 40`).join(''), stroke: 'fxWhite', width: 1.3 },
    { d: [-24, -8, 8, 24].map((x) => `M${x - 6} -46Q${x + 6} 0 ${x + 4} 46`).join(''), stroke: 'fxWhite', width: 3.6, opacity: 0.25 },
  ],
  /** The boulder, whole, its foot at the origin. */
  p30Rock: rockPart(0),
  p30RockA: rockPart(1),
  p30RockB: rockPart(-1),
  /** Four deep scratches raked across the boulder, glowing green as they are made. Same frame as the boulder. */
  p30RockScar: [
    { d: [-26, -12, 2, 16].map((x) => `M${x - 14} -66Q${x - 2} -40 ${x + 8} -8`).join(''), stroke: 'outline', width: 3.6 },
    { d: [-26, -12, 2, 16].map((x) => `M${x - 14} -66Q${x - 2} -40 ${x + 8} -8`).join(''), stroke: 'fxGreen', width: 1.8 },
    { d: [-26, -12, 2, 16].map((x) => `M${x - 13} -64Q${x - 1.6} -40 ${x + 7} -10`).join(''), stroke: 'fxWhite', width: 0.6, opacity: 0.8 },
  ],
  /** A beetle with a great horn, legs at the origin, two steps of its legs. */
  p30BeetleA: beetle(0),
  p30BeetleB: beetle(1),
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);

// Keep helpers referenced while the pack grows.
void tilted;
