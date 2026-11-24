/**
 * Sprite pack for superpower pack 03: blades, and water and fire drawn the
 * way old woodblock prints draw them. Flat colour in bands, a bold dark
 * outline, curling claws of white foam on the water's crest and licking
 * tongues on the fire. Never a soft glow.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, noise, r2, sunburst } from '../shape-kit';

/** Every point of an absolute path (M, L, Q, C, Z only) moved by `fn`. Built once, at load. */
function morph(d: string, fn: (x: number, y: number) => readonly [number, number]): string {
  return d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (_, a: string, b: string) => {
    const [x, y] = fn(Number(a), Number(b));
    return `${r2(x)} ${r2(y)}`;
  });
}
const shrink = (d: string, k: number, cx: number, cy: number): string => morph(d, (x, y) => [cx + (x - cx) * k, cy + (y - cy) * k]);
const mirror = (d: string): string => morph(d, (x, y) => [-x, y]);

// ── blades: drawn lying down, the hand on the origin, the point to the right ──
const BLADE = 'M7.6 -2L40 -2.7Q45 -2.9 48 -5Q45.8 0.2 39.6 1.5L7.6 2Z';
const BLADE_EDGE = 'M8.6 1.1L39.6 0.6Q44.4 -0.6 46.8 -3.8';
const GRIP = 'M-6.6 -2.5H5V2.5H-6.6Z';
const WRAP = 'M-6 -2.2L-2.6 2.2M-2.6 -2.2L-6 2.2M-1.8 -2.2L1.6 2.2M1.6 -2.2L-1.8 2.2';
const GUARD = ellipse(6.3, 0, 1.9, 5.2);

// ── water: a length of the wave that follows the blade, travelling right, crest up ──
const WATER = 'M-14 -4.6Q-7 -6.8 0 -4.6Q7 -2.4 14 -4.6L14 5Q7 6.8 0 5Q-7 3.2 -14 5Z';
const WATER_EDGES = 'M-14 -4.6Q-7 -6.8 0 -4.6Q7 -2.4 14 -4.6M-14 5Q-7 3.2 0 5Q7 6.8 14 5';
const WATER_LIGHT = 'M-14 -2Q-7 -4.2 0 -2Q7 0.2 14 -2L14 0.8Q7 3 0 0.8Q-7 -1.4 -14 0.8Z';
const WATER_LINES = 'M-12 3Q-5 1.4 2 3.2Q8 4.6 13 3.2M-9 -3.6Q-4 -5 1 -3.6';
/** One claw of foam: it rises off the crest, curls forward and hooks down, with a finger at its tip. */
const CLAW = 'M-3 0C-3.6 -5.4 -0.6 -9.6 3.8 -9C6.6 -8.6 7.6 -6.2 6.4 -4.4C5.6 -6.2 3.6 -6.6 2.2 -5.6C1.2 -4.6 1 -2.2 2.4 0Z';
const claw = (x: number, y: number, k: number, lean = 0): string => morph(CLAW, (px, py) => [x + (px + py * lean) * k, y + py * k]);
const WATER_CLAWS = claw(-3, -5.4, 1.3, 0.1);
/** The leading end: the wave rears up into a curl that breaks forward. */
const CREST = 'M-14 -4.6Q-6 -6.8 -1 -6C3 -13 9 -18 15.4 -15.4C19 -13.6 19.4 -9 16.4 -7C15 -9.6 12 -10 10.4 -8C13 -4 12.6 1.6 8.4 5Q0 6.8 -14 5Z';
const CREST_LIGHT = 'M-13 -1Q-4 -3 2 -7Q7 -11.6 12.6 -12.4';
const CREST_CLAWS =
  claw(12.6, -10.6, 0.9, 0.3) + claw(16, -8.2, 0.6, 0.5) + claw(-6.8, -6.2, 0.9) + claw(3.4, -10.4, 0.85, 0.2);

// ── fire: a length of the flame that trails the blade, travelling right, licking outward (up) ──
const FIRE =
  'M-14 5C-15 0 -15.6 -4 -20 -9C-13 -7.4 -10 -4.4 -8.2 -1C-9 -6 -10.4 -11.4 -15.4 -16.4C-5.4 -13.6 -1.4 -7.6 -0.2 -2' +
  'C0 -7 -2 -11.6 -6 -14.6C3.2 -12.6 6 -6.4 6 -1.4C7 -5 6.4 -8 3.4 -10.4C10.4 -8.6 13.4 -3.4 14 5Z';
const FIRE_MID = shrink(FIRE, 0.64, 0, 5);
const FIRE_CORE = shrink(FIRE, 0.32, 0, 5);
const FIRE_CURLS = 'M-11.4 -1.6Q-12.6 -5 -15.4 -7.4M-4.4 -3Q-6 -8 -10 -12M3 -2.4Q3.4 -6.4 0.6 -9.4';
const BURST =
  'M-16 8C-22 2 -22 -6 -27 -12C-18 -11 -14 -6 -12 -2C-12 -10 -15 -17 -20 -23C-8 -19 -4 -11 -3 -4' +
  'C-2 -12 -4 -20 -8 -26C4 -22 7 -12 6 -4C8 -10 8 -15 5 -19C14 -14 16 -6 14 0C18 -2 20 -6 20 -10C26 -2 22 6 16 8Z';

