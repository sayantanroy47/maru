/**
 * The built-in pastimes, one file each: every name in `PASTIMES` has exactly
 * one, named after it, in the shape a pack's pastime takes. How they look,
 * and what they do for its inner life, is held in place by the parity takes
 * (`parity/pastimes.test.ts`).
 */
import { describe, expect, it } from 'vitest';
import { PASTIMES } from '../events';
import { PASTIME_RESTS } from '../life';
import { GREETINGS, PASTIME_MS, PASTIME_VERSIONS } from '../pastimes';
import { BUILT_IN_PASTIMES } from './index';

/** The files beside this one, as `name.ts`, but for the shared ones and the tests. */
const FILES = Object.keys(import.meta.glob('./*.ts'))
  .map((path) => path.slice(2))
  .filter((name) => !name.endsWith('.test.ts') && name !== 'index.ts' && name !== 'stage-helpers.ts');

describe('the built-in pastimes', () => {
  it('has one definition for every name in PASTIMES, in that order', () => {
    expect(Object.keys(BUILT_IN_PASTIMES)).toEqual([...PASTIMES]);
  });

  it('keeps each in a file named after it', () => {
    expect(FILES.map((name) => name.replace(/\.ts$/, '')).sort()).toEqual([...PASTIMES].sort());
  });

  it('gives each a length, versions, a pose and a stage, and the tables read them', () => {
    for (const name of PASTIMES) {
      const def = BUILT_IN_PASTIMES[name];
      expect(def.ms, name).toBeGreaterThanOrEqual(500);
      expect(def.versions.length, name).toBeGreaterThan(0);
      expect(typeof def.pose, name).toBe('function');
      expect(typeof def.stage, name).toBe('function');
      expect(PASTIME_MS[name]).toBe(def.ms);
      expect(PASTIME_VERSIONS[name]).toBe(def.versions);
    }
  });

  it('says hello with the same pastimes, in the same order, as before they moved', () => {
    expect(GREETINGS).toEqual({
      morning: ['coffee', 'stretch', 'teeth', 'tea', 'cat'],
      day: ['stretch', 'dance', 'noodles', 'magic'],
      evening: ['dance', 'music', 'cookie', 'magic', 'tea', 'cat', 'karaoke'],
      night: ['stargaze', 'stretch'],
    });
  });

  it('rests it only through pastimes that exist', () => {
    for (const name of Object.keys(PASTIME_RESTS)) expect(PASTIMES as readonly string[], name).toContain(name);
  });
});
