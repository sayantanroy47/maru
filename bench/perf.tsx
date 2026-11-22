/**
 * A page that runs one avatar in one situation for a few seconds and reports
 * what each animation frame cost in a real browser. bench/browser.mjs builds
 * it, opens it in headless Chrome and reads `window.__perf`.
 *
 *   perf.html?scenario=busy&size=44&seconds=4
 *
 * Every animation-frame callback is timed, so the number is the avatar's own
 * per-frame JavaScript (engine, animator and painting). Attribute writes are
 * counted at the DOM. Style, layout and paint are read by browser.mjs from the
 * DevTools performance metrics over the same window.
 */
import { createRoot } from 'react-dom/client';
import { AvatarEngine, Maru, type AvatarEvent } from '../src';

const params = new URLSearchParams(window.location.search);
const scenario = params.get('scenario') ?? 'idle';
const size = Number(params.get('size')) || 44;
const seconds = Number(params.get('seconds')) || 4;
const warmup = 1.5;

interface PerfResult {
  scenario: string;
  frames: number;
  /** Animation frames in which the avatar did any work. */
  drawn: number;
  fps: number;
  meanMs: number;
  p50Ms: number;
  p99Ms: number;
  writesPerFrame: number;
  error: string | null;
}
const out = window as unknown as { __perf?: PerfResult; __perfPhase?: string };

// ── instruments ───────────────────────────────────────────────────────────

let measuring = false;
let writes = 0;
const durations: number[] = [];
let frames = 0;

const setAttribute = Element.prototype.setAttribute;
Element.prototype.setAttribute = function (this: Element, name: string, value: string) {
  if (measuring) writes++;
  return setAttribute.call(this, name, value);
};

const raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = (callback: FrameRequestCallback): number =>
  raf((time) => {
    const start = performance.now();
    callback(time);
    const spent = performance.now() - start;
    if (measuring) {
      frames++;
      // A frame that skipped its drawing still counts, at what it cost.
      durations.push(spent);
    }
  });

// ── the situation ─────────────────────────────────────────────────────────

const engine = new AvatarEngine({ life: { greeted: new Date().toISOString().slice(0, 10) } });
const send = (event: AvatarEvent): void => engine.send(event);
let tick: (() => void) | null = null;
switch (scenario) {
  case 'idle':
    break;
  case 'thinking':
    send({ type: 'message_sent' });
    send({ type: 'thinking_start' });
    tick = () => send({ type: 'activity' });
    break;
  case 'busy':
    send({ type: 'message_sent' });
    for (let i = 0; i < 8; i++) send({ type: 'tool_start', id: `t${i}`, kind: (['shell', 'read', 'edit', 'search'] as const)[i % 4] });
    send({ type: 'subagent_start', id: 's1' });
    send({ type: 'subagent_start', id: 's2' });
    tick = () => send({ type: 'tool_progress', id: 't0' });
    break;
  case 'powered':
    send({ type: 'power_up' });
    send({ type: 'message_sent' });
    send({ type: 'tool_start', id: 'p', kind: 'shell' });
    tick = () => send({ type: 'tool_progress', id: 'p' });
    break;
  case 'asleep':
    send({ type: 'sleep' });
    break;
  case 'pastime':
    // Asked for once it has settled; it plays for longer than the window.
    setTimeout(() => send({ type: 'pastime', name: 'coffee', version: 'hot', mood: 'easy', feeling: 'none' }), 300);
    break;
  case 'needs':
    send({ type: 'message_sent' });
    send({ type: 'needs_input', reason: 'approval' });
    break;
  default:
    break;
}
if (tick) setInterval(tick, 200);

// 'empty' measures the page with no avatar at all, as a floor.
if (scenario !== 'empty') createRoot(document.getElementById('root')!).render(
  <Maru engine={engine} size={size} reducedMotion={params.get('still') === '1'} trackCursor={false} />,
);

const report = document.getElementById('result')!;
out.__perfPhase = 'warmup';
setTimeout(() => {
  measuring = true;
  out.__perfPhase = 'measuring';
  setTimeout(() => {
    measuring = false;
    const sorted = [...durations].sort((a, b) => a - b);
    const at = (q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
    out.__perf = {
      scenario,
      frames,
      drawn: durations.filter((ms) => ms > 0.02).length,
      fps: frames / seconds,
      meanMs: durations.reduce((a, b) => a + b, 0) / Math.max(1, durations.length),
      p50Ms: at(0.5),
      p99Ms: at(0.99),
      writesPerFrame: writes / Math.max(1, frames),
      error: null,
    };
    out.__perfPhase = 'done';
    report.textContent = JSON.stringify(out.__perf, null, 2);
  }, seconds * 1000);
}, warmup * 1000);
