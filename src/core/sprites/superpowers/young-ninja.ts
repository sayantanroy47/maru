/**
 * Sprite pack for the superpowers in ../../superpowers/young-ninja.ts: six moves from a story of young
 * ninja. A spinning sphere of wind held in the palm, a crowd of copies of
 * itself, lightning crackling in one hand, a log left in its place, a run with
 * the arms thrown back, and a pair of red eyes that copy what they see.
 *
 * Every name here starts with `p11`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 *
 * Long things that are stretched into place (a trail of lightning) are drawn
 * one unit shape (50) long along +x, so the superpower can stretch them with
 * `sx`.
 */
import { circle, ellipse, noise, O, r2, spritePack, star, tilted } from '../../shape-kit';
import type { Paint, Shape } from '../../shapes';

/** A polyline through points made by `at(t)` for t in 0..1. */
function polyline(n: number, at: (t: number) => readonly [number, number]): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i / n);
    d += `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`;
  }
  return d;
}

/** `arms` spiral arms from radius `r0` to `r1`, each turning `turn` radians, the first starting at `from`. */
function spiralArms(arms: number, r0: number, r1: number, turn: number, from: number, squash = 1, n = 12): string {
  let d = '';
  for (let a = 0; a < arms; a++) {
    const start = from + (a / arms) * Math.PI * 2;
    d += polyline(n, (t) => {
      const r = r0 + (r1 - r0) * t;
      const th = start + t * turn;
      return [r * Math.cos(th), r * squash * Math.sin(th)];
    });
  }
  return d;
}

/**
 * Jagged bolts thrown out of the origin: `count` of them, `reach` long, fanned
 * across `spread` radians round `aim`, each with a fork. Repeatable by seed.
 */
function bolts(count: number, reach: number, aim: number, spread: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const th = aim + (i / Math.max(1, count - 1) - 0.5) * spread + (noise(i, seed) - 0.5) * 0.5;
    const len = reach * (0.65 + 0.45 * noise(i, seed + 1));
    const steps = 4;
    let x = 2.6 * Math.cos(th);
    let y = 2.6 * Math.sin(th);
    d += `M${r2(x)} ${r2(y)}`;
    let forkX = 0;
    let forkY = 0;
    for (let s = 1; s <= steps; s++) {
      const r = (len * s) / steps;
      const jag = (noise(i * 7 + s, seed + 2) - 0.5) * 7;
      x = r * Math.cos(th) - jag * Math.sin(th);
      y = r * Math.sin(th) + jag * Math.cos(th);
      d += `L${r2(x)} ${r2(y)}`;
      if (s === 2) {
        forkX = x;
        forkY = y;
      }
    }
    // A short fork off the middle.
    const fth = th + (noise(i, seed + 3) > 0.5 ? 0.7 : -0.7);
    d += `M${r2(forkX)} ${r2(forkY)}L${r2(forkX + len * 0.22 * Math.cos(fth) + 1.6)} ${r2(forkY + len * 0.22 * Math.sin(fth) - 1.4)}L${r2(forkX + len * 0.4 * Math.cos(fth))} ${r2(forkY + len * 0.4 * Math.sin(fth))}`;
  }
  return d;
}

/** A jagged line along +x from 0 to 50, with forks: a trail of lightning to stretch. */
function trail(seed: number): string {
  let d = 'M0 0';
  for (let i = 1; i <= 10; i++) d += `L${i * 5} ${r2((noise(i, seed) - 0.5) * 7)}`;
  for (let f = 0; f < 4; f++) {
    const x = 6 + f * 11 + noise(f, seed + 1) * 4;
    const up = noise(f, seed + 2) > 0.5 ? -1 : 1;
    d += `M${r2(x)} 0L${r2(x - 3)} ${r2(up * 4)}L${r2(x - 1)} ${r2(up * 6.5)}L${r2(x - 5)} ${r2(up * 9)}`;
  }
  return d;
}

/**
 * The arcs off the lit hand fan over a little more than half a turn round
 * down-and-out (+x and +y), never back up and in, so they stay off its face.
 */
const CHIRP_A = bolts(8, 24, Math.PI * 0.3, Math.PI * 1.15, 3);
const CHIRP_B = bolts(9, 26, Math.PI * 0.32, Math.PI * 1.2, 11);

/**
 * Focus lines with soft ends: `count` thin spikes pointing in at the middle,
 * each its own shape so its soft paint fades out at both ends.
 */
function softFocus(count: number, seed: number): readonly Shape[] {
  const out: Shape[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (noise(i, seed) - 0.5) * 0.3;
    const inner = 38 + noise(i, seed + 1) * 12;
    const outer = 74 + noise(i, seed + 3) * 8;
    const half = 0.035 + noise(i, seed + 2) * 0.03;
    const d =
      `M${r2(Math.cos(angle - half) * outer)} ${r2(Math.sin(angle - half) * outer)}` +
      `L${r2(Math.cos(angle) * inner)} ${r2(Math.sin(angle) * inner)}` +
      `L${r2(Math.cos(angle + half) * outer)} ${r2(Math.sin(angle + half) * outer)}Z`;
    out.push({ d, fill: 'softGrey', opacity: 0.95 });
  }
  return out;
}

