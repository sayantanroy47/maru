/**
 * Sprite pack for the superpowers in ../../superpowers/harpoons-and-cocoons.ts: soldiers in green cloaks with gas gear,
 * forearm spear launchers, towering plated and hairy giants, a crystal
 * cocoon, and a great stone wall with a gate.
 *
 * Every name here starts with `p35`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { circle, ellipse, noise, r2, spritePack, star } from '../../shape-kit';
import type { Shape } from '../../shapes';

// ── the soldier's kit ────────────────────────────────────────────────────────

// Gas canisters and blade boxes at each hip, peeking out past the body's sides.
const CAN = 'M-37 2H-19V10.4H-37Q-41.4 10.4 -41.4 6.2Q-41.4 2 -37 2Z' + 'M37 2H19V10.4H37Q41.4 10.4 41.4 6.2Q41.4 2 37 2Z';
const CAN_SHADE = 'M-37 7H-19V10.4H-37Q-41 10.4 -41.3 7Z' + 'M37 7H19V10.4H37Q41 10.4 41.3 7Z';
const BOX = 'M-42 12.4H-18V21.6H-39Q-42.6 21.6 -42.6 18Z' + 'M42 12.4H18V21.6H39Q42.6 21.6 42.6 18Z';
const BOX_LINES = 'M-40 15.4H-22M-40 18.4H-22M40 15.4H22M40 18.4H22';
const CAN_BANDS = 'M-33 2V10.4M-26 2V10.4M33 2V10.4M26 2V10.4';

// A launcher tube strapped along the forearm: the hand is the origin, the tube runs along +x.
const TUBE = 'M-6 -3.6H31V3.6H-6Q-8.4 3.6 -8.4 0Q-8.4 -3.6 -6 -3.6Z';
const TUBE_SHADE = 'M-7.6 1H31V3.6H-6Q-8 3.6 -7.6 1Z';
const MUZZLE = 'M29 -4.8H34.4V4.8H29Z';
const LOADED_HEAD = 'M34 -2.6L44 0L34 2.6Z';
const STRAPS = 'M-2 -4.6V4.6M4 -4.6V4.6';

// The spear in flight or stuck: the point is the origin, the shaft runs back along -x.
const SHAFT = 'M-27 -1.5H-8V1.5H-27Z';
const HEAD = 'M-9 -3.2L0 0L-9 3.2L-7.4 0Z';
const BARBS = 'M-8.6 -3L-12.6 -5.6L-11 -2.2ZM-8.6 3L-12.6 5.6L-11 2.2Z';
const FINS = 'M-27 -1.5L-31 -5.4L-24 -1.5ZM-27 1.5L-31 5.4L-24 1.5Z';

// ── the plated giant, seen from behind ──────────────────────────────────────
// Feet at the origin, about 134 tall before scaling. Its bare nape is at (0, -104).

const AG_FLESH =
  // Thick neck and the back of the head, ears out to either side.
  'M-9 -109Q-13 -112 -12.6 -118Q-12 -131 0 -132Q12 -131 12.6 -118Q13 -112 9 -109L11 -99H-11Z' +
  'M-12 -121Q-16 -121 -15.6 -116Q-15 -112 -12 -112ZM12 -121Q16 -121 15.6 -116Q15 -112 12 -112Z' +
  // A hunched, heavy back: great sloping shoulders, narrowing to the hips.
  'M-11 -103Q-25 -101 -34 -95Q-43 -85 -37 -70Q-30 -58 -22 -50H22Q30 -58 37 -70Q43 -85 34 -95Q25 -101 11 -103Z' +
  // Legs braced apart.
  'M-21 -53Q-29 -30 -25 -5L-28 0H-7L-8 -7Q-6 -30 -1 -51Z' +
  'M1 -51Q6 -30 8 -7L7 0H28L25 -5Q29 -30 21 -53Z' +
  // Arms hanging, fists at the ends.
  'M-33 -95Q-47 -88 -48 -71Q-48 -56 -46 -43Q-49 -33 -41 -31Q-33 -31 -35 -41Q-36 -58 -32 -71Z' +
  'M33 -95Q47 -88 48 -71Q48 -56 46 -43Q49 -33 41 -31Q33 -31 35 -41Q36 -58 32 -71Z';
const AG_PLATES =
  // Two great plates over the shoulder blades, two over the small of the back, the spine bare between.
  'M-31 -92Q-17 -98 -3.4 -96L-4 -76Q-17 -73 -29 -78Q-34 -85 -31 -92Z' +
  'M3.4 -96Q17 -98 31 -92Q34 -85 29 -78Q17 -73 4 -76Z' +
  'M-29 -73Q-16 -69 -4 -71L-4 -55L-20 -55Q-26 -62 -29 -73Z' +
  'M4 -71Q16 -69 29 -73Q26 -62 20 -55L4 -55Z' +
  // The collar either side of the nape, leaving the nape itself bare.
  'M-10.6 -108L-3 -109L-3 -100L-11.6 -100Z' +
  'M3 -109L10.6 -108L11.6 -100L3 -100Z' +
  // Shoulder caps.
  'M-43 -96Q-34 -103 -23 -98L-27 -87Q-37 -85 -47 -89Z' +
  'M23 -98Q34 -103 43 -96L47 -89Q37 -85 27 -87Z' +
  // Arm plates.
  'M-47.6 -79L-35 -77L-35 -63L-47.6 -63Z' +
  'M-46.6 -59L-36 -58L-36.2 -46L-45.6 -46Z' +
  'M35 -77L47.6 -79L47.6 -63L35 -63Z' +
  'M36 -58L46.6 -59L45.6 -46L36.2 -46Z' +
  // Thighs and calves.
  'M-24 -48L-5 -48L-6 -30L-25 -30Z' +
  'M-26 -25L-8 -25L-8.4 -9L-25.4 -9Z' +
  'M5 -48L24 -48L25 -30L6 -30Z' +
  'M8 -25L26 -25L25.4 -9L8.4 -9Z' +
  // Guards behind the jaw, either side of the head.
  'M-13 -112L-9.4 -110L-10 -105L-13.4 -107Z' +
  'M13 -112L9.4 -110L10 -105L13.4 -107Z';
const AG_PLATE_SHADE =
  'M-29 -81Q-17 -77 -4 -79L-4 -76Q-17 -73 -29 -78ZM4 -79Q17 -77 29 -81L29 -78Q17 -73 4 -76Z' +
  'M-27 -60H-4V-55H-20ZM4 -60H27L20 -55H4Z' +
  'M-25 -34H-6V-30H-25ZM6 -34H25V-30H6Z' +
  'M-25.4 -13H-8.4V-9H-25.4ZM8.4 -13H25.4V-9H8.4Z';
const AG_SEAMS =
  'M-17 -96.6L-17.4 -74M17 -96.6L17.4 -74M-16 -70L-16.4 -55M16 -70L16.4 -55' +
  'M-35 -70H-47.6M35 -70H47.6M-15.6 -48L-16 -30M15.6 -48L16 -30M-17 -25V-9M17 -25V-9' +
  // The spine, a dark groove down the middle.
  'M0 -97V-55';
// Short fair hair over the back of the head, ending in a ragged line above the nape.
const AG_HAIR =
  'M-12.8 -116Q-14 -133 0 -134Q14 -133 12.8 -116Q10 -112 7 -114Q5 -110 2 -113Q0 -109 -2 -113Q-5 -110 -7 -114Q-10 -112 -12.8 -116Z';
const AG_HAIR_LINES = 'M-8 -128Q-9 -122 -7 -116M-2 -131Q-3 -122 -2 -115M4 -130Q4 -122 3 -115M9 -126Q10 -120 8 -116';
const AG_RIM = 'M-32 -94Q-41 -86 -39 -72M-47 -70Q-48 -56 -46 -45M-23 -48Q-28 -28 -25 -8M-11 -128Q-6 -133 2 -133';

// ── the blast ─────────────────────────────────────────────────────────────────

const smokeCloud = (seed: number): string => {
  // A lumpy billow: bumps of varying size round an ellipse.
  const count = 9;
  let d = '';
  for (let i = 0; i <= count; i++) {
    const a = (i / count) * Math.PI * 2;
    const rx = 24 + 6 * noise(i, seed);
    const ry = 17 + 5 * noise(i, seed + 3);
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    if (i === 0) d += `M${r2(x)} ${r2(y)}`;
    else {
      const m = (a - Math.PI / count) as number;
      const bulge = 1.32 + 0.16 * noise(i, seed + 7);
      d += `Q${r2(Math.cos(m) * rx * bulge)} ${r2(Math.sin(m) * ry * bulge)} ${r2(x)} ${r2(y)}`;
    }
  }
  return d + 'Z';
};
const SMOKE_A = smokeCloud(3);
const SMOKE_B = smokeCloud(11);


// ── the hairy giant, side on, facing left ─────────────────────────────────────
// Feet at the origin, about 140 tall. The near arm reaches down to the ground on
// the left: wrist (-88, -18), elbow (-58, -62), shoulder (-18, -104); the nape is
// behind its head at (-2, -128).

/** Tufts of fur along a line of points: a triangle poking out to the left of each step. */
function furAlong(points: readonly (readonly [number, number])[], depth: number, seed: number): string {
  let d = '';
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i]!;
    const [bx, by] = points[i + 1]!;
    const len = Math.hypot(bx - ax, by - ay) || 1;
    // The outward side is to the left of the direction of travel.
    const nx = (by - ay) / len;
    const ny = -(bx - ax) / len;
    const reach = depth * (0.6 + 0.8 * noise(i, seed));
    const mx = (ax + bx) / 2 + nx * reach - ((bx - ax) / len) * reach * 0.4;
    const my = (ay + by) / 2 + ny * reach - ((by - ay) / len) * reach * 0.4;
    d += `M${r2(ax)} ${r2(ay)}L${r2(mx)} ${r2(my)}L${r2(bx)} ${r2(by)}Z`;
  }
  return d;
}
const APE_BODY =
  'M20 0Q26 -26 33 -44Q44 -70 39 -96Q34 -116 16 -125Q6 -131 -4 -131Q-12 -141 -24 -138Q-34 -136 -37 -128' +
  'Q-43 -122 -41 -115Q-40 -108 -33 -106Q-26 -103 -24 -100Q-34 -90 -32 -70Q-30 -52 -20 -42Q-24 -24 -27 0H-7L-1 -22L5 0Z';
