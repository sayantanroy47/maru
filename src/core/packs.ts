/**
 * Packs: content for the avatar that lives outside this library, usually as an
 * npm package of its own. A pack is one plain value (`MaruPack`) holding any
 * of drawings, superpowers, wearables, pastimes and feelings, and
 * `registerPack` adds all of it at once. Each kind can also be added on its
 * own (`registerWearables`, `registerPastimes`, `registerFeelings`).
 *
 * Registering is safe at any time and any number of times: before or after an
 * avatar is drawn, twice with the same pack, or with junk. Nothing here
 * throws. A name that already exists keeps what it has, and whatever was
 * skipped is reported once, through `console.warn`, naming the pack.
 *
 * Every name a pack adds takes the form `prefix.name` (see
 * `PACK_NAME_PATTERN`): it can never clash with a built-in name, and it is
 * safe everywhere a name is used, as an object key, a stored setting or an
 * attribute value.
 */
import { MAX_SPRITE_SHAPES, SPRITES, addWearable, isWearableName, registerSprites, type Shape } from './shapes';
import { COLOR_VARIABLES, DEFAULT_CONFIG, TRAILING } from './config';
import {
  PACK_NAME_PATTERN,
  MAX_PACK_NAME,
  WEARABLE_PLACES,
  addedOutfit,
  addedPalette,
  addedPersonality,
  isFeeling,
  isPackName,
  isPastime,
  storeFeeling,
  storeOutfit,
  storePalette,
  storePastime,
  storePersonality,
  type FeelingDef,
  type OutfitDef,
  type PaletteDef,
  type PersonalityDef,
  type WearableDef,
  type WearablePlace,
} from './registry';
import { NOTHING_WORN, WEAR_SLOTS, wornIn, type Outfit } from './wardrobe';
import { SUPERPOWERS, registerPackSuperpowers } from './superpowers';
import type { PastimeDef } from './pastime-kit';
import type { SuperpowerDef } from './superpower-kit';

/** Everything one pack brings. Every part is optional except the name. */
export interface MaruPack {
  /** A name for the pack, used in messages. Registering a second pack with the same name does nothing. */
  name: string;
  /** Drawings, by name: props for its pastimes and superpowers, marks for its feelings. */
  sprites?: Readonly<Record<string, readonly Shape[]>>;
  /** Superpowers, by name. */
  superpowers?: Readonly<Record<string, SuperpowerDef>>;
  /** Things to wear, by name. */
  wearables?: Readonly<Record<string, WearableDef>>;
  /** Little things it does for itself, by name. */
  pastimes?: Readonly<Record<string, PastimeDef>>;
  /** Feelings it can act out, by name. */
  feelings?: Readonly<Record<string, FeelingDef>>;
  /** Ready-made outfits, by name: built-in pieces, or this pack's or another's. */
  outfits?: Readonly<Record<string, OutfitDef>>;
  /** Colour sets, by name. */
  palettes?: Readonly<Record<string, PaletteDef>>;
  /** Temperaments, by name: starting points for how it behaves and looks. */
  personalities?: Readonly<Record<string, PersonalityDef>>;
}

const packs = new Map<string, MaruPack>();
let packList: readonly string[] = [];

/** The names of the packs registered so far, in the order they were registered. */
export function registeredPacks(): readonly string[] {
  return packList;
}

/**
 * Register everything in a pack: its drawings first, then its feelings (its
 * pastimes may end on them), wearables, pastimes and superpowers. Returns
 * nothing and never throws. A pack whose name is already registered is
 * ignored; anything in it that cannot be used, or whose name is taken, is
 * skipped and reported once through `console.warn`.
 */
export function registerPack(pack: MaruPack): void {
  try {
    if (pack === null || typeof pack !== 'object') return;
    const name = pack.name;
    if (typeof name !== 'string' || name.trim() === '' || name.length > 100) {
      warn('registerPack', ['the pack has no name (a short text), so nothing in it was registered']);
      return;
    }
    const known = packs.get(name);
    if (known) {
      if (known !== pack) warn(`pack "${name}"`, ['a pack with this name is already registered, so this one was ignored']);
      return;
    }
    packs.set(name, pack);
    packList = [...packList, name];
    const source = `pack "${name}"`;
    const skipped: string[] = [];
    addSprites(pack.sprites, skipped);
    addFeelings(pack.feelings, skipped);
    addWearables(pack.wearables, skipped);
    addOutfits(pack.outfits, skipped);
    addPastimes(pack.pastimes, skipped);
    addSuperpowers(pack.superpowers, skipped);
    addPalettes(pack.palettes, skipped);
    addPersonalities(pack.personalities, skipped);
    warn(source, skipped);
  } catch (error) {
    warn('registerPack', [`it could not be read (${String(error)})`]);
  }
}

