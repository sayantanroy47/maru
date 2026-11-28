import { describe, expect, it } from 'vitest';
import { Animator } from './animator';
import { resolveConfig, type AvatarBehavior, type DeepPartial } from './config';
import { AvatarEngine, type EngineOptions } from './engine';
import type { AvatarEvent } from './events';

/**
 * Whole days, not single timers: the sleep timer, the pastime timer and the
 * waking-for-a-pastime rule each make sense alone, and are checked here
 * against each other. Run on the real animator and engine with the default
 * settings unless a test says otherwise.
 */

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };
const MINUTE = 60_000;

function day(behavior: DeepPartial<AvatarBehavior> = {}, engineOptions: EngineOptions = {}, seed = 11) {
  let t = 1_000;
  const start = t;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, ...AFTERNOON, ...engineOptions });
  const animator = new Animator({ config: resolveConfig('balanced', { behavior }), random });
  let frame = animator.step(engine);
  /** When it dropped off and when it woke, in minutes from the start. */
  const fellAsleep: number[] = [];
  const woke: number[] = [];
  /** How long each nap that has ended lasted, in milliseconds. */
  const naps: number[] = [];
  /** When each pastime started, in minutes from the start. */
  const pastimes: number[] = [];
  let state = engine.getSnapshot().state;
  let napSince = 0;
  let asleepMs = 0;
  // A listener, not a look once a frame: a nap that begins and ends inside one frame is seen too.
  engine.subscribe(() => {
    const now = engine.getSnapshot().state;
    if (now === state) return;
    if (now === 'sleeping') {
      napSince = t;
      fellAsleep.push((t - start) / MINUTE);
    } else if (state === 'sleeping') {
      naps.push(t - napSince);
      woke.push((t - start) / MINUTE);
    }
    state = now;
  });
  return {
    engine,
    fellAsleep,
    woke,
    naps,
    pastimes,
    send: (event: AvatarEvent) => engine.send(event),
    state: () => engine.getSnapshot().state,
    asleepMs: () => asleepMs,
    /** Run for `ms` in steps of `stepMs`; `each` is called before every step with the time since the start. */
    run(ms: number, stepMs = 1_000, each?: (sinceStart: number) => void) {
      for (let elapsed = 0; elapsed < ms; elapsed += stepMs) {
        t += stepMs;
        each?.(t - start);
        const before = frame.pastime;
        frame = animator.step(engine);
        if (frame.pastime && frame.pastime !== before) pastimes.push((t - start) / MINUTE);
        if (engine.getSnapshot().state === 'sleeping') asleepMs += stepMs;
      }
    },
  };
}

describe('a quiet day, with nobody about', () => {
  it('plays while it is up, falls asleep after half an hour, wakes itself once for a pastime, and then sleeps on', () => {
    const d = day();
    d.run(4 * 60 * MINUTE);

    // It did things for itself before it dropped off.
    expect(d.pastimes.filter((at) => at < 30).length).toBeGreaterThanOrEqual(1);
    // A pastime played while it is up anyway does not put sleep off: half an hour of nothing, and it is asleep.
    expect(d.fellAsleep[0]).toBeGreaterThan(29.9);
    expect(d.fellAsleep[0]).toBeLessThan(30.1);
    // Someone was about within the hour, so it wakes itself for the next one, a minute ahead of it...
    expect(d.woke).toHaveLength(1);
    const played = d.pastimes.find((at) => at > d.woke[0]!);
    expect(played).toBeDefined();
    expect(played! - d.woke[0]!).toBeGreaterThan(0.9);
    expect(played! - d.woke[0]!).toBeLessThan(1.5);
    // ...and stays up half an hour after it, then sleeps for the rest of the day: nobody has been by for over an hour.
    expect(d.fellAsleep).toHaveLength(2);
    expect(d.fellAsleep[1]! - played!).toBeGreaterThan(29);
    expect(d.fellAsleep[1]! - played!).toBeLessThan(32);
    expect(d.state()).toBe('sleeping');
    expect(d.asleepMs()).toBeGreaterThan(2.5 * 60 * MINUTE);
  });

  it('drawn sixty times a second, it still falls asleep', () => {
    const d = day();
    d.run(40 * MINUTE, 16);
    expect(d.fellAsleep[0]).toBeGreaterThan(29.9);
    expect(d.fellAsleep[0]).toBeLessThan(30.1);
  });

  it('with waking for pastimes switched off, a quiet spell is all sleep', () => {
    const d = day({ pastimeWakeMs: 0 });
    d.run(3 * 60 * MINUTE);
    expect(d.fellAsleep).toHaveLength(1);
    expect(d.woke).toHaveLength(0);
    expect(d.state()).toBe('sleeping');
  });
});

