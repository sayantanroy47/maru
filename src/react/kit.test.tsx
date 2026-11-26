// @vitest-environment jsdom
/**
 * Shared helpers for the React component tests. This file is a test file on
 * purpose: vitest only collects `*.test.*` files, and the library build leaves
 * them out, so the helpers never reach a published package. The other test
 * files import from it; the one test below checks that the helpers work.
 *
 * What the components need from the browser is stubbed here, and restored
 * after every test:
 *   - requestAnimationFrame / cancelAnimationFrame: a queue that only runs
 *     when a test calls `frame()`, so frames happen exactly when the test says.
 *   - setTimeout / setInterval (and their clear functions, as the frame loop
 *     calls them on `window`): a queue driven by the fake clock, so a loop that
 *     has gone to sleep wakes when the test advances time, not when the real
 *     timer fires.
 *   - performance.now(): reads the fake clock, so the frame loop and the
 *     engine agree on the time.
 *   - document.hidden: false, so the loop is not paused as a background tab.
 *   - window.innerWidth / innerHeight: set by `setViewport`, for placing menus
 *     and bubbles.
 * jsdom has no layout, so `getBoundingClientRect` returns zeros; a test that
 * needs an element somewhere stubs it with `stubBox`.
 * `IntersectionObserver` and `matchMedia` are not stubbed: the components
 * check that they exist before calling them, and jsdom has neither.
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AvatarEngine, type EngineOptions } from '../core/engine';
import type { AvatarEvent } from '../core/events';

// React runs effects and updates only inside `act` when it is told it is in a test environment.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The fake clock, in milliseconds. The engine, the frame loop and performance.now() all read it. */
export const clock = { now: 1_000 };

/** How often the frame queue and the timer queue were touched in this test. */
export const stats = { framesRequested: 0, framesCancelled: 0, timersSet: 0 };

type Restore = () => void;
const restores: Restore[] = [];

/** Replaces a property for this test only; `afterEach` puts the original back. */
export function stub(target: object, key: PropertyKey, value: unknown): void {
  const own = Object.getOwnPropertyDescriptor(target, key);
  Object.defineProperty(target, key, { configurable: true, writable: true, enumerable: true, value });
  restores.push(() => {
    if (own) Object.defineProperty(target, key, own);
    else delete (target as Record<PropertyKey, unknown>)[key];
  });
}

interface Timer {
  at: number;
  every: number | null;
  run: () => void;
}

/** Frame callbacks waiting for `frame()`, by handle. */
const frames = new Map<number, (time: number) => void>();
/** Timers waiting for the clock to reach them, by handle. */
const timers = new Map<number, Timer>();
let nextHandle = 1;

const requestFrame = (callback: (time: number) => void): number => {
  const handle = nextHandle++;
  frames.set(handle, callback);
  stats.framesRequested++;
  return handle;
};
const cancelFrame = (handle: number): void => {
  if (frames.delete(handle)) stats.framesCancelled++;
};
const setTimer = (run: () => void, ms = 0, repeat = false): number => {
  const handle = nextHandle++;
  const every = Math.max(1, Number(ms) || 0);
  timers.set(handle, { at: clock.now + every, every: repeat ? every : null, run });
  stats.timersSet++;
  return handle;
};
const clearTimer = (handle: number | undefined): void => {
  if (handle !== undefined) timers.delete(handle);
};

/** Frame callbacks still waiting: zero means nothing is animating. */
export function pendingFrames(): number {
  return frames.size;
}

/** Timers still waiting. */
export function pendingTimers(): number {
  return timers.size;
}

/** Runs every timer due by the clock, earliest first. Timers set while they run wait for the clock. */
function fireDueTimers(): void {
  for (;;) {
    let due: [number, Timer] | null = null;
    for (const entry of timers) {
      if (entry[1].at <= clock.now && (due === null || entry[1].at < due[1].at)) due = entry;
    }
    if (due === null) return;
    const [handle, timer] = due;
    if (timer.every === null) timers.delete(handle);
    else timer.at += timer.every;
    timer.run();
  }
}

/**
 * Runs `count` animation frames: first the timers that are due, then each
 * frame callback that was queued before this frame began. A callback queued
 * while one runs waits for the next frame, as a browser's would.
 */
export function frame(count = 1): void {
  for (let i = 0; i < count; i++) {
    act(() => {
      fireDueTimers();
      for (const handle of [...frames.keys()]) {
        const callback = frames.get(handle);
        // Cancelled by an earlier callback in this same frame: skipped.
        if (!callback) continue;
        frames.delete(handle);
        callback(clock.now);
      }
    });
  }
}

/** Moves the fake clock on by `ms` and runs one frame, so anything time-based sees the new time. */
export function advance(ms: number): void {
  clock.now += ms;
  frame(1);
}

/**
 * Engine options every test uses: the fake clock, an afternoon, and a greeting
 * already given today. Anything that makes an engine itself (`mount`, the
 * settings panel's own preview) is given these, so nothing reads the real clock.
 */
