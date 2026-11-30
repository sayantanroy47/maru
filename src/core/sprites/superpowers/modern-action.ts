/**
 * Sprite pack for the superpowers in ../../superpowers/modern-action.ts. Every name here starts with `p15`, so
 * no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import type { FxName, Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, spritePack } from '../../shape-kit';

const rad = (deg: number): number => (deg * Math.PI) / 180;
const pt = (r: number, deg: number): string => `${r2(Math.cos(rad(deg)) * r)} ${r2(Math.sin(rad(deg)) * r)}`;

// ── the readout: digits drawn as strokes, a dark edge under a white line ──

const DIGITS = [
  'M0 -5C3.5 -5 3.5 5 0 5C-3.5 5 -3.5 -5 0 -5Z',
  'M-1.8 -3.2L0.6 -5V5',
  'M-2.8 -2.6C-2.6 -5.8 2.8 -5.8 2.8 -2.4C2.8 0 -2.8 2.4 -2.8 5H3',
  'M-2.6 -4.2C-0.4 -6 3 -4.8 2.7 -2.4C2.4 -0.6 0.8 -0.2 -0.6 -0.2C1 -0.2 3.1 0.6 2.9 2.6C2.6 5.4 -1 5.8 -2.8 4.2',
  'M1.4 5V-5L-3 1.6H3.2',
  'M2.6 -5H-2.2L-2.6 -0.4C-0.6 -1.8 3 -1.2 2.9 1.8C2.7 5 -1 5.6 -2.8 4',
  'M2.2 -4.4C-1 -6 -3 -2.4 -2.8 1.4C-2.6 5.4 2.9 5.6 2.9 1.6C2.9 -1.6 -1.2 -1.6 -2.7 0.8',
  'M-2.8 -5H3L-0.6 5',
  'M0 -0.3C-3.4 -0.6 -3 -5 0 -5C3 -5 3.4 -0.6 0 -0.3C-3.6 0 -3.4 5 0 5C3.4 5 3.6 0 0 -0.3Z',
  'M2.8 -0.8C1.2 1.6 -2.8 1.2 -2.8 -1.6C-2.8 -5.6 2.7 -5.4 2.9 -1.4C3 2.4 1 6 -2.2 4.6',
] as const;
const PCT = 'M-2.8 5L2.8 -5' + circle(-2.1, -3, 1.3) + circle(2.1, 3, 1.3);
const PLUS = 'M-3.6 0H3.6M0 -3.6V3.6';

const glyph = (d: string): readonly Shape[] => [
  { d, stroke: 'outline', width: 4.2 },
  { d, stroke: 'fxWhite', width: 2 },
];

// ── generated pieces ──────────────────────────────────────────────────────

/** Thin bright shards round a ring, one colour's worth: `n` of them from `seed`. */
function shards(seed: number, n: number, r0: number, r1: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 + noise(i, seed) * (300 / n);
    const inner = r0 + noise(i, seed + 1) * 6;
    const outer = r1 + noise(i, seed + 2) * 14;
    const half = 3 + noise(i, seed + 3) * 4;
    d += `M${pt(inner, a - half)}L${pt(outer, a)}L${pt(inner + 3, a + half)}Z`;
  }
  return d;
}

/** A loose scribbled loop round the body, like energy drawn in one hurried line. */
function scribble(seed: number): string {
  let d = '';
  const turns = 2.2;
  const steps = 44;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 360 * turns + seed * 40;
    const r = 31 + 7 * noise(i, seed) + 3 * Math.sin(i * 1.7 + seed);
    d += `${i === 0 ? 'M' : 'L'}${pt(r, a)}`;
  }
  return d;
}

/** Jagged lines of lightning radiating between two radii. */
function zigs(seed: number, n: number, r0: number, r1: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 + noise(i, seed) * 40;
    const segs = 4;
    for (let s = 0; s <= segs; s++) {
      const r = r0 + ((r1 - r0) * s) / segs;
      const off = s === 0 ? 0 : (s % 2 === 0 ? 1 : -1) * (8 + noise(i * 7 + s, seed + 1) * 12);
      d += `${s === 0 ? 'M' : 'L'}${pt(r, a + off)}`;
    }
  }
  return d;
}

/** Lightning crawling over the body: short wandering jagged lines inside it. */
function crawl(seed: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = noise(i, seed) * 360;
    const r = 17 + noise(i, seed + 1) * 7;
    let x = Math.cos(rad(a)) * r;
    let y = Math.sin(rad(a)) * r;
    let heading = a + 90 + noise(i, seed + 2) * 60;
    d += `M${r2(x)} ${r2(y)}`;
    for (let s = 0; s < 4; s++) {
      heading += (s % 2 === 0 ? 1 : -1) * (50 + noise(i * 5 + s, seed + 3) * 40);
      x += Math.cos(rad(heading)) * 5;
      y += Math.sin(rad(heading)) * 5;
      d += `L${r2(x)} ${r2(y)}`;
    }
  }
  return d;
}

/** Ice crystals jutting out of the rim between two angles. */
function crystals(seed: number, from: number, to: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * (i + 0.5)) / n + (noise(i, seed) - 0.5) * 8;
    const len = 9 + noise(i, seed + 1) * 11;
    const half = 9 + noise(i, seed + 2) * 4;
    d += `M${pt(21, a - half)}L${pt(25 + len * 0.55, a - half * 0.7)}L${pt(25 + len, a)}L${pt(25 + len * 0.5, a + half * 0.8)}L${pt(21, a + half)}Z`;
  }
  return d;
}

/** Bright facet lines down the middle of the same crystals. */
function crystalFacets(seed: number, from: number, to: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * (i + 0.5)) / n + (noise(i, seed) - 0.5) * 8;
    const len = 9 + noise(i, seed + 1) * 11;
    d += `M${pt(24, a)}L${pt(24 + len * 0.8, a)}`;
  }
  return d;
}

/** Flame tongues licking out of the right half of the rim and up: `reach` scales the tongues. */
function flames(seed: number, reach: number, base: number): string {
  let d = '';
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = -82 + (164 * (i + 0.5)) / n + (noise(i, seed) - 0.5) * 10;
    const len = (10 + noise(i, seed + 1) * 12) * reach;
    const half = 11;
    const tipR = base + len;
    // Flames rise: the tip is dragged up and a little out.
    const tx = Math.cos(rad(a)) * tipR + 2;
    const ty = Math.sin(rad(a)) * tipR - len * 0.75;
    const mx = Math.cos(rad(a + half * 0.2)) * (base + len * 0.5) + 3;
    const my = Math.sin(rad(a + half * 0.2)) * (base + len * 0.5) - len * 0.2;
    d += `M${pt(base - 4, a - half)}Q${r2(mx - 3)} ${r2(my - 4)} ${r2(tx)} ${r2(ty)}Q${r2(mx + 2)} ${r2(my + 2)} ${pt(base - 4, a + half)}Z`;
  }
  return d;
}

/** A flattened spiral of cloud, seen from below. */
function spiral(turns: number, r0: number, r1: number, squash: number, phase: number): string {
  let d = '';
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = phase + t * 360 * turns;
    const r = r0 + (r1 - r0) * t;
    d += `${i === 0 ? 'M' : 'L'}${r2(Math.cos(rad(a)) * r)} ${r2(Math.sin(rad(a)) * r * squash)}`;
  }
  return d;
}

