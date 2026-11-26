import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarConfig, type AvatarLook } from './config';
import { AvatarEngine } from './engine';
import type { AvatarEvent } from './events';
import { DEFAULT_PROP_SIZE, checkProp, fitProp, type PropDef } from './props';
import { WORK_PROPS } from '../../examples/props';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

function setup(config?: AvatarConfig) {
  let t = 1_000;
  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 600_000, ...AFTERNOON });
  const animator = new Animator({ config, random });
  let frame = animator.step(engine);
  const run = (ms: number, each?: (frame: Frame) => void) => {
    for (let elapsed = 0; elapsed < ms; elapsed += 16) {
      t += 16;
      frame = animator.step(engine);
      each?.(frame);
    }
    return frame;
  };
  return {
    send: (event: AvatarEvent) => engine.send(event),
    run,
    /** Run with signs of life arriving, so it stays lively. */
    busy(ms: number, each?: (frame: Frame) => void) {
      for (let at = 0; at < ms; at += 200) {
        engine.send({ type: 'activity' });
        run(200, each);
      }
      return frame;
    },
  };
}

const flask = {
  shapes: [{ d: 'M-4 -14V-4L-12 12H12L4 -4V-14Z', fill: 'glass', stroke: 'outline', width: 1.7 }],
  frames: [[{ d: 'M-4 -14V-4L-12 12H12L4 -4V-14Z', fill: 'leaf', stroke: 'outline', width: 1.7 }]],
  frameMs: 100,
  motion: 'shake',
  emits: 'dot',
} satisfies PropDef;

const icon = {
  viewBox: [0, 0, 24, 24],
  size: 30,
  shapes: [{ d: 'M4 4H20V20H4Z', stroke: 'ink', width: 2 }],
  hold: 'front',
} satisfies PropDef;

const config = (look: Partial<AvatarLook> = {}) =>
  resolveConfig('balanced', { look, behavior: { fidgets: 0 }, customProps: { flask, icon } });
const custom = (frame: Frame) => frame.held.find((sprite) => sprite.kind === 'custom');
const kinds = (frame: Frame) => frame.held.map((sprite) => sprite.kind);

