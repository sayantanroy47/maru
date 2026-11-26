import { describe, expect, it } from 'vitest';
import { Animator } from './animator';
import { resolveConfig } from './config';
import { AvatarEngine } from './engine';
import { PASTIMES, PASTIME_MOODS } from './events';
import { PASTIME_MS, PASTIME_VERSIONS } from './pastimes';
import { REPEAT_DOUBTS, RepeatTimers } from './repeat';

/** Run `frames` frames 16 ms apart, calling `each` with the timers and the time. */
function frames(timers: RepeatTimers, count: number, each: (at: number) => void): void {
  for (let i = 0; i < count; i++) {
    timers.frame();
    each(i * 16);
  }
}

describe('repeating effects', () => {
  it('keep a timer for each call, so two at once do not starve each other', () => {
    const timers = new RepeatTimers();
    timers.reset('two');
    let smoke = 0;
    let sparks = 0;
    frames(timers, 125, (at) => {
      if (timers.due(200, at, true)) smoke++;
      if (timers.due(100, at, true)) sparks++;
    });
    // 16 ms frames: a 100 ms timer comes due on the frame at or after each 100 ms.
    expect(smoke).toBeGreaterThanOrEqual(9);
    expect(sparks).toBeGreaterThanOrEqual(17);
    expect(sparks).toBeGreaterThan(smoke * 1.6);
  });

  it('keep a named timer through an interval that changes every frame', () => {
    const timers = new RepeatTimers();
    timers.reset('named ramp');
    let fired = 0;
    // From 150 ms between blasts down to 45 over two seconds: about 22 blasts, not 125.
    frames(timers, 125, (at) => {
      if (timers.due(150 - (105 * at) / 2_000, at, true, 'volley')) fired++;
    });
    expect(fired).toBeGreaterThan(15);
    expect(fired).toBeLessThan(30);
  });

  it('flag an unnamed call whose interval changes, and one that borrows a timer', () => {
    REPEAT_DOUBTS.clear();
    const timers = new RepeatTimers();
    timers.reset('unnamed ramp');
    frames(timers, 125, (at) => void timers.due(150 - (105 * at) / 2_000, at, true));
    timers.reset('skipped');
    frames(timers, 125, (at) => {
      if (at % 32 === 0) timers.due(100, at, true);
      timers.due(100, at, true);
    });
    expect([...REPEAT_DOUBTS].some((doubt) => doubt.startsWith('unnamed ramp:'))).toBe(true);
    expect([...REPEAT_DOUBTS].some((doubt) => doubt.startsWith('skipped:'))).toBe(true);
    REPEAT_DOUBTS.clear();
  });

  it('never fires a timer whose interval is not a positive number', () => {
    const timers = new RepeatTimers();
    timers.reset('bad intervals');
    let fired = 0;
    frames(timers, 20, (at) => {
      if (timers.due(0, at, true)) fired++;
      if (timers.due(-5, at, true, 'negative')) fired++;
      if (timers.due(Number.NaN, at, true, 'nan')) fired++;
    });
    expect(fired).toBe(0);
  });

  it('keeps unnamed timers apart when their intervals are a million milliseconds or more', () => {
    const timers = new RepeatTimers();
    timers.reset('long intervals');
    let short = 0;
    let long = 0;
    // The second 5 ms call is number 1 for its interval; the old key for it was the same as the first call of 1 000 005 ms.
    frames(timers, 40, (at) => {
      if (timers.due(5, at, true)) short++;
      if (timers.due(5, at, true)) short++;
      if (timers.due(1_000_005, at, true)) long++;
    });
    expect(short).toBe(80);
    expect(long).toBe(1);
  });

  it('give every pastime, in every version, a timer of its own for each repeating effect', { timeout: 120_000 }, () => {
    let t = 1_000;
    let seed = 3;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const name of PASTIMES) {
      PASTIME_VERSIONS[name].forEach((version, index) => {
        const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } });
        const animator = new Animator({ config: resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 600_000 } }), random });
        animator.step(engine);
        engine.send({ type: 'pastime', name, version: version.name, mood: PASTIME_MOODS[index % PASTIME_MOODS.length] ?? 'easy', feeling: 'none' });
        for (let elapsed = 0; elapsed < PASTIME_MS[name] * 1.4 + 1_000; elapsed += 16) {
          t += 16;
          animator.step(engine);
        }
      });
    }
    expect([...REPEAT_DOUBTS].filter((doubt) => doubt.startsWith('pastime '))).toEqual([]);
  });
});
