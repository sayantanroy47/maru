/**
 * The wardrobe, back slot: things carried on its back.
 *
 * The origin is the body's centre (a circle of radius 26). These are drawn
 * behind the body, so only what reaches past the circle shows; nothing goes
 * below y 26, the ground it stands on.
 */
import { circle, O, spritePack } from '../../shape-kit';

export const WARDROBE_BACK = spritePack({
  // back: a staff slung behind it, its crystal showing over one shoulder.
  staff: [
    { d: 'M-17 8L-37 -43', stroke: 'outline', width: 5.4 },
    { d: 'M-17 8L-37 -43', stroke: 'wood', width: 2.8 },
    { d: 'M-41.4 -42.6Q-45.4 -47.6 -42.6 -52.4M-34.2 -45.4Q-31.6 -49.6 -34.6 -53.4', stroke: 'outline', width: 3.6 },
    { d: 'M-41.4 -42.6Q-45.4 -47.6 -42.6 -52.4M-34.2 -45.4Q-31.6 -49.6 -34.6 -53.4', stroke: 'wood', width: 1.6 },
    { d: 'M-38.8 -57L-34 -50L-38.2 -43.4L-43.2 -50.4Z', fill: 'drop', stroke: 'outline', width: 1.3 },
    { d: 'M-38.8 -57L-38.4 -50.2L-38.2 -43.4M-43.2 -50.4L-38.4 -50.2', stroke: 'paper', width: 0.8, opacity: 0.7 },
  ],
  // back: two metal tanks rising over the shoulders, with a band on each and two nozzles at the lower sides.
  jetpack: [
    { d: 'M-33 -22Q-33 -34 -27 -34Q-21 -34 -21 -22V16Q-21 20 -25 20H-29Q-33 20 -33 16Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M21 -22Q21 -34 27 -34Q33 -34 33 -22V16Q33 20 29 20H25Q21 20 21 16Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-33 -18H-21M-33 -6H-21M21 -18H33M21 -6H33', stroke: 'metalShade', width: 2 },
    { d: 'M-29 12L-33 20L-30 22L-26 14Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M29 12L33 20L30 22L26 14Z', fill: 'metalShade', stroke: 'outline', width: O },
  ],
  // back: a sheathed katana slung diagonally, lower left to upper right.
  katana: [
    { d: 'M-32.2 22.9L26.7 -31.7L23.2 -35.5L-35.8 19.1Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-25.1 14.5L19.1 -26.4', stroke: 'paper', width: 0.9, opacity: 0.45 },
    { d: 'M-32.2 22.9L-28.2 19.2L-31.8 15.4L-35.8 19.1Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: 'M25 -33.6L33 -41', stroke: 'outline', width: 5.2 },
    { d: 'M25 -33.6L33 -41', stroke: 'wear', width: 2.8 },
    { d: 'M27.8 -37.3L28.9 -36.2L27.8 -35.1L26.7 -36.2ZM30.8 -40L31.9 -38.9L30.8 -37.8L29.7 -38.9Z', fill: 'wearAccent' },
    { d: circle(25, -33.6, 4.4), fill: 'spark', stroke: 'outline', width: O },
    { d: circle(33, -41, 2.4), fill: 'metal', stroke: 'outline', width: 1.1 },
  ],
  // back: a school backpack behind the body, its top above the head, a loop handle, and two side pockets.
  backpack: [
    { d: 'M-19 24V-22Q-19 -37 0 -37Q19 -37 19 -22V24Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M7 -36.4Q16 -34 19 -22V-16Q14 -30 7 -36.4Z', fill: 'wearShade' },
    { d: 'M-6 -36.4Q-6 -44 0 -44Q6 -44 6 -36.4', stroke: 'outline', width: 3.6 },
    { d: 'M-6 -36.4Q-6 -44 0 -44Q6 -44 6 -36.4', stroke: 'wearShade', width: 1.6 },
    {
      d: 'M-19 -2Q-30 -6 -32 2Q-34 12 -28 16Q-22 18 -19 14Z' + 'M19 -2Q30 -6 32 2Q34 12 28 16Q22 18 19 14Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
  ],
  // back: a pair of feathered wings, scalloped along their lower edges.
  wings: [
    {
      d: 'M6 -6C14 -24 30 -32 42 -30Q46 -26 44 -22A7 7 0 0 1 43 -10A7 7 0 0 1 38 -1A7 7 0 0 1 30 4Z M-6 -6C-14 -24 -30 -32 -42 -30Q-46 -26 -44 -22A7 7 0 0 0 -43 -10A7 7 0 0 0 -38 -1A7 7 0 0 0 -30 4Z',
      fill: 'paper',
      stroke: 'outline',
      width: O,
    },
    { d: 'M6 -6C12 -13 20 -15 26 -13L30 4L26 2.6ZM-6 -6C-12 -13 -20 -15 -26 -13L-30 4L-26 2.6Z', fill: 'drop', opacity: 0.5 },
    { d: 'M42 -22Q36 -16 34 -8M38 -16Q32 -9 31 -1M-42 -22Q-36 -16 -34 -8M-38 -16Q-32 -9 -31 -1', stroke: 'outline', width: 1, opacity: 0.5 },
  ],
});
