import { afterEach, describe, expect, it, vi } from 'vitest';
import { Animator, type Frame } from './animator';
import { DEFAULT_CONFIG, resolveConfig, type AvatarConfig } from './config';
import { AvatarEngine, type EngineOptions } from './engine';
import { EMOTIONS, PASTIMES, type AvatarEvent, type BaseState } from './events';
import { PASTIME_MS, PASTIME_VERSIONS } from './pastimes';
import { Spring, smoothstep } from './spring';
import { World } from './world';

const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

function setup(options: EngineOptions = {}) {
  let t = 1_000;
  const engine = new AvatarEngine({ now: () => t, ...AFTERNOON, ...options });
  return {
    engine,
    send: (event: unknown) => engine.send(event as AvatarEvent),
    wait(ms: number) {
      t += ms;
      engine.tick();
    },
    state: () => engine.getSnapshot().state,
  };
}

const STATES: readonly BaseState[] = ['sleeping', 'idle', 'watching', 'thinking', 'streaming', 'working', 'compacting', 'offline', 'needs_input'];

/** Everything a view exposes must be a usable number in its range. */
function assertSane(engine: AvatarEngine): void {
  const view = engine.read();
  expect(STATES).toContain(view.state);
  for (const [name, value] of Object.entries({
    energy: view.energy,
    drowsiness: view.drowsiness,
    typing: view.typing,
    stress: view.life.stress,
    fatigue: view.life.fatigue,
  })) {
    if (!(value >= 0 && value <= 1)) throw new Error(`${name} is ${value}`);
  }
  if (!(view.life.spirits >= -1 && view.life.spirits <= 1)) throw new Error(`spirits is ${view.life.spirits}`);
  if (!Number.isFinite(view.now) || !Number.isFinite(view.pokeDir) || !Number.isFinite(view.hour)) throw new Error('a time or direction is not finite');
  expect(view.toolCount).toBe(view.tools.filter((tool) => tool.endedAt === null).length);
}

afterEach(() => vi.restoreAllMocks());

