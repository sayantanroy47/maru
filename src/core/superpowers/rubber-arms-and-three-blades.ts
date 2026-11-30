/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/rubber-arms-and-three-blades.ts. Beats are written in
 * milliseconds and turned into fractions of the move, so the fast things (a
 * snap, a dash, a flash) keep their real speed.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';
import { arcAt, springAt, tossAt } from '../physics';

const DEG = 180 / Math.PI;

/** Eased with a little overshoot, for things that pop up and settle. */
const popOut = (t: number): number => {
  const u = Math.min(1, Math.max(0, t)) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};


/** A point on the body, turned with it. */
const ON = { x: 0, y: 0 };
function onBody(kit: SuperKit, x: number, y: number): typeof ON {
  const a = kit.body.rot / DEG;
  ON.x = x * Math.cos(a) - y * Math.sin(a);
  ON.y = x * Math.sin(a) + y * Math.cos(a);
  return ON;
}

/** Draw a stretched tube from one point to another, `thick` times its own width. */
function tube(kit: SuperKit, kind: 'p13Tube' | 'p13BigTube', x0: number, y0: number, x1: number, y1: number, thick: number, front: boolean): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 1) return;
  const rot = Math.atan2(y1 - y0, x1 - x0) * DEG;
  if (front) kit.front(kind, x0, y0, rot, thick, 1, len / (10 * thick));
  else kit.back(kind, x0, y0, rot, thick, 1, len / (10 * thick));
}

// ── the rubber punch ─────────────────────────────────────────────────────────

const ARM_MS = 7_000;
const A = (ms: number): number => ms / ARM_MS;
/** The beats, in ms. */
const ARM_WIND = 700;
const ARM_BACK = 1_900;
const ARM_FIRE = 2_600;
const ARM_HIT = 2_710;
const ARM_LAUNCH = 2_800;
const ARM_SNAP = 2_900;
const ARM_HOME = 3_030;
const ARM_CALM = 4_300;
/** Where the arm is rooted, hidden behind the body. */
const ARM_ROOT_X = 6;
const ARM_ROOT_Y = 4;
const ARM_FAR_BACK = -128;
/** The training dummy, standing far off to the right, and where the fist meets it. */
const PUNCH_DUMMY = 150;
const ARM_REACH = 128;
const DUMMY_FLIGHT = { x: PUNCH_DUMMY, y: 0, vx: 8, vy: -360, gravity: 760, floor: 16, bounce: 0.28, grip: 0.4, spin: 455 };
const DUMMY_FLY = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** Where the punching fist is, in body units: wound far back, fired, held in the hit, snapped home. */
const FIST = { x: 0, y: 0 };
function armFist(e: number): typeof FIST {
  if (e < ARM_FIRE) {
    // Flung back and back, overshooting a little; then it strains there, quivering harder.
    const u = Math.min(1, Math.max(0, (e - ARM_WIND) / (ARM_BACK - ARM_WIND)));
    const t = Math.max(0, popOut(u));
    const strain = smoothstep(ARM_BACK, ARM_FIRE, e);
    FIST.x = lerp(24, ARM_FAR_BACK, t) + 1.6 * strain * Math.sin(e / 19);
    FIST.y = lerp(8, -2, t) - 8 * Math.sin(Math.PI * u) + 1.4 * strain * Math.sin(e / 15);
  } else if (e < ARM_HIT) {
    const t = (e - ARM_FIRE) / (ARM_HIT - ARM_FIRE);
    FIST.x = lerp(ARM_FAR_BACK, ARM_REACH, t * (0.7 + 0.3 * t));
    FIST.y = lerp(-2, 2, t);
  } else if (e < ARM_SNAP) {
    // Buried in the dummy for the hit-stop, then the rubber carries it on a touch.
    FIST.x = ARM_REACH + 4 * smoothstep(ARM_HIT, ARM_HIT + 30, e) + 6 * smoothstep(ARM_LAUNCH, ARM_SNAP, e);
    FIST.y = 2;
  } else {
    // Snapped home, faster and faster, straight into its own side.
    const t = Math.min(1, (e - ARM_SNAP) / (ARM_HOME - ARM_SNAP));
    FIST.x = lerp(ARM_REACH + 10, 24, t * t);
    FIST.y = lerp(2, 8, t);
  }
  return FIST;
}

/** The arm as rubber: two lengths of tube with a kink in the middle that wobbles. */
function rubber(kit: SuperKit, fx: number, fy: number, wobble: number, thick: number): void {
  const len = Math.hypot(fx - ARM_ROOT_X, fy - ARM_ROOT_Y);
  if (len < 1) return;
  // Bend the middle at right angles to the arm.
  const kx = (ARM_ROOT_X + fx) / 2 - ((fy - ARM_ROOT_Y) / len) * wobble;
  const ky = (ARM_ROOT_Y + fy) / 2 + ((fx - ARM_ROOT_X) / len) * wobble;
  tube(kit, 'p13Tube', ARM_ROOT_X, ARM_ROOT_Y, kx, ky, thick, false);
  tube(kit, 'p13Tube', kx, ky, fx, fy, thick, false);
}

/**
 * The rubber punch. Far across the ground stands a training dummy. It grins,
 * crouches, and flings one arm back, and back, and back: the arm stretches out
 * like rubber far behind it and quivers there. A held beat. Then it fires:
 * the fist streaks right across the ground and slams into the dummy, a white
 * frame, a starburst, a dead stop; the dummy goes spinning up into the sky.
 * The arm snaps home into its own side and the recoil bounces it about like a
 * ball. The dummy crashes down far off; it shakes off the daze and laughs.
 */
const stretchingArmPunch: SuperpowerDef = {
  title: 'Stretching Arm Punch',
  costume: { head: 'strawHat' },
  ms: ARM_MS,
  pose(p, { q, e, k }) {
    const ready = bell(q, 0, A(300), A(ARM_FIRE - 40), A(ARM_FIRE));
    const wind = smoothstep(A(ARM_WIND), A(ARM_BACK), q) * (1 - smoothstep(A(ARM_FIRE - 10), A(ARM_FIRE + 60), q));
    const hold = bell(q, A(ARM_BACK - 100), A(ARM_BACK + 100), A(ARM_FIRE - 20), A(ARM_FIRE));
    const fire = bell(q, A(ARM_FIRE), A(ARM_FIRE + 50), A(ARM_SNAP), A(ARM_HOME));
    const dazed = bell(q, A(ARM_HOME + 500), A(ARM_HOME + 700), A(ARM_CALM), A(ARM_CALM + 300));
    const glad = bell(q, A(ARM_CALM + 200), A(ARM_CALM + 500), A(6_500), A(6_950));
    // Ready: a fierce grin, eyes on the dummy far off to the right.
    blend(p, fierce, ready * k);
    p.gazeX = lerp(p.gazeX, 0.85, ready * k);
    p.y += 2.5 * ready * k;
    // Winding back: it leans away from the punch, squashed with the effort, trembling.
    p.rot -= 10 * wind * k;
    p.x -= 6 * wind * k;
    p.pear += 0.14 * wind * k;
    p.stretch -= 0.06 * wind * k;
    p.x += 0.7 * Math.sin(e / 19) * hold * k;
    // Fired: thrown forward after it, eyes wide on the fist.
    blend(p, wide, fire * k);
    p.gazeX = lerp(p.gazeX, 1, fire * k);
    p.rot += 14 * fire * k;
    p.x += 10 * fire * k;
    p.stretch += 0.07 * fire * k;
    // The arm slams home: shoved back, then bouncing about like a rubber ball.
    if (e > ARM_HOME) {
      const t = (e - ARM_HOME) / 1_000;
      const shove = springAt(t, 1.4, 3.2);
      const fade = Math.exp(-2.4 * t);
      const s = Math.abs(Math.sin(Math.PI * 2.4 * t));
      p.x -= 15 * shove * k;
      p.rot -= 12 * shove * k;
      p.y -= 14 * fade * s * k;
      p.stretch += (0.1 * s - 0.24 * Math.pow(1 - s, 4)) * fade * k;
      blend(p, squeeze, Math.min(1, 1.6 * fade) * (1 - glad) * k);
    }
    blend(p, round, dazed * k);
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 110), dazed * k);
    blend(p, happy, glad * k);
    p.y -= 2.5 * Math.abs(Math.sin(e / 95)) * bell(q, A(5_100), A(5_250), A(6_200), A(6_400)) * k;
    p.blush = lerp(p.blush, 0.55, glad * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const hold = bell(q, A(ARM_BACK - 100), A(ARM_BACK + 100), A(ARM_FIRE - 20), A(ARM_FIRE));

    // The shots: wide on the dummy far off; in on the wind-up, following the arm back;
    // wide again for the punch across the ground; in on the bounce; wide on the result.
    // The pan back follows the arm out on the same curve; the cut to the wide shot hides in the
    // white frame of the release; the wide shot holds until the dummy has landed, then eases in.
    if (e < ARM_FIRE) {
      // Opening: widening gently onto the dummy far off, so the move's own ease in is no lurch.
      const open = smoothstep(0, ARM_WIND, e);
      const back = smoothstep(ARM_WIND, ARM_WIND + 420, e);
      kit.camera(Math.exp(lerp(Math.log(0.72), Math.log(0.48), open)), lerp(lerp(20, 58, open), -64, back), 0);
    } else if (e < 4_000) kit.camera(0.45, 72, 0);
    else kit.camera(lerp(0.45, 0.78, smoothstep(4_000, 4_700, e)), lerp(72, 4, smoothstep(4_000, 4_700, e)), 0);
    if (kit.once('cutWide', A(ARM_FIRE))) kit.cut();
    const release = bell(e, ARM_FIRE - 10, ARM_FIRE, ARM_FIRE + 30, ARM_FIRE + 60);
    kit.flash(release);
    if (release > 0.01) kit.front('veilWhite', 0, 0, 0, 3, 0.85 * release);
    kit.shake(0.8 * hold);

    // The arm.
    if (e > 450 && e < ARM_HOME + 30) {
      const f = armFist(e);
      const fx = f.x;
      const fy = f.y;
      const len = Math.hypot(fx - ARM_ROOT_X, fy - ARM_ROOT_Y);
      const thick = lerp(1.25, 0.9, smoothstep(30, 200, len));
      const wobble =
        5 * hold * Math.sin(e / 23) +
        14 * bell(e, ARM_LAUNCH, ARM_LAUNCH + 40, ARM_SNAP + 20, ARM_HOME) * Math.sin(e / 16) -
        10 * bell(e, ARM_WIND, ARM_WIND + 200, ARM_BACK - 200, ARM_BACK + 100);
      if (len > 16) rubber(kit, fx, fy, wobble, thick);
      const rot = e > ARM_FIRE && e < ARM_HOME ? 0 : Math.atan2(fy - ARM_ROOT_Y, fx - ARM_ROOT_X) * DEG;
      if (len < 22) kit.hand(fx, fy);
      else kit.front('p13Fist', fx, fy, rot, 1.6);
      // Fired: two afterimages trail the fist.
      if (e > ARM_FIRE && e < ARM_HIT + 40) {
        for (let i = 1; i <= 2; i++) {
          const g = armFist(e - 22 * i);
          kit.front('p13Fist', g.x, g.y, 0, 1.6, 0.4 / i);
        }
      }
    }
    if (e > ARM_HOME && e < 6_600) kit.hand(25, 9);
    // The other fist held up ready, until the arm comes home.
    if (e > 300 && e < ARM_HOME) kit.hand(-24 + 4 * hold, 10 - 3 * hold);

    // The wind-up: dust scraped back, the strain, focus lines through the held beat.
    if (e > ARM_WIND && e < ARM_FIRE && kit.every(260)) {
      kit.spawn({ kind: 'dust', life: 600, x: -12 + 8 * kit.random(), y: 24, vx: -26, vy: -6, scale0: 0.6, scale1: 1.3 });
    }
    if (kit.once('strain', A(1_350))) kit.shout('ググググ…', -78, -46, -8, 'paper', 1.2, 1_300);
    if (hold > 0.01) kit.back(Math.floor(e / 80) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.1, 0.5 * hold);
    if (kit.once('glint', A(2_300))) {
      kit.spawn({ kind: 'glint', life: 300, x: -8, y: -8, scale0: 0.4, scale1: 1.3 });
      kit.spawn({ kind: 'glint', life: 300, x: 13, y: -8, scale0: 0.4, scale1: 1.3 });
    }

    // Fired: the yell, a burst of air off its shoulder, speed lines along the arm.
    if (kit.once('fire', A(ARM_FIRE))) {
      kit.shout('うりゃあっ!', -30, -58, -10, 'fxOrange', 1.5, 1_000);
      kit.spawn({ kind: 'shockRing', life: 360, x: 22, y: 4, scale0: 0.3, scale1: 1.2 });
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'streak', life: 300, x: 10 + 18 * i, y: -10 + 22 * kit.random(), vx: 320, rot0: 90, scale0: 1.4, scale1: 1.8 });
      }
    }

    // The dummy: standing far off; squashed through the hit-stop; sent spinning up, crashing down.
    const dx = PUNCH_DUMMY - body.x;
    const dy = -body.y;
    if (e < ARM_LAUNCH) {
      const squash = bell(e, ARM_HIT, ARM_HIT + 10, ARM_LAUNCH - 10, ARM_LAUNCH);
      kit.front('sackDummy', dx + 3 * squash, dy, 6 * squash, 1.1, 1, 1 - 0.2 * squash);
    } else {
      const f = tossAt((e - ARM_LAUNCH) / 1_000, DUMMY_FLIGHT, DUMMY_FLY);
      const rot = f.bounces === 0 ? f.rot : 90 + 6 * springAt((e - ARM_LAUNCH - 990) / 1_000, 3, 6);
      const gone = 1 - smoothstep(6_300, 6_750, e);
      if (gone > 0.01) kit.front('sackDummy', f.x - body.x, f.y - body.y, rot, 1.1 * (0.6 + 0.4 * gone), gone);
    }
    // The hit: a white frame, a dead stop, the starburst, the jolt.
    const white = bell(e, ARM_HIT - 5, ARM_HIT, ARM_HIT + 40, ARM_HIT + 55);
    if (white > 0.01) kit.front('veilWhite', dx - 16, dy, 0, 2.4, 0.95 * white);
    const bam = bell(e, ARM_HIT, ARM_HIT + 20, ARM_LAUNCH + 60, ARM_LAUNCH + 240);
    if (bam > 0.01) {
      const grow = lerp(0.5, 1.2, smoothstep(ARM_HIT, ARM_HIT + 60, e)) + 0.1 * smoothstep(ARM_LAUNCH, ARM_LAUNCH + 240, e);
      kit.front('p13Bam', ARM_REACH + 14 - body.x, 2 - body.y, (e - ARM_HIT) / 8, grow, bam);
    }
    if (kit.once('hit', A(ARM_HIT))) {
      kit.jolt(6);
      kit.shout('ドンッ!!', dx - 26, -66, 8, 'fxOrange', 1.8, 1_200);
    }
    if (kit.once('launch', A(ARM_LAUNCH))) {
      kit.spawn({ kind: 'shockRing', life: 480, x: dx - 6, y: dy, scale0: 0.4, scale1: 2.2 });
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i / 6 - 0.5) * 2.4;
        kit.spawn({ kind: 'spark', life: 500, x: dx, y: dy, vx: 200 * Math.cos(a) + 60, vy: 200 * Math.sin(a), drag: 4, scale0: 1.4, scale1: 0.4, spin: 300 });
      }
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'pebble', life: 2_800, x: dx - 4 + 8 * kit.random(), y: 24 - body.y, vx: 40 + 80 * kit.random(), vy: -120 - 90 * kit.random(), gravity: 520, floor: 26 - body.y, bounce: 0.4, spin: 300, scale0: 1.3, scale1: 1.1 });
      }
    }
    if (kit.once('land', A(ARM_LAUNCH + 990))) {
      kit.jolt(3);
      kit.shout('ドサッ', PUNCH_DUMMY + 10 - body.x, -30, 8, 'paper', 1.1, 900);
      kit.spawn({ kind: 'dust', life: 800, x: PUNCH_DUMMY + 10 - body.x, y: 24 - body.y, vx: -40, vy: -10, scale0: 1.2, scale1: 2.4 });
      kit.spawn({ kind: 'dust', life: 800, x: PUNCH_DUMMY + 30 - body.x, y: 24 - body.y, vx: 40, vy: -10, scale0: 1.2, scale1: 2.4 });
    }

    // The snap home, and the slap of it arriving.
    if (kit.once('snap', A(ARM_SNAP))) kit.letter('ビヨンッ', 60, -34, 8);
    if (kit.once('home', A(ARM_HOME))) {
      kit.jolt(3);
      kit.shout('ボヨン ボヨン', -36, -50, -10, 'paper', 1, 1_200);
      kit.spawn({ kind: 'shock', life: 320, x: 26, y: 4, rot0: 40, scale0: 0.8, scale1: 1.2 });
    }
    if (kit.once('dizzy', A(ARM_HOME + 600)) && kit.emotes.manga) {
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dizzyStar', life: 1_000, x: -14 + 14 * i, y: -32, vx: 10 * (i - 1), vy: -4, spin: 200, scale0: 0.8, scale1: 0.8 });
    }
    if (kit.once('laugh', A(5_100))) kit.shout('しししっ', -44, -50, -8, 'fxOrange', 1.25, 1_200);

    const mouth: [number, number] | null =
      e > ARM_FIRE && e < ARM_FIRE + 400 ? [0.9, 0.3] :
      e > 300 && e < ARM_FIRE ? [0.12, 1] :
      e > ARM_HOME && e < ARM_HOME + 500 ? [0.4, 0] :
      e > 5_000 && e < 6_400 ? [0.45 + 0.2 * Math.abs(Math.sin(e / 95)), 1] :
      e > ARM_CALM + 300 && e < 6_800 ? [0.15, 1] : null;
    return { mouth, head: null };
  },
};