// ── the spinning sphere ─────────────────────────────────────────────────────
const SPHERE_R = 13;
/**
 * The sphere of wind, radius 13: a cyan haze, a solid blue body lit white
 * from inside, white currents whirling into the middle, a hot heart, a crisp
 * rim, and two bands of wind racing round it at a tilt.
 */
const sphere = (turn: number, band: number): readonly Shape[] => {
  const arms = spiralArms(4, 2.4, SPHERE_R - 0.8, 3.2, turn);
  const inner = spiralArms(3, 1.4, SPHERE_R - 4, 2.6, turn + 0.9);
  return [
    { d: circle(0, 0, 25), fill: 'softCyan' },
    { d: circle(0, 0, SPHERE_R), fill: 'fxBlue' },
    { d: circle(0, 0, SPHERE_R), fill: 'glowCyan' },
    { d: arms, stroke: 'fxCyan', width: 2.6, opacity: 0.8 },
    { d: arms, stroke: 'fxWhite', width: 1.1 },
    { d: inner, stroke: 'fxWhite', width: 0.8, opacity: 0.8 },
    { d: circle(0, 0, 6.5), fill: 'glowWhite' },
    { d: circle(0, 0, 2.8), fill: 'fxWhite' },
    { d: circle(0, 0, SPHERE_R), stroke: 'fxBlue', width: 1.6 },
    { d: circle(0, 0, SPHERE_R - 0.9), stroke: 'fxCyan', width: 1 },
    { d: 'M-9.4 -6.6Q-6 -11 0 -11.8', stroke: 'fxWhite', width: 1.6, opacity: 0.85 },
    // Bands of wind racing round it.
    { d: tilted(0, 0, 21, 6, band), stroke: 'fxCyan', width: 2.6, opacity: 0.55 },
    { d: tilted(0, 0, 21, 6, band), stroke: 'fxWhite', width: 1 },
    { d: tilted(0, 0, 17.5, 4.4, band + 62), stroke: 'fxWhite', width: 0.7, opacity: 0.7 },
  ];
};
/** A spiral of wind, the blast as the sphere bursts: spin it as it grows. */
const WIND_BURST = spiralArms(6, 5, 30, 2.1, 0, 1, 14);

// ── boulders ────────────────────────────────────────────────────────────────
// The same boulder shape as the rest of the set: base on y = 16.4, top near -22.
const ROCK = 'M-17 0C-19 -8 -15 -18 -5 -21.4C6 -23.4 15.6 -16 17.6 -6L17 0C19 6 19 12 16 16.4L-16 16.4C-19 12 -19 6 -17 0Z';
const ROCK_SHADE = 'M8 -19C15 -15 18.6 -6 18.4 2C18.6 8 18 12 16 16.4L9 16.4C13 10 14 -4 8 -19Z';
const ROCK_CRACKS = 'M-11 -12L-7 -9L-8 -5M3 -16L5 -12M-12 9L-8 7M6 6L10 9L9 13';
/** The darker underside, and the lit face on the upper left. */
const ROCK_UNDER = 'M-16 16.4C-18.4 12 -18.8 8 -17.8 4Q0 11 18.4 4C18.8 9 18 12.6 16 16.4Z';
const ROCK_LIT = 'M-15.4 -6C-14.6 -13 -10 -18.6 -3 -20.4C1 -21 4 -20.4 6 -19.4C-1 -17.4 -8 -13 -11 -4Q-13.6 -4.4 -15.4 -6Z';
const ROCK_PITS = circle(-4, 2, 1.1) + circle(9, -2, 0.9) + circle(-10, -1, 0.8) + circle(2, 12, 1);
/** The split down the middle, top to bottom. */
const SPLIT = 'L-2 -14L1.6 -6L-1.6 2L1.6 9L0 16.4';
const ROCK_LEFT = `M-17 0C-19 -8 -15 -18 -5 -21.4C-3.3 -21.9 -1.7 -22.2 0 -22.2${SPLIT}L-16 16.4C-19 12 -19 6 -17 0Z`;
const ROCK_RIGHT = 'M0 -22.2C8 -22.6 15.6 -16 17.6 -6L17 0C19 6 19 12 16 16.4L0 16.4L1.6 9L-1.6 2L1.6 -6L-2 -14Z';
const CUT_EDGE = `M0 -22.2${SPLIT}`;
/** Cracks racing out from where the hand went in, on the left face. */
const STRUCK_CRACKS = 'M-17 -2L-11 -5L-6 -3L-1 -9L4 -8L9 -14M-11 -5L-9 -12L-4 -17M-6 -3L-2 3L5 4L11 9M-2 3L-6 10L-3 15M5 4L10 -1L16 -2';

