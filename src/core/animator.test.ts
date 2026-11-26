import { describe, expect, it } from 'vitest';
import { Animator, CONFIG_RANGES, sanitizeConfig, type Frame } from './animator';
import { DEFAULT_CONFIG, PERSONALITIES, resolveConfig, type AvatarConfig, type PersonalityName, type TrailingName } from './config';
import { AvatarEngine } from './engine';
import type { AvatarEvent } from './events';
import { FINE_CONTROLS } from './settings';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

function setup(config?: AvatarConfig, still = false) {
  let t = 1_000;
  let seed = 7;
  // Deterministic, so a failure reproduces.
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({ now: () => t, sleepAfterMs: 20_000, ...AFTERNOON });
  const animator = new Animator({ config, still, random });
  let frame = animator.step(engine);
  return {
    engine,
    animator,
    send: (event: AvatarEvent) => engine.send(event),
    /** Run for `ms` at 60 fps, checking every frame. */
    run(ms: number, check: (frame: Frame) => void = assertDrawable) {
      for (let elapsed = 0; elapsed < ms; elapsed += 16) {
        t += 16;
        frame = animator.step(engine);
        check(frame);
      }
      return frame;
    },
    frame: () => frame,
  };
}

/** Every number finite, every path free of NaN: safe to hand to a renderer. */
function assertDrawable(frame: Frame): void {
  const walk = (value: unknown, path: string): void => {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new Error(`${path} is ${value}`);
    } else if (typeof value === 'string') {
      if (value.includes('NaN') || value.includes('Infinity')) throw new Error(`${path}: ${value}`);
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
    } else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) walk(item, `${path}.${key}`);
    }
  };
  walk(frame, 'frame');
}

const SCENES: Record<string, AvatarEvent[]> = {
  idle: [],
  watching: [{ type: 'user_typing' }],
  thinking: [{ type: 'thinking_start' }],
  streaming: [{ type: 'stream_start' }],
  read: [{ type: 'tool_start', id: 'a', kind: 'read' }],
  search: [{ type: 'tool_start', id: 'a', kind: 'search' }],
  edit: [{ type: 'tool_start', id: 'a', kind: 'edit' }],
  shell: [{ type: 'tool_start', id: 'a', kind: 'shell' }],
  web: [{ type: 'tool_start', id: 'a', kind: 'web' }],
  subagents: [{ type: 'message_sent' }, { type: 'subagent_start', id: 's' }],
  compacting: [{ type: 'compact_start' }],
  approval: [{ type: 'needs_input', reason: 'approval' }],
  question: [{ type: 'needs_input', reason: 'question' }],
  offline: [{ type: 'offline' }],
  sleeping: [{ type: 'sleep' }],
  done: [{ type: 'turn_done' }],
  failed: [{ type: 'turn_failed' }],
  celebrate: [{ type: 'celebrate' }],
  poke: [{ type: 'poke', dir: 0.6 }],
  pet: [{ type: 'pet' }],
  dizzy: [{ type: 'flick' }],
  toolFailed: [
    { type: 'tool_start', id: 'x', kind: 'shell' },
    { type: 'tool_end', id: 'x', ok: false },
  ],
};

