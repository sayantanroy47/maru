import { fixed2 } from './format';
import { clamp, lerp } from './spring';

/**
 * The outline of the body as a ring of springs. The ring's points are joints
 * on the normal silhouette, four to each of its four curves, and each joint
 * carries a displacement along its outward normal and a velocity of its own.
 * Every joint is also pulled toward its two neighbours, so a knock travels
 * round the body as a ripple instead of making one point bounce. The mean of
 * the displacements is kept at zero: where the body is pushed in it bulges
 * somewhere else, so its area stays the same.
 *
 * Each joint's handles move with it, so the curves stay smooth and, with no
 * displacement, the outline is the normal silhouette itself.
 */

/** Points round the ring: four to each of the silhouette's four curves. */
export const RING_POINTS = 16;
const PER_CURVE = RING_POINTS / 4;
/** No point moves further than this share of the radius, so nothing turns inside out. */
const MAX_SHARE = 0.4;
/** The integration sub-step, as `Spring` uses. */
const SUBSTEP = 1 / 120;
/** A longer step is replayed for at most this long, so a stall cannot run the ring far ahead. */
const MAX_STEP = 1;
/** The pull back to rest, per second squared. */
const STIFFNESS = 40;
/** The pull toward the two neighbours: the stiffer it is, the faster a disturbance travels round. */
const COUPLING = 400;
/** Drag on each point's velocity. */
const DAMPING = 8;
/** Velocity a full-strength poke gives the points under it, in body units per second. */
const POKE_SPEED = 130;
/** The same for a squash, which works on the whole ring at once. */
const SQUASH_SPEED = 88;
/** The share of the fourth harmonic in a squash, which makes the sides bulge less than the flattened end. */
const SQUASH_FOURTH = 0.5;
/** The same for a shake. */
const SHAKE_SPEED = 30;
/** Cosine of 60 degrees: a poke's lobe is zero beyond it, so it spans 120 degrees and is half strength at 30. */
const LOBE_EDGE = 0.5;
/** Each point is at rest when it is this close to its place and this slow. Far below anything drawn. */
const REST_SHAPE = 0.03;
const REST_SPEED = 0.25;

/** The normal silhouette's four curves, eight numbers each: start x and y, first handle, second handle, end. */
const silhouette = new Float64Array(32);
const handles = new Float64Array(5);
/** The joints, from the silhouette and the current shape. Scratch, rewritten by each outline. */
const jointX = new Float64Array(RING_POINTS);
const jointY = new Float64Array(RING_POINTS);
const normalX = new Float64Array(RING_POINTS);
const normalY = new Float64Array(RING_POINTS);
/** The handle that starts at each joint, and the one that ends at the next joint. */
const leadX = new Float64Array(RING_POINTS);
const leadY = new Float64Array(RING_POINTS);
const trailX = new Float64Array(RING_POINTS);
const trailY = new Float64Array(RING_POINTS);

/**
 * The handles of the normal silhouette's four curves, for a body of the given
 * radius, written into `out`: the top handle's x and y lengths, the bottom
 * handle's, then the height of the widest point. `square` pushes the silhouette
 * toward a rounded square; `pear` moves the widest point down or up. The path
 * builder and the ring both read it, so the two cannot drift apart.
 */
export function silhouetteHandles(square: number, pear: number, radius: number, out: Float64Array): void {
  const k = lerp(0.5523, 0.8, clamp(square, 0, 1));
  const lean = clamp(pear, -1, 1);
  const widest = lean * radius * 0.34;
  out[0] = k * radius * (1 - 0.3 * lean);
  out[1] = k * (radius + widest);
  out[2] = k * radius * (1 + 0.3 * lean);
  out[3] = k * (radius - widest);
  out[4] = widest;
}

function setCurve(
  index: number,
  sx: number,
  sy: number,
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  ex: number,
  ey: number,
): void {
  const base = index * 8;
  silhouette[base] = sx;
  silhouette[base + 1] = sy;
  silhouette[base + 2] = ax;
  silhouette[base + 3] = ay;
  silhouette[base + 4] = cx;
  silhouette[base + 5] = cy;
  silhouette[base + 6] = ex;
  silhouette[base + 7] = ey;
}

