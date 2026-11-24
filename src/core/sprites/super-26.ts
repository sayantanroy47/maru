/**
 * Sprite pack for superpower pack 26: a great stone door in a white void, a
 * hardened shell of a body, a steel arm and a scolding, claws that slice a
 * boulder, a leaf that turns it into things, and a whip of light. Every name
 * here starts with `p26`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (16) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, focus, noise, r2, star } from '../shape-kit';

type Pt = { x: number; y: number; cut?: boolean };

const path = (points: readonly Pt[]): string =>
  points.length < 3 ? 'M0 0Z' : points.map((p, i) => `${i === 0 ? 'M' : 'L'}${r2(p.x)} ${r2(p.y)}`).join('') + 'Z';

/** Keep the part of a polygon where n·p is at least `c` (or at most, with `keep` -1). New corners are marked as cut. */
function clip(points: readonly Pt[], nx: number, ny: number, c: number, keep: 1 | -1): Pt[] {
  const out: Pt[] = [];
  const side = (p: Pt): number => keep * (nx * p.x + ny * p.y - c);
  for (let i = 0; i < points.length; i++) {
    const a = points[i] as Pt;
    const b = points[(i + 1) % points.length] as Pt;
    const sa = side(a);
    const sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, cut: true });
    }
  }
  return out;
}

/** The edges of a slab that lie along a cut, as lines: the fresh, pale faces. */
function cutEdges(points: readonly Pt[]): string {
  let d = '';
  for (let i = 0; i < points.length; i++) {
    const a = points[i] as Pt;
    const b = points[(i + 1) % points.length] as Pt;
    if (a.cut && b.cut) d += `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`;
  }
  return d;
}

// ── the great boulder, and the cuts through it ───────────────────────────────
// A big boulder standing on its base (the origin): a knobbly round top, a flat foot.
export const P26_ROCK_RX = 21;
export const P26_ROCK_RY = 22;
const ROCK_PTS: Pt[] = [];
for (let i = 0; i < 26; i++) {
  const a = (i / 26) * Math.PI * 2;
  const wobble = 1 + 0.07 * (noise(i, 26) - 0.5) * 2;
  ROCK_PTS.push({ x: Math.cos(a) * P26_ROCK_RX * wobble, y: Math.min(0, -P26_ROCK_RY + Math.sin(a) * P26_ROCK_RY * wobble) });
}
const ROCK = path(ROCK_PTS);
const ROCK_SHADE = 'M12 -38C20 -30 22 -16 19 -4L19 0H11C15 -10 15 -26 12 -38Z';
const ROCK_CRACKS = 'M-13 -30L-9 -26L-11 -21M4 -36L6 -31M-15 -8L-10 -6M8 -12L12 -9L11 -5';

/** The claw cuts: four parallel lines running steeply down to the right. */
export const P26_CLAW_ANGLE = 62;
const CA = (P26_CLAW_ANGLE * Math.PI) / 180;
const DX = Math.cos(CA);
const DY = Math.sin(CA);
const NX = -DY;
const NY = DX;
const ROCK_MID = -P26_ROCK_RY + 1;
const MID_V = NY * ROCK_MID;
const MID_T = DY * ROCK_MID;
export const P26_CLAW_CUTS = [-14, -4.8, 4.8, 14];

/** A slab between two cuts. Only its cut on the `lo` side is marked, so each fresh face is drawn once. */
function slab(lo: number | null, hi: number | null, rock: readonly Pt[]): Pt[] {
  let pts = rock.slice();
  if (hi !== null) pts = clip(pts, NX, NY, MID_V + hi, -1).map((p) => ({ x: p.x, y: p.y }));
  if (lo !== null) pts = clip(pts, NX, NY, MID_V + lo, 1);
  return pts;
}
const SLABS = [0, 1, 2, 3, 4].map((i) => slab(i === 0 ? null : (P26_CLAW_CUTS[i - 1] as number), i === 4 ? null : (P26_CLAW_CUTS[i] as number), ROCK_PTS));

/** Four crescents of claw-light, each along a cut, swelling in the middle and drawn to points. */
function crescents(bow: number, thick: number, reach: number): string {
  let d = '';
  for (const c of P26_CLAW_CUTS) {
    const steps = 12;
    let top = '';
    let bottom = '';
    for (let s = 0; s <= steps; s++) {
      const u = (s / steps) * 2 - 1;
      // The lower half is cut short so the light ends at the ground, never below it.
      const t = MID_T + u * reach * (u > 0 ? 0.32 : 1);
      const swell = 1 - u * u;
      const a = bow * swell + thick * swell;
      const b = bow * swell - thick * swell * 0.35;
      const px = NX * (MID_V + c) + DX * t;
      const py = NY * (MID_V + c) + DY * t;
      top += `${s === 0 ? 'M' : 'L'}${r2(px - NX * a)} ${r2(py - NY * a)}`;
      bottom = `L${r2(px - NX * b)} ${r2(py - NY * b)}` + bottom;
    }
    d += top + bottom + 'Z';
  }
  return d;
}

// The whip's cut: one line through the boulder, rising to the right (so its top slides off down to the left).
export const P26_WHIP_ANGLE = -18;
const WA = (P26_WHIP_ANGLE * Math.PI) / 180;
const WNX = -Math.sin(WA);
const WNY = Math.cos(WA);
const WHIP_C = WNY * -24;
const HALF_TOP = clip(ROCK_PTS, WNX, WNY, WHIP_C, -1);
const HALF_BASE = clip(ROCK_PTS, WNX, WNY, WHIP_C, 1);
/** The middle of the cut-off top, from the boulder's base: its own drawing is centred there, so it can tumble. */
export const P26_TOP_C = {
  x: HALF_TOP.reduce((sum, p) => sum + p.x, 0) / HALF_TOP.length,
  y: HALF_TOP.reduce((sum, p) => sum + p.y, 0) / HALF_TOP.length,
};
/** How far the middle of the cut-off top sits above its cut face. */
export const P26_TOP_D = WHIP_C - (WNX * P26_TOP_C.x + WNY * P26_TOP_C.y);
const TOP_CENTRED: Pt[] = HALF_TOP.map((p) => ({ x: p.x - P26_TOP_C.x, y: p.y - P26_TOP_C.y, cut: p.cut }));

const slabShapes = (pts: readonly Pt[], glow: 'fxGold' | 'fxGreen' = 'fxGold'): readonly Shape[] => [
  // Solid stone: a full dark backing first so nothing shows through, then the face.
  { d: path(pts), fill: 'outline', stroke: 'outline', width: O * 1.6 },
  { d: path(pts), fill: 'fxGrey', stroke: 'outline', width: O },
  // Shadow on the side away from the light, a highlight on the side toward it.
  { d: path(clip(pts, 1, 0.3, 8, 1)), fill: 'outline', opacity: 0.3 },
  { d: path(clip(pts, -1, -0.6, 22, 1)), fill: 'fxWhite', opacity: 0.12 },
  { d: cutEdges(pts), stroke: 'fxWhite', width: 1.8, opacity: 0.85 },
  { d: cutEdges(pts), stroke: glow, width: 0.6, opacity: 0.7 },
];

