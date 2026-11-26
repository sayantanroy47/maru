/**
 * Superpower pack 22: seven sports moves. Each entry is a `SuperpowerDef`
 * (see ../superpower-kit.ts); pack-00.ts is the worked example. Names are
 * generic: no show, character or technique names anywhere in this file.
 *
 * A dunk with a long freeze at the top, a dipping shot kicked off a leg wound
 * right back, a quick spiked from far above the blockers, a dribble through
 * three defenders with one eye trailing light, a figure-of-eight weave
 * throwing hooks at a heavy bag, a serve that kicks up off the court, and a
 * spin on ice.
 *
 * Every beat is written in milliseconds and turned into a fraction of the
 * move, so the fast things (a flash, a strike, a snap) keep their real speed.
 * Things that stay put in the world while the body moves subtract
 * `kit.body.x` / `kit.body.y` from their positions.
 */
import { asleep, blend, fierce, halfLid, happy, round, squeeze, wide } from '../expressions';
import type { Targets } from '../expressions';
import { bell } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { arcAt, springAt, tossAt, type Flight, type Toss } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const TAU = Math.PI * 2;
const DEG = 180 / Math.PI;
/** Where the ledge it stands on is, in body units. */
const GROUND = 26;

/** 0..1 straight across `a..b`. */
const lin = (a: number, b: number, x: number): number => clamp((x - a) / (b - a), 0, 1);
/** A point on a quadratic curve from `a` to `b` pulled toward `c`. */
const quad = (a: number, c: number, b: number, u: number): number => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * c + u * u * b;

/** Centre of the eyes this frame, for anything worn on its head. */
const MID = { x: 0, y: 0 };
function eyesMid(kit: SuperKit): { x: number; y: number } {
  const [left, right] = kit.body.eyes;
  MID.x = (left.x + right.x) / 2;
  MID.y = (left.y + right.y) / 2;
  return MID;
}

/** A soft shadow on the ground under it while it is in the air. */
function groundShadow(kit: SuperKit, on: number): void {
  if (on < 0.01) return;
  const up = clamp(-kit.body.y / 40, 0, 1);
  kit.back('p22Shadow', 0, GROUND - kit.body.y, 0, 1 - 0.4 * up, on * (1 - 0.5 * up));
}

// ─────────────────────────────────────────────────────────────────────────────
// The dunk, held at the top of the jump.
// ─────────────────────────────────────────────────────────────────────────────

const DUNK_MS = 8_400;
/** The rim, in the world: a little right of home and high up, the floor 92 below it. */
const RIM_X = 24;
const RIM_Y = GROUND - 92;
/** Out at the arc, where the run-up starts. */
const ARC_X = -150;
const TAKEOFF_X = -24;
const PEAK_X = 2;
const PEAK_Y = -120;
const RUN_AT = 2_400;
const GATHER_AT = 3_300;
const JUMP_AT = 3_420;
const FREEZE_AT = 3_800;
const SLAM_AT = 5_000;
const DUNK_HIT = 5_120;
/** The hit-stop: everything holds still this long at the instant of the slam. */
const STOP_MS = 90;
const HANG_Y = RIM_Y + 31;
const LETGO_AT = 6_450;
const DROP_G = 900;
const DROP_MS = 1_000 * Math.sqrt((2 * -HANG_Y) / DROP_G);
const LANDED_AT = LETGO_AT + DROP_MS;
const DROOP_AT = 7_050;
const HOME_FROM = 7_600;
const HOME_TO = 8_150;
/** The ball held cocked back behind its head at the top, relative to the body. */
const COCK_X = -19;
const COCK_Y = -38;

/** Time with the hit-stop taken out: the world stands still for STOP_MS at the slam. */
const dunkT = (e: number): number => (e < DUNK_HIT ? e : e < DUNK_HIT + STOP_MS ? DUNK_HIT : e - STOP_MS);

/** How far through its dribbling it is, in radians: steady, then faster on the run. */
function dribblePhase(t: number): number {
  const extra = 1 / 118 - 1 / 200;
  const ramp = Math.min(Math.max(t - RUN_AT, 0), 600);
  return t / 200 + (extra * ramp * ramp) / 1_200 + extra * Math.max(0, t - RUN_AT - 600);
}

/** How far the rim has swung on the pole after the slam, from its own vibration. */
const swingOf = (s: number): number => -11 * springAt(s, 0.9, 1.2);

/** Where its body is in the world. */
const DUNK_AT = { x: 0, y: 0 };
function dunkPlace(t: number): typeof DUNK_AT {
  let x = 0;
  let y = 0;
  if (t < RUN_AT) {
    // Dribbling back out to the arc, then low and still, eyes on the hoop.
    const back = smoothstep(300, 1_900, t);
    x = lerp(0, ARC_X, back);
    y = -1.6 * Math.abs(Math.sin(t / 130)) * (back > 0 && back < 1 ? 1 : 0) + 3 * bell(t, 1_850, 2_050, RUN_AT - 80, RUN_AT);
  } else if (t < GATHER_AT) {
    // The run-up, faster and faster.
    const u = (t - RUN_AT) / (GATHER_AT - RUN_AT);
    x = ARC_X + (TAKEOFF_X - 10 - ARC_X) * Math.pow(u, 1.5);
    y = -3.2 * Math.abs(Math.sin(u * Math.PI * 5));
  } else if (t < JUMP_AT) {
    // The gather: a long last step and a deep crouch.
    const u = (t - GATHER_AT) / (JUMP_AT - GATHER_AT);
    x = lerp(TAKEOFF_X - 10, TAKEOFF_X, u);
    y = 7 * Math.sin(u * Math.PI * 0.9);
  } else if (t < FREEZE_AT) {
    // The leap: fast off the floor, slowing into the top.
    const u = (t - JUMP_AT) / (FREEZE_AT - JUMP_AT);
    const up = 1 - Math.pow(1 - u, 2.4);
    x = lerp(TAKEOFF_X, PEAK_X, 1 - (1 - u) * (1 - u));
    y = PEAK_Y * up;
  } else if (t < SLAM_AT) {
    // The freeze: hardly moving at all, still rising a hair.
    const u = (t - FREEZE_AT) / (SLAM_AT - FREEZE_AT);
    x = PEAK_X + 1.5 * u;
    y = PEAK_Y - 3 * u;
  } else if (t < DUNK_HIT) {
    // The slam: over and down onto the rim.
    const u = (t - SLAM_AT) / (DUNK_HIT - SLAM_AT);
    x = lerp(PEAK_X + 1.5, RIM_X - 9, u);
    y = lerp(PEAK_Y - 3, RIM_Y - 18, u * u);
  } else if (t < LETGO_AT) {
    // Swung down under the rim, swinging on it.
    const s = (t - DUNK_HIT) / 1_000;
    const into = smoothstep(DUNK_HIT, DUNK_HIT + 160, t);
    const swing = swingOf(s);
    x = lerp(RIM_X - 9, RIM_X + swing, into);
    y = lerp(RIM_Y - 18, HANG_Y - 0.04 * swing * swing, into);
  } else if (t < LANDED_AT) {
    // Let go: it drops.
    const s = (t - LETGO_AT) / 1_000;
    x = RIM_X + swingOf((LETGO_AT - DUNK_HIT) / 1_000);
    y = HANG_Y + 0.5 * DROP_G * s * s;
  } else {
    // Down; then two little hops home.
    const u = smoothstep(HOME_FROM, HOME_TO, t);
    x = lerp(RIM_X + swingOf((LETGO_AT - DUNK_HIT) / 1_000), 0, u);
    y = -7 * Math.abs(Math.sin(u * Math.PI * 2));
  }
  DUNK_AT.x = x;
  DUNK_AT.y = y;
  return DUNK_AT;
}

/** The rim's tilt in degrees: bent by the slam, wobbling, sagging at the end. */
function rimBend(t: number): number {
  if (t < DUNK_HIT) return 0;
  const s = (t - DUNK_HIT) / 1_000;
  const bent = 12 * smoothstep(DUNK_HIT, DUNK_HIT + 120, t) + 4 * Math.sin(s * 22) * Math.exp(-s * 3);
  const relief = t > LETGO_AT ? -4 * smoothstep(LETGO_AT, LETGO_AT + 150, t) + 3 * springAt((t - LETGO_AT) / 1_000, 5, 6) * smoothstep(LETGO_AT, LETGO_AT + 30, t) : 0;
  const droop = 16 * smoothstep(DROOP_AT, DROOP_AT + 260, t) - 3 * springAt((t - DROOP_AT - 260) / 1_000, 4, 5) * smoothstep(DROOP_AT + 200, DROOP_AT + 260, t);
  return bent + relief + droop;
}

const DUNK_FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const DUNK_BALL_TOSS: Toss = { x: RIM_X, y: RIM_Y + 18, vx: -46, vy: 170, gravity: 900, floor: GROUND - 7, bounce: 0.62, grip: 0.85, spin: -340 };
/** The ball after it has gone through: falling out of the net, bouncing, rolling away. */
const dunkBallAfter = (t: number): Flight => tossAt((t - DUNK_HIT - 80) / 1_000, DUNK_BALL_TOSS, DUNK_FLIGHT);

/**
 * The dunk. It dribbles back out to the arc, eyes on the far hoop; a beat,
 * low and still; then the run-up, faster and faster, a long last step and it
 * leaps, far higher than the rim. At the top everything freezes: the ball
 * palmed in one hand and cocked back behind its head, the other hand reaching
 * for the rim, speed lines and silence, held. Then the slam: down through the
 * rim in a smear, an impact frame, a dead stop, a jolt. It hangs from the
 * bent rim, swinging, grinning, while the ball bounces away and the board
 * creaks. It drops, looks up: the rim sags a little further. It hops home.
 */
