/**
 * A renderer draws only so many electrons. Ones that have finished and are
 * fading out must never push ones that have just begun out of the frame.
 */
import { describe, expect, it } from 'vitest';
import { Animator, MAX_SUBAGENT_ELECTRONS, MAX_TOOL_ELECTRONS, type Frame } from './animator';
import { resolveConfig } from './config';
import { AvatarEngine } from './engine';
import type { AvatarEvent } from './events';

function scene() {
  let t = 1_000;
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const engine = new AvatarEngine({
    now: () => t,
    sleepAfterMs: 36_000_000,
    wallClock: () => new Date(2026, 0, 15, 14, 0),
    life: { greeted: '2026-01-15' },
  });
  const config = resolveConfig('balanced', { behavior: { fidgets: 0, roam: 0, saccades: false, pastimes: false } });
  const animator = new Animator({ config, random });
  animator.step(engine);
  return {
    engine,
    send: (event: AvatarEvent) => engine.send(event),
    frames(count: number, each?: (frame: Frame) => void): void {
      for (let i = 0; i < count; i++) {
        t += 16;
        const frame = animator.step(engine);
        each?.(frame);
      }
    },
    now: () => t,
  };
}

describe('electrons in a frame', () => {
  it('shows every new tool call at once when a burst begins as the last one fades', () => {
    const s = scene();
    for (let i = 0; i < MAX_TOOL_ELECTRONS; i++) s.send({ type: 'tool_start', id: `a${i}`, kind: 'shell' });
    s.frames(30);
    // They fail, so their electrons can be told from the next ones in a frame.
    for (let i = 0; i < MAX_TOOL_ELECTRONS; i++) s.send({ type: 'tool_end', id: `a${i}`, ok: false });
    // Until the engine has let the finished calls go: their electrons are still fading.
    for (let guard = 0; s.engine.read(s.now()).tools.length > 0 && guard < 200; guard++) s.frames(1);
    for (let i = 0; i < MAX_TOOL_ELECTRONS; i++) s.send({ type: 'tool_start', id: `b${i}`, kind: 'read' });
    let most = 0;
    let fewestNew = Infinity;
    s.frames(30, (frame) => {
      most = Math.max(most, frame.tools.length);
      // The new ones are all in the frame from the first, not kept out by the fading ones.
      fewestNew = Math.min(fewestNew, frame.tools.filter((dot) => !dot.failed).length);
    });
    expect(most).toBeLessThanOrEqual(MAX_TOOL_ELECTRONS);
    expect(fewestNew).toBe(MAX_TOOL_ELECTRONS);
  });

  it('never holds more subagents than a renderer draws', () => {
    const s = scene();
    for (let i = 0; i < MAX_SUBAGENT_ELECTRONS; i++) s.send({ type: 'subagent_start', id: `s${i}` });
    s.frames(30);
    for (let i = 0; i < MAX_SUBAGENT_ELECTRONS; i++) s.send({ type: 'subagent_end', id: `s${i}` });
    for (let guard = 0; s.engine.read(s.now()).subagents.length > 0 && guard < 200; guard++) s.frames(1);
    for (let i = 0; i < MAX_SUBAGENT_ELECTRONS; i++) s.send({ type: 'subagent_start', id: `t${i}` });
    let most = 0;
    s.frames(30, (frame) => {
      most = Math.max(most, frame.subagents.length);
    });
    expect(most).toBeLessThanOrEqual(MAX_SUBAGENT_ELECTRONS);
  });

  it('still lets a finished one fade out while there is room for it', () => {
    const s = scene();
    s.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    s.send({ type: 'tool_start', id: 'b', kind: 'read' });
    s.frames(60);
    s.send({ type: 'tool_end', id: 'a' });
    for (let guard = 0; s.engine.read(s.now()).tools.length > 1 && guard < 200; guard++) s.frames(1);
    let seen = 0;
    s.frames(3, (frame) => {
      seen = Math.max(seen, frame.tools.length);
    });
    expect(seen).toBe(2);
  });
});
