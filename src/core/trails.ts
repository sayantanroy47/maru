/**
 * Cloth and tails that trail behind the body: a scarf, a cape, a tail and a
 * ribbon. Each flexible part is a verlet rope pinned to a point on the body; the
 * rigid parts (a scarf's band and knot, a ribbon's bow) move with the body.
 *
 * Everything is in the body's drawing space: the body's centre is the anchor,
 * the body is a circle of radius 26 around it, and y points down. Every point
 * already includes the body's offset, so the paths are drawn outside the body's
 * own transformed group. Nothing here touches the DOM.
 */

import type { TrailingName } from './config';
import { O, r2 } from './shape-kit';
import type { Paint } from './shapes';

/** Most paths one accessory draws: the ribbon has five. */
export const MAX_TRAILS = 6;

export interface TrailFrame {
  /** The outline as path data. Empty when not shown. */
  d: string;
  /** Paint of the inside, or null for none. */
  fill: Paint | null;
  /** Paint of the outline, or null for none. */
  stroke: Paint | null;
  /** Outline weight, in body units. */
  width: number;
  /** Behind the body, or in front of it and its face. */
  layer: 'back' | 'front';
  shown: boolean;
}

/**
 * Where the body is this frame. `rot` is in degrees and turns the attachments
 * with it; the body's silhouette itself never turns, so the animator passes 0.
 */
export interface TrailAnchor {
  x: number;
  y: number;
  rot: number;
  scaleX: number;
  scaleY: number;
}

/** A steady push on the cloth, in body units per second squared. */
export interface TrailWind {
  x: number;
  y: number;
}

/** One chain of the worn accessory, as `Trailing.inspect` copies it out. */
export interface ChainView {
  /** The attachment point, in body units from the body's centre. */
  attach: readonly [number, number];
  /** Where the attachment is this frame, in the drawing space. */
  root: { x: number; y: number };
  /** Every point, the root first, in the drawing space. */
  points: { x: number; y: number }[];
  /** The rest length of each link. */
  link: number;
}

type Group = Exclude<TrailingName, 'none'>;

/** The body's radius, as the animator draws it. */
const BODY = 26;
/** Cloth in front of the body clears its surface by this much. */
const FRONT_CLEAR = 2.2;
/** Cloth behind the body clears it by less: it only has to stay out of the way. */
const BACK_CLEAR = 0.8;
/** Pull down, in body units per second squared. */
const GRAVITY = 300;
/** Drag on each point's velocity, per second. */
const AIR = 5;
/** The sub-step is at most this long, and one call advances no further than the longest. */
const STEP = 1 / 120;
const MAX_CALL = 1 / 15;
/** The most sub-steps one call may take, and how far the body may move in one of them. */
const MAX_SUBSTEPS = 40;
const MAX_ROOT_MOVE = 2;
/** Collision and length passes per sub-step. */
const ITERATIONS = 3;
/** Most a point may move in one sub-step, so a jolt cannot fling it. */
const MAX_MOVE = 3;
/** How long a chain is let settle at construction, in seconds. */
const SETTLE = 4;
/** The share of a point's sliding speed kept on a surface. */
const SLIDE = 0.85;
/** The two cape chains are kept at least this far apart in x. */
const KEEP_APART = 4;
/**
 * A chain is at rest when every point has moved slower than this, in body
 * units a second and measured from its root, for this many seconds on end.
 * The time is what tells cloth that hangs still from cloth at the top of a
 * swing, which is slow only for an instant. (It used to be told by how near
 * each point was to its rest place for the pose; but a pose that is squashed,
 * as a sleeping body is, scales that place while the links keep their length,
 * so cloth on a sleeping body was never near it and never at rest.)
 *
 * The speed leaves room for cloth swaying in time with the body's breathing:
 * a ribbon on a sleeping body sways at up to 0.7 units a second, which at the
 * usual size is a third of a pixel a second, and is as much at rest as the
 * breathing body it hangs from.
 */
const REST_SPEED = 1;
const REST_FOR_S = 0.3;
/** Points of a smoothed line per chain link. */
const SUB = 3;
/** Smallest gap between two samples of a smoothed line; closer ones are skipped. */
const MIN_SPAN = 0.05;
const MAX_SAMPLES = 24;
const RAD = Math.PI / 180;
/** Scales outside this range are not believed. */
const MIN_SCALE = 0.05;
const MAX_SCALE = 4;

/**
 * One chain: the attachment point, the length, the design direction of each
 * link (degrees, screen coordinates), and how hard each link is eased toward
 * its design direction per second. `clear` is how far it keeps off the body.
 */
interface ChainSpec {
  group: Group;
  attach: readonly [number, number];
  length: number;
  angles: readonly number[];
  bend: number;
  clear: number;
}

/** The knot the scarf's tails hang from, and the bow's knot the ribbon's do. */
const SCARF_KNOT: readonly [number, number] = [-16, 12];
const BOW_KNOT: readonly [number, number] = [9, -25];

