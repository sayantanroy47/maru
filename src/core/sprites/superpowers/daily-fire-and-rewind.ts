/**
 * Sprite pack for the superpowers in ../../superpowers/daily-fire-and-rewind.ts. Every name here starts with `p17`, so
 * no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, spritePack, star } from '../../shape-kit';

// ── helpers ─────────────────────────────────────────────────────────────────

/** Short ticks round an ellipse between two sizes: the runes of a magic circle. */
function ticks(count: number, rx1: number, ry1: number, rx2: number, ry2: number, turn = 0): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = ((i + turn) / count) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    d += `M${r2(c * rx1)} ${r2(s * ry1)}L${r2(c * rx2)} ${r2(s * ry2)}`;
  }
  return d;
}

/** A star laid flat: squashed top to bottom, as a disc seen from the side. */
function flatStar(points: number, outer: number, inner: number, squash: number, turn = -90): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = ((turn + (i * 180) / points) * Math.PI) / 180;
    d += `${i === 0 ? 'M' : 'L'}${r2(Math.cos(angle) * radius)} ${r2(Math.sin(angle) * radius * squash)}`;
  }
  return d + 'Z';
}

/** A billowing dome standing on y = `base`: a lumpy half-ellipse, closed along its foot. */
function billow(cx: number, base: number, rx: number, ry: number, lumps: number, amp: number, seed: number): string {
  let d = `M${r2(cx - rx)} ${base}`;
  for (let i = 0; i < lumps; i++) {
    const a0 = Math.PI + (i / lumps) * Math.PI;
    const a1 = Math.PI + ((i + 1) / lumps) * Math.PI;
    const am = (a0 + a1) / 2;
    const bulge = 1 + amp * (0.6 + 0.8 * noise(i, seed));
    const x1 = cx + Math.cos(a1) * rx;
    const y1 = base + Math.sin(a1) * ry;
    const qx = cx + Math.cos(am) * rx * bulge;
    const qy = base + Math.sin(am) * ry * bulge;
    d += `Q${r2(qx)} ${r2(qy)} ${r2(x1)} ${r2(y1)}`;
  }
  return d + 'Z';
}

/** A lumpy cloud all round: an ellipse whose edge bulges in `lumps` puffs. */
function cloud(cx: number, cy: number, rx: number, ry: number, lumps: number, amp: number, seed: number): string {
  let d = `M${r2(cx + rx)} ${cy}`;
  for (let i = 0; i < lumps; i++) {
    const a1 = ((i + 1) / lumps) * Math.PI * 2;
    const am = ((i + 0.5) / lumps) * Math.PI * 2;
    const bulge = 1 + amp * (0.6 + 0.8 * noise(i, seed));
    d += `Q${r2(cx + Math.cos(am) * rx * bulge)} ${r2(cy + Math.sin(am) * ry * bulge)} ${r2(cx + Math.cos(a1) * rx)} ${r2(cy + Math.sin(a1) * ry)}`;
  }
  return d + 'Z';
}

/**
 * A crescent of fire swept round the origin from `from` to `to` degrees:
 * thick in the middle, tapering to points, its outer edge licked into tongues.
 */
function crescent(radius: number, thick: number, from: number, to: number, tongues: number, seed: number): string {
  const steps = 22;
  const outer: string[] = [];
  const inner: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = ((from + (to - from) * t) * Math.PI) / 180;
    const w = thick * Math.sin(Math.PI * t);
    const lick = tongues > 0 && i % 2 === 1 ? w * 0.45 * (0.6 + 0.8 * noise(i, seed)) : 0;
    const ro = radius + w * 0.5 + lick;
    const ri = radius - w * 0.5;
    outer.push(`${r2(Math.cos(a) * ro)} ${r2(Math.sin(a) * ro)}`);
    inner.push(`${r2(Math.cos(a) * ri)} ${r2(Math.sin(a) * ri)}`);
  }
  return `M${outer.join('L')}L${inner.reverse().join('L')}Z`;
}

/** A jet of flame hanging down from the origin, `len` long, `half` wide at the top. */
const jet = (half: number, len: number, kink = 0): string =>
  `M${-half} 0Q${r2(-half * 1.25)} ${r2(len * 0.42)} ${r2(kink)} ${len}Q${r2(half * 1.25)} ${r2(len * 0.42)} ${half} 0Z`;

/** A long thin line that tapers to nothing at both ends, lying along y between x0 and x1: a ground line with no hard ends. */
const lens = (x0: number, x1: number, y: number, half: number): string =>
  `M${x0} ${y}Q${r2((x0 + x1) / 2)} ${r2(y - half * 2)} ${x1} ${y}Q${r2((x0 + x1) / 2)} ${r2(y + half * 2)} ${x0} ${y}Z`;