describe('an engine that is hard to break', () => {
  it('ignores what it cannot use, says so, and never throws', () => {
    const problems: string[] = [];
    const s = setup({ onInvalid: (_event, problem) => problems.push(problem) });
    const junk: unknown[] = [
      null,
      undefined,
      'tool_start',
      42,
      {},
      { type: 7 },
      { type: 'not_an_event' },
      { type: 'tool_start' },
      { type: 'tool_start', id: '' },
      { type: 'tool_end', id: null },
      { type: 'subagent_start' },
      { type: 'express', emotion: 'ravenous' },
      { type: 'express' },
      { type: 'pastime', name: 'skydiving' },
      { type: 'pastime', mood: 'furious' },
      { type: 'pastime', feeling: 'ravenous' },
      { type: 'pastime_end' },
      { type: 'life' },
      { type: 'life', set: null },
    ];
    for (const event of junk) expect(() => s.send(event)).not.toThrow();
    expect(problems).toHaveLength(junk.length);
    expect(problems.join('\n')).toMatch(/unknown type "not_an_event"/);
    expect(problems.join('\n')).toMatch(/tool_start needs an id/);
    expect(problems.join('\n')).toMatch(/no pastime called "skydiving"/);
    expect(s.state()).toBe('idle');
    expect(s.engine.explain().ignoredEvents).toBe(junk.length);
    assertSane(s.engine);
  });

  it('survives a reporter that throws', () => {
    const s = setup({
      onInvalid: () => {
        throw new Error('reporter broke');
      },
    });
    expect(() => s.send({ type: 'nope' })).not.toThrow();
  });

  it('does not let junk wake it', () => {
    const s = setup();
    s.send({ type: 'sleep' });
    expect(s.state()).toBe('sleeping');
    s.send({ type: 'not_an_event' });
    s.send({ type: 'life', set: { spirits: 0.5 } });
    expect(s.state()).toBe('sleeping');
  });

  it('accepts a number for an id, and odd values for optional fields', () => {
    const s = setup();
    s.send({ type: 'tool_start', id: 7, kind: 'juggling', prop: 99 });
    const view = s.engine.read();
    expect(view.tools[0]?.id).toBe('7');
    expect(view.toolKind).toBe('other');
    expect(view.toolProp).toBeNull();
    s.send({ type: 'tool_end', id: 7 });
    s.send({ type: 'needs_input', reason: 'because', id: 3 });
    expect(s.engine.getSnapshot().needsReason).toBe('approval');
    s.send({ type: 'input_resolved', id: 3 });
    s.send({ type: 'poke', dir: Number.NaN });
    s.send({ type: 'express', emotion: 'joy', ms: Number.POSITIVE_INFINITY });
    assertSane(s.engine);
  });

  it('never lets time run backwards or go missing', () => {
    let t = 5_000;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    engine.send({ type: 'tool_start', id: 'a' });
    t = 1_000; // The clock jumped back.
    engine.send({ type: 'tool_progress', id: 'a' });
    engine.tick();
    assertSane(engine);
    engine.send({ type: 'activity' }, Number.NaN);
    engine.send({ type: 'activity' }, Number.NEGATIVE_INFINITY);
    engine.tick(Number.NaN);
    assertSane(engine);
    expect(engine.read().now).toBeGreaterThanOrEqual(5_000);
    // A clock that returns nonsense from the start is survivable too.
    const broken = new AvatarEngine({ now: () => Number.NaN, ...AFTERNOON });
    broken.send({ type: 'message_sent' });
    assertSane(broken);
  });

  it('keeps unusable timings out', () => {
    const s = setup({ energyHalfLifeMs: 0, sleepAfterMs: Number.NaN, minHoldMs: -5, maxTools: 0, watchMs: Number.POSITIVE_INFINITY });
    s.send({ type: 'tool_start', id: 'a' });
    s.wait(10);
    assertSane(s.engine);
    s.send({ type: 'turn_done' });
    s.wait(31 * 60_000);
    // The default sleep time still applies.
    expect(s.state()).toBe('sleeping');
    s.engine.setOptions({ sleepAfterMs: -1 });
    assertSane(s.engine);
  });

  it('survives a wall clock that throws or lies', () => {
    const throws = setup({
      wallClock: () => {
        throw new Error('no clock');
      },
    });
    throws.wait(60_000);
    assertSane(throws.engine);
    const lies = setup({ wallClock: () => new Date(Number.NaN) });
    lies.wait(60_000);
    assertSane(lies.engine);
  });

  it('keeps going when a listener throws, and tells the others', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const s = setup();
    let heard = 0;
    s.engine.subscribe(() => {
      throw new Error('listener broke');
    });
    s.engine.subscribe(() => heard++);
    expect(() => s.send({ type: 'message_sent' })).not.toThrow();
    expect(heard).toBeGreaterThan(0);
    expect(errors).toHaveBeenCalled();
    expect(s.state()).toBe('thinking');
  });

  it('handles events sent from inside a listener, in order, without running away', () => {
    const s = setup();
    let next = 0;
    // A listener that answers every change with another tool call.
    s.engine.subscribe(() => s.send({ type: 'tool_start', id: `chain-${next++}` }));
    expect(() => s.send({ type: 'message_sent' })).not.toThrow();
    // It stopped by itself: the number tracked is bounded, so the changes run out.
    expect(s.engine.read().tools.length).toBeLessThanOrEqual(64);
    expect(next).toBeLessThan(2_000);
    assertSane(s.engine);
  });

  it('stops a listener that answers every change with another change', () => {
    const s = setup();
    let calls = 0;
    // Each event changes the snapshot, so each would bring another for ever.
    s.engine.subscribe(() => {
      calls++;
      if (calls < 1_000_000) s.send({ type: s.engine.getSnapshot().powered ? 'power_down' : 'power_up' });
    });
    s.send({ type: 'power_up' });
    expect(calls).toBeLessThanOrEqual(1_002);
    // The next event is handled as usual.
    s.send({ type: 'message_sent' });
    expect(s.state()).toBe('thinking');
    assertSane(s.engine);
  });

  it('lets a listener unsubscribe itself while being told', () => {
    const s = setup();
    let calls = 0;
    const stop = s.engine.subscribe(() => {
      calls++;
      stop();
    });
    s.send({ type: 'message_sent' });
    s.send({ type: 'turn_done' });
    expect(calls).toBe(1);
  });

  it('bounds what it tracks, dropping the oldest', () => {
    const s = setup({ maxTools: 8, maxSubagents: 4 });
    for (let i = 0; i < 5_000; i++) {
      s.send({ type: 'tool_start', id: `t${i}` });
      s.send({ type: 'subagent_start', id: `s${i}` });
    }
    const view = s.engine.read();
    expect(view.tools.length).toBeLessThanOrEqual(8);
    expect(view.subagents.length).toBeLessThanOrEqual(4);
    // The newest survive.
    expect(view.tools.map((tool) => tool.id)).toContain('t4999');
    expect(view.tools.map((tool) => tool.id)).not.toContain('t0');
  });

  it('counts a verdict sent twice once', () => {
    const s = setup();
    s.send({ type: 'message_sent' });
    s.wait(2_000);
    s.send({ type: 'turn_done' });
    s.wait(100);
    s.send({ type: 'turn_done' });
    s.send({ type: 'turn_done' });
    expect(s.engine.getLife().turns).toBe(1);
    // A turn_done with no turn behind it is not something to be pleased about.
    s.wait(5_000);
    const before = s.engine.getLife().spirits;
    s.send({ type: 'turn_done' });
    expect(s.engine.getLife().turns).toBe(1);
    expect(s.engine.getLife().spirits).toBeLessThanOrEqual(before);
  });

  it('explains what it is showing and what is still open', () => {
    const s = setup();
    expect(s.engine.explain().why).toMatch(/no turn is open/);
    s.send({ type: 'message_sent' });
    s.wait(4_000);
    const stuck = s.engine.explain();
    expect(stuck.state).toBe('thinking');
    expect(stuck.why).toMatch(/turn_done, turn_failed or turn_stopped/);
    expect(stuck.turnOpenForMs).toBeGreaterThanOrEqual(4_000);
    s.send({ type: 'tool_start', id: 'build' });
    s.send({ type: 'subagent_start', id: 'helper' });
    s.send({ type: 'needs_input', id: 'approve-1' });
    const busy = s.engine.explain();
    expect(busy.runningTools).toEqual(['build']);
    expect(busy.runningSubagents).toEqual(['helper']);
    expect(busy.pendingRequests).toEqual(['approve-1']);
    expect(busy.lastEvent).toBe('needs_input');
    s.send({ type: 'turn_stopped' });
    expect(s.engine.explain().turnOpenForMs).toBeNull();
  });
});