/**
 * Add wearables, by name. Each is then a choice for its slot of `look.wear`
 * (and, on the head or face, for `look.wearable`) and in the settings panel's
 * wardrobe. A name that is taken, or a drawing that cannot be
 * drawn, is skipped with a warning. Never throws.
 */
export function registerWearables(wearables: Readonly<Record<string, WearableDef>>): void {
  registerAlone('registerWearables', addWearables, wearables);
}

/**
 * Add pastimes, by name. Each then plays by itself now and then, can be asked
 * for with the `pastime` event, and can be switched off in
 * `behavior.pastimeKinds` (it is on unless set to false there). Never throws.
 */
export function registerPastimes(pastimes: Readonly<Record<string, PastimeDef>>): void {
  registerAlone('registerPastimes', addPastimes, pastimes);
}

/** Add feelings, by name. Each can then be asked for with `express`, `say` and `answer_end`, and a pastime may end on it. Never throws. */
export function registerFeelings(feelings: Readonly<Record<string, FeelingDef>>): void {
  registerAlone('registerFeelings', addFeelings, feelings);
}

/**
 * Add ready-made outfits, by name. Each is then a choice for `look.outfit`
 * and in the settings panel's Outfit row. Every piece must be worn in the
 * slot it is given for: a built-in piece, or one a pack registered there
 * first. Never throws.
 */
export function registerOutfits(outfits: Readonly<Record<string, OutfitDef>>): void {
  registerAlone('registerOutfits', addOutfits, outfits);
}

/** Add colour sets, by name. Each is then a choice for the `palette` prop and in the settings panel. Colours are hex. Never throws. */
export function registerPalettes(palettes: Readonly<Record<string, PaletteDef>>): void {
  registerAlone('registerPalettes', addPalettes, palettes);
}

/**
 * Add temperaments, by name. Each is then a choice for the `personality`
 * prop and in the settings panel: `behavior` and `look` start from it, under
 * whatever the host sets itself. Never throws.
 */
export function registerPersonalities(personalities: Readonly<Record<string, PersonalityDef>>): void {
  registerAlone('registerPersonalities', addPersonalities, personalities);
}

function registerAlone<T>(source: string, add: (entries: T, skipped: string[]) => void, entries: T): void {
  try {
    const skipped: string[] = [];
    add(entries, skipped);
    warn(source, skipped);
  } catch (error) {
    warn(source, [`it could not be read (${String(error)})`]);
  }
}

// ── each kind ───────────────────────────────────────────────────────────────

/** The entries of a record handed in, or none when it is not one. */
function entriesOf<T>(record: Readonly<Record<string, T>> | undefined): [string, T][] {
  if (record === null || typeof record !== 'object' || Array.isArray(record)) return [];
  return Object.entries(record);
}

const NAME_RULE = `names take the form prefix.name (${PACK_NAME_PATTERN.source}), at most ${MAX_PACK_NAME} characters`;

/** Why a name cannot be used, or null if it can. */
function nameProblem(name: string, taken: boolean): string | null {
  if (taken) return 'the name is taken';
  if (!isPackName(name)) return NAME_RULE;
  return null;
}

function addSprites(sprites: MaruPack['sprites'], skipped: string[]): void {
  const fine: Record<string, readonly Shape[]> = {};
  for (const [name, shapes] of entriesOf(sprites)) {
    const problem = nameProblem(name, Object.hasOwn(SPRITES, name) || Object.hasOwn(fine, name)) ?? spriteProblem(shapes);
    if (problem) skipped.push(`${name} (drawing): ${problem}`);
    else fine[name] = shapes;
  }
  registerSprites(fine);
}

function addWearables(wearables: MaruPack['wearables'], skipped: string[]): void {
  for (const [name, def] of entriesOf(wearables)) {
    const taken = isWearableName(name) || Object.hasOwn(SPRITES, name);
    const problem = nameProblem(name, taken) ?? wearableProblem(def);
    if (problem) skipped.push(`${name} (wearable): ${problem}`);
    else addWearable(name, def);
  }
}

