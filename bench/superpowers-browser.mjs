#!/usr/bin/env node
/**
 * Superpowers in a real browser: what each special move costs the main thread
 * per frame, the DOM nodes it puts on the page, and the JavaScript heap with
 * superpowers off, switched on with nothing played, and after every move has
 * played once and the avatar has been idle again.
 *
 *   node bench/superpowers-browser.mjs [--seconds 8] [--tail 10] [--size 44]
 *                                      [--only a,b] [--json out.json]
 *
 * Builds bench/superpowers.html with production React, serves it and runs it
 * in headless Chrome (or Edge; LOOK_BROWSER picks another Chromium). Every run
 * starts a browser of its own: heap readings drift upwards when pages follow
 * one another in the same browser, so no run inherits another's memory.
 *
 *   off       superpowers off, idle for --seconds: the baseline
 *   on        superpowers on, idle for --seconds: the cost of the switch alone
 *   play      every superpower once, back to back, each for its own length,
 *             then --tail seconds of idle. Chrome's metrics are read at every
 *             move boundary, so each move gets its own main-thread numbers.
 *
 * The play run takes about as long as the moves do (about 20 minutes for all
 * 160). Main-thread time is Chrome's own TaskDuration, which covers script,
 * style, layout and everything else on the thread; raster and compositing run
 * elsewhere and are not counted. The avatar's own per-frame JavaScript (mean and
 * p95) is timed in the page.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import { sourceFingerprint } from './source-fingerprint.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = sourceFingerprint(root);
console.log(`Source: ${source.files} files, fingerprint ${source.hash}.`);

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? (args[index + 1] ?? fallback) : fallback;
};
const idleSeconds = Number(arg('seconds', '8'));
const tailSeconds = Number(arg('tail', '10'));
const size = Number(arg('size', '44'));
const only = arg('only', '');
const jsonOut = arg('json', '');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// ── build and serve ───────────────────────────────────────────────────────

const outDir = join(root, 'node_modules', '.cache', 'maru-superpowers');
await build({
  configFile: false,
  root,
  base: './',
  logLevel: 'warn',
  plugins: [react()],
  build: {
    outDir,
    emptyOutDir: true,
    chunkSizeWarningLimit: 4_000,
    rollupOptions: { input: join(root, 'bench', 'superpowers.html') },
    minify: true,
  },
});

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
const base = `http://127.0.0.1:${server.address().port}/bench/superpowers.html`;

// ── a browser of its own ──────────────────────────────────────────────────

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

async function session() {
  const profile = mkdtempSync(join(tmpdir(), 'maru-super-'));
  const chrome = spawn(
    browserPath,
    ['--headless=new', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', `--user-data-dir=${profile}`, '--window-size=400,300', '--remote-debugging-port=0', 'about:blank'],
    { stdio: 'ignore' },
  );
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
    throw new Error('The browser did not open its debugging port.');
  }
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find((target) => target.type === 'page');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });
  let nextId = 1;
  const pending = new Map();
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.id && pending.has(data.id)) {
      pending.get(data.id)(data);
      pending.delete(data.id);
    }
  };
  const call = (method, params = {}) =>
    new Promise((done) => {
      const id = nextId++;
      pending.set(id, done);
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => (await call('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;
  const metrics = async () => {
    const { result } = await call('Performance.getMetrics');
    return Object.fromEntries(result.metrics.map((metric) => [metric.name, metric.value]));
  };
  /** A full collection, then the heap in use. */
  const heapAfterGc = async () => {
    await call('HeapProfiler.collectGarbage');
    await sleep(100);
    await call('HeapProfiler.collectGarbage');
    return (await metrics()).JSHeapUsedSize;
  };
  await call('Page.enable');
  await call('Performance.enable');
  await call('HeapProfiler.enable');
  const openPage = async (query) => {
    await call('Page.navigate', { url: `${base}?${query}` });
    // Wait for the new page itself, in its warm-up.
    for (let i = 0; i < 400; i++) {
      if (await evaluate("Boolean(window.__superLive) && window.__superLive.phase === 'warmup'")) return;
      await sleep(25);
    }
    throw new Error(`The page did not start (${query}).`);
  };
  const close = async () => {
    socket.close();
    chrome.kill();
    await sleep(300);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      // The browser may still be letting go of it.
    }
  };
  return { evaluate, metrics, heapAfterGc, openPage, close };
}