describe('ten thousand events at random', () => {
  /** A repeatable stream of events: mostly sensible, some out of order, some junk. */
  function stream(seed: number) {
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
    const id = () => `id${Math.floor(random() * 6)}`;
    const makers: (() => unknown)[] = [
      () => ({ type: 'user_typing' }),
      () => ({ type: 'user_active' }),
      () => ({ type: 'message_sent' }),
      () => ({ type: 'thinking_start' }),
      () => ({ type: 'thinking_end' }),
      () => ({ type: 'stream_start' }),
      () => ({ type: 'stream_delta' }),
      () => ({ type: 'stream_end' }),
      () => ({ type: 'activity' }),
      () => ({ type: pick(['turn_done', 'turn_done', 'turn_failed', 'turn_stopped']) }),
      () => ({ type: 'tool_start', id: id(), kind: pick(['read', 'search', 'edit', 'shell', 'web', 'other', 'nonsense']), prop: pick([undefined, 'book', 'none', 'made-up']) }),
      () => ({ type: 'tool_start', id: id() }),
      () => ({ type: 'tool_progress', id: id() }),
      () => ({ type: 'tool_end', id: id(), ok: random() > 0.25 }),
      () => ({ type: 'subagent_start', id: id() }),
      () => ({ type: 'subagent_end', id: id(), ok: random() > 0.2 }),
      () => ({ type: 'needs_input', reason: pick(['approval', 'question', undefined]), id: pick([undefined, id()]) }),
      () => ({ type: 'input_resolved', id: pick([undefined, id()]) }),
      () => ({ type: pick(['compact_start', 'compact_end', 'offline', 'online']) }),
      () => ({ type: 'celebrate' }),
      () => ({ type: 'express', emotion: pick(EMOTIONS), ms: pick([undefined, 500, -1, Number.NaN]) }),
      () => ({ type: 'pastime', name: pick([undefined, ...PASTIMES]) }),
      () => ({ type: pick(['power_up', 'power_down', 'sleep', 'reset']) }),
      () => ({ type: pick(['poke', 'pet', 'flick']), dir: random() * 4 - 2 }),
      () => ({ type: 'life', set: { spirits: random() * 4 - 2, stress: random() * 2, fatigue: random() * 2 } }),
      () => pick([null, {}, { type: 'bogus' }, { type: 'tool_end' }, 'text']),
    ];
    return { random, next: () => pick(makers)() };
  }

  it('leaves the engine sane after every one', () => {
    for (const seed of [3, 71, 2026]) {
      let t = 1_000;
      const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
      const events = stream(seed);
      for (let i = 0; i < 10_000; i++) {
        // Time moves in small steps, with the odd long gap and the odd step back.
        const roll = events.random();
        t += roll < 0.02 ? 400_000 : roll < 0.04 ? -500 : Math.floor(events.random() * 900);
        engine.send(events.next() as AvatarEvent);
        if (i % 7 === 0) engine.tick();
        if (i % 50 === 0) assertSane(engine);
      }
      assertSane(engine);
      // However it got here, ending everything brings it home.
      engine.send({ type: 'reset' });
      engine.send({ type: 'online' });
      t += 5_000;
      engine.tick();
      const end = engine.getSnapshot();
      expect(end.state).toBe('idle');
      expect(end.toolCount).toBe(0);
      expect(end.subagentCount).toBe(0);
      expect(engine.explain().turnOpenForMs).toBeNull();
    }
  });

  it('never gives the renderer something it cannot draw', () => {
    let t = 1_000;
    let seed = 99;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    const animator = new Animator({ random });
    const events = stream(417);
    const check = (frame: Frame): void => {
      for (const sprite of [...frame.held, ...frame.emotes, ...frame.worn, ...frame.backdrop]) {
        for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
          if (!Number.isFinite(value)) throw new Error(`${sprite.kind} has ${value} after ${engine.explain().lastEvent}`);
        }
      }
      for (const text of [frame.bodyPath, frame.mouth.d]) {
        if (/NaN|Infinity/.test(text)) throw new Error(`a path has ${text}`);
      }
      for (const value of [frame.bodyX, frame.bodyY, frame.bodyRot]) {
        if (!Number.isFinite(value)) throw new Error(`the body is at ${value}`);
      }
    };
    for (let i = 0; i < 4_000; i++) {
      engine.send(events.next() as AvatarEvent);
      // A few frames between events.
      for (let frame = 0; frame < 4; frame++) {
        t += 16;
        check(animator.step(engine));
      }
      if (events.random() < 0.01) t += 120_000;
    }
  });
});

