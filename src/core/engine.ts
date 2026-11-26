import {
  EMOTION_MS,
  MAX_ANSWER_CHARS,
  MAX_SPEECH_CHARS,
  PASTIME_MOODS,
  type AvatarEvent,
  type AvatarSnapshot,
  type AvatarView,
  type BaseState,
  type Emotion,
  type EmotionId,
  type NeedsReason,
  type TalkPhase,
  type Tracked,
  type ReactionType,
  type ToolKind,
} from './events';
import { NEUTRAL_LIFE, afterPastime, copyLife, feel, lifeMood, passTime, sanitizeLife, type AvatarLife, type Rest } from './life';
import { addedFeelingLift, addedFeelingMs, isFeeling, isPastime } from './registry';

export interface EngineOptions {
  /** Clock in milliseconds. Defaults to `performance.now()`. */
  now?: () => number;
  /** The time of day, for morning and night. Defaults to the system clock. */
  wallClock?: () => Date;
  /** Doze off after this long with no user or agent activity. Tired, it goes sooner. */
  sleepAfterMs?: number;
  /** Keep looking at the composer this long after the last keystroke. */
  watchMs?: number;
  /** A state must be shown at least this long before a calmer one replaces it. */
  minHoldMs?: number;
  /** A tool's electron stays at least this long, so 50 ms calls are still seen. */
  minToolMs?: number;
  /** A failed tool's electron lingers this long after it ends. */
  failedToolMs?: number;
  /** Half-life of the activity energy. */
  energyHalfLifeMs?: number;
  /** The most tool calls and subagents tracked at once (512 at most); beyond that the oldest is dropped. */
  maxTools?: number;
  maxSubagents?: number;
  /** Half-life of how hard the user is typing. */
  typingHalfLifeMs?: number;
  /** How much each sign of life from the agent adds to the activity energy, 0 to 1. */
  energyPerEvent?: number;
  /**
   * A second verdict (`turn_done`, `turn_failed`, `turn_stopped`) this soon
   * after a turn ended is the same one sent twice, and counts once. 0 counts
   * every one.
   */
  verdictDedupeMs?: number;
  /** How long it looks drowsy before it drops off: the last stretch of `sleepAfterMs`, at most 30% of it. */
  drowsyMs?: number;
  /** This many pokes within `pokeWindowMs` make it dizzy. */
  pokesForDizzy?: number;
  pokeWindowMs?: number;
  /**
   * Give up on a turn the harness never ended. With a turn, tool call or
   * subagent still open and nothing at all heard from the agent for this
   * long, everything open is closed quietly, as `turn_stopped` would, and
   * `onStuck` is told. It never gives up while it is waiting on the user or
   * offline. 0, the default, never gives up: set it to longer than the
   * longest silence your harness can have while it is really working (a tool
   * that runs for ten minutes without a `tool_progress`).
   */
  stuckAfterMs?: number;
  /**
   * How long each reaction plays, in milliseconds (100 to 10 000). Any left
   * out keep their own. An `express` takes its length from the event.
   */
  reactionMs?: Partial<Record<Exclude<ReactionType, 'express'>, number>>;
  /**
   * Stop listening by itself when the microphone has been open this long with
   * nothing heard and no level reported: a recogniser that died must not leave
   * it listening for ever. 0 never stops.
   */
  listenTimeoutMs?: number;
  /** Give up on an answer that has not moved for this long (while thinking, or part-way through). 0 never gives up. */
  answerTimeoutMs?: number;
  /** Its inner life to start from: what `getLife()` returned last time. */
  life?: Partial<AvatarLife>;
  /**
   * Called for an event the engine could not use: no `type`, an unknown one,
   * a tool call without an id. Such events are ignored; this is how you find
   * out about them.
   */
  onInvalid?: (event: unknown, problem: string) => void;
  /**
   * Called when it gave up on a turn that had gone quiet for `stuckAfterMs`,
   * with what it believed was still open at that moment.
   */
  onStuck?: (diagnosis: EngineDiagnosis) => void;
}

type Timings = Required<
  Pick<
    EngineOptions,
    | 'sleepAfterMs'
    | 'watchMs'
    | 'minHoldMs'
    | 'minToolMs'
    | 'failedToolMs'
    | 'energyHalfLifeMs'
    | 'maxTools'
    | 'maxSubagents'
    | 'typingHalfLifeMs'
    | 'energyPerEvent'
    | 'verdictDedupeMs'
    | 'drowsyMs'
    | 'pokesForDizzy'
    | 'pokeWindowMs'
    | 'stuckAfterMs'
    | 'listenTimeoutMs'
    | 'answerTimeoutMs'
  >
>;

const DEFAULTS: Timings = {
  sleepAfterMs: 1_800_000,
  watchMs: 1_500,
  minHoldMs: 300,
  minToolMs: 450,
  failedToolMs: 700,
  energyHalfLifeMs: 3_000,
  maxTools: 64,
  maxSubagents: 32,
  typingHalfLifeMs: 500,
  energyPerEvent: 0.6,
  verdictDedupeMs: 800,
  drowsyMs: 60_000,
  pokesForDizzy: 4,
  pokeWindowMs: 2_500,
  stuckAfterMs: 0,
  listenTimeoutMs: 15_000,
  answerTimeoutMs: 30_000,
};

/** The smallest value each timing may take, so none can divide by zero. */
const FLOORS: Timings = {
  sleepAfterMs: 1_000,
  watchMs: 0,
  minHoldMs: 0,
  minToolMs: 0,
  failedToolMs: 0,
  energyHalfLifeMs: 50,
  maxTools: 1,
  maxSubagents: 1,
  typingHalfLifeMs: 50,
  energyPerEvent: 0,
  verdictDedupeMs: 0,
  drowsyMs: 1,
  pokesForDizzy: 2,
  pokeWindowMs: 100,
  stuckAfterMs: 0,
  listenTimeoutMs: 0,
  answerTimeoutMs: 0,
};

/** The largest value each may take, where one is needed to keep what it tracks bounded. */
const CEILINGS: Partial<Timings> = {
  maxTools: 512,
  maxSubagents: 512,
  energyPerEvent: 1,
  verdictDedupeMs: 5_000,
  pokesForDizzy: 50,
};

/** Anything shorter is a mistake: it would give up between two ordinary events. */
const MIN_STUCK_MS = 1_000;
const REACTION_MS_RANGE = [100, 10_000] as const;

/** Higher wins. A higher state replaces a lower one immediately. */
const PRIORITY: Record<BaseState, number> = {
  sleeping: 0,
  idle: 1,
  watching: 2,
  thinking: 3,
  streaming: 4,
  working: 5,
  compacting: 6,
  offline: 7,
  needs_input: 8,
};

const REACTION: Record<ReactionType, { ms: number; priority: number }> = {
  ack: { ms: 450, priority: 1 },
  poke: { ms: 550, priority: 1 },
  pet: { ms: 700, priority: 1 },
  tool_failed: { ms: 650, priority: 2 },
  wake: { ms: 700, priority: 2 },
  dizzy: { ms: 1_800, priority: 3 },
  express: { ms: 1_700, priority: 3 },
  done: { ms: 1_500, priority: 4 },
  celebrate: { ms: 3_000, priority: 4 },
  failed: { ms: 1_900, priority: 5 },
};

