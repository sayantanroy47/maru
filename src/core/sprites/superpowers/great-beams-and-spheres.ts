/**
 * Sprite pack for the superpowers in ../../superpowers/great-beams-and-spheres.ts: the great beams of a martial-arts saga.
 * Palms with crackling balls of gold, a colossal gold beam and the ridge it
 * erases; a violet beam, a rival blue one and the wobbling ball where they
 * meet; a tight star-flared orb that grows into a sphere and a dome of
 * blue-white light; a small red sun held over one finger, the lava it wakes
 * and a tyrant's tail; a golden ghost with a halo, and a dark-green beam.
 *
 * Every name here starts with `p28`, so no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import { circle, ellipse, noise, O, r2, spritePack, star } from '../../shape-kit';
import type { FxName, Shape } from '../../shapes';

// ── helpers ───────────────────────────────────────────────────────────────

/** A jagged bolt from one point to another, `n` kinks, `amp` sideways, repeatable by `seed`. */
function zig(x0: number, y0: number, x1: number, y1: number, n: number, amp: number, seed: number): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  let d = `M${r2(x0)} ${r2(y0)}`;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const off = (noise(i, seed) - 0.5) * 2 * amp * (i % 2 === 0 ? 1 : -1);
    d += `L${r2(x0 + dx * t + nx * off)} ${r2(y0 + dy * t + ny * off)}`;
  }
  return d + `L${r2(x1)} ${r2(y1)}`;
}

/** Bolts radiating from near the centre out to `reach`, `count` of them, for crackle round an orb. */
function crackle(count: number, from: number, reach: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + noise(i, seed) * 1.2;
    const r = reach * (0.7 + 0.3 * noise(i, seed + 3));
    d += zig(Math.cos(a) * from, Math.sin(a) * from, Math.cos(a) * r, Math.sin(a) * r, 4, 2.2, seed + i);
  }
  return d;
}

/** Thin wedges of flame or energy standing up round the body, for an aura. */
function flames(count: number, inner: number, outer: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    // Spread over the upper three quarters of a circle, tallest at the top.
    const a = -Math.PI / 2 + ((i / (count - 1)) - 0.5) * Math.PI * 1.45;
    const up = 1 - Math.abs((i / (count - 1)) - 0.5) * 0.9;
    const tip = outer * (0.72 + 0.28 * noise(i, seed)) * (0.75 + 0.35 * up);
    const half = 0.16 + 0.06 * noise(i, seed + 1);
    const lean = (noise(i, seed + 2) - 0.5) * 0.3;
    d +=
      `M${r2(Math.cos(a - half) * inner)} ${r2(Math.sin(a - half) * inner)}` +
      `L${r2(Math.cos(a + lean) * tip)} ${r2(Math.sin(a + lean) * tip - 6 * up)}` +
      `L${r2(Math.cos(a + half) * inner)} ${r2(Math.sin(a + half) * inner)}Z`;
  }
  return d;
}

/**
 * One unit of a beam, ten long from x = 0, `half` either side of its axis:
 * a wide haze, the coloured body, a bar of light, a white core, streaming
 * lines, crisp coloured edges and a dark rim for the light page.
 */
function beam(c: FxName, edge: FxName, half: number, lines: string): Shape[] {
  const bar = (h: number): string => `M0 ${r2(-h)}H10V${r2(h)}H0Z`;
  const rim = (h: number, w: number): string => `M0 ${r2(-h - w)}H10V${r2(-h + w)}H0ZM0 ${r2(h - w)}H10V${r2(h + w)}H0Z`;
  return [
    { d: bar(half * 1.7), fill: `soft${c}`, opacity: 0.9 },
    { d: bar(half * 1.04), fill: `fx${edge}`, opacity: 0.55 },
    { d: bar(half * 0.95), fill: `fx${c}`, opacity: 0.4 },
    { d: bar(half * 0.9), fill: `beam${c}` },
    { d: bar(half * 0.42), fill: 'glowWhite' },
    { d: bar(half * 0.24), fill: 'fxWhite' },
    { d: lines, fill: 'fxWhite', opacity: 0.55 },
    { d: rim(half, 0.6), fill: `fx${edge}`, opacity: 0.85 },
  ];
}

/** Streaming lines inside a beam unit, as thin bars at the given heights. */
function streams(...ys: number[]): string {
  let d = '';
  for (const y of ys) d += `M0 ${r2(y - 0.4)}H10V${r2(y + 0.4)}H0Z`;
  return d;
}

/** The rounded, blazing head of a beam, about `r` across its middle, facing +x. */
function head(c: FxName, edge: FxName, r: number, licks: string, sparks: string): Shape[] {
  return [
    { d: circle(4, 0, r * 1.6), fill: `soft${c}` },
    { d: licks, fill: `fx${c}`, opacity: 0.7 },
    { d: ellipse(2, 0, r * 1.1, r), fill: `glow${c}` },
    { d: ellipse(2, 0, r * 0.95, r * 0.88), fill: `fx${c}`, opacity: 0.55 },
    { d: ellipse(4, 0, r * 0.8, r * 0.75), fill: 'glowWhite' },
    { d: ellipse(6, 0, r * 0.45, r * 0.4), fill: 'fxWhite' },
    { d: `M0 ${r2(-r * 0.92)}Q${r2(r * 0.8)} ${r2(-r * 0.8)} ${r2(r * 1.02)} 0Q${r2(r * 0.8)} ${r2(r * 0.8)} 0 ${r2(r * 0.92)}`, stroke: 'fxWhite', width: 1.8 },
    { d: `M-2 ${r2(-r)}Q${r2(r * 0.9)} ${r2(-r * 0.9)} ${r2(r * 1.14)} 0Q${r2(r * 0.9)} ${r2(r * 0.9)} -2 ${r2(r)}`, stroke: `fx${edge}`, width: 1, opacity: 0.8 },
    { d: sparks, fill: 'fxWhite' },
  ];
}