// ── the copies ──────────────────────────────────────────────────────────────
const copy = (shift: number): readonly Shape[] => [
  { d: circle(0, 0, 26), fill: 'shade' },
  { d: circle(-1.6, -1.8, 24), fill: 'body' },
  { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
  { d: `M${-10.4 + shift} -9.5V4.5M${10.4 + shift} -9.5V4.5`, stroke: 'eye', width: 8.4 },
  { d: circle(-11.8 + shift, -7.6, 1.9) + circle(9 + shift, -7.6, 1.9), fill: 'paper' },
];
/** A copy of itself, set and serious: the tops of its eyes cut into a slant, down toward the middle. */
const copyFierce = (shift: number): readonly Shape[] => [
  { d: circle(0, 0, 26), fill: 'shade' },
  { d: circle(-1.6, -1.8, 24), fill: 'body' },
  { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
  { d: `M${-10.4 + shift} -8V4.5M${10.4 + shift} -8V4.5`, stroke: 'eye', width: 8.4 },
  {
    d: `M${-16 + shift} -15L${-4.6 + shift} -15L${-4.6 + shift} -3.4L${-16 + shift} -9.6ZM${16 + shift} -15L${4.6 + shift} -15L${4.6 + shift} -3.4L${16 + shift} -9.6Z`,
    fill: 'body',
  },
  { d: circle(-12.2 + shift, -5.6, 1.6) + circle(8.6 + shift, -5.6, 1.6), fill: 'paper' },
];

// ── hands making signs ──────────────────────────────────────────────────────
/** Two fingers of one hand standing up, two of the other laid across them: a plus. */
/** Two fingers standing up, rounded at the tips, their roots hidden in the fist. */
const vFinger = (cx: number, top: number, w: number): string => `M${r2(cx - w / 2)} 4V${top}A${w / 2} ${w / 2} 0 0 1 ${r2(cx + w / 2)} ${top}V4Z`;
/** Two fingers lying across, pointing left. */
const hFinger = (cy: number, left: number, w: number): string => `M11 ${r2(cy - w / 2)}H${left}A${w / 2} ${w / 2} 0 0 0 ${left} ${r2(cy + w / 2)}H11Z`;
const SEAL_UP = vFinger(-1.7, -11.6, 3.4) + vFinger(1.7, -12.8, 3.4);
const SEAL_ACROSS = hFinger(-5.7, -11.4, 3.4) + hFinger(-2.3, -12.4, 3.4);
/** A short upright log, its foot on the origin, about as tall as the body. */
const LOG = 'M-14 0V-40Q-14 -44 0 -44Q14 -44 14 -40V0Q0 3 -14 0Z';
/** One fist, two fingers standing up from it. */
const TWO_UP = vFinger(-1.7, -10.6, 3.4) + vFinger(1.7, -11.8, 3.4);
/** Wings: each hand a fan of four fingers, the palms meeting at the thumbs. */
const WING =
  'M-1.6 1.4L-3.4 -4.8L-8.6 -12.6Q-10.6 -13.4 -10.4 -11L-6.6 -5.6L-13 -8Q-14.6 -7.6 -13.4 -6L-7.4 -2.6L-14 -2.2Q-15 -0.6 -13.4 0.2L-7 1.4L-11 3.6Q-11.4 5.4 -9.6 5.4L-3 4.6Z' +
  'M1.6 1.4L3.4 -4.8L8.6 -12.6Q10.6 -13.4 10.4 -11L6.6 -5.6L13 -8Q14.6 -7.6 13.4 -6L7.4 -2.6L14 -2.2Q15 -0.6 13.4 0.2L7 1.4L11 3.6Q11.4 5.4 9.6 5.4L3 4.6Z';

/**
 * Hand signs, drawn in a paint of their own so the rival can make them in
 * its colour. Both fists clasped, two fingers of each standing up together.
 */
const signTiger = (paint: Paint): readonly Shape[] => [
  { d: vFinger(-5.1, -9.6, 3.4) + vFinger(-1.7, -11.4, 3.4) + vFinger(1.7, -11.6, 3.4) + vFinger(5.1, -10, 3.4), fill: paint, stroke: 'outline', width: 1.3 },
  { d: ellipse(-4.6, 6.4, 6, 5.4) + ellipse(4.6, 6.4, 6, 5.4), fill: paint, stroke: 'outline', width: 1.4 },
  { d: 'M0 2V11M-8 8Q-5 10 -2 8.6M8 8Q5 10 2 8.6', stroke: 'outline', width: 1 },
  { d: 'M3 10.6A6 5.4 0 0 0 10.4 7Q8 11.6 3 10.6Z', fill: 'shade', opacity: 0.5 },
  { d: 'M-5.6 -7.6V-4M-2.2 -9.4V-5.6', stroke: 'paper', width: 0.9, opacity: 0.55 },
];
/** Thumbs hooked together, both hands open and fanned out like wings. */
const signBird = (paint: Paint): readonly Shape[] => [
  { d: WING, fill: paint, stroke: 'outline', width: 1.3 },
  { d: ellipse(0, 4.4, 4.4, 3.6), fill: paint, stroke: 'outline', width: 1.3 },
  { d: 'M-2 3Q0 5.4 2 3', stroke: 'outline', width: 1 },
];
/** A flat hand laid across the top of the other fist. */
const signCap = (paint: Paint): readonly Shape[] => [
  { d: ellipse(0, 4.6, 6.4, 5.8), fill: paint, stroke: 'outline', width: 1.4 },
  { d: 'M-2.6 7Q0 8.8 2.6 7M-5.6 2.4Q-3 1 0 2.2', stroke: 'outline', width: 1 },
  { d: 'M-13 -2.6Q-13.4 -6.6 -9.4 -6.8H9Q13.6 -6.4 13 -2.4Q12.6 0.6 9 0.4H-9.4Q-13 0.4 -13 -2.6Z', fill: paint, stroke: 'outline', width: 1.4 },
  { d: 'M-8 -3.2H8M-8 -1.2H6', stroke: 'outline', width: 0.8, opacity: 0.6 },
  { d: 'M-9 -5.4H4', stroke: 'paper', width: 0.9, opacity: 0.55 },
];
/** Two fingers of each hand crossed in a plus. */
const signCross = (paint: Paint): readonly Shape[] => [
  { d: SEAL_UP, fill: paint, stroke: 'outline', width: 1.4 },
  { d: ellipse(0, 7, 5.8, 5.2), fill: paint, stroke: 'outline', width: 1.4 },
  { d: 'M-3.2 9.4Q0 11.2 3.2 9.4M-5 4.4Q-1.4 3 1.8 5', stroke: 'outline', width: 1 },
  { d: SEAL_ACROSS, fill: paint, stroke: 'outline', width: 1.4 },
  { d: ellipse(12.4, -4, 5.2, 5.8), fill: paint, stroke: 'outline', width: 1.4 },
  { d: 'M14.8 -7.2Q16.6 -4 14.8 -0.8', stroke: 'outline', width: 1 },
];

// ── the run ─────────────────────────────────────────────────────────────────
/** Legs gone to a blur under it: a wheel of scuffs. */
const WHEEL = 'M-13 0A13 6.4 0 1 0 13 0A13 6.4 0 1 0 -13 0Z';
const WHEEL_ARCS = 'M-11 -2.4Q-2 -7.4 8 -4.4M-8 3.6Q2 7 11 2.6M-13 0.6Q-12 -3.8 -6 -5.4';

// ── the copying eyes ────────────────────────────────────────────────────────
/** The ring the three comma marks sit on, round the pupil. */
const COMMA_R = 2.7;
const onRing = (r: number, a: number): string => `${r2(r * Math.cos(a))} ${r2(r * Math.sin(a))}`;
let commas = '';
for (let i = 0; i < 3; i++) {
  const th = -Math.PI / 2 + (i / 3) * Math.PI * 2;
  // A round head on the ring and a tail that tapers back along it.
  commas += circle(r2(COMMA_R * Math.cos(th)), r2(COMMA_R * Math.sin(th)), 1.05);
  commas += `M${onRing(COMMA_R + 1.05, th)}Q${onRing(COMMA_R + 1.3, th - 0.6)} ${onRing(COMMA_R + 0.15, th - 1.15)}Q${onRing(COMMA_R - 0.4, th - 0.55)} ${onRing(COMMA_R - 1.05, th)}Z`;
}
/** The rival: a smaller round figure in orange, a plain headband with a metal plate, its tails flying. */
const RIVAL_BAND = 'M-18.6 -30Q0 -35 18.6 -30L19.6 -25Q0 -29.6 -19.6 -25Z';
const RIVAL_TAILS = 'M-18.6 -29Q-25 -30 -29 -24.6L-26.4 -23Q-23.6 -27 -19 -26.6ZM-18.6 -27.4Q-24 -24.6 -25 -18.6L-22.4 -18.8Q-21.6 -23 -18.8 -25.4Z';

/** The rival, stern or gasping, its feet on the origin. */
function rival(gasp: boolean): readonly Shape[] {
  return [
    { d: ellipse(-6, -0.8, 5, 2.4) + ellipse(6, -0.8, 5, 2.4), fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: RIVAL_TAILS, fill: 'fxBlue', stroke: 'outline', width: 1.1 },
    { d: circle(0, -21, 20), fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M8 -39.4A20 20 0 0 1 12 -5Q18 -14 15.6 -26Q13 -35 8 -39.4Z', fill: 'outline', opacity: 0.16 },
    { d: 'M-14 -14Q-15 -8 -11 -4.6', stroke: 'fxWhite', width: 1.8, opacity: 0.45 },
    { d: RIVAL_BAND, fill: 'fxBlue', stroke: 'outline', width: 1.2 },
    { d: 'M-7 -33Q0 -34.4 7 -33L7 -27.6Q0 -29 -7 -27.6Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: circle(-5.2, -30.4, 0.6) + circle(5.2, -30.4, 0.6), fill: 'outline', opacity: 0.6 },
    gasp
      ? { d: circle(-6, -19, 3.6) + circle(6, -19, 3.6), fill: 'paper', stroke: 'outline', width: 1.1 }
      : { d: 'M-9.6 -22.4L-3 -20.4V-14.6Q-6 -14 -9.6 -15.4ZM9.6 -22.4L3 -20.4V-14.6Q6 -14 9.6 -15.4Z', fill: 'eye' },
    gasp
      ? { d: circle(-6, -18.6, 1.3) + circle(6, -18.6, 1.3) + ellipse(0, -8.6, 2.8, 3.8), fill: 'outline' }
      : { d: 'M-3 -8.6Q0 -9.8 3 -8.6', stroke: 'outline', width: 1.2 },
  ];
}

// ── smoke ───────────────────────────────────────────────────────────────────
const POOF_LOBES =
  circle(-11, 4, 9) + circle(0, -6, 11) + circle(11, 3, 9.4) + circle(-4, 8, 8.6) + circle(6, 9, 8) + circle(-14, -5, 6.4) + circle(14, -6, 6.8);
/** The shadowed undersides of the lower lobes. */
const POOF_SHADOW = circle(12, 7, 5.6) + circle(5, 12.4, 4.4) + circle(-5, 12.4, 4.2) + circle(-13, 8, 4.4);

const sprites = {
  // ── the spinning sphere ──
  /** The sphere of wind in the palm: two frames to flick between while it spins. */
  p11SphereA: sphere(0, -22),
  p11SphereB: sphere(1, 18),
  /** Wind being churned into the palm before it holds a shape. Spin it fast. */
  p11Churn: [
    { d: circle(0, 0, 20), fill: 'softCyan', opacity: 0.8 },
    { d: spiralArms(4, 17, 3, 2.6, 0, 0.8), stroke: 'fxBlue', width: 3.4, opacity: 0.35 },
    { d: spiralArms(4, 17, 3, 2.6, 0, 0.8), stroke: 'fxCyan', width: 1.8, opacity: 0.85 },
    { d: spiralArms(4, 15, 4, 2.2, 0.8, 0.8), stroke: 'fxWhite', width: 0.8, opacity: 0.9 },
  ],
  /** Eyes gone round and round: laid over each eye, spun. */
  p11SpiralEye: [
    { d: circle(0, 0, 6.6), fill: 'body' },
    { d: spiralArms(1, 0.6, 5.8, Math.PI * 5, 0, 1, 48), stroke: 'eye', width: 1.7 },
  ],
  /** A big boulder, base on y = 16.4: lit from the upper left, a shadow side, cracks and pits. */
  p11Rock: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.22 },
    { d: ROCK_UNDER, fill: 'outline', opacity: 0.13 },
    { d: ROCK_LIT, fill: 'paper', opacity: 0.22 },
    { d: 'M-14 -9C-13 -14 -9 -18 -3.6 -19.6', stroke: 'fxWhite', width: 1.5, opacity: 0.6 },
    { d: ROCK_CRACKS, stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: ROCK_PITS, fill: 'outline', opacity: 0.25 },
  ],
  /** The boulder after the sphere has ground into it: a spiral gouged deep into its face, cracks running out from it. */
  p11RockDrilled: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.22 },
    { d: ROCK_UNDER, fill: 'outline', opacity: 0.13 },
    { d: ROCK_LIT, fill: 'paper', opacity: 0.2 },
    { d: 'M-12 -10L-17 -14M9 -9L15 -15L17 -13M-8 7L-15 11M5 8L9 15M-2 -12L-4 -20', stroke: 'outline', width: 1.3, opacity: 0.7 },
    { d: circle(0, -2, 11.5), fill: 'outline', opacity: 0.45 },
    { d: circle(0, -2, 11.5), fill: 'softCyan' },
    { d: spiralArms(3, 1, 11, 3.4, 0), stroke: 'outline', width: 1.8, opacity: 0.85 },
    { d: spiralArms(3, 1.4, 10.4, 3.4, 0.5), stroke: 'fxCyan', width: 1, opacity: 0.85 },
    { d: circle(0, -2, 11.5), stroke: 'outline', width: 1.2 },
  ],
  /** Where the boulder stood: a scuffed, spiral-scored patch of ground. Origin on the ground. */
  p11Scuff: [
    { d: ellipse(0, 0, 26, 4), fill: 'outline', opacity: 0.32 },
    { d: ellipse(0, 0, 15, 2.2), fill: 'outline', opacity: 0.3 },
    { d: 'M-20 -0.6Q-8 -4 6 -2.6M-12 1.8Q2 3.4 18 0.8M-4 -1.2Q4 -2.4 11 -1', stroke: 'outline', width: 1, opacity: 0.6 },
  ],
  /** Cyan light thrown on the ground under the sphere. Origin on the ground. */
  p11FloorCyan: [{ d: ellipse(0, 0, 40, 6), fill: 'softCyan' }],
  /** The sphere bursting: a whirl of wind thrown outward. */
  p11WindBurst: [
    { d: circle(0, 0, 30), fill: 'softCyan', opacity: 0.6 },
    { d: WIND_BURST, stroke: 'fxCyan', width: 2.6, opacity: 0.7 },
    { d: WIND_BURST, stroke: 'fxWhite', width: 1 },
  ],

  // ── the lightning in the hand ──
  /** Lightning pouring off the palm, mostly down and out: a haze, a white-hot heart, crackling arcs. Two frames to flick between. */
  p11ChirpA: [
    { d: circle(0, 2, 18), fill: 'softCyan' },
    { d: circle(0, 0, 10), fill: 'glowCyan' },
    { d: CHIRP_A, stroke: 'fxBlue', width: 3.6, opacity: 0.5 },
    { d: CHIRP_A, stroke: 'fxCyan', width: 1.9 },
    { d: CHIRP_A, stroke: 'fxWhite', width: 0.8 },
    { d: circle(0, 0, 6), fill: 'glowWhite' },
    { d: circle(0, 0, 3), fill: 'fxWhite' },
  ],
  p11ChirpB: [
    { d: circle(0, 2, 20), fill: 'softCyan' },
    { d: circle(0, 0, 11), fill: 'glowCyan' },
    { d: CHIRP_B, stroke: 'fxBlue', width: 3.6, opacity: 0.5 },
    { d: CHIRP_B, stroke: 'fxCyan', width: 1.9 },
    { d: CHIRP_B, stroke: 'fxWhite', width: 0.8 },
    { d: circle(0, 0, 6.6), fill: 'glowWhite' },
    { d: circle(0, 0, 3.2), fill: 'fxWhite' },
  ],
  /** A spark of white-blue lightning spat off the hand. */
  p11Spark: [
    { d: circle(0, 0, 5), fill: 'softCyan' },
    { d: star(4, 3.8, 1, 45), fill: 'fxWhite', stroke: 'fxCyan', width: 0.8 },
  ],
  /** A little crawl of lightning over a surface: a particle. */
  p11Zap: [
    { d: ellipse(0, 0, 10, 4), fill: 'softCyan' },
    { d: 'M-9 -1L-4 2L-1 -3L3 1.6L6 -1.4L9 1', stroke: 'fxCyan', width: 1.8 },
    { d: 'M-9 -1L-4 2L-1 -3L3 1.6L6 -1.4L9 1', stroke: 'fxWhite', width: 0.6 },
  ],
  /** A trench of lightning torn along the ground, 50 long along +x, origin at its start on the ground: stretch it with `sx`. Two frames. */
  p11TrailA: [
    { d: 'M0 -7H50V3H0Z', fill: 'softCyan' },
    { d: 'M0 -3.4H50V1.4H0Z', fill: 'beamCyan' },
    { d: trail(5), stroke: 'fxCyan', width: 1.8 },
    { d: trail(5), stroke: 'fxWhite', width: 0.7 },
  ],
  p11TrailB: [
    { d: 'M0 -8H50V3H0Z', fill: 'softCyan' },
    { d: 'M0 -3.8H50V1.4H0Z', fill: 'beamCyan' },
    { d: trail(17), stroke: 'fxCyan', width: 1.8 },
    { d: trail(17), stroke: 'fxWhite', width: 0.7 },
  ],
  /** The same trench once the lightning has gone: a scorched groove. 50 long, stretch it with `sx`. */
  p11Groove: [
    { d: 'M0 -1.6Q25 -3 50 -1.4V1H0Z', fill: 'outline', opacity: 0.55 },
    { d: trail(9), stroke: 'outline', width: 1.1, opacity: 0.5 },
  ],
  /** The scorch left under the crackling hand, on the ground: origin on the ground. */
  p11Scorch: [
    { d: ellipse(0, 0, 16, 2.8), fill: 'outline', opacity: 0.45 },
    { d: 'M-12 0L-7 -1L-4 0.8L0 -0.6L5 0.9L9 -0.8L13 0.4', stroke: 'fxCyan', width: 1, opacity: 0.8 },
  ],
  /** The boulder with the hand driven into its left face: cracks glowing white-blue right across it. */
  p11RockStruck: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.22 },
    { d: ROCK_UNDER, fill: 'outline', opacity: 0.13 },
    { d: ROCK_LIT, fill: 'paper', opacity: 0.2 },
    { d: circle(-14, -2, 14), fill: 'softCyan' },
    { d: STRUCK_CRACKS, stroke: 'outline', width: 2.4, opacity: 0.8 },
    { d: STRUCK_CRACKS, stroke: 'fxCyan', width: 1.3 },
    { d: STRUCK_CRACKS, stroke: 'fxWhite', width: 0.5 },
    { d: CUT_EDGE, stroke: 'fxCyan', width: 1.8 },
    { d: CUT_EDGE, stroke: 'fxWhite', width: 0.7 },
    { d: ellipse(-16.5, -2, 3, 6), fill: 'glowWhite' },
  ],
  /** Light blasting out of the far side of the boulder: origin on its right face, pointing +x. */
  p11Pierce: [
    { d: ellipse(14, 0, 26, 14), fill: 'softCyan' },
    { d: 'M0 -9L34 -2.6L42 0L34 2.6L0 9Z', fill: 'beamCyan' },
    { d: bolts(6, 30, 0, Math.PI * 0.9, 21), stroke: 'fxCyan', width: 1.8 },
    { d: bolts(6, 30, 0, Math.PI * 0.9, 21), stroke: 'fxWhite', width: 0.7 },
    { d: ellipse(2, 0, 6, 9), fill: 'glowWhite' },
  ],
  /** The boulder's two halves after the hand has gone through: their cut faces still glowing. */
  p11RockLeft: [
    { d: ROCK_LEFT, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-16 16.4C-18.4 12 -18.8 8 -17.8 4Q-8 8.6 0.4 7.8L1.6 9L0 16.4Z', fill: 'outline', opacity: 0.13 },
    { d: ROCK_LIT, fill: 'paper', opacity: 0.2 },
    { d: 'M-11 -12L-7 -9L-8 -5M-12 9L-8 7', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-5 -20L-1 -14L-3 -6L-1 2L-2 10L-1 16', stroke: 'outline', width: 2.6, opacity: 0.25 },
    { d: CUT_EDGE, stroke: 'fxCyan', width: 2.2, opacity: 0.85 },
    { d: CUT_EDGE, stroke: 'fxWhite', width: 0.8 },
  ],
  p11RockRight: [
    { d: ROCK_RIGHT, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.22 },
    { d: 'M1.6 9Q10 9 18.4 4C18.8 9 18 12.6 16 16.4L0 16.4Z', fill: 'outline', opacity: 0.13 },
    { d: 'M3 -16L5 -12M6 6L10 9L9 13', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: CUT_EDGE, stroke: 'fxCyan', width: 2.2, opacity: 0.85 },
    { d: CUT_EDGE, stroke: 'fxWhite', width: 0.8 },
  ],
  /** The same halves once the cut faces have cooled. */
  p11RockLeftCold: [
    { d: ROCK_LEFT, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-16 16.4C-18.4 12 -18.8 8 -17.8 4Q-8 8.6 0.4 7.8L1.6 9L0 16.4Z', fill: 'outline', opacity: 0.13 },
    { d: ROCK_LIT, fill: 'paper', opacity: 0.2 },
    { d: 'M-11 -12L-7 -9L-8 -5M-12 9L-8 7', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-5 -20L-1 -14L-3 -6L-1 2L-2 10L-1 16', stroke: 'outline', width: 2.6, opacity: 0.25 },
    { d: CUT_EDGE, stroke: 'outline', width: 1.6, opacity: 0.6 },
  ],
  p11RockRightCold: [
    { d: ROCK_RIGHT, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.22 },
    { d: 'M1.6 9Q10 9 18.4 4C18.8 9 18 12.6 16 16.4L0 16.4Z', fill: 'outline', opacity: 0.13 },
    { d: 'M3 -16L5 -12M6 6L10 9L9 13', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: CUT_EDGE, stroke: 'outline', width: 1.6, opacity: 0.6 },
  ],

  // ── the copies ──
  /** A copy of itself looking to its left (our left), and one looking right. */
  p11CopyL: copy(-4.4),
  p11CopyR: copy(4.4),
  /** A set, serious copy looking to our left, and one looking straight out. */
  p11CopyFierceL: copyFierce(-4),
  p11CopyFierce: copyFierce(0),
  /** A flicker of blue power round it as it gathers itself. */
  /** Focus lines round it as it gathers itself, soft at both ends; two frames to flick between. */
  p11FocusSoftA: softFocus(14, 2),
  p11FocusSoftB: softFocus(14, 9),
  p11Chakra: [{ d: ellipse(0, -4, 42, 46), fill: 'softBlue' }],
  /** Both hands making the sign: two fingers up, two laid across them, a plus. */
  p11CrossSeal: [
    { d: SEAL_UP, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, 7, 5.8, 5.2), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M4.6 4.4A5.8 5.2 0 0 1 -1 12.1Q4 11 4.6 4.4Z', fill: 'shade', opacity: 0.6 },
    { d: 'M-3.2 9.4Q0 11.2 3.2 9.4M-5 4.4Q-1.4 3 1.8 5', stroke: 'outline', width: 1 },
    { d: SEAL_ACROSS, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: ellipse(12.4, -4, 5.2, 5.8), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M15 -0.6A5.2 5.8 0 0 1 8.6 0Q13 0.4 15 -0.6Z', fill: 'shade', opacity: 0.6 },
    { d: 'M14.8 -7.2Q16.6 -4 14.8 -0.8', stroke: 'outline', width: 1 },
    { d: 'M-2.4 -10V-6.4M0.9 -11.4V-7.8M-10.4 -6.2H-6.8M-10.6 -3H-7.4', stroke: 'paper', width: 0.9, opacity: 0.55 },
  ],
  /** A big puff of white smoke: the sound of a copy arriving or popping. */
  p11Poof: [
    { d: circle(0, 2, 24), fill: 'softWhite', opacity: 0.7 },
    { d: POOF_LOBES, stroke: 'fxGrey', width: 3.2 },
    { d: POOF_LOBES, fill: 'fxWhite' },
    { d: POOF_SHADOW, fill: 'fxGrey', opacity: 0.3 },
    { d: 'M-15 6Q-10 10 -5 7M2 -10Q6 -13 10 -9M5 12Q10 14 14 9', stroke: 'fxGrey', width: 1.3, opacity: 0.7 },
    { d: circle(-3, -9, 4) + circle(-13, -6.4, 2.4), fill: 'fxWhite' },
  ],

  // ── the log ──
  /** A short log standing on its end (the origin at its foot), a startled face drawn on it. */
  p11Log: [
    { d: LOG, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M6 -41.6Q13 -42.4 14 -40V0Q10 1.6 6 1.8Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-9.6 -37V-5M-4 -34V-24M-4 -12V-2M10 -36V-16M3 -36V-30', stroke: 'outline', width: 1.1, opacity: 0.35 },
    { d: 'M-11 -37V-4', stroke: 'paper', width: 1.8, opacity: 0.25 },
    // A stub of a branch with one leaf still on it.
    { d: 'M13.6 -27L21 -31.4Q23.6 -31.6 23 -28.4L13.6 -21.6Z', fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: tilted(22.2, -30, 1.4, 2.2, 30), fill: 'woodLight', stroke: 'outline', width: 0.9 },
    { d: 'M19 -31Q21 -38 27 -37.6Q25.6 -32 19 -31Z', fill: 'fxGreen', stroke: 'outline', width: 1 },
    // The cut top, its rings.
    { d: ellipse(0, -41, 14, 4), fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, -41, 9, 2.5) + ellipse(0, -41, 4.4, 1.2), stroke: 'wood', width: 0.9 },
    // The face drawn on it: wide eyes, raised brows, a startled O of a mouth.
    { d: circle(-5, -24, 3.2) + circle(5, -24, 3.2), fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: circle(-4.6, -23.6, 1.3) + circle(5.4, -23.6, 1.3) + ellipse(0, -14, 2.6, 3.4), fill: 'outline' },
    { d: 'M-8.6 -30Q-5.6 -32.4 -2.4 -30.6M2.4 -30.6Q5.6 -32.4 8.6 -30', stroke: 'outline', width: 1.3 },
    { d: 'M-10 -19.4L-12.4 -18.4M10 -19.4L12.4 -18.4', stroke: 'fxPink', width: 1.4, opacity: 0.7 },
  ],
  /** Arms folded across its front: two forearms crossed, a hand tucked at each end. */
  p11Folded: [
    { d: 'M-18 8Q0 13.6 18 8Q20.4 12.6 18 17Q0 22.6 -18 17Q-20.4 12.6 -18 8Z', fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-18 8Q0 13.6 18 8Q19.4 10.4 19 12.4Q0 17.6 -19 12.4Q-19.4 10.4 -18 8Z', fill: 'paper', opacity: 0.18 },
    { d: 'M2 11.4Q-1.6 15.6 -0.6 20.4', stroke: 'outline', width: 1.1 },
    { d: circle(16.6, 13.4, 4.2) + circle(-16.6, 12.4, 4.2), fill: 'body', stroke: 'outline', width: 1.3 },
  ],
  /** A soft rubber ball, thrown at it. */
  p11Ball: [
    { d: circle(0, 0, 5.4), fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: 'M-5 -1.6Q0 1.6 5 -1.6', stroke: 'fxWhite', width: 1.6 },
    { d: circle(-2, -2.8, 1.1), fill: 'fxWhite', opacity: 0.8 },
  ],
  /** One hand, two fingers held up together. */
  p11TwoUp: [
    { d: TWO_UP, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, 5, 5.6, 5.4), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-2.8 7.2Q0 9 2.8 7.2M-4.6 2.6Q-1.6 1.6 1 3', stroke: 'outline', width: 1 },
    { d: 'M-2.4 -8.6V-5', stroke: 'paper', width: 0.9, opacity: 0.55 },
  ],

  // ── the run ──
  /** Its legs gone to a blur under it. */
  /**
   * A short stubby arm along +x from the shoulder (the origin), 14 long, to
   * stretch with `sx` to reach the hand at its end.
   */
  p11Arm: [
    { d: 'M0 -3.6L14 -2.8L14 2.8L0 3.6Z', fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M1 1.9L13.4 1.5', stroke: 'shade', width: 1.6, opacity: 0.7 },
  ],
  p11Wheel: [
    { d: WHEEL, fill: 'body', opacity: 0.5 },
    { d: WHEEL, stroke: 'outline', width: 1.1, opacity: 0.5 },
    { d: WHEEL_ARCS, stroke: 'outline', width: 2.4, opacity: 0.6 },
    { d: WHEEL_ARCS, stroke: 'paper', width: 1.1 },
  ],

  // ── the copying eyes ──
  /** Laid over a red eye: a dark iris rim, a fine ring, three comma marks on it, the pupil. Spin it. */
  p11Commas: [
    { d: circle(0, 0, 3.9), stroke: 'fxBlack', width: 0.5, opacity: 0.5 },
    { d: circle(0, 0, COMMA_R), stroke: 'fxBlack', width: 0.45, opacity: 0.85 },
    { d: commas + circle(0, 0, 1.3), fill: 'fxBlack' },
  ],
  /** A red glow round each eye as they open. */
  p11EyeGlow: [{ d: ellipse(0, 0, 9, 13), fill: 'softRed' }],
  /** The rival standing, set and stern; and astonished. */
  p11Rival: rival(false),
  p11RivalGasp: rival(true),
  /** The rival's own hand. */
  p11RivalHand: [{ d: circle(0, 0, 3.8), fill: 'fxOrange', stroke: 'outline', width: 1.3 }],
  /** Hand signs, in its own colour and in the rival's. */
  p11SignTiger: signTiger('body'),
  p11SignBird: signBird('body'),
  p11SignCap: signCap('body'),
  p11SignCross: signCross('body'),
  p11SignTigerO: signTiger('fxOrange'),
  p11SignBirdO: signBird('fxOrange'),
  p11SignCapO: signCap('fxOrange'),
  p11SignCrossO: signCross('fxOrange'),
  /** A rub of the eyes afterwards: little strain lines. */
  p11Strain: [
    { d: 'M-6 -4L-9 -7M0 -6V-10M6 -4L9 -7', stroke: 'outline', width: 2.8 },
    { d: 'M-6 -4L-9 -7M0 -6V-10M6 -4L9 -7', stroke: 'paper', width: 1.2 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
