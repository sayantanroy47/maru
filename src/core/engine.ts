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
   * Give up on a turn the harness never ended. With a turn, tool call,
   * compaction or subagent still open and nothing at all heard from the agent
   * for this long, everything open is closed quietly, as `turn_stopped` would, and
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
/**
 * How long it stays up for a pastime it woke itself to play: the minute it
 * wakes ahead of it, the pastime, and some to spare. Past this with no
 * pastime played, the usual timer applies again.
 */
const STIR_HOLD_MS = 180_000;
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

/**
 * Every event the engine understands. Written as a record so the compiler
 * says when an event is added to `AvatarEvent` and not here.
 */
const EVENT_TYPE_RECORD = {
  user_typing: true,
  user_active: true,
  message_sent: true,
  thinking_start: true,
  thinking_end: true,
  stream_start: true,
  stream_delta: true,
  stream_end: true,
  activity: true,
  turn_done: true,
  turn_failed: true,
  turn_stopped: true,
  tool_start: true,
  tool_progress: true,
  tool_end: true,
  subagent_start: true,
  subagent_end: true,
  needs_input: true,
  input_resolved: true,
  compact_start: true,
  compact_end: true,
  offline: true,
  online: true,
  celebrate: true,
  express: true,
  pastime: true,
  superpower: true,
  pastime_end: true,
  life: true,
  say: true,
  hush: true,
  listen_start: true,
  listen_level: true,
  heard: true,
  listen_end: true,
  answer_start: true,
  answer: true,
  answer_end: true,
  talk_end: true,
  power_up: true,
  power_down: true,
  sleep: true,
  reset: true,
  wake: true,
  poke: true,
  pet: true,
  flick: true,
} as const satisfies Record<AvatarEvent['type'], true>;
const EVENT_TYPES: ReadonlySet<string> = new Set(Object.keys(EVENT_TYPE_RECORD));
const NEEDS_ID: ReadonlySet<string> = new Set(['tool_start', 'tool_end', 'subagent_start', 'subagent_end']);
/** Bookkeeping events: they are not signs of anyone being there, so they wake nothing. */
const PASSIVE: ReadonlySet<string> = new Set(['pastime_end', 'life']);
/**
 * What the agent and the system do by themselves. None of it is a person, so
 * none of it lifts a `sleep` request: the agent's states still show over the
 * sleep while they last, and it goes back to sleep once they are over.
 */
const UNATTENDED: ReadonlySet<string> = new Set<AvatarEvent['type']>([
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
  'compact_start',
  'compact_end',
  'offline',
  'online',
]);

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
/**
 * The most events listeners may send while one event is being handled,
 * counted over the whole chain, so a listener that answers every change with
 * another change cannot spin the engine for ever. Past it they are dropped.
 */
const MAX_QUEUED_EVENTS = 1_000;
/** Requests waiting on the user that are tracked by id; beyond this the oldest is forgotten. */
const MAX_PENDING_REQUESTS = 64;
/**
 * A clock that jumps back further than this (a wall clock being corrected) is
 * taken up from where it was, instead of freezing time until it catches up.
 */
const CLOCK_REWIND_MS = 1_000;
/**
 * A time given with an event may be this far ahead of the engine's clock (two
 * clocks a little apart). Anything further ahead has not happened yet: it is
 * from another clock, or a clock that runs fast, and is taken as now. Kept
 * within `CLOCK_REWIND_MS`, so a time accepted here never looks to the next
 * clock reading like the clock being set back.
 */