const SCARF_LONG: ChainSpec = {
  group: 'scarf',
  attach: SCARF_KNOT,
  length: 29,
  angles: [138, 120, 106, 98, 94],
  bend: 10,
  clear: FRONT_CLEAR,
};
const SCARF_SHORT: ChainSpec = {
  group: 'scarf',
  attach: SCARF_KNOT,
  length: 22,
  angles: [108, 92, 84, 82],
  bend: 10,
  clear: FRONT_CLEAR,
};
const CAPE_LEFT: ChainSpec = {
  group: 'cape',
  attach: [-16, -14],
  length: 40,
  angles: [104, 104, 104, 104, 104, 104],
  bend: 6,
  clear: BACK_CLEAR,
};
const CAPE_RIGHT: ChainSpec = {
  group: 'cape',
  attach: [16, -14],
  length: 40,
  angles: [76, 76, 76, 76, 76, 76],
  bend: 6,
  clear: BACK_CLEAR,
};
const RIBBON_LONG: ChainSpec = {
  group: 'ribbon',
  attach: BOW_KNOT,
  length: 22,
  angles: [25, 34, 43, 52, 61],
  bend: 30,
  clear: FRONT_CLEAR,
};
const RIBBON_SHORT: ChainSpec = {
  group: 'ribbon',
  attach: BOW_KNOT,
  length: 18,
  angles: [48, 62, 74, 84],
  bend: 30,
  clear: FRONT_CLEAR,
};

const SPECS: Record<Group, readonly ChainSpec[]> = {
  scarf: [SCARF_LONG, SCARF_SHORT],
  cape: [CAPE_LEFT, CAPE_RIGHT],
  ribbon: [RIBBON_LONG, RIBBON_SHORT],
};

/** The band's centre line: a quadratic from one side of the lower body across to the other, sagging through (0, 13). */
const BAND_FROM: readonly [number, number] = [-23, 6];
const BAND_CONTROL: readonly [number, number] = [0, 20];
const BAND_TO: readonly [number, number] = [23, 6];
const BAND_WIDTH = 9;
const KNOT_RX = 5.2;
const KNOT_RY = 4.6;
const BOW_RX = 7.2;
const BOW_RY = 4.8;

/** A pose: where the body is, how it is scaled, and turned. Also holds the cos and sin of the turn. */
interface Pose {
  x: number;
  y: number;
  sx: number;
  sy: number;
  rot: number;
  cs: number;
  sn: number;
}

function setPose(pose: Pose, x: number, y: number, sx: number, sy: number, rot: number): void {
  pose.x = x;
  pose.y = y;
  pose.sx = sx;
  pose.sy = sy;
  pose.rot = rot;
  const a = rot * RAD;
  pose.cs = Math.cos(a);
  pose.sn = Math.sin(a);
}

/** The x of an offset from the centre, in body units, once the pose has scaled and turned it. */
function turnX(pose: Pose, lx: number, ly: number): number {
  return pose.cs * pose.sx * lx - pose.sn * pose.sy * ly;
}

function turnY(pose: Pose, lx: number, ly: number): number {
  return pose.sn * pose.sx * lx + pose.cs * pose.sy * ly;
}

function finite(value: number): boolean {
  return Number.isFinite(value);
}

/** A value from a typed array, which is a number for every index this file reads. */
function pick(values: Float64Array, index: number): number {
  return values[index] as number;
}

/** The rest of a chain: where each point hangs relative to the root, in body units. */
interface Rest {
  x: Float64Array;
  y: Float64Array;
}

class Chain {
  readonly spec: ChainSpec;
  readonly n: number;
  readonly link: number;
  /** Where each point is, and where it was one sub-step before. */
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly px: Float64Array;
  readonly py: Float64Array;
  /** Where each point rests relative to the root. Shared between chains of one spec. */
  readonly restX: Float64Array;
  readonly restY: Float64Array;
  /** The design direction of each link, as a unit vector. */
  readonly dirX: Float64Array;
  readonly dirY: Float64Array;
  /** The attachment point, in body units from the body's centre. */
  readonly ax: number;
  readonly ay: number;
  /** Where the root was at the last sub-step. */
  rootX: number;
  rootY: number;
  /** Where each point was when the frame began, for telling whether it moved across the frame. */
  readonly keptX: Float64Array;
  readonly keptY: Float64Array;

