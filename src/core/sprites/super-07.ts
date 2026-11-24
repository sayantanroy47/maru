/**
 * Sprite pack for superpower pack 07: two shadow hounds called out of a
 * shadow puppet, a measured cut and the work after hours that follows, a spoken command
 * that stops a rolling boulder, a banked rifle shot with a parrot on its head, and a
 * strongman's sparkling poses.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 */
import { O, circle, ellipse, star, sunburst, tilted } from '../shape-kit';
import type { Paint, Shape } from '../shapes';

// ── the shadow hounds ────────────────────────────────────────────────────────

/** A seated wolf facing +x, feet on the origin; the neck at NECK. */
const HOUND_BODY = 'M-15 0C-18.6 -6 -17.6 -14 -10.6 -17.4C-5.6 -19.6 -0.6 -22.6 2.2 -26L10.4 -22.4C12 -15 11.6 -6 11 0Z';
const HOUND_TAIL = 'M-14 -1.4C-23 -0.6 -26.4 -7.4 -23.4 -14.6C-22.4 -9.4 -19.6 -7 -14.6 -7.4Z';
/** Haunch, front legs, chest ruff. */
const HOUND_LINES = 'M4.6 -11V0M-12.6 -6.6C-8.4 -7 -6 -3.6 -6.4 0M10.4 -21.6L12.6 -18.4L10.4 -16.4L12.4 -13.4';
/** The head, drawn round the neck pivot: snout to +x, ears up. */
const HEAD = 'M-4.6 -1C-5.6 -6.6 -2.4 -10.6 3 -10.6C6.4 -10.6 8.4 -8.6 9.4 -6.6L16 -5C17.8 -4.4 17.8 -1.8 16 -1.2L8.4 0.6C5 3.4 -1.4 3.4 -4.6 -1Z';
const HEAD_OPEN =
  'M-4.6 -1C-5.6 -6.6 -2.4 -10.6 3 -10.6C6.4 -10.6 8.4 -8.6 9.4 -6.6L16 -5.4C17.8 -5 17.8 -3 16 -2.8L9 -1.8L14.6 2.4C15.8 3.2 15 5 13.6 4.8L6.6 2.8C3.4 3.8 -1.4 3.2 -4.6 -1Z';
const EARS = 'M-2.6 -8.4L-4 -18L2 -10.4ZM2.2 -10.6L4.6 -19L7 -9.4Z';
const EAR_INNER = 'M-2 -10.4L-2.8 -15.4M3.6 -11.4L4.6 -16';
/** A curled mark on the brow. */
const BROW_MARK = 'M2.6 -11.4C4.6 -11.4 5 -9 3.8 -8L2.4 -5.8L2 -8C0.8 -9.2 1 -11.4 2.6 -11.4Z';

function houndBody(fill: Paint, edge: Paint, detail: Paint): readonly Shape[] {
  return [
    { d: HOUND_TAIL, fill, stroke: edge, width: O },
    { d: HOUND_BODY, fill, stroke: edge, width: O },
    { d: HOUND_LINES, stroke: detail, width: 1.3 },
  ];
}

function houndHead(fill: Paint, edge: Paint, detail: Paint, open: boolean): readonly Shape[] {
  return [
    { d: EARS, fill, stroke: edge, width: O },
    { d: open ? HEAD_OPEN : HEAD, fill, stroke: edge, width: O },
    ...(open ? [{ d: 'M9.4 -1.8L14.6 -2.6L13.6 2.6Z', fill: 'fxRed' as Paint }] : []),
    { d: EAR_INNER, stroke: detail, width: 1.2 },
    // A narrow eye under a heavy brow, and the nose.
    { d: open ? 'M5.6 -6.4L8.8 -7.2' : 'M5.4 -6.2L8.8 -5.6', stroke: edge === 'outline' ? 'outline' : 'fxWhite', width: 1.6 },
    { d: open ? 'M15.6 -4.6L16.6 -4.6' : 'M16 -3.2L17 -3.2', stroke: edge === 'outline' ? 'outline' : 'fxWhite', width: 2.2 },
    { d: BROW_MARK, fill: 'fxRed', stroke: edge === 'outline' ? 'outline' : 'fxWhite', width: 0.7 },
  ];
}

/** The puppet: two hands laid one on the other as a dog's head, muzzle to +x, a thumb for the ear. */
const PUPPET_TOP = 'M-12 1C-13.4 -5.6 -8.6 -9.4 -3 -8.6L9.4 -6.4C12.8 -5.8 13 -1.8 9.8 -1.2L-1 0.8Z';
const PUPPET_EAR = 'M-6.8 -7.6C-8.4 -12.6 -7.2 -16.8 -4.4 -17C-2 -17 -1.6 -12.8 -2.4 -8Z';
const PUPPET_JAW = 'M-12 1C-12.4 7.6 -7.6 10.6 -1.6 10L7.6 8.4C10.6 7.8 10.6 4.6 7.8 4.2L-1 3Z';

/** A lean wolf standing side on, facing +x, feet on the origin; its head sits on the neck at WOLF_NECK. */
const WOLF_BODY =
  'M-30 -31C-24 -37 -12 -38 -2 -38C6 -38 11 -41 14 -47L27 -41C28 -35 27 -29 23 -24L22 -10L24 0H15.6L15 -13C8 -16 -2 -17 -10 -16L-11.6 -9L-8.6 0H-17L-19.4 -11L-23 -6L-21 0H-29.6L-30.6 -12C-33 -18 -33.4 -26 -30 -31Z';
const WOLF_FAR_LEG = 'M9 -16L7.6 0H13.6L15.6 -14Z';
const WOLF_TAIL = 'M-29 -29C-38 -31 -44 -25 -46.6 -14C-43 -17 -40 -19 -36 -19C-38 -15 -39.6 -11 -39.4 -6C-35.6 -13 -31.4 -18 -27.6 -21Z';
const WOLF_LINES = 'M4 -36Q11 -31 13 -20M-24 -31Q-16 -29 -13 -18M23 -33L26 -30L23 -28L25 -25M-34 -22L-40 -16M-36 -14L-39 -8M21 -4H24M-12 -4H-9';
const WOLF_BELLY = 'M-10 -16C-2 -17 8 -16 15 -13L15 -20C6 -22 -4 -22 -12 -20Z';
const WOLF_RIM = 'M-27 -33C-18 -37 -6 -38 4 -38C9 -38 12 -41 14 -46';
/** The head, drawn round the neck: snout to +x, ears up. */
const WOLF_HEAD = 'M-6 2C-8 -5 -3 -11 5 -11C9 -11 12 -9 14 -7L24 -4C26 -3.4 26 0 24 0.6L14 3C10 6.6 -1 7.6 -6 2Z';
const WOLF_HEAD_OPEN = 'M-6 2C-8 -5 -3 -11 5 -11C9 -11 12 -9 14 -7L24 -4.6C26 -4 26 -1.6 24 -1.2L14 -0.6L22 6C23.4 7.4 22 9 20.4 8.4L11 5.6C7 8.4 -1 7.6 -6 2Z';
const WOLF_EARS = 'M-3 -8L-3.6 -21L3 -10ZM2.6 -10.4L6.6 -22L9.6 -9Z';
const WOLF_EAR_IN = 'M-2.2 -11L-2.6 -17M4.6 -11.6L6.2 -17.4';
const WOLF_MANE = 'M-4 5L-9.4 4.4L-7.4 1.4L-10.6 -1.6L-6.6 -3.4L-8.4 -7.6L-4 -7.6Z';
/** The marks on their brows: a curl on the white one, a point on the black. */
const MARK_CURL = 'M4.6 -8.6C6.8 -8.6 7.2 -6.4 6 -5.6L4.4 -3.8L4 -6C3 -6.8 3.2 -8.6 4.6 -8.6Z';
const MARK_POINT = 'M3 -9L7.4 -8.6L5 -5.2Z';

function wolfBody(white: boolean): readonly Shape[] {
  const fill: Paint = white ? 'fxWhite' : 'fxBlack';
  const edge: Paint = white ? 'outline' : 'fxGrey';
  return [
    ...(white ? [] : [{ d: ellipse(-8, -24, 44, 26), fill: 'softPurple' as Paint }]),
    { d: WOLF_TAIL, fill, stroke: edge, width: O },
    { d: WOLF_FAR_LEG, fill: white ? 'fxGrey' : 'fxBlack', stroke: edge, width: O },
    { d: WOLF_BODY, fill, stroke: edge, width: O },
    { d: WOLF_BELLY, fill: white ? 'outline' : 'fxPurple', opacity: white ? 0.16 : 0.3 },
    { d: WOLF_LINES, stroke: white ? 'fxGrey' : 'fxGrey', width: 1.2, opacity: white ? 1 : 0.7 },
    { d: WOLF_RIM, stroke: white ? 'fxWhite' : 'fxPurple', width: 1.6, opacity: white ? 0 : 0.9 },
  ];
}