/** Saw teeth up both edges of the bar and round its nose; `shift` moves them along the chain. */
function teeth(shift: number): string {
  let d = '';
  for (let y = -8 - shift; y > -40; y -= 5) {
    d += `M-5 ${r2(y)}L-8.4 ${r2(y - 1.2)}L-5 ${r2(y - 3.2)}Z`;
    d += `M5 ${r2(y - 2.5)}L8.4 ${r2(y - 1.3)}L5 ${r2(y + 0.7)}Z`;
  }
  const nose = shift > 1 ? 'M-2 -45.4L0 -49.6L2 -45.4Z' : 'M-4.4 -43L-6.4 -47L-2.2 -45.4ZM4.4 -43L6.4 -47L2.2 -45.4Z';
  return d + nose;
}

/** Curved strokes of light swirling outward between two radii. */
function swirls(seed: number, n: number, r0: number, r1: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 + noise(i, seed) * (240 / n);
    const sweep = 40 + 35 * noise(i, seed + 1);
    const inner = r0 + 5 * noise(i, seed + 2);
    const outer = r1 + 12 * noise(i, seed + 3);
    d += `M${pt(inner, a)}Q${pt((inner + outer) * 0.6, a + sweep * 0.3)} ${pt(outer, a + sweep)}`;
  }
  return d;
}

/** The power pouring off it, at about 55 radius. */
function psyAura(seed: number): readonly Shape[] {
  const pink = swirls(seed, 5, 16, 46);
  const violet = swirls(seed + 20, 4, 20, 52);
  const cyan = swirls(seed + 40, 5, 14, 44);
  return [
    { d: circle(0, 0, 58), fill: 'softCyan', opacity: 0.8 },
    { d: ellipse(4 * noise(1, seed) - 2, -6, 44, 50), fill: 'softPink', opacity: 0.55 },
    { d: circle(0, 0, 34), fill: 'glowWhite' },
    { d: violet, stroke: 'fxPurple', width: 5, opacity: 0.75 },
    { d: pink, stroke: 'fxPink', width: 4.4, opacity: 0.85 },
    { d: cyan, stroke: 'fxCyan', width: 4, opacity: 0.85 },
    { d: pink + violet + cyan, stroke: 'fxWhite', width: 1.2 },
    { d: shards(seed + 60, 7, 30, 50), fill: 'fxWhite', opacity: 0.9 },
  ];
}

/** Hair thrown straight up off the crown, flame-like, backlit by the power. */
function hairUp(seed: number): readonly Shape[] {
  let d = 'M-27 -6C-28.6 -19 -18 -30 0 -30C18 -30 28.6 -19 27 -6C22 -12 14 -15.4 0 -15.8C-14 -15.4 -22 -12 -27 -6Z';
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const edge = Math.abs(2 * t - 1);
    const bx = -23 + 46 * t;
    const by = -29 + 13 * edge * edge;
    const tipX = bx * 1.3 + (noise(i, seed) - 0.5) * 9;
    const tipY = -54 - 14 * noise(i, seed + 1) - 10 * (1 - edge);
    const bow = (i % 2 === 0 ? 1 : -1) * (3 + 4 * noise(i, seed + 2));
    const half = 4.8;
    const mx = (bx + tipX) / 2 + bow;
    const my = (by + tipY) / 2;
    d += `M${r2(bx - half)} ${r2(by + 3)}Q${r2(mx - half * 0.45)} ${r2(my)} ${r2(tipX)} ${r2(tipY)}Q${r2(mx + half * 0.45)} ${r2(my)} ${r2(bx + half)} ${r2(by + 3)}Z`;
  }
  return [
    { d: ellipse(0, -42, 36, 30), fill: 'softCyan', opacity: 0.7 },
    { d, fill: 'fxBlack', stroke: 'outline', width: O },
    { d, stroke: 'fxCyan', width: 1.1, opacity: 0.9 },
    { d: 'M-18 -22Q-6 -28 8 -26.6', stroke: 'fxBlue', width: 2.6, opacity: 0.7 },
  ];
}

/** A shard of coloured light: a haze, the shard, a white heart. */
const shard = (name: FxName): readonly Shape[] => [
  { d: circle(0, 0, 6), fill: `soft${name}`, opacity: 0.9 },
  { d: 'M0 -5.4L2 0L0 5.4L-2 0Z', fill: `fx${name}` },
  { d: 'M0 -2.6L0.9 0L0 2.6L-0.9 0Z', fill: 'fxWhite' },
];

/** Cracks running out across flat ground from one spot, squashed flat; all of them run back into the ground, none in front of the ledge. */
function groundCracks(seed: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = rad((i / n) * 360 + noise(i, seed) * 20);
    const reach = 30 + 16 * noise(i, seed + 1);
    for (let s = 0; s <= 3; s++) {
      const r = 5 + ((reach - 5) * s) / 3;
      const wob = s === 0 ? 0 : (noise(i * 4 + s, seed + 2) - 0.5) * 0.5;
      d += `${s === 0 ? 'M' : 'L'}${r2(Math.cos(a + wob) * r)} ${r2(-Math.abs(Math.sin(a + wob)) * r * 0.22)}`;
    }
  }
  return d;
}

/** A vortex of cloud seen from below, the spiral turned `phase` degrees in its own plane. */
function vortex(phase: number): readonly Shape[] {
  const arm = spiral(1.7, 5, 46, 0.42, phase);
  return [
    { d: ellipse(0, 0, 52, 23), fill: 'softGrey', opacity: 0.9 },
    { d: arm, stroke: 'fxGrey', width: 9, opacity: 0.9 },
    { d: arm, stroke: 'outline', width: 1.2, opacity: 0.4 },
    { d: spiral(1.7, 6, 44, 0.42, phase + 14), stroke: 'fxWhite', width: 2.2, opacity: 0.7 },
    { d: ellipse(0, 0, 8, 3.4), fill: 'glowWhite' },
  ];
}

/** A band of ice crystals jutting from the rim between two angles, with a cold haze and lit facets. */
function iceBand(seed: number, from: number, to: number): readonly Shape[] {
  const mid = rad((from + to) / 2);
  return [
    { d: circle(r2(Math.cos(mid) * 30), r2(Math.sin(mid) * 30), 16), fill: 'softCyan', opacity: 0.8 },
    { d: crystals(seed, from, to, 3), fill: 'fxCyan', stroke: 'outline', width: 1.2 },
    { d: crystalFacets(seed, from, to, 3), stroke: 'fxWhite', width: 1.1, opacity: 0.9 },
  ];
}

/** Saw teeth along both edges of a bar lying along +x; `shift` moves them along the chain. */
function teethX(shift: number): string {
  let d = '';
  for (let x = 6 + shift; x < 34; x += 4.4) {
    d += `M${r2(x)} -3.6L${r2(x + 1.2)} -6.4L${r2(x + 3)} -3.6ZM${r2(x + 2.2)} 3.6L${r2(x + 3.4)} 6.4L${r2(x + 5.2)} 3.6Z`;
  }
  return d;
}

