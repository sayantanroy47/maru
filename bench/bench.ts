/**
 * Benchmarks for the engine, the animator and the painter. Run with
 * `npm run bench` (see bench/README.md); this file is bundled and run by
 * bench/run.mjs under `node --expose-gc`.
 *
 *   --only engine,animator,alloc,paint,long   which sections (default: all)
 *   --hours 8 --fps 30                        length and frame rate of the long run
 *   --json <file>                             save the numbers
 *   --compare <file>                          print each number next to a saved one
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PerformanceObserver, performance } from 'node:perf_hooks';
import type { Frame } from '../src/core/animator';
import { AvatarEngine } from '../src/core/engine';
import { EMOTIONS, PASTIMES, type AvatarEvent, type ToolKind } from '../src/core/events';
import { createPaintCache, paintFrame, type PaintNodes } from '../src/react/Maru';
import { FakeElement, fakeNodes, installFakeDocument, resetWrites, totalWrites, writes } from './fake-dom';
import { AFTERNOON, FRAME_MS, SCENARIOS, makeSim, seeded, type Scenario, type Sim } from './sim';

// ── arguments ─────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const arg = (name: string, fallback: string): string => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? (args[index + 1] ?? fallback) : fallback;
};
const only = new Set(arg('only', 'engine,animator,alloc,paint,long').split(','));
const HOURS = Number(arg('hours', '8'));
const LONG_FPS = Number(arg('fps', '30'));
const jsonOut = arg('json', '');
const compareWith = arg('compare', '');

type Results = Record<string, Record<string, number>>;
const results: Results = {};
const before: Results = compareWith ? (JSON.parse(readFileSync(compareWith, 'utf8')) as Results) : {};
const record = (section: string, key: string, value: number): void => {
  (results[section] ??= {})[key] = value;
};

const gc = (globalThis as { gc?: () => void }).gc;
if (!gc) throw new Error('run under node --expose-gc (npm run bench does this)');

/** When each collection started, on the performance clock. */
const gcTimes: number[] = [];
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) gcTimes.push(entry.startTime);
  // Only recent ones matter; the long run would otherwise grow this and count it as its own heap.
  if (gcTimes.length > 1_000) gcTimes.splice(0, gcTimes.length - 100);
}).observe({ entryTypes: ['gc'] });
const settle = (): Promise<void> => new Promise((done) => setImmediate(done));
const heap = (): number => process.memoryUsage().heapUsed;

// ── formatting ────────────────────────────────────────────────────────────

function fmt(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return String(value);
  if (Math.abs(value) >= 10_000) return Math.round(value).toLocaleString('en-GB');
  return value.toFixed(digits);
}

/** A cell, with the saved number beside it when comparing. */
function cell(section: string, key: string, value: number, digits = 1): string {
  record(section, key, value);
  const old = before[section]?.[key];
  return old === undefined ? fmt(value, digits) : `${fmt(old, digits)} → ${fmt(value, digits)}`;
}

function table(title: string, head: string[], rows: string[][]): void {
  console.log(`\n### ${title}\n`);
  console.log(`| ${head.join(' | ')} |`);
  console.log(`|${head.map((_, i) => (i === 0 ? ' --- ' : ' ---: ')).join('|')}|`);
  for (const row of rows) console.log(`| ${row.join(' | ')} |`);
}

function stats(samples: number[]): { mean: number; p50: number; p99: number; max: number } {
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const mean = samples.reduce((sum, value) => sum + value, 0) / Math.max(1, samples.length);
  return { mean, p50: at(0.5), p99: at(0.99), max: sorted[sorted.length - 1] ?? 0 };
}

/** Bytes the heap grew by over `count` calls, with every collection kept out of the window. */
async function allocation(count: number, body: (index: number) => void): Promise<{ bytes: number; clean: boolean }> {
  gc!();
  gc!();
  await settle();
  const from = performance.now();
  const start = heap();
  for (let i = 0; i < count; i++) body(i);
  const end = heap();
  const to = performance.now();
  // Collections are reported a little later; wait for them.
  await settle();
  await settle();
  // A collection inside the window would hide some of what was allocated.
  const clean = !gcTimes.some((at) => at >= from && at <= to);
  return { bytes: (end - start) / count, clean };
}

