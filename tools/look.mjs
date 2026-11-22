#!/usr/bin/env node
/**
 * Photograph the playground's #look page with a headless browser, so a
 * drawing or a frozen moment of an animation can be judged by eye.
 *
 *   node tools/look.mjs "<query>" <out.png> [width] [height]
 *
 *   node tools/look.mjs "sprites=mug,cookie" out.png
 *   node tools/look.mjs "wear=beanie,cap&state=idle" out.png
 *   node tools/look.mjs "pastime=game&version=win&feeling=proud&at=0.1,0.4,0.7,0.95,1.08" out.png
 *   node tools/look.mjs "feeling=cry&at=150,500,900,1400" out.png
 *
 * The dev server has to be running (npm run dev). See playground/Look.tsx for
 * every option.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [query, out, width = '1500', height = '520'] = process.argv.slice(2);
if (!query || !out) {
  console.error('usage: node tools/look.mjs "<query>" <out.png> [width] [height]');
  process.exit(2);
}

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
const target = resolve(out);
const profile = mkdtempSync(join(tmpdir(), 'look-'));
try {
  execFileSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      // Long enough for the page to load and every moment to be reached.
      `--virtual-time-budget=${process.env.LOOK_BUDGET ?? 30000}`,
      `--screenshot=${target}`,
      `${base}#look?${query}`,
    ],
    { stdio: 'ignore', timeout: 90_000 },
  );
} finally {
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // The browser may still be letting go of it.
  }
}
if (!existsSync(target) || statSync(target).size === 0) {
  console.error('No screenshot was written. Is the dev server running?');
  process.exit(1);
}
console.log(target);