  constructor(spec: ChainSpec, rest: Rest | null) {
    this.spec = spec;
    const links = spec.angles.length;
    this.n = links + 1;
    this.link = spec.length / links;
    this.ax = spec.attach[0];
    this.ay = spec.attach[1];
    this.x = new Float64Array(this.n);
    this.y = new Float64Array(this.n);
    this.px = new Float64Array(this.n);
    this.py = new Float64Array(this.n);
    this.dirX = new Float64Array(links);
    this.dirY = new Float64Array(links);
    for (let j = 0; j < links; j++) {
      const a = (spec.angles[j] as number) * RAD;
      this.dirX[j] = Math.cos(a);
      this.dirY[j] = Math.sin(a);
    }
    this.restX = rest ? rest.x : new Float64Array(this.n);
    this.restY = rest ? rest.y : new Float64Array(this.n);
    // Before any settling the chain is laid out along its design directions.
    this.x[0] = this.ax;
    this.y[0] = this.ay;
    for (let i = 1; i < this.n; i++) {
      const j = i - 1;
      this.x[i] = rest ? this.ax + pick(rest.x, i) : (this.x[j] as number) + this.link * (this.dirX[j] as number);
      this.y[i] = rest ? this.ay + pick(rest.y, i) : (this.y[j] as number) + this.link * (this.dirY[j] as number);
    }
    this.px.set(this.x);
    this.py.set(this.y);
    this.keptX = new Float64Array(this.n);
    this.keptY = new Float64Array(this.n);
    this.keep();
    this.rootX = this.ax;
    this.rootY = this.ay;
  }

  /** Remembers where every point is now. */
  keep(): void {
    this.keptX.set(this.x);
    this.keptY.set(this.y);
  }

  /** Every point back at its rest place for this pose, with no motion. */
  reset(pose: Pose): void {
    const rootX = pose.x + turnX(pose, this.ax, this.ay);
    const rootY = pose.y + turnY(pose, this.ax, this.ay);
    this.rootX = rootX;
    this.rootY = rootY;
    for (let i = 0; i < this.n; i++) {
      const lx = pick(this.restX, i);
      const ly = pick(this.restY, i);
      const X = rootX + turnX(pose, lx, ly);
      const Y = rootY + turnY(pose, lx, ly);
      this.x[i] = X;
      this.y[i] = Y;
      this.px[i] = X;
      this.py[i] = Y;
    }
  }

  /** Where point `i` rests for this pose, written into `out` as x then y. */
  restAt(pose: Pose, i: number, out: Float64Array): void {
    const rootX = pose.x + turnX(pose, this.ax, this.ay);
    const rootY = pose.y + turnY(pose, this.ax, this.ay);
    const lx = pick(this.restX, i);
    const ly = pick(this.restY, i);
    out[0] = rootX + turnX(pose, lx, ly);
    out[1] = rootY + turnY(pose, lx, ly);
  }

  /**
   * One sub-step: gravity, air and wind; each link turned toward its design
   * direction; then passes that push points out of the body and sweep every link
   * back to its full length. A chain with a value that is not a number is put
   * back at rest.
   */
  integrate(h: number, pose: Pose, windX: number, windY: number): void {
    const n = this.n;
    const x = this.x;
    const y = this.y;
    const px = this.px;
    const py = this.py;
    const rootX = pose.x + turnX(pose, this.ax, this.ay);
    const rootY = pose.y + turnY(pose, this.ax, this.ay);
    // The root's last place is kept, so the first point is pulled along by the body's motion.
    px[0] = this.rootX;
    py[0] = this.rootY;
    x[0] = rootX;
    y[0] = rootY;
    this.rootX = rootX;
    this.rootY = rootY;

    const damp = 1 - AIR * h;
    const accX = windX * h * h;
    const accY = (GRAVITY + windY) * h * h;
    for (let i = 1; i < n; i++) {
      const xi = x[i] as number;
      const yi = y[i] as number;
      let vx = (xi - (px[i] as number)) * damp;
      let vy = (yi - (py[i] as number)) * damp;
      if (vx > MAX_MOVE) vx = MAX_MOVE;
      else if (vx < -MAX_MOVE) vx = -MAX_MOVE;
      if (vy > MAX_MOVE) vy = MAX_MOVE;
      else if (vy < -MAX_MOVE) vy = -MAX_MOVE;
      px[i] = xi;
      py[i] = yi;
      x[i] = xi + vx + accX;
      y[i] = yi + vy + accY;
    }

    const link = this.link;
    // Each link is turned toward its design direction before the passes, which then settle the lengths and the body.
    this.bend(h, link);
    const rootDist = Math.hypot(rootX - pose.x, rootY - pose.y);
    for (let pass = 0; pass < ITERATIONS; pass++) {
      // A point that no bend of its chain can carry out of the body is left alone: pushing it out would only fight its links.
      for (let i = 1; i < n; i++) if (rootDist + i * link >= BODY + this.spec.clear) this.keepOut(i, pose.x, pose.y);
      // Each point is placed at its full length from the one before it, along the way it already lies in.
      // Once the sweep is done every link is exact, however far the root has moved.
      for (let i = 1; i < n; i++) {
        const j = i - 1;
        const xp = x[j] as number;
        const yp = y[j] as number;
        let dx = (x[i] as number) - xp;
        let dy = (y[i] as number) - yp;
        let d = Math.hypot(dx, dy);
        if (d < 1e-9) {
          dx = this.dirX[j] as number;
          dy = this.dirY[j] as number;
          d = 1;
        }
        x[i] = xp + (dx / d) * link;
        y[i] = yp + (dy / d) * link;
      }
    }

    for (let i = 0; i < n; i++) {
      if (!finite(x[i] as number) || !finite(y[i] as number)) {
        this.reset(pose);
        return;
      }
    }
  }