// ── engine ────────────────────────────────────────────────────────────────

function turnEvents(index: number): AvatarEvent[] {
  const kinds: ToolKind[] = ['read', 'search', 'edit', 'shell', 'web'];
  const events: AvatarEvent[] = [{ type: 'user_typing' }, { type: 'user_typing' }, { type: 'message_sent' }, { type: 'thinking_start' }, { type: 'activity' }, { type: 'thinking_end' }];
  for (let tool = 0; tool < 4; tool++) {
    const id = `t${index}-${tool}`;
    events.push({ type: 'tool_start', id, kind: kinds[tool % kinds.length] });
    for (let p = 0; p < 4; p++) events.push({ type: 'tool_progress', id });
    events.push({ type: 'tool_end', id, ok: tool !== 3 || index % 5 !== 0 });
  }
  events.push({ type: 'stream_start' });
  for (let d = 0; d < 20; d++) events.push({ type: 'stream_delta' });
  events.push({ type: 'stream_end' }, { type: index % 9 === 0 ? 'turn_failed' : 'turn_done' });
  return events;
}

async function benchEngine(): Promise<void> {
  const rows: string[][] = [];
  const S = 'engine';

  // A realistic mix: whole turns, with a listener subscribed as React would be.
  {
    let t = 0;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    let heard = 0;
    engine.subscribe(() => heard++);
    const turns = Array.from({ length: 50 }, (_, i) => turnEvents(i));
    let sent = 0;
    const start = performance.now();
    for (let round = 0; round < 200; round++) {
      for (const turn of turns) {
        for (const event of turn) {
          t += 7;
          engine.send(event, t);
          sent++;
        }
      }
    }
    const ms = performance.now() - start;
    rows.push(['send(), realistic mix', cell(S, 'mix.eventsPerSec', (sent / ms) * 1000, 0) + ' events/s', cell(S, 'mix.nsPerEvent', (ms * 1e6) / sent, 0) + ' ns']);
    void heard;
  }
  // A flood of stream deltas at one instant.
  {
    let t = 0;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    engine.subscribe(() => {});
    engine.send({ type: 'stream_start' });
    const event: AvatarEvent = { type: 'stream_delta' };
    const n = 1_000_000;
    const start = performance.now();
    for (let i = 0; i < n; i++) engine.send(event, t);
    const ms = performance.now() - start;
    rows.push(['send(), flood of stream_delta', cell(S, 'flood.eventsPerSec', (n / ms) * 1000, 0) + ' events/s', cell(S, 'flood.nsPerEvent', (ms * 1e6) / n, 0) + ' ns']);
  }
  // A flood of new tool calls: the bounded map evicts the oldest each time.
  {
    let t = 0;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    const n = 200_000;
    const start = performance.now();
    for (let i = 0; i < n; i++) engine.send({ type: 'tool_start', id: `x${i}` }, (t += 1));
    const ms = performance.now() - start;
    rows.push(['send(), flood of new tool_start', cell(S, 'toolFlood.eventsPerSec', (n / ms) * 1000, 0) + ' events/s', cell(S, 'toolFlood.nsPerEvent', (ms * 1e6) / n, 0) + ' ns']);
  }
  // tick() and read() with eight tools running.
  {
    let t = 0;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON });
    engine.send({ type: 'message_sent' });
    for (let i = 0; i < 8; i++) engine.send({ type: 'tool_start', id: `r${i}` });
    const n = 500_000;
    let start = performance.now();
    for (let i = 0; i < n; i++) engine.tick((t += 0.01));
    let ms = performance.now() - start;
    rows.push(['tick(), 8 tools running', '', cell(S, 'tick.ns', (ms * 1e6) / n, 0) + ' ns']);
    start = performance.now();
    for (let i = 0; i < n; i++) engine.read(t);
    ms = performance.now() - start;
    rows.push(['read(), 8 tools running', '', cell(S, 'read.ns', (ms * 1e6) / n, 0) + ' ns']);
    const tickAlloc = await allocation(20_000, () => engine.tick((t += 0.01)));
    const readAlloc = await allocation(20_000, () => engine.read(t));
    rows.push(['tick() allocation', '', cell(S, 'tick.bytes', tickAlloc.bytes, 0) + ' B/call' + (tickAlloc.clean ? '' : ' (gc ran: lower bound)')]);
    rows.push(['read() allocation', '', cell(S, 'read.bytes', readAlloc.bytes, 0) + ' B/call' + (readAlloc.clean ? '' : ' (gc ran: lower bound)')]);
  }
  table('Engine', ['what', 'throughput', 'cost'], rows);
}

