/**
 * Superpower pack 09. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Six more homages to the martial-arts saga: the golden cloud called down
 * from the sky and the red staff that stretches, the defeated heap in a
 * crater, the proud volley that leaves the target untouched, the elite
 * squad's preposterous team pose, the green whirlwind that seals a cloud in a
 * rice cooker, and the crimson aura that multiplies its power and makes it
 * pay for it afterwards.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, springAt, tossAt } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = Math.PI / 180;
/** The ground it stands on, in body units below its centre. */
const GROUND = 26;

/** A quick up-and-down pulse: 0 before `t`, up to 1 over `rise`, back to 0 over `fall`. */
const blip = (q: number, t: number, rise: number, fall: number): number => bell(q, t, t + rise, t + rise, t + rise + fall);

// ═════════════════════════════════════════════════════════════════════════
// The golden cloud and the red staff.
// ═════════════════════════════════════════════════════════════════════════

const RIDE_MS = 8_000;
/** Where the cloud sits under it while it rides, from the body's centre: its feet sink into the puff. */
const CLOUD_UNDER = 22;
/** Where the cloud stops dead beside it, in the world. */
const CLOUD_STOP_X = 36;
const CLOUD_STOP_Y = 16;
/** Where it streaks in from: far off, high in the sky to the right. */
const CLOUD_FROM_X = 215;
const CLOUD_FROM_Y = -150;
/** The bend of its swoop: down low to the right, then skimming in along the ground. */
const CLOUD_BEND_X = 135;
const CLOUD_BEND_Y = 18;
/** The rock spire the staff strikes, far off to the right, and the loose rock on top of it. */
const SPIRE_X = 150;
const SPIRE_CAP_Y = GROUND - 104;
/** Where it hovers to draw the staff. */
const HOVER_X = -40;
const HOVER_Y = -34;

/**
 * The ride, as the points the body passes through (from where it stands at
 * rest): off to the right and climbing, a loop-the-loop, a long pass back
 * across the top of the sky, then round and down to hover at the left.
 */
const RIDE_PATH: readonly (readonly [number, number])[] = [
  [CLOUD_STOP_X, CLOUD_STOP_Y - CLOUD_UNDER],
  [62, -28],
  [80, -58],
  [95, -70],
  [125, -100],
  [95, -130],
  [65, -100],
  [95, -70],
  [124, -84],
  [132, -122],
  [100, -150],
  [30, -152],
  [-38, -130],
  [-64, -92],
  [-60, -52],
  [HOVER_X, HOVER_Y],
];
/** How far along the path each point lies. */
const RIDE_ARC: readonly number[] = RIDE_PATH.reduce<number[]>((arc, point, i) => {
  const prev = RIDE_PATH[i - 1] ?? point;
  arc.push((arc[i - 1] ?? 0) + Math.hypot(point[0] - prev[0], point[1] - prev[1]));
  return arc;
}, []);
const RIDE_LENGTH = RIDE_ARC[RIDE_ARC.length - 1] ?? 1;
/** The loop-the-loop runs between these two points of the path. */
const LOOP_FROM = RIDE_ARC[3] ?? 0;
const LOOP_TO = RIDE_ARC[7] ?? 1;

const PT = { x: 0, y: 0 };
/** A point `s` units along the ride, on a smooth curve through its points. */
function rideAt(s: number): void {
  let i = 0;
  while (i < RIDE_ARC.length - 2 && (RIDE_ARC[i + 1] ?? 0) < s) i++;
  const a0 = RIDE_ARC[i] ?? 0;
  const a1 = RIDE_ARC[i + 1] ?? a0 + 1;
  const t = clamp((s - a0) / Math.max(1e-6, a1 - a0), 0, 1);
  const last = RIDE_PATH.length - 1;
  const p0 = RIDE_PATH[Math.max(0, i - 1)] ?? [0, 0];
  const p1 = RIDE_PATH[i] ?? [0, 0];
  const p2 = RIDE_PATH[Math.min(last, i + 1)] ?? [0, 0];
  const p3 = RIDE_PATH[Math.min(last, i + 2)] ?? [0, 0];
  const t2 = t * t;
  const t3 = t2 * t;
  PT.x = 0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3);
  PT.y = 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3);
}

/** An angle in degrees brought into -180..180. */
const wrap180 = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;

/**
 * Where it is in the world for this moment of the ride, how it leans, which
 * way the cloud faces, which way it is heading and how fast, and whether it
 * is standing on the cloud.
 */
const RIDE = { x: 0, y: 0, rot: 0, dir: 1, heading: 0, speed: 0, on: 0 };

const rideCall = (q: number): number => bell(q, 0.03, 0.06, 0.145, 0.165);
/** The cloud streaks in, and stops dead. */
const RIDE_IN = 0.165;
const RIDE_STOP = 0.255;
/** It hops across on to it, and lands. */
const RIDE_HOP = 0.276;
const RIDE_HOP_END = 0.306;
/** The ride proper. */
const RIDE_GO = 0.32;
const RIDE_END = 0.6;
/** The staff: drawn, the yell, out (fast), the strike, a hit-stop, back (fast), twirled and slung. */
const STAFF_DRAW = 0.64;
const STAFF_OUT = 0.672;
const STAFF_HIT = 0.687;
const STAFF_FREE = 0.697;
const STAFF_BACK = 0.72;
const STAFF_HOME = 0.73;
/** Home, the somersault off, and the cloud's exit. */
const RIDE_HOME = 0.75;
const RIDE_OFF = 0.79;
const RIDE_LAND = 0.83;
const CLOUD_LEAVE = 0.845;

function ride(q: number): void {
  RIDE.x = 0;
  RIDE.y = 0;
  RIDE.rot = 0;
  RIDE.dir = 1;
  RIDE.heading = 0;
  RIDE.speed = 0;
  RIDE.on = 0;
  if (q >= RIDE_HOP && q < RIDE_HOP_END) {
    // A hop across on to the cloud.
    const at = arcAt(smoothstep(RIDE_HOP, RIDE_HOP_END, q), 0, 0, CLOUD_STOP_X, CLOUD_STOP_Y - CLOUD_UNDER, 26);
    RIDE.x = at.x;
    RIDE.y = at.y;
    RIDE.dir = -1;
  } else if (q >= RIDE_HOP_END && q < RIDE_GO) {
    RIDE.x = CLOUD_STOP_X;
    RIDE.y = CLOUD_STOP_Y - CLOUD_UNDER;
    RIDE.on = 1;
  } else if (q >= RIDE_GO && q < RIDE_END) {
    const s = smoothstep(RIDE_GO, RIDE_END, q) * RIDE_LENGTH;
    rideAt(s + 2);
    const ax = PT.x;
    const ay = PT.y;
    rideAt(s - 2);
    const dx = ax - PT.x;
    const dy = ay - PT.y;
    rideAt(s);
    RIDE.x = PT.x;
    RIDE.y = PT.y;
    RIDE.heading = Math.atan2(dy, dx) / DEG;
    // Speed, 0..1: how far it moves in a step, against its fastest.
    RIDE.speed = clamp(Math.hypot(dx, dy) / 4, 0, 1) * clamp(bell(q, RIDE_GO, RIDE_GO + 0.03, RIDE_END - 0.03, RIDE_END) * 1.4, 0, 1);
    RIDE.on = 1;
    if (s >= LOOP_FROM && s <= LOOP_TO) {
      // Round the loop it turns right over with the cloud, its feet always to the outside.
      RIDE.rot = -360 * (s - LOOP_FROM) / (LOOP_TO - LOOP_FROM);
    } else {
      RIDE.dir = dx >= 0 ? 1 : -1;
      const lean = clamp(wrap180(RIDE.heading - (RIDE.dir < 0 ? 180 : 0)), -38, 38);
      RIDE.rot = lean - (s > LOOP_TO ? 360 : 0);
    }
  } else if (q >= RIDE_END && q < RIDE_HOME) {
    // Hovering at the left, to draw the staff; the strike rocks it back.
    RIDE.x = HOVER_X;
    RIDE.y = HOVER_Y;
    RIDE.rot = -360;
    RIDE.on = 1;
  } else if (q >= RIDE_HOME && q < RIDE_OFF) {
    // Gliding home.
    const t = smoothstep(RIDE_HOME, RIDE_OFF, q);
    RIDE.x = lerp(HOVER_X, CLOUD_STOP_X, t);
    RIDE.y = lerp(HOVER_Y, CLOUD_STOP_Y - CLOUD_UNDER, t) - 8 * Math.sin(Math.PI * t);
    RIDE.rot = -360 + 10 * Math.sin(Math.PI * t);
    RIDE.on = 1;
  } else if (q >= RIDE_OFF && q < RIDE_LAND) {
    // A somersault off the cloud, back down on to the ground where it started.
    const t = smoothstep(RIDE_OFF, RIDE_LAND, q);
    const at = arcAt(t, CLOUD_STOP_X, CLOUD_STOP_Y - CLOUD_UNDER, 0, 0, 30);
    RIDE.x = at.x;
    RIDE.y = at.y;
    RIDE.rot = -360 + 360 * t;
  }
}

/** The staff: a rod stretched between two gold caps, from (x, y) along `rot` for `length`. */
function staff(kit: SuperKit, x: number, y: number, rot: number, length: number, behind: boolean, thick = 1): void {
  const draw = behind ? kit.back : kit.front;
  const ex = x + Math.cos(rot * DEG) * length;
  const ey = y + Math.sin(rot * DEG) * length;
  draw('p09StaffRod', x, y, rot, thick, 1, length / (10 * thick));
  draw('p09StaffCap', x, y, rot, thick, 1);
  draw('p09StaffCap', ex, ey, rot, thick, 1);
}

/** A point turned with the body: (x, y) from its centre, turned by `rad`. */
const TURN = { x: 0, y: 0 };
function turned(x: number, y: number, rad: number): void {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  TURN.x = x * c - y * s;
  TURN.y = x * s + y * c;
}

/** Where the cloud is in the world while it streaks in: a swoop from the far sky, skimming in along the ground. */
const SWOOP = { x: 0, y: 0, heading: 0 };
function swoopAt(u: number): void {
  const t = 1 - Math.pow(1 - clamp(u, 0, 1), 1.5);
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  SWOOP.x = a * CLOUD_FROM_X + b * CLOUD_BEND_X + c * CLOUD_STOP_X;
  SWOOP.y = a * CLOUD_FROM_Y + b * CLOUD_BEND_Y + c * CLOUD_STOP_Y;
  const dx = 2 * (1 - t) * (CLOUD_BEND_X - CLOUD_FROM_X) + 2 * t * (CLOUD_STOP_X - CLOUD_BEND_X);
  const dy = 2 * (1 - t) * (CLOUD_BEND_Y - CLOUD_FROM_Y) + 2 * t * (CLOUD_STOP_Y - CLOUD_BEND_Y);
  SWOOP.heading = Math.atan2(dy, dx) / DEG;
}

/** The loose rock knocked off the spire. */
const CAP_TOSS = { x: SPIRE_X, y: SPIRE_CAP_Y, vx: 46, vy: -120, gravity: 520, floor: GROUND - 7, bounce: 0.34, grip: 0.55, spin: 320 };
const CAP_FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** The camera for each shot of the ride. */
function rideCamera(kit: SuperKit, q: number): void {
  if (q < 0.155) {
    // Close: the call, with the sky it calls to on the right.
    kit.camera(1.12, 18, -14);
  } else if (q < RIDE_END) {
    // Wide: the far sky it streaks in from, then the whole sky for the ride.
    const t = smoothstep(0.27, 0.34, q);
    kit.camera(0.5, lerp(85, 30, t), lerp(-45, -62, t));
  } else if (q < STAFF_OUT) {
    // One slow push in to a medium shot as it hovers, draws the staff and yells.
    const t = smoothstep(RIDE_END, 0.668, q);
    kit.camera(lerp(0.5, 0.96, t), lerp(30, -24, t), lerp(-62, -30, t));
  } else if (q < RIDE_OFF) {
    // Cut wide on the flash of the release: the staff shoots right across to the spire.
    kit.camera(0.5, 65, -30);
  } else {
    // Medium for the landing and the goodbye, room on the right for the cloud to leave.
    const t = smoothstep(RIDE_OFF, 0.85, q);
    kit.camera(lerp(0.5, 0.86, t), lerp(65, 16, t), lerp(-30, -18, t));
  }
}

/**
 * The golden cloud. Hands cupped round its mouth, it yells up at the sky,
 * twice. Far off a glint, and a little golden cloud swoops down out of the
 * sky on a comet's tail, skims in and stops dead beside it. It hops on and
 * they are off: climbing away right, a loop-the-loop, a long pass back across
 * the top of the sky, round and down to hover at the left. It draws the red
 * staff from its back, yells for it to stretch, and it shoots right across
 * the sky and knocks the top off a far rock spire, then snaps back. Home, it
 * somersaults off on to the ground; the cloud zips away into the sky and is a
 * twinkle; it waves after it, a little dizzy.
 */