// ── the door in the white void ───────────────────────────────────────────────
// The great door stands on its foot (the origin): 60 wide between the posts,
// 104 tall, in a heavy stone frame. Each leaf is drawn hinged at its own foot
// corner, reaching +30 to where the two meet; the right leaf is the left one
// mirrored. Carved across the pair: ten circles joined by lines, a lattice
// three columns wide, split down the seam.
export const P26_GATE_W = 30;
export const P26_GATE_H = 104;
/** Where the eye looks out of the dark, from the door's foot. */
export const P26_GATE_EYE_Y = -72;
const GW = P26_GATE_W;
const GH = P26_GATE_H;
const NODE_R = 4.6;
// The lattice in door coordinates (0 is the seam): the left column and the seam column.
const TREE_LEFT = [
  { x: -17, y: -82 },
  { x: -17, y: -60 },
  { x: -17, y: -36 },
];
const TREE_SEAM = [
  { x: 0, y: -94 },
  { x: 0, y: -50 },
  { x: 0, y: -24 },
  { x: 0, y: -9 },
];
const join = (a: { x: number; y: number }, b: { x: number; y: number }, ra: number, rb: number): string => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  return `M${r2(GW + a.x + (dx / len) * ra)} ${r2(a.y + (dy / len) * ra)}L${r2(GW + b.x - (dx / len) * rb)} ${r2(b.y - (dy / len) * rb)}`;
};
const [BI, GE, HO] = TREE_LEFT as [Pt, Pt, Pt];
const [KE, TI, YE, MA] = TREE_SEAM as [Pt, Pt, Pt, Pt];
const carveLines =
  join(BI, GE, NODE_R, NODE_R) +
  join(GE, HO, NODE_R, NODE_R) +
  join(KE, BI, NODE_R, NODE_R) +
  join(BI, TI, NODE_R, NODE_R) +
  join(GE, TI, NODE_R, NODE_R) +
  join(TI, HO, NODE_R, NODE_R) +
  join(HO, YE, NODE_R, NODE_R) +
  join(HO, MA, NODE_R, NODE_R) +
  // The level paths, running to the seam to meet their mirror.
  join(BI, { x: 0, y: -82 }, NODE_R, 0) +
  join(GE, { x: 0, y: -60 }, NODE_R, 0) +
  join(HO, { x: 0, y: -36 }, NODE_R, 0) +
  // A crown arching over the top circle, and roots spreading under the foot.
  `M${GW - 22} -97Q${GW - 14} -103 ${GW - 5} -100.4` +
  `M${GW - 3} -4.4L${GW - 8} -1.6M${GW - 17} -31L${GW - 22} -24L${GW - 26} -21M${GW - 17} -87L${GW - 21} -93L${GW - 26} -95`;
const carveNodes =
  TREE_LEFT.map((o) => circle(GW + o.x, o.y, NODE_R)).join('') +
  TREE_SEAM.map((o) => `M${GW} ${o.y - NODE_R}A${NODE_R} ${NODE_R} 0 0 0 ${GW} ${o.y + NODE_R}Z`).join('');
const carveShine = TREE_LEFT.map((o) => `M${r2(GW + o.x - 3.2)} ${r2(o.y - 1.4)}A3 3 0 0 1 ${r2(GW + o.x + 0.8)} ${r2(o.y - 3.4)}`).join('');
// Rows of small engraved marks round the panel's edge, like lines of script too small to read.
let script = '';
for (let y = -98; y <= -6; y += 3.6) {
  const n = noise(Math.round(y), 5);
  script += `M3.6 ${r2(y)}h${r2(1.2 + 1.6 * n)}m1 0h${r2(0.8 + 1.4 * noise(Math.round(y), 9))}`;
}
for (let x = 6; x <= GW - 3; x += 3.4) script += `M${r2(x)} -100.6v${r2(-1 - 1.2 * noise(Math.round(x), 3))}M${r2(x)} -3.4v${r2(1 + 1.2 * noise(Math.round(x), 4))}`;

const GATE_FRAME =
  `M${-GW - 9} ${-GH}H${-GW}V0H${-GW - 9}Z` +
  `M${GW} ${-GH}H${GW + 9}V0H${GW}Z` +
  `M${-GW - 13} ${-GH - 13}H${GW + 13}V${-GH}H${-GW - 13}Z` +
  `M${-GW - 15} 0H${GW + 15}V5H${-GW - 15}Z`;
const GATE_CORNICE = `M${-GW - 17} ${-GH - 18}H${GW + 17}L${GW + 13} ${-GH - 13}H${-GW - 13}Z`;

// ── the shadow arms ──────────────────────────────────────────────────────────
// A grasping hand on the end: a small palm and four long thin fingers curling along +x.
const SHADOW_FINGERS = [-50, -18, 14, 46]
  .map((deg) => {
    const a = (deg * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const bx = 2.6 * ca;
    const by = 2.6 * sa;
    const tx = 10.4 * ca - 2.4 * sa * Math.sign(deg);
    const ty = 10.4 * sa + 2.4 * ca * Math.sign(deg);
    const px = -sa * 1.2;
    const py = ca * 1.2;
    return `M${r2(bx - px)} ${r2(by - py)}Q${r2(8 * ca - px * 0.4)} ${r2(8 * sa - py * 0.4)} ${r2(tx)} ${r2(ty)}Q${r2(8 * ca + px * 0.4)} ${r2(8 * sa + py * 0.4)} ${r2(bx + px)} ${r2(by + py)}Z`;
  })
  .join('');

// ── the hardened shell ───────────────────────────────────────────────────────
const SHELL_LINES = 'M-25.4 -3L-19.6 1.4L-21 8.6L-15 13.6M25.4 -3L19.6 1.4L21 8.6L15 13.6M-6.4 -24.6L0 -19.6L6.4 -24.6M-11 22.6L-5.6 18.6H5.6L11 22.6';
/** Four long hooked claws fanning up from a hard palm. */
const SHIELD_CLAWS = [-128, -106, -84, -62]
  .map((deg) => {
    const a = (deg * Math.PI) / 180;
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    // Out along the finger, hooking a little clockwise at the tip.
    return `M${r2(5 * ax - 2 * ay)} ${r2(5 * ay + 2 * ax)}Q${r2(13 * ax - 1.6 * ay)} ${r2(13 * ay + 1.6 * ax)} ${r2(19 * ax + 3 * ay)} ${r2(19 * ay - 3 * ax)}Q${r2(12 * ax + 1.6 * ay)} ${r2(12 * ay - 1.6 * ax)} ${r2(5 * ax + 2 * ay)} ${r2(5 * ay - 2 * ax)}Z`;
  })
  .join('');
const SHIELD_CLAW_SHINE = [-128, -106, -84, -62]
  .map((deg) => {
    const a = (deg * Math.PI) / 180;
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    return `M${r2(7 * ax - 1.2 * ay)} ${r2(7 * ay + 1.2 * ax)}Q${r2(12 * ax - 1 * ay)} ${r2(12 * ay + 1 * ax)} ${r2(15 * ax + 1 * ay)} ${r2(15 * ay - 1 * ax)}`;
  })
  .join('');
/** A row of sharp teeth along the grin's top lip. */
const lipAt = (x: number): number => 8 + 2.3 * (1 - (x / 12) * (x / 12));
let GRIN_TEETH = `M-11 ${r2(lipAt(-11))}`;
for (let i = 0; i < 8; i++) {
  const x0 = -11 + i * 2.75;
  GRIN_TEETH += `L${r2(x0 + 1.37)} ${r2(lipAt(x0 + 1.37) + 2.8)}L${r2(x0 + 2.75)} ${r2(lipAt(x0 + 2.75))}`;
}
GRIN_TEETH += `Q0 12.6 -11 ${r2(lipAt(-11))}Z`;
const SWORD_BLADE = 'M0 -2Q32 -4.6 62 -4.2L67 -2.6Q34 2.4 0 2Z';
/** One hexagon of the hard lattice, flat-topped, centre (x, y), radius r. */
const hexAt = (x: number, y: number, r: number): string => {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    d += `${i === 0 ? 'M' : 'L'}${r2(x + r * Math.cos(a))} ${r2(y + r * Math.sin(a))}`;
  }
  return d + 'Z';
};
/** A band of hexagons `w` wide, two rows deep, centred on the origin. */
function hexBand(w: number, r: number): string {
  let d = '';
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let col = 0; col * dx <= w; col++) {
    const x = -w / 2 + col * dx;
    const off = col % 2 === 0 ? 0 : dy / 2;
    for (let row = -1; row <= 0; row++) d += hexAt(x, row * dy + off, r * 0.92);
  }
  return d;
}
const HEX_BAND = hexBand(52, 3.2);
/** A faint hexagon texture over the body, kept clear of the eyes and mouth. */
let hexSkin = '';
{
  const r = 3.6;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let col = -8; col <= 8; col++) {
    for (let row = -8; row <= 8; row++) {
      const x = col * dx;
      const y = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      if (Math.hypot(x, y) > 22) continue;
      if (Math.abs(Math.abs(x) - 10.4) < 7.5 && y > -15 && y < 10) continue;
      if (Math.abs(x) < 7 && y > 6 && y < 17) continue;
      if (noise(col * 31 + row, 4) < 0.35) continue;
      hexSkin += hexAt(x, y, r * 0.9);
    }
  }
}
const BIG_ROCK_PTS: Pt[] = [];
for (let i = 0; i < 18; i++) {
  const a = (i / 18) * Math.PI * 2;
  const r = 14 * (0.88 + 0.22 * noise(i, 17));
  BIG_ROCK_PTS.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.92 });
}

