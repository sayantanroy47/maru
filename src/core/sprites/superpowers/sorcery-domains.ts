/**
 * Sprite pack for the superpowers in ../../superpowers/sorcery-domains.ts.
 *
 * Every name here starts with `p32`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { circle, ellipse, O, r2, spritePack, star } from '../../shape-kit';
import type { Shape } from '../../shapes';

/** Mirror a path left to right (every x negated). Only for paths of absolute M/L/H/V/Q/C/Z commands. */
function mirror(d: string): string {
  return d.replace(/([MLQCHV])([^MLQCHVZ]*)/g, (_all, cmd: string, args: string) => {
    if (cmd === 'V') return cmd + args;
    const nums = args.trim().split(/[ ,]+/).filter(Boolean).map(Number);
    if (cmd === 'H') return `H${r2(-(nums[0] ?? 0))}`;
    const out: string[] = [];
    for (let i = 0; i < nums.length; i += 2) out.push(`${r2(-(nums[i] ?? 0))} ${r2(nums[i + 1] ?? 0)}`);
    return cmd + out.join(' ');
  });
}

/** Both: the path and its mirror image. */
const both = (d: string): string => d + mirror(d);

/** Eight spokes from `inner` out to `outer`, turned a sixteenth so none stands straight up. */
function spokes(inner: number, outer: number): string {
  let d = '';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    d += `M${r2(Math.cos(a) * inner)} ${r2(Math.sin(a) * inner)}L${r2(Math.cos(a) * outer)} ${r2(Math.sin(a) * outer)}`;
  }
  return d;
}

/** A knob at the end of each of the eight spokes. */
function knobs(at: number, size: number): string {
  let d = '';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    d += circle(r2(Math.cos(a) * at), r2(Math.sin(a) * at), size);
  }
  return d;
}

