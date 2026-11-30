// @vitest-environment jsdom
/**
 * A pack's drawing can have up to `MAX_SPRITE_SHAPES` shapes, and the mounted
 * avatar paints every one of them, in order, where it is worn.
 */
import { describe, expect, it, vi } from 'vitest';
import { registerWearables } from '../core/packs';
import { MAX_SPRITE_SHAPES, wearableNames, type Shape } from '../core/shapes';
import { Maru } from './Maru';
import { frame, makeEngine, render } from './kit.test';

/** A drawing of `count` tiny squares, each with a path of its own that can be found in the page. */
function mosaic(count: number, row: number): Shape[] {
  return Array.from({ length: count }, (_, i) => ({ d: `M${(i % 8) - 4} ${row + Math.floor(i / 8)}h0.5v0.5h-0.5Z`, fill: 'ink' as const }));
}

describe('detailed drawings', () => {
  it('paints every shape of a wearable drawn with the most shapes allowed', () => {
    const sprite = mosaic(MAX_SPRITE_SHAPES, -40);
    registerWearables({ 'test.mosaic': { sprite, place: 'head' } });
    const { container } = render(<Maru engine={makeEngine()} look={{ wear: { head: 'test.mosaic' } }} />);
    frame(3);
    const wanted = sprite.map((shape) => shape.d);
    const painted = Array.from(container.querySelectorAll('path'))
      .map((path) => path.getAttribute('d') ?? '')
      .filter((d) => wanted.includes(d));
    expect(painted).toEqual(wanted);
  });

  it('skips a wearable with one shape more than that, and says so', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerWearables({ 'test.toomuch': { sprite: mosaic(MAX_SPRITE_SHAPES + 1, -60), place: 'head' } });
    expect(wearableNames()).not.toContain('test.toomuch');
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/test\.toomuch.*at most 64 shapes/);
    warn.mockRestore();
  });
});
