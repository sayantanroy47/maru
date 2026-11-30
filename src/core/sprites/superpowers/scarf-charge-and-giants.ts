/**
 * Sprite pack for the superpowers in ../../superpowers/scarf-charge-and-giants.ts: a red wool scarf (worn low, pulled up
 * over the mouth, held open, and its long tail in the wind), short dark hair,
 * the blade-gear boxes at the hips, a skinless giant's hand reaching down, a
 * crescent of blade light, the cold dusk; a galloping horse and its riders, a
 * green signal flare and its smoke, a far-off hairy giant throwing, the rocks
 * it throws and the dust they raise; and the colossal skinless giants that
 * march out of the crumbling walls, with their steam.
 *
 * Every name here starts with `p36`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { circle, ellipse, O, r2, spritePack } from '../../shape-kit';
import type { Shape } from '../../shapes';

// ── the red scarf ───────────────────────────────────────────────────────────

/**
 * A band wrapped round the body, seen from the front: its top edge sags from
 * `top` at the sides to `top + sag` in the middle, its bottom edge likewise,
 * half-width `w`.
 */
const bandTop = (x: number, top: number, sag: number, w: number): number => top + sag * (1 - (x / w) * (x / w));
function band(top: number, bottom: number, sag: number, w: number): string {
  const mid = r2((top + bottom) / 2);
  return (
    `M${-w} ${top}Q0 ${r2(top + 2 * sag)} ${w} ${top}Q${r2(w + 2.4)} ${mid} ${r2(w - 0.8)} ${bottom}` +
    `Q0 ${r2(bottom + 2 * sag + 1)} ${r2(-w + 0.8)} ${bottom}Q${r2(-w - 2.4)} ${mid} ${-w} ${top}Z`
  );
}
/** Knitted ribs across a band: short ticks from its top edge to its bottom. */
function ribs(top: number, bottom: number, sag: number, w: number, from: number, to: number, step: number): string {
  let d = '';
  for (let x = from; x <= to; x += step) {
    const y0 = bandTop(x, top, sag, w) + 1.6;
    const y1 = bandTop(x, bottom, sag + 0.5, w) - 1.4;
    d += `M${r2(x)} ${r2(y0)}L${r2(x + 0.8)} ${r2(y1)}`;
  }
  return d;
}
/** A line along a band at height `y` (sagging like it), between two x. */
function crease(y: number, sag: number, w: number, from: number, to: number): string {
  const mid = (from + to) / 2;
  const ym = bandTop(mid, y, sag, w);
  const y0 = bandTop(from, y, sag, w);
  const y1 = bandTop(to, y, sag, w);
  return `M${r2(from)} ${r2(y0)}Q${r2(mid)} ${r2(2 * ym - (y0 + y1) / 2)} ${r2(to)} ${r2(y1)}`;
}

const SCARF_W = 26.5;
/** Worn low, round the neck under the mouth. */
const LOW_TOP = 10.4;
const LOW_BOT = 18.6;
const LOW_SAG = 5;
/** Pulled up over the mouth and nose, bunched thicker. */
const UP_TOP = 4.2;
const UP_BOT = 19.4;
const UP_SAG = 4.6;
/** The knot at the right front. */
const KNOT =
  'M9 16.4C8.4 12.6 12 10.6 15.2 11.6C17 10.4 20.4 11.6 20.6 14.6C22 16.6 21 20.8 18.4 21.8C16.4 24 12.4 23.8 10.8 21.6C9.4 20.6 9 18.6 9 16.4Z';
const KNOT_FOLD = 'M12 13.4Q15.4 15 15.2 19.4M15.4 11.8Q18.6 13.6 19.6 17M11 19.6Q13 21.4 16 21.6';
/** A short end hanging out of the knot, its fringe just clear of the ground. */
const KNOT_END = 'M13.8 21.8L20.4 21.2L22.6 27.4L15.2 28.2Z';
const KNOT_FRINGE = 'M15.6 28.2L15.4 30M17.4 28L17.4 29.8M19.4 27.8L19.6 29.6M21.4 27.6L21.8 29.2';

/** The long loose end of the scarf, from where it leaves the wrap (the origin) back along -x, waving. */
function tail(wave: number, len: number): string {
  const a = wave;
  const top =
    `M0 -4C${r2(-len * 0.25)} ${r2(-4 - 3 * a)} ${r2(-len * 0.45)} ${r2(-3 + 3.4 * a)} ${r2(-len * 0.7)} ${r2(-3.2 - 2 * a)}` +
    `S${r2(-len * 0.92)} ${r2(-1 + 2.6 * a)} ${r2(-len)} ${r2(-2.4 + 1.2 * a)}`;
  const bottom =
    `L${r2(-len - 0.6)} ${r2(3.6 + 1.2 * a)}` +
    `C${r2(-len * 0.9)} ${r2(4.4 + 2.6 * a)} ${r2(-len * 0.8)} ${r2(3.4 - 1.6 * a)} ${r2(-len * 0.7)} ${r2(3.6 - 2 * a)}` +
    `S${r2(-len * 0.3)} ${r2(4.4 - 3 * a)} 0 4Z`;
  return top + bottom;
}
function tailShade(wave: number, len: number): string {
  const a = wave;
  return (
    `M0 1.2C${r2(-len * 0.3)} ${r2(1.6 - 2.6 * a)} ${r2(-len * 0.6)} ${r2(1.2 + 2 * a)} ${r2(-len)} ${r2(1 + 1.2 * a)}` +
    `L${r2(-len - 0.6)} ${r2(3.6 + 1.2 * a)}C${r2(-len * 0.9)} ${r2(4.4 + 2.6 * a)} ${r2(-len * 0.8)} ${r2(3.4 - 1.6 * a)} ${r2(-len * 0.7)} ${r2(3.6 - 2 * a)}` +
    `S${r2(-len * 0.3)} ${r2(4.4 - 3 * a)} 0 4Z`
  );
}
function tailRibs(wave: number, len: number): string {
  let d = '';
  for (let i = 1; i < 9; i++) {
    const x = -len * (i / 9.4);
    const t = i / 9;
    const off = 2.4 * wave * Math.sin(t * Math.PI * 2.2);
    d += `M${r2(x)} ${r2(-2.4 + off)}L${r2(x - 0.6)} ${r2(2.6 + off)}`;
  }
  return d;
}
function tailFringe(wave: number, len: number): string {
  let d = '';
  for (let i = 0; i < 4; i++) {
    const y = -1.6 + 1.6 * i + 1.2 * wave;
    d += `M${r2(-len - 0.2)} ${r2(y)}L${r2(-len - 4.2)} ${r2(y + 0.6 * (i - 1.5))}`;
  }
  return d;
}
const TAIL_LEN = 60;
function scarfTail(wave: number): Shape[] {
  return [
    { d: tail(wave, TAIL_LEN), fill: 'fxRed', stroke: 'outline', width: O },
    { d: tailShade(wave, TAIL_LEN), fill: 'fxBlack', opacity: 0.24 },
    { d: tailRibs(wave, TAIL_LEN), stroke: 'outline', width: 0.7, opacity: 0.32 },
    { d: `M-4 -2.4C${-TAIL_LEN * 0.3} ${r2(-2.6 - 2.6 * wave)} ${-TAIL_LEN * 0.55} ${r2(-1.8 + 2.4 * wave)} ${-TAIL_LEN * 0.72} ${r2(-2 - 1.6 * wave)}`, stroke: 'fxWhite', width: 1.2, opacity: 0.38 },
    { d: tailFringe(wave, TAIL_LEN), stroke: 'fxRed', width: 1.5 },
    { d: tailFringe(wave, TAIL_LEN), stroke: 'outline', width: 0.5, opacity: 0.5 },
  ];
}