function addFeelings(feelings: MaruPack['feelings'], skipped: string[]): void {
  for (const [name, def] of entriesOf(feelings)) {
    const problem = nameProblem(name, isFeeling(name)) ?? feelingProblem(def);
    if (problem) skipped.push(`${name} (feeling): ${problem}`);
    else storeFeeling(name, def);
  }
}

function addPastimes(pastimes: MaruPack['pastimes'], skipped: string[]): void {
  for (const [name, def] of entriesOf(pastimes)) {
    const problem = nameProblem(name, isPastime(name)) ?? pastimeProblem(def);
    if (problem) skipped.push(`${name} (pastime): ${problem}`);
    else storePastime(name, def);
  }
}

function addSuperpowers(superpowers: MaruPack['superpowers'], skipped: string[]): void {
  const fine: Record<string, SuperpowerDef> = {};
  for (const [name, def] of entriesOf(superpowers)) {
    const problem = nameProblem(name, Object.hasOwn(SUPERPOWERS, name) || Object.hasOwn(fine, name)) ?? superpowerProblem(def);
    if (problem) skipped.push(`${name} (superpower): ${problem}`);
    else fine[name] = def;
  }
  if (Object.keys(fine).length > 0) registerPackSuperpowers(fine);
}

function addOutfits(outfits: MaruPack['outfits'], skipped: string[]): void {
  for (const [name, def] of entriesOf(outfits)) {
    const problem = nameProblem(name, addedOutfit(name) !== undefined) ?? outfitProblem(def);
    if (problem) {
      skipped.push(`${name} (outfit): ${problem}`);
      continue;
    }
    const outfit: Outfit = { ...NOTHING_WORN, trailing: 'none' };
    for (const slot of WEAR_SLOTS) {
      const piece = def[slot];
      if (typeof piece === 'string') outfit[slot] = piece;
    }
    if (def.trailing !== undefined) outfit.trailing = def.trailing;
    storeOutfit(name, outfit, def.title);
  }
}

function addPalettes(palettes: MaruPack['palettes'], skipped: string[]): void {
  for (const [name, def] of entriesOf(palettes)) {
    const problem = nameProblem(name, addedPalette(name) !== undefined) ?? paletteProblem(def);
    if (problem) skipped.push(`${name} (palette): ${problem}`);
    else storePalette(name, def.title === undefined ? { colors: { ...def.colors } } : { colors: { ...def.colors }, title: def.title });
  }
}

function addPersonalities(personalities: MaruPack['personalities'], skipped: string[]): void {
  for (const [name, def] of entriesOf(personalities)) {
    const problem = nameProblem(name, addedPersonality(name) !== undefined) ?? personalityProblem(def);
    if (problem) skipped.push(`${name} (personality): ${problem}`);
    else storePersonality(name, def);
  }
}

// ── what each definition needs ──────────────────────────────────────────────

const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object';
const isFunction = (value: unknown): boolean => typeof value === 'function';
const optionalFunction = (value: unknown): boolean => value === undefined || typeof value === 'function';
const optionalText = (value: unknown): boolean => value === undefined || typeof value === 'string';
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const optionalFinite = (value: unknown): boolean => value === undefined || finite(value);

/** Why a drawing could not be drawn, or null if it can. */
function spriteProblem(shapes: unknown): string | null {
  if (!Array.isArray(shapes) || shapes.length === 0) return 'a drawing is a list of shapes';
  if (shapes.length > MAX_SPRITE_SHAPES) return `a drawing has at most ${MAX_SPRITE_SHAPES} shapes`;
  for (const shape of shapes as unknown[]) {
    if (!isObject(shape) || typeof shape.d !== 'string' || shape.d === '') return 'every shape needs its path data, `d`';
    if (!optionalFinite(shape.width) || !optionalFinite(shape.opacity)) return 'a shape\'s width and opacity are numbers';
    if (!optionalText(shape.fill) || !optionalText(shape.stroke)) return 'a shape\'s fill and stroke are paint names';
  }
  return null;
}

