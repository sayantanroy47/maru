/**
 * What packs have added to the built-in wearables, pastimes and feelings: the
 * names, and the definitions behind them. Everything is filled in by the
 * `register…` functions in `packs.ts`; nothing is added at import.
 *
 * This module is deliberately light. The engine checks event names against it,
 * so it imports no drawing code: only the built-in name lists from
 * `events.ts`, and types. A lookup is one `Map` read, so the renderer can make
 * it every frame.
 */
import type { AvatarColors, AvatarEmotes, ConfigOverrides } from './config';
import { EMOTIONS, PASTIMES, type Emotion, type EmotionId, type PastimeId } from './events';
import type { Targets } from './expressions';
import type { BodyState, ParticleSpec, SpriteFrame } from './flair';
import type { PackPastimeDef } from './pastime-kit';
import type { Paint, Shape } from './shapes';
import type { Settle } from './sleepwear';
import type { Outfit } from './wardrobe';

// ── the naming rule ─────────────────────────────────────────────────────────

/**
 * The form every name a pack adds must take: the pack's own prefix, a dot, and
 * the name, as in `acme.headband`. The prefix is lowercase letters, digits and
 * hyphens, starting with a letter; the name is letters, digits and hyphens,
 * starting with a letter. No built-in name has a dot, so a pack's names can
 * never clash with one, and a stored setting that names something from a pack
 * can be told apart from junk even when that pack is not loaded.
 */
export const PACK_NAME_PATTERN = /^[a-z][a-z0-9-]*\.[A-Za-z][A-Za-z0-9-]*$/;
/** The longest name a pack may use. */
export const MAX_PACK_NAME = 64;

/** Whether `name` has the form a pack's names must take (see `PACK_NAME_PATTERN`). */
export function isPackName(name: unknown): name is string {
  return typeof name === 'string' && name.length <= MAX_PACK_NAME && PACK_NAME_PATTERN.test(name);
}

// ── the definitions ─────────────────────────────────────────────────────────

/** Every place a wearable can sit. */
export const WEARABLE_PLACES = ['top', 'face', 'head', 'body', 'back'] as const;

/** Where a wearable sits. */
export type WearablePlace = (typeof WEARABLE_PLACES)[number];

/** A wearable a pack adds: what it looks like, and where it sits. */
export interface WearableDef {
  /**
   * The drawing, in body units (the body is a circle of radius 26 around the
   * origin), painted back to front. At most `MAX_SPRITE_SHAPES` shapes. For a
   * `face` wearable the origin is between the eyes.
   */
  sprite: readonly Shape[];
  /**
   * Where it sits. `top`: on top of the head, turning with it, and making way
   * for a party hat or a nightcap. `face`: on the eyes, following them and
   * fitted to their size and spacing (drawn for eyes 8.8 apart). `head`
   * (the default): elsewhere on the head, turning with it, always worn.
   * `body`: clothing over the lower body, clipped to its outline; keep the
   * face clear. `back`: behind the body, so only what
   * reaches past it shows. Each place but `top` and `head` is a slot of its
   * own (`look.wear`); those two share the `head` slot.
   */
  place?: WearablePlace;
  /**
   * How it settles when its wearer falls asleep (with `behavior.sleepStyle`
   * `settled` or `signature`), as the built-in pieces do: a hat slides low, a
   * pair of glasses slips, a staff is laid down. Left out, it stays as it is
   * worn.
   */
  settle?: Settle;
  /** What a settings panel calls it. Left out, a name is made from the id. */
  title?: string;
}

/**
 * The marks a feeling brings with it for as long as it plays, the way the
 * built-in ones do: drawn by the avatar itself, so a feeling only names them.
 * Each shows only where the matching emote is switched on.
 */
