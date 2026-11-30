/**
 * Sprite pack for the superpowers in ../../superpowers/retired-hitmen.ts.
 *
 * Every name here starts with `p37`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { circle, ellipse, O, spritePack } from '../../shape-kit';
import type { Shape } from '../../shapes';

/** Moves and scales a path written about the origin: every number pair in it. */
function place(d: string, cx: number, cy: number, s: number, sy = s): string {
  let i = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (n) => {
    const v = i % 2 === 0 ? Number(n) * s + cx : Number(n) * sy + cy;
    i++;
    return String(Math.round(v * 100) / 100);
  });
}

/** A fist seen side-on, knuckles towards +x, about 20 across at scale 1: finger rolls in front, thumb across. */
const FIST = 'M-9 -6Q-9 -10 -4 -10L4 -10Q9 -10 10 -6Q12.4 -4.4 10 -2.4Q12.4 -0.6 10 1.4Q12.4 3.2 10 5.2Q11.4 8.6 7 9L-4 9Q-9 9 -9 4Z';
const FIST_CREASE = 'M10 -2.4L4.6 -2.4M10 1.4L4.6 1.4M10 5.2L5.4 5.2';
const FIST_THUMB = 'M-6.4 -2.4Q1.6 -5.8 7 -4Q6.4 -1.2 2 -0.6Q-2.6 0 -6.4 0.8Z';
const fist = (cx: number, cy: number, s: number): string => place(FIST, cx, cy, s);

/** The thought cloud: lumps, and two little puffs trailing down to the thinker's head. */
const CLOUD_LUMPS: readonly (readonly [number, number, number])[] = [
  [-16, 2, 11],
  [-6, -8, 12],
  [8, -8, 12],
  [18, 1, 10],
  [8, 9, 10],
  [-6, 9, 10],
  [0, 0, 14],
];
const cloud = (grow: number): string =>
  CLOUD_LUMPS.map(([x, y, r]) => circle(x, y, r + grow)).join('') + circle(-21, 21, 4 + grow) + circle(-28, 29, 2.6 + grow);

/** The waist apron's panel, band and ties. */
const APRON = 'M-19.5 16.5Q0 20.5 19.5 16.5L17.4 26.4Q0 28.6 -17.4 26.4Z';
const APRON_BAND = 'M-20.6 14.6Q0 18.8 20.6 14.6L20.2 17.4Q0 21.6 -20.2 17.4Z';

/** The big boss's round body and short dark hair, shared by its faces. */
const BOSS_BODY: readonly Shape[] = [
  { d: circle(0, 0, 26), fill: 'shade', stroke: 'outline', width: 1.3 },
  { d: circle(-1.6, -1.8, 23.6), fill: 'body' },
  { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.35 },
  {
    d: 'M-24.6 -8C-26.6 -24 -14 -31 0 -31C14 -31 26.6 -24 24.6 -8C21 -15 13 -19.6 5 -19L3 -23.4L0.6 -19C-9 -19.6 -19 -15.6 -24.6 -8Z',
    fill: 'fxBlack',
    stroke: 'fxGrey',
    width: 1.1,
  },
  { d: 'M-15 -24Q-7 -28.6 2 -27.6M8 -27Q15 -25 19 -20', stroke: 'fxGrey', width: 1.5, opacity: 0.75 },
  // Round glasses, catching the light so the eyes cannot be seen.
  { d: circle(-10.4, -1.5, 9) + circle(10.4, -1.5, 9), fill: 'fxWhite', opacity: 0.95 },
  { d: 'M-16.4 3L-6.8 -6.6M-13 6L-5 -2M4.4 3L14 -6.6M7.8 6L15.8 -2', stroke: 'fxCyan', width: 1.3, opacity: 0.55 },
  { d: circle(-10.4, -1.5, 9) + circle(10.4, -1.5, 9) + 'M-1.6 -3Q0 -4.4 1.6 -3M-19.4 -3.4L-25 -6M19.4 -3.4L25 -6', stroke: 'outline', width: 1.9 },
];


// ── The wife and her rule ─────────────────────────────────────────────────