const APE_FAR_ARM = 'M2 -100Q-8 -66 -8 -34Q-10 -18 -2 -16Q6 -18 4 -30Q6 -62 14 -96Z';
const APE_ARM =
  'M-6 -116Q-34 -98 -56 -78Q-74 -58 -86 -34Q-96 -22 -108 -10Q-114 -4 -110 0H-88Q-84 -6 -79 -12Q-66 -32 -50 -54Q-34 -74 -16 -90Z';
const APE_LIMP_ARM = 'M-8 -114Q-30 -96 -36 -70Q-40 -46 -40 -18Q-44 -6 -40 0H-24Q-26 -10 -24 -20Q-24 -48 -18 -72Q-12 -88 -2 -100Z';
const APE_BACK_FUR = furAlong(
  [[22, -6], [27, -26], [33, -44], [40, -60], [42, -78], [40, -96], [34, -112], [24, -121], [12, -128], [0, -131], [-10, -138], [-22, -139]],
  9,
  4,
);
const APE_ARM_FUR = furAlong(
  [[-8, -116], [-20, -106], [-34, -94], [-48, -82], [-62, -68], [-76, -50], [-88, -32]],
  7,
  9,
);
const APE_FACE = 'M-36 -126Q-30 -129 -24 -127M-41 -115Q-37 -112 -33 -113M-38 -108Q-34 -106 -29 -107';
const APE_FUR_LINES =
  'M30 -60Q34 -74 33 -88M20 -100Q26 -108 28 -116M-24 -80Q-22 -66 -24 -54M8 -30Q12 -40 18 -46';
const APE_ARM_LINES = 'M-66 -52Q-60 -60 -52 -66M-80 -30Q-76 -38 -70 -44M-40 -88Q-34 -92 -28 -96';
const APE_RIM = 'M39 -96Q44 -70 33 -44M16 -125Q6 -131 -4 -131M-56 -78Q-74 -58 -86 -34';

/**
 * The same giant face down after its fall, feet at the origin, head to the left:
 * a hunched back of shaggy fur, one leg folded under it at the right, the big
 * head turned on its cheek to the viewer with its eye shut, the near arm flung
 * out along the ground past the head, its great hand open.
 */
const APE_DOWN =
  'M16 0Q24 -12 16 -22Q4 -36 -20 -42Q-56 -50 -96 -48Q-118 -46 -130 -38Q-140 -32 -140 -20L-138 0Z';