/** Chrome's counter over a window, per frame, in milliseconds. */
const per = (end, start, name, frames) => ((end[name] - start[name]) * 1000) / Math.max(1, frames);

/** One idle run of `query`, measured for `idleSeconds` after the page's own warm-up. */
async function idleRun(query) {
  const s = await session();
  try {
    await s.openPage(query);
    // The page warms up for two seconds before it measures; the heap reading is taken during that warm-up.
    await sleep(1000);
    const heapStart = await s.heapAfterGc();
    let windowStart = null;
    for (let i = 0; i < 2_000; i++) {
      await sleep(25);
      const phase = (await s.evaluate('window.__superLive && window.__superLive.phase')) ?? 'warmup';
      if (phase === 'measuring' && !windowStart) windowStart = await s.metrics();
      if (phase === 'done') break;
    }
    const windowEnd = await s.metrics();
    const summary = await s.evaluate('window.__super');
    const heapEnd = await s.heapAfterGc();
    if (!windowStart || !summary) throw new Error(`The idle run did not finish (${query}).`);
    const frames = summary.moves[0].frames;
    const seconds = Math.max(1e-6, windowEnd.Timestamp - windowStart.Timestamp);
    return {
      frames,
      framesPerSecond: frames / seconds,
      mainThreadMsPerFrame: per(windowEnd, windowStart, 'TaskDuration', frames),
      mainThreadMsPerSecond: ((windowEnd.TaskDuration - windowStart.TaskDuration) * 1000) / seconds,
      scriptMsPerFrame: per(windowEnd, windowStart, 'ScriptDuration', frames),
      styleMsPerFrame: per(windowEnd, windowStart, 'RecalcStyleDuration', frames),
      layoutMsPerFrame: per(windowEnd, windowStart, 'LayoutDuration', frames),
      jsMeanMs: summary.moves[0].jsMeanMs,
      jsP95Ms: summary.moves[0].jsP95Ms,
      writesPerFrame: summary.moves[0].writesPerFrame,
      nodes: windowEnd.Nodes,
      heapMB: heapStart / 1e6,
      heapAfterMB: heapEnd / 1e6,
    };
  } finally {
    await s.close();
  }
}

/** Every move once, back to back, in one browser. */
async function playRun() {
  const s = await session();
  try {
    await s.openPage(`mode=play&tail=${tailSeconds}&size=${size}${only ? `&only=${only}` : ''}`);
    await sleep(1000);
    const heapStart = await s.heapAfterGc();
    const bounds = []; // one per move boundary: { index, snapshot }
    let lastIndex = null;
    const started = Date.now();
    for (;;) {
      await sleep(20);
      const live = await s.evaluate('window.__superLive');
      if (live && live.phase !== 'warmup' && live.index !== lastIndex) {
        lastIndex = live.index;
        bounds.push({ index: live.index, snapshot: await s.metrics() });
        if (bounds.length % 20 === 1) console.log(`  move ${live.index} (${Math.round((Date.now() - started) / 1000)} s)`);
      }
      if (live?.phase === 'done') break;
      if (Date.now() - started > 60 * 60_000) throw new Error('The play run did not finish in an hour.');
    }
    const end = await s.metrics();
    bounds.push({ index: 'done', snapshot: end });
    const summary = await s.evaluate('window.__super');
    const heapEnd = await s.heapAfterGc();
    if (!summary) throw new Error('The play run did not report.');
    return { bounds, end, summary, heapStart, heapEnd };
  } finally {
    await s.close();
  }
}

// ── run ───────────────────────────────────────────────────────────────────

const baseline = await idleRun(`mode=off&seconds=${idleSeconds}&size=${size}`);
console.log(`off, idle: ${baseline.mainThreadMsPerFrame.toFixed(3)} ms/frame main thread over ${baseline.frames} frames, heap ${baseline.heapMB.toFixed(2)} MB`);
const idleOn = await idleRun(`mode=off&supers=1&seconds=${idleSeconds}&size=${size}`);
console.log(`on, idle: ${idleOn.mainThreadMsPerFrame.toFixed(3)} ms/frame main thread over ${idleOn.frames} frames, heap ${idleOn.heapMB.toFixed(2)} MB`);

