/**
 * Pastimes: little things it does for itself, so there is always something
 * to catch it at, from a sip of coffee to a butterfly landing on its head.
 * The first twenty-five are drawn here; the rest are written against
 * `pastime-kit.ts` in files of their own under `pastimes/`.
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
import { asleep, blend, fierce, halfLid, happy, sad, squeeze, wide, type Targets } from './expressions';
import type { BodyState, FlairContext, FlairHost, ParticleSpec, SpriteFrame } from './flair';
import { dayPart, lifeMood, type DayPart, type LifeMood } from './life';
import { MOUTH, bell, type PackPastimeDef, type PackPastimeVersion, type PastimeDef, type PastimeStage, type PastimeVersion, type StageKit } from './pastime-kit';
import { EXTRA_PASTIMES } from './pastimes/index';
import { addedPastime, pastimeNames } from './registry';
import { RepeatTimers } from './repeat';
import type { SpriteKind } from './shapes';
import { Spring, clamp, lerp, smoothstep } from './spring';

/** How long each one takes, in an easy mood. */
const OWN_MS: Partial<Record<PastimeName, number>> = {
  coffee: 9_000,
  cookie: 7_600,
  game: 9_000,
  gum: 6_600,
  comic: 9_000,
  music: 8_000,
  plane: 6_400,
  stretch: 5_200,
  juggle: 8_000,
  doze: 6_400,
  sneeze: 4_400,
  bubbles: 7_400,
  selfie: 6_400,
  balloon: 7_600,
  umbrella: 8_200,
  dance: 7_000,
  hiccup: 6_400,
  meditate: 8_400,
  workout: 7_200,
  butterfly: 9_000,
  plant: 9_000,
  stargaze: 8_400,
  squeeze: 6_400,
  teeth: 7_000,
  noodles: 8_600,
};

/** A pastime written against the kit, if this one is. */
const extra = (name: PastimeName): PastimeDef | undefined => EXTRA_PASTIMES[name];

/** A pastime written against the kit, built-in or from a pack. */
const kitted = (name: PastimeId): PackPastimeDef | undefined =>
  Object.hasOwn(EXTRA_PASTIMES, name) ? EXTRA_PASTIMES[name as PastimeName] : addedPastime(name);

const each = <T>(value: (name: PastimeName) => T): Record<PastimeName, T> =>
  Object.fromEntries(PASTIMES.map((name) => [name, value(name)])) as Record<PastimeName, T>;

/** How long each one takes, in an easy mood. */
export const PASTIME_MS: Record<PastimeName, number> = each((name) => extra(name)?.ms ?? OWN_MS[name] ?? 6_000);

export type { PastimeDef, PastimeStage, PastimeVersion, PoseMoment, StageKit } from './pastime-kit';

/**
 * Every pastime's versions. The first is the one where things go well. With
 * several ways for each to go wrong, the good one weighs more, so things still
 * go well about as often as they did when there were only two.
 */
const OWN_VERSIONS: Partial<Record<PastimeName, readonly PastimeVersion[]>> = {
  coffee: [
    { name: 'good', feelings: ['joy', 'love', 'relieved', 'determined'], weight: 3 },
    { name: 'hot', feelings: ['shock', 'cry', 'embarrassed', 'panic'] },
    { name: 'empty', feelings: ['sad', 'confused', 'sulk'] },
    // Too bitter, so in go the sugar cubes, one, two, three: then it is just right.
    { name: 'bitter', feelings: ['relieved', 'smug', 'joy'] },
  ],
  cookie: [
    { name: 'yum', feelings: ['love', 'joy', 'laugh', 'grateful'], weight: 3 },
    { name: 'dropped', feelings: ['sad', 'cry', 'shock', 'sulk'] },
    // It looked like chocolate chip.
    { name: 'raisin', feelings: ['disgust', 'sulk', 'angry', 'shock'] },
    // A crumb-sized friend hops up, and gets half.
    { name: 'share', feelings: ['love', 'grateful', 'joy'] },
  ],
  game: [
    { name: 'win', feelings: ['proud', 'joy', 'excited', 'smug'], weight: 4 },
    { name: 'lose', feelings: ['sad', 'angry', 'cry', 'sulk'], weight: 2 },
    // A new best: stunned stillness, then it goes off like a firework.
    { name: 'highscore', feelings: ['excited', 'awe', 'proud', 'joy'] },
    // Losing, losing, losing again: the console goes down.
    { name: 'ragequit', feelings: ['angry', 'sulk', 'no'] },
    // The battery dies at the worst moment.
    { name: 'battery', feelings: ['shock', 'cry', 'panic', 'sad'] },
  ],
  gum: [
    { name: 'popped', feelings: ['embarrassed', 'laugh', 'shock'] },
    { name: 'huge', feelings: ['proud', 'joy', 'smug'] },
    // So big it lifts it off its feet, until it pops.
    { name: 'float', feelings: ['excited', 'shock', 'laugh', 'scared'] },
  ],
  comic: [
    { name: 'funny', feelings: ['laugh', 'joy', 'mischief'], weight: 2 },
    { name: 'sad', feelings: ['cry', 'sad', 'love'] },
    { name: 'twist', feelings: ['shock', 'nervous', 'confused', 'awe'] },
    { name: 'romance', feelings: ['love', 'embarrassed', 'shy'] },
    // A page that makes it jump and hide behind the book.
    { name: 'scary', feelings: ['scared', 'panic', 'nervous'] },
  ],
  music: [
    { name: 'jam', feelings: ['joy', 'love', 'yes', 'excited'], weight: 3 },
    { name: 'ballad', feelings: ['sad', 'cry', 'love'] },
    // The headphones come off; the tune does not.
    { name: 'earworm', feelings: ['confused', 'exhausted', 'laugh', 'sulk'] },
    // Shuffle picks something soppy. It cringes, gives in, sings along: and sees you watching.
    { name: 'wrong', feelings: ['embarrassed', 'shy', 'laugh'] },
  ],
  plane: [
    { name: 'caught', feelings: ['proud', 'joy', 'smug'], weight: 3 },
    { name: 'bonk', feelings: ['embarrassed', 'shock', 'laugh'] },
    { name: 'lost', feelings: ['sad', 'greet', 'sulk'] },
    // A loop the loop, and a landing on its head.
    { name: 'loop', feelings: ['laugh', 'confused', 'awe'] },
  ],
  stretch: [
    { name: 'good', feelings: ['determined', 'joy', 'relieved'], weight: 3 },
    { name: 'cramp', feelings: ['shock', 'cry', 'embarrassed'] },
    // A crack like a dropped tray, then the bliss of it.
    { name: 'crack', feelings: ['relieved', 'shock', 'laugh'] },
    // Up on its toes, further, further, over.
    { name: 'topple', feelings: ['embarrassed', 'laugh', 'confused'] },
  ],
  juggle: [
    { name: 'caught', feelings: ['proud', 'joy', 'smug'], weight: 2 },
    { name: 'dropped', feelings: ['embarrassed', 'nervous', 'sad'] },
    // One goes too high and comes down on its head.
    { name: 'bonk', feelings: ['confused', 'laugh', 'embarrassed'] },
  ],
  doze: [
    { name: 'caught', feelings: ['embarrassed', 'nervous', 'shy'], weight: 2 },
    { name: 'deep', feelings: ['sleepy', 'relieved', 'joy'] },
    // The falling dream: a jolt that throws it awake.
    { name: 'falling', feelings: ['scared', 'shock', 'relieved', 'panic'] },
    // A nose bubble that breathes with it, until it pops.
    { name: 'bubble', feelings: ['confused', 'embarrassed', 'shock'] },
  ],
  sneeze: [
    { name: 'big', feelings: ['embarrassed', 'shock', 'laugh'], weight: 3 },
    { name: 'false', feelings: ['confused', 'nervous', 'sulk'] },
    // One, two, three, four, and it cannot stop.
    { name: 'chain', feelings: ['exhausted', 'confused', 'laugh'] },
    // Held in with both hands: it puffs up, and lets out a squeak.
    { name: 'stifled', feelings: ['relieved', 'proud', 'embarrassed'] },
  ],
  bubbles: [
    { name: 'drift', feelings: ['joy', 'love', 'awe'], weight: 3 },
    { name: 'nose', feelings: ['shock', 'laugh', 'embarrassed'] },
    // One slow breath, one enormous bubble, and it settles over it.
    { name: 'giant', feelings: ['awe', 'excited', 'laugh'] },
    // The mixture has dried up: nothing but one sad little bubble.
    { name: 'dud', feelings: ['sulk', 'sad', 'bored'] },
  ],
  selfie: [
    { name: 'great', feelings: ['proud', 'joy', 'love', 'smug'], weight: 3 },
    { name: 'blinked', feelings: ['embarrassed', 'laugh', 'no'] },
    // A little bird hops onto its head just as the shutter goes.
    { name: 'photobomb', feelings: ['laugh', 'confused', 'joy'] },
    // The flash goes off in its face: seeing spots.
    { name: 'flash', feelings: ['confused', 'shock', 'exhausted'] },
  ],
  balloon: [
    { name: 'popped', feelings: ['shock', 'embarrassed', 'laugh', 'scared'] },
    { name: 'away', feelings: ['sad', 'cry', 'greet'] },
    // Squeak, twist, squeak: a balloon dog.
    { name: 'animal', feelings: ['proud', 'joy', 'excited'] },
    // A slow leak, a sad whine, and a limp skin on a string.
    { name: 'deflate', feelings: ['sad', 'sulk', 'exhausted'] },
  ],
  umbrella: [
    { name: 'dry', feelings: ['proud', 'joy', 'smug'], weight: 3 },
    { name: 'soaked', feelings: ['sad', 'angry', 'cry', 'sulk'] },
    // Blown inside out, and it fills with rain.
    { name: 'inside', feelings: ['confused', 'laugh', 'sulk'] },
    // The rain stops and a rainbow comes out.
    { name: 'rainbow', feelings: ['awe', 'joy', 'love'] },
  ],
  dance: [
    { name: 'nailed', feelings: ['proud', 'joy', 'excited'], weight: 2 },
    { name: 'tripped', feelings: ['embarrassed', 'laugh', 'nervous'] },
    // A spin, and another, and the room keeps going after it stops.
    { name: 'spin', feelings: ['confused', 'laugh', 'exhausted'] },
  ],
  hiccup: [
    { name: 'cured', feelings: ['proud', 'joy', 'relieved'], weight: 2 },
    { name: 'again', feelings: ['confused', 'embarrassed', 'angry', 'sulk'] },
    // One hiccup so big it leaves the ground, and that was the last of them.
    { name: 'jump', feelings: ['shock', 'laugh', 'relieved'] },
  ],
  meditate: [
    { name: 'serene', feelings: ['proud', 'yes', 'joy', 'relieved'], weight: 3 },
    { name: 'asleep', feelings: ['sleepy', 'embarrassed'] },
    // A fly will not leave it in peace.
    { name: 'fly', feelings: ['angry', 'sulk', 'exhausted'] },
    // It actually rises.
    { name: 'levitate', feelings: ['awe', 'proud', 'smug'] },
  ],
  workout: [
    { name: 'strong', feelings: ['determined', 'proud', 'excited'], weight: 2 },
    { name: 'wiped', feelings: ['sleepy', 'sad', 'cry', 'exhausted'] },
    // The dumbbell does not move. At all.
    { name: 'heavy', feelings: ['sulk', 'exhausted', 'embarrassed'] },
  ],
  butterfly: [
    { name: 'stays', feelings: ['love', 'joy', 'awe'], weight: 3 },
    { name: 'shy', feelings: ['sad', 'confused', 'sulk'] },
    // It lands on its nose, tickles, and is sneezed away.
    { name: 'sneeze', feelings: ['laugh', 'embarrassed', 'sad'] },
    // A second one comes, and they dance round its head.
    { name: 'friends', feelings: ['love', 'joy', 'excited'] },
  ],
  plant: [
    { name: 'blooms', feelings: ['love', 'proud', 'joy'], weight: 2 },
    { name: 'wilts', feelings: ['sad', 'cry', 'shock'] },
    // It does not stop growing.
    { name: 'giant', feelings: ['shock', 'awe', 'laugh'] },
  ],
  stargaze: [
    { name: 'wish', feelings: ['love', 'joy', 'proud', 'grateful'], weight: 3 },
    { name: 'missed', feelings: ['confused', 'sad', 'sleepy', 'sulk'] },
    // A whole shower of them: too many wishes to make.
    { name: 'shower', feelings: ['awe', 'excited', 'love'] },
    // That is not a star.
    { name: 'ufo', feelings: ['shock', 'curious', 'scared', 'greet'] },
  ],
  squeeze: [
    { name: 'calm', feelings: ['joy', 'proud', 'yes', 'relieved'], weight: 2 },
    { name: 'burst', feelings: ['shock', 'embarrassed', 'laugh'] },
    // The ball goes to slime and will not come off its hand.
    { name: 'slime', feelings: ['disgust', 'confused', 'laugh'] },
  ],
  teeth: [
    { name: 'fresh', feelings: ['proud', 'joy', 'smug'], weight: 2 },
    { name: 'foam', feelings: ['embarrassed', 'laugh', 'shock'] },
    // Far too minty: watering eyes and icy breath.
    { name: 'mint', feelings: ['shock', 'cry', 'laugh'] },
  ],
  noodles: [
    { name: 'slurp', feelings: ['joy', 'love', 'proud', 'grateful'], weight: 3 },
    { name: 'splash', feelings: ['shock', 'embarrassed', 'laugh'] },
    // Hot. Hot hot hot. Fire.
    { name: 'spicy', feelings: ['panic', 'cry', 'determined'] },
    // One noodle that never ends.
    { name: 'endless', feelings: ['awe', 'exhausted', 'laugh'] },
  ],
};

/** Every pastime's versions. The first is the one where things go well. */
export const PASTIME_VERSIONS: Record<PastimeName, readonly PastimeVersion[]> = each(
  (name) => extra(name)?.versions ?? OWN_VERSIONS[name] ?? [{ name: 'plain', feelings: ['joy'] }],
);

/**
 * What each pastime suits: a time of day, a state of mind. 1 is neutral,
 * more makes it likelier then, 0 rules it out (no stargazing at noon).
 */
const OWN_LEANINGS: Partial<Record<PastimeName, Partial<Record<DayPart | Exclude<LifeMood, 'content'>, number>>>> = {
  coffee: { morning: 4, night: 0.3, tired: 5 },
  cookie: { day: 1.5, evening: 1.3 },
  game: { evening: 2, happy: 1.5, stressed: 0.6 },
  gum: { day: 1.3 },
  comic: { evening: 2, night: 1.5 },
  music: { evening: 1.5, happy: 1.5, glum: 1.5 },
  plane: { day: 1.5, happy: 1.4 },
  stretch: { morning: 3, tired: 3 },
  juggle: { happy: 3, tired: 0.4, stressed: 0.5 },
  doze: { night: 2.5, morning: 0.5, tired: 5 },
  sneeze: {},
  bubbles: { day: 1.3, happy: 2.2 },
  selfie: { happy: 2.4, glum: 0.3, stressed: 0.5 },
  balloon: { happy: 1.5 },
  umbrella: { glum: 2, stressed: 1.3 },
  dance: { happy: 3.5, tired: 0.3, glum: 0.3, stressed: 0.4 },
  hiccup: {},
  meditate: { evening: 1.3, stressed: 7 },
  workout: { morning: 1.8, night: 0.3, stressed: 3, tired: 0.2 },
  butterfly: { morning: 1.3, day: 1.6, night: 0.2 },
  plant: { morning: 1.8, day: 1.3, night: 0.3 },
  stargaze: { night: 5, evening: 1.5, morning: 0, day: 0 },
  squeeze: { stressed: 7, happy: 0.4 },
  teeth: { morning: 3, night: 2.5, day: 0.3 },
  noodles: { day: 2.5, evening: 2, morning: 0.5 },
};

/** What every pastime suits, by time of day and state of mind. */
export const PASTIME_LEANINGS = each((name) => extra(name)?.leans ?? OWN_LEANINGS[name] ?? {});
const LEANINGS = PASTIME_LEANINGS;

