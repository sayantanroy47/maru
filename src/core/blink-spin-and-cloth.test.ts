import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarConfig } from './config';
import { AvatarEngine } from './engine';
import type { AvatarEvent } from './events';
import type { SpriteFrame } from './flair';
import { Trailing, type TrailAnchor } from './trails';
import { World, type Ledge } from './world';

/**
 * Motion that must carry on from where it is: lids that are shut do not spring
 * open, a turn in the air is finished, and what it wears does not jump. And
 * the cloth: at rest when only the body's breathing moves it, the same swing
 * at any frame rate, and streaming behind a body that is carried.
 */

const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

/** Nothing moving of its own accord, so each test sees only what it causes. */
const calm = (overrides: Parameters<typeof resolveConfig>[1] = {}): AvatarConfig =>
  resolveConfig('balanced', {
    ...overrides,
    behavior: { fidgets: 0, roam: 0, saccades: false, pastimes: false, ...overrides.behavior },
  });

function scene(config: AvatarConfig = calm(), frameMs = 16) {
  let t = 1_000;
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...AFTERNOON });
  const animator = new Animator({ config, random });
  let frame = animator.step(engine);
  return {
    engine,
    animator,
    send: (event: AvatarEvent) => engine.send(event),
    frame: () => frame,
    /** Run `count` frames; `each` sees every one. */
    frames(count: number, each?: (frame: Frame) => void): Frame {
      for (let i = 0; i < count; i++) {
        t += frameMs;
        frame = animator.step(engine);
        each?.(frame);
      }
      return frame;
    },
    /** How open the lids are from blinking alone: 1 is open, 0 is shut. */
    lids: (): number => (animator as unknown as { lids(now: number): number }).lids(t),
  };
}

/** The smaller angle between two directions, in degrees. */
const turned = (a: number, b: number): number => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

describe('a blink', () => {
  /** The most the lids opened in one frame over a run. Opening takes 140 ms, so 16 ms is at most 0.115. */
  const fastestOpening = (s: ReturnType<typeof scene>, count: number): number => {
    let fastest = 0;
    let before = s.lids();
    s.frames(count, () => {
      const now = s.lids();
      fastest = Math.max(fastest, now - before);
      before = now;
    });
    return fastest;
  };

  it('carries on shutting when the state changes again in the middle of it', () => {
    const s = scene();
    s.frames(30);
    s.send({ type: 'thinking_start' });
    // The blink that covers the change is under way, the lids nearly shut...
    let fastest = fastestOpening(s, 5);
    expect(s.lids()).toBeLessThan(0.5);
    // ...when a tool starts, as it does all the time in a real turn.
    s.send({ type: 'tool_start', id: 'a', kind: 'read' });
    fastest = Math.max(fastest, fastestOpening(s, 30));
    expect(fastest).toBeLessThan(0.13);
    expect(s.lids()).toBe(1);
  });

  it('runs its course when it falls asleep in the middle of it', () => {
    const s = scene();
    s.frames(30);
    s.send({ type: 'thinking_start' });
    s.frames(4);
    expect(s.lids()).toBeLessThan(0.5);
    s.send({ type: 'turn_stopped' });
    s.send({ type: 'sleep' });
    expect(s.engine.getSnapshot().state).toBe('sleeping');
    expect(fastestOpening(s, 30)).toBeLessThan(0.13);
    expect(s.lids()).toBe(1);
  });
});

describe('the turn in the air when it celebrates', () => {
  /** Run frames and return the largest turn of the face from one frame to the next. */
  const sharpestTurn = (s: ReturnType<typeof scene>, count: number): number => {
    let sharpest = 0;
    let before = s.frame().bodyRot;
    s.frames(count, (frame) => {
      sharpest = Math.max(sharpest, turned(frame.bodyRot, before));
      before = frame.bodyRot;
    });
    return sharpest;
  };

  it('is finished, not snapped back, when another reaction takes over half-way round', () => {
    for (const interruption of [{ type: 'celebrate' }, { type: 'turn_failed' }] as const) {
      const s = scene();
      s.frames(30);
      s.send({ type: 'celebrate' });
      let sharpest = sharpestTurn(s, 38);
      // About half-way round.
      expect(turned(s.frame().bodyRot, 180)).toBeLessThan(40);
      s.send(interruption);
      sharpest = Math.max(sharpest, sharpestTurn(s, 120));
      expect(sharpest).toBeLessThan(30);
      // And it ends the right way up.
      expect(turned(s.frame().bodyRot, 0)).toBeLessThan(5);
    }
  });

  it('takes what it wears all the way round with it', () => {
    const s = scene(calm({ look: { wear: { head: 'crown', back: 'wings' } } }));
    s.frames(60);
    s.send({ type: 'celebrate' });
    const before = new Map<string, number>();
    let sharpest = 0;
    let seen = 0;
    const follow = (sprites: readonly SpriteFrame[], layer: string): void => {
      for (const sprite of sprites) {
        const key = `${layer}:${sprite.kind}`;
        const was = before.get(key);
        if (was !== undefined) sharpest = Math.max(sharpest, turned(sprite.rot, was));
        before.set(key, sprite.rot);
        seen++;
      }
    };
    s.frames(200, (frame) => {
      follow(frame.worn, 'worn');
      follow(frame.behind, 'behind');
    });
    expect(seen).toBeGreaterThan(200);
    // The body turns about 12 degrees a frame at its fastest; a hat left 54 degrees round used to snap back.
    expect(sharpest).toBeLessThan(30);
  });
});

