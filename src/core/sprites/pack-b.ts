/**
 * Sprite pack B: props for the second set of new pastimes: origami, the
 * yo-yo, the twisty puzzle cube, the visiting cat, ice cream, the karaoke
 * microphone and the football.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set, so every name here starts with its pastime's name.
 */
import type { Paint, Shape } from '../shapes';
import { O, circle, ellipse, noise, r2, star } from '../shape-kit';

// ── helpers ─────────────────────────────────────────────────────────────────

/** A circle wound the other way, so inside another filled path it cuts a hole. */
const hole = (cx: number, cy: number, r: number): string =>
  `M${r2(cx - r)} ${cy}a${r} ${r} 0 1 1 ${r2(r * 2)} 0a${r} ${r} 0 1 1 ${r2(-r * 2)} 0Z`;

const polar = (r: number, deg: number, cx = 0, cy = 0): string => {
  const a = (deg * Math.PI) / 180;
  return `${r2(cx + Math.cos(a) * r)} ${r2(cy + Math.sin(a) * r)}`;
};

// ── origami ─────────────────────────────────────────────────────────────────
// One sheet of coloured paper, white on the back. Every fold of it is the
// same colour, so the crane, the frog and the crumpled ball are plainly the
// sheet it started with.

const SHEET: Paint = 'love';

// ── the yo-yo ───────────────────────────────────────────────────────────────

const YOYO_KNOT =
  'M-26.4 7Q-4 20 25.4 5M-25.8 12Q4 4 25 15.4M-22.6 -15Q-2 -24.4 23 -16M-24.4 -12Q-27.6 4 -16.6 21.4M24 -14.6Q28 2 19.6 19.6M25 15.4Q30.6 19 31.4 25';

// ── the puzzle cube ─────────────────────────────────────────────────────────
// Drawn in an isometric view: top, left and right faces, three by three.

const S3 = Math.sqrt(3) / 2;
type Pt = readonly [number, number];
type Face = { o: Pt; u: Pt; v: Pt };

const cubeFaces = (edge: number): readonly Face[] => [
  { o: [0, 0], u: [S3 * edge, -0.5 * edge], v: [-S3 * edge, -0.5 * edge] },
  { o: [0, 0], u: [-S3 * edge, -0.5 * edge], v: [0, edge] },
  { o: [0, 0], u: [S3 * edge, -0.5 * edge], v: [0, edge] },
];

const at = (f: Face, a: number, b: number): Pt => [f.o[0] + f.u[0] * a + f.v[0] * b, f.o[1] + f.u[1] * a + f.v[1] * b];

/** One sticker: cell `i`, `j` of a face of `n` by `n`. `wobble` knocks it crooked, as if stuck on by hand. */
function sticker(f: Face, i: number, j: number, n: number, wobble = 0, seed = 0): string {
  const m = 0.11;
  const corners: Pt[] = [at(f, (i + m) / n, (j + m) / n), at(f, (i + 1 - m) / n, (j + m) / n), at(f, (i + 1 - m) / n, (j + 1 - m) / n), at(f, (i + m) / n, (j + 1 - m) / n)];
  const dx = (noise(seed, 3) - 0.5) * wobble;
  const dy = (noise(seed, 5) - 0.5) * wobble;
  const turn = (noise(seed, 7) - 0.5) * wobble * 0.32;
  const cx = corners.reduce((sum, c) => sum + c[0], 0) / 4;
  const cy = corners.reduce((sum, c) => sum + c[1], 0) / 4;
  return (
    corners
      .map(([x, y], index) => {
        const rx = x - cx;
        const ry = y - cy;
        const nx = cx + dx + rx * Math.cos(turn) - ry * Math.sin(turn);
        const ny = cy + dy + rx * Math.sin(turn) + ry * Math.cos(turn);
        return `${index === 0 ? 'M' : 'L'}${r2(nx)} ${r2(ny)}`;
      })
      .join('') + 'Z'
  );
}

const CUBE_EDGE = 11.5;
const CUBE_COLOURS: readonly Paint[] = ['paper', 'spark', 'error', 'attention', 'drop', 'leaf'];
const HEX = (edge: number): string => {
  const w = S3 * edge;
  const h = 0.5 * edge;
  return `M0 ${-edge}L${r2(w)} ${-h}L${r2(w)} ${h}L0 ${edge}L${r2(-w)} ${h}L${r2(-w)} ${-h}Z`;
};
const RIGHT_FACE = (edge: number): string => `M0 0L${r2(S3 * edge)} ${-0.5 * edge}L${r2(S3 * edge)} ${0.5 * edge}L0 ${edge}Z`;

/**
 * A whole cube: its black body, every sticker grouped by colour (one shape a
 * colour), and the right face in shadow. `paint` says the colour of sticker
 * `k` (top face 0-8, left 9-17, right 18-26).
 */
function cube(paint: (k: number) => Paint, edge = CUBE_EDGE, wobble = 0, n = 3): Shape[] {
  const faces = cubeFaces(edge);
  const groups = new Map<Paint, string>();
  faces.forEach((face, f) => {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const k = f * n * n + j * n + i;
        const colour = paint(k);
        groups.set(colour, (groups.get(colour) ?? '') + sticker(face, i, j, n, wobble, k + 1));
      }
    }
  });
  return [
    { d: HEX(edge), fill: 'outline', stroke: 'outline', width: O },
    ...CUBE_COLOURS.filter((colour) => groups.has(colour)).map((colour): Shape => ({ d: groups.get(colour) ?? '', fill: colour })),
    { d: RIGHT_FACE(edge), fill: 'outline', opacity: 0.2 },
  ];
}

const SOLVED: readonly Paint[] = ['spark', 'error', 'drop'];
const solved = (k: number): Paint => SOLVED[Math.floor(k / 9)] ?? 'paper';
const scrambled =
  (seed: number) =>
  (k: number): Paint =>
    CUBE_COLOURS[Math.floor(noise(k, seed) * CUBE_COLOURS.length)] ?? 'paper';