/** Stone-block seams on a wall, laid only inside an oval so the wall fades out at its edges instead of ending. */
const BRICKS = (() => {
  const rx = 135;
  const ry = 150;
  const cy = -70;
  const inside = (x: number, y: number): boolean => (x / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.72;
  let d = '';
  for (let row = 1; row <= 6; row++) {
    const y = -26 * row;
    const span = rx * Math.sqrt(Math.max(0, 0.72 - ((y - cy) / ry) ** 2));
    if (span > 10) d += `M${r2(-span)} ${y}H${r2(span)}`;
    const top = y + 26;
    const offset = row % 2 === 0 ? 30 : 0;
    for (let x = -180 + offset; x <= 180; x += 60) {
      if (inside(x, top - 13)) d += `M${x} ${top}V${y}`;
    }
  }
  return d;
})();

// ── the one spell a day ─────────────────────────────────────────────────────

const HAT_BRIM = 'M-31 -17Q-17 -27.6 0 -27.6Q17 -27.6 31 -17Q27 -13.6 18 -15.8Q8 -18.8 0 -18.8Q-8 -18.8 -18 -15.8Q-27 -13.6 -31 -17Z';
const HAT_CONE = 'M-14.6 -22.4C-11.6 -34 -6.6 -48 1.6 -59.6C5.6 -64.6 12.6 -65 18.6 -60.4C13.4 -59.6 10.2 -56.6 8.6 -51.6C5.6 -42 9.4 -31 14.6 -22.4Q0 -26.4 -14.6 -22.4Z';
const RUNE_FACE = ticks(16, 15.8, 15.8, 19, 19) + ticks(8, 15.8, 15.8, 17.4, 17.4, 0.5);

const DISC_RX = 30;
const DISC_RY = 7;

// ── the falling pot ─────────────────────────────────────────────────────────

const POT_BODY = 'M-9.6 -5H9.6L7.2 10H-7.2Z';
const POT_RIM = 'M-11.6 -9.6H11.6V-4.6H-11.6Z';

// ── the neon copies ─────────────────────────────────────────────────────────

const EYES = 'M-10.4 -9.5V4.5M10.4 -9.5V4.5';
type Neon = 'Green' | 'Pink' | 'Cyan';
/** A copy of the body left hanging in the air, lit in one neon colour: a haze, a tinted body, a hard rim, its eyes. */
function ghost(tone: Neon): readonly Shape[] {
  const flat = `fx${tone}` as const;
  return [
    { d: circle(0, 0, 34), fill: `soft${tone}`, opacity: 0.6 },
    { d: circle(0, 0, 25.4), fill: flat, opacity: 0.62 },
    { d: circle(5, 7, 19), fill: flat, opacity: 0.3 },
    { d: circle(0, 0, 25.4), stroke: 'outline', width: 2.2, opacity: 0.75 },
    { d: circle(0, 0, 25.4), stroke: flat, width: 1.4 },
    // Its own two tall eyes, dark with a glint, so each copy reads as it and not a bubble.
    { d: EYES, stroke: 'eye', width: 7.6 },
    { d: circle(-9.4, -6.6, 1.5) + circle(11.4, -6.6, 1.5), fill: 'fxWhite' },
    { d: 'M-17 -14Q-13 -19.6 -8 -20.4', stroke: 'fxWhite', width: 2.2, opacity: 0.7 },
  ];
}

/** The implant: a ridge of plates down its back, seen where they stand proud of its outline, from the crown round its left side. */
let SPINE_NODES = '';
let SPINE_TOPS = '';
for (let i = 0; i < 9; i++) {
  const a = ((-78 - i * 14) * Math.PI) / 180;
  const c = Math.cos(a);
  const sn = Math.sin(a);
  const w = 3 - Math.abs(i - 2) * 0.16;
  const r0 = 23.6;
  const r1 = 31.4 - Math.abs(i - 2) * 0.35;
  // A plate: a rounded block standing out along the radius.
  const pts: [number, number][] = [
    [r0 * c - w * -sn, r0 * sn - w * c],
    [r1 * c - w * -sn, r1 * sn - w * c],
    [r1 * c + w * -sn, r1 * sn + w * c],
    [r0 * c + w * -sn, r0 * sn + w * c],
  ];
  SPINE_NODES += pts.map(([x, y], j) => `${j === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`).join('') + 'Z';
  SPINE_TOPS += circle(r2((r1 - 2.4) * c), r2((r1 - 2.4) * sn), 1.2);
}
/** The arc the plates stand on, for a glowing line under them. */
const SPINE_ARC = `M${r2(27 * Math.cos((-72 * Math.PI) / 180))} ${r2(27 * Math.sin((-72 * Math.PI) / 180))}A27 27 0 0 0 ${r2(27 * Math.cos((-198 * Math.PI) / 180))} ${r2(27 * Math.sin((-198 * Math.PI) / 180))}`;

// ── the fire kick ───────────────────────────────────────────────────────────

const ARC_FROM = -170;
const ARC_TO = 20;

// ── the clean freak ─────────────────────────────────────────────────────────

const KERCHIEF = 'M-24.6 -11.6C-25 -24 -14.6 -29.8 0 -29.8C14.6 -29.8 25 -24 24.6 -11.6Q12 -17.6 0 -17.4Q-12 -17.6 -24.6 -11.6Z';
const KNOT = 'M21.4 -21.6Q27 -24 33.6 -27.6Q32.4 -20.4 29.4 -16.4Q25 -18.6 21.4 -21.6ZM22.4 -18.6Q27.4 -15 32 -9.4Q26.6 -8.6 23 -11Z';
const KERCHIEF_FOLDS = 'M-16 -22Q-6 -26 4 -26.6M-20 -16.4Q-12 -20.4 -2 -21.4M10 -20Q16 -21 21.6 -18.6';
const MASK = 'M-23.4 4.8Q0 9.4 23.4 4.8Q19 19.4 0 25.4Q-19 19.4 -23.4 4.8Z';

/** A long straight blade lying along +x from its grip: the break-off segments scored across it. */
const BLADE = 'M5 -2.6H50L55 2.6H5Z';
let BLADE_SEGMENTS = '';
for (let x = 12; x < 52; x += 6.6) BLADE_SEGMENTS += `M${r2(x)} 2.6L${r2(x + 2.6)} -2.6`;

/** An old window: its frame and panes, centred. */
const WIN_W = 17;
const WIN_H = 21;
const WIN_FRAME = `M${-WIN_W - 3} ${-WIN_H - 3}H${WIN_W + 3}V${WIN_H + 3}H${-WIN_W - 3}ZM${-WIN_W} ${-WIN_H}V${WIN_H}H${WIN_W}V${-WIN_H}Z`;
const WIN_BARS = `M-1.4 ${-WIN_H}H1.4V${WIN_H}H-1.4ZM${-WIN_W} -1.4H${WIN_W}V1.4H${-WIN_W}Z`;
const WIN_GLASS = `M${-WIN_W} ${-WIN_H}H${WIN_W}V${WIN_H}H${-WIN_W}Z`;
/** A cobweb strung across a corner, anchored at the origin and spreading down and to the left. */
const WEB_SPOKES = 'M0 0L-16 0M0 0L-15 6M0 0L-11 11M0 0L-6 15M0 0L0 16';
const WEB_RINGS = 'M-5 0L-4.6 2L-3.6 3.6L-2 4.6L0 5M-10 0L-9.3 3.9L-7.2 7.2L-3.9 9.3L0 10M-14.6 0L-13.6 5.5L-10.4 10.4L-5.5 13.6L0 14.6';

/** A straw broom, held by the middle of its handle (the origin), head down. */
const BROOM_HEAD = 'M-4.4 15Q-6 20 -12 33Q0 35.6 12 33Q6 20 4.4 15Z';
const BROOM_STRAWS = 'M-2 18L-6 32M0 18L-1 33M2 18L4 32M-3.4 22L-9 32M3.4 22L8.4 32';

/** A dust bunny: a fluffy grey ball of fluff lying on the floor. Origin under it. */
const BUNNY = cloud(0, -4.2, 6.4, 4.4, 9, 0.45, 141);

// ── the pitch ───────────────────────────────────────────────────────────────

/** The corners of a rough stone round (cx, cy): `n` corners at radius about `r`. */
function rockPoints(cx: number, cy: number, r: number, seed: number, n = 9): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (noise(i, seed) - 0.5) * 0.4;
    const rr = r * (0.84 + 0.26 * noise(i, seed + 1));
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9]);
  }
  return pts;
}
const polyline = (pts: readonly [number, number][]): string => pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`).join('') + 'Z';
/** A rough stone. */
const rock = (cx: number, cy: number, r: number, seed: number, n = 9): string => polyline(rockPoints(cx, cy, r, seed, n));
/** Its shadow side: the lower right of the same stone, as a crescent. */
function rockShade(cx: number, cy: number, r: number, seed: number, n = 9): string {
  const pts = rockPoints(cx, cy, r, seed, n);
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (a > -0.2 && a < Math.PI * 0.95) out.push(pts[i]!);
  }
  out.push([cx - r * 0.35, cy + r * 0.45], [cx + r * 0.1, cy + r * 0.05], [cx + r * 0.55, cy - r * 0.3]);
  return polyline(out);
}
/** A sliver of light on its upper left. */
const rockLight = (cx: number, cy: number, r: number): string =>
  `M${r2(cx - r * 0.72)} ${r2(cy - r * 0.05)}Q${r2(cx - r * 0.7)} ${r2(cy - r * 0.62)} ${r2(cx - r * 0.1)} ${r2(cy - r * 0.74)}Q${r2(cx - r * 0.42)} ${r2(cy - r * 0.42)} ${r2(cx - r * 0.5)} ${r2(cy - r * 0.02)}Z`;

const ROCK_R = 15;
const ROCK = rock(0, 0, ROCK_R, 41, 10);
const ROCK_FACETS = 'M-5 -13L-3 -6L6 -2L11 7M-3 -6L-11 1M6 -2L13 -6';
const ROCK_CRACKS = 'M-1 -15L1 -8L-4 -3L2 3L-1 9L2 14M1 -8L8 -6L15 -1M-4 -3L-11 -1L-15 3M2 3L9 6';

/** The fistful of gravel: many small chips heaped together. */
let GRAVEL = '';
let GRAVEL_SHADE = '';
for (let i = 0; i < 11; i++) {
  const a = noise(i, 4) * Math.PI * 2;
  const d = 10 * Math.sqrt(noise(i, 5));
  const cx = Math.cos(a) * d * 1.2;
  const cy = Math.sin(a) * d * 0.75;
  const s = 3.4 + 2.2 * noise(i, 6);
  GRAVEL += rock(cx, cy, s, 50 + i, 5);
  GRAVEL_SHADE += `M${r2(cx)} ${r2(cy + s * 0.1)}L${r2(cx + s * 0.9)} ${r2(cy)}L${r2(cx + s * 0.4)} ${r2(cy + s * 0.8)}Z`;
}

/** Shaggy locks of fur all round, curling a little one way, longest over the top and shortest underneath. */
function mane(inner: number, tip: number, top: number, count: number, seed: number): string {
  const at = (a: number, r: number): string => `${r2(Math.cos(a) * r)} ${r2(Math.sin(a) * r)}`;
  let d = '';
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / count) * Math.PI * 2 - Math.PI / 2;
    const am = (a0 + a1) / 2;
    const up = Math.max(0, -Math.sin(am));
    const down = Math.max(0, Math.sin(am));
    const len = tip + top * up * up + 4 * noise(i, seed) - 5 * down;
    const sweep = 0.16 + 0.22 * (noise(i, seed + 1) - 0.5);
    if (i === 0) d += `M${at(a0, inner)}`;
    d += `Q${at(am - 0.04, inner + (len - inner) * 0.6)} ${at(am + sweep, len)}`;
    d += `Q${at(am + sweep * 0.4 + 0.1, inner + (len - inner) * 0.35)} ${at(a1, inner)}`;
  }
  return d + 'Z';
}
const FUR_LINES = (() => {
  let d = '';
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.5) / 18) * Math.PI * 2 - Math.PI / 2;
    const up = Math.max(0, -Math.sin(a));
    const r0 = 27;
    const r1 = 30 + 6 * up * up;
    d += `M${r2(Math.cos(a) * r0)} ${r2(Math.sin(a) * r0)}L${r2(Math.cos(a + 0.05) * r1)} ${r2(Math.sin(a + 0.05) * r1)}`;
  }
  return d;
})();

const sprites = {
  // ── the one spell a day ──
  /** A tall pointed hat with a broad brim and a tip that flops over, worn on its head. */
  p17Hat: [
    { d: HAT_BRIM, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: HAT_CONE, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-13.8 -24.2Q0 -28.4 13.8 -24.2L12.6 -29.4Q0 -33 -12.6 -29.4Z', fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: 'M-26 -18.2Q-13 -25.4 0 -25.4Q13 -25.4 26 -18.2', stroke: 'fxGrey', width: 1.3, opacity: 0.85 },
    { d: 'M-10.4 -31C-8 -40 -3.6 -50 2.8 -57.6M6.8 -60.6Q11 -62.6 15.6 -61', stroke: 'fxGrey', width: 1.3, opacity: 0.75 },
    { d: HAT_BRIM + HAT_CONE, stroke: 'fxPurple', width: 0.9, opacity: 0.8 },
  ],
  /** A gnarled wooden staff, its crook holding a red stone. Held by the middle (the origin). */
  p17Staff: [
    { d: 'M0 26V-26C0 -36 9 -41 14.6 -35C17.6 -31.4 14.4 -26.4 10 -28', stroke: 'outline', width: 5.4 },
    { d: 'M0 25.4V-26C0 -36 9 -41 14.6 -35C17.6 -31.4 14.4 -26.4 10 -28', stroke: 'wood', width: 3.6 },
    { d: 'M-0.9 22V-24', stroke: 'woodLight', width: 1, opacity: 0.6 },
    { d: circle(7.4, -32.4, 4.6), fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: circle(6, -33.8, 1.4), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** Red light glowing round both eyes. Centred on the body. */
  p17EyeGlow: [{ d: circle(-10.4, -2.5, 11) + circle(10.4, -2.5, 11), fill: 'softRed' }],
  /** A black cape with a red lining, hanging from behind its shoulders and flaring out below. Drawn behind the body. */
  p17Cape: [
    { d: 'M-20 -14Q-34 10 -42 34Q-30 30 -20 36Q-8 30 0 37Q10 30 20 36Q32 30 44 34Q34 10 20 -14Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M30 2Q38 18 44 34Q38 32 33 33Q34 18 26 6Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: 'M-24 -4Q-32 14 -36 30M-6 0Q-8 18 -8 32M10 0Q12 18 12 32', stroke: 'fxGrey', width: 1, opacity: 0.5 },
    { d: 'M-20 -14Q0 -20 20 -14', stroke: 'fxPurple', width: 1.2, opacity: 0.7 },
  ],
  /** A magic circle seen face on, burning red and gold: two rings, runes between, a star inside. Turn it with `rot`. */
  p17Circle: [
    { d: circle(0, 0, 30), fill: 'softRed', opacity: 0.8 },
    { d: circle(0, 0, 20), stroke: 'fxRed', width: 2.6 },
    { d: circle(0, 0, 15), stroke: 'fxGold', width: 1.3 },
    { d: RUNE_FACE, stroke: 'fxGold', width: 1.2 },
    { d: star(6, 14.4, 8.2), stroke: 'fxRed', width: 1.4 },
    { d: circle(0, 0, 4), fill: 'glowGold' },
    { d: circle(0, 0, 20), stroke: 'fxWhite', width: 0.8, opacity: 0.85 },
  ],
  /** A great magic circle laid flat in the sky, seen nearly edge on, glowing. Two drawings with the runes shifted, flicked between, make it turn. */
  p17DiscA: [
    { d: ellipse(0, 0, DISC_RX + 12, DISC_RY + 6), fill: 'softRed', opacity: 0.9 },
    { d: ellipse(0, 0, DISC_RX, DISC_RY), stroke: 'fxRed', width: 2.6 },
    { d: ellipse(0, 0, DISC_RX * 0.76, DISC_RY * 0.76), stroke: 'fxGold', width: 1.3 },
    { d: ticks(18, DISC_RX * 0.79, DISC_RY * 0.79, DISC_RX * 0.95, DISC_RY * 0.95), stroke: 'fxGold', width: 1.2 },
    { d: flatStar(6, DISC_RX * 0.72, DISC_RX * 0.42, DISC_RY / DISC_RX), stroke: 'fxRed', width: 1.3 },
    { d: ellipse(0, 0, DISC_RX, DISC_RY), stroke: 'fxWhite', width: 0.8, opacity: 0.85 },
  ],
  p17DiscB: [
    { d: ellipse(0, 0, DISC_RX + 12, DISC_RY + 6), fill: 'softRed', opacity: 0.9 },
    { d: ellipse(0, 0, DISC_RX, DISC_RY), stroke: 'fxRed', width: 2.6 },
    { d: ellipse(0, 0, DISC_RX * 0.76, DISC_RY * 0.76), stroke: 'fxGold', width: 1.3 },
    { d: ticks(18, DISC_RX * 0.79, DISC_RY * 0.79, DISC_RX * 0.95, DISC_RY * 0.95, 0.5), stroke: 'fxGold', width: 1.2 },
    { d: flatStar(6, DISC_RX * 0.72, DISC_RX * 0.42, DISC_RY / DISC_RX, -60), stroke: 'fxRed', width: 1.3 },
    { d: ellipse(0, 0, DISC_RX, DISC_RY), stroke: 'fxWhite', width: 0.8, opacity: 0.85 },
  ],
  /** The shaft of light that drops through the circles onto the target: a bar lying along +x from the origin, 100 long. Turn it 90 to drop it. */
  p17Pillar: [
    { d: 'M0 -16H100V16H0Z', fill: 'beamRed', opacity: 0.8 },
    { d: 'M0 -7H100V7H0Z', fill: 'beamGold' },
    { d: 'M0 -2H100V2H0Z', fill: 'fxWhite' },
  ],
  /** The first instant of the blast: a white-hot dome swelling on the ground, standing on the origin. */
  p17Blast: [
    { d: ellipse(0, -10, 80, 60), fill: 'glowWhite' },
    { d: billow(0, 0, 40, 36, 9, 0.12, 3), fill: 'fxWhite' },
    { d: ellipse(0, 0, 90, 8), fill: 'glowWhite' },
  ],
  /** The fireball: a vast dome of fire on the ground, light pouring off it. Standing on the origin. */
  p17Fireball: [
    { d: ellipse(0, -20, 90, 70), fill: 'softOrange' },
    { d: billow(0, 0, 44, 46, 10, 0.16, 7), fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: billow(0, 0, 37, 39, 10, 0.16, 17), fill: 'glowOrange' },
    { d: billow(0, 0, 28, 30, 9, 0.14, 8), fill: 'fxOrange' },
    { d: billow(0, 0, 20, 22, 7, 0.14, 9), fill: 'glowGold' },
    { d: billow(0, 0, 10, 12, 5, 0.12, 10), fill: 'fxWhite', opacity: 0.95 },
    { d: ellipse(0, 0, 58, 5), fill: 'glowOrange' },
    { d: billow(0, 0, 44, 46, 10, 0.16, 7), stroke: 'fxGold', width: 0.8, opacity: 0.7 },
  ],
  /** The mushroom of fire rising off the blast: a glowing stem, a billowing cap, a ring of dust round its foot. */
  p17Mushroom: [
    { d: ellipse(0, -60, 60, 40), fill: 'softOrange', opacity: 0.8 },
    { d: cloud(0, -2, 48, 8, 10, 0.25, 11), fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: 'M-12 -2C-6 -16 -10 -38 -8 -52H8C10 -38 6 -16 12 -2Z', fill: 'fxOrange', stroke: 'outline', width: 1.3 },
    { d: 'M-5 -3C-2 -18 -4 -36 -3 -52H3C4 -36 2 -18 5 -3Z', fill: 'glowGold' },
    { d: cloud(0, -64, 38, 18, 11, 0.22, 12), fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: cloud(0, -67, 29, 12, 9, 0.2, 13), fill: 'glowOrange' },
    { d: cloud(0, -70, 16, 6, 7, 0.2, 14), fill: 'glowGold' },
    { d: 'M-28 -54Q0 -47 28 -54', stroke: 'fxGold', width: 1.8, opacity: 0.9 },
  ],
  /** The same cloud gone to smoke as it cools, a little fire still glowing under the cap. */
  p17MushroomSmoke: [
    { d: cloud(0, -2, 48, 8, 10, 0.25, 11), fill: 'fxGrey', opacity: 0.8 },
    { d: 'M-12 -2C-6 -16 -10 -38 -8 -52H8C10 -38 6 -16 12 -2Z', fill: 'fxGrey', stroke: 'outline', width: 1.1, opacity: 0.9 },
    { d: cloud(0, -64, 38, 18, 11, 0.22, 12), fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: cloud(-6, -70, 22, 8, 9, 0.2, 13), fill: 'fxWhite', opacity: 0.35 },
    { d: 'M-26 -54Q0 -48 26 -54', stroke: 'fxOrange', width: 2.2, opacity: 0.8 },
    { d: cloud(0, -64, 38, 18, 11, 0.22, 12), fill: 'softGrey', opacity: 0.4 },
  ],
  /** The blast's heat wave racing outward: a soft band of orange light with a thin gold edge, no hard white. Same size as `shockRing`. */
  p17HeatRing: [
    { d: circle(0, 0, 28), stroke: 'fxOrange', width: 9, opacity: 0.16 },
    { d: circle(0, 0, 29), stroke: 'fxOrange', width: 4.5, opacity: 0.3 },
    { d: circle(0, 0, 30), stroke: 'fxGold', width: 1.6, opacity: 0.75 },
    { d: circle(0, 0, 30.4), stroke: 'fxWhite', width: 0.6, opacity: 0.5 },
  ],
  /** The sky lit orange by the fire. */
  p17SkyBurn: [{ d: ellipse(0, 0, 130, 90), fill: 'softOrange' }],
  /** The plain running away to the horizon, 14 units up the picture. The origin is on the near ground at its left end. */
  p17Plain: [
    { d: ellipse(120, -7, 240, 11), fill: 'softGreen', opacity: 0.3 },
    { d: ellipse(120, -3, 200, 6), fill: 'softGreen', opacity: 0.2 },
    { d: lens(-110, 350, -14, 0.6), fill: 'outline', opacity: 0.3 },
    { d: lens(-110, 350, 0.4, 0.9), fill: 'outline', opacity: 0.45 },
    { d: 'M-40 -4H-20M30 -9H44M90 -5H118M160 -11H170M210 -3H236', stroke: 'outline', width: 0.8, opacity: 0.25 },
  ],
  /** Low hills on the far horizon, soft dark mounds against the blast behind them. The origin is on the horizon under the blast. */
  p17Hills: [
    { d: ellipse(-62, -2, 46, 12) + ellipse(62, -3, 50, 14), fill: 'softGreen', opacity: 0.4 },
    { d: ellipse(0, -5, 66, 20), fill: 'softBlack' },
    { d: ellipse(0, -5, 66, 20), fill: 'softGreen', opacity: 0.35 },
    { d: ellipse(-62, -2, 46, 12) + ellipse(62, -3, 50, 14), fill: 'softBlack', opacity: 0.8 },
    { d: ellipse(0, -2, 52, 10), fill: 'softBlack' },
  ],

  // ── the return ──
  /** A clay flower pot with one pink flower in it, centred on the origin. */
  p17Pot: [
    { d: 'M0 -9.6Q-1 -16 0.6 -21', stroke: 'outline', width: 3 },
    { d: 'M0 -9.6Q-1 -16 0.6 -21', stroke: 'fxGreen', width: 1.6 },
    { d: 'M0 -13Q-6 -17 -9 -13Q-5 -10.6 0 -13Z', fill: 'fxGreen', stroke: 'outline', width: 1.1 },
    { d: circle(0.6, -24, 3.6) + circle(4, -21.4, 3.2) + circle(-2.8, -21.4, 3.2), fill: 'fxPink', stroke: 'outline', width: 1.1 },
    { d: POT_BODY, fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M3.4 -5H9.6L7.2 10H2.4Z', fill: 'fxBrown', opacity: 0.35 },
    { d: POT_RIM, fill: 'fxOrange', stroke: 'outline', width: O },
    { d: circle(0.6, -22.6, 1.6), fill: 'fxGold' },
  ],
  /** The pot in pieces on the ground: shards, spilt earth, the flower lying on its side. Origin on the ground. */
  p17PotShards: [
    { d: ellipse(0, -1.6, 13, 3.4), fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-20 0L-15 -6L-10 -1ZM10 -1L15 -8L21 0ZM-6 0L-2 -4.6L3 0Z', fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    { d: 'M-12.6 -9.6L-8 -12L-6 -8L-10 -6.6Z', fill: 'fxOrange', stroke: 'outline', width: 1.1 },
    { d: 'M2 -3Q6 -6 10 -5', stroke: 'fxGreen', width: 1.6 },
    { d: circle(12, -5.4, 2.8) + circle(10.6, -8.4, 2.4), fill: 'fxPink', stroke: 'outline', width: 1 },
  ],
  /** A window with a ledge, high up, for the pot to stand on. The origin is on top of the ledge. */
  p17Sill: [
    { d: 'M-17 -30H17V0H-17Z', fill: 'fxBlue', opacity: 0.25 },
    { d: 'M-17 -30H17V0H-17ZM0 -30V0M-17 -15H17', stroke: 'outline', width: 1.6 },
    { d: 'M-12 -26L-5 -19M5 -26L12 -19', stroke: 'fxWhite', width: 1.4, opacity: 0.7 },
    { d: 'M-21 0H21V4.4H-21Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-21 0.8H21', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],
  /** The cut to black: a soft dark wash over the stage, deepest in the middle, a faint cold purple tinge, no hard edge. The origin is on the ground; it sits up over the stage and only its faint rim reaches the ground line. */
  p17Dark: [
    { d: ellipse(0, -82, 190, 122), fill: 'softBlack' },
    { d: ellipse(0, -82, 150, 104), fill: 'softBlack', opacity: 0.8 },
    { d: ellipse(0, -82, 190, 122), fill: 'softPurple', opacity: 0.12 },
  ],
  /** A quiet street: a soft wash of house wall, a pavement and its edge fading out to either side. The origin is on the ground, in the middle. */
  p17Street: [
    { d: ellipse(0, -80, 250, 120), fill: 'softBrown', opacity: 0.3 },
    { d: ellipse(0, 6, 240, 13), fill: 'softGrey', opacity: 0.4 },
    { d: lens(-230, 230, 0, 0.8), fill: 'outline', opacity: 0.5 },
    { d: 'M-150 5H-120M-96 9H-62M-40 5H-10M18 9H50M76 5H106M128 9H156', stroke: 'outline', width: 0.9, opacity: 0.25 },
  ],
  /** One curved shard of a clay pot. */
  p17Shard: [
    { d: 'M-4.6 -1.6Q0 -4.6 4.6 -2L3.4 2.6Q0 0.8 -3.6 2.4Z', fill: 'fxOrange', stroke: 'outline', width: 1 },
    { d: 'M-3.4 -1Q0 -3 3.4 -1.4', stroke: 'fxWhite', width: 0.7, opacity: 0.6 },
  ],
  /** The picture tearing: bands of static and colour slipped sideways. Two drawings to flick between. */
  p17StaticA: [
    { d: 'M-90 -62H90V-58H-90ZM-90 -20H90V-17H-90ZM-90 18H90V23H-90Z', fill: 'fxWhite', opacity: 0.55 },
    { d: 'M-84 -40H76V-36H-84ZM-70 4H90V7H-70Z', fill: 'fxCyan', opacity: 0.55 },
    { d: 'M-90 -30H60V-27H-90ZM-50 34H90V37H-50Z', fill: 'fxPink', opacity: 0.5 },
    { d: 'M-90 -6L-40 -9L-10 -4L30 -10L90 -5', stroke: 'fxWhite', width: 1.6, opacity: 0.85 },
  ],
  p17StaticB: [
    { d: 'M-90 -50H90V-46H-90ZM-90 -8H90V-4H-90ZM-90 28H90V31H-90Z', fill: 'fxWhite', opacity: 0.55 },
    { d: 'M-60 -28H90V-25H-60ZM-90 12H70V16H-90Z', fill: 'fxCyan', opacity: 0.55 },
    { d: 'M-90 -70H80V-67H-90ZM-90 42H40V45H-90Z', fill: 'fxPink', opacity: 0.5 },
    { d: 'M-90 -16L-30 -12L10 -18L50 -13L90 -17', stroke: 'fxWhite', width: 1.6, opacity: 0.85 },
  ],
  /** The rewind sign: two triangles pointing back. */
  p17Rewind: [
    { d: 'M0 -9L-12 0L0 9ZM12 -9L0 0L12 9Z', fill: 'fxWhite', stroke: 'outline', width: 1.6 },
  ],

  // ── the reflex booster ──
  /** A copy of it left hanging in the air, lit in neon. One per colour of the trail. */
  p17GhostGreen: ghost('Green'),
  p17GhostPink: ghost('Pink'),
  p17GhostCyan: ghost('Cyan'),
  /** The path of the dash burnt into the air: a bar of neon light lying along +x from the origin, 100 long. */
  p17Ribbon: [
    { d: 'M0 -9H100V9H0Z', fill: 'beamGreen', opacity: 0.75 },
    { d: 'M0 -3.4H100V3.4H0Z', fill: 'beamPink', opacity: 0.9 },
    { d: 'M0 -0.9H100V0.9H0Z', fill: 'fxWhite', opacity: 0.9 },
  ],
  /** The implant firing: a ridge of lit plates down its back, standing proud of its outline from the crown round its left side, a green glow along them. */
  p17Spine: [
    { d: circle(0, 0, 36), fill: 'softGreen', opacity: 0.55 },
    { d: SPINE_ARC, stroke: 'fxGreen', width: 9, opacity: 0.3 },
    { d: SPINE_ARC, stroke: 'fxGreen', width: 3.6, opacity: 0.7 },
    { d: SPINE_NODES, fill: 'fxBlack', stroke: 'fxGreen', width: 1.8 },
    { d: SPINE_NODES, stroke: 'fxWhite', width: 0.6, opacity: 0.6 },
    { d: SPINE_TOPS, fill: 'fxWhite' },
  ],
  /** Time slowing: a ring of cold light spreading out, with clock ticks on it. */
  p17SlowRing: [
    { d: circle(0, 0, 30), stroke: 'fxCyan', width: 2.4 },
    { d: ticks(12, 26, 26, 30, 30), stroke: 'fxCyan', width: 1.6 },
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 0.7, opacity: 0.7 },
  ],

  // ── the fire kick ──
  /** Fire roaring out of the sole of a foot, hanging down from the origin: white-hot at the sole, gold, orange, a red edge, a haze. Two drawings to flick between. */
  p17SoleA: [
    { d: ellipse(0, 16, 13, 22), fill: 'softOrange', opacity: 0.9 },
    { d: jet(8.4, 36, -1.6), fill: 'glowRed' },
    { d: jet(8.4, 36, -1.6), stroke: 'fxRed', width: 1.1, opacity: 0.75 },
    { d: jet(6.2, 27, 1.2), fill: 'fxOrange', opacity: 0.9 },
    { d: jet(4.4, 18, -0.8), fill: 'fxGold' },
    { d: jet(2.6, 10), fill: 'fxWhite' },
    { d: 'M-5 20L-6.4 25M5.4 24L6.8 29', stroke: 'fxGold', width: 1.3, opacity: 0.85 },
  ],
  p17SoleB: [
    { d: ellipse(0, 14, 12, 19), fill: 'softOrange', opacity: 0.9 },
    { d: jet(8.8, 30, 2), fill: 'glowRed' },
    { d: jet(8.8, 30, 2), stroke: 'fxRed', width: 1.1, opacity: 0.75 },
    { d: jet(6.4, 22, -1.4), fill: 'fxOrange', opacity: 0.9 },
    { d: jet(4.6, 15, 0.8), fill: 'fxGold' },
    { d: jet(2.7, 8.4), fill: 'fxWhite' },
    { d: 'M5 17L6.6 22M-5.6 21L-7 26', stroke: 'fxGold', width: 1.3, opacity: 0.85 },
  ],
  /** The kick's sweep of fire, round the origin from behind and above, over the top and down in front. */
  p17FireArc: [
    { d: crescent(34, 26, ARC_FROM, ARC_TO, 0, 20), fill: 'softOrange', opacity: 0.85 },
    { d: crescent(34, 15, ARC_FROM, ARC_TO, 1, 21), fill: 'fxRed', opacity: 0.9 },
    { d: crescent(33, 10, ARC_FROM + 8, ARC_TO - 4, 1, 22), fill: 'glowOrange' },
    { d: crescent(32.6, 5.6, ARC_FROM + 16, ARC_TO - 8, 0, 23), fill: 'fxGold' },
    { d: crescent(32.4, 2, ARC_FROM + 24, ARC_TO - 12, 0, 24), fill: 'fxWhite' },
  ],
  /** The wave of fire the kick throws, flying along +x: a crescent bowed forward, licked into tongues at the back. */
  p17FireWave: [
    { d: ellipse(4, 0, 34, 40), fill: 'softOrange', opacity: 0.8 },
    { d: crescent(26, 22, -78, 78, 1, 31), fill: 'fxRed', opacity: 0.92 },
    { d: crescent(26, 22, -78, 78, 1, 31), stroke: 'fxOrange', width: 1, opacity: 0.7 },
    { d: crescent(26.6, 14, -70, 70, 1, 32), fill: 'glowOrange' },
    { d: crescent(27.4, 8, -62, 62, 0, 33), fill: 'fxGold' },
    { d: crescent(28, 3, -52, 52, 0, 34), fill: 'fxWhite' },
  ],
  /** Fire bursting where the wave strikes: a white-hot heart, tongues of flame, a haze. Standing on the origin. */
  p17FireBurst: [
    { d: ellipse(0, -18, 46, 40), fill: 'softOrange' },
    { d: star(9, 30, 14), fill: 'fxRed', opacity: 0.9 },
    { d: star(9, 22, 11), fill: 'glowOrange' },
    { d: circle(0, 0, 12), fill: 'glowGold' },
    { d: circle(0, 0, 5), fill: 'fxWhite' },
  ],
  /** A grin far too wide, all teeth: the face it pulls when it is nervous. Centred on the mouth. */
  p17Grin: [
    { d: 'M-14 -2.6Q0 2.4 14 -2.6Q11.4 10 0 11Q-11.4 10 -14 -2.6Z', fill: 'fxWhite', stroke: 'outline', width: 1.7 },
    { d: 'M-12.6 2.4Q0 6.4 12.6 2.4', stroke: 'outline', width: 1 },
    { d: 'M-8.6 0.4V7.6M-4.4 1.4V9.4M0 1.7V10M4.4 1.4V9.4M8.6 0.4V7.6', stroke: 'outline', width: 0.9, opacity: 0.85 },
    { d: 'M-14 -2.6L-16.4 -5.2M14 -2.6L16.4 -5.2', stroke: 'outline', width: 1.6 },
  ],
  /** A footprint burnt into the ground, still glowing at the edge. */
  p17Footprint: [
    { d: ellipse(0, 0, 15, 4.6), fill: 'softOrange', opacity: 0.9 },
    { d: flatStar(9, 9.6, 6, 0.38), fill: 'fxOrange', opacity: 0.45 },
    { d: ellipse(0, 0, 6.4, 2.6), fill: 'fxBlack', opacity: 0.8 },
    { d: ellipse(0, 0, 6.4, 2.6), stroke: 'fxRed', width: 1, opacity: 0.9 },
    { d: ellipse(-1, -0.4, 3, 1), fill: 'fxGold', opacity: 0.5 },
  ],
  /** A foot burnt black on the bottom, singed and smoking. */
  p17SootFoot: [
    { d: ellipse(0, 0, 5.4, 3), fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M-5 0.6Q0 3.6 5 0.6Q4 2.8 0 3Q-4 2.8 -5 0.6Z', fill: 'fxBlack' },
    { d: circle(-2, -0.8, 0.8) + circle(1.8, -1.2, 0.6), fill: 'fxBlack', opacity: 0.7 },
    { d: 'M-3 1.6L-2 3M0 2L0.6 3.4M2.6 1.4L3.6 2.8', stroke: 'fxOrange', width: 0.8 },
  ],

  // ── the clean freak ──
  /** A white cloth tied over its mouth and nose, the ties running round to the back. Centred on the body. */
  p17Mask: [
    { d: 'M-23.4 4.8L-26 1.8M23.4 4.8L26 1.8', stroke: 'outline', width: 1.8 },
    { d: MASK, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-14 10Q0 13.6 14 10M-8 16Q0 18.6 8 16', stroke: 'fxGrey', width: 1, opacity: 0.7 },
    { d: 'M-20 7Q-10 9.6 -4 9.8', stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
  ],
  /** A white kerchief tied over its head, knotted at the side. Worn. */
  p17KerchiefBare: [
    { d: KNOT, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: KERCHIEF, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: KERCHIEF_FOLDS, stroke: 'fxGrey', width: 1, opacity: 0.7 },
  ],
  /** A long soldier's blade, held by its grip (the origin), lying along +x: scored segments, a bright edge. */
  p17Blade: [
    { d: BLADE, fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M5 0.6H52.4L55 2.6H5Z', fill: 'metalShade', opacity: 0.7 },
    { d: BLADE_SEGMENTS, stroke: 'outline', width: 0.7, opacity: 0.45 },
    { d: 'M6 -1.6H49.4', stroke: 'fxWhite', width: 0.9, opacity: 0.85 },
    { d: 'M-9 -2.6H5V2.6H-9Z', fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: 'M-6 2.6Q-4 7.4 3 6.4L4 2.6', stroke: 'outline', width: 1.4 },
    { d: 'M-7.6 -1.2H3.6', stroke: 'fxGrey', width: 0.8, opacity: 0.8 },
  ],
  /** A straw broom, held by the middle of its handle (the origin), head down. */
  p17Broom: [
    { d: 'M0 -30V16', stroke: 'outline', width: 4.2 },
    { d: 'M0 -29.4V16', stroke: 'wood', width: 2.6 },
    { d: 'M-0.6 -28V12', stroke: 'woodLight', width: 0.8, opacity: 0.7 },
    { d: BROOM_HEAD, fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M4.4 15Q6 20 12 33Q6 34.4 2 34.6Q4 24 2.4 15Z', fill: 'fxBrown', opacity: 0.35 },
    { d: BROOM_STRAWS, stroke: 'fxBrown', width: 0.8, opacity: 0.7 },
    { d: 'M-5.2 17.6H5.2M-6.2 21H6.2', stroke: 'fxRed', width: 1.6 },
  ],
  /** The broom's head swept along the floor so fast it smears. Origin as the broom. */
  p17BroomSmear: [
    { d: 'M-30 26Q0 22 30 26L30 34Q0 37 -30 34Z', fill: 'fxGold', opacity: 0.3 },
    { d: 'M-26 30H26M-22 33H20M-24 27H24', stroke: 'fxGold', width: 1, opacity: 0.6 },
  ],
  /** An old window gone grey with grime, a cobweb in its corner. Centred. */
  p17WindowDusty: [
    { d: WIN_GLASS, fill: 'fxBrown', opacity: 0.5 },
    { d: 'M-15 -12Q-6 -18 4 -14Q12 -8 6 2Q-4 10 -12 4Z', fill: 'fxGrey', opacity: 0.45 },
    { d: 'M2 8Q10 6 14 14Q8 19 2 16Z', fill: 'fxGrey', opacity: 0.4 },
    { d: WIN_FRAME, fill: 'wood', stroke: 'outline', width: O },
    { d: WIN_BARS, fill: 'wood', stroke: 'outline', width: 1.1 },
    { d: `M${-WIN_W - 3} ${-WIN_H - 3}H${WIN_W + 3}`, stroke: 'woodLight', width: 1, opacity: 0.7 },
    { d: `M${-WIN_W - 5} ${WIN_H + 3}H${WIN_W + 5}V${WIN_H + 6.4}H${-WIN_W - 5}Z`, fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: WEB_SPOKES, stroke: 'fxWhite', width: 0.7, opacity: 0.8 },
    { d: WEB_RINGS, stroke: 'fxWhite', width: 0.6, opacity: 0.7 },
    { d: WEB_SPOKES + WEB_RINGS, stroke: 'outline', width: 0.3, opacity: 0.35 },
  ],
  /** The same window scrubbed clear: bright glass, light glancing across it. Centred. */
  p17WindowClean: [
    { d: WIN_GLASS, fill: 'softCyan' },
    { d: WIN_GLASS, fill: 'fxCyan', opacity: 0.22 },
    { d: 'M-14 6L-2 -18H4L-8 6ZM2 18L14 -6H17L5 18Z', fill: 'fxWhite', opacity: 0.6 },
    { d: WIN_FRAME, fill: 'wood', stroke: 'outline', width: O },
    { d: WIN_BARS, fill: 'wood', stroke: 'outline', width: 1.1 },
    { d: `M${-WIN_W - 3} ${-WIN_H - 3}H${WIN_W + 3}`, stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
    { d: `M${-WIN_W - 5} ${WIN_H + 3}H${WIN_W + 5}V${WIN_H + 6.4}H${-WIN_W - 5}Z`, fill: 'woodLight', stroke: 'outline', width: 1.2 },
  ],
  /** Light falling in through the clean window: a long slanting shaft. Its origin is at the window. */
  p17Shaft: [
    { d: 'M-16 -18L18 -18L70 60L20 60Z', fill: 'softGold', opacity: 0.55 },
    { d: 'M-6 -12L8 -12L52 56L34 56Z', fill: 'softWhite', opacity: 0.5 },
  ],
  /** An old stone wall behind it: big worn blocks in a soft wash that fades out at its edges. The origin is at the foot of the wall, in the middle. */
  p17Wall: [
    { d: ellipse(0, -70, 170, 110), fill: 'softGrey', opacity: 0.32 },
    { d: ellipse(0, -60, 140, 86), fill: 'softBrown', opacity: 0.14 },
    { d: BRICKS, stroke: 'outline', width: 1, opacity: 0.16 },
  ],
  /** Floorboards running away under it. The origin is on the floor, in the middle. */
  p17Floor: [
    { d: ellipse(0, -2, 165, 10), fill: 'softBrown', opacity: 0.75 },
    { d: lens(-165, 165, 0, 0.8), fill: 'outline', opacity: 0.5 },
    { d: lens(-120, 120, -4, 0.4) + lens(-90, 90, -8, 0.35), fill: 'outline', opacity: 0.2 },
    { d: 'M-80 0L-82 -8M-30 0L-31 -9M20 0L21 -9M70 0L72 -8', stroke: 'outline', width: 0.8, opacity: 0.18 },
  ],
  /** The shine on a clean floor: a long bright streak along the boards. */
  p17FloorShine: [
    { d: lens(-120, 120, 2.6, 0.9), fill: 'fxWhite', opacity: 0.7 },
    { d: lens(-60, -20, 7, 0.4) + lens(30, 90, 7, 0.4), fill: 'fxWhite', opacity: 0.5 },
  ],
  /** Years of dust hanging in the air of a shut-up room. */
  p17Haze: [{ d: ellipse(0, 0, 160, 100), fill: 'softBrown', opacity: 0.55 }],
  /** A dust bunny on the floor. The origin is under it. */
  p17DustBunny: [
    { d: ellipse(0, 0, 7, 1.4), fill: 'outline', opacity: 0.2 },
    { d: BUNNY, fill: 'fxGrey', stroke: 'outline', width: 1.1 },
    { d: cloud(-1.4, -5.4, 3, 2, 6, 0.4, 142), fill: 'fxWhite', opacity: 0.4 },
  ],
  /** The vein that stands out on a temple when patience runs out. */
  p17Vein: [
    { d: 'M-5 -1.6Q-1.6 -1.6 -1.6 -5M1.6 -5Q1.6 -1.6 5 -1.6M5 1.6Q1.6 1.6 1.6 5M-1.6 5Q-1.6 1.6 -5 1.6', stroke: 'outline', width: 3.4 },
    { d: 'M-5 -1.6Q-1.6 -1.6 -1.6 -5M1.6 -5Q1.6 -1.6 5 -1.6M5 1.6Q1.6 1.6 1.6 5M-1.6 5Q-1.6 1.6 -5 1.6', stroke: 'fxRed', width: 1.8 },
  ],
  /** A wrung-out cleaning rag, bunched in a hand. */
  p17Rag: [
    { d: 'M-7 -4Q-3 -8 2 -6Q8 -7 8 -1Q9 5 3 6Q-2 9 -6 5Q-10 1 -7 -4Z', fill: 'fxCyan', stroke: 'outline', width: 1.3 },
    { d: 'M-4 -3Q0 0 5 -2M-5 2Q0 4 5 3', stroke: 'outline', width: 0.9, opacity: 0.5 },
    { d: 'M6 5Q9 10 7 13', stroke: 'outline', width: 2.6 },
    { d: 'M6 5Q9 10 7 13', stroke: 'fxCyan', width: 1.3 },
  ],
  /** A shelf on the wall beside it. The origin is its left end, on top. */
  p17Shelf: [
    { d: 'M4 4.4H8V16L4 12ZM36 4.4H40V12L36 16Z', fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: 'M0 0H44V4.6H0Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M0 3H44V4.6H0Z', fill: 'wood', opacity: 0.8 },
    { d: 'M1 0.9H43', stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
    { d: 'M30 0V-9Q30 -12 33 -12H37Q40 -12 40 -9V0Z', fill: 'fxCyan', stroke: 'outline', width: 1.2, opacity: 0.85 },
    { d: 'M31 -14H39V-12H31Z', fill: 'wood', stroke: 'outline', width: 1 },
    { d: 'M32 -9V-2', stroke: 'fxWhite', width: 1, opacity: 0.7 },
  ],
  /** Grey dust lying thick along the top of the shelf. Same origin as the shelf. */
  p17ShelfDust: [
    { d: 'M0 0.4Q2 -2.4 6 -1.6Q10 -3 14 -1.4Q20 -2.8 26 -1.6Q28 -2.2 29.6 -1V0.4ZM40.4 0.4Q41 -2 44 -1V0.4Z', fill: 'fxGrey', stroke: 'outline', width: 0.6 },
    { d: 'M30 -9Q35 -11 40 -9', stroke: 'fxGrey', width: 1.6 },
  ],
  /** One finger held up to be looked at. */
  p17Finger: [
    { d: 'M0 -1V-10.4', stroke: 'outline', width: 5 },
    { d: 'M0 -1V-10.4', stroke: 'body', width: 2.6 },
    { d: circle(0, 0, 4.4), fill: 'body', stroke: 'outline', width: 1.4 },
  ],
  /** One speck of dust. */
  p17Speck: [
    { d: circle(0, 0, 3.4), fill: 'softGrey', opacity: 0.8 },
    { d: 'M-1.7 0.4Q-1.6 -1.6 0.2 -1.7Q1.9 -1.2 1.7 0.5Q1 1.8 -0.4 1.6Q-1.6 1.4 -1.7 0.4Z', fill: 'fxGrey', stroke: 'outline', width: 0.7 },
  ],
  /** A teacup held the odd way: by the rim, from above, the fingers hooked over the edge. */
  p17Teacup: [
    { d: 'M9 -1.6Q14.6 -1.6 13.6 3Q12.6 6.4 7.6 5.6', stroke: 'outline', width: 2.6 },
    { d: 'M-9.4 -4.6H9.4Q9.4 8 0 9.4Q-9.4 8 -9.4 -4.6Z', fill: 'fxWhite', stroke: 'outline', width: O },
    { d: ellipse(0, -4.6, 9.4, 2.2), fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-6 1.6Q0 3.4 6 1.6', stroke: 'fxGreen', width: 1.1, opacity: 0.7 },
    { d: 'M-4.6 -9.4V-2.6M-1.5 -9.8V-2M1.5 -9.8V-2M4.6 -9.4V-2.6', stroke: 'outline', width: 3 },
    { d: 'M-4.6 -9.4V-2.6M-1.5 -9.8V-2M1.5 -9.8V-2M4.6 -9.4V-2.6', stroke: 'body', width: 1.6 },
    { d: ellipse(0, -11.4, 6.6, 3), fill: 'body', stroke: 'outline', width: 1.3 },
  ],

  // ── the pitch ──
  /** A boulder the size of its own head, rough-faced, lit from the upper left. Centred. */
  p17Rock: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: rockShade(0, 0, ROCK_R, 41, 10), fill: 'outline', opacity: 0.26 },
    { d: rockLight(0, 0, ROCK_R), fill: 'fxWhite', opacity: 0.42 },
    { d: ROCK_FACETS, stroke: 'outline', width: 1, opacity: 0.42 },
    { d: circle(-4, 5, 1.2) + circle(7, -8, 0.9) + circle(-9, -4, 0.8), fill: 'outline', opacity: 0.3 },
  ],
  /** The same boulder giving way: cracks split right through it, chips lifting off the edge. */
  p17RockCracked: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: rockShade(0, 0, ROCK_R, 41, 10), fill: 'outline', opacity: 0.26 },
    { d: rockLight(0, 0, ROCK_R), fill: 'fxWhite', opacity: 0.42 },
    { d: ROCK_CRACKS, stroke: 'outline', width: 2.6 },
    { d: ROCK_CRACKS, stroke: 'fxWhite', width: 0.8, opacity: 0.85 },
    { d: rock(-15, -8, 2.6, 70, 5) + rock(14, -11, 2.2, 71, 5) + rock(16, 6, 2, 72, 5), fill: 'fxGrey', stroke: 'outline', width: 1 },
  ],
  /** The boulders stacked ready to hand: three big stones and a smaller one. The origin is on the ground under the middle. */
  p17RockPile: [
    { d: ellipse(0, 0, 34, 3.4), fill: 'outline', opacity: 0.22 },
    { d: rock(-11, -31, 11.5, 83) + rock(-24, -11, 12, 81) + rock(23, -10, 11, 85) + rock(0, -12, 13, 82), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: rockShade(-11, -31, 11.5, 83) + rockShade(-24, -11, 12, 81) + rockShade(23, -10, 11, 85) + rockShade(0, -12, 13, 82), fill: 'outline', opacity: 0.26 },
    { d: rockLight(-11, -31, 11.5) + rockLight(-24, -11, 12) + rockLight(23, -10, 11) + rockLight(0, -12, 13), fill: 'fxWhite', opacity: 0.38 },
    { d: rock(38, -4, 5, 84, 7), fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M-28 -18L-22 -12L-24 -4M-4 -21L2 -12L8 -15M-15 -38L-10 -31L-4 -33', stroke: 'outline', width: 1, opacity: 0.4 },
  ],
  /** The boulder ground to gravel, heaped in its hands. */
  p17Gravel: [
    { d: GRAVEL, fill: 'fxGrey', stroke: 'outline', width: 1.1 },
    { d: GRAVEL_SHADE, fill: 'outline', opacity: 0.28 },
    { d: circle(-6, -5, 0.9) + circle(3, -7, 0.8) + circle(8, -1, 0.7) + circle(-2, 2, 0.7), fill: 'fxWhite', opacity: 0.7 },
  ],
  /** One chunk of the spray: a rough stone, lit on top. */
  p17Stone: [
    { d: rock(0, 0, 4.4, 91, 6), fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M0.6 0L4 0.4L1.8 3.4L-1.4 3.6Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-3 -0.6Q-2.4 -3 0 -3.4', stroke: 'fxWhite', width: 1.1, opacity: 0.75 },
  ],
  /** The streak a stone leaves behind it, lying along -x from the origin. Turn it to the stone's heading. */
  p17StoneStreak: [
    { d: 'M0 -2.6L-30 -0.4L-30 0.4L0 2.6Z', fill: 'fxGrey', opacity: 0.4 },
    { d: 'M0 -1L-18 0L0 1Z', fill: 'fxWhite', opacity: 0.6 },
  ],
  /** The throwing arm's smear: a crescent swept over the top from behind to in front, round the shoulder. */
  p17Swoosh: [
    { d: crescent(30, 12, -200, -10, 0, 61), fill: 'fxGrey', opacity: 0.35 },
    { d: crescent(30, 7, -190, -16, 0, 62), fill: 'fxWhite', opacity: 0.8 },
    { d: crescent(30.6, 2.4, -170, -24, 0, 63), stroke: 'outline', width: 0.8, opacity: 0.35 },
  ],
  /** A leafy tree on the far field, standing on its foot (the origin). */
  p17Tree: [
    { d: ellipse(0, 0, 10, 1.8), fill: 'outline', opacity: 0.25 },
    { d: 'M-2.6 0L-1.8 -16L-4.6 -21M-1.8 -16L1.8 -16L4.8 -22M1.8 -16L2.6 0Z', fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: cloud(0, -27, 12, 12, 9, 0.28, 101), fill: 'fxGreen', stroke: 'outline', width: O },
    { d: cloud(3, -23, 8.6, 7.6, 7, 0.3, 102), fill: 'outline', opacity: 0.2 },
    { d: cloud(-4, -31, 5, 4, 6, 0.3, 103), fill: 'fxWhite', opacity: 0.3 },
    { d: 'M-1.4 -2V-14', stroke: 'woodLight', width: 0.9, opacity: 0.6 },
  ],
  /** A tree knocked flat: a splintered stump at the origin, the trunk lying along the ground to the right, its crown resting on the ground at the end. */
  p17TreeDown: [
    { d: ellipse(17, 0, 26, 2), fill: 'outline', opacity: 0.25 },
    { d: 'M-2.6 0L-2.4 -5L-1 -3.4L0.2 -6.4L1.4 -4L2.6 -5.2L2.8 0Z', fill: 'wood', stroke: 'outline', width: 1.1 },
    { d: 'M3.4 -0.6L21 -1.4L21.4 -5.6L3.8 -4.8Q2.6 -2.8 3.4 -0.6Z', fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: 'M14 -5.2L18.6 -10.4M17.4 -5.4L22.4 -8', stroke: 'outline', width: 1.3 },
    { d: 'M5 -2.8H19', stroke: 'woodLight', width: 0.9, opacity: 0.6 },
    { d: cloud(32, -9.6, 13, 9.4, 9, 0.28, 101), fill: 'fxGreen', stroke: 'outline', width: O },
    { d: cloud(35, -6.4, 8.6, 4.6, 7, 0.3, 102), fill: 'outline', opacity: 0.2 },
    { d: cloud(27, -14, 5, 3, 6, 0.3, 103), fill: 'fxWhite', opacity: 0.3 },
    { d: 'M-0.6 -6.4L-1 -9M1.6 -5L3 -7.6', stroke: 'woodLight', width: 1, opacity: 0.85 },
  ],
  /** The flash where the spray strikes: a wide white-hot burst low along the ground. */
  p17Strike: [
    { d: ellipse(0, 0, 70, 26), fill: 'glowWhite', opacity: 0.9 },
    { d: ellipse(0, 2, 48, 6), fill: 'fxWhite', opacity: 0.8 },
  ],
  /** A wisp of white steam pouring off a hot body. */
  p17Steam: [
    { d: circle(-4, 2, 9) + circle(5, -3, 8), fill: 'softWhite', opacity: 0.9 },
    { d: circle(0, -7, 7), fill: 'softWhite', opacity: 0.8 },
    { d: circle(0, -2, 11), fill: 'softGrey', opacity: 0.35 },
  ],
  /** A leaf knocked off a tree. */
  p17Leaf: [{ d: 'M-3.4 0Q0 -3 3.4 0Q0 3 -3.4 0Z', fill: 'fxGreen', stroke: 'outline', width: 0.8 }],
  /** Shaggy fur standing out all round it, longest over the top, like a great ape's mane. Drawn behind the body. */
  p17Fur: [
    { d: mane(20, 34, 10, 19, 111), fill: 'fxBrown', stroke: 'outline', width: O },
    { d: mane(20, 31, 7, 15, 112), fill: 'woodLight', opacity: 0.5 },
    { d: mane(20, 28.4, 4, 13, 113), fill: 'fxBrown', opacity: 0.6 },
    { d: FUR_LINES, stroke: 'outline', width: 1, opacity: 0.35 },
  ],
  /** Dust thrown up where the stones land: a billowing brown cloud standing on the ground (the origin). */
  p17DustPlume: [
    { d: ellipse(0, -1, 24, 3), fill: 'fxBrown', opacity: 0.35 },
    { d: circle(-9, -9, 12) + circle(9, -10, 11), fill: 'softBrown', opacity: 0.95 },
    { d: circle(0, -18, 14), fill: 'softBrown', opacity: 0.9 },
    { d: circle(-4, -26, 10) + circle(7, -22, 9), fill: 'softGrey', opacity: 0.85 },
    { d: circle(-5, -24, 6), fill: 'softWhite', opacity: 0.5 },
    { d: billow(0, 0, 17, 24, 8, 0.28, 121), fill: 'fxBrown', opacity: 0.22 },
  ],
  /** The far field: a band of earth and grass running out to the right. The origin is on the ground at its left end. */
  p17Field: [
    { d: ellipse(130, 2, 190, 7), fill: 'softBrown', opacity: 0.7 },
    { d: lens(-50, 310, 0.4, 0.7), fill: 'outline', opacity: 0.35 },
    {
      d: 'M-30 0L-28 -4L-26 0M6 0L8 -5L10 0M40 0L41 -4L43 0M78 0L80 -5L82 0M112 0L113 -4L115 0M146 0L148 -5L150 0M182 0L183 -4L185 0M216 0L218 -5L220 0M252 0L253 -4L255 0',
      stroke: 'leaf',
      width: 1.2,
      opacity: 0.8,
    },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
