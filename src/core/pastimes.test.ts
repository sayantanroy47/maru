import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarBehavior, type AvatarConfig, type DeepPartial } from './config';
import { AvatarEngine, type EngineOptions } from './engine';
import { EMOTIONS, PASTIMES, PASTIME_MOODS, type AvatarEvent, type PastimeName } from './events';
import { PASTIME_MS, PASTIME_VERSIONS } from './pastimes';
import { SPRITES } from './shapes';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

/** Quick pastimes, and nothing else moving, so the tests are short. */
const config = (behavior: DeepPartial<AvatarBehavior> = {}): AvatarConfig =>
  resolveConfig('balanced', {
    behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 20_000, pastimeJitterMs: 5_000, ...behavior },
  });

function setup(using: AvatarConfig = config(), seed = 11, engineOptions: EngineOptions = {}) {
  let t = 1_000;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  // It never falls asleep by itself here: these are about what it does awake.
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...AFTERNOON, ...engineOptions });
  const animator = new Animator({ config: using, random });
  let frame = animator.step(engine);
  const run = (ms: number, each?: (frame: Frame) => void) => {
    for (let elapsed = 0; elapsed < ms; elapsed += 16) {
      t += 16;
      frame = animator.step(engine);
      each?.(frame);
    }
    return frame;
  };
  return {
    animator,
    engine,
    send: (event: AvatarEvent) => engine.send(event),
    run,
    /** Run and list each pastime as it starts. */
    watch(ms: number, during?: (at: number) => void): string[] {
      const started: string[] = [];
      let previous: string | null = frame.pastime;
      let at = 0;
      run(ms, (now) => {
        at += 16;
        during?.(at);
        if (now.pastime && now.pastime !== previous) started.push(now.pastime);
        previous = now.pastime;
      });
      return started;
    },
  };
}

/** Check every number in a frame's sprites, and that each has something to draw. */
const assertDrawable = (frame: Frame, label: string): void => {
  for (const sprite of [...frame.held, ...frame.emotes, ...frame.worn, ...frame.backdrop]) {
    for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
      if (!Number.isFinite(value)) throw new Error(`${label}: ${sprite.kind} has ${value}`);
    }
    if (sprite.kind !== 'sfx' && sprite.kind !== 'custom' && SPRITES[sprite.kind].length === 0) {
      throw new Error(`${label}: nothing to draw for ${sprite.kind}`);
    }
  }
  if (/NaN/.test(frame.mouth.d) || /NaN/.test(frame.bodyPath)) throw new Error(`${label}: NaN in a path`);
};