export function engineOptions(): EngineOptions {
  return {
    now: () => clock.now,
    wallClock: () => new Date(2026, 0, 15, 14, 0),
    life: { greeted: '2026-01-15' },
  };
}

/** An engine on the fake clock; `options` overrides any of its settings. */
export function makeEngine(options: EngineOptions = {}): AvatarEngine {
  return new AvatarEngine({ ...engineOptions(), ...options });
}

/** Sends an event to an engine inside `act`, so the components that mirror it re-render before the test looks. */
export function sendEvent(engine: AvatarEngine, event: AvatarEvent): void {
  act(() => {
    engine.send(event);
  });
}

interface MountedRoot {
  root: Root;
  container: HTMLElement;
  gone: boolean;
}
const mounted = new Set<MountedRoot>();

export interface Rendered {
  container: HTMLElement;
  rerender(element: ReactElement): void;
  unmount(): void;
}

/** Renders `element` into a new div on the page, inside `act`. The root is unmounted after the test if the test does not. */
export function render(element: ReactElement): Rendered {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const entry: MountedRoot = { root, container, gone: false };
  mounted.add(entry);
  act(() => {
    root.render(element);
  });
  return {
    container,
    rerender(next) {
      act(() => {
        root.render(next);
      });
    },
    unmount() {
      if (entry.gone) return;
      entry.gone = true;
      mounted.delete(entry);
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

/** A DOMRect-shaped box, for stubbing what `getBoundingClientRect` returns. */
export function box(left: number, top: number, width: number, height: number): DOMRect {
  return {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON() {
      return this;
    },
  } as DOMRect;
}

/**
 * Makes `getBoundingClientRect` on one element return a chosen box. `set`
 * moves it, so a test can show that something follows an element as it moves.
 */
export function stubBox(element: Element, initial: DOMRect): { set(next: DOMRect): void } {
  let current = initial;
  element.getBoundingClientRect = () => current;
  return {
    set(next: DOMRect) {
      current = next;
    },
  };
}

/** The window's size, for placing things on screen. Restored after the test. */
export function setViewport(width: number, height: number): void {
  stub(window, 'innerWidth', width);
  stub(window, 'innerHeight', height);
}

/** The first element matching, or a clear failure: the tests here expect what they look for to exist. */
export function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`expected ${what} to be on the page`);
  return value;
}

/**
 * Elements by ARIA role and accessible name, the way a screen reader finds
 * them. The name is the `aria-label`, or the text content when there is none.
 */
export function findRole(root: ParentNode, role: string, name?: string | RegExp): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(`[role="${role}"]`)).filter((el) => {
    if (name === undefined) return true;
    const label = el.getAttribute('aria-label') ?? (el.textContent ?? '').trim();
    return typeof name === 'string' ? label === name : name.test(label);
  });
}

/** Presses a key on an element, as the keyboard would, through the page's own listeners. */
export function press(element: Element, key: string, init: KeyboardEventInit = {}): void {
  act(() => {
    element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
  });
}

/** A right-click (or a contextmenu event) at a point, through the page's own listeners. */
export function contextMenu(element: Element, x = 0, y = 0): boolean {
  let notCancelled = true;
  act(() => {
    notCancelled = element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  });
  return notCancelled;
}

beforeEach(() => {
  clock.now = 1_000;
  stats.framesRequested = 0;
  stats.framesCancelled = 0;
  stats.timersSet = 0;
  frames.clear();
  timers.clear();
  const targets = new Set<object>([window, globalThis]);
  for (const target of targets) {
    stub(target, 'requestAnimationFrame', requestFrame);
    stub(target, 'cancelAnimationFrame', cancelFrame);
    stub(target, 'setTimeout', (run: () => void, ms?: number) => setTimer(run, ms));
    stub(target, 'setInterval', (run: () => void, ms?: number) => setTimer(run, ms, true));
    stub(target, 'clearTimeout', clearTimer);
    stub(target, 'clearInterval', clearTimer);
  }
  stub(performance, 'now', () => clock.now);
  // A tab that is in front: a hidden one pauses the frame loop, which is not what these tests look at.
  stub(document, 'hidden', false);
  setViewport(1024, 768);
});

afterEach(() => {
  // Unmount first, while the queues still exist: a component's own cleanup cancels what it queued.
  for (const entry of [...mounted]) {
    if (entry.gone) continue;
    entry.gone = true;
    act(() => {
      entry.root.unmount();
    });
    entry.container.remove();
  }
  mounted.clear();
  frames.clear();
  timers.clear();
  for (const restore of restores.splice(0).reverse()) restore();
});

describe('test kit', () => {
  it('renders into a root and runs a queued frame when a test asks for one', () => {
    const r = render(<p>hello</p>);
    expect(r.container.textContent).toBe('hello');

    let ranAt: number | null = null;
    requestAnimationFrame((time) => {
      ranAt = time;
    });
    // Nothing runs until the test asks for a frame: that is what makes the animation deterministic.
    expect(ranAt).toBeNull();
    advance(16);
    expect(ranAt).toBe(1_016);
    expect(pendingFrames()).toBe(0);
  });
});