const goldenCloudRide: SuperpowerDef = {
  title: 'Golden Cloud Ride',
  costume: { body: 'martialGi' },
  ms: RIDE_MS,
  pose(p, { q, e, k }) {
    ride(q);
    const call = rideCall(q);
    // Calling: leaning back, chin up, looking up into the sky.
    p.rot -= 8 * call * k;
    p.y -= 1.5 * call * k;
    p.stretch += 0.06 * call * k;
    blend(p, wide, call * k);
    p.gazeX = lerp(p.gazeX, 0.6, call * k);
    p.gazeY = lerp(p.gazeY, -0.85, call * k);
    // Watching it come: its eyes follow the cloud all the way in.
    const watch = bell(q, 0.15, 0.17, RIDE_STOP, RIDE_HOP);
    swoopAt((q - RIDE_IN) / (RIDE_STOP - RIDE_IN));
    blend(p, wide, watch * k);
    p.gazeX = lerp(p.gazeX, clamp(SWOOP.x / 90, -1, 1), watch * k);
    p.gazeY = lerp(p.gazeY, clamp((SWOOP.y + 10) / 90, -1, 1), watch * k);
    // A crouch, and the hop across: stretched in the air, squashed on landing.
    const crouch = bell(q, RIDE_STOP + 0.006, 0.268, 0.272, RIDE_HOP + 0.004);
    p.y += 4 * crouch * k;
    p.stretch -= 0.14 * crouch * k;
    p.stretch += 0.12 * bell(q, RIDE_HOP, RIDE_HOP + 0.008, RIDE_HOP_END - 0.012, RIDE_HOP_END) * k;
    const land = bell(q, RIDE_HOP_END - 0.004, RIDE_HOP_END + 0.002, RIDE_HOP_END + 0.006, RIDE_GO);
    p.stretch -= 0.12 * land * k;
    // Riding: wherever the cloud takes it, delighted, eyes on where it is going.
    p.x += RIDE.x * k;
    p.y += RIDE.y * k;
    p.rot += RIDE.rot * k;
    const riding = bell(q, RIDE_HOP_END, RIDE_GO, RIDE_END - 0.02, RIDE_END + 0.02);
    blend(p, happy, 0.35 * riding * k);
    blend(p, wide, 0.4 * riding * k);
    p.gazeX = lerp(p.gazeX, 0.7 * RIDE.dir, riding * k);
    p.gazeY = lerp(p.gazeY, -0.2, riding * k);
    p.blush += 0.3 * riding * k;
    p.stretch -= 0.06 * RIDE.speed * k;
    // Hovering: a gentle bob, which stops dead while it aims.
    const hover = bell(q, RIDE_END - 0.01, RIDE_END + 0.01, RIDE_HOME, RIDE_HOME + 0.02);
    const aiming = bell(q, 0.655, 0.665, STAFF_HOME, STAFF_HOME + 0.01);
    p.y += 1.6 * Math.sin(e / 160) * hover * (1 - aiming) * k;
    // The staff: fierce, eyes down the length of it.
    const staffBeat = bell(q, 0.61, 0.63, STAFF_HOME, RIDE_HOME);
    blend(p, fierce, staffBeat * k);
    p.gazeX = lerp(p.gazeX, 0.95, staffBeat * k);
    p.gazeY = lerp(p.gazeY, -0.25, staffBeat * k);
    // The staff snapping back shoves it, and it rocks.
    if (q > STAFF_BACK) {
      const t = (q - STAFF_BACK) * (RIDE_MS / 1000);
      p.x -= 6 * springAt(t, 2.6, 5) * smoothstep(STAFF_BACK, STAFF_BACK + 0.006, q) * k;
      p.rot -= 7 * springAt(t, 2.6, 5) * smoothstep(STAFF_BACK, STAFF_BACK + 0.006, q) * k;
    }
    // A squash as it lands, then a wave after the cloud, and a dizzy wobble.
    const touchdown = bell(q, RIDE_LAND - 0.004, RIDE_LAND + 0.002, RIDE_LAND + 0.01, RIDE_LAND + 0.03);
    p.stretch -= 0.16 * touchdown * k;
    p.y += 2 * touchdown * k;
    const wave = bell(q, 0.855, 0.87, 0.925, 0.94);
    blend(p, happy, wave * k);
    p.gazeX = lerp(p.gazeX, 0.7, wave * k);
    p.gazeY = lerp(p.gazeY, -0.8, wave * k);
    const dizzy = bell(q, 0.93, 0.945, 0.975, 0.997);
    blend(p, round, dizzy * k);
    p.rot += 6 * Math.sin(e / 150) * dizzy * k;
    p.x += 1.5 * Math.sin(e / 300) * dizzy * k;
    p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 120), dizzy * k);
    p.gazeY = lerp(p.gazeY, 0.5 * Math.cos(e / 120), dizzy * k);
  },
  stage(kit) {
    const { q, e } = kit;
    ride(q);
    rideCamera(kit, q);
    // Hard cuts: out to the far sky as the glint appears, and wide on the flash of the staff's release.
    if (kit.once('cutSky', 0.155)) kit.cut();
    if (kit.once('cutStaff', STAFF_OUT)) kit.cut();
    kit.flash(0.55 * blip(q, STAFF_OUT, 0.002, 0.008));
    const bx = kit.body.x;
    const by = kit.body.y;
    const turn = kit.body.rot * DEG;
    const call = rideCall(q);

    // The world, in the wide shots: the ground running off to the right, a few far clouds.
    const far = bell(q, 0.15, 0.17, 0.63, 0.66) + bell(q, STAFF_OUT - 0.004, STAFF_OUT, RIDE_OFF, RIDE_LAND);
    if (far > 0.01) {
      kit.back('p09Ground', 60 - bx, GROUND - by, 0, 1, far, 2.6);
      kit.back('p09SkyCloud', -70 - bx, -150 - by, 0, 1.3, 0.8 * far);
      kit.back('p09SkyCloud', 170 - bx, -40 - by, 0, 1, 0.8 * far, -1);
      kit.back('p09SkyCloud', 60 - bx, -105 - by, 0, 0.7, 0.6 * far);
    }
    // The far rock spire, the loose rock on its top, and where that rock ends up.
    if (q > STAFF_DRAW - 0.01 && far > 0.01) {
      kit.back('p09Spire', SPIRE_X - bx, GROUND - by, 0, 1, far);
      if (q < STAFF_FREE) {
        kit.back('p09SpireCap', SPIRE_X - bx, SPIRE_CAP_Y - by, 0, 1, far);
      } else {
        const f = tossAt((q - STAFF_FREE) * (RIDE_MS / 1000), CAP_TOSS, CAP_FLIGHT);
        kit.back('p09SpireCap', f.x - bx, f.y - by, f.rot, 1, far);
        if (f.bounces >= 1 && kit.once('capLand', 0)) {
          kit.jolt(2.5);
          kit.shout('ゴロッ', f.x - bx - 10, f.y - by - 30, 6, 'paper', 1.6, 700);
          kit.spawn({ kind: 'dust', life: 500, x: f.x - bx - 10, y: GROUND - by - 2, vx: -30, scale0: 1.6, scale1: 3 });
          kit.spawn({ kind: 'dust', life: 500, x: f.x - bx + 10, y: GROUND - by - 2, vx: 30, scale0: 1.6, scale1: 3 });
        }
      }
    }

    // Calling: one hand cupped at the side of its mouth, the other waving high at the sky.
    if (call > 0.01) {
      kit.front('thrustPalm', lerp(-24, -17, call), lerp(14, 11, call), lerp(0, 62, call), 1.1, Math.min(1, call * 2));
      kit.front('thrustPalm', lerp(24, 33, call), lerp(14, -30, call), lerp(0, 22, call) + 14 * Math.sin(e / 70) * call, 1.15, Math.min(1, call * 2));
    }
    if (kit.once('call1', 0.065)) kit.shout('おーいっ!', 20, -44, 10, 'fxGold', 1.3, 900);
    if (kit.once('call2', 0.115)) kit.shout('おーいっ!!', 28, -58, 12, 'fxGold', 1.55, 1_000);

    // A glint far off in the sky, and the cloud swoops down out of it on its comet's tail.
    if (kit.once('glint', 0.158)) {
      kit.spawn({ kind: 'glint', life: 420, x: CLOUD_FROM_X - bx, y: CLOUD_FROM_Y - by, scale0: 0.8, scale1: 3.4, spin: 220 });
      kit.shout('キラッ', CLOUD_FROM_X - 40 - bx, CLOUD_FROM_Y - 20 - by, 0, 'fxGold', 1.6, 600);
    }
    if (q > RIDE_IN && q < RIDE_HOP_END) {
      const u = (q - RIDE_IN) / (RIDE_STOP - RIDE_IN);
      swoopAt(u);
      const moving = 1 - smoothstep(0.75, 1, u);
      // Stopped dead: it squashes against the stop and wobbles back.
      const stopT = Math.max(0, (q - RIDE_STOP) * (RIDE_MS / 1000));
      const squash = q > RIDE_STOP ? 0.22 * springAt(stopT, 3.2, 7) : 0.25 * moving;
      if (moving > 0.01) {
        kit.back('p09CloudTrail', SWOOP.x - bx - 16 * Math.cos(SWOOP.heading * DEG), SWOOP.y - by - 16 * Math.sin(SWOOP.heading * DEG), SWOOP.heading, 1, moving, 0.7 + 0.3 * moving);
      }
      kit.front('p09Cloud', SWOOP.x - bx, SWOOP.y - by, 0, 1, 1, -(1 + squash));
      if (u < 0.95 && kit.every(45)) {
        kit.spawn({ kind: 'puff', life: 520, x: SWOOP.x - bx + 20 * Math.cos(SWOOP.heading * DEG) * -1, y: SWOOP.y - by, scale0: 1.2, scale1: 2.2 });
      }
    }
    if (kit.once('stop', RIDE_STOP)) {
      kit.jolt(2);
      kit.shout('ピタッ!', CLOUD_STOP_X + 10, CLOUD_STOP_Y - 48, 8, 'paper', 1.8, 700);
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'puff', life: 640, x: CLOUD_STOP_X - 30 + 20 * i, y: CLOUD_STOP_Y + 4, vx: (i - 1.5) * 30, vy: -8, drag: 3, scale0: 1, scale1: 2 });
      }
    }

    // Standing on the cloud: its feet planted in the puff, the cloud turning with it, its tail streaming behind.
    if (RIDE.on > 0) {
      const bob = 1.1 * Math.sin(e / 140);
      turned(0, CLOUD_UNDER + bob, turn);
      const cx = TURN.x;
      const cy = TURN.y;
      if (RIDE.speed > 0.05) {
        const h = RIDE.heading * DEG;
        kit.back('p09CloudTrail', cx - 18 * Math.cos(h), cy - 18 * Math.sin(h), RIDE.heading, 1, RIDE.speed, 0.55 + 0.45 * RIDE.speed);
        if (kit.every(55)) kit.spawn({ kind: 'puff', life: 600, x: cx - 26 * Math.cos(h), y: cy - 26 * Math.sin(h), scale0: 1.1, scale1: 2 });
      }
      turned(-8, 23, turn);
      kit.front('foot', TURN.x, TURN.y, kit.body.rot, 1.05);
      turned(9, 23, turn);
      kit.front('foot', TURN.x, TURN.y, kit.body.rot, 1.05);
      kit.front('p09Cloud', cx, cy, kit.body.rot, 1 + 0.03 * Math.sin(e / 90), 1, RIDE.dir);
    } else if (q >= RIDE_HOP && q < RIDE_LAND) {
      // While it hops across, the cloud waits where it stopped.
      if (q >= RIDE_OFF) {
        kit.front('p09Cloud', CLOUD_STOP_X - bx, CLOUD_STOP_Y - by, 0, 1, 1, 1);
      }
    }
    // Hopped off: the cloud waits a beat, then flies off into the far sky, smaller and smaller, and is gone with a twinkle.
    if (q >= RIDE_LAND && q < 0.915) {
      const go = smoothstep(CLOUD_LEAVE, 0.912, q);
      const ease = go * go * (2 - go);
      const wx = lerp(CLOUD_STOP_X, 86, ease);
      const wy = lerp(CLOUD_STOP_Y, -80, ease) - 18 * Math.sin(Math.PI * ease);
      const far = lerp(1, 0.12, ease);
      if (go > 0.02) kit.back('p09CloudTrail', wx - bx - 7 * far, wy - by + 12 * far, -62, far, (1 - go) * smoothstep(0.02, 0.12, go), 0.4 + 0.8 * go * (1 - go));
      kit.front('p09Cloud', wx - bx, wy - by, -10 * go, far, 1, 1);
    }
    if (kit.once('twinkle', 0.913)) {
      kit.spawn({ kind: 'glint', life: 560, x: 86 - kit.body.x, y: -84 - kit.body.y, scale0: 0.4, scale1: 2.2, spin: 240 });
      kit.shout('キラーン', 46, -98, 8, 'fxGold', 1.1, 900);
    }

    // Arms out for balance while it rides, turned with it.
    const balance = RIDE.on > 0 && (q < 0.61 || q > STAFF_HOME + 0.02) && q < RIDE_OFF;
    if (balance) {
      turned(-27, 4, turn);
      kit.hand(TURN.x, TURN.y);
      turned(27, 4, turn);
      kit.hand(TURN.x, TURN.y);
    }
    if (kit.once('whee', 0.4)) kit.shout('ひゃっほーっ!', 0, -50, -8, 'fxGold', 1.3 * 1.7, 1_100);

    // The staff: slung across its back, drawn, aimed, stretched right across the sky, snapped back, twirled, slung again.
    const out = smoothstep(STAFF_OUT, STAFF_HIT, q) * (1 - smoothstep(STAFF_BACK, STAFF_HOME, q));
    const inHand = q >= STAFF_DRAW && q < STAFF_HOME;
    const twirl = q >= STAFF_HOME && q < RIDE_HOME;
    if (inHand) {
      // Aimed at the loose rock on the spire, from where its hands hold it.
      const sx = 6;
      const sy = 4;
      const tx = SPIRE_X - 13 - bx;
      const ty = SPIRE_CAP_Y - by;
      const aim = Math.atan2(ty - sy, tx - sx);
      const full = Math.hypot(tx - sx, ty - sy);
      const length = lerp(32, full, out);
      const tremble = q < STAFF_OUT ? 0.5 * Math.sin(e / 16) * smoothstep(0.65, 0.668, q) : 0;
      const ca = Math.cos(aim);
      const sa = Math.sin(aim);
      if (out > 0.02 && q < STAFF_HIT + 0.004) {
        // A smear of red light along it as it shoots out.
        kit.front('p09StaffSmear', sx, sy, aim / DEG, 1.6, 0.9, length / 16);
      }
      // Thicker as it stretches, so it still reads right across the wide shot.
      staff(kit, sx, sy + tremble, aim / DEG, length, false, 1 + 0.8 * out);
      kit.front('hand', sx + 9 * ca, sy + 9 * sa + tremble, 0, 1.05);
      kit.front('hand', sx + 21 * ca, sy + 21 * sa + tremble, 0, 1.05);
      if (q > STAFF_HIT && q < STAFF_FREE + 0.006) {
        kit.front('p09Clang', sx + full * ca, sy + full * sa, e / 3, 1.4, 1);
      }
    } else if (twirl) {
      // Twirled once round its middle, in front of it.
      const t = smoothstep(STAFF_HOME, RIDE_HOME, q);
      const spin = -15 + 540 * t;
      const half = 18;
      staff(kit, 20 - half * Math.cos(spin * DEG), 2 - half * Math.sin(spin * DEG), spin, 2 * half, false);
      kit.front('hand', 20, 2, 0, 1.05);
    } else {
      turned(-30, 18, turn);
      const sx = TURN.x;
      const sy = TURN.y;
      staff(kit, sx, sy, -50 + kit.body.rot, 70, true);
      // Reaching over its shoulder for it.
      if (q > 0.61 && q < STAFF_DRAW) kit.hand(14, -32);
    }
    if (kit.once('draw', STAFF_DRAW)) kit.shout('シャキッ', -34, -40, -8, 'paper', 1, 600);
    if (kit.once('extend', 0.656)) kit.shout('のびろーっ!', 14, -48, -8, 'fxRed', 1.5, 1_300);
    if (kit.once('zing', STAFF_OUT)) kit.shout('ギューン', 70, -60, 0, 'fxGold', 1.9, 800);
    if (kit.once('hit', STAFF_HIT)) {
      // The strike: a clang, a hit-stop, chips of rock.
      kit.jolt(4);
      kit.shout('ガキーン!', SPIRE_X - bx - 40, SPIRE_CAP_Y - by - 40, 8, 'fxGold', 2.2, 1_000);
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: SPIRE_X - 10 - bx, y: SPIRE_CAP_Y - by, vx: 30 + 90 * kit.random(), vy: -(60 + 140 * kit.random()), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.2 + kit.random(), scale1: 1.2 });
      }
    }
    if (kit.once('snap', STAFF_BACK)) kit.shout('シュッ', 24, -30, 6, 'paper', 1.6, 500);

    // Off the cloud with a somersault, and down.
    if (kit.once('land', RIDE_LAND)) {
      kit.jolt(1.5);
      kit.shout('ストッ', -46, 24, -4, 'paper', 1, 600);
      kit.spawn({ kind: 'puff', life: 480, x: -18, y: 24, vx: -30, drag: 3, scale0: 1, scale1: 1.8 });
      kit.spawn({ kind: 'puff', life: 480, x: 18, y: 24, vx: 30, drag: 3, scale0: 1, scale1: 1.8 });
    }
    // A wave goodbye, up after the cloud; then stars round its head from the ride.
    const wave = bell(q, 0.855, 0.87, 0.925, 0.94);
    if (wave > 0.01) {
      kit.hand(24 + 5 * Math.sin(e / 55), -30 * wave + 8 * (1 - wave));
      kit.hand(-14, 12);
    }
    const dizzy = bell(q, 0.93, 0.945, 0.975, 0.997);
    if (dizzy > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 220 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 20 * Math.cos(a), -30 + 4 * Math.sin(a), e / 6, 1, dizzy * (Math.sin(a) > -0.4 ? 1 : 0.5));
      }
    }

    const yelling = Math.max(blip(q, 0.062, 0.01, 0.04), blip(q, 0.112, 0.01, 0.045), blip(q, 0.652, 0.008, 0.06), blip(q, 0.398, 0.01, 0.05));
    const grin = RIDE.on > 0 && q < 0.61;
    return {
      mouth: yelling > 0.05 ? [0.95 * yelling, 0.1] : grin ? [0.3, 0.8] : wave > 0.1 ? [0.15, 0.8] : dizzy > 0.1 ? [0.15, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The heap in the crater.
// ═════════════════════════════════════════════════════════════════════════

const CRATER_MS = 7_600;
/** Where the beaten sprout lies at first, in the world: well off to its right. */
const SPROUT_X = 78;
/** Where it clings, on the body: high on its back, by its head. */
const CLING_X = 17;
const CLING_Y = -17;
/** Where the blast goes off, in the world. */
const BLAST_X = 8;
const BLAST_Y = -10;

const craterProud = (q: number): number => bell(q, 0.03, 0.07, 0.17, 0.2);
/** The cut to the sprout: its eyes snap open. */
const CRATER_WAKE = 0.185;
const CRATER_LEAP = 0.215;
const CRATER_GRAB = 0.245;
const craterGrab = (q: number): number => bell(q, CRATER_GRAB - 0.008, CRATER_GRAB, 0.428, 0.432);
const craterGlow = (q: number): number => smoothstep(0.29, 0.428, q);
/** The blast: a white-out, a hit-stop, then the dome of light swells and the smoke takes over. */
const CRATER_BOOM = 0.43;
const CRATER_HOLD = 0.441;
/** Flat out in the crater, on its side and curled up: it falls into the pose under the smoke. */
const craterDown = (q: number): number => bell(q, 0.445, 0.45, 0.84, 0.895);
const craterDazed = (q: number): number => bell(q, 0.86, 0.89, 0.96, 0.995);
const craterHole = (q: number): number => bell(q, 0.44, 0.445, 0.93, 0.97);
const craterSoot = (q: number): number => bell(q, 0.44, 0.445, 0.94, 0.985);
/** The smoke: thrown up by the blast, then drifting off to show what is left. */
const craterSmoke = (q: number): number => bell(q, 0.442, 0.47, 0.57, 0.65);
const craterTwitch = (q: number): number => Math.max(blip(q, 0.685, 0.005, 0.018), blip(q, 0.745, 0.005, 0.018));
/** The bank of smoke the blast throws up: where each billow sits (from the blast, on the ground) and how big. */
const SMOKE_BANK: readonly (readonly [number, number, number])[] = [
  [-46, -14, 1.1],
  [44, -12, 1],
  [0, -30, 1.35],
  [-18, -74, 1.05],
  [14, -112, 1.25],
];

/** The camera for each shot. */
function craterCamera(kit: SuperKit, q: number): void {
  if (q < 0.17) {
    // Medium: it stands at the left, turned away, the beaten sprout far off on the right.
    kit.camera(0.85, 34, -6);
  } else if (q < 0.205) {
    // Cut: close on the sprout as its eyes snap open.
    kit.camera(1.5, SPROUT_X, GROUND - 10);
  } else if (q < CRATER_BOOM) {
    // Back out for the leap, then a slow push in on the struggle as the glow builds.
    const leap = smoothstep(0.215, 0.255, q);
    const push = smoothstep(0.27, 0.428, q);
    kit.camera(lerp(0.85, 1.32, push), lerp(34, 6, leap), lerp(-6, -10, leap));
  } else if (q < 0.56) {
    // Wide: the blast, several times its size.
    kit.camera(0.5, 0, -40);
  } else {
    // The smoke clears on the crater.
    const t = smoothstep(0.56, 0.64, q);
    kit.camera(lerp(0.5, 0.95, t), 0, lerp(-40, 2, t));
  }
}

/**
 * The heap in the crater. Arms folded, it turns its back on the little green
 * sprout it has just beaten flat. Close on the sprout: its eyes snap open. It
 * springs up, leaps and clamps on to the back of its head. It flails; the
 * sprout glows, swells and shrills, faster and faster, and bursts: a white-out,
 * then a dome of light several times its size, rubble thrown and landing,
 * smoke boiling up. When the smoke clears it lies on its side in a shallow
 * crater, curled up exactly so, sooty, twitching, groaning. At last it sits
 * up, dazed, coughs a puff of smoke, stars round its head.
 */
const sproutBurstCrater: SuperpowerDef = {
  title: 'Sprout-Burst Crater',
  ms: CRATER_MS,
  pose(p, { q, e, k }) {
    const proud = craterProud(q);
    const notice = bell(q, 0.225, 0.235, CRATER_GRAB, CRATER_GRAB + 0.01);
    const grab = craterGrab(q);
    const glow = craterGlow(q);
    const down = craterDown(q);
    const dazed = craterDazed(q);
    // Arms folded, turned away, pleased with itself.
    blend(p, halfLid, proud * k);
    p.gazeX = lerp(p.gazeX, -0.75, proud * k);
    p.gazeY = lerp(p.gazeY, -0.2, proud * k);
    p.rot -= 6 * proud * k;
    p.stretch += 0.05 * proud * k;
    // A glance back, too late.
    blend(p, wide, notice * k);
    p.gazeX = lerp(p.gazeX, 0.8, notice * k);
    // Grabbed: flailing harder and harder as the thing on its head glows.
    const grabbed = q > CRATER_GRAB ? springAt((q - CRATER_GRAB) * (CRATER_MS / 1000), 4, 7) : 0;
    p.x -= 5 * grabbed * grab * k;
    p.rot -= 10 * grabbed * grab * k;
    blend(p, round, grab * (1 - glow) * k);
    blend(p, squeeze, grab * glow * k);
    p.x += (1.5 + 3 * glow) * Math.sin(e / 24) * grab * k;
    p.rot += (6 + 8 * glow) * Math.sin(e / 31) * grab * k;
    p.y -= 2 * grab * k;
    p.gazeX = lerp(p.gazeX, 0.75, grab * (1 - glow) * k);
    p.gazeY = lerp(p.gazeY, -0.7, grab * (1 - glow) * k);
    // Down: on its side, head to the left, knees drawn up to the right, sunk into the crater, out cold.
    p.rot -= 92 * down * k;
    p.y += 1 * down * k;
    p.x -= 2 * down * k;
    p.stretch += 0.03 * down * k;
    blend(p, asleep, down * k);
    p.gazeY = lerp(p.gazeY, 0.3, down * k);
    const twitch = craterTwitch(q);
    p.rot += 6 * twitch * k;
    p.y -= 1.5 * twitch * k;
    // Up, dazed, wobbling.
    blend(p, round, dazed * k);
    p.rot += 7 * Math.sin(e / 170) * dazed * k;
    p.y += 2 * dazed * k;
    p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 130), dazed * k);
    p.gazeY = lerp(p.gazeY, 0.45 * Math.cos(e / 130), dazed * k);
    p.blush *= 1 - Math.max(grab, down) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    craterCamera(kit, q);
    // Hard cuts: to the sprout, back out as it springs up, and wide on the white-out.
    if (kit.once('cutSprout', 0.17)) kit.cut();
    if (kit.once('cutBack', 0.205)) kit.cut();
    if (kit.once('cutBoom', CRATER_BOOM)) kit.cut();
    const proud = craterProud(q);
    const grab = craterGrab(q);
    const glow = craterGlow(q);
    const down = craterDown(q);
    const dazed = craterDazed(q);
    const hole = craterHole(q);
    const soot = craterSoot(q);
    const bx = kit.body.x;
    const by = kit.body.y;
    const turn = kit.body.rot * DEG;

    // The crater, from the moment of the blast: its bowl behind, its near lip in front, so it lies sunk in it.
    if (hole > 0.01) kit.back('p09CraterBowl', 0 - bx, GROUND - by, 0, 1, hole);

    // Arms folded across its front.
    if (proud > 0.05) {
      kit.hand(-7, 14);
      kit.hand(8, 15);
    }
    if (kit.once('smirk', 0.08)) kit.shout('ふっ', -26, -42, -8, 'paper', 1.1, 900);

    // The sprout: flat on its face; its eyes snap open; up; a leap on to its head.
    const lie = GROUND - by - 4;
    if (q < CRATER_WAKE) {
      kit.front('p09SproutFlat', SPROUT_X - bx, lie, 0, 1.25);
    } else if (q < 0.205) {
      kit.front('p09SproutWake', SPROUT_X - bx, lie, 0, 1.25);
    } else if (q < CRATER_LEAP) {
      const up = smoothstep(0.205, 0.212, q);
      kit.front('p09Sprout', SPROUT_X - bx, GROUND - by - 11 + 4 * (1 - up), 0, 1.25, 1, -1);
    } else if (q < CRATER_GRAB) {
      const t = smoothstep(CRATER_LEAP, CRATER_GRAB, q);
      turned(CLING_X, CLING_Y, turn);
      const x = lerp(SPROUT_X - bx, TURN.x, t);
      const y = lerp(GROUND - by - 11, TURN.y, t) - 46 * Math.sin(Math.PI * t);
      kit.front('p09Sprout', x, y, -330 * t, 1.25, 1, -1);
    } else if (q < CRATER_BOOM) {
      // Clinging on, arms round its head, glowing and swelling, pulsing faster and faster.
      const pulse = 0.5 + 0.5 * Math.sin((e / 1000) * (7 + 46 * glow));
      const swell = 1.1 * (1 + 0.22 * glow + 0.06 * glow * pulse);
      turned(CLING_X, CLING_Y, turn);
      kit.front('p09SproutCling', TURN.x, TURN.y, 28 + kit.body.rot + 4 * Math.sin(e / 40), swell, 1, -1);
      if (glow > 0.01) {
        kit.front('p09SproutGlow', TURN.x, TURN.y, 0, swell * (0.6 + 0.5 * glow), glow * (0.45 + 0.55 * pulse));
        kit.tint('fxWhite', 0.3 * glow * pulse);
      }
    }
    if (kit.once('wake', CRATER_WAKE)) {
      kit.spawn({ kind: 'glint', life: 320, x: SPROUT_X - 3 - bx, y: lie - 2, scale0: 0.3, scale1: 1.1, spin: 200 });
      kit.shout('ギンッ', SPROUT_X - 8 - bx, lie - 18, 0, 'fxRed', 0.8, 600);
    }
    if (kit.once('leap', CRATER_LEAP)) kit.shout('キシャーッ!', SPROUT_X - 30 - bx, -40, 6, 'fxGreen', 1.2, 800);
    if (kit.once('grab', CRATER_GRAB)) {
      kit.jolt(2.5);
      kit.shout('ガシッ!', -52, -34, -10, 'paper', 1.3, 800);
      kit.spawn({ kind: 'burst', life: 140, x: CLING_X, y: CLING_Y, scale0: 0.3, scale1: 0.9 });
    }
    if (grab > 0.3) {
      // Flailing hands, trying to pull it off.
      kit.hand(-26 + 5 * Math.sin(e / 33), -12 + 7 * Math.cos(e / 41));
      kit.hand(14 + 4 * Math.sin(e / 29), -28 + 4 * Math.cos(e / 37));
    }
    if (kit.once('sweat0', 0.27)) kit.sweat();
    if (kit.once('scream', 0.3)) kit.shout('わわわっ!', -54, -44, -8, 'paper', 1.1, 900);
    if (kit.once('whine', 0.34)) kit.shout('キィィィィ…', 20, -54, 8, 'fxGold', 1.1, 900);
    if (kit.once('sweat1', 0.37)) kit.sweat();
    kit.shake(1.6 * glow * grab);

    // Under cover of the blast it is gone; it is back, curled up in the crater, before the smoke clears.
    const hidden = bell(q, CRATER_HOLD - 0.002, CRATER_HOLD, 0.53, 0.555);
    if (hidden > 0.01) kit.fade(1 - hidden);
    const shown = smoothstep(0.53, 0.555, q);
    // The near lip of the crater, in front of it; soot on it; its knees drawn up and its arms just so.
    if (hole > 0.01) kit.front('p09CraterLip', 0 - bx, GROUND - by, 0, 1, hole);
    if (down > 0.5 && shown > 0.01) {
      // Knees drawn up to the right, one hand tucked under its head at the left, the other flopped over the top.
      kit.front('foot', 27 - bx, GROUND - 24 - by, -75, 1.25, shown);
      kit.front('foot', 23 - bx, GROUND - 14 - by, -35, 1.25, shown);
      kit.front('hand', -26 - bx, GROUND - 12 - by, 0, 1.1, shown);
      kit.front('hand', -38 - bx, GROUND - 7 - by - 1.5 * craterTwitch(q), 0, 1.1, shown);
    }
    if (soot > 0.01) kit.front('p09Soot', 0, 0, kit.body.rot, 1, soot * shown);

    // The blast. A white-out, held still for a beat; then a ball of light several times its size,
    // a shockwave along the ground, rubble thrown out to land and lie, and smoke boiling up behind the light.
    const smoke = craterSmoke(q);
    if (smoke > 0.01) {
      const churn = Math.floor(e / 130) % 2 === 0;
      const rise = smoothstep(0.445, 0.53, q);
      const clear = smoothstep(0.55, 0.63, q);
      const s = (0.6 + 0.9 * rise) * (1 - 0.7 * clear);
      for (let i = 0; i < SMOKE_BANK.length; i++) {
        const puff = SMOKE_BANK[i];
        if (!puff) continue;
        const [px, py, size] = puff;
        // Each billow rolls outward and up as it thins away.
        const x = BLAST_X - bx + px * (0.6 + 0.9 * rise) * (1 + 1.4 * clear) + 50 * clear;
        const y = GROUND - by + py * (0.4 + 0.6 * rise) * (1 + 0.6 * clear) - 20 * clear;
        kit.front((i + (churn ? 1 : 0)) % 2 === 0 ? 'p09SmokeA' : 'p09SmokeB', x, y, (i % 2 === 0 ? 1 : -1) * e / (40 + 6 * i), size * s, smoke * (1 - smoothstep(0.7, 1, clear)));
      }
    }
    if (q >= CRATER_BOOM && q < CRATER_HOLD) {
      kit.flash(1);
      kit.front('veilWhite', BLAST_X - bx, BLAST_Y - by, 0, 2.6, 1);
      kit.front('p09BoomBall', BLAST_X - bx, BLAST_Y - by, 0, 0.45, 1);
    }
    const dome = bell(q, CRATER_HOLD - 0.001, CRATER_HOLD, 0.48, 0.53);
    if (dome > 0.01 && q >= CRATER_HOLD) {
      const grow = 1 - Math.pow(1 - smoothstep(CRATER_HOLD, 0.485, q), 2);
      kit.back('veilDark', BLAST_X - bx, BLAST_Y - by, 0, 1.6, 0.45 * dome);
      kit.front('p09BoomBall', BLAST_X - bx, BLAST_Y - 24 * grow - by, e / 12, lerp(0.5, 2.3, grow), dome);
    }
    if (kit.once('boom', CRATER_HOLD)) {
      kit.jolt(9);
      kit.shout('ドカーンッ!!', -62 - bx, -128 - by, -10, 'fxOrange', 2.7, 1_500);
      kit.spawn({ kind: 'p09DustRing', life: 700, x: BLAST_X - bx, y: GROUND - by, scale0: 0.6, scale1: 4.2 });
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({
          kind: 'pebble',
          life: 3_200,
          x: BLAST_X - bx + side * 10 * kit.random(),
          y: GROUND - by - 6,
          vx: side * (50 + 190 * kit.random()),
          vy: -(160 + 220 * kit.random()),
          gravity: 560,
          floor: GROUND - by,
          bounce: 0.38,
          spin: side * (300 + 400 * kit.random()),
          scale0: 1.4 + 1.4 * kit.random(),
          scale1: 1.3,
        });
      }
    }

    if (q > 0.58 && q < 0.88 && kit.every(300)) {
      // Thin curls of smoke off the scorched rim.
      kit.spawn({ kind: 'p09Wisp', life: 1_400, x: kit.flip() * (34 + 10 * kit.random()) - bx, y: GROUND - 4 - by, vy: -12, wobble: 2, wobbleRate: 2, scale0: 0.7, scale1: 1.1 });
    }
    // Twitching, and groaning.
    if (craterTwitch(q) > 0.01) kit.front('twitchMarks', 24, -22, 0, 1.3, craterTwitch(q));
    if (kit.once('twitch0', 0.685)) kit.shout('ピクッ', 30, -38, 8, 'paper', 0.9, 500);
    if (kit.once('groan', 0.71)) kit.shout('うぅ…', -44, -36, -6, 'paper', 1.1, 1_400);
    if (kit.once('twitch1', 0.745)) kit.shout('ピクピクッ', 26, -44, 8, 'paper', 0.9, 600);

    // Up, dazed: stars round its head, a cough of smoke.
    if (dazed > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 240 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 20 * Math.cos(a), -30 + 4 * Math.sin(a), e / 6, 1, dazed * (Math.sin(a) > -0.4 ? 1 : 0.5));
      }
      kit.hand(-24, 16);
      kit.hand(24, 16);
    }
    if (kit.once('cough', 0.92)) {
      kit.shout('けほっ', 30, -4, 8, 'paper', 1, 700);
      kit.spawn({ kind: 'smokePuff', life: 900, x: 6, y: 10, vx: 30, vy: -12, scale0: 0.4, scale1: 1 });
    }

    const cough = bell(q, 0.915, 0.92, 0.93, 0.94);
    return {
      mouth: cough > 0.05 ? [0.5 * cough, 0] : grab > 0.2 ? [0.6 + 0.3 * glow, 0] : down > 0.5 && q > 0.69 && q < 0.8 ? [0.2, 0] : proud > 0.2 ? [0.03, 0.75 * proud] : dazed > 0.2 ? [0.15, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The proud volley that leaves the target untouched.
// ═════════════════════════════════════════════════════════════════════════

const VOLLEY_MS = 7_600;
/** The boulder it fires at, standing on the ground far off to the right. */
const ROCK_X = 165;
const ROCK_SCALE = 2.4;
const ROCK_Y = GROUND - 16.4 * ROCK_SCALE;
/** Where the shots strike, and where the smoke piles up. */
const HIT_X = ROCK_X - 6;
const HIT_Y = ROCK_Y + 4;

const volleyStance = (q: number): number => bell(q, 0.03, 0.08, 0.53, 0.56);
/** The barrage: from the first shot to the last, the two hands taking turns. */
const VOLLEY_FIRE = 0.135;
const VOLLEY_LAST = 0.5;
const volleyFire = (q: number): number => bell(q, VOLLEY_FIRE - 0.01, VOLLEY_FIRE, VOLLEY_LAST + 0.01, VOLLEY_LAST + 0.025);
const volleyPant = (q: number): number => bell(q, 0.53, 0.55, 0.625, 0.65);
const volleyProud = (q: number): number => bell(q, 0.635, 0.66, 0.79, 0.8);
const volleyFall = (q: number): number => smoothstep(0.8, 0.815, q) * (1 - smoothstep(0.96, 0.995, q));
/** The smoke builds over the boulder while the shots land, and the wind takes it. */
const volleySmoke = (q: number): number => smoothstep(0.16, 0.52, q);
const volleyClear = (q: number): number => smoothstep(0.7, 0.765, q);
/** The bank of smoke over the boulder: where each billow sits (from the boulder's middle) and how big. */
const VOLLEY_BANK: readonly (readonly [number, number, number])[] = [
  [-52, 24, 1.4],
  [50, 26, 1.3],
  [-6, 8, 1.8],
  [-46, -34, 1.45],
  [38, -30, 1.5],
  [-8, -70, 1.6],
  [32, -98, 1.2],
  [-36, -104, 1.1],
];

/** The hard cuts: wide on the first shot's flash, close on the last blast's impact, close on the shock. */
const VOLLEY_CUT = VOLLEY_LAST + 0.032;
const VOLLEY_SHOCK = 0.8;

/** The camera for each shot of the volley. */
function volleyCamera(kit: SuperKit, q: number): void {
  if (q < VOLLEY_FIRE) {
    // Close: the glare, and the stance.
    kit.camera(1.15, 14, -8);
  } else if (q < VOLLEY_CUT) {
    // Wide: the shots streak right across to the boulder, the picture juddering more and more, leaning in.
    const build = smoothstep(VOLLEY_FIRE, VOLLEY_LAST, q);
    kit.camera(0.5 + 0.05 * build, 76 + 8 * build, -30, 4 * build);
    kit.shake(0.4 + 1.4 * build);
  } else if (q < 0.7) {
    // Close on it: panting, then the smirk.
    kit.camera(1.2, 4, -4);
  } else if (q < VOLLEY_SHOCK) {
    // A slow pan across to the boulder as the wind takes the smoke.
    const t = smoothstep(0.7, 0.765, q);
    kit.camera(lerp(1.2, 0.72, t), lerp(4, ROCK_X - 10, t), -20);
  } else {
    // Cut back to a close-up: its face falls.
    kit.camera(1.45, 2, -6);
  }
}

/**
 * The proud volley. A glare and a stance. Then, in a wide shot, it fires:
 * palms thrust one after the other, small golden blasts streaking right
 * across to a boulder far off, faster and faster, yelling, until a great bank
 * of smoke swallows it, and one last blast from both hands. Close on it: hunched
 * over, panting hard; it straightens, smirks: got it. Cut to the boulder as
 * the wind takes the smoke away: not a scratch, a glint, silence. Cut back:
 * its face falls, and it goes pale.
 */
const goldenBlastVolley: SuperpowerDef = {
  title: 'Golden Blast Volley',
  costume: { head: 'spikyHair', body: 'battleArmour' },
  ms: VOLLEY_MS,
  pose(p, { q, e, k }) {
    const stance = volleyStance(q);
    const fire = volleyFire(q);
    const pant = volleyPant(q);
    const proud = volleyProud(q);
    const fall = volleyFall(q);
    const speed = smoothstep(VOLLEY_FIRE, VOLLEY_LAST, q);
    blend(p, fierce, stance * k);
    p.gazeX = lerp(p.gazeX, 0.95, stance * k);
    p.gazeY = lerp(p.gazeY, 0, stance * k);
    p.y += 2 * stance * k;
    // Firing: leaning in, juddering with every shot, faster and faster.
    p.rot += 7 * fire * k;
    p.x += (0.8 + 1.6 * speed) * Math.sin(e / (24 - 12 * speed)) * fire * k;
    p.y += 0.7 * Math.sin(e / 17) * fire * k;
    blend(p, wide, 0.35 * fire * k);
    // Panting: hunched over, heaving.
    const heave = Math.sin(e / 95);
    p.y += (4.5 + 1.6 * heave) * pant * k;
    p.stretch += (-0.07 + 0.05 * heave) * pant * k;
    p.rot += 5 * pant * k;
    blend(p, squeeze, 0.55 * pant * k);
    p.gazeY = lerp(p.gazeY, 0.4, pant * k);
    // Smug: upright, half-lidded, chin up.
    blend(p, halfLid, proud * k);
    p.stretch += 0.06 * proud * k;
    p.rot -= 5 * proud * k;
    p.gazeX = lerp(p.gazeX, 0.85, proud * k);
    p.gazeY = lerp(p.gazeY, -0.1, proud * k);
    // Its face falls: a start, then it wilts, pale.
    const shock = bell(q, 0.8, 0.81, 0.85, 0.87);
    blend(p, wide, shock * k);
    p.y -= 3 * shock * k;
    p.stretch += 0.06 * shock * k;
    blend(p, sad, fall * (1 - shock) * k);
    blend(p, round, 0.4 * fall * (1 - shock) * k);
    p.gazeX = lerp(p.gazeX, 0.9, fall * k);
    p.pear += 0.22 * fall * (1 - shock) * k;
    p.y += 1.5 * fall * (1 - shock) * k;
    p.x += 0.5 * Math.sin(e / 30) * fall * (1 - shock) * k;
    p.blush *= 1 - fall * k;
  },
  stage(kit) {
    const { q, e } = kit;
    volleyCamera(kit, q);
    // Each cut sits under a flash: the first shot's muzzle flash, the last blast's impact, the shock.
    if (kit.once('cutWide', VOLLEY_FIRE)) kit.cut();
    if (kit.once('cutClose', VOLLEY_CUT)) kit.cut();
    if (kit.once('cutShock', VOLLEY_SHOCK)) kit.cut();
    kit.flash(Math.max(0.5 * blip(q, VOLLEY_FIRE, 0.002, 0.006), 0.7 * blip(q, VOLLEY_CUT, 0.002, 0.008), 0.6 * blip(q, VOLLEY_SHOCK, 0.002, 0.008)));
    const stance = volleyStance(q);
    const fire = volleyFire(q);
    const pant = volleyPant(q);
    const proud = volleyProud(q);
    const fall = volleyFall(q);
    const smoke = volleySmoke(q);
    const clear = volleyClear(q);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The far ground, and the boulder standing on it the whole time.
    kit.back('p09Ground', 90 - bx, GROUND - by, 0, 1, 1, 2.4);
    kit.back('boulder', ROCK_X - bx, ROCK_Y - by, 0, ROCK_SCALE);
    // Light from its own shots on the near side of it.
    if (fire > 0.01) kit.tint('fxGold', 0.12 * fire);

    // The hands: drawn back at its hips, then pumping, one after the other, palms out.
    if (fire > 0.05) {
      const beat = Math.floor(e / lerp(170, 60, smoothstep(VOLLEY_FIRE, VOLLEY_LAST, q))) % 2 === 0;
      kit.front('thrustPalm', beat ? 36 : 20, beat ? -6 : 4, 0, 1.15);
      kit.front('thrustPalm', beat ? 20 : 36, beat ? 6 : 2, 0, 1.15);
    } else if (stance > 0.05 && pant < 0.3 && proud < 0.3 && fall < 0.3) {
      kit.hand(-24, 10);
      kit.hand(24, 10);
    }
    if (kit.once('hmph', 0.05)) kit.shout('フンッ', -18, -46, -8, 'paper', 1.2, 900);

    // A shot each beat, the beats closing up from six a second to nearly twenty.
    if (q > VOLLEY_FIRE && q < VOLLEY_LAST) {
      const speed = smoothstep(VOLLEY_FIRE, VOLLEY_LAST - 0.05, q);
      if (kit.every(lerp(150, 45, speed), 'volley')) {
        // Each thrust throws a blast, and as it speeds up, a second hard on its heels.
        const right = kit.flip() > 0;
        const shots = speed > 0.35 ? 2 : 1;
        for (let n = 0; n < shots; n++) {
          const hx = 42;
          const hy = (right ? -6 : 3) + 4 * n;
          const tx = HIT_X - bx + 34 * (kit.random() - 0.5);
          const ty = HIT_Y - by + 56 * (kit.random() - 0.5);
          const dx = tx - hx;
          const dy = ty - hy;
          const far = Math.hypot(dx, dy);
          const v = 430;
          const delay = n * 24;
          const life = (far / v) * 1_000;
          kit.spawn({ kind: 'p09Blast', born: kit.now + delay, life, x: hx, y: hy, vx: (dx / far) * v, vy: (dy / far) * v, rot0: Math.atan2(dy, dx) / DEG, scale0: 1.7, scale1: 1.5 });
          kit.spawn({ kind: 'p09Pop', born: kit.now + delay + life, life: 240, x: tx, y: ty, scale0: 1.2, scale1: 2.4, spin: 300 });
          if (kit.random() < 0.3) {
            kit.spawn({ kind: 'pebble', born: kit.now + delay + life, life: 2_400, x: tx, y: ty, vx: 40 + 80 * kit.random(), vy: -(80 + 120 * kit.random()), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: 400, scale0: 1.4, scale1: 1.3 });
          }
        }
        kit.spawn({ kind: 'p09Muzzle', life: 90, x: 40, y: right ? -6 : 3, scale0: 1.1, scale1: 0.5 });
      }
    }
    // The last: both hands at once, a bigger blast.
    if (kit.once('last', VOLLEY_LAST)) {
      kit.spawn({ kind: 'p09Blast', life: 240, x: 42, y: 0, vx: (HIT_X - bx - 42) / 0.24, vy: (HIT_Y - by) / 0.24, scale0: 2.6, scale1: 2.4 });
      kit.spawn({ kind: 'p09Muzzle', life: 140, x: 40, y: 0, scale0: 2, scale1: 0.8 });
      kit.spawn({ kind: 'p09Pop', born: kit.now + 240, life: 420, x: HIT_X - bx, y: HIT_Y - by, scale0: 2.4, scale1: 5 });
      kit.shout('ドーンッ!', HIT_X - bx - 20, -120, 8, 'fxOrange', 2.6, 1_000);
    }
    if (kit.once('jolt', VOLLEY_LAST + 0.032)) kit.jolt(6);
    if (kit.once('yell0', VOLLEY_FIRE + 0.01)) kit.shout('うおおおっ!', 34, -66, -10, 'fxGold', 2.2, 1_300);
    if (kit.once('rat', 0.26)) kit.shout('ドドドドッ', 110, -112, 6, 'fxOrange', 2.2, 1_100);
    if (kit.once('yell1', 0.38)) kit.shout('だだだだだっ!!', 50, -100, -8, 'fxGold', 2.4, 1_300);

    // The smoke piles up over the boulder, churning; then the wind takes it off to the right.
    if (smoke > 0.01 && clear < 0.99) {
      const churn = Math.floor(e / 120) % 2 === 0;
      for (let i = 0; i < VOLLEY_BANK.length; i++) {
        const puff = VOLLEY_BANK[i];
        if (!puff) continue;
        const [px, py, size] = puff;
        const grown = smoothstep(i * 0.07, 0.35 + i * 0.08, smoke);
        if (grown < 0.01) continue;
        const x = HIT_X - bx + px * (0.5 + 0.5 * smoke) + (90 + 20 * i) * clear * clear;
        const y = HIT_Y - by + py * (0.5 + 0.5 * smoke) - 20 * clear;
        kit.front((i + (churn ? 1 : 0)) % 2 === 0 ? 'p09SmokeA' : 'p09SmokeB', x, y, (i % 2 === 0 ? 1 : -1) * e / (45 + 5 * i), size * grown * (1 - 0.6 * clear), 1 - smoothstep(0.6, 1, clear));
      }
    }
    if (clear > 0.01 && clear < 0.9 && kit.every(70)) {
      kit.spawn({ kind: 'streak', life: 300, x: ROCK_X - 90 - bx + 80 * kit.random(), y: -60 + 80 * kit.random() - by, rot0: 90, vx: 260, scale0: 1.4, scale1: 0.6 });
    }

    // Panting, then smug.
    if (pant > 0.2) {
      kit.hand(-17, 22);
      kit.hand(17, 22);
    }
    if (kit.once('pant0', 0.555)) kit.shout('はぁっ', -40, -30, -8, 'paper', 1, 700);
    if (kit.once('pant1', 0.585)) kit.shout('はぁっ', -46, -42, -6, 'paper', 1, 700);
    if (kit.once('pant2', 0.615)) kit.shout('はぁ…', -42, -52, -4, 'paper', 1, 800);
    if (kit.once('sweat0', 0.57)) kit.sweat();
    if (proud > 0.2) {
      kit.hand(-8, 13);
      kit.hand(9, 14);
    }
    if (kit.once('smirk', 0.665)) kit.shout('やったか…!', -2, -50, -6, 'paper', 1.1, 1_000);

    // Not a scratch: a glint off the boulder, and silence.
    if (kit.once('glint', 0.742)) kit.spawn({ kind: 'glint', life: 900, x: ROCK_X - 14 - bx, y: ROCK_Y - 26 - by, scale0: 0.5, scale1: 2.8, spin: 160 });
    if (kit.once('silence', 0.75)) kit.shout('シーン…', ROCK_X - 30 - bx, -80, 0, 'paper', 1.5, 1_400);
    if (kit.once('shock', 0.805)) kit.shout('ガーン', 0, -42, -8, 'fxPurple', 1.3, 1_600);
    if (kit.once('sweat1', 0.83)) kit.sweat();
    if (kit.once('sweat2', 0.9)) kit.sweat();
    if (fall > 0.01) {
      // Gone pale, dark lines of despair hanging down its face; blank-eyed for the first shock of it.
      kit.tint('fxWhite', 0.22 * fall);
      kit.front('p09Gloom', 0, -8, 0, 1, fall);
      if (q < 0.86) kit.eyes('fxWhite');
    }
    if (fall > 0.3) {
      kit.hand(-22, 16);
      kit.hand(22, 16);
    }

    const heave = 0.5 + 0.5 * Math.sin(e / 95);
    return {
      mouth: fire > 0.2 ? [0.75 + 0.2 * Math.sin(e / 40), 0.1] : pant > 0.2 ? [0.3 + 0.35 * heave, 0] : proud > 0.2 ? [0.04, 0.85 * proud] : fall > 0.2 ? [0.55 * fall, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The elite squad's team pose.
// ═════════════════════════════════════════════════════════════════════════

const SQUAD_MS = 8_000;

/** A pose: the body's lean and drop, both hands (relative to the body), both feet (relative to where it stands). */
interface Pose {
  rot: number;
  dy: number;
  lhx: number;
  lhy: number;
  rhx: number;
  rhy: number;
  lfx: number;
  lfy: number;
  lfr: number;
  rfx: number;
  rfy: number;
  rfr: number;
}

/** Curled up in the air. */
const TUCK: Pose = { rot: 0, dy: -2, lhx: -13, lhy: 4, rhx: 13, rhy: 4, lfx: -7, lfy: 20, lfr: 0, rfx: 7, rfy: 20, rfr: 0 };
/** Leaning out to the left on one leg: one arm arched high over its head, the other flung straight out the other way, the free leg kicked up behind. */
const LEAN_LEFT: Pose = { rot: -22, dy: -2, lhx: -24, lhy: -38, rhx: 40, rhy: -6, lfx: -6, lfy: 27, lfr: 0, rfx: 30, rfy: 14, rfr: -60 };
/** Its mirror image. */
const LEAN_RIGHT: Pose = { rot: 22, dy: -2, lhx: -40, lhy: -6, rhx: 24, rhy: -38, lfx: -30, lfy: 14, lfr: 60, rfx: 6, rfy: 27, rfr: 0 };
/** Down on one knee, one arm flung up and out on a diagonal, the other fist on its hip. */
const KNEEL: Pose = { rot: -8, dy: 7, lhx: -32, lhy: -32, rhx: 28, rhy: 10, lfx: -18, lfy: 27, lfr: 0, rfx: 16, rfy: 25, rfr: 80 };
/** Squatting wide and low, both arms thrown up in a V. */
const SQUAT: Pose = { rot: 6, dy: 7, lhx: -30, lhy: -34, rhx: 32, rhy: -32, lfx: -24, lfy: 27, lfr: -25, rfx: 24, rfy: 27, rfr: 25 };
/** The centre: one arm curled over its head, the other flung out, one knee up. */
const CENTRE: Pose = { rot: 8, dy: -8, lhx: -6, lhy: -40, rhx: 40, rhy: -14, lfx: -6, lfy: 27, lfr: 0, rfx: 20, rfy: 12, rfr: -40 };

interface Member {
  /** Where it stands in the tableau. */
  x: number;
  size: number;
  /** When it lands. */
  land: number;
  pose: Pose;
  /** Which side it leaps in from. */
  from: number;
  /** Behind the centre (the tall pair at the ends) or in front of it (the short pair, crouched low). */
  behind: boolean;
  stamp: string;
  /** What it wears on its head, so each is its own: spiky hair, flowing hair, nothing. */
  wear: 'p09HairSpiky' | 'p09HairLong' | null;
  /** When it topples, and which way. */
  topple: number;
  fall: number;
}
/** The tall pair at the ends first, mirror images; then the short pair crouched in front; the centre last. */
const SQUAD: readonly Member[] = [
  { x: -74, size: 0.82, land: 0.13, pose: LEAN_LEFT, from: -1, behind: true, stamp: 'ビシッ!', wear: 'p09HairSpiky', topple: 0.855, fall: -1 },
  { x: 74, size: 0.86, land: 0.23, pose: LEAN_RIGHT, from: 1, behind: true, stamp: 'バシッ!', wear: null, topple: 0.895, fall: 1 },
  { x: -40, size: 0.6, land: 0.33, pose: KNEEL, from: -1, behind: false, stamp: 'ズバッ!', wear: 'p09HairLong', topple: 0.845, fall: -1 },
  { x: 40, size: 0.5, land: 0.43, pose: SQUAT, from: 1, behind: false, stamp: 'ドドンッ!', wear: null, topple: 0.8, fall: -1 },
];
const SQUAD_LAND = ['land0', 'land1', 'land2', 'land3'] as const;
const SQUAD_TOPPLED = ['down0', 'down1', 'down2', 'down3'] as const;
const SQUAD_LEAP = 0.065;
const SQUAD_MAIN_LEAP = 0.475;
const SQUAD_MAIN_LAND = 0.53;
const SQUAD_MAIN_TOPPLE = 0.822;
const SQUAD_TOPPLE = 0.024;

/** Scratch for a limb placed by `limbAt`. */
const AT = { x: 0, y: 0 };
function limbAt(ox: number, oy: number, rot: number, size: number): void {
  const a = rot * DEG;
  AT.x = (ox * Math.cos(a) - oy * Math.sin(a)) * size;
  AT.y = (ox * Math.sin(a) + oy * Math.cos(a)) * size;
}
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** How far into its pose a member is, from tucked (0) to struck (1), with a little overshoot as it hits it. */
const struck = (q: number, land: number): number => {
  const t = smoothstep(land, land + 0.022, q);
  return t + 0.12 * Math.sin(Math.PI * smoothstep(land + 0.01, land + 0.04, q));
};
/** How far over it has toppled. */
const toppled = (q: number, at: number): number => {
  const t = clamp((q - at) / SQUAD_TOPPLE, 0, 1);
  return t * t;
};

/** Draw a small copy in a pose, in the world: its feet on the ground at `wx`, leaning by `lean`, lifted by `lift`. */
function member(kit: SuperKit, behind: boolean, wx: number, size: number, pose: Pose, wear: Member['wear'], t: number, lean: number, opacity: number, lift: number): void {
  // All drawn in front: the pair at the ends stand clear of it, the pair in front overlap it on purpose.
  const draw = kit.front;
  const bx = kit.body.x;
  const by = kit.body.y;
  const rot = mix(TUCK.rot, pose.rot, t) + lean;
  const dy = mix(TUCK.dy, pose.dy, t);
  // The back pair stand a little further off (higher in the picture), the front pair nearer (lower).
  const ground = GROUND + (behind ? -7 : 9) - by - lift;
  // As it goes over, it rolls off its feet and comes to lie on its side on the ground.
  const over = clamp(Math.abs(lean) / 90, 0, 1);
  const cx = wx - bx + Math.sin(lean * DEG) * 22 * size * over;
  const cy = ground - 26 * size + dy * size * (1 - over);
  limbAt(mix(TUCK.lfx, pose.lfx, t), mix(TUCK.lfy, pose.lfy, t), rot, size);
  draw('foot', cx + AT.x, cy + AT.y, mix(TUCK.lfr, pose.lfr, t) + rot, size * 1.4, opacity);
  limbAt(mix(TUCK.rfx, pose.rfx, t), mix(TUCK.rfy, pose.rfy, t), rot, size);
  draw('foot', cx + AT.x, cy + AT.y, mix(TUCK.rfr, pose.rfr, t) + rot, size * 1.4, opacity);
  draw('buddy', cx, cy, rot, size, opacity);
  draw('p09Armour', cx, cy, rot, size, opacity);
  if (wear) draw(wear, cx, cy, rot, size, opacity);
  palm(kit, cx, cy, mix(TUCK.lhx, pose.lhx, t), mix(TUCK.lhy, pose.lhy, t), rot, size, opacity);
  palm(kit, cx, cy, mix(TUCK.rhx, pose.rhx, t), mix(TUCK.rhy, pose.rhy, t), rot, size, opacity);
}

/** An open hand flung out from a body at (cx, cy), its fingers splayed away from the body. */
function palm(kit: SuperKit, cx: number, cy: number, ox: number, oy: number, rot: number, size: number, opacity: number): void {
  limbAt(ox, oy, rot, size);
  const out = Math.atan2(AT.y, AT.x) / DEG + 90;
  kit.front('thrustPalm', cx + AT.x, cy + AT.y, out, size * 1.5, opacity);
}

const squadHold = (q: number): number => bell(q, 0.53, 0.55, 0.78, 0.8);
const squadGone = (q: number): number => smoothstep(0.925, 0.94, q);
const squadMain = (q: number): number => struck(q, SQUAD_MAIN_LAND) * (1 - smoothstep(0.92, 0.96, q));

/** The camera: a composed wide shot of the whole line, leaning a touch toward each one as it lands. */
function squadCamera(kit: SuperKit, q: number): void {
  let lean = 0;
  for (const m of SQUAD) lean += m.x * 0.18 * bell(q, m.land - 0.04, m.land, m.land + 0.04, m.land + 0.08);
  // From the centre's leap, drift a little wider so the whole line, arms flung out and all, stays in.
  const hold = smoothstep(SQUAD_MAIN_LEAP, SQUAD_MAIN_LAND + 0.03, q);
  const after = smoothstep(0.9, 0.95, q);
  kit.camera(lerp(0.62 - 0.12 * hold, 0.9, after), lerp(lean * (1 - hold), 0, after), lerp(-26, -10, after));
}

/**
 * The squad pose. One at a time, four smaller copies of it somersault in from
 * the edges and land, each with a stamp, in a pose of its own: the tall pair
 * at the ends first, mirror images of each other, leaning out with both arms
 * swept up and a leg kicked out; then the short pair, crouched in front, one
 * down on one knee with a fist to its chest and an arm flung up, one squatting
 * with its arms thrown open. It watches each one land, nodding gravely; then
 * leaps and takes the centre, highest of all: one arm curled over its head,
 * the other flung out, a knee up. A sunburst, a fanfare, everyone frozen. Then
 * the smallest wobbles, tips into the centre, and the tableau goes over like
 * dominoes, leaving the last one standing alone, looking round, until it goes
 * over too.
 */
const fourCloneSquadPose: SuperpowerDef = {
  title: 'Four-Clone Squad Pose',
  ms: SQUAD_MS,
  pose(p, { q, e, k }) {
    const main = squadMain(q);
    const fall = toppled(q, SQUAD_MAIN_TOPPLE) * (1 - smoothstep(0.915, 0.945, q));
    const hop = clamp((q - SQUAD_MAIN_LEAP) / (SQUAD_MAIN_LAND - SQUAD_MAIN_LEAP), 0, 1);
    const hopping = q > SQUAD_MAIN_LEAP && q < SQUAD_MAIN_LAND ? Math.sin(Math.PI * hop) : 0;
    // Watching each one land, gravely, arms folded.
    let latest = 0;
    for (const m of SQUAD) if (q > m.land - SQUAD_LEAP) latest = m.x;
    const watch = bell(q, 0.05, 0.08, 0.45, SQUAD_MAIN_LEAP);
    blend(p, halfLid, 0.6 * watch * k);
    p.gazeX = lerp(p.gazeX, clamp(latest / 50, -1, 1), watch * k);
    let nod = 0;
    for (const m of SQUAD) nod = Math.max(nod, bell(q, m.land + 0.005, m.land + 0.015, m.land + 0.02, m.land + 0.035));
    p.y += 2.5 * nod * k;
    // A crouch, the leap with a somersault, and the pose: dead serious, up on its toes, the highest of them all.
    p.y += 4 * bell(q, SQUAD_MAIN_LEAP - 0.02, SQUAD_MAIN_LEAP - 0.005, SQUAD_MAIN_LEAP - 0.002, SQUAD_MAIN_LEAP + 0.005) * k;
    p.y -= 40 * hopping * k;
    p.rot -= 360 * smoothstep(SQUAD_MAIN_LEAP, SQUAD_MAIN_LAND, q) * (q < SQUAD_MAIN_LAND ? 1 : 0) * k;
    p.rot += CENTRE.rot * main * k;
    p.y += CENTRE.dy * main * k;
    p.stretch += 0.06 * main * k;
    blend(p, fierce, main * k);
    p.gazeX = lerp(p.gazeX, 0.1, main * k);
    p.gazeY = lerp(p.gazeY, -0.1, main * k);
    // Knocked by the smallest: a start, then over it goes, to the left.
    const hit = bell(q, 0.81, 0.815, SQUAD_MAIN_TOPPLE, SQUAD_MAIN_TOPPLE + 0.005);
    blend(p, wide, Math.max(hit, bell(q, 0.775, 0.785, 0.8, 0.81)) * k);
    p.gazeX = lerp(p.gazeX, 0.9, bell(q, 0.775, 0.785, 0.81, 0.82) * k);
    p.gazeY = lerp(p.gazeY, 0.6, bell(q, 0.775, 0.785, 0.81, 0.82) * k);
    p.rot -= 92 * fall * k;
    p.x -= 22 * fall * k;
    p.y += 8 * fall * k;
    blend(p, squeeze, fall * k);
    // Picking itself up, dazed.
    const dazed = bell(q, 0.935, 0.95, 0.97, 0.99);
    blend(p, round, dazed * k);
    p.rot += 2.5 * Math.sin(e / 160) * dazed * k;
    p.blush *= 1 - main * k;
  },
  stage(kit) {
    const { q, e } = kit;
    squadCamera(kit, q);
    const hold = squadHold(q);
    const gone = squadGone(q);
    const main = squadMain(q);
    const fall = toppled(q, SQUAD_MAIN_TOPPLE);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The sunburst behind the tableau, and the ground they stand on.
    if (hold > 0.01) kit.back('p09Burst', 0 - bx, -14 - by, 3 * Math.sin(e / 600), 1 + 0.08 * smoothstep(0.53, 0.6, q), hold);
    kit.back('p09Ground', 0 - bx, GROUND - by, 0, 1, 1, 1.3);

    for (let i = 0; i < SQUAD.length; i++) {
      const m = SQUAD[i];
      if (!m) continue;
      const start = m.land - SQUAD_LEAP;
      if (q < start || gone >= 1) continue;
      if (q < m.land) {
        // Somersaulting in from off the edge of the picture, twice over.
        const t = (q - start) / SQUAD_LEAP;
        const wx = lerp(m.from * 140, m.x, t);
        const lift = 80 * Math.sin(Math.PI * t);
        member(kit, m.behind, wx, m.size, m.pose, m.wear, 0, -720 * t * m.from, 1, lift);
      } else {
        // In its pose; the smallest wobbles first; then over it goes.
        const t = struck(q, m.land);
        const roll = toppled(q, m.topple);
        const wobble = i === 3 ? 16 * Math.sin(e / 42) * bell(q, 0.765, 0.78, 0.8, 0.8) : 0;
        const look = i === 1 ? 6 * Math.sin(e / 90) * bell(q, 0.85, 0.86, 0.885, 0.895) : 0;
        member(kit, m.behind, m.x, m.size, m.pose, m.wear, t * (1 - 0.7 * roll), wobble + look + 90 * m.fall * roll, 1 - gone, 0);
        const down = SQUAD_TOPPLED[i];
        if (down && roll >= 1 && kit.once(down, m.topple)) {
          kit.spawn({ kind: 'puff', life: 520, x: m.x + m.fall * 30 * m.size - bx, y: GROUND - 4 - by, vx: 26 * m.fall, drag: 3, scale0: 1.2, scale1: 2 });
          kit.jolt(1.5);
        }
      }
      const name = SQUAD_LAND[i];
      if (name && kit.once(name, m.land)) {
        kit.jolt(2);
        kit.shout(m.stamp, m.x * 0.85 - bx, -70 - 14 * (i % 2) - by, m.from * 8, i % 2 === 0 ? 'fxOrange' : 'fxPink', 1.5, 900);
        kit.spawn({ kind: 'puff', life: 480, x: m.x - bx - 12, y: GROUND - 3 - by, vx: -40, drag: 3, scale0: 1.2, scale1: 2 });
        kit.spawn({ kind: 'puff', life: 480, x: m.x - bx + 12, y: GROUND - 3 - by, vx: 40, drag: 3, scale0: 1.2, scale1: 2 });
        kit.spawn({ kind: 'glint', life: 340, x: m.x - bx + 14 * m.from, y: GROUND - 50 * m.size - by, scale0: 0.8, scale1: 2.6, spin: 200 });
      }
    }

    // Its own hands and feet: folded while it watches, then the centre pose; over it goes with the rest.
    const tilt = kit.body.rot;
    if (q < SQUAD_MAIN_LEAP - 0.02) {
      kit.hand(-7, 14);
      kit.hand(8, 15);
    } else if (main > 0.01) {
      const t = clamp(main, 0, 1.2) * (1 - 0.7 * fall);
      palm(kit, 0, 0, mix(TUCK.lhx, CENTRE.lhx, t), mix(TUCK.lhy, CENTRE.lhy, t), tilt, 1, Math.min(1, main));
      palm(kit, 0, 0, mix(TUCK.rhx, CENTRE.rhx, t), mix(TUCK.rhy, CENTRE.rhy, t), tilt, 1, Math.min(1, main));
      limbAt(mix(TUCK.lfx, CENTRE.lfx, t), mix(TUCK.lfy, CENTRE.lfy, t), tilt, 1);
      kit.front('foot', AT.x, AT.y, CENTRE.lfr * t + tilt, 1.1, Math.min(1, main));
      limbAt(mix(TUCK.rfx, CENTRE.rfx, t), mix(TUCK.rfy, CENTRE.rfy, t), tilt, 1);
      kit.front('foot', AT.x, AT.y, CENTRE.rfr * t + tilt, 1.1, Math.min(1, main));
    }
    // It wears the squad's armour too, and the captain's horns.
    kit.front('p09Armour', 0, 0, kit.body.rot, 1, 1);
    kit.back('p09Horns', 0, 0, kit.body.rot, 1, 1);
    if (kit.once('nod', 0.24)) kit.shout('うむ', -18, -46, -6, 'paper', 1.1, 700);
    if (kit.once('leap', SQUAD_MAIN_LEAP)) kit.shout('トォッ!', -30, -76, -8, 'paper', 1.4, 800);
    if (kit.once('mainLand', SQUAD_MAIN_LAND)) {
      kit.jolt(3);
      kit.shout('ジャキーン!', 34, -74, 6, 'fxGold', 1.6, 1_100);
      kit.spawn({ kind: 'p09DustRing', life: 460, y: 24, scale0: 0.6, scale1: 2.2 });
    }
    // The fanfare, the flash, glints all round.
    kit.flash(0.5 * bell(q, 0.545, 0.548, 0.552, 0.565));
    if (kit.once('fanfare', 0.56)) kit.shout('ジャジャーン!!', -10, -100, 0, 'fxGold', 2.1, 1_800);
    if (hold > 0.5 && kit.every(200)) {
      kit.spawn({ kind: 'glint', life: 460, x: -100 + 200 * kit.random() - bx, y: -110 + 80 * kit.random() - by, scale0: 0.6, scale1: 2, spin: 120 });
    }
    // The wobble, the topple, the last one standing.
    if (kit.once('wobble', 0.765)) kit.shout('ぐらっ', 46 - bx, -46, 10, 'paper', 1.3, 700);
    if (kit.once('sweat', 0.785)) kit.sweat();
    if (kit.once('tumble', 0.83)) kit.shout('ドテテテッ', -40 - bx, -76, -6, 'paper', 1.6, 1_100);
    if (kit.once('alone', 0.86)) kit.shout('…?', 60 - bx, -76, 8, 'paper', 1.5, 700);
    if (kit.once('last', 0.9)) kit.shout('ドテッ', 70 - bx, -36, 8, 'paper', 1.4, 700);
    // The copies vanish in puffs.
    if (kit.once('poof', 0.925)) {
      for (const m of SQUAD) {
        kit.spawn({ kind: 'puff', life: 480, x: m.x + m.fall * 10 * m.size - bx, y: GROUND - 10 - by, vy: -8, scale0: 1.4 * m.size + 0.4, scale1: 2.2 * m.size + 0.5 });
      }
    }
    const dazed = bell(q, 0.935, 0.95, 0.97, 0.99);
    if (dazed > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 240 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 18 * Math.cos(a), -30 + 4 * Math.sin(a), e / 6, 0.9, dazed * (Math.sin(a) > -0.4 ? 1 : 0.5));
      }
    }

    return {
      mouth: q > SQUAD_MAIN_LEAP && q < SQUAD_MAIN_LAND + 0.01 ? [0.7, 0.2] : hold > 0.2 && q < 0.78 ? [0.06, 0.7] : fall > 0.2 && fall < 1 ? [0.5, 0] : null,
      head: null,
    };
  },
};
// ═════════════════════════════════════════════════════════════════════════
// The green whirlwind and the rice cooker.
// ═════════════════════════════════════════════════════════════════════════

const SEAL_MS = 7_800;
/** The rice cooker, standing far off to the right, and how big it is drawn. */
const COOKER_X = 122;
const COOKER_SCALE = 1.4;
/** The cooker's open top, in the world. */
const MOUTH_Y = GROUND - 17.4 * COOKER_SCALE;
/** Where the lid lies at first, tipped against the cooker's far side. */
const LID_X = COOKER_X + 34;
const LID_Y = GROUND - 3;
/** Where the demon puff floats, high over the cooker. */
const DEMON_X = COOKER_X;
const DEMON_Y = -86;
/** Where it stands beside the cooker once it has dashed over, and where it sits on the lid. */
const STAND_X = COOKER_X - 54;
const SIT_Y = MOUTH_Y - 9.4 * COOKER_SCALE - 25;
/** How big the whirlwind is drawn: its tip in the cooker's mouth, its top up past the cloud. */
const FUNNEL_SCALE = 0.86;

/** The beats. */
const SEAL_DRAW = 0.12;
const SEAL_THRUST = 0.2;
const SEAL_REACH = 0.226;
const SEAL_PULL = 0.27;
const SEAL_IN = 0.555;
const SEAL_DASH = 0.6;
const SEAL_ARRIVE = 0.616;
const SEAL_SLAM = 0.645;
const SEAL_TAG = 0.668;
const SEAL_RATTLE = 0.835;
const SEAL_HOP = 0.856;
const SEAL_SAT = 0.876;
/** The lid tries once more, weakly, under its weight. */
const SEAL_RATTLE2 = 0.896;
const SEAL_HOME = 0.912;
const SEAL_BACK = 0.942;

const sealSet = (q: number): number => bell(q, 0.03, 0.09, SEAL_IN, SEAL_IN + 0.02);
const sealDraw = (q: number): number => bell(q, SEAL_DRAW, 0.175, SEAL_THRUST - 0.004, SEAL_THRUST + 0.006);
/** The wave pouring out of its palms, from the thrust until the cloud is in. */
const sealWave = (q: number): number => bell(q, SEAL_THRUST, SEAL_THRUST + 0.012, SEAL_IN, SEAL_IN + 0.02);
/** The cloud being dragged down, 0..1. */
const sealPull = (q: number): number => smoothstep(SEAL_PULL, SEAL_IN, q);
/** The whirlwind standing over the cooker: it rises out of the mouth, then is swallowed after the cloud. */
const sealFunnel = (q: number): number => smoothstep(0.236, 0.27, q) * (1 - smoothstep(SEAL_IN, SEAL_IN + 0.025, q));
const sealSpent = (q: number): number => bell(q, 0.69, 0.71, SEAL_RATTLE, SEAL_RATTLE + 0.006);
const sealSit = (q: number): number => bell(q, SEAL_HOP, SEAL_SAT, SEAL_HOME, SEAL_HOME + 0.004);

/** Where its body is in the world: home, the dash to the cooker, the hop on to the lid, the hop home. */
const SEAL_BODY = { x: 0, y: 0 };
function sealBody(q: number): void {
  SEAL_BODY.x = 0;
  SEAL_BODY.y = 0;
  if (q < SEAL_DASH) return;
  if (q < SEAL_HOP) {
    const t = smoothstep(SEAL_DASH, SEAL_ARRIVE, q);
    SEAL_BODY.x = STAND_X * (1 - (1 - t) * (1 - t));
    return;
  }
  if (q < SEAL_HOME) {
    const at = arcAt(smoothstep(SEAL_HOP, SEAL_SAT, q), STAND_X, 0, COOKER_X, SIT_Y, 26);
    SEAL_BODY.x = at.x;
    SEAL_BODY.y = at.y;
    return;
  }
  const at = arcAt(smoothstep(SEAL_HOME, SEAL_BACK, q), COOKER_X, SIT_Y, 0, 0, 34);
  SEAL_BODY.x = at.x;
  SEAL_BODY.y = at.y;
}

/** Where the cloud is: dragged round and round the whirlwind, faster and tighter, down into the cooker. */
const PUFF = { x: 0, y: 0, a: 0, size: 1, behind: false };
function puffAt(q: number): void {
  const pull = sealPull(q);
  const sink = Math.pow(pull, 1.35);
  const caught = smoothstep(SEAL_REACH, SEAL_PULL, q);
  PUFF.a = Math.PI * 2 * (5.5 * Math.pow(pull, 1.6) + 0.35 * caught);
  const r = 26 * caught * (1 - sink);
  PUFF.x = DEMON_X + r * Math.cos(PUFF.a);
  PUFF.y = lerp(DEMON_Y, MOUTH_Y - 6, sink) + 0.22 * r * Math.sin(PUFF.a);
  PUFF.size = lerp(1.5, 0.22, sink);
  PUFF.behind = Math.sin(PUFF.a) < -0.2 && caught > 0.5;
}

/** Where the lid is, and how it is turned: tipped against the cooker, snatched up, slammed down, rattling. */
const LID = { x: 0, y: 0, rot: 0 };
function lidAt(q: number, e: number): void {
  if (q < SEAL_ARRIVE + 0.004) {
    LID.x = LID_X;
    LID.y = LID_Y;
    LID.rot = 68;
    return;
  }
  // Snatched up high over the cooker, then slammed down.
  const lift = smoothstep(SEAL_ARRIVE + 0.004, SEAL_SLAM - 0.008, q);
  const slam = smoothstep(SEAL_SLAM - 0.008, SEAL_SLAM, q);
  LID.x = lerp(LID_X, COOKER_X, lift);
  LID.y = lerp(lerp(LID_Y, MOUTH_Y - 34, lift), MOUTH_Y, slam) - 20 * Math.sin(Math.PI * lift) * (1 - slam);
  LID.rot = lerp(68, -10, lift) * (1 - slam);
  // The rattle: it jumps once, and again weakly under its weight.
  const jump = blip(q, SEAL_RATTLE, 0.006, 0.016) + 0.4 * blip(q, SEAL_RATTLE2, 0.005, 0.014);
  LID.y -= 6 * jump;
  LID.rot += 9 * Math.sin(e / 14) * jump;
}

/** The camera for each shot. */
function sealCamera(kit: SuperKit, q: number): void {
  if (q < SEAL_THRUST) {
    // Wide: it faces the cooker across the ground, the demon puff sneering over it; then one slow push in on the wind-up.
    const t = smoothstep(0.075, 0.195, q);
    kit.camera(lerp(0.62, 1.22, t), lerp(60, 6, t), -6);
  } else if (q < SEAL_IN + 0.02) {
    // Cut wide on the flash of the thrust: the wave pours across, the whirlwind stands over the cooker.
    kit.camera(0.54, 62, -36, 2 * smoothstep(SEAL_PULL, SEAL_IN, q) * (1 - smoothstep(SEAL_IN - 0.01, SEAL_IN + 0.02, q)));
  } else if (q < SEAL_SLAM) {
    // Easing in and over as it dashes across and snatches up the lid.
    const t = smoothstep(SEAL_IN + 0.02, SEAL_ARRIVE + 0.01, q);
    kit.camera(lerp(0.54, 0.72, t), lerp(62, COOKER_X - 24, t), -20);
  } else if (q < 0.69) {
    // Cut close on the flash of the slam: the lid, the seal.
    kit.camera(1.22, COOKER_X - 22, -10);
  } else if (q < SEAL_HOME) {
    // Medium: spent beside it; the rattle; it sits on it.
    kit.camera(0.92, COOKER_X - 30, -16);
  } else {
    // Back home, following it on the same curve as its hop.
    const t = smoothstep(SEAL_HOME, SEAL_BACK, q);
    kit.camera(lerp(0.92, 1, t), lerp(COOKER_X - 30, 0, t), lerp(-16, 0, t));
  }
}

/**
 * The sealing wave. Far off to its right stands a little electric rice
 * cooker, lid off, and over it floats a sneering demon puff of dark cloud. It
 * sets its feet, draws both hands back, and thrusts both palms out with a
 * yell: a band of green light pours across and wraps the cloud in a
 * whirlwind, which rises out of the cooker's mouth as a spinning funnel. Its
 * palms circle with the wind and the cloud is dragged round and round, faster
 * and tighter, down into the pot. It dashes over, snatches up the lid, slams
 * it on, slaps a paper seal across it, and sags against it, spent. The lid
 * rattles once; it hops up and sits on it, arms folded, and then hops home.
 */
const cloudSealingWhirlwind: SuperpowerDef = {
  title: 'Cloud-Sealing Whirlwind',
  costume: { body: 'robe' },
  ms: SEAL_MS,
  pose(p, { q, e, k }) {
    const set = sealSet(q);
    const draw = sealDraw(q);
    const wave = sealWave(q);
    const pull = sealPull(q);
    const spent = sealSpent(q);
    const sit = sealSit(q);
    puffAt(q);
    sealBody(q);
    p.x += SEAL_BODY.x * k;
    p.y += SEAL_BODY.y * k;
    // Feet set wide and low, eyes up on the cloud.
    p.y += 3 * set * k;
    p.stretch -= 0.05 * set * k;
    blend(p, fierce, set * k);
    p.gazeX = lerp(p.gazeX, 0.9, set * k);
    p.gazeY = lerp(p.gazeY, lerp(-0.7, 0.2, pull), set * k);
    // Drawn back the other way, coiled.
    p.rot -= 10 * draw * k;
    p.x -= 5 * draw * k;
    blend(p, squeeze, 0.4 * draw * k);
    // The thrust: thrown forward, then straining as it swings with the wind.
    const thrust = bell(q, SEAL_THRUST - 0.004, SEAL_THRUST + 0.006, SEAL_THRUST + 0.03, SEAL_THRUST + 0.06);
    p.rot += (6 + 6 * thrust) * wave * k;
    p.x += (3 + 4 * thrust) * wave * k;
    p.stretch += 0.08 * thrust * k;
    blend(p, wide, thrust * k);
    p.x += 1.8 * Math.cos(PUFF.a) * wave * (1 - thrust) * k + (0.4 + 1.2 * pull) * Math.sin(e / 21) * wave * k;
    p.y += 0.9 * Math.sin(PUFF.a) * wave * (1 - thrust) * k;
    blend(p, squeeze, 0.55 * wave * pull * k);
    // The dash: stretched flat along it.
    const dash = bell(q, SEAL_DASH, SEAL_DASH + 0.004, SEAL_ARRIVE - 0.004, SEAL_ARRIVE + 0.004);
    p.stretch -= 0.22 * dash * k;
    p.rot += 14 * dash * k;
    // Up on its toes for the lid, then down hard with the slam.
    const reach = bell(q, SEAL_ARRIVE, SEAL_ARRIVE + 0.01, SEAL_SLAM - 0.01, SEAL_SLAM - 0.004);
    const slam = bell(q, SEAL_SLAM - 0.006, SEAL_SLAM, SEAL_SLAM + 0.012, SEAL_SLAM + 0.03);
    p.stretch += 0.1 * reach * k - 0.12 * slam * k;
    p.rot += 10 * reach * k + 14 * slam * k;
    p.y += 3 * slam * k;
    blend(p, wide, reach * k);
    blend(p, fierce, Math.max(slam, bell(q, SEAL_TAG - 0.01, SEAL_TAG, SEAL_TAG + 0.012, SEAL_TAG + 0.02)) * k);
    p.gazeX = lerp(p.gazeX, 0.8, Math.max(reach, slam) * k);
    p.gazeY = lerp(p.gazeY, 0.4, Math.max(reach, slam) * k);
    // Spent: sagging against the cooker, panting.
    blend(p, sad, 0.6 * spent * k);
    blend(p, halfLid, 0.7 * spent * k);
    p.pear += 0.22 * spent * k;
    p.y += (3 + 0.9 * Math.sin(e / 95)) * spent * k;
    p.rot += 7 * spent * k;
    p.gazeY = lerp(p.gazeY, 0.5, spent * k);
    // The rattle: it jumps.
    const start = bell(q, SEAL_RATTLE, SEAL_RATTLE + 0.006, SEAL_RATTLE + 0.02, SEAL_RATTLE + 0.03);
    blend(p, round, start * k);
    p.y -= 7 * start * k;
    p.gazeX = lerp(p.gazeX, 0.9, start * k);
    // Sitting on the lid, arms folded, not budging; it bounces once when the lid tries again.
    const landed = bell(q, SEAL_SAT - 0.004, SEAL_SAT + 0.002, SEAL_SAT + 0.008, SEAL_SAT + 0.022);
    p.stretch -= (0.06 * sit + 0.12 * landed) * k;
    p.y -= 3 * blip(q, SEAL_RATTLE2, 0.005, 0.014) * k;
    blend(p, halfLid, sit * k);
    blend(p, fierce, 0.4 * sit * k);
    p.gazeX = lerp(p.gazeX, -0.5, sit * k);
    p.gazeY = lerp(p.gazeY, 0.1, sit * k);
    // The hops: stretched in the air.
    const air = bell(q, SEAL_HOP, SEAL_HOP + 0.006, SEAL_SAT - 0.006, SEAL_SAT) + bell(q, SEAL_HOME, SEAL_HOME + 0.006, SEAL_BACK - 0.008, SEAL_BACK);
    p.stretch += 0.08 * air * k;
  },
  stage(kit) {
    const { q, e } = kit;
    sealCamera(kit, q);
    // Hard cuts under flashes: wide on the thrust, close on the slam.
    if (kit.once('cutThrust', SEAL_THRUST)) kit.cut();
    if (kit.once('cutSlam', SEAL_SLAM)) kit.cut();
    const set = sealSet(q);
    const draw = sealDraw(q);
    const wave = sealWave(q);
    const pull = sealPull(q);
    const funnel = sealFunnel(q);
    const spent = sealSpent(q);
    const sit = sealSit(q);
    const bx = kit.body.x;
    const by = kit.body.y;
    puffAt(q);
    lidAt(q, e);

    // The ground, a pool of green light under the whirlwind, the sky dimmed while it roars.
    kit.back('p09Ground', 60 - bx, GROUND - by, 0, 1, 1, 2);
    if (funnel > 0.01) {
      kit.back('p09GreenVeil', DEMON_X - bx, -40 - by, 0, 1, 0.5 * funnel);
      kit.back('p09GreenPool', COOKER_X - bx, GROUND - by, 0, 1 + 0.06 * Math.sin(e / 60), funnel);
    }
    if (wave > 0.01) kit.tint('fxGreen', 0.08 * wave);

    // The cooker; its open mouth while the lid is off; a green glow in it as the cloud goes in.
    const shake = 1.2 * Math.sin(e / 13) * (blip(q, SEAL_RATTLE, 0.006, 0.016) + 0.4 * blip(q, SEAL_RATTLE2, 0.005, 0.014));
    const potX = COOKER_X + shake - bx;
    kit.front('p09CookerPot', potX, GROUND - by, 0, COOKER_SCALE);
    const lidOn = q >= SEAL_SLAM;
    if (!lidOn) kit.front('p09CookerMouth', potX, GROUND - by, 0, COOKER_SCALE);

    // The whirlwind: its back half, the cloud inside it, its front half, flicking as it spins.
    const flick = Math.floor(e / 55) % 2 === 0;
    const fx = COOKER_X - bx;
    const fy = MOUTH_Y - 1 - by;
    const fsize = FUNNEL_SCALE * (0.15 + 0.85 * funnel);
    const sway = 1 + 0.04 * Math.sin(e / 80);
    if (funnel > 0.01) kit.front('p09FunnelBack', fx, fy, 2 * Math.sin(e / 140), fsize, funnel, sway);

    // The demon puff: sneering, then caught, howling, dragged round and down.
    const inside = smoothstep(SEAL_IN - 0.01, SEAL_IN, q);
    if (inside < 1) {
      const caught = q > SEAL_REACH;
      const bob = caught ? 0 : 2.5 * Math.sin(e / 260);
      const spin = caught ? 18 * Math.sin(PUFF.a) + 30 * pull : 4 * Math.sin(e / 400);
      const smear = 1 + 0.5 * pull * (1 - pull) * 4 * 0.5;
      kit.front(caught ? 'p09DarkCloudPanic' : 'p09DarkCloud', PUFF.x - bx, PUFF.y + bob - by, spin, PUFF.size, (1 - inside) * (PUFF.behind ? 0.75 : 1), smear);
    }
    if (funnel > 0.01) kit.front(flick ? 'p09FunnelA' : 'p09FunnelB', fx, fy, 2 * Math.sin(e / 140), fsize, funnel, sway);
    // Wind flung round the cloud while it is caught, and debris sucked in off the ground.
    const around = wave * (1 - pull) * smoothstep(SEAL_REACH - 0.005, SEAL_REACH + 0.02, q);
    if (around > 0.01) {
      kit.front('p09Swirl', PUFF.x - bx, PUFF.y - by, (-e / 3) % 360, PUFF.size * 1.2, 0.85 * around);
      for (let i = 0; i < 3; i++) {
        const a = e / 160 + (i * Math.PI * 2) / 3;
        kit.front('p09WindCurl', PUFF.x - bx + 36 * PUFF.size * Math.cos(a), PUFF.y - by + 14 * PUFF.size * Math.sin(a), a / DEG + 90, 1.3, around);
      }
    }
    if (funnel > 0.5 && kit.every(90)) {
      const side = kit.flip();
      kit.spawn({ kind: kit.random() < 0.5 ? 'leafBit' : 'pebble', life: 700, x: fx + side * (70 + 30 * kit.random()), y: GROUND - 4 - by, vx: -side * 120, vy: -60 - 60 * kit.random(), spin: 600 * side, scale0: 1.1, scale1: 0.4 });
      kit.spawn({ kind: 'streak', life: 300, x: fx + side * (60 + 40 * kit.random()), y: GROUND - 10 - 30 * kit.random() - by, rot0: 90, vx: -side * 200, scale0: 1.2, scale1: 0.5 });
    }

    // The palms: drawn back, then thrust at it, circling together with the wind.
    const thrown = smoothstep(SEAL_THRUST - 0.004, SEAL_THRUST + 0.008, q);
    const ring = 7 * wave * (1 - smoothstep(SEAL_IN - 0.03, SEAL_IN, q));
    const hx = lerp(-30, 36, thrown) + ring * Math.cos(PUFF.a);
    const hy = lerp(12, -6, thrown) + 0.7 * ring * Math.sin(PUFF.a);
    if (set > 0.05 && q < SEAL_IN + 0.02) {
      if (thrown < 0.5) {
        kit.hand(lerp(-22, hx, draw), lerp(14, hy - 5, draw));
        kit.hand(lerp(22, hx + 3, draw), lerp(14, hy + 5, draw));
      } else {
        kit.front('thrustPalm', hx, hy - 5, 62, 1.2);
        kit.front('thrustPalm', hx - 2, hy + 6, 78, 1.2);
      }
    }
    if (set > 0.3 && q < SEAL_DASH) {
      kit.front('foot', -16, 28, -10, 1.1);
      kit.front('foot', 17, 28, 10, 1.1);
    }

    // The wave: a twisting band of green light from the palms across to the cloud.
    if (wave > 0.01) {
      const reach = smoothstep(SEAL_THRUST, SEAL_REACH, q);
      const ox = hx + 8;
      const oy = hy;
      const tx = lerp(ox, PUFF.x - 24 * PUFF.size - bx, reach);
      const ty = lerp(oy, PUFF.y - by, reach);
      const dx = tx - ox;
      const dy = ty - oy;
      const length = Math.max(1, Math.hypot(dx, dy));
      const thick = (1.3 - 0.4 * pull) * (1 + 0.08 * Math.sin(e / 30));
      kit.front(flick ? 'p09WaveA' : 'p09WaveB', ox, oy, Math.atan2(dy, dx) / DEG, thick * wave, 1, length / (10 * thick * Math.max(0.05, wave)));
      kit.front('p09PalmGlow', ox - 2, oy, e / 5, 0.9, 0.6 * wave);
    }
    if (kit.once('rumble', 0.05)) kit.shout('ゴゴゴ', -54, -36, -8, 'paper', 1.1, 1_000);
    if (kit.once('sneer', 0.07)) kit.shout('ケケケ', DEMON_X - 30 - bx, DEMON_Y - 34 - by, 8, 'fxPurple', 1.5, 1_000);
    if (kit.once('yell', SEAL_THRUST)) {
      kit.shout('はぁーっ!!', -10, -64, -8, 'fxGreen', 2.1, 1_400);
      kit.jolt(2.5);
      kit.spawn({ kind: 'shockRing', life: 360, x: 42, y: -6, scale0: 0.3, scale1: 1.2 });
    }
    if (kit.once('caught', SEAL_REACH + 0.012)) kit.shout('ぎゃーっ!', DEMON_X + 26 - bx, DEMON_Y - 40 - by, 10, 'fxPurple', 1.5, 1_000);
    if (kit.once('roar', 0.33)) kit.shout('ゴオオオッ', DEMON_X - 70 - bx, -128 - by, -6, 'fxGreen', 1.9, 1_500);
    if (kit.once('strain', 0.42)) kit.shout('ぐぐぐ…!', -50, -48, -6, 'paper', 1.3, 1_200);
    if (kit.once('sweat0', 0.44)) kit.sweat();
    kit.shake((0.5 + 1.1 * pull) * funnel);

    // In it goes: a gulp, a flash of green in the mouth.
    if (kit.once('in', SEAL_IN)) {
      kit.shout('シュポンッ!', COOKER_X - 30 - bx, MOUTH_Y - 46 - by, 8, 'fxGreen', 1.6, 900);
      kit.spawn({ kind: 'p09PalmGlow', life: 260, x: COOKER_X - bx, y: MOUTH_Y - 4 - by, scale0: 1.4, scale1: 3 });
      kit.jolt(2);
    }

    // The dash: afterimages left along the ground behind it.
    const trail = bell(q, SEAL_DASH, SEAL_DASH + 0.004, SEAL_ARRIVE, SEAL_ARRIVE + 0.014);
    if (trail > 0.01) {
      for (let i = 1; i <= 3; i++) {
        const back = Math.max(0, SEAL_BODY.x - i * 18);
        kit.back('buddy', back - bx, -by, 8, 1, trail * (0.42 - 0.11 * i));
      }
    }
    if (kit.once('dash', SEAL_DASH)) {
      kit.shout('シュタッ', 20, -44, -6, 'paper', 1.2, 600);
      kit.spawn({ kind: 'dust', life: 420, x: -14, y: 24, vx: -60, scale0: 1.4, scale1: 2.6 });
    }

    // The lid, snatched up, slammed on; the seal slapped across it.
    kit.front('p09CookerLid', LID.x + shake - bx, LID.y - by, LID.rot, COOKER_SCALE);
    const holding = q > SEAL_ARRIVE && q < SEAL_SLAM + 0.012;
    if (holding) {
      kit.hand(LID.x - bx - 6, LID.y - 15 - by);
      kit.hand(LID.x - bx - 22, LID.y - 4 - by);
    }
    if (kit.once('slam', SEAL_SLAM)) {
      kit.jolt(4);
      kit.shout('バンッ!', COOKER_X - 20 - bx, MOUTH_Y - 52 - by, -8, 'paper', 1.7, 800);
      kit.spawn({ kind: 'burst', life: 140, x: COOKER_X - bx, y: MOUTH_Y - 6 - by, scale0: 0.6, scale1: 1.3 });
      kit.spawn({ kind: 'dust', life: 460, x: COOKER_X - 26 - bx, y: GROUND - 2 - by, vx: -40, scale0: 1.2, scale1: 2.4 });
      kit.spawn({ kind: 'dust', life: 460, x: COOKER_X + 26 - bx, y: GROUND - 2 - by, vx: 40, scale0: 1.2, scale1: 2.4 });
    }
    kit.flash(Math.max(0.6 * bell(q, SEAL_SLAM, SEAL_SLAM + 0.002, SEAL_SLAM + 0.005, SEAL_SLAM + 0.01), 0.55 * blip(q, SEAL_THRUST, 0.002, 0.008)));
    const tag = smoothstep(SEAL_TAG - 0.004, SEAL_TAG, q);
    if (tag > 0.01) {
      const flutter = 6 * Math.sin(e / 16) * blip(q, SEAL_RATTLE, 0.006, 0.02);
      kit.front('p09Tag', COOKER_X + shake - bx, LID.y - 1 - by, 3 + flutter, COOKER_SCALE * (1 + 0.6 * (1 - tag)), tag);
    }
    const slap = bell(q, SEAL_SLAM + 0.012, SEAL_TAG - 0.002, SEAL_TAG + 0.008, SEAL_TAG + 0.02);
    if (slap > 0.01) kit.hand(lerp(28, COOKER_X - 2 - bx, slap), lerp(-4, MOUTH_Y - 2 - by, slap));
    if (kit.once('slap', SEAL_TAG)) {
      kit.shout('ペタッ', COOKER_X + 12 - bx, MOUTH_Y - 40 - by, 8, 'fxRed', 1.4, 800);
      kit.spawn({ kind: 'glint', life: 420, x: COOKER_X + 4 - bx, y: MOUTH_Y - 12 - by, scale0: 0.5, scale1: 2, spin: 200 });
    }

    // Spent: sagging against the cooker, one hand on it, panting. Then the rattle, and it sits on the lid.
    if (spent > 0.2) {
      kit.hand(COOKER_X - 26 - bx, GROUND - 16 - by);
      kit.hand(-14, 22);
    }
    if (kit.once('pant', 0.72)) kit.shout('ぜぇ… ぜぇ…', -40, -44, -6, 'paper', 1.2, 1_400);
    if (kit.once('sweat1', 0.73)) kit.sweat();
    if (kit.once('sweat2', 0.79)) kit.sweat();
    if (kit.once('rattle', SEAL_RATTLE)) {
      kit.shout('カタッ', COOKER_X + 12 - bx, MOUTH_Y - 44 - by, 10, 'paper', 1.4, 700);
      kit.jolt(1.5);
    }
    if (kit.once('rattle2', SEAL_RATTLE2)) kit.shout('カタ…', COOKER_X + 30 - bx, MOUTH_Y - 30 - by, 10, 'paper', 1, 600);
    if (kit.once('sit', SEAL_SAT)) {
      kit.shout('ドスッ', -46, -30, -6, 'paper', 1.3, 800);
      kit.jolt(2);
    }
    if (sit > 0.3) {
      kit.hand(-7, 14);
      kit.hand(8, 15);
      kit.front('foot', -14, 25, 60, 1.05, sit);
      kit.front('foot', 14, 25, -60, 1.05, sit);
    }
    if (kit.once('humph', 0.884)) kit.shout('フンッ', 28, -44, 8, 'paper', 1.1, 800);

    const panting = 0.5 + 0.5 * Math.sin(e / 95);
    const yell = bell(q, SEAL_THRUST - 0.004, SEAL_THRUST + 0.004, SEAL_THRUST + 0.06, SEAL_THRUST + 0.09);
    return {
      mouth: yell > 0.1 ? [0.95 * yell, 0.1] : wave > 0.2 ? [0.3, 0] : spent > 0.2 ? [0.3 + 0.35 * panting, 0] : sit > 0.5 ? [0.03, 0] : null,
      head: null,
    };
  },
};
// ═════════════════════════════════════════════════════════════════════════
// The crimson aura that multiplies its power.
// ═════════════════════════════════════════════════════════════════════════

const RED_MS = 8_000;
/** The moments it steps up: times two, times three, times four. */
const STEPS = [0.1, 0.25, 0.4] as const;
const STEP_NAMES = ['step0', 'step1', 'step2'] as const;
const STEP_TEXT = ['×2!', '×3!!', '×4!!!'] as const;
/** The rock it punches, far off to the right, standing on the ground. */
const RED_ROCK_X = 172;
const RED_ROCK_SCALE = 2.4;
const RED_ROCK_Y = GROUND - 16.4 * RED_ROCK_SCALE;
/** Where it stops, fist in the rock. */
const RED_STAND = RED_ROCK_X - 18 * RED_ROCK_SCALE - 36;
/** Where the fist lands. */
const RED_HIT_X = RED_ROCK_X - 17 * RED_ROCK_SCALE;
const RED_HIT_Y = -2;
/** The beats of the punch: the wind-up, the dash, the hit (and a hit-stop), the rock bursting. */
const RED_WIND = 0.47;
const RED_DASH = 0.52;
const RED_HIT = 0.535;
const RED_BREAK = 0.546;
/** The aura goes out; every part of it aches; then it shuffles home, stiff as a board. */
const RED_OUT = 0.64;
const RED_ACHE = 0.7;
const RED_SHUFFLES = [0.76, 0.8, 0.84, 0.88, 0.92] as const;
const RED_SHUFFLE_NAMES = ['creak0', 'creak1', 'creak2', 'creak3', 'creak4'] as const;
const RED_CREAK_TEXT = ['ギシッ', 'ミシッ', 'ギギッ', 'ミシミシ', 'ギシッ'] as const;
const RED_SHUFFLE_MS = 0.016;

/** The aura: on with the first step, out after the punch (it gutters, flicking off). */
const redOn = (q: number): number => smoothstep(STEPS[0], STEPS[0] + 0.006, q) * (1 - smoothstep(RED_OUT, RED_OUT + 0.03, q));
function redLevel(q: number): number {
  let level = 0;
  for (const t of STEPS) level += smoothstep(t, t + 0.012, q);
  return level;
}
function redSurge(q: number): number {
  let most = 0;
  for (const t of STEPS) most = Math.max(most, bell(q, t, t + 0.005, t + 0.02, t + 0.055));
  return most;
}
const redGather = (q: number): number => bell(q, 0.02, 0.06, STEPS[0], STEPS[0] + 0.01);
const redStrain = (q: number): number => bell(q, STEPS[1], 0.33, RED_WIND - 0.01, RED_WIND + 0.01);
const redWind = (q: number): number => bell(q, RED_WIND, RED_WIND + 0.03, RED_DASH - 0.004, RED_DASH);
const redPunch = (q: number): number => bell(q, RED_DASH, RED_HIT, RED_ACHE, RED_ACHE + 0.03);
const redToll = (q: number): number => bell(q, RED_ACHE - 0.005, RED_ACHE, 0.965, 0.99);

/** How far home it has shuffled, 0..1, in stiff jerks. */
function redShuffled(q: number): number {
  let done = 0;
  for (const t of RED_SHUFFLES) done += smoothstep(t, t + RED_SHUFFLE_MS, q);
  return done / RED_SHUFFLES.length;
}
/** Where it is in the world: home, then the dash to the rock, then shuffling home. */
function redX(q: number): number {
  if (q < RED_DASH) return 0;
  const t = smoothstep(RED_DASH, RED_HIT, q);
  return RED_STAND * Math.min(1, t * 1.1) * (1 - redShuffled(q));
}

/** The top of the rock, knocked flying when it bursts. */
const RED_TOP_TOSS = { x: RED_ROCK_X + 4, y: RED_ROCK_Y, vx: 150, vy: -230, gravity: 560, floor: GROUND - 6, bounce: 0.3, grip: 0.5, spin: 320 };
const RED_TOP = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** The camera for each shot. */
function redCamera(kit: SuperKit, q: number): void {
  const x = redX(q);
  if (q < STEPS[0]) {
    // Close: gathering itself.
    kit.camera(1.2, 0, -6);
  } else if (q < STEPS[1]) {
    // Jumps back as it flares, then creeps in.
    kit.camera(0.92 + 0.12 * smoothstep(STEPS[0] + 0.02, STEPS[1], q), 0, -14);
  } else if (q < STEPS[2]) {
    // Further back, leaning, for the bigger blaze; creeping in on the strain.
    kit.camera(0.82 + 0.16 * smoothstep(STEPS[1] + 0.02, STEPS[2], q), 0, -18, 3);
  } else if (q < RED_WIND) {
    // Times four: pushed in on its eyes, the blaze still round it.
    kit.camera(lerp(0.98, 1.42, smoothstep(STEPS[2], STEPS[2] + 0.04, q)), -4, -6);
  } else if (q < RED_OUT + 0.03) {
    // Cut wide on a flash: the rock far off, the aura still in the left of the picture; the dash; the burst.
    // Then creeping in on it, fist still in.
    const t = smoothstep(RED_BREAK + 0.02, RED_OUT + 0.03, q);
    kit.camera(lerp(0.42, 0.68, t), lerp(80, RED_STAND + 20, t), lerp(-30, -22, t));
  } else {
    // Medium, following it home.
    kit.camera(1, x + 12 * (1 - smoothstep(0.76, 0.96, q)), -8);
  }
}

/**
 * The crimson aura. Fists clenched, it gathers itself, shut-eyed, a red heat
 * rising off it. Times two: it flares into a roaring crimson aura and its
 * whole body flushes red. Times three: bigger, the ground cracking, a vein
 * throbbing. Times four: bigger still, the sky darkening, close on its eyes.
 * Cut wide: a great rock far off. It draws its fist back and is across the
 * ground in a red streak, fist into the rock, a hit-stop, and the rock
 * bursts. The aura gutters out in steam; then everything aches at once, and
 * it shuffles home stiff as a board, creaking at every step.
 */
const crimsonPowerUpRush: SuperpowerDef = {
  title: 'Crimson Power-Up Rush',
  costume: { head: 'spikyHair', body: 'martialGi' },
  ms: RED_MS,
  pose(p, { q, e, k }) {
    const gather = redGather(q);
    const on = redOn(q);
    const level = redLevel(q);
    const surge = redSurge(q);
    const strain = redStrain(q);
    const wind = redWind(q);
    const punch = redPunch(q);
    const toll = redToll(q);
    p.x += redX(q) * k;
    // Gathering: crouched, eyes shut, trembling.
    blend(p, squeeze, gather * k);
    p.y += 3 * gather * k;
    p.stretch -= 0.04 * gather * k;
    p.x += 0.6 * Math.sin(e / 23) * gather * k;
    // Each step: up, wide, then fierce and shaking harder.
    blend(p, fierce, on * (1 - toll) * k);
    blend(p, wide, 0.6 * surge * k);
    p.stretch += 0.07 * surge * k;
    p.y -= 3 * surge * k - 2 * on * (1 - punch) * k;
    p.x += (0.3 + 0.35 * level) * Math.sin(e / 19) * on * (1 - wind) * (1 - punch) * k;
    p.gazeX = lerp(p.gazeX, 0.15, on * k);
    // The strain: screwing up its eyes.
    blend(p, squeeze, 0.45 * strain * (0.5 + 0.5 * Math.sin(e / 140)) * k);
    // The wind-up: leaning back, low, eyes on the rock.
    p.rot -= 10 * wind * k;
    p.x -= 6 * wind * k;
    p.y += 3 * wind * k;
    p.gazeX = lerp(p.gazeX, 0.95, Math.max(wind, punch) * (1 - toll) * k);
    // The dash: stretched flat along the ground.
    const dash = bell(q, RED_DASH, RED_DASH + 0.003, RED_HIT - 0.002, RED_HIT + 0.002);
    p.stretch -= 0.24 * dash * k;
    // The punch: lunging into it; the hit shoves it back a touch and it settles.
    p.rot += 12 * punch * k;
    blend(p, wide, 0.5 * bell(q, RED_HIT, RED_HIT + 0.002, RED_BREAK + 0.01, RED_BREAK + 0.03) * k);
    if (q > RED_BREAK) p.x -= 4 * springAt((q - RED_BREAK) * (RED_MS / 1000), 3, 6) * punch * k;
    // The toll: eyes screwed up, slanted with pain, juddering; stiff as a board.
    blend(p, squeeze, toll * k);
    p.slant = lerp(p.slant, 14, toll * k);
    p.x += 0.5 * Math.sin(e / 13) * toll * k;
    const ache = bell(q, RED_ACHE, RED_ACHE + 0.004, RED_ACHE + 0.02, RED_ACHE + 0.04);
    p.stretch += 0.08 * ache * k;
    p.y -= 3 * ache * k;
    // Each shuffle home: a jerk, a hop, a lurch the other way.
    let jerk = 0;
    for (let i = 0; i < RED_SHUFFLES.length; i++) {
      const t = RED_SHUFFLES[i] ?? 0;
      jerk += (i % 2 === 0 ? 1 : -1) * bell(q, t, t + 0.004, t + RED_SHUFFLE_MS, t + RED_SHUFFLE_MS + 0.012);
      p.y -= 3 * bell(q, t, t + 0.006, t + 0.01, t + RED_SHUFFLE_MS) * k;
    }
    p.rot += 5 * jerk * k;
  },
  stage(kit) {
    const { q, e } = kit;
    redCamera(kit, q);
    // A hard cut from the close-up on its eyes to the wide shot of the rock, under a red-white flash.
    if (kit.once('cutWide', RED_WIND)) kit.cut();
    const gather = redGather(q);
    const on = redOn(q);
    const level = redLevel(q);
    const surge = redSurge(q);
    const strain = redStrain(q);
    const wind = redWind(q);
    const punch = redPunch(q);
    const toll = redToll(q);
    const bx = kit.body.x;
    const by = kit.body.y;
    const flick = Math.floor(e / 65) % 2 === 0;
    const wide = q >= RED_WIND && q < RED_OUT + 0.03;

    // The ground; the great rock far off, whole, then cracked, then a stump with its top knocked flying.
    kit.back('p09Ground', 90 - bx, GROUND - by, 0, 1, 1, 2.6);
    if (q < RED_BREAK) {
      kit.back('boulder', RED_ROCK_X - bx, RED_ROCK_Y - by, 0, RED_ROCK_SCALE);
      if (q >= RED_HIT) kit.back('p09RockCracks', RED_ROCK_X - bx, RED_ROCK_Y - by, 0, RED_ROCK_SCALE);
    } else {
      kit.back('p09RockStump', RED_ROCK_X - bx, RED_ROCK_Y - by, 0, RED_ROCK_SCALE);
      const f = tossAt((q - RED_BREAK) * (RED_MS / 1000), RED_TOP_TOSS, RED_TOP);
      kit.back('boulderTop', f.x - bx, f.y - by, f.rot, RED_ROCK_SCALE * 0.9);
      if (f.bounces >= 1 && kit.once('topLand', 0)) {
        kit.jolt(3);
        kit.shout('ズシンッ', f.x - bx - 20, f.y - by - 50, 8, 'paper', 1.8, 800);
        kit.spawn({ kind: 'p07Dust', life: 900, x: f.x - bx, y: GROUND - 6 - by, vx: 30, scale0: 1.6, scale1: 3.4 });
      }
    }

    // The heat gathering, then the aura: bigger at every step, flickering, the ground lit red under it.
    if (gather > 0.01) kit.back('p09RedHeat', 0, 0, 0, 0.9 + 0.1 * Math.sin(e / 50), 0.7 * gather);
    // As it goes out it flicks off and on, then is gone.
    const gutter = q > RED_OUT && Math.floor(e / 50) % 3 === 0 ? 0.25 : 1;
    if (on > 0.01) {
      const size = (0.88 + 0.2 * level + 0.15 * surge) * (1 + 0.03 * Math.sin(e / 55));
      // While it dashes the flames stream out behind it.
      const dash = bell(q, RED_DASH, RED_DASH + 0.003, RED_HIT, RED_BREAK);
      // Its base stands on the ground, however big it grows.
      kit.back(flick ? 'p09RedAuraA' : 'p09RedAuraB', -14 * dash, GROUND - by - 27 * size, -8 * dash + 4 * wind, size, on * gutter, (flick ? 1 : -1) * (1 + 0.5 * dash));
      kit.back('p09RedPool', 0, GROUND - by, 0, 0.7 + 0.25 * level, 0.9 * on * gutter);
      kit.tint('fxRed', on * gutter * (0.55 + 0.06 * level + 0.08 * surge));
      if (level > 2.5) kit.back('p09RedVeil', 0, -20, 0, 1, 0.55 * on * (wide ? 0.4 : 1));
      if (q < RED_DASH && kit.every(level > 2.5 ? 110 : level > 1.5 ? 180 : 280, 'sparks')) {
        // The ground gives up pebbles to it; red sparks crackle over it.
        kit.spawn({ kind: 'pebble', life: 1_000, x: kit.flip() * (34 + 22 * kit.random()), y: 25, vy: -30 - 20 * level * kit.random(), scale0: 0.9 + 0.3 * level, scale1: 0.6, spin: 160 * kit.flip() });
        if (level > 1.5) kit.spawn({ kind: 'bolt', life: 170, x: -32 + 64 * kit.random(), y: -40 + 56 * kit.random(), scale0: 0.9, scale1: 1.3, rot0: 360 * kit.random() });
      }
    } else if (toll > 0.01) {
      // Afterwards a sore flush lingers.
      kit.tint('fxRed', 0.16 * toll);
    }
    // Cracks in the ground under it from times three.
    const cracked = smoothstep(STEPS[1], STEPS[1] + 0.01, q) * (1 - smoothstep(RED_WIND - 0.02, RED_WIND, q));
    if (cracked > 0.01) kit.back('p01Cracks', -bx, GROUND - 1 - by, 0, 1.1 + 0.3 * smoothstep(STEPS[2], STEPS[2] + 0.01, q), cracked);
    // A vein throbbing on its brow as it strains.
    if (strain > 0.05) kit.front('p09Vein', 13, -17, 0, 1.1 + 0.15 * Math.sin(e / 70), strain);

    // Each step: a white frame, a ring, the count.
    for (let i = 0; i < STEPS.length; i++) {
      const name = STEP_NAMES[i];
      const at = STEPS[i];
      if (name && at !== undefined && kit.once(name, at)) {
        kit.shout(STEP_TEXT[i] ?? '', 30 + 4 * i, -50 - 8 * i, 8, 'fxRed', 1.9 + 0.4 * i, 1_300);
        kit.spawn({ kind: 'shockRing', life: 420, scale0: 0.6 + 0.1 * i, scale1: 1.5 + 0.2 * i });
        kit.spawn({ kind: 'p09RedDustRing', life: 600, y: GROUND - 2, scale0: 0.8, scale1: 2 + 0.4 * i });
        kit.jolt(3 + 2 * i);
        if (i === 0) kit.shout('ボウッ!', -58, -36, -8, 'fxOrange', 1.3, 900);
        if (i === 2) kit.shout('ゴゴゴゴ', -66, -20, -8, 'paper', 1.3, 1_600);
      }
    }
    let white = 0;
    for (const t of STEPS) white = Math.max(white, bell(q, t, t + 0.003, t + 0.006, t + 0.012));
    kit.flash(Math.max(0.6 * white, 0.6 * blip(q, RED_WIND, 0.002, 0.008)));
    if (kit.once('gather', 0.03)) kit.shout('はぁぁぁ…', -46, -40, -6, 'paper', 1.1, 1_100);
    if (kit.once('sweat0', 0.3)) kit.sweat();
    if (kit.once('sweat1', 0.36)) kit.sweat();
    if (kit.once('strain', STEPS[2] + 0.02)) kit.shout('ぐぐぐ…!!', -40, -34, -8, 'paper', 1, 1_000);

    // The fists: clenched at its sides; one drawn back; then driven into the rock; stiff at its sides on the way home.
    const out = punch * (1 - smoothstep(RED_ACHE + 0.02, 0.76, q));
    const fistX = lerp(lerp(25, -18, wind), 36, out);
    const fistY = lerp(lerp(10, 6, wind), RED_HIT_Y, out);
    const tremble = 0.8 * Math.sin(e / 17) * Math.max(gather, strain);
    if (q > 0.02 && q < 0.985) {
      kit.front('hand', lerp(-25, -22, wind) + tremble, lerp(10, 0, Math.max(wind, out)), 0, 1.1);
      kit.front('hand', fistX + tremble, fistY, 0, lerp(1.1, 1.7, out));
    }
    // The dash: a red streak along the ground behind it, red afterimages left in it.
    const streak = bell(q, RED_DASH, RED_DASH + 0.003, RED_HIT, RED_BREAK + 0.02);
    if (streak > 0.01) {
      const x = redX(q);
      kit.back('p09RedStreak', -18, 0, 0, 1, streak, Math.max(0.1, (x + 10) / 10));
      for (let i = 1; i <= 3; i++) kit.back('p09RedGhost', -x * (i / 4), 0, 0, 1 - 0.08 * i, streak * (0.6 - 0.14 * i));
    }
    if (punch > 0.3 && q < RED_BREAK + 0.04) kit.front('p09PunchLines', fistX - 6, fistY, 0, 1.4, punch);
    if (kit.once('dash', RED_DASH)) {
      kit.shout('ギュンッ', 20, -40, -6, 'fxRed', 1.4, 600);
      kit.spawn({ kind: 'p07Dust', life: 600, x: -10, y: GROUND - 4, vx: -60, scale0: 1, scale1: 2.4 });
    }
    // The hit: a white-out, everything held still; then the rock bursts.
    const stop = q >= RED_HIT && q < RED_BREAK;
    if (stop) {
      kit.flash(1);
      kit.front('p09RedImpact', RED_HIT_X - bx, RED_HIT_Y - by, 0, 1.6, 1);
    }
    if (q >= RED_BREAK && q < RED_BREAK + 0.03) {
      const t = smoothstep(RED_BREAK, RED_BREAK + 0.03, q);
      kit.front('p09RedImpact', RED_HIT_X - bx, RED_HIT_Y - by, e / 4, 1.6 + 1.6 * t, 1 - t);
    }
    if (kit.once('hit', RED_HIT)) kit.jolt(3);
    if (kit.once('burst', RED_BREAK)) {
      kit.jolt(9);
      kit.shout('ドゴォッ!!', RED_ROCK_X - 80 - bx, -120 - by, -8, 'fxRed', 2.8, 1_500);
      kit.spawn({ kind: 'shockRing', life: 520, x: RED_HIT_X - bx, y: RED_HIT_Y - by, scale0: 0.8, scale1: 3.6 });
      kit.spawn({ kind: 'p09DustRing', life: 800, x: RED_ROCK_X - bx, y: GROUND - by, scale0: 1, scale1: 4.6 });
      const chunks = ['p07ChunkA', 'p07ChunkB', 'p07ChunkC', 'p01Chunk'] as const;
      for (let i = 0; i < 12; i++) {
        kit.spawn({
          kind: chunks[i % chunks.length] ?? 'pebble',
          life: 3_000,
          x: RED_ROCK_X - 20 - bx + 30 * kit.random(),
          y: RED_ROCK_Y - 20 - by + 40 * kit.random(),
          vx: 40 + 240 * kit.random(),
          vy: -(120 + 260 * kit.random()),
          gravity: 600,
          floor: GROUND - by,
          bounce: 0.38,
          spin: 300 + 500 * kit.random(),
          scale0: 1 + 0.9 * kit.random(),
          scale1: 1,
        });
      }
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'p07Dust', life: 1_300, x: RED_ROCK_X - 30 + 20 * i - bx, y: GROUND - 10 - 20 * kit.random() - by, vx: 30 * (i - 1), vy: -12, scale0: 2, scale1: 4.2 });
      }
    }

    // The aura goes out in steam.
    if (kit.once('drop', RED_OUT)) {
      kit.shout('シュウゥ…', -40, -50, -6, 'paper', 1.3, 1_300);
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'steamPuff', life: 1_200, x: -26 + 10 * i, y: -14 - 8 * kit.random(), vy: -20, vx: 5 * (i - 2.5), scale0: 0.6, scale1: 1.4 });
    }
    if (toll > 0.3 && q < 0.95 && kit.every(260)) {
      kit.spawn({ kind: 'steamPuff', life: 1_000, x: -20 + 40 * kit.random(), y: -22, vy: -16, scale0: 0.4, scale1: 0.9 });
    }
    // Then every part of it aches at once, and it creaks at every step home.
    if (kit.once('ache', RED_ACHE)) {
      kit.shout('ビキッ!!', 26, -50, 8, 'fxRed', 1.7, 900);
      kit.jolt(2);
    }
    for (let i = 0; i < RED_SHUFFLES.length; i++) {
      const name = RED_SHUFFLE_NAMES[i];
      const at = RED_SHUFFLES[i];
      if (name && at !== undefined && kit.once(name, at)) {
        kit.shout(RED_CREAK_TEXT[i] ?? '', i % 2 === 0 ? 26 : -52, -36 - 4 * i, i % 2 === 0 ? 8 : -8, 'paper', 1.2, 700);
        kit.spawn({ kind: 'dust', life: 360, x: 12, y: GROUND - 2, vx: 30, scale0: 0.8, scale1: 1.6 });
      }
    }
    if (toll > 0.2) {
      const blink = Math.floor(e / 150) % 3;
      kit.front('p09Ache', blink === 0 ? 24 : blink === 1 ? -22 : 6, blink === 0 ? -18 : blink === 1 ? 4 : -26, 0, 1.4, toll);
      kit.front('p09Ache', fistX + 8, fistY - 10, 30, 1.2, toll * (Math.floor(e / 200) % 2 === 0 ? 1 : 0.4));
    }
    if (kit.once('tear0', 0.73)) kit.tear();
    if (kit.once('tear1', 0.86)) kit.tear();
    if (kit.once('ouch', 0.94)) kit.shout('いたたた…', -10, -54, 0, 'paper', 1.3, 1_300);

    const yell = Math.max(surge, bell(q, RED_DASH, RED_HIT, RED_BREAK + 0.03, RED_BREAK + 0.06));
    return {
      mouth: yell > 0.2 ? [0.95 * yell, 0.15] : strain > 0.3 ? [0.25, 0] : toll > 0.2 ? [0.2, 0] : on > 0.2 ? [0.1, 0] : null,
      head: null,
    };
  },
};
export const SUPERPOWERS_09: Record<string, SuperpowerDef> = { goldenCloudRide, sproutBurstCrater, goldenBlastVolley, fourCloneSquadPose, cloudSealingWhirlwind, crimsonPowerUpRush };
