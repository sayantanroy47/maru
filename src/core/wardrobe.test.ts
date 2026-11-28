import { describe, expect, it } from 'vitest';
import { Animator, MAX_BEHIND, MAX_CLOTHES, MAX_WORN, type Frame } from './animator';
import { TRAILING, resolveConfig, type AvatarConfig, type ConfigOverrides } from './config';
import { AvatarEngine } from './engine';
import type { AvatarEvent } from './events';
import { sanitizeSettings, settingsToProps, withOutfit, withWear, DEFAULT_SETTINGS } from './settings';
import { SUPERPOWERS } from './superpowers';
import { FACE_WEARABLES, MAX_SPRITE_SHAPES, SPRITES, WEARABLES } from './shapes';
import {
  NOTHING_WORN,
  OUTFITS,
  OUTFIT_NAMES,
  WARDROBE,
  WEAR_SLOTS,
  outfitNamed,
  outfitOf,
  slotOf,
  wearChoices,
  wearInfo,
  wearing,
  wornIn,
  type WearSlot,
} from './wardrobe';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };
const QUIET = { fidgets: 0, roam: 0, pastimeEveryMs: 36_000_000 };

const dressed = (look: NonNullable<ConfigOverrides['look']>): AvatarConfig => resolveConfig('balanced', { look, behavior: QUIET });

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
  for (const sprite of [...frame.worn, ...frame.clothes, ...frame.behind]) {
    for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity, sprite.sx ?? 1]) {
      if (!Number.isFinite(value)) throw new Error(`${sprite.kind} has ${value}`);
    }
    if (sprite.kind !== 'custom' && sprite.kind !== 'sfx' && !SPRITES[sprite.kind]) throw new Error(`no drawing for ${sprite.kind}`);
  }
}

const kinds = (sprites: readonly { kind: string }[]): string[] => sprites.map((sprite) => sprite.kind);

describe('the wardrobe', () => {
  it('has a drawing for every thing, within the shape limit, and no thing in two slots', () => {
    const seen = new Map<string, WearSlot>();
    for (const slot of WEAR_SLOTS) {
      expect(WARDROBE[slot][0]).toBe('none');
      for (const name of WARDROBE[slot]) {
        if (name === 'none') continue;
        expect(seen.has(name), `${name} is in ${seen.get(name)} and ${slot}`).toBe(false);
        seen.set(name, slot);
        const shapes = (SPRITES as Record<string, readonly unknown[]>)[name];
        expect(shapes, name).toBeDefined();
        expect(shapes?.length, name).toBeGreaterThan(0);
        expect(shapes?.length, name).toBeLessThanOrEqual(MAX_SPRITE_SHAPES);
        expect(slotOf(name)).toBe(slot);
      }
    }
  });

  it('keeps every original wearable, on the head or the face', () => {
    for (const name of WEARABLES) {
      if (name === 'none') continue;
      expect(slotOf(name), name).toBe(FACE_WEARABLES.has(name) ? 'face' : 'head');
    }
  });

  it('draws nothing with path commands a renderer cannot place', () => {
    for (const slot of WEAR_SLOTS) {
      for (const name of WARDROBE[slot]) {
        if (name === 'none') continue;
        for (const shape of (SPRITES as Record<string, readonly { d: string }[]>)[name] ?? []) {
          expect(shape.d, name).toMatch(/^[MLHVCQAZmlhvcqaz0-9eE\s.,+-]+$/);
          expect(shape.d, name).not.toMatch(/NaN|undefined|Infinity/);
        }
      }
    }
  });

  it('knows what belongs where', () => {
    expect(slotOf('robe')).toBe('body');
    expect(slotOf('none')).toBeNull();
    expect(slotOf('not a thing')).toBeNull();
    expect(slotOf(7)).toBeNull();
    expect(wornIn('body', 'robe')).toBe(true);
    expect(wornIn('head', 'robe')).toBe(false);
    expect(wornIn('head', 'none')).toBe(true);
    expect(wearChoices('back')).toBe(WARDROBE.back);
    expect(wearInfo('ninjaMask').wraps).toBe(true);
    expect(wearInfo('not a thing')).toEqual({});
    expect(wearInfo('constructor')).toEqual({});
  });
});

