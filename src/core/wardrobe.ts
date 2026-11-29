/**
 * The wardrobe: what it can wear, and where. There are four places to wear
 * something (`WEAR_SLOTS`), one thing in each, and the cloth that trails
 * behind it (`look.trailing`) makes a fifth. An outfit is one pick for all
 * of them at once, and any single piece can be changed after.
 *
 * What it wears is dress and nothing more: it changes how the avatar looks,
 * never what it does. Its hands stay free, because they belong to what it is
 * doing: a tool's prop, a pastime, a wave.
 *
 * The drawings are sprites like any other (`SPRITES`), under the names used
 * here. The newer ones are in `sprites/wardrobe/`, a file for each slot,
 * whose header says how a drawing for that slot is laid out.
 */
import type { TrailingName } from './config';
import { addedOutfit, addedOutfitNames, addedWearable, addedWearableNames, type WearablePlace } from './registry';

/** The places it can wear something, one thing in each. */
export const WEAR_SLOTS = ['head', 'face', 'body', 'back'] as const;
export type WearSlot = (typeof WEAR_SLOTS)[number];

/**
 * Everything built in, by the slot it is worn in. `none` leads each list.
 *
 * `head` and `face` begin with the original wearables (`WEARABLES`), in
 * their original order.
 */
export const WARDROBE = {
  head: [
    'none',
    'bow',
    'antenna',
    'cap',
    'beanie',
    'headphones',
    'visor',
    'hardhat',
    'propeller',
    'dish',
    'headband',
    'catEars',
    'sprout',
    'goggles',
    'crown',
    'topHat',
    'wizardHat',
    'strawHat',
    'chefHat',
    'halo',
    'flowerCrown',
    'bunnyEars',
    'earmuffs',
    'headlamp',
    'spaceHelmet',
    'deerstalker',
    'tricorn',
    'kabuto',
    'nightcap',
    'knightHelm',
    'vikingHelm',
    'cowboyHat',
    'sailorCap',
    'beret',
    'mortarboard',
    'mohawk',
    'unicornHorn',
    'aviatorCap',
    'spikyHair',
    'plateHeadband',
    'conicalHat',
    'foxMask',
    'oniHorns',
    'twinBuns',
    'peakedCap',
    'bandana',
    'topknot',
    'racingHelmet',
    'leafCrown',
  ],
  face: ['none', 'glasses', 'halfGlasses', 'scope', 'shades', 'monocle', 'moustache', 'ninjaMask', 'eyepatch', 'heroMask', 'heartGlasses', 'cyberVisor', 'whiskerMarks', 'cheekScar', 'sleepMask'],
  body: [
    'none',
    'robe',
    'apron',
    'spacesuit',
    'gi',
    'trenchCoat',
    'pirateCoat',
    'armour',
    'labCoat',
    'pyjamas',
    'hoodie',
    'plateArmour',
    'furTunic',
    'royalRobe',
    'toga',
    'heroSuit',
    'vest',
    'hiVisVest',
    'overalls',
    'sailorTop',
    'smock',
    'beeSuit',
    'jumper',
    'gown',
    'tuxedo',
    'petalDress',
    'leatherJacket',
    'hawaiianShirt',
    'kimono',
    'martialGi',
    'cloudCloak',
    'checkHaori',
    'battleArmour',
    'pilotSuit',
    'schoolJacket',
    'fieldJacket',
    'jersey',
    'blazer',
    'raincoat',
    'cardigan',
    'pufferCoat',
    'tankTop',
    'cheerTop',
    'poloShirt',
    'longCoat',
  ],
  back: ['none', 'staff', 'jetpack', 'katana', 'backpack', 'wings', 'guitar', 'batWings', 'turtleShell', 'greatSword', 'greatScroll', 'quiver'],
} as const satisfies Record<WearSlot, readonly string[]>;

