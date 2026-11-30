/**
 * Pastimes: little things it does for itself, so there is always something
 * to catch it at, from a sip of coffee to a butterfly landing on its head.
 * Each is a file of its own under `pastimes/` (`BUILT_IN_PASTIMES`), and
 * this module only schedules them: which one plays when, in what mood, and
 * how it ends. A pack's pastime is scheduled the same way.
 *
 * Each pastime is a short story with more than one way of turning out. The
 * game is won or lost; the coffee is good, or too hot, or the mug is empty.
 * Which version plays is picked at random, and the feeling it ends on follows
 * from what happened: proud of the win, sad about the loss. On top of that
 * each run is played in a mood, which changes the pace and the face.
 *
 * One plays every so often (15 to 20 minutes by default), never the same one
 * twice running, and only when nothing is asking for attention: while idle
 * and awake, or while waiting on work that has gone quiet. Anything real
 * happening puts it away at once.
 */
import type { AvatarConfig } from './config';
import { PASTIMES, PASTIME_MOODS, type EmotionId, type PastimeId, type PastimeMood, type PastimeName } from './events';
import type { Targets } from './expressions';
import type { BodyState, FlairContext, FlairHost, ParticleSpec, SpriteFrame } from './flair';
import { dayPart, lifeMood, type DayPart, type LifeMood } from './life';
import { FREE, NOTHING, type PastimeDef, type PastimeStage, type PastimeVersion, type PoseMoment, type StageKit } from './pastime-kit';
import { BUILT_IN_PASTIMES } from './pastimes/index';
import { addedPastime, pastimeNames } from './registry';
import { RepeatTimers } from './repeat';
import type { SpriteKind } from './shapes';
import { Spring, clamp, lerp } from './spring';

/** A built-in pastime, from its own file under `pastimes/`. */
const builtIn = (name: PastimeName): PastimeDef => BUILT_IN_PASTIMES[name];

/** A built-in pastime, or one a pack added, or undefined. */
const pastimeDef = (name: PastimeId): PastimeDef | undefined =>
  Object.hasOwn(BUILT_IN_PASTIMES, name) ? BUILT_IN_PASTIMES[name as PastimeName] : addedPastime(name);

const each = <T>(value: (name: PastimeName) => T): Record<PastimeName, T> =>
  Object.fromEntries(PASTIMES.map((name) => [name, value(name)])) as Record<PastimeName, T>;

/** How long each one takes, in an easy mood. */
export const PASTIME_MS: Record<PastimeName, number> = each((name) => builtIn(name).ms);

export type { PastimeDef, PastimeStage, PastimeVersion, PoseMoment, StageKit } from './pastime-kit';

/** Every pastime's versions. The first is the one where things go well. */
export const PASTIME_VERSIONS: Record<PastimeName, readonly PastimeVersion[]> = each(
  (name) => builtIn(name).versions,
);

/** What every pastime suits, by time of day and state of mind. */
export const PASTIME_LEANINGS = each((name) => builtIn(name).leans ?? {});
const LEANINGS = PASTIME_LEANINGS;

/** What it reaches for when it says hello, by time of day. Each goes well. */
const OWN_GREETINGS: Record<DayPart, readonly PastimeName[]> = {
  morning: ['coffee', 'stretch', 'teeth'],
  day: ['stretch', 'dance', 'noodles'],
  evening: ['dance', 'music', 'cookie'],
  night: ['stargaze', 'stretch'],
};
/** The pastimes it may say hello with, by time of day, in the order they are tried. Exported for its test only. */
export const GREETINGS: Record<DayPart, readonly PastimeName[]> = {
  morning: greeting('morning'),
  day: greeting('day'),
  evening: greeting('evening'),
  night: greeting('night'),
};
function greeting(part: DayPart): PastimeName[] {
  return [...OWN_GREETINGS[part], ...PASTIMES.filter((name) => builtIn(name).greets?.includes(part))];
}

/** The feelings one version of a pastime may end on; an unknown version gives the first one's. */
export function pastimeFeelings(name: PastimeId, version?: string): readonly EmotionId[] {
  const versions = versionsOf(name);
  return (versions.find((entry) => entry.name === version) ?? versions[0])?.feelings ?? [];
}

