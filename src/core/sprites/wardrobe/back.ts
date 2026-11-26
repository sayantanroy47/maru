/**
 * The wardrobe, back slot: things carried on its back.
 *
 * The origin is the body's centre (a circle of radius 26). These are drawn
 * behind the body, so only what reaches past the circle shows; nothing goes
 * below y 26, the ground it stands on.
 */
import { circle, ellipse, O, r2, spritePack, star } from '../../shape-kit';

/** The guitar's own frame: its body centred at (-31, 13), its neck running up to the right at 40 degrees. */
const GUITAR = { x: -31, y: 11.4, c: Math.cos((-40 * Math.PI) / 180), s: Math.sin((-40 * Math.PI) / 180) };

/** A point in the guitar's frame (`u` along the neck, `v` across it), on the body. */
const onGuitarAt = (u: number, v: number): [number, number] => [
  r2(GUITAR.x + u * GUITAR.c - v * GUITAR.s),
  r2(GUITAR.y + u * GUITAR.s + v * GUITAR.c),
];

/**
 * Turns path data written in the guitar's frame onto the body. Only M, L, Q, H, V
 * and Z commands with absolute coordinates; H and V become L.
 */
const onGuitar = (d: string): string => {
  let u = 0;
  let v = 0;
  return d.replace(/([MLQHVZ])([^MLQHVZ]*)/g, (_, cmd: string, args: string) => {
    const n = args.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    if (cmd === 'Z') return 'Z';
    if (cmd === 'H' || cmd === 'V') {
      if (cmd === 'H') u = n[0]!;
      else v = n[0]!;
      return `L${onGuitarAt(u, v).join(' ')}`;
    }
    let out = cmd;
    for (let i = 0; i + 1 < n.length; i += 2) {
      u = n[i]!;
      v = n[i + 1]!;
      out += `${i ? ' ' : ''}${onGuitarAt(u, v).join(' ')}`;
    }
    return out;
  });
};

/**
 * The turtle shell: a scalloped rim round a green dome, set high and a little
 * to the right, leaning 12 degrees, so it rises over the head and one shoulder
 * like something carried, and tucks in behind the body's lower half. Each oval
 * is `[dx, dy, rx, ry]` from the shell's centre.
 */
const SHELL = {
  x: 4,
  y: -11,
  turn: (12 * Math.PI) / 180,
  rim: [0, 0, 36, 32.4],
  dome: [0, -1.2, 30.6, 26.8],
  plates: [0, -2.6, 19.4, 16.2],
} as const;

/** A point on one of the shell's ovals at angle `a`, turned with the shell. */
const onOval = ([dx, dy, rx, ry]: readonly [number, number, number, number], a: number, grow = 1): string => {
  const x = dx + Math.cos(a) * rx * grow;
  const y = dy + Math.sin(a) * ry * grow;
  const c = Math.cos(SHELL.turn);
  const s = Math.sin(SHELL.turn);
  return `${r2(SHELL.x + x * c - y * s)} ${r2(SHELL.y + x * s + y * c)}`;
};

const RAD = (deg: number): number => (deg * Math.PI) / 180;

/** An oval of the shell as a closed path, smooth or scalloped outward in `bumps` places. */
const shellOval = (oval: readonly [number, number, number, number], bumps = 0): string => {
  const steps = bumps || 24;
  let d = `M${onOval(oval, 0)}`;
  for (let i = 0; i < steps; i++) {
    const mid = RAD(((i + 0.5) * 360) / steps);
    const end = RAD(((i + 1) * 360) / steps);
    d += `Q${onOval(oval, mid, bumps ? 1.07 : 1 / Math.cos(Math.PI / steps))} ${onOval(oval, end)}`;
  }
  return d + 'Z';
};

/** The seams across the turtle shell's rim, one between each pair of scallops. */
const SHELL_RIM = Array.from({ length: 18 }, (_, i) => `M${onOval(SHELL.dome, RAD(i * 20))}L${onOval(SHELL.rim, RAD(i * 20))}`).join('');