function wearableProblem(def: unknown): string | null {
  if (!isObject(def)) return 'not a wearable';
  const place = def.place;
  if (place !== undefined && !WEARABLE_PLACES.includes(place as WearablePlace)) return `place is one of ${WEARABLE_PLACES.join(', ')}`;
  if (!optionalText(def.title)) return 'title is text';
  if (def.settle !== undefined && settleProblem(def.settle)) return settleProblem(def.settle);
  return spriteProblem(def.sprite);
}

const SETTLE_NUMBERS = ['x', 'y', 'rot', 'scale', 'wide', 'opacity', 'breath', 'swell', 'rock'] as const;

function settleProblem(settle: unknown): string | null {
  if (!isObject(settle)) return 'settle says how it settles (an object)';
  for (const key of SETTLE_NUMBERS) if (!optionalFinite(settle[key])) return `settle.${key} is a number`;
  const about = settle.about;
  if (about !== undefined && !(Array.isArray(about) && about.length === 2 && about.every(finite))) return 'settle.about is a point, [x, y]';
  if (settle.down !== undefined && typeof settle.down !== 'boolean') return 'settle.down is true or false';
  return null;
}

function feelingProblem(def: unknown): string | null {
  if (!isObject(def)) return 'not a feeling';
  if (!finite(def.ms) || def.ms <= 0) return 'ms is a length in milliseconds';
  if (!isFunction(def.pose)) return 'pose is a function';
  if (!optionalFunction(def.mouth) || !optionalFunction(def.hands) || !optionalFunction(def.begin) || !optionalFunction(def.marks) || !optionalFunction(def.eyes)) {
    return 'mouth, hands, begin, marks and eyes are functions';
  }
  if (def.handsFirst !== undefined && typeof def.handsFirst !== 'boolean') return 'handsFirst is true or false';
  if (def.lifts !== undefined && def.lifts !== 'cheer' && def.lifts !== 'sadden') return 'lifts is cheer or sadden';
  const traits = def.traits;
  if (traits !== undefined) {
    if (!isObject(traits)) return 'traits says which marks it brings (an object)';
    if (traits.gloom !== undefined && traits.gloom !== 'cloud' && traits.gloom !== 'tears') return 'traits.gloom is cloud or tears';
    if (traits.impact !== undefined && typeof traits.impact !== 'boolean') return 'traits.impact is true or false';
    if (traits.heartEyes !== undefined && typeof traits.heartEyes !== 'boolean') return 'traits.heartEyes is true or false';
  }
  if (!optionalText(def.title)) return 'title is text';
  return null;
}

/** The shortest and longest a pastime may run: the scheduler holds everything else back while one plays. */
const PASTIME_MS_RANGE = [500, 60_000] as const;
const DAY_PARTS: readonly unknown[] = ['morning', 'day', 'evening', 'night'];

function pastimeProblem(def: unknown): string | null {
  if (!isObject(def)) return 'not a pastime';
  if (!finite(def.ms) || def.ms < PASTIME_MS_RANGE[0] || def.ms > PASTIME_MS_RANGE[1]) {
    return `ms is a length from ${PASTIME_MS_RANGE[0]} to ${PASTIME_MS_RANGE[1]} milliseconds`;
  }
  if (!isFunction(def.pose) || !isFunction(def.stage)) return 'pose and stage are functions';
  const versions = def.versions;
  if (!Array.isArray(versions) || versions.length === 0) return 'versions lists at least one way it can turn out';
  for (const version of versions as unknown[]) {
    if (!isObject(version) || typeof version.name !== 'string' || version.name === '') return 'every version has a name';
    if (!Array.isArray(version.feelings)) return 'every version lists its feelings (which may be none)';
    for (const feeling of version.feelings as unknown[]) {
      if (!isFeeling(feeling)) return `no feeling called "${String(feeling)}" (register a pack's feelings with it, or before it)`;
    }
    if (version.weight !== undefined && (!finite(version.weight) || version.weight < 0)) return 'a version\'s weight is a number, 0 or more';
  }
  if (def.leans !== undefined && (!isObject(def.leans) || !Object.values(def.leans).every(finite))) return 'leans holds numbers';
  if (def.greets !== undefined && (!Array.isArray(def.greets) || !def.greets.every((part) => DAY_PARTS.includes(part)))) {
    return 'greets lists times of day: morning, day, evening, night';
  }
  if (def.dozes !== undefined && typeof def.dozes !== 'boolean') return 'dozes is true or false';
  for (const key of ['rests', 'restsBadly'] as const) {
    const rests = def[key];
    if (rests !== undefined && (!isObject(rests) || !optionalFinite(rests.fatigue) || !optionalFinite(rests.stress))) {
      return `${key} holds numbers for fatigue and stress`;
    }
  }
  if (!optionalText(def.title)) return 'title is text';
  return null;
}

