import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * Registration is global to the library's modules, so every test here starts
 * from a fresh copy of them, as an application does when it first loads: no
 * pack registered yet.
 */
async function fresh() {
  vi.resetModules();
  const [core, example] = await Promise.all([import('../src/core'), import('./pack-example')]);
  return { core, pack: example.examplePack };
}

type Core = Awaited<ReturnType<typeof fresh>>['core'];

/** A fixed time of day, already greeted, nothing else moving, and pastimes left to the test. */
function scene(core: Core, look: { wearable?: string } = {}) {
  let t = 1_000;
  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const problems: string[] = [];
  const engine = new core.AvatarEngine({
    now: () => t,
    sleepAfterMs: 36_000_000,
    wallClock: () => new Date(2026, 0, 15, 14, 0),
    life: { greeted: '2026-01-15' },
    onInvalid: (_event, problem) => problems.push(problem),
  });
  const config = core.resolveConfig('balanced', {
    look,
    behavior: { fidgets: 0, roam: 0, pastimeEveryMs: 3_600_000, pastimeJitterMs: 0 },
  });
  const animator = new core.Animator({ config, random });
  const step = () => animator.step(engine);
  const run = (ms: number, each?: (frame: ReturnType<typeof step>) => void) => {
    let frame = step();
    for (let at = 0; at < ms; at += 16) {
      t += 16;
      frame = step();
      each?.(frame);
    }
    return frame;
  };
  return { engine, problems, step, run };
}

/** Every number anywhere in a frame, so a NaN cannot hide in some corner of it. */
function numbersIn(value: unknown, path: string, out: [string, number][]): void {
  if (typeof value === 'number') out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((entry, index) => numbersIn(entry, `${path}[${index}]`, out));
  else if (value !== null && typeof value === 'object') for (const [key, entry] of Object.entries(value)) numbersIn(entry, `${path}.${key}`, out);
}

function assertFinite(frame: unknown, label: string): void {
  const numbers: [string, number][] = [];
  numbersIn(frame, 'frame', numbers);
  for (const [path, value] of numbers) if (!Number.isFinite(value)) throw new Error(`${label}: ${path} is ${value}`);
}

