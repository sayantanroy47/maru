import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarConfig } from './config';
import { AvatarEngine } from './engine';
import { EMOTIONS, PASTIME_MOODS, type Emotion, type PastimeName } from './events';
import { PASTIME_MS, PASTIME_VERSIONS, pastimeFeelings } from './pastimes';
import { MAX_SPRITE_SHAPES, SPRITES } from './shapes';
import { PASTIME_ENDING_PROP_NAMES, PASTIME_ENDING_PROPS } from './sprites/pastime-endings';

/** The pastimes written in `pastimes.ts` itself, each with its several endings. */
const ORIGINALS: readonly PastimeName[] = [
  'coffee', 'cookie', 'game', 'gum', 'comic', 'music', 'plane', 'stretch', 'juggle', 'doze', 'sneeze', 'bubbles', 'selfie',
  'balloon', 'umbrella', 'dance', 'hiccup', 'meditate', 'workout', 'butterfly', 'plant', 'stargaze', 'squeeze', 'teeth', 'noodles',
];

/** The good ending of each, which has to stay first. */
const FIRST: Partial<Record<PastimeName, string>> = {
  coffee: 'good', cookie: 'yum', game: 'win', gum: 'popped', comic: 'funny', music: 'jam', plane: 'caught', stretch: 'good',
  juggle: 'caught', doze: 'caught', sneeze: 'big', bubbles: 'drift', selfie: 'great', balloon: 'popped', umbrella: 'dry',
  dance: 'nailed', hiccup: 'cured', meditate: 'serene', workout: 'strong', butterfly: 'stays', plant: 'blooms', stargaze: 'wish',
  squeeze: 'calm', teeth: 'fresh', noodles: 'slurp',
};

/** How many versions there were before more ways of turning out were added. */
const BEFORE = 53;

const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

const config = (): AvatarConfig =>
  resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 600_000, pastimeJitterMs: 0 } });

function setup(seed = 11) {
  let t = 1_000;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...AFTERNOON });
  const animator = new Animator({ config: config(), random });
  animator.step(engine);
  return {
    send: engine.send.bind(engine),
    run(ms: number, each: (frame: Frame) => void): void {
      for (let elapsed = 0; elapsed < ms; elapsed += 16) {
        t += 16;
        each(animator.step(engine));
      }
    },
  };
}

const assertDrawable = (frame: Frame, label: string): void => {
  for (const sprite of [...frame.held, ...frame.emotes, ...frame.worn, ...frame.backdrop]) {
    for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
      if (!Number.isFinite(value)) throw new Error(`${label}: ${sprite.kind} has ${value}`);
    }
    if (sprite.kind === 'sfx' || sprite.kind === 'custom') continue;
    const shapes = SPRITES[sprite.kind];
    if (!shapes || shapes.length === 0) throw new Error(`${label}: nothing to draw for ${sprite.kind}`);
  }
  if (/NaN/.test(frame.mouth.d) || /NaN/.test(frame.bodyPath)) throw new Error(`${label}: NaN in a path`);
};

describe('the endings of the original pastimes', () => {
  it('gives every one three to five ways of turning out, the good one first', () => {
    let total = 0;
    for (const name of ORIGINALS) {
      const versions = PASTIME_VERSIONS[name];
      total += versions.length;
      expect(versions.length, name).toBeGreaterThanOrEqual(3);
      expect(versions.length, name).toBeLessThanOrEqual(5);
      expect(versions[0]?.name, name).toBe(FIRST[name]);
      expect(new Set(versions.map((entry) => entry.name)).size, name).toBe(versions.length);
    }
    expect(total - BEFORE).toBeGreaterThanOrEqual(35);
  });

  it('lets each ending be taken two to four ways, all of them real feelings', () => {
    for (const name of ORIGINALS) {
      for (const version of PASTIME_VERSIONS[name]) {
        const label = `${name}/${version.name}`;
        expect(version.feelings.length, label).toBeGreaterThanOrEqual(2);
        expect(version.feelings.length, label).toBeLessThanOrEqual(4);
        expect(new Set(version.feelings).size, label).toBe(version.feelings.length);
        for (const feeling of version.feelings) expect(EMOTIONS, label).toContain(feeling);
        expect(pastimeFeelings(name, version.name)).toEqual(version.feelings);
      }
    }
  });

  it('draws every new prop with one to eight shapes', () => {
    expect(PASTIME_ENDING_PROP_NAMES.length).toBeGreaterThan(0);
    for (const kind of PASTIME_ENDING_PROP_NAMES) {
      const shapes = PASTIME_ENDING_PROPS[kind];
      expect(shapes.length, kind).toBeGreaterThanOrEqual(1);
      expect(shapes.length, kind).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
      for (const shape of shapes) {
        expect(shape.d, kind).not.toMatch(/NaN|undefined/);
        expect(shape.fill ?? shape.stroke, kind).toBeTruthy();
      }
      expect(SPRITES[kind], kind).toBe(shapes);
    }
  });

  it('plays every version of every one from start to finish, drawable all the way, then acts out its feeling', { timeout: 60_000 }, () => {
    for (const name of ORIGINALS) {
      PASTIME_VERSIONS[name].forEach((version, index) => {
        const label = `${name}/${version.name}`;
        const feeling = (version.feelings[index % version.feelings.length] ?? 'joy') as Emotion;
        const mood = PASTIME_MOODS[index % PASTIME_MOODS.length] ?? 'easy';
        const scene = setup(5 + index);
        scene.send({ type: 'pastime', name, version: version.name, mood, feeling });
        let playing = 0;
        let felt = 0;
        scene.run(PASTIME_MS[name] * 1.4 + 2_600, (frame) => {
          assertDrawable(frame, label);
          if (frame.pastime !== name) return;
          expect(frame.pastimeVersion, label).toBe(version.name);
          if (frame.pastimeFeeling === feeling) felt++;
          else playing++;
        });
        expect(playing * 16, label).toBeGreaterThan(PASTIME_MS[name] * 0.65);
        expect(felt, label).toBeGreaterThan(60);
      });
    }
  });

  it('stays drawable for every version in a plain mood, with no feeling at the end', () => {
    for (const name of ORIGINALS) {
      for (const version of PASTIME_VERSIONS[name]) {
        const scene = setup(99);
        scene.send({ type: 'pastime', name, version: version.name, mood: 'easy', feeling: 'none' });
        let seen = 0;
        scene.run(PASTIME_MS[name] + 1_200, (frame) => {
          assertDrawable(frame, `${name}/${version.name}`);
          if (frame.pastime === name) seen++;
        });
        expect(seen * 16, `${name}/${version.name}`).toBeGreaterThan(PASTIME_MS[name] * 0.9);
      }
    }
  });
});