const rimRattlingDunk: SuperpowerDef = {
  title: 'Rim-Rattling Dunk',
  costume: { body: 'jersey' },
  ms: DUNK_MS,
  pose(p, { e, k }) {
    const t = dunkT(e);
    const at = dunkPlace(t);
    p.x += at.x * k;
    p.y += at.y * k;
    const run = bell(t, RUN_AT, RUN_AT + 150, GATHER_AT, JUMP_AT);
    const rise = bell(t, JUMP_AT, JUMP_AT + 40, FREEZE_AT - 80, FREEZE_AT);
    const freeze = bell(t, FREEZE_AT - 80, FREEZE_AT, SLAM_AT - 30, SLAM_AT);
    const slam = bell(t, SLAM_AT - 30, SLAM_AT, DUNK_HIT + 60, DUNK_HIT + 220);
    const hang = bell(t, DUNK_HIT + 120, DUNK_HIT + 300, LETGO_AT, LETGO_AT + 60);
    const crouch = bell(t, GATHER_AT, GATHER_AT + 70, JUMP_AT - 20, JUMP_AT + 30);
    const land = bell(t, LANDED_AT - 10, LANDED_AT + 20, LANDED_AT + 90, LANDED_AT + 260);
    const look = bell(t, LANDED_AT + 250, LANDED_AT + 420, HOME_FROM - 50, HOME_FROM + 150);
    // Eyes on the hoop the whole way in: fierce, grinning.
    const coming = Math.max(bell(t, 200, 600, JUMP_AT, JUMP_AT + 40), rise, freeze);
    blend(p, fierce, coming * k);
    const dx = RIM_X - at.x;
    const dy = RIM_Y - at.y;
    const len = Math.hypot(dx, dy) || 1;
    p.gazeX = lerp(p.gazeX, (dx / len) * 0.95, coming * k);
    p.gazeY = lerp(p.gazeY, (dy / len) * 0.8, coming * k);
    // The run: leaning into it. The crouch: squashed. The leap: stretched tall.
    p.rot += 9 * run * k;
    p.stretch += (0.16 * rise - 0.24 * crouch) * k;
    // The freeze: arched back with the ball cocked, glaring down at the rim.
    p.rot -= 12 * freeze * k;
    p.pear -= 0.12 * freeze * k;
    p.stretch += 0.04 * freeze * k;
    // The slam: whipped forward and down, stretched along it, eyes screwed shut.
    blend(p, squeeze, slam * k);
    p.rot += 22 * slam * k;
    p.stretch += 0.14 * bell(t, SLAM_AT, SLAM_AT + 40, DUNK_HIT, DUNK_HIT + 60) * k;
    // Hanging: weight low, tilting with the swing, grinning.
    const s = (t - DUNK_HIT) / 1_000;
    blend(p, happy, hang * k);
    p.pear += 0.16 * hang * k;
    p.stretch += 0.06 * hang * k;
    p.rot -= 1.6 * swingOf(s) * hang * k;
    // Each creak: a start, a look up at the board.
    const creak = Math.max(bell(t, 5_700, 5_740, 5_900, 6_000), bell(t, 6_120, 6_160, 6_330, 6_420));
    blend(p, wide, creak * k);
    p.gazeX = lerp(p.gazeX, 0.1, Math.max(creak, hang * 0.5) * k);
    p.gazeY = lerp(p.gazeY, -1, creak * k);
    // Landed: squashed flat for a moment.
    p.stretch -= 0.24 * land * k;
    // Looking up at the rim it has bent, sheepish.
    blend(p, round, look * k);
    p.gazeX = lerp(p.gazeX, 0.35, look * k);
    p.gazeY = lerp(p.gazeY, -1, look * k);
    p.rot += 5 * look * k;
    p.blush = Math.max(p.blush * (1 - coming), 0.55 * look * k);
  },
  stage(kit) {
    const { e } = kit;
    const t = dunkT(e);
    const bx = kit.body.x;
    const by = kit.body.y;
    const groundY = GROUND - by;
    const world = smoothstep(0, 350, e) * (1 - smoothstep(DUNK_MS - 700, DUNK_MS - 260, e));
    const freeze = bell(t, FREEZE_AT - 40, FREEZE_AT, SLAM_AT - 10, SLAM_AT);
    const stopped = e >= DUNK_HIT && e < DUNK_HIT + STOP_MS;

    // ── The camera: wide on the court, out further with the leap so the whole jump fits, a slow push on the freeze.
    const opening = smoothstep(0, 800, e);
    if (t < JUMP_AT) {
      const follow = smoothstep(300, 1_900, t) * (1 - smoothstep(RUN_AT, JUMP_AT, t));
      kit.camera(lerp(1, lerp(0.56, 0.6, smoothstep(RUN_AT, JUMP_AT, t)), opening), lerp(lerp(-30, -64, follow), -30, smoothstep(RUN_AT + 400, JUMP_AT, t)));
    } else if (t < FREEZE_AT) {
      const u = smoothstep(JUMP_AT, FREEZE_AT, t);
      kit.camera(lerp(0.6, 0.66, u), lerp(-30, 0, u), 0, -3 * u);
    } else if (t < SLAM_AT) {
      // Held on the whole leap: high enough that the cocked ball clears the top.
      kit.camera(lerp(0.66, 0.72, smoothstep(FREEZE_AT, SLAM_AT, t)), 4, 0, -4);
    } else if (t < LETGO_AT) {
      const kick = t < DUNK_HIT ? 0 : Math.exp(-(t - DUNK_HIT) / 260);
      kit.camera(lerp(0.74, 0.78, smoothstep(DUNK_HIT, LETGO_AT, t)), 14, 0, 6 * kick);
    } else {
      const home = smoothstep(HOME_FROM, HOME_TO + 150, t);
      kit.camera(lerp(0.8, 1, home), lerp(16, 0, home));
    }

    // ── The court, the board and the rim, staying put in the world.
    const sinceHit = t - DUNK_HIT;
    const quake = (sinceHit > 0 ? Math.exp(-sinceHit / 420) : 0) + 0.45 * bell(t, 5_700, 5_720, 5_820, 5_920) + 0.45 * bell(t, 6_120, 6_140, 6_260, 6_360) + 0.35 * bell(t, DROOP_AT, DROOP_AT + 20, DROOP_AT + 200, DROOP_AT + 320);
    const ox = 1.8 * Math.sin(e / 21) * quake * (stopped ? 0 : 1);
    const bend = rimBend(t);
    if (world > 0.01) {
      kit.back('p22Court', -bx, groundY, 0, 1, world);
      kit.back('p22Board', RIM_X + ox - bx, RIM_Y - by, 0.5 * ox, 1, world);
      // The net stretches as the ball goes through it.
      const through = bell(t, DUNK_HIT - 10, DUNK_HIT + 40, DUNK_HIT + 80, DUNK_HIT + 220);
      kit.back('p22Hoop', RIM_X + ox - bx, RIM_Y - by, bend, 1 + 0.2 * through, world, 1 - 0.16 * through);
    }
    groundShadow(kit, world);

    // ── The freeze: the world drops away, speed lines, silence.
    if (freeze > 0.01) {
      kit.back('veilDark', 0, 0, 0, 0.8, 0.7 * freeze);
      kit.back('p22Rush', 0, -6, 0, 2.3 + 0.04 * Math.sin(e / 50), freeze, Math.floor(e / 90) % 2 === 0 ? 1 : -1);
      kit.tint('fxWhite', 0.1 * freeze);
    }

    // ── The ball.
    const phase = dribblePhase(t);
    const h = Math.abs(Math.sin(phase));
    const dribbling = t < GATHER_AT;
    const relFloor = groundY - 7;
    let ballX = 21 + 3 * smoothstep(RUN_AT, RUN_AT + 300, t);
    let ballY = lerp(relFloor, 1, h);
    let ballRot = -phase * 40;
    let squash = dribbling && h < 0.14 ? 1 - h / 0.14 : 0;
    const gather = smoothstep(GATHER_AT, JUMP_AT, t);
    ballX = lerp(ballX, 7, gather);
    ballY = lerp(ballY, -4, gather);
    const cock = smoothstep(JUMP_AT + 40, FREEZE_AT - 60, t);
    ballX = lerp(ballX, COCK_X, cock);
    ballY = lerp(ballY, COCK_Y, cock);
    if (cock > 0) ballRot = lerp(ballRot, -30, cock);
    ballX += 0.35 * Math.sin(e / 33) * freeze;
    let ballWX = ballX + bx;
    let ballWY = ballY + by;
    let ballOn = smoothstep(0, 300, e);
    let ballInWorld = false;
    if (t >= SLAM_AT) {
      ballInWorld = true;
      squash = 0;
      if (t < DUNK_HIT) {
        // Over the top and down through the rim.
        const u = Math.pow((t - SLAM_AT) / (DUNK_HIT - SLAM_AT), 1.4);
        const fromX = PEAK_X + 1.5 + COCK_X;
        const fromY = PEAK_Y - 3 + COCK_Y;
        ballWX = quad(fromX, RIM_X - 4, RIM_X, u);
        ballWY = quad(fromY, fromY - 26, RIM_Y - 6, u);
        ballRot = -30 + 200 * u;
      } else if (t < DUNK_HIT + 80) {
        ballWX = RIM_X;
        ballWY = lerp(RIM_Y - 6, RIM_Y + 18, (t - DUNK_HIT) / 80);
        ballRot = 170;
      } else {
        const f = dunkBallAfter(t);
        ballWX = f.x;
        ballWY = f.y;
        ballRot = 170 + f.rot;
        ballOn *= 1 - smoothstep(7_700, 8_150, t);
        // A thud and a puff of dust at each bounce.
        if (f.bounces >= 1 && kit.once('ballFloor1', 0)) {
          kit.spawn({ kind: 'dust', life: 600, x: f.x - bx, y: groundY - 2, vx: -20, vy: -10, drag: 3, scale0: 1.8, scale1: 3.4 });
          kit.spawn({ kind: 'dust', life: 600, x: f.x - bx, y: groundY - 2, vx: 20, vy: -10, drag: 3, scale0: 1.8, scale1: 3.4 });
          kit.shout('ダムッ', f.x - bx - 14, groundY - 26, -6, 'paper', 0.9, 600);
        }
        if (f.bounces >= 2 && kit.once('ballFloor2', 0)) kit.spawn({ kind: 'dust', life: 500, x: f.x - bx, y: groundY - 2, vx: -12, drag: 3, scale0: 1.2, scale1: 2.4 });
      }
    }
    // The smear behind the ball as it is slammed.
    const smear = bell(t, SLAM_AT, SLAM_AT + 20, DUNK_HIT, DUNK_HIT + 10) + (stopped ? 1 : 0);
    if (smear > 0.01) {
      const fromX = PEAK_X + 1.5 + COCK_X;
      const fromY = PEAK_Y - 3 + COCK_Y - 14;
      const heading = Math.atan2(ballWY - fromY, ballWX - fromX) * DEG;
      kit.front('p22Smear', ballWX - bx, ballWY - by, heading, 1.1, Math.min(1, smear), Math.min(1.3, Math.hypot(ballWX - fromX, ballWY - fromY) / 60));
    }
    if (ballOn > 0.01) {
      const bxr = ballInWorld ? ballWX - bx : ballX;
      const byr = ballInWorld ? ballWY - by : ballY;
      kit.front('p22Bball', bxr, byr + 1.2 * squash, ballRot, 1.1 * (1 - 0.14 * squash), ballOn, 1 + 0.3 * squash);
    }
    // The near side of the rim, over the ball as it goes through.
    if (t > DUNK_HIT - 30 && t < DUNK_HIT + 160 && world > 0.01) kit.front('p22RimFront', RIM_X + ox - bx, RIM_Y - by, bend, 1, world);

    // ── Afterimages as it comes down on the rim.
    const ghosts = bell(t, SLAM_AT, SLAM_AT + 30, DUNK_HIT + 20, DUNK_HIT + 120);
    if (ghosts > 0.01) {
      for (let i = 1; i <= 2; i++) {
        const then = dunkPlace(Math.max(SLAM_AT - 60, t - 34 * i));
        const ghostX = then.x;
        const ghostY = then.y;
        kit.back('buddy', ghostX - bx, ghostY - by, 12, 1, (0.34 / i) * ghosts);
      }
    }

    // ── Hands.
    const rimRad = bend / DEG;
    const gripL = { x: RIM_X + ox - 7 * Math.cos(rimRad), y: RIM_Y - 1 - 7 * Math.sin(rimRad) };
    const gripR = { x: RIM_X + ox + 7 * Math.cos(rimRad), y: RIM_Y - 1 + 7 * Math.sin(rimRad) };
    // Dribbling hand pushing the ball down; the other out on guard, pumping on the run.
    const runArms = bell(t, RUN_AT, RUN_AT + 200, GATHER_AT, GATHER_AT + 60);
    let rx = 21 + 3 * smoothstep(RUN_AT, RUN_AT + 300, t);
    let ry = clamp(ballY - 8.5, -6, 8);
    let lx = -21 + 3 * Math.sin(phase) * runArms;
    let ly = 4 + 5 * Math.cos(phase) * runArms;
    // The gather: both on the ball.
    rx = lerp(rx, 14, gather);
    ry = lerp(ry, -4, gather);
    lx = lerp(lx, 0, gather);
    ly = lerp(ly, -4, gather);
    // Up: one hand under the cocked ball, the other reaching for the rim.
    rx = lerp(rx, ballX + 3, cock);
    ry = lerp(ry, ballY + 7, cock);
    lx = lerp(lx, 24, cock);
    ly = lerp(ly, -16, cock);
    lx += 0.6 * Math.sin(e / 29) * freeze;
    // The slam: palm over the ball; then both hands on the rim.
    if (t >= SLAM_AT && t < DUNK_HIT + 40) {
      rx = ballWX - bx - 2;
      ry = ballWY - by - 6;
      const reach = smoothstep(SLAM_AT, DUNK_HIT, t);
      lx = lerp(lx, gripL.x - bx, reach);
      ly = lerp(ly, gripL.y - by, reach);
    }
    const onRim = smoothstep(DUNK_HIT + 20, DUNK_HIT + 60, t) * (t < LETGO_AT ? 1 : 0);
    if (onRim > 0) {
      lx = lerp(lx, gripL.x - bx, onRim);
      ly = lerp(ly, gripL.y - by, onRim);
      rx = lerp(rx, gripR.x - bx, onRim);
      ry = lerp(ry, gripR.y - by, onRim);
    }
    // Falling: flung up; landed: at its sides; then one hand scratching its head.
    if (t >= LETGO_AT) {
      const fall = smoothstep(LETGO_AT, LETGO_AT + 120, t);
      const down = smoothstep(LANDED_AT, LANDED_AT + 200, t);
      lx = lerp(-16, -23, down);
      ly = lerp(-30, 10, down);
      rx = lerp(16, 23, down);
      ry = lerp(-30, 10, down);
      void fall;
      const scratch = bell(t, LANDED_AT + 300, LANDED_AT + 500, HOME_FROM - 60, HOME_FROM + 120);
      rx = lerp(rx, 13, scratch);
      ry = lerp(ry, -26 + 1.5 * Math.sin(e / 45), scratch);
    }
    kit.hand(lx, ly);
    kit.hand(rx, ry);

    // ── Beats: lettering, dust, impacts.
    if (kit.once('glint', 2_150 / DUNK_MS)) {
      const eye = kit.body.eyes[1];
      kit.spawn({ kind: 'glint', life: 500, x: eye.x + 4, y: eye.y - 8, scale0: 0.8, scale1: 1.8, spin: 90 });
    }
    if (kit.once('takeoff', JUMP_AT / DUNK_MS)) {
      kit.jolt(2.5);
      kit.shout('ダンッ', -36, 6, -8, 'paper', 1.2, 700);
      for (let i = 0; i < 4; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'dust', life: 700, x: side * (6 + 4 * i), y: groundY - 2, vx: side * (50 + 25 * i), vy: -14, drag: 3.5, scale0: 1.6, scale1: 3.6 });
      }
    }
    if (kit.once('freeze', FREEZE_AT / DUNK_MS)) {
      const eye = kit.body.eyes[1];
      kit.spawn({ kind: 'glint', life: 700, x: eye.x + 5, y: eye.y - 9, scale0: 1, scale1: 2.2, spin: 60 });
    }
    // The impact: a white frame, a dead stop, then the blow.
    kit.flash(e >= DUNK_HIT - 10 && e < DUNK_HIT + 50 ? 1 : 0);
    if (stopped) {
      kit.front('p22Burst', RIM_X - bx, RIM_Y - by - 4, e / 3, 1.5, 1);
      kit.back('veilWhite', RIM_X - bx, RIM_Y - by, 0, 0.6, 0.55);
    }
    if (kit.once('slam', (DUNK_HIT + STOP_MS) / DUNK_MS)) {
      kit.jolt(7);
      kit.shout('ドガァッ!!', RIM_X - bx - 40, RIM_Y - by - 36, -10, 'fxOrange', 1.7, 750);
      kit.spawn({ kind: 'shockRing', life: 520, x: RIM_X - bx, y: RIM_Y - by, scale0: 0.4, scale1: 2.2 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        kit.spawn({ kind: 'spark', life: 520, x: RIM_X - bx + 8 * Math.cos(a), y: RIM_Y - by + 6 * Math.sin(a), vx: 160 * Math.cos(a), vy: 160 * Math.sin(a), drag: 4, scale0: 1.3, scale1: 0.3, spin: 260 });
      }
      // Dust shaken off the top of the board, falling to the floor.
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'dust', life: 1_300, x: RIM_X - bx - 18 + 9 * i, y: RIM_Y - by - 36, vx: -10 + 5 * i, vy: 10, gravity: 90, scale0: 1, scale1: 1.6 });
      }
    }
    if (kit.once('creak1', 5_720 / DUNK_MS)) kit.shout('ギシッ', RIM_X - bx + 10, RIM_Y - by - 50, 10, 'paper', 1.05, 700);
    if (kit.once('creak2', 6_140 / DUNK_MS)) kit.shout('ギシ…', RIM_X - bx - 30, RIM_Y - by - 56, -6, 'paper', 1.05, 800);
    if (kit.once('letgo', LETGO_AT / DUNK_MS)) kit.shout('ビィン', RIM_X - bx + 14, RIM_Y - by - 14, 8, 'paper', 0.9, 600);
    if (kit.once('land', LANDED_AT / DUNK_MS)) {
      kit.jolt(3);
      kit.shout('ストッ', -40, 4, -8, 'paper', 0.95, 600);
      kit.spawn({ kind: 'dust', life: 600, x: -12, y: groundY - 2, vx: -40, drag: 4, scale0: 1.4, scale1: 3 });
      kit.spawn({ kind: 'dust', life: 600, x: 12, y: groundY - 2, vx: 40, drag: 4, scale0: 1.4, scale1: 3 });
    }
    if (kit.once('droop', DROOP_AT / DUNK_MS)) {
      kit.shout('ギィ…', RIM_X - bx + 14, RIM_Y - by - 30, 10, 'paper', 1.1, 1_000);
      kit.sweat();
    }

    const slam = bell(t, SLAM_AT - 30, SLAM_AT, DUNK_HIT + 60, DUNK_HIT + 220);
    const hanging = t > DUNK_HIT + 200 && t < LETGO_AT;
    return {
      mouth: slam > 0.3 ? [0.95 * slam, 0.2] : freeze > 0.3 ? [0.22, 0.95] : hanging ? [0.55, 0.9] : t > LETGO_AT && t < LANDED_AT ? [0.5, 0] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The dipping shot, off a leg wound right back.
// ─────────────────────────────────────────────────────────────────────────────

const SHOT_MS = 7_800;
/** The goal, far across the pitch: the foot of its near post. */
const GOAL_X = 196;
/** Where the ball waits, at its feet. */
const BALL0_X = 17;
const BALL0_Y = GROUND - 6.6;
/** Where it stands to shoot, and where the kicking leg hangs from. */
const STANCE_X = -14;
const HIP_X = -3;
const HIP_Y = 11;
const WIND_AT = 1_400;
const HOLD_AT = 2_300;
const WHIP_AT = 3_300;
const KICK_AT = 3_400;
/** The hit-stop at the kick: the ball squashed flat on the boot, held. */
const KICK_STOP = 80;
const FLY_AT = KICK_AT + KICK_STOP;
const GOAL_AT = 4_620;
const GOAL_STOP = 70;
const BACK_AT = 5_300;
const TOPPLE_AT = 5_650;
const SAT_AT = 5_900;
const UP_AT = 7_000;
/** The leg's angle at the instant the boot meets the ball (0 is straight down, positive swings it back). */
const CONTACT_ROT = -62;
/** The flight: a cubic curve that climbs far too high, then dives into the top of the goal. */
const FLY = [BALL0_X, BALL0_Y, 70, -290, 176, -240, GOAL_X + 7, -22] as const;

const cubic = (a: number, b: number, c: number, d: number, u: number): number => {
  const v = 1 - u;
  return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
};
const cubicD = (a: number, b: number, c: number, d: number, u: number): number => {
  const v = 1 - u;
  return 3 * v * v * (b - a) + 6 * v * u * (c - b) + 3 * u * u * (d - c);
};

/** The kicking leg's angle and its cartoon length, from the time with the stops taken out. */
const SHOT_LEG = { rot: 0, scale: 1, on: 0 };
function shotLeg(e: number): typeof SHOT_LEG {
  let rot = 0;
  let scale = 1;
  if (e < HOLD_AT) {
    // Swung back and up, slowly, until the boot is up behind its head.
    const u = smoothstep(WIND_AT, HOLD_AT, e);
    rot = 150 * u + 6 * springAt((e - HOLD_AT + 120) / 1_000, 3, 7) * smoothstep(HOLD_AT - 160, HOLD_AT - 120, e);
    scale = lerp(1, 3.2, u);
  } else if (e < WHIP_AT) {
    // Held there, trembling, creeping a little further.
    rot = 150 + 5 * smoothstep(HOLD_AT, WHIP_AT, e) + 1.6 * Math.sin(e / 26);
    scale = 3.2;
  } else if (e < KICK_AT) {
    // The whip: slow out of the hold, then all at once.
    const u = (e - WHIP_AT) / (KICK_AT - WHIP_AT);
    rot = lerp(155, CONTACT_ROT, u * u);
    scale = lerp(3.2, 1.55, u);
  } else if (e < FLY_AT) {
    rot = CONTACT_ROT;
    scale = 1.55;
  } else {
    // On through, high in front, and held there, wobbling, until it topples.
    const u = smoothstep(FLY_AT, FLY_AT + 160, e);
    rot = lerp(CONTACT_ROT, -104, u) + 9 * Math.sin((e - FLY_AT) / 170) * smoothstep(FLY_AT + 200, FLY_AT + 500, e);
    scale = lerp(1.55, 2.4, u);
    const sit = smoothstep(TOPPLE_AT, SAT_AT, e);
    rot = lerp(rot, -84, sit);
    scale = lerp(scale, 1.3, sit);
  }
  SHOT_LEG.rot = rot;
  SHOT_LEG.scale = scale;
  // Sat down, the leg folds away and two feet stick out in front instead.
  SHOT_LEG.on = smoothstep(WIND_AT - 150, WIND_AT, e) * (1 - smoothstep(TOPPLE_AT + 80, SAT_AT - 40, e));
  return SHOT_LEG;
}

/** Where its body is: stepped back, lunging in for the kick, toppled onto its seat, home again. */
const SHOT_AT = { x: 0, y: 0, rot: 0 };
function shotPlace(e: number): typeof SHOT_AT {
  const steps = smoothstep(700, 1_300, e);
  let x = lerp(0, STANCE_X, steps);
  let y = -2.4 * Math.abs(Math.sin(steps * Math.PI * 2)) * (steps > 0 && steps < 1 ? 1 : 0);
  let rot = 0;
  // Into the wind-up: leaning forward over the ball, sinking onto the standing leg.
  const wind = smoothstep(WIND_AT, HOLD_AT, e) * (1 - smoothstep(WHIP_AT, KICK_AT, e));
  rot += 12 * wind;
  y += 2.5 * wind;
  // The kick: driven forward, then thrown back by the follow-through.
  const through = smoothstep(KICK_AT - 40, FLY_AT + 120, e);
  x += 5 * through;
  rot -= 16 * through;
  y -= 3 * through;
  // Teetering on one foot, then over it goes, onto its seat.
  const teeter = smoothstep(FLY_AT + 200, FLY_AT + 500, e) * (1 - smoothstep(TOPPLE_AT, SAT_AT, e));
  rot += 10 * Math.sin((e - FLY_AT) / 170) * teeter;
  x += 2.5 * Math.sin((e - FLY_AT) / 340) * teeter;
  const sit = smoothstep(TOPPLE_AT, SAT_AT, e);
  rot = lerp(rot, -8, sit);
  y = lerp(y, 7, sit * sit);
  // Up and home.
  const home = smoothstep(UP_AT, UP_AT + 600, e);
  x = lerp(x, 0, home);
  y = lerp(y, 0, home) - 6 * Math.sin(home * Math.PI);
  rot = lerp(rot, 0, home);
  SHOT_AT.x = x;
  SHOT_AT.y = y;
  SHOT_AT.rot = rot;
  return SHOT_AT;
}

/** The ball in the world: rolled in, squashed on the boot, flying, through the net and away. */
const SHOT_BALL = { x: 0, y: 0, heading: 0, oval: 1, size: 1.1, on: 1, fire: 0, spin: 0 };
function shotBall(e: number): typeof SHOT_BALL {
  const s = SHOT_BALL;
  s.on = 1;
  s.fire = 0;
  s.oval = 1;
  s.size = 1.1;
  s.heading = 0;
  s.spin = 0;
  if (e < KICK_AT) {
    // Rolled in from the left, slowing to a stop at its feet.
    const t = Math.max(0, e - 150) / 1_000;
    const gone = 1 - Math.exp(-t * 3.2);
    s.x = lerp(-90, BALL0_X, gone);
    s.y = BALL0_Y;
    s.spin = ((s.x + 90) / 6.6) * DEG;
    s.on = smoothstep(100, 300, e);
  } else if (e < FLY_AT) {
    // Squashed flat against the boot.
    s.x = BALL0_X + 1.5;
    s.y = BALL0_Y;
    s.oval = 0.58;
    s.size = 1.25;
    s.heading = -30;
  } else if (e < GOAL_AT) {
    const u = (e - FLY_AT) / (GOAL_AT - FLY_AT);
    s.x = cubic(FLY[0], FLY[2], FLY[4], FLY[6], u);
    s.y = cubic(FLY[1], FLY[3], FLY[5], FLY[7], u);
    s.heading = Math.atan2(cubicD(FLY[1], FLY[3], FLY[5], FLY[7], u), cubicD(FLY[0], FLY[2], FLY[4], FLY[6], u)) * DEG;
    // Pulled into an oval by its own speed, and burning.
    s.oval = 1 + 0.6 * smoothstep(FLY_AT, FLY_AT + 120, e);
    s.fire = smoothstep(FLY_AT + 30, FLY_AT + 220, e);
  } else if (e < GOAL_AT + GOAL_STOP) {
    // Buried in the net, which bulges round it.
    s.x = GOAL_X + 12;
    s.y = FLY[7] + 8;
    s.heading = 60;
    s.oval = 0.8;
    s.fire = 1;
  } else {
    // Straight out through the back of the net and away.
    const t = (e - GOAL_AT - GOAL_STOP) / 1_000;
    s.x = GOAL_X + 12 + 520 * t;
    s.y = FLY[7] + 8 + 140 * t;
    s.heading = 15;
    s.oval = 1.5;
    s.fire = 1 - smoothstep(GOAL_AT + GOAL_STOP, GOAL_AT + 400, e);
    s.on = 1 - smoothstep(GOAL_AT + 200, GOAL_AT + 420, e);
  }
  return s;
}

/**
 * The dipping shot. Wide: a long pitch, the goal far away on the right; the
 * ball rolls in to its feet and it steps back to eye it. Close: the wind-up
 * everyone knows, the kicking leg swung back and up until the boot is behind
 * its head, arms flung wide, held and trembling while the air is sucked in.
 * The whip: the ball squashes flat on the boot, held, an impact frame; then
 * wide again as it climbs, burning, absurdly high, and dives into the top of
 * the goal and straight through the net. Back to it: still up on one leg in
 * the follow-through, wobbling, until it topples onto its seat, pleased.
 */
const burningVolleyShot: SuperpowerDef = {
  title: 'Burning Volley Shot',
  costume: { body: 'jersey' },
  ms: SHOT_MS,
  pose(p, { e, k }) {
    const at = shotPlace(e);
    p.x += at.x * k;
    p.y += at.y * k;
    p.rot += at.rot * k;
    const ball = shotBall(e);
    // Eyes on the ball, then fixed on it through the wind-up.
    const aim = bell(e, 500, 900, KICK_AT, KICK_AT + 40);
    blend(p, fierce, aim * k);
    p.gazeX = lerp(p.gazeX, 0.75, aim * k);
    p.gazeY = lerp(p.gazeY, 0.7, aim * k);
    const hold = bell(e, HOLD_AT - 100, HOLD_AT, WHIP_AT, WHIP_AT + 40);
    p.stretch += 0.05 * hold * k;
    p.x += 0.5 * Math.sin(e / 24) * hold * k;
    // The kick: a yell, eyes screwed shut for the instant of it.
    const strike = bell(e, WHIP_AT, KICK_AT - 30, FLY_AT, FLY_AT + 80);
    blend(p, squeeze, strike * k);
    // Watching it go, eyes wide.
    const watch = bell(e, FLY_AT + 40, FLY_AT + 120, BACK_AT, BACK_AT + 200);
    blend(p, wide, watch * k);
    const dx = ball.x - at.x;
    const dy = ball.y - at.y;
    const len = Math.hypot(dx, dy) || 1;
    p.gazeX = lerp(p.gazeX, dx / len, watch * k);
    p.gazeY = lerp(p.gazeY, dy / len, watch * k);
    // Teetering: round-eyed; then sat down hard, a blink, and a grin.
    const teeter = bell(e, BACK_AT - 100, BACK_AT, TOPPLE_AT, SAT_AT);
    blend(p, round, teeter * k);
    p.gazeX = lerp(p.gazeX, 0, teeter * k);
    const thump = bell(e, SAT_AT - 20, SAT_AT + 20, SAT_AT + 80, SAT_AT + 260);
    p.stretch -= 0.22 * thump * k;
    p.pear += 0.2 * smoothstep(TOPPLE_AT, SAT_AT, e) * (1 - smoothstep(UP_AT, UP_AT + 300, e)) * k;
    const grin = bell(e, SAT_AT + 350, SAT_AT + 500, UP_AT, UP_AT + 250);
    blend(p, happy, grin * k);
    p.blush = Math.max(p.blush * (1 - aim), 0.6 * grin * k);
  },
  stage(kit) {
    const { e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const groundY = GROUND - by;
    const world = smoothstep(0, 350, e) * (1 - smoothstep(SHOT_MS - 700, SHOT_MS - 260, e));
    const kickStop = e >= KICK_AT && e < FLY_AT;
    const goalStop = e >= GOAL_AT && e < GOAL_AT + GOAL_STOP;
    const ball = shotBall(e);

    // ── The camera: wide, close on the wind-up, cut wide on the kick's flash, cut to the goal on its flash, cut back to it.
    if (e < 700) {
      // Wide: the pitch, and the goal far away.
      const opening = smoothstep(0, 700, e);
      kit.camera(lerp(1, 0.5, opening), 92 * opening);
    } else if (e < WIND_AT) {
      const u = smoothstep(700, WIND_AT + 100, e);
      kit.camera(lerp(0.5, 0.95, u), lerp(92, -6, u));
    } else if (e < KICK_AT) {
      // Close on the wind-up, pushing in, leaning.
      const u = smoothstep(WIND_AT, WHIP_AT, e);
      kit.camera(lerp(0.98, 1.3, u), -12);
    } else if (e < GOAL_AT) {
      // Wide again: the whole climb and dive in one picture.
      const u = smoothstep(FLY_AT, GOAL_AT, e);
      kit.camera(lerp(0.48, 0.46, u), lerp(36, 112, u));
      if (kit.once('cutKick', KICK_AT / SHOT_MS)) kit.cut();
    } else if (e < BACK_AT) {
      // At the goal for the impact.
      kit.camera(lerp(0.8, 0.76, smoothstep(GOAL_AT, BACK_AT, e)), GOAL_X + 10, 0, -4 * Math.exp(-(e - GOAL_AT) / 300));
      if (kit.once('cutGoal', GOAL_AT / SHOT_MS)) kit.cut();
    } else {
      // Back to it, still on one leg.
      const home = smoothstep(UP_AT, SHOT_MS - 200, e);
      kit.camera(lerp(0.92, 1, home), lerp(-8, 0, home));
      if (kit.once('cutBack', BACK_AT / SHOT_MS)) kit.cut();
    }

    // ── The pitch and the goal.
    const sinceGoal = e - GOAL_AT;
    const netShake = sinceGoal > GOAL_STOP ? Math.exp(-(sinceGoal - GOAL_STOP) / 380) : 0;
    const gx = GOAL_X + 1.4 * Math.sin(e / 18) * netShake;
    if (world > 0.01) {
      kit.back('p22Pitch', -bx + 90, groundY, 0, 1, world);
      const bulge = goalStop ? 1.35 : 1 + 0.35 * netShake * Math.cos(sinceGoal / 60);
      kit.back('p22GoalNet', gx - bx, groundY, 0, 1, world, bulge);
      if (sinceGoal > 0) kit.back('p22NetHole', gx + 14 - bx, FLY[7] + 6 - by, 0, 0.9 + 0.25 * netShake, world * (1 - smoothstep(SHOT_MS - 1_400, SHOT_MS - 800, e)));
      kit.back('p22Goal', gx - bx, groundY, 0, 1, world);
    }

    // ── The wind-up's air: drawn in from all round, with the dark closing in.
    const hold = bell(e, HOLD_AT - 200, HOLD_AT, WHIP_AT, KICK_AT);
    if (hold > 0.01) {
      kit.back('veilDark', 0, 0, 0, 0.7, 0.5 * hold);
      kit.back(Math.floor(e / 80) % 2 === 0 ? 'focusA' : 'focusB', -2, -4, 0, 1.5, 0.8 * hold);
      if (kit.every(70)) {
        const a = kit.random() * TAU;
        kit.spawn({ kind: 'p22WindLine', life: 260, x: 70 * Math.cos(a), y: -6 + 60 * Math.sin(a), vx: -260 * Math.cos(a), vy: -220 * Math.sin(a), rot0: (a * DEG) + 180, scale0: 1.1, scale1: 0.4 });
      }
      if (kit.every(150)) kit.spawn({ kind: 'pebble', life: 900, x: -30 + 60 * kit.random(), y: groundY - 2, vy: -22 - 20 * kit.random(), scale0: 0.7, scale1: 0.5, spin: 160 * kit.flip() });
    }

    // ── The leg: behind it while it is wound back, in front once it comes through. Then the standing foot.
    const leg = shotLeg(e);
    if (leg.on > 0.01) {
      // The shin stretches; the boot keeps its size at the end of it.
      const reach = 14 * leg.scale;
      // The hip drops on the follow-through, so the leg swings out under the face, not across it.
      const hipY = HIP_Y + 6 * smoothstep(FLY_AT, FLY_AT + 160, e);
      const footX = HIP_X - reach * Math.sin(leg.rot / DEG);
      const footY = hipY + reach * Math.cos(leg.rot / DEG);
      if (leg.rot > 90) {
        kit.back('p22Shin', HIP_X, hipY, leg.rot + 90, 1, leg.on, leg.scale);
        kit.back('p22Boot', footX, footY, leg.rot, 1.25, leg.on);
      } else {
        kit.front('p22Shin', HIP_X, hipY, leg.rot + 90, 1, leg.on, leg.scale);
        kit.front('p22Boot', footX, footY, leg.rot, 1.25, leg.on);
      }
      if (e < SAT_AT) kit.front('foot', -9, groundY - 2, 0, 1.25, leg.on);
    }
    if (e > TOPPLE_AT && e < UP_AT + 200) {
      const feet = smoothstep(TOPPLE_AT + 80, SAT_AT - 40, e) * (1 - smoothstep(UP_AT, UP_AT + 150, e));
      kit.front('foot', 14, groundY - 3, -14, 1.3, feet);
    }
    // Sat down: the other foot out in front too.
    const sat = bell(e, SAT_AT - 60, SAT_AT, UP_AT, UP_AT + 150);
    if (sat > 0.01) kit.front('foot', -14, groundY - 2, -10, 1.25, sat);
    // The air the boot tears through.
    const swing = bell(e, WHIP_AT + 30, KICK_AT - 20, FLY_AT, FLY_AT + 120);
    if (swing > 0.01) kit.front('p22Swing', HIP_X, HIP_Y, -4, 1.05, swing);

    // ── The ball, and the ball on fire.
    if (ball.on > 0.01) {
      const rx = ball.x - bx;
      const ry = ball.y - by;
      if (ball.fire > 0.01) {
        kit.front('p22FireGlow', rx, ry, 0, 1.4 + 0.2 * Math.sin(e / 40), ball.fire * ball.on);
        kit.front(Math.floor(e / 55) % 2 === 0 ? 'p22FlameA' : 'p22FlameB', rx, ry, ball.heading, 1 + 0.3 * ball.fire, ball.fire * ball.on);
        if (e < GOAL_AT && kit.every(40)) {
          kit.spawn({ kind: 'p22Ember', life: 520, x: rx, y: ry, vx: -40 * Math.cos(ball.heading / DEG) + 30 * (kit.random() - 0.5), vy: -40 * Math.sin(ball.heading / DEG) + 30 * (kit.random() - 0.5), drag: 3, scale0: 1.4, scale1: 0.3, spin: 200 });
        }
      }
      const rot = ball.oval !== 1 ? ball.heading : ball.spin;
      kit.front('p22Fball', rx, ry, rot, ball.size, ball.on, ball.oval);
    }
    if (kickStop) kit.front('p22Burst', BALL0_X - bx + 2, BALL0_Y - by, e / 2, 1.1, 1);
    if (goalStop) kit.front('p22Burst', GOAL_X + 12 - bx, FLY[7] + 8 - by, e / 2, 1.6, 1);

    // ── Hands: arms flung wide for the wind-up, swinging through, waving for balance, then on the ground.
    const wind = smoothstep(WIND_AT, HOLD_AT, e) * (1 - smoothstep(WHIP_AT, KICK_AT, e));
    const through = smoothstep(WHIP_AT, FLY_AT + 100, e);
    // Arms flung wide for balance, each on its own side.
    let lx = lerp(-23, -35, wind);
    let ly = lerp(9, -18, wind);
    let rx = lerp(23, 33, wind);
    let ry = lerp(9, -10, wind);
    lx = lerp(lx, -32, through);
    ly = lerp(ly, -10, through);
    rx = lerp(rx, 30, through);
    ry = lerp(ry, -18, through);
    const flail = bell(e, FLY_AT + 300, FLY_AT + 500, TOPPLE_AT, SAT_AT);
    lx += 4 * Math.sin(e / 65) * flail;
    ly += 6 * Math.cos(e / 55) * flail;
    rx += 4 * Math.sin(e / 60 + 1) * flail;
    ry += 6 * Math.cos(e / 70 + 2) * flail;
    const down = smoothstep(TOPPLE_AT + 100, SAT_AT, e);
    lx = lerp(lx, -27, down);
    ly = lerp(ly, 15, down);
    rx = lerp(rx, 27, down);
    ry = lerp(ry, 15, down);
    // A thumbs-up from the floor, for no one in particular.
    const proud = bell(e, SAT_AT + 450, SAT_AT + 600, UP_AT - 100, UP_AT + 100);
    rx = lerp(rx, 24, proud);
    ry = lerp(ry, -10, proud);
    const homeArms = smoothstep(UP_AT, UP_AT + 400, e);
    lx = lerp(lx, -23, homeArms);
    ly = lerp(ly, 9, homeArms);
    rx = lerp(rx, 23, homeArms);
    ry = lerp(ry, 9, homeArms);
    kit.hand(lx, ly);
    kit.hand(rx, ry);

    // ── Beats.
    if (kit.once('gather', (HOLD_AT + 100) / SHOT_MS)) kit.shout('ゴゴゴゴ', -22, -60, -8, 'fxOrange', 1.3, 1_300);
    if (kit.once('glint', 2_900 / SHOT_MS)) {
      const eye = kit.body.eyes[1];
      kit.spawn({ kind: 'glint', life: 500, x: eye.x + 4, y: eye.y - 8, scale0: 0.8, scale1: 1.8, spin: 90 });
    }
    kit.flash(e >= KICK_AT && e < KICK_AT + 35 ? 0.85 : 0);
    if (kit.once('kick', KICK_AT / SHOT_MS)) {
      kit.jolt(5);
      kit.shout('ドンッ!!', BALL0_X - bx - 6, BALL0_Y - by - 40, -10, 'fxOrange', 1.6, 900);
    }
    if (kit.once('fly', FLY_AT / SHOT_MS)) {
      kit.spawn({ kind: 'shockRing', life: 420, x: BALL0_X - bx, y: BALL0_Y - by, scale0: 0.3, scale1: 1.4 });
      for (let i = 0; i < 4; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'dust', life: 700, x: BALL0_X - bx + side * 4, y: groundY - 2, vx: side * (40 + 30 * i), vy: -16, drag: 3.5, scale0: 1.4, scale1: 3.2 });
      }
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'pebble', life: 1_800, x: BALL0_X - bx, y: groundY - 3, vx: 30 + 50 * kit.random(), vy: -90 - 80 * kit.random(), gravity: 520, floor: groundY - 1, bounce: 0.35, scale0: 0.7, scale1: 0.7, spin: 300 * kit.flip() });
      }
    }
    if (kit.once('climb', (FLY_AT + 420) / SHOT_MS)) kit.shout('ギュオォォッ', ball.x - bx - 20, ball.y - by - 34, -6, 'fxRed', 1.4, 900);
    kit.flash(e >= GOAL_AT - 10 && e < GOAL_AT + 30 ? 0.6 : 0);
    if (goalStop) kit.back('veilWhite', GOAL_X + 10 - bx, FLY[7] - by, 0, 0.6, 0.5);
    if (kit.once('net', (GOAL_AT + GOAL_STOP) / SHOT_MS)) {
      kit.jolt(8);
      kit.shout('ズバァァン!!', GOAL_X - bx - 4, FLY[7] - by - 62, -8, 'fxRed', 1.7, 1_200);
      kit.spawn({ kind: 'shockRing', life: 520, x: GOAL_X + 12 - bx, y: FLY[7] + 6 - by, scale0: 0.3, scale1: 1.8 });
      for (let i = 0; i < 8; i++) {
        kit.spawn({ kind: 'p22NetBit', life: 1_800, x: GOAL_X + 14 - bx, y: FLY[7] + 2 - by + 2 * i, vx: 40 + 120 * kit.random(), vy: -120 + 80 * kit.random(), gravity: 380, floor: groundY - 2, bounce: 0.2, scale0: 1.2, scale1: 1, spin: 360 * kit.flip() });
      }
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'smokePuff', life: 1_400, x: GOAL_X + 12 - bx, y: FLY[7] + 6 - by, vx: 20 + 10 * i, vy: -20 - 6 * i, drag: 1.5, scale0: 0.6, scale1: 1.4 });
    }
    if (sinceGoal > 300 && e < BACK_AT && kit.every(160)) kit.spawn({ kind: 'smokePuff', life: 1_000, x: GOAL_X + 14 - bx, y: FLY[7] + 2 - by, vx: 6, vy: -18, scale0: 0.4, scale1: 1 });
    if (kit.once('teeter', (BACK_AT + 100) / SHOT_MS)) {
      kit.shout('グラッ', -56, -40, -10, 'paper', 1, 700);
      kit.sweat();
    }
    if (kit.once('sit', SAT_AT / SHOT_MS)) {
      kit.jolt(3);
      kit.shout('ドテッ', -50, -10, -10, 'paper', 1.1, 800);
      kit.spawn({ kind: 'dust', life: 700, x: -14, y: groundY - 2, vx: -40, drag: 3.5, scale0: 1.6, scale1: 3.2 });
      kit.spawn({ kind: 'dust', life: 700, x: 14, y: groundY - 2, vx: 40, drag: 3.5, scale0: 1.6, scale1: 3.2 });
    }
    if (kit.once('grin', (SAT_AT + 520) / SHOT_MS)) kit.shout('ニッ', 32, -34, 8, 'paper', 1, 700);

    const yell = bell(e, WHIP_AT, KICK_AT, FLY_AT + 200, FLY_AT + 400);
    return {
      mouth: yell > 0.3 ? [0.95 * yell, 0.15] : hold > 0.3 ? [0.14, 0] : e > BACK_AT && e < SAT_AT ? [0.4, 0] : sat > 0.5 ? [0.3, 0.9] : null,
      head: null,
    };
  },
};
// ─────────────────────────────────────────────────────────────────────────────
// The quick, spiked from far above the wall.
// ─────────────────────────────────────────────────────────────────────────────

