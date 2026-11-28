/**
 * The wardrobe, body slot: clothes.
 *
 * The origin is the body's centre (a circle of radius 26). Clothes are cut
 * to the body's outline, so each is drawn past the circle (out to about 36)
 * and the cut trims it. The face stays clear: nothing above y 8 between
 * x -17 and x 17; at the sides cloth may rise to y 0, or to y -6 for a hood
 * or cowl that frames the face.
 *
 * These are worn at 28 to 44 pixels, where fine detail is lost: each garment
 * is built round one bold shape and two or three blocks of colour. Anything
 * light just under the eyes reads as teeth, and a band curving up at both
 * ends reads as a grin, so necklines are V-shaped, straight or broken by a
 * collar or knot.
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

/** A five-petalled flower of radius `r` at `cx`, `cy`: one round petal at each point, the top one upright. */
const blossom = (cx: number, cy: number, r: number): string => {
  let d = '';
  for (let i = 0; i < 5; i++) {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    d += circle(r2(cx + Math.cos(a) * r * 0.56), r2(cy + Math.sin(a) * r * 0.56), r2(r * 0.46));
  }
  return d;
};

/**
 * A checkerboard of `size` squares over the box from `x0`, `y0` to `x1`, `y1`,
 * only the squares whose column and row add up to an even number.
 */
const checks = (x0: number, y0: number, x1: number, y1: number, size: number): string => {
  let d = '';
  for (let row = 0; y0 + row * size < y1; row++) {
    for (let col = 0; x0 + col * size < x1; col++) {
      if ((row + col) % 2 === 0) d += `M${r2(x0 + col * size)} ${r2(y0 + row * size)}h${size}v${size}h${-size}Z`;
    }
  }
  return d;
};

/** Dungarees: the bib and trousers in one, and the two straps up over the shoulders. */
const OVERALLS =
  'M-9 11H9V16.4H36V36H-36V16.4H-9Z' +
  'M-6.84 12.11L-16.84 8.61L-24.59 0.59L-27.41 3.41L-18.16 12.39L-8.16 15.89Z' +
  'M6.84 12.11L16.84 8.61L24.59 0.59L27.41 3.41L18.16 12.39L8.16 15.89Z';