describe('Animator', () => {
  for (const [name, events] of Object.entries(SCENES)) {
    it(`draws ${name} without a bad number`, () => {
      const scene = setup();
      for (const event of events) scene.send(event);
      scene.run(4_000);
    });

    it(`draws ${name} as a still pose`, () => {
      const scene = setup(undefined, true);
      for (const event of events) scene.send(event);
      scene.run(600);
    });
  }

  it('survives a long idle stretch with every fidget, then sleep', () => {
    const scene = setup(resolveConfig('playful'));
    scene.run(60_000);
    expect(scene.engine.getSnapshot().state).toBe('sleeping');
  });

  it('survives a long busy stretch with boredom', () => {
    const scene = setup(resolveConfig('playful', { behavior: { boredAfterMs: 2_000 } }));
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    scene.run(60_000);
  });

  it('floats z’s while asleep, and none when that emote is off', () => {
    const asleep = setup();
    asleep.send({ type: 'sleep' });
    const kinds = new Set<string>();
    asleep.run(5_000, (frame) => frame.emotes.forEach((emote) => kinds.add(emote.kind)));
    expect(kinds.has('z')).toBe(true);

    const quiet = setup(resolveConfig('balanced', { behavior: { emotes: { sleep: false } } }));
    quiet.send({ type: 'sleep' });
    quiet.run(5_000, (frame) =>
      expect(frame.emotes.filter((emote) => emote.kind === 'z')).toHaveLength(0),
    );
  });

  it('shows z’s even with reduced motion', () => {
    const scene = setup(undefined, true);
    scene.send({ type: 'sleep' });
    const kinds = scene.run(100).emotes.map((emote) => emote.kind);
    expect(kinds.filter((kind) => kind === 'z')).toHaveLength(3);
  });

  it('shows ! for an approval and ? for a question', () => {
    const approval = setup();
    approval.send({ type: 'needs_input', reason: 'approval' });
    expect(approval.run(1_000).emotes.map((emote) => emote.kind)).toContain('bang');

    const question = setup();
    question.send({ type: 'needs_input', reason: 'question' });
    expect(question.run(1_000).emotes.map((emote) => emote.kind)).toContain('question');
  });

  it('throws sparkles on celebrate', () => {
    const scene = setup();
    scene.send({ type: 'celebrate' });
    let most = 0;
    scene.run(600, (frame) => {
      most = Math.max(most, frame.emotes.filter((emote) => emote.kind === 'spark').length);
    });
    expect(most).toBeGreaterThanOrEqual(6);
  });

  it('uses the attention tone only when blocked, and error only on failure', () => {
    const scene = setup();
    expect(scene.run(100).tone).toBe('normal');
    scene.send({ type: 'needs_input' });
    expect(scene.run(100).tone).toBe('attention');
    scene.send({ type: 'input_resolved' });
    scene.send({ type: 'turn_failed' });
    expect(scene.run(100).tone).toBe('error');
    expect(scene.run(3_000).tone).toBe('normal');
  });

  it('keeps one solid colour in flat shading', () => {
    const scene = setup(resolveConfig('balanced', { look: { shading: 'flat' } }));
    scene.send({ type: 'thinking_start' });
    const frame = scene.run(3_000);
    expect(Math.abs(frame.shadeX)).toBeLessThan(0.01);
    expect(Math.abs(frame.shadeY)).toBeLessThan(0.01);
    expect(frame.lit).toBeCloseTo(1, 2);
    expect(frame.highlight).toBeLessThan(0.01);
  });

  it('moves the shaded crescent while thinking in cel shading', () => {
    const scene = setup();
    scene.send({ type: 'thinking_start' });
    const seen = new Set<number>();
    scene.run(6_000, (frame) => seen.add(Math.round(frame.shadeX)));
    expect(seen.size).toBeGreaterThan(4);
  });

  it('holds a circle when morphing is off', () => {
    const scene = setup(resolveConfig('balanced', { look: { morph: 0 } }));
    const circle = scene.frame().bodyPath;
    scene.send({ type: 'sleep' });
    expect(scene.run(3_000).bodyPath).toBe(circle);
  });

  it('draws no electrons when they are switched off', () => {
    const scene = setup(resolveConfig('balanced', { look: { electrons: false } }));
    scene.send({ type: 'tool_start', id: 'a', kind: 'read' });
    const frame = scene.run(1_000);
    expect(frame.tools).toHaveLength(0);
    expect(frame.toolRingOpacity).toBeGreaterThan(0.3);
  });

  it('follows the eye size from the config', () => {
    const small = setup(resolveConfig('balanced', { look: { eyeWidth: 4 } })).run(500);
    const large = setup(resolveConfig('balanced', { look: { eyeWidth: 9 } })).run(500);
    expect(large.eyes[1].width).toBeGreaterThan(small.eyes[1].width * 1.8);
  });

  it('moves less at low motion', () => {
    const lift = (motion: number) => {
      const scene = setup(resolveConfig('balanced', { behavior: { motion } }));
      scene.send({ type: 'turn_done' });
      let highest = 0;
      scene.run(1_500, (frame) => {
        highest = Math.max(highest, -frame.bodyY);
      });
      return highest;
    };
    expect(lift(0.3)).toBeLessThan(lift(1) * 0.5);
  });

  it('makes the ! bigger as the loudness goes up, and adds the shout bubble', () => {
    const badge = (attention: number) => {
      const scene = setup(resolveConfig('balanced', { behavior: { attention } }));
      scene.send({ type: 'needs_input', reason: 'approval' });
      const frame = scene.run(3_000);
      return {
        scale: frame.emotes.find((emote) => emote.kind === 'bang')?.scale ?? 0,
        bubble: frame.emotes.some((emote) => emote.kind === 'burst'),
      };
    };
    const quiet = badge(0.4);
    const normal = badge(1);
    const loud = badge(1.5);
    expect(quiet.bubble).toBe(false);
    expect(normal.bubble).toBe(true);
    expect(normal.scale).toBeGreaterThan(quiet.scale * 1.3);
    expect(loud.scale).toBeGreaterThan(normal.scale * 1.15);
    // At the default it stands about as tall as half the body.
    expect(normal.scale * 22).toBeGreaterThan(24);
  });

  it('holds the right prop for each kind of tool, with a hand', () => {
    const held = (kind: 'read' | 'search' | 'edit' | 'shell' | 'web') => {
      const scene = setup();
      scene.send({ type: 'tool_start', id: 'a', kind });
      return scene.run(1_500).held.map((sprite) => sprite.kind);
    };
    expect(held('read').filter((kind) => kind !== 'bookFlip')).toEqual(['book', 'hand', 'hand']);
    expect(held('search')).toEqual(['magnifier', 'hand']);
    expect(held('edit')).toEqual(['scribble', 'pencil', 'hand']);
    expect(held('shell')).toEqual(['nut', 'wrench', 'hand']);
    expect(held('web').sort()).toEqual(['globe', 'hand', 'plane']);
  });

  it('holds nothing when activity props are off', () => {
    const scene = setup(resolveConfig('balanced', { look: { activityProps: false } }));
    scene.send({ type: 'tool_start', id: 'a', kind: 'read' });
    expect(scene.run(1_500).held).toHaveLength(0);
  });

  it('wears what it is told to, and keeps its hat on asleep, pulled low', () => {
    const scene = setup(resolveConfig('balanced', { look: { wearable: 'cap' } }));
    const awake = scene.run(500).worn;
    expect(awake.map((sprite) => sprite.kind)).toEqual(['cap']);
    scene.send({ type: 'sleep' });
    const worn = scene.run(4_000).worn;
    expect(worn.map((sprite) => sprite.kind)).toEqual(['cap']);
    // It has slid down over its brow and tilted.
    expect(worn[0]!.y).toBeGreaterThan(awake[0]!.y + 3);
    expect(Math.abs(worn[0]!.rot - awake[0]!.rot)).toBeGreaterThan(5);
  });

  it('swaps the hat for a nightcap when sleep is kept plain', () => {
    const scene = setup(resolveConfig('balanced', { look: { wearable: 'cap' }, behavior: { sleepStyle: 'plain' } }));
    scene.send({ type: 'sleep' });
    const worn = scene.run(2_000).worn;
    expect(worn.map((sprite) => sprite.kind)).toContain('nightcap');
    expect(worn.find((sprite) => sprite.kind === 'cap')).toBeUndefined();
  });

  it('keeps glasses on with a nightcap, because they are not on top', () => {
    const scene = setup(resolveConfig('balanced', { look: { wearable: 'glasses' } }));
    scene.send({ type: 'sleep' });
    const kinds = scene.run(2_000).worn.map((sprite) => sprite.kind);
    expect(kinds).toContain('glasses');
    expect(kinds).toContain('nightcap');
  });

  it('gets star eyes, a party hat and confetti on celebrate', () => {
    const scene = setup();
    scene.send({ type: 'celebrate' });
    const seen = { star: false, hat: false, confetti: 0 };
    scene.run(1_200, (frame) => {
      if (frame.eyeGlyph?.kind === 'eyeStar') seen.star = true;
      if (frame.worn.some((sprite) => sprite.kind === 'partyHat')) seen.hat = true;
      seen.confetti = Math.max(
        seen.confetti,
        frame.emotes.filter((emote) => emote.kind.startsWith('confetti')).length,
      );
    });
    expect(seen.star).toBe(true);
    expect(seen.hat).toBe(true);
    expect(seen.confetti).toBeGreaterThan(8);
  });

  it('gets spiral eyes when dizzy, and plain eyes with manga marks off', () => {
    const dizzy = setup();
    dizzy.send({ type: 'flick' });
    expect(dizzy.run(800).eyeGlyph?.kind).toBe('eyeSpiral');

    const plain = setup(resolveConfig('balanced', { behavior: { emotes: { manga: false } } }));
    plain.send({ type: 'flick' });
    expect(plain.run(800).eyeGlyph).toBeNull();
  });

  it('gets annoyed when tools fail twice in a row', () => {
    const scene = setup();
    const kinds = new Set<string>();
    for (const id of ['a', 'b']) {
      scene.send({ type: 'tool_start', id, kind: 'shell' });
      scene.run(700);
      scene.send({ type: 'tool_end', id, ok: false });
      scene.run(900, (frame) => frame.emotes.forEach((emote) => kinds.add(emote.kind)));
    }
    expect(kinds.has('anger')).toBe(true);
  });

  it('wears a bandage for a while after a failed turn', () => {
    const scene = setup();
    scene.send({ type: 'turn_failed' });
    expect(scene.run(4_000).worn.map((sprite) => sprite.kind)).toContain('bandage');
    scene.send({ type: 'turn_done' });
    expect(scene.run(2_000).worn.map((sprite) => sprite.kind)).not.toContain('bandage');
  });

  it('claps on done, with hands that go away again', () => {
    const scene = setup();
    scene.send({ type: 'turn_done' });
    let hands = 0;
    scene.run(700, (frame) => {
      hands = Math.max(hands, frame.held.filter((sprite) => sprite.kind === 'hand').length);
    });
    expect(hands).toBe(2);
    expect(scene.run(3_000).held).toHaveLength(0);
  });

  it('powers up: aura, power tone, and back again', () => {
    const scene = setup();
    scene.send({ type: 'thinking_start' });
    expect(scene.run(500).aura.opacity).toBe(0);
    scene.send({ type: 'power_up' });
    const kinds = new Set<string>();
    const seen = { arcs: 0, flash: 0, lettering: new Set<string>() };
    const frame = scene.run(3_000, (f) => {
      seen.arcs = Math.max(seen.arcs, f.arcs.length);
      seen.flash = Math.max(seen.flash, f.flash);
      for (const emote of f.emotes) {
        kinds.add(emote.kind);
        if (emote.kind === 'sfx' && emote.text) seen.lettering.add(emote.text);
      }
    });
    expect(frame.tone).toBe('power');
    expect(frame.aura.opacity).toBeGreaterThan(0.9);
    expect(frame.aura.outer.length).toBeGreaterThan(50);
    expect(frame.aura.mid.length).toBeGreaterThan(50);
    expect(kinds.has('ember')).toBe(true);
    expect(kinds.has('rock')).toBe(true);
    expect(kinds.has('streak')).toBe(true);
    // Lightning, an impact frame at the burst, and the lettering.
    expect(seen.arcs).toBeGreaterThan(0);
    expect(seen.flash).toBeGreaterThan(0.9);
    expect([...seen.lettering]).toEqual(expect.arrayContaining(['ゴゴゴゴ', 'ドンッ']));
    scene.send({ type: 'power_down' });
    const after = scene.run(4_000);
    expect(after.tone).toBe('normal');
    expect(after.aura.opacity).toBeLessThan(0.05);
  });

  it('charges before it bursts: no full aura in the first half second', () => {
    const scene = setup();
    scene.send({ type: 'power_up' });
    const charging = scene.run(500);
    expect(charging.aura.opacity).toBeLessThan(0.7);
    expect(charging.bodySy).toBeLessThan(0.97);
    expect(scene.run(2_000).aura.opacity).toBeGreaterThan(0.95);
  });

  it('leaves no lettering when sound effects are off', () => {
    const scene = setup(resolveConfig('balanced', { behavior: { emotes: { sfx: false } } }));
    scene.send({ type: 'power_up' });
    scene.send({ type: 'celebrate' });
    scene.run(4_000, (frame) => {
      expect(frame.emotes.filter((emote) => emote.kind === 'sfx')).toHaveLength(0);
    });
  });

  it('celebrates with a leap, a sunburst, lettering and a long tail of confetti', () => {
    const scene = setup();
    scene.send({ type: 'celebrate' });
    const seen = { height: 0, sunburst: false, focus: false, text: '', confetti: 0, streamers: 0, flash: 0 };
    scene.run(2_900, (frame) => {
      seen.height = Math.max(seen.height, -frame.bodyY);
      seen.flash = Math.max(seen.flash, frame.flash);
      for (const sprite of frame.backdrop) {
        if (sprite.kind === 'sunburst') seen.sunburst = true;
        if (sprite.kind === 'focusA' || sprite.kind === 'focusB') seen.focus = true;
      }
      let confetti = 0;
      let streamers = 0;
      for (const emote of frame.emotes) {
        if (emote.kind === 'sfx' && emote.text) seen.text = emote.text;
        if (emote.kind.startsWith('confetti')) confetti++;
        if (emote.kind.startsWith('streamer')) streamers++;
      }
      seen.confetti = Math.max(seen.confetti, confetti);
      seen.streamers = Math.max(seen.streamers, streamers);
    });
    expect(seen.height).toBeGreaterThan(18);
    expect(seen.sunburst).toBe(true);
    expect(seen.focus).toBe(true);
    expect(seen.text).toBe('やったー');
    expect(seen.confetti).toBeGreaterThan(18);
    expect(seen.streamers).toBeGreaterThan(3);
    expect(seen.flash).toBeGreaterThan(0.5);
    expect(scene.engine.getSnapshot().reaction).toBe('celebrate');
  });

  it('weeps, sends its soul up and letters its despair on a failed turn', () => {
    const scene = setup();
    scene.send({ type: 'turn_failed' });
    const kinds = new Set<string>();
    let text = '';
    scene.run(1_700, (frame) => {
      for (const emote of frame.emotes) {
        kinds.add(emote.kind);
        if (emote.kind === 'sfx' && emote.text) text = emote.text;
      }
    });
    expect(kinds.has('tears')).toBe(true);
    expect(kinds.has('soul')).toBe(true);
    expect(kinds.has('gloom')).toBe(true);
    expect(text).toBe('ガーン');
  });

  it('shows a thought bubble while thinking, and none in the calm personality', () => {
    const thinking = setup();
    thinking.send({ type: 'thinking_start' });
    expect(thinking.run(1_500).emotes.map((emote) => emote.kind)).toContain('cloud');

    const calm = setup(resolveConfig('calm'));
    calm.send({ type: 'thinking_start' });
    expect(calm.run(1_500).emotes.map((emote) => emote.kind)).not.toContain('cloud');
  });

  it('looms one eye large through the magnifier', () => {
    const scene = setup();
    scene.send({ type: 'tool_start', id: 'a', kind: 'search' });
    const frame = scene.run(1_500);
    expect(frame.eyes[1].width).toBeGreaterThan(frame.eyes[0].width * 1.2);
  });

  it('puts glints in anime eyes and none in glow eyes', () => {
    const anime = setup().run(400);
    expect(anime.eyeShine).toHaveLength(4);
    expect(anime.eyeShine[0]?.r ?? 0).toBeGreaterThan(0.5);
    const glow = setup(resolveConfig('balanced', { look: { eyeStyle: 'glow' } })).run(400);
    expect(glow.eyeShine).toHaveLength(0);
  });

  it('ignores power-up when that is switched off', () => {
    const scene = setup(resolveConfig('balanced', { behavior: { powerUp: false } }));
    scene.send({ type: 'power_up' });
    const frame = scene.run(2_000);
    expect(frame.aura.opacity).toBe(0);
    expect(frame.tone).toBe('normal');
  });

  it('keeps attention amber even while powered up', () => {
    const scene = setup();
    scene.send({ type: 'power_up' });
    scene.send({ type: 'needs_input' });
    expect(scene.run(2_000).tone).toBe('attention');
  });

  it('shows feet in the air and a squash on landing', () => {
    const scene = setup();
    scene.animator.inputs.world = { mode: 'airborne', vx: 0, vy: 900, facing: 1 };
    const flying = scene.run(400);
    expect(flying.held.filter((sprite) => sprite.kind === 'foot')).toHaveLength(2);
    expect(flying.mouth.opacity).toBeGreaterThan(0.5);

    scene.animator.inputs.world = { mode: 'perched', vx: 0, vy: 0, facing: 1 };
    scene.animator.land(1);
    let squashed = 1;
    const dust = new Set<string>();
    scene.run(300, (frame) => {
      squashed = Math.min(squashed, frame.bodySy);
      frame.emotes.forEach((emote) => dust.add(emote.kind));
    });
    expect(squashed).toBeLessThan(0.9);
    expect(dust.has('dust')).toBe(true);
    expect(scene.run(1_500).held).toHaveLength(0);
  });

  it('asks to stroll when idle on a perch, and never when roaming is off', () => {
    const wander = (roam: number) => {
      const scene = setup(resolveConfig('balanced', { behavior: { roam } }));
      scene.animator.inputs.world = { mode: 'perched', vx: 0, vy: 0, facing: 1 };
      let strolls = 0;
      // Keep it awake: this is about wandering, not sleeping.
      for (let i = 0; i < 40; i++) {
        scene.send({ type: 'user_active' });
        scene.run(1_000, (frame) => {
          if (frame.stroll !== null) strolls++;
        });
      }
      return strolls;
    };
    expect(wander(3)).toBeGreaterThan(0);
    expect(wander(0)).toBe(0);
  });

  it('glances at something that appears, then looks away again', () => {
    const scene = setup(resolveConfig('balanced', { behavior: { fidgets: 0, saccades: false } }));
    scene.run(500);
    const before = scene.frame().eyeCenters[0].x;
    scene.animator.noticeAt(300, 0);
    let furthest = before;
    scene.run(600, (frame) => {
      furthest = Math.max(furthest, frame.eyeCenters[0].x);
    });
    expect(furthest).toBeGreaterThan(before + 3);
  });

  it('does not fidget or throw hearts in the calm personality', () => {
    const scene = setup(resolveConfig('calm'));
    scene.send({ type: 'pet' });
    scene.run(1_500, (frame) => {
      expect(frame.emotes.filter((emote) => emote.kind === 'heart')).toHaveLength(0);
    });
  });

  it('draws finite frames from a configuration with negative sizes and an absurd blink rate', () => {
    const config = resolveConfig('balanced', {
      look: { eyeWidth: -3, propScale: -1 },
      behavior: { motion: -1, blinkRate: 1e9 },
    });
    const clean = sanitizeConfig(config);
    expect(clean.look.eyeWidth).toBe(CONFIG_RANGES.look.eyeWidth[0]);
    expect(clean.look.propScale).toBe(CONFIG_RANGES.look.propScale[0]);
    expect(clean.behavior.motion).toBe(CONFIG_RANGES.behavior.motion[0]);
    expect(clean.behavior.blinkRate).toBe(CONFIG_RANGES.behavior.blinkRate[1]);

    const scene = setup(config);
    scene.send({ type: 'tool_start', id: 'a', kind: 'read' });
    scene.run(5_000, (frame) => {
      assertDrawable(frame);
      expect([frame.bodyX, frame.bodyY, frame.bodyRot, frame.bodySx, frame.bodySy].every(Number.isFinite)).toBe(true);
      for (const eye of frame.eyes) expect(Number.isFinite(eye.width)).toBe(true);
    });
  });

  it('keeps every slider in the settings panel inside the range the animator accepts', () => {
    const groups: Record<string, Record<string, readonly [number, number]>> = CONFIG_RANGES;
    let checked = 0;
    for (const control of FINE_CONTROLS) {
      const match = /^fine\.(look|behavior)\.(\w+)$/.exec(control.id);
      if (control.kind !== 'range' || !match) continue;
      const range = groups[match[1] ?? '']?.[match[2] ?? ''];
      expect(range, control.id).toBeDefined();
      if (!range) continue;
      // The slider's limits are in the shown unit; the stored value is that times the scale.
      expect(control.min * control.scale, control.id).toBeGreaterThanOrEqual(range[0]);
      expect(control.max * control.scale, control.id).toBeLessThanOrEqual(range[1]);
      checked++;
    }
    expect(checked).toBeGreaterThan(15);
  });

  it('passes the defaults and every personality through the sanitiser unchanged', () => {
    expect(sanitizeConfig(DEFAULT_CONFIG)).toBe(DEFAULT_CONFIG);
    for (const name of Object.keys(PERSONALITIES) as PersonalityName[]) {
      const config = resolveConfig(name);
      expect(sanitizeConfig(config), name).toBe(config);
    }
  });

  it('falls back to the default for a shape, eye style or wearable it does not know', () => {
    const clean = sanitizeConfig(
      resolveConfig('balanced', {
        look: { shading: 'neon' as never, eyeStyle: 'laser' as never, wearable: 'lasers' as never },
      }),
    );
    expect(clean.look.shading).toBe(DEFAULT_CONFIG.look.shading);
    expect(clean.look.eyeStyle).toBe(DEFAULT_CONFIG.look.eyeStyle);
    expect(clean.look.wearable).toBe(DEFAULT_CONFIG.look.wearable);
  });
});

