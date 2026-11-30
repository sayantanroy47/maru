/**
 * Frame parity for every superpower move, played to its end in its costume,
 * and a few in each of the other ways it can dress for one. The library is
 * registered by `vitest.setup.ts`. See `record.ts`.
 */
import { describe, expect, it } from 'vitest';
import { SUPERPOWER_WEAR, type SuperpowerWear } from '../src/core/config';
import { SUPERPOWERS, SUPERPOWER_NAMES } from '../src/core/superpowers';
import { layout, record, type Take } from './record';

function performed(name: string, wear: SuperpowerWear): Take {
  const ms = SUPERPOWERS[name]?.ms ?? 8_000;
  return {
    name: `${name}${wear === 'costume' ? '' : `, ${wear}`}`,
    options: { behavior: { superpowers: true, superpowerWear: wear }, look: { outfit: 'chef' } },
    script(rec) {
      rec.run(300);
      rec.send({ type: 'superpower', name });
      let started = false;
      rec.runUntil((frame) => {
        if (frame.superpower) started = true;
        return started && !frame.superpower;
      }, ms * 1.5 + 4_000);
      rec.run(1_000);
    },
  };
}

const SAMPLE = SUPERPOWER_NAMES.filter((_, i) => i % 25 === 0);

const TAKES: readonly Take[] = [
  ...SUPERPOWER_NAMES.map((name) => performed(name, 'costume')),
  ...SUPERPOWER_WEAR.filter((wear) => wear !== 'costume').flatMap((wear) => SAMPLE.map((name) => performed(name, wear))),
];

describe('superpowers draw exactly as before', () => {
  it('the whole library is loaded', () => {
    expect(SUPERPOWER_NAMES.length).toBeGreaterThan(200);
  });

  it.each(TAKES.map((take) => [take.name, take] as const))('%s', (_name, take) => {
    const { digest, seen } = record(take);
    expect([...seen.superpowers], 'the move played').toContain(take.name.split(', ')[0]);
    expect(layout(digest)).toMatchSnapshot();
  });
});