export interface FeelingTraits {
  /**
   * Gloom over its head, as when a turn fails: `cloud`, a dark cloud (as
   * `sad` has); `tears`, the cloud with tears pouring from both eyes (as `cry`
   * has). Needs `emotes.manga`.
   */
  gloom?: 'cloud' | 'tears';
  /** Focus lines jolting out as it begins, for a feeling that hits hard (as `shock`, `determined` and `angry` have). */
  impact?: boolean;
  /** Hearts for eyes while it plays (as `love` has). Needs `emotes.manga`. */
  heartEyes?: boolean;
}

/** Where a feeling is in its act, for its `pose`, `mouth` and `hands`. */
export interface FeelingMoment {
  /** Milliseconds since it began. With motion reduced it is held at a moment early in the act. */
  e: number;
  /** 0..1 through the act. */
  q: number;
  /** 0..1: how fully it is played. It eases in, holds, and eases out over the end; scale every change by it. */
  k: number;
  /** Motion is reduced: hold a pose, with no wobbles or hops. */
  still: boolean;
  /** The clock, in milliseconds. */
  now: number;
  /** Milliseconds since it began, whatever motion is set to (`e` is held early in the act with motion reduced). */
  elapsed: number;
}

/** Where a feeling's lasting marks go, and how far they are faded in, for `marks`. */
export interface FeelingMarks {
  /** Milliseconds since it began. */
  at: number;
  /** 0..1 through the act. */
  q: number;
  /** Motion is reduced: hold a pose. */
  still: boolean;
  /** Where the body is this frame: its centre (`x`, `y`), its turn (`rot`, degrees) and its eyes. */
  body: BodyState;
  /** Marks over the body, drawn in front of it. Push sprites here. */
  emotes: SpriteFrame[];
  /** Marks behind the body: focus lines, a glow. */
  backdrop: SpriteFrame[];
  /** Things on the body that turn with it. */
  worn: SpriteFrame[];
  /** 0..1: faded in over the first 200 ms and out over the end. Multiply opacities by it. */
  fade: number;
  /** Flips every 90 ms: for marks inked as two drawings that alternate. False with motion reduced. */
  flick: boolean;
  /** The body's turn, in radians. */
  rad: number;
}

/** How a lettered sound effect is drawn. */
export interface LetterOptions {
  /** Its colour. Left out, `paper`. */
  tone?: Paint;
  /** Its size. Left out, 1.05. */
  scale?: number;
  /** Milliseconds after the feeling begins that it appears. Left out, 60. */
  delay?: number;
}

