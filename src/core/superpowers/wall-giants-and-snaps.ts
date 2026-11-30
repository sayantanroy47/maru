/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/wall-giants-and-snaps.ts.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { jitter, springAt, tossAt } from '../physics';
import { lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;

/** Eased with a little overshoot, for things that burst up and settle. */
const popOut = (t: number): number => {
  const u = Math.min(1, Math.max(0, t)) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};

/** A zoom pushed in or pulled back from `z0` to `z1` between `a` and `b`, evenly in log space so it never lurches. */
const push = (q: number, a: number, b: number, z0: number, z1: number): number => z0 * Math.pow(z1 / z0, smoothstep(a, b, q));

// ── the giant at the wall ────────────────────────────────────────────────────

/** The wall, fixed in the world: its top edge, its middle, and the ground at its foot. */
const WALL_TOP = -120;
const WALL_X = 40;
const GROUND = 26;
/** Where the giant's head comes up, how big it is, and where its hand grips. */
const HEAD_X = 96;
const HEAD_SCALE = 2.5;
const HAND_X = -34;
const HAND_SCALE = 2.6;
/** The beats, in q of an 8.5 s move. */
const WP_STRIKE = 0.11;
const WP_SLAM = 0.3;
const WP_CLOSE = 0.64;
const WP_BACK = 0.705;
const WP_GONE = 0.8;
/** Billows of steam behind the wall: where each rises from, and its own rhythm. */
const BILLOW_DX = [-74, -26, 30, 76];
const BILLOW_MS = [2_600, 3_100, 2_800, 3_300];

/** How far the head has risen over the wall: 0 hidden, 1 looming. */
const headRise = (q: number): number => smoothstep(0.36, 0.6, q);
/** The mascot's little hop of fright when the hand slams down. */
const fright = (q: number): number => {
  const t = (q - WP_SLAM - 0.004) / 0.06;
  return t > 0 && t < 1 ? Math.sin(Math.PI * t) : 0;
};

/**
 * The giant over the wall. It stands, tiny, at the foot of a vast stone wall
 * on a clear day. Out of the clear sky a bolt of yellow lightning strikes
 * behind the wall, a white frame and a boom; steam billows up from behind it.
 * A huge skinless red hand comes up and slams down over the top of the wall,
 * fingers hooked over the edge, rubble raining down the face. Then, slowly, a
 * vast skinless head rises over the wall, deep dark sockets and bare teeth,
 * steam pouring off it, and looks down at it. A close look at the little
 * thing, trembling; back out, and the giant breathes out a gust of steam.
 * Then it all boils away into steam, and when the steam clears it is standing
 * there alone, a wisp of steam rising off its own head. It smiles, sheepish.
 */
const giantOverTheWall: SuperpowerDef = {
  title: 'Giant Over the Wall',
  costume: { body: 'fieldJacket' },
  ms: 8_500,
  pose(p, { q, e, k }) {
    const calm = bell(q, 0, 0.02, 0.09, WP_STRIKE);
    const skyward = bell(q, 0.05, 0.08, 0.1, WP_STRIKE);
    const struck = bell(q, WP_STRIKE, WP_STRIKE + 0.004, 0.14, 0.17);
    const stare = bell(q, 0.15, 0.18, WP_GONE, 0.83);
    const hop = fright(q);
    const rise = headRise(q);
    const close = bell(q, WP_CLOSE - 0.005, WP_CLOSE, WP_BACK, WP_BACK + 0.005);
    const engulfed = bell(q, 0.81, 0.83, 0.88, 0.9);
    const after = bell(q, 0.89, 0.91, 0.94, 0.96);
    const sheepish = smoothstep(0.945, 0.975, q);
    // A fine day: humming, swaying a little; then something in the sky.
    blend(p, happy, calm * (1 - skyward) * k);
    p.rot += 3 * Math.sin(e / 300) * calm * k;
    blend(p, round, skyward * k);
    p.gazeY = lerp(p.gazeY, -0.9, skyward * k);
    p.gazeX = lerp(p.gazeX, 0.6, skyward * k);
    // The bolt: eyes screwed shut, flinching down.
    blend(p, squeeze, struck * k);
    p.y += 2.4 * struck * k;
    p.stretch -= 0.1 * struck * k;
    // Staring up the wall, wide-eyed, frozen; trembling harder as the head rises.
    blend(p, wide, stare * (1 - struck) * k);
    p.gazeX = lerp(p.gazeX, lerp(0.35, 0.65, rise), stare * k);
    p.gazeY = lerp(p.gazeY, -1, stare * k);
    p.stretch -= 0.06 * rise * stare * k;
    p.x += (0.4 + 1.1 * rise) * jitter(e, 3) * stare * k;
    p.blush *= 1 - stare * k;
    // The hand slams down: a hop of fright, squashing as it lands.
    p.y -= 12 * hop * k;
    p.stretch += 0.12 * hop * k - 0.1 * bell(q, WP_SLAM + 0.06, WP_SLAM + 0.065, WP_SLAM + 0.075, WP_SLAM + 0.1) * k;
    // In the close look: shrinking into itself, shaking.
    blend(p, round, close * k);
    p.pear += 0.12 * close * k;
    p.x += 0.9 * jitter(e * 1.6, 5) * close * k;
    // Swallowed by the steam: eyes shut, coughing.
    blend(p, squeeze, engulfed * k);
    p.x += 0.8 * Math.sin(e / 40) * engulfed * k;
    // Alone again: blinking, then a sheepish smile.
    blend(p, round, after * k);
    p.gazeX = lerp(p.gazeX, 0, (after + sheepish) * k);
    p.gazeY = lerp(p.gazeY, -0.5 * after, (after + sheepish) * k);
    blend(p, happy, sheepish * k);
    p.blush += 0.55 * sheepish * k;
    p.rot -= 5 * sheepish * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    // Positions in the world, as offsets from wherever the body has moved.
    const wx = -body.x;
    const wy = -body.y;
    const rise = headRise(q);
    const world = smoothstep(0, 0.03, q) * (1 - smoothstep(0.85, 0.9, q));
    // The head is taller than the wall is high, so it comes up out of the steam rather than from below the ground.
    const giant = smoothstep(0.36, 0.43, q) * (1 - smoothstep(WP_GONE, 0.86, q));
    const steam = smoothstep(WP_STRIKE + 0.02, 0.3, q) * (1 - smoothstep(0.84, 0.92, q));
    const pour = Math.max(steam * 0.5, giant);

    // The shots: wide from the start, tiny at the foot of the vast wall, easing
    // back a little more as the head rises; a hard cut in on a jolt of fright
    // for the close look at the little thing; a hard cut back out on the
    // giant's breath; then a slow push in for the joke as the steam clears.
    if (q < WP_CLOSE) {
      const drift = smoothstep(0.3, 0.6, q);
      kit.camera(push(q, 0, 0.1, 1.4, 1) * push(q, 0.3, 0.6, 0.42, 0.36), lerp(4, 30, drift), 0, -3 * smoothstep(0.36, 0.62, q));
    } else if (q < WP_BACK) kit.camera(1.4, 4, 0, 2);
    else if (q < WP_GONE) kit.camera(lerp(0.36, 0.38, smoothstep(WP_BACK, WP_GONE, q)), 40, 0, -3);
    else {
      const home = smoothstep(WP_GONE, 0.93, q);
      kit.camera(push(q, WP_GONE, 0.93, 0.38, 0.95), lerp(40, 0, home), 0, -3 * (1 - home));
    }
    if (kit.once('cutClose', WP_CLOSE)) kit.cut();
    if (kit.once('cutBack', WP_BACK)) kit.cut();
    // The cuts hide behind impact frames: a start of fright, then the gust of its breath.
    kit.flash(bell(q, WP_CLOSE, WP_CLOSE + 0.001, WP_CLOSE + 0.004, WP_CLOSE + 0.007) + bell(q, WP_BACK, WP_BACK + 0.001, WP_BACK + 0.004, WP_BACK + 0.007));
    kit.shake(0.9 * bell(q, 0.38, 0.42, 0.58, 0.62));

    // A clear summer sky over the wall.
    if (world > 0.01) kit.back('p04Sky', wx + 40, wy + WALL_TOP - 70, 0, 1, world);
    // Steam boiling up behind the wall, then pouring off the giant.
    const headY = lerp(WALL_TOP + 56, WALL_TOP - 80, rise) + 3 * Math.sin(e / 700) * giant;
    for (let i = 0; i < BILLOW_DX.length; i++) {
      if (steam < 0.01) break;
      const t = ((e / (BILLOW_MS[i] as number)) + i * 0.27) % 1;
      const s = 1.3 + 1.9 * t;
      // Thick as it boils up, thinning only near the top of its climb.
      const thick = Math.min(1, 6 * t, 5 * (1 - t));
      kit.back('p04Billow', wx + HEAD_X + (BILLOW_DX[i] as number) * (1 + 0.4 * t), wy + WALL_TOP - 4 - 120 * t, 0, s, steam * thick);
    }
    // The head, rising slowly behind the wall, breathing, tipped down to look at it.
    if (giant > 0.01) {
      const breathe = 1 + 0.015 * Math.sin(e / 700);
      kit.back('p04GiantHead', wx + HEAD_X, wy + headY, -7 * rise, HEAD_SCALE * breathe, giant);
    }

    // The bolt out of a clear sky, striking behind the wall.
    const bolt = bell(q, WP_STRIKE - 0.002, WP_STRIKE, WP_STRIKE + 0.03, WP_STRIKE + 0.05);
    if (bolt > 0.01) {
      const flick = Math.floor(e / 45) % 3 === 2 ? 0.4 : 1;
      kit.back('p04Bolt', wx + HEAD_X, wy + WALL_TOP + 6, 0, 1.3, bolt * flick, Math.floor(e / 90) % 2 === 0 ? 1 : -1);
      kit.back('haloGold', wx + HEAD_X, wy + WALL_TOP, 0, 1 + 0.5 * bolt, 0.8 * bolt);
    }

    // The hand: up from behind the wall (so the wall hides its wrist), then
    // slammed down over the top, gripping, in front of it.
    const reach = smoothstep(0.27, WP_SLAM - 0.008, q);
    const slam = smoothstep(WP_SLAM - 0.008, WP_SLAM, q);
    const grip = Math.min(1, 4 * reach) * (1 - smoothstep(WP_GONE, 0.86, q));
    const handY = wy + WALL_TOP + (slam < 1 ? lerp(lerp(90, -64, reach), 0, slam) : 0);
    if (grip > 0.01 && slam < 0.5) kit.back('p04Grip', wx + HAND_X, handY, 0, HAND_SCALE, grip);

    // The wall itself, the head hidden behind it until it rises.
    if (world > 0.01) kit.back('p04Wall', wx + WALL_X, wy + WALL_TOP, 0, 1, world);
    if (grip > 0.01 && slam >= 0.5) kit.back('p04Grip', wx + HAND_X, handY, 0, HAND_SCALE, grip);
    if (kit.once('slam', WP_SLAM)) {
      kit.jolt(6);
      kit.shout('ズンッ', wx + HAND_X - 30, wy + WALL_TOP - 50, -10, 'paper', 2.6, 900);
      for (let i = 0; i < 9; i++) {
        kit.spawn({
          kind: i % 3 === 0 ? 'rock' : 'pebble',
          life: 3_000,
          x: wx + HAND_X - 40 + 80 * kit.random(),
          y: wy + WALL_TOP + 20 + 14 * kit.random(),
          vx: 90 * (kit.random() - 0.5),
          vy: -30 - 40 * kit.random(),
          gravity: 520,
          floor: wy + GROUND,
          bounce: 0.42,
          spin: 300 * kit.flip(),
          scale0: 1.6 + 1.2 * kit.random(),
          scale1: 1.4,
        });
      }
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'dust', life: 1_100, x: wx + HAND_X + side * 50, y: wy + WALL_TOP + 4, vx: side * 50, vy: -10, drag: 2, scale0: 3, scale1: 6 });
      }
      kit.sweat();
    }

    // The strike: a white frame, a jolt, a boom.
    kit.flash(bell(q, WP_STRIKE, WP_STRIKE + 0.002, WP_STRIKE + 0.008, WP_STRIKE + 0.012));
    const whiteout = bell(q, WP_STRIKE, WP_STRIKE + 0.001, WP_STRIKE + 0.006, WP_STRIKE + 0.014);
    if (whiteout > 0.01) kit.front('veilWhite', wx + 40, wy - 96, 0, 1.3, whiteout);
    if (kit.once('strike', WP_STRIKE)) {
      kit.jolt(8);
      kit.shout('ドォンッ', wx + HEAD_X - 20, wy + WALL_TOP - 70, 8, 'fxGold', 3.4, 1_300);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'spark', life: 600, x: wx + HEAD_X, y: wy + WALL_TOP, vx: 160 * Math.cos(-0.4 - 0.55 * i), vy: 160 * Math.sin(-0.4 - 0.55 * i), drag: 3, scale0: 3, scale1: 1, spin: 200 });
      }
    }

    // Steam spilling over the top of the wall and rolling down its face.
    // (Beside the head, never across its face or over the hand.)
    if (pour > 0.3 && q < 0.72 && kit.every(260, 'drips')) {
      const x = kit.flip() > 0 ? HEAD_X + 100 + 30 * kit.random() : HEAD_X - 72 + 10 * kit.random();
      kit.spawn({ kind: 'p04Billow', life: 1_800, x: wx + x, y: wy + WALL_TOP - 4, vx: 10 * kit.flip(), vy: -18, drag: 0.6, scale0: 0.7, scale1: 1.7 });
    }
    // A great gout of steam over the wall top as the head starts to come up through it.
    if (kit.once('surge', 0.355)) {
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'p04Billow', life: 1_900, x: wx + HEAD_X - 66 + 22 * i, y: wy + WALL_TOP - 12 - 10 * (i % 2), vx: 14 * (i - 3), vy: -16 - 10 * kit.random(), drag: 0.8, scale0: 1.6, scale1: 2.8 });
      }
    }
    // Lettering for the rumble as it rises, and the people below seeing it.
    if (kit.once('rumble', 0.42)) kit.shout('ゴゴゴゴ', wx - 112, wy - 236, -8, 'fxRed', 2.8, 2_600);
    if (kit.once('rumbleNear', WP_CLOSE + 0.01)) kit.shout('ゴゴゴ', -40, -34, -8, 'fxRed', 1.2, 900);
    if (kit.once('start', WP_CLOSE)) {
      kit.jolt(3);
      kit.shout('ビクッ', 30, -44, 10, 'paper', 1, 600);
    }
    if (kit.once('seen', 0.5)) kit.spawn({ kind: 'bang', life: 900, x: 22, y: -36, scale0: 1.6, scale1: 1.8 });
    // In the close look: the giant's shadow on it, sweat flying.
    if (q > WP_CLOSE && q < WP_BACK) {
      kit.tint('fxBlack', 0.22);
      kit.back('veilDark', wx + 30, wy - 90, 0, 0.9, 0.8);
      if (kit.every(260, 'sweat')) kit.sweat();
    }

    // The breath: a gust of steam out between its teeth.
    if (kit.once('breath', WP_BACK)) {
      kit.jolt(4);
      kit.shout('シュウウ…', wx + HEAD_X + 118, wy + WALL_TOP - 150, 8, 'paper', 2.4, 1_600);
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'p04Billow', life: 1_800, x: wx + HEAD_X - 6, y: wy + headY + 45, vx: -70 - 50 * kit.random(), vy: 20 + 30 * (kit.random() - 0.3), drag: 1.4, scale0: 0.8, scale1: 2.6 + kit.random() });
      }
    }

    // It all boils away into steam that rolls over everything.
    if (kit.once('gone', WP_GONE)) {
      kit.shout('ジュウウッ', wx + HEAD_X - 10, wy + WALL_TOP - 120, 6, 'paper', 2.6, 1_100);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        // Short-lived, and shrinking as they thin, so they never hang about as grey masses.
        kit.spawn({ kind: 'p04Billow', life: 750, x: wx + HEAD_X + 40 * Math.cos(angle), y: wy + headY + 30 * Math.sin(angle), vx: 120 * Math.cos(angle), vy: 90 * Math.sin(angle) + 40, drag: 1.6, scale0: 2.5, scale1: 1 });
      }
    }
    const fog = bell(q, WP_GONE + 0.01, 0.84, 0.86, 0.89);
    if (fog > 0.01) kit.front('veilWhite', wx + 30, wy - 60, 0, 1.4, 0.35 * fog);
    // Wisps rolling past it, round its edges, never across its face.
    if (q > 0.83 && q < 0.87 && kit.every(110)) {
      const side = kit.flip();
      kit.spawn({ kind: 'p04Billow', life: 600, x: side * (34 + 14 * kit.random()), y: -20 + 36 * kit.random(), vx: 30 * side, vy: -10, drag: 1, scale0: 0.9, scale1: 0.4 });
    }

    // A wisp of steam still rising off its own head.
    if (q > 0.89 && q < 0.925 && kit.every(300)) kit.spawn({ kind: 'steamPuff', life: 600, x: -3 + 6 * kit.random(), y: -28, vx: 4 * kit.flip(), vy: -16, scale0: 0.6, scale1: 0.25 });
    if (kit.once('cough', 0.905)) kit.spawn({ kind: 'steamPuff', life: 500, x: 6, y: 12, vx: 20, vy: -6, scale0: 0.7, scale1: 0.2 });

    const agape = q > 0.15 && q < WP_GONE && q < WP_SLAM + 0.5;
    return { mouth: agape ? [0.3 + 0.2 * headRise(q), 0] : q > 0.945 ? [0.06, 0.8] : null, head: null };
  },
};

