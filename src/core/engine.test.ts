import { describe, expect, it } from 'vitest';
import { AvatarEngine, describeSnapshot } from './engine';

/** A fixed time of day, and already greeted, so nothing here depends on when the tests run. */
const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

function setup(options: ConstructorParameters<typeof AvatarEngine>[0] = {}) {
  let t = 1_000;
  const engine = new AvatarEngine({ now: () => t, ...AFTERNOON, ...options });
  return {
    engine,
    advance(ms: number) {
      t += ms;
      engine.tick();
    },
    state: () => engine.getSnapshot().state,
    reaction: () => engine.getSnapshot().reaction,
  };
}

describe('AvatarEngine', () => {
  it('starts idle', () => {
    const { state } = setup();
    expect(state()).toBe('idle');
  });

  it('moves through a normal turn', () => {
    const { engine, state, reaction, advance } = setup();
    engine.send({ type: 'message_sent' });
    expect(state()).toBe('thinking');
    expect(reaction()).toBe('ack');

    engine.send({ type: 'tool_start', id: 'a', kind: 'read' });
    expect(state()).toBe('working');

    advance(1_000);
    engine.send({ type: 'tool_end', id: 'a' });
    advance(400);
    expect(state()).toBe('thinking');

    engine.send({ type: 'stream_start' });
    expect(state()).toBe('streaming');

    advance(500);
    engine.send({ type: 'turn_done' });
    expect(reaction()).toBe('done');
    advance(400);
    expect(state()).toBe('idle');
    advance(2_000);
    expect(reaction()).toBeNull();
  });

  it('keeps a 50 ms tool call visible instead of flickering', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'thinking_start' });
    engine.send({ type: 'tool_start', id: 'blip' });
    advance(50);
    engine.send({ type: 'tool_end', id: 'blip' });
    expect(state()).toBe('working');
    expect(engine.read().tools).toHaveLength(1);
    advance(200);
    expect(state()).toBe('working');
    advance(300);
    expect(state()).toBe('thinking');
    expect(engine.read().tools).toHaveLength(0);
  });

  it('lets needs_input override everything, immediately', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    engine.send({ type: 'needs_input', reason: 'approval' });
    expect(state()).toBe('needs_input');
    expect(describeSnapshot(engine.getSnapshot())).toBe('waiting for your approval');

    advance(5_000);
    engine.send({ type: 'input_resolved' });
    advance(400);
    expect(state()).toBe('working');
  });

  it('never shows idle in the middle of a turn', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'thinking_start' });
    advance(1_000);
    engine.send({ type: 'thinking_end' });
    advance(1_000);
    expect(state()).toBe('thinking');
  });

  it('counts parallel tools and reports the newest kind', () => {
    const { engine } = setup();
    engine.send({ type: 'tool_start', id: 'a', kind: 'read' }, 1_000);
    engine.send({ type: 'tool_start', id: 'b', kind: 'shell' }, 1_010);
    expect(engine.getSnapshot().toolCount).toBe(2);
    expect(engine.read(1_020).toolKind).toBe('shell');
    engine.send({ type: 'tool_end', id: 'b' }, 1_030);
    expect(engine.read(1_040).toolKind).toBe('read');
  });

  it('flags a failed tool without failing the turn', () => {
    const { engine, state, reaction, advance } = setup();
    engine.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    advance(600);
    engine.send({ type: 'tool_end', id: 'a', ok: false });
    expect(reaction()).toBe('tool_failed');
    expect(engine.read().tools[0]?.failed).toBe(true);
    advance(1_000);
    expect(reaction()).toBeNull();
    expect(state()).toBe('thinking');
  });

  it('does not let a small reaction replace a failure', () => {
    const { engine, reaction } = setup();
    engine.send({ type: 'turn_failed' });
    engine.send({ type: 'poke' });
    expect(reaction()).toBe('failed');
  });

  it('leaves subagents running after the turn ends', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'subagent_start', id: 's1' });
    advance(500);
    expect(state()).toBe('working');
    engine.send({ type: 'turn_done' });
    advance(400);
    expect(state()).toBe('idle');
    expect(engine.getSnapshot().subagentCount).toBe(1);
    engine.send({ type: 'subagent_end', id: 's1' });
    advance(600);
    expect(engine.getSnapshot().subagentCount).toBe(0);
  });

  it('watches typing, then relaxes', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'user_typing' });
    expect(state()).toBe('watching');
    advance(2_000);
    expect(state()).toBe('idle');
  });

  it('falls asleep when nothing happens and wakes on activity', () => {
    const { engine, state, reaction, advance } = setup({ sleepAfterMs: 10_000 });
    advance(9_000);
    expect(state()).toBe('idle');
    advance(2_000);
    expect(state()).toBe('sleeping');
    engine.send({ type: 'user_active' });
    expect(state()).toBe('sleeping');
    engine.send({ type: 'wake' });
    expect(state()).toBe('idle');
    expect(reaction()).toBe('wake');
  });

  it('sleeps after half an hour by default, and presence keeps it up but does not wake it', () => {
    const { engine, state, advance } = setup();
    advance(29 * 60_000);
    expect(state()).toBe('idle');
    // Someone moving the pointer elsewhere keeps it awake.
    engine.send({ type: 'user_active' });
    advance(29 * 60_000);
    expect(state()).toBe('idle');
    advance(2 * 60_000);
    expect(state()).toBe('sleeping');
    // Once asleep, the same does not disturb it; an agent event does.
    engine.send({ type: 'user_active' });
    advance(1_000);
    expect(state()).toBe('sleeping');
    engine.send({ type: 'message_sent' });
    expect(state()).not.toBe('sleeping');
  });

  it('wakes itself with stir, without counting as anyone about, and stays up after a pastime', () => {
    const { engine, state, advance } = setup({ sleepAfterMs: 10_000 });
    advance(11_000);
    expect(state()).toBe('sleeping');
    const before = engine.read().lastActivityAt;
    engine.stir();
    expect(state()).toBe('idle');
    expect(engine.read().lastActivityAt).toBe(before);
    advance(8_000);
    engine.send({ type: 'pastime_end', name: 'coffee' });
    advance(8_000);
    expect(state()).toBe('idle');
    advance(3_000);
    expect(state()).toBe('sleeping');
    // Never against a sleep request.
    engine.send({ type: 'sleep' });
    engine.stir();
    expect(state()).toBe('sleeping');
  });

  it('wakes when the agent needs the user', () => {
    const { engine, state } = setup();
    engine.send({ type: 'sleep' });
    expect(state()).toBe('sleeping');
    engine.send({ type: 'needs_input', reason: 'question' });
    expect(state()).toBe('needs_input');
  });

  it('gets dizzy after rapid pokes', () => {
    const { engine, reaction, advance } = setup();
    for (let i = 0; i < 3; i++) {
      engine.send({ type: 'poke' });
      advance(200);
    }
    expect(reaction()).toBe('poke');
    engine.send({ type: 'poke' });
    expect(reaction()).toBe('dizzy');
  });

  it('lets activity energy decay so a stall is visible', () => {
    const { engine, advance } = setup();
    engine.send({ type: 'thinking_start' });
    const fresh = engine.read().energy;
    advance(12_000);
    expect(engine.read().energy).toBeLessThan(fresh * 0.1);
    engine.send({ type: 'activity' });
    expect(engine.read().energy).toBeGreaterThan(0.5);
  });

  it('notifies subscribers only when the snapshot changes', () => {
    const { engine, advance } = setup();
    let calls = 0;
    engine.subscribe(() => calls++);
    advance(100);
    advance(100);
    expect(calls).toBe(0);
    engine.send({ type: 'thinking_start' });
    expect(calls).toBe(1);
    engine.send({ type: 'activity' });
    expect(calls).toBe(1);
  });

  it('ends a cancelled turn quietly: no celebration, no despair', () => {
    const { engine, state, reaction, advance } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'tool_start', id: 'a', kind: 'shell' });
    advance(2_000);
    engine.send({ type: 'turn_stopped' });
    expect(reaction()).toBeNull();
    advance(600);
    expect(state()).toBe('idle');
    expect(engine.getSnapshot().toolCount).toBe(0);
  });

  it('stays blocked until every pending request is resolved', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'tool_start', id: 't', kind: 'shell' });
    engine.send({ type: 'needs_input', reason: 'approval', id: 'one' });
    advance(5_000);
    const firstAsked = engine.read().needsSince;
    engine.send({ type: 'needs_input', reason: 'question', id: 'two' });
    // The clock does not restart, so the escalation carries on.
    expect(engine.read().needsSince).toBe(firstAsked);
    expect(engine.getSnapshot().needsReason).toBe('question');

    engine.send({ type: 'input_resolved', id: 'one' });
    expect(state()).toBe('needs_input');
    engine.send({ type: 'input_resolved', id: 'two' });
    advance(400);
    expect(state()).toBe('working');
  });

  it('resolves everything at once when no id is given', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'thinking_start' });
    engine.send({ type: 'needs_input', id: 'one' });
    engine.send({ type: 'needs_input', id: 'two' });
    engine.send({ type: 'input_resolved' });
    advance(400);
    expect(state()).toBe('thinking');
  });

  it('reopens a turn when a tool starts after the turn ended', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'turn_done' });
    advance(2_000);
    expect(state()).toBe('idle');
    // A straggler: it is busy again until told otherwise.
    engine.send({ type: 'tool_start', id: 'late', kind: 'shell' });
    engine.send({ type: 'tool_end', id: 'late' });
    advance(1_000);
    expect(state()).toBe('thinking');
    engine.send({ type: 'turn_stopped' });
    advance(600);
    expect(state()).toBe('idle');
  });

  it('resets to a clean idle', () => {
    const { engine, state } = setup();
    engine.send({ type: 'tool_start', id: 'a' });
    engine.send({ type: 'subagent_start', id: 's' });
    engine.send({ type: 'needs_input' });
    engine.send({ type: 'reset' });
    expect(state()).toBe('idle');
    expect(engine.getSnapshot()).toMatchObject({ toolCount: 0, subagentCount: 0, reaction: null });
  });
});
