// @vitest-environment jsdom
/**
 * The settings panel offers what packs registered beside the built-in
 * choices: an outfit, a palette, a temperament, each under its own title,
 * and picking one changes the settings as a built-in choice would.
 */
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { registerPack } from '../core/packs';
import { DEFAULT_SETTINGS, type AvatarSettings } from '../core/settings';
import { MaruSettings } from './Settings';
import { must, render } from './kit.test';

registerPack({
  name: 'acme',
  outfits: { 'acme.racer': { head: 'racingHelmet', body: 'jersey', title: 'Racer' } },
  palettes: { 'acme.dusk': { colors: { body: '#5b4b8a' }, title: 'Dusk' } },
  personalities: { 'acme.zen': { behavior: { motion: 0.5 }, title: 'Zen' } },
});

function button(root: ParentNode, group: string, name: string): HTMLButtonElement {
  const radios = must(root.querySelector(`[role="radiogroup"][aria-label="${group}"]`), group);
  const found = [...radios.querySelectorAll('button')].find((b) => b.textContent === name || b.getAttribute('aria-label') === name);
  return must(found as HTMLButtonElement | undefined, `${group}: ${name}`);
}

describe('the settings panel and packs', () => {
  it('lists a pack outfit and palette under their titles, and picks them', () => {
    const onChange = vi.fn<(next: AvatarSettings) => void>();
    const { container } = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={onChange} />);
    act(() => button(container, 'Outfit', 'Racer').click());
    expect(onChange.mock.lastCall?.[0].wear).toEqual({ head: 'racingHelmet', face: 'none', body: 'jersey', back: 'none' });
    const swatch = button(container, 'Colour', 'Dusk');
    expect(swatch.style.getPropertyValue('--mr-s-swatch')).toBe('#5b4b8a');
    act(() => swatch.click());
    expect(onChange.mock.lastCall?.[0].palette).toBe('acme.dusk');
  });

  it('offers a pack temperament beside the built-in ones', () => {
    const onChange = vi.fn<(next: AvatarSettings) => void>();
    const { container } = render(<MaruSettings value={DEFAULT_SETTINGS} onChange={onChange} />);
    const zen = must([...container.querySelectorAll('button, [role="radio"]')].find((b) => b.textContent === 'Zen') as HTMLElement | undefined, 'Zen');
    act(() => zen.click());
    expect(onChange.mock.lastCall?.[0].personality).toBe('acme.zen');
    expect(onChange.mock.lastCall?.[0].motion).toBe(0.5);
  });
});
