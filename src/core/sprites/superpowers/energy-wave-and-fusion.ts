/**
 * Sprite pack for the superpowers in ../../superpowers/energy-wave-and-fusion.ts: shaped hands for the poses, an energy
 * ball and a beam, a great gathered sphere, a mirror-image dance partner, a
 * copy of the avatar caught mid-vanish, and the climbing readout of a
 * power-measuring eyepiece.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, O, r2, spritePack, star } from '../../shape-kit';

// ── hands ─────────────────────────────────────────────────────────────────
// Body-coloured like its own round hands, with fingers drawn as a thick
// outline stroke under a thinner body-coloured one, so each finger is inked.

/** Fingers curled down like claws, as if cupping a ball below. Turn it 180° for the lower hand. */
const CLAW_FINGERS = 'M-3.6 0.4Q-4.8 3.8 -2.8 5.6M-0.4 1.2Q-0.8 5 1.2 6.2M2.8 0.4Q3.6 3.6 5.2 4.6';
/** An open palm, fingers fanned toward -y and the thumb out to the side. */
const FAN_FINGERS = 'M-2.6 -2.2L-5.6 -7.8M-0.6 -3.2L-1.4 -9.6M1.6 -3.2L3 -9.2M3.2 -1.8L6.8 -6.6M3.8 1.4L8 0.4';
const TWO_FINGERS = 'M-1.5 -2.6L-2 -10.6M1.6 -2.6L1.9 -10.4';
const ONE_FINGER = 'M0.6 -2.8L0.9 -11.2';
const FIST = ellipse(0, 0.6, 4.7, 4.3);

function hand(fingers: string, palm: string, extra?: Shape): Shape[] {
  const shapes: Shape[] = [
    { d: fingers, stroke: 'outline', width: 3.8 },
    { d: palm, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: fingers, stroke: 'body', width: 1.8 },
  ];
  if (extra) shapes.push(extra);
  return shapes;
}

// ── the copy of itself caught breaking into streaks ───────────────────────
/** The body's silhouette sliced into horizontal bands, each pushed sideways by `shift`. */
function bands(shift: readonly number[], gap: number): string {
  let d = '';
  const count = shift.length;
  for (let i = 0; i < count; i++) {
    const y0 = -26 + (52 * i) / count + gap;
    const y1 = -26 + (52 * (i + 1)) / count - gap;
    const ym = (y0 + y1) / 2;
    const w0 = Math.sqrt(Math.max(0, 26 * 26 - y0 * y0));
    const wm = Math.sqrt(Math.max(0, 26 * 26 - ym * ym));
    const w1 = Math.sqrt(Math.max(0, 26 * 26 - y1 * y1));
    const dx = shift[i] ?? 0;
    d +=
      `M${r2(dx - w0)} ${r2(y0)}L${r2(dx + w0)} ${r2(y0)}L${r2(dx + wm)} ${r2(ym)}L${r2(dx + w1)} ${r2(y1)}` +
      `L${r2(dx - w1)} ${r2(y1)}L${r2(dx - wm)} ${r2(ym)}Z`;
  }
  return d;
}

// ── the readout's numerals ────────────────────────────────────────────────
// Seven-segment glyphs, leaning a little, like a display read off a lens.
const SEGMENTS: readonly string[] = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const SEG_ENDS: Record<string, readonly [number, number, number, number]> = {
  a: [-1.6, -3.2, 1.6, -3.2],
  b: [1.6, -3.2, 1.6, 0],
  c: [1.6, 0, 1.6, 3.2],
  d: [-1.6, 3.2, 1.6, 3.2],
  e: [-1.6, 0, -1.6, 3.2],
  f: [-1.6, -3.2, -1.6, 0],
  g: [-1.6, 0, 1.6, 0],
};
function digit(n: number): Shape[] {
  let d = '';
  for (const seg of SEGMENTS[n] ?? '') {
    const end = SEG_ENDS[seg];
    if (!end) continue;
    const [x0, y0, x1, y1] = end;
    d += `M${r2(x0 - 0.24 * y0)} ${y0}L${r2(x1 - 0.24 * y1)} ${y1}`;
  }
  return [
    { d, stroke: 'fxGreen', width: 2.6, opacity: 0.85 },
    { d, stroke: 'fxWhite', width: 1.1 },
  ];
}