describe('the example pack', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is unknown to the engine until it is registered, and known after', async () => {
    const { core, pack } = await fresh();
    const { engine, problems, step } = scene(core);
    step();
    engine.send({ type: 'express', emotion: 'example.salute' });
    engine.send({ type: 'pastime', name: 'example.bounce' });
    engine.send({ type: 'pastime', feeling: 'example.salute' });
    expect(problems).toHaveLength(3);
    expect(engine.read().emotion).toBeNull();

    core.registerPack(pack);
    engine.send({ type: 'express', emotion: 'example.salute' });
    expect(engine.read().emotion).toBe('example.salute');
    engine.send({ type: 'pastime', name: 'example.bounce' });
    expect(engine.read().pastimeAsk?.name).toBe('example.bounce');
    engine.send({ type: 'pastime_end', name: 'example.bounce', good: true });
    expect(problems).toHaveLength(3);
    // A name it still does not know is turned away as before.
    engine.send({ type: 'express', emotion: 'example.wave' });
    expect(problems).toHaveLength(4);
  });

  it('lists what it adds after the built-in names', async () => {
    const { core, pack } = await fresh();
    const before = { wear: core.wearableNames(), pastimes: core.pastimeNames(), feelings: core.feelingNames() };
    expect(before.wear).toBe(core.WEARABLES);
    expect(before.pastimes).toBe(core.PASTIMES);
    expect(before.feelings).toBe(core.EMOTIONS);
    core.registerPack(pack);
    expect(core.wearableNames()).toEqual([...core.WEARABLES, 'example.headband']);
    expect(core.pastimeNames()).toEqual([...core.PASTIMES, 'example.bounce']);
    expect(core.feelingNames()).toEqual([...core.EMOTIONS, 'example.salute']);
    // The same array each time until something else is registered.
    expect(core.wearableNames()).toBe(core.wearableNames());
    expect(core.registeredPacks()).toEqual(['example']);
  });

  it('wears its headband', async () => {
    const { core, pack } = await fresh();
    core.registerPack(pack);
    expect(core.SPRITES['example.headband' as keyof typeof core.SPRITES]).toBe(pack.wearables?.['example.headband']?.sprite);
    const { run } = scene(core, { wearable: 'example.headband' });
    const frame = run(500);
    expect(frame.worn.some((sprite) => (sprite.kind as string) === 'example.headband')).toBe(true);
    assertFinite(frame, 'headband');
  });

  it('plays its pastime to the end through the animator, every number finite', async () => {
    const { core, pack } = await fresh();
    core.registerPack(pack);
    for (const version of ['caught', 'dropped']) {
      const { engine, run } = scene(core);
      run(100);
      engine.send({ type: 'pastime', name: 'example.bounce', version, feeling: 'example.salute' });
      let played = 0;
      let saluted = 0;
      let balls = 0;
      const last = run(9_000, (frame) => {
        assertFinite(frame, `example.bounce/${version}`);
        if (frame.pastime === 'example.bounce') played++;
        if (frame.pastimeFeeling === 'example.salute') saluted++;
        if (frame.held.some((sprite) => (sprite.kind as string) === 'example.ball')) balls++;
      });
      expect(played, version).toBeGreaterThan(200);
      expect(balls, version).toBeGreaterThan(100);
      expect(saluted, version).toBeGreaterThan(30);
      expect(last.pastime, version).toBeNull();
    }
  });

  it('acts out its feeling through the animator, every number finite, and lets it go', async () => {
    const { core, pack } = await fresh();
    core.registerPack(pack);
    const { engine, run } = scene(core);
    run(100);
    engine.send({ type: 'express', emotion: 'example.salute' });
    let acted = 0;
    run(1_700, (frame) => {
      assertFinite(frame, 'example.salute');
      if (engine.read().emotion === 'example.salute') acted++;
    });
    expect(acted).toBeGreaterThan(90);
    run(1_500);
    expect(engine.read().reaction).toBeNull();
    expect(engine.read().emotion).toBeNull();
  });

  it('keeps its names in stored settings', async () => {
    const { core, pack } = await fresh();
    // Not loaded in this session: the choices are still kept, to be worn once it is.
    const stored = { wearable: 'example.headband', pastimesOff: ['coffee', 'example.bounce', 'skydiving'] };
    expect(core.sanitizeSettings(stored)).toMatchObject({ wear: { head: 'example.headband' }, pastimesOff: ['coffee', 'example.bounce'] });
    core.registerPack(pack);
    const settings = core.sanitizeSettings(stored);
    expect(settings.wear.head).toBe('example.headband');
    expect(settings.pastimesOff).toEqual(['coffee', 'example.bounce']);
    expect(core.settingsToProps(settings).behavior.pastimeKinds).toMatchObject({ coffee: false, 'example.bounce': false });
    // Junk is still junk.
    expect(core.sanitizeSettings({ wearable: 'not a hat' }).wear.head).toBe('none');
    expect(core.sanitizeSettings({ wear: { head: 'not a hat', body: 'crown' } }).wear).toMatchObject({ head: 'none', body: 'none' });
  });

  it('dresses in its outfit, colours with its palette and starts from its temperament', async () => {
    const { core, pack } = await fresh();
    core.registerPack(pack);
    const look = core.resolveConfig('balanced', { look: { outfit: 'example.athlete' } }).look;
    expect(look.wear).toEqual({ head: 'example.headband', face: 'none', body: 'jersey', back: 'none' });
    expect(core.outfitOf(look.wear, look.trailing)).toBe('example.athlete');
    expect(core.paletteNamed('example.dusk')).toEqual({ body: '#5b4b8a', blush: '#ff9eb5' });
    expect(core.resolveConfig('example.steady').behavior.motion).toBe(0.85);
    expect(core.outfitNames()).toContain('example.athlete');
    expect(core.paletteNames()).toContain('example.dusk');
    expect(core.personalityNames()).toContain('example.steady');
  });

  it('lets its headband slip when it falls asleep', async () => {
    const { core, pack } = await fresh();
    core.registerPack(pack);
    expect(core.settleOf('example.headband')).toEqual({ y: 4, rot: -12, about: [0, -12] });
  });

  it('changes nothing when registered twice', async () => {
    const { core, pack } = await fresh();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    core.registerPack(pack);
    const lists = [core.wearableNames(), core.pastimeNames(), core.feelingNames(), core.registeredPacks()];
    core.registerPack(pack);
    expect([core.wearableNames(), core.pastimeNames(), core.feelingNames(), core.registeredPacks()]).toEqual(lists);
    expect(core.wearableNames()).toBe(lists[0]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('skips a name that is taken, with one warning naming the pack', async () => {
    const { core, pack } = await fresh();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const salute = pack.feelings?.['example.salute'];
    if (!salute) throw new Error('the example has no salute');
    const actOne = { ...salute, ms: 900 };
    core.registerPack({ name: 'clash', feelings: { joy: actOne, 'clash.salute': actOne } });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/pack "clash".*joy \(feeling\): the name is taken/);
    // The built-in keeps what it has; the other one is added.
    expect(core.feelingNames().filter((name) => name === 'joy')).toHaveLength(1);
    expect(core.feelingNames()).toContain('clash.salute');
    const { engine, run } = scene(core);
    run(100);
    engine.send({ type: 'express', emotion: 'joy' });
    const read = engine.read();
    expect(read.reactionUntil - read.reactionSince).toBe(core.EMOTION_MS.joy);
  });

  it('ignores junk, and never throws', async () => {
    const { core } = await fresh();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const before = [core.wearableNames(), core.pastimeNames(), core.feelingNames()];
    const junk: unknown[] = [
      undefined,
      null,
      7,
      'pack',
      [],
      {},
      { name: 4 },
      { name: 'junk', wearables: 'hat', pastimes: [1, 2], feelings: null },
      { name: 'junk2', wearables: { 'junk2.hat': { sprite: 'no' }, 'junk2.big': { sprite: Array.from({ length: core.MAX_SPRITE_SHAPES + 1 }, () => ({ d: 'M0 0' })) } } },
      { name: 'junk3', feelings: { 'junk3.meh': { ms: Number.NaN, pose: () => {} }, 'junk3.nopose': { ms: 900 } } },
      { name: 'junk4', pastimes: { 'junk4.idle': { ms: 4_000, versions: [], pose: () => {}, stage: () => null } } },
      { name: 'junk5', feelings: { 'bad name': { ms: 900, pose: () => {} }, 'Junk5.upper': { ms: 900, pose: () => {} } } },
      {
        name: 'junk6',
        get feelings(): never {
          throw new Error('no');
        },
      },
    ];
    for (const value of junk) expect(() => core.registerPack(value as never)).not.toThrow();
    expect(() => core.registerWearables(null as never)).not.toThrow();
    expect(() => core.registerPastimes(7 as never)).not.toThrow();
    expect(() => core.registerFeelings('x' as never)).not.toThrow();
    expect([core.wearableNames(), core.pastimeNames(), core.feelingNames()]).toEqual(before);
    expect(warn).toHaveBeenCalled();
  });
});