describe('props of your own', () => {
  it('holds the prop a tool call names', () => {
    const scene = setup(config());
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell', prop: 'flask' });
    const frame = scene.busy(1_500);
    expect(custom(frame)?.shapes).toBeDefined();
    expect(kinds(frame)).not.toContain('wrench');
  });

  it('falls back to the prop for the kind when the name is unknown', () => {
    const scene = setup(config());
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell', prop: 'no-such-prop' });
    expect(kinds(scene.busy(1_500))).toContain('wrench');
    // A name that only exists on Object is not a prop either.
    const other = setup(config());
    other.send({ type: 'tool_start', id: 'a', kind: 'shell', prop: 'constructor' });
    expect(kinds(other.busy(1_500))).toContain('wrench');
  });

  it('lets a call name a built-in prop, or none', () => {
    const scene = setup(config());
    scene.send({ type: 'tool_start', id: 'a', kind: 'other', prop: 'globe' });
    expect(kinds(scene.busy(1_500))).toContain('globe');

    const bare = setup(config());
    bare.send({ type: 'tool_start', id: 'a', kind: 'shell', prop: 'none' });
    expect(bare.busy(1_500).held).toHaveLength(0);
  });

  it('gives a whole kind of tool a prop', () => {
    const look = { kindProps: { other: 'flask', read: 'none' } };
    const scene = setup(config(look));
    scene.send({ type: 'tool_start', id: 'a', kind: 'other' });
    expect(custom(scene.busy(1_500))).toBeDefined();

    const reader = setup(config(look));
    reader.send({ type: 'tool_start', id: 'a', kind: 'read' });
    expect(reader.busy(1_500).held).toHaveLength(0);
  });

  it('follows the newest call, and puts the prop away when the work ends', () => {
    const scene = setup(config());
    scene.send({ type: 'tool_start', id: 'a', kind: 'read' });
    scene.busy(1_000);
    scene.send({ type: 'tool_start', id: 'b', kind: 'shell', prop: 'flask' });
    expect(custom(scene.busy(1_500))).toBeDefined();
    scene.send({ type: 'tool_end', id: 'b' });
    scene.send({ type: 'tool_end', id: 'a' });
    scene.send({ type: 'turn_done' });
    expect(custom(scene.run(4_000))).toBeUndefined();
  });

  it('flips through its drawings and throws things off while lively', () => {
    const scene = setup(config());
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell', prop: 'flask' });
    const drawings = new Set<unknown>();
    let dots = 0;
    scene.busy(4_000, (frame) => {
      const sprite = custom(frame);
      if (sprite) drawings.add(sprite.shapes);
      dots = Math.max(dots, frame.emotes.filter((emote) => emote.kind === 'dot').length);
    });
    expect(drawings.size).toBe(2);
    expect(dots).toBeGreaterThan(0);
  });

  it('throws nothing off when no output is arriving', () => {
    const scene = setup(config());
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell', prop: 'flask' });
    scene.run(30_000);
    let dots = 0;
    scene.run(5_000, (frame) => {
      dots = Math.max(dots, frame.emotes.filter((emote) => emote.kind === 'dot').length);
    });
    expect(dots).toBe(0);
  });

  it('fits a drawing from its viewBox and holds it with both hands', () => {
    const scene = setup(config());
    scene.send({ type: 'tool_start', id: 'a', kind: 'other', prop: 'icon' });
    const frame = scene.busy(1_500);
    const sprite = custom(frame);
    expect(sprite?.ox).toBe(12);
    expect(sprite?.oy).toBe(12);
    // 24 units across becomes 30.
    expect(sprite?.scale).toBeCloseTo(30 / 24, 1);
    expect(frame.held.filter((held) => held.kind === 'hand')).toHaveLength(2);
  });

  it('stays drawable for every hold and motion', () => {
    for (const hold of ['side', 'front', 'high', 'overhead'] as const) {
      for (const motion of ['bob', 'shake', 'swing', 'ratchet', 'spin', 'pump', 'still'] as const) {
        const thing: PropDef = { ...flask, hold, motion, emits: { kind: 'spark', everyMs: 200 } };
        const scene = setup(resolveConfig('balanced', { customProps: { thing } }));
        scene.send({ type: 'tool_start', id: 'a', kind: 'other', prop: 'thing' });
        scene.busy(1_200, (frame) => {
          for (const sprite of [...frame.held, ...frame.emotes]) {
            for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity]) {
              expect(Number.isFinite(value)).toBe(true);
            }
          }
        });
      }
    }
  });

  it('does nothing when activity props are off', () => {
    const scene = setup(config({ activityProps: false }));
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell', prop: 'flask' });
    expect(scene.busy(1_500).held).toHaveLength(0);
  });
});

describe('the working set of props', () => {
  const loop = () => resolveConfig('balanced', { behavior: { fidgets: 0 }, customProps: WORK_PROPS });

  it('holds each one, drawable throughout', () => {
    for (const name of Object.keys(WORK_PROPS)) {
      const scene = setup(loop());
      scene.send({ type: 'tool_start', id: 'a', kind: 'other', prop: name });
      let shown = 0;
      scene.busy(3_000, (frame) => {
        if (custom(frame)) shown++;
        for (const sprite of [...frame.held, ...frame.emotes, ...frame.worn]) {
          for (const value of [sprite.x, sprite.y, sprite.scale, sprite.rot, sprite.opacity]) {
            if (!Number.isFinite(value)) throw new Error(`${name}: ${sprite.kind} has ${value}`);
          }
        }
      });
      expect(shown, name).toBeGreaterThan(100);
    }
  });

  it('puts a hard hat on for live hardware, and takes it off afterwards', () => {
    const scene = setup(loop());
    scene.send({ type: 'tool_start', id: 'a', kind: 'other', prop: 'device' });
    expect(scene.busy(2_000).worn.map((sprite) => sprite.kind)).toContain('hardhat');
    scene.send({ type: 'tool_end', id: 'a' });
    scene.send({ type: 'turn_done' });
    expect(scene.run(4_000).worn.map((sprite) => sprite.kind)).not.toContain('hardhat');
    // Other tools do not get one.
    const other = setup(loop());
    other.send({ type: 'tool_start', id: 'a', kind: 'other', prop: 'ticket' });
    expect(other.busy(2_000).worn.map((sprite) => sprite.kind)).not.toContain('hardhat');
  });
});

