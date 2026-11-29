/**
 * What a pack's content can now ask for that only the built-in content had:
 * a feeling's marks (`traits`), a wearable that settles when its wearer falls
 * asleep (`settle`), and a pastime that does something for its inner life
 * when it goes badly (`restsBadly`). Each test compares the pack's content
 * with the same content without the new field, on the seeded simulator.
 */
import { describe, expect, it, vi } from 'vitest';
import { makeSim, type Sim } from '../../bench/sim';
import type { Frame } from './animator';
import { registerFeelings, registerPastimes, registerWearables } from './packs';
import { isPastime, isFeeling } from './registry';
import { wearableNames } from './shapes';

const pose = (): void => {};
const stage = () => null;
const CAP = [{ d: 'M-8 -30h16v6h-16Z', fill: 'ink' as const }];

registerFeelings({
  'acme.plain': { ms: 2_000, pose },
  'acme.weep': { ms: 2_000, pose, traits: { gloom: 'tears' } },
  'acme.mope': { ms: 2_000, pose, traits: { gloom: 'cloud' } },
  'acme.jolt': { ms: 2_000, pose, traits: { impact: true } },
  'acme.smitten': { ms: 2_000, pose, traits: { heartEyes: true } },
});
registerWearables({
  'acme.cap': { sprite: CAP, place: 'top' },
  'acme.sleepycap': { sprite: CAP, place: 'top', settle: { y: 6, rot: -24, about: [0, -27] } },
});
const versions = [
  { name: 'done', feelings: [] },
  { name: 'botched', feelings: [] },
];
registerPastimes({
  'acme.chore': { ms: 2_000, versions, pose, stage, rests: { fatigue: 0.5 }, restsBadly: { stress: -0.5 } },
  'acme.errand': { ms: 2_000, versions, pose, stage, rests: { fatigue: 0.5 } },
});

/** Every frame of a feeling acted from idle. */
function acting(emotion: string): Frame[] {
  const sim = makeSim();
  sim.run(300);
  sim.send({ type: 'express', emotion });
  const frames: Frame[] = [];
  for (let i = 0; i < 100; i++) frames.push(structuredClone(sim.frame()));
  return frames;
}

const kinds = (frames: Frame[], layer: 'emotes' | 'backdrop'): Set<string> => new Set(frames.flatMap((f) => f[layer].filter((s) => s.opacity > 0.01).map((s) => s.kind)));

describe('a feeling with traits', () => {
  it('registers each of them', () => {
    for (const name of ['acme.plain', 'acme.weep', 'acme.mope', 'acme.jolt', 'acme.smitten']) expect(isFeeling(name), name).toBe(true);
  });

  it('brings gloom: a cloud with tears, or a cloud alone', () => {
    expect(kinds(acting('acme.plain'), 'emotes').has('gloom')).toBe(false);
    const weep = kinds(acting('acme.weep'), 'emotes');
    expect(weep.has('gloom')).toBe(true);
    expect(weep.has('tears')).toBe(true);
    const mope = kinds(acting('acme.mope'), 'emotes');
    expect(mope.has('gloom')).toBe(true);
    expect(mope.has('tears')).toBe(false);
  });

  it('brings an impact: focus lines as it begins', () => {
    const focus = (frames: Frame[]) => [...kinds(frames, 'backdrop')].some((kind) => kind.startsWith('focus'));
    expect(focus(acting('acme.plain'))).toBe(false);
    expect(focus(acting('acme.jolt'))).toBe(true);
  });

  it('brings heart eyes', () => {
    const hearts = (frames: Frame[]) => frames.some((f) => f.eyeGlyph?.kind === 'eyeHeart');
    expect(hearts(acting('acme.plain'))).toBe(false);
    expect(hearts(acting('acme.smitten'))).toBe(true);
  });

  it('is turned away when its traits are not ones it knows', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerFeelings({
      'acme.bad1': { ms: 1_000, pose, traits: { gloom: 'rain' as never } },
      'acme.bad2': { ms: 1_000, pose, traits: 'sad' as never },
    });
    expect(isFeeling('acme.bad1')).toBe(false);
    expect(isFeeling('acme.bad2')).toBe(false);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/acme\.bad1.*gloom.*acme\.bad2.*traits/);
    warn.mockRestore();
  });
});