/**
 * The point of a sub-curve's control polygon. For a cubic with control points
 * P0..P3 this is the blossom P(u, v, w), which gives the control points of the
 * part of the curve between two parameters: P(a,a,a), P(a,a,b), P(a,b,b), P(b,b,b).
 */
function blossom(curve: number, u: number, v: number, w: number, axis: number): number {
  const base = curve * 8 + axis;
  const c0 = (1 - u) * (1 - v) * (1 - w);
  const c1 = u * (1 - v) * (1 - w) + (1 - u) * v * (1 - w) + (1 - u) * (1 - v) * w;
  const c2 = u * v * (1 - w) + u * (1 - v) * w + (1 - u) * v * w;
  const c3 = u * v * w;
  return c0 * (silhouette[base] as number) + c1 * (silhouette[base + 2] as number) + c2 * (silhouette[base + 4] as number) + c3 * (silhouette[base + 6] as number);
}

/**
 * Places the joints on the normal silhouette for this shape. Each of the four
 * curves is split into `PER_CURVE` parts; a joint is where a part starts, with
 * its outward normal and the handles of the parts either side.
 */
function placeJoints(square: number, pear: number, radius: number): void {
  silhouetteHandles(square, pear, radius, handles);
  const tx = handles[0] as number;
  const ty = handles[1] as number;
  const bx = handles[2] as number;
  const by = handles[3] as number;
  const w = handles[4] as number;
  const R = radius;
  // The same four curves the path builder draws, in the same order.
  setCurve(0, 0, -R, tx, -R, R, w - ty, R, w);
  setCurve(1, R, w, R, w + by, bx, R, 0, R);
  setCurve(2, 0, R, -bx, R, -R, w + by, -R, w);
  setCurve(3, -R, w, -R, w - ty, -tx, -R, 0, -R);
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < PER_CURVE; j++) {
      const a = j / PER_CURVE;
      const b = (j + 1) / PER_CURVE;
      const i = k * PER_CURVE + j;
      const b0x = blossom(k, a, a, a, 0);
      const b0y = blossom(k, a, a, a, 1);
      const b1x = blossom(k, a, a, b, 0);
      const b1y = blossom(k, a, a, b, 1);
      const b2x = blossom(k, a, b, b, 0);
      const b2y = blossom(k, a, b, b, 1);
      jointX[i] = b0x;
      jointY[i] = b0y;
      leadX[i] = b1x;
      leadY[i] = b1y;
      trailX[i] = b2x;
      trailY[i] = b2y;
      // The outward normal is the start tangent turned clockwise on screen, which is outward for this path.
      const tangentX = b1x - b0x;
      const tangentY = b1y - b0y;
      const length = Math.hypot(tangentX, tangentY) || 1;
      normalX[i] = tangentY / length;
      normalY[i] = -tangentX / length;
    }
  }
}

/** Rounds a number to hundredths of a unit, for the path text. */
/** A number for the outline's path, to two decimals (see `format.ts`). */
const fmt = fixed2;

/** The strength when the angle and strength are usable numbers, otherwise zero: nothing is applied. */
function usable(angle: number, strength: number): number {
  return Number.isFinite(angle) && Number.isFinite(strength) ? strength : 0;
}

/**
 * One body's ring. The arrays are made once and nothing is allocated per step;
 * `outline` makes only the path text.
 */
export class JellyBody {
  private readonly radius: number;
  /** Displacement of each joint along its normal, in body units. Positive is outward. */
  private readonly u = new Float64Array(RING_POINTS);
  /** Velocity of each displacement, in body units per second. */
  private readonly v = new Float64Array(RING_POINTS);
  /** Where each point is steered to. Zero, unless the body is stretched. */
  private readonly goal = new Float64Array(RING_POINTS);
  /** The direction of each point, as a cosine and a sine. Screen coordinates: y points down. */
  private readonly dirCos = new Float64Array(RING_POINTS);
  private readonly dirSin = new Float64Array(RING_POINTS);
  /** The fixed pattern a shake pushes the points by. */
  private readonly shakePattern = new Float64Array(RING_POINTS);
  private stretched = false;
  private shakes = 0;