function wolfHead(white: boolean, open: boolean): readonly Shape[] {
  const fill: Paint = white ? 'fxWhite' : 'fxBlack';
  const edge: Paint = white ? 'outline' : 'fxGrey';
  const ink: Paint = white ? 'outline' : 'fxWhite';
  return [
    { d: WOLF_MANE, fill, stroke: edge, width: O },
    { d: WOLF_EARS, fill, stroke: edge, width: O },
    { d: WOLF_EAR_IN, stroke: white ? 'fxPink' : 'fxPurple', width: 1.3 },
    { d: open ? WOLF_HEAD_OPEN : WOLF_HEAD, fill, stroke: edge, width: O },
    ...(open
      ? [
          { d: 'M14 -0.6L22 6L11.6 4.4Z', fill: 'fxRed' as Paint },
          { d: 'M15.4 -0.2L16.2 1.8L17.2 0M20 4.6L20.4 3L21.4 5', fill: 'fxWhite' as Paint, stroke: 'outline' as Paint, width: 0.6 },
        ]
      : [{ d: 'M14 2.4L22 0.6', stroke: ink, width: 1.1 }]),
    // A narrow eye under a heavy brow, and the nose.
    { d: open ? 'M8 -7L12.4 -6.6' : 'M8 -6.6L12.4 -5.4', stroke: ink, width: 1.8 },
    { d: 'M7 -8.6L13 -7.4', stroke: ink, width: 1, opacity: 0.7 },
    { d: circle(open ? 24.6 : 24.4, open ? -3 : -2, 1.5), fill: ink },
    { d: white ? MARK_CURL : MARK_POINT, fill: white ? 'fxBlack' : 'fxWhite', stroke: white ? 'outline' : 'fxGrey', width: 0.5 },
  ];
}

// ── the measured cut ─────────────────────────────────────────────────────────

/** The log lies along x, the cut point at the origin, its underside on y = 0. */
const LOG_H = 16;
const LOG_L = -28;
const LOG_R = 12;
const bark = (from: number, to: number): string => `M${from} -${LOG_H}H${to}V0H${from}Z`;
const endRings = (x: number): string => ellipse(x, -LOG_H / 2, 4.2, LOG_H / 2);
const ringLines = (x: number): string => ellipse(x, -LOG_H / 2, 2.4, 4.8) + ellipse(x, -LOG_H / 2, 0.9, 1.8);
const BARK_LINES = 'M-23 -11.6H-14M-11 -4.4H-1M-20 -6H-16M3 -11.8H8M-6 -12.6H-2';

/** A clock face on a strap, its hands at five. */
const WATCH_HANDS = 'M0 0V-2.6M0 0L1.5 2.4';

// ── the spoken command ───────────────────────────────────────────────────────

const COLLAR_UP = 'M-26.1 7Q0 3 26.1 7A27 27 0 0 1 -26.1 7Z';
const COLLAR_DOWN = 'M-21 17.4Q0 14.4 21 17.4A27 27 0 0 1 -21 17.4Z';
/** The crest at each corner of the mouth: a ringed eye with little fangs. */
const CREST = (cx: number, side: number): string =>
  circle(cx, 0, 2.4) +
  `M${cx + side * 2.6} -1.4L${cx + side * 4.6} -2.6M${cx + side * 2.6} 1.4L${cx + side * 4.6} 2.6M${cx} 2.6L${cx} 4.6`;

// ── the banked shot ──────────────────────────────────────────────────────────

const PARROT_BODY = 'M-6.6 -1C-8.4 -6.6 -6 -13.4 0 -14.4C5 -15 8 -11.4 7.2 -7.4C6.4 -3.4 4 -0.6 0 0Z';
const PARROT_TAIL = 'M-6 -2.6L-13 3.4L-10.6 4.4L-4.2 -0.4Z';
const PARROT_WING = 'M-5.4 -8.6C-3 -11 2 -10 3 -6C2 -2.4 -2.4 -1.4 -5 -3.4Z';

// ── the sparkling strongman ──────────────────────────────────────────────────

/** A raised arm, double-biceps: shoulder at the origin, upper arm out to +x, forearm up, fist on top. */
const ARM_UP = 'M0 -10C3 -26 21 -32 26 -17L25 -30C24 -39 37 -41 38 -32L41 -4C41 8 29 12 18 9L0 9Z';
const ARM_UP_EDGE = 'M0 -10C3 -26 21 -32 26 -17L25 -30C24 -39 37 -41 38 -32L41 -4C41 8 29 12 18 9L0 9';
const ARM_UP_LINES = 'M26 -17Q19 -12 9 -12M37 -24Q34 -14 37 -5M5 5Q14 7.4 24 5M30 1Q34 -2 34 -8';
/** Arms crossed low in front, fists meeting below the mouth (one side; mirror it). */
const CRAB = 'M14 -12C30 -16 42 -6 38 8C36 18 26 26 12 26L6 18C14 18 20 14 21 8C22 2 20 -4 12 -6Z';
const CRAB_EDGE = 'M14 -12C30 -16 42 -6 38 8C36 18 26 26 12 26M6 18C14 18 20 14 21 8C22 2 20 -4 12 -6';
const CRAB_LINES = 'M37 0Q30 4 30 13M15 22Q20 20 25 22';
/** The side-chest pose: the near arm folded across the front, its fist gripped at the far side. */
const SIDE = 'M-25 -6C-31 6 -26 19 -15 21L19 19C27 19 29 7 22 5.4L-6 8C-10 2 -13 -4 -16 -7Z';
const SIDE_EDGE = 'M-25 -6C-31 6 -26 19 -15 21L19 19C27 19 29 7 22 5.4L-6 8C-10 2 -13 -4 -16 -7';
const SIDE_LINES = 'M-22 2Q-16 4 -12 12M-2 15H12M-20 14Q-14 16 -10 15';

const SHIRT = 'M-25.6 5Q0 1 25.6 5A26.6 26.6 0 0 1 -25.6 5Z';
const SHIRT_LINES = 'M0 2.4V26M-9 3L0 8.6L9 3M-24 12Q-20 18 -14 16M24 12Q20 18 14 16';

const TEAR_A = 'M0 0C8 1 15 6 18 14C20 20 20 26 21 31';
const TEAR_B = 'M0 0C9 0 16 7 18 15C19.6 21 19 26 20.4 31';

