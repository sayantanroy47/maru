/**
 * Sprite pack for the superpowers in ../../superpowers/transmutes-and-teachers.ts: a steel arm that grows a blade, a red
 * coat, blue lightning, a boulder cut in two; a proud parent's photographs; a
 * marked arm that breaks stone; fingers that shoot out as black blades and a
 * pillar sliced like bread; a housewife's throws and her huge husband; a
 * rooftop rifle, its scope, and a puppy.
 *
 * Every name here starts with `p33`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, spritePack, star } from '../../shape-kit';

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
    if (sa >= 0) out.push({ x: a.x, y: a.y, cut: a.cut });
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, cut: true });
    }
  }
  return out;
}

/** The edges of a piece that lie along a cut: the fresh, pale faces. */
function cutEdges(points: readonly Pt[]): string {
  let d = '';
  for (let i = 0; i < points.length; i++) {
    const a = points[i] as Pt;
    const b = points[(i + 1) % points.length] as Pt;
    if (a.cut && b.cut) d += `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`;
  }
  return d;
}

const shift = (points: readonly Pt[], dx: number, dy: number): Pt[] => points.map((p) => ({ x: p.x + dx, y: p.y + dy, cut: p.cut }));
const centre = (points: readonly Pt[]): Pt => ({
  x: points.reduce((s, p) => s + p.x, 0) / Math.max(1, points.length),
  y: points.reduce((s, p) => s + p.y, 0) / Math.max(1, points.length),
});

/** A jagged line of lightning from one point to another, with a fork or two. */
function zigzag(x0: number, y0: number, x1: number, y1: number, steps: number, amp: number, seed: number, forks = 0): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  let d = `M${r2(x0)} ${r2(y0)}`;
  const mids: Pt[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const off = i === steps ? 0 : (noise(i, seed) - 0.5) * 2 * amp;
    const px = x0 + dx * t + nx * off;
    const py = y0 + dy * t + ny * off;
    d += `L${r2(px)} ${r2(py)}`;
    mids.push({ x: px, y: py });
  }
  for (let f = 0; f < forks; f++) {
    const at = mids[Math.min(mids.length - 1, 1 + f * 2)] as Pt;
    const side = f % 2 === 0 ? 1 : -1;
    const fx = at.x + (dx / len) * 6 + nx * side * (5 + 4 * noise(f, seed + 9));
    const fy = at.y + (dy / len) * 6 + ny * side * (5 + 4 * noise(f, seed + 9));
    d += `M${r2(at.x)} ${r2(at.y)}L${r2((at.x + fx) / 2 + nx * side * 1.5)} ${r2((at.y + fy) / 2 + ny * side * 1.5)}L${r2(fx)} ${r2(fy)}`;
  }
  return d;
}

/** Lightning bursting out from a point in every direction. */
function burstBolts(count: number, from: number, to: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + noise(i, seed) * 0.8;
    const reach = to * (0.6 + 0.4 * noise(i, seed + 3));
    d += zigzag(Math.cos(a) * from, Math.sin(a) * from, Math.cos(a) * reach, Math.sin(a) * reach, 4, 3, seed + i * 7, 1);
  }
  return d;
}

/** Lightning in three layers: a wide coloured haze, the colour, a white-hot core. */
const bolts = (d: string, haze: 'fxBlue' | 'fxRed', mid: 'fxCyan' | 'fxOrange' | 'fxRed', thick = 1): Shape[] => [
  { d, stroke: haze, width: 4 * thick, opacity: 0.4 },
  { d, stroke: mid, width: 2 * thick },
  { d, stroke: 'fxWhite', width: 0.8 * thick },
];

// ── the steel arm, the blade, the coat ──────────────────────────────────────
// The steel arm is drawn from its shoulder (the origin) out along +x: the
// upper arm hides behind the body, the forearm and fist reach out from its side.
const ARM_UPPER = 'M0 -5.6H13V5.6H0Z';
const ARM_FORE = 'M15 -6.8Q25 -7.8 35 -6.2L35.6 6.2Q25 7.8 15 6.8Z';
const ARM_FORE_SHADE = 'M15 2.6Q25 3.6 35.4 2.4L35.6 6.2Q25 7.8 15 6.8Z';
const ARM_LINES = 'M21.4 -7.4L22.2 7.4M29.6 -6.8L30.2 6.8M22.4 -0.6H29.8';
const ARM_RIVETS = circle(18, -4, 0.95) + circle(18, 4, 0.95) + circle(32.8, -3.8, 0.95) + circle(32.8, 3.8, 0.95) + circle(26, -4.4, 0.8);
const ARM_WRIST = 'M35 -5.6H38.6V5.6H35Z';
const ARM_FIST = 'M38 -6.6Q44.4 -7.8 47.8 -4.8Q49.8 0 47.8 4.8Q44.4 7.8 38 6.6Z';
const ARM_FIST_SHADE = 'M38 2.4Q44 3.4 49 2.2Q48.8 4.2 47.8 4.8Q44.4 7.8 38 6.6Z';
const ARM_KNUCKLES = 'M44.6 -4.4H48.6M44.8 -1.4H49.4M44.8 1.6H49.2M44.4 4.4H47.8';
const ARM_THUMB = 'M38.6 -6.2Q42.6 -9.6 46.2 -6.6';

/** Where the blade is fixed on the steel arm, in the arm's own drawing: on top of the forearm, by the wrist. */
export const P33_BLADE_ROOT = { x: 30, y: -3.6 };
/** How long the grown blade is, from its root to its point. */
export const P33_BLADE_LEN = 60;

// The blade, from its root (the origin) out along +x: a straight back, the
// edge underneath, the point swept up to meet the back.
const BLADE = `M-6 -3.4L${P33_BLADE_LEN - 8} -3.4Q${P33_BLADE_LEN - 2} -2.2 ${P33_BLADE_LEN} 2.4L-6 5Z`;
const BLADE_BEVEL = `M-6 2L${P33_BLADE_LEN - 4} 1.4Q${P33_BLADE_LEN - 1} 1.8 ${P33_BLADE_LEN} 2.4L-6 5Z`;

const COAT =
  'M-20 -10Q-27 -2 -29 8L-37 22.6Q-38 26.6 -31 26.6L-10 26Q0 25.4 10 26L31 26.6Q38 26.6 37 22.6L29 8Q27 -2 20 -10Q0 -16 -20 -10Z';
const COAT_FLARE =
  'M-20 -10Q-27 -2 -29 8L-35 22.6Q-36 26.6 -29 26.6L-8 26Q10 26 24 25Q42 25 56 18Q62 15 66 9Q57 11 52 8Q58 5 60 0Q50 3 40 2L30 -3Q27 -7 20 -10Q0 -16 -20 -10Z';

const ROCK_R = 22;
const ROCK_PTS: Pt[] = [];
for (let i = 0; i < 30; i++) {
  const a = (i / 30) * Math.PI * 2;
  const wobble = 1 + 0.08 * (noise(i, 33) - 0.5) * 2;
  ROCK_PTS.push({ x: r2(Math.cos(a) * ROCK_R * wobble * (1 + 0.06 * Math.sin(a * 2))), y: r2(Math.min(0, -ROCK_R + Math.sin(a) * ROCK_R * 1.04 * wobble)) });
}
// The cut: one stroke down to the right through the middle of the boulder.
const CUT_DEG = 20;
const CUT_A = (CUT_DEG * Math.PI) / 180;
const CUT_NX = -Math.sin(CUT_A);
const CUT_NY = Math.cos(CUT_A);
const CUT_C = CUT_NY * -25;
/** The direction the top half slides along the cut. */
export const P33_CUT_DIR = { x: Math.cos(CUT_A), y: Math.sin(CUT_A) };
const ROCK_TOP = clip(ROCK_PTS, CUT_NX, CUT_NY, CUT_C, -1);
const ROCK_BASE = clip(ROCK_PTS, CUT_NX, CUT_NY, CUT_C, 1);
/** The middle of the cut-off top, from the boulder's foot: the top's own drawing is centred there so it can tumble. */
export const P33_TOP_C = centre(ROCK_TOP);
const ROCK_TOP_C = shift(ROCK_TOP, -P33_TOP_C.x, -P33_TOP_C.y);
/** The line of the cut across the whole boulder, for the glow before it parts. */
const CUT_LINE = `M${r2(-ROCK_R - 4)} ${r2(-25 - (ROCK_R + 4) * Math.tan(CUT_A))}L${r2(ROCK_R + 4)} ${r2(-25 + (ROCK_R + 4) * Math.tan(CUT_A))}`;

