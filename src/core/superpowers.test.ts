import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarBehavior, type DeepPartial } from './config';
import { AvatarEngine } from './engine';
import { MAX_SPRITE_SHAPES, SPRITES } from './shapes';
import { SUPERPOWERS, SUPERPOWER_NAMES } from './superpowers';
import { SUPERPOWER_PACKS } from './superpowers/index';

function setup(behavior: DeepPartial<AvatarBehavior> = { superpowers: true }, still = false) {
  let t = 0;
  const problems: string[] = [];
  const engine = new AvatarEngine({
    now: () => t,
    wallClock: () => new Date(2026, 0, 15, 14, 0),
    life: { greeted: '2026-01-15' },
    sleepAfterMs: 36_000_000,
    onInvalid: (_event, problem) => problems.push(problem),
  });
  const animator = new Animator({ config: resolveConfig('balanced', { behavior }), still });
  let frame = animator.step(engine);
  const run = (ms: number, each?: (frame: Frame, at: number) => void): Frame => {
    for (let passed = 0; passed < ms; passed += 16) {
      t += 16;
      frame = animator.step(engine);
      each?.(frame, t);
    }
    return frame;
  };
  run(3_000);
  return { engine, animator, run, problems, frame: () => frame };
}

/** Every number and string in a frame, wherever it sits, must be drawable. */
function problemsIn(value: unknown, path = 'frame', found: string[] = []): string[] {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) found.push(`${path} is ${value}`);
  } else if (typeof value === 'string') {
    if (/NaN|undefined|Infinity/.test(value)) found.push(`${path} holds "${value.slice(0, 40)}"`);
  } else if (Array.isArray(value)) {
    value.forEach((entry, index) => problemsIn(entry, `${path}[${index}]`, found));
  } else if (value !== null && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) problemsIn(entry, `${path}.${key}`, found);
  }
  return found;
}

describe('superpowers', () => {
  it('are off unless switched on, and never play by themselves', () => {
    const off = setup({});
    off.engine.send({ type: 'superpower' });
    off.run(2_000, (frame) => expect(frame.superpower).toBeNull());

    const on = setup();
    on.run(60_000, (frame) => expect(frame.superpower).toBeNull());
  });

  it('play the one asked for, from start to finish, and leave the body as it was', () => {
    const s = setup();
    const name = SUPERPOWER_NAMES[0]!;
    s.engine.send({ type: 'superpower', name });
    let seen = 0;
    s.run(SUPERPOWERS[name]!.ms + 1_500, (frame) => {
      if (frame.superpower === name) seen++;
    });
    expect(seen).toBeGreaterThan(SUPERPOWERS[name]!.ms / 16 - 10);
    const after = s.run(1_500);
    expect(after.superpower).toBeNull();
    expect(after.bodyOpacity).toBe(1);
    expect(after.tint).toBeNull();
    expect(after.flash).toBe(0);
    expect(after.backdrop).toHaveLength(0);
    expect(after.bodySx).toBeCloseTo(1, 1);
    expect(after.bodySy).toBeCloseTo(1, 1);
  });

  it('play a different one each time until all have played', () => {
    const s = setup();
    const played: string[] = [];
    for (let round = 0; round < SUPERPOWER_NAMES.length * 2; round++) {
      s.engine.send({ type: 'superpower' });
      let name: string | null = null;
      s.run(400, (frame) => {
        name = frame.superpower ?? name;
      });
      expect(name).not.toBeNull();
      played.push(name!);
      // A new request while one plays starts the next at once.
    }
    const first = played.slice(0, SUPERPOWER_NAMES.length);
    expect(new Set(first).size).toBe(SUPERPOWER_NAMES.length);
    for (let i = 1; i < played.length; i++) {
      if (SUPERPOWER_NAMES.length > 1) expect(played[i], `round ${i}`).not.toBe(played[i - 1]);
    }
  });

  it('play one at random when the name is not one it knows', () => {
    const s = setup();
    s.engine.send({ type: 'superpower', name: 'no-such-move' });
    const frame = s.run(300);
    expect(SUPERPOWER_NAMES).toContain(frame.superpower);
    expect(s.problems).toHaveLength(0);
  });

  it('are refused as events when the name is not text', () => {
    const s = setup();
    s.engine.send({ type: 'superpower', name: 7 } as never);
    expect(s.problems).toHaveLength(1);
    s.run(500, (frame) => expect(frame.superpower).toBeNull());
  });

  it('wake it if it was asleep', () => {
    const s = setup();
    s.engine.send({ type: 'sleep' });
    s.run(1_000);
    expect(s.engine.getSnapshot().state).toBe('sleeping');
    s.engine.send({ type: 'superpower' });
    const frame = s.run(600);
    expect(s.engine.getSnapshot().state).not.toBe('sleeping');
    expect(frame.superpower).not.toBeNull();
  });

  it('give way at once to anything real', () => {
    for (const interrupt of [
      [{ type: 'message_sent' }, { type: 'turn_failed' }],
      [{ type: 'needs_input', reason: 'approval' }],
      [{ type: 'message_sent' }, { type: 'turn_done' }],
    ] as const) {
      const s = setup();
      s.engine.send({ type: 'superpower' });
      s.run(800);
      expect(s.frame().superpower).not.toBeNull();
      for (const event of interrupt) s.engine.send(event);
      const frame = s.run(700);
      expect(frame.superpower, interrupt.map((event) => event.type).join('+')).toBeNull();
      expect(frame.bodyOpacity).toBe(1);
    }
  });

  it('put a pastime away when one is asked for mid-pastime', () => {
    const s = setup({ superpowers: true });
    s.engine.send({ type: 'pastime', name: 'coffee', version: 'good', mood: 'easy', feeling: 'none' });
    s.run(1_500);
    expect(s.frame().pastime).toBe('coffee');
    s.engine.send({ type: 'superpower' });
    const frame = s.run(900);
    expect(frame.superpower).not.toBeNull();
    expect(frame.pastime).toBeNull();
  });

  it('never play with motion reduced', () => {
    const s = setup({ superpowers: true }, true);
    s.engine.send({ type: 'superpower' });
    s.run(1_500, (frame) => expect(frame.superpower).toBeNull());
  });
});

