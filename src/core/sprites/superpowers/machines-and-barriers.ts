/**
 * Sprite pack for the superpowers in ../../superpowers/machines-and-barriers.ts: machines. A berserk lunge with its
 * restraints snapping off, a barrier of concentric orange octagons, a blank
 * blue sky for a round of applause, a drill that grows until it pierces the
 * clouds, a folded-arm rise against a backlit storm, three little machines
 * that dock onto it, and rocket boots.
 *
 * Every name here starts with `p19`, so no two packs can pick the same name.
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, O, r2, spritePack, sunburst } from '../../shape-kit';

type Pt = readonly [number, number];

/** A closed polygon through the points. */
const poly = (points: readonly Pt[]): string => `M${points.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}Z`;
/** The same points mirrored left to right. */
const flipX = (points: readonly Pt[]): Pt[] => points.map(([x, y]) => [-x, y] as const);

/** A regular octagon of radius `r`, flat on top and bottom. */
function octagon(r: number, cx = 0, cy = 0): string {
  const points: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((22.5 + i * 45) * Math.PI) / 180;
    points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return poly(points);
}

/** A rounded bar from one point to another, `r` thick each side: a stubby arm. */
function capsule(x1: number, y1: number, x2: number, y2: number, r: number): string {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const nx = (-(y2 - y1) / len) * r;
  const ny = ((x2 - x1) / len) * r;
  return (
    `M${r2(x1 + nx)} ${r2(y1 + ny)}L${r2(x2 + nx)} ${r2(y2 + ny)}` +
    `A${r} ${r} 0 0 0 ${r2(x2 - nx)} ${r2(y2 - ny)}L${r2(x1 - nx)} ${r2(y1 - ny)}` +
    `A${r} ${r} 0 0 0 ${r2(x1 + nx)} ${r2(y1 + ny)}Z`
  );
}

// ── the berserk lunge ────────────────────────────────────────────────────────

// A restraint clamped on its right shoulder: a heavy metal block with a hazard band and bolts.
const CLAMP = poly([[-9, -7], [9, -11], [12, 5], [-7, 8]]);
const CLAMP_BAND = poly([[-8, -1.4], [10.6, -5], [11.3, -0.8], [-7.6, 2.8]]);
const CLAMP_STRIPES = 'M-5.6 -1L-3.6 2.4M-1 -2L1 1.4M3.6 -3L5.6 0.4M8.2 -4L9.8 -1';
const CLAMP_BOLTS = circle(-5, -4.6, 1.2) + circle(6.6, -7.4, 1.2) + circle(-3.6, 5.2, 1.2) + circle(8.6, 3, 1.2);

// The jaw bolted shut: a seam across the lower face, riveted. Origin at the mouth.
const SEAM = 'M-14 -1.4Q0 2.8 14 -1.4';
const RIVETS = circle(-10, 0.2, 1.1) + circle(-3.4, 1.4, 1.1) + circle(3.4, 1.4, 1.1) + circle(10, 0.2, 1.1);
// The jaw forced open in a roar: a wide maw ringed with fangs.
const MAW = 'M-14 -4.4Q0 -8 14 -4.4L10.6 9.4Q0 13.6 -10.6 9.4Z';
const FANGS_UP = 'M-13 -4.6L-10.4 1L-8 -5.2L-5.4 1.6L-2.7 -5.6L0 2L2.7 -5.6L5.4 1.6L8 -5.2L10.4 1L13 -4.6Q0 -8 -13 -4.6Z';
const FANGS_DOWN = 'M-10.4 9.3L-8.2 4.6L-5.6 10.4L-2.8 5.4L0 11.2L2.8 5.4L5.6 10.4L8.2 4.6L10.4 9.3Q0 13.4 -10.4 9.3Z';
const HINGES = 'M-14 -4.4L-19 -9M14 -4.4L19 -9M-12 9L-17 12M12 9L17 12';
// An armoured cap over the top of the head, for the horn.
const HORN_CAP = 'M-24.5 -9C-24 -22 -14 -27.6 0 -27.6C14 -27.6 24 -22 24.5 -9C14 -14.6 -14 -14.6 -24.5 -9Z';
// A big boulder, its foot on the origin.
const STONE = 'M-20.4 0C-23 -10 -20 -24 -10 -32C-2 -37.6 10 -37 16 -29C22 -21 23 -9 20.4 0Z';

// ── the barrier ──────────────────────────────────────────────────────────────
const RINGS = [36, 27, 18, 9.5] as const;
const ALL_RINGS = RINGS.map((r) => octagon(r)).join('');

// ── the blank blue sky ───────────────────────────────────────────────────────
const SKY_CLOUDS =
  ellipse(-72, -96, 24, 7) + ellipse(-58, -102, 15, 10) + ellipse(-86, -99, 11, 6.4) +
  ellipse(66, -80, 26, 7) + ellipse(82, -87, 15, 10) + ellipse(54, -86, 11, 6.4) +
  ellipse(-14, -126, 20, 5.6) + ellipse(-3, -130, 11, 6.4) + ellipse(30, -50, 15, 4.2);