// ── grapple wires and a spinning cut ─────────────────────────────────────────

/** The scene, fixed in the world: two tall trunks the wires bite into, and the wooden giant far off. */
const TRUNK_X = [78, 118];
const ANCHORS = [
  { x: 78, y: -160 },
  { x: 118, y: -146 },
];
const GIANT_X = 196;
const GIANT_SCALE = 1.1;
/** The pad on the back of the giant's neck, where the cut lands (the giant stands on the ground, 26 down). */
const NAPE = { x: GIANT_X - 12 * GIANT_SCALE, y: 26 - 91 * GIANT_SCALE };
/** The swing hangs from a point between the anchors. */
const PIVOT = { x: 100, y: -152 };
/** Where the spin starts, just behind the neck, and where it drills to, the blades biting the pad. */
const SPIN_FROM = { x: NAPE.x - 46, y: NAPE.y + 8 };
const SPIN_TO = { x: NAPE.x - 34, y: NAPE.y - 4 };
const SPIN_R = Math.hypot(SPIN_FROM.x - PIVOT.x, SPIN_FROM.y - PIVOT.y);
const SPIN_A = Math.atan2(SPIN_FROM.y - PIVOT.y, SPIN_FROM.x - PIVOT.x);
const BACK_R = Math.hypot(SPIN_TO.x - PIVOT.x, SPIN_TO.y - PIVOT.y);
const BACK_A = Math.atan2(SPIN_TO.y - PIVOT.y, SPIN_TO.x - PIVOT.x);
/** Where it stands at rest, seen from the pivot. */
const HOME_R = Math.hypot(PIVOT.x, PIVOT.y);
const HOME_A = Math.atan2(-PIVOT.y, -PIVOT.x);
const HIP_X = 11;
const HIP_Y = 14;
/** The beats, in q of an 8 s move. */
const GS_FIRE = 0.15;
const GS_GO = 0.18;
const GS_AT = 0.34;
const GS_CUT = 0.42;
const GS_BACK = 0.47;
const GS_LAND = 0.6;
/** Where the swing carries the body, and how fast: a scratch object, rewritten every frame. */
const SWING = { x: 0, y: 0, vx: 0, vy: 0 };

const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
/** A point on the swing: a pendulum from the pivot with the wires reeling in or paying out. */
function swingPoint(q: number, out: { x: number; y: number }): void {
  if (q < GS_GO || q >= GS_LAND) {
    out.x = 0;
    out.y = 0;
  } else if (q < GS_AT) {
    // Out: from where it stood, down low past the trunks, and up behind the giant's neck.
    const s = easeInOut((q - GS_GO) / (GS_AT - GS_GO));
    const r = lerp(HOME_R, SPIN_R, s);
    const a = lerp(HOME_A, SPIN_A, s);
    out.x = PIVOT.x + r * Math.cos(a);
    out.y = PIVOT.y + r * Math.sin(a);
  } else if (q < GS_BACK) {
    // The spin: drilling in along the back of the neck.
    const s = smoothstep(GS_AT, GS_CUT, q);
    out.x = lerp(SPIN_FROM.x, SPIN_TO.x, s);
    out.y = lerp(SPIN_FROM.y, SPIN_TO.y, s);
  } else {
    // Back: another swing, home to where it started.
    const s = easeInOut((q - GS_BACK) / (GS_LAND - GS_BACK));
    const r = lerp(BACK_R, HOME_R, s);
    const a = lerp(BACK_A, HOME_A, s);
    out.x = PIVOT.x + r * Math.cos(a);
    out.y = PIVOT.y + r * Math.sin(a);
  }
}
const SWING_LATER = { x: 0, y: 0 };
function swingAt(q: number): void {
  swingPoint(q, SWING);
  swingPoint(q + 0.004, SWING_LATER);
  SWING.vx = SWING_LATER.x - SWING.x;
  SWING.vy = SWING_LATER.y - SWING.y;
}
/** How many turns the spin has made. */
const spinTurns = (q: number): number => 3.5 * smoothstep(GS_AT, GS_BACK, q);

/**
 * The grappling gear. Crouched, two blades held backhanded at its hips, it
 * picks its marks; wide: two steel wires shoot from its hips and bite high in
 * two tall trunks, gas bursts from the gear, and it is yanked off its feet
 * into a long, fast swing low past the trunks and up to a great wooden giant
 * standing far off. At the back of its neck it spins like a top, the blades
 * cutting a ring of steel light, and the pad on the neck flies off. Wires
 * again, a swing home, and it lands light, cool and half-lidded; then it
 * wobbles, dizzy from all that spinning.
 */
