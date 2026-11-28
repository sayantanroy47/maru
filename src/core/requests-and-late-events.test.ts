/**
 * Requests waiting on the user, and events that arrive late or twice: none of
 * them may leave the avatar waiting for ever, free it too soon, or make the
 * engine give up on an agent that is still being heard from.
 */
import { describe, expect, it } from 'vitest';
import { AvatarEngine, type EngineOptions } from './engine';

function setup(options: EngineOptions = {}) {
  const clock = { now: 0 };
  const engine = new AvatarEngine({ now: () => clock.now, wallClock: () => new Date(2026, 0, 15, 14, 0), ...options });
  return { clock, engine };
}

describe('a request made outside a turn', () => {
  it('is cleared by the next verdict, even one that comes just after the last', () => {
    const { clock, engine } = setup();
    engine.send({ type: 'message_sent' });
    clock.now = 1_000;
    engine.send({ type: 'turn_done' });
    // The harness asks for approval with no turn begun, then stops: inside the
    // window in which a second verdict counts as the first one sent twice.
    clock.now = 1_100;
    engine.send({ type: 'needs_input', reason: 'approval' });
    clock.now = 1_500;
    engine.send({ type: 'turn_stopped' });
    clock.now = 5_000;
    engine.tick();
    expect(engine.getSnapshot().state).toBe('idle');
    expect(engine.explain().pendingRequests).toEqual([]);
  });

  it('still counts the same verdict sent twice only once', () => {
    const { clock, engine } = setup();
    engine.send({ type: 'message_sent' });
    clock.now = 1_000;
    engine.send({ type: 'turn_failed' });
    const sad = engine.getLife().spirits;
    clock.now = 1_200;
    engine.send({ type: 'turn_failed' });
    // A second failure would have taken it down a good deal further.
    expect(engine.getLife().spirits).toBeCloseTo(sad, 2);
  });
});

describe('the same answer to a request, sent twice', () => {
  it('does not also answer a request that had no id', () => {
    const { clock, engine } = setup();
    engine.send({ type: 'needs_input', reason: 'question' });
    engine.send({ type: 'needs_input', id: 'b', reason: 'approval' });
    engine.send({ type: 'input_resolved', id: 'b' });
    engine.send({ type: 'input_resolved', id: 'b' });
    clock.now = 1_000;
    engine.tick();
    expect(engine.getSnapshot().state).toBe('needs_input');
    expect(engine.explain().pendingRequests).toEqual(['(unnamed)']);
  });

  it('still lets an id it was never told about answer the request that had none', () => {
    const { clock, engine } = setup();
    engine.send({ type: 'needs_input' });
    engine.send({ type: 'input_resolved', id: 'never-asked' });
    clock.now = 1_000;
    engine.tick();
    expect(engine.getSnapshot().state).toBe('idle');
  });

  it('waits again when the same id is asked a second time', () => {
    const { clock, engine } = setup();
    engine.send({ type: 'needs_input', id: 'b' });
    engine.send({ type: 'input_resolved', id: 'b' });
    engine.send({ type: 'needs_input', id: 'b' });
    expect(engine.explain().pendingRequests).toEqual(['b']);
    engine.send({ type: 'input_resolved', id: 'b' });
    clock.now = 1_000;
    engine.tick();
    expect(engine.getSnapshot().state).toBe('idle');
  });
});

describe('the end of a call it no longer tracks', () => {
  it('is still the agent being heard from: it does not give up', () => {
    let stuck = 0;
    const { clock, engine } = setup({ stuckAfterMs: 5_000, maxTools: 1, onStuck: () => stuck++ });
    engine.send({ type: 'tool_start', id: 'a' });
    // Over the limit: `a` is dropped to make room.
    engine.send({ type: 'tool_start', id: 'b' });
    clock.now = 4_000;
    engine.send({ type: 'tool_end', id: 'a' });
    clock.now = 6_000;
    engine.tick();
    expect(stuck).toBe(0);
    expect(engine.getSnapshot().state).toBe('working');
    // And with nothing at all heard for long enough, it does.
    clock.now = 9_500;
    engine.tick();
    expect(stuck).toBe(1);
  });
});
