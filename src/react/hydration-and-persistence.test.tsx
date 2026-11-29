// @vitest-environment jsdom
import { act, type ReactElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AvatarEngine } from '../core/engine';
import { DEFAULT_SETTINGS } from '../core/settings';
import { Maru, useAvatarEngine } from './Maru';
import { MaruSettings } from './Settings';
import { clock, must, render } from './kit.test';

/** Keys this file writes to localStorage; cleared after every test so no test sees another's life. */
const KEYS = ['zz-a', 'zz-b', 'k'];

afterEach(() => {
  for (const key of KEYS) localStorage.removeItem(key);
});

/** A console.error line as text: React reports a hydration mismatch to the console as well as to onRecoverableError. */
function hydrationLines(calls: readonly (readonly unknown[])[]): string[] {
  return calls.map((args) => args.map((a) => String(a)).join(' ')).filter((line) => /hydrat|did not match|mismatch/i.test(line));
}

/**
 * Hydrates server markup into a new container on the page, inside `act`, the way a browser does on load.
 * Returns the root, so the test can unmount it, and what React reported as recoverable.
 */
function hydrate(element: ReactElement, html: string): { container: HTMLElement; root: Root; recoverable: unknown[] } {
  const container = document.createElement('div');
  document.body.appendChild(container);
  container.innerHTML = html;
  const recoverable: unknown[] = [];
  const handle: { root?: Root } = {};
  act(() => {
    handle.root = hydrateRoot(container, element, { onRecoverableError: (error) => recoverable.push(error) });
  });
  return { container, root: must(handle.root, 'the hydrated root'), recoverable };
}

/** A host that makes its engine with a persist key that may come later, as a host that loads late does. */
function Host({ k, seen }: { k?: string; seen: { engine?: AvatarEngine } }) {
  const engine = useAvatarEngine({ now: () => clock.now, wallClock: () => new Date(2026, 0, 15, 14), persistKey: k });
  seen.engine = engine;
  return <Maru engine={engine} />;
}

function App() {
  const engine = useAvatarEngine({ now: () => clock.now, wallClock: () => new Date(2026, 0, 15, 14), persistKey: 'k' });
  return <Maru engine={engine} />;
}

describe('persisted life', () => {
  it('carries on with the life stored under a persist key that arrives after mount, rather than overwriting it', () => {
    localStorage.setItem('zz-b', JSON.stringify({ v: 1, savedAt: Date.now(), spirits: 0.8, stress: 0.9, fatigue: 0.7 }));
    const seen: { engine?: AvatarEngine } = {};
    const r = render(<Host seen={seen} />);
    r.rerender(<Host seen={seen} k="zz-b" />);
    // The stored life is loaded into the engine as soon as the key is known, before anything is saved over it.
    expect(must(seen.engine, 'the engine').getLife().stress).toBeGreaterThan(0.5);

    r.unmount();
    const saved = JSON.parse(must(localStorage.getItem('zz-b'), 'the saved life')) as { stress: number };
    expect(saved.stress).toBeGreaterThan(0.5);
  });

  it('starts from the stored life when the persist key is given from the first render', () => {
    localStorage.setItem('zz-a', JSON.stringify({ v: 1, savedAt: Date.now(), spirits: 0, stress: 0.9, fatigue: 0 }));
    const seen: { engine?: AvatarEngine } = {};
    const r = render(<Host seen={seen} k="zz-a" />);
    expect(must(seen.engine, 'the engine').getLife().stress).toBeCloseTo(0.9, 2);
    r.unmount();
  });

  it('hydrates to the server markup when the stored life is not neutral, then shows the stored mood', () => {
    // The server has no storage, so it draws the neutral mood; the stored life must come in only after hydration.
    localStorage.removeItem('k');
    const html = renderToString(<App />);
    expect(html).toContain('data-mood="content"');
    localStorage.setItem('k', JSON.stringify({ v: 1, savedAt: Date.now(), spirits: 0, stress: 0.9, fatigue: 0 }));

    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let hydrated: ReturnType<typeof hydrate> | null = null;
    try {
      hydrated = hydrate(<App />, html);
      expect(hydrated.recoverable).toEqual([]);
      expect(hydrationLines(logged.mock.calls)).toEqual([]);

      const avatar = must(hydrated.container.querySelector<HTMLElement>('.maru-root'), 'the avatar root');
      expect(avatar.dataset.mood).toBe('stressed');
    } finally {
      if (hydrated) {
        const { root, container } = hydrated;
        act(() => root.unmount());
        container.remove();
      }
      logged.mockRestore();
    }
  });
});

describe('MaruSettings across the server and the browser', () => {
  it('shows the part of the day once mounted, so a server and a client in different parts of the day still match', () => {
    // The server and the reader can be in different parts of the day: the day part is read after mount, not while rendering.
    const hours = vi.spyOn(Date.prototype, 'getHours');
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let hydrated: ReturnType<typeof hydrate> | null = null;
    try {
      hours.mockReturnValue(14);
      const element = <MaruSettings value={DEFAULT_SETTINGS} onChange={() => undefined} />;
      const html = renderToString(element);

      hours.mockReturnValue(20);
      hydrated = hydrate(element, html);
      expect(hydrated.recoverable).toEqual([]);
      expect(hydrationLines(logged.mock.calls)).toEqual([]);

      const subtitle = must(hydrated.container.querySelector('.maru-s-sub'), 'the subtitle');
      expect(subtitle.textContent).toContain('this evening');
    } finally {
      if (hydrated) {
        const { root, container } = hydrated;
        act(() => root.unmount());
        container.remove();
      }
      logged.mockRestore();
      hours.mockRestore();
    }
  });
});