const grapplingGearSwing: SuperpowerDef = {
  title: 'Grappling Gear Swing',
  costume: { body: 'fieldJacket' },
  ms: 8_000,
  pose(p, { q, e, k }) {
    const ready = bell(q, 0, 0.04, GS_FIRE, GS_GO);
    const recce = bell(q, 0.03, 0.05, 0.11, 0.13);
    const flying = bell(q, GS_GO - 0.01, GS_GO, GS_LAND, GS_LAND + 0.01);
    const spin = bell(q, GS_AT, GS_AT + 0.01, GS_BACK - 0.01, GS_BACK);
    const landing = bell(q, GS_LAND, GS_LAND + 0.006, 0.62, 0.66);
    const cool = smoothstep(0.64, 0.68, q) * (1 - smoothstep(0.74, 0.76, q));
    const dizzy = bell(q, 0.75, 0.77, 0.88, 0.93);
    swingAt(q);
    p.x += SWING.x * k;
    p.y += SWING.y * k;
    // Crouched, eyes on the heights; picking its marks, one side then the other.
    blend(p, fierce, Math.max(ready, flying) * k);
    p.y += 3 * ready * k;
    p.stretch -= 0.12 * ready * k;
    p.gazeY = lerp(p.gazeY, -0.7, ready * k);
    p.gazeX = lerp(p.gazeX, lerp(-0.3, 0.9, smoothstep(0.06, 0.09, q)), recce * k);
    // Flying: leaning into the swing, stretched along it, looking where it is going.
    const speed = Math.hypot(SWING.vx, SWING.vy);
    const lean = Math.atan2(SWING.vy, SWING.vx) * DEG;
    const fast = Math.min(1, speed / 8) * flying * (1 - spin);
    p.rot += (SWING.vx >= 0 ? lean : lean - 180) * 0.35 * fast * k;
    p.stretch += 0.14 * fast * k;
    p.gazeX = lerp(p.gazeX, SWING.vx >= 0 ? 0.9 : -0.9, flying * (1 - spin) * k);
    p.gazeY = lerp(p.gazeY, SWING.vy < 0 ? -0.4 : 0.3, flying * (1 - spin) * k);
    // Spinning like a top: the whole body turns over and over.
    p.rot += 360 * spinTurns(q) * spin * k;
    p.stretch += 0.06 * spin * k;
    // Landed: a soft squash, then cool, then a wobble.
    p.stretch -= 0.2 * landing * k;
    p.y += 2 * landing * k;
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0.4, cool * k);
    blend(p, round, dizzy * k);
    p.rot += 10 * Math.sin(e / 90) * dizzy * k;
    p.x += 1.6 * Math.sin(e / 90) * dizzy * k;
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 110), dizzy * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const world = smoothstep(0.1, 0.15, q) * (1 - smoothstep(0.64, 0.7, q));
    const spin = bell(q, GS_AT, GS_AT + 0.01, GS_BACK - 0.01, GS_BACK);
    const flying = q > GS_GO && q < GS_LAND;
    swingAt(q);

    // The shots: medium on the crouch; cut wide as the wires fire; in on the
    // spin at the giant's neck; wide for the swing home; medium for the landing.
    // (Pulled back and pushed in slowly, on one curve with the pan, so it never lurches.)
    if (q < GS_AT) {
      const out = smoothstep(0.09, GS_GO, q);
      kit.camera(push(q, 0.09, GS_GO, 0.95, 0.44), lerp(10, 100, out));
    } else if (q < GS_BACK) kit.camera(0.66, NAPE.x - 30, 0, 4);
    else if (q < 0.58) kit.camera(0.44, 100);
    else {
      const home = smoothstep(0.58, 0.7, q);
      kit.camera(push(q, 0.58, 0.7, 0.44, 0.95), lerp(100, 6, home));
    }

    // The scene: two tall trunks and the wooden giant.
    if (world > 0.01) {
      for (const x of TRUNK_X) kit.back('p04Trunk', wx + x, wy + 26, 0, 1, world);
      kit.back('p04Giant', wx + GIANT_X, wy + 26, 0, GIANT_SCALE, world);
      if (q < GS_CUT) kit.back('p04Pad', wx + NAPE.x, wy + NAPE.y, 0, 1.6, world);
    }

    // The two wires, from the gear at its hips to where they bit; out, reeled in, out again.
    const out = Math.max(smoothstep(GS_FIRE, GS_FIRE + 0.012, q) * (1 - smoothstep(GS_AT, GS_AT + 0.01, q)), smoothstep(GS_BACK - 0.012, GS_BACK, q) * (1 - smoothstep(GS_LAND - 0.01, GS_LAND, q)));
    if (out > 0.01) {
      for (let i = 0; i < 2; i++) {
        const anchor = ANCHORS[i] as { x: number; y: number };
        const hx = (i === 0 ? -1 : 1) * HIP_X;
        const dx = anchor.x + wx - hx;
        const dy = anchor.y + wy - HIP_Y;
        const length = Math.hypot(dx, dy) * out;
        const angle = Math.atan2(dy, dx);
        kit.front('p04Wire', hx, HIP_Y, angle * DEG, 1, 1, length / 50);
        kit.front('gearAnchor', hx + Math.cos(angle) * length, HIP_Y + Math.sin(angle) * length, angle * DEG, 1.6);
      }
    }
    if (kit.once('test', 0.06)) {
      for (let side = -1; side <= 1; side += 2) kit.spawn({ kind: 'steamPuff', life: 500, x: side * 16, y: 18, vx: side * 14, vy: 6, drag: 2, scale0: 0.25, scale1: 0.6 });
    }
    if (kit.once('fire', GS_FIRE)) {
      kit.shout('バシュッ', -50, -60, -12, 'paper', 2.4, 700);
      for (let side = -1; side <= 1; side += 2) kit.spawn({ kind: 'steamPuff', life: 600, x: side * 16, y: 16, vx: side * 40, vy: 10, drag: 2, scale0: 0.8, scale1: 2 });
    }
    // The wires bite: chips of bark off each trunk.
    for (const [name, when] of [['bite', GS_FIRE + 0.012], ['bite2', GS_BACK]] as const) {
      if (kit.once(name, when)) {
        for (const anchor of ANCHORS) {
          for (let i = 0; i < 3; i++) {
            kit.spawn({ kind: 'pebble', life: 2_200, x: anchor.x + wx, y: anchor.y + wy, vx: 60 * (kit.random() - 0.5), vy: -40 * kit.random(), gravity: 520, floor: 26 + wy, bounce: 0.3, spin: 300, scale0: 1.2, scale1: 1 });
          }
        }
      }
    }
    // The yank: a great burst of gas, and it is gone off its feet.
    if (kit.once('go', GS_GO)) {
      kit.jolt(3);
      kit.shout('ゴォッ', -40, 0, -8, 'paper', 2, 600);
      for (let i = 0; i < 5; i++) kit.spawn({ kind: 'steamPuff', life: 900, x: -10 + 20 * kit.random(), y: 20, vx: -80 + 40 * kit.random(), vy: 20 * kit.random(), drag: 2, scale0: 1, scale1: 2.6 });
      kit.spawn({ kind: 'dust', life: 800, x: 0, y: 24, vx: -30, vy: -10, drag: 2, scale0: 2, scale1: 4 });
    }
    // Gas jetting from the gear behind it while it flies, and speed lines along its path.
    if (flying && spin < 0.1) {
      const back = Math.atan2(-SWING.vy, -SWING.vx);
      if (kit.every(55)) {
        kit.spawn({ kind: 'steamPuff', life: 600, x: 14 * Math.cos(back), y: 14 + 6 * Math.sin(back), vx: 60 * Math.cos(back), vy: 60 * Math.sin(back), drag: 2.5, scale0: 0.6, scale1: 1.6 });
      }
      if (Math.hypot(SWING.vx, SWING.vy) > 4) kit.front('p04Speed', 0, 0, Math.atan2(SWING.vy, SWING.vx) * DEG, 1.4, 0.8);
    }

    // Blades: held backhanded at the hips, swept back in flight; a ring of steel light in the spin.
    const held = 1 - spin;
    if (held > 0.01) {
      const sweep = flying ? 1 : 0;
      kit.front('gearBlade', -22, 8 + 4 * sweep, -30 - 40 * sweep, 0.9, held, -1);
      kit.front('gearBlade', 22, 8 + 4 * sweep, 30 + 40 * sweep, 0.9, held, 1);
      kit.front('hand', -22, 8 + 4 * sweep, 0, 1, held);
      kit.front('hand', 22, 8 + 4 * sweep, 0, 1, held);
    }
    if (spin > 0.01) {
      kit.back('p04SpinBack', 0, 2, 0, 1, spin);
      kit.front('p04SpinFront', 0, 2, 0, 1, spin);
      const phase = e / 34;
      for (let i = 0; i < 2; i++) {
        const a = phase + i * Math.PI;
        const near = Math.sin(a);
        const tangent = Math.atan2(13 * Math.cos(a), -46 * near) * DEG;
        kit.front('gearBlade', 46 * Math.cos(a), 2 + 13 * near, tangent, 1, spin * (near > -0.2 ? 1 : 0.35));
      }
      if (kit.every(70)) {
        kit.spawn({ kind: 'spark', life: 300, x: 46 * kit.flip(), y: 2, vx: 60 * kit.flip(), vy: -30, drag: 3, scale0: 1, scale1: 0.3, spin: 300 });
        // Chips of wood off the neck, now and then.
        if (kit.random() < 0.35) kit.spawn({ kind: 'pebble', life: 1_800, x: 30 + 10 * kit.random(), y: 6, vx: 60 + 60 * kit.random(), vy: -80 * kit.random(), gravity: 520, floor: 26 + wy, bounce: 0.3, spin: 400, scale0: 0.8, scale1: 0.7 });
      }
    }
    // The cut: a white frame on the neck, the pad flies off and falls, chips everywhere.
    const white = bell(q, GS_CUT - 0.001, GS_CUT, GS_CUT + 0.004, GS_CUT + 0.01);
    if (white > 0.01) kit.front('veilWhite', NAPE.x + wx, NAPE.y + wy, 0, 0.35, white);
    if (kit.once('cut', GS_CUT)) {
      kit.jolt(4);
      kit.shout('ザンッ', NAPE.x + wx - 40, NAPE.y + wy - 44, -10, 'paper', 2, 900);
      kit.spawn({ kind: 'p04Pad', life: 2_600, x: NAPE.x + wx, y: NAPE.y + wy, vx: -60, vy: -150, gravity: 520, floor: 26 + wy, bounce: 0.35, spin: -540, scale0: 1.6, scale1: 1.6 });
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'pebble', life: 2_000, x: NAPE.x + wx, y: NAPE.y + wy, vx: -120 + 160 * kit.random(), vy: -60 - 120 * kit.random(), gravity: 520, floor: 26 + wy, bounce: 0.3, spin: 500, scale0: 1, scale1: 0.8 });
      }
      kit.spawn({ kind: 'shockRing', life: 360, x: NAPE.x + wx, y: NAPE.y + wy, scale0: 0.3, scale1: 1.4 });
    }

    // Landing light: a puff of gas, a little dust, a little jolt.
    if (kit.once('land', GS_LAND)) {
      kit.jolt(3);
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'dust', life: 520, x: side * 18, y: 24, vx: side * 34, vy: -6, scale0: 1, scale1: 2.2 });
        kit.spawn({ kind: 'steamPuff', life: 500, x: side * 16, y: 20, vx: side * 18, vy: -10, scale0: 0.4, scale1: 0.9 });
      }
    }
    // A flick of the blades once it has landed: a glint off each.
    if (kit.once('flick', 0.69)) {
      kit.spawn({ kind: 'glint', life: 500, x: -48, y: 0, scale0: 0.6, scale1: 1.4, spin: 90 });
      kit.spawn({ kind: 'glint', life: 500, x: 48, y: 0, scale0: 0.6, scale1: 1.4, spin: -90 });
    }
    // Dizzy from the spin, after all.
    const dizzy = bell(q, 0.76, 0.78, 0.88, 0.93);
    if (dizzy > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 240 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 22 * Math.cos(a), -32 + 5 * Math.sin(a), e / 5, 1.1, dizzy * (Math.sin(a) > -0.3 ? 1 : 0.5));
      }
    }

    return { mouth: q > GS_GO && q < GS_BACK ? [0.25, 0] : null, head: null };
  },
};

// ── the clap that raises stone ───────────────────────────────────────────────

/** The beats, in q of a 7.4 s move. */
const CS_CLAP = 0.15;
const CS_SLAM = 0.285;
const CS_RUN = 0.29;
const CS_RUN_MS = 0.08;
const CS_RISE = 0.372;
const CS_CRACK = 0.64;
const CS_TOPPLE = 0.68;
const CS_SINK = 0.88;
/** The great pillar far off along the ground, and how tall it stands. */
const PILLAR_X = 152;
const PILLAR_H = 86;
const PILLAR_SCALE = 2;
const FIST_SCALE = 2.4;
/** Spikes thrust up one after another along the path of the lightning, growing as they go. */
const SPIKE_X = [40, 62, 84, 106, 128];
const SPIKE_SCALE = [0.5, 0.62, 0.75, 0.88, 1];
/** Where the lightning leaves the palms. */
const RUN_FROM = 12;
/** Where the palms meet in the clap: low in front, below the eyes. */
const CLAP_Y = 15;

/** How far the lightning has run from the palms to the pillar, 0..1. */
const runOf = (q: number): number => Math.min(1, Math.max(0, (q - CS_RUN) / CS_RUN_MS));
/** When the lightning reaches a point along the ground. */
const reachAt = (x: number): number => CS_RUN + (CS_RUN_MS * (x - RUN_FROM)) / (PILLAR_X - RUN_FROM);
/** The fist knocked loose off the top of the pillar: a scratch object, rewritten every frame. */
const FALL = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
/**
 * The fist tips off backwards towards it and lands flat on its side, knuckles
 * pointing at it. Lying so, its wrist (the drawing's origin) rides half the
 * fist's width above the ground, so the floor for the toss is set there: the
 * whole fist lands on the ground line, never through it.
 */
const FIST_HALF = 13;
const FALL_TOSS = { x: PILLAR_X + 1, y: 28 - PILLAR_H, vx: -40, vy: -80, gravity: 520, floor: 26 - FIST_HALF * FIST_SCALE, bounce: 0.3, grip: 0.45, spin: 0 };
/** How the fist turns as it tips off: from upright (6 degrees) to lying on its side (-90), done before it lands. */
const fistTurn = (seconds: number): number => lerp(6, -90, smoothstep(0, 0.5, seconds));

/**
 * The circle-less clap. A breath, eyes shut; hands flung wide, then clapped
 * together in front of it, close, and cold blue-white light crackles between
 * the palms. It slams both palms flat on the ground: wide, and the lightning
 * crawls away along the ground, cracking it, squared spikes of stone bursting
 * up one after another behind it, until far off a great pillar of stone with
 * a huge blocky fist on top thrusts up out of the earth. It stands, dusts its
 * hands, very pleased; the fist creaks, cracks, topples off and lands with a
 * thud. It smiles, sheepish, and the stone sinks back into the ground.
 */
