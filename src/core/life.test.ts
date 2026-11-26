import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarBehavior, type AvatarConfig, type DeepPartial } from './config';
import { AvatarEngine, type EngineOptions } from './engine';
import { PASTIMES, type AvatarEvent, type PastimeName } from './events';
import { PASTIME_LEANINGS, PASTIME_VERSIONS } from './pastimes';
import { NEUTRAL_LIFE, ageStoredLife, dayPart, lifeMood, passTime, sanitizeLife, type AvatarLife } from './life';

const DAY = '2026-01-15';
const at = (hour: number, minute = 0) => () => new Date(2026, 0, 15, hour, minute);

function engineAt(hour: number, options: EngineOptions = {}) {
  let t = 1_000;
  const engine = new AvatarEngine({ now: () => t, wallClock: at(hour), life: { greeted: DAY }, ...options });
  return {
    engine,
    send: (event: AvatarEvent) => engine.send(event),
    wait(ms: number, stepMs = 1_000) {
      for (let elapsed = 0; elapsed < ms; elapsed += stepMs) {
        t += stepMs;
        engine.tick();
      }
    },
    life: () => engine.getLife(),
    advance(ms: number) {
      t += ms;
    },
    now: () => t,
  };
}

/** A whole turn: sent, worked on for `ms`, finished one way or the other. */
function turn(s: ReturnType<typeof engineAt>, ms: number, ending: 'turn_done' | 'turn_failed') {
  s.send({ type: 'message_sent' });
  for (let elapsed = 0; elapsed < ms; elapsed += 1_000) {
    s.send({ type: 'activity' });
    s.wait(1_000);
  }
  s.send({ type: ending });
}