describe('checking a prop', () => {
  it('passes a sound one', () => {
    expect(checkProp({ shapes: [{ d: 'M0 0L4 4', stroke: 'ink', width: 1 }] })).toEqual([]);
  });

  it('passes every sample prop', () => {
    for (const [name, prop] of Object.entries(WORK_PROPS)) {
      expect(checkProp(prop), name).toEqual([]);
    }
  });

  it('says what is wrong in plain words', () => {
    const problems = checkProp({
      shapes: [{ d: 'not a path', fill: 'ink' }, { d: 'M0 0L4 4' }, { d: 'L0 0', stroke: 'ink' }],
      viewBox: [0, 0, 0, 24],
      hold: 'sideways' as never,
      grip: [],
    }).join('\n');
    expect(problems).toMatch(/not SVG path data/);
    expect(problems).toMatch(/invisible/);
    expect(problems).toMatch(/must start with M/);
    expect(problems).toMatch(/no width/);
    expect(problems).toMatch(/viewBox/);
    expect(problems).toMatch(/hold "sideways"/);
    expect(problems).toMatch(/grip/);
  });

  it('reports every number that would break the drawing', () => {
    const shapes = [{ d: 'M0 0L4 4', fill: 'ink' as const }];
    const bad: PropDef[] = [
      { shapes, size: Number.NaN, viewBox: [0, 0, 24, 24] },
      { shapes, size: 0, viewBox: [0, 0, 24, 24] },
      { shapes, size: Number.POSITIVE_INFINITY, viewBox: [0, 0, 24, 24] },
      { shapes, scale: 0 },
      { shapes, frames: [shapes], frameMs: Number.NaN },
      { shapes, offset: { x: Number.NaN, y: 0 } },
      { shapes, grip: [{ x: 0, y: Number.POSITIVE_INFINITY }] },
      { shapes, viewBox: [Number.NaN, 0, 24, 24] },
      { shapes: [{ d: 'M0 0L4 4', fill: 'ink', opacity: 1.5 }] },
      { shapes: [{ d: 'M0 0L4 4', fill: 'ink', opacity: -0.1 }] },
      { shapes: [{ d: 'M0 0L4 4', fill: 'ink', opacity: Number.NaN }] },
      { shapes: [{ d: 'M0 0L4 4', stroke: 'ink', width: Number.NaN }] },
      { shapes, emits: { kind: 'dot', at: { x: Number.NaN, y: 0 } } },
      { shapes, emits: { kind: 'dot', everyMs: Number.POSITIVE_INFINITY } },
    ];
    for (const def of bad) {
      expect(checkProp(def).length, JSON.stringify(def)).toBeGreaterThan(0);
    }
  });

  it('leaves absent numbers alone', () => {
    expect(checkProp({ shapes: [{ d: 'M0 0L4 4', fill: 'ink' }] })).toEqual([]);
  });

  it('keeps every fitted number finite, whatever the definition says', () => {
    const shapes = [{ d: 'M0 0L4 4', fill: 'ink' as const }];
    const odd: PropDef[] = [
      { shapes, size: Number.NaN, viewBox: [0, 0, 24, 24] },
      { shapes, size: 0, viewBox: [0, 0, 24, 24] },
      { shapes, size: Number.POSITIVE_INFINITY, viewBox: [0, 0, 24, 24] },
      { shapes, scale: 0 },
      { shapes, scale: Number.NaN },
      { shapes, viewBox: [Number.NaN, 0, 24, 24] },
      { shapes, viewBox: [0, 0, Number.POSITIVE_INFINITY, 24] },
    ];
    for (const def of odd) {
      const fit = fitProp(def);
      for (const value of [fit.k, fit.ox, fit.oy, fit.left, fit.right, fit.top, fit.bottom]) {
        expect(Number.isFinite(value), JSON.stringify(def)).toBe(true);
      }
    }
    // A bad size or scale falls back to the defaults, not to nothing.
    expect(fitProp({ shapes, size: 0, viewBox: [0, 0, 24, 24] }).k).toBeCloseTo(DEFAULT_PROP_SIZE / 24);
    expect(fitProp({ shapes, scale: 0 }).k).toBe(1);
  });

  it('passes valid numbers at their edges', () => {
    const shapes = [{ d: 'M0 0L4 4', fill: 'ink' as const, opacity: 0 }, { d: 'M0 0L4 4', stroke: 'ink', width: 0.5, opacity: 1 }];
    expect(checkProp({ shapes, size: 12, scale: 0.5, frameMs: 1, viewBox: [-12, -12, 24, 24], offset: { x: -3, y: 0 } })).toEqual([]);
  });
});