/** A stone piece with its shading: shadow away from the light (upper left), a highlight toward it, cracks, fresh cut faces. */
const stone = (pts: readonly Pt[], cracks = ''): Shape[] => [
  { d: path(pts), fill: 'fxGrey', stroke: 'outline', width: O },
  { d: path(clip(pts, 1, 0.25, 7, 1)), fill: 'outline', opacity: 0.22 },
  { d: path(clip(pts, -1, -0.7, 20, 1)), fill: 'fxWhite', opacity: 0.2 },
  { d: cracks || 'M0 0', stroke: 'outline', width: 1.1, opacity: 0.5 },
  { d: cutEdges(pts) || 'M0 0', stroke: 'fxWhite', width: 2, opacity: 0.9 },
  { d: cutEdges(pts) || 'M0 0', stroke: 'fxCyan', width: 0.7, opacity: 0.6 },
];
const ROCK_CRACKS = 'M-14 -34L-10 -30L-12 -25M5 -40L7 -35M-16 -9L-11 -7M9 -13L13 -10L12 -6M-4 -12L-2 -9';

const ARC_A = burstBolts(6, 5, 24, 11);
const ARC_B = burstBolts(7, 4, 26, 29);
const CRAWL_A = zigzag(0, 0, 50, 0, 9, 4.2, 5, 3);
const CRAWL_B = zigzag(0, 0, 50, 0, 9, 4.2, 17, 3);


// ── the proud parent ────────────────────────────────────────────────────────
/** A photograph, 18 by 22, centred: a white border, the picture, a caption strip; `bg` and `ground` set the scene. */
const photo = (bg: 'fxPink' | 'fxCyan' | 'fxGold', ground: 'fxGreen' | 'fxBlue' | 'fxPink', face: string, extra: Shape): Shape[] => [
  { d: 'M-7 -9H11V13H-7Z', fill: 'fxBlack', opacity: 0.22 },
  { d: 'M-9 -11H9V11H-9Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
  { d: 'M-7 -9H7V5H-7Z', fill: bg, opacity: 0.4 },
  { d: 'M-7 1.4Q0 0 7 1.4V5H-7Z', fill: ground, opacity: 0.45 },
  extra,
  { d: circle(0, -0.4, 4.8), fill: 'body', stroke: 'outline', width: 0.9 },
  { d: circle(-1.6, -2.2, 1.6), fill: 'fxWhite', opacity: 0.35 },
  { d: face, stroke: 'eye', width: 1.3 },
  { d: circle(-3, 1.2, 1) + circle(3, 1.2, 1), fill: 'fxPink', opacity: 0.7 },
  { d: 'M3 -4.4L-0.8 -6.6L-0.6 -2.4ZM3 -4.4L6.8 -6.6L6.6 -2.4Z', fill: 'fxPink', stroke: 'outline', width: 0.6 },
  { d: circle(3, -4.4, 1.1), fill: 'fxRed', stroke: 'outline', width: 0.5 },
  { d: 'M-5 8.2Q-3 7 -1 8.2T3 8.2', stroke: 'outline', width: 0.6, opacity: 0.6 },
  { d: 'M5.6 7.4Q4.4 6.2 5.2 5.8Q5.6 5.6 5.8 6.2Q6 5.6 6.4 5.8Q7.2 6.2 5.6 7.4Z', fill: 'fxRed' },
  { d: 'M-7 -9L-1 -9L-7 -3Z', fill: 'fxWhite', opacity: 0.35 },
];
const EYES_OPEN = 'M-1.8 -2.2V-0.4M1.8 -2.2V-0.4';
const EYES_SHUT = 'M-2.8 -1.2Q-1.8 -2.4 -0.8 -1.2M0.8 -1.2Q1.8 -2.4 2.8 -1.2';
const SPECS =
  'M-18.4 -9.6H-2.6Q-1.6 -9.6 -1.6 -8.4V2.4Q-1.6 3.6 -2.6 3.6H-18.4Q-19.4 3.6 -19.4 2.4V-8.4Q-19.4 -9.6 -18.4 -9.6Z' +
  'M2.6 -9.6H18.4Q19.4 -9.6 19.4 -8.4V2.4Q19.4 3.6 18.4 3.6H2.6Q1.6 3.6 1.6 2.4V-8.4Q1.6 -9.6 2.6 -9.6Z';
/** Stubble along the jaw, just above the collar (whose top edge is y = 16 − 5(x/24.4)²), clear of the mouth. */
const STUBBLE = [7, 9.5, 12, 14.5, -7, -9.5, -12, -14.5]
  .map((x) => {
    const top = 16 - 5 * (x / 24.4) ** 2;
    return circle(x, top - 1.6, 0.75) + circle(x + (x > 0 ? 1.2 : -1.2), top - 3.4, 0.7);
  })
  .join('');
/** The rotary dial's finger holes: a ring of nine round a centre, with a gap at the finger stop. */
const DIAL_HOLES = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  .map((i) => {
    const a = ((-60 - i * 30) * Math.PI) / 180;
    return circle(2.8 * Math.cos(a), -5.4 + 2.8 * Math.sin(a), 0.75);
  })
  .join('');
const COLLAR = 'M-24.4 11Q0 21 24.4 11Q25.6 15 24.6 18Q20 25.4 0 26.6Q-20 25.4 -24.6 18Q-25.6 15 -24.4 11Z';

/** A curly telephone cord, 50 long along +x: stretch it between the handset and the base. */
let CORD = 'M0 0';
for (let i = 1; i <= 90; i++) {
  const t = i / 90;
  const th = t * Math.PI * 2 * 11;
  CORD += `L${r2(t * 50 + 1.6 * Math.cos(th))} ${r2(2.2 * Math.sin(th))}`;
}

// ── the marked arm ──────────────────────────────────────────────────────────
// The marked arm, drawn from its shoulder (the origin) out along +x: a dark
// forearm and an open hand at the end, fingers up, palm facing +x's far end.
const MARK_FORE = 'M12 -6Q22 -7 30 -5.6L30.6 5.6Q22 7 12 6.4Z';
const MARK_HAND = 'M29 7.6L28.6 -3.4Q28.4 -17.4 31.8 -18.2Q33.6 -18.4 34.2 -16Q35.6 -18.6 37.2 -17Q38.6 -15.4 38.4 -8L39 7.6Q34 10 29 7.6Z';
const MARK_THUMB = 'M30 -1Q25.4 -6.6 26.6 -9.4Q28.6 -10 30.6 -5.4Z';
/** The array on the arm: our own pattern of rings and lines, from the forearm to the back of the hand. */
const MARK_LINES =
  'M13 0H27.6M15 -3.6L18.6 0L15 3.6M20.6 -3.6L24.2 0L20.6 3.6' +
  circle(33.6, -0.6, 3.6) + 'M33.6 -4.2L30.6 1.4H36.6Z' + 'M33.6 -4.2V-13M31.6 -8H35.6';
const MARK_DOTS = circle(13, 0, 0.9) + circle(27.6, 0, 0.9) + circle(33.6, -13.4, 0.9) + circle(33.6, -0.6, 0.8);
/** Glowing lines in three layers: a red haze, the red, a white-hot core. */
const glowLines = (d: string, w = 1): Shape[] => [
  { d, stroke: 'fxRed', width: 4.2 * w, opacity: 0.45 },
  { d, stroke: 'fxRed', width: 1.9 * w },
  { d, stroke: 'fxWhite', width: 0.7 * w, opacity: 0.9 },
];
/** Cracks spreading over the boulder from where the palm lies, on its right side, a little above the middle. */
const CRACKS_A = zigzag(20, -24, -2, -30, 4, 2.4, 41) + zigzag(20, -24, 4, -12, 4, 2.4, 43) + zigzag(20, -24, 8, -40, 3, 2, 47);
const CRACKS_B =
  CRACKS_A +
  zigzag(-2, -30, -19, -24, 4, 2.6, 51, 1) +
  zigzag(4, -12, -12, -4, 4, 2.6, 53, 1) +
  zigzag(8, -40, -6, -43, 3, 2, 57) +
  zigzag(-2, -30, -8, -42, 3, 2, 59) +
  zigzag(4, -12, 14, -2, 3, 2, 61);
const FISSURE = zigzag(0, 0, 50, 0, 10, 1.6, 71, 4);

// ── the fingers that become blades ──────────────────────────────────────────
/** The gloved hand's fingertips, from the middle of its palm, fingers spread out along +x. */
export const P33_TIPS: readonly { x: number; y: number }[] = [-44, -22, 0, 22, 44].map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  const len = i === 0 || i === 4 ? 8.6 : 10.4;
  return { x: r2(Math.cos(a) * (4 + len)), y: r2(Math.sin(a) * (4 + len)) };
});
const GLOVE_FINGERS = [-44, -22, 0, 22, 44]
  .map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const len = i === 0 || i === 4 ? 8.6 : 10.4;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const w = 1.9;
    const x0 = c * 3;
    const y0 = sn * 3;
    const x1 = c * (4 + len);
    const y1 = sn * (4 + len);
    return `M${r2(x0 - sn * w)} ${r2(y0 + c * w)}L${r2(x1 - sn * w)} ${r2(y1 + c * w)}Q${r2(x1 + c * 2.4)} ${r2(y1 + sn * 2.4)} ${r2(x1 + sn * w)} ${r2(y1 - c * w)}L${r2(x0 + sn * w)} ${r2(y0 - c * w)}Z`;
  })
  .join('');

