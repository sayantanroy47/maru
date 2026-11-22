import { describe, expect, it } from 'vitest';
import { Animator, type Frame } from './animator';
import { resolveConfig, type AvatarConfig } from './config';
import { AvatarEngine, guessToolKind } from './engine';
import { EMOTIONS, type AvatarEvent } from './events';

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
  return {
    engine,
    send: (event: AvatarEvent) => engine.send(event),
    run(ms: number, each?: (frame: Frame, previous: Frame) => void) {
      for (let elapsed = 0; elapsed < ms; elapsed += 16) {
        t += 16;
        const previous = frame;
        frame = animator.step(engine);
        each?.(frame, previous);
      }
      return frame;
    },
  };
}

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

const hands = (frame: Frame) => frame.held.filter((sprite) => sprite.kind === 'hand');

describe('feelings on demand', () => {
  for (const emotion of EMOTIONS) {
    it(`acts out ${emotion} and then lets go of it`, () => {
      const scene = setup();
      scene.send({ type: 'express', emotion });
      expect(scene.engine.read().emotion).toBe(emotion);
      scene.run(2_800, (frame) => assertDrawable(frame));
      expect(scene.engine.getSnapshot().reaction).toBeNull();
      expect(scene.engine.read().emotion).toBeNull();
    });
  }

  it('can be held for as long as the harness asks', () => {
    const scene = setup();
    scene.send({ type: 'express', emotion: 'proud', ms: 5_000 });
    scene.run(4_000);
    expect(scene.engine.getSnapshot().reaction).toBe('express');
    scene.run(1_500);
    expect(scene.engine.getSnapshot().reaction).toBeNull();
  });

  it('does not interrupt a failure, which matters more', () => {
    const scene = setup();
    scene.send({ type: 'turn_failed' });
    scene.send({ type: 'express', emotion: 'joy' });
    expect(scene.engine.getSnapshot().reaction).toBe('failed');
    expect(scene.engine.read().emotion).toBeNull();
  });

  it('weeps for cry, hearts for love, letters each feeling', () => {
    const marks = (emotion: (typeof EMOTIONS)[number]) => {
      const scene = setup();
      scene.send({ type: 'express', emotion });
      const kinds = new Set<string>();
      const texts = new Set<string>();
      let glyph: string | null = null;
      scene.run(1_500, (frame) => {
        if (frame.eyeGlyph) glyph = frame.eyeGlyph.kind;
        for (const emote of frame.emotes) {
          kinds.add(emote.kind);
          if (emote.text) texts.add(emote.text);
        }
      });
      return { kinds, texts, glyph };
    };
    expect(marks('cry').kinds.has('tears')).toBe(true);
    expect(marks('love').kinds.has('heart')).toBe(true);
    expect(marks('love').glyph).toBe('eyeHeart');
    expect(marks('angry').kinds.has('anger')).toBe(true);
    expect([...marks('joy').texts]).toContain('わーい');
  });
});

