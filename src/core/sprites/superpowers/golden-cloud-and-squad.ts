/**
 * Sprite pack for the superpowers in ../../superpowers/golden-cloud-and-squad.ts. Every name here starts with `p09`, so
 * no two packs can pick the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 *
 * A golden flying cloud and a red staff that telescopes; a small green sprout
 * that clings and bursts, and the crater it leaves; little yellow blasts and
 * the smoke they raise; an electric rice cooker, its lid, a paper seal, a
 * puff of dark cloud and the green whirlwind that pulls it in; a crimson aura
 * with the vein, the red streak, the rock it bursts and the aches that follow;
 * armour, hair and horns for the squad, and the burst of light behind them.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, spritePack, star, tilted } from '../../shape-kit';

/** A lumpy round billow of smoke: `lumps` bulges round a circle, the same every run. */
function billow(cx: number, cy: number, r: number, lumps: number, seed: number): string {
  let d = '';
  for (let i = 0; i <= lumps; i++) {
    const a = (i / lumps) * Math.PI * 2;
    const reach = r * (0.86 + 0.14 * noise(i % lumps, seed));
    const x = r2(cx + Math.cos(a) * reach);
    const y = r2(cy + Math.sin(a) * reach * 0.86);
    if (i === 0) {
      d += `M${x} ${y}`;
    } else {
      const m = ((i - 0.5) / lumps) * Math.PI * 2;
      const bulge = r * (1.2 + 0.12 * noise(i, seed + 3));
      d += `Q${r2(cx + Math.cos(m) * bulge)} ${r2(cy + Math.sin(m) * bulge * 0.86)} ${x} ${y}`;
    }
  }
  return d + 'Z';
}

/** Three arms of a spiral wind, from near the middle out to `outer`. */
function spiral(outer: number, turn: number): string {
  let d = '';
  for (let arm = 0; arm < 3; arm++) {
    const start = (arm / 3) * Math.PI * 2 + turn;
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const a = start + t * Math.PI * 1.5;
      const r = 3.5 + (outer - 3.5) * t;
      d += `${i === 0 ? 'M' : 'L'}${r2(Math.cos(a) * r)} ${r2(Math.sin(a) * r)}`;
    }
  }
  return d;
}

// ── the golden cloud ──
const CLOUD =
  'M-20 6C-27 6 -28.5 -2 -21.5 -3.4C-22.5 -10.5 -13.5 -12.5 -9.4 -7.4C-7.4 -14.6 5.4 -14.6 7.2 -7.4C11.4 -12.6 21.6 -10.4 20.4 -3.2C27.4 -2.2 27.2 6 20 6Z';
const CLOUD_TAIL = 'M-19 5C-29 6.4 -38 3 -43 -4.4C-38.6 -1.4 -33 -0.4 -28 -2C-32 -3.4 -34 -6.6 -33 -10C-29.6 -4.6 -24.6 -3.4 -19 -3.4Z';

// ── the red staff ──
const ROD = 'M0 -1.7H10V1.7H0Z';

// ── the green sprout ──
const SPROUT_HEAD = ellipse(0, -1, 8.2, 6.8);
const SPROUT_LEAF = 'M0 -7.6C-1.2 -12.4 -5.6 -14.2 -8.6 -13.2C-6.6 -10.2 -3.4 -8.6 0 -7.6Z M0 -7.6C2 -12 6.2 -13.2 8.8 -11.6C6.6 -9.4 3.4 -8.2 0 -7.6Z';

// ── the squad's burst of light ──
/** Rays fanned over the top half and a little below the sides, from `inner` to `outer`; `shift` offsets them by part of a gap. */
function fan(rays: number, inner: number, outer: number, shift = 0): string {
  const from = -192 * (Math.PI / 180);
  const to = 12 * (Math.PI / 180);
  const step = (to - from) / (rays - 1);
  const half = step * 0.28;
  let d = '';
  for (let i = 0; i < rays - (shift > 0 ? 1 : 0); i++) {
    const a = from + (i + shift) * step;
    d +=
      `M${r2(Math.cos(a - half * 0.3) * inner)} ${r2(Math.sin(a - half * 0.3) * inner)}` +
      `L${r2(Math.cos(a - half) * outer)} ${r2(Math.sin(a - half) * outer)}` +
      `L${r2(Math.cos(a + half) * outer)} ${r2(Math.sin(a + half) * outer)}` +
      `L${r2(Math.cos(a + half * 0.3) * inner)} ${r2(Math.sin(a + half * 0.3) * inner)}Z`;
  }
  return d;
}
/** Two invisible specks that square the box of a soft fill round the origin, so it fades out evenly from the middle. */
const SPAN150 = 'M-150 -150h0.01v0.01h-0.01ZM150 150h0.01v0.01h-0.01Z';

// ── the rice cooker ──
const POT = 'M-14 0Q-18 0 -18 -4V-12Q-18 -15.4 -15 -15.6H15Q18 -15.4 18 -12V-4Q18 0 14 0Z';
const LID = 'M-17.8 0Q-17 -8.6 0 -9.4Q17 -8.6 17.8 0Z';

// ── the sealing whirlwind ──
/** The funnel's outline: a cone from its tip at the origin up to a wide mouth at y = -120. */
const FUNNEL = 'M-4 0C-7 -36 -14 -78 -50 -120C-30 -128 30 -128 50 -120C14 -78 7 -36 4 0Z';
/** Its two sides, curving in to a narrow stem and flaring out wide at the top. */
const FUNNEL_SIDES = 'M-4 0C-7 -36 -14 -78 -50 -120M4 0C7 -36 14 -78 50 -120';
/** The radius of the funnel at height `t` (0 at the tip, 1 at the top). */
const funnelR = (t: number): number => 4 + 46 * t * t;
/** The bands of wind round the funnel: the near halves (`front`) or the far halves, shifted up by `phase` of a band. */
function funnelBands(phase: number, front: boolean, every = 1): string {
  let d = '';
  for (let i = 0; i < 9; i += every) {
    const t = (i + phase) / 9;
    const y = -120 * t;
    const r = funnelR(t);
    const sag = 0.26 * r * (front ? 1 : -1);
    d += `M${r2(-r)} ${r2(y + 1.5)}Q0 ${r2(y + 2 * sag)} ${r2(r)} ${r2(y - 1.5)}`;
  }
  return d;
}
/** Wind strands curling down the funnel's sides. */
function funnelStreaks(phase: number): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5 + phase) / 6.5;
    const y = -120 * t;
    const r = funnelR(t);
    const side = i % 2 === 0 ? 1 : -1;
    d += `M${r2(side * r * 0.95)} ${r2(y)}Q${r2(side * r * 0.4)} ${r2(y + 0.4 * r)} ${r2(-side * r * 0.3)} ${r2(y + 0.3 * r)}`;
  }
  return d;
}

