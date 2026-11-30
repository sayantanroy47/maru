#!/usr/bin/env node
/**
 * Where the browser's time goes: builds bench/perf.html, runs each situation
 * in headless Chrome, records a DevTools trace over the measuring window and
 * adds up each trace event's own time (its time minus its children's), by
 * thread. That splits the main thread's work into script, style, layout,
 * paint and the rest, and shows the raster and compositor work beside it.
 *
 *   node bench/trace.mjs [--only idle,busy] [--seconds 3] [--size 44] [--css "<rules>"] [--swap <dir>] [--window] [--label name] [--top 12] [--json out.json] [--raw <prefix>]
 *
 * `--raw <prefix>` also writes each situation's trace to `<prefix>-<situation>.json`, which
 * DevTools' Performance panel and ui.perfetto.dev open.
 * `--css` adds a style sheet to the page before it is measured, to switch an
 * effect off and see what it cost, for example `--css "*{transition:none!important}"`.
 * `--swap <dir>` builds with the files in <dir> in place of the source files of
 * the same name, as `bench/browser.mjs` does. `--no-build` reuses the last build.
 * The first situation measured runs a little high; `empty` first absorbs that.
 *
 * Headless Chrome composites and draws in software, so its compositor and GPU
 * process figures are CPU work that a real window hands to the graphics card.
 * `--window` measures in a real window instead, as an Electron app would draw:
 * it opens on screen for the run, and is kept drawing even when covered.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { build } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? (args[index + 1] ?? fallback) : fallback;
};
const seconds = Number(arg('seconds', '3'));
const size = Number(arg('size', '44'));
const css = arg('css', '');
const label = arg('label', css ? 'with css' : 'as shipped');
const top = Number(arg('top', '12'));
const jsonOut = arg('json', '');
const rawOut = arg('raw', '');
const noBuild = args.includes('--no-build');
const windowed = args.includes('--window');
const swapDir = arg('swap', '') ? resolve(arg('swap', '')) : null;
const swapped = swapDir ? new Set(readdirSync(swapDir)) : new Set();
const SCENARIOS = (arg('only', '') || 'empty,idle,thinking,busy,powered,needs,pastime,asleep').split(',');

// ── build and serve ───────────────────────────────────────────────────────

const outDir = join(root, 'node_modules', '.cache', 'maru-trace');
if (!noBuild || !existsSync(join(outDir, 'bench', 'perf.html'))) {
  await build({
    configFile: false,
    root,
    base: './',
    logLevel: 'warn',
    plugins: [
      react(),
      {
        name: 'swap',
        enforce: 'pre',
        load(id) {
          const name = basename(id);
          if (!swapDir || !swapped.has(name) || !id.replaceAll('\\', '/').includes('/src/')) return null;
          return readFileSync(join(swapDir, name), 'utf8');
        },
      },
    ],
    build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 4_000, rollupOptions: { input: join(root, 'bench', 'perf.html') }, minify: true },
  });
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((request, response) => {
  const path = join(outDir, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (!path.startsWith(outDir) || !existsSync(path)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(readFileSync(path));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}/bench/perf.html`;

// ── browser ───────────────────────────────────────────────────────────────

const browserPath = [
  process.env.LOOK_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));
if (!browserPath) throw new Error('No Chromium browser found. Set LOOK_BROWSER to one.');
const profile = mkdtempSync(join(tmpdir(), 'maru-trace-'));
const chrome = spawn(
  browserPath,
  [
    ...(windowed
      ? ['--window-position=80,80', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding']
      : ['--headless=new', '--hide-scrollbars']),
    '--no-first-run',
    '--no-default-browser-check',
    // A fresh profile otherwise spends its first minute fetching components and starting extensions,
    // which an Electron app never does, and which shares the CPU with what is measured.
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-extensions',
    '--disable-component-extensions-with-background-pages',
    '--disable-default-apps',
    '--disable-sync',
    `--user-data-dir=${profile}`,
    '--window-size=400,300',
    '--remote-debugging-port=0',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let port = null;
for (let i = 0; i < 200 && port === null; i++) {
  const file = join(profile, 'DevToolsActivePort');
  try {
    if (existsSync(file)) port = Number(readFileSync(file, 'utf8').split('\n')[0]) || null;
  } catch {
    port = null;
  }
  if (port === null) await sleep(50);
}
if (!port) {
  chrome.kill();
  server.close();
  throw new Error('The browser did not open its debugging port.');
}
const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
// Tracing is a browser-wide domain, so talk to the browser target, and to the page for the rest.
const connect = async (url) => {
  const socket = new WebSocket(url);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });
  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.id && pending.has(data.id)) {
      pending.get(data.id)(data);
      pending.delete(data.id);
    } else if (data.method) listeners.get(data.method)?.(data.params);
  };
  return {
    socket,
    on: (method, run) => listeners.set(method, run),
    call: (method, params = {}) =>
      new Promise((done) => {
        const id = nextId++;
        pending.set(id, done);
        socket.send(JSON.stringify({ id, method, params }));
      }),
  };
};
const browser = await connect(version.webSocketDebuggerUrl);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = await connect(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
const evaluate = async (expression) => (await page.call('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;
await page.call('Page.enable');

const CATEGORIES = [
  'toplevel',
  'devtools.timeline',
  'disabled-by-default-devtools.timeline',
  'disabled-by-default-devtools.timeline.frame',
  'blink',
  'cc',
  'viz',
  'gpu',
  'v8',
  'disabled-by-default-v8.gc',
];

/** CPU time each process has used so far, in ms, as the browser counts it: no tracing running. */
async function cpuTimes() {
  const info = (await browser.call('SystemInfo.getProcessInfo')).result?.processInfo ?? [];
  return new Map(info.map(({ id, type, cpuTime }) => [id, { type, ms: cpuTime * 1000 }]));
}