const clapGroundSpikes: SuperpowerDef = {
  title: 'Clap Ground Spikes',
  costume: { body: 'longCoat' },
  ms: 7_400,
  pose(p, { q, e, k }) {
    const breath = bell(q, 0.01, 0.03, 0.08, 0.1);
    const ready = bell(q, 0.06, 0.1, CS_CLAP, CS_CLAP + 0.01);
    const clap = bell(q, CS_CLAP - 0.004, CS_CLAP, 0.27, CS_SLAM);
    const press = bell(q, CS_SLAM - 0.006, CS_SLAM, 0.44, 0.48);
    const proud = bell(q, 0.47, 0.5, CS_CRACK, 0.66);
    const uhoh = bell(q, CS_CRACK, 0.655, 0.75, 0.765);
    const flinch = bell(q, 0.765, 0.77, 0.79, 0.81);
    const sheepish = bell(q, 0.8, 0.83, 0.95, 0.99);
    // A breath, eyes shut; then fierce, hands flung wide.
    blend(p, asleep, breath * k);
    p.stretch += 0.04 * breath * k;
    blend(p, fierce, Math.max(ready, clap, press) * k);
    p.stretch += 0.05 * ready * k;
    // The clap: eyes on the light between its palms, trembling with it.
    p.gazeY = lerp(p.gazeY, 0.35, clap * k);
    p.gazeX = lerp(p.gazeX, 0, clap * k);
    p.x += 0.5 * jitter(e, 4) * clap * smoothstep(CS_CLAP, 0.27, q) * k;
    p.stretch -= 0.06 * bell(q, CS_CLAP, CS_CLAP + 0.004, CS_CLAP + 0.01, CS_CLAP + 0.02) * k;
    // Palms slammed on the ground: bent right over, eyes following the lightning out.
    p.y += 4.4 * press * k;
    p.stretch -= 0.14 * press * k + 0.08 * bell(q, CS_SLAM, CS_SLAM + 0.004, CS_SLAM + 0.012, CS_SLAM + 0.03) * k;
    p.gazeX = lerp(p.gazeX, 0.9, press * k);
    p.gazeY = lerp(p.gazeY, lerp(0.4, -0.3, smoothstep(CS_RISE, CS_RISE + 0.03, q)), press * k);
    // Standing back, very pleased with its work.
    blend(p, happy, proud * k);
    p.gazeX = lerp(p.gazeX, 0.85, proud * k);
    p.gazeY = lerp(p.gazeY, -0.45, proud * k);
    p.stretch += 0.05 * proud * k;
    p.rot -= 4 * proud * k;
    // The fist creaks: round eyes.
    blend(p, round, uhoh * k);
    p.gazeX = lerp(p.gazeX, 0.85, uhoh * k);
    p.gazeY = lerp(p.gazeY, lerp(-0.6, 0.2, smoothstep(CS_TOPPLE, 0.76, q)), uhoh * k);
    // The thud: a flinch and a little hop.
    blend(p, squeeze, flinch * k);
    p.y -= 5 * flinch * k;
    // Sheepish.
    blend(p, happy, sheepish * k);
    p.blush += 0.5 * sheepish * k;
    p.gazeX = lerp(p.gazeX, -0.2, sheepish * k);
    p.rot += 5 * sheepish * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const sink = 1 - smoothstep(CS_SINK, 0.96, q);
    const run = runOf(q);
    const headX = RUN_FROM + (PILLAR_X - RUN_FROM) * run;

    // The shots: close on the breath and the hands; closer on the clap; cut
    // wide as the palms hit the ground; a little closer for the joke.
    // (The cut wide hides in the white impact frame of the slam; the end eases back in.)
    if (q < CS_SLAM) kit.camera(push(q, 0.08, 0.27, 1.15, 1.45), lerp(4, 0, smoothstep(0.08, CS_CLAP, q)), 0, -2 * smoothstep(CS_CLAP, 0.2, q));
    else if (q < 0.84) {
      kit.camera(0.48, 76);
    } else {
      const home = smoothstep(0.84, 0.97, q);
      kit.camera(push(q, 0.84, 0.97, 0.48, 0.85), lerp(76, 20, home));
    }
    if (kit.once('cutWide', CS_SLAM)) kit.cut();
    kit.flash(bell(q, CS_SLAM, CS_SLAM + 0.001, CS_SLAM + 0.005, CS_SLAM + 0.008));
    const slamWhite = bell(q, CS_SLAM, CS_SLAM + 0.001, CS_SLAM + 0.004, CS_SLAM + 0.009);
    if (slamWhite > 0.01) kit.front('veilWhite', 0, 0, 0, 0.6, 0.85 * slamWhite);
    kit.shake(0.8 * bell(q, 0.2, 0.26, 0.27, CS_SLAM) + 1.2 * bell(q, CS_RUN, CS_RUN + 0.01, CS_RISE, CS_RISE + 0.01));

    // The light caught between the palms, behind them so the hands show pressed together over it.
    const held = bell(q, CS_CLAP, CS_CLAP + 0.006, 0.272, 0.28);
    if (held > 0.01) {
      const grow = smoothstep(CS_CLAP, 0.27, q);
      // Low between the palms, under the eyes: the light must never cover its face.
      kit.front('p04ClapGlow', 0, CLAP_Y + 2, (e / 5) % 360, 0.42 + 0.2 * grow + 0.04 * Math.sin(e / 30), held);
      kit.tint('fxCyan', 0.14 * held);
      if (kit.every(60)) {
        const side = kit.flip();
        kit.spawn({ kind: 'blueCrackle', life: 160, x: side * (6 + 8 * kit.random()), y: CLAP_Y + 2 + 6 * kit.random(), rot0: side * (20 + 40 * kit.random()), scale0: 0.7, scale1: 1 });
      }
    }
    // Hands, drawn exactly where they are so the clap lands on the beat:
    // spread, flung wider, clapped together, lifted, slammed flat on the ground,
    // dusting each other off, then at its sides.
    const hands = smoothstep(0, 0.03, q) * (1 - smoothstep(0.92, 0.96, q));
    if (hands > 0.01) {
      const wider = smoothstep(0.1, 0.14, q);
      const together = smoothstep(CS_CLAP - 0.008, CS_CLAP, q);
      const lift = bell(q, 0.268, 0.276, 0.279, CS_SLAM);
      const down = smoothstep(0.279, CS_SLAM, q);
      const dust = bell(q, 0.47, 0.49, 0.6, 0.62);
      const rest = smoothstep(0.6, 0.64, q);
      let hx = lerp(lerp(28, 36, wider), 4.6, together);
      let hy = lerp(lerp(8, 4, wider), CLAP_Y, together) - 5 * lift;
      hx = lerp(hx, 10, down);
      hy = lerp(hy, 24, down);
      hx = lerp(hx, 10 + 3 * Math.sin(e / 45), dust);
      hy = lerp(hy, 12, dust);
      hx = lerp(hx, 27, rest);
      hy = lerp(hy, 13, rest);
      const tremble = 0.5 * jitter(e, 9) * bell(q, CS_CLAP, CS_CLAP + 0.02, 0.26, 0.27);
      kit.front('hand', -hx + tremble, hy, 0, 1, hands);
      kit.front('hand', hx + tremble, hy, 0, 1, hands);
    }

    // The clap: a flat slap, and cold light caught between the palms, growing.
    if (kit.once('clap', CS_CLAP)) {
      kit.jolt(2);
      kit.shout('パンッ', -34, -30, -10, 'paper', 1.3, 700);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        kit.spawn({ kind: 'spark', life: 360, x: 0, y: CLAP_Y, vx: 90 * Math.cos(a), vy: 90 * Math.sin(a), drag: 4, scale0: 0.8, scale1: 0.3, spin: 200 });
      }
    }
    if (kit.once('crackle', 0.2)) kit.shout('バチバチッ', 18, -26, 8, 'fxCyan', 1, 900);

    // Palms on the ground: a slam, and the lightning crawls away along it.
    if (kit.once('slam', CS_SLAM)) {
      kit.jolt(3);
      kit.shout('バンッ', -40, -34, -8, 'paper', 1.8, 600);
      kit.spawn({ kind: 'shockRing', life: 360, y: 24, scale0: 0.4, scale1: 1.6 });
      for (let side = -1; side <= 1; side += 2) kit.spawn({ kind: 'dust', life: 600, x: side * 16, y: 22, vx: side * 40, vy: -8, drag: 2, scale0: 1, scale1: 2.2 });
    }
    // The crack it leaves in the ground, all the way out.
    if (run > 0 && sink > 0.01) kit.back('p04Crack', wx + RUN_FROM, wy + 26, 0, 1, sink, (headX - RUN_FROM) / 50);
    const bolt = run > 0 ? 1 - smoothstep(CS_RISE + 0.03, 0.5, q) : 0;
    if (bolt > 0.01) {
      const kind = Math.floor(e / 50) % 2 === 0 ? 'p04GroundBoltA' : 'p04GroundBoltB';
      kit.front(kind, wx + RUN_FROM, wy + 25, 0, 1, bolt * (0.8 + 0.2 * Math.sin(e / 20)), (headX - RUN_FROM) / 50);
      if (run < 1) kit.front('p04ClapGlow', wx + headX, wy + 24, (e / 4) % 360, 0.55, bolt);
      if (kit.every(45)) {
        kit.spawn({ kind: 'blueCrackle', life: 200, x: wx + RUN_FROM + (headX - RUN_FROM) * kit.random(), y: wy + 22 - 6 * kit.random(), rot0: -30 + 60 * kit.random(), scale0: 1.2, scale1: 1.6 });
      }
    }

    // Squared spikes of stone bursting up behind the lightning, one after another.
    for (let i = 0; i < SPIKE_X.length; i++) {
      const x = SPIKE_X[i] as number;
      const when = reachAt(x);
      if (q < when) continue;
      const rise = popOut((q - when) / 0.02) * sink;
      if (rise > 0.01) kit.front('p04Spike', wx + x, wy + 26, -4 + 3 * i, (SPIKE_SCALE[i] as number) * rise, 1);
      if (kit.once(`spike${i}`, when)) {
        kit.jolt(1.5);
        for (let j = 0; j < 3; j++) {
          kit.spawn({ kind: 'pebble', life: 2_000, x: wx + x - 6 + 12 * kit.random(), y: wy + 20, vx: -60 + 120 * kit.random(), vy: -90 - 80 * kit.random(), gravity: 520, floor: wy + 26, bounce: 0.35, spin: 300 * kit.flip(), scale0: 1, scale1: 0.9 });
        }
        kit.spawn({ kind: 'dust', life: 600, x: wx + x, y: wy + 22, vy: -10, drag: 2, scale0: 1, scale1: 2.4 });
      }
    }

    // The great pillar, with its fist on top, thrust up out of the earth.
    if (q >= CS_RISE) {
      const rise = popOut((q - CS_RISE) / 0.025) * sink;
      const height = PILLAR_H * rise;
      if (rise > 0.01) {
        kit.front('stoneColumn', wx + PILLAR_X, wy + 26, -90, PILLAR_SCALE, 1, height / (44 * PILLAR_SCALE));
        kit.front('stoneMound', wx + PILLAR_X, wy + 27, 0, 2.4 * Math.min(1, 2 * rise), 1);
      }
      // The fist: on top, then cracked, then knocked loose and tumbling down.
      if (q < CS_TOPPLE) {
        const creak = 2.5 * Math.sin(e / 18) * bell(q, CS_CRACK, CS_CRACK + 0.005, CS_TOPPLE - 0.01, CS_TOPPLE);
        if (rise > 0.01) kit.front('stoneFist', wx + PILLAR_X + 1, wy + 28 - height, 6 + creak, FIST_SCALE * Math.min(1, rise), 1);
      } else {
        const seconds = ((q - CS_TOPPLE) * 7_400) / 1_000;
        tossAt(seconds, FALL_TOSS, FALL);
        kit.front('stoneFist', wx + FALL.x, wy + FALL.y, fistTurn(seconds), FIST_SCALE, sink);
        if (FALL.bounces > 0 && kit.once('thud', 0)) {
          kit.jolt(6);
          kit.shout('ゴトンッ', wx + FALL.x - 20, wy - 40, 8, 'paper', 2.2, 900);
          for (let side = -1; side <= 1; side += 2) kit.spawn({ kind: 'dust', life: 800, x: wx + FALL.x + side * 24, y: wy + 22, vx: side * 50, vy: -10, drag: 2, scale0: 1.6, scale1: 3.4 });
          kit.sweat();
        }
      }
    }
    if (kit.once('rise', CS_RISE)) {
      kit.jolt(8);
      kit.shout('ドゴォッ', wx + PILLAR_X - 70, wy - 120, -8, 'paper', 2.8, 1_200);
      for (let i = 0; i < 10; i++) {
        kit.spawn({
          kind: i % 3 === 0 ? 'rock' : 'pebble',
          life: 2_800,
          x: wx + PILLAR_X - 20 + 40 * kit.random(),
          y: wy + 16,
          vx: -140 + 280 * kit.random(),
          vy: -160 - 160 * kit.random(),
          gravity: 520,
          floor: wy + 26,
          bounce: 0.38,
          spin: 400 * kit.flip(),
          scale0: 1.6 + 1.2 * kit.random(),
          scale1: 1.4,
        });
      }
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'dust', life: 1_100, x: wx + PILLAR_X + side * 34, y: wy + 20, vx: side * 70, vy: -16, drag: 1.6, scale0: 2.4, scale1: 5 });
      }
    }
    // The impact frame on the pillar as it bursts up, and the light still crawling on it.
    const white = bell(q, CS_RISE - 0.001, CS_RISE, CS_RISE + 0.004, CS_RISE + 0.01);
    if (white > 0.01) kit.front('veilWhite', wx + PILLAR_X, wy - 30, 0, 0.8, white);
    if (q > CS_RISE && q < 0.5 && kit.every(90)) {
      kit.spawn({ kind: 'blueCrackle', life: 200, x: wx + PILLAR_X - 14 + 28 * kit.random(), y: wy + 20 - (PILLAR_H + 40) * kit.random(), rot0: 360 * kit.random(), scale0: 1.4, scale1: 1.8 });
    }

    // The fist creaks before it goes.
    if (kit.once('creak', CS_CRACK)) kit.shout('ピシッ', wx + PILLAR_X + 30, wy - 112, 10, 'paper', 1.8, 800);
    if (kit.once('gleam', 0.52)) kit.spawn({ kind: 'glint', life: 600, x: wx + PILLAR_X - 14, y: wy + 2 - PILLAR_H - 30, scale0: 1, scale1: 2.4, spin: 120 });

    const mouth = q > CS_SLAM - 0.01 && q < CS_SLAM + 0.04 ? [0.5, 0] : q > 0.48 && q < CS_CRACK ? [0.12, 0.8] : q > 0.66 && q < 0.77 ? [0.25, 0] : null;
    return { mouth: mouth as [number, number] | null, head: null };
  },
};