/** A built-in thing to wear, in any slot. */
export type WearName = (typeof WARDROBE)[WearSlot][number];
/** A thing to wear as a host names it: built in, or one a pack registered. */
export type WearId = WearName | (string & {});

/** What it is wearing: one thing, or `none`, in each slot. */
export type Wearing = Record<WearSlot, WearId>;

/** Wearing nothing. */
export const NOTHING_WORN: Wearing = { head: 'none', face: 'none', body: 'none', back: 'none' };

/** How a thing behaves once worn. Everything is optional: a plain thing just sits there. */
export interface WearInfo {
  /** `head`: it sits on top, and makes way for a party hat or a nightcap. */
  top?: boolean;
  /** `face`: it wraps the face, so it is clipped to the body's outline and drawn under the eyes. */
  wraps?: boolean;
  /** `back`: degrees it flutters at rest (wings). */
  flutter?: number;
  /** Points on it that glint now and then, in the drawing's own units. */
  glints?: readonly (readonly [number, number])[];
}

const INFO: Partial<Record<WearName, WearInfo>> = {
  // head: the original hats that sit on top are listed in `TOP_WEARABLES`.
  spaceHelmet: { top: true, glints: [[-12, -29]] },
  deerstalker: { top: true },
  tricorn: { top: true },
  kabuto: { top: true, glints: [[0, -38]] },
  nightcap: { top: true },
  knightHelm: { top: true, glints: [[-9, -30]] },
  vikingHelm: { top: true },
  cowboyHat: { top: true },
  sailorCap: { top: true },
  beret: { top: true },
  mortarboard: { top: true },
  mohawk: { top: true },
  unicornHorn: { top: true, glints: [[0, -44]] },
  aviatorCap: { top: true },
  spikyHair: { top: true },
  plateHeadband: { glints: [[-5.4, -23.4]] },
  conicalHat: { top: true },
  oniHorns: { top: true },
  foxMask: { top: true },
  peakedCap: { top: true },
  bandana: { top: true },
  topknot: { top: true },
  racingHelmet: { top: true },
  leafCrown: { top: true },
  // face
  ninjaMask: { wraps: true },
  heroMask: { wraps: true },
  // back
  staff: { glints: [[-38.5, -50.2]] },
  wings: { flutter: 7 },
  batWings: { flutter: 7 },
  greatSword: { glints: [[30, -38]] },
  katana: { glints: [[-31, 18]] },
};

const NO_INFO: WearInfo = {};

/** How a built-in thing behaves once worn. A pack's wearable, or an unknown name, is plain. */
export function wearInfo(name: unknown): WearInfo {
  return (typeof name === 'string' && Object.hasOwn(INFO, name) ? INFO[name as WearName] : undefined) ?? NO_INFO;
}

const SLOT_OF: ReadonlyMap<string, WearSlot> = new Map(
  WEAR_SLOTS.flatMap((slot) => WARDROBE[slot].filter((name) => name !== 'none').map((name) => [name, slot] as const)),
);

const PLACE_SLOT: Record<WearablePlace, WearSlot> = {
  top: 'head',
  head: 'head',
  face: 'face',
  body: 'body',
  back: 'back',
};

/** The slot a thing is worn in: a built-in thing's own, or the one a pack's wearable asks for. Null for `none` and for a name nobody knows. */
export function slotOf(name: unknown): WearSlot | null {
  if (typeof name !== 'string') return null;
  const builtIn = SLOT_OF.get(name);
  if (builtIn) return builtIn;
  const added = addedWearable(name);
  if (!added) return null;
  const place = added.place ?? 'head';
  return Object.hasOwn(PLACE_SLOT, place) ? PLACE_SLOT[place] : 'head';
}

let choicesFrom: readonly string[] | null = null;
let choices: Record<WearSlot, readonly WearId[]> = WARDROBE;

