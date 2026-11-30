/**
 * Every drawing the avatar uses besides its body and eyes: manga symbols and
 * backdrops, props, wearables, hands and feet. Plain path data, so any
 * renderer can draw them. Each sprite is a short list of shapes around its own
 * origin, painted back to front.
 *
 * Everything is drawn in body units: the body is a circle of radius 26.
 * Props are drawn oversized on purpose, the way a chibi character holds
 * things. Wearables are drawn in body coordinates, so they sit in the right
 * place with no offset.
 */

import { O, circle, ellipse, focus, hexagon, rays, star, sunburst, tilted } from './shape-kit';
import { MOVIE_TO_TEA_PROPS } from './sprites/movie-fishing-kite-painting-cards-magic-tea';
import { ORIGAMI_TO_SOCCER_PROPS } from './sprites/origami-yoyo-cube-cat-icecream-karaoke-soccer';
import { PASTIME_ENDING_PROPS } from './sprites/pastime-endings';
import { FEELING_MARKS } from './sprites/feeling-marks';
import type { SuperSpriteKind } from './sprites/superpowers/index';
import { WARDROBE_HEAD } from './sprites/wardrobe/head';
import { WARDROBE_FACE } from './sprites/wardrobe/face';
import { WARDROBE_BODY } from './sprites/wardrobe/body';
import { WARDROBE_BACK } from './sprites/wardrobe/back';
import { BEDDING } from './sprites/bedding';
import { addedWearable, addedWearableNames, storeWearable, type WearableDef } from './registry';

/** A named colour. Renderers map these to the `--maru-*` colours. */
export type Paint =
  | 'ink'
  | 'outline'
  | 'paper'
  | 'body'
  | 'shade'
  | 'eye'
  | 'attention'
  | 'error'
  | 'spark'
  | 'love'
  | 'drop'
  | 'wear'
  | 'wearShade'
  | 'wearAccent'
  | 'power'
  | 'powerCore'
  | 'wood'
  | 'woodLight'
  | 'metal'
  | 'metalShade'
  | 'leaf'
  | 'glass'
  | 'visor'
  | 'mouth'
  // Fixed, bright colours for superpowers: the same whatever colour the avatar is.
  | 'fxRed'
  | 'fxOrange'
  | 'fxGold'
  | 'fxGreen'
  | 'fxCyan'
  | 'fxBlue'
  | 'fxPurple'
  | 'fxPink'
  | 'fxWhite'
  | 'fxBlack'
  | 'fxGrey'
  | 'fxBrown'
  // The same colours as light rather than as paint. `glow…` is a white-hot
  // heart fading out through the colour to nothing: an orb, a flash, a blast.
  // `soft…` is the colour alone, fading to nothing at the edge: haze, an aura,
  // a darkened sky. `beam…` is a bar of light: white down the middle, the
  // colour either side, nothing at the top and bottom edges.
  | `glow${FxName}`
  | `soft${FxName}`
  | `beam${FxName}`;

/** The fixed colours, by the name that follows `fx`, `glow`, `soft` and `beam`. */
export type FxName = 'Red' | 'Orange' | 'Gold' | 'Green' | 'Cyan' | 'Blue' | 'Purple' | 'Pink' | 'White' | 'Black' | 'Grey' | 'Brown';
export const FX_NAMES: readonly FxName[] = ['Red', 'Orange', 'Gold', 'Green', 'Cyan', 'Blue', 'Purple', 'Pink', 'White', 'Black', 'Grey', 'Brown'];

export interface Shape {
  d: string;
  fill?: Paint;
  stroke?: Paint;
  /** Stroke width in the sprite's own units. */
  width?: number;
  opacity?: number;
}

/** Things people can choose to put on it. Its eyes always stay readable. */
export const WEARABLES = [
  'none',
  'glasses',
  'halfGlasses',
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
  'scope',
  'shades',
  'monocle',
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
] as const;
export type WearableName = (typeof WEARABLES)[number];
/** A wearable as a host names it: one of `WEARABLES`, or one a pack registered (`registerWearables`). */
export type WearableId = WearableName | (string & {});

type CoreSpriteKind =
  // symbols
  | 'z'
  | 'spark'
  | 'glint'
  | 'heart'
  | 'drop'
  | 'note'
  | 'dot'
  | 'bang'
  | 'question'
  | 'burst'
  | 'rays'
  | 'anger'
  | 'gloom'
  | 'shock'
  | 'puff'
  | 'bulb'
  | 'bubble'
  | 'dust'
  | 'bolt'
  | 'ember'
  | 'streak'
  | 'rock'
  | 'cloud'
  | 'cloudTail'
  | 'tears'
  | 'soul'
  | 'confettiA'
  | 'confettiB'
  | 'confettiC'
  | 'confettiD'
  | 'streamerA'
  | 'streamerB'
  // backdrops
  | 'focusA'
  | 'focusB'
  | 'sunburst'
  // lettering: the text comes with the frame
  | 'sfx'
  // a drawing that comes with the frame: a prop the host registered
  | 'custom'
  // eyes that replace the usual strokes for a moment
  | 'eyeStar'
  | 'eyeSpiral'
  | 'eyeHeart'
  | 'eyeCross'
  // body parts that only appears when needed
  | 'hand'
  | 'foot'
  // held props
  | 'book'
  | 'bookFlip'
  | 'magnifier'
  | 'pencil'
  | 'scribble'
  | 'wrench'
  | 'nut'
  | 'globe'
  | 'plane'
  | 'broom'
  | 'plug'
  // things for its pastimes
  | 'mug'
  | 'steam'
  | 'cookie'
  | 'cookieBite'
  | 'cookieLast'
  | 'crumb'
  | 'console'
  | 'gum'
  | 'wand'
  | 'phone'
  | 'balloon'
  | 'umbrella'
  | 'butterfly'
  | 'pot'
  | 'potBloom'
  | 'potWilt'
  | 'can'
  | 'manga'
  | 'mangaFlip'
  | 'pip'
  | 'bowl'
  | 'noodle'
  | 'brush'
  | 'moon'
  // props worn for a moment
  | 'partyHat'
  | 'nightcap'
  | 'bandage'
  // moving parts of wearables
  | 'blade'
  | 'bladeBlur'
  | 'signal'
  | 'bandTails'
  | 'beaniePom'
  | 'scopeReadA'
  | 'scopeReadB'
  | 'scopeCrack'
  | 'shadesGlint'
  | 'ribbonTails'
  | 'earFlop'
  | 'lampGlow'
  // wearables
  | Exclude<WearableName, 'none'>;

/**
 * The most shapes one drawing may have: a built-in sprite, or one a pack
 * registers (a pack's drawing with more is skipped, with a warning). The
 * painter builds a drawing's paths once, when it first shows, and every frame
 * after only moves it, so a detailed drawing costs nodes, not time per frame.
 */
export const MAX_SPRITE_SHAPES = 64;

const HEART =
  'M0 4.4C-6.2 0.2 -4.8 -4.6 -2.3 -4.6C-0.9 -4.6 0 -3.6 0 -2.6C0 -3.6 0.9 -4.6 2.3 -4.6C4.8 -4.6 6.2 0.2 0 4.4Z';
const DROP = 'M0 -4.6C2.6 -1 3.4 0.6 3.4 1.9A3.4 3.4 0 0 1 -3.4 1.9C-3.4 0.6 -2.6 -1 0 -4.6Z';
const SPARK = 'M0 -5.2Q0.9 -0.9 5.2 0Q0.9 0.9 0 5.2Q-0.9 0.9 -5.2 0Q-0.9 -0.9 0 -5.2Z';
const QUESTION_HOOK = 'M-4.8 -6.2C-4.8 -13.6 5.4 -13.6 5.4 -6.4C5.4 -2 0.2 -2.4 0.2 2.4';
const CONFETTI = 'M-2.4 -1.3H2.4V1.3H-2.4Z';

// An open book, seen from behind: the reader is on the far side of it, so
// we see the covers and the spine, with the pages just showing over the top.
const BOOK_PAGES = 'M-18.6 -12.6L0 -9L18.6 -12.6V-9.4L0 -5.8L-18.6 -9.4Z';
const BOOK_COVERS = 'M-20 -9.8L0 -6.2L20 -9.8V11.6L0 15.2L-20 11.6Z';
const BOOK_SPINE = 'M-2.4 -6.6L0 -6.2L2.4 -6.6V14.8L0 15.2L-2.4 14.8Z';
const BOOK_LABEL = 'M5.6 -4.4L16.4 -6.4V-1.2L5.6 0.8Z';
const BOOK_TRIM = 'M-16.6 -4.8L-5.6 -2.8M-16.6 8.4L-5.6 10.4M5.6 10.4L16.4 8.4';

const NOODLE_STICKS = 'M0 0L13 -12M1.6 1L15 -10';
const NOODLE_STRANDS = 'M-0.4 0Q-3 4 -0.6 7Q1.6 10 -0.8 13M1.4 0.8Q3.6 4.6 1.6 8Q0 11 2 14';
const MANGA_LINES = 'M11 3L3.6 -4.4M11 3L11 -6.6M11 3L18.4 -7M11 3L18.6 2.6M11 3L18 11M11 3L10 13M11 3L3.6 10.6M11 3L3.4 3';
const MANGA_STAR = 'M11 -2.6L12.8 1.2L16.6 3L12.8 4.8L11 8.6L9.2 4.8L5.4 3L9.2 1.2Z';
const MANGA_LABELS = 'M-16.4 -4.8L-6 -3V0.2L-16.4 -1.6ZM-16.4 6.4L-10 7.5V10.4L-16.4 9.3Z';
const POT: Shape[] = [
  { d: 'M-8 0H8L6 10H-6Z', fill: 'woodLight', stroke: 'outline', width: O },
  { d: 'M-9.4 -3H9.4V0.6H-9.4Z', fill: 'wood', stroke: 'outline', width: 1.3 },
];
const MUG_HANDLE = 'M10 -4.8H13Q18.4 -4.8 18.4 0.6Q18.4 6 13 6H10';
const STEAM = 'M0 6C-3.6 3 3.6 0.4 0 -2.8C-2.8 -5 1.6 -6.6 0.6 -9';

// Parts of wearables used by more than one shape.
// A wedge: tall by the ear, cut away toward the nose, the way a battle scope's lens sweeps across one eye.
const SCOPE_LENS = 'M3.4 -12L17.8 -13.2Q19.6 -13.2 19.6 -11.4V9Q19.6 11.2 17.4 11L6.2 9.8Q4.2 9.6 3.8 7.6L1.6 -9.8Q1.4 -11.8 3.4 -12Z';
const SHADES_LENSES =
  'M2 -8.2Q2 -9.8 3.6 -9.8H15.2Q16.8 -9.8 16.6 -8L15.8 2.4Q15 9 9.4 9Q3.8 9 2.8 2.6Z' +
  'M-2 -8.2Q-2 -9.8 -3.6 -9.8H-15.2Q-16.8 -9.8 -16.6 -8L-15.8 2.4Q-15 9 -9.4 9Q-3.8 9 -2.8 2.6Z';