/** The scarf held open between two hands (at ±24, 0), sagging, its ends hanging past the hands. */
const HELD = 'M-24 -3.6Q0 22 24 -3.6L24.6 3.4Q0 30 -24.6 3.4Z';
const HELD_SHADE = 'M-24.4 0.6Q0 26.4 24.4 0.6L24.6 3.4Q0 30 -24.6 3.4Z';
const HELD_ENDS = 'M-27 -2L-21.6 -2.4L-22.6 10L-28.4 9.6ZM27 -2L21.6 -2.4L22.6 10L28.4 9.6Z';
const HELD_FRINGE = 'M-27.8 9.8L-28.2 12M-25.6 10L-25.8 12.2M-23.4 10.2L-23.4 12.2M27.8 9.8L28.2 12M25.6 10L25.8 12.2M23.4 10.2L23.4 12.2';
function heldRibs(): string {
  let d = '';
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    const x = -24 + 48 * t;
    const yT = -3.6 * (1 - t) * (1 - t) + 2 * 22 * t * (1 - t) + -3.6 * t * t;
    const yB = 3.4 * (1 - t) * (1 - t) + 2 * 30 * t * (1 - t) + 3.4 * t * t;
    d += `M${r2(x)} ${r2(yT + 1.4)}L${r2(x)} ${r2(yB - 1.4)}`;
  }
  return d;
}

// ── dark hair, the blade gear ───────────────────────────────────────────────

/** A short dark bob: a crown with a cowlick, a ragged fringe with one lock between the eyes, locks down both sides. */
const HAIR =
  'M-29.6 8.4C-31.8 -6 -30 -22 -18 -29C-10 -33.6 4 -34 14 -30.4L17 -33.4L18.8 -29C27 -24 31.6 -12 29.6 8.4' +
  'L26.6 4.6L25 9.8L21.8 3.6L19.6 6.6C19.4 -2 18.8 -9 16.4 -14.6' +
  'L13.4 -12.6L12.2 -17.6L9.2 -14.6L7.4 -19L4.6 -11.6L2.8 -18.2L0.4 -7.8L-1.6 -17.6L-4.6 -12.4L-7 -18.6L-9.6 -14.6L-12.4 -18.2L-14.6 -13.2L-16.4 -14.8' +
  'C-18.8 -9 -19.4 -2 -19.6 6.6L-21.8 3.6L-23.4 9.8L-25.4 4.6Z';
/** The bob seen behind the body, framing it below the front locks. */
const HAIR_BACK = 'M-31 10C-34 -10 -26 -31 0 -32C26 -31 34 -10 31 10L27 14L24 9L-24 9L-27 14Z';
/** The shadow side of the hair, and the shade under the fringe. */
const HAIR_SHADE =
  'M29.6 8.4C31.6 -12 27 -24 18.8 -29C24 -20 25 -10 23.4 4L25 9.8L26.6 4.6Z' +
  'M-16.4 -14.8L-14.6 -13.2L-12.4 -18.2L-9.6 -14.6L-7 -18.6L-4.6 -12.4L-1.6 -17.6L0.4 -7.8L2.8 -18.2L4.6 -11.6L7.4 -19L9.2 -14.6L12.2 -17.6L13.4 -12.6L16.4 -14.6C12 -20 -10 -21 -16.4 -14.8Z';
/** Strands, following the flow from the crown to the tips. */
const HAIR_STRANDS =
  'M-4 -31Q-14 -25 -22 -10M6 -31Q0 -24 -1.4 -12M15 -28Q12 -22 10 -16M-24 -18Q-27 -6 -25.6 4M24 -18Q27 -6 25.6 4M-14 -30Q-24 -22 -27 -8M2 -31Q-6 -26 -8 -17';
/** The ring of shine across the crown, broken into short zigzags. */
const HAIR_SHEEN = 'M-21 -19.6L-18.4 -23L-15.8 -20.4L-13 -24.4L-10.2 -21.8L-7.4 -25.6L-4.6 -23L-1.6 -26.4L1.4 -23.8L4.4 -26.6L7.2 -24L10 -26L12.4 -23.4';
/** A cool rim of light round the outer edge, so it holds on a dark page. */
const HAIR_RIM = 'M-29.4 5C-31 -8 -29 -21 -18 -28C-10 -32.6 2 -33 10 -31.6';

/** A blade-gear box at the hip, the hilts sticking out of its back (drawn for the right hip; flip it for the left). */
const GEAR_BOX = 'M-7 -5.2L8 -6.4Q10.4 -6.4 10.6 -4L11 3.4Q11 5.6 8.6 5.8L-6.4 6.6Q-8.6 6.6 -8.8 4.4L-9.2 -2.8Q-9.2 -5 -7 -5.2Z';
const GEAR_LINES = 'M-5 -1.4L9 -2.2M-4.8 2L9.2 1.4M-1 -5.6L-0.6 6.2';
const GEAR_HILTS = 'M-9 -3.6L-15.6 -6.2L-16.4 -4.2L-9.2 -1.4ZM-9.2 1.6L-15.8 1L-16 3.2L-9.2 3.8Z';

// ── the giant's hand, the cut, blade light ──────────────────────────────────

