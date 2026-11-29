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

describe('giving up on a turn that was never ended', () => {
  it('never gives up unless asked to', () => {
    const { engine, state, advance } = setup({ sleepAfterMs: 1e12 });
    engine.send({ type: 'tool_start', id: 'a' });
    advance(24 * 3_600_000);
    expect(state()).toBe('working');
    expect(engine.explain().gaveUp).toBe(0);
  });

  it('closes what is open once the agent has been silent for stuckAfterMs, and says so', () => {
    const stuck: string[][] = [];
    const { engine, state, advance } = setup({
      stuckAfterMs: 60_000,
      onStuck: (diagnosis) => stuck.push([...diagnosis.runningTools, ...diagnosis.runningSubagents]),
    });
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'tool_start', id: 'a' });
    engine.send({ type: 'subagent_start', id: 's' });
    advance(59_000);
    expect(state()).toBe('working');
    // The user fiddling with it is not the agent being alive.
    engine.send({ type: 'poke' });
    engine.send({ type: 'user_typing' });
    advance(2_000);
    expect(stuck).toEqual([['a', 's']]);
    expect(engine.getSnapshot()).toMatchObject({ toolCount: 0, subagentCount: 0 });
    expect(engine.explain()).toMatchObject({ gaveUp: 1, turnOpenForMs: null, runningTools: [], runningSubagents: [] });
    advance(2_000);
    expect(['idle', 'watching']).toContain(state());
    // And it is told once, not every frame.
    advance(120_000);
    expect(stuck).toHaveLength(1);
  });

  it('counts from the last sign of life, so a harness that reports progress is never given up on', () => {
    const { engine, state, advance } = setup({ stuckAfterMs: 10_000 });
    engine.send({ type: 'tool_start', id: 'build' });
    for (let i = 0; i < 30; i++) {
      advance(8_000);
      engine.send({ type: 'tool_progress', id: 'build' });
    }
    expect(state()).toBe('working');
    expect(engine.explain().gaveUp).toBe(0);
  });

  it('waits as long as it takes for the user, and through being offline', () => {
    const asking = setup({ stuckAfterMs: 10_000, sleepAfterMs: 1e12 });
    asking.engine.send({ type: 'message_sent' });
    asking.engine.send({ type: 'needs_input', reason: 'approval' });
    asking.advance(3_600_000);
    expect(asking.state()).toBe('needs_input');

    const offline = setup({ stuckAfterMs: 10_000, sleepAfterMs: 1e12 });
    offline.engine.send({ type: 'tool_start', id: 'a' });
    offline.engine.send({ type: 'offline' });
    offline.advance(3_600_000);
    expect(offline.state()).toBe('offline');
    offline.engine.send({ type: 'online' });
    expect(offline.state()).toBe('working');
    expect(offline.engine.explain().gaveUp).toBe(0);
  });

  it('survives an onStuck that throws, and one that sends events', () => {
    const { engine, state, advance } = setup({
      stuckAfterMs: 5_000,
      onStuck: () => {
        engine.send({ type: 'celebrate' });
        throw new Error('boom');
      },
    });
    engine.send({ type: 'thinking_start' });
    expect(() => advance(6_000)).not.toThrow();
    expect(engine.getSnapshot().reaction).toBe('celebrate');
    advance(1_000);
    expect(state()).toBe('idle');
  });

  it('does not take a stuckAfterMs short enough to give up between two events', () => {
    const { engine, state, advance } = setup({ stuckAfterMs: 5 });
    engine.send({ type: 'thinking_start' });
    advance(500);
    expect(state()).toBe('thinking');
    advance(600);
    expect(state()).toBe('idle');
  });
});