  /**
   * Each link is set at its full length from the point before it, turned a
   * share of the way toward its design direction. The share is the chain's bend
   * rate times the sub-step, so a stiff chain keeps its curl and a loose one hangs.
   */
  private bend(h: number, link: number): void {
    const x = this.x;
    const y = this.y;
    const share = Math.min(1, this.spec.bend * h);
    for (let i = 1; i < this.n; i++) {
      const j = i - 1;
      const xp = x[j] as number;
      const yp = y[j] as number;
      const dx = (x[i] as number) - xp;
      const dy = (y[i] as number) - yp;
      const target = Math.atan2(this.dirY[j] as number, this.dirX[j] as number);
      const angle = Math.hypot(dx, dy) > 1e-9 ? Math.atan2(dy, dx) : target;
      // The turn is taken along the shorter arc, so a link folded back by a half turn straightens out.
      let turn = target - angle;
      turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI));
      const next = angle + share * turn;
      x[i] = xp + Math.cos(next) * link;
      y[i] = yp + Math.sin(next) * link;
    }
  }

  /**
   * Pushes point `i` out to just beyond the body's surface if it is inside. Its
   * motion into the body is removed, and the motion along the surface is kept
   * (most of it), so cloth slides round the body rather than sticking to it.
   */
  private keepOut(i: number, cx: number, cy: number): void {
    const x = this.x;
    const y = this.y;
    const px = this.px;
    const py = this.py;
    const rx = (x[i] as number) - cx;
    const ry = (y[i] as number) - cy;
    const d = Math.hypot(rx, ry);
    const reach = BODY + this.spec.clear;
    if (d >= reach) return;
    let nx = 0;
    let ny = -1;
    if (d > 1e-9) {
      nx = rx / d;
      ny = ry / d;
    }
    const vx = (x[i] as number) - (px[i] as number);
    const vy = (y[i] as number) - (py[i] as number);
    x[i] = cx + nx * reach;
    y[i] = cy + ny * reach;
    const vn = vx * nx + vy * ny;
    const leaving = vn > 0 ? vn : 0;
    const tx = vx - vn * nx;
    const ty = vy - vn * ny;
    px[i] = (x[i] as number) - (SLIDE * tx + leaving * nx);
    py[i] = (y[i] as number) - (SLIDE * ty + leaving * ny);
  }
}

/** Settles one chain at rest, from its design shape, with the body at the origin and still. */
function settle(spec: ChainSpec): Rest {
  const chain = new Chain(spec, null);
  const pose: Pose = { x: 0, y: 0, sx: 1, sy: 1, rot: 0, cs: 1, sn: 0 };
  const steps = Math.round(SETTLE / STEP);
  for (let s = 0; s < steps; s++) chain.integrate(STEP, pose, 0, 0);
  const x = new Float64Array(chain.n);
  const y = new Float64Array(chain.n);
  for (let i = 0; i < chain.n; i++) {
    x[i] = (chain.x[i] as number) - chain.ax;
    y[i] = (chain.y[i] as number) - chain.ay;
  }
  return { x, y };
}

/** Each spec's rest, settled once for the whole program: every Trailing shares it. */
const RESTS = new Map<ChainSpec, Rest>();
function restOf(spec: ChainSpec): Rest {
  let rest = RESTS.get(spec);
  if (!rest) {
    rest = settle(spec);
    RESTS.set(spec, rest);
  }
  return rest;
}

/** A smoothed centre line, written into scratch arrays. */
interface Samples {
  x: Float64Array;
  y: Float64Array;
  count: number;
}

function samples(): Samples {
  return { x: new Float64Array(MAX_SAMPLES), y: new Float64Array(MAX_SAMPLES), count: 0 };
}

