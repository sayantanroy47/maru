import { describe, expect, it } from 'vitest';
import { arcAt, jitter, springAt, tossAt } from './physics';

describe('tossAt', () => {
  it('flies in a straight line with no weight', () => {
    const f = tossAt(2, { x: 1, y: 2, vx: 10, vy: -5 });
    expect(f.x).toBeCloseTo(21);
    expect(f.y).toBeCloseTo(-8);
    expect(f.resting).toBe(false);
  });

  it('falls under gravity', () => {
    const f = tossAt(1, { x: 0, y: 0, vx: 0, vy: 0, gravity: 100 });
    expect(f.y).toBeCloseTo(50);
  });

  it('never goes below the floor, bounces, and comes to rest on it', () => {
    const toss = { x: 0, y: 0, vx: 60, vy: -120, gravity: 500, floor: 26, bounce: 0.5, spin: 200 };
    let bounced = false;
    for (let t = 0; t <= 6; t += 1 / 120) {
      const f = tossAt(t, toss);
      expect(f.y).toBeLessThanOrEqual(26 + 1e-6);
      expect(Number.isFinite(f.x) && Number.isFinite(f.y) && Number.isFinite(f.rot)).toBe(true);
      if (f.bounces > 0 && f.y < 25) bounced = true;
    }
    expect(bounced).toBe(true);
    const end = tossAt(6, toss);
    expect(end.resting).toBe(true);
    expect(end.y).toBe(26);
    // Lying still: a moment later it is where it was.
    const later = tossAt(7, toss);
    expect(later.x).toBeCloseTo(end.x);
    expect(later.rot).toBeCloseTo(end.rot);
  });

  it('moves smoothly: no jumps from one frame to the next', () => {
    const toss = { x: 0, y: 0, vx: 80, vy: -150, gravity: 520, floor: 26, bounce: 0.45 };
    let last = tossAt(0, toss);
    let px = last.x;
    let py = last.y;
    for (let t = 1 / 120; t <= 5; t += 1 / 120) {
      last = tossAt(t, toss);
      expect(Math.abs(last.x - px)).toBeLessThan(2);
      expect(Math.abs(last.y - py)).toBeLessThan(5);
      px = last.x;
      py = last.y;
    }
  });

  it('slows in the air with drag', () => {
    const free = tossAt(1, { x: 0, y: 0, vx: 100, vy: 0 });
    const dragged = tossAt(1, { x: 0, y: 0, vx: 100, vy: 0, drag: 4 });
    expect(dragged.x).toBeGreaterThan(0);
    expect(dragged.x).toBeLessThan(free.x * 0.4);
    // It all but stops.
    expect(tossAt(3, { x: 0, y: 0, vx: 100, vy: 0, drag: 4 }).x - dragged.x).toBeLessThan(1);
  });

  it('starts where it was thrown from', () => {
    const f = tossAt(0, { x: 3, y: 4, vx: 50, vy: -50, gravity: 400, floor: 26 });
    expect(f.x).toBeCloseTo(3);
    expect(f.y).toBeCloseTo(4);
  });
});

describe('springAt, arcAt, jitter', () => {
  it('a spring starts at 1 and dies away', () => {
    expect(springAt(0)).toBe(1);
    expect(Math.abs(springAt(3))).toBeLessThan(0.001);
  });

  it('an arc starts at one end, finishes at the other and rises between', () => {
    expect(arcAt(0, 0, 10, 100, 10, 30)).toEqual({ x: 0, y: 10 });
    expect(arcAt(1, 0, 10, 100, 10, 30)).toEqual({ x: 100, y: 10 });
    expect(arcAt(0.5, 0, 10, 100, 10, 30).y).toBeCloseTo(-20);
  });

  it('jitter stays within -1..1 and repeats', () => {
    for (let now = 0; now < 5_000; now += 37) {
      const j = jitter(now, 3);
      expect(j).toBeGreaterThanOrEqual(-1);
      expect(j).toBeLessThanOrEqual(1);
      expect(jitter(now, 3)).toBe(j);
    }
  });
});