describe('engine options', () => {
  it('plays each reaction for as long as it is told to', () => {
    const { engine, reaction, advance } = setup({ reactionMs: { done: 4_000, celebrate: 1e9, ack: Number.NaN } });
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'turn_done' });
    advance(3_900);
    expect(reaction()).toBe('done');
    advance(200);
    expect(reaction()).toBeNull();
    // Out of range is brought into it; nonsense is left alone.
    engine.send({ type: 'celebrate' });
    advance(9_900);
    expect(reaction()).toBe('celebrate');
    advance(200);
    expect(reaction()).toBeNull();
    engine.send({ type: 'message_sent' });
    advance(440);
    expect(reaction()).toBe('ack');
    advance(20);
    expect(reaction()).toBeNull();
    // And it can be changed later.
    engine.setOptions({ reactionMs: { failed: 300 } });
    engine.send({ type: 'turn_failed' });
    advance(310);
    expect(reaction()).toBeNull();
  });

  it('counts a repeated verdict once within verdictDedupeMs, and every one at 0', () => {
    const once = setup();
    once.engine.send({ type: 'message_sent' });
    once.engine.send({ type: 'turn_failed' });
    once.advance(100);
    once.engine.send({ type: 'turn_done' });
    expect(once.reaction()).toBe('failed');

    const each = setup({ verdictDedupeMs: 0 });
    each.engine.send({ type: 'message_sent' });
    each.engine.send({ type: 'turn_stopped' });
    each.advance(100);
    each.engine.send({ type: 'turn_done' });
    expect(each.reaction()).toBe('done');
  });

  it('takes as many pokes to go dizzy as it is told', () => {
    const { engine, reaction } = setup({ pokesForDizzy: 2 });
    engine.send({ type: 'poke' });
    expect(reaction()).toBe('poke');
    engine.send({ type: 'poke' });
    expect(reaction()).toBe('dizzy');
  });

  it('scales the energy and the typing by their options', () => {
    const quiet = setup({ energyPerEvent: 0.1, typingHalfLifeMs: 5_000 });
    quiet.engine.send({ type: 'activity' });
    expect(quiet.engine.read().energy).toBeCloseTo(0.1, 5);
    quiet.engine.send({ type: 'user_typing' });
    quiet.advance(5_000);
    expect(quiet.engine.read().typing).toBeCloseTo(0.15, 2);
  });

  it('keeps what it tracks bounded whatever maxTools is set to', () => {
    const { engine } = setup({ maxTools: 1e9, maxSubagents: 1e9 });
    for (let i = 0; i < 2_000; i++) {
      engine.send({ type: 'tool_start', id: `t${i}` });
      engine.send({ type: 'subagent_start', id: `s${i}` });
    }
    expect(engine.read().tools.length).toBe(512);
    expect(engine.read().subagents.length).toBe(512);
  });

  it('is drowsy for drowsyMs before it sleeps', () => {
    const { engine, advance } = setup({ sleepAfterMs: 100_000, drowsyMs: 10_000 });
    advance(89_000);
    expect(engine.read().drowsiness).toBe(0);
    advance(6_000);
    expect(engine.read().drowsiness).toBeGreaterThan(0.3);
    expect(engine.read().drowsiness).toBeLessThan(0.7);
  });
});

