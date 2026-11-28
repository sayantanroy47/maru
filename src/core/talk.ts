/**
 * Talking with the avatar: a voice in, an answer out.
 *
 * The avatar does not hear and does not think. A host that wants people to
 * talk to it brings two things of its own, a way to turn speech into words
 * and a model to answer them, and `createConversation` does everything in
 * between: it tells the engine what to show at each moment (it listens, it
 * thinks, it answers), keeps the exchanges in order, and makes sure that
 * nothing that goes wrong on the way (a microphone refused, a model that
 * never replies, a person who starts again mid-answer) leaves the avatar
 * stuck or showing the answer to an earlier question.
 *
 *   const talk = createConversation(avatar, {
 *     listen: ({ signal, finish, heard, level }) => recognise(signal, finish, heard, level),
 *     answer: (question, { signal, add, history }) => askTheModel(question, history, signal, add),
 *   });
 *   talk.toggle();   // start listening; again to stop and get the answer
 *
 * It needs nothing from a browser: the two hooks are plain async functions,
 * so the same code drives a browser's speech recognition, a recogniser in a
 * worker, or a test.
 */
import type { AvatarEngine } from './engine';
import type { EmotionId } from './events';

/** Where the conversation is: waiting, hearing the user out, working on the answer, or giving it. */
export type ConversationPhase = 'idle' | 'listening' | 'thinking' | 'speaking';

/** One finished exchange. */
export interface TalkTurn {
  question: string;
  answer: string;
}

/** What `listen` is given to work with. */
export interface ListenIO {
  /**
   * Aborted when the exchange is called off (`cancel()`, a new `start()`,
   * `dispose()`): stop at once and let go of the microphone. Whatever is
   * returned afterwards is ignored.
   */
  signal: AbortSignal;
  /**
   * Aborted when the user has finished speaking (`stop()`, or the longest
   * time allowed has passed): stop recording and resolve with what was heard.
   */
  finish: AbortSignal;
  /** The words recognised so far, the whole of them each time. Optional: it shows them as they come. */
  heard(text: string): void;
  /** How loud the voice is right now, 0 to 1. Optional: it moves with the voice. */
  level(level: number): void;
}

/** What `answer` is given to work with. */
export interface AnswerIO {
  /** Aborted when the exchange is called off: stop generating. Whatever arrives afterwards is ignored. */
  signal: AbortSignal;
  /** More of the answer, as it is generated: added to what there is. */
  add(delta: string): void;
  /** The whole answer so far, in place of what there is. For a model that sends its text whole each time. */
  set(text: string): void;
  /** The exchanges before this one, oldest first, as many as `remember` keeps. */
  history: readonly TalkTurn[];
}

/**
 * What `answer` may resolve with: the whole answer; nothing, when it was all
 * sent through `add` or `set`; or the answer with a feeling to act out as it
 * finishes.
 */
export type AnswerResult = string | void | { text?: string; emotion?: EmotionId };

export interface ConversationOptions {
  /**
   * Speech to words. Open the microphone, report `heard` and `level` as you
   * go if you can, and resolve with what was said (an empty text when nothing
   * was). Left out, there is no microphone and only `ask()` works.
   */
  listen?: (io: ListenIO) => Promise<string>;
  /** Words to an answer. Send it through `add` or `set` as it comes, resolve with it whole, or both. */
  answer: (question: string, io: AnswerIO) => Promise<AnswerResult>;
  /** How many past exchanges are kept and handed to `answer`. 8 by default; 0 keeps none. */
  remember?: number;
  /** The longest it listens to one utterance before taking what it has. 30 s by default; 0 has no limit. */
  maxListenMs?: number;
  /** The longest it waits for an answer to arrive or to carry on. 60 s by default; 0 has no limit. */
  maxAnswerMs?: number;
  /** Called with each finished exchange. */
  onTurn?: (turn: TalkTurn) => void;
  /** Called when listening or answering failed, with what was thrown. The conversation is back to idle by then. */
  onError?: (error: unknown, during: 'listening' | 'answering') => void;
  /** Timers to use in place of `setTimeout` and `clearTimeout`: for tests. */
  timers?: { set(run: () => void, ms: number): unknown; clear(handle: unknown): void };
}

