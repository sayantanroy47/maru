import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarConfig, type DeepPartial, type AvatarBehavior } from './config';
import { AvatarEngine, type EngineOptions } from './engine';
import type { AvatarEvent } from './events';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

const ANSWER =
  'Yes, the build passed on the main branch, and all three hundred and twelve tests are green now, so it is safe to merge. The coverage report is in the usual place, and nothing else has changed since the last run.';

function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** An engine and an animator on one fake clock, run forward in 16 ms frames. */
function scene(config: AvatarConfig = resolveConfig(), still = false, engine: EngineOptions = {}) {
  let t = 1_000;
  const e = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...AFTERNOON, ...engine });
  const animator = new Animator({ config, still, random: seeded(5) });
  let frame = animator.step(e);
  const run = (ms: number, each?: (frame: Frame) => void): Frame => {
    for (let elapsed = 0; elapsed < ms; elapsed += 16) {
      t += 16;
      frame = animator.step(e);
      each?.(frame);
    }
    return frame;
  };
  return {
    engine: e,
    animator,
    send: (event: AvatarEvent) => e.send(event),
    run,
    frame: () => frame,
  };
}

/** The config with some behaviour switched off, so the frames depend only on the exchange. */
const quiet = (behavior: DeepPartial<AvatarBehavior> = {}): AvatarConfig =>
  resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, saccades: false, pastimes: false, blinkRate: 0.05, ...behavior } });

/** Every number in a frame finite, every path free of NaN: safe to hand to a renderer. */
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
}

/** The sound arcs in a frame: drawn strokes that are visible. */
const arcsOf = (frame: Frame) => frame.emotes.filter((sprite) => sprite.kind === 'custom' && sprite.opacity > 0.3);

/** The mean and spread of a list of numbers. */
function stats(values: number[]): { mean: number; sd: number } {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const sd = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
  return { mean, sd };
}

/** How tall a drawn shape is: the vertical reach of its path. Pairs of numbers are x then y. */
function heightOf(d: string): number {
  const numbers = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  let low = Infinity;
  let high = -Infinity;
  for (let i = 1; i < numbers.length; i += 2) {
    low = Math.min(low, numbers[i] as number);
    high = Math.max(high, numbers[i] as number);
  }
  return high - low;
}

/** Whether two mouth or eye paths are drawn the same, to within a twentieth of a unit at every number. */
function samePath(a: string, b: string): boolean {
  const left = a.match(/-?\d+(?:\.\d+)?/g) ?? [];
  const right = b.match(/-?\d+(?:\.\d+)?/g) ?? [];
  return left.length === right.length && left.every((value, i) => Math.abs(Number(value) - Number(right[i])) < 0.05);
}

/** Where the eyes are centred, as a shift from where they rest: the gaze. */
const gazeOf = (frame: Frame) => ({
  x: (frame.eyeCenters[0].x + frame.eyeCenters[1].x) / 2,
  y: (frame.eyeCenters[0].y + frame.eyeCenters[1].y) / 2,
});

