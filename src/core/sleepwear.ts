/**
 * How what it wears goes to sleep. Each piece of the wardrobe settles in its
 * own way when its wearer nods off (a hat slides low, glasses slip, wings
 * fold, a sword is laid on the ground), so any mix of pieces sleeps sensibly.
 * A few whole outfits also have a sleep of their own (`SIGNATURE_SLEEPS`).
 *
 * This is the table only. `Flair` reads it and does the moving.
 */
import { addedWearable } from './registry';
import type { OutfitName, WearName } from './wardrobe';

/**
 * Where a worn thing settles for the night, as a change from where it is
 * worn. Distances are body units (the body's radius is 26), y grows downward
 * and a positive turn is clockwise. Everything is optional.
 */
export interface Settle {
  /** Moved by this much. */
  x?: number;
  y?: number;
  /** Turned by this many degrees, about `about`. */
  rot?: number;
  /** The point in the drawing it turns and is sized about. The middle of the body when left out. */
  about?: readonly [number, number];
  /** Its size, and its width alone, as factors. */
  scale?: number;
  wide?: number;
  /** How solid it is: 1 when left out. */
  opacity?: number;
  /** How far it rises with each breath in. */
  breath?: number;
  /** How much it swells with each breath in, as a fraction. */
  swell?: number;
  /** Degrees it rocks to and fro, slowly. */
  rock?: number;
  /** `back`: it is put down, so it stays where it lies rather than following the body. */
  down?: boolean;
}

const HAT: readonly [number, number] = [0, -22];

/**
 * Every built-in piece that does something when its wearer sleeps. A piece
 * that is not here stays as it is worn: a helmet, a mask, a scar.
 */
export const SETTLES: Partial<Record<WearName, Settle>> = {
  // ── head: hats slide low over the brow and tilt ───────────────────────────
  cap: { y: 6, rot: 11, about: HAT, breath: 0.6 },
  beanie: { y: 4, breath: 0.5 },
  hardhat: { y: 6, rot: -12, about: HAT, breath: 0.5 },
  topHat: { x: 1, y: 8, rot: 13, about: HAT, breath: 0.8 },
  wizardHat: { y: 5, rot: 11, about: [0, -18], swell: 0.05, breath: 0.8 },
  strawHat: { y: 8, rot: -8, about: HAT, breath: 0.7 },
  chefHat: { y: 3, rot: 13, about: [0, -22], swell: 0.08, breath: 0.6 },
  deerstalker: { y: 6, rot: 8, about: HAT, breath: 0.6 },
  tricorn: { y: 7, rot: -10, about: HAT, breath: 0.6 },
  cowboyHat: { y: 9, rot: 10, about: HAT, breath: 0.8 },
  sailorCap: { y: 5, rot: -14, about: HAT, breath: 0.5 },
  beret: { x: 3, y: 4, rot: 9, about: HAT, breath: 0.4 },
  mortarboard: { y: 5, rot: -12, about: HAT, breath: 0.5 },
  conicalHat: { y: 9, rot: 6, about: HAT, breath: 0.8 },
  peakedCap: { y: 6, rot: 10, about: HAT, breath: 0.6 },
  nightcap: { breath: 0.8, rock: 2 },
  // Things that slip, droop or wilt.
  crown: { x: 6, y: 3, rot: 21, about: [0, -24], breath: 0.4 },
  halo: { y: 7, rot: -14, about: [0, -40], opacity: 0.6, breath: 1.2 },
  catEars: { y: 1, scale: 0.8, wide: 1.22, about: [0, -20] },
  bunnyEars: { y: 2, rot: 9, about: [0, -24], breath: 0.4 },
  antenna: { rot: 34, about: [0, -26] },
  sprout: { rot: 36, scale: 0.9, about: [0, -26] },
  propeller: { y: 2, rot: 8, about: HAT },
  dish: { rot: 24, about: [5, -26] },
  bow: { y: 2, rot: -13, about: [-10, -22] },
  headphones: { y: 2, rot: 8, breath: 0.4 },
  goggles: { y: 3, rot: -6, about: HAT },
  flowerCrown: { y: 2, rot: 8, about: HAT, breath: 0.4 },
  vikingHelm: { y: 1, rot: 7, about: HAT },
  mohawk: { rot: 15, scale: 0.9, wide: 1.1, about: [0, -18] },
  spikyHair: { scale: 0.88, wide: 1.08, about: [0, -14] },
  plateHeadband: { y: 2, rot: -5 },
  leafCrown: { y: 2, rot: 8, about: HAT, breath: 0.4 },
  // The bun leans over.
  topknot: { rot: 7, about: [0, -27] },
  // Worn on the side of the head; asleep it is pulled down over the face.
  foxMask: { x: -15, y: 23, rot: -20, scale: 1.25, about: [17, -26], breath: 0.5 },

  // ── face: glasses slip, a lens goes dark ──────────────────────────────────
  glasses: { y: 3.5, rot: 9, breath: 0.3 },
  halfGlasses: { y: 4, rot: -8, breath: 0.3 },
  heartGlasses: { y: 4, rot: 10, breath: 0.3 },
  // Slid right down the nose, so the shut eyes show over them.
  shades: { y: 10.5, rot: 6, breath: 0.3 },
  monocle: { y: 9, rot: 14, about: [-15, -6], rock: 7 },
  scope: { opacity: 0.5 },
  cyberVisor: { y: 1, opacity: 0.55 },
  moustache: { swell: 0.1, rock: 3, about: [0, 12] },
  // Worn pushed up on the forehead; asleep it is pulled down over the eyes, which is what it is for.
  sleepMask: { y: 13, breath: 0.3 },

  // ── back: wings fold, and what it carries is put down ─────────────────────
  wings: { y: 4, wide: 0.6, swell: 0.03 },
  batWings: { y: 5, wide: 0.55, swell: 0.03 },
  // Laid on the ground behind it, an end out either side.
  staff: { x: 15, y: 48, rot: -70, about: [-31, -24], down: true },
  greatSword: { x: 0, y: 38, rot: 42.6, about: [0.5, -14.5], down: true },
  katana: { x: 2, y: 32, rot: 42.8, about: [-1.5, -9], down: true },
  guitar: { x: 3, y: 32, rot: 41, about: [-5, -10], down: true },
  greatScroll: { x: -12, y: 11, rot: -4, about: [0, 11], down: true },
  backpack: { x: -31, y: 3, rot: -9, scale: 0.92, about: [0, 24], down: true },
};