const sprites = {
  // ── the shadow hounds ───────────────────────────────────────────────────
  /** Two hands laid together into a dog's head, muzzle to +x. */
  dogPuppet: [
    { d: PUPPET_JAW, fill: 'body', stroke: 'outline', width: O },
    { d: PUPPET_EAR, fill: 'body', stroke: 'outline', width: O },
    { d: PUPPET_TOP, fill: 'body', stroke: 'outline', width: O },
    { d: 'M-1 -4.6L8.6 -3.6M-1 6.4L6.6 6', stroke: 'shade', width: 1.2 },
    { d: circle(0.4, -4.6, 1.3), fill: 'outline' },
  ],
  /** The puppet's shadow, lying flat on the ground: a dog's head with pricked ears. */
  puppetShadow: [
    {
      d: 'M-14 0C-14 -3.4 -8 -4.4 -4 -4L-3 -8.4L-0.4 -4.2L2.6 -9L4 -4C9 -3.6 15 -2.4 16 -0.4C15 1.6 9 2.4 4 2.6C-4 3.6 -14 3.2 -14 0Z',
      fill: 'fxBlack',
      stroke: 'fxPurple',
      width: 1.2,
      opacity: 0.9,
    },
  ],
  /** A pool of living shadow on the ground, centred on the origin; widen it with `sx`. */
  shadowPool: [
    { d: ellipse(0, 0, 32, 6.4), fill: 'fxPurple', opacity: 0.35 },
    { d: ellipse(0, 0, 30, 5), fill: 'fxBlack', stroke: 'fxPurple', width: 1.4 },
    { d: 'M-22 -0.6Q-14 -2.6 -6 -1M4 1.2Q12 -1 20 0.6', stroke: 'fxPurple', width: 1, opacity: 0.8 },
  ],
  /** A drip of shadow running off something as it rises. */
  inkDrip: [{ d: 'M0 -3.6C1.8 -1 2.4 0.6 2.4 1.4A2.4 2.4 0 0 1 -2.4 1.4C-2.4 0.6 -1.8 -1 0 -3.6Z', fill: 'fxBlack', stroke: 'fxPurple', width: 0.9 }],
  /** The white hound's body, seated, facing +x, feet on the origin. Its head is drawn at (4, -25). */
  houndBodyW: houndBody('fxWhite', 'outline', 'fxGrey'),
  houndBodyB: houndBody('fxBlack', 'fxGrey', 'fxGrey'),
  houndHeadW: houndHead('fxWhite', 'outline', 'fxGrey', false),
  houndHeadB: houndHead('fxBlack', 'fxGrey', 'fxGrey', false),
  /** The heads thrown back in a howl: jaw dropped. */
  houndHowlW: houndHead('fxWhite', 'outline', 'fxGrey', true),
  houndHowlB: houndHead('fxBlack', 'fxGrey', 'fxGrey', true),
  /** A big friendly tongue, hanging from the origin. */
  houndTongue: [
    { d: 'M-2.6 0C-3 4 -2 7.6 0.6 7.6C3.2 7.6 3.6 4 3 0Z', fill: 'fxPink', stroke: 'outline', width: 1.1 },
    { d: 'M0.2 1V5', stroke: 'fxRed', width: 0.9, opacity: 0.7 },
  ],

  /** Two hands laid one on the other into a dog's head, muzzle to +x, both thumbs up for ears. */
  p07Puppet: [
    { d: 'M-4.4 -10C-5 -17 -4 -23 -1.6 -27.4C1 -23 2 -17 0.4 -10.6Z', fill: 'shade', stroke: 'outline', width: O },
    { d: 'M-13 -2C-14.4 -10 -9 -13 -3 -12L4.4 -9.4C8.6 -8.4 9 -3.6 6 -2.4L-2 0Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M-10.4 -10C-11 -17 -10 -23 -7.6 -27.4C-5 -23 -3.6 -17 -5 -10.6Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M-13 1C-13 7 -8 10 -2 9.4L3 8C5.6 7.2 5.6 4 3 3.4L-2 2Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M-2 -9L4 -7.4M-1.4 -4.8L6 -4M-2 6L3 5.4M-8.4 -12.4L-8 -22M-2.6 -12.4L-2 -22', stroke: 'shade', width: 1.2 },
    { d: circle(-3.4, -6.6, 1.3) + circle(7.4, -5.8, 1.4), fill: 'outline' },
    { d: 'M-11 -6Q-10 -9 -6 -9.6', stroke: 'paper', width: 1.1, opacity: 0.6 },
  ],
  /** The world darkening round the hounds: a purple dusk, soft at every edge, sitting on the ground. */
  p07Dusk: [
    { d: ellipse(0, -80, 170, 86), fill: 'softPurple', opacity: 0.7 },
    { d: ellipse(0, -60, 120, 60), fill: 'softBlack', opacity: 0.35 },
  ],
  /** The puppet's shadow lying on the ground in front: a dog's head with pricked ears. */
  p07PuppetShadow: [
    { d: ellipse(0, -1, 20, 5), fill: 'softPurple' },
    { d: 'M-14 0C-14 -3.4 -8 -4.4 -4 -4L-4.4 -9L-1 -4.4L1 -9.4L3 -4C9 -3.6 15 -2.4 16 -0.4C15 1.6 9 2.4 4 2.6C-4 3.6 -14 3.2 -14 0Z', fill: 'fxBlack', stroke: 'fxPurple', width: 1.2 },
  ],
  /** A pool of living shadow on the ground, centred on the origin; widen it with `sx`. */
  p07Pool: [
    { d: ellipse(0, 0, 46, 9), fill: 'softPurple' },
    { d: ellipse(0, 0, 40, 5.6), fill: 'fxBlack', stroke: 'fxPurple', width: 1.4 },
    { d: 'M-30 -0.6Q-20 -3 -10 -1M6 1.4Q16 -1.4 28 0.6M-18 2.4Q-8 1 2 2.6', stroke: 'fxPurple', width: 1, opacity: 0.8 },
    { d: ellipse(0, -1, 26, 2), fill: 'softBlack' },
  ],
  /** Shadow surging up out of the pool in a black column, feet on the origin. */
  p07Surge: [
    { d: ellipse(0, -34, 36, 46), fill: 'softPurple' },
    { d: 'M-26 0C-30 -14 -22 -26 -24 -40C-18 -32 -14 -34 -14 -44C-10 -56 -6 -64 -2 -78C2 -64 6 -60 8 -50C10 -40 14 -38 20 -48C22 -34 28 -24 26 0Z', fill: 'fxBlack', stroke: 'fxPurple', width: 1.6 },
    { d: 'M-14 -6C-16 -16 -10 -24 -8 -34M4 -8C8 -20 6 -30 2 -44M16 -6C18 -14 16 -22 18 -30', stroke: 'fxPurple', width: 1.3, opacity: 0.8 },
    { d: circle(-20, -52, 2.4) + circle(16, -60, 1.8) + circle(-6, -84, 2) + circle(24, -40, 1.6), fill: 'fxBlack', stroke: 'fxPurple', width: 0.8 },
  ],
  p07WolfBodyW: wolfBody(true),
  p07WolfBodyB: wolfBody(false),
  p07WolfHeadW: wolfHead(true, false),
  p07WolfHeadB: wolfHead(false, false),
  p07WolfOpenW: wolfHead(true, true),
  p07WolfOpenB: wolfHead(false, true),
  /** A big wet tongue licking up from its root at the origin. */
  p07Tongue: [
    { d: 'M-3 0C-5 -8 -4 -16 1 -19C6 -20 8 -14 6 -6C5 -2 4 0 3 0Z', fill: 'fxPink', stroke: 'outline', width: 1.3 },
    { d: 'M1.2 -2V-14', stroke: 'fxRed', width: 1, opacity: 0.6 },
    { d: 'M-1.6 -14Q0 -17 3 -17', stroke: 'fxWhite', width: 1, opacity: 0.7 },
  ],

  // ── the measured cut ────────────────────────────────────────────────────
  /** Small, squared-off glasses, centred between the eyes. */
  ratioSpecs: [
    { d: 'M-17 -4.6H-3.8V4.2H-17ZM3.8 -4.6H17V4.2H3.8Z', fill: 'fxCyan', opacity: 0.16 },
    { d: 'M-17.4 -3.4Q-17.4 -5 -15.8 -5H-5Q-3.4 -5 -3.4 -3.4V3Q-3.4 4.6 -5 4.6H-15.8Q-17.4 4.6 -17.4 3ZM3.4 -3.4Q3.4 -5 5 -5H15.8Q17.4 -5 17.4 -3.4V3Q17.4 4.6 15.8 4.6H5Q3.4 4.6 3.4 3Z', stroke: 'outline', width: 1.9 },
    { d: 'M-3.4 -1.6Q0 -3.4 3.4 -1.6M-17.4 -2.4L-25 -4.4M17.4 -2.4L25 -4.4', stroke: 'outline', width: 1.6 },
    { d: 'M-14.4 2.6L-9.4 -3M7 2.6L12 -3', stroke: 'fxWhite', width: 1.2, opacity: 0.8 },
  ],
  /** A blunt blade, all wrapped in spotted cloth: grip at the origin, blade along +x. */
  spotCleaver: [
    { d: 'M-8 -2.2H2V2.2H-8Z', fill: 'wood', stroke: 'outline', width: 1.3 },
    { d: 'M1.6 -4.6H4.4V4.6H1.6Z', fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: 'M4.4 -4.4H31Q34.4 -4.4 34.4 -1V4.4H4.4Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M9 -4.4L6 4.4M15 -4.4L12 4.4M21 -4.4L18 4.4M27 -4.4L24 4.4M33 -3.6L30.4 4.4', stroke: 'fxGrey', width: 0.9 },
    { d: circle(8.6, -0.6, 1.3) + circle(14.4, 2, 1) + circle(19, -1.8, 1.5) + circle(25, 1.4, 1.1) + circle(29.6, -1.6, 1.2) + circle(11.6, -2.8, 0.7) + circle(22.4, -3, 0.7), fill: 'fxBlack' },
  ],
  /** A thick log lying on the ground, the point it will part at on the origin. */
  logWhole: [
    { d: bark(LOG_L, LOG_R), fill: 'fxBrown', stroke: 'outline', width: O },
    { d: BARK_LINES, stroke: 'wood', width: 1.3 },
    { d: endRings(LOG_R), fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: ringLines(LOG_R), stroke: 'wood', width: 0.9 },
    { d: ellipse(LOG_L, -LOG_H / 2, 4.2, LOG_H / 2), fill: 'fxBrown', stroke: 'outline', width: 1.4 },
  ],
  /** The long part of the log, seven tenths, its fresh face at the origin. */
  logLeft: [
    { d: bark(LOG_L, 0), fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M-23 -11.6H-14M-11 -4.4H-3M-20 -6H-16M-6 -12.6H-2', stroke: 'wood', width: 1.3 },
    { d: ellipse(LOG_L, -LOG_H / 2, 4.2, LOG_H / 2), fill: 'fxBrown', stroke: 'outline', width: 1.4 },
    { d: endRings(0), fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: ringLines(0), stroke: 'woodLight', width: 0.9 },
  ],
  /** The short part, three tenths, its fresh face at the origin. */
  logRight: [
    { d: bark(0, LOG_R), fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M3 -11.8H8M3 -4H7', stroke: 'wood', width: 1.3 },
    { d: endRings(LOG_R), fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: ringLines(LOG_R), stroke: 'wood', width: 0.9 },
    { d: endRings(0), fill: 'paper', stroke: 'outline', width: 1.2, opacity: 0.9 },
  ],
  /** The measuring line laid across the target, one unit = 40 along +x; stretch it with `sx` as it is drawn. */
  ratioRuler: [
    { d: 'M0 0H40', stroke: 'fxBlue', width: 3.6, opacity: 0.75 },
    { d: 'M0 0H40', stroke: 'fxCyan', width: 1.8 },
    { d: 'M0 0H40', stroke: 'fxWhite', width: 0.7 },
  ],
  /** One tenth mark on the line. */
  ratioTick: [
    { d: 'M0 -3V3', stroke: 'fxBlue', width: 2.8, opacity: 0.8 },
    { d: 'M0 -3V3', stroke: 'fxWhite', width: 1.1 },
  ],
  /** The marked point at seven tenths: a lit ring and a guide down through the target. */
  ratioMark: [
    { d: 'M0 3V22', stroke: 'fxGold', width: 1.4, opacity: 0.85 },
    { d: circle(0, 0, 5.6), fill: 'fxGold', opacity: 0.35 },
    { d: circle(0, 0, 4), stroke: 'fxGold', width: 1.8 },
    { d: 'M0 -7.4V-4.6M0 4.6V7.4M-7.4 0H-4.6M4.6 0H7.4', stroke: 'fxGold', width: 1.4 },
    { d: circle(0, 0, 1.6), fill: 'fxWhite', stroke: 'outline', width: 0.6 },
  ],
  /** The bright line of the cut itself, vertical, centred on the origin. */
  cutGlint: [
    { d: 'M0 -14V14', stroke: 'fxGold', width: 4, opacity: 0.5 },
    { d: 'M0 -14V14', stroke: 'fxWhite', width: 1.6 },
    { d: star(4, 7, 1.4, -90), fill: 'fxWhite', stroke: 'fxGold', width: 0.8 },
  ],
  /** A wristwatch on a strap round a hand, its face showing five. */
  wristWatch: [
    { d: 'M-5.4 -2.4H5.4V2.4H-5.4Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: circle(0, 0, 3.8), fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: circle(0, 0, 2.8), fill: 'paper' },
    { d: WATCH_HANDS, stroke: 'outline', width: 0.9 },
  ],
  /** A spotted cloth wound round a fist, its loose end trailing. */
  fistWrap: [
    { d: 'M-3 3C-8 6 -12 6 -14 10L-11 11C-9 8 -6 7 -2 5Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: circle(0, 0, 5.6), fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-5 -2.4Q0 -0.6 5 -2.6M-5.2 1.6Q0 3.6 5.2 1.4', stroke: 'fxGrey', width: 0.9 },
    { d: circle(-2, -3, 1) + circle(2.6, -0.4, 1.2) + circle(-2.4, 2.8, 0.8) + circle(-10.6, 8.6, 0.8), fill: 'fxBlack' },
  ],

  /** A slab of cut stone standing on the ground: foot centred on the origin, 48 wide, 76 tall. */
  p07Slab: [
    { d: 'M-24 0V-72L-21 -76H21L24 -72V0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    // The shadow side and the lit edge.
    { d: 'M14 0V-74L21 -76L24 -72V0Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-21 -76H21L24 -72H-24Z', fill: 'fxWhite', opacity: 0.35 },
    { d: 'M-21 -70V-4', stroke: 'fxWhite', width: 1.4, opacity: 0.45 },
    // Weathering: a few old cracks and pits.
    { d: 'M-14 -60L-10 -55L-12 -49M8 -30L11 -26M-6 -16L-2 -12L-4 -8', stroke: 'outline', width: 1, opacity: 0.45 },
    { d: circle(-8, -40, 1) + circle(4, -62, 0.8) + circle(10, -12, 1.1) + circle(-16, -24, 0.8), fill: 'outline', opacity: 0.4 },
    { d: 'M-24 -3H24V0H-24Z', fill: 'outline', opacity: 0.25 },
  ],
  /** Three chunks of that stone, for when it comes down. */
  p07ChunkA: [
    { d: 'M-9 -2L-6 -8L3 -9L9 -3L7 6L-4 8L-9 4Z', fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: 'M3 -9L9 -3L7 6L2 2Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-6 -6L1 -7', stroke: 'fxWhite', width: 1.1, opacity: 0.55 },
  ],
  p07ChunkB: [
    { d: 'M-7 -5L1 -7L7 -1L5 5L-6 5Z', fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: 'M7 -1L5 5L0 5L2 0Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-5 -3.6L0 -5', stroke: 'fxWhite', width: 1.1, opacity: 0.55 },
  ],
  p07ChunkC: [
    { d: 'M-11 1L-7 -7L6 -6L11 0L8 6L-8 6Z', fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: 'M6 -6L11 0L8 6L3 1Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-7 -5L3 -4.6', stroke: 'fxWhite', width: 1.1, opacity: 0.55 },
    { d: 'M-3 -2L-1 2', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  /** Cracks running out from a struck point at the origin: first short, then right across the stone. */
  p07CrackA: [
    { d: 'M0 0L-6 -4L-9 -3L-14 -9M0 0L4 -7L3 -12M0 0L7 2L12 0M0 0L-2 7L-6 10M0 0L3 8', stroke: 'outline', width: 1.8 },
    { d: circle(0, 0, 4), fill: 'glowCyan' },
  ],
  p07CrackB: [
    { d: 'M0 0L-6 -4L-9 -3L-14 -9L-22 -12L-27 -22L-33 -26M0 0L4 -7L3 -12L8 -22L6 -32L10 -42M0 0L7 2L12 0L14 6M0 0L-2 7L-6 10L-8 18L-16 22L-20 30M0 0L3 8L9 14L10 24L14 32M-14 -9L-20 -2L-30 0L-33 4M8 -22L13 -26M-8 18L-2 26', stroke: 'outline', width: 1.8 },
    { d: 'M0 0L-6 -4L-9 -3L-14 -9M0 0L4 -7L3 -12M0 0L-2 7L-6 10M0 0L3 8L9 14', stroke: 'fxCyan', width: 0.8, opacity: 0.9 },
    { d: circle(0, 0, 5), fill: 'glowCyan' },
  ],
  /** The instant of the strike: a white star of force in a cyan flare. */
  p07Impact: [
    { d: circle(0, 0, 20), fill: 'glowCyan' },
    { d: star(8, 22, 3), fill: 'fxWhite', stroke: 'fxCyan', width: 1 },
    { d: star(4, 9, 2, -45), fill: 'fxWhite' },
  ],
  /** A rolling cloud of stone dust. */
  p07Dust: [
    { d: circle(-6, 1, 9) + circle(5, -2, 8) + circle(1, 4, 7), fill: 'softGrey' },
    { d: circle(-4, -1, 5) + circle(5, 1, 4.6), fill: 'softWhite', opacity: 0.6 },
  ],
  /** The measuring line, one unit = 40 along +x: a white wire in a cyan glow. Stretch it with `sx` as it is drawn. */
  p07Ruler: [
    { d: 'M0 -3.4H40V3.4H0Z', fill: 'softCyan' },
    { d: 'M0 0H40', stroke: 'fxBlue', width: 2.4, opacity: 0.8 },
    { d: 'M0 0H40', stroke: 'fxCyan', width: 1.4 },
    { d: 'M0 0H40', stroke: 'fxWhite', width: 0.6 },
  ],
  /** A tie, spotted like the blade's cloth, worn under its mouth, in body coordinates. */
  p07Tie: [
    { d: 'M-8.6 13.4L-1.6 15.4L-3 19.6ZM8.6 13.4L1.6 15.4L3 19.6Z', fill: 'fxWhite', stroke: 'outline', width: 1.1 },
    { d: 'M-2.4 15.2H2.4L1.8 19H-1.8Z', fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: 'M-1.8 19L1.8 19L3.8 27.6L0 31L-3.8 27.6Z', fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: circle(-0.6, 21.6, 0.8) + circle(1.4, 24.6, 0.7) + circle(-1.6, 26.6, 0.8) + circle(0.8, 28.6, 0.6) + circle(0.4, 16.8, 0.6), fill: 'fxBrown' },
  ],
  /** The tie pulled off, hanging from a hand at the origin. */
  p07TieStrip: [
    { d: 'M-1.6 0Q-4 8 -1 14Q2 20 -1 28L2 31L5 28Q8 20 4 14Q1 8 2 0Z', fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: circle(0.4, 5, 0.8) + circle(1.6, 12, 0.7) + circle(2, 19, 0.8) + circle(2.6, 26, 0.7), fill: 'fxBrown' },
  ],
  /** A fist with the tie wound tight round it, the loose end trailing to -x. Centred on the fist. */
  p07WrapFist: [
    { d: 'M-4 3C-9 5 -13 4 -17 8L-14 10C-11 7 -7 7 -3 6Z', fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: circle(0, 0, 6.4), fill: 'body', stroke: 'outline', width: O },
    { d: 'M-6 -2.6Q0 -0.6 6 -3L6.4 0.4Q0 3 -6.4 0.6ZM-5.4 2.6Q0 4.8 5.4 2.2L4.4 4.6Q0 6.8 -4.4 5Z', fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: circle(-2, -1.2, 0.6) + circle(2.6, -0.6, 0.6) + circle(-1, 3.6, 0.6) + circle(2.4, 4, 0.5) + circle(-12.4, 7, 0.6), fill: 'fxBrown' },
    { d: 'M-3.6 -4.4Q0 -5.6 3.4 -4.6', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],
  /** A wristwatch, its face glowing: both hands straight up and down. Centred on the face. */
  p07Watch: [
    { d: 'M-3.6 -8H3.6V8H-3.6Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: circle(0, 0, 7), fill: 'softCyan' },
    { d: circle(0, 0, 5), fill: 'metal', stroke: 'outline', width: 1.4 },
    { d: circle(0, 0, 3.8), fill: 'paper' },
    { d: 'M0 -3.8V-3M3.8 0H3M0 3.8V3M-3.8 0H-3', stroke: 'outline', width: 0.8 },
    { d: 'M0 0.4V-3.2M0 -0.4V2.6', stroke: 'outline', width: 1 },
    { d: circle(0, 0, 0.6), fill: 'fxRed' },
  ],
  /** The smear of light a blade leaves as it chops down onto +x: drawn at the grip, along the blade. */
  p07Swipe: [
    { d: 'M38 0A38 38 0 0 0 19 -32.9L7 -12.1A14 14 0 0 1 14 0Z', fill: 'softCyan' },
    { d: 'M38 0A38 38 0 0 0 26.9 -26.9', stroke: 'fxWhite', width: 2, opacity: 0.9 },
    { d: 'M30 0A30 30 0 0 0 21.2 -21.2', stroke: 'fxCyan', width: 1.2, opacity: 0.7 },
  ],
  /** A tongue of blue flame rising off an aura. */
  p07Ember: [
    { d: circle(0, 0, 4), fill: 'softCyan' },
    { d: 'M0 -4.4L1.3 0L0 4.4L-1.3 0Z', fill: 'fxWhite', stroke: 'fxCyan', width: 0.7 },
  ],
  /** Power welling up past working hours: blue flames licking upward round it. Flick between A and B. */
  p07AuraA: [
    { d: ellipse(0, -10, 50, 58), fill: 'softBlue' },
    { d: 'M-30 20C-40 0 -36 -20 -30 -34C-28 -24 -24 -20 -22 -22C-24 -36 -16 -50 -8 -60C-8 -48 -4 -44 0 -46C2 -58 8 -66 14 -70C12 -56 16 -48 20 -46C24 -52 26 -58 30 -60C28 -46 34 -36 36 -30C40 -20 40 0 30 20Z', fill: 'glowBlue', stroke: 'fxBlue', width: 1.2, opacity: 0.85 },
    { d: 'M-18 16C-24 0 -20 -14 -14 -24C-12 -16 -8 -14 -6 -16C-6 -30 0 -38 6 -44C6 -34 10 -28 14 -26C20 -30 22 -36 22 -38C24 -26 26 -12 18 16Z', fill: 'softCyan', opacity: 0.8 },
  ],
  p07AuraB: [
    { d: ellipse(0, -10, 52, 56), fill: 'softBlue' },
    { d: 'M-30 20C-40 0 -38 -18 -34 -30C-30 -22 -26 -20 -24 -24C-22 -40 -14 -52 -4 -62C-6 -50 -2 -46 2 -46C6 -58 12 -64 18 -66C14 -54 18 -46 22 -44C26 -48 30 -54 34 -56C30 -44 36 -34 38 -26C40 -14 38 4 30 20Z', fill: 'glowBlue', stroke: 'fxBlue', width: 1.2, opacity: 0.85 },
    { d: 'M-18 16C-22 0 -22 -16 -16 -26C-14 -18 -10 -16 -8 -20C-6 -32 0 -40 8 -42C6 -32 12 -28 16 -26C20 -28 22 -34 24 -36C26 -24 24 -10 18 16Z', fill: 'softCyan', opacity: 0.8 },
  ],

  // ── the spoken command ──────────────────────────────────────────────────
  /** A high dark collar zipped up over its mouth, in body coordinates. */
  collarUp: [
    { d: COLLAR_UP, fill: 'fxBlack', stroke: 'fxGrey', width: O },
    { d: 'M-25.4 11Q0 7.4 25.4 11', stroke: 'fxGrey', width: 1, opacity: 0.7 },
    { d: 'M0 5.4V26.4', stroke: 'metal', width: 1.4 },
    { d: 'M-1.4 6.4H1.4V10.4H-1.4Z', fill: 'metal', stroke: 'outline', width: 0.8 },
  ],
  /** The same collar pulled down under its mouth. */
  collarDown: [
    { d: COLLAR_DOWN, fill: 'fxBlack', stroke: 'fxGrey', width: O },
    { d: 'M-20 20.4Q0 17.4 20 20.4', stroke: 'fxGrey', width: 1, opacity: 0.7 },
    { d: 'M0 15.6V26.6', stroke: 'metal', width: 1.4 },
    { d: 'M-1.4 16.6H1.4V20.6H-1.4Z', fill: 'metal', stroke: 'outline', width: 0.8 },
  ],
  /** The crests at the corners of its mouth, centred on the mouth. */
  speechMarks: [{ d: CREST(-10.6, -1) + CREST(10.6, 1) + circle(-10.6, 0, 0.6) + circle(10.6, 0, 0.6), stroke: 'outline', width: 1.1 }],
  /** A ring of sound round a spoken word. */
  voiceRing: [
    { d: circle(0, 0, 25), fill: 'fxPurple', opacity: 0.2 },
    { d: circle(0, 0, 24), stroke: 'fxPurple', width: 3.4 },
    { d: circle(0, 0, 24), stroke: 'fxWhite', width: 1 },
    { d: star(18, 31, 26.4, -90), stroke: 'fxPurple', width: 1.3, opacity: 0.8 },
  ],
  /** Sound going out to +x. */
  voiceArcs: [
    { d: 'M0 -6Q3.4 0 0 6M5 -9Q10 0 5 9M10 -12Q16.6 0 10 12', stroke: 'fxPurple', width: 3, opacity: 0.55 },
    { d: 'M0 -6Q3.4 0 0 6M5 -9Q10 0 5 9M10 -12Q16.6 0 10 12', stroke: 'fxWhite', width: 1.1 },
  ],
  /** Bands of the same light, holding something still in mid-air. Centre it on what it holds. */
  bindBands: [
    { d: ellipse(0, -6, 22, 34), fill: 'fxPurple', opacity: 0.16 },
    { d: tilted(0, -14, 19, 4.6, -8) + tilted(0, 6, 17, 4.2, 6), stroke: 'fxPurple', width: 3.2 },
    { d: tilted(0, -14, 19, 4.6, -8) + tilted(0, 6, 17, 4.2, 6), stroke: 'fxWhite', width: 1 },
    { d: ellipse(0, -6, 22, 34), stroke: 'fxPurple', width: 1.6, opacity: 0.8 },
  ],
  /** A great round boulder, centred on the origin, radius 30: it rolls. */
  p07Boulder: [
    { d: 'M-29 4C-31 -10 -24 -24 -10 -29C4 -32 20 -27 27 -15C32 -6 31 8 24 18C16 28 0 31 -12 28C-22 25 -28 16 -29 4Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M27 -15C32 -6 31 8 24 18C16 28 0 31 -12 28C-4 24 8 18 14 8C20 -2 22 -10 27 -15Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-22 -10C-18 -20 -10 -25 -2 -26', stroke: 'fxWhite', width: 2.2, opacity: 0.5 },
    { d: 'M-12 -12L-6 -6L-8 2M6 -18L10 -12L16 -12M-16 10L-8 14M8 6L12 14L8 20', stroke: 'outline', width: 1.3, opacity: 0.55 },
    { d: circle(-2, -18, 1.4) + circle(16, 2, 1.2) + circle(-20, 0, 1) + circle(2, 20, 1.3) + circle(-8, 22, 0.9), fill: 'outline', opacity: 0.4 },
    { d: 'M-25 6Q-27 -4 -22 -12', stroke: 'fxWhite', width: 1.2, opacity: 0.35 },
  ],
  /** A wave of command, rolling out to +x: a bright arc in a purple haze. */
  p07Wave: [
    { d: 'M-4 -20Q10 0 -4 20L4 20Q18 0 4 -20Z', fill: 'softPurple' },
    { d: 'M-2 -18Q12 0 -2 18', stroke: 'fxPurple', width: 3.2 },
    { d: 'M-2 -18Q12 0 -2 18', stroke: 'fxWhite', width: 1.1 },
  ],
  /** Rings of the same light binding something still, centred on it (sized for the boulder). */
  p07Bind: [
    { d: circle(0, 0, 44), fill: 'softPurple' },
    { d: tilted(0, -10, 38, 8, -10) + tilted(0, 10, 36, 7.4, 8), stroke: 'fxPurple', width: 4 },
    { d: tilted(0, -10, 38, 8, -10) + tilted(0, 10, 36, 7.4, 8), stroke: 'fxWhite', width: 1.3 },
    { d: tilted(0, 0, 8, 40, 14), stroke: 'fxPurple', width: 3, opacity: 0.8 },
    { d: tilted(0, 0, 8, 40, 14), stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** A glow round the seals at the corners of its mouth, centred on the mouth. */
  p07SealGlow: [{ d: circle(-10.6, 0, 6) + circle(10.6, 0, 6), fill: 'softPurple' }],
  /** A little bottle of throat medicine. */
  throatBottle: [
    { d: 'M-1.8 -9.6H1.8V-7H-1.8Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: 'M-1.6 -7Q-1.6 -5.4 -3.8 -4.4V5.4Q-3.8 6.8 -2.4 6.8H2.4Q3.8 6.8 3.8 5.4V-4.4Q1.6 -5.4 1.6 -7Z', fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: 'M-3.8 -1.4H3.8V3.6H-3.8Z', fill: 'paper', stroke: 'outline', width: 0.8 },
    { d: 'M-2.6 -3.6V4', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
  ],
  /** A rice ball, a strip of seaweed round its foot, a little salmon showing. */
  riceBall: [
    { d: 'M0 -7.6Q2 -7.6 7 1.4Q8.6 5.6 4.6 5.8H-4.6Q-8.6 5.6 -7 1.4Q-2 -7.6 0 -7.6Z', fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: 'M-3.8 0.4H3.8V5.8H-3.8Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.7 },
    { d: circle(0, -3, 1.6), fill: 'fxOrange' },
  ],
  /** A speech bubble, its tail at the lower left. */
  speechBubble: [
    { d: ellipse(0, 0, 17, 9) + 'M-9 6L-15 13L-4 8Z', fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: ellipse(0, 0, 15.6, 7.7), fill: 'paper' },
  ],

  // ── the banked shot ─────────────────────────────────────────────────────
  /** A long rifle with a scope, its grip at the origin, the barrel along +x. */
  longRifle: [
    { d: 'M-16 -2L-2 -3.4L1 3L-3 4.4L-15 4.6Q-18 4.6 -18 2Q-18 -2 -16 -2Z', fill: 'wood', stroke: 'outline', width: 1.3 },
    { d: 'M-2 -3.6H17V1.6H4L1 5H-1Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M16 -2.6H42V-0.2H16Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M40.4 -3.6H43.4V0.8H40.4Z', fill: 'metalShade', stroke: 'outline', width: 0.9 },
    { d: 'M1 -9.4H15V-5.6H1ZM4 -5.6V-3.6M11 -5.6V-3.6', fill: 'fxBlack', stroke: 'outline', width: 1.1 },
    { d: 'M14.6 -9L15.6 -6', stroke: 'fxCyan', width: 1.4 },
    { d: 'M3 -8.4H11', stroke: 'fxGrey', width: 0.8, opacity: 0.8 },
  ],
  /** A little yellow parrot perched on the origin, facing +x, a strap of pouches round its neck. */
  yellowParrot: [
    { d: PARROT_TAIL, fill: 'fxOrange', stroke: 'outline', width: 1.1 },
    { d: PARROT_BODY, fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: PARROT_WING, fill: 'fxOrange', stroke: 'outline', width: 1 },
    { d: 'M5.6 -11.6Q10 -11.4 9.6 -7.6Q8.6 -9 6.4 -8.6Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: 'M-1.8 -4.2Q2.6 -6 6.2 -7.4', stroke: 'fxBrown', width: 1.4 },
    { d: circle(-0.4, -4.4, 1.2) + circle(2.6, -5.6, 1.2), fill: 'fxBrown', stroke: 'outline', width: 0.6 },
    { d: circle(3.4, -11, 1), fill: 'outline' },
    { d: 'M-2 0L-2.4 1.6M1.4 0L1.6 1.6', stroke: 'outline', width: 1.1 },
  ],
  /** The parrot squawking: beak wide, wings up. */
  parrotSquawk: [
    { d: PARROT_TAIL, fill: 'fxOrange', stroke: 'outline', width: 1.1 },
    { d: 'M-4 -8C-12 -12 -15 -20 -12 -24C-9 -18 -5 -15 -1 -12Z', fill: 'fxOrange', stroke: 'outline', width: 1 },
    { d: PARROT_BODY, fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: 'M5.6 -11.6Q10.6 -13 11 -10Q8.6 -10.6 6.6 -10ZM6.4 -8.6Q9.6 -7.4 9.2 -5.4Q7.6 -6.6 6 -7Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: 'M-1.8 -4.2Q2.6 -6 6.2 -7.4', stroke: 'fxBrown', width: 1.4 },
    { d: circle(-0.4, -4.4, 1.2) + circle(2.6, -5.6, 1.2), fill: 'fxBrown', stroke: 'outline', width: 0.6 },
    { d: 'M2.2 -12.2L4.4 -11M2.4 -10L4.4 -11', stroke: 'outline', width: 1 },
    { d: 'M-2 0L-2.4 1.6M1.4 0L1.6 1.6', stroke: 'outline', width: 1.1 },
  ],
  /** A frying pan hanging from a string; the string's top is the origin. */
  fryingPan: [
    { d: 'M0 0V22', stroke: 'outline', width: 0.9, opacity: 0.8 },
    { d: 'M-1.6 21H1.6V31H-1.6Z', fill: 'wood', stroke: 'outline', width: 1.1 },
    { d: circle(0, 40, 9.4), fill: 'metalShade', stroke: 'outline', width: O },
    { d: circle(0, 40, 6.8), fill: 'fxBlack', opacity: 0.4 },
    { d: 'M-5 35.6Q-2 33 2 33.4', stroke: 'fxWhite', width: 1.3, opacity: 0.8 },
  ],
  /** A warning sign on a pole, its foot on the origin. */
  roadSign: [
    { d: 'M-1.4 0V-40H1.4V0Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M0 -61L11 -50L0 -39L-11 -50Z', fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M0 -58.4L8.4 -50L0 -41.6L-8.4 -50Z', stroke: 'outline', width: 1 },
    { d: 'M0 -55V-49.4M0 -46.6V-45.6', stroke: 'outline', width: 2 },
  ],
  /** A brass bell hanging from a bracket; the top of its cord is the origin. */
  hangBell: [
    { d: 'M0 0V12', stroke: 'outline', width: 1.1 },
    { d: circle(0, 25.4, 2), fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: 'M0 12C-5 12 -6.6 16 -6.8 20L-9.4 24.6H9.4L6.8 20C6.6 16 5 12 0 12Z', fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M-3.6 16.4Q-4.4 19 -4.4 21', stroke: 'fxWhite', width: 1.2, opacity: 0.75 },
  ],
  /** A tin can standing on the origin, a red label round it. */
  tinCan: [
    { d: 'M-4.6 0V-11.6H4.6V0Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M-4.6 -8.6H4.6V-3H-4.6Z', fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: ellipse(0, -11.6, 4.6, 1.3), fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: 'M-2.8 -10.4V-1.4', stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
  ],
  /** A dented tin can, knocked flying. */
  tinCanHit: [
    { d: 'M-4.6 0V-11.6H4.6L3 -6.4L4.6 0Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M-4.6 -8.6H3.8L3 -6.4L3.6 -3H-4.6Z', fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: ellipse(0, -11.6, 4.6, 1.3), fill: 'metalShade', stroke: 'outline', width: 1 },
    { d: circle(3.4, -6.4, 1.2), fill: 'fxBlack' },
  ],
  /** A wooden post for the can, its foot on the origin, its top at y = -22. */
  canPost: [
    { d: 'M-3.4 0V-22H3.4V0Z', fill: 'wood', stroke: 'outline', width: 1.3 },
    { d: 'M-1 -18V-6M1.6 -14V-3', stroke: 'woodLight', width: 0.9 },
  ],
  /** One dot of a shot's dotted path. */
  trailDot: [{ d: circle(0, 0, 1.6), fill: 'fxOrange', stroke: 'outline', width: 0.7 }],

  /** A long scoped rifle: the hand on the grip at the origin, the barrel out along +x to x = 50. */
  p07Rifle: [
    // Stock, with its lower half in shadow and a cheek rest.
    { d: 'M-23 -1.6L-3 -4L0 3.8L-5 5.4L-20 7.4Q-24 7.4 -24 3.4Q-24 -1.4 -23 -1.6Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-23.6 3.2L-1.2 1.6L0 3.8L-5 5.4L-20 7.4Q-23.6 7.4 -23.6 3.2Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-20 -0.6L-6 -2.4', stroke: 'woodLight', width: 1.2, opacity: 0.8 },
    // Receiver, trigger guard, bolt.
    { d: 'M-4 -4.4H19V1.6H7L4 6.4H0L-1.6 1.6Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M1.6 1.8Q1.6 5.6 5.4 5.6', stroke: 'outline', width: 1.2 },
    { d: circle(9.4, 3.2, 1.7), fill: 'metal', stroke: 'outline', width: 1 },
    // The long barrel and its muzzle brake.
    { d: 'M19 -3.2H46V-0.2H19Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M45 -4.4H51V1H45Z', fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: 'M21 -2.4H43', stroke: 'fxWhite', width: 0.7, opacity: 0.55 },
    // A folded bipod under the barrel.
    { d: 'M30 -0.2L41 2.4M32 -0.2L43 1.2', stroke: 'outline', width: 1.3 },
    // The scope: a long tube with bells at each end, on two mounts.
    { d: 'M3.6 -6.4V-4.4M14 -6.4V-4.4', stroke: 'outline', width: 1.8 },
    { d: 'M-1.4 -12.6Q-1.4 -14 0 -14H3L5 -12H12.6L14.6 -14H18Q19.4 -14 19.4 -12.6V-7.8Q19.4 -6.4 18 -6.4H14.6L12.6 -8.2H5L3 -6.4H0Q-1.4 -6.4 -1.4 -7.8Z', fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: 'M1 -12.2H17', stroke: 'fxGrey', width: 1, opacity: 0.9 },
    { d: 'M18.4 -12.8L18.4 -7.6', stroke: 'fxCyan', width: 1.6 },
  ],
  /** The parrot leaning forward, one wing flung out to +x: there, behind that wall. */
  p07ParrotPoint: [
    { d: PARROT_TAIL, fill: 'fxOrange', stroke: 'outline', width: 1.1 },
    { d: PARROT_BODY, fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: 'M-3 -8.4C3 -12 11 -13 17 -11.4C14 -9.6 15 -8.4 12.4 -7.4C9 -6.4 4 -5 -1.6 -4.6Z', fill: 'fxOrange', stroke: 'outline', width: 1.1 },
    { d: 'M5 -10.4L12 -10.8M5.4 -8.4L11 -8.6', stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: 'M5.6 -11.6Q11.4 -12.6 10.6 -8.4Q8.6 -9.4 6.4 -8.6Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: 'M-1.8 -4.2Q2.6 -6 6.2 -7.4', stroke: 'fxBrown', width: 1.4 },
    { d: circle(-0.4, -4.4, 1.2) + circle(2.6, -5.6, 1.2), fill: 'fxBrown', stroke: 'outline', width: 0.6 },
    { d: circle(3.4, -11, 1.3), fill: 'outline' },
    { d: circle(3.8, -11.4, 0.45), fill: 'fxWhite' },
    { d: 'M-2 0L-2.4 1.6M1.4 0L1.6 1.6', stroke: 'outline', width: 1.1 },
  ],
  /** The corner of a shop building, its face on x = 0, its foot on the origin, running off to +x and up. A sign plate juts from its face at y = -90; a lamp hangs on a bracket at (-40, -114). */
  p07Facade: [
    { d: 'M0 0V-260H70V0Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M0 0V-260H7V0Z', fill: 'outline', opacity: 0.25 },
    { d: 'M14 -112H34V-86H14ZM44 -112H64V-86H44ZM14 -206H34V-180H14ZM44 -206H64V-180H44Z', fill: 'fxBlack', stroke: 'outline', width: 1.2, opacity: 0.75 },
    { d: 'M16 -110L24 -88M46 -110L54 -88M16 -204L24 -182M46 -204L54 -182', stroke: 'fxWhite', width: 1.2, opacity: 0.35 },
    // The shop's shutter, pulled down.
    { d: 'M10 0V-48H70V0Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M10 -40H70M10 -32H70M10 -24H70M10 -16H70M10 -8H70', stroke: 'metalShade', width: 1 },
    { d: 'M6 -52H70V-60H6Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    // A steel sign plate bolted to the face: the first thing the shot rings off.
    { d: 'M-5 -124H3V-96H-5Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M-3.4 -120V-100', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: circle(-1, -121, 0.9) + circle(-1, -99, 0.9), fill: 'outline' },
    // A lamp on a long bracket, hanging out over the street.
    { d: 'M0 -156H-40V-150', stroke: 'outline', width: 3.6 },
    { d: 'M0 -156H-40V-150', stroke: 'metal', width: 1.6 },
    { d: 'M-52 -140L-46 -150H-34L-28 -140Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-48 -142L-44 -148', stroke: 'fxWhite', width: 1.1, opacity: 0.7 },
    { d: circle(-40, -138, 3.4), fill: 'glowGold' },
  ],
  /** A stretch of street: pavement from x = -100 to 320, its surface on y = 0. */
  p07Street: [
    { d: ellipse(100, -1.6, 230, 4.2), fill: 'softGrey', opacity: 0.9 },
    { d: 'M-40 -0.4H240V0.6H-40Z', fill: 'metalShade', opacity: 0.55 },
    { d: 'M-90 -0.4H-40V0.6H-90ZM240 -0.4H290V0.6H240Z', fill: 'metalShade', opacity: 0.25 },
    { d: 'M-10 -3V0M40 -3V0M90 -3V0M140 -3V0M190 -3V0', stroke: 'outline', width: 1, opacity: 0.3 },
    { d: 'M-60 -3V0M240 -3V0', stroke: 'outline', width: 1, opacity: 0.12 },
  ],
  /** A breeze-block wall, cover for whatever is behind it: foot centred on the origin, 22 wide, 42 tall. */
  p07BlockWall: [
    { d: 'M-11 0V-42H11V0Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M5 0V-42H11V0Z', fill: 'outline', opacity: 0.18 },
    { d: 'M-11 -32H11M-11 -21H11M-11 -10.5H11M0 -42V-32M-5.5 -32V-21M5.5 -32V-21M0 -21V-10.5M-5.5 -10.5V0M5.5 -10.5V0', stroke: 'metalShade', width: 1.1 },
    { d: 'M-13 -42H13V-46H-13Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M-9 -40.4H3', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /** A wooden crate, its foot on the origin, its lid at y = -22. */
  p07Crate: [
    { d: 'M-13 0V-22H13V0Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-13 -11H13M-13 -22L13 0', stroke: 'outline', width: 1.2, opacity: 0.55 },
    { d: 'M-11 -20H11', stroke: 'woodLight', width: 1.2, opacity: 0.8 },
    { d: 'M7 0V-22H13V0Z', fill: 'outline', opacity: 0.2 },
  ],
  /** The shot itself: a white-hot slug in a gold glow. */
  p07Slug: [
    { d: circle(0, 0, 6), fill: 'glowGold' },
    { d: circle(0, 0, 1.8), fill: 'fxWhite' },
  ],
  /** A piece of the shot's dotted path, 24 long along +x. */
  p07PathDash: [
    { d: 'M1 0H7M13 0H19', stroke: 'outline', width: 3.6, opacity: 0.3 },
    { d: 'M1 0H7M13 0H19', stroke: 'fxOrange', width: 2.8, opacity: 0.7 },
    { d: 'M1 0H7M13 0H19', stroke: 'fxGold', width: 1.4 },
  ],
  /** The ping where the shot rings off steel: a white star in a gold flare. */
  p07Ping: [
    { d: circle(0, 0, 12), fill: 'glowGold' },
    { d: star(4, 13, 1.8), fill: 'fxWhite', stroke: 'fxOrange', width: 0.8 },
    { d: star(4, 6, 1.2, -45), fill: 'fxWhite' },
  ],
  /** A hard spark of hot metal. */
  p07Spark: [
    { d: star(4, 4.4, 0.9), fill: 'fxGold', stroke: 'fxOrange', width: 0.5 },
    { d: circle(0, 0, 0.9), fill: 'fxWhite' },
  ],
  /** A muzzle flash, blowing out to +x. */
  p07Muzzle: [
    { d: ellipse(10, 0, 16, 8), fill: 'softOrange' },
    { d: 'M0 -3L10 -9L8 -2.4L22 0L8 2.4L10 9L0 3Z', fill: 'fxGold', stroke: 'fxOrange', width: 1 },
    { d: ellipse(5, 0, 7, 3.4), fill: 'glowGold' },
    { d: ellipse(3, 0, 3, 1.6), fill: 'fxWhite' },
  ],
  /** A chip knocked out of the pavement where the shot bounced. */
  p07Scorch: [
    { d: ellipse(0, 0, 7, 1.8), fill: 'fxBlack', opacity: 0.55 },
    { d: 'M-3 -0.6L0 0.4L3.4 -0.4', stroke: 'fxGrey', width: 0.9 },
  ],

  // ── the sparkling strongman ─────────────────────────────────────────────
  /** A white shirt over its lower half, buttoned, in body coordinates. */
  uniformShirt: [
    { d: SHIRT, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: SHIRT_LINES, stroke: 'fxGrey', width: 1.1 },
    { d: circle(0, 12, 1.3) + circle(0, 17.6, 1.3) + circle(0, 23, 1.3), fill: 'fxBlue', stroke: 'outline', width: 0.6 },
  ],
  /** Shreds of shirt flying off. */
  shirtShredA: [{ d: 'M-5 -3L2 -4.6L5.4 -1L3 2L4.6 4.6L-2.4 3.6L-4 1Z', fill: 'fxWhite', stroke: 'outline', width: 1.1 }],
  shirtShredB: [{ d: 'M-4.4 -1.6L-1 -4.4L4 -3L2.4 0L5 3.4L-3 4L-1.4 1Z', fill: 'fxWhite', stroke: 'outline', width: 1.1 }],
  /** One curl of hair standing on the top of its head; the origin is where it springs from. */
  heroCurl: [
    { d: 'M-2.4 0.6C-5 -6 -3 -12.6 3 -13.4C8 -14 9.6 -8.4 6 -6.4C3.4 -5 1 -7.2 2.2 -9.4C1 -8.6 0.4 -6.4 2 -4.6C1.4 -2.4 0.6 -0.4 2.4 0.6Z', fill: 'fxGold', stroke: 'outline', width: 1.3 },
    { d: 'M-1 -6Q-1 -10 2.4 -11.4', stroke: 'fxWhite', width: 0.9, opacity: 0.7 },
  ],
  /** A fine moustache, its ends curled up, centred under the nose. */
  fineMoustache: [
    {
      d: 'M0 -1.6C-3 -3 -7.6 -2.6 -11.4 0C-13.4 1.4 -15.2 0.4 -15 -1.6C-16.6 0.4 -15.4 4 -11.4 3.6C-7 3.2 -3 1.6 0 1C3 1.6 7 3.2 11.4 3.6C15.4 4 16.6 0.4 15 -1.6C15.2 0.4 13.4 1.4 11.4 0C7.6 -2.6 3 -3 0 -1.6Z',
      fill: 'fxGold',
      stroke: 'outline',
      width: 1.3,
    },
    { d: 'M-3 -0.4Q-7 -1.2 -10 0.6M3 -0.4Q7 -1.2 10 0.6', stroke: 'fxBrown', width: 0.8, opacity: 0.7 },
  ],
  /** A huge arm flexed overhead, shoulder at the origin; mirror it for the other side. Drawn behind the body. */
  flexArmUp: [
    { d: ARM_UP, fill: 'body' },
    { d: 'M2 4Q16 -4 26 -2Q36 0 39 -8L41 -4C41 8 29 12 18 9L0 9Z', fill: 'shade', opacity: 0.7 },
    { d: ARM_UP_EDGE, stroke: 'outline', width: O },
    { d: ARM_UP_LINES, stroke: 'shade', width: 1.5 },
    { d: tilted(12, -20, 6.4, 2.6, -24), fill: 'paper', opacity: 0.5 },
    { d: circle(31.4, -37.4, 8), fill: 'body', stroke: 'outline', width: O },
    { d: 'M26 -40.4H35M25.4 -36.4H34.6M26 -32.6H33.6', stroke: 'shade', width: 1.2 },
    { d: tilted(28.6, -41, 2.4, 1.2, -20), fill: 'paper', opacity: 0.5 },
  ],
  /** One arm curled down in front, fist at the middle: mirror it for the other. In body coordinates. */
  crabArm: [
    { d: CRAB, fill: 'shade' },
    { d: CRAB_EDGE, stroke: 'outline', width: O },
    { d: CRAB_LINES, stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: circle(6, 21.6, 6.6), fill: 'body', stroke: 'outline', width: O },
    { d: 'M2.6 19.4H9.4M2.6 23H9.4', stroke: 'shade', width: 1.2 },
    { d: tilted(30, -5, 5, 2.2, 30), fill: 'paper', opacity: 0.4 },
  ],
  /** The near arm folded across its front, the fist gripped by the other hand. In body coordinates. */
  sideChestArms: [
    { d: SIDE, fill: 'shade' },
    { d: SIDE_EDGE, stroke: 'outline', width: O },
    { d: SIDE_LINES, stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: circle(23.4, 12, 6.4), fill: 'body', stroke: 'outline', width: O },
    { d: circle(29.6, 7.4, 5.4), fill: 'body', stroke: 'outline', width: O },
    { d: tilted(-20, -1, 3.8, 2, 70), fill: 'paper', opacity: 0.45 },
  ],
  /** A sparkle: a crisp white four-point star with a pink edge in a pink glow. */
  p07Sparkle: [
    { d: circle(0, 0, 9), fill: 'softPink' },
    { d: star(4, 9, 1.6), fill: 'fxWhite', stroke: 'fxPink', width: 1 },
    { d: star(4, 4, 1, -45), fill: 'fxWhite', stroke: 'fxPink', width: 0.6 },
  ],
  /** A smaller glint of the same. */
  p07Glitter: [
    { d: circle(0, 0, 5), fill: 'glowPink' },
    { d: 'M0 -4.6L1.2 0L0 4.6L-1.2 0Z', fill: 'fxWhite', stroke: 'fxPink', width: 0.6 },
  ],
  /** A rosy blaze behind a pose: a soft pink glow with long rays. */
  p07PinkHalo: [
    { d: circle(0, 0, 70), fill: 'softPink' },
    { d: sunburst(16, 26, 78), fill: 'softPink', opacity: 0.8 },
    { d: circle(0, 0, 36), fill: 'glowPink', opacity: 0.5 },
    { d: circle(-50, -30, 3.4) + circle(52, -20, 2.6) + circle(-42, 28, 2.2) + circle(46, 30, 3.6) + circle(-10, -58, 2.6) + circle(22, -54, 2), stroke: 'fxPink', width: 1.2, opacity: 0.9 },
  ],
  /** A shirt button, popped off. */
  p07Button: [
    { d: circle(0, 0, 2.6), fill: 'fxWhite', stroke: 'outline', width: 0.9 },
    { d: circle(-0.8, 0, 0.5) + circle(0.8, 0, 0.5), fill: 'outline' },
  ],
  /** A pink twinkle. */
  pinkTwinkle: [
    { d: star(4, 7, 1.4), fill: 'fxPink', stroke: 'fxWhite', width: 0.7 },
    { d: star(4, 3.4, 0.8, -45), fill: 'fxWhite' },
  ],
  /** A little pink star. */
  pinkStar: [{ d: star(5, 5, 2.2), fill: 'fxPink', stroke: 'fxWhite', width: 0.8 }],
  /** A soft pink glow of rays and bubbles behind a pose. */
  sparkleHalo: [
    { d: sunburst(18, 18, 62), fill: 'fxPink', opacity: 0.3 },
    { d: circle(0, 0, 40), fill: 'fxPink', opacity: 0.16 },
    { d: circle(-44, -26, 4) + circle(46, -18, 3) + circle(-38, 22, 2.6) + circle(40, 26, 4.4) + circle(-8, -50, 3) + circle(18, -46, 2.2), stroke: 'fxPink', width: 1.2, opacity: 0.8 },
  ],
  /** A stream of manly tears gushing from an eye and arcing out to +x. Flick between A and B. */
  tearRiverA: [
    { d: TEAR_A, stroke: 'outline', width: 6.4, opacity: 0.5 },
    { d: TEAR_A, stroke: 'drop', width: 5 },
    { d: TEAR_A, stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
  ],
  tearRiverB: [
    { d: TEAR_B, stroke: 'outline', width: 6.4, opacity: 0.5 },
    { d: TEAR_B, stroke: 'drop', width: 5 },
    { d: TEAR_B, stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_07: Record<keyof typeof sprites, readonly Shape[]> = sprites;
