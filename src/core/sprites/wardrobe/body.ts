/**
 * The wardrobe, body slot: clothes.
 *
 * The origin is the body's centre (a circle of radius 26). Clothes are cut
 * to the body's outline, so each is drawn past the circle (out to about 36)
 * and the cut trims it. The face stays clear: nothing above y 8 between
 * x -17 and x 17; at the sides cloth may rise to y 0.
 *
 * Cloth is `wear`, `wearShade` and `wearAccent`, the person's own clothing
 * colours, so a whole outfit matches; fixed colours are for things that are
 * that colour whatever the avatar is.
 */
import { circle, O, r2, spritePack, star } from '../../shape-kit';

/** A four-pointed glint of radius `r` at `cx`, `cy`. */
const glint = (cx: number, cy: number, r: number): string => {
  const k = r * 0.16;
  return (
    `M${cx} ${cy - r}Q${cx + k} ${cy - k} ${cx + r} ${cy}Q${cx + k} ${cy + k} ${cx} ${cy + r}` +
    `Q${cx - k} ${cy + k} ${cx - r} ${cy}Q${cx - k} ${cy - k} ${cx} ${cy - r}Z`
  );
};

/**
 * A paint splat of radius `r` at `cx`, `cy`: a round blob with `lobes` bulges
 * of uneven size, `turn` degrees round so no two splats look alike.
 */
const splat = (cx: number, cy: number, r: number, lobes: number, turn: number): string => {
  const at = (angle: number, radius: number): string => {
    const a = ((angle + turn) * Math.PI) / 180;
    return `${r2(cx + Math.cos(a) * radius)} ${r2(cy + Math.sin(a) * radius)}`;
  };
  const step = 360 / lobes;
  let d = `M${at(0, r * 0.72)}`;
  for (let i = 0; i < lobes; i++) {
    const bulge = r * (1.05 + 0.35 * Math.sin(i * 2.3 + turn));
    d += `Q${at(i * step + step / 2, bulge * 1.12)} ${at((i + 1) * step, r * 0.72)}`;
  }
  return d + 'Z';
};

/** A knitted cable at `x` from `y` down: two strands twisting round each other, `twists` times. */
const cable = (x: number, y: number, twists: number): string => {
  let a = `M${x} ${y}`;
  let b = `M${x} ${y}`;
  for (let i = 0; i < twists; i++) {
    const side = i % 2 === 0 ? 2.4 : -2.4;
    const top = y + i * 3.8;
    a += `Q${x + side} ${r2(top + 1.9)} ${x} ${r2(top + 3.8)}`;
    b += `Q${x - side} ${r2(top + 1.9)} ${x} ${r2(top + 3.8)}`;
  }
  return a + b;
};

/** A petal hanging from `cx`, `y`: `w` either side at its widest, `len` long, its tip pointing down. */
const petal = (cx: number, y: number, w: number, len: number): string =>
  `M${cx} ${y}C${r2(cx - w * 1.1)} ${r2(y + len * 0.2)} ${r2(cx - w * 0.8)} ${r2(y + len * 0.75)} ${cx} ${r2(y + len)}` +
  `C${r2(cx + w * 0.8)} ${r2(y + len * 0.75)} ${r2(cx + w * 1.1)} ${r2(y + len * 0.2)} ${cx} ${y}Z`;

/** Dungarees: the bib and trousers in one, and the two straps up over the shoulders. */
const OVERALLS =
  'M-9 11H9V16.4H36V36H-36V16.4H-9Z' +
  'M-6.84 12.11L-16.84 8.61L-24.59 0.59L-27.41 3.41L-18.16 12.39L-8.16 15.89Z' +
  'M6.84 12.11L16.84 8.61L24.59 0.59L27.41 3.41L18.16 12.39L8.16 15.89Z';