// ── the snap of flame ────────────────────────────────────────────────────────

/** Where the glove is held, pointing at the target, and where its thumb and middle finger meet. */
const GLOVE = { x: 36, y: -8 };
const GLOVE_SCALE = 1.1;
const SNAP_AT = { x: GLOVE.x + 17.4 * GLOVE_SCALE, y: GLOVE.y + 6.6 * GLOVE_SCALE };
/** The target, far off: a straw dummy on its post, and the point the flame runs to. */
const DUMMY_X = 128;
const FLARE = { x: DUMMY_X, y: -6 };
/** The beats, in q of an 8 s move. */
const SF_SNAP = 0.255;
const SF_BOOM = 0.3;
const SF_FIZZLE = 0.72;
/** How far the run of flame has got from the fingers to the target. */
const wickRun = (q: number): number => smoothstep(SF_SNAP + 0.006, SF_BOOM, q);

/**
 * The snap of flame. A white glove with a red circle on its back, raised and
 * pointing at a straw dummy far off across the ground; a cool, half-lidded
 * look. The camera pushes in on the glove: thumb pressed to the middle
 * finger. Snap: a spark at the fingers, and then, wide, a thin line of fire
 * racing through the air all the way to the dummy, where it blooms into a
 * roaring ball of flame. The smoke clears on a sooty dummy and a scorched
 * patch of ground; it lowers the glove, smug, with a glance at us. A little
 * grey cloud has drifted over; it raises the glove again, a raindrop lands
 * on it, and the snap is nothing but a damp fizzle. It droops.
 */
const fingerSnapFireBlast: SuperpowerDef = {
  title: 'Finger-Snap Fire Blast',
  costume: { head: 'peakedCap', body: 'longCoat' },
  ms: 8_000,
  pose(p, { q, e, k }) {
    const cool = bell(q, 0.02, 0.07, 0.6, 0.66);
    const admire = bell(q, 0.1, 0.12, 0.16, 0.18);
    const snap = bell(q, SF_SNAP, SF_SNAP + 0.004, 0.27, 0.3);
    const watch = bell(q, 0.27, 0.29, 0.42, 0.46);
    const toViewer = bell(q, 0.5, 0.53, 0.57, 0.6);
    const smug = bell(q, 0.44, 0.48, 0.64, 0.68);
    const tryAgain = bell(q, 0.63, 0.66, SF_FIZZLE, 0.73);
    const blink = bell(q, SF_FIZZLE, SF_FIZZLE + 0.01, 0.76, 0.78);
    const droop = smoothstep(0.78, 0.84, q);
    // Cool and unbothered, eyes on the target, the head tipped a little.
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0.85, cool * k);
    p.gazeY = lerp(p.gazeY, 0.05, cool * k);
    p.rot += 4 * cool * k;
    // A glance at its own glove first.
    p.gazeX = lerp(p.gazeX, 0.5, admire * k);
    p.gazeY = lerp(p.gazeY, -0.4, admire * k);
    // The snap: a flick through the whole body.
    p.stretch += 0.05 * snap * k;
    p.rot -= 3 * snap * k;
    // Watching it burn, then a smug glance out at us.
    p.gazeX = lerp(p.gazeX, 1, watch * k);
    p.gazeX = lerp(p.gazeX, 0, toViewer * k);
    p.gazeY = lerp(p.gazeY, 0, toViewer * k);
    p.rot -= 3 * smug * k;
    // Again, eyes on the glove; then nothing: a wide blink at it.
    p.gazeX = lerp(p.gazeX, 0.6, tryAgain * k);
    p.gazeY = lerp(p.gazeY, -0.2, tryAgain * k);
    blend(p, wide, blink * k);
    p.gazeX = lerp(p.gazeX, 0.6, blink * k);
    p.gazeY = lerp(p.gazeY, -0.3, blink * k);
    // Deflated.
    blend(p, sad, droop * k);
    p.gazeX = lerp(p.gazeX, 0.4, droop * k);
    p.gazeY = lerp(p.gazeY, 0.5, droop * k);
    p.y += 2.4 * droop * k;
    p.stretch -= 0.08 * droop * k;
    p.x += 0.5 * Math.sin(e / 400) * droop * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const world = smoothstep(0, 0.04, q) * (1 - smoothstep(0.88, 0.95, q));
    const raised = smoothstep(0.03, 0.1, q) * (1 - smoothstep(0.88, 0.95, q));
    const lowered = bell(q, 0.44, 0.5, 0.6, 0.64);
    const droop = smoothstep(0.78, 0.84, q);
    const snapped = (q >= SF_SNAP && q < 0.34) || (q >= SF_FIZZLE && q < 0.8);
    const run = wickRun(q);
    const blaze = bell(q, SF_BOOM - 0.002, SF_BOOM + 0.01, 0.42, 0.5);
    const burnt = q >= SF_BOOM + 0.02;

    // The shots: wide to show the target far off; medium on the cool face and glove; a slow push in on the
    // fingers; cut wide for the run of flame and the blast; medium for the
    // smug look and the rain.
    // (Every change is a slow push or pull on one curve with the pan, except the
    // cut wide on the white flash of the snap.)
    if (q < SF_SNAP) {
      const near = smoothstep(0.07, 0.2, q);
      const tight = smoothstep(0.2, SF_SNAP, q);
      kit.camera(push(q, 0.07, 0.2, 0.52, 1.15) * push(q, 0.2, SF_SNAP, 1, 1.3), lerp(lerp(60, 18, near), SNAP_AT.x - 14, tight), 0, 3 * tight);
    } else if (q < 0.43) kit.camera(0.52, 60);
    else if (q < 0.57) {
      const back = smoothstep(0.43, 0.51, q);
      kit.camera(push(q, 0.43, 0.51, 0.52, 0.85), lerp(60, 22, back));
    } else if (q < 0.78) {
      // The dummy back in the frame as it tries again, so the glove points at something.
      const out = smoothstep(0.57, 0.65, q);
      kit.camera(push(q, 0.57, 0.65, 0.85, 0.56), lerp(22, 56, out));
    } else {
      const sulk = smoothstep(0.78, 0.88, q);
      kit.camera(push(q, 0.78, 0.88, 0.56, 0.85), lerp(56, 18, sulk));
    }
    if (kit.once('cutWide', SF_SNAP)) kit.cut();
    // The snap is a white flash at the fingers, filling the close-up, and the cut hides in it.
    const snapWhite = bell(q, SF_SNAP, SF_SNAP + 0.001, SF_SNAP + 0.004, SF_SNAP + 0.009);
    if (snapWhite > 0.01) kit.front('veilWhite', SNAP_AT.x, SNAP_AT.y, 0, 0.9, 0.9 * snapWhite);
    kit.flash(0.7 * snapWhite);

    // The target: a straw dummy, sooty once the fire has had it; the ground scorched round it.
    if (world > 0.01) {
      if (burnt) kit.front('p04Scorch', wx + DUMMY_X, wy + 26, 0, 1.2, world);
      kit.front(burnt ? 'strawDummyBurnt' : 'strawDummy', wx + DUMMY_X, wy + 26, 0, 1.2, world);
    }

    // The glove, raised and pointing at it; lowered a little in between; drooping at the end.
    if (raised > 0.01) {
      const y = lerp(12, GLOVE.y, raised) + 10 * lowered + 12 * droop;
      kit.front(snapped ? 'p04GloveSnap' : 'p04GloveReady', GLOVE.x, y, 4 * lowered + 22 * droop, GLOVE_SCALE, raised);
    }
    kit.hand(-24, 13);

    // The mark on the glove catches the light while it gets ready.
    if (kit.once('gleam', 0.13)) kit.spawn({ kind: 'glint', life: 600, x: GLOVE.x + 4, y: GLOVE.y - 2, scale0: 0.5, scale1: 1.4, spin: 120 });

    // The snap: a spark at the fingers.
    const spark = bell(q, SF_SNAP, SF_SNAP + 0.002, SF_SNAP + 0.012, SF_SNAP + 0.02);
    if (spark > 0.01) kit.front('haloGold', SNAP_AT.x + 2, SNAP_AT.y, 0, 0.3 + 0.1 * spark, spark);
    if (kit.once('snap', SF_SNAP)) {
      kit.shout('パチンッ', SNAP_AT.x - 30, SNAP_AT.y - 22, -8, 'paper', 0.9, 500);
      kit.spawn({ kind: 'snapSpark', life: 300, x: SNAP_AT.x + 2, y: SNAP_AT.y, scale0: 0.5, scale1: 1.4, spin: 160 });
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'spark', life: 260, x: SNAP_AT.x + 2, y: SNAP_AT.y, vx: 80 * Math.cos(i * 1.6 - 0.4), vy: 80 * Math.sin(i * 1.6 - 0.4), drag: 4, scale0: 0.6, scale1: 0.2 });
      }
    }

    // The run of flame through the air, its bright head racing ahead, then burning out from the tail.
    const wick = bell(q, SF_SNAP + 0.004, SF_SNAP + 0.008, SF_BOOM + 0.006, SF_BOOM + 0.03);
    if (wick > 0.01) {
      const dx = FLARE.x + wx - SNAP_AT.x;
      const dy = FLARE.y + wy - SNAP_AT.y;
      const len = Math.hypot(dx, dy) * run;
      const rot = Math.atan2(dy, dx) * DEG;
      kit.front('p04Wick', SNAP_AT.x, SNAP_AT.y, rot, 1.3, wick * (0.85 + 0.15 * Math.sin(e / 25)), len / (50 * 1.3));
      if (run < 1) {
        kit.front('haloGold', SNAP_AT.x + dx * run, SNAP_AT.y + dy * run, 0, 0.22, wick);
        if (kit.every(40)) kit.spawn({ kind: 'snapSpark', life: 260, x: SNAP_AT.x + dx * run, y: SNAP_AT.y + dy * run, vy: -20, scale0: 0.7, scale1: 0.2, spin: 200 });
      }
    }
    if (kit.once('crackle', SF_SNAP + 0.012)) kit.shout('ジジジッ', wx + 70, wy - 50, -6, 'fxOrange', 1.8, 500);

    // The blast at the target: a white frame on it, a jolt, the ball of flame roaring up.
    const white = bell(q, SF_BOOM - 0.001, SF_BOOM, SF_BOOM + 0.005, SF_BOOM + 0.012);
    if (white > 0.01) kit.front('veilWhite', wx + FLARE.x, wy + FLARE.y, 0, 0.7, white);
    if (blaze > 0.01) {
      const swell = 0.6 + 1.3 * smoothstep(SF_BOOM, SF_BOOM + 0.04, q) - 0.25 * smoothstep(0.4, 0.5, q);
      const kind = Math.floor(e / 70) % 2 === 0 ? 'p04BlazeA' : 'p04BlazeB';
      kit.front(kind, wx + FLARE.x, wy + FLARE.y - 14 * smoothstep(SF_BOOM, 0.5, q), (e / 14) % 360 > 180 ? 4 : -4, swell, blaze);
      kit.back('haloGold', wx + FLARE.x, wy + FLARE.y, 0, 1.6 * swell, 0.6 * blaze);
    }
    if (kit.once('boom', SF_BOOM)) {
      kit.jolt(7);
      kit.shout('ドォンッ', wx + FLARE.x - 60, wy - 92, -8, 'fxOrange', 2.6, 1_100);
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * (0.1 + 0.8 * (i / 8));
        kit.spawn({ kind: 'snapSpark', life: 1_400, x: wx + FLARE.x, y: wy + FLARE.y, vx: 170 * Math.cos(a), vy: 170 * Math.sin(a), gravity: 300, scale0: 1.4, scale1: 0.4, spin: 300 });
      }
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'pebble', life: 2_400, x: wx + FLARE.x + (i % 2 === 0 ? -1 : 1) * (34 + 12 * kit.random()), y: wy + 22, vx: (i % 2 === 0 ? -1 : 1) * (40 + 80 * kit.random()), vy: -70 - 70 * kit.random(), gravity: 520, floor: wy + 26, bounce: 0.4, spin: 400, scale0: 1.6, scale1: 1.4 });
      }
    }
    // Smoke rolling up off the target after the blast.
    if (q > 0.38 && q < 0.62 && kit.every(150)) {
      kit.spawn({ kind: 'smokePuff', life: 1_300, x: wx + FLARE.x + 10 * kit.flip(), y: wy - 34, vx: 6 * kit.flip(), vy: -26, scale0: 0.9, scale1: 2.2 });
    }

    // A little grey cloud drifts over; one drop falls on the glove just before it snaps again.
    const cloud = bell(q, 0.58, 0.64, 0.86, 0.92);
    if (cloud > 0.01) kit.front('smokePuff', GLOVE.x - 8 - 30 * (1 - cloud), -66, 0, 2, cloud);
    if (q > 0.64 && q < 0.86 && kit.every(240)) kit.spawn({ kind: 'drop', life: 420, x: GLOVE.x + 4 + 20 * (kit.random() - 0.5), y: -56, vy: 60, gravity: 300, scale0: 0.7, scale1: 0.7 });
    if (kit.once('drip', SF_FIZZLE - 0.045)) kit.spawn({ kind: 'drop', life: 420, x: SNAP_AT.x, y: -58, vy: 20, gravity: 520, scale0: 1.3, scale1: 1.3 });
    if (kit.once('fizzle', SF_FIZZLE)) {
      kit.shout('プスッ…', -6, -60, -6, 'paper', 1, 1_700);
      kit.spawn({ kind: 'smokePuff', life: 800, x: SNAP_AT.x, y: SNAP_AT.y - 4, vy: -12, scale0: 0.2, scale1: 0.55 });
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'drop', life: 500, x: SNAP_AT.x + side * 3, y: SNAP_AT.y - 4, vx: side * 34, vy: -40, gravity: 260, scale0: 0.6, scale1: 0.4 });
      }
    }
    if (q > 0.76 && q < 0.9 && kit.every(420)) kit.spawn({ kind: 'drop', life: 500, x: SNAP_AT.x - 6, y: SNAP_AT.y + 12 * droop, gravity: 160, scale0: 0.7, scale1: 0.7 });
    if (kit.once('sweat', 0.78)) kit.sweat();
    if (droop > 0.4 && kit.emotes.manga) kit.front('gloom', 0, -32, 0, 1, droop);

    return { mouth: q > 0.08 && q < 0.66 ? [0.05, 0.7] : droop > 0.3 ? [0.1, 0] : null, head: null };
  },
};