describe('every superpower', () => {
  it('has a name of its own, in plain words, and a sensible length', () => {
    const all = SUPERPOWER_PACKS.flatMap((pack) => Object.keys(pack));
    expect(new Set(all).size).toBe(all.length);
    expect(all).toEqual([...SUPERPOWER_NAMES]);
    for (const name of all) {
      expect(name, name).toMatch(/^[a-z][A-Za-z0-9]+$/);
      expect(SUPERPOWERS[name]!.ms, name).toBeGreaterThanOrEqual(2_400);
      expect(SUPERPOWERS[name]!.ms, name).toBeLessThanOrEqual(7_000);
    }
  });

  it('plays from start to finish with every number drawable and every drawing real', { timeout: 120_000 }, () => {
    for (const name of SUPERPOWER_NAMES) {
      for (const behavior of [{ superpowers: true }, { superpowers: true, emotes: { sfx: false, manga: false, sweat: false, love: false } }]) {
        const s = setup(behavior);
        s.engine.send({ type: 'superpower', name });
        let shown = 0;
        s.run(SUPERPOWERS[name]!.ms + 2_500, (frame) => {
          if (frame.superpower === name) shown++;
          expect(problemsIn(frame), name).toEqual([]);
          for (const sprite of [...frame.backdrop, ...frame.held, ...frame.worn, ...frame.emotes]) {
            if (sprite.kind === 'sfx' || sprite.kind === 'custom') continue;
            const shapes = (SPRITES as Record<string, readonly unknown[]>)[sprite.kind];
            expect(shapes, `${name} draws "${sprite.kind}"`).toBeDefined();
            expect(shapes!.length, `${name}: ${sprite.kind}`).toBeGreaterThan(0);
            expect(shapes!.length, `${name}: ${sprite.kind}`).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
          }
          expect(frame.bodyOpacity, name).toBeGreaterThanOrEqual(0);
          expect(frame.bodyOpacity, name).toBeLessThanOrEqual(1);
        });
        expect(shown, name).toBeGreaterThan(100);
        const after = s.run(800);
        expect(after.superpower, name).toBeNull();
        expect(after.bodyOpacity, name).toBe(1);
        expect(after.tint, name).toBeNull();
      }
    }
  });
});