/** An arc of a circle of radius `r` from angle `a0` to `a1` (degrees, clockwise from +x). */
function arc(r: number, a0: number, a1: number): string {
  const x0 = r2(Math.cos((a0 * Math.PI) / 180) * r);
  const y0 = r2(Math.sin((a0 * Math.PI) / 180) * r);
  const x1 = r2(Math.cos((a1 * Math.PI) / 180) * r);
  const y1 = r2(Math.sin((a1 * Math.PI) / 180) * r);
  return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

// ── the wheel that turns once for every blow ────────────────────────────────

const GIANT_TORSO = 'M-74 0Q-80 -50 -66 -84Q-52 -108 -24 -114H24Q52 -108 66 -84Q80 -50 74 0Z';
const GIANT_HEAD = 'M-15 -126Q-17 -148 -8 -156Q0 -160 8 -156Q17 -148 15 -126Q8 -120 0 -120Q-8 -120 -15 -126Z';
/** The great wings round its head: a big upper pair swept up and out, a smaller lower pair. */
const GIANT_WING = 'M-12 -150Q-30 -168 -58 -206Q-54 -186 -44 -174Q-60 -180 -78 -196Q-70 -172 -48 -160Q-62 -162 -80 -170Q-64 -146 -14 -140Z';
const GIANT_WING_LOW = 'M-14 -134Q-40 -140 -72 -132Q-56 -124 -44 -124Q-58 -116 -68 -102Q-40 -110 -16 -126Z';
const FIST = 'M-14 -13Q-4 -17 9 -15Q19 -13 19 0Q19 13 9 15Q-4 17 -14 13Z';
/** A boxing glove punching left: the padded mitt, then the thumb tucked along its underside. */
const GLOVE = 'M3 -10Q-6 -15 -16 -13Q-26 -10 -26 0Q-26 10 -16 12Q-6 14 3 9Z';
const GLOVE_THUMB = 'M-1 2Q-10 0 -15 5Q-12 11 -1 9Z';

// ── the gambler's jackpot ───────────────────────────────────────────────────

/** A row of bulbs along a shallow arch, every other one (from `start`) lit. */
function bulbs(count: number, half: number, sag: number, start: number, r: number): string {
  let d = '';
  for (let i = start; i < count; i += 2) {
    const u = i / (count - 1) - 0.5;
    d += circle(r2(u * 2 * half), r2(-sag * (1 - 4 * u * u)), r);
  }
  return d;
}

const SEVEN = 'M-5.6 -7.4H6L0.6 7.6H-3.6L1 -3.6H-5.6Z';
const CABINET = 'M-17 0V-58Q-17 -64 -11 -64H11Q17 -64 17 -58V0Z';

// ── the giant spirit called up through a ring ───────────────────────────────

const SPIRIT_TORSO = 'M-52 -38Q-62 -80 -46 -100Q-26 -114 0 -112Q26 -114 46 -100Q62 -80 52 -38Q42 -10 20 2H-20Q-42 -10 -52 -38Z';
const SPIRIT_HEAD = 'M-30 -126Q-32 -150 -14 -156Q0 -160 14 -156Q32 -150 30 -126Q28 -106 0 -102Q-28 -106 -30 -126Z';
const SPIRIT_HAIR =
  'M-26 -142Q-48 -152 -62 -128Q-52 -134 -48 -126Q-64 -120 -70 -94Q-56 -108 -46 -106Q-56 -96 -56 -76Q-44 -96 -32 -112Z' +
  'M-14 -152Q-14 -172 -32 -182Q-8 -178 -2 -158Z';
const SPIRIT_GRIN = 'M-25 -124Q0 -100 25 -124Q0 -114 -25 -124Z';
const SPIRIT_TEETH = 'M-21 -121L-19 -113L-16.6 -119L-14 -110L-11 -117L-8 -108L-5 -115L-2 -107L1 -115L4 -107L7 -115L10 -108L13 -117L16 -110L18.6 -118L21 -121Z';
const SPIRIT_ARM = 'M0 -11Q34 -16 62 -8L76 -6V6L62 8Q34 16 0 11Z';
const SPIRIT_CLAWS = 'M82 -6Q94 -12 102 -10M84 -2Q98 -4 106 0M84 2Q98 6 104 10M82 6Q92 14 98 18';
const SPIRIT_TIPS = 'M101 -12L106 -10L102 -8ZM105 -2L110 0.4L105 2ZM103 8L108 11.6L102 11.6ZM97 16L101 21L95.6 19.4Z';
const CURL = 'M-2 -8Q14 -16 20 -4M0 -3Q16 -6 21 4M0 2Q15 4 18 12M-2 7Q8 13 12 17';

// ── the blindfold lifted ────────────────────────────────────────────────────

const BAND = 'M-26.2 -9.6Q0 -13 26.2 -9.6L26.4 4.4Q0 1.4 -26.4 4.4Z';
const BAND_UP = 'M-23 -25Q0 -29 23 -25L24.6 -16Q0 -19.6 -24.6 -16Z';
const HAIR_UP =
  'M-24 -10Q-28 -22 -22 -30L-36 -38Q-26 -38 -20 -36L-30 -52Q-18 -46 -12 -40L-16 -60Q-6 -50 -2 -42L2 -62Q8 -50 8 -42L18 -58Q20 -46 16 -38L30 -48Q28 -36 22 -30Q28 -22 24 -10Q12 -20 0 -20Q-12 -20 -24 -10Z';
const HAIR_DOWN =
  'M-26 -4Q-30 -26 -14 -32Q0 -38 14 -32Q30 -26 26 -4Q24 -12 19 -12Q20 -18 14 -15Q12 -22 6 -16Q4 -10 1 -6Q-2 -14 -6 -17Q-10 -22 -13 -14Q-18 -18 -19 -11Q-24 -13 -26 -4Z';
/** Lashes standing up off the top of one eye and flaring out to the right. */
const LASH = 'M-2.6 -13Q-2 -16.4 -3.6 -18.8M0.8 -13.2Q2 -16.8 1.4 -19.6M4 -12.4Q6.4 -15.4 7.4 -18M6.4 -10.8Q9.6 -12.4 11.4 -14.6';
const V_FINGERS = 'M-1.8 -2L-4.4 -12.4M1.8 -2L4.6 -12.4';

// ── the needle of crimson light ─────────────────────────────────────────────

const TUFT = 'M-20 -18Q-26 -30 -20 -36L-28 -40Q-20 -42 -16 -38L-18 -48Q-10 -42 -8 -34Q-4 -40 -2 -44Q2 -34 -4 -24Q-12 -20 -20 -18Z';
const HAIR_CAP = 'M-25 -8Q-26 -26 -12 -30Q0 -34 12 -30Q26 -26 25 -8Q20 -18 10 -20Q0 -18 -10 -20Q-20 -18 -25 -8Z';

// ── the shrine that opens with no walls ─────────────────────────────────────

/** A cube, seen from a little above, centred on the origin, 14 wide. */
const CUBE = 'M0 -7L7 -3.5L7 1.5L0 5L-7 1.5L-7 -3.5Z';
const CUBE_TOP = 'M0 -7L7 -3.5L0 0L-7 -3.5Z';
const CUBE_RIGHT = 'M0 0L7 -3.5L7 1.5L0 5Z';
const CUBE_EDGES = 'M-7 -3.5L0 0L7 -3.5M0 0V5';

const SHRINE_MOUND =
  'M-84 0L-76 -9L-68 -5L-60 -17L-50 -11L-42 -21L-30 -15L-20 -24L-8 -18L0 -26L8 -18L20 -24L30 -15L42 -21L50 -11L60 -17L68 -5L76 -9L84 0Z';
const SHRINE_WALL = 'M-46 -22H46V-70H-46Z';
const SHRINE_ROOF =
  'M-74 -66Q-54 -66 -44 -74H44Q54 -66 74 -66L82 -76Q62 -74 50 -84H-50Q-62 -74 -82 -76Z';
const SHRINE_UPPER = 'M-32 -84H32V-90H-32Z';
const SHRINE_TOP =
  'M-52 -88Q-38 -88 -30 -96H30Q38 -88 52 -88L58 -97Q44 -97 34 -106H-34Q-44 -97 -58 -97Z';
const SHRINE_MAW = 'M-28 -28Q0 -18 28 -28Q33 -46 28 -62Q0 -72 -28 -62Q-33 -46 -28 -28Z';
const MAW_TEETH_TOP = 'M-25 -59L-21 -50L-17 -61L-13 -50L-8.6 -62L-4.3 -49L0 -63L4.3 -49L8.6 -62L13 -50L17 -61L21 -50L25 -59Q0 -67 -25 -59Z';
const MAW_TEETH_LOW = 'M-25 -30L-20 -38L-16 -28L-11 -39L-6 -26L-2 -40L2 -40L6 -26L11 -39L16 -28L20 -38L25 -30Q0 -21 -25 -30Z';
const HORN = 'M-54 -100C-70 -108 -74 -126 -64 -142C-63 -128 -56 -116 -44 -106Z';
const MOUND_HORN = 'M-64 -12C-72 -18 -72 -28 -66 -36C-66 -28 -62 -20 -56 -15Z';

const SLASH_FINE = 'M-30 0Q0 -1.3 30 0Q0 1.3 -30 0Z';
const SLASH_BIG = 'M-64 10Q0 -26 64 10Q0 -15 -64 10Z';

/** Two hands pressed together into a little shrine: two fingers straight up into a spire, the others curled into arches either side. */
const SEAL_PALM = 'M0 12H-9Q-13 12 -13 8V2Q-13 -1 -10 -1H0Z';
const SEAL_SPIRE = 'M-3.4 0V-12Q-3.4 -15 -1.7 -15Q0 -15 0 -12.6Q0 -15 1.7 -15Q3.4 -15 3.4 -12V0Z';
const SEAL_ARCH = 'M-3 -3Q-3.6 -11 -8.4 -11Q-13.4 -10.4 -12 -1';

const sprites = {
  // ── the shrine that opens with no walls ───────────────────────────────────
  /** The seal: two hands pressed together, the middle fingers straight up into a spire, the rest curled into arches. */
  p32ShrineSeal: [
    { d: both(SEAL_ARCH), stroke: 'outline', width: 5.4 },
    { d: both(SEAL_ARCH), stroke: 'body', width: 3 },
    { d: both(SEAL_PALM), fill: 'body', stroke: 'outline', width: 1.5 },
    { d: SEAL_SPIRE, fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M0 -12.6V11', stroke: 'outline', width: 0.9, opacity: 0.8 },
    { d: both('M-11 3Q-7 2 -3 3M-11 7Q-7 6 -3 7'), stroke: 'outline', width: 0.9, opacity: 0.55 },
    { d: both('M-5 12Q-3.4 8.6 -0.8 9.6'), stroke: 'outline', width: 1.1 },
    { d: 'M-2.2 -12.6V-4M-11 1V6', stroke: 'paper', width: 0.9, opacity: 0.5 },
  ],
  /** A dark red glow round the seal while the domain opens. */
  p32SealGlow: [
    { d: circle(0, 0, 22), fill: 'softRed', opacity: 0.8 },
    { d: circle(0, 0, 9), fill: 'glowRed', opacity: 0.7 },
  ],
  /** The marks under one eye: two short black lines on the cheek, and a slit that is still shut. */
  p32UnderShut: [
    { d: 'M-4.4 0Q0 1.4 4.4 0', stroke: 'outline', width: 1.5 },
    { d: 'M-5 4.2L4 3.4M-4 7L3.4 6.4', stroke: 'outline', width: 1.3, opacity: 0.8 },
  ],
  /** The same, the slit opened: a small red eye with a dark pupil. */
  p32UnderOpen: [
    { d: 'M-4.6 0Q0 -3.4 4.6 0Q0 2.4 -4.6 0Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: ellipse(0.4, -0.3, 0.8, 1.3), fill: 'outline' },
    { d: 'M-5 4.2L4 3.4M-4 7L3.4 6.4', stroke: 'outline', width: 1.3, opacity: 0.8 },
  ],
  /** The domain's sky: a dark red wash, darkest overhead, glowing red at the horizon. Soft at every edge. */
  p32RedSky: [
    { d: ellipse(0, -90, 270, 190), fill: 'softRed', opacity: 0.32 },
    { d: ellipse(0, -50, 250, 140), fill: 'softRed', opacity: 0.45 },
    { d: ellipse(0, 4, 280, 50), fill: 'softRed', opacity: 0.6 },
    { d: ellipse(0, -60, 180, 110), fill: 'softPurple', opacity: 0.18 },
  ],
  /** The flooded ground: a flat sheet of dark water on the ground line, the red sky in it. Its base is the origin. */
  p32Flood: [
    { d: 'M-260 0Q0 -30 260 0Z', fill: 'softBlack', opacity: 0.45 },
    { d: 'M-200 0Q0 -16 200 0Z', fill: 'softRed', opacity: 0.55 },
    { d: 'M-170 -3H-120M-80 -6H-36M-14 -2.4H30M60 -5.4H104M136 -2.6H180M-150 -8H-128M110 -9H130', stroke: 'fxRed', width: 0.8, opacity: 0.55 },
    { d: 'M-96 -4H-70M44 -3H70M-20 -8.4H-4', stroke: 'fxWhite', width: 0.6, opacity: 0.35 },
  ],
  /** A ripple running out across the water from its feet. Grow it and fade it. */
  p32Ripple: [
    { d: ellipse(0, 0, 40, 4), stroke: 'fxRed', width: 1.2, opacity: 0.8 },
    { d: ellipse(0, 0, 34, 3.2), stroke: 'fxWhite', width: 0.6, opacity: 0.4 },
  ],
  /** Red light pouring out from behind the shrine. */
  p32ShrineGlow: [
    { d: ellipse(0, -66, 110, 90), fill: 'softRed', opacity: 0.85 },
    { d: ellipse(0, -46, 40, 26), fill: 'glowRed', opacity: 0.5 },
  ],
  /**
   * The shrine: a dark temple on a heap of jagged stone, two roofs with upturned
   * eaves, great pale horns, and a gaping maw full of teeth where its doors
   * should be, red inside. Its base is the origin; about 170 wide and 140 tall.
   */
  p32Shrine: [
    { d: SHRINE_MOUND, fill: 'fxBlack', stroke: 'fxRed', width: 1.3 },
    { d: both(MOUND_HORN), fill: 'paper', stroke: 'outline', width: 1.2, opacity: 0.85 },
    { d: SHRINE_WALL, fill: 'fxBlack', stroke: 'fxRed', width: 1.1 },
    { d: 'M-40 -22V-70M40 -22V-70', stroke: 'fxRed', width: 1.3, opacity: 0.5 },
    { d: SHRINE_MAW, fill: 'fxRed', stroke: 'outline', width: 1.6 },
    { d: ellipse(0, -44, 20, 9), fill: 'fxBlack', opacity: 0.7 },
    { d: MAW_TEETH_TOP + MAW_TEETH_LOW, fill: 'paper', stroke: 'outline', width: 0.9 },
    { d: SHRINE_ROOF, fill: 'fxBlack', stroke: 'fxRed', width: 1.4 },
    { d: 'M-60 -76H60M-50 -80H50', stroke: 'fxRed', width: 0.8, opacity: 0.45 },
    { d: SHRINE_UPPER, fill: 'fxBlack', stroke: 'fxRed', width: 1 },
    { d: SHRINE_TOP, fill: 'fxBlack', stroke: 'fxRed', width: 1.4 },
    { d: both(HORN), fill: 'paper', stroke: 'outline', width: 1.4, opacity: 0.9 },
    { d: both('M-60 -112C-62 -120 -61 -128 -58 -134'), stroke: 'outline', width: 1, opacity: 0.45 },
    { d: 'M0 -106L-4 -116L0 -132L4 -116Z', fill: 'fxBlack', stroke: 'fxRed', width: 1.2 },
    { d: 'M-82 -76Q-62 -74 -50 -84M82 -76Q62 -74 50 -84M-58 -97Q-44 -97 -34 -106M58 -97Q44 -97 34 -106', stroke: 'fxRed', width: 2, opacity: 0.9 },
  ],
  /** A fine cut: a thin white sliver of a slash, edged red. */
  p32SlashFine: [
    { d: 'M-34 0Q0 -2.8 34 0Q0 2.8 -34 0Z', fill: 'fxRed', opacity: 0.4 },
    { d: SLASH_FINE, fill: 'fxWhite', stroke: 'outline', width: 0.3 },
  ],
  /** A big cut: a broad white crescent of a slash with a red glow behind it. */
  p32SlashBig: [
    { d: 'M-70 13Q0 -34 70 13Q0 -10 -70 13Z', fill: 'fxRed', opacity: 0.55 },
    { d: SLASH_BIG, fill: 'fxWhite', stroke: 'outline', width: 0.6 },
    { d: 'M-50 3Q0 -18 50 3', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
  ],
  /** The ground scored by the cuts: thin white lines lying flat on it. Its base is the origin. */
  p32ScoresA: [
    { d: 'M-150 -1L-112 -4M-96 -1.4L-60 -5M-40 -1L-6 -3.6M18 -1.6L62 -4.6M80 -1L118 -3.4M132 -2L166 -5', stroke: 'outline', width: 1.4, opacity: 0.5 },
    { d: 'M-150 -1L-112 -4M-96 -1.4L-60 -5M-40 -1L-6 -3.6M18 -1.6L62 -4.6M80 -1L118 -3.4M132 -2L166 -5', stroke: 'fxWhite', width: 0.7 },
  ],
  p32ScoresB: [
    { d: 'M-170 -4L-132 -1.2M-120 -6L-88 -2M-70 -4.4L-30 -1M-16 -6L20 -1.4M40 -3L84 -0.8M100 -5.6L150 -1.4', stroke: 'outline', width: 1.4, opacity: 0.5 },
    { d: 'M-170 -4L-132 -1.2M-120 -6L-88 -2M-70 -4.4L-30 -1M-16 -6L20 -1.4M40 -3L84 -0.8M100 -5.6L150 -1.4', stroke: 'fxWhite', width: 0.7 },
  ],
  /** A boulder diced but still standing: the cut lines, drawn over the boulder at the same place and size. */
  p32RockGrid: [
    { d: 'M-18.6 -9H18.6M-19 3.4H19M-5.6 -22V16.4M6 -22V16.4', stroke: 'outline', width: 1.6, opacity: 0.5 },
    { d: 'M-18.6 -9H18.6M-19 3.4H19M-5.6 -22V16.4M6 -22V16.4', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A straw dummy diced but still standing (its base is the origin). */
  p32StrawGrid: [
    { d: 'M-15 -24H15M-9 -14H9M-9 -32H9M0 -42V0', stroke: 'outline', width: 1.6, opacity: 0.5 },
    { d: 'M-15 -24H15M-9 -14H9M-9 -32H9M0 -42V0', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A sack dummy diced but still standing (drawn where the sack dummy is drawn). */
  p32SackGrid: [
    { d: 'M-16 -6H16M-11 6H11M-9 -18H9M0 -26V26', stroke: 'outline', width: 1.6, opacity: 0.5 },
    { d: 'M-16 -6H16M-11 6H11M-9 -18H9M0 -26V26', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A neat cube of stone, its cut faces clean and pale. */
  p32CubeStone: [
    { d: CUBE, fill: 'fxGrey' },
    { d: CUBE_TOP, fill: 'paper', opacity: 0.55 },
    { d: CUBE_RIGHT, fill: 'outline', opacity: 0.3 },
    { d: CUBE_EDGES, stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: CUBE, stroke: 'outline', width: 1.2 },
  ],
  /** A neat cube of straw and sacking. */
  p32CubeStraw: [
    { d: CUBE, fill: 'woodLight' },
    { d: CUBE_TOP, fill: 'paper', opacity: 0.45 },
    { d: CUBE_RIGHT, fill: 'wood', opacity: 0.6 },
    { d: 'M-5 -1L-5 3M-3 0V4M3 1V4.4M5 -0.4V3', stroke: 'wood', width: 0.7, opacity: 0.8 },
    { d: CUBE_EDGES, stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: CUBE, stroke: 'outline', width: 1.2 },
  ],
  /** A yawn's tear of boredom, and the little lines of a big yawn. */
  p32YawnLines: [{ d: 'M-6 -4L-10 -7M0 -6V-10M6 -4L10 -7', stroke: 'outline', width: 1.2, opacity: 0.8 }],

  // ── the wheel that turns once for every blow ──────────────────────────────
  /** The eight-handled wheel: a gold rim, eight spokes running out to knobbed handles, a heavy hub. */
  p32Wheel: [
    { d: spokes(5, 23), stroke: 'outline', width: 5 },
    { d: spokes(5, 23), stroke: 'fxGold', width: 2.8 },
    { d: knobs(25, 3.4), fill: 'fxGold', stroke: 'outline', width: 1.3 },
    { d: knobs(25, 1.2), fill: 'fxWhite', opacity: 0.6 },
    { d: circle(0, 0, 16.5), stroke: 'outline', width: 6.4 },
    { d: circle(0, 0, 16.5), stroke: 'fxGold', width: 3.8 },
    { d: arc(16.5, 20, 160), stroke: 'fxOrange', width: 1.6, opacity: 0.8 },
    { d: arc(17.4, 200, 300), stroke: 'fxWhite', width: 1, opacity: 0.75 },
    { d: circle(0, 0, 6.6), fill: 'fxGold', stroke: 'outline', width: 1.5 },
    { d: circle(0, 0, 3.2), fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: arc(5, 200, 290), stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** Light round the wheel. */
  p32WheelGlow: [
    { d: circle(0, 0, 36), fill: 'softGold', opacity: 0.8 },
    { d: circle(0, 0, 18), fill: 'glowGold', opacity: 0.45 },
  ],
  /** The clunk of the wheel turning: a ring of gold light with ticks. Grow it and fade it. */
  p32ClunkRing: [
    { d: circle(0, 0, 30), stroke: 'fxGold', width: 2.4 },
    { d: spokes(32, 38), stroke: 'fxGold', width: 1.8 },
  ],
  /**
   * A pale, muscular giant, seen from the chest up: huge shoulders, a thick neck,
   * a small head wrapped in folded wings. Its base is the origin. Draw it faint,
   * behind everything: mostly hidden.
   */
  p32Giant: [
    { d: ellipse(0, -120, 110, 92), fill: 'softWhite', opacity: 0.3 },
    { d: both(GIANT_WING), fill: 'paper', stroke: 'outline', width: 1.6 },
    { d: both(GIANT_WING_LOW), fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: both('M-20 -150Q-40 -168 -52 -192M-22 -146Q-46 -160 -66 -178M-22 -132Q-44 -132 -60 -124'), stroke: 'outline', width: 0.9, opacity: 0.5 },
    { d: GIANT_TORSO, fill: 'paper', stroke: 'outline', width: 2 },
    { d: 'M24 -114Q52 -108 66 -84Q80 -50 74 0H44Q56 -50 40 -96Z', fill: 'outline', opacity: 0.16 },
    { d: 'M-44 -86Q-22 -72 0 -82Q22 -72 44 -86M0 -80V-6M-14 -56Q0 -52 14 -56M-13 -38Q0 -34 13 -38M-12 -20Q0 -16 12 -20', stroke: 'outline', width: 1.4, opacity: 0.45 },
    { d: both('M-62 -90Q-92 -80 -94 -44Q-96 -10 -86 0H-66Q-72 -30 -60 -60Z'), fill: 'paper', stroke: 'outline', width: 1.8 },
    { d: both('M-86 -56Q-82 -40 -84 -22'), stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: 'M-17 -110L-14 -128H14L17 -110Z', fill: 'paper', stroke: 'outline', width: 1.6 },
    { d: GIANT_HEAD, fill: 'paper', stroke: 'outline', width: 1.6 },
    { d: 'M-12 -146Q0 -140 12 -146L11 -142Q0 -137 -11 -142Z', fill: 'outline' },
    { d: 'M-9 -137.6L-3.4 -136.6M3.4 -136.6L9 -137.6', stroke: 'fxGold', width: 1.6 },
    { d: 'M-5 -127.6Q0 -126.4 5 -127.6M-13 -130Q-9 -122 0 -121', stroke: 'outline', width: 1, opacity: 0.6 },
    { d: 'M-50 -104Q-36 -110 -22 -112M-58 -50Q-62 -24 -60 -6M-8 -154Q-2 -157 4 -156M-40 -180Q-48 -188 -52 -196', stroke: 'fxWhite', width: 1.6, opacity: 0.7 },
  ],
  /** The giant's fist, thrown forward along +x, its forearm trailing behind. */
  p32GiantFist: [
    { d: 'M-14 -10H-24V10H-14Z', fill: 'paper', stroke: 'outline', width: 1.8 },
    { d: FIST, fill: 'paper', stroke: 'outline', width: 2 },
    { d: 'M8 -13V13M9 -6.4H18.6M9 0H19M9 6.4H18.6', stroke: 'outline', width: 1.3, opacity: 0.7 },
    { d: 'M-8 6Q2 4 8 9', stroke: 'outline', width: 1.4 },
    { d: 'M-10 -12Q2 -15 12 -12', stroke: 'fxWhite', width: 1.4, opacity: 0.8 },
  ],
  /** The giant's forearm behind the fist: a pale bar one hundred long, reaching back from the origin along -x. Stretch it with sx. */
  p32GiantArm: [
    { d: 'M-100 -9.4Q-50 -11.4 0 -10V10Q-50 11.4 -100 9.4Z', fill: 'paper', stroke: 'outline', width: 1.8 },
    { d: 'M-100 4Q-50 5 0 4V10Q-50 11.4 -100 9.4Z', fill: 'outline', opacity: 0.16 },
    { d: 'M-90 -6Q-50 -8 -6 -7', stroke: 'fxWhite', width: 1.4, opacity: 0.7 },
  ],
  /** Light off the fist as it lands. */
  p32FistGlow: [{ d: ellipse(0, 0, 40, 26), fill: 'softGold', opacity: 0.8 }],
  /** A blast of light fired at it: a bar one hundred long from the origin out along +x. Stretch it with sx. */
  p32Beam: [
    { d: 'M0 -6H100V6H0Z', fill: 'beamCyan', opacity: 0.6 },
    { d: 'M0 -3H100V3H0Z', fill: 'beamCyan' },
    { d: 'M0 -0.8H100V0.8H0Z', fill: 'fxWhite' },
  ],
  /** The glowing head of the blast. */
  p32BeamHead: [
    { d: circle(0, 0, 11), fill: 'glowCyan' },
    { d: circle(0, 0, 3.4), fill: 'fxWhite' },
  ],
  /** A fireball flying left, its flames streaming out behind it to the right. */
  p32Fireball: [
    { d: 'M-8 -9Q10 -14 34 -4Q20 -2 36 4Q14 6 24 12Q6 12 -8 9Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-6 -6Q8 -9 24 -2Q14 0 24 4Q8 6 -6 6Z', fill: 'fxOrange' },
    { d: circle(-4, 0, 8.6), fill: 'glowOrange' },
    { d: circle(-5, 0, 3.4), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A red boxing glove flung in on its own, punching left: a padded mitt, a tucked thumb, a laced white cuff. */
  p32Glove: [
    { d: ellipse(16, 0, 18, 9), fill: 'softRed', opacity: 0.35 },
    { d: 'M2 -9H12Q14 -9 14 -7V7Q14 9 12 9H2Z', fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: 'M5 -5L10 -2M5 -1L10 2M5 3L10 6', stroke: 'outline', width: 0.8, opacity: 0.7 },
    { d: GLOVE, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-24 4Q-20 11 -10 12Q0 12 3 9V6Q-10 10 -24 4Z', fill: 'outline', opacity: 0.2 },
    { d: GLOVE_THUMB, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-20 -9Q-23 -2 -21 5', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: 'M-8 -11Q-18 -12 -22 -6', stroke: 'fxWhite', width: 1.8, opacity: 0.7 },
  ],
  /** The same glove on the dummy's own stuffed arm, which runs back into the dummy along +x. */
  p32GloveShort: [
    { d: 'M12 -4.4Q24 -5.4 36 -4V4Q24 5.4 12 4.4Z', fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M18 -4.6V4.6M26 -4.6V4.6', stroke: 'wood', width: 1.1 },
    { d: 'M2 -9H12Q14 -9 14 -7V7Q14 9 12 9H2Z', fill: 'fxWhite', stroke: 'outline', width: 1.3 },
    { d: 'M5 -5L10 -2M5 -1L10 2M5 3L10 6', stroke: 'outline', width: 0.8, opacity: 0.7 },
    { d: GLOVE, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-24 4Q-20 11 -10 12Q0 12 3 9V6Q-10 10 -24 4Z', fill: 'outline', opacity: 0.2 },
    { d: GLOVE_THUMB, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-8 -11Q-18 -12 -22 -6', stroke: 'fxWhite', width: 1.8, opacity: 0.7 },
  ],
  /** A soft ring of light for an impact, thin and glowing rather than a hard band. Grow it and fade it. */
  p32SoftRing: [
    { d: circle(0, 0, 30), fill: 'softGold', opacity: 0.35 },
    { d: circle(0, 0, 29), stroke: 'fxGold', width: 2.2, opacity: 0.45 },
    { d: circle(0, 0, 29), stroke: 'fxWhite', width: 0.6, opacity: 0.55 },
  ],
  p32SoftRingCyan: [
    { d: circle(0, 0, 30), fill: 'softCyan', opacity: 0.35 },
    { d: circle(0, 0, 29), stroke: 'fxCyan', width: 2.2, opacity: 0.45 },
    { d: circle(0, 0, 29), stroke: 'fxWhite', width: 0.6, opacity: 0.55 },
  ],
  p32SoftRingRed: [
    { d: circle(0, 0, 30), fill: 'softRed', opacity: 0.35 },
    { d: circle(0, 0, 29), stroke: 'fxRed', width: 2.2, opacity: 0.45 },
    { d: circle(0, 0, 29), stroke: 'fxWhite', width: 0.8, opacity: 0.7 },
  ],
  /** Where a blow bounces off: a crisp white star with a cyan rim and rays. */
  p32Ricochet: [
    { d: star(8, 11, 3.6), fill: 'fxWhite', stroke: 'fxCyan', width: 1.2 },
    { d: 'M-16 0H-22M16 0H22M0 -16V-22M0 16V22M-12 -12L-16 -16M12 12L16 16M12 -12L16 -16M-12 12L-16 16', stroke: 'fxWhite', width: 1.3 },
  ],
  /** A scorch where a blow landed: a dark smudge with cracks. Drawn on the body. */
  p32Scorch: [
    { d: 'M-7 -2Q-8 -8 -2 -8Q3 -10 6 -6Q10 -3 7 2Q8 7 2 7Q-3 9 -6 5Q-10 3 -7 -2Z', fill: 'outline', opacity: 0.45 },
    { d: 'M-1 -1L-5 -5M-1 -1L4 -6M-1 -1L1 5M-1 -1L-6 2', stroke: 'outline', width: 1, opacity: 0.8 },
  ],

  // ── the gambler's jackpot ─────────────────────────────────────────────────
  /** The parlour's light: pink, gold and green washes, soft at every edge. */
  p32ParlourGlow: [
    { d: ellipse(-110, -70, 120, 110), fill: 'softPink', opacity: 0.6 },
    { d: ellipse(110, -70, 120, 110), fill: 'softGreen', opacity: 0.5 },
    { d: ellipse(0, -110, 150, 90), fill: 'softGold', opacity: 0.45 },
    { d: ellipse(0, -4, 200, 30), fill: 'softPink', opacity: 0.45 },
  ],
  /** A gaudy gambling machine: a pink cabinet in a gold frame, a round glass of pins and a ball, a tray. Base at the origin. */
  p32Cabinet: [
    { d: CABINET, fill: 'fxPink', stroke: 'outline', width: O },
    { d: 'M7 -64H11Q17 -64 17 -58V0H7Z', fill: 'outline', opacity: 0.18 },
    { d: 'M-13 -60H13V-56H-13Z', fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: circle(0, -36, 13), fill: 'fxWhite', stroke: 'fxGold', width: 2.4 },
    { d: circle(-6, -42, 0.9) + circle(0, -44, 0.9) + circle(6, -42, 0.9) + circle(-8, -35, 0.9) + circle(-2, -37, 0.9) + circle(4, -36, 0.9) + circle(8, -33, 0.9) + circle(-5, -29, 0.9) + circle(1, -30, 0.9) + circle(6, -27, 0.9), fill: 'outline', opacity: 0.6 },
    { d: circle(-3, -32, 2.2), fill: 'metal', stroke: 'outline', width: 0.8 },
    { d: 'M-8 -46Q-4 -48 0 -47', stroke: 'fxWhite', width: 1.4, opacity: 0.9 },
    { d: 'M-14 -16H14V-9Q14 -6 11 -6H-11Q-14 -6 -14 -9Z', fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: circle(-6, -11, 1.8) + circle(0, -11, 1.8) + circle(6, -11, 1.8), fill: 'metal', stroke: 'outline', width: 0.7 },
    { d: circle(-10, -52, 1.6) + circle(10, -52, 1.6), fill: 'fxGreen', stroke: 'outline', width: 0.7 },
  ],
  /** The bulbs strung across the parlour: the even ones lit. Swap with B to chase. */
  p32BulbsA: [
    { d: bulbs(19, 150, 26, 1, 1.6), fill: 'fxBrown', stroke: 'outline', width: 0.6, opacity: 0.8 },
    { d: bulbs(19, 150, 26, 0, 6), fill: 'softGold' },
    { d: bulbs(19, 150, 26, 0, 2), fill: 'fxGold', stroke: 'fxWhite', width: 0.8 },
  ],
  /** The same bulbs, the odd ones lit. */
  p32BulbsB: [
    { d: bulbs(19, 150, 26, 0, 1.6), fill: 'fxBrown', stroke: 'outline', width: 0.6, opacity: 0.8 },
    { d: bulbs(19, 150, 26, 1, 6), fill: 'softPink' },
    { d: bulbs(19, 150, 26, 1, 2), fill: 'fxPink', stroke: 'fxWhite', width: 0.8 },
  ],
  /** The three reels' frame: gold, with a pink crest of stars, three white windows. Centred on the middle window. */
  p32ReelFrame: [
    { d: 'M-40 -20Q-40 -24 -36 -24H36Q40 -24 40 -20V18Q40 22 36 22H-36Q-40 22 -40 18Z', fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M-30 -24Q-20 -36 0 -37Q20 -36 30 -24Z', fill: 'fxPink', stroke: 'outline', width: 1.4 },
    { d: star(5, 4.4, 1.8, -90, 0, -30) + star(5, 3, 1.2, -90, -14, -28) + star(5, 3, 1.2, -90, 14, -28), fill: 'fxGold', stroke: 'outline', width: 0.7 },
    { d: 'M-34 -14H-12V14H-34ZM-11 -14H11V14H-11ZM12 -14H34V14H12Z', fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: 'M-34 -14H-12V-9H-34ZM-11 -14H11V-9H-11ZM12 -14H34V-9H12Z', fill: 'outline', opacity: 0.14 },
    { d: 'M-36 -21H36', stroke: 'fxWhite', width: 1, opacity: 0.6 },
    { d: circle(-37, 0, 1.4) + circle(37, 0, 1.4) + circle(-37, -12, 1.4) + circle(37, -12, 1.4) + circle(-37, 12, 1.4) + circle(37, 12, 1.4), fill: 'fxWhite' },
  ],
  /** The frame's light when it wins: a blaze of gold behind it. */
  p32ReelBlaze: [
    { d: ellipse(0, -4, 70, 46), fill: 'softGold' },
    { d: ellipse(0, -4, 40, 26), fill: 'glowGold', opacity: 0.7 },
  ],
  /** A reel spinning too fast to read: streaks in a window. Two drawings to flick between. */
  p32ReelBlurA: [
    { d: 'M-7 -12V-2M-2 -6V8M4 -13V1M7 2V12M-6 4V12M1 -12V-8', stroke: 'fxRed', width: 1.6, opacity: 0.6 },
    { d: 'M-4 -13V-4M3 4V13M-8 -2V6', stroke: 'outline', width: 1.2, opacity: 0.35 },
  ],
  p32ReelBlurB: [
    { d: 'M-6 -8V4M-1 -13V-1M5 -5V9M6 -13V-9M-7 6V13M0 6V13', stroke: 'fxRed', width: 1.6, opacity: 0.6 },
    { d: 'M-3 -6V4M4 -12V-3M-8 -13V-6', stroke: 'outline', width: 1.2, opacity: 0.35 },
  ],
  /** The lucky seven: red, edged gold, with a shine. */
  p32Seven: [
    { d: SEVEN, fill: 'fxRed', stroke: 'outline', width: 2.6 },
    { d: SEVEN, fill: 'fxRed', stroke: 'fxGold', width: 1.1 },
    { d: 'M-4.4 -6.2H3.6', stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** A pair of cherries. */
  p32Cherry: [
    { d: 'M-3 2Q-2 -6 3 -8M3 2Q3 -5 3 -8', stroke: 'fxGreen', width: 1.3 },
    { d: circle(-3.4, 4, 3.4) + circle(3.4, 4.6, 3.4), fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: circle(-4.4, 3, 0.9) + circle(2.4, 3.6, 0.9), fill: 'fxWhite' },
  ],
  /** A golden bell. */
  p32Bell: [
    { d: 'M-6 5Q-6 -7 0 -7Q6 -7 6 5H7.6V7H-7.6V5Z', fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: circle(0, 8, 1.6), fill: 'fxGold', stroke: 'outline', width: 0.8 },
    { d: 'M-3 -3Q-3.4 1 -3.4 4', stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** A bar. */
  p32Bar: [
    { d: 'M-8 -3.4H8V3.4H-8Z', fill: 'outline' },
    { d: 'M-6 -1.4H6V1.4H-6Z', fill: 'fxWhite' },
  ],
  /** The win line across the middle of the reels, lit red when two match. */
  p32WinLine: [{ d: 'M-38 -0.9H38V0.9H-38Z', fill: 'beamRed' }],
  /** The jackpot's aura: green haze rising off it in waves, with a bright rim. */
  p32GreenAura: [
    { d: ellipse(0, -6, 46, 50), fill: 'softGreen' },
    { d: 'M-30 24Q-40 0 -30 -22Q-26 -34 -18 -40Q-20 -30 -12 -26Q-12 -44 0 -54Q4 -40 12 -36Q16 -46 20 -42Q22 -32 30 -24Q40 -4 30 24Z', fill: 'fxGreen', opacity: 0.35 },
    { d: 'M-30 24Q-40 0 -30 -22Q-26 -34 -18 -40Q-20 -30 -12 -26Q-12 -44 0 -54Q4 -40 12 -36Q16 -46 20 -42Q22 -32 30 -24Q40 -4 30 24', stroke: 'fxGreen', width: 2 },
    { d: 'M-22 18Q-28 0 -20 -14M22 18Q28 0 20 -14M0 -40Q-4 -30 0 -22', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
  ],
  /** The same aura, its flames shifted: flick between them. */
  p32GreenAuraB: [
    { d: ellipse(0, -6, 48, 52), fill: 'softGreen' },
    { d: 'M-30 24Q-42 2 -32 -18Q-28 -30 -22 -36Q-20 -28 -14 -30Q-8 -48 2 -50Q4 -38 10 -34Q18 -50 24 -44Q22 -30 32 -20Q40 2 30 24Z', fill: 'fxGreen', opacity: 0.35 },
    { d: 'M-30 24Q-42 2 -32 -18Q-28 -30 -22 -36Q-20 -28 -14 -30Q-8 -48 2 -50Q4 -38 10 -34Q18 -50 24 -44Q22 -30 32 -20Q40 2 30 24', stroke: 'fxGreen', width: 2 },
    { d: 'M-20 16Q-26 2 -18 -10M20 16Q26 2 18 -10M4 -38Q0 -30 4 -22', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
  ],
  /** A green glint of healing. */
  p32Heal: [{ d: star(4, 5, 1.4), fill: 'fxGreen', stroke: 'fxWhite', width: 0.8 }],
  /** The dark after the lights go out: a wide soft shadow over the parlour. */
  p32LightsOut: [
    { d: ellipse(0, -60, 230, 150), fill: 'softBlack' },
    { d: ellipse(0, -40, 160, 100), fill: 'softBlack', opacity: 0.8 },
  ],

  // ── the giant spirit called up through a ring ─────────────────────────────
  /** A small silver ring, worn on a finger: a bright band and a tiny stone. */
  p32Ring: [
    { d: ellipse(0, 0, 4.2, 2.6), stroke: 'outline', width: 2.8 },
    { d: ellipse(0, 0, 4.2, 2.6), stroke: 'metal', width: 1.5 },
    { d: 'M-3.4 -1.4Q-1.6 -2.6 0.6 -2.6', stroke: 'fxWhite', width: 0.8 },
    { d: circle(0, -3.2, 1.3), fill: 'fxWhite', stroke: 'outline', width: 0.7 },
  ],
  /** The giant: a huge hunched grey body rising out of mist, wild dark hair, one eye, a mouth packed with thin teeth. Base at the origin. */
  p32Spirit: [
    { d: SPIRIT_TORSO, fill: 'fxGrey', stroke: 'outline', width: 2.2 },
    { d: 'M26 -112Q46 -104 52 -80Q60 -56 46 -26Q36 -6 20 2H6Q34 -30 38 -70Q36 -96 26 -112Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-34 -86Q-18 -76 0 -84Q18 -76 34 -86M-8 -70Q0 -60 8 -70M-30 -56Q-18 -48 -6 -54', stroke: 'outline', width: 1.4, opacity: 0.45 },
    { d: 'M-44 -96Q-30 -108 -12 -108M-50 -60Q-54 -46 -46 -30', stroke: 'paper', width: 2, opacity: 0.75 },
    { d: both(SPIRIT_HAIR), fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: SPIRIT_HEAD, fill: 'fxGrey', stroke: 'outline', width: 2 },
    { d: 'M14 -156Q32 -150 30 -126Q28 -106 0 -102Q22 -114 22 -134Q20 -150 14 -156Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-30 -132Q-24 -154 -6 -158Q-20 -146 -22 -128Q-26 -118 -30 -124Z' + 'M30 -132Q24 -154 6 -158Q20 -146 22 -128Q26 -118 30 -124Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: SPIRIT_GRIN, fill: 'outline' },
    { d: SPIRIT_TEETH, fill: 'paper', stroke: 'outline', width: 0.5 },
    { d: circle(9, -136, 4.4), fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: circle(9.6, -135.4, 1.8), fill: 'outline' },
    { d: 'M-20 -150Q-10 -156 2 -154', stroke: 'paper', width: 1.6, opacity: 0.7 },
  ],
  /** The giant's mouth flung open in a roar: dark, rows of thin teeth top and bottom. Drawn over its face. */
  p32SpiritRoar: [
    { d: ellipse(0, -118, 24, 15), fill: 'outline', stroke: 'outline', width: 1.6 },
    { d: 'M-20 -126L-18 -118L-15 -127L-12 -117L-9 -128L-6 -116L-3 -129L0 -116L3 -129L6 -116L9 -128L12 -117L15 -127L18 -118L20 -126Q0 -136 -20 -126Z', fill: 'paper', stroke: 'outline', width: 0.5 },
    { d: 'M-20 -110L-17 -117L-14 -108L-10 -119L-6 -106L-2 -119L2 -119L6 -106L10 -119L14 -108L17 -117L20 -110Q0 -100 -20 -110Z', fill: 'paper', stroke: 'outline', width: 0.5 },
    { d: ellipse(0, -116, 8, 3.4), fill: 'fxRed', opacity: 0.6 },
  ],
  /** One long arm, from the shoulder at the origin out along +x to a hand of long claws. */
  p32SpiritArm: [
    { d: SPIRIT_ARM, fill: 'fxGrey', stroke: 'outline', width: 2 },
    { d: 'M0 4Q34 10 62 4L76 3V6L62 8Q34 16 0 11Z', fill: 'outline', opacity: 0.22 },
    { d: 'M14 -10Q30 -4 46 -9M58 -6Q60 0 58 6', stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: 'M8 -8Q30 -13 56 -7', stroke: 'paper', width: 1.6, opacity: 0.7 },
    { d: ellipse(80, 0, 8, 9), fill: 'fxGrey', stroke: 'outline', width: 1.8 },
    { d: SPIRIT_CLAWS, stroke: 'outline', width: 5 },
    { d: SPIRIT_CLAWS, stroke: 'fxGrey', width: 2.8 },
    { d: SPIRIT_TIPS, fill: 'paper', stroke: 'outline', width: 0.7 },
  ],
  /** A great hand curled round something, fingers reaching across to the right. Drawn in front, over its side. */
  p32SpiritClaw: [
    { d: ellipse(-5, 0, 8, 11), fill: 'fxGrey', stroke: 'outline', width: 1.8 },
    { d: CURL, stroke: 'outline', width: 5.4 },
    { d: CURL, stroke: 'fxGrey', width: 3.2 },
    { d: 'M19 -6L23 -3L19 -1ZM20 2L24 5L19.6 6ZM17 10L20 14L16 13.6ZM11 15L13 19.6L9 17Z', fill: 'paper', stroke: 'outline', width: 0.6 },
    { d: 'M-9 -6Q-6 -10 -1 -10', stroke: 'paper', width: 1.4, opacity: 0.7 },
  ],
  /** Dark mist pooling where the giant rises, soft at every edge. Base at the origin. */
  p32SpiritMist: [
    { d: ellipse(0, -14, 90, 30), fill: 'softBlack', opacity: 0.85 },
    { d: ellipse(0, -30, 70, 50), fill: 'softPurple', opacity: 0.5 },
  ],
  /** The shout of a roar: arcs of sound spreading to the right. */
  p32RoarLines: [
    { d: 'M0 -14Q8 0 0 14M10 -22Q22 0 10 22M22 -30Q38 0 22 30', stroke: 'paper', width: 2.2, opacity: 0.85 },
    { d: 'M0 -14Q8 0 0 14M10 -22Q22 0 10 22M22 -30Q38 0 22 30', stroke: 'outline', width: 0.8, opacity: 0.5 },
  ],
  /** A wisp drawn back into the ring. */
  p32Wisp: [{ d: 'M-12 0Q-4 -3 8 -1Q12 0 8 1Q-4 3 -12 0Z', fill: 'fxGrey', stroke: 'outline', width: 0.6, opacity: 0.85 }],
  /** A wisp of straw knocked loose. */
  p32Straw: [{ d: 'M-4 0.6L4 -0.6', stroke: 'woodLight', width: 1.4 }],

  // ── the blindfold lifted ──────────────────────────────────────────────────
  /** A black band across its eyes, hiding them. Worn: centre it between the eyes. */
  p32Blindfold: [
    { d: BAND, fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: 'M-22 -4.6Q0 -7.6 22 -4.6M-23 0.4Q0 -2.4 23 0.4', stroke: 'fxGrey', width: 0.8, opacity: 0.5 },
    { d: 'M-18 -9Q0 -11.6 18 -9', stroke: 'fxWhite', width: 1, opacity: 0.35 },
  ],
  /** The same band pushed up onto its forehead, bunched narrow. */
  p32BlindfoldUp: [
    { d: BAND_UP, fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: 'M-18 -21Q-12 -23 -8 -19M4 -23Q10 -21 14 -24', stroke: 'fxGrey', width: 0.8, opacity: 0.55 },
  ],
  /** Spiky white hair, pushed up by the band: tufts swept up and a little to the left. Worn. */
  p32HairUp: [
    { d: HAIR_UP, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-18 -32L-24 -46M-8 -34L-11 -52M4 -34L4 -52M14 -32L18 -48', stroke: 'fxCyan', width: 1.2, opacity: 0.35 },
    { d: 'M8 -32Q18 -32 20 -28L22 -30Q28 -22 24 -10Q14 -18 8 -20Z', fill: 'fxGrey', opacity: 0.35 },
    { d: 'M-14 -30Q-8 -34 -2 -34', stroke: 'fxWhite', width: 1.4, opacity: 0.9 },
  ],
  /** The same hair fallen: soft white locks over its forehead, one between its eyes. Worn. */
  p32HairDown: [
    { d: HAIR_DOWN, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-16 -26Q-12 -20 -13 -14M-4 -30Q-4 -22 -6 -17M8 -28Q8 -22 6 -16M18 -24Q20 -18 19 -12', stroke: 'fxCyan', width: 1, opacity: 0.35 },
    { d: 'M14 -32Q30 -26 26 -4Q24 -12 19 -12Q22 -24 14 -30Z', fill: 'fxGrey', opacity: 0.35 },
    { d: 'M-12 -30Q-4 -35 4 -34', stroke: 'fxWhite', width: 1.4, opacity: 0.9 },
  ],
  /** Long white lashes over one eye, flaring out to the right. Mirror it for the other eye. */
  p32Lashes: [
    { d: LASH, stroke: 'outline', width: 2.4 },
    { d: LASH, stroke: 'fxWhite', width: 1.2 },
    { d: 'M-5 -11.8Q0 -14.2 7.6 -10.6', stroke: 'outline', width: 1.4 },
  ],
  /** A twinkle on a dazzling eye. */
  p32EyeStar: [
    { d: star(4, 3.4, 0.9), fill: 'fxWhite' },
    { d: circle(0, 0, 1), fill: 'fxCyan' },
  ],
  /** Light round the eyes as they open. */
  p32EyeGlow: [{ d: ellipse(0, 0, 34, 20), fill: 'softCyan' }],
  /** A speck of glitter. */
  p32Glitter: [{ d: star(4, 2.6, 0.7), fill: 'fxCyan', stroke: 'fxWhite', width: 0.6 }],
  p32GlitterW: [{ d: star(4, 2.2, 0.6), fill: 'fxWhite', stroke: 'fxCyan', width: 0.5 }],
  /** A gust line thrown out by the burst. */
  p32Gust: [
    { d: 'M-14 0Q0 -3 14 0', stroke: 'outline', width: 2.2, opacity: 0.4 },
    { d: 'M-14 0Q0 -3 14 0', stroke: 'fxWhite', width: 1.1 },
  ],
  /** The space where something stops just short: faint rings of bent light. */
  p32Stop: [
    { d: ellipse(0, 0, 3, 11), stroke: 'fxCyan', width: 1, opacity: 0.8 },
    { d: ellipse(0, 0, 6, 17), stroke: 'fxCyan', width: 0.8, opacity: 0.5 },
    { d: ellipse(0, 0, 9, 23), stroke: 'fxWhite', width: 0.6, opacity: 0.35 },
  ],
  /** A hand making a peace sign: two fingers up in a V. */
  p32Peace: [
    { d: V_FINGERS, stroke: 'outline', width: 4.6 },
    { d: V_FINGERS, stroke: 'body', width: 2.8 },
    { d: ellipse(0, 1, 4.6, 4.6), fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M-3.8 2.4Q-1.6 0.6 0.6 2.2', stroke: 'outline', width: 0.9, opacity: 0.7 },
  ],
  /** A hand with one finger raised, to hook under something. */
  p32Hook: [
    { d: 'M0 -2L0.6 -11', stroke: 'outline', width: 4.6 },
    { d: 'M0 -2L0.6 -11', stroke: 'body', width: 2.8 },
    { d: ellipse(0, 1, 4.6, 4.6), fill: 'body', stroke: 'outline', width: 1.3 },
  ],

  // ── the needle of crimson light ───────────────────────────────────────────
  /** A dark band straight across the bridge of its nose, passing behind its eyes. Worn: centre it between the eyes. */
  p32NoseBand: [
    { d: 'M-6.2 2.4Q0 1.8 6.2 2.4V6.6Q0 6 -6.2 6.6Z' + both('M-24.6 3.6L-14.6 2.6V6.8L-24.2 7.8Z'), fill: 'fxBlack', opacity: 0.85 },
    { d: 'M-4 3.2H4', stroke: 'fxWhite', width: 0.6, opacity: 0.3 },
  ],
  /** Black hair: a dark cap over its crown and two spiky tufts sticking up and out. Worn. */
  p32Tufts: [
    { d: both(TUFT), fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: HAIR_CAP, fill: 'fxBlack', stroke: 'fxGrey', width: 1.2 },
    { d: both('M-18 -24L-22 -34M-10 -26L-12 -38'), stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
    { d: 'M-12 -27Q-4 -30 4 -29', stroke: 'fxWhite', width: 1.2, opacity: 0.45 },
  ],
  /** Two hands pressed palm to palm, side on, fingers straight out along +x. */
  p32Clasp: [
    { d: ellipse(-3, 3.2, 6, 4.2), fill: 'body', stroke: 'outline', width: 1.3 },
    { d: ellipse(-3, -3.2, 6, 4.2), fill: 'body', stroke: 'outline', width: 1.3 },
    { d: 'M1.6 -3L10.6 -2.6M2 -0.9L12.4 -0.9M2 0.9L12.4 0.9M1.6 3L10.6 2.6', stroke: 'outline', width: 3 },
    { d: 'M1.6 -3L10.6 -2.6M2 -0.9L12.4 -0.9M2 0.9L12.4 0.9M1.6 3L10.6 2.6', stroke: 'body', width: 1.7 },
    { d: ellipse(-4.6, -7.2, 2.6, 1.8), fill: 'body', stroke: 'outline', width: 1.1 },
    { d: 'M-8 0H2', stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: 'M-7 -5.6Q-4 -7 0 -6', stroke: 'paper', width: 0.9, opacity: 0.55 },
  ],
  /** The orb pressed between the palms: tiny, dense, dark red at the heart, glowing at the rim. */
  p32BloodOrb: [
    { d: circle(0, 0, 10), fill: 'softRed' },
    { d: circle(0, 0, 4.6), fill: 'glowRed' },
    { d: circle(0, 0, 3), fill: 'fxRed', stroke: 'outline', width: 0.6 },
    { d: circle(0.4, 0.4, 1.6), fill: 'fxBlack', opacity: 0.7 },
    { d: 'M-1.8 -1.6Q-1 -2.4 0 -2.4', stroke: 'fxWhite', width: 0.7 },
  ],
  /** A ring of red light round the orb, seen a little from the side. Spin it and tighten it. */
  p32BloodRing: [
    { d: ellipse(0, 0, 13, 4.4), stroke: 'fxRed', width: 2.2, opacity: 0.6 },
    { d: ellipse(0, 0, 13, 4.4), stroke: 'fxWhite', width: 0.6, opacity: 0.8 },
    { d: circle(13, 0, 1) + circle(-13, 0, 1), fill: 'fxWhite' },
  ],
  /** A thread of red light drawn into the orb. */
  p32RedThread: [{ d: 'M-8 0Q0 -1 8 0Q0 1 -8 0Z', fill: 'fxRed', stroke: 'fxWhite', width: 0.3 }],
  /** The needle: a beam one hundred long and thread thin from the origin out along +x. Stretch it with sx. */
  p32Needle: [
    { d: 'M0 -3.4H100V3.4H0Z', fill: 'beamRed', opacity: 0.45 },
    { d: 'M0 -1.3H100V1.3H0Z', fill: 'beamRed' },
    { d: 'M0 -0.35H100V0.35H0Z', fill: 'fxWhite' },
  ],
  /** The needle's bright tip. */
  p32NeedleTip: [
    { d: circle(0, 0, 6), fill: 'glowRed' },
    { d: 'M-4 0L0 -1.2L6 0L0 1.2Z', fill: 'fxWhite' },
  ],
  /** Where the needle meets the hands: a flare. */
  p32Muzzle: [
    { d: ellipse(0, 0, 10, 6), fill: 'glowRed' },
    { d: star(4, 7, 1.4), fill: 'fxWhite', opacity: 0.85 },
  ],
  /** A clean round hole punched through stone, its edge still glowing. */
  p32Hole: [
    { d: ellipse(0, 0, 2.6, 4.2), fill: 'outline' },
    { d: ellipse(0.8, 0, 1.4, 3), fill: 'fxRed', opacity: 0.55 },
    { d: ellipse(0, 0, 2.6, 4.2), stroke: 'fxRed', width: 0.9 },
    { d: 'M-3.4 -3.4Q-4.6 0 -3.4 3.4', stroke: 'fxWhite', width: 0.7, opacity: 0.6 },
  ],
  /** The line the needle scorched along the ground. Its left end is the origin. */
  p32Scorch2: [
    { d: 'M0 -1Q60 -2 120 -1V1Q60 2 0 1Z', fill: 'outline', opacity: 0.5 },
    { d: 'M0 -0.4H120V0.4H0Z', fill: 'fxRed', opacity: 0.8 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);