const SHADES_BROW = 'M-16.8 -9.4Q-9.6 -11.2 -2 -9.6Q0 -11 2 -9.6Q9.6 -11.2 16.8 -9.4';
const FLOWER_VINE = 'M-24.4 -12.6Q-20 -22.4 -10 -25.6Q0 -28.4 10 -25.6Q20 -22.4 24.4 -12.6';
const LAMP_RAYS = 'M0 -7V-11.6M-5.4 -5.4L-8.4 -8.4M5.4 -5.4L8.4 -8.4M-7.4 0H-11.6M7.4 0H11.6';
const CHEF_PUFF = puff(0, -42, 14.6, 7, -Math.PI / 2);

const CORE_SPRITES: Record<CoreSpriteKind, readonly Shape[]> = {
  // ── symbols ───────────────────────────────────────────────────────────────
  z: [
    { d: 'M-3.6 -4H3.6L-3.6 4H3.6', stroke: 'outline', width: 4.2 },
    { d: 'M-3.6 -4H3.6L-3.6 4H3.6', stroke: 'paper', width: 2.1 },
  ],
  spark: [{ d: SPARK, fill: 'spark', stroke: 'outline', width: 0.8 }],
  /** The white flash off a lens, or a twinkle. */
  glint: [{ d: SPARK, fill: 'paper', stroke: 'spark', width: 0.9 }],
  heart: [{ d: HEART, fill: 'love', stroke: 'outline', width: 0.9 }],
  drop: [
    { d: DROP, fill: 'drop', stroke: 'outline', width: 0.9 },
    { d: 'M-1.4 0.6Q-1.6 2.4 -0.2 3', stroke: 'paper', width: 0.9 },
  ],
  note: [{ d: 'M-0.6 -5L3.8 -3.6V-1.3L0.6 -2.3V2.9A2.3 1.9 0 1 1 -0.6 1.3Z', fill: 'ink' }],
  dot: [{ d: circle(0, 0, 2.2), fill: 'outline' }],
  // A fat tapered stroke and a dot, drawn by hand rather than set in a font.
  bang: [
    {
      d: 'M-3.6 -11.2C-4.2 -13.4 4.2 -13.4 3.6 -11.2L1.5 2C1.2 3.6 -1.2 3.6 -1.5 2Z',
      fill: 'attention',
      stroke: 'outline',
      width: 1.7,
    },
    { d: circle(0, 8.4, 2.8), fill: 'attention', stroke: 'outline', width: 1.7 },
  ],
  question: [
    { d: QUESTION_HOOK, stroke: 'outline', width: 7.6 },
    { d: circle(0.2, 8.6, 2.8), fill: 'attention', stroke: 'outline', width: 1.7 },
    { d: QUESTION_HOOK, stroke: 'attention', width: 4.4 },
  ],
  // The spiky shout bubble behind a ! or ?.
  burst: [{ d: star(11, 18.5, 13.2), fill: 'paper', stroke: 'outline', width: 1.5 }],
  rays: [{ d: rays(10, 15, 23), stroke: 'ink', width: 1.7 }],
  anger: [
    {
      d: 'M-1.4 -6Q-1.4 -1.4 -6 -1.4M1.4 -6Q1.4 -1.4 6 -1.4M-1.4 6Q-1.4 1.4 -6 1.4M1.4 6Q1.4 1.4 6 1.4',
      stroke: 'outline',
      width: 4.2,
    },
    {
      d: 'M-1.4 -6Q-1.4 -1.4 -6 -1.4M1.4 -6Q1.4 -1.4 6 -1.4M-1.4 6Q-1.4 1.4 -6 1.4M1.4 6Q1.4 1.4 6 1.4',
      stroke: 'error',
      width: 2.2,
    },
  ],
  // Lines of despair hanging over the head.
  gloom: [
    {
      d: 'M-17 -8V4M-12.5 -8V10M-8 -8V6M-3.5 -8V12M1 -8V7M5.5 -8V11M10 -8V5M14.5 -8V9',
      stroke: 'ink',
      width: 1.5,
      opacity: 0.8,
    },
  ],
  shock: [
    { d: 'M-6 -1L-11 -4.4M0 -4.6V-11M6 -1L11 -4.4', stroke: 'outline', width: 4 },
    { d: 'M-6 -1L-11 -4.4M0 -4.6V-11M6 -1L11 -4.4', stroke: 'spark', width: 2 },
  ],
  puff: [
    {
      d: 'M-4.2 2.4C-7.6 2.4 -7.6 -2.2 -4.2 -2.2C-4.2 -6 1.2 -6 1.7 -2.7C5.6 -3.8 7.2 1.2 3.8 2.4Z',
      fill: 'paper',
      stroke: 'outline',
      width: 1.1,
    },
  ],
  bulb: [
    { d: rays(7, 10.5, 14.5), stroke: 'spark', width: 1.6 },
    {
      d: 'M0 -7C4.8 -7 5.8 -1.2 2.8 1.2V3.2H-2.8V1.2C-5.8 -1.2 -4.8 -7 0 -7Z',
      fill: 'spark',
      stroke: 'outline',
      width: 1.3,
    },
    { d: 'M-2.2 5H2.2M-1.4 6.8H1.4', stroke: 'outline', width: 1.4 },
    { d: 'M-2 -4.4Q-3 -2.6 -2.2 -0.8', stroke: 'paper', width: 1 },
  ],
  // The nose bubble of a sleeping character.
  bubble: [
    { d: circle(0, 0, 4.2), fill: 'glass', stroke: 'drop', width: 1 },
    { d: 'M-2.2 -1.4Q-1.6 -2.6 -0.2 -2.8', stroke: 'paper', width: 0.9 },
  ],
  dust: [{ d: circle(0, 0, 2.6), fill: 'ink', opacity: 0.32 }],
  bolt: [{ d: 'M1.4 -7L-3.4 0.7H0L-1.4 7L3.4 -0.7H0Z', fill: 'powerCore', stroke: 'power', width: 0.9 }],
  ember: [{ d: 'M0 -3.4L1.9 0L0 3.4L-1.9 0Z', fill: 'powerCore', stroke: 'power', width: 0.9 }],
  /** Wind rushing up past it. */
  streak: [
    { d: 'M0 -8V8', stroke: 'power', width: 2.2 },
    { d: 'M0 -8V8', stroke: 'powerCore', width: 0.9 },
  ],
  /** A pebble lifted off the ground by sheer energy. */
  rock: [{ d: 'M-3.4 -1.6L-0.6 -3.8L3.4 -2L3.8 1.8L0.4 3.6L-3.4 2.2Z', fill: 'metalShade', stroke: 'outline', width: 1 }],
  // A thought bubble.
  cloud: [
    {
      d: 'M-10 6C-16 6 -16.5 -1.5 -11.5 -3C-12 -10 -3.5 -12.5 -0.5 -7.5C3 -12.5 12 -10.5 11 -3.5C16.5 -3 16.5 6 10.5 6Z',
      fill: 'paper',
      stroke: 'outline',
      width: 1.5,
    },
  ],
  cloudTail: [
    { d: circle(0, 0, 2.8), fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: circle(-4.4, 5.4, 1.6), fill: 'paper', stroke: 'outline', width: 1.2 },
  ],
  /** A stream of tears pouring from one eye. */
  tears: [
    {
      d: 'M-2.4 0C-3.6 6 -1 10 -2.8 16C-3.2 19.4 3.2 19.4 2.8 16C1 10 3.6 6 2.4 0Z',
      fill: 'drop',
      stroke: 'outline',
      width: 0.9,
    },
    { d: 'M-0.6 3Q-1.6 8 0 12', stroke: 'paper', width: 0.9 },
  ],
  /** Its spirit leaving its body. */
  soul: [
    {
      d: 'M0 -8C5.6 -8 6.8 -2.4 5.6 2C5 5.6 6.8 6.8 4.4 8.6C2.8 6.8 1.2 8.4 0 10.4C-1.2 8.4 -2.8 6.8 -4.4 8.6C-6.8 6.8 -5 5.6 -5.6 2C-6.8 -2.4 -5.6 -8 0 -8Z',
      fill: 'paper',
      stroke: 'outline',
      width: 1.1,
      opacity: 0.9,
    },
    { d: 'M-2.2 -3V-1.2M2.2 -3V-1.2', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, 2, 1.2, 1.6), fill: 'outline' },
  ],
  confettiA: [{ d: CONFETTI, fill: 'spark' }],
  confettiB: [{ d: CONFETTI, fill: 'love' }],
  confettiC: [{ d: CONFETTI, fill: 'drop' }],
  confettiD: [{ d: CONFETTI, fill: 'leaf' }],
  streamerA: [{ d: 'M-8 -3C-5 -8 -2 2 1 -3C3 -7 5 1 8 -2', stroke: 'love', width: 2 }],
  streamerB: [{ d: 'M-8 -3C-5 -8 -2 2 1 -3C3 -7 5 1 8 -2', stroke: 'drop', width: 2 }],

  // ── backdrops ─────────────────────────────────────────────────────────────
  focusA: [{ d: focus(1), fill: 'ink', opacity: 0.55 }],
  focusB: [{ d: focus(7), fill: 'ink', opacity: 0.55 }],
  sunburst: [{ d: sunburst(12, 27, 66), fill: 'spark', opacity: 0.62 }],
  sfx: [],
  custom: [],

  // ── eyes that take over for a moment ──────────────────────────────────────
  eyeStar: [{ d: star(5, 8, 3.5), fill: 'spark', stroke: 'outline', width: 1.2 }],
  eyeSpiral: [
    {
      d: 'M0.2 0.2C2 -2.2 4.6 0.4 2.6 2.8C0 5.6 -4.9 3.2 -4.7 -0.6C-4.5 -4.9 1 -7 4.8 -4.8',
      stroke: 'eye',
      width: 1.9,
    },
  ],
  eyeHeart: [{ d: HEART, fill: 'love', stroke: 'outline', width: 0.9 }],
  eyeCross: [{ d: 'M-3.8 -3.8L3.8 3.8M3.8 -3.8L-3.8 3.8', stroke: 'eye', width: 2.6 }],

  // ── body parts that only appears when needed ─────────────────────────────────
  // A mitten, fingers up, with a thumb low on its left. Not a plain ring: two
  // rings held together under the mouth read as a snout, and a thumb makes it
  // a hand at any size. The rig turns it to point away from the body and
  // mirrors the left one, so both thumbs sit on the inside.
  hand: [
    { d: tilted(-3.3, 1.2, 1.9, 2.5, -32), fill: 'body', stroke: 'outline', width: 1.3 },
    { d: ellipse(0.5, -0.4, 3.9, 4.7), fill: 'body', stroke: 'outline', width: 1.4 },
  ],
  foot: [{ d: ellipse(0, 0, 5.2, 2.9), fill: 'shade', stroke: 'outline', width: 1.2 }],

  // ── held props, drawn big ─────────────────────────────────────────────────
  book: [
    { d: BOOK_PAGES, fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: BOOK_COVERS, fill: 'wear', stroke: 'outline', width: O },
    { d: BOOK_SPINE, fill: 'wearShade' },
    { d: BOOK_LABEL, fill: 'wearAccent', stroke: 'outline', width: 1 },
    { d: BOOK_TRIM, stroke: 'wearShade', width: 1.3 },
  ],
  // The same book with a page lifting over the top, mid-turn.
  bookFlip: [
    { d: 'M-1 -8.8Q3.6 -22 13.4 -19.4Q8.4 -12.6 2.4 -8.4Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: BOOK_PAGES, fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: BOOK_COVERS, fill: 'wear', stroke: 'outline', width: O },
    { d: BOOK_SPINE, fill: 'wearShade' },
    { d: BOOK_LABEL, fill: 'wearAccent', stroke: 'outline', width: 1 },
    { d: BOOK_TRIM, stroke: 'wearShade', width: 1.3 },
  ],
  // The lens sits on the origin so it can be held over an eye.
  magnifier: [
    { d: 'M9 9L21 21', stroke: 'outline', width: 6.2 },
    { d: 'M10 10L20.4 20.4', stroke: 'wood', width: 3.2 },
    { d: circle(0, 0, 12), fill: 'glass', stroke: 'outline', width: 4.6 },
    { d: circle(0, 0, 12), stroke: 'spark', width: 2 },
    { d: 'M-7.6 -3.4Q-6.6 -8.4 -1.4 -9', stroke: 'paper', width: 1.7 },
  ],
  // Drawn lying down, point to the left.
  pencil: [
    { d: 'M-15 -4H17V4H-15Z', fill: 'spark', stroke: 'outline', width: O },
    { d: 'M-14 -1.4H16', stroke: 'paper', width: 1.1, opacity: 0.7 },
    { d: 'M-15 -4L-23.5 0L-15 4Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-20.4 -1.5L-23.5 0L-20.4 1.5Z', fill: 'outline', stroke: 'outline', width: 0.8 },
    { d: 'M17 -4H20.6V4H17Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M20.6 -4H23Q26 -4 26 0Q26 4 23 4H20.6Z', fill: 'love', stroke: 'outline', width: O },
  ],
  /** The line the pencil is drawing. */
  scribble: [
    { d: 'M-11 0C-9 -3.6 -7.6 3.6 -5.4 0C-3.4 -3.6 -2 3.6 0.2 0C2.2 -3.6 3.6 3.6 5.8 0C7.4 -2.4 9 -1.6 11 0', stroke: 'ink', width: 1.5 },
  ],
  // Drawn lying down, open jaw to the left.
  wrench: [
    {
      d: 'M-12 -3.4L-15.4 -9H-24.5V-4.6H-19V4.6H-24.5V9H-15.4L-12 3.4H13.4A7.6 7.6 0 1 0 13.4 -3.4Z',
      fill: 'metal',
      stroke: 'outline',
      width: O,
    },
    { d: circle(19.4, 0, 3.3), fill: 'outline' },
    { d: 'M-10 -1H11', stroke: 'paper', width: 1.2, opacity: 0.8 },
    { d: 'M-11 2.2H12', stroke: 'metalShade', width: 1.1 },
  ],
  nut: [
    { d: hexagon(6), fill: 'metal', stroke: 'outline', width: 1.5 },
    { d: circle(0, 0, 2.3), fill: 'outline' },
  ],
  globe: [
    { d: circle(0, 0, 13.5), fill: 'drop', stroke: 'outline', width: O },
    { d: 'M-9.4 -6.2Q-3.6 -11.6 1.4 -7.4Q3.8 -2.6 -1.8 -0.4Q-7.2 1.4 -9.4 -6.2Z', fill: 'leaf', stroke: 'outline', width: 1 },
    { d: 'M3.4 2.6Q8.8 0.4 11 5Q9.4 10.4 5 10Q1.4 7.6 3.4 2.6Z', fill: 'leaf', stroke: 'outline', width: 1 },
    { d: 'M-8.6 6.4Q-5.6 5.2 -3.6 7.6Q-5 10.4 -7.6 9.4Z', fill: 'leaf', stroke: 'outline', width: 1 },
    { d: 'M-9 -7.4Q-7 -10.6 -3.4 -11.6', stroke: 'paper', width: 1.6, opacity: 0.85 },
  ],
  /** A paper plane circling the globe. */
  plane: [
    { d: 'M-7 -1L7 -5L1.4 5.6L-0.6 1.4Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M-0.6 1.4L7 -5', stroke: 'outline', width: 1 },
  ],
  // Drawn upright, bristles down; it swings from the top of the handle.
  broom: [
    { d: 'M0 -24V6', stroke: 'outline', width: 5.2 },
    { d: 'M0 -23.6V6', stroke: 'wood', width: 3.6 },
    { d: 'M-0.9 -22V4', stroke: 'woodLight', width: 1, opacity: 0.6 },
    { d: 'M-5 6H5L11 22H-11Z', fill: 'spark', stroke: 'outline', width: O },
    { d: 'M-4.6 6H4.6V9.6H-4.6Z', fill: 'love', stroke: 'outline', width: 1.3 },
    { d: 'M-5.4 12L-7 21M-1.6 12L-2.2 21M2.2 12L2.8 21M5.6 12L7.4 21', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  plug: [
    { d: 'M0 9C0 17 10 14 10 21C10 27 3 25.6 3 31', stroke: 'outline', width: 3 },
    { d: 'M-3.8 -3V-12M3.8 -3V-12', stroke: 'outline', width: 5 },
    { d: 'M-3.8 -3.6V-11.4M3.8 -3.6V-11.4', stroke: 'metal', width: 2.4 },
    { d: 'M-8 -3.4H8V5C8 12 -8 12 -8 5Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M-5 -0.4V4.4', stroke: 'paper', width: 1.3, opacity: 0.6 },
  ],

  // ── things for its pastimes ───────────────────────────────────────────────
  // A mug with the handle on the right, full of coffee.
  mug: [
    { d: MUG_HANDLE, stroke: 'outline', width: 5.6 },
    { d: MUG_HANDLE, stroke: 'paper', width: 2.5 },
    { d: 'M-10.5 -9H10.5V4.6Q10.5 11.4 3.8 11.4H-3.8Q-10.5 11.4 -10.5 4.6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-9.6 -0.4H9.6V3.4H-9.6Z', fill: 'love' },
    { d: ellipse(0, -9, 10.5, 2.9), fill: 'wood', stroke: 'outline', width: 1.4 },
    { d: 'M-6 -9.6Q-2.4 -10.9 1.8 -9.8', stroke: 'woodLight', width: 1.1, opacity: 0.85 },
    { d: 'M6.6 -5.4V7', stroke: 'metalShade', width: 1.4, opacity: 0.45 },
  ],
  steam: [
    { d: STEAM, stroke: 'outline', width: 3.2, opacity: 0.22 },
    { d: STEAM, stroke: 'paper', width: 1.7, opacity: 0.9 },
  ],
  cookie: [
    { d: circle(0, 0, 10.5), fill: 'woodLight', stroke: 'outline', width: O },
    { d: circle(-4.4, -3.4, 1.8) + circle(3.6, -5, 1.5) + circle(4.8, 3.6, 1.9) + circle(-2.8, 5.2, 1.5) + circle(0.6, -0.2, 1.2), fill: 'wood' },
    { d: 'M-7 -5.8Q-4.6 -8.6 -1 -9', stroke: 'paper', width: 1.2, opacity: 0.6 },
  ],
  // A bite out of the side nearest its mouth.
  cookieBite: [
    {
      d: 'M-3.8 -9.8A10.5 10.5 0 1 1 -9.8 3.8Q-6.6 3 -6.9 0.2Q-3.5 0.4 -4 -2.9Q-0.8 -3.5 -1.7 -6.5Q-1.5 -8.8 -3.8 -9.8Z',
      fill: 'woodLight',
      stroke: 'outline',
      width: O,
    },
    { d: circle(3.6, -5, 1.5) + circle(4.8, 3.6, 1.9) + circle(-2.8, 5.2, 1.5) + circle(1.4, 0, 1.2), fill: 'wood' },
  ],
  cookieLast: [
    {
      d: 'M2 -10.3A10.5 10.5 0 0 1 2 10.3Q3.6 7.4 0.8 5.2Q3.8 2.7 0.6 0Q3.8 -2.7 0.8 -5.2Q3.6 -7.8 2 -10.3Z',
      fill: 'woodLight',
      stroke: 'outline',
      width: O,
    },
    { d: circle(5.4, -4, 1.5) + circle(6, 3.6, 1.8), fill: 'wood' },
  ],
  crumb: [{ d: 'M-1.6 -0.4L0.2 -1.7L1.7 0.2L0.3 1.6Z', fill: 'woodLight', stroke: 'outline', width: 0.7 }],
  // A handheld, seen from behind: it is facing the player, not you.
  console: [
    { d: 'M-13 -11.6H-6V-8H-13ZM6 -11.6H13V-8H6Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M-13 -9H13Q18 -9 18 -4V4Q18 9 13 9H-13Q-18 9 -18 4V-4Q-18 -9 -13 -9Z', fill: 'love', stroke: 'outline', width: O },
    { d: 'M-18 1.6Q-11 4.6 -8 9H-13Q-18 9 -18 4ZM18 1.6Q11 4.6 8 9H13Q18 9 18 4Z', fill: 'outline', opacity: 0.22 },
    { d: circle(0, -0.6, 3.8), fill: 'spark', stroke: 'outline', width: 1.1 },
    { d: 'M-1.7 -0.6L-0.4 0.8L1.9 -1.9', stroke: 'outline', width: 1.1 },
    { d: 'M-13 -6.2H3', stroke: 'paper', width: 1.2, opacity: 0.6 },
    { d: 'M-4 5.6H4', stroke: 'outline', width: 1, opacity: 0.45 },
  ],
  gum: [
    { d: circle(0, 0, 5), fill: 'love', stroke: 'outline', width: 0.9 },
    { d: 'M-3 -1.6Q-2.2 -3.4 -0.2 -3.7', stroke: 'paper', width: 0.9, opacity: 0.9 },
  ],

  wand: [
    { d: 'M0 -5.6V10', stroke: 'outline', width: 3.6 },
    { d: 'M0 -5.6V10', stroke: 'love', width: 1.8 },
    { d: circle(0, -11, 5.4), stroke: 'outline', width: 3.4 },
    { d: circle(0, -11, 5.4), stroke: 'drop', width: 1.5 },
    { d: circle(0, -11, 4.2), fill: 'glass', opacity: 0.7 },
  ],
  // A phone, seen from behind: the camera is pointing at it.
  phone: [
    { d: 'M-5 -10H5Q7.4 -10 7.4 -7.6V7.6Q7.4 10 5 10H-5Q-7.4 10 -7.4 7.6V-7.6Q-7.4 -10 -5 -10Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M-5.2 -7.8H0.6V-2.4H-5.2Z', fill: 'outline' },
    { d: circle(-3.5, -6.2, 1.1) + circle(-1.2, -4.2, 1.1), fill: 'glass' },
    { d: circle(0, 3.2, 1.7), fill: 'spark' },
    { d: 'M4.7 -7V6.4', stroke: 'paper', width: 1, opacity: 0.5 },
  ],
  // Drawn from the hand that holds the string.
  balloon: [
    { d: 'M0 -21.4Q-2.6 -12 0.4 -6Q2.4 -2.6 0 0', stroke: 'outline', width: 1.1 },
    {
      d: 'M0 -46.5C8.4 -46.5 11 -39.6 11 -34.6C11 -28 5 -22.6 0 -22.6C-5 -22.6 -11 -28 -11 -34.6C-11 -39.6 -8.4 -46.5 0 -46.5Z',
      fill: 'error',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-2.4 -20.8L0 -23.4L2.4 -20.8Z', fill: 'error', stroke: 'outline', width: 1.1 },
    { d: 'M-6.4 -38Q-5.4 -42.4 -1.6 -43.4', stroke: 'paper', width: 1.7, opacity: 0.8 },
  ],
  // Drawn from the hand on the handle; it closes by being squeezed sideways.
  umbrella: [
    { d: 'M0 -34V2Q0 6.4 -4 6.4', stroke: 'outline', width: 3.3 },
    { d: 'M0 -34V2Q0 6.4 -4 6.4', stroke: 'wood', width: 1.6 },
    {
      d: 'M-26 -30Q-24 -46 0 -48Q24 -46 26 -30Q19.5 -34.6 13 -30Q6.5 -34.6 0 -30Q-6.5 -34.6 -13 -30Q-19.5 -34.6 -26 -30Z',
      fill: 'love',
      stroke: 'outline',
      width: O,
    },
    { d: 'M0 -48Q-9 -42 -13 -30M0 -48Q9 -42 13 -30', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: 'M0 -48V-51.4', stroke: 'outline', width: 2.4 },
    { d: 'M-18 -40Q-12 -45 -5 -46', stroke: 'paper', width: 1.5, opacity: 0.7 },
  ],
  // Wings flap by being squeezed sideways.
  butterfly: [
    {
      d: 'M0 -1C-3 -9.6 -11.4 -10.4 -12 -4.8C-12.4 -0.6 -6 1 0 0ZM0 -1C3 -9.6 11.4 -10.4 12 -4.8C12.4 -0.6 6 1 0 0Z',
      fill: 'spark',
      stroke: 'outline',
      width: 1.2,
    },
    {
      d: 'M0 0C-5 1.4 -9.4 5 -6.8 8.2C-4 11 -1 6 0 1ZM0 0C5 1.4 9.4 5 6.8 8.2C4 11 1 6 0 1Z',
      fill: 'love',
      stroke: 'outline',
      width: 1.2,
    },
    { d: circle(-7, -4.8, 1.6) + circle(7, -4.8, 1.6), fill: 'paper', opacity: 0.85 },
    { d: 'M0 -4.4V5.4', stroke: 'outline', width: 2.4 },
    { d: 'M0 -4.4Q-1.6 -8 -3.6 -8.4M0 -4.4Q1.6 -8 3.6 -8.4', stroke: 'outline', width: 0.9 },
  ],
  pot: [
    { d: 'M0 -3Q-0.6 -8 0.4 -11', stroke: 'outline', width: 3 },
    { d: 'M0 -3Q-0.6 -8 0.4 -11', stroke: 'leaf', width: 1.5 },
    { d: 'M0.4 -11Q-6 -17 -10 -12Q-6 -8.6 0.4 -11ZM0.4 -11Q5 -18 10.4 -14Q7.4 -9 0.4 -11Z', fill: 'leaf', stroke: 'outline', width: 1.2 },
    ...POT,
  ],
  potBloom: [
    { d: 'M0 -3Q-0.8 -12 0.4 -19', stroke: 'outline', width: 3 },
    { d: 'M0 -3Q-0.8 -12 0.4 -19', stroke: 'leaf', width: 1.5 },
    { d: 'M0 -8Q-6 -13.6 -10 -9Q-6 -5.6 0 -8ZM0 -10Q5 -16.6 10.4 -12.6Q7.4 -8 0 -10Z', fill: 'leaf', stroke: 'outline', width: 1.2 },
    {
      d: circle(0.4, -26, 3.3) + circle(4.2, -23.2, 3.3) + circle(2.8, -18.8, 3.3) + circle(-2, -18.8, 3.3) + circle(-3.4, -23.2, 3.3),
      fill: 'love',
      stroke: 'outline',
      width: 1,
    },
    { d: circle(0.4, -22, 2.7), fill: 'spark', stroke: 'outline', width: 0.9 },
    ...POT,
  ],
  // A watering can, spout to the right.
  can: [
    { d: 'M-9 -4.6Q-17.6 -4.6 -17.6 1.6Q-17.6 7 -9 6.4', stroke: 'outline', width: 3.4 },
    { d: 'M-9 -4.6Q-17.6 -4.6 -17.6 1.6Q-17.6 7 -9 6.4', stroke: 'drop', width: 1.5 },
    { d: 'M6 1L16.4 -7.4L19.4 -3.6L7 7Z', fill: 'drop', stroke: 'outline', width: 1.4 },
    { d: 'M15.2 -9L20.8 -2.2', stroke: 'outline', width: 3 },
    { d: 'M-9.6 -7.4H7.4V8.4H-9.6Z', fill: 'drop', stroke: 'outline', width: O },
    { d: 'M-9.6 -7.4H7.4', stroke: 'outline', width: 3 },
    { d: 'M-6.4 -3.6V5', stroke: 'paper', width: 1.3, opacity: 0.6 },
  ],

  // A manga volume held open, seen from behind: loud covers, speed lines, an impact star.
  manga: [
    { d: BOOK_PAGES, fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: BOOK_COVERS, fill: 'spark', stroke: 'outline', width: O },
    { d: 'M-19 -8.5L-2.6 -5.5V13.8L-19 10.8Z', fill: 'love' },
    { d: BOOK_SPINE, fill: 'outline' },
    { d: MANGA_LINES, stroke: 'outline', width: 0.9 },
    { d: MANGA_STAR, fill: 'paper', stroke: 'outline', width: 1 },
    { d: MANGA_LABELS, fill: 'paper', stroke: 'outline', width: 0.8 },
    { d: circle(-13, 3.2, 0.9) + circle(-9.8, 3.8, 0.9) + circle(-6.6, 4.4, 0.9) + circle(-11.4, 0.4, 0.9) + circle(-8.2, 1, 0.9), fill: 'outline', opacity: 0.4 },
  ],
  mangaFlip: [
    { d: 'M-1 -8.8Q3.6 -22 13.4 -19.4Q8.4 -12.6 2.4 -8.4Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: BOOK_PAGES, fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: BOOK_COVERS, fill: 'spark', stroke: 'outline', width: O },
    { d: 'M-19 -8.5L-2.6 -5.5V13.8L-19 10.8Z', fill: 'love' },
    { d: BOOK_SPINE, fill: 'outline' },
    { d: MANGA_LINES, stroke: 'outline', width: 0.9 },
    { d: MANGA_STAR, fill: 'paper', stroke: 'outline', width: 1 },
    { d: MANGA_LABELS, fill: 'paper', stroke: 'outline', width: 0.8 },
  ],
  potWilt: [
    { d: 'M0 -3Q-1 -11 5 -11Q9.6 -10.4 9.4 -5', stroke: 'outline', width: 3 },
    { d: 'M0 -3Q-1 -11 5 -11Q9.6 -10.4 9.4 -5', stroke: 'leaf', width: 1.5 },
    { d: 'M9.4 -5Q5.6 -1.4 7.6 3.4Q11 0.4 9.4 -5ZM9.4 -5Q13.6 -3 13.4 1.6Q10 0.6 9.4 -5Z', fill: 'leaf', stroke: 'outline', width: 1.2, opacity: 0.85 },
    ...POT,
  ],
  // One of the three dots that hang over it while it waits.
  pip: [{ d: circle(0, 0, 2.7), fill: 'ink', stroke: 'outline', width: 0.9 }],

  // A bowl of noodles, and a lift of them on chopsticks (drawn from the tips).
  bowl: [
    { d: 'M-6 10.4H6V13.6H-6Z', fill: 'error', stroke: 'outline', width: 1.2 },
    { d: 'M-15 -3H15Q15 9 6 11H-6Q-15 9 -15 -3Z', fill: 'error', stroke: 'outline', width: O },
    { d: ellipse(0, -3, 15, 3.8), fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: 'M-9.6 -3.4Q-6.4 -6.2 -3.2 -3.4Q0 -0.8 3.2 -3.4Q6.4 -6.2 9.6 -3.4', stroke: 'spark', width: 1.7 },
    { d: circle(-6.6, -2, 1.6), fill: 'leaf' },
    { d: circle(6.2, -2.6, 2.1), fill: 'love', stroke: 'outline', width: 0.8 },
    { d: 'M-12 1.6Q-11 6 -7 8.4', stroke: 'paper', width: 1.4, opacity: 0.6 },
  ],
  noodle: [
    { d: NOODLE_STICKS, stroke: 'outline', width: 2.8 },
    { d: NOODLE_STICKS, stroke: 'woodLight', width: 1.3 },
    { d: NOODLE_STRANDS, stroke: 'outline', width: 3 },
    { d: NOODLE_STRANDS, stroke: 'spark', width: 1.5 },
  ],
  // A toothbrush, drawn from the bristles.
  brush: [
    { d: 'M-1 0H17', stroke: 'outline', width: 3.8 },
    { d: 'M-1 0H17', stroke: 'drop', width: 2 },
    { d: 'M-8 -3H0V3H-8Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: 'M-6 -3V3M-4 -3V3M-2 -3V3', stroke: 'outline', width: 0.7, opacity: 0.5 },
  ],
  moon: [
    { d: 'M5 -10A10.6 10.6 0 1 0 5 10A8 8 0 1 1 5 -10Z', fill: 'spark', stroke: 'outline', width: 1.3 },
    { d: 'M-3.4 -5.6Q-5.4 -1 -3.6 4', stroke: 'paper', width: 1.3, opacity: 0.7 },
  ],

  // ── props worn for a moment (body coordinates) ────────────────────────────
  partyHat: [
    { d: 'M-13 -21.4Q0 -16.6 13 -21.4L2 -53Z', fill: 'love', stroke: 'outline', width: O },
    { d: 'M-9.4 -30Q-0.6 -26.4 7 -32.4M-5.6 -39Q0 -37 4.4 -41M-2.4 -46.4Q0.6 -45.6 2.6 -47.4', stroke: 'spark', width: 2.8 },
    { d: 'M-13 -21.4Q0 -16.6 13 -21.4', stroke: 'outline', width: 5.4 },
    { d: 'M-13 -21.4Q0 -16.6 13 -21.4', stroke: 'paper', width: 3.2 },
    { d: star(6, 5.6, 2.8, -90, 2, -54), fill: 'spark', stroke: 'outline', width: 1.1 },
  ],
  nightcap: [
    {
      d: 'M-13 -20Q0 -26.4 13 -20Q17 -32 26 -24.4Q18.6 -41 4 -38.6Q-9 -36 -13 -20Z',
      fill: 'drop',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-4.4 -33.4Q-7.6 -29 -8.6 -24.6M5 -35.6Q2.6 -30.6 2.4 -25.6', stroke: 'paper', width: 1.6, opacity: 0.75 },
    { d: 'M-13.6 -19Q0 -25.8 13.6 -19', stroke: 'outline', width: 5.6 },
    { d: 'M-13.6 -19Q0 -25.8 13.6 -19', stroke: 'paper', width: 3.4 },
    { d: circle(26.2, -22.8, 3.4), fill: 'paper', stroke: 'outline', width: 1.3 },
  ],
  bandage: [
    { d: 'M-20 -17L-9 -23.4L-6.6 -19L-17.6 -12.6Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M-15.4 -17L-14.4 -17.6M-13 -18.4L-12 -19M-14.2 -15.4L-13.2 -16M-11.8 -16.8L-10.8 -17.4', stroke: 'outline', width: 1 },
  ],

  // ── moving parts of wearables ─────────────────────────────────────────────
  /**
   * The propeller: two lobes of different colours about its hub, squashed
   * sideways to spin, so the colours swap sides as it turns.
   */
  blade: [
    { d: 'M0 0.4C-2.4 -5.6 -16 -7.4 -17.4 -2C-18.2 2.6 -5.6 4.6 0 0.4Z', fill: 'spark', stroke: 'outline', width: 1.3 },
    { d: 'M0 0.4C2.4 -5.6 16 -7.4 17.4 -2C18.2 2.6 5.6 4.6 0 0.4Z', fill: 'love', stroke: 'outline', width: 1.3 },
    { d: 'M-5 -2.2Q-10.4 -4.6 -14.6 -3.4M5 -2.2Q10.4 -4.6 14.6 -3.4', stroke: 'paper', width: 1, opacity: 0.75 },
    { d: circle(0, 0, 2.1), fill: 'metal', stroke: 'outline', width: 1.1 },
  ],
  /** The blur of a propeller going flat out. */
  bladeBlur: [
    { d: ellipse(0, -0.6, 18.2, 4.4), fill: 'paper', opacity: 0.3 },
    { d: 'M-13 -3.4Q0 -5.6 13 -3.4M-14 2.4Q0 4.4 14 2.4', stroke: 'outline', width: 0.9, opacity: 0.45 },
  ],
  /** Waves coming off the dish. */
  signal: [{ d: 'M0 -3.4Q3.4 0 0 3.4M4 -6.4Q9.6 0 4 6.4', stroke: 'spark', width: 1.6 }],
  /** The loose ends of the headband, streaming behind. */
  bandTails: [
    { d: 'M0 -1.6Q7 -4 13 0.4L12 4.4Q6.6 0.6 0 1.8Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M0 0Q6 2.6 10 8.6L6.6 10.4Q4 5 -0.6 2.6Z', fill: 'paper', stroke: 'outline', width: 1.2 },
  ],
  /** The beanie's pom-pom: a fluffy ball that bounces on its own. */
  beaniePom: [
    { d: puff(0, 0, 6.8, 11, -0.2), fill: 'wearAccent', stroke: 'outline', width: O },
    { d: 'M6 1.2Q5 6 -0.4 6.6Q4 4.4 4.6 0.4Z', fill: 'outline', opacity: 0.16 },
  ],
  /** The scope's readout: two frames flicked between, like a live display. */
  scopeReadA: [
    { d: 'M-6.6 -8.6H-3.8M-6.6 -8.6V-5.8M2.2 9.6H-0.6M2.2 9.6V6.8', stroke: 'paper', width: 0.9, opacity: 0.9 },
    { d: 'M3.8 -7.4H7M3.8 -5.4H5.8M3.8 -3.4H6.6M3.8 3.4H6.2', stroke: 'paper', width: 1.1 },
    { d: 'M5 6.6L6.6 8.6H3.4Z', fill: 'paper' },
  ],
  scopeReadB: [
    { d: 'M-6.6 -8.6H-3.8M-6.6 -8.6V-5.8M2.2 9.6H-0.6M2.2 9.6V6.8', stroke: 'paper', width: 0.9, opacity: 0.9 },
    { d: 'M3.8 -7.4H5.4M3.8 -5.4H7M3.8 -1.4H6M3.8 0.6H5.2', stroke: 'paper', width: 1.1 },
    { d: circle(5.2, 6.8, 1.1), fill: 'paper' },
  ],
  /** The scope, overloaded: a crack across the lens and a wisp of smoke. */
  scopeCrack: [
    { d: 'M8.4 -9.6L4 -5.4L6 -3.2L1.6 1.4M4 -5.4L0.2 -6.6M6 -3.2L8.6 -1', stroke: 'paper', width: 1.1 },
  ],
  /** Light sweeping across a sunglasses lens. */
  shadesGlint: [
    { d: 'M0.6 -5L-2.4 4.6', stroke: 'paper', width: 2, opacity: 0.85 },
    { d: 'M3.6 -5L1.4 2', stroke: 'paper', width: 0.9, opacity: 0.7 },
  ],
  /** The straw hat's ribbon ends, fluttering behind. */
  ribbonTails: [
    { d: 'M0 -1.4Q6 -2.6 11.4 1.6L9.4 5.4Q5.6 1.2 0 1.6Z', fill: 'wear', stroke: 'outline', width: 1.2 },
    { d: 'M0 0.4Q5 3.4 7.2 9.6L3.4 10.4Q2.6 5 -0.6 2.4Z', fill: 'wearShade', stroke: 'outline', width: 1.2 },
  ],
  /** The bunny's floppy ear tip, hinged where it folds. */
  earFlop: [
    { d: 'M-3.2 0.6C-3.6 -4.4 2.4 -6.2 8.4 -3.4C15.4 -0.2 19.4 6 17.4 9C15.2 12 9.6 8.2 5.6 5C2.6 2.6 -2.8 3.6 -3.2 0.6Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M1 -0.6Q8 -1.6 13.4 4.6', stroke: 'love', width: 2.4 },
  ],
  /** The headlamp, switched on: a glow and a few rays. */
  lampGlow: [
    { d: LAMP_RAYS, stroke: 'outline', width: 3.4 },
    { d: LAMP_RAYS, stroke: 'spark', width: 1.6 },
    { d: circle(0, 0, 4.6), fill: 'spark', stroke: 'outline', width: 1.2 },
    { d: circle(-0.4, -0.4, 2.4), fill: 'paper' },
  ],

  // ── wearables (body coordinates) ──────────────────────────────────────────
  // Frames around the eyes, not over them. Drawn about the eyes' own centre.
  glasses: [
    { d: circle(-8.8, 0, 8.3), stroke: 'outline', width: 1.6 },
    { d: circle(8.8, 0, 8.3), stroke: 'outline', width: 1.6 },
    { d: 'M-0.6 -0.8Q0 -1.8 0.6 -0.8', stroke: 'outline', width: 1.6 },
  ],
  // Small half-moon reading glasses, worn low so the eyes peer over the top.
  // Drawn about the point between the eyes, at their lower edge.
  halfGlasses: [
    { d: 'M-13 0H-4.6Q-4.6 5.2 -8.8 5.2Q-13 5.2 -13 0Z', fill: 'glass', stroke: 'outline', width: 1 },
    { d: 'M13 0H4.6Q4.6 5.2 8.8 5.2Q13 5.2 13 0Z', fill: 'glass', stroke: 'outline', width: 1 },
    { d: 'M-13.4 0H-4.2M4.2 0H13.4M-4.6 0.6Q0 -2 4.6 0.6', stroke: 'spark', width: 1.3 },
    { d: 'M-13.4 0L-19 -2.4M13.4 0L19 -2.4', stroke: 'spark', width: 1.1 },
    { d: 'M-11.4 1.4L-9.6 3.8M6.6 1.4L8.4 3.8', stroke: 'paper', width: 1, opacity: 0.9 },
  ],
  bow: [
    { d: 'M-10 -24.5L-19 -30V-19Z', fill: 'wear', stroke: 'outline', width: 1.1 },
    { d: 'M-10 -24.5L-1 -30V-19Z', fill: 'wear', stroke: 'outline', width: 1.1 },
    { d: circle(-10, -24.5, 2.5), fill: 'wearAccent', stroke: 'outline', width: 1.1 },
  ],
  antenna: [
    { d: 'M0 -25.6Q2.4 -32 0 -38', stroke: 'outline', width: 1.7 },
    { d: circle(0, -39.6, 2.8), fill: 'wear', stroke: 'outline', width: 1.1 },
  ],
  // A baseball cap, pulled down, brim out to one side.
  cap: [
    { d: 'M-21 -13.6C-23 -33 -9 -38.6 1 -38.6C12 -38.6 23 -33 21 -13.6Q0 -21 -21 -13.6Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M21 -13.6C22.6 -26 18 -33.6 11 -36.8C15 -30 16.4 -23 15 -15.4Z', fill: 'wearShade' },
    { d: 'M1 -38.6Q-2.6 -28 -3.6 -19.4M-11.6 -35Q-15 -27 -15 -16.4', stroke: 'wearShade', width: 1.2 },
    { d: 'M2 -18.4Q17 -23 30.4 -14.4Q32.6 -10.8 29 -9.6Q15 -15 1 -14.6Z', fill: 'wearShade', stroke: 'outline', width: O },
    { d: circle(1, -39, 2.1), fill: 'wearAccent', stroke: 'outline', width: 1.1 },
    { d: star(5, 4, 1.8, -90, 8.6, -27), fill: 'wearAccent' },
  ],
  // A soft knitted beanie: the crown slouches over to one side, the folded
  // ribbed cuff hugs the head's curve and stays clear of the eyes. The pom-pom
  // is separate so it can bounce.
  beanie: [
    {
      d: 'M-22.6 -17.2C-25.6 -31 -19 -44 -4 -47.6C8 -50.4 20 -47 24.6 -40.2C27.4 -36 26.6 -29 24.4 -24.6L22.6 -17.2Q0 -28 -22.6 -17.2Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    { d: 'M24.4 -24.6C26.6 -29 27.4 -36 24.6 -40.2C22.4 -43.6 18 -46.4 12.6 -47.8C18.6 -42.6 20.6 -33 18.6 -21.4L22.6 -17.2Z', fill: 'wearShade' },
    { d: 'M-1 -46.4Q10.6 -44.6 18.4 -37.4', stroke: 'wearShade', width: 1.6 },
    {
      d: 'M-17.4 -24.6l1.6 1.8l1.6 -1.8M-18.4 -30.6l1.6 1.8l1.6 -1.8M-9.6 -26.8l1.6 1.8l1.6 -1.8M-10.2 -33l1.6 1.8l1.6 -1.8M-9.2 -39.2l1.6 1.8l1.6 -1.8M-1.6 -27.4l1.6 1.8l1.6 -1.8M-1.4 -33.6l1.6 1.8l1.6 -1.8M6.2 -26.8l1.6 1.8l1.6 -1.8M7 -33l1.6 1.8l1.6 -1.8M8.4 -39.2l1.6 1.8l1.6 -1.8',
      stroke: 'wearShade',
      width: 1.2,
    },
    {
      d: 'M-23.4 -10.4Q0 -24 23.4 -10.4Q25.8 -13.4 24.8 -17Q0 -31.2 -24.8 -17Q-25.8 -13.4 -23.4 -10.4Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    {
      d: 'M-19 -13.4L-19.3 -18.9M-13.5 -15.7L-13.7 -21M-8 -17.1V-22.4M-2.7 -17.8V-23M2.7 -17.8V-23M8 -17.1V-22.4M13.5 -15.7L13.7 -21M19 -13.4L19.3 -18.9',
      stroke: 'wearShade',
      width: 1.6,
    },
    { d: 'M23.4 -10.4Q25.8 -13.4 24.8 -17Q22.6 -18.4 20.6 -19.4L21 -12Q22.4 -11.2 23.4 -10.4Z', fill: 'wearShade' },
    { d: 'M-20.6 -19.6Q0 -29.4 20.6 -19.6', stroke: 'paper', width: 1, opacity: 0.4 },
  ],
  // Big over-ear headphones.
  headphones: [
    { d: 'M-26 -4C-29 -43 29 -43 26 -4', stroke: 'outline', width: 7 },
    { d: 'M-26 -4C-29 -43 29 -43 26 -4', stroke: 'wear', width: 3.8 },
    { d: 'M-12 -32.4Q0 -37.4 12 -32.4', stroke: 'wearAccent', width: 1.4, opacity: 0.8 },
    { d: 'M-33 -7Q-33 -10 -30 -10H-25.4Q-22.4 -10 -22.4 -7V9Q-22.4 12 -25.4 12H-30Q-33 12 -33 9Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M33 -7Q33 -10 30 -10H25.4Q22.4 -10 22.4 -7V9Q22.4 12 25.4 12H30Q33 12 33 9Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-22.4 -7.4V9.4M22.4 -7.4V9.4', stroke: 'outline', width: 3.4 },
    { d: 'M-30.4 -6V5M30.4 -6V5', stroke: 'wearAccent', width: 1.5, opacity: 0.75 },
  ],
  // A wraparound visor of tinted glass. The eyes show through it.
  visor: [
    { d: 'M-25 -11Q0 -18 25 -11L23.6 5.4Q0 12 -23.6 5.4Z', fill: 'visor', stroke: 'outline', width: O },
    { d: 'M-14 -12.6L-19 3.4M-8 -14L-11.4 -2', stroke: 'paper', width: 1.7, opacity: 0.75 },
    { d: 'M-25.6 -11.4Q0 -18.6 25.6 -11.4', stroke: 'outline', width: 4.4 },
    { d: 'M-25.6 -11.4Q0 -18.6 25.6 -11.4', stroke: 'wear', width: 2.2 },
    { d: 'M-27.4 -12V-4M27.4 -12V-4', stroke: 'outline', width: 3.6 },
  ],
  // A construction helmet with a headlamp.
  hardhat: [
    { d: 'M-21 -14C-23 -32 -12 -40 0 -40C12 -40 23 -32 21 -14Z', fill: 'spark', stroke: 'outline', width: O },
    { d: 'M21 -14C22.6 -27 18 -35.4 10.6 -38.6C15 -31 16.4 -23 15.4 -15Z', fill: 'outline', opacity: 0.16 },
    { d: 'M-4.6 -39.4C-5.4 -31 -5.4 -24 -4.6 -17H4.6C5.4 -24 5.4 -31 4.6 -39.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-27 -14Q0 -23.4 27 -14Q29.4 -11.4 27 -9Q0 -18.4 -27 -9Q-29.4 -11.4 -27 -14Z', fill: 'spark', stroke: 'outline', width: O },
    { d: circle(0, -27.4, 4.6), fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: circle(-1.2, -28.6, 1.4), fill: 'spark' },
  ],
  // A propeller beanie: a snug cap of coloured panels meeting at a button,
  // with a little brim. The blade is separate so it can spin.
  propeller: [
    { d: 'M0 -40.4V-46.6', stroke: 'outline', width: 2.4 },
    {
      d: 'M-21.8 -15.4C-23.4 -31.6 -12 -40.4 0 -40.4C12 -40.4 23.4 -31.6 21.8 -15.4Q0 -24.4 -21.8 -15.4Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    {
      d: 'M0 -40.4C-4.6 -36.4 -7.4 -28.4 -7.6 -20.8Q0 -22.6 7.6 -20.8C7.4 -28.4 4.6 -36.4 0 -40.4ZM0 -40.4C-10.4 -38.6 -17.4 -30 -17.6 -17.8Q-20 -17 -21.8 -15.4C-23.4 -31.6 -12 -40.4 0 -40.4ZM0 -40.4C10.4 -38.6 17.4 -30 17.6 -17.8Q20 -17 21.8 -15.4C23.4 -31.6 12 -40.4 0 -40.4Z',
      fill: 'wearAccent',
    },
    { d: 'M21.8 -15.4C23.4 -31.6 12 -40.4 0 -40.4C8.6 -36 13.6 -28 13.6 -19.4Q18.6 -17.8 21.8 -15.4Z', fill: 'outline', opacity: 0.16 },
    {
      d: 'M0 -40.4C-4.6 -36.4 -7.4 -28.4 -7.6 -20.8M0 -40.4C4.6 -36.4 7.4 -28.4 7.6 -20.8M0 -40.4C-10.4 -38.6 -17.4 -30 -17.6 -17.8M0 -40.4C10.4 -38.6 17.4 -30 17.6 -17.8',
      stroke: 'outline',
      width: 1.1,
    },
    { d: 'M-12.4 -19.8Q0 -24.6 12.4 -19.8Q13.4 -17.2 11.4 -16.2Q0 -20 -11.4 -16.2Q-13.4 -17.2 -12.4 -19.8Z', fill: 'wearShade', stroke: 'outline', width: O },
    { d: 'M-13.6 -32.6Q-11 -36.4 -6.6 -38.4', stroke: 'paper', width: 1.3, opacity: 0.55 },
    { d: circle(0, -40.6, 2.6), fill: 'spark', stroke: 'outline', width: 1.2 },
  ],
  // A little satellite dish; its signal waves are separate so they can pulse.
  dish: [
    { d: 'M0 -25.4L3.4 -37', stroke: 'outline', width: 3 },
    { d: tilted(5, -41, 13.5, 7.4, 32), fill: 'paper', stroke: 'outline', width: O },
    { d: tilted(6, -42.4, 10.4, 4.8, 32), fill: 'metal' },
    { d: 'M5.6 -41.6L11.4 -51', stroke: 'outline', width: 1.7 },
    { d: circle(11.8, -51.6, 2.6), fill: 'wear', stroke: 'outline', width: 1.2 },
  ],
  // A hachimaki: the headband of someone giving it everything.
  headband: [
    { d: 'M-24.6 -13.4Q0 -22 24.6 -13.4L24 -7.6Q0 -16.2 -24 -7.6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: circle(0, -17.6, 2.6), fill: 'error' },
    { d: circle(24.6, -10.6, 3.2), fill: 'paper', stroke: 'outline', width: 1.3 },
  ],
  catEars: [
    { d: 'M-21.4 -15.6L-19.6 -38.6L-4.6 -25Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M21.4 -15.6L19.6 -38.6L4.6 -25Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M-18.4 -21.4L-17.6 -33L-9.6 -25.6Z', fill: 'love' },
    { d: 'M18.4 -21.4L17.6 -33L9.6 -25.6Z', fill: 'love' },
  ],
  sprout: [
    { d: 'M0 -25.4Q-1 -30 0.6 -35', stroke: 'outline', width: 3.2 },
    { d: 'M0 -25.4Q-1 -30 0.6 -35', stroke: 'leaf', width: 1.5 },
    { d: 'M0.6 -35Q-9.4 -46 -17 -38Q-10 -30.6 0.6 -35Z', fill: 'leaf', stroke: 'outline', width: 1.4 },
    { d: 'M0.6 -35Q7 -47.6 16.4 -41.4Q11.6 -32 0.6 -35Z', fill: 'leaf', stroke: 'outline', width: 1.4 },
    { d: 'M0.6 -35Q-7 -39 -12.6 -38M0.6 -35Q7 -40 12 -40.4', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  // A single-lens readout visor over the right eye, with its earpiece on that
  // side. The lens is only tinted, so the eye reads clearly through it; the
  // readout is separate so it can flicker. Drawn about the eyes' own centre.
  scope: [
    { d: SCOPE_LENS, fill: 'leaf', opacity: 0.42 },
    { d: 'M4.6 -9.6L5.4 -3.4M17 4.6Q16.8 7.6 15 8.4', stroke: 'paper', width: 1.1, opacity: 0.8 },
    { d: SCOPE_LENS, stroke: 'outline', width: 1.5 },
    { d: 'M2.4 -12.2L18 -13.6L20.8 -10.6M19.6 -2.4H21', stroke: 'outline', width: 3 },
    { d: circle(24.6, -2.2, 4.8), fill: 'wear', stroke: 'outline', width: O },
    { d: circle(24.6, -2.2, 2), fill: 'wearAccent', stroke: 'outline', width: 1 },
    { d: 'M26.4 -6.6L27.6 -13', stroke: 'outline', width: 1.6 },
    { d: circle(27.8, -14, 1.6), fill: 'error', stroke: 'outline', width: 1 },
  ],
  // Sunglasses with translucent lenses and a coloured browline. The tint is
  // light enough that the eyes always read through it. Drawn about the eyes' centre.
  shades: [
    { d: SHADES_LENSES, fill: 'outline', opacity: 0.38 },
    { d: 'M-13.6 -7.4L-14.4 -4M4.6 -7.4L4.2 -5.4', stroke: 'paper', width: 1.1, opacity: 0.5 },
    { d: SHADES_LENSES, stroke: 'outline', width: 1.5 },
    { d: SHADES_BROW, stroke: 'outline', width: 3.8 },
    { d: SHADES_BROW, stroke: 'wear', width: 1.6 },
    { d: 'M-16.8 -8.8L-22 -10.6M16.8 -8.8L22 -10.6', stroke: 'outline', width: 1.8 },
  ],
  // A gold-rimmed monocle over the left eye, its chain tucked away at the side.
  monocle: [
    { d: circle(-8.8, 0, 9.6), fill: 'glass' },
    { d: 'M-14.8 -4.4Q-13.8 -7.4 -10.8 -8.4', stroke: 'paper', width: 1.3, opacity: 0.85 },
    { d: 'M-14.6 7.6Q-13.4 17 -18.6 21', stroke: 'outline', width: 2.4 },
    { d: 'M-14.6 7.6Q-13.4 17 -18.6 21', stroke: 'spark', width: 1 },
    { d: circle(-8.8, 0, 9.6), stroke: 'outline', width: 3.4 },
    { d: circle(-8.8, 0, 9.6), stroke: 'spark', width: 1.5 },
  ],
  // Pilot goggles pushed up on the forehead, out of the eyes' way.
  goggles: [
    { d: 'M-25.4 -11.4Q-21.6 -21.6 -14 -25.4M25.4 -11.4Q21.6 -21.6 14 -25.4', stroke: 'outline', width: 5.2 },
    { d: 'M-25.4 -11.4Q-21.6 -21.6 -14 -25.4M25.4 -11.4Q21.6 -21.6 14 -25.4', stroke: 'wear', width: 3 },
    { d: 'M-1.6 -26.6Q0 -28.4 1.6 -26.6', stroke: 'outline', width: 2.6 },
    { d: circle(-8.2, -25.6, 7.4) + circle(8.2, -25.6, 7.4), fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-14 -23.4A6.2 6.2 0 0 0 -2.4 -23.4M2.4 -23.4A6.2 6.2 0 0 0 14 -23.4', stroke: 'metalShade', width: 1.6 },
    { d: circle(-8.2, -25.6, 4.8) + circle(8.2, -25.6, 4.8), fill: 'drop', stroke: 'outline', width: 1.1 },
    { d: 'M-11.4 -26.8Q-10.8 -29 -8.6 -29.6M5 -26.8Q5.6 -29 7.8 -29.6', stroke: 'paper', width: 1.3, opacity: 0.9 },
  ],
  // A little gold crown with a gem, set on the crown of the head.
  crown: [
    { d: 'M-12 -22.4L-13.6 -38.4L-6.4 -31.2L0 -42.2L6.4 -31.2L13.6 -38.4L12 -22.4Q0 -28.6 -12 -22.4Z', fill: 'spark', stroke: 'outline', width: O },
    { d: 'M12 -22.4L13.6 -38.4L9.6 -34.4L8.8 -24Q10.6 -23.4 12 -22.4Z', fill: 'outline', opacity: 0.16 },
    { d: 'M-12.4 -26.6Q0 -32.6 12.4 -26.6L12 -22.4Q0 -28.6 -12 -22.4Z', fill: 'wear', stroke: 'outline', width: 1.2 },
    { d: circle(-7.4, -26.6, 1.3) + circle(7.4, -26.6, 1.3), fill: 'wearAccent', stroke: 'outline', width: 0.8 },
    { d: 'M0 -32.6L2.8 -28.8L0 -25.4L-2.8 -28.8Z', fill: 'love', stroke: 'outline', width: 1.1 },
    { d: circle(-13.6, -39.2, 1.9) + circle(0, -43.2, 2.2) + circle(13.6, -39.2, 1.9), fill: 'spark', stroke: 'outline', width: 1.1 },
    { d: 'M-9.8 -33L-10.4 -29M-2.6 -36.6L-3 -33.4M-0.8 -30.4L0.4 -31.2', stroke: 'paper', width: 1, opacity: 0.75 },
  ],
  // A dapper little top hat, perched at a jaunty lean.
  topHat: [
    { d: leaned('M-10.4 -27L-11.6 -50.4Q0 -53.2 11.6 -50.4L10.4 -27Q0 -29.6 -10.4 -27Z'), fill: 'wear', stroke: 'outline', width: O },
    { d: leaned('M10.4 -27L11.6 -50.4Q9.4 -51.2 7.2 -51.6L6.4 -28.2Q8.6 -27.8 10.4 -27Z'), fill: 'wearShade' },
    { d: leaned('M-10.6 -29.8Q0 -32.6 10.6 -29.8L11 -35.8Q0 -38.6 -11 -35.8Z'), fill: 'wearAccent', stroke: 'outline', width: 1.2 },
    { d: leaned('M-11.6 -50.4Q0 -47.8 11.6 -50.4'), stroke: 'outline', width: 1.2 },
    {
      d: leaned('M-17.8 -25.6Q0 -31.6 17.8 -25.6Q20 -23.6 16.8 -22.4Q0 -27.4 -16.8 -22.4Q-20 -23.6 -17.8 -25.6Z'),
      fill: 'wearShade',
      stroke: 'outline',
      width: O,
    },
    { d: leaned('M-7.4 -47.4L-6.8 -39'), stroke: 'paper', width: 1.4, opacity: 0.4 },
  ],
  // A wizard's hat: a floppy brim and a tall cone whose tip has given up.
  wizardHat: [
    {
      d: 'M-26.4 -17.8Q-14 -27 0 -27.4Q14 -27 26.4 -17.8Q24.6 -15.6 20 -16.6Q10 -19.6 0 -19.6Q-10 -19.6 -20 -16.6Q-24.6 -15.6 -26.4 -17.8Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    {
      d: 'M-14.6 -22.6C-11.6 -33 -7 -44 0.6 -52.6C5 -57.6 12 -59 17.6 -55.6C13 -55 9.6 -52.4 8.4 -48C6.6 -40 9.6 -31 14.6 -22.6Q0 -26 -14.6 -22.6Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    { d: 'M14.6 -22.6C9.6 -31 6.6 -40 8.4 -48C9.2 -51 11 -53.2 13.4 -54.4C9 -50 6 -40 4 -25Z', fill: 'wearShade' },
    { d: 'M-13.6 -24.6Q0 -28 13.6 -24.6L12 -29.6Q0 -32.6 -12 -29.6Z', fill: 'wearAccent', stroke: 'outline', width: 1.1 },
    { d: star(5, 3, 1.3, -90, -4.6, -38) + star(5, 2, 0.85, -90, 3.4, -45.4) + star(4, 1.6, 0.6, -90, -8.4, -32.6), fill: 'spark', stroke: 'outline', width: 0.7 },
    { d: 'M-20 -16.6Q-10 -19.6 0 -19.6Q10 -19.6 20 -16.6', stroke: 'wearShade', width: 1.4 },
  ],
  // A straw sun hat with a ribbon; the ribbon's ends are separate so they flutter.
  strawHat: [
    { d: 'M-31.6 -19Q-30 -27.2 0 -27.6Q30 -27.2 31.6 -19Q30.6 -15 0 -17.2Q-30.6 -15 -31.6 -19Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-26 -21.6Q0 -27.4 26 -21.6M-29 -18.4Q-20 -17.6 -12 -18.6M12 -18.6Q20 -17.6 29 -18.4', stroke: 'wood', width: 0.9, opacity: 0.55 },
    { d: 'M-13.4 -23.4C-14.4 -34.6 -8.6 -38.4 0 -38.4C8.6 -38.4 14.4 -34.6 13.4 -23.4Q0 -26.6 -13.4 -23.4Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M13.4 -23.4C14.4 -34.6 8.6 -38.4 0 -38.4C6 -36 8.6 -31 8.4 -24.4Z', fill: 'wood', opacity: 0.35 },
    { d: 'M-12.6 -31.6Q0 -34.6 12.6 -31.6M-9.6 -35.8Q0 -37.8 9.6 -35.8', stroke: 'wood', width: 0.9, opacity: 0.55 },
    { d: 'M-13.6 -23.6Q0 -26.8 13.6 -23.6L13.8 -28.2Q0 -31.4 -13.8 -28.2Z', fill: 'wear', stroke: 'outline', width: 1.2 },
    { d: circle(12.6, -25.8, 2.4), fill: 'wear', stroke: 'outline', width: 1.2 },
  ],
  // A puffy chef's toque.
  chefHat: [
    { d: CHEF_PUFF, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-6.4 -33Q-7.8 -40 -4 -46M5.4 -33Q7.6 -39 5.4 -45.6', stroke: 'outline', width: 1, opacity: 0.3 },
    { d: 'M-13.4 -20.8Q0 -25.6 13.4 -20.8L13.8 -30.4Q0 -35.2 -13.8 -30.4Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-8.6 -23.2L-8.8 -32.2M-3 -24.2V-33.6M3 -24.2V-33.6M8.6 -23.2L8.8 -32.2', stroke: 'outline', width: 1, opacity: 0.3 },
    { d: 'M13.8 -30.4L13.4 -20.8Q11.6 -21.6 9.8 -22.2L10 -31.6Z', fill: 'outline', opacity: 0.12 },
  ],
  // A golden halo, floating; it bobs on its own.
  halo: [
    { d: ellipse(0, -38, 13, 3.8), stroke: 'outline', width: 4.6 },
    { d: ellipse(0, -38, 13, 3.8), stroke: 'spark', width: 2.6 },
    { d: 'M-8 -41.2Q-3 -42.4 2 -42.1', stroke: 'paper', width: 1, opacity: 0.9 },
    { d: star(4, 3.6, 1, -90, 16.4, -43.6) + star(4, 2.4, 0.7, -90, -16, -34), fill: 'spark', stroke: 'outline', width: 0.7 },
  ],
  // A crown of little flowers on a vine.
  flowerCrown: [
    { d: FLOWER_VINE, stroke: 'outline', width: 3.2 },
    { d: FLOWER_VINE, stroke: 'leaf', width: 1.6 },
    {
      d: 'M-16.6 -20.4Q-17.6 -25.6 -12.8 -26.8Q-12.4 -21.8 -16.6 -20.4ZM4.8 -27.2Q7.4 -31.8 12.2 -30.6Q10 -26.4 4.8 -27.2ZM17 -19.4Q21.6 -21.4 24 -17.2Q19.4 -15.8 17 -19.4Z',
      fill: 'leaf',
      stroke: 'outline',
      width: 1.1,
    },
    { d: flower(-21.4, -15.2, 4.6, -0.4) + flower(0, -26.6, 5, 0) + flower(21.4, -15.2, 4.6, 0.5), fill: 'wear', stroke: 'outline', width: 1.1 },
    { d: flower(-11.6, -23.2, 4.2, 0.2) + flower(11.6, -23.2, 4.2, -0.2), fill: 'wearAccent', stroke: 'outline', width: 1.1 },
    {
      d: circle(-21.4, -15.2, 1.5) + circle(0, -26.6, 1.7) + circle(21.4, -15.2, 1.5) + circle(-11.6, -23.2, 1.4) + circle(11.6, -23.2, 1.4),
      fill: 'spark',
    },
  ],
  // Bunny ears: the right one is folded, and its tip is separate so it can flop.
  bunnyEars: [
    { d: 'M-17.4 -21.6C-23.4 -33 -22.8 -50.6 -16.4 -53.2C-10 -55.4 -7.6 -40 -8.4 -24.4Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M-15.2 -25.4C-18.6 -34 -18.4 -46.4 -15.4 -48.6C-12.6 -50 -11.4 -38 -11.6 -26.6Z', fill: 'love' },
    { d: 'M8.4 -24.4C8.2 -31 8.6 -37 10.4 -39.6Q13.4 -43 16.2 -40C18.6 -36.6 19.6 -29 17.4 -21.6Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M11.4 -26.4C11.2 -31 11.6 -35.6 12.8 -37.4Q14.2 -38.4 15.4 -36.8C16.2 -33 16.2 -29.6 14.8 -25.4Z', fill: 'love' },
  ],
  // Fluffy earmuffs on a thin band.
  earmuffs: [
    { d: 'M-25 -5C-26.4 -38.4 26.4 -38.4 25 -5', stroke: 'outline', width: 4.4 },
    { d: 'M-25 -5C-26.4 -38.4 26.4 -38.4 25 -5', stroke: 'wear', width: 2.2 },
    { d: puff(-27.4, -1, 7.6, 11, 0.1) + puff(27.4, -1, 7.6, 11, 0.3), fill: 'wearAccent', stroke: 'outline', width: O },
    { d: 'M-30.4 -3.6Q-28.4 -6 -25.4 -5.2M-31 1.6Q-29.4 3.6 -26.6 3.4M24.4 -3.6Q26.4 -6 29.4 -5.2M25.2 1.8Q27 3.8 29.8 3.2', stroke: 'outline', width: 1, opacity: 0.3 },
    { d: 'M-21.8 2.6Q-24.4 6.4 -29.4 5.8Q-25.2 4.6 -23.4 0.4ZM33.2 2.6Q30.6 6.4 25.6 5.8Q29.8 4.6 31.6 0.4Z', fill: 'outline', opacity: 0.14 },
  ],
  // A headlamp on an elastic strap. It lights up when it works at night.
  headlamp: [
    { d: 'M-24.8 -12.4Q0 -30.4 24.8 -12.4', stroke: 'outline', width: 4.6 },
    { d: 'M-24.8 -12.4Q0 -30.4 24.8 -12.4', stroke: 'wear', width: 2.6 },
    { d: 'M-5.8 -25.8Q-5.8 -27.8 -3.8 -27.8H3.8Q5.8 -27.8 5.8 -25.8V-19.6Q5.8 -17.6 3.8 -17.6H-3.8Q-5.8 -17.6 -5.8 -19.6Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M5.8 -25.6V-19.8Q5.8 -17.6 3.8 -17.6H1.6Q4 -18.6 4 -21V-27.6Q5.8 -27.4 5.8 -25.6Z', fill: 'metalShade' },
    { d: circle(0, -22.7, 3.3), fill: 'glass', stroke: 'outline', width: 1.1 },
    { d: 'M-1.8 -24.2Q-1 -25.4 0.4 -25.4', stroke: 'paper', width: 1 },
  ],
};

/**
 * The drawings the base library carries: the core set above, and the packs
 * that add to it. A pack is a file of its own under `sprites/`.
 */
const BASE_SPRITES = {
  ...CORE_SPRITES,
  ...MOVIE_TO_TEA_PROPS,
  ...ORIGAMI_TO_SOCCER_PROPS,
  ...PASTIME_ENDING_PROPS,
  ...FEELING_MARKS,
  ...WARDROBE_HEAD,
  ...WARDROBE_FACE,
  ...WARDROBE_BODY,
  ...WARDROBE_BACK,
  ...BEDDING,
} satisfies Record<string, readonly Shape[]>;

/** Every drawing's name: the base set, and the ones that arrive with the superpowers. */
export type SpriteKind = keyof typeof BASE_SPRITES | SuperSpriteKind;

/**
 * Every drawing there is to draw, by name. It starts as the base set; the
 * superpowers' drawings are added when they are loaded (`registerSprites`),
 * so until then a superpower's drawing is not in here. A renderer that looks
 * one up should draw nothing for a name it does not find.
 */
export const SPRITES: Record<SpriteKind, readonly Shape[]> = { ...BASE_SPRITES } as Record<SpriteKind, readonly Shape[]>;

/** Add drawings to `SPRITES`. A name already there keeps the drawing it has. */
export function registerSprites(more: Readonly<Record<string, readonly Shape[]>>): void {
  const all = SPRITES as Record<string, readonly Shape[]>;
  for (const name of Object.keys(more)) {
    const shapes = more[name];
    if (shapes && !Object.hasOwn(all, name)) all[name] = shapes;
  }
}

/** The prop that goes with each kind of tool call. */
export const TOOL_PROPS = {
  read: 'book',
  search: 'magnifier',
  edit: 'pencil',
  shell: 'wrench',
  web: 'globe',
  other: null,
} as const satisfies Record<string, SpriteKind | null>;

/** Wearables that sit on top of the head, and so make way for a party hat or nightcap. */
export const TOP_WEARABLES: ReadonlySet<WearableName> = new Set([
  'cap',
  'beanie',
  'bow',
  'antenna',
  'hardhat',
  'propeller',
  'dish',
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
]);

/** Wearables that sit on the face and move with the eyes. */
export const FACE_WEARABLES: ReadonlySet<WearableName> = new Set(['glasses', 'halfGlasses', 'scope', 'shades', 'monocle']);

const wearChoices: WearableId[] = [...WEARABLES];
/**
 * Every wearable that can be worn now: `WEARABLES`, then those packs
 * registered. It is one array that grows in place as wearables are
 * registered, so a check such as `WEARABLE_CHOICES.includes(name)` made from
 * a table built at start-up stays current. A UI that redraws when the list
 * changes wants `wearableNames()`, whose identity changes instead.
 */
export const WEARABLE_CHOICES: readonly WearableId[] = wearChoices;

let wearList: readonly WearableId[] = WEARABLES;
let wearFrom: readonly string[] | null = null;

/**
 * Every wearable there is: `WEARABLES`, then those packs registered, in the
 * order they were registered. The same array until one is registered, so a
 * UI can compare it cheaply.
 */
export function wearableNames(): readonly WearableId[] {
  const added = addedWearableNames();
  if (added.length === 0) return WEARABLES;
  if (added !== wearFrom) {
    wearFrom = added;
    wearList = [...WEARABLES, ...added];
  }
  return wearList;
}

/** Whether `name` can be worn: a built-in wearable or one a pack registered. */
export function isWearableName(name: unknown): name is WearableId {
  return (WEARABLES as readonly unknown[]).includes(name) || addedWearable(name) !== undefined;
}

/**
 * Add a wearable a pack brings: its drawing under its own name, so a renderer
 * finds it as it finds the built-in ones, and its name in the lists. The
 * caller (`registerWearables`) has checked the name and the definition.
 */
export function addWearable(name: string, def: WearableDef): void {
  (SPRITES as Record<string, readonly Shape[]>)[name] = def.sprite;
  storeWearable(name, def);
  wearChoices.push(name);
}

/** A fluffy outline: `bumps` little arcs round a circle of radius `r`. For pom-poms and fluff. */
function puff(cx: number, cy: number, r: number, bumps: number, turn = 0): string {
  const bump = hundredths(2 * r * Math.sin(Math.PI / bumps) * 0.62);
  let d = '';
  for (let i = 0; i <= bumps; i++) {
    const angle = turn + (i / bumps) * Math.PI * 2;
    const x = hundredths(cx + Math.cos(angle) * r);
    const y = hundredths(cy + Math.sin(angle) * r);
    d += i === 0 ? `M${x} ${y}` : `A${bump} ${bump} 0 0 1 ${x} ${y}`;
  }
  return d + 'Z';
}

/** A five-petal flower as one scalloped outline, centred on `cx`, `cy`. */
function flower(cx: number, cy: number, r: number, turn = 0): string {
  const petal = hundredths(r * 0.5);
  let d = '';
  for (let i = 0; i <= 5; i++) {
    const angle = -Math.PI / 2 + turn + (i / 5) * Math.PI * 2 + Math.PI / 5;
    const x = hundredths(cx + Math.cos(angle) * r * 0.42);
    const y = hundredths(cy + Math.sin(angle) * r * 0.42);
    d += i === 0 ? `M${x} ${y}` : `A${petal} ${petal} 0 1 1 ${x} ${y}`;
  }
  return d + 'Z';
}

/** Rounded to hundredths, so path data stays short. A declaration, so it is ready before the sprites are built. */
function hundredths(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * A path leaned over by `deg` about the point (`cx`, `cy`), then nudged
 * sideways. Only for paths of absolute M, L, Q, C and Z, where every pair of
 * numbers is a point.
 */
function leaned(d: string, deg = 11, cx = 0, cy = -24, dx = 3): string {
  const angle = (deg * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (_, a: string, b: string) => {
    const px = Number(a) - cx;
    const py = Number(b) - cy;
    return `${hundredths(cx + dx + px * cos - py * sin)} ${hundredths(cy + px * sin + py * cos)}`;
  });
}
