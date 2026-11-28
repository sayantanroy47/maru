/**
 * The wardrobe, face slot: things worn on the face, added with the outfits.
 * Glasses and the like are in `../../shapes.ts`.
 *
 * The origin is the point between the eyes, and the drawing is fitted to
 * them: it is drawn for eyes 8.8 either side of the origin, each about 7
 * wide and 16.4 tall. A mask that wraps the face (see `wraps` in
 * `../../wardrobe.ts`) is cut to the body's outline, so it is drawn past it.
 */
import { O, r2, spritePack } from '../../shape-kit';

/** One heart round an eye centred at `cx`: its dip well above the eye's top, its point well below its foot. */
const heart = (cx: number): string =>
  `M${cx} 12.4C${r2(cx - 4)} 9.4 ${r2(cx - 8.6)} 4.6 ${r2(cx - 8.6)} -1.6C${r2(cx - 8.6)} -7.6 ${r2(cx - 6)} -13.2 ${r2(cx - 3.2)} -13.2` +
  `C${r2(cx - 1.4)} -13.2 ${r2(cx - 0.4)} -12.4 ${cx} -11.4C${r2(cx + 0.4)} -12.4 ${r2(cx + 1.4)} -13.2 ${r2(cx + 3.2)} -13.2` +
  `C${r2(cx + 6)} -13.2 ${r2(cx + 8.6)} -7.6 ${r2(cx + 8.6)} -1.6C${r2(cx + 8.6)} 4.6 ${r2(cx + 4)} 9.4 ${cx} 12.4Z`;

const HEARTS = heart(-8.8) + heart(8.8);

/** A whisker drawn as a thin wedge: broad at the cheek (`x0`, `y0`), tapering to a point at `x1`, `y1`. */
const whisker = (x0: number, y0: number, x1: number, y1: number): string =>
  `M${x0} ${r2(y0 - 1.1)}L${x1} ${y1}L${x0} ${r2(y0 + 1.1)}Q${r2(x0 - Math.sign(x1 - x0) * 0.9)} ${y0} ${x0} ${r2(y0 - 1.1)}Z`;

