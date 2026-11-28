import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarConfig } from './config';
import { AvatarEngine } from './engine';
import type { AvatarEvent } from './events';
import { FACE_WEARABLES, MAX_SPRITE_SHAPES, SPRITES, TOP_WEARABLES, WEARABLES, type SpriteKind, type WearableName } from './shapes';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };
const NIGHT = { wallClock: () => new Date(2026, 0, 15, 23, 30), life: { greeted: '2026-01-15' } };

/** The parts of wearables drawn as sprites of their own, so they can move. */
const MOVING_PARTS: SpriteKind[] = [
  'blade',
  'bladeBlur',
  'signal',
  'bandTails',
  'beaniePom',
  'scopeReadA',
  'scopeReadB',
  'scopeCrack',
  'shadesGlint',
  'ribbonTails',
  'earFlop',
  'lampGlow',
];

const WORN = WEARABLES.filter((name): name is Exclude<WearableName, 'none'> => name !== 'none');

const wearing = (wearable: WearableName): AvatarConfig =>
  resolveConfig('balanced', { look: { wearable }, behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 36_000_000 } });

function setup(config: AvatarConfig, clock = AFTERNOON, still = false) {
  let t = 1_000;
  let seed = 5;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...clock });
  const animator = new Animator({ config, still, random });
  let frame = animator.step(engine);
  return {
    send: (event: AvatarEvent) => engine.send(event),
    run(ms: number, each: (frame: Frame) => void = assertDrawable) {
      for (let elapsed = 0; elapsed < ms; elapsed += 16) {
        t += 16;
        frame = animator.step(engine);
        each(frame);
      }
      return frame;
    },
  };
}

/** Every number in every sprite finite, and every sprite something that exists. */
function assertDrawable(frame: Frame): void {
  for (const sprite of [...frame.held, ...frame.emotes, ...frame.worn, ...frame.backdrop]) {
    for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
      if (!Number.isFinite(value)) throw new Error(`${sprite.kind} has ${value}`);
    }
    if (sprite.kind !== 'sfx' && sprite.kind !== 'custom' && !(sprite.kind in SPRITES)) {
      throw new Error(`no sprite called ${sprite.kind}`);
    }
  }
}

const kinds = (frame: Frame): string[] => frame.worn.map((sprite) => sprite.kind);

describe('wearable drawings', () => {
  it('gives every wearable a sprite of 1 to 8 shapes, with clean path data', () => {
    for (const name of WORN) {
      const shapes = SPRITES[name];
      expect(shapes, name).toBeDefined();
      expect(shapes.length, name).toBeGreaterThanOrEqual(1);
      expect(shapes.length, name).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
      for (const shape of shapes) {
        expect(shape.d, name).not.toMatch(/NaN|Infinity|undefined/);
        expect(shape.fill ?? shape.stroke, name).toBeDefined();
      }
    }
  });

  it('gives every moving part a sprite of 1 to 8 shapes', () => {
    for (const name of MOVING_PARTS) {
      const shapes = SPRITES[name];
      expect(shapes, name).toBeDefined();
      expect(shapes.length, name).toBeGreaterThanOrEqual(1);
      expect(shapes.length, name).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
      for (const shape of shapes) expect(shape.d, name).not.toMatch(/NaN|Infinity|undefined/);
    }
  });

  it('keeps the top and face lists to real wearables, and never both', () => {
    for (const name of TOP_WEARABLES) expect(WORN, name).toContain(name);
    for (const name of FACE_WEARABLES) {
      expect(WORN, name).toContain(name);
      expect(TOP_WEARABLES.has(name), name).toBe(false);
    }
    expect(new Set(WEARABLES).size).toBe(WEARABLES.length);
  });
});