  constructor(radius: number) {
    this.radius = radius;
    for (let i = 0; i < RING_POINTS; i++) {
      // The ring starts at the top of the body and goes round clockwise, so its first point looks straight up.
      const angle = (i * 2 * Math.PI) / RING_POINTS - Math.PI / 2;
      this.dirCos[i] = Math.cos(angle);
      this.dirSin[i] = Math.sin(angle);
      this.shakePattern[i] = Math.sin(3 * angle);
    }
  }

  /** True when every point is back in its place, and no stretch is held. */
  get atRest(): boolean {
    if (this.stretched) return false;
    for (let i = 0; i < RING_POINTS; i++) {
      if (Math.abs(this.u[i] as number) > REST_SHAPE || Math.abs(this.v[i] as number) > REST_SPEED) return false;
    }
    return true;
  }

  /** Each point's displacement from its normal place. A view for tests and diagnostics: do not write into it. */
  get displacement(): Float64Array {
    return this.u;
  }

  /** Back to the normal shape, with nothing moving and nothing held. */
  reset(): void {
    this.u.fill(0);
    this.v.fill(0);
    this.goal.fill(0);
    this.stretched = false;
    this.shakes = 0;
  }

  /**
   * Advances the ring by `dt` seconds, in fixed sub-steps. A time that is not a
   * finite positive number holds still; a long one is cut short.
   */
  step(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const time = Math.min(dt, MAX_STEP);
    const steps = Math.ceil(time / SUBSTEP);
    const h = time / steps;
    const u = this.u;
    const v = this.v;
    const goal = this.goal;
    for (let s = 0; s < steps; s++) {
      // The springs and the coupling work on how far each point is from where it is steered to,
      // so a held stretch is a true resting shape rather than one the coupling pulls flat.
      for (let i = 0; i < RING_POINTS; i++) {
        const prev = (i + RING_POINTS - 1) % RING_POINTS;
        const next = (i + 1) % RING_POINTS;
        const before = (u[prev] as number) - (goal[prev] as number);
        const after = (u[next] as number) - (goal[next] as number);
        const here = (u[i] as number) - (goal[i] as number);
        const accel = -STIFFNESS * here + COUPLING * (before + after - 2 * here) - DAMPING * (v[i] as number);
        v[i] = (v[i] as number) + accel * h;
      }
      for (let i = 0; i < RING_POINTS; i++) u[i] = (u[i] as number) + (v[i] as number) * h;
      this.settle();
    }
  }