function outfitProblem(def: unknown): string | null {
  if (!isObject(def)) return 'not an outfit';
  let pieces = 0;
  for (const slot of WEAR_SLOTS) {
    const piece = def[slot];
    if (piece === undefined || piece === 'none') continue;
    if (typeof piece !== 'string' || !wornIn(slot, piece)) return `${slot} is not something worn there (register a pack's pieces with it, or before it)`;
    pieces++;
  }
  if (def.trailing !== undefined && !(TRAILING as readonly unknown[]).includes(def.trailing)) return `trailing is one of ${TRAILING.join(', ')}`;
  if (def.trailing !== undefined && def.trailing !== 'none') pieces++;
  if (pieces === 0) return 'an outfit wears at least one thing';
  if (!optionalText(def.title)) return 'title is text';
  return null;
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function paletteProblem(def: unknown): string | null {
  if (!isObject(def) || !isObject(def.colors)) return 'a palette has colours (an object)';
  const entries = Object.entries(def.colors);
  if (entries.length === 0) return 'a palette sets at least one colour';
  for (const [key, colour] of entries) {
    if (!Object.hasOwn(COLOR_VARIABLES, key)) return `${key} is not one of its colours`;
    if (typeof colour !== 'string' || !HEX.test(colour)) return `${key} is a hex colour, like #4f6ef7`;
  }
  if (!optionalText(def.title)) return 'title is text';
  return null;
}

/** Why `given` does not have the shape of `defaults`: a key it does not have, or a value of another kind. Null if it does. */
function shapeProblem(given: Record<string, unknown>, defaults: Record<string, unknown>, where: string): string | null {
  for (const [key, value] of Object.entries(given)) {
    if (!Object.hasOwn(defaults, key)) return `${where}.${key} is not a setting`;
    if (value === undefined) continue;
    const expected = defaults[key];
    if (isObject(expected) && !Array.isArray(expected)) {
      if (!isObject(value) || Array.isArray(value)) return `${where}.${key} is an object`;
      for (const [inner, entry] of Object.entries(value)) {
        const kind = typeof entry;
        if (entry !== undefined && kind !== 'boolean' && kind !== 'number' && kind !== 'string') return `${where}.${key}.${inner} is a plain value`;
      }
    } else if (typeof value !== typeof expected) return `${where}.${key} is a ${typeof expected}`;
    else if (typeof value === 'number' && !Number.isFinite(value)) return `${where}.${key} is a number`;
  }
  return null;
}

function personalityProblem(def: unknown): string | null {
  if (!isObject(def)) return 'not a temperament';
  for (const key of Object.keys(def)) {
    if (key !== 'behavior' && key !== 'look' && key !== 'title') return `${key} is not part of a temperament (behavior, look, title)`;
  }
  for (const part of ['behavior', 'look'] as const) {
    const given = def[part];
    if (given === undefined) continue;
    if (!isObject(given)) return `${part} is an object`;
    const problem = shapeProblem(given, DEFAULT_CONFIG[part] as unknown as Record<string, unknown>, part);
    if (problem) return problem;
  }
  if (!optionalText(def.title)) return 'title is text';
  return null;
}

function superpowerProblem(def: unknown): string | null {
  if (!isObject(def)) return 'not a superpower';
  if (typeof def.title !== 'string') return 'title is text';
  if (!finite(def.ms) || def.ms <= 0) return 'ms is a length in milliseconds';
  if (!isFunction(def.pose) || !isFunction(def.stage)) return 'pose and stage are functions';
  return null;
}

// ── telling the pack's author ───────────────────────────────────────────────

/** One warning for everything a registration skipped, so a pack's author sees each clash. Quiet when nothing was skipped. */
function warn(source: string, skipped: readonly string[]): void {
  if (skipped.length === 0) return;
  if (typeof console === 'undefined' || typeof console.warn !== 'function') return;
  console.warn(`[maru] ${source}: skipped ${skipped.join('; ')}`);
}
