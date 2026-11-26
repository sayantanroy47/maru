/**
 * Superpowers in node: what each move costs the animator and the painter per
 * frame, with every move played back to back in one avatar (as a user who
 * keeps asking would see them), the heap they add, and whether what a move
 * leaves behind is cleared afterwards. Run with
 *
 *   node bench/run.mjs --superpowers        (or npm run bench -- --superpowers)
 *
 *   --only a,b          just these moves, still back to back
 *   --idle-frames 1800  length of the idle baseline (30 s of 60 fps)
 *   --tail-frames 600   idle after the last move, before the leak check (10 s)
 *   --json <file>       save every number, one entry per move
 *
 * The browser numbers (CPU as the page sees it, DOM nodes, heap in Chrome) are
 * in superpowers-browser.mjs; this file is the JavaScript alone.
 */
// Heap marks: these must evaluate before and after the superpower packs.
import { heapBefore } from './heap-start';
import './all-superpowers';
import { SUPERPOWERS, SUPERPOWER_NAMES } from '../src/core/superpowers';
import { heapAfter } from './heap-end';
import { writeFileSync } from 'node:fs';
import { PerformanceObserver, performance } from 'node:perf_hooks';
import { sourceFingerprint } from './source-fingerprint.mjs';
import type { Frame } from '../src/core/animator';
import { createPaintCache, paintFrame, type PaintNodes } from '../src/react/Maru';
import { FakeElement, fakeNodes, installFakeDocument, resetWrites, totalWrites, writes } from './fake-dom';
import { FRAME_MS, makeSim, type Sim } from './sim';

// ── arguments and helpers ─────────────────────────────────────────────────

const args = process.argv.slice(2);
const arg = (name: string, fallback: string): string => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? (args[index + 1] ?? fallback) : fallback;
};
const only = new Set(arg('only', '').split(',').filter(Boolean));
const IDLE_FRAMES = Number(arg('idle-frames', '1800'));
const TAIL_FRAMES = Number(arg('tail-frames', '600'));
const jsonOut = arg('json', '');

const gc = (globalThis as { gc?: () => void }).gc;
if (!gc) throw new Error('run under node --expose-gc (node bench/run.mjs --superpowers does this)');
const heap = (): number => process.memoryUsage().heapUsed;
const MB = (bytes: number): string => (bytes / 1e6).toFixed(2);
const fmt = (value: number, digits = 1): string => (Number.isFinite(value) ? value.toFixed(digits) : String(value));
const settle = (): Promise<void> => new Promise((done) => setImmediate(done));

/** When each collection started, so a measurement that straddles one can be flagged. */
const gcTimes: number[] = [];
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) gcTimes.push(entry.startTime);
  if (gcTimes.length > 1_000) gcTimes.splice(0, gcTimes.length - 100);
}).observe({ entryTypes: ['gc'] });

interface Stats {
  mean: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
}
function stats(samples: ArrayLike<number>): Stats {
  const sorted = Float64Array.from(samples).sort();
  const at = (q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  let sum = 0;
  for (let i = 0; i < sorted.length; i++) sum += sorted[i] ?? 0;
  return { mean: sum / Math.max(1, sorted.length), p50: at(0.5), p95: at(0.95), p99: at(0.99), max: sorted[sorted.length - 1] ?? 0 };
}

/** Every array, map and set reachable from `root`, by path, with its largest size. */
function collections(root: unknown, name: string, into: Map<string, number>): void {
  const seen = new WeakSet<object>();
  const note = (path: string, size: number): void => void into.set(path, Math.max(into.get(path) ?? 0, size));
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
        if (key === 'config' || key === 'baseDamping') continue;
        walk(child, `${path}.${key}`, depth + 1);
      }
    }
  };
  walk(root, name, 0);
}

// ── one frame: the animator, then the painter ─────────────────────────────

installFakeDocument();
const root = new FakeElement('div') as unknown as HTMLElement;
const nodes = fakeNodes() as unknown as PaintNodes;
const cache = createPaintCache();

/** The last frame's numbers, overwritten in place so that nothing is kept per frame. */
const last = { step: 0, paint: 0, writes: 0, attributes: 0, playing: false };

