#!/usr/bin/env node
/**
 * Record one of the playground's reels (#reel/<name>) frame by frame, for the
 * animations in the README. Then run tools/reel.py to encode the frames.
 *
 *   node tools/reel.mjs <name> <frames-dir> [scale] [only]
 *
 *   node tools/reel.mjs perch .frames/perch              every frame, at 1.25x
 *   node tools/reel.mjs perch .frames/perch 1 0,50,120    three frames, to look at
 *
 * The page runs on a clock this tool owns. Before anything on the page loads,
 * performance.now, Date.now, timers, requestAnimationFrame and the time stamp
 * of every event are replaced by a clock that moves only when told to, a
 * sixtieth of a second at a time. Every frame is therefore the same on every
 * run, however slow the machine, and a reel is written as an ordinary page:
 * it schedules what happens with setTimeout. A reel declares itself on
 * window.__reel: { width, height, ms, frameMs?, inputs? }, where inputs are
 * mouse events ({ at, type: 'down' | 'move' | 'up', x, y }) sent as real input
 * at the moment given, for dragging and throwing. An input may name an element
 * instead (selector, with dx and dy from its centre): it is aimed wherever
 * that element is at that moment; one with neither is dx and dy from where the
 * pointer last was. Math.random is seeded, so a run repeats.
 *
 * The dev server has to be running (npm run dev).
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [name, dir, scaleArg = '1.25', onlyArg] = process.argv.slice(2);
if (!name || !dir) {
  console.error('usage: node tools/reel.mjs <name> <frames-dir> [scale] [only]');
  process.exit(2);
}
const scale = Number(scaleArg) || 1.25;
const only = onlyArg ? new Set(onlyArg.split(',').map(Number)) : null;

/** Installed in the page before anything else runs. */
const CLOCK = `(() => {
  const real = {
    setTimeout: window.setTimeout.bind(window),
    raf: window.requestAnimationFrame.bind(window),
  };
  const epoch = Date.now();
  let now = 0;
  let nextId = 1;
  const timers = new Map();
  let frames = new Map();
  // Seeded, so a reel's random choices are the same on every run.
  let seed = 0x9e3779b9;
  Math.random = () => {
    seed ^= seed << 13; seed >>>= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5; seed >>>= 0;
    return seed / 4294967296;
  };
  performance.now = () => now;
  Date.now = () => epoch + now;
  Object.defineProperty(Event.prototype, 'timeStamp', { get: () => now, configurable: true });
  window.setTimeout = (fn, ms, ...args) => {
    const id = nextId++;
    timers.set(id, { at: now + Math.max(0, Number(ms) || 0), fn, args, every: 0 });
    return id;
  };
  window.setInterval = (fn, ms, ...args) => {
    const id = nextId++;
    const every = Math.max(1, Number(ms) || 0);
    timers.set(id, { at: now + every, fn, args, every });
    return id;
  };
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  window.requestAnimationFrame = (fn) => {
    const id = nextId++;
    frames.set(id, fn);
    return id;
  };
  window.cancelAnimationFrame = (id) => frames.delete(id);
  const call = (fn, args) => {
    try {
      typeof fn === 'function' ? fn(...args) : 0;
    } catch (error) {
      console.error(error);
    }
  };
  /** Lets the page's own work (React's, through MessageChannel) run. */
  const settle = () => new Promise((done) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => real.setTimeout(done, 0);
    channel.port2.postMessage(0);
  });
  const STEP = 1000 / 60;
  window.__clock = {
    now: () => now,
    async advance(ms) {
      const end = now + ms;
      while (now < end - 1e-6) {
        const stepEnd = Math.min(end, now + STEP);
        for (;;) {
          let due = null;
          for (const [id, timer] of timers) if (timer.at <= stepEnd && (!due || timer.at < due[1].at)) due = [id, timer];
          if (!due) break;
          const [id, timer] = due;
          now = Math.max(now, timer.at);
          if (timer.every) timer.at += timer.every;
          else timers.delete(id);
          call(timer.fn, timer.args);
        }
        now = stepEnd;
        const run = frames;
        frames = new Map();
        for (const fn of run.values()) call(fn, [now]);
        await settle();
      }
    },
    /** Waits for the browser to paint what is on the page now. */
    painted: () => new Promise((done) => real.raf(() => real.raf(() => done()))),
  };
})();`;