describe('transitions', () => {
  it('moves its hands from one job to the next instead of jumping', () => {
    const scene = setup();
    scene.send({ type: 'tool_start', id: 'a', kind: 'read' });
    scene.run(1_500);
    // From a book in both hands, to a pencil in one, to clapping.
    let worst = 0;
    const watch = (frame: Frame, previous: Frame) => {
      const now = hands(frame);
      const before = hands(previous);
      // Compare the right hand, which is busy throughout.
      const a = now[now.length - 1];
      const b = before[before.length - 1];
      if (a && b && now.length === before.length) worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y));
    };
    scene.send({ type: 'tool_end', id: 'a' });
    scene.send({ type: 'tool_start', id: 'b', kind: 'edit' });
    scene.run(1_500, watch);
    scene.send({ type: 'tool_end', id: 'b' });
    scene.send({ type: 'turn_done' });
    scene.run(400, watch);
    // A jump between layouts would be 20 units or more in a single frame.
    expect(worst).toBeLessThan(7);
  });

  it('does not get a prop out for a tool that is over in a blink', () => {
    const scene = setup();
    scene.send({ type: 'thinking_start' });
    let props = 0;
    for (let i = 0; i < 6; i++) {
      scene.send({ type: 'tool_start', id: `blip-${i}`, kind: 'read' });
      scene.run(48, (frame) => {
        props = Math.max(props, frame.held.filter((sprite) => sprite.kind === 'book').length);
      });
      scene.send({ type: 'tool_end', id: `blip-${i}` });
      scene.run(96, (frame) => {
        props = Math.max(props, frame.held.filter((sprite) => sprite.kind === 'book').length);
      });
    }
    expect(props).toBe(0);
  });

  it('keeps the prop in hand across the short gap between two calls', () => {
    const scene = setup();
    scene.send({ type: 'tool_start', id: 'a', kind: 'edit' });
    scene.run(1_200);
    scene.send({ type: 'tool_end', id: 'a' });
    let smallest = 1;
    scene.run(300, (frame) => {
      const pencil = frame.held.find((sprite) => sprite.kind === 'pencil');
      smallest = Math.min(smallest, pencil ? pencil.scale : 0);
    });
    scene.send({ type: 'tool_start', id: 'b', kind: 'edit' });
    scene.run(300, (frame) => {
      const pencil = frame.held.find((sprite) => sprite.kind === 'pencil');
      smallest = Math.min(smallest, pencil ? pencil.scale : 0);
    });
    // It never put the pencil away.
    expect(smallest).toBeGreaterThan(0.6);
  });

  it('holds off the thought bubble for a think that is only a blip', () => {
    const scene = setup();
    scene.send({ type: 'thinking_start' });
    expect(scene.run(300).emotes.map((emote) => emote.kind)).not.toContain('cloud');
    expect(scene.run(1_200).emotes.map((emote) => emote.kind)).toContain('cloud');
  });

  it('eases the face slowly at low snap and quickly at high snap', () => {
    const widthAfter = (snap: number, ms: number) => {
      const scene = setup(resolveConfig('balanced', { behavior: { snap, fidgets: 0 } }));
      scene.run(600);
      scene.send({ type: 'needs_input' });
      return scene.run(ms).eyes[1].width;
    };
    // Big round eyes are much thicker than resting ones; how far along after 120 ms?
    const eased = widthAfter(0, 120);
    const snappy = widthAfter(1, 120);
    const settled = widthAfter(0.5, 2_000);
    expect(snappy).toBeGreaterThan(eased * 1.08);
    expect(eased).toBeLessThan(settled);
  });

  it('never overshoots the face at snap 0', () => {
    const scene = setup(resolveConfig('balanced', { behavior: { snap: 0, fidgets: 0, blinkRate: 0.01 } }));
    scene.run(600);
    scene.send({ type: 'needs_input' });
    let peak = 0;
    scene.run(2_500, (frame) => {
      peak = Math.max(peak, frame.eyes[1].width);
    });
    const settled = scene.run(500).eyes[1].width;
    expect(peak).toBeLessThanOrEqual(settled * 1.01);
  });

  it('changes the mouth shape without a jump as a grin comes and goes', () => {
    const scene = setup();
    scene.send({ type: 'express', emotion: 'joy' });
    // The path keeps one structure throughout, and every number in it moves a little at a time.
    const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    let worst = 0;
    scene.run(2_200, (frame, previous) => {
      const now = numbers(frame.mouth.d);
      const before = numbers(previous.mouth.d);
      expect(now.length).toBe(before.length);
      now.forEach((value, index) => {
        worst = Math.max(worst, Math.abs(value - (before[index] ?? value)));
      });
    });
    // A switch between two different shapes would move a radius by several units at once.
    expect(worst).toBeLessThan(1.5);
  });
});

describe('boredom', () => {
  // Bored shows as a heavy upper lid. Thinking has none of its own, so any lid is boredom.
  const bored = (frame: Frame) => frame.lidY > -100;
  // Its inner life is switched off here: tiredness also weighs on the lids, and this is about boredom alone.
  const config = resolveConfig('balanced', { behavior: { boredAfterMs: 10_000, fidgets: 0, life: false } });

  /** Run for `ms`, sending a sign of life every `everyMs`. */
  const runBusy = (scene: ReturnType<typeof setup>, ms: number, everyMs: number) => {
    let sinceBeat = 0;
    let everBored = false;
    const last = scene.run(ms, (frame) => {
      sinceBeat += 16;
      if (sinceBeat >= everyMs) {
        sinceBeat = 0;
        scene.send({ type: 'activity' });
      }
      if (bored(frame)) everBored = true;
    });
    return { last, everBored };
  };

  it('sets in when the agent is busy but nothing arrives', () => {
    const scene = setup(config);
    scene.send({ type: 'thinking_start' });
    expect(bored(scene.run(8_000))).toBe(false);
    expect(bored(scene.run(32_000))).toBe(true);
  });

  it('never sets in on a long run that stays busy', () => {
    const scene = setup(config);
    scene.send({ type: 'thinking_start' });
    // Ten minutes, sixty times the threshold, with events arriving throughout.
    expect(runBusy(scene, 600_000, 300).everBored).toBe(false);
  });

  it('is held off by even an occasional sign of life', () => {
    const scene = setup(config);
    scene.send({ type: 'thinking_start' });
    expect(runBusy(scene, 300_000, 15_000).everBored).toBe(false);
  });

  it('lifts again once things start arriving', () => {
    const scene = setup(config);
    scene.send({ type: 'thinking_start' });
    expect(bored(scene.run(40_000))).toBe(true);
    expect(bored(runBusy(scene, 15_000, 300).last)).toBe(false);
  });

  it('does not count time spent waiting on the user', () => {
    const scene = setup(config);
    scene.send({ type: 'thinking_start' });
    scene.send({ type: 'needs_input' });
    scene.run(120_000);
    scene.send({ type: 'input_resolved' });
    expect(bored(scene.run(2_000))).toBe(false);
  });

  it('can be switched off', () => {
    const scene = setup(resolveConfig('balanced', { behavior: { boredAfterMs: 10_000, fidgets: 0, boredom: false } }));
    scene.send({ type: 'thinking_start' });
    expect(bored(scene.run(60_000))).toBe(false);
  });
});