describe('cloth it wears', () => {
  it('lets a sleeping avatar rest: breathing alone is not the cloth moving', () => {
    for (const trailing of ['scarf', 'ribbon', 'cape'] as const) {
      const s = scene(calm({ look: { trailing } }));
      s.send({ type: 'sleep' });
      // Time to settle into sleep, and for the cloth to hang still.
      s.frames(600);
      let resting = 0;
      s.frames(600, () => {
        if (s.animator.atRest) resting++;
      });
      expect(resting, trailing).toBeGreaterThan(500);
    }
  });

  it('swings as far from a landing whatever the frame rate', () => {
    const anchor: TrailAnchor = { x: 0, y: 0, rot: 0, scaleX: 1, scaleY: 1 };
    const wind = { x: 0, y: 0 };
    const swing = (hz: number): number => {
      const cloth = new Trailing();
      cloth.set('scarf');
      for (let i = 0; i < hz * 4; i++) cloth.step(1 / hz, anchor, wind);
      const tipOf = (): { x: number; y: number } => {
        const points = cloth.inspect()[0]!.points;
        return points[points.length - 1]!;
      };
      const rest = tipOf();
      cloth.kick(0, 70);
      let peak = 0;
      for (let i = 0; i < hz / 2; i++) {
        cloth.step(1 / hz, anchor, wind);
        const tip = tipOf();
        peak = Math.max(peak, Math.hypot(tip.x - rest.x, tip.y - rest.y));
      }
      return peak;
    };
    const at60 = swing(60);
    expect(at60).toBeGreaterThan(1);
    // The kick used to be a distance for a 1/120 s step whatever step was
    // taken: at 90 Hz it swung 1.8 times as far as at 60 Hz, at 144 Hz 1.34
    // times. What is left is the solver itself being a little livelier on a
    // shorter step.
    expect(swing(30) / at60).toBeCloseTo(1, 1);
    expect(swing(120) / at60).toBeCloseTo(1, 1);
    expect(swing(144) / at60).toBeLessThan(1.25);
    expect(swing(90) / at60).toBeLessThan(1.5);
    for (const hz of [72, 90, 144]) expect(swing(hz) / at60, `${hz} Hz`).toBeGreaterThan(0.9);
  });

  it('feels a drag with the jelly switched off', () => {
    const travel = (jelly: number): number => {
      const s = scene(calm({ look: { trailing: 'cape' }, behavior: { jelly } }));
      s.frames(30);
      let fastest = 0;
      let i = 0;
      s.frames(120, () => {
        s.animator.inputs.drag = { x: 20 * Math.sin(i++ / 6), y: 0 };
        fastest = Math.max(fastest, Math.abs((s.animator as unknown as { travelX: number }).travelX));
      });
      return fastest;
    };
    expect(travel(1)).toBeGreaterThan(50);
    expect(travel(0)).toBeGreaterThan(50);
  });
});

describe('carried by the pointer on its perch', () => {
  const composer: Ledge = { id: 'composer', left: 100, right: 700, top: 600 };

  it('the perch says how fast, so the body stretches and the cloth streams behind', () => {
    const world = new World({ radius: 22, home: 0.1 });
    world.setLedges([composer], 'composer', { width: 1000, height: 800 });
    world.step(1 / 60);
    world.grab();
    let frame = world.step(1 / 60);
    expect(frame.vx).toBe(0);
    // 10 pixels a frame at 60 frames a second: 600 pixels a second.
    for (let i = 1; i <= 30; i++) {
      world.dragTo(200 + 10 * i, 500);
      world.setLedges([composer], 'composer', { width: 1000, height: 800 });
      frame = world.step(1 / 60);
    }
    expect(frame.mode).toBe('held');
    expect(frame.vx).toBeGreaterThan(500);
    expect(frame.vx).toBeLessThan(700);
    expect(Math.abs(frame.vy)).toBeLessThan(50);

    // The animator takes its travel from the perch while it is held there.
    const s = scene(calm({ look: { trailing: 'cape' } }));
    s.frames(10);
    s.animator.inputs.drag = { x: 0, y: 0 };
    s.animator.inputs.world = { mode: 'held', vx: frame.vx, vy: frame.vy, facing: 1 };
    s.frames(2);
    expect((s.animator as unknown as { travelX: number }).travelX).toBeCloseTo(frame.vx);

    // Held still, the speed falls away again.
    for (let i = 0; i < 30; i++) frame = world.step(1 / 60);
    expect(Math.abs(frame.vx)).toBeLessThan(5);
  });

  it('let go of with reduced motion, where it was dropped still becomes home', () => {
    const world = new World({ radius: 22, home: 0.1 });
    world.setLedges([composer], 'composer', { width: 1000, height: 800 });
    world.step(0);
    world.grab();
    world.dragTo(400, 560);
    world.release(0, 0);
    // Reduced motion: no fall, it is simply put down.
    world.settleNow();
    const frame = world.step(0);
    expect(frame.mode).toBe('perched');
    expect(frame.homeChanged).not.toBeNull();
    expect(frame.homeChanged!).toBeGreaterThan(0.4);
    expect(frame.homeChanged!).toBeLessThan(0.6);
    // Told once: settling again changes nothing.
    world.settleNow();
    expect(world.step(0).homeChanged).toBeNull();
  });
});