export const WARDROBE_BODY = spritePack({
  // body: a robe with a deep collar, trimmed, with a few stars sewn on.
  robe: [
    { d: 'M-36 -6H-19.4L-17.2 8Q-8 10.4 0 17.4Q8 10.4 17.2 8L19.4 -6H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M8 36Q24 25 28.4 6.6L36 4V36Z', fill: 'wearShade' },
    { d: 'M-18.4 0.6L-16.4 9.6Q-8 12 0 19.2Q8 12 16.4 9.6L18.4 0.6', stroke: 'wearAccent', width: 3 },
    { d: glint(-13.6, 21, 2.6) + glint(13, 23, 2.2), fill: 'wearAccent', opacity: 0.9 },
    { d: star(5, 5.8, 2.5, -90, 0, 21.6), fill: 'spark', stroke: 'outline', width: 1 },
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
    { d: 'M-36 2L-23.4 3Q-19.6 14.6 0 17.8Q19.6 14.6 23.4 3L36 2', stroke: 'fxGrey', width: 1.4, opacity: 0.8 },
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
    { d: 'M-36 13.4Q0 18.6 36 13.4M-36 19.4Q0 22.6 36 19.4', stroke: 'outline', width: 1.8 },
    { d: 'M-30.4 4.6Q-25 8.6 -19.8 9.4M30.4 4.6Q25 8.6 19.8 9.4', stroke: 'outline', width: 1.4 },
    { d: 'M-15 15.2V18.6M-9 16V19.6M-3 16.4V20.2M3 16.4V20.2M9 16V19.6M15 15.2V18.6', stroke: 'wearShade', width: 1.6 },
    { d: 'M-12 22.4V26M-4 23V26.6M4 23V26.6M12 22.4V26', stroke: 'spark', width: 1.8 },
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
    { d: 'M-27 0V36M-20.6 0V36M20.6 0V36M27 0V36M-13 19V36M-6.4 22V36M6.4 22V36M13 19V36', stroke: 'paper', width: 2.4 },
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
    { d: 'M-36 -6H-19.4L-17.2 8Q-12 9.6 -8 12L0 15.6L8 12Q12 9.6 17.2 8L19.4 -6H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M9 36Q24 26 28 8L36 6V36Z', fill: 'wearShade', opacity: 0.6 },
    { d: 'M-11 36V26.4Q-10.4 22.4 0 22.2Q10.4 22.4 11 26.4V36Z', fill: 'wearShade', stroke: 'outline', width: 1.2 },
    {
      d: 'M-19.4 -6L-17.2 8Q-12 9.6 -8 12L-11.4 16.6Q-21 12.4 -25 -6Z' + 'M19.4 -6L17.2 8Q12 9.6 8 12L11.4 16.6Q21 12.4 25 -6Z',
      fill: 'wearShade',
      stroke: 'outline',
      width: 1.2,
    },
    { d: 'M-4.4 14.4Q-4.8 17.4 -5.4 20.4M4.4 14.4Q4.8 17.4 5.4 20.4', stroke: 'outline', width: 1.4 },
    { d: circle(-5.5, 20.6, 1.3) + circle(5.5, 20.6, 1.3), fill: 'outline' },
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
  // body: an angel's soft white robe: a straight neckline with a gold-edged
  // keyhole notch, soft vertical folds, and a gold rope belt knotted at the middle.
  toga: [
    { d: 'M-36 0H-18Q-17 7 -12 9.6H-3.6L0 15L3.6 9.6H12Q17 7 18 0H36V36H-36Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M12 36Q24 28 27 8L36 4V36Z', fill: 'fxGrey', opacity: 0.25 },
    { d: 'M-14 21.6Q-15.4 28 -14 36M-6 22.4V36M6 22.4V36M14 21.6Q15.4 28 14 36M-20 4Q-22 10 -21 18M20 4Q22 10 21 18', stroke: 'fxGrey', width: 1.3, opacity: 0.7 },
    { d: 'M-12 9.6H-3.6L0 15L3.6 9.6H12', stroke: 'outline', width: 4.2 },
    { d: 'M-12 9.6H-3.6L0 15L3.6 9.6H12', stroke: 'fxGold', width: 2.2 },
    { d: 'M-36 18.6Q0 21.4 36 18.6', stroke: 'outline', width: 4.6 },
    { d: 'M-36 18.6Q0 21.4 36 18.6', stroke: 'fxGold', width: 2.6 },
    { d: 'M-1 21.4L-2.8 27M1 21.4L2.8 27', stroke: 'outline', width: 3.4 },
    { d: 'M-1 21.4L-2.8 27M1 21.4L2.8 27', stroke: 'fxGold', width: 1.6 },
    { d: circle(0, 20.4, 2.1), fill: 'fxGold', stroke: 'outline', width: 1 },
  ],
  // body: a superhero's bright suit with a high straight neckline, shoulder
  // stripes, a big gold shield on the chest with a star inside, and a gold belt.
  heroSuit: [
    { d: 'M-36 0L-17 9H17L36 0V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M16 36Q22 26 26 12L36 8V36Z', fill: 'wearShade' },
    { d: 'M-36 9Q-27 7.6 -19.6 3.6M36 9Q27 7.6 19.6 3.6', stroke: 'wearShade', width: 1.6 },
    { d: 'M-36 22.8H36V24.8H-36Z', fill: 'spark', stroke: 'outline', width: 0.9 },
    { d: 'M-11 10.4H11V17.6Q11 22.8 0 25.8Q-11 22.8 -11 17.6Z', fill: 'spark', stroke: 'outline', width: 1.4 },
    { d: star(5, 6.2, 2.6, -90, 0, 17.6), fill: 'wear', stroke: 'outline', width: 0.9 },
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
      d: 'M-36 14.4H36V18.6H-36ZM-36 21.2H36V25.4H-36Z',
      fill: 'fxGold',
      stroke: 'outline',
      width: 1,
    },
    { d: 'M-36 16.5H36M-36 23.3H36', stroke: 'fxWhite', width: 1.4 },
    { d: 'M0 14.6V36', stroke: 'outline', width: 1.2 },
  ],
  // body: a farmer's blue denim dungarees over a shirt: a bib with a pocket, two
  // straps over the shoulders with gold buttons, and a stitched waistband.
  overalls: [
    { d: 'M-36 0L-17 8.5H17L36 0V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-34 0V36M-28 0V36M-22 3V36M22 3V36M28 0V36M34 0V36', stroke: 'wearShade', width: 1.6, opacity: 0.8 },
    { d: OVERALLS, fill: 'fxBlue', stroke: 'outline', width: 1.3 },
    { d: OVERALLS, fill: 'fxBlack', opacity: 0.42 },
    { d: 'M14 36Q20 26 24 17H36V36Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-5 16.6H5V22.6Q0 24.4 -5 22.6Z', stroke: 'outline', width: 1.1 },
    { d: 'M-5 16.6H5V22.6Q0 24.4 -5 22.6ZM-36 18.6H-10M10 18.6H36M-7.6 12.6V36M7.6 12.6V36', stroke: 'spark', width: 0.8, opacity: 0.9 },
    { d: circle(-7.4, 13.2, 2.1) + circle(7.4, 13.2, 2.1), fill: 'spark', stroke: 'outline', width: 0.9 },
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
    { d: splat(-10, 17.6, 5.6, 6, 10) + circle(-2.6, 13.6, 1.3), fill: 'fxBlue', stroke: 'outline', width: 1 },
    { d: splat(3.4, 20.6, 4.6, 5, 40), fill: 'fxGold', stroke: 'outline', width: 1 },
    { d: splat(-5.4, 25, 3.2, 5, 75), fill: 'fxGreen', stroke: 'outline', width: 1 },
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
  // body: a chunky knitted jumper with a thick scarf wrapped round the neck,
  // knotted to one side, its striped end hanging down the front; cable braids
  // below. The scarf is dark knit so nothing light sits under the eyes, and the
  // knot and hanging end break its curve so it never reads as a grin.
  jumper: [
    { d: 'M-36 0H-18Q-17 7 -12 9Q0 11.4 12 9Q17 7 18 0H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M11 36Q24 28 27 8L36 4V36Z', fill: 'wearShade', opacity: 0.6 },
    { d: cable(-6, 17, 3) + cable(-15, 15.4, 2), stroke: 'wearShade', width: 1.5 },
    {
      d: 'M-21 -1Q-18.6 8.6 -12 10Q0 12.4 12 10Q18.6 8.6 21 -1L25 1Q23.6 10.4 13.6 14.6Q0 17.4 -13.6 14.6Q-23.6 10.4 -25 1Z',
      fill: 'wearShade',
      stroke: 'outline',
      width: O,
    },
    { d: 'M-21 -1Q-18.6 8.6 -12 10Q0 12.4 12 10Q18.6 8.6 21 -1L25 1Q23.6 10.4 13.6 14.6Q0 17.4 -13.6 14.6Q-23.6 10.4 -25 1Z', fill: 'fxBlack', opacity: 0.22 },
    { d: 'M-23 2.6Q-21 10 -13 12.4Q0 15 13 12.4Q21 10 23 2.6', stroke: 'wear', width: 1.1, opacity: 0.6 },
    { d: 'M4.6 15Q5.6 21 4.4 26.6L13 25.8Q13.8 20 11.6 14.4Z', fill: 'wearShade', stroke: 'outline', width: O },
    { d: 'M5.2 19.4H12.4M5 23.2H12.8', stroke: 'wearAccent', width: 2.2 },
    { d: 'M3.6 14.2Q3.6 10.8 8 10.8Q12.4 10.8 12.4 14.2Q12.4 17.6 8 17.6Q3.6 17.6 3.6 14.2Z', fill: 'wearShade', stroke: 'outline', width: 1.3 },
    { d: 'M3.6 14.2Q3.6 10.8 8 10.8Q12.4 10.8 12.4 14.2Q12.4 17.6 8 17.6Q3.6 17.6 3.6 14.2Z', fill: 'fxBlack', opacity: 0.22 },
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
  // leaves, with a gold gem at the middle of the collar. The pink is `love`, which
  // each palette keeps apart from its body (pale on rose).
  petalDress: [
    { d: petal(-24, 6, 9, 28) + petal(-8, 9.6, 8.6, 27) + petal(8, 9.6, 8.6, 27) + petal(24, 6, 9, 28), fill: 'love', stroke: 'outline', width: 1.1 },
    { d: petal(-24, 6, 9, 28) + petal(-8, 9.6, 8.6, 27) + petal(8, 9.6, 8.6, 27) + petal(24, 6, 9, 28), fill: 'fxPurple', opacity: 0.35 },
    { d: petal(-15, 10, 8.4, 26) + petal(0, 11, 8.4, 26) + petal(15, 10, 8.4, 26), fill: 'love', stroke: 'outline', width: 1.1 },
    { d: 'M-15 13Q-16 20 -15 30M0 14Q-1 21 0 31M15 13Q14 20 15 30', stroke: 'fxPurple', width: 1, opacity: 0.45 },
    {
      d: 'M-15.32 14.43Q-11.34 16.59 -9.68 12.37Q-13.66 10.21 -15.32 14.43ZM-8.32 12.37Q-6.66 16.59 -2.68 14.43Q-4.34 10.21 -8.32 12.37ZM2.68 14.43Q6.66 16.59 8.32 12.37Q4.34 10.21 2.68 14.43ZM9.68 12.37Q11.34 16.59 15.32 14.43Q13.66 10.21 9.68 12.37Z',
      fill: 'leaf',
      stroke: 'outline',
      width: 0.9,
    },
    { d: circle(0, 13.4, 1.4), fill: 'spark', stroke: 'outline', width: 0.8 },
  ],
  // body: a black biker jacket zipped up: wide notched grey lapels with silver
  // snaps, the silver zip running off-centre down to the left, a zipped pocket
  // and a leather sheen. No shirt front, so it never reads as a dinner jacket.
  leatherJacket: [
    { d: 'M-36 -1L-17 8.5H17L36 -1V36H-36Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M6.4 11L-3.4 36', stroke: 'outline', width: 3.4 },
    { d: 'M6.4 11L-3.4 36', stroke: 'metal', width: 1.4 },
    {
      d: 'M-3.6 8.5L-18.2 8.5L-17 18.6L-11.4 15.2L-5.6 17Z' + 'M9.4 8.5L18.2 8.5L16.6 17.6L11.6 14.4L7.4 15.8Z',
      fill: 'fxGrey',
      stroke: 'outline',
      width: 1.2,
    },
    {
      d: 'M-3.6 8.5L-18.2 8.5L-17 18.6L-11.4 15.2L-5.6 17Z' + 'M9.4 8.5L18.2 8.5L16.6 17.6L11.6 14.4L7.4 15.8Z',
      fill: 'fxBlack',
      opacity: 0.3,
    },
    { d: 'M-24.4 21.4L-14.4 17.8', stroke: 'outline', width: 2.8 },
    { d: 'M-24.4 21.4L-14.4 17.8', stroke: 'metal', width: 1.2 },
    { d: 'M-25.4 9Q-24.4 17 -20 24.4M22.8 22Q24.6 17 25 11M8 21Q10 26 9.4 32', stroke: 'fxWhite', width: 1.2, opacity: 0.35 },
    { d: circle(-13.6, 15.2, 1.1) + circle(13.4, 13.6, 1.1) + circle(5.4, 13.4, 1.5), fill: 'metal', stroke: 'outline', width: 0.7 },
  ],
  // body: a bright orange holiday shirt worn open at the neck: two broad pointed
  // camp-collar flaps, round-petalled flowers (two white, one pink) with gold
  // middles, leaves and two buttons. The open V shows the body, not a light tee.
  hawaiianShirt: [
    { d: 'M-36 -1L-17 8.5H-6L0 19.4L6 8.5H17L36 -1V36H-36Z', fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M2 21L6 8.5H17L36 -1V36H12Q14 26 2 21Z', fill: 'fxRed', opacity: 0.16 },
    { d: petal(-10.6, 19.4, 2.8, 7) + petal(6.6, 24, 2.6, 6.4) + petal(21.4, 12.6, 2.6, 6.4), fill: 'leaf', stroke: 'outline', width: 0.9 },
    { d: blossom(-17.4, 15.6, 5.2) + blossom(13.6, 19.4, 4.8), fill: 'paper', stroke: 'outline', width: 0.9 },
    { d: blossom(-4.4, 25.4, 3.6), fill: 'fxPink', stroke: 'outline', width: 0.9 },
    { d: circle(-17.4, 15.6, 1.6) + circle(13.6, 19.4, 1.5) + circle(-4.4, 25.4, 1.1), fill: 'fxGold', stroke: 'outline', width: 0.7 },
    { d: 'M-6 8.5L-18 8.2L-15.6 17.6L-2.8 13.6Z' + 'M6 8.5L18 8.2L15.6 17.6L2.8 13.6Z', fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    { d: 'M-6 8.5L-18 8.2L-15.6 17.6L-2.8 13.6Z' + 'M6 8.5L18 8.2L15.6 17.6L2.8 13.6Z', fill: 'fxGold', opacity: 0.4 },
    { d: circle(0, 22.6, 1) + circle(0, 27, 1), fill: 'paper', stroke: 'outline', width: 0.7 },
  ],
  // body: a wear-coloured kimono with straight white collar bands crossing left
  // over right (the top one runs on down into the sash, the other stops under it),
  // and a wide gold sash with a cord and a small tie.
  kimono: [
    { d: 'M-36 -1L-17 8.5H-11L0 16.6L11 8.5H17L36 -1V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M2 17L11 8.5H17L36 -1V36H12Q12 24 2 17Z', fill: 'wearShade' },
    { d: 'M-12.6 8.6L-1.6 16.2', stroke: 'outline', width: 4.6 },
    { d: 'M-12.6 8.6L-1.6 16.2', stroke: 'paper', width: 2.6 },
    { d: 'M12.6 8.6L-5.6 19.8', stroke: 'outline', width: 4.6 },
    { d: 'M12.6 8.6L-5.6 19.8', stroke: 'paper', width: 2.6 },
    { d: 'M-36 17.8Q0 20.4 36 17.8V25.4Q0 28 -36 25.4Z', fill: 'spark', stroke: 'outline', width: 1.2 },
    { d: 'M-36 21.6Q0 24.2 36 21.6', stroke: 'wearAccent', width: 1.4 },
    { d: 'M-36 21.6Q0 24.2 36 21.6', stroke: 'outline', width: 0.5, opacity: 0.6 },
    { d: 'M5.6 20.4L10.4 21.8L9.6 25.4L5 24.2Z', fill: 'wearAccent', stroke: 'outline', width: 1 },
  ],
  // body: an orange training suit with its front flap crossing over a dark blue
  // undershirt, a dark blue belt with a square knot and two tails, and a plain
  // round white badge on the chest.
  martialGi: [
    { d: 'M-36 -1L-17 8.5H17L36 -1V36H-36Z', fill: 'fxOrange', stroke: 'outline', width: O },
    { d: 'M-9 8.5H9L0 19Z', fill: 'fxBlue', stroke: 'outline', width: 1 },
    { d: 'M-9 8.5H9L0 19Z', fill: 'fxBlack', opacity: 0.45 },
    { d: 'M9 8.5L13.4 8.5L-1.4 21.4L-4.4 19.6Z', fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    { d: 'M2 20.4L13.4 8.5H17L36 -1V36H12Q14 26 2 20.4Z', fill: 'fxBrown', opacity: 0.22 },
    { d: 'M-36 20.6Q0 23 36 20.6V25Q0 27.4 -36 25Z', fill: 'fxBlue', stroke: 'outline', width: 1.1 },
    { d: 'M-36 20.6Q0 23 36 20.6V25Q0 27.4 -36 25Z', fill: 'fxBlack', opacity: 0.45 },
    { d: 'M-2.2 24.8L-5.4 31.4M2.2 24.8L4.6 31.6', stroke: 'outline', width: 3.6 },
    { d: 'M-2.2 24.8L-5.4 31.4M2.2 24.8L4.6 31.6', stroke: 'fxBlue', width: 1.8 },
    { d: 'M-3 20.8H3V26.4H-3Z', fill: 'fxBlue', stroke: 'outline', width: 1.1 },
    { d: circle(-15.4, 15, 3.9), fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: circle(-15.4, 15, 2.5), stroke: 'fxOrange', width: 0.9, opacity: 0.8 },
  ],
  // body: a black cloak with a high grey-lined collar standing up at the sides of
  // the face, two red clouds outlined in white, each with a curl, and a centre seam.
  cloudCloak: [
    { d: 'M-36 -3L-21 -3L-17 8.5H17L21 -3L36 -3V36H-36Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-17 8.5L-21 -5.4L-27.4 -2.6L-25 10.6Z' + 'M17 8.5L21 -5.4L27.4 -2.6L25 10.6Z', fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M-17 8.5L-21 -5.4L-27.4 -2.6L-25 10.6Z' + 'M17 8.5L21 -5.4L27.4 -2.6L25 10.6Z', fill: 'fxBlack', opacity: 0.5 },
    { d: 'M-17 8.5L-21 -5.4M17 8.5L21 -5.4', stroke: 'fxGrey', width: 1.4 },
    { d: 'M0 8.5V36', stroke: 'fxGrey', width: 1.1, opacity: 0.8 },
    {
      d:
        'M-19.6 16.8A3 3 0 0 1 -17.8 11.6A4.4 4.4 0 0 1 -10 10.4A3.8 3.8 0 0 1 -5 14.2A2.6 2.6 0 0 1 -5.6 16.8Z' +
        'M1.6 23.6A3 3 0 0 1 3.4 18.4A4.4 4.4 0 0 1 11.2 17.2A3.8 3.8 0 0 1 16.2 21A2.6 2.6 0 0 1 15.6 23.6Z',
      fill: 'fxRed',
      stroke: 'paper',
      width: 1.4,
    },
    { d: 'M-14 15.2Q-13.6 13 -11.4 13.4M7.2 22Q7.6 19.8 9.8 20.2', stroke: 'paper', width: 0.9 },
  ],
  // body: an open jacket of green and black squares hanging straight down either
  // side, over a dark uniform with a V collar, two gold buttons and a white belt.
  checkHaori: [
    { d: 'M-36 -1L-17 8.5H17L36 -1V36H-36Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-36 -1L-17 8.5H17L36 -1V36H-36Z', fill: 'fxBlack', opacity: 0.6 },
    { d: 'M-36 21.4H36V25.6H-36Z', fill: 'paper', stroke: 'outline', width: 1 },
    { d: 'M-36 -1L-17 8.5H-8.4L-6 36H-36Z' + 'M36 -1L17 8.5H8.4L6 36H36Z', fill: 'fxBlack' },
    { d: checks(-37.2, 8.5, -8, 36, 5.8) + checks(8.4, 8.5, 37.6, 36, 5.8), fill: 'fxGreen' },
    { d: 'M-8.4 8.5L-6 36M8.4 8.5L6 36', stroke: 'fxBlack', width: 1.6 },
    { d: 'M-36 -1L-17 8.5H-8.4L-6 36M36 -1L17 8.5H8.4L6 36', stroke: 'outline', width: 1.2 },
    { d: 'M-4.6 8.5L0 12.4L4.6 8.5', stroke: 'fxGrey', width: 1.2 },
    { d: circle(0, 15.4, 1.1) + circle(0, 19.4, 1.1), fill: 'spark', stroke: 'outline', width: 0.7 },
  ],
  // body: sci-fi armour: a cream chest plate with a deep V neck over a dark navy
  // bodysuit, a centre seam and two side lines (no bands across, which read as
  // teeth), and big rounded gold shoulder guards at the sides.
  battleArmour: [
    { d: 'M-36 -4L-19 -2.5L-17 8.5H17L19 -2.5L36 -4V36H-36Z', fill: 'fxBlue', stroke: 'outline', width: O },
    { d: 'M-36 -4L-19 -2.5L-17 8.5H17L19 -2.5L36 -4V36H-36Z', fill: 'fxBlack', opacity: 0.55 },
    { d: 'M-24 3.4Q-17 6 -11.4 8.5L0 18.6L11.4 8.5Q17 6 24 3.4L36 6V36H-36V6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M7 13.6L11.4 8.5Q17 6 24 3.4L36 6V36H10Q15 24 7 13.6Z', fill: 'fxGold', opacity: 0.22 },
    { d: 'M0 18.6V36M-15.4 17.4Q-12.6 22.6 -9.4 25.4M15.4 17.4Q12.6 22.6 9.4 25.4', stroke: 'outline', width: 1.1, opacity: 0.55 },
    { d: 'M-36 -7.6Q-25 -10 -18.6 -3.6Q-16.4 4.4 -20.4 12.6Q-28 16.4 -36 14.6Z', fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M36 -7.6Q25 -10 18.6 -3.6Q16.4 4.4 20.4 12.6Q28 16.4 36 14.6Z', fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M-21.6 -3Q-20 3 -22.4 9.6', stroke: 'fxWhite', width: 1.4, opacity: 0.6 },
    { d: 'M21.4 -2.4Q20 3 22 9.6', stroke: 'fxOrange', width: 1.6, opacity: 0.7 },
  ],
  // body: a sleek close-fitting pilot suit in the wear colour with black side
  // panels curving in to the waist, a small V yoke at the neck, white shoulder
  // pods with a stripe, thin panel lines and a round green gem on the chest.
  pilotSuit: [
    { d: 'M-36 -1L-17 8.5H17L36 -1V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-36 -1L-17 8.5Q-9.6 19 -10.4 36H-36Z' + 'M36 -1L17 8.5Q9.6 19 10.4 36H36Z', fill: 'fxBlack', stroke: 'outline', width: 1.1 },
    { d: 'M-12.6 8.5H12.6L0 14.4Z', fill: 'wearShade', stroke: 'outline', width: 1.1 },
    { d: 'M-5 24.6Q0 26.4 5 24.6M-15.4 12.6Q-11 16 -12 24M15.4 12.6Q11 16 12 24', stroke: 'wearShade', width: 1 },
    { d: 'M-36 1.6Q-24.6 0 -19.8 5.6Q-18 11 -20.8 16.4Q-28.6 18.6 -36 16.6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M36 1.6Q24.6 0 19.8 5.6Q18 11 20.8 16.4Q28.6 18.6 36 16.6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-21 8.4Q-22 11.4 -22.6 14.4M21 8.4Q22 11.4 22.6 14.4', stroke: 'wear', width: 1.8 },
    { d: circle(0, 19.4, 4.4), fill: 'metal', stroke: 'outline', width: 1 },
    { d: circle(0, 19.4, 3.2), fill: 'fxGreen', stroke: 'outline', width: 0.8 },
    { d: glint(-1.2, 17.8, 1.5), fill: 'paper' },
  ],
  // body: a dark school jacket buttoned to the throat: a stand-up collar closed at the
  // neck with a gold clasp, rising at the sides, and a row of big gold buttons down the
  // front. The collar is a dark band in two halves, so no pale bar sits under the eyes.
  schoolJacket: [
    { d: 'M-36 -6L-19.4 0.6L-16.4 8.5H16.4L19.4 0.6L36 -6V36H-36Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-25.4 4Q-25 13 -20.6 20.4M21.6 19.6Q24.6 13 25.2 5', stroke: 'fxWhite', width: 1.4, opacity: 0.3 },
    { d: 'M-19.4 0.6L-26 -1.6M19.4 0.6L26 -1.6', stroke: 'outline', width: 1.1, opacity: 0.8 },
    {
      d: 'M-0.9 8.5H-16.4L-19.4 0.6L-21.6 1.8Q-20.6 9 -18.4 13.6Q-9 14.4 -2.2 13.8Q-0.9 11.6 -0.9 8.5Z' + 'M0.9 8.5H16.4L19.4 0.6L21.6 1.8Q20.6 9 18.4 13.6Q9 14.4 2.2 13.8Q0.9 11.6 0.9 8.5Z',
      fill: 'fxBlack',
      stroke: 'outline',
      width: 1.4,
    },
    { d: 'M-18 12.4Q-9 13.2 -2.6 12.6M18 12.4Q9 13.2 2.6 12.6M-17 8.6L-19.8 1.4M17 8.6L19.8 1.4', stroke: 'fxGrey', width: 1, opacity: 0.85 },
    { d: 'M-1.9 9H1.9V12.6H-1.9Z', fill: 'fxGold', stroke: 'outline', width: 0.9 },
    { d: 'M0 13.8V36', stroke: 'outline', width: 1.2 },
    { d: circle(0, 16.6, 1.9) + circle(0, 20.6, 1.9) + circle(0, 24.6, 1.9), fill: 'fxGold', stroke: 'outline', width: 0.9 },
    { d: circle(-0.6, 16, 0.6) + circle(-0.6, 20, 0.6), fill: 'fxWhite', opacity: 0.8 },
  ],
  // body: a short tan field jacket zipped part way over a dark olive tee: a pointed collar, two flapped
  // chest pockets with buttons, strapped shoulders and a stitched placket down the middle.
  fieldJacket: [
    { d: 'M-36 -4L-19.4 0.6L-16.4 8.5H16.4L19.4 0.6L36 -4V36H-36Z', fill: 'woodLight', stroke: 'outline', width: O },
    { d: 'M9 36Q19 26 21.6 9L36 4V36Z', fill: 'wood', opacity: 0.45 },
    { d: 'M-7 8.5H7L0 15.8Z', fill: 'fxGreen', stroke: 'outline', width: 1 },
    { d: 'M-7 8.5H7L0 15.8Z', fill: 'fxBlack', opacity: 0.6 },
    {
      d: 'M-6.8 8.4L-17 8.4L-15 17.4L-1.6 15Z' + 'M6.8 8.4L17 8.4L15 17.4L1.6 15Z',
      fill: 'wood',
      stroke: 'outline',
      width: 1.2,
    },
    { d: 'M0 15.8V36', stroke: 'outline', width: 1.3 },
    { d: 'M1.6 17V36', stroke: 'fxBrown', width: 0.8, opacity: 0.6 },
    {
      d: 'M-14.6 18.4H-5.4L-5.6 21.6L-10 22.8L-14.4 21.6Z' + 'M14.6 18.4H5.4L5.6 21.6L10 22.8L14.4 21.6Z',
      fill: 'wood',
      stroke: 'outline',
      width: 1.1,
    },
    { d: 'M-14.2 21.8V26M-5.8 21.8V26M14.2 21.8V26M5.8 21.8V26', stroke: 'fxBrown', width: 1 },
    { d: circle(-10, 21.2, 1) + circle(10, 21.2, 1), fill: 'fxBrown', stroke: 'outline', width: 0.7 },
    {
      d: 'M-28 -2.4L-19.8 1.4L-20.6 4.8L-28.6 1.2Z' + 'M28 -2.4L19.8 1.4L20.6 4.8L28.6 1.2Z',
      fill: 'wood',
      stroke: 'outline',
      width: 1.1,
    },
  ],
  // body: a sleeveless sports jersey with a deep V neck, contrast trim round the arms and
  // a big number 7 on the chest. The neck trim is dark, so no pale V sits under the eyes.
  jersey: [
    { d: 'M-20.6 8L-9.4 8L0 16L9.4 8L20.6 8Q24 14 22 20V36H-22V20Q-24 14 -20.6 8Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M12 36Q19 27 21.6 13L36 10V36Z', fill: 'wearShade', opacity: 0.55 },
    { d: 'M-8.8 8.8L0 16.4L8.8 8.8', stroke: 'wearShade', width: 2.8 },
    { d: 'M-20.4 8.6Q-23.6 14 -21.8 20.6M20.4 8.6Q23.6 14 21.8 20.6', stroke: 'outline', width: 4 },
    { d: 'M-20.4 8.6Q-23.6 14 -21.8 20.6M20.4 8.6Q23.6 14 21.8 20.6', stroke: 'wearAccent', width: 2.2 },
    { d: 'M-4.4 17.4H4.4L-1.2 26.4', stroke: 'outline', width: 4.4 },
    { d: 'M-4.4 17.4H4.4L-1.2 26.4', stroke: 'paper', width: 2.4 },
  ],
  // body: a school blazer: wide lapels meeting at one button, a white shirt in the V with
  // a striped tie, a breast-pocket welt and a sheen down one side.
  blazer: [
    { d: 'M-36 -3L-19 1L-16.6 8.5H16.6L19 1L36 -3V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M10 36Q19 27 22 10L36 5V36Z', fill: 'wearShade', opacity: 0.5 },
    { d: 'M-8.6 8.5H8.6L0 20.4Z', fill: 'paper', stroke: 'outline', width: 1 },
    { d: 'M-2.4 9.2H2.4L1.8 12.4H-1.8ZM-1.8 12.4H1.8L2.6 17.8L0 20L-2.6 17.8Z', fill: 'fxBlue', stroke: 'outline', width: 0.9 },
    { d: 'M-1.8 14.6L2.2 13.2M-2.4 17.6L2.4 15.8', stroke: 'paper', width: 1 },
    {
      d: 'M-8.6 8.5L0 20.4L-1.4 21.6L-9 18.4L-14.2 13.6L-11.4 12.4L-16.6 8.5Z' + 'M8.6 8.5L0 20.4L1.4 21.6L9 18.4L14.2 13.6L11.4 12.4L16.6 8.5Z',
      fill: 'wearShade',
      stroke: 'outline',
      width: 1.2,
    },
    { d: 'M0 21.6V36', stroke: 'outline', width: 1.2 },
    { d: circle(-1.6, 23.6, 1.7), fill: 'spark', stroke: 'outline', width: 0.9 },
    { d: 'M-21.4 16.6L-14.6 15.8', stroke: 'outline', width: 1.4 },
  ],
  // body: a shiny yellow rain slicker: its hood folded down behind the neck and showing at
  // both shoulders, a pointed collar, a storm flap down the front fastened with dark
  // toggles, and glossy streaks.
  raincoat: [
    { d: 'M-36 -3L-19.4 0.6L-16.6 8.5H16.6L19.4 0.6L36 -3V36H-36Z', fill: 'fxGold', stroke: 'outline', width: O },
    { d: 'M9 36Q19 26 21.6 10L36 6V36Z', fill: 'fxOrange', opacity: 0.4 },
    {
      d: 'M-16.6 8.5Q-17.4 -1 -22.6 -6.4Q-27.6 -6 -29 -1Q-25.6 4 -23.4 11.4Z' + 'M16.6 8.5Q17.4 -1 22.6 -6.4Q27.6 -6 29 -1Q25.6 4 23.4 11.4Z',
      fill: 'fxGold',
      stroke: 'outline',
      width: 1.3,
    },
    { d: 'M-17.4 4Q-19.4 -2 -22.6 -4.4Q-21 2 -20.2 9.6Z' + 'M17.4 4Q19.4 -2 22.6 -4.4Q21 2 20.2 9.6Z', fill: 'fxOrange', opacity: 0.6 },
    { d: 'M1.2 8.5H7.2V36H1.2Z', fill: 'fxGold', stroke: 'outline', width: 1.1 },
    {
      d: 'M-1 8.4L-16.6 8.4L-13.4 16.4L-3.2 13.6Z' + 'M1 8.4L16.6 8.4L13.4 16.4L3.2 13.6Z',
      fill: 'fxGold',
      stroke: 'outline',
      width: 1.2,
    },
    { d: 'M-2.6 16.6L4.2 18.2M-2.6 22L4.2 23.6', stroke: 'outline', width: 1 },
    { d: 'M2.4 15.4H8.6V18.4H2.4ZM2.4 20.8H8.6V23.8H2.4Z', fill: 'wood', stroke: 'outline', width: 0.9 },
    { d: 'M-24.6 8Q-23.4 14 -20 19.4M-14 18Q-12.6 21 -10.6 23', stroke: 'fxWhite', width: 1.6, opacity: 0.55 },
  ],
  // body: an open knitted cardigan over a white shirt: ribbed bands down both edges, a row
  // of buttons on one band and knit ribs down the sides.
  cardigan: [
    { d: 'M-36 -2H-18L-11 8.5L0 30L11 8.5L18 -2H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-34 -2V36M-28.4 -2V36M-22.8 0V36M34 -2V36M28.4 -2V36M22.8 0V36', stroke: 'wearShade', width: 1.4, opacity: 0.7 },
    { d: 'M10 36Q16 28 17 14L36 8V36Z', fill: 'wearShade', opacity: 0.4 },
    { d: 'M-11 8.5H11L0 30Z', fill: 'paper', stroke: 'outline', width: 1 },
    { d: 'M0 14.6V30', stroke: 'fxGrey', width: 1, opacity: 0.8 },
    { d: circle(0, 17.4, 0.8) + circle(0, 21.6, 0.8), fill: 'fxGrey' },
    { d: 'M-12.8 8.2L-1.6 31M12.8 8.2L1.6 31', stroke: 'outline', width: 5.2 },
    { d: 'M-12.8 8.2L-1.6 31M12.8 8.2L1.6 31', stroke: 'wearShade', width: 3.2 },
    { d: circle(11, 12.4, 1.4) + circle(8.8, 16.9, 1.4) + circle(6.6, 21.4, 1.4), fill: 'wearAccent', stroke: 'outline', width: 0.8 },
  ],
  // body: a padded winter jacket in puffy quilted rolls, a funnel collar standing up at the
  // sides with its lining showing, and a silver zip up the front.
  pufferCoat: [
    { d: 'M-36 -6H-24Q-17.4 -1 -16.6 8.5H16.6Q17.4 -1 24 -6H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M8 36Q18 27 21 12L36 7V36Z', fill: 'wearShade', opacity: 0.45 },
    {
      d: 'M-36 13.4Q-18 16.6 0 14Q18 16.6 36 13.4M-36 19.4Q-18 22.6 0 20Q18 22.6 36 19.4M-36 25.4Q-18 28.6 0 26Q18 28.6 36 25.4',
      stroke: 'wearShade',
      width: 3.2,
    },
    {
      d: 'M-36 13.4Q-18 16.6 0 14Q18 16.6 36 13.4M-36 19.4Q-18 22.6 0 20Q18 22.6 36 19.4M-36 25.4Q-18 28.6 0 26Q18 28.6 36 25.4',
      stroke: 'outline',
      width: 1.1,
      opacity: 0.7,
    },
    { d: 'M-30 10.4Q-18 12.4 -4 11.2M-26 16.4Q-14 18.8 -4 17.6M26 16.4Q14 18.8 4 17.6M30 10.4Q18 12.4 4 11.2', stroke: 'fxWhite', width: 1.4, opacity: 0.28 },
    {
      d: 'M-16.6 8.5Q-17.4 -1 -24 -6Q-28.4 -5.4 -29.6 -1.4Q-24 2 -21.4 10.6Z' + 'M16.6 8.5Q17.4 -1 24 -6Q28.4 -5.4 29.6 -1.4Q24 2 21.4 10.6Z',
      fill: 'wear',
      stroke: 'outline',
      width: 1.3,
    },
    { d: 'M-18 6Q-19.4 -1 -23.6 -4.4Q-21.6 1 -20.6 8.8Z' + 'M18 6Q19.4 -1 23.6 -4.4Q21.6 1 20.6 8.8Z', fill: 'wearShade' },
    { d: 'M-16.6 8.6Q0 10.6 16.6 8.6', stroke: 'wearShade', width: 2.4 },
    { d: 'M0 9.4V36', stroke: 'outline', width: 3 },
    { d: 'M0 9.4V36', stroke: 'metal', width: 1.4 },
    { d: 'M-1.6 10.4H1.6V16H-1.6Z', fill: 'metal', stroke: 'outline', width: 0.9 },
  ],
  // body: a sleeveless training vest: two straps running up over the shoulders to the
  // body's edge, the body showing between them and outside them, a V neck with a dark trim
  // and contrast binding round the arm holes.
  tankTop: [
    {
      d: 'M-23.6 -3.4L-17.6 -3.4L-16.8 9L0 17L16.8 9L17.6 -3.4L23.6 -3.4Q19.2 5 19.4 11.6Q19.6 15.6 22.6 18L36 18V36H-36V18L-22.6 18Q-19.6 15.6 -19.4 11.6Q-19.2 5 -23.6 -3.4Z',
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    { d: 'M8 36Q15 28 17.4 19L22.6 18H36V36Z', fill: 'wearShade', opacity: 0.55 },
    { d: 'M-16.6 10.4L0 18.2L16.6 10.4', stroke: 'wearShade', width: 2.2 },
    { d: 'M-23.6 -3.4Q-19.2 5 -19.4 11.6Q-19.6 15.6 -22.6 18M23.6 -3.4Q19.2 5 19.4 11.6Q19.6 15.6 22.6 18', stroke: 'outline', width: 4.2 },
    { d: 'M-23.6 -3.4Q-19.2 5 -19.4 11.6Q-19.6 15.6 -22.6 18M23.6 -3.4Q19.2 5 19.4 11.6Q19.6 15.6 22.6 18', stroke: 'wearAccent', width: 2.2 },
    { d: 'M-17.6 -3.4L-16.8 9M17.6 -3.4L16.8 9', stroke: 'wearShade', width: 1.6 },
  ],
  // body: a bright sleeveless team top with a V neck, a broad accent stripe slanting down
  // across the chest from one side with a thin dark one under it, and trim round the arms.
  // The stripe slants and sits low, so no pale bar lies under the eyes.
  cheerTop: [
    { d: 'M-20.6 8L-9.4 8L0 15.4L9.4 8L20.6 8Q24 14 22 20V36H-22V20Q-24 14 -20.6 8Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M12 36Q19 27 21.6 13L36 10V36Z', fill: 'wearShade', opacity: 0.55 },
    { d: 'M-26 4H-17.6L12 40H3.6Z', fill: 'wearAccent', stroke: 'outline', width: 1.1 },
    { d: 'M-14.4 4L15.2 40', stroke: 'wearShade', width: 2 },
    { d: 'M-8.8 8.8L0 15.8L8.8 8.8', stroke: 'wearShade', width: 2.6 },
    { d: 'M-20.4 8.6Q-23.6 14 -21.8 20.6M20.4 8.6Q23.6 14 21.8 20.6', stroke: 'outline', width: 4 },
    { d: 'M-20.4 8.6Q-23.6 14 -21.8 20.6M20.4 8.6Q23.6 14 21.8 20.6', stroke: 'wearShade', width: 2.2 },
  ],
  // body: a polo shirt: a soft fold-down collar with two points, a short placket with two
  // buttons, short sleeves with their seams and a shaded side.
  poloShirt: [
    { d: 'M-36 -2H-18L-16.6 8.5H16.6L18 -2H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-36 -2H-21Q-17.4 8 -20 18.4L-36 20Z' + 'M36 -2H21Q17.4 8 20 18.4L36 20Z', fill: 'wearShade', opacity: 0.55 },
    { d: 'M-21 -2Q-17.4 8 -20 18.4M21 -2Q17.4 8 20 18.4', stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: 'M-24.8 14Q-22.6 15.6 -21.4 19.6M24.8 14Q22.6 15.6 21.4 19.6', stroke: 'wearShade', width: 2 },
    { d: 'M-2.6 9H2.6V21.4H-2.6Z', fill: 'wearShade', stroke: 'outline', width: 1 },
    { d: circle(0, 16, 1.1) + circle(0, 19.4, 1.1), fill: 'wearAccent', stroke: 'outline', width: 0.7 },
    {
      d: 'M-16.6 8.4L-0.6 8.8L-5.4 15.8Q-13 14.6 -20.8 8.2L-18 -1Z' + 'M16.6 8.4L0.6 8.8L5.4 15.8Q13 14.6 20.8 8.2L18 -1Z',
      fill: 'wear',
      stroke: 'outline',
      width: 1.3,
    },
    { d: 'M-1.4 9.6L-5 14.2Q-11 13 -16.4 9.6Z' + 'M1.4 9.6L5 14.2Q11 13 16.4 9.6Z', fill: 'wearShade', opacity: 0.6 },
  ],
  // body: a long belted coat: a collar turned up at the sides, long notched lapels over a
  // dark jumper, a belt with a metal buckle, a button on each front and the opening below.
  longCoat: [
    { d: 'M-36 -3H-21L-16.6 8.5H16.6L21 -3H36V36H-36Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M8 36Q18 27 21.4 10L36 5V36Z', fill: 'wearShade', opacity: 0.5 },
    { d: 'M-10 8.5H10L0 19.6Z', fill: 'fxGrey', stroke: 'outline', width: 1 },
    { d: 'M-10 8.5H10L0 19.6Z', fill: 'fxBlack', opacity: 0.55 },
    {
      d: 'M-16.6 8.5L-21 -3L-26.4 -1.4L-22.6 11Z' + 'M16.6 8.5L21 -3L26.4 -1.4L22.6 11Z',
      fill: 'wearShade',
      stroke: 'outline',
      width: 1.2,
    },
    {
      d: 'M-10 8.5L0 19.6L-7.4 19.6L-15 14.6L-12.4 13L-16.6 8.5Z' + 'M10 8.5L0 19.6L7.4 19.6L15 14.6L12.4 13L16.6 8.5Z',
      fill: 'wearShade',
      stroke: 'outline',
      width: 1.2,
    },
    { d: 'M0 19.6V36', stroke: 'outline', width: 1.3 },
    { d: 'M-36 20.2Q0 21.4 36 20.2V23.8Q0 25 -36 23.8Z', fill: 'wearShade', stroke: 'outline', width: 1.1 },
    { d: 'M-3.4 19.6H3.4V25H-3.4Z', fill: 'metal', stroke: 'outline', width: 1 },
    { d: 'M-1.6 21.2H1.6V23.4H-1.6Z', fill: 'wearShade' },
    { d: circle(-11.8, 18, 1.4) + circle(11.8, 18, 1.4), fill: 'spark', stroke: 'outline', width: 0.8 },
  ],
});
