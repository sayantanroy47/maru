/**
 * The boundary between a harness and the avatar. The harness translates its own
 * events into these and calls `engine.send(event)`. Nothing here knows about any
 * particular agent framework.
 */
import type { AvatarLife, LifeMood } from './life';

/** What a tool call is doing. Drives where the eyes look while it runs. */
export type ToolKind = 'read' | 'search' | 'edit' | 'shell' | 'web' | 'other';

export type AvatarEvent =
  // ── The user ────────────────────────────────────────────────────────────
  /** A keystroke in the composer. */
  | { type: 'user_typing' }
  /**
   * Any other sign the user is present (pointer moved in the window, focus).
   * Keeps it awake, and counts as someone being about, but does not wake it
   * once it is asleep: working nearby does not disturb a nap.
   */
  | { type: 'user_active' }
  /** Wake it gently: the pointer came over it. The component sends this itself. */
  | { type: 'wake' }
  /** The user submitted a message. Starts a turn. */
  | { type: 'message_sent' }

  // ── The agent's turn ────────────────────────────────────────────────────
  | { type: 'thinking_start' }
  | { type: 'thinking_end' }
  | { type: 'stream_start' }
  /** A chunk of response text arrived. */
  | { type: 'stream_delta' }
  | { type: 'stream_end' }
  /** Any other sign of life (reasoning tokens, tool output). Keeps motion honest. */
  | { type: 'activity' }
  /** The turn finished and the work is done. It is pleased. */
  | { type: 'turn_done' }
  /** The turn ended in an error. It is crushed. */
  | { type: 'turn_failed' }
  /**
   * The turn ended without a verdict: the user cancelled it, or it was
   * interrupted. It goes back to idle with no celebration and no despair.
   */
  | { type: 'turn_stopped' }

  // ── Tool calls: one electron each ───────────────────────────────────────
  /**
   * `prop` names the prop to hold for this call: one you registered with
   * `customProps`, a built-in (`book`, `magnifier`, `pencil`, `wrench`,
   * `globe`, `broom`, `plug`), or `none`. Without it the `kind` decides.
   */
  | { type: 'tool_start'; id: string; kind?: ToolKind; prop?: string }
  | { type: 'tool_progress'; id: string }
  | { type: 'tool_end'; id: string; ok?: boolean }

  // ── Subagents: one outer satellite each ─────────────────────────────────
  | { type: 'subagent_start'; id: string }
  | { type: 'subagent_end'; id: string; ok?: boolean }

  // ── Blocked on the user ─────────────────────────────────────────────────
  /**
   * Blocked on the user. Give each request an `id` if several can be pending
   * at once: it then stays blocked until every one of them is resolved.
   */
  | { type: 'needs_input'; reason?: NeedsReason; id?: string }
  /** With an `id`, resolves that request; without one, resolves everything. */
  | { type: 'input_resolved'; id?: string }

  // ── System ──────────────────────────────────────────────────────────────
  | { type: 'compact_start' }
  | { type: 'compact_end' }
  /** Network down or rate limited. */
  | { type: 'offline' }
  | { type: 'online' }
  /** A real success worth marking: tests passed, PR merged. */
  | { type: 'celebrate' }
  /**
   * Act out a feeling right now, whatever the agent is doing. For anything the
   * agent's own events do not already say: the user thanked it, a review was
   * harsh, it found something surprising.
   */
  | { type: 'express'; emotion: EmotionId; ms?: number }
  /**
   * Play a pastime now: the one named, or one at random. They also play by
   * themselves every so often. Ignored unless it is idle and awake. `version`
   * (how it turns out: see `PASTIME_VERSIONS`), `mood` and `feeling` (what it
   * ends on) are picked at random unless given.
   */
  | { type: 'pastime'; name?: PastimeId; version?: string; mood?: PastimeMood; feeling?: EmotionId | 'none' }
  /** Perform a superpower: the one named, or one at random. Does nothing unless `behavior.superpowers` is on. */
  | { type: 'superpower'; name?: string }
  /**
   * A pastime ran to its end. The renderer sends this itself; `good` is
   * whether it went well. It is how a coffee wakes it up and a meditation
   * calms it down.
   */
  | { type: 'pastime_end'; name: PastimeId; good?: boolean; greeting?: boolean }
  /**
   * Set its inner life directly: to restore what was saved, or to try
   * things out. Anything left out is kept.
   */
  | { type: 'life'; set: Partial<AvatarLife> }
  /**
   * Say something in a few words over its head: "Build passed", "3 tests
   * failing", "Back in five". Plain text, shown in a small bubble; anything
   * past `MAX_SPEECH_CHARS` characters is cut. It stays for `ms` (left out,
   * a time that suits its length), the latest one replaces the one before,
   * and `hush` takes it away early. It is not a state: whatever the agent is
   * doing carries on underneath. With an `emotion` it acts the feeling out as
   * it speaks: proud for "Tests passed", nervous for "2 failing".
   */
  | { type: 'say'; text: string; ms?: number; emotion?: EmotionId }
  /** Take away what it is saying, or the answer it has finished giving. */
  | { type: 'hush' }

  // ── Talking with it: a voice in, an answer out ──────────────────────────
  // For a host that wires a microphone and a model of its own to the avatar
  // (`createConversation` in talk.ts sends all of these for you). An
  // exchange is: it listens, it thinks, it answers. `id` names the exchange:
  // give every event of one exchange the same id, and events that arrive late
  // for an exchange that is over are ignored instead of starting it again.
  /** The microphone is open: it turns to the user and listens. Begins a new exchange, ending any before it. */
  | { type: 'listen_start'; id?: string }
  /** How loud the voice is right now, 0 to 1. Send it as often as you like while it listens. */
  | { type: 'listen_level'; level: number; id?: string }
  /** What has been heard so far: the words as they are recognised, the whole of them each time. */
  | { type: 'heard'; text: string; id?: string }
  /** The microphone is closed. `text` is what was heard in the end; an empty text ends the exchange, since nothing was said. */
  | { type: 'listen_end'; text?: string; id?: string }
  /** An answer is being worked out: it thinks. */
  | { type: 'answer_start'; id?: string }
  /**
   * The answer so far: the whole of it each time, not only what is new, so an
   * event that is lost or sent twice does no harm.
   */
  | { type: 'answer'; text: string; id?: string }
  /** The answer is complete; `text` is the whole of it, if it was not all sent already. An `emotion` is acted out as it finishes. */
  | { type: 'answer_end'; text?: string; emotion?: EmotionId; id?: string }
  /** The exchange is over without an answer: it was cancelled, or (`problem`) something went wrong. */
  | { type: 'talk_end'; id?: string; problem?: boolean }
  /** Enter the powered-up form, for example while a max-effort mode is on. */
  | { type: 'power_up' }
  | { type: 'power_down' }
  /**
   * Put the avatar to sleep now (window blurred, screen locked). Anything
   * from a person wakes it: typing, a message, a poke, an answer. The agent
   * working by itself does not: its states show while they last, and then it
   * goes back to sleep.
   */
  | { type: 'sleep' }
  /** Forget the session and return to idle (new session). `offline` stays: it is about the network, and `online` clears it. */
  | { type: 'reset' }

  // ── Play. The React component sends these itself. ───────────────────────
  | { type: 'poke'; dir?: number }
  | { type: 'pet' }
  | { type: 'flick' };

