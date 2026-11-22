/**
 * How to prove a bridge is right without a browser: drive the engine with a
 * fake harness and a fake clock, and assert on what it would show.
 *
 * Copy this next to your own bridge and replace the fake harness with a
 * recording of your real events.
 */
import { describe, expect, it, vi } from 'vitest';
import { AvatarEngine, describeSnapshot } from '../src/core';
import { TOOLS, connectAvatar, type Harness, type HarnessEvents } from './bridge';

type Handlers = { [K in keyof HarnessEvents]?: ((payload: HarnessEvents[K]) => void)[] };

function setup() {
  let now = 0;
  const handlers: Handlers = {};
  const harness: Harness = {
    on(event, handler) {
      const list = (handlers[event] ??= []) as ((payload: never) => void)[];
      list.push(handler as (payload: never) => void);
      return () => {
        list.splice(list.indexOf(handler as (payload: never) => void), 1);
      };
    },
  };
  const avatar = new AvatarEngine({ now: () => now });
  const disconnect = connectAvatar(harness, avatar);
  return {
    avatar,
    disconnect,
    emit<K extends keyof HarnessEvents>(event: K, ...payload: HarnessEvents[K] extends void ? [] : [HarnessEvents[K]]) {
      for (const handler of handlers[event] ?? []) (handler as (p: unknown) => void)(payload[0]);
    },
    /** Let time pass. The avatar's renderer normally does the ticking. */
    wait(ms: number) {
      now += ms;
      avatar.tick();
    },
    shows: () => avatar.getSnapshot().state,
    says: () => describeSnapshot(avatar.getSnapshot()),
  };
}

describe('the example bridge', () => {
  it('follows a whole turn', () => {
    const h = setup();
    h.emit('composer:keystroke');
    expect(h.shows()).toBe('watching');

    h.emit('turn:start');
    expect(h.shows()).toBe('thinking');

    h.emit('tool:start', { id: '1', name: 'read_file' });
    expect(h.shows()).toBe('working');
    expect(h.avatar.read().toolKind).toBe('read');
    h.wait(1_000);
    h.emit('tool:end', { id: '1', name: 'read_file', ok: true });

    h.emit('approval:request', { id: 'a', kind: 'permission' });
    expect(h.shows()).toBe('needs_input');
    expect(h.says()).toBe('waiting for your approval');
    h.emit('approval:resolve', { id: 'a' });

    h.emit('model:text', { phase: 'start' });
    h.wait(500);
    expect(h.shows()).toBe('streaming');
    h.emit('model:text', { phase: 'end' });

    h.emit('turn:end', { outcome: 'ok' });
    expect(h.avatar.getSnapshot().reaction).toBe('done');
    h.wait(2_000);
    expect(h.shows()).toBe('idle');
  });

  it('never leaves it looking busy after a turn ends, however it ends', () => {
    for (const outcome of ['ok', 'error', 'cancelled'] as const) {
      const h = setup();
      h.emit('turn:start');
      h.emit('model:thinking', { active: true });
      h.emit('tool:start', { id: '1', name: 'run_command' });
      h.emit('approval:request', { id: 'a', kind: 'permission' });
      h.emit('turn:end', { outcome });
      h.wait(3_000);
      expect(h.shows()).toBe('idle');
      expect(h.avatar.getSnapshot().toolCount).toBe(0);
    }
  });

  it('is neither pleased nor crushed when the user cancels', () => {
    const h = setup();
    h.emit('turn:start');
    h.emit('turn:end', { outcome: 'cancelled' });
    expect(h.avatar.getSnapshot().reaction).not.toBe('done');
    expect(h.avatar.getSnapshot().reaction).not.toBe('failed');
  });

  it('stays blocked while any approval is outstanding', () => {
    const h = setup();
    h.emit('turn:start');
    h.emit('approval:request', { id: 'a', kind: 'permission' });
    h.emit('approval:request', { id: 'b', kind: 'question' });
    h.emit('approval:resolve', { id: 'a' });
    expect(h.shows()).toBe('needs_input');
    h.emit('approval:resolve', { id: 'b' });
    h.wait(500);
    expect(h.shows()).toBe('thinking');
  });

  it('stays lively while output arrives, and goes quiet when it stops', () => {
    const h = setup();
    h.emit('tool:start', { id: '1', name: 'run_command' });
    for (let i = 0; i < 20; i++) {
      h.wait(300);
      h.emit('tool:output', { id: '1', name: 'run_command' });
    }
    expect(h.avatar.read().energy).toBeGreaterThan(0.5);
    h.wait(30_000);
    expect(h.avatar.read().energy).toBeLessThan(0.05);
    // Still honestly working: the tool has not ended.
    expect(h.shows()).toBe('working');
  });

  it('shows tools as declared, guesses nothing, and forgives failures declared ordinary', () => {
    expect(TOOLS.look('apply_patch').kind).toBe('edit');
    expect(TOOLS.look('fetch_url').kind).toBe('web');
    // Its name looks like a search tool; it was not declared, so it is not treated as one.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(TOOLS.look('some_new_search_tool')).toMatchObject({ kind: 'other', declared: false });
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();

    const h = setup();
    h.emit('turn:start');
    h.wait(1_000);
    h.emit('tool:start', { id: '1', name: 'grep' });
    h.emit('tool:end', { id: '1', name: 'grep', ok: false });
    expect(h.avatar.getSnapshot().reaction).not.toBe('tool_failed');
    h.emit('tool:start', { id: '2', name: 'run_command' });
    h.emit('tool:end', { id: '2', name: 'run_command', ok: false });
    expect(h.avatar.getSnapshot().reaction).toBe('tool_failed');
  });

  it('stops listening once disconnected', () => {
    const h = setup();
    h.disconnect();
    h.emit('turn:start');
    expect(h.shows()).toBe('idle');
  });
});
