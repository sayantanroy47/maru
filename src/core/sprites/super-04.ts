/**
 * Sprite pack for superpower pack 04: a giant at a wall, grapple wires and
 * blades, a clap that raises stone, a snap of flame, a great fang of a sword
 * and a necklace of beads.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 *
 * Long things that are stretched into place (a wire, a line of fire, a column
 * of stone, streaks of energy) are drawn one unit shape long along +x, so the
 * superpower can turn them with `rot` and stretch them with `sx`.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, r2, star } from '../shape-kit';

// ── the giant at the wall ────────────────────────────────────────────────────
// A bolt out of a clear sky, drawn from the point it strikes (the origin) up.
const BOLT =
  'M4 -116L-8 -90L5 -83L-10 -55L4 -49L-7 -24L3 -18L0 0' + 'M-8 -90L-21 -78M-10 -55L-23 -46M4 -49L15 -39M5 -83L14 -74';

// A puff of steam: a knobbly cloud.
const CLOUD = 'M-11 5C-16.5 5 -16.5 -2.4 -11 -2.4C-12 -8.6 -3.6 -11.4 -0.6 -6.8C2.4 -12.4 10.8 -10.4 10.4 -3.6C15.6 -3.6 15.6 5 10.4 5Z';

// A stretch of great stone wall, its top edge at the origin.
const WALL_W = 62;
const WALL_H = 34;
const COURSES = [9, 18, 27];
let joints = '';
for (let row = 0; row < 4; row++) {
  const top = row === 0 ? 1 : (COURSES[row - 1] as number);
  const bottom = row < 3 ? (COURSES[row] as number) : WALL_H;
  for (let x = row % 2 === 0 ? -50 : -40; x < WALL_W; x += 20) joints += `M${x} ${top}V${bottom}`;
}
const WALL_COURSES = COURSES.map((y) => `M${-WALL_W} ${y}H${WALL_W}`).join('') + joints;

// A huge hand gripping the top of the wall: the back of it above the edge, four fingers hooked over.
const GRIP_FINGERS = [-15, -6.6, 1.8, 10.2]
  .map((x) => `M${x} -5V7Q${x} 11.4 ${r2(x + 3.6)} 11.4Q${r2(x + 7.2)} 11.4 ${r2(x + 7.2)} 7V-5Z`)
  .join('');

// Seven tiny people at the foot of the wall, looking up.
const CROWD_X = [-50, -38, -27, -16, 18, 30, 44];
const CROWD = CROWD_X.map((x, i) => circle(x, i % 2 === 0 ? -8.4 : -7.6, 2) + `M${x - 1.8} -5.8H${x + 1.8}V0H${x - 1.8}Z`).join('');
const CROWD_ARMS = 'M-38 -5L-41 -10M-16 -5L-13 -10.5M30 -5L33 -10M44 -5.4L41 -10.4';

// ── grapple wires and blades ─────────────────────────────────────────────────
// One blade, held at the origin, reaching along +x: long, thin, cut square at an angle.
const BLADE = 'M3 -2.2H30L35 2.2H3Z';
// A tall tree trunk, its foot at the origin, running up out of the picture.
const P04_TRUNK = 'M-12 0Q-8 -6 -8.6 -40Q-9 -160 -8 -320H8Q9 -160 8.6 -40Q8 -6 12 0Z';
const P04_BARK = 'M-4 -10Q-5 -60 -3 -110M3 -30Q4 -90 2 -150M-3 -170Q-4 -230 -2 -300M4 -190Q5 -240 3 -290';
// A wooden cut-out of a giant's head and shoulders on two posts, facing right, its feet at the origin;
// the pad on the back of its neck is what the cut takes off.
const P04_GIANT_BODY = 'M-40 -40Q-42 -70 -22 -78L-12 -84H14L24 -78Q44 -70 42 -40Z';
const P04_GIANT_HEAD = 'M-12 -84V-96Q-24 -112 -18 -128Q-8 -142 8 -140Q24 -136 26 -118Q30 -114 28 -108Q24 -104 22 -100Q18 -96 12 -96V-84Z';
const P04_GIANT_SEAMS = 'M-40 -52H42M-38 -64H38M-12 -96H12M-20 -110Q4 -112 26 -112M-16 -124Q4 -126 22 -128';
const P04_PAD = 'M-6 -5H6V5H-6Z';

// ── the clap that raises stone ───────────────────────────────────────────────
const CRACKLE = 'M-8 0L-4.6 -3.2L-1.4 1.8L2.4 -2.6L4.6 1.2L8 -1';
const GROUND_ARC = 'M0 0L4 -2.4L8 1L12 -3L16 0.4L21 -2.2L25 1.6L30 -1.6L34 1L39 -2.8L43 0.4L50 -1';
// A squared column of stone, lying along +x (stood up by turning it -90).
const COLUMN = 'M0 -8H10V-9.4H22V-8H34V-9H44V9H34V8H22V9.4H10V8H0Z';
const FIST_FINGERS = [-13, -6.5, 0, 6.5]
  .map((x) => `M${x} -13V-21L${r2(x + 1.6)} -23H${r2(x + 4.9)}L${r2(x + 6.5)} -21V-13Z`)
  .join('');
const COLUMN_RIDGES = 'M10 -8V8M22 -8V8M34 -8V8M5 -8V8M28 -8V8';

// ── the snap of flame ────────────────────────────────────────────────────────
const CUFF = 'M-7 9H7.4V14H-7Z';
const GLOVE_BACK = 'M-7.4 9.4V0.6Q-7.4 -3.6 -3.4 -3.6H4.4Q8.4 -3.6 8.4 0.6V9.4Z';
const MARK = circle(0.5, 3.4, 4) + 'M0.5 0.6Q2.8 3.6 0.5 6Q-1.8 3.6 0.5 0.6Z';
// Ready: the first finger straight up, the middle finger bent over so its tip
// presses on the thumb's tip (a closed loop that says "about to snap"), the
// last two folded down.
const READY_FINGERS =
  'M-7 -2V-13Q-7 -15.4 -4.6 -15.4Q-2.2 -15.4 -2.2 -13V-2Z' +
  'M-2.2 -2V-8.6Q-2.2 -12.6 2 -12.8Q5.4 -12.9 6.6 -10.6Q4.4 -9.8 2.6 -8V-2Z' +
  'M2.6 -2V-4.4Q2.6 -6.2 4.6 -6.2Q6.6 -6.2 6.6 -4.4V-2Z' +
  'M8 3Q12.8 -2 11.2 -8.6Q10 -11.8 6.8 -11.4Q8.8 -7 6.8 -2.4Z';
// Snapped: the middle finger struck down onto the heel of the thumb, the thumb
// flicked out forward, the last two folded; only the first finger stands up.
const SNAP_FINGERS =
  'M-7 -2V-13Q-7 -15.4 -4.6 -15.4Q-2.2 -15.4 -2.2 -13V-2Z' +
  'M-2.2 -2Q-2.2 -6.4 1.8 -6.4Q5.4 -6.4 5.4 -2Z' +
  'M8 3.6Q13.4 1.6 16.4 -2.4Q17.4 -4.6 15.4 -5.2Q11.8 -3.4 7.6 -2.4Z';
/** The snap itself: little flick marks where the middle finger struck. */
const SNAP_MARKS = 'M5.6 -9.6Q8.6 -12 11.6 -10.4M7.4 -13.4Q11.2 -16 15 -13.2M-0.4 -9.6L1.8 -12.6';
// A roiling ball of fire: two drawings to flick between.
const FIRE_A = 'M-22 4C-28 -6 -18 -12 -14 -14C-14 -24 -2 -26 2 -20C8 -28 20 -22 18 -12C28 -12 28 0 22 4C28 12 18 22 10 18C6 26 -8 26 -10 18C-20 22 -28 12 -22 4Z';
const FIRE_A_MID = 'M-14 4C-18 -4 -10 -8 -8 -9C-6 -16 2 -16 4 -11C10 -15 16 -10 13 -4C18 0 16 8 11 9C8 15 -2 15 -4 10C-12 13 -18 9 -14 4Z';
const FIRE_B = 'M-24 -2C-26 -12 -14 -14 -10 -18C-6 -28 8 -26 10 -18C20 -22 26 -10 22 -4C30 2 24 14 16 14C14 24 0 26 -4 20C-14 24 -22 16 -20 8C-28 6 -28 0 -24 -2Z';
const FIRE_B_MID = 'M-15 -1C-16 -8 -8 -9 -6 -12C-3 -17 5 -16 6 -11C12 -13 15 -6 13 -2C17 2 13 9 9 9C7 14 0 15 -3 12C-9 14 -14 9 -12 5C-17 4 -17 0 -15 -1Z';
const DUMMY_SACK = 'M-8 -28H8L6.6 -9H-6.6Z';
// A white glove seen side-on, its wrist at the origin, pointing along +x at
// the target: the first finger straight out, the thumb pressed hard against
// the tip of the middle finger, the last two folded under.
const P04_CUFF = 'M-12.4 -7.4L-3 -6.2V7L-12.4 8.4Q-14.2 0.5 -12.4 -7.4Z';
const P04_HAND = 'M-3.8 -6.6Q4 -9.2 11 -7.8Q14.8 -6.8 14.8 -3L14.6 3.4Q13.2 7.6 7 7.8Q1 8.2 -3.8 7Z';
const P04_INDEX = 'M10.6 -7.9H22.4Q25.6 -7.7 25.6 -5.5Q25.6 -3.2 22.4 -3.2H12Z';
// Ready: the middle finger curled down so its tip presses on the tip of the thumb.
const P04_MIDDLE_READY = 'M13.4 -3.6Q19.8 -3.6 20.4 1.4Q20.6 5.4 17.4 5.8Q15 5.8 14.8 3.4Q14.8 0.8 13.2 0.6Z';
const P04_THUMB_READY = 'M0.6 4.4Q8 10.8 16 8.8Q19 8 18.4 5.8Q17 4.4 14.2 5.6Q8 6.8 3.4 2.8Z';
const P04_FOLDED = 'M11.6 0.8Q16 1.4 15.8 4.6Q15 6.8 12 6Z';
// Snapped: the middle finger struck down into the palm, the thumb flicked out forward.
const P04_MIDDLE_SNAP = 'M13.4 -3.6Q17.8 -3.4 17.8 0.6Q17.8 3.8 14.6 3.6L13.2 3.2Z';
const P04_THUMB_SNAP = 'M0.6 4.4Q9 9 18.4 4.2Q22 2.4 21 0.2Q19.6 -1.2 16.8 0.6Q10 3.8 3.4 2.8Z';
const P04_SNAP_LINES = 'M19.6 6.6Q23.4 8.4 25.4 12M17.6 9Q18.8 12.4 18.6 15.4M22 4Q25.6 4 28.6 6';
// The red circle on the back of the glove, with a little flame in it.
const P04_MARK = circle(4.6, 0, 4.1);
const P04_MARK_FLAME = 'M4 -3.4Q4.6 -1.6 5.6 -1.2Q5.6 -2.4 5.2 -3Q7.4 -1.2 6.9 1Q6.4 2.9 4.6 2.9Q2.6 2.9 2.3 1Q2 -1 4 -3.4Z';
// A roiling ball of flame and its hot heart, for the far target.
const P04_FLAME_TONGUES =
  'M-20 -14Q-22 -26 -12 -30Q-14 -22 -8 -20ZM4 -24Q6 -36 16 -36Q10 -30 12 -22ZM20 -10Q30 -16 32 -26Q34 -12 26 -4ZM-28 4Q-36 -2 -36 -12Q-28 -6 -22 -4Z';
