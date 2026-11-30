import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from '../animator';
import { resolveConfig, type AvatarConfig } from '../config';
import { AvatarEngine } from '../engine';
import { EMOTIONS, PASTIME_MOODS, type Emotion, type EmotionId, type PastimeName } from '../events';
import { PASTIME_MS, PASTIME_VERSIONS } from '../pastimes';
import { MAX_SPRITE_SHAPES, SPRITES, type SpriteKind } from '../shapes';
import { ORIGAMI_TO_SOCCER_PROPS } from '../sprites/origami-yoyo-cube-cat-icecream-karaoke-soccer';
import { BUILT_IN_PASTIMES } from './index';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

const config = (): AvatarConfig => resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 600_000 } });

const NAMES = ['origami', 'yoyo', 'cube', 'cat', 'icecream', 'karaoke', 'soccer'] as const satisfies readonly PastimeName[];

/** Play one version of one pastime, plainly, handing every frame to `each`. */
function play(name: PastimeName, version: string, each: (frame: Frame, at: number) => void, feeling: EmotionId | 'none' = 'none', mood: (typeof PASTIME_MOODS)[number] = 'easy', seed = 11): void {
  let t = 1_000;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...AFTERNOON });
  const animator = new Animator({ config: config(), random });
  animator.step(engine);
  engine.send({ type: 'pastime', name, version, mood, feeling });
  const length = PASTIME_MS[name] * 1.3 + (feeling === 'none' ? 1_200 : 3_200);
  for (let at = 0; at < length; at += 16) {
    t += 16;
    each(animator.step(engine), at);
  }
}

/** Every number in a frame's sprites is finite, and each sprite has something to draw. */
const assertDrawable = (frame: Frame, label: string): void => {
  for (const sprite of [...frame.held, ...frame.emotes, ...frame.worn, ...frame.backdrop]) {
    for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
      if (!Number.isFinite(value)) throw new Error(`${label}: ${sprite.kind} has ${value}`);
    }
    if (sprite.kind !== 'sfx' && sprite.kind !== 'custom' && SPRITES[sprite.kind].length === 0) {
      throw new Error(`${label}: nothing to draw for ${sprite.kind}`);
    }
  }
  if (/NaN/.test(frame.mouth.d) || /NaN/.test(frame.bodyPath)) throw new Error(`${label}: NaN in a path`);
};