const APE_DOWN_FUR = furAlong(
  [[12, -22], [0, -32], [-18, -40], [-40, -45], [-62, -48], [-84, -49], [-106, -47], [-122, -42], [-134, -34]],
  5,
  13,
);
/** The head, lying on its cheek: brow to the left, the back of the skull up. */
const APE_DOWN_HEAD = 'M-128 -6Q-126 -30 -146 -38Q-164 -42 -175 -30Q-182 -20 -178 -8Q-174 0 -166 0H-130Z';
/** The leg folded under the rump, the sole of the foot turned up at the end. */
const APE_DOWN_LEG = 'M8 -6Q22 -24 38 -20Q50 -16 48 -6Q46 0 36 0H6Z';
/** The near arm flung out along the ground in front of the head, and the open hand. */
const APE_DOWN_ARM =
  'M-110 -2Q-140 -14 -172 -14Q-188 -14 -198 -10Q-206 -12 -210 -6Q-214 -2 -208 1H-110Z';
const APE_DOWN_SHADE =
  'M16 -6Q-40 -20 -100 -20Q-124 -20 -140 -14L-138 0H16Z' + 'M-130 -8Q-150 -14 -177 -10Q-178 -4 -166 0H-130Z' + 'M30 -6Q40 -10 48 -8Q46 0 36 0H24Z';
const APE_DOWN_LIGHT = 'M8 -30Q-20 -42 -60 -46Q-96 -48 -120 -42Q-96 -44 -60 -42Q-24 -38 8 -26Z' + 'M-138 -34Q-152 -40 -168 -34Q-152 -36 -140 -31Z';
const APE_DOWN_STRANDS =
  'M-10 -36Q-14 -30 -12 -24M-28 -40Q-32 -32 -30 -26M-48 -43Q-50 -36 -48 -30M-70 -45Q-72 -38 -70 -32' +
  'M-92 -45Q-94 -38 -92 -32M-110 -42Q-112 -36 -110 -30M-124 -36Q-126 -30 -124 -24M4 -26Q0 -20 2 -14';
const APE_DOWN_DETAIL =
  // shut eye and heavy brow on the cheek, the ear, knuckles and fingers, the toes.
  'M-174 -18Q-169 -15 -164 -18M-177 -24Q-170 -28 -160 -24' + 'M-198 -10L-201 -2M-204 -9L-207 -1M-191 -11L-194 -3' + 'M44 -14L48 -10M40 -18L46 -14';

