/**
 * Small, exact physics for things that fly: thrown rubble, a bouncing ball, a
 * dummy knocked across the floor, a body that recoils and settles.
 *
 * Everything here is a plain function of time. Ask where a thing is `t`
 * seconds after it was let go and you get the same answer every time, so a
 * move looks the same on every run and at any frame rate.
 */

export interface Toss {
  /** Where it starts. */
  x: number;
  y: number;
  /** How fast it starts, units per second. Up is negative `vy`. */
  vx: number;
  vy: number;
  /** Pull downward, units per second squared. 0 floats; 300 to 600 feels like weight. */
  gravity?: number;
  /** The height of the ground. Leave it out and the thing falls for ever. */
  floor?: number;
  /** How much of its speed a bounce keeps, 0..1. 0 lands dead; 0.5 is a rock; 0.8 is a ball. */
  bounce?: number;
  /** How much sideways speed each bounce keeps, 0..1. */
  grip?: number;
  /**
   * How quickly the air slows it, per second. 0 is none; 3 stops a burst within
   * a second. Only for free flight: with a `floor` and gravity, it flies and
   * bounces without drag (use `grip` to slow it along the ground).
   */
  drag?: number;
  /** Degrees per second while it flies. It stops turning when it comes to rest. */
  spin?: number;
}

export interface Flight {
  x: number;
  y: number;
  /** Degrees turned so far. */
  rot: number;
  /** True once it lies still on the ground. */
  resting: boolean;
  /** How many times it has hit the ground. */
  bounces: number;
}

const MAX_BOUNCES = 8;
/** Slower than this off the ground and it stays down. */
const SETTLE = 14;

/**
 * Where a thrown thing is `t` seconds after it was let go. With a `floor` it
 * bounces and comes to rest; without one, `drag` slows it in the air.
 */
export function tossAt(t: number, toss: Toss, out: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 }): Flight {
  const gravity = toss.gravity ?? 0;
  const spin = toss.spin ?? 0;
  const drag = toss.drag ?? 0;
  const age = Math.max(0, t);
  out.resting = false;
  out.bounces = 0;

  if (toss.floor === undefined || gravity <= 0) {
    // Free flight. Drag bleeds off the speed it was thrown with; weight still pulls.
    const reach = drag > 0 ? (1 - Math.exp(-drag * age)) / drag : age;
    out.x = toss.x + toss.vx * reach;
    out.y = toss.y + toss.vy * reach + 0.5 * gravity * age * age;
    out.rot = spin * reach;
    if (toss.floor !== undefined && out.y > toss.floor) out.y = toss.floor;
    return out;
  }

  const floor = toss.floor;
  const bounce = toss.bounce ?? 0.45;
  const grip = toss.grip ?? 0.7;
  let x = toss.x;
  let y = Math.min(toss.y, floor);
  let vx = toss.vx;
  let vy = toss.vy;
  let left = age;
  let turned = 0;
  let turning = spin;
  for (let i = 0; i <= MAX_BOUNCES; i++) {
    // Time until it meets the ground: the later root of y + vy·s + ½g·s² = floor.
    const fall = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * gravity * (floor - y)))) / gravity;
    if (left < fall) {
      out.x = x + vx * left;
      out.y = y + vy * left + 0.5 * gravity * left * left;
      out.rot = turned + turning * left;
      out.bounces = i;
      return out;
    }
    left -= fall;
    x += vx * fall;
    turned += turning * fall;
    const landing = vy + gravity * fall;
    y = floor;
    vy = -landing * bounce;
    vx *= grip;
    turning *= grip;
    out.bounces = i + 1;
    if (-vy < SETTLE || i === MAX_BOUNCES) break;
  }
  // Down for good: it slides to a stop over a quarter of a second.
  const slide = Math.min(left, 0.25);
  out.x = x + vx * slide * (1 - slide * 2);
  out.y = floor;
  out.rot = turned + turning * slide * (1 - slide * 2);
  out.resting = true;
  return out;
}

/**
 * A spring let go: starts at 1, swings through 0 and dies away. Multiply a
 * recoil, a wobble or an overshoot by it. `hz` is swings per second,
 * `damping` how quickly it dies (4 is lively, 10 is firm).
 */
export function springAt(t: number, hz = 3, damping = 6): number {
  if (t <= 0) return 1;
  return Math.exp(-damping * t) * Math.cos(2 * Math.PI * hz * t);
}

/**
 * A point on a thrown arc from one place to another: `q` runs 0..1, `height`
 * is how far above the straight line the top of the arc rises.
 */
export function arcAt(q: number, x0: number, y0: number, x1: number, y1: number, height: number, out = { x: 0, y: 0 }): { x: number; y: number } {
  const k = Math.min(1, Math.max(0, q));
  out.x = x0 + (x1 - x0) * k;
  out.y = y0 + (y1 - y0) * k - 4 * height * k * (1 - k);
  return out;
}

/** A steady, repeatable jitter in -1..1 for time `now` (ms): for shakes and tremors. `seed` gives another strand. */
export function jitter(now: number, seed = 0): number {
  const a = now * 0.071 + seed * 12.9898;
  return (Math.sin(a) + Math.sin(a * 1.73 + 1.3) + Math.sin(a * 2.91 + 4.1)) / 3;
}