describe('saying something', () => {
  it('shows what it was told to say, for long enough to read, then stops', () => {
    const { engine, advance } = setup();
    const heard: (string | null)[] = [];
    engine.subscribe(() => heard.push(engine.getSnapshot().speech));
    engine.send({ type: 'say', text: '  Build   passed \n' });
    expect(engine.getSnapshot().speech).toBe('Build passed');
    const view = engine.read();
    expect(view.speechUntil - view.speechSince).toBeGreaterThanOrEqual(2_500);
    advance(2_400);
    expect(engine.getSnapshot().speech).toBe('Build passed');
    advance(8_000);
    expect(engine.getSnapshot().speech).toBeNull();
    expect(engine.read().speechUntil).toBe(0);
    expect(heard[0]).toBe('Build passed');
    expect(heard[heard.length - 1]).toBeNull();
  });

  it('keeps it for as long as asked, replaces it with the next, and hushes', () => {
    const { engine, advance } = setup();
    engine.send({ type: 'say', text: 'One', ms: 20_000 });
    advance(15_000);
    expect(engine.getSnapshot().speech).toBe('One');
    engine.send({ type: 'say', text: 'Two', ms: 1 });
    expect(engine.getSnapshot().speech).toBe('Two');
    // Never so short that it cannot be seen.
    advance(700);
    expect(engine.getSnapshot().speech).toBe('Two');
    engine.send({ type: 'say', text: 'Three' });
    engine.send({ type: 'hush' });
    expect(engine.getSnapshot().speech).toBeNull();
  });

  it('is not a state: the agent carries on underneath, and a reset clears it', () => {
    const { engine, state } = setup();
    engine.send({ type: 'tool_start', id: 'a' });
    engine.send({ type: 'say', text: 'Running the tests' });
    expect(state()).toBe('working');
    expect(engine.getSnapshot().speech).toBe('Running the tests');
    engine.send({ type: 'reset' });
    expect(engine.getSnapshot().speech).toBeNull();
  });

  it('cuts what is too long, and refuses what is not text', () => {
    const problems: string[] = [];
    const { engine } = setup({ onInvalid: (_event, problem) => problems.push(problem) });
    engine.send({ type: 'say', text: 'word '.repeat(100) });
    const said = engine.getSnapshot().speech!;
    expect(said.length).toBeLessThanOrEqual(140);
    expect(said.endsWith('…')).toBe(true);
    engine.send({ type: 'hush' });
    engine.send({ type: 'say', text: '   ' });
    engine.send({ type: 'say', text: 42 as never });
    engine.send({ type: 'say' } as never);
    expect(engine.getSnapshot().speech).toBeNull();
    expect(problems).toEqual(['say needs some text', 'say needs some text', 'say needs some text']);
  });

  it('wakes it, like any attention would', () => {
    const { engine, state, advance } = setup({ sleepAfterMs: 10_000 });
    advance(11_000);
    expect(state()).toBe('sleeping');
    engine.send({ type: 'say', text: 'Morning' });
    advance(400);
    expect(state()).not.toBe('sleeping');
  });
});

