import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarBehavior, type AvatarConfig, type DeepPartial } from './config';
import { AvatarEngine } from './engine';
import { EMOTIONS, EMOTION_MS, type Emotion } from './events';
import { MAX_SPRITE_SHAPES, SPRITES } from './shapes';
import { FEELING_MARKS } from './sprites/feeling-marks';

/** The feelings drawn after the first sixteen. */
const LATER: readonly Emotion[] = [
  'relieved',
  'smug',
  'curious',
  'bored',
  'awe',
  'disgust',
  'mischief',
  'grateful',
  'excited',
  'scared',
  'sulk',
  'shy',
  'exhausted',
  'panic',
];

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

/** Nothing else moving: no fidgets, no wandering, no pastimes, no inner life on the face. */
const config = (behavior: DeepPartial<AvatarBehavior> = {}): AvatarConfig =>
  resolveConfig('balanced', {
    behavior: { fidgets: 0, roam: 0, life: false, pastimeEveryMs: 3_600_000, pastimeJitterMs: 0, ...behavior },
  });

function setup(using: AvatarConfig = config(), still = false, seed = 7) {
  let t = 1_000;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...AFTERNOON });
  const animator = new Animator({ config: using, random, still });
  let frame = animator.step(engine);
  const run = (ms: number, each?: (frame: Frame, at: number) => void): Frame => {
    for (let at = 0; at < ms; at += 16) {
      t += 16;
      frame = animator.step(engine);
      each?.(frame, at);
    }
    return frame;
  };
  return { engine, run };
}

/** Every number finite, every sprite drawable, every path free of NaN. */
const assertDrawable = (frame: Frame, label: string): void => {
  for (const sprite of [...frame.held, ...frame.emotes, ...frame.worn, ...frame.backdrop]) {
    for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
      if (!Number.isFinite(value)) throw new Error(`${label}: ${sprite.kind} has ${value}`);
    }
    if (sprite.kind === 'sfx' || sprite.kind === 'custom') continue;
    const shapes = SPRITES[sprite.kind];
    if (!shapes || shapes.length < 1 || shapes.length > MAX_SPRITE_SHAPES) {
      throw new Error(`${label}: ${sprite.kind} has ${shapes?.length ?? 'no'} shapes`);
    }
  }
  if (frame.eyeGlyph) {
    const shapes = SPRITES[frame.eyeGlyph.kind];
    if (!shapes || shapes.length < 1) throw new Error(`${label}: no glyph ${frame.eyeGlyph.kind}`);
    for (const value of [frame.eyeGlyph.amount, frame.eyeGlyph.scale, frame.eyeGlyph.rot]) {
      if (!Number.isFinite(value)) throw new Error(`${label}: glyph has ${value}`);
    }
  }
  for (const value of [frame.bodyX, frame.bodyY, frame.bodySx, frame.bodySy, frame.bodyRot, frame.blush, frame.lit, frame.lidY]) {
    if (!Number.isFinite(value)) throw new Error(`${label}: body has ${value}`);
  }
  const paths = [frame.mouth.d, frame.bodyPath, frame.eyes[0].d, frame.eyes[1].d];
  if (paths.some((d) => /NaN|Infinity|undefined/.test(d))) throw new Error(`${label}: bad number in a path`);
};

/** What the face looks like in one frame, to tell two faces apart. */
const face = (frame: Frame): string =>
  [
    frame.eyes[0].d,
    frame.eyes[1].d,
    frame.eyes[0].width.toFixed(2),
    frame.lidY.toFixed(1),
    frame.eyeGlyph?.kind ?? '',
  ].join('|');

