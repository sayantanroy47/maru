import { describe, expect, it } from 'vitest';
import { TRAILING, type TrailingName } from './config';
import { MAX_TRAILS, Trailing, type ChainView, type TrailAnchor, type TrailFrame, type TrailWind } from './trails';

const BODY = 26;
const FRAME = 1 / 60;
const STILL_WIND: TrailWind = { x: 0, y: 0 };
const KINDS = ['scarf', 'cape', 'tail', 'ribbon'] as const;
type Kind = (typeof KINDS)[number];
/** The accessories whose points must stay outside the body. The tail and cape sit behind it. */
const FRONT: readonly Kind[] = ['scarf', 'ribbon'];

function at(x: number, y: number, scaleX = 1, scaleY = 1): TrailAnchor {
  return { x, y, rot: 0, scaleX, scaleY };
}

function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function worn(kind: Kind, anchor: TrailAnchor = at(0, 0)): Trailing {
  const trailing = new Trailing();
  trailing.set(kind);
  // The first step after a change puts the cloth at rest on the body.
  trailing.step(FRAME, anchor, STILL_WIND);
  return trailing;
}

/** Every number a path string holds. */
function numbers(d: string): number[] {
  return (d.match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);
}

function shown(frames: readonly TrailFrame[]): TrailFrame[] {
  return frames.filter((frame) => frame.shown);
}

function tip(view: ChainView): { x: number; y: number } {
  return view.points[view.points.length - 1] as { x: number; y: number };
}

