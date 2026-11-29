/**
 * The wait between pastimes when the settings change under it: switching
 * pastimes off and on again, switching every kind off, and changing how often
 * they come, on the real animator and engine.
 */
import { describe, expect, it } from 'vitest';
import { Animator } from './animator';
import { resolveConfig, type AvatarBehavior, type DeepPartial } from './config';
import { AvatarEngine } from './engine';
import { PASTIMES } from './events';

const MINUTE = 60_000;
const BASE: DeepPartial<AvatarBehavior> = { fidgets: 0, roam: 0, pastimeEveryMs: 20 * MINUTE, pastimeJitterMs: 0 };

/** An avatar with someone about (so it never naps), stepped four times a second. Times are minutes from the start. */
function day(behavior: DeepPartial<AvatarBehavior> = BASE) {
  let t = 1_000;
  const start = t;
  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } });
  const animator = new Animator({ config: resolveConfig('balanced', { behavior }), random });
  const starts: { at: number; name: string }[] = [];
  let playing: string | null = animator.step(engine).pastime;
  return {
    starts,
    minutes: () => (t - start) / MINUTE,
    set: (next: DeepPartial<AvatarBehavior>) => animator.setConfig(resolveConfig('balanced', { behavior: next })),
    run(ms: number): void {
      for (let elapsed = 0; elapsed < ms; elapsed += 250) {
        t += 250;
        if ((t - start) % MINUTE < 250) engine.send({ type: 'user_active' });
        const { pastime } = animator.step(engine);
        if (pastime && pastime !== playing) starts.push({ at: (t - start) / MINUTE, name: pastime });
        playing = pastime;
      }
    },
  };
}

describe('the wait between pastimes', () => {
  it('starts afresh when pastimes are switched back on, rather than playing the one that came due meanwhile', () => {
    const d = day();
    d.run(2 * MINUTE);
    d.set({ ...BASE, pastimes: false });
    d.run(60 * MINUTE);
    expect(d.starts).toEqual([]);
    const on = d.minutes();
    d.set({ ...BASE, pastimes: true });
    d.run(45 * MINUTE);
    const first = d.starts[0]?.at ?? Infinity;
    // Not at once, and not never: within a gap of being switched on.
    expect(first).toBeGreaterThan(on + 1);
    expect(first).toBeLessThanOrEqual(on + 21);
  });

  it('starts afresh when a kind is switched on after every kind was off', () => {
    const none = Object.fromEntries(PASTIMES.map((name) => [name, false]));
    const d = day({ ...BASE, pastimeKinds: none });
    d.run(60 * MINUTE);
    expect(d.starts).toEqual([]);
    const on = d.minutes();
    d.set({ ...BASE, pastimeKinds: { ...none, coffee: true } });
    d.run(45 * MINUTE);
    expect(d.starts[0]?.name).toBe('coffee');
    expect(d.starts[0]?.at).toBeGreaterThan(on + 1);
  });

  it('follows a gap made shorter while it waits', () => {
    const d = day();
    d.run(1 * MINUTE);
    d.set({ ...BASE, pastimeEveryMs: 5 * MINUTE });
    d.run(10 * MINUTE);
    // The old gap would have had it wait until about the ninth minute.
    expect(d.starts[0]?.at).toBeLessThanOrEqual(1 + 5 + 0.5);
  });

  it('follows a gap made longer while it waits', () => {
    const d = day({ ...BASE, pastimeEveryMs: 5 * MINUTE });
    d.run(1 * MINUTE);
    d.set({ ...BASE, pastimeEveryMs: 40 * MINUTE });
    d.run(9 * MINUTE);
    expect(d.starts).toEqual([]);
  });
});