const SPIKE_MS = 7_700;
/** The net's near post, and the wall of blockers just beyond it. */
const V_NET_X = 70;
const WALL_X = 94;
/** Where it starts its run, where it takes off, and the top of its jump. */
const APPROACH_X = -96;
const TAKEOFF_X2 = 8;
const SUMMIT_X = 50;
const SUMMIT_Y = -150;
/** Where its hand meets the set, and where the spike lands, deep in the far court. */
const HIT_X = 70;
const HIT_Y = -170;
const FLOOR_X = 226;
const FLOOR_Y = GROUND - 6.6;
const RUN_FROM = 1_600;
const PLANT_AT = 2_300;
const LAUNCH_AT = 2_420;
const SUMMIT_AT = 2_800;
const HIT_AT = 3_700;
/** The ball takes this long to reach the floor: a line, not a flight. */
const LINE_MS = 60;
const BOOM_AT = HIT_AT + LINE_MS;
/** The hit-stop when it booms on the floor. */
const BOOM_STOP = 80;
const FALL_FROM = BOOM_AT + BOOM_STOP + 60;
const LAND_X = 30;
const FALL_MS = 1_000 * Math.sqrt((2 * -SUMMIT_Y) / 900);
const LANDED_AT2 = FALL_FROM + FALL_MS;
const ROAR_AT = LANDED_AT2 + 250;
const FEATHER_FROM = 5_150;
const PERCH_AT = 5_850;
const SHAKE_AT = 6_250;
const HOME_AT = 6_550;
/** The set: pushed up fast from the setter at the net, peaking exactly at its hand at the moment of the hit. */
const SET_FROM = HIT_AT - 900;
const SET_X0 = 84;
const SET_Y0 = -20;

/** Time with the hit-stop at the boom taken out. */
const spikeT = (e: number): number => (e < BOOM_AT ? e : e < BOOM_AT + BOOM_STOP ? BOOM_AT : e - BOOM_STOP);

const SPIKE_AT = { x: 0, y: 0 };
function spikePlace(t: number): typeof SPIKE_AT {
  let x = 0;
  let y = 0;
  if (t < RUN_FROM) {
    // Backing off to where its run starts, then low and ready.
    const back = smoothstep(400, 1_200, t);
    x = lerp(0, APPROACH_X, back);
    y = -1.8 * Math.abs(Math.sin(back * Math.PI * 3)) * (back > 0 && back < 1 ? 1 : 0) + 3 * bell(t, 1_150, 1_300, RUN_FROM - 60, RUN_FROM + 60);
  } else if (t < PLANT_AT) {
    // Three running steps, faster and faster.
    const u = (t - RUN_FROM) / (PLANT_AT - RUN_FROM);
    x = APPROACH_X + (TAKEOFF_X2 - 8 - APPROACH_X) * Math.pow(u, 1.45);
    y = -4 * Math.abs(Math.sin(u * Math.PI * 3));
  } else if (t < LAUNCH_AT) {
    // The plant: a long last step, down into a deep crouch.
    const u = (t - PLANT_AT) / (LAUNCH_AT - PLANT_AT);
    x = lerp(TAKEOFF_X2 - 8, TAKEOFF_X2, u);
    y = 8 * Math.sin(u * Math.PI * 0.92);
  } else if (t < SUMMIT_AT) {
    // Up, far higher than it has any right to go.
    const u = (t - LAUNCH_AT) / (SUMMIT_AT - LAUNCH_AT);
    x = lerp(TAKEOFF_X2, SUMMIT_X, 1 - (1 - u) * (1 - u));
    y = SUMMIT_Y * (1 - Math.pow(1 - u, 2.4));
  } else if (t < FALL_FROM) {
    // The summit: time all but stops.
    const u = smoothstep(SUMMIT_AT, HIT_AT, t);
    x = SUMMIT_X + 2 * u;
    y = SUMMIT_Y - 3 * u;
  } else if (t < LANDED_AT2) {
    const s = (t - FALL_FROM) / 1_000;
    x = lerp(SUMMIT_X + 2, LAND_X, s / (FALL_MS / 1_000));
    y = SUMMIT_Y - 3 + 450 * s * s;
    y = Math.min(y, 0);
  } else {
    // Down; then hops home.
    const u = smoothstep(HOME_AT, HOME_AT + 700, t);
    x = lerp(LAND_X, 0, u);
    y = -7 * Math.abs(Math.sin(u * Math.PI * 3)) - 6 * Math.abs(Math.sin((t - ROAR_AT) / 95)) * bell(t, ROAR_AT, ROAR_AT + 100, ROAR_AT + 500, ROAR_AT + 600);
  }
  SPIKE_AT.x = x;
  SPIKE_AT.y = y;
  return SPIKE_AT;
}

/** Where the set ball is in the world: a parabola whose top is exactly at the hand, at the hit. */
const SET_AT = { x: 0, y: 0 };
function setBall(t: number): typeof SET_AT {
  const s = (t - HIT_AT) / 1_000;
  const total = (HIT_AT - SET_FROM) / 1_000;
  // Rising from the setter: a fall of g·T²/2 back down to where it was set from.
  const g = (2 * (SET_Y0 - HIT_Y)) / (total * total);
  SET_AT.x = HIT_X + ((HIT_X - SET_X0) / total) * s;
  SET_AT.y = HIT_Y + 0.5 * g * s * s;
  return SET_AT;
}

const SPIKE_FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const SPIKE_REBOUND: Toss = { x: FLOOR_X, y: FLOOR_Y, vx: 120, vy: -300, gravity: 700, floor: FLOOR_Y, bounce: 0.55, grip: 0.8, spin: 600 };

/**
 * The quick. It backs off and crouches, eyes up for the set. Three running
 * steps, arms swung back, a deep crouch, and it launches: far higher than it
 * should, up above the net and the tall wall of blockers' hands. At the top
 * time stops: great black wings spread behind it, feathers drift, and its
 * eyes go wide at the view from up there, over the wall. Then eyes shut, in
 * blind trust, the set arrives exactly at its hand, and the swing turns the
 * ball into a line of light that booms on the far floor. It drops, lands,
 * roars; a feather floats down onto its head, and it shakes it off.
 */