// ── the steam gear ──────────────────────────────────────────────────────────

const STEAM_MS = 7_600;
const G = (ms: number): number => ms / STEAM_MS;
/** The beats, in ms. */
const PUMP_FROM = 700;
const PUMP_TO = 2_600;
const RISE = 2_750;
const JET = 3_350;
const JET_TAKES = 110;
const SKID = 3_600;
const JET_BACK = 5_350;
const WHISTLE_MS = 6_250;
/** Where it stops, far past the dummies, and the dummies it passes on the way. */
const JET_TO = 205;
const POSTS = [75, 115, 155] as const;
/** The blows land after it has gone by, one after another. */
const POST_HIT = [3_800, 3_920, 4_040] as const;
const POST_FLIGHT = { x: 0, y: 16, vx: 0, vy: -280, gravity: 760, floor: 16, bounce: 0.3, grip: 0.4, spin: 0 };
const POST_FLY = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** Where it is, in world units, and how much of it can be seen. */
const RUN = { x: 0, seen: 1 };
function runAt(e: number): typeof RUN {
  RUN.seen = 1;
  if (e < JET) RUN.x = 0;
  else if (e < JET + JET_TAKES) {
    RUN.x = lerp(0, JET_TO, (e - JET) / JET_TAKES);
    RUN.seen = 0;
  } else if (e < JET_BACK) {
    // Arrived: it skids a little further and stops.
    RUN.x = JET_TO + 8 * smoothstep(JET + JET_TAKES, SKID, e);
    RUN.seen = smoothstep(JET + JET_TAKES, JET + JET_TAKES + 30, e);
  } else if (e < JET_BACK + JET_TAKES) {
    RUN.x = lerp(JET_TO + 8, 0, (e - JET_BACK) / JET_TAKES);
    RUN.seen = 0;
  } else {
    RUN.x = 0;
    RUN.seen = smoothstep(JET_BACK + JET_TAKES, JET_BACK + JET_TAKES + 30, e);
  }
  return RUN;
}

/**
 * The steam gear. Far off stand three straw dummies. It drops into a crouch,
 * one fist planted on the ground and the other hand on its knee, and pumps:
 * its legs working like a pump, its heart thudding faster, its body flushing
 * pink and steam pouring off it. It rises in a gush of steam, eyes narrowed.
 * Then it is simply gone: a pink jet trail across the ground, and it is
 * standing far past the dummies, its back to them. A beat; then the blows it
 * already struck land, one, two, three, and the dummies go flying. It stands
 * steaming; jets home; and with a kettle's whistle steam shoots off its head.
 */
