import { describe, expect, it } from 'vitest';
import { Animator, MAX_BEHIND, MAX_CLOTHES, MAX_HELD, MAX_WORN, type Frame } from './animator';
import { resolveConfig, type AvatarConfig, type ConfigOverrides } from './config';
import { AvatarEngine } from './engine';
import type { AvatarEvent } from './events';
import { SPRITES } from './shapes';
import { SETTLES, SIGNATURE_SETTLES, SIGNATURE_SLEEPS, SLEEP_STYLES, settleFor, settleOf, signatureSleep } from './sleepwear';
import { OUTFITS, OUTFIT_NAMES, WARDROBE, WEAR_SLOTS, slotOf } from './wardrobe';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };
const QUIET = { fidgets: 0, roam: 0, pastimeEveryMs: 36_000_000 };

const dressed = (look: NonNullable<ConfigOverrides['look']>, behavior: NonNullable<ConfigOverrides['behavior']> = {}): AvatarConfig =>
  resolveConfig('balanced', { look, behavior: { ...QUIET, ...behavior } });

function setup(config: AvatarConfig, still = false) {
  let t = 1_000;
  let seed = 5;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, ...AFTERNOON });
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

/** Every number in every sprite finite, every sprite something that exists, and no layer over its limit. */
function assertDrawable(frame: Frame): void {
  expect(frame.worn.length).toBeLessThanOrEqual(MAX_WORN);
  expect(frame.clothes.length).toBeLessThanOrEqual(MAX_CLOTHES);
  expect(frame.behind.length).toBeLessThanOrEqual(MAX_BEHIND);
  expect(frame.held.length).toBeLessThanOrEqual(MAX_HELD);
  for (const sprite of [...frame.worn, ...frame.clothes, ...frame.behind, ...frame.held]) {
    for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
      if (!Number.isFinite(value)) throw new Error(`${sprite.kind} has ${value}`);
    }
    if (sprite.kind !== 'custom' && !(sprite.kind in SPRITES)) throw new Error(`no drawing called ${sprite.kind}`);
  }
  if (!Number.isFinite(frame.trailsOpacity) || !Number.isFinite(frame.bodyY) || !Number.isFinite(frame.bodyRot)) throw new Error('frame not finite');
}

const kinds = (sprites: readonly { kind: string }[]): string[] => sprites.map((sprite) => sprite.kind);
const one = (sprites: Frame['worn'], kind: string) => sprites.find((sprite) => sprite.kind === kind);

/** Dressed, sent to sleep, and long enough for everything to have settled. */
function asleepIn(look: NonNullable<ConfigOverrides['look']>, behavior: NonNullable<ConfigOverrides['behavior']> = {}, still = false) {
  const scene = setup(dressed(look, behavior), still);
  const awake = scene.run(600);
  scene.send({ type: 'sleep' });
  const asleep = scene.run(6_000);
  return { scene, awake, asleep };
}

describe('the table of how things sleep', () => {
  it('names only things that are in the wardrobe, and never the clothes on its body', () => {
    for (const name of Object.keys(SETTLES)) {
      const slot = slotOf(name);
      expect(slot, name).not.toBeNull();
      expect(slot, name).not.toBe('body');
    }
  });

  it('puts down only what it carries on its back', () => {
    for (const [name, settle] of Object.entries(SETTLES)) {
      if (settle.down) expect(slotOf(name), name).toBe('back');
    }
  });

  it('gives a signature sleep only to an outfit, and has it speak only of that outfit’s own pieces', () => {
    expect(SIGNATURE_SLEEPS.length).toBe(8);
    for (const name of SIGNATURE_SLEEPS) {
      expect(OUTFIT_NAMES, name).toContain(name);
      expect(signatureSleep(name)).toBe(name);
      const pieces = WEAR_SLOTS.map((slot) => OUTFITS[name][slot] as string);
      for (const piece of Object.keys(SIGNATURE_SETTLES[name])) expect(pieces, `${name}: ${piece}`).toContain(piece);
    }
    expect(signatureSleep('chef')).toBeNull();
    expect(signatureSleep(null)).toBeNull();
  });

  it('leaves a thing it does not know, or one from a pack, as it is worn', () => {
    expect(settleOf('no-such-thing')).toEqual({});
    expect(settleOf(undefined)).toEqual({});
    expect(settleOf('toString')).toEqual({});
    expect(settleFor('cap', null)).toBe(SETTLES.cap);
    // A signature overrides a piece it names, and leaves the rest to the table.
    expect(settleFor('greatSword', 'knight')).toEqual({ opacity: 0 });
    expect(settleFor('knightHelm', 'knight')).toEqual({});
    expect(settleFor('halfGlasses', 'wizard')).toBe(SETTLES.halfGlasses);
  });

  it('lists the three ways to sleep, and takes signature as the default', () => {
    expect(SLEEP_STYLES).toEqual(['plain', 'settled', 'signature']);
    expect(resolveConfig('balanced').behavior.sleepStyle).toBe('signature');
  });
});

