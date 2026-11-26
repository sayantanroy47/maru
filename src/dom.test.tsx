// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { mount, type MaruHandle } from './dom';
import { AvatarEngine } from './core/engine';
import { box, engineOptions, frame, makeEngine, must, stubBox } from './react/kit.test';

/** Every handle made in a test is unmounted afterwards, so no frame loop outlives its test. */
const handles: MaruHandle[] = [];
const hosts: HTMLElement[] = [];

/** A host element on the page, to draw the avatar in. */
function host(): HTMLDivElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  hosts.push(container);
  return container;
}

/** `mount` in `act`, so the avatar is drawn before the test looks at it. */
function mountIn(container: HTMLElement, options: Parameters<typeof mount>[1] = {}): MaruHandle {
  let handle: MaruHandle | undefined;
  act(() => {
    handle = mount(container, { engineOptions: engineOptions(), ...options });
  });
  const made = must(handle, 'the mounted handle');
  handles.push(made);
  return made;
}

afterEach(() => {
  for (const handle of handles.splice(0)) handle.unmount();
  for (const container of hosts.splice(0)) container.remove();
});

describe('mount', () => {
  it('draws the avatar inside the container with the size and label it was given', () => {
    const container = host();
    mountIn(container, { size: 60, label: 'Robo' });

    const root = must(container.querySelector<HTMLElement>('.maru-root'), 'the avatar root');
    expect(root.querySelector('svg')).not.toBeNull();
    expect(root.style.width).toBe('60px');
    expect(root.getAttribute('aria-label')).toBe('Robo: idle.');
  });

  it('returns a handle whose engine follows what is sent, and whose drawing follows the engine', () => {
    const container = host();
    const handle = mountIn(container, { size: 60, label: 'Robo' });
    expect(handle.engine).toBeInstanceOf(AvatarEngine);

    const root = must(container.querySelector<HTMLElement>('.maru-root'), 'the avatar root');
    act(() => handle.send({ type: 'message_sent' }));
    frame();
    expect(root.dataset.state).toBe('thinking');
    expect(handle.engine.getSnapshot().state).toBe('thinking');
  });

  it('shows what it is told to say above the avatar, and takes it away when hushed', () => {
    const container = host();
    const handle = mountIn(container, { size: 60, label: 'Robo' });
    // A bubble shows only over an avatar that is in the window, so give it a place there.
    stubBox(must(container.querySelector<HTMLElement>('.maru-root'), 'the avatar root'), box(400, 300, 60, 60));

    act(() => handle.say('Hi'));
    frame();
    const bubble = must(document.querySelector<HTMLElement>('.maru-say'), 'the speech bubble');
    expect(bubble.querySelector('.maru-say-text')?.textContent).toBe('Hi');

    act(() => handle.hush());
    expect(document.querySelector('.maru-say')).toBeNull();
  });

  it('changes the accessible name on update and keeps the size it had', () => {
    const container = host();
    const handle = mountIn(container, { size: 60, label: 'Robo' });
    const root = must(container.querySelector<HTMLElement>('.maru-root'), 'the avatar root');

    act(() => handle.update({ label: 'Other' }));
    expect(root.getAttribute('aria-label')).toBe('Other: idle.');
    expect(root.style.width).toBe('60px');
    expect(root.querySelector('svg')?.getAttribute('width')).toBe('60');
  });

  it('empties the container on unmount, and a second unmount does nothing', () => {
    const container = host();
    const handle = mountIn(container, { size: 60, label: 'Robo' });
    expect(container.childNodes.length).toBeGreaterThan(0);

    act(() => handle.unmount());
    expect(container.childNodes.length).toBe(0);
    expect(() => act(() => handle.unmount())).not.toThrow();
    expect(container.childNodes.length).toBe(0);
  });

  it('throws a TypeError when it is not given an element to draw in', () => {
    // Nothing can be drawn without an element, so this is the one case that is an error rather than a quiet no-op.
    expect(() => mount(null as never)).toThrow(TypeError);
  });

  it('uses the engine it is given, rather than making one', () => {
    const engine = makeEngine();
    const container = host();
    const handle = mountIn(container, { engine, size: 60 });

    expect(handle.engine).toBe(engine);
    act(() => handle.send({ type: 'message_sent' }));
    expect(engine.getSnapshot().state).toBe('thinking');
  });
});