const steamPumpedDash: SuperpowerDef = {
  title: 'Steam-Pumped Dash',
  costume: { head: 'strawHat' },
  ms: STEAM_MS,
  pose(p, { q, e, k }) {
    const crouch = bell(q, G(500), G(800), G(PUMP_TO), G(RISE + 100));
    const pumping = bell(q, G(PUMP_FROM), G(PUMP_FROM + 200), G(PUMP_TO - 100), G(PUMP_TO));
    const cool = bell(q, G(RISE), G(RISE + 200), G(JET_BACK + 600), G(JET_BACK + 900));
    const pant = bell(q, G(JET_BACK + 300), G(JET_BACK + 500), G(WHISTLE_MS - 60), G(WHISTLE_MS));
    const whistle = bell(q, G(WHISTLE_MS), G(WHISTLE_MS + 60), G(WHISTLE_MS + 500), G(WHISTLE_MS + 700));
    const after = bell(q, G(WHISTLE_MS + 500), G(WHISTLE_MS + 700), G(7_250), G(7_550));
    // Eyes on the dummies before it settles.
    p.gazeX = lerp(p.gazeX, 0.8, bell(q, 0, G(150), G(500), G(700)) * k);
    // Crouched low, weight down, pumping: a heavy beat that quickens.
    const rate = lerp(150, 80, smoothstep(PUMP_FROM, PUMP_TO, e));
    const pump = Math.abs(Math.sin(e / rate));
    p.y += (9 + 2.6 * pump * pumping) * crouch * k;
    p.stretch -= (0.13 + 0.06 * pump * pumping) * crouch * k;
    p.pear += 0.12 * crouch * k;
    p.rot -= 6 * crouch * k;
    blend(p, fierce, crouch * k);
    p.gazeY = lerp(p.gazeY, 0.25, crouch * k);
    blend(p, squeeze, 0.45 * pump * pumping * k);
    // Risen: tall, cool, eyes narrowed.
    blend(p, fierce, cool * k);
    blend(p, halfLid, 0.65 * cool * k);
    p.stretch += 0.05 * cool * k;
    // The jet: wherever it is now; a lean back as it skids to a stop.
    const r = runAt(e);
    p.x = lerp(p.x, r.x, k);
    const skid = bell(e, JET + JET_TAKES, JET + JET_TAKES + 30, SKID - 60, SKID + 150);
    p.rot -= 12 * skid * k;
    p.stretch -= 0.08 * skid * k;
    // Looking back over its shoulder at the dummies as the blows land.
    p.gazeX = lerp(p.gazeX, -0.9, bell(e, SKID, SKID + 100, 4_600, 4_900) * k);
    // Panting, then the whistle: a jolt upright, eyes screwed shut.
    blend(p, squeeze, 0.5 * pant * k);
    p.y += 1.2 * Math.sin(e / 90) * pant * k;
    blend(p, squeeze, whistle * k);
    p.stretch += 0.12 * whistle * k;
    p.y -= 4 * whistle * k;
    blend(p, happy, after * k);
    p.blush = lerp(p.blush, 0, Math.max(crouch, cool) * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const crouch = bell(q, G(500), G(800), G(PUMP_TO), G(RISE + 100));
    const pink = smoothstep(G(PUMP_FROM), G(PUMP_TO), q) * (1 - smoothstep(G(WHISTLE_MS + 300), G(7_300), q));
    const ground = 26 - body.y;
    const r = runAt(e);
    // Unseen until the body has really caught up with where it jetted to, so it never slides there.
    kit.fade(r.seen * (1 - smoothstep(8, 30, Math.abs(body.x - r.x))));

    // The shots: wide on the dummies; close on the crouch, pushing in as the heart races;
    // a medium shot as it rises; wide for the run and the blows; in on it steaming; home.
    // The push in on the crouch is slow; the jumps to the wide shot and home are hard cuts,
    // hidden in the white burst it leaves as it goes.
    if (e < RISE) {
      const push = smoothstep(450, 1_350, e);
      kit.camera(lerp(0.7, 1.05, push) + 0.2 * smoothstep(PUMP_FROM, PUMP_TO, e), lerp(45, -4, push));
    } else if (e < JET) kit.camera(0.95, 0);
    else if (e < 4_500) kit.camera(0.42, 116);
    else if (e < JET_BACK) kit.camera(lerp(0.42, 0.6, smoothstep(4_500, 5_000, e)), lerp(116, 150, smoothstep(4_500, 5_000, e)));
    else kit.camera(lerp(0.97, 1, smoothstep(JET_BACK + 300, JET_BACK + 800, e)), 0);
    if (kit.once('cutOut', G(JET))) kit.cut();
    if (kit.once('cutHome', G(JET_BACK))) kit.cut();
    const burstOut = bell(e, JET - 10, JET, JET + 30, JET + 70);
    if (burstOut > 0.01) kit.front('veilWhite', -body.x, 0, 0, 2.2, 0.9 * burstOut);
    const burstHome = bell(e, JET_BACK - 10, JET_BACK, JET_BACK + 30, JET_BACK + 70);
    if (burstHome > 0.01) kit.front('veilWhite', -body.x, 0, 0, 2.2, 0.9 * burstHome);
    kit.shake(0.5 * smoothstep(PUMP_FROM, PUMP_TO, e) * crouch);

    kit.tint('fxPink', 0.55 * pink);

    // The planted fist, the hand on its knee, the legs pumping.
    if (crouch > 0.05) {
      kit.front('p13Fist', -24, ground - 7 - 4 * (1 - crouch), 90, 1.2 * crouch);
      kit.front('p13FistWash', -24, ground - 7 - 4 * (1 - crouch), 90, 1.2 * crouch, pink);
      kit.hand(19, 12);
      const rate = lerp(150, 80, smoothstep(PUMP_FROM, PUMP_TO, e));
      const lift = Math.sin(e / rate) * bell(q, G(PUMP_FROM), G(PUMP_FROM + 200), G(PUMP_TO - 100), G(PUMP_TO));
      kit.front('foot', -8, ground - 2 - 3.5 * Math.max(0, lift), 0, 1.1, crouch);
      kit.front('foot', 10, ground - 2 - 3.5 * Math.max(0, -lift), 0, 1.1, crouch);
    }
    // The heartbeat, quickening.
    if (kit.once('beat1', G(900))) kit.shout('ドクン', 30, -34, 8, 'fxPink', 0.9, 600);
    if (kit.once('beat2', G(1_500))) kit.shout('ドクン', -40, -32, -8, 'fxPink', 1, 600);
    if (kit.once('beat3', G(2_000))) kit.shout('ドクンッ', 28, -40, 8, 'fxPink', 1.1, 600);
    if (kit.once('beat4', G(2_350))) kit.shout('ドクンッ', -42, -40, -8, 'fxPink', 1.2, 600);

    // Steam pouring off it, more and more.
    if (pink > 0.15 && r.seen > 0.5 && q < G(7_000) && kit.every(lerp(260, 130, pink), 'steam')) {
      kit.spawn({ kind: 'p13Steam', life: 1_100, x: -22 + 44 * kit.random(), y: -14 + 18 * kit.random(), vx: 8 * kit.flip(), vy: -34 - 20 * kit.random(), scale0: 0.5, scale1: 1.3 });
    }
    // Rising in a gush of steam.
    if (kit.once('rise', G(RISE))) {
      kit.shout('シュウウウ…', -36, -50, -6, 'fxWhite', 1.15, 1_400);
      for (let i = 0; i < 8; i++) {
        const a = Math.PI + (i / 7) * Math.PI;
        kit.spawn({ kind: 'p13Steam', life: 1_100, x: 22 * Math.cos(a), y: 6 + 20 * Math.sin(a), vx: 50 * Math.cos(a), vy: 30 * Math.sin(a) - 16, drag: 2, scale0: 0.8, scale1: 2 });
      }
    }

    // The jet: the afterimage it leaves, the pink trail laid across the ground.
    const out = bell(e, JET, JET + 20, JET + 300, JET + 700);
    if (out > 0.01) {
      const from = -body.x;
      kit.front('p13Jet', JET_TO + 4 - body.x, -2, 180, 1.3, out, (JET_TO + 4) / 13);
      kit.front('p13Jet', JET_TO - body.x, 14, 180, 1, 0.8 * out, (JET_TO - 10) / 10);
      const ghost = 1 - smoothstep(JET, JET + 180, e);
      if (ghost > 0.01) kit.front('buddy', from + 8, 0, 0, 1, 0.45 * ghost, 1.3);
    }
    if (kit.once('jet', G(JET))) {
      kit.shout('シュンッ', 40, -50, 8, 'fxPink', 1.4, 700);
      kit.spawn({ kind: 'dust', life: 700, x: -body.x - 10, y: ground - 2, vx: -60, vy: -10, scale0: 1, scale1: 2.2 });
    }
    if (kit.once('skid', G(JET + JET_TAKES))) {
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dust', life: 800, x: -10 + 6 * i, y: ground - 2, vx: -50 - 30 * i, vy: -14, scale0: 1, scale1: 2 });
    }

    // The dummies: standing; then the blows it already struck land, one after another.
    for (let i = 0; i < POSTS.length; i++) {
      const wx = POSTS[i] ?? 0;
      const hit = POST_HIT[i] ?? 0;
      const left = 1 - smoothstep(5_400, 5_900, e);
      if (left < 0.01) continue;
      if (e < hit) {
        kit.front('strawDummy', wx - body.x, 26 - body.y, 0, 1);
      } else {
        POST_FLIGHT.x = wx;
        POST_FLIGHT.vx = 40 + 30 * i;
        POST_FLIGHT.spin = 610;
        const f = tossAt((e - hit) / 1_000, POST_FLIGHT, POST_FLY);
        const rot = f.bounces === 0 ? f.rot : 90 + 8 * springAt((e - hit - 737) / 1_000, 3, 6);
        kit.front('strawDummy', f.x - body.x, f.y - body.y + 10, rot, 0.6 + 0.4 * left, left);
      }
      const burst = bell(e, hit, hit + 15, hit + 90, hit + 260);
      if (burst > 0.01) kit.front('p13JetHit', wx - body.x, -4 - body.y, 0, lerp(0.6, 1.3, smoothstep(hit, hit + 200, e)), burst);
      if (kit.once(`hit${i}`, G(hit))) {
        kit.jolt(3 + i);
        kit.spawn({ kind: 'shockRing', life: 360, x: wx - body.x, y: -4 - body.y, scale0: 0.3, scale1: 1.3 });
        for (let j = 0; j < 4; j++) {
          kit.spawn({ kind: 'p13Straw', life: 2_200, x: wx - body.x, y: -10 - body.y, vx: -60 + 120 * kit.random(), vy: -120 - 80 * kit.random(), gravity: 420, floor: 26 - body.y, bounce: 0.2, spin: 300, scale0: 1, scale1: 1 });
        }
      }
    }
    if (kit.once('blows', G(POST_HIT[0]))) kit.shout('ドドドンッ!!', 60 - body.x, -64, -6, 'fxPink', 1.7, 1_200);
    if (kit.once('cool', G(4_300))) kit.letter('…', 12, -36, 6);

    // Home again: the jet back.
    const home = bell(e, JET_BACK, JET_BACK + 20, JET_BACK + 200, JET_BACK + 500);
    if (home > 0.01) kit.front('p13Jet', -body.x - 4, 0, 0, 1.3, home, (JET_TO + 6) / 13);

    // Steaming and panting; then a kettle's whistle and a jet of steam off its head.
    if (kit.once('pant', G(JET_BACK + 400))) kit.letter('ハァ… ハァ…', 30, -36, 6);
    if (kit.once('whistle', G(WHISTLE_MS))) kit.shout('ピーーッ!', 6, -58, 6, 'fxWhite', 1.3, 1_100);
    if (q > G(WHISTLE_MS) && q < G(WHISTLE_MS + 550) && kit.every(55)) {
      kit.spawn({ kind: 'steamCurl', life: 700, x: -2 + 4 * kit.random(), y: -28, vx: 8 * kit.flip(), vy: -110, scale0: 0.9, scale1: 1.8 });
    }

    const pant = bell(q, G(JET_BACK + 300), G(JET_BACK + 500), G(WHISTLE_MS - 60), G(WHISTLE_MS));
    const mouth: [number, number] | null =
      crouch > 0.4 ? [0.12, 0] :
      pant > 0.3 ? [0.25 + 0.2 * Math.abs(Math.sin(e / 90)), 0] :
      e > WHISTLE_MS && e < WHISTLE_MS + 600 ? [0.6, 0] :
      e > WHISTLE_MS + 600 && e < 7_300 ? [0.15, 1] : null;
    return { mouth, head: null };
  },
};

// ── the blown-up fist ────────────────────────────────────────────────────────

const BLOW_MS = 8_000;
const B = (ms: number): number => ms / BLOW_MS;
/** The beats, in ms. */
const BITE = 900;
const BREATHS = [1_300, 1_750, 2_200] as const;
const PULL = 2_650;
const RAISED = 3_150;
const SWING = 3_750;
const SMASH = 4_250;
const SMASH_GO = 4_350;
const DEFLATE = 4_850;
const SHRINK = 5_450;
const UNSHRINK = 7_250;
/** The giant fist's size: 0.3 is its own fist, FULL is several times its whole body. */
const FULL = 2.3;
/** The rock pillar far off to the right, and the thumb's tip, which stays in its mouth while it blows. */
const PILLAR_X = 170;
const MOUTH_X = 0;
const MOUTH_Y = 11;
/** The blown-up thumb points down and right into its mouth, so the fist swells up and away to the left. */
const BLOW_ROT = 120;
const BLOW_DX = -0.866;
const BLOW_DY = -0.5;
/** The broken-off top of the pillar, sent tumbling. */
const TOP_FLIGHT = { x: PILLAR_X, y: -70, vx: 150, vy: -190, gravity: 600, floor: 2, bounce: 0.3, grip: 0.5, spin: 160 };
const TOP_FLY = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** How big the fist is now, swelling with each breath and going down again. */
function fistSize(e: number): number {
  let air = 0;
  for (let i = 0; i < BREATHS.length; i++) air += popOut(((e - (BREATHS[i] ?? 0) - 180) / 220));
  const full = lerp(0.3, FULL, air / BREATHS.length);
  return lerp(full, 0.3, smoothstep(DEFLATE, SHRINK - 80, e));
}

/** Where the giant fist's centre is and which way it faces. */
const BIGF = { x: 0, y: 0, rot: 0 };
function bigFist(e: number, size: number): typeof BIGF {
  // Blowing: the thumb's tip held in its mouth, the fist swelling away from it.
  const reach = 14 * 3.5 * size;
  let x = MOUTH_X + BLOW_DX * reach;
  let y = MOUTH_Y + BLOW_DY * reach;
  let rot = BLOW_ROT;
  // The thumb pulled out, and the huge fist hoisted high over its head.
  const lift = smoothstep(PULL, RAISED, e);
  x = lerp(x, -62, lift);
  y = lerp(y, -100, lift);
  rot = lerp(rot, -20, lift);
  // Drawn back a touch, then the slow, heavy swing across the ground.
  const back = smoothstep(RAISED + 200, SWING, e);
  x = lerp(x, -72, back);
  y = lerp(y, -106, back);
  rot = lerp(rot, -32, back);
  const t = Math.min(1, Math.max(0, (e - SWING) / (SMASH - SWING)));
  const swing = t * t * (3 - 2 * t) * 0.4 + t * t * 0.6;
  x = lerp(x, PILLAR_X - 22 - 80 * size / FULL, swing);
  y = lerp(y, -40, swing) - 26 * Math.sin(Math.PI * swing);
  rot = lerp(rot, 0, swing);
  // Driven a touch further in by the blow.
  x += 6 * smoothstep(SMASH, SMASH + 60, e);
  // Going down, it comes home.
  const home = smoothstep(DEFLATE, SHRINK - 80, e);
  BIGF.x = lerp(x, -26, home);
  BIGF.y = lerp(y, 8, home);
  BIGF.rot = lerp(rot, 0, home);
  return BIGF;
}

/**
 * The blown-up fist. A tall pillar of rock stands far off. It bites its
 * thumb and blows into it, cheeks puffed, three great breaths, and with each
 * one the fist swells, until it is enormous, several times the size of the
 * rest of it, the thumb still in its mouth. It pulls the thumb out and hoists
 * the huge fist high over its head, braced under the weight, the ground
 * rumbling; then swings it, slow and heavy, all the way across. The pillar
 * bursts apart. The air rushes out with a long hiss, and with a pop it shrinks
 * to a tiny thing that hops about squeaking, until it pops back.
 */
const inflatedGiantFist: SuperpowerDef = {
  title: 'Inflated Giant Fist',
  ms: BLOW_MS,
  pose(p, { q, e, k }) {
    const resolve = bell(q, 0, B(250), B(BITE), B(BITE + 100));
    const bite = bell(q, B(BITE - 30), B(BITE), B(BITE + 150), B(BITE + 250));
    let puff = 0;
    for (let i = 0; i < BREATHS.length; i++) {
      const at = BREATHS[i] ?? 0;
      puff = Math.max(puff, bell(e, at - 120, at, at + 180, at + 260));
    }
    const blowing = bell(q, B(1_100), B(1_200), B(PULL - 100), B(PULL));
    const heavy = bell(q, B(PULL), B(RAISED), B(SWING), B(SWING + 150));
    const swing = bell(q, B(SWING), B(SWING + 150), B(SMASH + 300), B(DEFLATE));
    const hiss = bell(q, B(DEFLATE), B(DEFLATE + 100), B(SHRINK - 60), B(SHRINK));
    const tiny = bell(q, B(SHRINK), B(SHRINK + 60), B(UNSHRINK), B(UNSHRINK + 80));
    const after = bell(q, B(UNSHRINK + 80), B(UNSHRINK + 200), B(7_700), B(7_950));
    blend(p, fierce, resolve * k);
    p.gazeY = lerp(p.gazeY, 0.4, resolve * k);
    blend(p, squeeze, bite * k);
    p.x += 0.8 * Math.sin(e / 16) * bite * k;
    // Blowing: cheeks puffed out with each breath, eyes screwed shut.
    blend(p, squeeze, blowing * k);
    p.stretch -= (0.04 + 0.14 * puff) * blowing * k;
    p.pear -= 0.1 * puff * blowing * k;
    // Holding the huge fist up: leaning back under it, braced, trembling.
    blend(p, fierce, Math.max(heavy, swing) * k);
    p.rot -= 8 * heavy * k;
    p.x += 4 * heavy * k;
    p.y += 3 * heavy * k;
    p.stretch -= 0.06 * heavy * k;
    p.gazeX = lerp(p.gazeX, 0.9, heavy * k);
    p.x += 0.5 * Math.sin(e / 23) * heavy * k;
    // The swing drags it round with it.
    p.rot += 16 * swing * smoothstep(B(SWING), B(SMASH), q) * k;
    p.x += 6 * swing * smoothstep(B(SWING), B(SMASH), q) * k;
    p.gazeX = lerp(p.gazeX, 1, swing * k);
    blend(p, wide, bell(q, B(SMASH), B(SMASH + 30), B(SMASH + 300), B(DEFLATE)) * k);
    // The air going out of it: it sags.
    blend(p, sad, 0.6 * hiss * k);
    p.stretch -= 0.08 * hiss * k;
    // Tiny: round-eyed, hopping about.
    blend(p, round, tiny * k);
    const hop = Math.abs(Math.sin((e - SHRINK) / 150));
    p.y -= 6 * hop * bell(q, B(SHRINK + 250), B(SHRINK + 300), B(6_900), B(7_000)) * k;
    p.x += 4 * Math.sin((e - SHRINK) / 300) * tiny * k;
    blend(p, happy, after * k);
    p.blush = lerp(p.blush, 0.8, Math.max(tiny, after) * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const tiny = bell(q, B(SHRINK), B(SHRINK + 60), B(UNSHRINK), B(UNSHRINK + 80));
    kit.grow(lerp(1, 0.4, tiny));
    const size = fistSize(e);

    // The shots: wide on the pillar far off; close on the bite; pulling back as the fist swells;
    // wide and low under the giant fist; across to the pillar for the swing; in on the tiny thing.
    // Every change of framing is a glide: the pull back rides on the fist's own swelling, the
    // pull wider for the hoist reveals the pillar, and the push in on the tiny thing is slow.
    if (e < PULL) {
      const grown = (size - 0.3) / (FULL - 0.3);
      kit.camera(lerp(1.15, 0.45, grown), lerp(-4, -56, grown));
    } else if (e < SWING) {
      const wide = smoothstep(PULL, RAISED + 200, e);
      kit.camera(lerp(0.45, 0.33, wide), lerp(-56, 30, wide));
    } else if (e < DEFLATE - 100) {
      const across = smoothstep(SWING, SMASH, e);
      kit.camera(lerp(0.33, 0.38, across), lerp(30, 56, across));
    } else if (e < UNSHRINK - 150) {
      const close = smoothstep(DEFLATE - 100, SHRINK + 500, e);
      kit.camera(Math.exp(lerp(Math.log(0.38), Math.log(1.4), close)), lerp(56, 0, close));
    } else kit.camera(lerp(1.4, 1, smoothstep(UNSHRINK - 150, UNSHRINK + 350, e)), 0);
    kit.shake(1.2 * bell(e, RAISED, RAISED + 200, SWING - 50, SWING));

    // The thumb up to its mouth, and bitten.
    if (e > 100 && e < BITE + 260) {
      const raise = smoothstep(150, 700, e);
      const shiver = e > BITE ? 0.6 * Math.sin(e / 18) : 0;
      kit.front('p13Thumb', lerp(-26, MOUTH_X - 1.2, raise) + shiver, lerp(16, MOUTH_Y + 14, raise), 0, 1);
      if (e > BITE) kit.front('biteMark', MOUTH_X + 2 + shiver, MOUTH_Y - 1, 0, 0.9);
    }
    if (kit.once('bite', B(BITE))) kit.shout('ガブッ', -40, -30, -10, 'paper', 1.1, 700);

    // The fist, swelling with each breath, hoisted, swung, let down.
    if (e > BITE + 260 && e < SHRINK) {
      const f = bigFist(e, size);
      const wobble = 0.03 * Math.sin(e / 70) * bell(e, BITE, BITE + 200, SWING, SWING + 100);
      if (e < PULL) kit.front('p13BigThumb', f.x, f.y, f.rot, size * (1 + wobble));
      else {
        // The arm, as thick as the fist demands, from its shoulder to the fist.
        tube(kit, 'p13BigTube', -8, 2, f.x, f.y, lerp(0.4, 2, (size - 0.3) / (FULL - 0.3)), false);
        kit.front('p13BigFist', f.x, f.y, f.rot, size * (1 + wobble));
      }
    }
    for (let i = 0; i < BREATHS.length; i++) {
      const at = BREATHS[i] ?? 0;
      if (kit.once(`breath${i}`, B(at))) kit.shout(i === 2 ? 'プゥゥゥッ!' : 'プゥゥッ', 26, -30 - 8 * i, 8, 'paper', 0.9 + 0.12 * i, 600);
      if (kit.once(`swell${i}`, B(at + 260))) {
        const f = bigFist(e, size);
        kit.shout('ボンッ', f.x - 20, f.y - 30 - 20 * i, -10, 'paper', 1.1 + 0.3 * i, 600);
      }
    }
    if (kit.once('pull', B(PULL))) kit.letter('スポッ', 30, -20, 8);

    // The pillar: standing tall far off; burst apart by the blow.
    const px = PILLAR_X - body.x;
    const py = 26 - body.y;
    const rubble = 1 - smoothstep(6_000, 6_600, e);
    if (e < SMASH_GO) kit.back('p13Pillar', px + 2 * bell(e, SMASH, SMASH + 10, SMASH_GO - 10, SMASH_GO), py, 0, 1.2);
    else if (rubble > 0.01) {
      kit.back('p13Stump', px, py, 0, 1.2, rubble);
      const f = tossAt((e - SMASH_GO) / 1_000, TOP_FLIGHT, TOP_FLY);
      if (f.x < PILLAR_X + 260) kit.back('p13PillarTop', f.x - body.x, f.y - body.y, f.rot, 1.2, rubble);
    }
    // The blow: a white frame, a dead stop, the starburst, the ground shaking.
    const white = bell(e, SMASH - 5, SMASH, SMASH + 50, SMASH + 70);
    if (white > 0.01) kit.front('veilWhite', px - 30, -40 - body.y, 0, 3, 0.95 * white);
    kit.flash(bell(e, SMASH - 5, SMASH, SMASH + 40, SMASH + 80));
    const bam = bell(e, SMASH, SMASH + 20, SMASH_GO + 60, SMASH_GO + 300);
    if (bam > 0.01) kit.front('p13Bam', px - 18, -46 - body.y, (e - SMASH) / 10, lerp(1, 2.4, smoothstep(SMASH, SMASH + 80, e)), bam);
    if (kit.once('smash', B(SMASH))) {
      kit.jolt(10);
      kit.shout('ドゴォォン!!', px - 70, -150, 6, 'fxOrange', 2.4, 1_300);
    }
    if (kit.once('burst', B(SMASH_GO))) {
      kit.spawn({ kind: 'shockRing', life: 420, x: px - 10, y: -46 - body.y, scale0: 0.6, scale1: 2.6 });
      for (let i = 0; i < 9; i++) {
        kit.spawn({
          kind: i % 3 === 0 ? 'boulder' : 'pebble',
          life: 3_000,
          x: px - 10 + 20 * kit.random(),
          y: -40 - 50 * kit.random() - body.y,
          vx: 60 + 220 * kit.random(),
          vy: -140 - 200 * kit.random(),
          gravity: 600,
          floor: 26 - body.y,
          bounce: 0.35,
          spin: 300 * kit.flip(),
          scale0: i % 3 === 0 ? 0.3 + 0.15 * kit.random() : 2 + 1.4 * kit.random(),
          scale1: i % 3 === 0 ? 0.3 : 2,
        });
      }
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'smokePuff', life: 1_400, x: px - 20 + 10 * i, y: py - 10 - 30 * kit.random(), vx: -30 + 20 * i, vy: -30, drag: 1.5, scale0: 1.4, scale1: 3 });
      }
    }

    // The air rushing out: a long hiss and steam off the shrinking fist.
    if (kit.once('hiss', B(DEFLATE))) kit.shout('プシュウウウ…', -30, -70, -4, 'fxWhite', 1.3, 1_300);
    if (e > DEFLATE && e < SHRINK && kit.every(70)) {
      const f = bigFist(e, size);
      kit.spawn({ kind: 'p13Steam', life: 800, x: f.x + 30 * size * kit.flip(), y: f.y - 26 * size, vx: 40 * kit.flip(), vy: -60, scale0: 1, scale1: 2.4 });
    }
    // Pop: tiny. Squeaks as it hops. Pop: back again.
    if (kit.once('shrink', B(SHRINK))) {
      kit.shout('ポンッ', 18, -14, 10, 'paper', 0.8, 700);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        kit.spawn({ kind: 'p13Steam', life: 700, x: 12 * Math.cos(a), y: 16 + 10 * Math.sin(a), vx: 40 * Math.cos(a), vy: 30 * Math.sin(a) - 10, scale0: 0.5, scale1: 1.2 });
      }
    }
    if (kit.once('squeak1', B(5_900))) kit.shout('ぴぃっ!', -20, 0, -10, 'fxPink', 0.6, 600);
    if (kit.once('squeak2', B(6_350))) kit.shout('ぴぴっ!', 20, -2, 10, 'fxPink', 0.6, 600);
    if (kit.once('squeak3', B(6_800))) kit.shout('ぴぃ〜', -18, -4, -8, 'fxPink', 0.6, 700);
    if (kit.once('unshrink', B(UNSHRINK))) {
      kit.shout('ポンッ', -30, -42, -10, 'paper', 1, 700);
      kit.spawn({ kind: 'p13Steam', life: 600, x: -16, y: 4, vx: -30, vy: -20, scale0: 0.8, scale1: 1.6 });
      kit.spawn({ kind: 'p13Steam', life: 600, x: 16, y: 4, vx: 30, vy: -20, scale0: 0.8, scale1: 1.6 });
    }

    // The other hand stays at its side while there is a giant fist to balance.
    if (e > 200 && e < SHRINK) kit.hand(24, 13);

    const blowing = bell(q, B(1_100), B(1_200), B(PULL - 100), B(PULL));
    const mouth: [number, number] | null =
      blowing > 0.3 ? [0.05, 0] :
      e > SWING && e < SMASH + 400 ? [0.85, 0.2] :
      e > DEFLATE && e < SHRINK ? [0.3, 0] :
      tiny > 0.5 ? [0.35 * Math.abs(Math.sin(e / 150)), 0.3] :
      e > UNSHRINK + 100 && e < 7_800 ? [0.2, 1] : null;
    return { mouth, head: null };
  },
};

