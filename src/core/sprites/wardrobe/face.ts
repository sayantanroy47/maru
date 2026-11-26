/**
 * The wardrobe, face slot: things worn on the face, added with the outfits.
 * Glasses and the like are in `../../shapes.ts`.
 *
 * The origin is the point between the eyes, and the drawing is fitted to
 * them: it is drawn for eyes 8.8 either side of the origin, each about 7
 * wide and 16.4 tall. A mask that wraps the face (see `wraps` in
 * `../../wardrobe.ts`) is cut to the body's outline, so it is drawn past it.
 */
import { ellipse, O, spritePack } from '../../shape-kit';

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
  // face: a superhero's black domino mask: a tight band round the eyes, its
  // outer corners swept up, eye-holes cut round the eyes (the body's own colour
  // shows through) and a peak over the nose.
  heroMask: [
    {
      d:
        'M0 -7.4C-3.4 -9.8 -7.4 -10.6 -11.4 -10.4C-15 -10.2 -18.6 -12.4 -22.6 -17.4C-20.4 -10 -17.6 -4.4 -15.2 0.6' +
        'C-13.4 6.6 -10.8 9.2 -7.6 9.2C-4.6 9.2 -2.6 7.4 -1.4 5.8Q0 5 1.4 5.8C2.6 7.4 4.6 9.2 7.6 9.2C10.8 9.2 13.4 6.6 15.2 0.6' +
        'C17.6 -4.4 20.4 -10 22.6 -17.4C18.6 -12.4 15 -10.2 11.4 -10.4C7.4 -10.6 3.4 -9.8 0 -7.4Z',
      fill: 'fxBlack',
      stroke: 'outline',
      width: 1.3,
    },
    { d: ellipse(-8.8, 0, 4.6, 9) + ellipse(8.8, 0, 4.6, 9), fill: 'body', stroke: 'outline', width: 0.8 },
  ],
});