const NO_SETTLE: Settle = {};

/** How a piece settles for the night: a built-in one, or a pack's that says how. Anything else stays as it is worn. */
export function settleOf(name: unknown): Settle {
  if (typeof name !== 'string') return NO_SETTLE;
  if (Object.hasOwn(SETTLES, name)) return SETTLES[name as WearName] ?? NO_SETTLE;
  return addedWearable(name)?.settle ?? NO_SETTLE;
}

/**
 * The outfits that sleep in a way of their own, when every piece of the
 * outfit is worn. The per-piece settling still applies under it, except
 * where the signature says otherwise.
 *
 * - `astronaut`: weightless, drifting and slowly turning above the ground.
 * - `hermit`: pulled into its shell, which rocks as it breathes.
 * - `knight`: standing guard asleep, leaning on its sword, nodding and catching itself.
 * - `wizard`: the hat snores, and the staff floats beside it with its crystal aglow.
 * - `dj`: headphones on, breathing notes, bobbing to a slow beat in its sleep.
 * - `cat`: curled into a loaf, paws tucked, purring.
 * - `angel`: afloat on a cloud, the halo a nightlight.
 * - `ninja`: upright, one eye open.
 */
export const SIGNATURE_SLEEPS = ['astronaut', 'hermit', 'knight', 'wizard', 'dj', 'cat', 'angel', 'ninja'] as const satisfies readonly OutfitName[];
export type SignatureSleep = (typeof SIGNATURE_SLEEPS)[number];

const SIGNATURES: ReadonlySet<string> = new Set(SIGNATURE_SLEEPS);

/**
 * Where a signature sleep has a piece settle differently from the table
 * above. An empty entry keeps the piece exactly as it is worn.
 */
export const SIGNATURE_SETTLES: Record<SignatureSleep, Partial<Record<WearName, Settle>>> = {
  astronaut: {},
  // The shell rocks on the ground as it breathes; the glasses inside it are not seen.
  hermit: { turtleShell: { y: 9, rock: 4, about: [4, 24], swell: 0.03 }, shades: {} },
  // The sword on its back is the one stood in the ground beside it.
  knight: { greatSword: { opacity: 0 } },
  // The hat snores, and the staff hangs in the air beside it.
  wizard: {
    wizardHat: { y: 5, rot: 11, about: [0, -18], swell: 0.13, breath: 1.4 },
    staff: { x: -3, y: -7, rot: 10, about: [-31, -24], breath: 3, rock: 5 },
  },
  // Headphones and shades stay on: it is still listening.
  dj: { headphones: {}, shades: {} },
  cat: {},
  // The halo stays lit, as a nightlight.
  angel: { halo: { y: 6, rot: -10, about: [0, -40], opacity: 0.92, breath: 1.6 } },
  // Armed, even asleep.
  ninja: { katana: {} },
};

/** How a piece settles under a signature sleep, or in its own way when the signature has nothing to say about it. */
export function settleFor(name: unknown, signature: SignatureSleep | null): Settle {
  if (signature !== null && typeof name === 'string') {
    const own = SIGNATURE_SETTLES[signature];
    if (Object.hasOwn(own, name)) return own[name as WearName] ?? NO_SETTLE;
  }
  return settleOf(name);
}

/** The signature sleep of an outfit, or null when it sleeps piece by piece. */
export function signatureSleep(outfit: string | null): SignatureSleep | null {
  return outfit !== null && SIGNATURES.has(outfit) ? (outfit as SignatureSleep) : null;
}

/** How it sleeps in what it wears. `plain` is a nightcap and nothing else; `settled` adds each piece's own way; `signature` adds the outfits' own sleeps. */
export const SLEEP_STYLES = ['plain', 'settled', 'signature'] as const;
export type SleepStyle = (typeof SLEEP_STYLES)[number];