// ── the cartoon form ─────────────────────────────────────────────────────────

const TOON_MS = 8_000;
const C = (ms: number): number => ms / TOON_MS;
/** The drumbeat: a festive heartbeat, twice through its rhythm. */
const DRUMS = [300, 600, 740, 880, 1_250, 1_550, 1_690, 1_830] as const;
const TRANSFORM = 2_050;
const POP_EYES = 3_300;
const UNPOP = 4_200;
const STRIKE = 4_650;
const SPIN_FROM = 5_650;
const TOSS = 6_250;
/** Where the thrown bolt comes down, far off to the right. */
const BOLT_LAND = 120;

/** How hard the drum is beating right now: a jolt on each beat that dies away. */
function drum(e: number): number {
  let beat = 0;
  for (let i = 0; i < DRUMS.length; i++) {
    const t = e - (DRUMS[i] ?? 0);
    if (t >= 0 && t < 260) beat = Math.max(beat, Math.exp(-t / 80));
  }
  return beat;
}
/** How far the eyes have sprung out on their stalks (0..about 1.2). */
function stalk(e: number): number {
  if (e < POP_EYES || e > UNPOP + 200) return 0;
  const t = (e - POP_EYES) / 1_000;
  const out = 1 - Math.exp(-5 * t) * Math.cos(20 * t);
  return out * (1 - smoothstep(UNPOP, UNPOP + 200, e));
}
/** The held bolt's angle in degrees: waved like a stick, then twirled overhead. */
function boltAngle(e: number): number {
  if (e < SPIN_FROM) return -90 + 65 * Math.sin((e - STRIKE - 150) / 170) * smoothstep(STRIKE + 100, STRIKE + 400, e);
  return -90 + (e - SPIN_FROM) * 1.1;
}