/**
 * CPU each kind of process used between two readings, ms per second. Only processes alive at both count: a
 * navigation can hand the page to a new renderer, and a process's whole life is not this window's work.
 */
function cpuUsed(from, to, seconds) {
  const byType = {};
  for (const [id, { type, ms }] of to) {
    const before = from.get(id);
    if (before) byType[type] = (byType[type] ?? 0) + (ms - before.ms) / seconds;
  }
  return byType;
}

async function trace(ms) {
  const events = [];
  let complete;
  const finished = new Promise((done) => (complete = done));
  browser.on('Tracing.dataCollected', (params) => events.push(...params.value));
  browser.on('Tracing.tracingComplete', () => complete());
  // A raw trace is for reading by hand, so it says where each timer and frame request came from.
  const categories = rawOut ? [...CATEGORIES, 'disabled-by-default-devtools.timeline.stack', 'input', 'benchmark'] : CATEGORIES;
  await browser.call('Tracing.start', { traceConfig: { includedCategories: categories, recordMode: 'recordContinuously' }, transferMode: 'ReportEvents' });
  const startedAt = performance.now();
  await sleep(ms);
  const wall = performance.now() - startedAt;
  await browser.call('Tracing.end');
  await finished;
  return { events, wall };
}

/** Each complete event's own time, in µs, by thread name and event name. */
function selfTimes(events) {
  const threadName = new Map();
  const processName = new Map();
  for (const e of events) {
    if (e.ph !== 'M') continue;
    if (e.name === 'thread_name') threadName.set(`${e.pid}:${e.tid}`, e.args.name);
    if (e.name === 'process_name') processName.set(e.pid, e.args.name);
  }
  // Turn B/E pairs into complete events so everything nests the same way.
  const byThread = new Map();
  const open = new Map();
  for (const e of events) {
    const key = `${e.pid}:${e.tid}`;
    let list = byThread.get(key);
    if (!list) byThread.set(key, (list = []));
    if (e.ph === 'X' && typeof e.dur === 'number') list.push({ name: e.name, ts: e.ts, dur: e.dur });
    else if (e.ph === 'B') {
      let stack = open.get(key);
      if (!stack) open.set(key, (stack = []));
      stack.push(e);
    } else if (e.ph === 'E') {
      const begun = open.get(key)?.pop();
      if (begun) list.push({ name: begun.name, ts: begun.ts, dur: e.ts - begun.ts });
    }
  }
  const out = new Map();
  const counts = new Map();
  /** How many times each event ran, by thread: how many frames each stage of the pipeline made. */
  const tally = new Map();
  for (const [key, list] of byThread) {
    list.sort((a, b) => a.ts - b.ts || b.dur - a.dur);
    const stack = [];
    const own = new Map();
    const credit = (item) => own.set(item.name, (own.get(item.name) ?? 0) + item.self);
    for (const item of list) {
      while (stack.length && stack[stack.length - 1].ts + stack[stack.length - 1].dur <= item.ts) credit(stack.pop());
      item.self = item.dur;
      if (stack.length) stack[stack.length - 1].self -= Math.min(item.dur, stack[stack.length - 1].ts + stack[stack.length - 1].dur - item.ts);
      stack.push(item);
    }
    while (stack.length) credit(stack.pop());
    const pid = Number(key.split(':')[0]);
    const thread = `${processName.get(pid) ?? pid} / ${threadName.get(key) ?? key}`;
    counts.set(thread, (counts.get(thread) ?? 0) + list.filter((item) => item.name === 'Commit').length);
    const merged = out.get(thread) ?? new Map();
    for (const [name, us] of own) merged.set(name, (merged.get(name) ?? 0) + us);
    out.set(thread, merged);
    const times = tally.get(thread) ?? new Map();
    for (const item of list) times.set(item.name, (times.get(item.name) ?? 0) + 1);
    tally.set(thread, times);
  }
  return { out, counts, tally };
}