describe('its inner life', () => {
  it('starts mildly cheerful, calm and fresh', () => {
    const { spirits, stress, fatigue } = engineAt(14).life();
    expect(spirits).toBeCloseTo(0.1, 2);
    expect(stress).toBe(0);
    expect(fatigue).toBe(0);
    expect(engineAt(14).engine.getSnapshot().mood).toBe('content');
  });

  it('is lifted by turns that finish, and ends up happy', () => {
    const s = engineAt(14);
    for (let i = 0; i < 8; i++) turn(s, 5_000, 'turn_done');
    expect(s.life().spirits).toBeGreaterThan(0.5);
    expect(s.life().turns).toBe(8);
    expect(s.engine.getSnapshot().mood).toBe('happy');
  });

  it('is wound up by failures, and says so', () => {
    const s = engineAt(14);
    let moods = 0;
    s.engine.subscribe(() => moods++);
    for (let i = 0; i < 3; i++) turn(s, 5_000, 'turn_failed');
    expect(s.life().stress).toBeGreaterThan(0.55);
    expect(s.life().spirits).toBeLessThan(-0.2);
    expect(s.engine.getSnapshot().mood).toBe('stressed');
    expect(moods).toBeGreaterThan(0);
  });

  it('is frayed by failing tools, a little each time', () => {
    const s = engineAt(14);
    s.send({ type: 'message_sent' });
    for (let i = 0; i < 6; i++) {
      s.send({ type: 'tool_start', id: `t${i}` });
      s.wait(1_000);
      s.send({ type: 'tool_end', id: `t${i}`, ok: false });
    }
    expect(s.life().stress).toBeGreaterThan(0.25);
    expect(s.life().stress).toBeLessThan(0.55);
  });

  it('calms down with rest, faster asleep', () => {
    const wound = { stress: 0.9, spirits: -0.6, greeted: DAY };
    const awake = engineAt(14, { life: wound, sleepAfterMs: 36_000_000 });
    const asleep = engineAt(14, { life: wound });
    awake.wait(10 * 60_000);
    asleep.send({ type: 'sleep' });
    asleep.wait(10 * 60_000);
    expect(awake.life().stress).toBeLessThan(0.6);
    expect(asleep.life().stress).toBeLessThan(awake.life().stress * 0.5);
    // Spirits drift back toward mildly cheerful either way.
    expect(awake.life().spirits).toBeGreaterThan(-0.55);
  });

  it('tires with long work and recovers with rest', () => {
    const s = engineAt(14);
    turn(s, 70 * 60_000, 'turn_done');
    const worked = s.life().fatigue;
    expect(worked).toBeGreaterThan(0.55);
    expect(s.engine.getSnapshot().mood).toBe('tired');
    s.send({ type: 'sleep' });
    s.wait(10 * 60_000);
    expect(s.life().fatigue).toBeLessThan(worked * 0.2);
  });

  it('nods off sooner when worn out', () => {
    const fresh = engineAt(14, { sleepAfterMs: 90_000 });
    const tired = engineAt(14, { sleepAfterMs: 90_000, life: { fatigue: 1, greeted: DAY } });
    fresh.wait(60_000);
    tired.wait(60_000);
    expect(fresh.engine.getSnapshot().state).toBe('idle');
    expect(tired.engine.getSnapshot().state).toBe('sleeping');
  });

  it('is frayed by being kept waiting, up to a point', () => {
    const s = engineAt(14);
    s.send({ type: 'message_sent' });
    s.send({ type: 'needs_input', reason: 'approval' });
    s.wait(10 * 60_000);
    expect(s.life().stress).toBeGreaterThan(0.2);
    s.wait(60 * 60_000);
    expect(s.life().stress).toBeLessThanOrEqual(0.6);
  });

  it('is soothed by attention and delighted by a real milestone', () => {
    const s = engineAt(14, { life: { stress: 0.8, spirits: -0.5, greeted: DAY }, sleepAfterMs: 36_000_000 });
    for (let i = 0; i < 10; i++) {
      s.send({ type: 'pet' });
      s.wait(1_000);
    }
    expect(s.life().stress).toBeLessThan(0.5);
    s.send({ type: 'celebrate' });
    expect(s.life().spirits).toBeGreaterThan(0);
    expect(s.life().stress).toBeLessThan(0.3);
  });

  it('is changed by what a pastime did for it', () => {
    const s = engineAt(14, { life: { fatigue: 0.8, stress: 0.8, greeted: DAY }, sleepAfterMs: 36_000_000 });
    s.send({ type: 'pastime_end', name: 'coffee', good: true });
    expect(s.life().fatigue).toBeLessThan(0.6);
    s.send({ type: 'pastime_end', name: 'meditate', good: true });
    expect(s.life().stress).toBeLessThan(0.56);
    // One that went badly lowers its spirits a touch.
    const before = s.life().spirits;
    s.send({ type: 'pastime_end', name: 'juggle', good: false });
    expect(s.life().spirits).toBeLessThan(before);
  });

  it('can be saved and brought back', () => {
    const first = engineAt(14);
    for (let i = 0; i < 5; i++) turn(first, 5_000, 'turn_done');
    const saved = JSON.parse(JSON.stringify(first.engine.getLife())) as AvatarLife;
    const second = engineAt(14, { life: saved });
    expect(second.life()).toEqual(saved);
    // Whatever comes back from storage is made whole and kept in range.
    expect(sanitizeLife({ spirits: 9, stress: -4, fatigue: 'lots', turns: -3.5 })).toEqual({ spirits: 1, stress: 0, fatigue: 0, turns: 0, greeted: null });
    expect(sanitizeLife('garbage').spirits).toBeCloseTo(0.1, 2);
    // The greeting is stored as a local date, so only that shape survives a round trip.
    expect(sanitizeLife({ greeted: '2026-01-15' }).greeted).toBe('2026-01-15');
    expect(sanitizeLife({ greeted: 'yesterday' }).greeted).toBe(NEUTRAL_LIFE.greeted);
    expect(sanitizeLife({ greeted: '2026-1-5' }, { ...NEUTRAL_LIFE, greeted: '2026-01-14' }).greeted).toBe('2026-01-14');
    second.send({ type: 'life', set: { stress: 7 } });
    expect(second.life().stress).toBe(1);
  });

  it('names its mood and the time of day', () => {
    expect(lifeMood({ spirits: 0.8, stress: 0.1, fatigue: 0.1, turns: 0, greeted: null })).toBe('happy');
    expect(lifeMood({ spirits: 0.8, stress: 0.7, fatigue: 0.9, turns: 0, greeted: null })).toBe('stressed');
    expect(lifeMood({ spirits: 0, stress: 0.1, fatigue: 0.7, turns: 0, greeted: null })).toBe('tired');
    expect(lifeMood({ spirits: -0.5, stress: 0.1, fatigue: 0.1, turns: 0, greeted: null })).toBe('glum');
    expect([4, 5, 10.9, 11, 16.9, 17, 21.9, 22, 0].map(dayPart)).toEqual([
      'night', 'morning', 'morning', 'day', 'day', 'evening', 'evening', 'night', 'night',
    ]);
    expect(engineAt(8, {}).engine.read().hour).toBe(8);
    expect(engineAt(8, {}).engine.read().day).toBe(DAY);
  });
});