// A pastime a pack added is looked up beside the built-in tables, which stay
// exact over the built-in names. One `Map` read each, and no allocation.
const PLAIN: readonly PastimeVersion[] = [{ name: 'plain', feelings: ['joy'] }];
const NO_LEANING: Partial<Record<DayPart | Exclude<LifeMood, 'content'>, number>> = {};

/** A pastime's versions, built-in or from a pack. */
function versionsOf(name: PastimeId): readonly PastimeVersion[] {
  return addedPastime(name)?.versions ?? PASTIME_VERSIONS[name as PastimeName] ?? PLAIN;
}

/** How long a pastime takes in an easy mood, built-in or from a pack. */
function msOf(name: PastimeId): number {
  return addedPastime(name)?.ms ?? PASTIME_MS[name as PastimeName] ?? 6_000;
}

/** What a pastime suits, built-in or from a pack. */
function leaningsOf(name: PastimeId): Partial<Record<DayPart | Exclude<LifeMood, 'content'>, number>> {
  return addedPastime(name)?.leans ?? LEANINGS[name as PastimeName] ?? NO_LEANING;
}

/**
 * The pastimes it may say hello with at this time of day, among those
 * switched on: the built-in ones, then any a pack added that greet then. A
 * pack's pastime is on unless it is switched off by name.
 */
function greeters(part: DayPart, kinds: AvatarConfig['behavior']['pastimeKinds']): PastimeId[] {
  const choices: PastimeId[] = GREETINGS[part].filter((name) => kinds[name]);
  const all = pastimeNames();
  for (let i = PASTIMES.length; i < all.length; i++) {
    const name = all[i] as PastimeId;
    if (kinds[name] !== false && addedPastime(name)?.greets?.includes(part)) choices.push(name);
  }
  return choices;
}

/** How much longer or shorter a pastime runs in each mood. */
const MOOD_PACE: Record<PastimeMood, number> = { easy: 1, cheerful: 0.92, sleepy: 1.3, grumpy: 1.05, dreamy: 1.15, hyper: 0.74 };

/** How long the feeling at the end is acted out. */
const CODA_MS = 1_900;
/** Work has to have been this quiet, this long, before it takes a break from waiting. */
const QUIET_BEFORE_BREAK_MS = 20_000;
/** It has to have been idle this long, so a pastime never tramples the end of a turn. */
const SETTLE_MS = 2_500;
/** It wakes this long before a pastime is due, so it has come round by the time it starts. */
const WAKE_BEFORE_MS = 60_000;
/** A nap is at least this long before it wakes itself for a pastime: one due sooner than that after it drops off is missed. */
const MIN_NAP_MS = 120_000;
/** How often it may ask to be woken for a pastime that is due, if the first ask is refused. */
const STIR_RETRY_MS = 5_000;
/** How long it idles before saying hello, the first time it sees you each day. */
const HELLO_AFTER_MS = 4_000;

type Reach = { x: number; y: number; wx?: number; wy?: number };



interface Running {
  name: PastimeId;
  /** Which way this one turns out. */
  version: string;
  since: number;
  ms: number;
  state: string;
  mood: PastimeMood;
  /** The host asked for it, so it plays even with pastimes switched off. */
  asked: boolean;
  /** The first of the day: it ends with a wave hello. */
  greeting: boolean;
  /** The feeling it ends on, and when that began. */
  coda: EmotionId | null;
  codaSince: number | null;
}

interface Moment {
  name: PastimeId;
  /** The version: how it turns out. */
  v: string;
  q: number;
  e: number;
  out: number;
  mood: PastimeMood;
}

