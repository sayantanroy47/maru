/**
 * The wardrobe, head slot: hats and helmets added with the outfits. The older
 * hats are in `../../shapes.ts`.
 *
 * Laid out like every hat: the origin is the body's centre (a circle of
 * radius 26 whose top is y -26), the lower edge follows the head at about
 * y -17 to -27, and the drawing goes over the face, so nothing opaque may
 * cover the eyes (x ±10.4, y -12 to 7).
 */
import { circle, O, r2, spritePack } from '../../shape-kit';

/** A four-pointed glint of radius `r` at `cx`, `cy`. */
const glint = (cx: number, cy: number, r: number): string => {
  const k = r * 0.16;
  return (
    `M${cx} ${cy - r}Q${cx + k} ${cy - k} ${cx + r} ${cy}Q${cx + k} ${cy + k} ${cx} ${cy + r}` +
    `Q${cx - k} ${cy + k} ${cx - r} ${cy}Q${cx - k} ${cy - k} ${cx} ${cy - r}Z`
  );
};

/** The fox mask's turn: 20 degrees, clockwise on screen, set at (15, -25). */
const FOX_TURN = (20 * Math.PI) / 180;

/**
 * Turns path data written in the mask's own upright frame (centred on the
 * origin; only M, L, Q and Z with coordinate pairs) onto the head.
 */
const onMask = (d: string): string => {
  const c = Math.cos(FOX_TURN);
  const s = Math.sin(FOX_TURN);
  let index = 0;
  let px = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (token) => {
    const value = Number(token);
    if (index++ % 2 === 0) {
      px = value;
      return '';
    }
    return `${r2(15 + px * c - value * s)} ${r2(-25 + px * s + value * c)}`;
  });
};

/**
 * A pointed leaf of length `len` and half-width `w`, centred on (`cx`, `cy`) and
 * pointing along `deg` degrees (0 is right, y grows down).
 */