describe('power-up intensity', () => {
  /** Run for `ms` and report what the powered form threw off. */
  const watch = (scene: ReturnType<typeof setup>, ms: number) => {
    const seen = { arcs: 0, kinds: new Set<string>() };
    const last = scene.run(ms, (frame) => {
      seen.arcs = Math.max(seen.arcs, frame.arcs.length);
      frame.emotes.forEach((emote) => seen.kinds.add(emote.kind));
    });
    return { last, ...seen };
  };

  it('blazes while the agent works', () => {
    const scene = setup();
    scene.send({ type: 'thinking_start' });
    scene.send({ type: 'power_up' });
    scene.run(4_000);
    const { last, arcs, kinds } = watch(scene, 3_000);
    expect(last.tone).toBe('power');
    expect(last.aura.opacity).toBeGreaterThan(0.95);
    expect(arcs).toBeGreaterThan(0);
    expect(kinds.has('streak')).toBe(true);
    expect(kinds.has('rock')).toBe(true);
  });

  it('settles to a simmer when there is nothing to do: small flames, no lightning', () => {
    const scene = setup();
    scene.send({ type: 'power_up' });
    // The transformation plays in full, then it calms down.
    scene.run(8_000);
    const { last, arcs, kinds } = watch(scene, 4_000);
    expect(last.tone).toBe('normal');
    expect(last.aura.opacity).toBeGreaterThan(0.25);
    expect(last.aura.opacity).toBeLessThan(0.8);
    expect(arcs).toBe(0);
    expect(kinds.has('streak')).toBe(false);
    expect(kinds.has('rock')).toBe(false);
    // Still powered: the mode has not been switched off.
    expect(scene.engine.getSnapshot().powered).toBe(true);
  });

  it('flares back up when work starts, and dies down again after', () => {
    const scene = setup();
    scene.send({ type: 'power_up' });
    scene.run(8_000);
    scene.send({ type: 'message_sent' });
    scene.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    const busy = watch(scene, 3_000);
    expect(busy.last.tone).toBe('power');
    expect(busy.arcs).toBeGreaterThan(0);

    scene.send({ type: 'turn_done' });
    scene.run(6_000);
    const after = watch(scene, 3_000);
    expect(after.last.tone).toBe('normal');
    expect(after.arcs).toBe(0);
  });

  it('goes out while asleep and comes back on waking', () => {
    const scene = setup();
    scene.send({ type: 'power_up' });
    scene.run(8_000);
    scene.send({ type: 'sleep' });
    expect(scene.run(6_000).aura.opacity).toBeLessThan(0.05);
    scene.send({ type: 'user_active' });
    expect(scene.run(4_000).aura.opacity).toBeGreaterThan(0.25);
  });

  it('simmers while waiting on the user, and stays amber', () => {
    const scene = setup();
    scene.send({ type: 'thinking_start' });
    scene.send({ type: 'power_up' });
    scene.run(5_000);
    scene.send({ type: 'needs_input' });
    scene.run(5_000);
    const { last, arcs } = watch(scene, 3_000);
    expect(last.tone).toBe('attention');
    expect(arcs).toBe(0);
  });
});

describe('guessToolKind', () => {
  it('maps common tool names to the kind of work they do', () => {
    expect(guessToolKind('Read')).toBe('read');
    expect(guessToolKind('read_file')).toBe('read');
    expect(guessToolKind('Grep')).toBe('search');
    expect(guessToolKind('glob')).toBe('search');
    expect(guessToolKind('Edit')).toBe('edit');
    expect(guessToolKind('write_file')).toBe('edit');
    expect(guessToolKind('Bash')).toBe('shell');
    expect(guessToolKind('run_tests')).toBe('shell');
    expect(guessToolKind('WebFetch')).toBe('web');
    expect(guessToolKind('web_search')).toBe('web');
    expect(guessToolKind('summon_dragon')).toBe('other');
  });
});
