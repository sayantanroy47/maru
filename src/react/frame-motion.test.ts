/**
 * The speed meter the frame loop paces itself by: lasting motion counts, a
 * jump does not, a seen speed is held and fades, and what cannot be measured
 * (flames, a superpower) is taken as fast.
 */
import { describe, expect, it } from 'vitest';
import type { Frame } from '../core/animator';
import { MotionMeter, STEP_PX, frameMsFor } from './frame-motion';

const TICK = 1000 / 60;
const VIEW = 60;

const STILL = {
  bodyX: 0,
  bodyY: 0,
  bodySx: 1,
  bodySy: 1,
  bodyRot: 0,
  lidY: 0,
  eyeCenters: [
    { x: -8, y: 0 },
    { x: 8, y: 0 },
  ],
  eyeGlyph: null as { kind: string; amount: number; rot: number; scale: number } | null,
  camera: null as { x: number; y: number; zoom: number; rot: number; cut?: boolean } | null,
  superpower: null as string | null,
  aura: { outer: '', mid: '', inner: '', opacity: 0 },
  arcs: [] as string[],
  tools: [] as { x: number; y: number }[],
  toolTrails: [] as { x: number; y: number }[],
  subagents: [] as { x: number; y: number }[],
  emotes: [] as { kind: string; x: number; y: number; scale: number; rot: number; sx?: number }[],
  worn: [] as { kind: string; x: number; y: number; scale: number; rot: number }[],
  clothes: [],
  behind: [],
  held: [] as { kind: string; x: number; y: number; scale: number; rot: number }[],
  backdrop: [],
  ripples: [] as { r: number }[],
};
const frame = (over: Partial<typeof STILL> = {}): Frame => ({ ...STILL, ...over }) as unknown as Frame;
const sprite = (kind: string, x: number, y: number, rot = 0, scale = 1) => ({ kind, x, y, rot, scale });

/** Feeds `count` frames, `ms` apart, the nth made by `make`. */
function feed(meter: MotionMeter, count: number, make: (n: number) => Frame, ms = TICK): void {
  for (let n = 0; n < count; n++) meter.measure(make(n), n === 0 ? 0 : ms);
}