const { bounds, end, summary, heapStart, heapEnd } = await playRun();
const playEnd = end;

// Per move: the boundary where it starts to the boundary where the next one does.
const moves = [];
for (let k = 0; k < summary.moves.length; k++) {
  const from = bounds.find((b) => b.index === k)?.snapshot;
  const to = bounds.find((b, i) => i > 0 && bounds[i - 1].index === k)?.snapshot ?? playEnd;
  const pageMove = summary.moves[k];
  if (!from || !to || !pageMove) continue;
  const frames = Math.max(1, pageMove.frames);
  const seconds = Math.max(1e-6, to.Timestamp - from.Timestamp);
  moves.push({
    name: pageMove.name,
    ms: pageMove.ms,
    frames: pageMove.frames,
    framesPerSecond: pageMove.frames / seconds,
    drawnShare: pageMove.drawnShare,
    playingShare: pageMove.playingShare,
    mainThreadMsPerFrame: ((to.TaskDuration - from.TaskDuration) * 1000) / frames,
    mainThreadMsPerSecond: ((to.TaskDuration - from.TaskDuration) * 1000) / seconds,
    scriptMsPerFrame: per(to, from, 'ScriptDuration', frames),
    styleMsPerFrame: per(to, from, 'RecalcStyleDuration', frames),
    layoutMsPerFrame: per(to, from, 'LayoutDuration', frames),
    jsMeanMs: pageMove.jsMeanMs,
    jsP95Ms: pageMove.jsP95Ms,
    jsP99Ms: pageMove.jsP99Ms,
    writesPerFrame: pageMove.writesPerFrame,
    nodesPeak: pageMove.nodesPeak,
    nodesAtEnd: to.Nodes,
    heapNoGcMB: to.JSHeapUsedSize / 1e6,
  });
}
const sequence = moves.filter((m) => !m.name.startsWith('idle (after'));
const tail = moves.find((m) => m.name.startsWith('idle (after'));
const sumFrames = sequence.reduce((sum, m) => sum + m.frames, 0);
const weighted = (key) => sequence.reduce((sum, m) => sum + m[key] * m.frames, 0) / Math.max(1, sumFrames);
const overall = {
  moves: sequence.length,
  frames: sumFrames,
  mainThreadMsPerFrame: weighted('mainThreadMsPerFrame'),
  mainThreadMsPerSecond: weighted('mainThreadMsPerSecond'),
  scriptMsPerFrame: weighted('scriptMsPerFrame'),
  styleMsPerFrame: weighted('styleMsPerFrame'),
  layoutMsPerFrame: weighted('layoutMsPerFrame'),
  writesPerFrame: weighted('writesPerFrame'),
  jsMeanMs: summary.all.jsMeanMs,
  jsP95Ms: summary.all.jsP95Ms,
  jsP99Ms: summary.all.jsP99Ms,
  jsMaxMs: summary.all.jsMaxMs,
  nodesPeak: summary.nodesPeak,
  heapBeforeMB: heapStart / 1e6,
  heapAfterMB: heapEnd / 1e6,
  heapDeltaMB: (heapEnd - heapStart) / 1e6,
};

server.close();

// ── report ────────────────────────────────────────────────────────────────

const f = (value, digits = 2) => (Number.isFinite(value) ? value.toFixed(digits) : String(value));
console.log(`\n### Superpowers in a real browser: headless Chrome, production React, ${size} px, one browser per run\n`);
console.log('| run | frames | main thread ms/frame | main thread ms/s | script ms/frame | style ms/frame | layout ms/frame | avatar JS mean ms | avatar JS p95 ms | DOM writes/frame | DOM nodes | heap MB (after GC) |');
console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
const idleRow = (label, r) =>
  `| ${label} | ${r.frames} | ${f(r.mainThreadMsPerFrame, 3)} | ${f(r.mainThreadMsPerSecond, 1)} | ${f(r.scriptMsPerFrame, 3)} | ${f(r.styleMsPerFrame, 3)} | ${f(r.layoutMsPerFrame, 3)} | ${f(r.jsMeanMs, 3)} | ${f(r.jsP95Ms, 3)} | ${f(r.writesPerFrame, 1)} | ${r.nodes} | ${f(r.heapMB)} → ${f(r.heapAfterMB)} |`;