export interface Conversation {
  /** Where the conversation is now. */
  readonly phase: ConversationPhase;
  /** The exchanges so far, oldest first, as many as `remember` keeps. */
  readonly history: readonly TalkTurn[];
  /** Start listening. Anything going on (an answer still arriving, an earlier utterance) is called off first. */
  start(): void;
  /** The user has finished speaking: take what was heard and answer it. Does nothing unless it is listening. */
  stop(): void;
  /** Call the exchange off: stop listening or answering, and show nothing more of it. */
  cancel(): void;
  /** One button for all of it: starts when idle, stops when listening, calls off an answer that is on its way. */
  toggle(): void;
  /** Answer a question that was typed rather than spoken. Resolves when the answer is complete or called off. */
  ask(question: string): Promise<void>;
  /** Forget the exchanges so far. */
  forget(): void;
  /** Be told when `phase` or `history` changes. Returns the way to stop being told. */
  subscribe(listener: () => void): () => void;
  /** Call off anything going on and stop for good. */
  dispose(): void;
}

const DEFAULT_REMEMBER = 8;
const DEFAULT_LISTEN_MS = 30_000;
const DEFAULT_ANSWER_MS = 60_000;
/** After the user has finished speaking, the recogniser has this long to hand its words over. */
const WRAP_UP_MS = 8_000;
/**
 * How often the engine is told the exchange is still alive. The engine gives
 * up by itself on an exchange it hears nothing about (its `listenTimeoutMs`
 * and `answerTimeoutMs`), which is right when this code has died and wrong
 * when a recogniser is simply quiet.
 */
const HEARTBEAT_MS = 2_000;

interface Exchange {
  id: string;
  /** Called off altogether. */
  off: AbortController;
  /** The user has finished speaking. */
  done: AbortController;
  limit: unknown;
  beat: unknown;
  answer: string;
  settle: (() => void) | null;
}

/**
 * A conversation with the avatar, driven by the host's own recogniser and
 * model. It never throws: a hook that throws or rejects ends the exchange,
 * shows that something went wrong, and is reported through `onError`.
 */