const P04_SMOKE_TOP = 'M-22 -18C-26 -26 -16 -32 -10 -28C-8 -36 6 -38 8 -30C16 -34 26 -28 22 -18C14 -22 -14 -22 -22 -18Z';
const DUMMY_TIES = 'M-7.6 -22H7.6M-7 -15H7M-6 -36.4L-8.4 -40M6 -36.4L8.4 -40M0 -40V-43.4';

// ── the great fang of a sword ────────────────────────────────────────────────
const RUSTY = 'M1.6 -1.6L11 -1.9L12 -1.1L13.2 -2L22 -2.3L23.4 -1.5L25 -2.4L29.4 -1.4L30.4 0.2L1.6 1.4Z';
const FANG = 'M5 -6.4Q28 -9 48 -7.4Q56 -7.4 63 -15Q63 -2 54 4.6Q40 11 20 10.4Q10 10 5 7Z';
const FUR =
  'M0.4 -8.6Q-3.4 -11 -0.8 -13.4Q3 -12.8 4 -10.2Q7 -12.8 9 -9Q12.4 -7.6 9.6 -3.6Q12.8 -1 9.6 2.4Q12.8 5.6 8.8 7.6Q8.2 12 4.4 10.4Q1 13.4 -0.6 10Q-4 9 -1.2 6.4Q-3.8 3.2 -0.8 1Q-3.6 -2.2 -0.8 -4.4Q-3.4 -6.6 0.4 -8.6Z';
// Four rents of energy torn along the ground, each a long tapered streak.
const SCAR_ROWS = [-14, -5, 4, 13];
const SCAR_LEN = [56, 60, 58, 54];
const SCAR = (grow: number, half: number): string =>
  SCAR_ROWS.map((y, i) => {
    const len = (SCAR_LEN[i] as number) + grow;
    const lift = -1.6 * (i - 1.5);
    return `M0 ${y}C${r2(len * 0.3)} ${r2(y - half)} ${r2(len * 0.7)} ${r2(y + lift - half * 0.7)} ${len} ${r2(y + lift)}C${r2(len * 0.7)} ${r2(y + lift + half * 0.7)} ${r2(len * 0.3)} ${r2(y + half)} 0 ${y}Z`;
  }).join('');
// The swing's trail: a crescent from overhead round to the front.
const SLASH = 'M-6 -50A50 50 0 0 1 46 18L38 14A42 42 0 0 0 -6 -42Z';
// Wind spiralling round the blade where the power gathers.
const SWIRL = 'M-14 -2Q-12 -14 2 -12Q14 -10 12 0M-8 6Q4 14 14 4M-16 8Q-20 -6 -8 -12M6 -16Q20 -14 20 -2';
// A rent of golden energy torn through the air and along the ground, one unit
// (50) long along +x from its thin tail at the origin to its blunt, bright head.
const P04_RENT = 'M0 -1.4C10 -2.8 26 -4.8 40 -5.2Q49 -4.4 52 0Q49 4.4 40 5.2C26 4.8 10 2.8 0 1.4Z';
const P04_RENT_CORE = 'M2 -0.5C14 -1.4 30 -2.2 40 -2.3Q47 -1.6 49 0Q47 1.6 40 2.3C30 2.2 14 1.4 2 0.5Z';
const P04_RENT_TICKS = 'M14 -2.6L18 -7L21 -3M27 3.6L31 8L34 4M37 -4.4L41 -9L44 -4.6M20 2.4L23 5.6';
// A furrow ripped in the ground, one unit long along +x.
const P04_FURROW = 'M0 0Q20 -3.6 50 -3L52 0L50 3Q20 3.6 0 0Z';
// The target: a great crag of rock standing on the ground (the origin), and what is left of it.
const P04_CRAG = 'M-36 0L-32 -22L-22 -40L-8 -52L6 -60L20 -48L30 -32L35 -14L38 0Z';
const P04_CRAG_SHADE = 'M6 -60L20 -48L30 -32L35 -14L38 0H14L19 -20L15 -40Z';
const P04_CRAG_FACETS = 'M-22 -40L-8 -26L-12 0M-8 -52L-8 -26M6 -60L15 -40M-8 -26L19 -20M-32 -22L-8 -26M15 -40L19 -20';
const P04_STUMP = 'M-36 0L-33 -16L-25 -11L-19 -22L-10 -13L-2 -20L6 -10L14 -19L22 -8L29 -15L38 0Z';
const P04_SHARD_A = 'M-11 -3L-2 -10L2 -9L11 -2L8 8L-3 9L-10 3Z';
const P04_SHARD_B = 'M-14 -1L-4 -6L4 -5L14 -1L10 5L-2 6L-12 3Z';
const P04_DENT_CRACKS = 'M-30 -0.6L-36 -2.4L-42 -0.4L-49 -2.8L-55 -0.8L-62 -2M30 -0.6L37 -2.6L43 -0.6L50 -3L56 -1L63 -2.4';
const P04_DENT_BRANCHES = 'M-42 -0.4L-45 -6L-49 -8M-55 -0.8L-57 -5M37 -2.6L39 -7L43 -9M50 -3L53 -7.4M-24 -1L-26 -5M24 -1L27 -5.6';
const P04_DENT_CHIPS = 'M-36 0L-34 -3L-31 -2.4L-30 0Z' + 'M33 0L35 -3.4L38 -2L39 0Z' + 'M-52 0L-51 -2L-48.6 -1.6L-48 0Z' + 'M47 0L48.4 -2.4L51 -1.8L51.4 0Z';
const P04_STUMP_EDGE = 'M-33 -16L-25 -11L-19 -22L-10 -13L-2 -20L6 -10L14 -19L22 -8L29 -15';
// The trail of the great overhead swing: a crescent from behind its head round to the ground in front.
const p04Arc = (r0: number, r1: number, a0: number, a1: number): string => {
  const p = (r: number, a: number): string => `${r2(r * Math.cos((a * Math.PI) / 180))} ${r2(r * Math.sin((a * Math.PI) / 180))}`;
  return `M${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0 + 10, a0)}Z`;
};
// The seams in the wind it aims along: golden streamers twisting in the air.
const P04_SEAMS = 'M-34 -8Q-18 -20 -2 -8T30 -10M-30 4Q-12 -6 6 6T38 2M-22 16Q-6 8 10 18T34 14';