describe('pastimes', () => {
  it('plays one by itself once the wait is up, while idle', () => {
    const scene = setup();
    // Nothing for the first few seconds: the wait has not passed.
    expect(scene.watch(5_000)).toEqual([]);
    expect(scene.watch(40_000).length).toBeGreaterThan(0);
  });

  it('never plays the same one twice running, and gets round to many', () => {
    const scene = setup();
    const played = scene.watch(20 * 60_000);
    expect(played.length).toBeGreaterThan(20);
    played.forEach((name, index) => {
      if (index > 0) expect(name).not.toBe(played[index - 1]);
    });
    expect(new Set(played).size).toBeGreaterThanOrEqual(9);
  });

  it('waits the configured time between two', () => {
    const scene = setup(config({ pastimeEveryMs: 60_000, pastimeJitterMs: 0 }));
    const starts: number[] = [];
    let previous: string | null = null;
    let at = 0;
    scene.run(4 * 60_000, (frame) => {
      at += 16;
      if (frame.pastime && frame.pastime !== previous) starts.push(at);
      previous = frame.pastime;
    });
    expect(starts.length).toBeGreaterThanOrEqual(2);
    // From the end of one to the start of the next is at least the wait.
    expect((starts[1] ?? 0) - (starts[0] ?? 0)).toBeGreaterThan(60_000);
  });

  it('leaves it alone while it works and events are arriving', () => {
    const scene = setup();
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    const played = scene.watch(90_000, (at) => {
      if (at % 208 === 0) scene.send({ type: 'tool_progress', id: 'a' });
    });
    expect(played).toEqual([]);
  });

  it('takes a break while waiting on work that has gone quiet, and puts its work down for it', () => {
    const scene = setup();
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    let withWrench = 0;
    let breaks = 0;
    scene.run(90_000, (frame) => {
      if (!frame.pastime) return;
      breaks++;
      if (frame.held.some((sprite) => sprite.kind === 'wrench' && sprite.scale > 0.5)) withWrench++;
    });
    expect(breaks).toBeGreaterThan(100);
    // The wrench is on its way out for the first moments only.
    expect(withWrench).toBeLessThan(30);
  });

  it('goes back to work the moment output arrives', () => {
    const scene = setup();
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    let frame = scene.run(1_000);
    for (let i = 0; i < 6_000 && !frame.pastime; i++) frame = scene.run(16);
    expect(frame.pastime).not.toBeNull();
    scene.run(1_500);
    scene.send({ type: 'tool_progress', id: 'a' });
    expect(scene.run(700).pastime).toBeNull();
  });

  it('plays one asked for at the very start of its clock', () => {
    let t = 0;
    const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...AFTERNOON });
    const animator = new Animator({ config: config(), random: () => 0.5 });
    animator.step(engine);
    engine.send({ type: 'pastime', name: 'coffee' });
    let frame = animator.step(engine);
    for (let elapsed = 0; elapsed < 2_000; elapsed += 16) {
      t += 16;
      frame = animator.step(engine);
    }
    expect(frame.pastime).toBe('coffee');
  });

  it('puts it away the moment a turn starts', () => {
    const scene = setup();
    scene.send({ type: 'pastime', name: 'coffee' });
    expect(scene.run(2_000).pastime).toBe('coffee');
    scene.send({ type: 'message_sent' });
    const frame = scene.run(700);
    expect(frame.pastime).toBeNull();
    expect(frame.held.map((sprite) => sprite.kind)).not.toContain('mug');
  });

  it('plays the one asked for, waking up for it', () => {
    const scene = setup();
    scene.send({ type: 'sleep' });
    scene.run(3_000);
    scene.send({ type: 'pastime', name: 'gum' });
    expect(scene.watch(4_000)).toEqual(['gum']);
  });

  it('ignores a request while it is busy', () => {
    const scene = setup();
    scene.send({ type: 'thinking_start' });
    scene.send({ type: 'pastime', name: 'coffee' });
    expect(scene.watch(6_000)).toEqual([]);
  });

  it('can be switched off, and is off when calm', () => {
    expect(setup(config({ pastimes: false })).watch(120_000)).toEqual([]);
    expect(setup(resolveConfig('calm', { behavior: { pastimeEveryMs: 20_000 } })).watch(120_000)).toEqual([]);
  });

  it('only picks from the ones switched on', () => {
    const only = Object.fromEntries(PASTIMES.map((name) => [name, name === 'coffee' || name === 'comic']));
    const played = setup(config({ pastimeKinds: only })).watch(5 * 60_000);
    expect(played.length).toBeGreaterThan(3);
    expect(new Set(played)).toEqual(new Set(['coffee', 'comic']));
  });

  it('never plays when motion is reduced', () => {
    const scene = setup();
    scene.animator.still = true;
    scene.send({ type: 'pastime', name: 'coffee' });
    expect(scene.watch(120_000)).toEqual([]);
  });

  it('keeps every pastime drawable from start to finish, in both of its endings', () => {
    for (const name of PASTIMES as readonly PastimeName[]) {
      for (const seed of [11, 4242]) {
        const scene = setup(config(), seed);
        // Plainly: no mood, no feeling at the end, so its length is known.
        scene.send({ type: 'pastime', name, mood: 'easy', feeling: 'none' });
        let seen = 0;
        scene.run(PASTIME_MS[name] + 1_500, (frame) => {
          if (frame.pastime === name) seen++;
          assertDrawable(frame, name);
        });
        // It ran for most of its length, then stopped by itself.
        expect(seen * 16, name).toBeGreaterThan(PASTIME_MS[name] * 0.9);
        expect(scene.run(600).pastime, name).toBeNull();
      }
    }
  });
});