/** The gaps, in ms, between frames handed to the display: how evenly they came. */
function presentGaps(events) {
  const at = events
    .filter((e) => e.name === 'SkiaOutputSurfaceImplOnGpu::SwapBuffers' && (e.ph === 'X' || e.ph === 'B'))
    .map((e) => e.ts / 1000)
    .sort((a, b) => a - b);
  return at.slice(1).map((t, i) => t - at[i]);
}

// Names as Chrome 14x writes them. The Blink.*.UpdateTime events wrap the same phases.
const BUCKETS = [
  ['garbage collection', /GC|Scavenge|MarkCompact|MinorGC|MajorGC/i],
  [
    'script',
    /^(FunctionCall|EvaluateScript|v8\.|V8\.|RunMicrotasks|TimerFire|TimerBase::run|FireAnimationFrame|FrameRequestCallbackCollection|PageAnimator::serviceScriptedAnimations|AsyncTask Run|BlinkScheduler_PerformMicrotaskCheckpoint|EventDispatch|FireIdleCallback|ParseHTML)/,
  ],
  ['style', /^(UpdateLayoutTree|RecalculateStyles|ScheduleStyleRecalculation|ParseAuthorStyleSheet|Document::updateStyle|Document::recalcStyle|StyleEngine|Blink\.Style)/],
  ['css animations', /^(Blink\.Animate|Animation|DocumentAnimations)/],
  ['layout', /^(Layout$|Layout |UpdateLayout|LocalFrameView::performLayout|LocalFrameView::UpdateStyleAndLayout|LocalFrameView::RunStyleAndLayoutLifecyclePhases|Blink\.Layout|InvalidateLayout)/],
  [
    'paint',
    /^(PrePaint|Paint|PaintImage|Layerize|UpdateLayer|PaintArtifactCompositor|LocalFrameView::Run(Pre)?PaintLifecyclePhase|Blink\.(Pre)?Paint|Blink\.CompositingInputs|CullRectUpdate|LayerTreeHost::DoUpdateLayers|DisplayItemList)/,
  ],
  ['accessibility', /Accessibility|^Ax/],
  ['commit / frame', /^(Commit|ProxyMain|LayerTreeHost|WebFrameWidgetImpl|MainFrameAborted|LocalFrameView::ScheduleAnimation|BeginMainThreadFrame|ScheduledActionCommit)/],
  ['hit test', /^HitTest/],
  ['task overhead', /^(RunTask|ThreadControllerImpl::RunTask|Receive mojo|SimpleWatcher|Closed mojo|ThreadPool_RunTask)/],
];
const bucketOf = (name) => BUCKETS.find(([, test]) => test.test(name))?.[0] ?? 'other';

// ── run ───────────────────────────────────────────────────────────────────

