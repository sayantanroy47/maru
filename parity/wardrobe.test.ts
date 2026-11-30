/**
 * Frame parity for everything it can wear: each piece in its slot, awake and
 * asleep (where it settles for the night), each outfit whole (where some sleep
 * in a way of their own), and each cloth that trails behind. See `record.ts`.
 */
import { describe, expect, it } from 'vitest';
import { TRAILING } from '../src/core/config';
import { SLEEP_STYLES } from '../src/core/sleepwear';
import { OUTFIT_NAMES, WARDROBE, WEAR_SLOTS } from '../src/core/wardrobe';
import { layout, record, type Take } from './record';

const awakeThenAsleep: Take['script'] = (rec) => {
  rec.run(1_200);
  rec.send({ type: 'poke', dir: 1 });
  rec.run(800);
  rec.send({ type: 'sleep' });
  rec.run(4_500);
};

const TAKES: readonly Take[] = [
  ...WEAR_SLOTS.flatMap((slot) =>
    WARDROBE[slot]
      .filter((name) => name !== 'none')
      .map(
        (name): Take => ({
          name: `${slot}: ${name}`,
          options: { look: { wear: { head: 'none', face: 'none', body: 'none', back: 'none', [slot]: name } }, behavior: { sleepStyle: 'settled' } },
          script: awakeThenAsleep,
        }),
      ),
  ),
  ...OUTFIT_NAMES.map(
    (name): Take => ({
      name: `outfit: ${name}`,
      options: { look: { outfit: name }, behavior: { sleepStyle: 'signature' } },
      script: awakeThenAsleep,
    }),
  ),
  ...SLEEP_STYLES.map(
    (style): Take => ({
      name: `wizard asleep, ${style}`,
      options: { look: { outfit: 'wizard' }, behavior: { sleepStyle: style } },
      script: awakeThenAsleep,
    }),
  ),
  ...TRAILING.filter((name) => name !== 'none').map(
    (name): Take => ({
      name: `trailing: ${name}`,
      options: { look: { trailing: name } },
      script(rec) {
        rec.run(600);
        rec.send({ type: 'flick' });
        rec.run(2_000);
        rec.send({ type: 'express', emotion: 'excited' });
        rec.run(2_400);
      },
    }),
  ),
  {
    name: 'legacy wearable: crown',
    options: { look: { wearable: 'crown' } },
    script: awakeThenAsleep,
  },
];

describe('the wardrobe draws exactly as before', () => {
  it.each(TAKES.map((take) => [take.name, take] as const))('%s', (_name, take) => {
    const { digest, seen } = record(take);
    expect(seen.states.has('sleeping') || take.name.startsWith('trailing'), 'it fell asleep').toBe(true);
    expect(layout(digest)).toMatchSnapshot();
  });
});