const leafAt = (cx: number, cy: number, deg: number, len: number, w: number): string => {
  const a = (deg * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const sx = cx - (ux * len) / 2;
  const sy = cy - (uy * len) / 2;
  const p = (t: number, s: number): string => `${r2(sx + ux * t - uy * s)} ${r2(sy + uy * t + ux * s)}`;
  return `M${p(0, 0)} Q${p(len / 2, w)} ${p(len, 0)} Q${p(len / 2, -w)} ${p(0, 0)}Z`;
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
  // head: a tall crest of hair down the middle of the head, fanning into five sharp
  // spikes, shaded on its right with two light strands on its left.
  mohawk: [
    {
      d: 'M-7 -19.4Q-10.4 -27 -16.4 -38.6Q-10.6 -36 -7.6 -32.4Q-9.6 -42 -9 -51.6Q-4.6 -45 -2.8 -38Q-1.8 -48 0.6 -58Q3 -48 3.4 -38Q5.6 -45 10 -51.6Q10 -42 7.8 -32.4Q11 -36 16.8 -38.6Q10.6 -27 7 -19.4Q0 -15.4 -7 -19.4Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    {
      d: 'M0.6 -58Q3 -48 3.4 -38Q5.6 -45 10 -51.6Q10 -42 7.8 -32.4Q11 -36 16.8 -38.6Q10.6 -27 7 -19.4Q3.4 -17.6 1.6 -19.6Q4.4 -36 0.6 -58Z',
      fill: 'wearShade',
    },
    { d: 'M-4.6 -23Q-6 -30 -7 -38M-1 -24Q-1 -34 -0.4 -47', stroke: 'fxWhite', width: 1, opacity: 0.45 },
    { d: 'M-7 -19.4Q0 -15.4 7 -19.4', stroke: 'outline', width: O },
  ],
  // head: a spiralled ivory horn rising from the top, its spiral bands in gold and shaded
  // on the right, with three pastel locks of mane (pink, purple, blue) at its base.
  unicornHorn: [
    { d: 'M-2 -23.4Q-11 -25 -15.6 -18.6Q-11 -18.8 -8.4 -16.2Q-6 -19.8 -2 -20.4Z', fill: 'love', stroke: 'outline', width: 1.1 },
    { d: 'M2 -23.4Q11 -25 15.6 -18.6Q11 -18.8 8.4 -16.2Q6 -19.8 2 -20.4Z', fill: 'drop', stroke: 'outline', width: 1.1 },
    { d: 'M-3 -23.6Q-8 -28 -13.4 -26.4Q-9.6 -24.4 -8.4 -20.8Q-5.4 -22 -3 -21Z', fill: 'fxPurple', stroke: 'outline', width: 1.1 },
    {
      d: 'M-5.6 -19.6Q-5.4 -32 -3.4 -42Q-1.6 -48 0 -52Q1.6 -48 3.4 -42Q5.4 -32 5.6 -19.6Q0 -15.6 -5.6 -19.6Z',
      fill: 'paper',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-5.2 -28Q0 -29 5.4 -33.6M-4.2 -35.6Q0 -36.4 4.2 -40.4M-3 -42.8Q0 -43.4 2.8 -46.4', stroke: 'outline', width: 3 },
    { d: 'M-5.2 -28Q0 -29 5.4 -33.6M-4.2 -35.6Q0 -36.4 4.2 -40.4M-3 -42.8Q0 -43.4 2.8 -46.4', stroke: 'spark', width: 1.6 },
    { d: 'M2.6 -21Q4.4 -32 2 -44', stroke: 'fxGrey', width: 1.4, opacity: 0.35 },
  ],
  // head: a brown leather flying cap hugging the head, ear flaps down the sides, and goggles pushed up on the forehead.
  aviatorCap: [
    {
      d: 'M-22.4 -15.6C-24.6 -27 -15 -34.2 0 -34.2C15 -34.2 24.6 -27 22.4 -15.6Q0 -21 -22.4 -15.6Z',
      fill: 'wood',
      stroke: 'outline',
      width: O,
    },
    { d: 'M9 -33.2C17 -31.6 22.6 -25.6 22.4 -15.6Q14 -18.4 8.4 -19.4Q11.4 -26 9 -33.2Z', fill: 'fxBrown', opacity: 0.35 },
    {
      d: 'M-21.6 -17.4Q-25.8 -13 -25.2 -6.4Q-24.8 -3.2 -21.4 -3.4Q-18.8 -4 -16.8 -6.6Q-17.6 -12.8 -15.8 -18.4ZM21.6 -17.4Q25.8 -13 25.2 -6.4Q24.8 -3.2 21.4 -3.4Q18.8 -4 16.8 -6.6Q17.6 -12.8 15.8 -18.4Z',
      fill: 'wood',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-22.4 -23.2Q0 -28.2 22.4 -23.2', stroke: 'fxBlack', width: 2 },
    { d: circle(-8, -24, 5.2) + circle(8, -24, 5.2), fill: 'glass', stroke: 'metal', width: 2 },
    { d: 'M-10.6 -26.6Q-9.4 -28.4 -7.2 -28.6M7.2 -28.6Q9.4 -28.4 10.6 -26.6', stroke: 'paper', width: 1 },
    { d: 'M-2.8 -25Q0 -26.6 2.8 -25', stroke: 'metal', width: 1.8 },
  ],
  // head: big golden hair standing up in sharp flame-like spikes that fan out and up,
  // shaded on the right, with two short locks over the forehead between the eyes.
  // Gold is `spark`, so on the sun palette (a gold body) the hair turns white and
  // still stands apart from the head.
  spikyHair: [
    {
      d:
        'M-22.6 -12Q-27 -18 -35.4 -24Q-28.6 -25.4 -25 -28.6Q-31 -36 -32.6 -46Q-25 -41 -19.6 -38.6Q-21 -50 -16.6 -61Q-11.6 -50 -7 -44.6Q-5 -56 1.4 -66Q4.4 -55 5.4 -44.6Q11 -51 18 -60Q19.4 -48 17.6 -39Q24 -42 32.6 -45Q30 -35 25 -28.8Q29.6 -26 35.6 -24.4Q28 -18.6 22.6 -12' +
        'Q20 -19 14.6 -21.6Q9 -23 6 -22L3.8 -16L1.4 -21.8L-1.8 -13.6L-5 -21.6Q-18 -20.6 -22.6 -12Z',
      fill: 'spark',
      stroke: 'outline',
      width: O,
    },
    {
      d: 'M1.4 -66Q4.4 -55 5.4 -44.6Q11 -51 18 -60Q19.4 -48 17.6 -39Q24 -42 32.6 -45Q30 -35 25 -28.8Q29.6 -26 35.6 -24.4Q28 -18.6 22.6 -12Q20 -19 14.6 -21.6L5.4 -30L3.4 -50Z',
      fill: 'fxOrange',
      opacity: 0.4,
    },
    { d: 'M-12 -27Q-15 -36 -16 -52M-3.4 -29Q-2 -42 0.4 -56M-21.6 -24Q-25 -30 -28.6 -40', stroke: 'fxWhite', width: 1.3, opacity: 0.6 },
    { d: 'M-22.6 -12Q-27 -18 -35.4 -24Q-28.6 -25.4 -25 -28.6Q-31 -36 -32.6 -46Q-25 -41 -19.6 -38.6Q-21 -50 -16.6 -61Q-11.6 -50 -7 -44.6Q-5 -56 1.4 -66Q4.4 -55 5.4 -44.6Q11 -51 18 -60Q19.4 -48 17.6 -39Q24 -42 32.6 -45Q30 -35 25 -28.8Q29.6 -26 35.6 -24.4Q28 -18.6 22.6 -12', stroke: 'outline', width: O },
  ],
  // head: a broad navy cloth band curving round the forehead, a big metal plate at the
  // front with an engraved border and a rivet at each corner, and a knot with two tails at the right.
  plateHeadband: [
    { d: 'M23.4 -13.4Q30 -11.6 34.6 -4.6Q31 -3.6 28.4 -6.2Q26.6 -9 22.6 -9.4Z', fill: 'fxBlue', stroke: 'outline', width: 1.1 },
    { d: 'M23.4 -12.4Q29.4 -7.6 31 1.4Q27.4 1 25.8 -2.2Q24.6 -6 21.8 -8Z', fill: 'fxBlue', stroke: 'outline', width: 1.1 },
    { d: 'M23.4 -13.4Q30 -11.6 34.6 -4.6Q31 -3.6 28.4 -6.2Q26.6 -9 22.6 -9.4ZM23.4 -12.4Q29.4 -7.6 31 1.4Q27.4 1 25.8 -2.2Q24.6 -6 21.8 -8Z', fill: 'fxBlack', opacity: 0.45 },
    { d: 'M-26.2 -15.4Q0 -32 26.2 -15.4L25.6 -8.6Q0 -24 -25.6 -8.6Z', fill: 'fxBlue', stroke: 'outline', width: O },
    { d: 'M-26.2 -15.4Q0 -32 26.2 -15.4L25.6 -8.6Q0 -24 -25.6 -8.6Z', fill: 'fxBlack', opacity: 0.45 },
    { d: circle(23.6, -11.2, 2.4), fill: 'fxBlue', stroke: 'outline', width: 1.1 },
    { d: 'M-9.4 -25.6Q0 -27.4 9.4 -25.6L9.4 -15.4Q0 -17.2 -9.4 -15.4Z', fill: 'metal', stroke: 'outline', width: 1.4 },
    { d: 'M2 -26.4Q8.6 -25.8 9.4 -25.6L9.4 -15.4Q6 -16.2 2.6 -16.4Q5 -21 2 -26.4Z', fill: 'metalShade', opacity: 0.6 },
    { d: 'M-6.6 -23.2Q0 -24.4 6.6 -23.2V-17.8Q0 -19 -6.6 -17.8Z', stroke: 'metalShade', width: 1 },
    { d: 'M-7.4 -24.4Q-4 -25.4 -1.6 -25.4', stroke: 'fxWhite', width: 1, opacity: 0.8 },
    { d: circle(-7.8, -24.2, 0.8) + circle(7.8, -24.2, 0.8) + circle(-7.8, -16.8, 0.8) + circle(7.8, -16.8, 0.8), fill: 'metalShade', stroke: 'outline', width: 0.5 },
  ],
  // head: a wide, low straw hat with a pointed crown, straw ridges, a shadow under the brim,
  // four paper strips with red marks hanging from it and a small bell at the tip.
  conicalHat: [
    {
      d: 'M-36 -17Q-22 -20 -13 -22Q-8 -28 -2 -38.6Q0 -41.4 2 -38.6Q8 -28 13 -22Q22 -20 36 -17Q0 -11 -36 -17Z',
      fill: 'woodLight',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-9 -23L-2.6 -35.4M9 -23L2.6 -35.4M0 -23.6L0 -38M-30 -18.6Q0 -13.8 30 -18.6', stroke: 'wood', width: 1.1, opacity: 0.9 },
    { d: 'M-34 -16.6Q0 -10.2 34 -16.6Q0 -12.4 -34 -16.6Z', fill: 'fxBrown', opacity: 0.45 },
    {
      d: 'M-32.6 -16.4L-30 -16L-30.4 -4.6L-32.8 -5ZM-24.6 -15.2L-22 -14.8L-22.2 -1.8L-24.6 -2.2ZM24.6 -15.2L22 -14.8L22.2 -2.6L24.6 -2.2ZM32.6 -16.4L30 -16L30.4 -6.4L32.8 -6Z',
      fill: 'paper',
      stroke: 'outline',
      width: 0.8,
    },
    { d: 'M-31.4 -12.6V-9.6M-23.4 -11V-6.4M23.2 -11V-7.2M31.4 -12.6V-10', stroke: 'fxRed', width: 0.9 },
    { d: circle(0, -38.4, 1.6), fill: 'spark', stroke: 'outline', width: 0.8 },
  ],
  // head: a white fox mask worn tilted on the upper right side of the head, with red ear insides, slit eyes, red cheek marks and a red cord.
  foxMask: [
    { d: onMask('M10 1Q15 3 16 11'), stroke: 'fxRed', width: 1.5 },
    {
      d: onMask('M-10 -2L-11 -15L-2 -7Q0 -6 2 -7L11 -15L10 -2Q10 6 4 8Q0 9.5 -4 8Q-10 6 -10 -2Z'),
      fill: 'paper',
      stroke: 'outline',
      width: O,
    },
    { d: onMask('M-8.4 -4.2L-9.4 -11L-4.6 -6.8ZM8.4 -4.2L9.4 -11L4.6 -6.8Z'), fill: 'fxRed' },
    { d: onMask('M-6.8 -1.8Q-3.6 -2.8 -1.4 0.4Q-4.2 -0.4 -6.8 -1.8ZM6.8 -1.8Q3.6 -2.8 1.4 0.4Q4.2 -0.4 6.8 -1.8Z'), fill: 'fxBlack' },
    { d: onMask('M-8 3Q-5.8 2.2 -3.6 3.4L-5 5.4Q-6.6 5.8 -8.2 4.8ZM8 3Q5.8 2.2 3.6 3.4L5 5.4Q6.6 5.8 8.2 4.8Z'), fill: 'fxRed' },
    { d: onMask('M-1.4 3.6L1.4 3.6L0 5.4Z'), fill: 'fxBlack' },
  ],
  // head: two thick, short horns on the top of the head, ivory and shaded on their inner
  // side, with red tips and a growth ring across each.
  oniHorns: [
    {
      d: 'M-18.4 -18.6Q-22 -32 -17 -44Q-12 -34 -6.6 -23.4Q-12.4 -22.4 -18.4 -18.6Z' + 'M18.4 -18.6Q22 -32 17 -44Q12 -34 6.6 -23.4Q12.4 -22.4 18.4 -18.6Z',
      fill: 'paper',
    },
    { d: 'M-14.6 -21.6Q-16.6 -32 -17 -44Q-12 -34 -6.6 -23.4Q-10.6 -22.8 -14.6 -21.6ZM14.6 -21.6Q16.6 -32 17 -44Q12 -34 6.6 -23.4Q10.6 -22.8 14.6 -21.6Z', fill: 'fxGrey', opacity: 0.3 },
    { d: 'M-19.6 -33.4Q-19.6 -39.6 -17 -44Q-14.4 -39 -12.8 -35.4Q-16.4 -35.2 -19.6 -33.4ZM19.6 -33.4Q19.6 -39.6 17 -44Q14.4 -39 12.8 -35.4Q16.4 -35.2 19.6 -33.4Z', fill: 'fxRed' },
    { d: 'M-20.4 -27Q-15 -29.4 -10.2 -28.4M20.4 -27Q15 -29.4 10.2 -28.4', stroke: 'outline', width: 1, opacity: 0.45 },
    {
      d: 'M-18.4 -18.6Q-22 -32 -17 -44Q-12 -34 -6.6 -23.4Q-12.4 -22.4 -18.4 -18.6Z' + 'M18.4 -18.6Q22 -32 17 -44Q12 -34 6.6 -23.4Q12.4 -22.4 18.4 -18.6Z',
      stroke: 'outline',
      width: O,
    },
  ],
  // head: two round hair buns on top of the head, each with a long tail of hair hanging
  // outside the body to a split tip, and a red clip at its front. Gold is `spark`, white
  // on the sun palette, so the hair never melts into a gold body.
  twinBuns: [
    {
      d: 'M-20 -26Q-31 -22 -33.4 -8Q-36 6 -31 22Q-28.8 16 -27.8 10Q-26 16 -24.6 18Q-27.6 6 -26.6 -4Q-25.8 -14 -21.4 -19ZM20 -26Q31 -22 33.4 -8Q36 6 31 22Q28.8 16 27.8 10Q26 16 24.6 18Q27.6 6 26.6 -4Q25.8 -14 21.4 -19Z',
      fill: 'spark',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-29.6 -14Q-31.6 -4 -30.6 8M29.6 -14Q31.6 -4 30.6 8', stroke: 'fxWhite', width: 1.1, opacity: 0.55 },
    { d: circle(-17, -27, 8) + circle(17, -27, 8), fill: 'spark', stroke: 'outline', width: O },
    { d: circle(-19.4, -30, 2.4) + circle(19.4, -30, 2.4), fill: 'fxWhite', opacity: 0.55 },
    { d: 'M-24.6 -27Q-17 -35 -9.4 -27M9.4 -27Q17 -35 24.6 -27', stroke: 'fxOrange', width: 0.9, opacity: 0.7 },
    { d: circle(-11.4, -27, 1.8) + circle(11.4, -27, 1.8), fill: 'fxRed', stroke: 'outline', width: 0.8 },
  ],
  // head: a stiff peaked cap: a wide flat crown overhanging a dark band, a gold cord across
  // the band, a shiny black peak over the brow and a plain round gold button at the front.
  peakedCap: [
    { d: 'M-18.6 -19.8L-19.2 -27H19.2L18.6 -19.8Q0 -16.8 -18.6 -19.8Z', fill: 'fxBlack', stroke: 'outline', width: O },
    {
      d: 'M-18.6 -26.4Q-28.8 -27.2 -27.8 -31.6Q-25.6 -38.6 0 -39.2Q25.6 -38.6 27.8 -31.6Q28.8 -27.2 18.6 -26.4Q0 -24.2 -18.6 -26.4Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    { d: 'M10 -38.8Q25.6 -38.6 27.8 -31.6Q28.8 -27.2 18.6 -26.4Q14 -26 10 -25.6Q19 -30 10 -38.8Z', fill: 'wearShade' },
    { d: 'M-26.4 -30.2Q0 -26.6 26.4 -30.2', stroke: 'wearShade', width: 1.2 },
    { d: 'M-17.4 -22.6Q0 -19.6 17.4 -22.6', stroke: 'fxGold', width: 1.5 },
    { d: circle(-17.2, -22.6, 1.4) + circle(17.2, -22.6, 1.4), fill: 'fxGold', stroke: 'outline', width: 0.7 },
    { d: 'M-15.6 -20.6Q0 -17 15.6 -20.6Q17.6 -17 12.6 -14.6Q0 -11.8 -12.6 -14.6Q-17.6 -17 -15.6 -20.6Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-9.6 -16.4Q0 -14.2 8 -16.2', stroke: 'fxWhite', width: 1.1, opacity: 0.55 },
    { d: circle(0, -27.8, 2.7), fill: 'fxGold', stroke: 'outline', width: 0.9 },
  ],
  // head: a cloth tied over the top of the head like a cap, knotted at one side with two short tails.
  bandana: [
    { d: 'M-23.4 -16C-26 -29 -15 -37 0 -37C15 -37 26 -29 23.4 -16Q0 -22 -23.4 -16Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M8 -36Q24 -32 23.4 -16Q16 -18.6 9 -19.6Q16 -26 8 -36Z', fill: 'wearShade', opacity: 0.6 },
    { d: 'M19.8 -23.4Q27.6 -20.6 30.2 -9.4L25.4 -8.2Q23.4 -15.6 17.8 -18.6Z', fill: 'wear', stroke: 'outline', width: 1.2 },
    { d: 'M20.8 -20.8Q28.2 -15.2 29.4 -4.2L24.4 -3.6Q22.6 -12.8 17.2 -16.6Z', fill: 'wearShade', stroke: 'outline', width: 1.2 },
    { d: circle(20.4, -21.4, 3.4), fill: 'wear', stroke: 'outline', width: 1.2 },
    { d: circle(-11, -29.6, 1.6) + circle(0, -32.4, 1.6) + circle(10.6, -28.8, 1.6) + circle(-5.4, -24.6, 1.4) + circle(5.6, -24.4, 1.4), fill: 'wearAccent' },
    { d: 'M-22 -21Q0 -26.6 21 -22.6', stroke: 'wearAccent', width: 1.4, opacity: 0.85 },
  ],
  // head: hair swept up from a thin cap of hair and tied high on the crown in a round bun,
  // a pale cord wound round its base, comb lines running up to it and a shine on the bun.
  topknot: [
    { d: circle(0, -37.8, 6.8), fill: 'fxBrown', stroke: 'outline', width: O },
    {
      d: 'M-22.8 -15.6C-25.6 -27 -15 -33.4 0 -33.4C15 -33.4 25.6 -27 22.8 -15.6Q19 -19.6 13.6 -21.4Q7 -24.4 0 -24.6Q-7 -24.4 -13.6 -21.4Q-19 -19.6 -22.8 -15.6Z',
      fill: 'fxBrown',
      stroke: 'outline',
      width: O,
    },
    {
      d: 'M-22.8 -15.6C-25.6 -27 -15 -33.4 0 -33.4C15 -33.4 25.6 -27 22.8 -15.6Q19 -19.6 13.6 -21.4Q7 -24.4 0 -24.6Q-7 -24.4 -13.6 -21.4Q-19 -19.6 -22.8 -15.6Z' + circle(0, -37.8, 6.8),
      fill: 'fxBlack',
      opacity: 0.3,
    },
    { d: 'M-15.4 -22.2Q-10 -29.2 -3.4 -32.2M15.4 -22.2Q10 -29.2 3.4 -32.2M-7.4 -24Q-4.6 -29 -1.4 -32.6M7.4 -24Q4.6 -29 1.4 -32.6', stroke: 'fxBlack', width: 1, opacity: 0.5 },
    { d: 'M-18.6 -24.6Q-13 -30.6 -6 -32.4', stroke: 'fxWhite', width: 1.3, opacity: 0.3 },
    { d: 'M-5.6 -32.8Q0 -30.6 5.6 -32.8', stroke: 'outline', width: 3.6 },
    { d: 'M-5.6 -32.8Q0 -30.6 5.6 -32.8', stroke: 'paper', width: 1.8 },
    { d: 'M-3.8 -41.6Q-1 -43.2 2.4 -42.4', stroke: 'fxWhite', width: 1.4, opacity: 0.5 },
  ],
  // head: a round motor-racing helmet: a full shell over the top and down both sides of the
  // face, its tinted visor raised over the brow on two pivots, a stripe sweeping down each
  // side, padding round the opening and a shine.
  racingHelmet: [
    {
      d: 'M-27.4 6C-33 -10 -27.4 -33 0 -33C27.4 -33 33 -10 27.4 6Q23 9 18.6 6.4Q17.6 -4 16.8 -12.6Q0 -16.4 -16.8 -12.6Q-17.6 -4 -18.6 6.4Q-23 9 -27.4 6Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    { d: 'M13 -31.4Q30.4 -25 29.8 -6Q29.6 2 27.4 6Q23 9 18.6 6.4Q25 -10 13 -31.4Z', fill: 'wearShade' },
    { d: 'M-10 -32Q-26.6 -26 -24.4 5.4M10 -32Q26.6 -26 24.4 5.4', stroke: 'wearShade', width: 4 },
    { d: 'M-10 -32Q-26.6 -26 -24.4 5.4M10 -32Q26.6 -26 24.4 5.4', stroke: 'wearAccent', width: 2 },
    { d: 'M-18.4 6.2Q-17.4 -4 -16.6 -12.4Q0 -16.2 16.6 -12.4Q17.4 -4 18.4 6.2', stroke: 'fxBlack', width: 2.2 },
    { d: 'M-21.8 -14.2Q0 -20.8 21.8 -14.2L21.2 -22Q0 -28.8 -21.2 -22Z', fill: 'glass', stroke: 'outline', width: 1.3 },
    { d: 'M-21.8 -14.2Q0 -20.8 21.8 -14.2L21.2 -22Q0 -28.8 -21.2 -22Z', fill: 'fxBlack', opacity: 0.5 },
    { d: 'M-15.4 -21.6Q-8.4 -24 -2.4 -24.2', stroke: 'paper', width: 1.3, opacity: 0.8 },
    { d: circle(-21.4, -18, 2.4) + circle(21.4, -18, 2.4), fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M-19.6 -27.4Q-14 -31.2 -6.4 -31.8', stroke: 'fxWhite', width: 1.6, opacity: 0.45 },
  ],
  // head: a laurel-style wreath round the top of the head: two leafy branches on a thin
  // stem meeting at the front, with two small red berries where they meet.
  leafCrown: [
    {
      d: `M${r2(27 * Math.cos((-162 * Math.PI) / 180))} ${r2(27 * Math.sin((-162 * Math.PI) / 180))}A27 27 0 0 1 ${r2(27 * Math.cos((-18 * Math.PI) / 180))} ${r2(27 * Math.sin((-18 * Math.PI) / 180))}`,
      stroke: 'wood',
      width: 1.8,
    },
    {
      d: [-160, -147, -134, -121, -108, -20, -33, -46, -59, -72]
        .map((phi) => {
          const a = (phi * Math.PI) / 180;
          const bx = 27 * Math.cos(a);
          const by = 27 * Math.sin(a);
          const toward = phi < -90 ? phi + 90 : phi - 90;
          return [-36, 36]
            .map((k) => {
              const deg = toward + k;
              const r = (deg * Math.PI) / 180;
              return leafAt(r2(bx + Math.cos(r) * 5.6), r2(by + Math.sin(r) * 5.6), deg, 11.2, 3.6);
            })
            .join('');
        })
        .join(''),
      fill: 'leaf',
      stroke: 'outline',
      width: 0.9,
    },
    { d: circle(-3, -28.6, 2.3) + circle(3, -28.6, 2.3), fill: 'fxRed', stroke: 'outline', width: 0.8 },
    { d: circle(-3.7, -29.3, 0.7) + circle(2.3, -29.3, 0.7), fill: 'paper', opacity: 0.7 },
  ],
});