const browsers = [
  process.env.LOOK_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const browser = browsers.find((path) => existsSync(path));
if (!browser) {
  console.error('No Chromium browser found. Set LOOK_BROWSER to one.');
  process.exit(1);
}

const base = process.env.LOOK_URL ?? 'http://localhost:5183/';
const url = `${base}#reel/${name}`;
const out = resolve(dir);
mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 600);
const profile = mkdtempSync(join(tmpdir(), 'reel-'));
const chrome = spawn(
  browser,
  ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, '--window-size=1600,1000', 'about:blank'],
  { stdio: 'ignore' },
);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function pageSocket() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((entry) => entry.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Not listening yet.
    }
    await sleep(100);
  }
  throw new Error('The browser did not open a page.');
}

try {
  const socket = new WebSocket(await pageSocket());
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });
  let id = 0;
  const waiting = new Map();
  const errors = [];
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails?.exception?.description ?? 'exception');
    if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') errors.push(data.params.args.map((arg) => arg.value ?? arg.description).join(' '));
    if (data.id && waiting.has(data.id)) {
      const { done, fail } = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) fail(new Error(data.error.message));
      else done(data.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      const call = ++id;
      waiting.set(call, { done, fail });
      socket.send(JSON.stringify({ id: call, method, params }));
    });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'The page threw.');
    return result.result.value;
  };
  const load = async () => {
    await send('Page.navigate', { url: 'about:blank' });
    await send('Page.navigate', { url });
    for (let i = 0; i < 600; i++) {
      // Fonts and lazy chunks load on real time; the reel's clock waits for them.
      const reel = await evaluate('window.__reel && window.__clock ? JSON.stringify(window.__reel) : null').catch(() => null);
      if (reel) return JSON.parse(reel);
      await sleep(100);
    }
    throw new Error(`No reel called "${name}" declared itself on window.__reel.`);
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
  const first = await load();
  // The window is the reel's size, so anything that knows the window's edges sees the reel's.
  await send('Emulation.setDeviceMetricsOverride', { width: first.width, height: first.height, deviceScaleFactor: scale, mobile: false });
  const reel = await load();
  await evaluate('document.fonts.ready.then(() => true)');
  const frameMs = reel.frameMs ?? 40;
  const frames = Math.round(reel.ms / frameMs);
  const inputs = [...(reel.inputs ?? [])].sort((a, b) => a.at - b.at);
  const kinds = { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' };
  let clock = 0;
  let pressed = false;
  let pointer = [0, 0];
  const advanceTo = async (t) => {
    if (t > clock) await evaluate(`window.__clock.advance(${t - clock})`);
    clock = Math.max(clock, t);
  };
  const last = only ? Math.max(...only) : frames - 1;
  for (let n = 0; n <= last; n++) {
    const t = n * frameMs;
    while (inputs.length > 0 && inputs[0].at <= t) {
      const input = inputs.shift();
      await advanceTo(input.at);
      if (input.selector) {
        const at = await evaluate(`(() => { const r = document.querySelector(${JSON.stringify(input.selector)})?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()`);
        if (!at) throw new Error(`Nothing on the page matches ${input.selector} at ${input.at} ms.`);
        input.x = at[0] + (input.dx ?? 0);
        input.y = at[1] + (input.dy ?? 0);
      }
      else if (input.x === undefined) {
        // No place of its own: this far from where the pointer last was.
        input.x = pointer[0] + (input.dx ?? 0);
        input.y = pointer[1] + (input.dy ?? 0);
      }
      pointer = [input.x, input.y];
      if (input.type === 'down') pressed = true;
      await send('Input.dispatchMouseEvent', {
        type: kinds[input.type],
        x: input.x,
        y: input.y,
        button: input.type === 'move' && !pressed ? 'none' : 'left',
        buttons: pressed ? 1 : 0,
        clickCount: input.type === 'move' ? 0 : 1,
        pointerType: 'mouse',
      });
      if (input.type === 'up') pressed = false;
    }
    await advanceTo(t);
    if (only && !only.has(n)) continue;
    await evaluate('window.__clock.painted()');
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: reel.width, height: reel.height, scale: 1 } });
    writeFileSync(join(out, `frame-${String(n).padStart(4, '0')}.png`), Buffer.from(shot.data, 'base64'));
    process.stdout.write(`\r${n + 1}/${last + 1}`);
  }
  process.stdout.write('\n');
  if (errors.length > 0) console.error(`The page reported ${errors.length} error(s); the first: ${errors[0]}`);
  socket.close();
} finally {
  chrome.kill();
  await sleep(300);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // The browser may still be letting go of it.
  }
}
console.log(out);