/** The stone pillar: its foot at the origin, 22 wide, 74 tall, with a cap and a base. */
const PILLAR: Pt[] = [
  { x: -12, y: 0 }, { x: 12, y: 0 }, { x: 12, y: -5 }, { x: 9.6, y: -7 }, { x: 9.6, y: -66 }, { x: 12.4, y: -68.4 },
  { x: 12.4, y: -74 }, { x: -12.4, y: -74 }, { x: -12.4, y: -68.4 }, { x: -9.6, y: -66 }, { x: -9.6, y: -7 }, { x: -12, y: -5 },
];
/** Where the hand is, in the pillar's own drawing, when the blades go through it (to its right, at about its middle). */
export const P33_PILLAR_HAND = { x: 40, y: -38 };
/** The heights on the pillar's middle line that the five blades pass through, top to bottom. */
export const P33_PILLAR_CUTS = [-62, -50, -38, -26, -14];
const cutLine = (y: number): { nx: number; ny: number; c: number } => {
  const dx = 0 - P33_PILLAR_HAND.x;
  const dy = y - P33_PILLAR_HAND.y;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  // Pointing so that "at least c" is the side below the line.
  const flip = ny < 0 ? -1 : 1;
  return { nx: nx * flip, ny: ny * flip, c: (nx * 0 + ny * y) * flip };
};
/** The six pieces of the cut pillar, top first, each centred on itself so it can slide and tumble. */
const PILLAR_PIECES: Pt[][] = [];
export const P33_PIECE_C: { x: number; y: number }[] = [];
for (let i = 0; i <= P33_PILLAR_CUTS.length; i++) {
  let pts = PILLAR.map((p) => ({ x: p.x, y: p.y }) as Pt);
  if (i > 0) {
    const l = cutLine(P33_PILLAR_CUTS[i - 1] as number);
    pts = clip(pts, l.nx, l.ny, l.c, 1);
  }
  if (i < P33_PILLAR_CUTS.length) {
    const l = cutLine(P33_PILLAR_CUTS[i] as number);
    pts = clip(pts, l.nx, l.ny, l.c, -1);
  }
  const c = centre(pts);
  P33_PIECE_C.push({ x: r2(c.x), y: r2(c.y) });
  PILLAR_PIECES.push(shift(pts, -c.x, -c.y));
}
const pillarPiece = (pts: readonly Pt[]): Shape[] => [
  { d: path(pts), fill: 'fxGrey', stroke: 'outline', width: 1.4 },
  { d: path(clip(pts, 1, 0, 3.4, 1)), fill: 'outline', opacity: 0.22 },
  { d: path(clip(pts, -1, 0, 5.6, 1)), fill: 'fxWhite', opacity: 0.22 },
  { d: cutEdges(pts) || 'M0 0', stroke: 'fxWhite', width: 1.8, opacity: 0.9 },
  { d: cutEdges(pts) || 'M0 0', stroke: 'fxPurple', width: 0.6, opacity: 0.6 },
];
const PILLAR_WHOLE_LINES = 'M-9.6 -7H9.6M-9.6 -66H9.6M-4 -20L-2 -28M3 -44L4 -52M-5 -56L-3 -60';

// ── the housewife and the bear ──────────────────────────────────────────────
/** A huge bear on its hind legs, arms up, facing left (-x), centred on its middle: about 100 tall. */
const bear = (eyes: string, eyeWidth: number, brows: string): Shape[] => [
  { d: 'M-18 30Q-21 50 -8 50Q0 50 -2 32ZM18 30Q21 50 8 50Q0 50 2 32Z', fill: 'fxBrown', stroke: 'outline', width: O },
  { d: 'M-24 -6Q-42 -20 -40 -37Q-31 -42 -27 -33Q-25 -21 -14 -11ZM22 -8Q38 -24 32 -41Q23 -43 21 -35Q21 -21 12 -13Z', fill: 'fxBrown', stroke: 'outline', width: O },
  { d: ellipse(0, 10, 30, 32), fill: 'fxBrown', stroke: 'outline', width: O },
  { d: ellipse(-3, 16, 17, 20), fill: 'fxGold', opacity: 0.4 },
  { d: 'M14 -18Q32 0 26 30Q18 40 8 41Q24 20 14 -18Z', fill: 'fxBlack', opacity: 0.25 },
  { d: 'M-41 -37L-44 -41L-39.6 -39.6ZM-37.4 -39.6L-38 -44L-34.6 -40.4ZM31 -41L30 -46L34 -42ZM34 -40L37 -44L36 -39Z', fill: 'fxWhite', stroke: 'outline', width: 0.6 },
  { d: circle(-16, -44, 6.4) + circle(8, -46, 6.4), fill: 'fxBrown', stroke: 'outline', width: O },
  { d: circle(-16, -44, 3.2) + circle(8, -46, 3.2), fill: 'fxPink', opacity: 0.6 },
  { d: circle(-4, -30, 18), fill: 'fxBrown', stroke: 'outline', width: O },
  { d: ellipse(-15, -24, 9.4, 7.4), fill: 'fxGold', opacity: 0.55 },
  { d: ellipse(-15, -24, 9.4, 7.4), stroke: 'outline', width: 0.9, opacity: 0.6 },
  { d: ellipse(-21, -27.4, 3.4, 2.4) + 'M-17 -19.6Q-14 -17.4 -10.6 -19.6', fill: 'fxBlack', stroke: 'outline', width: 1 },
  { d: eyes, stroke: 'fxBlack', width: eyeWidth },
  { d: brows, stroke: 'outline', width: 1.8 },
  { d: 'M-27 -12Q-31 6 -27 26M-20 -40Q-14 -47 -6 -47', stroke: 'fxWhite', width: 1.4, opacity: 0.3 },
];
const CAP = 'M-25 -6Q-28 -27 -8 -29.4Q8 -31 22 -24Q28 -16 25 -4Q21 -16 12 -19Q2 -22 -8 -20Q-18 -17 -25 -6Z';
const DREADS =
  'M12 -26Q30 -34 38 -18Q42 -6 38 12Q37 18 34 16Q35 4 32 -4Q34 10 31 20Q28 22 27 18Q28 6 25 -2Q26 12 22 22Q19 23 19 19Q21 6 18 -8Q4 -18 -14 -16Q-24 -12 -27 0Q-29 10 -26 16Q-29 17 -31 13Q-33 -6 -22 -18Q-6 -28 12 -26Z';

// ── the rooftop marksman ────────────────────────────────────────────────────
// The rifle, from the butt of its stock (the origin) out along +x to the muzzle.
export const P33_MUZZLE = { x: 92, y: -1.6 };
export const P33_BOLT = { x: 34, y: -3 };
const STOCK = 'M0 -3.6Q2 -6.6 8 -5.6L30 -3.6L56 -3.4L58 1.8L32 2.4Q20 3 14 7.6Q8 10 2 8.4Q-1 6 0 -3.6Z';
const BARREL = 'M30 -4.4H92V-0.4H58L56 1.4L30 1.2Z';
const SCOPE = 'M22 -12.6H26L28 -11H46L48 -12.6H52V-7.4H48L46 -9H28L26 -7.4H22Z';
const PUP_BODY = 'M-11 2Q-12 -6 -4 -7Q4 -8 9 -5Q12 -3 11 3Q10 7 4 7H-6Q-11 7 -11 2Z';
const PUP_HEAD = 'M8 -8Q8 -15 14 -15.6Q20 -16 21.6 -10Q22.6 -6 18 -4.4Q12 -3 9.4 -4.6Q8 -6 8 -8Z';