describe('the cloth at rest', () => {
  it('draws the accessory it is given, behind or in front of the body as it should', () => {
    const expected: Record<TrailingName, { count: number; layer: 'back' | 'front' | null }> = {
      none: { count: 0, layer: null },
      scarf: { count: 4, layer: 'front' },
      cape: { count: 1, layer: 'back' },
      tail: { count: 1, layer: 'back' },
      ribbon: { count: 5, layer: 'front' },
    };
    for (const name of TRAILING) {
      const trailing = new Trailing();
      trailing.set(name);
      trailing.step(FRAME, at(0, 0), STILL_WIND);
      const frames = trailing.frames();
      if (name === 'none') {
        expect(frames).toHaveLength(0);
        expect(trailing.atRest).toBe(true);
        continue;
      }
      expect(frames).toHaveLength(MAX_TRAILS);
      const drawn = shown(frames);
      expect(drawn).toHaveLength(expected[name].count);
      for (const frame of drawn) expect(frame.layer).toBe(expected[name].layer);
    }
  });

  it('hangs at rest on the first step, with nothing moving', () => {
    for (const kind of KINDS) {
      const trailing = worn(kind);
      expect(trailing.atRest).toBe(true);
    }
  });

  it('settles to rest within 3 s after a jolt of 40 units', () => {
    for (const kind of KINDS) {
      const trailing = worn(kind);
      for (let i = 0; i < 120; i++) trailing.step(FRAME, at(0, 0), STILL_WIND);
      trailing.step(FRAME, at(40, 0), STILL_WIND);
      expect(trailing.atRest, `${kind} should be moving after the jolt`).toBe(false);
      for (let i = 0; i < 180; i++) trailing.step(FRAME, at(40, 0), STILL_WIND);
      expect(trailing.atRest, `${kind} should be at rest 3 s after the jolt`).toBe(true);
    }
  });

  it('keeps every link at its rest length', () => {
    const random = seeded(11);
    for (const kind of KINDS) {
      const trailing = worn(kind);
      // The body wanders as it does in use: a few units a frame, never a jump.
      let x = 0;
      let y = 0;
      for (let i = 0; i < 1_500; i++) {
        x = Math.max(-100, Math.min(100, x + (random() - 0.5) * 6));
        y = Math.max(-60, Math.min(60, y + (random() - 0.5) * 6));
        trailing.step(FRAME, at(x, y), { x: (random() - 0.5) * 300, y: (random() - 0.5) * 300 });
        for (const view of trailing.inspect()) {
          for (let k = 1; k < view.points.length; k++) {
            const a = view.points[k - 1] as { x: number; y: number };
            const b = view.points[k] as { x: number; y: number };
            const length = Math.hypot(b.x - a.x, b.y - a.y);
            expect(Math.abs(length - view.link) / view.link, `${kind} link ${k} at step ${i}`).toBeLessThanOrEqual(0.02);
          }
        }
      }
    }
  });

  it('keeps the front cloth outside the body, past the first link', () => {
    const random = seeded(23);
    for (const kind of FRONT) {
      const trailing = worn(kind);
      let x = 0;
      let y = 0;
      for (let i = 0; i < 1_500; i++) {
        x = Math.max(-60, Math.min(60, x + (random() - 0.5) * 6));
        y = Math.max(-40, Math.min(40, y + (random() - 0.5) * 6));
        const centre = at(x, y);
        trailing.step(FRAME, centre, { x: (random() - 0.5) * 200, y: (random() - 0.5) * 200 });
        for (const view of trailing.inspect()) {
          // A chain whose root sits inside the body cannot clear it with its first two links, and
          // wind can hold the second link a little inside: those are in front of the body anyway.
          const rootInside = Math.hypot(view.attach[0], view.attach[1]) < BODY;
          const from = rootInside ? 3 : 1;
          for (let k = from; k < view.points.length; k++) {
            const p = view.points[k] as { x: number; y: number };
            const distance = Math.hypot(p.x - centre.x, p.y - centre.y);
            expect(distance, `${kind} point ${k} at step ${i}`).toBeGreaterThanOrEqual(BODY - 1);
          }
        }
      }
    }
  });

  it('hangs the cape from its shoulders with the hem below them', () => {
    const trailing = worn('cape');
    const [left, right] = trailing.inspect() as [ChainView, ChainView];
    const shoulderY = (left.points[0] as { y: number }).y;
    for (const view of [left, right]) {
      const hem = view.points[view.points.length - 1] as { x: number; y: number };
      expect(hem.y).toBeGreaterThan(shoulderY);
      // The hem goes out to the sides, not down through the middle.
      expect(Math.abs(hem.x)).toBeGreaterThan(20);
    }
    const hemLeft = left.points[left.points.length - 1] as { x: number };
    const hemRight = right.points[right.points.length - 1] as { x: number };
    expect(hemLeft.x).toBeLessThan(0);
    expect(hemRight.x).toBeGreaterThan(0);
    expect(hemRight.x - hemLeft.x).toBeGreaterThan(50);
    expect(hemRight.x - hemLeft.x).toBeLessThan(70);
  });

  it('holds the tail curled up and out, not hanging', () => {
    const trailing = worn('tail');
    const [view] = trailing.inspect() as [ChainView];
    const end = tip(view);
    expect(end.x).toBeGreaterThan(view.attach[0] + 10);
    expect(end.y).toBeLessThan(view.attach[1] - 5);
  });

  it('moves the scarf knot and the bow rigidly with the body', () => {
    const trailing = new Trailing();
    trailing.set('scarf');
    trailing.step(FRAME, at(0, 0), STILL_WIND);
    const knotBefore = numbers(trailing.frames()[3]?.d ?? '');
    trailing.snap(at(10, 0));
    const knotAfter = numbers(trailing.frames()[3]?.d ?? '');
    expect((knotAfter[0] as number) - (knotBefore[0] as number)).toBeCloseTo(10, 1);
  });
});

