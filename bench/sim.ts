/**
 * A simulated avatar on a fake clock, shared by the benchmarks and the perf
 * tests. Everything is seeded, so two runs of the same scenario produce the
 * same frames: one pass can be timed and another measured for allocation.
 */
import { Animator, type Frame } from '../src/core/animator';
import { resolveConfig, type AvatarBehavior, type AvatarLook, type DeepPartial } from '../src/core/config';
import { AvatarEngine, type EngineOptions } from '../src/core/engine';
import { EMOTION_MS, type AvatarEvent, type Emotion, type PastimeName } from '../src/core/events';
import { PASTIME_MS, PASTIME_VERSIONS } from '../src/core/pastimes';

/** A fixed afternoon, already greeted, so nothing depends on when this runs. */
export const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };
export const FRAME_MS = 1000 / 60;

export interface SimOptions {
  still?: boolean;
  behavior?: DeepPartial<AvatarBehavior>;
  look?: Partial<AvatarLook>;
  seed?: number;
  engine?: EngineOptions;
}

export interface Sim {
  engine: AvatarEngine;
  animator: Animator;
  /** The fake clock, in ms. */
  t: number;
  send(event: AvatarEvent): void;
  /** Advance one frame and draw it. */
  frame(ms?: number): Frame;
  /** Step frames for this long, discarding them. */
  run(ms: number): Frame;
}

export function seeded(seed: number): () => number {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export function makeSim(options: SimOptions = {}): Sim {
  const random = seeded(options.seed ?? 11);
  const sim: Sim = {
    t: 1_000,
    engine: undefined as unknown as AvatarEngine,
    animator: new Animator({
      config: resolveConfig('balanced', { look: options.look, behavior: options.behavior }),
      still: options.still ?? false,
      random,
    }),
    send(event) {
      sim.engine.send(event);
    },
    frame(ms = FRAME_MS) {
      sim.t += ms;
      return sim.animator.step(sim.engine);
    },
    run(ms) {
      let last = sim.frame();
      for (let done = FRAME_MS; done < ms; done += FRAME_MS) last = sim.frame();
      return last;
    },
  };
  sim.engine = new AvatarEngine({ now: () => sim.t, ...AFTERNOON, ...options.engine });
  sim.frame();
  return sim;
}

export interface Scenario {
  name: string;
  options?: SimOptions;
  /** Put it in the situation; may run frames to get there. */
  setup(sim: Sim): void;
  /** Called before each measured frame, with its index: keep the situation going. */
  during?(sim: Sim, index: number): void;
  /** How many frames to measure. */
  frames: number;
}

const every = (index: number, ms: number): boolean => index % Math.max(1, Math.round(ms / FRAME_MS)) === 0;

function working(tools: number, subagents: number): Pick<Scenario, 'setup' | 'during'> {
  const kinds = ['shell', 'read', 'edit', 'search', 'web', 'other'] as const;
  return {
    setup(sim) {
      sim.send({ type: 'message_sent' });
      for (let i = 0; i < tools; i++) sim.send({ type: 'tool_start', id: `t${i}`, kind: kinds[i % kinds.length] });
      for (let i = 0; i < subagents; i++) sim.send({ type: 'subagent_start', id: `s${i}` });
      sim.run(1_500);
    },
    // Real tools report progress now and then; that is what keeps it lively.
    during(sim, index) {
      if (every(index, 200)) sim.send({ type: 'tool_progress', id: `t${index % tools}` });
    },
  };
}

function pastime(name: PastimeName): Scenario {
  const version = PASTIME_VERSIONS[name][0]?.name ?? '';
  return {
    name: `pastime: ${name}`,
    options: { behavior: { pastimes: true, fidgets: 0 } },
    setup(sim) {
      sim.send({ type: 'pastime', name, version, mood: 'easy', feeling: 'none' });
      sim.run(100);
    },
    frames: Math.min(600, Math.floor(PASTIME_MS[name] / FRAME_MS) - 10),
  };
}

function feeling(emotion: Emotion): Scenario {
  const ms = EMOTION_MS[emotion];
  return {
    name: `feeling: ${emotion}`,
    setup(sim) {
      sim.send({ type: 'express', emotion });
    },
    during(sim, index) {
      // Acted out again each time it ends, so the whole window is the feeling.
      if (index > 0 && every(index, ms)) sim.send({ type: 'express', emotion });
    },
    frames: 600,
  };
}

/** The situations the animator is measured in. */
export const SCENARIOS: readonly Scenario[] = [
  { name: 'idle', setup: (sim) => void sim.run(2_000), frames: 600 },
  {
    name: 'thinking',
    setup(sim) {
      sim.send({ type: 'message_sent' });
      sim.send({ type: 'thinking_start' });
      sim.run(1_500);
    },
    during: (sim, index) => void (every(index, 400) && sim.send({ type: 'activity' })),
    frames: 600,
  },
  { name: 'working: 1 tool', ...working(1, 0), frames: 600 },
  { name: 'working: 8 tools + 2 subagents', ...working(8, 2), frames: 600 },
  { name: 'working: 30 tools + 8 subagents', ...working(30, 8), frames: 600 },
  {
    name: 'needs input, waving',
    setup(sim) {
      sim.send({ type: 'message_sent' });
      sim.send({ type: 'needs_input', reason: 'approval' });
      // The first wave comes after 20 s.
      sim.run(20_100);
    },
    frames: 600,
  },
  {
    name: 'powered up, working',
    setup(sim) {
      sim.send({ type: 'power_up' });
      sim.send({ type: 'message_sent' });
      sim.send({ type: 'tool_start', id: 'p', kind: 'shell' });
      sim.run(2_500);
    },
    during: (sim, index) => void (every(index, 200) && sim.send({ type: 'tool_progress', id: 'p' })),
    frames: 600,
  },
  {
    name: 'celebrate',
    setup: (sim) => sim.send({ type: 'celebrate' }),
    during: (sim, index) => void (index > 0 && every(index, 3_000) && sim.send({ type: 'celebrate' })),
    frames: 600,
  },
  pastime('coffee'),
  pastime('game'),
  pastime('juggle'),
  pastime('dance'),
  pastime('bubbles'),
  pastime('movie'),
  pastime('cat'),
  feeling('cry'),
  feeling('joy'),
  { name: 'asleep', setup: (sim) => void (sim.send({ type: 'sleep' }), sim.run(3_000)), frames: 600 },
  { name: 'reduced motion: idle', options: { still: true }, setup: (sim) => void sim.run(500), frames: 600 },
  { name: 'reduced motion: working 8', options: { still: true }, ...working(8, 2), frames: 600 },
];