// ── animator ──────────────────────────────────────────────────────────────

/** Objects in this frame that were not in the last one: what the frame itself allocated and handed out. */
function freshObjects(frame: Frame, previous: WeakSet<object>, next: WeakSet<object>): number {
  let fresh = 0;
  const visit = (value: unknown): void => {
    if (value === null || typeof value !== 'object' || next.has(value)) return;
    next.add(value);
    if (!previous.has(value)) fresh++;
    for (const child of Array.isArray(value) ? value : Object.values(value)) visit(child);
  };
  visit(frame);
  return fresh;
}

async function benchAnimator(withTiming: boolean, withAlloc: boolean): Promise<void> {
  const rows: string[][] = [];
  for (const scenario of SCENARIOS) {
    const row = [scenario.name];
    const key = scenario.name;
    if (withTiming) {
      const sim = start(scenario);
      const samples: number[] = [];
      for (let i = 0; i < scenario.frames; i++) {
        scenario.during?.(sim, i);
        sim.t += FRAME_MS;
        const begin = performance.now();
        sim.animator.step(sim.engine);
        samples.push((performance.now() - begin) * 1000);
      }
      const s = stats(samples);
      row.push(cell('step.mean', key, s.mean), cell('step.p50', key, s.p50), cell('step.p99', key, s.p99));
    }
    if (withAlloc) {
      const sim = start(scenario);
      const { bytes, clean } = await allocation(scenario.frames, (i) => {
        scenario.during?.(sim, i);
        sim.frame();
      });
      // And how many objects each frame hands out.
      const again = start(scenario);
      let previous = new WeakSet<object>();
      let objects = 0;
      for (let i = 0; i < scenario.frames; i++) {
        scenario.during?.(again, i);
        const next = new WeakSet<object>();
        objects += freshObjects(again.frame(), previous, next);
        previous = next;
      }
      row.push(cell('alloc.bytes', key, bytes, 0) + (clean ? '' : ' ‡'), cell('alloc.objects', key, objects / scenario.frames));
    }
    rows.push(row);
  }
  const head = ['situation'];
  if (withTiming) head.push('step mean µs', 'p50 µs', 'p99 µs');
  if (withAlloc) head.push('bytes/frame', 'new objects in Frame');
  table('Animator: Animator.step() per frame', head, rows);
  if (withAlloc) console.log('\n‡ a collection ran inside the window, so that figure is a lower bound.');
}

/** A fresh sim, put in the scenario's situation and warmed up. */
function start(scenario: Scenario): Sim {
  const sim = makeSim({ seed: 7, ...scenario.options });
  scenario.setup(sim);
  return sim;
}

// ── painter ───────────────────────────────────────────────────────────────

function benchPaint(): void {
  installFakeDocument();
  const rows: string[][] = [];
  for (const scenario of SCENARIOS) {
    const sim = start(scenario);
    const root = new FakeElement('div') as unknown as HTMLElement;
    const nodes = fakeNodes() as unknown as PaintNodes;
    const cache = createPaintCache();
    // The first paint fills every slot; the steady state is what matters.
    paintFrame(root, nodes, cache, sim.frame());
    const samples: number[] = [];
    let total = 0;
    let attributes = 0;
    for (let i = 0; i < scenario.frames; i++) {
      scenario.during?.(sim, i);
      const frame = sim.frame();
      resetWrites();
      const begin = performance.now();
      paintFrame(root, nodes, cache, frame);
      samples.push((performance.now() - begin) * 1000);
      total += totalWrites();
      attributes += writes.attributes;
    }
    const s = stats(samples);
    rows.push([
      scenario.name,
      cell('paint.mean', scenario.name, s.mean),
      cell('paint.p99', scenario.name, s.p99),
      cell('paint.writes', scenario.name, total / scenario.frames),
      cell('paint.attributes', scenario.name, attributes / scenario.frames),
    ]);
  }
  table('Painter: paintFrame() in node, against a counting fake DOM', ['situation', 'mean µs', 'p99 µs', 'DOM writes/frame', 'of which attributes'], rows);
}