// ── the necklace of beads ────────────────────────────────────────────────────
// The beads hang low round its middle, from side to side, well below its mouth.
const NECK_A = { x: -24.4, y: 8 };
const NECK_C = { x: 0, y: 40 };
const NECK_B = { x: 24.4, y: 8 };
const NECKLACE_ARC = `M${NECK_A.x} ${NECK_A.y}Q${NECK_C.x} ${NECK_C.y} ${NECK_B.x} ${NECK_B.y}`;
// Pale fang-shaped beads among the dark ones: fat curled commas, so they never read as teeth.
const FANG_AT = new Set([3, 6, 9]);
let beads = '';
let beadShine = '';
let fangs = '';
for (let i = 0; i <= 12; i++) {
  const t = i / 12;
  const u = 1 - t;
  const x = r2(u * u * NECK_A.x + 2 * u * t * NECK_C.x + t * t * NECK_B.x);
  const y = r2(u * u * NECK_A.y + 2 * u * t * NECK_C.y + t * t * NECK_B.y);
  if (FANG_AT.has(i)) {
    fangs += `M${r2(x - 2.6)} ${y}A2.6 2.6 0 1 1 ${r2(x + 2.6)} ${y}Q${r2(x + 2.6)} ${r2(y + 5)} ${r2(x - 1.8)} ${r2(y + 7)}Q${r2(x - 0.4)} ${r2(y + 4)} ${r2(x - 2.6)} ${y}Z`;
  } else {
    beads += circle(x, y, 2.7);
    beadShine += circle(r2(x - 0.9), r2(y - 1), 0.75);
  }
}
const EARS = 'M-15.6 -20Q-22 -31 -18.6 -40Q-10 -36.4 -4.6 -25.4Z' + 'M15.6 -20Q22 -31 18.6 -40Q10 -36.4 4.6 -25.4Z';
const EARS_INNER = 'M-14 -22.4Q-18 -30 -17 -35.6Q-11.6 -32.6 -8.4 -25.6Z' + 'M14 -22.4Q18 -30 17 -35.6Q11.6 -32.6 8.4 -25.6Z';

// ── the giant at the wall, drawn at the scale of the world ──────────────────
// A great stone wall seen from the town side, its top edge at the origin and
// its foot on the ground 140 below, 440 wide.
const P04_WALL_HALF = 220;
const P04_WALL_H = 146;
const P04_ROWS = [26, 50, 74, 98, 122];
let p04Joints = '';
let p04Bevels = '';
for (let row = 0; row < 6; row++) {
  const top = row === 0 ? 2 : (P04_ROWS[row - 1] as number);
  const bottom = row < 5 ? (P04_ROWS[row] as number) : P04_WALL_H;
  for (let x = row % 2 === 0 ? -196 : -224; x < P04_WALL_HALF; x += 56) {
    p04Joints += `M${x} ${top}V${bottom}`;
    p04Bevels += `M${x + 4} ${top + 4}H${x + 30}`;
  }
}
const P04_COURSES = P04_ROWS.map((y) => `M${-P04_WALL_HALF} ${y}H${P04_WALL_HALF}`).join('') + p04Joints;
const P04_STREAKS = [-170, -96, -40, 30, 88, 150, 196]
  .map((x, i) => `M${x} 4Q${x + 3} ${30 + 14 * (i % 3)} ${x - 2} ${56 + 22 * (i % 2)}`)
  .join('');
const P04_CRACKS = 'M-128 40L-122 52L-130 61L-124 72M62 20L57 31L64 40M170 80L176 92L169 100L174 112M-20 100L-14 109L-22 118';

// The giant's head, skinless, about the size of the body (radius 26) before it is scaled up:
// tall and gaunt, a heavy brow over deep sockets, cheek hollows, and a lipless grin of bare teeth
// with the strap of cheek muscle running down over the back teeth on either side.
const P04_SKULL = 'M0 -34C16 -34 27 -24 27 -8C27 4 25 12 22 20C19 28 12 34 0 35C-12 34 -19 28 -22 20C-25 12 -27 4 -27 -8C-27 -24 -16 -34 0 -34Z';
const P04_SKULL_SHADE = 'M10 -32C21 -27 27 -18 27 -8C27 4 25 12 22 20C19 28 12 34 3 35C13 27 18.6 16 19.6 4C20.6 -10 17 -24 10 -32Z';
const P04_HOLLOWS = ellipse(-19.4, 13, 5.6, 8.6) + ellipse(19.4, 13, 5.6, 8.6);
const P04_FIBRES =
  'M-3.6 -33Q-4.6 -24 -3.6 -14M3.6 -33Q4.6 -24 3.6 -14M-10.4 -31.4Q-11.6 -22 -9.6 -14M10.4 -31.4Q11.6 -22 9.6 -14M-17.4 -27.4Q-19 -20 -16.6 -12.6M17.4 -27.4Q19 -20 16.6 -12.6' +
  'M-22.6 -4Q-25 6 -21 15M22.6 -4Q25 6 21 15M-26 2Q-26.6 12 -22.6 21M26 2Q26.6 12 22.6 21M-17 5Q-20 12 -19.6 20M17 5Q20 12 19.6 20' +
  'M-9 29Q0 32.4 9 29M-14 26Q-12 31 -6 33M14 26Q12 31 6 33';
const P04_FIBRES_LIT = 'M-6.6 -32Q-7.8 -24 -6.4 -15M-13.6 -29.6Q-15 -22 -13 -14M-24 -9Q-26.4 2 -24 10M0 -33.6V-25';
const P04_BROW = 'M-24 -10Q-13 -18.6 -2.4 -9.6Q0 -8.4 2.4 -9.6Q13 -18.6 24 -10L23 -4.6Q13 -11.6 2.4 -4.6Q0 -3.4 -2.4 -4.6Q-13 -11.6 -23 -4.6Z';
const P04_SOCKET_SHADE = ellipse(-10.2, -2.6, 9, 8.4) + ellipse(10.2, -2.6, 9, 8.4);
const P04_SOCKETS = ellipse(-10.2, -0.6, 6.2, 5) + ellipse(10.2, -0.6, 6.2, 5);
const P04_NOSE = 'M-1.4 -5L-2.4 5.4L-5 8.4Q-4.4 10.6 -1.4 9.4L0 10.2L1.4 9.4Q4.4 10.6 5 8.4L2.4 5.4L1.4 -5Z';
const P04_GUMS = 'M-18.6 10.6Q0 6.8 18.6 10.6L17.8 26Q0 29 -17.8 26Z';
const P04_TEETH = 'M-17 12.2Q0 9 17 12.2L16.6 18Q0 16.4 -16.6 18ZM-16.6 18.8Q0 17.4 16.6 18.8L15.6 24.4Q0 26.6 -15.6 24.4Z';
const P04_TEETH_LINES =
  [-13.2, -9.8, -6.4, -3.2, 0, 3.2, 6.4, 9.8, 13.2].map((x) => `M${x} ${r2(10.4 + 0.006 * x * x)}V${r2(17.2 + 0.003 * x * x)}M${x} ${r2(18.2 + 0.002 * x * x)}V${r2(25.4 - 0.004 * x * x)}`).join('') +
  'M-16.6 18.4Q0 17 16.6 18.4';
const P04_STRAPS = 'M-20.4 3Q-15.6 13 -16.4 28.6L-12.6 29.4Q-11.8 15 -15.6 2.4Z' + 'M20.4 3Q15.6 13 16.4 28.6L12.6 29.4Q11.8 15 15.6 2.4Z';
const P04_STRAP_LINES = 'M-18.4 5Q-14.8 14 -14.8 28M-16.6 4Q-13.4 14 -13.6 28.6M18.4 5Q14.8 14 14.8 28M16.6 4Q13.4 14 13.6 28.6';

// The giant's hand over the top of the wall (the origin is the wall's edge):
// a low back of the hand on top, the knuckles at the edge, four long bony
// fingers hooked over and down the face, the thumb round the side.
/** Each finger: the centre of its knuckle, its length, and how far it splays (sideways drift per unit down). */
const P04_FINGER_X = [-17.2, -6.8, 3.6, 14];
const P04_FINGER_L = [20, 24, 23, 18];
const P04_FINGER_S = [-0.16, -0.05, 0.05, 0.15];
const p04Along = (fn: (cx: number, l: number, at: (dx: number, y: number) => string) => string): string =>
  P04_FINGER_X.map((cx, i) => {
    const l = P04_FINGER_L[i] as number;
    const s = P04_FINGER_S[i] as number;
    return fn(cx, l, (dx, y) => `${r2(cx + dx + s * y)} ${r2(y)}`);
  }).join('');