export type NeedsReason = 'approval' | 'question';

/** The longest thing it will say: a bubble over its head is for a few words, not a paragraph. */
export const MAX_SPEECH_CHARS = 140;

/** Where an exchange with the user has got to: it listens, it thinks, it answers. */
export type TalkPhase = 'listening' | 'thinking' | 'speaking';

/** The longest answer it will show. A model's answer may be longer; the host has the whole of it. */
export const MAX_ANSWER_CHARS = 600;

/** Feelings it can act out on request. */
export const EMOTIONS = [
  'joy',
  'laugh',
  'love',
  'proud',
  'determined',
  'greet',
  'yes',
  'no',
  'shock',
  'confused',
  'nervous',
  'embarrassed',
  'sad',
  'cry',
  'angry',
  'sleepy',
  'relieved',
  'smug',
  'curious',
  'bored',
  'awe',
  'disgust',
  'mischief',
  'grateful',
  'excited',
  'scared',
  'sulk',
  'shy',
  'exhausted',
  'panic',
] as const;
export type Emotion = (typeof EMOTIONS)[number];
/** A feeling as a host names it: one of `EMOTIONS`, or one a pack registered (`registerFeelings`). */
export type EmotionId = Emotion | (string & {});

/** How long each feeling takes to act out, unless the event says otherwise. */
export const EMOTION_MS: Record<Emotion, number> = {
  joy: 1_700,
  laugh: 2_000,
  love: 2_300,
  proud: 2_000,
  determined: 1_800,
  greet: 1_700,
  yes: 1_000,
  no: 1_100,
  shock: 1_400,
  confused: 2_200,
  nervous: 2_200,
  embarrassed: 2_200,
  sad: 2_400,
  cry: 2_600,
  angry: 2_200,
  sleepy: 2_500,
  relieved: 2_400,
  smug: 2_200,
  curious: 2_400,
  bored: 2_800,
  awe: 2_600,
  disgust: 2_000,
  mischief: 2_400,
  grateful: 2_400,
  excited: 2_000,
  scared: 2_000,
  sulk: 2_600,
  shy: 2_400,
  exhausted: 2_800,
  panic: 2_000,
};

/**
 * What acting a built-in feeling does to its inner life: `cheer` lifts its
 * spirits as joy does, `sadden` lowers them as sadness does. A feeling not
 * here leaves them be. A pack's feeling says for itself (`FeelingDef.lifts`).
 */
export const EMOTION_LIFTS: Readonly<Partial<Record<Emotion, 'cheer' | 'sadden'>>> = {
  joy: 'cheer',
  laugh: 'cheer',
  love: 'cheer',
  proud: 'cheer',
  yes: 'cheer',
  sad: 'sadden',
  cry: 'sadden',
  angry: 'sadden',
  no: 'sadden',
};