describe('listening', () => {
  it('opens its eyes wide and holds its gaze steady, where idle wanders', () => {
    const idle = scene(resolveConfig());
    idle.run(1_500);
    const listening = scene(resolveConfig());
    listening.send({ type: 'listen_start' });
    listening.run(1_000);

    const idleHeights: number[] = [];
    const idleGaze: number[] = [];
    idle.run(2_000, (frame) => {
      idleHeights.push(heightOf(frame.eyes[0].d));
      idleGaze.push(gazeOf(frame).x);
    });
    const listenHeights: number[] = [];
    const listenGaze: number[] = [];
    listening.run(2_000, (frame) => {
      listenHeights.push(heightOf(frame.eyes[0].d));
      listenGaze.push(gazeOf(frame).x);
    });

    expect(stats(listenHeights).mean).toBeGreaterThan(stats(idleHeights).mean * 1.1);
    // Idle really does wander here, so the comparison means something.
    expect(stats(idleGaze).sd).toBeGreaterThan(0.2);
    expect(stats(listenGaze).sd).toBeLessThan(stats(idleGaze).sd * 0.25);
  });

  it('pulses sound arcs at each side of its head with the voice, more of them the louder it is, and lets them go when the voice stops', () => {
    const loud = scene(resolveConfig());
    loud.send({ type: 'listen_start' });
    loud.run(400);
    let shown = 0;
    let most = 0;
    for (let i = 0; i < 30; i++) {
      loud.send({ type: 'listen_level', level: 0.8 });
      loud.run(50, (frame) => {
        const arcs = arcsOf(frame);
        if (arcs.length > 0) shown++;
        for (const arc of arcs) most = Math.max(most, arc.shapes?.length ?? 0);
      });
    }
    expect(shown).toBeGreaterThan(100);
    expect(most).toBeGreaterThanOrEqual(4);

    const soft = scene(resolveConfig());
    soft.send({ type: 'listen_start' });
    soft.run(400);
    let softest = 0;
    for (let i = 0; i < 30; i++) {
      soft.send({ type: 'listen_level', level: 0.15 });
      soft.run(50, (frame) => {
        for (const arc of arcsOf(frame)) softest = Math.max(softest, arc.shapes?.length ?? 0);
      });
    }
    expect(softest).toBeLessThan(most);

    loud.run(1_000);
    expect(arcsOf(loud.frame())).toHaveLength(0);
  });

  it('shows no arcs at level zero, and none at all under reduced motion', () => {
    const silent = scene(resolveConfig());
    silent.send({ type: 'listen_start' });
    silent.send({ type: 'listen_level', level: 0 });
    silent.run(800, (frame) => expect(arcsOf(frame)).toHaveLength(0));

    const still = scene(resolveConfig(), true);
    still.send({ type: 'listen_start' });
    for (let i = 0; i < 20; i++) {
      still.send({ type: 'listen_level', level: 0.8 });
      still.run(50, (frame) => expect(arcsOf(frame)).toHaveLength(0));
    }
    // Held still: its eyes are still wide.
    expect(heightOf(still.frame().eyes[0].d)).toBeGreaterThan(0);
  });

  it('does not bob when the voice is quiet, and does with it when it is loud', () => {
    const quietVoice = scene(resolveConfig());
    quietVoice.send({ type: 'listen_start' });
    quietVoice.send({ type: 'listen_level', level: 0 });
    quietVoice.run(1_500);
    const loudVoice = scene(resolveConfig());
    loudVoice.send({ type: 'listen_start' });
    let lowest = 0;
    for (let i = 0; i < 30; i++) {
      loudVoice.send({ type: 'listen_level', level: 0.9 });
      loudVoice.run(50, (frame) => {
        lowest = Math.min(lowest, frame.bodyY);
      });
    }
    expect(lowest).toBeLessThan(-0.8);
    expect(quietVoice.frame().bodyY).toBeGreaterThan(-0.4);
  });
});

describe('thinking about the answer', () => {
  it('looks up and to one side and keeps to it, unlike listening', () => {
    const listening = scene(resolveConfig());
    listening.send({ type: 'listen_start' });
    listening.run(1_500);
    const listen: { x: number; y: number }[] = [];
    listening.run(2_000, (frame) => listen.push(gazeOf(frame)));

    const thinking = scene(resolveConfig());
    thinking.send({ type: 'answer_start' });
    thinking.run(1_500);
    const think: { x: number; y: number }[] = [];
    thinking.run(3_000, (frame) => think.push(gazeOf(frame)));

    const ys = think.map((gaze) => gaze.y);
    const xs = think.map((gaze) => gaze.x);
    // Up, and the same side the whole time.
    expect(Math.max(...ys)).toBeLessThan(-1.2);
    expect(Math.min(...xs) * Math.max(...xs)).toBeGreaterThan(0);
    expect(Math.abs(stats(xs).mean)).toBeGreaterThan(1.5);
    expect(stats(ys).mean).toBeLessThan(stats(listen.map((gaze) => gaze.y)).mean - 2);
  });

  it('applies over an idle state, and is still under reduced motion', () => {
    const still = scene(resolveConfig(), true);
    still.send({ type: 'answer_start' });
    still.run(800);
    const first = still.frame().eyeCenters[0].y;
    still.run(2_000);
    expect(still.frame().eyeCenters[0].y).toBeCloseTo(first, 1);
    expect(first).toBeLessThan(-1);
  });
});