/** A single small piece of the cube, three stickers showing. */
const cubeBit = (a: Paint, b: Paint, c: Paint): Shape[] => {
  const faces = cubeFaces(4.6);
  return [
    { d: HEX(4.6), fill: 'outline', stroke: 'outline', width: 1.1 },
    { d: faces[0] ? sticker(faces[0], 0, 0, 1) : '', fill: a },
    { d: faces[1] ? sticker(faces[1], 0, 0, 1) : '', fill: b },
    { d: faces[2] ? sticker(faces[2], 0, 0, 1) : '', fill: c },
  ];
};

const cubeSticker = (paint: Paint): Shape[] => [{ d: 'M-2 -2H2V2H-2Z', fill: paint, stroke: 'outline', width: 0.8 }];

// ── the cat ─────────────────────────────────────────────────────────────────
// A little ginger tabby. Every pose stands on its own origin at the floor,
// so it can be put down on the ledge, or on its head.

const CAT: Paint = 'attention';
const STRIPE: Paint = 'wood';

// Sitting, facing us.
const CAT_SIT_TAIL = 'M5 -1.2C10 -0.6 13.4 -3 13 -7.6C12.8 -10.6 10.6 -12.2 9 -11.6C10.6 -10.2 11.2 -8 10.4 -5.8C9.4 -3.6 7 -3.4 5.4 -3.8Z';
const CAT_SIT_BODY = 'M-6.6 0C-8.2 -4 -7.6 -8.6 -4.4 -10.6H4.4C7.6 -8.6 8.2 -4 6.6 0Z';
const CAT_EARS = 'M-8.2 -17.2L-7.8 -25.8L-2 -20.8ZM8.2 -17.2L7.8 -25.8L2 -20.8Z';
const CAT_HEAD = ellipse(0, -15, 8.6, 6.9);
const CAT_PAWS = ellipse(-3.2, -1.1, 2.4, 1.6) + ellipse(3.2, -1.1, 2.4, 1.6);
const CAT_PINK = 'M-6.8 -19.4L-6.6 -23.6L-3.6 -20.9ZM6.8 -19.4L6.6 -23.6L3.6 -20.9ZM-1.1 -13.1H1.1L0 -11.9Z';
const CAT_STRIPES = 'M-1.8 -21.5L-1.3 -19.1M0 -21.9V-19.4M1.8 -21.5L1.3 -19.1M-8.6 -15.6H-6.6M8.6 -15.6H6.6M-7 -6.6L-5 -6.2M7 -6.6L5 -6.2M11.6 -9.4L13.2 -8.8M12.2 -5.6L13.6 -4.8';
const CAT_EYES = ellipse(-3.5, -15.3, 1.55, 2.05) + hole(-3.1, -16.1, 0.55) + ellipse(3.5, -15.3, 1.55, 2.05) + hole(3.9, -16.1, 0.55);
const CAT_WHISKERS = 'M-5.2 -12.8L-11 -13.6M-5.2 -11.8L-10.8 -11M5.2 -12.8L11 -13.6M5.2 -11.8L10.8 -11';
const CAT_MOUTH = 'M-1.7 -11.7Q-0.85 -10.6 0 -11.8Q0.85 -10.6 1.7 -11.7';

// Hissing: ears flat, fur on end.
const CAT_HISS_BODY = 'M-6.6 0C-8.6 -3 -9 -5 -8 -7L-9.6 -8.6L-6.8 -9.2L-7.6 -11.2L-4.4 -10.6H4.4L7.6 -11.2L6.8 -9.2L9.6 -8.6L8 -7C9 -5 8.6 -3 6.6 0Z';
const CAT_HISS_TAIL = 'M5 -2.4L9.4 -3.8L8.4 -5.8L11.4 -7.6L9.8 -9.6L12.6 -12.2L10.2 -13.4L11.4 -16.8L8.6 -15.6L8 -18.6L6.4 -15L5.4 -10.4L4.6 -6Z';
const CAT_FLAT_EARS = 'M-7 -18.6L-13.4 -21.4L-3.6 -21ZM7 -18.6L13.4 -21.4L3.6 -21Z';
const CAT_FLAT_PINK = 'M-6.6 -19.6L-11 -21.1L-5 -20.9ZM6.6 -19.6L11 -21.1L5 -20.9ZM-1.1 -13.3H1.1L0 -12.1Z';
const CAT_GLARE = 'M-5.6 -17.2L-1.8 -15.4M-5 -15.2Q-3.6 -13.6 -2.2 -15M5.6 -17.2L1.8 -15.4M5 -15.2Q3.6 -13.6 2.2 -15';
const CAT_MAW = 'M-2.8 -12.2Q0 -8.4 2.8 -12.2Z';
const CAT_FANGS = CAT_MAW + 'M-1.7 -12L-1.2 -10.6M1.7 -12L1.2 -10.6';

// Seen from behind, nose in the air.
const CAT_BACK_TAIL = 'M-5 -1.2C-10.4 -1.4 -13 -6 -12.2 -11C-11.8 -14 -10.2 -15.4 -8.6 -14.6C-9.8 -12 -9.8 -8.6 -8.2 -6.2C-7.2 -4.6 -6 -4.2 -5.4 -3.8Z';