// ── the steel arm ────────────────────────────────────────────────────────────
// Flexed: the shoulder at the origin (tucked behind the body), a heavy plate over it, the upper arm out
// along +x, the elbow, the forearm up, a big steel fist. Mirror it with `sx` for the other side.
const ARM_UP_PLATE = 'M-6 -11Q8 -17 17 -8Q19 0 16 8Q4 12 -6 9Z';
const ARM_UP = 'M10 -5.6Q18 -6.6 26 -5L26 5.4Q18 6.6 10 5.6Z' + 'M22 -4L33 -4L34.4 -25L20.6 -25Z';
const ARM_UP_JOINTS = circle(27, 0, 6.6) + 'M19.6 -28H35.4V-24.6H19.6Z';
const ARM_UP_FIST = 'M19 -41Q19 -44 22 -44H33Q36 -44 36 -41V-31Q36 -28 33 -28H22Q19 -28 19 -31Z';
const ARM_UP_SHADE = 'M10 2.6Q18 3.6 26 2.6L26 5.4Q18 6.6 10 5.6Z' + 'M30 -4L33 -4L34.4 -25L31 -25Z' + 'M32 -44H33Q36 -44 36 -41V-31Q36 -28 33 -28H32Z' + 'M5 -14Q12 -13 17 -8Q19 0 16 8Q11 10 6 10Q12 0 5 -14Z';
const ARM_UP_LINES = 'M15 -5.6V5.6M21 -5.4V5.4M22.6 -14H33.8M23.6 -44V-38M27.4 -44V-38M31.2 -44V-38M19 -36H24' + 'M-2 -12Q6 -4 4 9';
const ARM_UP_RIVETS = circle(13, 0, 1) + circle(27, 0, 2) + circle(27.6, -19, 1) + circle(1, -9, 1) + circle(9, -10, 1) + circle(13, 4, 0.9);
const ARM_UP_SHINE = 'M11 -3.6Q18 -4.4 24 -3.4M23.4 -6L22.2 -22.6M21 -42H31M-3 -9Q6 -13.6 12 -11';
const DENTS_UP = 'M14 -5.4Q16 -2.2 18.6 -5.4M17 5.6Q19 2.4 21.4 5.6M34 -18Q31 -16 34 -13M24 -40Q26 -37.4 28.6 -40';
const CRACK_UP = 'M26.4 -22L29 -19L27.2 -16.4L30 -13M6 2L10 5M3 -6L6 -3L5 0';
// Hanging down from the shoulder, the fist resting low by its side.
const ARM_DN_PLATE = 'M-7 -9Q6 -15 14 -6Q15 2 12 8Q2 11 -6 7Z';
const ARM_DN = 'M4 3L13 2L14.6 13L5.6 14Z' + 'M6.4 17L16 16.6L16.6 25L7 25.4Z';
const ARM_DN_JOINTS = circle(10.4, 15, 4.8) + 'M5.6 24.6H18V27.4H5.6Z';
const ARM_DN_FIST = 'M5 27Q5 26 7 26H17Q19 26 19 28V34Q19 36 17 36H7Q5 36 5 34Z';
const ARM_DN_SHADE = 'M10.6 2.4L13 2L14.6 13L12 13.4Z' + 'M13.6 16.8L16 16.6L16.6 25L14 25.2Z' + 'M15 26H17Q19 26 19 28V34Q19 36 17 36H15Z';
const ARM_DN_LINES = 'M4.8 8L13.8 7.4M6.6 21L16.4 20.6M9 36V31M12 36V31M15 36V31' + 'M-3 -10Q4 -3 3 7';
const ARM_DN_RIVETS = circle(10.4, 15, 1.6) + circle(8.6, 4.6, 0.9) + circle(1, -7, 1) + circle(8, -8, 1);
const ARM_DN_SHINE = 'M5.6 4.4L6.8 12.4M8 18.6L8.4 24M7 27.4H14M-4 -7Q4 -12 9 -10';
const DENTS_DN = 'M4.6 6Q7.4 7.4 6.6 10.4M15.6 18Q13 19.6 14.8 22.4M7.6 32Q10 30 12.6 32';
const CRACK_DN = 'M11.6 4L13 6.4L11.2 8.4L13.4 11';
// A sleeve and a glove reaching in from off to the left, to hold a tool: the grip at the origin, the arm along -x.
const MENDER_SLEEVE = 'M-60 -6.4L-12 -5L-10 5L-60 6.4Z';
const MENDER_HAND = 'M-12 -6.4Q-4 -8.4 1.6 -4.4Q4 0 1.6 4.4Q-4 8 -12 6.4Z';

// ── the scolding ─────────────────────────────────────────────────────────────
const SCOLD_SCRIBBLE = 'M-15 -6l3 -5l3 8l3 -8l3 8l3 -8l3 8l3 -5' + 'M-13 5l3 -5 3 8 3 -8 3 8 3 -8 3 5';

// ── the little fox's tricks ──────────────────────────────────────────────────
// A fluffy tail rooted at the origin, sweeping out to the right and curling up.
// A plump plume round a curving spine, fattest past the middle, scalloped like fur.
function plume(from: number, to: number): string {
  const steps = 16;
  const left: string[] = [];
  const right: string[] = [];
  for (let s = 0; s <= steps; s++) {
    const u = from + ((to - from) * s) / steps;
    const sx = 26 * u - 4 * u * u;
    const sy = -6 * u - 26 * u * u;
    const tx = 26 - 8 * u;
    const ty = -6 - 52 * u;
    const len = Math.hypot(tx, ty);
    const nx = -ty / len;
    const ny = tx / len;
    const fluff = 1 + 0.13 * Math.abs(Math.sin(u * Math.PI * 7));
    const r = (2.6 + 11 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.04)), 0.7)) * fluff;
    left.push(`${r2(sx + nx * r)} ${r2(sy + ny * r)}`);
    right.unshift(`${r2(sx - nx * r)} ${r2(sy - ny * r)}`);
  }
  return 'M' + left.join('L') + 'L' + right.join('L') + 'Z';
}
const TAIL = plume(0, 1);
const TAIL_TIP = plume(0.74, 1);
const TAIL_FLUFF = 'M10 -6Q13 -9 12 -13M16 -12Q20 -14 20 -19M6 0Q9 -2 9 -5';
/** A fat cloud of overlapping billows, about 44 across. */
const POOF_CLOUD = [
  [0, -9, 12],
  [-12, -3, 10],
  [12, -4, 10.5],
  [-18, 6, 8],
  [18, 6, 8.4],
  [-7, 8, 10],
  [8, 9, 9.6],
  [0, 2, 12],
]
  .map(([x, y, r]) => circle(x as number, y as number, r as number))
  .join('');
const LEAF = 'M0 0Q-9 -6 -7 -14Q-4 -21 0 -25Q4 -21 7 -14Q9 -6 0 0Z';
const TOP_BODY = 'M-21 -22Q-20 -10 0 0Q20 -10 21 -22Z';
const stripes = (shift: number): string => {
  let d = '';
  for (let i = -2; i <= 2; i++) {
    const x = i * 8 + shift;
    if (x < -19 || x > 19) continue;
    d += `M${r2(x)} -21Q${r2(x * 0.6)} -10 0 -1`;
  }
  return d;
};

