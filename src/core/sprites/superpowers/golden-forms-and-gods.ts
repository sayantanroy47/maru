/**
 * Sprite pack for the superpowers in ../../superpowers/golden-forms-and-gods.ts: the bored god's open palm, the quiet
 * dark-violet glow it gathers and a boulder that comes apart into rising
 * violet ash; a little friend's broken pinwheel, sharp golden spikes with one
 * hanging lock, a golden aura laced with blue-white lightning and the rocks it
 * lifts; a great golden mane that pours to the ground, a heavy brow, plates of
 * ground that tear loose; a floppy pink antenna, its zig-zag beam and the
 * wrapped sweet it makes of a training dummy; and the white-gold light that
 * pours out of a braced body, its pillar, its dome, the crater it leaves and
 * the singed tufts on top afterwards; and the proud destroyer's form: upswept
 * hair black then violet, a tall violet flame with a black heart, a training
 * blaster and its orange blasts, scuffs, and a violet-black orb with a
 * white-hot heart that swallows the blaster.
 *
 * Every name here starts with `p29`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { circle, ellipse, noise, O, r2, spritePack, star } from '../../shape-kit';
import type { Shape } from '../../shapes';

// ── shared helpers ──────────────────────────────────────────────────────────

/** A closed path through a list of points. */
function poly(points: readonly (readonly [number, number])[]): string {
  let d = '';
  points.forEach(([x, y], i) => {
    d += `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`;
  });
  return d + 'Z';
}

/** An open zig-zag from (x0, y0) to (x1, y1) in `n` jags of `amp` either side, wobbled by `seed`. */
function zig(x0: number, y0: number, x1: number, y1: number, n: number, amp: number, seed: number): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  let d = `M${r2(x0)} ${r2(y0)}`;
  for (let i = 1; i < n; i++) {
    const t = i / n + (noise(i, seed) - 0.5) * 0.4 / n;
    const side = (i % 2 === 0 ? 1 : -1) * amp * (0.55 + 0.9 * noise(i, seed + 3));
    d += `L${r2(x0 + dx * t + nx * side)} ${r2(y0 + dy * t + ny * side)}`;
  }
  return d + `L${r2(x1)} ${r2(y1)}`;
}


// ── the open palm and the violet glow ───────────────────────────────────────

/**
 * A relaxed open palm, fingers up and loosely together, thumb out to the
 * left, the palm facing the way it points. Origin at the heel of the palm.
 */
const PALM =
  'M-4.6 3.4C-5.8 0 -5.4 -3.4 -4.8 -6.2L-4.4 -11.6C-4.2 -13.4 -1.8 -13.4 -1.7 -11.6L-1.5 -7.4' +
  'L-1.2 -13.4C-1 -15.3 1.4 -15.3 1.5 -13.4L1.6 -7.2L2.2 -12.4C2.5 -14.2 4.8 -14 4.7 -12.2L4.4 -6.6' +
  'L5.6 -9.6C6.2 -11.2 8.2 -10.6 7.8 -9L6.6 -2.6C6.2 0.4 5.4 2.6 4 4.4C1.4 6.4 -2.6 6 -4.6 3.4Z';
const THUMB = 'M-4.8 -1.4L-8.4 -5.6C-9.4 -6.8 -11.2 -5.6 -10.4 -4.2L-6.6 2.2Z';
const PALM_LINES = 'M-1.5 -7.2L-1.4 -4.6M1.6 -7L1.6 -4.6M4.4 -6.4L4 -4M-2.4 1.4Q0.6 3 3.6 0.4';

/** A circular jag of short crackles round a ring of radius `r`. */
function crackleRing(r: number, seed: number, count: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + noise(i, seed) * 0.8;
    const a2 = a + 0.28 + 0.2 * noise(i, seed + 1);
    const am = (a + a2) / 2;
    const r1 = r + 2 + 3 * noise(i, seed + 2);
    d +=
      `M${r2(Math.cos(a) * r)} ${r2(Math.sin(a) * r)}` +
      `L${r2(Math.cos(am) * r1)} ${r2(Math.sin(am) * r1)}` +
      `L${r2(Math.cos(a2) * (r + 0.6))} ${r2(Math.sin(a2) * (r + 0.6))}`;
  }
  return d;
}

/** A dark-violet glow in the palm: haze, a violet glow, a black heart with a lilac rim, dark wisps curling off it. */
function voidOrb(seed: number): readonly Shape[] {
  const w = seed > 2 ? -1 : 1;
  const wisps =
    `M-3 -6Q${-6 * w} -11 -2 -15Q${2 * w} -18 -1 -22M3 -5Q${7 * w} -9 5 -14M-6 -2Q-11 -4 -12 -9`;
  return [
    { d: circle(0, 0, 21), fill: 'softPurple', opacity: 0.7 },
    { d: circle(0, 0, 9.6), fill: 'glowPurple' },
    { d: wisps, stroke: 'fxPurple', width: 4, opacity: 0.3 },
    { d: wisps, stroke: 'fxPurple', width: 1.3, opacity: 0.9 },
    { d: circle(0, 0, 7), fill: 'glowBlack' },
    { d: circle(0, 0, 4.4), fill: 'fxBlack' },
    { d: circle(0, 0, 5), stroke: 'fxPurple', width: 1.4 },
    { d: circle(0, 0, 5.5), stroke: 'fxPink', width: 0.7, opacity: 0.9 },
    { d: crackleRing(6.8, seed, 3), stroke: 'fxPink', width: 0.7, opacity: 0.7 },
    {
      d: circle(12 * Math.cos(seed), 12 * Math.sin(seed), 0.9) + circle(-11 * Math.sin(seed), 10 * Math.cos(seed), 0.7) + circle(9, -9, 0.6),
      fill: 'fxPink',
      opacity: 0.9,
    },
  ];
}

// ── the boulder that is erased ──────────────────────────────────────────────

/** The boulder's outline, standing on y = 0, about 64 wide and 58 tall. */
const BOULDER_PTS: readonly (readonly [number, number])[] = [
  [-33, 0],
  [-35, -8],
  [-34, -18],
  [-30, -30],
  [-24, -40],
  [-15, -49],
  [-4, -55],
  [7, -57],
  [17, -52],
  [25, -44],
  [31, -33],
  [34, -21],
  [35, -9],
  [33, 0],
];

/** Where the boulder's outline crosses height `cut` (y is up-negative): its left and right x there. */
function boulderSpan(cut: number): readonly [number, number] {
  let left = -30;
  let right = 30;
  const n = BOULDER_PTS.length;
  for (let i = 0; i + 1 < n; i++) {
    const a = BOULDER_PTS[i] ?? [0, 0];
    const b = BOULDER_PTS[i + 1] ?? [0, 0];
    if ((a[1] >= cut) !== (b[1] >= cut)) {
      const x = a[0] + ((b[0] - a[0]) * (cut - a[1])) / (b[1] - a[1]);
      if (a[1] >= cut) left = x;
      else right = x;
    }
  }
  return [left, right];
}

/**
 * The broken top left behind when everything above `cut` has gone: chunky and
 * uneven, a few lumps still standing and bites taken out between them, like
 * stone that has had pieces fall off it (not a regular zig-zag). Left to right.
 */
function brokenEdge(cut: number, seed: number): [number, number][] {
  const [left, right] = boulderSpan(cut);
  const pts: [number, number][] = [];
  const steps = 5;
  for (let i = 1; i < steps; i++) {
    const x = left + ((right - left) * i) / steps;
    const w = (right - left) / steps;
    // A lump (up) or a bite (down), each with a flat-ish broken top and a slanted side.
    const lump = noise(i, seed) > 0.45;
    const h = lump ? -(6 + 9 * noise(i, seed + 5)) : 3 + 5 * noise(i, seed + 7);
    pts.push([x - 0.35 * w, cut + h * 0.4]);
    pts.push([x - 0.15 * w, cut + h]);
    pts.push([x + 0.2 * w, cut + h + (noise(i, seed + 9) - 0.5) * 2]);
  }
  return pts;
}

/** The boulder with everything above `cut` crumbled away, as a closed outline. */
function boulderCut(cut: number, seed: number): string {
  const [left, right] = boulderSpan(cut);
  const lower = BOULDER_PTS.filter(([, y]) => y >= cut);
  const leftSide = lower.filter(([x]) => x < 0);
  const rightSide = lower.filter(([x]) => x >= 0);
  return poly([...leftSide, [left, cut], ...brokenEdge(cut, seed), [right, cut], ...rightSide]);
}

/** Just the broken edge as an open line, for the violet glow along it. */
function boulderEdgeLine(cut: number, seed: number): string {
  const [left, right] = boulderSpan(cut);
  const pts: [number, number][] = [[left, cut], ...brokenEdge(cut, seed), [right, cut]];
  let d = '';
  pts.forEach(([x, y], i) => {
    d += `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`;
  });
  return d;
}

/** One side of what is left (right: shadow, left: light), as a band inside the outline below `cut`. */
function boulderSide(cut: number, side: 1 | -1): string {
  const outer = BOULDER_PTS.filter(([x, y]) => y >= cut && x * side > 0);
  if (outer.length === 0) return '';
  const inner = outer.map(([x, y]) => [x * 0.55, y] as const).reverse();
  return poly([...outer, ...inner]);
}