// ── the long run ──────────────────────────────────────────────────────────

interface Timed {
  at: number;
  event: AvatarEvent | null;
}

/** A working day, roughly: turns, tools, failures, waits, play, breaks and naps. */
class Session {
  private readonly queue: Timed[] = [];
  private toolId = 0;
  /** When the current episode is over and the next can be planned. */
  private busyUntil = 0;
  private napAt = 2 * 3_600_000;
  readonly counts = { turns: 0, tools: 0, failedTools: 0, failedTurns: 0, needs: 0, pastimeAsks: 0, pokes: 0, express: 0, power: 0, naps: 0 };
  constructor(private readonly random: () => number) {}

  /** Events due by `t`, in order. */
  due(t: number, send: (event: AvatarEvent) => void): void {
    if (t >= this.busyUntil) this.plan(t);
    while (this.queue.length > 0 && (this.queue[0] as Timed).at <= t) {
      const next = this.queue.shift() as Timed;
      if (next.event) send(next.event);
    }
  }

  /** `later` events (a power-down, coming back online) do not hold up the next episode. */
  private add(at: number, event: AvatarEvent | null, later = false): void {
    if (!later) this.busyUntil = Math.max(this.busyUntil, at);
    let index = this.queue.length;
    while (index > 0 && (this.queue[index - 1] as Timed).at > at) index--;
    this.queue.splice(index, 0, { at, event });
  }