/** A power-saw bar out of a forearm, the motor at the origin. */
function armSaw(shift: number): readonly Shape[] {
  return [
    { d: 'M4 -3.8H33C37.6 -3.8 37.6 3.8 33 3.8H4Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: teethX(shift), fill: 'metalShade', stroke: 'outline', width: 0.6 },
    { d: 'M7 -1.4H32', stroke: 'fxWhite', width: 1, opacity: 0.7 },
    { d: circle(0, 0, 6.4), fill: 'fxOrange', stroke: 'outline', width: 1.4 },
    { d: 'M-3.4 -2.6Q-1 -5 2 -4.4', stroke: 'fxWhite', width: 1, opacity: 0.7 },
  ];
}

/** A shadow soldier: a violet haze, an outer glow, a blue rim, black armour, blue inner lines. */
function shadowKnight(body: string, lines: string, mid: number, shine: string): readonly Shape[] {
  return [
    { d: ellipse(2, mid, 24, 34), fill: 'softPurple', opacity: 0.7 },
    { d: body, stroke: 'fxPurple', width: 4.4, opacity: 0.45 },
    { d: body, stroke: 'fxBlue', width: 2.2 },
    { d: body, fill: 'fxPurple' },
    { d: body, fill: 'fxBlack', opacity: 0.72 },
    // A cold light inside the armour, so it reads as shadow and not a black hole on a pale page.
    { d: body, fill: 'softBlue', opacity: 0.5 },
    { d: lines, stroke: 'fxCyan', width: 0.9, opacity: 0.85 },
    { d: body, stroke: 'fxCyan', width: 0.9, opacity: 0.9 },
    { d: shine, stroke: 'fxWhite', width: 0.8, opacity: 0.8 },
  ];
}

// ── fixed paths ───────────────────────────────────────────────────────────

const BOWL =
  'M-27.6 -3C-29.4 -20 -18 -31.5 0 -31.5C18 -31.5 29.4 -20 27.6 -3L25.2 -4.8L23.6 -10.6L19 -10.2L17.2 -12.4L12.4 -11L10 -12.8L5.6 -11.2L2.6 -12.8L-1.4 -11L-4.6 -12.6L-8.6 -11L-11.4 -12.8L-15.6 -11.2L-18.2 -12.6L-22.2 -10.6L-24 -5Z';
const CRACKS = groundCracks(3, 9);
const ROCK = 'M-6.4 2.8L-5.6 -2.6L-1.6 -5.8L3.8 -5L6.6 -1L5.8 3.6L1 5.6L-4 5Z';
const ROCK_SHADE = 'M6.6 -1L5.8 3.6L1 5.6L-4 5L-1 2.4L0.6 2.4L3.4 0.4Z';
const ROCK_TOP = 'M-5.6 -2.6L-1.6 -5.8L3.8 -5L1.4 -2.4L-1 -1.6Z';

const FIST =
  'M-8 -4.4C-8 -7.8 -3.6 -8.8 1 -8.6H6C8.6 -8.6 10.2 -7.2 10.2 -5.2C10.2 -3.8 9.6 -3.2 9 -2.9C10.2 -2.4 10.6 -1.2 10.6 0C10.6 1.2 10 1.8 9.2 2C10.2 2.5 10.6 3.4 10.4 4.4C10.2 6 8.8 6.9 7.2 6.9L-2 7.8C-6.4 8 -8 5.4 -8 2Z';
const FIST_LINES = 'M9 -2.9H4.6M9.2 2H4.8M4 -8.4C2.8 -5 2.8 -1 3.6 1.6';
const FIST_SHADE = 'M-8 2C-8 5.4 -6.4 8 -2 7.8L7.2 6.9C8.8 6.9 10.2 6 10.4 4.4C7 5.4 0 5.6 -8 2Z';
const VEINS = 'M-7 -2L-3 -1L-1 -4L3 -3L5 -6M-6 3L-1 2L2 5L6 3M0 -1L4 1L8 0';
const CONE = 'M0 -8C20 -12 60 -24 100 -32L100 32C60 24 20 12 0 8Z';
const CONE_LINES = 'M10 -9L60 -22M20 3L90 5M14 8L70 20M30 -3L95 -8M40 13L96 25M36 -15L92 -27';
const THUMB = 'M-6.2 1.4C-2.4 -0.6 2.6 -0.4 5.4 1.8C6.6 3.4 5 5.2 2.8 5C-1 4.8 -4.2 5.4 -6.2 5.6Z';

const CLOUD =
  'M-20 6C-26.5 6 -26.5 -2.5 -20 -3.4C-21 -10.5 -12 -13.6 -7 -9.4C-4 -15.6 6.4 -15.6 9 -9.4C13.6 -12.6 21.6 -10 20.4 -3.4C26.6 -2.4 26.6 6 20 6Z';

const HAIR_L = 'M0 -31.6C-16 -31.6 -28.4 -21 -27.6 -6L-25.4 -9.6L-23.6 -4.6L-20.4 -12.4L-16.6 -9.6L-13.6 -15.4L-9.4 -12.6L-6.4 -16.6L-2.6 -13.6L0 -16.4Z';
const HAIR_R = 'M0 -31.6C16 -31.6 28.4 -21 27.6 -6L25.4 -9.6L23.6 -4.6L20.4 -12.4L16.6 -9.6L13.6 -15.4L9.4 -12.6L6.4 -16.6L2.6 -13.6L0 -16.4Z';
const GLACIER_SHADE = 'M4 -25L9 -33L12 -18L14 0L4 0L6 -14Z';
const GLACIER = 'M-13 0L-15 -16L-10 -31L-5 -21L-1 -42L4 -25L9 -33L12 -18L14 0Z';
const GLACIER_LIGHT = 'M-10 -2L-12 -15L-10 -27L-6 -17L-1 -36L1 -20L-3 -2Z';
const GLACIER_FACETS = 'M-10 -31L-7 -12M-1 -42L-1 -10M9 -33L7 -14M-15 -16L-6 -10L4 -12L12 -18M-6 -10L-5 0M4 -12L6 0';

const FIRE_JET = 'M0 -5C14 -11 28 -15 42 -13C50 -21 56 -12 62 -16C60 -7 68 -4 72 0C66 4 62 6 62 12C56 10 50 18 42 13C28 15 14 11 0 5Z';
const FIRE_JET_MID = 'M2 -3C16 -7 30 -9 42 -8C50 -12 54 -6 60 -7C58 -3 62 -1 64 0C60 3 58 5 58 8C52 7 48 10 42 8C30 9 16 7 2 3Z';
const FIRE_JET_CORE = 'M4 -1.6C18 -3.6 32 -4.6 44 -3.6C50 -5 54 -2 56 0C54 2 50 4.6 44 3.6C32 4.6 18 3.6 4 1.6Z';
const FIRE_JET_B = 'M0 -5C14 -12 26 -13 40 -15C48 -18 54 -14 64 -13C60 -6 64 -3 70 2C64 5 62 10 60 14C54 9 48 14 40 12C26 14 14 11 0 5Z';
const FIRE_JET_MID_B = 'M2 -3C16 -7 28 -9 40 -9C48 -11 54 -8 58 -8C56 -3 58 -1 62 1C58 3 56 6 55 8C50 6 46 9 40 7C28 9 16 7 2 3Z';

const SAW_HOUSING = 'M-10 3C-10.4 -4 -7.4 -10 0 -10C7.4 -10 10.4 -4 10 3Z';
const SAW_BAR = 'M-5 -6V-40C-5 -47 5 -47 5 -40V-6Z';

const LOG_BARK = 'M-6 -4V-18M-2 -26V-38M4 -8V-16M6 -30V-40M-5 -42V-48M-3 -52V-62M4 -56V-64';

const KNIGHT_STAND =
  // A cape falling behind, greaves, a breastplate and faulds, broad pauldrons.
  'M2 -44C14 -40 19 -20 21 0H2Z' +
  'M-8 -22L-10 0H-3L-2 -15H1L3 0H9L7 -22Z' +
  'M-10 -45H8L7 -21H-8Z' +
  ellipse(-10, -42.4, 6.4, 4.6) +
  ellipse(8, -42.6, 6.2, 4.4) +
  // A helm with its visor toward -x, a long plume streaming back from its crest.
  'M-6.4 -46C-7.4 -54.4 -3.4 -58.6 0.6 -58.6C4.8 -58.6 6 -54 5 -46Z' +
  'M0 -58.4C6 -65 17 -63 21 -52C17.6 -55.4 12.4 -56.2 8.6 -54.4C12.6 -52.4 15.4 -48 16.4 -43.6C11.4 -50 6.4 -53.4 2 -55Z' +
  // A greatsword planted point-down in front, both hands on its hilt.
  'M-15.4 -29L-14.4 2.4L-13.4 -29ZM-19.6 -30.4H-9.4V-28.6H-19.6ZM-15.2 -36H-13.6V-30.4H-15.2Z' +
  'M-13 -41L-17 -34L-13 -31.6L-8.6 -38.6Z';
const KNIGHT_STAND_LINES = 'M-6.2 -51.4H-0.6M-1 -45V-22M-8 -24.6H7M-7.4 -36Q-1 -33 6.6 -36';
const KNIGHT_KNEEL =
  'M2 -34C12 -30 19 -14 23 0H2Z' +
  'M-11.4 -33.6H6L6 -14H-6Z' +
  ellipse(-12.4, -31, 6.4, 4.6) +
  ellipse(5, -32, 6, 4.4) +
  // The helm bowed forward, the plume falling back over the shoulder.
  'M-10.6 -34C-12.6 -42.4 -7 -45.6 -2.6 -44.8C1.6 -44 2.4 -38.6 0.4 -34Z' +
  'M-3.4 -44.6C3 -51 13.6 -48.6 16.6 -38C13.4 -41.4 8.6 -42.4 4.6 -41.4C8.6 -39.4 10.6 -35 11.4 -30.6C7.4 -37 2.4 -40.4 -1.4 -42.4Z' +
  // The near leg bent, foot planted; the far knee down on the ground.
  'M-2 -18.4H-15L-20 -16.4V-0.4H-26.4V2.6H-14V-12H-2Z' +
  'M-2 -16.4H6L8.4 -2H18.4V2.6H2L-2 -8Z' +
  // An arm down to the near knee, the fist resting on it.
  'M-12.4 -30L-18.6 -21L-15.4 -18.6L-9 -26.4Z' +
  circle(-17.4, -19.6, 3.2);
const KNIGHT_KNEEL_LINES = 'M-10 -39.4H-4.6M-2.6 -33V-15M-6 -15.6H6M-11 -26Q-4 -23 5.6 -26';
const WISP = 'M0 5C-4.6 1 -3.4 -3.6 0 -6C-1.2 -9.6 2 -12 3 -15.6C3.6 -11 6 -8 3.6 -3.6C5.6 -0.4 3.4 3.4 0 5Z';

const PANEL = 'M-22 -19H22Q25 -19 25 -16V18Q25 21 22 21H-22Q-25 21 -25 18V-16Q-25 -19 -22 -19Z';

const sprites = {
  // ── a readout of digits ────────────────────────────────────────────────
  /** A digit of the floating readout, about 10 tall: white on a dark edge, so it shows on any page. */
  p15D0: glyph(DIGITS[0]),
  p15D1: glyph(DIGITS[1]),
  p15D2: glyph(DIGITS[2]),
  p15D3: glyph(DIGITS[3]),
  p15D4: glyph(DIGITS[4]),
  p15D5: glyph(DIGITS[5]),
  p15D6: glyph(DIGITS[6]),
  p15D7: glyph(DIGITS[7]),
  p15D8: glyph(DIGITS[8]),
  p15D9: glyph(DIGITS[9]),
  /** The percent sign that ends the readout. */
  p15Pct: glyph(PCT),
  /** A plus sign in the same lettering. */
  p15Plus: glyph(PLUS),

  // ── holding it in, then the burst ────────────────────────────────────────
  /** A black bowl-cut fringe, worn on the body at its own size: straight across, just over the eyes. */
  p15Bowl: [
    { d: BOWL, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: BOWL, stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
    { d: 'M-6 -29.4Q-9.4 -21 -10.4 -13.6M6.4 -29.4Q8.6 -21 9.4 -13.4M0.4 -30.4Q0 -22 -0.6 -14M-15.4 -26Q-19 -19 -19.6 -13M15.6 -26Q19 -19 20 -13', stroke: 'fxGrey', width: 0.7, opacity: 0.45 },
    { d: 'M-20 -20.4Q-6 -29.4 10 -27.2', stroke: 'fxBlue', width: 3.2, opacity: 0.75 },
    { d: 'M-14 -23.6Q-6 -27.4 3 -27', stroke: 'fxWhite', width: 1, opacity: 0.75 },
  ],
  /** The same hair thrown straight up by the power, backlit. Flick with `p15HairUpB`. */
  p15HairUpA: hairUp(1),
  p15HairUpB: hairUp(5),
  /** The shadow of the fringe lying over its eyes while it holds it in: on the body at its own size. */
  p15Gloom: [
    { d: ellipse(0, -9, 25, 7.4), fill: 'softBlack', opacity: 0.9 },
    { d: 'M-16 -12V-4M-12.4 -12V-2M-8.8 -12V-1M8.8 -12V-1M12.4 -12V-2M16 -12V-4', stroke: 'outline', width: 1.1, opacity: 0.45 },
  ],
  /** The power pouring off it: a white heart, cyan haze, swirling strokes of pink and violet light, shards. Flick with `p15PsyB`. */
  p15PsyA: psyAura(1),
  p15PsyB: psyAura(7),
  /** Energy scribbled round it in one hurried line. Flick with `p15ScribB`. */
  p15ScribA: [
    { d: scribble(1), stroke: 'fxPurple', width: 4.4, opacity: 0.45 },
    { d: scribble(1), stroke: 'fxPink', width: 2.2, opacity: 0.8 },
    { d: scribble(1), stroke: 'fxWhite', width: 0.9 },
  ],
  p15ScribB: [
    { d: scribble(4), stroke: 'fxCyan', width: 4.4, opacity: 0.45 },
    { d: scribble(4), stroke: 'fxCyan', width: 2.2, opacity: 0.8 },
    { d: scribble(4), stroke: 'fxWhite', width: 0.9 },
  ],
  /** A column of power going straight up out of it: lying along +x from the origin, 100 long. Turn it up with rot -90. */
  p15Column: [
    { d: 'M0 -46H100V46H0Z', fill: 'softCyan', opacity: 0.55 },
    { d: 'M0 -22H100V22H0Z', fill: 'beamCyan', opacity: 0.8 },
    { d: 'M0 -8H100V8H0Z', fill: 'beamWhite' },
  ],
  /** The ground split round where it stands, light in the cracks: a flat star of cracks about 60 across. */
  p15Crack: [
    { d: ellipse(0, -4, 44, 6), fill: 'softCyan', opacity: 0.6 },
    { d: CRACKS, stroke: 'fxCyan', width: 2, opacity: 0.55 },
    { d: CRACKS, stroke: 'fxWhite', width: 0.7 },
  ],
  /** The same cracks with the light gone out of them. */
  p15CrackCold: [{ d: CRACKS, stroke: 'outline', width: 0.9, opacity: 0.5 }],
  /** A chunk of rock lying on the ground, about 12 across. */
  p15Rock: [
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.3 },
    { d: ROCK_TOP, fill: 'fxWhite', opacity: 0.35 },
    { d: 'M-1 -1.6L0.6 2.4L-0.6 5M-1 -1.6L-4 -0.4', stroke: 'outline', width: 0.8, opacity: 0.6 },
  ],
  /** The same rock held up by the power: a cyan glow round it and a lit rim. */
  p15RockLit: [
    { d: circle(0, 0, 12), fill: 'softCyan', opacity: 0.9 },
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: 1.5 },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.3 },
    { d: ROCK_TOP, fill: 'fxWhite', opacity: 0.45 },
    { d: 'M-1 -1.6L0.6 2.4L-0.6 5M-1 -1.6L-4 -0.4', stroke: 'outline', width: 0.8, opacity: 0.6 },
    { d: 'M-5.6 -2.6L-1.6 -5.8L3.8 -5L6.6 -1', stroke: 'fxCyan', width: 1.1 },
  ],
  /** Shards of coloured light flung off by the burst: pink, cyan and violet. */
  p15ShardA: shard('Pink'),
  p15ShardB: shard('Cyan'),
  p15ShardC: shard('Purple'),

  // ── the big punch ────────────────────────────────────────────────────────
  /** A clenched fist seen from the side, knuckles to +x, in its own colour with a shadow side. */
  p15Fist: [
    { d: FIST, fill: 'body', stroke: 'outline', width: O },
    { d: FIST_SHADE, fill: 'shade', opacity: 0.9 },
    { d: FIST_LINES, stroke: 'outline', width: 1.1 },
    { d: THUMB, fill: 'body', stroke: 'outline', width: 1.2 },
    { d: 'M-4.6 -5.6Q-0.6 -6.8 3.6 -6.2', stroke: 'paper', width: 1.1, opacity: 0.6 },
  ],
  /** The same fist afterwards, sore: bruised purple, a red welt. */
  p15FistSore: [
    { d: FIST, fill: 'body', stroke: 'outline', width: O },
    { d: FIST, fill: 'fxPurple', opacity: 0.5 },
    { d: FIST_SHADE, fill: 'fxPurple', opacity: 0.6 },
    { d: FIST_LINES, stroke: 'outline', width: 1.1 },
    { d: THUMB, fill: 'fxPurple', stroke: 'outline', width: 1.2, opacity: 0.9 },
    { d: 'M3.4 -4.6Q6 -5.6 7.6 -3.8', stroke: 'fxRed', width: 1.2, opacity: 0.8 },
  ],
  /** Red-hot lines glowing through the fist at full power, laid over it. */
  p15FistVeins: [
    { d: circle(2, 0, 14), fill: 'softRed', opacity: 0.8 },
    { d: VEINS, stroke: 'fxRed', width: 1.5 },
    { d: VEINS, stroke: 'fxGold', width: 0.6 },
  ],
  /** Throbbing pain marks over something sore. */
  p15Throb: [{ d: 'M-4 -10L-6.4 -14.4M0.6 -11.4V-16.4M5 -10L7.6 -14', stroke: 'fxRed', width: 1.8 }],
  /** Green lightning crackling round a fist: haze, a lit heart, crisp bolts. Flick with `p15ZapB`. */
  p15ZapA: [
    { d: circle(0, 0, 24), fill: 'softGreen', opacity: 0.9 },
    { d: circle(0, 0, 11), fill: 'glowGreen' },
    { d: zigs(1, 6, 6, 22), stroke: 'fxGreen', width: 2.8 },
    { d: zigs(1, 6, 6, 22), stroke: 'fxWhite', width: 1 },
  ],
  p15ZapB: [
    { d: circle(0, 0, 26), fill: 'softGreen', opacity: 0.85 },
    { d: circle(0, 0, 12), fill: 'glowGreen' },
    { d: zigs(5, 7, 5, 24), stroke: 'fxGreen', width: 2.8 },
    { d: zigs(5, 7, 5, 24), stroke: 'fxWhite', width: 1 },
  ],
  /** Green lightning crawling over the body itself, at its own size. Flick with `p15CowlB`. */
  p15CowlA: [
    { d: crawl(3, 8), stroke: 'fxGreen', width: 2.2 },
    { d: crawl(3, 8), stroke: 'fxWhite', width: 0.7 },
  ],
  p15CowlB: [
    { d: crawl(9, 8), stroke: 'fxGreen', width: 2.2 },
    { d: crawl(9, 8), stroke: 'fxWhite', width: 0.7 },
  ],
  /** A green glow round the whole body while the power runs through it: draw behind. */
  p15CowlHaze: [{ d: circle(0, 0, 44), fill: 'softGreen', opacity: 0.8 }],
  /** The wind blasted out by the punch: a cone 100 long along +x, opening to 64 across. Stretch it with `sx`. */
  p15WindCone: [
    { d: CONE, fill: 'softWhite', opacity: 0.9 },
    { d: 'M0 -4C30 -6 70 -12 100 -15V15C70 12 30 6 0 4Z', fill: 'beamWhite', opacity: 0.9 },
    { d: CONE_LINES, stroke: 'fxCyan', width: 3.2, opacity: 0.35 },
    { d: CONE_LINES, stroke: 'fxWhite', width: 1.4 },
    { d: 'M0 -8C20 -12 60 -24 100 -32M0 8C20 12 60 24 100 32', stroke: 'fxGrey', width: 0.9, opacity: 0.6 },
  ],
  /** One turn of the corkscrew of air, seen side-on: a tall thin ring. */
  p15WindRing: [
    { d: ellipse(0, 0, 6, 24), stroke: 'fxCyan', width: 5, opacity: 0.35 },
    { d: ellipse(0, 0, 6, 24), stroke: 'fxWhite', width: 2 },
    { d: 'M-6 -4Q-2 -24 4 -20', stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
  ],
  /** The instant the wind hits: a white burst with spikes. */
  p15Burst: [
    { d: circle(0, 0, 44), fill: 'glowWhite' },
    { d: shards(21, 9, 14, 44), fill: 'fxWhite' },
    { d: circle(0, 0, 14), fill: 'fxWhite' },
  ],
  /** A heavy grey rain cloud with a dark underside and a lit top. */
  p15Cloud: [
    { d: ellipse(0, 0, 30, 16), fill: 'softGrey', opacity: 0.6 },
    { d: CLOUD, fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: CLOUD, fill: 'outline', opacity: 0.18 },
    { d: 'M-20 6H20C17 -0.6 8 -1.6 0 0.6C-8 -1.6 -17 -0.6 -20 6Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-7 -9.4C-4 -15.6 6.4 -15.6 9 -9.4C5 -11.8 -3 -11.8 -7 -9.4ZM-20 -3.4C-21 -10.5 -12 -13.6 -7 -9.4C-11 -9.4 -16 -7 -20 -3.4Z', fill: 'fxWhite', opacity: 0.4 },
  ],
  /** Clouds wheeling into a vortex overhead, seen from below, at three turns of its spin: cycle A, B, C. */
  p15SwirlA: vortex(0),
  p15SwirlB: vortex(40),
  p15SwirlC: vortex(80),
  /** A streak of rain, leaning with the wind. */
  p15Rain: [
    { d: 'M1.4 -6L-1.4 6', stroke: 'fxBlue', width: 1.8, opacity: 0.5 },
    { d: 'M1.4 -6L-1.4 6', stroke: 'fxCyan', width: 0.9 },
  ],
  /** Rain splashing on the ground. */
  p15Splash: [{ d: 'M-4 0Q-3.4 -3.4 -1.4 -1.2M4 0Q3.4 -3.4 1.4 -1.2M0 -0.6V-3.4', stroke: 'fxCyan', width: 0.9 }],

  // ── half ice, half fire ──────────────────────────────────────────────────
  /** Hair parted down the middle: white on the left as we see it, red on the right. On the body at its own size. */
  p15SplitHair: [
    { d: HAIR_L, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: HAIR_R, fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M-4 -28Q-10 -22 -13 -15.4M-12 -27Q-19 -20 -21 -11M-19 -23Q-24 -15 -25 -8', stroke: 'fxGrey', width: 0.9, opacity: 0.7 },
    { d: 'M4 -28Q10 -22 13 -15.4M12 -27Q19 -20 21 -11M19 -23Q24 -15 25 -8', stroke: 'outline', width: 0.9, opacity: 0.4 },
    { d: 'M-18 -24Q-10 -29.6 -2 -29.4', stroke: 'fxCyan', width: 1.6, opacity: 0.5 },
    { d: 'M5 -29.4Q12 -29 18 -24.6', stroke: 'fxGold', width: 1.6, opacity: 0.55 },
  ],
  /** Ice crystals jutting from the lower third of its left-hand rim (as seen). Draw behind the body. */
  p15IceLow: iceBand(1, 100, 150),
  /** The middle third. */
  p15IceMid: iceBand(2, 150, 205),
  /** The top third, up over its head. */
  p15IceTop: iceBand(3, 205, 262),
  /** Frost crusting the left-hand half of its face (as seen), on the body at its own size. */
  p15Frost: [
    { d: 'M0 -26A26 26 0 0 0 0 26C-11 22 -17 12 -17 0C-17 -12 -11 -22 0 -26Z', fill: 'softCyan', opacity: 0.9 },
    { d: 'M-22 -10L-18 -7L-21 -3M-23 6L-19 8L-22 12M-14 18L-11 21M-17 -16L-13 -14', stroke: 'fxWhite', width: 1.2, opacity: 0.95 },
    { d: circle(-20, 0, 1) + circle(-15, 14, 0.9) + circle(-12, -19, 0.9), fill: 'fxWhite' },
  ],
  /** Fire licking out of the right-hand half (as seen) and up. Draw behind the body; flick with `p15FireB`. */
  p15FireA: [
    { d: ellipse(24, -10, 24, 30), fill: 'softOrange', opacity: 0.9 },
    { d: flames(1, 1.2, 22), fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: flames(1, 0.8, 22), fill: 'fxOrange' },
    { d: flames(1, 0.45, 22), fill: 'fxGold' },
  ],
  p15FireB: [
    { d: ellipse(24, -10, 25, 31), fill: 'softOrange', opacity: 0.85 },
    { d: flames(7, 1.25, 22), fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: flames(7, 0.85, 22), fill: 'fxOrange' },
    { d: flames(7, 0.5, 22), fill: 'fxGold' },
  ],
  /** A crag of ice standing on its base (the origin), about 42 tall: a lit face, a shadow face, facets, a cold glow. */
  p15Glacier: [
    { d: ellipse(0, -20, 22, 26), fill: 'softCyan', opacity: 0.6 },
    { d: GLACIER, fill: 'fxCyan', stroke: 'outline', width: 1.6 },
    { d: GLACIER_SHADE, fill: 'fxBlue', opacity: 0.45 },
    { d: GLACIER_LIGHT, fill: 'fxWhite', opacity: 0.6 },
    { d: GLACIER_FACETS, stroke: 'fxWhite', width: 0.9, opacity: 0.85 },
    { d: 'M-1 -42L-0.4 -36M-10 -31L-9.4 -27', stroke: 'fxWhite', width: 1.6 },
  ],
  /** A sheet of ice frozen across the ground, 100 long from the origin toward -x. */
  p15IceSheet: [
    { d: 'M0 -2L-100 -3L-100 3L0 2Z', fill: 'softCyan', opacity: 0.9 },
    { d: 'M2 -1.6L-30 -2.4L-70 -1.8L-100 -2.6L-100 1.6L-60 2.2L-20 1.4L2 1.6Z', fill: 'fxCyan', opacity: 0.85 },
    { d: 'M-8 -1L-24 -1.6M-40 -1.2L-58 -1.8M-74 -1.2L-92 -1.8', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A torrent of fire, its root at the origin, 72 long along +x: haze, red, orange, gold, a white-hot core. Flick with `p15JetB`. */
  p15JetA: [
    { d: ellipse(40, 0, 44, 24), fill: 'softOrange', opacity: 0.9 },
    { d: FIRE_JET, fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: FIRE_JET_MID, fill: 'fxOrange' },
    { d: FIRE_JET_CORE, fill: 'fxGold' },
    { d: 'M2 -1.6H50V1.6H2Z', fill: 'beamWhite' },
  ],
  p15JetB: [
    { d: ellipse(40, 0, 44, 26), fill: 'softOrange', opacity: 0.85 },
    { d: FIRE_JET_B, fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: FIRE_JET_MID_B, fill: 'fxOrange' },
    { d: FIRE_JET_CORE, fill: 'fxGold' },
    { d: 'M2 -1.6H46V1.6H2Z', fill: 'beamWhite' },
  ],
  /** Ground scorched by fire, still glowing: a flat smear about 100 long from the origin along +x. */
  p15Scorch: [
    { d: ellipse(50, 0, 54, 6), fill: 'softOrange', opacity: 0.8 },
    { d: 'M4 0C30 -2.6 70 -2.6 96 0C70 2.4 30 2.4 4 0Z', fill: 'outline', opacity: 0.4 },
    { d: 'M14 0L30 -0.8M44 0.4L62 -0.6M72 0.2L86 -0.4', stroke: 'fxOrange', width: 0.9, opacity: 0.7 },
  ],
  /** A great burst of steam: a white heart in a soft white cloud. */
  p15SteamBlast: [
    { d: circle(0, 0, 60), fill: 'softWhite' },
    { d: circle(-14, -10, 34) + circle(16, -6, 30) + circle(0, 12, 32), fill: 'softWhite', opacity: 0.9 },
    { d: circle(0, 0, 26), fill: 'glowWhite' },
  ],
  /** A billow of flame rolling along a torrent: red haze round a hot orange heart. */
  p15Flame: [
    { d: circle(0, 0, 10), fill: 'softRed', opacity: 0.9 },
    { d: circle(1, -1, 6.4), fill: 'glowOrange' },
  ],
  /** A soft billow of steam, no outline: grey at the edge so it shows on a light page. */
  p15Steam: [
    { d: circle(0, 0, 11), fill: 'softGrey', opacity: 0.7 },
    { d: circle(-2, -2, 8), fill: 'softWhite' },
    { d: circle(3, 1, 6), fill: 'softWhite', opacity: 0.8 },
  ],
  /** A chip of ice. */
  p15IceBit: [{ d: 'M0 -3.4L1.6 0L0 3.4L-1.6 0Z', fill: 'fxCyan', stroke: 'outline', width: 0.8 }, { d: 'M0 -2L0.6 0', stroke: 'fxWhite', width: 0.6 }],

  // ── the starter cord ─────────────────────────────────────────────────────
  /** The T-grip of a starter cord, upright, the cord tied on at its middle. */
  p15Grip: [
    { d: 'M-2 -6.4H2Q3.4 -6.4 3.4 -5V5Q3.4 6.4 2 6.4H-2Q-3.4 6.4 -3.4 5V-5Q-3.4 -6.4 -2 -6.4Z', fill: 'fxOrange', stroke: 'outline', width: 1.4 },
    { d: 'M-1.4 -4.6V3', stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
  ],
  /** One unit of cord, 10 long along +x: turn and stretch it with `sx`. */
  p15Cord: [
    { d: 'M0 0H10', stroke: 'outline', width: 2.4 },
    { d: 'M0 0H10', stroke: 'fxGrey', width: 1 },
  ],
  /** Where the cord comes out of its chest. */
  p15Port: [
    { d: circle(0, 0, 3), fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: circle(0, 0, 1.3), fill: 'outline' },
  ],
  /** A power-saw bar standing up out of its head, the motor at the origin. Flick with `p15SawB` as it revs. */
  p15SawA: [
    { d: SAW_BAR, fill: 'metal', stroke: 'outline', width: 1.4 },
    { d: teeth(0), fill: 'metalShade', stroke: 'outline', width: 0.7 },
    { d: 'M-2 -10V-39', stroke: 'fxWhite', width: 1.3, opacity: 0.7 },
    { d: 'M2.4 -12V-36', stroke: 'metalShade', width: 1.6, opacity: 0.6 },
    { d: SAW_HOUSING, fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M-6.4 -3Q-4.6 -7.6 0 -8', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
    { d: 'M7.4 -3.4H12.4V0.4H8', fill: 'fxGrey', stroke: 'outline', width: 1 },
  ],
  p15SawB: [
    { d: SAW_BAR, fill: 'metal', stroke: 'outline', width: 1.4 },
    { d: teeth(2.5), fill: 'metalShade', stroke: 'outline', width: 0.7 },
    { d: 'M-2 -10V-39', stroke: 'fxWhite', width: 1.3, opacity: 0.7 },
    { d: 'M2.4 -12V-36', stroke: 'metalShade', width: 1.6, opacity: 0.6 },
    { d: SAW_HOUSING, fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M-6.4 -3Q-4.6 -7.6 0 -8', stroke: 'fxWhite', width: 1.2, opacity: 0.6 },
    { d: 'M7.4 -3.4H12.4V0.4H8', fill: 'fxGrey', stroke: 'outline', width: 1 },
  ],
  /** A power-saw bar out of its forearm: a small motor at the origin (the hand), the bar 32 long along +x. Flick with `p15ArmSawB`. */
  p15ArmSawA: armSaw(0),
  p15ArmSawB: armSaw(2.5),
  /** A great log stood on end, its foot on the origin, 26 wide and 70 tall: bark, a shadow side, rings on top. */
  p15Log: [
    { d: 'M-13 0V-70H13V0Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M5 0V-70H13V0Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-9 0V-70', stroke: 'woodLight', width: 2.2, opacity: 0.55 },
    { d: LOG_BARK, stroke: 'outline', width: 1, opacity: 0.45 },
    { d: ellipse(0, -70, 13, 3.6), fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, -70, 8, 2.2) + ellipse(0, -70, 3.4, 0.9), stroke: 'wood', width: 0.8 },
  ],
  /** Its top part once cut, measured from the cut (the origin) up: 36 tall, the fresh cut showing underneath. */
  p15LogTop: [
    { d: 'M-13 0V-36H13V0Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M5 0V-36H13V0Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-9 0V-36', stroke: 'woodLight', width: 2.2, opacity: 0.55 },
    { d: 'M-4 -6V-20M6 -10V-24M-7 -26V-32', stroke: 'outline', width: 1, opacity: 0.45 },
    { d: ellipse(0, -36, 13, 3.6), fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, 0, 13, 3.6), fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, 0, 8, 2.2) + ellipse(0, 0, 3.4, 0.9), stroke: 'wood', width: 0.8 },
  ],
  /** Its foot, 34 tall, still standing, the fresh cut on top. */
  p15LogBase: [
    { d: 'M-13 0V-34H13V0Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M5 0V-34H13V0Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-9 0V-34', stroke: 'woodLight', width: 2.2, opacity: 0.55 },
    { d: 'M-6 -4V-18M4 -8V-22', stroke: 'outline', width: 1, opacity: 0.45 },
    { d: ellipse(0, -34, 13, 3.6), fill: 'woodLight', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, -34, 8, 2.2) + ellipse(0, -34, 3.4, 0.9), stroke: 'wood', width: 0.8 },
  ],
  /** The cut going in: a dark slot from the origin along +x, 10 long. Stretch it with `sx`. */
  p15Kerf: [{ d: 'M0 -1.2H10V1.2H0Z', fill: 'outline' }, { d: 'M0 1.2H10', stroke: 'fxOrange', width: 0.6, opacity: 0.7 }],
  /** A wood chip. */
  p15Chip: [{ d: 'M-2.2 -1L2 -1.8L2.6 1L-1.8 1.8Z', fill: 'woodLight', stroke: 'outline', width: 0.8 }],

  // ── the rank of shadows ──────────────────────────────────────────────────
  /** A pool of shadow on the ground, its rim lit blue and violet: centred on the origin, widen it with `sx`. */
  p15Pool: [
    { d: ellipse(0, 0, 26, 7), fill: 'softPurple', opacity: 0.9 },
    { d: ellipse(0, 0, 21, 4.2), fill: 'fxBlack', stroke: 'fxBlue', width: 1.2 },
    { d: ellipse(0, 0, 21, 4.2), stroke: 'fxPurple', width: 2.6, opacity: 0.4 },
    { d: 'M-12 0.4Q-4 -2.4 6 -0.6Q12 0.8 8 1.8M-4 1.4Q2 2.6 10 1M-17 -0.4Q-15 1.6 -10 2', stroke: 'fxPurple', width: 0.8, opacity: 0.8 },
    { d: 'M-18 -1.6Q-14 -3.4 -9 -3.4M11 -3.4Q16 -2.8 19 -1.2', stroke: 'fxCyan', width: 0.8, opacity: 0.8 },
  ],
  /** A knight of shadow standing, facing -x, its feet on the origin: black armour edged in blue light, a violet haze. */
  p15KnightStand: shadowKnight(KNIGHT_STAND, KNIGHT_STAND_LINES, -30, 'M-5 -55Q-2 -58 2 -57.6M-8 -45Q-11 -46 -14 -44.6'),
  /** The same knight down on one knee, head bowed. */
  p15KnightKneel: shadowKnight(KNIGHT_KNEEL, KNIGHT_KNEEL_LINES, -22, 'M-9 -42Q-6 -45 -2 -44.6M-14 -33.6Q-17 -34 -18.6 -32'),
  /** The standing knight's eyes alight in its visor. */
  p15KnightEyes: [
    { d: ellipse(-3.4, -51.4, 6, 3.6), fill: 'softCyan' },
    { d: 'M-5.8 -51.4H-4M-2.6 -51.4H-1', stroke: 'fxCyan', width: 1.8 },
    { d: 'M-5.4 -51.4H-4.4M-2.2 -51.4H-1.4', stroke: 'fxWhite', width: 0.8 },
  ],
  /** The kneeling knight's eyes. */
  p15KneelEyes: [
    { d: ellipse(-7.2, -39.4, 6, 3.6), fill: 'softCyan' },
    { d: 'M-9.6 -39.4H-7.8M-6.4 -39.4H-4.8', stroke: 'fxCyan', width: 1.8 },
    { d: 'M-9.2 -39.4H-8.2M-6 -39.4H-5.2', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A wisp of shadow rising, its rim lit blue. */
  p15Wisp: [
    { d: ellipse(0, -5, 6, 10), fill: 'softPurple', opacity: 0.7 },
    { d: WISP, fill: 'fxPurple', stroke: 'fxBlue', width: 0.9 },
    { d: WISP, fill: 'fxBlack', opacity: 0.65 },
    { d: WISP, stroke: 'fxCyan', width: 0.6, opacity: 0.8 },
  ],
  /** A billow of black smoke with a violet edge, welling up out of the shadow. */
  p15Smoke: [
    { d: circle(0, 0, 12), fill: 'softPurple', opacity: 0.8 },
    { d: circle(0, 0, 9), fill: 'softBlack' },
    { d: circle(-3, -2, 5), fill: 'softBlack' },
  ],
  /** Its eyes glowing: two soft violet-blue lights over where its eyes are, on the body at its own size. */
  p15EyeGlow: [
    { d: ellipse(-10.4, -2.5, 8, 12) + ellipse(10.4, -2.5, 8, 12), fill: 'softPurple' },
    { d: ellipse(-10.4, -2.5, 4, 7) + ellipse(10.4, -2.5, 4, 7), fill: 'softCyan', opacity: 0.8 },
  ],

  // ── the system window ───────────────────────────────────────────────────
  /** A floating window of blue glass, 50 wide, 40 tall, centred on the origin: a cyan glow round its edge, corner marks, a header band, faint scan lines. */
  p15Panel: [
    // A dark keyline outside everything, so the glass holds its shape on a pale page.
    { d: PANEL, stroke: 'outline', width: 3.4, opacity: 0.85 },
    { d: PANEL, fill: 'fxBlue', opacity: 0.62 },
    { d: PANEL, fill: 'softCyan', opacity: 0.35 },
    { d: 'M-25 -16H25V-9.6H-25Z', fill: 'fxCyan', opacity: 0.22 },
    { d: 'M-24 -6H24M-24 -2H24M-24 2H24M-24 6H24M-24 10H24M-24 14H24', stroke: 'fxCyan', width: 0.4, opacity: 0.25 },
    { d: PANEL, stroke: 'fxCyan', width: 5, opacity: 0.3 },
    { d: PANEL, stroke: 'fxCyan', width: 1.3 },
    { d: 'M-23 -17H23V19H-23Z', stroke: 'fxWhite', width: 0.4, opacity: 0.45 },
    { d: 'M-25 -12V-19H-18M18 -19H25V-12M25 14V21H18M-18 21H-25V14', stroke: 'fxWhite', width: 1.8 },
    { d: 'M-21 -9.6H21', stroke: 'fxCyan', width: 0.8, opacity: 0.8 },
  ],
  /** What is written on it: an alert box with a mark, a heading, lines of glyphs, a gauge. */
  p15PanelText: [
    { d: 'M-22 -17.6H-14.4V-11H-22Z', fill: 'fxCyan', opacity: 0.25 },
    { d: 'M-22 -17.6H-14.4V-11H-22Z', stroke: 'fxWhite', width: 1.1 },
    { d: 'M-19 -16.6H-17.4L-17.8 -13.4H-18.6Z' + circle(-18.2, -12.2, 0.75), fill: 'fxWhite' },
    { d: 'M-11 -14.4H13', stroke: 'fxWhite', width: 2 },
    { d: 'M-20 -5H6M10 -5H16M-20 -0.6H-2M2 -0.6H18M-20 3.8H9', stroke: 'fxWhite', width: 1.2, opacity: 0.9 },
    { d: 'M-20 8.6H20', stroke: 'fxWhite', width: 2.6, opacity: 0.25 },
    { d: 'M-20 8.6H7', stroke: 'fxCyan', width: 2.6 },
    { d: 'M-20 8.6H7', stroke: 'fxWhite', width: 0.8 },
  ],
  /** Two choices along its foot: a tick and a cross. */
  p15PanelBtns: [
    { d: 'M-20 12.6H-3V18.4H-20ZM3 12.6H20V18.4H3Z', stroke: 'fxWhite', width: 1 },
    { d: 'M-13.6 15.6L-12 17L-9 13.8M10 13.8L13 17.2M13 13.8L10 17.2', stroke: 'fxWhite', width: 1.2 },
  ],
  /** The left choice pressed and lit. */
  p15BtnLit: [
    { d: 'M-21 11.6H-2V19.4H-21Z', fill: 'fxCyan', opacity: 0.35 },
    { d: 'M-20 12.6H-3V18.4H-20Z', fill: 'fxCyan', stroke: 'fxWhite', width: 1.2 },
    { d: 'M-13.6 15.6L-12 17L-9 13.8', stroke: 'fxWhite', width: 1.4 },
  ],
  /** The back of a ring of light round its body, for behind it. */
  p15RingBack: [
    { d: 'M-30 0A30 6 0 0 1 30 0', stroke: 'fxCyan', width: 6, opacity: 0.3 },
    { d: 'M-30 0A30 6 0 0 1 30 0', stroke: 'fxCyan', width: 1.8 },
  ],
  /** The front of the ring, with light streaming up off it. */
  p15RingFront: [
    { d: 'M-30 0A30 6 0 0 0 30 0', stroke: 'fxCyan', width: 6, opacity: 0.3 },
    { d: 'M-30 0A30 6 0 0 0 30 0', stroke: 'fxCyan', width: 2 },
    { d: 'M-30 0A30 6 0 0 0 30 0', stroke: 'fxWhite', width: 0.8 },
    { d: 'M-22 3V-9M-9 5V-13M5 5V-11M18 4V-7', stroke: 'fxCyan', width: 1.3, opacity: 0.7 },
  ],
  /** An arrow pointing up. */
  p15UpArrow: [
    { d: 'M0 -7L6.4 0H2.6V7H-2.6V0H-6.4Z', fill: 'fxCyan', stroke: 'outline', width: 1.3 },
    { d: 'M-0.6 -4.4L-3 -1.4', stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
