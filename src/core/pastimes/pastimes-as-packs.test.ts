/**
 * The promise of the pack API for pastimes: every built-in pastime,
 * registered again through `registerPastimes` under a pack's name (with what
 * it does for its inner life, which the engine keeps in `PASTIME_RESTS` for
 * the built-in ones), plays every way it can turn out frame for frame as the
 * built-in one does, and leaves its inner life the same.
 */
import { describe, expect, it, vi } from 'vitest';
import { FRAME_MS, makeSim } from '../../../bench/sim';
import { PASTIMES, type PastimeName } from '../events';
import { PASTIME_RESTS } from '../life';
import { registerPastimes } from '../packs';
import { PASTIME_MS } from '../pastimes';
import { isPastime } from '../registry';
import { BUILT_IN_PASTIMES } from './index';

const copy = (name: PastimeName) => `builtin.${name}`;

const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
registerPastimes(Object.fromEntries(PASTIMES.map((name) => [copy(name), { ...BUILT_IN_PASTIMES[name], ...PASTIME_RESTS[name] }])));
const warned = warn.mock.calls.length;
warn.mockRestore();

/** Every frame of one version, played to its end, and the inner life it leaves, as text. */
function played(name: string, version: string, ms: number): string {
  const sim = makeSim({ behavior: { pastimes: true, fidgets: 0 } });
  sim.run(300);
  sim.send({ type: 'pastime', name, version, mood: 'easy', feeling: 'none' });
  const frames: string[] = [];
  for (let t = 0; t < ms * 1.4 + 3_000; t += FRAME_MS) {
    const frame = sim.frame();
    // The frame names the pastime playing; everything else must be the same.
    frames.push(JSON.stringify({ ...frame, pastime: frame.pastime === null ? null : 'pastime' }));
  }
  return frames.join('\n') + JSON.stringify(sim.engine.getLife());
}

describe('built-in pastimes as pack pastimes', () => {
  it('pass the checks a pack pastime must pass, every one', () => {
    expect(warned).toBe(0);
    for (const name of PASTIMES) expect(isPastime(copy(name)), name).toBe(true);
  });

  it.each(PASTIMES.map((name) => [name] as const))('%s, registered as a pack pastime, plays every version exactly as the built-in one', (name) => {
    for (const version of BUILT_IN_PASTIMES[name].versions) {
      expect(played(copy(name), version.name, PASTIME_MS[name]), version.name).toBe(played(name, version.name, PASTIME_MS[name]));
    }
  });
});