// ── the energy wave ───────────────────────────────────────────────────────
/** The charge between the palms, radius 12: haze, light leaking out, a glowing body, a white heart, crackle. */
function BALL(leaks: string, crackle: string): Shape[] {
  return [
    { d: circle(0, 0, 24), fill: 'softCyan' },
    { d: leaks, fill: 'softWhite' },
    { d: circle(0, 0, 13), fill: 'glowCyan' },
    { d: circle(0, 0, 10.5), fill: 'fxCyan', opacity: 0.65 },
    { d: circle(-0.5, -0.5, 8.5), fill: 'glowWhite' },
    { d: circle(-0.5, -0.5, 4.4), fill: 'fxWhite' },
    { d: crackle, stroke: 'fxWhite', width: 1.1, opacity: 0.9 },
    { d: circle(0, 0, 10.8), stroke: 'fxBlue', width: 0.7, opacity: 0.6 },
  ];
}

/** One unit of the beam, ten long and `half` either side of its axis: haze, a blue body, a white core, streaming lines, crisp edges. */
function BEAM(half: number, lines: string): Shape[] {
  const bar = (h: number): string => `M0 ${-h}H10V${h}H0Z`;
  return [
    { d: bar(half * 1.6), fill: 'softBlue', opacity: 0.85 },
    { d: bar(half), fill: 'fxBlue', opacity: 0.6 },
    { d: bar(half * 0.88), fill: 'beamCyan' },
    { d: bar(half * 0.3), fill: 'fxWhite' },
    { d: lines, fill: 'fxWhite', opacity: 0.6 },
    { d: `M0 ${-half - 0.5}H10V${-half + 0.5}H0ZM0 ${half - 0.5}H10V${half + 0.5}H0Z`, fill: 'fxCyan' },
  ];
}

/** The head of the beam, about 22 across the middle: haze, a blue-white body, a white heart, a bright leading rim, licks of flame. */
function HEAD(licks: string, sparks: string): Shape[] {
  return [
    { d: circle(4, 0, 36), fill: 'softCyan' },
    { d: licks, fill: 'fxCyan', opacity: 0.75 },
    { d: ellipse(2, 0, 25, 24), fill: 'glowBlue' },
    { d: ellipse(2, 0, 21, 20), fill: 'fxCyan', opacity: 0.6 },
    { d: ellipse(4, 0, 18, 17), fill: 'glowWhite' },
    { d: ellipse(6, 0, 10, 9), fill: 'fxWhite' },
    { d: 'M0 -20Q18 -18 23 0Q18 18 0 20', stroke: 'fxWhite', width: 1.8 },
    { d: 'M-2 -21.6Q20 -20 25.4 0Q20 20 -2 21.6', stroke: 'fxBlue', width: 1, opacity: 0.7 },
    { d: sparks, fill: 'fxWhite' },
  ];
}

/** Light splashing back off whatever the beam hits. */
function SPLASH(turn: number): Shape[] {
  return [
    { d: circle(0, 0, 34), fill: 'softWhite', opacity: 0.8 },
    { d: star(11, 32, 11, turn), fill: 'glowCyan' },
    { d: star(11, 22, 8, turn + 16), fill: 'fxWhite', opacity: 0.9 },
    { d: circle(0, 0, 9), fill: 'fxWhite' },
  ];
}

// ── the great sphere ──────────────────────────────────────────────────────
/** The sphere, radius 30: a soft haze, a body of light, currents, a white heart, a crisp rim. */
function SPHERE(currents: string, sparks: string): Shape[] {
  return [
    { d: circle(0, 0, 50), fill: 'softCyan', opacity: 0.9 },
    { d: circle(0, 0, 30.5), fill: 'fxCyan', opacity: 0.7 },
    { d: circle(-3, -4, 28), fill: 'glowWhite' },
    // The shadow side, lower right, so it reads as a ball and not a disc.
    { d: 'M23 -19A30 30 0 0 1 -19 23A33 33 0 0 0 23 -19Z', fill: 'fxBlue', opacity: 0.35 },
    { d: currents, stroke: 'fxWhite', width: 1.5, opacity: 0.6 },
    { d: circle(-3, -4, 13), fill: 'glowWhite' },
    { d: circle(-3, -4, 6.5), fill: 'fxWhite' },
    { d: 'M-22 -12Q-18 -21 -8 -25', stroke: 'fxWhite', width: 2.4, opacity: 0.9 },
    { d: circle(0, 0, 30), stroke: 'fxCyan', width: 2.2, opacity: 0.8 },
    { d: circle(0, 0, 29.2), stroke: 'fxWhite', width: 0.9, opacity: 0.9 },
    { d: circle(0, 0, 31.4), stroke: 'fxBlue', width: 0.8, opacity: 0.55 },
    { d: sparks, stroke: 'fxWhite', width: 1.4 },
  ];
}