/** The blaze where a beam leaves the hands. */
function muzzle(c: FxName, r: number, turn: number): Shape[] {
  return [
    { d: circle(0, 0, r * 1.8), fill: `soft${c}` },
    { d: star(10, r * 1.5, r * 0.5, turn), fill: `glow${c}` },
    { d: star(10, r * 1.15, r * 0.45, turn + 9), fill: `fx${c}`, opacity: 0.6 },
    { d: circle(0, 0, r), fill: 'glowWhite' },
    { d: star(8, r * 0.95, r * 0.35, turn + 20), fill: 'fxWhite' },
    { d: circle(0, 0, r * 0.45), fill: 'fxWhite' },
  ];
}

/** Two beams meeting: a great wobbling ball of light, one colour on its left, the other on its right. */
function clash(left: FxName, right: FxName, turn: number): Shape[] {
  return [
    { d: circle(0, 0, 58), fill: 'softWhite', opacity: 0.8 },
    { d: ellipse(-14, 0, 36, 40), fill: `soft${left}` },
    { d: ellipse(14, 0, 36, 40), fill: `soft${right}` },
    { d: star(13, 44, 16, turn), fill: 'glowWhite' },
    { d: 'M0 -30A30 30 0 0 0 0 30Q-10 0 0 -30Z', fill: `glow${left}` },
    { d: 'M0 -30A30 30 0 0 1 0 30Q10 0 0 -30Z', fill: `glow${right}` },
    { d: circle(0, 0, 21), fill: 'glowWhite' },
    { d: star(9, 26, 9, turn + 13), fill: 'fxWhite', opacity: 0.9 },
    { d: circle(0, 0, 12), fill: 'fxWhite' },
    { d: 'M-28 -12A30 30 0 0 1 -12 -28', stroke: `fx${left}`, width: 2.2 },
    { d: 'M28 12A30 30 0 0 1 12 28', stroke: `fx${right}`, width: 2.2 },
    { d: crackle(6, 16, 40, turn), stroke: 'fxWhite', width: 1.3, opacity: 0.85 },
  ];
}

/** A short jagged spark in two colours, for crackle jumping off an orb. */
function zap(c: FxName, hot: FxName, seed: number): Shape[] {
  const d = zig(-8, 2, 8, -2, 5, 2.8, seed) + zig(1, 0, 4, -7, 3, 2, seed + 1);
  return [
    { d, stroke: `fx${c}`, width: 2.6, opacity: 0.75 },
    { d, stroke: `fx${hot}`, width: 1.2 },
    { d, stroke: 'fxWhite', width: 0.5 },
  ];
}

/** A burst of light where two great powers meet and break: rays, a ragged fireball in two colours, a white heart. */
function blast(a: FxName, b: FxName, turn: number): Shape[] {
  return [
    { d: circle(0, 0, 80), fill: 'softWhite', opacity: 0.85 },
    { d: star(14, 78, 30, turn), fill: `soft${a}` },
    { d: star(11, 66, 34, turn + 12), fill: `glow${b}` },
    { d: star(16, 52, 30, turn + 5), fill: `glow${a}` },
    { d: circle(0, 0, 34), fill: 'glowWhite' },
    { d: star(10, 40, 22, turn + 18), fill: 'fxWhite', opacity: 0.9 },
    { d: circle(0, 0, 22), fill: 'fxWhite' },
    { d: star(14, 78, 30, turn), stroke: `fx${a}`, width: 1.4, opacity: 0.7 },
  ];
}

// ── open hands, drawn bolder than the small round ones ───────────────────

/** An open palm, fingers spread toward -y, thumb out to +x. Body-coloured and inked. */
const SPREAD_FINGERS = 'M-3 -2.4L-6.8 -9M-0.8 -3.4L-1.8 -11.2M1.6 -3.4L3 -10.8M3.4 -2L7.6 -7.8M4 1.4L9 0.2';
function openHand(fingers: string): Shape[] {
  return [
    { d: fingers, stroke: 'outline', width: 4 },
    { d: circle(0, 0, 5), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: fingers, stroke: 'body', width: 1.9 },
    { d: 'M-2.4 1.6Q0 3.2 2.6 1.4', stroke: 'outline', width: 0.8, opacity: 0.5 },
  ];
}

// ── the gold orb in a spread palm ─────────────────────────────────────────
function palmOrb(seed: number): Shape[] {
  return [
    { d: circle(0, 0, 22), fill: 'softGold' },
    { d: circle(0, 0, 12), fill: 'glowGold' },
    { d: circle(0, 0, 9), fill: 'fxGold', opacity: 0.55 },
    { d: circle(0, 0, 7.5), fill: 'glowWhite' },
    { d: circle(0, 0, 3.6), fill: 'fxWhite' },
    { d: crackle(5, 5, 19, seed), stroke: 'fxOrange', width: 2, opacity: 0.7 },
    { d: crackle(5, 5, 19, seed), stroke: 'fxWhite', width: 0.9 },
    { d: circle(0, 0, 9.4), stroke: 'fxOrange', width: 0.8, opacity: 0.7 },
  ];
}

/** A tall, spiky aura of light standing round the body. */
function aura(c: FxName, edge: FxName, seed: number, bolts: string, boltPaint: FxName, floor = true): Shape[] {
  return [
    { d: ellipse(0, -8, 46, 50), fill: `soft${c}`, opacity: 0.6 },
    { d: flames(13, 20, 58, seed), fill: `fx${c}`, opacity: 0.45 },
    { d: flames(11, 18, 46, seed + 7), fill: `glow${c}` },
    { d: flames(9, 16, 36, seed + 13), fill: 'fxWhite', opacity: 0.35 },
    { d: flames(13, 20, 58, seed), stroke: `fx${edge}`, width: 0.9, opacity: 0.6 },
    // A pool of light on the ground at its feet (or a faint soft one, for a cold aura).
    floor ? { d: ellipse(0, 26, 34, 4), fill: `glow${c}`, opacity: 0.9 } : { d: ellipse(0, 24, 30, 5), fill: `soft${c}`, opacity: 0.5 },
    { d: bolts, stroke: `fx${boltPaint}`, width: 2, opacity: 0.8 },
    { d: bolts, stroke: 'fxWhite', width: 0.8 },
  ];
}