const BOULDER = poly(BOULDER_PTS);
/** The boulder's shadow side, on the right. */
const BOULDER_SHADE = 'M17 -52C26 -44 31 -33 34 -21C35 -9 35 -4 33 0L16 0C22 -12 22 -30 12 -48Z';
/** The lit face, upper left. */
const BOULDER_LIGHT = 'M-30 -26C-25 -38 -16 -48 -4 -53C-12 -46 -20 -38 -24 -26C-26 -20 -27 -14 -27 -8C-30 -12 -31 -19 -30 -26Z';
/** Strata and cracks across it. */
const BOULDER_LINES =
  'M-26 -20Q-14 -24 -4 -21M6 -30Q14 -33 24 -28M-20 -8Q-6 -11 8 -7M10 -14L15 -18L22 -16' +
  'M-8 -40L-4 -34L-7 -29M18 -42L21 -37';
const BOULDER_SPECKS = circle(-14, -32, 0.9) + circle(4, -44, 0.8) + circle(-22, -14, 0.8) + circle(20, -8, 0.9) + circle(-2, -14, 0.7);

/** What is left of the boulder below `cut`: stone with its own shade, light and strata, a violet rim along the break. */
function crumble(cut: number, seed: number): readonly Shape[] {
  const body = boulderCut(cut, seed);
  const edge = boulderEdgeLine(cut, seed);
  const glow = smoothFrac(cut);
  return [
    { d: ellipse(0, 0, 40, 4.4), fill: 'softBlack', opacity: 0.6 },
    { d: body, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: boulderSide(cut, 1), fill: 'outline', opacity: 0.26 },
    { d: boulderSide(cut, -1), fill: 'fxWhite', opacity: 0.22 },
    { d: 'M-20 -8Q-6 -11 8 -7M10 -14L15 -18L22 -16' + (cut < -22 ? 'M-26 -20Q-14 -24 -4 -21' : ''), stroke: 'outline', width: 1.1, opacity: 0.5 },
    { d: body, fill: 'fxPurple', opacity: 0.06 + 0.2 * glow },
    { d: edge, stroke: 'softPurple', width: 9 },
    { d: edge, stroke: 'fxPurple', width: 2.6 },
    { d: edge, stroke: 'fxPink', width: 1 },
  ];
}
/** 0 for a high cut (little gone) to 1 for a low one (nearly all gone). */
function smoothFrac(cut: number): number {
  return Math.min(1, Math.max(0, (cut + 36) / 30));
}

/** The violet aura that outlines what is about to be erased: the boulder's silhouette, a little larger. */
const BOULDER_HALO = poly(BOULDER_PTS.map(([x, y]) => [x * 1.12, y * 1.08 + 1] as const));

// ── the broken pinwheel ─────────────────────────────────────────────────────

/** A little pinwheel lying on the ground, its stick snapped in two, one vane torn. Origin on the ground. */
const PIN_HEAD_X = -12;
const PIN_HEAD_Y = -6.4;
const VANES =
  `M${PIN_HEAD_X} ${PIN_HEAD_Y}L${PIN_HEAD_X - 2} ${PIN_HEAD_Y - 7.6}L${PIN_HEAD_X + 4.4} ${PIN_HEAD_Y - 5.4}Z` +
  `M${PIN_HEAD_X} ${PIN_HEAD_Y}L${PIN_HEAD_X + 7.4} ${PIN_HEAD_Y - 1.4}L${PIN_HEAD_X + 4} ${PIN_HEAD_Y + 4.6}Z`;
const VANES_B =
  `M${PIN_HEAD_X} ${PIN_HEAD_Y}L${PIN_HEAD_X + 1.6} ${PIN_HEAD_Y + 6.2}L${PIN_HEAD_X - 4.6} ${PIN_HEAD_Y + 4.2}Z` +
  `M${PIN_HEAD_X} ${PIN_HEAD_Y}L${PIN_HEAD_X - 6.4} ${PIN_HEAD_Y + 0.4}L${PIN_HEAD_X - 3.6} ${PIN_HEAD_Y - 3.4}L${PIN_HEAD_X - 6.8} ${PIN_HEAD_Y - 4.4}Z`;

// ── the sharp golden spikes and the hanging lock ───────────────────────────

/** Tall, thin, sharp spikes standing straight up behind the head: seven tips, more of them and keener than a first golden crown. */
const SHARP =
  'M-24 -6L-36 -24L-25 -22L-31 -44L-18 -32L-17 -58L-8 -38L-2 -68L5 -39L14 -60L16 -34L29 -47L25 -24L37 -27L25 -6Z';
const SHARP_SHADE = 'M5 -39L14 -60L16 -34L29 -47L25 -24L37 -27L25 -6L10 -10L13 -30Z';
const SHARP_LIGHT = 'M-18 -30L-17 -52M-6 -36L-2 -60M-27 -22L-29 -38M7 -38L12 -52';

/** A single lock hanging down over the forehead, a little left of centre. Body coordinates. */
const BANG = 'M-9 -27C-5 -28 0 -28 3 -26.6L0.4 -21.6L-1.4 -15L-4.8 -6.6L-5.4 -14.4L-8.6 -19.6Z';
const BANG_SHADE = 'M-1.4 -15L-4.8 -6.6L-5.4 -14.4L-3.4 -20Z';

/** A spiky golden blaze standing round the body, many thin tongues: two seeds to flicker between. */
function sharpFlame(seed: number, scale: number): string {
  const pts: [number, number][] = [[-30 * scale, 28]];
  const tongues = 15;
  for (let i = 0; i <= tongues; i++) {
    const t = i / tongues;
    const x = (-34 + 68 * t) * scale;
    const crown = 1 - Math.pow(Math.abs(t - 0.5) * 2, 1.6);
    const tipY = -(34 + 54 * crown) * scale - 10 * noise(i, seed) * scale;
    const valleyY = -(22 + 38 * crown) * scale - 6 * noise(i, seed + 4);
    if (i > 0) pts.push([x - 2.3 * scale, valleyY]);
    pts.push([x, tipY]);
  }
  pts.push([30 * scale, 28]);
  return poly(pts);
}

// ── the great mane ──────────────────────────────────────────────────────────

/**
 * A great mane hanging from the crown (origin at the top of the head; the
 * ground is 50 below it): tall spikes standing up and back over the head,
 * then a heavy mass of hair falling behind each shoulder in long locks whose
 * points hang down. `f` is how far down it has grown (1 reaches the ground);
 * `w` how wide it flares.
 */
const MANE_CROWN: readonly (readonly [number, number])[] = [
  [0, -46],
  [8, -22],
  [20, -42],
  [22, -16],
  [37, -31],
  [32, -8],
  [48, -15],
  [37, 4],
];
const MANE_FALL: readonly (readonly [number, number])[] = [
  [49, 12],
  [44, 16],
  [57, 30],
  [50, 31],
  [61, 48],
  [53, 43],
  [49, 50],
  [42, 41],
  [36, 50],
  [30, 41],
  [24, 50],
];
function maneAt(f: number, w: number): (readonly [number, number])[] {
  const right: (readonly [number, number])[] = [...MANE_CROWN];
  for (const [x, y] of MANE_FALL) right.push([x * w, 4 + (y - 4) * f]);
  const left = right.map(([x, y]) => [-x, y] as const).reverse();
  return [...right, ...left];
}
const mane = (f: number, w: number): string => poly(maneAt(f, w));
/** The shadowed inner side of the right-hand mass. */
const maneShade = (f: number, w: number): string =>
  poly([
    [34, 2],
    [57 * w, 4 + 26 * f],
    [61 * w, 4 + 44 * f],
    [24 * w, 4 + 46 * f],
    [27, 4 + 16 * f],
  ]);
/** Strand lines down both masses. */
const maneStrands = (f: number, w: number): string => {
  const y = (v: number): number => r2(4 + (v - 4) * f);
  let d = '';
  for (const s of [1, -1]) {
    d += `M${s * 38} 8Q${r2(s * 50 * w)} ${y(26)} ${r2(s * 55 * w)} ${y(44)}`;
    d += `M${s * 31} 12Q${r2(s * 40 * w)} ${y(30)} ${r2(s * 41 * w)} ${y(46)}`;
    d += `M${s * 28} 22Q${r2(s * 30 * w)} ${y(36)} ${r2(s * 30 * w)} ${y(46)}`;
  }
  return d;
};

/** The heavy brow: two thick ridges over the eyes, lowest at the inner ends. Body coordinates. */
const BROW =
  'M-21 -16.4C-16 -19.6 -9 -19.4 -3.2 -14.8L-3.6 -11.8C-9 -14.6 -15 -15 -20.4 -12.6Z' +
  'M21 -16.4C16 -19.6 9 -19.4 3.2 -14.8L3.6 -11.8C9 -14.6 15 -15 20.4 -12.6Z';
const BROW_CREASE = 'M-17 -11.6Q-11 -12.8 -5.4 -10.4M17 -11.6Q11 -12.8 5.4 -10.4M-2.4 -18.6L-1.2 -16M2.4 -18.6L1.2 -16';

// ── ground plates ───────────────────────────────────────────────────────────

