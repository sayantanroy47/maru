import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarBehavior, type DeepPartial } from './config';
import { AvatarEngine } from './engine';
import { MAX_SPRITE_SHAPES, SPRITES } from './shapes';
import { SUPERPOWERS, SUPERPOWER_NAMES, beatsAt, stageZoom } from './superpowers';
import { SUPERPOWER_PACKS } from './superpowers/index';
import { REPEAT_DOUBTS } from './repeat';

/** The same "random" numbers every run, so no test depends on luck. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
  const animator = new Animator({ config: resolveConfig('balanced', { behavior }), still, random: seeded(7) });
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
    // No fidgets: a stretch of its own afterwards would look like a body left out of shape.
    const s = setup({ superpowers: true, fidgets: 0 });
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
    expect(after.eyePaint).toBeNull();
    expect(after.flash).toBe(0);
    expect(after.backdrop).toHaveLength(0);
    expect(after.bodySx).toBeCloseTo(1, 1);
    expect(after.bodySy).toBeCloseTo(1, 1);
  });

  it('play a different one each time until all have played', { timeout: 300_000 }, () => {
    const s = setup();
    const played: string[] = [];
    for (let round = 0; round < SUPERPOWER_NAMES.length * 2; round++) {
      s.engine.send({ type: 'superpower' });
      let name: string | null = null;
      s.run(16, (frame) => {
        name = frame.superpower ?? name;
      });
      expect(name).not.toBeNull();
      played.push(name!);
      // Let it play out in full: a request made while one plays waits for it to fade.
      for (let guard = 0; s.frame().superpower !== null && guard < 2_000; guard++) s.run(16);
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

describe('a request made during a move', () => {
  it('waits for the move to fade rather than replacing it on the spot', () => {
    const s = setup({ superpowers: true, fidgets: 0 });
    const first = SUPERPOWER_NAMES[0]!;
    const second = SUPERPOWER_NAMES[1]!;
    s.engine.send({ type: 'superpower', name: first });
    s.run(800);
    expect(s.frame().superpower).toBe(first);
    s.engine.send({ type: 'superpower', name: second });
    expect(s.run(16).superpower).toBe(first);
    let leftAt = -1;
    let elapsed = 0;
    s.run(1_000, (frame) => {
      elapsed += 16;
      if (leftAt < 0 && frame.superpower !== first) leftAt = elapsed;
    });
    expect(leftAt).toBeGreaterThan(0);
    expect(leftAt).toBeLessThan(1_000);
    expect(s.frame().superpower).toBe(second);
  });

  it('glides the camera from one move into the next rather than cutting it', { timeout: 60_000 }, () => {
    const s = setup({ superpowers: true, fidgets: 0 });
    let lastZoom = 1;
    let worst = 0;
    const play = (ms: number): void => {
      s.run(ms, (frame) => {
        const zoom = frame.camera?.zoom ?? 1;
        // Only a move's own hard cut may jump the picture.
        if (!frame.camera?.cut) worst = Math.max(worst, Math.abs(Math.log(zoom / lastZoom)));
        lastZoom = zoom;
      });
    };
    // Neither of these calls `cut()`. The first pushes in, so the hand-over happens with the camera on it.
    s.engine.send({ type: 'superpower', name: 'goldenTransformation' });
    for (let guard = 0; (s.frame().camera?.zoom ?? 1) < 1.1 && guard < 400; guard++) play(16);
    expect(s.frame().camera?.zoom ?? 1).toBeGreaterThan(1.1);
    s.engine.send({ type: 'superpower', name: 'gatheredEnergySphere' });
    for (let guard = 0; s.frame().superpower !== 'gatheredEnergySphere' && guard < 800; guard++) play(16);
    expect(s.frame().superpower).toBe('gatheredEnergySphere');
    play(SUPERPOWERS.gatheredEnergySphere!.ms + 1_500);
    // Measured: the glide moves at most about 0.02 a frame here, while the old instant hand-over snapped back by about 0.1.
    expect(worst).toBeLessThan(0.05);
  });

  it('plays the first of three quick requests and then only the last', () => {
    const s = setup({ superpowers: true, fidgets: 0 });
    const [a, b, c] = [SUPERPOWER_NAMES[2]!, SUPERPOWER_NAMES[3]!, SUPERPOWER_NAMES[4]!];
    const seen: string[] = [];
    const note = (frame: Frame): void => {
      if (frame.superpower !== null && frame.superpower !== seen[seen.length - 1]) seen.push(frame.superpower);
    };
    s.engine.send({ type: 'superpower', name: a });
    s.run(400, note);
    s.engine.send({ type: 'superpower', name: b });
    s.run(16, note);
    s.engine.send({ type: 'superpower', name: c });
    s.run(SUPERPOWERS[a]!.ms + SUPERPOWERS[c]!.ms + 2_000, note);
    expect(seen).toEqual([a, c]);
  });
});

describe('a superpower made longer', () => {
  const def = { title: 'Test Move', ms: 8_000, scriptMs: 5_000, quick: [[0.4, 0.5]] as const, pose: () => {}, stage: () => null };

  it('runs through all its beats, start to finish, never backwards', () => {
    expect(beatsAt(def, 0)).toBe(0);
    expect(beatsAt(def, 8_000)).toBeCloseTo(1, 6);
    let last = 0;
    for (let e = 0; e <= 8_000; e += 16) {
      const q = beatsAt(def, e);
      expect(q).toBeGreaterThanOrEqual(last);
      last = q;
    }
  });

  it('keeps its quick beats at the speed they were written for and slows the rest', () => {
    // The quick stretch is 500 ms of a 5 s script; it still takes 500 ms.
    const startsAt = (0.4 * 5_000 * 7_500) / 4_500;
    expect(beatsAt(def, startsAt)).toBeCloseTo(0.4, 6);
    expect(beatsAt(def, startsAt + 500)).toBeCloseTo(0.5, 6);
    // Outside it, a second of real time covers less of the script than it used to.
    expect(beatsAt(def, 1_000)).toBeLessThan(1_000 / 5_000);
  });

  it('plays evenly when nothing says otherwise', () => {
    expect(beatsAt({ ...def, scriptMs: undefined }, 4_000)).toBeCloseTo(0.5, 6);
    expect(beatsAt({ ...def, quick: [[0, 1]] }, 4_000)).toBeCloseTo(0.5, 6);
  });
});

/** `SUPER_ONLY=nameA,nameB` checks just those: for whoever is building a pack while others are mid-edit. */
const ENV = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
const ONLY = (ENV.SUPER_ONLY ?? '').split(',').map((name: string) => name.trim()).filter(Boolean);
const CHECKED = ONLY.length > 0 ? SUPERPOWER_NAMES.filter((name) => ONLY.includes(name)) : SUPERPOWER_NAMES;

