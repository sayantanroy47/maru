/**
 * Sprite pack for superpower pack 06: a bite and a bolt that call up a giant
 * self, a salute with a billowing cloak, a steamed potato in the ranks, a
 * hollow suit of armour with a kitten in it, and a tiny round temper.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, r2, star } from '../shape-kit';

// ── the bite and the bolt ────────────────────────────────────────────────────

/** A jagged band round a centre line: each point pushed out sideways by its half-width. */
function band(points: readonly (readonly [number, number, number])[], thin: number): string {
  const left = points.map(([x, y, w]) => `${r2(x - w * thin)} ${y}`);
  const right = points.map(([x, y, w]) => `${r2(x + w * thin)} ${y}`).reverse();
  return `M${left.join('L')}L${right.join('L')}Z`;
}
// A long bolt out of the sky onto the origin, in two shapes to flick between.
type Jag = readonly (readonly [number, number, number])[];
const BOLT_A: Jag = [
  [16, -330, 11],
  [-4, -290, 10],
  [12, -266, 9.4],
  [-12, -214, 8.6],
  [6, -194, 8],
  [-6, -150, 7.2],
  [12, -126, 6.6],
  [-8, -84, 5.6],
  [6, -64, 4.8],
  [-6, -34, 3.8],
  [3, -16, 3],
  [0, 0, 1.2],
];
const BOLT_B: Jag = [
  [-14, -330, 11],
  [6, -294, 10],
  [-8, -262, 9.4],
  [12, -222, 8.6],
  [-4, -190, 8],
  [9, -146, 7.2],
  [-10, -118, 6.6],
  [6, -88, 5.6],
  [-7, -58, 4.8],
  [5, -30, 3.8],
  [-3, -15, 3],
  [0, 0, 1.2],
];
const FORKS_A = 'M-12 -214L-34 -192L-38 -174L-54 -160M6 -150L28 -130L32 -110L44 -100M-8 -84L-26 -70L-28 -54M12 -266L34 -250L40 -236';
const FORKS_B = 'M12 -222L36 -204L40 -186L56 -176M-4 -190L-28 -170L-34 -150M-10 -118L-30 -104L-34 -86M6 -294L-18 -276L-26 -262';
function boltSprite(jag: Jag, forks: string): readonly Shape[] {
  const outer = band(jag, 1);
  return [
    // A column of light hanging round the bolt, and the ground lit where it lands.
    { d: ellipse(0, -165, 54, 175), fill: 'softOrange', opacity: 0.75 },
    { d: ellipse(0, -8, 80, 10), fill: 'glowGold' },
    { d: outer, stroke: 'fxOrange', width: 14, opacity: 0.3 },
    { d: forks, stroke: 'fxOrange', width: 5, opacity: 0.75 },
    { d: forks, stroke: 'fxGold', width: 2.6 },
    { d: forks, stroke: 'fxWhite', width: 1 },
    { d: outer, fill: 'fxGold', stroke: 'fxOrange', width: 2 },
    { d: band(jag, 0.42), fill: 'fxWhite' },
    { d: circle(0, -2, 26), fill: 'glowWhite' },
    { d: star(8, 30, 6), fill: 'fxWhite', stroke: 'fxGold', width: 2 },
  ];
}

// A dome of light thrown up from the ground where the bolt struck (the origin).
const DOME_BIG = 'M-110 0A110 96 0 0 1 110 0Z';
const DOME_CORE = 'M-64 0A64 60 0 0 1 64 0Z';

// The giant self is the body itself, grown: these are drawn to the body's own
// size (radius 26, origin at its centre) and scaled with it.
const MANE =
  'M-27 -22Q-26 -36 -10 -38.6Q0 -40.4 10 -38.6Q26 -36 27 -22Q33 -8 32 4L34 14L29 9L29 17L24 11L20 15L14 12L0 14L-14 12L-20 15L-24 11L-29 17L-29 9L-34 14L-32 4Q-33 -8 -27 -22Z';
const MANE_STRANDS =
  'M-27 -20Q-32 -4 -30 8M-21 -30Q-27 -8 -26 10M27 -20Q32 -4 30 8M21 -30Q27 -8 26 10M-10 -37Q-4 -39 0 -39M10 -37Q4 -39 0 -39';
const MANE_RIM = 'M10 -38.6Q26 -36 27 -22Q33 -8 32 4L34 14';
// Centre-parted locks sweeping down over the brow and hanging beside the face.
const FRINGE =
  'M0 -31.4Q-14 -33.4 -22 -24Q-28 -14 -26.4 0L-24.6 12L-22 2L-20.4 7L-19.6 -6L-15.6 -16L-12.6 -13L-10 -20L-6.6 -17.4L-3.4 -24L0 -21Z' +
  'M0 -31.4Q14 -33.4 22 -24Q28 -14 26.4 0L24.6 12L22 2L20.4 7L19.6 -6L15.6 -16L12.6 -13L10 -20L6.6 -17.4L3.4 -24L0 -21Z';
const FRINGE_LINES = 'M-6 -29Q-16 -25 -22 -6M6 -29Q16 -25 22 -6M-12 -29Q-16 -24 -15 -18M12 -29Q16 -24 15 -18';
// The lipless jaw: teeth bared from cheek to cheek, ridged lines running back into the cheeks.
const JAW = 'M-15 8.4Q0 5.6 15 8.4L14 15.4Q0 18.6 -14 15.4Z';
const JAW_TEETH = 'M-11 7.2V16.6M-7.4 6.6V17.4M-3.7 6.3V17.8M0 6.2V18M3.7 6.3V17.8M7.4 6.6V17.4M11 7.2V16.6M-14.6 12Q0 13.4 14.6 12';
const CHEEK_RIDGES = 'M-15 8.4L-20 3.6M-14 15.4L-19 19M-17 11.6L-23 11.2M15 8.4L20 3.6M14 15.4L19 19M17 11.6L23 11.2';
const ROAR_MOUTH = 'M-16 5.6Q0 2.6 16 5.6L13 22Q0 27 -13 22Z';
const ROAR_UPPER = 'M-15.4 5.6Q0 2.8 15.4 5.6L15 9.4Q0 7 -15 9.4Z';
const ROAR_LOWER = 'M-13.6 19Q0 21.4 13.6 19L13 22Q0 27 -13 22Z';
const ROAR_GAPS = 'M-11 4.4V8.6M-7 3.8V7.8M-3.5 3.4V7.4M0 3.3V7.2M3.5 3.4V7.4M7 3.8V7.8M11 4.4V8.6M-9 20.4V23.6M-4.5 21V24.8M0 21.2V25M4.5 21V24.8M9 20.4V23.6';
const ROAR_RIDGES = 'M-16 5.6L-21 0M-13 22L-18 26M-15 13L-22 12.6M16 5.6L21 0M13 22L18 26M15 13L22 12.6';

