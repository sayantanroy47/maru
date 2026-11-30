/**
 * Everything that can be changed about the avatar without touching code:
 * colours, how it is drawn, and how it behaves. All of it is optional; the
 * defaults are the designed character.
 */

import { PASTIMES, type PastimeName, type ToolKind } from './events';
import type { SleepStyle } from './sleepwear';
import type { PropRegistry } from './props';
import type { WearableId } from './shapes';
import { addedPalette, addedPaletteNames, addedPersonality, addedPersonalityNames } from './registry';
import { NOTHING_WORN, WEAR_SLOTS, outfitNamed, type OutfitId, type Wearing } from './wardrobe';

/** What can trail behind it. */
export const TRAILING = ['none', 'scarf', 'cape', 'ribbon'] as const;
export type TrailingName = (typeof TRAILING)[number];

/** What it may wear while a superpower plays: the move's costume, nothing, or its own clothes. */
export const SUPERPOWER_WEAR = ['costume', 'bare', 'own'] as const;
export type SuperpowerWear = (typeof SUPERPOWER_WEAR)[number];

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

// ── colours ─────────────────────────────────────────────────────────────────

/** Any CSS colour. Each maps to a `--maru-*` custom property. */
export interface AvatarColors {
  /** The signature colour: the body in every normal state. */
  body: string;
  eye: string;
  /** Eye colour while the body is the attention colour. */
  eyeOnAttention: string;
  /** Body colour when blocked on the user. */
  attention: string;
  /** Body colour when a turn fails; also failed electrons. */
  error: string;
  /** Body colour when offline or rate limited. */
  muted: string;
  /** Electrons, rings, and most emotes. Defaults to the text colour. */
  ink: string;
  /** The darker tone of the two-tone shading. Defaults to a mix of the body colour. */
  shade: string;
  /** The small highlight. Defaults to a mix of the body colour. */
  highlight: string;
  blush: string;
  /** Hearts. */
  love: string;
  /** Sparkles and dizzy stars. */
  spark: string;
  /** Sweat drops. */
  drop: string;
  shadow: string;
  /** Lines around symbols, props and wearables. */
  outline: string;
  /** White parts: the shout bubble behind ! and ?, book pages. */
  paper: string;
  /** Main colour of whatever it is wearing. */
  wear: string;
  wearAccent: string;
  /** Body and aura colour while powered up. */
  power: string;
  /** The bright core of the aura, and lightning. */
  powerCore: string;
  mouth: string;
}

export const COLOR_VARIABLES: Record<keyof AvatarColors, string> = {
  body: '--maru-body',
  eye: '--maru-eye',
  eyeOnAttention: '--maru-eye-on-attention',
  attention: '--maru-attention',
  error: '--maru-error',
  muted: '--maru-muted',
  ink: '--maru-ink',
  shade: '--maru-shade',
  highlight: '--maru-highlight',
  blush: '--maru-blush',
  love: '--maru-love',
  spark: '--maru-spark',
  drop: '--maru-drop',
  shadow: '--maru-shadow',
  outline: '--maru-outline',
  paper: '--maru-paper',
  wear: '--maru-wear',
  wearAccent: '--maru-wear-accent',
  power: '--maru-power',
  powerCore: '--maru-power-core',
  mouth: '--maru-mouth',
};

/** Ready-made colour sets. Pass one by name, or spread and override. */
export const PALETTES = {
  classic: { body: '#4f6ef7' },
  violet: { body: '#8257e6' },
  mint: { body: '#12a594', blush: '#ffd0a8' },
  // Its clothes are indigo: the usual red would run into the body.
  rose: { body: '#e5487a', blush: '#ffd1dc', love: '#ffe0ea', error: '#8f1d1d', wear: '#3443a8' },
  graphite: { body: '#3b4150', blush: '#ff8fb1' },
  sun: {
    body: '#f7b500',
    eye: '#2b1b04',
    attention: '#ff6a3d',
    eyeOnAttention: '#2b1b04',
    blush: '#ff8a5c',
    spark: '#ffffff',
  },
} as const satisfies Record<string, Partial<AvatarColors>>;

