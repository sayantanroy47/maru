/**
 * A complete, small pack: the starting point for a package of your own.
 *
 * What a pack is. A pack is one plain value, a `MaruPack`, that brings the
 * avatar content it does not have built in: things to wear, feelings it can
 * act out, pastimes it plays when nothing needs it, drawings, superpowers,
 * ready-made outfits, colour sets and temperaments. Every part is optional
 * except `name`. This one has a headband (which slips when it falls asleep),
 * a salute, a ball it bounces (and the drawing of the ball), an outfit that
 * wears the headband with a built-in jersey, a colour set and a temperament.
 * The built-in content is written in these same shapes, so anything the
 * library's own feelings and pastimes do, a pack's can.
 *
 * Registering it. Call `registerPack(examplePack)` once, at start-up. It may
 * come before or after the avatar is mounted, and calling it again does
 * nothing. A wearable is a choice the configuration makes, so register the
 * pack before the configuration that wears it is first applied, or apply that
 * configuration again afterwards. After registering, the names below work
 * everywhere a built-in one does: `{ type: 'express', emotion:
 * 'example.salute' }`, `{ type: 'pastime', name: 'example.bounce' }`,
 * `look.wear: { head: 'example.headband' }` (a wearable's `place` says which
 * slot it is worn in), `look.outfit: 'example.athlete'`, the `palette` and
 * `personality` props, `behavior.pastimeKinds`, and the settings panel's
 * wardrobe, outfits, colours, temperaments and pastime list.
 *
 * Publishing one. A pack is an npm package of its own. It lists `maru-kit`
 * as a peer dependency (so the host's copy is the one it registers with),
 * imports only types and helpers from it, and exports the pack value:
 *
 *   // package.json: "peerDependencies": { "maru-kit": ">=2.0.0" }
 *   import type { MaruPack } from 'maru-kit';
 *   export const acmePack: MaruPack = { name: 'acme', wearables: { … } };
 *
 * Nothing is registered when the package is imported; the host decides when,
 * by calling `registerPack(acmePack)`. That keeps the package free of side
 * effects, so a bundler can leave it out when it is not used.
 *
 * Naming. Every name a pack adds is its own prefix, a dot, and the name:
 * `acme.headband`, `acme.salute`. The prefix is lowercase letters, digits and
 * hyphens, starting with a letter; the name after the dot is letters, digits
 * and hyphens, starting with a letter; the whole is at most 64 characters.
 * Registration skips any other name with a warning. A dotted name can never
 * clash with a built-in one (none has a dot), it is a plain string wherever a
 * name is used (an event, a configuration key, a stored setting, an attribute
 * value), and a stored setting that names something from a pack is kept even
 * in a session where that pack is not loaded. Use the same prefix for
 * everything in one pack, and pick one unlikely to be taken.
 */
import type { FeelingDef, MaruPack, OutfitDef, PaletteDef, PastimeDef, PersonalityDef, Shape, WearableDef } from '../src/core';

// ── a wearable ──────────────────────────────────────────────────────────────

/**
 * A plain headband with a round badge. Drawn in body units: the body is a
 * circle of radius 26 around the origin, so the band hugs the upper head. The
 * paints are the avatar's own (`wear`, `wearAccent`, `outline`), so it takes
 * the colours a person chose.
 */
const headband: WearableDef = {
  title: 'Headband',
  place: 'head',
  // Asleep, it slips down over one eye and tilts, about the middle of the band.
  settle: { y: 4, rot: -12, about: [0, -12] },
  sprite: [
    { d: 'M-24.8 -12Q0 -19.6 24.8 -12L24.4 -6.6Q0 -14.2 -24.4 -6.6Z', fill: 'wear', stroke: 'outline', width: 1.4 },
    { d: 'M-3.2 -12.6A3.2 3.2 0 1 0 3.2 -12.6A3.2 3.2 0 1 0 -3.2 -12.6Z', fill: 'wearAccent', stroke: 'outline', width: 1.1 },
  ],
};

// ── a feeling ───────────────────────────────────────────────────────────────

/** Where the hand goes for a salute: to the brow. One array, since `hands` is asked every frame. */
const SALUTE_HAND = [{ x: 17, y: -19 }] as const;
const SALUTE_MOUTH = [0.18, 0.7] as const;

/**
 * A crisp salute: it stands up straight, sets its brows, brings a hand to its
 * brow with a little snap, and is pleased with itself for it.
 */