const wingedQuickSpike: SuperpowerDef = {
  title: 'Winged Quick Spike',
  costume: { body: 'jersey' },
  ms: SPIKE_MS,
  pose(p, { e, k }) {
    const t = spikeT(e);
    const at = spikePlace(t);
    p.x += at.x * k;
    p.y += at.y * k;
    const ready = bell(t, 1_100, 1_300, RUN_FROM, RUN_FROM + 100);
    const run = bell(t, RUN_FROM, RUN_FROM + 120, PLANT_AT, LAUNCH_AT);
    const crouch = bell(t, PLANT_AT, PLANT_AT + 80, LAUNCH_AT - 20, LAUNCH_AT + 30);
    const rise = bell(t, LAUNCH_AT, LAUNCH_AT + 40, SUMMIT_AT - 60, SUMMIT_AT);
    const summit = bell(t, SUMMIT_AT - 80, SUMMIT_AT, HIT_AT - 20, HIT_AT + 40);
    const view = bell(t, SUMMIT_AT, SUMMIT_AT + 150, HIT_AT - 300, HIT_AT - 220);
    const trust = bell(t, HIT_AT - 260, HIT_AT - 200, HIT_AT + 80, HIT_AT + 200);
    const swat = bell(t, HIT_AT - 40, HIT_AT, HIT_AT + 120, HIT_AT + 300);
    const land = bell(t, LANDED_AT2 - 10, LANDED_AT2 + 20, LANDED_AT2 + 90, LANDED_AT2 + 260);
    const roar = bell(t, ROAR_AT, ROAR_AT + 100, ROAR_AT + 600, ROAR_AT + 800);
    // Ready: low, eyes up and left, where the set will come from.
    blend(p, fierce, Math.max(ready, run) * k);
    p.pear += 0.16 * ready * k;
    p.gazeX = lerp(p.gazeX, -0.5, ready * k);
    p.gazeY = lerp(p.gazeY, -0.8, ready * k);
    p.rot += 10 * run * k;
    p.gazeX = lerp(p.gazeX, 0.8, run * k);
    p.gazeY = lerp(p.gazeY, -0.6, run * k);
    p.stretch += (0.16 * rise - 0.26 * crouch - 0.2 * land) * k;
    // The summit: eyes huge, looking down over the wall at the far court.
    blend(p, wide, view * k);
    p.open += 0.3 * view * k;
    p.gazeX = lerp(p.gazeX, 0.85, summit * k);
    p.gazeY = lerp(p.gazeY, 0.6, summit * k);
    p.rot -= 8 * summit * (1 - swat) * k;
    p.blush *= 1 - summit * k;
    // Eyes shut for the swing: it trusts the ball to be there.
    blend(p, squeeze, trust * k);
    p.rot += 20 * swat * k;
    // The roar, and the feather.
    blend(p, happy, roar * k);
    p.stretch += 0.06 * roar * k;
    const up = Math.max(bell(t, PERCH_AT - 300, PERCH_AT - 100, SHAKE_AT, SHAKE_AT + 60), 0);
    blend(p, round, up * k);
    p.gazeY = lerp(p.gazeY, -1, up * k);
    p.gazeX = lerp(p.gazeX, 0, up * k);
    const shake = bell(t, SHAKE_AT, SHAKE_AT + 40, HOME_AT - 80, HOME_AT);
    p.x += 1.8 * Math.sin(e / 18) * shake * k;
    blend(p, squeeze, shake * k);
  },
  stage(kit) {
    const { e } = kit;
    const t = spikeT(e);
    const bx = kit.body.x;
    const by = kit.body.y;
    const groundY = GROUND - by;
    const world = smoothstep(0, 350, e) * (1 - smoothstep(SPIKE_MS - 700, SPIKE_MS - 260, e));
    const stopped = e >= BOOM_AT && e < BOOM_AT + BOOM_STOP;
    const summit = bell(t, SUMMIT_AT - 80, SUMMIT_AT, HIT_AT, HIT_AT + 60);

    // ── The camera: wide on the run, out further with the jump so the summit and the wings fit,
    // cut on the swing's flash to the far floor, then back in to it for the landing and the feather.
    if (t < LAUNCH_AT) {
      const run = smoothstep(RUN_FROM, LAUNCH_AT, t);
      kit.camera(lerp(1, 0.5, smoothstep(0, 800, e)), lerp(-12 * smoothstep(400, 1_200, t), 24, run));
    } else if (t < SUMMIT_AT) {
      const u = smoothstep(LAUNCH_AT, SUMMIT_AT, t);
      kit.camera(lerp(0.5, 0.53, u), lerp(24, 52, u), 0, 3 * u);
    } else if (t < HIT_AT) {
      // The view from the top: the wall far below, the wings spread over it; a slow push as its eyes shut.
      kit.camera(lerp(0.53, 0.58, smoothstep(SUMMIT_AT, HIT_AT, t)), 52, 0, 4);
    } else if (t < FALL_FROM + 300) {
      // Wide: the line, all the way down to the far floor.
      kit.camera(0.46, 136, 0, -3 * Math.exp(-(t - BOOM_AT) / 300));
      if (kit.once('cutHit', HIT_AT / SPIKE_MS)) kit.cut();
    } else if (t < HOME_AT) {
      const u = smoothstep(FALL_FROM + 300, LANDED_AT2 + 300, t);
      kit.camera(lerp(0.6, 0.8, u), lerp(80, 40, u));
    } else {
      const home = smoothstep(HOME_AT, SPIKE_MS - 200, t);
      kit.camera(lerp(0.8, 1, home), lerp(40, 0, home));
    }

    // ── The court: the floor, the wall of blockers, the net.
    if (world > 0.01) {
      kit.back('p22Court', -bx + 60, groundY, 0, 1, world);
      // The blockers sway, then turn their heads after the ball, far too late.
      const sway = 1.2 * Math.sin(e / 300);
      kit.back('p22Blockers', WALL_X + sway - bx, groundY, 0, 1, world);
      kit.back('p22VNet', V_NET_X - bx, groundY, 0, 1, world);
      if (t > BOOM_AT) kit.back('p22FloorMark', FLOOR_X - bx, groundY, 0, 1, world);
    }
    groundShadow(kit, world);

    // ── The summit: the world darkens, the wings spread, a slow glory behind it.
    const wings = smoothstep(SUMMIT_AT - 120, SUMMIT_AT + 200, t) * (1 - smoothstep(FALL_FROM, FALL_FROM + 220, t));
    if (summit > 0.01) {
      kit.back('veilDark', 0, 0, 0, 1, 0.55 * summit);
      kit.back('sunburst', 0, -4, e / 70, 2.2, 0.22 * summit);
    }
    if (wings > 0.01) {
      const beat = 0.03 * Math.sin(e / 160);
      kit.back('p22Wings', 0, -2, 0, 0.5 + 0.38 * wings + beat, wings, 0.5 + 0.32 * wings);
    }

    // ── The ball: set, met, gone to a line, booming on the floor, bouncing away.
    if (t < HIT_AT) {
      const on = smoothstep(SET_FROM, SET_FROM + 100, t);
      const set = setBall(t);
      if (on > 0.01) kit.front('p22Vball', set.x - bx, set.y - by, t / 2, 1.15, on);
    }
    const line = bell(e, HIT_AT - 5, HIT_AT + 10, BOOM_AT + BOOM_STOP, BOOM_AT + BOOM_STOP + 160);
    if (line > 0.01) {
      const dx = FLOOR_X - HIT_X;
      const dy = FLOOR_Y - HIT_Y;
      const reach = clamp((e - HIT_AT) / LINE_MS, 0.05, 1);
      kit.front('p22SpikeLine', HIT_X - bx, HIT_Y - by, Math.atan2(dy, dx) * DEG, 1.2, line, (Math.hypot(dx, dy) / 62) * reach / 1.2);
    }
    if (stopped) kit.front('p22Burst', FLOOR_X - bx, FLOOR_Y - by, e / 2, 1.8, 1);
    if (t > BOOM_AT) {
      const f = tossAt((t - BOOM_AT) / 1_000, SPIKE_REBOUND, SPIKE_FLIGHT);
      const on = 1 - smoothstep(BOOM_AT + 1_400, BOOM_AT + 1_800, t);
      if (on > 0.01) kit.front('p22Vball', f.x - bx, f.y - by, f.rot, 1.15, on);
    }

    // ── Hands.
    let lx = -22;
    let ly = 10;
    let rx = 22;
    let ry = 10;
    // Ready: hands low in front.
    const ready = bell(t, 1_100, 1_300, RUN_FROM, RUN_FROM + 100);
    lx = lerp(lx, -14, ready);
    ly = lerp(ly, 14, ready);
    rx = lerp(rx, 14, ready);
    ry = lerp(ry, 14, ready);
    // Running: pumping. The plant: both swung right back.
    const pump = bell(t, RUN_FROM, RUN_FROM + 100, PLANT_AT - 60, PLANT_AT);
    const stride = Math.sin(((t - RUN_FROM) / (PLANT_AT - RUN_FROM)) * Math.PI * 3);
    lx += 4 * stride * pump;
    ly -= 6 * stride * pump;
    rx -= 4 * stride * pump;
    ry += 6 * stride * pump;
    const back = bell(t, PLANT_AT - 80, PLANT_AT + 40, LAUNCH_AT - 20, LAUNCH_AT + 60);
    lx = lerp(lx, -30, back);
    ly = lerp(ly, 6, back);
    rx = lerp(rx, -26, back);
    ry = lerp(ry, 12, back);
    // Up: the left hand pointing at the set, the right cocked back behind its head.
    const up = smoothstep(LAUNCH_AT, LAUNCH_AT + 200, t) * (1 - smoothstep(FALL_FROM, FALL_FROM + 200, t));
    lx = lerp(lx, 20, up);
    ly = lerp(ly, -30, up);
    rx = lerp(rx, -12, up);
    ry = lerp(ry, -34, up);
    // The swing: over the top, through the ball, on down.
    const toBall = smoothstep(HIT_AT - 70, HIT_AT, t);
    const after = smoothstep(HIT_AT, HIT_AT + 110, t);
    // Let go of the ball's spot once the swing is through, or the hand stays up there after the fall.
    rx = lerp(rx, HIT_X - bx - 3, toBall * (1 - after));
    ry = lerp(ry, HIT_Y - by - 2, toBall * (1 - after));
    rx = lerp(rx, 24, after * up);
    ry = lerp(ry, 6, after * up);
    lx = lerp(lx, -18, after * up);
    ly = lerp(ly, -16, after * up);
    // Falling: arms up; landed: out; the roar: a fist punched up.
    const fall = bell(t, FALL_FROM, FALL_FROM + 120, LANDED_AT2 - 40, LANDED_AT2 + 80);
    lx = lerp(lx, -22, fall);
    ly = lerp(ly, -24, fall);
    rx = lerp(rx, 22, fall);
    ry = lerp(ry, -24, fall);
    const roar = bell(t, ROAR_AT - 60, ROAR_AT + 80, ROAR_AT + 600, ROAR_AT + 800);
    rx = lerp(rx, 18, roar);
    ry = lerp(ry, -38, roar);
    lx = lerp(lx, -20, roar);
    ly = lerp(ly, 6, roar);
    kit.hand(lx, ly);
    kit.hand(rx, ry);
    // The swing's arc.
    const arc = bell(t, HIT_AT - 60, HIT_AT - 10, HIT_AT + 40, HIT_AT + 140);
    if (arc > 0.01) kit.front('p22Swing', 6, -14, 150, 0.9, arc, -1);

    // ── Feathers: shed slowly at the top, a burst as the wings fold, one onto its head.
    if (summit > 0.5 && kit.every(150)) {
      const side = kit.flip();
      kit.spawn({ kind: 'p22Feather', life: 1_800, x: side * (30 + 50 * kit.random()), y: -50 + 40 * kit.random(), vx: side * 8, vy: 14, wobble: 6, wobbleRate: 3, scale0: 1.3, scale1: 1.1, rot0: 360 * kit.random(), spin: 50 * side });
    }
    if (kit.once('fold', FALL_FROM / SPIKE_MS)) {
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'p22Feather', life: 1_800, x: side * (24 + 8 * i), y: -40 + 5 * i, vx: side * (30 + 10 * i), vy: -30 + 6 * i, drag: 2, gravity: 30, wobble: 5, wobbleRate: 3, scale0: 1.4, scale1: 1.1, rot0: 50 * i, spin: 90 * side });
      }
    }
    if (t > FEATHER_FROM && t < SHAKE_AT + 80) {
      const u = smoothstep(FEATHER_FROM, PERCH_AT, t);
      const fx = lerp(16, 4, u) + 8 * Math.sin(u * 9) * (1 - u);
      const fy = lerp(-90, -28, u);
      const rot = t > PERCH_AT ? 70 : 35 * Math.sin(u * 9);
      kit.front('p22Feather', fx, fy, rot, 1.4, smoothstep(FEATHER_FROM, FEATHER_FROM + 150, t));
    }
    if (kit.once('shakeoff', (SHAKE_AT + 80 + BOOM_STOP) / SPIKE_MS)) {
      kit.spawn({ kind: 'p22Feather', life: 1_000, x: 4, y: -28, vx: 46, vy: -50, gravity: 220, floor: groundY - 2, bounce: 0.1, scale0: 1.4, scale1: 1.1, rot0: 70, spin: 260 });
    }

    // ── Beats.
    if (kit.once('steps', (RUN_FROM + 100) / SPIKE_MS)) kit.shout('タタタッ', -40, -24, -8, 'paper', 1.05, 700);
    if (kit.once('jump', LAUNCH_AT / SPIKE_MS)) {
      kit.jolt(2.5);
      kit.shout('ダンッ', -36, 8, -8, 'paper', 1.2, 700);
      for (let i = 0; i < 4; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'dust', life: 700, x: side * (6 + 4 * i), y: groundY - 2, vx: side * (50 + 25 * i), vy: -14, drag: 3.5, scale0: 1.6, scale1: 3.6 });
      }
    }
    if (kit.once('view', (SUMMIT_AT + 200) / SPIKE_MS)) {
      const eye = kit.body.eyes[1];
      kit.spawn({ kind: 'glint', life: 700, x: eye.x + 5, y: eye.y - 9, scale0: 1, scale1: 2, spin: 60 });
    }
    kit.flash(e >= HIT_AT - 10 && e < HIT_AT + 30 ? 1 : 0);
    kit.flash(stopped ? 0.5 : 0);
    if (kit.once('boom', (BOOM_AT + BOOM_STOP) / SPIKE_MS)) {
      kit.jolt(7);
      kit.shout('ドォンッ!!', FLOOR_X - bx - 50, FLOOR_Y - by - 50, -8, 'fxOrange', 1.8, 1_200);
      kit.spawn({ kind: 'shockRing', life: 520, x: FLOOR_X - bx, y: FLOOR_Y - by + 3, scale0: 0.3, scale1: 2 });
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'dust', life: 900, x: FLOOR_X - bx + side * 4, y: groundY - 2, vx: side * (50 + 30 * i), vy: -20 - 6 * i, drag: 3, scale0: 1.8, scale1: 4 });
      }
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * (0.15 + 0.7 * (i / 5));
        kit.spawn({ kind: 'spark', life: 500, x: FLOOR_X - bx, y: FLOOR_Y - by, vx: 180 * Math.cos(a), vy: 180 * Math.sin(a), drag: 4, scale0: 1.3, scale1: 0.3, spin: 260 });
      }
    }
    if (kit.once('land', (LANDED_AT2 + BOOM_STOP) / SPIKE_MS)) {
      kit.jolt(3);
      kit.spawn({ kind: 'dust', life: 600, x: -12, y: groundY - 2, vx: -40, drag: 4, scale0: 1.4, scale1: 3 });
      kit.spawn({ kind: 'dust', life: 600, x: 12, y: groundY - 2, vx: 40, drag: 4, scale0: 1.4, scale1: 3 });
    }
    if (kit.once('roar', (ROAR_AT + 100 + BOOM_STOP) / SPIKE_MS)) kit.shout('うおおっ!', -50, -46, -10, 'fxOrange', 1.4, 1_000);
    if (kit.once('perch', (PERCH_AT + BOOM_STOP) / SPIKE_MS)) kit.shout('ふわっ', 16, -50, 8, 'paper', 0.95, 700);
    if (kit.once('shake', (SHAKE_AT + BOOM_STOP) / SPIKE_MS)) kit.shout('ブルブルッ', -50, -32, -6, 'paper', 1, 600);

    const roarMouth = bell(t, ROAR_AT, ROAR_AT + 100, ROAR_AT + 600, ROAR_AT + 800);
    const swat = bell(t, HIT_AT - 40, HIT_AT, HIT_AT + 120, HIT_AT + 300);
    return {
      mouth: roarMouth > 0.3 ? [0.95, 0.5] : swat > 0.3 ? [0.75, 0.1] : summit > 0.5 ? [0.25, 0] : null,
      head: null,
    };
  },
};
// ─────────────────────────────────────────────────────────────────────────────
// The zone: one eye trailing light through three defenders.
// ─────────────────────────────────────────────────────────────────────────────

const ZONE_MS = 8_000;
/** Three defenders spread across the court between it and the hoop. */
const DEF_X = [42, 88, 134] as const;
const DEF_SIZE = 0.56;
const ZONE_HOOP_X = 214;
const ZONE_RIM_Y = GROUND - 92;
const STILL_AT = 1_500;
const IGNITE_AT = 1_950;
const GO_AT = 2_400;
/** The drive, as keyframes in the world: time, x, y. Under the first, over the second, round the third, up. */
const PATH_T = [2_400, 2_650, 2_850, 3_050, 3_250, 3_420, 3_580, 3_760, 3_920, 4_120, 4_300, 4_560] as const;
const PATH_X = [0, 22, 42, 62, 80, 100, 120, 136, 146, 150, 152, 154] as const;
const PATH_Y = [0, 6, 8, -18, -24, -2, 4, 2, 0, -46, -50, 0] as const;
/** When it goes past each defender. */
const DEF_PASS = [2_850, 3_250, 3_600] as const;
const RELEASE_AT = 4_250;
const SWISH_AT = 4_760;
const SPENT_AT = 4_950;
const TRUDGE_FROM = 6_000;
const TRUDGE_TO = 7_500;
/** How long the light hangs in the air behind the eye. */
const TRAIL_STEP = 30;
const TRAIL_N = 20;
/** Where its right eye sits on the body, near enough, for working out where it was. */
const EYE_DX = 10;
const EYE_DY = -3;

const PATH = { x: 0, y: 0, vx: 0, vy: 0 };
/** A smooth curve through the keyframes, with its velocity (units per second). */
function drivePath(ms: number): typeof PATH {
  const last = PATH_T.length - 1;
  if (ms <= PATH_T[0]) {
    PATH.x = PATH_X[0];
    PATH.y = PATH_Y[0];
    PATH.vx = 0;
    PATH.vy = 0;
    return PATH;
  }
  if (ms >= PATH_T[last]!) {
    PATH.x = PATH_X[last]!;
    PATH.y = PATH_Y[last]!;
    PATH.vx = 0;
    PATH.vy = 0;
    return PATH;
  }
  let i = 0;
  while (i < last - 1 && ms > PATH_T[i + 1]!) i++;
  const t0 = PATH_T[i]!;
  const t1 = PATH_T[i + 1]!;
  const h = t1 - t0;
  const s = (ms - t0) / h;
  const slope = (v: readonly number[], j: number): number => {
    if (j <= 0 || j >= last) return 0;
    return (v[j + 1]! - v[j - 1]!) / (PATH_T[j + 1]! - PATH_T[j - 1]!);
  };
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  const d00 = (6 * s2 - 6 * s) / h;
  const d10 = (3 * s2 - 4 * s + 1) / h;
  const d01 = (-6 * s2 + 6 * s) / h;
  const d11 = (3 * s2 - 2 * s) / h;
  const mx0 = slope(PATH_X, i) * h;
  const mx1 = slope(PATH_X, i + 1) * h;
  const my0 = slope(PATH_Y, i) * h;
  const my1 = slope(PATH_Y, i + 1) * h;
  const x0 = PATH_X[i]!;
  const x1 = PATH_X[i + 1]!;
  const y0 = PATH_Y[i]!;
  const y1 = PATH_Y[i + 1]!;
  PATH.x = h00 * x0 + h10 * mx0 + h01 * x1 + h11 * mx1;
  PATH.y = h00 * y0 + h10 * my0 + h01 * y1 + h11 * my1;
  PATH.vx = (d00 * x0 + d10 * mx0 + d01 * x1 + d11 * mx1) * 1_000;
  PATH.vy = (d00 * y0 + d10 * my0 + d01 * y1 + d11 * my1) * 1_000;
  return PATH;
}

/** Where its body is in the world. */
const ZONE_AT = { x: 0, y: 0 };
function zonePlace(e: number): typeof ZONE_AT {
  const path = drivePath(e);
  let x = path.x;
  let y = path.y;
  // Spent: it trudges home, heavy-footed.
  const home = smoothstep(TRUDGE_FROM, TRUDGE_TO, e);
  x = lerp(x, 0, home);
  y -= 2.4 * Math.abs(Math.sin(home * Math.PI * 5)) * (home > 0 && home < 1 ? 1 : 0);
  ZONE_AT.x = x;
  ZONE_AT.y = y;
  return ZONE_AT;
}

/** The ball's shot from the top of its jump to the rim, and out. */
const SHOT_FROM_X = PATH_X[10] + 12;
const SHOT_FROM_Y = PATH_Y[10] - 30;
const SWISH_ARC = { x: 0, y: 0 };
const ZONE_FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const ZONE_DROP: Toss = { x: ZONE_HOOP_X, y: ZONE_RIM_Y + 18, vx: -30, vy: 120, gravity: 900, floor: GROUND - 7, bounce: 0.6, grip: 0.8, spin: -260 };

/**
 * The zone. Wide: it dribbles, cool, three defenders spread across the court
 * between it and the far hoop. It stops dead. Close on its eye: a beat of
 * stillness, and the eye ignites, red light crackling off it. Then it goes,
 * and everything else is slow: low under the first defender's arm, up over
 * the second, a crossover round the third, and its eye draws one long red
 * streak of light through the air behind it while the defenders turn, far too
 * late, to where it was. A pull-up jumper, clean through the net. The light
 * gutters out; it is suddenly spent, steaming; behind it the defenders
 * topple, one, two, three. It trudges home.
 */
