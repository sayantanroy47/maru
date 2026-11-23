/**
 * Sprite pack for superpower pack 14. Every name here starts with `p14`, so
 * no two packs can pick the same name.
 *
 * Throwing knives, a wall clock and a stopped grey world; a splayed hand, a
 * pointing hand, rumbling lettering and a hard shadow for the poses; a tall
 * figure of purple light and a blur of its fists; a sepia freeze and a
 * left-pointing arrow; a red-gloved fist, a looming crag and a bank of cloud
 * that parts; a ranting bystander, its swelling speech bubble and a tiny reply.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, r2 } from '../shape-kit';

// ── knives ────────────────────────────────────────────────────────────────
/** A knife's outline (handle at the origin, blade along +x) turned by `deg`. */
const KNIFE_OUTLINE: readonly (readonly [number, number])[] = [
  [0, -1.6], [6, -1.6], [6, -3.6], [7.6, -3.6], [7.6, -2.2], [17, -2.2], [21.6, -0.6], [24, 0.4], [17, 2.2], [7.6, 2.2], [7.6, 3.6], [6, 3.6], [6, 1.6], [0, 1.6],
];
function turned(points: readonly (readonly [number, number])[], deg: number): string {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return 'M' + points.map(([x, y]) => `${r2(x * c - y * s)} ${r2(x * s + y * c)}`).join('L') + 'Z';
}
const knifeAt = (deg: number): string => turned(KNIFE_OUTLINE, deg);
const knifeEdgeAt = (deg: number): string => {
  const a = (deg * Math.PI) / 180;
  return `M${r2(9 * Math.cos(a) + 0.8 * Math.sin(a))} ${r2(9 * Math.sin(a) - 0.8 * Math.cos(a))}L${r2(20 * Math.cos(a) + 0.4 * Math.sin(a))} ${r2(20 * Math.sin(a) - 0.4 * Math.cos(a))}`;
};

// ── hands ─────────────────────────────────────────────────────────────────
// Body-coloured like its own round hands; fingers are a thick inked stroke
// under a thinner body-coloured one.

/** Fingers fanned wide, as far apart as they go, long enough to cage an eye. */
const SPLAY_FINGERS = 'M-3.2 -2.6L-10 -10.4M-1.2 -4.2L-3.6 -15M1.6 -4.2L4 -14.6M3.8 -2.4L11 -9.4M4.4 1.8L11.6 0.8';
/** A fist with the index finger straight out along +x and the thumb tucked on top. */

function inkedHand(fingers: string, palm: string, extra: Shape[]): Shape[] {
  return [
    { d: fingers, stroke: 'outline', width: 4.4 },
    { d: palm, fill: 'body', stroke: 'outline', width: 1.5 },
    { d: fingers, stroke: 'body', width: 2.2 },
    ...extra,
  ];
}

// ── the rumbling lettering ────────────────────────────────────────────────
/** One rumbling glyph (a squared hook with two ticks), leaning, at (cx, cy), `s` times its size. */
function glyph(cx: number, cy: number, s: number): string {
  const hook: readonly (readonly [number, number])[] = [
    [-5, -5], [5, -5], [5, 6], [-5, 6], [-5, 3], [2, 3], [2, -2], [-5, -2],
  ];
  const ticks: readonly (readonly (readonly [number, number])[])[] = [
    [[5.6, -10], [7.4, -10.4], [8.8, -6.8], [7, -6.4]],
    [[9.2, -11], [11, -11.4], [12.4, -7.8], [10.6, -7.4]],
  ];
  const at = ([x, y]: readonly [number, number]): string => `${r2(cx + s * (x - 0.22 * y))} ${r2(cy + s * y)}`;
  let d = 'M' + hook.map(at).join('L') + 'Z';
  for (const tick of ticks) d += 'M' + tick.map(at).join('L') + 'Z';
  return d;
}
/** Three glyphs climbing on a slant, the biggest at the bottom. */
const RUMBLE = glyph(-5, -22, 1.05) + glyph(0, -2, 1.25) + glyph(6, 21, 1.45);
const RUMBLE_SHADOW = glyph(-3.4, -20.4, 1.05) + glyph(1.8, -0.2, 1.25) + glyph(8, 23, 1.45);

// ── the figure of light ──────────────────────────────────────────────────
/** Head, neck, a broad V of shoulders and chest narrowing to a waist that trails away into a wisp. */
const SPIRIT =
  'M0 -50C6.4 -50 9 -45 8.6 -40C8.4 -36.6 6.6 -34 5 -32.6L6 -29C14 -28 24 -26 28 -20C31 -15 30 -6 26 -2' +
  'C23 1 20 -2 18 -6L15 2C13 8 11 14 9 20C7 28 4 34 0 42C-4 34 -7 28 -9 20C-11 14 -13 8 -15 2L-18 -6' +
  'C-20 -2 -23 1 -26 -2C-30 -6 -31 -15 -28 -20C-24 -26 -14 -28 -6 -29L-5 -32.6C-6.6 -34 -8.4 -36.6 -8.6 -40' +
  'C-9 -45 -6.4 -50 0 -50Z';
const SPIRIT_GLOW =
  'M0 -55C10 -55 14 -46 13 -39L12 -33C22 -32 33 -27 35 -18C37 -8 33 4 24 4L20 6C17 14 13 24 8 34C5 42 2 48 0 52' +
  'C-2 48 -5 42 -8 34C-13 24 -17 14 -20 6L-24 4C-33 4 -37 -8 -35 -18C-33 -27 -22 -32 -12 -33L-13 -39C-14 -46 -10 -55 0 -55Z';