// ── lightning: drawn 100 long from the origin rightwards; stretch it with `sx` ──
function zigzag(seed: number, from: number, to: number, step: number, reach: number): [number, number][] {
  const points: [number, number][] = [[from, 0]];
  let i = 0;
  for (let x = from + step; x < to; x += step * (0.7 + 0.6 * noise(i, seed))) {
    i++;
    points.push([x, (i % 2 === 0 ? 1 : -1) * reach * (0.45 + 0.55 * noise(i, seed + 3))]);
  }
  points.push([to, 0]);
  return points;
}
function ribbon(points: readonly (readonly [number, number])[], half: number): string {
  let top = '';
  let bottom = '';
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i] as readonly [number, number];
    const taper = i === 0 || i === points.length - 1 ? 0.2 : 1;
    top += `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y - half * taper)}`;
    bottom = `L${r2(x)} ${r2(y + half * taper)}` + bottom;
  }
  return top + bottom + 'Z';
}
const line = (points: readonly (readonly [number, number])[]): string =>
  points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`).join('');
const BOLT_A = zigzag(4, 0, 100, 9, 6);
const BOLT_B = zigzag(9, 0, 100, 8, 6.5);
/** A few forks off the main bolt. */
function forks(points: readonly (readonly [number, number])[], seed: number): string {
  let d = '';
  for (let i = 2; i < points.length - 1; i += 3) {
    const [x, y] = points[i] as readonly [number, number];
    const up = y < 0 ? -1 : 1;
    d += `M${r2(x)} ${r2(y)}L${r2(x + 3 + 3 * noise(i, seed))} ${r2(y + up * (5 + 3 * noise(i, seed + 1)))}L${r2(x + 7)} ${r2(y + up * (7 + 4 * noise(i, seed + 2)))}`;
  }
  return d;
}
/** Little arcs of lightning crackling round its feet and sides. */
function crackle(seed: number): string {
  let d = '';
  for (let i = 0; i < 7; i++) {
    const angle = (-0.15 + (i / 6) * 1.3 + (noise(i, seed) - 0.5) * 0.2) * Math.PI;
    const r = 29 + 5 * noise(i, seed + 1);
    const cx = Math.cos(angle) * r;
    const cy = Math.sin(angle) * r * 0.9;
    const tx = -Math.sin(angle);
    const ty = Math.cos(angle);
    const len = 4 + 3 * noise(i, seed + 2);
    d +=
      `M${r2(cx - tx * len)} ${r2(cy - ty * len)}` +
      `L${r2(cx - tx * len * 0.2 + ty * 3)} ${r2(cy - ty * len * 0.2 - tx * 3)}` +
      `L${r2(cx + tx * len * 0.2 - ty * 3)} ${r2(cy + ty * len * 0.2 + tx * 3)}` +
      `L${r2(cx + tx * len)} ${r2(cy + ty * len)}`;
  }
  return d;
}
const CRACKLE_A = crackle(2);
const CRACKLE_B = crackle(7);

// ── the saw-toothed blade: the edge chipped into teeth with a stone ──
function saw(): string {
  let d = 'M7.6 2.2L7.6 -2.2';
  for (let x = 7.6; x < 40; x += 3.8) d += `L${r2(x + 1.4)} -6L${r2(x + 3.8)} -2.4`;
  return d + 'L47.6 -0.6L42 2.6Z';
}
const SAW = saw();

// ── the boar's head, worn as a mask: it covers the top of the body; the holes sit on its own eyes ──
const EYE_HOLES = ellipse(-10.4, -2.6, 6.8, 10.6) + ellipse(10.4, -2.6, 6.8, 10.6);
const MASK =
  'M-30 10C-33 -10 -24 -31 0 -32C24 -31 33 -10 30 10L27 6L25 13L21 8L18 15L-18 15L-21 8L-25 13L-27 6Z';
const EARS = 'M-21 -20L-26 -42L-8 -29ZM21 -20L26 -42L8 -29Z';
const EARS_IN = 'M-19.6 -25L-22.6 -37L-12.4 -29.6ZM19.6 -25L22.6 -37L12.4 -29.6Z';
const FUR = 'M-6 -30L-4 -24L-2 -30L0 -23.4L2 -30L4 -24L6 -30M-25 -10L-21 -8M-26 -3L-21.4 -2M25 -10L21 -8M26 -3L21.4 -2';
const TUSK = 'M-7 15.6C-12.6 16.6 -16.8 12 -16.4 4C-13.6 8.6 -10.6 10.6 -6.4 11.2Z';

// ── a straw training post ──
const POST = 'M-2.6 7H2.6V22H-2.6Z';
const STRAW_TOP = 'M-7 -15Q0 -20 7 -15L7.8 -2L-7.8 2Z';
const STRAW_BASE = 'M-7.8 2L7.8 -2L8.2 8Q0 11 -8.2 8Z';
const STRAW = 'M-7 -15Q0 -20 7 -15L8.2 8Q0 11 -8.2 8Z';

// ── the great boulder, cut along y = 0 ──
const ROCK_TOP = 'M-17 0C-19 -8 -15 -18 -5 -21.4C6 -23.4 15.6 -16 17.6 -6L17 0Z';
const ROCK_BASE = 'M-17 0L17 0C19 6 19 12 16 16.4L-16 16.4C-19 12 -19 6 -17 0Z';
const ROCK = 'M-17 0C-19 -8 -15 -18 -5 -21.4C6 -23.4 15.6 -16 17.6 -6L17 0C19 6 19 12 16 16.4L-16 16.4C-19 12 -19 6 -17 0Z';
const ROCK_SHADE = 'M8 -19C15 -15 18.6 -6 18.4 2C18.6 8 18 12 16 16.4L9 16.4C13 10 14 -4 8 -19Z';
const ROCK_CRACKS = 'M-11 -12L-7 -9L-8 -5M3 -16L5 -12M-12 9L-8 7M6 6L10 9L9 13';

// ── a tree to run into ──
const TRUNK = 'M-8 0C-6 -3 -5.6 -20 -5 -50L5 -50C5.6 -20 6 -3 8 0Z';
const CANOPY =
  'M-18 -46C-24 -48 -24 -58 -16 -60C-16 -68 -6 -71 -1 -66C4 -72 15 -69 15 -61C23 -60 23 -48 16 -46C10 -42 -12 -42 -18 -46Z';

// ── the woodblock wave, drawn big: a band 34 long travelling right, crest line on top, navy belly below ──
const W_TOP = 'M-17 -5C-11 -8 -5 -8 0 -5.4C5 -2.8 11 -3 17 -5.6';
const W_BOT = 'M17 6C11 7.6 5 7.6 0 6C-5 4.4 -11 4.4 -17 6';
const W_BODY = W_TOP + 'L17 6C11 7.6 5 7.6 0 6C-5 4.4 -11 4.4 -17 6Z';
const W_BELLY = 'M-17 1.6C-11 0 -5 0 0 1.8C5 3.4 11 3.4 17 1.4L17 6C11 7.6 5 7.6 0 6C-5 4.4 -11 4.4 -17 6Z';
const W_STRIPE = 'M-17 -2.8C-11 -5.4 -5 -5.4 0 -3C5 -0.6 11 -0.8 17 -3.2L17 -1.2C11 1 5 1.2 0 -0.8C-5 -3 -11 -3.2 -17 -0.6Z';
const W_FLOW = 'M-15 3.6C-9 2.2 -4 2.4 1 3.8M4 4.8C8 5.8 12 5.6 16 4.4M-12 -0.2C-8 -1.6 -4 -1.6 -1 -0.6';
/** The head of the wave: the band rears up into a curl whose lip hooks forward and breaks into claws. */
const C_BODY =
  'M-17 -5C-12 -7 -6 -9 -2 -13C2 -20 8 -27 16 -27.6C23 -28 27 -23 26 -17.6C25.4 -13 21.6 -11.6 19 -13.4' +
  'C21.4 -15.6 20.4 -19.6 17 -19.6C12.6 -19.6 10 -14 11 -8C12 -2 15.6 2.4 18.6 5.4C12 7.6 5 7.6 0 6C-5 4.4 -11 4.4 -17 6Z';
const C_HOLLOW = 'M17 -19.6C12.6 -19.6 10 -14 11 -8C12 -2 15.6 2.4 18.6 5.4L13 6.6C8.4 2 6.4 -4 7.2 -10C8.2 -16 12 -19.4 17 -19.6Z';
const C_BELLY = 'M-17 1.6C-11 0 -5 0 0 1.4C4 2.4 8 2.4 11 1.6C12.6 3 14 4.4 15 6.6C9 7.4 4 7.2 0 6C-5 4.4 -11 4.4 -17 6Z';
const C_SWEEP = 'M-15 -2.2C-8 -5 -3 -9 1 -15C5 -21 10 -24.6 16 -25';
const C_FLOW = 'M-12 2.6C-6 1 -1 -2 3 -8M-6 4.4C-1 3 3 0 6 -4M14 -23.4C19 -23.6 22 -21 22.6 -17.8';
const C_CLAWS =
  claw(12, -27.4, 1.15, 0.45) + claw(19.4, -25.6, 0.95, 0.7) + claw(24, -20, 0.8, 1) + claw(3, -21, 0.95, 0.35) + claw(-4.6, -12.6, 0.85, 0.25);
const C_SPRAY = circle(30, -24, 1.7) + circle(32.4, -16.6, 1.3) + circle(27, -32, 1.3) + circle(20.6, -33.4, 1) + circle(34, -28.6, 0.9);

// ── the great boulder, its origin at the middle of the cut; the ground is at y = 48 ──
const R_LEFT = 'C-59 34 -60 14 -57 0';
const R_UPPER = 'C-57 -12 -54 -24 -48 -36C-40 -56 -22 -72 2 -73C28 -73 46 -56 54 -36C58 -24 59 -12 58 0';
const R_RIGHT = 'C60 14 59 34 55 48';
const R_WHOLE = 'M-54 48' + R_LEFT + R_UPPER + R_RIGHT + 'Z';
const R_TOP = 'M-57 0' + R_UPPER + 'Z';
const R_BASE = 'M-57 0L58 0' + R_RIGHT + 'L-54 48' + R_LEFT + 'Z';
const R_SHADE_TOP = 'M28 -70C44 -60 52 -48 56 -32C58 -20 59 -10 58 0L36 0C42 -18 42 -42 28 -70Z';
const R_SHADE_BASE = 'M36 0L58 0C60 14 59 34 55 48L33 48C38 34 38 14 36 0Z';
const R_LIGHT = 'M-46 -36C-38 -52 -24 -64 -6 -68C-18 -58 -28 -46 -32 -30C-36 -22 -42 -16 -50 -12C-50 -20 -49 -28 -46 -36Z';
const R_FACETS = 'M-30 -32L-18 -26L-20 -16M2 -68L7 -56L1 -46M30 -34L38 -24M-44 -6L-33 -4M18 -16L26 -10';
const R_CRACKS = 'M-30 14L-20 20L-22 30M20 10L28 18L27 26M-46 30L-40 33M8 34L14 40';
const R_GROUND = ellipse(1, 48, 56, 4.4);
const R_HATCH = 'M-53 -20L-47 -24M-54 -10L-48 -14M48 -44L52 -38M51 -52L54 -48';
/** The boulder is drawn a little narrower than it was sketched: tall, like a standing stone. */
const slim = (d: string): string => morph(d, (x, y) => [x * 0.8, y]);

// ── the sweep's white arc, round a flat ellipse in front of the body (centre at the origin) ──
function sweepArc(rx: number, ry: number, from: number, to: number): string {
  const n = 18;
  let outer = '';
  let inner = '';
  for (let i = 0; i <= n; i++) {
    const th = from + ((to - from) * i) / n;
    const w = Math.sin((Math.PI * i) / n) ** 0.7;
    const c = Math.cos(th);
    const s = Math.sin(th);
    outer += `${i === 0 ? 'M' : 'L'}${r2(rx * c)} ${r2((ry + 3.4 * w) * s - 1.2 * w)}`;
    inner = `L${r2((rx - 2 * w) * c)} ${r2((ry - 1.4 * w) * s + 0.6 * w)}` + inner;
  }
  return outer + inner + 'Z';
}
const SWEEP_ARC = sweepArc(42, 12, Math.PI + 0.3, 0.75);

// ── the dash's lightning: 100 long from the origin rightwards, yellow with a white core and an orange edge ──
const DASH_A = zigzag(21, 0, 100, 7.5, 7.5);
const DASH_B = zigzag(34, 0, 100, 7, 8);
const SCORCH = zigzag(13, 0, 100, 9, 2.2);
function boltSprite(points: readonly (readonly [number, number])[], seed: number): Shape[] {
  const path = line(points);
  return [
    { d: ellipse(50, 0, 58, 17), fill: 'softGold', opacity: 0.6 },
    { d: path, stroke: 'outline', width: 8.4, opacity: 0.3 },
    { d: path, stroke: 'fxOrange', width: 6.6 },
    { d: forks(points, seed), stroke: 'fxOrange', width: 2.6 },
    { d: path, stroke: 'fxGold', width: 4.2 },
    { d: forks(points, seed), stroke: 'fxGold', width: 1.3 },
    { d: path, stroke: 'fxWhite', width: 1.7 },
    { d: circle(2, 0, 3.4) + circle(98, 0, 3), fill: 'glowGold' },
  ];
}

// ── a straw post to cut, standing on the ground at the origin; its cut runs up to the right ──
const PS_WHOLE = 'M-11 -26Q-12.6 -52 -9 -76Q0 -82 9 -76Q12.6 -52 11 -26Q0 -22 -11 -26Z';
const PS_TOP = 'M-11.7 -56Q-11.6 -68 -9 -76Q0 -82 9 -76Q11.6 -64 11.8 -44Z';
const PS_BASE = 'M-11.7 -56L11.8 -44Q12 -34 11 -26Q0 -22 -11 -26Q-12.2 -40 -11.7 -56Z';
const PS_POLE = 'M-2.8 0V-27H2.8V0Z';
const PS_BANDS_TOP = 'M-10.6 -66Q0 -62 10.6 -66';
const PS_BANDS_BASE = 'M-11.4 -35Q0 -31 11.4 -35';
const PS_STRANDS_TOP = 'M-6 -55V-74M-2 -53V-79M2 -51V-79M6 -49V-74';
const PS_STRANDS_BASE = 'M-6 -28V-53M-2 -27V-51M2 -27V-49M6 -28V-47';
const PS_TUFT = 'M-7 -77L-9 -84M-2 -80L-3 -87M3 -80L4 -87M7 -77L10 -83';
/** The top half carried with its cut's middle on the origin, so it turns about itself as it falls. */
const toCut = (d: string): string => morph(d, (x, y) => [x, y + 50]);

// ── costume: a short cape worn behind the body, streaming out to its left with a ragged hem ──
const CAPE_PTS: readonly (readonly [number, number])[] = [
  [10, -16], [-8, -17.6], [-22, -13], [-33, -5], [-41, 4], [-47, 15], [-51, 23], [-45, 21], [-40, 26],
  [-34, 22.6], [-28, 27.6], [-21, 25], [-13, 27.6], [-5, 25.4], [5, 25], [13, 13], [14, -2],
];
const CAPE = line(CAPE_PTS) + 'Z';
const CAPE_HEM = line([[-44, 11], [-51, 23], [-45, 21], [-40, 26], [-34, 22.6], [-28, 27.6], [-21, 25], [-13, 27.6], [-5, 25.4], [5, 25], [9, 18], [-20, 15]]) + 'Z';
/** Whether a point lies inside the cape (even-odd rule over its outline). */
function inCape(x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = CAPE_PTS.length - 1; i < CAPE_PTS.length; j = i++) {
    const [xi, yi] = CAPE_PTS[i] as readonly [number, number];
    const [xj, yj] = CAPE_PTS[j] as readonly [number, number];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** Squares in a checker over the cape, kept inside it. */
function checks(size: number): string {
  let d = '';
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 14; col++) {
      if ((row + col) % 2 !== 0) continue;
      const x = -54 + col * size;
      const y = -18 + row * size;
      const corners = [inCape(x + 0.6, y + 0.6), inCape(x + size - 0.6, y + 0.6), inCape(x + 0.6, y + size - 0.6), inCape(x + size - 0.6, y + size - 0.6)];
      if (corners.every(Boolean)) d += `M${r2(x)} ${r2(y)}h${size}v${size}h${-size}Z`;
    }
  }
  return d;
}
/** Rows of white triangles over the cape. */
function scales(): string {
  let d = '';
  for (let row = 0; row < 6; row++) {
    const y = -8 + row * 6.4;
    for (let col = 0; col < 12; col++) {
      const x = -50 + col * 6.6 + (row % 2) * 3.3;
      if (!inCape(x - 3.2, y + 4) || !inCape(x + 3.2, y + 4) || !inCape(x, y - 1.4)) continue;
      d += `M${r2(x - 2.8)} ${r2(y + 3.6)}L${r2(x)} ${r2(y - 1.2)}L${r2(x + 2.8)} ${r2(y + 3.6)}Z`;
    }
  }
  return d;
}

// ── lightning crawling along the ground from its feet, out both ways ──
function groundCrackle(seed: number): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const x0 = side * (6 + 6 * noise(i, seed));
    const len = 16 + 14 * noise(i, seed + 1);
    const rise = -2 - 10 * noise(i, seed + 2) * (i > 3 ? 1.6 : 0.6);
    let x = x0;
    let y = 24;
    d += `M${r2(x)} ${r2(y)}`;
    for (let s = 1; s <= 4; s++) {
      x = x0 + (side * len * s) / 4;
      y = 24 + (rise * s) / 4 + (s % 2 === 0 ? 2.4 : -2.4) * (0.6 + noise(i * 4 + s, seed + 3));
      d += `L${r2(x)} ${r2(y)}`;
    }
  }
  return d;
}
const GROUND_A = groundCrackle(3);
const GROUND_B = groundCrackle(8);

// ── woodblock fire for the dance: a length of flame travelling right, its tongues swept back and licking outward (up) ──
const FLAME =
  'M-18 6C-19 0 -20 -5 -26 -11C-17 -9.4 -13 -5.6 -11 -1.6C-12 -8 -14 -14 -21 -20C-8 -16.6 -3 -9 -2 -2.4' +
  'C-2 -9 -4.6 -15 -10 -19C2 -16 6 -8.4 6 -1.6C7.4 -6 7 -10 3.6 -13.6C12.6 -10.6 16 -4 17 2C17.6 3.4 18 4.6 18 6Q0 9 -18 6Z';
const FLAME_B = morph(FLAME, (x, y) => [x * 0.94, 6 + (y - 6) * 1.14]);
const FLAME_CURLS = 'M-14 0Q-16 -5 -20 -9M-6 -2Q-8 -9 -14 -14M3 -2Q3.6 -8 0 -13';
function flame(d: string): Shape[] {
  return [
    { d: ellipse(-2, -3, 25, 15), fill: 'softOrange', opacity: 0.55 },
    { d, fill: 'fxRed', stroke: 'outline', width: 1.6 },
    { d: shrink(d, 0.7, 0, 6), fill: 'fxOrange' },
    { d: shrink(d, 0.4, 0, 6), fill: 'fxGold' },
    { d: ellipse(0, 3.8, 7, 2.2), fill: 'fxWhite', opacity: 0.85 },
    { d: FLAME_CURLS, stroke: 'outline', width: 1, opacity: 0.5 },
  ];
}
const BLADE_LICKS = 'M14 -2.4Q15 -6 13 -8.6Q17 -6 17.6 -2.6ZM24 -2.6Q25.4 -7 23 -10Q28 -7 28 -2.8ZM34 -2.8Q35 -6 33.4 -8Q37 -5.6 37.6 -3Z';

// ── a big tree to charge into, standing on the origin, about three times the body's height ──
const TREE_TRUNK = 'M-16 0C-11 -4 -9 -10 -8 -24L-7 -96L7 -96L8 -24C9 -10 11 -4 16 0Z';
const TREE_CANOPY =
  'M-58 -112C-66 -124 -60 -140 -46 -142C-44 -158 -26 -166 -12 -158C-4 -172 18 -172 26 -158C40 -164 58 -152 56 -136' +
  'C68 -128 66 -108 54 -102C56 -88 40 -80 28 -88C18 -78 -2 -80 -8 -90C-20 -80 -40 -84 -42 -96C-56 -96 -64 -104 -58 -112Z';
const TREE_SHADE =
  'M-42 -100C-30 -94 -18 -96 -12 -104C-4 -96 10 -96 16 -104C26 -96 42 -98 50 -108C54 -98 44 -88 30 -92' +
  'C20 -84 4 -86 -4 -94C-16 -86 -34 -90 -42 -100Z';
const TREE_LIGHT = 'M-46 -130C-42 -146 -28 -152 -16 -146C-26 -142 -34 -136 -38 -126ZM0 -156C8 -163 20 -161 25 -152C16 -152 8 -150 3 -146Z';
const TREE_LEAVES = 'M-30 -126Q-26 -131 -22 -126M-6 -140Q-2 -145 2 -140M20 -128Q24 -133 28 -128M-18 -112Q-14 -117 -10 -112M36 -118Q40 -123 44 -118M-48 -118Q-44 -123 -40 -118';
const TREE_BARK = 'M-3 -88V-74M3 -64V-44M-4 -38V-22M2 -18V-8M-11 -3Q-6 -7 -6 -14M11 -3Q6 -7 6 -14';
const TREE_TRUNK_LIGHT = 'M-5 -92L-4.4 -24C-5 -12 -7 -6 -10 -2L-13 -2C-9 -8 -7.6 -16 -7.6 -26L-7 -92Z';
const TREE_BRANCHES = 'M-6 -80L-20 -96M6 -72L22 -90M-2 -94L-6 -104';

// ── the boar's head mask, drawn over the top of the body ──
const MASK_SHADE = 'M14 -30C26 -26 31 -12 30 10L27 6L25 13L21 8L18 15L12 15C22 4 24 -16 14 -30Z';
const MASK_LIGHT = 'M-24 -18C-22 -26 -14 -30 -6 -30C-14 -26 -18 -22 -20 -14Z';
const MASK_MANE = 'M-9 -30L-6 -40L-3 -31L0 -41L3 -31L6 -39L9 -30Z';
const MASK_BROW = 'M-20 -17L-6 -13.4M20 -17L6 -13.4';

const sprites = {
  /** A big tree, drawn like a print: a round canopy with a shaded underside and leaf marks, a barked trunk. */
  p03Tree: [
    { d: ellipse(0, 0, 34, 4.4), fill: 'outline', opacity: 0.3 },
    { d: TREE_BRANCHES, stroke: 'outline', width: 6.4 },
    { d: TREE_BRANCHES, stroke: 'fxBrown', width: 4 },
    { d: TREE_TRUNK, fill: 'fxBrown', stroke: 'outline', width: 2.2 },
    { d: TREE_TRUNK_LIGHT, fill: 'woodLight', opacity: 0.5 },
    { d: TREE_BARK, stroke: 'outline', width: 1.3, opacity: 0.5 },
    { d: TREE_CANOPY, fill: 'fxGreen', stroke: 'outline', width: 2.4 },
    { d: TREE_SHADE, fill: 'outline', opacity: 0.24 },
    { d: TREE_LIGHT, fill: 'fxWhite', opacity: 0.3 },
    { d: TREE_LEAVES, stroke: 'outline', width: 1.3, opacity: 0.45 },
  ],
  /** The dent and cracks a head leaves in a trunk. */
  p03TreeCrack: [
    { d: ellipse(-6, -28, 4, 6), fill: 'outline', opacity: 0.35 },
    { d: 'M-8 -36L-4 -32L-7 -26L-2 -21M-4 -30L1 -33M-6 -22L-1 -16', stroke: 'outline', width: 1.5 },
  ],
  /** The boar's head mask: grey fur shaded on one side, a mane, pink ears and snout, white tusks, pale glassy rims round the eye holes. */
  p03Mask: [
    { d: EARS, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: EARS_IN, fill: 'fxPink' },
    { d: MASK_MANE, fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    // The eye holes wind the other way, so they are cut out and its own eyes show through.
    { d: MASK + EYE_HOLES, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: MASK_SHADE, fill: 'outline', opacity: 0.2 },
    { d: MASK_LIGHT, fill: 'fxWhite', opacity: 0.3 },
    { d: FUR, stroke: 'outline', width: 1.2, opacity: 0.4 },
    { d: MASK_BROW, stroke: 'outline', width: 1.8, opacity: 0.55 },
    { d: EYE_HOLES, stroke: 'fxCyan', width: 2.2 },
    { d: EYE_HOLES, stroke: 'fxWhite', width: 0.7, opacity: 0.7 },
    { d: ellipse(0, 10.6, 9.6, 6.6), fill: 'fxPink', stroke: 'outline', width: O },
    { d: ellipse(-3, 7.6, 3.4, 1.6), fill: 'fxWhite', opacity: 0.5 },
    { d: ellipse(-3.4, 10.8, 1.6, 2.5) + ellipse(3.4, 10.8, 1.6, 2.5), fill: 'outline' },
    { d: TUSK + mirror(TUSK), fill: 'fxWhite', stroke: 'outline', width: 1.3 },
  ],
  /** A length of the dance's fire, two drawings to alternate. */
  p03Flame: flame(FLAME),
  p03FlameB: flame(FLAME_B),
  /** The blaze riding the point of the blade. */
  p03FlameHead: [
    { d: circle(0, -4, 22), fill: 'glowOrange' },
    { d: BURST, fill: 'fxRed', stroke: 'outline', width: 1.6 },
    { d: shrink(BURST, 0.68, 0, 6), fill: 'fxOrange' },
    { d: shrink(BURST, 0.38, 0, 6), fill: 'fxGold' },
    { d: ellipse(0, 3, 5, 3.4), fill: 'fxWhite' },
  ],
  /** The sun that blazes up behind the finished circle: a wide warm light, a ring of woodblock rays, a red disc with a white-hot heart. */
  p03Sun: [
    { d: circle(0, 0, 124), fill: 'softOrange', opacity: 0.75 },
    { d: circle(0, 0, 70), fill: 'softGold', opacity: 0.9 },
    { d: sunburst(18, 40, 80), fill: 'fxOrange', stroke: 'outline', width: 1.6 },
    { d: sunburst(18, 38, 62), fill: 'fxGold' },
    { d: circle(0, 0, 41), fill: 'fxRed', stroke: 'outline', width: 2.2 },
    { d: circle(0, 0, 36), fill: 'glowGold' },
    { d: circle(0, 0, 41), stroke: 'fxOrange', width: 2.4 },
  ],
  /** A glowing ember. */
  p03Ember: [
    { d: circle(0, 0, 4.6), fill: 'glowOrange' },
    { d: 'M0 -3L1.6 0L0 3L-1.6 0Z', fill: 'fxGold', stroke: 'fxRed', width: 0.7 },
  ],
  /** The black blade heated through: a red-hot edge, flames licking off its back, a haze of heat. */
  p03BladeHot: [
    { d: ellipse(28, -2, 25, 8), fill: 'softOrange', opacity: 0.75 },
    { d: BLADE_LICKS, fill: 'fxOrange', stroke: 'outline', width: 0.8 },
    { d: BLADE, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M8.6 0.9L39.6 0.4Q44.4 -0.8 46.8 -3.9L47.6 -4.8', stroke: 'fxRed', width: 2.8 },
    { d: 'M8.6 0.9L39.6 0.4Q44.4 -0.8 46.8 -3.9L47.6 -4.8', stroke: 'fxOrange', width: 1.5 },
    { d: 'M8.6 0.9L39.6 0.4Q44.4 -0.8 46.8 -3.9', stroke: 'fxGold', width: 0.6 },
    { d: circle(46.6, -4.2, 2), fill: 'glowGold' },
    { d: GRIP, fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: WRAP, stroke: 'fxGrey', width: 0.9 },
    { d: ellipse(6.3, 0, 2.1, 5.6), fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
  ],
  /** The night sky glowing warm round the fire. */
  p03SkyGlow: [{ d: circle(0, 0, 110), fill: 'softOrange', opacity: 0.6 }],
  /** Warm light thrown on the ground under the fire. */
  p03GroundGlow: [{ d: ellipse(0, 0, 96, 9), fill: 'softOrange', opacity: 0.8 }],
  /** The dash's lightning bolt, two drawings to flicker between. */
  p03BoltA: boltSprite(DASH_A, 2),
  p03BoltB: boltSprite(DASH_B, 6),
  /** The ground burnt along the path of the dash, embers still glowing in it. */
  p03Scorch: [
    { d: ribbon(SCORCH, 2.2), fill: 'fxBlack', opacity: 0.6 },
    { d: line(SCORCH), stroke: 'fxOrange', width: 0.8, opacity: 0.8 },
    { d: circle(12, -1, 0.9) + circle(37, 1, 0.8) + circle(61, -1, 1) + circle(84, 1, 0.8), fill: 'fxGold' },
  ],
  /** Where it pushed off: a dent in the ground, cracks running out of it, an orange glow in the cracks. */
  p03Crater: [
    { d: ellipse(0, 0, 22, 4.4), fill: 'fxBlack', opacity: 0.55 },
    { d: ellipse(0, 0, 22, 4.4), stroke: 'fxOrange', width: 1, opacity: 0.7 },
    { d: 'M-20 0L-28 -1.4L-33 0.4M-13 2.8L-20 6M13 2.8L22 6.4M20 0L30 -1.2M-5 3.6L-8 7M6 3.6L9 7.4', stroke: 'outline', width: 1.6 },
    { d: 'M-20 0L-28 -1.4M13 2.8L22 6.4M20 0L30 -1.2', stroke: 'fxGold', width: 0.6 },
  ],
  /** The body smeared out along the dash for a single frame: its own colour, a gold edge, speed lines. */
  p03Smear: [
    { d: ellipse(-10, 0, 56, 26), fill: 'softGold', opacity: 0.55 },
    { d: 'M26 0C26 -14 16 -22 0 -22L-48 -6Q-54 0 -48 6L0 22C16 22 26 14 26 0Z', fill: 'body', stroke: 'fxGold', width: 2.2 },
    { d: 'M-2 -9L-36 -4M-2 0L-50 0M-2 9L-36 4', stroke: 'fxWhite', width: 1.6, opacity: 0.9 },
    { d: 'M8 -4Q11 -2 14 -4M17 -4Q20 -2 23 -4', stroke: 'outline', width: 1.6 },
  ],
  /** An afterimage left on the path: a gold outline of the body with its eyes shut, filled with light. */
  p03Ghost: [
    { d: circle(0, 0, 26), fill: 'softGold', opacity: 0.45 },
    { d: circle(0, 0, 26), stroke: 'fxGold', width: 2.4 },
    { d: 'M-14 -2Q-10.4 1.4 -6.8 -2M6.8 -2Q10.4 1.4 14 -2', stroke: 'fxGold', width: 2.2 },
  ],
  /** A tall straw post on a pole, standing on the origin. */
  p03Post: [
    { d: ellipse(0, 0, 14, 2.6), fill: 'outline', opacity: 0.3 },
    { d: PS_POLE, fill: 'wood', stroke: 'outline', width: 1.6 },
    { d: PS_WHOLE, fill: 'woodLight', stroke: 'outline', width: 2 },
    { d: 'M5 -74Q11 -52 9.6 -28L11 -26Q12.6 -52 9 -76Z', fill: 'wood', opacity: 0.45 },
    { d: PS_STRANDS_TOP + PS_STRANDS_BASE, stroke: 'wood', width: 1, opacity: 0.55 },
    { d: PS_BANDS_TOP + PS_BANDS_BASE, stroke: 'wood', width: 2.8 },
    { d: PS_TUFT, stroke: 'woodLight', width: 1.6 },
    { d: PS_TUFT, stroke: 'outline', width: 0.6, opacity: 0.5 },
  ],
  /** Its foot, left standing after the cut, the cut face pale. */
  p03PostBase: [
    { d: ellipse(0, 0, 14, 2.6), fill: 'outline', opacity: 0.3 },
    { d: PS_POLE, fill: 'wood', stroke: 'outline', width: 1.6 },
    { d: PS_BASE, fill: 'woodLight', stroke: 'outline', width: 2 },
    { d: PS_STRANDS_BASE, stroke: 'wood', width: 1, opacity: 0.55 },
    { d: PS_BANDS_BASE, stroke: 'wood', width: 2.8 },
    { d: 'M-11.7 -56L11.8 -44', stroke: 'paper', width: 2 },
  ],
  /** Its top, cut off: the middle of the cut on the origin. */
  p03PostTop: [
    { d: toCut(PS_TOP), fill: 'woodLight', stroke: 'outline', width: 2 },
    { d: toCut(PS_STRANDS_TOP), stroke: 'wood', width: 1, opacity: 0.55 },
    { d: toCut(PS_BANDS_TOP), stroke: 'wood', width: 2.8 },
    { d: toCut(PS_TUFT), stroke: 'woodLight', width: 1.6 },
    { d: toCut('M-11.7 -56L11.8 -44'), stroke: 'paper', width: 2 },
  ],
  /** A yellow cape streaming behind it, deepening to orange at the ragged hem, covered in white triangles. */
  p03CoatGold: [
    { d: CAPE, fill: 'fxGold', stroke: 'outline', width: 1.8 },
    { d: CAPE_HEM, fill: 'fxOrange', opacity: 0.6 },
    { d: scales(), fill: 'fxWhite', stroke: 'outline', width: 0.7 },
    { d: 'M-30 -2Q-38 8 -44 18M-18 4Q-22 14 -24 22', stroke: 'outline', width: 1, opacity: 0.35 },
    { d: CAPE, stroke: 'outline', width: 1.8 },
  ],
  /** A green-and-black checked cape streaming behind it. */
  p03CoatCheck: [
    { d: CAPE, fill: 'fxGreen', stroke: 'outline', width: 1.8 },
    { d: checks(5), fill: 'fxBlack' },
    { d: 'M-30 -2Q-38 8 -44 18M-18 4Q-22 14 -24 22', stroke: 'fxWhite', width: 1, opacity: 0.3 },
    { d: CAPE, stroke: 'outline', width: 1.8 },
  ],
  /** Lightning crawling along the ground out from its feet; flick between the two. */
  p03CrackleA: [
    { d: GROUND_A, stroke: 'outline', width: 3.6, opacity: 0.45 },
    { d: GROUND_A, stroke: 'fxOrange', width: 3 },
    { d: GROUND_A, stroke: 'fxGold', width: 1.8 },
    { d: GROUND_A, stroke: 'fxWhite', width: 0.7 },
  ],
  p03CrackleB: [
    { d: GROUND_B, stroke: 'outline', width: 3.6, opacity: 0.45 },
    { d: GROUND_B, stroke: 'fxOrange', width: 3 },
    { d: GROUND_B, stroke: 'fxGold', width: 1.8 },
    { d: GROUND_B, stroke: 'fxWhite', width: 0.7 },
  ],

  /**
   * The black blade, drawn properly: a pale halo so it shows on a dark page,
   * a black blade with a white temper line along the edge, a grey spine,
   * a glint at the point, a wrapped grip and a round black guard.
   */
  p03Blade: [
    { d: ellipse(28, -0.8, 22, 4.6), fill: 'softWhite', opacity: 0.22 },
    { d: BLADE, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M8.6 0.9L39.6 0.4Q44.4 -0.8 46.8 -3.9L47.6 -4.8', stroke: 'fxWhite', width: 1.7 },
    { d: 'M9 -1.4L40 -2', stroke: 'fxGrey', width: 0.9, opacity: 0.9 },
    { d: circle(46.6, -4.2, 1.4), fill: 'fxWhite' },
    { d: GRIP, fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: WRAP, stroke: 'fxGrey', width: 0.9 },
    { d: ellipse(6.3, 0, 2.1, 5.6), fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
    { d: ellipse(6.3, -1.6, 0.8, 2), fill: 'fxWhite', opacity: 0.5 },
  ],
  /** Water coiling along the blade while it breathes, from the guard toward the point. */
  p03BladeWater: [
    {
      d: 'M8 -1C12 -7 16 -7 20 -2C24 3 28 3 32 -2C35 -6 39 -6 44 -3L44 1C39 -2 35 -2 32 2C28 7 24 7 20 2C16 -3 12 -3 8 3Z',
      fill: 'fxBlue',
      stroke: 'outline',
      width: 1.1,
    },
    { d: 'M10 -1.4C13 -5 16 -5 19 -1.6M27 2.6C29 4 31 3.4 33 1M37 -3.6C39 -4.6 41 -4.4 43 -3', stroke: 'fxCyan', width: 1.3 },
    { d: claw(16, -5.4, 0.55, 0.3) + claw(37.6, -4.6, 0.5, 0.3), fill: 'fxWhite', stroke: 'outline', width: 0.8 },
  ],
  /** A length of the woodblock wave: navy belly, blue body, a pale stripe, white flow lines, claws of foam on the crest. */
  p03Wave: [
    { d: W_BODY, fill: 'fxBlue' },
    { d: W_BELLY, fill: 'fxBlack', opacity: 0.42 },
    { d: W_STRIPE, fill: 'fxCyan', opacity: 0.9 },
    { d: W_FLOW, stroke: 'fxWhite', width: 0.95, opacity: 0.9 },
    { d: W_TOP, stroke: 'outline', width: 1.7 },
    { d: W_BOT, stroke: 'outline', width: 1.7 },
    { d: claw(-3, -6.4, 1.2, 0.2), fill: 'fxWhite', stroke: 'outline', width: 1.05 },
    { d: circle(-9.6, -11.6, 1.1) + circle(14.6, -9.6, 0.9), fill: 'fxWhite', stroke: 'outline', width: 0.6 },
  ],
  /** The same length with its foam in other places, to alternate with it. */
  p03WaveB: [
    { d: W_BODY, fill: 'fxBlue' },
    { d: W_BELLY, fill: 'fxBlack', opacity: 0.42 },
    { d: W_STRIPE, fill: 'fxCyan', opacity: 0.9 },
    { d: W_FLOW, stroke: 'fxWhite', width: 0.95, opacity: 0.9 },
    { d: W_TOP, stroke: 'outline', width: 1.7 },
    { d: W_BOT, stroke: 'outline', width: 1.7 },
    { d: 'M-6 -6.4Q-3 -8.6 0 -6.6M6 -4.6Q9 -6.4 12 -4.8', stroke: 'fxWhite', width: 1.3 },
    { d: circle(-12, -9.4, 1) + circle(8.6, -12.2, 1.1), fill: 'fxWhite', stroke: 'outline', width: 0.6 },
  ],
  /** The head of the wave: it rears up and its lip curls forward, breaking into claws and spray. */
  p03Crest: [
    { d: C_BODY, fill: 'fxBlue', stroke: 'outline', width: 1.8 },
    { d: C_HOLLOW, fill: 'fxBlack', opacity: 0.45 },
    { d: C_BELLY, fill: 'fxBlack', opacity: 0.42 },
    { d: C_SWEEP, stroke: 'fxCyan', width: 3.4 },
    { d: C_SWEEP, stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
    { d: C_FLOW, stroke: 'fxWhite', width: 0.95, opacity: 0.9 },
    { d: C_CLAWS, fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: C_SPRAY, fill: 'fxWhite', stroke: 'outline', width: 0.7 },
  ],
  /** A burst of foam where the wave strikes: claws flung up and out, and flying drops. */
  p03Spray: [
    {
      d: claw(-8, 0, 1.6, -0.6) + claw(0, -2, 2, 0.1) + claw(9, 0, 1.5, 0.7) + claw(-3, 4, 1.1, -0.2),
      fill: 'fxWhite',
      stroke: 'outline',
      width: 1.2,
    },
    { d: circle(-16, -10, 1.8) + circle(14, -16, 1.6) + circle(4, -24, 1.4) + circle(-8, -20, 1.2) + circle(19, -6, 1.2), fill: 'fxWhite', stroke: 'outline', width: 0.8 },
    { d: circle(-12, -16, 1.1) + circle(10, -22, 1) + circle(20, -12, 0.9), fill: 'fxCyan', stroke: 'outline', width: 0.6 },
  ],
  /** The white arc the blade leaves for a frame or two as it sweeps round the front. */
  p03SweepArc: [
    { d: SWEEP_ARC, fill: 'fxCyan', stroke: 'outline', width: 1.2 },
    { d: shrink(SWEEP_ARC, 0.97, 0, 0), fill: 'fxWhite' },
  ],
  /** The great boulder, whole: shadow side, a lit facet, cracks and chisel marks. */
  p03Rock: [
    { d: R_GROUND, fill: 'outline', opacity: 0.32 },
    { d: slim(R_WHOLE), fill: 'fxGrey', stroke: 'outline', width: 2.6 },
    { d: slim(R_SHADE_TOP) + slim(R_SHADE_BASE), fill: 'outline', opacity: 0.26 },
    { d: slim(R_LIGHT), fill: 'fxWhite', opacity: 0.24 },
    { d: slim(R_FACETS) + slim(R_CRACKS), stroke: 'outline', width: 1.7, opacity: 0.5 },
    { d: slim(R_HATCH), stroke: 'outline', width: 1.3, opacity: 0.35 },
    { d: slim(R_WHOLE), stroke: 'outline', width: 2.6 },
  ],
  /** Its top, cut off clean along y = 0. */
  p03RockTop: [
    { d: slim(R_TOP), fill: 'fxGrey', stroke: 'outline', width: 2.6 },
    { d: slim(R_SHADE_TOP), fill: 'outline', opacity: 0.26 },
    { d: slim(R_LIGHT), fill: 'fxWhite', opacity: 0.24 },
    { d: slim(R_FACETS), stroke: 'outline', width: 1.7, opacity: 0.5 },
    { d: slim(R_HATCH), stroke: 'outline', width: 1.3, opacity: 0.35 },
    { d: 'M-44 -1.6L46 -1.6', stroke: 'paper', width: 1.6, opacity: 0.7 },
    { d: slim(R_TOP), stroke: 'outline', width: 2.6 },
  ],
  /** Its foot, left standing, with the fresh-cut face showing pale on top. */
  p03RockBase: [
    { d: R_GROUND, fill: 'outline', opacity: 0.32 },
    { d: slim(R_BASE), fill: 'fxGrey', stroke: 'outline', width: 2.6 },
    { d: slim(R_SHADE_BASE), fill: 'outline', opacity: 0.26 },
    { d: slim(R_CRACKS), stroke: 'outline', width: 1.7, opacity: 0.5 },
    { d: ellipse(0.4, 0, 46, 4), fill: 'paper', stroke: 'outline', width: 1.8 },
    { d: 'M-32 -0.6L-8 -1.4M6 0.8L29 0.2', stroke: 'fxGrey', width: 1.2, opacity: 0.7 },
  ],
  /** The ground darkened where the wave fell as rain. */
  p03Puddle: [
    { d: ellipse(0, 0, 112, 3.6), fill: 'fxBlue', opacity: 0.32 },
    { d: 'M-80 -0.8L-40 -1.2M-6 -1L30 -1.4M56 -0.8L86 -1', stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
  ],
  /** The cut showing for an instant: a white line straight through, with a haze of light. */
  p03Seam: [
    { d: ellipse(0, 0, 54, 7), fill: 'softWhite', opacity: 0.8 },
    { d: 'M-48 -0.2L0 -2.2L50 -0.2L0 2.2Z', fill: 'fxWhite' },
  ],

  /**
   * A plain black blade with a pale cutting edge, so it shows on a dark page:
   * a faint pale glow round the whole blade, a bright edge, a grey spine.
   */
  inkBlade: [
    { d: BLADE + GRIP, stroke: 'fxWhite', width: 4.8, opacity: 0.3 },
    { d: BLADE, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: BLADE_EDGE, stroke: 'fxWhite', width: 1.9 },
    { d: 'M9 -1.3L40 -1.9', stroke: 'fxGrey', width: 1.1, opacity: 0.9 },
    { d: GRIP, fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: WRAP, stroke: 'fxWhite', width: 0.9, opacity: 0.75 },
    { d: GUARD, fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
  ],
  /** The same blade burning red. */
  emberBlade: [
    { d: BLADE, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M8.6 0.2L40 -0.4Q44.6 -1.4 46.6 -3.8', stroke: 'fxOrange', width: 2.2 },
    { d: BLADE_EDGE, stroke: 'fxGold', width: 1.1 },
    { d: GRIP, fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: WRAP, stroke: 'fxWhite', width: 0.9, opacity: 0.75 },
    { d: GUARD, fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
  ],
  /** A steel blade with a zigzag of lightning in its temper line. */
  boltBlade: [
    { d: BLADE, fill: 'metal', stroke: 'outline', width: O },
    { d: 'M10 0.4L14 -1.2L18 1L22 -1.4L26 0.8L30 -1.4L34 0.6L38 -1.2L42 -0.6', stroke: 'fxGold', width: 1.3 },
    { d: GRIP, fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: WRAP, stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: GUARD, fill: 'fxBlack', stroke: 'fxGold', width: 1.2 },
  ],
  /**
   * A hand hovering over the hilt, fingers curled down toward it. It sits on
   * the body, so it is drawn a shade darker than the body with a gold rim of
   * crackling charge round it, or it would be lost there.
   */
  hiltHand: [
    { d: circle(0, 0, 5), stroke: 'fxGold', width: 3, opacity: 0.85 },
    { d: 'M-2.6 3Q-3.4 5.6 -2 7M0 3.6Q0 6.4 1.4 7.6M2.6 3Q3.6 5.4 4.6 6', stroke: 'outline', width: 3.2 },
    { d: 'M-2.6 3Q-3.4 5.6 -2 7M0 3.6Q0 6.4 1.4 7.6M2.6 3Q3.6 5.4 4.6 6', stroke: 'shade', width: 1.5 },
    { d: circle(0, 0, 4.6), fill: 'shade', stroke: 'outline', width: 1.4 },
    { d: 'M-2.4 -2.2Q-0.6 -3.6 1.4 -3', stroke: 'paper', width: 1, opacity: 0.5 },
  ],
  /** A black scabbard, its mouth on the origin, running left. */
  scabbard: [
    { d: 'M0 -3L-37 -2.4Q-40.6 -2.2 -40.6 0.2Q-40.6 2.6 -37 2.8L0 3.2Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-2 -1.4L-36 -0.8', stroke: 'fxGrey', width: 1, opacity: 0.8 },
    { d: 'M-1.4 -3.2V3.4', stroke: 'fxGold', width: 2 },
    { d: 'M-8 -3V3.2M-11 -3V3.2', stroke: 'fxWhite', width: 1.1, opacity: 0.85 },
  ],
  /** A saw-toothed blade, teeth up; flip it with `sx` for the other hand. */
  sawBlade: [
    { d: SAW, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M9 0.4L41 0.2', stroke: 'fxWhite', width: 1.1, opacity: 0.8 },
    { d: GRIP, fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: 'M-5.4 -2.5L-3.4 2.5M-2 -2.5L0 2.5M1.4 -2.5L3.4 2.5', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: ellipse(6.3, 0, 1.6, 4.4), fill: 'fxBlack', stroke: 'fxGrey', width: 1.1 },
  ],

  /** A length of woodblock water: deep blue bands, white flow lines, claws of foam on the crest. */
  waveBand: [
    { d: WATER, fill: 'fxBlue' },
    { d: WATER_LIGHT, fill: 'fxCyan', opacity: 0.7 },
    { d: WATER_LINES, stroke: 'fxWhite', width: 1.1, opacity: 0.9 },
    { d: WATER_EDGES, stroke: 'outline', width: O },
    { d: WATER_CLAWS, fill: 'fxWhite', stroke: 'outline', width: 1.15 },
  ],
  /** The same length of water without a claw, to alternate with it. */
  waveBandPlain: [
    { d: WATER, fill: 'fxBlue' },
    { d: WATER_LIGHT, fill: 'fxCyan', opacity: 0.7 },
    { d: WATER_LINES, stroke: 'fxWhite', width: 1.1, opacity: 0.9 },
    { d: WATER_EDGES, stroke: 'outline', width: O },
  ],
  /** The leading end of the water: it rears up and curls over, breaking into claws. */
  waveCrest: [
    { d: CREST, fill: 'fxBlue', stroke: 'outline', width: O },
    { d: CREST_LIGHT, stroke: 'fxCyan', width: 2.6, opacity: 0.8 },
    { d: 'M-11 3Q-3 1.4 4 3', stroke: 'fxWhite', width: 1.1, opacity: 0.9 },
    { d: CREST_CLAWS, fill: 'fxWhite', stroke: 'outline', width: 1.15 },
    { d: circle(19.6, -15.4, 1.5) + circle(21.4, -9.6, 1.2) + circle(17, -19.6, 1.1), fill: 'fxWhite', stroke: 'outline', width: 0.8 },
  ],
  /** A thrown-off fleck of foam. */
  foamFleck: [{ d: shrink(CLAW, 0.8, 0, -4), fill: 'fxWhite', stroke: 'outline', width: 1 }],
  /** A drop of water, blue with a white catch-light. */
  waterDrop: [
    { d: 'M0 -4.6C2.6 -1 3.4 0.6 3.4 1.9A3.4 3.4 0 0 1 -3.4 1.9C-3.4 0.6 -2.6 -1 0 -4.6Z', fill: 'fxBlue', stroke: 'outline', width: 1 },
    { d: 'M-1.4 0.6Q-1.6 2.4 -0.2 3', stroke: 'fxWhite', width: 0.9 },
  ],

  /** A length of woodblock fire: red tongues, orange and gold within, dark outlines. */
  flameBand: [
    { d: FIRE, fill: 'fxRed', stroke: 'outline', width: O },
    { d: FIRE_MID, fill: 'fxOrange' },
    { d: FIRE_CORE, fill: 'fxGold' },
    { d: FIRE_CURLS, stroke: 'outline', width: 1, opacity: 0.55 },
  ],
  /** The fire at the blade itself: a bigger blaze. */
  flameBurst: [
    { d: BURST, fill: 'fxRed', stroke: 'outline', width: O },
    { d: shrink(BURST, 0.66, 0, 6), fill: 'fxOrange' },
    { d: shrink(BURST, 0.34, 0, 6), fill: 'fxGold' },
    { d: ellipse(0, 3, 4, 3), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A sun behind it: a red disc in a ring of flame-coloured rays, outlined like a print. */
  sunDisc: [
    { d: sunburst(16, 30, 60), fill: 'fxOrange', stroke: 'outline', width: 1.4 },
    { d: sunburst(16, 26, 44), fill: 'fxGold', opacity: 0.9 },
    { d: circle(0, 0, 32), fill: 'fxRed', stroke: 'outline', width: 2 },
    { d: circle(0, 0, 26), stroke: 'fxOrange', width: 2.4 },
  ],
  /** The flame-shaped mark that burns in on its brow. */
  browMark: [
    {
      d: 'M-3.6 4C-5.6 1 -4.4 -2 -5 -5C-3 -3.4 -2.6 -2 -2 -0.6C-1.6 -3.6 -2 -6 -0.4 -8.6C0.6 -5.6 2 -4 1.8 -1.6C2.8 -2.6 3.6 -3.6 3.6 -5.6C5.6 -2.4 5.6 1.6 3.6 4Q0 5.6 -3.6 4Z',
      fill: 'fxRed',
      stroke: 'outline',
      width: 1.1,
    },
    { d: 'M-1.6 3Q-2.4 0.6 -1.6 -1.6M1.4 3Q2.2 1 2 -0.8', stroke: 'fxOrange', width: 1 },
  ],
  /** A spark of fire drifting up. */
  cinder: [{ d: 'M0 -3.6L1.9 0L0 3.6L-1.9 0Z', fill: 'fxOrange', stroke: 'outline', width: 0.8 }],
  /** A snowflake: a white dot with a dark rim, for the remembered winter night. */
  flake: [{ d: circle(0, 0, 1.6), fill: 'fxWhite', stroke: 'outline', width: 0.6 }],

  /** A straight bolt of lightning, 100 long: the path it ran. */
  boltLineA: [
    { d: ribbon(BOLT_A, 2.6), fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: forks(BOLT_A, 1), stroke: 'fxGold', width: 1.6 },
    { d: line(BOLT_A), stroke: 'fxWhite', width: 1.1 },
  ],
  boltLineB: [
    { d: ribbon(BOLT_B, 2.6), fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: forks(BOLT_B, 5), stroke: 'fxGold', width: 1.6 },
    { d: line(BOLT_B), stroke: 'fxWhite', width: 1.1 },
  ],
  /** Lightning crackling round its lower half; flick between the two. */
  crackleA: [
    { d: CRACKLE_A, stroke: 'outline', width: 3.4 },
    { d: CRACKLE_A, stroke: 'fxGold', width: 1.8 },
    { d: CRACKLE_A, stroke: 'fxWhite', width: 0.6 },
  ],
  crackleB: [
    { d: CRACKLE_B, stroke: 'outline', width: 3.4 },
    { d: CRACKLE_B, stroke: 'fxGold', width: 1.8 },
    { d: CRACKLE_B, stroke: 'fxWhite', width: 0.6 },
  ],
  /** A straw post for practice cuts, whole, and in its two halves after a diagonal cut. */
  strawPost: [
    { d: POST, fill: 'wood', stroke: 'outline', width: 1.4 },
    { d: STRAW, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-4 -14V8M0 -16V9.6M4 -14V8', stroke: 'wood', width: 0.9, opacity: 0.5 },
    { d: 'M-7.6 -7Q0 -4 7.6 -7M-8 3.4Q0 6.4 8 3.4', stroke: 'wood', width: 2.2 },
  ],
  strawTop: [
    { d: STRAW_TOP, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-4 -14V0.6M0 -16V-0.4M4 -14V-1', stroke: 'wood', width: 0.9, opacity: 0.5 },
    { d: 'M-7.6 -7Q0 -4 7.6 -7', stroke: 'wood', width: 2.2 },
  ],
  strawBase: [
    { d: POST, fill: 'wood', stroke: 'outline', width: 1.4 },
    { d: STRAW_BASE, fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-4 1.2V8M0 0.2V9.6M4 -0.8V8', stroke: 'wood', width: 0.9, opacity: 0.5 },
    { d: 'M-8 3.4Q0 6.4 8 3.4', stroke: 'wood', width: 2.2 },
    { d: 'M-7.8 2L7.8 -2', stroke: 'paper', width: 1.2, opacity: 0.8 },
  ],

  /** The great boulder, whole, and its two halves once cut. */
  boulder: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.2 },
    { d: ROCK_CRACKS, stroke: 'outline', width: 1.1, opacity: 0.55 },
  ],
  boulderTop: [
    { d: ROCK_TOP, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M8 -19C15 -15 18.6 -6 17 0L11 0C13 -6 12 -12 8 -19Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-11 -12L-7 -9L-8 -5M3 -16L5 -12', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-16 -1.2H16.4', stroke: 'fxWhite', width: 1.4, opacity: 0.8 },
  ],
  boulderBase: [
    { d: ROCK_BASE, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M17 0C19 6 19 12 16 16.4L9 16.4C13 10 14 4 12 0Z', fill: 'outline', opacity: 0.2 },
    { d: ellipse(0, 0.4, 16.6, 2.2), fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M-12 9L-8 7M6 6L10 9L9 13', stroke: 'outline', width: 1.1, opacity: 0.55 },
  ],

  /** A hollowed boar's head worn as a mask, in body coordinates: grey fur, pink snout, tusks, pale-ringed eye holes. */
  boarMask: [
    { d: EARS, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: EARS_IN, fill: 'fxPink' },
    // The eye holes wind the other way, so they are cut out and its own eyes show through.
    { d: MASK + EYE_HOLES, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: FUR, stroke: 'outline', width: 1.2, opacity: 0.4 },
    { d: EYE_HOLES, stroke: 'fxCyan', width: 2 },
    { d: ellipse(0, 10.6, 9.6, 6.6), fill: 'fxPink', stroke: 'outline', width: O },
    { d: ellipse(-3.4, 10.8, 1.6, 2.5) + ellipse(3.4, 10.8, 1.6, 2.5), fill: 'outline' },
    { d: TUSK + mirror(TUSK), fill: 'fxWhite', stroke: 'outline', width: 1.3 },
  ],
  /** A tree trunk, standing on its base, with a little of its leaves showing. */
  trunk: [
    { d: CANOPY, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: 'M-12 -50Q-6 -56 0 -54M4 -58Q9 -62 13 -58', stroke: 'outline', width: 1.1, opacity: 0.4 },
    { d: TRUNK, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M-2 -46V-36M2 -30V-18M-2.4 -14V-6M2.6 -44V-40', stroke: 'outline', width: 1.1, opacity: 0.5 },
  ],
  /** A leaf knocked loose. */
  leafBit: [{ d: 'M0 -3.4Q3.4 0 0 3.4Q-3.4 0 0 -3.4Z', fill: 'fxGreen', stroke: 'outline', width: 0.9 }],
  /** A speed line. */
  dashLine: [
    { d: 'M-12 0H12', stroke: 'outline', width: 3.2, opacity: 0.6 },
    { d: 'M-12 0H12', stroke: 'fxWhite', width: 1.4 },
  ],
  /** A star circling a dizzy head. */
  dizzyStar: [{ d: 'M0 -4.6L1.3 -1.3L4.6 0L1.3 1.3L0 4.6L-1.3 1.3L-4.6 0L-1.3 -1.3Z', fill: 'fxGold', stroke: 'outline', width: 1 }],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_03: Record<keyof typeof sprites, readonly Shape[]> = sprites;