// The spinning blur of steel: two blade-light strands wound round the line of travel (along +x).
function helixSprite(phase: number): readonly Shape[] {
  const front: string[] = [];
  const back: string[] = [];
  for (let strand = 0; strand < 2; strand++) {
    let run = '';
    let runFront: boolean | null = null;
    for (let x = -36; x <= 36.01; x += 1.5) {
      const a = (2 * Math.PI * x) / 30 + phase + strand * Math.PI;
      // The strands thin towards each end of the blur.
      const radius = 24 * Math.sqrt(Math.max(0, 1 - (x / 40) * (x / 40)));
      const y = radius * Math.sin(a);
      const isFront = Math.cos(a) > 0;
      if (runFront !== isFront) {
        if (run) (runFront ? front : back).push(run);
        run = `M${r2(x)} ${r2(y)}`;
        runFront = isFront;
      } else run += `L${r2(x)} ${r2(y)}`;
    }
    if (run) (runFront ? front : back).push(run);
  }
  return [
    { d: ellipse(0, 0, 44, 30), fill: 'softCyan', opacity: 0.45 },
    { d: back.join(''), stroke: 'fxGrey', width: 2.4, opacity: 0.6 },
    { d: ellipse(0, 0, 30, 22), fill: 'softWhite', opacity: 0.55 },
    { d: 'M-50 -30H-14M-56 30H-20M-60 -12H-40M-58 14H-38', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
    { d: front.join(''), stroke: 'fxCyan', width: 5, opacity: 0.5 },
    { d: front.join(''), stroke: 'fxWhite', width: 2.6 },
    { d: front.join(''), stroke: 'outline', width: 0.6, opacity: 0.35 },
  ];
}


// ── the crystal cocoon ───────────────────────────────────────────────────────
// Drawn lying down so it can grow: author points standing up as [across, height
// above the ground], and `up` lays them along +x. Draw it at the ground with
// rot -90 and stretch it with `sx` from 0 to 1 to raise it out of the ground.

type Pt = readonly [number, number];
const up = (points: readonly Pt[], close = true): string =>
  points.map(([x, h], i) => `${i === 0 ? 'M' : 'L'}${r2(h)} ${r2(x)}`).join('') + (close ? 'Z' : '');
const upLines = (lines: readonly (readonly Pt[])[]): string => lines.map((line) => up(line, false)).join('');

const CRYSTAL_MAIN: readonly Pt[] = [[-31, 0], [-37, 38], [-32, 68], [-16, 82], [3, 94], [21, 81], [35, 62], [37, 30], [31, 0]];
const CRYSTAL_SIDES =
  up([[-29, 0], [-52, 28], [-49, 40], [-33, 20]]) +
  up([[29, 0], [54, 34], [49, 44], [31, 18]]) +
  up([[-44, 0], [-58, 16], [-52, 20], [-38, 4]]) +
  up([[42, 0], [60, 14], [56, 20], [38, 6]]);
const CRYSTAL_LIT = up([[-31, 0], [-37, 38], [-32, 68], [-16, 82], [-15, 70], [-14, 0]]);
const CRYSTAL_SHADE = up([[15, 0], [16, 76], [21, 81], [35, 62], [37, 30], [31, 0]]);
const CRYSTAL_TOP = up([[-16, 82], [3, 94], [21, 81], [16, 76], [-15, 70]]);
const CRYSTAL_EDGES = upLines([
  [[-14, 0], [-15, 70], [-16, 82]],
  [[15, 0], [16, 76], [21, 81]],
  [[-15, 70], [16, 76]],
  [[-32, 68], [-15, 70]],
  [[35, 62], [16, 76]],
  [[3, 94], [1, 73]],
]);
const CRYSTAL_GLINTS = upLines([
  [[-28, 10], [-33, 40]],
  [[-24, 56], [-20, 64]],
  [[-10, 78], [0, 88]],
  [[-48, 30], [-40, 22]],
]);
const CRACKS_A = upLines([
  [[2, 60], [-6, 52], [-4, 44], [-12, 38]],
  [[-6, 52], [4, 46]],
]);
const CRACKS_B = upLines([
  [[2, 60], [10, 66], [8, 74], [16, 80]],
  [[-12, 38], [-22, 30], [-20, 20], [-30, 12]],
  [[4, 46], [14, 40], [22, 44], [30, 36]],
  [[10, 66], [22, 64]],
]);
const CRACKS_C = upLines([
  [[-20, 20], [-12, 10], [-14, 0]],
  [[30, 36], [28, 22], [34, 12]],
  [[16, 80], [6, 90]],
  [[-22, 30], [-34, 34], [-36, 48]],
  [[-4, 44], [-16, 58], [-26, 62]],
  [[22, 44], [26, 56]],
]);


// ── the plated charge ────────────────────────────────────────────────────────

// Plates grown over the body, in body coordinates: a brow plate over the top of
// the head, a plate on each cheek, a curved plate across the chest. The eyes stay clear.
const PLATE_BROW = 'M-20 -16Q-22 -24 -12 -25.4Q0 -27.6 12 -25.4Q22 -24 20 -16L13 -18.6Q0 -20.4 -13 -18.6Z';
const PLATE_CHEEKS = 'M-25.4 -2L-17 -1L-15.6 9L-22.6 12Q-26 6 -25.4 -2Z' + 'M25.4 -2L17 -1L15.6 9L22.6 12Q26 6 25.4 -2Z';
const PLATE_CHEST = 'M-19 15.6Q0 21 19 15.6L17 22Q0 27.4 -17 22Z';
const PLATE_SEAMS = 'M0 -27V-19.6M-7 -26.4L-7.4 -19.2M7 -26.4L7.4 -19.2M-21 3.4L-16.4 4M21 3.4L16.4 4M-6 18.6L-6.4 25M6 18.6L6.4 25';
const PLATE_SHADE = 'M-20 -16L-13 -18.6Q0 -20.4 13 -18.6L20 -16L19 -17.6Q0 -21.6 -19 -17.6Z' + 'M-22.6 12L-15.6 9L-15.8 7.4L-23.4 10.2Z' + 'M22.6 12L15.6 9L15.8 7.4L23.4 10.2Z' + 'M-17 22Q0 27.4 17 22L17.6 20.4Q0 25.6 -17.6 20.4Z';
// The great plate over the leading shoulder: a battering ram.
const PAULDRON = 'M14 -22Q30 -26 36 -10Q40 4 34 18Q30 24 22 22Q28 8 26 -4Q24 -14 14 -22Z';
const PAULDRON_RIDGES = 'M20 -20Q32 -18 34 -6M24 -12Q31 -4 31 8M27 12L33 14';

// The great wall: the gate's foot at the origin, a round tower at its left end,
// the wall running off to the right. About 230 tall.
const WALL_FACE = 'M-56 0V-214L300 -226V0Z';
const WALL_TOWER = 'M-104 0V-238Q-80 -246 -56 -238V0Z';
const WALL_CRENEL = 'M-108 -238H-52V-250H-60V-244H-70V-250H-80V-244H-90V-250H-100V-244H-108Z';
const WALL_LEDGE = 'M-56 -214L300 -226V-218L-56 -206Z';
let wallCourses = '';
for (let y = -20; y > -206; y -= 20) wallCourses += `M-56 ${y}H300`;
const WALL_COURSES = wallCourses;
let wallJoints = '';
for (let row = 0; row < 10; row++) {
  const y0 = -20 * row;
  for (let x = -40 + (row % 2) * 18; x < 300; x += 36) {
    if (Math.abs(x) < 46 && y0 > -100) continue;
    wallJoints += `M${x} ${y0}V${y0 - 20}`;
  }
}
const WALL_JOINTS = wallJoints;
const TOWER_COURSES = 'M-104 -40Q-80 -36 -56 -40M-104 -80Q-80 -76 -56 -80M-104 -120Q-80 -116 -56 -120M-104 -160Q-80 -156 -56 -160M-104 -200Q-80 -196 -56 -200';
const TOWER_SLITS = 'M-82 -150H-78V-132H-82ZM-82 -90H-78V-72H-82Z';
// The gate: a stone arch, and two heavy wooden doors with iron bands shut in it.
const GATE_ARCH = 'M-46 0V-60Q-46 -104 0 -104Q46 -104 46 -60V0H34V-60Q34 -92 0 -92Q-34 -92 -34 -60V0Z';
const GATE_ARCH_JOINTS = 'M-46 -40H-34M34 -40H46M-44 -74L-32 -68M44 -74L32 -68M-26 -98L-20 -88M26 -98L20 -88M0 -104V-92';
const GATE_DOORS = 'M-34 0V-60Q-34 -92 0 -92Q34 -92 34 -60V0Z';
const GATE_PLANKS = 'M0 -92V0M-17 -86V0M17 -86V0';
const GATE_BANDS = 'M-34 -16H34V-11H-34ZM-34 -52H34V-47H-34Z';
// The hole left behind: ragged, bigger than the gate, light coming through from beyond.
const HOLE = 'M-56 0L-54 -40L-60 -70L-44 -96L-30 -100L-20 -124L0 -116L14 -128L30 -110L48 -104L52 -80L62 -62L56 -30L60 0Z';
const HOLE_RIM = 'M-56 0L-54 -40L-60 -70L-44 -96L-30 -100L-20 -124L0 -116L14 -128L30 -110L48 -104L52 -80L62 -62L56 -30L60 0';
const HOLE_CHIPS = 'M-60 -70L-68 -66L-64 -56ZM-20 -124L-24 -134L-12 -130ZM30 -110L38 -118L42 -108ZM62 -62L70 -58L64 -48Z';
const HOLE_CRACKS = 'M-60 -70L-80 -90L-90 -120M-20 -124L-30 -150L-24 -176M14 -128L24 -160M48 -104L76 -120L90 -150M62 -62L90 -70';

const sprites = {
  // ── the soldier's kit ──────────────────────────────────────────────────────
  /** Gas canisters and blade boxes at each hip, in body coordinates. Draw it behind the body. */
  p35Gear: [
    { d: BOX, fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: BOX, fill: 'fxBlack', opacity: 0.42 },
    { d: BOX_LINES, stroke: 'fxWhite', width: 0.9, opacity: 0.4 },
    { d: CAN, fill: 'metal', stroke: 'outline', width: 1.4 },
    { d: CAN_SHADE, fill: 'metalShade', opacity: 0.85 },
    { d: CAN_BANDS, stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: 'M-36 4H-22M36 4H22', stroke: 'fxWhite', width: 1, opacity: 0.75 },
  ],
  /** A leather belt and buckle round its middle, in body coordinates. */
  p35Belt: [
    { d: 'M-21.6 15.6Q0 23.4 21.6 15.6', stroke: 'outline', width: 3.8 },
    { d: 'M-21.6 15.6Q0 23.4 21.6 15.6', stroke: 'fxBrown', width: 2.4 },
    { d: 'M-3 17.4H3V22.4H-3Z', fill: 'metal', stroke: 'outline', width: 0.9 },
  ],
  /** A spear launcher strapped to the forearm, loaded: the hand is the origin, the tube runs along +x. */
  p35Launcher: [
    { d: LOADED_HEAD, fill: 'metal', stroke: 'outline', width: 1 },
    { d: TUBE, fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: TUBE_SHADE, fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-5 -2.2H29', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: 'M9 -3.6V3.6M20 -3.6V3.6', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: MUZZLE, fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: STRAPS, stroke: 'outline', width: 3 },
    { d: STRAPS, stroke: 'fxBrown', width: 1.8 },
  ],
  /** The same launcher, fired and empty, smoke curling from the muzzle. */
  p35LauncherEmpty: [
    { d: TUBE, fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: TUBE_SHADE, fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-5 -2.2H29', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: 'M9 -3.6V3.6M20 -3.6V3.6', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: MUZZLE, fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: ellipse(34.4, 0, 1.2, 3), fill: 'fxBlack', opacity: 0.8 },
    { d: STRAPS, stroke: 'outline', width: 3 },
    { d: STRAPS, stroke: 'fxBrown', width: 1.8 },
  ],
  /** The spear: barbed head at the origin, shaft and fins back along -x. */
  p35Spear: [
    { d: FINS, fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: SHAFT, fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: 'M-26 -0.6H-9', stroke: 'fxWhite', width: 0.7, opacity: 0.6 },
    { d: 'M-22 -1.5V1.5M-17 -1.5V1.5', stroke: 'outline', width: 0.8 },
    { d: BARBS, fill: 'metal', stroke: 'outline', width: 0.8 },
    { d: HEAD, fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M-8 -1.2L-1.4 0', stroke: 'fxWhite', width: 0.7, opacity: 0.8 },
  ],
  /** Muzzle flash: a hard white star in an orange glow, pointing along +x. */
  p35Muzzle: [
    { d: ellipse(6, 0, 16, 9), fill: 'glowOrange' },
    { d: 'M-2 0L8 -7L10 -2.4L22 0L10 2.4L8 7Z', fill: 'fxGold' },
    { d: 'M0 0L8 -3.6L18 0L8 3.6Z', fill: 'fxWhite' },
  ],
  /** A wisp of grey smoke along a spear's path: one unit (50) long along +x, thin at the tail (origin). */
  p35Trail: [
    { d: 'M0 0Q20 -2.6 50 -4.6L50 4.6Q20 2.6 0 0Z', fill: 'softGrey', opacity: 0.9 },
    { d: 'M14 0Q30 -1.4 50 -2.4L50 2.4Q30 1.4 14 0Z', fill: 'softWhite', opacity: 0.8 },
  ],
  /** Cracks round where a spear bit, in a radiating star. */
  p35Crack: [
    { d: 'M0 0L-7 -5L-11 -4M0 0L-3 8L-7 11M0 0L6 6M0 0L4 -7L8 -9', stroke: 'outline', width: 1.4 },
    { d: 'M0 0L-7 -5M0 0L-3 8', stroke: 'fxWhite', width: 0.6, opacity: 0.6 },
  ],
  /** The fuse burning at the spear: a small hot spark. */
  p35Fuse: [
    { d: circle(0, 0, 7), fill: 'glowOrange' },
    { d: star(6, 4.4, 1.6), fill: 'fxGold' },
    { d: circle(0, 0, 1.4), fill: 'fxWhite' },
  ],

  // ── the plated giant ───────────────────────────────────────────────────────
  /** A towering plated giant seen from behind: feet at the origin, about 134 tall. Its bare nape is at (0, -104). */
  p35PlatedGiant: [
    { d: AG_FLESH, fill: 'fxRed', stroke: 'outline', width: 2.2 },
    { d: AG_FLESH, fill: 'fxBlack', opacity: 0.55 },
    { d: AG_HAIR, fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: AG_HAIR, fill: 'fxBrown', opacity: 0.25 },
    { d: AG_HAIR_LINES, stroke: 'fxBrown', width: 1, opacity: 0.7 },
    { d: AG_PLATES, fill: 'fxWhite', stroke: 'outline', width: 1.6 },
    { d: AG_PLATES, fill: 'fxGold', opacity: 0.3 },
    { d: AG_PLATES, fill: 'fxGrey', opacity: 0.22 },
    { d: AG_PLATE_SHADE, fill: 'fxBlack', opacity: 0.28 },
    { d: AG_SEAMS, stroke: 'outline', width: 1.1, opacity: 0.7 },
    { d: AG_RIM, stroke: 'fxWhite', width: 1.6, opacity: 0.35 },
    // The bare nape between the collar plates.
    { d: 'M-3 -109H3V-100H-3Z', fill: 'fxRed', opacity: 0.85 },
  ],
  /** A pale plate knocked off by a blast: tumble it with physics. */
  p35Plate: [
    { d: 'M-6 -4L5 -5L7 3L-5 5Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: 'M-6 -4L5 -5L7 3L-5 5Z', fill: 'fxGold', opacity: 0.3 },
    { d: 'M-5.4 2L6.6 1L7 3L-5 5Z', fill: 'fxBlack', opacity: 0.28 },
  ],

  // ── the blast ──────────────────────────────────────────────────────────────
  /** An explosion's heart: white-hot core, a ragged orange-gold fireball. Flick with `p35BlastB`. */
  p35BlastA: [
    { d: circle(0, 0, 50), fill: 'softOrange' },
    { d: star(11, 36, 22, -80), fill: 'fxRed', opacity: 0.85 },
    { d: star(11, 31, 19, -70), fill: 'fxOrange' },
    { d: circle(0, 0, 26), fill: 'glowGold' },
    { d: star(9, 19, 11, -60), fill: 'fxGold' },
    { d: circle(0, 0, 13), fill: 'glowWhite' },
    { d: circle(0, 0, 7), fill: 'fxWhite' },
  ],
  p35BlastB: [
    { d: circle(0, 0, 52), fill: 'softOrange' },
    { d: star(12, 34, 21, -95), fill: 'fxRed', opacity: 0.85 },
    { d: star(12, 30, 18, -88), fill: 'fxOrange' },
    { d: circle(0, 0, 25), fill: 'glowGold' },
    { d: star(10, 18, 10, -75), fill: 'fxGold' },
    { d: circle(0, 0, 14), fill: 'glowWhite' },
    { d: circle(0, 0, 6), fill: 'fxWhite' },
  ],
  /** A billow of dark smoke with a light edge, so it holds on the dark theme. Let it rise and swell. */
  p35Smoke: [
    { d: SMOKE_A, fill: 'fxGrey', stroke: 'fxGrey', width: 1.6 },
    { d: SMOKE_A, fill: 'fxBlack', opacity: 0.42 },
    { d: ellipse(4, 8, 22, 9), fill: 'fxBlack', opacity: 0.25 },
    { d: circle(-8, -8, 9) + circle(8, -10, 7), fill: 'fxWhite', opacity: 0.16 },
    { d: 'M-18 -6Q-12 -14 -2 -12M6 -14Q14 -16 18 -8', stroke: 'fxWhite', width: 1.4, opacity: 0.3 },
  ],
  /** A paler billow, for the smoke as it thins and the dust it raises. */
  p35SmokePale: [
    { d: SMOKE_B, fill: 'fxGrey', opacity: 0.85 },
    { d: ellipse(3, 8, 22, 9), fill: 'fxBlack', opacity: 0.12 },
    { d: circle(-7, -7, 10) + circle(9, -9, 8), fill: 'fxWhite', opacity: 0.25 },
  ],
  /** A haze of dust hanging in the air after the blasts, soft at every edge. */
  p35Haze: [
    { d: ellipse(0, 0, 90, 60), fill: 'softGrey' },
    { d: ellipse(-20, 10, 50, 30), fill: 'softWhite', opacity: 0.4 },
  ],

  // ── the hairy giant ────────────────────────────────────────────────────────
  /** A huge hairy long-armed giant side on, facing left, its near arm reaching down to the ground: feet at the origin. */
  p35Ape: [
    { d: APE_FAR_ARM, fill: 'fxBrown', stroke: 'outline', width: 1.8 },
    { d: APE_FAR_ARM, fill: 'fxBlack', opacity: 0.55 },
    { d: APE_BACK_FUR + APE_ARM_FUR, fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: APE_BODY, fill: 'fxBrown', stroke: 'outline', width: 2.2 },
    { d: APE_ARM, fill: 'fxBrown', stroke: 'outline', width: 2.2 },
    { d: APE_BACK_FUR + APE_ARM_FUR + APE_BODY + APE_ARM, fill: 'fxBlack', opacity: 0.18 },
    { d: APE_FUR_LINES + APE_ARM_LINES, stroke: 'fxGold', width: 1.4, opacity: 0.45 },
    { d: APE_RIM, stroke: 'fxWhite', width: 1.8, opacity: 0.3 },
    { d: APE_FACE, stroke: 'outline', width: 1.6 },
    { d: circle(-30, -121, 1.8), fill: 'fxWhite' },
    { d: ellipse(-8, -120, 4, 5), fill: 'fxBrown', stroke: 'outline', width: 1.2 },
  ],
  /** The same giant with its near arm cut limp, hanging at its side. */
  p35ApeLimp: [
    { d: APE_FAR_ARM, fill: 'fxBrown', stroke: 'outline', width: 1.8 },
    { d: APE_FAR_ARM, fill: 'fxBlack', opacity: 0.55 },
    { d: APE_BACK_FUR, fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: APE_BODY, fill: 'fxBrown', stroke: 'outline', width: 2.2 },
    { d: APE_LIMP_ARM, fill: 'fxBrown', stroke: 'outline', width: 2.2 },
    { d: APE_BACK_FUR + APE_BODY + APE_LIMP_ARM, fill: 'fxBlack', opacity: 0.32 },
    { d: 'M-34 -70L-26 -76M-38 -46L-28 -52M-38 -24L-28 -30', stroke: 'fxWhite', width: 1.6, opacity: 0.6 },
    { d: APE_FUR_LINES, stroke: 'fxGold', width: 1.4, opacity: 0.45 },
    { d: APE_FACE, stroke: 'outline', width: 1.6 },
    { d: 'M-34 -122L-26 -120', stroke: 'outline', width: 1.6 },
    { d: ellipse(-8, -120, 4, 5), fill: 'fxBrown', stroke: 'outline', width: 1.2 },
  ],
  /** The giant face down after its fall: a long low mound of fur, head to the left, feet at the origin. */
  p35ApeDown: [
    { d: APE_DOWN_LEG, fill: 'fxBrown', stroke: 'outline', width: 1.8 },
    { d: APE_DOWN_FUR, fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: APE_DOWN, fill: 'fxBrown', stroke: 'outline', width: 2.2 },
    { d: APE_DOWN_HEAD, fill: 'fxBrown', stroke: 'outline', width: 2.2 },
    { d: APE_DOWN_ARM, fill: 'fxBrown', stroke: 'outline', width: 2 },
    { d: APE_DOWN_FUR, fill: 'fxBlack', opacity: 0.22 },
    { d: APE_DOWN_SHADE, fill: 'fxBlack', opacity: 0.36 },
    { d: 'M-110 -2Q-140 -10 -172 -10Q-188 -10 -198 -6L-208 1H-110Z', fill: 'fxBlack', opacity: 0.28 },
    { d: APE_DOWN_LIGHT, fill: 'woodLight', opacity: 0.45 },
    { d: APE_DOWN_STRANDS, stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: 'M-20 -34Q-40 -40 -60 -40M-90 -42Q-110 -42 -126 -36M4 -16Q-4 -24 -16 -30', stroke: 'fxGold', width: 1.4, opacity: 0.4 },
    { d: 'M-16 -40Q-50 -48 -96 -49Q-118 -46 -130 -38M-144 -38Q-160 -42 -172 -34', stroke: 'fxWhite', width: 1.8, opacity: 0.3 },
    { d: ellipse(-146, -24, 5, 7), fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: APE_DOWN_DETAIL, stroke: 'outline', width: 1.5 },
  ],
  /** A long blade held backhanded: the grip at the origin, the blade running along +x. */
  p35Blade: [
    { d: 'M-7 -2.4H1V2.4H-7Q-8.6 2.4 -8.6 0Q-8.6 -2.4 -7 -2.4Z', fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: 'M1 -3.6H3.6V3.6H1Z', fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: 'M3.6 -2.4H40L46 2.4H3.6Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M3.6 0.6H44L46 2.4H3.6Z', fill: 'metalShade', opacity: 0.7 },
    { d: 'M12 -2.4L13 2.4M22 -2.4L23 2.4M32 -2.4L33 2.4', stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: 'M5 -1.4H40', stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
  ],
  /** The spinning blur of two blades, wound round the line of travel (+x). Play A, B, C in turn: the twist runs forward. */
  p35DrillA: helixSprite(0),
  p35DrillB: helixSprite((-2 * Math.PI) / 3),
  p35DrillC: helixSprite((-4 * Math.PI) / 3),
  /** A cut across the fur, glowing white, along x. */
  p35Gash: [
    { d: ellipse(0, 0, 18, 6), fill: 'softWhite', opacity: 0.9 },
    { d: 'M-16 0.6Q0 -2.4 16 -0.6Q0 1.6 -16 0.6Z', fill: 'fxWhite', stroke: 'outline', width: 0.7 },
    { d: 'M-10 0.2Q0 -1 10 -0.2', stroke: 'fxCyan', width: 0.7, opacity: 0.6 },
  ],
  /** The finishing cut: a great crescent of white light, bulging toward -y. */
  p35Crescent: [
    { d: 'M-48 14Q0 -50 48 14Q0 -30 -48 14Z', fill: 'softCyan', opacity: 0.8 },
    { d: 'M-44 12Q0 -42 44 12Q0 -26 -44 12Z', fill: 'fxWhite' },
    { d: 'M-40 10Q0 -36 40 10', stroke: 'fxCyan', width: 1.2, opacity: 0.8 },
  ],
  /** A clean white handkerchief, held by one corner. */
  p35Hanky: [
    { d: 'M-2 -4L12 -2L14 10Q6 14 -2 10Q-4 4 -2 -4Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: 'M2 -2Q4 4 2 10M8 -2Q10 4 9 12', stroke: 'fxGrey', width: 0.9, opacity: 0.8 },
    { d: 'M-2 10Q6 14 14 10L14 8Q6 12 -2 8Z', fill: 'fxGrey', opacity: 0.4 },
  ],

  // ── the crystal cocoon ─────────────────────────────────────────────────────
  /** A cocoon of pale blue-white crystal, faceted, lying along +x from its base: draw at the ground with rot -90, grow with sx. */
  p35Crystal: [
    { d: ellipse(46, 0, 58, 50), fill: 'softCyan', opacity: 0.4 },
    { d: CRYSTAL_SIDES, fill: 'fxCyan', opacity: 0.38 },
    { d: CRYSTAL_SIDES, stroke: 'fxWhite', width: 1.3, opacity: 0.85 },
    { d: up(CRYSTAL_MAIN), fill: 'fxCyan', opacity: 0.2 },
    { d: up(CRYSTAL_MAIN), fill: 'fxWhite', opacity: 0.1 },
    { d: CRYSTAL_LIT, fill: 'fxWhite', opacity: 0.16 },
    { d: CRYSTAL_SHADE, fill: 'fxBlue', opacity: 0.14 },
    { d: CRYSTAL_TOP, fill: 'fxWhite', opacity: 0.3 },
    { d: CRYSTAL_EDGES, stroke: 'fxWhite', width: 1.3, opacity: 0.8 },
    { d: up(CRYSTAL_MAIN), stroke: 'fxCyan', width: 2.4, opacity: 0.7 },
    { d: up(CRYSTAL_MAIN) + CRYSTAL_SIDES, stroke: 'outline', width: 0.8, opacity: 0.45 },
    { d: up(CRYSTAL_MAIN), stroke: 'fxWhite', width: 1, opacity: 0.9 },
    { d: CRYSTAL_GLINTS, stroke: 'fxWhite', width: 2.4, opacity: 0.85 },
  ],
  /** Cracks spreading through the cocoon, in three stages; lay them over it the same way. */
  p35CracksA: [
    { d: CRACKS_A, stroke: 'fxCyan', width: 3.4, opacity: 0.6 },
    { d: CRACKS_A, stroke: 'fxWhite', width: 1.4 },
  ],
  p35CracksB: [
    { d: CRACKS_A + CRACKS_B, stroke: 'fxCyan', width: 3.4, opacity: 0.6 },
    { d: CRACKS_A + CRACKS_B, stroke: 'fxWhite', width: 1.4 },
  ],
  p35CracksC: [
    { d: CRACKS_A + CRACKS_B + CRACKS_C, stroke: 'glowCyan', width: 7, opacity: 0.8 },
    { d: CRACKS_A + CRACKS_B + CRACKS_C, stroke: 'fxCyan', width: 3.4, opacity: 0.7 },
    { d: CRACKS_A + CRACKS_B + CRACKS_C, stroke: 'fxWhite', width: 1.6 },
  ],
  /** A shard of the crystal: a long faceted splinter. */
  p35Shard: [
    { d: 'M-7 0L-2 -4L8 -1L5 3L-4 3Z', fill: 'fxCyan', opacity: 0.55 },
    { d: 'M-7 0L-2 -4L8 -1L5 3L-4 3Z', stroke: 'fxWhite', width: 1.1 },
    { d: 'M-2 -4L0 1L8 -1M0 1L-4 3', stroke: 'fxWhite', width: 0.7, opacity: 0.7 },
  ],
  /** A sheen of light sliding across glass: a slanted white bar, soft either side. */
  p35Sheen: [
    { d: 'M-6 -40L4 -40L-4 40L-14 40Z', fill: 'softWhite', opacity: 0.8 },
    { d: 'M-2 -40L1.4 -40L-6.6 40L-10 40Z', fill: 'fxWhite', opacity: 0.75 },
  ],
  /** One tear, frozen on a cheek inside the crystal. */
  p35Tear: [
    { d: 'M0 -4.6Q3.2 0 3.2 2.2Q3.2 5 0 5Q-3.2 5 -3.2 2.2Q-3.2 0 0 -4.6Z', fill: 'fxCyan', stroke: 'outline', width: 0.8 },
    { d: 'M0 -2.6Q2 0.4 2 2.2Q2 3.8 0 3.8Q-2 3.8 -2 2.2Q-2 0.4 0 -2.6Z', fill: 'fxWhite', opacity: 0.4 },
    { d: circle(-1, 1.6, 0.9), fill: 'fxWhite' },
  ],
  /** Edges of crystal sliding past the lens as the camera pushes in through it: soft tinted panes with a faint lit edge, no hard lines. */
  p35Facets: [
    { d: 'M-90 -70L-40 -10L-60 60L-120 60L-120 -70Z', fill: 'softCyan', opacity: 0.32 },
    { d: 'M90 -60L36 0L70 70L120 70L120 -60Z', fill: 'softCyan', opacity: 0.28 },
    { d: 'M-84 -62L-46 -12L-50 -2L-90 -52Z', fill: 'softWhite', opacity: 0.35 },
    { d: 'M84 -52L42 -2L48 8L90 -42Z', fill: 'softWhite', opacity: 0.3 },
  ],
  /** A blade snapped short: hilt and a jagged stub along +x. */
  p35BladeStub: [
    { d: 'M-7 -2.4H1V2.4H-7Q-8.6 2.4 -8.6 0Q-8.6 -2.4 -7 -2.4Z', fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: 'M1 -3.6H3.6V3.6H1Z', fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: 'M3.6 -2.4H12L10 -0.6L13.4 1L11 2.4H3.6Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M5 -1.4H11', stroke: 'fxWhite', width: 0.8, opacity: 0.9 },
  ],
  /** The piece that snapped off. */
  p35BladeTip: [
    { d: 'M-16 -2.4H14L20 2.4H-16L-14 0.6L-17 -0.6Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M-14 -1.4H14', stroke: 'fxWhite', width: 0.8, opacity: 0.9 },
    { d: 'M-6 -2.4L-5 2.4M4 -2.4L5 2.4', stroke: 'outline', width: 0.7, opacity: 0.6 },
  ],
  /** A four-pointed twinkle of white light with a cyan edge, for glitter on glass and steel. */
  p35Glitter: [
    { d: circle(0, 0, 4), fill: 'glowCyan', opacity: 0.8 },
    { d: 'M0 -6Q0.9 -0.9 6 0Q0.9 0.9 0 6Q-0.9 0.9 -6 0Q-0.9 -0.9 0 -6Z', fill: 'fxWhite', stroke: 'fxCyan', width: 0.8 },
  ],

  // ── the plated charge ──────────────────────────────────────────────────────
  /** Pale gold-white plates grown over the brow, the cheeks and the chest, with dark seams: in body coordinates. */
  p35Armour: [
    { d: PLATE_BROW + PLATE_CHEEKS + PLATE_CHEST, fill: 'fxWhite', stroke: 'outline', width: 1.5 },
    { d: PLATE_BROW + PLATE_CHEEKS + PLATE_CHEST, fill: 'fxGold', opacity: 0.34 },
    { d: PLATE_SHADE, fill: 'fxBrown', opacity: 0.45 },
    { d: PLATE_SEAMS, stroke: 'outline', width: 1.2 },
    { d: PLATE_SEAMS, stroke: 'fxRed', width: 0.6, opacity: 0.7 },
    { d: 'M-15 -23.4Q0 -26 15 -23.4M-24 0L-19 0.6M24 0L19 0.6M-13 18.4Q0 21.4 13 18.4', stroke: 'fxWhite', width: 1, opacity: 0.85 },
  ],
  /** The great plate over its leading shoulder, on its right, in body coordinates. */
  p35Pauldron: [
    { d: PAULDRON, fill: 'fxWhite', stroke: 'outline', width: 1.6 },
    { d: PAULDRON, fill: 'fxGold', opacity: 0.34 },
    { d: 'M22 22Q28 8 26 -4Q30 6 30 14Q28 20 22 22Z', fill: 'fxBrown', opacity: 0.45 },
    { d: PAULDRON_RIDGES, stroke: 'outline', width: 1, opacity: 0.7 },
    { d: 'M16 -21Q28 -23 33 -14', stroke: 'fxWhite', width: 1.2, opacity: 0.9 },
  ],
  /** A great stone wall with a shut wooden gate, a round tower at its left end: the gate's foot at the origin. */
  p35Wall: [
    { d: WALL_FACE, fill: 'fxGrey', stroke: 'outline', width: 2 },
    { d: WALL_FACE, fill: 'fxBrown', opacity: 0.16 },
    { d: 'M-56 0V-60L300 -60V0Z', fill: 'fxBlack', opacity: 0.12 },
    { d: WALL_COURSES, stroke: 'outline', width: 1.2, opacity: 0.4 },
    { d: WALL_JOINTS, stroke: 'outline', width: 1, opacity: 0.3 },
    { d: WALL_LEDGE, fill: 'fxGrey', stroke: 'outline', width: 1.6 },
    { d: WALL_TOWER + WALL_CRENEL, fill: 'fxGrey', stroke: 'outline', width: 2 },
    { d: 'M-72 0V-240Q-64 -241 -56 -238V0Z', fill: 'fxBlack', opacity: 0.22 },
    { d: TOWER_COURSES, stroke: 'outline', width: 1.1, opacity: 0.4 },
    { d: TOWER_SLITS, fill: 'fxBlack', opacity: 0.75 },
    { d: 'M-100 -236V-4M-54 -210L296 -222', stroke: 'fxWhite', width: 1.6, opacity: 0.3 },
    { d: GATE_DOORS, fill: 'fxBrown', stroke: 'outline', width: 1.6 },
    { d: GATE_PLANKS, stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: GATE_BANDS, fill: 'fxBlack', opacity: 0.6 },
    { d: GATE_ARCH, fill: 'fxGrey', stroke: 'outline', width: 1.6 },
    { d: GATE_ARCH_JOINTS, stroke: 'outline', width: 1, opacity: 0.6 },
  ],
  /** The same wall with the gate smashed in: a ragged hole, light from beyond. */
  p35WallBroken: [
    { d: WALL_FACE, fill: 'fxGrey', stroke: 'outline', width: 2 },
    { d: WALL_FACE, fill: 'fxBrown', opacity: 0.16 },
    { d: 'M-56 0V-60L300 -60V0Z', fill: 'fxBlack', opacity: 0.12 },
    { d: WALL_COURSES, stroke: 'outline', width: 1.2, opacity: 0.4 },
    { d: WALL_JOINTS, stroke: 'outline', width: 1, opacity: 0.3 },
    { d: WALL_LEDGE, fill: 'fxGrey', stroke: 'outline', width: 1.6 },
    { d: WALL_TOWER + WALL_CRENEL, fill: 'fxGrey', stroke: 'outline', width: 2 },
    { d: 'M-72 0V-240Q-64 -241 -56 -238V0Z', fill: 'fxBlack', opacity: 0.22 },
    { d: TOWER_COURSES, stroke: 'outline', width: 1.1, opacity: 0.4 },
    { d: TOWER_SLITS, fill: 'fxBlack', opacity: 0.75 },
    { d: 'M-100 -236V-4M-54 -210L296 -222', stroke: 'fxWhite', width: 1.6, opacity: 0.3 },
    { d: HOLE, fill: 'fxBlack', stroke: 'outline', width: 1.8 },
    { d: ellipse(0, -40, 46, 50), fill: 'softWhite', opacity: 0.55 },
    { d: HOLE_CHIPS, fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: HOLE_CRACKS, stroke: 'outline', width: 1.4, opacity: 0.7 },
    { d: HOLE_RIM, stroke: 'fxWhite', width: 1, opacity: 0.4 },
  ],
  /** A dressed stone block from the wall, for rubble. */
  p35Block: [
    { d: 'M-9 -6L8 -7L10 5L-8 7Z', fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: 'M-9 -6L8 -7L10 5L-8 7Z', fill: 'fxBrown', opacity: 0.16 },
    { d: 'M-8 3L10 1.6L10 5L-8 7Z', fill: 'fxBlack', opacity: 0.25 },
    { d: 'M-7.4 -4.4L6.6 -5.4', stroke: 'fxWhite', width: 1, opacity: 0.55 },
  ],
  /** A broken plank from the gate. */
  p35Plank: [
    { d: 'M-12 -2.4H10L13 0L10 2.4H-12L-10 0Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-10 0H9', stroke: 'outline', width: 0.6, opacity: 0.5 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
