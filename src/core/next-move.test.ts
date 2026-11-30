import { describe, expect, it } from 'vitest';
import { Animator } from './animator';
import { resolveConfig, type AvatarConfig } from './config';
import { AvatarEngine } from './engine';
import type { AvatarEvent } from './events';

/**
 * `Animator.nextMoveIn`: when it next starts a motion on its own clock. The
 * renderer draws seldom at rest and wakes for it, so it must name the moment
 * the motion begins: not later (the start is skipped), not earlier, and not at
 * all when nothing will start.
 */

const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

function setup(config: AvatarConfig, events: AvatarEvent[] = []) {
  let t = 1_000;
  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 600_000, ...AFTERNOON });
  const animator = new Animator({ config, random });
  for (const event of events) engine.send(event);
  animator.step(engine);
  return {
    animator,
    /** Step to `ms` later, in one frame. */
    to(ms: number) {
      t += ms;
      animator.step(engine);
    },
    /** Run for `ms` at 60 frames a second. */
    run(ms: number) {
      for (let elapsed = 0; elapsed < ms; elapsed += 16) {
        t += 16;
        animator.step(engine);
      }
    },
  };
}

/** Frames come about this far apart at rest, so stepping by it at a time is how a resting renderer sees the avatar. */
const REST_STEP_MS = 133;

/** Steps at the resting rate until it is at rest, then returns how long until the next motion it starts. */
function settle(s: ReturnType<typeof setup>): number {
  for (let i = 0; i < 200 && !s.animator.atRest; i++) s.run(16);
  expect(s.animator.atRest).toBe(true);
  return s.animator.nextMoveIn;
}

describe('nextMoveIn', () => {
  /**
   * Seen as a resting renderer sees it, a frame every `REST_STEP_MS` until the
   * named move is closer than that, it stays at rest right up to the move, and
   * is moving just after it. Returns how many of `moves` were seen to start.
   */
  function watch(s: ReturnType<typeof setup>, moves: number): number {
    let started = 0;
    for (let move = 0; move < moves; move++) {
      const due = settle(s);
      expect(due).toBeGreaterThan(0);
      expect(due).toBeLessThan(Infinity);
      while (s.animator.nextMoveIn > REST_STEP_MS + 5) {
        s.to(REST_STEP_MS);
        expect(s.animator.atRest).toBe(true);
      }
      s.to(s.animator.nextMoveIn - 3);
      expect(s.animator.atRest).toBe(true);
      s.to(5);
      if (!s.animator.atRest) started++;
    }
    return started;
  }

  it('names each blink and each new place to look: at rest up to it, no longer at rest the frame it begins', () => {
    // No fidgets: only blinks and the eyes moving on start of their own accord. The frame a blink begins has
    // its lids open still; if that frame counted as rest, the next would come a resting gap later, mid-blink.
    const s = setup(resolveConfig('balanced', { behavior: { fidgets: 0 } }));
    expect(watch(s, 16)).toBe(16);
  });

  it('names fidgets as well, so whichever comes first', () => {
    const s = setup(resolveConfig('balanced', { behavior: { fidgets: 3 } }));
    expect(watch(s, 16)).toBe(16);
  });

  it('a blink is not at rest anywhere in it', () => {
    const s = setup(resolveConfig('balanced', { behavior: { fidgets: 0, saccades: false, blinkRate: 4 } }));
    let blinks = 0;
    for (let i = 0; i < 3_000 && blinks < 6; i++) {
      const before = s.animator.nextMoveIn;
      s.run(16);
      // A blink began in that frame: from here until it is over, nothing counts as rest.
      if (before <= 16 && before > 0) {
        blinks++;
        // A blink shuts in 70 ms and opens in 140.
        for (let ms = 0; ms < 200; ms += 16) {
          expect(s.animator.atRest).toBe(false);
          s.run(16);
        }
      }
    }
    expect(blinks).toBe(6);
  });

  it('names nothing while it sleeps: its eyes are shut and it does not fidget', () => {
    const s = setup(resolveConfig('balanced', {}), [{ type: 'sleep' }]);
    s.run(3_000);
    expect(s.animator.nextMoveIn).toBe(Infinity);
  });

  it('names nothing with reduced motion', () => {
    let t = 1_000;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    const animator = new Animator({ config: resolveConfig('balanced', {}), still: true });
    for (let i = 0; i < 20; i++) {
      t += 100;
      animator.step(engine);
    }
    expect(animator.nextMoveIn).toBe(Infinity);
  });

  it('is never due already: a motion that cannot start now is not named', () => {
    // Held, it starts no blink; the one scheduled before stays in the past.
    const s = setup(resolveConfig('balanced', { behavior: { fidgets: 0, saccades: false } }));
    s.run(500);
    s.animator.inputs.drag = { x: 0, y: 0 };
    for (let i = 0; i < 80; i++) {
      s.to(REST_STEP_MS);
      const due = s.animator.nextMoveIn;
      if (due !== Infinity) expect(due).toBeGreaterThan(0);
    }
  });
});