describe('outfits', () => {
  it('dress every slot with something that belongs there', () => {
    for (const name of OUTFIT_NAMES) {
      const outfit = OUTFITS[name];
      for (const slot of WEAR_SLOTS) expect(wornIn(slot, outfit[slot]), `${name}.${slot}`).toBe(true);
      expect(TRAILING).toContain(outfit.trailing);
      const { trailing, ...wear } = outfit;
      expect(outfitOf(wear, trailing)).toBe(name);
    }
    expect(outfitOf(NOTHING_WORN, 'none')).toBeNull();
    expect(outfitNamed('wizard')).toBe(OUTFITS.wizard);
    expect(outfitNamed('toString')).toBeNull();
    expect(outfitNamed(null)).toBeNull();
  });

  it('are where the slots start from: a slot given beside one changes that piece', () => {
    const wizard = resolveConfig('balanced', { look: { outfit: 'wizard' } }).look;
    expect(wizard.wear).toEqual({ head: 'wizardHat', face: 'halfGlasses', body: 'robe', back: 'staff' });
    expect(wizard.trailing).toBe('cape');
    expect(wizard.outfit).toBe('wizard');

    const mixed = resolveConfig('balanced', { look: { outfit: 'wizard', wear: { back: 'wings', face: 'none' }, trailing: 'none' } }).look;
    expect(mixed.wear).toMatchObject({ head: 'wizardHat', face: 'none', back: 'wings', body: 'robe' });
    expect(mixed.trailing).toBe('none');

    const unknown = resolveConfig('balanced', { look: { outfit: 'astronaut-from-mars' as never } }).look;
    expect(unknown.outfit).toBe('none');
    expect(unknown.wear).toEqual(NOTHING_WORN);
  });

  it('never share the default slots between two configurations', () => {
    const a = resolveConfig('balanced', { look: { wear: { head: 'cap' } } });
    const b = resolveConfig();
    expect(a.look.wear.head).toBe('cap');
    expect(b.look.wear.head).toBe('none');
    expect(NOTHING_WORN.head).toBe('none');
  });

  it('survive junk where the slots should be', () => {
    for (const junk of [null, 5, 'robe', [], { head: 7, body: null, back: { a: 1 } }]) {
      const look = resolveConfig('balanced', { look: { wear: junk as never } }).look;
      expect(look.wear).toEqual(NOTHING_WORN);
    }
  });
});

describe('what a look comes to', () => {
  it('lets the older single choice fill its own slot, unless that slot is taken', () => {
    expect(wearing({ wearable: 'cap' })).toMatchObject({ head: 'cap', face: 'none' });
    expect(wearing({ wearable: 'glasses' })).toMatchObject({ head: 'none', face: 'glasses' });
    expect(wearing({ wearable: 'cap', wear: { head: 'crown' } })).toMatchObject({ head: 'crown' });
    expect(wearing({ wearable: 'glasses', wear: { head: 'crown' } })).toMatchObject({ head: 'crown', face: 'glasses' });
  });

  it('leaves off anything given for the wrong slot, or not known at all', () => {
    expect(wearing({ wear: { head: 'robe', body: 'cap', face: 'nonsense', back: 'staff' } })).toEqual({ ...NOTHING_WORN, back: 'staff' });
    expect(wearing({})).toEqual(NOTHING_WORN);
    expect(wearing({ wear: null, wearable: 12 })).toEqual(NOTHING_WORN);
  });
});