describe('the drawings', () => {
  it('have names no two packs share', () => {
    const packs = import.meta.glob<Record<string, unknown>>('./sprites/*.ts', { eager: true });
    const owner = new Map<string, string>();
    const twice: string[] = [];
    for (const [file, module] of Object.entries(packs)) {
      for (const [exported, value] of Object.entries(module)) {
        if (!exported.startsWith('SPRITES') || value === null || typeof value !== 'object') continue;
        for (const name of Object.keys(value)) {
          if (owner.has(name)) twice.push(`${name}: ${owner.get(name)} and ${file}`);
          else owner.set(name, file);
        }
      }
    }
    expect(twice).toEqual([]);
  });
});

describe('every superpower', () => {
  it('has a name of its own, in plain words, and a sensible length', () => {
    const all = SUPERPOWER_PACKS.flatMap((pack) => Object.keys(pack));
    expect(new Set(all).size).toBe(all.length);
    expect(all).toEqual([...SUPERPOWER_NAMES]);
    for (const name of all) {
      expect(name, name).toMatch(/^[a-z][A-Za-z0-9]+$/);
      expect(SUPERPOWERS[name]!.ms, name).toBeGreaterThanOrEqual(3_000);
      expect(SUPERPOWERS[name]!.ms, name).toBeLessThanOrEqual(10_000);
      const { scriptMs, quick = [] } = SUPERPOWERS[name]!;
      if (scriptMs !== undefined) expect(scriptMs, name).toBeLessThanOrEqual(SUPERPOWERS[name]!.ms);
      let at = 0;
      for (const [from, to] of quick) {
        expect(from, name).toBeGreaterThanOrEqual(at);
        expect(to, name).toBeGreaterThan(from);
        expect(to, name).toBeLessThanOrEqual(1);
        at = to;
      }
    }
  });

  it('plays from start to finish with every number drawable and every drawing real', { timeout: 600_000 }, () => {
    for (const name of CHECKED) {
      for (const behavior of [{ superpowers: true }, { superpowers: true, emotes: { sfx: false, manga: false, sweat: false, love: false } }]) {
        const s = setup(behavior);
        s.engine.send({ type: 'superpower', name });
        let shown = 0;
        let lastZoom = 1;
        let lastRot = 0;
        s.run(SUPERPOWERS[name]!.ms + 2_500, (frame) => {
          if (frame.superpower === name) shown++;
          // The camera glides: no frame jumps the zoom or the lean (a cut reads as a glitch on a small avatar).
          const zoom = frame.camera?.zoom ?? 1;
          const rot = frame.camera?.rot ?? 0;
          // ...unless the move asked for a hard cut on this frame (`kit.cut`).
          if (!frame.camera?.cut) {
            expect(Math.abs(Math.log(zoom / lastZoom)), `${name}: the zoom jumps`).toBeLessThan(0.2);
            expect(Math.abs(rot - lastRot), `${name}: the lean jumps`).toBeLessThan(4);
          }
          lastZoom = zoom;
          lastRot = rot;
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
          if (frame.camera) {
            const { x, y, zoom, rot } = frame.camera;
            expect([x, y, zoom, rot].every(Number.isFinite), `${name}: camera`).toBe(true);
            expect(zoom, `${name}: zoom`).toBeGreaterThanOrEqual(0.25);
            expect(zoom, `${name}: zoom`).toBeLessThanOrEqual(4);
          }
        });
        expect(shown, name).toBeGreaterThan(100);
        const after = s.run(800);
        expect(after.superpower, name).toBeNull();
        expect(after.bodyOpacity, name).toBe(1);
        expect(after.tint, name).toBeNull();
        expect(after.eyePaint, name).toBeNull();
        expect(after.camera, name).toBeNull();
      }
    }
    // Every repeating effect keeps a timer of its own: one that cannot be told apart must be named.
    expect([...REPEAT_DOUBTS].filter((doubt) => CHECKED.some((name) => doubt.startsWith(`superpower ${name}:`)))).toEqual([]);
  });

  it('can direct the camera: pull back, shake, and hand the view back afterwards', () => {
    const s = setup({ superpowers: true, fidgets: 0 });
    s.engine.send({ type: 'superpower', name: 'goldenTransformation' });
    let widest = 1;
    let closest = 1;
    let moved = 0;
    s.run(SUPERPOWERS.goldenTransformation!.ms, (frame) => {
      if (!frame.camera) return;
      widest = Math.min(widest, frame.camera.zoom);
      closest = Math.max(closest, frame.camera.zoom);
      if (Math.abs(frame.camera.x) > 0.3) moved++;
    });
    expect(closest).toBeGreaterThan(1.05);
    expect(widest).toBeLessThan(0.95);
    // The strain and the burst shake the picture sideways.
    expect(moved).toBeGreaterThan(5);
    expect(s.run(1_500).camera).toBeNull();
  });
});

