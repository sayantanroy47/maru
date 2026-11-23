import {
  EMOTION_MS,
  EMOTIONS,
  PASTIMES,
  PASTIME_MOODS,
  type AvatarEvent,
  type AvatarSnapshot,
  type AvatarView,
  type BaseState,
  type Emotion,
  type NeedsReason,
  type Tracked,
  type ReactionType,
  type ToolKind,
} from './events';
import { NEUTRAL_LIFE, afterPastime, copyLife, feel, lifeMood, passTime, sanitizeLife, type AvatarLife, type Rest } from './life';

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
  /** The most tool calls and subagents tracked at once; beyond that the oldest is dropped. */
  maxTools?: number;
  maxSubagents?: number;
  /** Its inner life to start from: what `getLife()` returned last time. */
  life?: Partial<AvatarLife>;
  /**
   * Called for an event the engine could not use: no `type`, an unknown one,
   * a tool call without an id. Such events are ignored; this is how you find
   * out about them.
   */
  onInvalid?: (event: unknown, problem: string) => void;
}

type Timings = Required<
  Pick<EngineOptions, 'sleepAfterMs' | 'watchMs' | 'minHoldMs' | 'minToolMs' | 'failedToolMs' | 'energyHalfLifeMs' | 'maxTools' | 'maxSubagents'>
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
};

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
/** How long it looks drowsy before it drops off: the last stretch of `sleepAfterMs`, at most this. */
const DROWSY_MS = 60_000;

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

const POKES_FOR_DIZZY = 4;
const POKE_WINDOW_MS = 2_500;
/** A second verdict this soon after a turn ended is the same one sent twice. */
const DUPLICATE_VERDICT_MS = 800;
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
  private readonly opts: Timings;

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
  private emotion: Emotion | null = null;

  private life: AvatarLife;
  private lifeAt: number;
  private hour = 12;
  private day = '';
  private wallAt = -Infinity;

  private shown: { state: BaseState; since: number };
  private reaction: { type: ReactionType; since: number; until: number } | null = null;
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
    this.opts = { ...DEFAULTS };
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

  setOptions(options: Omit<EngineOptions, 'now' | 'wallClock' | 'life' | 'onInvalid'>): void {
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
   * Advance time-driven changes: reactions expiring, held states releasing,
   * finished tools leaving, falling asleep. Call it regularly (the renderer
   * does so every frame).
   */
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
      now: when,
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
    };
  }

  // ── internals ───────────────────────────────────────────────────────────

  private applyOptions(options: EngineOptions): void {
    for (const key of Object.keys(DEFAULTS) as (keyof Timings)[]) {
      const value = options[key];
      // Anything that is not a usable number is left as it was.
      if (typeof value === 'number' && Number.isFinite(value)) this.opts[key] = Math.max(FLOORS[key], value);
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

  /** The time for something given `at`, or happening now. Not yet checked against the last one. */
  private stamp(at: number | undefined): number {
    if (at === undefined) return this.clockNow();
    if (typeof at !== 'number' || !Number.isFinite(at)) return this.lastAt;
    const when = at + this.clockOffset;
    // Far ahead of the clock is a time from some other clock.
    if (when > this.lastAt + MAX_AHEAD_MS) {
      const now = this.clockNow();
      if (when > now + MAX_AHEAD_MS) return now;
    }
    return when;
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
        if (!open && at - this.lastVerdictAt < DUPLICATE_VERDICT_MS) break;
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
        const ms = typeof event.ms === 'number' && Number.isFinite(event.ms) ? clamp(event.ms, 200, 10_000) : EMOTION_MS[event.emotion];
        if (this.react('express', at, ms)) {
          this.emotion = event.emotion;
          if (CHEERING.has(event.emotion)) feel(this.life, 'cheered');
          else if (SADDENING.has(event.emotion)) feel(this.life, 'saddened');
        }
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
        this.pokes = [];
        this.powered = false;
        this.energyValue = 0;
        this.pastimeAsk = null;
        this.superAsk = null;
        this.lastActivityAt = at;
        this.lastTypingAt = -Infinity;
        this.shown = { state: 'idle', since: at };
        break;

      case 'poke': {
        this.lastActivityAt = at;
        this.pokeDir = typeof event.dir === 'number' && Number.isFinite(event.dir) ? clamp(event.dir, -1, 1) : 0;
        this.pokes = this.pokes.filter((t) => at - t < POKE_WINDOW_MS);
        this.pokes.push(at);
        if (this.pokes.length >= POKES_FOR_DIZZY) {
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

  private bump(at: number): void {
    this.energyValue = Math.min(1, this.energy(at) + 0.6);
    this.energyAt = at;
    this.lastActivityAt = at;
  }

  private energy(at: number): number {
    const elapsed = Math.max(0, at - this.energyAt);
    return this.energyValue * 0.5 ** (elapsed / this.opts.energyHalfLifeMs);
  }

  private typing(at: number): number {
    return this.typingValue * 0.5 ** (Math.max(0, at - this.typingAt) / 500);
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
    const drowsy = Math.min(after * 0.3, DROWSY_MS);
    const t = clamp((at - this.awakeFrom() - (after - drowsy)) / drowsy, 0, 1);
    return t * t * (3 - 2 * t);
  }

  /** Start a reaction unless a more important one is playing. Returns whether it started. */
  private react(type: ReactionType, at: number, ms?: number): boolean {
    const next = REACTION[type];
    const current = this.reaction;
    if (current && at < current.until && REACTION[current.type].priority > next.priority) return false;
    this.reaction = { type, since: at, until: at + (ms ?? next.ms) };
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
    this.prune(this.tools, at);
    this.prune(this.subagents, at);
    this.readWallClock(at);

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

const CHEERING: ReadonlySet<Emotion> = new Set(['joy', 'laugh', 'love', 'proud', 'yes']);
const SADDENING: ReadonlySet<Emotion> = new Set(['sad', 'cry', 'angry', 'no']);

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
  if (candidate.type === 'express' && !(EMOTIONS as readonly unknown[]).includes(candidate.emotion)) {
    return `express needs an emotion from EMOTIONS, not "${String(candidate.emotion)}"`;
  }
  if (candidate.type === 'superpower' && candidate.name !== undefined && candidate.name !== null && typeof candidate.name !== 'string') {
    return 'a superpower is asked for by name, as text';
  }
  if (candidate.type === 'pastime' || candidate.type === 'pastime_end') {
    const named = candidate.name !== undefined && candidate.name !== null;
    if (candidate.type === 'pastime_end' && !named) return 'pastime_end needs a name';
    if (named && !(PASTIMES as readonly unknown[]).includes(candidate.name)) return `no pastime called "${String(candidate.name)}"`;
    if (candidate.mood !== undefined && candidate.mood !== null && !(PASTIME_MOODS as readonly unknown[]).includes(candidate.mood)) {
      return `no pastime mood called "${String(candidate.mood)}"`;
    }
    if (
      candidate.feeling !== undefined &&
      candidate.feeling !== null &&
      candidate.feeling !== 'none' &&
      !(EMOTIONS as readonly unknown[]).includes(candidate.feeling)
    ) {
      return `no feeling called "${String(candidate.feeling)}"`;
    }
  }
  if (candidate.type === 'life' && (candidate.set === null || typeof candidate.set !== 'object')) return 'life needs a set object';
  return null;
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
