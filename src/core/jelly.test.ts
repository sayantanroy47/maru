import { describe, expect, it } from 'vitest';
import { bodyPath } from './animator';
import { JellyBody, RING_POINTS } from './jelly';

const R = 26;
const FRAME = 1 / 60;
const MAX = 0.4 * R;
// The ring starts at the top of the body and goes round clockwise (screen y points down).
const TOP = 0;
const RIGHT = RING_POINTS / 4;
const BOTTOM = RING_POINTS / 2;
const LEFT = (3 * RING_POINTS) / 4;

/** A seeded generator, so a failure reproduces. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Steps for `seconds` at 60 a second, returning the time it first came to rest, or -1. */
function settle(ring: JellyBody, seconds: number): number {
  let t = 0;
  let restAt = ring.atRest ? 0 : -1;
  for (let k = 0; k < Math.round(seconds * 60); k++) {
    ring.step(FRAME);
    t += FRAME;
    if (restAt < 0 && ring.atRest) restAt = t;
  }
  return restAt;
}

function expectInsideClamp(ring: JellyBody): void {
  let mean = 0;
  for (let i = 0; i < RING_POINTS; i++) {
    const value = ring.displacement[i] as number;
    expect(Number.isFinite(value)).toBe(true);
    expect(Math.abs(value)).toBeLessThanOrEqual(MAX + 1e-9);
    mean += value;
  }
  expect(Math.abs(mean / RING_POINTS)).toBeLessThanOrEqual(1e-9);
}

/** The points of a path of cubic curves, sampled along each curve. */
function samplePath(d: string): { x: number; y: number }[] {
  const tokens = d.match(/[MCZ]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const points: { x: number; y: number }[] = [];
  let x = 0;
  let y = 0;
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i++];
    if (token === 'M') {
      x = Number(tokens[i++]);
      y = Number(tokens[i++]);
      points.push({ x, y });
    } else if (token === 'C') {
      const [x1, y1, x2, y2, x3, y3] = tokens.slice(i, i + 6).map(Number) as number[];
      i += 6;
      for (let s = 1; s <= 40; s++) {
        const t = s / 40;
        const m = 1 - t;
        const a = m * m * m;
        const b = 3 * m * m * t;
        const c = 3 * m * t * t;
        const e = t * t * t;
        points.push({
          x: a * x + b * (x1 as number) + c * (x2 as number) + e * (x3 as number),
          y: a * y + b * (y1 as number) + c * (y2 as number) + e * (y3 as number),
        });
      }
      x = x3 as number;
      y = y3 as number;
    }
  }
  return points;
}

const clampUnit = (value: number): number => Math.min(1, Math.max(0, value));

/** The largest distance between two outlines, measured from each to the other. */
function outlineGap(a: string, b: string): number {
  const pa = samplePath(a);
  const pb = samplePath(b);
  // Distance to the nearest edge of the sampled polygon, so sampling density does not add error.
  const nearest = (p: { x: number; y: number }, list: { x: number; y: number }[]) => {
    let best = Infinity;
    for (let i = 0; i < list.length; i++) {
      const a = list[i] as { x: number; y: number };
      const b = list[(i + 1) % list.length] as { x: number; y: number };
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const len = ex * ex + ey * ey;
      const t = len === 0 ? 0 : clampUnit(((p.x - a.x) * ex + (p.y - a.y) * ey) / len);
      best = Math.min(best, Math.hypot(p.x - (a.x + t * ex), p.y - (a.y + t * ey)));
    }
    return best;
  };
  let gap = 0;
  for (const p of pa) gap = Math.max(gap, nearest(p, pb));
  for (const q of pb) gap = Math.max(gap, nearest(q, pa));
  return gap;
}