const SKY_CLOUD_SHADE = ellipse(-72, -92, 21, 3) + ellipse(66, -76, 23, 3) + ellipse(-14, -122, 17, 2.2);
/** A little round figure in one colour, eyes shut in a smile, cheeks pink. Origin at its middle. */
function folk(paint: 'fxRed' | 'fxPurple' | 'fxCyan' | 'fxGold' | 'fxBrown' | 'fxGreen' | 'fxGrey'): readonly Shape[] {
  return [
    { d: circle(0, 0, 26), fill: paint, stroke: 'outline', width: O },
    { d: 'M14 -20A26 26 0 0 1 -6 25.4A30 30 0 0 0 14 -20Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'fxWhite', opacity: 0.5 },
    { d: 'M-15.4 -1.4Q-10.4 -7.4 -5.4 -1.4M5.4 -1.4Q10.4 -7.4 15.4 -1.4', stroke: 'outline', width: 3.4 },
    { d: ellipse(-15, 5, 4.4, 2.4) + ellipse(15, 5, 4.4, 2.4), fill: 'fxPink', opacity: 0.65 },
    { d: 'M-6 7.6Q0 14 6 7.6Z', fill: 'mouth', stroke: 'outline', width: 1.4 },
  ];
}
// ── the drill ────────────────────────────────────────────────────────────────
const DRILL_H = 50;
const DRILL_W = 10;
const CONE = poly([[-DRILL_W, 0], [0, -DRILL_H], [DRILL_W, 0]]);
/** Half the cone's width at height h above its base. */
const halfAt = (h: number): number => DRILL_W * (1 - Math.min(DRILL_H, Math.max(0, h)) / DRILL_H);
/** The spiral ridges round the cone, rising to the right, shifted by `phase` so drawings in turn make it spin. */
function grooves(phase: number, lift = 0): string {
  let d = '';
  for (let h = 2 + phase; h < DRILL_H - 4; h += 7) {
    const high = h + 5;
    d += `M${r2(-halfAt(h))} ${r2(-h - lift)}Q${r2(halfAt(h) * 0.2)} ${r2(-h - 3.4 - lift)} ${r2(halfAt(high))} ${r2(-high - lift)}`;
  }
  return d;
}
const COLLAR = poly([[-12.6, 0], [12.6, 0], [11, 6.4], [-11, 6.4]]);
function drill(phase: number): readonly Shape[] {
  return [
    { d: CONE, stroke: 'fxGreen', width: 5, opacity: 0.4 },
    { d: CONE, fill: 'metal', stroke: 'outline', width: O },
    { d: poly([[0, -DRILL_H], [-DRILL_W, 0], [-5, 0]]), fill: 'fxWhite', opacity: 0.3 },
    { d: poly([[0, -DRILL_H], [DRILL_W, 0], [3.4, 0]]), fill: 'metalShade', opacity: 0.6 },
    { d: grooves(phase), stroke: 'outline', width: 1.7 },
    { d: grooves(phase, 1.4), stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
    { d: grooves(phase, -0.9), stroke: 'fxGreen', width: 0.9, opacity: 0.8 },
    { d: circle(0, -DRILL_H + 2.6, 2.6), fill: 'glowWhite' },
    { d: COLLAR, fill: 'fxGold', stroke: 'outline', width: O },
    { d: poly([[5, 0], [12.6, 0], [11, 6.4], [4.4, 6.4]]), fill: 'fxBlack', opacity: 0.25 },
    { d: circle(-7, 3.2, 1) + circle(0, 3.2, 1) + circle(7, 3.2, 1), fill: 'outline', opacity: 0.6 },
    { d: 'M-11.6 1H4', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ];
}
/** A little spiral of energy, curling out from its centre. */
const CURL = (() => {
  let d = 'M0 0';
  for (let i = 1; i <= 22; i++) {
    const a = i * 0.5;
    const r = i * 0.32;
    d += `L${r2(Math.cos(a) * r)} ${r2(Math.sin(a) * r)}`;
  }
  return d;
})();
/** A bank of cloud, its left half, 230 long: the ragged inner edge is where the drill punches through. */
const CLOUD_HALF =
  'M-230 12Q-238 0 -222 -6Q-218 -20 -198 -16Q-190 -30 -168 -20Q-158 -32 -138 -22Q-128 -34 -108 -22Q-98 -32 -80 -20' +
  'Q-70 -30 -52 -18Q-42 -28 -26 -16Q-14 -24 -4 -12L-8 -6L2 0L-6 6L0 12Q-30 22 -60 16Q-100 24 -140 16Q-180 24 -230 12Z';
const CLOUD_SHADE = 'M-230 12Q-180 24 -140 16Q-100 24 -60 16Q-30 22 0 12L-4 6Q-40 12 -80 6Q-130 14 -180 6Q-210 10 -230 6Z';
const CLOUD_LINES = 'M-200 -4Q-186 2 -172 -4M-150 -6Q-134 0 -118 -6M-96 -4Q-82 2 -68 -4M-46 -2Q-34 4 -22 -2';

// ── the folded-arm rise ──────────────────────────────────────────────────────
// The deck of a great ship, seen edge on: its top at the origin, a hatch in the middle for the lift.
const HATCH_STRIPES = (() => {
  let d = '';
  for (let x = -40; x < 40; x += 8) d += `M${x} -4.4L${x + 4} -4.4L${x + 8} 0L${x + 4} 0Z`;
  return d;
})();

/** A cape hung from its shoulders, streaming out to the right in a hard wind. */
function capePath(tipX: number, tipY: number, a: number, b: number): string {
  return (
    'M-18 -16Q-31 4 -28 27Q-6 34 18 30' +
    `Q38 ${31 + a} 52 ${24 + b}Q${tipX - 8} ${tipY + 10} ${tipX} ${tipY + 6}` +
    `L${tipX - 5} ${tipY + 1}L${tipX + 3} ${tipY - 3}L${tipX - 4} ${tipY - 7}` +
    `Q${tipX - 12} ${tipY - 10} 50 ${-4 + b}Q36 ${-12 + a} 18 -16Q0 -22 -18 -16Z`
  );
}
function capeLining(tipX: number, tipY: number, a: number, b: number): string {
  return `M18 30Q38 ${31 + a} 52 ${24 + b}Q${tipX - 8} ${tipY + 10} ${tipX} ${tipY + 6}L${tipX - 5} ${tipY + 1}Q${tipX - 16} ${tipY + 2} 46 ${12 + b}Q34 ${16 + a} 22 14Z`;
}
function cape(tipX: number, tipY: number, a: number, b: number): readonly Shape[] {
  return [
    { d: capePath(tipX, tipY, a, b), fill: 'fxRed', stroke: 'outline', width: O },
    { d: capeLining(tipX, tipY, a, b), fill: 'fxBlack', opacity: 0.32 },
    { d: `M24 -8Q40 ${-4 + a} 56 ${2 + b}M26 6Q42 ${10 + a} 58 ${12 + b}`, stroke: 'fxBlack', width: 1.3, opacity: 0.35 },
    { d: `M20 -14Q36 ${-10 + a} 50 ${-3 + b}`, stroke: 'fxWhite', width: 1.4, opacity: 0.5 },
  ];
}
// A distant fork of lightning, striking down to its origin.
const FORK = 'M-6 -96L6 -70L-4 -62L10 -34L0 -26L6 0' + 'M6 -70L20 -60L24 -48M-4 -62L-18 -52M10 -34L22 -26';

// ── the docking ──────────────────────────────────────────────────────────────
// Three little machines, flying to the right.
const RED_BODY = 'M-13 -2.4L5 -3.6Q11 -2.6 14 0Q11 2.6 5 3.4L-13 2.4Z';
const RED_WINGS = 'M-4 1L-11 9H-7L4 2Z' + 'M-11 -2L-15 -9H-11.4L-7 -2.2Z';
const BLUE_BODY = 'M-12 -3.4H4Q10 -3.4 13 0Q10 3.4 4 3.4H-12Q-14 0 -12 -3.4Z';
const BLUE_WINGS = 'M-9 1.4L3 1.4L-5 10H-11Z' + 'M-9 -1.4L3 -1.4L-5 -9H-11Z';
const YELLOW_BODY = 'M-12 -1Q-12 -7 -6 -7H6Q12 -7 13 -1V3Q13 6 9 6H-9Q-12 6 -12 3Z';
const YELLOW_TRIM = 'M-12 1H13';
const YELLOW_WHEELS = circle(-6, 6.6, 2.6) + circle(6, 6.6, 2.6);
const BOOT_R: Pt[] = [[5, 2], [5, -9], [7, -12], [16, -12], [19, -9], [19, -3], [22, 2]];
const BOOT_SOLES = 'M3.6 2H23V5.4H3.6Z' + 'M-3.6 2H-23V5.4H-3.6Z';
const BOOT_FINS = 'M19 -10L24 -15L22 -6Z' + 'M-19 -10L-24 -15L-22 -6Z';
const CHEST = 'M-20.4 10Q0 3.6 20.4 10L17 23.4Q0 27.4 -17 23.4Z';
const CHEVRON = 'M-9 11.6L0 18.6L9 11.6V15L0 22L-9 15Z';
const HELMET = 'M-26 -9A26.6 26.6 0 0 1 26 -9L20 -15Q0 -21 -20 -15Z';
const CREST = 'M-3.4 -26.6L-17 -47H-12.4L0 -31.6L12.4 -47H17L3.4 -26.6Z';
const HORN = 'M-2.8 -28L0 -40L2.8 -28Z';
const SWORD_BLADE = 'M-3.2 -9L-3.2 -60L0 -67L3.2 -60L3.2 -9Z';

// ── the rocket boots ─────────────────────────────────────────────────────────
const SPIKE_L: Pt[] = [[-13, -20], [-17, -31], [-25, -39], [-14, -35], [-6, -24]];
const BOOT = 'M-6 2V-5Q-6 -8 -3 -8H3Q6 -8 6 -5V2Z';
const NOZZLE = 'M-4.6 2H4.6L3.4 5.4H-3.4Z';
function flame(length: number, kink: number): readonly Shape[] {
  return [
    { d: ellipse(kink * 0.5, length * 0.45, 9, length * 0.6), fill: 'softOrange', opacity: 0.9 },
    { d: `M-5.4 0Q${-7 + kink} ${length * 0.45} ${kink} ${length}Q${7 + kink} ${length * 0.45} 5.4 0Z`, fill: 'fxOrange', opacity: 0.9 },
    { d: `M-3.6 0Q${-4.6 + kink * 0.6} ${length * 0.35} ${kink * 0.6} ${length * 0.7}Q${4.6 + kink * 0.6} ${length * 0.35} 3.6 0Z`, fill: 'fxGold' },
    { d: `M-1.9 0Q-2.4 ${length * 0.2} 0 ${length * 0.4}Q2.4 ${length * 0.2} 1.9 0Z`, fill: 'fxWhite' },
    { d: circle(0, 1.5, 4), fill: 'glowWhite' },
  ];
}

const sprites = {
  // ── the berserk lunge ──
  /** A restraint clamped on its right shoulder; flip it with sx = -1 for the left. */
  p19Clamp: [
    { d: CLAMP, fill: 'metal', stroke: 'outline', width: O },
    { d: poly([[-7, 8], [12, 5], [11.3, 1], [-7.5, 4.2]]), fill: 'fxBlack', opacity: 0.28 },
    { d: poly([[9, -11], [12, 5], [9.6, 5.4], [7, -10.4]]), fill: 'fxBlack', opacity: 0.18 },
    { d: CLAMP_BAND, fill: 'fxGold' },
    { d: CLAMP_STRIPES, stroke: 'fxBlack', width: 1.7 },
    { d: CLAMP_BOLTS, fill: 'metalShade', stroke: 'outline', width: 0.7 },
    { d: 'M-7 -5.4L7.4 -8.8', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],
  /** An armoured cap with a single horn, purple with green trim. Origin at the body's centre. */
  p19Horn: [
    { d: 'M-22.6 -12.4L-31 -23L-25.6 -8.6Z' + 'M22.6 -12.4L31 -23L25.6 -8.6Z', fill: 'fxGreen', stroke: 'outline', width: 1.2 },
    { d: HORN_CAP, fill: 'fxPurple', stroke: 'outline', width: O },
    { d: 'M8 -26.4C17 -24 23.4 -18 24.5 -9C20 -11 15 -12.6 10 -13.4C12 -17 11.6 -22 8 -26.4Z', fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-22.4 -12.8C-12 -17.6 12 -17.6 22.4 -12.8', stroke: 'fxGreen', width: 2.4 },
    { d: 'M-4.4 -26.4C-3 -33 -1 -41 2.6 -49C3 -41 4 -33 4.6 -26.4Z', fill: 'fxPurple', stroke: 'outline', width: O },
    { d: 'M2.6 -49C3 -41 4 -33 4.6 -26.4H1.2C1.4 -34 2 -41 2.6 -49Z', fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-2.6 -28.6Q-1.4 -37 1.2 -44', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: 'M-17 -20.6Q-10 -25.4 -2 -25.8', stroke: 'fxWhite', width: 1.4, opacity: 0.55 },
    { d: 'M-3.2 -17.6L0 -15L3.2 -17.6Z', fill: 'fxGreen', stroke: 'outline', width: 0.8 },
  ],
  /** The light in a powered eye: lay it over each eye. */
  p19EyeGlow: [{ d: ellipse(0, 0, 8, 12), fill: 'glowGold' }],
  /** A heartbeat going out through the dark: grow it as a particle. */
  p19Pulse: [
    { d: circle(0, 0, 26), fill: 'softRed', opacity: 0.55 },
    { d: circle(0, 0, 26), stroke: 'fxRed', width: 2.2, opacity: 0.75 },
  ],
  /** A low red glow along the horizon, behind everything. */
  p19Dusk: [
    { d: ellipse(0, -34, 160, 44), fill: 'softRed', opacity: 0.7 },
    { d: ellipse(0, -12, 110, 16), fill: 'softOrange', opacity: 0.5 },
  ],
  /** The ground in a wide shot: a lit edge along the ground line that fades out at both ends, a faint shadow under it. Origin on the ground line. */
  p19Ground: [
    { d: ellipse(0, 2, 200, 6), fill: 'softBlack', opacity: 0.3 },
    { d: ellipse(0, -0.4, 210, 2.2), fill: 'softGrey', opacity: 0.9 },
    { d: ellipse(0, -0.6, 150, 0.9), fill: 'softWhite', opacity: 0.6 },
    { d: ellipse(-120, -1.4, 34, 1.4) + ellipse(30, -1.6, 50, 1.4) + ellipse(140, -1.2, 30, 1.2), fill: 'softGrey', opacity: 0.5 },
  ],
  /** A big boulder. Origin at its foot, on the ground. */
  p19Boulder: [
    { d: ellipse(2, 0.6, 25, 3.6), fill: 'outline', opacity: 0.3 },
    { d: STONE, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M9 -34.6C17 -29 21.6 -17 20.4 0H9.6C14.6 -10 14.4 -23 9 -34.6Z', fill: 'outline', opacity: 0.24 },
    { d: 'M-21 -4C-8 -1 8 -1 21 -4L20.4 0H-20.4Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-15.4 -21C-12 -28.6 -5 -34 3 -34.6C-3 -31 -8 -27 -10.6 -19.6Z', fill: 'fxWhite', opacity: 0.32 },
    { d: 'M-10 -32L-4 -20L6 -22L13 -31M-4 -20L-8 -7M6 -22L9 -8', stroke: 'outline', width: 1.1, opacity: 0.4 },
    { d: 'M-16 -13L-12 -11L-13 -6M12 -14L15 -11', stroke: 'outline', width: 1.2, opacity: 0.55 },
    { d: circle(-12, -9, 1) + circle(-3, -27, 0.9) + circle(14, -20, 1.1) + circle(2, -6, 0.9), fill: 'outline', opacity: 0.3 },
    { d: 'M-19.4 -10C-20 -20 -14 -31 -4 -35.4', stroke: 'fxWhite', width: 1.3, opacity: 0.45 },
  ],
  /** Cracks driven into the top of the boulder by something landing hard. Lay it over `p19Boulder`. */
  p19BoulderCrack: [
    { d: 'M-8 -35L-4 -29L-9 -24L-5 -17M-4 -29L5 -27L9 -20L6 -12L9 -4M9 -20L16 -18M-9 -24L-15 -20L-17 -13', stroke: 'outline', width: 2 },
    { d: 'M-12 -36.4L-6 -33L2 -36Z', fill: 'outline', opacity: 0.45 },
    { d: 'M-3 -28.4L4.4 -26.6M-8.4 -23.6L-14 -19.8', stroke: 'fxWhite', width: 0.8, opacity: 0.45 },
  ],
  /** A chunk of rock broken off, bigger than a pebble. */
  p19Chunk: [
    { d: 'M-5 2L-3.6 -3.4L1.6 -4.6L5 -1L3.6 3.4L-1.6 4.4Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M1.6 -4.6L5 -1L3.6 3.4L0.6 0Z', fill: 'outline', opacity: 0.25 },
  ],
  /** A purple smear of speed, lying flat with its head at the origin: stretch it with sx back along the path. */
  p19Smear: [
    { d: 'M-10 -5Q-3 -5.6 0 -4.4Q2 0 0 4.4Q-3 5.6 -10 5Z', fill: 'softPurple', opacity: 0.8 },
    { d: 'M-10 -3Q-3 -3.4 0 -2.6Q1.2 0 0 2.6Q-3 3.4 -10 3Z', fill: 'beamPurple' },
  ],
  /** The jaw bolted shut: a riveted seam across the lower face. Origin at the mouth. */
  p19Seam: [
    { d: SEAM, stroke: 'outline', width: 2.2 },
    { d: RIVETS, fill: 'metal', stroke: 'outline', width: 0.8 },
  ],
  /** The jaw forced open in a roar, ringed with fangs. Origin at the mouth. */
  p19Maw: [
    { d: HINGES, stroke: 'outline', width: 2 },
    { d: MAW, fill: 'mouth', stroke: 'outline', width: O },
    { d: ellipse(0, 3.6, 6.4, 3.6), fill: 'fxRed', opacity: 0.55 },
    { d: FANGS_UP, fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: FANGS_DOWN, fill: 'fxWhite', stroke: 'outline', width: 0.8 },
  ],

  // ── the barrier ──
  /** The barrier, face on: concentric orange octagons round the point it was struck, light at the heart. */
  p19Octagons: [
    { d: octagon(46), fill: 'softOrange', opacity: 0.55 },
    { d: octagon(38), fill: 'fxOrange', opacity: 0.12 },
    { d: octagon(RINGS[0]), stroke: 'fxOrange', width: 3.8 },
    { d: octagon(RINGS[1]), stroke: 'fxOrange', width: 3.4 },
    { d: octagon(RINGS[2]), stroke: 'fxOrange', width: 3 },
    { d: octagon(RINGS[3]), stroke: 'fxOrange', width: 2.6 },
    { d: ALL_RINGS, stroke: 'fxGold', width: 1.2 },
    { d: octagon(RINGS[0] + 3.4) + octagon(RINGS[2] + 3), stroke: 'fxRed', width: 1.4, opacity: 0.8 },
    { d: circle(0, 0, 12), fill: 'glowOrange' },
    { d: circle(0, 0, 4), fill: 'glowWhite' },
  ],
  /** One octagon ring, for the ripple that runs out from a hit. */
  p19OctaRing: [
    { d: octagon(30), stroke: 'fxOrange', width: 8, opacity: 0.25 },
    { d: octagon(30), stroke: 'fxOrange', width: 3.2, opacity: 0.85 },
    { d: octagon(30), stroke: 'fxWhite', width: 1.1 },
  ],
  /** Orange light gathered in a raised palm. */
  p19PalmGlow: [
    { d: circle(0, 0, 13), fill: 'softOrange', opacity: 0.8 },
    { d: circle(0, 0, 5), fill: 'glowOrange' },
  ],
  /** The barrier's light thrown on the ground below it. Origin on the ground. */
  p19FieldGlow: [{ d: ellipse(0, 0, 46, 8), fill: 'softOrange', opacity: 0.8 }],

  // ── the blank blue sky ──
  /** A clear blue sky over a pale plain, a few soft clouds; it fades out at its far edges. Origin on the ground line. */
  p19Sky: [
    { d: ellipse(0, -62, 150, 96), fill: 'softCyan' },
    { d: ellipse(0, -62, 112, 74), fill: 'softCyan', opacity: 0.9 },
    { d: ellipse(0, -112, 110, 46), fill: 'softBlue', opacity: 0.6 },
    { d: ellipse(0, -10, 130, 16), fill: 'softWhite', opacity: 0.85 },
    { d: SKY_CLOUDS, fill: 'fxWhite', opacity: 0.9 },
    { d: SKY_CLOUD_SHADE, fill: 'fxBlue', opacity: 0.16 },
    { d: ellipse(0, -0.6, 120, 1.2), fill: 'softWhite', opacity: 0.8 },
  ],
  /** The dark before it breaks: a wide black shadow to shatter. */
  p19Void: [
    { d: circle(0, 0, 260), fill: 'softBlack' },
    { d: circle(0, 0, 170), fill: 'softBlack' },
    { d: circle(0, 0, 90), fill: 'softBlack' },
  ],
  /** A shard of the dark, flying away with a glint on its edge. */
  p19Shard: [
    { d: 'M-9 -7L10 -3L2 9Z', fill: 'fxBlack', stroke: 'outline', width: 1.6 },
    { d: 'M-9 -7L10 -3L2.6 0Z', fill: 'fxPurple', opacity: 0.55 },
    { d: 'M10 -3L2 9L2.6 0Z', fill: 'fxBlue', opacity: 0.3 },
    { d: 'M-9 -7L10 -3L2 9Z', stroke: 'fxGrey', width: 0.8, opacity: 0.9 },
    { d: 'M-7 -6.2L8.4 -3', stroke: 'fxWhite', width: 1.1, opacity: 0.85 },
  ],
  p19FolkRed: folk('fxRed'),
  p19FolkPurple: folk('fxPurple'),
  p19FolkCyan: folk('fxCyan'),
  p19FolkGold: folk('fxGold'),
  p19FolkBrown: folk('fxBrown'),
  p19FolkGreen: folk('fxGreen'),
  p19FolkGrey: folk('fxGrey'),
  /** A little penguin, flippers out, beak open. Origin at its middle. */
  p19Penguin: [
    { d: 'M-17 2L-27 12L-15 10Z' + 'M17 2L27 12L15 10Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: ellipse(0, 0, 18, 26), fill: 'fxBlack', stroke: 'fxGrey', width: O },
    { d: ellipse(0, 6, 12, 18), fill: 'fxWhite' },
    { d: 'M-12 -6Q-6 -12 0 -8Q6 -12 12 -6', stroke: 'fxRed', width: 2.2, opacity: 0.9 },
    { d: circle(-6, -12, 2.6) + circle(6, -12, 2.6), fill: 'fxWhite' },
    { d: circle(-5.4, -12, 1.3) + circle(6.6, -12, 1.3), fill: 'fxBlack' },
    { d: 'M-4.6 -6L0 -9L4.6 -6L0 -1Z', fill: 'fxOrange', stroke: 'outline', width: 0.9 },
    { d: ellipse(-6, 26, 6, 2.4) + ellipse(6, 26, 6, 2.4), fill: 'fxOrange', stroke: 'outline', width: 0.9 },
    { d: 'M-12 -18Q-6 -24 2 -24', stroke: 'fxWhite', width: 1.4, opacity: 0.4 },
  ],
  /** A small white mitt for clapping. */
  p19Mitt: [
    { d: circle(0, 0, 4.4), fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: 'M-1.6 -2.4Q0.6 -3.2 2.4 -1.4', stroke: 'fxGrey', width: 0.8 },
  ],

  // ── the drill ──
  /** Red pointed shades, worn over the eyes. Origin between the eyes. */
  p19Shades: [
    { d: 'M-4 -4.4Q0 -6.4 4 -4.4', stroke: 'outline', width: 2.2 },
    {
      d: poly([[3, -6], [21, -8.6], [29, -17], [25.6, -3], [14, 4.4], [4.4, 2]]) + poly(flipX([[3, -6], [21, -8.6], [29, -17], [25.6, -3], [14, 4.4], [4.4, 2]])),
      fill: 'fxRed',
      stroke: 'outline',
      width: O,
      opacity: 0.96,
    },
    { d: poly([[6, -4.4], [19, -6.4], [16, 0.4], [7, 0]]) + poly(flipX([[6, -4.4], [19, -6.4], [16, 0.4], [7, 0]])), fill: 'fxOrange', opacity: 0.55 },
    { d: 'M7 -3.2L13 -4.2M-21 -7.4L-15 -8.2', stroke: 'fxWhite', width: 1.3, opacity: 0.85 },
  ],
  /** A hand with one finger stuck straight up at the sky. Origin at the fist. */
  p19Point: [
    { d: capsule(0.6, -3, 0.6, -14, 2), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: circle(0, 0, 4.6), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-2.6 -1.6Q0 -0.4 2.4 -2', stroke: 'outline', width: 0.9, opacity: 0.6 },
  ],
  /** The drill, point up, its base on the origin; three drawings with the ridges shifted make it spin. */
  p19DrillA: drill(0),
  p19DrillB: drill(7 / 3),
  p19DrillC: drill(14 / 3),
  /** A ring of spiral energy, rising round the drill. */
  p19SpiralRing: [
    { d: ellipse(0, 0, 14, 4), stroke: 'fxGreen', width: 4, opacity: 0.35 },
    { d: ellipse(0, 0, 14, 4), stroke: 'fxGreen', width: 2.2, opacity: 0.9 },
    { d: ellipse(0, 0, 14, 4), stroke: 'fxWhite', width: 0.8, opacity: 0.85 },
  ],
  /** A curl of spiral energy, flung off. */
  p19Curl: [
    { d: CURL, stroke: 'fxGreen', width: 2.6 },
    { d: CURL, stroke: 'fxWhite', width: 0.8, opacity: 0.8 },
  ],
  /** Green light round the drill and whoever holds it. */
  p19GreenHaze: [
    { d: circle(0, 0, 60), fill: 'softGreen' },
    { d: circle(0, 0, 26), fill: 'glowGreen', opacity: 0.7 },
  ],
  /** The left half of a bank of cloud; flip it for the right. Together they close; apart, there is a hole. */
  p19CloudHalf: [
    { d: CLOUD_HALF, fill: 'fxWhite', opacity: 0.96 },
    { d: CLOUD_SHADE, fill: 'fxGrey', opacity: 0.45 },
    { d: CLOUD_HALF, stroke: 'fxGrey', width: 1.6, opacity: 0.8 },
    { d: CLOUD_LINES, stroke: 'fxGrey', width: 1.2, opacity: 0.5 },
  ],
  /** Light pouring down through a hole torn in the clouds. */
  p19HoleLight: [
    { d: ellipse(0, 0, 40, 150), fill: 'softWhite' },
    { d: ellipse(0, 0, 18, 110), fill: 'softGreen' },
    { d: circle(0, 0, 22), fill: 'glowWhite' },
  ],

  // ── the folded-arm rise ──
  /** The deck it rises through, edge on: a lit top edge over a soft dark wash that fades away below and at both ends, and a hazard-striped hatch. Origin at its top, in the middle. */
  p19Deck: [
    { d: ellipse(0, 1.4, 150, 4), fill: 'softBlack', opacity: 0.35 },
    { d: ellipse(0, -1, 170, 2.6), fill: 'softGrey' },
    { d: ellipse(0, -0.6, 150, 1.2), fill: 'softWhite' },
    { d: 'M-42 -4.4H42V0H-42Z', fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: HATCH_STRIPES, fill: 'fxBlack', opacity: 0.85 },
    { d: 'M-41 -3.8H41', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
    { d: ellipse(-46, -2.4, 3, 2.4) + ellipse(46, -2.4, 3, 2.4), fill: 'fxOrange', stroke: 'outline', width: 0.9 },
  ],
  /** An amber warning lamp's glow. */
  p19Lamp: [{ d: circle(0, 0, 10), fill: 'glowOrange' }],
  /** The lift it stands on: a plate on a piston. Origin at the top of the plate. */
  p19Lift: [
    { d: 'M-34 0H34L30 6H-30Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-32 0H32V1.6H-32Z', fill: 'fxWhite', opacity: 0.6 },
    { d: 'M14 0H34L30 6H12Z', fill: 'metalShade', opacity: 0.5 },
  ],
  /** The lift's piston, lying flat one unit long from the origin: turn it 90 degrees to hang down and stretch it with sx. */
  p19Piston: [
    { d: 'M0 -6H1V6H0Z', fill: 'metal' },
    { d: 'M0 1.6H1V6H0Z', fill: 'metalShade', opacity: 0.6 },
    { d: 'M0 -3.6H1V-2H0Z', fill: 'fxWhite', opacity: 0.6 },
    { d: 'M0 -6H1V-5.2H0Z' + 'M0 5.2H1V6H0Z', fill: 'outline' },
  ],
  /** Two stubby arms folded across the lower chest, one hand showing. Origin at the body's centre. */
  p19ArmsFolded: [
    { d: capsule(-25, 11, 11, 20, 4.8), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: capsule(-25, 11, 11, 20, 4.8), fill: 'fxBlack', opacity: 0.18 },
    { d: capsule(25, 11, -11, 20, 4.8), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: circle(-12.6, 20.6, 4.4), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M20 8.6Q10 11 2 14', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** A cape snapping in the wind, three drawings to flick between. Drawn behind the body. */
  p19CapeA: cape(74, 4, 0, 0),
  p19CapeB: cape(78, -4, 3, -4),
  p19CapeC: cape(71, 10, -3, 4),
  /** A blaze of light behind it, so it stands against the glare. */
  p19Backlight: [
    { d: circle(0, 0, 95), fill: 'softGold', opacity: 0.7 },
    { d: sunburst(18, 26, 105), fill: 'softWhite', opacity: 0.45 },
    { d: sunburst(9, 26, 85), fill: 'softGold', opacity: 0.55 },
    { d: circle(0, 0, 50), fill: 'glowWhite', opacity: 0.85 },
  ],
  /** The cape hanging limp once the wind drops. Drawn behind the body. */
  p19CapeLimp: [
    { d: 'M-18 -16Q-31 4 -27 31Q-14 27 -6 33Q4 27 12 33Q22 27 28 31Q31 4 18 -16Q0 -22 -18 -16Z', fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-22 6Q-23 18 -20 28M22 6Q23 18 20 28', stroke: 'fxBlack', width: 1.3, opacity: 0.35 },
  ],
  /** A fork of lightning far behind, striking down to its origin. */
  p19Lightning: [
    { d: FORK, stroke: 'fxCyan', width: 9, opacity: 0.22 },
    { d: FORK, stroke: 'fxCyan', width: 5, opacity: 0.5 },
    { d: FORK, stroke: 'fxWhite', width: 2.2 },
  ],

  // ── the docking ──
  /** Rays of gold light behind a raised blade, fading out with distance. */
  p19GloryRays: [
    { d: circle(0, 0, 70), fill: 'softGold', opacity: 0.7 },
    { d: sunburst(14, 18, 88), fill: 'softGold', opacity: 0.9 },
    { d: sunburst(7, 18, 72), fill: 'softWhite', opacity: 0.5 },
  ],
  /** A red machine, sleek, flying right. */
  p19JetRed: [
    { d: ellipse(-15, 0, 7, 4), fill: 'glowOrange' },
    { d: RED_WINGS, fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: 'M-4 1L-11 9H-7L4 2Z', fill: 'fxBlack', opacity: 0.25 },
    { d: RED_BODY, fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: 'M-13 0.4L5 1Q11 1.6 14 0Q11 2.6 5 3.4L-13 2.4Z', fill: 'fxBlack', opacity: 0.25 },
    { d: ellipse(4, -2.6, 3.4, 1.7), fill: 'fxCyan', stroke: 'outline', width: 0.9 },
    { d: 'M2.6 -3.4L5 -3.6', stroke: 'fxWhite', width: 0.8 },
    { d: 'M-11 -1.2H6', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: 'M-8 -2.4L-8 2.4', stroke: 'fxGold', width: 1.4 },
  ],
  /** A blue machine with wide wings, flying right. */
  p19JetBlue: [
    { d: ellipse(-14, 0, 7, 4.4), fill: 'glowOrange' },
    { d: BLUE_WINGS, fill: 'fxBlue', stroke: 'outline', width: 1.3 },
    { d: 'M-9 1.4L3 1.4L-5 10H-11Z', fill: 'fxBlack', opacity: 0.25 },
    { d: BLUE_BODY, fill: 'fxBlue', stroke: 'outline', width: 1.4 },
    { d: 'M-12 0.6H4Q10 0.6 13 0Q10 3.4 4 3.4H-12Q-14 2 -12 0.6Z', fill: 'fxBlack', opacity: 0.25 },
    { d: ellipse(3, -0.6, 3.4, 1.8), fill: 'fxCyan', stroke: 'outline', width: 0.9 },
    { d: 'M-11 -2H2', stroke: 'fxWhite', width: 0.9, opacity: 0.7 },
    { d: 'M-6 -9L-3 -9', stroke: 'fxGold', width: 1.4 },
  ],
  /** A bulky yellow machine on little wheels, flying right. */
  p19JetYellow: [
    { d: ellipse(-14, -1, 6, 4.4), fill: 'glowOrange' },
    { d: YELLOW_WHEELS, fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
    { d: YELLOW_BODY, fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: 'M-12 1H13V3Q13 6 9 6H-9Q-12 6 -12 3Z', fill: 'fxOrange', opacity: 0.5 },
    { d: YELLOW_TRIM, stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: ellipse(5, -3.4, 3.6, 2), fill: 'fxCyan', stroke: 'outline', width: 0.9 },
    { d: 'M-9 -5.4H2', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: 'M-12 -1L-14 -4H-11Z', fill: 'fxRed', stroke: 'outline', width: 0.8 },
  ],
  /** The burst of colour behind a part as it locks on. */
  p19LockRed: [{ d: circle(0, 0, 40), fill: 'softRed' }, { d: sunburst(12, 10, 46), fill: 'fxRed', opacity: 0.35 }],
  p19LockBlue: [{ d: circle(0, 0, 40), fill: 'softBlue' }, { d: sunburst(12, 10, 46), fill: 'fxBlue', opacity: 0.35 }],
  p19LockGold: [{ d: circle(0, 0, 40), fill: 'softGold' }, { d: sunburst(12, 10, 46), fill: 'fxGold', opacity: 0.35 }],
  /** A pair of yellow armoured boots. Origin on the ground between them. */
  p19Boots: [
    { d: BOOT_SOLES, fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: poly(BOOT_R) + poly(flipX(BOOT_R)), fill: 'fxGold', stroke: 'outline', width: O },
    { d: BOOT_FINS, fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: 'M7 -8H16M-7 -8H-16', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
  ],
  /** A blue chest plate over its lower half, a gold chevron on it. Origin at the body's centre. */
  p19Chest: [
    { d: CHEST, fill: 'fxBlue', stroke: 'outline', width: O },
    { d: 'M-15 13.6V20.6M-12 12.6V21.6M12 12.6V21.6M15 13.6V20.6', stroke: 'fxBlack', width: 1.2, opacity: 0.4 },
    { d: CHEVRON, fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: 'M-17 11.4Q0 6 17 11.4', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
  ],
  /** A red helmet with a gold crest, over the top of its head. Origin at the body's centre. */
  p19Helmet: [
    { d: CREST, fill: 'fxGold', stroke: 'outline', width: O },
    { d: HELMET, fill: 'fxRed', stroke: 'outline', width: O },
    { d: HORN, fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: circle(-24.6, -10, 4.4) + circle(24.6, -10, 4.4), fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M-19 -15.4Q0 -21 19 -15.4', stroke: 'fxGold', width: 1.8 },
    { d: 'M-16 -22Q-8 -27 0 -27', stroke: 'fxWhite', width: 1.3, opacity: 0.6 },
  ],
  /** A long sword held point up. Origin at the grip. */
  p19Sword: [
    { d: SWORD_BLADE, fill: 'metal', stroke: 'outline', width: O },
    { d: 'M0 -11V-62', stroke: 'fxWhite', width: 1.3, opacity: 0.85 },
    { d: 'M-2 -5H2V7H-2Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-11 -10H11L9 -5.4H-9Z', fill: 'fxGold', stroke: 'outline', width: 1.3 },
    { d: circle(0, 9, 2.4), fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: 'M2 -12V-58L3.2 -60V-9Z', fill: 'metalShade', opacity: 0.6 },
  ],
  /** Light running up a raised blade. Lay it over the sword. */
  p19SwordShine: [
    { d: 'M-5 -10H5V-66H-5Z', fill: 'softWhite', opacity: 0.8 },
    { d: circle(0, -66, 6), fill: 'glowWhite' },
  ],

  // ── the rocket boots ──
  /** Two points of black hair on top of its head. Origin at the body's centre. */
  p19Hair: [
    { d: poly(SPIKE_L) + poly(flipX(SPIKE_L)), fill: 'fxBlack', stroke: 'fxGrey', width: 1.3 },
    { d: 'M-15 -29L-21 -36M15 -29L21 -36', stroke: 'fxWhite', width: 1, opacity: 0.55 },
    { d: 'M-9 -24L-14 -31M9 -24L14 -31', stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
  ],
  /** A red boot with a jet nozzle in its sole. Origin at the sole. */
  p19RocketBoot: [
    { d: BOOT, fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: 'M2 -8H3Q6 -8 6 -5V2H2Z', fill: 'fxBlack', opacity: 0.25 },
    { d: 'M-6 -3H6', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: NOZZLE, fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M-3.6 -5.6H1', stroke: 'fxWhite', width: 1.1, opacity: 0.7 },
  ],
  /** A white trail of speed, lying flat with its head at the origin: stretch it with sx back along the path. */
  p19Trail: [
    { d: 'M-10 0Q-4 -2.6 0 -4.4Q2.2 0 0 4.4Q-4 2.6 -10 0Z', fill: 'softOrange', opacity: 0.8 },
    { d: 'M-8 0Q-3 -1.6 0 -2.8Q1.4 0 0 2.8Q-3 1.6 -8 0Z', fill: 'glowGold', opacity: 0.9 },
    { d: 'M-3.6 0Q-1.4 -1 0 -1.8Q1 0 0 1.8Q-1.4 1 -3.6 0Z', fill: 'glowWhite', opacity: 0.9 },
  ],
  /** Wind rushing past, a thin streak tapering back from its head at the origin. */
  p19Wind: [
    { d: 'M-20 0Q-8 -1.2 0 -1.3Q1.2 0 0 1.3Q-8 1.2 -20 0Z', fill: 'softWhite', opacity: 0.9 },
    { d: 'M-12 0Q-5 -0.5 0 -0.6Q0.6 0 0 0.6Q-5 0.5 -12 0Z', fill: 'fxWhite', opacity: 0.7 },
  ],
  /** The jet out of a boot, pointing down from the origin; two drawings to flicker. */
  p19FlameA: flame(22, 0),
  p19FlameB: flame(27, 1.4),
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
