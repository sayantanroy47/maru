/**
 * The built-in feelings, one file each: every name in `EMOTIONS` has exactly
 * one, named after it, and the part of each that a pack's feeling could also
 * say passes the same checks a pack's feeling must. How they look is held in
 * place by the parity takes (`parity/feelings.test.ts`).
 */
import { describe, expect, it, vi } from 'vitest';
import { EMOTIONS, EMOTION_LIFTS, EMOTION_MS } from '../events';
import { registerFeelings } from '../packs';
import { isFeeling } from '../registry';
import { BUILT_IN_FEELINGS } from './index';

/** The files beside this one, as `name.ts`, but for the shared ones and the tests. */
const FILES = Object.keys(import.meta.glob('./*.ts'))
  .map((path) => path.slice(2))
  .filter((name) => !name.endsWith('.test.ts') && name !== 'act.ts' && name !== 'index.ts');

describe('the built-in feelings', () => {
  it('has one definition for every name in EMOTIONS, and nothing else', () => {
    expect(Object.keys(BUILT_IN_FEELINGS).sort()).toEqual([...EMOTIONS].sort());
  });

  it('keeps each in a file named after it', () => {
    expect(FILES.map((name) => name.replace(/\.ts$/, '')).sort()).toEqual([...EMOTIONS].sort());
  });

  it('gives every feeling a pose, and its lift only to the feelings that have one', () => {
    for (const name of EMOTIONS) {
      expect(typeof BUILT_IN_FEELINGS[name].pose, name).toBe('function');
      expect(EMOTION_MS[name], name).toBeGreaterThan(0);
    }
    for (const name of Object.keys(EMOTION_LIFTS)) expect(EMOTIONS, name).toContain(name);
  });

  it('says only what a pack could say in the parts a pack shares, and passes the same checks', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerFeelings(
      Object.fromEntries(
        EMOTIONS.map((name) => {
          const def = BUILT_IN_FEELINGS[name];
          const lifts = EMOTION_LIFTS[name];
          return [`builtin.${name}`, { ms: EMOTION_MS[name], pose: def.pose as never, mouth: def.mouth as never, traits: def.traits, ...(lifts ? { lifts } : {}) }];
        }),
      ),
    );
    expect(warn).not.toHaveBeenCalled();
    for (const name of EMOTIONS) expect(isFeeling(`builtin.${name}`), name).toBe(true);
    warn.mockRestore();
  });
});
