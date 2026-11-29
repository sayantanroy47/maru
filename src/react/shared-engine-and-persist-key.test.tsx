// @vitest-environment jsdom
/**
 * Two avatars on one engine, a life kept under a key that changes hands, and
 * a second finger landing on the avatar: none of them may send the engine
 * back and forth, put one life away under another's key, or poke it by mistake.
 */
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import type { AvatarEngine } from '../core/engine';
import type { AvatarEvent } from '../core/events';
import { DEFAULT_SETTINGS } from '../core/settings';
import { clock, makeEngine, must, render, sendEvent } from './kit.test';
import { Maru, useAvatarEngine } from './Maru';
import { MaruSettings } from './Settings';

const KEYS = ['maru-test-key-a', 'maru-test-key-b', 'maru-test-remount'];
afterEach(() => {
  for (const key of KEYS) localStorage.removeItem(key);
});

/** The events of these types that reach the engine. Past `limit` they are dropped, so a loop ends and the test can say so. */
function watch(engine: AvatarEngine, types: readonly string[], limit = 40): string[] {
  const sent: string[] = [];
  const original = engine.send.bind(engine);
  engine.send = (event: AvatarEvent, at?: number) => {
    if (types.includes(event.type)) {
      sent.push(event.type);
      if (sent.length > limit) return;
    }
    original(event, at);
  };
  return sent;
}

function Holder({ k, seen }: { k?: string; seen: { engine?: AvatarEngine } }) {
  const engine = useAvatarEngine({ now: () => clock.now, wallClock: () => new Date(2026, 0, 15, 14), persistKey: k });
  seen.engine = engine;
  return null;
}

const stored = (key: string): { stress: number } => JSON.parse(must(localStorage.getItem(key), `the life stored under ${key}`)) as { stress: number };
const life = (stress: number): string => JSON.stringify({ v: 1, savedAt: Date.now(), spirits: 0.5, stress, fatigue: 0.1 });

describe('a life kept under a persist key', () => {
  it('stays under its own key when the key changes', () => {
    localStorage.setItem('maru-test-key-a', life(0.1));
    localStorage.setItem('maru-test-key-b', life(0.9));
    const seen: { engine?: AvatarEngine } = {};
    const r = render(<Holder seen={seen} k="maru-test-key-a" />);
    r.rerender(<Holder seen={seen} k="maru-test-key-b" />);
    // It carries on with B's life, and A's is still A's.
    expect(must(seen.engine, 'the engine').getLife().stress).toBeGreaterThan(0.5);
    expect(stored('maru-test-key-a').stress).toBeLessThan(0.5);
    r.unmount();
    // Put away on the way out, under the key it had then.
    expect(stored('maru-test-key-b').stress).toBeGreaterThan(0.5);
    expect(stored('maru-test-key-a').stress).toBeLessThan(0.5);
  });

  it('is handed on, as it stands, to a component that takes over the key in the same update', () => {
    localStorage.setItem('maru-test-remount', life(0.1));
    const first: { engine?: AvatarEngine } = {};
    const r = render(<Holder key="one" seen={first} k="maru-test-remount" />);
    // Changed since it was taken up, and not yet put away by the timer.
    sendEvent(must(first.engine, 'the first engine'), { type: 'life', set: { stress: 0.8 } });
    const second: { engine?: AvatarEngine } = {};
    r.rerender(<Holder key="two" seen={second} k="maru-test-remount" />);
    expect(second.engine).not.toBe(first.engine);
    expect(must(second.engine, 'the second engine').getLife().stress).toBeGreaterThan(0.5);
    r.unmount();
  });
});

