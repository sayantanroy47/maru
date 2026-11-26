/**
 * The wardrobe, head slot: hats and helmets added with the outfits. The older
 * hats are in `../../shapes.ts`.
 *
 * Laid out like every hat: the origin is the body's centre (a circle of
 * radius 26 whose top is y -26), the lower edge follows the head at about
 * y -17 to -27, and the drawing goes over the face, so nothing opaque may
 * cover the eyes (x ±10.4, y -12 to 7).
 */
import { circle, O, spritePack } from '../../shape-kit';

/** A four-pointed glint of radius `r` at `cx`, `cy`. */
const glint = (cx: number, cy: number, r: number): string => {
  const k = r * 0.16;
  return (
    `M${cx} ${cy - r}Q${cx + k} ${cy - k} ${cx + r} ${cy}Q${cx + k} ${cy + k} ${cx} ${cy + r}` +
    `Q${cx - k} ${cy + k} ${cx - r} ${cy}Q${cx - k} ${cy - k} ${cx} ${cy - r}Z`
  );
};

export const WARDROBE_HEAD = spritePack({
  // head: a glass bubble over the whole head, a glint on the upper left, and a little aerial on the top right.
  spaceHelmet: [
    { d: circle(0, -3, 31), fill: 'glass', opacity: 0.22 },
    { d: circle(0, -3, 31), stroke: 'outline', width: O },
    { d: 'M-25 -11Q-23 -21 -16 -26', stroke: 'paper', width: 2, opacity: 0.85 },
    { d: glint(-12, -29, 2.4), fill: 'paper' },
    { d: 'M13 -30L15 -37', stroke: 'outline', width: 3.4 },
    { d: 'M13 -30L15 -37', stroke: 'metal', width: 1.4 },
    { d: circle(15.4, -39, 2.4), fill: 'error', stroke: 'outline', width: 1 },
  ],
  // head: a detective's deerstalker, tweed crown with ear flaps tied up on top.
  deerstalker: [
    { d: 'M-22 -17C-24 -31 -13 -38 0 -38C13 -38 24 -31 22 -17Q0 -25 -22 -17Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-8 -37Q-9.8 -30 -9.2 -23.6M8 -37Q9.8 -30 9.2 -23.6M-20 -29.4Q0 -34 20 -29.4', stroke: 'woodLight', width: 1, opacity: 0.75 },
    { d: 'M-22 -17C-23.6 -26 -19.6 -33 -12.6 -36.6Q-15.6 -29 -15 -19.8ZM22 -17C23.6 -26 19.6 -33 12.6 -36.6Q15.6 -29 15 -19.8Z', fill: 'woodLight', stroke: 'outline', width: 1.2 },
    { d: 'M-17.6 -19.6Q0 -26.4 17.6 -19.6Q13.6 -13.4 0 -13.4Q-13.6 -13.4 -17.6 -19.6Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-12 -17.4Q0 -21.6 12 -17.4', stroke: 'woodLight', width: 1, opacity: 0.75 },
    { d: 'M0 -38L-4.4 -41.6V-34.6ZM0 -38L4.4 -41.6V-34.6Z' + circle(0, -38, 1.4), fill: 'wearAccent', stroke: 'outline', width: 1.1 },
  ],
  // head: a pirate's tricorn, black with its brim turned up on three sides.
  tricorn: [
    { d: 'M-30 -26Q-22 -33 -12 -36Q-4 -40 0 -40Q4 -40 12 -36Q22 -33 30 -26Q27 -20 22 -17Q0 -37.2 -22 -17Q-27 -20 -30 -26Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-28.6 -26.6Q-22 -32.4 -12.4 -35.4Q-4 -38.8 0 -38.8Q4 -38.8 12.4 -35.4Q22 -32.4 28.6 -26.6', stroke: 'spark', width: 1.6 },
    { d: circle(0, -31, 3.2), fill: 'paper', stroke: 'outline', width: 0.8 },
    { d: circle(-1.2, -31.4, 0.7) + circle(1.2, -31.4, 0.7), fill: 'outline' },
  ],
  // head: a samurai helmet with a golden crest of two horns and an emblem.
  kabuto: [
    { d: 'M20 -16Q27 -17.5 30.4 -12Q29 -7.6 22 -6.6Q19 -10.6 20 -16ZM-20 -16Q-27 -17.5 -30.4 -12Q-29 -7.6 -22 -6.6Q-19 -10.6 -20 -16Z', fill: 'wearShade', stroke: 'outline', width: O },
    { d: 'M-23 -12C-25 -27 -13 -36 0 -36C13 -36 25 -27 23 -12Q0 -24 -23 -12Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M2 -36C12 -35.5 22.5 -27 23 -12Q16 -15 12.5 -20C13.5 -28 10 -33 2 -36Z', fill: 'wearShade' },
    { d: 'M0 -36Q-1.2 -30 -0.6 -24', stroke: 'outline', width: 1, opacity: 0.6 },
    { d: 'M-19 -22Q0 -16 19 -22L19 -19Q0 -10 -19 -19Z', fill: 'wearShade', stroke: 'outline', width: O },
    { d: 'M0.6 -33.6C9 -36 15 -43 17 -52C19 -40 14 -31 6 -28.6ZM-0.6 -33.6C-9 -36 -15 -43 -17 -52C-19 -40 -14 -31 -6 -28.6Z', fill: 'spark', stroke: 'outline', width: 1.3 },
    { d: circle(0, -38, 2.6), fill: 'spark', stroke: 'outline', width: 1.2 },
    { d: glint(-0.8, -38.6, 1.5), fill: 'paper' },
  ],
  // head: an open-faced steel helm: a visor lifted on the brow, cheek guards, and a feather plume swept back.
  knightHelm: [
    { d: 'M-3 -37C-4 -48 6 -57 21 -58C15 -54.6 13 -51 13.4 -47.4C18.6 -49.4 23.4 -48.4 26.4 -46C19 -44 13 -40 9.4 -34.4Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-0.6 -38Q2 -48 15 -54.4M3.6 -36Q9 -44 21.6 -46.4', stroke: 'wearShade', width: 1.1 },
    {
      d: 'M-27.4 -3.6C-30 -26 -17 -40 0 -40C17 -40 30 -26 27.4 -3.6Q22.4 -1.8 17.8 -4.4Q16.6 -11 17.2 -18.4Q0 -22.6 -17.2 -18.4Q-16.6 -11 -17.8 -4.4Q-22.4 -1.8 -27.4 -3.6Z',
      fill: 'metal',
      stroke: 'outline',
      width: O,
    },
    { d: 'M6 -39.4C18 -36.6 29 -26 27.4 -3.6Q22.4 -1.8 17.8 -4.4Q16.6 -11 17.2 -18.4Q13 -19.6 8 -20.4Q11 -30 6 -39.4Z', fill: 'metalShade' },
    { d: 'M0 -40V-26', stroke: 'outline', width: 1.1 },
    { d: 'M-18.6 -25.6Q0 -30.4 18.6 -25.6L17.6 -18.2Q0 -22.4 -17.6 -18.2Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-14.4 -22.4Q0 -26 14.4 -22.4', stroke: 'outline', width: 1.8 },
    { d: circle(-22.6, -8.6, 1.1) + circle(-22.4, -14.6, 1.1) + circle(22.6, -8.6, 1.1) + circle(22.4, -14.6, 1.1), fill: 'metalShade', stroke: 'outline', width: 0.8 },
  ],
  // head: a rounded steel cap with a gold rim, a short nose guard and two big curved horns.
  vikingHelm: [
    { d: 'M-18 -20C-30 -20 -36 -31 -30 -44C-28 -36 -24 -32 -18 -29Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M18 -20C30 -20 36 -31 30 -44C28 -36 24 -32 18 -29Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-22.2 -19.6Q-24.4 -24 -22.6 -28.6M22.2 -19.6Q24.4 -24 22.6 -28.6', stroke: 'woodLight', width: 1.6 },
    { d: 'M-23 -14C-25 -30 -14 -39 0 -39C14 -39 25 -30 23 -14Q0 -22 -23 -14Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M7 -38.4C16 -35 22 -27 22.6 -16.4Q14 -20 6 -20.8Q9.6 -28 7 -38.4Z', fill: 'metalShade' },
    { d: 'M0 -39V-21M-12.4 -36.6Q-15.6 -29 -15 -18.6M12.4 -36.6Q15.6 -29 15 -18.6', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-23.4 -14.6Q0 -23 23.4 -14.6L23.6 -10.4Q0 -19 -23.6 -10.4Z', fill: 'spark', stroke: 'outline', width: O },
    { d: circle(-17, -14.2, 1) + circle(-8.6, -16.4, 1) + circle(8.6, -16.4, 1) + circle(17, -14.2, 1), fill: 'fxBrown' },
    { d: 'M-3 -20.4L-3 -9Q0 -6.4 3 -9L3 -20.4Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: 'M0.8 -19V-9.4', stroke: 'metalShade', width: 1.2 },
  ],
  // head: a wide-brimmed brown hat, its brim curled up at the ends, a pinched crown and a band with a gold buckle.
  cowboyHat: [
    { d: 'M-14.6 -20L-16.4 -33.6Q-17 -40.6 -10 -41.6Q-4 -40.4 0 -39.4Q4 -40.4 10 -41.6Q17 -40.6 16.4 -33.6L14.6 -20Q0 -16 -14.6 -20Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M6 -40.4Q10 -41.4 10 -41.6Q17 -40.6 16.4 -33.6L14.6 -20Q10 -18.8 7 -19.4Q9 -30 6 -40.4Z', fill: 'fxBrown', opacity: 0.3 },
    { d: 'M0 -39Q-0.8 -34 0 -29.6M-9.6 -38.6Q-11.6 -34.6 -10.6 -30.4M9.6 -38.6Q11.6 -34.6 10.6 -30.4', stroke: 'fxBrown', width: 1.2, opacity: 0.75 },
    { d: 'M-14.6 -25.4Q0 -21.4 14.6 -25.4L14.4 -20.6Q0 -16.6 -14.4 -20.6Z', fill: 'wear', stroke: 'outline', width: 1.1 },
    { d: 'M-2.6 -25.8H2.6V-20.2H-2.6Z', fill: 'spark', stroke: 'outline', width: 0.9 },
    { d: 'M-34 -29Q-30 -20 -22 -18Q-10 -15 0 -15Q10 -15 22 -18Q30 -20 34 -29Q28 -26 24 -26Q22 -22 14 -21Q0 -19 -14 -21Q-22 -22 -24 -26Q-28 -26 -34 -29Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M-30 -21Q-22 -17 -14 -18Q0 -15 14 -18Q22 -17 30 -21Q22 -14 0 -14.2Q-22 -14 -30 -21Z', fill: 'fxBrown', opacity: 0.3 },
  ],
  // head: a white sailor's cap: a striped band round the head, a soft flat top, a gold ring emblem and two navy ribbons.
  sailorCap: [
    { d: 'M17 -19.4L24.6 -11.4L26.8 -13.4L19.4 -21.4Z', fill: 'fxBlue', stroke: 'outline', width: 1 },
    { d: 'M21.4 -20.4L28.2 -15.6L27.2 -12.2L20.6 -17.4Z', fill: 'fxBlue', stroke: 'outline', width: 1 },
    { d: 'M-20.6 -21.6Q-28.4 -25 -28 -30.4Q-27 -35.6 -14 -37.6Q0 -39.2 14 -37.6Q27 -35.6 28 -30.4Q28.4 -25 20.6 -21.6Q0 -27.8 -20.6 -21.6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-26.4 -31.6Q-14 -28.6 0 -28.8Q14 -28.6 26.4 -31.6', stroke: 'fxGrey', width: 1.1, opacity: 0.6 },
    { d: 'M8 -38.4Q27 -36 28 -30.4Q28.4 -25 20.6 -21.6Q16 -23.4 12 -24.2Q22 -28 8 -38.4Z', fill: 'fxGrey', opacity: 0.25 },
    { d: 'M-21.4 -16.4Q0 -23.4 21.4 -16.4L20.8 -21.8Q0 -28.2 -20.8 -21.8Z', fill: 'fxBlue', stroke: 'outline', width: 1.2 },
    { d: 'M-21.2 -18.4Q0 -25.4 21.2 -18.4', stroke: 'paper', width: 0.8, opacity: 0.8 },
    { d: 'M0 -34V-27.8M-2.4 -32.2H2.4M-3.2 -30Q-2.4 -27.4 0 -27.4Q2.4 -27.4 3.2 -30', stroke: 'outline', width: 3 },
    { d: 'M0 -34V-27.8M-2.4 -32.2H2.4M-3.2 -30Q-2.4 -27.4 0 -27.4Q2.4 -27.4 3.2 -30', stroke: 'spark', width: 1.4 },
    { d: circle(0, -35, 1.2), fill: 'spark', stroke: 'outline', width: 0.8 },
  ],
  // head: a soft beret flopping to the right, with a thin band, a little stalk and a shaded side.
  beret: [
    { d: 'M-22 -17C-26.6 -26 -18 -35 -3 -35.4C8 -35.8 18 -34 24.6 -29C28.2 -26.4 28 -22.4 26 -21.4Q12 -16.6 -2 -17.8Q-14 -18.6 -22 -17Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M10 -33.6C18 -33.2 22.6 -30 24.6 -29C27.6 -26.6 28.2 -23.6 26 -21.4Q15 -18.6 6 -19.8Q13 -24 10 -33.6Z', fill: 'wearShade' },
    { d: 'M-3.4 -35.4L-3 -39.4L-1 -39.4L-0.6 -35.4Z', fill: 'wear', stroke: 'outline', width: 1 },
    { d: circle(-2, -40.4, 1.6), fill: 'wearAccent', stroke: 'outline', width: 0.9 },
    { d: 'M-21.8 -17.6Q-14 -18.8 -2 -17.8Q12 -16.6 26 -21.4L25.8 -19.6Q12 -14.8 -2 -16Q-14 -16.8 -21.8 -15.6Z', fill: 'wearAccent', stroke: 'outline', width: 1 },
  ],
  // head: a black graduation cap: a cap band, a square board in perspective, a gold button and a tassel.
  mortarboard: [
    { d: 'M-20.4 -20.4C-21 -26 -14 -31 0 -31C14 -31 21 -26 20.4 -20.4Q0 -16.8 -20.4 -20.4Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-30 -30L0 -38L30 -30L0 -23Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-26 -30.4L0 -36.6L26 -30.4M-26 -30.4L0 -25.8L26 -30.4', stroke: 'fxGrey', width: 0.9, opacity: 0.85 },
    { d: circle(0, -30.6, 1.5), fill: 'spark', stroke: 'outline', width: 0.8 },
    { d: 'M1.6 -30.6Q14 -32 26.6 -30.6Q27.4 -25 27 -19.4', stroke: 'spark', width: 1.2 },
    { d: 'M24.6 -19.4H29.4L28.6 -14.2H25.4Z', fill: 'spark', stroke: 'outline', width: 0.9 },
  ],
});