// The body copied, as `buddy` in superpowers/golden-transformation.ts draws it.
const BODY_SHADE: Shape = { d: circle(0, 0, 26), fill: 'shade' };
const BODY_FILL: Shape = { d: circle(-1.6, -1.8, 24), fill: 'body' };
const BODY_SHINE: Shape = {
  d: 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z',
  fill: 'paper',
  opacity: 0.4,
};

const sprites = {
  /** A hand cupped like a claw, fingers curling down round a ball below it. */
  cuppedClaw: hand(CLAW_FINGERS, ellipse(0, -1, 5.2, 3.8)),
  /** An open hand, fingers spread toward -y: palms thrust out, or held up to the sky. */
  thrustPalm: hand(FAN_FINGERS, circle(0, 0, 4.7)),
  /** Two fingers raised together, for pressing to the forehead. Fingers point toward -y. */
  foreheadFingers: hand(TWO_FINGERS, FIST, { d: 'M-3.2 2.6Q0 4.2 3.2 2.4', stroke: 'outline', width: 0.9, opacity: 0.6 }),
  /** A fist with the index finger out, toward -y. */
  fusePoint: hand(ONE_FINGER, FIST, { d: 'M-3.2 2.6Q0 4.2 3.2 2.4', stroke: 'outline', width: 0.9, opacity: 0.6 }),

  // ── the cupped-hands energy wave ──────────────────────────────────────────
  /** A ball of blue-white light held between cupped hands, light leaking out between the fingers. Two drawings to flicker between. */
  p01BallA: BALL('M8 -2L30 -5L30 -2L8 2ZM-8 -1L-26 -4L-26 -1L-8 2ZM6 3L22 8L21 10L5 5ZM-6 3L-20 9L-21 7L-5 1Z', 'M-10 -4Q-6 -9 0 -10M4 9Q9 6 10 1'),
  p01BallB: BALL('M8 -1L24 -2L24 0L8 2ZM-8 -2L-30 -5L-30 -2L-8 1ZM6 -3L20 -8L21 -6L6 -1ZM-6 3L-23 7L-23 5L-5 1Z', 'M-9 5Q-10 -2 -5 -8M6 -9Q11 -4 9 4'),
  /** The ball's light falling on the body beside it: drawn behind. */
  p01HipLight: [{ d: circle(0, 0, 40), fill: 'softCyan' }],
  /** One unit of the beam, ten long from x = 0: stretch it with `sx`. Two drawings to flicker between. */
  p01BeamA: BEAM(16, 'M0 -10.4H10V-9.6H0ZM0 9H10V9.8H0Z'),
  p01BeamB: BEAM(15, 'M0 -8.4H10V-7.6H0ZM0 10.4H10V11.2H0Z'),
  /** The bright, rounded head that leads the beam. */
  p01HeadA: HEAD('M-6 -20Q-14 -27 -24 -23Q-15 -21 -9 -16ZM-6 20Q-13 25 -21 22Q-14 20 -8 16Z', star(4, 5, 1.4, -90, 27, -12) + star(4, 4, 1.2, -90, 29, 9)),
  p01HeadB: HEAD('M-6 -20Q-12 -25 -21 -22Q-14 -20 -9 -16ZM-6 20Q-14 27 -24 24Q-15 21 -8 16Z', star(4, 4, 1.2, -90, 28, -6) + star(4, 5, 1.4, -90, 25, 14)),
  /** The blaze where the beam leaves the palms. */
  p01Muzzle: [
    { d: circle(0, 0, 24), fill: 'softCyan' },
    { d: star(9, 21, 7), fill: 'fxCyan', opacity: 0.7 },
    { d: circle(0, 0, 13), fill: 'glowWhite' },
    { d: star(9, 14, 5, -70), fill: 'fxWhite' },
    { d: circle(0, 0, 6), fill: 'fxWhite' },
  ],
  /** Light splashing back off the rock where the head meets it. Two drawings to flicker between. */
  p01SplashA: SPLASH(-90),
  p01SplashB: SPLASH(-74),
  /** A hard spark flung off the splash. */
  p01Spark: [{ d: 'M-6 0L0 -1.4L6 0L0 1.4Z', fill: 'fxWhite', stroke: 'fxCyan', width: 0.6 }],
  /** Cracks in the ground under braced feet, drawn on the ground at the origin. */
  p01Cracks: [
    { d: ellipse(-2, 0, 34, 2.2), fill: 'softBlack', opacity: 0.35 },
    { d: 'M-22 0L-30 1.6L-42 1M-26 0.6L-30 2.6M-12 0L-16 2L-24 2.8M14 0L22 2L32 2M24 1L30 2.8', stroke: 'outline', width: 1.2, opacity: 0.5 },
  ],
  /** Cracks spreading through the rock as the beam bores in, glowing from inside. On the rock's own frame. */
  p01RockCracks: [
    { d: 'M-16 -36L-8 -24L-14 -12L-8 0M-8 -24L4 -22L10 -32M4 -22L8 -8L18 -2M-20 -16L-28 -10', stroke: 'outline', width: 2 },
    { d: 'M-16 -36L-8 -24L-14 -12L-8 0M-8 -24L4 -22L10 -32M4 -22L8 -8L18 -2M-20 -16L-28 -10', stroke: 'fxCyan', width: 0.9 },
  ],
  /** A chunk of the rock, thrown when it bursts. */
  p01Chunk: [
    { d: 'M-6 2L-4 -5L3 -6L7 -1L4 5L-3 5Z', fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: 'M3 -6L7 -1L4 5L1 0Z', fill: 'outline', opacity: 0.3 },
  ],

  /** A mote of borrowed energy drifting in. */
  gatherMote: [
    { d: circle(0, 0, 3.4), fill: 'fxCyan', opacity: 0.45 },
    { d: circle(0, 0, 1.7), fill: 'fxWhite' },
  ],

  // ── the great sphere of borrowed energy ───────────────────────────────────
  /** A speck of borrowed energy from far away: a point of light with a cyan halo. */
  p01Speck: [
    { d: circle(0, 0, 5.2), fill: 'glowCyan' },
    { d: circle(0, 0, 1.9), fill: 'fxCyan' },
    { d: circle(0, 0, 1.1), fill: 'fxWhite' },
  ],
  /** The great sphere, radius 30 at scale 1: haze, a glowing body, currents, a white heart, a crisp rim. Two drawings to shimmer between. */
  p01SphereA: SPHERE('M-23 8Q-9 23 14 16M17 -17Q26 -3 20 10M-15 -21Q0 -28 11 -24M-9 3Q2 11 13 2', 'M-19 -4L-16 -6M8 19L11 18M22 -10L24 -7'),
  p01SphereB: SPHERE('M-25 -2Q-20 16 -2 22M23 -8Q25 7 14 19M-6 -27Q9 -27 18 -18M-11 -8Q-2 -14 8 -9', 'M-21 6L-18 9M14 -21L17 -19M3 24L6 23'),
  /** A thin ripple of light off the sphere as it throbs, radius 30: let it grow and fade as a particle. */
  p01Ripple: [
    { d: circle(0, 0, 30), stroke: 'fxCyan', width: 0.9, opacity: 0.8 },
    { d: circle(0, 0, 30), stroke: 'fxWhite', width: 0.4 },
  ],
  /** The wake it leaves through the sky: a bar of light lying flat, trailing off to -x from the origin. Turn it along the flight. */
  p01Trail: [
    // Soft-edged throughout: long ellipses whose light fades out to every edge, tapering off behind.
    { d: ellipse(-62, 0, 74, 38), fill: 'softCyan', opacity: 0.55 },
    { d: ellipse(-52, 0, 60, 24), fill: 'softWhite', opacity: 0.45 },
    { d: ellipse(-48, 0, 56, 18), fill: 'beamCyan', opacity: 0.75 },
    { d: ellipse(-36, 0, 40, 8), fill: 'beamWhite', opacity: 0.6 },
  ],
  /** A crag far off on the horizon, standing on the ground at the origin: the target. */
  p01Crag: [
    { d: 'M-34 0L-28 -14L-22 -18L-19 -34L-10 -40L-4 -52L6 -48L11 -36L18 -32L22 -18L30 -12L36 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M6 -48L11 -36L18 -32L22 -18L30 -12L36 0H8L12 -18L4 -30L6 -48Z', fill: 'outline', opacity: 0.28 },
    { d: 'M-24 -16L-19 -30M-12 -36L-6 -46M-16 -4L-10 -20L-4 -24M14 -24L18 -10', stroke: 'fxWhite', width: 1.3, opacity: 0.45 },
    { d: 'M-4 -38L-1 -26L-6 -14M20 -20L24 -8', stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: 'M-40 0H42', stroke: 'outline', width: 1.2, opacity: 0.5 },
  ],
  /** A faint ground line, running far to either side of the origin. */
  p01Ground: [
    // A thin line that tapers to nothing at both ends, with a very faint soft shadow under it.
    { d: ellipse(20, 0, 300, 4), fill: 'softGrey', opacity: 0.22 },
    { d: ellipse(20, 0, 330, 1), fill: 'fxGrey', opacity: 0.4 },
  ],
  /** Light on the ground from far overhead. */
  p01GroundGlow: [{ d: ellipse(0, 0, 70, 9), fill: 'softCyan' }],
  /** The dome of light where it lands, standing on the ground at the origin. */
  p01Dome: [
    { d: 'M-78 0A78 74 0 0 1 78 0Z', fill: 'softCyan' },
    { d: 'M-56 0A56 56 0 0 1 56 0Z', fill: 'glowWhite' },
    { d: 'M-52 0A52 52 0 0 1 52 0Z', fill: 'fxCyan', opacity: 0.25 },
    { d: 'M-34 0A34 32 0 0 1 34 0Z', fill: 'fxWhite', opacity: 0.92 },
    { d: 'M-52 0A52 52 0 0 1 52 0', stroke: 'fxCyan', width: 3, opacity: 0.8 },
    { d: 'M-50 0A50 50 0 0 1 50 0', stroke: 'fxWhite', width: 1.2 },
    { d: 'M-30 -36Q-10 -48 12 -44M-42 -14Q-36 -30 -24 -40', stroke: 'fxWhite', width: 1.6, opacity: 0.8 },
    { d: ellipse(0, 0, 96, 9), fill: 'glowWhite' },
    { d: star(4, 9, 2.4, -90, -64, -30) + star(4, 7, 2, -90, 60, -40) + star(4, 8, 2.2, -90, 20, -64), fill: 'fxWhite' },
  ],
  /** A whole picture of white, and one of black: the impact frames. */
  p01WhiteFrame: [{ d: 'M-500 -400H500V400H-500Z', fill: 'fxWhite' }],
  p01BlackFrame: [{ d: 'M-500 -400H500V400H-500Z', fill: 'fxBlack' }],
  /** The whole sky lit up round the dome. */
  p01SkyLight: [{ d: ellipse(0, 0, 150, 110), fill: 'softCyan' }],
  /** The dome as a hard white shape, for the black impact frame. */
  p01DomeCut: [
    { d: 'M-52 0A52 52 0 0 1 52 0Z', fill: 'fxWhite' },
    { d: 'M-90 0Q0 -8 90 0Q0 6 -90 0Z', fill: 'fxWhite' },
  ],
  /** The shock racing back across the ground: a low, leaning wall of light and dust, its front at -x. */
  p01Wave: [
    { d: 'M-6 0Q-10 -22 4 -34Q26 -20 44 0Z', fill: 'softWhite', opacity: 0.8 },
    { d: 'M-4 0Q-7 -18 4 -28', stroke: 'fxWhite', width: 2.6 },
    { d: 'M2 0Q0 -12 10 -20M12 0Q12 -8 20 -12', stroke: 'fxCyan', width: 1.6, opacity: 0.8 },
    { d: ellipse(14, -2, 22, 4), fill: 'fxGrey', opacity: 0.45 },
  ],
  /** A scorched crater left on the ground, its rim still glowing. */
  p01Crater: [
    { d: ellipse(0, 0, 46, 6), fill: 'softCyan', opacity: 0.5 },
    { d: 'M-36 0Q0 -6 36 0Q0 2.4 -36 0Z', fill: 'outline', opacity: 0.6 },
    { d: 'M-36 0Q0 -6 36 0', stroke: 'fxCyan', width: 1.6, opacity: 0.9 },
    { d: 'M-30 -1L-34 -6M-16 -3L-18 -9M10 -3L14 -10M26 -2L32 -7', stroke: 'outline', width: 1.6, opacity: 0.8 },
  ],

  /**
   * Its dance partner: a copy of itself looking left with a determined
   * frown, exactly as it looks itself on the right. Draw it flipped
   * (`sx` = -1) for the mirror image on the left.
   */
  fuseTwin: [
    BODY_SHADE,
    BODY_FILL,
    BODY_SHINE,
    { d: 'M-12.9 -9V4.5M7.9 -9V4.5', stroke: 'eye', width: 8.4 },
    { d: 'M-18.4 -19H-7.4V-8.2L-18.4 -12.6ZM2.4 -19H13.4V-12.6L2.4 -8.2Z', fill: 'body' },
    { d: circle(-14.4, -5.4, 1.9) + circle(6.4, -5.4, 1.9), fill: 'paper' },
  ],
  /** A white disc the size of the body: the partner's impact frame. */
  fuseWhite: [{ d: circle(0, 0, 26.4), fill: 'fxWhite' }],
  /** The flash of light that swallows both dancers. */
  fuseFlare: [
    // Soft all the way out: a golden haze, soft rays, a glowing body and only a small hard white heart.
    { d: circle(0, 0, 72), fill: 'softGold' },
    { d: star(14, 66, 14), fill: 'softWhite' },
    { d: star(14, 50, 12, -77), fill: 'glowGold', opacity: 0.8 },
    { d: circle(0, 0, 44), fill: 'glowWhite' },
    { d: circle(0, 0, 30), fill: 'softWhite' },
    { d: circle(0, 0, 18), fill: 'fxWhite', opacity: 0.9 },
  ],

  /** Soft golden rays behind the one that is left: thin spokes whose light fades out toward their tips. */
  p01Rays: [
    { d: star(12, 78, 7), fill: 'softGold' },
    { d: star(12, 56, 4, 15), fill: 'softWhite', opacity: 0.6 },
  ],
  /** A copy of itself with its eyes shut in concentration, head a little bowed. */
  blinkSelf: [
    BODY_SHADE,
    BODY_FILL,
    BODY_SHINE,
    { d: 'M-15.4 0Q-10.4 1.6 -5.8 -0.8M5.8 -0.8Q10.4 1.6 15.4 0', stroke: 'eye', width: 3.6 },
    { d: 'M-14.6 -8.6L-6.6 -6.6M6.6 -6.6L14.6 -8.6', stroke: 'eye', width: 1.6, opacity: 0.5 },
  ],
  /**
   * The pale ghost of itself left where it just was: a white-washed copy with
   * a bright rim, so it reads as light on the dark theme and as a body-coloured
   * outline on the light one, never as a dark smudge.
   */
  blinkGhost: [
    // No fill: a light outline only, so it never reads as a dark ball on a dark page.
    { d: circle(0, 0, 25.2), stroke: 'fxCyan', width: 6, opacity: 0.22 },
    { d: circle(0, 0, 25.2), stroke: 'fxCyan', width: 2.4, opacity: 0.8 },
    { d: circle(0, 0, 27.4), stroke: 'fxBlue', width: 0.8, opacity: 0.55 },
    { d: circle(0, 0, 25.2), stroke: 'fxWhite', width: 1.3 },
    { d: 'M-15.4 0Q-10.4 1.6 -5.8 -0.8M5.8 -0.8Q10.4 1.6 15.4 0', stroke: 'fxWhite', width: 2.4, opacity: 0.9 },
    { d: 'M-34 -10H-28M-36 6H-30M28 -4H34M30 12H36', stroke: 'fxCyan', width: 1.2, opacity: 0.7 },
  ],
  /** Itself breaking up into horizontal streaks as it vanishes. Two drawings to flicker between. */
  blinkBandsA: [
    { d: 'M-46 -14H-30M-52 4H-34M30 -6H50M34 12H56M-40 20H-28', stroke: 'ink', width: 1.1, opacity: 0.45 },
    { d: bands([-5, 6, -3, 8, -6, 3], 0.9), fill: 'body', stroke: 'outline', width: 1.2 },
    { d: 'M-18 -12H6M-10 4H20M-16 16H4', stroke: 'paper', width: 1.4, opacity: 0.6 },
  ],
  blinkBandsB: [
    { d: 'M-50 -8H-34M-44 10H-30M32 -16H48M28 6H52M36 18H48', stroke: 'ink', width: 1.1, opacity: 0.45 },
    { d: bands([7, -6, 9, -4, 5, -8], 1.3), fill: 'body', stroke: 'outline', width: 1.2 },
    { d: 'M-8 -16H16M-20 -2H8M-2 12H22', stroke: 'paper', width: 1.4, opacity: 0.6 },
  ],

  /** The eyepiece's numerals, one glyph each. */
  meterDigit0: digit(0),
  meterDigit1: digit(1),
  meterDigit2: digit(2),
  meterDigit3: digit(3),
  meterDigit4: digit(4),
  meterDigit5: digit(5),
  meterDigit6: digit(6),
  meterDigit7: digit(7),
  meterDigit8: digit(8),
  meterDigit9: digit(9),
  /** A close-up of the lens read-out, held off to the side like a manga inset, with a line back to the lens. */
  meterPanel: [
    { d: 'M-24 9L-33 21', stroke: 'fxGreen', width: 1.3 },
    { d: 'M-24 -9H24V9H-24Z', fill: 'fxGreen', opacity: 0.28 },
    { d: 'M-24 -9H24V9H-24Z', stroke: 'fxGreen', width: 1.4 },
    { d: 'M-24 -4V-9H-18M24 4V9H18', stroke: 'fxWhite', width: 1.3 },
    { d: circle(-33, 21, 1.4), fill: 'fxGreen' },
  ],
  /** The marker that tracks the target across the lens. */
  meterReticle: [
    { d: 'M0 -2.6L2.4 1.6H-2.4Z', stroke: 'fxRed', width: 1.1 },
    { d: 'M-4.4 -4.4H-2.6M-4.4 -4.4V-2.6M4.4 4.4H2.6M4.4 4.4V2.6M4.4 -4.4H2.6M4.4 -4.4V-2.6M-4.4 4.4H-2.6M-4.4 4.4V2.6', stroke: 'fxRed', width: 0.9 },
  ],
  /** Soot round the eye where the eyepiece blew up. Drawn in body units, about the body's centre. */
  meterSoot: [
    { d: ellipse(11, -13.4, 8, 3.2) + ellipse(20.4, -3, 3.4, 6.4) + ellipse(9.6, 8.6, 6.6, 2.6) + circle(3.4, -8, 2.2) + circle(22, 9, 1.6), fill: 'fxBlack', opacity: 0.5 },
    { d: 'M5 -15.6L7.4 -12.6M15.8 -15.8L14.4 -12.2M22.6 -7L19.6 -5.4', stroke: 'fxBlack', width: 1, opacity: 0.5 },
  ],
  /** A pillar of golden light rising off the ground far away: someone powering up. Stands on the ground at the origin. */
  p01Pillar: [
    { d: ellipse(0, 0, 52, 10), fill: 'softGold' },
    { d: 'M-24 0L-15 -170H15L24 0Z', fill: 'softGold' },
    { d: ellipse(0, -60, 15, 66), fill: 'glowGold' },
    { d: ellipse(0, -50, 3, 50), fill: 'fxWhite', opacity: 0.85 },
    { d: 'M-24 0L-15 -170M24 0L15 -170', stroke: 'fxGold', width: 1.2, opacity: 0.6 },
    { d: 'M-18 -40L-16 -46L-14 -40ZM14 -80L16 -88L18 -80ZM-10 -110L-8 -118L-6 -110Z', fill: 'fxGold' },
  ],
  /** The far-off figure in the pillar: a small dark silhouette with spiky hair and a gold rim. */
  p01Rival: [
    { d: 'M-9 -4L-12 -16L-5 -10L-3 -20L2 -11L7 -19L8 -9L13 -14L10 -3Z', fill: 'fxBlack', stroke: 'fxGold', width: 1 },
    { d: circle(0, 0, 10), fill: 'fxBlack', stroke: 'fxGold', width: 1.2 },
    { d: 'M-5.5 -2L-2 -1M2 -1L5.5 -2', stroke: 'fxWhite', width: 1.3 },
  ],
  /** A shard of the burst lens. */
  meterShard: [{ d: 'M-2.8 -1.8L2.6 -2.8L1.8 2.4L-2.2 2Z', fill: 'fxGreen', stroke: 'outline', width: 0.9, opacity: 0.9 }],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