// ── the small sun over one finger ─────────────────────────────────────────
function sun(swirl: string, flares: string): Shape[] {
  return [
    { d: circle(0, 0, 54), fill: 'softRed' },
    { d: circle(0, 0, 40), fill: 'softOrange', opacity: 0.8 },
    { d: flares, fill: 'fxRed', opacity: 0.75 },
    { d: circle(0, 0, 30.5), fill: 'fxRed' },
    { d: circle(-2, -2, 29), fill: 'glowOrange' },
    // The shadow side, lower right: a darker red edge so it reads as a ball.
    { d: 'M24 -18A30 30 0 0 1 -18 24A34 34 0 0 0 24 -18Z', fill: 'fxRed', opacity: 0.7 },
    { d: swirl, stroke: 'fxGold', width: 1.6, opacity: 0.55 },
    { d: circle(-4, -4, 18), fill: 'glowGold' },
    { d: circle(-4, -4, 11), fill: 'glowWhite' },
    { d: circle(-4, -4, 5), fill: 'fxWhite' },
    { d: 'M-23 -10Q-19 -20 -8 -24', stroke: 'fxWhite', width: 2.2, opacity: 0.8 },
    { d: circle(0, 0, 30.4), stroke: 'fxRed', width: 2.2 },
    { d: circle(0, 0, 31.6), stroke: 'fxBlack', width: 0.8, opacity: 0.4 },
  ];
}

/** Short tongues of flame round the sun's rim. */
function prominences(seed: number): string {
  let d = '';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + noise(i, seed) * 0.5;
    const tip = 37 + 8 * noise(i, seed + 1);
    const w = 0.14;
    d +=
      `M${r2(Math.cos(a - w) * 29)} ${r2(Math.sin(a - w) * 29)}` +
      `Q${r2(Math.cos(a - w * 0.3) * tip)} ${r2(Math.sin(a - w * 0.3) * tip)} ${r2(Math.cos(a + w * 0.6) * (tip - 2))} ${r2(Math.sin(a + w * 0.6) * (tip - 2))}` +
      `L${r2(Math.cos(a + w) * 29)} ${r2(Math.sin(a + w) * 29)}Z`;
  }
  return d;
}

/** Wavy rings of heat haze round the sun. */
function shimmer(seed: number): string {
  let d = '';
  for (let ring = 0; ring < 3; ring++) {
    const r = 38 + ring * 7;
    for (let i = 0; i < 7; i++) {
      const a0 = (i / 7) * Math.PI * 2 + noise(i + ring * 9, seed) * 0.6;
      const a1 = a0 + 0.42;
      const am = (a0 + a1) / 2;
      const bump = r + (i % 2 === 0 ? 3 : -3);
      d += `M${r2(Math.cos(a0) * r)} ${r2(Math.sin(a0) * r)}Q${r2(Math.cos(am) * bump)} ${r2(Math.sin(am) * bump)} ${r2(Math.cos(a1) * r)} ${r2(Math.sin(a1) * r)}`;
    }
  }
  return d;
}

// ── the golden ghost ──────────────────────────────────────────────────────
function ghost(eyes: Shape): Shape[] {
  return [
    { d: circle(0, 0, 44), fill: 'softGold' },
    { d: circle(0, 0, 26), fill: 'glowWhite', opacity: 0.55 },
    { d: circle(0, 0, 26), fill: 'fxGold', opacity: 0.22 },
    { d: circle(-3, -3, 18), fill: 'softWhite', opacity: 0.7 },
    { d: circle(0, 0, 26), stroke: 'fxGold', width: 1.6, opacity: 0.9 },
    { d: circle(0, 0, 27.6), stroke: 'fxWhite', width: 0.7, opacity: 0.6 },
    eyes,
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4', stroke: 'fxWhite', width: 1.6, opacity: 0.7 },
  ];
}

