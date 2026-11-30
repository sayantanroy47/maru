/**
 * Sprite pack for the superpowers in ../../superpowers/sports.ts: seven sports moves. A dunk held at the
 * top of the jump, a dipping shot kicked off a leg wound right back, a quick
 * spiked from above a wall of blockers, a dribble through defenders with one
 * eye trailing light, a figure-of-eight weave throwing hooks at a heavy bag,
 * a serve that kicks up off the court, and a spin on ice.
 *
 * Every name here starts with `p22`, so no two packs can pick the same name.
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each.
 */
import { circle, ellipse, noise, O, r2, spritePack, star } from '../../shape-kit';
import type { Shape } from '../../shapes';

// ── helpers ─────────────────────────────────────────────────────────────────

/** A closed path through the points, as straight lines. */
const poly = (points: readonly (readonly [number, number])[]): string =>
  points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`).join('') + 'Z';

/** Few thin speed lines round the edge of the frame, leaving the middle clear. */
const thinRays = (seed: number, count: number): string => {
  let d = '';
  for (let i = 0; i < count; i++) {
    const angle = ((i + 0.5 * (seed % 2)) / count) * Math.PI * 2 + (noise(i, seed) - 0.5) * 0.2;
    const inner = 54 + noise(i, seed + 1) * 10;
    const half = 0.004 + noise(i, seed + 2) * 0.006;
    d +=
      `M${r2(Math.cos(angle - half) * 70)} ${r2(Math.sin(angle - half) * 70)}` +
      `L${r2(Math.cos(angle) * inner)} ${r2(Math.sin(angle) * inner)}` +
      `L${r2(Math.cos(angle + half) * 70)} ${r2(Math.sin(angle + half) * 70)}Z`;
  }
  return d;
};

/**
 * A defender in a jersey, feet at the origin, arms spread high to guard: legs and
 * shoes, a shaded jersey with a number band, a round head, hands up. No face but
 * the eyes, which the two drawings add.
 */
const DEFENDER_BODY: readonly Shape[] = [
  { d: ellipse(0, 0, 15, 2.6), fill: 'softBlack', opacity: 0.5 },
  { d: 'M-6 -14V-3M6 -14V-3', stroke: 'outline', width: 6.4 },
  { d: 'M-6 -14V-3M6 -14V-3', stroke: 'fxGrey', width: 4.2 },
  { d: ellipse(-7.5, -1.6, 5, 2.6) + ellipse(7.5, -1.6, 5, 2.6), fill: 'fxWhite', stroke: 'outline', width: 1.2 },
  { d: 'M-13 -30L-27 -50M13 -30L27 -50', stroke: 'outline', width: 6.6 },
  { d: 'M-13 -30L-27 -50M13 -30L27 -50', stroke: 'fxPurple', width: 4.4 },
  { d: circle(-28, -52, 4.2) + circle(28, -52, 4.2), fill: 'fxGrey', stroke: 'outline', width: 1.3 },
  { d: 'M-14 -34Q-16 -20 -12 -12H12Q16 -20 14 -34Q8 -38 0 -38Q-8 -38 -14 -34Z', fill: 'fxPurple', stroke: 'outline', width: O },
  { d: 'M6 -37Q14 -34 13 -22Q12 -15 10 -12H12Q16 -20 14 -34Q10 -36.6 6 -37Z', fill: 'fxBlack', opacity: 0.28 },
  { d: 'M-13 -18H13', stroke: 'fxWhite', width: 2.2, opacity: 0.85 },
  { d: 'M-2.6 -31.5H2.4L-0.6 -23', stroke: 'fxWhite', width: 1.8 },
  { d: circle(0, -46, 9.5), fill: 'fxGrey', stroke: 'outline', width: O },
  { d: 'M4 -54Q10 -50 9 -43Q8 -39 4 -37Q8 -42 7.6 -47Q7 -51 4 -54Z', fill: 'fxBlack', opacity: 0.22 },
  { d: 'M-5 -52Q-2 -54.5 2 -54', stroke: 'fxWhite', width: 1.1, opacity: 0.7 },
];

/** A regular pentagon, for the patches on a football. */
const pentagon = (cx: number, cy: number, r: number, turn: number): string => {
  const points: [number, number][] = [];
  for (let i = 0; i < 5; i++) {
    const a = ((turn + i * 72) * Math.PI) / 180;
    points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return poly(points);
};

// ── the dunk ────────────────────────────────────────────────────────────────

const BBALL_SEAMS = 'M-7 0H7M0 -7V7M-4.6 -5.3Q-1.6 0 -4.6 5.3M4.6 -5.3Q1.6 0 4.6 5.3';
/** The shadow side of a ball of radius 7, lit from the upper left. */
const BALL_SHADOW = 'M-5.4 4.4A7 7 0 0 0 6.6 -2.4A6.4 6.4 0 0 1 -5.4 4.4Z';
/** The rim, seen a little from below; its centre at the origin. */
const RIM_RX = 11;
const RIM_RY = 3;
const RIM = ellipse(0, 0, RIM_RX, RIM_RY);
const RIM_FRONT = `M${-RIM_RX} 0A${RIM_RX} ${RIM_RY} 0 0 0 ${RIM_RX} 0`;
/** The net: strands from the rim to a narrower ring below, crossed into diamonds. */
const NET = (() => {
  const top: [number, number][] = [];
  const bottom: [number, number][] = [];
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (i / n);
    top.push([-Math.cos(a) * RIM_RX, Math.sin(a) * RIM_RY]);
    bottom.push([-Math.cos(a) * RIM_RX * 0.56, 17 + Math.sin(a) * 1.6]);
  }
  let d = '';
  for (let i = 0; i <= n; i++) {
    const [tx, ty] = top[i]!;
    if (i < n) d += `M${r2(tx)} ${r2(ty)}L${r2(bottom[i + 1]![0])} ${r2(bottom[i + 1]![1])}`;
    if (i > 0) d += `M${r2(tx)} ${r2(ty)}L${r2(bottom[i - 1]![0])} ${r2(bottom[i - 1]![1])}`;
  }
  d += `M${-RIM_RX * 0.56} 17Q0 20.4 ${RIM_RX * 0.56} 17M-8.6 8.4Q0 12.4 8.6 8.4`;
  return d;
})();
/** The backboard, its rim at the origin: glass, the shooter's square, an arm back to the pole. */
const BOARD = 'M-23 -36H23V3H-23Z';
const BOARD_EDGE = 'M23 -36L26.4 -33.6V5.4L23 3Z';
const SQUARE = 'M-8 -15H8V0H-8Z';
/** The pole, standing on a floor 92 below the rim. */
const POLE = 'M8 -16H25V92';
const POLE_BASE = 'M17 86H33Q35 86 35 88V94H15V88Q15 86 17 86Z';

/// ── the dipping shot ────────────────────────────────────────────────────────

const FBALL_LINES = (() => {
  // Seams from each corner of the middle patch out to the edge.
  let d = '';
  for (let i = 0; i < 5; i++) {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    d += `M${r2(Math.cos(a) * 2.3)} ${r2(Math.sin(a) * 2.3)}L${r2(Math.cos(a) * 6)} ${r2(Math.sin(a) * 6)}`;
  }
  return d;
})();
const FBALL_PATCHES = (() => {
  let d = pentagon(0, 0, 2.3, -90);
  for (let i = 0; i < 5; i++) {
    const a = -90 + 36 + i * 72;
    const rad = (a * Math.PI) / 180;
    d += pentagon(Math.cos(rad) * 4.9, Math.sin(rad) * 4.9, 1.3, a);
  }
  return d;
})();
const FBALL_SHADOW = 'M-4.6 3.8A6 6 0 0 0 5.6 -2A5.4 5.4 0 0 1 -4.6 3.8Z';

/** Fire streaming back from a ball at the origin, along -x. Two drawings to flick between. */
const FLAME_OUT_A = 'M3 -9C-8 -12 -20 -6 -34 -11C-27 -5 -40 -3 -62 0C-40 3 -27 5 -34 11C-20 6 -8 12 3 9Z';
const FLAME_MID_A = 'M2 -6.6C-6 -8 -15 -4 -25 -7C-20 -3 -30 -1.4 -44 0C-30 1.4 -20 3 -25 7C-15 4 -6 8 2 6.6Z';
const FLAME_OUT_B = 'M3 -9C-11 -10 -18 -11 -30 -6C-25 -3.6 -42 -4 -58 1.4C-40 3.4 -30 6 -37 12C-22 7 -9 12 3 9Z';
const FLAME_MID_B = 'M2 -6.6C-8 -7 -13 -7 -21 -4C-18 -2.4 -30 -2.4 -41 0.8C-30 2.2 -22 3.6 -27 8C-15 5.4 -6 8 2 6.6Z';
const FLAME_CORE = 'M2 -4.6C-4 -5 -12 -2.4 -24 0C-12 2.4 -4 5 2 4.6Z';
const FLAME_TICKS_A = 'M-30 -13L-36 -16M-46 -6L-54 -8M-40 9L-47 13M-18 12L-22 16';
const FLAME_TICKS_B = 'M-26 -12L-33 -17M-50 -2L-59 -3M-44 8L-50 11M-14 -13L-19 -17';

/** A crescent swept by the kicking foot round the hip: from behind, under, to the front. */
const SWING = (() => {
  const outer: [number, number][] = [];
  const inner: [number, number][] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = Math.PI * (1 - t) + 0.12;
    const thick = 1 + 10 * t * t;
    outer.push([Math.cos(a) * (30 + thick / 2), Math.sin(a) * (30 + thick / 2)]);
    inner.unshift([Math.cos(a) * (30 - thick / 2), Math.sin(a) * (30 - thick / 2)]);
  }
  return poly([...outer, ...inner]);
})();

/**
 * A goal seen side on from the pitch, its mouth facing -x: the near post's
 * foot at the origin, 70 tall; the crossbar running back into the picture to
 * the far post; the net sloping back behind it.
 */
const GOAL_H = 70;
const NET_SHAPE = `M0 ${-GOAL_H}L12 ${-GOAL_H - 6}Q40 -50 46 0H0Z`;
const NET_MESH = (() => {
  let d = '';
  // Strands from the crossbar back down to the ground.
  for (let i = 1; i <= 6; i++) {
    const u = i / 7;
    const tx = 12 * u;
    const ty = -GOAL_H - 6 * u;
    d += `M${r2(tx)} ${r2(ty)}Q${r2(tx + 24)} ${r2(-44 - 4 * u)} ${r2(46 * u + 3)} 0`;
  }
  // Rows across.
  for (let i = 1; i <= 6; i++) {
    const y = -GOAL_H + (GOAL_H * i) / 7;
    const back = 12 + 34 * Math.sqrt(i / 7);
    d += `M0 ${r2(y)}Q${r2(back * 0.6)} ${r2(y - 3)} ${r2(back)} ${r2(y + 2)}`;
  }
  return d;
})();
const NEAR_POST = `M0 0V${-GOAL_H}L12 ${-GOAL_H - 6}`;
const FAR_POST = `M12 ${-GOAL_H - 6}V-4`;

/** A torn hole in a net, its centre at the origin. */
const HOLE = star(11, 9, 4.6, -80);

/// ── the quick ───────────────────────────────────────────────────────────────

/** One long pointed feather from `(x, y)` out at `deg` degrees, `len` long and `w` wide. */
function feather(x: number, y: number, deg: number, len: number, w: number): string {
  const a = (deg * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const nx = -uy;
  const ny = ux;
  const tipX = x + ux * len;
  const tipY = y + uy * len;
  const midX = x + ux * len * 0.55;
  const midY = y + uy * len * 0.55;
  return (
    `M${r2(x + nx * w * 0.3)} ${r2(y + ny * w * 0.3)}` +
    `Q${r2(midX + nx * w)} ${r2(midY + ny * w)} ${r2(tipX)} ${r2(tipY)}` +
    `Q${r2(midX - nx * w * 0.7)} ${r2(midY - ny * w * 0.7)} ${r2(x - nx * w * 0.3)} ${r2(y - ny * w * 0.3)}Z`
  );
}
/**
 * A great black wing spread out from the shoulder: an arm running up and out
 * to the wrist, the long flight feathers hanging from it and fanning out
 * toward the tip, a shorter layer over their roots. `side` -1 is the left wing.
 */
const wingPaths = (side: number): { long: string; short: string; shine: string } => {
  const turn = (deg: number): number => (side < 0 ? deg : 180 - deg);
  let long = '';
  let short = '';
  let shine = '';
  const n = 9;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    // Along the arm: out and up, curving over at the wrist.
    const x = side * (8 + 70 * u);
    const y = -14 - 44 * Math.sin(u * Math.PI * 0.62);
    const deg = turn(100 + 82 * Math.pow(u, 1.2));
    long += feather(x, y, deg, 30 + 30 * Math.pow(u, 0.8), 6.2);
    if (i % 2 === 0) {
      short += feather(x * 0.94, y + 2, turn(96 + 70 * u), 16 + 8 * u, 5.4);
      const a = (deg * Math.PI) / 180;
      shine += `M${r2(x + Math.cos(a) * 6)} ${r2(y + Math.sin(a) * 6)}L${r2(x + Math.cos(a) * (18 + 16 * u))} ${r2(y + Math.sin(a) * (18 + 16 * u))}`;
    }
  }
  // The leading edge of the arm itself.
  short += (() => {
    let d = '';
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      d += `${i === 0 ? 'M' : 'L'}${r2(side * (6 + 72 * u))} ${r2(-18 - 46 * Math.sin(u * Math.PI * 0.62))}`;
    }
    for (let i = 10; i >= 0; i--) {
      const u = i / 10;
      d += `L${r2(side * (8 + 70 * u))} ${r2(-10 - 40 * Math.sin(u * Math.PI * 0.62))}`;
    }
    return d + 'Z';
  })();
  return { long, short, shine };
};
const WING_L = wingPaths(-1);
const WING_R = wingPaths(1);
const WINGS_LONG = WING_L.long + WING_R.long;
const WINGS_SHORT = WING_L.short + WING_R.short;
const WINGS_SHINE = WING_L.shine + WING_R.shine;

/** A wall of three tall blockers beyond the net, arms up and hands spread. Feet on the origin. */
const BLOCKER_BODIES = [0, 20, 40].map((x, i) => {
  const top = -74 - 4 * (i % 2);
  return `M${x - 9} 0V${top + 10}Q${x - 9} ${top} ${x} ${top}Q${x + 9} ${top} ${x + 9} ${top + 10}V0Z`;
}).join('');
const BLOCKER_ARMS = [0, 20, 40].map((x, i) => {
  const top = -74 - 4 * (i % 2);
  return `M${x - 7} ${top + 12}L${x - 9} ${top - 22}M${x + 7} ${top + 12}L${x + 9} ${top - 22}`;
}).join('');
const BLOCKER_HANDS = [0, 20, 40].map((x, i) => {
  const top = -74 - 4 * (i % 2);
  return circle(x - 9, top - 24, 4) + circle(x + 9, top - 24, 4);
}).join('');
const BLOCKER_EYES = [0, 20, 40].map((x, i) => {
  const top = -74 - 4 * (i % 2);
  return `M${x - 5} ${top + 9}L${x - 1.6} ${top + 10.4}M${x + 1.6} ${top + 10.4}L${x + 5} ${top + 9}`;
}).join('');
const BLOCKER_SHADE = [0, 20, 40].map((x, i) => {
  const top = -74 - 4 * (i % 2);
  return `M${x + 3} 0V${top + 8}Q${x + 9} ${top + 4} ${x + 9} ${top + 12}V0Z`;
}).join('');

/** The net seen a little from the side: the near post's foot at the origin, the tape 80 up. */
const NET_TAPE = 'M0 -80L16 -86';
const NET_BAND = 'M0 -80L16 -86V-58L0 -52Z';
const NET_LINES = (() => {
  let d = '';
  for (let i = 1; i < 6; i++) {
    const x = (16 * i) / 6;
    d += `M${r2(x)} ${r2(-80 - x * 0.375)}V${r2(-52 - x * 0.375)}`;
  }
  for (let i = 1; i < 5; i++) {
    const y = -80 + 5.6 * i;
    d += `M0 ${r2(y)}L16 ${r2(y - 6)}`;
  }
  return d;
})();

// ── the weave ───────────────────────────────────────────────────────────────

/** The path of the weave: a figure of eight lying on its side. */
const INFINITY = (() => {
  let d = '';
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    d += `${i === 0 ? 'M' : 'L'}${r2(30 * Math.sin(t))} ${r2(11 * Math.sin(2 * t))}`;
  }
  return d;
})();

const BAG = 'M-11.4 72H11.4Q14.4 72 14.4 76V125Q14.4 132 7.4 132H-7.4Q-14.4 132 -14.4 125V76Q-14.4 72 -11.4 72Z';

// ── the serve ───────────────────────────────────────────────────────────────

const STRINGS = (() => {
  let d = '';
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) {
    const h = 8.4 * Math.sqrt(1 - (x / 6.6) ** 2);
    d += `M${x} ${r2(-24 - h)}V${r2(-24 + h)}`;
  }
  for (const y of [-6, -3, 0, 3, 6]) {
    const w = 6.6 * Math.sqrt(1 - (y / 8.6) ** 2);
    d += `M${r2(-w)} ${r2(-24 + y)}H${r2(w)}`;
  }
  return d;
})();
const CAP_DOME = 'M-16.4 0C-17.4 -13 -9 -19 0 -19C9 -19 17.4 -13 16.4 0Q0 -4 -16.4 0Z';
const CAP_BRIM = 'M-17.6 -0.6Q0 -4.8 17.6 -0.6Q19.4 3 15 4.6Q0 1.4 -15 4.6Q-19.4 3 -17.6 -0.6Z';

// ── the spin ────────────────────────────────────────────────────────────────

/** The avatar's own body, as in `buddy`, for a copy turned on its axis. */
const BODY_SHADE = circle(0, 0, 26);
const BODY_FILL = circle(-1.6, -1.8, 24);
const BODY_SHINE = 'M-17.6 -15.6Q-14 -20.6 -9.4 -21.4Q-8 -19 -11.4 -17.4Q-14.8 -15.4 -16.2 -13.4Z';

/** The body turned `deg` about its upright axis: its eyes slide round and narrow, and go behind. */
function turned(deg: number): readonly Shape[] {
  const shapes: Shape[] = [
    { d: BODY_SHADE, fill: 'shade' },
    { d: BODY_FILL, fill: 'body' },
    { d: BODY_SHINE, fill: 'paper', opacity: 0.4 },
  ];
  for (const at of [-23.6, 23.6]) {
    const a = ((at + deg) * Math.PI) / 180;
    if (Math.cos(a) < 0.12) continue;
    const x = r2(26 * Math.sin(a) * 0.96);
    const w = r2(8.4 * Math.cos(a));
    shapes.push({ d: `M${x} -9.5V4.5`, stroke: 'eye', width: w });
    if (Math.cos(a) > 0.5) shapes.push({ d: circle(r2(x - 1.4 * Math.cos(a)), -7.6, r2(1.9 * Math.cos(a))), fill: 'paper' });
  }
  return shapes;
}

const SPARKLE ='M0 -4.6L1.1 -1.1L4.6 0L1.1 1.1L0 4.6L-1.1 1.1L-4.6 0L-1.1 -1.1Z';
const ROSE = 'M-4.6 -1C-5.4 -5 -2.6 -6.8 0 -5.8C2.6 -7 5.6 -5 4.6 -1C4 2.4 1.6 3.6 0 3.6C-1.6 3.6 -4 2.4 -4.6 -1Z';

const sprites = {
  // ── the dunk ──────────────────────────────────────────────────────────────
  /** A basketball, lit from the upper left. */
  p22Bball: [
    { d: circle(0, 0, 7), fill: 'fxOrange' },
    { d: BALL_SHADOW, fill: 'fxRed', opacity: 0.45 },
    { d: BBALL_SEAMS, stroke: 'outline', width: 1.1 },
    { d: 'M-4.8 -3.2Q-3.6 -5.2 -1.4 -5.8', stroke: 'fxWhite', width: 1.3, opacity: 0.75 },
    { d: circle(0, 0, 7), stroke: 'outline', width: O },
  ],
  /** The backboard on its pole, seen from the court; the rim's centre at the origin, the floor 92 below. */
  p22Board: [
    { d: POLE, stroke: 'outline', width: 6.4 },
    { d: POLE, stroke: 'fxGrey', width: 4 },
    { d: 'M23 -14V92', stroke: 'fxWhite', width: 1, opacity: 0.45 },
    { d: POLE_BASE, fill: 'fxBlue', stroke: 'outline', width: 1.3 },
    { d: BOARD_EDGE, fill: 'fxGrey', stroke: 'outline', width: 1.2 },
    { d: BOARD, fill: 'fxWhite', opacity: 0.94 },
    { d: 'M-23 -36H-6L-23 -12Z', fill: 'fxCyan', opacity: 0.22 },
    { d: 'M2 -36H12L-14 3H-23Z', fill: 'fxCyan', opacity: 0.12 },
    { d: 'M-20 -33H20V0H-20Z', stroke: 'fxGrey', width: 0.8, opacity: 0.6 },
    { d: BOARD, stroke: 'outline', width: O },
    { d: SQUARE, stroke: 'outline', width: 3.4 },
    { d: SQUARE, stroke: 'fxRed', width: 1.8 },
    { d: 'M-4 0V2.6H4V0', fill: 'fxGrey', stroke: 'outline', width: 1 },
  ],
  /** The rim and its net, hanging from the origin. */
  p22Hoop: [
    { d: NET, stroke: 'outline', width: 2.2, opacity: 0.5 },
    { d: NET, stroke: 'fxWhite', width: 1 },
    { d: RIM, stroke: 'outline', width: 4.2 },
    { d: RIM, stroke: 'fxOrange', width: 2.4 },
    { d: `M${-RIM_RX + 2} -1.4A${RIM_RX - 2} ${RIM_RY - 1} 0 0 1 ${RIM_RX - 2} -1.4`, stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
  ],
  /** The near half of the rim, drawn over a ball going through. */
  p22RimFront: [
    { d: RIM_FRONT, stroke: 'outline', width: 4.2 },
    { d: RIM_FRONT, stroke: 'fxOrange', width: 2.4 },
  ],
  /** A soft ground shadow under something in the air. */
  p22Shadow: [{ d: ellipse(0, 0, 20, 3), fill: 'softBlack', opacity: 0.6 }],
  /** A long court floor, its top edge at the origin; it fades out at both ends. */
  p22Court: [
    { d: 'M-240 -8H240V2H-240Z', fill: 'softBrown', opacity: 0.42 },
    { d: 'M-240 -0.5H240V0.5H-240Z', fill: 'softWhite', opacity: 0.45 },
    { d: 'M-240 -4H240V-3.4H-240Z', fill: 'softOrange', opacity: 0.3 },
  ],
  /** The impact: a hard white burst in a hot glow. */
  p22Burst: [
    { d: circle(0, 0, 22), fill: 'glowOrange' },
    { d: star(12, 17, 6, -90), fill: 'fxWhite', stroke: 'fxOrange', width: 1.2 },
    { d: star(8, 9, 4, -72), fill: 'fxGold' },
    { d: circle(0, 0, 3), fill: 'fxWhite' },
  ],
  /** A smear of speed behind something thrown hard: lying along -x from the origin. */
  p22Smear: [
    { d: 'M0 -7L-60 -2V2L0 7Z', fill: 'beamOrange', opacity: 0.85 },
    { d: 'M0 -3L-44 -0.8V0.8L0 3Z', fill: 'fxWhite', opacity: 0.8 },
  ],
  /** Speed lines rushing past, for a freeze held in the air: wide and long. */
  p22Rush: [
    { d: thinRays(3, 16), fill: 'fxWhite', opacity: 0.22 },
    { d: thinRays(9, 12), fill: 'ink', opacity: 0.34 },
  ],

  // ── the dipping shot ──────────────────────────────────────────────────────
  /** A football, lit from the upper left. */
  p22Fball: [
    { d: circle(0, 0, 6), fill: 'fxWhite' },
    { d: FBALL_SHADOW, fill: 'fxGrey', opacity: 0.55 },
    { d: FBALL_LINES, stroke: 'outline', width: 0.8 },
    { d: FBALL_PATCHES, fill: 'fxBlack' },
    { d: 'M-4 -2.6Q-3 -4.4 -1.2 -4.8', stroke: 'fxWhite', width: 1.1, opacity: 0.9 },
    { d: circle(0, 0, 6), stroke: 'outline', width: O },
  ],
  /** A leg lying along +x from the hip at the origin, a sock at its end: stretch it with `sx`, turn it to point. */
  p22Shin: [
    { d: 'M0 0H14', stroke: 'outline', width: 9.6 },
    { d: 'M0 0H14', stroke: 'shade', width: 7 },
    { d: 'M8.6 0H14', stroke: 'fxWhite', width: 7 },
    { d: 'M10 -3.4V3.4', stroke: 'fxRed', width: 1.4 },
  ],
  /** A football boot, the ankle at the origin, sole down and toes to +x. */
  p22Boot: [
    { d: 'M-4.6 -0.6C-5.4 4 -3.6 6.2 0.6 6.2H9C11 6.2 11.6 4 10 2.8L4.8 0C3 -1 -3.2 -1.6 -4.6 -0.6Z', fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: 'M-1 1.4L5.4 1.6M-1.6 3.4L7 3.6', stroke: 'fxWhite', width: 1.1 },
    { d: 'M-4.4 5.6Q2 7.8 10.4 5', stroke: 'fxBlack', width: 1.2 },
    { d: 'M-2.6 6.6V7.8M1.6 6.6V7.8M6 6.6V7.8', stroke: 'fxGrey', width: 1.3 },
    { d: 'M-3 0.2Q-2.4 -0.8 -0.6 -0.8', stroke: 'fxWhite', width: 0.8, opacity: 0.7 },
  ],
  /** The air the kicking foot tears through. */
  p22Swing: [
    { d: SWING, fill: 'softWhite', opacity: 0.9 },
    { d: SWING, fill: 'fxWhite', opacity: 0.55 },
    { d: SWING, stroke: 'fxOrange', width: 0.8, opacity: 0.8 },
  ],
  /** The ball's fire, trailing to -x from the origin. Two drawings to flick between. */
  p22FlameA: [
    { d: ellipse(-24, 0, 42, 17), fill: 'softRed', opacity: 0.8 },
    { d: FLAME_OUT_A, fill: 'fxRed', opacity: 0.88 },
    { d: FLAME_MID_A, fill: 'fxOrange' },
    { d: FLAME_CORE, fill: 'glowGold' },
    { d: FLAME_TICKS_A, stroke: 'fxGold', width: 1.4 },
    { d: circle(0, 0, 9), fill: 'glowWhite' },
  ],
  p22FlameB: [
    { d: ellipse(-24, 0, 40, 18), fill: 'softRed', opacity: 0.8 },
    { d: FLAME_OUT_B, fill: 'fxRed', opacity: 0.88 },
    { d: FLAME_MID_B, fill: 'fxOrange' },
    { d: FLAME_CORE, fill: 'glowGold' },
    { d: FLAME_TICKS_B, stroke: 'fxGold', width: 1.4 },
    { d: circle(0, 0, 9), fill: 'glowWhite' },
  ],
  /** The goal's frame, mouth to -x; the near post's foot at the origin. */
  p22Goal: [
    { d: FAR_POST, stroke: 'outline', width: 4 },
    { d: FAR_POST, stroke: 'fxGrey', width: 2.4 },
    { d: NEAR_POST, stroke: 'outline', width: 5.4 },
    { d: NEAR_POST, stroke: 'fxWhite', width: 3.4 },
    { d: `M-0.8 -2V${-GOAL_H + 2}`, stroke: 'fxGrey', width: 1, opacity: 0.6 },
  ],
  /** The goal's net behind the frame: stretch it with `sx` to make it bulge. */
  p22GoalNet: [
    { d: NET_SHAPE, fill: 'fxWhite', opacity: 0.16 },
    { d: NET_MESH, stroke: 'outline', width: 1.6, opacity: 0.3 },
    { d: NET_MESH, stroke: 'fxWhite', width: 0.8, opacity: 0.9 },
    { d: NET_SHAPE, stroke: 'fxWhite', width: 1.2, opacity: 0.9 },
  ],
  /** The hole a shot tears in the net, smouldering at the edges. */
  p22NetHole: [
    { d: circle(0, 0, 13), fill: 'softOrange', opacity: 0.8 },
    { d: HOLE, fill: 'fxBlack', opacity: 0.6 },
    { d: HOLE, stroke: 'fxOrange', width: 1.4 },
    { d: 'M-7 -8L-10 -13M8 -6L13 -9M8 6L13 10M-8 6L-12 10M0 9L1 14M2 -9L3 -14', stroke: 'fxWhite', width: 1 },
  ],
  /** A scrap of torn net. */
  p22NetBit: [
    { d: 'M-3 -3L3 3M-3 3L3 -3M-3 0H3', stroke: 'outline', width: 1.8, opacity: 0.5 },
    { d: 'M-3 -3L3 3M-3 3L3 -3M-3 0H3', stroke: 'fxWhite', width: 0.9 },
  ],
  /** Hot light round the burning ball. */
  p22FireGlow: [{ d: circle(0, 0, 16), fill: 'glowOrange' }],

  /** A long pitch, its top edge at the origin; it fades out at both ends. */
  p22Pitch: [
    { d: 'M-300 -8H300V2H-300Z', fill: 'softGreen', opacity: 0.45 },
    { d: 'M-300 -0.5H300V0.5H-300Z', fill: 'softWhite', opacity: 0.6 },
    { d: 'M-150 0L-148 -3L-146 0M-60 0L-58 -3.4L-56 0M30 0L32 -3L34 0M120 0L122 -3.6L124 0M210 0L212 -3L214 0', stroke: 'fxGreen', width: 1, opacity: 0.8 },
  ],
  /** A line of air rushing in, lying along x. */
  p22WindLine: [{ d: 'M-12 -0.9H12V0.9H-12Z', fill: 'beamWhite', opacity: 0.9 }],
  /** An ember thrown off the burning ball. */
  p22Ember: [
    { d: circle(0, 0, 3.4), fill: 'glowOrange' },
    { d: 'M0 -2.2L1.2 0L0 2.2L-1.2 0Z', fill: 'fxGold' },
  ],

  // ── the quick ─────────────────────────────────────────────────────────────
  /** A volleyball, lit from the upper left. */
  p22Vball: [
    { d: circle(0, 0, 6), fill: 'fxWhite' },
    { d: 'M-5.6 -2.2Q0 -5.8 5.4 -2.8Q5.8 -1.4 5.9 0Q0 -3.6 -5.9 -0.6Z', fill: 'fxBlue' },
    { d: 'M-5.9 1Q0 -1.6 5.9 1.4Q5.6 2.8 5 3.6Q0 0.6 -5.4 3Z', fill: 'fxGold' },
    { d: 'M-4.4 4.2A6 6 0 0 0 5.4 -2.6A5.4 5.4 0 0 1 -4.4 4.2Z', fill: 'fxGrey', opacity: 0.4 },
    { d: 'M-1 -6Q-3 0 -1 6M3 -5.2Q1.4 0 3.4 4.8', stroke: 'outline', width: 0.8, opacity: 0.7 },
    { d: 'M-3.8 -3.4Q-2.6 -4.8 -1 -5', stroke: 'fxWhite', width: 1, opacity: 0.9 },
    { d: circle(0, 0, 6), stroke: 'outline', width: O },
  ],
  /** The net, a little from the side: the near post's foot at the origin, the tape 80 up. */
  p22VNet: [
    { d: 'M16 -86V-4', stroke: 'outline', width: 3.6 },
    { d: 'M16 -86V-4', stroke: 'fxGrey', width: 2 },
    { d: NET_BAND, fill: 'fxWhite', opacity: 0.12 },
    { d: NET_LINES, stroke: 'fxWhite', width: 0.7, opacity: 0.8 },
    { d: 'M0 -52L16 -58', stroke: 'fxWhite', width: 1.2, opacity: 0.85 },
    { d: NET_TAPE, stroke: 'outline', width: 4.2 },
    { d: NET_TAPE, stroke: 'fxWhite', width: 2.6 },
    { d: 'M0 0V-84', stroke: 'outline', width: 4.6 },
    { d: 'M0 0V-84', stroke: 'fxGrey', width: 2.8 },
    { d: 'M-0.6 -4V-80', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
  ],
  /** The wall: three tall blockers beyond the net, arms up, eyes glinting. Feet on the origin. */
  p22Blockers: [
    { d: BLOCKER_ARMS, stroke: 'outline', width: 6.4 },
    { d: BLOCKER_ARMS, stroke: 'fxGrey', width: 4.2 },
    { d: BLOCKER_BODIES, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: BLOCKER_SHADE, fill: 'fxBlack', opacity: 0.25 },
    { d: BLOCKER_HANDS, fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: BLOCKER_EYES, stroke: 'fxWhite', width: 1.6 },
  ],
  /** Great black wings spread behind it, an orange glow round them so they hold on a dark page. */
  p22Wings: [
    { d: ellipse(0, -30, 100, 54), fill: 'softOrange', opacity: 0.55 },
    { d: WINGS_LONG, fill: 'fxBlack', stroke: 'fxOrange', width: 2.2, opacity: 0.55 },
    { d: WINGS_LONG, fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: WINGS_SHORT, fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: WINGS_SHINE, stroke: 'fxPurple', width: 1.2, opacity: 0.7 },
  ],
  /** One black feather. */
  p22Feather: [
    { d: 'M0 -7C3.2 -3.4 3 3.4 0 7C-3 3.4 -3.2 -3.4 0 -7Z', fill: 'fxBlack', stroke: 'fxGrey', width: 0.9 },
    { d: 'M0.8 -4L2.4 -2.6M0.8 -1L2.6 0.4M-0.8 -2.4L-2.4 -1M-0.8 1L-2.6 2.4', stroke: 'fxPurple', width: 0.6, opacity: 0.8 },
    { d: 'M0 -6V9', stroke: 'fxGrey', width: 0.8 },
  ],
  /** A spiked ball gone to a line of light, its head at +60. */
  p22SpikeLine: [
    { d: 'M0 -7H66V7H0Z', fill: 'softOrange', opacity: 0.8 },
    { d: 'M0 -1.4L56 -4.2L62 0L56 4.2L0 1.4Z', fill: 'beamOrange' },
    { d: 'M4 -0.8L56 -1.6V1.6L4 0.8Z', fill: 'fxWhite' },
    { d: circle(60, 0, 9), fill: 'glowWhite' },
  ],
  /** Where the spike struck the floor: a scorch and cracks, its centre on the floor. */
  p22FloorMark: [
    { d: ellipse(0, -0.5, 18, 2.6), fill: 'softBlack', opacity: 0.6 },
    { d: 'M-4 0L-12 -1.6L-18 0M3 0L11 -1.4L19 -0.4M-2 0L-6 1.4M2 0L5 1.4', stroke: 'ink', width: 1.1, opacity: 0.6 },
  ],

  // ── the zone ──────────────────────────────────────────────────────────────
  /** One stretch of the light streaming off the eye: a bar lying along +x from 0 to 10. Stretch it with `sx`. */
  p22ZoneStreak: [
    { d: 'M-1 -5H11V5H-1Z', fill: 'softRed', opacity: 0.9 },
    { d: 'M-0.5 -2.6H10.5V2.6H-0.5Z', fill: 'beamRed' },
    { d: 'M0 -0.7H10V0.7H0Z', fill: 'fxWhite', opacity: 0.9 },
  ],
  /** A mote of that light, left hanging in the air. */
  p22ZoneMote: [
    { d: circle(0, 0, 4.4), fill: 'glowRed' },
    { d: circle(0, 0, 1.1), fill: 'fxWhite' },
  ],
  /** The eye alight: a red glow round it and lightning crawling off it. Two drawings to flick between. */
  p22ZoneEyeA: [
    { d: ellipse(0, 0, 13, 17), fill: 'glowRed' },
    { d: 'M6 -8L11 -11L10 -15L15 -19M-6 9L-11 11L-10 15M7 5L12 6L14 4L19 6', stroke: 'fxRed', width: 2.2 },
    { d: 'M6 -8L11 -11L10 -15L15 -19M-6 9L-11 11L-10 15M7 5L12 6L14 4L19 6', stroke: 'fxWhite', width: 0.8 },
  ],
  p22ZoneEyeB: [
    { d: ellipse(0, 0, 12, 16), fill: 'glowRed' },
    { d: 'M7 -6L12 -7L13 -11L18 -12M-7 -6L-11 -10L-15 -9M5 9L8 13L12 13L14 17', stroke: 'fxRed', width: 2.2 },
    { d: 'M7 -6L12 -7L13 -11L18 -12M-7 -6L-11 -10L-15 -9M5 9L8 13L12 13L14 17', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A defender: a round grey figure in a guarding crouch, arms spread, eyes on you. Feet on the origin. */
  p22Defender: [
    ...DEFENDER_BODY,
    { d: 'M-6 -46.5L-2.4 -45.4M2.4 -45.4L6 -46.5', stroke: 'fxWhite', width: 1.8 },
  ],
  /** The tennis receiver: a plain round player, arms out ready, feet at the origin. */
  p22Receiver: [
    { d: 'M-20 -22L-33 -30M20 -22L33 -30', stroke: 'outline', width: 6 },
    { d: 'M-20 -22L-33 -30M20 -22L33 -30', stroke: 'fxGrey', width: 3.8 },
    { d: circle(-34, -31, 4.2) + circle(34, -31, 4.2), fill: 'fxGrey', stroke: 'outline', width: 1.3 },
    { d: ellipse(0, -22, 22, 22), fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M8 -41Q21 -34 21 -20Q20 -6 6 -1Q16 -12 14 -24Q13 -34 8 -41Z', fill: 'fxBlack', opacity: 0.2 },
    { d: 'M-21 -30Q0 -36 21 -30', stroke: 'fxWhite', width: 2.6 },
    { d: 'M-9 -24L-4 -22.6M4 -22.6L9 -24', stroke: 'fxWhite', width: 2 },
    { d: ellipse(-6, 0, 6, 2.2) + ellipse(6, 0, 6, 2.2), fill: 'fxBlack', opacity: 0.6 },
  ],
  /** The same, eyes swung round after something that has already gone past. */
  p22DefenderTurn: [
    ...DEFENDER_BODY,
    { d: circle(6, -45.5, 1.9) + circle(10.5, -45.5, 1.6), fill: 'fxWhite' },
  ],

  // ── the weave ─────────────────────────────────────────────────────────────
  /** A boxing glove, knuckles to the viewer, thumb to -x. Flip it for the other hand. */
  p22Glove: [
    { d: 'M-7 2C-8.6 -6 -4.6 -11 1 -11C6.6 -11 9.4 -6.6 8.8 -0.6C8.4 4 5.6 6.6 1.4 6.8L-3.6 6.8C-6 6.4 -6.8 4.4 -7 2Z', fill: 'fxRed', stroke: 'outline', width: O },
    { d: 'M8.8 -0.6C8.4 4 5.6 6.6 1.4 6.8L-3.6 6.8C-0.6 5 4.4 3.6 5.8 -2.4C6.6 -5.6 6 -8.2 4.8 -9.6C7.4 -8.2 9 -4.6 8.8 -0.6Z', fill: 'fxBlack', opacity: 0.25 },
    { d: 'M-3.4 -3Q1.4 -1.2 6.4 -3.2', stroke: 'outline', width: 0.9, opacity: 0.55 },
    { d: 'M-7 -1.6C-10.8 -2 -11.2 3.8 -7.6 5.4L-4.2 5.2C-6.4 4 -6.8 1 -5.6 -0.8Z', fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: 'M-4.6 6.4H6.2L5.6 12.6H-4Z', fill: 'fxRed', stroke: 'outline', width: 1.3 },
    { d: 'M-4.3 9.4H5.9', stroke: 'fxWhite', width: 1.8 },
    { d: 'M-3.4 -8Q0.4 -9.8 4 -8.4', stroke: 'fxWhite', width: 1.5, opacity: 0.75 },
  ],
  /** The figure of eight the weave traces, burning in the air. */
  p22Eight: [
    { d: INFINITY, stroke: 'softOrange', width: 14 },
    { d: INFINITY, stroke: 'fxOrange', width: 5, opacity: 0.85 },
    { d: INFINITY, stroke: 'fxGold', width: 2.6 },
    { d: INFINITY, stroke: 'fxWhite', width: 1 },
  ],
  /** A heavy bag on a long chain, hanging from a hook at the origin. */
  p22Bag: [
    { d: 'M0 -200V64', stroke: 'outline', width: 3 },
    { d: 'M0 -200V64', stroke: 'fxGrey', width: 1.4 },
    { d: 'M0 64L-8 72M0 64L8 72', stroke: 'outline', width: 2.8 },
    { d: 'M0 64L-8 72M0 64L8 72', stroke: 'fxGrey', width: 1.3 },
    { d: BAG, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: 'M6 74Q14.4 74 14.4 78V125Q14.4 132 7 132Q11.4 125 11.4 112V82Q11.4 76 6 74Z', fill: 'fxBlack', opacity: 0.3 },
    { d: 'M-14.4 80H14.4M-14.4 124H14.4', stroke: 'fxBlack', width: 2.8 },
    { d: 'M-8.4 84V120', stroke: 'fxWhite', width: 2.4, opacity: 0.3 },
    { d: 'M-6 102H6', stroke: 'fxGold', width: 2.6, opacity: 0.8 },
  ],
  /** The burst where a punch lands. */
  p22Pow: [
    { d: circle(0, 0, 14), fill: 'glowGold' },
    { d: star(10, 11, 4.4, -90), fill: 'fxWhite', stroke: 'fxOrange', width: 1.1 },
    { d: star(10, 6, 2.6, -72), fill: 'fxGold' },
  ],
  /** The arc a hook leaves in the air: a crescent opening to -x. */
  p22HookArc: [
    { d: 'M-4 -18Q22 -14 22 0Q22 14 -4 18Q14 9 14 0Q14 -9 -4 -18Z', fill: 'softOrange' },
    { d: 'M-4 -18Q22 -14 22 0Q22 14 -4 18Q17 9 17 0Q17 -9 -4 -18Z', fill: 'fxWhite', opacity: 0.8 },
    { d: 'M-4 -18Q22 -14 22 0Q22 14 -4 18', stroke: 'fxOrange', width: 1.2 },
  ],

  // ── the serve ─────────────────────────────────────────────────────────────
  /** A tennis racket, the grip's end at the origin and the head up. */
  p22Racket: [
    { d: 'M0 0V-11', stroke: 'outline', width: 4.4 },
    { d: 'M0 -0.6V-10.6', stroke: 'fxWhite', width: 2.6 },
    { d: 'M0 -10.4L-4.6 -16.4M0 -10.4L4.6 -16.4', stroke: 'outline', width: 2.8 },
    { d: 'M0 -10.4L-4.6 -16.4M0 -10.4L4.6 -16.4', stroke: 'fxRed', width: 1.4 },
    { d: STRINGS, stroke: 'fxWhite', width: 0.6, opacity: 0.85 },
    { d: ellipse(0, -24, 7.4, 9.4), stroke: 'outline', width: 3.9 },
    { d: ellipse(0, -24, 7.4, 9.4), stroke: 'fxRed', width: 2.2 },
  ],
  /** A tennis ball. */
  p22Tball: [
    { d: circle(0, 0, 3.8), fill: 'fxGold' },
    { d: circle(0, 0, 3.8), fill: 'fxGreen', opacity: 0.35 },
    { d: 'M-3 -2.2Q0 0 -3 2.2M3 -2.2Q0 0 3 2.2', stroke: 'fxWhite', width: 0.9 },
    { d: circle(0, 0, 3.8), stroke: 'outline', width: 1.3 },
  ],
  /** A plain white cap, brim to the viewer; the bottom of the crown at the origin. */
  p22Cap: [
    { d: CAP_DOME, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M16.4 0C17 -10 13 -16 8 -17.6C11.4 -12 12.4 -6 11.6 -1.4Z', fill: 'fxGrey', opacity: 0.35 },
    { d: 'M0 -19V-3.4M-8 -16.6Q-10.4 -9 -10.6 -2.4M8 -16.6Q10.4 -9 10.6 -2.4', stroke: 'fxGrey', width: 0.9, opacity: 0.7 },
    { d: circle(0, -19, 1.6), fill: 'fxWhite', stroke: 'outline', width: 1 },
    { d: CAP_BRIM, fill: 'fxWhite', stroke: 'outline', width: O },
    { d: 'M-13 3.4Q0 1 13 3.4', stroke: 'fxGrey', width: 1, opacity: 0.6 },
  ],
  /** A tennis net seen a little from the side: the near post's foot at the origin, the tape 32 up, running back into the picture. */
  p22TNet: [
    { d: 'M0 -32L20 -39V-7L0 0Z', fill: 'fxWhite', opacity: 0.14 },
    { d: 'M0 -26.6L20 -33.6M0 -21.2L20 -28.2M0 -15.8L20 -22.8M0 -10.4L20 -17.4M0 -5L20 -12M4 -33.4V-1.4M8 -34.8V-2.8M12 -36.2V-4.2M16 -37.6V-5.6', stroke: 'fxWhite', width: 0.7, opacity: 0.75 },
    { d: 'M20 -40V-6', stroke: 'outline', width: 3.4 },
    { d: 'M20 -40V-6', stroke: 'fxGrey', width: 1.8 },
    { d: 'M0 -32L20 -39', stroke: 'outline', width: 4 },
    { d: 'M0 -32L20 -39', stroke: 'fxWhite', width: 2.4 },
    { d: 'M0 0V-34', stroke: 'outline', width: 4.2 },
    { d: 'M0 0V-34', stroke: 'fxGrey', width: 2.6 },
    { d: 'M-0.6 -3V-31', stroke: 'fxWhite', width: 0.8, opacity: 0.5 },
  ],
  /** A long hard court, its top edge at the origin: the server's baseline at -42, service lines at 22 and 138, the far baseline at 202. */
  p22TCourt: [
    { d: 'M-300 -8H340V2H-300Z', fill: 'softGreen', opacity: 0.42 },
    { d: 'M-300 -0.5H340V0.5H-300Z', fill: 'softWhite', opacity: 0.55 },
    { d: 'M-44 -0.5H-40L-42 -5H-45ZM20 -0.5H24L22 -5H19ZM136 -0.5H140L138 -5H135ZM200 -0.5H204L202 -5H199Z', fill: 'fxWhite', opacity: 0.7 },
  ],
  /** A smashed ball gone to a streak of light, its head at +58. */
  p22TStreak: [
    { d: 'M0 -6H64V6H0Z', fill: 'softGold', opacity: 0.85 },
    { d: 'M0 -1.6L54 -3.6L62 0L54 3.6L0 1.6Z', fill: 'beamGold' },
    { d: 'M4 -0.7L54 -1.3V1.3L4 0.7Z', fill: 'fxWhite' },
    { d: circle(58, 0, 8), fill: 'glowWhite' },
  ],
  /** Light round a ball hit far too hard. */
  p22TGlow: [
    { d: circle(0, 0, 10), fill: 'softGold', opacity: 0.8 },
    { d: circle(0, 0, 6), fill: 'glowGold' },
  ],
  /** A smoking crater punched into the court: its middle on the floor. */
  p22Crater: [
    { d: ellipse(0, -2, 34, 5), fill: 'softOrange', opacity: 0.6 },
    { d: 'M-27 0L-37 -1.5L-46 0M-21 0.6L-30 1.6M27 0L36 -1.5L46 -0.5M21 0.6L30 1.6M-6 1L-8 1.8M6 1L9 1.8', stroke: 'outline', width: 2.2, opacity: 0.6 },
    { d: 'M-27 0L-37 -1.5L-46 0M-21 0.6L-30 1.6M27 0L36 -1.5L46 -0.5M21 0.6L30 1.6M-6 1L-8 1.8M6 1L9 1.8', stroke: 'fxGrey', width: 1 },
    { d: 'M-27 0.6Q-25 -4.6 -19 -5.4L-12 -3.4L-6 -8L1 -4.4L8 -7L14 -3.6L21 -5Q26 -3 27 0.6Q0 4 -27 0.6Z', fill: 'fxBrown', stroke: 'outline', width: 1.3 },
    { d: 'M-12 -3.4L-6 -8L1 -4.4M8 -7L14 -3.6', stroke: 'fxWhite', width: 0.9, opacity: 0.5 },
    { d: ellipse(0, 1.6, 19, 4.6), fill: 'fxBlack', opacity: 0.85 },
    { d: ellipse(0, 1.6, 19, 4.6), stroke: 'fxOrange', width: 1.4, opacity: 0.85 },
    { d: ellipse(0, 2.4, 9, 2), fill: 'glowOrange' },
  ],
  /** A bright mote left along the ball's corkscrew. */
  p22TwistMote: [
    { d: circle(0, 0, 3), fill: 'glowGold' },
    { d: circle(0, 0, 1), fill: 'fxWhite' },
  ],

  // ── the spin ──────────────────────────────────────────────────────────────
  /** A long sheet of ice, its top edge at the origin, catching the light. */
  p22Ice: [
    { d: 'M-340 -10H340V2H-340Z', fill: 'softCyan', opacity: 0.45 },
    { d: 'M-340 -1.3H340V0.3H-340Z', fill: 'softWhite', opacity: 0.95 },
    { d: 'M-210 -4H-120V-3.4H-210ZM-70 -6.4H20V-5.8H-70ZM50 -3.2H150V-2.6H50ZM190 -7H270V-6.4H190Z', fill: 'fxWhite', opacity: 0.35 },
  ],
  /** The pool of a spotlight on the ice. */
  p22SpotPool: [
    { d: ellipse(0, -2, 54, 6), fill: 'softWhite', opacity: 0.6 },
    { d: ellipse(0, -1, 30, 3.4), fill: 'glowCyan', opacity: 0.5 },
  ],
  /** The spotlight's beam, from high above down to the ice at the origin. */
  p22SpotBeam: [{ d: 'M-18 -280H18L58 0H-58Z', fill: 'softWhite', opacity: 0.22 }],
  /** A blade's line cut in the ice, lying along +x from 0 to 100: stretch it with `sx`. */
  p22IceTrail: [
    { d: 'M0 -1.8H100V1.8H0Z', fill: 'softCyan', opacity: 0.5 },
    { d: 'M0 -0.5H100V0.5H0Z', fill: 'fxWhite', opacity: 0.6 },
  ],
  /** The rings a spin scores into the ice. */
  p22SpinMark: [
    { d: ellipse(0, 0, 18, 3.2), stroke: 'fxWhite', width: 0.9, opacity: 0.55 },
    { d: ellipse(0.6, 0.2, 11, 2), stroke: 'fxCyan', width: 0.9, opacity: 0.7 },
    { d: ellipse(-0.4, 0, 5, 1), stroke: 'fxWhite', width: 0.8, opacity: 0.6 },
  ],
  /** A skater's leg lying along +x from the hip at the origin, 10 long: stretch it with `sx`. */
  p22SkateShin: [
    { d: 'M0 -4.5H10V4.5H0Z', fill: 'outline' },
    { d: 'M0 -3.3H10V3.3H0Z', fill: 'shade' },
    { d: 'M0 -3.3H10V-1.6H0Z', fill: 'body', opacity: 0.6 },
  ],
  /** The knee joining two leg segments, so a bent leg has no notch. */
  p22SkateKnee: [
    { d: circle(0, 0, 4.5), fill: 'outline' },
    { d: circle(0, 0, 3.3), fill: 'shade' },
    { d: 'M-3 -1.6A3.3 3.3 0 0 1 3 -1.6Z', fill: 'body', opacity: 0.6 },
  ],
  /** A skate on the end of a leg, the ankle at the origin, toes to +x, blade down. */
  p22SkateBoot: [
    { d: 'M1.8 4.4V6.8M8.4 4.4V6.8', stroke: 'outline', width: 1.3 },
    { d: 'M-0.6 6.8H10.6Q12 6.8 11.4 5.4', stroke: 'outline', width: 2.8 },
    { d: 'M-0.6 6.8H10.6Q12 6.8 11.4 5.4', stroke: 'metal', width: 1.3 },
    { d: 'M-1 -4.6H6.4Q10.2 -4.6 10.2 -1V4.4H-1Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: 'M1.2 -2.6H5M1.2 -0.2H5', stroke: 'fxGrey', width: 0.8 },
  ],
  /** The skate it stands on: the boot just under the body, the blade on the ice at +6. */
  p22Skate: [
    { d: 'M-3.4 1.6V3.8M3.4 1.6V3.8', stroke: 'outline', width: 1.3 },
    { d: 'M-6.2 4H6.4Q7.8 4 7.2 2.6', stroke: 'outline', width: 2.8 },
    { d: 'M-6.2 4H6.4Q7.8 4 7.2 2.6', stroke: 'metal', width: 1.3 },
    { d: 'M-5 -5.4H1.4Q5.4 -5.4 5.4 -1.8V1.8H-5Z', fill: 'fxWhite', stroke: 'outline', width: 1.2 },
    { d: 'M-3 -3.4H0.6M-3 -1H0.6', stroke: 'fxGrey', width: 0.8 },
  ],
  /** A big four-pointed sparkle of light. */
  p22Sparkle: [
    { d: circle(0, 0, 9), fill: 'glowCyan' },
    { d: star(4, 9, 1.8, -90), fill: 'fxWhite', stroke: 'fxCyan', width: 0.8 },
  ],
  /** The body turned about its axis, an eighth of a turn at a time; the back has no eyes. */
  p22Turn45: turned(45),
  p22Turn90: turned(90),
  p22TurnBack: turned(180),
  p22Turn270: turned(270),
  p22Turn315: turned(315),
  /** Spinning too fast to see: the eyes smeared all the way round. */
  p22TurnBlur: [
    { d: BODY_SHADE, fill: 'shade' },
    { d: BODY_FILL, fill: 'body' },
    { d: BODY_SHINE, fill: 'paper', opacity: 0.4 },
    { d: 'M-21 -6H21M-19 1H19', stroke: 'eye', width: 4, opacity: 0.35 },
    { d: 'M-23 -2.5H23', stroke: 'eye', width: 2, opacity: 0.5 },
  ],
  /** Rings of air whipped round a fast spin. */
  p22SpinRings: [
    { d: 'M-31 -4A31 6 0 0 0 31 -4M-29 12A29 5 0 0 0 29 12', stroke: 'fxCyan', width: 3.4, opacity: 0.3 },
    { d: 'M-31 -4A31 6 0 0 0 31 -4M-29 12A29 5 0 0 0 29 12', stroke: 'fxWhite', width: 1.4, opacity: 0.85 },
    { d: 'M-30 -16A30 5 0 0 0 4 -11', stroke: 'fxWhite', width: 1.1, opacity: 0.6 },
  ],
  /** Glitter, cool and pink. */
  p22Glitter: [
    { d: circle(0, 0, 4.4), fill: 'softCyan' },
    { d: SPARKLE, fill: 'fxWhite', stroke: 'fxCyan', width: 0.9 },
  ],
  p22GlitterPink: [
    { d: circle(0, 0, 4.4), fill: 'softPink' },
    { d: SPARKLE, fill: 'fxPink', stroke: 'fxWhite', width: 0.8 },
  ],
  /** A chip of ice sprayed up by a blade. */
  p22IceChip: [{ d: 'M-1.8 0.8L0 -2L2 0.4L0.4 2Z', fill: 'fxWhite', stroke: 'fxCyan', width: 0.7 }],
  /** A single rose, bloom at the origin. */
  p22Rose: [
    { d: 'M0 2Q-2 8 -1 16', stroke: 'outline', width: 2.8 },
    { d: 'M0 2Q-2 8 -1 16', stroke: 'fxGreen', width: 1.5 },
    { d: 'M-1.4 9Q-6 7 -7 10Q-4 12 -1.4 10.4Z', fill: 'fxGreen', stroke: 'outline', width: 0.9 },
    { d: ROSE, fill: 'fxRed', stroke: 'outline', width: 1.2 },
    { d: 'M-2.4 -3.4Q0 -1 2.4 -3.4M-1.6 0Q0 1.4 1.8 0', stroke: 'fxPink', width: 0.9 },
    { d: 'M-2.2 2.6L0 4.6L2.2 2.6Z', fill: 'fxGreen' },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