describe('where states meet', () => {
  it('lets a finished tool fade without holding the state at working once the turn is over', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'tool_start', id: 'a' });
    advance(400);
    engine.send({ type: 'tool_end', id: 'a', ok: false });
    engine.send({ type: 'turn_done' });
    advance(310);
    // Past the hold, the turn is over: idle, though the failed call is still fading out.
    expect(state()).toBe('idle');
    expect(engine.read().tools).toHaveLength(1);
  });

  it('says it is working, not waiting on subagents, while a quick call stays in view', () => {
    const { engine, advance } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'tool_start', id: 'blip' });
    advance(50);
    engine.send({ type: 'tool_end', id: 'blip' });
    expect(engine.getSnapshot().state).toBe('working');
    expect(describeSnapshot(engine.getSnapshot())).toBe('working');
    expect(engine.explain().why).toMatch(/just ended/);
  });

  it('keeps a request without an id waiting when one with an id is answered', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'needs_input' });
    engine.send({ type: 'needs_input', id: 'b' });
    expect(engine.explain().pendingRequests).toEqual(['b', '(unnamed)']);
    engine.send({ type: 'input_resolved', id: 'b' });
    advance(1_000);
    expect(state()).toBe('needs_input');
    engine.send({ type: 'input_resolved' });
    advance(1_000);
    expect(state()).toBe('idle');
  });

  it('lets an id it never heard of answer a request that had none', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'needs_input' });
    engine.send({ type: 'input_resolved', id: 'whatever' });
    advance(1_000);
    expect(state()).toBe('idle');
  });

  it('drops finished calls before a running one when there are too many', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'tool_start', id: 'long' });
    for (let i = 0; i < 100; i++) {
      engine.send({ type: 'tool_start', id: `quick-${i}` });
      engine.send({ type: 'tool_end', id: `quick-${i}` });
    }
    expect(engine.explain().runningTools).toEqual(['long']);
    advance(1_000);
    expect(state()).toBe('working');
    expect(engine.read().tools.length).toBeLessThanOrEqual(64);
  });

  it('is only crushed by a failure when a turn was really open', () => {
    const { engine } = setup();
    const before = engine.getLife().spirits;
    engine.send({ type: 'turn_failed' });
    expect(engine.getSnapshot().reaction).toBe('failed');
    expect(engine.getLife().spirits).toBe(before);
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'turn_failed' });
    expect(engine.getLife().spirits).toBeLessThan(before);
  });

  it('goes back to sleep after the agent works while it was told to sleep, and wakes for a person', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'sleep' });
    advance(1_000);
    expect(state()).toBe('sleeping');
    engine.send({ type: 'tool_start', id: 'background' });
    advance(500);
    // The agent's state shows over the sleep while it lasts.
    expect(state()).toBe('working');
    engine.send({ type: 'tool_end', id: 'background' });
    engine.send({ type: 'turn_done' });
    advance(2_000);
    expect(state()).toBe('sleeping');
    expect(engine.explain().why).toBe('sleep was sent');
    engine.send({ type: 'user_typing' });
    advance(2_000);
    expect(state()).not.toBe('sleeping');
  });

  it('counts a stretch nobody drew as rest, not as the work that came after it', () => {
    let t = 1_000;
    const engine = new AvatarEngine({ now: () => t, ...AFTERNOON, life: { ...AFTERNOON.life, fatigue: 0.8, stress: 0.5 } });
    // Two hours with no frames at all (a tab in the background), then a message.
    t += 2 * 3_600_000;
    engine.send({ type: 'message_sent' });
    expect(engine.getLife().fatigue).toBeLessThan(0.01);
    expect(engine.getLife().stress).toBeLessThan(0.01);
  });

  it('puts the feeling being acted out in the snapshot, and tells listeners when it changes', () => {
    const { engine } = setup();
    engine.send({ type: 'express', emotion: 'joy' });
    expect(engine.getSnapshot().emotion).toBe('joy');
    let calls = 0;
    engine.subscribe(() => calls++);
    engine.send({ type: 'express', emotion: 'sad' });
    expect(calls).toBe(1);
    expect(engine.getSnapshot().emotion).toBe('sad');
  });

  it('tells listeners of requests and repeated words, which are not in the snapshot', () => {
    const { engine } = setup();
    engine.send({ type: 'say', text: 'Hello' });
    let calls = 0;
    engine.subscribe(() => calls++);
    engine.send({ type: 'pastime' });
    engine.send({ type: 'superpower' });
    engine.send({ type: 'say', text: 'Hello' });
    expect(calls).toBe(3);
  });

  it('makes a new request object for each request, even in the same millisecond', () => {
    const { engine } = setup();
    engine.send({ type: 'pastime', name: 'coffee' });
    const first = engine.read().pastimeAsk;
    engine.send({ type: 'pastime', name: 'coffee' });
    expect(engine.read().pastimeAsk).not.toBe(first);
    expect(engine.read().pastimeAsk?.at).toBe(first?.at);
  });

  it('describes waiting on the user before any reaction', () => {
    const { engine, advance } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'turn_done' });
    advance(100);
    engine.send({ type: 'needs_input', reason: 'question' });
    expect(engine.getSnapshot().reaction).toBe('done');
    expect(describeSnapshot(engine.getSnapshot())).toBe('waiting for your answer');
  });

  it('hands out a new, frozen list whenever a tracked call changes', () => {
    const { engine, advance } = setup();
    engine.send({ type: 'tool_start', id: 'a' });
    const before = engine.read().tools;
    advance(10);
    expect(engine.read().tools).toBe(before);
    engine.send({ type: 'tool_end', id: 'a' });
    const after = engine.read().tools;
    expect(after).not.toBe(before);
    expect(before[0]?.endedAt).toBeNull();
    expect(after[0]?.endedAt).not.toBeNull();
    expect(Object.isFrozen(after)).toBe(true);
    expect(Object.isFrozen(after[0])).toBe(true);
  });

  it('forgets the last verdict on reset, so the next turn is pleased about its own', () => {
    const { engine } = setup();
    engine.send({ type: 'turn_done' });
    engine.send({ type: 'reset' });
    engine.send({ type: 'turn_done' });
    expect(engine.getSnapshot().reaction).toBe('done');
  });

  it('keeps offline through a reset, as a fact about the network', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'offline' });
    engine.send({ type: 'reset' });
    advance(1_000);
    expect(state()).toBe('offline');
    engine.send({ type: 'online' });
    advance(1_000);
    expect(state()).toBe('idle');
  });
});