describe('the soft body', () => {
  /** Idle with no fidgets: the silhouette only changes when the jelly or a landing moves it. */
  const quiet = (jelly: number) => resolveConfig('balanced', { behavior: { fidgets: 0, jelly } });

  /**
   * Two animators on the same clock and random source: one with the jelly as
   * given, one with it off. The silhouette cache is the same in both, so once
   * the jelly is at rest the two must draw the same outline.
   */
  function twins(jelly: number, still = false) {
    return { soft: setup(quiet(jelly), still), hard: setup(quiet(0), still) };
  }

  it('flattens where it lands, wobbles back, and is at rest again on the normal outline', () => {
    const { soft, hard } = twins(1);
    soft.run(300);
    hard.run(300);
    soft.animator.land(1);
    hard.animator.land(1);
    let moved = false;
    for (let k = 0; k < 6; k++) {
      soft.run(16);
      hard.run(16);
      moved = moved || soft.frame().bodyPath !== hard.frame().bodyPath;
    }
    expect(moved).toBe(true);
    soft.run(3_000);
    hard.run(3_000);
    expect(soft.frame().bodyPath).toBe(hard.frame().bodyPath);
  });

  it('is at rest after a landing once it has settled, and not straight after', () => {
    const s = setup(quiet(1));
    s.run(300);
    s.animator.land(1);
    s.run(16);
    expect(s.animator.atRest).toBe(false);
    let rested = false;
    for (let k = 0; k < 220; k++) {
      s.run(16);
      rested = rested || s.animator.atRest;
    }
    expect(rested).toBe(true);
  });

  it('dents when poked, and draws the normal outline again once it has settled', () => {
    const { soft, hard } = twins(1);
    soft.run(300);
    hard.run(300);
    soft.send({ type: 'poke', dir: 1 });
    hard.send({ type: 'poke', dir: 1 });
    let dented = false;
    for (let k = 0; k < 8; k++) {
      soft.run(16);
      hard.run(16);
      dented = dented || soft.frame().bodyPath !== hard.frame().bodyPath;
    }
    expect(dented).toBe(true);
    soft.run(3_000);
    hard.run(3_000);
    expect(soft.frame().bodyPath).toBe(hard.frame().bodyPath);
  });

  it('stretches while thrown, and settles once the throw is over', () => {
    const { soft, hard } = twins(1);
    soft.run(300);
    hard.run(300);
    const flying = { mode: 'airborne', vx: 800, vy: 0, facing: 1 } as const;
    soft.animator.inputs.world = flying;
    hard.animator.inputs.world = flying;
    soft.run(400);
    hard.run(400);
    expect(soft.frame().bodyPath).not.toBe(hard.frame().bodyPath);
    const perched = { mode: 'perched', vx: 0, vy: 0, facing: 1 } as const;
    soft.animator.inputs.world = perched;
    hard.animator.inputs.world = perched;
    soft.run(3_000);
    hard.run(3_000);
    expect(soft.frame().bodyPath).toBe(hard.frame().bodyPath);
  });

  it('draws the silhouette, never the ring, with the jelly off or with reduced motion', () => {
    for (const [jelly, still] of [
      [0, false],
      [1, true],
    ] as const) {
      const { soft, hard } = twins(jelly, still);
      for (const s of [soft, hard]) {
        s.animator.land(1);
        s.send({ type: 'poke', dir: -1 });
        s.send({ type: 'pet' });
        s.send({ type: 'celebrate' });
      }
      soft.run(3_000, (frame) => {
        assertDrawable(frame);
        // Four curves is the silhouette; the ring draws sixteen.
        expect(frame.bodyPath.split('C').length - 1).toBe(4);
      });
      hard.run(3_000);
      expect(soft.frame().bodyPath).toBe(hard.frame().bodyPath);
    }
  });
});

