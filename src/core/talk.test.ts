import { describe, expect, it } from 'vitest';
import { AvatarEngine, type EngineOptions } from './engine';
import { createConversation, type AnswerIO, type ConversationOptions, type ListenIO } from './talk';

const AFTERNOON = { wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } };

function setup(options: EngineOptions = {}) {
  let t = 1_000;
  const problems: string[] = [];
  const engine = new AvatarEngine({ now: () => t, ...AFTERNOON, onInvalid: (_event, problem) => problems.push(problem), ...options });
  return {
    engine,
    problems,
    advance(ms: number) {
      t += ms;
      engine.tick();
    },
    talk: () => engine.getSnapshot().talk,
    text: () => engine.getSnapshot().talkText,
  };
}

describe('an exchange with the user, as the engine shows it', () => {
  it('listens, thinks, answers, and lets the answer go once it has been read', () => {
    const { engine, advance, talk, text } = setup();
    engine.send({ type: 'listen_start', id: 'a' });
    expect(talk()).toBe('listening');
    expect(text()).toBeNull();
    engine.send({ type: 'listen_level', id: 'a', level: 0.8 });
    expect(engine.read().talkLevel).toBeCloseTo(0.8, 5);
    advance(1_000);
    expect(engine.read().talkLevel).toBeLessThan(0.05);
    engine.send({ type: 'heard', id: 'a', text: 'what is  the build' });
    expect(text()).toBe('what is the build');
    engine.send({ type: 'listen_end', id: 'a', text: 'What is the build status?' });
    expect(talk()).toBe('thinking');
    engine.send({ type: 'answer_start', id: 'a' });
    engine.send({ type: 'answer', id: 'a', text: 'It is' });
    expect(talk()).toBe('speaking');
    expect(text()).toBe('It is');
    expect(engine.read().talkStreaming).toBe(true);
    engine.send({ type: 'answer', id: 'a', text: 'It is green.' });
    engine.send({ type: 'answer_end', id: 'a' });
    expect(engine.read().talkStreaming).toBe(false);
    expect(text()).toBe('It is green.');
    advance(3_900);
    expect(talk()).toBe('speaking');
    advance(200);
    expect(talk()).toBeNull();
    expect(engine.explain().talk).toBeNull();
  });

  it('is not a state: the agent carries on underneath', () => {
    const { engine, talk } = setup();
    engine.send({ type: 'tool_start', id: 'build' });
    engine.send({ type: 'listen_start' });
    expect(engine.getSnapshot().state).toBe('working');
    expect(talk()).toBe('listening');
    expect(engine.explain().talk).toMatchObject({ phase: 'listening' });
  });

  it('drops what arrives late for an exchange that is over', () => {
    const { engine, talk, text } = setup();
    engine.send({ type: 'listen_start', id: 'first' });
    engine.send({ type: 'listen_end', id: 'first', text: 'one' });
    // The user speaks again before the first answer has come.
    engine.send({ type: 'listen_start', id: 'second' });
    engine.send({ type: 'answer', id: 'first', text: 'the answer to one' });
    engine.send({ type: 'answer_end', id: 'first' });
    expect(talk()).toBe('listening');
    expect(text()).toBeNull();
    engine.send({ type: 'talk_end', id: 'first' });
    expect(talk()).toBe('listening');
    engine.send({ type: 'talk_end', id: 'second' });
    expect(talk()).toBeNull();
    // And nothing brings an ended exchange back.
    engine.send({ type: 'answer', id: 'second', text: 'too late' });
    engine.send({ type: 'heard', id: 'first', text: 'too late' });
    expect(talk()).toBeNull();
  });

  it('ends an exchange in which nothing was said, and an answer with nothing in it', () => {
    const { engine, talk } = setup();
    engine.send({ type: 'listen_start', id: 'a' });
    engine.send({ type: 'listen_end', id: 'a', text: '   ' });
    expect(talk()).toBeNull();
    engine.send({ type: 'answer_start', id: 'b' });
    expect(talk()).toBe('thinking');
    engine.send({ type: 'answer_end', id: 'b', text: '' });
    expect(talk()).toBeNull();
  });

  it('shows an answer to a typed question, with no listening before it', () => {
    const { engine, talk, text } = setup();
    engine.send({ type: 'answer_start' });
    expect(talk()).toBe('thinking');
    engine.send({ type: 'answer_end', text: 'Forty-two.', emotion: 'smug' });
    expect(talk()).toBe('speaking');
    expect(text()).toBe('Forty-two.');
    expect(engine.read().emotion).toBe('smug');
  });

  it('stops listening by itself when the microphone goes quiet, and gives up on an answer that stalls', () => {
    const quiet = setup({ listenTimeoutMs: 5_000 });
    quiet.engine.send({ type: 'listen_start' });
    quiet.advance(4_000);
    quiet.engine.send({ type: 'listen_level', level: 0.2 });
    quiet.advance(4_000);
    expect(quiet.talk()).toBe('listening');
    quiet.advance(5_100);
    expect(quiet.talk()).toBeNull();
    expect(quiet.engine.getSnapshot().reaction).toBeNull();

    const stalled = setup({ answerTimeoutMs: 5_000 });
    stalled.engine.send({ type: 'answer_start' });
    stalled.engine.send({ type: 'answer', text: 'Well' });
    stalled.advance(5_100);
    expect(stalled.talk()).toBeNull();
    // It shows that something went wrong.
    expect(stalled.engine.read().emotion).toBe('confused');

    // A finished answer is not a stalled one.
    const read = setup({ answerTimeoutMs: 1_000 });
    read.engine.send({ type: 'answer_end', text: 'A long enough answer to stay a while.' });
    read.advance(2_000);
    expect(read.talk()).toBe('speaking');
  });

  it('lets a finished answer be hushed, and leaves one that is still arriving', () => {
    const { engine, talk } = setup();
    engine.send({ type: 'answer', text: 'Still' });
    engine.send({ type: 'hush' });
    expect(talk()).toBe('speaking');
    engine.send({ type: 'answer_end', text: 'Still here.' });
    engine.send({ type: 'hush' });
    expect(talk()).toBeNull();
  });

  it('cuts an answer that is too long to show, and refuses what is not usable', () => {
    const { engine, problems, text, talk } = setup();
    engine.send({ type: 'answer_end', text: 'word '.repeat(400) });
    expect(text()!.length).toBeLessThanOrEqual(600);
    expect(text()!.endsWith('…')).toBe(true);
    engine.send({ type: 'reset' });
    expect(talk()).toBeNull();
    engine.send({ type: 'answer', text: 7 as never });
    engine.send({ type: 'heard' } as never);
    engine.send({ type: 'listen_start', id: 5 as never });
    engine.send({ type: 'answer_end', text: 'ok', emotion: 'delighted' as never });
    expect(talk()).toBeNull();
    expect(problems).toHaveLength(4);
  });

  it('acts the feeling given with something it says', () => {
    const { engine, problems } = setup();
    engine.send({ type: 'say', text: 'Tests passed', emotion: 'proud' });
    expect(engine.getSnapshot()).toMatchObject({ speech: 'Tests passed', reaction: 'express' });
    expect(engine.read().emotion).toBe('proud');
    engine.send({ type: 'say', text: 'Hm', emotion: 'delighted' as never });
    expect(problems).toEqual(['no feeling called "delighted"']);
    expect(engine.getSnapshot().speech).toBe('Tests passed');
  });
});

