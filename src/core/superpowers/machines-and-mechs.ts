/**
 * Superpowers: machines. A motorbike braked into a long sideways
 * slide, an iron fist fired off on a rocket and called home, a jet that folds
 * into a standing robot and lets loose a tangle of tiny missiles, a giant
 * waking in the dark to light a blade of pink light, a red one three times as
 * fast as the plain one, and a commander at a desk who says nothing at all.
 *
 * Each entry is a `SuperpowerDef` (see ../superpower-kit.ts); golden-transformation.ts is
 * the worked example. Names are generic: no show, character or technique
 * names anywhere in this file.
 */
import { asleep, blend, fierce, halfLid, happy, round, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { jitter, springAt, tossAt } from '../physics';
import { P18_DRONES, P18_MISSILES, P18_SALVO, P18_TRAIL_STEPS, p18MissileAt } from '../sprites/superpowers/machines-and-mechs';
import { clamp, lerp, smoothstep } from '../spring';
import type { SpriteKind } from '../shapes';
import type { SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
/** Where the ledge is, below the body's resting centre. */
const GROUND = 26;
/** Fast out, soft landing. */
const easeOut = (v: number): number => 1 - (1 - clamp(v, 0, 1)) ** 3;
/** Slow start, then gone. */
const easeIn = (v: number): number => clamp(v, 0, 1) ** 2;

// ── the slide ───────────────────────────────────────────────────────────────

const BIKE_MS = 7_600;
/** The body's size in the saddle: small enough to sit on the bike. */
const RIDE_SIZE = 0.74;
/** Where the seat is from the bike's origin on the ground; how far the body sits above the ground in it. */
const SEAT_X = 10;
const SEAT_LIFT = 24;
/** Beats, in milliseconds. */
const B_ZIP = 450;
const B_GONE = 620;
const B_ENTER = 850;
const B_BRAKE = 1_450;
const B_STOP = 3_100;
const B_CLOSE = 3_750;
const B_OUCH = 4_800;
const B_OFF = 5_950;
/** How fast it comes, units a second, and where from. */
const B_SPEED = 390;
const ENTER_X = 450;
const BRAKE_X = ENTER_X - (B_SPEED * (B_BRAKE - B_ENTER)) / 1_000;
/** Where the boot drags, from the bike's origin. */
const BOOT_X = -19;
/** Where each line of smoke starts, from the bike's origin: the front tyre, the rear tyre, the boot. */
const SMOKE_FROM = [-30, 30, BOOT_X] as const;

/** Where the rider is along the road: in from the far right, braking hard, stopped where it started. */
function riderX(ms: number): number {
  if (ms < B_ENTER) return ENTER_X;
  if (ms < B_BRAKE) return ENTER_X - (B_SPEED * (ms - B_ENTER)) / 1_000;
  if (ms < B_STOP) return BRAKE_X * (1 - (ms - B_BRAKE) / (B_STOP - B_BRAKE)) ** 3;
  return 0;
}
/** How fast it is going, units a second. */
const riderSpeed = (ms: number): number =>
  ms < B_ENTER || ms >= B_STOP ? 0 : ms < B_BRAKE ? B_SPEED : B_SPEED * (1 - (ms - B_BRAKE) / (B_STOP - B_BRAKE)) ** 2;
/** In the saddle: from just before it comes into view until it hops off. */
const inSaddle = (ms: number): number => smoothstep(B_ENTER - 40, B_ENTER, ms) * (1 - smoothstep(B_OFF, B_OFF + 60, ms));
/** Seen three-quarters on as it comes, swung broadside as it brakes. */
const broadside = (ms: number): number => lerp(0.8, 1, smoothstep(B_BRAKE - 40, B_BRAKE + 140, ms));
/** Skidding: from the brake until it stops. */
const skidding = (ms: number): number => bell(ms, B_BRAKE - 30, B_BRAKE + 80, B_STOP - 300, B_STOP);
/** The bike pitching as it stops: the nose dips, then it rocks back and settles. */
const rockAt = (ms: number): number => (ms < B_STOP ? 0 : -5 * springAt((ms - B_STOP) / 1_000, 2.4, 5) * smoothstep(B_STOP, B_STOP + 40, ms));
/** The hot foot: lifted off the road and waggled. */
const footLift = (ms: number): number => bell(ms, B_OUCH, B_OUCH + 80, B_OFF - 250, B_OFF - 60);
/** Where the camera looks while it rides. */
const bikeCamX = (ms: number): number => clamp(riderX(ms) + 34, 40, 330);

/**
 * The slide. It crouches, glances right and is gone; an engine revs out of
 * sight in the dark. Then down the night road from the right comes a low red
 * motorbike, the tail lamp drawing a red line of light behind it; it brakes,
 * swings broadside and slides a long way, the rider leaning right back with
 * its near foot down on the road throwing sparks, three lines of smoke pouring
 * back from the two tyres and the boot. It rocks to a stop, the smoke hanging
 * behind it. A close look: the cool, level stare. Then the foot turns out to
 * be rather hot.
 */
const nightMotorbikeSlide: SuperpowerDef = {
  title: 'Night Motorbike Slide',
  costume: { body: 'leatherJacket' },
  ms: BIKE_MS,
  pose(p, { q, e, k }) {
    const ms = q * BIKE_MS;
    const ride = inSaddle(ms);
    // A crouch with an eye down the road, then a dash off to the right.
    const ready = bell(ms, 0, 160, B_ZIP - 40, B_ZIP);
    blend(p, fierce, ready * k);
    p.gazeX = lerp(p.gazeX, 0.95, ready * k);
    p.y += 3.4 * ready * k;
    p.stretch -= 0.08 * ready * k;
    if (ms > B_ZIP && ms < B_ENTER) {
      p.x += 240 * easeIn((ms - B_ZIP) / (B_GONE - B_ZIP)) * k;
      p.stretch -= 0.14 * k;
      p.rot += 10 * k;
    }
    // In the saddle, wherever the bike is on the road.
    p.x = lerp(p.x, riderX(ms), ride * k);
    p.y -= SEAT_LIFT * ride * k;
    // Riding in: tucked forward, eyes down the road; the skid: leaning right back against it.
    const come = bell(ms, B_ENTER, B_ENTER + 50, B_BRAKE - 20, B_BRAKE + 80);
    const skid = skidding(ms);
    blend(p, fierce, (come + skid) * k);
    p.gazeX = lerp(p.gazeX, -0.9, (come + skid) * k);
    p.rot += (-8 * come + 17 * skid + 1.6 * rockAt(ms)) * ride * k;
    p.x += 0.7 * jitter(e, 3) * skid * k;
    // Stopped: the cool, level look straight down the camera.
    const cool = bell(ms, B_STOP + 250, B_STOP + 500, B_OUCH - 20, B_OUCH);
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0, cool * k);
    p.gazeY = lerp(p.gazeY, 0.05, cool * k);
    p.rot -= 4 * cool * k;
    // The foot is hot: a jump in the saddle, eyes wide on it, then a wince and a jiggle.
    const ouch = bell(ms, B_OUCH, B_OUCH + 60, B_OUCH + 500, B_OUCH + 650);
    blend(p, round, ouch * k);
    p.y -= 6 * bell(ms, B_OUCH, B_OUCH + 60, B_OUCH + 140, B_OUCH + 260) * k;
    p.gazeX = lerp(p.gazeX, -0.7, ouch * k);
    p.gazeY = lerp(p.gazeY, 0.75, ouch * k);
    const wince = bell(ms, B_OUCH + 600, B_OUCH + 750, B_OFF - 150, B_OFF);
    blend(p, squeeze, wince * k);
    p.y += 1.4 * Math.sin(e / 45) * wince * k;
    // Off the bike in a hop and down onto the ledge, pleased with itself.
    const hop = clamp((ms - B_OFF) / 420, 0, 1);
    if (ms > B_OFF && hop < 1) p.y -= (SEAT_LIFT * (1 - hop) + 60 * hop * (1 - hop)) * k;
    const land = bell(ms, B_OFF + 400, B_OFF + 440, B_OFF + 500, B_OFF + 620);
    p.y += 2.6 * land * k;
    p.stretch -= 0.1 * land * k;
    blend(p, happy, smoothstep(B_OFF + 500, B_OFF + 800, ms) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * BIKE_MS;
    const ride = inSaddle(ms);
    const side = broadside(ms);
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const groundY = GROUND - bodyY;
    const rx = riderX(ms);
    const speed = riderSpeed(ms);
    kit.grow(lerp(1, RIDE_SIZE, ride));
    // Out of sight between the dash and the ride in.
    kit.fade(1 - smoothstep(B_GONE - 50, B_GONE, ms) * (1 - smoothstep(B_ENTER - 40, B_ENTER, ms)));

    // The shots: close on the crouch; wide on the night road, tracking the bike, leaning with the skid;
    // the stop held wide with the smoke behind it; close on the cool look; medium for the hot foot.
    // The pull back out to the road follows the dash off to the right; the push in for the look is slow.
    if (ms < B_STOP + 60) {
      const out = smoothstep(B_ZIP - 200, B_ENTER + 100, ms);
      kit.camera(lerp(1.1, 0.56, out), lerp(8, bikeCamX(ms), smoothstep(B_ZIP, B_ENTER, ms)), 0, -3.5 * smoothstep(B_BRAKE, B_BRAKE + 200, ms));
    } else if (ms < B_OUCH) {
      const t = smoothstep(B_STOP + 250, B_CLOSE + 350, ms);
      kit.camera(lerp(0.62, 1.1, t), lerp(44, -8, t), 0, -2 * (1 - t));
    } else if (ms < B_OFF) kit.camera(0.86, -10);
    else kit.camera(lerp(0.86, 1, smoothstep(B_OFF, B_OFF + 700, ms)), lerp(-10, 0, smoothstep(B_OFF, B_OFF + 700, ms)));

    // Night falls over the road while it rides, and lifts at the end.
    const night = smoothstep(B_GONE - 100, B_ENTER, ms) * (1 - smoothstep(B_OFF + 300, BIKE_MS - 300, ms));
    if (night > 0.01) {
      const camX = ms < B_STOP ? bikeCamX(ms) : 40;
      kit.back('veilDark', camX - bodyX, -20 - bodyY, 0, 2.2, 0.75 * night);
      // Lane marks on the road, so the speed shows as the camera tracks.
      for (let n = -3; n <= 8; n++) {
        const lx = n * 64;
        if (Math.abs(lx - camX) < 160) kit.back('p18Dash', lx - bodyX, groundY + 0.5, 0, 1, 0.8 * night);
      }
    }

    // Skid marks on the road, from where it braked to where the rear tyre is now; they stay.
    const bx = -SEAT_X * side;
    const rearX = rx + bx + 30 * side;
    const marks = smoothstep(B_BRAKE, B_BRAKE + 60, ms) * (1 - smoothstep(BIKE_MS - 900, BIKE_MS - 300, ms));
    const brakeRear = BRAKE_X - SEAT_X + 30;
    if (marks > 0.01 && brakeRear - rearX > 2) {
      kit.back('p18Skid', rearX - bodyX, groundY + 0.4, 0, 1, marks, (brakeRear - rearX) / 100);
      kit.back('p18Skid', rearX - 60 * side - bodyX, groundY + 1.6, 0, 0.8, 0.7 * marks, (brakeRear - rearX) / 80);
    }

    // Three lines of smoke from where it braked: the front tyre's behind the bike, the rear tyre's, the boot's in front.
    const smoke = smoothstep(B_BRAKE, B_BRAKE + 80, ms) * (1 - smoothstep(B_OUCH, B_OFF + 300, ms));
    const rise = smoothstep(B_STOP - 300, B_OFF, ms);
    const bandAt = (n: number): void => {
      if (smoke < 0.01) return;
      const off = SMOKE_FROM[n]!;
      const x1 = rx + bx + off * side;
      const x0 = BRAKE_X - SEAT_X + off;
      const len = x0 - x1;
      if (len < 3) return;
      // The far tyre's line sits highest, the near boot's lowest; all three rise as they drift.
      const lift = n === 0 ? 13 : n === 1 ? 6 : -1;
      const scale = 0.5 + 0.3 * rise + (n === 1 ? 0.08 : 0);
      kit.back('p18SmokeBand', x1 - bodyX, groundY - lift - 10 * rise * (1.4 - 0.4 * n), -5 * rise, scale, smoke * (n === 0 ? 0.8 : 1), len / (100 * scale));
    };
    bandAt(0);
    bandAt(1);
    bandAt(2);

    // The bike, placed from the rider so it never slips out of the saddle.
    const show = smoothstep(B_ENTER - 40, B_ENTER, ms) * (1 - smoothstep(B_OFF + 120, B_OFF + 200, ms));
    const rock = rockAt(ms);
    if (show > 0.01) {
      // The headlamp's beam ahead of it, the tail lamp's red line of light behind.
      kit.front('p18Headlight', bx - 45.6 * side, groundY - 26.6, rock, 1, 0.9 * night * show);
      const streak = clamp(speed / B_SPEED, 0, 1) * show;
      const tlx = bx + 47 * side;
      const tly = groundY - 29;
      if (streak > 0.03) kit.front('p18Tail', tlx, tly, rock, 1.5, streak, (0.45 * speed) / 150 + 0.1);
      kit.front('p18Bike', bx, groundY, rock, 1, show, side);
      kit.front('p18Lamp', tlx, tly, 0, 1 + 0.1 * Math.sin(e / 40), show * (0.5 + 0.5 * night));
      // Both hands on the bars.
      if (ride > 0.5) {
        kit.hand(bx - 14 * side, groundY - 41 + 0.4 * rock);
        kit.hand(bx - 8.6 * side, groundY - 40.4 + 0.4 * rock);
      }
    }

    // The near foot down on the road through the slide, lifted when it turns out to be hot.
    const footOut = smoothstep(B_BRAKE - 60, B_BRAKE + 60, ms) * (1 - smoothstep(B_OFF - 60, B_OFF + 40, ms));
    const lift = footLift(ms);
    const wag = 2 * Math.sin(e / 32) * bell(ms, B_OUCH + 60, B_OUCH + 120, B_OFF - 400, B_OFF - 250);
    const fx = bx + BOOT_X * side + 4 * lift;
    const fy = groundY - 2.6 - 12 * lift + wag;
    if (footOut > 0.01) kit.front('foot', fx, fy, -6 - 20 * lift, 1.7 * footOut, 1);

    // The slide: sparks thrown off the boot, bouncing along the road behind it; dust off the tyres.
    const sliding = skidding(ms) > 0.3;
    if (sliding && kit.every(45)) {
      kit.spawn({ kind: 'spark', life: 700, x: fx + 3, y: groundY - 1.5, vx: 60 + 140 * kit.random(), vy: -60 - 90 * kit.random(), gravity: 520, floor: groundY, bounce: 0.4, scale0: 1.2, scale1: 0.3, spin: 400 });
    }
    if (sliding && kit.every(200)) {
      kit.spawn({ kind: 'steamPuff', life: 700, x: bx + 30 * side + 8, y: groundY - 4, vx: 30 + 20 * kit.random(), vy: -12, scale0: 0.35, scale1: 0.8 });
    }
    // Revving out of sight, then the screech, the scrape.
    if (kit.once('rev1', B_GONE / BIKE_MS)) kit.shout('ブォン', 250 - bodyX, -40 - bodyY, 8, 'paper', 1.2, 700);
    if (kit.once('rev2', (B_GONE + 180) / BIKE_MS)) kit.shout('ブォォォン!!', 250 - bodyX, -66 - bodyY, 6, 'paper', 1.5, 900);
    if (kit.once('screech', (B_BRAKE + 20) / BIKE_MS)) kit.shout('キキキィーッ!!', -30, -100, -6, 'fxWhite', 2.2, 1_500);
    if (kit.once('scrape', (B_BRAKE + 700) / BIKE_MS)) kit.shout('ズザザザザッ', 70, -26, 4, 'paper', 1.4, 1_000);
    if (kit.once('stop', B_STOP / BIKE_MS)) {
      kit.jolt(3);
      // A last gust of smoke rolls on past it and away.
      for (let n = 0; n < 3; n++) {
        kit.spawn({ kind: 'steamPuff', life: 800, x: bx + 34 + 16 * n, y: groundY - 6 - 3 * n, vx: 10 + 8 * n, vy: -12, scale0: 0.5, scale1: 1.2 });
      }
    }
    // The cool beat: a glint in its eye.
    if (kit.once('glint', (B_CLOSE + 350) / BIKE_MS)) {
      const eye = kit.body.eyes[1];
      kit.spawn({ kind: 'glint', life: 500, x: eye.x + 3, y: eye.y - 7, scale0: 1.8, scale1: 0.3, spin: 160 });
    }
    // The foot was rather hot.
    if (kit.once('ouch', B_OUCH / BIKE_MS)) kit.shout('アチッ!', fx - 30, -30, -10, 'fxOrange', 1.4, 1_100);
    if (ms > B_STOP && ms < B_OFF - 100 && kit.every(200)) {
      kit.spawn({ kind: 'smokePuff', life: 900, x: fx + 2, y: fy - 3, vx: 4, vy: -18, scale0: 0.2, scale1: 0.6 });
    }
    if (kit.once('sweat', (B_OUCH + 200) / BIKE_MS)) kit.sweat();
    if (kit.once('fuu', (B_OUCH + 900) / BIKE_MS)) kit.letter('フーフー', fx - 20, fy - 22, -6);
    // Off it hops; a puff, and the bike is gone.
    if (kit.once('hop', (B_OFF + 100) / BIKE_MS)) {
      // Out to either side of where the bike was, so the smoke does not hide it.
      for (let n = 0; n < 6; n++) {
        const out = n < 3 ? -1 : 1;
        kit.spawn({ kind: 'steamPuff', life: 480, x: bx + out * (34 + 9 * (n % 3)), y: groundY - 12 + 6 * kit.random(), vx: out * (40 + 30 * kit.random()), vy: -10, drag: 2.5, scale0: 0.8, scale1: 1.3 });
      }
      kit.letter('ポンッ', 30, -36, 8);
    }

    const cool = ms > B_STOP + 400 && ms < B_OUCH;
    return {
      mouth: sliding ? [0.25, 0.7] : cool ? [0.04, 0.55] : ms > B_OUCH && ms < B_OUCH + 600 ? [0.5, 0] : null,
      head: null,
    };
  },
};

// ── the rocket fist ─────────────────────────────────────────────────────────

const FIST_MS = 7_400;
/** Where the socket's open end sits, out of its right side. */
const CUFF_X = 30;
const CUFF_Y = 3;
/** The fist's nozzle sits this far inside the socket when it is home. */
const DOCK = -4;
/** Beats, in milliseconds. */
const F_WIND = 350;
const F_THRUST = 1_450;
const F_FIRE = 1_700;
const F_HIT = 2_080;
const F_HOLD = 90;
const F_STARE = 2_950;
const F_BACK = 4_300;
const F_CLICK = 5_750;
/** The boulder it is aimed at, far off on the ground to the right. */
const ROCK_X = 172;
const ROCK_SCALE = 1.3;
/** Where the knuckles meet the rock: the fist's nozzle is 38 behind them. */
const HIT_X = ROCK_X - 27 * ROCK_SCALE - 38 * 1.3;
const HIT_Y = CUFF_Y - 4;
/** The fist thrown back out of the blast, to hang in the air. */
const REBOUND = { x: HIT_X, y: HIT_Y, vx: -20, vy: -190, gravity: 10, drag: 2.5, spin: -900 };
const REBOUND_S = (F_BACK - F_HIT - F_HOLD) / 1_000;
/** Lumps of the boulder, flung out by the blast: sideways speed, upward speed, spin, which drawing. */
const CHUNKS = [
  [80, -260, 500, 0],
  [150, -190, -380, 1],
  [40, -320, 260, 0],
  [210, -140, 620, 1],
  [-40, -230, -300, 0],
  [120, -300, 440, 1],
  [260, -90, -520, 0],
] as const;
const FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** Where the flying fist is in the world (nozzle), and its tilt; null while it is home. */
const FIST = { x: 0, y: 0, rot: 0 };
function fistAt(ms: number, e: number): typeof FIST | null {
  if (ms < F_FIRE || ms >= F_CLICK) return null;
  const home = CUFF_X + DOCK;
  if (ms < F_HIT + F_HOLD) {
    // Out like a shell, faster and faster, and held against the rock for the hit.
    const t = clamp((ms - F_FIRE) / (F_HIT - F_FIRE), 0, 1) ** 1.7;
    FIST.x = lerp(home, HIT_X, t);
    FIST.y = lerp(CUFF_Y, HIT_Y, t);
    FIST.rot = 0;
    return FIST;
  }
  const up = tossAt(Math.min((ms - F_HIT - F_HOLD) / 1_000, REBOUND_S), REBOUND, FLIGHT);
  if (ms < F_BACK) {
    // Knocked back up out of the smoke, tumbling, and hanging there.
    FIST.x = up.x;
    FIST.y = up.y + 3 * Math.sin(e / 160) * smoothstep(F_HIT + 600, F_STARE, ms);
    FIST.rot = up.rot;
    return FIST;
  }
  // Home again, wrist first, slowly and with a wobble, steering by little puffs.
  const t = smoothstep(F_BACK, F_CLICK, ms);
  const fade = 1 - t;
  FIST.x = lerp(up.x, home, t);
  FIST.y = lerp(up.y, CUFF_Y, t) + 9 * Math.sin(Math.PI * t) * Math.sin(e / 180) * fade;
  FIST.rot = lerp(up.rot, 360 * Math.round(up.rot / 360), smoothstep(F_BACK, F_BACK + 500, ms)) + 14 * Math.sin(e / 140) * fade;
  return FIST;
}

/**
 * The rocket fist. An iron fist on a socket out of its side; it braces the
 * elbow with its other hand and draws the arm back while the engine winds up,
 * the fist rattling and steam spitting from the joint. It punches the arm out
 * with a yell, and the fist fires off on a roaring flame, across the ground,
 * into a far boulder: a white frame, a held instant, and the rock bursts into
 * pieces that tumble and lie where they land. It stares at its empty wrist
 * for a while. The fist comes back, wrist first and rather sheepish, steering
 * by little puffs, and clicks home.
 */
const rocketFistPunch: SuperpowerDef = {
  title: 'Rocket Fist Punch',
  ms: FIST_MS,
  pose(p, { q, e, k }) {
    const ms = q * FIST_MS;
    const aim = smoothstep(150, F_WIND, ms) * (1 - smoothstep(FIST_MS - 500, FIST_MS - 150, ms));
    const wind = bell(ms, F_WIND, F_WIND + 300, F_THRUST - 60, F_THRUST);
    const yell = bell(ms, F_THRUST, F_THRUST + 60, F_FIRE + 200, F_FIRE + 400);
    const watch = bell(ms, F_FIRE, F_FIRE + 80, F_STARE - 100, F_STARE);
    const stare = bell(ms, F_STARE, F_STARE + 150, F_BACK - 100, F_BACK + 100);
    const home = bell(ms, F_BACK, F_BACK + 200, F_CLICK - 80, F_CLICK);
    // Aimed: turned into it, eyes along the arm, leaning back as the arm draws back.
    blend(p, fierce, (aim - stare - home) * k);
    p.gazeX = lerp(p.gazeX, 0.85, aim * k);
    p.rot -= (3 + 4 * wind) * aim * k;
    p.x -= 3 * wind * k;
    // The engine winding up: a rattle that grows; eyes screwed tight at the last.
    p.x += (0.3 + 1.1 * smoothstep(F_WIND, F_THRUST, ms)) * Math.sin(e / 17) * wind * k;
    blend(p, squeeze, bell(ms, F_THRUST - 350, F_THRUST - 200, F_THRUST - 40, F_THRUST) * k);
    // The punch out and the yell; the launch kicks it back and it settles.
    blend(p, wide, yell * k);
    p.x += 5 * bell(ms, F_THRUST, F_THRUST + 90, F_FIRE - 60, F_FIRE) * k;
    if (ms > F_FIRE) p.x -= 9 * springAt((ms - F_FIRE) / 1_000, 2.2, 5) * k;
    p.rot -= 6 * bell(ms, F_FIRE, F_FIRE + 40, F_FIRE + 120, F_FIRE + 400) * k;
    p.gazeX = lerp(p.gazeX, 1, watch * k);
    p.gazeY = lerp(p.gazeY, -0.1, watch * k);
    // Staring at the empty socket.
    blend(p, round, stare * k);
    p.gazeX = lerp(p.gazeX, 0.75, stare * k);
    p.gazeY = lerp(p.gazeY, 0.45, stare * k);
    p.rot += 4 * stare * k;
    // Watching it come home, half-lidded; then the click knocks it a little.
    blend(p, halfLid, home * k);
    p.gazeX = lerp(p.gazeX, 1, home * k);
    p.gazeY = lerp(p.gazeY, -0.25, home * k);
    if (ms > F_CLICK) p.x -= 3 * springAt((ms - F_CLICK) / 1_000, 3, 6) * smoothstep(F_CLICK, F_CLICK + 30, ms) * k;
    blend(p, happy, bell(ms, F_CLICK + 200, F_CLICK + 400, FIST_MS - 250, FIST_MS) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * FIST_MS;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const shown = smoothstep(0, F_WIND - 100, ms) * (1 - smoothstep(FIST_MS - 600, FIST_MS - 250, ms));
    const wind = bell(ms, F_WIND, F_WIND + 300, F_THRUST - 60, F_THRUST);
    const charge = smoothstep(F_WIND, F_FIRE, ms) * (1 - smoothstep(F_FIRE, F_FIRE + 60, ms));
    const droop = bell(ms, F_STARE + 200, F_STARE + 400, F_BACK, F_BACK + 300);
    const waggle = 9 * Math.sin(e / 70) * bell(ms, F_STARE + 700, F_STARE + 760, F_STARE + 1_100, F_STARE + 1_160);
    const rattle = 1.3 * Math.sin(e / 15) * wind;
    // The arm draws back, then punches out.
    const ax = -7 * smoothstep(F_WIND, F_THRUST - 200, ms) * (1 - smoothstep(F_THRUST, F_THRUST + 90, ms)) + 6 * bell(ms, F_THRUST, F_THRUST + 90, F_FIRE + 100, F_FIRE + 500);

    // The shots: close on the wind-up, the punch and yell; a cut, behind the launch's white frame, to a
    // wide shot held through the flight, the burst and the long stare; drawn in a little while the fist
    // hangs there; one slow push in as it comes home for the click.
    if (ms < F_FIRE) kit.camera(lerp(1.28, 1.36, smoothstep(F_WIND, F_THRUST, ms)), lerp(26, 18, smoothstep(F_THRUST - 100, F_FIRE, ms)), 0, 3 * smoothstep(F_THRUST - 100, F_FIRE, ms));
    else if (ms < F_BACK + 500) {
      const t = smoothstep(F_STARE, F_STARE + 1_000, ms);
      kit.camera(lerp(0.5, 0.62, t), lerp(90, 56, t));
    } else {
      const t = smoothstep(F_BACK + 500, F_CLICK, ms);
      kit.camera(lerp(0.62, 1.02, t), lerp(56, 16, t));
    }
    kit.shake(1.1 * smoothstep(F_WIND + 300, F_THRUST, ms) * wind);
    // The launch: a white frame on the body, and the cut to the wide shot hidden in it.
    kit.flash(bell(ms, F_FIRE - 20, F_FIRE, F_FIRE + 30, F_FIRE + 60));
    if (kit.once('wide', F_FIRE / FIST_MS)) kit.cut();

    // The socket, and the fist on it whenever it is home.
    const flying = fistAt(ms, e);
    if (shown > 0.01) {
      if (charge > 0.05) kit.back('haloGold', CUFF_X + ax, CUFF_Y, 0, 0.3 + 0.25 * charge, 0.8 * charge);
      if (!flying) kit.put('p18Fist', CUFF_X + DOCK + ax, CUFF_Y + rattle, rattle * 1.5, shown);
      kit.put('p18Cuff', CUFF_X + ax, CUFF_Y, 10 * droop + waggle, shown);
      // The other hand braces under the socket.
      kit.hand(CUFF_X - 15 + ax, CUFF_Y + 10 + 0.6 * rattle);
    }

    // The boulder, whole until the fist meets it, then in pieces on the ground.
    const rockOn = smoothstep(F_FIRE - 100, F_FIRE, ms) * (1 - smoothstep(F_CLICK, F_CLICK + 300, ms));
    const groundY = GROUND - bodyY;
    if (rockOn > 0.01) {
      if (ms < F_HIT) {
        kit.front('p18Rock', ROCK_X - bodyX, groundY, 0, ROCK_SCALE, rockOn);
      } else if (ms > F_HIT + F_HOLD - 20) {
        const t = (ms - F_HIT - F_HOLD) / 1_000;
        for (let n = 0; n < CHUNKS.length; n++) {
          const c = CHUNKS[n]!;
          const f = tossAt(t, { x: ROCK_X - 10 + 4 * n, y: GROUND - 20 - 4 * (n % 3), vx: c[0], vy: c[1], gravity: 560, floor: GROUND - 5, bounce: 0.38, grip: 0.6, spin: c[2] }, FLIGHT);
          kit.front(c[3] === 0 ? 'p18Chunk' : 'p18Slab', f.x - bodyX, f.y - bodyY, f.rot, 1.15 + 0.15 * (n % 3), rockOn);
        }
        // The stump that is left.
        kit.front('p18Slab', ROCK_X - bodyX, groundY - 4, 0, 1.9, rockOn);
      }
    }

    if (flying) {
      const fx = flying.x - bodyX;
      const fy = flying.y - bodyY;
      if (ms < F_HIT) {
        // A roaring flame out of the nozzle, flickering between two drawings.
        const flick = Math.floor(e / 45) % 2 === 0;
        kit.front(flick ? 'p18Flame' : 'p18FlameB', fx, fy, 0, 1.35 + 0.1 * Math.sin(e / 20), 1, 1.5);
        if (kit.every(35)) kit.spawn({ kind: 'smokePuff', life: 900, x: fx - 30, y: fy + 3 * kit.flip(), vx: -30, vy: -8, drag: 3, scale0: 0.4, scale1: 1.1 });
      }
      kit.front('p18Fist', fx, fy, flying.rot, 1.3);
      // Coming home it steers by little puffs off its knuckles.
      if (ms > F_BACK) {
        const a = flying.rot / DEG;
        kit.front('p18Jetlet', fx + 40 * Math.cos(a), fy + 40 * Math.sin(a), 0, 1 + 0.3 * Math.sin(e / 30), 0.9);
        if (kit.every(240)) kit.spawn({ kind: 'puff', life: 500, x: fx + 46 * Math.cos(a), y: fy + 46 * Math.sin(a) + 4 * kit.flip(), vx: 26, scale0: 0.7, scale1: 1.3 });
      }
    }

    // The impact: a white frame, the held instant, then the blast, the jolt, the rubble.
    const rockMid = ROCK_X - bodyX;
    const rockTop = groundY - 28;
    if (ms >= F_HIT && ms < F_HIT + 55) kit.front('veilWhite', rockMid - 20, rockTop, 0, 0.75, 1);
    const blast = clamp((ms - F_HIT - F_HOLD) / 520, 0, 1);
    if (ms > F_HIT + F_HOLD && blast < 1) kit.front('p18Blast', rockMid - 10, rockTop, 30 * blast, 0.7 + 1.3 * Math.sqrt(blast), 1 - blast * blast);
    if (kit.once('hit', (F_HIT + F_HOLD) / FIST_MS)) {
      kit.jolt(8);
      kit.spawn({ kind: 'p18BlastRing', life: 520, x: rockMid - 10, y: rockTop, scale0: 0.6, scale1: 2.8 });
      kit.shout('ドゴォォン!!', rockMid - 20, rockTop - 70, -6, 'fxOrange', 2.4, 1_500);
      for (let n = 0; n < 10; n++) {
        const side = n % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'pebble', life: 3_200, x: rockMid - 8 + 10 * kit.random(), y: rockTop + 10, vx: side * (side > 0 ? 40 + 150 * kit.random() : 20 + 70 * kit.random()), vy: -(140 + 200 * kit.random()), gravity: 560, floor: groundY, bounce: 0.4, scale0: 1.2 + kit.random(), scale1: 1, spin: side * 400 });
      }
      for (let n = 0; n < 5; n++) {
        kit.spawn({ kind: 'smokePuff', life: 1_800, x: rockMid - 30 + 15 * n, y: rockTop + 6 - 8 * kit.random(), vx: -30 + 15 * n, vy: -30 - 20 * kit.random(), drag: 2.4, scale0: 1, scale1: 2.4 });
      }
    }

    // The wind-up: an engine whine, the joint spitting steam.
    if (kit.once('whine', 600 / FIST_MS)) kit.shout('キュイィィン…', -4, -74, -6, 'fxCyan', 1.1, 1_600);
    if (wind > 0.3 && kit.every(220)) kit.spawn({ kind: 'steamPuff', life: 700, x: CUFF_X - 8 + ax, y: CUFF_Y - 9, vx: -10, vy: -22, scale0: 0.25, scale1: 0.6 });
    if (kit.once('gleam', (F_THRUST - 250) / FIST_MS)) kit.spawn({ kind: 'glint', life: 420, x: CUFF_X + 30, y: CUFF_Y - 12, scale0: 1.8, scale1: 0.3, spin: 140 });
    // The yell and the launch.
    if (kit.once('yell', F_THRUST / FIST_MS)) kit.shout('いっけぇーっ!!', 22, -50, -8, 'fxOrange', 1.6, 1_500);
    if (kit.once('fire', F_FIRE / FIST_MS)) {
      kit.jolt(3);
      kit.shout('ドシュッ!', CUFF_X + 20, -34, 8, 'fxWhite', 1.6, 900);
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'smokePuff', life: 1_000, x: CUFF_X + 4, y: CUFF_Y, vx: -40 + 50 * kit.random(), vy: -30 + 40 * kit.random(), drag: 3, scale0: 0.5, scale1: 1.3 });
    }
    // The empty socket, a wisp of smoke out of it; the silence; a bead of sweat.
    if (droop > 0.3 && kit.every(380)) kit.spawn({ kind: 'smokePuff', life: 900, x: CUFF_X + 2, y: CUFF_Y - 4, vy: -14, scale0: 0.15, scale1: 0.45 });
    if (kit.once('dots', (F_STARE + 400) / FIST_MS)) kit.shout('…', 6, -46, 0, 'paper', 1.6, 1_300);
    if (kit.once('sweat', (F_STARE + 900) / FIST_MS)) kit.sweat();
    if (kit.once('whistle', (F_BACK + 200) / FIST_MS)) kit.letter('ヒュルルル…', 90, -50, 6);
    // Home: a click.
    if (kit.once('click', F_CLICK / FIST_MS)) {
      kit.jolt(1.6);
      kit.shout('カチッ', CUFF_X + 6, -26, 8, 'fxWhite', 1.3, 900);
      kit.spawn({ kind: 'glint', life: 360, x: CUFF_X + 2, y: CUFF_Y - 8, scale0: 1.8, scale1: 0.3, spin: 120 });
    }

    const yell = bell(ms, F_THRUST, F_THRUST + 60, F_FIRE + 200, F_FIRE + 400);
    const stare = bell(ms, F_STARE, F_STARE + 150, F_BACK - 100, F_BACK + 100);
    return { mouth: yell > 0.05 ? [0.95 * yell, 0.1] : stare > 0.3 ? [0.22, 0] : null, head: null };
  },
};

