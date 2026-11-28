import { describe, expect, it } from 'vitest';
import { AvatarEngine } from './engine';
import { createConversation } from './talk';

/**
 * What a conversation tells the engine between the things that happen: the
 * beat that says an exchange is still alive must not say more than that.
 */

const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

/** Timers run by hand, on the same clock as the engine. */
function scene() {
  let t = 1_000;
  let ids = 0;
  const pending = new Map<number, { at: number; run: () => void }>();
  const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
  return {
    engine,
    timers: {
      set: (run: () => void, ms: number): unknown => {
        pending.set(++ids, { at: t + ms, run });
        return ids;
      },
      clear: (handle: unknown): void => void pending.delete(handle as number),
    },
    /** Move time on, running each timer as it comes due and ticking the engine. */
    advance(ms: number) {
      const end = t + ms;
      for (;;) {
        let next: [number, { at: number; run: () => void }] | null = null;
        for (const entry of pending) if (entry[1].at <= end && (!next || entry[1].at < next[1].at)) next = entry;
        if (!next) break;
        t = Math.max(t, next[1].at);
        pending.delete(next[0]);
        engine.tick();
        next[1].run();
      }
      t = end;
      engine.tick();
    },
  };
}

describe('the beat that keeps an exchange alive', () => {
  it('an answer that has only opened with blank lines is still being thought about', async () => {
    const { engine, timers, advance } = scene();
    let giving: { add(text: string): void } | null = null;
    const talk = createConversation(engine, {
      answer: (_question, give) => {
        giving = give;
        return new Promise(() => undefined);
      },
      timers,
    });
    void talk.ask('hello?');
    await Promise.resolve();
    // What a model often sends first, with the words still seconds away.
    giving!.add('\n\n');
    advance(2_100);
    expect(talk.phase).toBe('thinking');
    expect(engine.getSnapshot().talk).toBe('thinking');
    expect(engine.getSnapshot().talkStreaming).toBe(false);
  });

  it('does not bring back a sound that is over', () => {
    const { engine, timers, advance } = scene();
    let hearing: { level(level: number): void } | null = null;
    const talk = createConversation(engine, {
      listen: (give) => {
        hearing = give;
        return new Promise(() => undefined);
      },
      answer: async () => 'ok',
      timers,
    });
    talk.start();
    hearing!.level(0.9);
    expect(engine.read().talkLevel).toBeGreaterThan(0.4);
    // One loud moment, then silence: the level falls away and stays down, beat after beat.
    advance(1_500);
    let peak = 0;
    for (let i = 0; i < 60; i++) {
      advance(100);
      peak = Math.max(peak, engine.read().talkLevel);
    }
    expect(peak).toBeLessThan(0.05);
    expect(engine.getSnapshot().talk).toBe('listening');
  });
});