// ── the great fang of a sword ────────────────────────────────────────────────

/** The beats, in q of an 8 s move. */
const WS_WAKE = 0.17;
const WS_CLOSE = 0.37;
const WS_SWING = 0.425;
const WS_RELEASE = 0.44;
const WS_HIT = 0.51;
const WS_SHRINK = 0.75;
/** The crag it cuts down, far off along the ground. */
const CRAG_X = 166;
const CRAG_SCALE = 0.95;
/** Where each rent of light starts (where the blade bit the ground) and where it ends, on the crag. */
const RENT_X0 = [58, 62, 66, 70];
const RENT_Y0 = [15, 18, 21, 24];
const RENT_X1 = [140, 144, 147, 150];
const RENT_Y1 = [-20, -4, 10, 22];
const RENT_SCALE = 2.6;

/** Where the swing has got to: 0 held over its head, 1 driven down into the ground in front. */
const swingDown = (q: number): number => smoothstep(WS_SWING, WS_RELEASE, q);
/** How far a rent has torn on its way to the crag, 0..1: fast out of the blade, slowing as it arrives. */
const rentRun = (q: number, i: number): number => {
  const t = Math.min(1, Math.max(0, (q - WS_RELEASE - 0.005 * i) / (WS_HIT - WS_RELEASE - 0.012)));
  return 1 - (1 - t) * (1 - t);
};
/** The hands and the blade, from a shared scratch object rewritten every frame. */
const GRIP = { x: 0, y: 0, angle: 0 };
function gripAt(q: number, e: number): void {
  const raise = smoothstep(0.25, 0.32, q);
  const swing = swingDown(q);
  const after = smoothstep(0.56, 0.66, q);
  const shoulder = smoothstep(0.78, 0.84, q);
  // At its side, tip up; hauled up and back over its head; driven down into the ground; resting on its shoulder.
  let x = lerp(24, 10, raise);
  let y = lerp(9, -26, raise);
  let angle = lerp(-62, -118, raise);
  x = lerp(x, 28, swing);
  y = lerp(y, 10, swing);
  angle = lerp(angle, 18, swing);
  x = lerp(x, 25, after);
  y = lerp(y, 12, after);
  angle = lerp(angle, 10, after);
  x = lerp(x, 17, shoulder);
  y = lerp(y, -6, shoulder);
  angle = lerp(angle, -140, shoulder);
  // The old blade rattles in its grip before it wakes; the great one trembles with weight overhead.
  angle += 4 * Math.sin(e / 28) * bell(q, 0.05, 0.08, 0.15, WS_WAKE);
  angle += 2 * Math.sin(e / 36) * bell(q, 0.3, 0.33, 0.4, WS_SWING);
  GRIP.x = x;
  GRIP.y = y;
  GRIP.angle = angle;
}

/**
 * The sword that wakes. It holds a battered old blade at its side; the blade
 * throbs once, twice, and becomes a huge curved fang of a sword with a ruff
 * of fur at the hilt. It hauls it up over its head with both hands, the
 * camera pulling back to show a great crag far off along the ground and
 * golden seams of wind twisting in the air between. A close look at its
 * eyes; then one great swing down into the ground, and four rents of golden
 * light tear away along the ground, ripping it up, all the way to the crag,
 * which bursts apart. The weight of the blade drags it a step on; it shrinks
 * back to the old blade, which it rests on its shoulder: unimpressed.
 */
