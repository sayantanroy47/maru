// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { AvatarEvent } from '../core/events';
import { DEFAULT_SETTINGS, type AvatarSettings } from '../core/settings';
import { MaruSettings } from './Settings';
import { findRole, makeEngine, must, press, render, sendEvent } from './kit.test';

/** The keys whose values differ between two settings objects. */
function changedKeys(before: AvatarSettings, after: AvatarSettings): string[] {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]) as Set<keyof AvatarSettings>;
  return [...keys].filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

/** The first switch with this name, which a toggle is found by. */
function switchNamed(root: ParentNode, name: string): HTMLButtonElement {
  return must(findRole(root, 'switch', name)[0], `the switch "${name}"`) as HTMLButtonElement;
}

/** The "Try it" chips: the buttons that show something on the preview. */
function tryItChips(root: ParentNode): HTMLButtonElement[] {
  const group = must(findRole(root, 'group', 'Try it')[0], 'the "Try it" group');
  return Array.from(group.querySelectorAll<HTMLButtonElement>('button'));
}

describe('MaruSettings', () => {
  it('reports a change to the one setting a switch changed, and nothing else', () => {
    // The panel is controlled: it hands back the whole value with one field different, so the host can store it as it is.
    const onChange = vi.fn();
    const r = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={onChange} />);

    act(() => switchNamed(r.container, 'Shows messages').click());
    expect(onChange).toHaveBeenCalledTimes(1);
    const shows = onChange.mock.calls[0]?.[0] as AvatarSettings;
    expect(changedKeys(DEFAULT_SETTINGS, shows)).toEqual(['speech']);
    expect(shows.speech).toBe(false);

    act(() => switchNamed(r.container, 'Announces to screen readers').click());
    expect(onChange).toHaveBeenCalledTimes(2);
    const announces = onChange.mock.calls[1]?.[0] as AvatarSettings;
    expect(changedKeys(DEFAULT_SETTINGS, announces)).toEqual(['announce']);
    expect(announces.announce).toBe(false);
  });

  it('moves one checked option in a radio group with the arrow keys, Home and End', () => {
    // A radio group takes one Tab stop, and the arrows move the choice and the focus together.
    const onChange = vi.fn();
    const r = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={onChange} />);
    const group = () => must(findRole(r.container, 'radiogroup', 'Temperament')[0], 'the temperament group');
    const options = () => findRole(group(), 'radio');
    const named = (name: string) => must(options().find((el) => el.textContent?.trim() === name), `the ${name} option`);

    // Exactly one option is in the Tab order: the checked one.
    expect(options().filter((el) => el.getAttribute('tabindex') === '0').map((el) => el.textContent)).toEqual(['Balanced']);
    expect(named('Balanced').getAttribute('aria-checked')).toBe('true');

    press(named('Balanced'), 'ArrowRight');
    expect(onChange).toHaveBeenCalledTimes(1);
    const playful = onChange.mock.calls[0]?.[0] as AvatarSettings;
    expect(playful.personality).toBe('playful');

    // The panel is controlled: the host stores the value, and the panel shows it.
    r.rerender(<MaruSettings value={playful} onChange={onChange} />);
    expect(named('Playful').getAttribute('aria-checked')).toBe('true');
    expect(named('Balanced').getAttribute('aria-checked')).toBe('false');
    expect(document.activeElement).toBe(named('Playful'));
    expect(options().filter((el) => el.getAttribute('tabindex') === '0').map((el) => el.textContent)).toEqual(['Playful']);

    press(named('Playful'), 'Home');
    expect((onChange.mock.calls.at(-1)?.[0] as AvatarSettings).personality).toBe('calm');
    r.rerender(<MaruSettings value={onChange.mock.calls.at(-1)?.[0] as AvatarSettings} onChange={onChange} />);
    expect(document.activeElement).toBe(named('Calm'));

    press(named('Calm'), 'End');
    expect((onChange.mock.calls.at(-1)?.[0] as AvatarSettings).personality).toBe('playful');
  });

  it('disables the try-it chips while a real turn is open on the host engine, and sends nothing when one is clicked', () => {
    // A host's own turn is not the panel's to wipe: while one is open the chips wait, and a click does nothing to the engine.
    const engine = makeEngine();
    sendEvent(engine, { type: 'tool_start', id: 'real' });

    const sent: AvatarEvent[] = [];
    const realSend = engine.send.bind(engine);
    engine.send = (event: AvatarEvent, at?: number) => {
      sent.push(event);
      realSend(event, at);
    };

    const r = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={vi.fn()} engine={engine} />);
    const chips = tryItChips(r.container);
    expect(chips.map((chip) => chip.textContent)).toContain('Think');
    for (const chip of chips) expect(chip.disabled, `${chip.textContent} while busy`).toBe(true);

    const before = sent.length;
    act(() => must(chips.find((chip) => chip.textContent === 'Think'), 'the Think chip').click());
    expect(sent.length).toBe(before);
    expect(engine.explain().runningTools).toEqual(['real']);
    expect(engine.getSnapshot().state).toBe('working');
    expect(sent.some((event) => event.type === 'reset')).toBe(false);
  });

  it('runs a trial on its own preview engine, and a host idle engine is left clean when the panel goes mid-trial', () => {
    // With no engine of its own the panel shows the trial on its own preview. With a host engine, a trial the panel
    // starts must be closed when the panel goes away, so nothing it opened stays open on the host.
    const own = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={vi.fn()} />);
    const preview = must(own.container.querySelector<HTMLElement>('.maru-s-avatar .maru-root'), 'the preview avatar');
    act(() => must(tryItChips(own.container).find((chip) => chip.textContent === 'Work'), 'the Work chip').click());
    expect(preview.dataset.state).toBe('working');
    own.unmount();

    const host = makeEngine();
    const hosted = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={vi.fn()} engine={host} />);
    act(() => must(tryItChips(hosted.container).find((chip) => chip.textContent === 'Think'), 'the Think chip').click());
    expect(host.explain().turnOpenForMs).not.toBeNull();
    hosted.unmount();
    expect(host.explain().turnOpenForMs).toBeNull();
  });

  it('chooses a trailing piece of cloth with its radio, and changes nothing else', () => {
    const onChange = vi.fn();
    const r = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={onChange} />);
    const group = must(findRole(r.container, 'radiogroup', 'Trailing')[0], 'the trailing group');
    act(() => must(findRole(group, 'radio').find((el) => el.textContent?.trim() === 'Scarf'), 'the Scarf option').click());
    expect(onChange).toHaveBeenCalledTimes(1);
    const next = onChange.mock.calls[0]?.[0] as AvatarSettings;
    expect(changedKeys(DEFAULT_SETTINGS, next)).toEqual(['trailing']);
    expect(next.trailing).toBe('scarf');
  });

  it('has a softness slider in the motion section of fine tuning', () => {
    const r = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={vi.fn()} />);
    const motion = must(
      Array.from(r.container.querySelectorAll<HTMLButtonElement>('.maru-s-fold-head')).find((el) => el.textContent?.startsWith('Motion')),
      'the Motion section',
    );
    act(() => motion.click());
    const label = must(Array.from(r.container.querySelectorAll('label')).find((el) => el.textContent === 'Softness'), 'the Softness label');
    const slider = must(
      Array.from(r.container.querySelectorAll<HTMLInputElement>('input[type="range"]')).find((el) => el.id === label.htmlFor),
      'the Softness slider',
    );
    expect(slider.value).toBe('1');
  });
});