export class Pastimes {
  private current: Running | null = null;
  /** Frozen progress once it has been told to stop, while it puts things away. */
  private stoppedAt: number | null = null;
  private readonly presence = new Spring(0, 240, 24);
  private readonly moment: Moment = { name: 'coffee', v: '', q: 0, e: 0, out: 0, mood: 'easy' };
  /** What a pastime's `pose` is handed, filled in again each frame. */
  private readonly poseAt: PoseMoment = { q: 0, e: 0, v: '', k: 0, mood: 'easy', ctx: null as unknown as FlairContext };
  /**
   * What a pastime's \`stage\` is handed: one object, made once and filled in
   * again each frame. What only reads the avatar is bound here, once; what
   * depends on the frame is set in \`stage\`.
   */
  /** Where this frame's hands and held props go: set in `stage`, filled by the kit's `hand` and `draw`. */
  private stageHands: Reach[] = [];
  private stageHeld: SpriteFrame[] = [];
  private readonly kit: StageKit = {
    q: 0,
    e: 0,
    v: '',
    out: 0,
    mood: 'easy',
    now: 0,
    live: false,
    size: 0,
    body: null as unknown as BodyState,
    config: null as unknown as AvatarConfig,
    emotes: null as unknown as AvatarConfig['behavior']['emotes'],
    put: () => {},
    hand: (x, y, wx, wy) => void this.stageHands.push({ x, y, wx, wy }),
    draw: (sprite) => void this.stageHeld.push(sprite),
    once: () => false,
    every: () => false,
    flip: () => this.flip,
    spawn: () => {},
    letter: () => {},
    sweat: () => {},
    tear: () => {},
    random: () => this.host.random(),
    ripple: (at, from, to, strength, life) => this.host.ripple(at, from, to, strength, life),
    emit: (particle) => this.host.spawn(particle),
  };
  private nextAt = 0;
  /** The gap asked for (`pastimeEveryMs`) when the wait under way was set, to notice it being changed. */
  private everyWas: number | null = null;
  private last: PastimeId | null = null;
  /** The last request handled, by identity: two made in the same millisecond are still two. */
  private seenAsk: object | null = null;
  private quietSince: number | null = null;
  private idleSince: number | null = null;
  /** One-shot effects already fired, by name. */
  private fired = new Set<string>();
  /** The timers behind `every`: one per call (see `RepeatTimers`). */
  private readonly timers = new RepeatTimers();
  private nextMoodAt = 0;
  private flip = 1;
  /** A pastime is due while it naps: it wants waking, until someone collects that. */
  private stir = false;
  private stirAskedAt = -Infinity;
  /** Whether it was asleep at the last update, to notice the moment it drops off. */
  private napping = false;
  /** One that ran to its end, until someone collects it. */
  private ended: { name: PastimeId; good: boolean; greeting: boolean } | null = null;

  constructor(private readonly host: FlairHost) {}

  /** The pastime playing now, if any. */
  get active(): PastimeId | null {
    return this.current?.name ?? null;
  }

  /** Whether the pastime playing now is one that dozes off (`PastimeDef.dozes`). */
  get dozes(): boolean {
    return this.current !== null && pastimeDef(this.current.name)?.dozes === true;
  }

  /** Which way the current pastime is turning out. */
  get version(): string | null {
    return this.current?.version ?? null;
  }

  /** The mood the current pastime is being played in. */
  get mood(): PastimeMood | null {
    return this.current?.mood ?? null;
  }

  /** True once when a pastime is due and it is napping: for waking the engine (`AvatarEngine.stir`). */
  takeStir(): boolean {
    const stir = this.stir;
    this.stir = false;
    return stir;
  }

  /** A pastime that has just run to its end, once: for telling the engine what it did for it. */
  takeEnded(): { name: PastimeId; good: boolean; greeting: boolean } | null {
    const ended = this.ended;
    this.ended = null;
    return ended;
  }

  /** The feeling it is ending on, while that is being acted out. */
  feeling(now: number): { emotion: EmotionId; since: number; until: number } | null {
    const current = this.current;
    if (!current || current.coda === null || current.codaSince === null) return null;
    if (now - current.codaSince >= CODA_MS) return null;
    return { emotion: current.coda, since: current.codaSince, until: current.codaSince + CODA_MS };
  }

  /** Put away whatever is playing, at once and without the feeling after it. */
  cancel(now: number): void {
    if (!this.current || this.stoppedAt !== null) return;
    this.current.coda = null;
    this.stoppedAt = now;
  }

