// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Animator } from '../core/animator';
import type { AvatarEngine } from '../core/engine';
import { Maru } from './Maru';
import { advance, box, contextMenu, findRole, frame, makeEngine, must, render, stub, stubBox } from './kit.test';

// jsdom may or may not have PointerEvent; a MouseEvent carries the same coordinates and buttons.
const PE = (typeof PointerEvent !== 'undefined' ? PointerEvent : MouseEvent) as typeof MouseEvent;

/** A pointer event at a point, through the page's own listeners. `timeStamp` says when it happened, in ms. */
function pointer(el: Element, type: string, x: number, y: number, extra: MouseEventInit = {}, timeStamp?: number): void {
  const ev = new PE(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...extra });
  if (!('pointerId' in ev)) Object.defineProperty(ev, 'pointerId', { value: 1 });
  if (timeStamp !== undefined) Object.defineProperty(ev, 'timeStamp', { value: timeStamp });
  act(() => {
    el.dispatchEvent(ev);
  });
}

/** The avatar's root element inside a container, the one a host focuses and a pointer lands on. */
function rootIn(container: ParentNode): HTMLElement {
  return must(container.querySelector<HTMLElement>('.maru-root'), 'the avatar root');
}

describe('Maru pointer', () => {
  it('draws at most once while scrolled out of view, however often the pointer moves, and draws again once back in view', () => {
    // Off screen the avatar keeps its state to a slow tick: a pointer moving over the page must not cost it a frame each time.
    let deliver: (entries: readonly { isIntersecting: boolean }[]) => void = () => undefined;
    class FakeObserver {
      constructor(callback: (entries: readonly { isIntersecting: boolean }[]) => void) {
        deliver = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    stub(globalThis, 'IntersectionObserver', FakeObserver);

    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} />);
    stubBox(rootIn(container), box(0, 5_000, 44, 44));
    frame();
    act(() => deliver([{ isIntersecting: false }]));
    for (let i = 0; i < 10; i++) advance(16);
    advance(600);
    advance(16);

    const read = vi.spyOn(engine, 'read');
    try {
      for (let i = 0; i < 20; i++) {
        act(() => {
          window.dispatchEvent(new MouseEvent('pointermove', { clientX: 100 + i, clientY: 100 }));
        });
        advance(16);
      }
      const drawnOffScreen = read.mock.calls.length;
      expect(drawnOffScreen).toBeLessThanOrEqual(1);

      // The same spy shows it does draw once it is back in view, so the count above is not a count of nothing.
      act(() => deliver([{ isIntersecting: true }]));
      frame();
      expect(read.mock.calls.length).toBeGreaterThan(drawnOffScreen);
    } finally {
      read.mockRestore();
    }
  });

  it('reports where a perched avatar was dropped under reduced motion', () => {
    // Still, there is no animation to wait for: a drop must still say where the avatar now lives, so the host can keep it.
    const home = document.createElement('div');
    document.body.appendChild(home);
    stubBox(home, box(100, 600, 400, 40));
    const onAlignChange = vi.fn();
    try {
      render(<Maru engine={makeEngine()} perch={{ home, onAlignChange }} reducedMotion />);
      const avatar = must(document.body.querySelector<HTMLElement>('.maru-root'), 'the perched avatar');
      for (let i = 0; i < 20; i++) advance(120);

      pointer(avatar, 'pointerdown', 130, 580, {}, 1_000);
      pointer(avatar, 'pointermove', 300, 560, {}, 1_010);
      pointer(avatar, 'pointermove', 400, 560, {}, 1_020);
      advance(120);
      pointer(avatar, 'pointerup', 400, 560, {}, 2_000);
      for (let i = 0; i < 60; i++) advance(120);

      expect(onAlignChange).toHaveBeenCalled();
      const align = onAlignChange.mock.calls[0]?.[0];
      expect(align).toBeGreaterThanOrEqual(0);
      expect(align).toBeLessThanOrEqual(1);
    } finally {
      home.remove();
    }
  });

  it('lets go of a drag when play is switched off half-way through', () => {
    // Turning play off mid-drag must not leave the avatar held in the air for good.
    const seen: { animator?: Animator } = {};
    const realStep = Animator.prototype.step;
    const spy = vi.spyOn(Animator.prototype, 'step').mockImplementation(function (this: Animator, engine: AvatarEngine, at?: number) {
      seen.animator = this;
      return realStep.call(this, engine, at);
    });
    try {
      const engine = makeEngine();
      const r = render(<Maru engine={engine} />);
      frame();
      const animator = must(seen.animator, 'the animator');
      const avatar = rootIn(r.container);

      pointer(avatar, 'pointerdown', 10, 10);
      pointer(avatar, 'pointermove', 40, 10);
      expect(animator.inputs.drag).not.toBeNull();

      r.rerender(<Maru engine={engine} interactive={false} />);
      pointer(avatar, 'pointerup', 40, 10);
      frame();
      expect(animator.inputs.drag).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });

  it('does not poke when Ctrl+click opens the action menu', () => {
    // On a Mac a Ctrl+click is a right-click: the press that opens the menu must not also be let go as a poke.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} onSideChat={() => undefined} onOpenMenu={() => undefined} />);
    const avatar = rootIn(container);

    pointer(avatar, 'pointerdown', 50, 50, { ctrlKey: true }, 1_000);
    contextMenu(avatar, 50, 50);
    pointer(avatar, 'pointerup', 50, 50, { ctrlKey: true }, 1_100);

    expect(findRole(document.body, 'menu')).toHaveLength(1);
    expect(engine.getSnapshot().reaction).not.toBe('poke');
  });
});
