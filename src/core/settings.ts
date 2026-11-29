/**
 * Everything a person can choose about their avatar, as one plain object, and
 * the table of controls a settings screen is built from. Nothing here needs
 * React: a panel written in any toolkit can use these to read, validate and
 * apply the same object.
 */

import {
  PALETTES,
  PERSONALITIES,
  paletteNamed,
  resolveConfig,
  type AvatarBehavior,
  type AvatarColors,
  type AvatarConfig,
  type AvatarEmotes,
  type AvatarLook,
  type DeepPartial,
  type PaletteId,
  type PaletteName,
  type PersonalityId,
  type PersonalityName,
  TRAILING,
  type TrailingName,
} from './config';
import type { EngineOptions } from './engine';
import { PASTIMES, type PastimeId } from './events';
import { isPackName } from './registry';
import { NOTHING_WORN, WARDROBE, WEAR_SLOTS, outfitNamed, slotOf, type OutfitId, type WearId, type WearSlot, type Wearing } from './wardrobe';

// ── the object ──────────────────────────────────────────────────────────────

/** The parts of the look that fine tuning can change. */
export type FineLook = Omit<AvatarLook, 'eyeStyle' | 'shading' | 'wear' | 'outfit' | 'wearable' | 'trailing' | 'kindProps'>;
/** The parts of the behaviour that fine tuning can change. */
export type FineBehavior = Pick<
  AvatarBehavior,
  | 'bounce'
  | 'jelly'
  | 'snap'
  | 'fidgets'
  | 'boredom'
  | 'blinkRate'
  | 'hover'
  | 'saccades'
  | 'roam'
  | 'boredAfterMs'
  | 'pastimeWakeMs'
  | 'superpowerStage'
  | 'superpowerWear'
  | 'sleepStyle'
  | 'needsFirstWaveMs'
  | 'needsRepeatFromMs'
  | 'needsRepeatEveryMs'
>;
/** The emotes fine tuning can switch. Lettering and manga marks have switches of their own. */
export type FineEmotes = Omit<AvatarEmotes, 'sfx' | 'manga'>;

/**
 * Fine tuning: only what the person has changed. A key that is absent means
 * "whatever the palette and the temperament say".
 */
export interface AvatarFineTuning {
  /** Single colours on top of the palette, as hex. */
  colors: Partial<AvatarColors>;
  look: Partial<FineLook>;
  behavior: Partial<FineBehavior>;
  emotes: Partial<FineEmotes>;
}

export interface AvatarSettings {
  /** The shape's version, written by `sanitizeSettings`; hosts store it with the rest and need not set it. */
  version: number;
  /** Show it at all. */
  enabled: boolean;
  /** Body size in CSS pixels, 28 to 96. */
  size: number;
  /** Status only: no play, no pastimes, quiet. */
  calm: boolean;
  palette: PaletteId;
  personality: PersonalityId;
  eyeStyle: AvatarLook['eyeStyle'];
  /** How the body is shaded: two-tone, one flat colour, or a soft gradient. */
  shading: AvatarLook['shading'];
  /**
   * What it wears, slot by slot: on its head, its face, over its body and
   * on its back. Each is a name from `WARDROBE`
   * for that slot, or one a pack registered there. A pack's wearable is kept
   * while that pack is not loaded, and worn as nothing until it is.
   */
  wear: Wearing;
  /** What trails behind it and swings as it moves: none, a scarf, a cape or a ribbon. */
  trailing: TrailingName;
  /** How loud "needs you" is: 0.4 quiet, 1 loud, 1.5 theatrical. */
  loudness: number;
  /** How much it moves: 0.4 subtle to 1.4 lively. */
  motion: number;
  /** Strolls along the composer when idle. */
  wander: boolean;
  /** Does things for itself now and then. */
  pastimes: boolean;
  /** Minutes between pastimes, 5 to 60. */
  pastimeEveryMin: number;
  /** Pastimes have outcomes, moods and feelings; off, each plays the same way. */
  stories: boolean;
  /** Its mood follows how the session has been going. */
  life: boolean;
  /** It follows the time of day. */
  dayNight: boolean;
  /** Pastimes switched off individually: built-in ones, then any from packs (kept while that pack is not loaded). */
  pastimesOff: PastimeId[];
  /** Lettered sound effects. */
  lettering: boolean;
  /** Manga marks: sweat drops, anger veins, the big ! and ?. */
  marks: boolean;
  /** The powered-up form for a max-effort mode. */
  powerUp: boolean;
  /** Superpowers: special moves on demand, with a right-click or Alt+click on the avatar. */
  superpowers: boolean;
  /** Still poses instead of animation: follow the system, always, or never. */
  reducedMotion: 'auto' | 'on' | 'off';
  /** Its eyes follow the pointer. */
  followPointer: boolean;
  /** It can be poked, petted, dragged and flicked. */
  touchable: boolean;
  /** Important changes are read out politely to screen readers. It applies in calm mode too: it is accessibility, not play. */
  announce: boolean;
  /** What the host tells it to say shows in a bubble over its head. It applies in calm mode too: a message from the host is information, not play. */
  speech: boolean;
  /** Minutes of nothing before it falls asleep, 1 to 120. An engine option: see `settingsToEngineOptions`. */
  sleepAfterMin: number;
  /** Everything else, changed one dial at a time. */
  fine: AvatarFineTuning;
  /** 0..1 along the composer: saved when it is dragged somewhere new. */
  align: number;
}