  /**
   * A dent pushed in around `angle`, on the side the poke came from. Its falloff
   * is a cosine lobe, so the ripple starts there and runs round from it.
   */
  poke(angle: number, strength: number): void {
    const s = usable(angle, strength);
    if (s === 0) return;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let i = 0; i < RING_POINTS; i++) {
      // The cosine of the angle between this point and the poke, then the lobe in it.
      const d = (this.dirCos[i] as number) * ca + (this.dirSin[i] as number) * sa;
      if (d <= LOBE_EDGE) continue;
      // The lobe is 0.5 (1 + cos 3x), and cos 3x = 4 cos^3 x - 3 cos x, so no angle is needed.
      const lobe = 0.5 * (1 + 4 * d * d * d - 3 * d);
      this.v[i] = (this.v[i] as number) - s * lobe * POKE_SPEED;
    }
  }

  /**
   * A squash along `angle`: the body goes in at that angle and at its opposite,
   * and out at right angles. For a landing, `angle` is straight down.
   */
  squash(angle: number, strength: number): void {
    const s = usable(angle, strength);
    if (s === 0) return;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let i = 0; i < RING_POINTS; i++) {
      const d = (this.dirCos[i] as number) * ca + (this.dirSin[i] as number) * sa;
      // cos 2x = 2 cos^2 x - 1: in along the angle (+1), out at right angles (-1). A share of
      // cos 4x is added so the sides bulge less than the flattened end, as a landing does.
      const second = 2 * d * d - 1;
      const fourth = 2 * second * second - 1;
      this.v[i] = (this.v[i] as number) - s * (second + SQUASH_FOURTH * fourth) * SQUASH_SPEED;
    }
  }

  /**
   * A steady elongation along `angle`, with `amount` as a share of the radius.
   * The springs ease toward it rather than being pushed by it. Zero releases it.
   */
  stretch(angle: number, amount: number): void {
    if (!Number.isFinite(angle) || !Number.isFinite(amount)) return;
    this.stretched = amount !== 0;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let i = 0; i < RING_POINTS; i++) {
      const d = (this.dirCos[i] as number) * ca + (this.dirSin[i] as number) * sa;
      this.goal[i] = amount * this.radius * (2 * d * d - 1);
    }
  }

  /**
   * A small jolt over the whole ring, for a dizzy or startled moment. It is a
   * fixed pattern that flips direction on each shake, so it needs no chance.
   */
  shake(strength: number): void {
    const s = usable(0, strength);
    if (s === 0) return;
    const sign = this.shakes % 2 === 0 ? 1 : -1;
    this.shakes++;
    for (let i = 0; i < RING_POINTS; i++) {
      this.v[i] = (this.v[i] as number) + sign * s * (this.shakePattern[i] as number) * SHAKE_SPEED;
    }
  }

  /**
   * The silhouette's path for the ring's present shape. Each joint is moved along
   * its normal by its displacement, and its handles go with it, so with no
   * displacement the path is the normal silhouette.
   */
  outline(square: number, pear: number): string {
    placeJoints(Number.isFinite(square) ? square : 0, Number.isFinite(pear) ? pear : 0, this.radius);
    const u = this.u;
    let d = `M${fmt((jointX[0] as number) + (u[0] as number) * (normalX[0] as number))} ${fmt((jointY[0] as number) + (u[0] as number) * (normalY[0] as number))}`;
    for (let i = 0; i < RING_POINTS; i++) {
      const j = (i + 1) % RING_POINTS;
      const ui = u[i] as number;
      const uj = u[j] as number;
      const c1x = (leadX[i] as number) + ui * (normalX[i] as number);
      const c1y = (leadY[i] as number) + ui * (normalY[i] as number);
      const c2x = (trailX[i] as number) + uj * (normalX[j] as number);
      const c2y = (trailY[i] as number) + uj * (normalY[j] as number);
      const ex = (jointX[j] as number) + uj * (normalX[j] as number);
      const ey = (jointY[j] as number) + uj * (normalY[j] as number);
      d += `C${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(ex)} ${fmt(ey)}`;
    }
    return d + 'Z';
  }

  /**
   * Keeps every displacement finite and inside the clamp, then takes off the
   * mean, so the area stays the same.
   */
  private settle(): void {
    const u = this.u;
    const v = this.v;
    const max = MAX_SHARE * this.radius;
    for (let i = 0; i < RING_POINTS; i++) {
      if (!Number.isFinite(u[i]) || !Number.isFinite(v[i])) {
        u[i] = 0;
        v[i] = 0;
      }
      const here = u[i] as number;
      if (here > max) {
        u[i] = max;
        v[i] = Math.min(v[i] as number, 0);
      } else if (here < -max) {
        u[i] = -max;
        v[i] = Math.max(v[i] as number, 0);
      }
    }
    let sum = 0;
    let vsum = 0;
    for (let i = 0; i < RING_POINTS; i++) {
      sum += u[i] as number;
      vsum += v[i] as number;
    }
    const mean = sum / RING_POINTS;
    const vmean = vsum / RING_POINTS;
    for (let i = 0; i < RING_POINTS; i++) {
      u[i] = (u[i] as number) - mean;
      v[i] = (v[i] as number) - vmean;
    }
    // Taking off the mean can push a point past the clamp. Then the whole ring is shifted by one
    // constant, found by bisection, so that the points are clipped and still average to zero.
    let over = false;
    for (let i = 0; i < RING_POINTS; i++) over = over || Math.abs(u[i] as number) > max;
    if (!over) return;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < RING_POINTS; i++) {
      lo = Math.min(lo, (u[i] as number) - max);
      hi = Math.max(hi, (u[i] as number) + max);
    }
    for (let k = 0; k < 60; k++) {
      const shift = (lo + hi) / 2;
      let clipped = 0;
      for (let i = 0; i < RING_POINTS; i++) clipped += clamp((u[i] as number) - shift, -max, max);
      if (clipped > 0) lo = shift;
      else hi = shift;
    }
    const shift = (lo + hi) / 2;
    for (let i = 0; i < RING_POINTS; i++) {
      const next = clamp((u[i] as number) - shift, -max, max);
      if (next !== (u[i] as number) - shift) v[i] = 0;
      u[i] = next;
    }
  }
}
