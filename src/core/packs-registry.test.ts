import { afterEach, describe, expect, it, vi } from 'vitest';

/** Registration is global to the modules, so each test starts from fresh ones. */
async function fresh() {
  vi.resetModules();
  const [packs, registry, shapes, superpowers, life, animator, config, engine, events] = await Promise.all([
    import('./packs'),
    import('./registry'),
    import('./shapes'),
    import('./superpowers'),
    import('./life'),
    import('./animator'),
    import('./config'),
    import('./engine'),
    import('./events'),
  ]);
  return { packs, registry, shapes, superpowers, life, animator, config, engine, events };
}

const pose = (): void => {};
const stage = () => null;
const DOT = [{ d: 'M-2 0A2 2 0 1 0 2 0A2 2 0 1 0 -2 0Z', fill: 'ink' as const }];

describe('registering packs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('takes only names of the form prefix.name', async () => {
    const { registry } = await fresh();
    for (const name of ['acme.headband', 'acme.paper-boat', 'acme2.x', 'a.B']) expect(registry.isPackName(name), name).toBe(true);
    for (const name of ['headband', 'Acme.hat', 'acme.', '.hat', 'acme.hat.big', 'acme hat', 'acme.1hat', '-acme.hat', `acme.${'x'.repeat(64)}`, 7, null]) {
      expect(registry.isPackName(name), String(name)).toBe(false);
    }
  });

  it('grows the wearable choices in place, and keeps the built-in list as it is', async () => {
    const { packs, shapes } = await fresh();
    const choices = shapes.WEARABLE_CHOICES;
    const builtIn = [...shapes.WEARABLES];
    packs.registerWearables({ 'acme.dot': { sprite: DOT, place: 'top' } });
    expect(shapes.WEARABLE_CHOICES).toBe(choices);
    expect(choices).toContain('acme.dot');
    expect([...shapes.WEARABLES]).toEqual(builtIn);
    expect(shapes.isWearableName('acme.dot')).toBe(true);
    expect(shapes.isWearableName('acme.other')).toBe(false);
  });

  it('skips a wearable whose drawing could not be drawn, or whose place is unknown', async () => {
    const { packs, shapes } = await fresh();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const tooMany = Array.from({ length: shapes.MAX_SPRITE_SHAPES + 1 }, () => DOT[0]);
    packs.registerWearables({
      'acme.big': { sprite: tooMany as never },
      'acme.empty': { sprite: [] },
      'acme.where': { sprite: DOT, place: 'feet' as never },
      'acme.nan': { sprite: [{ d: 'M0 0', width: Number.NaN }] },
      'acme.fine': { sprite: DOT },
    });
    expect(shapes.wearableNames().slice(shapes.WEARABLES.length)).toEqual(['acme.fine']);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/registerWearables.*acme\.big.*acme\.empty.*acme\.where.*acme\.nan/);
  });

  it('takes a drawing with as many shapes as MAX_SPRITE_SHAPES allows, well past the 16 it once was', async () => {
    const { packs, shapes } = await fresh();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(shapes.MAX_SPRITE_SHAPES).toBe(64);
    const most = Array.from({ length: shapes.MAX_SPRITE_SHAPES }, () => DOT[0]);
    packs.registerPack({ name: 'acme', sprites: { 'acme.mosaic': most as never }, wearables: { 'acme.cloak': { sprite: most as never, place: 'back' } } });
    expect(warn).not.toHaveBeenCalled();
    expect((shapes.SPRITES as Record<string, unknown>)['acme.mosaic']).toHaveLength(64);
    expect(shapes.isWearableName('acme.cloak')).toBe(true);
  });

  it('turns away a pastime that ends on a feeling nobody registered, but takes one registered before it', async () => {
    const { packs, registry } = await fresh();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const def = (feeling: string) => ({ ms: 3_000, versions: [{ name: 'plain', feelings: [feeling] }], pose, stage });
    packs.registerPastimes({ 'acme.lonely': def('acme.unknown') });
    expect(registry.isPastime('acme.lonely')).toBe(false);
    packs.registerPack({ name: 'acme', feelings: { 'acme.cheer': { ms: 1_000, pose } }, pastimes: { 'acme.together': def('acme.cheer') } });
    expect(registry.isPastime('acme.together')).toBe(true);
  });

  it('does not count a pack superpower as the built-in library being loaded', async () => {
    const { packs, superpowers } = await fresh();
    packs.registerPack({ name: 'acme', superpowers: { 'acme.flash': { title: 'Flash', ms: 1_000, pose, stage } } });
    expect(superpowers.SUPERPOWER_NAMES).toEqual(['acme.flash']);
    expect(superpowers.superpowersLoaded()).toBe(false);
  });

  it('lets a feeling cheer it up, and a pastime rest it', async () => {
    const { packs, engine, life } = await fresh();
    packs.registerPack({
      name: 'acme',
      feelings: { 'acme.beam': { ms: 1_200, pose, lifts: 'cheer' } },
      pastimes: { 'acme.nap': { ms: 3_000, versions: [{ name: 'plain', feelings: [] }], pose, stage, rests: { fatigue: 0.5, stress: -0.5 } } },
    });
    const avatar = new engine.AvatarEngine({ now: () => 0, life: { spirits: 0, stress: 0.2, fatigue: 0.8 } });
    avatar.send({ type: 'express', emotion: 'acme.beam' });
    expect(avatar.read().life.spirits).toBeGreaterThan(0);
    const rested = { ...avatar.read().life };
    life.afterPastime(rested, 'acme.nap', true);
    expect(rested.fatigue).toBeCloseTo(avatar.read().life.fatigue * 0.5, 5);
    expect(rested.stress).toBeGreaterThan(avatar.read().life.stress);
    // Gone badly, it rests nothing.
    const unrested = { ...avatar.read().life };
    life.afterPastime(unrested, 'acme.nap', false);
    expect(unrested.fatigue).toBe(avatar.read().life.fatigue);
  });

  it('plays a pack pastime by itself when it is the only one on, and never when it is switched off', async () => {
    const { packs, animator, config, engine, events } = await fresh();
    packs.registerPastimes({ 'acme.hum': { ms: 2_000, versions: [{ name: 'plain', feelings: [] }], pose, stage } });
    const allOff = Object.fromEntries(events.PASTIMES.map((name) => [name, false]));
    const watch = (kinds: Record<string, boolean>): Set<string> => {
      let t = 1_000;
      let seed = 5;
      const random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      const avatar = new engine.AvatarEngine({ now: () => t, sleepAfterMs: 36_000_000, wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } });
      const using = config.resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 5_000, pastimeJitterMs: 0, pastimeKinds: kinds } });
      const player = new animator.Animator({ config: using, random });
      const seen = new Set<string>();
      for (let at = 0; at < 40_000; at += 16) {
        t += 16;
        const frame = player.step(avatar);
        if (frame.pastime) seen.add(frame.pastime);
      }
      return seen;
    };
    expect([...watch(allOff)]).toEqual(['acme.hum']);
    expect(watch({ ...allOff, 'acme.hum': false }).size).toBe(0);
  });
});
