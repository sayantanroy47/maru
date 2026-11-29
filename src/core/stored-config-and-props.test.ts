/**
 * What comes out of storage, or from a caller without types, may hold
 * anything: none of it may throw, or leave something where it does not belong.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Animator, sanitizeConfig } from './animator';
import { DEFAULT_CONFIG, resolveConfig } from './config';
import { AvatarEngine } from './engine';
import { registerWearables } from './packs';
import { defineProps } from './props';
import { sanitizeSettings } from './settings';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('what each kind of tool holds, when it is not a set of choices at all', () => {
  it('falls back to the default set, from a preset or from a config handed over whole', () => {
    expect(resolveConfig('balanced', { look: { kindProps: null } as never }).look.kindProps).toEqual(DEFAULT_CONFIG.look.kindProps);
    expect(resolveConfig('balanced', { look: { kindProps: 'book' } as never }).look.kindProps).toEqual(DEFAULT_CONFIG.look.kindProps);
    const whole = { ...DEFAULT_CONFIG, look: { ...DEFAULT_CONFIG.look, kindProps: null } } as never;
    expect(sanitizeConfig(whole).look.kindProps).toEqual(DEFAULT_CONFIG.look.kindProps);
    // One that is a set of choices is kept as it is.
    expect(resolveConfig('balanced', { look: { kindProps: { shell: 'none' } } }).look.kindProps).toEqual({ shell: 'none' });
  });

  it('draws a running tool without the flair layer throwing', () => {
    let t = 0;
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const engine = new AvatarEngine({ now: () => t, wallClock: () => new Date(2026, 0, 15, 14, 0) });
    const animator = new Animator({ config: resolveConfig('balanced', { look: { kindProps: null } as never }), random: () => 0.37 });
    engine.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    for (let i = 0; i < 120; i++) {
      t += 16;
      animator.step(engine);
    }
    expect(errors.mock.calls.map((args) => String(args[0])).filter((line) => line.includes('flair layer threw'))).toEqual([]);
  });
});

describe('a wearable from a pack, stored in a place it was not made for', () => {
  it('is dropped once its pack is loaded, and kept where it belongs', () => {
    registerWearables({ 'storedtest.visor': { sprite: [{ d: 'M0 0L1 1', fill: 'ink' }], place: 'face' } });
    expect(sanitizeSettings({ wear: { head: 'storedtest.visor' } }).wear.head).toBe('none');
    expect(sanitizeSettings({ wear: { face: 'storedtest.visor' } }).wear.face).toBe('storedtest.visor');
    // A pack that is not loaded: its place is not known, so the name is kept until it is.
    expect(sanitizeSettings({ wear: { head: 'notloaded.cap' } }).wear.head).toBe('notloaded.cap');
  });
});

describe('a prop with something that is not a shape among its shapes', () => {
  it('is reported on the console, and nothing is thrown', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => defineProps({ junk: { shapes: [null as never, 7 as never] } })).not.toThrow();
    expect(String(warn.mock.calls[0]?.[0])).toContain('is not a shape');
  });
});