/** The wife's figure without a face: her dress and apron, hands clasped, long black hair in a bun with a pin. */
const WIFE: readonly Shape[] = [
  { d: ellipse(0, -1, 14, 2.4), fill: 'softBlack', opacity: 0.6 },
  { d: 'M-12.4 -1.6Q-13.4 -14 -8.4 -24.6H8.4Q13.4 -14 12.4 -1.6Q0 1.4 -12.4 -1.6Z', fill: 'fxPink', stroke: 'outline', width: O },
  { d: 'M-7 -2.6Q-8 -12 -6 -21H6Q8 -12 7 -2.6Q0 -0.8 -7 -2.6Z', fill: 'paper', stroke: 'outline', width: 1.1 },
  { d: 'M-4.6 -13.6Q-4.6 -17.4 0 -17.4Q4.6 -17.4 4.6 -13.6Q4.6 -10.6 0 -10.6Q-4.6 -10.6 -4.6 -13.6Z', fill: 'paper', stroke: 'outline', width: 1 },
  { d: 'M-1.4 -16.6Q0 -14 -1 -11.4M1.6 -16.6Q2.8 -14 1.8 -11.4', stroke: 'outline', width: 0.7, opacity: 0.6 },
  { d: 'M-16 -40Q-18.4 -26 -12.6 -22.4H12.6Q18.4 -26 16 -40Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
  { d: circle(4, -58.4, 7.4), fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
  { d: 'M-6.6 -65.4L13.4 -51.6L12.4 -50.4L-7.6 -64.2Z' + circle(-7.4, -65.4, 1.9), fill: 'fxGold', stroke: 'outline', width: 0.8 },
  { d: circle(0, -40, 14), fill: 'paper', stroke: 'outline', width: O },
  {
    d: 'M-15.6 -40C-17 -54 -8 -57.6 0 -57.6C8 -57.6 17 -54 15.6 -40Q15.4 -32 14.2 -26.6L12 -36Q8.6 -44.4 2 -46.4Q-3.6 -42 -9.4 -44Q-12.4 -40 -13 -34L-14 -26.6Q-15.8 -33 -15.6 -40Z',
    fill: 'fxBlack',
    stroke: 'fxGrey',
    width: 1,
  },
  { d: 'M13.4 -34Q16.6 -26 13.2 -17.6', stroke: 'fxBlack', width: 2.2 },
  { d: 'M-9.4 -52.6Q-3 -55.6 4.4 -54.4', stroke: 'fxGrey', width: 1.4, opacity: 0.8 },
  { d: circle(7.4, -32.6, 0.7), fill: 'outline' },
];

/**
 * The killing intent: a flame of curling tongues standing round the body, its
 * base rounded under it and melting into a soft glow (no hard bottom edge).
 * The outline runs only round the tongues, not along the base.
 */
const INTENT_A =
  'M-28 20C-40 8 -38 -12 -31 -28Q-28 -20 -23 -22Q-24 -36 -19 -46Q-15 -34 -10 -32Q-8 -46 -3 -56Q1 -42 5 -34Q9 -44 13 -50Q15 -38 18 -30Q23 -36 27 -42Q30 -30 29 -20C38 -6 40 10 28 20Q15 26 0 26Q-15 26 -28 20Z';
const INTENT_B =
  'M-29 20C-40 6 -39 -12 -33 -27Q-29 -21 -25 -24Q-24 -38 -19 -48Q-15 -36 -10 -33Q-7 -45 -1 -52Q3 -42 6 -35Q10 -46 14 -54Q17 -40 19 -31Q24 -34 28 -38Q31 -28 31 -18C39 -4 38 10 29 20Q15 26 0 26Q-15 26 -29 20Z';
const INTENT_A_EDGE =
  'M-38 -4C-38 -14 -35 -21 -31 -28Q-28 -20 -23 -22Q-24 -36 -19 -46Q-15 -34 -10 -32Q-8 -46 -3 -56Q1 -42 5 -34Q9 -44 13 -50Q15 -38 18 -30Q23 -36 27 -42Q30 -30 29 -20C34 -14 37 -8 38 -2';
const INTENT_B_EDGE =
  'M-38 -4C-38 -14 -36 -20 -33 -27Q-29 -21 -25 -24Q-24 -38 -19 -48Q-15 -36 -10 -33Q-7 -45 -1 -52Q3 -42 6 -35Q10 -46 14 -54Q17 -40 19 -31Q24 -34 28 -38Q31 -28 31 -18C35 -12 37 -6 37 0';
/** Her dark aura, rising behind her like smoke. */
const MENACE_A = 'M-26 0C-34 -20 -27 -40 -21 -56C-18 -46 -14 -48 -12 -64C-6 -56 -2 -66 0 -80C4 -66 8 -62 12 -70C14 -56 18 -54 22 -62C27 -42 34 -22 26 0Z';
const MENACE_B = 'M-27 0C-32 -22 -29 -38 -23 -60C-19 -48 -13 -52 -10 -68C-5 -58 0 -62 2 -76C6 -64 9 -60 14 -66C15 -54 20 -50 24 -58C28 -40 33 -20 27 0Z';

const intent = (d: string, edge: string): Shape[] => [
  { d: ellipse(0, -8, 48, 40), fill: 'softRed', opacity: 0.7 },
  { d, fill: 'fxRed', opacity: 0.42 },
  { d: place(d, 0, 4, 0.72), fill: 'fxOrange', opacity: 0.28 },
  { d: ellipse(0, 18, 40, 10), fill: 'softRed', opacity: 0.8 },
  { d: edge, stroke: 'fxOrange', width: 1.3, opacity: 0.85 },
  { d: place(edge, 0, 4, 0.72), stroke: 'fxGold', width: 0.8, opacity: 0.5 },
];
const menace = (d: string): Shape[] => [
  { d: ellipse(0, -36, 40, 50), fill: 'softPurple', opacity: 0.8 },
  { d, fill: 'fxPurple', opacity: 0.55 },
  { d: place(d, 0, -6, 0.74), fill: 'glowBlack', opacity: 0.5 },
  { d, stroke: 'fxPurple', width: 1.4 },
  { d: place(d, 0, -4, 0.62), stroke: 'fxPink', width: 0.9, opacity: 0.45 },
];

// ── The big wheel ─────────────────────────────────────────────────────────

const r2 = (v: number): number => Math.round(v * 100) / 100;
const polar = (r: number, deg: number): string => `${r2(r * Math.cos((deg * Math.PI) / 180))} ${r2(r * Math.sin((deg * Math.PI) / 180))}`;
let spokes = '';
let struts = '';
for (let i = 0; i < 8; i++) {
  spokes += `M${polar(7, i * 45 + 22.5)}L${polar(78, i * 45 + 22.5)}`;
}
for (let i = 0; i < 24; i++) struts += `M${polar(78, i * 15)}L${polar(88, i * 15 + 7.5)}L${polar(78, i * 15 + 15)}`;
const WHEEL_SPOKES = spokes;
const WHEEL_STRUTS = struts;
/** Every third bulb round the rim, starting at `from`. */
function bulbs(from: number, r = 4.4): string {
  let d = '';
  for (let i = from; i < 24; i += 3) {
    const a = ((i * 15 + 7.5) * Math.PI) / 180;
    d += circle(r2(88 * Math.cos(a)), r2(88 * Math.sin(a)), r);
  }
  return d;
}
/** A gondola cabin hanging from its pivot at the origin: roof at 14, floor at 55. */
const CAB_BODY = 'M-17 14H17V51Q17 55 13 55H-13Q-17 55 -17 51Z';
const CAB_FRAME = 'M-17 14H17V51Q17 55 13 55H-13Q-17 55 -17 51ZM-12 19V38H12V19Z';
const cab = (paint: 'fxRed' | 'fxBlue' | 'fxGold'): Shape[] => [
  { d: 'M0 0V9', stroke: 'metal', width: 2.2 },
  { d: CAB_BODY, fill: paint, stroke: 'outline', width: O },
  { d: 'M-12 19H12V38H-12Z', fill: 'glowGold', opacity: 0.85 },
  { d: 'M-12 19H12V38H-12Z', stroke: 'outline', width: 1.1 },
  { d: 'M10 39H17V51Q17 55 13 55H10Z', fill: 'outline', opacity: 0.2 },
  { d: 'M-18.6 14Q0 3 18.6 14Z', fill: paint, stroke: 'outline', width: 1.4 },
  { d: circle(0, 0, 2), fill: 'metal', stroke: 'outline', width: 0.9 },
];

// ── The tipsy fighter ─────────────────────────────────────────────────────

/** A braid: five plaited lobes narrowing downward from the origin. */
const BRAID =
  'M-4 0Q-6.4 4 -4.6 7Q-6.6 11 -4.4 15Q-6.2 19 -4.2 23Q-5.6 27 -3.6 31Q-4.4 34 -2.4 37H2.4Q4.4 34 3.6 31Q5.6 27 4.2 23Q6.2 19 4.4 15Q6.6 11 4.6 7Q6.4 4 4 0Z';
/** The ghost's sheet: a dome, falling to a ragged hem. */
const GHOST = 'M-18 -6Q-18 -30 0 -30Q18 -30 18 -6L20 18L14 14L9 20L4 15L-1 21L-6 15L-11 20L-15 14L-20 18Z';

// ── The last school backpack ──────────────────────────────────────────────

/** The scrum's dust cloud, its foot on the ground at the origin. */
const MOB_LUMPS: readonly (readonly [number, number, number])[] = [
  [-26, -16, 16],
  [-8, -26, 19],
  [14, -24, 18],
  [30, -12, 14],
  [0, -10, 20],
  [-36, -6, 9],
  [38, -4, 9],
];
const mobCloud = (grow: number): string => MOB_LUMPS.map(([x, y, r]) => circle(x, y, r + grow)).join('');
const MOB_CLOUD = mobCloud(0);
function mob(seed: number): Shape[] {
  const j = seed === 0 ? 1 : -1;
  return [
    { d: ellipse(0, -1, 46, 4), fill: 'softBlack', opacity: 0.5 },
    { d: mobCloud(1.6), fill: 'outline' },
    { d: MOB_CLOUD, fill: 'fxGrey' },
    { d: place(MOB_CLOUD, 0, -4, 0.8), fill: 'paper', opacity: 0.55 },
    { d: `M${-30 + 4 * j} -30L${-40 + 6 * j} -48M${24 - 4 * j} -36L${34} ${-54 + 4 * j}M${4 * j} -42L${-4 * j} -60M38 -14L54 ${-22 - 4 * j}`, stroke: 'outline', width: 3.6 },
    { d: `M${-30 + 4 * j} -30L${-40 + 6 * j} -48M${24 - 4 * j} -36L${34} ${-54 + 4 * j}M${4 * j} -42L${-4 * j} -60M38 -14L54 ${-22 - 4 * j}`, stroke: 'paper', width: 2 },
    { d: circle(-40 + 6 * j, -49, 3.6) + circle(34, -55 + 4 * j, 3.6) + circle(-4 * j, -61, 3.6) + circle(55, -22 - 4 * j, 3.4), fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: `M${-50 + 8 * j} -38H${-38 + 8 * j}L${-36 + 8 * j} -28H${-52 + 8 * j}Z`, fill: 'fxPurple', stroke: 'outline', width: 1.2 },
    { d: `M${-48 + 8 * j} -38Q${-44 + 8 * j} -46 ${-40 + 8 * j} -38`, stroke: 'outline', width: 1.2 },
    { d: circle(-18 - 4 * j, -34, 5) + circle(-12 - 4 * j, -37, 5) + circle(18 + 4 * j, -38, 5) + circle(24 + 4 * j, -35, 5), fill: 'fxPurple', stroke: 'outline', width: 1.1 },
    { d: `M${-56} ${-10 + 4 * j}L-48 -12M56 ${-34 + 4 * j}L48 -30M-20 -58L-16 -50M20 -60L16 -52`, stroke: 'fxWhite', width: 1.4 },
  ];
}
/** Five round petals about the origin. */
const PETALS = [0, 72, 144, 216, 288]
  .map((deg) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return circle(Math.round(11 * Math.cos(a) * 100) / 100, Math.round(11 * Math.sin(a) * 100) / 100, 8.6);
  })
  .join('');
function daughter(pack: boolean): Shape[] {
  return [
    { d: ellipse(0, -1, 11, 2), fill: 'softBlack', opacity: 0.5 },
    ...(pack ? [{ d: 'M-15 -31Q-15 -33 -13 -33H13Q15 -33 15 -31V-13Q15 -11 13 -11H-13Q-15 -11 -15 -13Z', fill: 'fxRed', stroke: 'outline', width: O } as Shape] : []),
    { d: 'M-5.4 -7V-0.6H-1.6V-7ZM1.6 -7V-0.6H5.4V-7Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: ellipse(-3.6, -0.6, 3, 1.6) + ellipse(3.6, -0.6, 3, 1.6), fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: 'M-10.4 -6Q-11.4 -16 -7 -22H7Q11.4 -16 10.4 -6Q0 -4 -10.4 -6Z', fill: 'fxCyan', stroke: 'outline', width: O },
    { d: 'M-7 -10Q0 -8 7 -10', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
    ...(pack ? [{ d: 'M-6 -22L-7.6 -11M6 -22L7.6 -11', stroke: 'fxRed', width: 2.4 } as Shape] : []),
    { d: circle(0, -31, 11), fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-12.4 -30C-13.4 -42 -6 -45.6 0 -45.6C6 -45.6 13.4 -42 12.4 -30L10.4 -23.6Q9.4 -33 4 -36.4Q0 -33.4 -4 -36.4Q-9.4 -33 -10.4 -23.6Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: circle(8, -40, 2.4), fill: 'fxPink', stroke: 'outline', width: 0.8 },
    { d: circle(8, -40, 1), fill: 'fxGold' },
    { d: 'M-7.4 -29Q-5 -32 -2.6 -29M2.6 -29Q5 -32 7.4 -29', stroke: 'outline', width: 1.4 },
    { d: ellipse(-7, -25.6, 2.2, 1.3) + ellipse(7, -25.6, 2.2, 1.3), fill: 'fxPink', opacity: 0.6 },
    { d: 'M-3 -24Q0 -21 3 -24Z', fill: 'mouth', stroke: 'outline', width: 0.9 },
  ];
}

const sprites = {
  // ── The mind reader ───────────────────────────────────────────────────────

  /**
   * Worn by the mind reader: a mop of blond hair, side-parted, its locks falling
   * to just above the eyes, one cowlick standing up; and a green shop apron tied
   * low round its middle, a name tag pinned on.
   */
  p37ReaderWear: [
    { d: 'M19.6 17Q26 17.4 28.6 22.6M19.6 17Q25.4 13.6 29.4 15.4', stroke: 'outline', width: 3.6 },
    { d: 'M19.6 17Q26 17.4 28.6 22.6M19.6 17Q25.4 13.6 29.4 15.4', stroke: 'fxGreen', width: 1.8 },
    { d: APRON, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: 'M7 19Q14 18.4 19.5 16.5L17.4 26.4Q12 27.4 7 27.7Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-6.6 21.4H6.6V26.6H-6.6Z', stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: APRON_BAND, fill: 'fxGreen', stroke: 'outline', width: 1.2 },
    { d: 'M-15.6 19.6H-8.6V23.6H-15.6Z', fill: 'paper', stroke: 'outline', width: 0.9 },
    { d: 'M-14.4 21.6H-9.8', stroke: 'outline', width: 0.7, opacity: 0.6 },
    { d: 'M-4 -32.6C-6.6 -42 1 -47.6 7.4 -45C2.6 -43 1.4 -38.4 3.4 -33.6Z', fill: 'fxGold', stroke: 'outline', width: 1.4 },
    {
      d: 'M-25 -6C-28 -22 -18 -34.4 -2 -34.4C14 -34.4 27.6 -25 25 -6L21.4 -12.4L18.6 -9L15.6 -17.6L9.4 -12.6L5.4 -19.6L-1.8 -13.4L-6 -20.4L-13 -14.6L-16 -20.6L-22.2 -10.6Z',
      fill: 'fxGold',
      stroke: 'outline',
      width: O,
    },
    { d: 'M25 -6C27.6 -25 15 -33.6 5 -34.2C15 -30 21 -22.4 21.4 -12.4Z', fill: 'fxOrange', opacity: 0.45 },
    { d: 'M-6 -20.4L-3.4 -28.6M5.4 -19.6L7.4 -27.4M15.6 -17.6L16.8 -24.4M-16 -20.6L-13.6 -26.6', stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: 'M-16 -27.4Q-9 -32 -1 -31.6M-19.6 -21.6Q-16.4 -25.4 -11.4 -26.6', stroke: 'fxWhite', width: 1.3, opacity: 0.75 },
  ],

  // ── The big boss ──────────────────────────────────────────────────────────

  /** The big boss: round, short dark hair, round glasses glaring white, mouth a flat line. */
  p37Boss: [...BOSS_BODY, { d: 'M-4.4 13.4H4.4', stroke: 'eye', width: 1.7 }],
  /** The same boss caught out: lips pursed in a whistle, a fat drop of sweat. */
  p37BossWhistle: [
    ...BOSS_BODY,
    { d: circle(3, 13.6, 2.3), fill: 'mouth', stroke: 'eye', width: 1.3 },
    { d: 'M27 -16C24.6 -12.6 24.6 -9.6 27 -8.8C29.4 -9.6 29.4 -12.6 27 -16Z', fill: 'drop', stroke: 'outline', width: 1 },
    { d: 'M-21 6.6L-15 7.6M-21.6 9.8L-15.6 10.2', stroke: 'fxPink', width: 1.4, opacity: 0.7 },
  ],
  /** The boss's fist, knuckles forward. */
  p37BossFist: [
    { d: FIST, fill: 'body', stroke: 'outline', width: O },
    { d: 'M-9 2Q0 7.6 11 4.6Q11.4 8.6 7 9L-4 9Q-9 9 -9 4Z', fill: 'outline', opacity: 0.2 },
    { d: FIST_CREASE, stroke: 'outline', width: 1.1 },
    { d: FIST_THUMB, fill: 'body', stroke: 'outline', width: 1.2 },
    { d: 'M-5 -7.6Q0 -8.6 5 -7.6', stroke: 'paper', width: 1.4, opacity: 0.55 },
  ],
  /** The smear behind a fast fist: a bar of light 40 long ending at the origin. Stretch with `sx`. */
  p37Smear: [
    { d: 'M-40 -2Q-20 -9 0 -11V11Q-20 9 -40 2Z', fill: 'softWhite', opacity: 0.8 },
    { d: 'M-40 -0.6Q-20 -4.4 0 -5.4V5.4Q-20 4.4 -40 0.6Z', fill: 'beamWhite' },
  ],

  // ── The target behind ─────────────────────────────────────────────────────

  /**
   * A training dummy dressed as a scientist, standing on a post: white lab coat
   * with pens in the pocket, a sack head with stitched mouth, wild grey hair and
   * round goggles. Its origin is the foot of the post.
   */
  p37LabDummy: [
    { d: ellipse(0, -1.6, 13, 3.4), fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: 'M-2.2 -2V-24H2.2V-2Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-15.6 -21.6Q-18 -40 -12 -48.4Q0 -53.6 12 -48.4Q18 -40 15.6 -21.6Q0 -17.6 -15.6 -21.6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M5 -51.6Q12 -49.6 12 -48.4Q18 -40 15.6 -21.6Q10 -20.2 5 -19.8Z', fill: 'outline', opacity: 0.14 },
    { d: 'M0 -51.4L-5.4 -41L0 -19.6M0 -51.4L5.4 -41L0 -19.6', stroke: 'outline', width: 1.3 },
    { d: 'M-12.4 -36H-6.4V-31H-12.4Z', stroke: 'outline', width: 1 },
    { d: 'M-11.4 -36V-39.6M-9.4 -36V-40.4M-7.4 -36V-38.8', stroke: 'fxRed', width: 1.3 },
    { d: circle(0, -59, 10), fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M4 -67Q10 -64 10 -58Q9 -52 4 -50Q8 -55 7.6 -59.6Q7.4 -64 4 -67Z', fill: 'outline', opacity: 0.15 },
    { d: 'M-11.4 -61L-15.6 -67L-9.4 -65L-8.4 -72.4L-3.2 -67L0 -74.6L3.4 -67L8.4 -72L9.6 -65L15.6 -67L11.4 -61Q0 -69 -11.4 -61Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M-10.4 -59.6H10.4', stroke: 'fxBlack', width: 2.2 },
    { d: circle(-4.6, -59.6, 3.8) + circle(4.6, -59.6, 3.8), fill: 'fxCyan', stroke: 'outline', width: 1.3 },
    { d: circle(-5.6, -60.8, 1.1) + circle(3.6, -60.8, 1.1), fill: 'fxWhite' },
    { d: 'M-4.4 -52.6H4.4M-3 -54V-51.2M0 -54V-51.2M3 -54V-51.2', stroke: 'outline', width: 0.9 },
  ],

  // ── The wife and her rule ─────────────────────────────────────────────────

  /**
   * The wife at her most frightening: the upper half of her face in shadow,
   * eyes curved shut in a smile that shines white out of the dark, a wide
   * bright grin. Origin at her feet.
   */
  p37WifeScary: [
    ...WIFE,
    { d: 'M-13.4 -44.4Q0 -48.6 13.4 -44.4L13.8 -36.4Q0 -33.6 -13.8 -36.4Z', fill: 'fxPurple', opacity: 0.6 },
    { d: 'M-9.4 -37.6Q-6.2 -42 -3 -37.6M3 -37.6Q6.2 -42 9.4 -37.6', stroke: 'fxWhite', width: 1.7 },
    { d: 'M-6.6 -32Q0 -25 6.6 -32Q0 -29.6 -6.6 -32Z', fill: 'mouth', stroke: 'outline', width: 1.1 },
  ],
  /** The wife warm again: eyes shut in an easy smile, pink cheeks. */
  p37WifeWarm: [
    ...WIFE,
    { d: 'M-9.4 -37.6Q-6.2 -41.4 -3 -37.6M3 -37.6Q6.2 -41.4 9.4 -37.6', stroke: 'outline', width: 1.6 },
    { d: ellipse(-8.6, -33.4, 2.8, 1.6) + ellipse(8.6, -33.4, 2.8, 1.6), fill: 'fxPink', opacity: 0.55 },
    { d: 'M-4.4 -31.6Q0 -28 4.4 -31.6', stroke: 'outline', width: 1.3 },
  ],
  /** Her dark aura, two drawings to flick between. Origin at her feet. */
  p37MenaceA: menace(MENACE_A),
  p37MenaceB: menace(MENACE_B),
  /** The killing intent round the hero, two drawings to flick between. Centred on the body. */
  p37IntentA: intent(INTENT_A, INTENT_A_EDGE),
  p37IntentB: intent(INTENT_B, INTENT_B_EDGE),
  /** A soft purple haze behind the wife: her world darkening, lavender rather than grey on a pale page. */
  p37WifeVeil: [
    { d: ellipse(0, 0, 100, 90), fill: 'softPurple', opacity: 0.55 },
    { d: ellipse(0, 10, 60, 56), fill: 'softPurple', opacity: 0.5 },
  ],
  /** A red-hot glow round a fist about to strike in earnest. */
  p37FistGlow: [
    { d: circle(0, 0, 15), fill: 'glowRed' },
    { d: circle(0, 0, 8), stroke: 'fxRed', width: 1.2, opacity: 0.6 },
  ],
  /**
   * The household rule, hung on a nail: a little wooden plaque with a knife
   * crossed out in red. Origin at the nail.
   */
  p37RulePlaque: [
    { d: 'M0 0L-12 10M0 0L12 10', stroke: 'outline', width: 1.1 },
    { d: 'M-15.4 9H15.4V41.4H-15.4Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M8 9H15.4V41.4H8Z', fill: 'outline', opacity: 0.12 },
    { d: 'M-12 12.4H12V38H-12Z', stroke: 'wood', width: 1.3 },
    { d: 'M-7.4 31L5.4 17.6L8.4 18.8L-4.2 32.2Z', fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M-7.4 31L-10.6 34.4L-8.4 36.4L-4.2 32.2Z', fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: circle(0, 25.4, 10.4), stroke: 'fxRed', width: 2.8 },
    { d: 'M-7.4 18L7.4 32.8', stroke: 'fxRed', width: 2.8 },
    { d: circle(0, 0, 1.7), fill: 'metal', stroke: 'outline', width: 0.8 },
  ],
  /** A hand with a finger cocked against the thumb, ready to flick (towards +x). */
  p37FlickReady: [
    { d: ellipse(0, 0, 4.8, 5.2), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M2.6 -3.4Q8.6 -5.4 8 -0.4Q7 2.6 3.4 1.4', fill: 'body', stroke: 'outline', width: 1.3 },
    { d: circle(6.4, 0.8, 1.4), fill: 'body', stroke: 'outline', width: 1 },
  ],
  /** The same hand just after the flick, the finger snapped straight. */
  p37FlickDone: [
    { d: 'M2.6 -2.4H10.6Q12.4 -0.6 10.6 1.2H2.6Z', fill: 'body', stroke: 'outline', width: 1.3 },
    { d: ellipse(0, 0, 4.8, 5.2), fill: 'body', stroke: 'outline', width: 1.4 },
  ],

  // ── The fun-park brawl ────────────────────────────────────────────────────

  /**
   * The big wheel itself, radius 88 about its hub: a double rim braced with
   * struts, eight spokes, a ring of light bulbs in three colours. Turn it with
   * `rot`; the bulbs go round with it.
   */
  p37Wheel: [
    { d: circle(0, 0, 92), stroke: 'softGold', width: 10, opacity: 0.45 },
    { d: circle(0, 0, 88) + circle(0, 0, 78), stroke: 'outline', width: 4.2 },
    { d: circle(0, 0, 88) + circle(0, 0, 78), stroke: 'metal', width: 2.2 },
    { d: WHEEL_STRUTS, stroke: 'metal', width: 1.2, opacity: 0.85 },
    { d: WHEEL_SPOKES, stroke: 'outline', width: 3 },
    { d: WHEEL_SPOKES, stroke: 'metal', width: 1.5 },
    { d: bulbs(0), fill: 'glowGold' },
    { d: bulbs(1), fill: 'glowPink' },
    { d: bulbs(2), fill: 'glowCyan' },
    { d: bulbs(0, 1.3) + bulbs(1, 1.3) + bulbs(2, 1.3), fill: 'fxWhite' },
    { d: circle(0, 0, 12), fill: 'glowGold', opacity: 0.8 },
    { d: circle(0, 0, 7), fill: 'metalShade', stroke: 'outline', width: 1.4 },
    { d: circle(-1.6, -1.6, 2.4), fill: 'metal' },
  ],
  /** The wheel's A-frame legs and boarding deck. Origin at the hub; the deck is 136 below. */
  p37WheelStand: [
    { d: 'M-6 0L-50 136M6 0L50 136', stroke: 'outline', width: 6 },
    { d: 'M-6 0L-50 136M6 0L50 136', stroke: 'metalShade', width: 3.6 },
    { d: 'M-24 74H24M-36 110H36M-20 74L36 110M20 74L-36 110', stroke: 'metalShade', width: 1.6, opacity: 0.9 },
    { d: 'M-62 130H62V137H-62Z', fill: 'wood', stroke: 'outline', width: 1.4 },
    { d: 'M-60 132.4H60', stroke: 'woodLight', width: 1, opacity: 0.7 },
  ],
  /** A gondola with its lights on, hanging from its pivot at the origin. Colour by drawing. */
  p37CabRed: cab('fxRed'),
  p37CabBlue: cab('fxBlue'),
  p37CabGold: cab('fxGold'),
  /** The gondola it crashes into, from behind: the dark inside of the cabin. */
  p37CabBack: [
    { d: CAB_BODY, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: CAB_BODY, fill: 'outline', opacity: 0.45 },
  ],
  /** The same gondola's front: roof, frame and lower panel, the window open so what is inside shows. */
  p37CabFront: [
    { d: 'M0 0V9', stroke: 'metal', width: 2.2 },
    { d: CAB_FRAME, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: 'M10 39H17V51Q17 55 13 55H10Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-18.6 14Q0 3 18.6 14Z', fill: 'fxGreen', stroke: 'outline', width: 1.4 },
    { d: 'M-12 8.6Q0 4.6 12 8.6', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
    { d: 'M-11 44H11', stroke: 'fxWhite', width: 1, opacity: 0.4 },
    { d: circle(0, 0, 2), fill: 'metal', stroke: 'outline', width: 0.9 },
  ],
  /** The same front, smashed: the window frame bent and a crack across the panel. */
  p37CabFrontBent: [
    { d: 'M0 0V9', stroke: 'metal', width: 2.2 },
    { d: CAB_FRAME, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: 'M10 39H17V51Q17 55 13 55H10Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-18.6 14Q-2 2 18.6 16Z', fill: 'fxGreen', stroke: 'outline', width: 1.4 },
    { d: 'M-8 41L-3 46L-6 49L1 53M4 40L7 44', stroke: 'outline', width: 1.1 },
    { d: 'M-17 18L-11 22M17 20L12 23', stroke: 'fxWhite', width: 1.3, opacity: 0.8 },
    { d: circle(0, 0, 2), fill: 'metal', stroke: 'outline', width: 0.9 },
  ],

  /**
   * The bomber: a tall, heavy rival, short dark hair, a stubbly beard, a scar
   * on his cheek, a hard stare; olive trousers studded with steel beads, white
   * high-tops. Faces left. Origin at his feet.
   */
  p37Bomber: [
    { d: ellipse(0, -1.4, 20, 3), fill: 'softBlack', opacity: 0.6 },
    { d: 'M-15 -6Q-15 -1 -8 -1H-2V-8ZM15 -6Q15 -1 8 -1H2V-8Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: 'M-19 -28Q-20 -10 -15 -6H15Q20 -10 19 -28Z', fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M-1 -24V-7', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: circle(-13, -22, 1.3) + circle(-13, -17, 1.3) + circle(13, -22, 1.3) + circle(13, -17, 1.3) + circle(-9, -24, 1.3) + circle(9, -24, 1.3), fill: 'metal', stroke: 'outline', width: 0.6 },
    { d: ellipse(0, -48, 23, 25), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M12 -68Q24 -58 22 -44Q20 -30 8 -25Q18 -36 17 -48Q16 -60 12 -68Z', fill: 'outline', opacity: 0.18 },
    { d: 'M-22 -54Q-24 -72 -4 -74Q18 -76 22 -56Q16 -64 6 -65L2 -69L-2 -64Q-14 -66 -22 -54Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: 'M-16 -40Q-12 -27 0 -25Q12 -27 16 -40Q12 -33 6 -33Q0 -35 -6 -33Q-12 -33 -16 -40Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.9, opacity: 0.9 },
    { d: 'M-17 -52L-6 -49M2 -49L12 -52', stroke: 'outline', width: 2.6 },
    { d: 'M-14 -46.6H-8M2 -46.6H8', stroke: 'eye', width: 2.4 },
    { d: 'M-6 -35.4H3', stroke: 'fxGrey', width: 1.6 },
    { d: 'M10 -46L15 -40M11.6 -43.6L13.6 -44.6M13 -41.6L15 -42.6', stroke: 'fxPink', width: 1.1 },
    { d: 'M-15 -62Q-6 -68 6 -67', stroke: 'fxGrey', width: 1.4, opacity: 0.8 },
  ],
  /** The bomber squashed into the gondola beside it, small: shaking a fist. Origin at his centre. */
  p37BomberMad: [
    { d: ellipse(0, 0, 23, 25), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-22 -6Q-24 -24 -4 -26Q18 -28 22 -8Q16 -16 6 -17L2 -21L-2 -16Q-14 -18 -22 -6Z', fill: 'fxBlack', stroke: 'fxGrey', width: 1 },
    { d: 'M-16 8Q-12 21 0 23Q12 21 16 8Q12 15 6 15Q0 13 -6 15Q-12 15 -16 8Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: 'M-17 -6L-6 -1M2 -1L12 -6', stroke: 'outline', width: 2.6 },
    { d: 'M-12 2a1.6 1.6 0 1 0 1.6 -1.6M4 2a1.6 1.6 0 1 0 1.6 -1.6', stroke: 'eye', width: 1.4 },
    { d: 'M-6 12Q0 9 6 12', stroke: 'fxGrey', width: 1.6 },
    { d: 'M10 2L15 8', stroke: 'fxPink', width: 1.1 },
  ],
  /** His armoured gauntlet, knuckles to -x, a rocket nozzle on the back of the wrist. */
  p37Gauntlet: [
    { d: 'M8 -6H18L21 -8V8L18 6H8Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: place(FIST, 0, 0, -1.05, 1.05), fill: 'metal', stroke: 'outline', width: O },
    { d: place(FIST_CREASE, 0, 0, -1.05, 1.05), stroke: 'outline', width: 1.1 },
    { d: place(FIST_THUMB, 0, 0, -1.05, 1.05), fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M-3 -9.6V9.6M3 -9.6V9.6', stroke: 'metalShade', width: 1.4 },
    { d: 'M-6 -7Q0 -9 6 -7', stroke: 'fxWhite', width: 1.4, opacity: 0.7 },
    { d: 'M8 -4H16V4H8Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: 'M9 -2H15M9 0.6H15M9 3H15', stroke: 'fxGold', width: 0.8 },
  ],
  /** Rocket flame from the gauntlet's nozzle, streaming to +x. Two to flick between. */
  p37JetA: [
    { d: 'M0 -9Q22 -7 46 0Q22 7 0 9Z', fill: 'softOrange' },
    { d: 'M0 -6Q16 -5 34 0Q16 5 0 6Z', fill: 'glowOrange' },
    { d: 'M0 -3Q9 -2 18 0Q9 2 0 3Z', fill: 'fxWhite' },
  ],
  p37JetB: [
    { d: 'M0 -10Q20 -9 40 -1Q22 8 0 8Z', fill: 'softOrange' },
    { d: 'M0 -6Q14 -6 30 1Q16 5 0 6Z', fill: 'glowOrange' },
    { d: 'M0 -3Q8 -3 15 0Q8 2 0 3Z', fill: 'fxWhite' },
  ],
  /** A bouncing ball bomb: red, a white band, a little lamp. */
  p37Ball: [
    { d: circle(0, 0, 4.6), fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-4.4 -1.2Q0 1 4.4 -1.2V1Q0 3.2 -4.4 1Z', fill: 'paper' },
    { d: circle(0, -4.6, 1.4), fill: 'fxGold', stroke: 'outline', width: 0.7 },
    { d: 'M-2.6 -2.6Q-1.6 -3.6 -0.4 -3.8', stroke: 'fxWhite', width: 0.9, opacity: 0.8 },
  ],
  /** The same, its lamp blinking. */
  p37BallLit: [
    { d: circle(0, -4.6, 5), fill: 'glowRed' },
    { d: circle(0, 0, 4.6), fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-4.4 -1.2Q0 1 4.4 -1.2V1Q0 3.2 -4.4 1Z', fill: 'paper' },
    { d: circle(0, -4.6, 1.5), fill: 'fxWhite', stroke: 'outline', width: 0.7 },
  ],
  /** A blast: orange haze, white-hot heart, a hard jagged rim. Let it grow and fade as a particle. */
  p37Blast: [
    { d: circle(0, 0, 22), fill: 'softOrange' },
    { d: circle(0, 0, 15), fill: 'glowOrange' },
    { d: 'M0 -14L4 -7L12 -10L9 -2L15 3L7 5L8 13L1 8L-6 14L-6 6L-14 4L-8 -2L-12 -10L-4 -7Z', fill: 'fxGold', stroke: 'fxRed', width: 1.2, opacity: 0.9 },
    { d: circle(0, 0, 5), fill: 'fxWhite' },
  ],
  /** A sliver of broken glass. */
  p37Shard: [{ d: 'M-2 -3L2.6 -1L0.6 3.4Z', fill: 'fxWhite', stroke: 'fxCyan', width: 0.7, opacity: 0.9 }],
  /** Night over the fun-park: a soft dark-blue sky with a warm glow low down, fading at every edge. */
  p37Night: [
    { d: ellipse(0, 0, 200, 150), fill: 'softBlue', opacity: 0.5 },
    { d: ellipse(0, 40, 180, 70), fill: 'softPurple', opacity: 0.35 },
  ],
  /** A dizzy swirl over a head. */
  p37Swirl: [{ d: 'M0 0a2 2 0 1 1 2 2a4 4 0 1 1 -4 -4a6 6 0 1 1 6 6', stroke: 'fxWhite', width: 1.3 }],

  // ── The tipsy fighter ─────────────────────────────────────────────────────

  /**
   * Worn by the tipsy fighter: a cap of red hair parted in the middle with a
   * short fringe and a bun on top; and the hem of a white jacket with pink
   * trim and knotted buttons round its middle.
   */
  p37TipsyWear: [
    { d: 'M-21 15.4Q0 20.4 21 15.4L18.6 25.6Q0 29 -18.6 25.6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-21 15.4Q0 20.4 21 15.4L20.6 18Q0 23 -20.6 18Z', fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: 'M-1 18.6L-1.6 28.4', stroke: 'outline', width: 0.9, opacity: 0.5 },
    { d: 'M-4.6 22.4H2.6M-4.6 25.4H2.6', stroke: 'fxPink', width: 1.4 },
    { d: 'M8 18.6Q14 18 18.6 17L17 26.4Q12 27.4 8 27.8Z', fill: 'outline', opacity: 0.12 },
    { d: circle(0, -36, 7.6), fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: 'M-5 -40Q0 -44 5 -40', stroke: 'fxWhite', width: 1.2, opacity: 0.55 },
    { d: 'M-7 -30.4H7', stroke: 'fxPink', width: 2.4 },
    {
      d: 'M-25 -6C-28 -22 -17 -32.6 0 -32.6C17 -32.6 28 -22 25 -6L21.4 -11.6Q18 -19 9 -21L5 -17L1 -22.6L-0.6 -22.6L-5 -17L-9 -21Q-18 -19 -21.4 -11.6Z',
      fill: 'fxRed',
      stroke: 'outline',
      width: O,
    },
    { d: 'M25 -6C27.6 -23 16 -32 6 -32.4C15 -28 20.6 -21 21.4 -11.6Z', fill: 'fxBrown', opacity: 0.45 },
    { d: 'M0 -32.6V-22.6M-9 -21L-12 -29M9 -21L12 -29', stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: 'M-17 -25Q-10 -30 -3 -30.4', stroke: 'fxWhite', width: 1.4, opacity: 0.6 },
  ],
  /** The long red braid, hanging from its top at the origin (+y is down the braid). */
  p37Braid: [
    { d: BRAID, fill: 'fxRed', stroke: 'outline', width: 1.4 },
    { d: 'M-3 6Q0 9 3 6M-3 14Q0 17 3 14M-3 22Q0 25 3 22M-2.6 30Q0 33 2.6 30', stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: 'M-2.4 37H2.4V40.4H-2.4Z', fill: 'fxPink', stroke: 'outline', width: 0.9 },
    { d: 'M-1.6 40.4L-2.6 47M0 40.4V48M1.6 40.4L2.6 47', stroke: 'fxRed', width: 1.4 },
  ],
  /** A small brown medicine bottle, cork up. */
  p37Bottle: [
    { d: 'M-5 -4Q-5 -7 -2.4 -7.6V-11H2.4V-7.6Q5 -7 5 -4V9Q5 11 3 11H-3Q-5 11 -5 9Z', fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: 'M-2.4 -11V-13.6H2.4V-11Z', fill: 'woodLight', stroke: 'outline', width: 1 },
    { d: 'M-5 -0.6H5V6H-5Z', fill: 'paper', stroke: 'outline', width: 0.9 },
    { d: ellipse(0, 2.7, 2.4, 1.2), fill: 'fxPink', stroke: 'outline', width: 0.6 },
    { d: 'M-3.4 -4V8', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /**
   * The haunted-house ghost: a white sheet with ragged hem and two dark eye
   * holes, its sheet arms raised to grab. Origin at its middle.
   */
  p37Ghost: [
    { d: GHOST, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M8 -20Q18 -12 18 4L20 18L14 16L10 20Q14 0 8 -20Z', fill: 'fxCyan', opacity: 0.18 },
    { d: ellipse(-6, -10, 3, 4.6) + ellipse(6, -10, 3, 4.6), fill: 'fxBlack' },
    { d: 'M-4 1Q0 -1 4 1Q2 5 0 5Q-2 5 -4 1Z', fill: 'fxBlack' },
    { d: 'M-17 -2Q-25 -6 -27 -14M17 -2Q25 -6 27 -14', stroke: 'outline', width: 4 },
    { d: 'M-17 -2Q-25 -6 -27 -14M17 -2Q25 -6 27 -14', stroke: 'paper', width: 2.2 },
    { d: 'M-12 -22Q-6 -26 0 -26.4', stroke: 'fxCyan', width: 1.2, opacity: 0.5 },
  ],
  /** The same ghost, mouth gaping, a jump scare. */
  p37GhostBoo: [
    { d: GHOST, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M8 -20Q18 -12 18 4L20 18L14 16L10 20Q14 0 8 -20Z', fill: 'fxCyan', opacity: 0.18 },
    { d: 'M-10 -14L-3 -10L-10 -6Z M10 -14L3 -10L10 -6Z', fill: 'fxBlack' },
    { d: ellipse(0, 4, 6.4, 8), fill: 'fxBlack' },
    { d: ellipse(0, 7, 3.4, 3), fill: 'fxRed' },
    { d: 'M-17 -4Q-27 -14 -24 -26M17 -4Q27 -14 24 -26', stroke: 'outline', width: 4 },
    { d: 'M-17 -4Q-27 -14 -24 -26M17 -4Q27 -14 24 -26', stroke: 'paper', width: 2.2 },
  ],
  /** The same ghost, knocked silly: spiral eyes, tongue out. */
  p37GhostDizzy: [
    { d: GHOST, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-8 -10a1.6 1.6 0 1 1 1.6 1.6a3.2 3.2 0 1 1 -3.2 -3.2M4 -10a1.6 1.6 0 1 1 1.6 1.6a3.2 3.2 0 1 1 -3.2 -3.2', stroke: 'fxBlack', width: 1.3 },
    { d: 'M-4 2H4', stroke: 'fxBlack', width: 1.6 },
    { d: 'M0 2Q0 7 2.6 7Q4.6 6 3 2Z', fill: 'fxPink', stroke: 'outline', width: 0.8 },
  ],
  /** A floating will-o'-the-wisp: a little cold blue flame with a tail. */
  p37Wisp: [
    { d: circle(0, 0, 9), fill: 'softCyan' },
    { d: 'M0 -6Q6 -2 5 3Q3 8 -2 7Q-6 5 -5 0Q-3 -1 -2 -6Q-1 -3 0 -6Z', fill: 'glowCyan' },
    { d: circle(0, 2, 2.2), fill: 'fxWhite' },
  ],
  /** A cobweb in a top-left corner, its corner at the origin. */
  p37Web: [
    { d: 'M0 0L34 4M0 0L28 20M0 0L16 30M0 0L4 34M30 3.6Q24 12 25 17.6Q18 21 14 27Q8 28 3.6 30M20 2.4Q16 8 17 12Q12 15 10 19Q6 20 2.4 20M10 1.2Q8 4 8.6 6.4Q6 8 5 10Q3 10 1.2 10', stroke: 'fxWhite', width: 0.8, opacity: 0.55 },
  ],
  /** Low ground mist, purple, fading at every edge. */
  p37Fog: [
    { d: ellipse(0, 0, 150, 18), fill: 'softPurple', opacity: 0.55 },
    { d: ellipse(-60, -4, 60, 10) + ellipse(50, -2, 70, 9), fill: 'softWhite', opacity: 0.12 },
  ],
  /** A hiccup bubble. */
  p37Hic: [
    { d: circle(0, 0, 4), fill: 'softPink', opacity: 0.6 },
    { d: circle(0, 0, 4), stroke: 'fxPink', width: 0.9 },
    { d: 'M-2 -1.6Q-1 -2.6 0.4 -2.6', stroke: 'fxWhite', width: 0.9 },
  ],
  /** The palms' push: a soft round shove of air, ringed. */
  p37Push: [
    { d: circle(0, 0, 16), fill: 'softPink', opacity: 0.7 },
    { d: 'M4 -14Q12 0 4 14M10 -18Q20 0 10 18', stroke: 'fxPink', width: 1.6 },
    { d: 'M4 -14Q12 0 4 14', stroke: 'fxWhite', width: 0.8 },
  ],

  // ── The last school backpack ──────────────────────────────────────────────

  /**
   * A school backpack, the boxy kind with a rounded flap over the front and a
   * gold clasp, glossy red. About 26 across, centred.
   */
  p37Backpack: [
    { d: 'M-12 -13Q-12 -15 -10 -15H10Q12 -15 12 -13V13Q12 15 10 15H-10Q-12 15 -12 13Z', fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M7 -15H10Q12 -15 12 -13V13Q12 15 10 15H7Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-13 -14Q-13 -17 -10 -17H10Q13 -17 13 -14V3Q13 8 8 8H-8Q-13 8 -13 3Z', fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-10 -14Q-6 -15.6 2 -15.4', stroke: 'fxWhite', width: 1.6, opacity: 0.75 },
    { d: 'M-11 -12V2', stroke: 'fxWhite', width: 1.2, opacity: 0.4 },
    { d: 'M-3 6H3V11H-3Z', fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: 'M-1.4 7.6H1.4', stroke: 'outline', width: 0.8 },
    { d: 'M-8 -17V-19.6Q0 -23 8 -19.6V-17', stroke: 'outline', width: 2.4 },
    { d: 'M-8 -17V-19.6Q0 -23 8 -19.6V-17', stroke: 'fxRed', width: 1.2 },
  ],
  /** A display stand under a spotlight: a white plinth, the light falling soft from above. Origin at its foot. */
  p37Stand: [
    { d: 'M-34 -120L-12 -26H12L34 -120Z', fill: 'softWhite', opacity: 0.35 },
    { d: ellipse(0, -1, 24, 4), fill: 'softGold', opacity: 0.7 },
    { d: 'M-14 0V-24H14V0Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M7 0V-24H14V0Z', fill: 'outline', opacity: 0.14 },
    { d: 'M-17 -24H17V-29H-17Z', fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: 'M-9 -14H9V-8H-9Z', fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: 'M-6 -11H6', stroke: 'outline', width: 0.9, opacity: 0.6 },
  ],
  /** The scrum of shoppers fighting over it: a dust cloud with arms, handbags and curly heads poking out. Two to flick between. */
  p37MobA: mob(0),
  p37MobB: mob(1),
  /** The scrum frozen still: everyone staring, mouths open. */
  p37MobStunned: [
    { d: MOB_CLOUD, fill: 'fxGrey', opacity: 0.25 },
    { d: circle(-24, -30, 9) + circle(0, -36, 9.6) + circle(24, -30, 9), fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: circle(-28, -38, 5) + circle(-20, -39, 5) + circle(-4, -44, 5) + circle(4, -45, 5) + circle(20, -39, 5) + circle(28, -38, 5), fill: 'fxPurple', stroke: 'outline', width: 1.1 },
    { d: circle(-27, -30, 1.4) + circle(-21, -30, 1.4) + circle(-3, -36, 1.4) + circle(3, -36, 1.4) + circle(21, -30, 1.4) + circle(27, -30, 1.4), fill: 'eye' },
    { d: ellipse(-24, -25, 1.8, 2.4) + ellipse(0, -31, 1.8, 2.4) + ellipse(24, -25, 1.8, 2.4), fill: 'mouth' },
    { d: 'M-40 0Q-40 -22 -24 -22Q-12 -22 -10 -10Q0 -28 10 -10Q12 -22 24 -22Q40 -22 40 0Z', fill: 'fxPink', stroke: 'outline', width: 1.4 },
  ],
  /** A flower blooming: five soft pink petals, a gold heart. */
  p37Flower: [
    { d: circle(0, 0, 30), fill: 'softPink', opacity: 0.8 },
    { d: PETALS, fill: 'fxPink', stroke: 'outline', width: 1.4 },
    { d: place(PETALS, 0, 0, 0.55), fill: 'fxWhite', opacity: 0.45 },
    { d: circle(0, 0, 5), fill: 'fxGold', stroke: 'outline', width: 1.2 },
    { d: circle(-1.4, -1.4, 1.4), fill: 'fxWhite' },
  ],
  /** A single petal, drifting. */
  p37Petal: [{ d: 'M0 -3Q3 -1 2 2Q0 3.4 -2 2Q-3 -1 0 -3Z', fill: 'fxPink', stroke: 'outline', width: 0.7 }],
  /** The little daughter: short dark hair with a flower clip, eyes shut in a smile, pink cheeks, a sky-blue dress. Origin at her feet. */
  p37Daughter: daughter(false),
  /** The same, the new backpack on her back: straps over her shoulders, its sides showing. */
  p37DaughterPack: daughter(true),
  /** A small hand coming in from the left, holding up a flower. The hand is at the origin. */
  p37OfferFlower: [
    // The stem, rising out of the fist; a leaf; the red bloom.
    { d: 'M1 4Q3 -12 1 -26', stroke: 'fxGreen', width: 1.8 },
    { d: 'M2 -15Q7 -19 9 -15Q6 -13 2 -15Z', fill: 'fxGreen', stroke: 'outline', width: 0.8 },
    { d: 'M-4 -30Q-5 -38 -1 -36Q1 -40 3 -36Q7 -38 6 -30Q1 -25 -4 -30Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-1 -33Q1 -35 3 -33', stroke: 'fxPink', width: 0.9, opacity: 0.8 },
    // A short sleeve cuff, reaching in from the left.
    { d: 'M-18 -4.4Q-12 -5.6 -6.4 -4.6L-6 4.4Q-12 5.4 -18 4.2Z', fill: 'fxCyan', stroke: 'outline', width: 1.2 },
    { d: 'M-17 2.2Q-12 3.2 -7 2.4', stroke: 'outline', width: 0.8, opacity: 0.35 },
    // A small fist closed round the stem: knuckles to the front, thumb wrapped over the top.
    { d: 'M-6.6 -3.4Q-6.4 -6.6 -2 -6.8L3 -6.6Q6.6 -6.2 6.4 -3Q7.8 -1.6 6.4 0.2Q7.8 1.8 6.2 3.4Q6.4 6.4 2.6 6.6L-2.4 6.6Q-6.6 6.4 -6.6 3Z', fill: 'paper', stroke: 'outline', width: 1.3 },
    { d: 'M6.4 -3H2.6M6.4 0.2H2.6M6.2 3.4H2.8', stroke: 'outline', width: 0.9 },
    { d: 'M-4.6 -3.6Q0 -6 4 -4.4Q3.6 -2.2 0.4 -1.8Q-2.4 -1.6 -4.6 -1.2Z', fill: 'paper', stroke: 'outline', width: 1 },
    { d: 'M-5 3.6Q0 6 5.4 4.6', stroke: 'outline', width: 1, opacity: 0.2 },
  ],
  /** A soft golden glow with faint rays fading out: pride after the landing. */
  p37ProudGlow: [
    { d: circle(0, 0, 70), fill: 'softGold', opacity: 0.6 },
    { d: circle(0, 0, 34), fill: 'glowGold', opacity: 0.5 },
    {
      d: [0, 45, 90, 135, 180, 225, 270, 315]
        .map((deg) => `M${polar(16, deg - 4)}L${polar(72, deg - 1.2)}Q${polar(76, deg)} ${polar(72, deg + 1.2)}L${polar(16, deg + 4)}Z`)
        .join(''),
      fill: 'softGold',
      opacity: 0.55,
    },
  ],
  /** The balcony of the floor above: a slab and a rail, seen from below. Origin at the top of the rail, its right end. */
  p37Balcony: [
    { d: 'M-90 10H0V18H-90Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-90 15H0V18H-90Z', fill: 'outline', opacity: 0.15 },
    { d: 'M-88 0H-2M-80 0V10M-60 0V10M-40 0V10M-20 0V10M-4 0V10', stroke: 'outline', width: 3 },
    { d: 'M-88 0H-2M-80 0V10M-60 0V10M-40 0V10M-20 0V10M-4 0V10', stroke: 'metal', width: 1.6 },
    { d: 'M-90 18H0V30H-90Z', fill: 'softBlack', opacity: 0.25 },
  ],
  /** The store floor: a soft warm sheen along the ground, fading at every edge. */
  p37StoreFloor: [
    { d: ellipse(0, 0, 180, 14), fill: 'softGold', opacity: 0.22 },
    { d: ellipse(0, 0, 160, 2.4), fill: 'softWhite', opacity: 0.3 },
  ],

  // ── Thoughts ──────────────────────────────────────────────────────────────

  /** A thought cloud, about 56 across; the trailing puffs run down and to the left. */
  p37Bubble: [
    { d: cloud(1.7), fill: 'outline' },
    { d: cloud(0), fill: 'paper' },
    { d: 'M-18 -6Q-14 -14 -6 -16', stroke: 'fxWhite', width: 1.6, opacity: 0.9 },
  ],
  /** A darker thought: the same cloud, bruise-purple, with a hot pink rim. */
  p37BubbleDark: [
    { d: cloud(1.7), fill: 'outline' },
    { d: cloud(0), fill: 'fxPurple' },
    { d: ellipse(0, 0, 26, 18), fill: 'softBlack', opacity: 0.75 },
    { d: 'M-18 -6Q-14 -14 -6 -16', stroke: 'fxPink', width: 1.6, opacity: 0.8 },
  ],
  /** Pictogram: a straight punch, a fist with speed lines behind it. */
  p37PicPunch: [
    { d: 'M-19 -4.4H-8.4M-21 0H-8.4M-19 4.4H-8.4', stroke: 'fxRed', width: 2 },
    { d: fist(3, 0, 0.85), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: place(FIST_CREASE, 3, 0, 0.85) + place(FIST_THUMB, 3, 0, 0.85), stroke: 'outline', width: 0.9 },
  ],
  /** Pictogram: a low sweeping hook along the ground, under a curved arrow. */
  p37PicSweep: [
    { d: 'M-20 9.6H20', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: 'M-17 -9Q-16 6 3 5.4', stroke: 'fxRed', width: 2.6 },
    { d: 'M2 1L8.4 5.4L2.4 9.8Z', fill: 'fxRed' },
    { d: fist(13, 4, 0.6), fill: 'body', stroke: 'outline', width: 1.2 },
    { d: place(FIST_THUMB, 13, 4, 0.6), stroke: 'outline', width: 0.8 },
  ],
  /** Pictogram: a big overhead swing, a long arcing arrow ending in a fist. */
  p37PicSwing: [
    { d: 'M-17 9Q-18 -14 4 -11', stroke: 'fxRed', width: 2.6 },
    { d: 'M3 -15.4L9.6 -10.6L3.4 -6.4Z', fill: 'fxRed' },
    { d: fist(14, -6, 0.62), fill: 'body', stroke: 'outline', width: 1.2 },
    { d: place(FIST_THUMB, 14, -6, 0.62), stroke: 'outline', width: 0.8 },
    { d: 'M-13 -6L-9 -9M-10 1L-5 0', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  /**
   * Pictogram: the boss's daydream. The little blond mind reader flattened like
   * a pancake under a giant fist, eyes spinning.
   */
  p37PicSquash: [
    { d: 'M-21 11H21', stroke: 'paper', width: 1.1, opacity: 0.7 },
    { d: ellipse(0, 8.4, 15, 3.4), fill: 'body', stroke: 'outline', width: 1.2 },
    { d: 'M-12 6.4L-14.6 3.4L-9.6 5.4L-8 2.6L-5 5.2L-2 2.4L0.6 5.6', fill: 'fxGold', stroke: 'outline', width: 0.9 },
    { d: 'M-5.4 8.2a1.2 1.2 0 1 0 1.2 -1.2M3.4 8.2a1.2 1.2 0 1 0 1.2 -1.2', stroke: 'eye', width: 0.9 },
    { d: fist(0, -6, 1.05), fill: 'body', stroke: 'outline', width: 1.3 },
    { d: place(FIST_CREASE, 0, -6, 1.05) + place(FIST_THUMB, 0, -6, 1.05), stroke: 'outline', width: 0.9 },
    { d: 'M-15 -2L-19 -5M15 -2L19 -5M-17 4L-21 3M17 4L21 3', stroke: 'paper', width: 1.3 },
  ],

  // ── Marks and light ───────────────────────────────────────────────────────

  /** Thought waves picked up like a radio: three arcs facing +x. */
  p37Waves: [
    { d: 'M2 -6Q6 0 2 6M6.4 -10Q12.6 0 6.4 10M11 -14Q19.4 0 11 14', stroke: 'softCyan', width: 4.4 },
    { d: 'M2 -6Q6 0 2 6M6.4 -10Q12.6 0 6.4 10M11 -14Q19.4 0 11 14', stroke: 'fxCyan', width: 1.4 },
  ],
  /** An anger vein: four bent strokes round a point. */
  p37Vein: [
    { d: 'M-6 -1.2Q-1.2 -1.2 -1.2 -6M1.2 -6Q1.2 -1.2 6 -1.2M6 1.2Q1.2 1.2 1.2 6M-1.2 6Q-1.2 1.2 -6 1.2', stroke: 'outline', width: 3.8 },
    { d: 'M-6 -1.2Q-1.2 -1.2 -1.2 -6M1.2 -6Q1.2 -1.2 6 -1.2M6 1.2Q1.2 1.2 1.2 6M-1.2 6Q-1.2 1.2 -6 1.2', stroke: 'fxRed', width: 2.1 },
  ],
  /** A blow landing: a white-hot star of light with a hard rim. */
  p37Impact: [
    { d: circle(0, 0, 16), fill: 'glowWhite' },
    { d: 'M0 -15L3.4 -4.6L14 -6L5.6 1.2L11 11L1.4 5.4L-5 14L-4.6 3.6L-14.4 0L-4.6 -3.4Z', fill: 'fxWhite', stroke: 'fxOrange', width: 1.4 },
    { d: 'M0 -7L1.6 -2L6.6 -2.6L2.6 0.6L5 5.2L0.6 2.6L-2.4 6.6L-2.2 1.6L-6.8 0L-2.2 -1.6Z', fill: 'fxGold' },
  ],
  /** A lock of blond hair, clipped by a fist going over. */
  p37Lock: [{ d: 'M-4 3Q-2 -3 4 -4Q0 -1 1 4Q-1 2 -4 3Z', fill: 'fxGold', stroke: 'outline', width: 0.9 }],
  /** The dummy's goggles, knocked off. */
  p37Goggles: [
    { d: 'M-9 0H9', stroke: 'fxBlack', width: 2 },
    { d: circle(-4.4, 0, 3.6) + circle(4.4, 0, 3.6), fill: 'fxCyan', stroke: 'outline', width: 1.2 },
    { d: circle(-5.4, -1, 1) + circle(3.4, -1, 1), fill: 'fxWhite' },
  ],
  /** A round-bottomed flask of glowing green brew on a little stand. Its origin is the floor under it. */
  p37Flask: [
    { d: ellipse(0, -1.4, 14, 2.6), fill: 'softBlack', opacity: 0.5 },
    { d: 'M-11 -1V-8M11 -1V-8M-12 -8H12', stroke: 'metalShade', width: 2 },
    { d: circle(0, -22, 18), fill: 'softGreen', opacity: 0.55 },
    { d: 'M-4 -50V-35Q-15 -31 -15 -21Q-15 -8 0 -8Q15 -8 15 -21Q15 -31 4 -35V-50Z', fill: 'fxWhite', opacity: 0.16 },
    { d: 'M-14.6 -23Q-12 -26 -6 -25Q0 -23 6 -25Q12 -26 14.6 -23Q15 -8 0 -8Q-15 -8 -14.6 -23Z', fill: 'fxGreen' },
    { d: 'M-14.6 -23Q-12 -26 -6 -25Q0 -23 6 -25Q12 -26 14.6 -23', stroke: 'fxWhite', width: 1, opacity: 0.6 },
    { d: circle(-5, -15, 1.6) + circle(4, -19, 1.1) + circle(1, -12, 0.9), fill: 'fxWhite', opacity: 0.7 },
    { d: 'M-4 -50V-35Q-15 -31 -15 -21Q-15 -8 0 -8Q15 -8 15 -21Q15 -31 4 -35V-50', stroke: 'outline', width: 1.5 },
    { d: 'M-6 -51H6', stroke: 'outline', width: 2.6 },
    { d: 'M-10 -28Q-12 -22 -10 -16', stroke: 'fxWhite', width: 1.6, opacity: 0.8 },
  ],
  /** A bubble rising off the brew. */
  p37Fizz: [{ d: circle(0, 0, 2.4), fill: 'softGreen' }, { d: circle(0, 0, 1.8), stroke: 'fxGreen', width: 0.8 }],
  /** The lab floor: a soft pale wash along the ground, fading at every edge, with faint tile seams. */
  p37LabFloor: [
    { d: ellipse(0, 0, 170, 14), fill: 'softCyan', opacity: 0.16 },
    { d: ellipse(0, 0, 150, 2), fill: 'softWhite', opacity: 0.18 },
    { d: 'M-90 -0.4L-100 6M-45 -0.4L-50 6M0 -0.4V6M45 -0.4L50 6M90 -0.4L100 6', stroke: 'fxCyan', width: 0.8, opacity: 0.25 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