/**
 * The shape of the stored settings. It goes up when a stored object would
 * otherwise be read wrongly, and `migrateSettings` brings older ones up to it.
 */
export const SETTINGS_VERSION = 2;

export const DEFAULT_SETTINGS: AvatarSettings = {
  version: SETTINGS_VERSION,
  enabled: true,
  size: 44,
  calm: false,
  palette: 'classic',
  personality: 'balanced',
  eyeStyle: 'anime',
  shading: 'cel',
  wear: { ...NOTHING_WORN },
  trailing: 'none',
  loudness: 1,
  motion: 1,
  wander: true,
  pastimes: true,
  pastimeEveryMin: 15,
  stories: true,
  life: true,
  dayNight: true,
  pastimesOff: [],
  lettering: true,
  marks: true,
  powerUp: true,
  superpowers: false,
  reducedMotion: 'auto',
  followPointer: true,
  touchable: true,
  announce: true,
  speech: true,
  sleepAfterMin: 30,
  fine: { colors: {}, look: {}, behavior: {}, emotes: {} },
  align: 0.08,
};

// ── the controls ────────────────────────────────────────────────────────────

export type FineSectionName = 'colors' | 'face' | 'body' | 'around' | 'motion' | 'timing' | 'emotes';

/** The fine-tuning sections, in the order a panel shows them. */
export const FINE_SECTIONS: readonly { name: FineSectionName; title: string; hint: string }[] = [
  { name: 'colors', title: 'Colours', hint: 'Every colour, one at a time' },
  { name: 'face', title: 'Face', hint: 'Eye shape, gaze, blinking, blush and mouth' },
  { name: 'body', title: 'Body', hint: 'Shade depth, shape, hands and feet' },
  { name: 'around', title: 'Around it', hint: 'Props, rings, dots and ripples' },
  { name: 'motion', title: 'Motion', hint: 'Bounce, snap, fidgets and how it answers the pointer' },
  { name: 'timing', title: 'Timing', hint: 'When it sleeps, gets bored and waves at you' },
  { name: 'emotes', title: 'Emotes', hint: 'Which little symbols it may show' },
];

/**
 * Where a control's value lives. `colors`, `look`, `behavior` and `emotes` are
 * the sparse maps under `settings.fine`; `settings` is a key of the settings
 * object itself.
 */
export type FineGroup = keyof AvatarFineTuning | 'settings';

interface ControlBase {
  /** The path in the settings object, for example `fine.look.eyeWidth` or `reducedMotion`. */
  id: string;
  section: FineSectionName;
  group: FineGroup;
  /** The key inside the group. */
  name: string;
  label: string;
  hint?: string;
}

export type FineControl = ControlBase &
  (
    | { kind: 'toggle' }
    | {
        kind: 'range';
        /** Limits and step, in the unit shown to the person. */
        min: number;
        max: number;
        step: number;
        /** Stored value = shown value × scale. 60 000 shows milliseconds as minutes. */
        scale: number;
        /** Written after the number: `min`, `s`, `°`. */
        unit: string;
      }
    | { kind: 'choice'; options: readonly { value: string; label: string }[] }
    | { kind: 'color' }
  );

const idOf = (group: FineGroup, name: string): string => (group === 'settings' ? name : `fine.${group}.${name}`);

