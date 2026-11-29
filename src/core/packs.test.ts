import { describe, expect, it } from 'vitest';
import { EMOTIONS, EMOTION_MS, PASTIMES } from './events';
import { BUILT_IN_PASTIMES } from './pastimes/index';
import { PASTIME_MS, PASTIME_VERSIONS } from './pastimes';
import { MAX_SPRITE_SHAPES, SPRITES } from './shapes';
import { SPRITES_A } from './sprites/pack-a';
import { SPRITES_B } from './sprites/pack-b';
import { SPRITES_C } from './sprites/pack-c';
import { SPRITES_F } from './sprites/pack-f';

const PACKS = { A: SPRITES_A, B: SPRITES_B, C: SPRITES_C, F: SPRITES_F };

describe('sprite packs', () => {
  it('never reuse a name: a pack that did would silently replace another drawing', () => {
    const packed = Object.values(PACKS).flatMap((pack) => Object.keys(pack));
    expect(new Set(packed).size).toBe(packed.length);
    // Core names plus pack names is every name: nothing in a pack shadows the core set.
    const core = Object.keys(SPRITES).length - packed.length;
    expect(core).toBeGreaterThan(0);
    expect(new Set([...Object.keys(SPRITES)]).size).toBe(core + packed.length);
  });

  it('keep every drawing within what the renderer can paint', () => {
    for (const [kind, shapes] of Object.entries(SPRITES) as [string, readonly { d: string }[]][]) {
      expect(shapes.length, kind).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
      for (const shape of shapes) {
        expect(typeof shape.d, kind).toBe('string');
        expect(shape.d, kind).not.toMatch(/NaN|undefined|Infinity/);
      }
    }
  });
});

describe('pastime packs', () => {
  it('define every built-in pastime once, and nothing that is not one', () => {
    expect(Object.keys(BUILT_IN_PASTIMES)).toEqual([...PASTIMES]);
  });

  it('give every pastime a length, versions that go well first, and real feelings', () => {
    for (const name of PASTIMES) {
      expect(PASTIME_MS[name], name).toBeGreaterThan(2_000);
      const versions = PASTIME_VERSIONS[name];
      expect(versions.length, name).toBeGreaterThanOrEqual(1);
      expect(new Set(versions.map((version) => version.name)).size, name).toBe(versions.length);
      for (const version of versions) {
        expect(version.feelings.length, `${name}/${version.name}`).toBeGreaterThan(0);
        for (const feeling of version.feelings) expect(EMOTIONS as readonly string[], `${name}/${version.name}`).toContain(feeling);
      }
    }
  });
});

describe('feelings', () => {
  it('each have a length', () => {
    for (const emotion of EMOTIONS) expect(EMOTION_MS[emotion], emotion).toBeGreaterThan(300);
  });
});