const DEFAULT_REACTION_MS = Object.fromEntries(
  (Object.keys(REACTION) as ReactionType[]).map((type) => [type, REACTION[type].ms]),
) as Record<ReactionType, number>;

const TOOL_KINDS: readonly ToolKind[] = ['read', 'search', 'edit', 'shell', 'web', 'other'];

/** Every event the engine understands, and the ones that need an `id`. */
const EVENT_TYPES: ReadonlySet<string> = new Set<AvatarEvent['type']>([
  'user_typing',
  'user_active',
  'message_sent',
  'thinking_start',
  'thinking_end',
  'stream_start',
  'stream_delta',
  'stream_end',
  'activity',
  'turn_done',
  'turn_failed',
  'turn_stopped',
  'tool_start',
  'tool_progress',
  'tool_end',
  'subagent_start',
  'subagent_end',
  'needs_input',
  'input_resolved',
  'compact_start',
  'compact_end',
  'offline',
  'online',
  'celebrate',
  'express',
  'pastime',
  'superpower',
  'pastime_end',
  'life',
  'say',
  'hush',
  'listen_start',
  'listen_level',
  'heard',
  'listen_end',
  'answer_start',
  'answer',
  'answer_end',
  'talk_end',
  'power_up',
  'power_down',
  'sleep',
  'reset',
  'wake',
  'poke',
  'pet',
  'flick',
]);
const NEEDS_ID: ReadonlySet<string> = new Set(['tool_start', 'tool_end', 'subagent_start', 'subagent_end']);
/** Bookkeeping events: they are not signs of anyone being there, so they wake nothing. */
const PASSIVE: ReadonlySet<string> = new Set(['pastime_end', 'life']);

/**
 * A reasonable guess at what kind of work a tool does, from its name. A
 * convenience for trying things out; in a real integration, say what each
 * tool is.
 */
export function guessToolKind(name: string): ToolKind {
  const n = name.toLowerCase();
  if (/(web|fetch|http|browse|url|search_web|websearch)/.test(n)) return 'web';
  if (/(grep|glob|find|search|list|ls\b|query)/.test(n)) return 'search';
  if (/(edit|write|patch|apply|replace|create|delete|rename|move)/.test(n)) return 'edit';
  if (/(bash|shell|exec|run|terminal|command|powershell|test|build)/.test(n)) return 'shell';
  if (/(read|open|view|cat|get|load)/.test(n)) return 'read';
  return 'other';
}

/** How often the time of day is read. */
const WALL_CLOCK_EVERY_MS = 20_000;
/** A listener that keeps sending events cannot spin the engine for ever. */
const MAX_QUEUED_EVENTS = 1_000;
/** Requests waiting on the user that are tracked by id; beyond this the oldest is forgotten. */
const MAX_PENDING_REQUESTS = 64;
/**
 * A clock that jumps back further than this (a wall clock being corrected) is
 * taken up from where it was, instead of freezing time until it catches up.
 */
const CLOCK_REWIND_MS = 1_000;
/**
 * A time given with an event that is this far ahead of the engine's clock is
 * from another clock (an epoch time where the clock is `performance.now()`),
 * and would freeze time for years. The clock is used instead.
 */
const MAX_AHEAD_MS = 60_000;

const defaultNow = (): number =>
  typeof performance !== 'undefined' ? performance.now() : Date.now();

/** What the engine knows, in a form meant for a person debugging an integration. */
export interface EngineDiagnosis {
  state: BaseState;
  /** Why it is showing that state. */
  why: string;
  /** How long the current turn has been open, or null. */
  turnOpenForMs: number | null;
  runningTools: string[];
  runningSubagents: string[];
  /** Requests waiting on the user, by id; unnamed ones are counted as `(unnamed)`. */
  pendingRequests: string[];
  /** The last event it accepted. */
  lastEvent: string | null;
  /** How many events it has ignored because it could not use them. */
  ignoredEvents: number;
  /** How many times it gave up on a turn that had gone quiet for `stuckAfterMs`. */
  gaveUp: number;
  /** Where an exchange with the user has got to, and its id; null when there is none. */
  talk: { phase: TalkPhase; id: string; forMs: number } | null;
}

/**
 * Turns a stream of harness events into one honest state at a time.
 *
 * Facts (what is running, what is pending) are updated immediately. The state
 * that is *shown* follows them with two rules: more urgent states take over at
 * once, calmer states wait out a short minimum hold so the avatar never flickers.
 *
 * It is built to be hard to break: events it cannot use are ignored and
 * reported, time never runs backwards, a listener that throws does not stop
 * the others, events sent from inside a listener are handled in order, and
 * the number of things it tracks is bounded.
 */
export class AvatarEngine {
  private readonly clock: () => number;
  private readonly wallClock: () => Date;
  private readonly onInvalid: EngineOptions['onInvalid'];
  private readonly onStuck: EngineOptions['onStuck'];
  private readonly opts: Timings;
  /** How long each reaction plays. */
  private readonly reactionMs: Record<ReactionType, number>;

  private thinking = false;
  private streaming = false;
  private offline = false;
  private compacting = false;
  private forcedSleep = false;
  private pastimeAsk: AvatarView['pastimeAsk'] = null;
  private superAsk: AvatarView['superAsk'] = null;
  private tools = new Map<string, Tracked>();
  private subagents = new Map<string, Tracked>();
  /** The lists `read` hands out, rebuilt only when what is tracked changes. */
  private toolList: readonly Tracked[] | null = null;
  private subagentList: readonly Tracked[] | null = null;
  private needs: { since: number; reason: NeedsReason; pending: Set<string> } | null = null;
  private turnSince: number | null = null;
  private lastVerdictAt = -Infinity;

  private lastAt: number;
  /** Added to the clock after it jumped back, so time keeps moving forward. */
  private clockOffset = 0;
  private lastActivityAt: number;
  /** The last anything was heard from the agent: what `stuckAfterMs` is counted from. */
  private agentAt: number;
  private gaveUp = 0;
  /**
   * When it last woke itself for a pastime, or finished one: it is awake and
   * busy with its own life, though nobody is about. Keeps it awake like
   * activity does, without counting as anyone being there.
   */
  private stirredAt = -Infinity;
  /** The last sign of anyone, including a pointer moving while it slept. */
  private presentAt = -Infinity;
  private lastTypingAt = -Infinity;
  private energyValue = 0;
  private energyAt = 0;
  private typingValue = 0;
  private typingAt = 0;
  private powered = false;
  private poweredSince = -Infinity;
  private emotion: EmotionId | null = null;

  private life: AvatarLife;
  private lifeAt: number;
  private hour = 12;
  private day = '';
  private wallAt = -Infinity;