const toggle = (section: FineSectionName, group: FineGroup, name: string, label: string, hint?: string): FineControl => ({
  kind: 'toggle',
  id: idOf(group, name),
  section,
  group,
  name,
  label,
  hint,
});

const range = (
  section: FineSectionName,
  group: FineGroup,
  name: string,
  label: string,
  [min, max, step]: readonly [number, number, number],
  more: { hint?: string; scale?: number; unit?: string } = {},
): FineControl => ({
  kind: 'range',
  id: idOf(group, name),
  section,
  group,
  name,
  label,
  min,
  max,
  step,
  scale: more.scale ?? 1,
  unit: more.unit ?? '',
  hint: more.hint,
});

const color = (name: keyof AvatarColors, label: string, hint?: string): FineControl => ({
  kind: 'color',
  id: idOf('colors', name),
  section: 'colors',
  group: 'colors',
  name,
  label,
  hint,
});

const MINUTES = { scale: 60_000, unit: 'min' } as const;
const SECONDS = { scale: 1_000, unit: 's' } as const;

/**
 * Every fine-tuning control. A panel renders these in order, section by
 * section; `sanitizeSettings` validates against the same table, so the two
 * cannot drift apart.
 */
export const FINE_CONTROLS: readonly FineControl[] = [
  // Colours.
  color('body', 'Body'),
  color('shade', 'Shading', 'Follows the body colour until you pick one'),
  color('highlight', 'Highlight', 'Follows the body colour until you pick one'),
  color('eye', 'Eyes'),
  color('eyeOnAttention', 'Eyes when it needs you'),
  color('mouth', 'Mouth'),
  color('blush', 'Blush'),
  color('attention', 'Needs you'),
  color('error', 'Failed'),
  color('muted', 'Offline'),
  color('power', 'Power-up'),
  color('powerCore', 'Power-up core'),
  color('ink', 'Dots and rings', 'Follows the text colour until you pick one'),
  color('outline', 'Outlines'),
  color('paper', 'Paper white'),
  color('spark', 'Sparkles'),
  color('love', 'Hearts'),
  color('drop', 'Sweat drops'),
  color('shadow', 'Shadow'),
  color('wear', 'Wearable'),
  color('wearAccent', 'Wearable trim'),

  // Face.
  range('face', 'look', 'eyeWidth', 'Eye width', [3, 10, 0.2]),
  range('face', 'look', 'eyeHeight', 'Eye height', [6, 22, 0.5]),
  range('face', 'look', 'eyeSpacing', 'Eye spacing', [5, 13, 0.2]),
  range('face', 'look', 'eyeY', 'Eye position', [-10, 6, 0.5], { hint: 'Higher numbers sit lower on the face' }),
  range('face', 'look', 'eyeLean', 'Eye lean', [-25, 25, 1], { unit: '°' }),
  range('face', 'look', 'eyeReach', 'Gaze travel', [0, 1.5, 0.05], { hint: 'How far the eyes move when it looks around' }),
  range('face', 'behavior', 'blinkRate', 'Blinking', [0, 3, 0.05], { hint: '1 is natural, 0 hardly ever' }),
  toggle('face', 'look', 'blush', 'Blush'),
  toggle('face', 'look', 'mouth', 'Mouth'),
  toggle('face', 'behavior', 'saccades', 'Darting gaze'),

  // Body.
  range('body', 'look', 'shadeDepth', 'Shade depth', [0, 2, 0.05], { hint: 'How far the shaded crescent reaches' }),
  range('body', 'look', 'morph', 'Shape changing', [0, 1, 0.05], { hint: '0 keeps a perfect circle' }),
  toggle('body', 'look', 'highlight', 'Highlight'),
  toggle('body', 'look', 'shadow', 'Shadow'),
  toggle('body', 'look', 'hands', 'Hands'),
  toggle('body', 'look', 'feet', 'Feet'),

  // Around it.
  range('around', 'look', 'propScale', 'Prop size', [0.5, 1.5, 0.05]),
  toggle('around', 'look', 'activityProps', 'Tool props', 'Holds something for what the agent is doing'),
  toggle('around', 'look', 'momentProps', 'Moment props', 'Party hat, nightcap, bandage'),
  {
    kind: 'choice',
    id: idOf('behavior', 'sleepStyle'),
    section: 'around',
    group: 'behavior',
    name: 'sleepStyle',
    label: 'Asleep in its clothes',
    hint: 'Plain keeps everything on; Settled lets each piece settle for the night; Signature adds the outfits’ own sleeps',
    options: [
      { value: 'plain', label: 'Plain' },
      { value: 'settled', label: 'Settled' },
      { value: 'signature', label: 'Signature' },
    ],
  },
  toggle('around', 'look', 'rings', 'Rings'),
  toggle('around', 'look', 'electrons', 'Dots for tools'),
  toggle('around', 'look', 'trails', 'Trails'),
  toggle('around', 'look', 'ripples', 'Ripples'),

  // Motion.
  {
    kind: 'choice',
    id: idOf('settings', 'reducedMotion'),
    section: 'motion',
    group: 'settings',
    name: 'reducedMotion',
    label: 'Reduced motion',
    hint: 'Still poses instead of animation',
    options: [
      { value: 'auto', label: 'System' },
      { value: 'on', label: 'Always' },
      { value: 'off', label: 'Never' },
    ],
  },
  range('motion', 'behavior', 'bounce', 'Bounce', [0, 1.5, 0.05], { hint: '0 settles flat, 1.5 is rubbery' }),
  range('motion', 'behavior', 'jelly', 'Softness', [0, 1.5, 0.05], { hint: 'How much its body squashes and wobbles; 0 is a rigid ball' }),
  range('motion', 'behavior', 'snap', 'Snap', [0, 1, 0.05], { hint: '0 eases between faces, 1 snaps' }),
  range('motion', 'behavior', 'fidgets', 'Fidgets', [0, 3, 0.05], { hint: 'How often it fidgets when idle' }),
  range('motion', 'behavior', 'roam', 'Wandering range', [0, 3, 0.05], { hint: 'How much it strolls, when Wanders is on' }),
  toggle('motion', 'settings', 'followPointer', 'Follows your pointer'),
  toggle('motion', 'settings', 'touchable', 'Poke, pet and drag'),
  toggle('motion', 'behavior', 'hover', 'Perks up on hover'),
  toggle('motion', 'behavior', 'boredom', 'Gets bored'),
  range('motion', 'behavior', 'superpowerStage', 'Superpowers framed for', [0, 200, 10], {
    unit: 'px',
    hint: 'A smaller avatar keeps its own size in wide shots; 0 plays them exactly as written',
  }),
  {
    kind: 'choice',
    id: idOf('behavior', 'superpowerWear'),
    section: 'motion',
    group: 'behavior',
    name: 'superpowerWear',
    label: 'In a superpower it wears',
    hint: 'Its own clothes come back when the move ends',
    options: [
      { value: 'costume', label: 'The move’s costume' },
      { value: 'bare', label: 'Nothing' },
      { value: 'own', label: 'Its own clothes' },
    ],
  },

  // Timing.
  range('timing', 'settings', 'sleepAfterMin', 'Falls asleep after', [1, 120, 1], { unit: 'min', hint: 'Of nobody about and nothing happening' }),
  range('timing', 'behavior', 'boredAfterMs', 'Gets bored after', [0.5, 10, 0.5], { ...MINUTES, hint: 'Of the agent being busy with nothing arriving' }),
  range('timing', 'behavior', 'pastimeWakeMs', 'Wakes for pastimes', [0, 240, 15], {
    ...MINUTES,
    hint: 'For this long after anyone was about; 0 never',
  }),
  range('timing', 'behavior', 'needsFirstWaveMs', 'First wave', [5, 120, 5], { ...SECONDS, hint: 'After it starts needing you' }),
  range('timing', 'behavior', 'needsRepeatFromMs', 'Waves again from', [10, 300, 10], SECONDS),
  range('timing', 'behavior', 'needsRepeatEveryMs', 'Then every', [4, 60, 1], SECONDS),

  // Emotes.
  toggle('emotes', 'emotes', 'sleep', 'z z z'),
  toggle('emotes', 'emotes', 'attention', '! and ?'),
  toggle('emotes', 'emotes', 'thinking', 'Thought bubble'),
  toggle('emotes', 'emotes', 'idea', 'Idea bulb'),
  toggle('emotes', 'emotes', 'celebrate', 'Sparkles'),
  toggle('emotes', 'emotes', 'confetti', 'Confetti'),
  toggle('emotes', 'emotes', 'love', 'Hearts'),
  toggle('emotes', 'emotes', 'dizzy', 'Dizzy stars'),
  toggle('emotes', 'emotes', 'sweat', 'Sweat drop'),
  toggle('emotes', 'emotes', 'music', 'Whistled notes'),
];