describe('feelings', () => {
  it('every one plays from start to end with finite, drawable frames', () => {
    for (const emotion of EMOTIONS) {
      const scene = setup();
      scene.run(400);
      scene.engine.send({ type: 'express', emotion });
      scene.run(EMOTION_MS[emotion] + 600, (frame, at) => assertDrawable(frame, `${emotion} @ ${at}`));
    }
  });

  it('every one holds a drawable pose with motion reduced', () => {
    for (const emotion of EMOTIONS) {
      const scene = setup(config(), true);
      scene.run(100);
      scene.engine.send({ type: 'express', emotion });
      scene.run(EMOTION_MS[emotion] + 200, (frame, at) => assertDrawable(frame, `still ${emotion} @ ${at}`));
    }
  });

  it('every one also plays as the end of a pastime', () => {
    for (const emotion of EMOTIONS) {
      const scene = setup();
      scene.run(400);
      scene.engine.send({ type: 'pastime', name: 'stretch', feeling: emotion });
      let acted = false;
      scene.run(30_000, (frame, at) => {
        assertDrawable(frame, `stretch / ${emotion} @ ${at}`);
        if (frame.pastimeFeeling === emotion) acted = true;
      });
      expect(acted, emotion).toBe(true);
    }
  });

  it('each later feeling changes the face from idle', () => {
    for (const emotion of LATER) {
      const idle = setup();
      const acting = setup();
      idle.run(400);
      acting.run(400);
      acting.engine.send({ type: 'express', emotion });
      // Well into the act, past its anticipation.
      const at = 1_000;
      const calm = idle.run(at);
      const shown = acting.run(at);
      expect(face(shown), emotion).not.toBe(face(calm));
    }
  });

  it('each later feeling looks unlike every other at the height of its act', () => {
    const seen = new Map<string, Emotion>();
    for (const emotion of LATER) {
      const scene = setup();
      scene.run(400);
      scene.engine.send({ type: 'express', emotion });
      const frame = scene.run(1_000);
      const marks = [...frame.held, ...frame.emotes, ...frame.worn, ...frame.backdrop]
        .filter((sprite) => sprite.opacity > 0.05)
        .map((sprite) => (sprite.kind === 'sfx' ? `sfx:${sprite.text ?? ''}` : sprite.kind))
        .sort()
        .join(',');
      const look = `${face(frame)}#${marks}`;
      expect(seen.get(look), `${emotion} looks like ${seen.get(look)}`).toBeUndefined();
      seen.set(look, emotion);
    }
  });

  it('draw their marks only while the switches allow them', () => {
    const own = new Set<string>(Object.keys(FEELING_MARKS));
    const quiet = config({ emotes: { manga: false, sfx: false, sweat: false, love: false } });
    for (const emotion of EMOTIONS) {
      const scene = setup(quiet);
      scene.run(400);
      scene.engine.send({ type: 'express', emotion });
      scene.run(EMOTION_MS[emotion] + 400, (frame, at) => {
        for (const sprite of [...frame.emotes, ...frame.worn, ...frame.backdrop]) {
          const kind: string = sprite.kind;
          const label = `${emotion} @ ${at}: ${kind}`;
          expect(own.has(kind), label).toBe(false);
          expect(kind === 'sfx' || kind === 'drop' || kind === 'heart' || kind === 'soul', label).toBe(false);
        }
        expect(frame.eyeGlyph, `${emotion} @ ${at}`).toBeNull();
      });
    }
  });

  it('give every later feeling room to act', () => {
    for (const emotion of LATER) {
      expect(EMOTION_MS[emotion], emotion).toBeGreaterThanOrEqual(1_900);
      expect(EMOTION_MS[emotion], emotion).toBeLessThanOrEqual(3_200);
    }
  });
});

describe('pack F sprites', () => {
  it('each have 1 to 8 shapes of clean path data', () => {
    for (const [kind, shapes] of Object.entries(FEELING_MARKS)) {
      expect(shapes.length, kind).toBeGreaterThanOrEqual(1);
      expect(shapes.length, kind).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
      for (const shape of shapes) {
        expect(shape.d.length, kind).toBeGreaterThan(0);
        expect(shape.d, kind).not.toMatch(/NaN|undefined|Infinity/);
        expect(shape.fill !== undefined || shape.stroke !== undefined, kind).toBe(true);
      }
    }
  });
});