/** Catmull-Rom through a chain's points, into `out`. Samples that land on one another are skipped. */
function smoothInto(chain: Chain, out: Samples): void {
  const n = chain.n;
  const x = chain.x;
  const y = chain.y;
  const ox = out.x;
  const oy = out.y;
  let count = 0;
  for (let i = 0; i < n - 1; i++) {
    const i0 = Math.max(0, i - 1);
    const i3 = Math.min(n - 1, i + 2);
    const p0x = x[i0] as number;
    const p1x = x[i] as number;
    const p2x = x[i + 1] as number;
    const p3x = x[i3] as number;
    const p0y = y[i0] as number;
    const p1y = y[i] as number;
    const p2y = y[i + 1] as number;
    const p3y = y[i3] as number;
    for (let s = 0; s < SUB; s++) {
      const t = s / SUB;
      const t2 = t * t;
      const t3 = t2 * t;
      const cx = 0.5 * (2 * p1x + (-p0x + p2x) * t + (2 * p0x - 5 * p1x + 4 * p2x - p3x) * t2 + (-p0x + 3 * p1x - 3 * p2x + p3x) * t3);
      const cy = 0.5 * (2 * p1y + (-p0y + p2y) * t + (2 * p0y - 5 * p1y + 4 * p2y - p3y) * t2 + (-p0y + 3 * p1y - 3 * p2y + p3y) * t3);
      if (count === 0 || Math.hypot(cx - (ox[count - 1] as number), cy - (oy[count - 1] as number)) > MIN_SPAN) {
        ox[count] = cx;
        oy[count] = cy;
        count++;
      }
    }
  }
  const lx = x[n - 1] as number;
  const ly = y[n - 1] as number;
  if (count === 0 || Math.hypot(lx - (ox[count - 1] as number), ly - (oy[count - 1] as number)) > MIN_SPAN) {
    ox[count] = lx;
    oy[count] = ly;
    count++;
  } else {
    ox[count - 1] = lx;
    oy[count - 1] = ly;
  }
  // A line of one point cannot be drawn as cloth: give it a sliver of length.
  if (count < 2) {
    ox[1] = (ox[0] as number) + 0.01;
    oy[1] = oy[0] as number;
    count = 2;
  }
  out.count = count;
}

/** Edges of a strip, scratch arrays shared by every strip (each is used before the next is built). */
const LEFT_X = new Float64Array(MAX_SAMPLES);
const LEFT_Y = new Float64Array(MAX_SAMPLES);
const RIGHT_X = new Float64Array(MAX_SAMPLES);
const RIGHT_Y = new Float64Array(MAX_SAMPLES);

/**
 * A strip of cloth along a centre line, tapering from width `w0` at its first
 * sample to `w1` at its last. The end is cut square, or rounded when `round`.
 */
function stripPath(line: Samples, w0: number, w1: number, round: boolean): string {
  const m = line.count;
  const sx = line.x;
  const sy = line.y;
  let tx = 1;
  let ty = 0;
  for (let i = 0; i < m; i++) {
    const a = i > 0 ? i - 1 : 0;
    const b = i < m - 1 ? i + 1 : m - 1;
    const dx = (sx[b] as number) - (sx[a] as number);
    const dy = (sy[b] as number) - (sy[a] as number);
    const len = Math.hypot(dx, dy);
    // A point on top of its neighbour keeps the last direction, so the edge does not fold.
    if (len > 1e-9) {
      tx = dx / len;
      ty = dy / len;
    }
    const half = (w0 + (w1 - w0) * (i / (m - 1))) / 2;
    const cx = sx[i] as number;
    const cy = sy[i] as number;
    LEFT_X[i] = cx - ty * half;
    LEFT_Y[i] = cy + tx * half;
    RIGHT_X[i] = cx + ty * half;
    RIGHT_Y[i] = cy - tx * half;
  }
  const last = m - 1;
  let d = `M${r2(pick(LEFT_X, 0))} ${r2(pick(LEFT_Y, 0))}`;
  for (let i = 1; i < m; i++) d += `L${r2(pick(LEFT_X, i))} ${r2(pick(LEFT_Y, i))}`;
  if (round) {
    // A quadratic with its control a full width ahead of the tip gives a rounded end of half that width.
    d += `Q${r2((sx[last] as number) + tx * w1)} ${r2((sy[last] as number) + ty * w1)} ${r2(pick(RIGHT_X, last))} ${r2(pick(RIGHT_Y, last))}`;
  } else {
    d += `L${r2(pick(RIGHT_X, last))} ${r2(pick(RIGHT_Y, last))}`;
  }
  for (let i = last - 1; i >= 0; i--) d += `L${r2(pick(RIGHT_X, i))} ${r2(pick(RIGHT_Y, i))}`;
  return d + 'Z';
}

/** Two chains' outer edges made into one closed shape: the cape. */
function capePath(left: Samples, right: Samples): string {
  const lastL = left.count - 1;
  const lastR = right.count - 1;
  let d = `M${r2(pick(left.x, 0))} ${r2(pick(left.y, 0))}`;
  for (let i = 1; i <= lastL; i++) d += `L${r2(pick(left.x, i))} ${r2(pick(left.y, i))}`;
  // The hem: a gentle curve between the two tips that dips a little below them.
  const endLX = pick(left.x, lastL);
  const endLY = pick(left.y, lastL);
  const endRX = pick(right.x, lastR);
  const endRY = pick(right.y, lastR);
  const hemY = Math.max(endLY, endRY) + 8;
  d += `Q${r2((endLX + endRX) / 2)} ${r2(hemY)} ${r2(endRX)} ${r2(endRY)}`;
  for (let i = lastR - 1; i >= 0; i--) d += `L${r2(pick(right.x, i))} ${r2(pick(right.y, i))}`;
  return d + 'Z';
}