/** Chest, collarbones, a ladder of stomach muscle and the shoulder caps. */
const SPIRIT_MUSCLE =
  'M-14 -22Q-7 -15 0 -20Q7 -15 14 -22M-7 -26Q0 -24 7 -26M-4 -10H4M-3.6 -4H3.6M-3 2H3' +
  'M0 -18V8M-25 -16Q-21 -9 -18 -6M25 -16Q21 -9 18 -6';

// ── the crag and the sky behind it ───────────────────────────────────────
const SPLIT = 'L24 -3L14 2L4 -2.4L-6 3L-16 -2L-24 2L-30 0';
const CRAG_TOP = 'M-30 0L-27 -20L-18 -38L-4 -46L12 -42L24 -30L31 -14L32 0' + SPLIT + 'Z';
const CRAG_LOW = 'M-30 0L-24 2L-16 -2L-6 3L4 -2.4L14 2L24 -3L32 0L34 14L30 28L22 31H-24L-31 26L-33 12Z';

/** Short slanting streaks of rain scattered over a tile 240 wide and 120 tall. */
function rainStreaks(): string {
  let d = '';
  for (let i = 0; i < 26; i++) {
    const x = r2((i * 97.3) % 240 - 120);
    const y = r2((i * 53.9) % 120 - 60);
    d += `M${x} ${y}l-3 14`;
  }
  return d;
}
const RAIN = rainStreaks();

// ── the rant ──────────────────────────────────────────────────────────────
/** Rows of tight scribble filling a bubble about 60 wide and 38 tall. */
function scribbleRows(): string {
  let d = '';
  const rows = [-12, -6, 0, 6, 12];
  for (let r = 0; r < rows.length; r++) {
    const y = rows[r] ?? 0;
    const half = 24 - Math.abs(y) * 0.9;
    let x = -half;
    d += `M${r2(x)} ${y}`;
    let i = 0;
    while (x < half) {
      const nx = Math.min(half, x + 2.6);
      d += `L${r2(nx)} ${r2(y + (i % 2 === 0 ? -1.8 : 1.6))}`;
      x = nx;
      i++;
      // A gap between words now and then.
      if (i % 7 === 6 && x + 4 < half) {
        x += 2.4;
        d += `M${r2(x)} ${y}`;
      }
    }
  }
  return d;
}
const RANT_TEXT = scribbleRows();
/** The rival's round body: orange, a shadow side, a shine, a throbbing vein. */
const RIVAL_BODY: Shape[] = [
  { d: circle(-15, 6, 3.4), fill: 'fxOrange', stroke: 'outline', width: 1.2 },
  { d: circle(0, 0, 14), fill: 'fxOrange', stroke: 'outline', width: O },
  { d: 'M4 -13.4A14 14 0 0 1 4 13.4Q13 0 4 -13.4Z', fill: 'outline', opacity: 0.18 },
  { d: 'M-9 -9Q-11 -3 -8 2', stroke: 'fxWhite', width: 1.5, opacity: 0.5 },
  { d: 'M6 -13L8 -11M10 -12L8 -11M8 -11L8 -9', stroke: 'fxRed', width: 1.3 },
];