describe('requests, answers and calls that overlap', () => {
  it('shows what a request still waiting asks for, not one that was just answered', () => {
    const { engine } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'needs_input', id: 'perm-1', reason: 'approval' });
    engine.send({ type: 'needs_input', id: 'ask-1', reason: 'question' });
    expect(engine.getSnapshot().needsReason).toBe('question');
    engine.send({ type: 'input_resolved', id: 'ask-1' });
    expect(engine.getSnapshot().state).toBe('needs_input');
    expect(engine.getSnapshot().needsReason).toBe('approval');
    expect(describeSnapshot(engine.getSnapshot())).toBe('waiting for your approval');
    expect(engine.explain().pendingRequests).toEqual(['perm-1']);
  });

  it('falls back to the request without an id when the named ones are answered', () => {
    const { engine } = setup();
    engine.send({ type: 'needs_input', reason: 'approval' });
    engine.send({ type: 'needs_input', id: 'ask-1', reason: 'question' });
    engine.send({ type: 'input_resolved', id: 'ask-1' });
    expect(engine.getSnapshot().needsReason).toBe('approval');
    expect(engine.explain().pendingRequests).toEqual(['(unnamed)']);
  });

  it('a late copy of an answer does not reopen one that has finished', () => {
    const { engine, advance } = setup({ sleepAfterMs: 1e12 });
    engine.send({ type: 'listen_start', id: 'x' });
    engine.send({ type: 'listen_end', id: 'x', text: 'hello' });
    engine.send({ type: 'answer', id: 'x', text: 'Hi there' });
    engine.send({ type: 'answer_end', id: 'x', text: 'Hi there, friend' });
    advance(10);
    // Out of order: an earlier part of the same answer, after its end.
    engine.send({ type: 'answer', id: 'x', text: 'Hi there' });
    expect(engine.getSnapshot().talkStreaming).toBe(false);
    expect(engine.getSnapshot().talkText).toBe('Hi there, friend');
    const feelings: (string | null)[] = [];
    for (let second = 0; second < 40; second++) {
      advance(1_000);
      feelings.push(engine.getSnapshot().emotion);
      // Read and gone in its own time, not held until the answer timeout.
      if (second === 19) expect(engine.getSnapshot().talk).toBeNull();
    }
    expect(feelings).not.toContain('confused');
  });

  it('a different answer after a finished one is a new answer arriving', () => {
    const { engine } = setup();
    engine.send({ type: 'answer_end', text: 'The first answer.' });
    engine.send({ type: 'answer', text: 'And another thing' });
    expect(engine.getSnapshot().talkStreaming).toBe(true);
    expect(engine.getSnapshot().talkText).toBe('And another thing');
  });

  it('a failed call lingering in view does not hide that it is writing again', () => {
    for (const failedToolMs of [undefined, 5_000]) {
      const { engine, state, advance } = setup(failedToolMs === undefined ? {} : { failedToolMs });
      engine.send({ type: 'message_sent' });
      engine.send({ type: 'tool_start', id: 'a' });
      advance(1_000);
      engine.send({ type: 'tool_end', id: 'a', ok: false });
      engine.send({ type: 'stream_start' });
      advance(500);
      expect(state()).toBe('streaming');
      // Its electron is still there, marked as failed.
      if (failedToolMs !== undefined) expect(engine.read().tools.map((tool) => tool.failed)).toEqual([true]);
    }
  });

  it('a call ended by the last turn does not make the next turn open at working', () => {
    const { engine, state, advance } = setup();
    engine.send({ type: 'message_sent' });
    engine.send({ type: 'tool_start', id: 'a' });
    advance(100);
    engine.send({ type: 'turn_stopped' });
    advance(50);
    engine.send({ type: 'message_sent' });
    expect(engine.explain().why).not.toMatch(/just ended/);
    // Once the short hold on the state is over it is thinking, with the old call still fading out of view.
    advance(200);
    expect(state()).toBe('thinking');
    expect(engine.read().tools).toHaveLength(1);
  });

  it('a new turn takes over from the verdict on the last one', () => {
    for (const verdict of ['turn_done', 'turn_failed'] as const) {
      const { engine, state, reaction } = setup();
      engine.send({ type: 'message_sent' });
      engine.send({ type: verdict });
      engine.send({ type: 'message_sent' });
      expect(state()).toBe('thinking');
      // The new message is acknowledged, and the label is about the turn that is running.
      expect(reaction()).toBe('ack');
      expect(describeSnapshot(engine.getSnapshot())).toBe('thinking');
    }
  });

  it('says so when the state shown is being held and the reason has moved on', () => {
    const { engine, advance } = setup();
    engine.send({ type: 'thinking_start' });
    advance(100);
    engine.send({ type: 'turn_stopped' });
    const held = engine.explain();
    expect(held.state).toBe('thinking');
    expect(held.why).toMatch(/no turn is open; it still shows thinking, held/);
    advance(400);
    expect(engine.explain()).toMatchObject({ state: 'idle', why: 'no turn is open' });
  });

  it('pokes made while a verdict plays still count toward dizzy', () => {
    const { engine, advance, reaction } = setup();
    engine.send({ type: 'turn_failed' });
    for (let i = 0; i < 4; i++) {
      engine.send({ type: 'poke' });
      advance(100);
    }
    // Dizzy gave way to the failure; the pokes were not thrown away for it.
    advance(1_600);
    expect(reaction()).toBeNull();
    engine.send({ type: 'poke' });
    expect(reaction()).toBe('dizzy');
  });
});