/**
 * The cartoon form. Knocked flat and still, it hears a drum: its own
 * heartbeat, a festive rhythm, beating out twice. It opens its eyes grinning;
 * with a flash it turns white all over, white hair standing up like flame, a
 * cloud wound round its shoulders, its eyes red with a white ring. It laughs a
 * great rolling laugh; its eyes boing out of its head on springs and back.
 * A bolt of lightning cracks down; it grabs it like a stick, waves it about,
 * twirls it overhead and tosses it away, and the white drains out of it.
 */
const cartoonTransformation: SuperpowerDef = {
  title: 'Cartoon Transformation',
  ms: TOON_MS,
  pose(p, { q, e, k }) {
    const out = bell(q, 0, C(150), C(1_150), C(1_400));
    const rising = bell(q, C(1_250), C(1_500), C(TRANSFORM), C(TRANSFORM + 100));
    const grin = bell(q, C(TRANSFORM), C(TRANSFORM + 80), C(2_600), C(2_700));
    const laugh = bell(q, C(2_600), C(2_700), C(POP_EYES), C(POP_EYES + 60)) + bell(q, C(STRIKE + 300), C(STRIKE + 450), C(SPIN_FROM - 100), C(SPIN_FROM));
    const popped = bell(q, C(POP_EYES - 20), C(POP_EYES), C(UNPOP + 150), C(UNPOP + 250));
    const wave = bell(q, C(STRIKE - 300), C(STRIKE), C(TOSS + 200), C(TOSS + 400));
    const after = bell(q, C(6_900), C(7_200), C(7_650), C(7_950));
    const beat = drum(e);
    // Out cold, slumped; each beat of the drum jolts it.
    blend(p, asleep, out * k);
    p.y += 5 * out * k;
    p.stretch -= 0.12 * out * k;
    p.rot += 6 * out * k;
    p.stretch += 0.08 * beat * k;
    p.y -= 2 * beat * k;
    // Coming round: eyes open in a slow grin.
    blend(p, halfLid, rising * k);
    p.y -= 2 * rising * k;
    // Changed: a huge grin, eyes wide.
    blend(p, wide, grin * k);
    p.stretch += 0.06 * grin * k;
    // Laughing: eyes shut in delight, rocking and bouncing.
    blend(p, happy, Math.min(1, laugh) * k);
    p.rot += 10 * Math.sin(e / 140) * Math.min(1, laugh) * k;
    p.y -= 3 * Math.abs(Math.sin(e / 90)) * Math.min(1, laugh) * k;
    // Eyes popped out: the sockets left empty for a moment.
    p.open = lerp(p.open, 0, popped * k);
    p.dash = lerp(p.dash, 0, popped * k);
    p.w = lerp(p.w, 0.15, popped * k);
    p.stretch += 0.12 * popped * k;
    // Waving the bolt about: leaning into each swing.
    p.rot += 7 * Math.sin((boltAngle(e) + 90) / DEG) * wave * k;
    blend(p, wide, 0.5 * wave * (1 - Math.min(1, laugh)) * k);
    p.gazeY = lerp(p.gazeY, -0.6, wave * k);
    blend(p, happy, after * k);
    p.blush = lerp(p.blush, 0.6, after * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const white = smoothstep(C(TRANSFORM - 150), C(TRANSFORM + 60), q) * (1 - smoothstep(C(6_700), C(7_400), q));
    const glimmer = 0.25 * smoothstep(C(1_250), C(1_900), q);
    const beat = drum(e);
    const laugh = bell(q, C(2_600), C(2_700), C(POP_EYES), C(POP_EYES + 60)) + bell(q, C(STRIKE + 300), C(STRIKE + 450), C(SPIN_FROM - 100), C(SPIN_FROM));
    const popped = bell(q, C(POP_EYES - 20), C(POP_EYES), C(UNPOP + 150), C(UNPOP + 250));

    // The shots: close on it lying still while the drum beats; back as it bursts white; in on the
    // laugh and the eyes; wide and high for the bolt out of the sky; wide across for the throw.
    // Close while it lies still; a hard cut to a medium shot in the white flash of the change,
    // held through the laugh and the eyes; a slow pull back for the bolt, held, panning with the
    // throw; and a slow push home.
    if (e < TRANSFORM) kit.camera(1.3 + 0.15 * smoothstep(0, TRANSFORM, e), 0);
    else if (e < 6_800) {
      const back = smoothstep(STRIKE - 750, STRIKE - 200, e);
      const across = smoothstep(TOSS - 300, TOSS + 300, e);
      kit.camera(lerp(0.8, 0.5, back), lerp(lerp(0, 14, back), 56, across));
    } else {
      const home = smoothstep(6_800, 7_600, e);
      kit.camera(Math.exp(lerp(Math.log(0.5), Math.log(0.95), home)), lerp(56, 0, home));
    }
    if (kit.once('cutChange', C(TRANSFORM))) kit.cut();
    if (kit.every(1) && beat > 0.97 && e < TRANSFORM) kit.jolt(1.2);

    // The drum: rings of sound and the rhythm in letters.
    if (beat > 0.95 && q < C(TRANSFORM) && kit.every(120)) kit.spawn({ kind: 'shockRing', life: 380, y: 6, scale0: 0.5, scale1: 1.3 });
    if (kit.once('drum1', C(300))) kit.shout('ドン ドットット', -22, -32, -8, 'paper', 0.8, 1_000);
    if (kit.once('drum2', C(1_250))) kit.shout('ドン ドットット', -18, -36, -6, 'fxWhite', 0.85, 1_000);
    // Each beat, a pulse of white light from inside it.
    if (beat > 0.05 && e < TRANSFORM) kit.back('p13HaloWhite', 0, 2, 0, 0.55 + 0.25 * beat, 0.6 * beat * smoothstep(0, 1_300, e));

    // The change: white all over, flaming white hair, a cloud round its shoulders, red ringed eyes.
    kit.tint('fxWhite', Math.max(glimmer * (0.5 + 0.5 * beat), 0.8 * white));
    kit.flash(bell(e, TRANSFORM - 20, TRANSFORM, TRANSFORM + 40, TRANSFORM + 90));
    if (white > 0.01) {
      const flick = Math.floor(e / 140) % 2 === 0 ? 1 : -1;
      kit.back('p13WhiteHair', 0, 0, 0, lerp(0.6, 1, white) + 0.03 * Math.sin(e / 110), white, flick);
      const bob = 1.2 * Math.sin(e / 260);
      kit.back('p13CloudBack', 0, 4 + bob, 0, lerp(0.6, 0.86, white), white);
      kit.front('p13CloudFront', 0, 5 + bob, 0, lerp(0.6, 0.86, white), white);
      if (white > 0.5) kit.eyes('fxRed');
      if (white > 0.5 && popped < 0.05 && laugh < 0.3) {
        kit.front('p13EyeRing', body.eyes[0].x, body.eyes[0].y, 0, 1, white);
        kit.front('p13EyeRing', body.eyes[1].x, body.eyes[1].y, 0, 1, white);
      }
    }
    // The light pouring off it as it changes.
    const burst = bell(e, TRANSFORM - 40, TRANSFORM, TRANSFORM + 300, TRANSFORM + 1_100);
    if (burst > 0.01) kit.back('p13HaloWhite', 0, -4, 0, lerp(0.6, 1.5, smoothstep(TRANSFORM - 40, TRANSFORM + 600, e)), burst);
    if (kit.once('change', C(TRANSFORM))) {
      kit.jolt(5);
      kit.spawn({ kind: 'p13SoftRing', life: 520, scale0: 0.5, scale1: 2.6 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        kit.spawn({ kind: 'steamPuff', life: 900, x: 22 * Math.cos(a), y: 22 * Math.sin(a), vx: 50 * Math.cos(a), vy: 40 * Math.sin(a) - 10, scale0: 0.8, scale1: 2 });
      }
    }
    // The laugh.
    if (kit.once('laugh1', C(2_650))) kit.shout('ハハハハッ!', -56, -50, -10, 'fxWhite', 1.4, 1_100);
    if (laugh > 0.3) {
      kit.hand(-21, 16 + 1.5 * Math.sin(e / 90));
      if (q < C(STRIKE)) kit.hand(21, 16 + 1.5 * Math.sin(e / 90));
    }

    // The eyes boing out on springs and back.
    const reach = stalk(e);
    if (reach > 0.02) {
      for (let i = 0; i < 2; i++) {
        const eye = body.eyes[i === 0 ? 0 : 1];
        const side = i === 0 ? -1 : 1;
        const tipX = eye.x + side * (6 + 4 * Math.sin(e / 70 + i)) * reach;
        const tipY = eye.y - 34 * reach;
        const len = Math.hypot(tipX - eye.x, tipY - eye.y);
        if (len > 1) kit.front('p13Spring', eye.x, eye.y, Math.atan2(tipY - eye.y, tipX - eye.x) * DEG, 1, 1, len / 10);
        kit.front('p13Eyeball', tipX, tipY, 6 * Math.sin(e / 60 + i), 1.1);
      }
    }
    if (kit.once('boing', C(POP_EYES))) kit.shout('ビヨヨーン', 26, -64, 8, 'paper', 1.25, 1_000);
    if (kit.once('back', C(UNPOP + 150))) kit.letter('ポン', -36, -30, -8);

    // The lightning: down out of the sky into its raised hand, grabbed, waved about, twirled, tossed.
    const up = smoothstep(C(STRIKE - 300), C(STRIKE - 100), q) * (1 - smoothstep(C(TOSS), C(TOSS + 200), q));
    const hx = 24 + 3 * Math.sin(e / 130) * smoothstep(C(STRIKE), C(STRIKE + 200), q);
    const hy = lerp(14, -26, up);
    if (up > 0.01) kit.hand(hx, hy);
    const crack = bell(e, STRIKE - 10, STRIKE, STRIKE + 100, STRIKE + 160);
    if (crack > 0.01) kit.front('p13SkyBolt', hx, hy - 2, 0, 1, crack * (Math.floor(e / 40) % 3 === 2 ? 0.55 : 1), Math.floor(e / 60) % 2 === 0 ? 1 : -1);
    kit.flash(0.6 * bell(e, STRIKE - 10, STRIKE, STRIKE + 30, STRIKE + 70));
    if (kit.once('strike', C(STRIKE))) {
      kit.jolt(4);
      kit.shout('ピシャアッ!!', 40, -110, 8, 'fxGold', 1.8, 900);
      kit.spawn({ kind: 'spark', life: 300, x: hx, y: hy, scale0: 1.6, scale1: 0.4, spin: 300 });
    }
    if (kit.once('grab', C(STRIKE + 120))) kit.shout('ガシッ', -54, -40, -8, 'paper', 1.15, 700);
    const held = e > STRIKE + 60 && e < TOSS;
    if (held) {
      const a = boltAngle(e) / DEG;
      const kind = Math.floor(e / 90) % 2 === 0 ? 'p13BoltA' : 'p13BoltB';
      kit.front(kind, hx + 44 * Math.cos(a), hy + 44 * Math.sin(a), a * DEG, 1.35);
      if (kit.every(110)) kit.spawn({ kind: 'spark', life: 220, x: hx + 80 * Math.cos(a), y: hy + 80 * Math.sin(a), scale0: 1, scale1: 0.3, spin: 300 });
    }
    if (kit.once('laugh2', C(STRIKE + 400))) kit.shout('ハハハッ!', -50, -58, -10, 'fxWhite', 1.2, 900);
    if (kit.once('whirl', C(SPIN_FROM + 50))) kit.shout('ブンブン', -60, -30, -8, 'paper', 1.1, 800);
    // Thrown: up in a long arc, spinning, down onto the ground far off, where it bursts.
    const flight = Math.min(1, Math.max(0, (e - TOSS) / 520));
    if (flight > 0 && flight < 1) {
      const at = arcAt(flight, hx + 30, hy - 20, BOLT_LAND - body.x, 6 - body.y, 70);
      kit.front(Math.floor(e / 90) % 2 === 0 ? 'p13BoltA' : 'p13BoltB', at.x, at.y, -60 + 720 * flight, 1.2);
    }
    if (kit.once('toss', C(TOSS))) kit.letter('ポイッ', 40, -50, 8);
    const boom = bell(e, TOSS + 520, TOSS + 540, TOSS + 640, TOSS + 900);
    if (boom > 0.01) kit.front('p13Bam', BOLT_LAND - body.x, 10 - body.y, 0, lerp(0.7, 1.3, smoothstep(TOSS + 520, TOSS + 700, e)), boom);
    if (kit.once('boom', C(TOSS + 520))) {
      kit.jolt(6);
      kit.shout('ドォン!!', BOLT_LAND - 30 - body.x, -60, 6, 'fxGold', 1.6, 1_000);
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'pebble', life: 1_050, x: BOLT_LAND - body.x, y: 20 - body.y, vx: -120 + 240 * kit.random(), vy: -140 - 120 * kit.random(), gravity: 520, floor: 26 - body.y, bounce: 0.4, spin: 300, scale0: 1.4, scale1: 1.2 });
      }
      kit.spawn({ kind: 'shockRing', life: 420, x: BOLT_LAND - body.x, y: 10 - body.y, scale0: 0.4, scale1: 2 });
    }
    // The white drains away: the cloud breaks up in puffs.
    if (kit.once('fade', C(6_850))) {
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'steamPuff', life: 900, x: side * (24 + 6 * i), y: 6 + 4 * i - 10, vx: side * 24, vy: -24, scale0: 1, scale1: 1.8 });
      }
    }

    const mouth: [number, number] | null =
      q < C(1_250) ? null : q < C(TRANSFORM) ? [0.1, 1] : popped > 0.3 ? [0.95, 0.3] : laugh > 0.3 ? [0.6 + 0.3 * Math.abs(Math.sin(e / 80)), 1] : white > 0.3 ? [0.4, 1] : q > C(7_000) && q < C(7_800) ? [0.2, 1] : null;
    return { mouth, head: null };
  },
};