/** Every number in a frame finite, every path free of NaN, every list there. */
function assertFinite(frame: Frame, label: string): void {
  const visit = (value: unknown, path: string): void => {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new Error(`${label}: ${path} is ${value}`);
    } else if (typeof value === 'string') {
      if (value.includes('NaN') || value.includes('Infinity')) throw new Error(`${label}: ${path} is "${value.slice(0, 80)}"`);
    } else if (value !== null && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) visit(child, `${path}.${key}`);
    }
  };
  visit(frame, 'frame');
  expect(frame.eyes).toHaveLength(2);
}

function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** An engine and an animator on one fake clock. */
function scene(config: AvatarConfig = resolveConfig(), still = false, engine: EngineOptions = {}) {
  let t = 1_000;
  const e = new AvatarEngine({ now: () => t, ...AFTERNOON, sleepAfterMs: 36_000_000, ...engine });
  const animator = new Animator({ config, still, random: seeded(5) });
  return {
    engine: e,
    animator,
    send: (event: unknown) => e.send(event as AvatarEvent),
    get t() {
      return t;
    },
    set t(value: number) {
      t = value;
    },
    run(ms: number, step = 16, label = 'frame'): Frame {
      let frame = animator.step(e);
      for (let done = 0; done < ms; done += step) {
        t += step;
        frame = animator.step(e);
        assertFinite(frame, label);
      }
      return frame;
    },
  };
}