describe('listeners', () => {
  it('are told when the same reaction starts over', () => {
    const { engine, advance } = setup();
    engine.send({ type: 'express', emotion: 'joy' });
    advance(1_000);
    let calls = 0;
    engine.subscribe(() => calls++);
    const before = engine.read().reactionSince;
    engine.send({ type: 'express', emotion: 'joy' });
    expect(engine.read().reactionSince).toBeGreaterThan(before);
    expect(calls).toBe(1);
  });

  it('one unsubscribed by another during a round is not called in it', () => {
    const { engine } = setup();
    const calls: string[] = [];
    let stopSecond: () => void = () => undefined;
    engine.subscribe(() => {
      calls.push('first');
      stopSecond();
    });
    stopSecond = engine.subscribe(() => {
      calls.push('second');
    });
    engine.send({ type: 'message_sent' });
    expect(calls).toEqual(['first']);
  });

  it('the same function subscribed twice is two subscriptions', () => {
    const { engine } = setup();
    let calls = 0;
    const listener = () => calls++;
    const stopFirst = engine.subscribe(listener);
    const stopSecond = engine.subscribe(listener);
    stopFirst();
    engine.send({ type: 'message_sent' });
    expect(calls).toBe(1);
    stopSecond();
    engine.send({ type: 'turn_done' });
    expect(calls).toBe(1);
  });
});