  private shown: { state: BaseState; since: number };
  private reaction: { type: ReactionType; since: number; until: number } | null = null;
  /** What it is saying over its head. */
  private speech: { text: string; since: number; until: number } | null = null;
  /** The exchange with the user that is going on. */
  private talk: Talk | null = null;
  /** Counts exchanges that were given no id, so each still has one of its own. */
  private talks = 0;
  /** The last few exchanges that ended, by id. */
  private endedTalks: string[] = [];
  /** The exchange as of the last update, to notice when one ends. */
  private talkWas: string | null = null;
  private pokes: number[] = [];
  private pokeDir = 0;

  private snapshot: AvatarSnapshot;
  private listeners = new Set<() => void>();
  private dispatching = false;
  private queue: [AvatarEvent, number][] = [];
  private lastEvent: string | null = null;
  private ignored = 0;

  constructor(given: EngineOptions = {}) {
    const options: EngineOptions = given !== null && typeof given === 'object' ? given : {};
    this.clock = typeof options.now === 'function' ? options.now : defaultNow;
    this.wallClock = typeof options.wallClock === 'function' ? options.wallClock : () => new Date();
    this.onInvalid = typeof options.onInvalid === 'function' ? options.onInvalid : undefined;
    this.onStuck = typeof options.onStuck === 'function' ? options.onStuck : undefined;
    this.opts = { ...DEFAULTS };
    this.reactionMs = { ...DEFAULT_REACTION_MS };
    this.applyOptions(options);
    let first = Number.NaN;
    try {
      first = this.clock();
    } catch {
      // A clock that throws is treated like one that returns nonsense.
    }
    const at = Number.isFinite(first) ? first : 0;
    this.lastAt = at;
    this.lastActivityAt = at;
    this.agentAt = at;
    this.lifeAt = at;
    this.life = sanitizeLife(options.life, NEUTRAL_LIFE);
    this.shown = { state: 'idle', since: at };
    this.readWallClock(at);
    this.snapshot = this.buildSnapshot();
  }

  /** The engine's clock. Renderers should use this so times line up. */
  now(): number {
    return this.time(this.stamp(undefined), false);
  }

  setOptions(options: Omit<EngineOptions, 'now' | 'wallClock' | 'life' | 'onInvalid' | 'onStuck'>): void {
    if (options === null || typeof options !== 'object') return;
    this.applyOptions(options);
    this.tick();
  }