describe('two avatars on one engine', () => {
  it('leaves the host its powered form when a settings panel mirrors its engine', () => {
    const engine = makeEngine();
    const sent = watch(engine, ['power_up', 'power_down']);
    const r = render(
      <>
        <Maru engine={engine} powered />
        <MaruSettings engine={engine} value={DEFAULT_SETTINGS} onChange={() => undefined} />
      </>,
    );
    expect(sent).toEqual(['power_up']);
    expect(engine.getSnapshot().powered).toBe(true);
    r.unmount();
  });

  it('lets the panel power up an engine whose host says nothing about it, shows it on the chip, and puts it back on the way out', () => {
    const engine = makeEngine();
    const sent = watch(engine, ['power_up', 'power_down']);
    const r = render(
      <>
        <Maru engine={engine} />
        <MaruSettings engine={engine} value={DEFAULT_SETTINGS} onChange={() => undefined} />
      </>,
    );
    const chip = (): HTMLButtonElement =>
      must(
        [...r.container.querySelectorAll<HTMLButtonElement>('button')].find((button) => button.textContent === 'Power'),
        'the Power chip',
      );
    expect(chip().getAttribute('aria-pressed')).toBe('false');
    act(() => chip().click());
    expect(engine.getSnapshot().powered).toBe(true);
    expect(chip().getAttribute('aria-pressed')).toBe('true');
    r.unmount();
    expect(engine.getSnapshot().powered).toBe(false);
    expect(sent).toEqual(['power_up', 'power_down']);
  });

  it('settles, with the host having the last word, when the panel is pressed against a host that says not powered', () => {
    const engine = makeEngine();
    const sent = watch(engine, ['power_up', 'power_down']);
    const r = render(
      <>
        <Maru engine={engine} powered={false} />
        <MaruSettings engine={engine} value={DEFAULT_SETTINGS} onChange={() => undefined} />
      </>,
    );
    const chip = must(
      [...r.container.querySelectorAll<HTMLButtonElement>('button')].find((button) => button.textContent === 'Power'),
      'the Power chip',
    );
    act(() => chip.click());
    expect(sent).toEqual(['power_up', 'power_down']);
    expect(engine.getSnapshot().powered).toBe(false);
    r.unmount();
  });

  it('gives way after a few rounds when two avatars are told different things, instead of going on for ever', () => {
    const engine = makeEngine();
    const sent = watch(engine, ['power_up', 'power_down'], 200);
    const r = render(
      <>
        <Maru engine={engine} powered />
        <Maru engine={engine} powered={false} />
      </>,
    );
    expect(sent.length).toBeLessThanOrEqual(8);
    // With only one of them saying anything, and that one asked anew, it is as that one says.
    r.rerender(
      <>
        <Maru engine={engine} powered={false} />
        <Maru engine={engine} />
      </>,
    );
    r.rerender(
      <>
        <Maru engine={engine} powered />
        <Maru engine={engine} />
      </>,
    );
    expect(engine.getSnapshot().powered).toBe(true);
    expect(sent.length).toBeLessThanOrEqual(12);
    r.unmount();
  });

  it('still brings the engine back to its prop after every reset, however many', () => {
    const engine = makeEngine();
    const r = render(<Maru engine={engine} powered />);
    expect(engine.getSnapshot().powered).toBe(true);
    for (let i = 0; i < 8; i++) {
      // A new session every so often, each one wiping the engine.
      clock.now += 5_000;
      sendEvent(engine, { type: 'reset' });
      expect(engine.getSnapshot().powered).toBe(true);
    }
    r.unmount();
  });
});

describe('a second finger on the avatar', () => {
  /** A pointer event with an id, through the page's own listeners. */
  function pointer(el: Element, type: string, x: number, y: number, id: number, timeStamp: number): void {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: id });
    Object.defineProperty(event, 'timeStamp', { value: timeStamp });
    act(() => {
      el.dispatchEvent(event);
    });
  }

  it('does not turn the first finger letting go of a drag into a poke', () => {
    const engine = makeEngine();
    const sent = watch(engine, ['poke']);
    const r = render(<Maru engine={engine} />);
    const avatar = must(r.container.querySelector<HTMLElement>('.maru-root'), 'the avatar');
    pointer(avatar, 'pointerdown', 10, 10, 1, 1_000);
    pointer(avatar, 'pointermove', 40, 10, 1, 1_010);
    pointer(avatar, 'pointerdown', 42, 10, 2, 1_020);
    pointer(avatar, 'pointerup', 40, 10, 1, 1_100);
    pointer(avatar, 'pointerup', 42, 10, 2, 1_150);
    expect(sent).toEqual([]);
    // A plain press and release is still a poke.
    pointer(avatar, 'pointerdown', 10, 10, 3, 2_000);
    pointer(avatar, 'pointerup', 10, 10, 3, 2_050);
    expect(sent).toEqual(['poke']);
    r.unmount();
  });
});