// ── the three blades ─────────────────────────────────────────────────────────

const SWORD_MS = 8_000;
const W = (ms: number): number => ms / SWORD_MS;
/** The boulder, far off, and its size. */
const ROCK_X = 110;
const ROCK_S = 1.6;
const SWORD_FROM = 0;
const SWORD_TO = 215;
const SWORD_LOST = 250;
const CUT = 3_400;
const CUT_MS = 120;
const SLIDE = W(4_250);

/** Where it stands, in world units: steps to its mark, cuts across, wanders the wrong way, comes back. */
function swordX(e: number): number {
  if (e < CUT) return SWORD_FROM;
  if (e < 5_400) return lerp(SWORD_FROM, SWORD_TO, Math.min(1, (e - CUT) / CUT_MS));
  if (e < 6_300) return lerp(SWORD_TO, SWORD_LOST, smoothstep(5_400, 6_000, e));
  return lerp(SWORD_LOST, 0, smoothstep(6_300, 7_500, e));
}

/** One blade, its grip in a hand. */
function blade(kit: SuperKit, x: number, y: number, rot: number, scale: number): void {
  if (scale < 0.02) return;
  kit.front('p13Katana', x, y, rot, scale);
  kit.hand(x, y);
}

/**
 * The three blades. It steps to its mark before a boulder, and ties a dark
 * bandana over its head, tugging the knot tight. A blade goes between its
 * teeth, one into each hand. It crouches with its arms crossed, both blades
 * across its front and the third level in its mouth; a held breath. Then it is
 * past: three parallel lines of light through the boulder and it stands on the
 * far side, blades out, eyes shut. The boulder slides apart in four slices.
 * It puts the blades away, sets off proudly the wrong way, stops, looks round
 * and sheepishly comes back.
 */