const glowingEyeDribble: SuperpowerDef = {
  title: 'Glowing Eye Dribble',
  costume: { body: 'jersey' },
  ms: ZONE_MS,
  pose(p, { e, k }) {
    const at = zonePlace(e);
    const path = drivePath(e);
    p.x += at.x * k;
    p.y += at.y * k;
    const dribble = bell(e, 100, 300, STILL_AT - 100, STILL_AT);
    const still = bell(e, STILL_AT - 100, STILL_AT, GO_AT - 40, GO_AT);
    const on = bell(e, IGNITE_AT - 20, IGNITE_AT, SPENT_AT - 100, SPENT_AT + 200);
    const drive = bell(e, GO_AT, GO_AT + 60, RELEASE_AT, RELEASE_AT + 100);
    const shot = bell(e, PATH_T[8], PATH_T[9], RELEASE_AT + 100, PATH_T[11]);
    const land = bell(e, PATH_T[11] - 20, PATH_T[11] + 20, PATH_T[11] + 80, PATH_T[11] + 220);
    const tired = bell(e, SPENT_AT, SPENT_AT + 300, TRUDGE_TO, ZONE_MS - 150);
    // Cool, flat-lidded, bouncing the ball.
    blend(p, halfLid, dribble * k);
    p.y -= 1.2 * Math.abs(Math.sin(e / 140)) * dribble * k;
    // The stillness, then the zone: no expression at all, flat and focused.
    blend(p, fierce, Math.max(still, on) * (1 - tired) * k);
    p.lid = lerp(p.lid, 0.3, Math.max(still, on) * (1 - tired) * k);
    p.blush *= 1 - Math.max(still, on) * k;
    // Looking where it is going, leaning into the cuts.
    const speed = Math.hypot(path.vx, path.vy);
    p.gazeX = lerp(p.gazeX, speed > 1 ? clamp(path.vx / 120, -1, 1) : 0.7, on * k);
    p.gazeY = lerp(p.gazeY, speed > 1 ? clamp(path.vy / 160, -0.6, 0.6) : 0, on * k);
    p.rot += clamp(path.vx / 14, -14, 14) * drive * k;
    p.stretch += (-0.1 * bell(e, 2_600, 2_700, 2_850, 2_950) + 0.1 * shot - 0.16 * land) * k;
    p.gazeX = lerp(p.gazeX, 0.9, shot * k);
    p.gazeY = lerp(p.gazeY, -0.5, shot * k);
    // Spent: heavy-lidded, sagging, eyes on the floor.
    blend(p, halfLid, tired * k);
    p.lid = lerp(p.lid, 0.6, tired * k);
    p.slant = lerp(p.slant, 12, tired * k);
    p.y += 2.5 * tired * k;
    p.pear += 0.18 * tired * k;
    p.gazeY = lerp(p.gazeY, 0.5, tired * k);
  },
  stage(kit) {
    const { e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const groundY = GROUND - by;
    const world = smoothstep(0, 350, e) * (1 - smoothstep(ZONE_MS - 700, ZONE_MS - 260, e));
    const path = drivePath(e);
    const eye = kit.body.eyes[1];
    const on = bell(e, IGNITE_AT - 20, IGNITE_AT, SPENT_AT - 100, SPENT_AT + 200);
    // The light gutters before it goes out.
    const flicker = e > SPENT_AT - 250 && Math.floor(e / 45) % 2 === 0 ? 0.2 : 1;
    const glow = on * flicker;

    // ── The camera: wide; a hard cut right in on the eye as it stops dead; held there; a hard cut out on the
    // flash as it goes, running with it.
    if (e < STILL_AT) {
      const opening = smoothstep(0, 800, e);
      kit.camera(lerp(1, 0.44, opening), 100 * opening);
    } else if (e < GO_AT) {
      // Held on the eye, creeping in a touch.
      kit.camera(lerp(1.75, 1.85, smoothstep(STILL_AT, GO_AT, e)), 12);
      if (kit.once('cutEye', STILL_AT / ZONE_MS)) kit.cut();
    } else if (e < RELEASE_AT) {
      kit.camera(0.62, bx + 34);
      if (kit.once('cutGo', GO_AT / ZONE_MS)) kit.cut();
    } else if (e < SPENT_AT + 300) {
      const u = smoothstep(RELEASE_AT, RELEASE_AT + 300, e);
      kit.camera(lerp(0.62, 0.56, u), lerp(PATH_X[10] + 34, 176, u));
    } else {
      const u = smoothstep(SPENT_AT + 300, SPENT_AT + 600, e);
      const home = smoothstep(TRUDGE_FROM, ZONE_MS - 200, e);
      kit.camera(lerp(lerp(0.56, 0.6, u), 1, home), lerp(lerp(176, 110, u), 0, home));
    }

    // ── The court: the floor, the hoop, the defenders.
    const swish = e > SWISH_AT ? Math.exp(-(e - SWISH_AT) / 300) * Math.sin((e - SWISH_AT) / 40) : 0;
    if (world > 0.01) {
      kit.back('p22Court', -bx + 80, groundY, 0, 1, world);
      kit.back('p22Board', ZONE_HOOP_X - bx, ZONE_RIM_Y - by, 0, 1, world);
      const through = bell(e, SWISH_AT - 20, SWISH_AT + 30, SWISH_AT + 60, SWISH_AT + 200);
      kit.back('p22Hoop', ZONE_HOOP_X - bx, ZONE_RIM_Y - by, 6 * swish, 1 + 0.18 * through, world, 1 - 0.14 * through);
    }
    // In the zone the world dims, so only the light is bright.
    if (on > 0.01) kit.back('veilDark', 0, -10, 0, 1.4, 0.5 * on);
    for (let i = 0; i < 3; i++) {
      if (world < 0.01) break;
      const pass = DEF_PASS[i]!;
      // Slow: they only start to turn once it is gone, and they turn slowly.
      const turn = smoothstep(pass + 150, pass + 900, e);
      const spin = smoothstep(pass + 200, pass + 1_100, e);
      const topple = smoothstep(5_250 + 280 * i, 5_650 + 280 * i, e);
      const sway = 1.6 * Math.sin(e / 360 + i * 2) * (1 - topple) * (1 - turn);
      const rot = -14 * spin * (1 - topple) + 90 * topple;
      const lean = -4 * Math.sin(spin * Math.PI) * (1 - topple);
      kit.back(turn > 0.5 ? 'p22DefenderTurn' : 'p22Defender', DEF_X[i]! + sway + lean - bx, groundY - 15 * topple, rot, DEF_SIZE, world);
    }
    groundShadow(kit, world);

    // ── The ball: dribbled at its side (a crossover at the third), raised, shot, swished, bouncing away.
    const fast = smoothstep(GO_AT, GO_AT + 100, e);
    const bounce = Math.abs(Math.sin(e / lerp(150, 62, fast)));
    const cross = e > 3_480 && e < 3_800 ? -1 : 1;
    const ballX = 18 * cross;
    const ballY = lerp(1, groundY - 7, bounce);
    const raise = smoothstep(PATH_T[8], PATH_T[9], e);
    const dribbling = 1 - bell(e, STILL_AT - 60, STILL_AT, GO_AT - 60, GO_AT);
    let hx = lerp(ballX, 17, 1 - dribbling);
    let hy = lerp(ballY, 13, 1 - dribbling);
    hx = lerp(hx, 9, raise);
    hy = lerp(hy, -32, raise);
    if (e < RELEASE_AT) {
      kit.front('p22Bball', hx, hy, e / 3, 1.1, smoothstep(0, 300, e));
    } else {
      let wx: number;
      let wy: number;
      let rot = e / 3;
      let ballOn = 1;
      if (e < SWISH_AT) {
        const u = (e - RELEASE_AT) / (SWISH_AT - RELEASE_AT);
        arcAt(u, SHOT_FROM_X, SHOT_FROM_Y, ZONE_HOOP_X, ZONE_RIM_Y - 6, 52, SWISH_ARC);
        wx = SWISH_ARC.x;
        wy = SWISH_ARC.y;
        rot = -u * 400;
      } else if (e < SWISH_AT + 70) {
        wx = ZONE_HOOP_X;
        wy = lerp(ZONE_RIM_Y - 6, ZONE_RIM_Y + 18, (e - SWISH_AT) / 70);
      } else {
        const f = tossAt((e - SWISH_AT - 70) / 1_000, ZONE_DROP, ZONE_FLIGHT);
        wx = f.x;
        wy = f.y;
        rot = f.rot;
        ballOn = 1 - smoothstep(6_600, 7_100, e);
      }
      if (ballOn > 0.01) kit.front('p22Bball', wx - bx, wy - by, rot, 1.1, ballOn);
      if (e > SWISH_AT - 30 && e < SWISH_AT + 120) kit.front('p22RimFront', ZONE_HOOP_X - bx, ZONE_RIM_Y - by, 6 * swish, 1, world);
    }
    // Hands: on the ball, then up for the shot, then hanging, spent.
    const spent = smoothstep(SPENT_AT, SPENT_AT + 300, e);
    let rx = hx;
    let ry = Math.min(hy - 7, 6);
    if (dribbling < 1) ry = lerp(ry, hy - 6, 1 - dribbling);
    const follow = smoothstep(RELEASE_AT, RELEASE_AT + 80, e) * (1 - spent);
    rx = lerp(rx, 16, follow);
    ry = lerp(ry, -38, follow);
    rx = lerp(rx, 20, spent);
    ry = lerp(ry, 15, spent);
    let lx = -cross * 22;
    let ly = 6;
    lx = lerp(lx, 2, raise * (1 - spent));
    ly = lerp(ly, -30, raise * (1 - spent));
    lx = lerp(lx, -20, spent);
    ly = lerp(ly, 15, spent);
    kit.hand(lx, ly);
    kit.hand(rx, ry);

    // ── The eye: crackling red; its light left streaming behind it, through the air, along the whole path.
    if (glow > 0.01) {
      kit.front(Math.floor(e / 60) % 2 === 0 ? 'p22ZoneEyeA' : 'p22ZoneEyeB', eye.x, eye.y, 0, 0.8 + 0.08 * Math.sin(e / 35), glow);
      kit.tint('fxRed', 0.08 * glow);
      // The trail: the eye's own path a moment ago, drawn as one ribbon of light.
      let prevX = bx + eye.x;
      let prevY = by + eye.y;
      for (let i = 1; i <= TRAIL_N; i++) {
        const then = e - i * TRAIL_STEP;
        if (then < GO_AT) break;
        const past = drivePath(then);
        const px = past.x + EYE_DX;
        const py = past.y + EYE_DY;
        const dx = prevX - px;
        const dy = prevY - py;
        const len = Math.hypot(dx, dy);
        if (len > 0.5) {
          const fade = 1 - (i - 1) / TRAIL_N;
          const thick = 0.9 + 0.9 * fade;
          kit.front('p22ZoneStreak', px - bx, py - by, Math.atan2(dy, dx) * DEG, thick, glow * Math.min(1, 0.25 + fade), len / 10 / thick);
        }
        prevX = px;
        prevY = py;
      }
      // Sparks crackling off it, hanging where they were thrown.
      const speed = Math.hypot(path.vx, path.vy);
      if (speed > 20 && kit.every(45)) {
        kit.spawn({ kind: 'p22ZoneMote', life: 600, x: eye.x, y: eye.y, vx: -0.25 * path.vx + 40 * (kit.random() - 0.5), vy: -0.25 * path.vy + 40 * (kit.random() - 0.5), drag: 4, scale0: 1, scale1: 0.2 });
      } else if (speed <= 20 && kit.every(90)) {
        kit.spawn({ kind: 'p22ZoneMote', life: 500, x: eye.x + 3, y: eye.y - 4, vx: 30 + 20 * kit.random(), vy: -30 * kit.random(), drag: 3, scale0: 0.9, scale1: 0.2 });
      }
    }

    // ── Beats.
    if (kit.once('stop', STILL_AT / ZONE_MS)) kit.shout('キュッ', -40, -30, -8, 'paper', 1, 600);
    kit.flash(e >= IGNITE_AT && e < IGNITE_AT + 40 ? 0.5 : 0);
    // The go: an impact frame, which also hides the cut out from the eye.
    kit.flash(e >= GO_AT && e < GO_AT + 40 ? 0.7 : 0);
    if (kit.once('ignite', IGNITE_AT / ZONE_MS)) {
      kit.shout('キィィン', eye.x + 6, eye.y - 22, 8, 'fxRed', 0.8, 900);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        kit.spawn({ kind: 'p22ZoneMote', life: 450, x: eye.x + 5 * Math.cos(a), y: eye.y + 8 * Math.sin(a), vx: 70 * Math.cos(a), vy: 70 * Math.sin(a), drag: 4, scale0: 0.8, scale1: 0.2 });
      }
    }
    if (kit.once('go', GO_AT / ZONE_MS)) {
      kit.shout('ギュンッ', -36, -36, -8, 'fxRed', 1.2, 700);
      kit.jolt(2);
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dust', life: 600, x: -12 - 6 * i, y: groundY - 2, vx: -60 - 20 * i, vy: -10, drag: 3.5, scale0: 1.4, scale1: 3 });
    }
    for (let i = 0; i < 3; i++) {
      if (kit.once(i === 0 ? 'past0' : i === 1 ? 'past1' : 'past2', (DEF_PASS[i]! + 60) / ZONE_MS)) {
        kit.spawn({ kind: 'dust', life: 600, x: 0, y: groundY - 2, vx: -50, vy: -8, drag: 3.5, scale0: 1.2, scale1: 2.6 });
      }
    }
    if (kit.once('swish', SWISH_AT / ZONE_MS)) kit.shout('シュパッ', ZONE_HOOP_X - bx - 46, ZONE_RIM_Y - by - 26, -6, 'paper', 1.3, 1_000);
    if (kit.once('spent', (SPENT_AT + 150) / ZONE_MS)) {
      kit.sweat();
      kit.shout('ハァ…', -48, -32, -8, 'paper', 1, 1_000);
      kit.spawn({ kind: 'steamPuff', life: 1_400, x: -6, y: -30, vy: -16, scale0: 0.5, scale1: 1.1 });
      kit.spawn({ kind: 'steamPuff', life: 1_400, x: 9, y: -32, vy: -18, scale0: 0.4, scale1: 1 });
    }
    for (let i = 0; i < 3; i++) {
      if (kit.once(i === 0 ? 'down0' : i === 1 ? 'down1' : 'down2', (5_650 + 280 * i) / ZONE_MS)) {
        kit.shout('ドサッ', DEF_X[i]! - bx - 10, groundY - 34, 6 - 4 * i, 'paper', 0.9, 700);
        kit.spawn({ kind: 'dust', life: 700, x: DEF_X[i]! - bx + 14, y: groundY - 2, vx: 30, drag: 3, scale0: 1.4, scale1: 3 });
        kit.spawn({ kind: 'dizzyStar', life: 900, x: DEF_X[i]! - bx + 18, y: groundY - 16, vy: -14, scale0: 1, scale1: 0.8, spin: 200 });
      }
    }

    const tired = bell(e, SPENT_AT, SPENT_AT + 300, TRUDGE_TO, ZONE_MS - 150);
    return {
      mouth: tired > 0.3 ? [0.4, 0] : null,
      head: null,
    };
  },
};
// ─────────────────────────────────────────────────────────────────────────────
// The figure-of-eight weave, throwing hooks at a heavy bag.
// ─────────────────────────────────────────────────────────────────────────────

const WEAVE_MS = 7_800;
/** The bag's hook, high up; its middle hangs 95 below, level with the avatar. */
const BAG_X = 50;
const BAG_Y = -111;
const BAG_LEN = 95;
const STANCE_X2 = 2;
const STANCE_Y = 4;
/** The weave's reach either way and up and down. */
const WEAVE_W = 20;
const WEAVE_H = 7;
const PEEK_AT = 1_300;
const WEAVE_FROM = 1_900;
const WEAVE_RAMP = 2_000;
/** Radians a second at the start of the weave and at full speed. */
const OMEGA_0 = 4;
const OMEGA_1 = 17;
const HOOKS_FROM = 2_500;
const HOOKS_TO = 4_700;
/** The hit-stop on the last hook. */
const FINAL_STOP = 90;

/** How far round the figure of eight it is, in radians. */
function weavePhase(ms: number): number {
  const t = (ms - WEAVE_FROM) / 1_000;
  if (t <= 0) return 0;
  const ramp = WEAVE_RAMP / 1_000;
  if (t <= ramp) return OMEGA_0 * t + ((OMEGA_1 - OMEGA_0) * t * t) / (2 * ramp);
  return OMEGA_0 * ramp + ((OMEGA_1 - OMEGA_0) * ramp) / 2 + OMEGA_1 * (t - ramp);
}

/** The moments a hook lands: at each end of the weave, from that side. Worked out once. */
const HOOK_MS: number[] = [];
const HOOK_SIDE: number[] = [];
const HOOK_NAMES: string[] = [];
(() => {
  let last = Math.floor((weavePhase(HOOKS_FROM) - Math.PI / 2) / Math.PI);
  for (let ms = HOOKS_FROM; ms <= HOOKS_TO; ms++) {
    const n = Math.floor((weavePhase(ms) - Math.PI / 2) / Math.PI);
    if (n > last) {
      HOOK_MS.push(ms);
      HOOK_SIDE.push(n % 2 === 0 ? 1 : -1);
      HOOK_NAMES.push(`hook${HOOK_MS.length}`);
      last = n;
    }
  }
})();
const FINAL_AT = HOOK_MS[HOOK_MS.length - 1] ?? HOOKS_TO;
/** The bag's great swing after the last hook: up and away, and back, until it meets the avatar's head. */
const SWING_AMP = 104;
const SWING_PERIOD = 1.9;
const SWING_DECAY = 2.2;
/** How far past upright it swings back before it meets the avatar's head, in degrees. */
const BONK_ANGLE = -13;
/** Seconds after the last hook that it comes back past upright to that angle. */
const BONK_DT = SWING_PERIOD / 2 + (Math.asin(-BONK_ANGLE / (SWING_AMP * Math.exp(-SWING_PERIOD / 2 / SWING_DECAY))) / TAU) * SWING_PERIOD;
const BONK_AT = FINAL_AT + BONK_DT * 1_000;
const DIZZY_TO = 7_050;
const READY_AT = 7_150;

/** Time with the hit-stop on the last hook taken out. */
const weaveT = (e: number): number => (e < FINAL_AT ? e : e < FINAL_AT + FINAL_STOP ? FINAL_AT : e - FINAL_STOP);

/** Where on the weave it is, as an offset from its stance. */
const WEAVE_OFF = { x: 0, y: 0 };
function weaveOffset(phase: number, amount: number): typeof WEAVE_OFF {
  WEAVE_OFF.x = WEAVE_W * Math.sin(phase) * amount;
  WEAVE_OFF.y = WEAVE_H * Math.sin(2 * phase) * amount;
  return WEAVE_OFF;
}

/** The weave's strength: building, full, then gone with the last hook. */
const weaveAmount = (t: number): number => smoothstep(WEAVE_FROM, WEAVE_FROM + 500, t) * (1 - smoothstep(FINAL_AT, FINAL_AT + 200, t));

/** The bag's swing in degrees (positive swings it away to the right): a jolt for every hook, a great deal for the last. */
function bagSwing(t: number): number {
  let angle = 0;
  for (let i = 0; i < HOOK_MS.length - 1; i++) {
    const dt = t - HOOK_MS[i]!;
    if (dt <= 0) break;
    angle += 7 * Math.exp(-dt / 450) * Math.sin((dt / 1_100) * TAU);
  }
  const dt = (t - FINAL_AT) / 1_000;
  if (dt > 0) {
    if (dt < BONK_DT) angle += SWING_AMP * Math.exp(-dt / SWING_DECAY) * Math.sin((dt / SWING_PERIOD) * TAU);
    else {
      // It met the avatar's head and bounced back off it, and settles.
      angle += BONK_ANGLE * springAt(dt - BONK_DT, 0.62, 1.5);
    }
  }
  return angle;
}

/**
 * The figure-of-eight weave. Gloves up at its cheeks, low, bouncing on its
 * toes; close on its eyes over the gloves. Then it weaves its whole body side
 * to side in a figure of eight lying down, slowly, then faster and faster
 * until it blurs, the path burning in the air as a glowing infinity sign. At
 * each end of the weave a hook lands on the heavy bag from that side and the
 * bag jumps; the rhythm quickens; the last hook is the hardest, a dead stop
 * and an impact frame, and the bag flies up on its chain. On its way back it
 * bonks the avatar on the head, and it wobbles, seeing stars, then shakes it
 * off and knocks its gloves together, ready again.
 */