  subscribe = (listener: () => void): (() => void) => {
    if (typeof listener !== 'function') return () => false;
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Stable between changes; safe for `useSyncExternalStore`. */
  getSnapshot = (): AvatarSnapshot => this.snapshot;

  /** Its inner life as it stands. Save this, and pass it back as the `life` option next time. */
  getLife(): AvatarLife {
    return copyLife(this.life);
  }

  /**
   * Tell the engine something happened. An event it cannot use (no type, an
   * unknown one, a tool call without an id) is ignored and reported through
   * `onInvalid`; it never throws.
   */
  send(event: AvatarEvent, at?: number): void {
    let problem: string | null;
    try {
      problem = problemWith(event);
    } catch {
      // An object whose fields throw when read.
      problem = 'could not be read';
    }
    if (problem !== null) {
      this.reject(event, problem);
      return;
    }
    const when = this.stamp(at);
    // Sent from inside a listener: handle it once the current event is done.
    if (this.dispatching) {
      if (this.queue.length < MAX_QUEUED_EVENTS) this.queue.push([event, when]);
      else this.ignored++;
      return;
    }
    this.dispatching = true;
    try {
      this.safely(event, when);
      this.drain();
    } finally {
      this.dispatching = false;
      this.queue.length = 0;
    }
  }

  /**
   * Wake from a nap of its own accord, to do something for itself (the
   * animator calls this when a pastime is due). Unlike an event it is not
   * activity: nobody is about, so `lastActivityAt` stays where it was and it
   * dozes off again on the usual timer. Ignored unless it is asleep from
   * inactivity: never against a `sleep` request.
   */
  stir(at?: number): void {
    if (this.dispatching || this.forcedSleep || this.shown.state !== 'sleeping') return;
    this.stirredAt = this.time(this.stamp(at), false);
    this.tick(at);
  }

  /**
   * Advance time-driven changes: reactions expiring, held states releasing,
   * finished tools leaving, falling asleep. Call it regularly (the renderer
   * does so every frame).
   */
  tick(at?: number): void {
    if (this.dispatching) return;
    const when = this.stamp(at);
    this.dispatching = true;
    try {
      this.update(this.time(when, true));
      this.drain();
    } finally {
      this.dispatching = false;
      this.queue.length = 0;
    }
  }

  /** Full view for one frame. Does not mutate; call `tick` first. */
  read(at?: number): AvatarView {
    const when = this.time(this.stamp(at), false);
    const tools = (this.toolList ??= [...this.tools.values()]);
    let toolKind: ToolKind | null = null;
    let toolProp: string | null = null;
    let newest = -Infinity;
    for (let i = 0; i < tools.length; i++) {
      const tool = tools[i] as Tracked;
      if (tool.endedAt === null && tool.since >= newest) {
        newest = tool.since;
        toolKind = tool.kind;
        toolProp = tool.prop;
      }
    }
    // Spelled out rather than spread: one allocation, every field in the object itself.
    const snapshot = this.snapshot;
    return {
      state: snapshot.state,
      reaction: snapshot.reaction,
      toolCount: snapshot.toolCount,
      subagentCount: snapshot.subagentCount,
      needsReason: snapshot.needsReason,
      powered: snapshot.powered,
      mood: snapshot.mood,
      speech: snapshot.speech,
      now: when,
      speechSince: this.speech?.since ?? 0,
      speechUntil: this.speech?.until ?? 0,
      talk: snapshot.talk,
      talkText: snapshot.talkText,
      talkSince: this.talk?.since ?? 0,
      talkStreaming: snapshot.talkStreaming,
      talkLevel: this.talk ? this.talk.level * 0.5 ** (Math.max(0, when - this.talk.levelAt) / LEVEL_HALF_LIFE_MS) : 0,
      stateSince: this.shown.since,
      reactionSince: this.reaction?.since ?? 0,
      reactionUntil: this.reaction?.until ?? 0,
      tools,
      subagents: (this.subagentList ??= [...this.subagents.values()]),
      toolKind,
      toolProp,
      needsSince: this.needs?.since ?? null,
      energy: this.energy(when),
      turnSince: this.turnSince,
      lastActivityAt: Math.max(this.lastActivityAt, this.presentAt),
      drowsiness: this.drowsiness(when),
      typing: this.typing(when),
      poweredSince: this.poweredSince,
      emotion: this.reaction?.type === 'express' ? this.emotion : null,
      pastimeAsk: this.pastimeAsk,
      superAsk: this.superAsk,
      pokeDir: this.pokeDir,
      life: copyLife(this.life),
      hour: this.hour,
      day: this.day,
    };
  }

  /**
   * What it is showing and why, with everything it believes is still open.
   * For the moment an integration looks stuck: an avatar that thinks for ever
   * usually has a turn that was never ended, and this says so.
   */
  explain(at?: number): EngineDiagnosis {
    const when = this.time(this.stamp(at), false);
    const running = (map: Map<string, Tracked>): string[] =>
      [...map.values()].filter((item) => item.endedAt === null).map((item) => item.id);
    const runningTools = running(this.tools);
    const runningSubagents = running(this.subagents);
    const pendingRequests = this.needs ? (this.needs.pending.size > 0 ? [...this.needs.pending] : ['(unnamed)']) : [];
    const state = this.shown.state;
    let why: string;
    if (this.needs) why = `waiting on the user (${this.needs.reason}); it clears on input_resolved or when the turn ends`;
    else if (this.offline) why = 'offline was sent and online has not been';
    else if (this.compacting) why = 'compact_start was sent and compact_end has not been';
    else if (runningTools.length > 0) why = `tool calls are running: ${runningTools.join(', ')}; each needs a tool_end with the same id`;
    else if (this.streaming) why = 'stream_start was sent and stream_end has not been';
    else if (this.thinking) why = 'thinking_start was sent and thinking_end has not been';
    else if (this.turnSince !== null) {
      why =
        runningSubagents.length > 0
          ? `a turn is open and subagents are running: ${runningSubagents.join(', ')}`
          : 'a turn is open with nothing running: it stays that way until turn_done, turn_failed or turn_stopped is sent';
    } else if (state === 'sleeping') why = this.forcedSleep ? 'sleep was sent' : 'nothing has happened for a while';
    else if (state === 'watching') why = 'the user is typing';
    else why = 'no turn is open';
    return {
      state,
      why,
      turnOpenForMs: this.turnSince === null ? null : Math.max(0, when - this.turnSince),
      runningTools,
      runningSubagents,
      pendingRequests,
      lastEvent: this.lastEvent,
      ignoredEvents: this.ignored,
      gaveUp: this.gaveUp,
      talk: this.talk ? { phase: this.talk.phase, id: this.talk.id, forMs: Math.max(0, when - this.talk.since) } : null,
    };
  }

  // ── internals ───────────────────────────────────────────────────────────

  private applyOptions(options: EngineOptions): void {
    for (const key of Object.keys(DEFAULTS) as (keyof Timings)[]) {
      const value = options[key];
      // Anything that is not a usable number is left as it was.
      if (typeof value === 'number' && Number.isFinite(value)) {
        this.opts[key] = Math.min(CEILINGS[key] ?? Infinity, Math.max(FLOORS[key], value));
      }
    }
    this.opts.pokesForDizzy = Math.round(this.opts.pokesForDizzy);
    // Off at 0; on, never so short that it gives up between two ordinary events.
    if (this.opts.stuckAfterMs > 0) this.opts.stuckAfterMs = Math.max(MIN_STUCK_MS, this.opts.stuckAfterMs);
    const reactions: unknown = options.reactionMs;
    if (reactions !== null && typeof reactions === 'object') {
      for (const type of Object.keys(REACTION) as ReactionType[]) {
        const ms = (reactions as Record<string, unknown>)[type];
        if (type !== 'express' && typeof ms === 'number' && Number.isFinite(ms)) {
          this.reactionMs[type] = clamp(ms, REACTION_MS_RANGE[0], REACTION_MS_RANGE[1]);
        }
      }
    }
  }

  /** A usable time: finite, and never earlier than the last one acted on. */
  private time(at: number, advance: boolean): number {
    const when = Number.isFinite(at) ? Math.max(at, this.lastAt) : this.lastAt;
    if (advance) this.lastAt = when;
    return when;
  }

  /** The clock now, on the engine's own time line. */
  private clockNow(): number {
    let raw: number;
    try {
      raw = this.clock();
    } catch {
      return this.lastAt;
    }
    if (!Number.isFinite(raw)) return this.lastAt;
    const at = raw + this.clockOffset;
    // The clock was set back: carry on from where time had got to.
    if (at < this.lastAt - CLOCK_REWIND_MS) {
      this.clockOffset += this.lastAt - at;
      return this.lastAt;
    }
    return at;
  }

  /**
   * The time for something given `at`, or happening now. Not yet checked
   * against the last one.
   *
   * A given `at` is on the engine's own time line: what `now()` and
   * `view.now` return. It is taken as it is, so a time read from the engine
   * and handed back means the same moment. (Until a clock is set back, that
   * is also the clock's own time. After it, a time taken straight from the
   * clock is behind the engine's, and counts as now.)
   */
  private stamp(at: number | undefined): number {
    if (at === undefined) return this.clockNow();
    if (typeof at !== 'number' || !Number.isFinite(at)) return this.lastAt;
    // Far ahead of the clock is a time from some other clock.
    if (at > this.lastAt + MAX_AHEAD_MS) {
      const now = this.clockNow();
      if (at > now + MAX_AHEAD_MS) return now;
    }
    return at;
  }

  /** Handle one event, and if it throws, count it as unusable and carry on. */
  private safely(event: AvatarEvent, at: number): void {
    try {
      this.apply(event, this.time(at, true));
    } catch (error) {
      this.reject(event, `threw while being handled: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** Events sent from inside a listener, in order. */
  private drain(): void {
    for (let next = this.queue.shift(); next; next = this.queue.shift()) this.safely(next[0], next[1]);
  }

  private reject(event: unknown, problem: string): void {
    this.ignored++;
    try {
      this.onInvalid?.(event, problem);
    } catch {
      // A reporter that throws must not take the engine down with it.
    }
  }

  private apply(event: AvatarEvent, at: number): void {
    this.lastEvent = event.type;
    // Anything that is not bookkeeping lifts a sleep request; a pointer moving
    // somewhere else in the window is presence, not a reason to wake.
    if (event.type !== 'sleep' && event.type !== 'user_active' && !PASSIVE.has(event.type)) this.forcedSleep = false;

    switch (event.type) {
      case 'user_typing':
        this.typingValue = Math.min(1, this.typing(at) + 0.3);
        this.typingAt = at;
        this.lastTypingAt = at;
        this.lastActivityAt = at;
        break;
      case 'user_active':
        // Someone is about. Awake, that keeps it awake; asleep, it sleeps on.
        this.presentAt = at;
        if (this.shown.state !== 'sleeping') this.lastActivityAt = at;
        break;
      case 'wake':
        this.lastActivityAt = at;
        break;
      case 'message_sent':
        this.beginTurn(at);
        this.lastTypingAt = -Infinity;
        this.react('ack', at);
        break;

      case 'thinking_start':
        this.beginTurn(at);
        this.thinking = true;
        break;
      case 'thinking_end':
        this.thinking = false;
        this.bump(at);
        break;
      case 'stream_start':
        this.beginTurn(at);
        this.streaming = true;
        break;
      case 'stream_delta':
      case 'activity':
        this.bump(at);
        break;
      case 'stream_end':
        this.streaming = false;
        this.bump(at);
        break;

      case 'turn_done':
      case 'turn_failed':
      case 'turn_stopped': {
        const open = this.turnOpen();
        // The same verdict sent twice counts once.
        if (!open && at - this.lastVerdictAt < this.opts.verdictDedupeMs) break;
        this.endTurn(at);
        this.lastVerdictAt = at;
        if (event.type === 'turn_done') {
          this.react('done', at);
          // Only a turn that was really open is something to be pleased about.
          if (open) feel(this.life, 'turn_done');
        } else if (event.type === 'turn_failed') {
          this.react('failed', at);
          feel(this.life, 'turn_failed');
        }
        break;
      }

      case 'tool_start': {
        this.beginTurn(at);
        const kind = TOOL_KINDS.includes(event.kind as ToolKind) ? (event.kind as ToolKind) : 'other';
        const prop = typeof event.prop === 'string' && event.prop !== '' ? event.prop : null;
        this.track(this.tools, newTracked(String(event.id), kind, at, prop), this.opts.maxTools);
        break;
      }
      case 'tool_progress':
        this.bump(at);
        break;
      case 'tool_end':
        this.endTracked(this.tools, String(event.id), event.ok !== false, at);
        break;

      case 'subagent_start':
        this.track(this.subagents, newTracked(String(event.id), 'other', at), this.opts.maxSubagents);
        this.bump(at);
        break;
      case 'subagent_end':
        this.endTracked(this.subagents, String(event.id), event.ok !== false, at);
        break;

      case 'needs_input': {
        const reason: NeedsReason | null = event.reason === 'question' || event.reason === 'approval' ? event.reason : null;
        // A second request while one is pending keeps the first one's clock,
        // so the escalation does not start over.
        if (this.needs) this.needs.reason = reason ?? this.needs.reason;
        else this.needs = { since: at, reason: reason ?? 'approval', pending: new Set() };
        this.agentAt = at;
        if (event.id !== undefined && event.id !== null) {
          const pending = this.needs.pending;
          const id = String(event.id);
          pending.delete(id);
          // A harness that never resolves what it asks cannot grow this for ever.
          if (pending.size >= MAX_PENDING_REQUESTS) pending.delete(pending.values().next().value as string);
          pending.add(id);
        }
        this.lastActivityAt = at;
        break;
      }
      case 'input_resolved':
        if (this.needs) {
          const named = event.id !== undefined && event.id !== null;
          if (named) this.needs.pending.delete(String(event.id));
          // With ids, it is only free once nothing is left waiting.
          if (!named || this.needs.pending.size === 0) {
            this.needs = null;
            this.react('ack', at);
          }
        }
        this.bump(at);
        break;

      case 'compact_start':
        this.compacting = true;
        this.bump(at);
        break;
      case 'compact_end':
        this.compacting = false;
        this.bump(at);
        break;
      case 'offline':
        if (!this.offline) feel(this.life, 'offline');
        this.offline = true;
        this.lastActivityAt = at;
        break;
      case 'online':
        this.offline = false;
        this.bump(at);
        break;
      case 'celebrate':
        this.lastActivityAt = at;
        if (this.react('celebrate', at)) feel(this.life, 'celebrate');
        break;
      case 'express': {
        this.lastActivityAt = at;
        const ms = typeof event.ms === 'number' && Number.isFinite(event.ms) ? clamp(event.ms, 200, 10_000) : undefined;
        this.show(event.emotion, at, ms);
        break;
      }
      case 'say': {
        // Something to say is attention, like a feeling shown: it wakes it.
        this.lastActivityAt = at;
        const text = speechText(event.text);
        const ms =
          typeof event.ms === 'number' && Number.isFinite(event.ms) ? clamp(event.ms, SPEECH_MS[0], SPEECH_MS[1]) : readingTime(text);
        this.speech = { text, since: at, until: at + ms };
        // It acts the feeling it was given; with none, it perks up as it speaks. Either gives way to anything that matters more.
        if (event.emotion === undefined || event.emotion === null) this.react('ack', at);
        else this.show(event.emotion, at);
        break;
      }
      case 'hush':
        this.speech = null;
        // An answer it has finished giving goes too; one still arriving is the exchange's to end.
        if (this.talk && this.talk.phase === 'speaking' && this.talk.until !== null) this.talk = null;
        break;

      case 'listen_start':
        // A new exchange, whatever came before: speaking over it is how a person interrupts.
        this.lastActivityAt = at;
        this.talk = newTalk(event.id ?? `talk-${++this.talks}`, 'listening', at);
        break;
      case 'listen_level': {
        const talk = this.talkFor(event.id, 'listening', at);
        if (!talk || talk.phase !== 'listening') break;
        talk.level = typeof event.level === 'number' && Number.isFinite(event.level) ? clamp(event.level, 0, 1) : 0;
        talk.levelAt = at;
        talk.lastAt = at;
        break;
      }
      case 'heard': {
        const talk = this.talkFor(event.id, 'listening', at);
        if (!talk || talk.phase !== 'listening') break;
        talk.heard = talkText(event.text, MAX_SPEECH_CHARS);
        talk.lastAt = at;
        break;
      }
      case 'listen_end': {
        const talk = this.talkFor(event.id, 'listening', at);
        if (!talk || talk.phase !== 'listening') break;
        if (typeof event.text === 'string') talk.heard = talkText(event.text, MAX_SPEECH_CHARS);
        // Nothing was said: there is nothing to answer.
        if (typeof event.text === 'string' && talk.heard === '') this.talk = null;
        else this.talkPhase(talk, 'thinking', at);
        break;
      }
      case 'answer_start': {
        const talk = this.talkFor(event.id, 'thinking', at);
        if (!talk) break;
        if (talk.phase !== 'speaking') this.talkPhase(talk, 'thinking', at);
        talk.lastAt = at;
        break;
      }
      case 'answer': {
        const talk = this.talkFor(event.id, 'thinking', at);
        if (!talk) break;
        if (talk.phase !== 'speaking') this.talkPhase(talk, 'speaking', at);
        talk.reply = talkText(event.text, MAX_ANSWER_CHARS);
        talk.until = null;
        talk.lastAt = at;
        break;
      }
      case 'answer_end': {
        const talk = this.talkFor(event.id, 'thinking', at);
        if (!talk) break;
        if (typeof event.text === 'string') talk.reply = talkText(event.text, MAX_ANSWER_CHARS);
        // An answer with nothing in it is no answer.
        if (talk.reply === '') {
          this.talk = null;
          break;
        }
        if (talk.phase !== 'speaking') this.talkPhase(talk, 'speaking', at);
        talk.until = at + clamp(2_500 + talk.reply.length * 60, 4_000, 30_000);
        talk.lastAt = at;
        if (event.emotion !== undefined && event.emotion !== null) this.show(event.emotion, at);
        break;
      }
      case 'talk_end': {
        const talk = this.talk;
        // Only the exchange that is going on can be ended; one that is over already stays over.
        if (!talk || (typeof event.id === 'string' && event.id !== talk.id)) break;
        this.talk = null;
        this.lastActivityAt = at;
        if (event.problem === true) this.show('confused', at);
        break;
      }
      case 'power_up':
        if (!this.powered) this.poweredSince = at;
        this.powered = true;
        this.lastActivityAt = at;
        break;
      case 'power_down':
        if (this.powered) this.poweredSince = at;
        this.powered = false;
        break;
      case 'sleep':
        this.forcedSleep = true;
        break;
      case 'pastime':
        // Asking it to play wakes it, like any attention would.
        this.lastActivityAt = at;
        this.pastimeAsk = {
          name: event.name ?? null,
          version: typeof event.version === 'string' ? event.version : null,
          mood: event.mood ?? null,
          feeling: event.feeling ?? null,
          at,
        };
        break;
      case 'superpower':
        // Asking for one wakes it, like any attention would.
        this.lastActivityAt = at;
        this.forcedSleep = false;
        this.superAsk = { name: typeof event.name === 'string' && event.name !== '' ? event.name : null, at };
        break;
      case 'pastime_end':
        // Having done something for itself, it is up and about for a while.
        this.stirredAt = at;
        afterPastime(this.life, event.name, event.good !== false);
        if (event.greeting === true && this.day !== '') this.life.greeted = this.day;
        break;
      case 'life':
        this.life = sanitizeLife({ ...this.life, ...event.set }, this.life);
        // And look at the clock again: whoever sets its life may have changed the hour too.
        this.wallAt = -Infinity;
        break;
      case 'reset':
        this.clearFacts(at);
        this.tools.clear();
        this.subagents.clear();
        this.toolList = this.subagentList = null;
        this.reaction = null;
        this.speech = null;
        this.talk = null;
        this.pokes = [];
        this.powered = false;
        this.energyValue = 0;
        this.pastimeAsk = null;
        this.superAsk = null;
        this.lastActivityAt = at;
        this.agentAt = at;
        this.lastTypingAt = -Infinity;
        this.shown = { state: 'idle', since: at };
        break;

      case 'poke': {
        this.lastActivityAt = at;
        this.pokeDir = typeof event.dir === 'number' && Number.isFinite(event.dir) ? clamp(event.dir, -1, 1) : 0;
        this.pokes = this.pokes.filter((t) => at - t < this.opts.pokeWindowMs);
        this.pokes.push(at);
        if (this.pokes.length >= this.opts.pokesForDizzy) {
          this.pokes = [];
          if (this.react('dizzy', at)) feel(this.life, 'dizzy');
        } else {
          this.react('poke', at);
        }
        break;
      }
      case 'pet':
        this.lastActivityAt = at;
        if (this.react('pet', at)) feel(this.life, 'pet');
        break;
      case 'flick':
        this.lastActivityAt = at;
        if (this.react('dizzy', at)) feel(this.life, 'dizzy');
        break;
    }

    this.update(at);
  }

  /** Act a feeling out, unless something more important is playing. */
  private show(emotion: EmotionId, at: number, ms: number = addedFeelingMs(emotion) ?? EMOTION_MS[emotion as Emotion]): void {
    if (!this.react('express', at, ms)) return;
    this.emotion = emotion;
    // A feeling a pack added says for itself whether it cheers or saddens.
    const lift = addedFeelingLift(emotion);
    if (CHEERING.has(emotion) || lift === 'cheer') feel(this.life, 'cheered');
    else if (SADDENING.has(emotion) || lift === 'sadden') feel(this.life, 'saddened');
  }

  /**
   * The exchange an event belongs to. With no exchange going on, the event
   * opens one in `phase` (a host that skipped `listen_start`, or typed its
   * question, still gets its answer shown). An event for some other exchange,
   * one that is over, gets none: it is late, and is dropped.
   */
  private talkFor(id: string | undefined, phase: TalkPhase, at: number): Talk | null {
    const talk = this.talk;
    if (talk) return typeof id === 'string' && id !== talk.id ? null : talk;
    // Late for an exchange this engine has already seen the end of.
    if (typeof id === 'string' && this.endedTalks.includes(id)) return null;
    this.lastActivityAt = at;
    return (this.talk = newTalk(id ?? `talk-${++this.talks}`, phase, at));
  }

  private talkPhase(talk: Talk, phase: TalkPhase, at: number): void {
    talk.phase = phase;
    talk.since = at;
    talk.lastAt = at;
    talk.level = 0;
    this.lastActivityAt = at;
  }

  /** Whether anything belonging to a turn is still open. */
  private turnOpen(): boolean {
    return this.turnSince !== null || this.thinking || this.streaming || this.compacting || this.runningCount(this.tools) > 0;
  }

  private beginTurn(at: number): void {
    this.turnSince ??= at;
    this.bump(at);
  }

  private endTurn(at: number): void {
    this.clearFacts(at);
    this.lastActivityAt = at;
  }

  /** Clears the turn. Subagents are left alone: they may outlive the turn. */
  private clearFacts(at: number): void {
    this.thinking = false;
    this.streaming = false;
    this.compacting = false;
    this.needs = null;
    this.turnSince = null;
    for (const tool of this.tools.values()) tool.endedAt ??= at;
  }

  /** Start tracking a tool call or subagent, dropping the oldest if there are too many. */
  private track(map: Map<string, Tracked>, item: Tracked, limit: number): void {
    // Re-using an id replaces the earlier call; it moves to the end so age stays in order.
    map.delete(item.id);
    while (map.size >= limit) {
      const oldest = map.keys().next();
      if (oldest.done) break;
      map.delete(oldest.value);
    }
    map.set(item.id, item);
    this.changed(map);
  }

  /** What is tracked in `map` changed, so the list `read` hands out is stale. */
  private changed(map: Map<string, Tracked>): void {
    if (map === this.tools) this.toolList = null;
    else this.subagentList = null;
  }

  private endTracked(map: Map<string, Tracked>, id: string, ok: boolean, at: number): void {
    const item = map.get(id);
    if (!item || item.endedAt !== null) return;
    item.endedAt = at;
    item.failed = !ok;
    if (!ok) {
      this.react('tool_failed', at);
      feel(this.life, 'tool_failed');
    }
    this.bump(at);
  }

  /** A sign of life from the agent. */
  private bump(at: number): void {
    this.energyValue = Math.min(1, this.energy(at) + this.opts.energyPerEvent);
    this.energyAt = at;
    this.lastActivityAt = at;
    this.agentAt = at;
  }

  /**
   * The harness went quiet with things still open, for `stuckAfterMs`: close
   * them, as a `turn_stopped` would, and here the subagents too, since nothing
   * is coming to end them.
   */
  private giveUp(at: number): void {
    const diagnosis = this.onStuck ? this.explain(at) : null;
    this.clearFacts(at);
    for (const subagent of this.subagents.values()) subagent.endedAt ??= at;
    this.agentAt = at;
    this.gaveUp++;
    if (diagnosis === null) return;
    try {
      this.onStuck?.(diagnosis);
    } catch (error) {
      reportLater(error);
    }
  }

  private energy(at: number): number {
    const elapsed = Math.max(0, at - this.energyAt);
    return this.energyValue * 0.5 ** (elapsed / this.opts.energyHalfLifeMs);
  }

  private typing(at: number): number {
    return this.typingValue * 0.5 ** (Math.max(0, at - this.typingAt) / this.opts.typingHalfLifeMs);
  }

  /** How long it stays awake with nothing happening: worn out, it goes sooner. */
  private sleepAfter(): number {
    return this.opts.sleepAfterMs * (1 - 0.45 * this.life.fatigue);
  }

  /** Since when it has been awake with nothing happening: the last activity, or its own stirring. */
  private awakeFrom(): number {
    return Math.max(this.lastActivityAt, this.stirredAt);
  }

  private drowsiness(at: number): number {
    const state = this.shown.state;
    if (state !== 'idle' && state !== 'watching') return 0;
    const after = this.sleepAfter();
    const drowsy = Math.min(after * 0.3, this.opts.drowsyMs);
    const t = clamp((at - this.awakeFrom() - (after - drowsy)) / drowsy, 0, 1);
    return t * t * (3 - 2 * t);
  }

  /** Start a reaction unless a more important one is playing. Returns whether it started. */
  private react(type: ReactionType, at: number, ms?: number): boolean {
    const next = REACTION[type];
    const current = this.reaction;
    if (current && at < current.until && REACTION[current.type].priority > next.priority) return false;
    this.reaction = { type, since: at, until: at + (ms ?? this.reactionMs[type]) };
    return true;
  }

  private prune(map: Map<string, Tracked>, at: number): void {
    let removed = false;
    for (const item of map.values()) {
      if (item.endedAt === null) continue;
      const linger = item.failed ? this.opts.failedToolMs : 0;
      const leaveAt = Math.max(item.endedAt + linger, item.since + this.opts.minToolMs);
      if (at >= leaveAt) removed = map.delete(item.id) || removed;
    }
    if (removed) this.changed(map);
  }

  private derive(at: number): BaseState {
    if (this.needs) return 'needs_input';
    if (this.offline) return 'offline';
    if (this.compacting) return 'compacting';
    if (this.tools.size > 0) return 'working';
    if (this.streaming) return 'streaming';
    if (this.thinking) return 'thinking';
    if (this.turnSince !== null) {
      // Mid-turn with nothing of its own running: waiting on subagents, or
      // between steps. Either way the agent is busy, so never show idle.
      return this.runningCount(this.subagents) > 0 ? 'working' : 'thinking';
    }
    if (this.forcedSleep || at - this.awakeFrom() >= this.sleepAfter()) return 'sleeping';
    if (at - this.lastTypingAt < this.opts.watchMs) return 'watching';
    return 'idle';
  }

  private runningCount(map: Map<string, Tracked>): number {
    let count = 0;
    for (const item of map.values()) if (item.endedAt === null) count++;
    return count;
  }

  /** Read the time of day, now and then. A clock that fails leaves it as it was. */
  private readWallClock(at: number): void {
    if (at - this.wallAt < WALL_CLOCK_EVERY_MS) return;
    this.wallAt = at;
    try {
      const date = this.wallClock();
      const hour = date.getHours() + date.getMinutes() / 60;
      if (!Number.isFinite(hour)) return;
      this.hour = hour;
      const pad = (value: number): string => String(value).padStart(2, '0');
      this.day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    } catch {
      // Keep the last reading.
    }
  }

  private update(at: number): void {
    if (this.reaction && at >= this.reaction.until) this.reaction = null;
    if (this.speech && at >= this.speech.until) this.speech = null;
    const talk = this.talk;
    if (talk) {
      // An answer that has been up long enough to read goes; a microphone or a model that went quiet is given up on.
      const limit = talk.phase === 'listening' ? this.opts.listenTimeoutMs : talk.until === null ? this.opts.answerTimeoutMs : 0;
      if (talk.until !== null && at >= talk.until) this.talk = null;
      else if (limit > 0 && at - talk.lastAt >= limit) {
        this.talk = null;
        // Nothing heard is no one's fault; an answer that never came is.
        if (talk.phase !== 'listening') this.show('confused', at);
      }
    }
    this.prune(this.tools, at);
    this.prune(this.subagents, at);
    this.readWallClock(at);

    const stuckAfter = this.opts.stuckAfterMs;
    if (
      stuckAfter > 0 &&
      at - this.agentAt >= stuckAfter &&
      this.needs === null &&
      !this.offline &&
      (this.turnOpen() || this.runningCount(this.subagents) > 0)
    ) {
      this.giveUp(at);
    }

    const raw = this.derive(at);
    const shown = this.shown.state;
    if (raw !== shown) {
      const moreUrgent = PRIORITY[raw] > PRIORITY[shown];
      const heldLongEnough = at - this.shown.since >= this.opts.minHoldMs;
      // An explicit sleep request is a command, not a state to debounce.
      const commanded = raw === 'sleeping' && this.forcedSleep;
      if (moreUrgent || heldLongEnough || commanded) {
        this.shown = { state: raw, since: at };
        if (shown === 'sleeping') this.react('wake', at);
      }
    }

    // Time passes for its inner life too, at a pace set by what it is doing.
    const state = this.shown.state;
    const rest: Rest =
      state === 'sleeping' ? 'asleep' : state === 'idle' || state === 'watching' || state === 'offline' || state === 'needs_input' ? 'idle' : 'busy';
    passTime(this.life, at - this.lifeAt, rest, state === 'needs_input');
    this.lifeAt = at;

    // An exchange that has ended, however it ended, is remembered for a while.
    const talkNow = this.talk?.id ?? null;
    if (talkNow !== this.talkWas) {
      if (this.talkWas !== null) {
        this.endedTalks.push(this.talkWas);
        if (this.endedTalks.length > REMEMBERED_TALKS) this.endedTalks.shift();
      }
      this.talkWas = talkNow;
    }

    // Built only when something in it changed: this runs every frame.
    if (!this.snapshotIsCurrent()) {
      this.snapshot = this.buildSnapshot();
      // A copy, so a listener may unsubscribe; guarded, so one that throws does not stop the rest.
      for (const listener of [...this.listeners]) {
        try {
          listener();
        } catch (error) {
          reportLater(error);
        }
      }
    }
  }

  private snapshotIsCurrent(): boolean {
    const s = this.snapshot;
    return (
      s.state === this.shown.state &&
      s.reaction === (this.reaction?.type ?? null) &&
      s.toolCount === this.runningCount(this.tools) &&
      s.subagentCount === this.runningCount(this.subagents) &&
      s.needsReason === (this.needs?.reason ?? null) &&
      s.powered === this.powered &&
      s.speech === (this.speech?.text ?? null) &&
      s.talk === (this.talk?.phase ?? null) &&
      s.talkText === shownTalk(this.talk) &&
      s.talkStreaming === streaming(this.talk) &&
      s.mood === lifeMood(this.life)
    );
  }

  private buildSnapshot(): AvatarSnapshot {
    return {
      state: this.shown.state,
      reaction: this.reaction?.type ?? null,
      toolCount: this.runningCount(this.tools),
      subagentCount: this.runningCount(this.subagents),
      needsReason: this.needs?.reason ?? null,
      powered: this.powered,
      mood: lifeMood(this.life),
      speech: this.speech?.text ?? null,
      talk: this.talk?.phase ?? null,
      talkText: shownTalk(this.talk),
      talkStreaming: streaming(this.talk),
    };
  }
}

export function createAvatarEngine(options?: EngineOptions): AvatarEngine {
  return new AvatarEngine(options);
}

/** A short plain-language description, used for the accessible label. */
export function describeSnapshot(snapshot: AvatarSnapshot): string {
  if (snapshot.reaction === 'failed') return 'the turn failed';
  if (snapshot.reaction === 'done' || snapshot.reaction === 'celebrate') return 'finished';
  const power = snapshot.powered ? 'powered up, ' : '';
  const satellites =
    snapshot.subagentCount > 0
      ? `, ${snapshot.subagentCount} ${snapshot.subagentCount === 1 ? 'subagent' : 'subagents'} running`
      : '';
  switch (snapshot.state) {
    case 'sleeping':
      return 'asleep' + satellites;
    case 'idle':
      return power + 'idle' + satellites;
    case 'watching':
      return 'watching you type' + satellites;
    case 'thinking':
      return power + 'thinking' + satellites;
    case 'streaming':
      return power + 'writing a response' + satellites;
    case 'working':
      return (
        power +
        (snapshot.toolCount > 0
          ? `running ${snapshot.toolCount} ${snapshot.toolCount === 1 ? 'tool' : 'tools'}`
          : 'waiting on subagents') +
        satellites
      );
    case 'compacting':
      return 'compacting context';
    case 'offline':
      return 'offline';
    case 'needs_input':
      return snapshot.needsReason === 'question'
        ? 'waiting for your answer'
        : 'waiting for your approval';
  }
}

const CHEERING: ReadonlySet<EmotionId> = new Set<Emotion>(['joy', 'laugh', 'love', 'proud', 'yes']);
const SADDENING: ReadonlySet<EmotionId> = new Set<Emotion>(['sad', 'cry', 'angry', 'no']);

/** Why an event cannot be used, or null if it can. */
function problemWith(event: unknown): string | null {
  if (event === null || typeof event !== 'object') return 'not an object';
  const candidate = event as { type?: unknown; id?: unknown; emotion?: unknown; name?: unknown; mood?: unknown; set?: unknown; feeling?: unknown };
  if (typeof candidate.type !== 'string') return 'has no type';
  if (!EVENT_TYPES.has(candidate.type)) return `unknown type "${candidate.type}"`;
  if (NEEDS_ID.has(candidate.type)) {
    const id = candidate.id;
    if ((typeof id !== 'string' && typeof id !== 'number') || id === '') return `${candidate.type} needs an id`;
  }
  if (candidate.type === 'express' && !isFeeling(candidate.emotion)) {
    return `express needs an emotion from EMOTIONS, not "${String(candidate.emotion)}"`;
  }
  if (candidate.type === 'superpower' && candidate.name !== undefined && candidate.name !== null && typeof candidate.name !== 'string') {
    return 'a superpower is asked for by name, as text';
  }
  if (candidate.type === 'pastime' || candidate.type === 'pastime_end') {
    const named = candidate.name !== undefined && candidate.name !== null;
    if (candidate.type === 'pastime_end' && !named) return 'pastime_end needs a name';
    if (named && !isPastime(candidate.name)) return `no pastime called "${String(candidate.name)}"`;
    if (candidate.mood !== undefined && candidate.mood !== null && !(PASTIME_MOODS as readonly unknown[]).includes(candidate.mood)) {
      return `no pastime mood called "${String(candidate.mood)}"`;
    }
    if (
      candidate.feeling !== undefined &&
      candidate.feeling !== null &&
      candidate.feeling !== 'none' &&
      !isFeeling(candidate.feeling)
    ) {
      return `no feeling called "${String(candidate.feeling)}"`;
    }
  }
  if (candidate.type === 'life' && (candidate.set === null || typeof candidate.set !== 'object')) return 'life needs a set object';
  if (candidate.type === 'say') {
    const text = (event as { text?: unknown }).text;
    if (typeof text !== 'string' || speechText(text) === '') return 'say needs some text';
  }
  if (candidate.type === 'say' || candidate.type === 'answer_end') {
    if (candidate.emotion !== undefined && candidate.emotion !== null && !isFeeling(candidate.emotion)) {
      return `no feeling called "${String(candidate.emotion)}"`;
    }
  }
  if (candidate.type === 'heard' || candidate.type === 'answer') {
    if (typeof (event as { text?: unknown }).text !== 'string') return `${candidate.type} needs its text`;
  }
  if (TALK_EVENTS.has(candidate.type) && candidate.id !== undefined && (typeof candidate.id !== 'string' || candidate.id === '')) {
    return `${candidate.type}: an exchange's id is text`;
  }
  return null;
}

/** One exchange with the user: what was heard, what is being answered, and where it has got to. */
interface Talk {
  id: string;
  phase: TalkPhase;
  since: number;
  /** The last time anything arrived for it: what the timeouts count from. */
  lastAt: number;
  level: number;
  levelAt: number;
  heard: string;
  reply: string;
  /** When a finished answer goes; null while it listens, thinks, or the answer is still arriving. */
  until: number | null;
}

function newTalk(id: string, phase: TalkPhase, at: number): Talk {
  return { id, phase, since: at, lastAt: at, level: 0, levelAt: at, heard: '', reply: '', until: null };
}

/** The words of an exchange to show: what has been heard while it listens, the answer once there is one. */
function shownTalk(talk: Talk | null): string | null {
  if (!talk) return null;
  const text = talk.phase === 'speaking' ? talk.reply : talk.heard;
  return text === '' ? null : text;
}

/** Whether an answer is still arriving. */
function streaming(talk: Talk | null): boolean {
  return talk !== null && talk.phase === 'speaking' && talk.until === null;
}

/** Words tidied to one run of text, no longer than `max`. */
function talkText(text: string, max: number): string {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length > max ? line.slice(0, max - 1).trimEnd() + '…' : line;
}

const TALK_EVENTS: ReadonlySet<string> = new Set(['listen_start', 'listen_level', 'heard', 'listen_end', 'answer_start', 'answer', 'answer_end', 'talk_end']);
/** How quickly the voice level falls once no more arrive. */
const LEVEL_HALF_LIFE_MS = 160;
/** How many finished exchanges are remembered, to know a late event when one comes. */
const REMEMBERED_TALKS = 8;

/** How long something said stays, at the least and at the most. */
const SPEECH_MS = [800, 60_000] as const;

/** What is said, tidied: one line, no stray space, and no longer than a bubble holds. */
function speechText(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length > MAX_SPEECH_CHARS ? line.slice(0, MAX_SPEECH_CHARS - 1).trimEnd() + '…' : line;
}

/** Long enough to read it: a couple of seconds, and longer for more words. */
function readingTime(text: string): number {
  return clamp(1_800 + text.length * 55, 2_500, 10_000);
}

/** Surface a listener's error without letting it interrupt the engine. */
function reportLater(error: unknown): void {
  if (typeof console !== 'undefined') console.error('[maru] a listener threw:', error);
}

function newTracked(id: string, kind: ToolKind, at: number, prop: string | null = null): Tracked {
  return { id, kind, prop, since: at, endedAt: null, failed: false };
}


function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