/**
 * The colours the avatar's stylesheet falls back to when neither the palette
 * nor a `--maru-*` variable sets one. `null` follows something else: the body
 * colour, or the text colour.
 */
const COLOR_FALLBACKS: Record<keyof AvatarColors, string | null> = {
  body: '#4f6ef7',
  eye: '#161a3a',
  eyeOnAttention: '#2b1b04',
  attention: '#f5a524',
  error: '#e5484d',
  muted: '#7d828d',
  ink: null,
  shade: null,
  highlight: null,
  blush: '#ff86b0',
  love: '#ff5d8f',
  spark: '#ffc83d',
  drop: '#6cc3ff',
  shadow: '#000000',
  outline: '#17181f',
  paper: '#ffffff',
  wear: '#ff6b57',
  wearAccent: '#ffffff',
  power: '#25bfff',
  powerCore: '#e9fbff',
  mouth: '#3b1232',
};

// ── validation ──────────────────────────────────────────────────────────────

const PERSONALITY_NAMES = Object.keys(PERSONALITIES) as PersonalityName[];
const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[];
const EYE_STYLES: readonly AvatarLook['eyeStyle'][] = ['anime', 'glow'];
const SHADINGS: readonly AvatarLook['shading'][] = ['cel', 'flat', 'soft'];
const REDUCED: readonly AvatarSettings['reducedMotion'][] = ['auto', 'on', 'off'];
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const within = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const flag = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);
const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
/**
 * A built-in name, or a pack's: a pack's name is kept even when that pack is
 * not loaded, so the setting comes back when it is.
 */