/** What it reaches for when it says hello, by time of day. Each goes well. */
const OWN_GREETINGS: Record<DayPart, readonly PastimeName[]> = {
  morning: ['coffee', 'stretch', 'teeth'],
  day: ['stretch', 'dance', 'noodles'],
  evening: ['dance', 'music', 'cookie'],
  night: ['stargaze', 'stretch'],
};
const GREETINGS: Record<DayPart, readonly PastimeName[]> = {
  morning: greeting('morning'),
  day: greeting('day'),
  evening: greeting('evening'),
  night: greeting('night'),
};
function greeting(part: DayPart): PastimeName[] {
  return [...OWN_GREETINGS[part], ...PASTIMES.filter((name) => extra(name)?.greets?.includes(part))];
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
function versionsOf(name: PastimeId): readonly PackPastimeVersion[] {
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

const NOTHING: PastimeStage = { mouth: null, head: null };

const FREE = { x: 0, y: 0, vx: 0, vy: 0, gravity: 0, wobble: 0, wobbleRate: 0, scale0: 1, scale1: 1, rot0: 0, spin: 0 };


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

    switch (at.name) {
      case 'coffee': {
        if (v === 'bitter') {
          const sip = bitterSip(q);
          const yuck = bell(q, 0.27, 0.29, 0.38, 0.44) * k;
          const sugar = bell(q, 0.42, 0.46, 0.66, 0.7) * k;
          const brave = bell(q, 0.7, 0.74, 0.86, 0.88) * k;
          const bliss = smoothstep(0.86, 0.91, q) * k;
          blend(p, squeeze, yuck);
          p.slant += 12 * yuck;
          p.x += 1.4 * Math.sin(e / 32) * yuck;
          p.stretch -= 0.09 * yuck;
          p.pear += 0.25 * yuck;
          // Counting the sugar in, very seriously.
          p.gazeX = lerp(p.gazeX, 0.75, sugar);
          p.gazeY = lerp(p.gazeY, 0.1 + 0.45 * sugarDrop(q), sugar);
          p.slant -= 8 * sugar;
          // The second sip, one eye shut in case.
          p.wink = Math.max(p.wink, brave);
          p.slant += 6 * brave;
          blend(p, happy, sip * 0.4 * k + bliss);
          p.rot -= 6 * sip * k - 4 * Math.sin(e / 240) * bliss;
          p.blush = Math.max(p.blush, 0.7 * bliss);
          p.stretch += 0.03 * bliss;
          break;
        }
        const b = coffeeBeats(q, v);
        blend(p, happy, b.sip * (v === 'empty' ? 0.3 : 1) * k);
        blend(p, halfLid, b.sigh * 0.7 * k);
        // Too hot.
        blend(p, wide, b.burn * k);
        p.y -= 4 * b.burn * k;
        p.x += 1.3 * Math.sin(e / 40) * b.burn * k;
        p.pear += 0.2 * b.blow * k;
        // Nothing in it.
        p.slant += 9 * b.peer * k;
        p.gazeX = lerp(p.gazeX, 0.6, (1 - b.sip) * k);
        p.gazeY = lerp(p.gazeY, lerp(0.3, -0.25, b.peer), (1 - b.sip) * k);
        p.rot -= 6 * b.sip * k;
        p.blush = Math.max(p.blush, 0.55 * Math.max(b.sip, b.sigh) * (v === 'empty' ? 0 : 1) * k);
        p.stretch += 0.025 * b.sigh * k;
        break;
      }
      case 'cookie': {
        if (v === 'raisin') {
          // Chewing happily, slower, slower, stops. It turns the cookie round to look.
          const chew = bell(q, 0.2, 0.22, 0.4, 0.46) * k;
          const freeze = bell(q, 0.44, 0.46, 0.58, 0.6) * k;
          const stare = bell(q, 0.5, 0.54, 0.62, 0.64) * k;
          const yuck = bell(q, 0.62, 0.65, 0.96, 1.1) * k;
          blend(p, happy, chew * 0.9 + bell(q, 0.06, 0.12, 0.18, 0.2) * 0.6 * k);
          p.blush = Math.max(p.blush, 0.5 * chew);
          p.stretch += 0.03 * Math.sin(e / (90 + 200 * smoothstep(0.32, 0.46, q))) * chew;
          blend(p, wide, freeze * 0.6);
          p.gazeX = lerp(p.gazeX, 0.55, Math.max(freeze, stare));
          p.gazeY = lerp(p.gazeY, -0.15, Math.max(freeze, stare));
          p.slant += 10 * stare;
          // Disgust: a flat lid, a shudder, its head turned from the thing.
          blend(p, halfLid, yuck);
          p.slant -= 4 * yuck;
          p.lid = Math.max(p.lid, 0.5 * yuck);
          p.x += 1.2 * Math.sin(e / 30) * bell(q, 0.64, 0.66, 0.7, 0.74) * k;
          p.gazeX = lerp(p.gazeX, -0.7, bell(q, 0.72, 0.76, 0.96, 1.1) * k);
          p.rot -= 7 * bell(q, 0.72, 0.76, 0.96, 1.1) * k;
          p.pear += 0.2 * yuck;
          break;
        }
        if (v === 'share') {
          const notice = bell(q, 0.22, 0.25, 0.3, 0.34) * k;
          const think = bell(q, 0.3, 0.34, 0.42, 0.46) * k;
          const snap = bell(q, 0.43, 0.45, 0.48, 0.52) * k;
          const give = bell(q, 0.5, 0.54, 0.62, 0.66) * k;
          const munch = bell(q, 0.66, 0.68, 0.84, 0.88) * k;
          const glow = smoothstep(0.85, 0.9, q) * k;
          blend(p, wide, notice * 0.7);
          p.gazeX = lerp(p.gazeX, 0.85, Math.max(notice, give, glow * 0.6));
          p.gazeY = lerp(p.gazeY, 0.75, Math.max(notice, give, glow * 0.6));
          // Cookie, friend, cookie, friend.
          p.gazeX = lerp(p.gazeX, Math.sin((q - 0.3) * 60) > 0 ? 0.85 : 0.25, think);
          p.gazeY = lerp(p.gazeY, Math.sin((q - 0.3) * 60) > 0 ? 0.75 : 0.2, think);
          p.slant += 7 * think;
          blend(p, squeeze, snap);
          blend(p, happy, Math.max(give, munch, glow));
          p.rot += 8 * give;
          p.stretch += 0.03 * Math.sin(e / 90) * munch;
          p.blush = Math.max(p.blush, 0.75 * Math.max(give, munch, glow));
          p.rot += 4 * Math.sin(e / 300) * glow;
          break;
        }
        const dropped = v === 'dropped';
        const chew = dropped ? bell(q, 0.2, 0.22, 0.36, 0.4) : chewing(q);
        const gasp = dropped ? bell(q, 0.42, 0.44, 0.5, 0.56) : 0;
        const dismay = dropped ? smoothstep(0.5, 0.6, q) : 0;
        blend(p, happy, chew * 0.85 * k);
        p.stretch += 0.03 * Math.sin(e / 90) * chew * k;
        p.blush = Math.max(p.blush, 0.5 * chew * k);
        p.gazeX = lerp(p.gazeX, 0.5, (1 - chew) * k);
        p.gazeY = lerp(p.gazeY, lerp(0.45, 0.95, Math.max(gasp, dismay)), (1 - chew) * k);
        blend(p, wide, gasp * k);
        blend(p, sad, dismay * 0.85 * k);
        p.pear += 0.25 * dismay * k;
        if (!dropped) {
          const content = smoothstep(0.82, 0.9, q);
          blend(p, happy, content * k);
          p.rot += 5 * Math.sin(e / 260) * content * k;
        }
        break;
      }
      case 'game': {
        if (v === 'highscore') {
          // Harder and harder, the last move, a long stunned beat, then off like a firework.
          const playing = (1 - smoothstep(0.56, 0.58, q)) * k;
          const push = smoothstep(0.2, 0.55, q);
          const stunned = bell(q, 0.57, 0.59, 0.74, 0.77) * k;
          const dawning = bell(q, 0.68, 0.72, 0.76, 0.78) * k;
          const elated = smoothstep(0.76, 0.8, q) * k;
          p.gazeY = lerp(p.gazeY, 0.85, Math.max(playing, stunned));
          p.gazeX = lerp(p.gazeX, 0.35 * Math.sin(e / 150), playing);
          p.slant -= (9 + 8 * push) * playing;
          p.lid = Math.max(p.lid, 0.2 * playing);
          p.x += (0.7 + 1.1 * push) * Math.sin(e / (55 - 20 * push)) * playing;
          p.y += 2 * push * playing;
          p.rot += 4 * Math.sin(e / 210) * playing;
          blend(p, squeeze, bell(q, 0.54, 0.555, 0.565, 0.58) * k);
          blend(p, wide, stunned);
          p.open += 0.2 * stunned;
          p.x += 0.7 * Math.sin(e / 26) * dawning;
          p.blush = Math.max(p.blush, Math.max(dawning, elated));
          blend(p, happy, elated);
          p.y -= 10 * Math.abs(Math.sin((q - 0.78) * Math.PI * 9)) * elated;
          p.stretch += 0.05 * Math.sin((q - 0.78) * Math.PI * 18) * elated;
          break;
        }
        if (v === 'ragequit') {
          const play = 1 - smoothstep(0.64, 0.68, q);
          const fury = smoothstep(0.26, 0.66, q);
          const mashing = bell(q, 0.52, 0.54, 0.62, 0.64);
          const mash = mashing * k;
          const flinch = Math.max(bell(q, 0.28, 0.29, 0.31, 0.34), bell(q, 0.5, 0.51, 0.53, 0.56), bell(q, 0.64, 0.65, 0.67, 0.7)) * k;
          const raise = bell(q, 0.66, 0.7, 0.73, 0.745) * k;
          const slam = bell(q, 0.74, 0.745, 0.78, 0.82) * k;
          const huff = smoothstep(0.8, 0.85, q) * k;
          p.gazeY = lerp(p.gazeY, 0.85, play * k);
          p.gazeX = lerp(p.gazeX, 0.35 * Math.sin(e / 150), play * k * (1 - mash));
          blend(p, fierce, (0.3 + 0.7 * fury) * play * k);
          p.slant -= 6 * fury * play * k;
          p.x += (0.7 + 2 * mashing) * Math.sin(e / (55 - 30 * mashing)) * play * k;
          blend(p, squeeze, flinch * 0.8);
          p.y += 2 * flinch;
          // Up over its head, and down.
          blend(p, fierce, raise);
          p.gazeY = lerp(p.gazeY, -0.7, raise);
          p.stretch += 0.08 * raise - 0.14 * slam;
          p.y += 4 * slam;
          blend(p, squeeze, slam);
          // Arms folded, eyes shut, turned away.
          p.open = lerp(p.open, 0, huff);
          p.dash = lerp(p.dash, 1.05, huff);
          p.w = lerp(p.w, 0.5, huff);
          p.arc = lerp(p.arc, 0.5, huff);
          p.slant -= 12 * huff;
          p.rot -= 9 * huff;
          p.gazeX = lerp(p.gazeX, -0.6, huff);
          p.pear += 0.15 * huff;
          break;
        }
        if (v === 'battery') {
          const playing = (1 - smoothstep(0.58, 0.6, q)) * k;
          const glance = bell(q, 0.31, 0.33, 0.37, 0.39) * k;
          const frantic = smoothstep(0.42, 0.56, q);
          const dead = bell(q, 0.585, 0.6, 0.66, 0.7) * k;
          const shake = bell(q, 0.61, 0.62, 0.66, 0.68) * k;
          const peer = bell(q, 0.67, 0.7, 0.75, 0.78) * k;
          const despair = smoothstep(0.76, 0.84, q) * k;
          p.gazeY = lerp(p.gazeY, 0.85, playing);
          p.gazeX = lerp(p.gazeX, 0.35 * Math.sin(e / 150), playing);
          p.slant -= 9 * playing * (1 - frantic);
          p.slant += 12 * playing * frantic;
          p.x += (0.7 + 0.9 * frantic) * Math.sin(e / (55 - 22 * frantic)) * playing;
          p.rot += 4 * Math.sin(e / 210) * playing;
          p.gazeX = lerp(p.gazeX, -0.8, glance);
          p.gazeY = lerp(p.gazeY, -0.8, glance);
          blend(p, wide, Math.max(glance * 0.6, dead));
          p.y -= 3 * bell(q, 0.585, 0.59, 0.61, 0.64) * k;
          p.gazeY = lerp(p.gazeY, 0.4, shake);
          p.rot += 6 * Math.sin(e / 60) * shake;
          p.gazeX = lerp(p.gazeX, 0.85, peer);
          p.gazeY = lerp(p.gazeY, -0.9, peer);
          p.slant += 10 * peer;
          p.rot -= 6 * peer;
          blend(p, sad, Math.max(shake * 0.5, despair));
          p.lid = Math.max(p.lid, 0.25 * despair);
          p.pear += 0.35 * despair;
          p.rot += 5 * despair;
          p.gazeY = lerp(p.gazeY, 0.9, despair);
          break;
        }
        const playing = 1 - smoothstep(0.76, 0.8, q);
        const ending = smoothstep(0.78, 0.84, q);
        p.gazeY = lerp(p.gazeY, 0.85, playing * k);
        p.gazeX = lerp(p.gazeX, 0.35 * Math.sin(e / 150), playing * k);
        p.slant -= 9 * playing * k;
        p.lid = Math.max(p.lid, 0.16 * playing * k);
        p.x += 0.7 * Math.sin(e / 55) * playing * k;
        p.rot += 4 * Math.sin(e / 210) * playing * k;
        if (v === 'win') {
          blend(p, happy, ending * k);
          p.y -= 6 * Math.abs(Math.sin((q - 0.8) * Math.PI * 12)) * ending * k;
          p.blush = Math.max(p.blush, 0.6 * ending * k);
        } else {
          blend(p, sad, ending * k);
          p.pear += 0.3 * ending * k;
          p.rot += 5 * ending * k;
        }
        break;
      }
      case 'gum': {
        if (v === 'float') {
          const blow = bell(q, 0.24, 0.3, 0.755, 0.76) * k;
          const rise = gumLift(q, e) * k;
          const peek = bell(q, 0.62, 0.65, 0.72, 0.75) * k;
          const land = bell(q, 0.8, 0.81, 0.84, 0.9) * k;
          const daze = smoothstep(0.84, 0.9, q) * k;
          p.gazeX = lerp(p.gazeX, 0.3, blow);
          p.gazeY = lerp(p.gazeY, 0.3, blow * (1 - peek));
          p.stretch += 0.015 * Math.sin(e / 80) * (1 - smoothstep(0.2, 0.26, q)) * k;
          p.y -= rise;
          p.pear -= 0.25 * clamp(rise / 16, 0, 1);
          p.rot += 6 * Math.sin(e / 380) * clamp(rise / 16, 0, 1);
          // Up here! Then: down there is a long way.
          blend(p, wide, bell(q, 0.48, 0.52, 0.6, 0.64) * k + peek);
          blend(p, happy, bell(q, 0.54, 0.58, 0.6, 0.63) * 0.8 * k);
          p.gazeX = lerp(p.gazeX, -0.7, peek);
          p.gazeY = lerp(p.gazeY, 0.9, peek);
          p.slant += 12 * peek;
          p.x += 1.2 * Math.sin(e / 40) * peek;
          blend(p, wide, bell(q, 0.755, 0.76, 0.8, 0.82) * k);
          blend(p, squeeze, land);
          p.stretch -= 0.2 * land;
          p.y += 3 * land;
          blend(p, halfLid, daze * 0.6);
          p.rot += 7 * Math.sin(e / 160) * daze * (1 - smoothstep(0.94, 1, q));
          p.blush = Math.max(p.blush, 0.7 * daze);
          break;
        }
        const huge = v === 'huge';
        const blow = huge ? bell(q, 0.24, 0.3, 0.84, 0.92) : bell(q, 0.24, 0.3, 0.775, 0.78);
        p.gazeX *= 1 - blow * k;
        p.gazeY = lerp(p.gazeY, 0.75, blow * k);
        p.pear += 0.22 * blow * smoothstep(0.3, 0.75, q) * k;
        p.stretch += 0.015 * Math.sin(e / 80) * (1 - smoothstep(0.2, 0.26, q)) * k;
        if (huge) {
          const pride = smoothstep(0.92, 0.97, q);
          blend(p, halfLid, pride * 0.7 * k);
          p.rot -= 6 * pride * k;
        } else {
          const popped = bell(q, 0.78, 0.785, 0.88, 0.94);
          const sheepish = smoothstep(0.9, 0.96, q);
          blend(p, wide, popped * k);
          p.y -= 3 * popped * k;
          blend(p, happy, sheepish * 0.8 * k);
          p.blush = Math.max(p.blush, 0.8 * Math.max(popped * 0.5, sheepish) * k);
        }
        break;
      }
      case 'comic': {
        if (v === 'scary') {
          const tense = smoothstep(0.1, 0.38, q) * (1 - smoothstep(0.39, 0.4, q)) * k;
          const jump = bell(q, 0.395, 0.405, 0.43, 0.47) * k;
          const hide = bell(q, 0.44, 0.48, 0.68, 0.72) * k;
          const peek = bell(q, 0.7, 0.74, 0.84, 0.86) * k;
          const flinch = bell(q, 0.855, 0.865, 0.9, 0.94) * k;
          const after = smoothstep(0.9, 0.95, q) * k;
          const reading = 1 - Math.max(jump, hide, flinch, after);
          p.gazeY = lerp(p.gazeY, 0.8, reading * k);
          p.gazeX = lerp(p.gazeX, 0.3 * Math.sin(e / 520), reading * k * (1 - tense));
          // Leaning in, holding its breath.
          p.slant += 10 * tense + 14 * Math.max(hide, peek, after);
          p.open += 0.15 * tense;
          p.y += 1.5 * tense;
          p.x += 0.4 * Math.sin(e / 45) * tense;
          blend(p, wide, Math.max(jump, flinch));
          p.y -= 7 * jump + 4 * flinch;
          p.stretch += 0.12 * jump;
          // Peering over the top of the book, shaking.
          blend(p, wide, 0.5 * hide);
          p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 300), hide);
          p.gazeY = lerp(p.gazeY, -0.1, hide);
          p.x += 1 * Math.sin(e / 36) * Math.max(hide, after);
          p.y += 3 * hide;
          p.gazeY = lerp(p.gazeY, 0.8, peek);
          blend(p, sad, after * 0.7);
          p.pear += 0.2 * after;
          break;
        }
        // What the page does to it depends on the story.
        const giggle = v === 'funny' ? giggling(q) : 0;
        const moved = v === 'funny' ? 0 : bell(q, 0.42, 0.5, 0.88, 0.94);
        const reading = 1 - Math.max(giggle, v === 'romance' ? moved : 0);
        p.gazeY = lerp(p.gazeY, 0.8, reading * k);
        p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 460), reading * k);
        p.lid = Math.max(p.lid, 0.12 * reading * (1 - moved) * k);
        blend(p, squeeze, giggle * k);
        p.y -= 3 * Math.abs(Math.sin(e / 88)) * giggle * k;
        p.rot -= 5 * giggle * k;
        p.blush = Math.max(p.blush, 0.5 * giggle * k);
        if (v === 'sad') {
          blend(p, sad, moved * k);
          p.pear += 0.2 * moved * k;
          p.stretch += 0.02 * Math.sin(e / 140) * moved * k;
        } else if (v === 'twist') {
          blend(p, wide, moved * k);
          p.y -= 3 * bell(q, 0.44, 0.46, 0.5, 0.56) * k;
          p.stretch += 0.05 * moved * k;
        } else if (v === 'romance') {
          blend(p, happy, moved * 0.5 * k);
          p.blush = Math.max(p.blush, moved * k);
          p.rot += 4 * Math.sin(e / 200) * moved * k;
        }
        break;
      }
      case 'music': {
        if (v === 'earworm') {
          const beat = Math.sin((e / 560) * Math.PI * 2);
          const jam = (1 - smoothstep(0.38, 0.44, q)) * k;
          const off = bell(q, 0.4, 0.44, 0.48, 0.52) * k;
          const notice = bell(q, 0.5, 0.54, 0.6, 0.62) * k;
          const shake = bell(q, 0.6, 0.63, 0.76, 0.8) * k;
          const giveIn = smoothstep(0.78, 0.84, q) * k;
          blend(p, happy, 0.92 * jam + 0.8 * off);
          p.rot += 9 * beat * jam;
          p.x += 1.6 * beat * jam;
          p.y -= 2.4 * Math.abs(beat) * jam;
          p.blush = Math.max(p.blush, 0.4 * Math.max(jam, off));
          // Silence. Except it is still nodding along.
          p.rot += 3 * beat * notice;
          p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 260), notice);
          p.gazeY = lerp(p.gazeY, -0.7, notice);
          p.slant += 8 * notice;
          blend(p, squeeze, shake);
          p.rot += 13 * Math.sin(e / 70) * shake;
          p.x += 1.5 * Math.sin(e / 70) * shake;
          blend(p, halfLid, giveIn);
          p.lid = Math.max(p.lid, 0.4 * giveIn);
          p.slant += 6 * giveIn;
          p.rot += 5 * Math.sin((e / 900) * Math.PI * 2) * giveIn;
          p.pear += 0.2 * giveIn;
          break;
        }
        if (v === 'wrong') {
          const beat = Math.sin((e / 560) * Math.PI * 2);
          const sway = Math.sin((e / 760) * Math.PI * 2);
          const jam = (1 - smoothstep(0.29, 0.31, q)) * k;
          const freeze = bell(q, 0.3, 0.31, 0.35, 0.38) * k;
          const cringe = bell(q, 0.36, 0.4, 0.48, 0.52) * k;
          const along = bell(q, 0.5, 0.6, 0.7, 0.71) * k;
          const caught = bell(q, 0.71, 0.715, 0.77, 0.8) * k;
          const away = smoothstep(0.78, 0.86, q) * k;
          blend(p, happy, 0.92 * jam);
          p.rot += 9 * beat * jam;
          p.y -= 2.4 * Math.abs(beat) * jam;
          blend(p, wide, freeze);
          blend(p, squeeze, cringe);
          p.slant += 10 * cringe;
          p.x += 0.8 * Math.sin(e / 34) * cringe;
          p.stretch -= 0.06 * cringe;
          // Giving in to it, swaying with its eyes shut.
          blend(p, happy, along);
          p.rot += 13 * sway * along;
          p.x += 2.2 * sway * along;
          p.blush = Math.max(p.blush, 0.6 * along);
          // Caught: eyes straight at you.
          blend(p, wide, caught);
          p.gazeX = lerp(p.gazeX, 0, caught);
          p.gazeY = lerp(p.gazeY, 0.05, caught);
          p.blush = Math.max(p.blush, Math.max(caught, away) * 1.1);
          p.gazeX = lerp(p.gazeX, -0.85, away);
          p.gazeY = lerp(p.gazeY, 0.4, away);
          p.slant += 9 * away;
          p.rot -= 9 * away;
          p.stretch -= 0.04 * away;
          break;
        }
        const ballad = v === 'ballad';
        const beat = Math.sin((e / (ballad ? 1_300 : 560)) * Math.PI * 2);
        blend(p, ballad ? sad : happy, (ballad ? 0.6 : 0.92) * k);
        if (ballad) p.lid = Math.max(p.lid, 0.3 * k);
        p.rot += (ballad ? 6 : 9) * beat * k;
        p.x += 1.6 * beat * k;
        p.y -= (ballad ? 0.8 : 2.4) * Math.abs(beat) * k;
        p.blush = Math.max(p.blush, 0.4 * k);
        break;
      }
      case 'plane': {
        const flight = planeAt(q, v);
        const watching = bell(q, 0.04, 0.12, 0.9, 0.97) * k;
        p.gazeX = lerp(p.gazeX, clamp(flight.x / 38, -1, 1), watching);
        p.gazeY = lerp(p.gazeY, clamp(flight.y / 30, -1, 1), watching);
        p.rot += clamp(flight.x / 46, -1, 1) * 5 * watching;
        blend(p, wide, 0.35 * bell(q, 0.3, 0.36, 0.66, 0.7) * k);
        if (v === 'bonk') {
          const hit = bell(q, 0.72, 0.73, 0.8, 0.88);
          blend(p, squeeze, hit * k);
          p.x += 4 * bell(q, 0.72, 0.73, 0.76, 0.82) * k;
          p.rot += 9 * hit * k;
        } else if (v === 'lost') {
          blend(p, sad, smoothstep(0.78, 0.86, q) * 0.7 * k);
        } else if (v === 'loop') {
          // Following it round the loop with its whole head, then: it is on its head.
          p.rot += 7 * Math.sin((q - 0.45) * 18) * bell(q, 0.45, 0.5, 0.64, 0.68) * k;
          const hit = bell(q, 0.775, 0.785, 0.82, 0.86) * k;
          const up = bell(q, 0.82, 0.86, 0.98, 1.1) * k;
          blend(p, squeeze, hit);
          p.y += 3 * hit;
          p.stretch -= 0.12 * hit;
          blend(p, wide, up * 0.7);
          p.gazeX = lerp(p.gazeX, 0, up);
          p.gazeY = lerp(p.gazeY, -1, up);
          p.slant += 8 * up * (1 - smoothstep(0.9, 0.95, q));
          blend(p, happy, smoothstep(0.9, 0.95, q) * k);
          p.blush = Math.max(p.blush, 0.6 * smoothstep(0.9, 0.95, q) * k);
        } else {
          blend(p, happy, smoothstep(0.9, 0.95, q) * k);
        }
        break;
      }
      case 'stretch': {
        if (v === 'crack') {
          const up = bell(q, 0.06, 0.3, 0.5, 0.62) * k;
          const jolt = bell(q, 0.355, 0.365, 0.42, 0.48) * k;
          const frozen = bell(q, 0.36, 0.38, 0.5, 0.56) * k;
          const bliss = smoothstep(0.6, 0.7, q) * k;
          blend(p, squeeze, up * 0.95 * (1 - frozen));
          p.stretch += 0.13 * up;
          p.y -= 3.5 * up;
          p.pear -= 0.3 * up;
          p.rot += 5 * Math.sin(e / 420) * up * (1 - frozen);
          // Did something just break?
          blend(p, wide, Math.max(jolt, frozen * 0.8));
          p.slant += 12 * frozen;
          p.x += 0.5 * Math.sin(e / 30) * frozen;
          p.gazeX = lerp(p.gazeX, 0.7 * Math.sin((q - 0.4) * 50), frozen);
          // No: that was wonderful.
          blend(p, happy, bliss);
          blend(p, halfLid, bliss * 0.3);
          p.blush = Math.max(p.blush, 0.7 * bliss);
          p.pear += 0.3 * bliss;
          p.stretch -= 0.05 * bliss;
          p.rot += 4 * Math.sin(e / 500) * bliss;
          break;
        }
        if (v === 'topple') {
          const up = bell(q, 0.06, 0.3, 0.52, 0.56) * k;
          const sway = smoothstep(0.2, 0.5, q) * (1 - smoothstep(0.52, 0.56, q)) * k;
          const over = bell(q, 0.52, 0.58, 0.8, 0.9) * k;
          const lying = bell(q, 0.58, 0.62, 0.8, 0.86) * k;
          const sheepish = smoothstep(0.86, 0.92, q) * k;
          blend(p, squeeze, up * (1 - sway) * 0.95);
          blend(p, wide, sway);
          p.slant += 10 * sway;
          p.stretch += 0.17 * up;
          p.y -= 7 * up;
          p.pear -= 0.35 * up;
          // On its toes, wobbling wider and wider.
          p.rot += (4 + 14 * sway) * Math.sin(e / (260 - 90 * sway)) * up;
          p.x += 3 * Math.sin(e / (260 - 90 * sway)) * sway;
          p.rot += 78 * over;
          p.x += 11 * over;
          p.y += 7 * over;
          p.stretch -= 0.1 * bell(q, 0.56, 0.58, 0.6, 0.64) * k;
          blend(p, halfLid, lying * 0.6);
          p.slant += 6 * lying;
          blend(p, happy, sheepish * 0.8);
          p.blush = Math.max(p.blush, 0.9 * Math.max(lying, sheepish));
          break;
        }
        const cramp = v === 'cramp';
        const up = (cramp ? bell(q, 0.06, 0.3, 0.48, 0.52) : bell(q, 0.06, 0.3, 0.62, 0.78)) * k;
        blend(p, squeeze, up * 0.95);
        p.stretch += 0.13 * up;
        p.y -= 3.5 * up;
        p.pear -= 0.3 * up;
        p.rot += 5 * Math.sin(e / 420) * up;
        if (cramp) {
          const jolt = bell(q, 0.5, 0.52, 0.58, 0.64) * k;
          const sore = bell(q, 0.56, 0.64, 0.9, 0.97) * k;
          blend(p, wide, jolt);
          p.y -= 3 * jolt;
          blend(p, squeeze, sore * 0.6);
          p.slant += 9 * sore;
          p.rot += 13 * sore;
          p.x += 0.8 * Math.sin(e / 50) * sore;
        } else {
          const shake = bell(q, 0.8, 0.84, 0.92, 0.98) * k;
          p.x += 1.7 * Math.sin(e / 38) * shake;
          blend(p, happy, shake);
        }
        break;
      }
      case 'juggle': {
        if (v === 'bonk') {
          const going = (1 - smoothstep(0.5, 0.53, q)) * k;
          const cocky = bell(q, 0.26, 0.32, 0.48, 0.52) * k;
          const wait = bell(q, 0.52, 0.56, 0.69, 0.7) * k;
          const hit = bell(q, 0.695, 0.705, 0.74, 0.78) * k;
          const daze = bell(q, 0.74, 0.78, 0.9, 0.94) * k;
          const sheepish = smoothstep(0.9, 0.95, q) * k;
          const ball = juggled(0, e);
          p.gazeX = lerp(p.gazeX, clamp(ball.x / 26, -1, 1), going);
          p.gazeY = lerp(p.gazeY, clamp(ball.y / 30, -1, 0.6), going);
          p.slant -= 6 * going * (1 - cocky);
          blend(p, happy, cocky * 0.85);
          p.rot += 6 * Math.sin(e / 300) * cocky;
          p.y -= 1.2 * Math.abs(Math.sin(e / 150)) * going;
          // Where did it go?
          p.gazeY = lerp(p.gazeY, -1, wait);
          p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 240), wait);
          p.slant += 8 * wait;
          p.y -= 2 * wait;
          blend(p, squeeze, hit);
          p.y += 4 * hit;
          p.stretch -= 0.16 * hit;
          blend(p, halfLid, daze * 0.7);
          p.rot += 9 * Math.sin(e / 150) * daze;
          p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 150), daze);
          blend(p, happy, sheepish * 0.8);
          p.blush = Math.max(p.blush, 0.8 * Math.max(cocky * 0.5, sheepish));
          break;
        }
        const going = 1 - smoothstep(0.78, 0.82, q);
        const ending = smoothstep(0.8, 0.86, q);
        const ball = juggled(0, e);
        p.gazeX = lerp(p.gazeX, clamp(ball.x / 26, -1, 1), going * k);
        p.gazeY = lerp(p.gazeY, clamp(ball.y / 30, -1, 0.6), going * k);
        p.slant -= 6 * going * k;
        p.y -= 1.2 * Math.abs(Math.sin(e / 150)) * going * k;
        if (v === 'caught') {
          blend(p, halfLid, ending * 0.8 * k);
          p.rot -= 6 * ending * k;
          p.pear -= 0.3 * ending * k;
        } else {
          blend(p, wide, bell(q, 0.82, 0.84, 0.9, 0.94) * k);
          p.y += 2.5 * bell(q, 0.82, 0.83, 0.86, 0.9) * k;
          blend(p, sad, smoothstep(0.92, 0.97, q) * 0.7 * k);
          p.blush = Math.max(p.blush, 0.7 * smoothstep(0.9, 0.96, q) * k);
        }
        break;
      }
      case 'doze': {
        if (v === 'falling' || v === 'bubble') {
          const falling = v === 'falling';
          const until = falling ? 0.655 : 0.8;
          const nod = smoothstep(0.08, 0.5, q) * (1 - smoothstep(until, until + 0.01, q)) * k;
          const sink = nod * (0.8 + 0.2 * Math.sin(e / (falling ? 330 : 520)));
          blend(p, asleep, smoothstep(0.2, 0.45, q) * (1 - smoothstep(until, until + 0.01, q)) * k);
          p.lid = Math.max(p.lid, 0.5 * nod);
          p.rot += 13 * sink;
          p.y += 2.5 * sink;
          p.pear += 0.35 * sink;
          if (falling) {
            // The dream: a frown, a drop, and the jolt.
            const dream = bell(q, 0.56, 0.6, 0.65, 0.655) * k;
            p.slant += 12 * dream;
            p.y += 3 * dream;
            p.x += 0.5 * Math.sin(e / 40) * dream;
            const jolt = bell(q, 0.655, 0.665, 0.7, 0.74) * k;
            const pant = bell(q, 0.7, 0.74, 0.84, 0.88) * k;
            // Wide awake, all at once, and staying that way while its heart races.
            const awake = Math.max(jolt, pant);
            blend(p, wide, awake);
            p.open += 0.3 * awake;
            p.w += 0.2 * awake;
            p.y -= 11 * jolt;
            p.stretch += 0.16 * jolt;
            p.slant += 10 * pant;
            p.gazeX = lerp(p.gazeX, 0.8 * Math.sin((q - 0.7) * 40), pant);
            p.stretch += 0.03 * Math.sin(e / 90) * pant;
            const relief = smoothstep(0.86, 0.92, q) * k;
            blend(p, halfLid, relief * 0.6);
            p.slant += 6 * relief;
            p.pear += 0.3 * relief;
          } else {
            // Breathing in and out through a bubble on its nose.
            p.stretch += 0.03 * Math.sin(e / 520) * nod;
            const pop = bell(q, 0.8, 0.805, 0.84, 0.88) * k;
            blend(p, wide, pop);
            p.y -= 4 * bell(q, 0.8, 0.805, 0.82, 0.86) * k;
            const lost = smoothstep(0.84, 0.88, q) * k;
            p.gazeX = lerp(p.gazeX, 0.7 * Math.sin((q - 0.84) * 30), lost * (1 - smoothstep(0.94, 0.98, q)));
            p.slant += 9 * lost;
            p.lid = Math.max(p.lid, 0.3 * lost);
            p.blush = Math.max(p.blush, 0.6 * lost);
          }
          break;
        }
        const deep = v === 'deep';
        const until = deep ? 0.86 : 0.7;
        const nod = smoothstep(0.08, deep ? 0.5 : 0.66, q) * (1 - smoothstep(until, until + 0.04, q)) * k;
        // Head sinking, catching itself, sinking further.
        const sink = nod * (0.75 + 0.25 * Math.sin(e / 330));
        blend(p, asleep, smoothstep(0.2, 0.5, q) * (1 - smoothstep(until, until + 0.04, q)) * k);
        p.lid = Math.max(p.lid, 0.5 * nod);
        p.rot += 13 * sink;
        p.y += 2.5 * sink;
        p.pear += 0.35 * sink;
        if (deep) {
          blend(p, halfLid, smoothstep(0.9, 0.95, q) * 0.8 * k);
        } else {
          const jolt = bell(q, 0.71, 0.73, 0.8, 0.86) * k;
          const sheepish = smoothstep(0.86, 0.93, q) * k;
          blend(p, wide, jolt);
          p.y -= 5 * jolt;
          p.x += 1.4 * Math.sin(e / 36) * jolt;
          blend(p, happy, sheepish * 0.8);
          p.blush = Math.max(p.blush, 0.8 * Math.max(jolt * 0.5, sheepish));
        }
        break;
      }
      case 'sneeze': {
        if (v === 'chain') {
          // One after another, each one throwing it a different way, the fourth the biggest.
          let gasp = 0;
          let achoo = 0;
          let side = 1;
          for (let i = 0; i < CHAIN_SNEEZES.length; i++) {
            const [when, power] = CHAIN_SNEEZES[i] ?? [0, 0];
            gasp = Math.max(gasp, bell(q, when - 0.07, when - 0.015, when - 0.002, when + 0.004) * Math.min(1, power));
            const hit = bell(q, when, when + 0.008, when + 0.045, when + 0.075) * power;
            if (hit > achoo) {
              achoo = hit;
              side = i % 2 ? -1 : 1;
            }
          }
          gasp *= k;
          achoo *= k;
          // Watery-eyed and helpless between them.
          const wrecked = bell(q, 0.26, 0.3, 0.58, 0.62) * k;
          p.slant += 9 * wrecked;
          p.lid = Math.max(p.lid, 0.22 * wrecked);
          p.blush = Math.max(p.blush, 0.6 * wrecked);
          blend(p, squeeze, gasp * 0.6 + achoo);
          p.slant += 10 * gasp;
          p.stretch += 0.07 * gasp - 0.09 * achoo;
          p.rot += -7 * gasp + 13 * side * achoo;
          p.y += -2 * gasp + 4 * achoo;
          const daze = bell(q, 0.6, 0.64, 0.82, 0.84) * k;
          blend(p, halfLid, daze * 0.7);
          p.lid = Math.max(p.lid, 0.4 * daze);
          p.rot += 7 * Math.sin(e / 170) * daze;
          p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 170), daze);
          const done = smoothstep(0.92, 0.97, q) * k;
          blend(p, halfLid, done * 0.8);
          p.slant += 8 * done;
          p.pear += 0.25 * done;
          p.blush = Math.max(p.blush, 0.6 * Math.max(daze, done));
          break;
        }
        if (v === 'stifled') {
          const gasp = Math.max(bell(q, 0.08, 0.16, 0.2, 0.26), bell(q, 0.26, 0.33, 0.36, 0.38)) * k;
          const hold = bell(q, 0.36, 0.4, 0.58, 0.6) * k;
          const strain = smoothstep(0.38, 0.58, q) * hold;
          const muffle = bell(q, 0.6, 0.605, 0.63, 0.68) * k;
          const safe = smoothstep(0.68, 0.76, q) * k;
          blend(p, squeeze, gasp * 0.6 + hold);
          p.slant += 10 * gasp;
          p.stretch += 0.07 * gasp - 0.06 * hold;
          p.rot -= 7 * gasp;
          // Puffing up with it.
          p.pear += 0.45 * strain;
          p.square += 0.2 * strain;
          p.x += 1.4 * Math.sin(e / 30) * strain;
          p.blush = Math.max(p.blush, 1.1 * strain);
          blend(p, wide, muffle);
          p.y -= 4 * muffle;
          p.stretch += 0.1 * muffle;
          blend(p, happy, safe);
          blend(p, halfLid, safe * 0.4);
          p.rot -= 6 * safe;
          p.blush = Math.max(p.blush, 0.6 * safe);
          break;
        }
        const gasp = Math.max(bell(q, 0.08, 0.16, 0.2, 0.26), bell(q, 0.3, 0.4, 0.44, 0.5), bell(q, 0.52, 0.6, 0.62, 0.64)) * k;
        blend(p, squeeze, gasp * 0.6);
        p.slant += 10 * gasp;
        p.stretch += 0.07 * gasp;
        p.rot -= 7 * gasp;
        p.y -= 2 * gasp;
        if (v === 'false') {
          // It never came.
          const puzzled = bell(q, 0.64, 0.68, 0.92, 0.98) * k;
          p.gazeX = lerp(p.gazeX, 0.8 * Math.sin((q - 0.66) * 26), puzzled);
          p.slant += 8 * puzzled;
          p.rot += 6 * puzzled;
        } else {
          const achoo = bell(q, 0.64, 0.66, 0.72, 0.8) * k;
          const after = smoothstep(0.8, 0.88, q) * k;
          blend(p, squeeze, achoo);
          p.stretch -= 0.1 * achoo;
          p.rot += 14 * achoo;
          p.y += 4 * achoo;
          blend(p, halfLid, after * 0.7);
          p.blush = Math.max(p.blush, 0.6 * after);
        }
        break;
      }
      case 'bubbles': {
        if (v === 'giant') {
          // One long, careful breath.
          const blow = bell(q, 0.22, 0.28, 0.54, 0.57) * k;
          const watch = bell(q, 0.56, 0.6, 0.7, 0.72) * k;
          const inside = bell(q, 0.72, 0.76, 0.86, 0.87) * k;
          const pop = bell(q, 0.87, 0.875, 0.9, 0.93) * k;
          const laugh = smoothstep(0.91, 0.95, q) * k;
          p.pear += 0.3 * blow;
          p.stretch += 0.02 * Math.sin(e / 300) * blow;
          p.lid = Math.max(p.lid, 0.2 * blow);
          p.gazeX = lerp(p.gazeX, 0.7, blow);
          p.gazeY = lerp(p.gazeY, -0.2, blow);
          p.slant -= 6 * blow;
          const drift = giantBubble(q);
          blend(p, wide, Math.max(watch, inside) * 0.8);
          p.gazeX = lerp(p.gazeX, clamp(drift.x / 40, -1, 1), watch);
          p.gazeY = lerp(p.gazeY, clamp(drift.y / 40, -1, 1), watch);
          // Inside it, looking all round in wonder.
          p.gazeX = lerp(p.gazeX, 0.8 * Math.sin(e / 300), inside);
          p.gazeY = lerp(p.gazeY, -0.4, inside);
          p.blush = Math.max(p.blush, 0.7 * inside);
          p.y -= 2 * inside;
          blend(p, squeeze, pop);
          blend(p, happy, laugh);
          p.y -= 2.5 * Math.abs(Math.sin(e / 90)) * laugh;
          break;
        }
        if (v === 'dud') {
          const blow1 = bell(q, 0.16, 0.2, 0.26, 0.3) * k;
          const blow2 = bell(q, 0.42, 0.46, 0.54, 0.56) * k;
          const peer = Math.max(bell(q, 0.3, 0.33, 0.37, 0.4), bell(q, 0.6, 0.63, 0.7, 0.72)) * k;
          const sulk = smoothstep(0.74, 0.82, q) * k;
          p.pear += 0.2 * blow1 + 0.45 * blow2;
          p.stretch += 0.04 * blow1;
          blend(p, squeeze, blow2);
          p.blush = Math.max(p.blush, 0.9 * blow2);
          p.x += 0.6 * Math.sin(e / 30) * blow2;
          p.gazeX = lerp(p.gazeX, 0.65, Math.max(blow1, peer));
          p.gazeY = lerp(p.gazeY, 0.1, Math.max(blow1, peer));
          p.slant += 10 * peer;
          p.lid = Math.max(p.lid, 0.15 * peer);
          blend(p, sad, sulk * 0.8);
          p.lid = Math.max(p.lid, 0.35 * sulk);
          p.pear += 0.35 * sulk;
          p.gazeY = lerp(p.gazeY, 0.8, sulk);
          p.gazeX = lerp(p.gazeX, -0.3, sulk);
          break;
        }
        const blow = Math.max(bell(q, 0.14, 0.18, 0.24, 0.28), bell(q, 0.4, 0.44, 0.5, 0.54), bell(q, 0.66, 0.7, 0.76, 0.8));
        const watch = (1 - blow) * smoothstep(0.26, 0.32, q);
        p.stretch += 0.04 * blow * k;
        p.pear += 0.2 * blow * k;
        p.gazeX = lerp(p.gazeX, 0.55, watch * k);
        p.gazeY = lerp(p.gazeY, -0.6, watch * k);
        if (v === 'nose') {
          // One comes back and pops on its nose.
          const coming = bell(q, 0.76, 0.8, 0.84, 0.85) * k;
          const pop = bell(q, 0.84, 0.85, 0.89, 0.93) * k;
          p.gazeX = lerp(p.gazeX, 0.1, coming);
          p.gazeY = lerp(p.gazeY, 0.5, coming);
          blend(p, squeeze, pop);
          p.y -= 2 * pop;
          blend(p, happy, smoothstep(0.93, 0.97, q) * k);
        } else {
          blend(p, happy, smoothstep(0.84, 0.9, q) * k);
        }
        break;
      }
      case 'selfie': {
        if (v === 'flash') {
          const posing = bell(q, 0.12, 0.22, 0.39, 0.4) * k;
          const blind = bell(q, 0.4, 0.405, 0.46, 0.5) * k;
          const spots = bell(q, 0.46, 0.5, 0.68, 0.72) * k;
          const check = bell(q, 0.72, 0.76, 0.94, 0.99) * k;
          blend(p, happy, posing * 0.55);
          p.wink = Math.max(p.wink, posing);
          p.rot += 8 * posing;
          p.gazeX = lerp(p.gazeX, 0.8, posing);
          p.gazeY = lerp(p.gazeY, -0.5, posing);
          // Right in the eyes.
          blend(p, squeeze, blind);
          p.y += 3 * blind;
          p.x -= 3 * blind;
          p.rot -= 10 * blind;
          p.stretch -= 0.08 * blind;
          // Seeing spots: squinting, blinking, swaying.
          blend(p, halfLid, spots);
          p.lid = Math.max(p.lid, 0.45 * spots);
          p.open = lerp(p.open, 0.2, spots * Math.max(0, Math.sin(e / 90)) * 0.8);
          p.rot += 8 * Math.sin(e / 210) * spots;
          p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 210), spots);
          p.gazeY = lerp(p.gazeY, 0.85, check);
          p.slant += 10 * check;
          p.lid = Math.max(p.lid, 0.25 * check);
          break;
        }
        if (v === 'photobomb') {
          const posing = bell(q, 0.12, 0.22, 0.52, 0.58) * k;
          const checking = bell(q, 0.62, 0.7, 0.74, 0.76) * k;
          const doubleTake = bell(q, 0.74, 0.76, 0.84, 0.86) * k;
          const laugh = smoothstep(0.85, 0.9, q) * k;
          blend(p, happy, posing * 0.55);
          p.wink = Math.max(p.wink, posing);
          p.rot += 8 * posing;
          p.gazeX = lerp(lerp(p.gazeX, 0.8, posing), 0, Math.max(checking, doubleTake));
          p.gazeY = lerp(lerp(p.gazeY, -0.5, posing), 0.85, checking);
          p.blush = Math.max(p.blush, 0.4 * posing);
          // Photo, head, photo: there is a bird on its head.
          blend(p, wide, doubleTake);
          p.gazeY = lerp(p.gazeY, Math.sin((q - 0.74) * 70) > -0.3 ? -1 : 0.85, doubleTake);
          p.y -= 2 * doubleTake;
          blend(p, happy, laugh);
          p.y -= 2.4 * Math.abs(Math.sin(e / 95)) * laugh;
          p.rot -= 5 * laugh;
          p.blush = Math.max(p.blush, 0.7 * laugh);
          break;
        }
        const blinked = v === 'blinked';
        const posing = bell(q, 0.12, 0.22, 0.52, 0.58) * k;
        const checking = bell(q, 0.62, 0.7, 0.92, 0.98) * k;
        blend(p, happy, posing * 0.55);
        if (blinked) blend(p, squeeze, bell(q, 0.37, 0.39, 0.45, 0.5) * k);
        else p.wink = Math.max(p.wink, posing);
        p.rot += 8 * posing;
        p.gazeX = lerp(lerp(p.gazeX, 0.8, posing), 0, checking);
        p.gazeY = lerp(lerp(p.gazeY, -0.5, posing), 0.85, checking);
        p.blush = Math.max(p.blush, 0.4 * posing);
        if (blinked) {
          const dismay = bell(q, 0.72, 0.78, 0.94, 0.99) * k;
          blend(p, sad, dismay * 0.8);
          p.pear += 0.2 * dismay;
        } else {
          blend(p, happy, bell(q, 0.74, 0.8, 0.94, 0.99) * 0.7 * k);
        }
        break;
      }
      case 'balloon': {
        if (v === 'animal') {
          const admire = bell(q, 0.06, 0.12, 0.2, 0.24) * k;
          const twist = bell(q, 0.24, 0.28, 0.58, 0.61) * k;
          let squeak = 0;
          for (const when of BALLOON_SQUEAKS) squeak = Math.max(squeak, bell(q, when - 0.01, when, when + 0.015, when + 0.035));
          squeak *= k;
          const reveal = bell(q, 0.61, 0.62, 0.66, 0.7) * k;
          const proud = smoothstep(0.66, 0.72, q) * k;
          blend(p, happy, admire * 0.6);
          p.gazeX = lerp(p.gazeX, 0.6, Math.max(admire, twist));
          p.gazeY = lerp(p.gazeY, -0.3, admire);
          p.gazeY = lerp(p.gazeY, 0.1, twist);
          // Tongue-out concentration, a wince at every squeak.
          p.slant -= 10 * twist;
          p.lid = Math.max(p.lid, 0.2 * twist);
          p.x += 0.8 * Math.sin(e / 40) * twist;
          blend(p, squeeze, squeak * 0.8);
          blend(p, wide, reveal);
          p.y -= 3 * reveal;
          blend(p, happy, proud);
          p.blush = Math.max(p.blush, 0.8 * proud);
          p.rot -= 6 * proud;
          p.stretch += 0.04 * proud;
          p.y -= 1.6 * Math.abs(Math.sin(e / 180)) * proud;
          break;
        }
        if (v === 'deflate') {
          const happyHold = bell(q, 0.06, 0.12, 0.24, 0.28) * k;
          const leak = bell(q, 0.26, 0.28, 0.58, 0.62) * k;
          const blow = bell(q, 0.64, 0.68, 0.76, 0.78) * k;
          const again = bell(q, 0.78, 0.8, 0.84, 0.86) * k;
          const done = smoothstep(0.84, 0.9, q) * k;
          blend(p, happy, happyHold * 0.7);
          p.gazeX = lerp(p.gazeX, 0.55, Math.max(happyHold, leak));
          p.gazeY = lerp(p.gazeY, lerp(-0.7, -0.1, smoothstep(0.26, 0.6, q)), Math.max(happyHold, leak));
          blend(p, wide, bell(q, 0.26, 0.28, 0.34, 0.4) * k);
          blend(p, sad, leak * smoothstep(0.34, 0.5, q) * 0.8);
          p.pear += 0.2 * leak;
          // Blowing it back up: cheeks out, red in the face.
          blend(p, squeeze, blow);
          p.pear += 0.45 * blow;
          p.blush = Math.max(p.blush, blow);
          blend(p, wide, again);
          blend(p, sad, done);
          blend(p, halfLid, done * 0.5);
          p.pear += 0.35 * done;
          p.gazeY = lerp(p.gazeY, 0.7, done);
          break;
        }
        const lift = bell(q, 0.16, 0.34, 0.74, 0.79) * k;
        const after = bell(q, 0.78, 0.8, 0.94, 0.99) * k;
        p.y -= (7 + 1.5 * Math.sin(e / 300)) * lift;
        p.stretch += 0.05 * lift;
        p.pear += 0.25 * lift;
        p.gazeX = lerp(p.gazeX, 0.55, lift);
        p.gazeY = lerp(p.gazeY, -0.75, lift);
        blend(p, happy, lift * 0.5);
        if (v === 'popped') {
          blend(p, wide, after);
          p.y += 2 * bell(q, 0.8, 0.82, 0.86, 0.9) * k;
        } else {
          p.gazeX = lerp(p.gazeX, 0.5, after);
          p.gazeY = lerp(p.gazeY, -0.95, after);
          blend(p, sad, after * 0.5);
        }
        break;
      }
      case 'umbrella': {
        if (v === 'inside' || v === 'rainbow') {
          const dismay = bell(q, 0.06, 0.1, 0.2, 0.26) * k;
          p.gazeY = lerp(p.gazeY, -0.85, dismay);
          p.slant += 9 * dismay;
          const smug = bell(q, 0.28, 0.34, 0.42, 0.46) * k;
          blend(p, halfLid, smug * 0.7);
          p.gazeX = lerp(p.gazeX, -0.5 * Math.sin(e / 700), smug);
          if (v === 'inside') {
            const gust = bell(q, 0.42, 0.44, 0.5, 0.54) * k;
            const filling = bell(q, 0.52, 0.56, 0.7, 0.72) * k;
            const dump = bell(q, 0.72, 0.73, 0.78, 0.82) * k;
            const drenched = smoothstep(0.8, 0.86, q) * k;
            blend(p, wide, gust);
            p.x += 4 * gust;
            p.rot += 12 * gust;
            p.gazeX = lerp(p.gazeX, 0.6, Math.max(gust, filling));
            p.gazeY = lerp(p.gazeY, -0.9, Math.max(gust, filling));
            p.slant += 10 * filling;
            p.lid = Math.max(p.lid, 0.25 * filling);
            blend(p, squeeze, dump);
            p.y += 3 * dump;
            p.stretch -= 0.12 * dump;
            blend(p, halfLid, drenched);
            p.lid = Math.max(p.lid, 0.5 * drenched);
            p.pear += 0.35 * drenched;
            p.slant += 5 * drenched;
          } else {
            const stops = bell(q, 0.5, 0.54, 0.6, 0.62) * k;
            const wonder = bell(q, 0.62, 0.66, 0.8, 0.84) * k;
            const glad = smoothstep(0.8, 0.86, q) * k;
            p.gazeX = lerp(p.gazeX, 0.4 * Math.sin((q - 0.5) * 40), stops);
            p.gazeY = lerp(p.gazeY, -0.6, stops);
            p.slant += 6 * stops;
            blend(p, wide, wonder);
            p.open += 0.15 * wonder;
            p.gazeY = lerp(p.gazeY, -1, Math.max(wonder, glad));
            p.gazeX = lerp(p.gazeX, 0, wonder);
            p.stretch += 0.04 * wonder;
            blend(p, happy, glad);
            p.blush = Math.max(p.blush, 0.8 * Math.max(wonder * 0.5, glad));
            p.rot += 5 * Math.sin(e / 300) * glad;
          }
          break;
        }
        const soaked = v === 'soaked';
        const dismay = bell(q, 0.06, 0.1, 0.2, 0.26) * k;
        const shake = bell(q, 0.8, 0.83, 0.9, 0.94) * k;
        p.gazeY = lerp(p.gazeY, -0.85, dismay);
        p.slant += 9 * dismay;
        if (soaked) {
          const gust = bell(q, 0.4, 0.42, 0.48, 0.54) * k;
          const wet = bell(q, 0.48, 0.56, 0.76, 0.82) * k;
          blend(p, wide, gust);
          p.gazeX = lerp(p.gazeX, 0.9, gust);
          p.gazeY = lerp(p.gazeY, -0.6, gust);
          blend(p, sad, wet);
          p.lid = Math.max(p.lid, 0.3 * wet);
          p.pear += 0.3 * wet;
          p.x += 2.2 * Math.sin(e / 36) * shake;
        } else {
          const smug = bell(q, 0.28, 0.36, 0.7, 0.76) * k;
          blend(p, halfLid, smug * 0.7);
          p.gazeX = lerp(p.gazeX, -0.5 * Math.sin(e / 700), smug);
          p.x += 1.2 * Math.sin(e / 40) * shake;
        }
        break;
      }
      case 'dance': {
        if (v === 'spin') {
          const on = bell(q, 0.04, 0.1, 0.3, 0.34) * k;
          const step = Math.sin((e / 840) * Math.PI * 2);
          p.x += 5 * step * on;
          p.y -= 4.2 * Math.abs(Math.sin((e / 420) * Math.PI)) * on;
          p.rot += 11 * step * on;
          blend(p, happy, 0.7 * on);
          p.blush = Math.max(p.blush, 0.4 * on);
          // The spin: its face whipping round, faster and faster.
          const spin = bell(q, 0.32, 0.36, 0.56, 0.58) * k;
          const turn = spinTurns(q);
          const facing = Math.sin(turn * Math.PI * 2);
          p.gazeX = lerp(p.gazeX, facing, spin);
          p.x += 2.4 * facing * spin;
          p.stretch += 0.08 * spin;
          p.y -= 3 * spin;
          blend(p, happy, spin * 0.8);
          // Stopped. The room has not.
          const dizzy = bell(q, 0.58, 0.6, 0.8, 0.82) * k;
          const plop = bell(q, 0.8, 0.81, 0.84, 0.88) * k;
          const giggle = smoothstep(0.86, 0.9, q) * k;
          p.x += 4 * Math.cos(e / 190) * dizzy;
          p.y += 1.5 * Math.sin(e / 190) * dizzy;
          p.rot += 14 * Math.cos(e / 190) * dizzy;
          blend(p, halfLid, dizzy * 0.6);
          p.gazeX = lerp(p.gazeX, 0.8 * Math.sin(e / 140), dizzy);
          p.gazeY = lerp(p.gazeY, 0.6 * Math.cos(e / 140), dizzy);
          p.slant += 8 * dizzy;
          blend(p, squeeze, plop);
          p.stretch -= 0.2 * plop;
          p.y += 3 * plop;
          blend(p, happy, giggle);
          p.y -= 1.8 * Math.abs(Math.sin(e / 100)) * giggle;
          p.blush = Math.max(p.blush, 0.7 * giggle);
          break;
        }
        const tripped = v === 'tripped';
        const on = (tripped ? bell(q, 0.04, 0.1, 0.66, 0.7) : bell(q, 0.04, 0.1, 0.82, 0.86)) * k;
        const step = Math.sin((e / 840) * Math.PI * 2);
        p.x += 5 * step * on;
        p.y -= 4.2 * Math.abs(Math.sin((e / 420) * Math.PI)) * on;
        p.rot += 11 * step * on;
        p.stretch += 0.03 * Math.sin((e / 210) * Math.PI) * on;
        blend(p, happy, 0.7 * on);
        p.blush = Math.max(p.blush, 0.4 * on);
        if (tripped) {
          const stumble = bell(q, 0.68, 0.72, 0.8, 0.88) * k;
          blend(p, wide, stumble);
          p.rot += 36 * stumble;
          p.x += 7 * stumble;
          p.y += 3 * stumble;
          const sheepish = smoothstep(0.88, 0.94, q) * k;
          blend(p, happy, sheepish * 0.7);
          p.blush = Math.max(p.blush, 0.8 * sheepish);
        } else {
          // The big finish.
          const finish = smoothstep(0.86, 0.9, q) * k;
          blend(p, happy, finish);
          p.stretch += 0.06 * finish;
          p.y -= 2 * finish;
        }
        break;
      }
      case 'hiccup': {
        if (v === 'jump') {
          const hic = Math.max(bell(q, 0.1, 0.12, 0.14, 0.2), bell(q, 0.26, 0.28, 0.3, 0.36)) * k;
          const brace = bell(q, 0.38, 0.42, 0.5, 0.52) * k;
          const launch = hiccupHeight(q) * k;
          const land = bell(q, 0.66, 0.665, 0.7, 0.75) * k;
          const wait = bell(q, 0.72, 0.76, 0.84, 0.86) * k;
          const cured = smoothstep(0.86, 0.9, q) * k;
          p.y -= 5 * hic;
          p.stretch += 0.08 * hic;
          blend(p, wide, hic);
          // It feels a big one coming.
          blend(p, squeeze, brace);
          p.pear += 0.35 * brace;
          p.slant += 10 * brace;
          p.x += 0.8 * Math.sin(e / 34) * brace;
          p.y -= launch;
          p.stretch += 0.14 * clamp(launch / 10, 0, 1) * (q < 0.58 ? 1 : 0);
          blend(p, wide, clamp(launch / 10, 0, 1));
          p.rot += 20 * Math.sin((q - 0.52) * 30) * clamp(launch / 20, 0, 1);
          blend(p, squeeze, land);
          p.stretch -= 0.2 * land;
          p.y += 2 * land;
          // Waiting for the next one, which does not come.
          p.slant += 10 * wait;
          p.gazeX = lerp(p.gazeX, 0.5 * Math.sin((q - 0.72) * 30), wait);
          blend(p, happy, cured);
          p.blush = Math.max(p.blush, 0.6 * cured);
          break;
        }
        const again = v === 'again' ? bell(q, 0.93, 0.94, 0.955, 0.985) : 0;
        const hic = Math.max(bell(q, 0.1, 0.12, 0.14, 0.2), bell(q, 0.28, 0.3, 0.32, 0.38), bell(q, 0.46, 0.48, 0.5, 0.56), again) * k;
        const hold = bell(q, 0.58, 0.62, 0.82, 0.84) * k;
        const relief = bell(q, 0.84, 0.88, v === 'again' ? 0.92 : 1.1, v === 'again' ? 0.93 : 1.2) * k;
        p.y -= 5 * hic;
        p.stretch += 0.08 * hic - 0.05 * hold;
        blend(p, wide, hic);
        blend(p, squeeze, hold);
        p.pear += 0.42 * hold;
        p.blush = Math.max(p.blush, smoothstep(0.6, 0.82, q) * hold);
        p.x += 0.9 * Math.sin(e / 42) * hold * smoothstep(0.7, 0.82, q);
        blend(p, halfLid, relief * 0.7);
        break;
      }
      case 'meditate': {
        if (v === 'fly') {
          const calm = bell(q, 0.06, 0.2, 0.5, 0.53) * k;
          const bother = smoothstep(0.26, 0.5, q) * calm;
          const swat = bell(q, 0.52, 0.53, 0.56, 0.6) * k;
          const chase = bell(q, 0.58, 0.62, 0.8, 0.84) * k;
          const slump = bell(q, 0.84, 0.88, 0.92, 0.94) * k;
          const again = smoothstep(0.93, 0.97, q) * k;
          const fly = gnatAt(q, e);
          blend(p, asleep, calm);
          p.y -= (8 + 1.6 * Math.sin(e / 900)) * calm;
          p.pear += 0.2 * calm;
          p.rot *= 1 - calm;
          // One eye opening, twitching.
          p.asym = lerp(p.asym, 0.8, bother);
          p.open = lerp(p.open, 0.5, bother * 0.6);
          p.slant -= 10 * bother;
          p.x += 0.6 * Math.sin(e / 25) * bell(q, 0.4, 0.42, 0.48, 0.5) * k;
          blend(p, fierce, Math.max(swat, chase));
          p.y += 3 * swat;
          p.gazeX = lerp(p.gazeX, clamp(fly.x / 34, -1, 1), Math.max(chase, bother));
          p.gazeY = lerp(p.gazeY, clamp(fly.y / 30, -1, 1), Math.max(chase, bother));
          p.rot += clamp(fly.x / 40, -1, 1) * 9 * chase;
          blend(p, halfLid, slump);
          p.pear += 0.35 * slump;
          p.slant += 8 * slump;
          blend(p, asleep, again);
          p.slant -= 8 * again;
          break;
        }
        if (v === 'levitate') {
          const calm = bell(q, 0.06, 0.2, 0.9, 0.97) * k;
          const rise = levitation(q) * k;
          const peek = bell(q, 0.6, 0.63, 0.68, 0.7) * k;
          const smug = smoothstep(0.9, 0.95, q) * k;
          blend(p, asleep, calm * (1 - peek));
          p.y -= 8 * calm + rise + 1.6 * Math.sin(e / 900) * calm;
          p.pear += 0.2 * calm;
          p.rot *= 1 - calm;
          // A peek: it is how high?
          blend(p, wide, peek);
          p.gazeY = lerp(p.gazeY, 1, peek);
          p.x += 1 * Math.sin(e / 30) * peek;
          blend(p, halfLid, smug);
          blend(p, happy, smug * 0.4);
          p.rot -= 5 * smug;
          break;
        }
        const dozing = v === 'asleep';
        const calm = (dozing ? bell(q, 0.06, 0.2, 0.5, 0.7) : bell(q, 0.06, 0.2, 0.86, 0.95)) * k;
        const sag = dozing ? bell(q, 0.52, 0.66, 0.86, 0.9) * k : 0;
        blend(p, asleep, Math.max(calm, sag));
        p.y -= (8 + 1.6 * Math.sin(e / 900)) * calm;
        p.pear += 0.2 * calm + 0.3 * sag;
        p.rot = p.rot * (1 - calm) + 14 * sag;
        p.gazeX *= 1 - calm;
        if (dozing) blend(p, wide, bell(q, 0.89, 0.91, 0.95, 0.99) * 0.7 * k);
        else blend(p, happy, smoothstep(0.94, 0.98, q) * k);
        break;
      }
      case 'workout': {
        if (v === 'heavy') {
          const ready = bell(q, 0.06, 0.1, 0.16, 0.2) * k;
          const strain = bell(q, 0.2, 0.24, 0.5, 0.52) * k;
          const grow = smoothstep(0.2, 0.5, q);
          const heave = bell(q, 0.52, 0.54, 0.58, 0.585) * k;
          const flung = bell(q, 0.585, 0.59, 0.62, 0.66) * k;
          const sit = bell(q, 0.64, 0.68, 0.82, 0.84) * k;
          const sulk = smoothstep(0.84, 0.9, q) * k;
          blend(p, fierce, ready);
          p.gazeY = lerp(p.gazeY, 0.8, Math.max(ready, strain, sit));
          p.gazeX = lerp(p.gazeX, 0, Math.max(ready, strain));
          blend(p, squeeze, Math.max(strain, heave));
          p.stretch += (0.06 + 0.06 * grow) * strain + 0.16 * heave;
          p.y -= 2 * strain + 4 * heave;
          p.x += (0.4 + 1.2 * grow) * Math.sin(e / 28) * strain;
          p.blush = Math.max(p.blush, (0.4 + 0.8 * grow) * strain + heave);
          // The grip goes: over backwards.
          blend(p, wide, flung);
          p.y -= 8 * flung;
          p.rot -= 30 * flung;
          p.x -= 6 * flung;
          p.stretch -= 0.12 * bell(q, 0.62, 0.63, 0.66, 0.7) * k;
          p.slant += 9 * sit;
          p.pear += 0.3 * sit;
          blend(p, halfLid, sulk);
          p.lid = Math.max(p.lid, 0.45 * sulk);
          p.slant -= 6 * sulk;
          p.rot += 8 * sulk;
          p.gazeX = lerp(p.gazeX, -0.8, sulk);
          p.pear += 0.25 * sulk;
          break;
        }
        const wiped = v === 'wiped';
        const count = wiped ? 3 : 4;
        const reps = bell(q, 0.08, 0.1, 0.1 + count * 0.175, 0.12 + count * 0.175) * k;
        const phase = clamp((q - 0.1) / 0.7, 0, 0.999) * 4;
        const down = Math.sin(Math.PI * (phase % 1)) * reps;
        blend(p, fierce, 0.6 * reps);
        p.y += 4.5 * down;
        p.stretch -= 0.13 * down;
        p.gazeX *= 1 - reps;
        if (wiped) {
          // Down for the fourth, and staying there.
          const flat = smoothstep(0.64, 0.72, q) * k;
          p.y += 5 * flat;
          p.stretch -= 0.16 * flat - 0.02 * Math.sin(e / 160) * flat;
          p.pear += 0.4 * flat;
          blend(p, halfLid, flat * 0.8);
          p.slant += 8 * flat;
        } else {
          const flex = smoothstep(0.84, 0.9, q) * k;
          blend(p, happy, flex * 0.6);
          p.pear -= 0.3 * flex;
          p.stretch += 0.04 * flex;
        }
        break;
      }
      case 'butterfly': {
        if (v === 'sneeze') {
          const fly = butterflyAt(q, e, v);
          const follow = bell(q, 0.02, 0.08, 0.94, 0.99) * k;
          const landed = bell(q, 0.3, 0.34, 0.56, 0.58) * k;
          const tickle = smoothstep(0.38, 0.56, q) * landed;
          const achoo = bell(q, 0.575, 0.58, 0.62, 0.66) * k;
          const sorry = smoothstep(0.7, 0.78, q) * k;
          p.gazeX = lerp(p.gazeX, clamp(fly.x / 34, -1, 1), follow * (1 - landed));
          p.gazeY = lerp(p.gazeY, clamp(fly.y / 30, -1, 1), follow * (1 - landed));
          // Cross-eyed at the thing on its nose, and the tickle building.
          p.gazeX *= 1 - landed;
          p.gazeY = lerp(p.gazeY, 0.4, landed);
          p.rot *= 1 - landed;
          blend(p, wide, 0.4 * landed * (1 - tickle));
          blend(p, squeeze, tickle * 0.7 * (0.6 + 0.4 * Math.sin(e / 60)));
          p.slant += 12 * tickle;
          p.stretch += 0.06 * tickle;
          blend(p, squeeze, achoo);
          p.stretch -= 0.12 * achoo;
          p.y += 4 * achoo;
          p.rot += 14 * achoo;
          blend(p, sad, sorry * 0.7);
          p.blush = Math.max(p.blush, 0.7 * Math.max(landed, sorry));
          break;
        }
        if (v === 'friends') {
          const two = butterflyPair(q, e);
          const follow = bell(q, 0.02, 0.08, 0.94, 0.99) * k;
          const landed = bell(q, 0.3, 0.34, 0.44, 0.48) * k;
          const dance = bell(q, 0.48, 0.52, 0.8, 0.84) * k;
          const bye = smoothstep(0.84, 0.9, q) * k;
          p.gazeX = lerp(p.gazeX, clamp(two.a.x / 34, -1, 1), follow);
          p.gazeY = lerp(p.gazeY, clamp(two.a.y / 30, -1, 1), follow);
          p.rot *= 1 - landed;
          blend(p, wide, 0.3 * landed);
          // Turning with them as they go round.
          blend(p, happy, dance * 0.5 + bye);
          p.rot += clamp(two.a.x / 40, -1, 1) * 10 * dance;
          p.y -= 1.5 * Math.abs(Math.sin(e / 200)) * dance;
          p.blush = Math.max(p.blush, 0.7 * Math.max(landed, dance, bye));
          break;
        }
        const fly = butterflyAt(q, e, v);
        const leaves = v === 'shy' ? 0.44 : 0.72;
        const landed = bell(q, 0.3, 0.34, leaves - 0.02, leaves) * k;
        const follow = bell(q, 0.02, 0.08, 0.94, 0.99) * k;
        p.gazeX = lerp(p.gazeX, clamp(fly.x / 34, -1, 1), follow);
        p.gazeY = lerp(p.gazeY, clamp(fly.y / 30, -1, 1), follow);
        // Holding very still.
        p.rot *= 1 - landed;
        blend(p, wide, 0.3 * landed);
        p.blush = Math.max(p.blush, 0.6 * landed);
        if (v === 'shy') blend(p, sad, bell(q, 0.5, 0.58, 0.9, 0.97) * 0.7 * k);
        else blend(p, happy, smoothstep(0.92, 0.97, q) * k);
        break;
      }
      case 'plant': {
        if (v === 'giant') {
          const pour = bell(q, 0.18, 0.26, 0.54, 0.6) * k;
          const growing = bell(q, 0.62, 0.64, 0.8, 0.84) * k;
          const tower = smoothstep(0.66, 0.8, q);
          const bloom = bell(q, 0.8, 0.82, 0.86, 0.9) * k;
          const laugh = smoothstep(0.88, 0.93, q) * k;
          p.gazeX = lerp(p.gazeX, 0.8, pour);
          p.gazeY = lerp(p.gazeY, 0.6, pour);
          p.rot += 6 * pour;
          // Following it up, and up, leaning back further and further.
          blend(p, wide, Math.max(growing, bloom));
          p.open += 0.2 * bloom;
          p.gazeX = lerp(p.gazeX, 0.6, Math.max(growing, bloom, laugh));
          p.gazeY = lerp(p.gazeY, lerp(0.4, -1, tower), Math.max(growing, bloom, laugh));
          p.rot -= 12 * tower * k;
          p.stretch -= 0.05 * tower * k;
          p.y += 2 * tower * k;
          p.x -= 3 * tower * k;
          blend(p, happy, laugh);
          p.y -= 1.6 * Math.abs(Math.sin(e / 100)) * laugh;
          break;
        }
        const wilts = v === 'wilts';
        const pour = (wilts ? bell(q, 0.18, 0.26, 0.66, 0.72) : bell(q, 0.18, 0.26, 0.54, 0.6)) * k;
        const turn = wilts ? 0.74 : 0.64;
        const after = smoothstep(turn, turn + 0.06, q) * k;
        p.gazeX = lerp(p.gazeX, 0.8, Math.max(pour, after));
        p.gazeY = lerp(p.gazeY, 0.6, Math.max(pour, after));
        p.rot += 6 * pour;
        blend(p, wide, bell(q, turn, turn + 0.02, turn + 0.08, turn + 0.14) * 0.6 * k);
        if (wilts) {
          blend(p, sad, smoothstep(0.84, 0.9, q) * 0.85 * k);
        } else {
          blend(p, happy, smoothstep(0.74, 0.8, q) * k);
          p.blush = Math.max(p.blush, 0.6 * after);
        }
        break;
      }
      case 'stargaze': {
        if (v === 'shower') {
          const looking = bell(q, 0.06, 0.16, 0.94, 0.99) * k;
          const shower = bell(q, 0.28, 0.34, 0.78, 0.84) * k;
          const wishing = bell(q, 0.4, 0.46, 0.76, 0.8) * k;
          const awe = smoothstep(0.82, 0.88, q) * k;
          // Darting after one, then the next.
          const star = meteorAt(q);
          p.gazeY = lerp(p.gazeY, -0.9, looking);
          p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 1_400), looking);
          p.gazeX = lerp(p.gazeX, clamp(star.x / 60, -1, 1), shower * star.on);
          p.rot -= 5 * looking;
          blend(p, wide, shower * 0.8);
          p.open += 0.15 * shower;
          p.blush = Math.max(p.blush, 0.6 * shower);
          blend(p, squeeze, wishing * 0.6 * (0.5 + 0.5 * Math.sin(e / 150)));
          p.y -= 2 * Math.abs(Math.sin(e / 150)) * wishing;
          blend(p, wide, awe);
          blend(p, happy, awe * 0.5);
          p.blush = Math.max(p.blush, 0.8 * awe);
          break;
        }
        if (v === 'ufo') {
          const looking = bell(q, 0.06, 0.16, 0.3, 0.34) * k;
          const squint = bell(q, 0.32, 0.36, 0.46, 0.5) * k;
          const swoop = bell(q, 0.48, 0.5, 0.56, 0.58) * k;
          const beamed = bell(q, 0.56, 0.6, 0.7, 0.72) * k;
          const wave = bell(q, 0.72, 0.76, 0.86, 0.88) * k;
          const gone = smoothstep(0.88, 0.92, q) * k;
          const craft = saucerAt(q, e);
          p.gazeY = lerp(p.gazeY, -0.9, looking);
          p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 1_400), looking);
          // Is that a star?
          p.gazeX = lerp(p.gazeX, clamp(craft.x / 50, -1, 1), Math.max(squint, swoop, beamed, wave));
          p.gazeY = lerp(p.gazeY, clamp(craft.y / 40, -1, 1), Math.max(squint, swoop, beamed, wave));
          blend(p, halfLid, squint);
          p.slant += 6 * squint;
          blend(p, wide, Math.max(swoop, beamed));
          p.open += 0.25 * beamed;
          p.y -= 6 * beamed + 1.2 * Math.sin(e / 90) * beamed;
          p.stretch += 0.08 * beamed;
          p.slant += 10 * beamed;
          blend(p, happy, wave * 0.6);
          p.blush = Math.max(p.blush, 0.5 * wave);
          p.gazeX = lerp(p.gazeX, -0.9, gone);
          p.gazeY = lerp(p.gazeY, -0.9, gone);
          blend(p, wide, gone * 0.7);
          break;
        }
        const looking = bell(q, 0.06, 0.16, 0.9, 0.97) * k;
        p.gazeY = lerp(p.gazeY, -0.9, looking);
        p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 1_400), looking);
        p.rot -= 5 * looking;
        p.stretch += 0.03 * looking;
        if (v === 'missed') {
          // A yawn, at exactly the wrong moment.
          const yawn = bell(q, 0.44, 0.48, 0.58, 0.62) * k;
          const puzzled = bell(q, 0.62, 0.68, 0.9, 0.96) * k;
          blend(p, squeeze, yawn);
          p.gazeX = lerp(p.gazeX, 0.8 * Math.sin((q - 0.62) * 22), puzzled);
          p.slant += 8 * puzzled;
        } else {
          const wonder = bell(q, 0.5, 0.52, 0.62, 0.66) * k;
          const wish = bell(q, 0.66, 0.7, 0.9, 0.96) * k;
          blend(p, wide, wonder);
          blend(p, happy, wish);
          p.blush = Math.max(p.blush, 0.5 * wish);
        }
        break;
      }
      case 'squeeze': {
        if (v === 'slime') {
          const working = bell(q, 0.08, 0.14, 0.36, 0.38) * k;
          const grip = Math.max(0, Math.sin(e / 260)) * working;
          const squish = bell(q, 0.38, 0.39, 0.44, 0.48) * k;
          const stare = bell(q, 0.44, 0.48, 0.58, 0.6) * k;
          const shake = bell(q, 0.6, 0.62, 0.78, 0.8) * k;
          const yuck = smoothstep(0.44, 0.52, q) * (1 - smoothstep(0.92, 0.98, q)) * k;
          blend(p, fierce, 0.5 * grip);
          p.stretch -= 0.04 * grip;
          p.gazeX = lerp(p.gazeX, 0.6, 0.6 * working);
          p.gazeY = lerp(p.gazeY, 0.4, 0.6 * working);
          blend(p, wide, squish);
          p.y -= 2 * squish;
          // Staring at its dripping hand.
          p.gazeX = lerp(p.gazeX, 0.75, Math.max(stare, shake));
          p.gazeY = lerp(p.gazeY, 0.45, Math.max(stare, shake));
          blend(p, halfLid, yuck);
          p.lid = Math.max(p.lid, 0.4 * yuck);
          p.slant += 8 * yuck;
          p.x += 1.6 * Math.sin(e / 45) * shake;
          p.rot += 6 * Math.sin(e / 45) * shake;
          p.pear += 0.2 * yuck;
          break;
        }
        const burst = v === 'burst';
        const until = burst ? 0.7 : 0.72;
        const working = bell(q, 0.08, 0.14, until - 0.02, until) * k;
        const grip = Math.max(0, Math.sin(e / 260)) * working;
        blend(p, fierce, 0.5 * grip);
        p.stretch -= 0.04 * grip;
        p.gazeX = lerp(p.gazeX, 0.6, 0.6 * working);
        p.gazeY = lerp(p.gazeY, 0.4, 0.6 * working);
        if (burst) {
          const jump = bell(q, 0.7, 0.71, 0.8, 0.88) * k;
          blend(p, wide, jump);
          p.y -= 4 * bell(q, 0.7, 0.71, 0.74, 0.8) * k;
        } else {
          // Letting it all go.
          const out = smoothstep(0.74, 0.84, q) * k;
          blend(p, halfLid, out * 0.8);
          p.pear += 0.25 * out;
          p.stretch -= 0.03 * out;
        }
        break;
      }
      case 'teeth': {
        if (v === 'mint') {
          const brushing = bell(q, 0.1, 0.16, 0.4, 0.42) * k;
          const hit = bell(q, 0.42, 0.43, 0.48, 0.5) * k;
          const icy = bell(q, 0.48, 0.52, 0.62, 0.64) * k;
          const gust = bell(q, 0.64, 0.66, 0.72, 0.76) * k;
          const brave = bell(q, 0.76, 0.8, 0.95, 1.1) * k;
          p.gazeY = lerp(p.gazeY, 0.3, brushing);
          p.x += 0.8 * Math.sin(e / 60) * brushing;
          p.rot += 3 * Math.sin(e / 480) * brushing;
          // The mint arrives all at once.
          blend(p, wide, hit);
          p.open += 0.3 * hit;
          p.y -= 3 * hit;
          // Shivering, eyes streaming.
          blend(p, squeeze, icy * 0.8);
          p.slant += 12 * icy;
          p.x += 1.2 * Math.sin(e / 22) * icy;
          p.stretch -= 0.06 * icy;
          blend(p, wide, gust * 0.7);
          p.stretch += 0.1 * gust;
          p.y -= 2 * gust;
          // Brushing on, tearful and grinning through it.
          blend(p, sad, brave * 0.5);
          p.slant += 6 * brave;
          p.x += 0.6 * Math.sin(e / 60) * brave;
          p.blush = Math.max(p.blush, 0.5 * brave);
          break;
        }
        const brushing = bell(q, 0.1, 0.16, 0.74, 0.78) * k;
        p.gazeY = lerp(p.gazeY, 0.3, brushing);
        p.x += 0.8 * Math.sin(e / 60) * brushing;
        p.rot += 3 * Math.sin(e / 480) * brushing;
        if (v === 'foam') {
          const buried = bell(q, 0.5, 0.62, 0.84, 0.88) * k;
          blend(p, wide, buried * 0.7);
          blend(p, squeeze, bell(q, 0.86, 0.87, 0.9, 0.94) * k);
        } else {
          const grin = smoothstep(0.8, 0.86, q) * k;
          blend(p, happy, grin);
          p.blush = Math.max(p.blush, 0.4 * grin);
        }
        break;
      }
      case 'noodles': {
        if (v === 'spicy') {
          const slurp = Math.max(bell(q, 0.2, 0.24, 0.28, 0.3), bell(q, 0.66, 0.7, 0.74, 0.76)) * k;
          const heat = bell(q, 0.3, 0.32, 0.4, 0.42) * k;
          const fire = Math.max(bell(q, 0.42, 0.43, 0.48, 0.5), bell(q, 0.77, 0.78, 0.82, 0.84) * 0.7) * k;
          const fan = bell(q, 0.5, 0.52, 0.6, 0.62) * k;
          const resolve = bell(q, 0.62, 0.64, 0.66, 0.68) * k;
          const tears = smoothstep(0.84, 0.88, q) * k;
          blend(p, happy, slurp * 0.9);
          p.pear += 0.22 * slurp;
          p.gazeY = lerp(p.gazeY, 0.75, bell(q, 0.06, 0.12, 0.2, 0.24) * k);
          // It arrives a moment late, all at once.
          blend(p, wide, heat);
          p.slant += 8 * heat;
          p.blush = Math.max(p.blush, 1.2 * smoothstep(0.3, 0.38, q) * k);
          p.x += 0.8 * Math.sin(e / 30) * Math.max(heat, fan);
          blend(p, squeeze, fire);
          p.stretch += 0.1 * fire;
          p.rot -= 8 * fire;
          blend(p, sad, fan * 0.6);
          p.slant += 8 * fan;
          // And it goes back for more.
          blend(p, fierce, resolve + tears * 0.8);
          p.gazeY = lerp(p.gazeY, 0.75, resolve);
          p.y += 1.5 * Math.abs(Math.sin(e / 90)) * tears;
          break;
        }
        if (v === 'endless') {
          const lifting = endlessLift(q);
          const reach = clamp(lifting / 40, 0, 1) * k;
          const slurp = bell(q, 0.6, 0.62, 0.8, 0.82) * k;
          const full = smoothstep(0.6, 0.82, q);
          const end = bell(q, 0.82, 0.83, 0.86, 0.9) * k;
          const stuffed = smoothstep(0.86, 0.9, q) * k;
          p.gazeY = lerp(p.gazeY, -0.9, reach);
          p.gazeX = lerp(p.gazeX, 0.6, reach);
          p.stretch += 0.12 * reach;
          p.y -= 4 * reach;
          blend(p, wide, smoothstep(0.32, 0.5, q) * reach);
          p.slant += 8 * smoothstep(0.4, 0.58, q) * reach;
          // Slurping it down from the top: cheeks filling up.
          blend(p, squeeze, slurp * 0.7);
          p.pear += 0.5 * full * k;
          p.square += 0.2 * full * k;
          p.stretch -= 0.04 * full * k;
          blend(p, wide, end);
          p.y -= 3 * end;
          blend(p, halfLid, stuffed * 0.7);
          blend(p, happy, stuffed * 0.4);
          p.blush = Math.max(p.blush, 0.8 * Math.max(slurp, stuffed));
          break;
        }
        const slurp = Math.max(bell(q, 0.2, 0.24, 0.3, 0.34), bell(q, 0.42, 0.46, 0.52, 0.56), bell(q, 0.64, 0.68, 0.74, 0.78)) * k;
        blend(p, happy, slurp * 0.9);
        p.pear += 0.22 * slurp;
        p.blush = Math.max(p.blush, 0.5 * slurp);
        p.gazeY = lerp(p.gazeY, 0.75, (1 - slurp) * bell(q, 0.06, 0.12, 0.8, 0.86) * k);
        if (v === 'splash') {
          const splat = bell(q, 0.7, 0.71, 0.8, 0.88) * k;
          blend(p, squeeze, splat);
          p.y -= 3 * bell(q, 0.7, 0.71, 0.74, 0.8) * k;
        } else {
          const full = smoothstep(0.84, 0.9, q) * k;
          blend(p, happy, full);
          p.pear += 0.15 * full;
        }
        break;
      }
      default:
        kitted(at.name)?.pose(p, { q, e, v, k, mood: at.mood, ctx });
        break;
    }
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

    switch (at.name) {
      case 'coffee': {
        if (v === 'bitter') {
          const sip = bitterSip(q);
          const yuck = bell(q, 0.27, 0.29, 0.38, 0.44);
          // Held out at arm's length while it recovers.
          const x = lerp(29, 14, sip) + 3 * yuck;
          const y = lerp(11, 8, sip) + 2 * yuck;
          const tilt = -42 * sip + 8 * Math.sin(e / 50) * yuck;
          put('mug', x, y, tilt, 1.05);
          hands.push({ x: x + 14 * size * Math.cos((tilt * Math.PI) / 180), y: y + 2 + 14 * size * Math.sin((tilt * Math.PI) / 180) });
          // One, two, three sugar cubes, each held over the mug and let go.
          const cube = sugarDrop(q);
          const which = sugarIndex(q);
          if (which >= 0) {
            const fall = smoothstep(0.55, 1, cube);
            const cy = lerp(-17, y - 7, fall * fall);
            put('sugarCube', x - 2, cy, 25 * fall, 1.9, 1 - smoothstep(0.92, 1, cube));
            // Pinched from above, then let go.
            hands.push({ x: x - 2, y: -17 - 8 * size - 2 * fall });
          }
          if (sip < 0.4 && every(430)) {
            spawn({ kind: 'steam', life: 1_250, x: x - 2 + 4 * this.host.random(), y: y - 14, vy: -9, wobble: 2.6, wobbleRate: 3.4, scale0: 0.75, scale1: 1.3 });
          }
          if (once('yuck', 0.28)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
            letter('にがっ', 28, -34, 10);
          }
          for (const [name, when] of SUGAR_PLOPS) {
            if (!once(name, when)) continue;
            for (let i = 0; i < 2; i++) spawn({ kind: 'drop', life: 420, x: x - 4 + 7 * i, y: y - 10, vx: -14 + 28 * i, vy: -20, gravity: 140, scale0: 0.45, scale1: 0.4 });
            letter('ぽちゃ', -32, -28 + 4 * (when > 0.6 ? 1 : 0), -10);
          }
          if (once('sweet', 0.88)) {
            spawn({ kind: 'glint', life: 560, x: 24, y: -20, scale0: 0.7, scale1: 1.6, spin: 160 });
            spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
            letter('あま〜い', 28, -32, 8);
          }
          const yuckMouth = bell(q, 0.28, 0.3, 0.38, 0.42);
          return { mouth: yuckMouth > 0.05 ? [0.3 * yuckMouth, 0] : q > 0.88 ? [0.42, 1] : null, head: null };
        }
        const b = coffeeBeats(q, v);
        let x = lerp(29, 14, b.sip);
        let y = lerp(11, 8, b.sip);
        let tilt = -42 * b.sip;
        if (v === 'empty') {
          // Held up and turned right over, then shaken: nothing.
          x = lerp(x, 27, b.peer);
          y = lerp(y, -9, b.peer);
          tilt = lerp(tilt, -165, b.peer) + 9 * Math.sin(e / 60) * bell(q, 0.58, 0.62, 0.72, 0.78);
        }
        put('mug', x, y, tilt, 1.05);
        hands.push({ x: x + 14 * size * Math.cos((tilt * Math.PI) / 180), y: y + 2 + 14 * size * Math.sin((tilt * Math.PI) / 180) });
        // Steam, while there is coffee and the mug is not at its mouth.
        if (v !== 'empty' && b.sip < 0.4 && every(v === 'hot' ? 240 : 430, 'steam')) {
          spawn({ kind: 'steam', life: 1_250, x: x - 2 + 4 * this.host.random(), y: y - 14, vy: -9, wobble: 2.6, wobbleRate: 3.4, scale0: 0.75, scale1: 1.3 });
        }
        if (v === 'hot') {
          if (once('ouch', 0.31)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
            letter('あちっ', 28, -34, 10);
          }
          // Blowing on it.
          for (const [name, when] of [['blow1', 0.5], ['blow2', 0.58], ['blow3', 0.66]] as const) {
            if (once(name, when)) spawn({ kind: 'puff', life: 520, x: MOUTH.x + 6, y: MOUTH.y, vx: 22, vy: -3, scale0: 0.5, scale1: 1.1 });
          }
        } else if (v === 'empty') {
          if (once('eh', 0.46)) letter('あれ?', -32, -30, -10);
          if (once('drip', 0.64)) spawn({ kind: 'drop', life: 520, x: x - 4, y: y + 10, vy: 34, scale0: 0.5, scale1: 0.5 });
        } else {
          for (const [name, when] of [['ahh1', 0.45], ['ahh2', 0.85]] as const) {
            if (once(name, when)) spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
          }
          if (once('ho', 0.86)) letter('ほっ', 30, -30, 8);
        }
        const mouth: [number, number] | null =
          b.burn > 0.05 ? [0.7 * b.burn, 0] : b.blow > 0.05 ? [0.3 * b.blow, 0] : b.sigh > 0.05 ? [0.42 * b.sigh, 0.5] : b.peer > 0.3 ? [0.22, 0] : null;
        return { mouth, head: null };
      }

      case 'cookie': {
        if (v === 'raisin') {
          const lunge = bell(q, 0.15, 0.19, 0.21, 0.25);
          // Turned round to be looked at, then held as far away as an arm goes.
          const look = smoothstep(0.46, 0.54, q);
          const away = smoothstep(0.72, 0.8, q);
          const x = lerp(lerp(lerp(24, 12, lunge), 17, look), 37, away);
          const y = lerp(lerp(12, 11, lunge), -3, look) + 7 * away + 0.8 * Math.sin(e / 28) * away;
          const turning = clamp((q - 0.48) / 0.05, 0, 1);
          const kind: SpriteKind = q < 0.2 ? 'cookie' : turning < 0.5 ? 'cookieBite' : 'cookieRaisin';
          put(kind, x, y, -8 + 6 * Math.sin(e / 700) - 20 * look + 30 * away, 1.05 + 0.15 * look - 0.15 * away, 1 - smoothstep(0.93, 1, q), Math.max(0.08, Math.abs(Math.cos(turning * Math.PI))));
          if (away > 0.5) hands.push({ x: x - 1, y: y - 10 * size, wx: 0.6 * Math.sin(e / 28) });
          else hands.push({ x: x + 9 * size, y: y + 5 });
          if (once('bite', 0.2)) {
            for (let i = 0; i < 3; i++) {
              spawn({ kind: 'crumb', life: 620, x: 9 + 3 * i, y: 12, vx: 8 + 9 * this.host.random(), vy: -16 - 10 * this.host.random(), gravity: 120, scale0: 0.9, scale1: 0.7 });
            }
            letter('もぐ', 30, -28, 10);
          }
          if (once('pause', 0.46)) letter('…ん?', -32, -30, -8);
          if (once('raisin', 0.63)) {
            if (emotes.manga) spawn({ kind: 'gloom', life: 1_500, x: -2, y: -36, scale0: 0.9, scale1: 1 });
            letter('レーズン…', 26, -36, 8);
          }
          if (once('ugh', 0.76)) sweat();
          const chew = bell(q, 0.2, 0.22, 0.4, 0.46);
          const slow = 95 + 260 * smoothstep(0.32, 0.46, q);
          const yuck = bell(q, 0.62, 0.65, 0.96, 1.1);
          const mouth: [number, number] | null =
            chew > 0.05 ? [(0.2 + 0.26 * Math.abs(Math.sin(e / slow))) * chew, 0.35] : yuck > 0.1 ? [0.22 + 0.06 * Math.sin(e / 60), 0] : q > 0.46 ? [0.1, 0] : null;
          return { mouth, head: null };
        }
        if (v === 'share') {
          // A crumb-sized friend hops in along the ledge.
          const arrive = smoothstep(0.12, 0.24, q);
          const cx = lerp(80, 46, arrive);
          const hop = Math.abs(Math.sin(q * 70)) * (1 - arrive) * (q > 0.12 ? 1 : 0) + 3 * Math.abs(Math.sin((q - 0.56) * 40)) * bell(q, 0.56, 0.57, 0.62, 0.64);
          const peck = Math.max(0, Math.sin(e / 85)) * bell(q, 0.66, 0.68, 0.86, 0.88);
          const tilt = -14 * bell(q, 0.26, 0.3, 0.48, 0.52) - 32 * peck;
          put('chick', cx, 26 - 4 * hop, tilt, 1.15, smoothstep(0.12, 0.16, q));
          // Its cookie: lifted to bite, stopped halfway, snapped in two.
          const lift = bell(q, 0.14, 0.2, 0.24, 0.32) * 0.55;
          const broken = q >= 0.44;
          const part = smoothstep(0.44, 0.47, q);
          const bite = bell(q, 0.66, 0.69, 0.71, 0.74) + bell(q, 0.74, 0.77, 0.79, 0.82);
          const mx = lerp(lerp(24, 12, lift) - 5 * part, 12, bite);
          const my = lerp(12, 11, Math.max(lift, bite)) - 3 * part * (1 - bite);
          if (!broken) put('cookie', mx, my, -8 + 10 * Math.sin(e / 700), 1.05);
          else if (q < 0.79) put('cookieLast', mx, my, -6, q < 0.72 ? 1.05 : 0.75);
          if (q < 0.79) hands.push({ x: mx + 9 * size, y: my + 5 });
          if (broken) {
            // The other half, carried down to the friend.
            const give = smoothstep(0.5, 0.6, q);
            const gx = lerp(mx - 2, cx - 10, give);
            const gy = lerp(my, 23, give);
            const left = q < 0.66 ? 1 : lerp(1, 0.45, smoothstep(0.66, 0.88, q));
            put('cookieLast', gx, gy, 180 + 30 * give, lerp(1.05, 0.62, give) * left, 1 - smoothstep(0.92, 1, q));
            if (q < 0.62) hands.push({ x: gx - 4 * size, y: gy - 4 * size });
          }
          if (once('piyo', 0.22)) letter('ピヨ', 52, -4, 10);
          if (once('snap', 0.44)) {
            for (let i = 0; i < 3; i++) {
              spawn({ kind: 'crumb', life: 560, x: 19 + 3 * i, y: 10, vx: -10 + 10 * i, vy: -14, gravity: 120, scale0: 0.9, scale1: 0.7 });
            }
            letter('パキッ', -32, -30, -10);
          }
          if (once('here', 0.56)) {
            if (emotes.love) spawn({ kind: 'heart', life: 1_200, x: cx, y: 4, vy: -12, wobble: 2, wobbleRate: 4, scale0: 0.5, scale1: 1 });
            letter('はい', 26, -34, 8);
          }
          if (once('munch', 0.7)) letter('もぐもぐ', -34, -30, -10);
          if (emotes.love && once('warm', 0.88)) spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
          const chew = bell(q, 0.7, 0.72, 0.84, 0.88);
          const mouth: [number, number] | null =
            chew > 0.05 ? [(0.2 + 0.26 * Math.abs(Math.sin(e / 95))) * chew, 0.35] : q > 0.22 && q < 0.32 ? [0.3, 0] : q > 0.5 ? [0.36, 1] : null;
          return { mouth, head: null };
        }
        const dropped = v === 'dropped';
        const bites: readonly number[] = dropped ? [0.2] : [0.2, 0.42, 0.64];
        const taken = bites.filter((when) => q >= when).length;
        const lunge = Math.max(...bites.map((when) => bell(q, when - 0.05, when - 0.01, when + 0.01, when + 0.05)));
        const x = lerp(24, 12, lunge);
        const y = lerp(12, 11, lunge);
        if (dropped && q >= 0.42) {
          // It slips, bounces, and lies there.
          const fall = smoothstep(0.42, 0.5, q);
          const bounce = 5 * Math.abs(Math.sin((q - 0.5) * 60)) * (1 - smoothstep(0.5, 0.6, q)) * (q > 0.5 ? 1 : 0);
          put('cookieBite', lerp(24, 25, fall), lerp(12, 24.5, fall * fall) - bounce, 160 * fall, 1.05, 1 - smoothstep(0.92, 1, q));
          if (q > 0.6 && q < 0.88) hands.push({ x: 20, y: 17 });
          if (once('land', 0.5)) {
            for (let i = 0; i < 3; i++) {
              spawn({ kind: 'crumb', life: 520, x: 22 + 3 * i, y: 24, vx: -10 + 10 * i, vy: -14, gravity: 120, scale0: 0.9, scale1: 0.7 });
            }
            letter('ぽとっ', 30, -4, 8);
          }
        } else {
          const kind: SpriteKind | null = taken === 0 ? 'cookie' : taken === 1 ? 'cookieBite' : taken === 2 ? 'cookieLast' : null;
          if (kind) {
            put(kind, x, y, -8 + 10 * Math.sin(e / 700), 1.05);
            hands.push({ x: x + 9 * size, y: y + 5 });
          }
        }
        bites.forEach((when, index) => {
          if (!once(`bite${index}`, when)) return;
          for (let i = 0; i < 3; i++) {
            spawn({ kind: 'crumb', life: 620, x: 9 + 3 * i, y: 12, vx: 8 + 9 * this.host.random(), vy: -16 - 10 * this.host.random(), gravity: 120, scale0: 0.9, scale1: 0.7 });
          }
          if (index === 0) letter('もぐ', 30, -28, 10);
        });
        if (!dropped && once('yum', 0.84)) spawn({ kind: 'glint', life: 520, x: 22, y: -20, scale0: 0.6, scale1: 1.5, spin: 160 });
        const chew = dropped ? bell(q, 0.2, 0.22, 0.36, 0.4) : chewing(q);
        const gasp = dropped ? bell(q, 0.42, 0.44, 0.5, 0.56) : 0;
        return { mouth: gasp > 0.05 ? [0.6 * gasp, 0] : chew > 0.05 ? [(0.2 + 0.26 * Math.abs(Math.sin(e / 95))) * chew, 0.35] : null, head: null };
      }

      case 'game': {
        if (v === 'highscore') {
          const playing = 1 - smoothstep(0.56, 0.58, q);
          const push = smoothstep(0.2, 0.55, q);
          const close = bell(q, 0.68, 0.7, 0.75, 0.77);
          const elated = smoothstep(0.765, 0.79, q);
          // Dead still while it sinks in, trembling as it does, then flung up high.
          const y = lerp(20, -30, elated) + (0.9 + push) * Math.sin(e / (50 - 16 * push)) * playing + 0.7 * Math.sin(e / 26) * close;
          put('console', 0, y, 6 * Math.sin(e / 210) * playing + 8 * Math.sin((q - 0.78) * 30) * elated, 1.05);
          const half = 17 * size;
          hands.push({ x: -half, y: y + 1, wy: (1.2 + push) * Math.sin(e / 40) * playing }, { x: half, y: y + 1, wy: (1.2 + push) * Math.cos(e / 33) * playing });
          if (playing > 0.5 && every(520 - 300 * push, 'taps')) {
            spawn({ kind: this.flip > 0 ? 'spark' : 'glint', life: 420, x: this.flip * (8 + 8 * this.host.random()), y: 6, vy: -14, scale0: 0.5, scale1: 1.2, spin: 180 });
          }
          if (once('piko', 0.12)) letter('ピコピコ', -34, -30, -10);
          if (once('push', 0.4)) sweat();
          if (once('last', 0.555)) letter('いけっ', 28, -34, 10);
          if (once('stun', 0.6)) {
            spawn({ kind: 'glint', life: 900, x: 0, y: 4, scale0: 0.6, scale1: 2.4, spin: 60 });
            letter('…', 26, -32, 0);
          }
          if (once('record', 0.7)) letter('しんきろく!?', -38, -32, -10);
          if (once('boom', 0.78)) {
            for (let i = 0; i < 10; i++) {
              const kind = CONFETTI[i % CONFETTI.length] ?? 'confettiA';
              spawn({ kind, life: 1_300, x: -30 + 6.6 * i, y: -40, vx: -30 + 60 * this.host.random(), vy: -30 - 20 * this.host.random(), gravity: 60, spin: 400 * (this.host.random() - 0.5), rot0: 90 * this.host.random(), scale0: 1.2, scale1: 1 });
            }
            this.host.ripple(now, 26, 70, 0.7, 520);
            letter('やったー!!', 26, -40, 10);
          }
          if (elated > 0.5 && every(300)) spawn({ kind: 'spark', life: 520, x: 30 * this.flip, y: -30, vy: -10, scale0: 0.6, scale1: 1.4, spin: 200 });
          const stunned = bell(q, 0.58, 0.6, 0.74, 0.77);
          return { mouth: elated > 0.2 ? [0.75 * elated, 1] : stunned > 0.1 ? [0.32 * stunned, 0] : null, head: null };
        }
        if (v === 'ragequit') {
          const play = 1 - smoothstep(0.64, 0.68, q);
          const mash = bell(q, 0.52, 0.54, 0.62, 0.64);
          const raise = smoothstep(0.66, 0.685, q);
          const slam = smoothstep(0.735, 0.76, q);
          // Over its head, then thrown down, a bounce, and it lies there.
          const bounce = 6 * Math.abs(Math.sin((q - 0.76) * 40)) * (1 - smoothstep(0.76, 0.86, q)) * (q > 0.76 ? 1 : 0);
          const cx = lerp(0, 22, slam);
          const cy = lerp(lerp(20, -26, raise), 26, slam) - bounce + (0.9 + 1.8 * mash) * Math.sin(e / (50 - 30 * mash)) * play;
          const rot = 6 * Math.sin(e / 210) * play + (8 * Math.sin(e / 30) * mash) + 170 * slam;
          put('console', cx, cy, rot, 1.05 - 0.15 * slam);
          if (slam < 0.5) {
            const half = 17 * size;
            hands.push({ x: cx - half, y: cy + 1, wy: (1.2 + 2 * mash) * Math.sin(e / 30) * play }, { x: cx + half, y: cy + 1, wy: (1.2 + 2 * mash) * Math.cos(e / 26) * play });
          } else if (q > 0.8) {
            // Arms folded.
            hands.push({ x: -7, y: 15, wx: 0 }, { x: 8, y: 13 });
          }
          if (play > 0.5 && mash < 0.3 && every(520)) {
            spawn({ kind: this.flip > 0 ? 'spark' : 'glint', life: 420, x: this.flip * (8 + 8 * this.host.random()), y: 6, vy: -14, scale0: 0.5, scale1: 1.2, spin: 180 });
          }
          if (once('piko', 0.1)) letter('ピコピコ', -34, -30, -10);
          for (const [name, when, side] of BUZZERS) {
            if (!once(name, when)) continue;
            letter('ブー', 30 * side, -30, 10 * side);
          }
          if (emotes.manga && once('cross', 0.51)) spawn({ kind: 'anger', life: 1_800, x: -20, y: -24, scale0: 0.7, scale1: 1.2 });
          if (mash > 0.5 && every(240)) letter('ガチャ', 30 * this.flip, -26 - 10 * this.host.random(), 10 * this.flip);
          if (once('slam', 0.76)) {
            spawn({ kind: 'burst', life: 260, x: 22, y: 22, scale0: 0.6, scale1: 1.3 });
            for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 22 + 8 * side, y: 24, vx: 22 * side, vy: -8, scale0: 1, scale1: 1.6 });
            this.host.ripple(now, 26, 60, 0.6, 420);
            letter('ガシャン', -36, -32, -10);
          }
          if (once('hmph', 0.84)) {
            spawn({ kind: 'puff', life: 700, x: MOUTH.x - 6, y: MOUTH.y, vx: -16, vy: -4, scale0: 0.7, scale1: 1.4 });
            letter('ふんっ', -34, -28, -8);
          }
          const yell = bell(q, 0.66, 0.68, 0.76, 0.8);
          return { mouth: yell > 0.05 ? [0.65 * yell, 0] : mash > 0.3 ? [0.2, 0] : q > 0.82 ? [0.08, 0] : null, head: null };
        }
        if (v === 'battery') {
          const playing = 1 - smoothstep(0.58, 0.6, q);
          const frantic = smoothstep(0.42, 0.56, q);
          const shake = bell(q, 0.61, 0.62, 0.66, 0.68);
          // Held up high to the light, peered at, lowered.
          const peer = bell(q, 0.67, 0.7, 0.75, 0.78);
          const despair = smoothstep(0.76, 0.84, q);
          const x = 26 * peer;
          const y = lerp(lerp(20, -30, peer), 24, despair) + (0.9 + 0.8 * frantic) * Math.sin(e / (50 - 18 * frantic)) * playing;
          const rot = 6 * Math.sin(e / 210) * playing + 16 * Math.sin(e / 55) * shake * (1 - peer) + 24 * peer + 14 * despair;
          put('console', x, y, rot, 1.05 - 0.08 * despair);
          const half = 17 * size;
          hands.push({ x: x - half, y: y + 1, wy: (1.2 + frantic) * Math.sin(e / 40) * playing }, { x: x + half, y: y + 1, wy: (1.2 + frantic) * Math.cos(e / 34) * playing + 2 * Math.sin(e / 45) * shake });
          // The battery light, blinking, then out.
          if (q > 0.3 && q < 0.94) {
            const blink = q < 0.585 ? (Math.sin(e / 140) > -0.2 ? 1 : 0.15) : 1;
            put(q < 0.585 ? 'batteryLow' : 'batteryDead', -27, -30, 8, 1.25 + 0.35 * bell(q, 0.585, 0.59, 0.61, 0.64), blink * (1 - smoothstep(0.88, 0.94, q)));
          }
          if (playing > 0.5 && every(520 - 250 * frantic, 'taps')) {
            spawn({ kind: this.flip > 0 ? 'spark' : 'glint', life: 420, x: this.flip * (8 + 8 * this.host.random()), y: 6, vy: -14, scale0: 0.5, scale1: 1.2, spin: 180 });
          }
          if (once('piko', 0.1)) letter('ピコピコ', -34, -30, -10);
          if (once('low', 0.31)) letter('ピッ', -38, -14, -10);
          if (once('hurry', 0.46)) {
            sweat();
            letter('もうちょっと…', 34, -32, 10);
          }
          if (once('dead', 0.59)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: 0, y: -30, scale0: 0.8, scale1: 1.1 });
            letter('プツン', 30, -34, 10);
          }
          if (shake > 0.5 && every(260)) letter('カチカチ', 32 * this.flip, -20, 8 * this.flip);
          if (once('gone', 0.8)) {
            if (emotes.manga) spawn({ kind: 'gloom', life: 1_600, x: -2, y: -36, scale0: 0.9, scale1: 1 });
            letter('そんな…', 26, -34, 8);
          }
          if (despair > 0.6 && every(620)) tear();
          const gape = bell(q, 0.59, 0.6, 0.66, 0.7);
          return { mouth: gape > 0.05 ? [0.55 * gape, 0] : despair > 0.3 ? [0.16, 0] : null, head: null };
        }
        const playing = 1 - smoothstep(0.76, 0.8, q);
        const won = v === 'win';
        const ending = smoothstep(0.78, 0.84, q);
        const y = lerp(20, -30, won ? ending : 0) + 0.9 * Math.sin(e / 50) * playing;
        put('console', 0, y, 6 * Math.sin(e / 210) * playing + (won ? 0 : 10 * ending), 1.05);
        const half = 17 * size;
        hands.push({ x: -half, y: y + 1, wy: 1.2 * Math.sin(e / 45) * playing }, { x: half, y: y + 1, wy: 1.2 * Math.cos(e / 38) * playing });
        if (playing > 0.5 && every(520)) {
          spawn({ kind: this.flip > 0 ? 'spark' : 'glint', life: 420, x: this.flip * (8 + 8 * this.host.random()), y: 6, vy: -14, scale0: 0.5, scale1: 1.2, spin: 180 });
        }
        if (once('piko', 0.12)) letter('ピコピコ', -34, -30, -10);
        if (once('end', 0.8)) {
          if (won) {
            for (let i = 0; i < 4; i++) {
              spawn({ kind: i % 2 ? 'glint' : 'spark', life: 620, x: -24 + 16 * i, y: -44 - 6 * (i % 2), scale0: 0.6, scale1: 1.6, spin: 200 });
            }
            letter('やった', 28, -34, 10);
          } else {
            sweat();
            letter('がーん', 28, -32, 10);
          }
        }
        return { mouth: won && ending > 0.3 ? [0.6 * ending, 1] : null, head: null };
      }

      case 'gum': {
        if (v === 'float') {
          const chew = 1 - smoothstep(0.2, 0.26, q);
          const grow = smoothstep(0.26, 0.56, q);
          if (q < 0.76 && grow > 0) {
            // Hanging from its mouth and swelling downward, so its eyes stay clear above it.
            const r = lerp(0.5, 4, grow) + 0.12 * Math.sin(e / 70) * grow;
            // While it is lifted the body is drawn lower than its spring says, so the bubble drops with it.
            put('gum', MOUTH.x + body.eyeShiftX * 0.8 + 16 * grow, MOUTH.y + 16 * grow + 0.6 * gumLift(q, e), 0, r, 1, 1 + 0.05 * Math.sin(e / 110) * grow);
          }
          // Bits of it stuck on its cheeks, peeled off one by one.
          if (q >= 0.76 && q < 0.97) {
            const fade = 1 - smoothstep(0.92, 0.97, q);
            put('gum', -15, 9, 0, 0.55 * fade, 1, 1.4);
            if (q < 0.9) put('gum', 16, 7, 0, 0.5 * fade, 1, 1.3);
            if (q > 0.88) hands.push({ x: 18, y: 8, wx: 1.5 * Math.sin(e / 60) });
          }
          if (once('fuwa', 0.5)) letter('ふわっ', -34, -30, -10);
          if (once('high', 0.64)) {
            sweat();
            letter('たかい…', 28, -30, 10);
          }
          if (once('pop', 0.76)) {
            spawn({ kind: 'burst', life: 260, x: MOUTH.x + 15, y: MOUTH.y + 16, scale0: 1, scale1: 1.7 });
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              spawn({ kind: 'puff', life: 520, x: MOUTH.x + 15 + 16 * Math.cos(a), y: MOUTH.y + 16 + 16 * Math.sin(a), vx: 30 * Math.cos(a), vy: 30 * Math.sin(a), scale0: 0.8, scale1: 1.4 });
            }
            this.host.ripple(now, 26, 64, 0.6, 400);
            letter('パン!', 26, -36, 12);
          }
          if (once('thud', 0.81)) {
            for (const side of [-1, 1]) spawn({ kind: 'dust', life: 560, x: 14 * side, y: 25, vx: 20 * side, vy: -6, scale0: 1, scale1: 1.8 });
            letter('ドスン', -34, -26, -10);
          }
          if (q > 0.86 && every(700)) spawn({ kind: 'spark', life: 600, x: 18 * this.flip, y: -30, vx: -10 * this.flip, vy: -2, scale0: 0.5, scale1: 0.9, spin: 300 });
          const mouth: [number, number] | null =
            chew > 0.05 ? [(0.18 + 0.24 * Math.abs(Math.sin(e / 95))) * chew, 0.3] : q < 0.76 ? [0.3, 0] : q < 0.84 ? [0.55, 0] : [0.18, 0];
          return { mouth, head: null };
        }
        const huge = v === 'huge';
        const chew = 1 - smoothstep(0.2, 0.26, q);
        const grow = smoothstep(0.26, huge ? 0.8 : 0.76, q);
        const gone = huge ? q >= 0.93 : q >= 0.78;
        if (!gone && grow > 0) {
          const r = (lerp(0.5, huge ? 4.4 : 3.5, grow) + 0.12 * Math.sin(e / 70) * grow) * (huge ? 1 - smoothstep(0.85, 0.93, q) : 1);
          // It swells forward and down from its mouth, so its eyes peek over the top.
          if (r > 0.05) put('gum', MOUTH.x + body.eyeShiftX * 0.8 + (huge ? 12 : 8) * grow, MOUTH.y + (huge ? 12.5 : 7) * grow, 0, r);
        }
        if (huge) {
          if (once('wow', 0.8)) {
            spawn({ kind: 'glint', life: 560, x: 24, y: -18, scale0: 0.7, scale1: 1.8, spin: 160 });
            letter('おお〜', 26, -34, 10);
          }
        } else if (once('pop', 0.78)) {
          spawn({ kind: 'burst', life: 240, x: MOUTH.x + 8, y: MOUTH.y + 7, scale0: 0.8, scale1: 1.5 });
          for (const side of [-1, 1]) {
            spawn({ kind: 'puff', life: 520, x: MOUTH.x + 8 + 10 * side, y: MOUTH.y + 7, vx: 22 * side, vy: -8, scale0: 0.7, scale1: 1.3 });
          }
          letter('パン', 26, -30, 12);
        }
        const mouth: [number, number] | null =
          chew > 0.05 ? [(0.18 + 0.24 * Math.abs(Math.sin(e / 95))) * chew, 0.3] : !gone ? [0.3, 0] : !huge && q < 0.9 ? [0.5, 0.1] : null;
        return { mouth, head: null };
      }

      case 'comic': {
        if (v === 'scary') {
          const turning = bell(q, 0.2, 0.21, 0.23, 0.24) + bell(q, 0.37, 0.38, 0.39, 0.4) + bell(q, 0.76, 0.77, 0.79, 0.8) > 0.5;
          const close = smoothstep(0.1, 0.38, q) * (1 - smoothstep(0.39, 0.4, q));
          const toss = bell(q, 0.395, 0.405, 0.43, 0.46);
          const hide = bell(q, 0.44, 0.48, 0.7, 0.74);
          const shut = smoothstep(0.86, 0.9, q);
          const y = 19 - 4 * close - 9 * toss - 4 * hide + 3 * shut;
          const shiver = 1.2 * Math.sin(e / 36) * Math.max(hide, shut * (1 - smoothstep(0.96, 1, q)));
          // Snapped shut: the book folds to its spine.
          put(turning ? 'mangaFlip' : 'manga', shiver, y, 12 * toss - 6 * shut, 0.95 + 0.08 * hide, 1, lerp(1, 0.22, shut));
          const half = lerp(19, 6, shut) * size;
          hands.push({ x: -half + shiver, y: y - 1 }, { x: half + shiver, y: y - 1 });
          if (once('gulp', 0.3)) {
            sweat();
            letter('ごくり', 28, -32, 8);
          }
          if (once('hii', 0.4)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.9, scale1: 1.2 });
            this.host.ripple(now, 26, 60, 0.5, 380);
            letter('ひっ!', 26, -38, 12);
          }
          if (hide > 0.5 && every(380)) sweat();
          if (once('again', 0.86)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 420, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
            letter('パタン', -34, -28, -10);
          }
          if (once('brr', 0.92)) letter('ガクガク', 26, -30, 8);
          const scream = bell(q, 0.4, 0.405, 0.44, 0.48);
          return { mouth: scream > 0.05 ? [0.75 * scream, 0] : hide > 0.3 || q > 0.88 ? [0.14 + 0.06 * Math.sin(e / 40), 0] : null, head: null };
        }
        const giggle = v === 'funny' ? giggling(q) : 0;
        const moved = v === 'funny' ? 0 : bell(q, 0.42, 0.5, 0.88, 0.94);
        const turning = bell(q, 0.2, 0.21, 0.23, 0.24) + bell(q, 0.38, 0.39, 0.41, 0.42) + bell(q, 0.62, 0.63, 0.65, 0.66) > 0.5;
        // Romance: hiding behind the book. A twist: pulling it close.
        const y = 19 + 2.4 * Math.abs(Math.sin(e / 88)) * giggle - (v === 'romance' ? 17 : v === 'twist' ? 5 : 0) * moved;
        put(turning ? 'mangaFlip' : 'manga', 0, y, -4 * giggle, 0.95 + (v === 'twist' ? 0.1 * moved : 0));
        hands.push({ x: -19 * size, y: y - 1 }, { x: 19 * size, y: y - 1 });
        if (v === 'funny') {
          if (once('ha1', 0.44) || once('ha2', 0.76)) letter('あはは', 28, -32, 10);
        } else if (v === 'sad') {
          if (once('uu', 0.5)) letter('うぅ…', 28, -32, 8);
          if (moved > 0.5 && every(460)) tear();
        } else if (v === 'twist') {
          if (once('eh', 0.45)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
            letter('えっ!?', 26, -36, 10);
          }
        } else {
          if (once('kyun', 0.5)) letter('きゅん', 28, -34, 8);
          if (emotes.love && moved > 0.4 && every(620)) {
            spawn({ kind: 'heart', life: 1_300, x: 20 * this.flip, y: -22, vx: 4 * this.flip, vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.3 });
          }
        }
        const mouth: [number, number] | null =
          giggle > 0.05 ? [0.55 * giggle, 1] : v === 'sad' && moved > 0.3 ? [0.18 + 0.08 * Math.sin(e / 120), 0] : v === 'twist' && moved > 0.2 ? [0.6 * moved, 0] : null;
        return { mouth, head: null };
      }

      case 'music': {
        if (v === 'earworm') {
          const beat = Math.sin((e / 560) * Math.PI * 2);
          if (q < 0.4) hands.push({ x: -29, y: 6, wy: -4 * Math.max(0, beat) }, { x: 29, y: 6, wy: -4 * Math.max(0, -beat) });
          else if (q < 0.5) hands.push({ x: -25, y: -16 }, { x: 25, y: -16 });
          else if (q > 0.6 && q < 0.8) hands.push({ x: -27, y: -4, wy: 1.5 * Math.sin(e / 70) }, { x: 27, y: -4, wy: -1.5 * Math.sin(e / 70) });
          if (emotes.music && q < 0.38 && every(470)) {
            spawn({ kind: 'note', life: 1_300, x: 26 * this.flip, y: -24, vx: 7 * this.flip, vy: -13, wobble: 3, wobbleRate: 5, scale0: 1.3, scale1: 1.9, rot0: 12 * this.flip });
          }
          // The tune, going round and round its head: one note, then two, then three.
          if (emotes.music && q > 0.5) {
            const count = q < 0.6 ? 1 : q < 0.7 ? 2 : 3;
            const fade = smoothstep(0.5, 0.54, q) * (1 - smoothstep(0.95, 1, q));
            for (let i = 0; i < count; i++) {
              const angle = e / 420 + (i * Math.PI * 2) / 3;
              const born = i === 0 ? 1 : smoothstep(i === 1 ? 0.6 : 0.7, i === 1 ? 0.63 : 0.73, q);
              held.push({ kind: 'note', x: body.x + 31 * Math.cos(angle), y: body.y - 33 + 6 * Math.sin(angle), scale: 1.7 * born * clamp(out, 0, 1), rot: 14 * Math.sin(angle * 2), opacity: fade });
            }
          }
          if (once('off', 0.46)) letter('ふぅ', 28, -32, 8);
          if (once('huh', 0.54)) letter('ん?', -30, -34, -8);
          if (once('stop', 0.64)) letter('やめて〜', 28, -36, 10);
          if (once('loop', 0.84)) letter('エンドレス…', -36, -30, -8);
          const hum = bell(q, 0.78, 0.84, 0.97, 1);
          const mouth: [number, number] | null =
            q < 0.4 ? [0.16 + 0.12 * Math.abs(beat), 0.6] : q < 0.5 ? [0.3, 1] : q < 0.6 ? [0.2, 0] : q < 0.78 ? [0.3, 0] : [(0.1 + 0.06 * Math.abs(Math.sin(e / 220))) * hum, 0.3];
          return { mouth, head: q < 0.44 ? 'headphones' : null };
        }
        if (v === 'wrong') {
          const beat = Math.sin((e / 560) * Math.PI * 2);
          const sway = Math.sin((e / 760) * Math.PI * 2);
          if (q < 0.36) hands.push({ x: -29, y: 6, wy: -4 * Math.max(0, beat) * (q < 0.3 ? 1 : 0) }, { x: 29, y: 6, wy: -4 * Math.max(0, -beat) * (q < 0.3 ? 1 : 0) });
          else if (q < 0.5) hands.push({ x: -29, y: 8 }, { x: 25, y: -15, wx: 1.4 * Math.sin(e / 50) });
          else if (q < 0.715) hands.push({ x: -27, y: -14, wy: 5 * sway }, { x: 27, y: -14, wy: -5 * sway });
          else if (q < 0.78) hands.push({ x: -27, y: -14 }, { x: 27, y: -14 });
          else hands.push({ x: -15, y: 10 }, { x: 15, y: 10 });
          if (emotes.music && q < 0.3 && every(470)) {
            spawn({ kind: 'note', life: 1_300, x: 26 * this.flip, y: -24, vx: 7 * this.flip, vy: -13, wobble: 3, wobbleRate: 5, scale0: 1.3, scale1: 1.9, rot0: 12 * this.flip });
          }
          // The soppy one: hearts and twinkles instead of notes.
          if (q > 0.31 && q < 0.71 && every(400)) {
            if (emotes.love && this.flip > 0) spawn({ kind: 'heart', life: 1_300, x: 26 * this.flip, y: -22, vx: 6 * this.flip, vy: -12, wobble: 4, wobbleRate: 6, scale0: 0.8, scale1: 1.4 });
            else spawn({ kind: 'glint', life: 900, x: 26 * this.flip, y: -22, vx: 6 * this.flip, vy: -12, scale0: 0.6, scale1: 1.3, spin: 160 });
          }
          if (once('kyun', 0.31)) letter('キュンキュン', 30, -34, 10);
          if (once('ugh', 0.38)) letter('うっ…', -30, -32, -8);
          if (once('kyun2', 0.58)) letter('キュンキュン', -36, -32, -10);
          if (once('caught', 0.72)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 420, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
            letter('あっ…', 28, -34, 10);
          }
          if (once('sweat', 0.78)) sweat();
          const along = bell(q, 0.5, 0.6, 0.7, 0.71);
          const mouth: [number, number] | null =
            q < 0.3 ? [0.16 + 0.12 * Math.abs(beat), 0.6] : q < 0.5 ? [0.2, 0] : along > 0.3 ? [(0.24 + 0.26 * Math.abs(beat)) * along, 0.6] : q < 0.78 ? [0.42, 0] : [0.12, 0.2];
          return { mouth, head: 'headphones' };
        }
        const ballad = v === 'ballad';
        const beat = Math.sin((e / (ballad ? 1_300 : 560)) * Math.PI * 2);
        const lift = ballad ? 1.5 : 4;
        hands.push({ x: -29, y: 6, wy: -lift * Math.max(0, beat) }, { x: 29, y: 6, wy: -lift * Math.max(0, -beat) });
        if (emotes.music && every(ballad ? 950 : 470, 'notes')) {
          spawn({ kind: 'note', life: ballad ? 1_800 : 1_300, x: 26 * this.flip, y: -24, vx: (ballad ? 3 : 7) * this.flip, vy: ballad ? -7 : -13, wobble: 3, wobbleRate: ballad ? 2 : 5, scale0: 1.3, scale1: 1.9, rot0: 12 * this.flip });
        }
        if (ballad && once('tear', 0.62)) tear();
        return { mouth: ballad ? [0.14, 0] : [0.16 + 0.12 * Math.abs(beat), 0.6], head: 'headphones' };
      }

      case 'plane': {
        const flight = planeAt(q, v);
        if (flight.opacity > 0.02) put('plane', flight.x, flight.y, flight.rot, 1.7, flight.opacity);
        if (q < 0.34) hands.push({ x: flight.x + 2, y: flight.y + 6 });
        else if (q < 0.42) hands.push({ x: 33, y: -12 });
        if (once('throw', 0.31)) {
          spawn({ kind: 'puff', life: 420, x: 30, y: 2, vx: -8, vy: -2, scale0: 0.6, scale1: 1.2 });
          letter('ひゅー', 30, -34, 10);
        }
        if (v === 'bonk') {
          if (once('bonk', 0.72)) {
            spawn({ kind: 'burst', life: 240, x: -6, y: -8, scale0: 0.6, scale1: 1.1 });
            letter('ぺちっ', -34, -30, -10);
          }
          if (q > 0.8 && q < 0.95) hands.push({ x: -8, y: -12, wx: 1.5 * Math.sin(e / 70) });
          return { mouth: q > 0.34 && q < 0.72 ? [0.3, 0.2] : q < 0.84 && q >= 0.72 ? [0.5, 0] : null, head: null };
        }
        if (v === 'loop') {
          if (q > 0.42 && q < 0.66 && every(70)) spawn({ kind: 'dust', life: 420, x: flight.x, y: flight.y, scale0: 0.7, scale1: 0.2 });
          if (once('kurun', 0.5)) letter('くるん', -32, -40, -8);
          if (once('stick', 0.78)) {
            spawn({ kind: 'burst', life: 220, x: 3, y: -26, scale0: 0.4, scale1: 0.8 });
            letter('ぷすっ', 28, -40, 10);
          }
          if (once('laugh', 0.92)) letter('えへへ', -32, -30, -8);
          if (q > 0.86 && q < 0.97) hands.push({ x: 10, y: -24, wx: 1.2 * Math.sin(e / 70) });
          return { mouth: q > 0.34 && q < 0.77 ? [0.3, 0.2] : q < 0.86 && q >= 0.77 ? [0.5, 0] : q >= 0.9 ? [0.4, 1] : null, head: null };
        }
        if (v === 'lost') {
          if (once('bye', 0.76)) letter('あ〜', -32, -32, -8);
          if (q > 0.78 && q < 0.95) hands.push({ x: -29, y: -17, wx: 5 * Math.sin(e / 80) });
          return { mouth: q > 0.34 && q < 0.9 ? [0.3, 0] : null, head: null };
        }
        if (q > 0.86) hands.push({ x: 28, y: 6 });
        if (once('catch', 0.93)) spawn({ kind: 'glint', life: 460, x: 30, y: -6, scale0: 0.6, scale1: 1.5, spin: 160 });
        return { mouth: q > 0.34 && q < 0.86 ? [0.3, 0.2] : q >= 0.93 ? [0.4, 1] : null, head: null };
      }

      case 'stretch': {
        if (v === 'crack') {
          const up = bell(q, 0.06, 0.3, 0.5, 0.62);
          if (up > 0.08) hands.push({ x: -23, y: lerp(8, -37, up) }, { x: 23, y: lerp(8, -37, up) });
          if (once('nobi', 0.16)) letter('のび〜', 30, -34, 10);
          if (once('crack', 0.36)) {
            for (const side of [-1, 1]) spawn({ kind: 'burst', life: 220, x: 20 * side, y: -8, scale0: 0.35, scale1: 0.7 });
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: 0, y: -34, scale0: 0.8, scale1: 1.1 });
            this.host.ripple(now, 26, 54, 0.45, 360);
            letter('ボキボキッ', -38, -30, -10);
          }
          if (once('eh', 0.44)) sweat();
          if (once('ahh', 0.64)) {
            spawn({ kind: 'puff', life: 800, x: MOUTH.x + 4, y: MOUTH.y, vx: 10, vy: -5, scale0: 0.7, scale1: 1.5 });
            letter('はぁ〜', 28, -32, 8);
          }
          if (q > 0.64 && every(560)) spawn({ kind: 'glint', life: 700, x: 26 * this.flip, y: -24, vy: -6, scale0: 0.5, scale1: 1.2, spin: 120 });
          const yawn = bell(q, 0.18, 0.26, 0.33, 0.355);
          const yelp = bell(q, 0.355, 0.365, 0.42, 0.48);
          return { mouth: yelp > 0.05 ? [0.55 * yelp, 0] : yawn > 0.05 ? [0.8 * yawn, 0] : q > 0.62 ? [0.32, 0.5] : null, head: null };
        }
        if (v === 'topple') {
          const up = bell(q, 0.06, 0.3, 0.52, 0.56);
          const sway = smoothstep(0.2, 0.5, q) * (1 - smoothstep(0.52, 0.56, q));
          if (up > 0.08 && sway < 0.4) hands.push({ x: -23, y: lerp(8, -38, up) }, { x: 23, y: lerp(8, -38, up) });
          else if (up > 0.08) {
            // Windmilling.
            const a = e / 110;
            hands.push({ x: -28 + 6 * Math.cos(a), y: -24 + 7 * Math.sin(a) }, { x: 28 + 6 * Math.cos(a + Math.PI), y: -24 + 7 * Math.sin(a + Math.PI) });
          } else if (q > 0.58 && q < 0.86) hands.push({ x: 36, y: 22 }, { x: 4, y: 26 });
          if (once('nobi', 0.12)) letter('のび〜', 30, -36, 10);
          if (once('oto', 0.4)) {
            sweat();
            letter('おっとっと', -38, -32, -10);
          }
          if (once('dote', 0.58)) {
            for (const side of [-1, 1]) spawn({ kind: 'dust', life: 560, x: 22 + 12 * side, y: 25, vx: 18 * side, vy: -6, scale0: 1, scale1: 1.8 });
            this.host.ripple(now, 26, 52, 0.4, 360);
            letter('ドテッ', -34, -26, -10);
          }
          if (once('ehehe', 0.88)) letter('えへへ…', 28, -32, 8);
          const yawn = bell(q, 0.14, 0.22, 0.28, 0.32);
          return { mouth: yawn > 0.05 ? [0.8 * yawn, 0] : sway > 0.4 ? [0.4, 0] : q > 0.58 && q < 0.86 ? [0.2, 0] : q > 0.86 ? [0.3, 1] : null, head: null };
        }
        const cramp = v === 'cramp';
        const up = cramp ? bell(q, 0.06, 0.3, 0.48, 0.52) : bell(q, 0.06, 0.3, 0.62, 0.78);
        if (up > 0.08) hands.push({ x: -23, y: lerp(8, -37, up) }, { x: 23, y: lerp(8, -37, up) });
        if (once('nobi', 0.16)) letter('のび〜', 30, -34, 10);
        const yawn = bell(q, 0.18, 0.34, cramp ? 0.46 : 0.52, cramp ? 0.5 : 0.64);
        if (cramp) {
          if (once('ita', 0.51)) {
            spawn({ kind: 'bolt', life: 380, x: 24, y: 6, scale0: 1, scale1: 1.5 });
            letter('いたっ', -34, -30, -10);
          }
          // A hand on the sore spot.
          if (q > 0.56 && q < 0.96) hands.push({ x: 22, y: 9, wx: 0.8 * Math.sin(e / 60) });
          if (once('sore', 0.66)) sweat();
          const ow = bell(q, 0.5, 0.52, 0.6, 0.66);
          return { mouth: ow > 0.05 ? [0.7 * ow, 0] : yawn > 0.05 ? [0.9 * yawn, 0] : null, head: null };
        }
        if (emotes.manga && once('tear', 0.5)) {
          spawn({ kind: 'drop', life: 700, x: body.eyes[1].x + 6, y: body.eyes[1].y + 2, vy: 10, scale0: 0.6, scale1: 0.8 });
        }
        if (once('ahh', 0.82)) spawn({ kind: 'glint', life: 480, x: 24, y: -22, scale0: 0.6, scale1: 1.4, spin: 160 });
        return { mouth: yawn > 0.05 ? [0.9 * yawn, 0] : null, head: null };
      }

      case 'juggle': {
        if (v === 'bonk') {
          const rising = smoothstep(0, 0.08, q);
          const hold = smoothstep(0.5, 0.54, q);
          for (let i = 0; i < 3; i++) {
            const ball = juggled(i, e);
            let x = ball.x;
            let y = lerp(14, ball.y, rising);
            let opacity = 1;
            if (i === 1 && q >= 0.5) {
              // Thrown far too high, gone, back, straight onto its head, and away.
              const fly = juggleBonk(q);
              x = lerp(x, fly.x, smoothstep(0.5, 0.51, q));
              y = lerp(y, fly.y, smoothstep(0.5, 0.51, q));
              opacity = fly.opacity;
            } else {
              x = lerp(x, i === 0 ? -15 : 15, hold);
              y = lerp(y, 14, hold);
              opacity = 1 - smoothstep(0.93, 0.98, q);
            }
            if (opacity > 0.03) put('gum', x, y, 0, 1.05, opacity);
          }
          const toss = Math.sin(e / 150);
          if (q < 0.5) hands.push({ x: -15, y: 15, wy: -2.4 * Math.max(0, toss) }, { x: 15, y: 15, wy: -2.4 * Math.max(0, -toss) });
          else if (q < 0.72 || q > 0.88) hands.push({ x: -15, y: 15 }, { x: 15, y: 15 });
          else hands.push({ x: -15, y: 15 }, { x: 8, y: -27, wx: 1.6 * Math.sin(e / 60) });
          if (once('ho', 0.3)) letter('ほっ ほっ', 26, -34, 10);
          if (once('up', 0.5)) letter('それっ', -32, -32, -10);
          if (once('huh', 0.6)) letter('あれ?', 28, -34, 10);
          if (once('gon', 0.7)) {
            spawn({ kind: 'burst', life: 220, x: 2, y: -28, scale0: 0.4, scale1: 0.8 });
            this.host.ripple(now, 26, 50, 0.4, 320);
            letter('ゴンッ', -34, -36, -10);
          }
          // Stars round its head.
          const dizzy = bell(q, 0.72, 0.75, 0.9, 0.94);
          if (dizzy > 0.05) {
            for (let i = 0; i < 3; i++) {
              const a = e / 260 + (i * Math.PI * 2) / 3;
              held.push({ kind: 'spark', x: body.x + 20 * Math.cos(a), y: body.y - 30 + 5 * Math.sin(a), scale: 1.3 * dizzy, rot: e / 4, opacity: dizzy });
            }
          }
          if (once('ehe', 0.92)) {
            sweat();
            letter('えへ', 28, -32, 8);
          }
          const ow = bell(q, 0.7, 0.71, 0.76, 0.8);
          return { mouth: q < 0.5 ? (q > 0.28 ? [0.3, 1] : [0.18, 0.1]) : ow > 0.05 ? [0.6 * ow, 0] : q < 0.7 ? [0.22, 0] : q > 0.9 ? [0.3, 1] : [0.16, 0], head: null };
        }
        const caught = v === 'caught';
        const ending = smoothstep(0.8, 0.88, q);
        const rising = smoothstep(0, 0.08, q);
        for (let i = 0; i < 3; i++) {
          const ball = juggled(i, e);
          let x = ball.x;
          let y = lerp(14, ball.y, rising);
          let scale = 1.05;
          if (caught) {
            // Into its hands and gone.
            x = lerp(x, i === 1 ? -15 : 15, ending);
            y = lerp(y, 14, ending);
            scale *= 1 - smoothstep(0.86, 0.92, q);
          } else {
            // All over the floor.
            const fall = smoothstep(0.8, 0.86, q);
            const bounce = Math.abs(Math.sin((q - 0.86) * 48)) * 7 * (1 - smoothstep(0.86, 0.97, q));
            x = lerp(x, [-17, 3, 20][i] ?? 0, fall);
            y = lerp(y, 25 - (q > 0.86 ? bounce : 0), fall);
            scale *= 1 - smoothstep(0.95, 1, q);
          }
          if (scale > 0.03) put('gum', x, y, 0, scale);
        }
        const toss = Math.sin(e / 150);
        if (q < 0.92) hands.push({ x: -15, y: 15, wy: -2.4 * Math.max(0, toss) }, { x: 15, y: 15, wy: -2.4 * Math.max(0, -toss) });
        if (once('end', 0.83)) {
          if (caught) {
            spawn({ kind: 'glint', life: 520, x: -22, y: -22, scale0: 0.6, scale1: 1.6, spin: 180 });
            spawn({ kind: 'glint', life: 520, x: 24, y: -18, scale0: 0.5, scale1: 1.4, spin: 180 });
            letter('じゃーん', 26, -34, 10);
          } else {
            spawn({ kind: 'burst', life: 240, x: 2, y: -26, scale0: 0.5, scale1: 1 });
            sweat();
            letter('あっ', 26, -34, 10);
          }
        }
        return { mouth: q < 0.8 ? [0.18, 0.1] : caught ? [0.4 * ending, 1] : [0.5 * bell(q, 0.82, 0.84, 0.9, 0.94), 0], head: null };
      }

      case 'doze': {
        if (v === 'falling') {
          if (emotes.sleep) {
            for (const [name, when] of [['z1', 0.34], ['z2', 0.46], ['z3', 0.56]] as const) {
              if (once(name, when)) spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
            }
          }
          if (once('fuwa', 0.6)) letter('ふわっ…', -34, -26, -8);
          if (once('biku', 0.656)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 480, x: 0, y: -36, scale0: 0.9, scale1: 1.2 });
            this.host.ripple(now, 26, 62, 0.6, 400);
            letter('ビクッ!!', 26, -38, 12);
          }
          if (q > 0.7 && q < 0.86 && every(300)) sweat();
          if (once('phew', 0.88)) {
            spawn({ kind: 'puff', life: 800, x: MOUTH.x + 5, y: MOUTH.y, vx: 12, vy: -4, scale0: 0.7, scale1: 1.5 });
            letter('ゆめか…', -34, -30, -8);
          }
          // Flung out at the jolt, then a hand on its racing heart.
          if (q > 0.655 && q < 0.72) hands.push({ x: -33, y: -18 }, { x: 33, y: -18 });
          else if (q >= 0.72 && q < 0.94) hands.push({ x: -13, y: 19, wy: 0.8 * Math.sin(e / 70) });
          const gasp = bell(q, 0.655, 0.665, 0.72, 0.76);
          const pant = bell(q, 0.72, 0.74, 0.84, 0.88);
          return { mouth: gasp > 0.05 ? [0.7 * gasp, 0] : pant > 0.05 ? [(0.25 + 0.15 * Math.abs(Math.sin(e / 110))) * pant, 0] : null, head: null };
        }
        if (v === 'bubble') {
          const blowing = smoothstep(0.3, 0.36, q) * (q < 0.8 ? 1 : 0);
          if (blowing > 0.02) {
            // It swells away from its nose, so its eyes stay clear.
            const swell = lerp(1, 3.4, smoothstep(0.3, 0.78, q)) * (0.72 + 0.28 * Math.sin(e / 520));
            held.push({ kind: 'bubble', x: body.x + 5 + 3.4 * swell, y: body.y + 9 + 1.6 * swell, scale: swell * blowing * clamp(out, 0, 1), rot: 0, opacity: 1 });
          }
          if (emotes.sleep) {
            for (const [name, when] of [['z1', 0.4], ['z2', 0.54], ['z3', 0.68]] as const) {
              if (once(name, when)) spawn({ kind: 'z', life: 1_200, x: -20, y: -20, vx: -6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
            }
          }
          if (once('suya', 0.36)) letter('すや〜', -34, -30, -8);
          if (once('pop', 0.8)) {
            spawn({ kind: 'burst', life: 220, x: 20, y: 14, scale0: 0.5, scale1: 0.9 });
            for (let i = 0; i < 4; i++) spawn({ kind: 'drop', life: 420, x: 20, y: 14, vx: -20 + 13 * i, vy: -18, gravity: 120, scale0: 0.4, scale1: 0.35 });
            letter('パチン', 28, -34, 10);
          }
          if (once('huh', 0.86)) {
            spawn({ kind: 'question', life: 1_000, x: 24, y: -30, vy: -3, scale0: 0.4, scale1: 0.5 });
            letter('ん…?', -32, -30, -8);
          }
          if (q > 0.9 && q < 0.98) hands.push({ x: 14, y: 7, wx: 1.6 * Math.sin(e / 60) });
          const startle = bell(q, 0.8, 0.805, 0.84, 0.88);
          return { mouth: startle > 0.05 ? [0.5 * startle, 0] : q > 0.4 && q < 0.8 ? [0.12, 0] : q > 0.86 ? [0.16, 0] : null, head: null };
        }
        const deep = v === 'deep';
        if (emotes.sleep) {
          const zs: readonly (readonly [string, number])[] = deep
            ? [['z1', 0.36], ['z2', 0.48], ['z3', 0.6], ['z4', 0.72], ['z5', 0.82]]
            : [['z1', 0.36], ['z2', 0.52], ['z3', 0.66]];
          for (const [name, when] of zs) {
            if (once(name, when)) spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
          }
        }
        if (deep) {
          // Waking slowly, with a yawn.
          const yawn = bell(q, 0.88, 0.91, 0.96, 0.995);
          return { mouth: yawn > 0.05 ? [0.85 * yawn, 0] : null, head: null };
        }
        if (once('ha', 0.72)) {
          letter('はっ', 26, -36, 10);
          if (emotes.manga) spawn({ kind: 'shock', life: 420, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        }
        if (once('sweat', 0.78)) sweat();
        const gape = bell(q, 0.72, 0.74, 0.8, 0.86);
        return { mouth: gape > 0.05 ? [0.5 * gape, 0] : null, head: null };
      }

      case 'sneeze': {
        if (v === 'chain') {
          let open = 0;
          for (let i = 0; i < CHAIN_SNEEZES.length; i++) {
            const [when, power] = CHAIN_SNEEZES[i] ?? [0, 0];
            open = Math.max(open, 0.5 * bell(q, when - 0.07, when - 0.015, when - 0.002, when) * Math.min(1, power), bell(q, when, when + 0.006, when + 0.03, when + 0.06) * Math.min(1, power));
            if (!once(`achoo${i}`, when)) continue;
            const side = i % 2 ? -1 : 1;
            const big = power > 1;
            letter(CHAIN_WORDS[i] ?? 'くしゅん', (big ? 0 : 26) * side + (big ? -6 : 0), big ? -42 : -32 - 4 * i, 10 * side);
            for (let j = 0; j < (big ? 4 : 2); j++) {
              spawn({ kind: 'puff', life: 520, x: MOUTH.x + 6 * side, y: MOUTH.y + 2, vx: (18 + 10 * j) * side, vy: 6 - 6 * j, scale0: 0.6 * power, scale1: 1.2 * power });
            }
            if (big) this.host.ripple(now, 28, 64, 0.7, 520);
          }
          if (once('ha', 0.12)) letter('は…', 22, -30, 6);
          if (once('zubi', 0.66)) letter('ずび', -30, -28, -8);
          if (q > 0.62 && q < 0.82) hands.push({ x: 14, y: 7, wx: 1.4 * Math.sin(e / 60) });
          return { mouth: open > 0.05 ? [0.95 * open, 0.2] : q > 0.62 && q < 0.84 ? [0.14, 0] : null, head: null };
        }
        if (v === 'stifled') {
          const gasp = Math.max(bell(q, 0.08, 0.16, 0.2, 0.26), bell(q, 0.26, 0.33, 0.36, 0.38));
          if (once('ha1', 0.1)) letter('は', 22, -30, 6);
          if (once('ha2', 0.28)) letter('はっ…', 26, -34, 10);
          // Both hands clamped over its mouth.
          if (q > 0.35 && q < 0.66) hands.push({ x: 1, y: 12.5, wx: 0.8 * Math.sin(e / 30) }, { x: 5, y: 15, wx: -0.8 * Math.sin(e / 30) });
          if (once('mm', 0.44)) letter('むぐぐ', -36, -30, -10);
          if (q > 0.42 && q < 0.58 && every(260)) sweat();
          if (once('pshu', 0.6)) {
            // It has to come out somewhere.
            for (const side of [-1, 1]) spawn({ kind: 'puff', life: 560, x: 18 * side, y: -22, vx: 14 * side, vy: -16, scale0: 0.5, scale1: 1.2 });
            letter('ぷしゅっ', 28, -38, 10);
          }
          if (once('safe', 0.74)) {
            spawn({ kind: 'glint', life: 520, x: 24, y: -20, scale0: 0.6, scale1: 1.4, spin: 160 });
            letter('セーフ', -32, -30, -8);
          }
          return { mouth: gasp > 0.05 ? [0.5 * gasp, 0] : q > 0.74 ? [0.32, 1] : null, head: null };
        }
        const gasp = Math.max(bell(q, 0.08, 0.16, 0.2, 0.26), bell(q, 0.3, 0.4, 0.44, 0.5), bell(q, 0.52, 0.6, 0.62, 0.64));
        if (once('ha1', 0.1)) letter('は', 22, -30, 6);
        if (once('ha2', 0.32)) letter('はっ', 26, -34, 10);
        if (v === 'false') {
          if (once('huh', 0.7)) {
            spawn({ kind: 'question', life: 1_000, x: 24, y: -30, vy: -3, scale0: 0.4, scale1: 0.5 });
            letter('あれ?', -32, -30, -10);
          }
          return { mouth: gasp > 0.05 ? [0.5 * gasp, 0] : q > 0.66 && q < 0.92 ? [0.18, 0] : null, head: null };
        }
        const achoo = bell(q, 0.64, 0.66, 0.72, 0.8);
        if (once('achoo', 0.65)) {
          letter('くしゅん!', 22, -36, 12);
          this.host.ripple(now, 28, 58, 0.6, 480);
          for (const side of [-1, 1]) {
            spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * side, y: MOUTH.y + 2, vx: 26 * side, vy: 6, scale0: 0.7, scale1: 1.4 });
          }
        }
        // A hand to its nose afterwards.
        if (q > 0.82 && q < 0.97) hands.push({ x: 5, y: 9, wx: 1.2 * Math.sin(e / 70) });
        return { mouth: achoo > 0.05 ? [0.95 * achoo, 0.2] : gasp > 0.05 ? [0.5 * gasp, 0] : null, head: null };
      }

      case 'bubbles': {
        if (v === 'giant') {
          const dip = bell(q, 0.08, 0.12, 0.16, 0.2);
          const down = smoothstep(0.58, 0.64, q);
          const wx = 24;
          const wy = 8 + 12 * dip + 8 * down;
          const wr = 40 - 30 * down;
          put('wand', wx, wy, wr, 1.05);
          const a = (wr * Math.PI) / 180;
          hands.push({ x: wx - 10 * Math.sin(a) * size, y: wy + 10 * Math.cos(a) * size });
          const bubble = giantBubble(q);
          if (bubble.scale > 0.02) {
            held.push({ kind: 'bigBubble', x: body.x + bubble.x, y: body.y + bubble.y, scale: bubble.scale * clamp(out, 0, 1), sx: 1 + 0.05 * Math.sin(e / 140), rot: 0, opacity: 1 });
          }
          if (once('chapu', 0.12)) letter('ちゃぷ', 34, -4, 10);
          if (once('fuu', 0.28)) letter('ふぅ〜〜', -36, -30, -10);
          if (once('oo', 0.6)) letter('おお…', -32, -32, -8);
          if (once('waa', 0.78)) {
            spawn({ kind: 'glint', life: 700, x: -20, y: -22, scale0: 0.6, scale1: 1.4, spin: 120 });
            letter('わぁ…', 30, -40, 8);
          }
          if (once('pachin', 0.875)) {
            for (let i = 0; i < 8; i++) {
              const t = (i / 8) * Math.PI * 2;
              spawn({ kind: 'drop', life: 520, x: 30 * Math.cos(t), y: -1 + 30 * Math.sin(t), vx: 26 * Math.cos(t), vy: 26 * Math.sin(t) - 10, gravity: 90, scale0: 0.5, scale1: 0.4 });
            }
            this.host.ripple(now, 28, 60, 0.5, 400);
            letter('パチン!', 28, -40, 10);
          }
          const blow = bell(q, 0.22, 0.28, 0.54, 0.57);
          const inside = bell(q, 0.72, 0.76, 0.86, 0.87);
          return { mouth: blow > 0.05 ? [0.2 * blow, 0] : inside > 0.1 ? [0.36, 0.2] : q > 0.9 ? [0.5, 1] : null, head: null };
        }
        if (v === 'dud') {
          const dip = Math.max(bell(q, 0.06, 0.1, 0.12, 0.16), bell(q, 0.36, 0.39, 0.4, 0.43));
          const shake = bell(q, 0.6, 0.62, 0.7, 0.72);
          const droop = smoothstep(0.74, 0.82, q);
          const wx = 24 + 2 * droop;
          const wy = 8 + 10 * dip + 8 * droop;
          const wr = 40 + 28 * Math.sin(e / 45) * shake + 55 * droop;
          put('wand', wx, wy, wr, 1.05);
          const a = (wr * Math.PI) / 180;
          hands.push({ x: wx - 10 * Math.sin(a) * size, y: wy + 10 * Math.cos(a) * size });
          const ringX = wx + 11 * Math.sin(a) * size;
          const ringY = wy - 11 * Math.cos(a) * size;
          // The one sad little bubble, and its end.
          if (q > 0.52 && q < 0.56) held.push({ kind: 'bubble', x: body.x + ringX + 3 * smoothstep(0.52, 0.56, q), y: body.y + ringY - 3 * smoothstep(0.52, 0.56, q), scale: 0.6 * clamp(out, 0, 1), rot: 0, opacity: 1 });
          if (once('fu1', 0.2)) {
            spawn({ kind: 'puff', life: 520, x: ringX, y: ringY, vx: 16, vy: -6, scale0: 0.5, scale1: 1 });
            letter('ふーっ', -34, -30, -10);
          }
          if (once('eh', 0.33)) letter('…あれ?', 30, -32, 8);
          if (once('fu2', 0.47)) {
            for (let i = 0; i < 2; i++) spawn({ kind: 'puff', life: 560, x: ringX, y: ringY, vx: 22 + 8 * i, vy: -8 + 8 * i, scale0: 0.6, scale1: 1.3 });
            letter('ふーーっ!!', -38, -32, -10);
          }
          if (once('puchi', 0.56)) {
            spawn({ kind: 'burst', life: 160, x: ringX + 3, y: ringY - 3, scale0: 0.15, scale1: 0.3 });
            letter('ぷち', 34, -12, 10);
          }
          if (once('furi', 0.61)) letter('ふりふり', 30, -34, 10);
          if (once('shin', 0.78)) letter('しーん…', -34, -30, -8);
          const blow = Math.max(bell(q, 0.16, 0.2, 0.26, 0.3), bell(q, 0.42, 0.46, 0.54, 0.56));
          return { mouth: blow > 0.05 ? [0.22 * blow, 0] : q > 0.76 ? [0.12, 0] : null, head: null };
        }
        const blows = [0.2, 0.46, 0.72] as const;
        const blow = Math.max(...blows.map((when) => bell(q, when - 0.06, when - 0.02, when + 0.04, when + 0.08)));
        // Held out to the side, so the ring is clear of its face.
        put('wand', 24, 8, 40, 1.05);
        hands.push({ x: 24 - 6.4 * size, y: 8 + 7.7 * size });
        blows.forEach((when, index) => {
          if (!once(`blow${index}`, when)) return;
          for (let i = 0; i < 4; i++) {
            spawn({
              kind: 'bubble',
              life: 1_700 + 500 * this.host.random(),
              x: 30 + 3 * i,
              y: -1 - 2 * i,
              vx: 8 + 10 * this.host.random(),
              vy: -12 - 8 * this.host.random(),
              wobble: 4,
              wobbleRate: 2 + 2 * this.host.random(),
              scale0: 0.8,
              scale1: 2 + this.host.random(),
            });
          }
          if (index === 0) letter('ふーっ', -34, -30, -10);
        });
        if (v === 'nose') {
          // One drifts back and lands on its nose.
          const back = smoothstep(0.74, 0.84, q);
          if (q > 0.74 && q < 0.84) {
            held.push({ kind: 'bubble', x: body.x + lerp(24, 1, back), y: body.y + lerp(-16, 5, back) + 3 * Math.sin(e / 160), scale: lerp(1.6, 2.4, back), rot: 0, opacity: 1 });
          }
          if (once('pachin', 0.84)) {
            spawn({ kind: 'burst', life: 220, x: 1, y: 5, scale0: 0.35, scale1: 0.7 });
            letter('ぱちん', 28, -30, 10);
          }
          return { mouth: blow > 0.05 ? [0.32 * blow, 0] : q > 0.93 ? [0.5, 1] : null, head: null };
        }
        return { mouth: blow > 0.05 ? [0.32 * blow, 0] : q > 0.86 ? [0.4, 1] : null, head: null };
      }

      case 'selfie': {
        if (v === 'flash' || v === 'photobomb') {
          const flash = v === 'flash';
          const check = flash ? smoothstep(0.7, 0.76, q) : smoothstep(0.58, 0.68, q);
          const posing = q > 0.14 && q < (flash ? 0.4 : 0.56);
          // Flash: turned round the wrong way, the lens at its face.
          const x = lerp(flash ? 29 : 31, 0, check);
          const y = lerp(-19, 19, check);
          put('phone', x, y, lerp(flash ? -8 : 14, 0, check), 1.15);
          if (check < 0.5) {
            if (flash && q > 0.4) hands.push({ x: x + 1, y: y + 8 * size }, { x: -17, y: -4, wx: 1.6 * Math.sin(e / 55) * (q < 0.68 ? 1 : 0) });
            else hands.push({ x: x + 1, y: y + 8 * size }, { x: -28, y: -8, wx: posing ? 2.5 * Math.sin(e / 90) : 0 });
          } else hands.push({ x: -8 * size, y: y + 2 }, { x: 8 * size, y: y + 2 });
          if (once('flash', 0.4)) {
            this.host.ripple(now, 26, flash ? 90 : 72, flash ? 1 : 0.75, 420);
            spawn({ kind: 'glint', life: flash ? 520 : 380, x: flash ? 12 : 31, y: -18, scale0: 1, scale1: flash ? 4.4 : 2.6, spin: 120 });
            letter('パシャ', -34, -30, -10);
          }
          if (flash) {
            if (once('ow', 0.41)) letter('まぶしっ', 28, -36, 10);
            // Spots before its eyes.
            const spots = bell(q, 0.44, 0.48, 0.68, 0.72);
            if (spots > 0.05) {
              for (let i = 0; i < 3; i++) {
                const a = e / 380 + i * 2.1;
                held.push({ kind: 'glint', x: body.x + 16 * Math.cos(a) - 2, y: body.y - 4 + 9 * Math.sin(a * 1.3), scale: (0.9 + 0.3 * Math.sin(e / 120 + i)) * spots, rot: e / 6, opacity: 0.85 * spots });
              }
            }
            if (once('chika', 0.55)) letter('チカチカ', -36, -30, -10);
            if (once('white', 0.8)) {
              spawn({ kind: 'question', life: 1_000, x: 24, y: -30, vy: -3, scale0: 0.4, scale1: 0.5 });
              letter('まっしろ…', -34, -30, -8);
            }
            return { mouth: posing ? [0.45, 1] : q < 0.5 ? [0.5, 0] : q > 0.8 ? [0.16, 0] : null, head: null };
          }
          // The friend hops up behind it and onto its head, just in time for the shot.
          const hop = smoothstep(0.28, 0.37, q);
          const off = smoothstep(0.9, 0.97, q);
          if (q > 0.24 && q < 0.97) {
            const cx = lerp(lerp(52, -4, hop), -40, off);
            const cy = lerp(lerp(26, -23, hop), 26, off) - 18 * Math.sin(hop * Math.PI) * (1 - off) - 16 * Math.sin(off * Math.PI);
            const pose = bell(q, 0.37, 0.39, 0.42, 0.45);
            put('chick', cx, cy, -18 * pose + 8 * Math.sin(e / 200) * (q > 0.45 ? 1 : 0), 1.15, smoothstep(0.24, 0.27, q));
          }
          if (once('piyo', 0.39)) letter('ピヨッ', -34, -44, -10);
          if (once('huh', 0.75)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 420, x: 22, y: -30, scale0: 0.8, scale1: 1.1 });
            letter('えっ', 28, -30, 10);
          }
          if (once('haha', 0.87)) letter('あはは', 28, -32, 10);
          return { mouth: posing ? [0.45, 1] : q > 0.74 && q < 0.85 ? [0.4, 0] : q > 0.85 ? [0.55, 1] : null, head: null };
        }
        const blinked = v === 'blinked';
        const check = smoothstep(0.58, 0.68, q);
        const posing = q > 0.14 && q < 0.56;
        const x = lerp(31, 0, check);
        const y = lerp(-19, 19, check);
        put('phone', x, y, lerp(14, 0, check), 1.15);
        if (check < 0.5) hands.push({ x: x + 1, y: y + 8 * size }, { x: -28, y: -8, wx: posing ? 2.5 * Math.sin(e / 90) : 0 });
        else hands.push({ x: -8 * size, y: y + 2 }, { x: 8 * size, y: y + 2 });
        if (once('flash', 0.4)) {
          this.host.ripple(now, 26, 72, 0.75, 420);
          spawn({ kind: 'glint', life: 380, x: 31, y: -22, scale0: 1, scale1: 2.6, spin: 120 });
          letter('パシャ', -34, -30, -10);
        }
        if (blinked && once('acha', 0.76)) {
          sweat();
          letter('あちゃー', -34, -30, -10);
        }
        if (!blinked && once('nice', 0.78)) spawn({ kind: 'glint', life: 520, x: 24, y: -20, scale0: 0.6, scale1: 1.6, spin: 160 });
        return { mouth: posing ? [0.45, 1] : !blinked && q > 0.76 ? [0.4, 1] : null, head: null };
      }

      case 'balloon': {
        if (v === 'animal') {
          const sway = 7 * Math.sin(e / 520);
          const pull = smoothstep(0.22, 0.27, q);
          const fight = bell(q, 0.26, 0.28, 0.59, 0.62);
          if (q < 0.27) {
            put('balloon', lerp(28, 24, pull), lerp(6, 12, pull), sway * (1 - pull), 1.1 - 0.2 * pull);
            hands.push({ x: lerp(28, 24, pull), y: lerp(6, 12, pull) });
          }
          // A scuffle cloud of squeaking rubber, hands going at it inside.
          if (fight > 0.02) {
            for (let i = 0; i < 4; i++) {
              const a = e / 90 + i * 1.6;
              held.push({ kind: 'puff', x: body.x + 33 + 5 * Math.cos(a), y: body.y + 2 + 4 * Math.sin(a * 1.3), scale: (2.1 + 0.4 * Math.sin(e / 70 + i)) * fight * clamp(out, 0, 1), rot: 30 * i + e / 8, opacity: 1 });
            }
            hands.push({ x: 25 + 3 * Math.sin(e / 45), y: 4 + 3 * Math.cos(e / 38) }, { x: 41 + 3 * Math.cos(e / 41), y: 6 + 3 * Math.sin(e / 50) });
          }
          if (q >= 0.6) {
            // Ta-da: held up, and trotted along a little.
            const show = bell(q, 0.6, 0.62, 0.66, 0.7);
            const trot = smoothstep(0.7, 0.74, q);
            const dx = 31 + 3 * Math.sin(e / 260) * trot;
            const dy = 6 - 8 * show - 2 * Math.abs(Math.sin(e / 130)) * trot;
            put('balloonDog', dx, dy, -6 * Math.sin(e / 260) * trot, 1 + 0.18 * show);
            hands.push({ x: dx + 1, y: dy - 4 * size });
          }
          BALLOON_SQUEAKS.forEach((when, i) => {
            if (!once(`kyu${i}`, when)) return;
            letter(i % 2 ? 'キュッ' : 'キュキュッ', i % 2 ? -32 : 40, -30 + 4 * i, i % 2 ? -10 : 10);
          });
          if (once('ta', 0.61)) {
            for (const side of [-1, 1]) spawn({ kind: 'glint', life: 600, x: 26 + 16 * side, y: -22, scale0: 0.7, scale1: 1.7, spin: 180 });
            letter('ポンッ', -30, -34, -10);
          }
          if (once('wan', 0.76)) letter('ワン!', 40, -30, 10);
          if (emotes.love && once('heart', 0.8)) spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
          return { mouth: fight > 0.3 ? [0.16, 0] : q > 0.6 && q < 0.68 ? [0.55, 0] : q >= 0.68 ? [0.45, 1] : q < 0.22 ? [0.3, 1] : null, head: null };
        }
        if (v === 'deflate') {
          const sway = 7 * Math.sin(e / 520);
          const leak = smoothstep(0.27, 0.6, q);
          const jitter = bell(q, 0.27, 0.3, 0.56, 0.6);
          const limp = q >= 0.6;
          const toMouth = bell(q, 0.62, 0.66, 0.8, 0.84);
          const blow = bell(q, 0.66, 0.7, 0.76, 0.78);
          if (!limp) {
            // Shrinking and darting about as the air whistles out.
            put('balloon', 28, 6, sway * (1 - leak) + 12 * Math.sin(e / 45) * jitter, 1.1 * lerp(1, 0.55, leak), 1, 1 + 0.1 * Math.sin(e / 60) * jitter);
            hands.push({ x: 28, y: 6 });
          } else {
            // To blow it up again, its neck goes to its mouth and the skin hangs off to the side.
            const swell = 1 + 0.7 * blow - 0.7 * bell(q, 0.78, 0.79, 0.82, 0.84);
            if (toMouth < 0.5) {
              const x = lerp(32, 14, toMouth * 2);
              const y = lerp(10, 16, toMouth * 2);
              put('balloonLimp', x, y, -20, 1.2);
              hands.push({ x, y });
            } else {
              // Its neck at its mouth, the skin hanging off down to the right.
              put('balloonNeck', MOUTH.x + 2, MOUTH.y + 1, 200, 1.25 * swell);
              hands.push({ x: MOUTH.x + 5, y: MOUTH.y + 4 });
            }
          }
          if (q > 0.28 && q < 0.58 && every(240)) spawn({ kind: 'puff', life: 420, x: 30 + 4 * this.flip, y: -18, vx: 14 * this.flip, vy: 6, scale0: 0.4, scale1: 0.8 });
          if (once('pshu', 0.28)) letter('ぷしゅ〜〜', -40, -30, -10);
          if (once('ah', 0.42)) letter('あ…あ…', 34, -34, 10);
          if (once('again', 0.66)) letter('ふーっ!', -32, -30, -10);
          if (once('out', 0.79)) {
            spawn({ kind: 'puff', life: 520, x: 12, y: 14, vx: 20, vy: -4, scale0: 0.5, scale1: 1.1 });
            letter('ぷしゅ', 34, -26, 10);
          }
          if (once('gloom', 0.86) && emotes.manga) spawn({ kind: 'gloom', life: 1_500, x: -2, y: -36, scale0: 0.9, scale1: 1 });
          return { mouth: q < 0.26 ? [0.3, 1] : q < 0.6 ? [0.3, 0] : blow > 0.05 ? [0.12, 0] : q > 0.84 ? [0.14, 0] : null, head: null };
        }
        const popped = v === 'popped';
        const sway = 7 * Math.sin(e / 520);
        if (q < 0.78) {
          put('balloon', 28, 6, sway, 1.1);
          hands.push({ x: 28, y: 6 });
        } else if (!popped) {
          // Let go: up and away.
          const away = smoothstep(0.78, 1, q);
          put('balloon', 28 + 14 * away, 6 - 80 * away, sway + 12 * away, 1.1, 1 - smoothstep(0.7, 1, away));
          if (q < 0.94) hands.push({ x: 29, y: -17, wx: 5 * Math.sin(e / 80) });
        }
        if (once('end', 0.78)) {
          if (popped) {
            spawn({ kind: 'burst', life: 260, x: 28, y: -34, scale0: 0.9, scale1: 1.6 });
            this.host.ripple(now, 26, 56, 0.5, 400);
            letter('パン!', -32, -32, -10);
          } else {
            letter('あ〜', -30, -32, -8);
          }
        }
        return { mouth: q >= 0.78 && q < 0.94 ? [0.5, 0] : q > 0.2 && q < 0.74 ? [0.3, 1] : null, head: null };
      }

      case 'umbrella': {
        if (v === 'inside' || v === 'rainbow') {
          const inside = v === 'inside';
          const open = smoothstep(0.16, 0.24, q) * (inside ? 1 : 1 - smoothstep(0.56, 0.62, q));
          const flipped = inside && q >= 0.44;
          const cloudIn = smoothstep(0.02, 0.1, q);
          const cloudOut = smoothstep(inside ? 0.8 : 0.5, inside ? 0.94 : 0.64, q);
          const shake = 12 * Math.sin(e / 38) * bell(q, 0.42, 0.44, 0.5, 0.54);
          held.push({
            kind: 'cloud',
            x: lerp(-50, 0, cloudIn) + 70 * cloudOut,
            y: -58 + 2 * Math.sin(e / 500),
            scale: 1.25 * clamp(out, 0, 1),
            rot: 0,
            opacity: clamp(cloudIn * 2, 0, 1) * (1 - cloudOut),
          });
          // Tipped over its head to empty it: right onto itself.
          const tip = inside ? bell(q, 0.7, 0.73, 0.78, 0.82) : 0;
          const lower = inside ? smoothstep(0.84, 0.9, q) : smoothstep(0.56, 0.62, q);
          if (lower < 1) {
            put(flipped ? 'umbrellaInside' : 'umbrella', 21 + 4 * tip, 6 - 6 * tip, -22 + shake - 40 * tip + 50 * lower, 1, 1 - lower, flipped ? 1 : lerp(0.16, 1, open));
            hands.push({ x: 21, y: 7 });
          }
          const raining = inside ? q > 0.12 && q < 0.74 : q > 0.12 && q < 0.5;
          if (raining && every(110)) {
            const x = -22 + 46 * this.host.random();
            const sheltered = !flipped && open > 0.5 && x > -16 && x < 32;
            this.host.spawn({ ...FREE, kind: 'drop', born: now, life: sheltered ? 330 : 720, x, y: -48, vy: 62, scale0: 0.6, scale1: 0.6 });
          }
          if (once('open', 0.18)) letter('バサッ', -34, -30, -10);
          if (inside) {
            if (once('gust', 0.42)) {
              spawn({ kind: 'puff', life: 520, x: -30, y: -10, vx: 60, vy: -6, scale0: 0.8, scale1: 1.5 });
              letter('ひゅ〜', 30, -34, 10);
            }
            if (once('flip', 0.44)) letter('ボフッ', -34, -36, -10);
            if (once('fill', 0.6)) letter('たぷたぷ…', 32, -32, 8);
            if (once('dump', 0.73)) {
              for (let i = 0; i < 8; i++) {
                spawn({ kind: 'drop', life: 560, x: -14 + 4 * i, y: -30, vx: -20 + 6 * i, vy: 10, gravity: 160, scale0: 0.8, scale1: 0.6 });
              }
              this.host.ripple(now, 26, 54, 0.4, 360);
              letter('ザバーッ', -36, -34, -10);
            }
            if (q > 0.82 && every(380)) spawn({ kind: 'drop', life: 520, x: -16 + 32 * this.host.random(), y: 18, vy: 20, gravity: 60, scale0: 0.5, scale1: 0.4 });
            return { mouth: q > 0.06 && q < 0.2 ? [0.4, 0] : q > 0.42 && q < 0.52 ? [0.5, 0] : q > 0.8 ? [0.12, 0] : null, head: null };
          }
          if (once('stop', 0.52)) letter('あれ?', 30, -34, 10);
          // The rainbow, rising over it.
          const bow = smoothstep(0.6, 0.72, q);
          if (bow > 0.02) {
            held.push({ kind: 'rainbow', x: body.x, y: body.y - 36, scale: 1.35 * lerp(0.8, 1, bow) * clamp(out, 0, 1), rot: 0, opacity: bow });
            for (const side of [-1, 1]) {
              held.push({ kind: 'cloud', x: body.x + 43 * side, y: body.y - 34, scale: 0.75 * bow * clamp(out, 0, 1), rot: 0, opacity: bow });
            }
          }
          if (once('niji', 0.68)) {
            for (const side of [-1, 1]) spawn({ kind: 'glint', life: 700, x: 30 * side, y: -60, scale0: 0.7, scale1: 1.7, spin: 160 });
            letter('にじだ…!', -38, -30, -10);
          }
          if (q > 0.72 && every(500)) spawn({ kind: 'glint', life: 800, x: -40 + 80 * this.host.random(), y: -70 + 20 * this.host.random(), scale0: 0.4, scale1: 1, spin: 80 });
          return { mouth: q > 0.06 && q < 0.2 ? [0.4, 0] : q > 0.64 && q < 0.82 ? [0.45, 0] : q >= 0.82 ? [0.45, 1] : null, head: null };
        }
        const soaked = v === 'soaked';
        const blown = soaked ? smoothstep(0.4, 0.52, q) : 0;
        const open = smoothstep(0.16, 0.24, q) * (1 - (soaked ? 0 : smoothstep(0.76, 0.82, q)));
        const cloudIn = smoothstep(0.02, 0.1, q);
        const cloudOut = smoothstep(0.72, 0.9, q);
        const shake = bell(q, 0.8, 0.83, 0.9, 0.94);
        // The cloud is the weather's, not its own: it does not ride on the body.
        held.push({
          kind: 'cloud',
          x: lerp(-50, 0, cloudIn) + 70 * cloudOut,
          y: -58 + 2 * Math.sin(e / 500),
          scale: 1.25 * clamp(out, 0, 1),
          rot: 0,
          opacity: clamp(cloudIn * 2, 0, 1) * (1 - cloudOut),
        });
        if (blown < 1) {
          // A gust turns it over and takes it.
          put('umbrella', 21 + 70 * blown, 6 - 46 * blown, -22 + 12 * Math.sin(e / 38) * shake + 110 * blown, 1, 1 - smoothstep(0.6, 1, blown), lerp(0.16, 1, open));
          if (blown < 0.2) hands.push({ x: 21, y: 7 });
        }
        if (q > 0.12 && q < 0.72 && every(110)) {
          const x = -22 + 46 * this.host.random();
          // Under the canopy the rain stops short.
          const sheltered = blown < 0.3 && open > 0.5 && x > -16 && x < 32;
          this.host.spawn({ ...FREE, kind: 'drop', born: now, life: sheltered ? 330 : 720, x, y: -48, vy: 62, scale0: 0.6, scale1: 0.6 });
        }
        if (once('open', 0.18)) letter('バサッ', -34, -30, -10);
        if (soaked) {
          if (once('gust', 0.41)) {
            spawn({ kind: 'puff', life: 520, x: -30, y: -10, vx: 60, vy: -6, scale0: 0.8, scale1: 1.5 });
            letter('ひゅ〜', 30, -34, 10);
          }
          if (once('wet', 0.58)) letter('びしょ…', -34, -30, -10);
        }
        if (once('shake', 0.82)) {
          for (let i = 0; i < (soaked ? 6 : 4); i++) {
            spawn({ kind: 'drop', life: 420, x: soaked ? -15 + 6 * i : 12 + 6 * i, y: soaked ? -8 : -20, vx: -24 + 12 * i, vy: -16, gravity: 140, scale0: 0.6, scale1: 0.5 });
          }
        }
        return { mouth: (q > 0.06 && q < 0.2) || (soaked && q > 0.4 && q < 0.5) ? [0.4, 0] : null, head: null };
      }

      case 'dance': {
        if (v === 'spin') {
          const on = bell(q, 0.04, 0.1, 0.3, 0.34);
          const step = Math.sin((e / 840) * Math.PI * 2);
          const spin = bell(q, 0.32, 0.36, 0.56, 0.58);
          const dizzy = bell(q, 0.58, 0.6, 0.8, 0.82);
          if (spin > 0.3) {
            // Arms out, swinging round with it.
            const facing = Math.cos(spinTurns(q) * Math.PI * 2);
            hands.push({ x: -30 * facing, y: -6 }, { x: 30 * facing, y: -6 });
          } else if (dizzy > 0.3) {
            hands.push({ x: -30, y: 2 + 4 * Math.sin(e / 190) }, { x: 30, y: 2 - 4 * Math.sin(e / 190) });
          } else if (q < 0.34) hands.push({ x: -28, y: -4 - 14 * step * on }, { x: 28, y: -4 + 14 * step * on });
          if (emotes.music && on > 0.5 && every(560)) {
            spawn({ kind: 'note', life: 1_100, x: 26 * this.flip, y: -24, vx: 8 * this.flip, vy: -13, wobble: 3, wobbleRate: 5, scale0: 1.2, scale1: 1.8, rot0: 12 * this.flip });
          }
          if (spin > 0.4 && every(90)) {
            spawn({ kind: 'streak', life: 260, x: 30 * this.flip, y: -10 + 20 * this.host.random(), vx: -50 * this.flip, scale0: 1, scale1: 0.4, rot0: 90 });
          }
          if (once('run', 0.1)) letter('ルンルン', -36, -32, -10);
          if (once('kuru', 0.38)) letter('くるくる〜', 30, -36, 10);
          // Stars round its head while the room spins.
          if (dizzy > 0.05) {
            for (let i = 0; i < 3; i++) {
              const a = e / 220 + (i * Math.PI * 2) / 3;
              held.push({ kind: 'spark', x: body.x + 22 * Math.cos(a), y: body.y - 30 + 5 * Math.sin(a), scale: 1.2 * dizzy, rot: e / 4, opacity: dizzy });
            }
          }
          if (once('fura', 0.64)) letter('ふらふら〜', -36, -30, -10);
          if (once('pette', 0.81)) {
            for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 12 * side, y: 25, vx: 16 * side, vy: -6, scale0: 1, scale1: 1.6 });
            letter('ぺたん', 30, -28, 10);
          }
          return { mouth: on > 0.3 ? [0.3 + 0.15 * Math.abs(step), 1] : spin > 0.3 ? [0.5, 1] : dizzy > 0.3 ? [0.22 + 0.06 * Math.sin(e / 120), 0] : q > 0.86 ? [0.45, 1] : null, head: null };
        }
        const tripped = v === 'tripped';
        const on = tripped ? bell(q, 0.04, 0.1, 0.66, 0.7) : bell(q, 0.04, 0.1, 0.82, 0.86);
        const step = Math.sin((e / 840) * Math.PI * 2);
        const finish = tripped ? 0 : smoothstep(0.86, 0.9, q);
        if (finish > 0.3) hands.push({ x: -27, y: -18 }, { x: 27, y: -18 });
        else if (q < 0.9) hands.push({ x: -28, y: -4 - 14 * step * on }, { x: 28, y: -4 + 14 * step * on });
        if (emotes.music && on > 0.5 && every(560)) {
          spawn({ kind: 'note', life: 1_100, x: 26 * this.flip, y: -24, vx: 8 * this.flip, vy: -13, wobble: 3, wobbleRate: 5, scale0: 1.2, scale1: 1.8, rot0: 12 * this.flip });
        }
        if (once('run', 0.1)) letter('ルンルン', -36, -32, -10);
        if (tripped) {
          if (once('oto', 0.69)) {
            for (const side of [-1, 1]) spawn({ kind: 'puff', life: 480, x: 10 * side, y: 24, vx: 18 * side, vy: -6, scale0: 0.6, scale1: 1.2 });
            letter('おっと', 30, -30, 10);
          }
          if (once('phew', 0.86)) sweat();
          const yelp = bell(q, 0.68, 0.7, 0.78, 0.84);
          return { mouth: yelp > 0.05 ? [0.6 * yelp, 0] : on > 0.3 ? [0.3 + 0.15 * Math.abs(step), 1] : null, head: null };
        }
        if (once('jan', 0.87)) {
          for (const side of [-1, 1]) spawn({ kind: 'glint', life: 560, x: 30 * side, y: -28, scale0: 0.7, scale1: 1.7, spin: 180 });
          letter('じゃん', 28, -38, 10);
        }
        return { mouth: [0.3 + 0.15 * Math.abs(step) * on + 0.2 * finish, 1], head: null };
      }

      case 'hiccup': {
        if (v === 'jump') {
          for (const [name, when] of [['hic0', 0.12], ['hic1', 0.28]] as const) {
            if (!once(name, when)) continue;
            spawn({ kind: 'bubble', life: 900, x: MOUTH.x + 3, y: MOUTH.y - 2, vx: 6, vy: -16, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.5 });
            letter(when < 0.2 ? 'ひっく' : 'ひっ', when < 0.2 ? 28 : -32, -30, when < 0.2 ? 10 : -10);
          }
          if (q > 0.38 && q < 0.52) hands.push({ x: 2, y: 12 });
          if (once('big', 0.52)) {
            spawn({ kind: 'bubble', life: 1_100, x: MOUTH.x + 3, y: MOUTH.y - 2, vx: 8, vy: -20, wobble: 3, wobbleRate: 4, scale0: 1.2, scale1: 2.6 });
            for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 10 * side, y: 25, vx: 20 * side, vy: -4, scale0: 1, scale1: 1.8 });
            this.host.ripple(now, 26, 70, 0.7, 460);
            letter('ヒック!!', 26, -40, 12);
          }
          // Up in the air, arms flung wide.
          const up = hiccupHeight(q);
          if (up > 6) hands.push({ x: -31, y: -16 }, { x: 31, y: -16 });
          if (once('land', 0.665)) {
            for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 12 * side, y: 25, vx: 18 * side, vy: -6, scale0: 1, scale1: 1.7 });
            letter('ドスン', -34, -26, -10);
          }
          if (once('wait', 0.76)) letter('……', 28, -30, 0);
          if (once('cured', 0.87)) {
            spawn({ kind: 'glint', life: 560, x: 24, y: -22, scale0: 0.7, scale1: 1.6, spin: 160 });
            letter('とまった!', -36, -32, -10);
          }
          const hic = Math.max(bell(q, 0.1, 0.12, 0.14, 0.2), bell(q, 0.26, 0.28, 0.3, 0.36), bell(q, 0.52, 0.53, 0.56, 0.6));
          return { mouth: hic > 0.05 ? [0.6 * hic, 0] : q > 0.72 && q < 0.86 ? [0.1, 0] : q >= 0.86 ? [0.45, 1] : null, head: null };
        }
        const again = v === 'again';
        const hics: readonly number[] = again ? [0.12, 0.3, 0.48, 0.94] : [0.12, 0.3, 0.48];
        hics.forEach((when, index) => {
          if (!once(`hic${index}`, when)) return;
          spawn({ kind: 'bubble', life: 900, x: MOUTH.x + 3, y: MOUTH.y - 2, vx: 6, vy: -16, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.5 });
          letter(index === 1 ? 'ひっ' : 'ひっく', index % 2 ? -32 : 28, -30, index % 2 ? -10 : 10);
        });
        const hic = Math.max(...hics.map((when) => bell(q, when - 0.02, when, when + 0.02, when + 0.06)));
        // Holding its breath, a hand over its mouth.
        if (q > 0.6 && q < 0.84) hands.push({ x: 2, y: 12 });
        if (once('phew', 0.85)) {
          for (const side of [-1, 1]) {
            spawn({ kind: 'puff', life: 560, x: MOUTH.x + 6 * side, y: MOUTH.y, vx: 18 * side, vy: -6, scale0: 0.7, scale1: 1.4 });
          }
        }
        return { mouth: hic > 0.05 ? [0.6 * hic, 0] : q >= 0.85 && q < 0.92 ? [0.45, 0.4] : null, head: null };
      }

      case 'meditate': {
        if (v === 'fly') {
          const calm = bell(q, 0.06, 0.2, 0.5, 0.53);
          const fly = gnatAt(q, e);
          if (fly.opacity > 0.02) {
            held.push({ kind: 'gnat', x: body.x * fly.ride + fly.x, y: body.y * fly.ride + fly.y, scale: 2.2 * clamp(out, 0, 1), sx: 0.3 + 0.7 * Math.abs(Math.sin(e / 18)), rot: 10 * Math.sin(e / 70), opacity: fly.opacity });
          }
          if (calm > 0.3 && q < 0.52) hands.push({ x: -30, y: 10 }, { x: 30, y: 10 });
          else if (q >= 0.52 && q < 0.58) hands.push({ x: -3, y: -30 }, { x: 3, y: -30 });
          else if (q >= 0.58 && q < 0.84) {
            // Swiping at it, left, right.
            const side = Math.sin(e / 120);
            hands.push({ x: 26 * side, y: -18 + 8 * Math.cos(e / 120) }, { x: -29, y: 8 });
          } else if (q > 0.93) hands.push({ x: -30, y: 10 }, { x: 30, y: 10 });
          if (once('breath', 0.16)) letter('すぅー', 28, -38, 8);
          if (q > 0.22 && q < 0.82 && every(700)) letter('ブーン', 34 * this.flip, -40, 8 * this.flip);
          if (once('twitch', 0.42)) {
            if (emotes.manga) spawn({ kind: 'anger', life: 1_400, x: -20, y: -24, scale0: 0.6, scale1: 1 });
          }
          if (once('swat', 0.53)) {
            spawn({ kind: 'burst', life: 200, x: 0, y: -32, scale0: 0.4, scale1: 0.8 });
            letter('パチン!', -34, -36, -10);
          }
          if (once('miss', 0.57)) letter('…', 28, -30, 0);
          if (once('ugh', 0.88)) {
            sweat();
            letter('はぁ…', -32, -28, -8);
          }
          const yell = bell(q, 0.52, 0.53, 0.58, 0.62);
          return { mouth: yell > 0.05 ? [0.5 * yell, 0] : q > 0.58 && q < 0.84 ? [0.2, 0] : q > 0.84 && q < 0.93 ? [0.28, 0] : null, head: null };
        }
        if (v === 'levitate') {
          const calm = bell(q, 0.06, 0.2, 0.9, 0.97);
          const rise = levitation(q);
          if (calm > 0.3) hands.push({ x: -30, y: 10 }, { x: 30, y: 10 });
          if (rise > 9 && every(140)) {
            // Sparks streaming down from under it as it rises.
            spawn({ kind: 'spark', life: 520, x: -16 + 32 * this.host.random(), y: 26, vy: 30, scale0: 0.6, scale1: 0.2, spin: 160 });
          }
          if (calm > 0.6 && every(900)) this.host.ripple(now, 30, 70, 0.4, 1_200);
          if (once('breath', 0.16)) letter('すぅー', 28, -38, 8);
          if (once('gogo', 0.34)) letter('ゴゴゴ…', -38, -30, -10);
          if (once('oh', 0.61)) {
            sweat();
            letter('たかっ', 30, -30, 10);
          }
          if (once('land', 0.88)) for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 12 * side, y: 25, vx: 14 * side, vy: -4, scale0: 0.8, scale1: 1.4 });
          if (once('fufu', 0.92)) {
            spawn({ kind: 'glint', life: 560, x: 24, y: -20, scale0: 0.7, scale1: 1.6, spin: 160 });
            letter('ふふん', -32, -30, -8);
          }
          return { mouth: bell(q, 0.6, 0.62, 0.68, 0.7) > 0.1 ? [0.4, 0] : q > 0.92 ? [0.3, 1] : null, head: null };
        }
        const dozing = v === 'asleep';
        const calm = dozing ? bell(q, 0.06, 0.2, 0.5, 0.7) : bell(q, 0.06, 0.2, 0.86, 0.95);
        if (calm > 0.3) hands.push({ x: -30, y: 10 }, { x: 30, y: 10 });
        if (calm > 0.6 && every(1_700)) {
          this.host.ripple(now, 30, 64, 0.4, 1_500);
          spawn({ kind: 'glint', life: 900, x: 24 * this.flip, y: -30, vy: -6, scale0: 0.5, scale1: 1.3, spin: 60 });
        }
        if (once('breath', 0.16)) letter('すぅー', 28, -38, 8);
        if (dozing) {
          if (emotes.sleep) {
            for (const [name, when] of [['z1', 0.6], ['z2', 0.7], ['z3', 0.8]] as const) {
              if (once(name, when)) spawn({ kind: 'z', life: 1_200, x: 20, y: -20, vx: 6, vy: -11, wobble: 2, wobbleRate: 3, scale0: 0.7, scale1: 1.4 });
            }
          }
          if (once('ha', 0.9)) letter('はっ', 26, -36, 10);
        }
        return NOTHING;
      }

      case 'workout': {
        if (v === 'heavy') {
          // On the floor in front of it, and there it stays: it only ever trembles.
          const strain = bell(q, 0.2, 0.24, 0.5, 0.52);
          const heave = bell(q, 0.52, 0.54, 0.58, 0.585);
          const tremble = 0.4 * Math.sin(e / 25) * (strain + heave);
          put('dumbbell', tremble, 23 - 1.5 * heave, 0, 1.05);
          if (q > 0.18 && q < 0.585) hands.push({ x: -14, y: 23 - 1.5 * heave, wx: 0.6 * Math.sin(e / 28) * strain }, { x: 14, y: 23 - 1.5 * heave, wx: -0.6 * Math.sin(e / 28) * strain });
          else if (q > 0.585 && q < 0.66) hands.push({ x: -32, y: -18 }, { x: 32, y: -18 });
          else if (q > 0.7 && q < 0.82) hands.push({ x: 12, y: 15 + 2.5 * Math.max(0, Math.sin(e / 70)) });
          if (once('yosh', 0.1)) letter('よしっ', 28, -34, 10);
          if (once('gunu', 0.3)) letter('ぐぬぬ…', -36, -30, -10);
          if (q > 0.3 && q < 0.52 && every(300)) sweat();
          if (once('fun', 0.53)) letter('ふんっ!!', 28, -38, 12);
          if (once('slip', 0.59)) {
            for (const side of [-1, 1]) spawn({ kind: 'puff', life: 420, x: 14 * side, y: 20, vx: 18 * side, vy: -10, scale0: 0.5, scale1: 1 });
            letter('すぽっ', -34, -32, -10);
          }
          if (once('thud', 0.63)) for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 12 * side, y: 25, vx: 16 * side, vy: -6, scale0: 1, scale1: 1.6 });
          if (once('tsun', 0.72)) letter('ツンツン', 32, -24, 10);
          if (once('mou', 0.88)) letter('もういい…', -36, -30, -8);
          const grit = bell(q, 0.2, 0.24, 0.585, 0.6);
          return { mouth: grit > 0.05 ? [0.16, 0] : bell(q, 0.585, 0.59, 0.62, 0.66) > 0.1 ? [0.5, 0] : q > 0.86 ? [0.1, 0] : null, head: null };
        }
        const wiped = v === 'wiped';
        const count = wiped ? 3 : 4;
        const reps = bell(q, 0.08, 0.1, 0.1 + count * 0.175, 0.12 + count * 0.175);
        const phase = clamp((q - 0.1) / 0.7, 0, 0.999) * 4;
        const down = Math.sin(Math.PI * (phase % 1)) * reps;
        for (let i = 0; i < count; i++) {
          if (!once(`rep${i}`, 0.1 + (i + 0.5) * 0.175)) continue;
          letter(String(i + 1), i % 2 ? -30 : 28, -32, 0);
          if (i >= 2) sweat();
        }
        if (wiped) {
          const flat = smoothstep(0.64, 0.72, q);
          if (flat > 0.3) hands.push({ x: -29, y: 17 }, { x: 29, y: 17 });
          else hands.push({ x: -24, y: 6 - 14 * down }, { x: 24, y: 6 - 14 * down });
          if (once('pant', 0.76)) letter('ぜぇぜぇ', 28, -22, 8);
          if (flat > 0.8 && every(620)) sweat();
          return { mouth: flat > 0.3 ? [0.3 + 0.2 * Math.abs(Math.sin(e / 160)), 0] : down > 0.6 ? [0.3, 0] : null, head: null };
        }
        const flex = smoothstep(0.84, 0.9, q);
        if (flex > 0.3) hands.push({ x: -27, y: -15 }, { x: 27, y: -15 });
        else hands.push({ x: -24, y: 6 - 14 * down }, { x: 24, y: 6 - 14 * down });
        if (once('flex', 0.86)) spawn({ kind: 'glint', life: 520, x: 30, y: -24, scale0: 0.7, scale1: 1.7, spin: 180 });
        return { mouth: flex > 0.3 ? [0.5, 1] : down > 0.6 ? [0.3, 0] : null, head: null };
      }

      case 'butterfly': {
        if (v === 'sneeze') {
          const fly = butterflyAt(q, e, v);
          const landed = q > 0.32 && q < 0.58;
          const near = bell(q, 0.24, 0.32, 0.56, 0.58);
          const flap = landed ? 0.55 + 0.45 * Math.abs(Math.sin(e / 300)) : 0.2 + 0.8 * Math.abs(Math.sin(e / 62));
          if (fly.opacity > 0.02) {
            held.push({ kind: 'butterfly', x: fly.x + body.x * near, y: fly.y + body.y * near, scale: lerp(1.25, 0.75, near) * size, sx: flap, rot: fly.rot, opacity: fly.opacity });
          }
          if (once('ha', 0.42)) letter('は…', 26, -32, 8);
          if (once('ha2', 0.5)) letter('はっ…', -32, -32, -8);
          if (once('achoo', 0.58)) {
            this.host.ripple(now, 28, 58, 0.6, 480);
            for (const side of [-1, 1]) spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * side, y: MOUTH.y + 2, vx: 26 * side, vy: 6, scale0: 0.7, scale1: 1.4 });
            letter('くしゅん!', 22, -36, 12);
          }
          if (once('sorry', 0.74)) {
            sweat();
            letter('ごめん…', -34, -30, -8);
          }
          if (q > 0.7 && q < 0.94) hands.push({ x: -29, y: -16, wx: 4 * Math.sin(e / 80) });
          const sneezed = bell(q, 0.575, 0.58, 0.62, 0.66);
          const gasp = Math.max(bell(q, 0.42, 0.46, 0.48, 0.5), bell(q, 0.5, 0.54, 0.57, 0.58));
          return { mouth: sneezed > 0.05 ? [0.95 * sneezed, 0.2] : gasp > 0.05 ? [0.45 * gasp, 0] : null, head: null };
        }
        if (v === 'friends') {
          const two = butterflyPair(q, e);
          const flapA = two.restA ? 0.55 + 0.45 * Math.abs(Math.sin(e / 420)) : 0.2 + 0.8 * Math.abs(Math.sin(e / 62));
          const flapB = 0.2 + 0.8 * Math.abs(Math.sin(e / 58 + 1));
          if (two.a.opacity > 0.02) held.push({ kind: 'butterfly', x: two.a.x + body.x * two.ride, y: two.a.y + body.y * two.ride, scale: 1.25 * size, sx: flapA, rot: two.a.rot, opacity: two.a.opacity });
          if (two.b.opacity > 0.02) held.push({ kind: 'butterfly', x: two.b.x, y: two.b.y, scale: 1 * size, sx: flapB, rot: two.b.rot, opacity: two.b.opacity });
          if (emotes.love && once('heart', 0.4)) spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
          if (once('friend', 0.42)) letter('あ、おともだち', -40, -30, -10);
          if (once('hira', 0.56)) letter('ひらひら〜', 30, -40, 10);
          if (emotes.love && q > 0.52 && q < 0.82 && every(700)) spawn({ kind: 'heart', life: 1_100, x: two.a.x, y: two.a.y, vy: -10, scale0: 0.4, scale1: 0.8 });
          if (q > 0.84 && q < 0.97) hands.push({ x: -29, y: -16, wx: 5 * Math.sin(e / 80) });
          return { mouth: q > 0.3 && q < 0.48 ? [0.22, 0] : q > 0.5 ? [0.4, 1] : null, head: null };
        }
        const shy = v === 'shy';
        const fly = butterflyAt(q, e, v);
        const leaves = shy ? 0.44 : 0.72;
        const landed = q > 0.32 && q < leaves - 0.02;
        // On its head it moves with its head.
        const near = bell(q, 0.24, 0.32, leaves - 0.02, leaves + 0.04);
        const flap = landed ? 0.55 + 0.45 * Math.abs(Math.sin(e / 420)) : 0.2 + 0.8 * Math.abs(Math.sin(e / 62));
        if (fly.opacity > 0.02) {
          held.push({ kind: 'butterfly', x: fly.x + body.x * near, y: fly.y + body.y * near, scale: 1.25 * size, sx: flap, rot: fly.rot, opacity: fly.opacity });
        }
        if (shy) {
          if (once('ah', 0.46)) letter('あ…', 28, -32, 8);
          return { mouth: landed ? [0.22, 0] : q > 0.46 && q < 0.6 ? [0.3, 0] : null, head: null };
        }
        if (emotes.love && once('heart', 0.42)) {
          spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
        }
        if (q > 0.76 && q < 0.95) hands.push({ x: -29, y: -16, wx: 5 * Math.sin(e / 80) });
        return { mouth: landed ? [0.22, 0] : q > 0.76 ? [0.4, 1] : null, head: null };
      }

      case 'plant': {
        if (v === 'giant') {
          const pour = bell(q, 0.18, 0.26, 0.54, 0.6);
          // Shooting up out of the pot, in jerks, with a shake at each.
          const grow = smoothstep(0.64, 0.8, q);
          const jerk = 0.08 * Math.max(0, Math.sin(q * 140)) * bell(q, 0.64, 0.66, 0.78, 0.8);
          const shake = 2 * Math.sin(e / 30) * bell(q, 0.62, 0.64, 0.78, 0.82);
          if (grow > 0.01) put('beanstalk', 30 + shake, 13, shake, (0.15 + 0.85 * grow + jerk) * 1.05);
          put('pot', 30 + shake, 16, 0, 1.05);
          const canOut = bell(q, 0.08, 0.14, 0.56, 0.62);
          if (canOut > 0.05) {
            const cx = lerp(6, 10, pour);
            const cy = lerp(8, -6, pour);
            put('can', cx, cy, 34 * pour, 0.95 * canOut);
            hands.push({ x: cx - 12 * size, y: cy + 1 });
            if (pour > 0.7 && every(130)) spawn({ kind: 'drop', life: 330, x: cx + 17, y: cy + 8, vx: 4, vy: 44, scale0: 0.5, scale1: 0.5 });
          }
          if (once('rumble', 0.62)) letter('ゴゴゴ…', -36, -28, -10);
          if (once('nyoki', 0.68)) {
            for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 30 + 10 * side, y: 22, vx: 16 * side, vy: -6, scale0: 1, scale1: 1.6 });
            letter('ニョキニョキ', 42, -20, 10);
          }
          if (once('don', 0.81)) {
            for (const side of [-1, 1]) spawn({ kind: 'glint', life: 600, x: 30 + 16 * side, y: -66, scale0: 0.8, scale1: 2, spin: 160 });
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -20, y: -30, scale0: 0.8, scale1: 1.1 });
            letter('ドーン!', -38, -36, -10);
          }
          if (once('haha', 0.9)) letter('あはは…', -34, -26, -8);
          if (q > 0.84 && q < 0.95) hands.push({ x: -28, y: -10 });
          return { mouth: q > 0.64 && q < 0.88 ? [0.5 + 0.2 * bell(q, 0.8, 0.82, 0.86, 0.9), 0] : q >= 0.88 ? [0.45, 1] : null, head: null };
        }
        const wilts = v === 'wilts';
        const pour = wilts ? bell(q, 0.18, 0.26, 0.66, 0.72) : bell(q, 0.18, 0.26, 0.54, 0.6);
        const turn = wilts ? 0.74 : 0.64;
        const turned = q >= turn;
        put(turned ? (wilts ? 'potWilt' : 'potBloom') : 'pot', 30, 16, 0, 1.05 + (turned && !wilts ? 0.14 * bell(q, turn, turn + 0.02, turn + 0.04, turn + 0.1) : 0));
        const canOut = bell(q, 0.08, 0.14, turn - 0.04, turn + 0.04);
        if (canOut > 0.05) {
          const cx = lerp(6, 10, pour);
          const cy = lerp(8, -6, pour);
          put('can', cx, cy, 34 * pour, 0.95 * canOut);
          hands.push({ x: cx - 12 * size, y: cy + 1 });
          if (pour > 0.7 && every(130)) spawn({ kind: 'drop', life: 330, x: cx + 17, y: cy + 8, vx: 4, vy: 44, scale0: 0.5, scale1: 0.5 });
          // Too much: it runs over the sides.
          if (wilts && q > 0.52 && this.flip > 0 && pour > 0.7) {
            if (once(`spill${Math.floor(q * 40)}`, q)) spawn({ kind: 'drop', life: 380, x: 24 + 12 * this.host.random(), y: 18, vx: -6 + 12 * this.host.random(), vy: 10, scale0: 0.5, scale1: 0.4 });
          }
        } else if (q > turn + 0.08 && q < 0.95) {
          hands.push({ x: 22, y: 12 });
        }
        if (once('turn', turn)) {
          if (wilts) {
            sweat();
            letter('しおしお…', -34, -30, -10);
          } else {
            spawn({ kind: 'glint', life: 560, x: 31, y: -12, scale0: 0.7, scale1: 1.8, spin: 160 });
            if (emotes.love) spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
            letter('ぽんっ', -32, -30, -10);
          }
        }
        return { mouth: q > turn && q < turn + 0.1 ? [0.5, 0] : !wilts && q >= turn + 0.1 ? [0.4, 1] : null, head: null };
      }

      case 'stargaze': {
        if (v === 'shower' || v === 'ufo') {
          const looking = bell(q, 0.06, 0.16, 0.94, 0.99);
          held.push({ kind: 'moon', x: -38, y: -58 + 1.5 * Math.sin(e / 900), scale: 1.1 * clamp(out, 0, 1), rot: -14, opacity: looking });
          if (looking > 0.5 && every(620)) {
            this.host.spawn({ ...FREE, kind: 'glint', born: now, life: 900, x: -50 + 100 * this.host.random(), y: -74 + 30 * this.host.random(), scale0: 0.4, scale1: 0.9, spin: 40 });
          }
          if (v === 'shower') {
            // Shooting stars, one after another, faster than wishes.
            const star = meteorAt(q);
            if (star.on > 0) {
              held.push({ kind: 'glint', x: star.x, y: star.y, scale: 1.4, rot: e / 3, opacity: star.on });
              if (every(40)) this.host.spawn({ ...FREE, kind: 'spark', born: now, life: 300, x: star.x - 3, y: star.y - 1, scale0: 0.6, scale1: 0.15 });
            }
            const second = meteorAt(q - 0.035);
            if (q > 0.5 && second.on > 0) held.push({ kind: 'glint', x: second.x - 20, y: second.y + 10, scale: 1.1, rot: -e / 3, opacity: second.on });
            if (once('wa', 0.32)) letter('わっ', 28, -30, 10);
            if (q > 0.42 && q < 0.78) hands.push({ x: -4, y: 13 }, { x: 4, y: 13 });
            for (const [name, when, text] of SHOWER_WISHES) {
              if (once(name, when)) letter(text, when < 0.6 ? -36 : 30, -30 + 4 * Math.sin(when * 40), when < 0.6 ? -10 : 10);
            }
            if (once('wow', 0.84)) {
              for (const side of [-1, 1]) spawn({ kind: 'glint', life: 700, x: 22 * side, y: -26, scale0: 0.7, scale1: 1.6, spin: 160 });
              letter('すごい…', -32, -30, -8);
            }
            return { mouth: q > 0.3 && q < 0.42 ? [0.45, 0] : q > 0.42 && q < 0.8 ? [(0.18 + 0.14 * Math.abs(Math.sin(e / 110))), 0.2] : q > 0.82 ? [0.4, 0.6] : null, head: null };
          }
          const craft = saucerAt(q, e);
          if (craft.scale > 0.02) {
            const beam = bell(q, 0.56, 0.58, 0.7, 0.72);
            if (beam > 0.02) held.push({ kind: 'beam', x: body.x + craft.x, y: craft.y + 4, scale: (craft.y > -60 ? 1.05 : 0.8) * clamp(out, 0, 1), sx: 1 + 0.08 * Math.sin(e / 40), rot: 0, opacity: beam * (0.75 + 0.25 * Math.sin(e / 50)) });
            held.push({ kind: 'saucer', x: body.x + craft.x, y: craft.y, scale: craft.scale * clamp(out, 0, 1), rot: craft.rot, opacity: craft.opacity });
          }
          if (once('hm', 0.36)) letter('ん?', 30, -34, 10);
          if (once('whoa', 0.5)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
            letter('ええっ!?', -36, -30, -10);
          }
          if (once('beam', 0.58)) letter('ピロピロ〜', 34, -12, 10);
          if (q > 0.58 && q < 0.7 && every(160)) spawn({ kind: 'spark', life: 500, x: -14 + 28 * this.host.random(), y: 20, vy: -40, scale0: 0.5, scale1: 0.2, spin: 120 });
          if (q > 0.6 && q < 0.7) hands.push({ x: -31, y: -10, wy: 2 * Math.sin(e / 60) }, { x: 31, y: -10, wy: -2 * Math.sin(e / 60) });
          if (q > 0.74 && q < 0.88) hands.push({ x: 29, y: -17, wx: 5 * Math.sin(e / 80) });
          if (once('hi', 0.76)) letter('…やあ', 32, -30, 10);
          if (once('zoom', 0.88)) {
            spawn({ kind: 'puff', life: 520, x: craft.x, y: craft.y, vx: -40, vy: -20, scale0: 0.6, scale1: 1.2 });
            letter('ヒュン', -34, -40, -10);
          }
          const gape = Math.max(bell(q, 0.48, 0.5, 0.56, 0.58), bell(q, 0.56, 0.6, 0.7, 0.72));
          return { mouth: gape > 0.05 ? [0.6 * gape, 0] : q > 0.74 && q < 0.88 ? [0.3, 1] : null, head: null };
        }
        const looking = bell(q, 0.06, 0.16, 0.9, 0.97);
        // A moon, and stars coming out.
        held.push({ kind: 'moon', x: -38, y: -58 + 1.5 * Math.sin(e / 900), scale: 1.1 * clamp(out, 0, 1), rot: -14, opacity: looking });
        if (looking > 0.5 && every(620)) {
          this.host.spawn({ ...FREE, kind: 'glint', born: now, life: 900, x: -50 + 100 * this.host.random(), y: -74 + 30 * this.host.random(), scale0: 0.4, scale1: 0.9, spin: 40 });
        }
        // The shooting star.
        const pass = clamp((q - 0.48) / 0.1, 0, 1);
        if (q > 0.48 && q < 0.58) {
          held.push({ kind: 'glint', x: lerp(-64, 62, pass), y: lerp(-76, -52, pass), scale: 1.5, rot: e / 3, opacity: 1 });
          this.host.spawn({ ...FREE, kind: 'spark', born: now, life: 320, x: lerp(-64, 62, pass) - 4, y: lerp(-76, -52, pass) - 1, scale0: 0.7, scale1: 0.2 });
        }
        if (v === 'missed') {
          const yawn = bell(q, 0.44, 0.48, 0.58, 0.62);
          if (once('huh', 0.64)) letter('あれ?', 28, -32, 8);
          return { mouth: yawn > 0.05 ? [0.85 * yawn, 0] : null, head: null };
        }
        // Hands together: a wish.
        if (q > 0.66 && q < 0.92) hands.push({ x: -4, y: 13 }, { x: 4, y: 13 });
        if (once('wish', 0.68)) letter('おねがい…', 28, -30, 8);
        if (once('granted', 0.9)) spawn({ kind: 'glint', life: 560, x: 0, y: -34, scale0: 0.7, scale1: 1.8, spin: 160 });
        return { mouth: q > 0.5 && q < 0.64 ? [0.4, 0] : null, head: null };
      }

      case 'squeeze': {
        if (v === 'slime') {
          const working = bell(q, 0.08, 0.14, 0.36, 0.38);
          const grip = Math.max(0, Math.sin(e / 260)) * working;
          const shake = bell(q, 0.6, 0.62, 0.78, 0.8);
          const swing = 8 * Math.sin(e / 45) * shake;
          const flung = smoothstep(0.8, 0.86, q);
          if (q < 0.38) {
            put('gum', 22, 11, 0, 1.7 * (1 - 0.22 * grip), 1, 1 + 0.5 * grip);
            hands.push({ x: 24, y: 13, wx: -2 * grip });
          } else {
            // Gone to goo on its hand: it hangs, it stretches, it will not let go, then it does.
            const hx = 24 + swing * (1 - flung);
            const hy = 13 - 2 * Math.abs(swing) / 8;
            const stretch = 1 + 0.25 * Math.sin(e / 160) * (1 - flung);
            const sx = lerp(hx, 46, flung);
            const sy = lerp(hy + 6 * stretch, 25, flung * flung) - 14 * Math.sin(flung * Math.PI);
            put('slime', sx, sy, swing * 2 * (1 - flung), 1.6 * (flung < 1 ? 1 : 0.8), 1 - smoothstep(0.94, 0.99, q), 1 / stretch);
            if (q < 0.92) hands.push({ x: hx, y: hy, wx: 0 });
          }
          if (once('gyu', 0.16)) letter('ぎゅっ', 30, -30, 10);
          if (once('guni', 0.38)) {
            spawn({ kind: 'burst', life: 200, x: 22, y: 11, scale0: 0.4, scale1: 0.7 });
            letter('ぐにゅっ', -34, -30, -10);
          }
          if (q > 0.44 && q < 0.6 && every(420)) spawn({ kind: 'drop', life: 520, x: 24, y: 22, vy: 14, gravity: 40, scale0: 0.5, scale1: 0.4 });
          if (once('eww', 0.5)) letter('うぇ…', 28, -32, 10);
          if (once('bun', 0.62)) letter('ブンブン', -36, -30, -10);
          if (once('becha', 0.86)) {
            for (const side of [-1, 1]) spawn({ kind: 'drop', life: 420, x: 46 + 4 * side, y: 24, vx: 16 * side, vy: -12, gravity: 120, scale0: 0.5, scale1: 0.4 });
            letter('べちゃ', 40, -14, 10);
          }
          const ugh = smoothstep(0.44, 0.5, q);
          return { mouth: bell(q, 0.38, 0.39, 0.44, 0.48) > 0.1 ? [0.45, 0] : ugh > 0.3 && q < 0.95 ? [0.22 + 0.05 * Math.sin(e / 70), 0] : grip > 0.5 ? [0.2, 0] : null, head: null };
        }
        const burst = v === 'burst';
        const until = burst ? 0.7 : 0.72;
        const working = bell(q, 0.08, 0.14, until - 0.02, until);
        const grip = Math.max(0, Math.sin(e / 260)) * working;
        if (q < until) {
          // A ball that gives under its fingers.
          put('gum', 22, 11, 0, 1.7 * (1 - 0.22 * grip), 1, 1 + 0.5 * grip);
          hands.push({ x: 24, y: 13, wx: -2 * grip });
        } else if (!burst && q < 0.94) {
          put('gum', 22, 11, 0, 1.7 * (1 - smoothstep(0.86, 0.94, q)));
          hands.push({ x: 24, y: 13 });
        }
        if (once('gyu', 0.16)) letter('ぎゅっ', 30, -30, 10);
        if (burst) {
          if (once('pop', 0.7)) {
            spawn({ kind: 'burst', life: 260, x: 22, y: 11, scale0: 0.6, scale1: 1.2 });
            letter('ぱんっ', -32, -30, -10);
          }
          if (once('oops', 0.8)) sweat();
          const yelp = bell(q, 0.7, 0.71, 0.8, 0.86);
          return { mouth: yelp > 0.05 ? [0.6 * yelp, 0] : grip > 0.5 ? [0.2, 0] : null, head: null };
        }
        if (once('phew', 0.76)) {
          spawn({ kind: 'puff', life: 800, x: MOUTH.x + 5, y: MOUTH.y, vx: 12, vy: -4, scale0: 0.7, scale1: 1.6 });
          letter('ふぅ…', -32, -30, -8);
        }
        const sigh = bell(q, 0.74, 0.78, 0.86, 0.92);
        return { mouth: sigh > 0.05 ? [0.4 * sigh, 0.4] : grip > 0.5 ? [0.2, 0] : null, head: null };
      }

      case 'teeth': {
        if (v === 'mint') {
          const brushing = Math.max(bell(q, 0.1, 0.16, 0.4, 0.42), bell(q, 0.78, 0.82, 0.95, 0.98) * 0.6);
          const frozen = bell(q, 0.42, 0.44, 0.74, 0.78);
          if (q < 0.97) {
            const x = 6 + 5 * Math.sin(e / 60) * brushing;
            put('brush', x, MOUTH.y + 0.5 + 2 * frozen, 6 * Math.sin(e / 300) - 10 * frozen, 1.1);
            hands.push({ x: x + 17 * size, y: MOUTH.y + 2 + 2 * frozen, wx: 0.8 * Math.sin(e / 22) * frozen });
          }
          if (brushing > 0.5 && every(320)) {
            spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * this.flip, y: MOUTH.y + 3, vx: 6 * this.flip, vy: 5, scale0: 0.35, scale1: 0.8 });
          }
          if (once('shaka', 0.18)) letter('シャカシャカ', -38, -30, -10);
          if (once('ki', 0.43)) {
            if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
            letter('キーン', 28, -36, 10);
          }
          if (q > 0.5 && q < 0.64 && every(260)) tear();
          if (once('suu', 0.52)) letter('スースー', -36, -30, -10);
          if (once('gust', 0.65)) {
            // Breathing out a wintry blast, frost glinting in it.
            for (let i = 0; i < 4; i++) {
              spawn({ kind: 'puff', life: 700, x: MOUTH.x - 4, y: MOUTH.y, vx: -34 - 10 * i, vy: -6 + 5 * i, scale0: 0.7, scale1: 1.6 });
              spawn({ kind: 'glint', life: 600, x: MOUTH.x - 8 - 6 * i, y: MOUTH.y - 6 + 4 * i, vx: -30, scale0: 0.5, scale1: 1, spin: 200 });
            }
            letter('ヒュオォ', -38, -34, -10);
          }
          if (q > 0.8 && every(520)) tear();
          if (once('karai', 0.84)) letter('からい…', 28, -30, 10);
          const gasp = bell(q, 0.42, 0.43, 0.5, 0.54);
          const blow = bell(q, 0.64, 0.66, 0.72, 0.76);
          return { mouth: gasp > 0.05 ? [0.5 * gasp, 0] : blow > 0.05 ? [0.6 * blow, 0] : brushing > 0.3 ? [0.35, 0.8] : frozen > 0.3 ? [0.2, 0.6] : null, head: null };
        }
        const foam = v === 'foam';
        const brushing = bell(q, 0.1, 0.16, 0.74, 0.78);
        if (q < 0.8) {
          const x = 6 + 5 * Math.sin(e / 60) * brushing;
          put('brush', x, MOUTH.y + 0.5, 6 * Math.sin(e / 300), 1.1);
          hands.push({ x: x + 17 * size, y: MOUTH.y + 2 });
        }
        if (brushing > 0.5 && every(foam ? 150 : 320, 'foam')) {
          spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * this.flip, y: MOUTH.y + 3, vx: 6 * this.flip, vy: 5, scale0: 0.35, scale1: 0.8 });
        }
        if (once('shaka', 0.18)) letter('シャカシャカ', -38, -30, -10);
        if (foam) {
          // More foam than face.
          const heap = smoothstep(0.4, 0.8, q) * (1 - smoothstep(0.86, 0.9, q));
          if (heap > 0.03) {
            for (let i = 0; i < 3; i++) {
              held.push({ kind: 'puff', x: body.x + MOUTH.x - 7 + 7 * i, y: body.y + MOUTH.y + 2 + (i === 1 ? 2 : 0), scale: (1 + 0.5 * (i === 1 ? 1 : 0)) * 1.5 * heap, rot: 20 * i, opacity: 1 });
            }
          }
          if (once('blow', 0.87)) {
            for (let i = 0; i < 5; i++) {
              spawn({ kind: 'puff', life: 700, x: MOUTH.x - 8 + 4 * i, y: MOUTH.y + 2, vx: -30 + 15 * i, vy: -10 - 6 * this.host.random(), gravity: 40, scale0: 1, scale1: 1.6 });
            }
            letter('ぶはっ', 28, -30, 10);
          }
          return { mouth: brushing > 0.3 ? [0.35, 0.8] : q > 0.86 && q < 0.94 ? [0.6, 0] : null, head: null };
        }
        if (once('pika', 0.84)) {
          spawn({ kind: 'glint', life: 620, x: MOUTH.x + 5, y: MOUTH.y, scale0: 0.6, scale1: 2, spin: 120 });
          letter('ピカッ', 28, -30, 10);
        }
        return { mouth: brushing > 0.3 ? [0.35, 0.8] : q > 0.8 ? [0.5, 1] : null, head: null };
      }

      case 'noodles': {
        if (v === 'spicy') {
          put('bowlSpicy', -4, 21, 0, 1.05);
          hands.push({ x: -4 - 15 * size, y: 22 });
          const lift = Math.max(bell(q, 0.12, 0.18, 0.24, 0.3), bell(q, 0.6, 0.66, 0.7, 0.76));
          if (lift > 0.05) {
            const x = lerp(2, 5, lift);
            const y = lerp(12, -3, lift);
            put('noodle', x, y, 0, 1.05, smoothstep(0.05, 0.3, lift));
            hands.push({ x: x + 14 * size, y: y - 11 * size });
          } else if (q > 0.5 && q < 0.62) {
            // Fanning its mouth, uselessly.
            hands.push({ x: 15, y: 10, wx: 3 * Math.sin(e / 40) });
          } else if (q > 0.3) hands.push({ x: 16, y: 6 });
          if (q < 0.3 && every(520)) spawn({ kind: 'steam', life: 1_200, x: -8 + 8 * this.host.random(), y: 12, vy: -8, wobble: 2.4, wobbleRate: 3, scale0: 0.7, scale1: 1.2 });
          // Steam out of the top of its head.
          if (q > 0.32 && q < 0.64 && every(180)) spawn({ kind: 'steam', life: 900, x: -10 + 20 * this.host.random(), y: -26, vy: -16, wobble: 2, wobbleRate: 4, scale0: 0.9, scale1: 1.6 });
          if (once('zuru', 0.25)) letter('ずるっ', 28, -30, 10);
          if (once('ka', 0.32)) {
            sweat();
            letter('カーッ', -34, -32, -10);
          }
          for (const [name, when, power] of SPICY_FIRES) {
            if (!once(name, when)) continue;
            for (let i = 0; i < 3; i++) spawn({ kind: 'flame', life: 520, x: MOUTH.x + 6 + 5 * i, y: MOUTH.y - 1, vx: 44 + 12 * i, vy: -4 + 4 * i, scale0: 0.8 * power, scale1: 1.6 * power, rot0: -8 + 8 * i });
            letter(power > 0.9 ? 'ボォッ!' : 'ボッ', 30, -36, 10);
          }
          if (once('hii', 0.52)) letter('ひぃ〜', -32, -30, -10);
          if (once('more', 0.63)) letter('まだまだ!', 30, -34, 10);
          if (q > 0.84 && every(300)) tear();
          if (once('umai', 0.88)) letter('うまい…!', -34, -30, -8);
          const fire = Math.max(bell(q, 0.42, 0.43, 0.48, 0.5), bell(q, 0.77, 0.78, 0.82, 0.84));
          const slurp = Math.max(bell(q, 0.2, 0.24, 0.28, 0.3), bell(q, 0.66, 0.7, 0.74, 0.76));
          return { mouth: fire > 0.05 ? [0.9 * fire, 0] : slurp > 0.05 ? [0.3 * slurp, 0] : q > 0.5 && q < 0.62 ? [0.55, 0] : q > 0.84 ? [0.3, 0.2] : null, head: null };
        }
        if (v === 'endless') {
          const lifted = endlessLift(q);
          const slurping = bell(q, 0.6, 0.62, 0.8, 0.82);
          // Pulled up and out to the side, clear of its face.
          const cx = 3 + 24 * clamp(lifted / 48, 0, 1);
          const cy = q < 0.6 ? 12 - lifted : lerp(-3, 9, slurping);
          // The strand, from the chopsticks down into the bowl, in as many lengths as it takes.
          if (q < 0.83) {
            const running = Math.floor(e / (slurping > 0.3 ? 70 : 160)) % 2 === 0;
            const drop = 18 - cy;
            const lean = Math.atan2(cx - 4, Math.max(1, drop));
            for (let i = 0; i < 3 && i * 22 < drop / Math.cos(lean); i++) {
              const along = 2 + 22 * i;
              put(running === (i % 2 === 0) ? 'strandA' : 'strandB', cx + 1 - along * Math.sin(lean), cy + along * Math.cos(lean), (lean * 180) / Math.PI, 1);
            }
          }
          put('bowl', -4, 21, 0, 1.05);
          hands.push({ x: -4 - 15 * size, y: 22 });
          if (q > 0.1 && q < 0.83) {
            put('noodle', cx, cy, 0, 1.05);
            hands.push({ x: cx + 14 * size, y: cy - 11 * size });
          }
          for (const [name, when] of [['pull0', 0.22], ['pull1', 0.36], ['pull2', 0.5]] as const) {
            if (once(name, when)) letter(when < 0.3 ? 'あれ?' : when < 0.45 ? 'まだ…' : 'ながっ!', when < 0.45 ? -34 : 30, -30, when < 0.45 ? -10 : 10);
          }
          if (slurping > 0.5 && every(300)) letter('ずるずる', 30 * this.flip, -26 - 6 * this.host.random(), 10 * this.flip);
          if (once('end', 0.83)) {
            spawn({ kind: 'spark', life: 420, x: MOUTH.x + 4, y: MOUTH.y - 4, scale0: 0.6, scale1: 1.4, spin: 300 });
            letter('ちゅるん', -34, -34, -10);
          }
          if (once('puha', 0.9)) {
            spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
            letter('ぷはー', 28, -30, 8);
          }
          return { mouth: slurping > 0.05 ? [0.25 * slurping, 0] : q > 0.83 && q < 0.88 ? [0.12, 0] : q >= 0.88 ? [0.4, 1] : lifted > 10 ? [0.35, 0] : null, head: null };
        }
        const splash = v === 'splash';
        const lifts = [0.14, 0.36, 0.58] as const;
        const eating = bell(q, 0.04, 0.1, 0.82, 0.9);
        put('bowl', -4, 21, 0, 1.05);
        hands.push({ x: -4 - 15 * size, y: 22 });
        // Lifted from the bowl to its mouth, slurped, gone.
        const lift = Math.max(...lifts.map((when) => bell(q, when, when + 0.06, when + 0.12, when + 0.16)));
        const index = lifts.filter((when) => q >= when).length - 1;
        const since = index >= 0 ? q - (lifts[index] ?? 0) : 1;
        if (lift > 0.05 && since < 0.16) {
          const x = lerp(2, 5, lift);
          const y = lerp(12, -3, lift);
          put('noodle', x, y, 0, 1.05, 1 - smoothstep(0.11, 0.15, since));
          hands.push({ x: x + 14 * size, y: y - 11 * size });
        } else if (eating > 0.3) {
          hands.push({ x: 16, y: 6 });
        }
        if (eating > 0.5 && every(520)) {
          spawn({ kind: 'steam', life: 1_200, x: -8 + 8 * this.host.random(), y: 12, vy: -8, wobble: 2.4, wobbleRate: 3, scale0: 0.7, scale1: 1.2 });
        }
        lifts.forEach((when, i) => {
          if (once(`slurp${i}`, when + 0.07)) letter(i === 1 ? 'ずるっ' : 'ずるずる', i % 2 ? -34 : 28, -30, i % 2 ? -10 : 10);
        });
        const slurp = Math.max(bell(q, 0.2, 0.24, 0.3, 0.34), bell(q, 0.42, 0.46, 0.52, 0.56), bell(q, 0.64, 0.68, 0.74, 0.78));
        if (splash) {
          if (once('picha', 0.7)) {
            for (let i = 0; i < 5; i++) {
              spawn({ kind: 'drop', life: 520, x: 4, y: 6, vx: -24 + 12 * i, vy: -26 - 8 * this.host.random(), gravity: 150, scale0: 0.6, scale1: 0.5 });
            }
            letter('ぴちゃっ', -34, -30, -10);
          }
          // Wiping its face.
          if (q > 0.8 && q < 0.95) hands.push({ x: 8, y: 2, wx: 3 * Math.sin(e / 70) });
          return { mouth: slurp > 0.05 ? [0.3 * slurp, 0] : null, head: null };
        }
        if (once('puha', 0.86)) {
          spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
          letter('ぷはー', 28, -30, 8);
        }
        return { mouth: slurp > 0.05 ? [0.3 * slurp, 0] : q > 0.84 ? [0.45, 1] : null, head: null };
      }

      default: {
        const def = kitted(at.name);
        if (!def) return NOTHING;
        const kit: StageKit = {
          q,
          e,
          v,
          out,
          mood: at.mood,
          now,
          live,
          size,
          body,
          config,
          emotes,
          put,
          hand: (x, y, wx, wy) => void hands.push({ x, y, wx, wy }),
          once,
          every,
          flip: () => this.flip,
          spawn,
          letter,
          sweat,
          tear,
          random: () => this.host.random(),
        };
        return def.stage(kit) ?? NOTHING;
      }
    }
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
  private draw(versions: readonly PackPastimeVersion[], ctx: FlairContext): PackPastimeVersion | undefined {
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

/** Coffee: what happens when, for each way it can go. */
function coffeeBeats(q: number, v: string): { sip: number; burn: number; blow: number; sigh: number; peer: number } {
  if (v === 'hot') {
    return {
      sip: Math.max(bell(q, 0.14, 0.22, 0.27, 0.3), bell(q, 0.76, 0.82, 0.88, 0.92)),
      burn: bell(q, 0.3, 0.32, 0.4, 0.46),
      blow: bell(q, 0.46, 0.5, 0.68, 0.72),
      sigh: bell(q, 0.92, 0.94, 0.97, 0.995),
      peer: 0,
    };
  }
  if (v === 'empty') {
    return { sip: bell(q, 0.14, 0.22, 0.34, 0.4), burn: 0, blow: 0, sigh: 0, peer: bell(q, 0.44, 0.52, 0.84, 0.92) };
  }
  return {
    sip: Math.max(bell(q, 0.14, 0.22, 0.36, 0.42), bell(q, 0.56, 0.64, 0.76, 0.82)),
    burn: 0,
    blow: 0,
    sigh: Math.max(bell(q, 0.42, 0.46, 0.52, 0.56), bell(q, 0.82, 0.86, 0.92, 0.96)),
    peer: 0,
  };
}

/** Gum, floating: how high the bubble has lifted it. It drops the instant the bubble goes. */
function gumLift(q: number, e: number): number {
  const up = bell(q, 0.46, 0.58, 0.755, 0.76);
  return (16 + 2.4 * Math.sin(e / 300)) * up;
}

/** The paper plane's loop the loop: climbing, round once, and down onto its head. */
function loopFlight(u: number): { x: number; y: number } {
  const centre = { x: 32, y: -52 };
  const r = 15;
  if (u < 0.25) {
    const t = smoothstep(0, 0.25, u);
    return { x: lerp(29, centre.x, t) + 6 * Math.sin(t * Math.PI), y: lerp(-2, centre.y + r, t) };
  }
  if (u < 0.6) {
    // Round from the bottom of the circle, up its right side and over the top.
    const a = Math.PI / 2 - ((u - 0.25) / 0.35) * Math.PI * 2;
    return { x: centre.x + r * Math.cos(a), y: centre.y + r * Math.sin(a) };
  }
  const t = (u - 0.6) / 0.2;
  const s = t * t;
  return { x: lerp(centre.x, 3, s) - 10 * Math.sin(t * Math.PI), y: lerp(centre.y + r, -30, s) - 12 * Math.sin(t * Math.PI) };
}

/** Juggling, bonk: the one ball thrown far too high, and where it is. */
function juggleBonk(q: number): { x: number; y: number; opacity: number } {
  if (q < 0.58) {
    const t = smoothstep(0.5, 0.58, q);
    return { x: lerp(0, 3, t), y: lerp(-20, -120, t), opacity: 1 };
  }
  if (q < 0.66) return { x: 3, y: -120, opacity: 0 };
  if (q < 0.7) {
    const t = (q - 0.66) / 0.04;
    return { x: 3, y: lerp(-120, -31, t * t), opacity: 1 };
  }
  // Off its head, a high bounce out to the side, two smaller ones on the floor.
  const t = clamp((q - 0.7) / 0.22, 0, 1);
  const x = lerp(3, 48, t);
  const arc = t < 0.45 ? -31 - 22 * Math.sin((t / 0.45) * Math.PI) + 56 * (t / 0.45) * (t / 0.45) : 25 - 9 * Math.abs(Math.sin(((t - 0.45) / 0.55) * Math.PI * 2)) * (1 - t);
  return { x, y: Math.min(25, arc), opacity: 1 - smoothstep(0.9, 0.98, q) };
}

/**
 * The giant bubble: grown on the wand out to its right, let go, floated up
 * over its head, and lowered down round it, until it pops.
 */
function giantBubble(q: number): { x: number; y: number; scale: number } {
  // Where the wand's ring is while it blows, and the size it gets to there.
  const ring = { x: 31, y: -0.4 };
  const grown = 0.47;
  if (q < 0.26 || q >= 0.875) return { x: 0, y: 0, scale: 0 };
  if (q < 0.57) {
    const s = lerp(0.04, grown, smoothstep(0.26, 0.55, q));
    return { x: ring.x + 24 * s, y: ring.y - 10 * s, scale: s };
  }
  const start = { x: ring.x + 24 * grown, y: ring.y - 10 * grown };
  if (q < 0.66) {
    const t = smoothstep(0.57, 0.66, q);
    return { x: lerp(start.x, 8, t), y: lerp(start.y, -52, t) - 8 * Math.sin(t * Math.PI), scale: grown };
  }
  if (q < 0.76) {
    const t = smoothstep(0.66, 0.76, q);
    return { x: lerp(8, 0, t), y: lerp(-52, -1, t), scale: lerp(grown, 1.08, t) };
  }
  return { x: 0, y: -1 - 1.5 * Math.sin(q * 80), scale: 1.08 };
}

/**
 * Meditating, a fly: in from the side, round its head, a rest on top of it,
 * away from the swat, zipping about, and off. `ride` is 1 while it sits on
 * the head, so it moves with the body.
 */
function gnatAt(q: number, e: number): { x: number; y: number; opacity: number; ride: number } {
  if (q < 0.22) return { x: 70, y: -30, opacity: 0, ride: 0 };
  if (q < 0.42) {
    const t = smoothstep(0.22, 0.3, q);
    const a = e / 260;
    return { x: lerp(70, 30 * Math.cos(a), t), y: lerp(-30, -12 + 18 * Math.sin(a * 1.6), t), opacity: smoothstep(0.22, 0.25, q), ride: 0 };
  }
  if (q < 0.52) return { x: 3, y: -30, opacity: 1, ride: 1 };
  if (q < 0.82) {
    // Zigzagging out of reach.
    return { x: 30 * Math.sin(e / 150) + 8 * Math.sin(e / 47), y: -34 + 10 * Math.cos(e / 110), opacity: 1, ride: 0 };
  }
  const t = smoothstep(0.82, 0.92, q);
  return { x: lerp(30 * Math.sin(e / 150), -80, t), y: lerp(-34, -70, t), opacity: 1 - smoothstep(0.88, 0.92, q), ride: 0 };
}

/** Meditating, levitating: how high it has risen. */
function levitation(q: number): number {
  const up = smoothstep(0.24, 0.58, q) * 16;
  const wobble = -5 * bell(q, 0.63, 0.65, 0.68, 0.72);
  return (up + wobble) * (1 - smoothstep(0.76, 0.88, q));
}

/** Spicy noodles: when it breathes fire, and how much. */
const SPICY_FIRES = [
  ['fire0', 0.43, 1],
  ['fire1', 0.78, 0.7],
] as const;

/** Endless noodle: how far the chopsticks have pulled it up out of the bowl, in three long pulls. */
function endlessLift(q: number): number {
  const pulls = 16 * smoothstep(0.12, 0.22, q) + 16 * smoothstep(0.28, 0.36, q) + 16 * smoothstep(0.42, 0.5, q);
  return pulls * (1 - smoothstep(0.56, 0.6, q));
}

/** Stargazing, a shower: what it wishes for as they keep coming. */
const SHOWER_WISHES = [
  ['w1', 0.46, 'あれも!'],
  ['w2', 0.56, 'これも!'],
  ['w3', 0.66, 'それも!'],
  ['w4', 0.74, 'まって〜'],
] as const;

/**
 * Stargazing, a shower: the shooting star crossing the sky now, if any. A new
 * one sets off every 0.06 of the way, each on a slightly different line.
 */
function meteorAt(q: number): { x: number; y: number; on: number } {
  if (q < 0.3 || q > 0.82) return { x: 0, y: 0, on: 0 };
  const slot = Math.floor((q - 0.3) / 0.06);
  const t = (q - 0.3 - slot * 0.06) / 0.05;
  if (t > 1) return { x: 0, y: 0, on: 0 };
  const flip = slot % 2 ? -1 : 1;
  const height = -84 + 10 * ((slot * 7) % 4);
  return { x: flip * lerp(-66, 64, t), y: lerp(height, height + 26, t), on: Math.min(1, 4 * t, 4 * (1 - t)) };
}

/**
 * Stargazing, a saucer: a dot zigzagging far off, a swoop down to hover over
 * its head with the light on, a moment, and gone.
 */
function saucerAt(q: number, e: number): { x: number; y: number; scale: number; rot: number; opacity: number } {
  if (q < 0.32) return { x: 0, y: 0, scale: 0, rot: 0, opacity: 0 };
  if (q < 0.48) {
    const t = (q - 0.32) / 0.16;
    return { x: 42 + 10 * Math.sin(t * 18), y: -76 + 5 * Math.sin(t * 27), scale: 0.35, rot: 10 * Math.sin(t * 18), opacity: smoothstep(0.32, 0.35, q) };
  }
  if (q < 0.56) {
    const t = smoothstep(0.48, 0.56, q);
    return { x: lerp(42, 2, t), y: lerp(-76, -52, t) + 10 * Math.sin(t * Math.PI), scale: lerp(0.35, 1.25, t), rot: -18 * Math.sin(t * Math.PI), opacity: 1 };
  }
  if (q < 0.88) return { x: 2 + 2 * Math.sin(e / 300), y: -52 + 1.5 * Math.sin(e / 200), scale: 1.25, rot: 4 * Math.sin(e / 300), opacity: 1 };
  const t = smoothstep(0.88, 0.93, q);
  return { x: lerp(2, -90, t), y: lerp(-52, -96, t), scale: lerp(1.25, 0.5, t), rot: -20 * t, opacity: 1 - smoothstep(0.91, 0.94, q) };
}

/** Hiccup, jump: how high the one big hiccup throws it, up and back down onto the ledge. */
function hiccupHeight(q: number): number {
  if (q < 0.52 || q > 0.665) return 0;
  const t = (q - 0.52) / 0.145;
  return 30 * 4 * t * (1 - t);
}

/** Dancing, spin: how many turns it has made, speeding up then slowing to a stop. */
function spinTurns(q: number): number {
  const t = clamp((q - 0.32) / 0.26, 0, 1);
  // Six turns, eased in and out, so it winds up and runs down.
  return 6 * t * t * (3 - 2 * t);
}

/** Twisting the balloon dog: one squeak after another. */
const BALLOON_SQUEAKS = [0.3, 0.37, 0.44, 0.5, 0.56] as const;

/** A chain of sneezes: when each one goes, and how hard. The fourth is the big one; the last, a tiny afterthought. */
const CHAIN_SNEEZES = [
  [0.24, 0.6],
  [0.33, 0.75],
  [0.43, 0.9],
  [0.54, 1.3],
  [0.9, 0.4],
] as const;
const CHAIN_WORDS = ['くしゅ', 'くしゅん', 'へっくし', 'ぶぇっくしょん!!', 'くちゅ'] as const;

/** Confetti, in every colour there is. */
const CONFETTI: readonly SpriteKind[] = ['confettiA', 'confettiB', 'confettiC', 'confettiD'];

/** Rage quit: the three lost rounds, and which side the buzzer is lettered on. */
const BUZZERS = [
  ['boo0', 0.29, 1],
  ['boo1', 0.51, -1],
  ['boo2', 0.65, 1],
] as const;

/** Bitter coffee: a first sip, and a brave second one once the sugar is in. */
function bitterSip(q: number): number {
  return Math.max(bell(q, 0.14, 0.2, 0.25, 0.28), bell(q, 0.72, 0.78, 0.85, 0.88));
}

/** When each sugar cube lands in the mug. */
const SUGAR_PLOPS = [
  ['plop0', 0.5],
  ['plop1', 0.58],
  ['plop2', 0.66],
] as const;
/** How long each cube is held up before it lands. */
const SUGAR_HOLD = 0.07;

/** Which sugar cube is on its way in, or -1. */
function sugarIndex(q: number): number {
  for (let i = 0; i < SUGAR_PLOPS.length; i++) {
    const when = SUGAR_PLOPS[i]?.[1] ?? 0;
    if (q >= when - SUGAR_HOLD && q < when + 0.006) return i;
  }
  return -1;
}

/** How far the current sugar cube is through being held up and dropped, 0..1. */
function sugarDrop(q: number): number {
  const i = sugarIndex(q);
  if (i < 0) return 0;
  const when = SUGAR_PLOPS[i]?.[1] ?? 0;
  return clamp((q - (when - SUGAR_HOLD)) / (SUGAR_HOLD + 0.006), 0, 1);
}

/** Cookie: chewing after each bite. */
function chewing(q: number): number {
  return Math.max(bell(q, 0.2, 0.22, 0.36, 0.4), bell(q, 0.42, 0.44, 0.58, 0.62), bell(q, 0.64, 0.66, 0.8, 0.84));
}

/** Comic: the funny pages. */
function giggling(q: number): number {
  return Math.max(bell(q, 0.4, 0.44, 0.54, 0.58), bell(q, 0.72, 0.76, 0.86, 0.9));
}

/** The butterfly: in from the right, a rest on its head, away to the left. Shy ones do not stay. */
function butterflyAt(q: number, e: number, v: string): { x: number; y: number; rot: number; opacity: number } {
  const flutter = { x: 5 * Math.sin(e / 170), y: 4 * Math.sin(e / 110) };
  if (v === 'sneeze') {
    // In to land on its nose, then sneezed away, tumbling.
    const nose = { x: 0, y: 13 };
    if (q < 0.32) {
      const u = smoothstep(0, 0.32, q);
      return {
        x: lerp(66, nose.x, u) + flutter.x * (1 - u),
        y: lerp(-64, nose.y, u) + 14 * Math.sin(u * Math.PI * 2) * (1 - u) + flutter.y * (1 - u),
        rot: lerp(-30, 0, u),
        opacity: smoothstep(0, 0.06, q),
      };
    }
    if (q < 0.58) return { x: nose.x, y: nose.y, rot: 0, opacity: 1 };
    const u = smoothstep(0.58, 0.8, q);
    return { x: lerp(nose.x, 84, u), y: lerp(nose.y, -36, u) - 20 * Math.sin(u * Math.PI), rot: 900 * u, opacity: 1 - smoothstep(0.7, 0.8, q) };
  }
  const perch = { x: 4, y: -31 };
  const leaves = v === 'shy' ? 0.44 : 0.72;
  if (q < 0.32) {
    const u = smoothstep(0, 0.32, q);
    return {
      x: lerp(66, perch.x, u) + flutter.x * (1 - u),
      y: lerp(-64, perch.y, u) + 14 * Math.sin(u * Math.PI * 2) * (1 - u) + flutter.y * (1 - u),
      rot: lerp(-30, 0, u),
      opacity: smoothstep(0, 0.06, q),
    };
  }
  if (q < leaves - 0.02) return { x: perch.x, y: perch.y, rot: 0, opacity: 1 };
  const u = smoothstep(leaves - 0.02, leaves + 0.24, q);
  return {
    x: lerp(perch.x, -70, u) + flutter.x * u,
    y: lerp(perch.y, -74, u) + flutter.y * u,
    rot: 30 * u,
    opacity: 1 - smoothstep(0.7, 1, u),
  };
}

type Flight = { x: number; y: number; rot: number; opacity: number };
const PAIR_A: Flight = { x: 0, y: 0, rot: 0, opacity: 0 };
const PAIR_B: Flight = { x: 0, y: 0, rot: 0, opacity: 0 };
const PAIR = { a: PAIR_A, b: PAIR_B, ride: 0, restA: false };

/**
 * Butterflies, friends: the first lands on its head as usual; a second comes
 * in from the left; they go round and round its head together, then away up
 * and off. `ride` is 1 while the first rests on its head. Reuses one object,
 * since it is asked for every frame.
 */
function butterflyPair(q: number, e: number): typeof PAIR {
  const first = butterflyAt(Math.min(q, 0.46), e, 'stays');
  const dance = smoothstep(0.46, 0.52, q);
  const leave = smoothstep(0.82, 0.98, q);
  const a = e / 520;
  PAIR.ride = bell(q, 0.24, 0.32, 0.44, 0.48);
  PAIR.restA = q > 0.32 && q < 0.46;
  // Round its head in a figure of eight, the second half a turn behind the first.
  const ax = 34 * Math.sin(a);
  const ay = -30 + 12 * Math.sin(2 * a);
  const bx = 34 * Math.sin(a + Math.PI);
  const by = -30 + 12 * Math.sin(2 * a + Math.PI);
  PAIR_A.x = lerp(lerp(first.x, ax, dance), -40, leave);
  PAIR_A.y = lerp(lerp(first.y, ay, dance), -90, leave);
  PAIR_A.rot = lerp(first.rot, 20 * Math.cos(a), dance);
  PAIR_A.opacity = first.opacity * (1 - smoothstep(0.92, 0.98, q));
  const arrive = smoothstep(0.38, 0.5, q);
  PAIR_B.x = lerp(lerp(-72, -26, arrive), bx, dance);
  PAIR_B.x = lerp(PAIR_B.x, -20, leave);
  PAIR_B.y = lerp(lerp(-60, -40 + 6 * Math.sin(e / 110), arrive), by, dance);
  PAIR_B.y = lerp(PAIR_B.y, -96, leave);
  PAIR_B.rot = 20 * Math.cos(a + Math.PI) * dance;
  PAIR_B.opacity = smoothstep(0.38, 0.42, q) * (1 - smoothstep(0.92, 0.98, q));
  return PAIR;
}

/** Where ball `i` of three is, in a cascade between its two hands. */
function juggled(i: number, e: number): { x: number; y: number } {
  const phase = (((e / 1_050 + i / 3) % 1) + 1) % 1;
  const rightward = phase >= 0.5;
  const u = rightward ? (phase - 0.5) * 2 : phase * 2;
  const x = rightward ? lerp(-15, 15, u) : lerp(15, -15, u);
  return { x, y: 14 - 196 * u * (1 - u) };
}

/**
 * The paper plane: held, drawn back, thrown round its head. Then it is
 * caught, or it flies into its face, or it never comes back.
 */
function planeAt(q: number, v: string): { x: number; y: number; rot: number; opacity: number } {
  const hand = { x: 29, y: -2 };
  if (q < 0.3) {
    // Held up, then drawn back for the throw.
    const back = smoothstep(0.18, 0.29, q);
    return { x: hand.x + 5 * back, y: hand.y + 5 * back, rot: -18 - 14 * back, opacity: 1 };
  }
  const u = clamp((q - 0.3) / 0.6, 0, 1);
  // Once round: out to the right, over the top, down the left, back across the front.
  const loop = (t: number): { x: number; y: number; heading: number } => {
    const theta = -(t * Math.PI * 2);
    return {
      x: 46 * Math.cos(theta),
      y: -16 + 27 * Math.sin(theta),
      heading: (Math.atan2(-27 * Math.cos(theta), 46 * Math.sin(theta)) * 180) / Math.PI + 20,
    };
  };
  if (v === 'loop') {
    // Up, a loop the loop, a dive, and nose first into the top of its head.
    if (u >= 0.8) {
      const wobble = 14 * Math.sin((u - 0.8) * 90) * (1 - smoothstep(0.8, 0.95, u));
      return { x: 3, y: -30, rot: 125 + wobble, opacity: 1 };
    }
    const here = loopFlight(u);
    const ahead = loopFlight(Math.min(0.8, u + 0.01));
    const heading = (Math.atan2(ahead.y - here.y, ahead.x - here.x) * 180) / Math.PI;
    return { x: here.x, y: here.y, rot: u > 0.795 ? 125 : heading + 32, opacity: 1 };
  }
  const out = smoothstep(0, 0.14, u);
  if (v === 'lost' && u > 0.5) {
    // It keeps going.
    const gone = smoothstep(0.5, 0.9, u);
    const from = loop(0.5);
    return { x: from.x - 80 * gone, y: from.y - 34 * gone, rot: 200, opacity: 1 - smoothstep(0.5, 1, gone) };
  }
  if (v === 'bonk' && u > 0.5) {
    // Straight back into its face, then to the floor.
    const from = loop(0.5);
    const hit = smoothstep(0.5, 0.7, u);
    const fall = smoothstep(0.72, 0.86, u);
    return {
      x: lerp(from.x, -6, hit) - 8 * fall,
      y: lerp(lerp(from.y, -8, hit), 24, fall * fall),
      rot: lerp(from.heading, 10, hit) + 100 * fall,
      opacity: 1 - smoothstep(0.92, 1, u),
    };
  }
  if (u >= 1) return { x: hand.x, y: hand.y, rot: -18, opacity: 1 };
  const at = loop(u);
  const join = Math.min(out, 1 - smoothstep(0.86, 1, u));
  return { x: lerp(hand.x, at.x, join), y: lerp(hand.y, at.y, join), rot: lerp(-18, at.heading, join), opacity: 1 };
}