/** What a feeling can do once, as it begins: marks, particles, lettering. */
export interface FeelingKit {
  now: number;
  /** Which emotes are switched on. Check before spawning a symbol of that kind. */
  emotes: AvatarEmotes;
  /** Let a particle go. `x`, `y` are in body units around its resting place; it drifts and fades by itself. */
  spawn(particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void;
  /** A lettered sound effect, in a tone, size and moment of your choosing. Does nothing when lettering is switched off. */
  letter(text: string, x: number, y: number, rot: number, options?: LetterOptions): void;
  /** Flash the whole body this bright (0..1), fading over a moment: for a feeling that lands like a blow. */
  flash(strength: number): void;
  /** 0..1, from the avatar's own source of chance. */
  random(): number;
}

/** A feeling a pack adds: how long it takes, and how it is acted. */
export interface FeelingDef {
  /** How long it takes to act out, in milliseconds, unless the event says otherwise. Kept within 200..10 000. */
  ms: number;
  /** Shape the face and body (`Targets`, the same targets the built-in feelings move). Called every frame while it plays. */
  pose(p: Targets, at: FeelingMoment): void;
  /** How the mouth is held: how far open (0..1), how wide a grin (0..1) and, optionally, how lopsided (-1..1). Left out, it stays shut. */
  mouth?(at: FeelingMoment): readonly [number, number] | readonly [number, number, number] | null;
  /**
   * Where its hands go, in body units around the body's centre, with an
   * optional wobble (`wx`, `wy`); empty or null to leave them to whatever
   * else wants them. Called every frame while it plays; it may return the
   * same array each time.
   */
  hands?(at: FeelingMoment): readonly { x: number; y: number; wx?: number; wy?: number }[] | null;
  /** Its hands win over waving for an answer and over the powered form's fists, as a greeting's wave does. Left out, they do not. */
  handsFirst?: boolean;
  /** Marks that stay while it plays, redrawn every frame: lines, a sprout, a tumbleweed. Only with `emotes.manga`. */
  marks?(at: FeelingMarks): void;
  /**
   * Eyes replaced by a drawing while it plays (one of `SPRITES`, or a pack's
   * drawing), at a size, or null for its own eyes: a shimmer of awe, a hollow
   * stare. Only with `emotes.manga`.
   */
  eyes?(at: FeelingMoment): { kind: string; scale: number } | null;
  /** Marks and particles, fired once as it begins. */
  begin?(kit: FeelingKit): void;
  /** What it does to its inner life, as joy (`cheer`) or sadness (`sadden`) does. Left out, nothing. */
  lifts?: 'cheer' | 'sadden';
  /** Marks it brings with it while it plays: gloom, an impact, heart eyes. Left out, none. */
  traits?: FeelingTraits;
  /** What a menu calls it. Left out, a name is made from the id. */
  title?: string;
}

// ── the store ───────────────────────────────────────────────────────────────

const wearables = new Map<string, WearableDef>();
const pastimes = new Map<string, PackPastimeDef>();
const feelings = new Map<string, FeelingDef>();
/** A registered feeling's length, already brought within range. */
const feelingLengths = new Map<string, number>();

let wearableList: readonly string[] = [];
let pastimeList: readonly PastimeId[] = PASTIMES;
let feelingList: readonly EmotionId[] = EMOTIONS;

/** A wearable a pack added, or undefined. Built-in wearables are not in here. */
export function addedWearable(name: unknown): WearableDef | undefined {
  return wearables.get(name as string);
}

/** A pastime a pack added, or undefined. Built-in pastimes are not in here. */
export function addedPastime(name: unknown): PackPastimeDef | undefined {
  return pastimes.get(name as string);
}

/** A feeling a pack added, or undefined. Built-in feelings are not in here. */
export function addedFeeling(name: unknown): FeelingDef | undefined {
  return feelings.get(name as string);
}

/** Whether `name` is a feeling it can act: a built-in one or one a pack added. */
export function isFeeling(name: unknown): name is EmotionId {
  return (EMOTIONS as readonly unknown[]).includes(name) || feelings.has(name as string);
}

/** Whether `name` is a pastime it can play: a built-in one or one a pack added. */
export function isPastime(name: unknown): name is PastimeId {
  return (PASTIMES as readonly unknown[]).includes(name) || pastimes.has(name as string);
}

/** How long a feeling a pack added takes, or undefined for any other name. */
export function addedFeelingMs(name: EmotionId): number | undefined {
  return feelingLengths.get(name);
}

/** What a feeling a pack added does to its inner life, if anything. */
export function addedFeelingLift(name: EmotionId): 'cheer' | 'sadden' | undefined {
  return feelings.get(name)?.lifts;
}

/** The wearables packs have added, in the order they were registered. The same array until one is added. */
export function addedWearableNames(): readonly string[] {
  return wearableList;
}

/**
 * Every pastime there is: the built-in ones in `PASTIMES` order, then those
 * packs added, in the order they were registered. The same array until one is
 * added, so a UI can compare it cheaply.
 */
export function pastimeNames(): readonly PastimeId[] {
  return pastimeList;
}

/**
 * Every feeling there is: the built-in ones in `EMOTIONS` order, then those
 * packs added, in the order they were registered. The same array until one is
 * added, so a UI can compare it cheaply.
 */
export function feelingNames(): readonly EmotionId[] {
  return feelingList;
}

/** Store a wearable. The caller has checked the name and the definition. */
export function storeWearable(name: string, def: WearableDef): void {
  wearables.set(name, def);
  wearableList = [...wearableList, name];
}

/** Store a pastime. The caller has checked the name and the definition. */
export function storePastime(name: string, def: PackPastimeDef): void {
  pastimes.set(name, def);
  pastimeList = [...pastimeList, name];
}

/** Store a feeling. The caller has checked the name and the definition. */
export function storeFeeling(name: string, def: FeelingDef): void {
  feelings.set(name, def);
  feelingLengths.set(name, Math.min(10_000, Math.max(200, def.ms)));
  feelingList = [...feelingList, name];
}

/** Whether a built-in feeling has this name. */
export function isBuiltInFeeling(name: unknown): name is Emotion {
  return (EMOTIONS as readonly unknown[]).includes(name);
}

// ── outfits, palettes and temperaments from packs ───────────────────────────

/**
 * An outfit a pack adds: one pick for any of the four slots and for what
 * trails behind, each a built-in piece or one a pack registered for that
 * slot. A slot left out is left bare.
 */
export interface OutfitDef extends Partial<Outfit> {
  /** What a settings panel calls it. Left out, a name is made from the id. */
  title?: string;
}

/** A colour set a pack adds: any of the avatar's colours, as hex. */
export interface PaletteDef {
  colors: Partial<AvatarColors>;
  /** What a settings panel calls it. Left out, a name is made from the id. */
  title?: string;
}

/**
 * A temperament a pack adds: a starting point for \`behavior\` and \`look\`, as
 * the built-in \`calm\`, \`balanced\` and \`playful\` are.
 */
export interface PersonalityDef extends Omit<ConfigOverrides, 'customProps'> {
  /** What a settings panel calls it. Left out, a name is made from the id. */
  title?: string;
}

const outfits = new Map<string, { outfit: Outfit; title?: string }>();
const palettes = new Map<string, PaletteDef>();
const personalities = new Map<string, PersonalityDef>();
let outfitList: readonly string[] = [];
let paletteList: readonly string[] = [];
let personalityList: readonly string[] = [];

/** An outfit a pack added, every slot filled in, or undefined. Built-in outfits are not in here. */
export function addedOutfit(name: unknown): { outfit: Outfit; title?: string } | undefined {
  return outfits.get(name as string);
}

/** A colour set a pack added, or undefined. Built-in palettes are not in here. */
export function addedPalette(name: unknown): PaletteDef | undefined {
  return palettes.get(name as string);
}

/** A temperament a pack added, or undefined. Built-in personalities are not in here. */
export function addedPersonality(name: unknown): PersonalityDef | undefined {
  return personalities.get(name as string);
}

/** The outfits packs have added, in the order they were registered. The same array until one is added. */
export function addedOutfitNames(): readonly string[] {
  return outfitList;
}

/** The palettes packs have added, in the order they were registered. The same array until one is added. */
export function addedPaletteNames(): readonly string[] {
  return paletteList;
}

/** The temperaments packs have added, in the order they were registered. The same array until one is added. */
export function addedPersonalityNames(): readonly string[] {
  return personalityList;
}

/** Store an outfit, every slot filled in. The caller has checked the name and the pieces. */
export function storeOutfit(name: string, outfit: Outfit, title: string | undefined): void {
  outfits.set(name, title === undefined ? { outfit } : { outfit, title });
  outfitList = [...outfitList, name];
}

/** Store a palette. The caller has checked the name and the colours. */
export function storePalette(name: string, def: PaletteDef): void {
  palettes.set(name, def);
  paletteList = [...paletteList, name];
}

/** Store a temperament. The caller has checked the name and the settings. */
export function storePersonality(name: string, def: PersonalityDef): void {
  personalities.set(name, def);
  personalityList = [...personalityList, name];
}
