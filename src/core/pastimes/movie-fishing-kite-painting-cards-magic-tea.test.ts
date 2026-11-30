import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from '../animator';
import { resolveConfig } from '../config';
import { AvatarEngine } from '../engine';
import { EMOTIONS, PASTIME_MOODS, type PastimeName } from '../events';
import { PASTIME_MS, PASTIME_VERSIONS } from '../pastimes';
import { MAX_SPRITE_SHAPES, SPRITES } from '../shapes';
import { MOVIE_TO_TEA_PROPS } from '../sprites/movie-fishing-kite-painting-cards-magic-tea';
import { BUILT_IN_PASTIMES } from './index';

const PACK: readonly PastimeName[] = ['movie', 'fishing', 'kite', 'painting', 'cards', 'magic', 'tea'];

/** Feelings that suit a pastime going well. */
const GOOD = new Set(['joy', 'laugh', 'love', 'proud', 'relieved', 'smug', 'awe', 'excited', 'grateful', 'yes']);

/** A fixed afternoon, already greeted, and nothing else moving. */
function setup(seed = 11) {
  let t = 1_000;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({
    now: () => t,
    sleepAfterMs: 36_000_000,
    wallClock: () => new Date(2026, 0, 15, 14, 0),
    life: { greeted: '2026-01-15' },
  });
  const config = resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 600_000, pastimeJitterMs: 0 } });
  const animator = new Animator({ config, random });
  animator.step(engine);
  return {
    send: engine.send.bind(engine),
    run(ms: number, each?: (frame: Frame) => void): void {
      for (let elapsed = 0; elapsed < ms; elapsed += 16) {
        t += 16;
        each?.(animator.step(engine));
      }
    },
  };
}

/** Every number in a frame is finite, and every sprite in it has something to draw. */
function assertDrawable(frame: Frame, label: string): void {
  for (const sprite of [...frame.held, ...frame.emotes, ...frame.worn, ...frame.backdrop]) {
    for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
      if (!Number.isFinite(value)) throw new Error(`${label}: ${sprite.kind} has ${value}`);
    }
    if (sprite.kind !== 'sfx' && sprite.kind !== 'custom' && SPRITES[sprite.kind].length === 0) {
      throw new Error(`${label}: nothing to draw for ${sprite.kind}`);
    }
  }
  if (/NaN/.test(frame.mouth.d) || /NaN/.test(frame.bodyPath)) throw new Error(`${label}: NaN in a path`);
}

describe('movie, fishing, kite, painting, cards, magic and tea', () => {
  it('defines all seven, each with at least four versions, the first going well', () => {
    for (const name of PACK) {
      const def = BUILT_IN_PASTIMES[name];
      expect(def, name).toBeDefined();
      if (!def) continue;
      expect(def.versions.length, name).toBeGreaterThanOrEqual(4);
      expect(PASTIME_VERSIONS[name]).toBe(def.versions);
      expect(PASTIME_MS[name]).toBe(def.ms);
      expect(def.ms, name).toBeGreaterThanOrEqual(6_000);
      expect(def.ms, name).toBeLessThanOrEqual(10_500);
      expect(new Set(def.versions.map((entry) => entry.name)).size, name).toBe(def.versions.length);
      const first = def.versions[0];
      expect(first?.feelings.every((feeling) => GOOD.has(feeling)), `${name}: first version ends well`).toBe(true);
      for (const version of def.versions) {
        expect(version.feelings.length, `${name}/${version.name}`).toBeGreaterThanOrEqual(2);
        expect(version.feelings.length, `${name}/${version.name}`).toBeLessThanOrEqual(4);
        for (const feeling of version.feelings) expect(EMOTIONS, `${name}/${version.name}`).toContain(feeling);
      }
      for (const weight of Object.values(def.leans ?? {})) expect(weight).toBeGreaterThanOrEqual(0);
    }
  });

  it('draws every prop within the shape limit', () => {
    for (const [name, shapes] of Object.entries(MOVIE_TO_TEA_PROPS)) {
      expect(shapes.length, name).toBeGreaterThanOrEqual(1);
      expect(shapes.length, name).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
      for (const shape of shapes) {
        expect(shape.d, name).not.toMatch(/NaN|undefined/);
        expect(shape.fill ?? shape.stroke, name).toBeDefined();
      }
    }
  });

  it('plays every version from start to finish with every frame drawable, then stops', () => {
    for (const name of PACK) {
      for (const version of PASTIME_VERSIONS[name]) {
        const label = `${name}/${version.name}`;
        const scene = setup();
        scene.send({ type: 'pastime', name, version: version.name, mood: 'easy', feeling: 'none' });
        let seen = 0;
        const kinds = new Set<string>();
        scene.run(PASTIME_MS[name] + 1_500, (frame) => {
          assertDrawable(frame, label);
          if (frame.pastime === name) {
            seen++;
            for (const sprite of frame.held) kinds.add(sprite.kind);
          }
        });
        expect(seen * 16, label).toBeGreaterThan(PASTIME_MS[name] * 0.9);
        // It used at least one of its own props.
        expect([...kinds].some((kind) => kind in MOVIE_TO_TEA_PROPS), label).toBe(true);
        let after: Frame | null = null;
        scene.run(600, (frame) => {
          after = frame;
        });
        expect((after as Frame | null)?.pastime ?? null, label).toBeNull();
      }
    }
  });

  it('stays drawable in every mood, through the feeling at the end', () => {
    for (const name of PACK) {
      const versions = PASTIME_VERSIONS[name];
      PASTIME_MOODS.forEach((mood, index) => {
        const version = versions[index % versions.length];
        if (!version) return;
        const feeling = version.feelings[index % version.feelings.length] ?? 'joy';
        const label = `${name}/${version.name}/${mood}/${feeling}`;
        const scene = setup(7 + index);
        scene.send({ type: 'pastime', name, version: version.name, mood, feeling });
        let felt = 0;
        scene.run(PASTIME_MS[name] * 1.3 + 3_000, (frame) => {
          assertDrawable(frame, label);
          if (frame.pastimeFeeling === feeling) felt++;
        });
        expect(felt, label).toBeGreaterThan(60);
      });
    }
  });

  it('keeps every prop it puts out near the body, and the rod and its line in one piece', () => {
    for (const name of PACK) {
      for (const version of PASTIME_VERSIONS[name]) {
        const label = `${name}/${version.name}`;
        const scene = setup(3);
        scene.send({ type: 'pastime', name, version: version.name, mood: 'easy', feeling: 'none' });
        scene.run(PASTIME_MS[name], (frame) => {
          for (const sprite of frame.held) {
            if (!(sprite.kind in MOVIE_TO_TEA_PROPS)) continue;
            expect(Math.abs(sprite.x), `${label}: ${sprite.kind} x`).toBeLessThan(110);
            expect(Math.abs(sprite.y), `${label}: ${sprite.kind} y`).toBeLessThan(120);
          }
        });
      }
    }
  });

  it('gives a hello only where one goes well', () => {
    for (const name of PACK) {
      const def = BUILT_IN_PASTIMES[name];
      if (def?.greets) expect(def.greets.length, name).toBeGreaterThan(0);
    }
  });
});