const threeBladeSlash: SuperpowerDef = {
  title: 'Three-Blade Slash',
  ms: SWORD_MS,
  pose(p, { q, e, k }) {
    const tie = bell(q, W(400), W(550), W(1_300), W(1_450));
    const ready = bell(q, W(1_400), W(1_600), W(CUT - 30), W(CUT));
    const crouch = bell(q, W(2_300), W(2_600), W(CUT - 20), W(CUT));
    const past = bell(q, W(CUT + CUT_MS), W(CUT + CUT_MS + 60), W(4_800), W(5_100));
    const lost = bell(q, W(5_400), W(5_600), W(6_400), W(6_600));
    const sheepish = bell(q, W(6_400), W(6_600), W(7_600), W(7_900));
    p.x = lerp(p.x, swordX(e), k);
    // Stepping to its mark, and walking off: little hops.
    const walking = bell(e, 5_400, 5_450, 5_950, 6_000) + bell(e, 6_300, 6_360, 7_450, 7_500);
    p.y -= 3.5 * Math.abs(Math.sin(e / 75)) * walking * k;
    // Tying the bandana: eyes shut, calm.
    blend(p, asleep, tie * k);
    p.arc = lerp(p.arc, 0, tie * k);
    // Ready, then the crouch: low, leaning toward the boulder, fierce.
    blend(p, fierce, ready * k);
    p.gazeX = lerp(p.gazeX, 0.8, ready * k);
    p.y += 7 * crouch * k;
    p.stretch -= 0.08 * crouch * k;
    p.rot += 9 * crouch * k;
    p.x += 0.35 * Math.sin(e / 24) * bell(q, W(3_000), W(3_150), W(CUT - 20), W(CUT)) * k;
    // Past it: blades out, upright, eyes shut, cool.
    blend(p, asleep, past * k);
    p.arc = lerp(p.arc, 0.2, past * k);
    p.rot -= 4 * past * k;
    p.stretch += 0.04 * past * k;
    // The wrong way: looking round, puzzled, then back with a sheepish smile.
    blend(p, round, lost * k);
    p.gazeX = lerp(p.gazeX, Math.sin((e - 5_900) / 220), lost * smoothstep(5_900, 6_000, e) * k);
    blend(p, happy, sheepish * k);
    p.blush = lerp(p.blush, 0.6, sheepish * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const gone = bell(e, CUT - 10, CUT + 10, CUT + CUT_MS, CUT + CUT_MS + 30);
    const rockIn = smoothstep(W(100), W(500), q) * (1 - smoothstep(W(5_950), W(6_250), q));
    const rx = ROCK_X - body.x;
    const ry = 26 - body.y;
    // Unseen until the body has really arrived on the far side, so it never slides through the boulder.
    const arrived = e > CUT && e < 5_400 ? smoothstep(SWORD_TO - 30, SWORD_TO - 6, body.x) : 1;
    kit.fade(Math.min(1 - gone, arrived));

    // The shots: wide on the boulder far off; a slow push in for the bandana and the blades; a
    // slow, tilted push in on the stance and the held breath; a hard cut, in a white frame, to
    // wide as it is suddenly past; easing in on it, cool, while the boulder falls apart behind
    // it; following it as it wanders off and comes back the right way.
    if (e < 1_500) {
      const push = smoothstep(400, 1_300, e);
      kit.camera(Math.exp(lerp(Math.log(0.6), Math.log(1.25), push)), lerp(56, 0, push));
    } else if (e < 2_300) kit.camera(1, 0);
    else if (e < CUT) kit.camera(lerp(1, 1.4, smoothstep(2_300, CUT - 100, e)), 0, 0, 6 * smoothstep(2_300, 2_800, e));
    else if (e < 4_700) kit.camera(0.45, 172);
    else if (e < 6_300) {
      const ease = smoothstep(4_700, 5_400, e);
      kit.camera(lerp(0.45, 0.72, ease), lerp(172, swordX(e) - 10, ease));
    } else {
      const home = smoothstep(7_250, 7_850, e);
      kit.camera(lerp(0.72, 1, home), lerp(swordX(e) - 10, 0, home));
    }
    if (kit.once('cutPast', W(CUT))) kit.cut();
    const blink = bell(e, CUT - 10, CUT, CUT + 40, CUT + 90);
    if (blink > 0.01) kit.front('veilWhite', rx - 20, -20 - body.y, 0, 2.6, 0.9 * blink);

    // The boulder: whole, then cut, sliding apart in four; it fades while the camera is on the
    // far side, so the fading slices are never seen going muddy.
    if (rockIn > 0.01) {
      const rs = ROCK_S * (0.55 + 0.45 * rockIn);
      if (q < W(CUT + 60)) kit.back('p13Rock', rx, ry, 0, rs, rockIn);
      else {
        const s = smoothstep(SLIDE, SLIDE + W(450), q);
        const drop = smoothstep(SLIDE + W(300), SLIDE + W(600), q);
        // Each slice slides down its cut; the top two tip off and crash to the ground.
        const k = rs / ROCK_S;
        kit.back('p13RockA', rx, ry, 0, rs, rockIn);
        kit.back('p13RockB', rx - 6 * s * k, ry + 2 * s * k, 0, rs, rockIn);
        kit.back('p13RockC', rx - (14 * s + 6 * drop) * k, ry + (4.5 * s + 8 * drop) * k, -8 * drop, rs, rockIn);
        kit.back('p13RockD', rx - (24 * s + 12 * drop) * k, ry + (7.5 * s + 5 * drop * drop) * k, -32 * drop, rs, rockIn);
      }
      const lines = bell(e, CUT + 50, CUT + 70, CUT + 700, CUT + 1_000);
      if (lines > 0.01) kit.back('p13Slashes', rx, ry, 0, ROCK_S, lines);
    }

    // The bandana: tied on, the knot tugged tight.
    const tying = bell(q, W(400), W(550), W(1_300), W(1_450));
    if (tying > 0.01) {
      const tug = bell(e, 1_000, 1_040, 1_120, 1_200);
      kit.hand(-23 - 3 * tug, -15 + 1.2 * Math.sin(e / 50));
      kit.hand(23 + 4 * tug, -15 - 1.2 * Math.sin(e / 50));
    }
    if (kit.once('tie', W(1_000))) kit.shout('キュッ', 40, -36, 10, 'paper', 1.1, 700);
    const head = q > W(600) && q < W(5_100) ? 'p13Bandana' : null;

    // The blades: one in its teeth, one in each hand.
    const away = 1 - smoothstep(W(4_850), W(5_150), q);
    if (gone < 0.5) {
      const bit = smoothstep(W(1_450), W(1_550), q) * away;
      if (bit > 0.01) {
        const m = onBody(kit, 0, 11.6);
        kit.front('p13Katana', m.x, m.y, kit.body.rot, 0.92 * bit);
      }
      const drawn = smoothstep(W(1_750), W(1_950), q) * away;
      if (q < W(CUT)) {
        // At its sides, then crossed in front for the stance.
        const cross = smoothstep(W(2_300), W(2_600), q);
        // Wrists crossed low in front, each blade fanned out past the opposite side.
        blade(kit, lerp(-25, 9, cross), lerp(12, 22, cross), lerp(125, -30, cross), 0.95 * drawn);
        blade(kit, lerp(25, -9, cross), lerp(12, 22, cross), lerp(55, 210, cross), 0.95 * drawn);
      } else {
        // The follow-through: arms flung wide, blades trailing back and down.
        blade(kit, -26, 8, 165, 0.92 * drawn);
        blade(kit, 26, 10, 15, 0.92 * drawn);
      }
    }
    if (kit.once('bite', W(1_500))) kit.shout('ガキッ', -44, -30, -8, 'paper', 1.1, 600);
    if (kit.once('draw', W(1_800))) kit.letter('シャキン', 34, -40, 8);
    // The held breath before the cut.
    const breath = bell(q, W(2_700), W(2_900), W(CUT - 30), W(CUT));
    if (breath > 0.01) kit.back(Math.floor(e / 80) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.05, 0.55 * breath);
    if (kit.once('breath', W(2_750))) kit.shout('スゥ…', -52, -44, -8, 'paper', 1, 1_000);
    if (kit.once('glint', W(3_150))) {
      kit.spawn({ kind: 'glint', life: 300, x: -9, y: -8, scale0: 0.4, scale1: 1.3 });
      kit.spawn({ kind: 'glint', life: 300, x: 12, y: -8, scale0: 0.4, scale1: 1.3 });
    }

    // The cut: gone in a blink, a streak where it ran, three lines of light.
    kit.flash(bell(e, CUT + 40, CUT + 60, CUT + 90, CUT + 130));
    const streak = bell(e, CUT, CUT + 20, CUT + 200, CUT + 420);
    if (streak > 0.01) {
      for (let i = 0; i < 3; i++) {
        kit.front('dashLine', (SWORD_FROM + SWORD_TO) / 2 - body.x, -6 + 10 * i - body.y, 0, 1, streak * (1 - 0.2 * i), (SWORD_TO - SWORD_FROM) / 24);
      }
    }
    if (kit.once('cut', W(CUT + 60))) {
      kit.shout('ズバババッ!', ROCK_X - 30 - body.x, -58, -6, 'fxCyan', 1.5, 1_100);
      kit.jolt(3);
      kit.spawn({ kind: 'shockRing', life: 380, x: ROCK_X - body.x, y: -20 - body.y, scale0: 0.3, scale1: 2 });
    }
    if (kit.once('fall', SLIDE + W(500))) {
      kit.jolt(5);
      kit.shout('ズズン', ROCK_X - 34 - body.x, -20, -8, 'paper', 1.2, 900);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: ROCK_X - 40 + 16 * i - body.x, y: 10 - body.y, vx: -80 + 40 * i, vy: -90 - 80 * kit.random(), gravity: 520, floor: 26 - body.y, bounce: 0.4, spin: 300, scale0: 1.4, scale1: 1.2 });
      }
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'dust', life: 700, x: ROCK_X - 30 + 14 * i - body.x, y: 24 - body.y, vx: -20 + 14 * i, vy: -8, scale0: 1.1, scale1: 2.2 });
      }
    }
    // Wandering off the wrong way, and the dawning of it.
    if (kit.once('lost', W(5_950)) && kit.emotes.manga) kit.spawn({ kind: 'question', life: 1_100, x: 16, y: -40, vy: -4, scale0: 0.9, scale1: 1.1 });
    if (kit.once('sweat', W(6_250))) kit.sweat();

    const mouth: [number, number] | null = q > W(5_150) && q < W(6_400) ? [0.2, 0] : q > W(6_600) && q < W(7_700) ? [0.12, 1] : q > W(1_450) && q < W(5_100) ? [0, 0] : null;
    return { mouth, head };
  },
};

// ── the pulse of will ───────────────────────────────────────────────────────

const WILL_MS = 7_600;
const V = (ms: number): number => ms / WILL_MS;
/** A crowd of small onlookers along the ground on both sides, in world units. The last stays standing. */
const ONLOOKERS = [-50, 50, -73, 73, -96, 96, -119, 119] as const;
const STANDING = ONLOOKERS.length - 1;
const SMALL = 0.42;
const STARE = 900;
const PULSE = 2_400;
/** How far the wave has rolled out: fast, then slowing. */
const WAVE_REACH = 170;
const WAVE_MS = 1_000;
const waveAt = (e: number): number => {
  const u = Math.min(1, Math.max(0, (e - PULSE) / WAVE_MS));
  return WAVE_REACH * (1 - (1 - u) * (1 - u));
};
/** When the wave reaches a distance: that is when an onlooker there goes down. */
const reachedAt = (d: number): number => PULSE + WAVE_MS * (1 - Math.sqrt(Math.max(0, 1 - d / WAVE_REACH)));

/**
 * The pulse of will. A crowd of small onlookers chatter along the ground on
 * both sides. It goes quiet and just looks: eyes shadowed and narrowing, the
 * air going heavy, red-black lightning crawling round it. One black frame;
 * then a wave of pressure rolls out across the ground, a dark band with a
 * crackling red-black edge, and the onlookers' eyes roll up white as it
 * reaches them, nearest first, and they topple like dominoes outward. The last
 * one stays standing, trembling from head to foot. The pressure lifts; it
 * blinks, looks round at what it has done, and sweats.
 */
const dreadPressureWave: SuperpowerDef = {
  title: 'Dread Pressure Wave',
  costume: { body: 'pirateCoat' },
  ms: WILL_MS,
  pose(p, { q, e, k }) {
    const stare = bell(q, V(STARE), V(1_800), V(5_000), V(5_400));
    const flare = bell(q, V(PULSE - 20), V(PULSE), V(PULSE + 400), V(PULSE + 900));
    const after = bell(q, V(5_300), V(5_500), V(7_000), V(7_400));
    // Chatting along with them at first, glancing about.
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 300), (1 - smoothstep(STARE - 200, STARE, e)) * k);
    blend(p, fierce, stare * k);
    blend(p, halfLid, 0.7 * stare * k);
    p.lid = lerp(p.lid, 0.45, stare * (1 - flare) * k);
    p.gazeX = lerp(p.gazeX, 0, stare * k);
    p.gazeY = lerp(p.gazeY, 0.05, stare * k);
    p.stretch += 0.04 * stare * k;
    p.blush *= 1 - stare * k;
    // The flare: eyes snap open, a jolt upward.
    blend(p, wide, flare * k);
    p.lid = lerp(p.lid, 0.1, flare * k);
    p.y -= 2 * flare * k;
    // Afterwards: blinking, looking round at the fallen, sheepish.
    blend(p, round, after * k);
    p.gazeX = lerp(p.gazeX, Math.sin((e - 5_400) / 320), after * k);
    p.gazeY = lerp(p.gazeY, 0.4, after * k);
    p.blush = lerp(p.blush, 0.5, after * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const stare = bell(q, V(STARE), V(1_800), V(5_000), V(5_400));
    const leave = smoothstep(V(6_600), V(7_100), q);
    const black = bell(e, PULSE - 5, PULSE, PULSE + 60, PULSE + 75);

    // The shots: wide on the crowd; a slow push in on its eyes as the air goes heavy; one black
    // frame; wide as the wave rolls out over them; on the one left standing; back on it, sheepish.
    // The push in is slow and steady; the cut back to wide hides in the black frame.
    if (e < PULSE) {
      const push = smoothstep(700, 2_100, e);
      kit.camera(Math.exp(lerp(Math.log(0.6), Math.log(1.4), push)), 0, 0, -5 * smoothstep(STARE, PULSE, e));
    } else if (e < 4_000) kit.camera(0.44, 0);
    else if (e < 5_300) {
      const on = smoothstep(4_000, 4_750, e);
      kit.camera(Math.exp(lerp(Math.log(0.44), Math.log(0.85), on)), lerp(0, 92, on));
    } else if (e < 6_600) {
      const off = smoothstep(5_300, 5_900, e);
      kit.camera(lerp(0.85, 0.58, off), lerp(92, 20, off));
    } else {
      const home = smoothstep(6_600, 7_300, e);
      kit.camera(lerp(0.58, 1, home), lerp(20, 0, home));
    }
    if (kit.once('cutWide', V(PULSE))) kit.cut();
    kit.shake(0.7 * smoothstep(STARE + 400, PULSE, e) * (1 - smoothstep(PULSE, PULSE + 1, e)));

    // The air going heavy round it, the world darkening; darkest as the wave goes out.
    const dark = Math.max(0.55 * stare, bell(e, PULSE, PULSE + 60, PULSE + 700, PULSE + 1_800));
    if (dark > 0.01) {
      kit.back('veilDark', 0, -24, 0, 0.9, 0.5 * dark);
      kit.back('p13WillDome', 0, -6, 0, 1.2 + 0.04 * Math.sin(e / 60), dark);
    }
    // One black frame, and it a white shape in it.
    if (black > 0.01) kit.back('veilDark', 0, -30, 0, 3, black);
    kit.flash(black);
    kit.tint('fxBlack', 0.2 * stare);
    if (kit.once('rumble', V(1_300))) kit.shout('ゴゴゴゴ…', 18, -34, 8, 'fxRed', 0.9, 1_400);
    // Red-black lightning crawling round it, wilder once the wave is out.
    if (stare > 0.4 && e < 4_200 && kit.every(e > PULSE ? 70 : 220, 'sparks')) {
      // Round its rim, never across its face: out past the body, and not below its middle.
      const a = Math.PI * (0.95 + 1.1 * kit.random());
      const r = 38 + 8 * kit.random();
      kit.spawn({ kind: kit.flip() > 0 ? 'p13SparkA' : 'p13SparkB', life: 150, x: r * Math.cos(a), y: Math.min(10, r * Math.sin(a)), rot0: a * DEG + 90, scale0: 0.8, scale1: 1 });
    }

    // The wave: a thin, soft arc of pressure standing on the ground, rolling outward, crackling.
    const waveT = (e - PULSE) / WAVE_MS;
    if (waveT > 0 && waveT < 1.15) {
      const kind = Math.floor(e / 50) % 2 === 0 ? 'p13WillArcA' : 'p13WillArcB';
      const reach = Math.max(30, waveAt(e));
      kit.back(kind, -body.x, 26 - body.y, 0, reach / 30, smoothstep(0, 0.06, waveT) * (1 - smoothstep(0.7, 1.15, waveT)));
    }
    if (e > PULSE && e < PULSE + WAVE_MS && waveAt(e) > 36 && kit.every(60)) {
      const a = Math.PI * (1 + kit.random());
      const r = waveAt(e);
      kit.spawn({ kind: kit.flip() > 0 ? 'p13SparkA' : 'p13SparkB', life: 140, x: r * Math.cos(a) - body.x, y: 26 + (22 / 30) * r * Math.sin(a) - body.y, rot0: a * DEG + 90, scale0: 1.4, scale1: 1.8 });
    }
    if (kit.once('pulse', V(PULSE))) {
      kit.jolt(7);
      kit.shout('ドンッ!!', -40, -60, -8, 'fxRed', 1.8, 1_200);
      kit.spawn({ kind: 'glint', life: 300, x: -10, y: -6, scale0: 0.5, scale1: 1.6 });
      kit.spawn({ kind: 'glint', life: 300, x: 11, y: -6, scale0: 0.5, scale1: 1.6 });
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'dust', life: 900, x: side * 20, y: 24, vx: side * (160 + 60 * i), vy: -10, drag: 2, scale0: 1, scale1: 2.2 });
      }
    }

    // The onlookers: chattering, then frozen, then down as the wave reaches them; one left trembling.
    const r = 26 * SMALL;
    for (let i = 0; i < ONLOOKERS.length; i++) {
      const wx = ONLOOKERS[i] ?? 0;
      const there = popOut((e - 150 - 70 * i) / 300) * (1 - leave);
      if (there < 0.01) continue;
      const s = SMALL * there;
      const dir = wx > 0 ? 1 : -1;
      const downAt = reachedAt(Math.abs(wx));
      let x = wx;
      let y = 26 - r;
      let rot = 0;
      let kind: 'buddy' | 'p13Faint' = 'buddy';
      // Chatting: a little hop each, until the stare freezes them.
      y -= 2.5 * Math.abs(Math.sin(e / 160 + i * 1.3)) * (1 - smoothstep(STARE, STARE + 500, e));
      if (i !== STANDING && e > downAt) {
        kind = 'p13Faint';
        // Toppling outward, the way the wave pushed them, with a little bounce as they land.
        const t = (e - downAt - 60) / 1_000;
        const fall = t <= 0 ? 0 : Math.min(1, (t / 0.32) * (t / 0.32));
        const a = dir * (90 * fall - (t > 0.32 ? 10 * Math.max(0, springAt(t - 0.32, 3, 7)) : 0));
        x = wx + dir * 0.8 * Math.sin(e / 14) * (1 - smoothstep(downAt, downAt + 80, e)) + r * Math.sin(a / DEG);
        y = 26 - r * Math.cos(a / DEG);
        rot = a;
      } else if (i === STANDING && e > downAt) {
        // The one still standing: shaking from head to foot.
        x += 1 * Math.sin(e / 13);
        rot = 3 * Math.sin(e / 29);
      } else if (e > STARE + 400) {
        x += 0.3 * Math.sin(e / 20 + i);
      }
      kit.front(kind, x - body.x, y - body.y + r * (1 - there), rot, s);
    }
    if (kit.once('down', V(reachedAt(73) + 380))) {
      kit.shout('バタバタッ', -110 - body.x, -24 - body.y, -10, 'paper', 1.1, 1_000);
      kit.shout('バタバタッ', 60 - body.x, -24 - body.y, 10, 'paper', 1.1, 1_000);
    }
    const last = ONLOOKERS[STANDING] ?? 0;
    if (kit.once('shake', V(4_100))) kit.shout('ガクガク', last - 30 - body.x, -10 - body.y, 10, 'paper', 0.9, 1_100);
    if (e > PULSE + 600 && e < 6_400 && kit.every(380)) {
      kit.spawn({ kind: 'drop', life: 600, x: last + 6 - body.x, y: 10 - body.y, vy: 16, scale0: 0.5, scale1: 0.55 });
    }
    // Afterwards: a sweat of its own.
    if (kit.once('oops', V(5_700))) kit.sweat();

    const mouth: [number, number] | null = stare > 0.5 ? [0, 0] : e > 5_500 && e < 7_000 ? [0.15, 0] : e < STARE ? [0.2 + 0.15 * Math.abs(Math.sin(e / 120)), 1] : null;
    return { mouth, head: null };
  },
};

