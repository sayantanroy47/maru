/**
 * What it sleeps with: the drawings that only appear once it has nodded off.
 *
 * `blanket` is cloth on the body, so its origin is the body's centre (a
 * circle of radius 26) and it is clipped to the outline. `plantedSword` is
 * drawn from its point, which stands in the ground at the origin.
 */
import { circle, O, spritePack } from '../shape-kit';

/** The blanket's turned-down top edge, left to right. */
const HEM = 'M-34 9C-24 5 -14 10.5 -4 7.5C6 4.5 16 10 34 6';

export const BEDDING = spritePack({
  // Its cape, pulled over it for the night: a blanket up to its chin, the sheet turned down over the top.
  blanket: [
    { d: `${HEM}V36H-34Z`, fill: 'wear', stroke: 'outline', width: O },
    { d: 'M-17 15.5V32M2 13.5V32M20 14.5V32', stroke: 'wearShade', width: 1.3, opacity: 0.8 },
    { d: `${HEM}V11.6C16 15.6 6 10.1 -4 13.1C-14 16.1 -24 10.6 -34 14.6Z`, fill: 'paper', stroke: 'outline', width: 1.1 },
  ],
  // A sword stood point down in the ground, to lean on.
  plantedSword: [
    { d: 'M-5.5 0.6H5.5', stroke: 'outline', width: 1.4, opacity: 0.6 },
    { d: 'M0 0L-2.9 -5.4V-40H2.9V-5.4Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M0 -7V-38', stroke: 'metalShade', width: 1.5 },
    { d: 'M-8.6 -43.4H8.6V-39.8H-8.6Z', fill: 'spark', stroke: 'outline', width: O },
    { d: 'M-1.9 -51H1.9V-43.4H-1.9Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: circle(0, -53, 2.9), fill: 'spark', stroke: 'outline', width: O },
  ],
});