export type PaletteName = keyof typeof PALETTES;

/** A palette as a host names it: one of `PALETTES`, or one a pack registered (`registerPalettes`). */
export type PaletteId = PaletteName | (string & {});

/** The colours of the palette by that name, built in or from a pack, or null for any other name. */
export function paletteNamed(name: unknown): Partial<AvatarColors> | null {
  if (typeof name !== 'string') return null;
  if (Object.hasOwn(PALETTES, name)) return PALETTES[name as PaletteName];
  return addedPalette(name)?.colors ?? null;
}

const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[];
let paletteSeen: readonly string[] | null = null;
let paletteAll: readonly PaletteId[] = PALETTE_NAMES;

/** Every palette: the built-in ones in `PALETTES` order, then those packs added. The same array until one is added. */
export function paletteNames(): readonly PaletteId[] {
  const added = addedPaletteNames();
  if (added !== paletteSeen) {
    paletteSeen = added;
    paletteAll = added.length === 0 ? PALETTE_NAMES : [...PALETTE_NAMES, ...added];
  }
  return paletteAll;
}

// ── look ────────────────────────────────────────────────────────────────────

export interface AvatarLook {
  /**
   * `cel`: flat two-tone shading whose shaded crescent moves with state.
   * `flat`: one solid colour. `soft`: a smooth gradient, the roundest look.
   */
  shading: 'cel' | 'flat' | 'soft';
  /** How far the shaded crescent reaches in `cel` shading. 0 hides it. */
  shadeDepth: number;
  /** The small highlight chip. */
  highlight: boolean;
  /** The contact shadow under the body. */
  shadow: boolean;
  /** Cheeks colour when it is pleased. */
  blush: boolean;
  /** Rings that pulse outward on send, done and needs-you. */
  ripples: boolean;
  /** The loop lines. */
  rings: boolean;
  /** Dots for tool calls and subagents. */
  electrons: boolean;
  /** Short trails behind fast electrons. */
  trails: boolean;
  /** 0..1: how much the silhouette changes shape with state. 0 keeps a circle. */
  morph: number;
  /** Eye thickness, in avatar units (the body's radius is 26). */
  eyeWidth: number;
  /** Eye height when open. */
  eyeHeight: number;
  /** Distance from the centre line to each eye. */
  eyeSpacing: number;
  /** Vertical position of the eyes. Negative is higher. */
  eyeY: number;
  /** Degrees both eyes lean at rest. */
  eyeLean: number;
  /** How far the eyes travel when looking around. 1 is the designed amount. */
  eyeReach: number;
  /**
   * `anime`: dark glossy eyes with white glints. `glow`: solid light eyes, like a
   * screen.
   */
  eyeStyle: 'anime' | 'glow';
  /**
   * What it wears, slot by slot: one thing, or `none`, on its `head`, its
   * `face`, over its `body` and on its `back`. Each takes
   * a name from `WARDROBE` for that slot, or one a pack
   * registered there (`registerWearables`); a name that does not belong in
   * the slot is worn as nothing. Set only the slots you mean to change.
   */
  wear: Wearing;
  /**
   * A ready-made outfit (`OUTFITS`, or one a pack registered): one pick for
   * every slot and for what trails behind. It is where the slots start from,
   * so `wear` and `trailing` given beside it change single pieces of it.
   */
  outfit: OutfitId | 'none';
  /**
   * The older single choice: one thing to wear, worn in the slot it belongs
   * to. It fills that slot when `wear` leaves it empty. Its eyes always stay
   * readable.
   */
  wearable: WearableId;
  /**
   * Something that trails behind it and swings as it moves: a scarf, a cape,
   * a ribbon. It hangs from the body on a short chain, so every hop,
   * lean and landing shows in it a moment later.
   */
  trailing: TrailingName;
  /** Size of held props. They are drawn oversized on purpose; 1 is the designed size. */
  propScale: number;
  /** Holds a prop for what the agent is doing: book, magnifier, pencil, wrench, globe. */
  activityProps: boolean;
  /**
   * Which prop goes with each kind of tool, where you want something other
   * than the usual: a name from `customProps`, a built-in prop, or `none`.
   * For example `{ other: 'gear' }` gives unrecognised tools your own prop.
   */
  kindProps: Partial<Record<ToolKind, string>>;
  /** Props for moments: party hat on celebrate, nightcap asleep, bandage after a failure. */
  momentProps: boolean;
  /** Little hands that appear to hold, wave and clap. */
  hands: boolean;
  /** Little feet that appear when it walks or jumps. */
  feet: boolean;
  /** A mouth that appears to yawn, gasp, shout and grin. */
  mouth: boolean;
}

