/**
 * The page superpowers-browser.mjs drives, in headless Chrome.
 *
 *   superpowers.html?mode=off&seconds=8     the avatar idle with superpowers off: the baseline
 *   superpowers.html?mode=play              every superpower once, back to back, each for its own length,
 *                                           then `tail` seconds of idle (default 10)
 *   optional: &only=a,b (just these moves), &size=44
 *
 * Every animation-frame callback is timed, and each frame is credited to the
 * move that was playing: the page counts its attribute writes, the DOM nodes
 * under the root, and whether the frame reports the move as playing. The
 * driver reads Chrome's own metrics (script, style, layout, all main-thread
 * work) at each move boundary, and the page's summary at the end.
 */
import { createRoot } from 'react-dom/client';
import './all-superpowers';
import { AvatarEngine, Maru, SUPERPOWERS, SUPERPOWER_NAMES } from '../src';

const params = new URLSearchParams(window.location.search);
const mode = params.get('mode') === 'play' ? 'play' : 'off';
const size = Number(params.get('size')) || 44;
const idleSeconds = Number(params.get('seconds')) || 8;
const tailSeconds = Number(params.get('tail')) || 10;
const only = (params.get('only') ?? '').split(',').filter(Boolean);
/** Superpowers switched on without playing any, for the cost of the switch alone. */
const switchedOn = mode === 'play' || params.get('supers') === '1';
const list = only.length > 0 ? only : [...SUPERPOWER_NAMES];
const warmup = 2;

// ── instruments ───────────────────────────────────────────────────────────

interface Move {
  name: string;
  ms: number;
  /** Animation-frame callbacks in the window. */
  frames: number;
  /** Callbacks that did any work (more than 0.02 ms). */
  drawn: number;
  /** Frames in which the page found the move reported as playing. */
  playing: number;
  /** Attribute writes made by the avatar in the window. */
  writes: number;
  /** Largest number of DOM elements under the root in any frame. */
  nodesPeak: number;
  /** The idle stretch after the last move: not part of the moves' own numbers. */
  tail: boolean;
  durations: number[];
}

const state = { phase: 'warmup' as 'warmup' | 'playing' | 'measuring' | 'tail' | 'done', index: -1, measuring: false };
const live = window as unknown as { __superLive?: { phase: string; index: number }; __super?: unknown };
const publish = (): void => {
  live.__superLive = { phase: state.phase, index: state.index };
};
// Visible from the start, so the driver can take its heap reading during the warm-up, before any move.
publish();

let current: Move | null = null;
const moves: Move[] = [];
const all: number[] = [];

const setAttribute = Element.prototype.setAttribute;
Element.prototype.setAttribute = function (this: Element, name: string, value: string) {
  if (state.measuring && current) current.writes++;
  return setAttribute.call(this, name, value);
};

const raf = window.requestAnimationFrame.bind(window);
let moveEnd = 0;
const rootEl = (): HTMLElement | null => document.getElementById('root');

window.requestAnimationFrame = (callback: FrameRequestCallback): number =>
  raf((time) => {
    if (mode === 'play' && state.measuring) drive(performance.now());
    const start = performance.now();
    callback(time);
    const spent = performance.now() - start;
    if (state.measuring && current) {
      current.frames++;
      current.durations.push(spent);
      if (!current.tail) all.push(spent);
      if (spent > 0.02) current.drawn++;
      const root = rootEl();
      if (root) {
        current.nodesPeak = Math.max(current.nodesPeak, root.getElementsByTagName('*').length);
        if (document.querySelector('[data-superpower]')?.getAttribute('data-superpower') === current.name) current.playing++;
      }
    }
  });

// ── the sequence ──────────────────────────────────────────────────────────

const engine = new AvatarEngine({ life: { greeted: new Date().toISOString().slice(0, 10) } });

function startMove(name: string, ms: number, tail = false): void {
  current = { name, ms, frames: 0, drawn: 0, playing: 0, writes: 0, nodesPeak: 0, tail, durations: [] };
  moves.push(current);
}

/** Called in each frame of the play phase: starts the next move when the last has run its length. */
function drive(now: number): void {
  if (state.phase === 'playing') {
    if (state.index >= 0 && now < moveEnd) return;
    state.index++;
    if (state.index < list.length) {
      const name = list[state.index]!;
      const ms = SUPERPOWERS[name]?.ms ?? 0;
      startMove(name, ms);
      moveEnd = now + ms;
      engine.send({ type: 'superpower', name });
    } else {
      state.phase = 'tail';
      state.index = list.length;
      startMove('idle (after the last move)', tailSeconds * 1000, true);
      moveEnd = now + tailSeconds * 1000;
    }
    publish();
    return;
  }
  if (state.phase === 'tail' && now >= moveEnd) finish();
}

function summarize(move: Move): Record<string, number | string> {
  const sorted = [...move.durations].sort((a, b) => a - b);
  const at = (q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const mean = sorted.reduce((sum, value) => sum + value, 0) / Math.max(1, sorted.length);
  return {
    name: move.name,
    ms: move.ms,
    frames: move.frames,
    drawnShare: move.drawn / Math.max(1, move.frames),
    playingShare: move.playing / Math.max(1, move.frames),
    writesPerFrame: move.writes / Math.max(1, move.frames),
    nodesPeak: move.nodesPeak,
    jsMeanMs: mean,
    jsP95Ms: at(0.95),
    jsP99Ms: at(0.99),
    jsMaxMs: sorted[sorted.length - 1] ?? 0,
  };
}

function finish(): void {
  state.measuring = false;
  state.phase = 'done';
  publish();
  const sorted = [...all].sort((a, b) => a - b);
  const at = (q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const mean = sorted.reduce((sum, value) => sum + value, 0) / Math.max(1, sorted.length);
  live.__super = {
    mode,
    moves: moves.map(summarize),
    all: { frames: sorted.length, jsMeanMs: mean, jsP95Ms: at(0.95), jsP99Ms: at(0.99), jsMaxMs: sorted[sorted.length - 1] ?? 0 },
    nodesPeak: Math.max(0, ...moves.map((move) => move.nodesPeak)),
  };
  const out = document.getElementById('result');
  if (out) out.textContent = `${mode}: done, ${moves.length} windows`;
}

setTimeout(() => {
  if (mode === 'play') {
    state.phase = 'playing';
    state.measuring = true;
    publish();
  } else {
    state.phase = 'measuring';
    state.measuring = true;
    startMove('idle', idleSeconds * 1000);
    publish();
    setTimeout(finish, idleSeconds * 1000);
  }
}, warmup * 1000);

createRoot(document.getElementById('root')!).render(
  <Maru engine={engine} size={size} reducedMotion={false} trackCursor={false} behavior={{ superpowers: switchedOn }} />,
);