describe('JellyBody', () => {
  it('starts at rest, and is at rest again after a reset', () => {
    const ring = new JellyBody(R);
    expect(ring.atRest).toBe(true);
    ring.squash(Math.PI / 2, 1);
    expect(ring.atRest).toBe(false);
    ring.reset();
    expect(ring.atRest).toBe(true);
    expect(Array.from(ring.displacement).every((value) => value === 0)).toBe(true);
  });

  it('settles back to its normal shape within three seconds after any single excitation', () => {
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 1.1]) {
      const cases: [string, (ring: JellyBody) => void][] = [
        ['poke', (ring) => ring.poke(angle, 1)],
        ['squash', (ring) => ring.squash(angle, 1)],
        ['shake', (ring) => ring.shake(1)],
      ];
      for (const [name, kick] of cases) {
        const ring = new JellyBody(R);
        kick(ring);
        const restAt = settle(ring, 3);
        expect(restAt, `${name} at ${angle}`).toBeGreaterThanOrEqual(0);
        expect(restAt, `${name} at ${angle}`).toBeLessThanOrEqual(3);
        expectInsideClamp(ring);
      }
    }
  });

  it('lets go of a held stretch and settles within three seconds of the release', () => {
    const ring = new JellyBody(R);
    ring.stretch(0, 0.14);
    for (let k = 0; k < 120; k++) ring.step(FRAME);
    expect(ring.atRest).toBe(false);
    ring.stretch(0, 0);
    const restAt = settle(ring, 3);
    expect(restAt).toBeGreaterThanOrEqual(0);
    expect(restAt).toBeLessThanOrEqual(3);
  });

  it('holds a steady stretch at exactly the amount asked for, along the angle', () => {
    const ring = new JellyBody(R);
    ring.stretch(0, 0.1);
    for (let k = 0; k < 240; k++) ring.step(FRAME);
    expect(ring.displacement[RIGHT]).toBeCloseTo(0.1 * R, 6);
    expect(ring.displacement[LEFT]).toBeCloseTo(0.1 * R, 6);
    expect(ring.displacement[BOTTOM]).toBeCloseTo(-0.1 * R, 6);
    expect(ring.atRest).toBe(false);
  });

  it('runs a poke round from the side it came from: the dent is there first and reaches the far side', () => {
    const ring = new JellyBody(R);
    ring.poke(0, 1);
    let firstDent = -1;
    let peakHere = 0;
    let peakHereAt = 0;
    let peakFar = 0;
    let peakFarAt = 0;
    let t = 0;
    for (let k = 0; k < 180; k++) {
      ring.step(FRAME);
      t += FRAME;
      const u = ring.displacement;
      const here = -(u[RIGHT] as number);
      const far = Math.abs(u[LEFT] as number);
      if (firstDent < 0 && here > 0.5) firstDent = RIGHT;
      if (here > peakHere) {
        peakHere = here;
        peakHereAt = t;
      }
      if (far > peakFar) {
        peakFar = far;
        peakFarAt = t;
      }
    }
    // The dent is pushed in on the poked side, and out at the far side the way a ripple turns.
    expect(firstDent).toBe(RIGHT);
    expect(peakHere).toBeGreaterThan(0.12 * R);
    expect(peakHere).toBeLessThan(0.2 * R);
    // A visible fraction of the dent gets round to the far side, and later than it peaks here.
    expect(peakFar).toBeGreaterThanOrEqual(0.25 * peakHere);
    expect(peakFarAt).toBeGreaterThan(peakHereAt);
  });

  it('flattens along a squash and bulges at right angles to it', () => {
    const ring = new JellyBody(R);
    ring.squash(Math.PI / 2, 1);
    for (let k = 0; k < 6; k++) ring.step(FRAME);
    const u = ring.displacement;
    expect(u[BOTTOM]).toBeLessThan(0);
    expect(u[TOP]).toBeLessThan(0);
    expect(u[RIGHT]).toBeGreaterThan(0);
    expect(u[LEFT]).toBeGreaterThan(0);
    expect(-(u[BOTTOM] as number)).toBeGreaterThan(u[RIGHT] as number);
  });

  it('keeps every value finite and inside the clamp through a storm of seeded excitations', () => {
    const random = seeded(31);
    const ring = new JellyBody(R);
    const times = [0, 5, Number.NaN, -1, Number.POSITIVE_INFINITY, FRAME, 0.4];
    for (let k = 0; k < 500; k++) {
      const roll = random();
      const angle = random() * Math.PI * 4 - Math.PI * 2;
      const strength = random() * 4;
      if (roll < 0.25) ring.poke(angle, strength);
      else if (roll < 0.5) ring.squash(angle, strength);
      else if (roll < 0.6) ring.shake(strength);
      else if (roll < 0.7) ring.stretch(angle, random() * 0.5 - 0.1);
      else if (roll < 0.75) ring.stretch(angle, 0);
      const dt = random() < 0.4 ? (times[Math.floor(random() * times.length)] as number) : random() * 0.1;
      ring.step(dt);
      expectInsideClamp(ring);
      expect(typeof ring.atRest).toBe('boolean');
    }
  });

  it('takes no step for a time that is not a positive finite number', () => {
    const ring = new JellyBody(R);
    ring.poke(0.5, 1);
    const before = Array.from(ring.displacement);
    const velocityBefore = Array.from((ring as unknown as { v: Float64Array }).v);
    for (const dt of [0, -0.5, Number.NaN, Number.POSITIVE_INFINITY]) ring.step(dt);
    expect(Array.from(ring.displacement)).toEqual(before);
    expect(Array.from((ring as unknown as { v: Float64Array }).v)).toEqual(velocityBefore);
  });

  it('turns an excitation with a non-finite angle or strength into nothing', () => {
    const ring = new JellyBody(R);
    ring.poke(Number.NaN, 1);
    ring.squash(0, Number.NaN);
    ring.shake(Number.POSITIVE_INFINITY);
    ring.stretch(Number.NaN, 0.1);
    expect(ring.atRest).toBe(true);
    expect(Array.from(ring.displacement).every((value) => value === 0)).toBe(true);
  });

  it('draws the normal silhouette when nothing is displaced, for every shape the body takes', () => {
    const ring = new JellyBody(R);
    const shapes: [number, number][] = [
      [0, 0],
      [1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [0.5, 0.5],
      [0.3, -0.7],
    ];
    for (const [square, pear] of shapes) {
      const gap = outlineGap(ring.outline(square, pear), bodyPath(square, pear));
      expect(gap, `square ${square} pear ${pear}`).toBeLessThanOrEqual(0.15);
    }
  });

  it('writes a closed outline of finite numbers, displaced or not', () => {
    const ring = new JellyBody(R);
    ring.poke(0, 4);
    ring.squash(1, 3);
    for (let k = 0; k < 30; k++) ring.step(FRAME);
    const d = ring.outline(0.4, 0.2);
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect(d).not.toMatch(/NaN|Infinity/);
    expect(d.split('C').length - 1).toBe(RING_POINTS);
  });

  it('an outline that is not at rest differs from the normal silhouette', () => {
    const ring = new JellyBody(R);
    ring.poke(0, 1);
    for (let k = 0; k < 6; k++) ring.step(FRAME);
    expect(ring.outline(0, 0)).not.toBe(bodyPath(0, 0));
    expect(outlineGap(ring.outline(0, 0), bodyPath(0, 0))).toBeGreaterThan(0.5);
  });
});