// ── the folding jet ─────────────────────────────────────────────────────────

const JET_MS = 8_000;
/** Beats, in milliseconds. */
const J_LEAP = 330;
const J_GONE = 560;
const J_IN = 650;
const J_HOVER = 2_000;
const J_LEGS = 2_050;
const J_STAND = 2_850;
/** It folds up into itself over this long before the clank. */
const J_FOLD = J_STAND - 380;
const J_PODS = 3_150;
const J_SALVO = 3_600;
const J_GAP = 75;
const J_FLY = 1_450;
const J_SMOKE = 6_250;
const J_COUGH = 6_450;
/** When each drone takes its last missile and breaks. */
const DRONE_DOWN = P18_DRONES.map((_, d) => {
  let last = 0;
  for (let i = 0; i < P18_MISSILES; i++) if (P18_SALVO[i]!.drone === d) last = Math.max(last, J_SALVO + i * J_GAP + J_FLY);
  return last;
});
const PT_A = { x: 0, y: 0 };
const PT_H = { x: 0, y: 0 };
const PT_N = { x: 0, y: 0 };

/** Where the jet is in the world while it flies in: a swoop from high on the left down to a hover over the ledge. */
const JET = { x: 0, y: 0, rot: 0 };
function jetAt(ms: number): typeof JET {
  const t = easeOut((ms - J_IN) / (J_HOVER - J_IN));
  const u = 1 - t;
  JET.x = u * u * -210 + 2 * u * t * -50 + t * t * 0;
  JET.y = u * u * -130 + 2 * u * t * 10 + t * t * -18;
  const dx = 2 * u * (-50 + 210) + 2 * t * (0 + 50);
  const dy = 2 * u * (10 + 130) + 2 * t * (-18 - 10);
  JET.rot = Math.atan2(dy, dx) * DEG * (1 - smoothstep(0.75, 1, t));
  return JET;
}