/** A plate of ground torn up, seen from a little above: a lit top face and a dark broken front. */
const PLATE_TOP = 'M-16 -3L-8 -7L10 -6L17 -2L8 1L-10 1Z';
const PLATE_FRONT = 'M-16 -3L-10 1L8 1L17 -2L16 4L11 7L2 9L-6 7L-14 5Z';
const PLATE_B_TOP = 'M-11 -4L2 -6L12 -2L4 1L-9 0Z';
const PLATE_B_FRONT = 'M-11 -4L-9 0L4 1L12 -2L11 3L4 7L-5 6L-10 3Z';

// ── the pink antenna, its beam and the sweet ───────────────────────────────

/** A thick, floppy pink antenna rooted at the origin (the top of the head), rising and curling over to the right, a round tip at (12, -20). */
const ANTENNA =
  'M-6.4 3C-7 -6 -5.6 -14 -1 -19.6C2.6 -24 8.6 -26.4 13 -24.2C16.6 -22.4 16.8 -17.4 13.6 -15.8C11 -14.6 9.6 -16.6 7.6 -16C4 -14.8 3 -9 3.6 -3L4.4 3Z';
const ANTENNA_SHADE = 'M4.4 3L3.6 -3C3 -9 4 -14.8 7.6 -16C9.6 -16.6 11 -14.6 13.6 -15.8C12 -13.4 9 -13.6 7.6 -12C6 -9 6.6 -3 7.4 3Z';
const ANTENNA_LIGHT = 'M-4 -2C-4.4 -9 -2.6 -15 1 -19';

/** A zig-zag bolt one hundred long along +x: stretch it with `sx`. */
const ZAP_A = zig(0, 0, 100, 0, 11, 6, 3);
const ZAP_B = zig(0, 0, 100, 0, 11, 6, 9);

/** A big wrapped sweet, twisted wrapper ends to either side. */
const WRAP_L = 'M-12 -2C-16 -9 -22 -12 -27 -10C-25 -5 -25 3 -27 9C-21 11 -16 8 -12 2Z';
const WRAP_R = 'M12 -2C16 -9 22 -12 27 -10C25 -5 25 3 27 9C21 11 16 8 12 2Z';
const WRAP_PLEATS = 'M-14 -3L-24 -8M-14 0L-25 0M-14 2L-24 7M14 -3L24 -8M14 0L25 0M14 2L24 7';
const SWEET = ellipse(0, 0, 14.6, 10.6);
/** Diagonal stripes across the sweet, clipped by eye to its ellipse. */
const SWEET_STRIPES =
  'M-12 -6L-6 -10L-3 -10.2L-11.4 -4.4Z' +
  'M-13.8 2L0 -10.4L4.6 -10L-13 5.6Z' +
  'M-8.4 8.4L8.6 -8.6L11.6 -6.8L-4.6 9.8Z' +
  'M2 10.4L13.6 -2.4L14.4 1.4L6.4 9.6Z';
const SWEET_SHADE = 'M-13 4C-8 10 6 12 13 4C12 9 4 11.6 0 11.2C-6 11 -11 8 -13 4Z';

// ── the last stand: blob, light, dome, crater ───────────────────────────────

/** A great pink blob looming on the ground (origin at its base): a round lump with a smaller one on top and a curl. */
const BLOB = 'M-34 0C-42 -8 -40 -30 -26 -40C-24 -54 -12 -64 0 -62C12 -64 24 -54 24 -40C38 -32 42 -10 34 0Z';
const BLOB_SHADE = 'M14 -58C22 -54 26 -46 24 -40C38 -32 42 -10 34 0L18 0C28 -12 26 -32 14 -40C18 -46 18 -52 14 -58Z';
const BLOB_CURL = 'M-2 -62C-6 -70 -2 -78 6 -78C12 -78 14 -72 10 -69C8 -72 4 -72 3 -68C2 -66 2 -64 4 -62Z';

/** Light breaking out through cracks in the body. Body coordinates. */
const SEEP_A =
  'M-4 -24L-2 -16L-6 -10L-3 -2M-3 -2L-12 4L-18 2M-3 -2L4 6L2 14L5 22M14 -20L10 -12L16 -6L22 -8M-20 -14L-14 -10M8 12L16 14L20 20';
const SEEP_B =
  'M4 -25L1 -17L5 -9L1 -1M1 -1L-8 6L-10 14M1 -1L10 4L18 2M-16 -18L-10 -12L-16 -6L-23 -4M12 10L10 18M-6 18L-12 22';

/** The crater's raised rim to either side and the scorch on the ground, centred on the origin (the ground). */
const CRATER_RIM_L = 'M-78 0C-70 -4 -60 -9 -50 -10C-44 -10 -40 -7 -38 -2L-36 0Z';
const CRATER_RIM_R = 'M78 0C70 -4 60 -9 50 -10C44 -10 40 -7 38 -2L36 0Z';
const CRATER_FLOOR = 'M-40 0C-30 -4 -12 -5 0 -5C12 -5 30 -4 40 0Z';
const CRATER_CRACKS = 'M-34 -1L-26 -2.6L-18 -1.2M10 -3L20 -2L28 -3.4M-6 -4.2L2 -3M-64 -4L-56 -6M58 -6L66 -4';

/** Singed, frazzled tufts standing up off the top of the head. Body coordinates. */
const FRAZZLE =
  'M-16 -20L-20 -30L-14 -27L-14 -36L-8 -28L-6 -38L-1 -29L3 -39L6 -29L12 -36L12 -27L19 -31L16 -20C6 -26 -6 -26 -16 -20Z';

// ── the jeering imps ────────────────────────────────────────────────────────

/** A small jeering imp standing on its origin: a pear of a body, a three-pointed crest, stubby arms. */
const IMP_BODY = 'M-8.4 0C-11.4 -6 -10.6 -14 -6.6 -18.4C-3.4 -21.4 3.4 -21.4 6.6 -18.4C10.6 -14 11.4 -6 8.4 0Z';
const IMP_CREST = 'M-6.6 -18.4L-9.6 -27L-3.4 -21L0 -30L3.4 -21L9.6 -27L6.6 -18.4Z';
const IMP_BELLY = 'M-5 -1C-6.4 -5 -5.6 -9 -3 -10.4C-1 -11.4 1 -11.4 3 -10.4C5.6 -9 6.4 -5 5 -1Z';
const IMP_SPOTS = circle(-7, -9, 1.2) + circle(7.4, -11, 1) + circle(-4, -19, 0.9) + circle(5, -17, 1.1) + circle(8, -5, 0.9);

function imp(mood: 'jeer' | 'dazed' | 'scared'): readonly Shape[] {
  const arms =
    mood === 'jeer' ? 'M-8 -10L-14 -17M8 -10L14 -17' : mood === 'scared' ? 'M-8 -9L-12 -4M8 -9L12 -4' : 'M-8 -8L-14 -6M8 -8L14 -6';
  const eyes =
    mood === 'jeer'
      ? 'M-6.4 -15.4L-1.6 -14L-1.8 -12.6L-6.2 -13.6ZM6.4 -15.4L1.6 -14L1.8 -12.6L6.2 -13.6Z'
      : mood === 'scared'
        ? circle(-3.6, -13.6, 2.2) + circle(3.6, -13.6, 2.2)
        : '';
  const face: Shape[] =
    mood === 'dazed'
      ? [
          { d: 'M-6 -16L-2 -12M-2 -16L-6 -12M2 -16L6 -12M6 -16L2 -12', stroke: 'outline', width: 1.3 },
          { d: ellipse(0, -7.4, 1.8, 1.4), fill: 'outline' },
        ]
      : [
          { d: eyes, fill: 'fxWhite', stroke: 'outline', width: 0.7 },
          { d: circle(-3.4, -13.6, 0.8) + circle(3.4, -13.6, 0.8), fill: 'outline' },
          mood === 'jeer'
            ? { d: 'M-5.6 -8.4Q0 -3 5.6 -8.4Q0 -6.4 -5.6 -8.4Z', fill: 'fxWhite', stroke: 'outline', width: 1 }
            : { d: 'M-3 -6.6Q0 -9 3 -6.6', stroke: 'outline', width: 1.1 },
        ];
  return [
    { d: ellipse(0, 0, 10, 1.6), fill: 'softBlack', opacity: 0.6 },
    { d: arms, stroke: 'outline', width: 4.4 },
    { d: arms, stroke: 'fxBlue', width: 2.4 },
    { d: IMP_CREST, fill: 'fxBlue', stroke: 'outline', width: 1.3 },
    { d: IMP_BODY, fill: 'fxBlue', stroke: 'outline', width: 1.4 },
    { d: IMP_BELLY, fill: 'fxCyan', opacity: 0.45 },
    { d: IMP_SPOTS, fill: 'fxGreen', opacity: 0.75 },
    { d: 'M-8 -12C-8.6 -15 -7 -17.6 -4.6 -18.8', stroke: 'fxWhite', width: 1, opacity: 0.5 },
    ...face,
  ];
}

// ── the destroyer's pride form ──────────────────────────────────────────────

