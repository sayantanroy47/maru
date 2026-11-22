import { describe, expect, it } from 'vitest';
import { World, type Ledge, type WorldFrame } from './world';

const BOUNDS = { width: 1000, height: 800 };
const composer: Ledge = { id: 'composer', left: 100, right: 700, top: 600 };

function setup(ledges: Ledge[] = [composer], home = 0.1) {
  const world = new World({ radius: 22, home });
  let current = ledges;
  let last: WorldFrame = world.step(0);
  const events = { landed: 0, appeared: 0, homeChanged: null as number | null };
  return {
    world,
    events,
    setLedges(next: Ledge[]) {
      current = next;
    },
    /** Run for `seconds` at 60 fps. */
    run(seconds: number) {
      for (let t = 0; t < seconds; t += 1 / 60) {
        world.setLedges(current, 'composer', BOUNDS);
        last = world.step(1 / 60);
        if (last.landed > 0) events.landed++;
        if (last.appeared) events.appeared++;
        if (last.homeChanged !== null) events.homeChanged = last.homeChanged;
        expect(Number.isFinite(last.x) && Number.isFinite(last.y)).toBe(true);
      }
      return last;
    },
  };
}

describe('World', () => {
  it('starts perched on the composer at its home spot', () => {
    const scene = setup();
    const frame = scene.run(0.1);
    expect(frame.mode).toBe('perched');
    expect(frame.y).toBe(600);
    expect(frame.x).toBeGreaterThan(100);
    expect(frame.x).toBeLessThan(200);
  });

  it('rides the composer when it moves', () => {
    const scene = setup();
    scene.run(0.1);
    scene.setLedges([{ ...composer, top: 560 }]);
    // A big move is a jump; a small one is a step.
    scene.setLedges([{ ...composer, top: 595 }]);
    expect(scene.run(0.05).y).toBe(595);
  });

  it('hops up onto a panel that appears above it', () => {
    const scene = setup();
    scene.run(0.1);
    const panel: Ledge = { id: 'panel', left: 100, right: 700, top: 520 };
    scene.setLedges([composer, panel]);
    const frame = scene.run(1.5);
    expect(frame.mode).toBe('perched');
    expect(frame.y).toBe(520);
    expect(scene.events.landed).toBe(1);
    expect(scene.events.appeared).toBe(1);
  });

  it('rides a panel smoothly as it grows from nothing', () => {
    const scene = setup();
    scene.run(0.1);
    for (let top = 598; top >= 520; top -= 3) {
      scene.setLedges([composer, { id: 'panel', left: 100, right: 700, top }]);
      const frame = scene.run(1 / 60);
      expect(frame.mode).toBe('perched');
      expect(frame.y).toBe(top);
    }
    expect(scene.events.landed).toBe(0);
  });

  it('stays put when a panel appears beside it, not over it', () => {
    const scene = setup();
    const before = scene.run(0.1);
    scene.setLedges([composer, { id: 'side', left: 400, right: 700, top: 520 }]);
    const frame = scene.run(1);
    expect(frame.y).toBe(600);
    expect(frame.x).toBe(before.x);
    expect(scene.events.appeared).toBe(1);
  });

  it('falls back to the composer when the panel goes away', () => {
    const scene = setup();
    const panel: Ledge = { id: 'panel', left: 100, right: 700, top: 500 };
    scene.setLedges([composer, panel]);
    scene.run(1.5);
    scene.setLedges([composer]);
    const frame = scene.run(1.5);
    expect(frame.mode).toBe('perched');
    expect(frame.y).toBe(600);
  });

  it('sits on the topmost of several stacked panels', () => {
    const scene = setup();
    scene.setLedges([
      composer,
      { id: 'a', left: 100, right: 700, top: 540 },
      { id: 'b', left: 100, right: 700, top: 480 },
    ]);
    expect(scene.run(2).y).toBe(480);
  });

  it('lands on a ledge when thrown, and makes that spot home', () => {
    const scene = setup();
    scene.run(0.1);
    scene.world.grab();
    scene.world.dragTo(400, 300);
    scene.world.release(200, -300);
    const frame = scene.run(3);
    expect(frame.mode).toBe('perched');
    expect(frame.y).toBe(600);
    expect(frame.x).toBeGreaterThan(400);
    expect(scene.events.homeChanged).not.toBeNull();
    expect(scene.world.home).toBeGreaterThan(0.4);
  });

  it('comes back from above when thrown out of the window', () => {
    const scene = setup();
    scene.run(0.1);
    scene.world.grab();
    scene.world.dragTo(900, 700);
    scene.world.release(0, 400);
    const frame = scene.run(4);
    expect(frame.mode).toBe('perched');
    expect(frame.y).toBe(600);
  });

  it('bounces off the window edge rather than leaving', () => {
    const scene = setup();
    scene.run(0.1);
    scene.world.grab();
    scene.world.dragTo(500, 200);
    scene.world.release(2400, -200);
    const frame = scene.run(4);
    expect(frame.x).toBeLessThanOrEqual(1000 - 22);
    expect(frame.mode).toBe('perched');
  });

  it('strolls along its ledge and stops at the end', () => {
    const scene = setup();
    const start = scene.run(0.1);
    scene.world.walkBy(120);
    expect(scene.run(0.2).mode).toBe('walking');
    const frame = scene.run(3);
    expect(frame.mode).toBe('perched');
    expect(frame.x).toBeCloseTo(start.x + 120, 0);

    scene.world.walkBy(5_000);
    const end = scene.run(10);
    expect(end.x).toBeLessThanOrEqual(700);
    expect(end.mode).toBe('perched');
  });

  it('walks home when asked', () => {
    const scene = setup();
    const start = scene.run(0.1);
    scene.world.walkBy(200);
    scene.run(4);
    scene.world.goHome();
    expect(scene.run(5).x).toBeCloseTo(start.x, 0);
  });

  it('moves across when the composer shrinks out from under it', () => {
    const scene = setup([composer], 0.9);
    scene.run(0.1);
    scene.setLedges([{ ...composer, right: 400 }]);
    const frame = scene.run(2);
    expect(frame.mode).toBe('perched');
    expect(frame.x).toBeLessThanOrEqual(400);
    expect(frame.y).toBe(600);
  });
});
