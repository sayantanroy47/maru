/**
 * The built-in feelings, one file each, written in the shape of a pack's
 * feeling. Every name in `EMOTIONS` has exactly one, named after it; and each,
 * registered again through `registerFeelings` under a pack's name, acts out
 * frame for frame what the built-in one does. That is the promise of the pack
 * API: anything the library's own feelings do, a pack's can.
 */
import { describe, expect, it, vi } from 'vitest';
import { makeSim } from '../../../bench/sim';
import { EMOTIONS, EMOTION_LIFTS, EMOTION_MS, type Emotion } from '../events';
import { registerFeelings } from '../packs';
import { isFeeling } from '../registry';
import { BUILT_IN_FEELINGS } from './index';

/** The files beside this one, as `name.ts`, but for the shared ones and the tests. */
const FILES = Object.keys(import.meta.glob('./*.ts'))
  .map((path) => path.slice(2))
  .filter((name) => !name.endsWith('.test.ts') && name !== 'act.ts' && name !== 'index.ts');

const copy = (name: Emotion) => `builtin.${name}`;

const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
registerFeelings(
  Object.fromEntries(
    EMOTIONS.map((name) => {
      const lifts = EMOTION_LIFTS[name];
      return [copy(name), { ...BUILT_IN_FEELINGS[name], ms: EMOTION_MS[name], ...(lifts ? { lifts } : {}) }];
    }),
  ),
);
const warned = warn.mock.calls.length;
warn.mockRestore();

/** Every frame of a feeling acted from idle, and the inner life it leaves, as text. */
function acted(emotion: string, still: boolean): string {
  const sim = makeSim({ still });
  sim.run(300);
  sim.send({ type: 'express', emotion });
  const frames: string[] = [];
  const ms = EMOTION_MS[emotion.replace('builtin.', '') as Emotion] + 600;
  for (let t = 0; t < ms; t += 1000 / 60) frames.push(JSON.stringify(sim.frame()));
  return frames.join('\n') + JSON.stringify(sim.engine.getLife());
}

describe('the built-in feelings', () => {
  it('has one definition for every name in EMOTIONS, and nothing else', () => {
    expect(Object.keys(BUILT_IN_FEELINGS).sort()).toEqual([...EMOTIONS].sort());
  });

  it('keeps each in a file named after it', () => {
    expect(FILES.map((name) => name.replace(/\.ts$/, '')).sort()).toEqual([...EMOTIONS].sort());
  });

  it('passes the checks a pack feeling must pass, every part of every one', () => {
    expect(warned).toBe(0);
    for (const name of EMOTIONS) expect(isFeeling(copy(name)), name).toBe(true);
  });

  it.each(EMOTIONS.map((name) => [name] as const))('%s, registered as a pack feeling, acts exactly as the built-in one', (name) => {
    expect(acted(copy(name), false)).toBe(acted(name, false));
    expect(acted(copy(name), true)).toBe(acted(name, true));
  });
});