export function createConversation(engine: AvatarEngine, options: ConversationOptions): Conversation {
  const given: Partial<ConversationOptions> = options !== null && typeof options === 'object' ? options : {};
  const listen = typeof given.listen === 'function' ? given.listen : null;
  const answer = typeof given.answer === 'function' ? given.answer : null;
  const remember = wholeNumber(given.remember, DEFAULT_REMEMBER);
  const maxListenMs = wholeNumber(given.maxListenMs, DEFAULT_LISTEN_MS);
  const maxAnswerMs = wholeNumber(given.maxAnswerMs, DEFAULT_ANSWER_MS);
  const timers = given.timers ?? {
    set: (run: () => void, ms: number): unknown => setTimeout(run, ms),
    clear: (handle: unknown): void => clearTimeout(handle as ReturnType<typeof setTimeout>),
  };

  let phase: ConversationPhase = 'idle';
  let current: Exchange | null = null;
  let history: readonly TalkTurn[] = [];
  let count = 0;
  let disposed = false;
  const listeners = new Set<() => void>();

  const quietly = (run: () => void): void => {
    try {
      run();
    } catch (error) {
      if (typeof console !== 'undefined') console.error('[maru] a conversation callback threw:', error);
    }
  };
  const changed = (): void => {
    for (const listener of [...listeners]) quietly(listener);
  };
  const setPhase = (next: ConversationPhase): void => {
    if (phase === next) return;
    phase = next;
    changed();
  };

  /** Stop an exchange's timers and tell its hooks to let go. It is no longer the current one. */
  const release = (exchange: Exchange): void => {
    timers.clear(exchange.limit);
    timers.clear(exchange.beat);
    exchange.limit = exchange.beat = undefined;
    if (current === exchange) current = null;
    if (!exchange.off.signal.aborted) exchange.off.abort();
    const settle = exchange.settle;
    exchange.settle = null;
    settle?.();
  };

  /** Call off whatever is going on, and say so to the engine. */
  const callOff = (): void => {
    const exchange = current;
    if (!exchange) return;
    release(exchange);
    engine.send({ type: 'talk_end', id: exchange.id });
  };

  const begin = (): Exchange => {
    callOff();
    const exchange: Exchange = {
      id: `conversation-${++count}`,
      off: new AbortController(),
      done: new AbortController(),
      limit: undefined,
      beat: undefined,
      answer: '',
      settle: null,
    };
    current = exchange;
    return exchange;
  };

  /** Keep telling the engine the exchange is alive, with an event that changes nothing. */
  const heartbeat = (exchange: Exchange, beat: () => void): void => {
    timers.clear(exchange.beat);
    const tick = (): void => {
      if (current !== exchange) return;
      beat();
      exchange.beat = timers.set(tick, HEARTBEAT_MS);
    };
    exchange.beat = timers.set(tick, HEARTBEAT_MS);
  };

  const fail = (exchange: Exchange, error: unknown, during: 'listening' | 'answering'): void => {
    if (current !== exchange) return;
    release(exchange);
    engine.send({ type: 'talk_end', id: exchange.id, problem: true });
    setPhase('idle');
    const report = given.onError;
    if (typeof report === 'function') quietly(() => report(error, during));
  };

  /** The exchange ended with nothing to show: nothing was said, or the answer was empty. */
  const fizzle = (exchange: Exchange): void => {
    if (current !== exchange) return;
    release(exchange);
    engine.send({ type: 'talk_end', id: exchange.id });
    setPhase('idle');
  };

  const reply = (exchange: Exchange, question: string): void => {
    if (current !== exchange) return;
    if (!answer) {
      fail(exchange, new Error('no answer function was given'), 'answering');
      return;
    }
    setPhase('thinking');
    engine.send({ type: 'answer_start', id: exchange.id });
    heartbeat(exchange, () =>
      // Nothing to read yet (no text, or only the blank lines a model may open with) is still thinking.
      engine.send(exchange.answer.trim() === '' ? { type: 'answer_start', id: exchange.id } : { type: 'answer', id: exchange.id, text: exchange.answer }),
    );
    const waitLonger = (): void => {
      timers.clear(exchange.limit);
      if (maxAnswerMs > 0) exchange.limit = timers.set(() => fail(exchange, new Error('the answer did not arrive in time'), 'answering'), maxAnswerMs);
    };
    waitLonger();
    const show = (text: string): void => {
      if (current !== exchange || typeof text !== 'string') return;
      exchange.answer = text;
      if (text.trim() === '') return;
      setPhase('speaking');
      engine.send({ type: 'answer', id: exchange.id, text });
      waitLonger();
    };
    const io: AnswerIO = {
      signal: exchange.off.signal,
      add: (delta) => show(exchange.answer + (typeof delta === 'string' ? delta : '')),
      set: show,
      history,
    };
    let pending: Promise<AnswerResult>;
    try {
      pending = Promise.resolve(answer(question, io));
    } catch (error) {
      fail(exchange, error, 'answering');
      return;
    }
    pending.then(
      (result) => {
        if (current !== exchange) return;
        const whole = typeof result === 'string' ? result : result && typeof result.text === 'string' ? result.text : exchange.answer;
        const emotion = result && typeof result === 'object' ? result.emotion : undefined;
        const text = whole.trim();
        if (text === '') {
          fizzle(exchange);
          return;
        }
        release(exchange);
        engine.send({ type: 'answer_end', id: exchange.id, text });
        // The feeling goes separately: a name the engine does not know then costs the feeling, not the answer.
        if (typeof emotion === 'string') engine.send({ type: 'express', emotion });
        const turn: TalkTurn = { question, answer: text };
        history = remember > 0 ? [...history, turn].slice(-remember) : [];
        // The answer is up for as long as it takes to read; the conversation is ready for the next thing said.
        phase = 'idle';
        changed();
        const told = given.onTurn;
        if (typeof told === 'function') quietly(() => told(turn));
      },
      (error: unknown) => fail(exchange, error, 'answering'),
    );
  };

  const start = (): void => {
    if (disposed) return;
    if (!listen) {
      const report = given.onError;
      if (typeof report === 'function') quietly(() => report(new Error('no listen function was given'), 'listening'));
      return;
    }
    const exchange = begin();
    setPhase('listening');
    engine.send({ type: 'listen_start', id: exchange.id });
    heartbeat(exchange, () => {
      // A level is how loud it is now, and each one is passed on as it comes. The
      // beat only says the exchange is alive: sending the last level again would
      // bring back a sound long since over, and the ears would pulse in silence.
      if (phase === 'listening') engine.send({ type: 'listen_level', id: exchange.id, level: 0 });
    });
    const finish = (): void => {
      if (current !== exchange || exchange.done.signal.aborted) return;
      exchange.done.abort();
      timers.clear(exchange.limit);
      exchange.limit = timers.set(() => fail(exchange, new Error('the recogniser did not hand its words over'), 'listening'), WRAP_UP_MS);
    };
    if (maxListenMs > 0) exchange.limit = timers.set(finish, maxListenMs);
    const io: ListenIO = {
      signal: exchange.off.signal,
      finish: exchange.done.signal,
      heard: (text) => {
        if (current === exchange && phase === 'listening' && typeof text === 'string') engine.send({ type: 'heard', id: exchange.id, text });
      },
      level: (level) => {
        if (current !== exchange || phase !== 'listening') return;
        engine.send({ type: 'listen_level', id: exchange.id, level: typeof level === 'number' && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0 });
      },
    };
    let pending: Promise<string>;
    try {
      pending = Promise.resolve(listen(io));
    } catch (error) {
      fail(exchange, error, 'listening');
      return;
    }
    pending.then(
      (said) => {
        if (current !== exchange) return;
        timers.clear(exchange.limit);
        exchange.limit = undefined;
        const question = typeof said === 'string' ? said.replace(/\s+/g, ' ').trim() : '';
        engine.send({ type: 'listen_end', id: exchange.id, text: question });
        if (question === '') fizzle(exchange);
        else reply(exchange, question);
      },
      (error: unknown) => fail(exchange, error, 'listening'),
    );
  };

  const stop = (): void => {
    const exchange = current;
    if (disposed || !exchange || phase !== 'listening' || exchange.done.signal.aborted) return;
    exchange.done.abort();
    timers.clear(exchange.limit);
    exchange.limit = timers.set(() => fail(exchange, new Error('the recogniser did not hand its words over'), 'listening'), WRAP_UP_MS);
  };

  const cancel = (): void => {
    if (!current) return;
    callOff();
    setPhase('idle');
  };

  return {
    get phase() {
      return phase;
    },
    get history() {
      return history;
    },
    start,
    stop,
    cancel,
    toggle() {
      if (disposed) return;
      if (current === null) start();
      else if (phase === 'listening') stop();
      else cancel();
    },
    ask(question) {
      const text = typeof question === 'string' ? question.replace(/\s+/g, ' ').trim() : '';
      if (disposed || text === '') return Promise.resolve();
      const exchange = begin();
      return new Promise<void>((resolve) => {
        exchange.settle = resolve;
        reply(exchange, text);
      });
    },
    forget() {
      if (history.length === 0) return;
      history = [];
      changed();
    },
    subscribe(listener) {
      if (typeof listener !== 'function') return () => undefined;
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    dispose() {
      if (disposed) return;
      cancel();
      disposed = true;
      listeners.clear();
    },
  };
}

function wholeNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
}
