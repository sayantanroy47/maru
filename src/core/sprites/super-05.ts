/**
 * Sprite pack for superpower pack 05: a corkscrew beam and the rock it drills,
 * a buzzing disc of light and the rock it cuts, a silver shimmer and the
 * blasts it slips past, a blinding flash and the bystander it dazzles, and a
 * wish dragon with the seven glowing balls that call it.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 */
import type { Shape } from '../shapes';
import { O, circle, ellipse, noise, r2, star } from '../shape-kit';

/** A circle wound the other way: cut out of the shape it shares a path with. */
const hole = (cx: number, cy: number, r: number): string =>
  `M${r2(cx - r)} ${cy}a${r} ${r} 0 1 1 ${r2(r * 2)} 0a${r} ${r} 0 1 1 ${r2(-r * 2)} 0Z`;

/** A spiky glow squashed flat, for a disc seen nearly edge-on. */
function flatBurst(points: number, rx: number, ry: number, inner: number, turn: number): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const k = i % 2 === 0 ? 1 : inner;
    const a = ((turn + (i * 180) / points) * Math.PI) / 180;
    d += `${i === 0 ? 'M' : 'L'}${r2(Math.cos(a) * rx * k)} ${r2(Math.sin(a) * ry * k)}`;
  }
  return d + 'Z';
}

/** The spinning disc: a soft haze, a saw-toothed rim, a glowing face, rings of light, glints on it. */
function disc(turn: number, glints: string): Shape[] {
  return [
    { d: ellipse(0, 0, 36, 12), fill: 'softGold', opacity: 0.75 },
    { d: flatBurst(22, 27, 7.6, 0.84, turn), fill: 'fxGold', stroke: 'fxOrange', width: 0.9 },
    { d: ellipse(0, 0, 22.5, 5.9), fill: 'glowGold' },
    { d: ellipse(0, 0, 22.5, 5.9), stroke: 'fxOrange', width: 1 },
    { d: ellipse(0, 0, 16.5, 4.2), stroke: 'fxWhite', width: 1, opacity: 0.9 },
    { d: ellipse(0, 0, 10.5, 2.7), stroke: 'fxOrange', width: 0.9, opacity: 0.8 },
    { d: ellipse(0, 0, 5, 1.3), fill: 'fxWhite' },
    { d: glints, stroke: 'fxWhite', width: 1.3 },
  ];
}

// ── the corkscrew beam ──────────────────────────────────────────────────────

/** A tall craggy boulder standing on its base (the origin). */
const ROCK = 'M-30 0C-34 -12 -33 -30 -27 -44C-23 -56 -14 -66 -2 -70C10 -72 20 -66 26 -56C31 -46 33 -30 32 -16C33 -9 33 -4 31 0Z';
const ROCK_SHADE = 'M14 -66C24 -58 29 -44 29 -28C29 -16 28 -6 26 0H31C33 -4 33 -9 32 -16C33 -30 31 -46 26 -56C22 -63 18 -67 14 -66Z';
const ROCK_FACET = 'M-27 -44C-23 -56 -14 -66 -2 -70L-6 -50L-20 -36Z';
const ROCK_CRACKS = 'M-20 -30L-12 -24L-15 -16M10 -52L16 -44M8 -12L15 -7L13 0M-24 -8L-17 -5';
/** Where the beam drills through, in the rock's own frame: level with its fingertips. */
const HOLE_Y = -34;
const HOLE_R = 9;
/** The beam's spiral: how far it stands off the core, and the length of one turn. */
const SPIRAL = 9;
const TURN = 18;
/** Lightning crackling out from a point. */
const CRACKLE_A = 'M2 -4L7 -9L6 -14L10 -18M-3 -3L-9 -6L-12 -3L-17 -5M4 2L10 3L12 8L17 9M-2 4L-5 10L-10 11M0 -5L-1 -11L3 -15';
const CRACKLE_B = 'M3 -3L9 -5L11 -10L16 -12M-4 -2L-8 -9L-6 -13M3 3L6 9L12 11M-3 3L-10 4L-13 9L-18 9M1 -5L4 -10L2 -16';

// ── the disc and the rock it cuts ───────────────────────────────────────────

/** A tall rock standing on its base (the origin), cut across at y = -40. Whole, then the two parts. */
const SPIRE =
  'M-31 0C-30 -8 -28 -14 -27 -20C-26 -27 -25 -33 -24 -40C-23.5 -48 -23 -53 -22 -58C-21 -66 -19.5 -72 -17 -78C-14.5 -85 -11.5 -92 -8 -96C-5 -99.5 -1 -101 2 -100C6 -99 8.5 -97 10 -94C13 -88.5 15 -83.5 16 -80C18 -73 19.5 -66 20 -60C20.6 -54 21.4 -47 22 -40C23 -33 24 -26 25 -20C26 -13 29 -6 31 0Z';
const SPIRE_LOW = 'M-31 0C-30 -8 -28 -14 -27 -20C-26 -27 -25 -33 -24 -40L22 -40C23 -33 24 -26 25 -20C26 -13 29 -6 31 0Z';
const SPIRE_TOP =
  'M-24 -40C-23.5 -48 -23 -53 -22 -58C-21 -66 -19.5 -72 -17 -78C-14.5 -85 -11.5 -92 -8 -96C-5 -99.5 -1 -101 2 -100C6 -99 8.5 -97 10 -94C13 -88.5 15 -83.5 16 -80C18 -73 19.5 -66 20 -60C20.6 -54 21.4 -47 22 -40Z';
const LOW_LIT = 'M-27 -20C-26 -27 -25 -33 -24 -40L-15 -40C-16 -30 -17 -18 -19 0L-31 0C-30 -8 -28 -14 -27 -20Z';
const LOW_SHADE = 'M22 -40C23 -33 24 -26 25 -20C26 -13 29 -6 31 0L14 0C15 -14 13 -28 12 -40Z';
const LOW_LINES = 'M-24 -28L-10 -26L2 -29M6 -14L18 -12M-22 -10L-12 -9M-4 -36L-1 -30L3 -28';
const TOP_LIT = 'M-24 -40C-23.5 -48 -23 -53 -22 -58C-21 -66 -19.5 -72 -17 -78C-14.5 -85 -11.5 -92 -8 -96L-6 -86C-10 -76 -13 -62 -15 -40Z';
const TOP_SHADE = 'M10 -94C13 -88.5 15 -83.5 16 -80C18 -73 19.5 -66 20 -60C20.6 -54 21.4 -47 22 -40L12 -40C12 -56 10 -70 6 -84Z';
const TOP_LINES = 'M-20 -52L-6 -50L6 -54M-14 -72L-2 -70M2 -80L10 -78M-6 -62L-3 -58L1 -57M8 -46L16 -48';
const TOP_RIM = 'M-14 -86C-10 -94 -4 -99 2 -99';
/** The top part is drawn round its own middle, 70 up from the base, so it can tumble about it. */
const TOP_UP = 70;

// ── the silver shimmer ─────────────────────────────────────────────────────