/**
 * The plates on the turtle shell: a ring of six round the middle, and seams
 * from each corner out to the rim. Only the top and sides show past the body.
 */
const SHELL_PLATES = (() => {
  const corners = Array.from({ length: 6 }, (_, i) => RAD(i * 60 - 90));
  let d = `M${corners.map((a) => onOval(SHELL.plates, a)).join('L')}Z`;
  for (const a of corners) d += `M${onOval(SHELL.plates, a)}L${onOval(SHELL.dome, a)}`;
  return d;
})();

/**
 * The quiver's frame: its mouth at (26, -34), its tube and arrows running up and out
 * to the right at about 50 degrees. `a` is across the tube, `b` along it (positive is out).
 */
const QUIVER = { x: 26, y: -34, ux: 0.64, uy: -0.768, nx: 0.768, ny: 0.64 };
const quiverAt = (a: number, b: number): string =>
  `${r2(QUIVER.x + a * QUIVER.nx + b * QUIVER.ux)} ${r2(QUIVER.y + a * QUIVER.ny + b * QUIVER.uy)}`;
const QUIVER_ARROWS = [-5.2, -2.6, 0, 2.6, 5.2];
const QUIVER_FEATHERS = ['paper', 'fxRed', 'paper', 'fxRed', 'paper'] as const;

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
  // Its flap, strap and front pocket are behind the body while it is worn, and show when it is set down for the night.
  backpack: [
    { d: 'M-19 24V-22Q-19 -37 0 -37Q19 -37 19 -22V24Z', fill: 'wear', stroke: 'outline', width: O },
    { d: 'M7 -36.4Q16 -34 19 -22V-16Q14 -30 7 -36.4Z', fill: 'wearShade' },
    { d: 'M-18.4 -15.5Q0 -3 18.4 -15.5', stroke: 'outline', width: 1.4 },
    { d: 'M-2.8 -10.6H2.8V-0.6H-2.8Z', fill: 'wearAccent', stroke: 'outline', width: 1.1 },
    { d: 'M-12 4.4H12V18.6Q12 21 9.6 21H-9.6Q-12 21 -12 18.6Z', fill: 'wearShade', stroke: 'outline', width: 1.2 },
    { d: 'M-8.6 9H8.6', stroke: 'wearAccent', width: 1.4 },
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
  // back: an electric guitar slung across the back, its neck up over the right shoulder
  // to a black headstock, its double-horned body at the lower left with a black
  // pick guard, two pickups, a bridge, strings and two knobs.
  guitar: [
    { d: onGuitar('M6 -2.2L72 -2.2L72 2.2L6 2.2Z'), fill: 'wood', stroke: 'outline', width: 1.3 },
    { d: onGuitar('M58 -2.2V2.2M63 -2.2V2.2M68 -2.2V2.2'), stroke: 'metal', width: 0.8 },
    { d: onGuitar('M71 -2.6L84 -3.6Q86.4 -3.4 86 -1L85 3.2Q78 5.6 71 2.6Z'), fill: 'fxBlack', stroke: 'outline', width: 1.3 },
    { d: circle(...onGuitarAt(75, -4.6), 1) + circle(...onGuitarAt(79, -4.8), 1) + circle(...onGuitarAt(83, -5), 1), fill: 'metal', stroke: 'outline', width: 0.8 },
    {
      d: onGuitar('M6 -3Q10.4 -4 11 -9.4Q8 -11.6 4 -10Q0 -8 -3 -9.6Q-9 -13 -13.6 -8.6Q-16.6 -2.4 -14.6 3.6Q-12 10.6 -5.6 11Q-1 11.2 1.4 8.6Q4.6 9.4 8.4 9.6Q9.4 6.8 7.6 4.4Q5.6 2.6 6 -3Z'),
      fill: 'wear',
      stroke: 'outline',
      width: O,
    },
    { d: onGuitar('M-12.4 4Q-9.6 9.6 -4.4 9.4Q0 9.2 1.6 6.4Q-6 7.6 -12.4 4Z'), fill: 'wearShade' },
    { d: onGuitar('M6.4 -2.6Q3 -6.4 -3 -5.4Q-9 -4 -9.6 1.6Q-9 6.6 -3.4 6.6L1.6 5.6Q5.2 3 6.4 -2.6Z'), fill: 'fxBlack', stroke: 'outline', width: 1 },
    { d: onGuitar('M-0.6 -3H1V3H-0.6ZM3 -3H4.6V3H3Z'), fill: 'paper' },
    { d: onGuitar('M-7.4 -3.4H-5.4V3.4H-7.4Z'), fill: 'metal', stroke: 'outline', width: 0.7 },
    { d: onGuitar('M-6.4 -1H72M-6.4 1H72'), stroke: 'metal', width: 0.4, opacity: 0.8 },
    { d: circle(...onGuitarAt(-9, 7.6), 1.3) + circle(...onGuitarAt(-4.6, 9.2), 1.3), fill: 'fxBlack', stroke: 'outline', width: 0.6 },
  ],
  // back: a pair of dark purple bat wings spread out and up from behind the shoulders,
  // with finger ribs, scalloped lower edges and a little claw at each wing's peak.
  batWings: [
    {
      d: 'M8 -14Q26 -30 46 -32Q38 -24 42 -16Q33 -12 32 -4Q20 -2 8 2Z' + 'M-8 -14Q-26 -30 -46 -32Q-38 -24 -42 -16Q-33 -12 -32 -4Q-20 -2 -8 2Z',
      fill: 'fxPurple',
    },
    { d: 'M8 -14Q26 -30 46 -32Q38 -24 42 -16Q33 -12 32 -4Q20 -2 8 2Z' + 'M-8 -14Q-26 -30 -46 -32Q-38 -24 -42 -16Q-33 -12 -32 -4Q-20 -2 -8 2Z', fill: 'fxBlack', opacity: 0.4 },
    { d: 'M8 -14L42 -16M8 -14L32 -4M8 -14L39 -26M-8 -14L-42 -16M-8 -14L-32 -4M-8 -14L-39 -26', stroke: 'outline', width: 1.4 },
    {
      d: 'M8 -14Q26 -30 46 -32Q38 -24 42 -16Q33 -12 32 -4Q20 -2 8 2Z' + 'M-8 -14Q-26 -30 -46 -32Q-38 -24 -42 -16Q-33 -12 -32 -4Q-20 -2 -8 2Z',
      stroke: 'outline',
      width: O,
    },
    { d: 'M44.4 -31.6L49 -35.4L46.8 -30.2ZM-44.4 -31.6L-49 -35.4L-46.8 -30.2Z', fill: 'paper', stroke: 'outline', width: 1 },
  ],
  // back: a big domed turtle shell rising over the head: a scalloped cream rim round a
  // green dome with a ring of plates, shaded on the right with a shine on the left.
  turtleShell: [
    { d: shellOval(SHELL.rim, 18), fill: 'woodLight', stroke: 'outline', width: O },
    { d: SHELL_RIM, stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: shellOval(SHELL.dome), fill: 'fxGreen', stroke: 'outline', width: 1.3 },
    { d: `M${onOval(SHELL.dome, RAD(-60))}Q${onOval(SHELL.dome, RAD(-20), 1.1)} ${onOval(SHELL.dome, RAD(30))}Q${onOval(SHELL.dome, RAD(-15), 0.7)} ${onOval(SHELL.dome, RAD(-60))}Z`, fill: 'fxBlack', opacity: 0.18 },
    { d: SHELL_PLATES, stroke: 'outline', width: 1.3 },
    { d: `M${onOval(SHELL.dome, RAD(-150), 0.86)}Q${onOval(SHELL.dome, RAD(-122), 0.98)} ${onOval(SHELL.dome, RAD(-98), 0.86)}`, stroke: 'fxWhite', width: 1.6, opacity: 0.5 },
  ],
  // back: a huge broad sword strapped diagonally across the back, its gold guard under a glint.
  greatSword: [
    { d: 'M-37 20L-27.7 15.38L17.96 -23.56L30.57 -34.95L24.54 -41.63L11.93 -30.24L-31.46 11.22Z', fill: 'metal', stroke: 'outline', width: O },
    { d: 'M-31.06 14.64L26.07 -36.95', stroke: 'metalShade', width: 1.6 },
    { d: 'M29.63 -37.87L35.37 -43.06L33.09 -45.58L27.35 -40.39Z', fill: 'fxBrown', stroke: 'outline', width: 1.1 },
    { d: 'M32.4 -40.38L30.12 -42.9', stroke: 'outline', width: 0.9 },
    { d: 'M35.34 -27.81L37.94 -30.15L20.52 -49.45L17.92 -47.11Z', fill: 'spark', stroke: 'outline', width: O },
    { d: circle(35.35, -45.33, 3), fill: 'spark', stroke: 'outline', width: O },
    { d: star(4, 3, 0.9, -90, 30, -38), fill: 'fxWhite' },
  ],
  // back: a giant scroll carried sideways across the lower back, its rod caps out past the body at each end.
  greatScroll: [
    { d: 'M-38.6 5H38.6V17H-38.6Z', fill: 'paper', stroke: 'outline', width: O },
    { d: 'M-36 8.2H36M-36 13.8H36', stroke: 'outline', width: 0.8, opacity: 0.45 },
    { d: 'M-35.8 5H-33.6V17H-35.8ZM33.6 5H35.8V17H33.6Z', fill: 'leaf', stroke: 'outline', width: 1 },
    { d: 'M-31.5 4.6V17.4M31.5 4.6V17.4', stroke: 'fxRed', width: 1.8 },
    { d: ellipse(-38.6, 11, 2.2, 6.4) + ellipse(38.6, 11, 2.2, 6.4), fill: 'wood', stroke: 'outline', width: O },
  ],
  // back: a leather quiver slung at a slant, its mouth over one shoulder: a broad tube with
  // a gold rim and a stitched band, and five arrows fanning out of it, each with big
  // red and white flights.
  quiver: [
    { d: `M${quiverAt(-7.6, -64)}L${quiverAt(-7.6, 0)}L${quiverAt(7.6, 0)}L${quiverAt(7.6, -64)}Z`, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: `M${quiverAt(3.6, -40)}L${quiverAt(3.6, -3)}L${quiverAt(7.6, -3)}L${quiverAt(7.6, -40)}Z`, fill: 'fxBlack', opacity: 0.25 },
    { d: `M${quiverAt(-4, -40)}L${quiverAt(-4, -4)}`, stroke: 'fxWhite', width: 1.4, opacity: 0.3 },
    { d: `M${quiverAt(-7.8, -12)}L${quiverAt(7.8, -12)}L${quiverAt(7.8, -16)}L${quiverAt(-7.8, -16)}Z`, fill: 'wood', stroke: 'outline', width: 1.1 },
    { d: QUIVER_ARROWS.map((o) => `M${quiverAt(o, 0)}L${quiverAt(o * 1.5, 16)}`).join(''), stroke: 'outline', width: 2.6 },
    { d: QUIVER_ARROWS.map((o) => `M${quiverAt(o, 0)}L${quiverAt(o * 1.5, 16)}`).join(''), stroke: 'woodLight', width: 1.3 },
    ...QUIVER_ARROWS.map((o, i) => ({
      d: `M${quiverAt(o * 1.35, 8)}L${quiverAt(o * 1.35 + 2.8, 11)}L${quiverAt(o * 1.5 + 2.4, 17.6)}L${quiverAt(o * 1.5, 15.4)}L${quiverAt(o * 1.5 - 2.4, 17.6)}L${quiverAt(o * 1.35 - 2.8, 11)}Z`,
      fill: QUIVER_FEATHERS[i]!,
      stroke: 'outline' as const,
      width: 0.9,
    })),
    { d: `M${quiverAt(-8.2, -2.2)}L${quiverAt(8.2, -2.2)}L${quiverAt(8.2, 1.4)}L${quiverAt(-8.2, 1.4)}Z`, fill: 'fxGold', stroke: 'outline', width: 1.1 },
  ],
});
