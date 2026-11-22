/**
 * Budgets that catch a real slow-down or a leak without being flaky on a slow
 * machine: each is several times what this costs today (see bench/RESULTS.md).
 * `npm run bench` gives the real numbers.
 */
import { describe, expect, it } from 'vitest';
import { FakeElement, fakeNodes, installFakeDocument, resetWrites, totalWrites, writes } from '../../bench/fake-dom';
import { FRAME_MS, SCENARIOS, makeSim, seeded } from '../../bench/sim';
import { createPaintCache, paintFrame, type PaintNodes } from '../react/Maru';
import type { AvatarEvent } from './events';
import { EMOTIONS, PASTIMES } from './events';

const timed = (body: () => void): number => {
  const start = performance.now();
  body();
  return performance.now() - start;
};

describe('the frame budget', () => {
  it('draws a thousand idle frames in well under a second', () => {
    const sim = makeSim();
    sim.run(1_000);
    expect(timed(() => sim.run(1_000 * FRAME_MS))).toBeLessThan(1_000);
  });

  it('draws a thousand busy frames, eight tools and two subagents, in well under a second', () => {
    const sim = makeSim();
    sim.send({ type: 'message_sent' });
    for (let i = 0; i < 8; i++) sim.send({ type: 'tool_start', id: `t${i}` });
    sim.send({ type: 'subagent_start', id: 's1' });
    sim.send({ type: 'subagent_start', id: 's2' });
    sim.run(500);
    expect(timed(() => sim.run(1_000 * FRAME_MS))).toBeLessThan(1_000);
  });

  it('takes a hundred thousand events in well under a second and a half', () => {
    const sim = makeSim();
    const turn: AvatarEvent[] = [{ type: 'message_sent' }, { type: 'thinking_start' }, { type: 'thinking_end' }];
    for (let i = 0; i < 4; i++) turn.push({ type: 'tool_start', id: `t${i}` }, { type: 'tool_progress', id: `t${i}` }, { type: 'tool_end', id: `t${i}` });
    for (let i = 0; i < 10; i++) turn.push({ type: 'stream_delta' });
    turn.push({ type: 'turn_done' });
    const ms = timed(() => {
      for (let sent = 0; sent < 100_000; ) {
        for (const event of turn) {
          sim.t += 5;
          sim.engine.send(event);
          sent++;
        }
      }
    });
    expect(ms).toBeLessThan(1_500);
  });
});

describe('doing nothing costs nothing', () => {
  it('counts as at rest while asleep, and hands back the same eyes', () => {
    const sim = makeSim();
    sim.send({ type: 'sleep' });
    sim.run(3_000);
    expect(sim.animator.atRest).toBe(true);
    const a = sim.frame();
    const b = sim.frame();
    expect(b.eyes).toBe(a.eyes);
    expect(b.eyeCenters).toBe(a.eyeCenters);
    expect(b.bodyPath).toBe(a.bodyPath);
  });

  it('is not at rest while anything is moving', () => {
    const sim = makeSim();
    sim.send({ type: 'message_sent' });
    sim.send({ type: 'tool_start', id: 'a' });
    sim.run(1_000);
    expect(sim.animator.atRest).toBe(false);
    const sleeper = makeSim();
    sleeper.send({ type: 'sleep' });
    sleeper.run(3_000);
    sleeper.send({ type: 'poke' });
    sleeper.frame();
    expect(sleeper.animator.atRest).toBe(false);
  });
});