console.log(idleRow('superpowers off, idle', baseline));
console.log(idleRow('superpowers on, nothing played, idle', idleOn));
console.log(
  `| every move once (${overall.moves} moves) | ${overall.frames} | ${f(overall.mainThreadMsPerFrame, 3)} | ${f(overall.mainThreadMsPerSecond, 1)} | ${f(overall.scriptMsPerFrame, 3)} | ${f(overall.styleMsPerFrame, 3)} | ${f(overall.layoutMsPerFrame, 3)} | ${f(overall.jsMeanMs, 3)} | ${f(overall.jsP95Ms, 3)} | ${f(overall.writesPerFrame, 1)} | peak ${overall.nodesPeak} | ${f(overall.heapBeforeMB)} → ${f(overall.heapAfterMB)} |`,
);
if (tail) {
  console.log(
    `| idle after the last move (${tailSeconds} s) | ${tail.frames} | ${f(tail.mainThreadMsPerFrame, 3)} | ${f(tail.mainThreadMsPerSecond, 1)} | ${f(tail.scriptMsPerFrame, 3)} | ${f(tail.styleMsPerFrame, 3)} | ${f(tail.layoutMsPerFrame, 3)} | ${f(tail.jsMeanMs, 3)} | ${f(tail.jsP95Ms, 3)} | ${f(tail.writesPerFrame, 1)} | ${tail.nodesAtEnd} | ${f(tail.heapNoGcMB)} (no GC) |`,
  );
}

const head = ['move', 'ms', 'frames', 'main thread ms/frame', 'script', 'style', 'layout', 'avatar JS mean ms', 'avatar JS p95 ms', 'DOM writes/frame', 'DOM nodes peak'];
const line = (m) =>
  `| ${m.name} | ${m.ms} | ${m.frames} | ${f(m.mainThreadMsPerFrame, 3)} | ${f(m.scriptMsPerFrame, 3)} | ${f(m.styleMsPerFrame, 3)} | ${f(m.layoutMsPerFrame, 3)} | ${f(m.jsMeanMs, 3)} | ${f(m.jsP95Ms, 3)} | ${f(m.writesPerFrame, 1)} | ${m.nodesPeak} |`;
const table = (title, list) => {
  console.log(`\n### ${title}\n\n| ${head.join(' | ')} |\n|${head.map((_, i) => (i === 0 ? ' --- ' : ' ---: ')).join('|')}|`);
  for (const m of list) console.log(line(m));
};
table('The 10 costliest moves by mean main-thread time per frame', [...sequence].sort((a, b) => b.mainThreadMsPerFrame - a.mainThreadMsPerFrame).slice(0, 10));
table("The 10 costliest moves by p95 of the avatar's own per-frame JavaScript", [...sequence].sort((a, b) => b.jsP95Ms - a.jsP95Ms).slice(0, 10));
const busiest = [...sequence].sort((a, b) => b.nodesPeak - a.nodesPeak).slice(0, 5);
console.log(`\nMost DOM nodes at once: ${busiest.map((m) => `${m.name} ${m.nodesPeak}`).join(', ')}.`);
const hungriest = [...sequence].sort((a, b) => b.writesPerFrame - a.writesPerFrame).slice(0, 5);
console.log(`Most attribute writes per frame: ${hungriest.map((m) => `${m.name} ${f(m.writesPerFrame, 1)}`).join(', ')}.`);
console.log(
  `\nHeap, after a full collection each time, in a fresh browser: superpowers off ${f(baseline.heapMB)} MB; on, nothing played ${f(idleOn.heapMB)} MB; on, before the first move ${f(overall.heapBeforeMB)} MB; after every move and the ${tailSeconds} s idle ${f(overall.heapAfterMB)} MB (change over the moves ${f(overall.heapDeltaMB)} MB).`,
);

if (jsonOut) {
  writeFileSync(jsonOut, JSON.stringify({ source, baseline, idleOn, overall, moves, tail: tail ?? null }, null, 2));
  console.log(`\n(saved ${jsonOut})`);
}