  /** Decide whether one starts, carries on or stops. Call once a frame. `hold` keeps new ones from starting. */
  update(ctx: FlairContext, hold = false): void {
    const { view, now, still, config } = ctx;
    const { behavior } = config;

    this.quietSince = view.energy < 0.1 ? (this.quietSince ?? now) : null;
    this.idleSince = view.state === 'idle' ? (this.idleSince ?? now) : null;

    const settled = view.reaction === null && (ctx.world?.mode ?? 'perched') === 'perched';
    const idle = view.state === 'idle' && view.drowsiness < 0.3;
    const waiting =
      (view.state === 'working' || view.state === 'thinking') &&
      !view.powered &&
      this.quietSince !== null &&
      now - this.quietSince > QUIET_BEFORE_BREAK_MS;

    // Carry on only while nothing has changed.
    if (this.current && this.stoppedAt === null) {
      const over = now - this.current.since >= this.current.ms;
      const interrupted =
        !settled ||
        view.state !== this.current.state ||
        (this.current.state === 'idle' ? view.drowsiness > 0.6 : view.energy >= 0.1) ||
        still ||
        (!behavior.pastimes && !this.current.asked);
      if (over || interrupted) this.stoppedAt = now;
      if (over && !interrupted) {
        // It finished in peace: note what it did for it, and act out how it feels about how that went.
        const { name, version, greeting } = this.current;
        this.ended = { name, good: versionsOf(name)[0]?.name === version, greeting };
        if (this.current.coda) this.current.codaSince = now;
      }
    }
    if (this.current && this.stoppedAt !== null) {
      const { codaSince } = this.current;
      const feelingDone =
        codaSince === null || now - codaSince >= CODA_MS || !settled || view.state !== this.current.state || still;
      if (feelingDone && (this.presence.value < 0.05 || codaSince !== null)) {
        this.current = null;
        this.stoppedAt = null;
        this.nextAt = now + this.gap(config);
      }
    }

    if (this.nextAt === 0) this.nextAt = now + this.gap(config) * (0.35 + 0.3 * this.host.random());
    // Switched off is not waiting: one that came due meanwhile is not owed
    // the moment they are switched back on. The next is a full gap away.
    else if (!behavior.pastimes && !this.current && now >= this.nextAt) this.nextAt = now + this.gap(config);
    // The gap was changed while it waited: what is left of the wait changes
    // in proportion, rather than the old gap being seen out first.
    const every = Math.max(5_000, behavior.pastimeEveryMs);
    if (this.everyWas !== null && every !== this.everyWas && this.nextAt > now && Number.isFinite(every / this.everyWas)) {
      this.nextAt = now + (this.nextAt - now) * (every / this.everyWas);
    }
    this.everyWas = every;

    // Coming due while it naps from having nothing to do, and someone was
    // about not long ago: it wakes itself a minute early, comes round, plays
    // it when it is due, and stays up (the engine counts the pastime it woke
    // for as keeping it awake). Asked at most every few seconds, in case the
    // engine says no.
    const napping = view.state === 'sleeping';
    if (napping && !this.current && behavior.pastimes) {
      const mayStir = !still && behavior.pastimeWakeMs > 0 && now - view.lastActivityAt < behavior.pastimeWakeMs;
      const wakeAt = this.nextAt - WAKE_BEFORE_MS;
      if (!this.napping && wakeAt < now + MIN_NAP_MS) {
        // It has just dropped off with one due at once, or nearly (it came due
        // in its last drowsy minute, when it starts nothing). That one is
        // missed: waking for it would be dropping off and starting awake in
        // the same moment. The next comes a full gap on.
        this.nextAt = now + this.gap(config);
      } else if (!mayStir && now >= wakeAt) {
        // Nobody about for too long to wake for it: it sleeps through this
        // one. Left overdue, it would wake the moment someone's pointer moved
        // somewhere in the window, which is not a reason to wake.
        this.nextAt = now + this.gap(config);
      } else if (mayStir && now >= wakeAt && now - this.stirAskedAt > STIR_RETRY_MS) {
        this.stir = true;
        this.stirAskedAt = now;
      }
    }
    this.napping = napping;

    // Asked for by name: play it now, if it is free to.
    const ask = view.pastimeAsk;
    let wanted: PastimeId | null = null;
    let asked: typeof ask = null;
    let greeting = false;
    if (ask && ask !== this.seenAsk) {
      // It may need a moment to wake or to finish reacting; after that the request lapses.
      if (now - ask.at > 4_000 || still) this.seenAsk = ask;
      else if (settled && idle && !hold) {
        this.seenAsk = ask;
        wanted = ask.name ?? this.pick(ctx);
        asked = ask;
      }
    } else if (!this.current && behavior.pastimes && !still && settled && !ctx.hover && !hold) {
      const rested = idle && this.idleSince !== null && now - this.idleSince > SETTLE_MS;
      // The first time it sees you each day, it says hello in its own way.
      const unGreeted = behavior.dayNight && view.day !== '' && view.life.greeted !== view.day;
      if (unGreeted && rested && now - (this.idleSince ?? now) > HELLO_AFTER_MS) {
        const choices = greeters(dayPart(view.hour), behavior.pastimeKinds);
        wanted = choices[Math.floor(this.host.random() * choices.length)] ?? this.pick(ctx);
        greeting = wanted !== null;
      } else if (now >= this.nextAt && (rested || waiting)) {
        wanted = this.pick(ctx);
        // Every kind is switched off: nothing is owed when one is switched back on.
        if (wanted === null) this.nextAt = now + this.gap(config);
      }
    }
    if (wanted) {
      const mixed = behavior.pastimeFeelings;
      const versions = versionsOf(wanted);
      // Plainly, things go well; mixed, any of its versions may play.
      // A hello always goes well; otherwise, mixed, any of its versions may play.
      const version =
        versions.find((entry) => entry.name === asked?.version) ?? (mixed && !greeting ? this.draw(versions, ctx) : versions[0]) ?? versions[0];
      const mood = asked?.mood ?? (mixed && !greeting ? this.moodFor(ctx) : greeting ? 'cheerful' : 'easy');
      const fitting = version?.feelings ?? [];
      const drawn = greeting ? 'greet' : mixed ? (fitting[Math.floor(this.host.random() * fitting.length)] ?? null) : null;
      const coda = asked?.feeling ? (asked.feeling === 'none' ? null : asked.feeling) : drawn;
      this.current = {
        name: wanted,
        version: version?.name ?? '',
        since: now,
        ms: msOf(wanted) * MOOD_PACE[mood],
        state: view.state,
        mood,
        asked: asked !== null,
        greeting,
        coda,
        codaSince: null,
      };
      this.stoppedAt = null;
      this.last = wanted;
      this.fired.clear();
      this.timers.reset(`pastime ${wanted}/${version?.name ?? ''}`);
      this.nextMoodAt = now + 600;
      this.presence.value = 0;
    }

    this.presence.target = this.current && this.stoppedAt === null ? 1 : 0;
    if (still) this.presence.snap();
    else this.presence.step(ctx.dt);
  }