export const WARDROBE_FACE = spritePack({
  // face: a curly chef's moustache just under the eyes, its tips curled up.
  moustache: [
    {
      d:
        'M0 13.5Q-4 11.1 -8 13.1Q-10.4 14.3 -10.6 11.1Q-10.8 9.3 -9.2 9.9Q-9.4 12.3 -7.6 15.3Q-4.4 17.7 0 16.1Z' +
        'M0 13.5Q4 11.1 8 13.1Q10.4 14.3 10.6 11.1Q10.8 9.3 9.2 9.9Q9.4 12.3 7.6 15.3Q4.4 17.7 0 16.1Z',
      fill: 'fxBlack',
    },
    { d: 'M-2.6 14.4Q-5 14.6 -7.2 13.4M2.6 14.4Q5 14.6 7.2 13.4', stroke: 'paper', width: 0.9, opacity: 0.6 },
  ],
  // face: a ninja's cloth mask over the lower face. Drawn past the body's edge; the clip trims it.
  ninjaMask: [
    { d: 'M-40 4L-30 4C-22 10.5 -10 10.5 0 10.5C10 10.5 22 10.5 30 4L40 4L40 40L-40 40Z', fill: 'fxBlack', stroke: 'outline', width: O },
    { d: 'M-40 4L-30 4C-22 10.5 -10 10.5 0 10.5C10 10.5 22 10.5 30 4L40 4L40 6.2L30 6.2C22 12.7 10 12.7 0 12.7C-10 12.7 -22 12.7 -30 6.2L-40 6.2Z', fill: 'fxGrey', opacity: 0.3 },
    { d: 'M-20 20Q-15 17 -11 19M11 19Q15 17 20 20M-8 25Q0 22 8 25', stroke: 'fxGrey', width: 1, opacity: 0.5 },
  ],
  // face: an eye patch over the left eye, on a strap that runs round the head.
  eyepatch: [
    { d: 'M-2.6 -7.4Q6 -15 17 -10M-15.2 -6.6Q-18.6 -5 -19 -1', stroke: 'fxBlack', width: 1.5 },
    { d: 'M-15.4 -7.6Q-9 -10.6 -2.4 -7.6Q-1.6 3 -8.9 10.6Q-16.2 3 -15.4 -7.6Z', fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: 'M-12.8 -5Q-10.4 -6.8 -7.4 -6.4', stroke: 'fxGrey', width: 0.9, opacity: 0.6 },
  ],
  // face: a superhero's gold domino mask: a band round the eyes, its outer
  // corners swept up and a peak over the nose. No eye-holes: the eyes sit on the
  // gold at their own size (a ring of body colour round them made them look big).
  heroMask: [
    {
      d:
        'M0 -7.4C-3.4 -9.8 -7.4 -10.6 -11.4 -10.4C-15 -10.2 -18.6 -12.4 -22.6 -17.4C-20.4 -10 -17.6 -4.4 -15.2 0.6' +
        'C-13.4 6.6 -10.8 9.2 -7.6 9.2C-4.6 9.2 -2.6 7.4 -1.4 5.8Q0 5 1.4 5.8C2.6 7.4 4.6 9.2 7.6 9.2C10.8 9.2 13.4 6.6 15.2 0.6' +
        'C17.6 -4.4 20.4 -10 22.6 -17.4C18.6 -12.4 15 -10.2 11.4 -10.4C7.4 -10.6 3.4 -9.8 0 -7.4Z',
      fill: 'spark',
      stroke: 'outline',
      width: 1.3,
    },
  ],
  // face: heart-shaped glasses: a big pink heart round each eye, its dip well clear of
  // the eye's top, pink-tinted lenses with a shine, and short arms to the sides.
  heartGlasses: [
    { d: HEARTS, fill: 'fxPink', opacity: 0.22 },
    { d: HEARTS + 'M-1 -3.4Q0 -5.6 1 -3.4M-17.2 -4.6L-21.4 -6.4M17.2 -4.6L21.4 -6.4', stroke: 'outline', width: 3.6 },
    { d: HEARTS + 'M-1 -3.4Q0 -5.6 1 -3.4M-17.2 -4.6L-21.4 -6.4M17.2 -4.6L21.4 -6.4', stroke: 'fxPink', width: 1.9 },
    { d: 'M-14.2 -7.6Q-13.4 -10.2 -10.8 -10.6M3.4 -7.6Q4.2 -10.2 6.8 -10.6', stroke: 'fxWhite', width: 1.1, opacity: 0.75 },
  ],
  // face: one sleek wraparound visor across both eyes: a tinted band, a bright top edge and an emitter at each end.
  cyberVisor: [
    { d: 'M-15.5 -7.5H15.5Q19 -7.5 19 -3.5Q19 0.5 16 4.5Q13.5 7.5 10.5 7.5H-10.5Q-13.5 7.5 -16 4.5Q-19 0.5 -19 -3.5Q-19 -7.5 -15.5 -7.5Z', fill: 'fxCyan', opacity: 0.3 },
    { d: 'M-15.5 -7.5H15.5Q19 -7.5 19 -3.5Q19 0.5 16 4.5Q13.5 7.5 10.5 7.5H-10.5Q-13.5 7.5 -16 4.5Q-19 0.5 -19 -3.5Q-19 -7.5 -15.5 -7.5Z', stroke: 'outline', width: 1 },
    { d: 'M-15.5 -7.5H15.5', stroke: 'fxCyan', width: 1.4 },
    { d: 'M-20.6 -2.6H-17.6V1.4H-20.6ZM17.6 -2.6H20.6V1.4H17.6Z', fill: 'metal', stroke: 'outline', width: 1 },
  ],
  // face: three bold whisker marks on each cheek, tapering as they fan out past the eyes.
  whiskerMarks: [
    {
      d:
        whisker(-13.6, 3.4, -21.6, 1.2) + whisker(-13.8, 7.4, -22, 7.2) + whisker(-13.6, 11.2, -21, 13.2) +
        whisker(13.6, 3.4, 21.6, 1.2) + whisker(13.8, 7.4, 22, 7.2) + whisker(13.6, 11.2, 21, 13.2),
      fill: 'outline',
    },
  ],
  // face: a red cross-shaped scar on its own left cheek (the right as you look at it),
  // under a thin dark line so it reads on any body colour.
  cheekScar: [
    { d: 'M17.6 7.6L11.2 14.4M17.4 14.2L11.4 7.8', stroke: 'outline', width: 2.8 },
    { d: 'M17.6 7.6L11.2 14.4M17.4 14.2L11.4 7.8', stroke: 'error', width: 1.6 },
  ],
  // face: a soft padded sleep mask pushed up onto the forehead: one rounded, quilted shape
  // in a single calm colour, closed-eye lashes curving down on it, and its elastic strap
  // running out to the sides of the head. Asleep it is pulled down over the eyes.
  sleepMask: [
    { d: 'M-14.6 -15.2Q-18.6 -15 -21.6 -13.2M14.6 -15.2Q18.6 -15 21.6 -13.2', stroke: 'outline', width: 4.6 },
    { d: 'M-14.6 -15.2Q-18.6 -15 -21.6 -13.2M14.6 -15.2Q18.6 -15 21.6 -13.2', stroke: 'wearShade', width: 2.6 },
    { d: 'M0 -20.6C4 -23.6 15.4 -24 15.4 -16.4C15.4 -10.6 11.4 -8.6 7.2 -9.4Q3.4 -10 0 -12Q-3.4 -10 -7.2 -9.4C-11.4 -8.6 -15.4 -10.6 -15.4 -16.4C-15.4 -24 -4 -23.6 0 -20.6Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M2 -11.6Q4.6 -10.4 7.4 -10.6C11 -10.4 13.6 -12 14.4 -14.6Q12 -11.4 7.4 -11.8Q4.6 -11.8 2 -11.6ZM-2 -11.6Q-4.6 -10.4 -7.4 -10.6C-11 -10.4 -13.6 -12 -14.4 -14.6Q-12 -11.4 -7.4 -11.8Q-4.6 -11.8 -2 -11.6Z', fill: 'wearShade' },
    { d: 'M-12.4 -20.4Q-8 -22.2 -3.6 -20.4', stroke: 'fxWhite', width: 1.4, opacity: 0.4 },
    { d: 'M-12.2 -16.6Q-8.8 -13.4 -5.4 -16.6M12.2 -16.6Q8.8 -13.4 5.4 -16.6', stroke: 'outline', width: 1.5 },
    { d: 'M-11 -15.2L-12.2 -13.4M-8.8 -14.6V-12.6M-6.6 -15.2L-5.4 -13.4M11 -15.2L12.2 -13.4M8.8 -14.6V-12.6M6.6 -15.2L5.4 -13.4', stroke: 'outline', width: 1.1 },
  ],
});