// The giant's fist, seen from the front (drawn to the size of its own hand, scaled with it): four knuckles on top, the thumb wrapped across.
const GFIST = 'M-7 -2Q-7.4 -6.6 -4.6 -6.8Q-3.4 -8 -1.6 -7Q-0.4 -8.2 1.2 -7.2Q2.6 -8.2 4.2 -6.8Q7.2 -6.8 7.4 -3V2.6Q7.4 7.4 2.6 7.4H-2.8Q-7.4 7.4 -7.2 2.6Z';
const GFIST_SHADE = 'M7.4 -3V2.6Q7.4 7.4 2.6 7.4H-2.8Q-7.4 7.4 -7.2 2.6L-7.1 1Q-3 5 2 4.4Q6 3.6 7.4 -3Z';
const GFIST_LINES = 'M-3.1 -6.8V-3M-0.2 -7.1V-3.2M2.7 -6.9V-3M-7 0.2Q-1.4 -2.2 4.8 0.2Q6 2.6 3.4 3.4Q-1.8 2.4 -6.8 3.8';
const GFIST_LIGHT = 'M-5.6 -4.6Q-5 -6.2 -3.4 -6.2M-0.4 -6.4Q0.6 -7 1.8 -6.4';

// A few houses with steep tiled roofs, standing on the ground (the origin), windows lit.
const WALLS = 'M-34 0V-22H-12V0Z' + 'M-9 0V-30H9V0Z' + 'M12 0V-18H34V0Z';
const ROOFS = 'M-37 -21L-23 -38L-9 -21Z' + 'M-12 -29L0 -50L12 -29Z' + 'M9 -17L23 -32L37 -17Z';
const CHIMNEY = 'M4 -44V-52H8.6V-37Z';
const TIMBER = 'M-34 -11H-12M-23 -22V-11M-9 -15H9M12 -9H34M28 -18V-9';
const WINDOWS = 'M-30 -18H-26V-14H-30Z' + 'M-19 -18H-15V-14H-19Z' + 'M-3 -26H3V-20H-3Z' + 'M-4 -11H4V-5H-4Z' + 'M16 -15H20V-11H16Z';
const DOORS = 'M-26 0V-7Q-23 -10 -20 -7V0Z' + 'M25 0V-6Q27.6 -8.6 30 -6V0Z';
const WALL_SHADE = 'M-18 0V-22H-12V0Z' + 'M3 0V-30H9V0Z' + 'M28 0V-18H34V0Z';
const ROOF_SHADE = 'M-23 -38L-9 -21H-23Z' + 'M0 -50L12 -29H0Z' + 'M23 -32L37 -17H23Z';

// A bank of storm cloud, its lower edge billowing (the origin is the middle of that edge).
// The rolling lower edge drawn crisp in the middle and faint towards its ends, so the bank has no hard ends.
const STORM_EDGE_MID = 'M-122 2Q-102 16 -82 4Q-62 18 -42 6Q-22 20 -2 6Q20 20 40 6Q62 20 82 6Q104 18 122 4';
const STORM_EDGE_OUT = 'M-200 -2Q-182 12 -162 0Q-142 14 -122 2M122 4Q144 16 160 2Q180 14 196 0';
const STORM_FOLDS = 'M-180 -14Q-160 -26 -140 -14M-90 -10Q-70 -24 -50 -10M10 -10Q30 -24 50 -10M100 -14Q120 -26 140 -14M-40 -30Q-20 -42 0 -30M60 -34Q80 -46 100 -34';
const STORM_EDGE = 'M-230 -6Q-216 8 -200 -2Q-182 12 -162 0Q-142 14 -122 2Q-102 16 -82 4Q-62 18 -42 6Q-22 20 -2 6Q20 20 40 6Q62 20 82 6Q104 18 122 4Q144 16 160 2Q180 14 196 0Q214 8 230 -6';

// ── the salute ───────────────────────────────────────────────────────────────

/** A smooth path through points: each corner rounded off through the midpoints. */
function smooth(points: readonly (readonly [number, number])[]): string {
  let d = '';
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i]!;
    if (i === 0) d += `M${r2(x)} ${r2(y)}`;
    else if (i === points.length - 1) d += `L${r2(x)} ${r2(y)}`;
    else {
      const [nx, ny] = points[i + 1]!;
      d += `Q${r2(x)} ${r2(y)} ${r2((x + nx) / 2)} ${r2((y + ny) / 2)}`;
    }
  }
  return d;
}
/**
 * A hooded cloak worn on its back, blown out to our left by a wind from the
 * right: pinned at the shoulders, the hood bunched behind its neck, the long
 * tail rippling. `phase` moves the ripples along it; `reach` is how far it flies.
 */