describe('the camera on a small avatar', () => {
  it('keeps close-ups and avatars at or above the framed size as written', () => {
    expect(stageZoom(1.6, 40, 110)).toBe(1.6);
    expect(stageZoom(0.4, 110, 110)).toBe(0.4);
    expect(stageZoom(0.4, 140, 110)).toBe(0.4);
    expect(stageZoom(0.4, 40, 0)).toBe(0.4);
  });

  it('pulls back only as far as the framed picture, never shrinking the avatar', () => {
    // Framed at 110 px with a pull-back to 0.5: the picture is 55 px a body.
    expect(stageZoom(0.5, 80, 110)).toBeCloseTo(55 / 80);
    // At 40 px that would mean zooming in, so it stays at 1.
    expect(stageZoom(0.5, 40, 110)).toBe(1);
    // It never turns a pull-back into a push-in, and grows with the zoom asked for.
    for (const size of [24, 32, 44, 60, 96]) {
      let last = 0;
      for (let zoom = 0.25; zoom < 1; zoom += 0.05) {
        const fitted = stageZoom(zoom, size, 110);
        expect(fitted).toBeGreaterThanOrEqual(zoom);
        expect(fitted).toBeLessThanOrEqual(1);
        expect(fitted).toBeGreaterThanOrEqual(last);
        last = fitted;
      }
    }
  });
});