export const WARDROBE_BODY = spritePack({
  // body: a robe with a deep collar, trimmed, with a few stars sewn on.
  robe: [
    { d: 'M-36 4Q-16 8.4 0 17.4Q16 8.4 36 4V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M8 36Q24 25 28.4 6.6L36 4V36Z', fill: 'wearShade' },
    { d: 'M-31 5.4Q-15 9.4 0 18.4Q15 9.4 31 5.4', stroke: 'wearAccent', width: 2.2 },
    { d: glint(-13.6, 19.4, 2.4) + glint(12, 22, 1.9), fill: 'wearAccent', opacity: 0.85 },
    { d: glint(0, 22, 4.2), fill: 'spark', stroke: 'outline', width: 1 },
  ],
  // body: a white bib apron. Straight bib top at y 9, straps out over the
  // shoulders, a pocket on the bib and the waist tie.
  apron: [
    { d: 'M-11 10.4L-28 6.4M11 10.4L28 6.4', stroke: 'outline', width: 4.4 },
    { d: 'M-11 10.4L-28 6.4M11 10.4L28 6.4', stroke: 'paper', width: 2.4 },
    { d: 'M-11 10Q0 8.6 11 10L19 22L30 36H-30L-19 22Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M11 10L19 22L30 36H14Q16 22 11 10Z', fill: 'outline', opacity: 0.1 },
    { d: 'M-30 21.4Q0 24 30 21.4', stroke: 'outline', width: 1.4 },
    { d: 'M-2.6 11.6Q-7.4 14 -8 19.4L-2 17.2Q-1.6 13.6 0.6 12ZM2.6 11.6Q7.4 14 8 19.4L2 17.2Q1.6 13.6 -0.6 12Z', fill: 'wear', stroke: 'outline', width: 1.2 },
    { d: circle(0, 11.2, 3.1), fill: 'wearShade', stroke: 'outline', width: 1.1 },
  ],
  // body: a white suit with a round metal collar, a chest panel of three buttons and an orange arm band.
  spacesuit: [
    { d: 'M-36 4L-24 6Q0 20 24 6L36 4V36H-36Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M10 36Q28 28 36 12V36Z', fill: 'fxGrey', opacity: 0.3 },
    { d: 'M-24 6Q0 20 24 6', stroke: 'metal', width: 3.2 },
    { d: 'M-6 17.5Q-6 16 -4.5 16H4.5Q6 16 6 17.5V21.5Q6 23 4.5 23H-4.5Q-6 23 -6 21.5Z', fill: 'metal', stroke: 'outline', width: 1.1 },
    { d: circle(-3.4, 19.5, 1.3), fill: 'fxRed' },
    { d: circle(0, 19.5, 1.3), fill: 'fxGreen' },
    { d: circle(3.4, 19.5, 1.3), fill: 'fxBlue' },
    { d: 'M-21 7Q-17 18 -20 32', stroke: 'fxOrange', width: 3.4 },
  ],
  // body: a black ninja jacket, wrapped across the front and belted at the waist.
  gi: [
    { d: 'M-36 0L-22 1Q-18 13 0 16Q18 13 22 1L36 0V36H-36Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M0 16Q18 13 22 1L36 0V36H16Z', fill: 'fxGrey', opacity: 0.16 },
    { d: 'M-22 1Q-18 13 0 16L16 36', stroke: 'fxGrey', width: 1.2 },
    { d: 'M22 1Q18 13 0 16L-16 36', stroke: 'outline', width: 1, opacity: 0.6 },
    { d: 'M-36 19.6H36V23H-36Z', fill: 'wear', stroke: 'outline', width: 1.1 },
    { d: 'M-6.6 22.4L-9.4 27M-4.4 22.4L-2.8 27', stroke: 'wear', width: 2.2 },
    { d: circle(-5.6, 21.3, 2.1), fill: 'wear', stroke: 'outline', width: 1.1 },
  ],
  // body: a trench coat, tan cloth with a turned-up collar, lapels and a belt.
  trenchCoat: [
    { d: 'M-36 0H-21L-17 8Q0 12.6 17 8L21 0H36V36H-36Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M-8.5 9.7Q0 8.4 8.5 9.7L0 17Z', fill: 'paper' },
    { d: 'M-17 8L-8.5 9.7L0 17L-11 22Q-15 14 -17 8ZM17 8L8.5 9.7L0 17L11 22Q15 14 17 8Z', fill: 'wood', opacity: 0.35 },
    { d: 'M-8.5 9.7L0 17L8.5 9.7M-17 8Q-15 14 -11 22M17 8Q15 14 11 22', stroke: 'outline', width: 1.2 },
    { d: 'M-36 22.2H36V24.2H-36Z', fill: 'wood', stroke: 'outline', width: 1 },
    { d: 'M-2.6 21H2.6V25.4H-2.6Z', fill: 'metal', stroke: 'outline', width: 1 },
    { d: circle(-5, 19.6, 1) + circle(5, 19.6, 1) + circle(-5, 25, 0.9) + circle(5, 25, 0.9), fill: 'wood', stroke: 'outline', width: 0.9 },
    { d: 'M-2.2 9.8H2.2L1.6 12.4H-1.6ZM-1.6 12.4H1.6L2.6 16.4L0 18.4L-2.6 16.4Z', fill: 'wear', stroke: 'outline', width: 1 },
  ],
  // body: a captain's coat, open down the middle over a paper shirt, with gold trim.
  pirateCoat: [
    { d: 'M-36 0H-22L-17 8Q0 12 17 8L22 0H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-4 9.9H4V36H-4Z', fill: 'paper' },
    { d: 'M-4 9.9L-14 8.8Q-15 20 -12.5 36H-4ZM4 9.9L14 8.8Q15 20 12.5 36H4Z', fill: 'wearShade' },
    { d: 'M-14 8.8Q-15 20 -12.5 36M-4 9.9V36M14 8.8Q15 20 12.5 36M4 9.9V36', stroke: 'spark', width: 1.1 },
    { d: circle(-9, 13.4, 1.3) + circle(-9, 18.4, 1.3) + circle(-9, 23, 1.3) + circle(9, 13.4, 1.3) + circle(9, 18.4, 1.3) + circle(9, 23, 1.3), fill: 'spark', stroke: 'outline', width: 0.9 },
    { d: 'M-18.6 0.6Q-26 0 -28.4 2.4Q-29.6 6 -25.4 6.6Q-21.4 6.8 -18.6 4.4ZM18.6 0.6Q26 0 28.4 2.4Q29.6 6 25.4 6.6Q21.4 6.8 18.6 4.4Z', fill: 'spark', stroke: 'outline', width: 1.1 },
    { d: 'M-7.6 9.6Q0 11.8 7.6 9.6L0 18.6Z', fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: circle(-2.4, 12.4, 0.7) + circle(2, 13.4, 0.7) + circle(-0.4, 15.6, 0.7), fill: 'fxWhite' },
  ],
  // body: samurai chest armour, three rows of lacquered plates with shoulder guards.
  armour: [
    { d: 'M-36 0.5H-18.5L-17.2 8.4Q0 9.6 17.2 8.4L18.5 0.5H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-36 19.4Q0 22.6 36 19.4V36H-36Z', fill: 'wearShade' },
    { d: 'M-36 13.4Q0 18.6 36 13.4M-36 19.4Q0 22.6 36 19.4', stroke: 'outline', width: 1.4 },
    { d: 'M-30.4 4.6Q-25 8.6 -19.8 9.4M30.4 4.6Q25 8.6 19.8 9.4', stroke: 'outline', width: 1.1 },
    { d: 'M-15 15.6V19.2M-9 16.4V20.2M-3 16.8V20.8M3 16.8V20.8M9 16.4V20.2M15 15.6V19.2', stroke: 'wearShade', width: 1.3 },
    { d: 'M-12 22.4V26M-4 23V26.6M4 23V26.6M12 22.4V26', stroke: 'spark', width: 1.2 },
  ],
  // body: a white lab coat, open in a deep V down to about (0, 22). The lapels
  // sit along the V, a pocket and pen on one side, and two buttons below.
  labCoat: [
    { d: 'M-36 0L-20 2L-17.4 10L0 22L17.4 10L20 2L36 0V36H-36Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M0 22V36', stroke: 'outline', width: 1, opacity: 0.4 },
    { d: 'M-17.4 10L0 22L-1.48 24.14L-18.88 12.14ZM17.4 10L0 22L1.48 24.14L18.88 12.14Z', fill: 'paper', stroke: 'outline', width: 1.1 },
    { d: 'M-16 19.6H-10.2V24.6H-16Z', stroke: 'outline', width: 1 },
    { d: 'M-12.6 21.4V17.2', stroke: 'fxBlue', width: 1.3 },
    { d: circle(-4.4, 24.6, 1) + circle(4.4, 24.6, 1), fill: 'metal', stroke: 'outline', width: 0.8 },
    { d: 'M0 12.4L-7.4 9V15.8ZM0 12.4L7.4 9V15.8Z', fill: 'wear', stroke: 'outline', width: 1.2 },
    { d: 'M-1.8 10.6H1.8V14.2H-1.8Z', fill: 'wearShade', stroke: 'outline', width: 1 },
  ],
  // body: light blue pyjamas, a soft two-flap collar meeting at the middle, paper stripes and two buttons.
  pyjamas: [
    { d: 'M-36 0H-18V8L0 18.6L18 8V0H36V36H-36Z', fill: 'drop', stroke: 'outline', width: O },
    { d: 'M-28 0V36M-21 0V36M21 0V36M28 0V36M-13 19V36M13 19V36', stroke: 'paper', width: 1.6, opacity: 0.8 },
    { d: 'M10 36Q24 28 27 8L36 4V36Z', fill: 'fxBlue', opacity: 0.25 },
    {
      d: 'M-18.4 2.6L-0.6 17.4L-9.4 21.4Q-16.4 14.6 -18.4 2.6Z' + 'M18.4 2.6L0.6 17.4L9.4 21.4Q16.4 14.6 18.4 2.6Z',
      fill: 'drop',
      stroke: 'outline',
      width: 1.2,
    },
    { d: 'M-16.4 6.4Q-14.6 13.4 -9.8 18.6M16.4 6.4Q14.6 13.4 9.8 18.6', stroke: 'paper', width: 1, opacity: 0.85 },
    { d: circle(0, 22, 1.5) + circle(0, 27, 1.5), fill: 'paper', stroke: 'outline', width: 0.9 },
  ],
  // body: a hoodie, its hood rolled down into a thick collar, two drawstrings and a kangaroo pocket.
  hoodie: [
    { d: 'M-36 2Q-18 5 -8 12L0 15.6L8 12Q18 5 36 2V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M9 36Q24 26 28 8L36 6V36Z', fill: 'wearShade', opacity: 0.6 },
    { d: 'M-36 2Q-18 5 -8 12L-11.4 16.6Q-22 10.6 -36 8.8ZM36 2Q18 5 8 12L11.4 16.6Q22 10.6 36 8.8Z', fill: 'wearShade', stroke: 'outline', width: 1.2 },
    { d: 'M-4.6 14.2Q-5.6 17.4 -6.6 20.4M4.6 14.2Q5.6 17.4 6.6 20.4', stroke: 'wearShade', width: 1.4 },
    { d: 'M-6.5 20.2L-7.2 22.4M6.5 20.2L7.2 22.4', stroke: 'outline', width: 2.2 },
    { d: 'M-10.4 26Q-10 21.4 0 21Q10 21.4 10.4 26', stroke: 'outline', width: 1.1, opacity: 0.7 },
  ],
  // body: a knight's steel breastplate. A gorget sits under the chin, a centre
  // ridge runs down the plate, rivets line the sides, a wear-coloured cross on the chest.
  plateArmour: [
    { d: 'M-36 0H-22L-17 9H17L22 0H36V36H-36Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M12 20Q17 17 20 2H36V36H19Q14 28 12 20Z', fill: 'metalShade' },
    { d: 'M-36 13Q-28 16.4 -17.6 12.6M36 13Q28 16.4 17.6 12.6', stroke: 'outline', width: 1.1 },
    { d: 'M-1.6 17.6Q-2.4 27 -1.6 36H1.6Q2.4 27 1.6 17.6Z', fill: 'metalShade' },
    { d: 'M-1.4 17.6Q-2.2 27 -1.4 36', stroke: 'paper', width: 1, opacity: 0.8 },
    { d: 'M0 17.6V36', stroke: 'outline', width: 1.1 },
    { d: 'M-17 9H17V12.6L0 17.6L-17 12.6Z', fill: 'metal', stroke: 'outline', width: 1.3 },
    { d: circle(-13, 20.5, 1.1) + circle(13, 20.5, 1.1) + circle(-7, 23.2, 0.9) + circle(7, 23.2, 0.9), fill: 'metalShade', stroke: 'outline', width: 0.8 },
    { d: 'M-1.3 19.2H1.3V25H-1.3ZM-4.2 21H4.2V23.2H-4.2Z', fill: 'wear', stroke: 'outline', width: 0.8 },
  ],
  // body: a viking's leather tunic under a thick fur collar, a diagonal strap
  // with metal studs, and a belt with a gold buckle.
  furTunic: [
    { d: 'M-36 0L-17 8.5H17L36 0V36H-36Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M14 36Q24 26 30 12L36 10V36Z', fill: 'fxBrown', opacity: 0.45 },
    { d: 'M21.3 13.8L18.7 10.2L-15.3 34.2L-12.7 37.8Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: circle(7.5, 20.6, 1.2), fill: 'metal', stroke: 'outline', width: 0.8 },
    {
      d:
        'M-36 0L-17 8.5L-7 16Q-10 21 -14 19Q-17 25 -21 22Q-25 28 -29 25Q-33 31 -36 28Z' +
        'M36 0L17 8.5L7 16Q10 21 14 19Q17 25 21 22Q25 28 29 25Q33 31 36 28Z',
      fill: 'woodLight',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-30 8Q-27 10 -24 9.4M24 9.4Q27 10 30 8', stroke: 'paper', width: 1 },
    { d: 'M-36 22.4H36V25.2H-36Z', fill: 'fxBrown', stroke: 'outline', width: 1 },
    { d: circle(-8, 23.8, 0.9) + circle(8, 23.8, 0.9), fill: 'metal', stroke: 'outline', width: 0.7 },
    { d: 'M-2.4 21.6H2.4V26H-2.4Z', fill: 'spark', stroke: 'outline', width: 1 },
  ],
  // body: a king's velvet robe, a deep V neckline edged with a wide ermine collar
  // (white fur with black spots), a gold clasp at the centre and a gold trim.
  royalRobe: [
    { d: 'M-36 0L-17 8.5Q0 11.6 17 8.5L36 0V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-8 10.6Q0 11.6 8 10.6L9 36H-9Z', fill: 'wearShade' },
    { d: 'M14 36Q20 26 22 16L36 10V36Z', fill: 'wearShade' },
    {
      d: 'M-36 -2L-17 7.4Q-10.6 10.8 -8 10.6Q-9 24 -9 36H-36Z' + 'M36 -2L17 7.4Q10.6 10.8 8 10.6Q9 24 9 36H36Z',
      fill: 'paper',
      stroke: 'outline',
      width: 1.2,
    },
    {
      d:
        'M-12.4 15.4l-1 2.6l1 -0.6l1 0.6Z M-14.6 23.6l-1 2.6l1 -0.6l1 0.6Z M-21 12.4l-1 2.6l1 -0.6l1 0.6Z M-20 20.6l-1 2.6l1 -0.6l1 0.6Z M-27 8l-1 2.6l1 -0.6l1 0.6Z' +
        'M12.4 15.4l-1 2.6l1 -0.6l1 0.6Z M14.6 23.6l-1 2.6l1 -0.6l1 0.6Z M21 12.4l-1 2.6l1 -0.6l1 0.6Z M20 20.6l-1 2.6l1 -0.6l1 0.6Z M27 8l-1 2.6l1 -0.6l1 0.6Z',
      fill: 'fxBlack',
      stroke: 'fxBlack',
      width: 0.8,
    },
    { d: 'M-8 10.6Q-9 24 -9 36M8 10.6Q9 24 9 36', stroke: 'spark', width: 1.4 },
    { d: circle(0, 16, 1.2) + circle(0, 21, 1.2) + circle(0, 26, 1.2), fill: 'spark', stroke: 'outline', width: 0.8 },
    { d: 'M0 9.4L3.6 12.6L0 15.8L-3.6 12.6Z', fill: 'spark', stroke: 'outline', width: 1 },
    { d: circle(0, 12.6, 1.3), fill: 'fxRed' },
  ],
  // body: an angel's white toga, draped over the left shoulder: a one-shoulder
  // neckline runs diagonally down to the right, soft folds, a gold clasp, a gold rope belt.
  toga: [
    { d: 'M-36 0H-18Q-17 7 -12 9.2Q0 11.4 12 9.2Q17 7 18 0H36V36H-36Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M14 36Q24 28 27 8L36 4V36Z', fill: 'fxGrey', opacity: 0.25 },
    { d: 'M-6 13Q-1 20 -2 27M3 12.6Q8 20 7 27', stroke: 'fxGrey', width: 1.2, opacity: 0.6 },
    {
      d: 'M-36 -4L-21 -2Q-18 8 -6 16Q8 24 36 22V36H8Q-6 30 -16 22Q-28 12 -36 4Z',
      fill: 'paper',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-27 6Q-18 16 -4 22Q10 27 30 26M-26 12Q-18 20 -8 25', stroke: 'fxGrey', width: 1.2, opacity: 0.7 },
    { d: 'M-36 4Q-28 12 -16 22Q-6 30 8 36', stroke: 'spark', width: 1.6 },
    { d: circle(-21.6, 4, 2.4), fill: 'spark', stroke: 'outline', width: 1 },
  ],
  // body: a superhero's bright suit with a high straight neckline, shoulder
  // stripes, a big gold shield on the chest with a star inside, and a gold belt.
  heroSuit: [
    { d: 'M-36 0L-17 9H17L36 0V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M16 36Q22 26 26 12L36 8V36Z', fill: 'wearShade' },
    { d: 'M-36 9Q-27 7.6 -19.6 3.6M36 9Q27 7.6 19.6 3.6', stroke: 'wearShade', width: 1.6 },
    { d: 'M-36 22.8H36V24.8H-36Z', fill: 'spark', stroke: 'outline', width: 0.9 },
    { d: 'M-9 11.5H9V18Q9 22.6 0 25.2Q-9 22.6 -9 18Z', fill: 'spark', stroke: 'outline', width: 1.3 },
    { d: star(5, 5, 2.1, -90, 0, 18.4), fill: 'wearAccent', stroke: 'outline', width: 0.6 },
  ],
  // body: a cowboy's open leather waistcoat over a white shirt, a red bandana
  // knotted at the throat, and a gold star badge on the left front.
  vest: [
    { d: 'M-36 0L-17 8.5H17L36 0V36H-36Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-36 0L-17 8.5L-6 9.5L-4 36H-36ZM36 0L17 8.5L6 9.5L4 36H36Z', fill: 'wood', stroke: 'outline', width: O },
    { d: 'M36 14L12 17L4 36H36Z', fill: 'fxBrown', opacity: 0.35 },
    { d: star(5, 4.8, 2, -90, -13, 18.6), fill: 'spark', stroke: 'outline', width: 1 },
    { d: 'M-5.5 9.2H5.5L0 18Z', fill: 'fxRed', stroke: 'outline', width: 1 },
    { d: circle(0, 9.4, 1.6), fill: 'fxRed', stroke: 'outline', width: 0.9 },
  ],
  // body: a builder's orange safety vest with a V neckline over a dark grey shirt,
  // two gold reflective bands with paper centre lines, and a zip down the middle.
  hiVisVest: [
    { d: 'M-36 0L-17 8.5H17L36 0V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-36 0L-17 8.5L-6.4 9.4L0 14.6L6.4 9.4L17 8.5L36 0V36H-36Z', fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M36 16L14 20L8 36H36Z', fill: 'fxRed', opacity: 0.18 },
    {
      d: 'M-36 15.4H36V18.2H-36ZM-36 22.2H36V25H-36Z',
      fill: 'fxGold',
      stroke: 'outline',
      width: 0.9,
    },
    { d: 'M-36 16.8H36M-36 23.6H36', stroke: 'fxWhite', width: 0.8, opacity: 0.85 },
    { d: 'M0 14.6V36', stroke: 'outline', width: 1.2 },
  ],
  // body: a farmer's blue denim dungarees over a shirt: a bib with a pocket, two
  // straps over the shoulders with gold buttons, and a stitched waistband.
  overalls: [
    { d: 'M-36 0L-17 8.5H17L36 0V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-34 0V36M-28 0V36M-22 3V36M22 3V36M28 0V36M34 0V36', stroke: 'wearShade', width: 1.6, opacity: 0.8 },
    { d: OVERALLS, fill: 'fxBlue', stroke: 'outline', width: 1.3 },
    { d: OVERALLS, fill: 'fxBlack', opacity: 0.32 },
    { d: 'M14 36Q20 26 24 17H36V36Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-5 16.6H5V22.6Q0 24.4 -5 22.6Z', stroke: 'outline', width: 1.1 },
    { d: 'M-5 16.6H5V22.6Q0 24.4 -5 22.6ZM-36 18.6H-10M10 18.6H36M-7.6 12.6V36M7.6 12.6V36', stroke: 'spark', width: 0.6, opacity: 0.8 },
    { d: circle(-7.4, 13.2, 1.6) + circle(7.4, 13.2, 1.6), fill: 'spark', stroke: 'outline', width: 0.8 },
  ],
  // body: a white blouse with a navy sailor collar in a deep V, two white
  // stripes along its edge and a red neckerchief at the point of the V.
  sailorTop: [
    { d: 'M-36 0H-17V8Q0 11 17 8V0H36V36H-36Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-36 0H-17L0 21V25.4L-36 6ZM36 0H17L0 21V25.4L36 6Z', fill: 'fxBlue', stroke: 'outline', width: 1.1 },
    { d: 'M-18.09 9.43L-1.94 21.78M-18.82 10.38L-6.07 20.13M18.09 9.43L1.94 21.78M18.82 10.38L6.07 20.13', stroke: 'paper', width: 1.1 },
    { d: 'M0 10.8L-4.6 8.9V12.7ZM0 10.8L4.6 8.9V12.7Z', fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: circle(0, 10.8, 1.3), fill: 'fxRed', stroke: 'outline', width: 0.8 },
  ],
  // body: a painter's loose smock with a round neck, big paint splats on the
  // front, and a brush poking out of a pocket on the right.
  smock: [
    { d: 'M-36 0H-18Q-17 7 -12 9.2Q0 11.6 12 9.2Q17 7 18 0H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M10 36Q24 28 27 8L36 4V36Z', fill: 'wearShade', opacity: 0.7 },
    { d: 'M-16.4 4.4Q-15 9 -11.6 10.6Q0 13.4 11.6 10.6Q15 9 16.4 4.4', stroke: 'wearShade', width: 1.6 },
    { d: splat(-9.6, 17.2, 4.4, 6, 10) + circle(-3.8, 13.8, 1.1) + circle(-14.4, 23.4, 1), fill: 'fxBlue', stroke: 'outline', width: 0.9 },
    { d: splat(4.6, 20.6, 3.6, 5, 40) + circle(0.4, 16.2, 0.9), fill: 'fxGold', stroke: 'outline', width: 0.9 },
    { d: splat(-4.4, 24.2, 2.4, 5, 75), fill: 'fxGreen', stroke: 'outline', width: 0.9 },
    { d: 'M14.6 16.4L20.4 3.2', stroke: 'outline', width: 3.6 },
    { d: 'M14.6 16.4L20.4 3.2', stroke: 'woodLight', width: 1.8 },
    { d: 'M19.4 5.4L21.6 0.4L23.8 1.4L21.6 6.4Z', fill: 'metal', stroke: 'outline', width: 0.9 },
    { d: 'M21.6 0.4Q21.4 -4.4 25.6 -5.8Q25.8 -1.6 23.8 1.4Z', fill: 'fxPurple', stroke: 'outline', width: 0.9 },
    { d: 'M10.4 12.6L20.6 14.4L19.2 22.6Q14 23.4 9.4 20.8Z', fill: 'wearShade', stroke: 'outline', width: 1.1 },
  ],
  // body: a yellow suit with three black bands that bow down with the body's roundness.
  beeSuit: [
    { d: 'M-36 9H36V36H-36Z', fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M14 36Q22 28 22 9H36V36Z', fill: 'fxBrown', opacity: 0.2 },
    { d: 'M-36 9.6Q0 14.6 36 9.6M-36 15.4Q0 20.4 36 15.4M-36 21.2Q0 26.2 36 21.2', stroke: 'fxBlack', width: 2.6 },
  ],
  // body: a chunky knitted jumper: a thick rolled neck, two cable braids down
  // the front and ribbed shoulders. All in darker knit, so nothing light sits under the eyes.
  jumper: [
    { d: 'M-36 0H-18Q-17 7 -12 9Q0 11.4 12 9Q17 7 18 0H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M11 36Q24 28 27 8L36 4V36Z', fill: 'wearShade', opacity: 0.6 },
    {
      d: cable(-6.4, 14.4, 6) + cable(6.4, 14.4, 6),
      stroke: 'wearShade',
      width: 1.5,
    },
    { d: 'M-30 3.4L-24 12.4M-26.4 1.8L-20.6 11M30 3.4L24 12.4M26.4 1.8L20.6 11', stroke: 'wearShade', width: 1.2 },
    {
      d: 'M-18 0Q-17 7 -12 9Q0 11.4 12 9Q17 7 18 0L20.6 0Q20.2 9 13 11.6Q0 14.2 -13 11.6Q-20.2 9 -20.6 0Z',
      fill: 'wear',
      stroke: 'outline',
      width: 1.2,
    },
  ],
  // body: a black academic gown open in a V over a white shirt, a coloured
  // hood band running round the neck along the opening, and pleat lines.
  gown: [
    { d: 'M-36 0H-17V8L-14 9.6L0 21.5L14 9.6L17 8V0H36V36H-36Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-12.5 9.8H12.5L0 21.5Z', fill: 'paper' },
    { d: 'M-1.6 11.2H1.6L1 13H-1ZM-1 13H1L1.8 18.4L0 19.8L-1.8 18.4Z', fill: 'wearShade', stroke: 'outline', width: 0.8 },
    { d: 'M-14 9.6L0 21.5L14 9.6', stroke: 'wear', width: 3 },
    { d: 'M-8 20.4Q-9.4 28 -8.6 36M8 20.4Q9.4 28 8.6 36M-15.6 13Q-17.4 24 -16 36M15.6 13Q17.4 24 16 36M-23 6Q-25 20 -23.4 36M23 6Q25 20 23.4 36', stroke: 'fxGrey', width: 1.3 },
  ],
  // body: a black dinner jacket with satin lapels in a V, a white shirt front,
  // a red bow tie, two shirt buttons and a pocket square.
  tuxedo: [
    { d: 'M-36 0H-17V8.4L-12 9.8L0 23.4L12 9.8L17 8.4V0H36V36H-36Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-13.5 8.2H13.5L0 23.4Z', fill: 'paper' },
    { d: 'M-12.5 10.1L0 23.4L12.5 10.1', stroke: 'fxGrey', width: 3.4 },
    { d: 'M0 10.8L-4 8.6V13ZM0 10.8L4 8.6V13Z', fill: 'fxRed', stroke: 'outline', width: 0.9 },
    { d: circle(0, 16.2, 0.9) + circle(0, 19.8, 0.9), fill: 'outline' },
    { d: 'M-21.6 11.8L-19.2 10.8L-18.2 13.6L-20.6 14.6Z', fill: 'paper', stroke: 'outline', width: 0.7 },
  ],
  // body: a dress of six overlapping pink petals hung from a collar of green
  // leaves, with a gold gem at the middle of the collar.
  petalDress: [
    { d: petal(-24, 6, 9, 28) + petal(-8, 9.6, 8.6, 27) + petal(8, 9.6, 8.6, 27) + petal(24, 6, 9, 28), fill: 'fxPink', stroke: 'outline', width: 1.1 },
    { d: petal(-24, 6, 9, 28) + petal(-8, 9.6, 8.6, 27) + petal(8, 9.6, 8.6, 27) + petal(24, 6, 9, 28), fill: 'fxPurple', opacity: 0.35 },
    { d: petal(-15, 10, 8.4, 26) + petal(0, 11, 8.4, 26) + petal(15, 10, 8.4, 26), fill: 'fxPink', stroke: 'outline', width: 1.1 },
    { d: 'M-15 13Q-16 20 -15 30M0 14Q-1 21 0 31M15 13Q14 20 15 30', stroke: 'fxPurple', width: 1, opacity: 0.45 },
    {
      d: 'M-15.32 14.43Q-11.34 16.59 -9.68 12.37Q-13.66 10.21 -15.32 14.43ZM-8.32 12.37Q-6.66 16.59 -2.68 14.43Q-4.34 10.21 -8.32 12.37ZM2.68 14.43Q6.66 16.59 8.32 12.37Q4.34 10.21 2.68 14.43ZM9.68 12.37Q11.34 16.59 15.32 14.43Q13.66 10.21 9.68 12.37Z',
      fill: 'leaf',
      stroke: 'outline',
      width: 0.9,
    },
    { d: circle(0, 13.4, 1.4), fill: 'spark', stroke: 'outline', width: 0.8 },
  ],
});