function cloakSprite(phase: number, reach: number, wave = 1): readonly Shape[] {
  const tipY = lerpN(18, -4 + 5 * Math.sin(phase), wave);
  const lower: [number, number][] = [];
  const upper: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    lower.push([-24 - (reach - 24) * t, 24 + (tipY + 12 - 24) * t + 8 * wave * Math.sin(phase + 3 * Math.PI * t) * t]);
    upper.push([-22 - (reach - 22) * t, -16 + (tipY - 8 + 16) * t + 6.5 * wave * Math.sin(phase + 3 * Math.PI * t + 0.7) * t]);
  }
  const tip: [number, number] = [-reach - 2, tipY + 2 + 4 * wave * Math.sin(phase + 1.2)];
  const outline: [number, number][] = [[21, -15], [27, 2], [25, 18], [18, 28], [0, 29], ...lower, tip, ...upper.slice().reverse(), [-22, -16], [0, -24], [21, -15]];
  const body = smooth(outline) + 'Z';
  // The underside showing along the lower edge where the cloth turns over.
  const under: [number, number][] = [...lower.slice(3), tip, ...lower.slice(3).reverse().map(([x, y]): [number, number] => [x + 2, y - 6])];
  const folds: string[] = [];
  const ridges: string[] = [];
  for (const k of [0.25, 0.5, 0.75]) {
    const from = [-20, -12 + 32 * k];
    const a = upper[7]!;
    const b = lower[7]!;
    const cy = lerpN(-10, 20, k) + 4 * Math.sin(phase + k * 4);
    folds.push(`M${from[0]} ${r2(from[1]!)}Q${r2(-reach * 0.5)} ${r2(cy)} ${r2(lerpN(a[0], b[0], k))} ${r2(lerpN(a[1], b[1], k))}`);
    // The lit crest of each fold, just above its shadowed trough.
    ridges.push(`M${from[0]! - 2} ${r2(from[1]! - 4)}Q${r2(-reach * 0.5)} ${r2(cy - 5)} ${r2(lerpN(a[0], b[0], k) + 1)} ${r2(lerpN(a[1], b[1], k) - 4)}`);
  }
  // The hem: a turned-back band of darker cloth along the lower edge and round the tip, a stitched line inside it.
  const hemLine = smooth([...lower.slice(1), tip].map(([x, y]): [number, number] => [x + 0.6, y - 1.6]));
  const stitch = smooth([...lower.slice(1), tip].map(([x, y]): [number, number] => [x + 1, y - 3.2]));
  return [
    { d: body, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: body, fill: 'fxBlack', opacity: 0.22 },
    { d: smooth(under) + 'Z', fill: 'fxBlack', opacity: 0.35 },
    { d: folds.join(''), stroke: 'fxBlack', width: 4.2, opacity: 0.28 },
    { d: folds.join(''), stroke: 'fxBlack', width: 1.4, opacity: 0.5 },
    { d: ridges.join(''), stroke: 'paper', width: 1.2, opacity: 0.18 },
    { d: hemLine, stroke: 'fxBlack', width: 5, opacity: 0.45 },
    { d: stitch, stroke: 'paper', width: 0.9, opacity: 0.45 },
    { d: smooth(upper.slice(1, 6)), stroke: 'paper', width: 1.4, opacity: 0.3 },
    // The hood, down, bunched behind its neck and tugged out to the side by the wind.
    { d: HOOD, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: HOOD, fill: 'fxBlack', opacity: 0.3 },
    { d: HOOD_LINES, stroke: 'fxBlack', width: 1.4, opacity: 0.5 },
  ];
}
const lerpN = (a: number, b: number, t: number): number => a + (b - a) * t;
// The hood, down, bunched behind the nape: a soft lump showing past its head on the windward-away side.
const HOOD = 'M-4 -21Q-18 -33 -32 -26Q-42 -18 -39 -6Q-36 2 -28 0Q-33 -9 -27 -16Q-18 -22 -4 -15Z';
const HOOD_LINES = 'M-30 -22Q-37 -14 -35 -4M-20 -27Q-28 -26 -32 -19';
// The front edges of the cloak, laid over its shoulders and falling down its sides.
const CLOAK_EDGE_L = 'M-21 -14Q-27.6 -4 -27.4 7Q-27 18 -22.6 25L-19.8 23.4Q-23.4 15 -23.6 6Q-23.6 -4 -18.4 -11.6Z';
const CLOAK_EDGE_R = 'M21 -14Q27.6 -4 27.4 7Q27 18 22.6 25L19.8 23.4Q23.4 15 23.6 6Q23.6 -4 18.4 -11.6Z';
// A fellow recruit in the rank: a small round soldier in a cloak.
const TROOP_CLOAK = 'M18 -14Q30 8 20 27L-20 27Q-44 22 -60 8Q-50 5 -54 -4Q-38 -10 -18 -14Q0 -20 18 -14Z';
const TROOP_FOLDS = 'M-20 -8Q-36 -2 -50 2M-18 6Q-34 12 -46 14';
function trooper(saluting: boolean): readonly Shape[] {
  return [
    { d: TROOP_CLOAK, fill: 'fxGreen', stroke: 'outline', width: 2.4 },
    { d: TROOP_CLOAK, fill: 'fxBlack', opacity: 0.35 },
    { d: TROOP_FOLDS, stroke: 'fxBlack', width: 2, opacity: 0.4 },
    { d: HOOD, fill: 'fxGreen', stroke: 'outline', width: 2.4 },
    { d: HOOD, fill: 'fxBlack', opacity: 0.3 },
    { d: circle(0, 0, 26), fill: 'shade', stroke: 'outline', width: 2.4 },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-10.4 -8V3M10.4 -8V3', stroke: 'eye', width: 7.4 },
    { d: CLOAK_EDGE_L + CLOAK_EDGE_R, fill: 'fxGreen', stroke: 'outline', width: 2 },
    saluting
      ? { d: 'M5 9Q5 5 9 5H16Q20 5 20 9V16Q20 20 16 20H9Q5 20 5 16Z', fill: 'body', stroke: 'outline', width: 2.4 }
      : { d: circle(-27, 15, 6) + circle(27, 15, 6), fill: 'body', stroke: 'outline', width: 2.4 },
  ];
}
const FEATHER = 'M0 -11Q6 -5 4 5Q2 9 0 11Q-2 9 -4 5Q-6 -5 0 -11Z';
const FEATHER_LINES = 'M0 -10V14M0 -4L3.4 -6.4M0 0L-3.6 -2.6M0 4L3.4 2M0 -7L-2.8 -8.8';

// ── the potato in the ranks ──────────────────────────────────────────────────
const TUBER = 'M-10 -1Q-11 -8 -4 -9Q3 -11 8 -7Q12 -2 10 4Q7 10 -1 9Q-9 8 -10 -1Z';
const TUBER_BIT = 'M-6 -8.6Q3 -11 8 -7Q12 -2 10 4Q7 10 -1 9Q-6 8.6 -8 5Q-4 4.6 -4.6 1.4Q-1.4 0.8 -2.6 -2.4Q0 -4.4 -2.4 -6.4Q-4 -6.6 -6 -8.6Z';
const TUBER_HALF = 'M-1 -9.6Q4 -10.4 8 -7Q12 -2 10 4Q7 10 -1 9Q-3 6 -1 4Q-4 1 -1 -1Q-4 -4 -1 -6Q-3 -8 -1 -9.6Z';
const TUBER_EYES = circle(5, -4, 0.9) + circle(6, 4, 0.8) + circle(1, 6, 0.7);
const TUBER_FLUFF = 'M-3 -6L-1 -2.4L2.4 -3.4L0.4 0L3.4 2L-0.4 1.6L-1 5L-2.4 1.4L-5.4 2.4L-3.4 -0.4L-5.8 -3L-2.2 -2.4Z';
// A square head on a thick neck and great broad shoulders, looming in silhouette.
const LOOM = 'M-74 70Q-76 30 -40 20Q-30 17 -25 12Q-31 4 -30 -8Q-32 -20 -26 -22H26Q32 -20 30 -8Q31 4 25 12Q30 17 40 20Q76 30 74 70Z';
// A peaked service cap pulled low over the brow, a badge on its band.
const LOOM_CAP = 'M-29 -21Q-34 -40 -8 -44Q16 -46 32 -36Q34 -28 29 -21Z' + 'M-34 -21Q0 -27 33 -21Q37 -15 28 -13Q0 -17 -28 -13Q-38 -14 -34 -21Z';
const LOOM_CAP_LINES = 'M-28 -25Q0 -30 30 -25M-40 20Q-50 24 -56 34M40 20Q50 24 56 34M-20 40Q-30 50 -26 66M20 40Q30 50 26 66';
const LOOM_EYES = 'M-19 -4L-6 0L-7 3L-18 0Z' + 'M19 -4L6 0L7 3L18 0Z';
// The fence along the far edge of the parade ground: posts dense in the middle, thinning out to nothing.
let FENCE_POSTS = '';
let FENCE_FAR = '';
for (let x = -182; x <= 182; x += 14) {
  if (Math.abs(x) <= 112) FENCE_POSTS += `M${x} 0.6V-7.4`;
  else FENCE_FAR += `M${x} 0.6V-7.4`;
}
const SUN_BANDS = 'M-20 6H20M-18 12H18M-14 17H14';

// ── the hollow armour ────────────────────────────────────────────────────────
// It stands on the ledge (y 26) and reaches far above where the small one's head would be.
const PLUME = 'M-2 -72Q-16 -82 -28 -72Q-36 -64 -40 -46L-35 -51L-34 -42L-30 -49L-27 -40L-25 -50Q-22 -60 -14 -64Q-7 -67 -2 -66Z';
const PLUME_STRANDS = 'M-8 -70Q-22 -72 -30 -56M-12 -66Q-24 -64 -28 -50';
const LEGS =
  'M-19 0H-5V20H-3Q-3 26 -5 26H-23Q-25 26 -24 21L-19 18Z' +
  'M19 0H5V20H3Q3 26 5 26H23Q25 26 24 21L19 18Z' +
  'M-22 -8H22V-1H-22Z';
