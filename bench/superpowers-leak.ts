/**
 * Does playing superpowers leave memory behind? Plays every move, back to
 * back, several times over, keeping nothing per frame, and collects the heap
 * after each pass. Growth in the first pass and none after is a cache filling
 * once (drawings built the first time a move plays); growth every pass is a leak.
 *
 *   node bench/run.mjs --superpowers-leak [--passes 3]
 */
import { writeHeapSnapshot } from 'node:v8';
import './all-superpowers';
import { SUPERPOWERS, SUPERPOWER_NAMES } from '../src/core/superpowers';
import { createPaintCache, paintFrame, type PaintNodes } from '../src/react/Maru';
import { FakeElement, fakeNodes, installFakeDocument } from './fake-dom';
import { FRAME_MS, makeSim } from './sim';

const args = process.argv.slice(2);
const at = args.indexOf('--passes');
const PASSES = at >= 0 ? Number(args[at + 1]) || 3 : 3;
const gc = (globalThis as { gc?: () => void }).gc;
if (!gc) throw new Error('run under node --expose-gc (node bench/run.mjs --superpowers-leak does this)');
const MB = (bytes: number): string => (bytes / 1e6).toFixed(2);
const heap = (): number => {
  gc!();
  gc!();
  return process.memoryUsage().heapUsed;
};

installFakeDocument();
const root = new FakeElement('div') as unknown as HTMLElement;
const nodes = fakeNodes() as unknown as PaintNodes;
const cache = createPaintCache();
const sim = makeSim({ behavior: { superpowers: true } });
const frame = (): void => {
  sim.t += FRAME_MS;
  paintFrame(root, nodes, cache, sim.animator.step(sim.engine));
};

/** Every element and attribute under the painted nodes: whether the drawing itself grows. */
const walk = (visit: (el: FakeElement) => void): void => {
  const seen = new Set<FakeElement>();
  const go = (el: FakeElement | null): void => {
    if (!el || seen.has(el)) return;
    seen.add(el);
    visit(el);
    for (const child of el.childNodes) go(child);
  };
  go(root as unknown as FakeElement);
  for (const node of Object.values(nodes)) go(node as unknown as FakeElement);
};
const drawn = (): number => {
  let n = 0;
  walk(() => n++);
  return n;
};
const attrs = (): number => {
  let n = 0;
  walk((el) => (n += el.attributes.size + Object.keys(el.style).length));
  return n;
};

for (let i = 0; i < 120; i++) frame();
const start = heap();
console.log(`${SUPERPOWER_NAMES.length} moves, ${PASSES} passes. Heap after collection, MB:`);
console.log(`  before: ${MB(start)}`);
let previous = start;
for (let pass = 1; pass <= PASSES; pass++) {
  for (const name of SUPERPOWER_NAMES) {
    sim.send({ type: 'superpower', name });
    const frames = Math.ceil((SUPERPOWERS[name]?.ms ?? 0) / FRAME_MS) + 30;
    for (let i = 0; i < frames; i++) frame();
  }
  for (let i = 0; i < 600; i++) frame();
  const now = heap();
  console.log(`  after pass ${pass}: ${MB(now)}  (${now >= previous ? '+' : ''}${MB(now - previous)}), ${drawn()} elements, ${attrs()} attributes`);
  previous = now;
  if (process.env.MARU_SNAP) writeHeapSnapshot(`${process.env.MARU_SNAP}-${pass}.heapsnapshot`);
}