const awakenedFangBlade: SuperpowerDef = {
  title: 'Awakened Fang Blade',
  costume: { body: 'kimono' },
  ms: 8_000,
  pose(p, { q, e, k }) {
    const hold = bell(q, 0, 0.03, 0.05, 0.07);
    const throb = bell(q, 0.05, 0.07, WS_WAKE, 0.2);
    const marvel = bell(q, WS_WAKE, 0.19, 0.23, 0.26);
    const heave = bell(q, 0.24, 0.3, WS_SWING, WS_RELEASE);
    const close = bell(q, WS_CLOSE, WS_CLOSE + 0.005, 0.42, WS_SWING);
    const swing = bell(q, WS_SWING, WS_RELEASE, 0.48, 0.52);
    const drag = bell(q, 0.47, 0.53, 0.6, 0.68);
    const watch = bell(q, 0.47, 0.5, 0.62, 0.7);
    const smug = smoothstep(0.8, 0.86, q);
    // Ready, eyes on the old blade; then wide as it throbs in its hand.
    blend(p, fierce, hold * k);
    p.gazeX = lerp(p.gazeX, 0.6, hold * k);
    blend(p, wide, throb * k);
    p.gazeX = lerp(p.gazeX, 0.7, throb * k);
    p.gazeY = lerp(p.gazeY, -0.2, throb * k);
    p.x += 0.7 * Math.sin(e / 22) * bell(q, 0.06, 0.08, 0.15, WS_WAKE) * k;
    // The change: a glad, wide look up at the great blade.
    blend(p, happy, marvel * k);
    p.gazeY = lerp(p.gazeY, -0.6, marvel * k);
    p.stretch += 0.06 * marvel * k;
    // Hauled overhead: leaning back, stretched tall, trembling with the weight, eyes on the far crag.
    blend(p, fierce, heave * k);
    p.rot -= 9 * heave * k;
    p.stretch += 0.09 * heave * k;
    p.x -= 3 * heave * k;
    p.x += 0.6 * jitter(e, 7) * heave * k;
    p.gazeX = lerp(p.gazeX, 1, heave * k);
    p.gazeY = lerp(p.gazeY, -0.1, heave * k);
    // The close look: eyes narrowed to slits on the seam it will cut along.
    p.lid = lerp(p.lid, 0.45, close * k);
    // The swing: thrown forward and down, squashed by the blow.
    const down = swingDown(q);
    p.rot += 22 * down * swing * k;
    p.stretch -= 0.16 * down * swing * k;
    p.y += 3 * down * swing * k;
    p.x += 4 * down * swing * k;
    // The weight drags it on a step and it wobbles to a stop.
    const dragT = (q - 0.47) * 8;
    p.x += 9 * drag * k;
    p.rot += 8 * drag * k * (dragT > 0 ? springAt(dragT, 2.2, 3) : 1);
    p.gazeX = lerp(p.gazeX, 1, watch * k);
    p.gazeY = lerp(p.gazeY, 0.1, watch * k);
    // Unimpressed: blade on its shoulder, half-lidded, looking off the other way.
    blend(p, halfLid, smug * k);
    p.gazeX = lerp(p.gazeX, -0.6, smug * k);
    p.rot -= 5 * smug * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const fang = smoothstep(WS_WAKE, WS_WAKE + 0.008, q) * (1 - smoothstep(WS_SHRINK, WS_SHRINK + 0.01, q));
    const world = smoothstep(0.2, 0.26, q) * (1 - smoothstep(0.76, 0.84, q));
    const seams = bell(q, 0.28, 0.33, 0.42, WS_RELEASE);
    const light = bell(q, WS_RELEASE, WS_RELEASE + 0.004, 0.53, 0.64);
    const hit = q >= WS_HIT;

    // The shots: medium on the blade; pull back wide to show the crag; a close
    // look at its eyes; wide for the swing and the rents' run; medium for the end.
    // (The pull back runs on one curve with the pan; the cut in hides in a
    // flash of resolve, the cut back out in the white frame of the release.)
    if (q < WS_CLOSE) {
      const out = smoothstep(0.21, 0.34, q);
      kit.camera(push(q, 0.21, 0.34, 1.05, 0.44), lerp(12, 88, out));
    } else if (q < WS_RELEASE) kit.camera(1.2, 2, 0, -4);
    else if (q < 0.62) kit.camera(0.44, 88, 0, lerp(-3, 0, smoothstep(WS_HIT, 0.6, q)));
    else {
      const back = smoothstep(0.62, 0.76, q);
      kit.camera(push(q, 0.62, 0.76, 0.44, 0.95), lerp(88, 10, back));
    }
    if (kit.once('cutClose', WS_CLOSE)) {
      kit.cut();
      kit.shout('ギンッ', -40, -44, -8, 'paper', 1, 600);
    }
    if (kit.once('cutWide', WS_RELEASE)) kit.cut();
    kit.flash(0.8 * bell(q, WS_CLOSE, WS_CLOSE + 0.001, WS_CLOSE + 0.004, WS_CLOSE + 0.008));
    kit.shake(0.6 * bell(q, 0.3, 0.34, 0.42, WS_SWING));

    // Hands and blade.
    gripAt(q, e);
    const hx = GRIP.x;
    const hy = GRIP.y;
    const angle = GRIP.angle;
    kit.hand(hx, hy);
    const both = smoothstep(0.24, 0.27, q) * (1 - smoothstep(0.62, 0.68, q));
    if (both > 0.5) kit.hand(hx - 7, hy + 3);
    if (fang > 0.01) {
      // Over its head the blade is behind it; otherwise in front. It bursts to full size with an overshoot.
      const pop = popOut((q - WS_WAKE) / 0.03);
      const size = 1.2 * (q < WS_WAKE + 0.05 ? pop : 1);
      const behind = smoothstep(0.25, 0.32, q) > 0.5 && swingDown(q) < 0.25;
      if (behind) kit.back('fangBlade', hx, hy, angle, size, fang);
      else kit.front('fangBlade', hx, hy, angle, size, fang);
    } else kit.front('rustyBlade', hx, hy, angle, 1.05, 1);

    // The throb: once, twice, then the change in a burst of light.
    const tipX = hx + 18 * Math.cos(angle / DEG);
    const tipY = hy + 18 * Math.sin(angle / DEG);
    if (kit.once('throbA', 0.08)) {
      kit.spawn({ kind: 'shockRing', life: 380, x: tipX, y: tipY, scale0: 0.15, scale1: 0.8 });
      kit.shout('ドクンッ', -50, -40, -10, 'paper', 1.2, 900);
    }
    if (kit.once('throbB', 0.13)) {
      kit.spawn({ kind: 'shockRing', life: 380, x: tipX, y: tipY, scale0: 0.15, scale1: 1 });
      kit.shout('ドクンッ', -46, -20, -6, 'paper', 1, 700);
    }
    const burst = bell(q, WS_WAKE - 0.004, WS_WAKE, WS_WAKE + 0.01, WS_WAKE + 0.04);
    if (burst > 0.01) kit.back('haloGold', tipX + 14, tipY - 10, 0, 0.7 + 0.5 * burst, burst);
    kit.flash(0.6 * bell(q, WS_WAKE - 0.002, WS_WAKE, WS_WAKE + 0.004, WS_WAKE + 0.008));
    if (kit.once('wake', WS_WAKE)) {
      kit.jolt(3);
      kit.spawn({ kind: 'shockRing', life: 420, x: tipX + 14, y: tipY - 10, scale0: 0.3, scale1: 1.5 });
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'spark', life: 520, x: tipX + 14, y: tipY - 10, vx: 110 * Math.cos(i * 1.05), vy: 110 * Math.sin(i * 1.05), drag: 3, scale0: 1.2, scale1: 0.3, spin: 200 });
      }
    }
    if (kit.once('gleam', 0.22)) kit.spawn({ kind: 'glint', life: 600, x: hx + 30, y: hy - 30, scale0: 0.6, scale1: 1.6, spin: 120 });
    // Light gathering into the old blade before it changes.
    if (q > 0.05 && q < WS_WAKE && kit.every(110)) {
      const a = kit.random() * Math.PI * 2;
      kit.spawn({ kind: 'spark', life: 300, x: tipX + 26 * Math.cos(a), y: tipY + 26 * Math.sin(a), vx: -80 * Math.cos(a), vy: -80 * Math.sin(a), scale0: 0.8, scale1: 0.3 });
    }

    // Golden wind gathering round the raised blade; the seams in the wind ahead, twisting.
    const swirl = bell(q, 0.28, 0.32, 0.41, WS_SWING);
    if (swirl > 0.01) {
      const a = angle / DEG;
      kit.back('windSwirl', hx + 44 * Math.cos(a), hy + 44 * Math.sin(a), (e / 3) % 360, 1.4 + 0.1 * Math.sin(e / 90), swirl);
    }
    if (seams > 0.01) {
      for (let i = 0; i < 2; i++) {
        const drift = Math.sin(e / 300 + i * 2);
        kit.front('p04Seam', wx + 92 + 40 * i, wy - 14 + 22 * i + 4 * drift, 6 * drift, 1.3 + 0.2 * i, seams * (0.75 + 0.25 * Math.sin(e / 90 + i)), i === 0 ? 1 : -1);
      }
    }

    // The ground it stands on, running out to the crag.
    if (world > 0.01) kit.back('p04Ground', wx + 100, wy + 26, 0, 1, world);
    // The target, far off along the ground: whole, then a jagged glowing stump.
    if (world > 0.01) kit.front(hit ? 'p04Stump' : 'p04Crag', wx + CRAG_X, wy + 26, 0, CRAG_SCALE, world);

    // The swing's trail.
    const smear = bell(q, WS_SWING, WS_SWING + 0.006, WS_RELEASE + 0.006, WS_RELEASE + 0.016);
    if (smear > 0.01) kit.front('p04Smear', 8, -6, 0, 1, smear);

    // The furrows ripped in the ground behind the rents, glowing, then dark.
    const furrows = smoothstep(WS_RELEASE, WS_RELEASE + 0.01, q) * (1 - smoothstep(0.76, 0.84, q));
    if (furrows > 0.01) {
      const ember = 1 - smoothstep(0.58, 0.8, q);
      for (let i = 0; i < 3; i++) {
        const run = rentRun(q, i + 1);
        const x0 = 54 + 5 * i;
        const len = (CRAG_X - 34 - x0) * run;
        const y = 22 + 1.5 * i;
        kit.front('p04Furrow', wx + x0, wy + y, -1 + i, 1.4, furrows, len / 50);
        if (ember > 0.01) kit.front('p04Ember', wx + x0, wy + y, -1 + i, 1.3, furrows * ember * (0.8 + 0.2 * Math.sin(e / 50 + i)), len / 50);
      }
    }

    // The rents of light, tearing from the blade to the crag; their heads blaze as they go.
    if (light > 0.01) {
      const flicker = 0.85 + 0.15 * Math.sin(e / 30);
      for (let i = 0; i < 4; i++) {
        const run = rentRun(q, i);
        if (run <= 0) continue;
        const x0 = RENT_X0[i] as number;
        const y0 = RENT_Y0[i] as number;
        const dx = (RENT_X1[i] as number) - x0;
        const dy = (RENT_Y1[i] as number) - y0;
        const len = Math.hypot(dx, dy) * run;
        const rot = Math.atan2(dy, dx) * DEG;
        kit.front('p04Rent', wx + x0, wy + y0, rot, RENT_SCALE, light * flicker, len / (50 * RENT_SCALE));
        if (run < 1) kit.front('haloGold', wx + x0 + dx * run, wy + y0 + dy * run, 0, 0.24, light);
      }
      // A wash of golden light along the ground under them, and on the little thing itself.
      kit.back('haloGold', wx + 120, wy + 24, 0, 0.6, 0.6 * light, 3.4);
      kit.tint('fxWhite', 0.12 * light);
    }
    // Earth thrown up by the rents' heads, falling and lying where it lands.
    if (q > WS_RELEASE && q < WS_HIT && kit.every(80)) {
      const i = Math.floor(kit.random() * 4);
      const run = rentRun(q, i);
      const x = (RENT_X0[i] as number) + ((RENT_X1[i] as number) - (RENT_X0[i] as number)) * run - 24;
      kit.spawn({ kind: kit.flip() > 0 ? 'pebble' : 'rock', life: 2_600, x: wx + x, y: wy + 20, vx: 30 + 60 * kit.random(), vy: -120 - 110 * kit.random(), gravity: 520, floor: wy + 26, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.4 + kit.random(), scale1: 1.2 });
      if (kit.random() < 0.35) kit.spawn({ kind: 'smokePuff', life: 700, x: wx + x - 14, y: wy + 20, vx: 10, vy: -16, drag: 2, scale0: 0.5, scale1: 1.2 });
    }

    // The release: a white frame, the yell, the ground breaking under the blade.
    kit.flash(bell(q, WS_RELEASE, WS_RELEASE + 0.002, WS_RELEASE + 0.006, WS_RELEASE + 0.012));
    const whiteout = bell(q, WS_RELEASE, WS_RELEASE + 0.001, WS_RELEASE + 0.005, WS_RELEASE + 0.01);
    if (whiteout > 0.01) kit.front('veilWhite', wx + 98, wy - 14, 0, 1.1, whiteout);
    if (kit.once('release', WS_RELEASE)) {
      kit.jolt(5);
      kit.shout('うおらぁっ!', -60, -70, -10, 'fxGold', 2.4, 1_200);
      kit.spawn({ kind: 'shockRing', life: 420, x: 60, y: 22, scale0: 0.4, scale1: 1.8 });
    }

    // The crag bursts apart: a flash of light on it, the blow, slabs of it flung off, chips everywhere.
    const blast = bell(q, WS_HIT - 0.002, WS_HIT, WS_HIT + 0.006, WS_HIT + 0.03);
    if (blast > 0.01) kit.front('haloGold', wx + CRAG_X - 4, wy - 4, 0, 0.7 + 0.4 * blast, 0.85 * blast);
    if (kit.once('hit', WS_HIT)) {
      kit.jolt(9);
      kit.shout('ドゴォンッ', wx + CRAG_X - 50, wy - 96, 8, 'fxOrange', 2.6, 1_300);
      // Big angular slabs off the top, tumbling, landing and lying on the ground.
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        kit.spawn({
          kind: i % 2 === 0 ? 'p04ShardA' : 'p04ShardB',
          life: 2_600,
          x: wx + CRAG_X - 22 + 44 * t,
          y: wy - 6 - 20 * kit.random(),
          vx: -90 + 200 * t + 30 * (kit.random() - 0.5),
          vy: -170 - 150 * kit.random(),
          gravity: 560,
          floor: wy + 12,
          bounce: 0.35,
          spin: (260 + 260 * kit.random()) * kit.flip(),
          scale0: 1.1 + 0.5 * kit.random(),
          scale1: 1.1,
        });
      }
      // Chips and grit.
      for (let i = 0; i < 12; i++) {
        kit.spawn({
          kind: i % 3 === 0 ? 'rock' : 'pebble',
          life: 2_400,
          x: wx + CRAG_X - 20 + 40 * kit.random(),
          y: wy - 10 - 30 * kit.random(),
          vx: -120 + 260 * kit.random(),
          vy: -120 - 200 * kit.random(),
          gravity: 520,
          floor: wy + 26,
          bounce: 0.42,
          spin: 500 * kit.flip(),
          scale0: 1 + kit.random(),
          scale1: 0.9,
        });
      }
      // Dust rolling out low along the ground on either side, not a cloud over the break.
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'dust', life: 1_000, x: wx + CRAG_X + side * 30, y: wy + 20, vx: side * 70, vy: -8, drag: 1.8, scale0: 1.6, scale1: 3.4 });
      }
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'spark', life: 500, x: wx + CRAG_X - 4, y: wy - 8, vx: 160 * Math.cos(-0.3 - 0.5 * i), vy: 160 * Math.sin(-0.3 - 0.5 * i), drag: 3, scale0: 1.2, scale1: 0.3, spin: 200 });
      }
    }
    if (kit.once('heavy', 0.54)) kit.sweat();

    // Back to the old blade, in a puff; a scoff.
    if (kit.once('shrink', WS_SHRINK)) {
      kit.spawn({ kind: 'steamPuff', life: 600, x: hx + 22, y: hy + 2, vy: -10, scale0: 0.7, scale1: 1.6 });
      kit.shout('ポンッ', hx + 10, hy - 26, 8, 'paper', 0.9, 600);
    }
    if (kit.once('scoff', 0.85)) kit.shout('けっ', -44, -36, -8, 'paper', 1.1, 1_000);

    const yell = q > WS_SWING && q < 0.5;
    return { mouth: yell ? [0.9, 0.2] : q > 0.84 ? [0.05, 0] : null, head: null };
  },
};

// ── the word that floors it ──────────────────────────────────────────────────

/** The beats, in q of an 8 s move (0.0125 of q is 100 ms). */
const SC_WORD = 0.12;
const SC_FLARE = 0.135;
const SC_STILL = 0.205;
const SC_YANK = 0.22;
const SC_HIT = 0.228;
const SC_FREE = 0.24;
/** The word again, twice, each slam deeper: when it is said, and when it lands. */
const SC_WORDS = [0.42, 0.5];
const SC_HITS = [0.455, 0.535];
const SC_UP = 0.7;