// ── behaviour ───────────────────────────────────────────────────────────────

export interface AvatarEmotes {
  /** z z z while asleep. */
  sleep: boolean;
  /** ! or ? while blocked on the user. */
  attention: boolean;
  /** Sparkles on done and celebrate. */
  celebrate: boolean;
  /** Hearts when petted. */
  love: boolean;
  /** Stars circling when dizzy. */
  dizzy: boolean;
  /** A drop when something fails. */
  sweat: boolean;
  /** Notes when it whistles out of boredom. */
  music: boolean;
  /** A thought bubble while thinking. */
  thinking: boolean;
  /** Manga marks: anger vein, gloom lines, shock ticks, star and spiral eyes, nose bubble. */
  manga: boolean;
  /** Confetti on celebrate. */
  confetti: boolean;
  /** A lightbulb when a long think ends. */
  idea: boolean;
  /** Manga sound effects, lettered in katakana: ゴゴゴ, ドンッ, ガーン. */
  sfx: boolean;
}

export interface AvatarBehavior {
  /** Size of every movement. 0 is nearly still, 1 is designed, up to about 1.5. */
  motion: number;
  /** Springiness. 0 settles without overshoot, 1 is designed, 1.5 is rubbery. */
  bounce: number;
  /**
   * How soft its body is. It squashes when it lands, ripples when it is
   * poked and lags behind when it is dragged or thrown. 0 is a rigid ball, 1
   * is designed, 1.5 is a water balloon. Reduced motion holds it still.
   */
  jelly: number;
  /**
   * How quickly the face moves from one expression to the next. 0 eases over
   * about half a second with no overshoot; 1 snaps, the way limited anime does.
   */
  snap: number;
  /** How often it fidgets when idle or bored. 0 never, 1 designed, 2 twice as often. */
  fidgets: number;
  /** Gets visibly bored when the agent is busy but nothing arrives for a long while. */
  boredom: boolean;
  /** Blink frequency. 1 is designed. */
  blinkRate: number;
  /** Perks up when the pointer is over it. */
  hover: boolean;
  /** Idle gaze jumps between points like real eyes, rather than drifting. */
  saccades: boolean;
  /**
   * How loud "needs you" is. 0.4 is a modest badge, 1 is a big ! in a shout
   * bubble with a wave, 1.5 is theatrical. Let each person set this.
   */
  attention: number;
  /** How much it strolls along its ledge when idle. 0 stays put. Needs a perch. */
  roam: number;
  /** Shows the power-up transformation on `power_up`. Off ignores those events. */
  powerUp: boolean;
  /**
   * How long a quiet stretch has to be before boredom starts to show: the
   * agent is busy but nothing is arriving. It builds from there and is
   * complete at three times this. The length of the run does not matter; a
   * run that stays busy never bores it.
   */
  boredAfterMs: number;
  /** When blocked on the user: delay before the first wave. */
  needsFirstWaveMs: number;
  /** When blocked on the user: delay before waves start repeating. */
  needsRepeatFromMs: number;
  /** When blocked on the user: gap between repeated waves. */
  needsRepeatEveryMs: number;
  emotes: AvatarEmotes;
  /**
   * Pastimes: every so often it does something for itself, picked at random:
   * sips a coffee, eats a cookie, plays a handheld, blows a gum bubble, reads
   * a comic, listens to a song, throws a paper plane, stretches, juggles,
   * nods off for a second, sneezes, blows bubbles, takes a selfie, and more.
   * While idle (waking from a nap for one when it is due, see
   * `pastimeWakeMs`), or while waiting on work that has gone quiet.
   */
  pastimes: boolean;
  /**
   * How long after the last sign of anyone (an agent event, typing, the
   * pointer) it still wakes from a nap when a pastime is due: it stirs, does
   * its thing, and dozes off again. Past this it sleeps on until someone is
   * back. 0: never wakes for one, so a quiet spell is all sleep. Default 1 hour.
   */
  pastimeWakeMs: number;
  /** The shortest wait between two pastimes. Default 15 minutes. */
  pastimeEveryMs: number;
  /** Up to this much more, at random, on top of that. Default 5 minutes. */
  pastimeJitterMs: number;
  /**
   * Which pastimes may be picked: every built-in one by name, and any a pack
   * registered, which is on unless it is set to false here.
   */
  pastimeKinds: Record<PastimeName, boolean> & { [name: string]: boolean | undefined };
  /**
   * Mix feelings into pastimes. Each pastime has several versions with their
   * own outcome (the game is won or lost, the coffee is good or too hot), is
   * played in a mood picked at random, and ends on a feeling that follows from
   * what happened. Off always plays the version where things go well, plainly.
   */
  pastimeFeelings: boolean;
  /**
   * Let its inner life show: how the session has been going (pleased after
   * turns that finish, wound up after failures, worn out after long work)
   * colours how it idles, which pastime it reaches for and in what mood.
   * Off, it is the same every time.
   */
  life: boolean;
  /**
   * Follow the time of day: coffee and stretches in the morning, stargazing
   * and yawns at night, a moon over it while it sleeps, and a hello the first
   * time it sees you each day.
   */
  dayNight: boolean;
  /**
   * Superpowers: spectacular special moves, performed when asked for (a
   * right-click or Alt+click on the avatar, or a `superpower` event). Off by
   * default; nothing ever plays by itself.
   */
  superpowers: boolean;
  /**
   * How big, in pixels, the avatar the superpowers were framed for. A wide
   * shot pulls the camera back so a far target or a giant fits; on an avatar
   * smaller than this it pulls back only as far as keeps the picture the size
   * it was framed at, and never shrinks the avatar below its own size, so a
   * small avatar stays readable in a wide shot. Lower keeps a small avatar's
   * superpowers more compact; 0 leaves every shot exactly as framed.
   */
  superpowerStage: number;
  /**
   * What it wears while a superpower plays. `costume`: its own clothes go in
   * a puff and it wears what the move dresses it in (`SuperpowerDef.costume`),
   * or nothing when the move has no costume; its own clothes come back when
   * the move ends. `bare`: its clothes come off and no costume goes on.
   * `own`: it keeps its own clothes on throughout.
   */
  superpowerWear: SuperpowerWear;
  /**
   * How it sleeps in what it wears. `plain`: a nightcap takes the place of a
   * hat and nothing else changes. `settled`: every piece settles in its own
   * way (a hat slides low, glasses slip, wings fold, what it carries is put
   * down, a cape becomes its blanket) and the nightcap is for a bare head.
   * `signature`: as `settled`, and a few whole outfits sleep in a way of
   * their own (`SIGNATURE_SLEEPS`).
   */
  sleepStyle: SleepStyle;
}

