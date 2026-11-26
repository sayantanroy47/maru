import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The superpowers are fetched the first time they are wanted. Every test here
 * starts from the library as an application first sees it: its modules fresh,
 * and no superpower loaded yet.
 */
async function fresh() {
  vi.resetModules();
  const [superpowers, shapes, animator, config, engine] = await Promise.all([
    import('./superpowers'),
    import('./shapes'),
    import('./animator'),
    import('./config'),
    import('./engine'),
  ]);
  let t = 0;
  const avatar = new engine.AvatarEngine({
    now: () => t,
    wallClock: () => new Date(2026, 0, 15, 14, 0),
    life: { greeted: '2026-01-15' },
    sleepAfterMs: 36_000_000,
  });
  const make = (on: boolean) => new animator.Animator({ config: config.resolveConfig('balanced', { behavior: { superpowers: on } }), random: () => 0.37 });
  const run = (who: InstanceType<typeof animator.Animator>, ms: number) => {
    let frame = who.step(avatar);
    for (let passed = 0; passed < ms; passed += 16) {
      t += 16;
      frame = who.step(avatar);
    }
    return frame;
  };
  return { superpowers, shapes, avatar, make, run };
}

describe('loading the superpowers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('starts with none, and without their drawings', async () => {
    const { superpowers, shapes } = await fresh();
    expect(superpowers.superpowersLoaded()).toBe(false);
    expect(superpowers.SUPERPOWER_NAMES).toHaveLength(0);
    expect(Object.keys(superpowers.SUPERPOWERS)).toHaveLength(0);
    expect(superpowers.superpowerTitle('goldenTransformation')).toBe('goldenTransformation');
    expect(Object.hasOwn(shapes.SPRITES, 'goldAura')).toBe(false);
    // What the base library draws with is all there.
    for (const kind of ['book', 'magnifier', 'pencil', 'wrench', 'globe', 'question', 'bang']) expect(Object.hasOwn(shapes.SPRITES, kind), kind).toBe(true);
  });

  it('does not fetch them for an avatar that has them switched off', async () => {
    const { superpowers, avatar, make, run } = await fresh();
    const off = make(false);
    avatar.send({ type: 'superpower' });
    expect(run(off, 2_000).superpower).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(superpowers.superpowersLoaded()).toBe(false);
  });

  it('fetches them by itself once they are switched on, and plays the one that was asked for meanwhile', async () => {
    const { superpowers, shapes, avatar, make, run } = await fresh();
    const on = make(true);
    run(on, 1_000);
    // Asked for before they have arrived: it waits rather than being dropped.
    avatar.send({ type: 'superpower', name: 'goldenTransformation' });
    expect(run(on, 200).superpower).toBeNull();
    // Being drawn was enough to start the fetch; this waits for the same one.
    await superpowers.loadSuperpowers();
    expect(superpowers.superpowersLoaded()).toBe(true);
    expect(superpowers.SUPERPOWER_NAMES.length).toBeGreaterThan(100);
    expect(superpowers.superpowerTitle('goldenTransformation')).not.toBe('goldenTransformation');
    expect(Object.hasOwn(shapes.SPRITES, 'goldAura')).toBe(true);
    expect(run(on, 200).superpower).toBe('goldenTransformation');
  });

  it('forgets a request that waited too long for them', async () => {
    const { superpowers, avatar, make, run } = await fresh();
    const on = make(true);
    avatar.send({ type: 'superpower' });
    // Twenty seconds of frames with nothing arriving (the fetch has not been given a turn to finish).
    expect(run(on, 20_000).superpower).toBeNull();
    await superpowers.loadSuperpowers();
    expect(run(on, 1_000).superpower).toBeNull();
    // The next one plays as usual.
    avatar.send({ type: 'superpower' });
    expect(run(on, 200).superpower).not.toBeNull();
  });

  it('takes a library handed to it, once, and keeps what it already has', async () => {
    const { superpowers, shapes } = await fresh();
    const { SUPERPOWER_LIBRARY } = await import('./superpowers/library');
    superpowers.registerSuperpowers(SUPERPOWER_LIBRARY);
    const count = superpowers.SUPERPOWER_NAMES.length;
    expect(count).toBe(Object.keys(SUPERPOWER_LIBRARY.moves).length);
    const book = shapes.SPRITES.book;
    superpowers.registerSuperpowers(SUPERPOWER_LIBRARY);
    superpowers.registerSuperpowers({ moves: {}, sprites: { book: [] } });
    superpowers.registerSuperpowers(null as never);
    expect(superpowers.SUPERPOWER_NAMES).toHaveLength(count);
    expect(shapes.SPRITES.book).toBe(book);
    // And loading after that has nothing left to do.
    await expect(superpowers.loadSuperpowers()).resolves.toBeUndefined();
  });
});