describe('origami, yoyo, cube, cat, icecream, karaoke and soccer', () => {
  it('fills in all seven, each with at least four versions', () => {
    for (const name of NAMES) {
      const def = BUILT_IN_PASTIMES[name];
      expect(def, name).toBeDefined();
      expect(def?.versions.length, name).toBeGreaterThanOrEqual(4);
      expect(PASTIME_VERSIONS[name], name).toBe(def?.versions);
      expect(new Set(def?.versions.map((entry) => entry.name)).size, name).toBe(def?.versions.length);
      expect(def?.ms, name).toBeGreaterThanOrEqual(6_000);
      expect(def?.ms, name).toBeLessThanOrEqual(10_000);
    }
  });

  it('ends every version on two to four real feelings, and puts the good one first', () => {
    const sad = new Set<Emotion>(['cry', 'sad', 'angry', 'shock', 'sulk', 'no', 'panic', 'scared']);
    for (const name of NAMES) {
      const versions = PASTIME_VERSIONS[name];
      for (const version of versions) {
        expect(version.feelings.length, `${name}/${version.name}`).toBeGreaterThanOrEqual(2);
        expect(version.feelings.length, `${name}/${version.name}`).toBeLessThanOrEqual(4);
        expect(new Set(version.feelings).size, `${name}/${version.name}`).toBe(version.feelings.length);
        for (const feeling of version.feelings) expect(EMOTIONS, `${name}/${version.name}`).toContain(feeling);
      }
      // The first goes well: it is the likeliest, and none of its feelings are unhappy ones.
      const [first, ...rest] = versions;
      expect(first?.feelings.some((feeling) => sad.has(feeling as Emotion)), name).toBe(false);
      for (const other of rest) expect(first?.weight ?? 1, name).toBeGreaterThanOrEqual(other.weight ?? 1);
    }
  });

  it('only leans on real times of day and states of mind, and greets only at real times', () => {
    const keys = new Set(['morning', 'day', 'evening', 'night', 'happy', 'glum', 'stressed', 'tired']);
    for (const name of NAMES) {
      const def = BUILT_IN_PASTIMES[name];
      for (const [key, value] of Object.entries(def?.leans ?? {})) {
        expect(keys.has(key), `${name}: ${key}`).toBe(true);
        expect(value, `${name}: ${key}`).toBeGreaterThanOrEqual(0);
      }
      for (const part of def?.greets ?? []) expect(['morning', 'day', 'evening', 'night']).toContain(part);
    }
  });

  it('draws every prop with one to eight shapes, each with something to paint', () => {
    const names = Object.keys(ORIGAMI_TO_SOCCER_PROPS) as (keyof typeof ORIGAMI_TO_SOCCER_PROPS)[];
    expect(names.length).toBeGreaterThan(20);
    for (const name of names) {
      const shapes = SPRITES[name];
      expect(shapes.length, name).toBeGreaterThanOrEqual(1);
      expect(shapes.length, name).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
      for (const shape of shapes) {
        expect(shape.d.length, name).toBeGreaterThan(0);
        expect(/NaN|undefined|Infinity/.test(shape.d), name).toBe(false);
        expect(shape.fill !== undefined || shape.stroke !== undefined, name).toBe(true);
      }
    }
  });

  it('keeps every version drawable from start to finish, uses only its props, and puts them away', () => {
    const own = new Set<string>(Object.keys(ORIGAMI_TO_SOCCER_PROPS));
    for (const name of NAMES) {
      for (const { name: version } of PASTIME_VERSIONS[name]) {
        const label = `${name}/${version}`;
        const used = new Set<SpriteKind>();
        let seen = 0;
        let last: Frame | null = null;
        play(name, version, (frame) => {
          assertDrawable(frame, label);
          if (frame.pastime === name) seen++;
          for (const sprite of frame.held) if (own.has(sprite.kind)) used.add(sprite.kind);
          last = frame;
        });
        expect(seen * 16, label).toBeGreaterThan(PASTIME_MS[name] * 0.9);
        expect(used.size, `${label} shows a prop of its own`).toBeGreaterThan(0);
        const end = last as Frame | null;
        expect(end?.pastime ?? null, label).toBeNull();
        expect(end?.held.filter((sprite) => own.has(sprite.kind) && sprite.scale > 0.05) ?? [], label).toEqual([]);
      }
    }
  });

  it('plays each version differently through the middle, not just at the end', () => {
    for (const name of NAMES) {
      const middles = PASTIME_VERSIONS[name].map(({ name: version }) => {
        const marks: string[] = [];
        play(name, version, (frame, at) => {
          const q = at / PASTIME_MS[name];
          if (q > 0.45 && q < 0.8 && at % 160 === 0) {
            marks.push(frame.held.map((sprite) => `${sprite.kind}@${Math.round(sprite.x / 4)},${Math.round(sprite.y / 4)}`).join(' '));
          }
        });
        return marks.join('|');
      });
      expect(new Set(middles).size, name).toBe(middles.length);
    }
  });

  it('stays drawable in every mood, through each feeling at the end', () => {
    for (const name of NAMES) {
      PASTIME_VERSIONS[name].forEach((version, index) => {
        const mood = PASTIME_MOODS[index % PASTIME_MOODS.length] ?? 'easy';
        for (const feeling of version.feelings) {
          let felt = 0;
          play(name, version.name, (frame) => {
            assertDrawable(frame, `${name}/${version.name}/${mood}/${feeling}`);
            if (frame.pastimeFeeling === feeling) felt++;
          }, feeling, mood, 7 + index);
          expect(felt, `${name}/${version.name}/${mood}/${feeling}`).toBeGreaterThan(60);
        }
      });
    }
  });
});