/** One thick finger hanging from (`bx`, `by`), `len` long, splayed by `deg`, `w` wide, its tip curling in. */
function finger(bx: number, by: number, len: number, deg: number, w: number): string {
  const a = (deg * Math.PI) / 180;
  const ux = Math.sin(a);
  const uy = Math.cos(a);
  const at = (t: number, side: number, width: number): string =>
    `${r2(bx + ux * len * t + uy * side * width)} ${r2(by + uy * len * t - ux * side * width)}`;
  const tipX = bx + ux * len * 1.05;
  const tipY = by + uy * len * 1.05;
  return (
    `M${at(0, -1, w / 2)}C${at(0.4, -1.1, w / 2)} ${at(0.75, -1, w * 0.46)} ${at(0.92, -1, w * 0.4)}` +
    `Q${r2(tipX)} ${r2(tipY)} ${at(0.92, 1, w * 0.38)}C${at(0.75, 1, w * 0.44)} ${at(0.4, 1.1, w / 2)} ${at(0, 1, w / 2)}Z`
  );
}
/** A crease across a finger at `t` of its length. */
function knuckle(bx: number, by: number, len: number, deg: number, w: number, t: number): string {
  const a = (deg * Math.PI) / 180;
  const ux = Math.sin(a);
  const uy = Math.cos(a);
  const cx = bx + ux * len * t;
  const cy = by + uy * len * t;
  return `M${r2(cx - uy * w * 0.4)} ${r2(cy + ux * w * 0.4)}Q${r2(cx + ux * 1.8)} ${r2(cy + uy * 1.8)} ${r2(cx + uy * w * 0.4)} ${r2(cy - ux * w * 0.4)}`;
}
/** A line down a finger (a muscle fibre). */
function fibre(bx: number, by: number, len: number, deg: number, off: number): string {
  const a = (deg * Math.PI) / 180;
  const ux = Math.sin(a);
  const uy = Math.cos(a);
  return `M${r2(bx + uy * off)} ${r2(by - ux * off)}L${r2(bx + ux * len * 0.86 + uy * off * 0.7)} ${r2(by + uy * len * 0.86 - ux * off * 0.7)}`;
}
/** The four fingers and the thumb: base x, base y, length, splay, width. */
const FINGERS: readonly (readonly [number, number, number, number, number])[] = [
  [-25, 6, 42, -24, 11.5],
  [-9, 10, 50, -8, 12],
  [8, 10, 48, 6, 12],
  [24, 5, 40, 22, 11],
  [-31, -8, 38, -64, 12.5],
];
const REACH_FINGERS = FINGERS.map(([x, y, l, d, w]) => finger(x, y, l, d, w)).join('');
const REACH_KNUCKLES = FINGERS.map(([x, y, l, d, w]) => knuckle(x, y, l, d, w, 0.42) + knuckle(x, y, l, d, w, 0.72)).join('');
const REACH_FINGER_FIBRES = FINGERS.map(([x, y, l, d]) => fibre(x, y, l, d, -2) + fibre(x, y, l, d, 2.4)).join('');
const REACH_NAILS = FINGERS.map(([x, y, l, d, w]) => knuckle(x, y, l, d, w * 0.8, 0.92)).join('');
/** A skinless giant forearm coming down from far above, the hand open to grab (palm at the origin). */
const REACH_ARM = 'M-26 -260C-28 -170 -30 -90 -34 -22L32 -20C29 -90 27 -170 25 -260Z';
const REACH_PALM = 'M-34 -26C-40 -10 -37 6 -29 16C-14 22 14 22 28 14C37 4 38 -12 33 -24C18 -31 -18 -32 -34 -26Z';
const REACH_SHADE = 'M12 -260C14 -170 15 -90 16 -24L32 -20C29 -90 27 -170 25 -260ZM14 -28C26 -26 33 -12 28 14C22 18 16 19 12 19C18 4 18 -14 14 -28Z';
/** Muscle bundles down the forearm and across the palm. */
const REACH_FIBRES =
  'M-18 -250C-19 -170 -21 -100 -24 -30M-8 -254C-9 -170 -10 -100 -11 -30M2 -254C2 -170 2 -100 1 -28M12 -252C13 -170 14 -100 14 -26' +
  'M-30 -10Q-10 -2 30 -8M-31 4Q-6 12 31 6M-24 -24Q-12 -30 0 -22Q12 -30 24 -24';
const REACH_LIT = 'M-22 -248C-23 -170 -25 -100 -29 -32M-32 -22Q-36 -6 -31 10';
const REACH_TENDONS = 'M-30 -40Q-32 -80 -28 -140M18 -40Q20 -90 18 -150';

/** A crescent of blade light, swept left to right along an arc. */
const SLASH = 'M-40 8C-26 -16 10 -24 42 -10C14 -15 -16 -10 -40 8Z';
const SLASH_CORE = 'M-34 5C-20 -12 10 -18 36 -10C12 -13 -14 -8 -34 5Z';
/** The two cuts in the giant's wrist, steaming. */
const CUT_X = 'M-20 -12L20 10L19 12.4L-21 -9.6ZM-20 11L19 -12.6L21 -10.4L-18.4 13Z';

/** Houses with pitched roofs and chimneys standing on y = 0, from x `a` to `b`, `h` their height. */
function roofs(a: number, b: number, h: number): string {
  let d = '';
  let i = 0;
  for (let x = a; x < b - 10; x += 30, i++) {
    const w = 26 + 6 * ((i * 7) % 3);
    const wall = (24 + 10 * ((i * 5) % 3)) * h;
    const peak = wall + 16 * h;
    d += `M${x} 0V${r2(-wall)}L${r2(x + w / 2)} ${r2(-peak)}L${x + w} ${r2(-wall)}V0Z`;
    if (i % 2 === 0) d += `M${x + w - 8} ${r2(-wall - 4)}V${r2(-peak + 2)}H${x + w - 4}V${r2(-wall - 8)}Z`;
  }
  return d;
}
/** Lit windows in the same houses. */
function windows(a: number, b: number): string {
  let d = '';
  let i = 0;
  for (let x = a; x < b - 10; x += 30, i++) {
    if (i % 3 === 1) continue;
    const wall = 24 + 10 * ((i * 5) % 3);
    d += `M${x + 6} ${r2(-wall + 8)}h4v5h-4Z`;
  }
  return d;
}