const sprites = {
  // ── shared ──────────────────────────────────────────────────────────────
  /** An open palm, fingers spread toward -y: thrown out wide, or pushed flat at a target. */
  p28Palm: openHand(SPREAD_FINGERS),
  /** A fist, knuckles toward -y: the free hand at its side. */
  p28Fist: [
    { d: 'M-5 -1.6Q-5 -5.6 -1.6 -5.6H2.6Q5.6 -5.6 5.6 -1.8V2.4Q5.6 5.6 1.8 5.6H-1.8Q-5 5.6 -5 2.2Z', fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-2.2 -5.4V-2.4M0.8 -5.4V-2.2M3.6 -5V-2.2', stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: 'M-5 0.4Q-7 1.6 -5.6 4', stroke: 'outline', width: 1, opacity: 0.6 },
  ],
  /** Cracks in the ground under braced feet, glowing from inside, drawn on the ground at the origin. */
  p28Cracks: [
    { d: ellipse(0, 1, 46, 3.2), fill: 'outline', opacity: 0.22 },
    { d: zig(-6, 0, -48, 2, 6, 2, 3) + zig(-20, 1, -30, 6, 3, 1.5, 4) + zig(6, 0, 50, 3, 6, 2, 5) + zig(26, 1, 34, 6, 3, 1.5, 6) + zig(0, 0, -4, 5, 2, 1, 7), stroke: 'outline', width: 1.8, opacity: 0.8 },
    { d: zig(-6, 0, -48, 2, 6, 2, 3) + zig(6, 0, 50, 3, 6, 2, 5), stroke: 'fxGold', width: 0.7, opacity: 0.9 },
  ],
  /** A short jagged spark of gold lightning jumping off a palm. Two drawings. */
  p28ZapA: [
    { d: zig(-8, 2, 8, -2, 5, 2.6, 81), stroke: 'fxOrange', width: 2.4, opacity: 0.7 },
    { d: zig(-8, 2, 8, -2, 5, 2.6, 81), stroke: 'fxGold', width: 1.3 },
    { d: zig(-8, 2, 8, -2, 5, 2.6, 81), stroke: 'fxWhite', width: 0.5 },
  ],
  p28ZapB: [
    { d: zig(-7, -3, 7, 4, 4, 3, 87) + zig(0, 0, 3, -7, 3, 2, 88), stroke: 'fxOrange', width: 2.4, opacity: 0.7 },
    { d: zig(-7, -3, 7, 4, 4, 3, 87) + zig(0, 0, 3, -7, 3, 2, 88), stroke: 'fxGold', width: 1.3 },
    { d: zig(-7, -3, 7, 4, 4, 3, 87) + zig(0, 0, 3, -7, 3, 2, 88), stroke: 'fxWhite', width: 0.5 },
  ],
  /** Gold light on the ground under the beam. */
  p28GoldGroundGlow: [{ d: ellipse(0, 0, 70, 9), fill: 'softGold' }],
  /** A thin line of wind torn back by a blast, lying flat along x. */
  p28Wind: [
    { d: 'M-16 -0.9Q0 -1.6 16 0Q0 1.6 -16 0.9Z', fill: 'fxWhite', opacity: 0.75 },
    { d: 'M-10 -0.4H12V0.4H-10Z', fill: 'fxWhite' },
  ],

  // ── the spread-arms flash ───────────────────────────────────────────────
  /** A crackling ball of yellow-white light in an open palm. Two drawings to flicker between. */
  p28PalmOrbA: palmOrb(11),
  p28PalmOrbB: palmOrb(29),
  /** A golden aura crackling with yellow lightning. Two drawings to flicker between. */
  p28GoldAuraA: aura('Gold', 'Orange', 4, zig(-30, -10, -40, -40, 5, 3, 1) + zig(28, 4, 44, -22, 5, 3, 2), 'Gold'),
  p28GoldAuraB: aura('Gold', 'Orange', 19, zig(-26, 8, -46, -14, 5, 3, 3) + zig(22, -20, 32, -50, 5, 3, 4), 'Gold'),
  /** The light swelling between the joined palms until it blinds. */
  p28JoinLight: [
    { d: circle(0, 0, 46), fill: 'softGold' },
    { d: circle(0, 0, 30), fill: 'softWhite' },
    { d: star(4, 64, 2.2, 0), fill: 'glowWhite' },
    { d: star(4, 30, 1.8, 45), fill: 'glowGold' },
    { d: circle(0, 0, 17), fill: 'glowGold' },
    { d: circle(0, 0, 11), fill: 'glowWhite' },
    { d: circle(0, 0, 5.5), fill: 'fxWhite' },
    { d: crackle(7, 8, 26, 41), stroke: 'fxGold', width: 1.4, opacity: 0.85 },
    { d: crackle(7, 8, 26, 41), stroke: 'fxWhite', width: 0.6 },
  ],
  /** One unit of the colossal gold beam, ten long from x = 0: stretch it with `sx`. Two drawings to flicker between. */
  p28GoldBeamA: beam('Gold', 'Orange', 16, streams(-11, -5, 3, 9, 13)),
  p28GoldBeamB: beam('Gold', 'Orange', 15.4, streams(-13, -8, -2, 6, 11)),
  /** The rounded head that leads the gold beam. */
  p28GoldHead: head('Gold', 'Orange', 22, 'M-6 -20Q-14 -28 -26 -24Q-15 -21 -9 -16ZM-6 20Q-13 26 -23 23Q-14 20 -8 16Z', star(4, 5, 1.4, -90, 26, -12) + star(4, 4, 1.2, -90, 28, 9)),
  /** The blaze where the gold beam leaves the palms. */
  p28GoldMuzzle: muzzle('Gold', 14, -90),
  /** A long ridge on the horizon, standing on the ground at the origin: the far target. */
  p28Ridge: [
    { d: 'M-80 0L-70 -10L-58 -14L-50 -28L-36 -34L-26 -46L-12 -50L0 -44L10 -52L24 -46L34 -36L48 -32L58 -20L70 -12L82 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M10 -52L24 -46L34 -36L48 -32L58 -20L70 -12L82 0H30L34 -18L20 -30L14 -42Z', fill: 'outline', opacity: 0.26 },
    { d: 'M-60 -14L-50 -24M-36 -32L-28 -42M-14 -48L-4 -42M-44 -8L-34 -22L-22 -26', stroke: 'fxWhite', width: 1.2, opacity: 0.45 },
    { d: 'M-20 -40L-16 -26L-22 -12M2 -40L6 -24M40 -30L44 -16', stroke: 'outline', width: 1.1, opacity: 0.55 },
  ],
  /** What is left of the ridge: low stumps either side of a glowing, molten gap. */
  p28RidgeScar: [
    { d: ellipse(0, -4, 60, 20), fill: 'softOrange' },
    { d: 'M-80 0L-70 -10L-58 -14L-48 -18L-40 -8L-34 0ZM34 0L42 -10L52 -16L60 -14L70 -12L82 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-40 -8L-34 0H-24Q0 -6 24 0H34L42 -10Q0 -16 -40 -8Z', fill: 'glowOrange' },
    { d: 'M-38 -6Q0 -12 40 -8', stroke: 'fxGold', width: 1.6 },
    { d: 'M-30 -3Q0 -8 30 -3', stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],

  // ── the purple wave cannon ──────────────────────────────────────────────
  /** Crackling violet energy round palms stacked at the side: a magenta heart, a violet body, a dark-purple edge. Two drawings. */
  p28VioletOrbA: [
    { d: circle(0, 0, 26), fill: 'softPurple' },
    { d: circle(0, 0, 15.5), fill: 'glowBlack', opacity: 0.8 },
    { d: circle(0, 0, 13), fill: 'glowPurple' },
    { d: circle(0, 0, 8.5), fill: 'glowPink' },
    { d: circle(0, 0, 4), fill: 'fxWhite' },
    { d: crackle(6, 6, 24, 51), stroke: 'fxPurple', width: 2.2, opacity: 0.8 },
    { d: crackle(6, 6, 24, 51), stroke: 'fxPink', width: 0.9 },
    { d: circle(0, 0, 13.6), stroke: 'fxPurple', width: 1, opacity: 0.8 },
  ],
  p28VioletOrbB: [
    { d: circle(0, 0, 26), fill: 'softPurple' },
    { d: circle(0, 0, 15.5), fill: 'glowBlack', opacity: 0.8 },
    { d: circle(0, 0, 13), fill: 'glowPurple' },
    { d: circle(0, 0, 8.5), fill: 'glowPink' },
    { d: circle(0, 0, 4), fill: 'fxWhite' },
    { d: crackle(6, 6, 24, 73), stroke: 'fxPurple', width: 2.2, opacity: 0.8 },
    { d: crackle(6, 6, 24, 73), stroke: 'fxPink', width: 0.9 },
    { d: circle(0, 0, 13.6), stroke: 'fxPurple', width: 1, opacity: 0.8 },
  ],
  /** A violet aura with purple lightning crawling over it. Two drawings. */
  p28VioletAuraA: aura('Purple', 'Pink', 8, zig(-30, -6, -44, -36, 5, 3, 5) + zig(26, 6, 42, -18, 5, 3, 6) + zig(-8, -30, 4, -58, 4, 3, 7), 'Pink'),
  p28VioletAuraB: aura('Purple', 'Pink', 23, zig(-24, 10, -44, -8, 5, 3, 8) + zig(20, -22, 36, -50, 5, 3, 9) + zig(10, -28, 18, -60, 4, 3, 10), 'Pink'),
  /** One unit of the violet beam. Two drawings. */
  p28VioletBeamA: beam('Purple', 'Pink', 14, streams(-9, -3, 4, 10)),
  p28VioletBeamB: beam('Purple', 'Pink', 13.4, streams(-10, -6, 1, 8)),
  p28VioletMuzzle: muzzle('Purple', 12, -90),
  /** One unit of a blue beam with a white core. Two drawings. */
  p28BlueBeamA: beam('Blue', 'Cyan', 14, streams(-10, -4, 3, 9)),
  p28BlueBeamB: beam('Blue', 'Cyan', 13.4, streams(-8, -2, 5, 11)),
  p28BlueMuzzle: muzzle('Cyan', 12, -90),
  /** The head of a blue beam coming in from the right: it faces -x. */
  p28BlueHeadIn: head('Cyan', 'Blue', 19, 'M-6 -18Q-14 -25 -24 -21Q-15 -19 -9 -14ZM-6 18Q-13 23 -21 20Q-14 18 -8 14Z', star(4, 4, 1.2, -90, 23, -10) + star(4, 4, 1.2, -90, 25, 8)),
  /** The head of a blue beam heading right. */
  p28BlueHead: head('Cyan', 'Blue', 20, 'M-6 -18Q-14 -26 -24 -22Q-15 -19 -9 -14ZM-6 18Q-13 24 -22 21Q-14 18 -8 14Z', star(4, 5, 1.4, -90, 24, -11) + star(4, 4, 1.2, -90, 26, 8)),
  /** Purple sparks jumping off the stacked palms. Two drawings. */
  p28VZapA: zap('Purple', 'Pink', 91),
  p28VZapB: zap('Purple', 'Pink', 97),
  /** The clash bursting: violet and blue gone up in one great flash. Two drawings. */
  p28BlastA: blast('Purple', 'Blue', -90),
  p28BlastB: blast('Purple', 'Blue', -78),
  /** The head of the violet beam heading right. */
  p28VioletHead: head('Purple', 'Pink', 19, 'M-6 -18Q-14 -26 -24 -22Q-15 -19 -9 -14ZM-6 18Q-13 24 -22 21Q-14 18 -8 14Z', star(4, 5, 1.4, -90, 24, -11) + star(4, 4, 1.2, -90, 26, 8)),
  /** Violet meeting blue: the wobbling ball of light. Two drawings to flicker between. */
  p28ClashVBA: clash('Purple', 'Blue', -90),
  p28ClashVBB: clash('Purple', 'Blue', -76),
  /** The sky turning violet and dark round the prince's power. */
  p28VioletSky: [{ d: ellipse(0, 0, 160, 120), fill: 'softPurple' }],
  /** Soot and scuffs on the body after the blast. */
  p28Soot: [
    { d: ellipse(-14, 10, 7, 3.4) + ellipse(15, -12, 5, 2.4) + ellipse(6, 18, 4, 2), fill: 'fxBlack', opacity: 0.32 },
    { d: 'M-19 14L-12 11M12 -14L18 -10M2 16L8 19', stroke: 'fxBlack', width: 0.9, opacity: 0.5 },
  ],
  /** A ball of thick smoke, grey with a pale top, for the cloud after the blast. */
  p28Smoke: [
    { d: circle(0, 0, 16), fill: 'softGrey' },
    { d: circle(-6, 2, 9) + circle(5, -1, 10) + circle(0, -6, 8), fill: 'fxGrey', opacity: 0.55 },
    { d: circle(-3, -8, 5) + circle(6, -6, 4), fill: 'fxWhite', opacity: 0.35 },
  ],

  // ── the open-palm star blast ────────────────────────────────────────────
  /** A tight, very bright ball of blue-white light with a star flare across it. Two drawings to pulse between. */
  p28StarOrbA: [
    { d: circle(0, 0, 22), fill: 'softCyan' },
    { d: circle(0, 0, 12), fill: 'glowBlue' },
    { d: 'M-40 0L-3 -1.2L0 -3L3 -1.2L40 0L3 1.2L0 3L-3 1.2Z', fill: 'glowWhite' },
    { d: 'M0 -26L1.1 -3L0 0L-1.1 -3ZM0 26L1.1 3L0 0L-1.1 3Z', fill: 'glowWhite' },
    { d: star(4, 13, 1.6, 45), fill: 'glowCyan', opacity: 0.8 },
    { d: circle(0, 0, 7.5), fill: 'glowWhite' },
    { d: circle(0, 0, 4.2), fill: 'fxWhite' },
    { d: 'M-30 0L-3 -0.5L0 -1.4L3 -0.5L30 0L3 0.5L0 1.4L-3 0.5Z', fill: 'fxWhite' },
    { d: circle(0, 0, 7.8), stroke: 'fxCyan', width: 0.8, opacity: 0.8 },
  ],
  p28StarOrbB: [
    { d: circle(0, 0, 25), fill: 'softCyan' },
    { d: circle(0, 0, 13.5), fill: 'glowBlue' },
    { d: 'M-46 0L-3 -1.4L0 -3.4L3 -1.4L46 0L3 1.4L0 3.4L-3 1.4Z', fill: 'glowWhite' },
    { d: 'M0 -30L1.2 -3L0 0L-1.2 -3ZM0 30L1.2 3L0 0L-1.2 3Z', fill: 'glowWhite' },
    { d: star(4, 15, 1.8, 45), fill: 'glowCyan', opacity: 0.8 },
    { d: circle(0, 0, 8.5), fill: 'glowWhite' },
    { d: circle(0, 0, 4.8), fill: 'fxWhite' },
    { d: 'M-36 0L-3 -0.6L0 -1.6L3 -0.6L36 0L3 0.6L0 1.6L-3 0.6Z', fill: 'fxWhite' },
    { d: circle(0, 0, 8.8), stroke: 'fxCyan', width: 0.8, opacity: 0.8 },
  ],
  /** A cold blue aura, flickering round it while it charges. Two drawings. */
  p28BlueAuraA: aura('Cyan', 'Blue', 57, '', 'Cyan', false),
  p28BlueAuraB: aura('Cyan', 'Blue', 71, '', 'Cyan', false),
  /** The sphere it grows into as it flies, radius 20. */
  p28StarSphere: [
    { d: circle(0, 0, 34), fill: 'softBlue' },
    { d: circle(0, 0, 21), fill: 'fxBlue', opacity: 0.55 },
    { d: circle(-2, -2, 19.5), fill: 'glowCyan' },
    { d: 'M15 -12A20 20 0 0 1 -12 15A22 22 0 0 0 15 -12Z', fill: 'fxBlue', opacity: 0.4 },
    { d: circle(-3, -3, 12), fill: 'glowWhite' },
    { d: circle(-3, -3, 5.5), fill: 'fxWhite' },
    { d: 'M-15 -7Q-12 -14 -5 -16', stroke: 'fxWhite', width: 2, opacity: 0.9 },
    { d: circle(0, 0, 20), stroke: 'fxCyan', width: 1.8 },
    { d: circle(0, 0, 21.2), stroke: 'fxBlue', width: 0.8, opacity: 0.7 },
    { d: 'M-48 0L-4 -1.2L0 -3L4 -1.2L48 0L4 1.2L0 3L-4 1.2Z', fill: 'fxWhite', opacity: 0.8 },
  ],
  /** The wake behind the sphere, lying flat and trailing off to -x from the origin. */
  p28StarTrail: [
    { d: 'M-110 -6L0 -30V30L-110 6Z', fill: 'softCyan', opacity: 0.7 },
    { d: 'M-100 -3L0 -19V19L-100 3Z', fill: 'beamCyan' },
    { d: 'M-80 -1L0 -6V6L-80 1Z', fill: 'fxWhite', opacity: 0.7 },
  ],
  /** The dome of blue-white light it bursts into, standing on the ground at the origin. Grow it. */
  p28StarDome: [
    { d: 'M-96 0A96 92 0 0 1 96 0Z', fill: 'softBlue' },
    { d: 'M-72 0A72 70 0 0 1 72 0Z', fill: 'softCyan' },
    { d: 'M-60 0A60 60 0 0 1 60 0Z', fill: 'glowWhite' },
    { d: 'M-58 0A58 58 0 0 1 58 0Z', fill: 'fxBlue', opacity: 0.22 },
    { d: 'M-40 0A40 38 0 0 1 40 0Z', fill: 'fxWhite', opacity: 0.9 },
    { d: 'M-60 0A60 60 0 0 1 60 0', stroke: 'fxCyan', width: 3 },
    { d: 'M-58 0A58 58 0 0 1 58 0', stroke: 'fxWhite', width: 1.2 },
    { d: 'M-64 0A64 64 0 0 1 64 0', stroke: 'fxBlue', width: 1, opacity: 0.7 },
    { d: 'M-36 -42Q-12 -56 14 -52M-50 -16Q-44 -34 -30 -46', stroke: 'fxWhite', width: 1.8, opacity: 0.8 },
    { d: ellipse(0, 0, 120, 10), fill: 'glowWhite' },
    { d: star(4, 10, 2.4, -90, -72, -34) + star(4, 8, 2, -90, 66, -46) + star(4, 9, 2.2, -90, 22, -72), fill: 'fxWhite' },
  ],
  /** The front of the blast's wind, a tall crescent running back along the ground. */
  p28ShockFront: [
    { d: 'M6 -70Q-14 -30 -14 0L-4 0Q-4 -30 14 -70Z', fill: 'softWhite' },
    { d: 'M4 -64Q-10 -30 -10 0', stroke: 'fxWhite', width: 1.8, opacity: 0.8 },
    { d: 'M10 -60Q-2 -30 -2 0', stroke: 'fxCyan', width: 1, opacity: 0.6 },
  ],
  /** The crater where the boulder stood, still glowing blue at the lip. */
  p28StarCrater: [
    { d: ellipse(0, 0, 70, 9), fill: 'softCyan', opacity: 0.7 },
    { d: ellipse(0, 1, 46, 5), fill: 'outline', opacity: 0.7 },
    { d: 'M-46 1Q0 -6 46 1', stroke: 'fxCyan', width: 1.8 },
    { d: 'M-40 -1L-46 -7M-20 -3L-22 -10M14 -3L18 -11M34 -2L42 -8', stroke: 'outline', width: 1.6, opacity: 0.8 },
  ],

  // ── the fingertip sun sphere ────────────────────────────────────────────
  /** A tiny red-orange point of light at a fingertip. */
  p28Dot: [
    { d: circle(0, 0, 7), fill: 'softRed' },
    { d: circle(0, 0, 3.4), fill: 'glowOrange' },
    { d: circle(0, 0, 1.6), fill: 'fxWhite' },
    { d: 'M-8 0L-1 -0.4L0 -1L1 -0.4L8 0L1 0.4L0 1L-1 0.4Z', fill: 'fxWhite', opacity: 0.8 },
  ],
  /** The small sun, radius 30 at scale 1. Two drawings to boil between. */
  p28SunA: sun('M-24 8Q-10 22 14 16M18 -16Q26 -2 20 10M-14 -22Q0 -28 12 -24M-10 4Q2 12 14 2', prominences(3)),
  p28SunB: sun('M-26 -2Q-20 16 -2 22M22 -8Q25 7 14 19M-6 -27Q9 -27 18 -18M-12 -8Q-2 -14 8 -9', prominences(17)),
  /** Heat haze rippling round the sun. Two drawings. */
  p28ShimmerA: [
    { d: shimmer(5), stroke: 'fxOrange', width: 1.4, opacity: 0.35 },
    { d: shimmer(5), stroke: 'fxWhite', width: 0.5, opacity: 0.35 },
  ],
  p28ShimmerB: [
    { d: shimmer(12), stroke: 'fxOrange', width: 1.4, opacity: 0.35 },
    { d: shimmer(12), stroke: 'fxWhite', width: 0.5, opacity: 0.35 },
  ],
  /** The whole sky going red. */
  p28RedSky: [{ d: ellipse(0, 0, 170, 130), fill: 'softRed' }],
  /** The ground glowing hot under it, lying on the ground at the origin. */
  p28GroundHeat: [{ d: ellipse(0, 0, 90, 10), fill: 'softOrange' }],
  /** Cracks spreading through the ground, glowing red from below. Lying on the ground; stretch with `sx`. */
  p28LavaCracks: [
    { d: ellipse(0, 1, 70, 6), fill: 'softRed' },
    { d: zig(-70, 1, 70, 2, 14, 2.4, 21) + zig(-34, 1, -46, 6, 3, 1.6, 22) + zig(20, 2, 30, 6, 3, 1.6, 23) + zig(-8, 1, -2, -5, 2, 1, 24), stroke: 'outline', width: 2.6, opacity: 0.85 },
    { d: zig(-70, 1, 70, 2, 14, 2.4, 21) + zig(-34, 1, -46, 6, 3, 1.6, 22) + zig(20, 2, 30, 6, 3, 1.6, 23), stroke: 'fxRed', width: 1.5 },
    { d: zig(-70, 1, 70, 2, 14, 2.4, 21), stroke: 'fxGold', width: 0.6 },
  ],
  /** Lava light bulging up out of the ground, on the ground at the origin. */
  p28Bulge: [
    { d: 'M-90 0A90 70 0 0 1 90 0Z', fill: 'softRed' },
    { d: 'M-60 0A60 46 0 0 1 60 0Z', fill: 'glowOrange' },
    { d: 'M-34 0A34 24 0 0 1 34 0Z', fill: 'glowGold' },
    { d: 'M-60 0A60 46 0 0 1 60 0', stroke: 'fxRed', width: 2, opacity: 0.8 },
    { d: ellipse(0, 0, 110, 8), fill: 'glowOrange' },
  ],
  /** A column of lava light bursting up out of a crack, standing on the ground at the origin. Two drawings. */
  p28GeyserA: [
    { d: 'M-16 0Q-10 -40 -4 -78Q0 -92 4 -78Q10 -40 16 0Z', fill: 'softOrange' },
    { d: 'M-10 0Q-6 -40 -2 -70Q0 -78 2 -70Q6 -40 10 0Z', fill: 'fxRed' },
    { d: 'M-7 0Q-4 -36 -1 -62Q0 -68 1 -62Q4 -36 7 0Z', fill: 'glowOrange' },
    { d: 'M-3 0Q-2 -30 0 -50Q2 -30 3 0Z', fill: 'glowWhite' },
    { d: circle(-5, -74, 3) + circle(6, -82, 2.4) + circle(1, -90, 2), fill: 'fxOrange' },
    { d: 'M-10 0Q-6 -40 -2 -70Q0 -78 2 -70Q6 -40 10 0', stroke: 'fxBlack', width: 0.7, opacity: 0.4 },
  ],
  p28GeyserB: [
    { d: 'M-18 0Q-12 -36 -6 -70Q0 -84 6 -70Q12 -36 18 0Z', fill: 'softOrange' },
    { d: 'M-11 0Q-7 -36 -3 -64Q0 -72 3 -64Q7 -36 11 0Z', fill: 'fxRed' },
    { d: 'M-8 0Q-5 -32 -1 -58Q0 -63 1 -58Q5 -32 8 0Z', fill: 'glowOrange' },
    { d: 'M-3.4 0Q-2 -28 0 -46Q2 -28 3.4 0Z', fill: 'glowWhite' },
    { d: circle(4, -70, 3) + circle(-7, -78, 2.4) + circle(-1, -86, 2), fill: 'fxOrange' },
    { d: 'M-11 0Q-7 -36 -3 -64Q0 -72 3 -64Q7 -36 11 0', stroke: 'fxBlack', width: 0.7, opacity: 0.4 },
  ],
  /** A blob of lava rock flung by the eruption. */
  p28Lava: [
    { d: circle(0, 0, 7), fill: 'softOrange' },
    { d: 'M-4 1.6L-2.6 -3.4L2 -4L4.6 0L2 3.8L-2.6 3.4Z', fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: 'M-2 0L0 -2L2.4 -0.4L1 1.8Z', fill: 'fxOrange' },
    { d: 'M-0.6 -0.4L0.6 -1L1 0.2Z', fill: 'fxGold' },
  ],
  /** A tyrant's tail, rooted at the origin and curling out to +x and up, with a heavier tip. Draw it behind the body. */
  p28Tail: [
    { d: 'M-2 -4Q18 -2 28 -12Q36 -22 32 -34Q30 -40 36 -44Q42 -44 42 -36Q44 -18 32 -4Q20 6 0 6Z', fill: 'body', stroke: 'outline', width: O },
    { d: 'M0 3Q20 4 30 -6Q40 -18 40 -34Q42 -20 32 -4Q20 6 0 6Z', fill: 'shade', opacity: 0.9 },
    { d: 'M4 -2Q18 -1 26 -10', stroke: 'fxWhite', width: 1.2, opacity: 0.45 },
    { d: 'M33 -40Q36 -44 40 -41', stroke: 'fxWhite', width: 1, opacity: 0.5 },
  ],
  /**
   * Arms folded across its front: two stubby forearms crossing in a shallow X,
   * the back hand tucked under the front arm, the front hand gripping over the
   * other elbow.
   */
  p28ArmsCrossed: [
    // The back forearm: from its left elbow up to the right, its hand tucked away.
    { d: circle(18.6, -3.2, 4.2), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-27 7.6Q-27.6 13.6 -21.6 13.6L15.6 3.6Q20.4 2 19.2 -2Q18 -5.6 13.2 -4.8L-22.4 3Q-27 4 -27 7.6Z', fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M-26 10.6Q-24.6 13.6 -21.6 13.6L15.6 3.6Q19.6 2.4 19.4 -0.6Q16 2.2 -21 11Z', fill: 'shade', opacity: 0.75 },
    // The front forearm: from its right elbow up to the left.
    { d: 'M27 7.6Q27.6 13.6 21.6 13.6L-15.6 3.6Q-20.4 2 -19.2 -2Q-18 -5.6 -13.2 -4.8L22.4 3Q27 4 27 7.6Z', fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M26 10.6Q24.6 13.6 21.6 13.6L-15.6 3.6Q-19.6 2.4 -19.4 -0.6Q-16 2.2 21 11Z', fill: 'shade', opacity: 0.75 },
    { d: 'M-12 -2.6L20 4.6', stroke: 'paper', width: 1.2, opacity: 0.4 },
    // The front hand over the other elbow, fingers showing.
    { d: circle(-20.2, -1.6, 4.6), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M-23.4 -0.6Q-22.6 2.6 -20.4 3M-21 -1Q-20 2.4 -17.8 2.6', stroke: 'outline', width: 0.9, opacity: 0.6 },
    // Creases where the arms fold.
    { d: 'M-2.6 1.4Q0 3.6 2.6 1.4', stroke: 'outline', width: 0.9, opacity: 0.5 },
  ],

  // ── the guiding spirit wave ─────────────────────────────────────────────
  /** A gold aura crackling with small blue-white lightning. Two drawings to flicker between. */
  p28SparkAuraA: aura('Gold', 'Orange', 31, zig(-28, -4, -40, -30, 5, 3, 11) + zig(24, 8, 36, -14, 5, 3, 12) + zig(-6, -32, 6, -52, 4, 3, 13), 'Cyan'),
  p28SparkAuraB: aura('Gold', 'Orange', 47, zig(-22, 12, -38, -10, 5, 3, 14) + zig(18, -24, 30, -46, 5, 3, 15) + zig(30, 14, 46, 2, 4, 3, 16), 'Cyan'),
  /** A small blue-white arc of lightning that flickers over the body. Two drawings. */
  p28ArcA: [
    { d: zig(-9, 3, 9, -3, 6, 3, 61), stroke: 'fxCyan', width: 2.4, opacity: 0.8 },
    { d: zig(-9, 3, 9, -3, 6, 3, 61), stroke: 'fxWhite', width: 0.9 },
  ],
  p28ArcB: [
    { d: zig(-8, -4, 8, 5, 5, 3, 67) + zig(0, 0, 4, -8, 3, 2, 68), stroke: 'fxCyan', width: 2.4, opacity: 0.8 },
    { d: zig(-8, -4, 8, 5, 5, 3, 67) + zig(0, 0, 4, -8, 3, 2, 68), stroke: 'fxWhite', width: 0.9 },
  ],
  /** The golden ghost of a bigger copy of itself, eyes open. Scale it up and draw it behind. */
  p28Ghost: ghost({ d: 'M-10.4 -9.5V4.5M10.4 -9.5V4.5', stroke: 'fxWhite', width: 6.4, opacity: 0.6 }),
  /** The same, eyes shut in a gentle smile, for the nod. */
  p28GhostShut: ghost({ d: 'M-15.4 -1.4Q-10.4 -7.4 -5.4 -1.4M5.4 -1.4Q10.4 -7.4 15.4 -1.4', stroke: 'fxWhite', width: 3.4, opacity: 0.9 }),
  /** A ring of light hovering over the ghost's head. */
  p28Halo: [
    { d: ellipse(0, 0, 16, 5), fill: 'softGold' },
    { d: ellipse(0, 0, 12, 3.4), stroke: 'fxGold', width: 2.6 },
    { d: ellipse(0, 0, 12, 3.4), stroke: 'fxWhite', width: 1 },
  ],
  /** The ghost's hand: a round hand made of light. */
  p28GhostHand: [
    { d: circle(0, 0, 10), fill: 'softGold' },
    { d: circle(0, 0, 6), fill: 'glowWhite', opacity: 0.8 },
    { d: circle(0, 0, 6), stroke: 'fxGold', width: 1.3 },
  ],
  /** One unit of the dark-green beam. Two drawings. */
  p28GreenBeamA: beam('Green', 'Black', 14, streams(-10, -4, 3, 9)),
  p28GreenBeamB: beam('Green', 'Black', 13.4, streams(-8, -2, 5, 11)),
  /** The head of the dark-green beam coming in from the right: it faces -x. */
  p28GreenHeadIn: head('Green', 'Black', 19, 'M-6 -18Q-14 -25 -24 -21Q-15 -19 -9 -14ZM-6 18Q-13 23 -21 20Q-14 18 -8 14Z', star(4, 4, 1.2, -90, 23, -10) + star(4, 4, 1.2, -90, 25, 8)),
  /** Blue meeting green: the ball of light where they meet. Two drawings. */
  p28ClashBGA: clash('Blue', 'Green', -90),
  p28ClashBGB: clash('Blue', 'Green', -76),
  /** Scuffs of battle on the body: smudges and scratches, no blood. */
  p28Scuffs: [
    { d: ellipse(-15, -12, 4, 2) + ellipse(16, 12, 5, 2.2), fill: 'fxBlack', opacity: 0.25 },
    { d: 'M-18 -14L-12 -10M-17 -10L-13 -13M13 9L19 14M8 -18L12 -21', stroke: 'outline', width: 0.9, opacity: 0.6 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