  /** Where it is in the pastime: how far through, and for how many milliseconds. */
  private progress(now: number): Moment | null {
    const current = this.current;
    if (!current) return null;
    const e = (this.stoppedAt ?? now) - current.since;
    // One object, filled in again each call: this runs twice a frame.
    const at = this.moment;
    at.name = current.name;
    at.v = current.version;
    at.q = clamp(e / current.ms, 0, 1);
    at.e = e;
    at.out = clamp(this.presence.value, 0, 1.15);
    at.mood = current.mood;
    return at;
  }

  /** What it does to the face and body. */
  pose(p: Targets, ctx: FlairContext): void {
    const at = this.progress(ctx.now);
    if (!at) return;
    const { q, e, v } = at;
    const k = clamp(at.out, 0, 1);

    // The mood it is in colours whatever it is doing.
    switch (at.mood) {
      case 'cheerful':
        p.blush = Math.max(p.blush, 0.35 * k);
        p.y -= 1.3 * Math.abs(Math.sin(e / 260)) * k;
        break;
      case 'sleepy':
        p.lid = Math.max(p.lid, 0.4 * k);
        p.pear += 0.16 * k;
        p.rot += 2.5 * Math.sin(e / 1_100) * k;
        break;
      case 'grumpy':
        p.slant -= 9 * k;
        p.lid = Math.max(p.lid, 0.2 * k);
        break;
      case 'dreamy':
        p.blush = Math.max(p.blush, 0.5 * k);
        p.lid = Math.max(p.lid, 0.16 * k);
        p.rot += 3 * Math.sin(e / 900) * k;
        break;
      case 'hyper':
        p.x += 0.8 * Math.sin(e / 45) * k;
        p.stretch += 0.02 * Math.sin(e / 70) * k;
        break;
      case 'easy':
        break;
    }

    const def = pastimeDef(at.name);
    if (!def) return;
    // One object, filled in again each frame.
    const m = this.poseAt;
    m.q = q;
    m.e = e;
    m.v = v;
    m.k = k;
    m.mood = at.mood;
    m.ctx = ctx;
    def.pose(p, m);
  }