export interface AvatarConfig {
  look: AvatarLook;
  behavior: AvatarBehavior;
  /** Props you drew yourself, by name. See `defineProps`. */
  customProps: PropRegistry;
}

/** Changes to the look: any of its settings, and any of the slots of `wear`. */
export type LookOverrides = Partial<Omit<AvatarLook, 'wear'>> & { wear?: Partial<Wearing> };

/** What `resolveConfig` accepts on top of a personality. */
export type ConfigOverrides = DeepPartial<Omit<AvatarConfig, 'customProps'>> & { customProps?: PropRegistry };

export const DEFAULT_CONFIG: AvatarConfig = {
  customProps: {},
  look: {
    shading: 'cel',
    shadeDepth: 1,
    highlight: true,
    shadow: true,
    blush: true,
    ripples: true,
    rings: true,
    electrons: true,
    trails: true,
    morph: 1,
    eyeWidth: 8.4,
    eyeHeight: 19,
    eyeSpacing: 10.4,
    eyeY: -2.5,
    eyeLean: 7,
    eyeReach: 1,
    eyeStyle: 'anime',
    wear: NOTHING_WORN,
    outfit: 'none',
    wearable: 'none',
    trailing: 'none',
    propScale: 1,
    activityProps: true,
    kindProps: {},
    momentProps: true,
    hands: true,
    feet: true,
    mouth: true,
  },
  behavior: {
    motion: 1,
    bounce: 1,
    jelly: 1,
    snap: 0.35,
    fidgets: 1,
    boredom: true,
    blinkRate: 1,
    hover: true,
    saccades: true,
    attention: 1,
    roam: 1,
    pastimes: true,
    pastimeEveryMs: 900_000,
    pastimeWakeMs: 3_600_000,
    pastimeJitterMs: 300_000,
    pastimeKinds: Object.fromEntries(PASTIMES.map((name) => [name, true])) as Record<PastimeName, boolean>,
    pastimeFeelings: true,
    life: true,
    dayNight: true,
    superpowers: false,
    superpowerStage: 110,
    superpowerWear: 'costume',
    sleepStyle: 'signature',
    powerUp: true,
    boredAfterMs: 120_000,
    needsFirstWaveMs: 20_000,
    needsRepeatFromMs: 60_000,
    needsRepeatEveryMs: 12_000,
    emotes: {
      sleep: true,
      attention: true,
      celebrate: true,
      love: true,
      dizzy: true,
      sweat: true,
      music: true,
      thinking: true,
      manga: true,
      confetti: true,
      idea: true,
      sfx: true,
    },
  },
};