// A first trace carries the browser's own start-up work; take it on a page that is not measured.
await page.call('Page.navigate', { url: `${base}?scenario=empty&seconds=1` });
await sleep(500);
await trace(500);
// And the browser goes on starting up for a while after its first page: wait until it has, or 30 s.
{
  const quietMs = 40;
  const waitedFrom = performance.now();
  let used = Infinity;
  while (used > quietMs && performance.now() - waitedFrom < 30_000) {
    const from = await cpuTimes();
    const at = performance.now();
    await sleep(1000);
    const byType = cpuUsed(from, await cpuTimes(), (performance.now() - at) / 1000);
    used = Object.values(byType).reduce((a, b) => a + b, 0);
  }
  console.log(`The browser settled to ${used.toFixed(0)} ms/s of CPU after ${((performance.now() - waitedFrom) / 1000).toFixed(0)} s.`);
}

// Only the page's renderer and the GPU process: the rest is the browser looking after itself.
const RELEVANT = /^(Renderer|GPU Process) \//;
const results = {};
for (const scenario of SCENARIOS) {
  await page.call('Page.navigate', { url: `${base}?scenario=${scenario}&size=${size}&seconds=${2 * seconds + 2}` });
  for (let i = 0; i < 400; i++) {
    await sleep(25);
    if ((await evaluate('document.readyState')) === 'complete') break;
  }
  // A pointer passing over the window would be input for the page to handle at every refresh, and a frame
  // for the display at each: more than a resting avatar costs. The window is on screen, so shut input out.
  const ignored = await page.call('Input.setIgnoreInputEvents', { ignore: true });
  if (ignored.error) console.warn(`Input still reaches the page (${ignored.error.message}): keep the pointer off the window.`);
  if (css) await evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s); })()`);
  // The page warms up for 1.5 s; measure inside its own window. First the CPU each process uses with nothing
  // watching, then a trace of where it goes, so the page runs for both.
  await sleep(1700);
  const cpuFrom = await cpuTimes();
  const cpuStartedAt = performance.now();
  await sleep(seconds * 1000);
  const cpuTo = await cpuTimes();
  const cpu = cpuUsed(cpuFrom, cpuTo, (performance.now() - cpuStartedAt) / 1000);
  const { events, wall } = await trace(seconds * 1000);
  if (rawOut) writeFileSync(`${rawOut}-${scenario}.json`, JSON.stringify({ traceEvents: events }));
  const { out: times, counts, tally } = selfTimes(events);
  const perSecond = (us) => us / 1000 / (wall / 1000);
  const threads = {};
  for (const [thread, names] of times) {
    // The vsync thread waits for the display, and its "work" is that wait.
    if (!RELEVANT.test(thread) || /GpuVSyncThread/.test(thread)) continue;
    const total = [...names.values()].reduce((a, b) => a + b, 0);
    if (perSecond(total) < 0.5) continue;
    const buckets = {};
    for (const [name, us] of names) buckets[bucketOf(name)] = (buckets[bucketOf(name)] ?? 0) + perSecond(us);
    const topNames = [...names].sort((a, b) => b[1] - a[1]).slice(0, top).map(([name, us]) => [name, perSecond(us)]);
    const often = [...(tally.get(thread) ?? [])].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([name, n]) => [name, n / (wall / 1000)]);
    threads[thread] = { msPerSec: perSecond(total), buckets, top: topNames, often };
  }
  // Main-thread frames that reached the compositor: one commit each.
  const commits = (counts.get('Renderer / CrRendererMain') ?? 0) / (wall / 1000);
  // Frames handed to the display, and how evenly: a gap half as long again as the usual one is a late frame.
  const gaps = presentGaps(events).sort((a, b) => a - b);
  const usual = gaps[gaps.length >> 1] ?? 0;
  const presents = {
    perSec: gaps.length / (wall / 1000),
    usualGapMs: usual,
    p95GapMs: gaps[Math.floor(gaps.length * 0.95)] ?? 0,
    latePercent: gaps.length ? (100 * gaps.filter((gap) => gap > usual * 1.5).length) / gaps.length : 0,
  };
  // The page's own count of animation-frame callbacks, and of those that drew, over its measuring window.
  let perf = null;
  for (let i = 0; i < 200 && !perf; i++) {
    await sleep(25);
    perf = await evaluate('window.__perf ? JSON.stringify(window.__perf) : null');
  }
  perf = perf ? JSON.parse(perf) : null;
  const callbacks = perf ? { perSec: perf.frames / (2 * seconds + 2), drawnPerSec: perf.drawn / (2 * seconds + 2) } : null;
  results[scenario] = { wallMs: wall, cpu, commitsPerSec: commits, callbacks, presents, threads };
}

browser.socket.close();
page.socket.close();
chrome.kill();
server.close();
await sleep(300);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {
  // The browser may still be letting go of it.
}

// ── report ────────────────────────────────────────────────────────────────

const f = (n) => (n >= 10 ? n.toFixed(0) : n.toFixed(1));
console.log(`\n## Trace: ${label}, ${size} px, ${seconds} s per situation, ${version.Browser}, ${windowed ? 'in a window' : 'headless'}\n`);
const bucketNames = [...BUCKETS.map(([name]) => name), 'other'];
const mainOf = (r) => Object.entries(r.threads).find(([thread]) => /Renderer.*CrRendererMain/.test(thread));
const types = [...new Set(Object.values(results).flatMap((r) => Object.keys(r.cpu)))].sort();
console.log(`CPU each kind of process used, with no trace running, ms per second (1000 is one core):\n`);
console.log(`| situation | total | ${types.join(' | ')} |`);
console.log(`| --- | ---: | ${types.map(() => '---:').join(' | ')} |`);
for (const [scenario, r] of Object.entries(results)) {
  const total = Object.values(r.cpu).reduce((a, b) => a + b, 0);
  console.log(`| ${scenario} | ${f(total)} | ${types.map((type) => f(r.cpu[type] ?? 0)).join(' | ')} |`);
}
console.log(`\nRenderer main thread, while traced, ms per second:\n`);
console.log(`| situation | commits/s | total | ${bucketNames.join(' | ')} |`);
console.log(`| --- | ---: | ---: | ${bucketNames.map(() => '---:').join(' | ')} |`);
for (const [scenario, r] of Object.entries(results)) {
  const main = mainOf(r)?.[1];
  if (!main) continue;
  console.log(`| ${scenario} | ${f(r.commitsPerSec)} | ${f(main.msPerSec)} | ${bucketNames.map((b) => f(main.buckets[b] ?? 0)).join(' | ')} |`);
}
console.log(`\nFrames per second, and how evenly they reached the display:\n`);
console.log(`| situation | frame callbacks | of which drew | main-thread commits | shown | usual gap, ms | 95th gap, ms | late, % |`);
console.log(`| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |`);
for (const [scenario, r] of Object.entries(results)) {
  console.log(
    `| ${scenario} | ${r.callbacks ? f(r.callbacks.perSec) : '-'} | ${r.callbacks ? f(r.callbacks.drawnPerSec) : '-'} | ${f(r.commitsPerSec)} | ${f(r.presents.perSec)} | ${f(r.presents.usualGapMs)} | ${f(r.presents.p95GapMs)} | ${f(r.presents.latePercent)} |`,
  );
}
console.log(`\nEvery thread doing more than 0.5 ms per second, ms per second:\n`);
const allThreads = [...new Set(Object.values(results).flatMap((r) => Object.keys(r.threads)))].sort();
console.log(`| thread | ${Object.keys(results).join(' | ')} |`);
console.log(`| --- | ${Object.keys(results).map(() => '---:').join(' | ')} |`);
for (const thread of allThreads) console.log(`| ${thread} | ${Object.values(results).map((r) => f(r.threads[thread]?.msPerSec ?? 0)).join(' | ')} |`);
for (const [scenario, r] of Object.entries(results)) {
  console.log(`\n### ${scenario}: costliest events by own time, ms per second`);
  for (const [thread, t] of Object.entries(r.threads)) {
    if (t.msPerSec < 2) continue;
    console.log(`\n${thread} (${f(t.msPerSec)} ms/s): ${t.top.map(([name, ms]) => `${name} ${f(ms)}`).join(', ')}`);
  }
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ label, size, seconds, results }, null, 2));