const oneOfOrPack = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T | (string & {}) =>
  isPackName(value) ? value : oneOf(value, allowed, fallback);
/** How many of a stored list are looked at for packs' pastimes: enough for any real set of packs, and a bound on hostile input. */
const MAX_PACK_PASTIMES_OFF = 500;
/**
 * The pastimes switched off: the built-in ones in `PASTIMES` order, then any
 * from packs in the order stored. A pack's name is kept whether or not that
 * pack is loaded now, so a session without it does not forget the choice; it
 * is known by its form (see `PACK_NAME_PATTERN`), and anything else is dropped.
 */
function pastimesOff(stored: readonly unknown[]): PastimeId[] {
  const off: PastimeId[] = PASTIMES.filter((name) => stored.includes(name));
  for (const name of stored.slice(0, MAX_PACK_PASTIMES_OFF)) {
    if (isPackName(name) && !off.includes(name)) off.push(name);
  }
  return off;
}
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/** A stored fine-tuning value if it is usable, otherwise `undefined`. Numbers are clamped. */
function usable(control: FineControl, value: unknown): string | number | boolean | undefined {
  switch (control.kind) {
    case 'toggle':
      return typeof value === 'boolean' ? value : undefined;
    case 'range':
      return typeof value === 'number' && Number.isFinite(value)
        ? Math.min(control.max * control.scale, Math.max(control.min * control.scale, value))
        : undefined;
    case 'choice':
      return typeof value === 'string' && control.options.some((option) => option.value === value) ? value : undefined;
    case 'color':
      return typeof value === 'string' && HEX.test(value) ? value.toLowerCase() : undefined;
  }
}

function sanitizeFine(value: unknown): AvatarFineTuning {
  const from = record(value);
  const out: Record<keyof AvatarFineTuning, Record<string, unknown>> = { colors: {}, look: {}, behavior: {}, emotes: {} };
  for (const control of FINE_CONTROLS) {
    if (control.group === 'settings') continue;
    const kept = usable(control, record(from[control.group])[control.name]);
    if (kept !== undefined) out[control.group][control.name] = kept;
  }
  return out as unknown as AvatarFineTuning;
}

/** What is worn, read from storage: each slot a name that belongs there, or one from a pack, or nothing. */
function wornFrom(value: unknown): Wearing {
  const stored = record(value);
  const out: Wearing = { ...NOTHING_WORN };
  for (const slot of WEAR_SLOTS) {
    const name = stored[slot];
    // A pack's name is kept while its pack is not loaded (its place is not known yet); loaded, it must belong to this place.
    if (isPackName(name)) out[slot] = (slotOf(name) ?? slot) === slot ? name : 'none';
    else out[slot] = oneOf<WearId>(name, WARDROBE[slot], 'none');
  }
  return out;
}