describe('the painter', () => {
  installFakeDocument();
  const paintWith = () => {
    const root = new FakeElement('div') as unknown as HTMLElement;
    const nodes = fakeNodes();
    const cache = createPaintCache();
    return { root, nodes, paint: (frame: Parameters<typeof paintFrame>[3]) => paintFrame(root, nodes as unknown as PaintNodes, cache, frame) };
  };

  it('writes every part on the first paint, so nothing is ever left undrawn', () => {
    const sim = makeSim();
    const { nodes, paint } = paintWith();
    paint(sim.frame());
    for (const [name, attribute] of [
      ['body', 'transform'],
      ['shadePath', 'd'],
      ['litPath', 'd'],
      ['clipPath', 'd'],
      ['shadow', 'opacity'],
      ['shadow', 'transform'],
      ['eyeLeft', 'd'],
      ['eyeRight', 'stroke-width'],
      ['eyes', 'transform'],
      ['litPath', 'transform'],
    ] as const) {
      expect(nodes[name]?.getAttribute(attribute), `${name} ${attribute}`).toBeTruthy();
    }
  });

  it('writes nothing for a frame that is the same as the last', () => {
    const sim = makeSim({ still: true });
    const { paint } = paintWith();
    sim.run(200);
    paint(sim.frame());
    resetWrites();
    for (let i = 0; i < 100; i++) paint(sim.frame());
    expect(totalWrites()).toBe(0);
  });

  it('keeps a frame of an avatar at rest to a handful of writes', () => {
    const sim = makeSim();
    sim.send({ type: 'sleep' });
    sim.run(3_000);
    const { paint } = paintWith();
    paint(sim.frame());
    resetWrites();
    for (let i = 0; i < 100; i++) paint(sim.frame());
    expect(writes.attributes / 100).toBeLessThan(10);
  });

  it('paints a thousand busy frames in well under half a second', () => {
    const scenario = SCENARIOS.find((entry) => entry.name.startsWith('working: 8'));
    if (!scenario) throw new Error('no busy scenario');
    const sim = makeSim();
    scenario.setup(sim);
    const frames = Array.from({ length: 1_000 }, (_, i) => {
      scenario.during?.(sim, i);
      return sim.frame();
    });
    const { paint } = paintWith();
    expect(timed(() => frames.forEach(paint))).toBeLessThan(500);
  });
});

describe('a long session', () => {
  /** The largest of every array, map and set reachable from `root`. */
  function largest(root: unknown, into: Map<string, number>, path = 'root', seen = new WeakSet<object>(), depth = 0): void {
    if (root === null || typeof root !== 'object' || seen.has(root) || depth > 7) return;
    seen.add(root);
    const note = (size: number): void => void into.set(path, Math.max(into.get(path) ?? 0, size));
    if (Array.isArray(root)) {
      note(root.length);
      root.slice(0, 8).forEach((item) => largest(item, into, `${path}[]`, seen, depth + 1));
    } else if (root instanceof Map) {
      note(root.size);
      [...root.values()].slice(0, 8).forEach((item) => largest(item, into, `${path}{}`, seen, depth + 1));
    } else if (root instanceof Set) {
      note(root.size);
    } else {
      for (const [key, child] of Object.entries(root)) if (key !== 'config') largest(child, into, `${path}.${key}`, seen, depth + 1);
    }
  }

  it('keeps every collection bounded through an hour of everything at once', { timeout: 60_000 }, () => {
    const random = seeded(42);
    const sim = makeSim({ behavior: { pastimeEveryMs: 60_000, pastimeJitterMs: 30_000 } });
    const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
    const sizes = new Map<string, number>();
    let next = 0;
    // An hour at ten frames a second, with an event of some kind every half second or so.
    for (let frame = 0; frame < 36_000; frame++) {
      if (random() < 0.2) {
        const id = `t${next++ % 200}`;
        const event = pick<AvatarEvent>([
          { type: 'message_sent' },
          { type: 'tool_start', id, kind: pick(['read', 'edit', 'shell', 'web'] as const) },
          { type: 'tool_end', id: `t${Math.floor(random() * 200)}`, ok: random() > 0.1 },
          { type: 'subagent_start', id: `s${next % 50}` },
          { type: 'subagent_end', id: `s${Math.floor(random() * 50)}` },
          { type: 'needs_input', id: `ask${next}` },
          { type: 'stream_delta' },
          { type: 'turn_done' },
          { type: 'turn_failed' },
          { type: 'poke' },
          { type: 'express', emotion: pick(EMOTIONS) },
          { type: 'pastime', name: pick(PASTIMES) },
          { type: 'power_up' },
          { type: 'power_down' },
        ]);
        sim.send(event);
      }
      sim.frame(100);
      if (frame % 600 === 0) {
        largest(sim.engine, sizes, 'engine');
        largest(sim.animator, sizes, 'animator');
      }
    }
    for (const [path, size] of sizes) expect(size, path).toBeLessThanOrEqual(128);
  });
});