describe('pastimes mixed with feelings', () => {
  it('gives every pastime at least two versions, each ending on real feelings', () => {
    for (const name of PASTIMES) {
      const versions = PASTIME_VERSIONS[name];
      expect(versions.length, name).toBeGreaterThanOrEqual(2);
      expect(new Set(versions.map((entry) => entry.name)).size, name).toBe(versions.length);
      for (const version of versions) {
        expect(version.feelings.length, `${name}/${version.name}`).toBeGreaterThan(0);
        for (const feeling of version.feelings) expect(EMOTIONS).toContain(feeling);
      }
    }
  });

  it('plays in the mood asked for, at that mood\'s pace, and ends on the feeling asked for', () => {
    const scene = setup();
    scene.send({ type: 'pastime', name: 'coffee', mood: 'sleepy', feeling: 'joy' });
    let playing = 0;
    let feeling = 0;
    let mugWhileFeeling = 0;
    const moods = new Set<string>();
    scene.run(PASTIME_MS.coffee * 1.3 + 4_000, (frame) => {
      if (frame.pastime !== 'coffee') return;
      if (frame.pastimeMood) moods.add(frame.pastimeMood);
      if (frame.pastimeFeeling === 'joy') {
        feeling++;
        if (frame.held.some((sprite) => sprite.kind === 'mug' && sprite.scale > 0.4)) mugWhileFeeling++;
      } else {
        expect(frame.pastimeFeeling).toBeNull();
        playing++;
      }
    });
    expect([...moods]).toEqual(['sleepy']);
    // Sleepy runs slow.
    expect(playing * 16).toBeGreaterThan(PASTIME_MS.coffee * 1.2);
    // Then about two seconds of joy, with the mug put away.
    expect(feeling * 16).toBeGreaterThan(1_500);
    expect(feeling * 16).toBeLessThan(2_400);
    expect(mugWhileFeeling).toBeLessThan(12);
    expect(scene.run(500).pastime).toBeNull();
  });

  it('runs faster when hyper than when sleepy', () => {
    const length = (mood: 'hyper' | 'sleepy') => {
      const scene = setup();
      scene.send({ type: 'pastime', name: 'cookie', mood, feeling: 'none' });
      let frames = 0;
      scene.run(20_000, (frame) => {
        if (frame.pastime) frames++;
      });
      return frames * 16;
    };
    expect(length('sleepy')).toBeGreaterThan(length('hyper') * 1.5);
  });

  it('varies by itself: different moods, and endings that fit the pastime', () => {
    const scene = setup();
    const moods = new Set<string>();
    const combos = new Set<string>();
    let withFeeling = 0;
    let runs = 0;
    let previous: string | null = null;
    let feltThisRun = false;
    scene.run(40 * 60_000, (frame) => {
      if (frame.pastime && frame.pastime !== previous) {
        runs++;
        feltThisRun = false;
      }
      previous = frame.pastime;
      if (!frame.pastime) return;
      if (frame.pastimeMood) moods.add(frame.pastimeMood);
      if (frame.pastimeFeeling) {
        const name = frame.pastime as PastimeName;
        const fitting = PASTIME_VERSIONS[name].flatMap((entry) => entry.feelings);
        expect(fitting, name).toContain(frame.pastimeFeeling);
        combos.add(`${name}/${frame.pastimeMood}/${frame.pastimeFeeling}`);
        if (!feltThisRun) withFeeling++;
        feltThisRun = true;
      }
    });
    expect(runs).toBeGreaterThan(40);
    expect(moods.size).toBe(PASTIME_MOODS.length);
    // Every run that finishes ends on a feeling.
    expect(withFeeling).toBeGreaterThan(runs * 0.9);
    expect(combos.size).toBeGreaterThan(20);
  });

  it('plays them plainly when feelings are switched off', () => {
    const scene = setup(config({ pastimeFeelings: false }));
    const moods = new Set<string>();
    let felt = 0;
    scene.run(10 * 60_000, (frame) => {
      if (frame.pastimeMood) moods.add(frame.pastimeMood);
      if (frame.pastimeFeeling) felt++;
    });
    expect([...moods]).toEqual(['easy']);
    expect(felt).toBe(0);
  });

  it('skips the feeling when the pastime is cut short', () => {
    const scene = setup();
    scene.send({ type: 'pastime', name: 'game', mood: 'easy', feeling: 'proud' });
    scene.run(3_000);
    scene.send({ type: 'message_sent' });
    let felt = 0;
    scene.run(6_000, (frame) => {
      if (frame.pastimeFeeling) felt++;
    });
    expect(felt).toBe(0);
  });

  it('drops the feeling the moment a turn starts', () => {
    const scene = setup();
    scene.send({ type: 'pastime', name: 'sneeze', mood: 'easy', feeling: 'embarrassed' });
    let frame = scene.run(PASTIME_MS.sneeze + 400);
    expect(frame.pastimeFeeling).toBe('embarrassed');
    scene.send({ type: 'message_sent' });
    frame = scene.run(100);
    expect(frame.pastimeFeeling).toBeNull();
    expect(frame.pastime).toBeNull();
  });

  it('stays drawable in every mood, through the feeling at the end', () => {
    for (const name of PASTIMES as readonly PastimeName[]) {
      PASTIME_MOODS.forEach((mood, index) => {
        const endings = PASTIME_VERSIONS[name].flatMap((entry) => entry.feelings);
        const feeling = endings[index % endings.length] ?? 'joy';
        const scene = setup(config(), 7 + index);
        scene.send({ type: 'pastime', name, mood, feeling });
        let felt = 0;
        scene.run(PASTIME_MS[name] * 1.3 + 3_000, (frame) => {
          assertDrawable(frame, `${name}/${mood}/${feeling}`);
          if (frame.pastimeFeeling === feeling) felt++;
        });
        expect(felt, `${name}/${mood}/${feeling}`).toBeGreaterThan(60);
      });
    }
  });
});