/** Down on its face, from the first slam until it peels itself up. */
const floored = (q: number): number => (q < SC_YANK ? 0 : q < SC_HIT ? smoothstep(SC_YANK, SC_HIT, q) : 1 - smoothstep(SC_UP, 0.78, q));
/** A little lift off the ground as the word comes again, then slammed back deeper. */
const relift = (q: number, i: number): number => bell(q, (SC_WORDS[i] as number) + 0.012, (SC_HITS[i] as number) - 0.014, (SC_HITS[i] as number) - 0.008, SC_HITS[i] as number);
/** How much deeper each later slam has pressed it in. */
const deeper = (q: number): number => smoothstep((SC_HITS[0] as number) - 0.006, SC_HITS[0] as number, q) + smoothstep((SC_HITS[1] as number) - 0.006, SC_HITS[1] as number, q);

/**
 * The necklace and the word. Dog ears and a necklace of dark beads and pale
 * fangs; hands on its hips, it looks away, smug. Somewhere a word is said. The
 * beads flare violet-white; close on its face: eyes wide, ears up, a bead of
 * sweat, trembling, and then a dead-still instant of dread. Yanked straight
 * down onto its face: a held impact frame, a white flash, a jolt, a dent the
 * shape of its body, a ring of dust, rubble. Ears flat, beads still faintly
 * glowing, stars going round. The word again: slammed deeper. And again:
 * deeper still. A twitch of an ear. It peels itself up, ears still flat,
 * grumbling, and dusts itself off.
 */
const commandWordSlam: SuperpowerDef = {
  title: 'Command Word Slam',
  ms: 8_000,
  pose(p, { q, e, k }) {
    const smug = bell(q, 0.02, 0.06, SC_WORD, SC_WORD + 0.015);
    const dread = bell(q, SC_FLARE - 0.01, SC_FLARE, SC_YANK, SC_HIT);
    const shiver = q < SC_STILL ? smoothstep(SC_FLARE, SC_STILL, q) : 0;
    const yank = bell(q, SC_YANK, SC_YANK + 0.004, SC_HIT - 0.002, SC_HIT);
    const flat = floored(q);
    const press = deeper(q);
    const lift = relift(q, 0) + relift(q, 1);
    const twitch = bell(q, 0.6, 0.603, 0.612, 0.618) + bell(q, 0.645, 0.648, 0.656, 0.662);
    const grump = bell(q, 0.72, 0.78, 0.92, 0.97);
    // Hands on hips, looking away, pleased with itself.
    blend(p, halfLid, smug * k);
    p.gazeX = lerp(p.gazeX, -0.7, smug * k);
    p.rot -= 6 * smug * k;
    p.stretch += 0.04 * smug * k;
    p.y -= 1.2 * Math.abs(Math.sin(e / 260)) * smug * k;
    // Dread: eyes wide, stock still but for a shiver that grows, then stops dead.
    blend(p, wide, dread * k);
    p.gazeX = lerp(p.gazeX, 0, dread * k);
    p.gazeY = lerp(p.gazeY, 0.15, dread * k);
    p.y -= 1.6 * dread * k;
    p.x += 0.9 * jitter(e * 1.4, 2) * shiver * k;
    // Yanked straight down: stretched long for a frame or two as it goes.
    p.stretch += 0.22 * yank * k;
    // Flat on its face, a little deeper with each slam; lifted a hair as the word comes again.
    blend(p, squeeze, flat * k);
    p.y += (16 + 2.2 * press - 5 * lift) * flat * k;
    p.stretch -= (0.34 + 0.04 * press - 0.12 * lift) * flat * k;
    p.gazeY = lerp(p.gazeY, 0.8, flat * k);
    p.rot += 5 * Math.sin(e / 14) * twitch * k;
    // Up again, grumbling, sore.
    blend(p, fierce, grump * k);
    blend(p, halfLid, grump * k);
    p.gazeX = lerp(p.gazeX, -0.5, grump * k);
    p.gazeY = lerp(p.gazeY, 0.25, grump * k);
    p.blush += 0.4 * grump * k;
    p.y += 1.5 * grump * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const dent = smoothstep(SC_HIT, SC_HIT + 0.002, q) * (1 - smoothstep(0.86, 0.93, q));
    const dust = bell(q, 0.8, 0.82, 0.9, 0.93);

    // The shots: medium for the smug pose; push in on its face for the dread;
    // cut wider for the slam so the dent and the dust ring read; close on the
    // heap; wider again for the two more slams; close on the twitching; medium
    // as it peels itself up.
    // (One slow push in for the dread; the cut wide hides in the held white
    // impact frame; slow pushes after that.)
    if (q < SC_HIT) kit.camera(push(q, SC_FLARE - 0.01, SC_STILL, 1.05, 1.45));
    else if (q < 0.56) kit.camera(0.72);
    else if (q < 0.7) kit.camera(push(q, 0.56, 0.63, 0.72, 1.15), 4 * smoothstep(0.56, 0.63, q), 0, -3 * smoothstep(0.56, 0.63, q));
    else {
      const up = smoothstep(0.7, 0.78, q);
      kit.camera(push(q, 0.7, 0.78, 1.15, 1), lerp(4, 0, up), 0, -3 * (1 - up));
    }
    if (kit.once('cutWide', SC_HIT)) kit.cut();

    // Hands: on its hips; flung up in fright; splayed flat; pushing up; dusting off.
    const hitStill = q >= SC_HIT && q < SC_FREE;
    if (q < SC_WORD + 0.015) {
      kit.hand(-27, 9);
      kit.hand(27, 9);
    } else if (q < SC_YANK) {
      const up = smoothstep(SC_WORD + 0.015, SC_FLARE + 0.01, q);
      const tremble = q < SC_STILL ? 0.8 * jitter(e * 1.4, 6) : 0;
      kit.hand(lerp(-27, -31, up) + tremble, lerp(9, -4, up));
      kit.hand(lerp(27, 31, up) + tremble, lerp(9, -4, up));
    } else if (q < SC_UP) {
      kit.hand(-38, 23);
      kit.hand(38, 23);
    } else if (q < 0.8) {
      kit.hand(-24, 22);
      kit.hand(24, 22);
    } else if (dust > 0.01) {
      kit.hand(-14 + 4 * Math.sin(e / 50), 18);
      kit.hand(14 - 4 * Math.sin(e / 50), 18);
    }

    // The word, said somewhere off to the side.
    if (kit.once('word', SC_WORD)) kit.shout('おすわりっ!', -40, -46, -8, 'fxPink', 1.4, 1_000);
    if (kit.once('hmph', 0.05)) kit.spawn({ kind: 'steamPuff', life: 600, x: -16, y: 10, vx: -20, vy: -4, scale0: 0.25, scale1: 0.6 });
    if (kit.once('sweat', SC_FLARE + 0.02)) kit.sweat();
    if (kit.once('gasp', SC_FLARE + 0.005)) kit.spawn({ kind: 'bang', life: 700, x: 20, y: -36, scale0: 1.2, scale1: 1.4 });

    // The beads: flaring at the word, held bright through the dread, then a
    // faint glow that never quite goes out, flaring again at each repeat.
    const flare = bell(q, SC_FLARE - 0.004, SC_FLARE + 0.006, SC_HIT, SC_FREE + 0.02);
    const again = Math.max(bell(q, SC_WORDS[0] as number, (SC_WORDS[0] as number) + 0.006, SC_HITS[0] as number, (SC_HITS[0] as number) + 0.02), bell(q, SC_WORDS[1] as number, (SC_WORDS[1] as number) + 0.006, SC_HITS[1] as number, (SC_HITS[1] as number) + 0.02));
    const ember = 0.35 * smoothstep(SC_FREE, 0.3, q) * (1 - smoothstep(0.86, 0.94, q)) * (0.8 + 0.2 * Math.sin(e / 160));
    const glow = Math.max(flare, 0.8 * again, ember);
    if (glow > 0.01) {
      const pulse = q < SC_STILL ? 0.04 * Math.sin(e / 25) : 0;
      kit.front('beadGlow', 0, 0, 0, 1 + pulse, glow);
    }

    // The slam: a held impact frame, then the jolt, the dent, the ring of dust, the rubble.
    const white = bell(q, SC_HIT, SC_HIT + 0.001, SC_FREE - 0.004, SC_FREE + 0.004);
    kit.flash(white);
    if (white > 0.01) kit.front('veilWhite', 0, 18, 0, 0.55, 0.9 * white);
    if (dent > 0.01) kit.back('p04BodyDent', 0, 26, 0, 1.25 + 0.12 * deeper(q), dent);
    if (kit.once('slam', SC_FREE)) {
      kit.jolt(7);
      kit.shout('ドスンッ', -60, -40, -10, 'paper', 2.1, 1_000);
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const step = Math.floor(i / 2);
        kit.spawn({ kind: 'dust', life: 900, x: side * (22 + 8 * step), y: 22, vx: side * (50 + 30 * step), vy: -6 - 6 * step, drag: 2.2, scale0: 2, scale1: 4.6 });
      }
      for (let i = 0; i < 7; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'pebble', life: 2_600, x: side * (18 + 14 * kit.random()), y: 22, vx: side * (40 + 100 * kit.random()), vy: -110 - 110 * kit.random(), gravity: 520, floor: 26, bounce: 0.4, spin: side * 400, scale0: 1 + 0.7 * kit.random(), scale1: 0.9 });
      }
    }
    // The word again, and again: smaller each time, each slam deeper.
    for (let i = 0; i < 2; i++) {
      const word = SC_WORDS[i] as number;
      const hit = SC_HITS[i] as number;
      if (kit.once(`word${i}`, word)) kit.shout(i === 0 ? 'おすわり!' : 'おすわり…', i === 0 ? 30 : -54, i === 0 ? -40 : -30, i === 0 ? 8 : -6, 'fxPink', 1.15 - 0.15 * i, 800);
      if (kit.once(`slam${i}`, hit)) {
        kit.jolt(4 + i);
        kit.flash(0.6);
        kit.shout(i === 0 ? 'ドスッ' : 'ズシンッ', i === 0 ? 34 : -56, -22, 8, 'paper', 1.5 + 0.2 * i, 700);
        for (let side = -1; side <= 1; side += 2) {
          kit.spawn({ kind: 'dust', life: 700, x: side * 30, y: 22, vx: side * 60, vy: -6, drag: 2.2, scale0: 1.2, scale1: 2.8 });
          kit.spawn({ kind: 'pebble', life: 2_000, x: side * 26, y: 22, vx: side * (50 + 40 * kit.random()), vy: -90 - 60 * kit.random(), gravity: 520, floor: 26, bounce: 0.4, spin: side * 300, scale0: 1, scale1: 0.9 });
        }
      }
    }

    // Stars going round while it lies there: outlined, so they show on a yellow body too.
    const stars = bell(q, 0.26, 0.29, 0.66, 0.7);
    if (stars > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 260 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 22 * Math.cos(a), -6 + 5 * Math.sin(a), e / 5, 1.2, stars * (Math.sin(a) > -0.3 ? 1 : 0.5));
      }
    }
    // An ear twitches, twice.
    const twitch = Math.max(bell(q, 0.6, 0.603, 0.62, 0.63), bell(q, 0.645, 0.648, 0.665, 0.675));
    if (twitch > 0.01) kit.front('twitchMarks', 30, -6, 0, 1.2, twitch);
    // Grumbling as it gets up.
    if (kit.once('grumble', 0.76)) kit.shout('ぶつぶつ', 28, -40, 6, 'paper', 0.95, 1_400);
    if (kit.once('grumble2', 0.85)) kit.shout('ぶつぶつ', -50, -30, -6, 'paper', 0.85, 1_200);
    if (q > 0.74 && q < 0.93 && kit.emotes.manga) kit.front('anger', 20, -28, 0, 1 + 0.12 * Math.sin(e / 70), bell(q, 0.74, 0.77, 0.89, 0.93));
    if (dust > 0.3 && kit.every(160)) kit.spawn({ kind: 'dust', life: 500, x: 18 * kit.flip(), y: 16, vy: 10, scale0: 0.9, scale1: 1.6 });

    // The ears go flat as it is yanked down (the swap of headwear hides in the yank and the white frame) and stay flat.
    const head = q >= 0.97 ? null : q >= SC_YANK - 0.006 ? 'p04NecklaceFlat' : 'beadNecklace';
    const mouth: [number, number] | null = hitStill ? null : q > 0.74 && q < 0.93 ? [0.1, 0] : q > SC_FLARE && q < SC_YANK ? [0.3, 0] : null;
    return { mouth, head };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { giantOverTheWall, grapplingGearSwing, clapGroundSpikes, fingerSnapFireBlast, awakenedFangBlade, commandWordSlam };