/** Runs one frame. `name` is the superpower expected to be playing, or null. */
function frameOf(sim: Sim, name: string | null): void {
  sim.t += FRAME_MS;
  const a = performance.now();
  const frame: Frame = sim.animator.step(sim.engine);
  const b = performance.now();
  resetWrites();
  paintFrame(root, nodes, cache, frame);
  const c = performance.now();
  last.step = (b - a) * 1000;
  last.paint = (c - b) * 1000;
  last.writes = totalWrites();
  last.attributes = writes.attributes;
  last.playing = name !== null && frame.superpower === name;
}

/** Bytes the heap grew per frame over `count` frames, and whether a collection ran inside the window. */
async function bytesPerFrame(count: number, body: () => void): Promise<{ bytes: number; clean: boolean }> {
  gc!();
  gc!();
  await settle();
  const from = performance.now();
  const start = heap();
  for (let i = 0; i < count; i++) body();
  const end = heap();
  const to = performance.now();
  await settle();
  await settle();
  return { bytes: (end - start) / count, clean: !gcTimes.some((at) => at >= from && at <= to) };
}

// ── run ───────────────────────────────────────────────────────────────────

interface Move {
  name: string;
  ms: number;
  frames: number;
  playingShare: number;
  step: Stats;
  paint: Stats;
  /** Animator and painter together, per frame, microseconds. */
  total: Stats;
  writesPerFrame: number;
  attributesPerFrame: number;
  bytesPerFrame: number;
  bytesClean: boolean;
}