describe('speaking', () => {
  it('moves its mouth with the words as they arrive, not as a metronome, and shuts after them', () => {
    const s = scene(resolveConfig());
    s.send({ type: 'answer_start' });
    s.send({ type: 'answer', text: ANSWER.slice(0, 3) });
    // How open the mouth is drawn: the height of its path, sampled every frame.
    const openings: number[] = [];
    for (let k = 1; k <= 30; k++) {
      s.send({ type: 'answer', text: ANSWER.slice(0, 3 * (k + 1)) });
      s.run(60, (frame) => openings.push(heightOf(frame.mouth.d)));
    }
    expect(stats(openings).sd).toBeGreaterThan(0.5);
    for (let lag = 2; lag <= 24; lag++) {
      let same = 0;
      for (let i = 0; i + lag < openings.length; i++) if (Math.abs((openings[i] as number) - (openings[i + lag] as number)) < 0.2) same++;
      expect(same / (openings.length - lag)).toBeLessThan(0.5);
    }
    // The words stop: within half a second the mouth is nearly closed, though the answer is not whole.
    s.run(500);
    expect(s.frame().mouth.opacity).toBeLessThan(0.1);
  });

  it('rests in a small smile once the answer is whole, and holds it', () => {
    const s = scene(resolveConfig());
    s.send({ type: 'answer_start' });
    s.send({ type: 'answer', text: ANSWER.slice(0, 40) });
    s.run(400);
    s.send({ type: 'answer_end', text: ANSWER });
    s.run(800);
    const smile = s.frame().mouth.d;
    expect(s.frame().mouth.opacity).toBeGreaterThan(0.5);
    s.run(1_500);
    expect(samePath(s.frame().mouth.d, smile)).toBe(true);
    // Warm and open, looking at the user: the eyes are open, not narrowed.
    expect(heightOf(s.frame().eyes[0].d)).toBeGreaterThan(0);
  });

  it('under reduced motion holds one mouth while the answer arrives, then a smile', () => {
    const s = scene(resolveConfig(), true);
    s.send({ type: 'answer_start' });
    const held = new Set<string>();
    for (let k = 1; k <= 15; k++) {
      s.send({ type: 'answer', text: ANSWER.slice(0, 3 * (k + 1)) });
      s.run(60, (frame) => held.add(frame.mouth.d));
    }
    expect(held.size).toBe(1);
    const arriving = [...held][0];
    s.send({ type: 'answer_end', text: ANSWER });
    s.run(800);
    expect(s.frame().mouth.d).not.toBe(arriving);
    expect(s.frame().mouth.opacity).toBeGreaterThan(0.5);
  });

  it('gives way to a feeling: its mouth shows over the talk', () => {
    const s = scene(resolveConfig());
    s.send({ type: 'answer_start' });
    s.send({ type: 'answer', text: ANSWER.slice(0, 60) });
    s.run(300);
    s.send({ type: 'express', emotion: 'joy' });
    s.run(300);
    // The feeling's mouth is open wide, a grin.
    expect(s.frame().mouth.opacity).toBeGreaterThan(0.5);
  });
});