/** Little things it does for itself when nothing needs it. */
export const PASTIMES = [
  'coffee',
  'cookie',
  'game',
  'gum',
  'comic',
  'music',
  'plane',
  'stretch',
  'juggle',
  'doze',
  'sneeze',
  'bubbles',
  'selfie',
  'balloon',
  'umbrella',
  'dance',
  'hiccup',
  'meditate',
  'workout',
  'butterfly',
  'plant',
  'stargaze',
  'squeeze',
  'teeth',
  'noodles',
  // Pack A.
  'movie',
  'fishing',
  'kite',
  'painting',
  'cards',
  'magic',
  'tea',
  // Pack B.
  'origami',
  'yoyo',
  'cube',
  'cat',
  'icecream',
  'karaoke',
  'soccer',
] as const;

/** The mood a pastime is played in: it changes the pace, the face and what drifts off it. */
export const PASTIME_MOODS = ['easy', 'cheerful', 'sleepy', 'grumpy', 'dreamy', 'hyper'] as const;
export type PastimeMood = (typeof PASTIME_MOODS)[number];
export type PastimeName = (typeof PASTIMES)[number];
/** A pastime as a host names it: one of `PASTIMES`, or one a pack registered (`registerPastimes`). */
export type PastimeId = PastimeName | (string & {});

/** The looping state the avatar is in. Exactly one at a time. */
export type BaseState =
  | 'sleeping'
  | 'idle'
  | 'watching'
  | 'thinking'
  | 'streaming'
  | 'working'
  | 'compacting'
  | 'offline'
  | 'needs_input';

/** A short one-shot layered over the base state. */
export type ReactionType =
  | 'ack'
  | 'done'
  | 'failed'
  | 'tool_failed'
  | 'celebrate'
  | 'poke'
  | 'pet'
  | 'dizzy'
  | 'wake'
  | 'express';

/** A tool call or subagent as the renderer sees it. */
export interface Tracked {
  id: string;
  kind: ToolKind;
  /** The prop named for this call, if any. */
  prop: string | null;
  since: number;
  /** Set once it has finished; it stays listed briefly so fast calls are visible. */
  endedAt: number | null;
  failed: boolean;
}

/** Discrete state. Changes identity only when something below changes. */
export interface AvatarSnapshot {
  state: BaseState;
  reaction: ReactionType | null;
  /** The feeling being acted out while the reaction is `express`, or null. */
  emotion: EmotionId | null;
  toolCount: number;
  subagentCount: number;
  needsReason: NeedsReason | null;
  /** In the powered-up form. Sits on top of whatever state it is in. */
  powered: boolean;
  /** How it is, in a word: follows how the session has been going. */
  mood: LifeMood;
  /** What it is saying over its head (see the `say` event), or null. */
  speech: string | null;
  /** Where an exchange with the user has got to (see `listen_start`), or null when there is none. */
  talk: TalkPhase | null;
  /** The words of that exchange to show: what has been heard while it listens, the answer while it speaks. */
  talkText: string | null;
  /** True while an answer is still arriving; false once it is whole (and when there is no answer). */
  talkStreaming: boolean;
}

/** Everything the renderer needs for one frame, including continuous values. */
export interface AvatarView extends AvatarSnapshot {
  now: number;
  /** When what it is saying began and when it goes; 0 when it is saying nothing. */
  speechSince: number;
  speechUntil: number;
  /** When the present part of the exchange began; 0 when there is none. */
  talkSince: number;
  /** How loud the voice is, 0 to 1, falling away quickly once the levels stop coming. */
  talkLevel: number;
  stateSince: number;
  reactionSince: number;
  reactionUntil: number;
  tools: readonly Tracked[];
  subagents: readonly Tracked[];
  /** Kind of the most recently started tool that is still running. */
  toolKind: ToolKind | null;
  /** The prop named by the newest running tool call, if it named one. */
  toolProp: string | null;
  needsSince: number | null;
  /** 0..1. Rises on real agent events and decays, so a stall looks like a stall. */
  energy: number;
  turnSince: number | null;
  /** Last time the user or the agent did anything. */
  lastActivityAt: number;
  /** 0..1. Climbs over the last stretch before the avatar falls asleep. */
  drowsiness: number;
  /** 0..1. How briskly the user is typing right now. */
  typing: number;
  /** When the power-up or power-down began. */
  poweredSince: number;
  /** The feeling being acted out while the reaction is `express`. */
  emotion: EmotionId | null;
  /** The last request to play a pastime: which (null for any), and when. */
  pastimeAsk: {
    name: PastimeId | null;
    version: string | null;
    mood: PastimeMood | null;
    feeling: EmotionId | 'none' | null;
    at: number;
  } | null;
  /** The last request for a superpower: which (null for one at random), and when. */
  superAsk: { name: string | null; at: number } | null;
  /** -1..1, horizontal direction of the last poke. */
  pokeDir: number;
  /** Its inner life: spirits, stress and fatigue, as they stand now. */
  life: AvatarLife;
  /** Local time of day, 0..24, and the date as `yyyy-mm-dd`. */
  hour: number;
  day: string;
}