  private pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.random() * items.length)] as T;
  }

  private between(min: number, max: number): number {
    return min + this.random() * (max - min);
  }

  private plan(t: number): void {
    // Every two hours or so the user steps away for twenty minutes and puts it to sleep.
    if (t >= this.napAt) {
      this.napAt = t + this.between(100, 140) * 60_000;
      this.counts.naps++;
      this.add(t, { type: 'sleep' });
      this.add(t + 20 * 60_000, { type: 'user_active' });
      return;
    }
    const roll = this.random();
    if (roll < 0.7) this.turn(t);
    else if (roll < 0.92) {
      // A pause: mostly short, now and then long enough to doze off or play.
      const r = this.random();
      const gap = r < 0.8 ? this.between(1_000, 8_000) : r < 0.97 ? this.between(8_000, 60_000) : this.between(120_000, 600_000);
      this.add(t + gap, { type: 'user_active' });
    } else if (roll < 0.96) {
      // Play.
      let at = t;
      const pokes = 1 + Math.floor(this.random() * 6);
      for (let i = 0; i < pokes; i++) this.add((at += 200), { type: 'poke', dir: this.between(-1, 1) });
      this.counts.pokes += pokes;
      this.add((at += 600), { type: this.pick(['pet', 'pet', 'flick'] as const) });
      this.add(at + 2_000, null);
    } else {
      const r = this.random();
      if (r < 0.25) {
        this.counts.power++;
        this.add(t, { type: 'power_up' });
        this.add(t + this.between(20_000, 300_000), { type: 'power_down' }, true);
      } else if (r < 0.5) {
        this.counts.express++;
        this.add(t, { type: 'express', emotion: this.pick(EMOTIONS) });
      } else if (r < 0.65) {
        this.add(t, { type: 'offline' });
        this.add(t + this.between(2_000, 40_000), { type: 'online' });
      } else if (r < 0.8) {
        this.add(t, { type: 'compact_start' });
        this.add(t + this.between(1_000, 6_000), { type: 'compact_end' });
      } else {
        this.counts.pastimeAsks++;
        this.add(t, { type: 'pastime', name: this.pick(PASTIMES) });
      }
      this.add(t + this.between(2_000, 12_000), null);
    }
  }

  private turn(t: number): void {
    this.counts.turns++;
    let at = t;
    const keys = 2 + Math.floor(this.random() * 8);
    for (let i = 0; i < keys; i++) this.add((at += 150), { type: 'user_typing' });
    this.add((at += 300), { type: 'message_sent' });
    this.add((at += 50), { type: 'thinking_start' });
    this.add((at += this.between(300, 2_000)), { type: 'thinking_end' });
    const tools = Math.floor(this.random() * 6);
    const subagents = this.random() < 0.1 ? 1 + Math.floor(this.random() * 3) : 0;
    const ids: string[] = [];
    for (let s = 0; s < subagents; s++) {
      const id = `sub${this.toolId++}`;
      ids.push(id);
      this.add(at, { type: 'subagent_start', id });
    }
    for (let i = 0; i < tools; i++) {
      const id = `tool${this.toolId++}`;
      const parallel = this.random() < 0.3;
      const begin = parallel ? at : (at += this.between(50, 400));
      const length = this.between(100, 3_000);
      this.add(begin, { type: 'tool_start', id, kind: this.pick(['read', 'search', 'edit', 'shell', 'web', 'other'] as const) });
      for (let p = begin + 300; p < begin + length; p += 300) this.add(p, { type: 'tool_progress', id });
      const ok = this.random() > 0.08;
      if (!ok) this.counts.failedTools++;
      this.add(begin + length, { type: 'tool_end', id, ok });
      this.counts.tools++;
      if (!parallel) at = begin + length;
    }
    if (this.random() < 0.06) {
      this.counts.needs++;
      const id = `ask${this.toolId++}`;
      this.add((at += 100), { type: 'needs_input', reason: this.pick(['approval', 'question'] as const), id });
      this.add((at += this.between(3_000, 40_000)), { type: 'input_resolved', id });
    }
    for (const id of ids) this.add((at += 200), { type: 'subagent_end', id, ok: this.random() > 0.1 });
    this.add((at += 100), { type: 'stream_start' });
    const stream = this.between(300, 4_000);
    for (let d = 0; d < stream; d += 50) this.add(at + d, { type: 'stream_delta' });
    this.add((at += stream), { type: 'stream_end' });
    const verdict = this.random();
    if (verdict < 0.08) this.counts.failedTurns++;
    this.add((at += 50), { type: verdict < 0.08 ? 'turn_failed' : verdict < 0.15 ? 'turn_stopped' : 'turn_done' });
    if (this.random() < 0.03) this.add((at += 100), { type: 'celebrate' });
  }
}

/** Every array, map and set reachable from `root`, by path, with its size. */
function collections(root: unknown, name: string, into: Map<string, number>): void {
  const seen = new WeakSet<object>();
  const note = (path: string, size: number): void => into.set(path, Math.max(into.get(path) ?? 0, size));
  const walk = (value: unknown, path: string, depth: number): void => {
    if (value === null || typeof value !== 'object' || seen.has(value) || depth > 7) return;
    seen.add(value);
    if (Array.isArray(value)) {
      note(path, value.length);
      for (const item of value.slice(0, 16)) walk(item, `${path}[]`, depth + 1);
    } else if (value instanceof Map) {
      note(path, value.size);
      let i = 0;
      for (const item of value.values()) if (i++ < 16) walk(item, `${path}{}`, depth + 1);
    } else if (value instanceof Set) {
      note(path, value.size);
    } else {
      for (const [key, child] of Object.entries(value)) {
        // The configuration is fixed: not state that could grow.
        if (key === 'config' || key === 'baseDamping') continue;
        walk(child, `${path}.${key}`, depth + 1);
      }
    }
  };
  walk(root, name, 0);
}

/** Throws if any number in the frame is not finite or any path has NaN in it. */
function assertFinite(frame: Frame): void {
  const visit = (value: unknown, path: string): void => {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new Error(`${path} is ${value}`);
    } else if (typeof value === 'string') {
      if (value.includes('NaN') || value.includes('Infinity')) throw new Error(`${path} is "${value.slice(0, 60)}"`);
    } else if (value !== null && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) visit(child, `${path}.${key}`);
    }
  };
  visit(frame, 'frame');
}