/**
 * Everything that can be worn in a slot now: the built-in things, then those
 * packs registered for it, in the order they were registered. The same array
 * until a pack adds a wearable, so a UI can compare it cheaply.
 */
export function wearChoices(slot: WearSlot): readonly WearId[] {
  const added = addedWearableNames();
  if (added.length === 0) return WARDROBE[slot] ?? WARDROBE.head;
  if (added !== choicesFrom) {
    choicesFrom = added;
    const next = {} as Record<WearSlot, WearId[]>;
    for (const each of WEAR_SLOTS) next[each] = [...WARDROBE[each]];
    for (const name of added) {
      const at = slotOf(name);
      if (at) next[at].push(name);
    }
    choices = next;
  }
  return choices[slot] ?? choices.head;
}

/** Whether `name` can be worn in `slot`: `none`, a built-in thing of that slot, or a pack's wearable placed there. */
export function wornIn(slot: WearSlot, name: unknown): name is WearId {
  return name === 'none' || slotOf(name) === slot;
}

// ── outfits ─────────────────────────────────────────────────────────────────

/** One pick for every slot, and for the cloth that trails behind. */
export interface Outfit extends Wearing {
  trailing: TrailingName;
}

const outfit = (wear: Partial<Outfit>): Outfit => ({ ...NOTHING_WORN, trailing: 'none', ...wear });

/**
 * Ready-made outfits: each dresses every slot in one go. They are dress and
 * nothing more; any piece can be changed after.
 */
export const OUTFITS = {
  wizard: outfit({ head: 'wizardHat', face: 'halfGlasses', body: 'robe', back: 'staff', trailing: 'cape' }),
  chef: outfit({ head: 'chefHat', face: 'moustache', body: 'apron' }),
  astronaut: outfit({ head: 'spaceHelmet', body: 'spacesuit', back: 'jetpack' }),
  ninja: outfit({ head: 'headband', face: 'ninjaMask', body: 'gi', back: 'katana', trailing: 'scarf' }),
  detective: outfit({ head: 'deerstalker', face: 'monocle', body: 'trenchCoat' }),
  pirate: outfit({ head: 'tricorn', face: 'eyepatch', body: 'pirateCoat' }),
  samurai: outfit({ head: 'kabuto', body: 'armour', back: 'katana' }),
  scientist: outfit({ head: 'goggles', face: 'glasses', body: 'labCoat' }),
  pyjamas: outfit({ head: 'nightcap', body: 'pyjamas' }),
  knight: outfit({ head: 'knightHelm', body: 'plateArmour', back: 'greatSword', trailing: 'cape' }),
  viking: outfit({ head: 'vikingHelm', face: 'moustache', body: 'furTunic' }),
  royal: outfit({ head: 'crown', body: 'royalRobe', trailing: 'cape' }),
  angel: outfit({ head: 'halo', body: 'toga', back: 'wings' }),
  superhero: outfit({ face: 'heroMask', body: 'heroSuit', trailing: 'cape' }),
  cowboy: outfit({ head: 'cowboyHat', body: 'vest' }),
  builder: outfit({ head: 'hardhat', body: 'hiVisVest' }),
  farmer: outfit({ head: 'strawHat', body: 'overalls' }),
  sailor: outfit({ head: 'sailorCap', body: 'sailorTop' }),
  artist: outfit({ head: 'beret', body: 'smock' }),
  bee: outfit({ head: 'antenna', body: 'beeSuit', back: 'wings' }),
  cat: outfit({ head: 'catEars' }),
  dj: outfit({ head: 'headphones', face: 'shades', body: 'hoodie' }),
  winter: outfit({ head: 'earmuffs', body: 'jumper' }),
  graduate: outfit({ head: 'mortarboard', body: 'gown' }),
  magician: outfit({ head: 'topHat', body: 'tuxedo', trailing: 'cape' }),
  fairy: outfit({ head: 'flowerCrown', body: 'petalDress', back: 'wings' }),
  rocker: outfit({ head: 'mohawk', body: 'leatherJacket', back: 'guitar' }),
  aviator: outfit({ head: 'aviatorCap', body: 'leatherJacket', trailing: 'scarf' }),
  holiday: outfit({ head: 'strawHat', face: 'heartGlasses', body: 'hawaiianShirt' }),
  unicorn: outfit({ head: 'unicornHorn' }),
  festival: outfit({ head: 'foxMask', body: 'kimono' }),
  demon: outfit({ head: 'oniHorns', back: 'batWings' }),
  fighter: outfit({ head: 'spikyHair', body: 'martialGi' }),
  shinobi: outfit({ head: 'plateHeadband', face: 'whiskerMarks', body: 'gi', back: 'greatScroll' }),
  wanderer: outfit({ head: 'conicalHat', body: 'cloudCloak' }),
  slayer: outfit({ face: 'cheekScar', body: 'checkHaori', back: 'katana' }),
  pilot: outfit({ face: 'cyberVisor', body: 'pilotSuit' }),
  hermit: outfit({ face: 'shades', body: 'hawaiianShirt', back: 'turtleShell' }),
  elite: outfit({ face: 'scope', body: 'battleArmour' }),
  magical: outfit({ head: 'twinBuns', body: 'sailorTop', trailing: 'ribbon' }),
} as const satisfies Record<string, Outfit>;