describe('the cloth the look wears', () => {
  /** Idle with no fidgets, wearing one kind of cloth. */
  const wearing = (trailing: TrailingName, still = false) => setup(resolveConfig('balanced', { behavior: { fidgets: 0 }, look: { trailing } }), still);
  const shown = (frame: Frame) => frame.trails.filter((trail) => trail.shown).map((trail) => trail.d);

  it('draws nothing when the look wears no cloth', () => {
    const s = setup();
    expect(s.frame().trails).toHaveLength(0);
    s.run(500);
    expect(s.frame().trails).toHaveLength(0);
  });

  it('draws a scarf in front of the body, and it swings when the body lands', () => {
    const s = wearing('scarf');
    s.run(1_000);
    const front = s.frame().trails.filter((trail) => trail.shown && trail.layer === 'front');
    expect(front.length).toBeGreaterThan(0);
    const before = shown(s.frame());
    s.animator.land(1);
    s.run(300);
    expect(shown(s.frame())).not.toEqual(before);
  });

  it('with reduced motion, hangs at rest and never changes', () => {
    const s = wearing('scarf', true);
    s.run(200);
    const rest = shown(s.frame());
    expect(rest.length).toBeGreaterThan(0);
    s.animator.land(1);
    s.run(1_000);
    expect(shown(s.frame())).toEqual(rest);
  });

  it('is at rest again once the cloth has settled after a landing', () => {
    const s = wearing('scarf');
    s.run(300);
    s.animator.land(1);
    s.run(16);
    expect(s.animator.atRest).toBe(false);
    let rested = false;
    for (let k = 0; k < 900; k++) {
      s.run(16);
      rested = rested || s.animator.atRest;
    }
    expect(rested).toBe(true);
  });
});