/**
 * A close-fitting shimmer of light round the body: many thin tongues rising
 * off the top like heat, hugging the sides. `pad` is how far out it sits.
 */
function shimmer(seed: number, pad: number, reach: number): string {
  const r = 26 + pad;
  let d = `M${-r + 3} 27C${-r - 6} 12 ${-r - 5} -6 ${-r + 1} -16`;
  const tongues = 9;
  for (let i = 0; i <= tongues; i++) {
    const x = -r + 6 + ((2 * r - 12) * i) / tongues;
    const valley = -Math.sqrt(Math.max(0, r * r - x * x)) + 2;
    const tip = valley - reach * (0.45 + 0.55 * noise(i, seed)) * (1 - 0.45 * Math.abs(x / r));
    const lean = (noise(i, seed + 4) - 0.5) * 6;
    d += `Q${r2(x - 2.5)} ${r2((valley + tip) / 2)} ${r2(x + lean)} ${r2(tip)}`;
    const nx = -r + 6 + ((2 * r - 12) * (i + 0.5)) / tongues;
    const nv = -Math.sqrt(Math.max(0, r * r - nx * nx)) + 2;
    if (i < tongues) d += `Q${r2(x + 2.5 + lean)} ${r2((nv + tip) / 2)} ${r2(nx)} ${r2(nv)}`;
  }
  return `${d}C${r + 5} -6 ${r + 6} 12 ${r - 3} 27Z`;
}
/** The same outline left open along the bottom, for stroking. */
const open = (d: string): string => d.slice(0, -1);
const HAZE_A = shimmer(3, 9, 26);
const HAZE_B = shimmer(8, 10, 28);
const HAZE_IN_A = shimmer(5, 3, 12);
const HAZE_IN_B = shimmer(11, 3, 13);
const WISPS_A = 'M-33 8Q-37 -4 -32 -14Q-28 -24 -33 -34M33 4Q37 -8 32 -18Q28 -28 33 -38M-14 -40Q-17 -50 -12 -58M12 -42Q15 -52 10 -60M1 -46Q-2 -56 3 -66';
const WISPS_B = 'M-34 2Q-38 -10 -33 -20Q-29 -30 -34 -40M34 10Q38 -2 33 -12Q29 -22 34 -32M-9 -44Q-12 -54 -7 -62M16 -40Q19 -50 14 -58M-22 -36Q-25 -44 -21 -50';
/**
 * A clenched fist seen from the side, knuckles to -x, left open at the wrist
 * (x = 45.6) where the forearm takes over: the back of the hand along the top,
 * four finger knuckles bulging down the front, the middle one at the origin.
 */
/** Three specks on the rim of a soft fade's box: its centre at x = 106, half a width of 54, far taller than the arm. */
const SPECKS = 'M52 5h0.01v0.01ZM106 -595h0.01v0.01ZM106 605h0.01v0.01Z';
const FIST_SIDE = 'M45.6 18.6C36 26.4 21.6 30 9.6 27Q-1.2 21.6 4.8 16.2Q-2.64 10.8 4.2 5.4Q-4.5 0 4.8 -5.4Q-4.2 -10.8 8.4 -16.2C19.2 -19.8 36 -18 45.6 -8.4';

// ── the sparring partner ─────────────────────────────────────────────────

const RIVAL_BODY = circle(0, 0, 24);
const RIVAL_SHADE = 'M20.8 -12A24 24 0 0 1 -12 20.8A26 26 0 0 0 20.8 -12Z';
const RIVAL_SHINE = 'M-16 -13Q-12.6 -18 -8.4 -19Q-7.2 -16.8 -10.4 -15.2Q-13.6 -13.4 -14.8 -11.4Z';
const RIVAL_BAND = 'M-23.4 -7.4Q0 -15 23.4 -7.4L22.6 -2.4Q0 -10 -22.6 -2.4Z';
/** Its hands clamped flat over its eyes, fingers up: a palm with a row of fingertips along the top. */
const PAW_L = 'M-15 2C-16 -3 -14.4 -7.4 -10.6 -8C-8.4 -9.4 -5.6 -9 -3.6 -7.2C-1.4 -5.6 -0.8 -1.6 -1.6 2.4C-2.6 7.6 -6.4 10 -9.6 9.4C-12.8 8.8 -14.6 6 -15 2Z';
const PAW_R = 'M15 2C16 -3 14.4 -7.4 10.6 -8C8.4 -9.4 5.6 -9 3.6 -7.2C1.4 -5.6 0.8 -1.6 1.6 2.4C2.6 7.6 6.4 10 9.6 9.4C12.8 8.8 14.6 6 15 2Z';
const RIVAL_KNOT = 'M-22 -6L-34 -12L-31 -3ZM-22 -5L-32 1L-26 4Z';

// ── the seven balls ─────────────────────────────────────────────────────────