/**
 * The proud upswept hair, one piece: it covers the crown of the head from
 * temple to temple, its hairline cut back high at the temples and dipping to a
 * sharp widow's peak in the middle of the forehead (above the eyes, between
 * them), and above the head it stands straight up in one tall mass of sharp
 * spikes like a flame, highest in the middle, the outer spikes flaring out.
 * Body coordinates (the head is a circle of radius 26 round the origin); worn
 * on the head, so it squashes, leans and grows with the body.
 */
const PRIDE_HAIR =
  // Up the left side from the temple, spike by spike...
  'M-25.6 -7.6L-28.2 -19L-32.6 -37L-26.4 -34L-30.4 -57L-21.4 -49L-20.4 -72L-12 -58L-5.4 -87L0.8 -63' +
  // ...over the top and down the right side to the other temple...
  'L9 -81L12.6 -58L21.6 -71L21.8 -49L29.8 -56L26 -35L31.6 -37L27.4 -19L25.6 -7.6' +
  // ...and back along the hairline: high at the temple corners, down to the peak.
  'L23 -10.4Q21.6 -15.6 15.4 -19.6Q9.6 -19.8 4.6 -16.8L0 -12.6L-4.6 -16.8Q-9.6 -19.8 -15.4 -19.6Q-21.6 -15.6 -23 -10.4Z';
/** The shadow side: the right of the mass, and down the right of the crown to the hairline. */
const PRIDE_HAIR_SHADE =
  'M0.8 -63L9 -81L12.6 -58L21.6 -71L21.8 -49L29.8 -56L26 -35L31.6 -37L27.4 -19L25.6 -7.6L23 -10.4' +
  'Q21.6 -15.6 15.4 -19.6Q14 -28 15.6 -36Q10 -46 0.8 -63Z';
/** A few strands sweeping up from the hairline into the spikes. */
const PRIDE_HAIR_STRANDS = 'M-17 -20Q-23 -36 -28 -52M-8 -20Q-12 -44 -18 -66M-2 -17Q-3 -50 -5 -80M6 -19Q9 -46 11 -70M14 -21Q19 -38 25 -52';
/** Light catching the spikes on their left edges. */
const PRIDE_HAIR_LIGHT = 'M-27.2 -22L-31 -33M-26.8 -40L-29.6 -53M-15.6 -53L-19.6 -68M-5 -60L-5.4 -81M4.4 -57L8.4 -75';
/** The widow's peak and the temple corners, crisp, so the hairline reads at a glance. */
const PRIDE_HAIRLINE = 'M23 -10.4Q21.6 -15.6 15.4 -19.6Q9.6 -19.8 4.6 -16.8L0 -12.6L-4.6 -16.8Q-9.6 -19.8 -15.4 -19.6Q-21.6 -15.6 -23 -10.4';

function prideHair(fill: 'fxBlack' | 'fxPurple'): readonly Shape[] {
  const dark = fill === 'fxBlack';
  return [
    // A soft halo of its own light round the hair (the form only).
    ...(dark ? [] : [{ d: PRIDE_HAIR, fill: 'softPink', opacity: 0.5 } as const]),
    { d: PRIDE_HAIR, fill, stroke: dark ? 'fxGrey' : 'outline', width: O },
    // Deep violet, darker than the flame round it, so it stands out against the aura.
    ...(dark ? [] : [{ d: PRIDE_HAIR, fill: 'fxBlack', opacity: 0.52 } as const]),
    { d: PRIDE_HAIR_SHADE, fill: dark ? 'outline' : 'fxBlack', opacity: dark ? 0.6 : 0.35 },
    { d: PRIDE_HAIR_STRANDS, stroke: dark ? 'fxGrey' : 'outline', width: 0.9, opacity: dark ? 0.28 : 0.35 },
    { d: PRIDE_HAIR_LIGHT, stroke: dark ? 'fxBlue' : 'fxPink', width: 1.6, opacity: dark ? 0.55 : 0.85 },
    { d: 'M-5 -66L-5.4 -81M-27.8 -24L-30.6 -31', stroke: 'fxWhite', width: 0.9, opacity: dark ? 0.35 : 0.7 },
    { d: PRIDE_HAIRLINE, stroke: 'outline', width: 1.4 },
  ];
}

/**
 * A tall flame round the body, many licking tongues that curl as they rise,
 * highest over the head: the destroyer's flame, not a spiky blaze. `h` is how
 * tall the middle tongue reaches above the ground line (y = 28).
 */
function prideFlame(seed: number, w: number, h: number): string {
  const tongues = 9;
  let d = `M${r2(-34 * w)} 28`;
  for (let i = 0; i < tongues; i++) {
    const t = (i + 0.5) / tongues;
    const x = (-40 + 80 * t) * w;
    const crown = 1 - Math.pow(Math.abs(t - 0.5) * 2, 1.7);
    const tipY = 28 - (0.42 + 0.58 * crown) * h * (0.86 + 0.24 * noise(i, seed));
    const valleyX = (-40 + 80 * (i / tongues)) * w;
    const valleyY = 28 - (0.24 + 0.36 * crown) * h * (0.8 + 0.3 * noise(i, seed + 2));
    const curl = (noise(i, seed + 4) - 0.5) * 16 * w;
    if (i > 0) d += `Q${r2(valleyX - 2 * w)} ${r2(valleyY + 6)} ${r2(valleyX)} ${r2(valleyY)}`;
    // Up one side of the tongue, curling over at the tip, and down the other.
    d += `Q${r2(x - 7 * w + curl)} ${r2((valleyY + tipY) / 2)} ${r2(x + curl)} ${r2(tipY)}`;
    const nextX = (-40 + 80 * ((i + 1) / tongues)) * w;
    d += `Q${r2(x + 3 * w)} ${r2((valleyY + tipY) / 2 + 4)} ${r2((x + nextX) / 2 + 2 * w)} ${r2(tipY + (28 - tipY) * 0.35)}`;
  }
  return d + `L${r2(34 * w)} 28Z`;
}

/** Thin curling wisps of dark destruction energy rising through the flame. */
function prideWisps(seed: number): string {
  let d = '';
  for (let i = 0; i < 5; i++) {
    const x = -30 + 15 * i + 6 * (noise(i, seed) - 0.5);
    const top = -40 - 50 * (1 - Math.abs(i - 2) / 3) - 12 * noise(i, seed + 1);
    const c = (noise(i, seed + 2) - 0.5) * 20;
    d += `M${r2(x)} 18Q${r2(x + c)} ${r2(top * 0.45)} ${r2(x - c * 0.4)} ${r2(top * 0.75)}Q${r2(x - c)} ${r2(top * 0.9)} ${r2(x + c * 0.3)} ${r2(top)}`;
  }
  return d;
}

function prideAura(seed: number): readonly Shape[] {
  const outer = prideFlame(seed, 1.08, 132);
  return [
    { d: ellipse(0, -26, 64, 82), fill: 'softPurple', opacity: 0.55 },
    { d: outer, fill: 'softPurple', opacity: 0.95 },
    { d: prideFlame(seed, 1, 120), fill: 'fxPurple', opacity: 0.5 },
    // The black heart of destruction energy licking up inside it, its rim violet.
    { d: prideFlame(seed + 3, 0.78, 98), fill: 'glowBlack', opacity: 0.75 },
    { d: prideWisps(seed), stroke: 'fxBlack', width: 3.6, opacity: 0.55 },
    { d: prideWisps(seed), stroke: 'fxPurple', width: 1.1, opacity: 0.8 },
    // A magenta glow close round the body.
    { d: prideFlame(seed + 7, 0.62, 70), fill: 'softPink', opacity: 0.85 },
    // A crisp edge so it holds on a light page.
    { d: prideFlame(seed, 1, 120), stroke: 'fxPink', width: 1, opacity: 0.75 },
    { d: ellipse(0, 27, 40, 4.4), fill: 'glowPurple', opacity: 0.85 },
    {
      d: star(4, 2.6, 0.8, -90, -34, -52 + 8 * noise(1, seed)) + star(4, 2.2, 0.7, -90, 30, -70 + 8 * noise(2, seed)) + star(4, 1.8, 0.6, -90, 8, -104),
      fill: 'fxWhite',
      opacity: 0.85,
    },
  ];
}

/** The training blaster: a squat metal dome on three legs, one round orange lens, a barrel pointing left. Origin on the ground. */
const TUR_LEGS = 'M-12 0L-6 -14L-3 -13L-8 0ZM12 0L6 -14L3 -13L8 0ZM-1.6 0L-1.6 -14L1.6 -14L1.6 0Z';
const TUR_DOME = 'M-15 -16C-16 -30 -9 -40 0 -40C9 -40 16 -30 15 -16Z';
const TUR_BASE = 'M-17 -17H17V-12H-17Z';
const TUR_BARREL = 'M-12 -31H-34V-23H-12Z';
const TUR_MUZZLE = 'M-37 -33H-32V-21H-37Z';
const TUR_SHADE = 'M6 -38C12 -34 15 -26 15 -16L5 -16C8 -24 8 -32 6 -38Z';
/** The whole silhouette, for the violet burn. */
const TUR_ALL = TUR_LEGS + TUR_DOME + TUR_BASE + TUR_BARREL + TUR_MUZZLE + 'M-1 -40L-1 -48L1 -48L1 -40Z';