/** Named temperaments: starting points for `behavior`. */
export const PERSONALITIES = {
  /** Honest status and little else. */
  calm: {
    behavior: {
      motion: 0.6,
      bounce: 0.3,
      jelly: 0.35,
      snap: 0.1,
      fidgets: 0,
      boredom: false,
      hover: false,
      attention: 0.4,
      roam: 0,
      pastimes: false,
      life: false,
      dayNight: false,
      superpowers: false,
      emotes: {
        celebrate: false,
        love: false,
        dizzy: false,
        music: false,
        manga: false,
        confetti: false,
        idea: false,
        sfx: false,
        thinking: false,
      },
    },
  },
  /** The designed character. */
  balanced: {},
  /** Bigger, bouncier, busier. */
  playful: {
    behavior: {
      motion: 1.25,
      bounce: 1.4,
      jelly: 1.3,
      snap: 0.65,
      fidgets: 1.9,
      attention: 1.3,
      roam: 1.6,
      pastimeEveryMs: 480_000,
      pastimeJitterMs: 240_000,
      emotes: { thinking: true },
    },
  },
} as const satisfies Record<string, ConfigOverrides>;

export type PersonalityName = keyof typeof PERSONALITIES;

/** A temperament as a host names it: one of `PERSONALITIES`, or one a pack registered (`registerPersonalities`). */
export type PersonalityId = PersonalityName | (string & {});

/** The temperament by that name, built in or from a pack, or null for any other name. */
export function personalityNamed(name: unknown): ConfigOverrides | null {
  if (typeof name !== 'string') return null;
  if (Object.hasOwn(PERSONALITIES, name)) return PERSONALITIES[name as PersonalityName];
  return addedPersonality(name) ?? null;
}