describe('wearing each one', () => {
  it('gives finite frames idle, working, asleep and celebrating, for every wearable', () => {
    for (const name of WORN) {
      const scene = setup(wearing(name));
      expect(kinds(scene.run(600)), name).toContain(name);
      scene.send({ type: 'thinking_start' });
      scene.run(800);
      scene.send({ type: 'tool_start', id: 'a', kind: 'shell' });
      for (let i = 0; i < 6; i++) {
        scene.send({ type: 'activity' });
        scene.run(300);
      }
      expect(kinds(scene.run(16)), name).toContain(name);
      scene.send({ type: 'tool_end', id: 'a' });
      scene.send({ type: 'turn_done' });
      scene.run(1_500);
      scene.send({ type: 'celebrate' });
      let partyHat = false;
      scene.run(1_600, (frame) => {
        assertDrawable(frame);
        if (kinds(frame).includes('partyHat')) partyHat = true;
      });
      expect(partyHat, name).toBe(true);
      scene.run(3_000);
      scene.send({ type: 'sleep' });
      const asleep = scene.run(2_500);
      // Whatever it wears stays on asleep, and the nightcap is for a bare head.
      expect(kinds(asleep), name).toContain(name);
      expect(kinds(asleep).includes('nightcap'), name).toBe(FACE_WEARABLES.has(name));
    }
  });

  it('gives finite frames with motion reduced, for every wearable', () => {
    for (const name of WORN) {
      const scene = setup(wearing(name), AFTERNOON, true);
      expect(kinds(scene.run(200)), name).toContain(name);
      scene.send({ type: 'tool_start', id: 'a', kind: 'read' });
      scene.run(400);
      scene.send({ type: 'power_up' });
      scene.run(1_600);
    }
  });
});

describe('moving parts', () => {
  it('spins the propeller lazily at rest and flat out at work, with a blur', () => {
    const scene = setup(wearing('propeller'));
    let restFlips = 0;
    let last = 1;
    scene.run(3_000, (frame) => {
      const blade = frame.worn.find((sprite) => sprite.kind === 'blade');
      expect(blade).toBeDefined();
      const sx = blade?.sx ?? 1;
      if (Math.sign(sx) !== Math.sign(last)) restFlips++;
      last = sx;
      expect(kinds(frame)).not.toContain('bladeBlur');
    });
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    scene.run(1_500, () => scene.send({ type: 'activity' }));
    let busyFlips = 0;
    let blurred = false;
    scene.run(3_000, (frame) => {
      scene.send({ type: 'activity' });
      const blade = frame.worn.find((sprite) => sprite.kind === 'blade');
      const sx = blade?.sx ?? 1;
      if (Math.sign(sx) !== Math.sign(last)) busyFlips++;
      last = sx;
      if (kinds(frame).includes('bladeBlur')) blurred = true;
    });
    expect(restFlips).toBeGreaterThan(0);
    expect(busyFlips).toBeGreaterThan(restFlips * 3);
    expect(blurred).toBe(true);
  });

  it('bounces the beanie pom-pom', () => {
    const scene = setup(wearing('beanie'));
    expect(kinds(scene.run(500))).toContain('beaniePom');
  });

  it('flickers the scope readout at work, and blows the scope out at the power-up burst', () => {
    const scene = setup(wearing('scope'));
    expect(kinds(scene.run(800))).not.toContain('scopeReadA');
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    const seen = new Set<string>();
    scene.run(1_200, (frame) => {
      scene.send({ type: 'activity' });
      for (const kind of kinds(frame)) seen.add(kind);
    });
    expect(seen.has('scopeReadA') && seen.has('scopeReadB')).toBe(true);
    scene.send({ type: 'power_up' });
    let cracked = false;
    scene.run(2_500, (frame) => {
      assertDrawable(frame);
      if (kinds(frame).includes('scopeCrack')) cracked = true;
    });
    expect(cracked).toBe(true);
  });

  it('sweeps a glint across the sunglasses now and then', () => {
    const scene = setup(wearing('shades'));
    let swept = false;
    scene.run(20_000, (frame) => {
      if (kinds(frame).includes('shadesGlint')) swept = true;
    });
    expect(swept).toBe(true);
  });

  it('lights the headlamp working at night, and not by day', () => {
    for (const [clock, lit] of [
      [NIGHT, true],
      [AFTERNOON, false],
    ] as const) {
      const scene = setup(wearing('headlamp'), clock);
      scene.send({ type: 'tool_start', id: 'a', kind: 'edit' });
      const frame = scene.run(1_500, () => scene.send({ type: 'activity' }));
      expect(kinds(frame).includes('lampGlow')).toBe(lit);
    }
  });

  it('bobs the halo, and keeps the face ones on the face', () => {
    const scene = setup(wearing('halo'));
    const heights = new Set<number>();
    scene.run(3_000, (frame) => {
      const halo = frame.worn.find((sprite) => sprite.kind === 'halo');
      if (halo) heights.add(Math.round(halo.y * 10));
    });
    expect(heights.size).toBeGreaterThan(5);
    for (const name of FACE_WEARABLES) {
      const face = setup(wearing(name)).run(400).worn.find((sprite) => sprite.kind === name);
      expect(face?.y, name).toBeLessThan(5);
      expect(face?.y, name).toBeGreaterThan(-12);
    }
  });
});