describe('asleep in what it wears', () => {
  it('gives drawable frames for every outfit, falling asleep, asleep and waking, moving and still', () => {
    for (const name of OUTFIT_NAMES) {
      for (const still of [false, true]) {
        const scene = setup(dressed({ outfit: name }), still);
        scene.run(300);
        scene.send({ type: 'sleep' });
        scene.run(still ? 200 : 5_000);
        scene.send({ type: 'wake' });
        scene.run(still ? 200 : 2_500);
      }
    }
  });

  it('gives drawable frames for every single piece asleep', () => {
    for (const slot of WEAR_SLOTS) {
      for (const name of WARDROBE[slot]) {
        if (name === 'none') continue;
        const scene = setup(dressed({ wear: { [slot]: name } }));
        scene.send({ type: 'sleep' });
        const frame = scene.run(3_000);
        // It is still wearing it.
        expect(kinds([...frame.worn, ...frame.clothes, ...frame.behind]), name).toContain(name);
      }
    }
  });

  it('keeps the nightcap for a bare head', () => {
    for (const name of OUTFIT_NAMES) {
      const { asleep } = asleepIn({ outfit: name });
      const bare = OUTFITS[name].head === 'none' && name !== 'hermit';
      const caps = kinds(asleep.worn).filter((kind) => kind === 'nightcap').length;
      expect(caps, name).toBe(bare || OUTFITS[name].head === 'nightcap' ? 1 : 0);
    }
  });

  it('slides a hat low and tilts it, and puts it straight again on waking', () => {
    const { scene, awake, asleep } = asleepIn({ wear: { head: 'cowboyHat' } });
    const before = one(awake.worn, 'cowboyHat')!;
    const during = one(asleep.worn, 'cowboyHat')!;
    expect(during.y).toBeGreaterThan(before.y + 5);
    expect(during.rot - before.rot).toBeGreaterThan(4);
    scene.send({ type: 'wake' });
    const after = one(scene.run(4_000).worn, 'cowboyHat')!;
    expect(Math.abs(after.y - before.y)).toBeLessThan(1);
  });

  it('lets glasses slip down its nose', () => {
    const { awake, asleep } = asleepIn({ wear: { face: 'glasses' } });
    expect(one(asleep.worn, 'glasses')!.y).toBeGreaterThan(one(awake.worn, 'glasses')!.y + 2);
  });

  it('folds its wings', () => {
    const { awake, asleep } = asleepIn({ wear: { back: 'wings' } });
    expect(one(awake.behind, 'wings')!.sx ?? 1).toBeGreaterThan(0.9);
    expect(one(asleep.behind, 'wings')!.sx ?? 1).toBeLessThan(0.7);
  });

  it('lays what it carries on the ground', () => {
    const { awake, asleep } = asleepIn({ wear: { back: 'katana' } });
    const before = one(awake.behind, 'katana')!;
    const during = one(asleep.behind, 'katana')!;
    expect(Math.abs(during.rot - before.rot)).toBeGreaterThan(30);
    expect(during.y).toBeGreaterThan(before.y + 10);
  });

  it('pulls its cape over itself as a blanket, and wears it again on waking', () => {
    const { scene, awake, asleep } = asleepIn({ outfit: 'royal' });
    expect(kinds(awake.clothes)).not.toContain('blanket');
    expect(awake.trailsOpacity).toBe(1);
    expect(kinds(asleep.clothes)).toContain('blanket');
    expect(asleep.trailsOpacity).toBeLessThan(0.02);
    scene.send({ type: 'wake' });
    const after = scene.run(3_000);
    expect(kinds(after.clothes)).not.toContain('blanket');
    expect(after.trailsOpacity).toBeGreaterThan(0.98);
  });

  it('has no blanket without a cape', () => {
    expect(kinds(asleepIn({ outfit: 'ninja' }).asleep.clothes)).not.toContain('blanket');
    expect(asleepIn({ outfit: 'chef' }).asleep.trailsOpacity).toBe(1);
  });

  it('breathes rainbow letters under a unicorn’s horn', () => {
    const scene = setup(dressed({ wear: { head: 'unicornHorn' } }));
    scene.send({ type: 'sleep' });
    const tones = new Set<string>();
    scene.run(9_000, (frame) => {
      for (const emote of frame.emotes) if (emote.kind === 'sfx' && emote.text === 'Z' && emote.tone) tones.add(emote.tone);
    });
    expect(tones.size).toBeGreaterThan(2);
  });
});