// ── what the renderer makes of it ───────────────────────────────────────────

const quick = (behavior: DeepPartial<AvatarBehavior> = {}): AvatarConfig =>
  resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 6_000, pastimeJitterMs: 2_000, ...behavior } });

function scene(hour: number, config: AvatarConfig, life: Partial<AvatarLife> = {}, seed = 11) {
  let t = 1_000;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, wallClock: at(hour), sleepAfterMs: 36_000_000, life: { greeted: DAY, ...life } });
  const animator = new Animator({ config, random });
  let frame = animator.step(engine);
  const run = (ms: number, each?: (frame: Frame) => void, stepMs = 16) => {
    for (let elapsed = 0; elapsed < ms; elapsed += stepMs) {
      t += stepMs;
      frame = animator.step(engine);
      each?.(frame);
    }
    return frame;
  };
  return {
    engine,
    send: (event: AvatarEvent) => engine.send(event),
    run,
    /** Run and count how often each pastime starts; `keep` is sent every ten seconds to hold a state of mind. */
    tally(ms: number, keep?: AvatarEvent): Map<string, number> {
      const counts = new Map<string, number>();
      let previous: string | null = null;
      let since = 0;
      // Coarse frames: this counts what plays, it does not look at it.
      run(
        ms,
        (now) => {
          since += 48;
          if (keep && since >= 10_000) {
            since = 0;
            engine.send(keep);
          }
          if (now.pastime && now.pastime !== previous) counts.set(now.pastime, (counts.get(now.pastime) ?? 0) + 1);
          previous = now.pastime;
        },
        48,
      );
      return counts;
    },
  };
}

/** The share `count` pastimes would have if all were equally likely. */
const even = (count: number): number => count / PASTIMES.length;

const share = (counts: Map<string, number>, names: readonly string[]): number => {
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  return names.reduce((sum, name) => sum + (counts.get(name) ?? 0), 0) / Math.max(1, total);
};