describe('wearing it', () => {
  it('draws each slot in its own layer', () => {
    const frame = setup(dressed({ outfit: 'wizard' })).run(1_200);
    expect(kinds(frame.worn)).toEqual(expect.arrayContaining(['wizardHat', 'halfGlasses']));
    expect(kinds(frame.clothes)).toEqual(['robe']);
    expect(kinds(frame.behind)).toContain('staff');
  });

  it('wears the older single choice in whichever slot the thing belongs to', () => {
    expect(kinds(setup(dressed({ wearable: 'robe' })).run(600).clothes)).toEqual(['robe']);
    expect(kinds(setup(dressed({ wearable: 'cap' })).run(600).worn)).toContain('cap');
    // A name nobody knows is worn as nothing.
    const frame = setup(dressed({ wearable: 'lasers' })).run(600);
    expect([...frame.worn, ...frame.clothes, ...frame.behind]).toEqual([]);
  });

  it('draws every thing there is, alone in its slot, without a number going wrong', () => {
    for (const slot of WEAR_SLOTS) {
      for (const name of WARDROBE[slot]) {
        if (name === 'none') continue;
        const avatar = setup(dressed({ wear: { [slot]: name } }));
        const frame = avatar.run(900);
        const layer = slot === 'body' ? frame.clothes : slot === 'back' ? frame.behind : [...frame.worn, ...frame.clothes];
        expect(kinds(layer), `${slot}: ${name}`).toContain(name);
      }
    }
  });

  it('wears every outfit through a busy turn, asleep and with motion reduced', () => {
    for (const name of OUTFIT_NAMES) {
      for (const still of [false, true]) {
        const avatar = setup(dressed({ outfit: name }), still);
        avatar.send({ type: 'message_sent' });
        avatar.send({ type: 'tool_start', id: 'a', kind: 'edit' });
        avatar.run(700);
        avatar.send({ type: 'tool_end', id: 'a' });
        avatar.send({ type: 'turn_done' });
        avatar.run(1_600);
        avatar.send({ type: 'sleep' });
        avatar.run(900);
      }
    }
  });

  it('leaves its hands to what it is doing: nothing it wears is held', () => {
    // Dressed or not, what it holds is the same: nothing at rest, the tool's prop at work.
    for (const look of [{ outfit: 'wizard' as const }, {}]) {
      const avatar = setup(dressed(look));
      expect(kinds(avatar.run(900).held)).toEqual([]);
      avatar.send({ type: 'tool_start', id: 'a', kind: 'read' });
      expect(kinds(avatar.run(1_500).held)).toContain('book');
    }
  });

  it('keeps a hat it already wears on, rather than swapping it for the same one asleep', () => {
    const avatar = setup(dressed({ outfit: 'pyjamas' }));
    avatar.send({ type: 'sleep' });
    const frame = avatar.run(1_500);
    expect(kinds(frame.worn).filter((kind) => kind === 'nightcap')).toHaveLength(1);
  });

  it('wears a mask that wraps the face as cloth, cut to the body', () => {
    const frame = setup(dressed({ wear: { face: 'ninjaMask' } })).run(600);
    expect(kinds(frame.clothes)).toContain('ninjaMask');
    expect(kinds(frame.worn)).not.toContain('ninjaMask');
  });

  it('holds still with motion reduced: nothing sways or glints', () => {
    const avatar = setup(dressed({ outfit: 'wizard' }), true);
    const first = avatar.run(400);
    const later = avatar.run(5_000);
    const staff = (frame: Frame) => frame.behind.find((sprite) => sprite.kind === 'staff');
    expect(staff(later)?.rot).toBe(staff(first)?.rot);
    expect(kinds([...later.worn, ...later.clothes, ...later.behind])).not.toContain('glint');
  });
});

describe('the wardrobe in the settings', () => {
  it('moves the one thing an older object wore to the slot it belongs in', () => {
    expect(sanitizeSettings({ wearable: 'cap' }).wear).toEqual({ ...NOTHING_WORN, head: 'cap' });
    expect(sanitizeSettings({ version: 1, wearable: 'glasses' }).wear).toEqual({ ...NOTHING_WORN, face: 'glasses' });
    // Already in the new shape: the old key is not read.
    expect(sanitizeSettings({ version: 2, wearable: 'cap' }).wear).toEqual(NOTHING_WORN);
    // A slot said outright wins over the old key.
    expect(sanitizeSettings({ wearable: 'cap', wear: { body: 'robe' } }).wear).toEqual({ ...NOTHING_WORN, body: 'robe' });
  });

  it('keeps only names that belong in each slot', () => {
    const wear = sanitizeSettings({ version: 2, wear: { head: 'robe', body: 'robe', back: 'pack.thing', face: 'x' } }).wear;
    expect(wear).toEqual({ head: 'none', face: 'none', body: 'robe', back: 'pack.thing' });
    // A slot there is no longer: dropped.
    expect(sanitizeSettings({ version: 2, wear: { held: 'lantern', neck: 'pendant', body: 'robe' } }).wear).toEqual({ ...NOTHING_WORN, body: 'robe' });
    expect(sanitizeSettings({ version: 2, wear: 'robe' }).wear).toEqual(NOTHING_WORN);
  });

  it('dresses in an outfit, changes one slot, and sends the slots to the avatar', () => {
    const wizard = withOutfit(DEFAULT_SETTINGS, 'wizard');
    expect(wizard.wear.body).toBe('robe');
    expect(wizard.trailing).toBe('cape');
    expect(outfitOf(wizard.wear, wizard.trailing)).toBe('wizard');
    const mixed = withWear(wizard, 'back', 'wings');
    expect(mixed.wear).toMatchObject({ back: 'wings', body: 'robe' });
    expect(outfitOf(mixed.wear, mixed.trailing)).toBeNull();
    expect(settingsToProps(mixed).look.wear).toEqual(mixed.wear);
    expect(withOutfit(mixed, 'none')).toMatchObject({ wear: NOTHING_WORN, trailing: 'none' });
    expect(withOutfit(mixed, 'nonsense' as never)).toBe(mixed);
    // The defaults are never written into.
    expect(DEFAULT_SETTINGS.wear).toEqual(NOTHING_WORN);
  });
});