  /** Put its props in the frame and say where the hands and mouth go. */
  stage(ctx: FlairContext, body: BodyState, held: SpriteFrame[], hands: Reach[]): PastimeStage {
    const at = this.progress(ctx.now);
    if (!at || at.out < 0.02) return NOTHING;
    const { q, e, out, v } = at;
    const { now, config } = ctx;
    const emotes = config.behavior.emotes;
    const live = this.stoppedAt === null;
    const size = config.look.propScale * out;
    const put = (kind: SpriteKind, x: number, y: number, rot: number, scale = 1, opacity = 1, sx?: number): void => {
      // Things come out from behind it and go back the same way.
      const k = clamp(out, 0, 1);
      held.push({ kind, x: body.x + x * k, y: body.y + lerp(8, y, k), scale: scale * size, sx, rot, opacity });
    };
    const once = (name: string, when: number): boolean => {
      if (!live || q < when || this.fired.has(name)) return false;
      this.fired.add(name);
      return true;
    };
    this.timers.frame();
    const every = (ms: number, id?: string): boolean => {
      if (!this.timers.due(ms, now, live, id)) return false;
      this.flip = -this.flip;
      return true;
    };
    const spawn = (particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void =>
      this.host.spawn({ ...FREE, born: now, ...particle, x: body.x + (particle.x ?? 0), y: body.y + (particle.y ?? 0) });
    const letter = (text: string, x: number, y: number, rot: number): void => {
      if (!emotes.sfx) return;
      spawn({ kind: 'sfx', text, tone: 'paper', life: 1_000, x, y, vy: -6, scale0: 1, scale1: 1.12, rot0: rot });
    };
    const sweat = (): void => {
      if (emotes.sweat) spawn({ kind: 'drop', life: 800, x: 21, y: -14, vy: 14, scale0: 1, scale1: 1.1 });
    };
    const tear = (): void => {
      const eye = body.eyes[this.flip > 0 ? 1 : 0];
      spawn({ kind: 'drop', life: 700, x: eye.x, y: eye.y + 6, vy: 16, gravity: 30, scale0: 0.6, scale1: 0.7 });
    };

    if (live && now >= this.nextMoodAt) {
      const side = this.host.random() < 0.5 ? -1 : 1;
      switch (at.mood) {
        case 'cheerful':
          this.nextMoodAt = now + 2_300;
          if (emotes.music) spawn({ kind: 'note', life: 1_200, x: -24 * side, y: -22, vx: -6 * side, vy: -12, wobble: 3, wobbleRate: 5, scale0: 1.1, scale1: 1.6 });
          break;
        case 'sleepy':
          this.nextMoodAt = now + 3_400;
          if (emotes.sleep) spawn({ kind: 'z', life: 1_300, x: -20, y: -22, vx: -5, vy: -10, wobble: 2, wobbleRate: 3, scale0: 0.6, scale1: 1.2 });
          break;
        case 'grumpy':
          this.nextMoodAt = now + 60_000;
          if (emotes.manga) spawn({ kind: 'anger', life: 1_500, x: -20, y: -24, scale0: 0.8, scale1: 1 });
          break;
        case 'dreamy':
          this.nextMoodAt = now + 1_900;
          if (emotes.love) spawn({ kind: 'heart', life: 1_400, x: -22 * side, y: -20, vx: -4 * side, vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.3 });
          break;
        case 'hyper':
          this.nextMoodAt = now + 800;
          spawn({ kind: 'spark', life: 420, x: -26 * side, y: -18 + 20 * this.host.random(), scale0: 0.5, scale1: 1.3, spin: 220 });
          break;
        case 'easy':
          this.nextMoodAt = now + 60_000;
          break;
      }
    }

    const def = pastimeDef(at.name);
    if (!def) return NOTHING;
    // The kit every pastime gets; a built-in one may use the rest of it too.
    const kit = this.kit;
    kit.q = q;
    kit.e = e;
    kit.v = v;
    kit.out = out;
    kit.mood = at.mood;
    kit.now = now;
    kit.live = live;
    kit.size = size;
    kit.body = body;
    kit.config = config;
    kit.emotes = emotes;
    kit.put = put;
    kit.once = once;
    kit.every = every;
    kit.spawn = spawn;
    kit.letter = letter;
    kit.sweat = sweat;
    kit.tear = tear;
    this.stageHands = hands;
    this.stageHeld = held;
    return def.stage(kit) ?? NOTHING;
  }

  /**
   * One at random from those switched on, never the one just played, leaning
   * toward what suits the hour and how it is feeling.
   */
  private pick(ctx: FlairContext): PastimeId | null {
    const { config, view } = ctx;
    const kinds = config.behavior.pastimeKinds;
    const allowed: PastimeId[] = PASTIMES.filter((name) => kinds[name]);
    // A pack's pastimes come after the built-in ones, and are on unless switched off by name.
    const all = pastimeNames();
    for (let i = PASTIMES.length; i < all.length; i++) {
      const name = all[i] as PastimeId;
      if (kinds[name] !== false) allowed.push(name);
    }
    if (allowed.length === 0) return null;
    const fresh = allowed.length > 1 ? allowed.filter((name) => name !== this.last) : allowed;
    const part = config.behavior.dayNight ? dayPart(view.hour) : null;
    const mood = config.behavior.life ? lifeMood(view.life) : 'content';
    const weights = fresh.map((name) => {
      const leaning = leaningsOf(name);
      return (part ? (leaning[part] ?? 1) : 1) * (mood === 'content' ? 1 : (leaning[mood] ?? 1));
    });
    // Nothing fits at all (everything suitable is switched off): any of them will do.
    if (weights.every((weight) => weight <= 0)) return fresh[Math.floor(this.host.random() * fresh.length)] ?? null;
    return this.weighted(fresh, weights) ?? fresh[0] ?? null;
  }

  /** One version at random: in good spirits things tend to go well, wound up they tend not to. */
  private draw(versions: readonly PastimeVersion[], ctx: FlairContext): PastimeVersion | undefined {
    const { life } = ctx.view;
    const felt = ctx.config.behavior.life;
    const weights = versions.map((entry, index) => {
      const base = entry.weight ?? 1;
      if (!felt) return base;
      return index === 0 ? base * (1 + Math.max(0, life.spirits)) : base * (1 + life.stress + 0.5 * Math.max(0, -life.spirits));
    });
    return this.weighted(versions, weights);
  }

  /** The mood to play it in: its own, if its inner life is showing. */
  private moodFor(ctx: FlairContext): PastimeMood {
    const { life, hour } = ctx.view;
    const { behavior } = ctx.config;
    const night = behavior.dayNight && dayPart(hour) === 'night';
    const up = behavior.life ? Math.max(0, life.spirits) : 0;
    const down = behavior.life ? Math.max(0, -life.spirits) : 0;
    const stress = behavior.life ? life.stress : 0;
    const fatigue = behavior.life ? life.fatigue : 0;
    const weights: Record<PastimeMood, number> = {
      easy: 2,
      cheerful: 1 + 3 * up,
      sleepy: 0.6 + 3 * fatigue + (night ? 1.5 : 0),
      grumpy: 0.4 + 3 * stress + 1.5 * down,
      dreamy: 0.8 + up,
      hyper: 0.6 + stress,
    };
    return this.weighted(PASTIME_MOODS, PASTIME_MOODS.map((mood) => weights[mood])) ?? 'easy';
  }

  private weighted<T>(items: readonly T[], weights: readonly number[]): T | undefined {
    const total = weights.reduce((sum, weight) => sum + Math.max(0, weight), 0);
    if (!(total > 0)) return items[0];
    let roll = this.host.random() * total;
    for (let i = 0; i < items.length; i++) {
      roll -= Math.max(0, weights[i] ?? 0);
      if (roll < 0) return items[i];
    }
    return items[items.length - 1];
  }

  private gap(config: AvatarConfig): number {
    const { pastimeEveryMs, pastimeJitterMs } = config.behavior;
    return Math.max(5_000, pastimeEveryMs) + this.host.random() * Math.max(0, pastimeJitterMs);
  }
}