describe('MotionMeter', () => {
  it('reads the speed of a body that keeps moving', () => {
    const meter = new MotionMeter();
    feed(meter, 20, (n) => frame({ bodyX: n })); // 1 unit a frame, 60 a second
    expect(meter.speed).toBeCloseTo(60, 0);
  });

  it('reads the fastest thing: an electron going round outruns a breathing body', () => {
    const meter = new MotionMeter();
    feed(meter, 20, (n) => frame({ bodySy: 1 + 0.0001 * n, tools: [{ x: 2 * n, y: 0 }] }));
    expect(meter.speed).toBeCloseTo(120, 0);
  });

  it('counts a sprite that turns on the spot', () => {
    const meter = new MotionMeter();
    feed(meter, 20, (n) => frame({ held: [sprite('fan', 10, 0, 6 * n)] })); // a turn a second
    // Its rim, taken as 4 units out, goes round at 2π × 4 units a second.
    expect(meter.speed).toBeCloseTo(2 * Math.PI * 4, 0);
  });

  it('counts an eyelid coming down and a ripple spreading', () => {
    const lid = new MotionMeter();
    feed(lid, 10, (n) => frame({ lidY: n }));
    expect(lid.speed).toBeCloseTo(60, 0);
    const ripple = new MotionMeter();
    feed(ripple, 10, (n) => frame({ ripples: [{ r: 20 + 0.5 * n }] }));
    expect(ripple.speed).toBeCloseTo(30, 0);
  });

  it('does not count a jump: one frame puts a thing in its new place however many frames there are', () => {
    const meter = new MotionMeter();
    feed(meter, 30, (n) => frame({ eyeCenters: n < 15 ? STILL.eyeCenters : [{ x: -5, y: 1 }, { x: 11, y: 1 }] }));
    expect(meter.speed).toBe(0);
  });

  it('does not take a list that lost its first item for everything having moved', () => {
    const meter = new MotionMeter();
    const z = (x: number) => sprite('z', x, -20);
    feed(meter, 30, (n) => frame({ emotes: n < 15 ? [z(0), z(10), z(20)] : [z(10), z(20)] }));
    expect(meter.speed).toBe(0);
  });

  it('does not compare a sprite with a different one that took its place', () => {
    const meter = new MotionMeter();
    feed(meter, 30, (n) => frame({ emotes: [n % 2 ? sprite('spark', 0, 0) : sprite('note', 12, 5)] }));
    expect(meter.speed).toBe(0);
  });

  it('does not count a camera cut, and does count a camera that pans', () => {
    const cut = new MotionMeter();
    feed(cut, 10, (n) => frame({ camera: { x: n % 2 ? 20 : 0, y: 0, zoom: 1, rot: 0, cut: true } }));
    expect(cut.speed).toBe(0);
    const pan = new MotionMeter();
    feed(pan, 10, (n) => frame({ camera: { x: n, y: 0, zoom: 1, rot: 0 } }));
    expect(pan.speed).toBeCloseTo(60, 0);
  });

  it('holds a speed for a moment once the motion stops, then lets it fade', () => {
    const meter = new MotionMeter();
    feed(meter, 20, (n) => frame({ bodyX: n }));
    const moving = meter.speed;
    const stopped = frame({ bodyX: 19 });
    for (let n = 0; n < 9; n++) meter.measure(stopped, TICK); // 150 ms
    expect(meter.speed).toBeGreaterThan(moving * 0.45);
    expect(meter.speed).toBeLessThan(moving * 0.55);
    for (let n = 0; n < 60; n++) meter.measure(stopped, TICK); // a second more
    expect(meter.speed).toBeLessThan(moving * 0.01);
  });

  it('is at full rate for a moment after an event, then goes by what it measures', () => {
    const meter = new MotionMeter();
    feed(meter, 5, () => frame());
    meter.wake();
    expect(meter.speed).toBe(Infinity);
    for (let n = 0; n < 11; n++) meter.measure(frame(), TICK); // 183 ms
    expect(meter.speed).toBe(Infinity);
    meter.measure(frame(), TICK);
    meter.measure(frame(), TICK);
    expect(meter.speed).toBe(0);
  });

  it('takes flames, lightning and a superpower as fast, and for a moment after they end', () => {
    for (const fast of [{ aura: { outer: 'M0 0', mid: '', inner: '', opacity: 1 } }, { arcs: ['M0 0'] }, { superpower: 'a move' }]) {
      const meter = new MotionMeter();
      feed(meter, 5, () => frame(fast));
      expect(meter.speed).toBe(Infinity);
      for (let n = 0; n < 6; n++) meter.measure(frame(), TICK); // 100 ms on
      expect(meter.speed).toBe(Infinity);
      for (let n = 0; n < 8; n++) meter.measure(frame(), TICK);
      expect(meter.speed).toBe(0);
    }
  });

  it('learns nothing from frames a long time apart', () => {
    const meter = new MotionMeter();
    feed(meter, 10, (n) => frame({ bodyX: 5 * n }), 500); // scrolled away: two frames a second
    expect(meter.speed).toBe(0);
  });

  it('measures the same speed from frames further apart', () => {
    const at60 = new MotionMeter();
    feed(at60, 40, (n) => frame({ bodyX: n }));
    const at15 = new MotionMeter();
    feed(at15, 10, (n) => frame({ bodyX: 4 * n }), TICK * 4);
    expect(at15.speed).toBeCloseTo(at60.speed, 0);
  });

  it('starts over when told to', () => {
    const meter = new MotionMeter();
    feed(meter, 20, (n) => frame({ bodyX: n }));
    meter.wake();
    meter.reset();
    expect(meter.speed).toBe(0);
    meter.measure(frame({ bodyX: 500 }), TICK);
    expect(meter.speed).toBe(0);
  });
});

describe('frameMsFor', () => {
  const px = (unitsPerSecond: number, size: number): number => (unitsPerSecond * size) / VIEW;

  it('spaces frames so the fastest thing steps three quarters of a pixel', () => {
    expect(STEP_PX).toBe(0.75);
    // 30 px a second: 0.75 px every 25 ms.
    expect(frameMsFor(30, 1000 / 60, 1000 / 30)).toBeCloseTo(25, 5);
  });

  it('keeps within the limits it is given', () => {
    expect(frameMsFor(0, 1000 / 60, 1000 / 30)).toBeCloseTo(1000 / 30, 5);
    expect(frameMsFor(Number.NaN, 1000 / 60, 1000 / 30)).toBeCloseTo(1000 / 30, 5);
    expect(frameMsFor(1, 1000 / 60, 1000 / 30)).toBeCloseTo(1000 / 30, 5);
    expect(frameMsFor(10_000, 1000 / 60, 1000 / 30)).toBeCloseTo(1000 / 60, 5);
    expect(frameMsFor(Infinity, 1000 / 60, 1000 / 30)).toBeCloseTo(1000 / 60, 5);
  });

  it('draws a thinking avatar at 30 a second and one ringed by electrons at 60, at 44 px', () => {
    // Measured on the simulator: thinking moves at about 6 view units a second, electrons at 142.
    expect(frameMsFor(px(6.4, 44), 1000 / 60, 1000 / 30)).toBeCloseTo(1000 / 30, 5);
    expect(frameMsFor(px(142, 44), 1000 / 60, 1000 / 30)).toBeCloseTo(1000 / 60, 5);
  });

  it('draws a sleeper at 15 a second at 44 px and at 30 at 160 px, by the speed of its z\'s', () => {
    expect(frameMsFor(px(14.7, 44), 1000 / 30, 1000 / 15)).toBeCloseTo(1000 / 15, 5);
    expect(frameMsFor(px(14.7, 160), 1000 / 30, 1000 / 15)).toBeCloseTo(1000 / 30, 5);
  });
});