describe('a life that shows', () => {
  it('reaches for different pastimes by day and by night', { timeout: 120_000 }, () => {
    const noon = scene(13, quick()).tally(40 * 60_000);
    const night = scene(23, quick()).tally(40 * 60_000);
    // No stargazing at lunchtime; plenty at night.
    expect(noon.get('stargaze') ?? 0).toBe(0);
    expect(night.get('stargaze') ?? 0).toBeGreaterThan(3);
    expect(share(noon, ['noodles', 'butterfly', 'plane', 'plant'])).toBeGreaterThan(share(night, ['noodles', 'butterfly', 'plane', 'plant']));
    // In the morning: coffee, a stretch, teeth.
    const morning = scene(8, quick()).tally(40 * 60_000);
    // Well over the share three pastimes would get if every one were as likely as the next.
    expect(share(morning, ['coffee', 'stretch', 'teeth'])).toBeGreaterThan(2 * even(3));
    expect(share(morning, ['coffee', 'stretch', 'teeth'])).toBeGreaterThan(share(noon, ['coffee', 'stretch', 'teeth']) * 1.5);
  });

  it('reaches for what it needs: calm when stressed, coffee when worn out, fun when happy', { timeout: 120_000 }, () => {
    // Whatever leans strongly toward a state of mind, however many pastimes there are.
    const suited = (mood: 'stressed' | 'tired' | 'happy'): PastimeName[] => PASTIMES.filter((name) => (PASTIME_LEANINGS[name][mood] ?? 1) >= 2);
    const content = scene(14, quick()).tally(40 * 60_000, { type: 'life', set: { stress: 0, spirits: 0.1, fatigue: 0 } });

    const calmers = suited('stressed');
    expect(calmers).toEqual(expect.arrayContaining(['meditate', 'squeeze', 'workout']));
    const stressed = scene(14, quick()).tally(40 * 60_000, { type: 'life', set: { stress: 0.9, spirits: -0.2, fatigue: 0 } });
    expect(share(stressed, calmers)).toBeGreaterThan(2 * even(calmers.length));
    expect(share(stressed, calmers)).toBeGreaterThan(share(content, calmers) * 2);

    const rest = suited('tired');
    expect(rest).toEqual(expect.arrayContaining(['coffee', 'doze', 'stretch']));
    const tired = scene(14, quick()).tally(40 * 60_000, { type: 'life', set: { stress: 0, spirits: 0.1, fatigue: 0.9 } });
    expect(share(tired, rest)).toBeGreaterThan(share(content, rest) * 1.8);

    const fun = suited('happy');
    expect(fun).toEqual(expect.arrayContaining(['dance', 'juggle', 'selfie', 'bubbles']));
    const happy = scene(14, quick()).tally(40 * 60_000, { type: 'life', set: { stress: 0, spirits: 0.9, fatigue: 0 } });
    expect(share(happy, fun)).toBeGreaterThan(share(content, fun) * 1.2);
  });

  it('has more go wrong when it is wound up, and more go right when it is happy', { timeout: 120_000 }, () => {
    const outcomes = (set: Partial<AvatarLife>) => {
      const s = scene(14, quick());
      let good = 0;
      let bad = 0;
      let previous: string | null = null;
      let since = 0;
      s.run(40 * 60_000, (frame) => {
        since += 48;
        if (since >= 10_000) {
          since = 0;
          s.send({ type: 'life', set });
        }
        if (frame.pastime && frame.pastime !== previous && frame.pastimeVersion) {
          // The first version of each pastime is the one where things go well.
          if (PASTIME_VERSIONS[frame.pastime as PastimeName]?.[0]?.name === frame.pastimeVersion) good++;
          else bad++;
        }
        previous = frame.pastime;
      }, 48);
      return good / Math.max(1, good + bad);
    };
    expect(outcomes({ spirits: 0.9, stress: 0, fatigue: 0 })).toBeGreaterThan(outcomes({ spirits: -0.8, stress: 0.9, fatigue: 0 }) + 0.12);
  });

  it('plays the same either way with its inner life switched off', { timeout: 120_000 }, () => {
    const calmers = ['meditate', 'squeeze', 'workout', 'tea'];
    const off = quick({ life: false });
    const stressed = scene(14, off).tally(40 * 60_000, { type: 'life', set: { stress: 0.9, spirits: -0.5, fatigue: 0 } });
    const content = scene(14, off).tally(40 * 60_000, { type: 'life', set: { stress: 0, spirits: 0.1, fatigue: 0 } });
    expect(Math.abs(share(stressed, calmers) - share(content, calmers))).toBeLessThan(0.12);
  });

  it('says hello once a day, in a way that fits the hour', () => {
    const s = scene(8, quick({ pastimeEveryMs: 3_600_000 }), { greeted: '2026-01-14' });
    const seen: string[] = [];
    let waved = 0;
    s.run(40_000, (frame) => {
      if (frame.pastime && seen[seen.length - 1] !== frame.pastime) seen.push(frame.pastime);
      if (frame.pastimeFeeling === 'greet') waved++;
    });
    // Within seconds, not after the usual long wait: something for the morning, ending with a wave.
    expect(seen).toHaveLength(1);
    expect(['coffee', 'stretch', 'teeth']).toContain(seen[0]);
    expect(waved).toBeGreaterThan(60);
    expect(s.engine.getLife().greeted).toBe(DAY);
    // And not again today.
    seen.length = 0;
    s.run(60_000, (frame) => {
      if (frame.pastime) seen.push(frame.pastime);
    });
    expect(seen).toHaveLength(0);
  });

  it('does not say hello with day and night switched off', () => {
    const s = scene(8, quick({ pastimeEveryMs: 3_600_000, dayNight: false }), { greeted: '2026-01-14' });
    let played = 0;
    s.run(40_000, (frame) => {
      if (frame.pastime) played++;
    });
    expect(played).toBe(0);
  });

  it('sleeps under a moon at night, and only at night', () => {
    const kinds = (hour: number, config = quick()) => {
      const s = scene(hour, config);
      s.send({ type: 'sleep' });
      return s.run(6_000).emotes.map((emote) => emote.kind);
    };
    expect(kinds(23)).toContain('moon');
    expect(kinds(14)).not.toContain('moon');
    expect(kinds(23, quick({ dayNight: false }))).not.toContain('moon');
  });

  it('shows strain when wound up and heavy lids when worn out', () => {
    const drops = (life: Partial<AvatarLife>, config = quick({ pastimes: false })) => {
      const s = scene(14, config, life);
      let most = 0;
      let since = 0;
      s.run(120_000, (frame) => {
        since += 16;
        if (since >= 10_000) {
          since = 0;
          s.send({ type: 'life', set: life });
          s.send({ type: 'user_active' });
        }
        most = Math.max(most, frame.emotes.filter((emote) => emote.kind === 'drop').length);
      });
      return most;
    };
    expect(drops({ stress: 0.9 })).toBeGreaterThan(0);
    expect(drops({ stress: 0 })).toBe(0);
    expect(drops({ stress: 0.9 }, quick({ pastimes: false, life: false }))).toBe(0);

    const lid = (fatigue: number) => scene(14, quick({ pastimes: false }), { fatigue }).run(3_000).lidY;
    expect(lid(0.95)).toBeGreaterThan(lid(0));
  });

  it('feeds what a pastime did back into its life', () => {
    const s = scene(14, quick({ pastimeEveryMs: 3_600_000 }), { fatigue: 0.8 });
    s.send({ type: 'pastime', name: 'coffee', version: 'good', mood: 'easy', feeling: 'none' });
    s.run(12_000);
    // Rest alone would not have brought it this far down in twelve seconds.
    expect(s.engine.getLife().fatigue).toBeLessThan(0.6);
  });
});