const MAX_AHEAD_MS = CLOCK_REWIND_MS;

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
  /**
   * Waiting on the user: the requests by id, each with what it asks for, and
   * the one without an id if there is one. `reason` is what is shown: the
   * newest request still waiting.
   */
  private needs: { since: number; reason: NeedsReason; pending: Map<string, NeedsReason>; unnamed: NeedsReason | null } | null = null;
  /**
   * The ids of the last requests that were answered, so the same answer sent
   * twice is known for what it is, and is not taken for the answer to a
   * request that had no id.
   */
  private resolved: string[] = [];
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
  /**
   * It has woken itself for a pastime and has not played it yet. Until it
   * has (or `STIR_HOLD_MS` passes with none), it does not doze off again,
   * however short `sleepAfterMs` is; and that pastime's end is the one that
   * keeps it up afterwards.
   */
  private stirPending = false;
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
  /** One entry for each call to `subscribe`, so the same function subscribed twice is two subscriptions. */
  private listeners = new Set<{ call: () => void }>();
  private dispatching = false;
  private queue: [AvatarEvent, number][] = [];
  /** How many events listeners have sent while the current one is handled (see `MAX_QUEUED_EVENTS`). */
  private queued = 0;
  /**
   * Something listeners should hear about changed outside the snapshot (a
   * request for a pastime or a superpower, the same words said again).
   */
  private news = false;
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
    const entry = { call: listener };
    this.listeners.add(entry);
    return () => this.listeners.delete(entry);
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
      // Counted over the whole chain, not by what is waiting: a listener that
      // answers each change with one more would otherwise never stop.
      if (this.queued < MAX_QUEUED_EVENTS) {
        this.queued++;
        this.queue.push([event, when]);
      } else this.ignored++;
      return;
    }
    this.dispatching = true;
    try {
      this.safely(event, when);
      this.drain();
    } finally {
      this.dispatching = false;
      this.queue.length = 0;
      this.queued = 0;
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
    this.stirPending = true;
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
      this.queued = 0;
    }
  }

  /** Full view for one frame. Does not mutate; call `tick` first. */
  read(at?: number): AvatarView {
    const when = this.time(this.stamp(at), false);
    const tools = (this.toolList ??= listOf(this.tools));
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
    // Spelled out rather than spread, so every field is in the object itself.
    // Two allocations a frame: this, and the copy of its life.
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
      subagents: (this.subagentList ??= listOf(this.subagents)),
      toolKind,
      toolProp,
      needsSince: this.needs?.since ?? null,
      energy: this.energy(when),
      turnSince: this.turnSince,
      lastActivityAt: Math.max(this.lastActivityAt, this.presentAt),
      drowsiness: this.drowsiness(when),
      typing: this.typing(when),
      poweredSince: this.poweredSince,
      emotion: snapshot.emotion,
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
    const needs = this.needs;
    const pendingRequests = needs ? [...needs.pending.keys(), ...(needs.unnamed !== null ? ['(unnamed)'] : [])] : [];
    // The same reasoning that chooses the state, so the two cannot disagree.
    const cause = this.cause(when);
    let why: string;
    switch (cause) {
      case 'needs':
        why = `waiting on the user (${needs?.reason ?? 'approval'}); it clears on input_resolved or when the turn ends`;
        break;
      case 'offline':
        why = 'offline was sent and online has not been';
        break;
      case 'compacting':
        why = 'compact_start was sent and compact_end has not been';
        break;
      case 'tools':
        why = `tool calls are running: ${runningTools.join(', ')}; each needs a tool_end with the same id`;
        break;
      case 'tool_shown':
        why = 'a tool call has just ended, and stays in view for a moment so a quick one is seen';
        break;
      case 'streaming':
        why = 'stream_start was sent and stream_end has not been';
        break;
      case 'thinking':
        why = 'thinking_start was sent and thinking_end has not been';
        break;
      case 'subagents':
        why = `a turn is open and subagents are running: ${runningSubagents.join(', ')}`;
        break;
      case 'turn':
        why = 'a turn is open with nothing running: it stays that way until turn_done, turn_failed or turn_stopped is sent';
        break;
      case 'sleep_asked':
        why = 'sleep was sent';
        break;
      case 'inactive':
        why = 'nothing has happened for a while';
        break;
      case 'typing':
        why = 'the user is typing';
        break;
      case 'none':
        why = 'no turn is open';
        break;
    }
    // The state shown follows the facts after a short hold, so for a moment
    // the two differ: say so, rather than give a reason that contradicts it.
    if (CAUSE_STATE[cause] !== this.shown.state) {
      why += `; it still shows ${this.shown.state}, held for a moment (minHoldMs) before a calmer state replaces it`;
    }
    return {
      state: this.shown.state,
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
    // Ahead of the clock is a moment that has not come yet: taken as now, so
    // it neither pushes the time line on for good nor freezes it.
    if (at > this.lastAt) {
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
    // The time since the last update passed in the state it was in, before this event changes it.
    this.age(at);
    // Attention from someone lifts a sleep request. Bookkeeping does not, nor
    // does the agent working by itself, nor a pointer moving somewhere else in
    // the window: that is presence, not a reason to wake.
    if (event.type !== 'sleep' && event.type !== 'user_active' && !PASSIVE.has(event.type) && !UNATTENDED.has(event.type)) {
      this.forcedSleep = false;
    }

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
        // Asleep covers having slept through a stretch with no frames (a tab
        // in the background) that it has not been drawn asleep in yet.
        if (this.shown.state !== 'sleeping' && this.derive(at) !== 'sleeping') this.lastActivityAt = at;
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
          // Likewise, only a turn that was really open is something to be crushed by.
          if (open) feel(this.life, 'turn_failed');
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
        const given: NeedsReason | null = event.reason === 'question' || event.reason === 'approval' ? event.reason : null;
        const reason = given ?? this.needs?.reason ?? 'approval';
        // A second request while one is pending keeps the first one's clock,
        // so the escalation does not start over.
        const needs = (this.needs ??= { since: at, reason, pending: new Map(), unnamed: null });
        needs.reason = reason;
        this.agentAt = at;
        if (event.id !== undefined && event.id !== null) {
          const pending = needs.pending;
          const id = String(event.id);
          pending.delete(id);
          // Asked again under an id that was answered before: it is waiting once more.
          const answered = this.resolved.indexOf(id);
          if (answered !== -1) this.resolved.splice(answered, 1);
          // A harness that never resolves what it asks cannot grow this for ever.
          if (pending.size >= MAX_PENDING_REQUESTS) pending.delete(pending.keys().next().value as string);
          pending.set(id, reason);
        } else {
          needs.unnamed = reason;
        }
        this.lastActivityAt = at;
        break;
      }
      case 'input_resolved': {
        const needs = this.needs;
        if (needs) {
          if (event.id === undefined || event.id === null) {
            // Without an id, everything is resolved.
            needs.pending.clear();
            needs.unnamed = null;
          } else {
            const id = String(event.id);
            if (needs.pending.delete(id)) {
              this.resolved.push(id);
              if (this.resolved.length > MAX_PENDING_REQUESTS) this.resolved.shift();
            } else if (!this.resolved.includes(id)) {
              // An id it was never told about answers the request that had none.
              // One it has already seen answered is the same answer sent twice.
              needs.unnamed = null;
            }
          }
          // It is only free once nothing is left waiting.
          if (needs.pending.size === 0 && needs.unnamed === null) {
            this.needs = null;
            this.react('ack', at);
          } else {
            // What it shows is a request still waiting, the newest: not the
            // question that was just answered while an approval is still open.
            let newest: NeedsReason | null = null;
            for (const reason of needs.pending.values()) newest = reason;
            needs.reason = newest ?? needs.unnamed ?? needs.reason;
          }
        }
        this.bump(at);
        break;
      }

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
        // The same words said again are not a new snapshot, but they start over.
        this.news = true;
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
        // How loud it is does not begin anything: a level that trails in after
        // the exchange is over must not set it listening again.
        const talk = this.talk ? this.talkFor(event.id, 'listening', at) : null;
        if (!talk || talk.phase !== 'listening') break;
        talk.level = typeof event.level === 'number' && Number.isFinite(event.level) ? clamp(event.level, 0, 1) : 0;
        talk.levelAt = at;
        talk.lastAt = at;
        break;
      }
      case 'heard': {
        const talk = this.talkFor(event.id, 'listening', at);
        if (!talk || talk.phase !== 'listening') break;
        talk.heard = heardText(event.text);
        talk.lastAt = at;
        break;
      }
      case 'listen_end': {
        const talk = this.talkFor(event.id, 'listening', at);
        if (!talk || talk.phase !== 'listening') break;
        if (typeof event.text === 'string') talk.heard = heardText(event.text);
        // Nothing was said: there is nothing to answer.
        if (typeof event.text === 'string' && talk.heard === '') this.talk = null;
        else this.talkPhase(talk, 'thinking', at);
        break;
      }
      case 'answer_start': {
        const talk = this.talkFor(event.id, 'thinking', at, true);
        if (!talk) break;
        if (talk.phase !== 'speaking') this.talkPhase(talk, 'thinking', at);
        talk.lastAt = at;
        break;
      }
      case 'answer': {
        const talk = this.talkFor(event.id, 'thinking', at);
        if (!talk) break;
        const reply = talkText(event.text, MAX_ANSWER_CHARS);
        // Nothing to read yet (the blank lines a model may open with) is
        // still thinking: an empty card would be shown otherwise.
        if (reply === '') {
          if (talk.phase !== 'speaking') {
            if (talk.phase !== 'thinking') this.talkPhase(talk, 'thinking', at);
            talk.lastAt = at;
          }
          break;
        }
        // The whole answer so far comes each time. One that arrives after the
        // answer was finished and holds nothing new is late or sent twice:
        // taking it as the answer still arriving would hold it up until the
        // timeout, and end it looking confused.
        if (talk.phase === 'speaking' && talk.until !== null && talk.reply.startsWith(reply)) break;
        if (talk.phase !== 'speaking') this.talkPhase(talk, 'speaking', at);
        talk.reply = reply;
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
        // A request is not part of the snapshot, so listeners are told of it.
        this.news = true;
        break;
      case 'superpower':
        // Asking for one wakes it, like any attention would.
        this.lastActivityAt = at;
        this.superAsk = { name: typeof event.name === 'string' && event.name !== '' ? event.name : null, at };
        this.news = true;
        break;
      case 'pastime_end':
        // Having woken itself to do something, it is up and about for a while
        // after. A pastime played while it was awake anyway does not count:
        // they come more often than it takes to fall asleep, so if each one
        // kept it up it would never sleep at all.
        if (this.stirPending) {
          if (this.stirring(at)) this.stirredAt = at;
          this.stirPending = false;
        }
        afterPastime(this.life, event.name, event.good !== false);
        if (event.greeting === true && this.day !== '') this.life.greeted = this.day;
        break;
      case 'life':
        this.life = sanitizeLife({ ...this.life, ...event.set }, this.life);
        // And look at the clock again: whoever sets its life may have changed the hour too.
        this.wallAt = -Infinity;
        break;
      case 'reset':
        // Everything about the session goes. `offline` stays: it is a fact
        // about the network, not the session, and `online` is what clears it.
        this.clearFacts(at);
        this.tools.clear();
        this.subagents.clear();
        this.toolList = this.subagentList = null;
        this.reaction = null;
        this.emotion = null;
        this.speech = null;
        this.talk = null;
        this.pokes = [];
        this.pokeDir = 0;
        this.powered = false;
        this.energyValue = 0;
        this.typingValue = 0;
        this.pastimeAsk = null;
        this.superAsk = null;
        this.lastActivityAt = at;
        this.agentAt = at;
        this.lastTypingAt = -Infinity;
        this.lastVerdictAt = -Infinity;
        this.resolved = [];
        this.stirredAt = -Infinity;
        this.stirPending = false;
        this.shown = { state: 'idle', since: at };
        break;

      case 'poke': {
        this.lastActivityAt = at;
        this.pokeDir = typeof event.dir === 'number' && Number.isFinite(event.dir) ? clamp(event.dir, -1, 1) : 0;
        this.pokes = this.pokes.filter((t) => at - t < this.opts.pokeWindowMs);
        this.pokes.push(at);
        if (this.pokes.length >= this.opts.pokesForDizzy && this.react('dizzy', at)) {
          // Counted afresh only once it has gone dizzy: pokes made while
          // something more important played still count toward it.
          this.pokes = [];
          feel(this.life, 'dizzy');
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
      default: {
        // Every event is handled above: the compiler says so if one is not.
        const unhandled: never = event;
        void unhandled;
      }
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
  private talkFor(id: string | undefined, phase: TalkPhase, at: number, begins = false): Talk | null {
    const talk = this.talk;
    // Late for an exchange this engine has already seen the end of.
    if (typeof id === 'string' && id !== talk?.id && this.endedTalks.includes(id)) return null;
    if (talk) {
      // An answer that is whole and only still up to be read does not hold up
      // the next exchange: one under a new id takes its place, and so does one
      // with no id that says it is beginning (`answer_start`). Anything else
      // under another id is for an exchange that is not this one, and is dropped.
      const read = talk.phase === 'speaking' && talk.until !== null;
      const another = typeof id === 'string' ? id !== talk.id : begins && read;
      if (!another) {
        // Someone speaking, and an answer arriving, are someone being there.
        this.lastActivityAt = at;
        return talk;
      }
      if (!read) return null;
    }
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

  /**
   * Whether anything belonging to a turn is still open. A request waiting on
   * the user is: one made just after a verdict, with no turn begun, is still
   * cleared by the next verdict rather than taken for the last one sent twice.
   */
  private turnOpen(): boolean {
    return (
      this.turnSince !== null || this.thinking || this.streaming || this.compacting || this.needs !== null || this.runningCount(this.tools) > 0
    );
  }

  private beginTurn(at: number): void {
    if (this.turnSince === null) {
      this.turnSince = at;
      // A new turn: the verdict on the last one has had its say. Left to
      // play, it would describe a turn that is running as finished or failed.
      const playing = this.reaction?.type;
      if (playing === 'done' || playing === 'failed') this.reaction = null;
    }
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
    this.endAll(this.tools, at);
  }

  /** Mark everything in `map` as finished. */
  private endAll(map: Map<string, Tracked>, at: number): void {
    let ended = false;
    for (const item of map.values()) {
      if (item.endedAt !== null) continue;
      item.endedAt = at;
      ended = true;
    }
    if (ended) this.changed(map);
  }

  /**
   * Start tracking a tool call or subagent. With too many, one that has
   * finished and is only still in view goes first; only with none of those
   * does the oldest still running.
   */
  private track(map: Map<string, Tracked>, item: Tracked, limit: number): void {
    // Re-using an id replaces the earlier call; it moves to the end so age stays in order.
    map.delete(item.id);
    while (map.size >= limit) {
      let drop: string | null = null;
      for (const [id, tracked] of map) {
        if (tracked.endedAt !== null) {
          drop = id;
          break;
        }
      }
      drop ??= map.keys().next().value ?? null;
      if (drop === null) break;
      map.delete(drop);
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
    // The end of a call it no longer tracks (dropped at the limit, or ended
    // by a verdict) is still the agent being heard from.
    if (!item || item.endedAt !== null) {
      this.agentAt = at;
      return;
    }
    item.endedAt = at;
    item.failed = !ok;
    this.changed(map);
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
    this.endAll(this.subagents, at);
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
    // Up for something it means to do: wide awake until it has done it.
    if (this.stirring(at)) return 0;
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
    // The same reaction starting over leaves the snapshot as it was, but a renderer must see it begin again.
    this.news = true;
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
    return CAUSE_STATE[this.cause(at)];
  }

  /** Why it should be in the state it should be in: what `derive` and `explain` both go by. */
  private cause(at: number): Cause {
    if (this.needs) return 'needs';
    if (this.offline) return 'offline';
    if (this.compacting) return 'compacting';
    if (this.runningCount(this.tools) > 0) return 'tools';
    // A quick call that has just ended stays in view while the turn goes on,
    // so a 50 ms call is seen. Once the turn is over it fades without holding
    // the state at working.
    if (this.quickCallShown(at)) return 'tool_shown';
    if (this.streaming) return 'streaming';
    if (this.thinking) return 'thinking';
    if (this.turnSince !== null) {
      // Mid-turn with nothing of its own running: waiting on subagents, or
      // between steps. Either way the agent is busy, so never show idle.
      return this.runningCount(this.subagents) > 0 ? 'subagents' : 'turn';
    }
    if (this.forcedSleep) return 'sleep_asked';
    if (!this.stirring(at) && at - this.awakeFrom() >= this.sleepAfter()) return 'inactive';
    if (at - this.lastTypingAt < this.opts.watchMs) return 'typing';
    return 'none';
  }

  /**
   * Whether a call of this turn that has ended is still inside the short time
   * every call is shown for (`minToolMs`). Only that holds the state at
   * working: a failed call's electron lingers longer (`failedToolMs`) without
   * hiding that it is writing or thinking again, and a call the last turn's
   * verdict ended does not make the next turn open at working.
   */
  private quickCallShown(at: number): boolean {
    const turnSince = this.turnSince;
    if (turnSince === null) return false;
    for (const tool of this.tools.values()) {
      if (tool.endedAt !== null && tool.since >= turnSince && at < tool.since + this.opts.minToolMs) return true;
    }
    return false;
  }

  /** Whether it has woken itself for a pastime it has not yet played, and is kept up for it. */
  private stirring(at: number): boolean {
    return this.stirPending && at - this.stirredAt < STIR_HOLD_MS;
  }

  /**
   * Let time pass for its inner life, up to `at`, in the state it is showing.
   * A stretch long enough for it to have fallen asleep in, with nothing to
   * draw it on time (a tab in the background), is counted as asleep from the
   * moment it would have dropped off.
   */
  private age(at: number): void {
    if (!(at > this.lifeAt)) return;
    const state = this.shown.state;
    if ((state === 'idle' || state === 'watching') && this.derive(at) === 'sleeping') {
      const asleepAt = clamp(this.awakeFrom() + this.sleepAfter(), this.lifeAt, at);
      this.passLife(asleepAt, state);
      this.passLife(at, 'sleeping');
    } else {
      this.passLife(at, state);
    }
  }

  private passLife(to: number, state: BaseState): void {
    const rest: Rest =
      state === 'sleeping' ? 'asleep' : state === 'idle' || state === 'watching' || state === 'offline' || state === 'needs_input' ? 'idle' : 'busy';
    passTime(this.life, to - this.lifeAt, rest, state === 'needs_input');
    this.lifeAt = to;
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
    // The time since the last update passed in the state it was in.
    this.age(at);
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
        // Asleep again without having played what it woke for: that is over.
        if (raw === 'sleeping') this.stirPending = false;
      }
    }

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
    const current = this.snapshotIsCurrent();
    if (!current || this.news) {
      if (!current) this.snapshot = this.buildSnapshot();
      this.news = false;
      // A copy, so a listener may unsubscribe; guarded, so one that throws does not stop the rest.
      for (const entry of [...this.listeners]) {
        // Unsubscribed by a listener earlier in this round: it is not called after that.
        if (!this.listeners.has(entry)) continue;
        try {
          entry.call();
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
      s.emotion === this.shownEmotion() &&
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

  /** The feeling being acted out, while the reaction is `express`. */
  private shownEmotion(): EmotionId | null {
    return this.reaction?.type === 'express' ? this.emotion : null;
  }

  private buildSnapshot(): AvatarSnapshot {
    return {
      state: this.shown.state,
      reaction: this.reaction?.type ?? null,
      emotion: this.shownEmotion(),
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
  // Waiting on the user matters more than any reaction: it is the one thing that needs them.
  if (snapshot.state === 'needs_input') {
    return snapshot.needsReason === 'question' ? 'waiting for your answer' : 'waiting for your approval';
  }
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
          : snapshot.subagentCount > 0
            ? 'waiting on subagents'
            : 'working') +
        satellites
      );
    case 'compacting':
      return 'compacting context';
    case 'offline':
      return 'offline';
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
  if (line.length <= max) return line;
  // Never cut between the two halves of one character (an emoji).
  const end = isHighSurrogate(line.charCodeAt(max - 2)) ? max - 2 : max - 1;
  return line.slice(0, end).trimEnd() + '…';
}

/**
 * What has been heard so far, tidied. While someone is still speaking it is
 * the newest words that matter, so when there are too many to show it is the
 * start that goes.
 */
function heardText(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim();
  if (line.length <= MAX_SPEECH_CHARS) return line;
  const start = line.length - (MAX_SPEECH_CHARS - 1);
  return '…' + line.slice(isLowSurrogate(line.charCodeAt(start)) ? start + 1 : start).trimStart();
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}

const TALK_EVENTS: ReadonlySet<string> = new Set(['listen_start', 'listen_level', 'heard', 'listen_end', 'answer_start', 'answer', 'answer_end', 'talk_end']);
/** How quickly the voice level falls once no more arrive. */
const LEVEL_HALF_LIFE_MS = 160;
/** How many finished exchanges are remembered, to know a late event when one comes. */
const REMEMBERED_TALKS = 32;

/** How long something said stays, at the least and at the most. */
const SPEECH_MS = [800, 60_000] as const;

/** What is said, tidied: one line, no stray space, and no longer than a bubble holds. */
function speechText(text: string): string {
  return talkText(text, MAX_SPEECH_CHARS);
}

/** Why the state is what it is. Each names one branch of `cause`, and `explain` words each one. */
type Cause =
  | 'needs'
  | 'offline'
  | 'compacting'
  | 'tools'
  | 'tool_shown'
  | 'streaming'
  | 'thinking'
  | 'subagents'
  | 'turn'
  | 'sleep_asked'
  | 'inactive'
  | 'typing'
  | 'none';

const CAUSE_STATE: Record<Cause, BaseState> = {
  needs: 'needs_input',
  offline: 'offline',
  compacting: 'compacting',
  tools: 'working',
  tool_shown: 'working',
  streaming: 'streaming',
  thinking: 'thinking',
  subagents: 'working',
  turn: 'thinking',
  sleep_asked: 'sleeping',
  inactive: 'sleeping',
  typing: 'watching',
  none: 'idle',
};

/**
 * The list `read` hands out: copies, frozen, so a renderer can neither change
 * what the engine tracks nor see an item change under it. A new list is made
 * whenever anything in it changes, so it can be compared by identity.
 */
function listOf(map: Map<string, Tracked>): readonly Tracked[] {
  const list: Tracked[] = [];
  for (const item of map.values()) list.push(Object.freeze({ ...item }));
  return Object.freeze(list);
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