const sprites = {
  // ── the steel arm ──────────────────────────────────────────────────────────
  /** The steel arm from its shoulder (the origin) along +x: plated forearm, rivets and seams, a clenched steel fist. */
  p33SteelArm: [
    { d: ARM_UPPER, fill: 'metalShade', stroke: 'outline', width: O },
    { d: circle(13.4, 0, 5.4), fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_FORE, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_FORE_SHADE, fill: 'metalShade', opacity: 0.85 },
    { d: ARM_LINES, stroke: 'outline', width: 1, opacity: 0.55 },
    { d: ARM_RIVETS, fill: 'metalShade', stroke: 'outline', width: 0.7 },
    { d: ARM_WRIST, fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: ARM_FIST, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_FIST_SHADE, fill: 'metalShade', opacity: 0.85 },
    { d: ARM_KNUCKLES, stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: ARM_THUMB, stroke: 'outline', width: 3.2 },
    { d: ARM_THUMB, stroke: 'metal', width: 1.6 },
    { d: 'M17 -5.2Q26 -6.4 34 -5.2M40 -5.2Q44 -6.2 46.6 -4.4', stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
  ],
  /** The steel hand held flat, fingers up, palm sideways: for the clap. */
  p33SteelPalm: [
    { d: 'M-5.6 -6Q-5 -10.6 0 -10.8Q5 -10.6 5.6 -6L6.2 5.6Q0 8.8 -6.2 5.6Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-6 1.6Q0 4 6 1.6L6.2 5.6Q0 8.8 -6.2 5.6Z', fill: 'metalShade', opacity: 0.85 },
    { d: 'M-2 -10.2V-3M1.4 -10.4V-3M4.4 -8.8V-3M-5.4 -2.6H5.6', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: circle(-3.4, 3.4, 0.8) + circle(3.4, 3.4, 0.8), fill: 'metalShade', stroke: 'outline', width: 0.6 },
    { d: 'M-4 -6Q-3.6 -9 -1.4 -9.6', stroke: 'fxWhite', width: 1.1, opacity: 0.8 },
  ],
  /** The blade, from where it grows out of the forearm (the origin) out along +x: flat, single-edged, a gleaming edge. */
  p33Blade: [
    { d: BLADE, fill: 'metal', stroke: 'outline', width: 1.8 },
    { d: BLADE_BEVEL, fill: 'fxWhite', opacity: 0.5 },
    { d: `M-2 -0.6H${P33_BLADE_LEN - 12}`, stroke: 'metalShade', width: 2, opacity: 1 },
    { d: `M-4 -2.4H${P33_BLADE_LEN - 9}`, stroke: 'fxWhite', width: 0.7, opacity: 0.55 },
    { d: `M-4 4.3L${P33_BLADE_LEN - 2} 2.6`, stroke: 'fxWhite', width: 1.1 },
    { d: 'M-8 -5.6Q-4 -7 -1 -5.6L-1 6.2Q-4 7.6 -8 6.2Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: circle(-4.4, -2.6, 0.8) + circle(-4.4, 3.2, 0.8), fill: 'metalShade', stroke: 'outline', width: 0.5 },
  ],
  /** Light running along the blade's edge: soft cyan round a white streak. Lay it on the blade. */
  p33BladeGleam: [
    { d: ellipse(P33_BLADE_LEN / 2, 1, P33_BLADE_LEN / 2 + 6, 7), fill: 'softCyan', opacity: 0.55 },
    { d: `M-2 4.8L${P33_BLADE_LEN} 2.2L${P33_BLADE_LEN - 2} 3.6L-2 6Z`, fill: 'fxWhite', opacity: 0.9 },
    { d: star(4, 7, 1.2, -90, P33_BLADE_LEN - 2, 2), fill: 'fxWhite' },
  ],
  /** The steel arm reformed in the worst possible taste: spikes, a bat wing, a horned skull for a fist, red jewel eyes. */
  p33Gaudy: [
    { d: 'M16 -6L19 -14.6L22.6 -6.4ZM24 -6.8L27.6 -17L31 -6.6ZM32 -6.4L35 -13.6L36.6 -6Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M17 6.4L20 13.6L23 6.6ZM26 6.8L29 14.6L32 6.4Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M14 -5Q8 -16 -1 -24Q7 -23 10 -20Q9 -27 13.6 -32Q16 -24 19 -21Q21 -27 27 -28.6Q22 -19 21 -7Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M13 -9Q11 -18 7 -22M17 -10Q16 -20 14 -27M19.6 -9Q22 -18 25 -25', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: ARM_UPPER, fill: 'metalShade', stroke: 'outline', width: O },
    { d: ARM_FORE, fill: 'metal', stroke: 'outline', width: O },
    { d: ARM_FORE_SHADE, fill: 'metalShade', opacity: 0.85 },
    { d: 'M17 0L20 -3L23 0L26 -3L29 0L32 -3L34 0', stroke: 'outline', width: 1, opacity: 0.7 },
    { d: 'M42 -11Q35 -17 37.6 -22.6Q40.6 -22 40.6 -18Q43 -15 45 -12ZM52 -11Q59 -17 56.4 -22.6Q53.4 -22 53.4 -18Q51 -15 49 -12Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M37 -2Q37 -12.6 47 -12.6Q57 -12.6 57 -2Q57 4 53 5.6V10H41V5.6Q37 4 37 -2Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M37.6 1Q41 5 47 5Q53 5 56.4 1Q56 4.6 53 5.6V10H41V5.6Q38 4.6 37.6 1Z', fill: 'metalShade', opacity: 0.85 },
    { d: circle(42.8, -3.4, 2.8) + circle(51.2, -3.4, 2.8) + 'M47 0L45.6 3H48.4Z', fill: 'fxBlack' },
    { d: circle(42.8, -3.4, 1) + circle(51.2, -3.4, 1), fill: 'fxRed' },
    { d: 'M43 5.6V10M46 5.6V10M49 5.6V10M52 5.6V10', stroke: 'outline', width: 0.9 },
    { d: circle(18, -3, 1.1) + circle(18, 3.6, 1.1) + circle(33, 0, 1.1) + circle(47, -10.6, 1.2), fill: 'fxGold', stroke: 'outline', width: 0.5 },
    { d: 'M17 -5.2Q26 -6.4 34 -5.2M40 -9Q45 -11.4 50 -10.6', stroke: 'fxWhite', width: 1.1, opacity: 0.8 },
  ],
  /** A red coat behind the body, hanging: only its sides and its flared hem show past the body. */
  p33Coat: [
    { d: COAT, fill: 'fxBlack', opacity: 0.25 },
    { d: COAT, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-29 8L-37 22.6Q-38 26.6 -31 26.6L-25 26.4L-26 10Z', fill: 'fxWhite', opacity: 0.18 },
    { d: 'M29 8L37 22.6Q38 26.6 31 26.6L25 26.4L26 10Z', fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-31 26.6L-27 20.6L-22 26.2ZM22 26.2L27 20.6L31 26.6Z', fill: 'fxBlack', opacity: 0.55 },
    { d: 'M-31 13L-34 23M-27 12L-28.6 24M31 13L34 23M27 12L28.6 24', stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: 'M-36.4 23.6Q-33 25.6 -31 26M36.4 23.6Q33 25.6 31 26', stroke: 'fxWhite', width: 0.9, opacity: 0.35 },
  ],
  /** The red coat blown back to the right: a long tail streaming out, rippled, its dark lining showing. */
  p33CoatFlare: [
    { d: COAT_FLARE, fill: 'fxBlack', opacity: 0.25 },
    { d: COAT_FLARE, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M30 -3Q42 3 52 8Q46 11 40 11Q34 9 30 4Z', fill: 'fxBlack', opacity: 0.4 },
    { d: 'M-29 8L-35 22.6Q-36 26.6 -29 26.6L-24 26.4L-26 10Z', fill: 'fxWhite', opacity: 0.18 },
    { d: 'M34 16Q44 18 56 12M30 22Q44 22 58 15M36 8Q42 9 47 7', stroke: 'outline', width: 0.9, opacity: 0.45 },
  ],

  // ── blue light ─────────────────────────────────────────────────────────────
  /** Blue lightning bursting out of a clap, two drawings to flick between. */
  p33ArcA: bolts(ARC_A, 'fxBlue', 'fxCyan'),
  p33ArcB: bolts(ARC_B, 'fxBlue', 'fxCyan'),
  /** Blue lightning crawling along something, 50 long along +x. Flick with `p33CrawlB`. */
  p33CrawlA: bolts(CRAWL_A, 'fxBlue', 'fxCyan', 0.85),
  p33CrawlB: bolts(CRAWL_B, 'fxBlue', 'fxCyan', 0.85),
  /** The light caught between two clapped palms: a blue haze, a white-hot heart, a long four-point flare. */
  p33ClapLight: [
    { d: circle(0, 0, 30), fill: 'softCyan', opacity: 0.75 },
    { d: circle(0, 0, 13), fill: 'glowCyan' },
    { d: star(4, 26, 1.6, 0), fill: 'fxCyan', opacity: 0.8 },
    { d: star(4, 15, 1.1, 0), fill: 'fxWhite' },
    { d: star(4, 8, 1.2, 45), fill: 'fxWhite', opacity: 0.8 },
    { d: circle(0, 0, 3.6), fill: 'fxWhite' },
  ],
  /** A blue spark: a hard little four-point star with a white heart. */
  p33Zap: [
    { d: star(4, 4.4, 1, -90), fill: 'fxCyan', stroke: 'fxBlue', width: 0.5 },
    { d: circle(0, 0, 1.1), fill: 'fxWhite' },
  ],
  /** The slash: a long crescent of cut light lying flat, 120 wide, bowed upward. */
  p33Slash: [
    { d: 'M-62 6Q0 -26 62 6Q0 -10 -62 6Z', fill: 'softCyan', opacity: 0.8 },
    { d: 'M-58 4Q0 -20 58 4Q0 -11 -58 4Z', fill: 'fxCyan', opacity: 0.8 },
    { d: 'M-54 3Q0 -16.6 54 3Q0 -12 -54 3Z', fill: 'fxWhite' },
  ],
  /** Speed lines left behind by a dash, along x. */
  p33Speed: [
    { d: 'M0 -14H40M10 -4H60M4 6H44M16 14H50', stroke: 'fxWhite', width: 1.4, opacity: 0.75 },
    { d: 'M20 -9H36M28 10H40', stroke: 'fxCyan', width: 1, opacity: 0.6 },
  ],

  // ── the boulder ────────────────────────────────────────────────────────────
  /** A big boulder standing on its foot (the origin), lit from the upper left. */
  p33Rock: [{ d: ellipse(0, 0, 26, 3.4), fill: 'softBlack', opacity: 0.5 }, ...stone(ROCK_PTS, ROCK_CRACKS)],
  /** The cut through it, glowing, just before it parts: lay it on the boulder. */
  p33RockCut: [
    { d: CUT_LINE, stroke: 'fxCyan', width: 4, opacity: 0.45 },
    { d: CUT_LINE, stroke: 'fxWhite', width: 1.6 },
  ],
  /** The bottom of the cut boulder, still standing on its foot. */
  p33RockBase: [{ d: ellipse(0, 0, 26, 3.4), fill: 'softBlack', opacity: 0.5 }, ...stone(ROCK_BASE, 'M-16 -9L-11 -7M9 -13L13 -10L12 -6M-4 -12L-2 -9')],
  /** The top of the cut boulder, centred on itself so it can slide and tumble. */
  p33RockTop: stone(ROCK_TOP_C, ''),
  /** A chip of stone. */
  p33Chip: [
    { d: 'M-4 1.6L-2.4 -3.2L2.4 -3.8L4.6 0.4L1.4 3.8L-3 3.2Z', fill: 'fxGrey', stroke: 'outline', width: 1.1 },
    { d: 'M1.4 3.8L4.6 0.4L2.4 -1Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-2.4 -1.6L0.4 -2.6', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
  ],

  // ── the proud parent ───────────────────────────────────────────────────────
  /** Worn on the face, in body coordinates: narrow rectangular glasses with thin dark frames, light stubble round the chin. */
  p33ProudFace: [
    { d: SPECS, fill: 'fxWhite', opacity: 0.08 },
    { d: SPECS, stroke: 'outline', width: 1.6 },
    { d: 'M-1.6 -6.6Q0 -8.2 1.6 -6.6M-19.4 -7.4L-24.6 -9M19.4 -7.4L24.6 -9', stroke: 'outline', width: 1.5 },
    { d: 'M-16.6 -1L-11 -8M-13.6 1.4L-8.6 -5M4.4 -1L10 -8M7.4 1.4L12.4 -5', stroke: 'fxWhite', width: 1.1, opacity: 0.7 },
    { d: STUBBLE, fill: 'outline', opacity: 0.85 },
    { d: 'M-2.6 19.4Q0 21 2.6 19.4Q1.6 23.4 0 24Q-1.6 23.4 -2.6 19.4Z', fill: 'outline', opacity: 0.3 },
  ],
  /** A military jacket's stand collar round the bottom of the body: navy blue, gold pins and buttons. */
  p33Uniform: [
    { d: COLLAR, fill: 'fxBlue', stroke: 'outline', width: O },
    { d: COLLAR, fill: 'fxBlack', opacity: 0.35 },
    { d: 'M-24.4 11Q0 21 24.4 11L24.2 13.6Q0 23.6 -24.2 13.6Z', fill: 'fxWhite', opacity: 0.25 },
    { d: 'M-6 16.8L0 24L6 16.8M0 24V26.6', stroke: 'outline', width: 1.1 },
    { d: circle(-15, 17.6, 1.4) + circle(15, 17.6, 1.4) + circle(0, 25.4, 1), fill: 'fxGold', stroke: 'outline', width: 0.6 },
  ],
  /** Photographs of the little one: a ribbon in its hair, smiling; laughing with a balloon; asleep. */
  p33Photo: photo('fxPink', 'fxGreen', EYES_OPEN, { d: star(5, 2, 0.9, -90, 4.6, -6.4), fill: 'fxGold', opacity: 0.9 }),
  p33PhotoB: photo('fxCyan', 'fxGreen', EYES_SHUT, { d: circle(5, -6, 1.6) + 'M5 -4.4Q4 -1 5.4 2', fill: 'fxRed', stroke: 'outline', width: 0.5 }),
  p33PhotoC: photo('fxGold', 'fxPink', EYES_SHUT, { d: 'M-5.6 -7.4Q-3 -8 -3.8 -5.4Q-5.4 -3.6 -6.4 -5.6Z', fill: 'fxWhite', opacity: 0.9 }),
  /** A big pink heart with a white shine, for the gushing. */
  p33Heart: [
    { d: 'M0 7.4C-9 1 -10.4 -4 -7.4 -6.6C-4.6 -8.8 -1.4 -7 0 -4.4C1.4 -7 4.6 -8.8 7.4 -6.6C10.4 -4 9 1 0 7.4Z', fill: 'fxPink', stroke: 'fxRed', width: 1.1 },
    { d: 'M0 7.4C9 1 10.4 -4 7.4 -6.6C8 -2 5 2 0 7.4Z', fill: 'fxRed', opacity: 0.2 },
    { d: 'M-6 -3.8Q-5.6 -6 -3.6 -6.2', stroke: 'fxWhite', width: 1.2 },
  ],
  /** An old desk telephone's handset, along x: earpiece at -x, mouthpiece at +x. */
  p33Receiver: [
    { d: 'M-10 -2.4Q0 -6.6 10 -2.4L9.4 0.4Q0 -3.4 -9.4 0.4Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: 'M-13 -1Q-12.6 -4 -9 -3.6L-7 2.6Q-11 4.6 -13 -1ZM13 -1Q12.6 -4 9 -3.6L7 2.6Q11 4.6 13 -1Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: 'M-6 -3.6Q0 -5.4 6 -3.6', stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
  ],
  /** The curly cord, 50 long along +x. */
  p33Cord: [
    { d: CORD, stroke: 'fxBlack', width: 1.2 },
    { d: CORD, stroke: 'fxGrey', width: 0.4, opacity: 0.8 },
  ],
  /** The desk telephone itself, on its foot (the origin): a rotary dial, an empty cradle. */
  p33DeskPhone: [
    { d: ellipse(0, 0, 13, 2.2), fill: 'softBlack', opacity: 0.5 },
    { d: 'M-11 0L-8 -10Q0 -12 8 -10L11 0Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
    { d: 'M-9 -11L-12 -14H-7ZM9 -11L12 -14H7Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: circle(0, -5.4, 4.2), fill: 'metal', stroke: 'fxWhite', width: 0.9 },
    { d: DIAL_HOLES, fill: 'fxBlack', stroke: 'fxWhite', width: 0.4 },
    { d: circle(0, -5.4, 1.4), fill: 'fxWhite', stroke: 'fxBlack', width: 0.5 },
    { d: 'M3.4 -2.4L5.2 -1', stroke: 'fxWhite', width: 0.8 },
    { d: 'M-7.4 -9.4Q0 -11 7.4 -9.4', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
  ],

  // ── the marked arm ─────────────────────────────────────────────────────────
  /** A dark arm from its shoulder (the origin) along +x, the open hand at the end, fingers up; its array unlit. */
  p33MarkArm: [
    { d: 'M0 -5.6H13V5.6H0Z', fill: 'fxBrown', stroke: 'outline', width: O },
    { d: MARK_FORE, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: MARK_FORE, fill: 'fxBlack', opacity: 0.35 },
    { d: MARK_THUMB, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: MARK_HAND, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: MARK_HAND, fill: 'fxBlack', opacity: 0.3 },
    { d: 'M32.2 -16.4V-5M35.6 -16.2V-5', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: MARK_LINES, stroke: 'fxRed', width: 1, opacity: 0.55 },
    { d: 'M14 -4.8Q22 -5.8 29 -4.6M30 -15Q30.4 -17 31.6 -17.2', stroke: 'fxWhite', width: 1, opacity: 0.35 },
  ],
  /** The array on the marked arm lit up: lay it on `p33MarkArm`, at the same place and turn. */
  p33MarkGlow: [{ d: circle(33.6, -2, 11), fill: 'softRed', opacity: 0.45 }, ...glowLines(MARK_LINES), { d: MARK_DOTS, fill: 'fxWhite' }],
  /** Two small hands pressed together for the prayer, fingertips up: the dark marked one on the left, its own on the right. */
  p33PrayHands: [
    { d: 'M0 -5.6Q-1 -7.4 -3.6 -7Q-7.2 -6 -7 0Q-6.8 5.6 -3.4 6.4Q-0.8 6.8 0 5.2Z', fill: 'fxBrown', stroke: 'outline', width: 1.6 },
    { d: 'M0 -5.6Q-1 -7.4 -3.6 -7Q-7.2 -6 -7 0Q-6.8 5.6 -3.4 6.4Q-0.8 6.8 0 5.2Z', fill: 'fxBlack', opacity: 0.25 },
    { d: 'M0 -5.6Q1 -7.4 3.6 -7Q7.2 -6 7 0Q6.8 5.6 3.4 6.4Q0.8 6.8 0 5.2Z', fill: 'body', stroke: 'outline', width: 1.6 },
    { d: 'M0.6 4Q4 5.6 6.4 1.6Q6 5.6 3.4 6.4Q0.8 6.8 0.6 4Z', fill: 'shade', opacity: 0.6 },
    { d: 'M-5.4 -1.6Q-4.2 -4.6 -2 -5M5.4 -1.6Q4.2 -4.6 2 -5', stroke: 'fxWhite', width: 0.8, opacity: 0.55 },
    { d: circle(-3.6, 1.2, 1.5), stroke: 'fxRed', width: 0.7, opacity: 0.85 },
  ],
  /** Worn on the face, in body coordinates: an X-shaped scar across the brow and small round dark glasses. */
  p33BrowMark: [
    { d: 'M-7 -24L5 -13M5 -24L-7 -13', stroke: 'outline', width: 4 },
    { d: 'M-7 -24L5 -13M5 -24L-7 -13', stroke: 'fxPink', width: 2.2 },
    { d: 'M-6 -22.4L4 -13.6', stroke: 'fxWhite', width: 0.7, opacity: 0.5 },
    { d: circle(-10.4, -1.6, 7.6) + circle(10.4, -1.6, 7.6), fill: 'fxBlack', opacity: 0.5 },
    { d: circle(-10.4, -1.6, 7.6) + circle(10.4, -1.6, 7.6), stroke: 'outline', width: 1.5 },
    { d: 'M-2.8 -2.6Q0 -4.6 2.8 -2.6M-18 -3L-24.4 -5M18 -3L24.4 -5', stroke: 'outline', width: 1.4 },
    { d: 'M-14.4 -4.6Q-13 -7.4 -10 -7.8M6.4 -4.6Q7.8 -7.4 10.8 -7.8', stroke: 'fxWhite', width: 1.3, opacity: 0.75 },
  ],
  /** Red lightning crackling round the hand, two drawings to flick between. */
  p33RedArcA: bolts(ARC_A, 'fxRed', 'fxOrange', 0.85),
  p33RedArcB: bolts(ARC_B, 'fxRed', 'fxOrange', 0.85),
  /** Red-hot cracks spreading over the boulder (in the boulder's own drawing): first a few, then many. */
  p33RockCracksA: glowLines(CRACKS_A, 0.9),
  p33RockCracksB: [{ d: ellipse(2, -24, 24, 22), fill: 'softRed', opacity: 0.3 }, ...glowLines(CRACKS_B)],
  /** A crack running along the ground, glowing red inside, 50 long along +x: stretch it as it runs. */
  p33Fissure: [
    { d: FISSURE, stroke: 'fxRed', width: 5, opacity: 0.4 },
    { d: FISSURE, stroke: 'fxBlack', width: 2.4 },
    { d: FISSURE, stroke: 'fxRed', width: 1.2 },
    { d: FISSURE, stroke: 'fxOrange', width: 0.5 },
  ],
  /** A burst of red light where the ground erupts. */
  p33RedBurst: [
    { d: circle(0, 0, 16), fill: 'softRed' },
    { d: circle(0, 0, 8), fill: 'glowRed' },
    { d: star(6, 11, 3, -90), fill: 'fxOrange', opacity: 0.8 },
    { d: star(6, 6, 1.6, -60), fill: 'fxWhite' },
  ],
  /** A red spark: a hard little four-point star with a white heart. */
  p33Ember: [
    { d: star(4, 4.4, 1, -90), fill: 'fxOrange', stroke: 'fxRed', width: 0.6 },
    { d: circle(0, 0, 1.1), fill: 'fxWhite' },
  ],
  /** A big chunk of broken stone, shaded, with a red-hot broken face. */
  p33Chunk: [
    { d: 'M-7 3L-5 -5L2 -7L7.4 -2L5.6 5.4L-1 7Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M5.6 5.4L7.4 -2L3 0L-1 7Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-5 -5L2 -7L0.6 -3.4Z', fill: 'fxWhite', opacity: 0.35 },
    { d: 'M-7 3L-5 -5', stroke: 'fxRed', width: 1.1, opacity: 0.8 },
  ],

  // ── the fingers that become blades ─────────────────────────────────────────
  /** Long black hair falling behind the body to the ground in two wavy curtains, a violet sheen on it. */
  p33Hair: [
    { d: 'M-20 -20Q-31 -8 -31 6Q-31 18 -36 26Q-28 27 -22 25Q-18 27 -14 26L-12 8ZM20 -20Q31 -8 31 6Q31 18 36 26Q28 27 22 25Q18 27 14 26L12 8Z', fill: 'fxBlack', stroke: 'fxPurple', width: 1 },
    { d: 'M-22 -24Q-6 -32 0 -30Q6 -32 22 -24L24 -10L-24 -10Z', fill: 'fxBlack' },
    { d: 'M-27 -6Q-29 8 -32 22M-22 -12Q-25 4 -26 22M27 -6Q29 8 32 22M22 -12Q25 4 26 22', stroke: 'fxPurple', width: 0.9, opacity: 0.6 },
    { d: 'M-28.6 -2Q-29.6 6 -30.4 12M28.6 -2Q29.6 6 30.4 12', stroke: 'fxWhite', width: 1.2, opacity: 0.4 },
  ],
  /** Worn on the head, in body coordinates: a black fringe parted to one side, one long lock down the cheek. */
  p33SideFringe: [
    { d: 'M-24 -10Q-26 -24 -12 -27Q0 -29.6 12 -27Q24 -24 24.6 -8Q20 -16 14 -18Q16 -12 12 -10Q8 -18 -2 -20Q-12 -18 -18 -12Q-20 -4 -23 4Q-25.4 -2 -24 -10Z', fill: 'fxBlack', stroke: 'fxPurple', width: 1 },
    { d: 'M-12 -24Q0 -27 10 -24', stroke: 'fxPurple', width: 1.4, opacity: 0.7 },
    { d: 'M-8 -24.6Q-2 -26.4 4 -25.6', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** A black-gloved hand, palm towards us, fingers spread out along +x. */
  p33Glove: [
    { d: GLOVE_FINGERS, fill: 'fxBlack', stroke: 'fxPurple', width: 0.9 },
    { d: circle(0, 0, 6.2), fill: 'fxBlack', stroke: 'fxPurple', width: 1 },
    { d: 'M-6 -1H-11V3H-6Z', fill: 'fxBlack', stroke: 'fxPurple', width: 0.9 },
    { d: 'M-3.6 -3Q-1 -5 2 -4.4', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** One finger shot out as a blade: long, thin, glossy black, 100 along +x. Stretch it to reach. */
  p33Spear: [
    { d: 'M-1 -1.9L94 -0.5L100 0L94 0.6L-1 1.9Z', fill: 'fxBlack', stroke: 'fxPurple', width: 0.6 },
    { d: 'M1 -0.9L93 -0.24', stroke: 'fxWhite', width: 0.7, opacity: 0.85 },
  ],
  /** A blade sweeping: the streak of air it leaves, faint violet, 100 along +x. */
  p33SpearSmear: [{ d: 'M0 -4L100 -1L100 1L0 4Z', fill: 'softPurple', opacity: 0.7 }],
  /** A hole punched clean through something: dark, with a cracked rim. */
  p33Hole: [
    { d: circle(0, 0, 2.6), fill: 'fxBlack', stroke: 'fxWhite', width: 0.6 },
    { d: 'M2.4 -1L5 -2.6M-2 2L-4.6 3.6M0.6 2.6L1.6 5', stroke: 'outline', width: 0.9 },
  ],
  /** The stone pillar, whole, standing on its foot (the origin). */
  p33Pillar: [{ d: ellipse(0, 0, 16, 2.6), fill: 'softBlack', opacity: 0.5 }, ...pillarPiece(PILLAR).slice(0, 3), { d: PILLAR_WHOLE_LINES, stroke: 'outline', width: 1, opacity: 0.55 }],
  /** The pieces of the sliced pillar, top first, each centred on itself. */
  p33Piece0: pillarPiece(PILLAR_PIECES[0] ?? []),
  p33Piece1: pillarPiece(PILLAR_PIECES[1] ?? []),
  p33Piece2: pillarPiece(PILLAR_PIECES[2] ?? []),
  p33Piece3: pillarPiece(PILLAR_PIECES[3] ?? []),
  p33Piece4: pillarPiece(PILLAR_PIECES[4] ?? []),
  p33Piece5: pillarPiece(PILLAR_PIECES[5] ?? []),

  // ── the housewife and the bear ─────────────────────────────────────────────
  /** A huge bear, angry, charging on its hind legs; the same, seeing stars. */
  p33Bear: bear('M-15.6 -36.6V-33.4M-3 -37.4V-34.2', 3, 'M-19 -41.6L-12 -38.4M-7 -39L0 -42.2'),
  p33BearDizzy: bear('M-17.4 -37L-13.8 -33.4M-13.8 -37L-17.4 -33.4M-4.8 -37.8L-1.2 -34.2M-1.2 -37.8L-4.8 -34.2', 1.4, 'M-19 -40.4Q-15 -42.6 -11 -40.6M-7 -41Q-3 -43 1 -41'),
  /** Worn on the head, in body coordinates: dark dreadlocks pulled back off the face, two loose strands at the temples. */
  p33TeacherHair: [
    { d: CAP, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: CAP, fill: 'fxBlack', opacity: 0.45 },
    { d: 'M-18 -22Q-14 -15 -10 -21M-9 -25Q-5 -17 -1 -23M1 -26Q5 -18 9 -24M10 -24Q15 -17 18 -21', stroke: 'outline', width: 1, opacity: 0.7 },
    { d: 'M-14 -25.6L-12.4 -23M-4 -27.4L-3 -24.6M6 -27.4L5.6 -24.6M15 -24.6L13.6 -22', stroke: 'fxGold', width: 0.9, opacity: 0.55 },
    { d: 'M-21.4 -12Q-25 -2 -22 8Q-20.6 9 -20 7.6Q-22.6 -2 -19 -11ZM21 -12Q23.6 -4 22 2Q20.8 3 20.2 1.8Q21.4 -4 18.6 -11Z', fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: 'M-10 -26Q-2 -28.6 6 -27.6', stroke: 'fxWhite', width: 1, opacity: 0.4 },
  ],
  /** Dreadlocks gathered high at the back and tied: a thick fall of locks behind the body to one side. */
  p33Dreads: [
    { d: DREADS, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: DREADS, fill: 'fxBlack', opacity: 0.45 },
    { d: 'M24 -18Q30 -2 30 16M20 -16Q24 0 22 18M28 -20Q36 -6 36 10M-22 -14Q-28 -2 -28 10', stroke: 'outline', width: 1, opacity: 0.6 },
    { d: 'M25 -12L23.4 -9M31 -6L29.6 -3M33 4L31.6 7M22 6L20.6 9M-25 -4L-23.4 -1', stroke: 'fxGold', width: 0.9, opacity: 0.55 },
    { d: 'M14 -27Q20 -30 24 -26L22 -21Q18 -24 13 -22Z', fill: 'fxRed', stroke: 'outline', width: 0.9 },
  ],
  /** A white waist apron tied round the bottom of the body, in body coordinates: a frilled hem, a pocket, the bow at the side. */
  p33Apron: [
    { d: 'M-18 14.6Q0 18 18 14.6L19.6 24.6Q0 28.4 -19.6 24.6Z', fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: 'M-19.6 24.6Q-17 27 -14.6 25.4Q-12 27.6 -9.4 26Q-7 28 -4.6 26.4Q-2 28.2 0 26.6Q2 28.2 4.6 26.4Q7 28 9.4 26Q12 27.6 14.6 25.4Q17 27 19.6 24.6', fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: 'M-18.6 13.6Q0 17 18.6 13.6L18.8 16.2Q0 19.6 -18.8 16.2Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: 'M-6 19.4H4V24H-6Z', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: 'M18.6 15L23.4 12.4L23.8 17.6ZM18.6 15L21.4 20.6L17.6 20.4Z', fill: 'fxWhite', stroke: 'outline', width: 0.9 },
    { d: 'M10 18Q14 20 16 24', stroke: 'fxGrey', width: 1, opacity: 0.6 },
  ],
  /** The crater a thrown bear leaves, on the ground line (the origin): a dent, cracks, a lip of broken earth either side. */
  p33Crater: [
    { d: ellipse(0, 0.6, 40, 5.4), fill: 'softBlack', opacity: 0.85 },
    { d: 'M-34 1L-22 -0.6L-12 1.4M-22 -0.6L-26 -3M12 1.4L24 -0.6L36 1.4M24 -0.6L28 -3', stroke: 'outline', width: 1.1, opacity: 0.7 },
    { d: 'M-40 1L-37 -6L-32 -8L-27 -3L-24 1ZM24 1L27 -4L33 -7L38 -4L41 1ZM-16 1L-14 -2.6L-10 -1.6L-9 1ZM9 1L11 -3L15 -2L16 1Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-37 -6L-32 -8L-30 -5ZM33 -7L38 -4L35 -3Z', fill: 'fxWhite', opacity: 0.35 },
  ],
  /** Worn by its huge husband, in his body coordinates: a thick dark beard and moustache, a short crop, worried brows. */
  p33Beard: [
    { d: 'M-24 -4Q-26 14 -14 22Q0 30 14 22Q26 14 24 -4Q20 6 12 8Q6 4 0 6Q-6 4 -12 8Q-20 6 -24 -4Z', fill: 'fxBrown', stroke: 'outline', width: 1.4 },
    { d: 'M-24 -4Q-26 14 -14 22Q0 30 14 22Q26 14 24 -4Q20 6 12 8Q6 4 0 6Q-6 4 -12 8Q-20 6 -24 -4Z', fill: 'fxBlack', opacity: 0.5 },
    { d: 'M-12 9Q-6 5 0 8Q6 5 12 9Q8 13 0 11Q-8 13 -12 9Z', fill: 'fxBlack', stroke: 'outline', width: 0.9 },
    { d: 'M-14 16L-12 20M-6 19L-5 23M2 20L2 24M9 18L10 22M16 13L17 17', stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
    { d: 'M-16 -24Q0 -31 16 -24Q10 -27 0 -27.4Q-10 -27 -16 -24Z', fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: 'M-18 -13L-6 -17.6M6 -17.6L18 -13', stroke: 'outline', width: 2 },
  ],

  // ── the rooftop marksman ───────────────────────────────────────────────────
  /** Worn on the head, in body coordinates: short fair hair swept back, a dark clip holding it up at the back. */
  p33SniperHair: [
    { d: 'M-25 -4Q-28 -26 -6 -29Q12 -31 23 -22Q28 -14 25.4 -2Q22 -14 14 -18Q16 -12 12 -9Q8 -17 0 -19Q-6 -13 -13 -12Q-9 -17 -12 -19Q-20 -15 -25 -4Z', fill: 'fxGold', stroke: 'outline', width: 1.3 },
    { d: 'M23 -22Q28 -14 25.4 -2Q22 -14 14 -18Q18 -22 23 -22Z', fill: 'fxBrown', opacity: 0.35 },
    { d: 'M-16 -22Q-8 -26 0 -26M4 -26Q12 -26 18 -21M-21 -12Q-20 -18 -15 -21', stroke: 'fxBrown', width: 0.9, opacity: 0.6 },
    { d: 'M-8 -26.6Q0 -28.4 8 -27', stroke: 'fxWhite', width: 1.2, opacity: 0.55 },
  ],
  /** The hair twisted up at the back of the head and held with a dark clip, peeking over its shoulder. */
  p33HairClip: [
    { d: 'M14 -26Q26 -32 30 -22Q32 -14 26 -12Q22 -18 14 -20Z', fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: 'M18 -26.6L28 -19.4L26.6 -17.4L16.6 -24.6Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.7 },
    { d: 'M24 -27Q28 -24 28.6 -20', stroke: 'fxWhite', width: 0.9, opacity: 0.5 },
  ],
  /** A long bolt-action rifle with a telescopic sight, from the butt (the origin) to the muzzle along +x. */
  p33Rifle: [
    { d: BARREL, fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: 'M30 -4.4H92V-3H30Z', fill: 'fxWhite', opacity: 0.4 },
    { d: STOCK, fill: 'wood', stroke: 'outline', width: 1.3 },
    { d: 'M4 4Q10 2 16 5Q10 9 4 7Z', fill: 'woodLight', opacity: 0.6 },
    { d: 'M8 -4.8L54 -3.2', stroke: 'woodLight', width: 1, opacity: 0.7 },
    { d: 'M26 -7.4V-3.8M48 -7.4V-3.8', stroke: 'outline', width: 1.4 },
    { d: SCOPE, fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: 'M23 -11.6H25M49 -11.6H51', stroke: 'fxCyan', width: 1.2 },
    { d: 'M28 -10.6H46', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
    { d: 'M36 2.4Q37 6 40 5.6Q41 4 39.6 2.4Z', stroke: 'outline', width: 1, fill: 'metalShade' },
    { d: 'M89 -5.6H92V-4.4H89Z', fill: 'metalShade', stroke: 'outline', width: 0.6 },
  ],
  /** The bolt handle, standing out of the receiver: slide it back and forth to work the action. */
  p33Bolt: [
    { d: 'M-4 -1H4V1H-4Z', fill: 'metal', stroke: 'outline', width: 0.7 },
    { d: 'M2 0L4.6 5.4', stroke: 'outline', width: 2.4 },
    { d: 'M2 0L4.6 5.4', stroke: 'metal', width: 1.2 },
    { d: circle(4.8, 5.8, 1.5), fill: 'metal', stroke: 'outline', width: 0.7 },
  ],
  /** The muzzle flash: a white-hot core, an orange glow, a spray of spikes forward. */
  p33Muzzle: [
    { d: circle(4, 0, 11), fill: 'softOrange' },
    { d: 'M0 -3L22 -1L28 0L22 1L0 3ZM2 -2L14 -9L10 -1ZM2 2L14 9L10 1Z', fill: 'fxOrange' },
    { d: circle(3, 0, 5.4), fill: 'glowGold' },
    { d: 'M0 -1.4L16 -0.4L18 0L16 0.4L0 1.4Z', fill: 'fxWhite' },
  ],
  /** A spent brass case. */
  p33Shell: [
    { d: 'M-3 -1.1H2L3 -0.7V0.7L2 1.1H-3Z', fill: 'fxGold', stroke: 'outline', width: 0.6 },
    { d: 'M-2.6 -0.5H2', stroke: 'fxWhite', width: 0.5, opacity: 0.7 },
  ],
  /** The view through the sight, centred: a lit round field, fine crosshairs with marks, a heavy black rim. */
  p33Scope: [
    { d: circle(0, 0, 58), fill: 'softCyan', opacity: 0.55 },
    { d: circle(0, 0, 58), fill: 'glowWhite', opacity: 0.35 },
    { d: 'M-58 0H-6M6 0H58M0 -58V-6M0 6V58', stroke: 'fxBlack', width: 1.1 },
    { d: 'M-58 0H-30M30 0H58M0 -58V-30M0 30V58', stroke: 'fxBlack', width: 3.2 },
    { d: 'M-20 -1.6V1.6M-12 -1.6V1.6M12 -1.6V1.6M20 -1.6V1.6M-1.6 12H1.6M-1.6 20H1.6M-1.6 -12H1.6M-1.6 -20H1.6', stroke: 'fxBlack', width: 1 },
    { d: circle(0, 0, 62), stroke: 'fxBlack', width: 9 },
    { d: circle(0, 0, 67), stroke: 'fxGrey', width: 1.4, opacity: 0.7 },
    { d: 'M-42 -36Q-30 -48 -12 -52', stroke: 'fxWhite', width: 2, opacity: 0.35 },
  ],
  /** A tin can, standing on its base (the origin): a red label, a white stripe, a shine. */
  p33Can: [
    { d: 'M-4 0V-11Q-4 -12 0 -12Q4 -12 4 -11V0Q4 1 0 1Q-4 1 -4 0Z', fill: 'fxGrey', stroke: 'outline', width: 0.9 },
    { d: 'M-4 -9H4V-2H-4Z', fill: 'fxRed' },
    { d: 'M-4 -6H4', stroke: 'fxWhite', width: 1.2 },
    { d: ellipse(0, -11.6, 4, 1), fill: 'fxWhite', stroke: 'outline', width: 0.6 },
    { d: 'M-2.6 -10.6V-0.6', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
  ],
  /** A coin standing on its edge, catching the light. */
  p33Coin: [
    { d: ellipse(0, -4, 3, 4), fill: 'fxGold', stroke: 'outline', width: 0.8 },
    { d: ellipse(0, -4, 1.8, 2.6), stroke: 'fxOrange', width: 0.6 },
    { d: 'M-1.4 -6.4Q-0.4 -7.4 0.8 -7', stroke: 'fxWhite', width: 0.7 },
  ],
  /** A low brick wall far off, standing on the origin: its top is where the targets stand. 60 wide, 12 tall. */
  p33FarWall: [
    { d: 'M-30 0V-12H30V0Z', fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: 'M-30 -12H30V-10H-30Z', fill: 'fxGrey', stroke: 'outline', width: 0.8 },
    { d: 'M-30 -6H30M-24 -10V-6M-12 -10V-6M0 -10V-6M12 -10V-6M24 -10V-6M-18 -6V0M-6 -6V0M6 -6V0M18 -6V0', stroke: 'outline', width: 0.6, opacity: 0.55 },
    { d: 'M30 -12V0H26V-10Z', fill: 'fxBlack', opacity: 0.25 },
  ],
  /** The edge of the roof it kneels on, on the ground line (the origin): tiles, a stone parapet, fading out at each end. */
  p33Roof: [
    { d: 'M-90 0H90V5H-90Z', fill: 'softGrey', opacity: 0.9 },
    { d: 'M-70 0H70', stroke: 'outline', width: 1.4, opacity: 0.6 },
    { d: 'M-66 0V3.4M-52 0V3.4M-38 0V3.4M-24 0V3.4M-10 0V3.4M4 0V3.4M18 0V3.4M32 0V3.4M46 0V3.4M60 0V3.4', stroke: 'outline', width: 0.8, opacity: 0.4 },
    { d: 'M-60 -0.8H60', stroke: 'fxWhite', width: 0.8, opacity: 0.3 },
  ],
  /** Rooftops far off: a faint line of roofs and chimneys, no fill. 200 wide, standing on the origin. */
  p33Skyline: [
    { d: 'M-100 0L-92 -10L-84 -10L-80 -16L-72 -16L-72 -8L-60 -8L-52 -18L-44 -18L-40 -12L-28 -12L-28 -22L-24 -22L-24 -12L-14 -12L-6 -20L2 -12L14 -12L14 -16L26 -16L30 -26L34 -16L44 -16L44 -10L58 -10L64 -18L72 -10L84 -10L84 -14L90 -14L90 -6L100 0', stroke: 'outline', width: 1, opacity: 0.35 },
    { d: 'M-60 -8L-52 -18L-44 -18L-40 -12M26 -16L30 -26L34 -16', stroke: 'fxWhite', width: 0.8, opacity: 0.2 },
  ],
  /** A tracer: the bullet's line, white-hot, 100 along +x. */
  p33Tracer: [
    { d: 'M0 -1.2L100 -0.4V0.4L0 1.2Z', fill: 'beamGold' },
    { d: 'M60 -0.3H100V0.3H60Z', fill: 'fxWhite' },
  ],
  /** A black-and-white puppy facing right, standing on the origin: pointed ears, white face and paws. */
  p33Puppy: [
    { d: ellipse(0, 7, 12, 1.6), fill: 'softBlack', opacity: 0.5 },
    { d: 'M-8 4V8H-5V4ZM5 4V8H8V4Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: PUP_BODY, fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: 'M4 -6Q12 -6 11 3Q10 7 6 7Q8 0 4 -6Z', fill: 'fxWhite' },
    { d: 'M10 -12L9 -20L14 -15ZM16 -15L20 -20L20.4 -12Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: PUP_HEAD, fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: 'M14 -9Q16 -12 20 -9.6Q22.4 -7 18 -4.4Q13 -3.6 12 -6Q12.6 -7.6 14 -9Z', fill: 'fxWhite' },
    { d: circle(21.6, -9, 1.1), fill: 'fxBlack' },
    { d: circle(16.4, -11.4, 1.1) + circle(12.4, -11.6, 0.6), fill: 'fxWhite' },
    { d: circle(16.4, -11.4, 0.6), fill: 'fxBlack' },
    { d: 'M18.6 -6.4Q19.6 -5.4 20.6 -6.2', stroke: 'outline', width: 0.6 },
  ],
  /** The puppy's curled tail, from its root (the origin): wag it by turning it. */
  p33PuppyTail: [
    { d: 'M0 0Q-6 -2 -6 -8Q-5 -12 -1 -11Q-3 -8 -1.6 -5Q0 -3 2 -2Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: 'M-4.4 -9.4Q-3 -11 -1.6 -10.6', stroke: 'fxWhite', width: 1.4 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