const LOINCLOTH = 'M-9 -2H9L11 18Q0 21.4 -11 18Z';
const TORSO = 'M-24 -46Q-34 -30 -24 -8H24Q34 -30 24 -46Q12 -50 0 -50Q-12 -50 -24 -46Z';
const DOOR = 'M-13 -40H13V-15H-13Z';
const DOOR_LINES = DOOR + circle(-10, -37, 0.9) + circle(10, -37, 0.9) + circle(-10, -18, 0.9) + circle(10, -18, 0.9) + 'M0 -48V-41M-28 -24Q-22 -18 -16 -14';
const DOOR_OPEN = 'M13 -40L24 -45V-10L13 -15Z';
const HELM_AND_SHOULDERS =
  // Helmet: a domed head with a mask, a spike on its crown.
  'M-13 -50V-62Q-13 -74 0 -74Q13 -74 13 -62V-50Q13 -46 9 -46H-9Q-13 -46 -13 -50Z' +
  'M-2.6 -73L0 -86L2.6 -73Z' +
  // Two great round shoulder guards, a spike on one.
  circle(-31, -42, 11) +
  circle(31, -42, 11) +
  'M34 -51L44 -62L40 -48Z';
const VISOR = 'M-10 -64H10V-60H2V-50H-2V-60H-10Z';

// One arm, hung from the shoulder (the origin), reaching down along +y.
const ARM = 'M-5 0H5V24H-5Z';
const GAUNTLET = 'M-6.4 23Q-7.4 34 0 34Q7.4 34 6.4 23Z';

// ── the kitten ───────────────────────────────────────────────────────────────
const KIT_EARS = 'M-6.4 -3L-6 -11L-1.6 -6Z' + 'M6.4 -3L6 -11L1.6 -6Z';
const KIT_HEAD = ellipse(0, -2, 7.4, 6);
const KIT_STRIPES = 'M-2 -7.6V-5M0 -8V-5.2M2 -7.6V-5M-7 -1H-5M7 -1H5';
const KIT_EYES = ellipse(-2.8, -2, 1.5, 1.9) + ellipse(2.8, -2, 1.5, 1.9);
const KIT_FACE = 'M-1.2 1.2Q-0.6 2.4 0 1.4Q0.6 2.4 1.2 1.2M-0.6 0.4H0.6';
const KIT_GLINT = circle(-2.3, -2.7, 0.55) + circle(3.3, -2.7, 0.55);
const KIT_BODY = 'M-7 4Q-9 14 -4 15H4Q9 14 7 4Z';
const KIT_TAIL = 'M6 13Q13 12 12 4Q11.4 1 13.4 -1';
const KIT_PAWS_LOW = ellipse(-3.4, 14.6, 2.4, 1.6) + ellipse(3.4, 14.6, 2.4, 1.6);
const KIT_PAW_UP = ellipse(-3.4, 14.6, 2.4, 1.6) + ellipse(15, -9, 2.4, 2.8);
// The kitten's foreleg stretched right up to a cheek.
const KIT_REACH = 'M5 5Q12 1 14.6 -6.6';

// ── the short fuse ───────────────────────────────────────────────────────────
// A tag hung over its head, the word written on it by hand, an arrow pointing down at it.
const TAG = 'M-17 -9Q-17 -12 -14 -12H14Q17 -12 17 -9V7Q17 10 14 10H-14Q-17 10 -17 7Z';
const TAG_WORD =
  // A small word, written by hand.
  'M-12 -5.4H-3.6M-7.4 -8.6Q-8.4 -3 -9.4 0.6Q-6 -1.6 -3.4 0Q-1.4 2 -3.6 4.6Q-6 6 -8.6 5' +
  'M1 -5Q3.4 -6 3.4 -4Q1.4 1.6 4.4 4.6Q8.4 6.4 9.4 0.6Q9.6 -2.4 9.4 -5.4M9.6 -2.6Q11.4 -0.6 12.4 1.6' +
  'M11.4 -9L12.6 -6.8M13.8 -9.6L15 -7.4';
const TAG_ARROW = 'M0 10V24M-6 17.6L0 24.6L6 17.6';
// The huge furious face of the outburst: blank white eyes, a mouth full of fangs.
const RAGE_BROWS = 'M-23 -16L-5 -8M23 -16L5 -8';
const RAGE_EYES = 'M-21 -12L-5 -5L-6 3Q-13 6 -19 2Z' + 'M21 -12L5 -5L6 3Q13 6 19 2Z';
const RAGE_MOUTH_WIDE = 'M-17 7Q0 3 17 7Q15 25 0 27Q-15 25 -17 7Z';
const RAGE_MOUTH_SHUT = 'M-18 8Q0 5 18 8Q15 18 0 19Q-15 18 -18 8Z';
const FANGS_WIDE =
  'M-16 7.4L-13 13L-10 6L-7 13L-4 5.4L-1 12.4L2 5.4L5 13L8 6L11 13L14 6.8L16 7.6Z' +
  'M-11 24L-8.4 19L-5.4 25.6L-2 19.6L1.4 26L4.6 19.6L7.6 25.6L10.6 19.4L12.4 23.4Z';
const FANGS_SHUT =
  'M-17 8.4L-14 13L-11 7L-8 13L-5 6.4L-2 13L1 6.4L4 13L7 6.6L10 13L13 7.2L16 13L17.6 8.4Z' +
  'M-14 16.4L-11 12.6L-8 17.6L-5 12.6L-2 18.4L1 12.6L4 18.4L7 12.6L10 17.6L13 12.8L14.6 16Z';
// A spiky shout bubble, wider than tall.
let BUBBLE = '';
for (let i = 0; i < 28; i++) {
  const a = (i / 28) * Math.PI * 2;
  const out = i % 2 === 0;
  BUBBLE += `${i === 0 ? 'M' : 'L'}${r2(Math.cos(a) * (out ? 50 : 39))} ${r2(Math.sin(a) * (out ? 28 : 19))}`;
}
BUBBLE += 'Z';
// A tall passer-by, a head and more taller than the small one: a long bean of a body in a coat, a bowler
// hat, two small hands. Its origin is the middle of its body; its feet are 34 below, its hat's crown 46 above.
const TOWNIE = ellipse(0, 0, 17, 34);
const TOWNIE_SHADE = 'M8 -30Q19 -16 16.6 6Q14 26 0 34Q12 22 12.4 2Q12.6 -18 8 -30Z';
const TOWNIE_COAT = 'M-16.4 8Q-8 14 0 14Q8 14 16.4 8L15 18Q8 32 0 34Q-8 32 -15 18Z';
const TOWNIE_BUTTONS = circle(0, 19, 1.2) + circle(0, 25.6, 1.2) + 'M0 14V33';
const HAT = 'M-17 -28Q0 -34 17 -28Q18 -25 13 -25.4Q0 -28 -13 -25.4Q-18 -25 -17 -28Z' + 'M-10.6 -29.6Q-11.4 -44 0 -45.6Q11.4 -44 10.6 -29.6Q0 -32 -10.6 -29.6Z';
const HAT_BAND = 'M-10.8 -33Q0 -35.4 10.8 -33L10.7 -30Q0 -32.4 -10.7 -30Z';
const TOWNIE_HANDS = circle(-20, 9, 4.6) + circle(20, 9, 4.6);

