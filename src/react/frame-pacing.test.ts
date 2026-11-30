/**
 * The frame loop's pacing against a stand-in display: frames come as evenly as
 * the display allows, and no more frames are asked for than the browser makes
 * unavoidable, in a browser that answers as Chromium does and in one that holds
 * every request for the next refresh.
 */
import { describe, expect, it } from 'vitest';
import { FramePacer, refinedInterval, refreshInterval, refreshesPerFrame } from './frame-pacing';

const MOVING = 1000 / 60;
const REST = 1000 / 30;
const hz = (rate: number): number => 1000 / rate;

/**
 * The Chromium stand-ins answer as Chrome 158 was measured to (see
 * `frame-pacing.ts`): at once in the interval after a frame and from the third
 * on, at the next refresh in the second, and at the next refresh but one when
 * asked in the last part of any interval. The measurements do not say whether
 * "a frame" there is any frame given or only one drawn in, so there is one of
 * each, and the pacer has to be on time with both.
 */
type Browser = 'answers as Chromium does, counting from the last frame given' | 'answers as Chromium does, counting from the last frame drawn in' | 'holds every request for the next refresh';
const CHROMIUMS = ['answers as Chromium does, counting from the last frame given', 'answers as Chromium does, counting from the last frame drawn in'] as const;

interface Run {
  /** Animation-frame callbacks for each frame drawn, once it has settled. */
  callbacksPerDraw: number;
  /** Refreshes between drawn frames, once it has settled: the fewest and the most. */
  spacing: [number, number];
  /** The same over the whole run, the first frames included. */
  spacingFromStart: [number, number];
  pacer: FramePacer;
}

/**
 * The loop in `Maru.tsx`, reduced to its pacing, on a display that refreshes
 * every `vsync` ms. As the loop does, it asks for six frames back to back every
 * five seconds, to measure the display. `timerLate` says how late the nth timer
 * fires, in ms.
 */
function run(browser: Browser, vsync: number, frameMs: number, seconds: number, timerLate: (nth: number, now: number) => number = () => 0.3): Run {
  const pacer = new FramePacer();
  let lastGiven = -10;
  let lastDrawn = -10;
  /** The frame a request made at `askedAt` gets: when its callback runs, and its stamp. */
  const frameFor = (askedAt: number): { at: number; stamp: number } => {
    const refresh = Math.floor(askedAt / vsync + 1e-9);
    const into = askedAt / vsync - refresh;
    let given = Math.max(refresh + 1, lastGiven + 1);
    if (browser !== 'holds every request for the next refresh' && refresh > lastGiven) {
      const since = refresh - (browser === 'answers as Chromium does, counting from the last frame given' ? lastGiven : lastDrawn);
      if (into > 0.7) given = refresh + 2;
      else if (since !== 2) {
        lastGiven = refresh;
        return { at: askedAt + 0.1, stamp: refresh * vsync };
      }
    }
    lastGiven = given;
    return { at: given * vsync + 0.3, stamp: given * vsync };
  };

  const draws: { stamp: number; callbacks: number }[] = [];
  let callbacks = 0;
  let lastDrawAt = 0;
  let paced = false;
  let timers = 0;
  let probing = 0;
  let nextProbeAt = 5_000;
  let frame = frameFor(0.01);
  while (frame.at < seconds * 1000) {
    let now = frame.at;
    const time = frame.stamp;
    callbacks++;
    if (paced) {
      paced = false;
      pacer.woke(time, vsync, now);
    }
    if (draws.length === 0 || pacer.due(time, lastDrawAt, frameMs, vsync)) {
      lastDrawAt = time;
      lastDrawn = Math.round(time / vsync);
      draws.push({ stamp: time, callbacks });
      now += 0.4;
    }
    if (probing === 0 && now >= nextProbeAt) {
      probing = 6;
      nextProbeAt += 5_000;
    }
    const wait = probing > 0 ? 0 : pacer.sleepFor(lastDrawAt, frameMs, vsync, now, time);
    if (probing > 0) probing--;
    if (wait > 0) {
      paced = true;
      frame = frameFor(now + wait + timerLate(timers++, now));
    } else frame = frameFor(now);
  }

  const gaps = draws.slice(1).map((draw, i) => (draw.stamp - draws[i]!.stamp) / vsync);
  const settled = Math.floor(draws.length / 2);
  const range = (list: number[]): [number, number] => [Math.round(Math.min(...list) * 100) / 100, Math.round(Math.max(...list) * 100) / 100];
  return {
    callbacksPerDraw: (draws[draws.length - 1]!.callbacks - draws[settled]!.callbacks) / (draws.length - 1 - settled),
    spacing: range(gaps.slice(settled)),
    spacingFromStart: range(gaps),
    pacer,
  };
}

describe('refreshesPerFrame', () => {
  it('is the nearest whole number of refreshes to the frame wanted', () => {
    expect([60, 75, 120, 144, 165, 240].map((rate) => refreshesPerFrame(MOVING, hz(rate)))).toEqual([1, 1, 2, 2, 3, 4]);
    expect([60, 90, 120, 144, 240].map((rate) => refreshesPerFrame(REST, hz(rate)))).toEqual([2, 3, 4, 5, 8]);
  });

  it('does not change its mind on a display right on a half', () => {
    // 90 Hz is a refresh and a half to a frame; a measurement is never exact.
    for (const error of [-0.03, -0.01, 0, 0.01, 0.03]) expect(refreshesPerFrame(MOVING, hz(90) * (1 + error))).toBe(1);
  });

  it('is one for a display it has no measure of', () => {
    expect(refreshesPerFrame(MOVING, 0)).toBe(1);
    expect(refreshesPerFrame(MOVING, Number.NaN)).toBe(1);
  });
});