// ── the conversation ────────────────────────────────────────────────────────

/** Timers that fire only when the test says time has passed. */
function fakeTimers() {
  let now = 0;
  let next = 1;
  const pending = new Map<number, { at: number; run: () => void }>();
  return {
    set(run: () => void, ms: number): unknown {
      const id = next++;
      pending.set(id, { at: now + ms, run });
      return id;
    },
    clear(handle: unknown): void {
      pending.delete(handle as number);
    },
    pass(ms: number): void {
      const until = now + ms;
      for (;;) {
        let due: [number, { at: number; run: () => void }] | null = null;
        for (const entry of pending) if (entry[1].at <= until && (!due || entry[1].at < due[1].at)) due = entry;
        if (!due) break;
        pending.delete(due[0]);
        now = due[1].at;
        due[1].run();
      }
      now = until;
    },
  };
}

/** A promise settled from outside, for a hook the test finishes when it chooses. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

/** Let every promise that is ready run. */
const settle = async (): Promise<void> => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};

function conversation(extra: Partial<ConversationOptions> = {}, engineOptions: EngineOptions = {}) {
  const s = setup(engineOptions);
  const timers = fakeTimers();
  const hearing: { io: ListenIO; said: ReturnType<typeof deferred<string>> }[] = [];
  const answering: { question: string; io: AnswerIO; done: ReturnType<typeof deferred<string | void>> }[] = [];
  const errors: [string, string][] = [];
  const turns: string[] = [];
  const talk = createConversation(s.engine, {
    listen: (io) => {
      const said = deferred<string>();
      hearing.push({ io, said });
      return said.promise;
    },
    answer: (question, io) => {
      const done = deferred<string | void>();
      answering.push({ question, io, done });
      return done.promise;
    },
    onError: (error, during) => errors.push([during, error instanceof Error ? error.message : String(error)]),
    onTurn: (turn) => turns.push(`${turn.question} -> ${turn.answer}`),
    timers,
    ...extra,
  });
  /** Both clocks together: the conversation's timers and the engine's. */
  const pass = (ms: number): void => {
    for (let left = ms; left > 0; left -= 500) {
      const step = Math.min(500, left);
      timers.pass(step);
      s.advance(step);
    }
  };
  return { ...s, talk, timers, hearing, answering, errors, turns, pass };
}