// Walking, side on, facing left. Two drawings of the legs to step between.
const CAT_WALK_BODY = ellipse(1.2, -8.4, 8.4, 4.6);
const CAT_WALK_HEAD = ellipse(-8.2, -13.2, 6.4, 5.6);
const CAT_WALK_EARS = 'M-13 -15.6L-13.4 -22.6L-8.8 -18.2ZM-7.4 -18.2L-5.2 -23.8L-3.4 -17.4Z';
const CAT_WALK_PINK = 'M-12.2 -17.2L-12.4 -20.8L-10 -18.4ZM-14.5 -12.6L-13.4 -12.8L-14 -11.8Z';
const CAT_WALK_TAIL = 'M8 -10.4C11.8 -11.2 13 -14.4 12.4 -18.6C12.2 -20.6 13 -22.4 14.6 -23C15.6 -21.6 14.6 -20.4 14.6 -18.6C15 -13.4 13.4 -9.2 8.6 -8Z';
const CAT_WALK_STRIPES = 'M-1.8 -12.6L-1.2 -10M1.6 -12.8L1.8 -10.2M5 -12.4L4.6 -10M-6.2 -18.6L-5.8 -16.6M-3.6 -15.4L-4.4 -13.8M13 -16.2L14.8 -15.8';
const CAT_WALK_FACE = `M-11.3 -14.2a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0ZM-14.4 -11.6Q-13.4 -10.8 -12.4 -11.4M-12.6 -12.4L-17.4 -13.2M-12.4 -11.4L-17 -10.4`;
const leg = (top: number, foot: number, y0 = -5, y1 = 0.4): string =>
  `M${r2(top - 1.7)} ${y0}L${r2(foot - 1.6)} ${y1 - 1.2}Q${r2(foot)} ${y1 + 0.6} ${r2(foot + 1.6)} ${y1 - 1.2}L${r2(top + 1.7)} ${y0}Z`;

// Curled up asleep.
const CAT_CURL = ellipse(0.6, -5.6, 11.2, 5.8);
const CAT_CURL_HEAD = ellipse(-6.6, -6.6, 5.6, 4.8);
const CAT_CURL_EARS = 'M-11 -8.6L-12.8 -14.2L-7.6 -10.6ZM-5.6 -11L-4.2 -15.4L-1.6 -10.6Z';
const CAT_CURL_TAIL = 'M10.8 -5Q11.6 1.4 0 1.6Q-8 1.6 -11 -1.4Q-6.4 -0.6 0 -0.6Q8.8 -0.6 9 -5.4Z';
const CAT_CURL_PINK = 'M-10.6 -10.2L-11.4 -12.8L-9 -11ZM-5 -11.6L-4.4 -14L-3 -11.4ZM-7.4 -4.6H-5.8L-6.6 -3.7Z';
const CAT_CURL_STRIPES = 'M1.6 -11.2L2.2 -8.6M5.2 -10.6L5.2 -8M8.4 -9.2L7.8 -7.2M-7.6 -11.2L-7 -9.6';
const CAT_CURL_FACE = 'M-10.2 -6.4Q-9.2 -5.4 -8.2 -6.4M-5 -6.4Q-4 -5.4 -3 -6.4M-9.2 -4.2L-13.6 -4.8M5.6 -4L-1.4 -3.6';

// Leaping, stretched out, facing left.
const CAT_LEAP_BODY = ellipse(0.6, -9.6, 10.4, 4.2);
const CAT_LEAP_HEAD = ellipse(-10.4, -12.8, 6, 5.2);
const CAT_LEAP_EARS = 'M-14.8 -15L-16.4 -21.6L-11.2 -17.6ZM-9.6 -17.6L-8.2 -23L-5.8 -16.6Z';
const CAT_LEAP_PINK = 'M-14.6 -16.6L-15.4 -19.8L-12.8 -17.8ZM-16.2 -11.6L-15.1 -11.9L-15.7 -10.8Z';
const CAT_LEAP_STRIPES = 'M-2 -13.4L-1.4 -11M1.6 -13.6L1.8 -11.2M5.2 -13.2L4.8 -10.8M-8.8 -18L-8.4 -16';
const CAT_LEAP_FACE = `M-13.4 -14a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0ZM-16.6 -11.4Q-15.4 -10.4 -14.4 -11.2M-14.4 -12.2L-19.4 -13M-14.2 -11.2L-19 -10`;
const CAT_LEAP_TAIL = 'M9.6 -11.2C14 -12.2 17.4 -14 20.4 -17.4C21 -16 20.6 -14.6 19.6 -13.6C17 -11 13.6 -9 10 -8.6Z';
const CAT_LEAP_LEGS =
  'M-6.4 -9.4L-13.8 -6.6Q-15 -5.6 -14 -4.6L-5.2 -6.6Z' +
  'M-3.4 -8L-10.6 -3.8Q-11.6 -2.8 -10.4 -2L-2 -5.6Z' +
  'M6.8 -8L13.4 -2.6Q14.6 -2 15 -3.2L9 -10Z' +
  'M4.2 -7.4L9.8 -1Q11 -0.4 11.4 -1.6L6.6 -9Z';

// ── ice cream ───────────────────────────────────────────────────────────────
// Origin at the grip, halfway down the cone.

const CONE = 'M-7 -3.4H7L0.9 14.2Q0 15.6 -0.9 14.2Z';
const WAFFLE = 'M-4.8 -1.6L3.8 7.6M-1.2 -3L5.4 4M3 -3.2L5.9 -0.4M4.8 -1.6L-3.8 7.6M1.2 -3L-5.4 4M-3 -3.2L-5.9 -0.4';
const SCOOP_DRIPS = 'C6.6 -2 5.4 -4 4.4 -2.4C3.4 -0.6 2 -2.6 1 -2C0 -1.2 -1 -3 -2.4 -2.2C-3.6 -1.4 -4.4 -3.8 -5.6 -2.6C-6.6 -1.8 -7.2 -2.4 -7.8 -3.6Z';
const SCOOP = 'M-7.8 -3.6C-9.6 -9 -6 -15.4 0 -15.4C6 -15.4 9.6 -9 7.8 -3.6' + SCOOP_DRIPS;
const SPRINKLES = 'M-4.4 -10.6L-2.9 -11.2M2.2 -12.6L3.6 -11.8M4.6 -7.8L5.2 -6.3M-1.4 -7.6L0 -7.1M-5.6 -6.4L-4.6 -5.4';
const CHERRY = circle(1.2, -16.6, 2.6);
const CHERRY_STEM = 'M1.4 -19Q2 -22.2 4.6 -22.8';