function turret(burn: boolean): readonly Shape[] {
  if (burn) {
    return [
      { d: ellipse(0, -22, 42, 34), fill: 'softPurple', opacity: 0.9 },
      { d: TUR_ALL, fill: 'fxPurple', stroke: 'fxPink', width: 1.8 },
      { d: TUR_DOME, fill: 'glowBlack', opacity: 0.8 },
      { d: 'M-10 -34L-4 -28L-8 -22M4 -36L8 -26L3 -20M-28 -27L-20 -26M-6 -6L-4 -12M6 -4L5 -10', stroke: 'fxPink', width: 1.4 },
      { d: 'M-10 -34L-4 -28L-8 -22M4 -36L8 -26L3 -20M-28 -27L-20 -26', stroke: 'fxWhite', width: 0.6 },
      { d: TUR_ALL, stroke: 'fxWhite', width: 0.6, opacity: 0.7 },
    ];
  }
  return [
    { d: ellipse(0, 0, 22, 2.6), fill: 'softBlack', opacity: 0.7 },
    { d: TUR_LEGS, fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: TUR_BARREL, fill: 'metalShade', stroke: 'outline', width: 1.4 },
    { d: 'M-30 -29H-14', stroke: 'fxWhite', width: 1, opacity: 0.45 },
    { d: TUR_MUZZLE, fill: 'metal', stroke: 'outline', width: 1.4 },
    { d: 'M-1 -40L-1 -48L1 -48L1 -40Z' + circle(0, -49, 2), fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: TUR_DOME, fill: 'metal', stroke: 'outline', width: O },
    { d: TUR_SHADE, fill: 'outline', opacity: 0.25 },
    { d: 'M-11 -24C-12 -31 -7 -37 -1 -38', stroke: 'fxWhite', width: 1.4, opacity: 0.6 },
    { d: 'M-14 -24H14M-4 -40V-24', stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: TUR_BASE, fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: circle(-3, -29, 5.6), fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: circle(-3, -29, 3.8), fill: 'glowOrange' },
    { d: circle(-4.4, -30.4, 1.1), fill: 'fxWhite' },
    { d: circle(-13, -14.5, 0.9) + circle(-6, -14.5, 0.9) + circle(6, -14.5, 0.9) + circle(13, -14.5, 0.9), fill: 'outline', opacity: 0.6 },
  ];
}

/** A dark-violet orb with a white-hot heart, black wisps curling off it. */
function ruinOrb(seed: number): readonly Shape[] {
  const w = seed > 2 ? -1 : 1;
  const wisps = `M-4 -7Q${-9 * w} -13 -4 -18Q${2 * w} -22 -2 -27M5 -6Q${10 * w} -11 7 -17M-7 3Q-14 2 -16 -4M6 6Q12 9 15 4`;
  return [
    { d: circle(0, 0, 24), fill: 'softPurple', opacity: 0.85 },
    { d: circle(0, 0, 14), fill: 'glowPurple' },
    { d: wisps, stroke: 'fxBlack', width: 3.4, opacity: 0.6 },
    { d: wisps, stroke: 'fxPurple', width: 1.2 },
    { d: circle(0, 0, 10), fill: 'glowBlack' },
    { d: circle(0, 0, 10.4), stroke: 'fxPurple', width: 1.6 },
    { d: crackleRing(10.6, seed, 5), stroke: 'fxPink', width: 0.9 },
    { d: circle(0, 0, 5.6), fill: 'glowWhite' },
    { d: circle(0, 0, 2.6), fill: 'fxWhite' },
    { d: circle(14 * Math.cos(seed), 14 * Math.sin(seed), 1) + circle(-13 * Math.sin(seed), 12 * Math.cos(seed), 0.8), fill: 'fxPink' },
  ];
}