const sprites = {
  // ── the stopped world ───────────────────────────────────────────────────
  /** A slim silver knife, point toward +x, centred on its guard: a bright edge, a shadowed back, a gleam. */
  p14Knife: [
    { d: 'M-1 -3H9Q15 -2.2 18 0.4Q11.6 3 -1 3Z', fill: 'softWhite', opacity: 0.5 },
    { d: 'M-1 -2.4H9Q14.6 -1.6 17 0.4Q11 2.4 -1 2.4Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-0.4 0.6H11.6Q14.4 0.8 16 0.6Q11 2 -0.4 1.9Z', fill: 'metalShade', opacity: 0.8 },
    { d: 'M0.6 -0.9H11.4', stroke: 'fxWhite', width: 1.1 },
    { d: 'M-3 -4.4H-0.8V4.4H-3Z', fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: 'M-12.6 -2H-3V2H-12.6Q-14 0 -12.6 -2Z', fill: 'metalShade', stroke: 'outline', width: 1.1 },
    { d: 'M-11.4 -0.6H-4.4', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
    { d: circle(-12.6, 0, 1.2), fill: 'fxGold', stroke: 'outline', width: 0.7 },
  ],
  /** The same knife buried to the guard: only the guard and handle stand out, along -x. */
  p14KnifeStuck: [
    { d: 'M-0.8 -2.2H2.4V2.2H-0.8Z', fill: 'outline', opacity: 0.45 },
    { d: 'M-3 -4.4H-0.8V4.4H-3Z', fill: 'fxGold', stroke: 'outline', width: 1.1 },
    { d: 'M-12.6 -2H-3V2H-12.6Q-14 0 -12.6 -2Z', fill: 'metalShade', stroke: 'outline', width: 1.1 },
    { d: 'M-11.4 -0.6H-4.4', stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
    { d: circle(-12.6, 0, 1.2), fill: 'fxGold', stroke: 'outline', width: 0.7 },
  ],
  /** Three knives fanned between the fingers, handles at the origin, blades up and out. */
  p14KnifeFan: [
    { d: knifeAt(-75), fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: knifeAt(-50), fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: knifeAt(-25), fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: knifeEdgeAt(-75) + knifeEdgeAt(-50) + knifeEdgeAt(-25), stroke: 'fxWhite', width: 1 },
  ],
  /** Speed lines trailing a knife as it flies home, along -x behind its point. */
  p14KnifeStreak: [
    { d: 'M-26 -1.2L0 -0.4V0.4L-26 1.2Z', fill: 'beamWhite', opacity: 0.9 },
    { d: 'M-20 -4.4L-4 -3.6V-2.8L-20 -3.6ZM-22 3.6L-6 2.8V3.6L-22 4.4Z', fill: 'fxWhite', opacity: 0.6 },
  ],
  /** A street clock on its post, without hands: they are drawn on top so they can turn. The post stands 68 below the face. */
  p14ClockPost: [
    { d: 'M-2 12V66H2V12Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: 'M-6 66H6L5 62H-5Z' + ellipse(0, 67, 7, 1.6), fill: 'metalShade', stroke: 'outline', width: 1.2 },
    { d: 'M-0.6 14V60', stroke: 'fxWhite', width: 0.8, opacity: 0.45 },
    { d: 'M-3.4 -15L0 -20L3.4 -15Z' + circle(0, -20.4, 1.6), fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: circle(0, 0, 15), fill: 'metalShade', stroke: 'outline', width: O },
    { d: circle(0, 0, 15), stroke: 'fxGold', width: 1.2, opacity: 0.9 },
    { d: circle(0, 0, 11.6), fill: 'paper', stroke: 'outline', width: 1.1 },
    {
      d:
        'M0 -10.4V-7.6M0 10.4V7.6M-10.4 0H-7.6M10.4 0H7.6' +
        'M5.2 -9L4.5 -7.8M-5.2 -9L-4.5 -7.8M5.2 9L4.5 7.8M-5.2 9L-4.5 7.8' +
        'M9 -5.2L7.8 -4.5M-9 -5.2L-7.8 -4.5M9 5.2L7.8 4.5M-9 5.2L-7.8 4.5',
      stroke: 'outline',
      width: 1.1,
    },
    { d: 'M-9 -6Q-7 -10 -2 -11.2', stroke: 'fxWhite', width: 1.3, opacity: 0.7 },
  ],
  /** The clock's long hand, pivoting at the origin, pointing toward -y. */
  p14ClockLong: [{ d: 'M0 1.6V-8.4', stroke: 'outline', width: 1.7 }],
  /** The clock's short hand. */
  p14ClockShort: [{ d: 'M0 1.2V-5.6', stroke: 'outline', width: 2.5 }],
  /** The clock's thin red seconds hand and its pin. */
  p14ClockSecond: [
    { d: 'M0 2.6V-9.2', stroke: 'fxRed', width: 0.9 },
    { d: circle(0, 0, 1.3), fill: 'fxRed', stroke: 'outline', width: 0.6 },
  ],
  /** The negative of the world swelling out of it as a sphere, pale inside, its rim burning. Grow it hugely. */
  p14NegSphere: [
    { d: circle(0, 0, 34), fill: 'softPurple', opacity: 0.9 },
    { d: circle(0, 0, 30), fill: 'softWhite' },
    { d: circle(0, 0, 26), fill: 'softWhite' },
    { d: circle(0, 0, 30), fill: 'softCyan', opacity: 0.3 },
    { d: circle(0, 0, 18), fill: 'softGold', opacity: 0.5 },
    { d: circle(0, 0, 29.4), stroke: 'fxPurple', width: 1.3 },
    { d: circle(0, 0, 30.6), stroke: 'fxGold', width: 0.5, opacity: 0.9 },
  ],

  /** The whole world in negative, for one blink: pale where it was dark, the ground a dark band. */
  p14NegPanel: [
    { d: ellipse(0, 0, 260, 200), fill: 'softWhite' },
    { d: ellipse(0, 0, 190, 150), fill: 'softWhite' },
    { d: ellipse(0, 0, 220, 170), fill: 'softCyan', opacity: 0.35 },
  ],

  /** The stopped world: grey and cold, the ground a shade darker, the echo of the sphere still in the air. */
  p14StopPanel: [
    { d: ellipse(0, 0, 270, 200), fill: 'softGrey' },
    { d: ellipse(0, 0, 200, 150), fill: 'softGrey', opacity: 0.85 },
    { d: ellipse(0, 0, 130, 100), fill: 'softGrey', opacity: 0.6 },
    { d: ellipse(0, 0, 230, 170), fill: 'softBlue', opacity: 0.25 },
    { d: ellipse(0, 46, 220, 34), fill: 'softBlack', opacity: 0.35 },
    { d: circle(-75, 10, 90) + circle(-75, 10, 170) + circle(-75, 10, 260), stroke: 'fxWhite', width: 1.4, opacity: 0.14 },
  ],


  // ── the poses ──────────────────────────────────────────────────────────
  /** A hand with its fingers splayed wide, toward -y: laid over the face, an eye looks out between them. */
  p14Splay: inkedHand(SPLAY_FINGERS, circle(0, 0, 5.4), [{ d: 'M-3 2.8Q0 4.4 3 2.6', stroke: 'outline', width: 0.9, opacity: 0.55 }]),
  /** A fist pointing one finger along +x. */
  p14Point: [
    { d: 'M2.6 -4.2H17.4Q20 -3.9 20 -2.4Q20 -0.9 17.4 -0.7H2.6Z', fill: 'body', stroke: 'outline', width: 1.3 },
    { d: ellipse(0, 0.8, 6.4, 5.8), fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M-6 2Q0 7.6 6 2.4Q5 6.8 0 6.8Q-5 6.6 -6 2Z', fill: 'shade', opacity: 0.7 },
    { d: 'M4.4 0.6Q6.6 1.4 5.8 3.2M3.4 3.6Q5.4 4.6 4.2 6', stroke: 'outline', width: 0.95 },
    { d: 'M-2.6 -3.6Q1.8 -7 5.6 -4.2Q5 -1.6 0.6 -1.8Z', fill: 'body', stroke: 'outline', width: 1.1 },
    { d: 'M-4.4 -2.2Q-2.6 -4.6 0.4 -5.2M4 -3.2H16', stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
    { d: 'M16.4 -3.6Q17.8 -3.4 17.8 -2.4', stroke: 'outline', width: 0.7, opacity: 0.6 },
  ],
  /** The rumbling lettering, three glyphs climbing on a slant. */
  p14Rumble: [
    { d: RUMBLE, stroke: 'fxPurple', width: 4.4, opacity: 0.3 },
    { d: RUMBLE_SHADOW, fill: 'fxBlack', opacity: 0.55 },
    { d: RUMBLE, fill: 'fxPurple', stroke: 'outline', width: 1.3 },
    { d: RUMBLE, stroke: 'fxPink', width: 0.6, opacity: 0.7 },
  ],
  /** A dramatic backdrop for the first pose: the light gone violet, cut by slanting bands of shadow and pink. */
  p14PoseWash: [
    { d: ellipse(0, -10, 250, 190), fill: 'softPurple' },
    { d: ellipse(0, -10, 180, 140), fill: 'softPurple', opacity: 0.8 },
    { d: ellipse(-40, -50, 120, 90), fill: 'softPink', opacity: 0.35 },
    { d: ellipse(0, 50, 200, 40), fill: 'softBlack', opacity: 0.55 },
  ],

  /** The colours turned for the second pose: a hot gold light, slashed with orange and violet shadow. */
  p14PoseWashGold: [
    { d: ellipse(0, -10, 250, 190), fill: 'softGold' },
    { d: ellipse(0, -10, 180, 140), fill: 'softGold', opacity: 0.8 },
    { d: ellipse(40, -50, 120, 90), fill: 'softOrange', opacity: 0.45 },
    { d: ellipse(0, 50, 200, 40), fill: 'softPurple', opacity: 0.55 },
  ],

  /** A long hard shadow thrown across the ground from its feet toward +x, by a low light. */
  p14LongShadow: [
    { d: 'M-18 0Q20 -7 120 -3L132 0L120 3Q20 7 -18 0Z', fill: 'softBlack', opacity: 0.8 },
    { d: 'M-16 0Q20 -4.4 112 -1.8L122 0L112 1.8Q20 4.4 -16 0Z', fill: 'fxBlack', opacity: 0.8 },
  ],
  /** An eye glaring out between fingers: a hard glint with a pink burn round it. */
  p14Glare: [
    { d: circle(0, 0, 6), fill: 'glowPink', opacity: 0.9 },
    { d: 'M0 -6L1.2 -1.2L6 0L1.2 1.2L0 6L-1.2 1.2L-6 0L-1.2 -1.2Z', fill: 'fxWhite' },
  ],
  /** Hard manga shading across half of it: a solid crescent with hatching at its edge. */
  p14HalfShade: [
    { d: 'M2 -25.9A26 26 0 0 1 2 25.9Q14 0 2 -25.9Z', fill: 'fxBlack', opacity: 0.42 },
    { d: 'M5 -18L1 -14M7 -10L2 -6M7.6 -2L2.6 2M7 6L2 10M5 14L1 18', stroke: 'fxBlack', width: 1, opacity: 0.4 },
  ],

  // ── the figure of light ──────────────────────────────────────────────────
  /** A tall, broad-shouldered figure of violet light, trailing away below the waist; arms drawn apart. */
  p14Spirit: [
    { d: SPIRIT, fill: 'fxPurple', stroke: 'outline', width: 1.7, opacity: 0.94 },
    { d: SPIRIT, fill: 'fxBlue', opacity: 0.16 },
    // The shadow side: the right of its chest and its right flank.
    { d: 'M5 -32.6L6 -29C14 -28 24 -26 28 -20C31 -15 30 -6 26 -2C23 1 20 -2 18 -6L15 2C13 8 11 14 9 20C7 28 4 34 0 42C4 28 6 12 6 -4C8 -16 5 -26 5 -32.6Z', fill: 'fxBlack', opacity: 0.28 },
    { d: ellipse(-6, -16, 13, 9), fill: 'glowPink', opacity: 0.45 },
    { d: SPIRIT_MUSCLE, stroke: 'fxBlack', width: 1.3, opacity: 0.5 },
    { d: 'M-27 -19Q-30 -10 -26 -3M-7 -47Q-9.4 -43 -8.4 -38M-13 4Q-11 16 -5 30M-20 -27Q-12 -29 -6 -29', stroke: 'fxPink', width: 1.5, opacity: 0.85 },
    { d: 'M-12 -24Q-7 -21 -2 -23M-6 -8Q-4 -7 -2 -8', stroke: 'fxWhite', width: 1, opacity: 0.5 },
    { d: ellipse(-3.8, -41.4, 3.4, 2.2) + ellipse(3.8, -41.4, 3.4, 2.2), fill: 'glowWhite' },
    { d: 'M-6.6 -42.4L-1.6 -40.6M6.6 -42.4L1.6 -40.6', stroke: 'fxWhite', width: 1.8 },
    { d: 'M-2.6 -35.6Q0 -34.4 2.6 -35.6', stroke: 'fxBlack', width: 1.2, opacity: 0.6 },
  ],
  /** The light pouring off the figure: a violet haze in its shape, flickering. Draw it behind the figure. */
  p14SpiritAura: [
    { d: SPIRIT_GLOW, fill: 'softPurple', opacity: 0.95 },
    { d: 'M-30 -22C-40 -34 -30 -48 -22 -40C-20 -54 -6 -62 -4 -52C2 -64 16 -58 12 -46C22 -54 36 -42 30 -24', stroke: 'fxPink', width: 1.4, opacity: 0.5 },
    { d: 'M-34 -6C-42 -12 -44 -24 -38 -30M34 -4C42 -12 44 -24 38 -30', stroke: 'fxPurple', width: 2.2, opacity: 0.55 },
  ],
  /** One of its arms, straight out along +x from the shoulder at the origin, ending in a fist. */
  p14SpiritArm: [
    { d: 'M-4 -9Q14 -10.4 30 -7.4L38 -9L44 0L38 9L30 7.4Q14 10.4 -4 9Z', fill: 'softPurple', opacity: 0.8 },
    { d: 'M-2 -6.4Q14 -7.6 28 -5L28 5Q14 7.6 -2 6.4Z', fill: 'fxPurple', stroke: 'outline', width: 1.5, opacity: 0.95 },
    { d: 'M-2 1.6Q14 3.6 28 2L28 5Q14 7.6 -2 6.4Z', fill: 'fxBlack', opacity: 0.25 },
    { d: 'M10 -6.6Q12 0 10 6.6', stroke: 'fxBlack', width: 1, opacity: 0.4 },
    { d: 'M26 -5.6H30V5.6H26Z', fill: 'fxPink', stroke: 'outline', width: 1.1 },
    { d: ellipse(34, 0, 7.6, 8), fill: 'fxPurple', stroke: 'outline', width: 1.6 },
    { d: 'M34 -6.6V6.6M37.6 -5.4V5.4M30.6 -5.4V5', stroke: 'fxBlack', width: 1, opacity: 0.45 },
    { d: 'M31 -5.6Q35 -7.6 39 -5', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
    { d: 'M2 -4.4Q14 -5.6 26 -3.6', stroke: 'fxPink', width: 1.1, opacity: 0.8 },
  ],
  /** A fist thrown along +x, a blur of afterimages and speed lines trailing behind it. */
  p14FistBlur: [
    { d: 'M-34 -3L-4 -1.2V1.2L-34 3Z', fill: 'beamPink', opacity: 0.9 },
    { d: 'M-28 -7.6L-8 -6V-4.6L-28 -6.2ZM-26 6.2L-8 4.6V6L-26 7.6Z', fill: 'fxWhite', opacity: 0.45 },
    { d: ellipse(-14, 0, 6, 6.4), fill: 'fxPurple', opacity: 0.25 },
    { d: ellipse(-7, 0, 6.2, 6.6), fill: 'fxPurple', opacity: 0.5 },
    { d: ellipse(0, 0, 6.6, 7), fill: 'fxPurple', stroke: 'outline', width: 1.4 },
    { d: 'M2.6 -5.4V5.4M-1 -6V6', stroke: 'fxBlack', width: 0.9, opacity: 0.45 },
    { d: 'M-3 -4.6Q0.6 -6.6 3.6 -4.4', stroke: 'fxWhite', width: 1.1, opacity: 0.75 },
  ],
  /** A great boulder, standing on the ground at y = 16.4: craggy, lit from the upper left, shadowed right. */
  p14Rock: [
    { d: ellipse(1, 16.4, 21, 2.6), fill: 'outline', opacity: 0.3 },
    { d: 'M-18 16.4L-20.4 5L-18 -7L-11 -17.4L0 -21.6L10.4 -19.6L17.4 -11L20 2L18.4 16.4Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M10.4 -19.6L17.4 -11L20 2L18.4 16.4L8 16.4Q14 0 10.4 -19.6Z', fill: 'outline', opacity: 0.26 },
    { d: 'M-18 16.4L-19.6 11Q0 14 19.4 10.4L18.4 16.4Z', fill: 'outline', opacity: 0.18 },
    { d: 'M-15 -8L-9.4 -15.6L0 -19.6L6 -19Q-4 -15 -12.6 -5Z', fill: 'fxWhite', opacity: 0.3 },
    { d: 'M-11 -17.4L-6 -6L-12.4 6M0 -21.6L2 -9.4L-6 -6M2 -9.4L12 -3.6L17.4 -11M12 -3.6L10 8M-6 -6L-2 4L-8 12', stroke: 'outline', width: 1, opacity: 0.38 },
    { d: 'M-6 -20.4Q0 -22.6 6 -20.6Q2 -18.8 -6 -20.4Z', fill: 'fxGreen', stroke: 'outline', width: 0.6, opacity: 0.8 },
  ],
  /** The boulder's upper left piece, flung free. */
  p14RockChunkA: [
    { d: 'M-10 6L-11 -3L-5 -9L4 -10L10 -4L8 4L1 9Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M4 -10L10 -4L8 4L1 9L2 0Z', fill: 'outline', opacity: 0.26 },
    { d: 'M-8 -2L-4 -7L2 -8', stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
  ],
  /** The boulder's right piece, flung free. */
  p14RockChunkB: [
    { d: 'M-8 5L-9 -4L-2 -8L7 -6L9 2L4 7Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M7 -6L9 2L4 7L1 0Z', fill: 'outline', opacity: 0.26 },
    { d: 'M-6 -3L-1 -6', stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
  ],
  /** The boulder's broad lower piece, flung free. */
  p14RockChunkC: [
    { d: 'M-12 6L-12 -2L-6 -7L5 -7L12 -2L11 6Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M5 -7L12 -2L11 6L4 6Q7 0 5 -7Z', fill: 'outline', opacity: 0.26 },
    { d: 'M-10 -2L-5 -5L3 -5.4', stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
    { d: 'M-4 -6L-2 0L-6 4', stroke: 'outline', width: 0.9, opacity: 0.4 },
  ],
  /** The impact frame: the whole picture white. */
  p14WhiteFrame: [
    { d: ellipse(0, 0, 300, 240), fill: 'softWhite' },
    { d: ellipse(0, 0, 220, 180), fill: 'softWhite' },
    { d: ellipse(0, 0, 150, 120), fill: 'softWhite' },
  ],
  /** Cracks spreading across the face of a boulder, centred on where the fists land. */
  p14Cracks: [
    { d: 'M0 0L-6 -9L-4 -15M0 0L8 -7L13 -6M0 0L-9 3L-14 9M0 0L5 8L4 14M-6 -9L-11 -11M8 -7L9 -13', stroke: 'fxWhite', width: 1.2, opacity: 0.35 },
    { d: 'M0.4 0.4L-5.6 -8.6L-3.6 -14.6M0.4 0.4L8.4 -6.6L13.4 -5.6M0.4 0.4L-8.6 3.4L-13.6 9.4M0.4 0.4L5.4 8.4L4.4 14.4', stroke: 'outline', width: 0.7 },
    { d: circle(0, 0, 2.2), fill: 'glowPurple', opacity: 0.8 },
  ],

  // ── the freeze-frame cliffhanger ─────────────────────────────────────────────────────
  /** The sepia of a frozen frame, behind everything: a warm brown wash, the ground a shade darker. */
  p14SepiaPanel: [
    { d: ellipse(0, 0, 240, 180), fill: 'softBrown' },
    { d: ellipse(0, 0, 170, 130), fill: 'softBrown', opacity: 0.8 },
    { d: ellipse(0, 0, 200, 150), fill: 'softGold', opacity: 0.35 },
    { d: ellipse(0, 60, 180, 30), fill: 'softBrown', opacity: 0.6 },
  ],

  /** The same wash laid over everything in front: it turns the whole frozen frame to an old photograph. */
  p14SepiaVeil: [
    { d: ellipse(0, 0, 220, 170), fill: 'softBrown', opacity: 0.45 },
    { d: ellipse(0, 0, 160, 120), fill: 'softGold', opacity: 0.18 },
  ],

  /** A banner shaped as an arrow pointing left (-x): bevelled, drop-shadowed, an empty cartouche along it. */
  p14Arrow: [
    { d: 'M-38 2L-21 -12V-6.4H38V10.4H-21V16Z', fill: 'fxBlack', opacity: 0.45 },
    { d: 'M-40 0L-23 -14V-8.4H36V8.4H-23V14Z', fill: 'fxBrown', stroke: 'paper', width: 2 },
    { d: 'M-40 0L-23 -14V-8.4H36V0Z', fill: 'fxGold', opacity: 0.35 },
    { d: 'M-36.4 0L-25 -9.6', stroke: 'fxWhite', width: 1, opacity: 0.55 },
    { d: 'M-17 -5.4H31Q32.6 -5.4 32.6 -3.8V3.8Q32.6 5.4 31 5.4H-17Q-18.6 5.4 -18.6 3.8V-3.8Q-18.6 -5.4 -17 -5.4Z', fill: 'paper', opacity: 0.92 },
    { d: 'M-17 -5.4H31Q32.6 -5.4 32.6 -3.8V3.8Q32.6 5.4 31 5.4H-17Q-18.6 5.4 -18.6 3.8V-3.8Q-18.6 -5.4 -17 -5.4Z', stroke: 'fxBrown', width: 0.9 },
  ],
  /** A window sill high on a wall, the pot's perch: a plank on two brackets, the window frame above. */
  p14Sill: [
    { d: 'M-22 -40H22V0H-22Z', fill: 'fxBlue', opacity: 0.25 },
    { d: 'M-22 -40H22V0H-22ZM-19 -37V-2H-1.4V-37ZM1.4 -37V-2H19V-37Z', fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M-16 -34L-8 -26M4 -34L12 -26', stroke: 'fxWhite', width: 1.4, opacity: 0.5 },
    { d: 'M-28 0H28V4.6H-28Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-27 1H27', stroke: 'woodLight', width: 1, opacity: 0.8 },
    { d: 'M-20 4.6L-20 11L-13 4.6ZM20 4.6L20 11L13 4.6Z', fill: 'wood', stroke: 'outline', width: 1.2 },
  ],
  /** A terracotta flowerpot with a pink flower, its rim at the origin. */
  p14Pot: [
    { d: 'M0 -2Q-1.2 -10 0.6 -17', stroke: 'outline', width: 3 },
    { d: 'M0 -2Q-1.2 -10 0.6 -17', stroke: 'leaf', width: 1.6 },
    { d: 'M0 -8Q-8 -14 -12 -8Q-6 -4 0 -8ZM0.4 -11Q7 -18 12 -13Q8 -7 0.4 -11Z', fill: 'leaf', stroke: 'outline', width: 1.1 },
    { d: circle(0.6, -23, 3.2) + circle(4.4, -20, 3.2) + circle(3, -15.8, 3.2) + circle(-1.8, -15.8, 3.2) + circle(-3.2, -20, 3.2), fill: 'fxPink', stroke: 'outline', width: 1 },
    { d: circle(0.6, -19, 2.2), fill: 'fxGold', stroke: 'outline', width: 0.8 },
    { d: 'M-8.6 1H8.6L6.6 12H-6.6Z', fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M3.4 1H8.6L6.6 12H2.6Z', fill: 'fxBrown', opacity: 0.45 },
    { d: 'M-10.4 -3.4H10.4V1.2H-10.4Z', fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M4 -3.4H10.4V1.2H4Z', fill: 'fxBrown', opacity: 0.4 },
    { d: 'M-9 -2.2H2M-6.2 3L-5 10', stroke: 'fxWhite', width: 1.1, opacity: 0.55 },
  ],

  // ── the one plain punch ────────────────────────────────────────────────
  /** A fist in a red rubber glove, knuckles toward +x, the cuff behind. */
  p14Glove: [
    { d: 'M-12 -5.4H-5V5.4H-12Q-13.4 0 -12 -5.4Z', fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: 'M-11 -3.4H-6', stroke: 'fxWhite', width: 0.9, opacity: 0.5 },
    { d: 'M-6 -6.4Q2 -9 7 -5.6Q10 -2.4 9.4 2Q9 6.4 3.4 7.6Q-3.4 8.6 -6 6.6Z', fill: 'fxRed', stroke: 'outline', width: 1.6 },
    { d: 'M-6 2.6Q2 6 9.2 2.6Q9 6.4 3.4 7.6Q-3.4 8.6 -6 6.6Z', fill: 'fxBlack', opacity: 0.22 },
    { d: 'M6.4 -4.8Q4.8 -2 6.6 0.4M7 1.6Q5.6 3.8 6.6 5.6M-2 -2.2Q2.4 -1 5 -2.6', stroke: 'outline', width: 1, opacity: 0.65 },
    { d: 'M-4 -1.6Q-1 1.6 3 0.6Q3.4 3.6 -0.4 4Q-3.6 3.6 -4 -1.6Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: 'M-3 -6.2Q2 -7.6 5.6 -5', stroke: 'fxWhite', width: 1.3, opacity: 0.75 },
  ],
  /** The upper half of an enormous crag monster, glaring and roaring; its jagged lower edge is where it breaks. */
  p14CragTop: [
    { d: CRAG_TOP, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M12 -42L24 -30L31 -14L32 0L24 -3L22 -16Q20 -30 12 -42Z', fill: 'outline', opacity: 0.26 },
    { d: 'M-27 -20L-18 -38L-4 -46L4 -45Q-12 -40 -20 -24Z', fill: 'fxWhite', opacity: 0.28 },
    { d: 'M-18 -30L-12 -24L-14 -16M2 -36L6 -30M18 -14L24 -10', stroke: 'outline', width: 1.1, opacity: 0.45 },
    { d: 'M-17 -30L-5 -25L-6 -21L-17 -25ZM17 -30L5 -25L6 -21L17 -25Z', fill: 'outline' },
    { d: ellipse(-10.6, -21.4, 6, 4) + ellipse(10.6, -21.4, 6, 4), fill: 'glowRed' },
    { d: 'M-15 -22.4L-6.4 -20.6L-15 -19.6ZM15 -22.4L6.4 -20.6L15 -19.6Z', fill: 'fxWhite' },
    { d: 'M-15 -12L-9 -7L-4 -11L0 -6L4 -11L9 -7L15 -12L13 -3L-13 -3Z', fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: 'M-11 -6.4L-9 -4.4L-7 -7M3 -7.4L5 -4.4L7 -7', stroke: 'fxRed', width: 1, opacity: 0.7 },
  ],
  /** The lower half of the crag, standing on the ground at y = 31. */
  p14CragLow: [
    { d: CRAG_LOW, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M24 -3L32 0L34 14L30 28L22 31H14Q24 18 24 -3Z', fill: 'outline', opacity: 0.26 },
    { d: 'M-20 10L-14 14L-16 22M4 8L8 14L6 20M-28 18L-22 20', stroke: 'outline', width: 1.1, opacity: 0.45 },
    { d: 'M-31 6Q-20 2 -10 6', stroke: 'fxWhite', width: 1.4, opacity: 0.35 },
    { d: ellipse(0, 31, 36, 3), fill: 'outline', opacity: 0.3 },
  ],
  /** A heavy grey rain sky behind everything, the ground a darker band. */
  p14Sky: [
    { d: ellipse(0, 0, 320, 240), fill: 'softGrey' },
    { d: ellipse(0, -20, 240, 180), fill: 'softGrey', opacity: 0.85 },
    { d: ellipse(0, -40, 260, 160), fill: 'softBlack', opacity: 0.3 },
    { d: ellipse(0, 110, 300, 70), fill: 'softBrown', opacity: 0.8 },
  ],

  /** The sky torn open: clear blue, bright toward the horizon, the ground sunlit. */
  p14SkyClear: [
    { d: ellipse(0, 0, 320, 240), fill: 'softBlue' },
    { d: ellipse(0, -20, 240, 180), fill: 'softCyan', opacity: 0.7 },
    { d: ellipse(60, 60, 220, 70), fill: 'softGold', opacity: 0.4 },
    { d: ellipse(0, 110, 300, 70), fill: 'softBrown', opacity: 0.7 },
  ],

  /** The upper bank of storm cloud, its billowing underside along y = 0, its origin at its far right end. */
  p14CloudUp: [
    { d: ellipse(-620, -76, 110, 82), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-537, -64, 110, 82), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-454, -76, 110, 82), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-371, -64, 110, 82), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-289, -76, 110, 82), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-206, -64, 110, 82), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-123, -76, 110, 82), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-40, -64, 110, 82), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-600, -46, 80, 50), fill: 'softWhite', opacity: 0.4 },
    { d: ellipse(-492, -34, 80, 50), fill: 'softWhite', opacity: 0.4 },
    { d: ellipse(-384, -46, 80, 50), fill: 'softWhite', opacity: 0.4 },
    { d: ellipse(-276, -34, 80, 50), fill: 'softWhite', opacity: 0.4 },
    { d: ellipse(-168, -46, 80, 50), fill: 'softWhite', opacity: 0.4 },
    { d: ellipse(-60, -34, 80, 50), fill: 'softWhite', opacity: 0.4 },
  ],

  /** The lower bank of cloud, its billowing top along y = 0, down to the ground; origin at its far right end. */
  p14CloudDown: [
    { d: ellipse(-620, 18, 110, 34), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-537, 30, 110, 34), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-454, 18, 110, 34), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-371, 30, 110, 34), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-289, 18, 110, 34), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-206, 30, 110, 34), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-123, 18, 110, 34), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-40, 30, 110, 34), fill: 'softGrey', opacity: 1 },
    { d: ellipse(-600, 8, 80, 20), fill: 'softWhite', opacity: 0.35 },
    { d: ellipse(-465, 20, 80, 20), fill: 'softWhite', opacity: 0.35 },
    { d: ellipse(-330, 8, 80, 20), fill: 'softWhite', opacity: 0.35 },
    { d: ellipse(-195, 20, 80, 20), fill: 'softWhite', opacity: 0.35 },
    { d: ellipse(-60, 8, 80, 20), fill: 'softWhite', opacity: 0.35 },
  ],

  /** The clear lane torn through the clouds: sunlight, widest at the left, narrowing to the horizon at the origin's right. */
  p14Lane: [
    { d: ellipse(70, 0, 110, 56), fill: 'softGold', opacity: 0.8 },
    { d: ellipse(170, 0, 110, 36), fill: 'softGold', opacity: 0.75 },
    { d: ellipse(270, 0, 100, 20), fill: 'softGold', opacity: 0.7 },
    { d: ellipse(360, 0, 80, 9), fill: 'softGold', opacity: 0.6 },
    { d: ellipse(180, 0, 190, 9), fill: 'softWhite', opacity: 0.9 },
  ],

  /** A sheet of rain: short slanting streaks across a tile 240 wide and 120 tall. */
  p14Rain: [{ d: RAIN, stroke: 'fxWhite', width: 0.9, opacity: 0.5 }],
  /** The blast tearing along +x from the punch: white light, widest at the fist. */
  p14Blast: [
    { d: ellipse(100, 0, 110, 34), fill: 'softWhite', opacity: 0.9 },
    { d: ellipse(100, 0, 100, 8), fill: 'beamWhite' },
  ],

  /** The sun breaking through: a golden glow and rays fanning down-left. */
  p14SunRays: [
    { d: ellipse(0, 0, 150, 120), fill: 'softGold', opacity: 0.45 },
    { d: circle(0, 0, 60), fill: 'glowGold', opacity: 0.9 },
    { d: circle(0, 0, 16), fill: 'softWhite' },
  ],

  /** The second impact frame: the whole picture black. */
  p14BlackFrame: [
    { d: ellipse(0, 0, 300, 240), fill: 'softBlack' },
    { d: ellipse(0, 0, 220, 180), fill: 'softBlack' },
    { d: ellipse(0, 0, 150, 120), fill: 'softBlack' },
  ],

  // ── the long speech ──────────────────────────────────────────────────────
  /** A big round rival, puffed up, brows down, mouth wide open mid-declaration, one fist waving high. */
  p14Ranter: [
    { d: 'M10 -4L19 -15', stroke: 'outline', width: 5 },
    { d: 'M10 -4L19 -15', stroke: 'fxOrange', width: 3 },
    { d: circle(20, -16.4, 3.4), fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    ...RIVAL_BODY,
    { d: 'M-9 -9L-2.6 -5.6M9 -9L2.6 -5.6', stroke: 'outline', width: 2 },
    { d: 'M-5.4 -4V0.6M5.4 -4V0.6', stroke: 'outline', width: 2.8 },
    { d: 'M-5 3.4Q0 1.6 5 3.4Q4 11 0 11Q-4 11 -5 3.4Z', fill: 'mouth', stroke: 'outline', width: 1.2 },
    { d: 'M-2.6 8.6Q0 7 2.6 8.6Q1.6 10.4 0 10.4Q-1.6 10.4 -2.6 8.6Z', fill: 'fxPink' },
    { d: 'M-4 3.6H4', stroke: 'fxWhite', width: 1.1 },
  ],
  /** The same rival between words: mouth clamped shut, fist thrust out the other way. */
  p14RanterShut: [
    { d: 'M11 0L21 -3', stroke: 'outline', width: 5 },
    { d: 'M11 0L21 -3', stroke: 'fxOrange', width: 3 },
    { d: circle(22, -3.4, 3.4), fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    ...RIVAL_BODY,
    { d: 'M-9 -9L-2.6 -5.6M9 -9L2.6 -5.6', stroke: 'outline', width: 2 },
    { d: 'M-5.4 -4V0.6M5.4 -4V0.6', stroke: 'outline', width: 2.8 },
    { d: 'M-4.6 5.6Q0 3.6 4.6 5.6', stroke: 'outline', width: 1.6 },
  ],
  /** The rival deflated: a sagging puddle of itself, eyes crossed out, a tongue lolling. */
  p14RanterFlat: [
    { d: 'M-15 6Q-16 -4 0 -5Q16 -4 15 6Q14 10 0 10Q-14 10 -15 6Z', fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M5 -4Q14 -2 14 6Q10 9 6 9Q10 2 5 -4Z', fill: 'outline', opacity: 0.18 },
    { d: 'M-7 -1L-3 3M-3 -1L-7 3M3 -1L7 3M7 -1L3 3', stroke: 'outline', width: 1.4 },
    { d: 'M-2 5Q0 9 2 5', fill: 'fxPink', stroke: 'outline', width: 1 },
  ],
  /** A huge speech bubble crammed with scribble, its tail at the lower left. */
  p14RantBubble: [
    { d: ellipse(0, 0, 31, 21) + 'M-20 13L-30 26L-12 17Z', fill: 'paper', stroke: 'outline', width: 1.5 },
    { d: ellipse(0, 0, 29.6, 19.6), fill: 'paper' },
    { d: RANT_TEXT, stroke: 'outline', width: 1.15 },
  ],
  /** A tiny reply bubble, its tail at the lower left. Its word is lettered on top. */
  p14ReplyBubble: [
    { d: ellipse(0, 0, 9.4, 6.6) + 'M-5.6 4.4L-9.4 9.6L-2.4 5.8Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: ellipse(0, 0, 8.4, 5.6), fill: 'paper' },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_14: Record<keyof typeof sprites, readonly Shape[]> = sprites;