// Tapering from a broad knuckle to a narrow hooked tip, with a bulge at the joint.
const P04_FINGERS = p04Along((_cx, l, at) => {
  const j = 0.45 * l;
  return (
    `M${at(-4.9, -1)}Q${at(0, -8.6)} ${at(4.9, -1)}L${at(4.5, j)}Q${at(5.2, j + 2)} ${at(4.2, j + 4)}` +
    `L${at(3.1, l - 3)}Q${at(0.4, l + 2.2)} ${at(-3.1, l - 3)}L${at(-4.2, j + 4)}Q${at(-5.2, j + 2)} ${at(-4.5, j)}Z`
  );
});
const P04_FINGER_SHADE = p04Along((_cx, l, at) => `M${at(0.6, -4)}Q${at(4, -3)} ${at(4.9, -1)}L${at(3.1, l - 3)}Q${at(1.8, l)} ${at(0.6, l - 1)}Z`);
const P04_FINGER_SHADOW = p04Along((_cx, l, at) => `M${at(-3, 2)}L${at(7, 2)}L${at(6, l + 3)}Q${at(2, l + 8)} ${at(-2, l + 3)}Z`);
const P04_FINGER_STRANDS = p04Along((_cx, l, at) => `M${at(-2, 1)}Q${at(-2.6, l * 0.5)} ${at(-1.6, l - 3)}`);
const P04_FINGER_JOINTS = p04Along((_cx, l, at) => `M${at(-3.6, 0.45 * l + 2)}Q${at(0, 0.45 * l + 3.6)} ${at(3.6, 0.45 * l + 2)}`);
const P04_HAND_BACK = 'M-23 0Q-24 -8 -16 -12Q-6 -15.4 6 -14Q16 -12.4 20 -7Q22 -3 20.6 0Z';
const P04_THUMB = 'M-23 -6Q-31 -4.6 -32.4 4Q-33 12 -28.6 13.4Q-24.6 14 -24.8 8.6L-23 1Z';
const P04_TENDONS = 'M-12 -11Q-14 -6 -16 -1M-3 -14Q-5 -7 -6 -1M6 -13.6Q5 -7 4 -1M14 -10Q14 -5 14.4 -1';
const P04_WALL_CRACKS = 'M-23 21L-26 26L-24 31M-9 25L-11 30M2 25L4 31L2 35M12 19L15 24M-30 15L-35 18';

// A bolt out of a clear sky, from where it strikes (the origin) up, 250 tall.
const P04_BOLT = 'M10 -250L-14 -200L8 -188L-20 -132L4 -120L-16 -66L6 -56L-8 -18L3 -12L0 0' + 'M-14 -200L-36 -178L-44 -160M-20 -132L-40 -112M4 -120L26 -100L30 -86M-16 -66L-30 -50';

// A great billow of steam, about 30 across.
const P04_BILLOW = 'M-24 10C-32 10 -33 -1 -25 -3C-28 -14 -15 -20 -8 -13C-6 -24 10 -25 12 -14C19 -20 30 -12 25 -3C33 -1 32 10 24 10Z';
const P04_BILLOW_SHADE = 'M-25 10C-30 9 -30 3 -24 2C-14 7 -4 5 2 2C9 6 18 7 25 2C31 4 30 10 24 10Z';


// ── the clap that raises stone, drawn for the wide shot ─────────────────────
// Lightning crawling along the ground, one unit (50) long along +x: two shapes to flick between.
const P04_BOLT_A = 'M0 0L4 -2.6L7 1.2L11 -3.4L15 0.4L19 -2L23 2L27 -2.8L31 0.6L35 -1.8L39 2.2L43 -2.4L47 0.8L50 0' + 'M11 -3.4L13 -7M27 -2.8L26 -6.6L29 -8M39 2.2L41 5.4';
const P04_BOLT_B = 'M0 0L3 2L7 -2.2L10 1.6L14 -3L18 0.8L22 -1.6L26 2.4L30 -2.2L34 1.4L38 -3L42 0.4L46 -1.6L50 0' + 'M14 -3L15 -6.8M30 -2.2L32 -6M42 0.4L44 3.8L43 6';
// A squared spike of stone thrust up out of the ground, its foot at the origin.
const P04_SPIKE = 'M-10 0V-30L-7.6 -33V-41L-3 -50L0 -56L3 -50L7.6 -41V-33L10 -30V0Z';
const P04_SPIKE_SHADE = 'M0 -56L3 -50L7.6 -41V-33L10 -30V0H2.4V-30L1.2 -41Z';
// A crack torn in the ground, one unit (50) long along +x.
const P04_CRACK = 'M0 0L5 1.6L9 -0.8L14 1.4L19 -1.2L24 1L29 -0.6L34 1.6L39 -1L44 1.2L50 0' + 'M14 1.4L16 4M29 -0.6L31 -3M39 -1L40 2.6';