async function benchLong(): Promise<void> {
  const hours = HOURS;
  const frameMs = 1000 / LONG_FPS;
  const random = seeded(2026);
  const session = new Session(seeded(8));
  const sim = makeSim({ seed: 2026, behavior: { pastimeEveryMs: 120_000, pastimeJitterMs: 60_000 } });
  // A listener, as the React component would have.
  let heard = 0;
  sim.engine.subscribe(() => heard++);

  gc!();
  await settle();
  const heapStart = heap();
  const hourly: Map<string, number>[] = [];
  const heapAt: number[] = [];
  const end = sim.t + hours * 3_600_000;
  let frames = 0;
  let checked = 0;
  let pastimes = 0;
  let lastPastime: string | null = null;
  let current = new Map<string, number>();
  let nextSample = sim.t;
  let nextHour = sim.t + 3_600_000;
  const began = performance.now();
  let stepMs = 0;
  while (sim.t < end) {
    session.due(sim.t, (event) => sim.engine.send(event));
    // Now and then the perch physics reports a landing or something new in the UI.
    if (random() < 0.0004) sim.animator.land(random());
    if (random() < 0.0004) sim.animator.noticeAt(random() * 400 - 200, -random() * 200);
    sim.t += frameMs;
    const t0 = performance.now();
    const frame = sim.animator.step(sim.engine);
    stepMs += performance.now() - t0;
    frames++;
    if (frame.pastime !== lastPastime) {
      if (frame.pastime) pastimes++;
      lastPastime = frame.pastime;
    }
    if (frames % 97 === 0) {
      assertFinite(frame);
      checked++;
    }
    if (sim.t >= nextSample) {
      nextSample += 60_000;
      collections(sim.engine, 'engine', current);
      collections(sim.animator, 'animator', current);
    }
    if (sim.t >= nextHour) {
      nextHour += 3_600_000;
      hourly.push(current);
      current = new Map();
      gc!();
      gc!();
      heapAt.push(heap());
    }
  }
  if (current.size > 0 && hourly.length < hours) hourly.push(current);
  gc!();
  gc!();
  const heapEnd = heap();
  const wall = (performance.now() - began) / 1000;

  const S = 'long';
  const c = session.counts;
  console.log(`\n### Long run: ${hours} simulated hours at ${LONG_FPS} fps\n`);
  console.log(
    `${frames.toLocaleString('en-GB')} frames in ${wall.toFixed(1)} s of real time; ` +
      `${c.turns} turns, ${c.tools} tool calls (${c.failedTools} failed), ${c.failedTurns} failed turns, ` +
      `${c.needs} waits on the user, ${pastimes} pastimes played (${c.pastimeAsks} asked for), ${c.pokes} pokes, ` +
      `${c.express} feelings, ${c.power} power-ups, ${c.naps} naps, ${heard} snapshot changes. ` +
      `${checked.toLocaleString('en-GB')} frames checked: every number finite.`,
  );
  table('Long run: heap', ['when', 'heap used (MB, after a full collection)'], [
    ['start', cell(S, 'heap.start', heapStart / 1e6, 2)],
    ...heapAt.map((bytes, i) => [`hour ${i + 1}`, cell(S, `heap.hour${i + 1}`, bytes / 1e6, 2)]),
    ['end', cell(S, 'heap.end', heapEnd / 1e6, 2)],
    ['mean step µs', cell(S, 'step.mean', (stepMs * 1000) / frames)],
  ]);
  const paths = [...new Set(hourly.flatMap((hour) => [...hour.keys()]))].sort();
  const rows = paths.map((path) => {
    const byHour = hourly.map((hour) => hour.get(path) ?? 0);
    const max = Math.max(...byHour);
    record(S, `max ${path}`, max);
    return [path, String(byHour[0] ?? 0), String(byHour[Math.floor(byHour.length / 2)] ?? 0), String(byHour[byHour.length - 1] ?? 0), String(max)];
  });
  table('Long run: every collection the engine and animator keep (largest size seen)', ['collection', 'first hour', 'middle hour', 'last hour', 'max'], rows);
}