describe('an engine that keeps going whatever it is fed', () => {
  it('ignores an event whose fields throw when read, and one that throws while handled', () => {
    const problems: string[] = [];
    const s = setup({ onInvalid: (_event, problem) => problems.push(problem) });
    const hostile = {
      get type(): string {
        throw new Error('no type for you');
      },
    };
    expect(() => s.send(hostile)).not.toThrow();
    const set = new Proxy(
      {},
      {
        ownKeys: () => {
          throw new Error('cannot list');
        },
      },
    );
    expect(() => s.send({ type: 'life', set })).not.toThrow();
    expect(problems).toHaveLength(2);
    expect(problems[1]).toMatch(/threw while being handled/);
    // And it carries on as normal.
    s.send({ type: 'message_sent' });
    expect(s.state()).toBe('thinking');
    assertSane(s.engine);
  });

  it('keeps time moving when its clock is set back, instead of freezing until it catches up', () => {
    let t = 10_000_000;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    engine.send({ type: 'celebrate' });
    expect(engine.getSnapshot().reaction).toBe('celebrate');
    // The wall clock behind it is corrected by an hour.
    t -= 3_600_000;
    engine.tick();
    t += 4_000;
    engine.tick();
    // Four seconds have passed for it: the celebration is over.
    expect(engine.getSnapshot().reaction).toBeNull();
    t += 31 * 60_000;
    engine.tick();
    expect(engine.getSnapshot().state).toBe('sleeping');
    assertSane(engine);
  });

  it('means the same moment by a time read from it and handed back, after its clock was set back', () => {
    for (const rewind of [5_000, 30_000, 3_600_000]) {
      let t = 10_000_000;
      const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
      const animator = new Animator({ random: seeded(5) });
      animator.step(engine);
      const before = engine.now();
      t -= rewind;
      // Two seconds of frames, each stepped at the engine's own `now()`.
      for (let i = 0; i < 120; i++) {
        t += 16;
        animator.step(engine);
        engine.send({ type: 'activity' }, engine.now());
      }
      const elapsed = engine.now() - before;
      expect(elapsed).toBeGreaterThan(1_800);
      expect(elapsed).toBeLessThan(2_100);
      assertSane(engine);
    }
  });

  it('does not let a time from another clock freeze it for years', () => {
    let t = 5_000;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    // An epoch timestamp where the clock is performance.now().
    engine.send({ type: 'celebrate' }, 1_790_000_000_000);
    expect(engine.read().now).toBeLessThan(1_000_000);
    t += 4_000;
    engine.tick();
    expect(engine.getSnapshot().reaction).toBeNull();
    assertSane(engine);
  });

  it('takes a time ahead of its clock as now, without moving its time line for good', () => {
    let t = 5_000;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    engine.send({ type: 'celebrate' }, t + 30_000);
    expect(engine.read().now).toBe(5_000);
    t += 600_000;
    engine.tick();
    expect(engine.now()).toBe(t);
    // A little ahead, as two clocks a little apart are, is taken as it is.
    engine.send({ type: 'activity' }, t + 500);
    expect(engine.read().now).toBe(t + 500);
    t += 1_000;
    expect(engine.now()).toBe(t);
    assertSane(engine);
  });

  it('bounds the requests waiting on the user', () => {
    const s = setup();
    s.send({ type: 'message_sent' });
    for (let i = 0; i < 5_000; i++) s.send({ type: 'needs_input', id: `ask-${i}` });
    const pending = s.engine.explain().pendingRequests;
    expect(pending.length).toBeLessThanOrEqual(64);
    expect(pending).toContain('ask-4999');
    // Resolving every one it still knows of frees it.
    for (const id of pending) s.send({ type: 'input_resolved', id });
    // A calmer state takes over once the minimum hold is up.
    s.wait(400);
    expect(s.state()).not.toBe('needs_input');
  });

  it('shrugs off options and listeners that are not what they should be', () => {
    expect(() => new AvatarEngine(null as unknown as EngineOptions)).not.toThrow();
    const clockThrows = new AvatarEngine({
      now: () => {
        throw new Error('no clock');
      },
      ...AFTERNOON,
    });
    expect(() => clockThrows.send({ type: 'message_sent' })).not.toThrow();
    expect(clockThrows.getSnapshot().state).toBe('thinking');
    const s = setup();
    expect(() => s.engine.setOptions(null as unknown as EngineOptions)).not.toThrow();
    expect(() => s.engine.subscribe('not a function' as unknown as () => void)()).not.toThrow();
    expect(() => s.send({ type: 'message_sent' })).not.toThrow();
  });
});