describe('the signature sleeps', () => {
  it('floats the astronaut off the ground', () => {
    const { asleep } = asleepIn({ outfit: 'astronaut' });
    expect(asleep.bodyY).toBeLessThan(-7);
    // Still in its helmet, with the jetpack on.
    expect(kinds(asleep.worn)).toContain('spaceHelmet');
    expect(kinds(asleep.behind)).toContain('jetpack');
  });

  it('pulls the hermit into its shell', () => {
    const { awake, asleep } = asleepIn({ outfit: 'hermit' });
    expect(kinds(awake.held)).not.toContain('turtleShell');
    expect(one(asleep.held, 'turtleShell')!.opacity).toBeGreaterThan(0.95);
    expect(kinds(asleep.worn)).not.toContain('nightcap');
    expect(one(asleep.emotes, 'bubble')?.opacity ?? 0).toBeLessThan(0.05);
  });

  it('stands the knight on guard: sword in the ground, a hand on it, the cape still on', () => {
    const { asleep } = asleepIn({ outfit: 'knight' });
    expect(kinds(asleep.held)).toContain('plantedSword');
    expect(kinds(asleep.held)).toContain('hand');
    expect(kinds(asleep.behind)).not.toContain('greatSword');
    expect(kinds(asleep.clothes)).not.toContain('blanket');
    expect(asleep.trailsOpacity).toBe(1);
  });

  it('lights the wizard’s crystal, and has the hat do the snoring', () => {
    const scene = setup(dressed({ outfit: 'wizard' }));
    scene.send({ type: 'sleep' });
    let highest = 0;
    const asleep = scene.run(8_000, (frame) => {
      for (const emote of frame.emotes) if (emote.kind === 'z') highest = Math.min(highest, emote.y);
    });
    expect(kinds(asleep.behind)).toContain('glint');
    expect(kinds(asleep.clothes)).toContain('blanket');
    // From the tip of the hat, well above where a bare head breathes them.
    expect(highest).toBeLessThan(-46);
  });

  it('has the DJ breathe notes, headphones and shades where they were', () => {
    const scene = setup(dressed({ outfit: 'dj' }));
    const awake = scene.run(600);
    scene.send({ type: 'sleep' });
    const seen = new Set<string>();
    const asleep = scene.run(8_000, (frame) => {
      for (const emote of frame.emotes) seen.add(emote.kind);
    });
    expect(seen.has('note')).toBe(true);
    expect(seen.has('z')).toBe(false);
    expect(Math.abs(one(asleep.worn, 'shades')!.rot - asleep.bodyRot)).toBeLessThan(Math.abs(one(awake.worn, 'shades')!.rot - awake.bodyRot) + 1);
  });

  it('curls the cat into a loaf with its paws tucked', () => {
    const { asleep } = asleepIn({ outfit: 'cat' });
    expect(kinds(asleep.held).filter((kind) => kind === 'hand')).toHaveLength(2);
    expect(kinds(asleep.worn)).toEqual(['catEars']);
  });

  it('floats the angel on a cloud', () => {
    const { asleep } = asleepIn({ outfit: 'angel' });
    expect(asleep.bodyY).toBeLessThan(-5);
    expect(kinds(asleep.behind)[0]).toBe('cloud');
    expect(kinds(asleep.held)).toContain('cloud');
  });

  it('keeps one of the ninja’s eyes open, and its sword on its back', () => {
    const { awake, asleep } = asleepIn({ outfit: 'ninja' });
    expect(one(asleep.emotes, 'bubble')?.opacity ?? 0).toBeLessThan(0.05);
    const before = one(awake.behind, 'katana')!;
    const during = one(asleep.behind, 'katana')!;
    expect(Math.abs(during.rot - before.rot)).toBeLessThan(8);
    // The eyes are not the same: one is shut.
    expect(asleep.eyes[0]).not.toEqual(asleep.eyes[1]);
  });

  it('plays only when the whole outfit is worn', () => {
    // The astronaut's helmet alone settles, and nothing floats.
    expect(asleepIn({ wear: { head: 'spaceHelmet' } }).asleep.bodyY).toBeGreaterThan(-3);
    // The knight without the cape is not the knight outfit: the sword is laid down, not stood up.
    const { asleep } = asleepIn({ outfit: 'knight', trailing: 'none' });
    expect(kinds(asleep.held)).not.toContain('plantedSword');
    expect(kinds(asleep.behind)).toContain('greatSword');
  });
});

describe('the sleep style', () => {
  it('settled: every piece settles, and no outfit sleeps its own way', () => {
    const { asleep } = asleepIn({ outfit: 'astronaut' }, { sleepStyle: 'settled' });
    expect(asleep.bodyY).toBeGreaterThan(-3);
    const knight = asleepIn({ outfit: 'knight' }, { sleepStyle: 'settled' }).asleep;
    expect(kinds(knight.held)).not.toContain('plantedSword');
    expect(kinds(knight.clothes)).toContain('blanket');
  });

  it('plain: a nightcap in place of the hat, and nothing else moves', () => {
    const { awake, asleep } = asleepIn({ outfit: 'wizard' }, { sleepStyle: 'plain' });
    expect(kinds(asleep.worn)).toContain('nightcap');
    expect(kinds(asleep.worn)).not.toContain('wizardHat');
    expect(kinds(asleep.clothes)).not.toContain('blanket');
    expect(asleep.trailsOpacity).toBe(1);
    const before = one(awake.behind, 'staff')!;
    const during = one(asleep.behind, 'staff')!;
    expect(Math.abs(during.rot - before.rot)).toBeLessThan(6);
    expect(Math.abs(during.y - before.y)).toBeLessThan(6);
  });

  it('falls back to the default for a style nobody knows', () => {
    const config = resolveConfig('balanced', { behavior: { sleepStyle: 'snoring' as never } });
    const scene = setup(config);
    scene.send({ type: 'sleep' });
    scene.run(1_000);
  });
});
