// @vitest-environment jsdom
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Maru } from './Maru';
import {
  advance,
  frame,
  makeEngine,
  must,
  pendingFrames,
  pendingTimers,
  press,
  render,
  sendEvent,
  stats,
} from './kit.test';

/** The avatar's root element, the one a host focuses and a screen reader announces. */
function rootOf(container: HTMLElement): HTMLElement {
  return must(container.querySelector<HTMLElement>('.maru-root'), 'the avatar root');
}

/** The one polite live region the avatar announces through, on the whole page. */
function liveRegions(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="status"][aria-live="polite"]'));
}

describe('Maru', () => {
  it('draws the avatar and follows the engine state through data-state', () => {
    // The engine is the truth: the root's data-state is what the engine says, and a turn changes it.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    const root = rootOf(container);

    expect(root.querySelector('svg')).not.toBeNull();
    expect(root.dataset.state).toBe('idle');
    // Nothing is painted until a frame runs: the loop is the test's to drive, not the timer's.
    expect(root.dataset.tone).toBeUndefined();
    frame();
    expect(root.dataset.tone).toBeDefined();

    sendEvent(engine, { type: 'message_sent' });
    frame();
    expect(root.dataset.state).toBe('thinking');
  });

  it('names itself after its label and describes its state, and the wording for a question differs from an approval', () => {
    // A screen reader reads the name when the focus lands on the avatar, so it must say what the avatar is doing now.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    const root = rootOf(container);
    expect(root.getAttribute('aria-label')).toBe('Robo: idle.');

    sendEvent(engine, { type: 'needs_input', reason: 'approval' });
    expect(root.getAttribute('aria-label')).toBe('Robo: waiting for your approval.');

    sendEvent(engine, { type: 'input_resolved' });
    sendEvent(engine, { type: 'needs_input', reason: 'question' });
    expect(root.getAttribute('aria-label')).toBe('Robo: waiting for your answer.');
  });

  it('is a focusable button by default, an image when it cannot be operated, and a button again when given a side chat', () => {
    // The role follows what a key or a click can do: with nothing to do, announcing a button would be a lie.
    const engine = makeEngine();

    const byDefault = render(<Maru engine={engine} />);
    const button = rootOf(byDefault.container);
    expect(button.getAttribute('role')).toBe('button');
    expect(button.getAttribute('tabindex')).toBe('0');
    byDefault.unmount();

    const inert = render(<Maru engine={engine} interactive={false} />);
    const image = rootOf(inert.container);
    expect(image.getAttribute('role')).toBe('img');
    expect(image.hasAttribute('tabindex')).toBe(false);
    inert.unmount();

    const chatty = render(<Maru engine={engine} interactive={false} onSideChat={() => {}} />);
    expect(rootOf(chatty.container).getAttribute('role')).toBe('button');
    expect(rootOf(chatty.container).getAttribute('tabindex')).toBe('0');
  });

  it('opens a side chat on Enter, and pokes on Space only when it is interactive', () => {
    // Space is the play key: a non-interactive avatar must not react to it, though Enter still means a side chat.
    const engine = makeEngine();
    const onSideChat = vi.fn();
    const { container } = render(<Maru engine={engine} onSideChat={onSideChat} />);
    const root = rootOf(container);
    root.focus();

    press(root, 'Enter');
    expect(onSideChat).toHaveBeenCalledTimes(1);

    press(root, ' ');
    expect(engine.getSnapshot().reaction).toBe('poke');
  });

  it('does not poke on Space when it is not interactive, though Enter still opens a side chat', () => {
    const engine = makeEngine();
    const onSideChat = vi.fn();
    const { container } = render(<Maru engine={engine} interactive={false} onSideChat={onSideChat} />);
    const root = rootOf(container);
    root.focus();

    press(root, ' ');
    expect(engine.getSnapshot().reaction).toBeNull();

    press(root, 'Enter');
    expect(onSideChat).toHaveBeenCalledTimes(1);
  });

  it('has exactly one polite live region, silent while it is busy and reading out only what needs a person', () => {
    // Busy states are not announced: a screen reader that read every tool call would be unusable.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    expect(liveRegions()).toHaveLength(1);
    const region = must(liveRegions()[0], 'the live region');
    expect(container.contains(region)).toBe(true);
    expect(region.textContent?.trim()).toBe('');

    sendEvent(engine, { type: 'thinking_start' });
    expect(region.textContent?.trim()).toBe('');
    sendEvent(engine, { type: 'tool_start', id: 'a', kind: 'shell' });
    frame();
    expect(region.textContent?.trim()).toBe('');

    sendEvent(engine, { type: 'needs_input', reason: 'approval' });
    expect(region.textContent?.trim()).toBe('Robo: waiting for your approval.');
  });

  it('announces a failed turn', () => {
    const engine = makeEngine();
    render(<Maru engine={engine} label="Robo" />);
    const region = must(liveRegions()[0], 'the live region');

    sendEvent(engine, { type: 'message_sent' });
    sendEvent(engine, { type: 'turn_failed' });
    expect(region.textContent?.trim()).toBe('Robo: the turn failed.');
  });

  it('has no live region at all when announcements are off', () => {
    // Off means off: no empty region either, so nothing is read out and no node is left for a screen reader to watch.
    const engine = makeEngine();
    render(<Maru engine={engine} announce={false} />);
    expect(liveRegions()).toHaveLength(0);

    sendEvent(engine, { type: 'needs_input', reason: 'approval' });
    expect(liveRegions()).toHaveLength(0);
  });

  it('mounts and unmounts under StrictMode, leaving no frame callbacks or timers behind', () => {
    // StrictMode runs every effect twice on mount. Each run must be undone by its cleanup, so the second
    // run is the only one left and nothing is still queued once the avatar is gone.
    const engine = makeEngine();
    const tracked = [window, document, document.documentElement] as const;
    const added: { target: EventTarget; type: string; listener: unknown }[] = [];
    const removed: { target: EventTarget; type: string; listener: unknown }[] = [];
    // Each spy records the call and then does what the real method does, bound to its own target.
    const spies = tracked.flatMap((target) => {
      const realAdd = target.addEventListener.bind(target) as (type: string, listener: unknown, options?: unknown) => void;
      const realRemove = target.removeEventListener.bind(target) as (type: string, listener: unknown, options?: unknown) => void;
      const add = vi.spyOn(target, 'addEventListener').mockImplementation((type: string, listener: unknown, options?: unknown) => {
        added.push({ target, type, listener });
        realAdd(type, listener, options);
      });
      const remove = vi.spyOn(target, 'removeEventListener').mockImplementation((type: string, listener: unknown, options?: unknown) => {
        removed.push({ target, type, listener });
        realRemove(type, listener, options);
      });
      return [add, remove];
    });

    try {
      const r = render(
        <StrictMode>
          <Maru engine={engine} />
        </StrictMode>,
      );
      expect(pendingFrames()).toBeGreaterThan(0);
      r.unmount();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }

    // Only the listeners the avatar itself adds are compared. React's own document listeners are not its business.
    const ours = new Set(['pointermove', 'pointerleave', 'visibilitychange']);
    expect(added.some((a) => a.target === window && a.type === 'pointermove')).toBe(true);
    expect(added.some((a) => a.target === document && a.type === 'visibilitychange')).toBe(true);
    expect(added.some((a) => a.target === document.documentElement && a.type === 'pointerleave')).toBe(true);
    for (const target of tracked) {
      const open = added.filter((a) => a.target === target && ours.has(a.type));
      const closed = removed.filter((a) => a.target === target && ours.has(a.type));
      for (const a of open) {
        const at = closed.findIndex((c) => c.type === a.type && c.listener === a.listener);
        expect(at, `${a.type} listener left on ${String(target)}`).toBeGreaterThanOrEqual(0);
        closed.splice(at, 1);
      }
    }

    // Nothing left to run: frames run after the unmount, and nothing turns up.
    expect(pendingFrames()).toBe(0);
    expect(pendingTimers()).toBe(0);
    const before = stats.framesRequested;
    advance(5_000);
    expect(pendingFrames()).toBe(0);
    expect(stats.framesRequested).toBe(before);
  });

  it('removes its element from the page when a perched avatar unmounts', () => {
    // A perched avatar is portalled to the body, outside its own container: unmounting must take it out of the body too.
    const home = document.createElement('div');
    document.body.appendChild(home);
    try {
      const engine = makeEngine();
      const r = render(<Maru engine={engine} perch={{ home }} />);

      const floating = must(document.body.querySelector<HTMLElement>('.maru-root'), 'the perched avatar');
      expect(floating.parentElement).toBe(document.body);
      expect(r.container.querySelector('.maru-root')).toBeNull();

      r.unmount();
      expect(document.body.querySelector('.maru-root')).toBeNull();
    } finally {
      home.remove();
    }
  });

  it('keeps its frame loop running through many re-renders with new inline props', () => {
    // The frame loop's effect depends on the engine, the animator, the world, the paint callback, the motion
    // setting and whether it is perched. None of those changes when the host passes new objects or
    // functions, so the loop must not be cancelled or restarted at all: the bound is zero for both counts.
    const engine = makeEngine();
    const r = render(<Maru engine={engine} customProps={{}} onSideChat={() => {}} actions={[]} />);
    const root = rootOf(r.container);

    const cancelledBefore = stats.framesCancelled;
    const requestedBefore = stats.framesRequested;
    for (let i = 0; i < 20; i++) {
      r.rerender(<Maru engine={engine} customProps={{}} onSideChat={() => {}} actions={[]} look={{ eyeStyle: 'glow' }} />);
    }
    expect(stats.framesCancelled - cancelledBefore).toBe(0);
    expect(stats.framesRequested - requestedBefore).toBe(0);

    // And the loop is still alive: a frame still paints the drawing, and an event still reaches it.
    frame();
    expect(root.dataset.tone).toBeDefined();
    sendEvent(engine, { type: 'message_sent' });
    frame();
    expect(root.dataset.state).toBe('thinking');
  });
});
