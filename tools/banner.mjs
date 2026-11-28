#!/usr/bin/env node
/**
 * Record the README banner: open the playground's #banner page in a headless
 * browser and photograph every frame of its loop, in order, on the page's own
 * clock. Then run `python tools/reel.py <frames-dir> media/banner 45` to make the animation and the still.
 *
 *   node tools/banner.mjs <frames-dir> [scale] [only]
 *
 *   node tools/banner.mjs .banner-frames          every frame, at 1.25x (1600 by 550)
 *   node tools/banner.mjs .banner-frames 1 0,40,90 three frames, to look at
 *
 * The dev server has to be running (npm run dev).
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [dir, scaleArg = '1.25', onlyArg] = process.argv.slice(2);
if (!dir) {
  console.error('usage: node tools/banner.mjs <frames-dir> [scale] [only]');
  process.exit(2);
}
const scale = Number(scaleArg) || 1.25;
const only = onlyArg ? new Set(onlyArg.split(',').map(Number)) : null;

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
const out = resolve(dir);
mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'banner-'));
const chrome = spawn(
  browser,
  ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, '--window-size=1280,440', 'about:blank'],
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
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data);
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

  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 440, deviceScaleFactor: scale, mobile: false });
  await send('Page.enable');
  await send('Page.navigate', { url: `${base}#banner?manual` });
  for (let i = 0; i < 600; i++) {
    if (await evaluate('Boolean(window.__banner && window.__banner.ready)').catch(() => false)) break;
    await sleep(100);
  }
  const frames = await evaluate('window.__banner.frames');
  const last = only ? Math.max(...only) : frames - 1;
  for (let n = 0; n <= last; n++) {
    await evaluate(`window.__banner.frame(${n})`);
    if (only && !only.has(n)) continue;
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1280, height: 440, scale: 1 } });
    writeFileSync(join(out, `frame-${String(n).padStart(3, '0')}.png`), Buffer.from(shot.data, 'base64'));
    process.stdout.write(`\r${n + 1}/${last + 1}`);
  }
  process.stdout.write('\n');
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