const PERSONALITY_NAMES = Object.keys(PERSONALITIES) as PersonalityName[];
let personalitySeen: readonly string[] | null = null;
let personalityAll: readonly PersonalityId[] = PERSONALITY_NAMES;

/** Every temperament: the built-in ones in `PERSONALITIES` order, then those packs added. The same array until one is added. */
export function personalityNames(): readonly PersonalityId[] {
  const added = addedPersonalityNames();
  if (added !== personalitySeen) {
    personalitySeen = added;
    personalityAll = added.length === 0 ? PERSONALITY_NAMES : [...PERSONALITY_NAMES, ...added];
  }
  return personalityAll;
}

/** Defaults, then a personality, then your own overrides. */
export function resolveConfig(
  personality: PersonalityId = 'balanced',
  overrides: ConfigOverrides = {},
): AvatarConfig {
  // An unknown name (from untyped JS, stored JSON, or a pack not loaded) falls back to the balanced preset, so a bad value cannot throw during render.
  const preset: ConfigOverrides = personalityNamed(personality) ?? PERSONALITIES.balanced;
  // Overrides read from JSON may be null, so treat anything that is not an object as no overrides.
  const own: ConfigOverrides = overrides && typeof overrides === 'object' ? overrides : {};
  return {
    customProps: own.customProps ?? DEFAULT_CONFIG.customProps,
    look: resolveLook(preset.look, own.look),
    behavior: {
      ...DEFAULT_CONFIG.behavior,
      ...defined(preset.behavior),
      ...defined(own.behavior),
      emotes: {
        ...DEFAULT_CONFIG.behavior.emotes,
        ...defined(preset.behavior?.emotes),
        ...defined(own.behavior?.emotes),
      },
      pastimeKinds: {
        ...DEFAULT_CONFIG.behavior.pastimeKinds,
        ...defined(preset.behavior?.pastimeKinds),
        ...defined(own.behavior?.pastimeKinds),
      },
    },
  };
}

/**
 * The look: defaults, then the outfit asked for, then the choices of the
 * preset and of the caller. An outfit is only where the slots start from, so
 * a slot or a `trailing` given beside it wins.
 */
function resolveLook(preset: ConfigOverrides['look'], own: ConfigOverrides['look']): AvatarLook {
  const mine = defined(own);
  const base = defined(preset);
  const name = mine.outfit ?? base.outfit ?? DEFAULT_CONFIG.look.outfit;
  const outfit = outfitNamed(name);
  const wear: Wearing = { ...NOTHING_WORN };
  if (outfit) for (const slot of WEAR_SLOTS) wear[slot] = outfit[slot];
  for (const given of [base.wear, mine.wear]) {
    // Stored JSON may hold anything here: only the string slots of an object count.
    if (given === null || typeof given !== 'object') continue;
    for (const slot of WEAR_SLOTS) {
      const value = (given as Partial<Wearing>)[slot];
      if (typeof value === 'string') wear[slot] = value;
    }
  }
  // Stored JSON again: anything but an object here would throw on every frame a tool runs.
  const kindProps = [mine.kindProps, base.kindProps].find((given) => given !== null && typeof given === 'object' && !Array.isArray(given));
  return {
    ...DEFAULT_CONFIG.look,
    ...(outfit ? { trailing: outfit.trailing } : null),
    ...base,
    ...mine,
    outfit: outfit ? (name as OutfitId) : 'none',
    wear,
    kindProps: kindProps ?? DEFAULT_CONFIG.look.kindProps,
  } as AvatarLook;
}

function defined<T extends object>(value: T | undefined | null): Partial<T> {
  const out: Partial<T> = {};
  if (!value || typeof value !== 'object') return out;
  for (const key of Object.keys(value) as (keyof T)[]) {
    if (value[key] !== undefined) out[key] = value[key];
  }
  return out;
}