describe('the cloth in motion', () => {
  it('lags a hop: the scarf tails rise later and by less than the body', () => {
    const trailing = worn('scarf');
    for (let i = 0; i < 120; i++) trailing.step(FRAME, at(0, 0), STILL_WIND);
    const rest = trailing.inspect()[0] as ChainView;
    const restY = tip(rest).y;
    // Up 20 units in 0.15 s, then held.
    let arrived = 0;
    for (let i = 1; i <= 9; i++) {
      trailing.step(FRAME, at(0, (-20 * i) / 9), STILL_WIND);
      arrived = i;
    }
    const atArrival = tip(trailing.inspect()[0] as ChainView).y - restY;
    let furthest = atArrival;
    for (let i = 0; i < 60; i++) {
      trailing.step(FRAME, at(0, -20), STILL_WIND);
      const moved = tip(trailing.inspect()[0] as ChainView).y - restY;
      if (Math.abs(moved) > Math.abs(furthest)) furthest = moved;
    }
    expect(arrived).toBe(9);
    // When the body stops, the tip has not yet moved by the body's amount: it is on its way and not there.
    expect(Math.abs(atArrival + 20), `tip at ${atArrival}`).toBeGreaterThan(0.5);
    // And it is still moving then, so its change comes later than the body's.
    expect(Math.abs(furthest - atArrival)).toBeGreaterThan(0.5);
  });

  it('takes a wind from behind: the cape streams out when pushed', () => {
    const still = worn('cape');
    const pushed = worn('cape');
    for (let i = 0; i < 60; i++) {
      still.step(FRAME, at(0, 0), STILL_WIND);
      pushed.step(FRAME, at(0, 0), { x: 200, y: 0 });
    }
    const a = (still.inspect()[0] as ChainView).points;
    const b = (pushed.inspect()[0] as ChainView).points;
    const hemA = a[a.length - 1] as { x: number };
    const hemB = b[b.length - 1] as { x: number };
    expect(Math.abs(hemB.x - hemA.x)).toBeGreaterThan(0.5);
  });

  it('keeps the two cape chains apart through a storm', () => {
    const random = seeded(41);
    const trailing = worn('cape');
    for (let i = 0; i < 2_000; i++) {
      const dt = [FRAME, 0.2, 0, -1, Number.NaN, 5][Math.floor(random() * 6)] as number;
      trailing.step(dt, at((random() - 0.5) * 400, (random() - 0.5) * 300, 0.8 + random() * 0.4, 0.8 + random() * 0.4), {
        x: (random() - 0.5) * 2_000,
        y: (random() - 0.5) * 2_000,
      });
      const [left, right] = trailing.inspect() as [ChainView, ChainView];
      for (let k = 1; k < (left.points.length); k++) {
        const l = left.points[k] as { x: number };
        const r = right.points[k] as { x: number };
        expect(r.x, `step ${i} point ${k}`).toBeGreaterThan(l.x);
      }
    }
  });
});

describe('the paths', () => {
  it('are well formed, finite and in a sane region after a storm of 2,000 steps', () => {
    const random = seeded(7);
    const steps = [FRAME, 1 / 15, 0, 5, -1, Number.NaN, Number.POSITIVE_INFINITY, 0.02];
    for (const kind of KINDS) {
      const trailing = worn(kind);
      let applied = at(0, 0);
      for (let i = 0; i < 2_000; i++) {
        const dt = steps[Math.floor(random() * steps.length)] as number;
        const anchor = at((random() - 0.5) * 200, (random() - 0.5) * 200, 0.8 + random() * 0.4, 0.8 + random() * 0.4);
        const wind: TrailWind = { x: (random() - 0.5) * 4_000, y: (random() - 0.5) * 4_000 };
        trailing.step(dt, anchor, wind);
        // A time that is not usable holds the cloth where it was, so the frames sit on the last anchor that was applied.
        if (Number.isFinite(dt) && dt > 0) applied = anchor;
        for (const view of trailing.inspect()) {
          for (const p of view.points) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        }
        for (const frame of shown(trailing.frames())) {
          expect(frame.d).toMatch(/^M/);
          expect(frame.d).toMatch(/Z$/);
          expect(frame.d).not.toMatch(/NaN|undefined|Infinity/);
          expect(frame.width).toBeGreaterThan(0);
          expect(frame.fill === null && frame.stroke === null).toBe(false);
          // Relative to the body's centre, every number sits within a generous box around it.
          for (const value of numbers(frame.d)) expect(Math.abs(value)).toBeLessThanOrEqual(120 + Math.hypot(applied.x, applied.y));
        }
      }
    }
  });

  it('draws nothing new when given a time that is not usable', () => {
    const trailing = worn('scarf');
    trailing.step(FRAME, at(0, 0), STILL_WIND);
    const before = shown(trailing.frames()).map((frame) => frame.d);
    for (const dt of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) trailing.step(dt, at(30, 0), STILL_WIND);
    expect(shown(trailing.frames()).map((frame) => frame.d)).toEqual(before);
  });
});