async function main(): Promise<void> {
  const names = SUPERPOWER_NAMES.filter((name) => only.size === 0 || only.has(name));
  const packsBytes = heapAfter - heapBefore;
  const source = sourceFingerprint(process.cwd());
  console.log(`Source: ${source.files} files, fingerprint ${source.hash} (${names.length} moves in this run).`);

  // 1. Idle baseline, superpowers off.
  const idleSim = makeSim({ seed: 7 });
  for (let i = 0; i < 90; i++) frameOf(idleSim, null);
  const idleStep = new Float64Array(IDLE_FRAMES);
  const idlePaint = new Float64Array(IDLE_FRAMES);
  const idleTotal = new Float64Array(IDLE_FRAMES);
  let idleWrites = 0;
  let idleAttributes = 0;
  for (let i = 0; i < IDLE_FRAMES; i++) {
    frameOf(idleSim, null);
    idleStep[i] = last.step;
    idlePaint[i] = last.paint;
    idleTotal[i] = last.step + last.paint;
    idleWrites += last.writes;
    idleAttributes += last.attributes;
  }
  const idleBytes = await bytesPerFrame(IDLE_FRAMES, () => frameOf(idleSim, null));

  // 2. Every move, back to back, one avatar.
  const sim = makeSim({ seed: 7, behavior: { superpowers: true } });
  for (let i = 0; i < 90; i++) frameOf(sim, null);
  gc!();
  gc!();
  await settle();
  const heapBeforeSequence = heap();
  const frameCount = names.reduce((sum, name) => sum + Math.ceil((SUPERPOWERS[name]?.ms ?? 0) / FRAME_MS), 0);
  const allStep = new Float64Array(frameCount);
  const allPaint = new Float64Array(frameCount);
  const allTotal = new Float64Array(frameCount);
  let at = 0;
  let allWrites = 0;
  let allAttributes = 0;
  let allPlaying = 0;
  const heapSeries: [number, number][] = [];
  // The largest size of each collection, in the first, middle and last third of the moves: a trend, not just a peak.
  const thirds = { first: new Map<string, number>(), middle: new Map<string, number>(), last: new Map<string, number>() };
  const moves: Move[] = [];
  for (let m = 0; m < names.length; m++) {
    const name = names[m]!;
    const def = SUPERPOWERS[name]!;
    sim.send({ type: 'superpower', name });
    const frames = Math.ceil(def.ms / FRAME_MS);
    const step = new Float64Array(frames);
    const paint = new Float64Array(frames);
    const total = new Float64Array(frames);
    let writesSum = 0;
    let attributesSum = 0;
    let playing = 0;
    for (let i = 0; i < frames; i++) {
      frameOf(sim, name);
      step[i] = last.step;
      paint[i] = last.paint;
      total[i] = last.step + last.paint;
      writesSum += last.writes;
      attributesSum += last.attributes;
      if (last.playing) playing++;
      allStep[at] = last.step;
      allPaint[at] = last.paint;
      allTotal[at] = last.step + last.paint;
      at++;
    }
    allWrites += writesSum;
    allAttributes += attributesSum;
    allPlaying += playing;
    // The heap, collected, every 20 moves: whether what the moves leave behind keeps growing.
    if (m % 20 === 19) {
      gc!();
      gc!();
      heapSeries.push([m + 1, heap()]);
    }
    const seen = new Map<string, number>();
    collections(sim.animator, 'animator', seen);
    collections(sim.engine, 'engine', seen);
    const third = m < names.length / 3 ? thirds.first : m >= (2 * names.length) / 3 ? thirds.last : thirds.middle;
    for (const [path, size] of seen) third.set(path, Math.max(third.get(path) ?? 0, size));
    moves.push({
      name,
      ms: def.ms,
      frames,
      playingShare: playing / frames,
      step: stats(step),
      paint: stats(paint),
      total: stats(total),
      writesPerFrame: writesSum / frames,
      attributesPerFrame: attributesSum / frames,
      bytesPerFrame: 0,
      bytesClean: true,
    });
  }
  console.log(`\nHeap after a full collection every 20 moves (MB): ${heapSeries.map(([n, bytes]) => `${n}: ${MB(bytes)}`).join(', ')}.`);
  // What the last move left, after an idle stretch: anything still held is a leak.
  for (let i = 0; i < TAIL_FRAMES; i++) frameOf(sim, null);
  gc!();
  gc!();
  await settle();
  const heapAfterTail = heap();
  const retained = new Map<string, number>();
  collections(sim.animator, 'animator', retained);
  collections(sim.engine, 'engine', retained);

  // 3. Garbage per frame, per move, from a fresh avatar that plays the same sequence.
  const alloc = makeSim({ seed: 7, behavior: { superpowers: true } });
  for (let i = 0; i < 90; i++) frameOf(alloc, null);
  for (const move of moves) {
    alloc.send({ type: 'superpower', name: move.name });
    const result = await bytesPerFrame(move.frames, () => frameOf(alloc, move.name));
    move.bytesPerFrame = result.bytes;
    move.bytesClean = result.clean;
  }

  // ── report ──────────────────────────────────────────────────────────────

  console.log('\n### Superpowers: module load (heap before and after the packs and sprites evaluate)\n');
  console.log(`| what | heap MB |\n| --- | ---: |\n| before the packs | ${MB(heapBefore)} |\n| after the packs and sprites | ${MB(heapAfter)} |\n| the superpower modules, ${SUPERPOWER_NAMES.length} moves | +${MB(packsBytes)} |`);

  const totals = stats(allTotal);
  const row = (label: string, s: Stats): string => `| ${label} | ${fmt(s.mean)} | ${fmt(s.p95)} | ${fmt(s.p99)} | ${fmt(s.max)} |`;
  console.log('\n### Superpowers: per-frame JavaScript, node (µs). Animator.step() plus paintFrame() against a fake DOM\n');
  console.log('| situation | mean µs | p95 µs | p99 µs | max µs |\n| --- | ---: | ---: | ---: | ---: |');
  console.log(row('idle, superpowers off: animator', stats(idleStep)));
  console.log(row('idle, superpowers off: painter', stats(idlePaint)));
  console.log(row('idle, superpowers off: total', stats(idleTotal)));
  console.log(row(`every move back to back (${moves.length} moves, ${frameCount} frames): total`, totals));
  console.log(row('every move back to back: animator', stats(allStep)));
  console.log(row('every move back to back: painter', stats(allPaint)));
  console.log(`\nDOM writes per frame: idle ${fmt(idleWrites / IDLE_FRAMES)} (attributes ${fmt(idleAttributes / IDLE_FRAMES)}); moves ${fmt(allWrites / frameCount)} (attributes ${fmt(allAttributes / frameCount)}).`);
  console.log(`Garbage per frame (animator and painter): idle ${fmt(idleBytes.bytes, 0)} B${idleBytes.clean ? '' : ' ‡'}; moves, mean over moves ${fmt(moves.reduce((s, m) => s + m.bytesPerFrame, 0) / moves.length, 0)} B.`);
  console.log(`Frames in which the move reported itself playing: ${fmt((100 * allPlaying) / frameCount, 2)}%.`);

  const head = ['move', 'ms', 'mean µs', 'p95 µs', 'p99 µs', 'max µs', 'animator mean µs', 'painter mean µs', 'DOM writes/frame', 'garbage B/frame'];
  const line = (m: Move): string =>
    `| ${m.name} | ${m.ms} | ${fmt(m.total.mean)} | ${fmt(m.total.p95)} | ${fmt(m.total.p99)} | ${fmt(m.total.max)} | ${fmt(m.step.mean)} | ${fmt(m.paint.mean)} | ${fmt(m.writesPerFrame)} | ${fmt(m.bytesPerFrame, 0)}${m.bytesClean ? '' : ' ‡'} |`;
  const table = (title: string, list: Move[]): void => {
    console.log(`\n### ${title}\n\n| ${head.join(' | ')} |\n|${head.map((_, i) => (i === 0 ? ' --- ' : ' ---: ')).join('|')}|`);
    for (const m of list) console.log(line(m));
  };
  const byMean = [...moves].sort((a, b) => b.total.mean - a.total.mean);
  const byP95 = [...moves].sort((a, b) => b.total.p95 - a.total.p95);
  table('Superpowers: the 10 costliest moves by mean per-frame cost (node)', byMean.slice(0, 10));
  table('Superpowers: the 10 costliest moves by p95 per-frame cost (node)', byP95.slice(0, 10));
  const cheapest = byMean[byMean.length - 1];
  if (cheapest) console.log(`\nCheapest by mean: ${cheapest.name}, ${fmt(cheapest.total.mean)} µs.`);

  console.log('\n### Superpowers: heap across the whole sequence (after a full collection)\n');
  console.log(`| when | heap MB |\n| --- | ---: |\n| before the first move | ${MB(heapBeforeSequence)} |\n| after every move and ${TAIL_FRAMES / 60} s idle | ${MB(heapAfterTail)} |\n| change | ${MB(heapAfterTail - heapBeforeSequence)} |`);
  console.log('\n### Superpowers: collections the animator and engine keep (largest size in each third of the moves, and after the idle tail)\n');
  const keys = [...new Set([...thirds.first.keys(), ...thirds.middle.keys(), ...thirds.last.keys(), ...retained.keys()])]
    .filter((key) => (thirds.first.get(key) ?? 0) + (thirds.middle.get(key) ?? 0) + (thirds.last.get(key) ?? 0) + (retained.get(key) ?? 0) > 0)
    .sort();
  console.log('| collection | first third | middle third | last third | after the tail |\n| --- | ---: | ---: | ---: | ---: |');
  for (const key of keys) console.log(`| ${key} | ${thirds.first.get(key) ?? 0} | ${thirds.middle.get(key) ?? 0} | ${thirds.last.get(key) ?? 0} | ${retained.get(key) ?? 0} |`);
  const grew = keys.filter((key) => (thirds.last.get(key) ?? 0) > Math.max(thirds.first.get(key) ?? 0, thirds.middle.get(key) ?? 0) + 2);
  console.log(`\nGrew from the first third to the last: ${grew.length === 0 ? 'none' : grew.join(', ')}.`);

  if (jsonOut) {
    writeFileSync(
      jsonOut,
      JSON.stringify(
        {
          moduleBytes: packsBytes,
          idle: { total: stats(idleTotal), step: stats(idleStep), paint: stats(idlePaint), bytesPerFrame: idleBytes.bytes },
          sequence: { total: totals, frames: frameCount },
          heap: { beforeSequence: heapBeforeSequence, afterTail: heapAfterTail },
          retained: Object.fromEntries(retained),
          moves,
        },
        null,
        2,
      ),
    );
    console.log(`\n(saved ${jsonOut})`);
  }
}

await main();