describe('an animator that always has something to draw', () => {
  it('draws from a configuration full of numbers that are not numbers', () => {
    const base = resolveConfig();
    const broken = {
      ...base,
      look: { ...base.look, eyeWidth: Number.NaN, eyeHeight: 'tall', eyeSpacing: Infinity, morph: undefined, shadeDepth: null },
      behavior: { ...base.behavior, motion: Number.NaN, snap: -Infinity, bounce: 'lots', blinkRate: Number.NaN, attention: Number.NaN, boredAfterMs: Number.NaN, needsRepeatEveryMs: Number.NaN },
    } as unknown as AvatarConfig;
    const s = scene(broken);
    s.send({ type: 'message_sent' });
    s.send({ type: 'tool_start', id: 'a', kind: 'edit' });
    s.run(3_000, 16, 'broken config');
    s.send({ type: 'needs_input' });
    s.run(25_000, 48, 'broken config, waiting');
    // A configuration changed to nonsense mid-flight is just as harmless.
    s.animator.setConfig({ ...base, behavior: { ...base.behavior, snap: Number.NaN } });
    s.run(1_000, 16, 'changed mid-flight');
  });

  it('draws with everything switched off, and with everything turned right up', () => {
    const off = resolveConfig('calm', {
      look: { shading: 'flat', highlight: false, shadow: false, blush: false, ripples: false, rings: false, electrons: false, trails: false, morph: 0, activityProps: false, momentProps: false, hands: false, feet: false, mouth: false, eyeReach: 0 },
      behavior: { motion: 0, bounce: 0, fidgets: 0, boredom: false, blinkRate: 0, hover: false, saccades: false, attention: 0, roam: 0, pastimes: false, life: false, dayNight: false, powerUp: false, boredAfterMs: 0, needsFirstWaveMs: 0, needsRepeatFromMs: 0, needsRepeatEveryMs: 0 },
    });
    const up = resolveConfig('playful', {
      look: { morph: 3, shadeDepth: 3, eyeReach: 3, propScale: 3, eyeStyle: 'glow', wearable: 'propeller' },
      behavior: { motion: 4, bounce: 4, snap: 1, fidgets: 10, blinkRate: 10, attention: 3, roam: 10, boredAfterMs: 1 },
    });
    for (const config of [off, up]) {
      const s = scene(config);
      for (const event of ['message_sent', 'thinking_start', 'stream_start', 'celebrate', 'power_up', 'turn_failed', 'sleep'] as const) {
        s.send({ type: event });
        s.run(1_200, 16, `${event} with ${config === off ? 'everything off' : 'everything up'}`);
      }
    }
  });

  it('drops inputs that are not usable numbers', () => {
    const s = scene();
    s.animator.inputs.pointer = { dx: Number.NaN, dy: 3 };
    s.animator.inputs.caret = { dx: Infinity, dy: 0 };
    s.animator.inputs.target = { dx: 1, dy: Number.NaN };
    s.animator.inputs.drag = { x: Number.NaN, y: 0 };
    s.animator.inputs.world = { mode: 'airborne', vx: Number.NaN, vy: 0, facing: 1 };
    s.run(500, 16, 'bad inputs');
    s.send({ type: 'user_typing' });
    s.send({ type: 'needs_input' });
    s.animator.inputs.caret = { dx: Number.NaN, dy: Number.NaN };
    s.run(500, 16, 'bad caret');
  });

  it('copes with being stepped twice at once, not at all for an hour, and backwards', () => {
    const s = scene();
    s.send({ type: 'message_sent' });
    s.send({ type: 'tool_start', id: 'a' });
    const a = s.animator.step(s.engine);
    const b = s.animator.step(s.engine);
    assertFinite(a, 'first of two');
    assertFinite(b, 'second of two');
    s.t += 3_600_000;
    const started = performance.now();
    assertFinite(s.animator.step(s.engine), 'after an hour');
    expect(performance.now() - started).toBeLessThan(200);
    assertFinite(s.animator.step(s.engine, s.t - 50_000), 'asked for the past');
    assertFinite(s.animator.step(s.engine, Number.NaN), 'asked for no time at all');
    s.run(1_000, 16, 'after all that');
  });

  it('hands back the frame it has when asked again from inside its own step', () => {
    const s = scene();
    s.run(100);
    let inner: Frame | null = null;
    // A listener that draws whenever the engine changes, as a still avatar does.
    s.engine.subscribe(() => {
      inner = s.animator.step(s.engine);
    });
    s.t += 16;
    s.send({ type: 'message_sent' });
    expect(inner).not.toBeNull();
    s.t += 400;
    const frame = s.animator.step(s.engine);
    assertFinite(frame, 'outer');
    assertFinite(inner as unknown as Frame, 'inner');
  });

  it('keeps the body and eyes drawn when the flair layer throws, and says so once', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const s = scene();
    const flair = (s.animator as unknown as { flair: { decorate: () => never; pose: () => never } }).flair;
    flair.decorate = () => {
      throw new Error('a pastime with a bug in it');
    };
    flair.pose = () => {
      throw new Error('and in its pose');
    };
    const frame = s.run(500, 16, 'flair broken');
    expect(frame.bodyPath).toMatch(/^M/);
    expect(frame.eyes[0].d).toMatch(/^M/);
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it('springs neither hang on a huge step nor stay broken by a target that is not a number', () => {
    const spring = new Spring(0, 300, 20);
    spring.target = 1;
    const started = performance.now();
    spring.step(1e12);
    expect(performance.now() - started).toBeLessThan(50);
    expect(Number.isFinite(spring.value)).toBe(true);
    spring.target = Number.NaN;
    expect(Number.isFinite(spring.step(0.016))).toBe(true);
    spring.target = 2;
    for (let i = 0; i < 200; i++) spring.step(0.016);
    expect(spring.value).toBeCloseTo(2, 3);
    expect(spring.step(-1)).toBe(spring.value);
    expect(smoothstep(1, 1, 0)).toBe(0);
    expect(smoothstep(1, 1, 1)).toBe(1);
  });

  it('keeps the perch physics on its feet whatever it is given', () => {
    const world = new World({ radius: 22, home: Number.NaN, gravity: -5 });
    world.setLedges([{ id: 'home', left: 0, right: 800, top: 600 }, { id: 'bad', left: Number.NaN, right: 5, top: 1 }, null as unknown as never], 'home', { width: 1000, height: Number.NaN });
    let frame = world.step(0.016);
    world.grab();
    world.dragTo(Number.NaN, 5);
    world.release(Number.NaN, Infinity);
    world.walkBy(Number.NaN);
    for (let i = 0; i < 400; i++) frame = world.step(i % 7 === 0 ? Number.NaN : i % 11 === 0 ? 1e9 : 0.016);
    for (const value of [frame.x, frame.y, frame.vx, frame.vy]) expect(Number.isFinite(value)).toBe(true);
    expect(frame.y).toBe(600);
  });
});

describe('every pastime and feeling, with every option worth trying', () => {
  const variants: [string, AvatarConfig, boolean][] = [
    ['default', resolveConfig(), false],
    ['reduced motion', resolveConfig(), true],
    ['calm', resolveConfig('calm'), false],
    ['playful, glowing, wearing a dish', resolveConfig('playful', { look: { eyeStyle: 'glow', wearable: 'dish', shading: 'soft' } }), false],
    [
      'nothing extra',
      resolveConfig('balanced', {
        look: { activityProps: false, momentProps: false, hands: false, feet: false, mouth: false, rings: false, ripples: false, shading: 'flat' },
        behavior: { emotes: { manga: false, sfx: false, sweat: false, love: false, music: false, celebrate: false, confetti: false, idea: false } },
      }),
      false,
    ],
    ['all the way up', resolveConfig('playful', { look: { morph: 2, propScale: 2, eyeReach: 2 }, behavior: { motion: 2, bounce: 2, snap: 1, attention: 1.5 } }), false],
  ];

  it('never gives the renderer a number it cannot draw', { timeout: 120_000 }, () => {
    for (const [label, config, still] of variants) {
      const s = scene({ ...config, behavior: { ...config.behavior, pastimeEveryMs: 3_600_000 } }, still);
      s.run(500, 48, label);
      for (const name of PASTIMES) {
        // Each version on the default; a different one each time on the rest.
        const versions = label === 'default' ? PASTIME_VERSIONS[name] : [PASTIME_VERSIONS[name][PASTIMES.indexOf(name) % Math.max(1, PASTIME_VERSIONS[name].length)]];
        for (const version of versions) {
          s.send({ type: 'pastime', name, version: version?.name, feeling: EMOTIONS[(PASTIMES.indexOf(name) * 7) % EMOTIONS.length] });
          s.run(PASTIME_MS[name] * 1.1 + 2_500, 48, `${label}: ${name}/${version?.name}`);
        }
      }
      for (const emotion of EMOTIONS) {
        s.send({ type: 'express', emotion });
        s.run(1_500, 48, `${label}: feeling ${emotion}`);
      }
      // And the reactions on top of a state.
      s.send({ type: 'message_sent' });
      s.send({ type: 'tool_start', id: 'x', kind: 'web' });
      s.send({ type: 'power_up' });
      for (const event of ['poke', 'pet', 'flick', 'celebrate', 'turn_failed', 'sleep'] as const) {
        s.send({ type: event });
        s.run(900, 48, `${label}: ${event}`);
      }
    }
  });
});

describe('a renderer configuration nobody meant', () => {
  it('falls back to the defaults for a configuration that is not one', () => {
    const s = scene(null as unknown as AvatarConfig);
    s.run(300, 16, 'null config');
    s.animator.setConfig({ look: null, behavior: undefined } as unknown as AvatarConfig);
    s.run(300, 16, 'empty config');
    expect(DEFAULT_CONFIG.look.eyeWidth).toBeGreaterThan(0);
  });
});
