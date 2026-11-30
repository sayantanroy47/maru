/**
 * Drawings every superpower may use: a copy of the avatar itself (for clones
 * and afterimages), a shockwave ring, debris, and the pieces of the example
 * superpower in `../../superpowers/golden-transformation.ts`.
 *
 * Superpowers have colours of their own, the `fx…` paints: fixed, bright, and
 * the same whatever colour the avatar is.
 */
import { circle, ellipse, O, spritePack } from '../../shape-kit';
import type { Shape } from '../../shapes';

const FLAME =
  'M-35 27C-46 8 -40 -12 -31 -27C-31 -15 -25 -19 -23 -36C-15 -31 -12 -42 -4 -57C2 -44 9 -48 13 -33C19 -40 25 -31 25 -21C33 -28 42 -6 35 27Z';
const FLAME_CORE = 'M-25 27C-32 10 -27 -4 -20 -15C-19 -6 -14 -10 -12 -22C-6 -18 -4 -27 0 -37C4 -27 8 -30 10 -19C15 -23 19 -14 18 -8C25 -12 30 6 25 27Z';

const sprites = {
  /** The avatar itself, at its own size: scale it down for a clone, fade it for an afterimage. */
  buddy: [
    { d: circle(0, 0, 26), fill: 'shade' },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-10.4 -9.5V4.5M10.4 -9.5V4.5', stroke: 'eye', width: 8.4 },
    { d: circle(-11.8, -7.6, 1.9) + circle(9, -7.6, 1.9), fill: 'paper' },
  ],
  /** The same with its eyes shut in a smile. */
  buddyShut: [
    { d: circle(0, 0, 26), fill: 'shade' },
    { d: circle(-1.6, -1.8, 24), fill: 'body' },
    { d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z', fill: 'paper', opacity: 0.4 },
    { d: 'M-15.4 -1.4Q-10.4 -7.4 -5.4 -1.4M5.4 -1.4Q10.4 -7.4 15.4 -1.4', stroke: 'eye', width: 4 },
  ],
  /** A shockwave: let it grow and fade as a particle. */
  shockRing: [
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 3.2 },
    { d: circle(0, 0, 26), stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
  ],
  /** Light pouring off something powerful: a golden glow, white-hot at its heart. Draw it behind the body. */
  haloGold: [{ d: circle(0, 0, 50), fill: 'glowGold' }],
  /** The world going dark round a great power: a wide, soft-edged shadow to draw behind everything. Fade it in gently. */
  veilDark: [{ d: circle(0, 0, 130), fill: 'softBlack' }],
  /** The world whiting out: for the instant of a blast. */
  veilWhite: [{ d: circle(0, 0, 130), fill: 'softWhite' }],
  /** A bit of rubble, lifted off the ground by sheer power. */
  pebble: [{ d: 'M-3.2 1.6L-1.8 -2.6L2 -3L3.6 0.4L1.2 3L-2 2.8Z', fill: 'fxGrey', stroke: 'outline', width: 1.1 }],
  /** A crown of upright golden spikes. Draw it behind the body so only the tips show above its head. */
  goldSpikes: [
    {
      d: 'M-25 -8L-33 -33L-20 -25L-19 -47L-8 -31L-1 -56L8 -31L19 -46L19 -25L32 -32L25 -8Z',
      fill: 'fxGold',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-17 -22L-14 -36M-3 -30L0 -45M11 -28L15 -37', stroke: 'fxWhite', width: 1.6, opacity: 0.7 },
  ],
  /** A blaze of golden energy standing round the body. Flip it every few frames so it flickers. */
  goldAura: [
    { d: FLAME, fill: 'fxGold', opacity: 0.86 },
    { d: FLAME_CORE, fill: 'fxWhite', opacity: 0.6 },
    { d: ellipse(0, 27, 31, 3.6), fill: 'fxGold', opacity: 0.7 },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