/**
 * The folding fighter. It crouches and leaps out of sight; a jet in its own
 * colour, its eyes on the nose, dives in across the sky trailing vapour and
 * slows over the ledge; legs swing down and it hovers on the thrust from its
 * feet, half jet, half robot, blowing up dust; with a clank it stands up into
 * itself, wings folded on its back. Pods open on its shoulders, and a ripple
 * of tiny missiles goes up, fans out and hunts across the sky, their white
 * trails corkscrewing round each other in pairs into a great tangled knot,
 * until three far-off drones vanish in a string of bursts. The smoke drifts
 * back over it, and it coughs.
 */
const jetFoldTransformation: SuperpowerDef = {
  title: 'Jet Fold Transformation',
  costume: { body: 'pilotSuit' },
  ms: JET_MS,
  pose(p, { q, e, k }) {
    const ms = q * JET_MS;
    const crouch = bell(ms, 60, 220, J_LEAP - 20, J_LEAP);
    const away = ms > J_LEAP && ms < J_STAND ? 1 : 0;
    const stood = smoothstep(J_STAND, J_STAND + 120, ms) * (1 - smoothstep(JET_MS - 600, JET_MS - 200, ms));
    const aim = bell(ms, J_PODS, J_PODS + 250, J_SMOKE - 300, J_SMOKE);
    const cough = bell(ms, J_COUGH, J_COUGH + 80, J_COUGH + 800, J_COUGH + 950);
    // A crouch and a leap up and away.
    p.y += 4 * crouch * k;
    p.stretch -= 0.1 * crouch * k;
    blend(p, fierce, crouch * k);
    p.gazeY = lerp(p.gazeY, -0.6, crouch * k);
    // Gone: it rides inside the jet (unseen), so that it is already there when it stands up out of it.
    p.y -= 170 * easeIn((ms - J_LEAP) / (J_GONE - J_LEAP)) * away * (1 - smoothstep(J_GONE, J_IN, ms)) * k;
    p.stretch += 0.12 * bell(ms, J_LEAP, J_LEAP + 60, J_GONE, J_IN) * k;
    // Folding up, it comes down onto the ledge on the same curve as the jet.
    if (ms > J_IN && ms < J_STAND) {
      const at = jetAt(ms);
      const w = 1 - smoothstep(J_FOLD, J_STAND, ms);
      p.x += at.x * w * k;
      p.y += at.y * w * k;
    }
    // Stood up into itself: tall, fierce, eyes on the sky to the right.
    blend(p, fierce, (stood - cough) * k);
    p.stretch += 0.06 * bell(ms, J_STAND, J_STAND + 60, J_STAND + 160, J_STAND + 360) * k;
    p.gazeX = lerp(p.gazeX, 0.85, aim * k);
    p.gazeY = lerp(p.gazeY, -0.6, aim * k);
    // Each launch kicks a little.
    p.y += 0.8 * Math.abs(Math.sin(e / 24)) * bell(ms, J_SALVO, J_SALVO + 40, J_SALVO + P18_MISSILES * J_GAP, J_SALVO + P18_MISSILES * J_GAP + 80) * k;
    blend(p, wide, bell(ms, DRONE_DOWN[0]! - 400, DRONE_DOWN[0]! - 200, J_SMOKE - 200, J_SMOKE) * 0.5 * k);
    // Lost in its own smoke: a cough.
    blend(p, squeeze, cough * k);
    p.y += 2.4 * Math.abs(Math.sin(e / 70)) * cough * k;
    p.rot += 4 * Math.sin(e / 90) * cough * k;
    blend(p, happy, smoothstep(J_COUGH + 900, J_COUGH + 1_150, ms) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * JET_MS;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const groundY = GROUND - bodyY;
    // Gone while it is a jet; as the jet folds up it shows through, small, and grows into itself.
    const fold = smoothstep(J_FOLD, J_STAND, ms);
    const jet = smoothstep(J_GONE - 60, J_GONE, ms) * (1 - smoothstep(J_STAND - 150, J_STAND + 20, ms));
    kit.fade(1 - smoothstep(J_LEAP + 120, J_GONE, ms) * (1 - smoothstep(J_STAND - 260, J_STAND - 20, ms)));
    if (ms > J_GONE && ms < J_STAND + 100) kit.grow(lerp(0.55, 1, smoothstep(J_STAND - 260, J_STAND + 40, ms)));

    // The shots: the camera pulls back as it leaps, panning left to meet the jet; drawn in as the jet
    // slows to a hover; medium for the stand; a cut, hidden in the launch's white frame, to the whole
    // sky for the salvo; slowly back in for the cough.
    if (ms < J_LEGS) {
      const t0 = smoothstep(J_LEAP - 100, J_IN + 350, ms);
      const t1 = smoothstep(J_IN + 350, J_HOVER, ms);
      kit.camera(lerp(lerp(1, 0.52, t0), 0.74, t1), lerp(lerp(0, -110, t0), 0, t1));
    } else if (ms < J_STAND) kit.camera(0.86, 0);
    else if (ms < J_SALVO) kit.camera(1, 0);
    else if (ms < J_SMOKE) kit.camera(0.5, 64);
    else {
      const t = smoothstep(J_SMOKE, J_SMOKE + 900, ms);
      kit.camera(lerp(0.5, 0.92, t), lerp(64, 6, t));
    }
    kit.flash(0.8 * bell(ms, J_SALVO - 20, J_SALVO, J_SALVO + 30, J_SALVO + 60));
    if (kit.once('sky', J_SALVO / JET_MS)) kit.cut();

    if (jet > 0.01 && ms > J_IN - 50) {
      const at = jetAt(ms);
      // Hovering: the nose lifts, it bobs on its thrust, and folds up into itself.
      const half = smoothstep(J_LEGS, J_LEGS + 220, ms);
      const bob = 1.8 * Math.sin(e / 130) * smoothstep(J_HOVER, J_HOVER + 200, ms) * (1 - fold);
      const jx = at.x * (1 - fold) - bodyX;
      const jy = at.y * (1 - fold) + bob - bodyY;
      // Folding: the nose swings up, the fuselage shortens and shrinks round the body coming through it.
      const pitch = at.rot - 12 * half - 78 * fold;
      const a = pitch / DEG;
      // Vapour off the wingtips while it dives.
      const vapour = 1 - smoothstep(J_HOVER - 400, J_HOVER, ms);
      if (vapour > 0.02) {
        kit.front('p18Contrail', jx - 30 * Math.cos(a) - 24 * Math.sin(a), jy - 30 * Math.sin(a) + 24 * Math.cos(a), pitch, 1, 0.8 * vapour, 1.4);
        kit.front('p18Contrail', jx - 36 * Math.cos(a) + 22 * Math.sin(a), jy - 36 * Math.sin(a) - 22 * Math.cos(a), pitch, 0.8, 0.6 * vapour, 1.2);
      }
      if (half > 0.01) {
        kit.front('p18Legs', jx - 6 * (1 - fold), jy + 6 + 4 * fold, 90 * (1 - half), 1.15 - 0.35 * fold, jet);
        kit.front('p18FootJets', jx - 6, jy + 30, 0, 0.9 + 0.12 * Math.sin(e / 30), half * (1 - fold));
      }
      // The engine flame, long while it dives, short as it hovers.
      const thrust = 1 - 0.6 * smoothstep(J_HOVER - 300, J_HOVER, ms);
      const flick = Math.floor(e / 45) % 2 === 0;
      kit.front(flick ? 'p18Flame' : 'p18FlameB', jx - 43 * Math.cos(a), jy - 43 * Math.sin(a), pitch, 0.75 * thrust + 0.06 * Math.sin(e / 25), 0.95 * (1 - fold));
      kit.front('p18Jet', jx, jy, pitch, 1.1 - 0.3 * fold, jet, 1 - 0.5 * fold);
      if (ms < J_HOVER - 200 && kit.every(50)) kit.spawn({ kind: 'streak', life: 220, x: jx - 50 + 30 * kit.random(), y: jy - 18 + 36 * kit.random(), rot0: 90 + pitch, scale0: 1.2, scale1: 0.6 });
      // Hovering on its feet's thrust: dust blown off the ledge.
      if (half > 0.5 && fold < 0.5 && kit.every(140)) {
        const side = kit.flip();
        kit.spawn({ kind: 'steamPuff', life: 600, x: jx - 6 + 14 * side, y: groundY - 2, vx: 90 * side, vy: -6, drag: 2.5, scale0: 0.3, scale1: 0.8 });
      }
    }
    if (kit.once('roar', (J_IN + 150) / JET_MS)) kit.shout('ゴォォォッ', -150, -110, -8, 'fxCyan', 1.8, 1_200);
    if (kit.once('legs', J_LEGS / JET_MS)) kit.shout('ガシャン', 34, -30, 8, 'paper', 1.2, 900);
    // Standing up into itself: a clank hidden in a burst of white.
    kit.flash(0.55 * bell(ms, J_STAND - 30, J_STAND, J_STAND + 30, J_STAND + 80));
    if (kit.once('stand', J_STAND / JET_MS)) {
      kit.jolt(3);
      kit.shout('ガキィン!', -40, -50, -8, 'fxWhite', 1.5, 700);
      for (let n = 0; n < 6; n++) {
        // Out to the sides and up, never down through the ledge.
        const angle = Math.PI * (1 + n / 5);
        kit.spawn({ kind: 'steamPuff', life: 420, x: 24 * Math.cos(angle), y: 22 * Math.sin(angle), vx: 150 * Math.cos(angle), vy: 130 * Math.sin(angle), drag: 3, scale0: 0.5, scale1: 0.9 });
      }
    }

    // Wings folded on its back, pods on its shoulders.
    const stood = smoothstep(J_STAND - 220, J_STAND + 80, ms) * (1 - smoothstep(JET_MS - 700, JET_MS - 300, ms));
    if (stood > 0.01) kit.back('p18Wings', 0, 0, 0, 0.4 + 0.6 * stood, stood);
    const pods = smoothstep(J_PODS, J_PODS + 200, ms) * (1 - smoothstep(JET_MS - 900, JET_MS - 500, ms));
    if (pods > 0.01) {
      kit.put('p18Pod', -22, -17, -14, 0.9 * pods);
      kit.put('p18Pod', 22, -17, 14, 0.9 * pods);
    }
    if (kit.once('hatch', (J_PODS + 100) / JET_MS)) kit.letter('ガコッ', 30, -44, 8);

    // The drones, far off up to the right, jinking; each breaks when its last missile finds it.
    const drones = smoothstep(J_SALVO - 300, J_SALVO, ms) * (1 - smoothstep(J_SMOKE, J_SMOKE + 300, ms));
    if (drones > 0.01) {
      for (let d = 0; d < P18_DRONES.length; d++) {
        const [wx, wy] = P18_DRONES[d]!;
        const down = DRONE_DOWN[d]!;
        if (ms < down) {
          const jink = 6 * Math.sin(e / 170 + 2 * d);
          kit.front('p18Drone', wx + jink - bodyX, wy + 3 * Math.sin(e / 230 + d) - bodyY, 8 * Math.sin(e / 200 + d), 1.4, drones);
        } else {
          // In two halves, tumbling to the ground and lying there.
          const t = (ms - down) / 1_000;
          for (let h = 0; h < 2; h++) {
            const f = tossAt(t, { x: wx + (h ? 5 : -5), y: wy, vx: h ? 70 : -40, vy: -120 - 30 * h, gravity: 520, floor: GROUND - 3, bounce: 0.35, spin: h ? 520 : -380 }, FLIGHT);
            kit.front('p18DroneBit', f.x - bodyX, f.y - bodyY, f.rot + (h ? 180 : 0), 1.3, drones);
          }
        }
      }
    }

    // The salvo: each missile's smoke drawn from its pod to just behind it, then the missile itself.
    const linger = 1 - smoothstep(J_SMOKE + 300, JET_MS - 400, ms);
    if (ms > J_SALVO && linger > 0.01) {
      const drift = -10 * (1 - linger);
      for (let i = 0; i < P18_MISSILES; i++) {
        const m = P18_SALVO[i]!;
        const at = J_SALVO + i * J_GAP;
        const s = clamp((ms - at) / J_FLY, 0, 1);
        if (s <= 0) continue;
        const n = Math.min(P18_TRAIL_STEPS, Math.floor(s * P18_TRAIL_STEPS));
        if (n >= 1) kit.front(`p18Trail${i * P18_TRAIL_STEPS + n - 1}` as SpriteKind, -bodyX, drift - bodyY, 0, 1, 0.95 * linger);
        if (s < 1) {
          const from = p18MissileAt(m, n / P18_TRAIL_STEPS, PT_A);
          const head = p18MissileAt(m, s, PT_H);
          const len = Math.hypot(head.x - from.x, head.y - from.y);
          if (len > 0.5) kit.front('p18Smoke', from.x - bodyX, from.y - bodyY, Math.atan2(head.y - from.y, head.x - from.x) * DEG, 1, 1, len / 10);
          const next = p18MissileAt(m, Math.min(1, s + 0.01), PT_N);
          kit.front('p18Missile', head.x - bodyX, head.y - bodyY, Math.atan2(next.y - head.y, next.x - head.x) * DEG, 1.4);
        }
        if (kit.once(`hit${i}`, (at + J_FLY) / JET_MS)) {
          const last = at + J_FLY >= DRONE_DOWN[m.drone]! - 1;
          kit.spawn({ kind: 'p18Blast', life: last ? 600 : 420, x: m.x3 - bodyX, y: m.y3 - bodyY, scale0: last ? 0.4 : 0.2, scale1: last ? 1.2 : 0.65, spin: 90 });
          kit.jolt(last ? 4 : 1.2);
          if (last) {
            for (let b = 0; b < 4; b++) {
              kit.spawn({ kind: 'spark', life: 900, x: m.x3 - bodyX, y: m.y3 - bodyY, vx: -120 + 240 * kit.random(), vy: -80 - 120 * kit.random(), gravity: 400, floor: groundY, bounce: 0.4, scale0: 1.3, scale1: 0.4, spin: 300 });
            }
          }
        }
      }
    }
    if (kit.once('salvo', (J_SALVO + 30) / JET_MS)) kit.shout('シュババババッ!', 34, -150, -8, 'fxWhite', 2, 1_600);
    if (kit.once('bangs', (DRONE_DOWN[0]! - 500) / JET_MS)) kit.shout('ドドドドォン!!', 96 - bodyX, -170 - bodyY, 6, 'fxOrange', 2.2, 1_400);

    // The smoke drifts back down over it; it coughs and waves it off.
    if (ms > J_SMOKE && ms < J_COUGH + 900 && kit.every(110)) {
      kit.spawn({ kind: 'steamPuff', life: 1_200, x: -40 + 80 * kit.random(), y: -50 + 40 * kit.random(), vx: -8 + 16 * kit.random(), vy: 6, scale0: 0.7, scale1: 1.5 });
    }
    if (kit.once('cough', (J_COUGH + 50) / JET_MS)) kit.letter('ケホッ', -34, -34, -8);
    if (kit.once('cough2', (J_COUGH + 450) / JET_MS)) kit.letter('ケホケホ', 30, -30, 8);
    const wave = bell(ms, J_COUGH + 200, J_COUGH + 300, J_COUGH + 800, J_COUGH + 900);
    if (wave > 0.01) kit.hand(28 + 6 * Math.sin(e / 60), -16, 0, 0);

    const cough = bell(ms, J_COUGH, J_COUGH + 80, J_COUGH + 800, J_COUGH + 950);
    return { mouth: cough > 0.1 ? [0.3 + 0.3 * Math.abs(Math.sin(e / 70)), 0] : null, head: null };
  },
};

// ── the blade of light ──────────────────────────────────────────────────────

const BLADE_MS = 8_000;
/** The flatbed's top, where it lies, in the world. */
const BED_Y = 13;
const LYING = -88;
/** Beats, in milliseconds. */
const L_EYES = 1_750;
const L_RISE = 2_150;
const L_UP = 3_700;
const L_REACH = 3_800;
const L_DRAWN = 4_250;
const L_LIGHT = 4_350;
const L_RAISE = 5_000;
const L_LUNGE = 5_250;
const L_CUT = 5_360;
const L_CUT_END = L_CUT + 140;
const L_HOLD = 90;
const L_FALL = 5_950;
const L_OFF = 6_550;
const L_STOW = 6_750;
const L_VENT = 7_150;
/** The post it cuts, on the ground to the right, and how big it is drawn. */
const POST_X = 72;
const POST_SCALE = 1.7;
/** Where it stands to make the cut. */
const LUNGE_X = 18;

/** Getting up the way a machine does: in short pushes, each one pausing. */
const steps = (t: number, n: number): number => {
  const v = clamp(t, 0, 1) * n;
  const whole = Math.floor(v);
  return whole >= n ? 1 : (whole + smoothstep(0.15, 0.85, v - whole)) / n;
};
/** How far it has risen off the bed. */
const risen = (ms: number): number => steps((ms - L_RISE) / (L_UP - L_RISE), 4);
/** How far forward it has stepped for the cut, and back after. */
const lungeAt = (ms: number): number => smoothstep(L_LUNGE, L_CUT + 40, ms) * (1 - smoothstep(L_STOW - 150, L_STOW + 250, ms));

/** The blade's angle and the hand that holds it, from the body. */
const HOLD = { x: 0, y: 0, rot: 0 };
function holdAt(ms: number): typeof HOLD {
  if (ms < L_DRAWN) {
    // Over the right shoulder and round to the front.
    const t = smoothstep(L_REACH + 150, L_DRAWN, ms);
    HOLD.x = lerp(15, 28, t);
    HOLD.y = lerp(-31, -8, t);
    HOLD.rot = lerp(115, -60, t);
  } else if (ms < L_CUT) {
    // Held up ready, then raised high over its head.
    const t = smoothstep(L_RAISE, L_LUNGE + 60, ms);
    HOLD.x = lerp(28, 12, t);
    HOLD.y = lerp(-8, -32, t);
    HOLD.rot = lerp(-60, -110, t);
  } else if (ms < L_STOW) {
    // One cut, down and across, and held low at the finish.
    const t = easeOut((ms - L_CUT) / (L_CUT_END - L_CUT));
    HOLD.x = lerp(12, 32, t);
    HOLD.y = lerp(-32, 4, t);
    HOLD.rot = lerp(-110, 14, t);
  } else {
    // Back over the shoulder.
    const t = smoothstep(L_STOW, L_STOW + 320, ms);
    HOLD.x = lerp(32, 15, t);
    HOLD.y = lerp(4, -31, t);
    HOLD.rot = lerp(14, 115, t);
  }
  return HOLD;
}

/**
 * The first waking of a giant. A dark hangar, a searchlight sweeping; it lies
 * on its back on a low flatbed, a golden V on its brow. Beeps in the dark.
 * Its eyes flash on, green, with a cross of light; it gets up slowly, in
 * short mechanical pushes, steam hissing from its joints. It reaches over its
 * right shoulder, draws a hilt, and a blade of pink light ignites with a hum,
 * throwing pink light on it and on the floor. It raises it, steps in and
 * makes one cut through a tall post: a held instant, a pink seam, and the top
 * slides off and falls. The blade goes out; the hilt goes back; its eyes
 * switch off, and its head lets off steam.
 */
const mechAwakeningLightBlade: SuperpowerDef = {
  title: 'Mech Awakening Light Blade',
  costume: { body: 'pilotSuit' },
  ms: BLADE_MS,
  pose(p, { q, e, k }) {
    const ms = q * BLADE_MS;
    const lie = 1 - risen(ms);
    const dark = 1 - smoothstep(L_EYES - 40, L_EYES, ms);
    const awake = smoothstep(L_EYES, L_EYES + 60, ms) * (1 - smoothstep(L_VENT, L_VENT + 60, ms));
    const flashOn = bell(ms, L_EYES, L_EYES + 40, L_EYES + 250, L_EYES + 450);
    const cut = bell(ms, L_CUT, L_CUT + 40, L_CUT_END + L_HOLD + 100, L_CUT_END + L_HOLD + 400);
    const vent = bell(ms, L_VENT, L_VENT + 60, L_VENT + 400, L_VENT + 550);
    // Lying on its back on the bed.
    p.rot += LYING * lie * k;
    p.y += (BED_Y - GROUND) * lie * k;
    // Powered down: eyes shut flat.
    blend(p, asleep, dark * k);
    p.arc = lerp(p.arc, 0, dark * k);
    // Switched on: the eyes snap wide, then settle to a steady stare.
    blend(p, wide, flashOn * k);
    blend(p, fierce, (awake - flashOn) * k);
    p.gazeX = lerp(p.gazeX, 0.6, smoothstep(L_UP, L_DRAWN, ms) * awake * k);
    // A shudder through each push of getting up.
    p.x += 0.6 * Math.sin(e / 16) * bell(ms, L_RISE, L_RISE + 100, L_UP - 100, L_UP) * k;
    // Raising the blade: up on its toes; the cut: a step in, a lean, a squash of follow-through.
    p.stretch += 0.06 * bell(ms, L_RAISE, L_LUNGE, L_CUT - 20, L_CUT + 40) * k;
    p.x += LUNGE_X * lungeAt(ms) * k;
    p.rot += 12 * cut * k;
    p.stretch -= 0.08 * cut * k;
    p.gazeX = lerp(p.gazeX, 0.9, cut * k);
    // Steam off its head; then a pleased blink.
    blend(p, squeeze, vent * k);
    blend(p, happy, smoothstep(L_VENT + 500, L_VENT + 700, ms) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * BLADE_MS;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const groundY = GROUND - bodyY;
    const lifted = smoothstep(L_UP, L_UP + 300, ms);
    const awake = smoothstep(L_EYES, L_EYES + 30, ms) * (1 - smoothstep(L_VENT, L_VENT + 40, ms));

    // The shots: close on the face in the dark, creeping closer as the eyes come on; a slow pull back as
    // it gets up, in its short pushes; held, eased over to keep it and the post side by side, through the
    // draw, the raise and the cut; a gentle drift back in for the end.
    if (ms < L_RISE) kit.camera(lerp(1.35, 1.6, smoothstep(0, L_RISE, ms)), -2, 0, -4 * smoothstep(L_EYES, L_EYES + 300, ms));
    else if (ms < L_OFF) {
      const t = smoothstep(L_RISE, L_RISE + 1_000, ms);
      kit.camera(lerp(1.6, 0.9, t), lerp(-2, 2, t) + 34 * smoothstep(L_UP, L_RAISE, ms), 0, -4 + 4 * t);
    } else {
      const t = smoothstep(L_OFF, L_VENT + 300, ms);
      kit.camera(lerp(0.9, 1, t), lerp(36, 8, t));
    }

    // A dark hangar, lit a little once it is up; a searchlight sweeping across the back of it.
    const lights = smoothstep(0, 300, ms) * (1 - smoothstep(L_VENT + 300, BLADE_MS - 300, ms));
    kit.back('veilDark', 20 - bodyX, -80 - bodyY, 0, 1.4, 0.8 * lights * (1 - 0.35 * lifted));
    kit.tint('fxBlack', 0.4 * lights * (1 - 0.6 * lifted));
    const sweep = -26 * Math.cos((ms / 2_600) * Math.PI);
    kit.back('p18Searchlight', -50 - bodyX, -150 - bodyY, sweep, 0.85, 0.3 * lights);
    // The flatbed it lies on, gone once it is up.
    const bed = smoothstep(0, 300, ms) * (1 - smoothstep(L_UP, L_UP + 400, ms));
    if (bed > 0.01) kit.back('p18Trailer', -bodyX, BED_Y - bodyY, 0, 1, bed);

    // Beeps in the dark, then the eyes.
    if (kit.once('beep1', 500 / BLADE_MS)) kit.letter('ピッ', 34, -10, 8);
    if (kit.once('beep2', 950 / BLADE_MS)) kit.letter('ピピッ', 30, -26, 6);
    if (kit.once('beep3', 1_350 / BLADE_MS)) kit.letter('ピー…', 36, 0, 10);
    if (awake > 0.5) kit.eyes('fxGreen');
    const flare = bell(ms, L_EYES, L_EYES + 30, L_EYES + 180, L_EYES + 450);
    if (flare > 0.01) {
      for (const eye of kit.body.eyes) kit.front('p18EyeFlash', eye.x, eye.y, 0, 0.9 + 0.5 * flare, flare);
    }
    if (kit.once('eyes', L_EYES / BLADE_MS)) kit.shout('キュピーン', -40, -36, -8, 'fxGreen', 1.5, 1_400);
    if (kit.once('whine', (L_RISE + 50) / BLADE_MS)) kit.shout('ウィィィン…', 10, -80, 6, 'fxWhite', 1.5, 2_000);
    // Steam hisses out of its joints at each push.
    if (ms > L_RISE && ms < L_UP && kit.every(380)) {
      const side = kit.flip();
      kit.spawn({ kind: 'steamPuff', life: 700, x: 22 * side, y: 8, vx: 50 * side, vy: -16, drag: 2.5, scale0: 0.4, scale1: 1.1 });
      kit.letter('ガシュ', -52 + 30 * kit.random(), -14, -6);
    }

    // The post, cut a beat after the blade goes through; the top slides off, falls and lies there.
    const post = smoothstep(L_UP, L_UP + 300, ms) * (1 - smoothstep(BLADE_MS - 700, BLADE_MS - 300, ms));
    const px = POST_X - bodyX;
    if (post > 0.01 && ms < L_CUT_END) kit.front('p18Post', px, groundY, 0, POST_SCALE, post);
    else if (post > 0.01) {
      kit.front('p18LogBase', px, groundY, 0, POST_SCALE, post);
      // The top's middle, at rest, and once it goes, a slide down the cut and a tumble.
      let tx = POST_X;
      let ty = GROUND - 32 * POST_SCALE;
      let tr = 0;
      if (ms > L_FALL) {
        const slide = smoothstep(L_FALL, L_FALL + 250, ms);
        tx += 10 * slide;
        ty += 7.8 * slide;
        tr += 12 * slide;
        if (ms > L_FALL + 250) {
          const f = tossAt((ms - L_FALL - 250) / 1_000, { x: 0, y: 0, vx: 60, vy: 10, gravity: 700, floor: 32 * POST_SCALE - 16, bounce: 0.3, grip: 0.5, spin: 200 }, FLIGHT);
          tx += f.x;
          ty += f.y;
          tr += Math.min(f.rot, 78);
        }
      }
      kit.front('p18LogTop', tx - bodyX, ty - bodyY, tr, POST_SCALE, post);
      const seam = bell(ms, L_CUT_END, L_CUT_END + 40, L_FALL + 100, L_FALL + 400);
      if (seam > 0.01) kit.front('p18Seam', px, groundY, 0, POST_SCALE, seam);
    }
    if (kit.once('drop', (L_FALL + 250 + 340) / BLADE_MS)) {
      kit.jolt(4);
      kit.letter('ゴトン', px + 30, -10, 8);
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'steamPuff', life: 700, x: px + 24 + 10 * n, y: groundY - 4, vx: -20 + 20 * n, vy: -10, drag: 2, scale0: 0.4, scale1: 1 });
    }

    // The hilt: on its back over the right shoulder, drawn, and stowed again.
    const hold = holdAt(ms);
    const drawn = ms > L_REACH + 250 && ms < L_STOW + 250;
    const hiltShown = smoothstep(L_UP - 150, L_UP, ms) * (1 - smoothstep(BLADE_MS - 600, BLADE_MS - 300, ms));
    if (hiltShown > 0.01) {
      if (drawn) kit.front('p18Hilt', hold.x, hold.y, hold.rot, 1.25);
      else kit.back('p18Hilt', hold.x, hold.y, hold.rot, 1.25, hiltShown);
    }
    if (ms > L_REACH && ms < L_STOW + 400) kit.hand(hold.x - 1, hold.y + 1);

    // The blade: ignites, hums, cuts once, goes out. It lights the body and the floor pink.
    const grow = smoothstep(L_LIGHT, L_LIGHT + 120, ms) * (1 - smoothstep(L_OFF, L_OFF + 90, ms));
    if (grow > 0.01) {
      const a = hold.rot / DEG;
      const hum = Math.floor(e / 50) % 2 === 0;
      kit.front(hum ? 'p18Beam' : 'p18BeamB', hold.x + 11.4 * Math.cos(a), hold.y + 11.4 * Math.sin(a), hold.rot, 1.2, 1, grow);
      kit.tint('fxPink', 0.16 * grow);
      kit.back('p18Pool', hold.x + 30 * Math.cos(a), groundY + 1, 0, 1, 0.8 * grow);
      if (kit.every(160)) kit.spawn({ kind: 'glint', life: 260, x: hold.x + 50 * grow * Math.cos(a), y: hold.y + 50 * grow * Math.sin(a), scale0: 0.9, scale1: 0.2, spin: 200 });
    }
    if (kit.once('ignite', L_LIGHT / BLADE_MS)) kit.shout('ブゥン', 34, -56, 8, 'fxPink', 1.7, 1_300);
    if (kit.once('hum', (L_LIGHT + 350) / BLADE_MS)) kit.letter('ヴヴヴ…', -44, -26, -6);
    // The cut: a pink smear through the air, a held instant of white, lettering.
    const smear = bell(ms, L_CUT + 20, L_CUT_END - 20, L_CUT_END + L_HOLD + 40, L_CUT_END + L_HOLD + 250);
    if (smear > 0.01) kit.front('p18Swish', 12, -2, 0, 1.15, smear);
    const hit = bell(ms, L_CUT_END - 30, L_CUT_END - 10, L_CUT_END + L_HOLD - 20, L_CUT_END + L_HOLD);
    kit.flash(hit);
    if (hit > 0.01) kit.front('veilWhite', px - 4, groundY - 40, 0, 0.6, 0.9 * hit);
    if (kit.once('cut', (L_CUT_END + L_HOLD) / BLADE_MS)) {
      kit.jolt(3);
      kit.shout('ズバッ!!', px - 30, -86, -10, 'fxPink', 2, 1_300);
    }
    if (kit.once('off', L_OFF / BLADE_MS)) kit.letter('シュン', 40, -34, 8);
    // Powered down: the eyes go out, steam out of its head.
    if (kit.once('vent', L_VENT / BLADE_MS)) kit.shout('プシュー…', -30, -54, -6, 'fxWhite', 1.3, 1_300);
    if (ms > L_VENT && ms < L_VENT + 500 && kit.every(90)) {
      kit.spawn({ kind: 'steamPuff', life: 800, x: -8 + 16 * kit.random(), y: -26, vx: -10 + 20 * kit.random(), vy: -30, scale0: 0.3, scale1: 0.9 });
    }

    const crest = smoothstep(0, 200, ms) * (1 - smoothstep(BLADE_MS - 400, BLADE_MS - 150, ms));
    return { mouth: null, head: crest > 0.5 ? 'p18Crest' : null };
  },
};