describe('createConversation', () => {
  it('takes an exchange from speech to a streamed answer, and remembers it', async () => {
    const c = conversation();
    const phases: string[] = [];
    c.talk.subscribe(() => phases.push(c.talk.phase));
    c.talk.toggle();
    expect(c.talk.phase).toBe('listening');
    expect(c.engine.getSnapshot().talk).toBe('listening');
    c.hearing[0]!.io.level(0.6);
    c.hearing[0]!.io.heard('how many tests');
    expect(c.engine.getSnapshot().talkText).toBe('how many tests');
    c.talk.toggle();
    expect(c.hearing[0]!.io.finish.aborted).toBe(true);
    c.hearing[0]!.said.resolve('  How many tests   failed? ');
    await settle();
    expect(c.talk.phase).toBe('thinking');
    expect(c.answering[0]!.question).toBe('How many tests failed?');
    expect(c.engine.getSnapshot().talk).toBe('thinking');
    c.answering[0]!.io.add('Two ');
    c.answering[0]!.io.add('failed.');
    expect(c.talk.phase).toBe('speaking');
    expect(c.engine.getSnapshot().talkText).toBe('Two failed.');
    c.answering[0]!.done.resolve();
    await settle();
    expect(c.talk.phase).toBe('idle');
    expect(c.engine.read().talkStreaming).toBe(false);
    expect(c.engine.getSnapshot().talkText).toBe('Two failed.');
    expect(c.talk.history).toEqual([{ question: 'How many tests failed?', answer: 'Two failed.' }]);
    expect(c.turns).toEqual(['How many tests failed? -> Two failed.']);
    expect(phases).toEqual(['listening', 'thinking', 'speaking', 'idle']);
    expect(c.errors).toEqual([]);
    expect(c.problems).toEqual([]);
    // The next exchange is handed what came before.
    c.talk.start();
    c.hearing[1]!.said.resolve('and now?');
    await settle();
    expect(c.answering[1]!.io.history).toEqual([{ question: 'How many tests failed?', answer: 'Two failed.' }]);
  });

  it('takes an answer returned whole, with a feeling to act', async () => {
    const c = conversation({ answer: async () => ({ text: 'All green.', emotion: 'proud' as const }) });
    c.talk.start();
    c.hearing[0]!.said.resolve('status');
    await settle();
    expect(c.engine.getSnapshot().talkText).toBe('All green.');
    expect(c.engine.read().emotion).toBe('proud');
    expect(c.talk.phase).toBe('idle');
  });

  it('keeps the answer even when the feeling that came with it is not one it knows', async () => {
    const c = conversation({ answer: async () => ({ text: 'Done.', emotion: 'delighted' as never }) });
    c.talk.start();
    c.hearing[0]!.said.resolve('go');
    await settle();
    expect(c.engine.getSnapshot()).toMatchObject({ talk: 'speaking', talkText: 'Done.' });
    expect(c.engine.read().talkStreaming).toBe(false);
  });

  it('lets a person start again mid-answer, and never shows the old answer after that', async () => {
    const c = conversation();
    c.talk.start();
    c.hearing[0]!.said.resolve('first question');
    await settle();
    c.answering[0]!.io.add('The first answer is');
    c.talk.start();
    expect(c.answering[0]!.io.signal.aborted).toBe(true);
    expect(c.engine.getSnapshot()).toMatchObject({ talk: 'listening', talkText: null });
    // The model had not noticed yet.
    c.answering[0]!.io.add(' long and no longer wanted.');
    c.answering[0]!.done.resolve('The first answer is long and no longer wanted.');
    await settle();
    expect(c.engine.getSnapshot()).toMatchObject({ talk: 'listening', talkText: null });
    expect(c.talk.history).toEqual([]);
    c.hearing[1]!.said.resolve('second question');
    await settle();
    c.answering[1]!.done.resolve('Second answer.');
    await settle();
    expect(c.engine.getSnapshot().talkText).toBe('Second answer.');
    expect(c.turns).toEqual(['second question -> Second answer.']);
  });

  it('calls an exchange off, and ignores whatever its hooks do afterwards', async () => {
    const c = conversation();
    c.talk.start();
    c.talk.cancel();
    expect(c.hearing[0]!.io.signal.aborted).toBe(true);
    expect(c.talk.phase).toBe('idle');
    expect(c.engine.getSnapshot().talk).toBeNull();
    c.hearing[0]!.io.heard('still talking');
    c.hearing[0]!.said.resolve('too late');
    await settle();
    expect(c.answering).toHaveLength(0);
    expect(c.engine.getSnapshot().talk).toBeNull();
    // Toggling during an answer calls it off too.
    c.talk.start();
    c.hearing[1]!.said.resolve('question');
    await settle();
    c.talk.toggle();
    expect(c.talk.phase).toBe('idle');
    expect(c.answering[0]!.io.signal.aborted).toBe(true);
  });

  it('ends quietly when nothing was said, and reports a recogniser or a model that failed', async () => {
    const c = conversation();
    c.talk.start();
    c.hearing[0]!.said.resolve('');
    await settle();
    expect(c.talk.phase).toBe('idle');
    expect(c.engine.getSnapshot().talk).toBeNull();
    expect(c.errors).toEqual([]);

    c.talk.start();
    c.hearing[1]!.said.reject(new Error('microphone refused'));
    await settle();
    expect(c.talk.phase).toBe('idle');
    expect(c.engine.getSnapshot().talk).toBeNull();
    expect(c.engine.read().emotion).toBe('confused');
    expect(c.errors).toEqual([['listening', 'microphone refused']]);

    c.talk.start();
    c.hearing[2]!.said.resolve('question');
    await settle();
    c.answering[0]!.io.add('Half an');
    c.answering[0]!.done.reject(new Error('model offline'));
    await settle();
    expect(c.talk.phase).toBe('idle');
    expect(c.engine.getSnapshot().talk).toBeNull();
    expect(c.errors[1]).toEqual(['answering', 'model offline']);
    expect(c.talk.history).toEqual([]);
  });

  it('survives hooks that throw outright, and callbacks that throw', async () => {
    const c = conversation({
      listen: () => {
        throw new Error('no microphone');
      },
      onTurn: () => {
        throw new Error('listener bug');
      },
    });
    expect(() => c.talk.start()).not.toThrow();
    expect(c.talk.phase).toBe('idle');
    expect(c.errors).toEqual([['listening', 'no microphone']]);
    const asked = c.talk.ask('typed');
    c.answering[0]!.done.resolve('Typed answer.');
    await asked;
    expect(c.engine.getSnapshot().talkText).toBe('Typed answer.');
  });

  it('answers a typed question without a microphone, and resolves when it is done or called off', async () => {
    const c = conversation({ listen: undefined });
    c.talk.start();
    expect(c.errors).toEqual([['listening', 'no listen function was given']]);
    const first = c.talk.ask('  what time  is it ');
    expect(c.talk.phase).toBe('thinking');
    expect(c.answering[0]!.question).toBe('what time is it');
    c.answering[0]!.done.resolve('Noon.');
    await first;
    expect(c.talk.history).toHaveLength(1);
    const second = c.talk.ask('and tomorrow?');
    c.talk.cancel();
    await second;
    expect(c.talk.phase).toBe('idle');
    await c.talk.ask('   ');
    expect(c.answering).toHaveLength(2);
  });

  it('takes what it has when someone talks for too long, and gives up on a recogniser that never hands over', async () => {
    const c = conversation({ maxListenMs: 10_000 });
    c.talk.start();
    c.pass(9_000);
    expect(c.hearing[0]!.io.finish.aborted).toBe(false);
    c.pass(1_500);
    expect(c.hearing[0]!.io.finish.aborted).toBe(true);
    expect(c.talk.phase).toBe('listening');
    c.pass(8_500);
    expect(c.talk.phase).toBe('idle');
    expect(c.errors).toEqual([['listening', 'the recogniser did not hand its words over']]);
    expect(c.engine.getSnapshot().talk).toBeNull();
  });

  it('gives up on an answer that does not arrive, but not on one that keeps coming', async () => {
    const c = conversation({ maxAnswerMs: 10_000 });
    void c.talk.ask('slow one');
    for (let i = 0; i < 6; i++) {
      c.pass(8_000);
      c.answering[0]!.io.add('more ');
    }
    expect(c.talk.phase).toBe('speaking');
    c.pass(10_500);
    expect(c.talk.phase).toBe('idle');
    expect(c.errors).toEqual([['answering', 'the answer did not arrive in time']]);
    expect(c.engine.getSnapshot().talk).toBeNull();
  });

  it('keeps the engine from giving up on a recogniser and a model that are merely quiet', async () => {
    // The engine alone would stop listening after 3 s of silence and drop the answer after 3 s without news.
    const c = conversation({}, { listenTimeoutMs: 3_000, answerTimeoutMs: 3_000 });
    c.talk.start();
    c.pass(12_000);
    expect(c.engine.getSnapshot().talk).toBe('listening');
    c.hearing[0]!.said.resolve('a question after a long pause');
    await settle();
    c.pass(12_000);
    expect(c.engine.getSnapshot().talk).toBe('thinking');
    c.answering[0]!.io.add('Part of it');
    c.pass(12_000);
    expect(c.engine.getSnapshot()).toMatchObject({ talk: 'speaking', talkText: 'Part of it' });
    c.answering[0]!.done.resolve('Part of it, then the rest.');
    await settle();
    expect(c.engine.getSnapshot().talkText).toBe('Part of it, then the rest.');
  });

  it('remembers only as much as it was told to, and forgets on request', async () => {
    const c = conversation({ remember: 2, listen: undefined, answer: async (question) => `re: ${question}` });
    for (const question of ['one', 'two', 'three']) await c.talk.ask(question);
    expect(c.talk.history.map((turn) => turn.question)).toEqual(['two', 'three']);
    c.talk.forget();
    expect(c.talk.history).toEqual([]);
    const none = conversation({ remember: 0, listen: undefined, answer: async () => 'ok' });
    await none.talk.ask('one');
    expect(none.talk.history).toEqual([]);
  });

  it('stops for good when disposed', async () => {
    const c = conversation();
    let told = 0;
    c.talk.subscribe(() => told++);
    c.talk.start();
    c.talk.dispose();
    expect(c.hearing[0]!.io.signal.aborted).toBe(true);
    expect(c.engine.getSnapshot().talk).toBeNull();
    const before = told;
    c.talk.start();
    c.talk.toggle();
    await c.talk.ask('anything');
    expect(c.hearing).toHaveLength(1);
    expect(c.answering).toHaveLength(0);
    expect(told).toBe(before);
  });
});