// ── the elder brother's look ─────────────────────────────────────────────────
const MOON = 'M-4.6 -21.6A4.8 4.8 0 0 0 4.6 -21.6A5.8 5.8 0 0 1 -4.6 -21.6Z';
const FUR_FRONT = 'M-14 -22C-22 -24 -28 -18 -27 -11C-31 -7 -30 0 -27 3C-30 8 -28 14 -24 16C-25 21 -20 25 -16 22C-18 16 -19 9 -20 2C-20 -6 -19 -14 -14 -22Z';
const FUR_FRONT_LINES = 'M-24 -14Q-22 -11 -23 -8M-25 -2Q-23 1 -24 4M-23 9Q-21.6 12 -22.6 15';
// The long fur trailing behind, rooted at the shoulder (the origin), down and away to the left.
const pelt = (sway: number): string =>
  `M2 -6C-6 -8 -12 -2 -13 6C-15 16 ${r2(-16 + sway)} 26 ${r2(-22 + sway * 1.5)} 34C${r2(-26 + sway * 2)} 38 ${r2(-30 + sway * 2)} 40 ${r2(-36 + sway * 2.4)} 39` +
  `C${r2(-33 + sway * 2)} 36 ${r2(-30 + sway * 2)} 34 ${r2(-30 + sway * 1.6)} 30C${r2(-26 + sway)} 24 -24 14 -20 6C-16 0 -6 0 2 2Z`;
const PELT_A = pelt(0);
const PELT_B = pelt(-3);
const GRASS = 'M-7 0Q-8 -8 -11 -13M-3.4 0Q-3.6 -10 -2 -16M0 0Q1 -9 4.4 -14M3.6 0Q6 -7 9.6 -10M-5 0Q-6 -5 -7.4 -8';
const GRASS_CUT = 'M-7 0Q-7.4 -3 -8 -4.4M-3.4 0Q-3.4 -3.6 -3.2 -5M0 0Q0.4 -3 1.2 -4.4M3.6 0Q4.6 -2.4 5.6 -3.6M-5 0Q-5.4 -2.6 -6 -3.6';