// A tall wooden ruler standing on the ground (the origin), marked every few units.
function townie(...face: Shape[]): readonly Shape[] {
  return [
    { d: TOWNIE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: TOWNIE_SHADE, fill: 'wood', opacity: 0.45 },
    { d: TOWNIE_COAT, fill: 'fxBrown', stroke: 'outline', width: 1.6 },
    { d: TOWNIE_BUTTONS, stroke: 'outline', width: 1, fill: 'fxGold' },
    { d: 'M-11 -20Q-9 -26 -4 -28', stroke: 'paper', width: 1.6, opacity: 0.6 },
    { d: HAT, fill: 'fxBlack', stroke: 'fxGrey', width: 1.4 },
    { d: HAT_BAND, fill: 'fxRed', opacity: 0.85 },
    { d: TOWNIE_HANDS, fill: 'woodLight', stroke: 'outline', width: 1.6 },
    ...face,
  ];
}
let TICKS = '';
for (let y = -4; y >= -92; y -= 4) TICKS += `M-5 ${y}H${y % 20 === 0 ? 2 : y % 8 === 0 ? -1 : -2.6}`;

const sprites = {
  /** A long yellow-orange bolt out of the sky onto the origin, a column of light round it. Flick with p06BoltB. */
  p06BoltA: boltSprite(BOLT_A, FORKS_A),
  /** The same bolt, forking the other way. */
  p06BoltB: boltSprite(BOLT_B, FORKS_B),
  /** A dome of gold light thrown up off the ground (the origin), rays flying off it. */
  p06Dome: [
    { d: ellipse(0, -70, 200, 74), fill: 'softGold', opacity: 0.85 },
    { d: DOME_BIG, fill: 'glowGold' },
    { d: DOME_BIG.replace('Z', ''), stroke: 'fxOrange', width: 3, opacity: 0.9 },
    { d: DOME_CORE, fill: 'fxWhite', opacity: 0.92 },
    { d: ellipse(0, -4, 210, 7), fill: 'glowWhite' },
    { d: 'M-122 -8L-176 -18M-100 -54L-144 -92M100 -54L144 -92M122 -8L176 -18M-40 -100L-52 -150M40 -100L52 -150', stroke: 'fxWhite', width: 3.4, opacity: 0.9 },
  ],
  /** Ground scorched where the bolt struck (the origin): a dark patch, cracks still glowing. */
  p06Scorch: [
    { d: ellipse(0, -4, 84, 6), fill: 'softOrange', opacity: 0.55 },
    { d: ellipse(0, -1.5, 70, 4), fill: 'softBlack', opacity: 0.7 },
    { d: ellipse(0, -1, 44, 3), fill: 'fxBrown', opacity: 0.6 },
    { d: 'M-18 -0.6L-42 -2.4L-62 -1M-30 -1.6L-38 -4.4M18 -0.6L40 -2.6L64 -1M36 -2L46 -4.6M-4 -0.6L-10 -4M6 -0.6L14 -3.6', stroke: 'fxOrange', width: 2 },
    { d: 'M-18 -0.6L-42 -2.4M18 -0.6L40 -2.6', stroke: 'fxGold', width: 0.9 },
  ],
  /** A tiny crackle of gold lightning. */
  p06Crackle: [
    { d: 'M-5 -6L1 -1.4L-2 0.6L5 6', stroke: 'fxOrange', width: 3.2 },
    { d: 'M-5 -6L1 -1.4L-2 0.6L5 6', stroke: 'fxWhite', width: 1.2 },
  ],
  /** A fist held to an open mouth, teeth sunk into its edge: the bite. */
  p06Chomp: [
    { d: ellipse(0, 0.6, 10.6, 8.6), fill: 'mouth', stroke: 'outline', width: 1.4 },
    { d: 'M-8 -5.4Q-8 -7.6 -5.6 -7.6H6Q8.6 -7.6 8.6 -5V5Q8.6 7.6 6 7.6H-5.6Q-8 7.6 -8 5.4Z', fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M-2.4 -7.6V-3.4M1.4 -7.6V-3.4M5 -7.6V-3.4', stroke: 'outline', width: 1, opacity: 0.7 },
    { d: 'M-7 -8.4L-5.4 -5L-3.6 -8.6L-1.8 -5L0 -8.6L1.8 -5L3.6 -8.6L5.4 -5L7 -8.4Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: 'M-6 8.6L-4.4 5.4L-2.6 8.8L-0.8 5.4L1 8.8L2.8 5.4L4.6 8.8L6 8.6Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: 'M-15 -10L-12 -7.6M-16.4 0H-12.6M-15 10L-12 7.6M15 -10L12 -7.6M16.4 0H12.6M15 10L12 7.6', stroke: 'outline', width: 1.3 },
  ],
  /** A bite mark on a hand: a little arc of dents, a sore pink patch. No blood. */
  biteMark: [
    { d: ellipse(0, 0, 3.4, 2.4), fill: 'fxPink', opacity: 0.6 },
    { d: 'M-3 -1Q0 1.6 3 -1M-2.4 -1.4V0M0 -0.2V1.2M2.4 -1.4V0', stroke: 'outline', width: 0.9 },
  ],
  /** The giant's long, shaggy dark mane, worn behind the body (drawn to the body's own size). */
  p06Mane: [
    { d: MANE, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: MANE, fill: 'fxBlack', opacity: 0.45 },
    { d: MANE_STRANDS, stroke: 'fxBlack', width: 1.4, opacity: 0.6 },
    { d: MANE_STRANDS, stroke: 'woodLight', width: 0.6, opacity: 0.35 },
    { d: MANE_RIM, stroke: 'fxOrange', width: 1.6, opacity: 0.7 },
  ],
  /** The mane as a black shape in the steam, edged with light. */
  p06ManeShadow: [
    { d: MANE, fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
  ],
  /** The fringe as a black shape. */
  p06FringeShadow: [{ d: FRINGE, fill: 'fxBlack' }],
  /** A line of wind blown along the ground. */
  p06Gust: [
    { d: 'M-16 -1.2Q0 -2.4 16 -0.6L16 0.6Q0 1.6 -16 1.2Z', fill: 'fxWhite', opacity: 0.85 },
  ],
  /** Its ragged fringe, worn over the brow, and the shadow it casts on the eyes. */
  p06Fringe: [
    { d: ellipse(-10.4, -4, 9.4, 7) + ellipse(10.4, -4, 9.4, 7), fill: 'softBlack', opacity: 0.8 },
    { d: FRINGE, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: FRINGE, fill: 'fxBlack', opacity: 0.4 },
    { d: FRINGE_LINES, stroke: 'fxBlack', width: 1.2, opacity: 0.6 },
    { d: 'M14 -32Q22 -30 25 -18Q28 -8 26.4 0', stroke: 'fxOrange', width: 1.4, opacity: 0.7 },
  ],
  /** A green flare where an eye opens in the dark. */
  p06EyeFlare: [
    { d: circle(0, 0, 10), fill: 'glowGreen' },
    { d: star(4, 14, 1.6), fill: 'fxWhite', stroke: 'fxGreen', width: 1 },
  ],
  /** A green glow over one eye. */
  p06EyeGlow: [
    { d: circle(0, 0, 9), fill: 'glowGreen' },
    { d: ellipse(0, 0, 1.6, 4.4), fill: 'fxWhite', opacity: 0.85 },
  ],
  /** The giant's lipless jaw, teeth bared and clenched, ridges running into its cheeks. */
  p06Jaw: [
    { d: JAW, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: JAW_TEETH, stroke: 'outline', width: 0.9 },
    { d: CHEEK_RIDGES, stroke: 'outline', width: 1.2, opacity: 0.8 },
  ],
  /** The same jaw thrown wide open in a roar. */
  p06JawRoar: [
    { d: ROAR_MOUTH, fill: 'mouth', stroke: 'outline', width: O },
    { d: ellipse(0, 18, 7, 3), fill: 'fxRed', opacity: 0.5 },
    { d: ROAR_UPPER + ROAR_LOWER, fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: ROAR_GAPS, stroke: 'outline', width: 0.8 },
    { d: ROAR_RIDGES, stroke: 'outline', width: 1.2, opacity: 0.8 },
  ],
  /** The giant's clenched fist, in its own body colour: knuckles, a wrapped thumb, a shadow side. Flip with sx for the other hand. */
  p06GiantFist: [
    { d: GFIST, fill: 'body', stroke: 'outline', width: O },
    { d: GFIST_SHADE, fill: 'shade', opacity: 0.85 },
    { d: GFIST_LINES, stroke: 'outline', width: 0.9 },
    { d: GFIST_LIGHT, stroke: 'paper', width: 0.9, opacity: 0.55 },
    { d: 'M4.2 -6.8Q7.2 -6.8 7.4 -3V2', stroke: 'fxOrange', width: 0.8, opacity: 0.55 },
  ],
  /** The same fist as a black shape in the steam. */
  p06GiantFistShadow: [{ d: GFIST, fill: 'fxBlack', stroke: 'fxGrey', width: 0.5 }],
  /** A cluster of three houses with steep tiled roofs, windows lit, standing on the origin. */
  p06Town: [
    { d: CHIMNEY, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: WALLS, fill: 'paper', stroke: 'outline', width: 1.5 },
    { d: WALL_SHADE, fill: 'fxBlack', opacity: 0.22 },
    { d: TIMBER, stroke: 'wood', width: 1.6 },
    { d: WINDOWS, fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: DOORS, fill: 'wood', stroke: 'outline', width: 1 },
    { d: ROOFS, fill: 'fxRed', stroke: 'outline', width: 1.5 },
    { d: ROOF_SHADE, fill: 'fxBlack', opacity: 0.28 },
    { d: 'M-34 -25L-23 -38M-10 -32L0 -50M12 -20L23 -32', stroke: 'fxOrange', width: 1, opacity: 0.6 },
  ],
  /** A bank of storm cloud across the top of the sky: soft dark masses, their rolling lower edge crisp. */
  p06Storm: [
    { d: ellipse(0, -80, 280, 90), fill: 'softBlack' },
    { d: circle(-190, -34, 62), fill: 'softGrey', opacity: 0.9 },
    { d: circle(-100, -24, 70), fill: 'softGrey', opacity: 0.9 },
    { d: circle(-10, -30, 66), fill: 'softGrey', opacity: 0.9 },
    { d: circle(86, -22, 70), fill: 'softGrey', opacity: 0.9 },
    { d: circle(184, -32, 64), fill: 'softGrey', opacity: 0.9 },
    { d: ellipse(0, -44, 150, 40), fill: 'softBlack', opacity: 0.7 },
    { d: STORM_EDGE_MID, stroke: 'fxGrey', width: 2.2, opacity: 0.8 },
    { d: STORM_EDGE_OUT, stroke: 'fxGrey', width: 1.8, opacity: 0.3 },
    { d: STORM_FOLDS, stroke: 'fxGrey', width: 1.6, opacity: 0.4 },
  ],
  /** The storm cloud lit from below by the bolt. */
  p06StormLit: [
    { d: ellipse(0, -6, 120, 40), fill: 'softGold' },
    { d: STORM_EDGE, stroke: 'fxGold', width: 2.6 },
  ],
  /** A soft billow of steam. */
  p06Steam: [
    { d: circle(-12, 3, 12), fill: 'softWhite' },
    { d: circle(0, -5, 15), fill: 'softWhite' },
    { d: circle(13, 2, 12), fill: 'softWhite' },
    { d: 'M-16 8Q-22 -2 -12 -6Q-8 -16 2 -15Q12 -14 13 -6Q22 -4 18 6Q10 12 0 10Q-10 13 -16 8Z', fill: 'fxWhite', opacity: 0.3 },
    { d: 'M-16 8Q-10 13 0 10Q10 12 18 6', stroke: 'fxGrey', width: 1.2, opacity: 0.55 },
  ],
  /** A thin wisp of steam: the same billow, see-through, for steam that must not hide what stands in it. */
  p06SteamThin: [
    { d: circle(-12, 3, 12), fill: 'softWhite', opacity: 0.4 },
    { d: circle(0, -5, 15), fill: 'softWhite', opacity: 0.4 },
    { d: circle(13, 2, 12), fill: 'softWhite', opacity: 0.4 },
    { d: 'M-16 8Q-10 13 0 10Q10 12 18 6', stroke: 'fxGrey', width: 1, opacity: 0.3 },
  ],
  /** The small one, popped out like a cork: eyes screwed shut, mouth open. */
  p06Popped: [
    { d: circle(0, 0, 26), fill: 'shade', stroke: 'outline', width: 1.2 },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-16 -8L-7 -3L-16 2M16 -8L7 -3L16 2', stroke: 'eye', width: 3.6 },
    { d: ellipse(0, 10, 3.4, 4), fill: 'mouth', stroke: 'outline', width: 1 },
  ],

  /** A hooded cloak worn on its back, blown out to our left. Play A to D in turn for the ripple. */
  p06CloakA: cloakSprite(0, 80),
  p06CloakB: cloakSprite(Math.PI / 2, 82),
  p06CloakC: cloakSprite(Math.PI, 79),
  p06CloakD: cloakSprite((3 * Math.PI) / 2, 77),
  /** The same cloak hanging slack, the wind dropped. */
  p06CloakSlack: cloakSprite(0.4, 34, 0.25),
  /** The cloak's front edges, worn over its shoulders and down its sides. */
  p06CloakEdge: [
    { d: CLOAK_EDGE_L + CLOAK_EDGE_R, fill: 'fxGreen', stroke: 'outline', width: 1.4 },
    { d: CLOAK_EDGE_L + CLOAK_EDGE_R, fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-24.4 -2Q-25 10 -21.6 22M24.4 -2Q25 10 21.6 22', stroke: 'fxBlack', width: 1, opacity: 0.4 },
  ],
  /** A recruit in the rank, standing at ease. */
  p06Trooper: trooper(false),
  /** A recruit in the rank, saluting: fist over its heart. */
  p06TrooperSalute: trooper(true),
  /** A fist pressed to the chest, back of the hand to us, thumb along the top. */
  saluteFist: [
    { d: 'M-6.4 -5Q-6.4 -7.4 -4 -7.4H5Q7.4 -7.4 7.4 -5V4Q7.4 7.4 4 7.4H-4Q-6.4 7.4 -6.4 4Z', fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M-2.6 -7.4V-3.4M0.8 -7.4V-3.4M4.2 -7.4V-3.4M-6.4 -1Q0 -3 7.4 -1', stroke: 'outline', width: 1, opacity: 0.7 },
  ],
  /** A white feather drifting on the wind. */
  featherWhite: [
    { d: FEATHER, fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: FEATHER_LINES, stroke: 'outline', width: 0.8, opacity: 0.6 },
  ],
  /** A blue feather drifting on the wind. */
  featherBlue: [
    { d: FEATHER, fill: 'fxBlue', stroke: 'outline', width: 1.1 },
    { d: FEATHER_LINES, stroke: 'fxWhite', width: 0.8, opacity: 0.7 },
  ],

  /** A steamed potato, split on top, fluffy inside. */
  tuber: [
    { d: TUBER, fill: 'woodLight', stroke: 'outline', width: O },
    { d: TUBER_FLUFF, fill: 'fxGold', stroke: 'wood', width: 0.8 },
    { d: TUBER_EYES, fill: 'wood' },
    { d: 'M-8 -2Q-7.6 -6.4 -3.6 -7.4', stroke: 'paper', width: 1.2, opacity: 0.7 },
  ],
  /** The same with a bite out of the side nearest its mouth. */
  tuberBit: [
    { d: TUBER_BIT, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-7 4.4Q-4.4 4 -4.2 1.2Q-1.2 0.6 -2.2 -2.4Q0 -4.2 -2.2 -6', stroke: 'fxGold', width: 1.6 },
    { d: TUBER_EYES, fill: 'wood' },
  ],
  /** The bigger piece, kept: broken down one side, fluffy where it broke. */
  tuberBig: [
    { d: TUBER_HALF, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-0.4 -9Q-2.4 -7.6 -0.6 -6Q-3 -3.6 -0.4 -1Q-3 1 -0.4 4Q-2.4 6 -0.4 8.4', stroke: 'fxGold', width: 2 },
    { d: TUBER_EYES, fill: 'wood' },
  ],
  /** A very small "half". */
  tuberCrumb: [
    { d: 'M-2.6 0.6Q-3 -2.4 0 -2.6Q2.8 -2.4 2.6 0.6Q2 2.8 0 2.6Q-2.2 2.6 -2.6 0.6Z', fill: 'woodLight', stroke: 'outline', width: 1.1 },
    { d: 'M-1 -0.6L0.6 0.6', stroke: 'fxGold', width: 1.2 },
  ],
  /** A huge instructor in silhouette, looming: bald head, great shoulders, glaring eyes. */
  drillShade: [
    { d: LOOM, fill: 'fxBlack', opacity: 0.9 },
    { d: LOOM, stroke: 'fxGrey', width: 1.8, opacity: 0.85 },
    { d: LOOM_CAP_LINES, stroke: 'fxGrey', width: 1.6, opacity: 0.5 },
    { d: LOOM_CAP, fill: 'fxBlack', stroke: 'fxGrey', width: 1.8 },
    { d: 'M-22 -38Q-6 -44 14 -42', stroke: 'fxGrey', width: 2, opacity: 0.6 },
    { d: circle(0, -32, 3.4), fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: LOOM_EYES, fill: 'fxWhite' },
    { d: 'M-22 -9L-5 -4M22 -9L5 -4', stroke: 'fxGrey', width: 2.2 },
  ],
  /** The evening sky glowing above a far horizon (the origin is the horizon's middle). */
  p06DuskSky: [
    { d: ellipse(0, -30, 190, 50), fill: 'softOrange', opacity: 0.75 },
    { d: ellipse(0, -6, 120, 20), fill: 'softGold', opacity: 0.8 },
  ],
  /** The parade ground at dusk, from the horizon (the origin) down: a far fence along its edge, long furrows. */
  p06DuskGround: [
    // A soft band of lit earth between the horizon and the ground line (20 below it), fading out at every edge.
    { d: ellipse(0, 10, 190, 12), fill: 'softBrown', opacity: 0.8 },
    { d: ellipse(0, 1, 170, 3.4), fill: 'softOrange' },
    { d: FENCE_FAR, stroke: 'outline', width: 2, opacity: 0.3 },
    { d: FENCE_POSTS, stroke: 'outline', width: 2.2, opacity: 0.75 },
    { d: 'M-112 -5Q0 -6.4 112 -5M-112 -2.4Q0 -3.4 112 -2.4', stroke: 'outline', width: 1.2, opacity: 0.65 },
    { d: 'M-182 -5Q-150 -5.4 -112 -5M112 -5Q150 -5.4 182 -5', stroke: 'outline', width: 1, opacity: 0.25 },
    { d: 'M-110 16L-50 4M-30 18L-10 4M40 18L20 4M120 16L60 4', stroke: 'fxBlack', width: 1.2, opacity: 0.18 },
  ],
  /** The sun going down: a red-orange disc banded across its lower half. */
  sunsetSun: [
    { d: circle(0, 0, 30), fill: 'fxOrange', opacity: 0.25 },
    { d: circle(0, 0, 22), fill: 'fxOrange', stroke: 'fxRed', width: 1.6 },
    { d: 'M-22 0A22 22 0 0 0 22 0Z', fill: 'fxRed', opacity: 0.45 },
    { d: SUN_BANDS, stroke: 'fxGold', width: 2, opacity: 0.8 },
  ],

  /** A great hollow suit of armour, standing on the ledge: plumed, spiked, a door in its chest. */
  armourSuit: [
    { d: PLUME + PLUME_STRANDS, fill: 'fxWhite', stroke: 'outline', width: 1.4 },
    { d: LEGS, fill: 'metalShade', stroke: 'outline', width: O },
    { d: LOINCLOTH, fill: 'fxBrown', stroke: 'outline', width: 1.4 },
    { d: TORSO, fill: 'metal', stroke: 'outline', width: O },
    { d: DOOR_LINES, stroke: 'metalShade', width: 1.3 },
    { d: HELM_AND_SHOULDERS, fill: 'metal', stroke: 'outline', width: O },
    { d: VISOR, fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: 'M-9 -70Q-4 -73 2 -72M-36 -48Q-33 -51 -28 -51M24 -44Q26 -34 22 -20', stroke: 'fxWhite', width: 1.3, opacity: 0.55 },
  ],
  /** The same with its chest door swung open on a dark, hollow inside. */
  armourSuitOpen: [
    { d: PLUME + PLUME_STRANDS, fill: 'fxWhite', stroke: 'outline', width: 1.4 },
    { d: LEGS, fill: 'metalShade', stroke: 'outline', width: O },
    { d: LOINCLOTH, fill: 'fxBrown', stroke: 'outline', width: 1.4 },
    { d: TORSO, fill: 'metal', stroke: 'outline', width: O },
    { d: DOOR, fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: DOOR_OPEN, fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: HELM_AND_SHOULDERS, fill: 'metal', stroke: 'outline', width: O },
    { d: VISOR, fill: 'fxBlack', stroke: 'outline', width: 1 },
  ],
  /** One armoured arm, hung from the shoulder (the origin) and reaching down. */
  armourArm: [
    { d: ARM, fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-5 11H5', stroke: 'metalShade', width: 2.6 },
    { d: GAUNTLET, fill: 'metalShade', stroke: 'outline', width: O },
  ],
  /** Two glowing points of light in a dark visor. */
  armourEyes: [
    { d: circle(-5, 0, 6), fill: 'glowRed', opacity: 0.8 },
    { d: circle(5, 0, 6), fill: 'glowRed', opacity: 0.8 },
    { d: circle(-5, 0, 3) + circle(5, 0, 3), fill: 'fxRed', opacity: 0.6 },
    { d: circle(-5, 0, 1.5) + circle(5, 0, 1.5), fill: 'fxWhite' },
  ],
  /** Embarrassed lines on a helmet's cheeks. */
  armourBlush: [{ d: 'M-12 -2L-9 1M-9 -2.6L-6 0.4M12 -2L9 1M9 -2.6L6 0.4', stroke: 'fxPink', width: 1.4 }],
  /** A ginger kitten peeking over an edge (the origin), paws hooked on it. */
  kittenPeek: [
    { d: KIT_EARS, fill: 'fxOrange', stroke: 'outline', width: 1.1 },
    { d: KIT_HEAD, fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    { d: KIT_STRIPES, stroke: 'fxBrown', width: 1 },
    { d: KIT_EYES, fill: 'outline' },
    { d: KIT_GLINT, fill: 'fxWhite' },
    { d: KIT_FACE, stroke: 'outline', width: 0.7 },
    { d: ellipse(-4, 4.6, 2.4, 1.6) + ellipse(4, 4.6, 2.4, 1.6), fill: 'fxOrange', stroke: 'outline', width: 1 },
  ],
  /** The kitten sitting, held. */
  kittenHeld: [
    { d: KIT_TAIL, stroke: 'outline', width: 3.6 },
    { d: KIT_TAIL, stroke: 'fxOrange', width: 2 },
    { d: KIT_BODY + KIT_EARS + KIT_HEAD, fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    { d: KIT_STRIPES + 'M-6 8H-3M6 8H3', stroke: 'fxBrown', width: 1 },
    { d: KIT_EYES, fill: 'outline' },
    { d: KIT_GLINT, fill: 'fxWhite' },
    { d: KIT_FACE, stroke: 'outline', width: 0.7 },
    { d: KIT_PAWS_LOW, fill: 'fxOrange', stroke: 'outline', width: 1 },
  ],
  /** The kitten reaching up with one paw to pat a face. */
  kittenPat: [
    { d: KIT_TAIL, stroke: 'outline', width: 3.6 },
    { d: KIT_TAIL, stroke: 'fxOrange', width: 2 },
    { d: KIT_BODY + KIT_EARS + KIT_HEAD, fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    { d: KIT_STRIPES, stroke: 'fxBrown', width: 1 },
    { d: ellipse(-2.8, -2, 1.6, 0.6) + ellipse(2.8, -2, 1.6, 0.6), fill: 'outline' },
    { d: KIT_FACE, stroke: 'outline', width: 0.7 },
    { d: KIT_REACH, stroke: 'outline', width: 4.6 },
    { d: KIT_REACH, stroke: 'fxOrange', width: 2.6 },
    { d: KIT_PAW_UP, fill: 'fxOrange', stroke: 'outline', width: 1 },
  ],

  /** A tag with a small word written on it, an arrow pointing down from it. */
  shrimpTag: [
    { d: TAG_ARROW, stroke: 'outline', width: 4.6 },
    { d: TAG_ARROW, stroke: 'fxRed', width: 2.4 },
    { d: TAG, fill: 'paper', stroke: 'outline', width: O },
    { d: TAG_WORD, stroke: 'outline', width: 1.7 },
  ],
  /** The huge furious face of an outburst, mouth wide open on its fangs. */
  rageFace: [
    { d: RAGE_EYES, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: RAGE_BROWS, stroke: 'outline', width: 3.4 },
    { d: RAGE_MOUTH_WIDE, fill: 'mouth', stroke: 'outline', width: O },
    { d: 'M-8 22Q0 17 8 22Q4 26 0 26Q-4 26 -8 22Z', fill: 'fxPink', opacity: 0.9 },
    { d: FANGS_WIDE, fill: 'fxWhite', stroke: 'outline', width: 1 },
  ],
  /** The same, teeth gnashed together. */
  rageFaceShut: [
    { d: RAGE_EYES, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: RAGE_BROWS, stroke: 'outline', width: 3.4 },
    { d: RAGE_MOUTH_SHUT, fill: 'mouth', stroke: 'outline', width: O },
    { d: FANGS_SHUT, fill: 'fxWhite', stroke: 'outline', width: 1 },
  ],
  /** A spiky shout bubble, for a yell. */
  rageBubble: [
    { d: BUBBLE, fill: 'paper', stroke: 'outline', width: O },
    { d: BUBBLE, stroke: 'fxRed', width: 1, opacity: 0.5 },
  ],
  /** A tall passer-by in a coat and a bowler hat, snickering behind its hand, eyes creased. */
  p06TownieGrin: townie(
    { d: 'M-11 -13Q-7.4 -17.6 -3.6 -13M3.6 -13Q7.4 -17.6 11 -13', stroke: 'outline', width: 2.2 },
    { d: 'M-8 -4Q-1 2.4 6 -3', stroke: 'outline', width: 1.8 },
    { d: circle(7, -1, 4.8), fill: 'woodLight', stroke: 'outline', width: 1.6 },
  ),
  /** The same passer-by, swung round and dizzy: crossed eyes, mouth open in a wail. */
  p06TownieDizzy: townie(
    { d: 'M-11 -16L-4 -9M-4 -16L-11 -9M4 -16L11 -9M11 -16L4 -9', stroke: 'outline', width: 2 },
    { d: ellipse(0, 0, 4.6, 5.6), fill: 'mouth', stroke: 'outline', width: 1.4 },
  ),
  /** A tall wooden ruler standing on the ground (the origin). */
  heightRuler: [
    { d: 'M-5 0V-96H5V0Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: TICKS, stroke: 'outline', width: 0.9 },
    { d: 'M3 -94V-2', stroke: 'wood', width: 1.4, opacity: 0.7 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_06: Record<keyof typeof sprites, readonly Shape[]> = sprites;