describe('a wearable that settles', () => {
  /** Where the cap is drawn, asleep. */
  function asleepIn(name: string): Frame['worn'][number] | undefined {
    const sim = makeSim({ look: { wear: { head: name, face: 'none', body: 'none', back: 'none' } }, behavior: { sleepStyle: 'settled' } });
    sim.run(500);
    sim.send({ type: 'sleep' });
    const frame = sim.run(4_000);
    return frame.worn.find((s) => s.kind === name);
  }

  it('is worn the same awake, and slides when asleep', () => {
    const plain = asleepIn('acme.cap');
    const settled = asleepIn('acme.sleepycap');
    expect(plain).toBeDefined();
    expect(settled).toBeDefined();
    expect(Math.abs((settled?.rot ?? 0) - (plain?.rot ?? 0))).toBeGreaterThan(10);
  });

  it('does nothing different with sleepStyle plain, where its nightcap takes the place of a hat', () => {
    // Every layer it draws on, with the cap's name taken out: the two caps must leave the same frames.
    const at = (name: string) => {
      const sim = makeSim({ look: { wear: { head: name, face: 'none', body: 'none', back: 'none' } }, behavior: { sleepStyle: 'plain' } });
      sim.send({ type: 'sleep' });
      return JSON.stringify(sim.run(4_000)).split(name).join('cap');
    };
    expect(at('acme.sleepycap')).toBe(at('acme.cap'));
  });

  it('is turned away when the way it settles is not numbers', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerWearables({
      'acme.badcap1': { sprite: CAP, settle: { y: 'low' as never } },
      'acme.badcap2': { sprite: CAP, settle: { about: [0] as never } },
    });
    expect(wearableNames()).not.toContain('acme.badcap1');
    expect(wearableNames()).not.toContain('acme.badcap2');
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/settle\.y.*settle\.about/);
    warn.mockRestore();
  });
});

describe('a pastime that rests it badly', () => {
  /** Its inner life after playing one way of a pastime from tired and calm. */
  function after(name: string, version: string): { fatigue: number; stress: number } {
    const sim: Sim = makeSim({ behavior: { pastimes: true, fidgets: 0 } });
    sim.send({ type: 'life', set: { fatigue: 0.8, stress: 0.2 } });
    sim.run(300);
    sim.send({ type: 'pastime', name, version, mood: 'easy', feeling: 'none' });
    sim.run(6_000);
    const { fatigue, stress } = sim.engine.getLife();
    return { fatigue, stress };
  }

  it('registers both', () => {
    expect(isPastime('acme.chore')).toBe(true);
    expect(isPastime('acme.errand')).toBe(true);
  });

  it('rests it when it goes well, as before', () => {
    expect(after('acme.chore', 'done').fatigue).toBeLessThan(0.6);
    expect(after('acme.errand', 'done').fatigue).toBeCloseTo(after('acme.chore', 'done').fatigue, 6);
  });

  it('winds it up when it goes badly, where one without restsBadly does nothing more', () => {
    const chore = after('acme.chore', 'botched');
    const errand = after('acme.errand', 'botched');
    expect(chore.stress).toBeGreaterThan(errand.stress + 0.2);
    expect(chore.fatigue).toBeCloseTo(errand.fatigue, 6);
  });

  it('is turned away when restsBadly is not numbers', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerPastimes({ 'acme.bad': { ms: 2_000, versions, pose, stage, restsBadly: { stress: 'lots' as never } } });
    expect(isPastime('acme.bad')).toBe(false);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/restsBadly/);
    warn.mockRestore();
  });
});