/** An ellipse, tilted by `deg`, as two half arcs. */
function ellipsePath(cx: number, cy: number, rx: number, ry: number, deg: number): string {
  const a = deg * RAD;
  const dx = Math.cos(a) * rx;
  const dy = Math.sin(a) * rx;
  const x1 = r2(cx - dx);
  const y1 = r2(cy - dy);
  const x2 = r2(cx + dx);
  const y2 = r2(cy + dy);
  const r = r2(rx);
  const s = r2(ry);
  const t = r2(deg);
  return `M${x1} ${y1}A${r} ${s} ${t} 1 0 ${x2} ${y2}A${r} ${s} ${t} 1 0 ${x1} ${y1}Z`;
}

/** The band's centre line in body units, sampled once. */
const BAND_LOCAL: Samples = (() => {
  const line = samples();
  const count = 9;
  for (let k = 0; k < count; k++) {
    const t = k / (count - 1);
    const u = 1 - t;
    line.x[k] = u * u * BAND_FROM[0] + 2 * u * t * BAND_CONTROL[0] + t * t * BAND_TO[0];
    line.y[k] = u * u * BAND_FROM[1] + 2 * u * t * BAND_CONTROL[1] + t * t * BAND_TO[1];
  }
  line.count = count;
  return line;
})();

const NO_FRAMES: readonly TrailFrame[] = Object.freeze([]);

/** The cloth of whichever accessory is worn: its chains, and the frames that draw it. */
export class Trailing {
  private kind: TrailingName = 'none';
  /** The next frame must put every chain at rest first: the kind has just changed. */
  /** How long every point has been slow for, in seconds. */
  private slowFor = 0;
  /** The length of the last sub-step taken, in seconds: what each point's kept motion is measured over. */
  private lastH = STEP;
  private fresh = true;
  /** Whether every chain is at rest, as of the last step. */
  private quiet = true;
  private readonly groups: Record<Group, Chain[]>;
  private readonly out: TrailFrame[];
  /** The pose the chains were last moved to, and the pose they are moving toward. */
  private readonly now: Pose = { x: 0, y: 0, sx: 1, sy: 1, rot: 0, cs: 1, sn: 0 };
  private readonly goal: Pose = { x: 0, y: 0, sx: 1, sy: 1, rot: 0, cs: 1, sn: 0 };
  private readonly sub: Pose = { x: 0, y: 0, sx: 1, sy: 1, rot: 0, cs: 1, sn: 0 };
  /** Scratch for the smoothed lines the accessories are drawn from. */
  private readonly line: Samples = samples();
  private readonly leftLine: Samples = samples();
  private readonly rightLine: Samples = samples();
  private readonly point = new Float64Array(2);

  constructor() {
    const build = (group: Group): Chain[] => SPECS[group].map((spec) => new Chain(spec, restOf(spec)));
    this.groups = { scarf: build('scarf'), cape: build('cape'), ribbon: build('ribbon') };
    this.out = Array.from({ length: MAX_TRAILS }, () => ({ d: '', fill: null, stroke: null, width: 0, layer: 'front' as const, shown: false }));
  }

  /** Which accessory is worn. Changing it puts the cloth at rest on the next step. */
  set(kind: TrailingName): void {
    if (kind === this.kind) return;
    this.kind = kind;
    this.fresh = true;
    // Nothing is drawn until the next step has put the new cloth at rest on the body.
    for (const frame of this.out) {
      frame.shown = false;
      frame.d = '';
    }
  }

  /**
   * Advances the cloth by `dt` seconds with the body at `anchor` and a steady
   * `wind`. A time that is not a finite positive number holds still. The first
   * step after a change puts the cloth at rest, so it does not come from wherever
   * it was last worn.
   */
  step(dt: number, anchor: TrailAnchor, wind: TrailWind): void {
    const group = this.activeGroup();
    if (!group) return;
    if (this.fresh) {
      this.snap(anchor);
      return;
    }
    if (!Number.isFinite(dt) || dt <= 0) return;
    this.accept(anchor);
    for (const chain of group) chain.keep();
    const windX = finite(wind.x) ? wind.x : 0;
    const windY = finite(wind.y) ? wind.y : 0;
    const time = Math.min(dt, MAX_CALL);
    const now = this.now;
    const goal = this.goal;
    const sub = this.sub;
    // A body that moves far in one call is walked over more sub-steps, so the cloth is dragged along rather than thrown.
    const moved = Math.hypot(goal.x - now.x, goal.y - now.y);
    const steps = Math.min(MAX_SUBSTEPS, Math.max(1, Math.ceil(time / STEP), Math.ceil(moved / MAX_ROOT_MOVE)));
    const h = time / steps;
    // Each point's motion is kept as how far it moved in the last sub-step. A
    // sub-step of another length (another frame rate, a fast body) reads that
    // as another speed, so it is put in terms of the new one first.
    const rescale = h / this.lastH;
    if (rescale !== 1) {
      for (const chain of group) {
        for (let i = 1; i < chain.n; i++) {
          chain.px[i] = (chain.x[i] as number) - ((chain.x[i] as number) - (chain.px[i] as number)) * rescale;
          chain.py[i] = (chain.y[i] as number) - ((chain.y[i] as number) - (chain.py[i] as number)) * rescale;
        }
      }
    }
    this.lastH = h;
    for (let s = 1; s <= steps; s++) {
      // The body's motion is spread over the sub-steps, so the cloth sees a motion rather than a jump.
      const f = s / steps;
      setPose(
        sub,
        now.x + (goal.x - now.x) * f,
        now.y + (goal.y - now.y) * f,
        now.sx + (goal.sx - now.sx) * f,
        now.sy + (goal.sy - now.sy) * f,
        now.rot + (goal.rot - now.rot) * f,
      );
      for (const chain of group) chain.integrate(h, sub, windX, windY);
      if (this.kind === 'cape') keepApart(group[0] as Chain, group[1] as Chain);
    }
    this.commit(goal);
    this.slowFor = this.slow(group, time) ? this.slowFor + time : 0;
    this.quiet = this.slowFor >= REST_FOR_S;
    this.build();
  }