const salute: FeelingDef = {
  title: 'Salute',
  ms: 1_800,
  lifts: 'cheer',
  pose(p, { e, k, still }) {
    // Move each target toward where the salute wants it, by how fully it is played.
    p.stretch += 0.07 * k;
    p.pear -= 0.25 * k;
    p.slant += (-10 - p.slant) * k;
    p.lid += (0.18 - p.lid) * k;
    p.gazeX += (0 - p.gazeX) * k;
    p.gazeY += (-0.15 - p.gazeY) * k;
    // The snap: a quick tilt as the hand comes up, then still.
    const snap = still ? 0 : Math.sin(Math.min(1, e / 260) * Math.PI);
    p.rot += -4 * snap * k;
  },
  mouth: () => SALUTE_MOUTH,
  hands: () => SALUTE_HAND,
  begin(kit) {
    if (kit.emotes.manga) kit.spawn({ kind: 'spark', life: 600, x: 26, y: -26, scale0: 0.6, scale1: 1.4, spin: 180 });
    kit.letter('ビシッ', 28, -38, 8);
  },
};

// ── a pastime, and the drawing it uses ──────────────────────────────────────

/** The ball, in body units around its own centre. */
const ball: readonly Shape[] = [
  { d: 'M-4.6 0A4.6 4.6 0 1 0 4.6 0A4.6 4.6 0 1 0 -4.6 0Z', fill: 'error', stroke: 'outline', width: 1.2 },
  { d: 'M-4.4 -1Q0 1.6 4.4 -1', stroke: 'paper', width: 1 },
];

/** How many times it bounces the ball. */
const BOUNCES = 3;
/** Where the ball is held, and where the floor is, in body units. */
const HAND_Y = 0;
const FLOOR_Y = 22;

/** How far down the ball is, 0 in the hand to 1 on the floor, `q` of the way through. */
function drop(q: number): number {
  return Math.abs(Math.sin(Math.PI * q * BOUNCES));
}

/**
 * Bouncing a ball: down, up, three times, eyes on it all the way. It is
 * caught every time, or the last bounce gets away and rolls off.
 */
const bounce: PastimeDef = {
  title: 'Bounce a ball',
  ms: 5_000,
  versions: [
    { name: 'caught', feelings: ['joy', 'example.salute'] },
    { name: 'dropped', feelings: ['embarrassed', 'laugh'] },
  ],
  leans: { happy: 1.5, tired: 0.5 },
  rests: { stress: 0.1 },
  pose(p, { q, v, k }) {
    const lost = v === 'dropped' && q > 2 / 3;
    // Eyes follow the ball down and up; once it is lost they follow it away.
    p.gazeX += ((lost ? 0.9 : 0.55) - p.gazeX) * k;
    p.gazeY += ((lost ? 0.7 : drop(q) * 0.8) - p.gazeY) * k;
    p.y += 1.5 * drop(q) * k;
    if (lost) p.open += (1.2 - p.open) * k;
  },
  stage(kit) {
    const { q, v } = kit;
    const lost = v === 'dropped' && q > 2 / 3;
    // Once lost, it rolls away along the floor.
    const away = lost ? (q - 2 / 3) * 3 : 0;
    const x = 20 + 40 * away;
    const y = lost ? FLOOR_Y : HAND_Y + (FLOOR_Y - HAND_Y) * drop(q);
    kit.put('example.ball', x, y, q * 720);
    if (!lost) kit.hand(20, HAND_Y - 6);
    // A puff of dust each time it hits the floor.
    for (let i = 0; i < BOUNCES; i++) {
      if (kit.once(`thud${i}`, (i + 0.5) / BOUNCES) && kit.emotes.manga && !(lost && i === BOUNCES - 1)) {
        kit.spawn({ kind: 'dust', life: 450, x, y: FLOOR_Y + 4, scale0: 0.5, scale1: 1.1 });
      }
    }
    if (lost && kit.once('oops', 0.72)) kit.sweat();
    return { mouth: lost ? [0.45, 0] : [0.12, 0.6], head: null };
  },
};

// ── an outfit, a colour set and a temperament ──────────────────────────────

/** Its own headband with a built-in jersey: an outfit may wear a pack's pieces and built-in ones together. */
const athlete: OutfitDef = { title: 'Athlete', head: 'example.headband', body: 'jersey' };

/** A dusky violet body with a warm blush. Colours are hex, keyed as `AvatarColors` is. */
const dusk: PaletteDef = { title: 'Dusk', colors: { body: '#5b4b8a', blush: '#ff9eb5' } };

/** Calmer than `balanced`: fewer fidgets, softer motion. What the host sets itself still wins. */
const steady: PersonalityDef = { title: 'Steady', behavior: { motion: 0.85, fidgets: 0.5 } };

// ── the pack ────────────────────────────────────────────────────────────────

/** The example pack: register it with `registerPack(examplePack)`. */
export const examplePack: MaruPack = {
  name: 'example',
  sprites: { 'example.ball': ball },
  wearables: { 'example.headband': headband },
  feelings: { 'example.salute': salute },
  pastimes: { 'example.bounce': bounce },
  outfits: { 'example.athlete': athlete },
  palettes: { 'example.dusk': dusk },
  personalities: { 'example.steady': steady },
};