/**
 * These settings dressed in a ready-made outfit (`OUTFITS`): every slot and
 * what trails behind, in one go. `none` takes everything off. A name that is
 * no outfit changes nothing.
 */
export function withOutfit(settings: AvatarSettings, name: OutfitId | 'none'): AvatarSettings {
  if (name === 'none') return { ...settings, wear: { ...NOTHING_WORN }, trailing: 'none' };
  const outfit = outfitNamed(name);
  if (!outfit) return settings;
  const wear = { ...NOTHING_WORN };
  for (const slot of WEAR_SLOTS) wear[slot] = outfit[slot];
  return { ...settings, wear, trailing: outfit.trailing };
}

/** These settings with one slot changed. */
export function withWear(settings: AvatarSettings, slot: WearSlot, name: WearId): AvatarSettings {
  return { ...settings, wear: { ...settings.wear, [slot]: name } };
}

/**
 * Brings a stored object up to the current shape, one version at a time. A
 * stored object with no version, or one whose version is not a finite number,
 * is version 0: the shape from before versions existed. A version newer than
 * this build is passed through untouched, since nothing here knows what
 * changed in it; its known keys are read as usual and the rest are dropped.
 */
function migrateSettings(from: Record<string, unknown>, fromVersion: number): Record<string, unknown> {
  const out = { ...from };
  if (fromVersion < 1) {
    // It was a fine-tuning control for a while: honour a value saved there, unless a top-level one is set.
    if (out.shading == null) out.shading = record(record(out.fine).look).shading;
  }
  if (fromVersion < 2) {
    // There was one thing to wear, on the head or the face: it goes to the slot it belongs in.
    const single = out.wearable;
    if (out.wear == null && typeof single === 'string' && single !== 'none') {
      // A wearable from a pack that is not loaded says nothing of where it sits: the head, as packs default to.
      const slot = slotOf(single) ?? (isPackName(single) ? 'head' : null);
      if (slot) out.wear = { [slot]: single };
    }
  }
  return out;
}

/**
 * Settings as they come back from storage, made whole: anything missing or
 * left over from another version falls back to the default, a number out of
 * range is brought within it, and anything unknown is dropped. The result is
 * always the current version.
 */
export function sanitizeSettings(value: unknown): AvatarSettings {
  const stored = record(value);
  const version = typeof stored.version === 'number' && Number.isFinite(stored.version) ? stored.version : 0;
  const from = migrateSettings(stored, version) as Partial<Record<keyof AvatarSettings, unknown>>;
  const d = DEFAULT_SETTINGS;
  return {
    version: SETTINGS_VERSION,
    enabled: flag(from.enabled, d.enabled),
    size: Math.round(within(from.size, 28, 96, d.size)),
    calm: flag(from.calm, d.calm),
    palette: oneOfOrPack(from.palette, PALETTE_NAMES, d.palette as PaletteName),
    personality: oneOfOrPack(from.personality, PERSONALITY_NAMES, d.personality as PersonalityName),
    eyeStyle: oneOf(from.eyeStyle, EYE_STYLES, d.eyeStyle),
    shading: oneOf(from.shading, SHADINGS, d.shading),
    wear: wornFrom(from.wear),
    trailing: oneOf(from.trailing, TRAILING, d.trailing),
    loudness: within(from.loudness, 0.4, 1.5, d.loudness),
    motion: within(from.motion, 0.4, 1.4, d.motion),
    wander: flag(from.wander, d.wander),
    pastimes: flag(from.pastimes, d.pastimes),
    pastimeEveryMin: Math.round(within(from.pastimeEveryMin, 5, 60, d.pastimeEveryMin)),
    stories: flag(from.stories, d.stories),
    life: flag(from.life, d.life),
    dayNight: flag(from.dayNight, d.dayNight),
    pastimesOff: Array.isArray(from.pastimesOff) ? pastimesOff(from.pastimesOff) : [],
    lettering: flag(from.lettering, d.lettering),
    marks: flag(from.marks, d.marks),
    powerUp: flag(from.powerUp, d.powerUp),
    superpowers: flag(from.superpowers, d.superpowers),
    reducedMotion: oneOf(from.reducedMotion, REDUCED, d.reducedMotion),
    followPointer: flag(from.followPointer, d.followPointer),
    touchable: flag(from.touchable, d.touchable),
    announce: flag(from.announce, d.announce),
    speech: flag(from.speech, d.speech),
    sleepAfterMin: Math.round(within(from.sleepAfterMin, 1, 120, d.sleepAfterMin)),
    fine: sanitizeFine(from.fine),
    align: within(from.align, 0, 1, d.align),
  };
}

