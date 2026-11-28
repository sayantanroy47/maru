import { describe, expect, it } from 'vitest';
import { Animator } from './animator';
import { resolveConfig } from './config';
import { AvatarEngine } from './engine';
import { registerPack, registerWearables } from './packs';
import { sanitizeSettings } from './settings';
import { WARDROBE, slotOf, wearChoices, wearing } from './wardrobe';

/** A drawing that is nothing much: enough to be worn. */
const patch = [{ d: 'M-4 0H4V6H-4Z', fill: 'wear' as const }];

function frameWith(look: Parameters<typeof resolveConfig>[1]) {
  let t = 1_000;
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } });
  const animator = new Animator({ config: resolveConfig('balanced', { ...look, behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 36_000_000 } }), random: () => 0.5 });
  let frame = animator.step(engine);
  for (let elapsed = 0; elapsed < 900; elapsed += 16) {
    t += 16;
    frame = animator.step(engine);
  }
  return frame;
}

const kinds = (sprites: readonly { kind: string }[]): string[] => sprites.map((sprite) => sprite.kind);

describe('a pack adding to the wardrobe', () => {
  it('puts each wearable in the slot its place names, and wears it there', () => {
    const before = wearChoices('body');
    expect(before).toBe(WARDROBE.body);

    registerPack({
      name: 'kit',
      wearables: {
        'kit.vest': { sprite: patch, place: 'body' },
        'kit.pack': { sprite: patch, place: 'back' },
        'kit.visor': { sprite: patch, place: 'face' },
        'kit.cap': { sprite: patch, place: 'top' },
        'kit.pin': { sprite: patch },
      },
    });

    expect(slotOf('kit.vest')).toBe('body');
    expect(slotOf('kit.pack')).toBe('back');
    expect(slotOf('kit.visor')).toBe('face');
    expect(slotOf('kit.cap')).toBe('head');
    expect(slotOf('kit.pin')).toBe('head');

    // The built-in things first, then the pack's, and a new list so a UI sees the change.
    expect(wearChoices('body')).toEqual([...WARDROBE.body, 'kit.vest']);
    expect(wearChoices('body')).not.toBe(before);
    expect(wearChoices('body')).toBe(wearChoices('body'));
    expect(wearChoices('head')).toEqual([...WARDROBE.head, 'kit.cap', 'kit.pin']);
    expect(wearChoices('back')).toEqual([...WARDROBE.back, 'kit.pack']);

    const frame = frameWith({ look: { wear: { body: 'kit.vest', back: 'kit.pack', face: 'kit.visor', head: 'kit.cap' } } });
    expect(kinds(frame.clothes)).toEqual(['kit.vest']);
    expect(kinds(frame.behind)).toEqual(['kit.pack']);
    expect(frame.held).toEqual([]);
    expect(kinds(frame.worn)).toEqual(expect.arrayContaining(['kit.visor', 'kit.cap']));

    // Given for the wrong slot, it is left off.
    expect(wearing({ wear: { head: 'kit.vest' } }).head).toBe('none');
    // The older single choice finds the slot by itself.
    expect(wearing({ wearable: 'kit.vest' })).toMatchObject({ body: 'kit.vest', head: 'none' });
  });

  it('turns away a place that is not one', () => {
    const before = wearChoices('head');
    registerWearables({ 'odd.hat': { sprite: patch, place: 'elbow' as never } });
    expect(slotOf('odd.hat')).toBeNull();
    expect(wearChoices('head')).toBe(before);
  });

  it('keeps a stored name from a pack that is not loaded, in the slot it was stored in', () => {
    const wear = sanitizeSettings({ version: 2, wear: { body: 'later.coat', back: 'later.kite' } }).wear;
    expect(wear).toMatchObject({ body: 'later.coat', back: 'later.kite' });
    // Not registered: worn as nothing until it is.
    expect(wearing({ wear }).body).toBe('none');
  });
});