  /** Puts every chain at rest on the body, with no motion: what the cloth looks like when nothing moves. */
  snap(anchor: TrailAnchor): void {
    const group = this.activeGroup();
    if (!group) return;
    this.accept(anchor);
    this.commit(this.goal);
    for (const chain of group) chain.reset(this.now);
    this.fresh = false;
    this.quiet = true;
    this.slowFor = REST_FOR_S;
    this.build();
  }

  /** The frames to draw: empty when nothing is worn. Reused from one frame to the next. */
  frames(): readonly TrailFrame[] {
    return this.kind === 'none' ? NO_FRAMES : this.out;
  }

  /**
   * A sudden velocity for the worn cloth, in body units a second, such as the
   * body landing: the cloth swings on from where it was. Ignored before the first step.
   */
  kick(vx: number, vy: number): void {
    const group = this.activeGroup();
    if (!group || this.fresh || !finite(vx) || !finite(vy)) return;
    for (const chain of group) {
      for (let i = 1; i < chain.n; i++) {
        chain.px[i] = (chain.px[i] as number) - vx * this.lastH;
        chain.py[i] = (chain.py[i] as number) - vy * this.lastH;
      }
    }
    this.quiet = false;
    this.slowFor = 0;
  }

  /**
   * A copy of each chain of the worn accessory, for tests and diagnostics.
   * Changing it changes nothing.
   */
  inspect(): ChainView[] {
    const group = this.activeGroup();
    if (!group) return [];
    return group.map((chain) => ({
      attach: chain.spec.attach,
      root: { x: chain.rootX, y: chain.rootY },
      points: Array.from({ length: chain.n }, (_, i) => ({ x: chain.x[i] as number, y: chain.y[i] as number })),
      link: chain.link,
    }));
  }

  /** True when nothing is worn, or the cloth hangs still. */
  get atRest(): boolean {
    return this.kind === 'none' || this.quiet;
  }

  private activeGroup(): Chain[] | null {
    return this.kind === 'none' ? null : this.groups[this.kind];
  }

  /** Reads the anchor into the goal pose. A value that is not a number keeps the last one. */
  private accept(anchor: TrailAnchor): void {
    const goal = this.goal;
    const now = this.now;
    goal.x = finite(anchor.x) ? anchor.x : now.x;
    goal.y = finite(anchor.y) ? anchor.y : now.y;
    goal.rot = finite(anchor.rot) ? anchor.rot : now.rot;
    goal.sx = finite(anchor.scaleX) ? clampScale(anchor.scaleX) : now.sx;
    goal.sy = finite(anchor.scaleY) ? clampScale(anchor.scaleY) : now.sy;
    // The turn is taken into cos and sin once, here, for the goal.
    setPose(goal, goal.x, goal.y, goal.sx, goal.sy, goal.rot);
  }

  private commit(pose: Pose): void {
    setPose(this.now, pose.x, pose.y, pose.sx, pose.sy, pose.rot);
  }

  /**
   * Whether every point of every chain has moved less than a slow speed across
   * the frame. Net motion across the frame, not the last sub-step, so a cloth
   * that only shivers within a frame counts as slow. The motion is the cloth's
   * own, measured from its root: cloth that only rides along as the body
   * breathes is not moving, or a sleeping avatar that wears any would never rest.
   */
  private slow(group: Chain[], seconds: number): boolean {
    for (const chain of group) {
      const rootDx = (chain.x[0] as number) - (chain.keptX[0] as number);
      const rootDy = (chain.y[0] as number) - (chain.keptY[0] as number);
      for (let i = 1; i < chain.n; i++) {
        const speed = Math.hypot((chain.x[i] as number) - (chain.keptX[i] as number) - rootDx, (chain.y[i] as number) - (chain.keptY[i] as number) - rootDy) / seconds;
        if (!(speed < REST_SPEED)) return false;
      }
    }
    return true;
  }

