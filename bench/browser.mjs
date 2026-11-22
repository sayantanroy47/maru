#!/usr/bin/env node
/**
 * Real-browser numbers: builds bench/perf.html with production React, serves
 * it, and runs each situation in headless Chrome for a few seconds, reading
 * the page's own frame timings and the DevTools performance metrics.
 *
 *   node bench/browser.mjs [--seconds 4] [--size 44] [--swap <dir>] [--json out.json] [--compare old.json]
 *
 * Needs Chrome or Edge (set LOOK_BROWSER to another Chromium). It starts its
 * own static server and browser, and stops both when it is done.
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
const seconds = Number(arg('seconds', '4'));
const size = Number(arg('size', '44'));
const swapDir = arg('swap', '') ? resolve(arg('swap', '')) : null;
const jsonOut = arg('json', '');
const compareWith = arg('compare', '');
const before = compareWith ? JSON.parse(readFileSync(compareWith, 'utf8')) : {};
const SCENARIOS = (arg('only', '') || 'idle,thinking,busy,powered,needs,pastime,asleep').split(',');

// ── build ─────────────────────────────────────────────────────────────────

const swapped = swapDir ? new Set(readdirSync(swapDir)) : new Set();
const outDir = join(root, 'node_modules', '.cache', 'maru-perf');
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

// ── serve ─────────────────────────────────────────────────────────────────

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
const profile = mkdtempSync(join(tmpdir(), 'maru-perf-'));
const chrome = spawn(
  browserPath,
  ['--headless=new', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', `--user-data-dir=${profile}`, '--window-size=400,300', '--remote-debugging-port=0', 'about:blank'],
  { stdio: 'ignore' },
);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let port = null;
for (let i = 0; i < 200 && port === null; i++) {
  const file = join(profile, 'DevToolsActivePort');
  try {
    // The browser may still be writing it.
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
await call('Page.enable');
await call('Performance.enable');

// ── run ───────────────────────────────────────────────────────────────────

const results = {};
for (const scenario of SCENARIOS) {
  await call('Page.navigate', { url: `${base}?scenario=${scenario}&size=${size}&seconds=${seconds}` });
  let start = null;
  let phase = null;
  for (let i = 0; i < 400 && phase !== 'done'; i++) {
    await sleep(25);
    phase = await evaluate('window.__perfPhase');
    if (phase === 'measuring' && !start) start = await metrics();
  }
  const end = await metrics();
  const perf = await evaluate('window.__perf');
  if (!perf || !start) {
    console.log(`${scenario}: did not finish`);
    continue;
  }
  const per = (name) => ((end[name] - start[name]) * 1000) / Math.max(1, perf.frames);
  results[scenario] = {
    fps: perf.fps,
    drawnShare: perf.drawn / Math.max(1, perf.frames),
    rafMeanMs: perf.meanMs,
    rafP99Ms: perf.p99Ms,
    writes: perf.writesPerFrame,
    scriptMs: per('ScriptDuration'),
    styleMs: per('RecalcStyleDuration'),
    layoutMs: per('LayoutDuration'),
    taskMs: per('TaskDuration'),
    taskMsPerSec: ((end.TaskDuration - start.TaskDuration) * 1000) / seconds,
    heapMB: end.JSHeapUsedSize / 1e6,
  };
}

socket.close();
chrome.kill();
server.close();
await sleep(300);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {
  // The browser may still be letting go of it.
}

// ── report ────────────────────────────────────────────────────────────────

const fmt = (value, digits) => (Number.isFinite(value) ? value.toFixed(digits) : String(value));
const cellOf = (scenario, key, digits) => {
  const value = results[scenario][key];
  const old = before[scenario]?.[key];
  return old === undefined ? fmt(value, digits) : `${fmt(old, digits)} → ${fmt(value, digits)}`;
};
console.log(`\n### Real browser: headless Chrome, production React, ${size} px, ${seconds} s per situation\n`);
const head = ['situation', 'frames/s', 'frames drawn', 'rAF ms mean', 'rAF ms p99', 'attribute writes/frame', 'script ms/frame', 'style ms/frame', 'layout ms/frame', 'main thread ms/frame', 'main thread ms/s'];
console.log(`| ${head.join(' | ')} |`);
console.log(`|${head.map((_, i) => (i === 0 ? ' --- ' : ' ---: ')).join('|')}|`);
for (const scenario of Object.keys(results)) {
  console.log(
    `| ${scenario} | ${cellOf(scenario, 'fps', 0)} | ${cellOf(scenario, 'drawnShare', 2)} | ${cellOf(scenario, 'rafMeanMs', 3)} | ${cellOf(scenario, 'rafP99Ms', 3)} | ${cellOf(scenario, 'writes', 1)} | ${cellOf(scenario, 'scriptMs', 3)} | ${cellOf(scenario, 'styleMs', 3)} | ${cellOf(scenario, 'layoutMs', 3)} | ${cellOf(scenario, 'taskMs', 3)} | ${cellOf(scenario, 'taskMsPerSec', 1)} |`,
  );
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(results, null, 2));