describe('dressed, and a superpower', () => {
  // Played bare here, so only its own clothes are in question; the costumes have tests of their own below.
  const SHOW = { ...QUIET, superpowers: true, superpowerWear: 'bare' as const };
  /** How much of what it wears can be seen: the most solid piece, and the cloth behind it. */
  const showing = (frame: Frame): number =>
    Math.max(0, ...[...frame.worn, ...frame.clothes, ...frame.behind].filter((sprite) => slotOf(sprite.kind) !== null).map((sprite) => sprite.opacity));

  it('takes its clothes off for the move, and puts them back on after', () => {
    const avatar = setup(resolveConfig('balanced', { look: { outfit: 'wizard' }, behavior: SHOW }));
    const before = avatar.run(600);
    expect(showing(before)).toBe(1);
    expect(before.trailsOpacity).toBe(1);
    avatar.send({ type: 'superpower', name: 'goldenTransformation' });
    const during = avatar.run(1_500);
    expect(during.superpower).toBe('goldenTransformation');
    expect(showing(during)).toBeLessThan(0.02);
    expect(during.trailsOpacity).toBeLessThan(0.02);
    // To its end, and a little after.
    let after = during;
    for (let i = 0; i < 40 && after.superpower !== null; i++) after = avatar.run(1_000);
    after = avatar.run(1_500);
    expect(after.superpower).toBeNull();
    expect(showing(after)).toBeGreaterThan(0.98);
    expect(after.trailsOpacity).toBeGreaterThan(0.98);
  });

  it('keeps them on when told to', () => {
    const avatar = setup(resolveConfig('balanced', { look: { outfit: 'wizard' }, behavior: { ...SHOW, superpowerWear: 'own' } }));
    avatar.run(600);
    avatar.send({ type: 'superpower', name: 'goldenTransformation' });
    const during = avatar.run(1_500);
    expect(during.superpower).toBe('goldenTransformation');
    expect(showing(during)).toBe(1);
    expect(during.trailsOpacity).toBe(1);
  });

  it('gives drawable frames, still too', () => {
    const avatar = setup(resolveConfig('balanced', { look: { outfit: 'knight' }, behavior: SHOW }), true);
    avatar.send({ type: 'superpower', name: 'goldenTransformation' });
    // Whether or not a move plays with motion reduced, its clothes are off exactly while one does.
    const frame = avatar.run(400);
    expect(showing(frame) < 0.02).toBe(frame.superpower !== null);
  });
});

describe('the costumes the superpowers bring', () => {
  const costumed = Object.entries(SUPERPOWERS).filter(([, def]) => def.costume !== undefined);

  it('name only real pieces, each in its own slot', () => {
    for (const [name, def] of costumed) {
      const costume = def.costume!;
      const keys = Object.keys(costume);
      expect(keys.length, name).toBeGreaterThan(0);
      for (const key of keys) {
        const value = (costume as Record<string, unknown>)[key];
        if (key === 'trailing') {
          expect(TRAILING, name).toContain(value);
          expect(value, name).not.toBe('none');
        } else {
          expect(WEAR_SLOTS as readonly string[], name + ': ' + key).toContain(key);
          expect(value, name + ': ' + key).not.toBe('none');
          expect(slotOf(value), name + ': ' + String(value)).toBe(key);
        }
      }
    }
  });

  it('are worn for the move in place of its own clothes, and taken off after', () => {
    const found = costumed.find(([, def]) => def.costume!.body !== undefined && def.costume!.body !== 'robe');
    expect(found).toBeDefined();
    const [name, def] = found!;
    const body = def.costume!.body as string;
    const avatar = setup(resolveConfig('balanced', { look: { outfit: 'wizard' }, behavior: { ...QUIET, superpowers: true } }));
    expect(kinds(avatar.run(600).clothes)).toContain('robe');
    avatar.send({ type: 'superpower', name });
    const during = avatar.run(1_200);
    expect(during.superpower).toBe(name);
    expect(kinds(during.clothes)).toContain(body);
    expect(kinds(during.clothes)).not.toContain('robe');
    expect(kinds(during.worn)).not.toContain('wizardHat');
    let after = during;
    for (let i = 0; i < 40 && after.superpower !== null; i++) after = avatar.run(1_000);
    after = avatar.run(1_500);
    expect(kinds(after.clothes)).toContain('robe');
    expect(kinds(after.clothes)).not.toContain(body);
  });

  it('are left off when the moves are played bare', () => {
    const [name] = costumed[0]!;
    const avatar = setup(resolveConfig('balanced', { look: { outfit: 'wizard' }, behavior: { ...QUIET, superpowers: true, superpowerWear: 'bare' } }));
    avatar.run(600);
    avatar.send({ type: 'superpower', name });
    const during = avatar.run(1_200);
    expect(during.superpower).toBe(name);
    expect([...during.worn, ...during.clothes, ...during.behind].filter((sprite) => slotOf(sprite.kind) !== null && sprite.opacity > 0.02)).toEqual([]);
  });
});