const sprites = {
  // ── the door in the white void ─────────────────────────────────────────────
  /** The endless white: a great soft-edged field of white, round about the door. Draw it behind everything. */
  p26Void: [
    // Soft layers only, kept close round the door and above the ground: it draws over the host app,
    // so it fades out with no hard rim and nothing spills onto the text box below.
    { d: ellipse(0, -80, 170, 112), fill: 'softWhite', opacity: 0.85 },
    { d: ellipse(0, -80, 125, 90), fill: 'softWhite' },
    { d: ellipse(0, -76, 80, 66), fill: 'softWhite' },
    // A faint floor: a shadow pooled under the door and a horizon that is barely there, fading at its ends.
    { d: ellipse(0, 26, 110, 6), fill: 'softGrey', opacity: 0.45 },
    { d: ellipse(0, 26.4, 150, 0.6), fill: 'softGrey', opacity: 0.5 },
  ],
  /** The stone frame of the great door and the dark behind its leaves, standing on its foot (the origin). */
  p26GateBack: [
    { d: `M${-GW} ${-GH}H${GW}V0H${-GW}Z`, fill: 'fxBlack' },
    { d: ellipse(0, -60, 30, 52), fill: 'softPurple', opacity: 0.85 },
    { d: ellipse(0, P26_GATE_EYE_Y, 18, 16), fill: 'glowPurple', opacity: 0.6 },
    // A shadow thrown on the floor in front of it.
    { d: ellipse(0, 4, GW + 24, 5), fill: 'softBlack', opacity: 0.35 },
    { d: GATE_FRAME, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: GATE_CORNICE, fill: 'fxGrey', stroke: 'outline', width: O },
    // The light side of the posts and the lintel, the shadow side, the mouldings.
    { d: `M${-GW - 8} ${-GH + 1}H${-GW - 5.6}V-1H${-GW - 8}ZM${GW + 1} ${-GH + 1}H${GW + 3.4}V-1H${GW + 1}Z`, fill: 'fxWhite', opacity: 0.45 },
    { d: `M${GW + 5.6} ${-GH}H${GW + 9}V0H${GW + 5.6}ZM${-GW - 13} ${-GH - 3}H${GW + 13}V${-GH}H${-GW - 13}Z`, fill: 'outline', opacity: 0.22 },
    { d: `M${-GW - 13} ${-GH - 9}H${GW + 13}M${-GW - 15} 2.4H${GW + 15}`, stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: circle(-24, -GH - 6.4, 2.4) + circle(0, -GH - 6.4, 3) + circle(24, -GH - 6.4, 2.4), fill: 'fxGrey', stroke: 'outline', width: 1.1 },
    { d: `M${-GW - 4.5} -16V-90M${GW + 4.5} -16V-90`, stroke: 'outline', width: 0.9, opacity: 0.35 },
  ],
  /** One leaf of the door, hinged at its foot corner (the origin), reaching +30 to the seam, carved. */
  p26DoorLeaf: [
    { d: `M0 ${-GH}H${GW}V0H0Z`, fill: 'fxGrey', stroke: 'outline', width: O },
    // Light falls from the left: a lit hinge edge, a darker band toward the seam.
    { d: `M1 ${-GH + 1}H4V-1H1Z`, fill: 'fxWhite', opacity: 0.4 },
    { d: `M${GW - 5} ${-GH}H${GW}V0H${GW - 5}Z`, fill: 'outline', opacity: 0.16 },
    { d: `M2.6 ${-GH + 2.6}H${GW - 1.4}V-2.6H2.6Z`, stroke: 'outline', width: 0.9, opacity: 0.35 },
    { d: script, stroke: 'outline', width: 0.7, opacity: 0.4 },
    { d: carveLines, stroke: 'fxWhite', width: 2.4, opacity: 0.45 },
    { d: carveLines, stroke: 'outline', width: 1.25, opacity: 0.8 },
    { d: carveNodes, fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: TREE_LEFT.map((o) => circle(GW + o.x, o.y, NODE_R - 1.9)).join(''), stroke: 'outline', width: 0.8, opacity: 0.5 },
    { d: carveShine, stroke: 'fxWhite', width: 0.9, opacity: 0.7 },
    // Weathering: a hairline crack and a chipped corner.
    { d: 'M5 -58L8 -54L6.4 -50L9 -46M20 -14L23 -11', stroke: 'outline', width: 0.7, opacity: 0.45 },
  ],
  /** The great eye in the dark, open: calm, enormous, unblinking. Its iris is `p26GateIris`. */
  p26GateEye: [
    { d: ellipse(0, 0, 30, 20), fill: 'softPurple' },
    { d: 'M-21 0Q-2 -17 21 -1Q2 15 -21 0Z', fill: 'fxWhite' },
    { d: 'M-21 0Q-2 -17 21 -1Q8 -8 -4 -8Q-14 -7 -21 0Z', fill: 'fxPurple', opacity: 0.22 },
    { d: 'M-21 0Q-2 -17 21 -1Q2 15 -21 0Z', stroke: 'fxBlack', width: 1.6 },
    { d: 'M-23 1Q-3 -20 23 -2', stroke: 'fxBlack', width: 3.4 },
    { d: 'M-14 7.6Q2 12 15 5', stroke: 'fxBlack', width: 0.9, opacity: 0.6 },
  ],
  /** The same eye shut: a heavy lid in the dark. */
  p26GateEyeShut: [
    { d: ellipse(0, 0, 26, 14), fill: 'softPurple', opacity: 0.7 },
    { d: 'M-21 0Q0 9 21 -1', stroke: 'fxBlack', width: 3.2 },
    { d: 'M-21 0Q0 9 21 -1', stroke: 'fxPurple', width: 1, opacity: 0.8 },
  ],
  /** The eye's iris, to move about inside it: dark, ringed in violet, one cold glint. */
  p26GateIris: [
    { d: circle(0, 0, 6.6), fill: 'fxPurple', opacity: 0.55 },
    { d: circle(0, 0, 5.8), fill: 'fxBlack' },
    { d: circle(0, 0, 4.6), stroke: 'fxPurple', width: 1, opacity: 0.85 },
    { d: circle(0, 0, 2), fill: 'fxBlack', stroke: 'fxPurple', width: 0.5 },
    { d: circle(-2, -2.2, 1.3), fill: 'fxWhite' },
    { d: circle(2, 1.8, 0.6), fill: 'fxWhite', opacity: 0.7 },
  ],
  /** A length of a shadow arm, lying flat, 10 long, rounded at both ends, rimmed in violet: lay them along its curve. */
  p26ShadowSeg: [
    { d: 'M-6 -4.4H6A4.4 4.4 0 0 1 6 4.4H-6A4.4 4.4 0 0 1 -6 -4.4Z', fill: 'softPurple', opacity: 0.7 },
    { d: 'M-5.4 -3H5.4A3 3 0 0 1 5.4 3H-5.4A3 3 0 0 1 -5.4 -3Z', fill: 'fxBlack' },
  ],
  /** A black grasping hand, long fingers along +x. */
  p26ShadowHand: [
    { d: SHADOW_FINGERS + circle(0, 0, 3.8), stroke: 'fxPurple', width: 2.2, opacity: 0.55 },
    { d: SHADOW_FINGERS + circle(0, 0, 3.8), fill: 'fxBlack' },
  ],
  /** A pair of small white eyes, for the shadow arms. */
  p26ShadowEyes: [
    { d: ellipse(-1.8, 0, 1.1, 1.6) + ellipse(1.8, 0, 1.1, 1.6), fill: 'fxWhite' },
  ],
  /** Glyphs of knowledge pouring in: a ringed circle with a point, glowing. */
  p26GlyphA: [
    { d: circle(0, 0, 6.4), fill: 'glowPurple', opacity: 0.8 },
    { d: circle(0, 0, 3.4), stroke: 'fxWhite', width: 1.1 },
    { d: circle(0, 0, 1.1), fill: 'fxWhite' },
    { d: 'M3.4 0H5.6M-3.4 0H-5.6M0 3.4V5.6M0 -3.4V-5.6', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A three-cornered glyph inside a ring. */
  p26GlyphB: [
    { d: circle(0, 0, 6.4), fill: 'glowPurple', opacity: 0.8 },
    { d: circle(0, 0, 4), stroke: 'fxWhite', width: 0.9 },
    { d: 'M0 -4L3.46 2H-3.46Z', stroke: 'fxWhite', width: 0.9 },
  ],
  /** A square glyph turned on its corner. */
  p26GlyphC: [
    { d: circle(0, 0, 6.4), fill: 'glowPurple', opacity: 0.8 },
    { d: 'M0 -4.2L4.2 0L0 4.2L-4.2 0Z', stroke: 'fxWhite', width: 1 },
    { d: circle(0, 0, 1.6), stroke: 'fxWhite', width: 0.7 },
  ],
  /** Inside the door: the dark, a violet heart, and lines of light rushing in at the middle. Flick with `p26InsideB`. */
  p26InsideA: [
    // Soft dark only, no hard disc: it fades to nothing well inside the frame.
    { d: ellipse(0, 0, 88, 62), fill: 'softBlack', opacity: 0.9 },
    { d: ellipse(0, 0, 62, 46), fill: 'softBlack' },
    { d: ellipse(0, 0, 46, 36), fill: 'softPurple', opacity: 0.6 },
    { d: focus(3), fill: 'fxWhite', opacity: 0.5 },
  ],
  p26InsideB: [
    { d: ellipse(0, 0, 88, 62), fill: 'softBlack', opacity: 0.9 },
    { d: ellipse(0, 0, 62, 46), fill: 'softBlack' },
    { d: ellipse(0, 0, 46, 36), fill: 'softPurple', opacity: 0.6 },
    { d: focus(8), fill: 'fxWhite', opacity: 0.5 },
  ],

  // ── the hardened shell ─────────────────────────────────────────────────────
  /** A hand gone hard and black, glossed blue, red-seamed, its nails grown into long claws (along -y). */
  p26ShieldHand: [
    { d: circle(0, -4, 13), fill: 'softRed', opacity: 0.45 },
    { d: SHIELD_CLAWS, stroke: 'fxBlue', width: 1.8, opacity: 0.7 },
    { d: SHIELD_CLAWS, fill: 'fxBlack' },
    { d: SHIELD_CLAW_SHINE, stroke: 'fxWhite', width: 0.8, opacity: 0.75 },
    { d: circle(0, 0, 6.2), fill: 'fxBlack', stroke: 'fxBlue', width: 1.2 },
    { d: hexAt(1.6, 1.4, 2) + hexAt(-2, 2.8, 2), stroke: 'fxBlue', width: 0.6, opacity: 0.7 },
    { d: 'M-3.6 -2.8Q-1.6 -5 1.8 -4.6', stroke: 'fxWhite', width: 1.3, opacity: 0.85 },
    { d: 'M-4.4 1.6L-1.2 0.2L1.4 2.6L4.2 1.4', stroke: 'fxRed', width: 1.1 },
  ],
  /** A wide, sharp-toothed grin for the hard shell: worn over the mouth. */
  p26Grin: [
    { d: 'M-12.4 7.4Q0 20.6 12.4 7.4Q0 13 -12.4 7.4Z', fill: 'fxRed', opacity: 0.35 },
    { d: 'M-12 8Q0 19.4 12 8Q0 12.6 -12 8Z', fill: 'fxBlack', stroke: 'fxRed', width: 1 },
    { d: GRIN_TEETH, fill: 'fxWhite' },
  ],
  /** The hardening front: a band of hexagons blazing red, 52 wide. Stretch it to the width of the body there. */
  p26ShieldFront: [
    { d: ellipse(0, -2, 30, 9), fill: 'softRed' },
    { d: HEX_BAND, fill: 'fxBlack', opacity: 0.55 },
    { d: HEX_BAND, stroke: 'fxRed', width: 1.4 },
    { d: HEX_BAND, stroke: 'fxGold', width: 0.5, opacity: 0.8 },
    { d: 'M-27 -6.4Q0 -8.4 27 -6.4L27 -5.4Q0 -7 -27 -5.4Z', fill: 'fxWhite', opacity: 0.9 },
  ],
  /** The gloss on the hard shell, in body coordinates: a faint lattice, a blue rim, a hard highlight. */
  p26ShieldGloss: [
    { d: hexSkin, stroke: 'fxBlue', width: 0.6, opacity: 0.4 },
    { d: circle(0, 0, 25.2), stroke: 'fxBlue', width: 2.2, opacity: 0.7 },
    { d: 'M19 14Q23 6 23.6 -2', stroke: 'fxCyan', width: 1.6, opacity: 0.55 },
    { d: 'M-19 -13Q-14 -20.6 -5 -22.6', stroke: 'fxWhite', width: 2.8, opacity: 0.8 },
    { d: 'M-21.6 -5Q-22 -7.6 -21 -9.6', stroke: 'fxWhite', width: 1.8, opacity: 0.55 },
    { d: star(4, 3.4, 0.8, -90, 14, -18), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A sweep of light across the hard shell, lying flat: slide it across the body. */
  p26ShieldSheen: [{ d: 'M-3 -24L3 -24L-1 24L-7 24Z', fill: 'fxWhite', opacity: 0.5 }],
  /** Glowing red seams across the hard shell, in body coordinates, clear of the eyes and mouth. */
  p26ShieldLines: [
    { d: SHELL_LINES, stroke: 'fxRed', width: 4, opacity: 0.3 },
    { d: SHELL_LINES, stroke: 'fxRed', width: 1.6 },
    { d: SHELL_LINES, stroke: 'fxGold', width: 0.5, opacity: 0.7 },
  ],
  /** A big boulder hurled at it, lit from the upper left. */
  p26Boulder: [
    { d: ellipse(2, 2, 15, 13), fill: 'softBlack', opacity: 0.35 },
    { d: path(BIG_ROCK_PTS), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M2 -12C11 -8 14 2 10 10L2 12.4C8 5 8 -4 2 -12Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-9 -8Q-4 -12 2 -11.6', stroke: 'fxWhite', width: 1.6, opacity: 0.55 },
    { d: 'M-8 -2L-4 0L-5 4M3 2L7 5L6 8M-2 -8L1 -5', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: circle(-6, 6, 1.2) + circle(6, -4, 0.9) + circle(-1, 9, 0.8), fill: 'outline', opacity: 0.3 },
  ],
  /** The boulder at the instant it hits: cracks shoot through it. */
  p26BoulderCracked: [
    { d: path(BIG_ROCK_PTS), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M2 -12C11 -8 14 2 10 10L2 12.4C8 5 8 -4 2 -12Z', fill: 'outline', opacity: 0.22 },
    { d: 'M11 0L6 -1L1 -6L-3 -10M6 -1L0 3L-5 2L-10 -2M0 3L-2 8L-4 10M6 -1L8 6', stroke: 'fxWhite', width: 2.6 },
    { d: 'M11 0L6 -1L1 -6L-3 -10M6 -1L0 3L-5 2L-10 -2M0 3L-2 8L-4 10M6 -1L8 6', stroke: 'outline', width: 1.2 },
  ],
  /** A chunk of shattered rock, shaded. */
  p26Shard: [
    { d: 'M-4 1.6L-2 -3.4L2.6 -3.8L4.6 0.6L1 4L-3 3.4Z', fill: 'fxGrey', stroke: 'outline', width: 1.1 },
    { d: 'M1 4L4.6 0.6L2.6 -1Z', fill: 'outline', opacity: 0.25 },
  ],
  /** A sword, its hilt at the origin, the blade along +x. */
  p26Sword: [
    { d: 'M-16 -2.2H0V2.2H-16Z', fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: 'M-13 -2.2L-10 2.2M-8 -2.2L-5 2.2', stroke: 'fxRed', width: 1.2 },
    { d: ellipse(0.4, 0, 1.8, 5.6), fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: SWORD_BLADE, fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M2 -0.6Q32 -2.6 64 -3', stroke: 'metalShade', width: 1, opacity: 0.6 },
    { d: 'M3 1Q34 -1 64 -2.4', stroke: 'fxWhite', width: 1, opacity: 0.85 },
  ],
  /** The hilt end of the sword, snapped off with a jagged edge. */
  p26SwordStub: [
    { d: 'M-16 -2.2H0V2.2H-16Z', fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: 'M-13 -2.2L-10 2.2M-8 -2.2L-5 2.2', stroke: 'fxRed', width: 1.2 },
    { d: ellipse(0.4, 0, 1.8, 5.6), fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: 'M0 -2Q15 -3.4 30 -3.6L27.4 -1.6L31.4 0.2L28.6 1.2Q15 2 0 2Z', fill: 'metal', stroke: 'outline', width: 1.2 },
  ],
  /** The broken-off half of the blade, its point along +x. */
  p26SwordTip: [
    { d: 'M-16 -3.6Q2 -4.6 16 -4.2L21 -2.6Q4 1.6 -16 1.2L-13.4 0L-17 -1.6Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-12 -0.6Q4 -1.6 18 -2.6', stroke: 'fxWhite', width: 0.9, opacity: 0.85 },
  ],
  /** A flake of the hard shell coming away: black, rimmed blue, a red seam. */
  p26ShellFlake: [
    { d: 'M-4.6 -2.4L2.4 -4.6L5 0.6L1.6 4L-4 2.8Z', fill: 'fxBlack', stroke: 'fxBlue', width: 0.8, opacity: 0.95 },
    { d: 'M-3 -1.6L1.6 -3', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
  ],
  /** Little zigzags of an itch. */
  p26Itch: [{ d: 'M-4 -3l2 -2l2 2l2 -2l2 2M-3 3l2 -2 2 2 2 -2 2 2', stroke: 'ink', width: 1.3 }],

  // ── the steel arm ──────────────────────────────────────────────────────────
  /** A steel arm flexed: the shoulder at the origin under a heavy plate, the upper arm out along +x, the forearm and fist up. */
  p26SteelArmUp: [
    { d: ARM_UP, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_UP_JOINTS, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_UP_FIST, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_UP_PLATE, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_UP_SHADE, fill: 'metalShade', opacity: 0.8 },
    { d: ARM_UP_LINES, stroke: 'outline', width: 1, opacity: 0.6 },
    { d: ARM_UP_RIVETS, fill: 'metalShade', stroke: 'outline', width: 0.7 },
    { d: ARM_UP_SHINE, stroke: 'fxWhite', width: 1.3, opacity: 0.8 },
  ],
  /** Dents and cracks in the flexed arm. Lay it over `p26SteelArmUp`. */
  p26DentsUp: [
    { d: DENTS_UP, stroke: 'metalShade', width: 2 },
    { d: DENTS_UP, stroke: 'outline', width: 0.9 },
    { d: CRACK_UP, stroke: 'outline', width: 1.2 },
  ],
  /** The steel arm hanging down from the shoulder (the origin), the fist resting low. */
  p26SteelArmDown: [
    { d: ARM_DN, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_DN_JOINTS, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_DN_FIST, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_DN_PLATE, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_DN_SHADE, fill: 'metalShade', opacity: 0.8 },
    { d: ARM_DN_LINES, stroke: 'outline', width: 1, opacity: 0.6 },
    { d: ARM_DN_RIVETS, fill: 'metalShade', stroke: 'outline', width: 0.7 },
    { d: ARM_DN_SHINE, stroke: 'fxWhite', width: 1.3, opacity: 0.8 },
  ],
  /** Dents and a crack in the hanging arm. Lay it over `p26SteelArmDown`. */
  p26DentsDown: [
    { d: DENTS_DN, stroke: 'metalShade', width: 2 },
    { d: DENTS_DN, stroke: 'outline', width: 0.9 },
    { d: CRACK_DN, stroke: 'outline', width: 1.2 },
  ],
  /** A sleeve and a work glove reaching in from off to the left: the grip at the origin. */
  p26Mender: [
    { d: MENDER_SLEEVE, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-60 2.6L-11 2.4L-10 5L-60 6.4Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-15 -5.6L-13 5.6M-19 -5.8L-18 5.8', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: MENDER_HAND, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-4 -6Q0 -2 -4 1M-7 -6.6Q-3 -2 -7 2', stroke: 'outline', width: 0.9, opacity: 0.6 },
  ],
  /** A bump rising on top of its head, in the body's own colour. */
  p26Bump: [
    { d: ellipse(0, 0, 6.4, 5), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-3.4 -1.6Q-2 -3.6 0.6 -3.6', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
    { d: 'M-8.6 -3L-11 -5.6M8.6 -3L11 -5.6M0 -6.6V-9.6', stroke: 'ink', width: 1.1 },
  ],
  /** A spiky bubble of furious scolding, its tail at the lower right. */
  p26ScoldBubble: [
    { d: 'M14 10L30 22L20 6Z', fill: 'fxWhite', stroke: 'outline', width: O },
    { d: star(15, 25, 19.6), fill: 'fxWhite', stroke: 'outline', width: O },
    { d: SCOLD_SCRIBBLE, stroke: 'fxRed', width: 2 },
    { d: 'M10 -14Q10 -11 7 -11M13 -14Q13 -11 16 -11M10 -6Q10 -9 7 -9M13 -6Q13 -9 16 -9', stroke: 'fxRed', width: 1.6 },
  ],
  /** A screwdriver, its tip at the origin, the handle out along -x. */
  p26Screwdriver: [
    { d: 'M-22 -3.2Q-24 0 -22 3.2H-11V-3.2Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-20 -1.4H-13M-20 1.4H-13', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
    { d: 'M-11 -1.1H-1.4L0 0L-1.4 1.1H-11Z', fill: 'metal', stroke: 'outline', width: 1 },
  ],

  // ── claws and the boulder ──────────────────────────────────────────────────
  /** White dog ears, worn on the head in body coordinates, pink inside. */
  p26DogEars: [
    { d: 'M-19.6 -14.6Q-26 -31 -17.4 -43Q-9 -36 -5 -24Z' + 'M19.6 -14.6Q26 -31 17.4 -43Q9 -36 5 -24Z', fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-17.4 -18Q-21.4 -30 -16.8 -38Q-11.6 -32 -8.6 -24.6Z' + 'M17.4 -18Q21.4 -30 16.8 -38Q11.6 -32 8.6 -24.6Z', fill: 'fxPink', opacity: 0.8 },
    { d: 'M-12 -38Q-9 -33 -6.6 -27M12 -38Q9 -33 6.6 -27', stroke: 'fxGrey', width: 1, opacity: 0.6 },
  ],
  /** Long white hair, from the crown of its head (the origin) falling behind it to the ground. */
  p26WhiteMane: [
    { d: 'M-22 -6Q-30 14 -30 34Q-24 40 -16 36Q-10 42 -2 38Q6 43 14 37Q22 41 30 34Q31 12 22 -6Q12 -18 0 -18Q-12 -18 -22 -6Z', fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-22 18Q-24 28 -22 36M-8 22Q-8 32 -9 39M8 22Q9 32 7 40M22 16Q25 26 24 36', stroke: 'fxGrey', width: 1.2, opacity: 0.7 },
    { d: 'M14 -12Q24 0 26 30Q28 36 30 34Q31 12 22 -6Q18 -10 14 -12Z', fill: 'fxGrey', opacity: 0.35 },
  ],
  /** A clawed hand in a wide red sleeve: palm at the origin, four long claws out along -y, the sleeve along +y. */
  p26Claw: [
    { d: 'M-5.4 2L-8.4 12Q0 15.4 8.4 12L5.4 2Z', fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M2.6 2.6L5.4 13Q7 12.6 8.4 12L5.4 2Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-7.6 10.6Q0 13.6 7.6 10.6', stroke: 'fxWhite', width: 1, opacity: 0.6 },
    {
      d: [-128, -106, -84, -62]
        .map((deg) => {
          const a = (deg * Math.PI) / 180;
          const ax = Math.cos(a);
          const ay = Math.sin(a);
          return `M${r2(4 * ax - 1.4 * ay)} ${r2(4 * ay + 1.4 * ax)}Q${r2(10 * ax - 0.4 * ay)} ${r2(10 * ay + 0.4 * ax)} ${r2(16 * ax + 2.4 * ay)} ${r2(16 * ay - 2.4 * ax)}L${r2(4 * ax + 1.4 * ay)} ${r2(4 * ay - 1.4 * ax)}Z`;
        })
        .join(''),
      fill: 'fxWhite',
      stroke: 'outline',
      width: 1.2,
    },
    { d: circle(0, 0, 5.4), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-2.6 -1.6V1.4M0 -2.4V1M2.6 -1.6V1.4', stroke: 'outline', width: 0.9, opacity: 0.6 },
  ],
  /** Four crescents of golden claw-light, laid along the cuts through `p26Rock` (same origin): haze, body, white core. */
  p26ClawArcs: [
    { d: crescents(9, 4.2, 56), fill: 'softGold', opacity: 0.4 },
    { d: crescents(9, 2, 54), fill: 'fxGold', stroke: 'fxOrange', width: 0.9 },
    { d: crescents(9, 0.8, 48), fill: 'fxWhite' },
  ],
  /** The same claw-light thinning as it fades. */
  p26ClawArcsThin: [
    { d: crescents(9, 3, 52), fill: 'softGold', opacity: 0.32 },
    { d: crescents(9, 1.2, 50), fill: 'fxGold', stroke: 'fxOrange', width: 0.6 },
    { d: crescents(9, 0.45, 44), fill: 'fxWhite' },
  ],
  /** A big boulder standing on its base (the origin), whole: lit from the upper left. */
  p26Rock: [
    { d: ellipse(0, 0, 25, 3.4), fill: 'softBlack', opacity: 0.6 },
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.22 },
    { d: 'M-15 -30Q-8 -40 2 -41', stroke: 'fxWhite', width: 1.8, opacity: 0.5 },
    { d: ROCK_CRACKS, stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: circle(-6, -14, 1) + circle(7, -26, 0.8) + circle(-12, -4, 0.8) + circle(10, -6, 1), fill: 'outline', opacity: 0.3 },
  ],
  /** The boulder's slabs once the claws have been through it, upper left to lower right. */
  p26Slab0: slabShapes(SLABS[0] as Pt[]),
  p26Slab1: slabShapes(SLABS[1] as Pt[]),
  p26Slab2: slabShapes(SLABS[2] as Pt[]),
  p26Slab3: slabShapes(SLABS[3] as Pt[]),
  p26Slab4: slabShapes(SLABS[4] as Pt[]),
  /** The boulder's top, cut off by the whip along a line sloping down to the right. */
  p26RockTop: slabShapes(HALF_TOP, 'fxGreen'),
  /** The same top, drawn about its own middle (`P26_TOP_C` from the base), so it can tip and tumble. */
  p26RockTopC: slabShapes(TOP_CENTRED, 'fxGreen'),
  /** The boulder's base, left standing. */
  p26RockBase: slabShapes(HALF_BASE, 'fxGreen'),

  // ── the little fox's tricks ────────────────────────────────────────────────
  /** A green leaf, its stem at the origin. */
  p26Leaf: [
    { d: LEAF, fill: 'fxGreen', stroke: 'outline', width: 1.3 },
    { d: 'M0 0V-21M0 -8L-4 -12M0 -13L4 -17', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: 'M0 0L-1 3.4', stroke: 'outline', width: 1.3 },
  ],
  /** A fluffy fox tail rooted at the origin, sweeping out to the right and curling up. */
  p26FoxTail: [
    { d: TAIL, fill: 'fxOrange', stroke: 'outline', width: O },
    { d: TAIL_TIP, fill: 'fxWhite' },
    { d: TAIL_FLUFF, stroke: 'outline', width: 0.9, opacity: 0.5 },
    { d: TAIL, stroke: 'outline', width: O },
  ],
  /** A big round pink floating balloon creature with a face. */
  p26Balloon: [
    { d: 'M-3.4 29L0 25L3.4 29Z', fill: 'fxPink', stroke: 'outline', width: 1.2 },
    { d: circle(0, 0, 28), fill: 'fxPink', stroke: 'outline', width: O },
    { d: 'M14 -20A28 28 0 0 1 4 27.6A24 24 0 0 0 14 -20Z', fill: 'fxPurple', opacity: 0.2 },
    { d: ellipse(-12, -14, 6, 4), fill: 'fxWhite', opacity: 0.6 },
    { d: ellipse(-8.6, -2, 3.8, 5.6) + ellipse(8.6, -2, 3.8, 5.6), fill: 'fxBlack' },
    { d: circle(-9.6, -4, 1.4) + circle(7.6, -4, 1.4), fill: 'fxWhite' },
    { d: 'M-4 8Q0 13 4 8Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: circle(-16, 6, 3.4) + circle(16, 6, 3.4), fill: 'fxRed', opacity: 0.3 },
  ],
  /** A wooden spinning top standing on its point (the origin). Flick with `p26TopB` as it spins. */
  p26TopA: [
    { d: 'M-2.4 -34H2.4V-24H-2.4Z', fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: TOP_BODY, fill: 'fxRed', stroke: 'outline', width: O },
    { d: ellipse(0, -22, 21, 5), fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: stripes(0), stroke: 'fxGold', width: 1.6 },
    { d: 'M-20 -16Q0 -10 20 -16', stroke: 'woodLight', width: 2.2 },
  ],
  p26TopB: [
    { d: 'M-2.4 -34H2.4V-24H-2.4Z', fill: 'wood', stroke: 'outline', width: 1.2 },
    { d: TOP_BODY, fill: 'fxRed', stroke: 'outline', width: O },
    { d: ellipse(0, -22, 21, 5), fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: stripes(4), stroke: 'fxGold', width: 1.6 },
    { d: 'M-20 -16Q0 -10 20 -16', stroke: 'woodLight', width: 2.2 },
  ],
  /** A puff of white smoke where it changes: a fat cloud of round billows, grey-shaded underneath. */
  p26Poof: [
    { d: circle(0, 0, 30), fill: 'softWhite' },
    { d: POOF_CLOUD, stroke: 'fxGrey', width: 3 },
    { d: POOF_CLOUD, fill: 'fxWhite' },
    { d: 'M-17 9Q-8 15 0 11Q9 16 18 8Q14 15 4 17Q-8 18 -17 9Z', fill: 'fxGrey', opacity: 0.35 },
    { d: 'M-12 -9Q-9 -14 -3 -14M6 -15Q10 -17 14 -13', stroke: 'fxGrey', width: 1, opacity: 0.6 },
    { d: circle(-9, -6, 3) + circle(8, -9, 2.2), fill: 'fxWhite' },
  ],
  /** A small billow thrown off the puff. */
  p26PoofBit: [
    { d: circle(0, 0, 5.2) + circle(4, 1.6, 3.6) + circle(-4, 1.8, 3.4), stroke: 'fxGrey', width: 2.2 },
    { d: circle(0, 0, 5.2) + circle(4, 1.6, 3.6) + circle(-4, 1.8, 3.4), fill: 'fxWhite' },
    { d: 'M-5 3Q0 5.6 5 3', stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
  ],
  /** Lines of spin round a top. */
  p26SpinLines: [{ d: 'M-28 -26Q-31 -18 -26 -12M28 -26Q31 -18 26 -12M-20 -4Q0 4 20 -4', stroke: 'ink', width: 1.3, opacity: 0.7 }],
  /** A small roadside stone figure on a plinth, standing on the origin, eyes carved shut. */
  p26Statue: [
    { d: 'M-17 -7H17V0H-17Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-13 -7C-14 -18 -11 -26 -6 -28H6C11 -26 14 -18 13 -7Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: circle(0, -36, 10.4), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-8 -27Q0 -20 8 -27L6 -28H-6Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-6.4 -36Q-4 -34 -1.6 -36M1.6 -36Q4 -34 6.4 -36M-1.6 -31Q0 -30 1.6 -31', stroke: 'outline', width: 1.2 },
    { d: 'M-4 -18V-10M4 -18V-10M-6 -44Q-3 -46.6 1 -46', stroke: 'outline', width: 1, opacity: 0.4 },
    { d: circle(-10, -3.4, 1.4) + circle(9, -12, 1.2) + circle(-6, -44, 1), fill: 'fxGreen', opacity: 0.55 },
  ],

  // ── the elder brother's look ───────────────────────────────────────────────
  /** Worn in body coordinates: a crescent moon on its brow, and white fur draped over its left shoulder. */
  p26Lord: [
    { d: MOON, fill: 'fxPurple', stroke: 'fxWhite', width: 0.9 },
    { d: MOON, fill: 'fxBlue', opacity: 0.45 },
    { d: FUR_FRONT, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: FUR_FRONT_LINES, stroke: 'fxGrey', width: 1.1 },
  ],
  /** The long white fur trailing from behind its shoulder (the origin), down and away. Flick with `p26PeltB`. */
  p26PeltA: [
    { d: PELT_A, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-12 10Q-14 18 -18 24M-18 26Q-22 32 -28 36', stroke: 'fxGrey', width: 1.1 },
  ],
  p26PeltB: [
    { d: PELT_B, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-12 10Q-14.6 18 -19.6 24M-20 26Q-25 32 -32 36', stroke: 'fxGrey', width: 1.1 },
  ],
  /** A hand with two fingers held out together along -y, the others curled; palm at the origin. */
  p26TwoFingers: [
    { d: 'M-3.4 -2V-12.4Q-3.4 -14 -1.8 -14Q-0.2 -14 -0.2 -12.4V-2Z' + 'M0.2 -2V-13Q0.2 -14.6 1.8 -14.6Q3.4 -14.6 3.4 -13V-2Z', fill: 'body', stroke: 'outline', width: 1.2 },
    { d: circle(0, 0, 4.6), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-3 1.6Q0 3.4 3 1.6', stroke: 'outline', width: 0.9, opacity: 0.6 },
  ],
  /**
   * A length of the whip of light, lying flat, 10 long: a lime haze, a bar of
   * yellow-green light, a white-hot thread down its middle. Laid end to end,
   * overlapping, along its curve, they make one unbroken lash.
   */
  p26WhipSeg: [
    { d: 'M-6.4 -5.4H6.4V5.4H-6.4Z', fill: 'softGreen', opacity: 0.55 },
    { d: 'M-6 -3.6H6V3.6H-6Z', fill: 'fxGreen', opacity: 0.55 },
    { d: 'M-6 -3.4H6V3.4H-6Z', fill: 'beamGold', opacity: 0.9 },
    { d: 'M-6 -2.6H6V2.6H-6Z', fill: 'beamGreen', opacity: 0.8 },
    { d: 'M-6 -0.7H6V0.7H-6Z', fill: 'fxWhite' },
  ],
  /** The same, a frame later: thinner and brighter, to flicker with `p26WhipSeg`. */
  p26WhipSegB: [
    { d: 'M-6.4 -4.6H6.4V4.6H-6.4Z', fill: 'softGreen', opacity: 0.5 },
    { d: 'M-6 -3.2H6V3.2H-6Z', fill: 'fxGreen', opacity: 0.55 },
    { d: 'M-6 -3H6V3H-6Z', fill: 'beamGold', opacity: 0.95 },
    { d: 'M-6 -2.2H6V2.2H-6Z', fill: 'beamGreen', opacity: 0.75 },
    { d: 'M-6 -0.9H6V0.9H-6Z', fill: 'fxWhite' },
  ],
  /** The bright head of the whip: a lime glow, a white star, a hard core. */
  p26WhipTip: [
    { d: circle(0, 0, 12), fill: 'softGreen', opacity: 0.8 },
    { d: circle(0, 0, 7), fill: 'glowGreen' },
    { d: star(4, 9, 1.6), fill: 'fxWhite', opacity: 0.9 },
    { d: circle(0, 0, 2.2), fill: 'fxWhite' },
  ],
  /** Light gathering at the fingertips before the flick: a lime glow with a white heart. */
  p26WhipGather: [
    { d: circle(0, 0, 16), fill: 'softGreen', opacity: 0.7 },
    { d: circle(0, 0, 8), fill: 'glowGold', opacity: 0.8 },
    { d: circle(0, 0, 5.4), fill: 'glowGreen' },
    { d: star(4, 11, 1.2, -45), fill: 'fxWhite', opacity: 0.8 },
    { d: circle(0, 0, 1.8), fill: 'fxWhite' },
  ],
  /** The cut through the boulder, lying flat along +x, 60 long: a seam of green light. */
  p26CutGlow: [
    { d: 'M-30 -4H30V4H-30Z', fill: 'softGreen' },
    { d: 'M-30 -1.6H30V1.6H-30Z', fill: 'beamGreen' },
    { d: 'M-30 -0.5H30V0.5H-30Z', fill: 'fxWhite' },
  ],
  /** A tall clump of grass standing on the origin: filled blades, a dark and a light side. */
  p26Tuft: [
    { d: 'M-9 0Q-11 -10 -16 -17Q-8 -12 -5 0ZM-5 0Q-6 -14 -3 -24Q0 -12 0 0ZM-1 0Q2 -14 8 -21Q4 -9 4 0ZM3 0Q8 -9 15 -12Q8 -6 8 0Z', fill: 'fxGreen', stroke: 'outline', width: 1.2 },
    { d: 'M-5 0Q-6 -14 -3 -24Q-2 -12 -2 0ZM3 0Q8 -9 15 -12Q9 -6 6 0Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-10 -4Q-11 -9 -13 -12M-3 -6Q-3.4 -14 -3 -19M3 -5Q5 -12 7 -16', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
  ],
  /** The same clump cut clean across, low: stubs with pale, fresh tops. */
  p26TuftCut: [
    { d: 'M-9 0Q-9.6 -3 -11 -5L-7 -5Q-6 -2 -5 0ZM-5 0L-5.2 -6L-1.4 -6L0 0ZM-1 0Q0 -3 1.6 -6.4L5 -6.4Q4 -3 4 0ZM3 0Q5 -3 7 -5.4L10 -5.4Q8 -3 8 0Z', fill: 'fxGreen', stroke: 'outline', width: 1.2 },
    { d: 'M-11 -5L-7 -5M-5.2 -6L-1.4 -6M1.6 -6.4L5 -6.4M7 -5.4L10 -5.4', stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** A tuft of grass standing on the origin. */
  p26Grass: [
    { d: GRASS, stroke: 'outline', width: 3.2 },
    { d: GRASS, stroke: 'fxGreen', width: 1.6 },
  ],
  /** The same tuft cut down to stubs. */
  p26GrassCut: [
    { d: GRASS_CUT, stroke: 'outline', width: 3.2 },
    { d: GRASS_CUT, stroke: 'fxGreen', width: 1.6 },
  ],
  /** A cut blade of grass, tumbling. */
  p26GrassBit: [
    { d: 'M-1.4 -8Q2.4 0 -0.6 8L1 8Q4 0 0.4 -8Z', fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: 'M-1.4 -8L0.4 -8', stroke: 'fxGold', width: 1.2 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_26: Record<keyof typeof sprites, readonly Shape[]> = sprites;