const figureEightHookCombo: SuperpowerDef = {
  title: 'Figure-Eight Hook Combo',
  costume: { body: 'tankTop' },
  ms: WEAVE_MS,
  pose(p, { e, k }) {
    const t = weaveT(e);
    const amount = weaveAmount(t);
    const phase = weavePhase(t);
    const off = weaveOffset(phase, amount);
    const guard = smoothstep(300, 800, t);
    const finish = bell(t, FINAL_AT - 70, FINAL_AT, FINAL_AT + 300, FINAL_AT + 600);
    const bonk = bell(t, BONK_AT - 20, BONK_AT, BONK_AT + 160, BONK_AT + 400);
    const dizzy = bell(t, BONK_AT + 150, BONK_AT + 350, DIZZY_TO - 150, DIZZY_TO);
    const ready = bell(t, READY_AT - 80, READY_AT + 40, WEAVE_MS - 500, WEAVE_MS - 260);
    // Low stance, bouncing on its toes, then the weave.
    p.x += (STANCE_X2 * guard + off.x) * k;
    p.y += (STANCE_Y * guard + off.y - 1.6 * Math.abs(Math.sin(t / 150)) * guard * (1 - amount) * (1 - dizzy)) * k;
    p.pear += 0.14 * guard * (1 - dizzy) * k;
    p.rot += 13 * Math.cos(phase) * amount * k;
    // Smeared along the weave when it is fast.
    p.stretch -= 0.08 * smoothstep(3_000, 3_800, t) * amount * Math.abs(Math.cos(phase)) * k;
    blend(p, fierce, guard * (1 - bonk) * (1 - dizzy) * k);
    p.gazeX = lerp(p.gazeX, 0.85, guard * (1 - dizzy) * k);
    p.gazeY = lerp(p.gazeY, -0.15, guard * (1 - dizzy) * k);
    // The last hook: everything into it.
    p.rot += 14 * finish * k;
    p.x += 7 * finish * k;
    blend(p, squeeze, bell(t, FINAL_AT - 70, FINAL_AT, FINAL_AT + 120, FINAL_AT + 250) * k);
    // Bonked, knocked aside and squashed.
    blend(p, squeeze, bonk * k);
    p.x -= 9 * bonk * k;
    p.rot -= 16 * bonk * k;
    p.stretch -= 0.2 * bonk * k;
    // Seeing stars: swaying, eyes rolling round.
    const since = t - BONK_AT;
    blend(p, halfLid, dizzy * k);
    p.rot += 8 * Math.sin(since / 180) * dizzy * k;
    p.x += 3 * Math.sin(since / 360) * dizzy * k;
    p.gazeX = lerp(p.gazeX, 0.8 * Math.cos(since / 120), dizzy * k);
    p.gazeY = lerp(p.gazeY, 0.6 * Math.sin(since / 120), dizzy * k);
    // Shaken off: gloves knocked together, ready again.
    p.x += 2 * Math.sin(t / 16) * bell(t, DIZZY_TO - 150, DIZZY_TO - 50, READY_AT - 100, READY_AT) * k;
    blend(p, fierce, ready * k);
    p.stretch += 0.05 * ready * k;
  },
  stage(kit) {
    const { e } = kit;
    const t = weaveT(e);
    const bx = kit.body.x;
    const by = kit.body.y;
    const groundY = GROUND - by;
    const world = smoothstep(0, 350, e) * (1 - smoothstep(WEAVE_MS - 700, WEAVE_MS - 260, e));
    const stopped = e >= FINAL_AT && e < FINAL_AT + FINAL_STOP;
    const amount = weaveAmount(t);
    const phase = weavePhase(t);
    const swing = bagSwing(t);
    const fast = smoothstep(2_900, 3_800, t) * amount;
    const dizzy = bell(t, BONK_AT + 150, BONK_AT + 350, DIZZY_TO - 150, DIZZY_TO);

    // ── The camera: medium on the stance, close on the eyes, a slow pull back for the weave (the whole loop in frame),
    // out a little more for the bag's swing, and slowly back in for the bonk and the stars.
    if (t < PEEK_AT) {
      kit.camera(0.82, 14);
    } else if (t < WEAVE_FROM) {
      kit.camera(lerp(1.28, 1.36, smoothstep(PEEK_AT, WEAVE_FROM, t)), 4);
    } else if (t < FINAL_AT) {
      const pull = smoothstep(WEAVE_FROM, WEAVE_FROM + 650, t);
      kit.camera(lerp(1.36, lerp(0.72, 0.76, smoothstep(WEAVE_FROM, FINAL_AT, t)), pull), lerp(4, 6, pull), 0, 3 * fast * Math.sin(t / 200));
    } else if (t < BONK_AT + 300) {
      const u = smoothstep(FINAL_AT, FINAL_AT + 450, t);
      kit.camera(lerp(0.76, 0.58, u), lerp(6, 40, u), 0, 5 * Math.exp(-(t - FINAL_AT) / 400));
    } else {
      const back = smoothstep(BONK_AT + 300, BONK_AT + 1_000, t);
      const home = smoothstep(READY_AT, WEAVE_MS - 150, t);
      kit.camera(lerp(lerp(0.58, 0.86, back), 1, home), lerp(lerp(40, 12, back), 0, home));
    }
    kit.shake(1.4 * fast);

    // ── The gym floor and the bag on its chain.
    if (world > 0.01) {
      kit.back('p22Court', -bx, groundY, 0, 1, world);
      kit.back('p22Bag', BAG_X - bx, BAG_Y - by, -swing, 1, world);
    }

    // ── The path of the weave, burning in the air, and afterimages once it is fast.
    const path = smoothstep(2_300, 3_000, t) * (1 - smoothstep(FINAL_AT, FINAL_AT + 400, t));
    const centreX = STANCE_X2 - bx;
    const centreY = STANCE_Y - 8 - by;
    if (path > 0.01) {
      kit.back('veilDark', centreX, centreY, 0, 0.8, 0.45 * path);
      kit.back('p22Eight', centreX, centreY, 0, 1.55, path * (0.85 + 0.15 * Math.sin(t / 40)), 1);
    }
    if (fast > 0.01) {
      kit.back(Math.floor(e / 70) % 2 === 0 ? 'focusA' : 'focusB', centreX, centreY, 0, 1.6, 0.7 * fast);
      const now = weaveOffset(phase, amount);
      const nx = now.x;
      const ny = now.y;
      for (let i = 1; i <= 3; i++) {
        const lag = 0.5 * i;
        const then = weaveOffset(phase - lag, amount);
        kit.back('buddy', then.x - nx, then.y - ny, 13 * Math.cos(phase - lag) * amount, 1, (0.4 / i) * fast);
      }
    }

    // ── The gloves: guarding the cheeks, and a hook from each side at each end of the weave.
    // The gloves land where the bag hung when the last hook met it, not where it has flown to since.
    const bagRad = bagSwing(Math.min(t, FINAL_AT)) / DEG;
    const contactX = BAG_X + BAG_LEN * Math.sin(bagRad) - 15 - bx;
    const contactY = BAG_Y + BAG_LEN * Math.cos(bagRad) - by;
    const guard = smoothstep(300, 800, t);
    const ready = bell(t, READY_AT - 80, READY_AT + 40, WEAVE_MS - 500, WEAVE_MS - 260);
    for (let side = -1; side <= 1; side += 2) {
      let ext = 0;
      for (let i = 0; i < HOOK_MS.length; i++) {
        if (HOOK_SIDE[i] !== side) continue;
        const dt = t - HOOK_MS[i]!;
        const last = i === HOOK_MS.length - 1;
        ext = Math.max(ext, smoothstep(last ? -140 : -90, -20, dt) * (1 - smoothstep(last ? 260 : 20, last ? 560 : 110, dt)));
      }
      const gx0 = lerp(side * 20, side * 11, guard);
      const gy0 = lerp(10, 7, guard);
      // A hook: out wide on its own side first, then round into the bag.
      let gx = quad(gx0, side * 34 + 10, contactX, ext);
      let gy = quad(gy0, -16, contactY, ext);
      // Shaken off at the end: knocked together in front.
      gx = lerp(gx, side * 6, ready);
      gy = lerp(gy, 2, ready);
      // Hanging lower while it is dizzy.
      gy += 9 * dizzy;
      gx += side * 5 * dizzy;
      kit.front('p22Glove', gx, gy, side * 60 * ext, 1.1, 1, side === 1 ? 1 : -1);
    }

    // ── Each hook lands: a burst, the arc it swept, and a thud for some of them.
    for (let i = 0; i < HOOK_MS.length - 1; i++) {
      if (!kit.once(HOOK_NAMES[i]!, HOOK_MS[i]! / WEAVE_MS)) continue;
      kit.spawn({ kind: 'p22Pow', life: 160, x: contactX + 4, y: contactY - 4 + 8 * kit.random(), scale0: 0.7 + 0.04 * i, scale1: 1.2 + 0.05 * i, rot0: 40 * i });
      kit.spawn({ kind: 'p22HookArc', life: 140, x: contactX - 14, y: contactY, scale0: 1, scale1: 1.1, rot0: HOOK_SIDE[i]! > 0 ? 0 : 0 });
      kit.jolt(1 + 0.15 * i);
      if (i % 3 === 1) {
        kit.shout(i < 3 ? 'ドッ' : i < 6 ? 'ドドッ' : 'ドドドッ', contactX + 6, contactY - 34 - 2 * i, 4 + 2 * i, 'paper', 0.95 + 0.06 * i, 600);
      }
    }
    // The last hook: dead stop, white frame, then the bag goes.
    kit.flash(e >= FINAL_AT - 10 && e < FINAL_AT + 40 ? 1 : 0);
    if (stopped) {
      kit.front('p22Burst', contactX + 2, contactY, e / 2, 1.5, 1);
      kit.back('veilWhite', contactX, contactY, 0, 0.5, 0.5);
    }
    if (kit.once('final', (FINAL_AT + FINAL_STOP) / WEAVE_MS)) {
      kit.jolt(8);
      kit.shout('ドゴォッ!!', contactX - 30, contactY - 44, -8, 'fxOrange', 1.7, 1_200);
      kit.spawn({ kind: 'shockRing', life: 480, x: contactX + 4, y: contactY, scale0: 0.3, scale1: 1.8 });
      for (let i = 0; i < 7; i++) {
        const a = -0.9 + (1.8 * i) / 6;
        kit.spawn({ kind: 'spark', life: 480, x: contactX + 6, y: contactY, vx: 170 * Math.cos(a), vy: 170 * Math.sin(a), drag: 4, scale0: 1.3, scale1: 0.3, spin: 260 });
      }
      // Dust knocked out of the bag, drifting down.
      for (let i = 0; i < 5; i++) kit.spawn({ kind: 'dust', life: 1_400, x: contactX + 10, y: contactY - 10 + 5 * i, vx: 30 + 20 * kit.random(), vy: -20, gravity: 50, scale0: 1.2, scale1: 2.4 });
    }

    // ── Lettering through the weave.
    if (kit.once('guard', 700 / WEAVE_MS)) kit.shout('ザッ', -44, -28, -8, 'paper', 1, 600);
    if (kit.once('peek', (PEEK_AT + 150) / WEAVE_MS)) {
      const eye = kit.body.eyes[1];
      kit.spawn({ kind: 'glint', life: 500, x: eye.x + 4, y: eye.y - 8, scale0: 0.6, scale1: 1.4, spin: 90 });
    }
    if (kit.once('whirl1', 2_200 / WEAVE_MS)) kit.shout('ヒュン', -52, -40, -10, 'paper', 0.95, 600);
    if (kit.once('whirl2', 3_100 / WEAVE_MS)) kit.shout('ヒュンヒュン', -58, -48, -8, 'paper', 1.05, 700);
    if (kit.once('whirl3', 3_900 / WEAVE_MS)) kit.shout('ギュルルル', -60, -54, -6, 'fxOrange', 1.25, 800);

    // ── The bag comes back.
    if (kit.once('bonk', (BONK_AT + FINAL_STOP) / WEAVE_MS)) {
      kit.jolt(3);
      kit.shout('ポコッ', 16, -54, 10, 'paper', 1.2, 800);
      kit.spawn({ kind: 'spark', life: 320, x: 20, y: -24, scale0: 1.2, scale1: 0.3, spin: 200 });
    }
    // Stars round its head.
    if (dizzy > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = (t - BONK_AT) / 160 + (i * TAU) / 3;
        kit.front('dizzyStar', 16 * Math.cos(a), -32 + 4 * Math.sin(a), t / 4, 1.2, dizzy * (0.6 + 0.4 * Math.sin(a)));
      }
    }
    if (kit.once('bump', (READY_AT + FINAL_STOP) / WEAVE_MS)) kit.shout('ゴツッ', -12, -46, -6, 'paper', 1.05, 600);

    const finish = bell(t, FINAL_AT - 70, FINAL_AT, FINAL_AT + 300, FINAL_AT + 600);
    return {
      mouth: finish > 0.3 ? [0.9, 0.1] : amount > 0.5 ? [0.16, 0] : dizzy > 0.3 ? [0.3, 0.6] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The serve that kicks up off the court, and the smash that leaves a crater.
// ─────────────────────────────────────────────────────────────────────────────

const SERVE_MS = 7_600;
/** Its baseline, stepped back from home; the net, the receiver and the far court out to the right. */
const SRV_X = -30;
const T_NET_X = 80;
const RECV_X = 186;
const RECV_SIZE = 0.8;
/** The ball's size once it is hit: drawn large enough to follow across the whole court. */
const BALL_BIG = 1.6;
const BALL_R = 3.8 * BALL_BIG;
const S_TIP_FROM = 450;
const S_BOUNCE_FROM = 1_100;
const S_BOUNCE_TO = 1_800;
const S_TOSS_FROM = 1_900;
const S_SERVE_AT = 2_700;
/** The toss peaks this long after it leaves the hand, and falls a little onto the strings. */
const TOSS_PEAK_S = 0.6;
const S_LAND_AT = 3_130;
const S_KICK_TO = 3_330;
const S_GONE_AT = 3_640;
const TWIRL_FROM = 3_780;
const TWIRL_TO = 4_180;
const LOB_AT = 4_300;
const JUMP_FROM = 4_640;
const SMASH_AT = 5_000;
const CRATER_AT = 5_070;
/** The hit-stop at the crater. */
const CRATER_STOP = 80;
const BLOWN_AT = CRATER_AT + CRATER_STOP;
const SMASH_LAND = 5_380;
const CAP_PUSH = 6_300;
const S_HOME_FROM = 6_850;
const S_HOME_TO = 7_350;
/** Where the serve lands in the far service box; where the kick is headed (the receiver's face, and on past it). */
const BOUNCE_X = 142;
const KICK_X = 182;
const KICK_Y = -24;
const CRATER_X = 158;
/** How high it jumps for the smash, and the pull on the way up and down. */
const JUMP_H = 34;
const JUMP_UP_G = (2 * JUMP_H) / ((SMASH_AT - JUMP_FROM) / 1_000) ** 2;
const JUMP_DOWN_G = (2 * JUMP_H) / ((SMASH_LAND - SMASH_AT) / 1_000) ** 2;

/** The racket head's centre, from the hand, for a racket turned `rot` degrees (0 is head up). */
const headX = (rot: number): number => 24 * Math.sin(rot / DEG);
const headY = (rot: number): number => -24 * Math.cos(rot / DEG);
/** The racket hand at the serve and at the smash, relative to the body, and the racket's turn there. */
const SERVE_HAND_X = 12;
const SERVE_HAND_Y = -46;
const SERVE_ROT = 375;
const SMASH_HAND_X = 14;
const SMASH_HAND_Y = -46;
const SMASH_ROT = 1_455;
/** Where the strings meet the ball, in the world, for the serve and the smash. */
const SERVE_HIT_X = SRV_X + SERVE_HAND_X + headX(SERVE_ROT);
const SERVE_HIT_Y = -6 + SERVE_HAND_Y + headY(SERVE_ROT);
const SMASH_HIT_X = SRV_X + SMASH_HAND_X + headX(SMASH_ROT);
const SMASH_HIT_Y = -JUMP_H + SMASH_HAND_Y + headY(SMASH_ROT);
/** The toss: thrown up from the left hand so that it peaks, hangs, and drops onto the strings at the serve. */
const TOSS_X0 = SRV_X - 12;
const TOSS_Y0 = -4;
const TOSS_S = (S_SERVE_AT - S_TOSS_FROM) / 1_000;
const TOSS_G = (SERVE_HIT_Y - TOSS_Y0) / (TOSS_S * (0.5 * TOSS_S - TOSS_PEAK_S));
const TOSS_VY = -TOSS_G * TOSS_PEAK_S;
const TOSS_VX = (SERVE_HIT_X - TOSS_X0) / TOSS_S;

/** Its body: back to the baseline, a hop into the serve, a jump for the smash, home again. */
const SERVE_BODY = { x: 0, y: 0 };
function servePlace(e: number): typeof SERVE_BODY {
  const steps = smoothstep(0, 600, e);
  let x = lerp(0, SRV_X, steps);
  let y = -2.4 * Math.abs(Math.sin(steps * Math.PI * 2)) * (steps > 0 && steps < 1 ? 1 : 0);
  // The serve: up onto its toes and into it.
  y -= 6 * bell(e, S_SERVE_AT - 80, S_SERVE_AT, S_SERVE_AT + 100, S_SERVE_AT + 260);
  // The smash: a dip, then up after the lob and down again.
  y += 4 * bell(e, JUMP_FROM - 130, JUMP_FROM - 50, JUMP_FROM - 15, JUMP_FROM + 10);
  if (e > JUMP_FROM && e < SMASH_LAND) {
    const s = (e - SMASH_AT) / 1_000;
    y = Math.min(0, -JUMP_H + 0.5 * (s < 0 ? JUMP_UP_G : JUMP_DOWN_G) * s * s);
  }
  // Two hops home.
  const home = smoothstep(S_HOME_FROM, S_HOME_TO, e);
  x = lerp(x, 0, home);
  y -= 5 * Math.abs(Math.sin(home * Math.PI * 2)) * (home > 0 && home < 1 ? 1 : 0);
  SERVE_BODY.x = x;
  SERVE_BODY.y = y;
  return SERVE_BODY;
}

/** The racket hand and the racket's turn, in degrees (0 is head up, a full turn on for every twirl). */
const RACKET = { x: 0, y: 0, rot: 0 };
/** Move the racket hand `w` of the way toward a pose. */
function racketTo(w: number, x: number, y: number, rot: number): void {
  RACKET.x = lerp(RACKET.x, x, w);
  RACKET.y = lerp(RACKET.y, y, w);
  RACKET.rot = lerp(RACKET.rot, rot, w);
}
function racketAt(e: number): typeof RACKET {
  RACKET.x = 22;
  RACKET.y = 6;
  RACKET.rot = 25;
  // The toss: the hand back by its shoulder, the racket dropped down behind its back.
  racketTo(smoothstep(S_TOSS_FROM, S_TOSS_FROM + 450, e), 25, -22, 150);
  // Up and over to meet the ball at the top, brushing up its back; on across; back in hand.
  racketTo(smoothstep(S_SERVE_AT - 110, S_SERVE_AT, e), SERVE_HAND_X, SERVE_HAND_Y, SERVE_ROT);
  racketTo(smoothstep(S_SERVE_AT, S_SERVE_AT + 150, e), 2, 14, 520);
  racketTo(smoothstep(S_SERVE_AT + 300, S_SERVE_AT + 700, e), 22, 6, 385);
  // A twirl of the racket, pleased with itself.
  RACKET.rot += 720 * smoothstep(TWIRL_FROM, TWIRL_TO, e);
  // The smash: wound back behind its head, then over and down through the ball.
  racketTo(smoothstep(JUMP_FROM - 150, JUMP_FROM + 220, e), 25, -24, 1_230);
  racketTo(smoothstep(SMASH_AT - 90, SMASH_AT, e), SMASH_HAND_X, SMASH_HAND_Y, SMASH_ROT);
  racketTo(smoothstep(SMASH_AT, SMASH_AT + 140, e), 4, 14, 1_625);
  racketTo(smoothstep(SMASH_LAND, SMASH_LAND + 420, e), 22, 6, 1_465);
  return RACKET;
}

/** The served ball in the world: the corkscrew over the net, the bounce, the kick up at the face and away. */
const SERVED = { x: 0, y: 0, size: 1 };
const SERVED_ARC = { x: 0, y: 0 };
function servedBall(e: number): typeof SERVED {
  SERVED.size = 1;
  if (e < S_LAND_AT) {
    const u = lin(S_SERVE_AT, S_LAND_AT, e);
    arcAt(u, SERVE_HIT_X, SERVE_HIT_Y, BOUNCE_X, GROUND - BALL_R, 30, SERVED_ARC);
    // The corkscrew: it winds round its own line, swelling and shrinking as it turns toward us and away.
    const turn = u * Math.PI * 6;
    SERVED.x = SERVED_ARC.x + 2 * Math.cos(turn);
    SERVED.y = SERVED_ARC.y + 5.5 * Math.sin(turn) * (0.4 + 0.6 * u);
    SERVED.size = 1 + 0.22 * Math.cos(turn);
  } else if (e < S_KICK_TO) {
    // The kick: up off the court at an angle no ball should take, straight at the face.
    const u = 1 - (1 - lin(S_LAND_AT, S_KICK_TO, e)) ** 1.3;
    SERVED.x = lerp(BOUNCE_X, KICK_X, u);
    SERVED.y = lerp(GROUND - BALL_R, KICK_Y, u);
  } else {
    // And on, up past the ducked head and out of the court.
    const u = lin(S_KICK_TO, S_GONE_AT, e);
    SERVED.x = lerp(KICK_X, KICK_X + 36, u);
    SERVED.y = lerp(KICK_Y, KICK_Y - 130, u);
  }
  return SERVED;
}

const RECV_FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const RECV_TOSS: Toss = { x: RECV_X, y: GROUND, vx: 110, vy: -230, gravity: 820, floor: GROUND, bounce: 0.3, grip: 0.5 };
const CAP_VY = -240;
const CAP_G = 700;
const CAP_Y0 = -JUMP_H - 13.5;
/** When the cap, blown off at the smash, comes back down onto its head (over its eyes). */
const CAP_DOWN_S = (-CAP_VY + Math.sqrt(CAP_VY * CAP_VY + 2 * CAP_G * (-5.5 - CAP_Y0))) / CAP_G;
const CAP_LAND = SMASH_AT + CAP_DOWN_S * 1_000;
const LOB_ARC = { x: 0, y: 0 };

/**
 * The kicking serve. A white cap; it steps back to the baseline, tips the
 * brim, bounces the ball twice. Close and low: the toss, the racket dropped
 * down its back, the ball hanging at the top. Up and over: wide, the whole
 * court at once, and the ball corkscrews over the net, lands, and kicks up
 * at an impossible angle straight at the receiver's face; the receiver jerks
 * back just in time. Back to it: a twirl of the racket. The receiver pops up
 * a lob; it jumps, points, and smashes it down so hard it punches a smoking
 * crater in the court and blows the receiver over. Its own cap, flicked off
 * by the smash, drops back down over its eyes. Pushed up: cool as anything.
 */
const kickingTennisServe: SuperpowerDef = {
  title: 'Kicking Tennis Serve',
  costume: { body: 'poloShirt' },
  ms: SERVE_MS,
  pose(p, { e, k }) {
    const at = servePlace(e);
    p.x += at.x * k;
    p.y += at.y * k;
    const tip = bell(e, S_TIP_FROM, S_TIP_FROM + 200, S_TIP_FROM + 450, S_TIP_FROM + 650);
    const bounce = bell(e, S_BOUNCE_FROM - 100, S_BOUNCE_FROM, S_BOUNCE_TO, S_BOUNCE_TO + 100);
    const toss = bell(e, S_TOSS_FROM, S_TOSS_FROM + 250, S_SERVE_AT - 100, S_SERVE_AT);
    const hold = bell(e, S_SERVE_AT - 500, S_SERVE_AT - 400, S_SERVE_AT - 100, S_SERVE_AT);
    const hit = bell(e, S_SERVE_AT - 100, S_SERVE_AT, S_SERVE_AT + 120, S_SERVE_AT + 300);
    const watch = bell(e, S_SERVE_AT + 60, S_SERVE_AT + 200, TWIRL_FROM - 100, TWIRL_FROM);
    const smug = bell(e, TWIRL_FROM - 100, TWIRL_FROM + 50, LOB_AT - 50, LOB_AT + 60);
    const lob = bell(e, LOB_AT, LOB_AT + 100, SMASH_AT - 100, SMASH_AT);
    const smash = bell(e, SMASH_AT - 90, SMASH_AT, SMASH_AT + 150, SMASH_AT + 350);
    const land = bell(e, SMASH_LAND - 10, SMASH_LAND + 30, SMASH_LAND + 90, SMASH_LAND + 260);
    const capUp = bell(e, SMASH_AT + 120, SMASH_AT + 250, CAP_LAND - 60, CAP_LAND);
    const blind = bell(e, CAP_LAND - 20, CAP_LAND + 30, CAP_PUSH + 60, CAP_PUSH + 160);
    const cool = bell(e, CAP_PUSH + 120, CAP_PUSH + 260, S_HOME_FROM, S_HOME_TO);
    // Cool: flat lids nearly all the way through.
    blend(p, halfLid, (1 - Math.max(capUp, blind, smash, hit)) * k);
    p.gazeX = lerp(p.gazeX, -0.25, tip * k);
    p.gazeY = lerp(p.gazeY, 0.3, tip * k);
    p.gazeX = lerp(p.gazeX, -0.4, bounce * k);
    p.gazeY = lerp(p.gazeY, 0.8, bounce * k);
    // The toss: leaning back, eyes up on the ball, utterly still at the top.
    p.rot -= 10 * toss * k;
    p.gazeX = lerp(p.gazeX, 0.15, toss * k);
    p.gazeY = lerp(p.gazeY, -1, toss * k);
    blend(p, fierce, hold * k);
    // The serve: up, stretched, turned into it.
    p.stretch += 0.12 * hit * k;
    p.rot += 18 * hit * k;
    // Watching it go, far across the court.
    p.gazeX = lerp(p.gazeX, 1, watch * k);
    p.gazeY = lerp(p.gazeY, -0.1, watch * k);
    // A sidelong look at whoever is watching.
    p.gazeX = lerp(p.gazeX, -0.5, smug * k);
    p.gazeY = lerp(p.gazeY, 0.1, smug * k);
    p.blush = Math.max(p.blush * (1 - smug), 0.25 * smug * k);
    // Up after the lob, eyes on it, then down through it.
    p.gazeX = lerp(p.gazeX, 0.9, lob * k);
    p.gazeY = lerp(p.gazeY, -0.8, lob * k);
    blend(p, fierce, Math.max(lob, smash) * k);
    p.stretch += 0.1 * bell(e, JUMP_FROM, JUMP_FROM + 60, SMASH_AT - 150, SMASH_AT) * k;
    p.rot -= 10 * bell(e, JUMP_FROM + 100, SMASH_AT - 150, SMASH_AT - 60, SMASH_AT) * k;
    p.rot += 16 * smash * k;
    p.gazeX = lerp(p.gazeX, 0.9, smash * k);
    p.gazeY = lerp(p.gazeY, 0.4, smash * k);
    p.stretch -= 0.2 * land * k;
    // Its cap gone up: eyes round, following it up and back down.
    blend(p, round, capUp * k);
    const capS = (e - SMASH_AT) / 1_000;
    const capY = CAP_Y0 + CAP_VY * capS + 0.5 * CAP_G * capS * capS;
    p.gazeX = lerp(p.gazeX, 0, capUp * k);
    p.gazeY = lerp(p.gazeY, clamp((capY + 30) / 60, -1, 0.2), capUp * k);
    p.blush = Math.max(p.blush, 0.55 * blind * k);
    // Pushed back up: cool again, a glance at whoever is watching.
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, -0.45, cool * k);
    p.gazeY = lerp(p.gazeY, 0.05, cool * k);
  },
  stage(kit) {
    const { e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const groundY = GROUND - by;
    const world = smoothstep(0, 350, e) * (1 - smoothstep(SERVE_MS - 700, SERVE_MS - 260, e));
    const stopped = e >= CRATER_AT && e < BLOWN_AT;

    // ── The camera: medium on the baseline, close on the toss, cut wide on the serve's flash for the whole court,
    // in for the twirl, out again (server and crater both in frame) for the lob and smash, in to it for the cap.
    if (e < 1_750) {
      kit.camera(0.82, -6);
    } else if (e < S_SERVE_AT) {
      const u = smoothstep(1_750, S_SERVE_AT, e);
      kit.camera(lerp(1.02, 1.2, u), SRV_X + 6, 0, -3 * u);
    } else if (e < S_GONE_AT) {
      kit.camera(0.45, 80, 0, 3 * Math.exp(-(e - S_SERVE_AT) / 400));
      if (kit.once('cutServe', S_SERVE_AT / SERVE_MS)) kit.cut();
    } else if (e < LOB_AT - 50) {
      // Slowly in on it for the twirl.
      const u = smoothstep(S_GONE_AT, TWIRL_TO, e);
      kit.camera(lerp(0.45, 0.58, u), lerp(80, 16, u));
    } else if (e < 5_450) {
      // Out again for the lob, the jump and the smash: the server and the far court in one picture.
      const u = smoothstep(LOB_AT - 50, JUMP_FROM + 60, e);
      kit.camera(lerp(0.58, 0.46, u), lerp(16, 54, u), 0, -4 * (e > BLOWN_AT ? Math.exp(-(e - BLOWN_AT) / 300) : 0));
    } else {
      // Slowly back in to it, then home.
      const back = smoothstep(5_450, 6_150, e);
      const home = smoothstep(S_HOME_FROM, SERVE_MS - 150, e);
      kit.camera(lerp(lerp(0.46, 0.86, back), 1, home), lerp(lerp(54, SRV_X + 12, back), 0, home));
    }

    // ── The court: the floor, the net, the crater once it is made.
    const craterOn = smoothstep(CRATER_AT, CRATER_AT + 40, e);
    if (world > 0.01) {
      kit.back('p22TCourt', -bx, groundY, 0, 1, world);
      kit.back('p22TNet', T_NET_X - bx, groundY, 0, 1, world);
      if (craterOn > 0.01) kit.back('p22Crater', CRATER_X - bx, groundY, 0, 0.7 + 0.3 * smoothstep(CRATER_AT, BLOWN_AT + 60, e), world * craterOn);
    }
    groundShadow(kit, world);

    // ── The receiver: on its toes, jerking back from the kick, popping up a lob, blown over by the smash.
    if (world > 0.01) {
      const duck = bell(e, S_LAND_AT + 60, S_LAND_AT + 170, S_GONE_AT + 200, S_GONE_AT + 500);
      let rx = RECV_X;
      let ry = GROUND - 1.5 * Math.abs(Math.sin(e / 140)) * (e < S_LAND_AT ? 1 : 0);
      let rrot = 24 * duck;
      if (e >= BLOWN_AT) {
        const f = tossAt((e - BLOWN_AT) / 1_000, RECV_TOSS, RECV_FLIGHT);
        const lie = smoothstep(BLOWN_AT, BLOWN_AT + 420, e);
        rx = f.x;
        ry = f.y - 15 * lie;
        rrot = 95 * lie;
      }
      kit.back('p22Receiver', rx - bx, ry - by, rrot, RECV_SIZE, world, 1 - 0.12 * duck);
      // Its racket: ready, then up under the lob; flung up with it by the blast.
      const swingUp = smoothstep(LOB_AT - 90, LOB_AT + 40, e) * (1 - smoothstep(LOB_AT + 300, LOB_AT + 600, e));
      const rr = rrot / DEG;
      kit.back('p22Racket', rx - 24 * Math.cos(rr) + 20 * Math.sin(rr) - bx, ry - 24 * Math.sin(rr) - 20 * Math.cos(rr) - by, lerp(-35, 45, swingUp) + rrot, 0.6, world);
    }

    // ── The racket in its right hand, and the arc of each swing.
    const racket = racketAt(e);
    const racketOn = smoothstep(0, 300, e) * (1 - smoothstep(SERVE_MS - 650, SERVE_MS - 260, e));
    kit.front('p22Racket', racket.x - 1.2 * Math.sin(racket.rot / DEG), racket.y + 1.2 * Math.cos(racket.rot / DEG), racket.rot, 1, racketOn);
    const arc = bell(e, S_SERVE_AT - 40, S_SERVE_AT, S_SERVE_AT + 50, S_SERVE_AT + 170) + bell(e, SMASH_AT - 40, SMASH_AT, SMASH_AT + 50, SMASH_AT + 170);
    if (arc > 0.01) kit.front('p22Swing', racket.x - 4, racket.y - 6, -100, 0.95, arc * 0.85, -1);

    // ── The left hand: tips the cap, bounces the ball, tosses it and points at it, points at the lob, pushes the cap up.
    const head = eyesMid(kit);
    let lx = -22;
    let ly = 9;
    const tip = bell(e, S_TIP_FROM, S_TIP_FROM + 200, S_TIP_FROM + 450, S_TIP_FROM + 650);
    lx = lerp(lx, head.x - 6, tip);
    ly = lerp(ly, head.y - 14, tip);
    const bouncing = bell(e, S_BOUNCE_FROM - 100, S_BOUNCE_FROM, S_BOUNCE_TO, S_BOUNCE_TO + 100);
    const h = Math.abs(Math.sin(lin(S_BOUNCE_FROM, S_BOUNCE_TO, e) * Math.PI * 2));
    lx = lerp(lx, -33, bouncing);
    ly = lerp(ly, 6 - 3 * h, bouncing);
    const tossing = bell(e, S_TOSS_FROM - 60, S_TOSS_FROM, S_TOSS_FROM + 40, S_TOSS_FROM + 260);
    lx = lerp(lx, TOSS_X0 - SRV_X, tossing);
    ly = lerp(ly, TOSS_Y0, tossing);
    const point = bell(e, S_TOSS_FROM + 40, S_TOSS_FROM + 300, S_SERVE_AT - 80, S_SERVE_AT + 60) + bell(e, LOB_AT + 150, LOB_AT + 350, SMASH_AT - 80, SMASH_AT + 40);
    lx = lerp(lx, -6, point);
    ly = lerp(ly, -40, point);
    const push = bell(e, CAP_PUSH - 150, CAP_PUSH, CAP_PUSH + 120, CAP_PUSH + 300) + bell(e, CAP_PUSH + 450, CAP_PUSH + 600, CAP_PUSH + 750, CAP_PUSH + 900);
    lx = lerp(lx, head.x - 4, push);
    ly = lerp(ly, head.y - 9, push);
    kit.hand(lx, ly);
    kit.hand(racket.x, racket.y);

    // ── The ball.
    const spin = e * 0.9;
    if (e >= S_BOUNCE_FROM - 100 && e < S_TOSS_FROM) {
      // Bounced on the court twice, under the hand.
      const on = smoothstep(S_BOUNCE_FROM - 100, S_BOUNCE_FROM, e);
      kit.front('p22Tball', lx, lerp(ly + 6, groundY - 4.2, 1 - h), spin, 1.1, on);
    } else if (e >= S_TOSS_FROM && e < S_SERVE_AT) {
      // The toss: up out of the hand, slowing to hang at the top, falling onto the strings.
      const s = (e - S_TOSS_FROM) / 1_000;
      kit.front('p22Tball', TOSS_X0 + TOSS_VX * s - bx, TOSS_Y0 + TOSS_VY * s + 0.5 * TOSS_G * s * s - by, spin, 1.1, 1);
    } else if (e >= S_SERVE_AT && e < S_GONE_AT) {
      // The corkscrew, with a ribbon of light wound round its line.
      const fade = 1 - smoothstep(S_GONE_AT - 120, S_GONE_AT, e);
      for (let i = 6; i >= 1; i--) {
        const then = e - 22 * i;
        if (then < S_SERVE_AT) continue;
        const b = servedBall(then);
        kit.front('p22TwistMote', b.x - bx, b.y - by, 0, 1.5 * b.size * (1 - i / 9), fade * (1 - i / 7.5));
      }
      const b = servedBall(e);
      if (e >= S_LAND_AT && e < S_KICK_TO + 60) {
        const heading = Math.atan2(KICK_Y - GROUND, KICK_X - BOUNCE_X) * DEG;
        kit.front('p22TStreak', b.x - bx, b.y - by, heading + 180, 0.5, 0.8 * (1 - smoothstep(S_KICK_TO - 40, S_KICK_TO + 60, e)), 0.8);
      }
      kit.front('p22TGlow', b.x - bx, b.y - by, 0, b.size * 1.2, fade);
      kit.front('p22Tball', b.x - bx, b.y - by, spin * 3, BALL_BIG * b.size, fade);
    } else if (e >= LOB_AT && e < SMASH_AT) {
      // The receiver's feeble lob, floating up and back.
      const lob = arcAt(lin(LOB_AT, SMASH_AT, e), RECV_X - 12, -2, SMASH_HIT_X, SMASH_HIT_Y, 70, LOB_ARC);
      kit.front('p22TGlow', lob.x - bx, lob.y - by, 0, 0.9, 0.7);
      kit.front('p22Tball', lob.x - bx, lob.y - by, spin, BALL_BIG, 1);
    } else if (e >= SMASH_AT && e < CRATER_AT) {
      // Smashed: a streak of light straight down into the far court.
      const u = lin(SMASH_AT, CRATER_AT, e);
      const dx = CRATER_X - SMASH_HIT_X;
      const dy = GROUND - 4 - SMASH_HIT_Y;
      kit.front('p22TStreak', lerp(SMASH_HIT_X, CRATER_X, u) - 58 * Math.cos(Math.atan2(dy, dx)) - bx, lerp(SMASH_HIT_Y, GROUND - 4, u) - 58 * Math.sin(Math.atan2(dy, dx)) - by, Math.atan2(dy, dx) * DEG, 1, 1, clamp(Math.hypot(dx, dy) * u / 58, 0.3, 2.6));
    } else if (e >= CRATER_AT) {
      // Stuck in the crater, still spinning, still glowing.
      const on = 1 - smoothstep(6_200, 6_600, e);
      const calm = 1 - lin(CRATER_AT, 6_000, e);
      if (on > 0.01) {
        kit.front('p22TGlow', CRATER_X - bx, groundY - 3, 0, 1.3 * calm, on * calm);
        kit.front('p22Tball', CRATER_X - bx, groundY - 3, (e - CRATER_AT) * 2 * calm, BALL_BIG, on);
      }
    }

    // ── The cap: on its head; flicked off by the smash, up, and back down over its eyes; pushed up again.
    const capOn = smoothstep(0, 300, e) * (1 - smoothstep(SERVE_MS - 650, SERVE_MS - 260, e));
    let cx = head.x;
    let cy = head.y - 11.5 - 2 * tip;
    let crot = -4 * tip;
    if (e >= SMASH_AT + 40 && e < CAP_LAND) {
      const s = (e - SMASH_AT) / 1_000;
      cx = head.x + 3 * Math.sin(s * 9);
      cy = CAP_Y0 + CAP_VY * s + 0.5 * CAP_G * s * s - by;
      crot = 720 * (s / CAP_DOWN_S);
    } else if (e >= CAP_LAND) {
      const up = smoothstep(CAP_PUSH, CAP_PUSH + 140, e);
      cy = head.y - lerp(3, 11.5, up) - 2 * bell(e, CAP_PUSH + 450, CAP_PUSH + 600, CAP_PUSH + 750, CAP_PUSH + 900);
      crot = lerp(8, 0, up) + 6 * springAt((e - CAP_LAND) / 1_000, 4, 6) * (1 - up);
    }
    kit.front('p22Cap', cx, cy, crot, 1, capOn);

    // ── Beats.
    kit.flash(e >= S_SERVE_AT - 10 && e < S_SERVE_AT + 30 ? 0.8 : 0);
    if (kit.once('serve', S_SERVE_AT / SERVE_MS)) {
      kit.jolt(3);
      kit.shout('スパァンッ', SERVE_HIT_X - bx + 24, SERVE_HIT_Y - by - 20, -10, 'paper', 1.5, 800);
      kit.spawn({ kind: 'spark', life: 320, x: SERVE_HIT_X - bx, y: SERVE_HIT_Y - by, scale0: 1.8, scale1: 0.3, spin: 200 });
      kit.spawn({ kind: 'shockRing', life: 300, x: SERVE_HIT_X - bx, y: SERVE_HIT_Y - by, scale0: 0.2, scale1: 0.8 });
    }
    if (kit.once('twist', 2_880 / SERVE_MS)) kit.shout('ギュルルル', 112 - bx, -78 - by, 6, 'fxGold', 2, 900);
    if (kit.once('kickup', S_LAND_AT / SERVE_MS)) {
      kit.jolt(2);
      kit.shout('ギュンッ!', BOUNCE_X - bx - 30, groundY - 66, -8, 'fxGold', 1.9, 800);
      for (let i = 0; i < 2; i++) kit.spawn({ kind: 'dust', life: 600, x: BOUNCE_X - bx, y: groundY - 2, vx: i === 0 ? -50 : 50, vy: -10, drag: 3.5, scale0: 1.6, scale1: 3.4 });
    }
    if (kit.once('flinch', (S_LAND_AT + 200) / SERVE_MS)) {
      kit.shout('ひっ', RECV_X - bx + 10, -40 - by, 10, 'paper', 1.4, 700);
      kit.spawn({ kind: 'drop', life: 800, x: RECV_X - bx + 14, y: -2 - by, vx: 20, vy: -30, gravity: 200, scale0: 1.2, scale1: 1.2 });
    }
    if (kit.once('twirl', (TWIRL_FROM + 60) / SERVE_MS)) kit.shout('クルッ', 30, -44, 8, 'paper', 1.1, 600);
    if (kit.once('lob', LOB_AT / SERVE_MS)) kit.shout('ポーン', RECV_X - bx - 30, -50 - by, 8, 'paper', 1.5, 700);
    kit.flash(e >= SMASH_AT - 10 && e < SMASH_AT + 40 ? 0.9 : 0);
    if (kit.once('smash', SMASH_AT / SERVE_MS)) {
      kit.shout('ドッ', SMASH_HIT_X - bx + 14, SMASH_HIT_Y - by - 14, 10, 'paper', 1.5, 500);
      kit.jolt(3);
      kit.spawn({ kind: 'spark', life: 300, x: SMASH_HIT_X - bx, y: SMASH_HIT_Y - by, scale0: 2, scale1: 0.3, spin: 200 });
    }
    if (stopped) {
      kit.back('veilWhite', CRATER_X - bx, groundY - 10, 0, 0.5, 0.7);
      kit.front('p22Burst', CRATER_X - bx, groundY - 6, e / 2, 2, 1);
    }
    if (kit.once('crater', BLOWN_AT / SERVE_MS)) {
      kit.jolt(9);
      kit.shout('ドゴォォン!!', CRATER_X - bx - 30, groundY - 84, -8, 'fxOrange', 1.8, 1_100);
      kit.spawn({ kind: 'shockRing', life: 520, x: CRATER_X - bx, y: groundY - 4, scale0: 0.4, scale1: 2.4 });
      // The court breaks up: chunks thrown out, falling and lying where they land.
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'pebble', life: 2_400, x: CRATER_X - bx + side * (6 + 6 * kit.random()), y: groundY - 4, vx: side * (40 + 120 * kit.random()), vy: -(150 + 170 * kit.random()), gravity: 600, floor: groundY, bounce: 0.38, scale0: 1.1 + 0.8 * kit.random(), scale1: 1, spin: side * (200 + 300 * kit.random()) });
      }
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'smokePuff', life: 1_600, x: CRATER_X - bx - 18 + 12 * i, y: groundY - 8, vx: -12 + 8 * i, vy: -26, drag: 1.2, scale0: 0.8, scale1: 1.8 });
    }
    if (e > BLOWN_AT + 200 && e < 6_000 && kit.every(220)) kit.spawn({ kind: 'smokePuff', life: 1_200, x: CRATER_X - bx + 6 * (kit.random() - 0.5), y: groundY - 6, vy: -22, scale0: 0.4, scale1: 1.1 });
    if (kit.once('landSmash', SMASH_LAND / SERVE_MS)) {
      kit.spawn({ kind: 'dust', life: 600, x: -12, y: groundY - 2, vx: -40, drag: 4, scale0: 1.4, scale1: 3 });
      kit.spawn({ kind: 'dust', life: 600, x: 12, y: groundY - 2, vx: 40, drag: 4, scale0: 1.4, scale1: 3 });
    }
    if (kit.once('capland', CAP_LAND / SERVE_MS)) kit.shout('ポスッ', -46, -46, -8, 'paper', 1.05, 600);
    if (kit.once('cool', (CAP_PUSH + 200) / SERVE_MS)) kit.shout('フッ', 34, -40, 8, 'paper', 1.1, 800);

    const yell = bell(e, SMASH_AT - 90, SMASH_AT, SMASH_AT + 150, SMASH_AT + 300);
    return {
      mouth: yell > 0.3 ? [0.8 * yell, 0.2] : e > SMASH_AT + 200 && e < CAP_LAND ? [0.4, 0] : e > CAP_PUSH + 150 && e < S_HOME_FROM ? [0.04, 0.75] : e > TWIRL_FROM && e < LOB_AT ? [0.04, 0.6] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The spin on ice.
// ─────────────────────────────────────────────────────────────────────────────

const SPIN_MS = 7_800;
/** Where it spins, where it lands the jump, where it strikes its final pose. */
const GLIDE_X0 = -130;
const SPIN_X = -20;
const JUMP_LAND_X = 36;
const POSE_X = 64;
const GLIDE_TO = 1_300;
const CAMEL_TO = 2_700;
const UPRIGHT_TO = 2_900;
const PULL_TO = 3_600;
const EXIT_FROM = 4_000;
const TAKEOFF = 4_160;
const LANDING = 4_760;
const GLIDE_OUT_TO = 5_300;
const POSE_FROM = 5_250;
const BOW_FROM = 6_050;
const ROSE_FROM = 6_250;
const ROSE_BONK = 6_850;
const ROSE_HELD = 7_050;
const SPIN_HOME_FROM = 7_150;
/** How high the jump goes, and its turns in the air. */
const SPIN_JUMP_H = 52;
const AIR_TURNS = 4;

/** Turns a second through the spin: a slow camel, then faster and faster as the hands come in and go up. */
function spinRate(ms: number): number {
  if (ms < GLIDE_TO) return 0;
  if (ms < CAMEL_TO) return lerp(1, 1.5, lin(GLIDE_TO, CAMEL_TO, ms));
  if (ms < UPRIGHT_TO) return lerp(1.5, 2, lin(CAMEL_TO, UPRIGHT_TO, ms));
  if (ms < PULL_TO) return lerp(2, 4.2, lin(UPRIGHT_TO, PULL_TO, ms) ** 1.3);
  return lerp(4.2, 5.4, lin(PULL_TO, EXIT_FROM, ms));
}
/** Whole turns made by each 10 ms of the move, added up once. */
const TURN_TABLE: number[] = [];
(() => {
  let turns = 0;
  for (let ms = 0; ms <= EXIT_FROM; ms += 10) {
    TURN_TABLE.push(turns);
    turns += spinRate(ms + 5) * 0.01;
  }
})();
const SPUN = TURN_TABLE[TURN_TABLE.length - 1] ?? 0;
/** It comes out of the spin facing front, ready to jump. */
const EXIT_TURNS = Math.ceil(SPUN + 0.35);

/** How far round it has turned, in whole turns. */
function turnsAt(ms: number): number {
  if (ms <= EXIT_FROM) {
    const i = Math.max(0, ms / 10);
    const a = Math.floor(i);
    const lo = TURN_TABLE[Math.min(a, TURN_TABLE.length - 1)] ?? 0;
    const hi = TURN_TABLE[Math.min(a + 1, TURN_TABLE.length - 1)] ?? lo;
    return lerp(lo, hi, i - a);
  }
  if (ms <= TAKEOFF) {
    const u = lin(EXIT_FROM, TAKEOFF, ms);
    return lerp(SPUN, EXIT_TURNS, 1 - (1 - u) * (1 - u));
  }
  if (ms <= LANDING) return EXIT_TURNS + AIR_TURNS * lin(TAKEOFF, LANDING, ms);
  return EXIT_TURNS + AIR_TURNS;
}
/** Turns a second right now, near enough. */
const turnRate = (ms: number): number => (turnsAt(ms + 8) - turnsAt(ms - 8)) / 0.016;

/** The drawing for each eighth of a turn. */
const TURN_FRAMES: readonly SpriteKind[] = ['buddy', 'p22Turn45', 'p22Turn90', 'p22TurnBack', 'p22TurnBack', 'p22TurnBack', 'p22Turn270', 'p22Turn315'];

/** Where its body is: gliding in, spinning on the spot, the jump, gliding out to its pose, home. */
const SPIN_BODY = { x: 0, y: 0 };
function spinPlace(e: number): typeof SPIN_BODY {
  let x = SPIN_X;
  let y = 0;
  if (e < GLIDE_TO) {
    const u = lin(0, GLIDE_TO, e);
    x = lerp(GLIDE_X0, SPIN_X, 1 - (1 - u) * (1 - u));
  } else if (e < TAKEOFF) {
    // A spin travels a hair, round a small circle.
    x = SPIN_X + 1.2 * Math.sin(turnsAt(e) * 0.7);
    y = 4 * bell(e, EXIT_FROM, EXIT_FROM + 100, TAKEOFF - 30, TAKEOFF);
  } else if (e < LANDING) {
    const u = lin(TAKEOFF, LANDING, e);
    x = lerp(SPIN_X, JUMP_LAND_X, u);
    y = -SPIN_JUMP_H * 4 * u * (1 - u);
  } else {
    const u = lin(LANDING, GLIDE_OUT_TO, e);
    x = lerp(JUMP_LAND_X, POSE_X, 1 - (1 - u) * (1 - u));
    // Home: one long easy glide back.
    x = lerp(x, 0, smoothstep(SPIN_HOME_FROM, SPIN_MS - 150, e));
  }
  SPIN_BODY.x = x;
  SPIN_BODY.y = y;
  return SPIN_BODY;
}

/** A skater's leg from the hip at (x, y), pointing `deg` degrees, `len` long, the skate on the end blade-down. */
function skateLeg(kit: SuperKit, front: boolean, x: number, y: number, deg: number, len: number, opacity: number, boot = 1): void {
  if (opacity < 0.01) return;
  const draw = front ? kit.front : kit.back;
  const a = deg / DEG;
  const left = Math.cos(a) < 0;
  draw('p22SkateShin', x, y, deg, 1, opacity, Math.max(0.05, len / 10));
  draw('p22SkateBoot', x + len * Math.cos(a), y + len * Math.sin(a), left ? deg - 180 : deg, 1.05, opacity, (left ? -1 : 1) * boot);
}

/** The same leg with a soft bend at the knee: the thigh along `deg`, the shin turned on by `bend` degrees. */
function skateLegBent(kit: SuperKit, front: boolean, x: number, y: number, deg: number, bend: number, len: number, opacity: number, boot = 1): void {
  if (opacity < 0.01) return;
  const draw = front ? kit.front : kit.back;
  const a = deg / DEG;
  const thigh = 0.5 * len;
  const kx = x + thigh * Math.cos(a);
  const ky = y + thigh * Math.sin(a);
  draw('p22SkateShin', x, y, deg, 1, opacity, Math.max(0.05, thigh / 10));
  skateLeg(kit, front, kx, ky, deg + bend, len - thigh, opacity, boot);
  draw('p22SkateKnee', kx, ky, 0, 1, opacity);
}

const ROSE_AT = { x: 0, y: 0, rot: 0 };
const ROSE_ARC = { x: 0, y: 0 };
/** The rose, thrown from the crowd off to the left: up in a long arc onto its head, a hop, into its hand. Relative to the body. */
function roseFlight(e: number, headX: number, headY: number, handX: number, handY: number): typeof ROSE_AT {
  if (e < ROSE_BONK) {
    const u = lin(ROSE_FROM, ROSE_BONK, e);
    arcAt(u, -170, 10, headX, headY, 110, ROSE_ARC);
    ROSE_AT.x = ROSE_ARC.x;
    ROSE_AT.y = ROSE_ARC.y;
    ROSE_AT.rot = 900 * u;
  } else {
    const u = lin(ROSE_BONK, ROSE_HELD, e);
    arcAt(u, headX, headY, handX, handY - 5, 16, ROSE_ARC);
    ROSE_AT.x = ROSE_ARC.x;
    ROSE_AT.y = ROSE_ARC.y;
    ROSE_AT.rot = 900 + 190 * u;
  }
  return ROSE_AT;
}

/**
 * The spin on ice. The arena goes dark but for one spotlight; it glides in
 * on one foot, the other leg stretched out behind, arms wide, eyes closed.
 * Into a spin: a camel first, body and free leg level and sweeping round
 * like the hand of a clock; then up, the hands drawn in to its chest and the
 * spin speeds and speeds, the hands rise overhead, and glitter spirals up off
 * it until it is a blur. Out of the spin, up into a jump, four turns in the
 * air, and landed on one foot, arms out, gliding away along a fresh line in
 * the ice. The final pose: one hand reaching out, the other on its heart. A
 * bow. A single rose is thrown from the crowd, lands on its head, and is
 * caught; it blushes.
 */
const glitterIceSpin: SuperpowerDef = {
  title: 'Glitter Ice Spin',
  costume: { body: 'petalDress' },
  ms: SPIN_MS,
  pose(p, { e, k }) {
    const at = spinPlace(e);
    p.x += at.x * k;
    p.y += at.y * k;
    const glide = bell(e, 0, 200, GLIDE_TO - 200, GLIDE_TO);
    const camel = bell(e, GLIDE_TO - 100, GLIDE_TO + 100, CAMEL_TO, UPRIGHT_TO);
    const fast = bell(e, UPRIGHT_TO, PULL_TO - 200, EXIT_FROM, TAKEOFF);
    const air = bell(e, TAKEOFF - 40, TAKEOFF + 60, LANDING - 60, LANDING);
    const land = bell(e, LANDING - 20, LANDING + 40, GLIDE_OUT_TO, GLIDE_OUT_TO + 150);
    const final = bell(e, POSE_FROM, POSE_FROM + 250, BOW_FROM - 50, BOW_FROM + 100);
    const bow = bell(e, BOW_FROM, BOW_FROM + 220, BOW_FROM + 420, BOW_FROM + 620);
    const bonk = bell(e, ROSE_BONK - 30, ROSE_BONK + 10, ROSE_BONK + 160, ROSE_BONK + 320);
    const held = bell(e, ROSE_HELD - 60, ROSE_HELD + 60, SPIN_MS - 300, SPIN_MS);
    // Gliding in: eyes closed in a smile, leaning back into it.
    blend(p, happy, Math.max(glide, fast * 0.8, land) * k);
    p.rot -= 6 * glide * k;
    // The camel: calm, lids low.
    blend(p, halfLid, camel * k);
    // In the air: eyes wide at the top.
    blend(p, wide, air * k);
    p.stretch += 0.1 * air * k;
    // The landing: squashed for a moment, then leaning out over the glide.
    const touch = bell(e, LANDING - 20, LANDING + 30, LANDING + 80, LANDING + 260);
    p.y += 4 * touch * k;
    p.stretch -= 0.16 * touch * k;
    p.rot -= 7 * land * k;
    // The final pose: eyes open and soft on the hand reaching out.
    blend(p, halfLid, 0.35 * final * k);
    p.gazeX = lerp(p.gazeX, 0.85, final * k);
    p.gazeY = lerp(p.gazeY, -0.4, final * k);
    p.rot += 5 * final * k;
    p.blush = Math.max(p.blush, 0.35 * final * k);
    // The bow: eyes shut, dipped low.
    blend(p, asleep, bow * k);
    p.y += 6 * bow * k;
    p.pear += 0.12 * bow * k;
    p.stretch -= 0.1 * bow * k;
    // Bonked by the rose; then holding it, blushing.
    blend(p, round, bonk * k);
    p.gazeY = lerp(p.gazeY, -1, bonk * k);
    p.stretch -= 0.1 * bell(e, ROSE_BONK - 20, ROSE_BONK, ROSE_BONK + 40, ROSE_BONK + 160) * k;
    blend(p, happy, held * (1 - bonk) * k);
    p.blush = Math.max(p.blush, 0.95 * held * k);
  },
  stage(kit) {
    const { e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const groundY = GROUND - by;
    const world = smoothstep(0, 350, e) * (1 - smoothstep(SPIN_MS - 700, SPIN_MS - 260, e));
    const turns = turnsAt(e);
    const rate = turnRate(e);
    const phase = turns * TAU;
    const camel = bell(e, GLIDE_TO - 100, GLIDE_TO + 100, CAMEL_TO, UPRIGHT_TO);
    const pull = smoothstep(UPRIGHT_TO, PULL_TO, e) * (1 - smoothstep(EXIT_FROM, TAKEOFF, e));
    const overhead = bell(e, PULL_TO - 100, PULL_TO + 200, EXIT_FROM, TAKEOFF);
    const spinning = smoothstep(GLIDE_TO - 60, GLIDE_TO, e) * (1 - smoothstep(LANDING - 10, LANDING + 40, e));
    const inAir = e > TAKEOFF && e < LANDING;
    const glide = bell(e, 0, 200, GLIDE_TO - 200, GLIDE_TO);
    const land = bell(e, LANDING - 20, LANDING + 40, GLIDE_OUT_TO, GLIDE_OUT_TO + 150);
    const final = bell(e, POSE_FROM, POSE_FROM + 250, BOW_FROM - 50, BOW_FROM + 100);
    const bow = bell(e, BOW_FROM, BOW_FROM + 220, BOW_FROM + 420, BOW_FROM + 620);
    const held = smoothstep(ROSE_HELD - 60, ROSE_HELD + 60, e);

    // ── The camera: wide on the glide in, medium on the camel, pushing in as the spin speeds up, a slow pull out
    // for the jump, slowly in on the pose, and slowly out again for the bow and the rose.
    if (e < GLIDE_TO) {
      kit.camera(lerp(1, 0.6, smoothstep(0, 800, e)), lerp(-70, -24, smoothstep(0, GLIDE_TO, e)));
    } else if (e < UPRIGHT_TO) {
      kit.camera(0.88, SPIN_X);
    } else if (e < EXIT_FROM - 250) {
      kit.camera(lerp(0.9, 1.18, smoothstep(UPRIGHT_TO, PULL_TO, e)), SPIN_X, 0, 2 * smoothstep(PULL_TO, EXIT_FROM, e));
    } else if (e < POSE_FROM - 100) {
      const out = smoothstep(EXIT_FROM - 250, TAKEOFF + 300, e);
      kit.camera(lerp(1.18, 0.64, out), lerp(SPIN_X, lerp(12, 34, smoothstep(TAKEOFF, POSE_FROM, e)), out), 0, 2 * (1 - out));
    } else if (e < BOW_FROM) {
      const into = smoothstep(POSE_FROM - 100, POSE_FROM + 600, e);
      kit.camera(lerp(0.64, lerp(1, 1.1, smoothstep(POSE_FROM, BOW_FROM, e)), into), lerp(34, POSE_X + 4, into));
    } else {
      const out = smoothstep(BOW_FROM, BOW_FROM + 750, e);
      const home = smoothstep(SPIN_HOME_FROM, SPIN_MS - 150, e);
      kit.camera(lerp(lerp(1.1, 0.82, out), 1, home), lerp(lerp(POSE_X + 4, POSE_X - 34, out), 0, home));
    }

    // ── The arena: dark but for the spotlight; the ice and the lines cut in it.
    const lightsDown = smoothstep(GLIDE_TO - 500, GLIDE_TO, e) * (1 - smoothstep(SPIN_HOME_FROM - 200, SPIN_HOME_FROM + 300, e));
    if (world > 0.01) {
      if (lightsDown > 0.01) {
        kit.back('veilDark', 0, -20, 0, 1.6, 0.55 * lightsDown);
        kit.back('p22SpotBeam', 0, groundY, 0, 1, world * lightsDown * (0.8 + 0.2 * Math.sin(e / 400)));
      }
      kit.back('p22Ice', -bx, groundY, 0, 1, world);
      kit.back('p22SpotPool', 0, groundY - 1, 0, 1, world * Math.max(0.35, lightsDown));
      // The line it glides in on, the rings it spins into the ice, the line it glides out on.
      const inTo = Math.min(bx, SPIN_X);
      kit.back('p22IceTrail', GLIDE_X0 - 40 - bx, groundY - 1.5, 0, 1, world * 0.9, (inTo - GLIDE_X0 + 40) / 100);
      if (e > GLIDE_TO) kit.back('p22SpinMark', SPIN_X - bx, groundY - 2, 0, 0.6 + 0.6 * smoothstep(GLIDE_TO, EXIT_FROM, e), world);
      if (e > LANDING) kit.back('p22IceTrail', JUMP_LAND_X - bx, groundY - 1, -1.5, 1, world * 0.9, (Math.min(bx, POSE_X) - JUMP_LAND_X) / 100 + 0.01);
    }

    // ── The skate it stands on, under whichever body is showing.
    kit.back('p22Skate', 3, 25, 0, 1.15, world);

    // ── The spin: the body itself gives way to a copy that can be turned round.
    if (spinning > 0.01) {
      kit.fade(1 - spinning);
      const frame = Math.floor((turns - Math.floor(turns)) * 8 + 0.5) % 8;
      const kind: SpriteKind = rate > 3.4 ? 'p22TurnBlur' : TURN_FRAMES[frame]!;
      // In the camel the body leans out level and sweeps round; upright it stands tall and narrow.
      const lean = 52 * Math.sin(phase) * camel;
      const tall = pull * (inAir ? 0 : 1) + (inAir ? 0.6 : 0);
      // The free leg, stretched out behind and level in the camel, swinging round with it.
      if (camel > 0.01) {
        // The leg points away from where the body leans: level, foreshortened as it swings toward us and away.
        const side = Math.sin(phase);
        const behind = Math.cos(phase) > 0;
        const deg = side > 0 ? 182 : -2;
        const hipX = -14 * side;
        const len = 8 + 40 * Math.abs(side);
        skateLegBent(kit, !behind, hipX, 6 + 4 * Math.abs(side), deg, (side > 0 ? 16 : -16) * Math.abs(side), len * camel, camel * spinning, Math.max(0.35, Math.abs(side)));
        kit.back(kind, 0, 0, lean, 1 + 0.05 * tall, spinning, 1 - 0.1 * tall);
      } else {
        kit.back(kind, 0, 0, 0, 1 + 0.05 * tall, spinning, 1 - 0.1 * tall);
      }
      if (rate > 2.8) kit.front('p22SpinRings', 0, 0, 0, 1 + 0.1 * overhead, Math.min(1, (rate - 2.8) / 1.2) * spinning, Math.floor(e / 50) % 2 === 0 ? 1 : -1);
      // Afterimages in the air.
      if (inAir) {
        for (let i = 1; i <= 3; i++) {
          const then = spinPlace(e - 45 * i);
          kit.back('p22TurnBlur', then.x - bx, then.y - by, 0, 1, (0.32 / i) * spinning);
        }
      }
    }

    // ── The skate under it, and the free leg out behind on the glides.
    const legBack = Math.max(glide, land);
    skateLeg(kit, false, -12, 10, 194 - 8 * land, 34, legBack);

    // ── Hands: wide on the glide; out level in the camel; drawn in, then up overhead; tucked in the air; out on the landing.
    let lx = -34;
    let ly = -8;
    let rx = 34;
    let ry = -8;
    const wideOut = Math.max(glide, camel);
    lx = lerp(lx, -32 * Math.cos(phase), camel);
    rx = lerp(rx, 32 * Math.cos(phase), camel);
    ly = lerp(ly, -4 + 4 * Math.sin(phase), camel);
    ry = lerp(ry, -4 - 4 * Math.sin(phase), camel);
    const reach = lerp(26, 9, pull);
    const orbit = pull * (1 - overhead);
    lx = lerp(lx, -reach * Math.cos(phase), orbit);
    rx = lerp(rx, reach * Math.cos(phase), orbit);
    ly = lerp(ly, 2 + 3 * Math.sin(phase), orbit);
    ry = lerp(ry, 2 - 3 * Math.sin(phase), orbit);
    lx = lerp(lx, -4 * Math.cos(phase) - 4, overhead);
    rx = lerp(rx, 4 * Math.cos(phase) + 4, overhead);
    ly = lerp(ly, -38, overhead);
    ry = lerp(ry, -38, overhead);
    const tuck = inAir ? 1 : 0;
    lx = lerp(lx, -9, tuck);
    rx = lerp(rx, 9, tuck);
    ly = lerp(ly, 4, tuck);
    ry = lerp(ry, 4, tuck);
    lx = lerp(lx, -38, land);
    ly = lerp(ly, -10, land);
    rx = lerp(rx, 34, land);
    ry = lerp(ry, -18, land);
    // The final pose: right hand reaching out, left on its heart.
    rx = lerp(rx, 38, final);
    ry = lerp(ry, -26, final);
    lx = lerp(lx, -6, final);
    ly = lerp(ly, 8, final);
    // The bow: the right hand sweeps down and across, the left stays on its heart.
    rx = lerp(rx, 18, bow);
    ry = lerp(ry, 16, bow);
    lx = lerp(lx, -6, bow);
    ly = lerp(ly, 10, bow);
    // After the bow, at its sides; then the rose in its right hand.
    const after = smoothstep(BOW_FROM + 420, BOW_FROM + 620, e) * (1 - held);
    lx = lerp(lx, -23, after);
    ly = lerp(ly, 10, after);
    rx = lerp(rx, 23, after);
    ry = lerp(ry, 10, after);
    rx = lerp(rx, 15, held);
    ry = lerp(ry, -4, held);
    lx = lerp(lx, -23, held);
    ly = lerp(ly, 10, held);
    void wideOut;
    kit.hand(lx, ly);
    kit.hand(rx, ry);
    // The reaching hand catches the light.
    if (final > 0.05) kit.front('p22Sparkle', rx + 4, ry - 3, e / 30, 0.8 + 0.1 * Math.sin(e / 90), final);

    // ── Glitter: spiralling up off it as the spin speeds up; drifting down on the final pose.
    if (pull > 0.2 && !inAir && kit.every(70)) {
      for (let i = 0; i < 2; i++) {
        const a = phase + i * Math.PI;
        const r = 18 + 10 * kit.random();
        kit.spawn({
          kind: kit.random() < 0.4 ? 'p22GlitterPink' : 'p22Glitter',
          life: 1_300,
          x: r * Math.cos(a),
          y: 10 - 30 * overhead - 8 * kit.random(),
          vx: -70 * Math.sin(a),
          vy: -40 - 50 * overhead - 20 * kit.random(),
          drag: 1.4,
          scale0: 1 + 0.6 * pull,
          scale1: 0.2,
          rot0: 90 * kit.random(),
          spin: 240,
        });
      }
    }
    if (overhead > 0.5 && kit.every(260)) {
      kit.spawn({ kind: 'p22Sparkle', life: 420, x: -30 + 60 * kit.random(), y: -50 + 50 * kit.random(), scale0: 0.4, scale1: 1.3, rot0: 0, spin: 60 });
    }
    if ((final > 0.3 || bow > 0.3) && kit.every(140)) {
      kit.spawn({ kind: kit.flip() > 0 ? 'p22Glitter' : 'p22GlitterPink', life: 1_600, x: -50 + 100 * kit.random(), y: -70, vy: 26, wobble: 5, wobbleRate: 3, scale0: 1, scale1: 0.4, spin: 120 });
    }

    // ── The rose.
    if (e > ROSE_FROM && world > 0.01) {
      const head = eyesMid(kit);
      const rose = e < ROSE_HELD ? roseFlight(e, head.x + 2, head.y - 30, rx, ry) : null;
      if (rose) kit.front('p22Rose', rose.x, rose.y, rose.rot, 1.6, 1);
      else kit.front('p22Rose', rx + 1, ry - 7, 12, 1.6, 1);
    }

    // ── Beats.
    if (kit.once('glide', 300 / SPIN_MS)) kit.shout('スゥーッ', -40, -46, -6, 'fxCyan', 1.5, 1_000);
    if (kit.once('camel', (GLIDE_TO + 200) / SPIN_MS)) kit.shout('クルッ', 34, -40, 8, 'fxCyan', 1.1, 700);
    if (kit.once('whirl', 3_100 / SPIN_MS)) kit.shout('シュルルル', -36, -58, -8, 'fxCyan', 1.15, 900);
    if (kit.once('sparkle', (PULL_TO + 150) / SPIN_MS)) kit.shout('キラキラ', 26, -74, 8, 'fxPink', 1.3, 800);
    if (kit.once('takeoff', TAKEOFF / SPIN_MS)) {
      kit.shout('フワッ', -50, -36, -8, 'paper', 1.4, 700);
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'p22IceChip', life: 1_400, x: -4 + 2 * i, y: groundY - 2, vx: -60 + 20 * i, vy: -70 - 30 * kit.random(), gravity: 420, floor: groundY - 1, bounce: 0.3, scale0: 1.4, scale1: 1, spin: 300 });
    }
    if (kit.once('land', LANDING / SPIN_MS)) {
      kit.jolt(2);
      kit.shout('シャッ!', 28, -24, 8, 'fxCyan', 1.6, 800);
      for (let i = 0; i < 9; i++) {
        kit.spawn({ kind: 'p22IceChip', life: 1_600, x: 4 + 2 * i, y: groundY - 2, vx: 40 + 22 * i, vy: -60 - 12 * i, gravity: 420, floor: groundY - 1, bounce: 0.3, scale0: 1.4, scale1: 1, spin: 300 });
      }
    }
    if (kit.once('bonk', ROSE_BONK / SPIN_MS)) {
      kit.shout('ポテッ', 18, -50, 8, 'paper', 1.1, 600);
      kit.spawn({ kind: 'p22GlitterPink', life: 500, x: 4, y: -30, vy: -30, drag: 3, scale0: 1.4, scale1: 0.4, spin: 200 });
    }

    return {
      mouth: final > 0.3 ? [0.12, 0.6] : held > 0.3 ? [0.2, 0.9] : glide > 0.3 ? [0.05, 0.6] : bell(e, LANDING, LANDING + 60, LANDING + 300, LANDING + 500) > 0.3 ? [0.3, 0.8] : null,
      head: null,
    };
  },
};

export const SUPERPOWERS_22: Record<string, SuperpowerDef> = {
  rimRattlingDunk,
  burningVolleyShot,
  wingedQuickSpike,
  glowingEyeDribble,
  figureEightHookCombo,
  kickingTennisServe,
  glitterIceSpin,
};

// Type-only reference kept so the shared Targets type stays checked against `pose`.
export type { Targets as Pack22Targets };