// ── the red one ─────────────────────────────────────────────────────────────

const RED_MS = 6_800;
/** Beats, in milliseconds. */
const R_WIDE = 1_450;
const R_RUN = 1_600;
const R_RUN_END = 4_600;
const R_LOOK = 5_000;
/** How far either side of the middle the lane runs. */
const LANE = 82;
/** The plain one is this big. */
const PLAIN_SIZE = 0.72;
/** How far back each afterimage is, in milliseconds, and how strong. */
const GHOST_LAG = [40, 85, 135] as const;
const GHOST_FADE = [0.6, 0.38, 0.2] as const;

/** Where the red one is: three times across and back in the time the plain one goes once. */
const redX = (ms: number): number => -LANE * Math.cos(Math.PI * 2 * 3 * clamp((ms - R_RUN) / (R_RUN_END - R_RUN), 0, 1));
/** Its speed and direction, units a second. */
const redV = (ms: number): number => {
  const t = (ms - R_RUN) / (R_RUN_END - R_RUN);
  return t <= 0 || t >= 1 ? 0 : ((LANE * Math.PI * 2 * 3) / ((R_RUN_END - R_RUN) / 1_000)) * Math.sin(Math.PI * 2 * 3 * t);
};
const plainX = (ms: number): number => -LANE * Math.cos(Math.PI * 2 * clamp((ms - R_RUN) / (R_RUN_END - R_RUN), 0, 1));

