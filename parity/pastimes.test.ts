/**
 * Frame parity for every built-in pastime: every way it can turn out, every
 * mood it can be played in. (With motion reduced it never starts one; the
 * states takes cover that.) Each take plays the
 * pastime to its end and on through the feeling it ends on, so what it does
 * to its inner life is fingerprinted too. See `record.ts`.
 */
import { describe, expect, it } from 'vitest';
import { PASTIMES, PASTIME_MOODS, type PastimeMood, type PastimeName } from '../src/core/events';
import { PASTIME_MS, PASTIME_VERSIONS } from '../src/core/pastimes';
import { layout, record, type Take } from './record';

function played(name: PastimeName, version: string, mood: PastimeMood): Take {
  const feeling = PASTIME_VERSIONS[name].find((v) => v.name === version)?.feelings[0] ?? 'none';
  return {
    name: `${name}: ${version}, ${mood}`,
    options: { behavior: { pastimes: true, fidgets: 0 } },
    script(rec) {
      rec.run(300);
      rec.send({ type: 'pastime', name, version, mood, feeling });
      let started = false;
      rec.runUntil((frame) => {
        if (frame.pastime) started = true;
        return started && !frame.pastime;
      }, PASTIME_MS[name] * 1.5 + 4_000);
      rec.run(2_500);
    },
  };
}

const TAKES: readonly Take[] = PASTIMES.flatMap((name) => {
  const versions = PASTIME_VERSIONS[name].map((v) => v.name);
  const first = versions[0] ?? 'plain';
  return [
    ...versions.map((version) => played(name, version, 'easy')),
    ...PASTIME_MOODS.filter((mood) => mood !== 'easy').map((mood) => played(name, first, mood)),
  ];
});

describe('pastimes draw exactly as before', () => {
  it.each(TAKES.map((take) => [take.name, take] as const))('%s', (_name, take) => {
    const { digest, seen } = record(take);
    expect([...seen.pastimes], 'the pastime played').toContain(take.name.split(':')[0]);
    expect(layout(digest)).toMatchSnapshot();
  });
});