// ── applying ────────────────────────────────────────────────────────────────

/** What `settingsToProps` returns: props of the avatar component, ready to spread. */
export interface SettingsProps {
  size: number;
  palette: PaletteId;
  colors: Partial<AvatarColors>;
  personality: PersonalityId;
  calm: boolean;
  look: Partial<AvatarLook>;
  behavior: DeepPartial<AvatarBehavior>;
  reducedMotion: boolean | 'auto';
  trackCursor: boolean;
  interactive: boolean;
  announce: boolean;
  speech: boolean;
}

/**
 * The avatar's props for these settings. Spread the result onto the component.
 * While calm mode is off, the dials (`loudness`, `motion`, `lettering`, `marks`, `pastimeEveryMin`)
 * are always sent, so setting `personality` alone on a stored settings object does not move them;
 * `withPersonality` is the way to switch temperament, since it sets the dial values too.
 */
export function settingsToProps(settings: AvatarSettings): SettingsProps {
  const { fine } = settings;
  const look: Partial<AvatarLook> = {
    ...fine.look,
    eyeStyle: settings.eyeStyle,
    shading: settings.shading,
    wear: settings.wear,
    trailing: settings.trailing,
  };
  // Calm mode is the calm temperament and nothing on top of it: the person's
  // dials are kept, and come back when calm mode is switched off.
  let behavior: DeepPartial<AvatarBehavior> = { powerUp: settings.powerUp };
  if (!settings.calm) {
    const everyMs = settings.pastimeEveryMin * 60_000;
    behavior = {
      ...fine.behavior,
      attention: settings.loudness,
      motion: settings.motion,
      powerUp: settings.powerUp,
      emotes: { ...fine.emotes, sfx: settings.lettering, manga: settings.marks },
      pastimeEveryMs: everyMs,
      pastimeJitterMs: Math.round(everyMs / 3),
      pastimeKinds: Object.fromEntries(settings.pastimesOff.map((name) => [name, false])),
    };
    // A switch that is on leaves the temperament's own choice alone; off overrides it.
    if (!settings.wander) behavior.roam = 0;
    if (!settings.pastimes) behavior.pastimes = false;
    if (!settings.stories) behavior.pastimeFeelings = false;
    if (!settings.life) behavior.life = false;
    if (!settings.dayNight) behavior.dayNight = false;
    if (settings.superpowers) behavior.superpowers = true;
  }
  return {
    size: settings.size,
    palette: settings.palette,
    colors: { ...fine.colors },
    personality: settings.personality,
    calm: settings.calm,
    look,
    behavior,
    reducedMotion: settings.reducedMotion === 'auto' ? 'auto' : settings.reducedMotion === 'on',
    trackCursor: settings.followPointer,
    interactive: settings.touchable,
    // Outside the calm branch: announcing important changes and showing what the host says are accessibility and information, so calm mode keeps them.
    announce: settings.announce,
    speech: settings.speech,
  };
}

/** The engine's options for these settings: `avatar.setOptions(settingsToEngineOptions(settings))`. */
export function settingsToEngineOptions(settings: AvatarSettings): Pick<EngineOptions, 'sleepAfterMs'> {
  return { sleepAfterMs: Math.round(settings.sleepAfterMin * 60_000) };
}

/** The configuration these settings come to once the temperament is applied: what is really in effect. */
export function effectiveConfig(settings: AvatarSettings): AvatarConfig {
  const { look, behavior } = settingsToProps(settings);
  return resolveConfig(settings.calm ? 'calm' : settings.personality, { look, behavior });
}

// ── reading and changing one control ────────────────────────────────────────

/** Whether the person has changed this control. */
export function isFineSet(settings: AvatarSettings, control: FineControl): boolean {
  if (control.group === 'settings') {
    const key = control.name as keyof AvatarSettings;
    return settings[key] !== DEFAULT_SETTINGS[key];
  }
  return control.name in settings.fine[control.group];
}

/**
 * What a control shows: the person's own value if they set one, otherwise
 * what the palette and temperament give. Ranges come back in the unit shown.
 * A colour that follows another colour comes back as `null`.
 *
 * Pass `effective` (from `effectiveConfig`) when reading many controls at once.
 */