export type OutfitName = keyof typeof OUTFITS;

export const OUTFIT_NAMES = Object.keys(OUTFITS) as OutfitName[];

/** An outfit as a host names it: one of \`OUTFITS\`, or one a pack registered (\`registerOutfits\`). */
export type OutfitId = OutfitName | (string & {});

/** The outfit by that name, built in or from a pack, or null: for a name from storage or untyped code. */
export function outfitNamed(name: unknown): Outfit | null {
  if (typeof name !== 'string') return null;
  if (Object.hasOwn(OUTFITS, name)) return OUTFITS[name as OutfitName];
  return addedOutfit(name)?.outfit ?? null;
}

let outfitSeen: readonly string[] | null = null;
let outfitAll: readonly OutfitId[] = OUTFIT_NAMES;

/**
 * Every outfit there is: the built-in ones in \`OUTFITS\` order, then those
 * packs added, in the order they were registered. The same array until one
 * is added, so a UI can compare it cheaply.
 */
export function outfitNames(): readonly OutfitId[] {
  const added = addedOutfitNames();
  if (added !== outfitSeen) {
    outfitSeen = added;
    outfitAll = added.length === 0 ? OUTFIT_NAMES : [...OUTFIT_NAMES, ...added];
  }
  return outfitAll;
}

/** Which ready-made outfit this is, slot for slot (a built-in one first), or null when it is a mix of its own. */
export function outfitOf(wear: Readonly<Wearing>, trailing: TrailingName): OutfitId | null {
  for (const name of outfitNames()) {
    const each = outfitNamed(name);
    if (each && each.trailing === trailing && WEAR_SLOTS.every((slot) => each[slot] === wear[slot])) return name;
  }
  return null;
}

/**
 * What a look comes to, slot by slot. `wear` says it outright; `wearable`,
 * the older single choice, fills its own slot when `wear` leaves that slot
 * empty. Anything that is not worn in the slot it was given for is left off.
 */
export function wearing(look: { wear?: Partial<Wearing> | null; wearable?: unknown }): Wearing {
  const out: Wearing = { ...NOTHING_WORN };
  const wear = look.wear;
  if (wear !== null && typeof wear === 'object') {
    for (const slot of WEAR_SLOTS) {
      const name = wear[slot];
      if (name !== 'none' && slotOf(name) === slot) out[slot] = name as WearId;
    }
  }
  const single = slotOf(look.wearable);
  if (single && out[single] === 'none') out[single] = look.wearable as WearId;
  return out;
}