/**
 * Three times as fast. Red light washes up over it; a single horn rises from
 * its brow and a mask closes round its eyes, which glow pink; a glint off the
 * horn. Then, in a wide shot, a plain one of itself walks across the ledge and
 * back, and in that same time the red one goes across and back three times,
 * a red rush and afterimages behind it, a number called at each lap. The
 * plain one gets back puffed out and sits down. The red one is already there.
 */
const tripleSpeedDash: SuperpowerDef = {
  title: 'Triple Speed Dash',
  costume: { body: 'heroSuit' },
  ms: RED_MS,
  pose(p, { q, e, k }) {
    const ms = q * RED_MS;
    const red = smoothstep(150, 800, ms) * (1 - smoothstep(RED_MS - 900, RED_MS - 350, ms));
    const toLane = smoothstep(R_RUN - 220, R_RUN, ms);
    const back = smoothstep(R_RUN_END + 150, R_RUN_END + 500, ms);
    const x = ms < R_RUN ? -LANE * toLane : ms < R_RUN_END ? redX(ms) : lerp(-LANE, 0, back);
    p.x = lerp(p.x, x, k);
    // Red: level, cool, a flat lid.
    blend(p, fierce, red * k);
    blend(p, halfLid, 0.7 * red * k);
    // The mask closing: a little shiver of power.
    p.x += 0.6 * Math.sin(e / 18) * bell(ms, 300, 450, 750, 900) * k;
    // Running: leaning hard into each pass, eyes ahead, stretched long.
    const v = redV(ms);
    const lean = clamp(v / 500, -1, 1);
    p.rot += 16 * lean * k;
    p.gazeX = lerp(p.gazeX, lean > 0 ? 0.9 : -0.9, Math.abs(lean) * k);
    p.stretch -= 0.08 * Math.abs(lean) * k;
    // Back in the middle: the cool look down at the plain one.
    const look = bell(ms, R_LOOK, R_LOOK + 200, RED_MS - 900, RED_MS - 600);
    p.gazeX = lerp(p.gazeX, -0.8, look * k);
    p.gazeY = lerp(p.gazeY, 0.25, look * k);
    blend(p, happy, smoothstep(RED_MS - 600, RED_MS - 300, ms) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * RED_MS;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const groundY = GROUND - bodyY;
    const red = smoothstep(150, 800, ms) * (1 - smoothstep(RED_MS - 900, RED_MS - 350, ms));

    // The shots: close as it turns red; wide for the laps; medium on the two of them after.
    // The pull back out starts on the glint and is done as the laps begin; the move in on the two of them
    // waits until the red one is back in the middle.
    if (ms < R_RUN_END) {
      const t = smoothstep(800, R_RUN + 200, ms);
      kit.camera(lerp(lerp(1.2, 1.3, smoothstep(0, 850, ms)), 0.5, t), 0);
    } else {
      const t = smoothstep(R_RUN_END + 250, R_RUN_END + 950, ms);
      kit.camera(lerp(0.5, 0.86, t), lerp(0, -38, t));
    }

    kit.tint('fxRed', 0.8 * red);
    if (red > 0.5) kit.eyes('fxPink');
    if (red > 0.05) kit.back('p18RedGhost', 0, 0, 0, 1.05, 0.35 * red * bell(ms, 150, 500, 900, 1_300));
    if (kit.once('red', 300 / RED_MS)) kit.shout('ギュイン', 30, -50, 8, 'fxRed', 1.4, 1_100);
    if (kit.once('glint', 900 / RED_MS)) kit.spawn({ kind: 'glint', life: 460, x: 3, y: -48, scale0: 2, scale1: 0.3, spin: 140 });
    const eyeGlint = bell(ms, 700, 760, 900, 1_100);
    if (eyeGlint > 0.01) kit.front('p18EyeGlint', kit.body.eyes[1].x, kit.body.eyes[1].y, 0, 1, eyeGlint);

    // The plain one, walking across and back once, at an ordinary pace; puffed out at the end, it sits.
    const plain = smoothstep(R_WIDE, R_WIDE + 150, ms) * (1 - smoothstep(RED_MS - 700, RED_MS - 400, ms));
    if (plain > 0.01) {
      const px = plainX(ms);
      const walking = ms > R_RUN && ms < R_RUN_END ? 1 : 0;
      const bob = Math.abs(Math.sin(e / 120)) * walking;
      const pant = ms > R_RUN_END ? Math.abs(Math.sin(e / 90)) : 0;
      const sit = smoothstep(R_LOOK + 400, R_LOOK + 600, ms);
      kit.back('buddy', px - bodyX, groundY - 26 * PLAIN_SIZE - 3 * bob + 1.6 * pant + 3 * sit, 5 * Math.sin(e / 120) * walking, PLAIN_SIZE, plain);
    }
    if (kit.once('in', R_WIDE / RED_MS)) kit.spawn({ kind: 'puff', life: 500, x: -LANE - bodyX, y: groundY - 18, scale0: 1.4, scale1: 2.4 });

    // The red one's rush: a red streak and afterimages strung out behind it, dust kicked off the ledge.
    if (ms > R_RUN && ms < R_RUN_END + 40) {
      for (let n = GHOST_LAG.length - 1; n >= 0; n--) {
        const gx = redX(ms - GHOST_LAG[n]!);
        if (Math.abs(gx - bodyX) > 4) kit.back('p18RedGhost', gx - bodyX, -bodyY, 16 * clamp(redV(ms - GHOST_LAG[n]!) / 500, -1, 1), 1, GHOST_FADE[n]!);
      }
      const v = redV(ms);
      const len = Math.abs(v) * 0.14;
      if (len > 4) kit.back('p18RedStreak', 0, 0, v > 0 ? 180 : 0, 1, 0.9, len / 100);
      if (Math.abs(v) > 150 && kit.every(70)) {
        kit.spawn({ kind: 'pebble', life: 1_400, x: -8 * Math.sign(v), y: groundY - 2, vx: -0.3 * v * (0.5 + kit.random()), vy: -60 - 80 * kit.random(), gravity: 520, floor: groundY, bounce: 0.35, scale0: 0.7 + 0.5 * kit.random(), scale1: 0.6, spin: 400 });
        kit.spawn({ kind: 'dust', life: 500, x: -10 * Math.sign(v), y: groundY - 3, vx: -0.15 * v, vy: -10, scale0: 1.4, scale1: 2.6 });
      }
    }
    // A number called at the end of each lap.
    if (kit.once('lap1', (R_RUN + (R_RUN_END - R_RUN) / 3) / RED_MS)) kit.shout('1', -LANE - bodyX, -70, -8, 'fxOrange', 2.2, 800);
    if (kit.once('lap2', (R_RUN + (2 * (R_RUN_END - R_RUN)) / 3) / RED_MS)) kit.shout('2', -LANE - bodyX + 6, -76, -4, 'fxOrange', 2.5, 800);
    if (kit.once('lap3', R_RUN_END / RED_MS)) kit.shout('3!!', -LANE - bodyX + 10, -84, -8, 'fxOrange', 3, 1_200);
    if (kit.once('whoosh', (R_RUN + 250) / RED_MS)) kit.shout('ギュンッ', 20, -60, 6, 'fxRed', 1.6, 900);
    // Back where it started, the plain one puffing and sweating; the red one simply cool.
    if (ms > R_RUN_END && ms < RED_MS - 700 && kit.every(260)) {
      kit.spawn({ kind: 'drop', life: 600, x: -LANE + 12 - bodyX, y: groundY - 30, vx: 16, vy: -10, gravity: 60, scale0: 0.8, scale1: 0.8 });
    }
    if (kit.once('puff', (R_RUN_END + 100) / RED_MS)) kit.shout('ぜぇぜぇ', -LANE - bodyX - 4, -36, -6, 'paper', 1.1, 1_200);
    if (kit.once('cool', R_LOOK / RED_MS)) kit.shout('フッ', 24, -42, 8, 'fxRed', 1.5, 1_100);
    if (kit.once('plop', (R_LOOK + 450) / RED_MS)) kit.letter('ペタン', -LANE - bodyX, -2, -6);
    if (kit.once('gone', (RED_MS - 650) / RED_MS)) kit.spawn({ kind: 'puff', life: 500, x: -LANE - bodyX, y: groundY - 16, scale0: 1.4, scale1: 2.4 });

    return { mouth: ms > R_LOOK && ms < RED_MS - 700 ? [0, 0.5] : null, head: red > 0.4 ? 'p18Helm' : null };
  },
};

// ── the desk in the dark ────────────────────────────────────────────────────

const DESK_MS = 7_200;
/** How far it sits up off the ground, in the chair behind the desk, so its elbows reach the desk top. */
const SEAT_UP = 19.5;
/** Beats, in milliseconds. */
const S_SIT = 600;
const S_CLASP = 1_150;
const S_CLOSE = 4_300;
const S_BACK = 5_100;
const S_SMIRK = 5_350;
const S_UP = 6_300;
/** When a glint runs across the lenses. */
const GLINTS = [2_100, 3_500, 4_550] as const;

/** Sitting at the desk: from the clasp until the lights come up. */
const seated = (ms: number): number => smoothstep(S_SIT, S_CLASP, ms) * (1 - smoothstep(S_UP, S_UP + 350, ms));

/**
 * The commander at the desk. The room goes dark but for a hard orange light
 * behind; a dark desk stands up out of the floor in front of it; it takes its
 * seat behind it, elbows on the desk, white-gloved hands laced in front of its
 * mouth, and tinted glasses hide its eyes. Then it says nothing. For a long
 * time. The view creeps in on it; a glint runs across the lenses now and
 * then; the closest view of all is the glasses, blank with light. A tiny
 * smirk shows at the edge of its hands. Then the lights come up.
 */
const steepledHandsAtDesk: SuperpowerDef = {
  title: 'Steepled Hands at Desk',
  costume: { body: 'tuxedo' },
  ms: DESK_MS,
  pose(p, { q, e, k }) {
    const ms = q * DESK_MS;
    const sat = seated(ms);
    // Up into the chair behind the desk, leaning in over it, utterly still but for breathing.
    p.y -= SEAT_UP * sat * k;
    p.y += (2 + 0.4 * Math.sin(e / 700)) * sat * k;
    p.stretch -= 0.03 * sat * k;
    blend(p, halfLid, sat * k);
    blend(p, fierce, 0.5 * sat * k);
    p.gazeX = lerp(p.gazeX, 0, sat * k);
    p.gazeY = lerp(p.gazeY, 0.1, sat * k);
    p.blush *= 1 - sat * k;
    blend(p, happy, smoothstep(DESK_MS - 600, DESK_MS - 300, ms) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * DESK_MS;
    const bodyY = kit.body.y;
    const dark = smoothstep(0, S_SIT, ms) * (1 - smoothstep(S_UP, DESK_MS - 400, ms));
    const sat = seated(ms);

    // The shots: medium as the room goes dark; a slow creep in on it through the silence; a slower push
    // closer still on the glasses, blank with light; eased back a touch for the smirk; then the lights come up.
    if (ms < S_CLASP) kit.camera(1, 0, -4);
    else if (ms < S_CLOSE) kit.camera(lerp(1.05, 1.45, smoothstep(S_CLASP, S_CLOSE, ms)), 0, -2);
    else if (ms < S_BACK + 150) kit.camera(lerp(1.45, 1.75, smoothstep(S_CLOSE, S_CLOSE + 700, ms)), 0, -4);
    else if (ms < S_UP) kit.camera(lerp(1.75, 1.5, smoothstep(S_BACK + 150, S_SMIRK + 400, ms)), 4, 4);
    else kit.camera(lerp(1.5, 1, smoothstep(S_UP, DESK_MS - 200, ms)), 0, -2);

    // A dark room, a hard orange light behind, the body dim in front of it.
    kit.back('veilDark', 0, -24, 0, 1.4, 0.95 * dark);
    kit.back('p18Backlight', 0, -6, 0, 1 + 0.02 * Math.sin(e / 400), dark);
    kit.tint('fxBlack', 0.4 * dark);

    // The desk stands up out of the floor in front of it, on the ground, and sinks away at the end.
    const desk = smoothstep(80, S_SIT + 100, ms) * (1 - smoothstep(S_UP + 100, DESK_MS - 400, ms));
    if (desk > 0.01) kit.front('p18Desk', -kit.body.x, GROUND - bodyY, 0, 0.7 + 0.3 * desk, desk);

    // Gloved hands laced before its mouth, forearms down to the elbows on the desk.
    if (sat > 0.01) kit.front('p18Clasp', 0, 11.5 + 8 * (1 - sat), 0, 1.12, sat);

    // A glint across the lenses, now and then: a bar of light sliding over them, and the lenses going white.
    let glare = 0;
    for (let n = 0; n < GLINTS.length; n++) {
      const at = GLINTS[n]!;
      glare = Math.max(glare, bell(ms, at + 120, at + 200, at + 380, at + 600));
      const slide = clamp((ms - at) / 360, 0, 1);
      if (ms > at && slide < 1 && sat > 0.5) kit.front('p18GlintBar', -20 + 40 * slide, -2, 0, 1, Math.sin(Math.PI * slide));
      if (kit.once(`glint${n}`, (at + 200) / DESK_MS)) kit.spawn({ kind: 'glint', life: 500, x: 14, y: -12, scale0: 1.6, scale1: 0.4, spin: 120 });
    }
    // The closest view: the lenses blank with light the whole time.
    glare = Math.max(glare, bell(ms, S_CLOSE, S_CLOSE + 1, S_BACK - 1, S_BACK));
    if (glare > 0.01 && sat > 0.5) kit.front('p18Glare', 0, -2.5, 0, 1, glare);

    // Silence.
    if (kit.once('dots1', 1_700 / DESK_MS)) kit.letter('……', 34, -40, 6);
    if (kit.once('dots2', 3_000 / DESK_MS)) kit.letter('………', -40, -36, -6);
    if (kit.once('hush', (S_CLOSE + 150) / DESK_MS)) kit.shout('ゴゴゴゴ', 20, -26, 8, 'fxOrange', 0.7, 1_000);
    // The smirk at the edge of its hands.
    const smirk = bell(ms, S_SMIRK, S_SMIRK + 120, S_UP - 150, S_UP);
    if (smirk > 0.01) kit.front('p18Smirk', 16.4, 14.6, -4, 1.2, smirk);
    if (kit.once('grin', (S_SMIRK + 200) / DESK_MS)) kit.letter('ニヤリ', 30, 6, 8);

    return { mouth: smirk > 0.3 ? [0, 0.4] : null, head: sat > 0.3 || (ms > S_SIT && ms < S_UP) ? 'p18Glasses' : null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { nightMotorbikeSlide, rocketFistPunch, jetFoldTransformation, mechAwakeningLightBlade, tripleSpeedDash, steepledHandsAtDesk };