/** The demon puff of cloud: a billow with two little horns. */
const DARK_PUFF =
  'M-13 9C-21 9 -22 0 -15.6 -1.6C-17 -9.4 -9 -12 -5.4 -8C-5.6 -10.6 -6.6 -13 -8.6 -15C-4.6 -14.4 -2.4 -12.4 -1.6 -10.2C1.6 -12.4 4 -12.4 6 -11C6.8 -13.4 8.8 -15 12 -15.4C10.4 -13.6 9.8 -11.4 10 -9.4C14.8 -8.4 16.4 -4 15.2 -1.4C21.6 -0.4 21.6 9 14 9Z';
// ── the crimson aura ──
const RED_FLAME_A =
  'M-33 27C-45 10 -41 -8 -33 -21C-33 -11 -28 -13 -27 -29C-21 -23 -18 -37 -12 -52C-9 -40 -5 -42 -1 -63C3 -46 7 -48 11 -56C13 -43 18 -41 21 -48C22 -35 27 -31 31 -37C31 -23 37 -17 39 -10C45 4 41 18 34 27Z';
const RED_FLAME_B =
  'M-34 27C-43 12 -42 -4 -36 -16C-34 -8 -30 -10 -30 -24C-24 -18 -22 -34 -16 -45C-12 -36 -9 -40 -6 -55C-2 -44 2 -46 5 -61C9 -46 13 -46 17 -52C18 -40 23 -38 27 -42C27 -28 34 -22 37 -14C43 2 42 16 35 27Z';
const RED_CORE_A =
  'M-24 27C-31 10 -27 -4 -21 -14C-20 -6 -15 -9 -13 -23C-7 -18 -5 -28 -1 -40C3 -29 7 -31 9 -21C14 -25 19 -16 19 -9C26 -12 30 6 25 27Z';
const RED_CORE_B =
  'M-25 27C-30 12 -28 -2 -23 -11C-21 -4 -17 -6 -16 -19C-11 -14 -8 -24 -4 -34C0 -25 4 -28 6 -36C9 -26 13 -24 15 -16C20 -19 26 -8 25 0C29 10 28 18 24 27Z';