const scarfSprites = {
  /** The red scarf wrapped low round its neck, knotted at the right; draw it in front, centred on the body. */
  p36Scarf: [
    { d: band(LOW_TOP + 1.6, LOW_BOT + 1.6, LOW_SAG, SCARF_W - 1), fill: 'fxBlack', opacity: 0.22 },
    { d: band(LOW_TOP, LOW_BOT, LOW_SAG, SCARF_W), fill: 'fxRed', stroke: 'outline', width: O },
    { d: band(LOW_TOP + 5, LOW_BOT, LOW_SAG + 0.4, SCARF_W - 0.4), fill: 'fxBlack', opacity: 0.22 },
    { d: ribs(LOW_TOP, LOW_BOT, LOW_SAG, SCARF_W, -22, 8, 3.2), stroke: 'outline', width: 0.7, opacity: 0.3 },
    { d: crease(LOW_TOP + 4.4, LOW_SAG, SCARF_W, -23, 6), stroke: 'outline', width: 1, opacity: 0.55 },
    { d: crease(LOW_TOP + 1.6, LOW_SAG, SCARF_W, -21, 4), stroke: 'fxWhite', width: 1.3, opacity: 0.4 },
    { d: KNOT_END, fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: KNOT_FRINGE, stroke: 'fxRed', width: 1.3 },
    { d: KNOT, fill: 'fxRed', stroke: 'outline', width: O },
    { d: KNOT_FOLD, stroke: 'outline', width: 0.9, opacity: 0.5 },
    { d: 'M11.2 14Q12.8 12.2 15 12.4M17 12.6Q19 12.8 19.6 14.6', stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
  ],
  /** The scarf pulled up over the mouth and nose, bunched in soft folds. */
  p36ScarfUp: [
    { d: band(UP_TOP + 1.4, UP_BOT + 1.4, UP_SAG, SCARF_W - 1), fill: 'fxBlack', opacity: 0.22 },
    { d: band(UP_TOP, UP_BOT, UP_SAG, SCARF_W), fill: 'fxRed', stroke: 'outline', width: O },
    { d: band(UP_TOP + 9, UP_BOT, UP_SAG + 0.4, SCARF_W - 0.4), fill: 'fxBlack', opacity: 0.24 },
    { d: ribs(UP_TOP, UP_BOT, UP_SAG, SCARF_W, -22, 8, 3.2), stroke: 'outline', width: 0.7, opacity: 0.28 },
    { d: crease(UP_TOP + 4.6, UP_SAG, SCARF_W, -24, 9) + crease(UP_TOP + 9.4, UP_SAG, SCARF_W, -22, 6), stroke: 'outline', width: 1, opacity: 0.5 },
    { d: crease(UP_TOP + 1.4, UP_SAG, SCARF_W, -22, 20), stroke: 'fxWhite', width: 1.5, opacity: 0.45 },
    { d: crease(UP_TOP + 6.2, UP_SAG, SCARF_W, -18, 2), stroke: 'fxWhite', width: 1, opacity: 0.25 },
    { d: KNOT_END, fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: KNOT_FRINGE, stroke: 'fxRed', width: 1.3 },
    { d: KNOT, fill: 'fxRed', stroke: 'outline', width: O },
    { d: KNOT_FOLD, stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  /** The scarf's long loose end, from the wrap (the origin) back along -x; two waves to flick between in the wind. */
  p36ScarfTailA: scarfTail(1),
  p36ScarfTailB: scarfTail(-1),
  /** The scarf unwound and held open between two hands at (±24, 0). */
  p36ScarfHeld: [
    { d: HELD, fill: 'fxRed', stroke: 'outline', width: O },
    { d: HELD_SHADE, fill: 'fxBlack', opacity: 0.24 },
    { d: heldRibs(), stroke: 'outline', width: 0.7, opacity: 0.3 },
    { d: 'M-18 1.4Q0 17 18 1.4', stroke: 'fxWhite', width: 1.3, opacity: 0.4 },
    { d: HELD_ENDS, fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: HELD_FRINGE, stroke: 'fxRed', width: 1.3 },
  ],
  /** Short dark hair: a bob with a ragged fringe that stops above the eyes. Draw it in front, centred on the body. */
  p36Hair: [
    { d: HAIR, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: HAIR, fill: 'fxPurple', opacity: 0.12 },
    { d: HAIR_SHADE, fill: 'fxBlack', opacity: 0.55 },
    { d: HAIR_STRANDS, stroke: 'fxGrey', width: 0.8, opacity: 0.5 },
    { d: HAIR_SHEEN, stroke: 'fxWhite', width: 1.6, opacity: 0.42 },
    { d: HAIR_RIM, stroke: 'fxBlue', width: 1.2, opacity: 0.6 },
  ],
  /** The back of the bob, behind the body, framing it. */
  p36HairBack: [
    { d: HAIR_BACK, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-31 8C-33 -6 -30 -18 -24 -25M31 8C33 -6 30 -18 24 -25', stroke: 'fxBlue', width: 1.2, opacity: 0.5 },
  ],
  /** The blade-gear box at the right hip, hilts out the back. */
  p36GearBox: [
    { d: GEAR_HILTS, fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: GEAR_BOX, fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M-6 1L10.8 0.2L11 3.4Q11 5.6 8.6 5.8L-6.4 6.6Q-8.6 6.6 -8.8 4.4Z', fill: 'metalShade', opacity: 0.8 },
    { d: GEAR_LINES, stroke: 'outline', width: 0.7, opacity: 0.5 },
    { d: 'M-6 -3.8L8 -4.8', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],
  /** A skinless giant's forearm coming down from far above, hand open to grab; the palm is the origin. */
  p36Reach: [
    { d: REACH_ARM, fill: 'fxRed', stroke: 'outline', width: O },
    { d: REACH_ARM, fill: 'fxBrown', opacity: 0.35 },
    { d: REACH_PALM, fill: 'fxRed', stroke: 'outline', width: O },
    { d: REACH_PALM, fill: 'fxBrown', opacity: 0.2 },
    { d: REACH_FINGERS, fill: 'fxRed', stroke: 'outline', width: O },
    { d: REACH_FINGERS, fill: 'fxBrown', opacity: 0.25 },
    { d: REACH_SHADE, fill: 'fxBlack', opacity: 0.3 },
    { d: REACH_FIBRES + REACH_FINGER_FIBRES, stroke: 'fxBlack', width: 1.1, opacity: 0.3 },
    { d: REACH_TENDONS, stroke: 'fxPink', width: 2, opacity: 0.45 },
    { d: REACH_LIT, stroke: 'fxPink', width: 1.6, opacity: 0.8 },
    { d: REACH_KNUCKLES, stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: REACH_NAILS, stroke: 'fxPink', width: 1.8, opacity: 0.85 },
  ],
  /** Two cuts crossed in the giant's wrist, steaming. */
  p36Cut: [
    { d: ellipse(0, 0, 30, 20), fill: 'softWhite', opacity: 0.85 },
    { d: CUT_X, fill: 'fxBlack', opacity: 0.55 },
    { d: CUT_X, stroke: 'fxWhite', width: 1, opacity: 0.9 },
  ],
  /** A crescent of blade light swept along an arc, left to right. */
  p36Slash: [
    { d: ellipse(0, -6, 44, 16), fill: 'softCyan', opacity: 0.5 },
    { d: SLASH, fill: 'fxWhite', opacity: 0.95 },
    { d: SLASH, stroke: 'fxCyan', width: 0.9, opacity: 0.8 },
    { d: SLASH_CORE, fill: 'glowWhite' },
  ],
  /** A cold dusk: a deep blue sky darkening upward, a last pale band low down, a faint moon. Soft at every edge. */
  p36Dusk: [
    { d: ellipse(0, -40, 230, 150), fill: 'softBlue', opacity: 0.55 },
    { d: ellipse(0, -110, 200, 90), fill: 'softPurple', opacity: 0.35 },
    { d: ellipse(0, 10, 220, 46), fill: 'softPink', opacity: 0.22 },
    { d: ellipse(0, 18, 200, 24), fill: 'softWhite', opacity: 0.22 },
    { d: circle(-110, -150, 22), fill: 'softWhite', opacity: 0.4 },
    { d: circle(-110, -150, 8), fill: 'fxWhite', opacity: 0.7 },
    { d: circle(-106, -152, 7), fill: 'fxBlue', opacity: 0.25 },
  ],
  /** A faint drift of steam across a battlefield. */
  p36Haze: [
    { d: ellipse(0, 0, 40, 18), fill: 'softWhite', opacity: 0.32 },
    { d: 'M-22 4C-28 4 -28 -4 -21 -5C-20 -12 -8 -13 -5 -7C0 -13 12 -12 13 -5C21 -6 24 4 17 5Z', fill: 'fxWhite', opacity: 0.07 },
  ],
  /** A row of town roofs in the smoke, standing on the ground (the origin), fainter toward both ends. */
  p36Roofs: [
    { d: ellipse(-40, -70, 150, 60), fill: 'softOrange', opacity: 0.35 },
    { d: roofs(-190, -100, 0.7), fill: 'fxGrey', opacity: 0.2 },
    { d: roofs(100, 190, 0.7), fill: 'fxGrey', opacity: 0.2 },
    { d: roofs(-100, 100, 1), fill: 'fxGrey', opacity: 0.36 },
    { d: roofs(-100, 100, 1), stroke: 'outline', width: 1, opacity: 0.35 },
    { d: windows(-100, 100), fill: 'fxOrange', opacity: 0.6 },
    { d: ellipse(0, -4, 200, 16), fill: 'softWhite', opacity: 0.25 },
  ],
  /** A warm glow round something wrapped up warm. */
  p36Warm: [
    { d: circle(0, 0, 50), fill: 'softOrange', opacity: 0.7 },
    { d: circle(0, 0, 30), fill: 'softGold', opacity: 0.5 },
  ],
} satisfies Record<string, readonly Shape[]>;

// ── the charge: horse, cloak, flares, the thrower, rocks, dust ──────────────

/** A horse in profile, galloping to the right; its origin is the saddle, where a rider sits. The hooves reach y ≈ 38. */
const HORSE =
  'M14 -2C20 -8 26 -16 32 -21L34 -27L37 -22C42 -22 46 -18 50 -14L58 -7C60 -5 60 -1 57 0L50 1C46 1 43 -1 40 0' +
  'C38 4 36 8 32 12C30 18 26 22 20 23L-20 24C-30 24 -37 20 -37 12C-37 6 -34 2 -30 0C-20 -3 0 -3 14 -2Z';
const HORSE_BELLY = 'M32 12C30 18 26 22 20 23L-20 24C-30 24 -37 20 -37 12C-28 18 -10 18 6 17C18 16 26 14 32 12Z';
const HORSE_LIT = 'M-30 2C-20 -1 0 -1 12 0M18 -6C24 -12 28 -16 32 -20M42 -19C46 -16 50 -12 54 -9';
const HORSE_MUSCLE = 'M22 4Q26 10 24 18M-24 6Q-30 12 -28 20M36 -4Q40 -8 46 -8';
const HORSE_MANE = 'M35 -24C30 -24 22 -16 12 -6L5 -3L11 -10L2 -9L13 -16L6 -16L19 -21L14 -23C22 -27 30 -28 35 -24Z';
const HORSE_TAIL = 'M-33 4C-42 -1 -52 0 -62 -4C-58 3 -51 7 -45 9C-51 12 -57 12 -62 13C-53 17 -42 15 -35 10Z';
const HORSE_TACK = 'M38 -19L52 -7M45 -3L51 -12M52 -7L56 -5';
const SADDLE_CLOTH = 'M-14 -2C-12 -4 10 -4 12 -2L13 9C2 11 -10 11 -15 9Z';
type Leg = readonly [number, number, number, number, number, number, number, number];
const legPath = (legs: readonly Leg[]): string =>
  legs.map(([a, b, c, d, e, f, g, h]) => `M${a} ${b}L${c} ${d}L${e} ${f}L${g} ${h}`).join('');
const hoofPath = (legs: readonly Leg[]): string => legs.map((leg) => ellipse(leg[6], leg[7], 2.8, 1.8)).join('');
/** Far front, far hind; near front, near hind: shoulder, knee, fetlock, hoof. */
const GALLOP: readonly (readonly [readonly Leg[], readonly Leg[]])[] = [
  // Stretched out, in the air.
  [
    [[18, 18, 30, 28, 38, 34, 41, 37], [-22, 16, -30, 28, -38, 34, -43, 36]],
    [[22, 18, 34, 26, 44, 30, 49, 33], [-26, 16, -34, 26, -44, 30, -51, 32]],
  ],
  // Gathered under it.
  [
    [[18, 18, 22, 30, 18, 36, 18, 38], [-22, 16, -20, 28, -16, 35, -13, 38]],
    [[22, 18, 20, 28, 12, 32, 9, 36], [-26, 16, -18, 28, -10, 34, -7, 38]],
  ],
  // One forefoot down, the other reaching.
  [
    [[18, 18, 30, 24, 36, 29, 41, 29], [-22, 16, -14, 24, -10, 30, -7, 31]],
    [[22, 18, 24, 28, 26, 35, 27, 38], [-26, 16, -30, 28, -34, 35, -36, 38]],
  ],
];
function horse(frame: number): Shape[] {
  const [far, near] = GALLOP[frame] ?? GALLOP[0] ?? [[], []];
  return [
    { d: legPath(far), stroke: 'outline', width: 6 },
    { d: legPath(far), stroke: 'fxBrown', width: 3.8 },
    { d: legPath(far), stroke: 'fxBlack', width: 3.8, opacity: 0.35 },
    { d: hoofPath(far), fill: 'fxBlack', stroke: 'outline', width: 0.8 },
    { d: HORSE_TAIL, fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: HORSE, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: HORSE_BELLY, fill: 'fxBlack', opacity: 0.25 },
    { d: HORSE_LIT, stroke: 'fxWhite', width: 1.4, opacity: 0.35 },
    { d: HORSE_MUSCLE, stroke: 'outline', width: 0.9, opacity: 0.4 },
    { d: HORSE_MANE, fill: 'fxBlack', stroke: 'outline', width: 1.1 },
    { d: legPath(near), stroke: 'outline', width: 6.4 },
    { d: legPath(near), stroke: 'fxBrown', width: 4.2 },
    { d: hoofPath(near), fill: 'fxBlack', stroke: 'outline', width: 0.8 },
    { d: HORSE_TACK, stroke: 'outline', width: 1 },
    { d: circle(44, -14, 1.4) + circle(56.4, -3.6, 0.8), fill: 'outline' },
    { d: SADDLE_CLOTH, fill: 'fxGreen', stroke: 'outline', width: 1.1 },
  ];
}

/** A green cloak streaming back from its shoulders (the origin) to the left. */
function cloak(wave: number): string {
  const a = wave;
  return (
    `M8 -16C-4 -18 -18 ${r2(-16 - 3 * a)} -32 ${r2(-10 + 3 * a)}C-44 ${r2(-4 - 3 * a)} -54 ${r2(-4 + 2 * a)} -66 ${r2(-6 - 2 * a)}` +
    `L-60 ${r2(1 + a)}L-70 ${r2(5 - a)}L-58 ${r2(9 + a)}L-64 ${r2(15 - a)}L-48 ${r2(16 + a)}L-50 ${r2(22 - a)}C-36 ${r2(24 - 2 * a)} -22 26 -10 24C0 20 6 8 8 -16Z` +
    `M10 -20C4 -26 -8 -26 -14 -18C-10 -12 4 -12 10 -20Z`
  );
}
function cloakFolds(wave: number): string {
  const a = wave;
  return `M-4 -12Q-20 ${r2(-6 + 3 * a)} -36 ${r2(-2 - 2 * a)}M-6 0Q-24 ${r2(6 - 3 * a)} -44 ${r2(8 + 2 * a)}M-4 12Q-18 ${r2(16 + 2 * a)} -32 ${r2(18 - a)}`;
}
function cloakSprite(wave: number): Shape[] {
  return [
    { d: cloak(wave), fill: 'fxGreen', stroke: 'outline', width: O },
    { d: cloak(wave), fill: 'fxBlack', opacity: 0.3 },
    { d: cloakFolds(wave), stroke: 'outline', width: 1, opacity: 0.45 },
    { d: `M6 -15C-6 -17 -18 ${r2(-15 - 3 * wave)} -30 ${r2(-10 + 3 * wave)}`, stroke: 'fxWhite', width: 1.4, opacity: 0.35 },
  ];
}

/**
 * A far-off hairy giant, hunched, facing left, its feet at the origin: a great
 * shaggy hump of shoulders, a small head thrust low and forward, a thick hairy
 * forearm hanging to the ground, short bowed legs. Two drawings: winding up and throwing.
 */
const THROWER_BODY: readonly Pt[] = [
  [-24, 0], [-26, -8], [-18, -22], [-20, -44], [-28, -66], [-36, -90], [-42, -112], [-46, -126], [-50, -132],
  [-58, -136], [-62, -148], [-56, -160], [-44, -163], [-34, -160], [-20, -176], [2, -184], [24, -176], [38, -156],
  [40, -128], [34, -100], [26, -74], [30, -46], [24, -20], [30, -4], [32, 0], [10, 0], [6, -14], [0, -34], [-6, -16], [-4, 0],
];
/** The shaggy mane over the hump and down the back, as a line of points (outside edge) and the centre it bristles away from. */
const MANE_LINE: readonly Pt[] = [
  [-36, -158], [-28, -170], [-16, -180], [-2, -186], [12, -184], [26, -176], [36, -162], [42, -146], [42, -128], [38, -110], [32, -92], [28, -76],
];
function bristle(line: readonly Pt[], cx: number, cy: number, out: number, inner: number): string {
  const norm = (x: number, y: number): Pt => {
    const l = Math.hypot(x - cx, y - cy) || 1;
    return [(x - cx) / l, (y - cy) / l];
  };
  const first = line[0] ?? [0, 0];
  let d = `M${r2(first[0])} ${r2(first[1])}`;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1] ?? first;
    const b = line[i] ?? first;
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const [nx, ny] = norm(mx, my);
    const lean = i % 2 ? 3 : -2;
    d += `L${r2(mx + nx * out + lean)} ${r2(my + ny * out)}L${r2(b[0])} ${r2(b[1])}`;
  }
  for (let i = line.length - 1; i >= 0; i--) {
    const a = line[i] ?? first;
    const [nx, ny] = norm(a[0], a[1]);
    d += `L${r2(a[0] - nx * inner)} ${r2(a[1] - ny * inner)}`;
  }
  return d + 'Z';
}
const THROWER_MANE = bristle(MANE_LINE, 0, -120, 11, 12);
const THROWER_SHADE = 'M24 -176C34 -168 40 -150 40 -128C40 -110 34 -94 26 -74C28 -60 30 -46 28 -32L24 -20L30 -4L32 0L18 0C18 -20 20 -40 18 -60C22 -84 30 -110 28 -134C26 -154 18 -168 8 -180Z';
/** Sinews: the chest under the hump, the belly, the thigh. */
const THROWER_SINEW = 'M-44 -120Q-32 -112 -18 -122M-40 -104Q-30 -98 -18 -104M-36 -88Q-28 -84 -18 -88M-22 -44Q-28 -32 -22 -16M12 -64Q22 -50 20 -30M-6 -150Q4 -140 2 -122';
/** The hanging forearm, thick and hairy, knuckles on the ground. */
const HANGING_ARM = 'M-36 -132C-54 -124 -64 -106 -68 -80C-70 -56 -70 -30 -68 -10C-66 -2 -50 -2 -48 -10C-48 -30 -44 -56 -40 -80C-36 -98 -26 -110 -12 -118Z';
const HANGING_FUR = 'M-62 -112L-69 -108L-64 -104M-69 -96L-76 -92L-69 -88M-70 -74L-77 -70L-70 -66M-70 -52L-77 -48L-70 -44M-68 -30L-75 -26L-68 -22';
const ARM_BACK = 'M8 -170C24 -182 40 -198 50 -216C56 -228 66 -232 74 -226C80 -218 76 -208 68 -204C56 -186 40 -164 26 -150Z';
const ARM_FORWARD = 'M-18 -160C-40 -156 -66 -146 -92 -132C-102 -128 -112 -128 -114 -120C-114 -110 -104 -106 -94 -110C-66 -120 -40 -128 -14 -134Z';
const HEAD_FEATURES = 'M-60 -145L-50 -144M-58 -158Q-52 -162 -46 -158';
function thrower(arm: string): Shape[] {
  return [
    { d: ellipse(0, -96, 100, 116), fill: 'softBrown', opacity: 0.5 },
    { d: arm, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: arm, fill: 'fxGold', opacity: 0.22 },
    { d: THROWER_MANE, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: THROWER_MANE, fill: 'fxBlack', opacity: 0.25 },
    { d: smooth(THROWER_BODY), fill: 'fxBrown', stroke: 'outline', width: O },
    { d: smooth(THROWER_BODY), fill: 'fxGold', opacity: 0.3 },
    { d: THROWER_SHADE, fill: 'fxBlack', opacity: 0.3 },
    { d: THROWER_SINEW, stroke: 'outline', width: 1.4, opacity: 0.5 },
    { d: HANGING_ARM, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: HANGING_ARM, fill: 'fxGold', opacity: 0.26 },
    { d: HANGING_FUR, stroke: 'outline', width: 1.6, opacity: 0.7 },
    { d: HEAD_FEATURES, stroke: 'outline', width: 1.6 },
    { d: circle(-55, -152, 1.8), fill: 'fxWhite' },
    { d: 'M-56 -160C-48 -166 -38 -164 -34 -160M-62 -146C-64 -134 -54 -128 -46 -126M-66 -110C-68 -80 -68 -40 -67 -14', stroke: 'fxGold', width: 1.4, opacity: 0.5 },
  ];
}

const ROCK = 'M-14 3L-11 -9L0 -14L12 -9L15 3L8 12L-6 12Z';

const chargeSprites = {
  /** A galloping horse, three drawings to cycle; the saddle is the origin. */
  p36HorseA: horse(0),
  p36HorseB: horse(1),
  p36HorseC: horse(2),
  /** The near side of the saddle, drawn over the rider's seat so it sits in it. */
  p36Seat: [
    { d: 'M-15 -3C-12 -6 10 -6 13 -3L14 4C2 7 -10 7 -16 4Z', fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: 'M-15 1C-6 3 6 3 14 1L14 4C2 7 -10 7 -16 4Z', fill: 'fxBlack', opacity: 0.35 },
  ],
  /** A green cloak streaming back from the shoulders: two drawings to flap between. */
  p36CloakA: cloakSprite(1),
  p36CloakB: cloakSprite(-1),
  /** A signal flare: a green star of light with a white heart. */
  p36Flare: [
    { d: circle(0, 0, 16), fill: 'softGreen', opacity: 0.9 },
    { d: circle(0, 0, 8), fill: 'glowGreen' },
    { d: 'M-6 0L0 -1.2L6 0L0 1.2ZM0 -6L1.2 0L0 6L-1.2 0Z', fill: 'fxWhite' },
    { d: circle(0, 0, 2.4), fill: 'fxWhite' },
  ],
  /** A puff of the flare's green smoke. */
  p36SmokeGreen: [
    { d: circle(0, 0, 13), fill: 'softGreen', opacity: 0.85 },
    { d: 'M-8 3C-12 3 -12 -2 -8 -3C-8 -8 -1 -9 1 -5C4 -9 11 -7 10 -2C14 -1 13 4 9 4Z', fill: 'fxGreen', opacity: 0.35 },
    { d: 'M-6 -3Q-4 -6 -1 -5', stroke: 'fxWhite', width: 1, opacity: 0.4 },
  ],
  /** The far-off giant winding up, its throwing arm raised behind it. */
  p36ThrowerUp: thrower(ARM_BACK),
  /** The same, the arm flung forward. */
  p36ThrowerThrow: thrower(ARM_FORWARD),
  /** A hurled chunk of rock. */
  p36Rock: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M15 3L8 12L-6 12L-3 3L6 0Z', fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-11 -9L0 -14L12 -9L3 -4Z', fill: 'fxWhite', opacity: 0.35 },
    { d: 'M-5 -3L1 5M3 -9L6 -1M-9 4L-4 2', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],
  /** Dust thrown up where a rock lands. */
  p36Plume: [
    { d: ellipse(0, -8, 26, 18), fill: 'softBrown', opacity: 0.9 },
    { d: 'M-18 4C-26 4 -26 -6 -18 -7C-20 -16 -8 -20 -3 -13C0 -22 14 -20 13 -10C22 -12 26 0 18 4Z', fill: 'fxBrown', opacity: 0.7 },
    { d: 'M-12 -8Q-8 -14 -2 -12M4 -12Q10 -16 12 -10', stroke: 'fxWhite', width: 1.2, opacity: 0.3 },
  ],
  /** A great bank of dust rolling along behind the charge. */
  p36DustBank: [
    { d: ellipse(0, -20, 130, 46), fill: 'softBrown', opacity: 0.85 },
    { d: ellipse(-40, -30, 70, 32), fill: 'softGold', opacity: 0.25 },
    { d: 'M-90 6C-104 6 -104 -10 -92 -12C-96 -28 -76 -34 -66 -24C-62 -40 -38 -40 -34 -26C-26 -44 2 -42 4 -26C12 -38 36 -36 36 -22C48 -30 66 -24 62 -12C76 -14 84 4 70 6Z', fill: 'fxBrown', opacity: 0.3 },
  ],
  /** A clump of grass whipping past along the ground. */
  p36Tuft: [{ d: 'M-4 0L-7 -6M-1 0L-1 -8M2 0L5 -7M5 0L9 -4', stroke: 'leaf', width: 1.6 }],
} satisfies Record<string, readonly Shape[]>;

// ── the march of the colossal giants ────────────────────────────────────────

type Pt = readonly [number, number];
/** A smooth closed outline through the points (a Catmull-Rom curve), scaled by `s` about the origin and moved by (`ox`, `oy`). */
function smooth(pts: readonly Pt[], s = 1, ox = 0, oy = 0): string {
  const n = pts.length;
  const P = (i: number): Pt => pts[((i % n) + n) % n] ?? [0, 0];
  const X = (v: number): number => r2(ox + v * s);
  const Y = (v: number): number => r2(oy + v * s);
  let d = `M${X(P(0)[0])} ${Y(P(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    d +=
      `C${X(p1[0] + (p2[0] - p0[0]) / 6)} ${Y(p1[1] + (p2[1] - p0[1]) / 6)} ` +
      `${X(p2[0] - (p3[0] - p1[0]) / 6)} ${Y(p2[1] - (p3[1] - p1[1]) / 6)} ${X(p2[0])} ${Y(p2[1])}`;
  }
  return d + 'Z';
}
/** A colossal skinless giant in profile, walking right, its feet on the origin, 300 tall: head and trunk. */
const COLOSSUS_TRUNK: readonly Pt[] = [
  [-22, -232], [-32, -254], [-28, -282], [-12, -298], [10, -302], [30, -292], [40, -274], [45, -263], [40, -256],
  [49, -247], [44, -240], [49, -232], [46, -222], [30, -217], [18, -213], [36, -200], [52, -180], [46, -150],
  [40, -128], [34, -108], [-30, -106], [-42, -128], [-40, -170], [-36, -206],
];
/** Legs: striding out, and passing under it. */
const LEG_OUT_NEAR: readonly Pt[] = [[-8, -122], [24, -122], [44, -64], [48, -14], [66, -5], [66, 1], [34, 1], [31, -10], [20, -56], [-10, -100]];
const LEG_OUT_FAR: readonly Pt[] = [[-24, -118], [4, -116], [-18, -58], [-34, -12], [-26, -3], [-26, 1], [-60, 1], [-52, -10], [-42, -58], [-32, -100]];
const LEG_PASS_NEAR: readonly Pt[] = [[-8, -122], [22, -120], [18, -60], [16, -12], [34, -4], [34, 1], [2, 1], [0, -10], [-4, -58], [-12, -100]];
const LEG_PASS_FAR: readonly Pt[] = [[-20, -118], [8, -116], [22, -64], [14, -34], [30, -26], [28, -18], [-2, -20], [0, -36], [0, -62], [-24, -100]];
/** Arms: swung back, and swung forward. */
const ARM_BACK_PTS: readonly Pt[] = [[-12, -216], [18, -212], [8, -170], [-12, -130], [-18, -110], [-30, -104], [-36, -114], [-28, -134], [-10, -174]];
const ARM_FORE_PTS: readonly Pt[] = [[-12, -216], [18, -212], [24, -170], [38, -132], [44, -110], [34, -102], [24, -112], [20, -132], [-2, -172]];
/** Muscle: the grooves between the bundles, and the fibres caught by the light. */
const COLOSSUS_GROOVES =
  'M-20 -288Q-6 -280 2 -294M-26 -262Q-10 -268 14 -262M22 -282Q32 -272 34 -258M-30 -238Q-18 -236 -10 -226' +
  'M-20 -206Q4 -196 30 -204M-26 -186Q0 -174 40 -182M-30 -166Q-4 -156 42 -160M-32 -146Q0 -136 40 -140M-34 -126Q0 -118 36 -122' +
  'M12 -206Q22 -170 18 -112M-8 -204Q-14 -160 -10 -112';
const COLOSSUS_FIBRES =
  'M38 -196Q48 -184 46 -164M42 -150Q40 -138 36 -126M-6 -294Q14 -300 28 -290M42 -270Q44 -264 42 -260M-34 -200Q-38 -170 -36 -140';
/** The lipless mouth: bared teeth from cheek to chin. */
const COLOSSUS_TEETH = 'M26 -246L46 -243L48 -233L45 -226L26 -228Z';
const COLOSSUS_TOOTH_LINES = 'M30 -245V-228M34 -245V-228M38 -244V-227M42 -244V-227M26 -236L48 -235';
const COLOSSUS_CHEEK = 'M10 -252Q20 -256 26 -246M10 -228Q18 -224 26 -228M14 -246L26 -246M14 -236L26 -236';
/** The deep eye socket, the nose hole. */
const COLOSSUS_SOCKET = 'M30 -262Q38 -266 42 -258Q38 -252 30 -254Q27 -258 30 -262Z';
const COLOSSUS_NOSE = 'M43 -250L47 -246L43 -244Z';
function colossus(stride: boolean): Shape[] {
  const legNear = stride ? LEG_OUT_NEAR : LEG_PASS_NEAR;
  const legFar = stride ? LEG_OUT_FAR : LEG_PASS_FAR;
  const armNear = stride ? ARM_BACK_PTS : ARM_FORE_PTS;
  const armFar = stride ? ARM_FORE_PTS : ARM_BACK_PTS;
  return [
    { d: smooth(legFar) + smooth(armFar, 1, 8, 2), fill: 'fxBrown', stroke: 'outline', width: O },
    { d: smooth(legFar) + smooth(armFar, 1, 8, 2), fill: 'fxBlack', opacity: 0.45 },
    { d: smooth(COLOSSUS_TRUNK), fill: 'fxRed', stroke: 'outline', width: O },
    { d: smooth(COLOSSUS_TRUNK), fill: 'fxBrown', opacity: 0.55 },
    { d: 'M-36 -206L-40 -170L-42 -128L-30 -106L-10 -106C-22 -140 -24 -190 -22 -232L-32 -254Z', fill: 'fxBlack', opacity: 0.3 },
    { d: COLOSSUS_GROOVES, stroke: 'fxBlack', width: 1.6, opacity: 0.4 },
    { d: COLOSSUS_FIBRES, stroke: 'fxPink', width: 2, opacity: 0.55 },
    { d: COLOSSUS_CHEEK, stroke: 'fxBlack', width: 1.3, opacity: 0.5 },
    { d: COLOSSUS_TEETH, fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: COLOSSUS_TOOTH_LINES, stroke: 'outline', width: 0.8, opacity: 0.7 },
    { d: COLOSSUS_SOCKET + COLOSSUS_NOSE, fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: circle(36, -258, 5), fill: 'glowGold', opacity: 0.8 },
    { d: smooth(legNear) + smooth(armNear), fill: 'fxRed', stroke: 'outline', width: O },
    { d: smooth(legNear) + smooth(armNear), fill: 'fxBrown', opacity: 0.45 },
    { d: stride ? 'M4 -112Q26 -90 36 -64M-6 -200Q-2 -170 -14 -136M38 -62Q44 -36 44 -14' : 'M6 -112Q12 -86 8 -60M2 -200Q14 -170 30 -134M8 -58Q6 -34 8 -12', stroke: 'fxPink', width: 1.8, opacity: 0.5 },
    { d: 'M-10 -296Q8 -306 28 -294M44 -266Q48 -256 48 -248', stroke: 'fxGold', width: 1.6, opacity: 0.45 },
  ];
}
/** A row of far giants, flat against the haze, each with a pale glint for an eye. */
const ROW_X = [-200, -120, -40, 40, 120, 200] as const;
function giantRow(stride: boolean): string {
  let d = '';
  for (let i = 0; i < ROW_X.length; i++) {
    const s = 0.34 + 0.04 * ((i * 3) % 3);
    const x = ROW_X[i] ?? 0;
    const out = (i % 2 === 0) === stride;
    d += smooth(COLOSSUS_TRUNK, s, x, 0) + smooth(out ? LEG_OUT_NEAR : LEG_PASS_NEAR, s, x, 0) + smooth(out ? LEG_OUT_FAR : LEG_PASS_FAR, s, x, 0);
    d += smooth(out ? ARM_BACK_PTS : ARM_FORE_PTS, s, x, 0);
  }
  return d;
}
function rowEyes(): string {
  let d = '';
  for (let i = 0; i < ROW_X.length; i++) {
    const s = 0.34 + 0.04 * ((i * 3) % 3);
    d += circle((ROW_X[i] ?? 0) + 36 * s, -258 * s, 2.4);
  }
  return d;
}
function rowSprite(stride: boolean): Shape[] {
  return [
    { d: giantRow(stride), fill: 'fxBrown', opacity: 0.95 },
    { d: giantRow(stride), fill: 'fxRed', opacity: 0.3 },
    { d: giantRow(stride), stroke: 'fxBlack', width: 1, opacity: 0.5 },
    { d: rowEyes(), fill: 'glowGold' },
  ];
}
/** A long stretch of the great walls on the horizon, its ends lost in haze: whole, and broken open. */
const WALL_BLOCK = (a: number, b: number, h: number): string => `M${a} 0V${-h}H${b}V0Z`;
const WALL_BROKEN_ENDS = 'M-300 0V-50L-270 -56L-250 -44L-236 -58V0ZM236 0V-50L262 -58L280 -46L300 -54V0Z';
const WALL_BROKEN =
  'M-226 0V-56L-214 -58L-170 -60V0Z' +
  'M-150 0V-34L-136 -52L-112 -60L-60 -62L-46 -30L-30 -50V0Z' +
  'M-6 0V-58L30 -60L44 -36L60 -54L120 -60L132 -26V0Z' +
  'M160 0V-46L180 -60L226 -62V0Z';
const WALL_COURSES = 'M-300 -48H300M-300 -32H300M-300 -16H300';

const marchSprites = {
  /** A colossal skinless giant walking right, two drawings of the stride; feet at the origin, 300 tall. */
  p36ColossusA: colossus(true),
  p36ColossusB: colossus(false),
  /** A row of far giants marching, two drawings. */
  p36GiantRowA: rowSprite(true),
  p36GiantRowB: rowSprite(false),
  /** The great walls on the horizon, whole. */
  p36Wall: [
    { d: WALL_BLOCK(-300, -250, 62) + WALL_BLOCK(250, 300, 62), fill: 'fxGrey', opacity: 0.15 },
    { d: WALL_BLOCK(-250, -200, 62) + WALL_BLOCK(200, 250, 62), fill: 'fxGrey', opacity: 0.4 },
    { d: WALL_BLOCK(-200, 200, 62), fill: 'fxGrey', opacity: 0.55 },
    { d: WALL_BLOCK(-200, 200, 62), stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: WALL_COURSES, stroke: 'outline', width: 0.8, opacity: 0.15 },
    { d: 'M-200 -60H200', stroke: 'fxWhite', width: 1.4, opacity: 0.35 },
  ],
  /** The same walls broken open where the giants stepped out. */
  p36WallBroken: [
    { d: WALL_BROKEN, fill: 'fxGrey', opacity: 0.45 },
    { d: WALL_BROKEN_ENDS, fill: 'fxGrey', opacity: 0.22 },
    { d: WALL_BROKEN, stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: 'M-300 -32H-170M-150 -16H-30M-6 -32H132M160 -16H300', stroke: 'outline', width: 0.8, opacity: 0.3 },
  ],
  /** An enormous sky going amber and red at the horizon, darkening overhead. Soft at every edge. */
  p36Sky: [
    { d: ellipse(0, -200, 460, 320), fill: 'softBlack', opacity: 0.5 },
    { d: ellipse(0, -150, 440, 260), fill: 'softOrange', opacity: 0.5 },
    { d: ellipse(0, -40, 420, 140), fill: 'softOrange', opacity: 0.5 },
    { d: ellipse(0, -10, 360, 60), fill: 'softRed', opacity: 0.4 },
    { d: ellipse(0, 0, 300, 26), fill: 'softGold', opacity: 0.35 },
  ],
  /** A towering bank of steam and dust rolling up behind the march. */
  p36SteamBank: [
    { d: ellipse(0, -80, 220, 120), fill: 'softWhite', opacity: 0.7 },
    { d: ellipse(-60, -20, 150, 50), fill: 'softBrown', opacity: 0.55 },
    { d: 'M-150 0C-170 0 -170 -24 -150 -28C-158 -56 -122 -70 -104 -52C-100 -84 -56 -88 -48 -60C-36 -94 14 -94 18 -62C30 -86 74 -80 72 -54C94 -66 126 -50 116 -28C140 -30 150 0 128 0Z', fill: 'fxWhite', opacity: 0.22 },
  ],
  /** Steam pouring off a giant: soft, white, rising. */
  p36Steam: [
    { d: ellipse(0, 0, 30, 22), fill: 'softWhite', opacity: 0.75 },
    { d: 'M-16 6C-22 6 -22 -2 -16 -3C-16 -10 -6 -12 -3 -6C0 -12 10 -11 10 -4C16 -5 18 5 12 6Z', fill: 'fxWhite', opacity: 0.22 },
  ],
  /** A single tear, glistening. */
  p36Tear: [
    { d: 'M0 -4.6C1.6 -1.8 3 0.4 3 2C3 3.8 1.6 5 0 5C-1.6 5 -3 3.8 -3 2C-3 0.4 -1.6 -1.8 0 -4.6Z', fill: 'fxCyan', stroke: 'outline', width: 0.9 },
    { d: 'M-1.2 1Q-1.4 2.8 0 3.4', stroke: 'fxWhite', width: 0.9 },
    { d: circle(0, 1, 5), fill: 'softWhite', opacity: 0.5 },
  ],
} satisfies Record<string, readonly Shape[]>;

const all = { ...scarfSprites, ...chargeSprites, ...marchSprites } satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(all);