/** Where the little stars sit on a ball, for one to seven of them. */
const STAR_SPOTS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 0.3]],
  [[-1.6, 0.3], [1.6, 0.3]],
  [[0, -1.3], [-1.6, 1.4], [1.6, 1.4]],
  [[0, -1.7], [-1.8, 0.3], [1.8, 0.3], [0, 2.2]],
  [[0, -2], [-2, -0.4], [2, -0.4], [-1.2, 2], [1.2, 2]],
  [[-1.2, -1.8], [1.2, -1.8], [-2.2, 0.3], [2.2, 0.3], [-1.2, 2.3], [1.2, 2.3]],
  [[0, 0.3], [-1.2, -1.8], [1.2, -1.8], [-2.3, 0.3], [2.3, 0.3], [-1.2, 2.4], [1.2, 2.4]],
];
function wishBall(n: number): Shape[] {
  const spots = STAR_SPOTS[n - 1] ?? [];
  const size = n <= 3 ? 1.5 : 1.05;
  let stars = '';
  for (const [x, y] of spots) stars += star(5, size, size * 0.45, -90, x, y);
  return [
    { d: circle(0, 0, 5.4), fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    // Light caught inside the glass, and the shadow side.
    { d: ellipse(-1, -1.2, 3.8, 3.2), fill: 'fxGold', opacity: 0.6 },
    { d: 'M4.63 -2.78A5.4 5.4 0 0 1 -2.78 4.63A6.6 6.6 0 0 0 4.63 -2.78Z', fill: 'fxRed', opacity: 0.35 },
    { d: stars, fill: 'fxRed', stroke: 'fxRed', width: 0.3 },
    { d: 'M-3.6 -1.6Q-3 -3.6 -1 -4.2', stroke: 'fxWhite', width: 1.1, opacity: 0.9 },
    { d: circle(2.6, 3, 0.6), fill: 'fxWhite', opacity: 0.6 },
  ];
}

/** A forked bolt of lightning, from the origin down. */
function skyBolt(seed: number): string {
  let d = 'M0 0';
  let x = 0;
  let fork = '';
  for (let i = 1; i <= 7; i++) {
    x += (noise(i, seed) - 0.5) * 22;
    d += `L${r2(x)} ${i * 13}`;
    if (i === 2 || i === 5) fork += `M${r2(x)} ${i * 13}l${r2((noise(i, seed + 4) - 0.5) * 30 + 10)} 12l${r2((noise(i, seed + 5) - 0.5) * 16)} 12`;
  }
  return d + fork;
}

/** Crackling light along a bar lying flat from x = 0 to 100. */
function crackle(seed: number, reach: number): string {
  let d = '';
  for (let side = -1; side <= 1; side += 2) {
    let y = side * reach * 0.6;
    d += `M0 ${r2(y)}`;
    for (let i = 1; i <= 10; i++) {
      y = side * reach * (0.45 + 0.55 * noise(i, seed + side));
      d += `L${i * 10} ${r2(y)}`;
    }
  }
  return d;
}

/** Half the thickness of one length of the dragon's body, at scale 1. */
const CR = 22;

const sprites = {
  // ── the corkscrew beam ───────────────────────────────────────────────────
  /** Lightning crackling purple round two fingertips while the beam is gathered. Flick between the two. */
  p05CrackleA: [
    { d: circle(0, 0, 14), fill: 'softGold', opacity: 0.9 },
    { d: CRACKLE_A, stroke: 'fxPurple', width: 2.6 },
    { d: CRACKLE_A, stroke: 'fxWhite', width: 0.9 },
    { d: circle(0, 0, 5), fill: 'glowGold' },
  ],
  p05CrackleB: [
    { d: circle(0, 0, 15), fill: 'softGold', opacity: 0.9 },
    { d: CRACKLE_B, stroke: 'fxPurple', width: 2.6 },
    { d: CRACKLE_B, stroke: 'fxWhite', width: 0.9 },
    { d: circle(0, 0, 5.4), fill: 'glowGold' },
  ],
  /**
   * A fist with two fingers held up together, toward -y: big and shaded so it
   * reads against the body when pressed to the brow.
   */
  p05TwoFingers: [
    { d: 'M-1.9 -3L-2.3 -13M2 -3L2.2 -12.6', stroke: 'outline', width: 5.8 },
    { d: ellipse(0, 0.8, 5.8, 5.2), fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M-1.9 -3L-2.3 -13M2 -3L2.2 -12.6', stroke: 'body', width: 3.2 },
    { d: 'M-5.4 2.6Q-4.2 6 0 6Q4.2 6 5.5 2.4Q1.6 4.6 -5.4 2.6Z', fill: 'shade' },
    { d: 'M-3.8 2.4Q0 4.8 3.8 2.2M0 -3V-1', stroke: 'outline', width: 0.9, opacity: 0.65 },
    { d: 'M-3.8 -2.6Q-5 -0.6 -4.2 1.4M-3 -11.6V-7.6', stroke: 'fxWhite', width: 1, opacity: 0.55 },
  ],
  /** Light gathering on the brow. */
  p05BrowGlow: [
    { d: ellipse(0, 0, 22, 13), fill: 'softGold', opacity: 0.8 },
    { d: ellipse(0, 0, 9, 5), fill: 'glowGold' },
  ],
  /** The beam's thin core, lying flat from x = 0 to 100: stretch it with `sx`. */
  p05BeamCore: [
    { d: 'M0 -12H100V12H0Z', fill: 'softGold', opacity: 0.75 },
    { d: 'M0 -5H100V5H0Z', fill: 'beamGold' },
    { d: 'M0 -1.6H100V1.6H0Z', fill: 'fxWhite' },
  ],
  /** One turn of the spiral, the half that passes behind the core, from x = 0. Lay these before the core. */
  p05SpiralBack: [{ d: `M${TURN / 2} ${SPIRAL}C${TURN * 0.67} ${SPIRAL} ${TURN * 0.83} ${-SPIRAL} ${TURN} ${-SPIRAL}`, stroke: 'fxPurple', width: 2.6, opacity: 0.6 }],
  /** The half of the turn in front of the core. Lay these after it. */
  p05SpiralFront: [
    { d: `M0 ${-SPIRAL}C${TURN / 6} ${-SPIRAL} ${TURN / 3} ${SPIRAL} ${TURN / 2} ${SPIRAL}`, stroke: 'fxPurple', width: 6.4, opacity: 0.3 },
    { d: `M0 ${-SPIRAL}C${TURN / 6} ${-SPIRAL} ${TURN / 3} ${SPIRAL} ${TURN / 2} ${SPIRAL}`, stroke: 'fxPurple', width: 3.4 },
    { d: `M0.6 ${-SPIRAL + 0.6}C${TURN / 6} ${-SPIRAL + 0.6} ${TURN / 3 - 1} ${SPIRAL - 4} ${TURN / 2 - 1.6} ${SPIRAL - 1.6}`, stroke: 'fxPink', width: 1.2 },
  ],
  /** The point that leads the beam, the spiral screwing into it. */
  p05DrillHead: [
    { d: circle(0, 0, 16), fill: 'softPurple', opacity: 0.85 },
    { d: circle(0, 0, 9), fill: 'glowGold' },
    { d: `M-14 ${-SPIRAL}Q-3 -10 5 0M-14 ${SPIRAL}Q-3 10 5 0`, stroke: 'fxPurple', width: 2.6 },
    { d: star(6, 10, 2.4), fill: 'fxWhite' },
  ],
  /** The flare at the fingertips while it fires. */
  p05Muzzle: [
    { d: circle(0, 0, 18), fill: 'softPurple', opacity: 0.7 },
    { d: circle(0, 0, 10), fill: 'glowGold' },
    { d: CRACKLE_A, stroke: 'fxPurple', width: 2 },
    { d: star(8, 8, 2.4, -72), fill: 'fxWhite' },
  ],
  /** Gold light thrown on the ground under the beam, lying flat from x = 0 to 100. */
  p05GroundLight: [{ d: ellipse(50, 0, 50, 5), fill: 'softGold', opacity: 0.8 }],
  /** A tall craggy boulder standing on its base (the origin). */
  p05Boulder: [
    { d: ellipse(0, 0.5, 36, 3.6), fill: 'outline', opacity: 0.25 },
    { d: ROCK, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_FACET, fill: 'fxWhite', opacity: 0.16 },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.25 },
    { d: ROCK_CRACKS, stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: 'M-22 -48C-18 -58 -10 -64 0 -66', stroke: 'fxWhite', width: 1.8, opacity: 0.45 },
  ],
  /** The same boulder with a neat round hole drilled clean through it. */
  p05BoulderHoled: [
    { d: ellipse(0, 0.5, 36, 3.6), fill: 'outline', opacity: 0.25 },
    { d: ROCK + hole(0, HOLE_Y, HOLE_R), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: ROCK_FACET, fill: 'fxWhite', opacity: 0.16 },
    { d: ROCK_SHADE, fill: 'outline', opacity: 0.25 },
    { d: ROCK_CRACKS + 'M-8 -40L-14 -46M7 -27L12 -21M-7 -27L-13 -22M9 -41L14 -45', stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: `M${-HOLE_R} ${HOLE_Y}A${HOLE_R} ${HOLE_R} 0 0 1 ${HOLE_R} ${HOLE_Y}A${HOLE_R - 2} ${HOLE_R - 3} 0 0 0 ${-HOLE_R} ${HOLE_Y}Z`, fill: 'outline', opacity: 0.5 },
    { d: 'M-22 -48C-18 -58 -10 -64 0 -66', stroke: 'fxWhite', width: 1.8, opacity: 0.45 },
  ],
  /** The hole's rim, still glowing hot. Centre it on the hole. */
  p05HoleHot: [
    { d: circle(0, 0, HOLE_R + 7), fill: 'softOrange', opacity: 0.8 },
    { d: circle(0, 0, HOLE_R + 1), stroke: 'fxOrange', width: 3 },
    { d: circle(0, 0, HOLE_R + 0.2), stroke: 'fxGold', width: 1.2 },
  ],
  /** A far-off flat-topped hill, pale with distance, standing on its base (the origin). */
  p05Mesa: [
    { d: 'M-70 0L-58 -38L-50 -44L-44 -64L-20 -70L18 -68L34 -60L40 -44L54 -36L66 0Z', fill: 'fxGrey', opacity: 0.5 },
    { d: 'M-70 0L-58 -38L-50 -44L-44 -64L-20 -70L18 -68L34 -60L40 -44L54 -36L66 0', stroke: 'outline', width: 1.3, opacity: 0.35 },
    { d: 'M-56 -30H50M-46 -52H36', stroke: 'outline', width: 1.2, opacity: 0.18 },
    { d: 'M-44 -64L-20 -70L18 -68', stroke: 'fxWhite', width: 1.6, opacity: 0.4 },
  ],
  /** The same hill with its top blown off: a jagged bite out of it, cracks running down from it. */
  p05MesaBroken: [
    { d: 'M-70 0L-58 -38L-50 -44L-44 -58L-34 -50L-27 -60L-16 -46L-8 -55L2 -42L12 -53L22 -47L32 -57L40 -44L54 -36L66 0Z', fill: 'fxGrey', opacity: 0.5 },
    { d: 'M-70 0L-58 -38L-50 -44L-44 -58L-34 -50L-27 -60L-16 -46L-8 -55L2 -42L12 -53L22 -47L32 -57L40 -44L54 -36L66 0', stroke: 'outline', width: 1.3, opacity: 0.45 },
    { d: 'M-56 -30H50', stroke: 'outline', width: 1.2, opacity: 0.18 },
    { d: 'M-16 -46L-20 -34L-12 -24L-17 -10M2 -42L7 -30L1 -20L5 -6M22 -47L20 -36L28 -26M-34 -50L-40 -38L-35 -28', stroke: 'outline', width: 1.4, opacity: 0.55 },
  ],
  /** Fire still glowing in the hill's broken top and its cracks. Fade it out over the hill. */
  p05MesaCracks: [
    { d: ellipse(-2, -50, 46, 18), fill: 'softOrange', opacity: 0.8 },
    { d: 'M-16 -46L-20 -34L-12 -24L-17 -10M2 -42L7 -30L1 -20L5 -6M22 -47L20 -36L28 -26M-34 -50L-40 -38L-35 -28', stroke: 'fxOrange', width: 2.2 },
    { d: 'M-16 -46L-20 -34L-12 -24M2 -42L7 -30L1 -20M22 -47L20 -36', stroke: 'fxGold', width: 0.9 },
  ],
  /** A blast blowing a hill apart: fire, a white heart, rays. */
  p05Boom: [
    { d: circle(0, 0, 50), fill: 'softOrange', opacity: 0.9 },
    { d: star(14, 42, 22), fill: 'fxGold', opacity: 0.75 },
    { d: circle(0, 0, 28), fill: 'glowOrange' },
    { d: circle(0, 0, 11), fill: 'fxWhite' },
  ],

  // ── the buzzing disc ─────────────────────────────────────────────────────
  /** A hand held flat, palm up to the sky, fingers out along +x. */
  flatPalm: [
    { d: 'M-5.6 -2.6H7.6Q10.8 -2.6 10.8 0Q10.8 2.6 7.6 2.6H-5.6Q-7.8 2.6 -7.8 0Q-7.8 -2.6 -5.6 -2.6Z', fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M1.6 -0.2H9.6M-3.6 -3Q-4.4 -6.4 -1.4 -6.4Q0.4 -6.4 0.2 -2.8', stroke: 'outline', width: 0.9, opacity: 0.7 },
  ],
  /** A thin disc of golden light seen almost edge-on, saw-toothed rim, ridged rings, spinning. Flick between the two. */
  p05DiscA: disc(0, 'M-18 -3.2L-13 -4.8M5 -5.4L10 -5M14 4L19 2.4M-10 5L-4 5.6'),
  p05DiscB: disc(180 / 22, 'M-10 -4.9L-5 -5.5M12 -4.4L17 -3M8 5.2L13 4.6M-19 2.4L-15 4.2'),
  /** The tall rock, whole, standing on its base (the origin). */
  p05Spire: [
    { d: ellipse(0, 0.5, 40, 4), fill: 'outline', opacity: 0.25 },
    { d: SPIRE, fill: 'fxBrown' },
    { d: LOW_LIT + TOP_LIT, fill: 'woodLight', opacity: 0.35 },
    { d: LOW_SHADE + TOP_SHADE, fill: 'outline', opacity: 0.25 },
    { d: LOW_LINES + TOP_LINES, stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: TOP_RIM, stroke: 'woodLight', width: 1.8, opacity: 0.7 },
    { d: SPIRE, stroke: 'outline', width: O },
  ],
  /** What is left standing once it is cut: the rock from its base up to the cut. */
  p05SpireLow: [
    { d: ellipse(0, 0.5, 40, 4), fill: 'outline', opacity: 0.25 },
    { d: SPIRE_LOW, fill: 'fxBrown' },
    { d: LOW_LIT, fill: 'woodLight', opacity: 0.35 },
    { d: LOW_SHADE, fill: 'outline', opacity: 0.25 },
    { d: LOW_LINES, stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: SPIRE_LOW, stroke: 'outline', width: O },
  ],
  /** The clean flat face of the cut, on top of what is left standing. */
  p05SpireCut: [
    { d: ellipse(-1, -40, 23, 3.4), fill: 'woodLight', stroke: 'outline', width: 1.3 },
    { d: 'M-16 -40.6H-4M4 -39.4H14', stroke: 'fxWhite', width: 1, opacity: 0.6 },
  ],
  /** The cut-off top, drawn round its own middle (70 up from the rock's base). */
  p05SpireTop: [
    { d: shiftY(SPIRE_TOP, TOP_UP), fill: 'fxBrown' },
    { d: shiftY(TOP_LIT, TOP_UP), fill: 'woodLight', opacity: 0.35 },
    { d: shiftY(TOP_SHADE, TOP_UP), fill: 'outline', opacity: 0.25 },
    { d: shiftY(TOP_LINES, TOP_UP), stroke: 'outline', width: 1.2, opacity: 0.45 },
    { d: shiftY(TOP_RIM, TOP_UP), stroke: 'woodLight', width: 1.8, opacity: 0.7 },
    { d: shiftY(SPIRE_TOP, TOP_UP), stroke: 'outline', width: O },
  ],
  /** The cut, a hairline of light, lying flat from x = 0 to 100: stretch it with `sx`. */
  p05CutLine: [
    { d: 'M0 -7H100V7H0Z', fill: 'softGold', opacity: 0.8 },
    { d: 'M0 -2.2H100V2.2H0Z', fill: 'beamWhite' },
  ],

  // ── the silver shimmer ───────────────────────────────────────────────────
  /** A shimmer of silver-blue round the body, like heat haze, wisps rising off it. Flick between the two. */
  silverAuraA: [
    { d: ellipse(0, -8, 54, 62), fill: 'softBlue', opacity: 0.6 },
    { d: ellipse(0, -4, 40, 46), fill: 'softWhite', opacity: 0.55 },
    { d: HAZE_A, fill: 'fxWhite', opacity: 0.12 },
    { d: open(HAZE_A), stroke: 'fxPurple', width: 4.4, opacity: 0.35 },
    { d: open(HAZE_A), stroke: 'fxCyan', width: 2.2, opacity: 0.9 },
    { d: open(HAZE_A), stroke: 'fxWhite', width: 0.9 },
    { d: open(HAZE_IN_A), stroke: 'fxWhite', width: 1.6, opacity: 0.7 },
    { d: WISPS_A, stroke: 'fxCyan', width: 2, opacity: 0.7 },
    { d: WISPS_A, stroke: 'fxWhite', width: 0.8 },
  ],
  silverAuraB: [
    { d: ellipse(0, -8, 56, 64), fill: 'softBlue', opacity: 0.6 },
    { d: ellipse(0, -4, 41, 47), fill: 'softWhite', opacity: 0.55 },
    { d: HAZE_B, fill: 'fxWhite', opacity: 0.12 },
    { d: open(HAZE_B), stroke: 'fxPurple', width: 4.4, opacity: 0.35 },
    { d: open(HAZE_B), stroke: 'fxCyan', width: 2.2, opacity: 0.9 },
    { d: open(HAZE_B), stroke: 'fxWhite', width: 0.9 },
    { d: open(HAZE_IN_B), stroke: 'fxWhite', width: 1.6, opacity: 0.7 },
    { d: WISPS_B, stroke: 'fxCyan', width: 2, opacity: 0.7 },
    { d: WISPS_B, stroke: 'fxWhite', width: 0.8 },
  ],
  /** A thread of heat shimmer rising off the aura. */
  p05Wisp: [
    { d: 'M0 9Q-3 4.5 0 0Q3 -4.5 0 -9', stroke: 'fxCyan', width: 2.6, opacity: 0.4 },
    { d: 'M0 9Q-3 4.5 0 0Q3 -4.5 0 -9', stroke: 'fxWhite', width: 1 },
  ],
  /** The silver afterimage it leaves where it was: a shell of light the shape of its body. */
  p05Ghost: [
    { d: circle(0, 0, 30), fill: 'softCyan', opacity: 0.7 },
    { d: circle(0, 0, 26), fill: 'fxWhite', opacity: 0.16 },
    { d: circle(0, 0, 26), stroke: 'fxWhite', width: 1.8 },
    { d: circle(0, 0, 26), stroke: 'fxCyan', width: 4, opacity: 0.35 },
    { d: 'M-10.4 -9.5V4.5M10.4 -9.5V4.5', stroke: 'fxWhite', width: 5, opacity: 0.7 },
  ],
  /**
   * A huge arm punching in from the right, dead straight along its own line.
   * The origin is the front of the middle knuckle, the striking point; the
   * arm's centre line runs 5 below it. A clenched fist seen from the thumb
   * side: four finger knuckles stacked down the front, the creases between
   * them running back, the thumb wrapped across the top two. The wrist, a
   * forearm thickening toward the elbow, and the turned-back cuff of a red
   * sleeve at x = 96 to 108. Draw p05ArmTail under it at the same place: the
   * sleeve beyond, fading out to nothing by x = 160.
   */
  p05Fist: [
    { d: 'M36 -8C58 -9.5 80 -14 102 -14L102 24C80 25 58 20.5 36 18Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M36 11C58 14.5 80 17.5 102 17.5L102 24C80 25 58 20.5 36 18Z', fill: 'outline', opacity: 0.22 },
    { d: 'M96 -17.5C98.5 -9 98.5 19 96 27.5L108 27.8V-17.8Z', fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M96 -17.5C98.5 -9 98.5 19 96 27.5L108 27.8V-17.8Z', fill: 'outline', opacity: 0.3 },
    { d: `${FIST_SIDE}Z`, fill: 'fxGrey' },
    { d: 'M45.6 12C34.8 19.2 20.4 21.6 6.6 21Q3.6 24.6 9.6 27C21.6 30 36 26.4 45.6 18.6Z', fill: 'outline', opacity: 0.22 },
    { d: FIST_SIDE, stroke: 'outline', width: O },
    { d: 'M4.8 16.2Q9.6 16.1 14.4 18M4.2 5.4Q9.6 5.3 15.6 6.7M4.8 -5.4Q7.2 -5.5 9.6 -5', stroke: 'outline', width: 1.5 },
    { d: 'M60 2Q80 -2 94 -1.5', stroke: 'outline', width: 1.3, opacity: 0.35 },
    // The thumb, wrapped over the top two fingers: inked only along its tip and underside, so it grows out of the hand.
    { d: 'M40 -2.6C30 -1.4 18 -1.8 11.4 -3.6C8.4 -4.8 8.2 -9.4 10.8 -11.2C14 -13 18 -13.6 22 -13.8L40 -11Z', fill: 'fxGrey' },
    { d: 'M40 -2.6C30 -1.4 18 -1.8 11.4 -3.6C8.4 -4.8 8.2 -9.4 10.8 -11.2C14 -13 18 -13.6 22 -13.8', stroke: 'outline', width: 1.5 },
    { d: 'M13.9 -10.3Q11.3 -7.7 13.4 -5', stroke: 'outline', width: 1.1, opacity: 0.6 },
    {
      d: 'M12 -14.9C20.4 -17.5 32.4 -16.6 40.8 -11.3M2.2 -2.8Q1.4 0 2.4 2.2M3.8 8Q3 10.8 4 12.6M5.6 18.6Q5 20.8 6 22.2M48 -6.6C66 -8 84 -11.6 98 -11.8',
      stroke: 'fxWhite',
      width: 1.6,
      opacity: 0.5,
    },
  ],
  /**
   * The sleeve beyond p05Fist's cuff, fading out to nothing toward x = 160,
   * so the arm reaches in from past the frame without drawing far outside it.
   * The soft paint is a radial fade over the shape's own bounding box, so
   * each fill carries three specks far off (themselves on the fully faded
   * rim) that put the box's centre at the cuff and stretch it tall: the fade
   * then runs along the arm only. The inked edges fade in steps alongside.
   */
  p05ArmTail: [
    { d: `M104 -17.8H160V28H104Z${SPECKS}`, fill: 'softRed' },
    { d: `M108 -15.6H160V-13.4H108Z${SPECKS}`, fill: 'softWhite', opacity: 0.6 },
    { d: 'M106 -17.8H120M106 28H120', stroke: 'outline', width: O, opacity: 0.8 },
    { d: 'M120 -17.8H132M120 28H132', stroke: 'outline', width: O, opacity: 0.45 },
    { d: 'M132 -17.8H144M132 28H144', stroke: 'outline', width: O, opacity: 0.2 },
  ],
  /**
   * Its own small hand, held up calmly with one finger out: a mitten curled
   * shut, the index finger pointing to +x along y = 0, its tip at x = 14.5
   * (the round end of the stroke), the thumb tucked over the curled fingers.
   */
  p05Finger: [
    { d: 'M2.4 0L12.4 0', stroke: 'outline', width: 4.2 },
    { d: ellipse(0, 1.6, 4.9, 4.6), fill: 'body', stroke: 'outline', width: 1.4 },
    { d: 'M2.4 0L12.4 0', stroke: 'body', width: 1.8 },
    { d: 'M2.6 2.4Q4.8 2.6 4.6 4.2M0.8 4.4Q2.8 5 2.4 6', stroke: 'outline', width: 0.9, opacity: 0.7 },
    { d: 'M-2.6 -1.2Q0.4 -2.8 3.2 -1.6', stroke: 'outline', width: 0.9, opacity: 0.7 },
  ],
  /** Red power round the fist as it winds up the big one. */
  p05RedHaze: [
    { d: ellipse(14, 0, 46, 36), fill: 'softRed', opacity: 0.85 },
    { d: ellipse(4, 0, 16, 20), fill: 'glowRed', opacity: 0.6 },
  ],
  /** A hot blast of energy flying left, its trail behind it to +x. */
  hotBlast: [
    { d: 'M0 -7L46 -1.6V1.6L0 7Z', fill: 'beamRed' },
    { d: circle(0, 0, 13), fill: 'softRed', opacity: 0.8 },
    { d: circle(0, 0, 7), fill: 'glowPink' },
    { d: circle(0, 0, 7), stroke: 'fxRed', width: 1.3 },
  ],
  /** A wall of pressure rolling out to +x: let it grow and fade as a particle. */
  pressureWave: [
    { d: 'M-4 -44Q22 0 -4 44', stroke: 'fxCyan', width: 10, opacity: 0.22 },
    { d: 'M-4 -44Q22 0 -4 44', stroke: 'fxWhite', width: 3 },
    { d: 'M-16 -32Q4 0 -16 32', stroke: 'fxWhite', width: 1.4, opacity: 0.6 },
  ],
  /** A dome of pressure bursting out from a point, its rim feathered: let it grow and fade as a particle. */
  p05Dome: [
    { d: circle(0, 0, 30), fill: 'softCyan', opacity: 0.45 },
    { d: circle(0, 0, 29), stroke: 'fxCyan', width: 7, opacity: 0.12 },
    { d: circle(0, 0, 29.5), stroke: 'fxCyan', width: 3.6, opacity: 0.22 },
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 1.2, opacity: 0.55 },
  ],
  /** A ring of pressure with a feathered edge, soft on both sides of a thin bright line: grow it as a particle. */
  p05SoftRing: [
    { d: circle(0, 0, 30), stroke: 'fxCyan', width: 9, opacity: 0.08 },
    { d: circle(0, 0, 30), stroke: 'fxCyan', width: 5, opacity: 0.16 },
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 2.4, opacity: 0.25 },
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 0.8, opacity: 0.7 },
  ],
  /** The ground split open, seen from the side: cracks running out from the origin, chips of it raised. */
  p05Crack: [
    { d: 'M-30 0L-34 -4L-30 -7L-24 -5ZM24 0L28 -6L36 -5L34 0ZM50 0L53 -3L60 -2L60 0Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M-40 1.5L-28 2.5L-20 1L-8 3L0 1.5L10 3.4L22 1.4L38 3L54 1.6L74 2.6M-8 3L-12 6M10 3.4L14 6.4M38 3L42 5.6', stroke: 'outline', width: 2, opacity: 0.8 },
  ],

  // ── the blinding flash ───────────────────────────────────────────────────
  /** The flash: a white sun, rays of light out across everything, a pale gold edge. Centre it on the body. */
  p05Flare: [
    { d: circle(0, 0, 130), fill: 'softGold', opacity: 0.45 },
    { d: circle(0, 0, 100), fill: 'softWhite' },
    { d: star(24, 160, 12), fill: 'fxWhite', opacity: 0.8 },
    { d: star(24, 110, 18, -82.5), fill: 'fxGold', opacity: 0.3 },
    { d: circle(0, 0, 52), fill: 'glowWhite' },
    { d: circle(0, 0, 32), fill: 'fxWhite' },
  ],
  /** White filling everything. Shrink it away rather than fade it, so it never dims to grey. */
  whiteOut: [{ d: circle(0, 0, 150), fill: 'fxWhite' }],
  /** A sparring partner squared up in a guard: a round grey fighter in a red headband, fists up. Its centre is the origin. */
  p05Rival: [
    { d: RIVAL_KNOT, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: RIVAL_BODY, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: RIVAL_SHADE, fill: 'outline', opacity: 0.2 },
    { d: RIVAL_SHINE, fill: 'paper', opacity: 0.45 },
    { d: RIVAL_BAND, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-14 0L-4 3M14 0L4 3', stroke: 'eye', width: 2.4 },
    { d: ellipse(-8.6, 6.4, 2.4, 3.6) + ellipse(8.6, 6.4, 2.4, 3.6), fill: 'eye' },
    { d: 'M-4.4 15.4Q0 13.6 4.4 15.4', stroke: 'eye', width: 1.6 },
    { d: circle(-15, 17, 6) + circle(17, 13, 6), fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: 'M-18 15.4Q-15 13.6 -12 15.4M14 11.4Q17 9.6 20 11.4', stroke: 'outline', width: 0.9, opacity: 0.6 },
  ],
  /** The same rival, dazzled: hands clamped over its eyes, eyes screwed into chevrons, tears flying, mouth wobbling. */
  p05RivalBlind: [
    { d: RIVAL_KNOT, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: RIVAL_BODY, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: RIVAL_SHADE, fill: 'outline', opacity: 0.2 },
    { d: RIVAL_SHINE, fill: 'paper', opacity: 0.45 },
    { d: RIVAL_BAND, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-17 0L-12 4L-17 8M17 0L12 4L17 8', stroke: 'eye', width: 2.4 },
    { d: 'M-20 6L-27 3M-20 9L-27 11M20 6L27 3M20 9L27 11', stroke: 'fxCyan', width: 1.8 },
    { d: PAW_L + PAW_R, fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: 'M-12.6 -3.6L-11.4 2M-8.6 -5.2L-8 1M-4.6 -4.4L-4.6 1.4M12.6 -3.6L11.4 2M8.6 -5.2L8 1M4.6 -4.4L4.6 1.4', stroke: 'outline', width: 1, opacity: 0.7 },
    { d: 'M-5 16Q-2.5 13.4 0 16Q2.5 18.6 5 16', stroke: 'eye', width: 1.6 },
  ],

  // ── the wish dragon ──────────────────────────────────────────────────────
  wishBall1: wishBall(1),
  wishBall2: wishBall(2),
  wishBall3: wishBall(3),
  wishBall4: wishBall(4),
  wishBall5: wishBall(5),
  wishBall6: wishBall(6),
  wishBall7: wishBall(7),
  /** Golden light round a ball, pulsing with the others. */
  wishGlow: [
    { d: circle(0, 0, 17), fill: 'softGold', opacity: 0.9 },
    { d: circle(0, 0, 9.5), fill: 'glowGold' },
  ],
  /** A ball gone dull and grey: stone until next time. */
  stoneBall: [
    { d: circle(0, 0, 5.4), fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: 'M4.63 -2.78A5.4 5.4 0 0 1 -2.78 4.63A6.6 6.6 0 0 0 4.63 -2.78Z', fill: 'outline', opacity: 0.25 },
    { d: 'M-2.6 -2L-0.6 0.4L-1.4 2.6M1.6 -3L2.6 -1', stroke: 'outline', width: 0.8, opacity: 0.5 },
  ],
  /**
   * The sky gone dark round the summoning: a soft dusk over the scene and a
   * band of storm cloud high overhead, every part of it fading to nothing at
   * its edges so it never reads as a slab. Its origin is the middle of the sky.
   */
  p05Night: [
    { d: ellipse(0, 0, 250, 235), fill: 'softBlack', opacity: 0.55 },
    { d: ellipse(-50, 10, 180, 150), fill: 'softPurple', opacity: 0.16 },
    { d: ellipse(110, 70, 150, 100), fill: 'softBlue', opacity: 0.1 },
    { d: ellipse(0, -205, 260, 70), fill: 'softPurple', opacity: 0.3 },
    { d: ellipse(-190, -200, 80, 46), fill: 'softBlack', opacity: 0.75 },
    { d: ellipse(-100, -220, 96, 56), fill: 'softBlack', opacity: 0.8 },
    { d: ellipse(0, -210, 110, 58), fill: 'softBlack', opacity: 0.85 },
    { d: ellipse(110, -224, 100, 56), fill: 'softBlack', opacity: 0.8 },
    { d: ellipse(200, -200, 76, 44), fill: 'softBlack', opacity: 0.7 },
    { d: ellipse(-120, -176, 70, 14), fill: 'softPurple', opacity: 0.45 },
    { d: ellipse(10, -168, 86, 15), fill: 'softPurple', opacity: 0.5 },
    { d: ellipse(130, -180, 70, 14), fill: 'softPurple', opacity: 0.45 },
  ],
  /** Cloud lit from inside by a flash of lightning. */
  p05CloudFlash: [
    { d: ellipse(0, 0, 90, 40), fill: 'softPurple', opacity: 0.8 },
    { d: ellipse(0, 0, 50, 22), fill: 'softWhite', opacity: 0.6 },
  ],
  /** Lightning in the black clouds. Two to choose from. */
  p05SkyBoltA: [
    { d: skyBolt(1), stroke: 'fxPurple', width: 7, opacity: 0.45 },
    { d: skyBolt(1), stroke: 'fxWhite', width: 2.2 },
  ],
  p05SkyBoltB: [
    { d: skyBolt(7), stroke: 'fxPurple', width: 7, opacity: 0.45 },
    { d: skyBolt(7), stroke: 'fxWhite', width: 2.2 },
  ],
  /** The pillar of light, lying flat from x = 0 to 100: turn it upright and stretch it with `sx`. Flick between the two. */
  p05PillarA: [
    { d: 'M0 -42H100V42H0Z', fill: 'softGold', opacity: 0.8 },
    { d: 'M0 -17H100V17H0Z', fill: 'beamGold' },
    { d: 'M0 -3.6H100V3.6H0Z', fill: 'fxWhite' },
    { d: crackle(1, 26), stroke: 'fxGold', width: 2 },
    { d: crackle(1, 26), stroke: 'fxWhite', width: 0.7 },
  ],
  p05PillarB: [
    { d: 'M0 -46H100V46H0Z', fill: 'softGold', opacity: 0.8 },
    { d: 'M0 -15H100V15H0Z', fill: 'beamGold' },
    { d: 'M0 -3H100V3H0Z', fill: 'fxWhite' },
    { d: crackle(4, 28), stroke: 'fxGold', width: 2 },
    { d: crackle(4, 28), stroke: 'fxWhite', width: 0.7 },
  ],
  /** Where the pillar meets the ground: a pool of light. */
  p05PillarFoot: [
    { d: circle(0, -14, 52), fill: 'softGold', opacity: 0.85 },
    { d: ellipse(0, 0, 48, 12), fill: 'glowGold' },
    { d: ellipse(0, 0, 18, 4), fill: 'fxWhite' },
  ],
  /**
   * One length of the dragon's body, lying along +x toward its head, back to
   * -y and pale belly to +y. Lay them from the tail up, each over the last:
   * the flat end at the back hides under the length before it.
   */
  p05Coil: [
    { d: `M-9 ${-CR + 1}L-15 ${-CR - 12}L3 ${-CR + 1}Z`, fill: 'fxGreen', stroke: 'outline', width: 1.6 },
    { d: `M-12 ${-CR}H12A${CR} ${CR} 0 0 1 12 ${CR}H-12Z`, fill: 'fxGreen' },
    { d: `M-12 ${-CR}H13V${-CR + 9}H-12Z`, fill: 'outline', opacity: 0.22 },
    { d: 'M-11 -12Q-6.5 -7 -2 -12M2 -12Q6.5 -7 11 -12M-9 -1Q-4.5 4 0 -1M4 -1Q8.5 4 13 -1', stroke: 'outline', width: 1.1, opacity: 0.3 },
    { d: 'M-12 -6H13', stroke: 'fxWhite', width: 2.4, opacity: 0.3 },
    { d: `M-12 9H13V${CR}H-12Z`, fill: 'woodLight' },
    { d: `M-12 16H13V${CR}H-12Z`, fill: 'fxGold', opacity: 0.3 },
    { d: `M-12 9H13M-4 9V${CR}M5 9V${CR}`, stroke: 'outline', width: 1.1, opacity: 0.4 },
    { d: `M-12.5 ${-CR}H13M-12.5 ${CR}H13`, stroke: 'outline', width: 2.8 },
  ],
  /** The dragon's tail, lying along +x like a length of body, tapering to a point at -x. Lay it first. */
  p05DragonTail: [
    { d: `M-14 ${-CR + 4}L-26 ${-CR - 6}L-2 ${-CR + 2}ZM-44 -11L-56 -18L-34 -14Z`, fill: 'fxGreen', stroke: 'outline', width: 1.6 },
    { d: `M12 ${-CR}C-20 ${-CR} -50 -10 -84 0C-50 8 -20 ${CR} 12 ${CR}Z`, fill: 'fxGreen' },
    { d: `M12 ${-CR}C-20 ${-CR} -50 -10 -84 0L-60 -3C-40 -10 -20 -13 12 -13Z`, fill: 'outline', opacity: 0.22 },
    { d: `M12 9C-20 10 -50 5 -82 1C-50 8 -20 ${CR} 12 ${CR}Z`, fill: 'woodLight' },
    { d: `M12 ${-CR}C-20 ${-CR} -50 -10 -84 0C-50 8 -20 ${CR} 12 ${CR}`, stroke: 'outline', width: 2.8 },
  ],
  /** The dragon's head, snout to +x, its neck at the origin: antlers, whiskers, a mane at the jaw, a red eye. */
  p05DragonHead: [
    { d: 'M24 -19C22 -32 16 -42 4 -50M16 -40C18 -46 22 -50 27 -53', stroke: 'outline', width: 5.6 },
    { d: 'M24 -19C22 -32 16 -42 4 -50M16 -40C18 -46 22 -50 27 -53', stroke: 'wood', width: 3 },
    { d: 'M70 -1C64 14 48 26 26 26C6 26 -8 34 -24 48M66 -10C60 -26 42 -36 22 -36C4 -36 -10 -46 -22 -60', stroke: 'outline', width: 2.4 },
    { d: 'M28 11L14 31L14 20L1 35L3 20L-11 30L-7 15L-17 16L-8 6L-12 -2L-2 -6L-10 -14L4 -14L-2 -24L10 -17Z', fill: 'fxGreen', stroke: 'outline', width: 1.4 },
    { d: 'M-6 -12C2 -17 12 -20 22 -20C28 -20 33 -18 37 -16C44 -13 50 -11 56 -11C60 -11 63 -13 66 -12C72 -11 76 -7 76 -3C76 0 73 2 70 2L36 3C30 4 26 8 24 13C18 16 6 16 -6 12Z', fill: 'fxGreen' },
    { d: 'M24 13C18 16 6 16 -6 12V5C6 8 16 9 26 8Z', fill: 'woodLight' },
    { d: 'M36 3L70 2C70 5 66 7 62 7L34 9Z', fill: 'outline' },
    { d: 'M34 8L64 6C64 9 60 12 52 13L30 14C26 14 25 11 28 9Z', fill: 'fxGreen', stroke: 'outline', width: 1.4 },
    { d: 'M42 3l1.4 3l1.4 -3ZM50 2.8l1.4 3l1.4 -3ZM58 2.6l1.4 3l1.4 -3ZM65 2.4l1.2 2.6l1.2 -2.6ZM38 8.6l1.2 -2.6l1.2 2.6Z', fill: 'fxWhite' },
    { d: 'M-6 -12C2 -17 12 -20 22 -20C28 -20 33 -18 37 -16C44 -13 50 -11 56 -11C60 -11 63 -13 66 -12C72 -11 76 -7 76 -3C76 0 73 2 70 2L36 3C30 4 26 8 24 13C18 16 6 16 -6 12', stroke: 'outline', width: O },
    { d: 'M24 -19C30 -25 41 -23 47 -13C40 -16 32 -17 26 -15Z', fill: 'fxGreen', stroke: 'outline', width: 1.3 },
    { d: 'M31 -11Q37 -16 44 -11Q37 -7.6 31 -11Z', fill: 'fxRed', stroke: 'outline', width: 1.1 },
    { d: 'M37.6 -13.6V-8.8M68 -8q2 -2 4 0M6 -7q3 3 6 0M2 1q3 3 6 0M12 3q3 3 6 0M14 -12q3 3 6 0', stroke: 'outline', width: 1.1 },
    { d: 'M20 -18C30 -18 44 -13 62 -10', stroke: 'fxWhite', width: 1.4, opacity: 0.45 },
    { d: 'M18 -19C12 -30 2 -38 -14 -44M6 -34C6 -42 9 -48 14 -52M-4 -40C-6 -48 -5 -54 -2 -60', stroke: 'outline', width: 6 },
    { d: 'M18 -19C12 -30 2 -38 -14 -44M6 -34C6 -42 9 -48 14 -52M-4 -40C-6 -48 -5 -54 -2 -60', stroke: 'woodLight', width: 3.4 },
  ],
  /** One of its short legs, from the belly (the origin) down to +y: a tuft at the elbow, pale claws. */
  p05DragonLeg: [
    { d: 'M-10 12L-22 9L-15 17L-23 21L-11 22Z', fill: 'fxGreen', stroke: 'outline', width: 1.2 },
    { d: 'M-6 -4C-10 8 -14 16 -8 24C-4 28 4 30 10 30L10 24C4 24 0 20 2 12C4 6 6 2 6 -4Z', fill: 'fxGreen', stroke: 'outline', width: 1.6 },
    { d: 'M-8 2C-10 10 -11 16 -7 21', stroke: 'outline', width: 1, opacity: 0.35 },
    { d: 'M10 25L18 21M10 28L19 29M8 30L14 36', stroke: 'outline', width: 3.6 },
    { d: 'M10 25L18 21M10 28L19 29M8 30L14 36', stroke: 'woodLight', width: 1.8 },
  ],
  /** The dragon's eye blazing as the wish is granted. */
  p05EyeGlow: [
    { d: circle(0, 0, 14), fill: 'softRed' },
    { d: circle(0, 0, 6), fill: 'glowRed' },
    { d: star(4, 9, 1.2), fill: 'fxWhite' },
  ],
  /** A streak of golden light left by something flying fast, upright like `streak`. */
  p05Streak: [
    { d: ellipse(0, 0, 3.4, 13), fill: 'softGold' },
    { d: ellipse(0, 0, 1, 9), fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A shooting star's trail, lying along -x from its head at the origin. */
  p05Trail: [
    { d: 'M-70 0L0 -7L0 7Z', fill: 'beamGold' },
    { d: circle(0, 0, 9), fill: 'glowGold' },
  ],
  /** The sky gone dark round it, a dome fading at its edges, storm clouds dimly lit. Its foot is the ledge (y = 30). */
  darkSky: [
    { d: 'M-118 30C-118 -120 118 -120 118 30Z', fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-104 30C-104 -104 104 -104 104 30Z', fill: 'fxBlack', opacity: 0.35 },
    { d: 'M-90 30C-90 -88 90 -88 90 30Z', fill: 'fxBlack', opacity: 0.45 },
    {
      d: 'M-80 -52C-72 -62 -56 -60 -50 -52C-42 -62 -22 -58 -20 -50C-10 -55 4 -54 6 -47H-80ZM28 -62C36 -70 52 -68 56 -62C64 -67 78 -63 80 -55H26Z',
      fill: 'fxGrey',
      opacity: 0.28,
    },
    { d: 'M-80 -47H6M26 -55H80', stroke: 'fxGrey', width: 1.1, opacity: 0.45 },
  ],
} satisfies Record<string, readonly Shape[]>;

/** Move a path made only of M, L, C, Q and Z commands (absolute) by `dy`. */
function shiftY(d: string, dy: number): string {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 === 1 ? String(r2(Number(n) + dy)) : n));
}

export const SPRITES_SUPER_05: Record<keyof typeof sprites, readonly Shape[]> = sprites;