describe('pastimes while it naps', () => {
  // A short sleep timer and a long gap, so it naps between pastimes.
  const napping = (behavior: Partial<AvatarConfig['behavior']> = {}) =>
    setup(config({ pastimeEveryMs: 300_000, pastimeJitterMs: 0, ...behavior }), 11, { sleepAfterMs: 60_000 });

  it('wakes a minute before one is due, plays it, and naps again later', { timeout: 120_000 }, () => {
    const s = napping();
    let asleep = 0;
    let frames = 0;
    let wokeAt: number | null = null;
    const leads: number[] = [];
    let wasAsleep = false;
    let previous: string | null = null;
    let at = 0;
    s.run(30 * 60_000, (frame) => {
      at += 16;
      frames++;
      const sleeping = s.engine.getSnapshot().state === 'sleeping';
      if (sleeping) asleep++;
      if (wasAsleep && !sleeping) wokeAt = at;
      wasAsleep = sleeping;
      if (frame.pastime && frame.pastime !== previous && wokeAt !== null) {
        leads.push(at - wokeAt);
        wokeAt = null;
      }
      previous = frame.pastime;
    });
    // Several times in half an hour it woke itself, about a minute ahead.
    expect(leads.length).toBeGreaterThanOrEqual(3);
    for (const lead of leads) {
      expect(lead).toBeGreaterThan(50_000);
      expect(lead).toBeLessThan(75_000);
    }
    // And slept in between.
    expect(asleep / frames).toBeGreaterThan(0.3);
  });

  it('sleeps on once nobody has been about for longer than pastimeWakeMs', { timeout: 120_000 }, () => {
    const s = napping({ pastimeWakeMs: 12 * 60_000 });
    const early = s.watch(12 * 60_000);
    const late = s.watch(20 * 60_000);
    expect(early.length).toBeGreaterThan(0);
    expect(late).toEqual([]);
    expect(s.engine.getSnapshot().state).toBe('sleeping');
  });

  it('never wakes for one with pastimeWakeMs 0', { timeout: 120_000 }, () => {
    const s = napping({ pastimeWakeMs: 0 });
    s.run(200_000);
    expect(s.engine.getSnapshot().state).toBe('sleeping');
    expect(s.watch(15 * 60_000)).toEqual([]);
  });

  it('does not wake against a sleep request', { timeout: 120_000 }, () => {
    const s = napping();
    s.send({ type: 'sleep' });
    expect(s.watch(15 * 60_000)).toEqual([]);
    expect(s.engine.getSnapshot().state).toBe('sleeping');
  });
});
