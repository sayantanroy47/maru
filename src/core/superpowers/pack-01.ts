/**
 * Superpower pack 01. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Five homages to one martial-arts saga: the cupped-hands energy wave, the
 * great sphere of borrowed energy, the two-person merging dance, the
 * fingers-to-forehead teleport, and the eyepiece that measures power until it
 * bursts.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, springAt } from '../physics';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = Math.PI / 180;
/** The ground everything stands on, lands on and lies on. */
const GROUND = 26;

// ═════════════════════════════════════════════════════════════════════════
// The cupped-hands energy wave.
// ═════════════════════════════════════════════════════════════════════════

/** Its length. Its beats are written in milliseconds, so the fast ones are exact. */
const CB_MS = 8_500;
const cb = (ms: number): number => ms / CB_MS;
/** The four slow beats of the charge; the fifth is the release. */
const CHARGE_BEATS = [900, 1_600, 2_300, 3_000] as const;
const CHARGE_NAMES = ['beat0', 'beat1', 'beat2', 'beat3'] as const;
/** The close-up on the eyes, the release, the head reaching the rock, the rock giving way, the beam dying. */
const STARE_MS = 3_400;
const FIRE_MS = 4_000;
const HIT_MS = 4_420;
const SURGES = [5_000, 5_600] as const;
const BREAK_MS = 6_050;
const FADE_MS = 6_300;
const GONE_MS = 6_560;
/** Where the ball is held, at the hip away from the target. */
const HIP_X = -30;
const HIP_Y = 9;
/** Where the palms end up, thrust at the target. */
const AIM_X = 30;
const AIM_Y = -2;
/** Where the beam leaves the palms. */
const BEAM_FROM = 36;
/** The rock it is fired at, far across the ground. */
const ROCK_X = 168;

/** The beats, worked out once per frame for `pose` and `stage` alike. */
const CB = { set: 0, charge: 0, grow: 0, pulse: 0, stare: 0, thrust: 0, fire: 0, surge: 0, recoil: 0, cool: 0 };
function cbBeats(q: number): void {
  CB.set = smoothstep(cb(0), cb(450), q) * (1 - smoothstep(cb(7_900), cb(8_400), q));
  CB.charge = bell(q, cb(300), cb(700), cb(FIRE_MS - 40), cb(FIRE_MS + 40));
  CB.grow = smoothstep(cb(600), cb(3_300), q);
  let pulse = 0;
  for (const t of CHARGE_BEATS) pulse = Math.max(pulse, bell(q, cb(t), cb(t + 60), cb(t + 160), cb(t + 520)));
  CB.pulse = pulse;
  CB.stare = bell(q, cb(STARE_MS), cb(STARE_MS + 10), cb(FIRE_MS - 20), cb(FIRE_MS));
  // The thrust is a snap: under a tenth of a second from hip to target.
  CB.thrust = smoothstep(cb(FIRE_MS - 20), cb(FIRE_MS + 80), q);
  CB.fire = bell(q, cb(FIRE_MS - 10), cb(FIRE_MS + 20), cb(FADE_MS), cb(GONE_MS));
  let surge = 0;
  for (const t of SURGES) surge = Math.max(surge, bell(q, cb(t), cb(t + 80), cb(t + 220), cb(t + 420)));
  CB.surge = surge;
  // Shoved back when it fires and again when the head meets the rock; it rocks and settles.
  const since = (q - cb(FIRE_MS)) * CB_MS / 1_000;
  const sinceHit = (q - cb(HIT_MS)) * CB_MS / 1_000;
  CB.recoil = (since > 0 ? springAt(since, 2.2, 4) : 0) + (sinceHit > 0 ? 0.6 * springAt(sinceHit, 2.6, 5) : 0);
  CB.cool = smoothstep(cb(6_700), cb(7_100), q);
}

/**
 * The energy wave. A low stance, both hands drawn back to the hip and cupped
 * round a ball of blue-white light that grows with each of four slow beats,
 * its light flickering on the face (the camera pushing in all the while). A
 * held breath on the eyes. Then a snap: the palms thrust forward, the camera
 * cuts wide, and a thick beam with a bright, rounded head tears across the
 * ground to a rock far away and holds there, roaring, surging twice, the
 * ground lit beneath it and the wind tearing back past the body, until the
 * rock gives way and the head runs on out of sight. The beam thins and is
 * gone; the palms smoke, and it blows on them.
 */