describe('stalled', () => {
  const working = (quiet: boolean) => {
    const s = scene(14, quick({ pastimes: false }));
    s.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    let pips = 0;
    let turned = 0;
    let previous: number | null = null;
    let since = 0;
    s.run(30_000, (frame) => {
      since += 16;
      if (!quiet && since >= 300) {
        since = 0;
        s.send({ type: 'tool_progress', id: 'a' });
      }
      pips = Math.max(pips, frame.emotes.filter((emote) => emote.kind === 'pip').length);
      const wrench = frame.held.find((sprite) => sprite.kind === 'wrench');
      // Only the last ten seconds, once it has settled into whichever it is.
      if (wrench && s.engine.read().now > 21_000) {
        if (previous !== null) turned += Math.abs(wrench.rot - previous);
        previous = wrench.rot;
      }
    });
    return { pips, turned };
  };

  it('does not look like work: three dots, and the prop all but still', () => {
    const busy = working(false);
    const stalled = working(true);
    expect(busy.pips).toBe(0);
    expect(stalled.pips).toBe(3);
    expect(busy.turned).toBeGreaterThan(200);
    expect(stalled.turned).toBeLessThan(busy.turned * 0.15);
  });

  it('picks up again the moment output arrives', () => {
    const s = scene(14, quick({ pastimes: false }));
    s.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    expect(s.run(20_000).emotes.some((emote) => emote.kind === 'pip')).toBe(true);
    s.send({ type: 'tool_progress', id: 'a' });
    expect(s.run(1_500).emotes.some((emote) => emote.kind === 'pip')).toBe(false);
  });
});

describe('time away', () => {
  it('does not wear it out in one step when a laptop slept mid-turn', () => {
    const life = { ...NEUTRAL_LIFE };
    passTime(life, 8 * 60 * 60_000, 'busy', false);
    expect(life.fatigue).toBeLessThan(0.06);
  });

  it('ages a stored life by the time it was put away', () => {
    const life = { ...NEUTRAL_LIFE, fatigue: 0.9, stress: 0.7, spirits: -0.6 };
    ageStoredLife(life, 10 * 60 * 60_000);
    expect(life.fatigue).toBeLessThan(0.01);
    expect(life.stress).toBeLessThan(0.01);
    expect(life.spirits).toBeGreaterThan(-0.1);
  });

  it('ages nothing when the clock went backwards', () => {
    const life = { ...NEUTRAL_LIFE, fatigue: 0.9 };
    ageStoredLife(life, -5_000);
    expect(life.fatigue).toBe(0.9);
  });
});