// ── profiling one situation ───────────────────────────────────────────────

interface ProfileNode {
  id: number;
  callFrame: { functionName: string; url: string; lineNumber: number };
  selfSize?: number;
  hitCount?: number;
  children?: (ProfileNode | number)[];
}

/** Where the time and the garbage go, by function, for one scenario. */
async function profile(name: string): Promise<void> {
  const scenario = SCENARIOS.find((entry) => entry.name === name);
  if (!scenario) throw new Error(`no scenario "${name}": ${SCENARIOS.map((entry) => entry.name).join(', ')}`);
  const { Session: InspectorSession } = await import('node:inspector/promises');
  const session = new InspectorSession();
  session.connect();
  const frames = 3_000;
  const drive = (count = frames): void => {
    const sim = start(scenario);
    for (let i = 0; i < count; i++) {
      scenario.during?.(sim, i % scenario.frames);
      sim.frame();
    }
  };
  drive();
  const label = (frame: ProfileNode['callFrame']): string =>
    `${frame.functionName || '(anonymous)'} ${frame.url.split('/').pop() ?? ''}:${frame.lineNumber + 1}`;
  const top = (totals: Map<string, number>, unit: (value: number) => string, title: string): void => {
    const sum = [...totals.values()].reduce((a, b) => a + b, 0);
    const rows = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
    table(title, ['function (bundle line)', 'share', 'amount'], rows.map(([key, value]) => [key, `${((100 * value) / sum).toFixed(1)}%`, unit(value)]));
  };

  await session.post('HeapProfiler.startSampling', {
    samplingInterval: 256,
    // Count what is thrown away too, not only what survives: garbage is the point.
    includeObjectsCollectedByMajorGC: true,
    includeObjectsCollectedByMinorGC: true,
  });
  drive();
  const heapProfile = (await session.post('HeapProfiler.stopSampling')) as { profile: { head: ProfileNode } };
  const bytes = new Map<string, number>();
  const visit = (node: ProfileNode): void => {
    const key = label(node.callFrame);
    bytes.set(key, (bytes.get(key) ?? 0) + (node.selfSize ?? 0));
    for (const child of node.children ?? []) if (typeof child === 'object') visit(child);
  };
  visit(heapProfile.profile.head);
  top(bytes, (value) => `${fmt(value / frames, 0)} B/frame`, `Allocation by function: ${name}`);

  await session.post('Profiler.enable');
  await session.post('Profiler.setSamplingInterval', { interval: 50 });
  await session.post('Profiler.start');
  drive(frames * 10);
  const cpu = (await session.post('Profiler.stop')) as { profile: { nodes: ProfileNode[]; samples: number[] } };
  const hits = new Map<string, number>();
  for (const node of cpu.profile.nodes) {
    const key = label(node.callFrame);
    hits.set(key, (hits.get(key) ?? 0) + (node.hitCount ?? 0));
  }
  top(hits, (value) => `${value} samples`, `CPU self time by function: ${name}`);
  session.disconnect();
}

// ── main ──────────────────────────────────────────────────────────────────

console.log(`# Maru benchmarks\n\nnode ${process.version}, ${process.platform} ${process.arch}, ${new Date().toISOString().slice(0, 10)}`);
const profiled = arg('profile', '');
if (profiled) {
  await profile(profiled);
  process.exit(0);
}
// Say so if a pastime did not start: its numbers would be for idling instead.
for (const scenario of SCENARIOS) {
  const wanted = /^pastime: (.+)$/.exec(scenario.name)?.[1];
  if (wanted && start(scenario).frame().pastime !== wanted) console.log(`\nNote: "${scenario.name}" did not start; its rows measure idling.`);
}
if (only.has('engine')) await benchEngine();
if (only.has('animator') || only.has('alloc')) await benchAnimator(only.has('animator'), only.has('alloc'));
if (only.has('paint')) benchPaint();
if (only.has('long')) await benchLong();
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(results, null, 2));