  /** Puts each accessory's paths into the frame list for the current poses. */
  private build(): void {
    for (const frame of this.out) {
      frame.shown = false;
      frame.d = '';
    }
    const group = this.activeGroup();
    if (!group) return;
    switch (this.kind) {
      case 'scarf':
        this.buildScarf(group);
        break;
      case 'cape':
        this.buildCape(group);
        break;
      case 'ribbon':
        this.buildRibbon(group);
        break;
      default:
        break;
    }
  }

  private buildScarf(group: Chain[]): void {
    // The tails sit behind the band and knot: drawn first.
    smoothInto(group[0] as Chain, this.line);
    this.put(0, stripPath(this.line, 8, 10.5, false), 'wear', 'outline', O, 'front');
    smoothInto(group[1] as Chain, this.line);
    this.put(1, stripPath(this.line, 7.5, 9.5, false), 'wear', 'outline', O, 'front');
    // The band, placed from the body's pose.
    for (let k = 0; k < BAND_LOCAL.count; k++) {
      this.placeAt(pick(BAND_LOCAL.x, k), pick(BAND_LOCAL.y, k));
      this.line.x[k] = this.point[0] as number;
      this.line.y[k] = this.point[1] as number;
    }
    this.line.count = BAND_LOCAL.count;
    this.put(2, stripPath(this.line, BAND_WIDTH, BAND_WIDTH, false), 'wear', 'outline', O, 'front');
    this.placeAt(SCARF_KNOT[0], SCARF_KNOT[1]);
    this.put(3, ellipsePath(this.point[0] as number, this.point[1] as number, KNOT_RX * this.now.sx, KNOT_RY * this.now.sy, this.now.rot), 'wear', 'outline', O, 'front');
  }

  private buildCape(group: Chain[]): void {
    smoothInto(group[0] as Chain, this.leftLine);
    smoothInto(group[1] as Chain, this.rightLine);
    this.put(0, capePath(this.leftLine, this.rightLine), 'wear', 'outline', O, 'back');
  }

  private buildRibbon(group: Chain[]): void {
    smoothInto(group[0] as Chain, this.line);
    this.put(0, stripPath(this.line, 5, 6.5, false), 'wear', 'outline', O, 'front');
    smoothInto(group[1] as Chain, this.line);
    this.put(1, stripPath(this.line, 5, 6.5, false), 'wear', 'outline', O, 'front');
    // The two loops of the bow, then the knot over both.
    this.placeAt(BOW_KNOT[0] - 6.6, BOW_KNOT[1] - 3.2);
    this.put(2, ellipsePath(this.point[0] as number, this.point[1] as number, BOW_RX * this.now.sx, BOW_RY * this.now.sy, this.now.rot - 28), 'wear', 'outline', O, 'front');
    this.placeAt(BOW_KNOT[0] + 6.6, BOW_KNOT[1] - 3.2);
    this.put(3, ellipsePath(this.point[0] as number, this.point[1] as number, BOW_RX * this.now.sx, BOW_RY * this.now.sy, this.now.rot + 28), 'wear', 'outline', O, 'front');
    this.placeAt(BOW_KNOT[0], BOW_KNOT[1]);
    this.put(4, ellipsePath(this.point[0] as number, this.point[1] as number, 3.4 * this.now.sx, 3.4 * this.now.sy, this.now.rot), 'wear', 'outline', O, 'front');
  }

  /** A point in body units, from the body's current pose, into `this.point`. */
  private placeAt(lx: number, ly: number): void {
    this.point[0] = this.now.x + turnX(this.now, lx, ly);
    this.point[1] = this.now.y + turnY(this.now, lx, ly);
  }

  private put(index: number, d: string, fill: Paint | null, stroke: Paint | null, width: number, layer: 'back' | 'front'): void {
    const frame = this.out[index] as TrailFrame;
    frame.d = d;
    frame.fill = fill;
    frame.stroke = stroke;
    frame.width = width;
    frame.layer = layer;
    frame.shown = true;
  }
}

function clampScale(value: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

/** Keeps the two cape chains at least `KEEP_APART` apart in x, and keeps each point's motion. */
function keepApart(left: Chain, right: Chain): void {
  for (let i = 1; i < left.n; i++) {
    const gap = (right.x[i] as number) - (left.x[i] as number);
    if (gap >= KEEP_APART) continue;
    const mid = ((left.x[i] as number) + (right.x[i] as number)) / 2;
    const newLeft = mid - KEEP_APART / 2;
    const newRight = mid + KEEP_APART / 2;
    left.px[i] = (left.px[i] as number) + (newLeft - (left.x[i] as number));
    right.px[i] = (right.px[i] as number) + (newRight - (right.x[i] as number));
    left.x[i] = newLeft;
    right.x[i] = newRight;
  }
}