describe('with someone about', () => {
  it('a pointer moving elsewhere keeps it up, and it goes on playing', () => {
    const d = day();
    d.run(2 * 60 * MINUTE, 1_000, (sinceStart) => {
      if (sinceStart % 30_000 === 0) d.send({ type: 'user_active' });
    });
    expect(d.fellAsleep).toHaveLength(0);
    expect(d.pastimes.length).toBeGreaterThanOrEqual(4);
  });

  it('a pointer moving elsewhere does not wake it from a long nap, even with a pastime it slept through', () => {
    const d = day({ pastimeEveryMs: 40 * MINUTE, pastimeJitterMs: 0, pastimeWakeMs: 15 * MINUTE });
    d.run(100 * MINUTE);
    expect(d.state()).toBe('sleeping');
    const wokeBefore = d.woke.length;
    d.run(MINUTE, 1_000, () => d.send({ type: 'user_active' }));
    expect(d.woke.length).toBe(wokeBefore);
    expect(d.state()).toBe('sleeping');
  });

  it('a pointer moving before the first frame after a long time in the background does not wake it', () => {
    let t = 1_000;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    engine.tick();
    // Two hours with no frames, then the pointer moves before anything is drawn.
    t += 2 * 60 * MINUTE;
    engine.send({ type: 'user_active' });
    engine.tick();
    expect(engine.getSnapshot().state).toBe('sleeping');
    // Hovering over it is what wakes it.
    engine.send({ type: 'wake' });
    expect(engine.getSnapshot().state).toBe('idle');
  });
});

describe('the sleep timer against the pastime timer', () => {
  it('a pastime that comes due in its last drowsy minute is missed, not woken for the moment it drops off', () => {
    const d = day({ pastimeEveryMs: 29.5 * MINUTE, pastimeJitterMs: 0 });
    d.run(2 * 60 * MINUTE, 16);
    expect(d.naps.length).toBeGreaterThan(0);
    // No nap of no length: dropping off and starting awake in the same frame.
    for (const nap of d.naps) expect(nap).toBeGreaterThan(2 * MINUTE - 1_000);
  });

  it('with the shortest sleep timer it still gets to play what it woke for', () => {
    const d = day({ pastimeEveryMs: 5 * MINUTE, pastimeJitterMs: 0 }, { sleepAfterMs: MINUTE });
    d.run(40 * MINUTE, 16);
    // It naps between pastimes, properly: never for an instant.
    expect(d.naps.length).toBeGreaterThan(3);
    for (const nap of d.naps) expect(nap).toBeGreaterThan(MINUTE);
    // And a one-minute sleep timer does not send it back to sleep in the minute it woke ahead of the pastime.
    expect(d.pastimes.length).toBeGreaterThanOrEqual(5);
  });

  it('a busy hour of turns has pastimes in the gaps and no sleep', () => {
    const d = day();
    const cycle = 4 * MINUTE;
    d.run(60 * MINUTE, 1_000, (sinceStart) => {
      const into = sinceStart % cycle;
      if (into < 10_000) d.send({ type: 'user_typing' });
      else if (into === 10_000) d.send({ type: 'message_sent' });
      else if (into === 13_000) d.send({ type: 'tool_start', id: 'call', kind: 'shell' });
      else if (into === 43_000) d.send({ type: 'tool_end', id: 'call' });
      else if (into === 44_000) d.send({ type: 'stream_start' });
      else if (into === 49_000) d.send({ type: 'turn_done' });
    });
    expect(d.fellAsleep).toHaveLength(0);
    expect(d.pastimes.length).toBeGreaterThanOrEqual(1);
  });
});