describe('alongside the rest of the state', () => {
  it('keeps the tool electrons of a working turn during an exchange', () => {
    const s = scene(resolveConfig());
    s.send({ type: 'tool_start', id: 'build', kind: 'shell' });
    s.send({ type: 'listen_start' });
    s.run(800);
    expect(s.engine.getSnapshot().state).toBe('working');
    expect(s.frame().tools.length).toBe(1);
  });

  it('shows waiting on the user as waiting, even in the middle of listening', () => {
    const plain = scene(quiet());
    plain.send({ type: 'needs_input', reason: 'question', id: 'q' });
    plain.run(3_000);
    const talking = scene(quiet());
    talking.send({ type: 'listen_start' });
    talking.run(500);
    talking.send({ type: 'needs_input', reason: 'question', id: 'q' });
    talking.run(3_000);
    expect(talking.engine.getSnapshot().state).toBe('needs_input');
    expect(talking.frame().bodyRot).toBeCloseTo(plain.frame().bodyRot, 1);
    expect(talking.frame().bodyY).toBeCloseTo(plain.frame().bodyY, 1);
    expect(gazeOf(talking.frame()).y).toBeCloseTo(gazeOf(plain.frame()).y, 1);
  });

  it('starts no pastime during a long exchange, though one is due', () => {
    const config = resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 20_000, pastimeJitterMs: 5_000 } });
    const control = scene(config);
    let started = false;
    control.run(60_000, (frame) => {
      if (frame.pastime) started = true;
    });
    expect(started).toBe(true);

    const talking = scene(config, false, { listenTimeoutMs: 0 });
    talking.send({ type: 'listen_start' });
    let during = false;
    for (let i = 0; i < 120; i++) {
      talking.send({ type: 'listen_level', level: 0.1 });
      talking.run(500, (frame) => {
        if (frame.pastime) during = true;
      });
    }
    expect(during).toBe(false);
    expect(talking.engine.getSnapshot().talk).toBe('listening');
  });
});

describe('every number during a whole exchange', () => {
  it('is finite in every frame, through listening, thinking, speaking and the end', () => {
    for (const config of [resolveConfig(), resolveConfig('balanced', { look: { trailing: 'scarf' } })]) {
      const s = scene(config);
      let at = 0;
      const check = (frame: Frame) => assertFinite(frame, `frame at ${at}`);
      s.send({ type: 'listen_start' });
      for (let i = 0; i < 40; i++) {
        s.send({ type: 'listen_level', level: (i % 7) / 7 });
        if (i % 4 === 0) s.send({ type: 'heard', text: 'what is the build' });
        at += 50;
        s.run(50, check);
      }
      s.send({ type: 'listen_end', text: 'What is the build status?' });
      s.send({ type: 'answer_start' });
      s.run(600, check);
      for (let k = 1; k <= 40; k++) {
        s.send({ type: 'answer', text: ANSWER.slice(0, 3 * k) });
        s.run(60, check);
      }
      s.send({ type: 'answer_end', text: ANSWER });
      s.run(1_500, check);
      s.send({ type: 'talk_end' });
      s.run(1_000, check);
    }
  });
});

describe('when the exchange is over', () => {
  it('returns within a few seconds to the frames of an animator that never had it', () => {
    const plain = scene(quiet());
    const talked = scene(quiet());
    // Whole frames only, so both animators are on the same clock throughout.
    talked.send({ type: 'listen_start' });
    for (let i = 0; i < 40; i++) {
      talked.send({ type: 'listen_level', level: 0.7 });
      talked.run(48);
    }
    talked.send({ type: 'listen_end', text: 'what is the build status' });
    talked.send({ type: 'answer_start' });
    for (let k = 1; k <= 40; k++) {
      talked.send({ type: 'answer', text: ANSWER.slice(0, 3 * k) });
      talked.run(64);
    }
    talked.send({ type: 'answer_end', text: ANSWER });
    talked.run(1_600);
    talked.send({ type: 'talk_end' });
    // The same time passes for both: the exchange itself, then four seconds of rest.
    plain.run(40 * 48 + 40 * 64 + 1_600);
    talked.run(4_000);
    plain.run(4_000);
    const a = talked.frame();
    const b = plain.frame();
    expect(a.bodyRot).toBeCloseTo(b.bodyRot, 0);
    expect(a.bodyY).toBeCloseTo(b.bodyY, 0);
    expect(a.eyeCenters[0].y).toBeCloseTo(b.eyeCenters[0].y, 1);
    expect(a.eyeCenters[1].x).toBeCloseTo(b.eyeCenters[1].x, 1);
    expect(a.mouth.opacity).toBeCloseTo(b.mouth.opacity, 2);
    expect(arcsOf(a)).toHaveLength(0);
    expect(talked.engine.getSnapshot().talk).toBeNull();
  });
});