// ── the farewell mark ────────────────────────────────────────────────────────

const MARK_MS = 8_200;
const X = (ms: number): number => ms / MARK_MS;
const TURN = 1_000;
const TURN_BACK = 7_000;
/** The small ones beside it, in world units, and when each raises its arm. */
const ROW = [-56, 56, -86, 86] as const;
const ROW_SCALE = 0.55;
const RAISE = 2_400;
const UNWRAP = 3_100;
const LOWER = 6_300;

/** How far an arm is raised (0..1), with a little overshoot, starting at `from`. */
const raised = (e: number, from: number): number => popOut((e - from) / 380) * (1 - smoothstep(LOWER, LOWER + 380, e));

/** One raised forearm: the elbow at (x, y), wrapped until `unwrap`, then the mark. */
function forearm(kit: SuperKit, x: number, y: number, scale: number, up: number, unwrapAt: number, e: number): void {
  if (up < 0.01) return;
  const rot = lerp(-150, -8, up) + 1.5 * Math.sin(e / 300 + x);
  kit.front(e < unwrapAt ? 'p13ArmWrapped' : 'p13ArmX', x, y, rot, scale * Math.min(1, up * 3));
}

/**
 * The farewell mark. The wind rises; it looks down, and turns its back. Small
 * copies of it appear in a row beside it, their backs turned too. Without a
 * word it raises one arm high, a bandage round the forearm; the bandage
 * unwinds and blows away, and there is a black cross marked on it. One after
 * another the small ones raise theirs. A long, still beat in the wind; a
 * single tear is carried off sideways. The arms come down, the small ones are
 * gone, and it turns round again, eyes wet, with a small smile.
 */
const blackCrossFarewell: SuperpowerDef = {
  title: 'Black Cross Farewell',
  ms: MARK_MS,
  pose(p, { q, e, k }) {
    const down = bell(q, X(100), X(500), X(TURN - 150), X(TURN));
    const turn = bell(e, TURN - 200, TURN, TURN, TURN + 200) + bell(e, TURN_BACK - 200, TURN_BACK, TURN_BACK, TURN_BACK + 200);
    const wet = bell(q, X(TURN_BACK), X(TURN_BACK + 100), X(7_800), X(8_100));
    const smile = bell(q, X(7_350), X(7_550), X(7_850), X(8_150));
    blend(p, sad, down * k);
    p.gazeY = lerp(p.gazeY, 0.6, down * k);
    p.gazeX = lerp(p.gazeX, -0.3, down * k);
    // Turning: narrow for an instant, as if seen edge on.
    p.stretch += 0.22 * Math.min(1, turn) * k;
    blend(p, sad, wet * k);
    p.open = lerp(p.open, 1.05, wet * k);
    p.gazeY = lerp(p.gazeY, 0.4, wet * k);
    blend(p, happy, smile * k);
    p.blush = lerp(p.blush, 0.55, Math.max(wet, smile) * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const back = smoothstep(TURN - 20, TURN + 40, e) * (1 - smoothstep(TURN_BACK - 20, TURN_BACK + 40, e));
    const wind = bell(q, X(200), X(1_200), X(6_800), X(7_600));

    // The shots: on it, looking down; back as it turns and the small ones join it; in close on its
    // raised arm as the bandage comes away; then wide and still on the whole row, pushing in slowly.
    // Every change is a slow glide: back for the row, a push in on the arm, back and very slowly in.
    {
      const back = smoothstep(TURN + 100, TURN + 650, e);
      const arm = smoothstep(RAISE - 500, RAISE + 500, e);
      const row = smoothstep(UNWRAP + 400, UNWRAP + 1_300, e);
      const home = smoothstep(LOWER + 100, LOWER + 800, e);
      let zoom = Math.exp(lerp(0, Math.log(0.62), back));
      zoom = Math.exp(lerp(Math.log(zoom), Math.log(1.35), arm));
      zoom = Math.exp(lerp(Math.log(zoom), Math.log(0.6 + 0.08 * smoothstep(UNWRAP + 1_300, LOWER, e)), row));
      zoom = Math.exp(lerp(Math.log(zoom), 0, home));
      kit.camera(zoom, lerp(-22 * arm * (1 - row), 0, home));
    }

    // The sea, far off behind them.
    kit.back('p13Sea', -body.x, 2 - body.y, 0, 1, smoothstep(0, 600, e) * (1 - smoothstep(7_200, 7_850, e)));

    // The wind: streaks and the odd leaf blowing past, right to left.
    if (wind > 0.2 && kit.every(lerp(320, 120, wind), 'wind')) {
      kit.spawn({ kind: 'windStreak', life: 700, x: 90, y: -60 + 80 * kit.random(), vx: -240, rot0: 180, scale0: 0.9 + 0.5 * kit.random(), scale1: 1 });
      if (kit.random() < 0.2) kit.spawn({ kind: 'leafBit', life: 1_300, x: 86, y: -40 + 50 * kit.random(), vx: -130, vy: 10, spin: 260, scale0: 1, scale1: 1 });
    }

    // Its own arm, drawn first so its back covers the root: raised out of its shoulder, the bandage unwound, the mark.
    if (back > 0.5) forearm(kit, -17, -6, 1.25, raised(e, RAISE), UNWRAP, e);
    // Its back.
    if (back > 0.01) kit.front('p13Back', 0, 0, 0, 1, back);
    // The small ones, backs turned, in a row.
    const gy = 26 - 26 * ROW_SCALE;
    for (let i = 0; i < ROW.length; i++) {
      const wx = ROW[i] ?? 0;
      const there = popOut((e - 1_400 - 220 * i) / 300) * (1 - smoothstep(6_600 + 100 * i, 6_900 + 100 * i, e));
      if (there < 0.01) continue;
      const s = ROW_SCALE * there;
      const up = raised(e, UNWRAP + 700 + 220 * i) * there;
      forearm(kit, wx - 17 * s - body.x, gy - 6 * s + 26 * (ROW_SCALE - s) - body.y, 1.25 * s, up, UNWRAP + 1_000 + 220 * i, e);
      kit.front('p13Back', wx - body.x, gy + 26 * (ROW_SCALE - s) - body.y, 0, s);
    }
    if (kit.once('unwrap', X(UNWRAP))) {
      kit.spawn({ kind: 'p13Strip', life: 1_700, x: -22, y: -20, vx: -80, vy: -26, spin: -160, scale0: 0.9, scale1: 1 });
    }
    for (let i = 0; i < ROW.length; i++) {
      if (kit.once(`unwrap${i}`, X(UNWRAP + 1_000 + 220 * i))) {
        const wx = ROW[i] ?? 0;
        kit.spawn({ kind: 'p13Strip', life: 1_500, x: wx - 9 - body.x, y: 6 - body.y, vx: -70, vy: -20, spin: -180, scale0: 0.45, scale1: 0.5 });
      }
    }
    // The one tear, carried off sideways on the wind.
    if (kit.once('tear', X(4_900))) {
      kit.spawn({ kind: 'drop', life: 1_500, x: -25, y: -4, vx: -34, vy: 2, gravity: 18, scale0: 1.1, scale1: 1 });
      kit.spawn({ kind: 'glint', life: 400, x: -27, y: -5, scale0: 0.3, scale1: 0.9 });
    }

    const mouth: [number, number] | null = back > 0.5 ? null : q > X(7_350) && q < X(8_000) ? [0.06, 0.6] : null;
    return { mouth, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { stretchingArmPunch, steamPumpedDash, inflatedGiantFist, cartoonTransformation, threeBladeSlash, dreadPressureWave, blackCrossFarewell };