const chargedPalmBeam: SuperpowerDef = {
  title: 'Charged Palm Beam',
  costume: { body: 'martialGi' },
  ms: CB_MS,
  pose(p, { q, e, k }) {
    cbBeats(q);
    const { set, charge, grow, pulse, stare, thrust, fire, surge, recoil, cool } = CB;
    // Knees bent: it sinks into a low stance.
    p.y += 2.6 * set * k;
    // Wound back toward the hip while it charges, every beat a shudder.
    p.rot -= (8 + 4 * stare) * charge * (1 - thrust) * k;
    p.x -= (3 + 2 * stare) * charge * (1 - thrust) * k;
    p.x += (0.4 + 1.2 * grow) * Math.sin(e / 22) * pulse * k;
    blend(p, fierce, Math.max(charge, fire) * (1 - cool) * k);
    p.lid = lerp(p.lid, 0.35, stare * k);
    p.gazeX = lerp(p.gazeX, 0.85, Math.max(charge, fire) * (1 - cool) * k);
    p.gazeY = lerp(p.gazeY, 0.05, charge * k);
    // Firing: leaning into it, shoved back, shaking with the force of it.
    p.rot += (10 + 4 * surge) * fire * k;
    p.x -= (4 + 2 * surge) * fire * k + 5 * recoil * k;
    p.rot -= 6 * recoil * k;
    p.x += 0.8 * Math.sin(e / 17) * fire * k;
    p.y += 0.5 * Math.sin(e / 13) * fire * k;
    blend(p, wide, (0.3 + 0.3 * surge) * fire * k);
    // Afterwards it looks down at its smoking palms and blows on them.
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0.55, cool * k);
    p.gazeY = lerp(p.gazeY, 0.45, cool * k);
    p.blush *= 1 - Math.max(charge, fire) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    cbBeats(q);
    const { charge, grow, pulse, stare, thrust, fire, surge, cool } = CB;
    const bx = kit.body.x;
    const by = kit.body.y;
    const flick = Math.floor(e / 50) % 2 === 0;

    // The shots: pushing in slowly on the charge; closer on the eyes for the
    // held breath; a hard cut wide on the release flash for the beam; a slow
    // push back in to a medium shot to finish.
    const after = smoothstep(cb(6_600), cb(7_700), q);
    if (q < cb(STARE_MS)) {
      const push = smoothstep(cb(300), cb(STARE_MS), q);
      kit.camera(lerp(1.1, 1.32, push), lerp(-6, -14, push));
    } else if (q < cb(FIRE_MS)) {
      kit.camera(1.48, -10, 0, -4);
    } else {
      kit.camera(Math.exp(lerp(Math.log(0.45), Math.log(0.95), after)), lerp(70, 8, after));
    }
    if (kit.once('fireCut', cb(FIRE_MS))) kit.cut();
    kit.shake(0.6 * grow * charge * (1 - stare) + (0.8 + 1.4 * surge) * fire);

    // The world, for the wide shot: a ground line, the rock, its light.
    const world = smoothstep(cb(FIRE_MS - 20), cb(FIRE_MS), q) * (1 - smoothstep(cb(7_000), cb(7_600), q));
    if (world > 0.01) {
      kit.back('veilDark', 70 - bx, -30 - by, 0, 2.6, 0.3 * fire);
      kit.back('p01Ground', -bx, GROUND - by, 0, 1, world);
      kit.back('p01Cracks', -bx, GROUND - by, 0, 1, world);
    }
    const broken = q >= cb(BREAK_MS);
    const hitShake = q > cb(HIT_MS) && !broken ? 1.6 * Math.sin(e / 11) * (0.4 + surge) : 0;
    if (!broken && world > 0.01) {
      kit.back('p01Crag', ROCK_X - bx + hitShake, GROUND - by, 0, 0.82, world);
      const crack = smoothstep(cb(HIT_MS), cb(BREAK_MS - 100), q);
      if (crack > 0.01) kit.back('p01RockCracks', ROCK_X - bx + hitShake, GROUND - by, 0, 0.82, crack);
    }
    if (broken) kit.back('p01Crater', ROCK_X - bx, GROUND - by, 0, 1, world);

    // The beam: a long column of light from the palms to its head, the ground lit beneath it.
    if (fire > 0.01) {
      const travel = clamp((q - cb(FIRE_MS)) / cb(HIT_MS - FIRE_MS), 0, 1);
      // At the rock it holds; once the rock goes, it runs on out of the picture.
      const runOn = smoothstep(cb(BREAK_MS), cb(BREAK_MS + 350), q);
      const from = BEAM_FROM - 2 + bx;
      const headWorld = lerp(from + 8, ROCK_X - 30, travel * (2 - travel)) + 160 * runOn + 1.5 * Math.sin(e / 30);
      const thick = fire * (1.3 + 0.08 * Math.sin(e / 23) + 0.3 * surge);
      const length = headWorld - from;
      const headX = headWorld - bx;
      kit.back('p01GroundGlow', (from + headWorld) / 2 - bx, GROUND - by, 0, 1, 0.8 * fire, length / 140);
      kit.front(flick ? 'p01BeamA' : 'p01BeamB', BEAM_FROM - 2, AIM_Y, 0, thick, 1, length / (10 * thick));
      kit.front(flick ? 'p01HeadA' : 'p01HeadB', headX, AIM_Y, 0, thick * (1 + 0.06 * Math.sin(e / 40)), 1);
      kit.front('p01Muzzle', BEAM_FROM - 4, AIM_Y, e / 5, thick * (0.9 + 0.12 * Math.sin(e / 19)), 1);
      // Where it meets the rock: a splash of light and chips flying.
      if (q > cb(HIT_MS) && !broken) {
        kit.front(flick ? 'p01SplashA' : 'p01SplashB', headX + 12, AIM_Y, 0, 1 + 0.35 * surge, fire);
        if (kit.every(55)) {
          const a = Math.PI * (0.55 + 0.9 * kit.random());
          kit.spawn({ kind: 'pebble', life: 1_300, x: headX + 14, y: AIM_Y + 8 * (kit.random() - 0.5), vx: -90 * Math.cos(a) + 40, vy: -160 * Math.abs(Math.sin(a)) - 60, gravity: 520, floor: GROUND - by, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.2 + kit.random(), scale1: 1 });
          kit.spawn({ kind: 'p01Spark', life: 380, x: headX + 14, y: AIM_Y, vx: 220 * Math.cos(a), vy: -220 * Math.sin(a), drag: 4, scale0: 1.3, scale1: 0.4, rot0: 360 * kit.random() });
        }
      }
      // The wind of it tears back past the body, and dust streams along the ground under it.
      if (fire > 0.5 && kit.every(40)) {
        kit.spawn({ kind: 'streak', life: 260, x: 14 - 44 * kit.random(), y: -28 + 52 * kit.random(), vx: -300, rot0: 90, scale0: 1.4, scale1: 0.6 });
        if (kit.random() < 0.4) kit.spawn({ kind: 'dust', life: 700, x: 40 + (length - 30) * kit.random(), y: GROUND - 3 - by, vx: 90, vy: -20, drag: 1.5, scale0: 1.4, scale1: 2.6 });
      }
      kit.tint('fxCyan', (0.26 + 0.08 * (flick ? 1 : 0)) * fire);
    }

    // The hands: cupped at the hip round the ball, thrust out heel to heel, then raised to blow on.
    const spread = 6 + 7 * grow + 1.4 * pulse;
    let hx = lerp(HIP_X - 4 * stare, AIM_X, thrust);
    let hy = lerp(HIP_Y, AIM_Y, thrust) - 7 * Math.sin(Math.PI * thrust);
    hx = lerp(hx, 15, cool);
    hy = lerp(hy, 13, cool);
    if (thrust < 0.5) {
      // The ball between the palms: growing with every beat, light leaking out between the fingers.
      const ball = charge * smoothstep(cb(450), cb(800), q);
      if (ball > 0.01) {
        const size = (0.35 + 0.95 * grow + 0.2 * pulse) * (0.95 + 0.05 * Math.sin(e / 21));
        kit.back('p01HipLight', hx, hy, 0, 0.6 + 0.8 * grow, 0.9 * ball);
        kit.front(flick ? 'p01BallA' : 'p01BallB', hx + 1, hy, 0, size, ball);
      }
      kit.front('cuppedClaw', hx, hy - spread, 8, 1.15);
      kit.front('cuppedClaw', hx, hy + spread, 172, 1.15, 1, -1);
    } else {
      // Heels of the hands together, palms open at the target, fingers spread up and down.
      const shut = 4.6 - 1.2 * cool;
      kit.front('thrustPalm', hx, hy - shut, 12 - 30 * cool, 1.15);
      kit.front('thrustPalm', hx, hy + shut, 168 + 30 * cool, 1.15, 1, -1);
    }
    // Braced feet, the back one dug in, once it fires.
    const feet = smoothstep(cb(FIRE_MS - 20), cb(FIRE_MS + 40), q) * (1 - after);
    if (feet > 0.01) {
      kit.front('foot', -22, GROUND - by + 0.5, -14, 1, feet);
      kit.front('foot', 18, GROUND - by + 0.5, 0, 1, feet);
    }

    // Light gathering in toward the ball and flickering on its face.
    if (charge > 0.5 && thrust < 0.1 && stare < 0.5 && kit.every(70)) {
      const angle = kit.random() * Math.PI * 2;
      const far = 30 + 16 * kit.random();
      kit.spawn({ kind: 'p01Speck', life: (far / 90) * 1_000, x: hx + far * Math.cos(angle), y: hy + far * Math.sin(angle), vx: -90 * Math.cos(angle), vy: -90 * Math.sin(angle), scale0: 0.7, scale1: 0.3 });
    }
    if (thrust < 0.5) {
      const glow = charge * grow * (0.14 + 0.1 * (Math.floor(e / 70) % 2)) + 0.12 * pulse * charge;
      if (glow > 0.01) kit.tint('fxCyan', glow);
    }
    for (let i = 0; i < CHARGE_BEATS.length; i++) {
      const name = CHARGE_NAMES[i];
      const at = CHARGE_BEATS[i];
      if (name && at !== undefined && kit.once(name, cb(at))) {
        kit.spawn({ kind: 'p01Ripple', life: 420, x: hx, y: hy, scale0: 0.2 + 0.06 * i, scale1: 0.6 + 0.1 * i });
      }
    }
    if (kit.once('rumble', cb(2_300))) kit.shout('ゴゴゴ', -54, -30, -8, 'fxBlue', 0.9, 1_400);

    // The release: an impact frame, a ring off the palms, the yell.
    kit.flash(bell(q, cb(FIRE_MS - 10), cb(FIRE_MS), cb(FIRE_MS + 30), cb(FIRE_MS + 70)));
    if (kit.once('fire', cb(FIRE_MS))) {
      kit.jolt(4);
      kit.spawn({ kind: 'p01Ripple', life: 450, x: AIM_X + 6, y: AIM_Y, scale0: 0.4, scale1: 1.6 });
      kit.shout('はあああっ!', 30, -62, -6, 'fxCyan', 2.1, 1_800);
      // The ground gives under the braced feet.
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'pebble', life: 1_600, x: -24 + 10 * kit.random(), y: GROUND - 3 - by, vx: -40 - 90 * kit.random(), vy: -100 - 100 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: -300, scale0: 1.1, scale1: 1 });
      }
    }
    if (kit.once('hit', cb(HIT_MS))) {
      kit.jolt(5);
      kit.shout('ズドォッ', ROCK_X - 30 - bx, -66, 8, 'fxBlue', 2, 1_400);
    }
    if (kit.once('break', cb(BREAK_MS))) {
      kit.jolt(6);
      // The rock bursts: big chunks thrown on, falling, bouncing, lying where they land.
      for (let i = 0; i < 9; i++) {
        kit.spawn({
          kind: 'p01Chunk',
          life: 1_800,
          x: ROCK_X - bx - 10 + 24 * kit.random(),
          y: GROUND - 30 * kit.random() - 6 - by,
          vx: -30 + 220 * kit.random(),
          vy: -(160 + 220 * kit.random()),
          gravity: 560,
          floor: GROUND - by,
          bounce: 0.38,
          spin: 300 * kit.flip(),
          scale0: 0.8 + 0.9 * kit.random(),
          scale1: 0.8,
        });
      }
    }
    // Smoke off the place the rock stood, and off the palms.
    if (broken && q < cb(6_900) && kit.every(140)) {
      kit.spawn({ kind: 'smokePuff', life: 1_200, x: ROCK_X - bx - 12 + 24 * kit.random(), y: GROUND - 6 - by, vx: 6, vy: -28, wobble: 3, wobbleRate: 2, scale0: 1.4, scale1: 2.8 });
    }
    if (q > cb(6_500) && q < cb(7_350) && kit.every(130)) {
      kit.spawn({ kind: 'puff', life: 800, x: hx + 3 - 4 * kit.random(), y: hy - 6, vx: 4 * kit.flip(), vy: -16, scale0: 0.8, scale1: 1.6 });
    }
    if (kit.once('blow', cb(7_400))) kit.spawn({ kind: 'puff', life: 500, x: 6, y: 12, vx: 26, vy: -2, scale0: 0.5, scale1: 1 });
    if (kit.once('blow2', cb(7_780))) kit.spawn({ kind: 'puff', life: 420, x: 6, y: 12, vx: 26, vy: -2, scale0: 0.5, scale1: 1 });

    const blowing = Math.max(bell(q, cb(7_300), cb(7_370), cb(7_490), cb(7_550)), bell(q, cb(7_680), cb(7_750), cb(7_870), cb(7_930)));
    return {
      mouth:
        fire > 0.05
          ? [0.95 * fire, 0.15]
          : blowing > 0.05
            ? [0.3 * blowing, 0]
            : stare > 0.3
              ? [0.08, 0]
              : charge > 0.2
                ? [0.12 + 0.4 * pulse, 0]
                : cool > 0.5
                  ? [0.03, 0.5]
                  : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The great sphere of borrowed energy.
// ═════════════════════════════════════════════════════════════════════════

/** Its length. Its beats are written in milliseconds, so the fast ones are exact. */
const GS_MS = 9_000;
const gs = (ms: number): number => ms / GS_MS;
/** Where the sphere hangs, high overhead, and its size when full (its drawing has radius 30). */
const SKY_X = 14;
const SKY_Y = -176;
const SPHERE_FULL = 2.4;
/** The crag far off on the horizon that it is thrown at. */
const CRAG_X = 178;
/** When the camera cuts wide, when it leaves the hands, when it lands, and when the shock gets home. */
const WIDE_MS = 1_000;
const THROW_MS = 5_480;
const LAND_MS = 7_000;
const SHOCK_MS = 7_460;
/** The white frame and the black frame of the impact, and when the dome starts to swell. */
const WHITE_END = LAND_MS + 50;
const DOME_MS = LAND_MS + 120;
/** Moments the full sphere throbs. */
const GS_THROBS = [3_500, 4_250, 4_850] as const;
const GS_THROB_NAMES = ['throb0', 'throb1', 'throb2'] as const;

/** The beats, worked out once per frame for `pose` and `stage` alike. */
const GS = { raise: 0, grow: 0, strain: 0, wind: 0, swing: 0, fly: 0, shove: 0, spent: 0, sit: 0, throb: 0 };
function gsBeats(q: number): void {
  GS.raise = smoothstep(gs(120), gs(700), q);
  GS.grow = smoothstep(gs(1_300), gs(4_900), q);
  GS.strain = bell(q, gs(4_000), gs(4_700), gs(5_100), gs(5_250));
  // The wind-up pulls back before the throw; the swing itself is two frames of smear.
  GS.wind = bell(q, gs(5_000), gs(5_380), gs(THROW_MS - 30), gs(THROW_MS + 20));
  GS.swing = smoothstep(gs(THROW_MS - 30), gs(THROW_MS + 100), q);
  // Heavy: it leaves slowly and gathers speed all the way across the sky.
  const t = clamp((q - gs(THROW_MS)) / gs(LAND_MS - THROW_MS), 0, 1);
  GS.fly = t * (0.35 + 0.65 * t);
  // The shock arrives and shoves it back; it rocks and settles.
  GS.shove = q >= gs(SHOCK_MS) ? springAt(((q - gs(SHOCK_MS)) * GS_MS) / 1_000, 1.5, 4) : 0;
  GS.spent = smoothstep(gs(7_650), gs(8_150), q);
  GS.sit = smoothstep(gs(8_100), gs(8_190), q);
  let throb = 0;
  for (const t0 of GS_THROBS) throb = Math.max(throb, bell(q, gs(t0), gs(t0 + 60), gs(t0 + 140), gs(t0 + 420)));
  GS.throb = throb;
}

/** Where the sphere is, in the world (from the avatar's resting spot), and its scale. */
const ORB = { x: 0, y: 0, s: 0, angle: 0 };
const ARC = { x: 0, y: 0 };
function orbAt(q: number): void {
  const s = SPHERE_FULL * (0.04 + 0.96 * GS.grow);
  if (GS.fly <= 0) {
    ORB.x = SKY_X - 12 * GS.wind;
    ORB.y = SKY_Y - 10 * GS.wind;
    ORB.s = s * (1 + 0.025 * Math.sin(q * 400) + 0.07 * GS.throb);
    ORB.angle = 0;
    return;
  }
  // Out over the sky in a long, slow arc, and smaller as it goes off toward the horizon.
  arcAt(GS.fly, SKY_X, SKY_Y, CRAG_X - 6, GROUND - 40, 22, ARC);
  const x = ARC.x;
  const y = ARC.y;
  arcAt(Math.max(0, GS.fly - 0.03), SKY_X, SKY_Y, CRAG_X - 6, GROUND - 40, 22, ARC);
  ORB.angle = Math.atan2(y - ARC.y, x - ARC.x + 0.001) / DEG;
  ORB.x = x;
  ORB.y = y;
  ORB.s = s * lerp(1, 0.7, GS.fly);
}

/**
 * The great sphere. Both arms straight up, palms open to the sky, and a cry
 * to everyone. The camera pulls far back: the sky darkens, and specks of
 * light drift in from every edge of the world and up off the ground to a
 * point high overhead, where a sphere grows and grows until it dwarfs the
 * small figure below. It throbs; the ground trembles. A pull back, then both
 * arms swing forward and down, and the sphere sails off across the sky, slow
 * and heavy, to a crag far away on the horizon. A white frame, a black frame,
 * and a dome of light swells where it lands; the shock races back across the
 * ground and shoves the thrower. It is left spent, and sits down with a sigh.
 */
const gatheredEnergySphere: SuperpowerDef = {
  title: 'Gathered Energy Sphere',
  costume: { body: 'martialGi' },
  ms: GS_MS,
  pose(p, { q, e, k }) {
    gsBeats(q);
    const { raise, grow, strain, wind, swing, fly, shove, spent, sit } = GS;
    const holding = raise * (1 - swing);
    // Reaching up as far as it can, looking up at what it is making.
    p.stretch += 0.1 * holding * k;
    p.y -= 2.4 * holding * k;
    blend(p, fierce, 0.75 * holding * (1 - strain) * k);
    blend(p, squeeze, strain * k);
    p.gazeX = lerp(p.gazeX, 0.1, holding * k);
    p.gazeY = lerp(p.gazeY, -1, holding * k);
    p.x += (0.3 * grow + 1.1 * strain + 0.9 * GS.throb) * Math.sin(e / 21) * holding * k;
    // The wind-up: leaning back under it, eyes wide.
    p.rot -= 9 * wind * k;
    p.y -= 1.5 * wind * k;
    blend(p, wide, 0.6 * wind * k);
    // The throw: lunging after it, then watching it go all the way.
    const lunge = swing * (1 - spent);
    p.rot += 13 * lunge * (1 - 0.5 * fly) * k;
    p.x += 6 * lunge * k;
    p.stretch -= 0.08 * lunge * (1 - fly) * k;
    blend(p, wide, lunge * k);
    p.gazeX = lerp(p.gazeX, 0.95, lunge * k);
    p.gazeY = lerp(p.gazeY, lerp(-0.7, 0.05, fly), lunge * k);
    // The shock arrives: shoved back, screwing its eyes up against the wind.
    p.x -= 6 * shove * k;
    p.rot -= 9 * shove * k;
    blend(p, squeeze, 0.8 * Math.max(0, shove) * k);
    // Spent: sagging, panting, a tired and satisfied look at the far glow.
    blend(p, sad, 0.45 * spent * (1 - sit) * k);
    blend(p, halfLid, spent * k);
    p.gazeX = lerp(p.gazeX, 0.6 * (1 - sit), spent * k);
    p.gazeY = lerp(p.gazeY, 0.1, spent * k);
    p.y += (2 + 0.7 * Math.sin(e / 130)) * spent * (1 - sit) * k;
    p.pear += 0.14 * spent * k;
    // It sits down with a bump.
    const bump = q > gs(8_150) ? springAt(((q - gs(8_150)) * GS_MS) / 1_000, 2.6, 6) : 0;
    p.y += (3.5 + 2 * bump) * sit * k;
    p.stretch -= (0.1 + 0.08 * bump) * sit * k;
    blend(p, happy, 0.7 * smoothstep(gs(8_400), gs(8_650), q) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    gsBeats(q);
    orbAt(q);
    const { raise, grow, strain, wind, swing, fly, spent, sit } = GS;
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots: close on the cry; a long, slow pull back and up to the sky
    // (over a second, so it reads as a reveal and not a lurch); a pan after
    // the sphere to the horizon; a medium shot for the aftermath.
    const pan = smoothstep(gs(THROW_MS), gs(6_500), q);
    const settle = smoothstep(gs(7_750), gs(8_400), q);
    const reveal = smoothstep(gs(WIDE_MS - 150), gs(WIDE_MS + 1_050), q);
    const camX = lerp(lerp(lerp(0, 58, reveal), 100, pan), 78, settle);
    const camY = lerp(lerp(lerp(-18, -96, reveal), -64, pan), -26, settle);
    const wideZoom = lerp(lerp(0.46 - 0.035 * grow, 0.41, pan), 0.55, settle);
    // Last, a gentle push back in on the tired little figure as the far glow dies.
    const home = smoothstep(gs(8_350), gs(9_000), q);
    const zoom = Math.exp(lerp(lerp(Math.log(1.2 + 0.06 * raise), Math.log(wideZoom), reveal), Math.log(0.9), home));
    kit.camera(zoom, lerp(camX, 0, home));
    kit.shake(q < gs(THROW_MS) ? 0.5 * grow + 1.6 * strain + 1.2 * GS.throb : 0);

    // The world: a ground line to the horizon, the crag on it, and the sky darkening.
    const world = smoothstep(gs(WIDE_MS - 100), gs(WIDE_MS), q) * (1 - smoothstep(gs(8_500), gs(8_950), q));
    const dim = smoothstep(gs(WIDE_MS), gs(3_400), q) * (1 - smoothstep(gs(7_800), gs(8_900), q));
    if (dim > 0.01) kit.back('veilDark', camX - bx, -90 - by, 0, 3, 0.45 * dim);
    if (world > 0.01) kit.back('p01Ground', -bx, GROUND - by, 0, 1, world);
    const landed = q >= gs(LAND_MS);
    if (!landed && world > 0.01) kit.back('p01Crag', CRAG_X - bx, GROUND - by, 0, 0.9, world);

    // Specks of borrowed energy, from far beyond every edge of the picture and up off the ground.
    if (q > gs(1_150) && q < gs(4_950) && kit.every(26)) {
      const ground = kit.random() < 0.38;
      let x: number;
      let y: number;
      if (ground) {
        x = -150 + 400 * kit.random();
        y = GROUND - 2;
      } else {
        const a = -Math.PI - 0.45 + (Math.PI + 0.9) * kit.random();
        const far = 210 + 70 * kit.random();
        x = SKY_X + far * Math.cos(a);
        y = SKY_Y + far * Math.sin(a);
      }
      const dx = SKY_X - x;
      const dy = SKY_Y - y;
      const far = Math.hypot(dx, dy);
      const speed = 120 + 60 * kit.random();
      const reach = Math.max(10, far - 22 * ORB.s);
      kit.spawn({
        kind: 'p01Speck',
        life: (reach / speed) * 1_000,
        x: x - bx,
        y: y - by,
        vx: (dx / far) * speed,
        vy: (dy / far) * speed,
        wobble: 3,
        wobbleRate: 2,
        scale0: 0.8 + 0.7 * kit.random(),
        scale1: 0.6,
      });
    }

    // The sphere: overhead, then flung; its wake through the sky; its light on the ground and on the body.
    if (!landed && q > gs(1_400)) {
      const appear = smoothstep(gs(1_400), gs(1_750), q);
      if (fly > 0.01) {
        kit.back('p01Trail', ORB.x - bx, ORB.y - by, ORB.angle, ORB.s, 0.8 * smoothstep(0, 0.12, fly), 0.4 + 0.8 * fly);
      }
      const shimmer = Math.floor(e / 90) % 2 === 0;
      kit.back(shimmer ? 'p01SphereA' : 'p01SphereB', ORB.x - bx, ORB.y - by, e / 40, ORB.s, appear);
      kit.back('p01GroundGlow', ORB.x - bx, GROUND - by, 0, 0.6 + 0.9 * grow, 0.75 * grow * appear);
      kit.tint('fxCyan', 0.22 * grow * (1 - fly));
    }
    for (let i = 0; i < GS_THROBS.length; i++) {
      const name = GS_THROB_NAMES[i];
      const at = GS_THROBS[i];
      if (name && at !== undefined && kit.once(name, gs(at))) {
        kit.spawn({ kind: 'p01Ripple', life: 700, x: ORB.x - bx, y: ORB.y - by, scale0: 1.02 * ORB.s, scale1: 1.5 * ORB.s });
      }
    }

    // The hands: up from its sides; straight up, palms to the sky; pulled back;
    // swung forward and down (smeared); then hanging limp, then resting as it sits.
    const sway = 0.7 * Math.sin(e / 21) * (strain + GS.throb);
    for (let echo = 2; echo >= 0; echo--) {
      const sw = echo === 0 ? swing : clamp(swing - 0.28 * echo, 0, 1);
      if (echo > 0 && (swing <= 0.02 || swing >= 0.98)) continue;
      for (let side = -1; side <= 1; side += 2) {
        let x = lerp(27 * side, 22 * side, raise);
        let y = lerp(12, -29, raise);
        let rot = lerp(side * 40, side * 14, raise);
        x = lerp(x, side < 0 ? -26 : -4, wind);
        y = lerp(y, side < 0 ? -30 : -36, wind);
        rot = lerp(rot, -32, wind);
        x = lerp(x, side < 0 ? 20 : 31, sw);
        y = lerp(y, side < 0 ? -6 : 3, sw) - 10 * Math.sin(Math.PI * sw);
        rot = lerp(rot, side < 0 ? 76 : 104, sw);
        x = lerp(x, 25 * side, spent);
        y = lerp(y, 15, spent);
        rot = lerp(rot, side < 0 ? 200 : 160, spent);
        y += 4 * sit;
        kit.front('thrustPalm', x + sway, y, rot, 1.2, echo === 0 ? 1 : 0.4 / echo, side);
      }
    }

    // The cry to everyone, the heave, the impact, the sigh.
    if (kit.once('cry', gs(320))) kit.shout('みんな…!', 50, -50, 8, 'fxCyan', 1.25, 1_300);
    if (kit.once('heave', gs(THROW_MS))) {
      kit.shout('はあっ!', 34, -54, -8, 'fxCyan', 2.2, 1_000);
      kit.jolt(2);
    }

    // The impact: a white frame, then a black frame with the dome in white, held for a beat.
    const white = q >= gs(LAND_MS) && q < gs(WHITE_END);
    const black = q >= gs(WHITE_END) && q < gs(DOME_MS);
    if (white) kit.front('p01WhiteFrame', camX - bx, camY - by, 0, 1, 1);
    if (black) {
      // Everything black but the light and its thrower, cut out in white.
      kit.front('p01BlackFrame', camX - bx, camY - by, 0, 1, 1);
      kit.front('p01DomeCut', CRAG_X - bx, GROUND - by, 0, 1.25, 1);
      kit.front('fuseWhite', 0, 0, 0, 1, 1);
    }

    // The dome of light swells where it lands, lights the whole sky, and slowly dies to a crater.
    if (q >= gs(DOME_MS)) {
      const u = clamp((q - gs(DOME_MS)) / gs(800), 0, 1);
      const swell = 1 - (1 - u) * (1 - u) * (1 - u);
      const fade = 1 - smoothstep(gs(7_900), gs(8_850), q);
      if (fade > 0.01) {
        kit.back('veilWhite', CRAG_X - bx, -40 - by, 0, 1.2 + 0.5 * swell, 0.4 * fade * (1 - u));
        kit.back('p01SkyLight', CRAG_X - bx, -30 - by, 0, 1 + 0.5 * swell, 0.8 * fade);
        kit.back('p01Dome', CRAG_X - bx, GROUND - by, 0, lerp(0.9, 1.9, swell) * (1 + 0.02 * Math.sin(e / 33)), fade);
      }
      kit.back('p01Crater', CRAG_X - bx, GROUND - by, 0, 1.3, smoothstep(gs(7_700), gs(8_100), q) * world);
      kit.tint('fxCyan', 0.3 * fade * (1 - u * 0.5));
    }
    if (kit.once('land', gs(DOME_MS))) {
      kit.jolt(9);
      kit.shout('ドオォンッ', CRAG_X - 80 - bx, -130, -6, 'fxCyan', 2.8, 1_100);
      // Rubble from the crag is thrown high, falls, bounces and lies where it lands.
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({
          kind: 'pebble',
          life: 1_550,
          x: CRAG_X - bx + side * 20 * kit.random(),
          y: GROUND - 14 - by,
          vx: side * (50 + 190 * kit.random()),
          vy: -(220 + 220 * kit.random()),
          gravity: 600,
          floor: GROUND - by,
          bounce: 0.4,
          scale0: 1.6 + 1.4 * kit.random(),
          scale1: 1.4,
          spin: side * (200 + 300 * kit.random()),
        });
      }
    }

    // The shock races back across the ground, raising dust, and arrives home.
    if (q > gs(DOME_MS + 30) && q < gs(SHOCK_MS + 60)) {
      const u = clamp((q - gs(DOME_MS + 30)) / gs(SHOCK_MS - DOME_MS - 30), 0, 1);
      const wx = lerp(CRAG_X - 60, 22, u);
      kit.front('p01Wave', wx - bx, GROUND - by, 0, 1.6 - 0.5 * u, 1 - 0.4 * u);
      if (wx > 70 && kit.every(50)) {
        kit.spawn({ kind: 'smokePuff', life: 1_000, x: wx + 10 - bx, y: GROUND - 6 - by, vx: -30, vy: -26 * kit.random(), drag: 2, scale0: 1, scale1: 2 });
      }
    }
    if (kit.once('shock', gs(SHOCK_MS))) {
      kit.jolt(3.5);
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'streak', life: 300, x: 30 - 50 * kit.random(), y: -30 + 52 * kit.random(), vx: -300, rot0: 90, scale0: 1.4, scale1: 0.6 });
        if (i < 3) kit.spawn({ kind: 'smokePuff', life: 900, x: -34 - 20 * kit.random() - bx, y: GROUND - 4 - by, vx: -60 - 40 * kit.random(), vy: -10 - 20 * kit.random(), drag: 2.5, scale0: 0.6, scale1: 1.3 });
      }
    }

    // Spent: smoke rising off the far crater, sweat, and a sigh as it sits.
    if (q > gs(7_700) && q < gs(8_000) && kit.every(160)) {
      kit.spawn({ kind: 'smokePuff', life: 700, x: CRAG_X - 20 + 40 * kit.random() - bx, y: GROUND - 8 - by, vx: 4, vy: -30, wobble: 4, wobbleRate: 2, scale0: 1.6, scale1: 3.2 });
    }
    if (kit.once('sweat', gs(7_900))) kit.sweat();
    if (kit.once('sweat2', gs(8_350))) kit.sweat();
    if (kit.once('sigh', gs(8_210))) {
      kit.shout('ふぅ…', 30, -30, 6, 'fxGrey', 1.2, 500);
      kit.spawn({ kind: 'puff', life: 480, x: 6, y: 14, vx: 22, vy: -4, scale0: 0.6, scale1: 1.2 });
    }

    const cry = bell(q, gs(300), gs(400), gs(900), gs(1_100));
    const yell = bell(q, gs(THROW_MS - 40), gs(THROW_MS), gs(THROW_MS + 500), gs(6_300));
    const sigh = bell(q, gs(8_180), gs(8_230), gs(8_410), gs(8_510));
    return {
      mouth:
        sigh > 0.05
          ? [0.35 * sigh, 0]
          : yell > 0.05
            ? [0.95 * yell, 0.1]
            : cry > 0.05
              ? [0.7 * cry, 0.1]
              : q > gs(8_510)
                ? [0.03, 0.6]
                : spent > 0.2
                  ? [0.22 + 0.14 * Math.sin(e / 130), 0]
                  : fly > 0 && q < gs(LAND_MS)
                    ? [0.4, 0]
                    : strain > 0.2 || wind > 0.2
                      ? [0.2, 0]
                      : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The two-person merging dance.
// ═════════════════════════════════════════════════════════════════════════

/** Each dancer's size: small enough that two fit side by side. */
const DANCE_SIZE = 0.62;
/** How big the one that comes out of it is. */
const FUSED_SIZE = 1.12;
/** Where the dancers stand, either side of the middle, at the start and when they meet. */
const DANCE_FAR = 40;
const DANCE_NEAR = 23;
const STEPS = [0.1, 0.18, 0.26] as const;
const STEP_NAMES = ['step0', 'step1', 'step2'] as const;

const danceTake = (q: number): number => smoothstep(0.02, 0.08, q);
function danceSteps(q: number): number {
  let done = 0;
  for (const t of STEPS) done += smoothstep(t, t + 0.055, q);
  return done / STEPS.length;
}
function danceHop(q: number): number {
  let hop = 0;
  for (const t of STEPS) hop = Math.max(hop, Math.sin(Math.PI * clamp((q - t) / 0.055, 0, 1)));
  return hop;
}
/** The arms swing up and over the head to point at the partner while it steps in. */
const danceSwing = (q: number): number => smoothstep(0.1, 0.33, q);
/** Then back down across the body and out, fists closed, the outer knee up. */
const danceSion = (q: number): number => smoothstep(0.38, 0.46, q);
const danceLean = (q: number): number => smoothstep(0.52, 0.56, q);
const danceFlare = (q: number): number => bell(q, 0.61, 0.615, 0.68, 0.71);
const danceOne = (q: number): number => smoothstep(0.655, 0.67, q);
const danceProud = (q: number): number => smoothstep(0.71, 0.79, q);

/** Scratch for the limb placed last: the dancer on the right, in body units relative to its centre. */
const LIMB = { x: 0, y: 0, rot: 0 };
/** How far the partner has appeared (it fades and grows in once the two are apart), for its limbs too. */
const PARTNER = { alpha: 1, grow: 1 };
const partnerIn = (q: number): number => smoothstep(0.05, 0.066, q);

/**
 * Where a limb of the right-hand dancer goes, given in its own frame (+x is
 * outward, away from its partner) at full size: scaled to the dancer's size,
 * standing on the ledge, and turned with its lean.
 */
function limb(ox: number, oy: number, rot: number, size: number, lean: number): void {
  const a = lean * DEG;
  const x = ox * size;
  const y = oy * size;
  LIMB.x = x * Math.cos(a) - y * Math.sin(a);
  LIMB.y = x * Math.sin(a) + y * Math.cos(a) + 26 * (1 - size);
  LIMB.rot = rot + lean;
}

/** Draw a limb on the right-hand dancer and its exact mirror image on the partner. */
function mirrored(kit: SuperKit, kind: SpriteKind, scale: number, size: number): void {
  kit.front(kind, LIMB.x, LIMB.y, LIMB.rot, scale * size);
  if (PARTNER.alpha > 0.01) {
    // The partner's limb, scaled about the partner's own feet while it grows in.
    const g = PARTNER.grow;
    const px = -2 * kit.body.x - LIMB.x * g;
    const py = 26 - (26 - LIMB.y) * g;
    kit.front(kind, px, py, -LIMB.rot, scale * size * g, PARTNER.alpha, -1);
  }
}

/**
 * The merging dance. A mirror-image partner pops up a few paces away; arms
 * out to the side, pointing away from each other, they shuffle together in
 * three small steps; both arms swing over the head to point at each other as
 * the outer knee comes up; then they lean in, outer legs out, and touch
 * fingertips in an arch. Perfectly symmetric, and dead serious. A flash
 * swallows both, and one stands there, a size bigger, very pleased with itself.
 */
const mirrorStepMerge: SuperpowerDef = {
  title: 'Mirror-Step Merge',
  ms: 8_000,
  pose(p, { q, e, k }) {
    const take = danceTake(q);
    const steps = danceSteps(q);
    const hop = danceHop(q);
    const sion = danceSion(q);
    const lean = danceLean(q);
    const flare = danceFlare(q);
    const one = danceOne(q);
    const proud = danceProud(q);
    const dancing = take * (1 - one);
    // To its mark on the right, then three shuffling hops toward the middle.
    p.x += lerp(DANCE_FAR, DANCE_NEAR, steps) * dancing * k;
    p.y -= 3.2 * hop * dancing * k;
    // Up on one leg as the arms swing across; then the lean toward its partner, sinking on the bent knee.
    p.y -= 2 * sion * (1 - lean) * dancing * k;
    p.rot += (5 * sion * (1 - lean) - 30 * lean) * dancing * k;
    p.y += 1.6 * lean * dancing * k;
    blend(p, fierce, dancing * k);
    p.gazeX = lerp(p.gazeX, -0.6, dancing * k);
    p.gazeY = lerp(p.gazeY, -0.1 * lean, dancing * k);
    // Caught in the flash.
    blend(p, wide, flare * k);
    // One, bigger, chest out, very pleased with itself.
    blend(p, halfLid, proud * k);
    p.slant = lerp(p.slant, -8, proud * k);
    p.gazeX = lerp(p.gazeX, 0, proud * k);
    p.stretch += 0.05 * proud * k;
    p.y -= 1.2 * proud * k + 0.3 * Math.sin(e / 160) * proud * k;
    // A look down at its new self, then a pleased little bounce.
    const admire = bell(q, 0.82, 0.84, 0.88, 0.9);
    p.gazeX = lerp(p.gazeX, 0.3, admire * k);
    p.gazeY = lerp(p.gazeY, 0.6, admire * k);
    p.y -= 4 * Math.max(0, Math.sin(Math.PI * clamp((q - 0.91) / 0.03, 0, 1))) * k;
    p.blush *= 1 - dancing * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const swing = danceSwing(q);
    const sion = danceSion(q);
    const lean = danceLean(q);
    const flare = danceFlare(q);
    const one = danceOne(q);
    const proud = danceProud(q);
    const presence = clamp(kit.out, 0, 1);

    // The shots: wide and side-on for the steps; pushing in on the fingertips
    // for the last beat and the held breath; a cut back for the flash; a slow
    // push-in on the one that is left.
    // The dancers are small, so the steps are framed close enough to fill the picture.
    if (q < 0.615) {
      const closer = smoothstep(0.1, 0.34, q);
      const push = smoothstep(0.48, 0.58, q);
      kit.camera(Math.exp(lerp(lerp(Math.log(0.86), Math.log(1.18), closer), Math.log(1.36), push)), 0);
    } else {
      kit.camera(lerp(1.02, 1.14, smoothstep(0.72, 0.95, q)), 0);
    }
    // The flash hides a cut back to a medium shot.
    if (kit.once('flashJolt', 0.615)) {
      kit.jolt(5);
      kit.cut();
    }
    kit.grow(lerp(DANCE_SIZE, FUSED_SIZE, one));
    const size = lerp(1, lerp(DANCE_SIZE, FUSED_SIZE, one), presence);
    const tilt = kit.body.rot;

    if (one < 1) {
      const there = 1 - one;
      // The partner: its exact mirror image, as far left of the middle as it is
      // right. It pops up in a puff once the two are apart, growing from its feet
      // as it fades in, so it never sits as a dark copy over the body.
      const appear = partnerIn(q);
      PARTNER.alpha = appear * there;
      PARTNER.grow = lerp(0.55, 1, appear) + 0.08 * Math.sin(Math.PI * appear);
      const ps = size * PARTNER.grow;
      if (PARTNER.alpha > 0.01) kit.front('fuseTwin', -2 * kit.body.x, 26 * (1 - ps), -tilt, ps, PARTNER.alpha, -1);
      // It whitens in the flash just as the body itself does.
      if (flare > 0.01) kit.front('fuseWhite', -2 * kit.body.x, 26 * (1 - size), 0, size, flare * there);
      if (kit.once('partner', 0.05)) {
        for (let i = 0; i < 4; i++) {
          kit.spawn({ kind: 'puff', life: 600, x: -2 * kit.body.x + 14 * (kit.random() - 0.5), y: 18 - 20 * kit.random(), vx: 22 * (kit.random() - 0.5), vy: -12, scale0: 1, scale1: 2 });
        }
      }

      // Feet: shuffling in step, then the outer knee up, then the outer leg out.
      let hopIn = 0;
      let hopOut = 0;
      for (const t of STEPS) {
        hopIn = Math.max(hopIn, Math.sin(Math.PI * clamp((q - t) / 0.03, 0, 1)));
        hopOut = Math.max(hopOut, Math.sin(Math.PI * clamp((q - t - 0.025) / 0.03, 0, 1)));
      }
      const knee = sion * (1 - lean);
      limb(-10 - 3 * hopIn + 4 * lean, 27 - 6 * hopIn, 0, size, tilt);
      mirrored(kit, 'foot', 1.3, size);
      limb(lerp(lerp(11, 24, knee), 24, lean) + 2 * hopOut, lerp(lerp(27, 4, knee), 19, lean) - 6 * hopOut, -55 * knee + 20 * lean, size, tilt);
      // Leaning in, the outer leg is stretched out to the side with its foot planted on the ground.
      LIMB.y = lerp(LIMB.y, GROUND - kit.body.y - 1.4, lean);
      LIMB.rot = lerp(LIMB.rot, 8, lean);
      mirrored(kit, 'foot', 1.3, size);

      // Arms: out to the side, pointing away; swung up over the head in an
      // arc while it steps in, until both point at the partner; swung back
      // down across the body and out, fists closed; then both pointing in,
      // the inner fingertips meeting in the middle.
      for (let arm = 0; arm < 2; arm++) {
        const lag = arm === 0 ? 0 : 0.12;
        const turn = clamp((swing - lag) / (1 - lag), 0, 1);
        const back = clamp((sion - lag) / (1 - lag), 0, 1);
        // Round from pointing outward (0°) over the top (-90°) to pointing in
        // (-165°); then on round underneath (195° is the same as -165°) and out to 30°.
        const deg = back > 0 ? lerp(195, 28, back) : -165 * turn;
        const angle = (deg - (arm === 0 ? 10 : -6)) * DEG;
        const reach = 31 + 6 * Math.sin(Math.PI * turn) - 6 * Math.sin(Math.PI * back);
        limb(reach * Math.cos(angle), -2 + reach * Math.sin(angle), 90 + angle / DEG, size, tilt);
        // The last beat: the inner arm reaches across so its fingertip meets its
        // partner's in the middle; the outer arm arches over the head, pointing in.
        const mid = 26 * (1 - size);
        if (arm === 0) {
          LIMB.x = lerp(LIMB.x, -kit.body.x + 7, lean);
          LIMB.y = lerp(LIMB.y, mid - 5, lean);
          LIMB.rot = lerp(LIMB.rot, -100, lean);
        } else {
          LIMB.x = lerp(LIMB.x, -6, lean);
          LIMB.y = lerp(LIMB.y, mid - 30 * size - 6, lean);
          LIMB.rot = lerp(LIMB.rot, -66, lean);
        }
        mirrored(kit, lean > 0.3 || (swing > 0.6 && sion < 0.3) ? 'fusePoint' : 'hand', 1.6, size);
      }
      for (let i = 0; i < STEPS.length; i++) {
        const name = STEP_NAMES[i];
        const at = STEPS[i];
        if (name && at !== undefined && kit.once(name, at + 0.03)) {
          kit.letter('ザッ', 26 - kit.body.x, 32, 0);
        }
      }
      if (kit.once('ha', 0.52)) kit.shout('ハッ!', -kit.body.x, -46, 0, 'fxOrange', 1.3, 1_000);
      if (kit.once('touch', 0.56)) kit.spawn({ kind: 'glint', life: 300, x: -kit.body.x, y: -10, scale0: 1.2, scale1: 2.4 });
    }

    // The flash that swallows both; a ring as it clears.
    // It shrinks away into the one that is left rather than fading, so the
    // white never dims through grey on a dark page.
    const shrink = 1 - smoothstep(0.67, 0.73, q);
    if (q > 0.61 && shrink > 0.01) {
      const bloom = smoothstep(0.61, 0.65, q);
      kit.front('fuseFlare', -kit.body.x * (1 - one), 26 * (1 - size) * (1 - one), e / 6, (0.2 + 1.1 * bloom) * shrink, smoothstep(0.61, 0.615, q));
    }
    kit.flash(flare);
    if (kit.once('fused', 0.69)) {
      kit.spawn({ kind: 'p01Ripple', life: 600, scale0: 0.8, scale1: 2.6 });
      kit.shout('ドンッ', 30, -46, 8, 'fxOrange', 1.4, 1_100);
    }

    // One, standing proud: hands on its hips, feet planted, a blaze of light behind.
    if (proud > 0.01) {
      const blaze = proud * (1 - smoothstep(0.88, 0.95, q));
      if (blaze > 0.01) {
        kit.back('haloGold', 0, -4, 0, 1.3, 0.6 * blaze);
        kit.back('p01Rays', 0, -6, e / 40, 1.2, 0.5 * blaze);
      }
      kit.front('hand', -27 * size, 26 * (1 - size) + 8 * size, 0, size, proud);
      kit.front('hand', 27 * size, 26 * (1 - size) + 8 * size, 0, size, proud);
      kit.front('foot', -14 * size, 26 + 0.5, 0, size, proud);
      kit.front('foot', 14 * size, 26 + 0.5, 0, size, proud);
      if (proud > 0.5 && q < 0.9 && kit.every(260)) {
        kit.spawn({ kind: 'glint', life: 450, x: -34 + 68 * kit.random(), y: -40 + 50 * kit.random(), scale0: 0.6, scale1: 1.3, spin: 90 });
      }
    }

    return {
      mouth: lean > 0.3 && one < 0.5 ? [0.55 * lean, 0] : proud > 0.1 ? [0.06, 0.85 * proud] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The fingers-to-forehead teleport.
// ═════════════════════════════════════════════════════════════════════════

/** Where it is, and when: home, far left, far right, home again. */
const BLINK_X = [0, 104, -56, 0] as const;
const BLINK_IN = [0, 0.28, 0.46, 0.64] as const;
const BLINK_OUT = [0.24, 0.42, 0.6, 2] as const;
const BLINK_ZIP = ['zip0', 'zip1', 'zip2', 'zip3'] as const;
const BLINK_POP = ['pop0', 'pop1', 'pop2', 'pop3'] as const;
/** How long breaking up into streaks, or coming back out of them, takes. */
const BLINK_T = 0.016;

const blinkFocus = (q: number): number => smoothstep(0.03, 0.1, q) * (1 - smoothstep(0.72, 0.76, q));
const blinkHand = (q: number): number => smoothstep(0.02, 0.09, q) * (1 - smoothstep(0.7, 0.76, q));
/** 1 while it is solidly at home, 0 while it is away. */
const blinkHome = (q: number): number => (q < BLINK_OUT[0] || q >= BLINK_IN[3] ? 1 : 0);

/**
 * The instant teleport. Two fingers pressed to its forehead, eyes shut, head
 * bowed in concentration; it flickers, breaks into horizontal streaks and is
 * gone with a soft zip. The camera cuts wide: it pops up far across the
 * ground in the same pose, with a gust of displaced air; gone again, over on
 * the other side; gone again, and back home, leaving a faint afterimage each
 * time. Then it lowers its hand, opens its eyes, and checks both ways to see
 * where it has been.
 */
const twoFingerTeleport: SuperpowerDef = {
  title: 'Two-Finger Teleport',
  costume: { body: 'martialGi' },
  ms: 7_000,
  pose(p, { q, e, k }) {
    const focus = blinkFocus(q);
    // Eyes shut in concentration: flat, a little downturned, brows drawn in.
    const f = focus * k;
    p.open = lerp(p.open, 0, f);
    p.dash = lerp(p.dash, 1, f);
    p.w = lerp(p.w, 0.5, f);
    p.arc = lerp(p.arc, 0.3, f);
    p.pinch = lerp(p.pinch, 0, f);
    p.slant = lerp(p.slant, -8, f);
    p.lid = lerp(p.lid, 0, f);
    p.gazeY = lerp(p.gazeY, 0.35, f);
    p.y += 1.2 * f;
    p.rot += 3 * f;
    // A flicker of strain just before it goes.
    p.x += 0.5 * Math.sin(e / 15) * bell(q, 0.19, 0.21, 0.23, 0.24) * k;
    // Back, eyes open: a look left, a look right.
    const left = bell(q, 0.78, 0.8, 0.83, 0.845);
    const right = bell(q, 0.84, 0.855, 0.89, 0.905);
    p.gazeX = lerp(p.gazeX, -0.95, left * k);
    p.gazeX = lerp(p.gazeX, 0.95, right * k);
    blend(p, wide, 0.4 * (left + right) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const hand = blinkHand(q);
    const flick = Math.floor(e / 40) % 2 === 0;

    // The shots: close on the fingers and the shut eyes; a hard cut, on the
    // flicker as it vanishes, to one locked wide frame that holds every place
    // it turns up; a hard cut back close on the flash as it reappears at home.
    const goneAt = BLINK_OUT[0] + BLINK_T * 0.5;
    const homeAt = BLINK_IN[3] - BLINK_T;
    if (q < goneAt) kit.camera(lerp(1.05, 1.36, smoothstep(0.03, 0.2, q)), 2);
    else if (q < homeAt) {
      kit.camera(0.48, 24);
      kit.back('p01Ground', 24 - kit.body.x, GROUND - kit.body.y, 0, 0.6, 1);
    } else kit.camera(1.12, 0);
    if (kit.once('cutWide', goneAt)) kit.cut();
    if (kit.once('cutHome', homeAt)) kit.cut();

    // The real body is only there at home; a flicker of it first.
    const flutter = q > 0.19 && q < BLINK_OUT[0] && Math.floor(e / 35) % 2 === 0 ? 0 : 1;
    kit.fade(blinkHome(q) * flutter);

    for (let i = 0; i < BLINK_X.length; i++) {
      const at = BLINK_X[i] ?? 0;
      const from = BLINK_IN[i] ?? 0;
      const to = BLINK_OUT[i] ?? 0;
      const x = at - kit.body.x;
      // A pale ghost left where it was, thinning as it lifts away.
      const after = q > to + BLINK_T ? 1 - smoothstep(to + BLINK_T, to + BLINK_T + 0.16, q) : 0;
      if (after > 0.01) kit.front('blinkGhost', x, 1.2 - 3 * (1 - after), 0, 1 + 0.06 * (1 - after), 0.75 * after);
      // Breaking into streaks as it goes, or coming back out of them.
      const going = q >= to && q < to + BLINK_T ? (q - to) / BLINK_T : -1;
      const coming = i > 0 && q >= from - BLINK_T && q < from ? (q - from + BLINK_T) / BLINK_T : -1;
      const u = going >= 0 ? going : coming >= 0 ? 1 - coming : -1;
      if (u >= 0) {
        kit.front(flick ? 'blinkBandsA' : 'blinkBandsB', x, 1.2, 0, 1 - 0.3 * u, 1 - u, 1 + 1.6 * u);
      }
      // Solid, away from home: a copy in the same pose.
      const solid = q >= from && q < to;
      // Holding the pose there, breathing, before it goes again.
      if (solid && i > 0 && i < 3) kit.front('blinkSelf', x, 1.2 - 0.6 * Math.sin(e / 260), 0, 1, 1);
      if (solid || after > 0.01) {
        const fingers = solid ? (i === 0 || i === 3 ? hand : 1) : 0.3 * after;
        if (fingers > 0.01) {
          const lift = i === 0 || i === 3 ? hand : 1;
          kit.front('foreheadFingers', x + lerp(25, 6, lift), lerp(12, -17, lift), lerp(0, -28, lift), 1.15, fingers);
        }
      }
      const zip = BLINK_ZIP[i];
      const pop = BLINK_POP[i];
      if (zip && i < 3 && kit.once(zip, to + 0.01)) {
        kit.shout(i === 0 ? 'シュンッ' : 'シュッ', x + 8, -44, -8, 'fxBlue', 2, 700);
        kit.spawn({ kind: 'glint', life: 260, x, y: 0, scale0: 2.4, scale1: 0.4 });
      }
      if (pop && i > 0 && kit.once(pop, from - BLINK_T)) {
        kit.spawn({ kind: 'glint', life: 260, x, y: 0, scale0: 0.4, scale1: 2.2 });
        // The air it displaces: a little gust of dust at its feet and lines rushing in.
        for (let j = 0; j < 2; j++) {
          const side = j === 0 ? -1 : 1;
          kit.spawn({ kind: 'smokePuff', life: 700, x: x + 16 * side, y: GROUND - 4 - kit.body.y, vx: 50 * side, vy: -12, drag: 3, scale0: 0.6, scale1: 1.3 });
          kit.spawn({ kind: 'streak', life: 200, x: x + 34 * side, y: -6 + 12 * j, vx: -200 * side, rot0: 90, scale0: 1.2, scale1: 0.5 });
        }
      }
    }

    // Gathering itself before the first jump: a glint off the fingertips, twice.
    if (kit.once('focus0', 0.12)) kit.spawn({ kind: 'glint', life: 420, x: 4, y: -29, scale0: 0.4, scale1: 1.4, spin: 120 });
    if (kit.once('focus1', 0.19)) kit.spawn({ kind: 'glint', life: 420, x: 4, y: -29, scale0: 0.4, scale1: 1.6, spin: -120 });

    // A lowered hand rests at its side again.
    return { mouth: q > 0.95 ? [0.05, 0.7] : null, head: null };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The eyepiece that measures power, and bursts.
// ═════════════════════════════════════════════════════════════════════════

const DIGITS: readonly SpriteKind[] = [
  'meterDigit0',
  'meterDigit1',
  'meterDigit2',
  'meterDigit3',
  'meterDigit4',
  'meterDigit5',
  'meterDigit6',
  'meterDigit7',
  'meterDigit8',
  'meterDigit9',
];
/** Where the close-up of the readout hangs, and its numerals. */
const PANEL_X = 38;
const PANEL_Y = -38;
const DIGIT_STEP = 7.4;
const DIGIT_SIZE = 1.75;
/** The most the readout can show. */
const METER_MAX = 99_999;

const meterOn = (q: number): number => smoothstep(0.02, 0.07, q);
/** The cut to the far figure, and the cut back to the lens. */
const FAR_IN = 0.3;
const FAR_OUT = 0.4;
const meterBurst = (q: number): number => smoothstep(0.68, 0.684, q);
const meterRead = (q: number): number => smoothstep(0.13, 0.64, q);
const meterSmug = (q: number): number => bell(q, 0.05, 0.1, 0.3, 0.38);
const meterDoubt = (q: number): number => bell(q, 0.32, 0.38, 0.45, 0.5);
const meterAlarm = (q: number): number => bell(q, 0.45, 0.52, 0.68, 0.7);
const meterOverload = (q: number): number => bell(q, 0.6, 0.62, 0.675, 0.684);
const meterDazed = (q: number): number => smoothstep(0.69, 0.72, q);
/** The number on the readout: slow at first, then faster and faster. */
const meterValue = (read: number): number => Math.floor(4 + 10 ** (5.05 * read ** 1.7));

/**
 * The power-measuring eyepiece. A green lens over one eye, a housing over the
 * ear: a tap on the side, a beep, and a marker tracks the target while the
 * numerals climb, slowly, then faster and faster. A cut wide shows what it is
 * reading: far across the ground, a small figure in a rising pillar of golden
 * light. Back on the lens, the number runs away. Its look goes from smug to
 * doubtful to alarmed; the readout runs off the end and garbles, sparks fly,
 * and it bursts with a pop and a puff of smoke, leaving soot on its face and
 * a dazed blink.
 */
const powerLevelReadout: SuperpowerDef = {
  title: 'Power Level Readout',
  // The eyepiece takes the face; a sleek armoured suit for the reader.
  costume: { body: 'battleArmour' },
  ms: 8_000,
  pose(p, { q, e, k }) {
    const smug = meterSmug(q);
    const doubt = meterDoubt(q);
    const alarm = meterAlarm(q);
    const overload = meterOverload(q);
    const burst = bell(q, 0.678, 0.684, 0.7, 0.74);
    const dazed = meterDazed(q);
    // Smug: half-lidded, looking down its nose at the target.
    blend(p, halfLid, 0.8 * smug * k);
    p.gazeX = lerp(p.gazeX, -0.25, Math.max(smug, doubt) * k);
    p.gazeY = lerp(p.gazeY, 0.1, smug * k);
    p.rot -= 4 * smug * k;
    // Doubt: one eye opens wider. Is it broken?
    p.asym = lerp(p.asym, 0.45, doubt * k);
    p.slant = lerp(p.slant, 10, doubt * k);
    // Alarm: wide eyes, leaning away, trembling.
    blend(p, wide, alarm * k);
    p.slant = lerp(p.slant, 14, alarm * k);
    p.y -= 2 * alarm * k;
    p.rot += 5 * alarm * k;
    p.x += (0.4 * alarm + 1.1 * overload) * Math.sin(e / 19) * k;
    // The burst knocks it back.
    p.rot += 8 * burst * k;
    p.x += 3 * burst * k;
    blend(p, squeeze, burst * k);
    // Dazed: round dot eyes, two slow blinks.
    blend(p, round, 0.8 * dazed * (1 - burst) * k);
    const blink = Math.max(bell(q, 0.76, 0.765, 0.775, 0.785), bell(q, 0.82, 0.825, 0.835, 0.845));
    p.open = lerp(p.open, 0, blink * k);
    p.dash = lerp(p.dash, 1, blink * k);
    p.gazeX = lerp(p.gazeX, 0, dazed * k);
    p.y += 1.2 * dazed * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const [left, right] = kit.body.eyes;
    const cx = (left.x + right.x) / 2;
    const cy = (left.y + right.y) / 2;
    const tilt = kit.body.rot;
    const on = meterOn(q);
    const burst = meterBurst(q);
    const read = meterRead(q);
    const overload = meterOverload(q);
    const dazed = meterDazed(q);
    const worn = on * (1 - burst);

    // The shots: medium as it switches on; close on the lens as the numbers start;
    // a cut wide to the light rising far off across the ground; close again as
    // the readout runs away; a jolt and a medium shot for the burst and the daze.
    // The two cuts to and from the far figure are full changes of scene, each on a flare of its light.
    // The close-ups are framed so the whole body and the readout beside it stay in the picture.
    if (q < 0.12) kit.camera(1.05, 4);
    else if (q < FAR_IN) kit.camera(lerp(1.12, 1.18, smoothstep(0.12, FAR_IN, q)), 18);
    else if (q < FAR_OUT) kit.camera(0.55, -62);
    else if (q < 0.682) kit.camera(lerp(1.16, 1.24, smoothstep(FAR_OUT, 0.68, q)), 18, 0, 4 * meterAlarm(q));
    else kit.camera(1.1, 6);
    if (kit.once('cutFar', FAR_IN)) {
      kit.cut();
      kit.spawn({ kind: 'glint', life: 260, x: -140 - kit.body.x, y: GROUND - 40 - kit.body.y, scale0: 4, scale1: 1 });
    }
    if (kit.once('cutBack', FAR_OUT)) kit.cut();
    kit.shake(1.2 * overload);
    if (kit.once('burstJolt', 0.682)) kit.jolt(4);

    // Far off across the ground, the power it is reading: a small figure in a pillar of light that rises with the number.
    // Drawn only in the wide shot, between the two cuts, so it never sits over the close-ups.
    if (q >= FAR_IN && q < FAR_OUT) {
      // Short enough to stay inside the wide frame: it rises as the number climbs.
      const rise = 0.42 + 0.4 * read;
      kit.back('veilDark', -62 - kit.body.x, -40 - kit.body.y, 0, 2.4, 0.35);
      kit.back('p01Ground', -62 - kit.body.x, GROUND - kit.body.y, 0, 0.7, 1);
      kit.back('p01Pillar', -140 - kit.body.x, GROUND - kit.body.y, 0, rise * (1 + 0.03 * Math.sin(e / 40)), 1);
      kit.back('p01Rival', -140 - kit.body.x, GROUND - 10 - kit.body.y, 0, 1, 1);
    }

    // A tap on the side of the housing switches it on.
    // Later, in doubt, a sharp knock on it to see if it is broken.
    const tap = Math.max(bell(q, 0.05, 0.085, 0.11, 0.15), bell(q, 0.39, 0.405, 0.425, 0.445));
    if (tap > 0.01) kit.front('hand', lerp(36, cx + 27.5, tap), lerp(14, cy - 1, tap), 0, 1, tap);
    if (kit.once('beep', 0.09)) kit.shout('ピピッ', cx + 32, cy - 22, 8, 'fxGreen', 0.8, 600);
    if (kit.once('knock', 0.41)) kit.shout('コンッ', cx + 36, cy + 8, -6, 'fxGrey', 0.8, 600);

    if (worn > 0.01) {
      const jolt = 0.7 * Math.sin(e / 9) * overload;
      kit.front('scope', cx + jolt, cy, tilt, 1, worn);
      if (read > 0) {
        // The lens: a live display and a marker tracking the target, faster as the number climbs.
        const rate = lerp(220, 40, read);
        kit.front(Math.floor(e / rate) % 2 === 0 ? 'scopeReadA' : 'scopeReadB', cx + 10.9 + jolt, cy - 1.6, tilt, 1, 0.9 * worn);
        const track = e * (1 + 3 * read);
        kit.front('meterReticle', cx + 10.4 + jolt + 3.4 * Math.sin(track / 260), cy - 2 + 3.2 * Math.cos(track / 330), 0, 0.9, worn);

        // The close-up: the numerals, right-aligned, climbing; garbled once they run off the end.
        const panel = smoothstep(0.12, 0.16, q) * (1 - burst);
        const value = meterValue(read);
        const over = value > METER_MAX || overload > 0.3;
        const shown = Math.min(value, METER_MAX);
        const count = over ? 5 : Math.max(1, Math.floor(Math.log10(shown)) + 1);
        const strobe = over && Math.floor(e / 45) % 2 === 0 ? 0.4 : 1;
        kit.front('meterPanel', PANEL_X + jolt, PANEL_Y, 0, 1, panel);
        let rest = shown;
        for (let i = 0; i < count; i++) {
          const glyph = over ? (Math.floor(e / 40) + i * 3) % 10 : rest % 10;
          rest = Math.floor(rest / 10);
          kit.front(DIGITS[glyph] ?? 'meterDigit8', PANEL_X + 16 - i * DIGIT_STEP + jolt, PANEL_Y, 0, DIGIT_SIZE, panel * strobe);
        }

        // Beeping, faster and faster; once it overloads, sparks.
        if (q < 0.68 && kit.every(overload > 0.2 ? 60 : lerp(480, 110, read), 'readout')) {
          if (overload > 0.2) {
            const angle = -Math.PI / 2 + (kit.random() - 0.3) * 2.4;
            kit.spawn({ kind: kit.flip() > 0 ? 'spark' : 'bolt', life: 260, x: cx + 25, y: cy - 3, vx: 70 * Math.cos(angle), vy: 70 * Math.sin(angle), scale0: 1.1, scale1: 0.4, rot0: 360 * kit.random() });
          } else if (q > 0.18) {
            kit.shout('ピッ', cx + 34 + 6 * kit.random(), cy + 4 - 8 * kit.random(), 6, 'fxGreen', 0.55 + 0.25 * read, 380);
          }
        }
      }
    }
    if (kit.once('sweat1', 0.5)) kit.sweat();
    if (kit.once('sweat2', 0.6)) kit.sweat();

    // The burst: an impact frame, a pop, smoke, bits of lens.
    kit.flash(0.8 * bell(q, 0.679, 0.682, 0.69, 0.7));
    if (kit.once('burst', 0.682)) {
      kit.spawn({ kind: 'burst', life: 240, x: cx + 14, y: cy - 2, scale0: 0.5, scale1: 1.3 });
      kit.shout('ボンッ', cx + 30, cy - 30, 10, 'fxOrange', 1.4, 1_000);
      for (let i = 0; i < 5; i++) {
        const angle = -Math.PI * (0.1 + 0.8 * (i / 4));
        kit.spawn({ kind: 'meterShard', life: 700, x: cx + 12, y: cy - 2, vx: 80 * Math.cos(angle) + 20, vy: 80 * Math.sin(angle), gravity: 180, scale0: 1.3, scale1: 1, spin: 400 * kit.flip() });
        kit.spawn({ kind: 'puff', life: 900, x: cx + 10 + 14 * (kit.random() - 0.3), y: cy - 4 - 10 * kit.random(), vx: 16 * (kit.random() - 0.3), vy: -14, scale0: 1.2, scale1: 2.4 });
      }
    }

    // After: soot round the eye, a wisp of smoke, a small cough.
    if (dazed > 0.01) {
      kit.front('meterSoot', cx, cy + 2.5, tilt, 1, dazed * (1 - smoothstep(0.92, 0.955, q)));
      if (q < 0.84 && kit.every(240)) {
        kit.spawn({ kind: 'puff', life: 900, x: cx + 20, y: cy - 16, vx: 3, vy: -14, wobble: 3, wobbleRate: 2, scale0: 0.6, scale1: 1.3 });
      }
    }
    if (kit.once('cough', 0.9)) kit.spawn({ kind: 'puff', life: 500, x: 4, y: 12, vx: 10, vy: -6, scale0: 0.5, scale1: 0.9 });
    // A hand wipes the soot off.
    const wipe = bell(q, 0.905, 0.92, 0.945, 0.96);
    if (wipe > 0.01) kit.front('hand', cx + 12 + 7 * Math.sin(e / 45), cy + 3, 0, 1, wipe);

    const smug = meterSmug(q);
    const alarm = meterAlarm(q);
    const cough = bell(q, 0.895, 0.9, 0.91, 0.92);
    return {
      mouth:
        cough > 0.05
          ? [0.45 * cough, 0]
          : burst > 0.5 && q < 0.74
            ? [0.7, 0]
            : alarm > 0.1
              ? [0.55 * alarm, 0]
              : smug > 0.1
                ? [0.02, 0.8 * smug]
                : null,
      head: null,
    };
  },
};

export const SUPERPOWERS_01: Record<string, SuperpowerDef> = { chargedPalmBeam, gatheredEnergySphere, mirrorStepMerge, twoFingerTeleport, powerLevelReadout };