/** Scuffs and smudges from the blasts: soot, a few scratches, a fleck of light. Body coordinates; drawn in front. */
function scuff(x: number, y: number, r: number, turn: number): readonly Shape[] {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const p = (u: number, v: number): string => `${r2(x + u * c - v * s)} ${r2(y + u * s + v * c)}`;
  return [
    { d: ellipse(x, y, r * 1.3, r), fill: 'softBlack', opacity: 0.85 },
    { d: `M${p(-r, -0.4 * r)}L${p(0.8 * r, -0.9 * r)}M${p(-0.7 * r, 0.3 * r)}L${p(r, -0.1 * r)}M${p(-0.3 * r, 0.8 * r)}L${p(0.6 * r, 0.5 * r)}`, stroke: 'outline', width: 1.2, opacity: 0.75 },
    { d: `M${p(-0.6 * r, -0.9 * r)}L${p(0.2 * r, -1.2 * r)}`, stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
  ];
}

const sprites = {
  // ── the destroyer's pride form ───────────────────────────────────────────
  /** Its own proud upswept hair, black, widow's peak and all, in one piece. Body coordinates; worn on the head. */
  p29PrideHairBlack: prideHair('fxBlack'),
  /** The same hair turned deep violet by the form, glowing faintly. */
  p29PrideHair: prideHair('fxPurple'),
  /** Violet light welling up behind the head before the form breaks out: a soft glow, about 70 across. */
  p29PrideGlow: [
    { d: ellipse(0, 0, 36, 44), fill: 'softPurple', opacity: 0.9 },
    { d: ellipse(0, 8, 24, 30), fill: 'softPink', opacity: 0.7 },
  ],
  /** The destroyer's flame aura: tall violet tongues, a black heart, a magenta glow; three to flicker between. Draw behind the body. */
  p29PrideAuraA: prideAura(2),
  p29PrideAuraB: prideAura(11),
  p29PrideAuraC: prideAura(23),
  /** A dark sky going violet round the form. Radius about 170. */
  p29RuinSky: [
    { d: ellipse(0, 0, 175, 125), fill: 'softPurple', opacity: 0.75 },
    { d: ellipse(0, 10, 120, 80), fill: 'softBlack', opacity: 0.45 },
  ],
  /** The training blaster that pounds it. Origin on the ground; its barrel points left. */
  p29Turret: turret(false),
  /** The blaster lit violet as it comes apart. */
  p29TurretBurn: turret(true),
  /** The glow at the blaster's muzzle before it fires. */
  p29MuzzleGlow: [
    { d: circle(0, 0, 11), fill: 'softOrange' },
    { d: circle(0, 0, 5.6), fill: 'glowOrange' },
    { d: circle(0, 0, 1.8), fill: 'fxWhite' },
  ],
  /** An orange energy blast in flight. */
  p29Blast: [
    { d: circle(0, 0, 12), fill: 'softOrange' },
    { d: circle(0, 0, 7.4), fill: 'glowOrange' },
    { d: circle(0, 0, 7.4), stroke: 'fxOrange', width: 1.1, opacity: 0.85 },
    { d: circle(-1, -1, 3), fill: 'fxWhite' },
  ],
  /** Its trail, one hundred long along +x from the blast, fading as it goes: stretch with `sx`. */
  p29BlastTrail: [
    { d: 'M0 -7Q-4 0 0 7L100 1.2L100 -1.2Z', fill: 'softOrange', opacity: 0.8 },
    { d: 'M0 -4.4Q-2.6 0 0 4.4L100 0.6L100 -0.6Z', fill: 'beamOrange' },
  ],
  /** A blast bursting on it: a hard orange star, a white heart. */
  p29HitBurst: [
    { d: circle(0, 0, 17), fill: 'softOrange' },
    { d: star(8, 15, 5.4, -80), fill: 'fxOrange', stroke: 'fxGold', width: 0.8 },
    { d: star(8, 8.4, 3.2, -62), fill: 'fxWhite' },
    { d: circle(0, 0, 3.2), fill: 'glowWhite' },
  ],
  /** Scuffs it picks up, one per hit: right cheek, right brow, left brow, lower left. */
  p29ScuffA: scuff(17, 7, 4.4, 0.4),
  p29ScuffB: scuff(14, -17, 3.8, -0.3),
  p29ScuffC: scuff(-15, -16, 3.6, 0.5),
  p29ScuffD: scuff(-17, 13, 4, -0.5),
  /** The destruction orb it throws: a violet-black ball with a white-hot heart. Two to flick between. */
  p29RuinOrbA: ruinOrb(1.3),
  p29RuinOrbB: ruinOrb(3.1),
  /** The orb's trail, one hundred long along +x behind it: a black bar with a violet rim and a white core. Stretch with `sx`. */
  p29RuinTrail: [
    { d: 'M0 -12Q-6 0 0 12L100 2L100 -2Z', fill: 'softPurple', opacity: 0.8 },
    { d: 'M0 -8Q-4 0 0 8L100 1.4L100 -1.4Z', fill: 'beamBlack' },
    { d: 'M0 -4Q-2 0 0 4L100 0.6L100 -0.6Z', fill: 'beamPurple' },
    { d: 'M0 -1.4L70 -0.3L70 0.3L0 1.4Z', fill: 'fxWhite', opacity: 0.85 },
  ],
  /** The destruction sphere swallowing what it hits: violet haze, a black heart, a white flash in the middle, a hard rim. */
  p29RuinBurst: [
    { d: circle(0, 0, 60), fill: 'softPurple' },
    { d: circle(0, 0, 40), fill: 'glowBlack', opacity: 0.92 },
    { d: circle(0, 0, 40), stroke: 'fxPurple', width: 3.4 },
    { d: circle(0, 0, 41.6), stroke: 'fxPink', width: 1.1, opacity: 0.9 },
    { d: crackleRing(40, 7, 9), stroke: 'fxPink', width: 1.2 },
    { d: circle(0, 0, 16), fill: 'glowWhite' },
    { d: circle(0, 0, 5), fill: 'fxWhite' },
  ],
  /** A black cinder with a violet rim, rising off the aura. */
  p29Cinder: [
    { d: circle(0, 0, 3.6), fill: 'softPurple' },
    { d: 'M0 -2.6L1.6 0L0 2.6L-1.6 0Z', fill: 'fxBlack', stroke: 'fxPink', width: 0.7 },
  ],

  // ── the erasure ──────────────────────────────────────────────────────────
  /** A relaxed open palm, fingers up, thumb out to the left. Origin at the heel of the palm. */
  p29Palm: [
    { d: THUMB, fill: 'body', stroke: 'outline', width: 1.2 },
    { d: PALM, fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M3.6 -3.4C4.6 0 4.4 2.4 3 4C4.6 3 5.6 1 6 -1.6Z', fill: 'shade', opacity: 0.8 },
    { d: PALM_LINES, stroke: 'outline', width: 0.7, opacity: 0.55 },
  ],
  /** The dark-violet glow gathered in the palm, one of two to flick between. */
  p29VoidA: voidOrb(1),
  p29VoidB: voidOrb(2.4),
  /** The boulder far off, standing on its origin. */
  p29Boulder: [
    { d: ellipse(0, 0, 40, 4.4), fill: 'softBlack', opacity: 0.7 },
    { d: BOULDER, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: BOULDER_SHADE, fill: 'outline', opacity: 0.28 },
    { d: BOULDER_LIGHT, fill: 'fxWhite', opacity: 0.3 },
    { d: BOULDER_LINES, stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: BOULDER_SPECKS, fill: 'outline', opacity: 0.4 },
    { d: 'M-27 -1L-24 -4L-19 -3L-17 0ZM20 -1L23 -5L28 -3L29 0Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
  ],
  /** The violet outline it is wrapped in before it goes: a soft violet halo, a hard violet edge, a lilac line inside. */
  p29BoulderMark: [
    { d: BOULDER_HALO, fill: 'softPurple', opacity: 0.75 },
    { d: BOULDER, fill: 'fxPurple', opacity: 0.22 },
    { d: BOULDER, stroke: 'fxPurple', width: 3.4 },
    { d: BOULDER, stroke: 'fxPink', width: 1.1, opacity: 0.9 },
  ],
  /** The boulder crumbling from the top, a third gone: still stone below, a thin violet glow along the broken top. */
  p29CrumbleA: crumble(-36, 1),
  /** Two-thirds gone. */
  p29CrumbleB: crumble(-18, 2),
  /** Only a low stump of it left, the violet glowing through more. */
  p29CrumbleC: crumble(-7, 3),
  /** A chunk of the boulder falling off its top, already glowing violet at its broken edges. */
  p29Chunk: [
    { d: circle(0, 0, 9), fill: 'softPurple', opacity: 0.7 },
    { d: 'M-6 -2L-3 -6L3 -6.4L6.4 -2.4L5 3.6L-1 5.6L-5.6 3.2Z', fill: 'fxGrey', stroke: 'outline', width: 1.1 },
    { d: 'M3 -6.4L6.4 -2.4L5 3.6L-1 5.6L1.4 1Z', fill: 'outline', opacity: 0.28 },
    { d: 'M-5 -1.6L-2.6 -4.8L1 -5.2', stroke: 'fxWhite', width: 0.9, opacity: 0.5 },
    { d: 'M-6 -2L-3 -6L3 -6.4L6.4 -2.4', stroke: 'fxPink', width: 0.9, opacity: 0.9 },
  ],
  /** A fleck of violet ash, glowing as it rises. */
  p29Ash: [
    { d: circle(0, 0, 4.2), fill: 'softPurple' },
    { d: 'M0 -2.2L1.4 0L0 2.2L-1.4 0Z', fill: 'fxPink' },
    { d: circle(0, 0, 0.7), fill: 'fxWhite' },
  ],
  /** A square chip of the boulder still glowing violet at its edges. */
  p29AshChip: [
    { d: circle(0, 0, 4.4), fill: 'softPurple', opacity: 0.8 },
    { d: 'M-1.8 -1.4L1.4 -1.9L1.9 1.4L-1.4 1.9Z', fill: 'fxGrey', stroke: 'fxPurple', width: 0.8 },
  ],
  /** A violet ripple: let it grow and fade as a particle. Squash it with `sx` for one lying on the ground. */
  p29Ripple: [
    { d: circle(0, 0, 30), stroke: 'fxPurple', width: 5, opacity: 0.3 },
    { d: circle(0, 0, 30), stroke: 'fxPurple', width: 2.2 },
    { d: circle(0, 0, 28.6), stroke: 'fxPink', width: 0.8, opacity: 0.85 },
  ],
  /** A ripple lying flat on the ground, seen from the side. */
  p29GroundRipple: [
    { d: ellipse(0, 0, 30, 4.4), stroke: 'fxPurple', width: 4, opacity: 0.3 },
    { d: ellipse(0, 0, 30, 4.4), stroke: 'fxPurple', width: 1.8 },
    { d: ellipse(0, 0, 29, 3.8), stroke: 'fxPink', width: 0.7, opacity: 0.85 },
  ],
  /** A faint violet scorch on the ground where something was erased. Origin on the ground. */
  p29Scorch: [
    { d: ellipse(0, -2, 44, 8), fill: 'softPurple', opacity: 0.8 },
    { d: ellipse(0, -1, 30, 3.4), fill: 'softBlack', opacity: 0.8 },
  ],
  /** A bubble blown in its sleep. */
  p29SleepBubble: [
    { d: circle(0, 0, 5), fill: 'fxCyan', opacity: 0.25 },
    { d: circle(0, 0, 5), stroke: 'fxCyan', width: 0.9, opacity: 0.85 },
    { d: 'M-2.6 -2.2Q-1.6 -3.4 0 -3.6', stroke: 'fxWhite', width: 1, opacity: 0.9 },
  ],

  // ── grief and the crackling ascension ───────────────────────────────────
  /** A little pinwheel lying broken on the ground: stick snapped, vanes crumpled. Origin on the ground. */
  p29Pinwheel: [
    { d: ellipse(-2, 0, 18, 1.8), fill: 'softBlack', opacity: 0.6 },
    // The stick, in two pieces.
    { d: 'M-11 -5.4L-1 -2.6L-1.4 -1.2L-11.4 -4Z', fill: 'woodLight', stroke: 'outline', width: 0.9 },
    { d: 'M1.4 -1.6L15 -1.4L15 0L1.2 -0.2Z', fill: 'woodLight', stroke: 'outline', width: 0.9 },
    { d: 'M-1 -2.6L0.2 -3.4L-0.4 -1.8ZM1.4 -1.6L0.6 -2.6L1.2 -0.2Z', fill: 'woodLight', stroke: 'outline', width: 0.6 },
    // The vanes: two red, two cyan, one torn and folded.
    { d: VANES, fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: VANES_B, fill: 'fxCyan', stroke: 'outline', width: 1 },
    { d: `M${PIN_HEAD_X - 2} ${PIN_HEAD_Y - 7.6}L${PIN_HEAD_X + 1} ${PIN_HEAD_Y - 5}`, stroke: 'fxWhite', width: 0.8, opacity: 0.8 },
    { d: circle(PIN_HEAD_X, PIN_HEAD_Y, 1.3), fill: 'fxGold', stroke: 'outline', width: 0.7 },
  ],
  /** Shadow over the eyes when its head is bowed: hair's shadow, jagged at the bottom, soft above. Body coordinates. */
  p29EyeShade: [
    { d: ellipse(0, -13, 24, 11), fill: 'softBlack', opacity: 0.9 },
    {
      d: 'M-17 -19.4C-6 -22.6 6 -22.6 17 -19.4L22.4 -12L18 -9.6L14.6 -5.4L11 -9.4L6.4 -4.4L2.6 -8.8L-1.8 -4.4L-5.6 -8.6L-10 -4L-13.4 -8.6L-17.6 -5.6L-22.4 -12Z',
      fill: 'outline',
      opacity: 0.62,
    },
  ],
  /** Sharp golden spikes standing up behind the head. Body coordinates; draw behind the body. */
  p29Spikes: [
    { d: SHARP, fill: 'softGold', opacity: 0.55 },
    { d: SHARP, fill: 'fxGold', stroke: 'outline', width: O },
    { d: SHARP_SHADE, fill: 'fxOrange', opacity: 0.45 },
    { d: SHARP_LIGHT, stroke: 'fxWhite', width: 1.5, opacity: 0.75 },
  ],
  /** The single lock that hangs forward over the forehead. Body coordinates; draw in front. */
  p29Bang: [
    { d: BANG, fill: 'fxGold', stroke: 'outline', width: 1.3 },
    { d: BANG_SHADE, fill: 'fxOrange', opacity: 0.5 },
    { d: 'M-6 -25L-6 -17', stroke: 'fxWhite', width: 1, opacity: 0.7 },
  ],
  /** A spiky golden blaze round the body, one of two to flicker between. Draw it behind the body. */
  p29BlazeA: [
    { d: sharpFlame(1, 1.18), fill: 'softGold', opacity: 0.7 },
    { d: sharpFlame(1, 1), fill: 'fxGold', opacity: 0.72 },
    { d: sharpFlame(5, 0.7), fill: 'fxWhite', opacity: 0.55 },
    { d: ellipse(0, 27, 34, 4), fill: 'fxGold', opacity: 0.6 },
  ],
  p29BlazeB: [
    { d: sharpFlame(2, 1.2), fill: 'softGold', opacity: 0.7 },
    { d: sharpFlame(2, 1.03), fill: 'fxGold', opacity: 0.72 },
    { d: sharpFlame(7, 0.68), fill: 'fxWhite', opacity: 0.55 },
    { d: ellipse(0, 27, 34, 4), fill: 'fxGold', opacity: 0.6 },
  ],
  /** Blue-white lightning crawling over the aura: three shapes to flick between. Centred on the origin, about 40 long. */
  p29ArcA: [
    { d: zig(-26, 5, 26, -5, 8, 5, 11) + 'M-4 1L-9 -11L-4 -17', stroke: 'fxCyan', width: 7, opacity: 0.3 },
    { d: zig(-26, 5, 26, -5, 8, 5, 11) + 'M-4 1L-9 -11L-4 -17', stroke: 'fxCyan', width: 2.6 },
    { d: zig(-26, 5, 26, -5, 8, 5, 11) + 'M-4 1L-9 -11L-4 -17', stroke: 'fxWhite', width: 1 },
  ],
  p29ArcB: [
    { d: zig(-24, -7, 24, 7, 7, 6, 21) + 'M6 2L14 -6L20 -5', stroke: 'fxCyan', width: 7, opacity: 0.3 },
    { d: zig(-24, -7, 24, 7, 7, 6, 21) + 'M6 2L14 -6L20 -5', stroke: 'fxCyan', width: 2.6 },
    { d: zig(-24, -7, 24, 7, 7, 6, 21) + 'M6 2L14 -6L20 -5', stroke: 'fxWhite', width: 1 },
  ],
  p29ArcC: [
    { d: zig(-16, -20, 12, 20, 7, 5, 31) + 'M-2 0L-12 6L-16 14', stroke: 'fxCyan', width: 7, opacity: 0.3 },
    { d: zig(-16, -20, 12, 20, 7, 5, 31) + 'M-2 0L-12 6L-16 14', stroke: 'fxCyan', width: 2.6 },
    { d: zig(-16, -20, 12, 20, 7, 5, 31) + 'M-2 0L-12 6L-16 14', stroke: 'fxWhite', width: 1 },
  ],
  /** A small blue imp jeering, arms up. Standing on its origin. */
  p29Imp: imp('jeer'),
  /** The same imp, suddenly scared. */
  p29ImpScared: imp('scared'),
  /** The same imp knocked silly. */
  p29ImpDazed: imp('dazed'),
  /** A rock lifted off the ground by the build of power, lit gold underneath. */
  p29Rock: [
    { d: 'M-10 -3L-6 -10L4 -11L11 -5L10 4L-1 8L-9 5Z', fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: 'M4 -11L11 -5L10 4L-1 8L3 0Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-6 -8L2 -9', stroke: 'fxWhite', width: 1.2, opacity: 0.55 },
    { d: 'M-9 5L-1 8L10 4', stroke: 'fxGold', width: 1.2, opacity: 0.8 },
  ],
  p29RockB: [
    { d: 'M-7 -2L-3 -7L5 -6L8 0L4 5L-5 5Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M5 -6L8 0L4 5L1 -1Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-5 5L4 5L8 0', stroke: 'fxGold', width: 1.1, opacity: 0.8 },
  ],

  // ── the mane that takes for ever ────────────────────────────────────────
  /** A mane hanging from the crown (origin), down to the shoulders. Draw it behind the body. */
  p29ManeShort: [
    { d: mane(0.42, 0.9), fill: 'fxGold', stroke: 'outline', width: O },
    { d: maneShade(0.42, 0.9), fill: 'fxOrange', opacity: 0.45 },
    { d: maneStrands(0.42, 0.9), stroke: 'fxOrange', width: 1.2, opacity: 0.7 },
    { d: 'M-12 -32L-8 -18M2 -38L3 -22M16 -34L17 -20M-36 -2L-44 10', stroke: 'fxWhite', width: 1.4, opacity: 0.7 },
  ],
  /** Down past the middle of the body. */
  p29ManeMid: [
    { d: mane(0.72, 0.96), fill: 'fxGold', stroke: 'outline', width: O },
    { d: maneShade(0.72, 0.96), fill: 'fxOrange', opacity: 0.45 },
    { d: maneStrands(0.72, 0.96), stroke: 'fxOrange', width: 1.2, opacity: 0.7 },
    { d: 'M-12 -32L-8 -18M2 -38L3 -22M16 -34L17 -20M-38 2L-48 24', stroke: 'fxWhite', width: 1.4, opacity: 0.7 },
  ],
  /** All the way to the ground, wider than the body: the full flood of gold. */
  p29ManeLong: [
    { d: mane(1, 1.06), fill: 'fxGold', stroke: 'outline', width: O },
    { d: maneShade(1, 1.06), fill: 'fxOrange', opacity: 0.45 },
    { d: poly([[-34, 2], [-60, 30], [-64, 48], [-26, 50], [-28, 20]]), fill: 'fxOrange', opacity: 0.2 },
    { d: maneStrands(1, 1.06), stroke: 'fxOrange', width: 1.3, opacity: 0.7 },
    { d: 'M-12 -32L-8 -18M2 -38L3 -22M16 -34L17 -20M-40 4L-54 30M-46 20L-58 44', stroke: 'fxWhite', width: 1.4, opacity: 0.7 },
  ],
  /** The heavy brow ridge that replaces its eyebrows. Body coordinates; draw in front. */
  p29Brow: [
    { d: BROW, fill: 'shade', stroke: 'outline', width: 1.3 },
    { d: BROW_CREASE, stroke: 'outline', width: 1, opacity: 0.6 },
  ],
  /** A wide warm haze: the sky glowing amber round a great power, instead of going dark. Radius 130. */
  p29WarmHaze: [
    { d: circle(0, 0, 130), fill: 'softOrange', opacity: 0.7 },
    { d: circle(0, 0, 80), fill: 'softGold', opacity: 0.5 },
  ],
  /** A plate of ground torn loose and lifting. */
  p29Plate: [
    { d: PLATE_FRONT, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: PLATE_TOP, fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M-10 -1L-4 -4L6 -3', stroke: 'fxWhite', width: 0.9, opacity: 0.5 },
    { d: 'M-8 4L-6 7M3 3L2 8M10 2L11 5', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  p29PlateB: [
    { d: PLATE_B_FRONT, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: PLATE_B_TOP, fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M-4 3L-3 6M5 3L6 5', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  /** A crack in the ground, glowing gold from below. Centred on the ground. */
  p29GroundCrack: [
    { d: zig(-60, -1, 60, -1, 14, 2.4, 41), stroke: 'fxGold', width: 6, opacity: 0.3 },
    { d: zig(-60, -1, 60, -1, 14, 2.4, 41) + 'M-24 -1L-30 -4M20 -1L28 -4M-44 -1L-50 -3', stroke: 'outline', width: 1.8 },
    { d: zig(-60, -1, 60, -1, 14, 2.4, 41), stroke: 'fxGold', width: 0.8 },
  ],
  /** A wave of golden aura rising off it: a bright arch, soft above. */
  p29AuraWave: [
    { d: 'M-40 10C-36 -18 -18 -30 0 -30C18 -30 36 -18 40 10', stroke: 'fxGold', width: 9, opacity: 0.3 },
    { d: 'M-40 10C-36 -18 -18 -30 0 -30C18 -30 36 -18 40 10', stroke: 'fxGold', width: 2.2, opacity: 0.85 },
    { d: 'M-30 4C-26 -16 -12 -24 0 -24C12 -24 26 -16 30 4', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],

  // ── the sweet-making ray ────────────────────────────────────────────────
  /** A floppy pink antenna on top of the head (origin at its root): curls up and over to the right, tip at (13, -12). */
  p29Antenna: [
    { d: ANTENNA, fill: 'fxPink', stroke: 'outline', width: 1.4 },
    { d: ANTENNA_SHADE, fill: 'outline', opacity: 0.18 },
    { d: ANTENNA_LIGHT, stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
  ],
  /** The antenna's tip glowing pink before it fires. */
  p29TipGlow: [
    { d: circle(0, 0, 12), fill: 'softPink' },
    { d: circle(0, 0, 6), fill: 'glowPink' },
    { d: circle(0, 0, 1.8), fill: 'fxWhite' },
    { d: star(4, 9, 1.2, -90), fill: 'fxWhite', opacity: 0.8 },
  ],
  /** The zig-zag pink ray, one hundred long along +x: stretch it with `sx`. One of two to flick between. */
  p29ZapA: [
    { d: 'M0 -11H100V11H0Z', fill: 'softPink', opacity: 0.75 },
    { d: ZAP_A, stroke: 'fxPink', width: 4.4 },
    { d: ZAP_A, stroke: 'fxWhite', width: 1.5 },
  ],
  p29ZapB: [
    { d: 'M0 -11H100V11H0Z', fill: 'softPink', opacity: 0.75 },
    { d: ZAP_B, stroke: 'fxPink', width: 4.4 },
    { d: ZAP_B, stroke: 'fxWhite', width: 1.5 },
  ],
  /** A pink burst where the ray strikes. */
  p29ZapHit: [
    { d: circle(0, 0, 18), fill: 'softPink' },
    { d: star(8, 12, 4.6, -90), fill: 'fxPink' },
    { d: star(8, 7, 2.4, -68), fill: 'fxWhite' },
  ],
  /** A big wrapped sweet, pink and white striped, twisted ends. */
  p29Sweet: [
    { d: WRAP_L, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: WRAP_R, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: WRAP_PLEATS, stroke: 'fxPink', width: 0.9, opacity: 0.8 },
    { d: SWEET, fill: 'fxPink' },
    { d: SWEET_STRIPES, fill: 'fxWhite', opacity: 0.92 },
    { d: SWEET_SHADE, fill: 'outline', opacity: 0.18 },
    { d: 'M-9 -5Q-5 -8.6 0 -8.8', stroke: 'fxWhite', width: 1.8, opacity: 0.9 },
    { d: SWEET, stroke: 'outline', width: O },
  ],
  /** The sweet with a big bite out of its right side. */
  p29SweetBitten: [
    { d: WRAP_L, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: WRAP_PLEATS.split('M14')[0] ?? '', stroke: 'fxPink', width: 0.9, opacity: 0.8 },
    { d: 'M-14.6 0C-14.6 -6 -7 -10.6 0 -10.6C4 -10.6 7 -10 9 -9C7.4 -6 8.6 -3.4 6 -2C8.6 0 7 3 9.4 5C7.8 7 9 8.6 10.4 7.6C6 10 3 10.6 0 10.6C-7 10.6 -14.6 6 -14.6 0Z', fill: 'fxPink', stroke: 'outline', width: O },
    { d: 'M-12 -6L-6 -10L-3 -10.2L-11.4 -4.4ZM-13.8 2L0 -10.4L4.6 -10L-13 5.6ZM-8.4 8.4L5.6 -5.6L7 -2.4L-4.6 9.8Z', fill: 'fxWhite', opacity: 0.92 },
    { d: 'M9 -9C7.4 -6 8.6 -3.4 6 -2C8.6 0 7 3 9.4 5C7.8 7 9 8.6 10.4 7.6', stroke: 'fxWhite', width: 1.4, opacity: 0.85 },
    { d: 'M-9 -5Q-5 -8.6 0 -8.8', stroke: 'fxWhite', width: 1.8, opacity: 0.9 },
  ],
  /** All that is left: the left wrapper end and a stub. */
  p29SweetStub: [
    { d: WRAP_L, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: 'M-14 -3L-24 -8M-14 0L-25 0M-14 2L-24 7', stroke: 'fxPink', width: 0.9, opacity: 0.8 },
    { d: 'M-14 -6C-12 -8 -9 -8.6 -7 -7.6C-8.4 -5 -6.6 -3 -8.6 -1C-6.4 1 -8.6 3.6 -7 6.4C-9 8 -12 7 -14 5Z', fill: 'fxPink', stroke: 'outline', width: 1.3 },
  ],
  /** A crumb of sweet. */
  p29Crumb: [{ d: 'M-2 -1.4L0.6 -2.2L2.2 0.2L0.4 2L-1.8 1.2Z', fill: 'fxPink', stroke: 'outline', width: 0.8 }],
  p29CrumbW: [{ d: 'M-1.6 -1.6L1.4 -1.2L1.6 1.4L-1.2 1.6Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 }],
  /** Cheeks stuffed full: two round bulges either side of the mouth. Body coordinates; draw in front. */
  p29Cheeks: [
    { d: circle(-25, 9, 10) + circle(25, 9, 10), fill: 'body' },
    { d: 'M-27 -0.8A10 10 0 0 0 -30 18M27 -0.8A10 10 0 0 1 30 18', stroke: 'outline', width: 1.6 },
    { d: ellipse(-24, 10, 5.6, 3.4) + ellipse(24, 10, 5.6, 3.4), fill: 'fxPink', opacity: 0.6 },
    { d: 'M-29 3Q-27 1.4 -24 1.8M29 3Q27 1.4 24 1.8', stroke: 'fxWhite', width: 1.2, opacity: 0.65 },
  ],

  // ── the last stand ──────────────────────────────────────────────────────
  /** A great pink blob looming on the ground (origin at its base), two narrow slits for eyes. */
  p29Blob: [
    { d: ellipse(0, 0, 40, 4), fill: 'softBlack', opacity: 0.7 },
    { d: BLOB_CURL, fill: 'fxPink', stroke: 'outline', width: O },
    { d: BLOB, fill: 'fxPink', stroke: 'outline', width: O },
    { d: BLOB_SHADE, fill: 'outline', opacity: 0.22 },
    { d: 'M-30 -14C-32 -24 -26 -34 -18 -38', stroke: 'fxWhite', width: 2, opacity: 0.5 },
    { d: 'M-14 -46L-4 -43L-5 -41L-14 -44ZM14 -46L4 -43L5 -41L14 -44Z', fill: 'fxWhite' },
    { d: 'M-10 -32Q0 -26 10 -32', stroke: 'outline', width: 1.6, opacity: 0.8 },
  ],
  /** White-gold light breaking out through the body: one of two to flick between. Body coordinates; draw in front. */
  p29SeepA: [
    { d: SEEP_A, stroke: 'fxGold', width: 6, opacity: 0.3 },
    { d: SEEP_A, stroke: 'fxGold', width: 2.6, opacity: 0.85 },
    { d: SEEP_A, stroke: 'fxWhite', width: 1.1 },
  ],
  p29SeepB: [
    { d: SEEP_B + SEEP_A, stroke: 'fxGold', width: 6, opacity: 0.3 },
    { d: SEEP_B + SEEP_A, stroke: 'fxGold', width: 2.6, opacity: 0.85 },
    { d: SEEP_B + SEEP_A, stroke: 'fxWhite', width: 1.1 },
  ],
  /**
   * A pillar of white-gold light, lying along +x from the origin: turn it upright with rot -90.
   * It tapers to a soft rounded tip, so it ends in the sky instead of being cut off by the frame.
   */
  p29Pillar: [
    { d: 'M0 -46L200 -36Q262 0 200 36L0 46Z', fill: 'softGold', opacity: 0.8 },
    { d: 'M0 -26L196 -18Q244 0 196 18L0 26Z', fill: 'beamGold' },
    { d: 'M0 -11L190 -7Q222 0 190 7L0 11Z', fill: 'beamWhite' },
  ],
  /**
   * A vast dome of golden-white light standing on the ground (origin), radius about 100. All soft light:
   * the gradients fill each half disc's box, so the dome fades out at its rim and along its base.
   */
  p29Dome: [
    { d: 'M-130 0A130 112 0 0 1 130 0Z', fill: 'softGold' },
    { d: 'M-104 0A104 96 0 0 1 104 0Z', fill: 'glowGold', opacity: 0.95 },
    { d: 'M-74 0A74 70 0 0 1 74 0Z', fill: 'glowWhite', opacity: 0.9 },
    { d: 'M-92 -26A100 92 0 0 1 92 -26', stroke: 'fxWhite', width: 2.6, opacity: 0.75 },
    { d: 'M-96 -24A102 94 0 0 1 96 -24', stroke: 'fxGold', width: 1.4, opacity: 0.6 },
    { d: 'M-60 -26Q-40 -54 0 -62', stroke: 'fxWhite', width: 2, opacity: 0.45 },
  ],
  /** A crater on the ground (origin): a scorched floor and raised, cracked rims either side. */
  p29Crater: [
    { d: ellipse(0, -1.6, 80, 5) , fill: 'softBlack', opacity: 0.8 },
    { d: CRATER_FLOOR, fill: 'fxBrown', opacity: 0.75 },
    { d: CRATER_FLOOR, fill: 'outline', opacity: 0.35 },
    { d: CRATER_RIM_L + CRATER_RIM_R, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M-50 -10C-44 -10 -40 -7 -38 -2L-36 0L-44 0C-44 -4 -46 -8 -50 -10ZM50 -10C44 -10 40 -7 38 -2L36 0L44 0C44 -4 46 -8 50 -10Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-74 -2Q-64 -8 -52 -9M74 -2Q64 -8 52 -9', stroke: 'fxWhite', width: 1, opacity: 0.4 },
    { d: CRATER_CRACKS, stroke: 'outline', width: 1.1, opacity: 0.7 },
    { d: 'M-58 -8L-54 -11L-50 -9ZM60 -7L63 -10L66 -6Z', fill: 'fxGrey', stroke: 'outline', width: 0.9 },
  ],
  /** Singed, frazzled tufts standing up off the top of the head. Body coordinates; draw behind the body. */
  p29Frazzle: [
    { d: FRAZZLE, fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: 'M-8 -28L-6 -34M3 -30L3 -36M10 -27L11 -32', stroke: 'fxGrey', width: 0.9, opacity: 0.8 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
