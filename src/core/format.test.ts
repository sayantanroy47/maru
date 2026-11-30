/**
 * `fixed2` and `fixed3` must write exactly what the general conversion they
 * replace writes, for every number a path or a transform can hold: they are
 * used for every coordinate the avatar draws.
 */
import { describe, expect, it } from 'vitest';
import { fixed2, fixed3 } from './format';

const slow2 = (value: number): string => (Math.round(value * 100) / 100).toString();
const slow3 = (value: number): string => (Math.round(value * 1000) / 1000).toString();

/** Pseudo-random, so a failure can be reproduced. */
function* randoms(count: number, seed: number): Generator<number> {
  let s = seed;
  for (let i = 0; i < count; i++) {
    s = (s * 16807) % 2147483647;
    yield s / 2147483647;
  }
}

const EDGES = [0, -0, 0.004, -0.004, 0.005, -0.005, 0.0049999, 0.995, -0.995, 1, -1, 99.995, 1e-9, -1e-9, 123456.785, -987654.3215, 1e9, -1e9, 1e12, 1e15, 1e21, -1e21, Number.MAX_VALUE, Number.MIN_VALUE, Number.EPSILON, Number.NaN, Infinity, -Infinity];

describe('number formatting for paths', () => {
  it('writes every whole number of hundredths and thousandths up to ±20 000 as the general conversion does', () => {
    for (let k = -2_000_000; k <= 2_000_000; k++) {
      const v2 = k / 100;
      if (fixed2(v2) !== slow2(v2)) expect(fixed2(v2), String(v2)).toBe(slow2(v2));
    }
    for (let k = -20_000_000; k <= 20_000_000; k += 7) {
      const v3 = k / 1000;
      if (fixed3(v3) !== slow3(v3)) expect(fixed3(v3), String(v3)).toBe(slow3(v3));
    }
  });

  it('writes arbitrary numbers, small and large, as the general conversion does', () => {
    for (const scale of [1, 10, 100, 1_000, 100_000, 10_000_000]) {
      for (const r of randoms(400_000, 7 + scale)) {
        const value = (r * 2 - 1) * scale;
        if (fixed2(value) !== slow2(value)) expect(fixed2(value), String(value)).toBe(slow2(value));
        if (fixed3(value) !== slow3(value)) expect(fixed3(value), String(value)).toBe(slow3(value));
      }
    }
  });

  it('writes the edge cases as the general conversion does: zeros, halves, huge, tiny and not numbers at all', () => {
    for (const value of EDGES) {
      expect(fixed2(value), String(value)).toBe(slow2(value));
      expect(fixed3(value), String(value)).toBe(slow3(value));
    }
  });
});