// ── karaoke ─────────────────────────────────────────────────────────────────

const MIC_MESH = 'M-4.4 -14.4H4.4M-5.2 -12.2H5.2M-4.4 -10H4.4M-2 -16.6V-7.8M2 -16.6V-7.8';
const FEEDBACK = 'M0 -6L2.4 -9L4.6 -5.6L7 -9.2L9.2 -5.4L11.6 -9M1.4 0L4 -2.6L6.4 0.4L8.8 -2.8L11.2 0.6L13.8 -2.4M0 6L2.4 3.6L4.6 7L7 3.6L9.2 7.4L11.6 4';

// ── the football ────────────────────────────────────────────────────────────

const BALL_R = 7;
const BALL_PATCHES = [0, 1, 2, 3, 4]
  .map((k) => {
    const a = -54 + 72 * k;
    return `M${polar(BALL_R, a - 15)}L${polar(5.4, a - 8)}L${polar(5.4, a + 8)}L${polar(BALL_R, a + 15)}A${BALL_R} ${BALL_R} 0 0 0 ${polar(BALL_R, a - 15)}Z`;
  })
  .join('');
const BALL_SEAMS = [0, 1, 2, 3, 4].map((k) => `M${polar(3.1, -90 + 72 * k)}L${polar(BALL_R, -90 + 72 * k)}`).join('');