const sprites = {
  // ── the flying cloud and the staff ─────────────────────────────────────────
  /** The golden flying cloud, about two bodies wide, its curling wisp of a tail trailing to the left. */
  p09Cloud: [
    { d: ellipse(-2, -3, 38, 17), fill: 'softGold', opacity: 0.7 },
    { d: CLOUD_TAIL, fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: 'M-29 -1.6Q-34 -2 -36.4 -5.6', stroke: 'fxOrange', width: 1.4, opacity: 0.7 },
    { d: CLOUD, fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M-25.6 0.4Q-14 5 0 3Q14 5 25.6 0.6Q26.6 5.4 20 6H-20Q-26.8 5.4 -25.6 0.4Z', fill: 'fxOrange', opacity: 0.55 },
    { d: 'M-9.4 -7.4Q-8.4 -3.4 -5 -2.4M7.2 -7.4Q8 -4 11.4 -3M-21.5 -3.4Q-19.6 -0.6 -16.4 -0.4M20.4 -3.2Q18.6 -0.4 15.6 0', stroke: 'outline', width: 1, opacity: 0.42 },
    { d: 'M-18 -4.6Q-15.6 -8.6 -11.6 -7M-3.2 -9.6Q0.6 -12.6 4.6 -9.6M12.6 -7.2Q16.6 -8.8 18.4 -5', stroke: 'fxWhite', width: 2, opacity: 0.9 },
    { d: circle(-1, -11.2, 1.1) + circle(15.6, -8.8, 0.8), fill: 'fxWhite' },
  ],
  /**
   * The comet's tail it streams when it flies: about as long as the cloud is wide, running back from the origin
   * and thinning to nothing at its tip (a soft haze, a shorter bar of light inside it, a faint core). Stretched with `sx`.
   */
  p09CloudTrail: [
    { d: 'M0 -12C-16 -11 -38 -6 -60 0C-38 6 -16 11 0 12Z', fill: 'softGold', opacity: 0.75 },
    { d: 'M0 -7C-12 -6 -26 -3 -40 0C-26 3 -12 6 0 7Z', fill: 'softGold', opacity: 0.7 },
    { d: 'M0 -4.6C-9 -4 -18 -1.6 -30 0C-18 1.6 -9 4 0 4.6Z', fill: 'beamGold', opacity: 0.85 },
    { d: 'M-4 -2.6Q-14 -2 -24 -0.8M-6 2.4Q-15 1.8 -22 0.8', stroke: 'fxWhite', width: 0.9, opacity: 0.45 },
  ],
  /** A length of the red staff, ten units long from the origin to the right: stretch it with `sx`. */
  p09StaffRod: [
    { d: ROD, fill: 'fxRed' },
    { d: 'M0 0.6H10V1.7H0Z', fill: 'fxBrown', opacity: 0.45 },
    { d: 'M0 -1H10V-0.3H0Z', fill: 'fxWhite', opacity: 0.6 },
    { d: 'M0 -1.7H10M0 1.7H10', stroke: 'outline', width: 1.1 },
  ],
  /** A blur of red light along the staff as it shoots out: ten units long, stretched with `sx`. */
  p09StaffSmear: [
    { d: 'M0 -6H10V6H0Z', fill: 'softRed', opacity: 0.8 },
    { d: 'M0 -3H10V3H0Z', fill: 'beamRed' },
  ],
  /** The clang where the staff strikes rock: a star of white light. */
  p09Clang: [
    { d: circle(0, 0, 16), fill: 'glowGold' },
    { d: star(8, 15, 4), fill: 'fxWhite', stroke: 'fxGold', width: 1 },
    { d: circle(0, 0, 3.4), fill: 'fxWhite' },
  ],
  /** A tall rock spire standing far off, its foot at the origin; its top is a loose rock (`p09SpireCap`) at y = -104. */
  p09Spire: [
    { d: ellipse(0, 1, 34, 4.5), fill: 'fxBlack', opacity: 0.28 },
    { d: 'M-24 2L-19 -24L-22 -46L-15 -72L-17 -92L-6 -97L10 -96L15 -74L12 -50L17 -26L24 2Z', fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M3 -96.6L10 -96L15 -74L12 -50L17 -26L24 2L8 2L6 -26L3 -50L6 -74Z', fill: 'fxBlack', opacity: 0.26 },
    { d: 'M-21 -12L-19 -24L-22 -46L-15 -72L-17 -90', stroke: 'fxOrange', width: 2.4, opacity: 0.5 },
    { d: 'M-19 -36L-6 -34M-16 -60L-4 -58M2 -40L12 -42M-12 -16L2 -14M4 -82L12 -80', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-31 2Q-27 -4 -23 2M22 2Q27 -5 32 2', fill: 'fxGreen', stroke: 'outline', width: 1 },
  ],
  /** The loose rock on top of the spire, knocked off by the staff. */
  p09SpireCap: [
    { d: 'M-12 7L-14 -2L-7 -8L4 -9L12 -4L13 7L1 9Z', fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M4 -9L12 -4L13 7L1 9L5 0Z', fill: 'fxBlack', opacity: 0.26 },
    { d: 'M-12 2L-7 -6L2 -7', stroke: 'fxOrange', width: 2, opacity: 0.55 },
    { d: 'M-6 1L0 3M3 -4L7 -2', stroke: 'outline', width: 1, opacity: 0.5 },
  ],
  /** A strip of far ground for the wide shots, two hundred long, its top at the origin: stretch it with `sx`. */
  p09Ground: [
    { d: 'M-100 0H100V5H-100Z', fill: 'fxBrown', opacity: 0.35 },
    { d: 'M-100 0H100V1.2H-100Z', fill: 'fxBrown', opacity: 0.7 },
    { d: 'M-80 0l1.4 -3.4 1.4 3.4M-36 0l1.2 -2.8 1.2 2.8M30 0l1.4 -3.4 1.4 3.4M74 0l1.2 -2.8 1.2 2.8', fill: 'fxGreen', opacity: 0.7 },
  ],
  /** A far, faint cloud in the sky. */
  p09SkyCloud: [
    { d: 'M-24 5C-31 5 -31 -2 -25 -3C-25 -10 -15 -11 -11 -6C-8 -13 4 -13 6 -6C10 -11 20 -9 19 -2C26 -2 26 5 20 5Z', fill: 'fxWhite', opacity: 0.16, stroke: 'fxGrey', width: 1 },
  ],
  /** A gold cap for either end of the staff. */
  p09StaffCap: [
    { d: 'M-1.9 -2.5H1.9V2.5H-1.9Z', fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: 'M-0.6 -2.5V2.5', stroke: 'fxOrange', width: 0.8 },
  ],

  // ── the green sprout that clings ───────────────────────────────────────────
  /** A small green sprout creature standing, bulb-headed and wiry-limbed, glaring; its feet at y = 11. */
  p09Sprout: [
    { d: 'M-3 6L-5.4 11M3 6L5.4 11M-5 3L-11 6.4L-12.4 4M5 3L11 6.4L12.4 4', stroke: 'outline', width: 3.6 },
    { d: 'M-3 6L-5.4 11M3 6L5.4 11M-5 3L-11 6.4L-12.4 4M5 3L11 6.4L12.4 4', stroke: 'fxGreen', width: 1.8 },
    { d: ellipse(0, 5, 5.2, 4.2), fill: 'fxGreen', stroke: 'outline', width: 1.3 },
    { d: SPROUT_LEAF, fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: SPROUT_HEAD, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: 'M2 -7.4Q8.6 -5.6 8 0Q6.6 4.6 1.6 5.4Q6 1.4 2 -7.4Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-4.6 -6.4Q-2 -4 -3 -1.4M3 -7Q5 -4 3.4 -2M-7 -1Q-5.6 0.6 -6.4 2.6M0 -7.6V-4.6', stroke: 'outline', width: 0.8, opacity: 0.45 },
    { d: 'M-6.4 -4.6Q-4.4 -7.2 -1.4 -7.4', stroke: 'fxWhite', width: 1.3, opacity: 0.6 },
    { d: tilted(-3.4, -1, 2.3, 1.4, 20) + tilted(3.4, -1, 2.3, 1.4, -20), fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: circle(-3.9, -1.5, 0.6) + circle(2.9, -1.5, 0.6), fill: 'fxWhite' },
    { d: 'M-3 3.2L-1.6 2.4L0 3.4L1.6 2.4L3 3.2', stroke: 'outline', width: 1 },
  ],
  /** The same sprout, its arms and legs clamped round something, its head pressed in. */
  p09SproutCling: [
    { d: 'M-4 5L-10 9L-6 12M4 5L10 9L6 12M-6 1L-13 -1L-12 -6M6 1L13 -1L12 -6', stroke: 'outline', width: 3.6 },
    { d: 'M-4 5L-10 9L-6 12M4 5L10 9L6 12M-6 1L-13 -1L-12 -6M6 1L13 -1L12 -6', stroke: 'fxGreen', width: 1.8 },
    { d: ellipse(0, 5, 5.2, 4.2), fill: 'fxGreen', stroke: 'outline', width: 1.3 },
    { d: SPROUT_LEAF, fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: SPROUT_HEAD, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: 'M2 -7.4Q8.6 -5.6 8 0Q6.6 4.6 1.6 5.4Q6 1.4 2 -7.4Z', fill: 'fxBlack', opacity: 0.2 },
    { d: tilted(-3.4, -1, 2.3, 1.4, 20) + tilted(3.4, -1, 2.3, 1.4, -20), fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: 'M-3.4 3L3.4 3', stroke: 'outline', width: 1.2 },
  ],
  /** The sprout lying flat on its front, beaten, eyes shut, its leaf drooping. */
  p09SproutFlat: [
    { d: 'M-6 2L-13 3.4M-4 3.4L-10 6M6 2L12.6 3.6M5 3.6L10.4 6', stroke: 'outline', width: 3.4 },
    { d: 'M-6 2L-13 3.4M-4 3.4L-10 6M6 2L12.6 3.6M5 3.6L10.4 6', stroke: 'fxGreen', width: 1.6 },
    { d: 'M7 -3C11 -6 15 -5 17 -2.4C13.6 -1.8 10.4 -1.6 7 -3Z', fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: ellipse(0, 0, 9, 5.4), fill: 'fxGreen', stroke: 'outline', width: O },
    { d: 'M2 -5Q8.6 -4 8.6 0.6Q6 4.6 0 5.4Q6 1 2 -5Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-5.4 -0.6L-2 -0.6M1.6 -0.6L5 -0.6', stroke: 'outline', width: 1.1 },
  ],
  /** The beaten sprout, still flat, its red eyes snapped wide open. */
  p09SproutWake: [
    { d: 'M-6 2L-13 3.4M-4 3.4L-10 6M6 2L12.6 3.6M5 3.6L10.4 6', stroke: 'outline', width: 3.4 },
    { d: 'M-6 2L-13 3.4M-4 3.4L-10 6M6 2L12.6 3.6M5 3.6L10.4 6', stroke: 'fxGreen', width: 1.6 },
    { d: 'M7 -3C11 -6 15 -5 17 -2.4C13.6 -1.8 10.4 -1.6 7 -3Z', fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: ellipse(0, 0, 9, 5.4), fill: 'fxGreen', stroke: 'outline', width: O },
    { d: 'M2 -5Q8.6 -4 8.6 0.6Q6 4.6 0 5.4Q6 1 2 -5Z', fill: 'fxBlack', opacity: 0.2 },
    { d: ellipse(-3.6, -0.6, 3.6, 3) + ellipse(3.6, -0.6, 3.6, 3), fill: 'glowRed' },
    { d: tilted(-3.6, -0.6, 2.2, 1.3, 16) + tilted(3.6, -0.6, 2.2, 1.3, -16), fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: circle(-4, -1, 0.6) + circle(3.2, -1, 0.6), fill: 'fxWhite' },
  ],
  /** It glows white-hot before it bursts: light laid over the sprout, pulsing. */
  p09SproutGlow: [
    { d: circle(0, -1, 22), fill: 'glowGold' },
    { d: circle(0, -1, 12), fill: 'glowWhite' },
    { d: star(10, 15, 9, -90, 0, -1), fill: 'fxWhite', opacity: 0.6 },
  ],
  /** The burst: a ball of white-hot light, about a hundred across, with crisp rays. */
  p09BoomBall: [
    { d: circle(0, 0, 62), fill: 'softOrange' },
    { d: circle(0, 0, 48), fill: 'glowGold' },
    { d: star(16, 50, 30), fill: 'glowWhite', opacity: 0.8 },
    { d: circle(0, 0, 30), fill: 'glowWhite' },
    { d: circle(0, 0, 17), fill: 'fxWhite' },
    { d: 'M0 -58V-40M41 -41L30 -30M58 0H40M41 41L30 30M0 58V40M-41 41L-30 30M-58 0H-40M-41 -41L-30 -30', stroke: 'fxWhite', width: 2.2, opacity: 0.85 },
  ],
  /** A ring of dust racing out along the ground from a blast, seen from the side. Grow it as a particle. */
  p09DustRing: [
    // The halo is a stroke: two invisible specks widen its box so the stroke sits inside its gradient, not on the faded edge.
    { d: ellipse(0, -2, 30, 5) + 'M-60 -12h0.01v0.01h-0.01ZM60 8h0.01v0.01h-0.01Z', stroke: 'softGrey', width: 6 },
    { d: ellipse(0, -2, 30, 5), stroke: 'fxWhite', width: 1.6, opacity: 0.7 },
  ],
  /** The same ring of thrown-up dust, lit red by the aura round it. */
  p09RedDustRing: [
    { d: ellipse(0, -2, 30, 5) + 'M-60 -12h0.01v0.01h-0.01ZM60 8h0.01v0.01h-0.01Z', stroke: 'softRed', width: 6, opacity: 0.8 },
    { d: ellipse(0, -2, 30, 5), stroke: 'fxRed', width: 1.4, opacity: 0.6 },
  ],
  /**
   * The crater, seen from low down, its middle on the ground and all of it above the ground line: a shadow
   * spread round it, cracks running out, the far rim heaped up, and the dark hollow of the bowl inside it,
   * its far wall lit. Drawn behind the body; `p09CraterLip` is its near rim, drawn in front.
   */
  p09CraterBowl: [
    { d: ellipse(0, -9, 82, 9), fill: 'softBlack', opacity: 0.6 },
    { d: 'M-56 -1L-66 -4L-76 -2M-52 -5L-61 -11L-68 -10M56 -1L67 -4L77 -2M52 -5L60 -12L67 -11', stroke: 'outline', width: 1.3, opacity: 0.7 },
    { d: 'M-58 0C-52 -11 -40 -19 -20 -20.5Q0 -22 20 -20.5C40 -19 52 -11 58 0Z', fill: 'fxBrown', stroke: 'outline', width: O },
    { d: ellipse(0, -9.5, 42, 7.6), fill: 'fxBrown', stroke: 'outline', width: 1.4 },
    { d: ellipse(0, -8.6, 38, 6.4), fill: 'fxBlack', opacity: 0.55 },
    { d: 'M-38 -10.4Q-30 -16.4 0 -16.8Q30 -16.4 38 -10.4Q20 -13.6 0 -13.6Q-20 -13.6 -38 -10.4Z', fill: 'fxOrange', opacity: 0.4 },
    { d: ellipse(0, -7, 24, 3.2), fill: 'glowOrange', opacity: 0.4 },
    { d: 'M-50 -8Q-38 -18 -18 -19.6M16 -19.6Q38 -18 50 -8', stroke: 'fxOrange', width: 1.6, opacity: 0.6 },
    { d: circle(-47, -12, 1.6) + circle(44, -13, 1.4) + circle(-24, -19.6, 1.2), fill: 'fxGrey', stroke: 'outline', width: 0.7 },
  ],
  /** The near rim of the crater, heaped up in front of whatever lies in it, so it sinks in. All above the ground. */
  p09CraterLip: [
    { d: 'M-62 0C-54 -7 -38 -9.6 -20 -10Q0 -10.4 20 -10C38 -9.6 54 -7 62 0Z', fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M-54 -4.6Q-30 -9.4 0 -9.4Q30 -9.4 54 -4.6', stroke: 'fxOrange', width: 1.6, opacity: 0.55 },
    { d: 'M-40 -2Q-20 -4.6 0 -4.6Q20 -4.6 40 -2', stroke: 'outline', width: 1, opacity: 0.3 },
    { d: 'M2 -4L6 -6L10 -3.6M-28 -4.4L-25 -6.4L-22 -4.2M24 -5L27 -7L30 -5', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: circle(-40, -5, 1.8) + circle(38, -5.4, 1.5) + circle(-12, -2.4, 1.4), fill: 'fxGrey', stroke: 'outline', width: 0.8 },
  ],
  /** Soot smudged on it after the blast, and a curl or two of smoke off its singed top. */
  p09Soot: [
    { d: circle(-10, 8, 6.4) + circle(12, -10, 5), fill: 'softBlack', opacity: 0.75 },
    { d: circle(-6, 12, 1.4) + circle(14, -6, 1.2) + circle(-13, 4, 1), fill: 'fxBlack', opacity: 0.55 },
    { d: 'M-5 -25Q-8 -29 -5 -32Q-2 -35 -5 -38M5 -24Q8 -28 5 -31', stroke: 'fxGrey', width: 1.4, opacity: 0.85 },
  ],
  /** A thin curl of smoke rising off something scorched. Let it rise and fade as a particle. */
  p09Wisp: [
    { d: 'M0 0C-5 -6 5 -10 0 -16C-4 -21 4 -25 0 -31', stroke: 'fxGrey', width: 3.4, opacity: 0.55 },
    { d: 'M0 0C-5 -6 5 -10 0 -16C-4 -21 4 -25 0 -31', stroke: 'fxWhite', width: 1, opacity: 0.35 },
  ],

  // ── the volley ─────────────────────────────────────────────────────────────
  /** One small golden blast flying right: a white-hot ball, its streak of light trailing to the left. */
  p09Blast: [
    { d: 'M2 -5.4C-8 -4.6 -18 -2 -30 0C-18 2 -8 4.6 2 5.4Z', fill: 'beamGold' },
    { d: circle(0, 0, 9.4), fill: 'softGold' },
    { d: circle(0, 0, 6.4), fill: 'glowGold' },
    { d: circle(0.6, -0.4, 3.2), fill: 'fxWhite' },
  ],
  /** The flash at the palm as a blast leaves it. */
  p09Muzzle: [
    { d: circle(0, 0, 12), fill: 'glowGold' },
    { d: star(6, 9, 2.6), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** Where a blast lands: a burst of orange light with a hard white heart. */
  p09Pop: [
    { d: circle(0, 0, 15), fill: 'softOrange' },
    { d: star(8, 11, 4.4), fill: 'glowGold' },
    { d: star(8, 5.6, 2, -68), fill: 'fxWhite' },
  ],
  /** Dark lines of despair hanging down over a face, from the top of the head. */
  p09Gloom: [
    { d: 'M-15 -16H15V4H-15Z', fill: 'softPurple', opacity: 0.6 },
    { d: 'M-12 -15V-2M-6 -17V2M0 -18V-4M6 -17V1M12 -15V-3', stroke: 'fxPurple', width: 1.6, opacity: 0.85 },
    { d: 'M-9 -16V-7M-3 -18V-9M3 -18V-6M9 -16V-8', stroke: 'fxBlack', width: 1, opacity: 0.5 },
  ],
  /** Battle armour for the squad, sized to the body: rounded shoulder guards and a chest plate low on its front. */
  p09Armour: [
    { d: 'M18 -9Q26 -14 33 -8Q37 -3 34 3Q29 6 24 4Q20 0 18 -9ZM-18 -9Q-26 -14 -33 -8Q-37 -3 -34 3Q-29 6 -24 4Q-20 0 -18 -9Z', fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M21 -8Q27 -11 31 -7M-21 -8Q-27 -11 -31 -7', stroke: 'fxWhite', width: 1.4, opacity: 0.75 },
    { d: 'M24 2.6Q29 4.4 33.6 1M-24 2.6Q-29 4.4 -33.6 1', stroke: 'fxOrange', width: 1.4, opacity: 0.7 },
    { d: 'M-21 15Q0 20 21 15Q19 22 12 24.6Q0 27.4 -12 24.6Q-19 22 -21 15Z', fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: 'M-19 17.6Q0 22.4 19 17.6', stroke: 'fxBrown', width: 1.6, opacity: 0.8 },
    { d: 'M6 22Q12 21 16 18.6', stroke: 'fxGrey', width: 1.4, opacity: 0.7 },
  ],
  /** A crest of spiky orange hair standing straight up off the top of the head. */
  p09HairSpiky: [
    { d: 'M-17 -16L-21 -27L-12 -23L-10 -36L-3 -26L2 -39L5 -26L12 -35L12 -23L21 -27L17 -16Q0 -23 -17 -16Z', fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M5 -26L12 -35L12 -23L21 -27L17 -16Q10 -19 4 -20Z', fill: 'fxRed', opacity: 0.3 },
    { d: 'M-9 -27L-8 -31M1 -30L2 -34', stroke: 'fxWhite', width: 1.2, opacity: 0.75 },
  ],
  /** Long white hair: a cap over the top of the head and a lock hanging down each side. */
  p09HairLong: [
    { d: 'M-21 -12Q-24 -29 0 -30Q24 -29 21 -12Q20 6 27 18Q19 16 17 4Q16 -14 0 -21Q-16 -14 -17 4Q-19 16 -27 18Q-20 6 -21 -12Z', fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M8 -26Q20 -24 20 -10Q20 6 27 18Q22 17 19 10Q17 -8 6 -20Z', fill: 'fxGrey', opacity: 0.35 },
    { d: 'M-14 -24Q-6 -28 4 -27', stroke: 'fxCyan', width: 1.2, opacity: 0.5 },
  ],
  /** The captain's two dark purple horns, standing up off the top of its head. Drawn behind it. */
  p09Horns: [
    { d: 'M-15 -16Q-21 -30 -15 -42Q-11 -32 -5 -22ZM15 -16Q21 -30 15 -42Q11 -32 5 -22Z', fill: 'fxPurple', stroke: 'outline', width: O },
    { d: 'M-15 -40Q-17 -32 -14 -24M15 -40Q13 -32 15 -24', stroke: 'fxPink', width: 1.2, opacity: 0.7 },
  ],
  /**
   * The burst of light behind the held tableau: a fan of golden rays from a white heart, only upward and out
   * to the sides so none reaches below the ground, each ray fading to nothing toward its tip.
   */
  p09Burst: [
    { d: fan(13, 18, 150) + SPAN150, fill: 'softGold', opacity: 0.85 },
    { d: fan(13, 18, 96, 0.5) + SPAN150, fill: 'softGold', opacity: 0.55 },
    { d: circle(0, -2, 56), fill: 'glowWhite', opacity: 0.7 },
  ],
  /** A great churning bank of smoke, about sixty across. */
  p09SmokeA: [
    { d: circle(0, 0, 36), fill: 'softGrey', opacity: 0.6 },
    { d: billow(0, 0, 28, 9, 3), fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: billow(-6, 8, 18, 7, 11), fill: 'fxBlack', opacity: 0.16 },
    { d: billow(-8, -9, 11, 6, 5) + billow(12, -4, 8, 5, 8), fill: 'fxWhite', opacity: 0.32 },
    { d: 'M-18 -2Q-14 -7 -8 -5M4 -16Q9 -19 14 -15M10 6Q16 4 19 8', stroke: 'outline', width: 1, opacity: 0.35 },
  ],
  p09SmokeB: [
    { d: circle(0, 0, 36), fill: 'softGrey', opacity: 0.6 },
    { d: billow(0, 0, 28, 10, 17), fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: billow(5, 9, 17, 7, 23), fill: 'fxBlack', opacity: 0.16 },
    { d: billow(6, -10, 11, 6, 29) + billow(-14, -2, 7, 5, 31), fill: 'fxWhite', opacity: 0.32 },
    { d: 'M-16 4Q-11 0 -6 3M-4 -16Q2 -20 6 -16M12 -2Q18 -4 20 1', stroke: 'outline', width: 1, opacity: 0.35 },
  ],

  // ── the sealing wave and the rice cooker ───────────────────────────────────
  /** A round electric rice cooker, its base at the origin, its open top at y = -17.4: flowers on its side, a switch and a light, its cord and plug trailing on the ground. */
  p09CookerPot: [
    { d: ellipse(1, 0.6, 22, 2.6), fill: 'fxBlack', opacity: 0.25 },
    { d: 'M-17 -5Q-25 -5 -26 -1Q-27 1.4 -33 1.2', stroke: 'outline', width: 2.6 },
    { d: 'M-17 -5Q-25 -5 -26 -1Q-27 1.4 -33 1.2', stroke: 'fxGrey', width: 1.2 },
    { d: 'M-37.4 -0.6H-33V2.8H-37.4ZM-39.6 0.2H-37.4M-39.6 2H-37.4', fill: 'metal', stroke: 'outline', width: 0.9 },
    { d: 'M-13 -1H-9V1.8H-13ZM9 -1H13V1.8H9Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: 'M-17.6 -12.6Q-22.4 -12.6 -22.4 -10Q-22.4 -7.6 -17.6 -7.6M17.6 -12.6Q22.4 -12.6 22.4 -10Q22.4 -7.6 17.6 -7.6', stroke: 'outline', width: 3.4 },
    { d: 'M-17.6 -12.6Q-22.4 -12.6 -22.4 -10Q-22.4 -7.6 -17.6 -7.6M17.6 -12.6Q22.4 -12.6 22.4 -10Q22.4 -7.6 17.6 -7.6', stroke: 'metal', width: 1.6 },
    { d: POT, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M8 -15.6H15Q18 -15.4 18 -12V-4Q18 0 14 0H8Q12 -8 8 -15.6Z', fill: 'fxGrey', opacity: 0.4 },
    { d: 'M-17.4 -3.6Q0 -2.2 17.4 -3.6', stroke: 'fxGrey', width: 1.4, opacity: 0.8 },
    { d: circle(-12.4, -9.4, 1.3) + circle(-10.4, -11, 1.1) + circle(-10.2, -8.2, 1.1) + circle(12.6, -10.6, 1.1) + circle(14, -8.8, 0.9), fill: 'fxPink', opacity: 0.8 },
    { d: 'M-5.4 -10.6H5.4Q6.6 -10.6 6.6 -9.4V-6Q6.6 -4.8 5.4 -4.8H-5.4Q-6.6 -4.8 -6.6 -6V-9.4Q-6.6 -10.6 -5.4 -10.6Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: 'M-3.8 -7.6L-0.4 -8.6', stroke: 'outline', width: 1.6 },
    { d: circle(3, -7.7, 1.25), fill: 'fxRed', stroke: 'outline', width: 0.6 },
    { d: 'M-16.6 -17.4H16.6Q17.6 -17.4 17.6 -16.4V-15.2H-17.6V-16.4Q-17.6 -17.4 -16.6 -17.4Z', fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-15 -13Q-15.8 -8 -14.8 -4.4', stroke: 'fxWhite', width: 1.7, opacity: 0.85 },
  ],
  /** The cooker's open top, seen from a little above, while the lid is off. */
  p09CookerMouth: [
    { d: ellipse(0, -17.4, 16.8, 3.4), fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: ellipse(0, -17.2, 14.6, 2.5), fill: 'fxBlack', opacity: 0.85 },
  ],
  /** Its domed lid, the rim at the origin. */
  p09CookerLid: [
    { d: LID, fill: 'paper', stroke: 'outline', width: O },
    { d: 'M7 -8.6Q16 -6.6 17.8 0H9Q10 -5 7 -8.6Z', fill: 'fxGrey', opacity: 0.4 },
    { d: 'M-18.4 -1.2H18.4V1.2H-18.4Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M-3.6 -9.2Q-3.6 -12.8 0 -12.8Q3.6 -12.8 3.6 -9.2Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M-1.6 -11.6Q0 -12.2 1.4 -11.6', stroke: 'fxWhite', width: 0.9, opacity: 0.8 },
    { d: 'M-13 -3.6Q-8 -7.2 -2.4 -7.8', stroke: 'fxWhite', width: 1.5, opacity: 0.85 },
    { d: circle(9, -5.4, 0.9), fill: 'outline', opacity: 0.6 },
  ],
  /** A long paper seal with red brushmarks, slapped down across the lid and the pot; its centre at the origin. */
  p09Tag: [
    { d: 'M-3.6 -13H3.6L3.2 13H-3.4Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: 'M-3.6 -13H3.6L3.2 13H-3.4Z', fill: 'fxGold', opacity: 0.22 },
    { d: 'M-3.6 -10.6H3.6M-3.4 10.6H3.2', stroke: 'fxRed', width: 0.8 },
    { d: 'M-1.8 -8H1.8M0 -9.2V-5M-2 -3.2Q0 -4.6 2 -3.2M-1.2 -1.4V2.4M1.2 -1.4V2.4M-2 4.4H2M0 4.4V8', stroke: 'fxRed', width: 1.2 },
    { d: circle(0, 6.4, 1.8), stroke: 'fxRed', width: 0.7, opacity: 0.8 },
  ],
  /** A demon puff of dark cloud with little horns, red eyes and a jagged grin: sulking, sneering. */
  p09DarkCloud: [
    { d: circle(0, -2, 26), fill: 'softPurple', opacity: 0.8 },
    { d: DARK_PUFF, fill: 'fxPurple', stroke: 'outline', width: O },
    { d: 'M-18 5Q0 12 18 5L14 9H-13Z', fill: 'fxBlack', opacity: 0.45 },
    { d: DARK_PUFF, fill: 'fxBlack', opacity: 0.35 },
    { d: 'M-16 -0.6Q-15.6 -6.6 -9.6 -7.4M-3.4 -9.4Q1.6 -11.6 6 -9.4M10.6 -8Q15 -6.6 15 -2.4', stroke: 'fxPink', width: 1.5, opacity: 0.8 },
    { d: circle(-6, -1.6, 4.6) + circle(6, -1.6, 4.6), fill: 'glowRed' },
    { d: 'M-10 -3.6L-2.6 -0.6L-3.6 1.4L-9 0.2ZM10 -3.6L2.6 -0.6L3.6 1.4L9 0.2Z', fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: 'M-8 3.6L-5.4 6.6L-3 4.4L-0.4 7L2.2 4.4L4.8 6.6L7.4 3.6Q0 6 -8 3.6Z', fill: 'fxWhite', stroke: 'outline', width: 0.8 },
  ],
  /** The same puff caught in the wind: eyes popping, mouth a howl. */
  p09DarkCloudPanic: [
    { d: circle(0, -2, 26), fill: 'softPurple', opacity: 0.8 },
    { d: DARK_PUFF, fill: 'fxPurple', stroke: 'outline', width: O },
    { d: 'M-18 5Q0 12 18 5L14 9H-13Z', fill: 'fxBlack', opacity: 0.45 },
    { d: DARK_PUFF, fill: 'fxBlack', opacity: 0.35 },
    { d: 'M-16 -0.6Q-15.6 -6.6 -9.6 -7.4M-3.4 -9.4Q1.6 -11.6 6 -9.4M10.6 -8Q15 -6.6 15 -2.4', stroke: 'fxPink', width: 1.5, opacity: 0.8 },
    { d: circle(-6, -2.4, 3.6) + circle(6, -2.4, 3.6), fill: 'fxWhite', stroke: 'outline', width: 0.9 },
    { d: circle(-5.4, -2, 1.1) + circle(5.4, -2, 1.1), fill: 'fxRed' },
    { d: ellipse(0, 5, 3, 3.4), fill: 'fxBlack', stroke: 'outline', width: 0.9 },
    { d: 'M15 -9Q17 -12 16.4 -14Q19 -11.6 17.4 -8.6Z', fill: 'fxCyan', opacity: 0.85 },
  ],
  /** The back of the green whirlwind: its haze and the far halves of its bands. Tip at the origin, mouth at y = -120. */
  p09FunnelBack: [
    { d: FUNNEL, fill: 'softGreen', opacity: 0.9 },
    { d: FUNNEL, fill: 'fxGreen', opacity: 0.16 },
    { d: funnelBands(0.25, false), stroke: 'fxGreen', width: 2, opacity: 0.45 },
    { d: ellipse(0, -120, 50, 9), fill: 'softGreen', opacity: 0.8 },
  ],
  /** The near side of the whirlwind: its bands sweeping round, white streaks, its sides. Two drawings to flick between. */
  p09FunnelA: [
    { d: FUNNEL_SIDES, stroke: 'fxGreen', width: 1.8, opacity: 0.85 },
    { d: funnelBands(0, true), stroke: 'fxGreen', width: 3.6, opacity: 0.85 },
    { d: funnelBands(0, true, 2), stroke: 'fxWhite', width: 1.1, opacity: 0.75 },
    { d: funnelStreaks(0), stroke: 'fxWhite', width: 1, opacity: 0.6 },
    { d: ellipse(0, -120, 50, 9), stroke: 'fxGreen', width: 2.6 },
    { d: 'M-46 -117Q-20 -108 14 -112', stroke: 'fxWhite', width: 1.1, opacity: 0.8 },
  ],
  p09FunnelB: [
    { d: FUNNEL_SIDES, stroke: 'fxGreen', width: 1.8, opacity: 0.85 },
    { d: funnelBands(0.5, true), stroke: 'fxGreen', width: 3.6, opacity: 0.85 },
    { d: funnelBands(0.5, true, 2), stroke: 'fxWhite', width: 1.1, opacity: 0.75 },
    { d: funnelStreaks(0.5), stroke: 'fxWhite', width: 1, opacity: 0.6 },
    { d: ellipse(0, -120, 50, 9), stroke: 'fxGreen', width: 2.6 },
    { d: 'M-14 -112Q20 -108 46 -117', stroke: 'fxWhite', width: 1.1, opacity: 0.8 },
  ],
  /** The sky tinted green round the whirlwind while it roars: a soft wash, raised so it stays above the ground. */
  p09GreenVeil: [{ d: ellipse(0, -30, 150, 90), fill: 'softGreen', opacity: 0.6 }],
  /** A pool of green light on the ground under the whirlwind. */
  p09GreenPool: [{ d: ellipse(0, 0, 60, 9), fill: 'softGreen' }],
  /** The green whirlwind round the cloud as it is caught: three arms round an open middle. Spin it. */
  p09Swirl: [
    { d: circle(0, 0, 30), fill: 'softGreen', opacity: 0.6 },
    { d: spiral(28, 0), stroke: 'fxGreen', width: 4 },
    { d: spiral(26, 0.25), stroke: 'fxWhite', width: 1.1, opacity: 0.8 },
  ],
  /** The wave pouring from the palms: a twisted band of green light ten units long to the right, stretched with `sx`. */
  p09WaveA: [
    { d: 'M0 -10H10V10H0Z', fill: 'softGreen', opacity: 0.85 },
    { d: 'M0 -5C2.5 -7.6 7.5 -2.6 10 -5V5C7.5 2.6 2.5 7.6 0 5Z', fill: 'beamGreen' },
    { d: 'M0 -4.4C3 -1 7 -7.6 10 -4.4M0 4.4C3 1 7 7.6 10 4.4', stroke: 'fxGreen', width: 1.4 },
    { d: 'M0 -1C3 -3 7 2 10 0', stroke: 'fxWhite', width: 0.9, opacity: 0.85 },
  ],
  p09WaveB: [
    { d: 'M0 -10H10V10H0Z', fill: 'softGreen', opacity: 0.85 },
    { d: 'M0 -5C2.5 -2.6 7.5 -7.6 10 -5V5C7.5 7.6 2.5 2.6 0 5Z', fill: 'beamGreen' },
    { d: 'M0 -4.4C3 -7.6 7 -1 10 -4.4M0 4.4C3 7.6 7 1 10 4.4', stroke: 'fxGreen', width: 1.4 },
    { d: 'M0 1C3 3 7 -2 10 0', stroke: 'fxWhite', width: 0.9, opacity: 0.85 },
  ],
  /** Green light flaring at the palms where the wave leaves them. */
  p09PalmGlow: [
    { d: circle(0, 0, 13), fill: 'glowGreen' },
    { d: star(6, 9, 2.6), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A curl of green wind, flung round the whirlwind. */
  p09WindCurl: [
    { d: 'M-9 2Q-4 -6 6 -4Q10 -3 9 1Q4 -2 -1 -1Q-6 0 -9 2Z', fill: 'fxGreen', stroke: 'outline', width: 0.9 },
    { d: 'M-5 -0.6Q0 -3 5 -2.4', stroke: 'fxWhite', width: 0.9, opacity: 0.8 },
  ],
  // ── the crimson aura ───────────────────────────────────────────────────────
  /** A roaring crimson aura standing round the body: a haze, the flames, a white-hot heart, licks of white. Two drawings to flick between. */
  p09RedAuraA: [
    { d: ellipse(0, -12, 58, 64), fill: 'softRed', opacity: 0.75 },
    { d: RED_FLAME_A, fill: 'fxRed', opacity: 0.5 },
    { d: RED_FLAME_A, stroke: 'fxRed', width: 2.2 },
    { d: RED_CORE_A, fill: 'glowRed', opacity: 0.9 },
    { d: 'M-28 14C-33 0 -28 -12 -22 -20M28 12C33 -2 30 -12 24 -22M-14 -24C-11 -32 -8 -38 -2 -46M10 -26C13 -34 12 -40 9 -46', stroke: 'fxWhite', width: 1.4, opacity: 0.6 },
    { d: 'M-12 -52L-10 -56L-8 -52L-10 -48ZM16 -46L18 -50L20 -46L18 -42ZM-34 -14L-32 -18L-30 -14L-32 -10Z', fill: 'fxWhite', opacity: 0.85 },
    { d: ellipse(0, 27, 38, 4.4), fill: 'glowRed' },
  ],
  p09RedAuraB: [
    { d: ellipse(0, -10, 56, 66), fill: 'softRed', opacity: 0.75 },
    { d: RED_FLAME_B, fill: 'fxRed', opacity: 0.5 },
    { d: RED_FLAME_B, stroke: 'fxRed', width: 2.2 },
    { d: RED_CORE_B, fill: 'glowRed', opacity: 0.9 },
    { d: 'M-30 12C-34 -2 -30 -12 -25 -18M30 14C34 0 31 -10 26 -20M-10 -28C-8 -36 -4 -42 0 -50M14 -24C16 -32 16 -38 13 -44', stroke: 'fxWhite', width: 1.4, opacity: 0.6 },
    { d: 'M-6 -58L-4 -62L-2 -58L-4 -54ZM22 -40L24 -44L26 -40L24 -36ZM-30 -22L-28 -26L-26 -22L-28 -18Z', fill: 'fxWhite', opacity: 0.85 },
    { d: ellipse(0, 27, 38, 4.4), fill: 'glowRed' },
  ],
  /** The heat before the aura catches: a low red shimmer round the body. */
  p09RedHeat: [
    { d: ellipse(0, -2, 40, 40), fill: 'softRed' },
    { d: 'M-30 10Q-34 -4 -28 -16M30 10Q34 -4 28 -16M-14 -30Q-10 -38 -6 -40M14 -30Q10 -38 6 -40', stroke: 'fxRed', width: 1.6, opacity: 0.6 },
  ],
  /** The sky reddening round it at its greatest power: a soft crimson wash, raised so it stays above the ground. */
  p09RedVeil: [{ d: ellipse(0, -30, 150, 76), fill: 'softRed', opacity: 0.55 }],
  /** Red light spilled on the ground round its feet. */
  p09RedPool: [{ d: ellipse(0, 0, 64, 9), fill: 'softRed' }],
  /** A throbbing vein on its brow: four curved strokes. */
  p09Vein: [
    { d: 'M-4.6 -1.2Q-1.6 -1.2 -1.2 -4.6M1.2 -4.6Q1.6 -1.2 4.6 -1.2M4.6 1.2Q1.6 1.2 1.2 4.6M-1.2 4.6Q-1.6 1.2 -4.6 1.2', stroke: 'outline', width: 3.2 },
    { d: 'M-4.6 -1.2Q-1.6 -1.2 -1.2 -4.6M1.2 -4.6Q1.6 -1.2 4.6 -1.2M4.6 1.2Q1.6 1.2 1.2 4.6M-1.2 4.6Q-1.6 1.2 -4.6 1.2', stroke: 'fxRed', width: 1.8 },
  ],
  /** The red streak it leaves as it dashes: a bar of crimson light ten units long from the origin back to -x, stretched with `sx`. */
  p09RedStreak: [
    { d: 'M0 -26H-10V26H0Z', fill: 'softRed', opacity: 0.8 },
    { d: 'M0 -14H-10V14H0Z', fill: 'beamRed' },
    { d: 'M0 -20H-10V-18.6H0ZM0 18.6H-10V20H0Z', fill: 'fxRed', opacity: 0.7 },
  ],
  /** An afterimage of it in red, left behind by the dash. */
  p09RedGhost: [
    { d: circle(0, 0, 30), fill: 'softRed', opacity: 0.8 },
    { d: circle(0, 0, 25), fill: 'fxRed', opacity: 0.35 },
    { d: circle(0, 0, 25), stroke: 'fxRed', width: 2 },
  ],
  /** The instant the fist lands: a crimson flare with a hard white star. */
  p09RedImpact: [
    { d: circle(0, 0, 34), fill: 'glowRed' },
    { d: star(10, 36, 6), fill: 'fxWhite', stroke: 'fxRed', width: 1.2 },
    { d: circle(0, 0, 8), fill: 'fxWhite' },
  ],
  /** Cracks lit red from inside, running across the rock from the struck point on its left side. On the rock's own frame. */
  p09RockCracks: [
    { d: 'M-17 2L-10 -2L-6 -10L-1 -12L4 -20M-10 -2L-2 2L6 0L12 -6L17 -8M-2 2L2 9L10 12L16 15M-6 -10L-12 -16', stroke: 'outline', width: 2.2 },
    { d: 'M-17 2L-10 -2L-6 -10L-1 -12L4 -20M-10 -2L-2 2L6 0L12 -6L17 -8M-2 2L2 9L10 12L16 15M-6 -10L-12 -16', stroke: 'fxRed', width: 1 },
    { d: circle(-15, 1.6, 5), fill: 'glowRed' },
  ],
  /** What is left of the rock: a broken stump, its jagged top glowing hot. Same frame as the whole rock. */
  p09RockStump: [
    { d: 'M-17 0L-12 -6L-7 -2L-2 -9L3 -3L8 -7L12 -1L17.6 -5C19 6 19 12 16 16.4L-16 16.4C-19 12 -19 6 -17 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M17.6 -5C19 6 19 12 16 16.4L9 16.4C13 10 14 2 12 -1Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-17 0L-12 -6L-7 -2L-2 -9L3 -3L8 -7L12 -1L17.6 -5', stroke: 'fxRed', width: 1.4, opacity: 0.8 },
    { d: ellipse(0, -3, 16, 6), fill: 'softRed', opacity: 0.7 },
    { d: 'M-12 9L-8 7M6 6L10 9L9 13M-6 2L-3 6', stroke: 'outline', width: 1.1, opacity: 0.55 },
  ],
  /** A zigzag of pain where it aches. */
  p09Ache: [
    { d: 'M-4.6 -5L-1.2 -1.6L-3.6 0.8L0.8 4.6M2.2 -6L4.8 -2.6L2.4 -0.4L5.6 3', stroke: 'fxWhite', width: 3.2, opacity: 0.8 },
    { d: 'M-4.6 -5L-1.2 -1.6L-3.6 0.8L0.8 4.6M2.2 -6L4.8 -2.6L2.4 -0.4L5.6 3', stroke: 'fxRed', width: 1.6 },
  ],
  /** Speed lines streaming back from a punch, the fist at the origin. */
  p09PunchLines: [
    { d: 'M-7 -6H-32M-5 0H-44M-7 6H-30M-12 -11H-26M-12 11H-28', stroke: 'outline', width: 3, opacity: 0.45 },
    { d: 'M-7 -6H-32M-5 0H-44M-7 6H-30M-12 -11H-26M-12 11H-28', stroke: 'fxWhite', width: 1.5 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