export function fineValue(
  settings: AvatarSettings,
  control: FineControl,
  effective: AvatarConfig = effectiveConfig(settings),
): string | number | boolean | null {
  const stored = ((): unknown => {
    switch (control.group) {
      case 'settings':
        return settings[control.name as keyof AvatarSettings];
      case 'colors': {
        const key = control.name as keyof AvatarColors;
        const palette: Partial<AvatarColors> = paletteNamed(settings.palette) ?? {};
        if (settings.fine.colors[key] !== undefined) return settings.fine.colors[key];
        if (palette[key] !== undefined) return palette[key];
        // Glowing eyes are light unless a colour says otherwise.
        if (key === 'eye' && settings.eyeStyle === 'glow') return '#ffffff';
        return COLOR_FALLBACKS[key];
      }
      case 'look':
        return effective.look[control.name as keyof AvatarLook];
      case 'behavior':
        return effective.behavior[control.name as keyof FineBehavior];
      case 'emotes':
        return effective.behavior.emotes[control.name as keyof AvatarEmotes];
    }
  })();
  if (control.kind === 'range') return tidy((stored as number) / control.scale);
  return (stored ?? null) as string | boolean | null;
}

/**
 * Settings with one control changed. Ranges take the unit shown. Pass
 * `undefined` to hand the control back to the palette and temperament.
 */
export function setFine(settings: AvatarSettings, control: FineControl, value: string | number | boolean | undefined): AvatarSettings {
  const stored = control.kind === 'range' && typeof value === 'number' ? tidy(value) * control.scale : value;
  if (control.group === 'settings') {
    const key = control.name as keyof AvatarSettings;
    return sanitizeSettings({ ...settings, [key]: stored ?? DEFAULT_SETTINGS[key] });
  }
  const group: Record<string, unknown> = { ...settings.fine[control.group] };
  if (stored === undefined) delete group[control.name];
  else group[control.name] = stored;
  return sanitizeSettings({ ...settings, fine: { ...settings.fine, [control.group]: group } });
}

/** How many fine-tuning controls the person has changed, in one section or in all. */
export function fineChanges(settings: AvatarSettings, section?: FineSectionName): number {
  let count = 0;
  for (const control of FINE_CONTROLS) {
    if ((section === undefined || control.section === section) && isFineSet(settings, control)) count++;
  }
  return count;
}

/** Settings with fine tuning handed back, in one section or in all. */
export function resetFine(settings: AvatarSettings, section?: FineSectionName): AvatarSettings {
  let next = settings;
  for (const control of FINE_CONTROLS) {
    if ((section === undefined || control.section === section) && isFineSet(next, control)) next = setFine(next, control, undefined);
  }
  return next;
}

/**
 * Settings with another temperament chosen. A temperament is a preset: the
 * behaviour controls move to its values, and fine-tuned behaviour is handed
 * back to it. The look, the colours and which pastimes are allowed stay.
 */
export function withPersonality(settings: AvatarSettings, personality: PersonalityId): AvatarSettings {
  const preset = resolveConfig(personality).behavior;
  return sanitizeSettings({
    ...settings,
    personality,
    loudness: preset.attention,
    motion: preset.motion,
    wander: preset.roam > 0,
    pastimes: preset.pastimes,
    pastimeEveryMin: preset.pastimeEveryMs / 60_000,
    stories: preset.pastimeFeelings,
    life: preset.life,
    dayNight: preset.dayNight,
    lettering: preset.emotes.sfx,
    marks: preset.emotes.manga,
    fine: { ...settings.fine, behavior: {}, emotes: {} },
  });
}

/**
 * Settings with another palette chosen. Single colours that would hide the
 * palette (the body, and any colour the palette sets itself) are handed back.
 */
export function withPalette(settings: AvatarSettings, palette: PaletteId): AvatarSettings {
  const colors: Partial<AvatarColors> = { ...settings.fine.colors };
  delete colors.body;
  for (const key of Object.keys(paletteNamed(palette) ?? {}) as (keyof AvatarColors)[]) delete colors[key];
  return sanitizeSettings({ ...settings, palette, fine: { ...settings.fine, colors } });
}

/** Sliders with decimal steps leave dust like 0.15000000000000002 behind. */
const tidy = (value: number): number => Number(value.toFixed(4));