describe('refreshInterval', () => {
  it('is the mean of gaps that agree, not the shortest of them', () => {
    // Stamps are coarse: the gaps of a 144 Hz display read 6.8 to 7.0.
    expect(refreshInterval([6.9, 7.0, 6.8, 7.0, 7.0])).toBeCloseTo(6.94, 2);
  });

  it('leaves out a skipped refresh and a frame that came early', () => {
    expect(refreshInterval([6.9, 13.9, 7.0, 6.9, 7.0])).toBeCloseTo(6.95, 2);
    expect(refreshInterval([2.3, 6.9, 7.0, 6.9, 7.0])).toBeCloseTo(6.95, 2);
  });

  it('has nothing to say without a gap', () => {
    expect(refreshInterval([])).toBeNull();
  });
});

describe('refinedInterval', () => {
  it('closes in on the true interval from frames many refreshes apart', () => {
    const truth = hz(144);
    let vsync = 6.85;
    for (let frame = 0; frame < 6; frame++) vsync = refinedInterval(vsync, 1_000, 1_000 + 10 * truth);
    expect(vsync).toBeCloseTo(truth, 2);
  });

  it('leaves the interval alone for neighbouring frames, a long pause, or no measure at all', () => {
    expect(refinedInterval(6.9, 0, 7.2)).toBe(6.9);
    expect(refinedInterval(6.9, 0, 5_000)).toBe(6.9);
    expect(refinedInterval(0, 0, 100)).toBe(0);
    expect(refinedInterval(Number.NaN, 0, 100)).toBeNaN();
  });
});

describe('FramePacer', () => {
  // name, refresh interval, frame wanted, refreshes to a frame, callbacks to a frame in Chromium
  const cases: [string, number, number, number, number][] = [
    ['60 Hz, at rest', hz(60), REST, 2, 2],
    ['120 Hz, moving', hz(120), MOVING, 2, 2],
    ['144 Hz, moving', hz(144), MOVING, 2, 2],
    ['165 Hz, moving', hz(165), MOVING, 3, 1],
    ['90 Hz, at rest', hz(90), REST, 3, 1],
    ['240 Hz, moving', hz(240), MOVING, 4, 1],
    ['120 Hz, at rest', hz(120), REST, 4, 1],
    ['144 Hz, at rest', hz(144), REST, 5, 1],
    ['240 Hz, at rest', hz(240), REST, 8, 1],
  ];

  for (const browser of CHROMIUMS) {
    describe(`in a browser that ${browser}`, () => {
      for (const [name, vsync, frameMs, refreshes, callbacks] of cases) {
        it(`${name}: a frame every ${refreshes} refreshes, ${callbacks === 1 ? 'one callback each' : 'with the one callback in between that cannot be avoided'}`, () => {
          const result = run(browser, vsync, frameMs, 20);
          // Never a frame late, the measuring every five seconds included.
          expect(result.spacingFromStart).toEqual([refreshes, refreshes]);
          // The measuring adds a few callbacks.
          expect(result.callbacksPerDraw).toBeGreaterThanOrEqual(callbacks);
          expect(result.callbacksPerDraw).toBeLessThan(callbacks + 0.06);
          expect(result.pacer.leading).toBe(false);
        });
      }
    });
  }

  describe('in a browser that holds every request for the next refresh', () => {
    for (const [name, vsync, frameMs, refreshes] of cases) {
      it(`${name}: a frame every ${refreshes} refreshes, one callback each`, () => {
        const result = run('holds every request for the next refresh', vsync, frameMs, 20);
        expect(result.spacing).toEqual([refreshes, refreshes]);
        expect(result.callbacksPerDraw).toBeLessThan(1.06);
        // What it has to learn, it learns in two frames, each one refresh late.
        expect(result.spacingFromStart[1]).toBeLessThanOrEqual(refreshes + 1);
        expect(result.pacer.leading).toBe(refreshes > 3);
      });
    }
  });

  for (const browser of [...CHROMIUMS, 'holds every request for the next refresh'] as const) {
    it(`60 Hz, moving, in a browser that ${browser}: every refresh, with no timer at all`, () => {
      const result = run(browser, hz(60), MOVING, 12, () => {
        throw new Error('slept');
      });
      expect(result.spacingFromStart).toEqual([1, 1]);
      expect(result.callbacksPerDraw).toBe(1);
    });
  }

  for (const browser of CHROMIUMS) {
    describe(`with timers that oversleep, in a browser that ${browser}`, () => {
      it('keeps frames even, at no more than two callbacks a frame', () => {
        for (const late of [3, 6, 9]) {
          const result = run(browser, hz(144), REST, 20, () => late);
          expect(result.spacing).toEqual([5, 5]);
          expect(result.callbacksPerDraw).toBeLessThan(2.06);
        }
      });

      it('goes back to one callback a frame once they are punctual again', () => {
        const result = run(browser, hz(144), REST, 60, (_nth, now) => (now < 2_000 ? 6 : 0.3));
        expect(result.pacer.leading).toBe(false);
        expect(result.spacing).toEqual([5, 5]);
        expect(result.callbacksPerDraw).toBeLessThan(1.06);
      });

      it('rides out one late timer without changing how it wakes', () => {
        const result = run(browser, hz(144), REST, 20, (nth) => (nth % 50 === 49 ? 6 : 0.3));
        expect(result.pacer.leading).toBe(false);
        expect(result.spacingFromStart[1]).toBeLessThanOrEqual(6);
      });
    });
  }
});