const sprites = {
  /** A clear summer sky: a wide soft wash of blue, paler towards the horizon. */
  p04Sky: [
    { d: ellipse(0, 0, 320, 200), fill: 'softCyan', opacity: 0.5 },
    { d: ellipse(0, 70, 300, 110), fill: 'softWhite', opacity: 0.22 },
  ],
  /** A great stone wall seen from the town side: its top edge at the origin, its foot 140 below, 440 wide. */
  p04Wall: [
    { d: `M${-P04_WALL_HALF} 0H${P04_WALL_HALF}V${P04_WALL_H}H${-P04_WALL_HALF}Z`, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: `M${-P04_WALL_HALF} 0H${P04_WALL_HALF}V${P04_WALL_H}H${-P04_WALL_HALF}Z`, fill: 'fxBrown', opacity: 0.2 },
    { d: `M${-P04_WALL_HALF} 60H${P04_WALL_HALF}V${P04_WALL_H}H${-P04_WALL_HALF}Z`, fill: 'fxBlack', opacity: 0.1 },
    { d: `M${-P04_WALL_HALF} 100H${P04_WALL_HALF}V${P04_WALL_H}H${-P04_WALL_HALF}Z`, fill: 'fxBlack', opacity: 0.1 },
    { d: P04_STREAKS, stroke: 'fxBlack', width: 4, opacity: 0.1 },
    { d: P04_COURSES, stroke: 'outline', width: 1.6, opacity: 0.4 },
    { d: p04Bevels, stroke: 'fxWhite', width: 1.4, opacity: 0.22 },
    { d: P04_CRACKS, stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: `M${-P04_WALL_HALF} 2H${P04_WALL_HALF}V12H${-P04_WALL_HALF}Z`, fill: 'fxBlack', opacity: 0.16 },
    { d: `M${-P04_WALL_HALF - 4} -8H${P04_WALL_HALF + 4}V2H${-P04_WALL_HALF - 4}Z`, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: `M${-P04_WALL_HALF - 4} -8H${P04_WALL_HALF + 4}V2H${-P04_WALL_HALF - 4}Z`, fill: 'fxBrown', opacity: 0.2 },
    { d: `M${-P04_WALL_HALF - 2} -5.6H${P04_WALL_HALF + 2}`, stroke: 'fxWhite', width: 2, opacity: 0.55 },
    { d: `M${-P04_WALL_HALF} ${P04_WALL_H - 8}H${P04_WALL_HALF}V${P04_WALL_H}H${-P04_WALL_HALF}Z`, fill: 'fxBlack', opacity: 0.22 },
    { d: `M${-P04_WALL_HALF - 30} ${P04_WALL_H}H${P04_WALL_HALF + 30}`, stroke: 'outline', width: 2.4 },
  ],
  /** A giant's skinless head, the size of the body before it is scaled: red muscle, deep sockets, bare teeth. */
  p04GiantHead: [
    { d: P04_SKULL, fill: 'fxRed', stroke: 'outline', width: O },
    { d: P04_SKULL_SHADE, fill: 'fxBlack', opacity: 0.3 },
    { d: P04_HOLLOWS, fill: 'fxBlack', opacity: 0.22 },
    { d: P04_FIBRES, stroke: 'fxBlack', width: 1, opacity: 0.32 },
    { d: P04_FIBRES_LIT, stroke: 'fxPink', width: 1.2, opacity: 0.7 },
    { d: P04_SOCKET_SHADE, fill: 'fxBlack', opacity: 0.32 },
    { d: P04_BROW, fill: 'fxBlack', opacity: 0.5 },
    { d: P04_SOCKETS, fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: circle(-9.4, 0.4, 1.5) + circle(9.4, 0.4, 1.5), fill: 'fxWhite' },
    { d: P04_NOSE, fill: 'fxBlack', opacity: 0.55 },
    { d: P04_GUMS, fill: 'fxPink', stroke: 'outline', width: 1.2 },
    { d: P04_TEETH, fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: P04_TEETH_LINES, stroke: 'outline', width: 0.75, opacity: 0.7 },
    { d: P04_STRAPS, fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: P04_STRAP_LINES, stroke: 'fxBlack', width: 0.7, opacity: 0.4 },
    { d: 'M-21 -22Q-14 -31 -3 -33M-25.6 -4Q-26 -12 -23.6 -18', stroke: 'fxWhite', width: 1.8, opacity: 0.38 },
  ],
  /** The giant's hand gripping the top of the wall (the origin is the wall's edge), fingers hooked over and down. */
  p04Grip: [
    { d: P04_FINGER_SHADOW, fill: 'fxBlack', opacity: 0.3 },
    { d: P04_WALL_CRACKS, stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: P04_HAND_BACK, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M8 -13.8Q16 -12.4 20 -7Q22 -3 20.6 0H9Z', fill: 'fxBlack', opacity: 0.25 },
    { d: P04_TENDONS, stroke: 'fxBlack', width: 1.3, opacity: 0.3 },
    { d: P04_THUMB, fill: 'fxRed', stroke: 'outline', width: O },
    { d: P04_FINGERS, fill: 'fxRed', stroke: 'outline', width: O },
    { d: P04_FINGER_SHADE, fill: 'fxBlack', opacity: 0.22 },
    { d: P04_FINGER_STRANDS, stroke: 'fxPink', width: 1, opacity: 0.65 },
    { d: P04_FINGER_JOINTS, stroke: 'outline', width: 0.9, opacity: 0.55 },
    { d: 'M-15 -11Q-5 -14.4 6 -13M-30.4 2Q-30 -2.6 -26 -4', stroke: 'fxWhite', width: 1.5, opacity: 0.4 },
  ],
  /** A bolt of lightning from a clear sky, 250 tall, from where it strikes (the origin) up. */
  p04Bolt: [
    { d: P04_BOLT, stroke: 'fxGold', width: 18, opacity: 0.22 },
    { d: P04_BOLT, stroke: 'fxOrange', width: 8, opacity: 0.55 },
    { d: P04_BOLT, stroke: 'fxGold', width: 5 },
    { d: P04_BOLT, stroke: 'fxWhite', width: 2.2 },
  ],
  /** A great billow of white steam with a soft edge and a grey underside. Let it rise, swell and thin out. */
  p04Billow: [
    { d: circle(0, -2, 36), fill: 'softWhite', opacity: 0.6 },
    { d: P04_BILLOW, fill: 'fxWhite', opacity: 0.96 },
    { d: P04_BILLOW_SHADE, fill: 'fxGrey', opacity: 0.28 },
    { d: 'M-16 -6Q-12 -12 -5 -10M7 -11Q12 -15 17 -8M-4 4Q4 1 12 4', stroke: 'fxGrey', width: 1.4, opacity: 0.3 },
    { d: circle(-6, -8, 7) + circle(9, -7, 6), fill: 'softWhite', opacity: 0.9 },
  ],
  /** A bolt of yellow lightning out of a clear sky, from where it strikes (the origin) up. */
  skyBolt: [
    { d: BOLT, stroke: 'fxOrange', width: 11, opacity: 0.35 },
    { d: BOLT, stroke: 'fxGold', width: 5 },
    { d: BOLT, stroke: 'fxWhite', width: 1.9 },
    { d: star(8, 11, 4.4), fill: 'fxGold', stroke: 'fxOrange', width: 1.2 },
    { d: star(8, 6, 2.4), fill: 'fxWhite' },
  ],
  /** A thick puff of white steam. Let it rise, grow and fade. */
  steamPuff: [
    { d: CLOUD, fill: 'fxWhite', opacity: 0.78 },
    { d: CLOUD, stroke: 'fxGrey', width: 1.2, opacity: 0.8 },
    { d: 'M-8 2.6Q0 5.6 8 2.6', stroke: 'fxGrey', width: 1.1, opacity: 0.55 },
  ],
  /** A grey puff of smoke. */
  smokePuff: [
    { d: CLOUD, fill: 'fxGrey', opacity: 0.85 },
    { d: CLOUD, stroke: 'outline', width: 1, opacity: 0.45 },
    { d: 'M-8 2.6Q0 5.6 8 2.6', stroke: 'fxWhite', width: 1, opacity: 0.35 },
  ],
  /** A stretch of great stone wall, its top edge at the origin. */
  greatWall: [
    { d: `M${-WALL_W} 0H${WALL_W}V${WALL_H}H${-WALL_W}Z`, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: `M${-WALL_W} 22H${WALL_W}V${WALL_H}H${-WALL_W}Z`, fill: 'fxBlack', opacity: 0.16 },
    { d: `M${-WALL_W} 1H${WALL_W}V5H${-WALL_W}Z`, fill: 'fxWhite', opacity: 0.2 },
    { d: WALL_COURSES, stroke: 'outline', width: 1, opacity: 0.42 },
    { d: `M${-WALL_W - 3} -5H${WALL_W + 3}V1H${-WALL_W - 3}Z`, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: `M${-WALL_W - 1.5} -3.4H${WALL_W + 1.5}`, stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
  ],
  /** A huge red hand gripping the top of the wall, fingers hooked over the edge (the origin). */
  giantGrip: [
    { d: 'M-18 1C-20 -8 -16 -19 -6 -23C4 -26.4 15 -21 18.4 -10L19 1Z', fill: 'fxRed', stroke: 'outline', width: O },
    { d: GRIP_FINGERS, fill: 'fxRed', stroke: 'outline', width: O },
    {
      d: 'M-12 -16Q-6 -10 -8 -2M-3 -20Q0 -12 -1 -2M6 -20Q8.4 -12 6 -2M13 -14Q14.4 -8 13 -2M-11.4 0V8M-3 0V8M5.4 0V8M13.8 0V8',
      stroke: 'fxPink',
      width: 1.2,
      opacity: 0.9,
    },
    { d: 'M-10 -18Q-2 -22.6 8 -19.6', stroke: 'fxWhite', width: 1.5, opacity: 0.45 },
  ],
  /** Strands of muscle over a giant's brow and cheeks, drawn on the body at its own size. */
  giantFibres: [
    {
      d: 'M-6 -25Q-3.6 -19 -4.6 -14M0 -25.6V-15M6 -25Q3.6 -19 4.6 -14M-23 -8Q-19.6 0 -21.4 9M-19 -12Q-16.6 -6 -17 0M23 -8Q19.6 0 21.4 9M19 -12Q16.6 -6 17 0',
      stroke: 'fxPink',
      width: 1.5,
      opacity: 0.85,
    },
  ],
  /** Tiny people at the foot of the wall, looking up. */
  tinyCrowd: [
    { d: CROWD, fill: 'ink' },
    { d: CROWD_ARMS, stroke: 'ink', width: 1.2 },
  ],

  /** A tall tree trunk, its foot at the origin, running up out of the picture. */
  p04Trunk: [
    { d: P04_TRUNK, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M2 -320H8Q9 -160 8.6 -40Q8 -6 12 0H4Q5 -150 2 -320Z', fill: 'fxBlack', opacity: 0.25 },
    { d: P04_BARK, stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: 'M-6 -300Q-7 -160 -6 -40', stroke: 'fxWhite', width: 1.4, opacity: 0.2 },
    { d: 'M8 -200Q20 -206 30 -220L32 -216Q22 -200 8 -192Z', fill: 'fxBrown', stroke: 'outline', width: 1.2 },
  ],
  /** A wooden cut-out of a giant's head and shoulders on two posts, facing right, its feet at the origin. */
  p04Giant: [
    { d: 'M-16 0V-44M16 0V-44', stroke: 'outline', width: 7 },
    { d: 'M-16 0V-44M16 0V-44', stroke: 'fxBrown', width: 4.4 },
    { d: P04_GIANT_BODY, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: P04_GIANT_BODY, fill: 'fxGold', opacity: 0.25 },
    { d: P04_GIANT_HEAD, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: P04_GIANT_HEAD, fill: 'fxGold', opacity: 0.25 },
    { d: 'M14 -84L24 -78Q44 -70 42 -40H30Q32 -66 14 -76ZM12 -96Q18 -96 22 -100Q24 -104 28 -108Q30 -114 26 -118Q24 -136 8 -140Q20 -124 16 -100Z', fill: 'fxBlack', opacity: 0.25 },
    { d: P04_GIANT_SEAMS, stroke: 'outline', width: 1.1, opacity: 0.45 },
    { d: circle(16, -120, 2.6), fill: 'outline', opacity: 0.7 },
    { d: 'M14 -104Q20 -102 24 -104', stroke: 'outline', width: 1.2, opacity: 0.6 },
    { d: 'M-18 -126Q-10 -138 4 -140M-38 -46Q-40 -68 -22 -76', stroke: 'fxWhite', width: 1.6, opacity: 0.35 },
  ],
  /** The pad on the back of the cut-out's neck: what the cut takes off. */
  p04Pad: [
    { d: P04_PAD, fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: 'M-4 -3H4M-4 0H4M-4 3H4', stroke: 'outline', width: 0.8, opacity: 0.5 },
    { d: 'M-5 -4H1', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** A grapple wire of thin steel, one unit (50) long along +x. */
  p04Wire: [
    { d: 'M0 -1.5L50 -1.1V1.1L0 1.5Z', fill: 'outline', opacity: 0.9 },
    { d: 'M0 -0.6L50 -0.4V0.4L0 0.6Z', fill: 'fxWhite' },
  ],
  /** The back half of the ring the spinning blades cut, steel-white, for behind the body. */
  p04SpinBack: [
    { d: 'M-46 0A46 13 0 0 1 46 0', stroke: 'fxGrey', width: 6, opacity: 0.45 },
    { d: 'M-46 0A46 13 0 0 1 46 0', stroke: 'fxWhite', width: 2, opacity: 0.9 },
  ],
  /** The front half of the ring, with the speed lines of the cut. */
  p04SpinFront: [
    { d: 'M46 0A46 13 0 0 1 -46 0', stroke: 'fxGrey', width: 7, opacity: 0.5 },
    { d: 'M46 0A46 13 0 0 1 -46 0', stroke: 'fxWhite', width: 2.6 },
    { d: 'M34 12A42 11 0 0 1 -24 11.6M40 -4A50 15 0 0 1 22 13', stroke: 'fxWhite', width: 1.1, opacity: 0.7 },
    { d: 'M46 0A46 13 0 0 1 -46 0', stroke: 'outline', width: 0.8, opacity: 0.5 },
  ],
  /** Speed lines trailing behind something fast, lying along +x behind it. */
  p04Speed: [
    { d: 'M0 -8H-40M4 0H-56M0 8H-36M-6 -16H-26M-6 16H-30', stroke: 'fxWhite', width: 1.6, opacity: 0.75 },
    { d: 'M0 -8H-40M4 0H-56M0 8H-36', stroke: 'outline', width: 0.6, opacity: 0.35 },
  ],
  /** A grapple wire, one unit long along +x: stretch it with `sx`. */
  gearWire: [
    { d: 'M0 0H50', stroke: 'outline', width: 2.4, opacity: 0.7 },
    { d: 'M0 0H50', stroke: 'ink', width: 1.1 },
  ],
  /** The anchor at the end of a wire, pointing along +x. */
  gearAnchor: [{ d: 'M-1 -3.4L7 0L-1 3.4L1.4 0Z M1 -2.6L-2.4 -5M1 2.6L-2.4 5', fill: 'metal', stroke: 'outline', width: 1 }],
  /** A long thin blade held at the origin, reaching along +x. */
  gearBlade: [
    { d: 'M-5.4 -2H2.6V2H-5.4Z', fill: 'metalShade', stroke: 'outline', width: 1.1 },
    { d: BLADE, fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M10 -2.2V2.2M17 -2.2V2.2M24 -2.2V2.2', stroke: 'metalShade', width: 0.9 },
    { d: 'M4 -1H29.6', stroke: 'fxWhite', width: 0.8, opacity: 0.8 },
  ],
  /** The back half of a ring of blade-light, for behind the body. */
  spinRingBack: [
    { d: 'M-42 0A42 11 0 0 1 42 0', stroke: 'fxCyan', width: 5, opacity: 0.6 },
    { d: 'M-42 0A42 11 0 0 1 42 0', stroke: 'fxWhite', width: 1.6, opacity: 0.9 },
  ],
  /** The front half of the ring, with the speed lines of the cut. */
  spinRingFront: [
    { d: 'M42 0A42 11 0 0 1 -42 0', stroke: 'fxCyan', width: 6, opacity: 0.65 },
    { d: 'M42 0A42 11 0 0 1 -42 0', stroke: 'fxWhite', width: 2.2 },
    { d: 'M30 10A38 9 0 0 1 -20 9.6M36 -4A46 13 0 0 1 20 11', stroke: 'fxWhite', width: 1, opacity: 0.7 },
  ],

  /** The light caught between two clapped palms: a cold blue-white burst with sparks. */
  p04ClapGlow: [
    { d: circle(0, 0, 20), fill: 'softCyan', opacity: 0.85 },
    { d: circle(0, 0, 10), fill: 'glowCyan' },
    { d: star(8, 15, 3.4), fill: 'fxCyan', opacity: 0.55 },
    { d: star(4, 9, 1.6, 0), fill: 'fxWhite' },
    { d: circle(0, 0, 3.4), fill: 'fxWhite' },
    { d: 'M5 -4L9 -6L11 -10M-5 3L-9 6L-10 10M4 5L8 9M-4 -5L-7 -9L-11 -10', stroke: 'fxWhite', width: 1, opacity: 0.9 },
  ],
  /** Blue-white lightning crawling along the ground, one unit (50) long along +x. Flick with `p04GroundBoltB`. */
  p04GroundBoltA: [
    { d: 'M0 -7H50V7H0Z', fill: 'softCyan', opacity: 0.7 },
    { d: P04_BOLT_A, stroke: 'fxBlue', width: 4.6, opacity: 0.4 },
    { d: P04_BOLT_A, stroke: 'fxCyan', width: 2.2 },
    { d: P04_BOLT_A, stroke: 'fxWhite', width: 0.9 },
  ],
  p04GroundBoltB: [
    { d: 'M0 -7H50V7H0Z', fill: 'softCyan', opacity: 0.7 },
    { d: P04_BOLT_B, stroke: 'fxBlue', width: 4.6, opacity: 0.4 },
    { d: P04_BOLT_B, stroke: 'fxCyan', width: 2.2 },
    { d: P04_BOLT_B, stroke: 'fxWhite', width: 0.9 },
  ],
  /** A squared spike of stone thrust up out of the ground, its foot at the origin, 56 tall. */
  p04Spike: [
    { d: P04_SPIKE, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: P04_SPIKE, fill: 'fxBrown', opacity: 0.22 },
    { d: P04_SPIKE_SHADE, fill: 'fxBlack', opacity: 0.26 },
    { d: 'M-10 -12H10M-10 -22H10M-7.6 -33H7.6M-7.6 -41H7.6', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: 'M-8.4 -2V-29.4M-6 -34V-40.6L-2.4 -48', stroke: 'fxWhite', width: 1.4, opacity: 0.4 },
    { d: 'M-12 0L-9 -4H9L12 0Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
  ],
  /** A crack torn in the ground, one unit (50) long along +x. */
  p04Crack: [
    { d: P04_CRACK, stroke: 'outline', width: 1.8, opacity: 0.65 },
    { d: P04_CRACK, stroke: 'fxCyan', width: 0.7, opacity: 0.5 },
  ],
  /** A crackle of blue-white light. */
  blueCrackle: [
    { d: CRACKLE, stroke: 'fxBlue', width: 3.4, opacity: 0.45 },
    { d: CRACKLE, stroke: 'fxCyan', width: 1.9 },
    { d: CRACKLE, stroke: 'fxWhite', width: 0.8 },
  ],
  /** The light caught between two clapped palms. */
  clapGlow: [
    { d: circle(0, 0, 10), fill: 'fxCyan', opacity: 0.3 },
    { d: star(8, 13, 3.6), fill: 'fxCyan', opacity: 0.7 },
    { d: star(4, 7, 1.8, 0), fill: 'fxWhite' },
    { d: circle(0, 0, 3.6), fill: 'fxWhite' },
  ],
  /** Light racing out along the ground, one unit long along +x. */
  groundArc: [
    { d: GROUND_ARC, stroke: 'fxBlue', width: 4.4, opacity: 0.4 },
    { d: GROUND_ARC, stroke: 'fxCyan', width: 2.2 },
    { d: GROUND_ARC, stroke: 'fxWhite', width: 0.9 },
  ],
  /** A squared, ridged column of stone lying along +x from its foot: turn it -90 to stand it up, stretch it to raise it. */
  stoneColumn: [
    { d: COLUMN, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M0 3H44V9H0Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M0 -8H44V-4.6H0Z', fill: 'fxWhite', opacity: 0.25 },
    { d: COLUMN_RIDGES, stroke: 'outline', width: 1, opacity: 0.5 },
  ],
  /** A blocky stone fist, knuckles up, its wrist at the origin. */
  stoneFist: [
    { d: 'M-13 0V-14H13V0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: FIST_FINGERS, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-6.5 -13V-8.6M0 -13V-8.6M6.5 -13V-8.6', stroke: 'outline', width: 1.2, opacity: 0.6 },
    { d: 'M-14 -4.4L-12.4 -11H5.4L7.4 -7.6L5.4 -4.4Z', fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: 'M9 0V-13H13V0ZM8.4 -13V-21.4H11.4L13 -21.4V-13Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-11.6 -21.6H-8.6M-5 -21.6H-1.8M1.4 -21.6H4.6M8 -21.6H11', stroke: 'fxWhite', width: 1.2, opacity: 0.55 },
  ],
  /** The broken ground a column bursts out of. */
  stoneMound: [
    { d: 'M-20 0L-17 -5H-11V-9H-4V-11H5V-8H12V-5H17L20 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-11 -5V0M-4 -9V0M5 -8V0M12 -5V0', stroke: 'outline', width: 1, opacity: 0.45 },
  ],

  /** A white glove raised to snap: thumb pressed to the middle finger, a red circle on its back. */
  p04GloveReady: [
    { d: P04_FOLDED, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: P04_CUFF, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-10.6 -6.8Q-12 0.5 -10.6 7.8', stroke: 'fxGrey', width: 1.2 },
    { d: P04_HAND, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-3.6 3.6Q5 5.6 14.4 2.6L14.6 3.4Q13.2 7.6 7 7.8Q1 8.2 -3.8 7Z', fill: 'fxGrey', opacity: 0.35 },
    { d: P04_INDEX, fill: 'fxWhite', stroke: 'outline', width: 1.5 },
    { d: P04_MIDDLE_READY, fill: 'fxWhite', stroke: 'outline', width: 1.5 },
    { d: P04_THUMB_READY, fill: 'fxWhite', stroke: 'outline', width: 1.5 },
    { d: P04_MARK, stroke: 'fxRed', width: 1.3 },
    { d: P04_MARK_FLAME, fill: 'fxRed' },
    { d: 'M-1 -6.2Q5 -7.8 10.6 -6.6', stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
  ],
  /** The same glove the instant after the snap: the middle finger struck down, the thumb flicked forward. */
  p04GloveSnap: [
    { d: P04_FOLDED, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: P04_CUFF, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-10.6 -6.8Q-12 0.5 -10.6 7.8', stroke: 'fxGrey', width: 1.2 },
    { d: P04_HAND, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-3.6 3.6Q5 5.6 14.4 2.6L14.6 3.4Q13.2 7.6 7 7.8Q1 8.2 -3.8 7Z', fill: 'fxGrey', opacity: 0.35 },
    { d: P04_INDEX, fill: 'fxWhite', stroke: 'outline', width: 1.5 },
    { d: P04_MIDDLE_SNAP, fill: 'fxWhite', stroke: 'outline', width: 1.5 },
    { d: P04_THUMB_SNAP, fill: 'fxWhite', stroke: 'outline', width: 1.5 },
    { d: P04_SNAP_LINES, stroke: 'fxGold', width: 1.5 },
    { d: P04_MARK, stroke: 'fxRed', width: 1.3 },
    { d: P04_MARK_FLAME, fill: 'fxRed' },
  ],
  /** A thin line of flame racing through the air, one unit (50) long along +x. */
  p04Wick: [
    { d: 'M0 -2.4Q25 -4 50 -2.6L50 2.6Q25 4 0 2.4Z', fill: 'beamOrange' },
    { d: 'M0 -0.9Q12 -2 25 -0.8T50 -0.6', stroke: 'fxRed', width: 0.7, opacity: 0.8 },
    { d: 'M0 0.2Q12 -0.8 25 0.4T50 0.2', stroke: 'fxGold', width: 0.8 },
  ],
  /** A roaring ball of flame. Flick between this and `p04BlazeB`. */
  p04BlazeA: [
    { d: circle(0, -4, 48), fill: 'softOrange', opacity: 0.75 },
    { d: P04_FLAME_TONGUES, fill: 'fxOrange', stroke: 'fxRed', width: 1.2 },
    { d: FIRE_A, fill: 'glowOrange' },
    { d: FIRE_A, stroke: 'fxRed', width: 1.6 },
    { d: FIRE_A_MID, fill: 'glowGold' },
    { d: P04_SMOKE_TOP, fill: 'fxBlack', opacity: 0.3 },
    { d: circle(0, 0, 5), fill: 'fxWhite' },
  ],
  p04BlazeB: [
    { d: circle(0, -4, 50), fill: 'softOrange', opacity: 0.75 },
    { d: P04_FLAME_TONGUES, fill: 'fxOrange', stroke: 'fxRed', width: 1.2 },
    { d: FIRE_B, fill: 'glowOrange' },
    { d: FIRE_B, stroke: 'fxRed', width: 1.6 },
    { d: FIRE_B_MID, fill: 'glowGold' },
    { d: P04_SMOKE_TOP, fill: 'fxBlack', opacity: 0.3 },
    { d: circle(-1, 1, 5.4), fill: 'fxWhite' },
  ],
  /** A scorch mark on the ground, embers still in it. */
  p04Scorch: [
    { d: ellipse(0, 0, 34, 5), fill: 'fxBlack', opacity: 0.45 },
    { d: ellipse(0, 0, 20, 3), fill: 'fxBlack', opacity: 0.35 },
    { d: circle(-12, -0.6, 1) + circle(4, 1, 1.2) + circle(16, -0.4, 0.9) + circle(-3, -1.2, 0.8), fill: 'fxOrange' },
  ],
  gloveReady: [
    { d: READY_FINGERS, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: GLOVE_BACK, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: CUFF, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: MARK, stroke: 'fxRed', width: 1.2 },
  ],
  /** The same glove just after the snap. */
  gloveSnapped: [
    { d: SNAP_MARKS, stroke: 'fxGold', width: 1.4 },
    { d: SNAP_FINGERS, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: GLOVE_BACK, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: CUFF, fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: MARK, stroke: 'fxRed', width: 1.2 },
  ],
  /** The spark struck by a snap. */
  snapSpark: [
    { d: star(4, 10, 2, -90), fill: 'fxGold', stroke: 'fxOrange', width: 0.8 },
    { d: star(4, 5, 1, -45), fill: 'fxWhite' },
  ],
  /** A thin line of fire racing through the air, one unit long along +x. */
  flameLine: [
    { d: 'M0 0Q6 -2 12 0T25 0T37 0T50 0', stroke: 'fxRed', width: 4, opacity: 0.45 },
    { d: 'M0 0Q6 -2 12 0T25 0T37 0T50 0', stroke: 'fxOrange', width: 2.2 },
    { d: 'M0 0Q6 -2 12 0T25 0T37 0T50 0', stroke: 'fxGold', width: 0.9 },
  ],
  /** A roiling fireball. Flick between this and `fireballB`. */
  fireballA: [
    { d: FIRE_A, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: FIRE_A_MID, fill: 'fxOrange' },
    { d: 'M-6 2C-8 -3 -3 -6 0 -4C4 -7 8 -2 6 2C6 6 -4 7 -6 2Z', fill: 'fxGold' },
    { d: circle(0, -0.4, 2.6), fill: 'fxWhite', opacity: 0.9 },
  ],
  fireballB: [
    { d: FIRE_B, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: FIRE_B_MID, fill: 'fxOrange' },
    { d: 'M-7 0C-7 -5 -1 -6 1 -3C6 -5 8 1 5 3C3 7 -5 6 -7 0Z', fill: 'fxGold' },
    { d: circle(-0.6, 0, 2.4), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A straw training dummy on a post, standing on the origin. */
  strawDummy: [
    { d: 'M0 0V-30', stroke: 'wood', width: 3.2 },
    { d: 'M-14 -24H14', stroke: 'wood', width: 2.8 },
    { d: DUMMY_SACK, fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: circle(0, -34, 6), fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: DUMMY_TIES, stroke: 'wood', width: 1.2 },
  ],
  /** The same dummy after the fire: sooty, smoking, its straw on end. */
  strawDummyBurnt: [
    { d: 'M0 0V-30', stroke: 'wood', width: 3.2 },
    { d: 'M-14 -24H14', stroke: 'wood', width: 2.8 },
    { d: DUMMY_SACK, fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: circle(0, -34, 6), fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: 'M-6 -38L-9 -44M-2 -40L-3 -46M2 -40L3.4 -46M6 -38L9.4 -43.6M-7 -10L-9 -6M6.6 -10L9 -6', stroke: 'woodLight', width: 1.3 },
    { d: circle(-2.4, -35, 1.1) + circle(2.4, -35, 1.1) + 'M-3 -30.6Q0 -32 3 -30.6', fill: 'fxWhite', stroke: 'fxWhite', width: 0.6 },
  ],

  /** A battered old sword with a chipped blade, held at the origin, reaching along +x. */
  rustyBlade: [
    { d: 'M-9.4 -1.7H0.4V1.7H-9.4Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M-7 -1.7L-5 1.7M-4 -1.7L-2 1.7', stroke: 'woodLight', width: 0.8, opacity: 0.7 },
    { d: ellipse(0.8, 0, 1.6, 3.6), fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: RUSTY, fill: 'metalShade', stroke: 'outline', width: 1.1 },
    { d: circle(8, 0, 0.8) + circle(17, -0.6, 0.9) + circle(24, 0.2, 0.7), fill: 'fxBrown', opacity: 0.85 },
  ],
  /** The same sword woken: a huge curved fang of a blade with a ruff of fur at the hilt. */
  fangBlade: [
    { d: 'M-13 -2.4H1V2.4H-13Z', fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: 'M-11 -2.4L-8.6 2.4M-7 -2.4L-4.6 2.4M-3 -2.4L-0.6 2.4', stroke: 'woodLight', width: 0.9, opacity: 0.7 },
    { d: FANG, fill: 'metal', stroke: 'outline', width: O },
    { d: 'M7 5Q20 7.6 40 6.6Q52 4 59 -6', stroke: 'fxWhite', width: 1.8, opacity: 0.85 },
    { d: 'M8 -3.4Q28 -5.6 46 -4.2', stroke: 'metalShade', width: 1.2, opacity: 0.7 },
    { d: FUR, fill: 'fxWhite', stroke: 'outline', width: 1.2 },
  ],
  /** A rent of golden energy, one unit (50) long along +x from its thin tail to its bright head: stretch it with `sx`. */
  p04Rent: [
    { d: 'M0 -9L44 -10Q54 -9 54 0Q54 9 44 10L0 9Z', fill: 'beamGold', opacity: 0.55 },
    { d: P04_RENT, fill: 'fxOrange', opacity: 0.5, stroke: 'fxOrange', width: 2.4 },
    { d: P04_RENT, fill: 'fxGold', opacity: 0.95 },
    { d: P04_RENT, stroke: 'fxGold', width: 0.9 },
    { d: P04_RENT_CORE, fill: 'fxWhite' },
    { d: P04_RENT_TICKS, stroke: 'fxGold', width: 1.1 },
    { d: P04_RENT_TICKS, stroke: 'fxWhite', width: 0.4 },
  ],
  /** The open ground running out to the crag, its line at the origin, 340 wide: a faint soft shadow along it and grit lying on it (nothing solid below the line). */
  p04Ground: [
    { d: ellipse(0, 0, 176, 4), fill: 'softBlack', opacity: 0.4 },
    { d: ellipse(0, -1.4, 168, 2.4), fill: 'softBrown', opacity: 0.5 },
    { d: circle(-150, -1.2, 1.4) + circle(-118, -1, 1) + circle(-88, -1.3, 1.6) + circle(-34, -1, 1.1) + circle(44, -1.3, 1.5) + circle(76, -1, 1) + circle(112, -1.4, 1.6) + circle(150, -1, 1.1), fill: 'fxBrown', stroke: 'outline', width: 0.6, opacity: 0.85 },
  ],
  /** A furrow ripped in the ground, one unit long along +x. */
  p04Furrow: [
    { d: P04_FURROW, fill: 'fxBlack', opacity: 0.6 },
    { d: 'M0 -0.4Q20 -4 50 -3.4', stroke: 'fxBrown', width: 1.2, opacity: 0.8 },
    { d: 'M0 0.4Q20 4 50 3.4', stroke: 'fxWhite', width: 0.8, opacity: 0.3 },
  ],
  /** The glow still in a fresh furrow, laid over it and faded away. */
  p04Ember: [
    { d: P04_FURROW, fill: 'fxOrange', opacity: 0.7 },
    { d: 'M2 0Q20 -1.4 48 -1L48 1Q20 1.4 2 0Z', fill: 'fxGold' },
  ],
  /** A great crag of rock standing on the ground (the origin). */
  p04Crag: [
    { d: ellipse(0, 0, 44, 5), fill: 'fxBlack', opacity: 0.3 },
    { d: P04_CRAG, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: P04_CRAG, fill: 'fxBrown', opacity: 0.3 },
    { d: P04_CRAG_SHADE, fill: 'fxBlack', opacity: 0.28 },
    { d: P04_CRAG_FACETS, stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: 'M-32 -22L-22 -40L-8 -52L6 -60', stroke: 'fxWhite', width: 2, opacity: 0.45 },
    { d: 'M-20 -8L-16 -14M24 -24L28 -16M-2 -38L2 -44', stroke: 'outline', width: 1, opacity: 0.5 },
  ],
  /** What is left of the crag: a jagged stump, its broken top still glowing. */
  p04Stump: [
    { d: ellipse(0, -10, 40, 22), fill: 'softOrange', opacity: 0.7 },
    { d: ellipse(0, 0, 44, 5), fill: 'fxBlack', opacity: 0.3 },
    { d: P04_STUMP, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: P04_STUMP, fill: 'fxBrown', opacity: 0.3 },
    { d: 'M14 -19L22 -8L29 -15L38 0H14Z', fill: 'fxBlack', opacity: 0.28 },
    { d: P04_STUMP_EDGE, stroke: 'fxOrange', width: 3, opacity: 0.7 },
    { d: P04_STUMP_EDGE, stroke: 'fxGold', width: 1.2 },
  ],
  /** A shattered slab of the crag, flung loose: an angular chunk with a lit face, a shadow face and a crack. Centred on the origin. */
  p04ShardA: [
    { d: P04_SHARD_A, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: P04_SHARD_A, fill: 'fxBrown', opacity: 0.3 },
    { d: 'M2 -9L11 -2L8 8L1 3Z', fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-9 -4L-2 -10L2 -9', stroke: 'fxWhite', width: 1.4, opacity: 0.5 },
    { d: 'M-4 6L0 0L1 3M-6 -1L-1 -2', stroke: 'outline', width: 1, opacity: 0.55 },
    { d: 'M-10 3L-11 -3', stroke: 'fxOrange', width: 1.4, opacity: 0.8 },
  ],
  /** A second, longer shard of the crag. */
  p04ShardB: [
    { d: P04_SHARD_B, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: P04_SHARD_B, fill: 'fxBrown', opacity: 0.3 },
    { d: 'M4 -5L14 -1L10 5L2 4Z', fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-13 -1L-4 -6L4 -5', stroke: 'fxWhite', width: 1.4, opacity: 0.5 },
    { d: 'M-5 4L-2 -1L3 0', stroke: 'outline', width: 1, opacity: 0.55 },
    { d: 'M14 -1L10 5', stroke: 'fxGold', width: 1.4, opacity: 0.85 },
  ],
  /** The trail of the great overhead swing, from behind its head round to the ground in front. */
  p04Smear: [
    { d: p04Arc(30, 70, -150, 34), fill: 'softGold', opacity: 0.8 },
    { d: p04Arc(46, 64, -140, 30), fill: 'fxGold', opacity: 0.55 },
    { d: p04Arc(56, 64, -60, 30), fill: 'fxWhite', opacity: 0.85 },
    { d: p04Arc(46, 64, -140, 30), stroke: 'fxOrange', width: 1, opacity: 0.7 },
  ],
  /** The seams in the wind it aims along: golden streamers twisting in the air. */
  p04Seam: [
    { d: ellipse(0, 4, 42, 22), fill: 'softGold', opacity: 0.45 },
    { d: P04_SEAMS, stroke: 'fxOrange', width: 4, opacity: 0.35 },
    { d: P04_SEAMS, stroke: 'fxGold', width: 2 },
    { d: P04_SEAMS, stroke: 'fxWhite', width: 0.8 },
  ],
  /** Golden wind spiralling round the blade where the power gathers. */
  windSwirl: [
    { d: SWIRL, stroke: 'fxOrange', width: 3.6, opacity: 0.35 },
    { d: SWIRL, stroke: 'fxGold', width: 1.8 },
    { d: SWIRL, stroke: 'fxWhite', width: 0.7, opacity: 0.9 },
  ],
  /** The trail of a huge downward swing, from overhead round to the front. */
  slashArc: [
    { d: SLASH, fill: 'fxGold', opacity: 0.5 },
    { d: 'M-6 -46A46 46 0 0 1 42 16', stroke: 'fxWhite', width: 2.2, opacity: 0.9 },
  ],
  /** Four rents of golden energy torn forward along the ground, one unit long along +x. */
  scarStreaks: [
    { d: SCAR(4, 5.2), fill: 'fxOrange', opacity: 0.6 },
    { d: SCAR(0, 3), fill: 'fxGold', stroke: 'fxOrange', width: 0.8 },
    { d: SCAR(-6, 1.1), fill: 'fxWhite' },
  ],

  /** Dog ears and a necklace of dark beads and pale fangs, worn on the body. */
  beadNecklace: [
    { d: EARS, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: EARS_INNER, fill: 'fxPink', opacity: 0.8 },
    { d: NECKLACE_ARC, stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: beads, fill: 'fxPurple', stroke: 'outline', width: 0.9 },
    { d: beads, fill: 'fxBlack', opacity: 0.45 },
    { d: beadShine, fill: 'fxWhite', opacity: 0.75 },
    { d: fangs, fill: 'fxWhite', stroke: 'outline', width: 0.9 },
  ],
  /** The same, the ears flattened back against its head: cowed. */
  p04NecklaceFlat: [
    { d: 'M-12 -21Q-24 -25.6 -34 -17.6Q-24 -14.4 -9 -17.6Z' + 'M12 -21Q24 -25.6 34 -17.6Q24 -14.4 9 -17.6Z', fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-13 -20Q-22 -22.6 -29 -18Q-21 -16.6 -11.4 -18.6Z' + 'M13 -20Q22 -22.6 29 -18Q21 -16.6 11.4 -18.6Z', fill: 'fxPink', opacity: 0.8 },
    { d: NECKLACE_ARC, stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: beads, fill: 'fxPurple', stroke: 'outline', width: 0.9 },
    { d: beads, fill: 'fxBlack', opacity: 0.45 },
    { d: beadShine, fill: 'fxWhite', opacity: 0.75 },
    { d: fangs, fill: 'fxWhite', stroke: 'outline', width: 0.9 },
  ],
  /** Where a round body was slammed into the ground, its centre on the ground line: jagged cracks running out along the line, chips of earth lying on it, a faint soft shadow. */
  p04BodyDent: [
    { d: ellipse(0, 0, 46, 4), fill: 'softBlack', opacity: 0.45 },
    { d: P04_DENT_CRACKS, stroke: 'fxWhite', width: 2.6, opacity: 0.18 },
    { d: P04_DENT_CRACKS, stroke: 'outline', width: 1.4, opacity: 0.75 },
    { d: P04_DENT_BRANCHES, stroke: 'outline', width: 1, opacity: 0.55 },
    { d: P04_DENT_CHIPS, fill: 'fxBrown', stroke: 'outline', width: 0.9 },
    { d: P04_DENT_CHIPS, fill: 'fxWhite', opacity: 0.15 },
  ],
  /** The glow of the beads when the word is said, laid over them. */
  beadGlow: [
    { d: ellipse(0, 20, 32, 13), fill: 'softPurple', opacity: 0.65 },
    { d: NECKLACE_ARC, stroke: 'fxPurple', width: 11, opacity: 0.4 },
    { d: NECKLACE_ARC, stroke: 'fxPink', width: 6, opacity: 0.45 },
    { d: NECKLACE_ARC, stroke: 'fxWhite', width: 1.6, opacity: 0.7 },
  ],
  /** A shallow crater with cracks running out of it, its centre on the ground. */
  impactCrater: [
    { d: ellipse(0, 0, 42, 6.4), fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-42 0Q0 -9 42 0', stroke: 'ink', width: 1.4, opacity: 0.55 },
    { d: 'M-40 1L-50 -3L-56 0M-36 3L-44 7M40 1L50 -4L57 -2M36 3L46 7.4M-12 6L-16 10M12 6L17 10', stroke: 'ink', width: 1.2, opacity: 0.6 },
  ],
  /** Two little flicks beside a twitching ear. */
  twitchMarks: [{ d: 'M0 0Q3.4 -1.6 2.6 -5.4M3.6 3Q7.6 1.4 7 -3.4', stroke: 'ink', width: 1.3 }],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_04: Record<keyof typeof sprites, readonly Shape[]> = sprites;