const sprites = {
  // ── origami ───────────────────────────────────────────────────────────────
  /** A square of origami paper, held up like a diamond, its creases showing. */
  origamiSheet: [
    { d: 'M0 -12.5L13 0L0 12.5L-13 0Z', fill: SHEET, stroke: 'outline', width: O },
    { d: 'M-12 0H12M0 -11.5V11.5', stroke: 'outline', width: 0.8, opacity: 0.3 },
    { d: 'M-8.8 -2.6L-2.2 -9.2', stroke: 'paper', width: 1.3, opacity: 0.75 },
  ],
  /** Folded once, corner to corner. */
  origamiFold: [
    { d: 'M-13.4 -1.4H13.4L0 12.2Z', fill: SHEET, stroke: 'outline', width: O },
    { d: 'M0 -0.6V11', stroke: 'outline', width: 0.8, opacity: 0.3 },
    { d: 'M-13.4 -1.4H13.4', stroke: 'outline', width: 2.6 },
    { d: 'M-9.4 1.4H-2', stroke: 'paper', width: 1.2, opacity: 0.7 },
  ],
  /** Folded again into a kite, a white flap showing where the back turns out. */
  origamiFoldTwo: [
    { d: 'M0 -12.4L7.6 2.4L0 12.4L-7.6 2.4Z', fill: SHEET, stroke: 'outline', width: O },
    { d: 'M0 -12.4V12.4M-7.6 2.4H7.6', stroke: 'outline', width: 0.8, opacity: 0.35 },
    { d: 'M0 -12.4L4.6 -0.6L0 2.4Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: 'M-5 -0.4L-1.6 -7.4', stroke: 'paper', width: 1.1, opacity: 0.7 },
  ],
  /** The second fold gone wrong: lopsided, wrinkled, a flap sticking out. */
  origamiMess: [
    { d: 'M-12.6 -2.4L-5 -1L-1.4 -4.6L4 -1.6L12.4 -5.4L9.6 2.6L3.4 6.4L1.6 12.4L-3.6 7L-9.6 6.6Z', fill: SHEET, stroke: 'outline', width: O },
    { d: 'M4 -1.6L12.4 -5.4L9.6 2.6Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: 'M-9 2.4L-4.6 1.2L-2 4.2M-1.4 -4.6L-0.6 2L3.4 6.4M-5 -1L-6.4 5M-0.6 2L-3.6 7', stroke: 'outline', width: 0.8, opacity: 0.5 },
  ],
  /** All of it, screwed up into a ball. */
  origamiBall: [
    { d: 'M-7 -5L-2 -8.6L4 -7.6L8 -3L7.4 3L3 7.6L-3 8L-7.6 4L-8.4 -1Z', fill: SHEET, stroke: 'outline', width: O },
    { d: 'M2 -5L4 -7.6L5.4 -3.4ZM-4 5L-3 8L-6.6 5.2Z', fill: 'paper', stroke: 'outline', width: 0.8 },
    { d: 'M-5 -3L-1 -1L2 -5M-1 -1L1 4L5 2M1 4L-4 5M-7 1L-1 -1M5 2L7.4 3', stroke: 'outline', width: 0.8, opacity: 0.55 },
  ],
  /** A paper crane, side on, facing left. Its origin is under its body. */
  origamiCrane: [
    { d: 'M1.2 -2.4L10.4 -15.6L7.6 -1.6Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M-4.6 -1.4L-15.6 -12.6L-19 -8.4L-14.2 -9.8L-9 -1.4ZM3.6 -1.4L17.4 -11.6L10.6 -1.4Z', fill: SHEET, stroke: 'outline', width: 1.2 },
    { d: 'M-10.6 -1.4L0 -5L10.6 -1.4L0 3.8Z', fill: SHEET, stroke: 'outline', width: O },
    { d: 'M-6.2 -2.6L-5.4 -17.6L4.8 -2.6Z', fill: SHEET, stroke: 'outline', width: 1.3 },
    { d: 'M0 -5V3.8M-5.4 -17.6L-0.8 -4.4', stroke: 'outline', width: 0.8, opacity: 0.4 },
    { d: 'M-4.2 -5.6L-4.2 -12.6', stroke: 'paper', width: 1, opacity: 0.75 },
  ],
  /** A paper frog, sitting, bulging eyes on top. Not what it meant to fold. */
  origamiFrog: [
    { d: 'M-6.6 -3L-13.4 -7.8L-11.6 0ZM6.6 -3L13.4 -7.8L11.6 0Z', fill: SHEET, stroke: 'outline', width: 1.2 },
    { d: 'M-9.6 0L-7.6 -9.4L0 -12.4L7.6 -9.4L9.6 0Z', fill: SHEET, stroke: 'outline', width: O },
    { d: circle(-4.6, -11.6, 2.8) + circle(4.6, -11.6, 2.8), fill: SHEET, stroke: 'outline', width: 1.2 },
    { d: circle(-4.4, -12, 1.1) + circle(4.4, -12, 1.1), fill: 'outline' },
    { d: 'M0 -9.4V0M-7.6 -9.4L-2.6 -5.4M7.6 -9.4L2.6 -5.4M-4 0L-5.4 -4M4 0L5.4 -4', stroke: 'outline', width: 0.8, opacity: 0.4 },
    { d: 'M-2.4 -6.2Q0 -4.6 2.4 -6.2', stroke: 'outline', width: 0.9 },
    { d: 'M-7 -7.6L-7.8 -2.6', stroke: 'paper', width: 1.1, opacity: 0.7 },
  ],
  /** The frog in mid-hop, back legs flung out. */
  origamiFrogHop: [
    { d: 'M-5.6 -5L-10.4 5.6L-7.6 6.2L-3 -3ZM5.6 -5L10.4 5.6L7.6 6.2L3 -3Z', fill: SHEET, stroke: 'outline', width: 1.2 },
    { d: 'M-8.6 -1.6L-7 -11.2L0 -14.6L7 -11.2L8.6 -1.6L0 1Z', fill: SHEET, stroke: 'outline', width: O },
    { d: circle(-4.4, -13.8, 2.8) + circle(4.4, -13.8, 2.8), fill: SHEET, stroke: 'outline', width: 1.2 },
    { d: circle(-4.4, -14.4, 1.1) + circle(4.4, -14.4, 1.1), fill: 'outline' },
    { d: 'M0 -11.6V1M-7 -11.2L-2.4 -7M7 -11.2L2.4 -7', stroke: 'outline', width: 0.8, opacity: 0.4 },
    { d: 'M-2.4 -7.6Q0 -5.4 2.4 -7.6', stroke: 'outline', width: 0.9 },
  ],
  /** A sticking plaster, for a paper cut. */
  origamiPlaster: [
    { d: 'M-5.4 -2.2H5.4Q7.4 -2.2 7.4 0Q7.4 2.2 5.4 2.2H-5.4Q-7.4 2.2 -7.4 0Q-7.4 -2.2 -5.4 -2.2Z', fill: 'woodLight', stroke: 'outline', width: 1 },
    { d: 'M-2 -1.6H2V1.6H-2Z', fill: 'paper', stroke: 'outline', width: 0.6 },
    { d: circle(-4.4, -0.8, 0.35) + circle(-4.4, 0.8, 0.35) + circle(4.4, -0.8, 0.35) + circle(4.4, 0.8, 0.35), fill: 'wood' },
  ],

  // ── the yo-yo ─────────────────────────────────────────────────────────────
  /** A yo-yo, face on. */
  yoyoDisc: [
    { d: circle(0, 0, 6.8), fill: 'error', stroke: 'outline', width: O },
    { d: circle(0, 0, 4.4), stroke: 'outline', width: 0.8, opacity: 0.35 },
    { d: circle(0, 0, 2.4), fill: 'spark', stroke: 'outline', width: 1 },
    { d: 'M-4.6 -2.6Q-3.6 -4.6 -1.4 -5.3', stroke: 'paper', width: 1.3, opacity: 0.85 },
  ],
  /** The same, spinning: a blur of swirls. */
  yoyoSpin: [
    { d: circle(0, 0, 6.8), fill: 'error', stroke: 'outline', width: O },
    { d: 'M-4.6 -1.4Q-3.2 -4.6 0.6 -4.6M4.6 1.4Q3.2 4.6 -0.6 4.6', stroke: 'paper', width: 1.2, opacity: 0.85 },
    { d: circle(0, 0, 2), fill: 'spark', stroke: 'outline', width: 1 },
    { d: 'M-9 -4.6Q-10.8 0 -9 4.6M9 4.6Q10.8 0 9 -4.6', stroke: 'outline', width: 1.2, opacity: 0.55 },
  ],
  /**
   * The string: one unit long, from the origin to the right. It is stretched
   * sideways to reach, so it is a thin bar rather than a stroke, which would
   * stretch its round ends too.
   */
  yoyoString: [
    { d: 'M0 -0.8H1V0.8H0Z', fill: 'outline' },
    { d: 'M0 -0.32H1V0.32H0Z', fill: 'paper' },
  ],
  /** The string, wound round and round it. Body coordinates; clear of the eyes. */
  yoyoKnot: [
    { d: YOYO_KNOT, stroke: 'outline', width: 2.8 },
    { d: YOYO_KNOT, stroke: 'paper', width: 1.2 },
  ],
  /** A lump coming up on top of its head. Its origin is the top of the head. */
  yoyoBump: [
    { d: 'M-6.6 1.4Q-6.6 -7.6 0 -7.6Q6.6 -7.6 6.6 1.4L6 3.2Q0 1.6 -6 3.2Z', fill: 'body' },
    { d: 'M-6.6 1.4Q-6.6 -7.6 0 -7.6Q6.6 -7.6 6.6 1.4', stroke: 'outline', width: O },
    { d: 'M-3.6 -4.4Q-1.8 -6.2 0.8 -6.2', stroke: 'paper', width: 1.3, opacity: 0.8 },
  ],

  // ── the puzzle cube ───────────────────────────────────────────────────────
  /** Scrambled. */
  cubeMixed: cube(scrambled(3)),
  /** Scrambled another way: flicked between while it twists. */
  cubeTwisted: cube(scrambled(11)),
  /** Solved: one colour a face. */
  cubeSolved: cube(solved),
  /** Solved, all but one square. */
  cubeAlmost: cube((k) => (k === 13 ? 'leaf' : solved(k))),
  /** "Solved": the stickers peeled off and stuck back on, crooked. */
  cubeCheat: cube(solved, CUBE_EDGE, 0.85),
  cubeBitA: cubeBit('spark', 'error', 'drop'),
  cubeBitB: cubeBit('paper', 'attention', 'leaf'),
  cubeBitC: cubeBit('drop', 'leaf', 'spark'),
  cubeStickerA: cubeSticker('spark'),
  cubeStickerB: cubeSticker('error'),
  cubeStickerC: cubeSticker('drop'),

  // ── the cat ───────────────────────────────────────────────────────────────
  /** Sitting beside it, looking up. */
  catSit: [
    { d: CAT_SIT_TAIL, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_SIT_BODY, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_HEAD + CAT_PAWS, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_PINK, fill: 'love' },
    { d: CAT_STRIPES, stroke: STRIPE, width: 1.3 },
    { d: CAT_EYES, fill: 'outline' },
    { d: CAT_WHISKERS + CAT_MOUTH, stroke: 'outline', width: 0.75 },
  ],
  /** Purring under its hand: eyes shut, pink in the cheeks. */
  catPurr: [
    { d: CAT_SIT_TAIL, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_SIT_BODY, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_HEAD + CAT_PAWS, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_PINK + ellipse(-5.8, -12.6, 1.6, 0.9) + ellipse(5.8, -12.6, 1.6, 0.9), fill: 'love' },
    { d: CAT_STRIPES, stroke: STRIPE, width: 1.3 },
    { d: 'M-5.2 -14.8Q-3.5 -17.4 -1.8 -14.8M1.8 -14.8Q3.5 -17.4 5.2 -14.8', stroke: 'outline', width: 1.2 },
    { d: CAT_WHISKERS + 'M-2 -11.8Q-1 -10 0 -11.8Q1 -10 2 -11.8', stroke: 'outline', width: 0.75 },
  ],
  /** Ears flat, fur on end, hissing. */
  catHiss: [
    { d: CAT_HISS_TAIL, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_HISS_BODY, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_FLAT_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_HEAD + CAT_PAWS, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_FLAT_PINK + CAT_MAW, fill: 'love' },
    { d: CAT_STRIPES, stroke: STRIPE, width: 1.3 },
    { d: CAT_GLARE, stroke: 'outline', width: 1.3 },
    { d: CAT_WHISKERS + CAT_FANGS, stroke: 'outline', width: 0.8 },
  ],
  /** Hissing, a paw up and its claws out. */
  catSwipe: [
    { d: CAT_HISS_TAIL, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_HISS_BODY, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_FLAT_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_HEAD + ellipse(3.2, -1.1, 2.4, 1.6) + 'M-5.6 -8.4Q-9.4 -11 -10.6 -14.6L-13.8 -14.4Q-12.8 -9.6 -6.8 -5.8Z' + circle(-12.4, -15.6, 2.6), fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_FLAT_PINK + CAT_MAW + ellipse(-12.4, -15.2, 1.1, 0.8), fill: 'love' },
    { d: CAT_STRIPES, stroke: STRIPE, width: 1.3 },
    { d: CAT_GLARE, stroke: 'outline', width: 1.3 },
    { d: CAT_WHISKERS + CAT_FANGS + 'M-14.4 -17.2L-16.4 -19M-12.6 -18L-13.2 -20.6M-10.6 -17.4L-10 -19.6', stroke: 'outline', width: 0.8 },
  ],
  /** Its back turned, tail flicking: not interested. */
  catSnub: [
    { d: CAT_SIT_BODY, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_BACK_TAIL, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_HEAD, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: 'M-2.6 -21L-2 -17.6M0 -21.8V-18M2.6 -21L2 -17.6M0 -10.2V-2.6M-6.4 -7.4L-4 -6.6M6.4 -7.4L4 -6.6M-11.2 -12.8L-9.6 -12M-12.4 -9L-10.8 -8.6', stroke: STRIPE, width: 1.3 },
    { d: 'M-8 -13.4L-11.6 -12.8M8 -13.4L11.6 -12.8', stroke: 'outline', width: 0.75 },
  ],
  /** Walking, side on, facing left. */
  catWalk: [
    { d: leg(-5, -7.4) + leg(-1.6, -0.4) + leg(4.6, 3.2) + leg(7.8, 10), fill: CAT, stroke: 'outline', width: 1.2 },
    { d: CAT_WALK_TAIL, fill: CAT, stroke: 'outline', width: 1.2 },
    { d: CAT_WALK_BODY, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_WALK_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_WALK_HEAD, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_WALK_PINK, fill: 'love' },
    { d: CAT_WALK_STRIPES, stroke: STRIPE, width: 1.3 },
    { d: CAT_WALK_FACE, stroke: 'outline', width: 1 },
  ],
  /** The other step. */
  catStep: [
    { d: leg(-5, -3.8) + leg(-1.6, -3.2) + leg(4.6, 6.4) + leg(7.8, 6.6), fill: CAT, stroke: 'outline', width: 1.2 },
    { d: CAT_WALK_TAIL, fill: CAT, stroke: 'outline', width: 1.2 },
    { d: CAT_WALK_BODY, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_WALK_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_WALK_HEAD, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_WALK_PINK, fill: 'love' },
    { d: CAT_WALK_STRIPES, stroke: STRIPE, width: 1.3 },
    { d: CAT_WALK_FACE, stroke: 'outline', width: 1 },
  ],
  /** In the air, stretched out. */
  catLeap: [
    { d: CAT_LEAP_LEGS, fill: CAT, stroke: 'outline', width: 1.2 },
    { d: CAT_LEAP_TAIL, fill: CAT, stroke: 'outline', width: 1.2 },
    { d: CAT_LEAP_BODY, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_LEAP_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_LEAP_HEAD, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_LEAP_PINK, fill: 'love' },
    { d: CAT_LEAP_STRIPES, stroke: STRIPE, width: 1.3 },
    { d: CAT_LEAP_FACE, stroke: 'outline', width: 1 },
  ],
  /** Curled up asleep, tail round its nose. */
  catCurl: [
    { d: CAT_CURL, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_CURL_EARS, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_CURL_HEAD, fill: CAT, stroke: 'outline', width: 1.4 },
    { d: CAT_CURL_TAIL, fill: CAT, stroke: 'outline', width: 1.3 },
    { d: CAT_CURL_PINK, fill: 'love' },
    { d: CAT_CURL_STRIPES, stroke: STRIPE, width: 1.3 },
    { d: CAT_CURL_FACE, stroke: 'outline', width: 0.85 },
  ],
  /** Three fresh scratches. */
  catScratch: [
    { d: 'M-4.6 -4.4L0.4 4M-1.2 -5.4L3.8 3M2.2 -6.2L7.2 2', stroke: 'outline', width: 2.8 },
    { d: 'M-4.6 -4.4L0.4 4M-1.2 -5.4L3.8 3M2.2 -6.2L7.2 2', stroke: 'error', width: 1.3 },
  ],

  // ── ice cream ─────────────────────────────────────────────────────────────
  /** A cone with one pink scoop, sprinkles and a cherry on top. */
  iceCone: [
    { d: CONE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: WAFFLE, stroke: 'wood', width: 0.9 },
    { d: SCOOP, fill: 'love', stroke: 'outline', width: O },
    { d: SPRINKLES, stroke: 'spark', width: 1.1 },
    { d: CHERRY_STEM, stroke: 'outline', width: 1.1 },
    { d: CHERRY, fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-5.4 -9.4Q-4.6 -12.6 -1.8 -13.6M0 -17.8Q0.6 -18.6 1.6 -18.6', stroke: 'paper', width: 1.3, opacity: 0.85 },
  ],
  /** A bite out of the side nearest its mouth. */
  iceBitten: [
    { d: CONE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: WAFFLE, stroke: 'wood', width: 0.9 },
    {
      d: 'M-7.8 -3.6C-8.8 -6 -8.6 -7.6 -7.8 -9Q-5.4 -8.4 -5 -10.6Q-6.8 -12 -5.8 -13.8Q-3.6 -15.4 0 -15.4C6 -15.4 9.6 -9 7.8 -3.6' + SCOOP_DRIPS,
      fill: 'love',
      stroke: 'outline',
      width: O,
    },
    { d: 'M2.2 -12.6L3.6 -11.8M4.6 -7.8L5.2 -6.3M-1.4 -7.6L0 -7.1M-5.6 -6.4L-4.6 -5.4', stroke: 'spark', width: 1.1 },
    { d: CHERRY_STEM, stroke: 'outline', width: 1.1 },
    { d: CHERRY, fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-1.2 -13.4Q1 -14.4 3 -14M0 -17.8Q0.6 -18.6 1.6 -18.6', stroke: 'paper', width: 1.3, opacity: 0.85 },
  ],
  /** Most of it gone: a last lump in the cone. */
  iceLast: [
    { d: CONE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: WAFFLE, stroke: 'wood', width: 0.9 },
    { d: 'M-7.6 -3.6Q-7.4 -6 -5 -6.4Q-4.4 -8.6 -1.6 -8.2Q0 -10.6 3 -9.4Q6.6 -8.8 7.6 -3.6' + SCOOP_DRIPS, fill: 'love', stroke: 'outline', width: O },
    { d: 'M1.4 -7.4L2.8 -6.8M4.4 -6L4.8 -4.8', stroke: 'spark', width: 1.1 },
  ],
  /** Nothing but the cone, a smear of pink at its rim. */
  iceEmpty: [
    { d: CONE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: WAFFLE, stroke: 'wood', width: 0.9 },
    { d: 'M-6.8 -3.4Q0 -6 6.8 -3.4Q4.4 -1.4 2 -2.6Q0 -1.2 -2.4 -2.4Q-4.6 -1.2 -6.8 -3.4Z', fill: 'love', stroke: 'outline', width: 1 },
  ],
  /** The scoop on its own, for falling. Its origin is its middle. */
  iceScoop: [
    { d: 'M-7.8 5.4C-9.6 0 -6 -6.4 0 -6.4C6 -6.4 9.6 0 7.8 5.4C6.6 7 5.4 5 4.4 6.6C3.4 8.4 2 6.4 1 7C0 7.8 -1 6 -2.4 6.8C-3.6 7.6 -4.4 5.2 -5.6 6.4C-6.6 7.2 -7.2 6.6 -7.8 5.4Z', fill: 'love', stroke: 'outline', width: O },
    { d: 'M-4.4 -1.6L-2.9 -2.2M2.2 -3.6L3.6 -2.8M4.6 1.2L5.2 2.7M-1.4 1.4L0 1.9', stroke: 'spark', width: 1.1 },
    { d: 'M1.4 -10Q2 -13.2 4.6 -13.8', stroke: 'outline', width: 1.1 },
    { d: circle(1.2, -7.6, 2.6), fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-5.4 -0.4Q-4.6 -3.6 -1.8 -4.6', stroke: 'paper', width: 1.3, opacity: 0.85 },
  ],
  /** What is left of it on the floor. Its origin is the floor. */
  iceSplat: [
    { d: 'M-12.6 0Q-14 -2.6 -9.4 -2.8Q-8.6 -6 -3.4 -5.4Q0 -7.6 3.6 -5.4Q8.8 -6.2 9.4 -2.8Q14.4 -2.4 12.6 0Z', fill: 'love', stroke: 'outline', width: 1.4 },
    { d: circle(-14.6, -3.6, 1.2) + circle(15.2, -5, 1) + circle(11, -7.6, 0.8), fill: 'love', stroke: 'outline', width: 0.8 },
    { d: 'M-6.4 -2.8L-5 -3.4M4.4 -2.4L5.6 -1.6M-1 -1.6L0.4 -1.2', stroke: 'spark', width: 1.1 },
    { d: 'M2.2 -8.4Q3 -11.4 5.4 -12', stroke: 'outline', width: 1.1 },
    { d: circle(2, -6.4, 2.6), fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-7.4 -3.8Q-5 -5.2 -2.4 -4.4', stroke: 'paper', width: 1.2, opacity: 0.8 },
  ],
  /** Melting: the scoop slumping, pink running down the cone. */
  iceMelt: [
    { d: CONE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: WAFFLE, stroke: 'wood', width: 0.9 },
    {
      d: 'M-8.4 -3C-10 -8 -6.4 -13.6 0 -13.6C6.4 -13.6 10 -8 8.4 -3C8 -1 7 2.6 6 1.6Q5.6 -0.6 4.4 -1.2C3.6 -0.6 3.2 5 2 5Q1 4.8 1 -0.8C0 -0.2 -1 -1.6 -2.4 -1C-3.2 1.4 -3.4 3.4 -4.4 3.4Q-5.4 3.2 -5.4 -1C-6.6 -0.8 -7.6 -1 -8.4 -3Z',
      fill: 'love',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-3.8 -8.4L-2.4 -9M2.4 -10.6L3.8 -9.8M4.6 -5.8L5.2 -4.3', stroke: 'spark', width: 1.1 },
    { d: 'M1.6 -17.2Q2.2 -20.4 4.8 -21', stroke: 'outline', width: 1.1 },
    { d: circle(1.4, -14.8, 2.6), fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-5.8 -7.6Q-5 -10.6 -2.2 -11.6', stroke: 'paper', width: 1.3, opacity: 0.85 },
  ],
  /** Further gone: sliding off sideways, pink all down the cone. */
  iceMeltMore: [
    { d: CONE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: WAFFLE, stroke: 'wood', width: 0.9 },
    {
      d: 'M-7.6 -2.4C-9.4 -5 -7 -9.6 -1 -10.2C5.4 -10.6 12.6 -7.4 11.4 -2.2C10.8 0.4 10 3.8 8.8 3.4Q8.4 1.4 7.2 0.6C6 1.4 5.4 9 3.6 9Q2.4 8.8 2.4 1C1 1.6 -0.4 0.2 -1.6 1C-2.4 3.4 -2.2 6.6 -3.4 6.6Q-4.6 6.4 -4.6 0.8C-5.8 0.6 -6.8 -0.6 -7.6 -2.4Z',
      fill: 'love',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-2.4 -6.4L-1 -7M4.4 -7.6L5.8 -6.8M7.6 -3.6L8.2 -2.1', stroke: 'spark', width: 1.1 },
    { d: 'M7.4 -13Q8.6 -15.6 11 -15.8', stroke: 'outline', width: 1.1 },
    { d: circle(7, -10.8, 2.6), fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-4.6 -5.6Q-3 -8 0 -8.4', stroke: 'paper', width: 1.3, opacity: 0.85 },
  ],

  // ── karaoke ───────────────────────────────────────────────────────────────
  /** A handheld microphone, upright. Its origin is where the hand grips it. */
  karaokeMic: [
    { d: 'M0 9.6Q0 15.4 -4 17.4Q-8.4 19.6 -6.4 25', stroke: 'outline', width: 1.6 },
    { d: 'M-3.3 -6.4H3.3L2 9.6Q0 11 -2 9.6Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M-1.6 -4.4L-1 7', stroke: 'paper', width: 1, opacity: 0.45 },
    { d: 'M-3.9 -8H3.9V-5.4H-3.9Z', fill: 'love', stroke: 'outline', width: 1.1 },
    { d: circle(0, -12.2, 5.6), fill: 'metal', stroke: 'outline', width: O },
    { d: MIC_MESH, stroke: 'metalShade', width: 0.8 },
    { d: 'M-3.6 -14.6Q-2.6 -16.6 -0.6 -17', stroke: 'paper', width: 1.3, opacity: 0.9 },
    { d: 'M-1 0.4H1V3.6H-1Z', fill: 'spark', stroke: 'outline', width: 0.7 },
  ],
  /** Feedback screeching out of it: jagged lines. */
  karaokeScreech: [
    { d: FEEDBACK, stroke: 'outline', width: 3.2 },
    { d: FEEDBACK, stroke: 'spark', width: 1.5 },
  ],

  // ── the football ──────────────────────────────────────────────────────────
  /** A football: white, black patches. */
  soccerBall: [
    { d: circle(0, 0, BALL_R), fill: 'paper', stroke: 'outline', width: O },
    { d: BALL_SEAMS, stroke: 'outline', width: 0.8, opacity: 0.7 },
    { d: star(5, 3.1, 2.51, -90) + BALL_PATCHES, fill: 'outline' },
    { d: 'M-4.6 4.6A6.5 6.5 0 0 0 5.6 3.2A7.6 7.6 0 0 1 -4.6 4.6Z', fill: 'outline', opacity: 0.14 },
  ],
  /** Where the ball hit its face: a round red mark. Body coordinates, on the forehead. */
  soccerMark: [
    { d: circle(0, 0, 5.4), fill: 'error', opacity: 0.38 },
    { d: star(5, 2.2, 1.78, -90), stroke: 'error', width: 0.8, opacity: 0.6 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_B: Record<keyof typeof sprites, readonly Shape[]> = sprites;
