/**
 * Superpowers: machines. A machine that goes berserk, a barrier of
 * orange octagons, a ring of applause under a blank blue sky, a drill that
 * pierces the clouds, a folded-arm rise on a lift through a ship's deck in a
 * storm, three machines docking, and rocket boots. Each is directed in shots
 * with the camera, and what is thrown, dropped or knocked off falls with weight.
 *
 * Each entry is a `SuperpowerDef` (see ../superpower-kit.ts); golden-transformation.ts is
 * the worked example. Names are generic: no show, character or technique
 * names anywhere in this file. The drawings are in ../sprites/superpowers/machines-and-barriers.ts.
 * Beats are written in milliseconds and turned into fractions of the move,
 * so the fast things (a leap, a snap, a flash) keep their real speed.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, jitter, springAt, tossAt } from '../physics';
import type { Flight, Toss } from '../physics';
import { lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const TAU = Math.PI * 2;
/** The ledge it stands on, in body units. */
const GROUND = 26;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Eased with a little overshoot, for things that pop out and settle. */
const popOut = (t: number): number => {
  const u = clamp01(t) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};
/** Progress through `from..to`, 0..1, straight. */
const span = (q: number, from: number, to: number): number => clamp01((q - from) / (to - from));

/** Centre of the eyes this frame, for anything worn over them. */
function eyesMid(kit: SuperKit): { x: number; y: number } {
  const [left, right] = kit.body.eyes;
  MID.x = (left.x + right.x) / 2;
  MID.y = (left.y + right.y) / 2;
  return MID;
}
const MID = { x: 0, y: 0 };
/** A shared scratch point for the position helpers below. */
const AT = { x: 0, y: 0 };
/** Where its mouth is. */
const MOUTH_Y = 11.6;
const DEG = 180 / Math.PI;
/** A point on the body, turned with it by `rot` degrees. Hands back the same object each call: read it before the next. */
function onBody(rot: number, x: number, y: number): typeof ON {
  const a = rot / DEG;
  ON.x = x * Math.cos(a) - y * Math.sin(a);
  ON.y = x * Math.sin(a) + y * Math.cos(a);
  return ON;
}
const ON = { x: 0, y: 0 };

// ── the berserk lunge ────────────────────────────────────────────────────────

const BERSERK_MS = 8_400;
/** The heartbeats in the dark, closer and closer together. */
const BEATS = [700, 1_350, 1_900, 2_300] as const;
const BEAT_NAMES = ['beat0', 'beat1', 'beat2', 'beat3'] as const;
const B_EYES = 2_700;
const B_CRACK = 3_150;
const B_ROAR = 3_300;
const B_SNAP = 3_750;
const B_FOURS = 4_350;
const B_LEAP = 4_900;
const B_LAND = 5_200;
/** Everything holds still this long at the landing, so it hits hard. */
const B_STOP = 90;
const B_HOWL = 5_800;
const B_OUT = 6_650;
/** Three sheepish hops home, and where each one lands. */
const HOPS = [7_050, 7_380, 7_700] as const;
const HOP_MS = 300;
const HOP_NAMES = ['hop0', 'hop1', 'hop2'] as const;
/** The boulder it pounces on, far to the right, and its size. */
const ROCK_X = 140;
const ROCK_S = 2.1;
/** The top of the boulder, and where the body sits crouched on it. */
const ROCK_TOP = GROUND - 36.6 * ROCK_S;
const PERCH_X = ROCK_X - 4;
const PERCH_Y = ROCK_TOP - 19;
/** Where it coils before the pounce. */
const COIL_X = -8;
const COIL_Y = 9;
/** The path home: down off the boulder and two more hops. */
const HOP_FROM = [[PERCH_X, PERCH_Y], [88, 0], [40, 0]] as const;
const HOP_TO = [[88, 0], [40, 0], [0, 0]] as const;
const HOP_HIGH = [10, 18, 14] as const;

/** Where the body is: still, coiled, in the air, perched on the boulder, hopping home. */
function lungeAt(ms: number): typeof AT {
  const coil = smoothstep(B_FOURS, B_FOURS + 260, ms);
  const draw = bell(ms, B_LEAP - 160, B_LEAP - 40, B_LEAP, B_LEAP + 1);
  AT.x = COIL_X * coil - 5 * draw;
  AT.y = COIL_Y * coil + 2 * draw;
  if (ms >= B_LEAP && ms < B_LAND) {
    const t = span(ms, B_LEAP, B_LAND);
    arcAt(t * (1.25 - 0.25 * t), COIL_X - 5, COIL_Y + 2, PERCH_X, PERCH_Y, 46, AT);
  } else if (ms >= B_LAND && ms < HOPS[0]) {
    AT.x = PERCH_X;
    AT.y = PERCH_Y;
  } else if (ms >= HOPS[0]) {
    for (let i = HOPS.length - 1; i >= 0; i--) {
      if (ms < HOPS[i]!) continue;
      const from = HOP_FROM[i]!;
      const to = HOP_TO[i]!;
      arcAt(span(ms, HOPS[i]!, HOPS[i]! + HOP_MS), from[0], from[1], to[0], to[1], HOP_HIGH[i]!, AT);
      break;
    }
  }
  return AT;
}
/** A heartbeat: a quick thump that dies away. */
function heartbeat(ms: number): number {
  let most = 0;
  for (const at of BEATS) most = Math.max(most, bell(ms, at - 30, at, at + 60, at + 240));
  return most;
}
/** How much taller (or squatter) the body is now, so worn things can sit on its head. */
function berserkTall(ms: number, e: number): number {
  const roar = bell(ms, B_ROAR, B_ROAR + 120, B_FOURS - 150, B_FOURS);
  const crouch = bell(ms, B_FOURS, B_FOURS + 260, B_LEAP - 40, B_LEAP);
  const flight = bell(ms, B_LEAP, B_LEAP + 40, B_LAND - 40, B_LAND);
  const perched = bell(ms, B_LAND + B_STOP, B_LAND + 300, HOPS[0], HOPS[0] + 60);
  const howl = bell(ms, B_HOWL, B_HOWL + 120, B_HOWL + 650, B_HOWL + 850);
  // The landing: squashed flat through the hit-stop, then springing back.
  const squash = ms < B_LAND ? 0 : ms < B_LAND + B_STOP ? 1 : springAt((ms - B_LAND - B_STOP) / 1_000, 2.6, 7);
  let hop = 0;
  for (const at of HOPS) hop += 0.1 * bell(ms, at - 60, at, at + 30, at + 90) - 0.12 * bell(ms, at + HOP_MS - 10, at + HOP_MS + 30, at + HOP_MS + 60, at + HOP_MS + 160);
  return (
    0.07 * heartbeat(ms) +
    0.12 * roar -
    0.22 * crouch +
    0.2 * flight -
    0.3 * squash -
    (0.12 + 0.035 * Math.sin(e / 140)) * perched +
    0.08 * howl +
    hop
  );
}

/**
 * Gone berserk. A machine slumped in the dark, powered down, its shoulders
 * clamped in restraints. A heartbeat, another, faster; its eyes snap alight.
 * The bolted jaw cracks open and it roars at the sky, and the restraints burst
 * off its shoulders and crash to the ground. It drops on all fours, coils, and
 * pounces clean across the ground onto a boulder, landing so hard the rock
 * splits; it crouches on top, steam pouring off it, and howls again. Then the
 * light goes out of its eyes; it blinks, finds itself on a rock, and hops
 * sheepishly home.
 */
const restrainedBeastPounce: SuperpowerDef = {
  title: 'Restrained Beast Pounce',
  ms: BERSERK_MS,
  pose(p, { q, e, k }) {
    const ms = q * BERSERK_MS;
    const slump = bell(ms, 150, 600, B_EYES - 100, B_EYES + 150);
    const lit = bell(ms, B_EYES, B_EYES + 50, B_OUT, B_OUT + 200);
    const roar = bell(ms, B_ROAR, B_ROAR + 120, B_FOURS - 150, B_FOURS);
    const crouch = bell(ms, B_FOURS, B_FOURS + 260, B_LEAP - 40, B_LEAP);
    const flight = bell(ms, B_LEAP, B_LEAP + 40, B_LAND - 40, B_LAND);
    const perched = bell(ms, B_LAND, B_LAND + 120, HOPS[0], HOPS[0] + 60);
    const howl = bell(ms, B_HOWL, B_HOWL + 120, B_HOWL + 650, B_HOWL + 850);
    const lost = bell(ms, B_OUT, B_OUT + 150, BERSERK_MS - 300, BERSERK_MS);
    const at = lungeAt(ms);
    p.x += at.x * k;
    p.y += at.y * k;
    p.stretch += berserkTall(ms, e) * k;
    // Slumped and dead: sagging, head lolled, eyes shut flat.
    blend(p, asleep, slump * k);
    p.y += 4 * slump * k;
    p.pear += 0.2 * slump * k;
    p.rot += 9 * slump * k;
    p.gazeY = lerp(p.gazeY, 0.6, slump * k);
    // Lit: a fixed, fierce stare.
    blend(p, fierce, lit * (1 - lost) * k);
    p.slant -= 9 * lit * (1 - lost) * k;
    // The roar: head thrown back to the sky, shaking.
    p.rot -= 16 * roar * k;
    p.y -= 3 * roar * k;
    p.x += 1.3 * Math.sin(e / 17) * roar * k;
    p.gazeY = lerp(p.gazeY, -0.8, Math.max(roar, howl) * k);
    // On all fours, low and wide, glaring at its prey.
    p.pear += 0.14 * crouch * k;
    p.rot += 12 * crouch * k;
    p.gazeX = lerp(p.gazeX, 1, Math.max(crouch, flight) * k);
    p.gazeY = lerp(p.gazeY, 0.05, crouch * k);
    // In the air: flung out along the leap.
    p.rot += 24 * flight * k;
    // Crouched on top of it, heaving, glaring down; the howl throws its head back.
    p.gazeX = lerp(p.gazeX, -0.5, perched * (1 - howl) * (1 - lost) * k);
    p.gazeY = lerp(p.gazeY, 0.5, perched * (1 - howl) * (1 - lost) * k);
    p.rot -= 18 * howl * k;
    // The light goes out: blinking, lost, looking about.
    blend(p, round, lost * k);
    p.gazeX = lerp(p.gazeX, 0.7 * Math.sin(e / 230), lost * k);
    p.gazeY = lerp(p.gazeY, 0.3, lost * k);
    p.blush = lerp(p.blush * (1 - Math.max(slump, lit)), 0.5, bell(ms, HOPS[0], HOPS[0] + 200, BERSERK_MS - 300, BERSERK_MS) * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * BERSERK_MS;
    const wx = -body.x;
    const wy = -body.y;
    const dark = bell(ms, 0, 500, B_OUT, 7_400);
    const slump = bell(ms, 150, 600, B_EYES - 100, B_EYES + 150);
    const lit = bell(ms, B_EYES, B_EYES + 50, B_OUT, B_OUT + 200);
    const roar = bell(ms, B_ROAR, B_ROAR + 120, B_FOURS - 150, B_FOURS);
    const crouch = bell(ms, B_FOURS, B_FOURS + 260, B_LEAP - 40, B_LEAP);
    const flight = ms >= B_LEAP && ms < B_LAND;
    const perched = bell(ms, B_LAND, B_LAND + 120, HOPS[0], HOPS[0] + 60);
    const howl = bell(ms, B_HOWL, B_HOWL + 120, B_HOWL + 650, B_HOWL + 850);
    const beat = heartbeat(ms);
    const tall = 1 + berserkTall(ms, e);
    const rot = body.rot;

    // The shots: close in the dark, pushing in; tight on the eyes; the roar, tilted; wide for the pounce;
    // in on the perch; back home.
    // Each change of framing is a slow push or pull, never a lurch.
    if (ms < B_EYES - 200) kit.camera(1.1 + 0.2 * smoothstep(300, B_EYES - 200, ms), 0, 2);
    else if (ms < B_CRACK) kit.camera(lerp(1.3, 1.45, smoothstep(B_EYES - 200, B_EYES + 100, ms)), 0, -4);
    else if (ms < B_FOURS - 300) {
      const out = smoothstep(B_CRACK, B_CRACK + 900, ms);
      kit.camera(lerp(1.45, 0.95, out), 8 * out, -16, -5 * out);
    } else if (ms < B_LAND + 500) {
      const out = smoothstep(B_FOURS - 300, B_FOURS + 400, ms);
      kit.camera(lerp(0.95, 0.55, out), lerp(8, 72, out), -22, lerp(-5, 0, out));
    }
    else if (ms < HOPS[0]) kit.camera(0.82, 112, -50 + 6 * smoothstep(B_HOWL, B_HOWL + 400, ms));
    else kit.camera(lerp(0.62, 0.95, smoothstep(HOPS[0], HOPS[2] + HOP_MS, ms)), lerp(90, 0, smoothstep(HOPS[0], HOPS[2] + HOP_MS, ms)), lerp(-30, -6, smoothstep(HOPS[0], HOPS[2] + HOP_MS, ms)));
    kit.shake(0.5 * beat + 1.4 * roar + 0.9 * howl);

    // The world: dark, a red glow low on the horizon once it wakes, and the ground in the wide shots.
    if (dark > 0.01) {
      kit.back('veilDark', 70 + wx, -60 + wy, 0, 1.9, 0.9 * dark);
      kit.back('p19Dusk', 70 + wx, GROUND + wy, 0, 1, 0.75 * lit * dark);
      kit.back('p19Ground', 60 + wx, GROUND + wy, 0, 1, smoothstep(B_FOURS - 200, B_FOURS, ms) * dark);
    }
    // The boulder, waiting off to the right; split once it has been landed on.
    const rockIn = bell(ms, B_FOURS - 300, B_FOURS, BERSERK_MS - 750, BERSERK_MS - 380);
    if (rockIn > 0.01) {
      const tremble = ms > B_LAND + B_STOP && ms < B_LAND + 400 ? 1.4 * jitter(kit.now, 3) : 0;
      kit.back('p19Boulder', ROCK_X + tremble + wx, GROUND + wy, 0, ROCK_S, rockIn);
      if (ms >= B_LAND) kit.back('p19BoulderCrack', ROCK_X + tremble + wx, GROUND + wy, 0, ROCK_S, rockIn);
    }

    // Powered down: a dark wash, lifted by each heartbeat.
    kit.tint('fxBlack', 0.34 * dark * (1 - lit) * (1 - 0.7 * beat));
    // The horned cap it wears, turned with its head.
    // At the very end it powers down with a puff and the cap is gone.
    const capOn = 1 - smoothstep(BERSERK_MS - 420, BERSERK_MS - 220, ms);
    const cap = onBody(rot, 0, 0);
    if (capOn > 0.01) kit.front('p19Horn', cap.x, cap.y + 26 * (1 - tall) - 14 * (1 - capOn), rot, capOn);
    if (kit.once('capOff', (BERSERK_MS - 380) / BERSERK_MS)) kit.spawn({ kind: 'puff', life: 500, x: 0, y: -30, vy: -20, scale0: 1.4, scale1: 2.6 });
    // The eyes, burning gold.
    const glow = lit * (ms < B_OUT ? 1 : 0);
    if (glow > 0.3) kit.eyes('fxGold');
    if (glow > 0.01) {
      for (const eye of body.eyes) kit.front('p19EyeGlow', eye.x, eye.y, rot, 1 + 0.15 * Math.sin(e / 60), 0.85 * glow);
    }

    // The restraints, clamped on its shoulders until they burst.
    if (ms < B_SNAP) {
      const strain = ms > B_ROAR ? 0.9 * Math.sin(e / 14) : 0;
      const right = onBody(rot, 19 + strain, -13);
      kit.front('p19Clamp', right.x, right.y + 10 * (1 - tall), rot, 1);
      const left = onBody(rot, -19 - strain, -13);
      kit.front('p19Clamp', left.x, left.y + 10 * (1 - tall), rot, 1, 1, -1);
    }
    // The jaw: bolted shut, then forced open; after the roar it pants through bared fangs.
    const mouth = onBody(rot, 0, MOUTH_Y * tall);
    if (ms < B_CRACK) kit.front('p19Seam', mouth.x, mouth.y, rot, 1, smoothstep(0, 400, ms));
    const maw = bell(ms, B_CRACK, B_CRACK + 100, B_OUT - 100, B_OUT + 50);
    if (maw > 0.01) kit.front('p19Maw', mouth.x, mouth.y + 1, rot, maw * (0.62 + 0.42 * Math.max(roar, howl) + 0.05 * Math.sin(e / 130)), Math.min(1, maw * 2));

    // The heartbeats: a dull red pulse going out through the dark, a little louder each time.
    for (let i = 0; i < BEATS.length; i++) {
      if (!kit.once(BEAT_NAMES[i]!, BEATS[i]! / BERSERK_MS)) continue;
      kit.spawn({ kind: 'p19Pulse', life: 650, scale0: 0.7, scale1: 2.2 + 0.3 * i });
      kit.shout('ドクン', i % 2 === 0 ? 30 : -32, -30 - 3 * i, i % 2 === 0 ? 8 : -8, 'fxRed', 0.75 + 0.12 * i, 650);
      kit.jolt(0.8 + 0.4 * i);
    }

    // The eyes light.
    if (kit.once('eyes', B_EYES / BERSERK_MS)) {
      for (const eye of body.eyes) kit.spawn({ kind: 'glint', life: 450, x: eye.x + 3, y: eye.y - 7, scale0: 0.4, scale1: 1.6, spin: 120 });
      kit.shout('ギンッ', 22, -24, 8, 'fxGold', 0.75, 700);
    }
    kit.flash(0.3 * bell(ms, B_EYES - 10, B_EYES, B_EYES + 30, B_EYES + 70));

    // The jaw cracks, and the roar.
    if (kit.once('crack', B_CRACK / BERSERK_MS)) {
      kit.shout('バキッ', 30, 20, 10, 'paper', 0.9, 600);
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'spark', life: 420, x: side * 13, y: MOUTH_Y, vx: side * (40 + 14 * i), vy: -40 + 10 * i, drag: 3, scale0: 0.9, scale1: 0.3, spin: 200 });
      }
    }
    if (roar > 0.01) {
      kit.back(Math.floor(e / 70) % 2 === 0 ? 'focusA' : 'focusB', 0, -6, 0, 1.4, 0.65 * roar);
      if (roar > 0.5 && kit.every(240)) kit.spawn({ kind: 'shockRing', life: 520, y: 4, scale0: 0.5, scale1: 2.4 });
    }
    if (kit.once('roar', (B_ROAR + 60) / BERSERK_MS)) kit.shout('オオオオォッ!!', -40, -54, -8, 'fxGreen', 1.5, 1_200);

    // The restraints burst off, spin away, and crash to the ground.
    kit.flash(0.6 * bell(ms, B_SNAP - 10, B_SNAP, B_SNAP + 30, B_SNAP + 60));
    if (kit.once('snap', B_SNAP / BERSERK_MS)) {
      kit.jolt(4);
      kit.shout('バキィン', 26, -50, 10, 'fxWhite', 1.1, 800);
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'p19Clamp', life: 3_200, x: side * 20, y: -14, vx: side * (70 + 20 * side), vy: -170, gravity: 520, floor: GROUND - 7 - body.y, bounce: 0.32, spin: side * 520, scale0: 1, scale1: 1 });
        for (let i = 0; i < 3; i++) {
          kit.spawn({ kind: 'spark', life: 420, x: side * 20, y: -16, vx: side * (50 + 40 * i), vy: -80 + 40 * i, drag: 3, scale0: 1.1, scale1: 0.3, spin: 240 });
        }
        kit.spawn({ kind: 'steamPuff', life: 1_000, x: side * 20, y: -18, vx: side * 24, vy: -34, scale0: 0.6, scale1: 1.7 });
      }
    }

    // On all fours: hands planted ahead, feet behind, a growl.
    if (crouch > 0.01 && !flight) {
      kit.hand(16, 22);
      kit.hand(30, 19);
      kit.front('foot', -17, 21, 0, 1.1, crouch);
      kit.front('foot', -5, 23, 0, 1.1, crouch);
      if (kit.every(180)) kit.spawn({ kind: 'dust', life: 500, x: -20, y: 22, vx: -30, vy: -8, scale0: 1, scale1: 2 });
    } else if (flight) {
      // Claws out, reaching for it.
      kit.hand(28, -6);
      kit.hand(24, 10);
    } else if (perched > 0.01 && ms < HOPS[0]) {
      // Gripping the top of the boulder.
      kit.hand(-15, 22);
      kit.hand(17, 22);
    } else if (ms < B_FOURS) {
      // Arms hanging dead, then fists up and shaking in the roar.
      kit.hand(-23 - 3 * roar, lerp(17, 6, roar) + 3 * slump);
      kit.hand(23 + 3 * roar, lerp(17, 6, roar) + 3 * slump);
    } else {
      kit.hand(-24, 14);
      kit.hand(24, 14);
    }
    if (kit.once('growl', (B_FOURS + 150) / BERSERK_MS)) kit.shout('グルルル…', 8, -48, -6, 'fxGreen', 1.4, 800);

    // The pounce: a purple smear of speed back along its path.
    if (kit.once('leap', B_LEAP / BERSERK_MS)) {
      kit.shout('ダッ', -10, 0, -10, 'paper', 1.6, 600);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 700, x: -16 + 8 * i, y: 22, vx: -60 - 20 * i, vy: -20, drag: 2, scale0: 1.4, scale1: 3 });
    }
    const trail = ms >= B_LEAP ? 1 - smoothstep(B_LAND, B_LAND + 120, ms) : 0;
    if (trail > 0.01) {
      // From where it left the ground to where it is now.
      const dx = -body.x + COIL_X - 5;
      const dy = -body.y + COIL_Y + 2;
      const len = Math.hypot(dx, dy);
      if (len > 8) kit.back('p19Smear', 0, 0, (Math.atan2(-dy, -dx) * 180) / Math.PI, 4.6, 0.9 * trail, len / 46);
    }
    if (flight && kit.every(40)) kit.spawn({ kind: 'dashLine', life: 200, x: -30, y: -8 + 18 * (kit.random() - 0.5), rot0: -20, scale0: 1.6, scale1: 0.8 });

    // The landing: a white frame and a held instant, then the blow, the rubble, the wave.
    const whiteOut = bell(ms, B_LAND - 5, B_LAND, B_LAND + 50, B_LAND + 80);
    kit.flash(whiteOut);
    if (whiteOut > 0.01) kit.front('veilWhite', 0, 20, 0, 1.1, 0.5 * whiteOut);
    if (kit.once('land', (B_LAND + B_STOP) / BERSERK_MS)) {
      kit.jolt(9);
      kit.shout('ドンッ!!', -40, -60, -8, 'fxWhite', 2.2, 1_100);
      kit.spawn({ kind: 'shockRing', life: 600, y: 22, scale0: 0.6, scale1: 3.4 });
      const floor = GROUND - body.y;
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({
          kind: i < 5 ? 'p19Chunk' : 'pebble',
          life: 2_200,
          x: side * (6 + 10 * kit.random()),
          y: 24,
          vx: side * (40 + 120 * kit.random()),
          vy: -(140 + 160 * kit.random()),
          gravity: 560,
          floor,
          bounce: 0.38,
          spin: side * (200 + 300 * kit.random()),
          scale0: i < 5 ? 1.3 + 0.6 * kit.random() : 1.2 + 0.8 * kit.random(),
          scale1: 1,
        });
      }
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'smokePuff', life: 1_100, x: side * 30, y: floor - 6, vx: side * 50, vy: -10, drag: 2, scale0: 1.2, scale1: 2.8 });
      }
    }

    // Perched: steam pouring off its shoulders and out of its jaws, a rumbling breath.
    if (perched > 0.3 && ms < B_OUT && kit.every(110, 'perch')) {
      const side = kit.flip();
      kit.spawn({ kind: 'steamPuff', life: 1_300, x: side * 24, y: -20, vx: side * 18, vy: -48, scale0: 0.45, scale1: 1.5 });
    }
    if (perched > 0.3 && ms < B_OUT && kit.every(340)) kit.spawn({ kind: 'steamPuff', life: 900, x: 14, y: 14, vx: 40, vy: -10, scale0: 0.4, scale1: 1.1 });
    if (kit.once('hiss', (B_LAND + 350) / BERSERK_MS)) kit.shout('シュウウウ…', 44, -6, 8, 'paper', 1.1, 1_200);
    // The howl at the sky from the top of the rock.
    if (howl > 0.01) kit.back(Math.floor(e / 70) % 2 === 0 ? 'focusA' : 'focusB', 0, -8, 0, 1.6, 0.5 * howl);
    if (kit.once('howl', (B_HOWL + 60) / BERSERK_MS)) {
      kit.shout('ウオオオォ…!', -56, -46, -8, 'fxGreen', 1.3, 1_000);
    }

    // The light goes out. Where am I?
    if (kit.once('out', B_OUT / BERSERK_MS)) {
      kit.spawn({ kind: 'smokePuff', life: 700, x: 0, y: -26, vy: -20, scale0: 0.4, scale1: 1 });
    }
    if (kit.once('sweat', (B_OUT + 200) / BERSERK_MS)) kit.sweat();
    if (kit.once('huh', (B_OUT + 250) / BERSERK_MS)) kit.shout('…?', -30, -44, -6, 'paper', 1.3, 900);
    for (let i = 0; i < HOPS.length; i++) {
      if (kit.once(HOP_NAMES[i]!, (HOPS[i]! + HOP_MS) / BERSERK_MS)) kit.spawn({ kind: 'dust', life: 500, x: 0, y: 25, vx: -20, scale0: 0.8, scale1: 1.6 });
    }
    if (kit.once('pyon', HOPS[0] / BERSERK_MS)) kit.shout('ぴょん', -24, -40, -8, 'paper', 1.2, 600);

    const said: [number, number] | null = maw > 0.05 ? [0, 0] : ms > B_OUT ? [0.15, 0] : null;
    return { mouth: said, head: null };
  },
};

// ── the barrier ──────────────────────────────────────────────────────────────

const BARRIER_MS = 7_600;
const H_RUMBLE = 300;
const H_THROWN = 1_250;
const H_RAISE = 1_450;
const H_HIT = 2_300;
/** Everything holds still this long when the boulder strikes. */
const H_STOP = 90;
const H_SLIDE = 3_700;
const H_FIELD_OFF = 4_300;
const H_KNOCK_1 = 5_050;
const H_KNOCK_2 = 5_400;
const H_BONK = 5_800;
/** The boulder gives up and falls apart. */
const H_CRUMBLE = 6_250;
/** Where the barrier stands in the world (its middle), and how far it is seen side on. */
const FIELD_X = 64;
const FIELD_Y = -38;
const FIELD_S = 1.5;
const FIELD_SX = 0.5;
/** The thrown boulder: its size, how far its middle sits above its foot, where it comes from, where it stops. */
const STONE_S = 1.8;
const STONE_MID = 18 * STONE_S;
const FROM_X = 300;
const FROM_Y = -175;
const STOP_X = FIELD_X + 21 * STONE_S + 1;
const STOP_Y = FIELD_Y;
/** The boulder's turn when it strikes, and where it rests on the ground. */
const STOP_TURN = -380;
const DROP: Toss = { x: STOP_X, y: STOP_Y, vx: 14, vy: 0, gravity: 620, floor: GROUND - STONE_MID, bounce: 0.28, grip: 0.4, spin: 60 };
const FLIGHT_OUT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** Where the boulder's middle is in the world, and how far it has turned. */
function stoneAt(ms: number): { x: number; y: number; turn: number } {
  if (ms < H_HIT) {
    const t = span(ms, H_THROWN, H_HIT);
    arcAt(t, FROM_X, FROM_Y, STOP_X, STOP_Y, 26, STONE);
    STONE.turn = STOP_TURN * t;
  } else if (ms < H_SLIDE) {
    // Pressed against the barrier, grinding.
    STONE.x = STOP_X + 0.8 * Math.sin(ms / 13) * (1 - smoothstep(H_HIT, H_SLIDE, ms));
    STONE.y = STOP_Y;
    STONE.turn = STOP_TURN;
  } else {
    // It drops off the barrier, thumps down and settles.
    tossAt((ms - H_SLIDE) / 1_000, DROP, FLIGHT_OUT);
    STONE.x = FLIGHT_OUT.x;
    STONE.y = FLIGHT_OUT.y;
    STONE.turn = STOP_TURN + FLIGHT_OUT.rot + 20 * smoothstep(H_SLIDE, H_SLIDE + 700, ms);
  }
  return STONE;
}
const STONE = { x: 0, y: 0, turn: 0 };

/**
 * The barrier. A low rumble: something is coming. A boulder is hurled at it
 * from far off and comes crashing down out of the sky. It raises one open
 * hand, unhurried. The boulder strikes the empty air in front of it and stops
 * dead: concentric orange octagons flare out from the point it struck,
 * ringing like glass, and hold while it grinds against them; then it drops
 * off and thumps to the ground. It knocks on the empty air to check: tock,
 * tock; and the third time the barrier bonks it back.
 */
const octagonBarrierBlock: SuperpowerDef = {
  title: 'Octagon Barrier Block',
  costume: { body: 'pilotSuit' },
  ms: BARRIER_MS,
  pose(p, { q, e, k }) {
    const ms = q * BARRIER_MS;
    const notice = bell(ms, H_RUMBLE, H_RUMBLE + 300, H_RAISE, H_RAISE + 300);
    const calm = bell(ms, H_RAISE, H_RAISE + 350, H_FIELD_OFF, H_FIELD_OFF + 300);
    const hit = ms < H_HIT ? 0 : ms < H_HIT + H_STOP ? 1 : Math.max(0, springAt((ms - H_HIT - H_STOP) / 1_000, 3, 8));
    const peer = bell(ms, H_KNOCK_1 - 300, H_KNOCK_1 - 100, H_BONK, H_BONK + 40);
    const bonk = ms < H_BONK ? 0 : Math.max(0, springAt((ms - H_BONK) / 1_000, 1.6, 4.5)) * (1 - smoothstep(H_BONK + 500, H_BONK + 700, ms));
    const rub = bell(ms, H_BONK + 400, H_BONK + 600, BARRIER_MS - 500, BARRIER_MS - 200);
    // It hears it, then sees it coming.
    blend(p, wide, notice * k);
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(notice, calm) * k);
    p.gazeY = lerp(p.gazeY, ms < H_HIT ? lerp(-0.9, -0.2, smoothstep(H_THROWN, H_HIT, ms)) : -0.15, Math.max(notice, calm) * k);
    // Calm and unhurried behind its barrier.
    blend(p, fierce, calm * k);
    blend(p, halfLid, 0.7 * calm * k);
    p.rot -= 3 * calm * k;
    // The blow runs back through it.
    p.x -= 3 * hit * k;
    p.stretch -= 0.07 * hit * k;
    // Peering at the empty air, knocking.
    blend(p, round, peer * k);
    p.gazeX = lerp(p.gazeX, 0.9, peer * k);
    p.gazeY = lerp(p.gazeY, -0.1, peer * k);
    p.rot += 6 * peer * k;
    // Bonked: knocked back a step, eyes screwed shut, then dizzy and rubbing its head.
    blend(p, squeeze, Math.max(0, bonk) * k);
    p.x -= 9 * Math.max(0, bonk) * k;
    p.rot -= 12 * bonk * k;
    p.stretch -= 0.12 * Math.max(0, bonk) * k;
    blend(p, sad, 0.6 * rub * k);
    p.rot += 4 * Math.sin(e / 120) * rub * k;
    // The boulder falls apart beside it: a start and a look.
    const look = bell(ms, H_CRUMBLE - 60, H_CRUMBLE + 60, H_CRUMBLE + 650, H_CRUMBLE + 850);
    blend(p, wide, look * k);
    p.gazeX = lerp(p.gazeX, 1, look * k);
    p.gazeY = lerp(p.gazeY, 0.3, look * k);
    p.y -= 3 * bell(ms, H_CRUMBLE, H_CRUMBLE + 60, H_CRUMBLE + 90, H_CRUMBLE + 220) * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * BARRIER_MS;
    const wx = -body.x;
    const wy = -body.y;
    const raise = bell(ms, H_RAISE, H_RAISE + 250, H_FIELD_OFF, H_FIELD_OFF + 250);
    const knock = bell(ms, H_KNOCK_1 - 300, H_KNOCK_1 - 150, H_BONK + 60, H_BONK + 200);
    const rub = bell(ms, H_BONK + 400, H_BONK + 600, BARRIER_MS - 500, BARRIER_MS - 200);
    const field = smoothstep(H_HIT - 5, H_HIT + 15, ms) * (1 - smoothstep(H_FIELD_OFF, H_FIELD_OFF + 300, ms));

    // The shots: medium as it hears it; wide while the boulder flies in; tight on the strike; medium for the knocking.
    if (ms < H_HIT) {
      const out = smoothstep(H_THROWN - 550, H_THROWN + 50, ms);
      kit.camera(Math.exp(lerp(Math.log(0.9), Math.log(0.5), out)), lerp(30, 104, out), -8);
    }
    else if (ms < H_FIELD_OFF + 300) kit.camera(0.64 + 0.05 * smoothstep(H_HIT, H_SLIDE, ms), 56, -16);
    else kit.camera(0.76, 44, -4);
    kit.shake(0.7 * bell(ms, H_RUMBLE, H_RUMBLE + 200, H_THROWN - 200, H_THROWN));

    // The ground in the wide shot.
    kit.back('p19Ground', 60 + wx, GROUND + wy, 0, 1, bell(ms, H_THROWN - 300, H_THROWN - 150, H_FIELD_OFF + 200, H_FIELD_OFF + 400));
    if (kit.once('rumble', H_RUMBLE / BARRIER_MS)) kit.shout('ゴゴゴ…', 56, -30, 8, 'paper', 1, 900);

    // The boulder, drawn behind so the barrier lies over it like glass. It turns about its middle.
    const stone = stoneAt(ms);
    // At the end it shudders, cracks and falls apart into rubble, which settles and fades.
    const crumble = smoothstep(H_CRUMBLE, H_CRUMBLE + 110, ms);
    const stoneIn = smoothstep(H_THROWN, H_THROWN + 60, ms) * (1 - crumble);
    if (stoneIn > 0.01) {
      const foot = onBody(stone.turn, 0, -STONE_MID);
      const quake = ms > H_CRUMBLE - 260 ? 1.2 * jitter(kit.now, 5) : 0;
      const size = STONE_S * (1 - 0.25 * crumble);
      kit.back('p19Boulder', stone.x - foot.x + quake + wx, stone.y - foot.y + wy, stone.turn, size, stoneIn);
      if (ms > H_CRUMBLE - 260) kit.back('p19BoulderCrack', stone.x - foot.x + quake + wx, stone.y - foot.y + wy, stone.turn, size, stoneIn);
    }
    if (kit.once('crumble', H_CRUMBLE / BARRIER_MS)) {
      kit.jolt(1.5);
      kit.shout('ガラガラ…', STOP_X + wx + 10, -40 + wy, 8, 'paper', 1.1, 800);
      for (let i = 0; i < 9; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: i < 4 ? 'p19Chunk' : 'pebble', life: 900, x: stone.x + wx + side * 14 * kit.random(), y: stone.y + wy - 10 * kit.random(), vx: side * (30 + 50 * kit.random()), vy: -60 - 60 * kit.random(), gravity: 560, floor: GROUND - body.y, bounce: 0.3, spin: side * 300, scale0: 1.6, scale1: 1 });
      }
      kit.spawn({ kind: 'smokePuff', life: 800, x: stone.x + wx, y: GROUND + wy - 10, vy: -10, drag: 2, scale0: 1.2, scale1: 2.4 });
    }
    if (ms > H_THROWN && ms < H_HIT && kit.every(45)) {
      kit.spawn({ kind: 'dashLine', life: 220, x: stone.x + wx + 30, y: stone.y + wy - 30 + 30 * kit.random(), rot0: 31, scale0: 2.2, scale1: 1 });
    }
    if (kit.once('thrown', (H_THROWN + 120) / BARRIER_MS)) kit.shout('ブォンッ', 150, -130, 8, 'paper', 2, 800);

    // One open hand raised, palm out; the other at its side. A spot of orange light at the palm.
    if (raise > 0.01) {
      kit.front('thrustPalm', lerp(26, 33, raise), lerp(13, -10, raise), 12 * raise, 1.25);
      kit.hand(-24, 13);
      if (field > 0.01) kit.front('p19PalmGlow', 34, -14, 0, 1, field);
    } else if (knock > 0.01) {
      // Knock, knock: the knuckles rapping the air where the barrier was.
      const rap = Math.max(bell(ms, H_KNOCK_1 - 90, H_KNOCK_1, H_KNOCK_1, H_KNOCK_1 + 90), bell(ms, H_KNOCK_2 - 90, H_KNOCK_2, H_KNOCK_2, H_KNOCK_2 + 90), bell(ms, H_BONK - 90, H_BONK, H_BONK, H_BONK + 40));
      kit.hand(lerp(24, 29 + 6 * rap, knock), lerp(13, -6, knock));
      kit.hand(-24, 13);
    } else if (rub > 0.01) {
      // Rubbing the bump on its head.
      kit.hand(12 + 2.5 * Math.sin(e / 60), -25);
      kit.hand(-24, 13);
    } else {
      kit.hand(-24, 14);
      kit.hand(24, 14);
    }

    // The barrier: flares at the strike, holds while the boulder grinds, fades once it has dropped.
    if (field > 0.01) {
      const flare = 1 + 0.25 * (1 - smoothstep(H_HIT, H_HIT + 280, ms));
      const shimmer = 0.85 + 0.15 * Math.sin(e / 40);
      // While it holds, the light follows where the boulder presses.
      const fy = lerp(FIELD_Y, stone.y, 0.5 * smoothstep(H_SLIDE, H_SLIDE + 300, ms));
      kit.front('p19Octagons', FIELD_X + wx, fy + wy, 0, FIELD_S * flare, field * shimmer, FIELD_SX);
      kit.back('p19FieldGlow', FIELD_X + wx, GROUND + wy, 0, 1, 0.8 * field);
      // Its light falls on the body's right side.
      kit.tint('fxOrange', 0.08 * field);
    }
    // Ripples running out from the strike, and a pulse now and then while it holds.
    for (let i = 0; i < 4; i++) {
      const t = span(ms, H_HIT + H_STOP + 120 * i, H_HIT + H_STOP + 120 * i + 560);
      if (t > 0 && t < 1) kit.front('p19OctaRing', FIELD_X + wx, FIELD_Y + wy, 0, lerp(0.4, 2.6, t), 1 - t, FIELD_SX);
    }
    for (const at of [3_000, 3_450]) {
      const pulse = span(ms, at, at + 450);
      if (pulse > 0 && pulse < 1) kit.front('p19OctaRing', FIELD_X + wx, FIELD_Y + wy, 0, lerp(0.6, 1.9, pulse), 0.7 * (1 - pulse), FIELD_SX);
    }
    // The strike: a white frame on the point of contact, a held instant, then the ring and the blow.
    const whiteOut = bell(ms, H_HIT - 5, H_HIT, H_HIT + 45, H_HIT + 75);
    kit.flash(0.6 * whiteOut);
    if (whiteOut > 0.01) kit.front('veilWhite', FIELD_X + wx, FIELD_Y + wy, 0, 0.8, whiteOut);
    if (kit.once('hit', (H_HIT + H_STOP) / BARRIER_MS)) {
      kit.jolt(7);
      kit.shout('キィィィン', 26, -74, 6, 'fxOrange', 1.5, 1_300);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        kit.spawn({ kind: 'spark', life: 520, x: FIELD_X + wx + 4, y: FIELD_Y + wy + 6 * Math.sin(a), vx: 60 + 90 * Math.cos(a), vy: 140 * Math.sin(a), drag: 3, scale0: 1.3, scale1: 0.3, spin: 200 });
      }
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: STOP_X + wx - 30, y: FIELD_Y + wy - 10 + 20 * kit.random(), vx: 20 + 70 * kit.random(), vy: -80 - 60 * kit.random(), gravity: 520, floor: GROUND - body.y, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1.2 + 0.6 * kit.random(), scale1: 1 });
      }
    }
    // Grinding against the barrier, then the drop and the thud.
    if (ms > H_HIT + H_STOP && ms < H_SLIDE && kit.every(110, 'slide')) {
      kit.spawn({ kind: 'spark', life: 320, x: FIELD_X + wx + 4, y: FIELD_Y + wy - 14 + 28 * kit.random(), vx: 30 + 30 * kit.random(), vy: -40 + 80 * kit.random(), drag: 3, scale0: 0.9, scale1: 0.3, spin: 200 });
    }
    if (kit.once('grind', (H_HIT + 600) / BARRIER_MS)) kit.shout('ギギギ…', 92, -58, 8, 'paper', 1.2, 1_000);
    if (kit.once('bump', (H_SLIDE + 280) / BARRIER_MS)) {
      kit.jolt(4);
      kit.shout('ドスン', 106, -18, 8, 'paper', 1.4, 800);
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'smokePuff', life: 900, x: STOP_X + wx + side * 28, y: GROUND + wy - 4, vx: side * 40, vy: -8, drag: 2, scale0: 0.9, scale1: 2 });
      }
    }

    // The knocks: a small flare of octagons under its knuckles each time.
    for (const at of [H_KNOCK_1, H_KNOCK_2]) {
      const tap = span(ms, at, at + 280);
      if (tap > 0 && tap < 1) kit.front('p19Octagons', 37, -7, 0, lerp(0.22, 0.4, tap), 1 - tap, FIELD_SX);
    }
    if (kit.once('knock1', H_KNOCK_1 / BARRIER_MS)) kit.shout('コン', 46, -26, 8, 'paper', 1, 500);
    if (kit.once('knock2', H_KNOCK_2 / BARRIER_MS)) kit.shout('コン', 52, -36, 10, 'paper', 1, 500);
    // The bonk: the barrier flares back at it.
    const back = span(ms, H_BONK, H_BONK + 320);
    if (back > 0 && back < 1) kit.front('p19Octagons', 36, -10, 0, lerp(0.35, 0.85, back), 1 - back * back, FIELD_SX);
    kit.flash(0.35 * bell(ms, H_BONK - 10, H_BONK, H_BONK + 30, H_BONK + 60));
    if (kit.once('bonk', H_BONK / BARRIER_MS)) {
      kit.jolt(3);
      kit.shout('ボヨンッ', 30, -50, 10, 'fxOrange', 1.25, 800);
      kit.spawn({ kind: 'shock', life: 400, x: 12, y: -30, rot0: 30, scale0: 0.8, scale1: 1.3 });
    }
    if (ms > H_BONK + 150 && rub > 0.05) {
      for (let i = 0; i < 3; i++) {
        const a = e / 240 + (i * TAU) / 3;
        kit.front('dizzyStar', 15 * Math.cos(a), -33 + 4 * Math.sin(a), e / 3, 0.85, rub);
      }
    }

    const mouth: [number, number] | null = ms > H_BONK && ms < H_BONK + 400 ? [0.45, 0] : ms > H_THROWN && ms < H_RAISE + 100 ? [0.3, 0] : rub > 0.3 ? [0.12, 0] : null;
    return { mouth, head: null };
  },
};

// ── the ring of applause ─────────────────────────────────────────────────────

const APPLAUSE_MS = 8_000;
const A_SHATTER = 950;
const A_RING = 1_350;
const A_WORDS = 2_300;
const WORD_MS = 400;
const A_SMILE = 5_700;
const A_THANKS = 6_050;
const A_WIDE = 6_700;
const A_GONE = 7_200;
const A_SKY_OFF = 7_550;
/** The figures standing round it on the plain, in the order they speak: where round the ring, and who. */
const RING = [
  { a: 160, kind: 'p19FolkRed' },
  { a: 205, kind: 'p19FolkPurple' },
  { a: 245, kind: 'p19FolkGold' },
  { a: 295, kind: 'p19FolkCyan' },
  { a: 335, kind: 'p19FolkBrown' },
  { a: 20, kind: 'p19FolkGreen' },
  { a: 55, kind: 'p19Penguin' },
  { a: 125, kind: 'p19FolkGrey' },
] as const;
const RING_SIZE = RING.length;
const RING_RX = 80;
const RING_RY = 20;
/** Where each one stands (its middle), how big it is, and whether it is behind the body; worked out once. */
const SPOTS = RING.map(({ a }) => {
  const r = (a * Math.PI) / 180;
  const s = 0.5 + 0.1 * Math.sin(r);
  // The near side of the ring stands on the ground line, the far side higher up the plain: nothing below the ground.
  const foot = GROUND - 1 - RING_RY * (1 - Math.sin(r)) * 0.6;
  return { x: RING_RX * Math.cos(r), y: foot - 26 * s, s, behind: Math.sin(r) < 0 };
});
const WORD_NAMES = RING.map((_, i) => `word${i}`);
/** Which one is speaking now (or -1). */
function speaker(ms: number): number {
  const i = Math.floor((ms - A_WORDS) / WORD_MS);
  return i >= 0 && i < RING_SIZE ? i : -1;
}

/**
 * The ending. It stands alone in the dark, lost. The dark cracks and falls
 * away in shards, and there is a plain blue sky over a pale plain; round it,
 * in a ring, little figures pop up smiling and clapping. One after another
 * each says one word: congratulations (a penguin squawks its turn). It turns
 * to each, bewildered, sweating; then it understands, blushes, smiles, and
 * says thank you, and the whole ring claps on as the sky fades.
 */
const applauseRingEnding: SuperpowerDef = {
  title: 'Applause Ring Ending',
  costume: { body: 'jumper' },
  ms: APPLAUSE_MS,
  pose(p, { q, e, k }) {
    const ms = q * APPLAUSE_MS;
    const lost = bell(ms, 200, 600, A_SMILE - 100, A_SMILE + 150);
    const smile = bell(ms, A_SMILE, A_SMILE + 250, A_SKY_OFF, APPLAUSE_MS - 100);
    const startle = bell(ms, A_SHATTER, A_SHATTER + 60, A_SHATTER + 200, A_SHATTER + 450);
    const who = speaker(ms);
    // Alone in the dark: small, hunched, eyes downcast.
    p.stretch -= 0.06 * bell(ms, 200, 500, A_SHATTER - 50, A_SHATTER + 100) * k;
    // Bewildered: big round eyes, worried brows, turning to whoever speaks.
    blend(p, round, lost * k);
    blend(p, wide, startle * k);
    p.y -= 3 * startle * k;
    p.slant = lerp(p.slant, 12, lost * k);
    const spot = who >= 0 ? SPOTS[who]! : null;
    const gx = spot ? Math.max(-1, Math.min(1, spot.x / 70)) : ms < A_SHATTER ? 0.2 * Math.sin(e / 500) : 0.6 * Math.sin(e / 380);
    const gy = spot ? (spot.y < 0 ? -0.4 : 0.1) : ms < A_SHATTER ? 0.4 : -0.2;
    p.gazeX = lerp(p.gazeX, gx, lost * k);
    p.gazeY = lerp(p.gazeY, gy, lost * k);
    p.rot += (spot ? spot.x / 9 : 0) * lost * k;
    // Then it understands: a shy, happy smile and a blush, bobbing with the claps.
    blend(p, happy, smile * k);
    p.blush = lerp(p.blush, 1, smile * k);
    p.y -= 2.2 * Math.abs(Math.sin(e / 160)) * smile * k;
    p.stretch += 0.04 * smile * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * APPLAUSE_MS;
    const wx = -kit.body.x;
    const wy = -kit.body.y;
    const who = speaker(ms);

    // The shots: close in the dark; pulling back to show the ring; following the words round;
    // in close on the smile; back out on everyone clapping.
    // Every change is a slow push or pull, and the wide shot holds the whole ring centred.
    const reveal = smoothstep(A_SHATTER + 100, A_RING + 800, ms);
    const push = smoothstep(A_SMILE - 400, A_SMILE + 500, ms) * (1 - smoothstep(A_WIDE - 250, A_WIDE + 650, ms));
    const home = smoothstep(A_GONE + 100, APPLAUSE_MS - 100, ms);
    const wide = lerp(lerp(1.3, 0.56, reveal), 1, home);
    const zoom = Math.exp(lerp(Math.log(wide), Math.log(1.3), push));
    kit.camera(zoom, 0, -8);
    // The sky is far off: it keeps about the same size on screen however close the camera comes.
    const skyS = Math.min(1, Math.max(0.45, 0.6 / zoom));

    // The dark, then the sky.
    const sky = smoothstep(A_SHATTER - 10, A_SHATTER, ms) * (1 - smoothstep(A_SKY_OFF, APPLAUSE_MS - 150, ms));
    if (ms < A_SHATTER) kit.back('p19Void', wx, -10 + wy, 0, 1, smoothstep(0, 300, ms));
    if (sky > 0.01) kit.back('p19Sky', 0.4 * Math.sin(e / 900) + wx, GROUND + wy, 0, skyS, sky);
    if (kit.once('alone', 300 / APPLAUSE_MS)) kit.shout('…', 26, -36, 6, 'paper', 1, 700);

    // The dark breaks: a white frame, and shards of it flung away in every direction.
    kit.flash(0.7 * bell(ms, A_SHATTER - 10, A_SHATTER, A_SHATTER + 30, A_SHATTER + 70));
    if (kit.once('shatter', A_SHATTER / APPLAUSE_MS)) {
      kit.jolt(3);
      kit.shout('パリーン', 30, -44, 8, 'fxWhite', 1, 800);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + 0.3 * kit.random();
        const r = 20 + 50 * kit.random();
        kit.spawn({ kind: 'p19Shard', life: 900, x: r * Math.cos(a), y: -10 + 0.8 * r * Math.sin(a), vx: (90 + 120 * kit.random()) * Math.cos(a), vy: (70 + 100 * kit.random()) * Math.sin(a) - 60, gravity: 260, floor: GROUND - 4 - kit.body.y, bounce: 0.2, spin: 400 * kit.flip(), rot0: 360 * kit.random(), scale0: 0.9 + 0.8 * kit.random(), scale1: 0.2 });
      }
    }

    // The ring: popping up in turn, clapping, each saying its word, popping away at the end.
    for (let i = 0; i < RING_SIZE; i++) {
      const spot = SPOTS[i]!;
      const kind = RING[i]!.kind;
      const up = popOut(span(ms, A_RING + 110 * i, A_RING + 110 * i + 360));
      const away = smoothstep(A_GONE + 60 * i, A_GONE + 60 * i + 220, ms);
      const s = spot.s * up * (1 - away);
      if (s < 0.01) continue;
      const talking = who === i ? Math.sin(Math.PI * span(ms, A_WORDS + WORD_MS * i, A_WORDS + WORD_MS * (i + 1))) : 0;
      const hop = 2 * Math.abs(Math.sin(e / 150 + i));
      const cx = spot.x + wx;
      const cy = spot.y - 4 * talking - hop * smoothstep(A_SMILE, A_SMILE + 300, ms) + wy;
      const scale = s * (1 + 0.08 * talking);
      if (spot.behind) kit.back(kind, cx, cy, 0, scale);
      else kit.front(kind, cx, cy, 0, scale);
      // Clapping: two little mitts meeting in front of it (the penguin claps its flippers).
      const clap = smoothstep(A_RING + 500, A_RING + 800, ms) * (1 - away);
      if (clap > 0.01 && kind !== 'p19Penguin') {
        const gap = 1 + 4.4 * Math.abs(Math.sin(e / 70 + i * 1.3));
        const hy = cy + 12 * s;
        kit.front('p19Mitt', cx - gap * s * 2.2, hy, 0, s * 1.5, clap);
        kit.front('p19Mitt', cx + gap * s * 2.2, hy, 0, s * 1.5, clap);
      }
      if (kit.once(WORD_NAMES[i]!, (A_WORDS + WORD_MS * i) / APPLAUSE_MS)) {
        const said = kind === 'p19Penguin' ? 'クワッ!' : 'おめでとう';
        kit.shout(said, spot.x * 0.92, spot.y - 26 * s - 16, spot.x > 0 ? 6 : -6, kind === 'p19Penguin' ? 'fxOrange' : 'fxPink', 1.15, 620);
      }
    }
    if (ms > A_RING + 700 && ms < A_GONE && kit.every(520)) {
      const side = kit.flip();
      kit.shout('パチパチ', side * (60 + 24 * kit.random()), -44 - 16 * kit.random(), side * 8, 'paper', 1, 600);
    }

    // Bewildered.
    if (kit.once('sweat', 3_000 / APPLAUSE_MS)) kit.sweat();
    if (kit.once('what', 3_500 / APPLAUSE_MS)) kit.shout('え…?', 0, -48, 0, 'paper', 1.2, 800);
    if (kit.once('sweat2', 4_600 / APPLAUSE_MS)) kit.sweat();
    // It understands: a sparkle, the smile, and thank you.
    if (kit.once('glow', (A_SMILE + 100) / APPLAUSE_MS)) {
      kit.spawn({ kind: 'glint', life: 700, x: -22, y: -20, scale0: 0.4, scale1: 1.4, spin: 90 });
      kit.spawn({ kind: 'glint', life: 700, x: 24, y: -16, scale0: 0.4, scale1: 1.2, spin: -90 });
    }
    if (kit.once('thanks', A_THANKS / APPLAUSE_MS)) kit.shout('ありがとう', 0, -44, 0, 'fxPink', 1.1, 1_500);

    kit.hand(-24 - 2 * bell(ms, A_SHATTER, A_SHATTER + 60, A_SHATTER + 200, A_SHATTER + 400), 14);
    kit.hand(24, 14);
    const mouth: [number, number] | null =
      ms > A_THANKS && ms < A_THANKS + 550 ? [0.45, 0.6] : ms > A_SMILE && ms < A_SKY_OFF ? [0.1, 0.8] : who >= 0 ? [0.2, 0] : null;
    return { mouth, head: null };
  },
};

// ── the drill that pierces the sky ───────────────────────────────────────────

const DRILL_MS = 8_400;
const D_SHADES_FROM = 350;
const D_SHADES = 650;
const D_POINT = 1_400;
const D_DRILL = 2_650;
const D_GROW = 3_300;
const D_BIG = 4_800;
const D_RIDE = 5_000;
const D_GONE = 5_800;
const D_TWINKLE = 6_150;
const D_FALL = 6_700;
const D_LAND = 7_100;
/** How big the drill grows: its height is 50 units at size 1. */
const DRILL_BIG = 3.4;
/** How high it is carried: the camera pulls back far enough to keep it, the drill and the clouds in frame. */
const RIDE_HIGH = 140;
/** The bank of cloud it pierces, high above, in the world. */
const CLOUD_Y = -300;
/** How far the drill's point is above the body once it is fully grown and held overhead. */
const TIP_OFF = 30 + 6.6 * (DRILL_BIG - 0.2) + 50 * DRILL_BIG;

/** How far it has risen on the drill (it eases to a stop up there), and when it falls back. */
function riseY(ms: number): number {
  if (ms < D_RIDE) return 0;
  if (ms < D_FALL) {
    const t = span(ms, D_RIDE, D_GONE);
    return -RIDE_HIGH * t * t * (3 - 2 * t) + (ms > D_GONE ? 2 * Math.sin((ms - D_GONE) / 160) : 0);
  }
  const t = span(ms, D_FALL, D_LAND);
  return -RIDE_HIGH * (1 - t * t);
}
/** When the drill's point reaches the clouds. */
const D_PIERCE = (() => {
  let at = D_RIDE;
  while (at < D_GONE && riseY(at) - TIP_OFF > CLOUD_Y) at += 5;
  return at;
})();
/** How big the drill is now: tiny in the fist, then growing faster and faster. */
function drillSize(ms: number): number {
  if (ms < D_DRILL) return 0;
  const pop = popOut(span(ms, D_DRILL, D_DRILL + 200));
  const t = span(ms, D_GROW, D_BIG);
  // At the top it bursts into green light and is gone, and down it comes.
  return (0.2 * pop + (DRILL_BIG - 0.2) * t * t * (3 - 2 * t)) * (1 - smoothstep(D_FALL - 140, D_FALL + 20, ms));
}

/**
 * Pierce the heavens. Red pointed shades drop onto its face with a gleam and
 * a cocky grin. It thrusts one finger straight up at the sky with a yell. A
 * tiny drill glints in its fist; green spiral energy swirls up round it, and
 * the drill grows and grows, spinning, until it towers over it many times its
 * size. It rides the drill straight up, and the point tears a hole through the
 * clouds; a twinkle in the sky. Then it falls back down, flat, shades flying.
 */
const skyPiercingDrill: SuperpowerDef = {
  title: 'Sky-Piercing Drill',
  costume: { head: 'spikyHair', body: 'leatherJacket' },
  ms: DRILL_MS,
  pose(p, { q, e, k }) {
    const ms = q * DRILL_MS;
    const cool = bell(ms, D_SHADES, D_SHADES + 150, D_POINT - 150, D_POINT);
    const yell = bell(ms, D_POINT, D_POINT + 80, D_DRILL - 150, D_DRILL);
    const strain = bell(ms, D_DRILL, D_GROW + 200, D_BIG, D_RIDE);
    const ride = bell(ms, D_RIDE - 60, D_RIDE, D_GONE, D_GONE + 150);
    const top = bell(ms, D_GONE, D_GONE + 150, D_FALL - 80, D_FALL);
    const fall = bell(ms, D_FALL, D_FALL + 60, D_LAND - 20, D_LAND);
    const flat = ms < D_LAND ? 0 : Math.max(0, springAt((ms - D_LAND) / 1_000, 1.2, 3)) * (1 - smoothstep(D_LAND + 700, D_LAND + 1_000, ms));
    const dizzy = bell(ms, D_LAND + 300, D_LAND + 500, DRILL_MS - 300, DRILL_MS);
    // Up there, holding on, triumphant.
    blend(p, fierce, top * k);
    p.gazeY = lerp(p.gazeY, -0.9, top * k);
    // Cool behind the shades: half-lidded, a tilt of the head, a smirk.
    blend(p, halfLid, cool * k);
    p.rot += 6 * cool * k;
    // The yell, one finger at the sky: tall, head back.
    blend(p, fierce, Math.max(yell, strain, ride) * k);
    p.stretch += 0.12 * yell * k;
    p.rot -= 7 * yell * k;
    p.gazeY = lerp(p.gazeY, -0.9, Math.max(yell, strain, ride) * k);
    // Holding on as it grows: braced, trembling.
    p.x += 0.9 * Math.sin(e / 18) * strain * k;
    // Up and away, and back down.
    p.y += riseY(ms) * k;
    p.stretch += (0.16 * ride + 0.2 * fall) * k;
    p.stretch -= 0.32 * flat * k;
    blend(p, squeeze, Math.max(fall, flat) * k);
    blend(p, halfLid, dizzy * k);
    p.open = lerp(p.open, 0.6, dizzy * k);
    p.rot += 7 * Math.sin(e / 130) * dizzy * k;
    p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 100), dizzy * k);
    p.blush *= 1 - yell * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * DRILL_MS;
    const wx = -body.x;
    const wy = -body.y;
    const size = drillSize(ms);
    const mid = eyesMid(kit);

    // The shots: close on the shades; low and tilted on the finger; tight on the tiny drill; pulling far
    // back as it grows; following it up into the clouds; holding on the hole; back down for the landing.
    // Height is shown by zooming out, never by panning up: one steady close shot through the shades,
    // the finger and the tiny drill; a long pull back as it grows, held wide for the ride and the clouds;
    // a push back in as it falls.
    const pull = smoothstep(D_GROW - 300, D_BIG, ms);
    const back = smoothstep(D_FALL - 100, D_LAND + 500, ms);
    const settle = smoothstep(D_LAND + 500, DRILL_MS - 200, ms);
    const close = 1.3 + 0.08 * smoothstep(D_DRILL - 300, D_DRILL + 200, ms);
    const zoom = Math.exp(lerp(lerp(Math.log(close), Math.log(0.42), pull), Math.log(lerp(0.85, 1, settle)), back));
    const tilt = 4 * bell(ms, D_POINT - 200, D_POINT + 100, D_DRILL - 200, D_DRILL + 200) + 3 * pull * (1 - back);
    kit.camera(zoom, 4 * (1 - pull), 0, tilt);
    kit.shake(1.6 * bell(ms, D_GROW, D_GROW + 500, D_BIG, D_RIDE + 200));

    // The ground in the wide shots, and green light thrown round it while the drill grows.
    kit.back('p19Ground', wx, GROUND + wy, 0, 1, bell(ms, D_GROW, D_GROW + 300, D_LAND + 300, D_LAND + 700));
    const haze = bell(ms, D_DRILL, D_GROW + 400, D_FALL - 200, D_FALL + 100);
    if (haze > 0.01) {
      kit.back('p19GreenHaze', 0, -30 - 25 * size, 0, 0.6 + 0.9 * size, 0.9 * haze);
      kit.tint('fxGreen', 0.14 * haze);
    }

    // The shades: dropped on with a gleam, worn until the landing knocks them flying.
    const drop = popOut(span(ms, D_SHADES_FROM, D_SHADES));
    if (ms > D_SHADES_FROM && ms < D_LAND) kit.front('p19Shades', mid.x, lerp(-70, mid.y - 1, drop), body.rot, 1);
    if (kit.once('shades', D_SHADES / DRILL_MS)) {
      kit.shout('シャキーン', 26, -38, 10, 'fxRed', 0.9, 900);
      kit.spawn({ kind: 'glint', life: 500, x: mid.x + 18, y: mid.y - 8, scale0: 0.5, scale1: 2, spin: 160 });
    }
    if (kit.once('shadesOff', D_LAND / DRILL_MS)) {
      kit.spawn({ kind: 'p19Shades', life: 720, x: mid.x + 4, y: mid.y, vx: 60, vy: -150, gravity: 520, floor: GROUND - 3, bounce: 0.3, rot0: 0, spin: 520, scale0: 1, scale1: 1 });
    }

    // One finger at the sky and the yell; then the fist closes on a tiny drill; then both hands hold it overhead.
    const lift = smoothstep(D_POINT - 180, D_POINT, ms);
    const toTop = smoothstep(D_GROW - 200, D_GROW + 400, ms);
    const gx = lerp(19, 0, toTop);
    const gy = lerp(-44, -30, toTop) - 6.6 * Math.max(0, size - 0.2) * toTop;
    if (ms > D_POINT - 180 && ms < D_DRILL) {
      kit.front('p19Point', lerp(24, 19, lift), lerp(14, -44, lift), lerp(60, 0, lift), 1.3);
      kit.hand(-24, 14);
    } else if (ms >= D_DRILL && ms < D_FALL + 40) {
      kit.hand(gx + lerp(0, -9, toTop), lerp(gy + 4, -28, toTop));
      kit.hand(lerp(-24, 9, toTop), lerp(14, -28, toTop));
    } else {
      kit.hand(-24, 14);
      kit.hand(24, 14);
    }
    if (kit.once('yell', D_POINT / DRILL_MS)) {
      kit.shout('うおおおおっ!!', -36, -60, -8, 'fxRed', 1.4, 1_100);
      kit.spawn({ kind: 'shockRing', life: 500, x: 19, y: -62, scale0: 0.2, scale1: 1.2 });
    }
    const lines = bell(ms, D_POINT, D_POINT + 60, D_DRILL - 100, D_DRILL + 100);
    if (lines > 0.01) kit.back(Math.floor(e / 80) % 2 === 0 ? 'focusA' : 'focusB', 0, -10, 0, 1.4, 0.65 * lines);

    // The drill: tiny, then growing, spinning, wrapped in green spiral energy.
    if (size > 0.02) {
      const frame = Math.floor(e / 40) % 3;
      kit.front(frame === 0 ? 'p19DrillA' : frame === 1 ? 'p19DrillB' : 'p19DrillC', gx, gy, 0, size);
      const tall = 50 * size;
      if (kit.every(size > 1 ? 60 : 140)) {
        const at = kit.random();
        kit.spawn({ kind: 'p19SpiralRing', life: 520, x: gx, y: gy - tall * at, vy: -80 - 60 * size, scale0: 0.4 + size * (1 - at) * 0.8, scale1: 0.2 + size * 0.4 });
      }
      if (size > 0.6 && kit.every(110, 'drill')) {
        const side = kit.flip();
        kit.spawn({ kind: 'p19Curl', life: 700, x: gx + side * 9 * size, y: gy - tall * (0.2 + 0.5 * kit.random()), vx: side * 90, vy: -50, drag: 2, spin: side * 400, scale0: 1 + 0.4 * size, scale1: 0.4 });
      }
    }
    if (kit.once('drill', D_DRILL / DRILL_MS)) {
      kit.shout('ピカッ', 36, -60, 8, 'fxGreen', 0.8, 600);
      kit.spawn({ kind: 'glint', life: 450, x: 19, y: -50, scale0: 0.5, scale1: 1.8, spin: 200 });
    }
    if (kit.once('whirr', (D_GROW + 300) / DRILL_MS)) kit.shout('ギュイイイイン', 96, -70, 8, 'fxGreen', 2.4, 1_500);
    // The ground gives up rubble to it while it grows.
    if (ms > D_GROW && ms < D_RIDE && kit.every(120)) {
      kit.spawn({ kind: 'pebble', life: 1_000, x: -90 + 180 * kit.random(), y: GROUND - 2 + wy, vy: -40 - 30 * kit.random(), scale0: 1.4, scale1: 0.8, spin: 200 * kit.flip() });
    }

    // The bank of cloud overhead, torn open by the point, then healing.
    // They stay solid until the camera has pushed back in past them, then go: no grey half-faded cloud.
    const cloudsIn = smoothstep(D_RIDE - 300, D_RIDE + 100, ms);
    const clouds = smoothstep(D_RIDE - 300, D_RIDE - 180, ms) * (1 - smoothstep(D_LAND + 150, D_LAND + 250, ms));
    if (clouds > 0.01) {
      const pierced = smoothstep(D_PIERCE - 40, D_PIERCE + 220, ms) * (1 - smoothstep(D_TWINKLE + 300, D_FALL, ms) * 0.5);
      // They drift together as it rises, and the point tears them apart.
      const open = 40 * pierced + 50 * (1 - cloudsIn);
      const drift = 3 * Math.sin(e / 700);
      kit.front('p19CloudHalf', -open + drift + wx, CLOUD_Y + wy, 0, 0.44, clouds);
      kit.front('p19CloudHalf', open + drift + wx, CLOUD_Y + wy, 0, 0.44, clouds, -1);
      if (pierced > 0.01) kit.back('p19HoleLight', wx, CLOUD_Y - 40 + wy, 0, 1, pierced * clouds);
    }
    kit.flash(0.5 * bell(ms, D_PIERCE - 10, D_PIERCE, D_PIERCE + 30, D_PIERCE + 70));
    if (kit.once('pierce', D_PIERCE / DRILL_MS)) {
      kit.jolt(8);
      kit.shout('ドォン!!', 60 + wx, CLOUD_Y - 40 + wy, 8, 'fxWhite', 3, 1_000);
      kit.spawn({ kind: 'shockRing', life: 600, x: wx, y: CLOUD_Y + wy, scale0: 1, scale1: 5 });
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'steamPuff', life: 1_100, x: side * (10 + 8 * i) + wx, y: CLOUD_Y + wy - 10 + 20 * kit.random(), vx: side * (60 + 30 * kit.random()), vy: -20, drag: 2, scale0: 1.6, scale1: 3 });
      }
    }
    // Riding up: wind streaming down past it.
    if (ms > D_RIDE && ms < D_GONE && kit.every(40)) {
      kit.spawn({ kind: 'p19Wind', life: 260, x: -60 + 120 * kit.random(), y: -60 + 100 * kit.random(), vy: 600, rot0: 90, scale0: 2, scale1: 2.6 });
    }
    if (kit.once('ride', D_RIDE / DRILL_MS)) kit.shout('いっけえええ!', 70, 0, 8, 'fxGreen', 2.4, 900);
    // Gone: a twinkle up through the hole, green sparks drifting down.
    if (kit.once('twinkle', D_TWINKLE / DRILL_MS)) {
      // A twinkle at the drill's point, up through the hole in the clouds.
      kit.spawn({ kind: 'glint', life: 900, x: 0, y: -TIP_OFF, scale0: 1, scale1: 5, spin: 240 });
      kit.shout('キラーン', 70, -TIP_OFF + 10, 8, 'fxGreen', 2.4, 900);
    }
    if (ms > D_GONE && ms < D_FALL && kit.every(110, 'fall')) {
      kit.spawn({ kind: 'p19Curl', life: 1_000, x: -40 + 80 * kit.random() + wx, y: CLOUD_Y + 10 + wy, vy: 60, spin: 200, scale0: 2, scale1: 0.6 });
    }

    // The drill bursts into green light at the top.
    if (kit.once('burst', (D_FALL - 120) / DRILL_MS)) {
      kit.spawn({ kind: 'glint', life: 500, x: 0, y: -TIP_OFF * 0.5, scale0: 1.5, scale1: 4, spin: 200 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        kit.spawn({ kind: 'p19Curl', life: 600, x: 0, y: -TIP_OFF * (0.2 + 0.1 * i), vx: 120 * Math.cos(a), vy: 80 * Math.sin(a), drag: 3, spin: 300, scale0: 1.8, scale1: 0.4 });
      }
    }
    // The fall and the flat landing.
    if (kit.once('fall', (D_FALL + 80) / DRILL_MS)) kit.shout('ひゅううう', 30 + wx, -70 + wy, 8, 'paper', 1.4, 600);
    kit.flash(0.4 * bell(ms, D_LAND - 10, D_LAND, D_LAND + 30, D_LAND + 60));
    if (kit.once('land', D_LAND / DRILL_MS)) {
      kit.jolt(6);
      kit.shout('ドスンッ', -36, -30, -8, 'paper', 1.5, 800);
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'smokePuff', life: 800, x: side * 24, y: GROUND - 4, vx: side * 50, vy: -8, drag: 2, scale0: 1, scale1: 2.2 });
      }
    }
    if (ms > D_LAND + 300 && ms < DRILL_MS - 150) {
      const on = bell(ms, D_LAND + 300, D_LAND + 450, DRILL_MS - 650, DRILL_MS - 400);
      for (let i = 0; i < 3; i++) {
        const a = e / 250 + (i * TAU) / 3;
        kit.front('dizzyStar', 17 * Math.cos(a), -32 + 4 * Math.sin(a), e / 3, 0.85, on);
      }
    }

    const mouth: [number, number] | null =
      ms > D_POINT && ms < D_DRILL ? [0.85, 0.2] : ms > D_GROW && ms < D_GONE ? [0.6, 0.3] : ms > D_SHADES && ms < D_POINT ? [0.05, 0.9] : ms > D_FALL && ms < D_LAND ? [0.6, 0] : null;
    return { mouth, head: null };
  },
};

// ── the folded-arm rise ──────────────────────────────────────────────────────

const RISE_MS = 7_000;
const R_START = 600;
const R_TOP = 3_000;
const R_CALM = 5_300;
const R_UNFOLD = 6_100;
/** How high the lift carries it above the deck. Nothing goes below the ground line. */
const LIFT_H = 30;
/** When each fork of lightning strikes behind it, where, and which way round. */
const LIGHTNING: readonly (readonly [number, number, number])[] = [
  [1_200, -70, 1],
  [2_300, 76, -1],
  [R_TOP, -40, -1],
  [4_300, 62, 1],
];
const BOLT_NAMES = ['bolt0', 'bolt1', 'bolt2', 'bolt3'] as const;

/** Where it is: on the lift in the hatch, carried slowly up above the deck, lowered again at the end. */
function riseAt(ms: number): number {
  const t = span(ms, R_START, R_TOP);
  const down = smoothstep(R_UNFOLD + 50, R_UNFOLD + 380, ms);
  return -LIFT_H * (1 - (1 - t) * (1 - t)) * (1 - down);
}

/**
 * The pose. A storm over the deck of a great ship: dark sky, a glare, amber
 * lamps blinking round a hatch. Out of the hatch, on a lift, it rises slowly
 * into view with steam billowing round it: arms folded across its chest, feet
 * apart, chin up, a red cape snapping out in the wind, lightning splitting the
 * sky behind it. The lift locks with a thunderclap and it holds the pose for a
 * long, heroic moment. Then the wind drops, the cape flops, and in the
 * silence it glances back at it.
 */
const armsFoldedRisingPose: SuperpowerDef = {
  title: 'Arms-Folded Rising Pose',
  ms: RISE_MS,
  pose(p, { q, e, k }) {
    const ms = q * RISE_MS;
    const hero = bell(ms, 300, 800, R_UNFOLD - 200, R_UNFOLD);
    const arrive = ms < R_TOP ? 0 : Math.max(0, springAt((ms - R_TOP) / 1_000, 2.5, 7));
    const hush = bell(ms, R_CALM, R_CALM + 200, RISE_MS - 300, RISE_MS);
    p.y += riseAt(ms) * k;
    // Stern and level: chin up, eyes fierce and steady.
    blend(p, fierce, hero * (1 - hush) * k);
    p.lid = lerp(p.lid, 0.3, hero * (1 - hush) * k);
    p.gazeX = lerp(p.gazeX, 0, hero * k);
    p.gazeY = lerp(p.gazeY, -0.2, hero * k);
    p.stretch += 0.07 * hero * (1 - hush) * k;
    p.rot -= 2 * hero * (1 - hush) * k;
    p.stretch -= 0.1 * arrive * k;
    // A shiver of the wind in it.
    p.x += 0.3 * Math.sin(e / 40) * hero * (1 - hush) * k;
    // The wind drops: a glance back at the limp cape.
    blend(p, round, hush * k);
    p.gazeX = lerp(p.gazeX, -0.9, bell(ms, R_CALM + 300, R_CALM + 500, R_UNFOLD + 200, R_UNFOLD + 500) * k);
    p.gazeY = lerp(p.gazeY, 0.2, hush * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * RISE_MS;
    const wx = -body.x;
    const wy = -body.y;
    const storm = bell(ms, 0, 500, R_CALM + 400, RISE_MS - 300);
    const hero = bell(ms, 300, 800, R_UNFOLD - 200, R_UNFOLD);
    const wind = 1 - smoothstep(R_CALM - 100, R_CALM + 150, ms);
    const deck = bell(ms, 0, 300, R_UNFOLD + 300, R_UNFOLD + 460);

    // The shot: low and wide on the deck while it rises; a slow push in on the held pose; level for the joke.
    if (ms < R_TOP) kit.camera(0.74, 0, -14);
    else if (ms < R_CALM) kit.camera(lerp(0.78, 0.98, smoothstep(R_TOP, R_CALM, ms)), 0, lerp(-14, -16, smoothstep(R_TOP, R_CALM, ms)), -3);
    else kit.camera(1, 0, -8);
    kit.shake(0.7 * bell(ms, R_START, R_START + 200, R_TOP - 200, R_TOP));

    // The storm: dark sky and a glare behind where it will stand.
    if (storm > 0.01) {
      kit.back('veilDark', wx, -60 + wy, 0, 1.9, 0.95 * storm);
      kit.back('p19Backlight', wx, -40 + wy, e / 300, 0.92 + 0.03 * Math.sin(e / 160), storm * (0.8 + 0.2 * Math.sin(e / 90)) * smoothstep(R_START, R_START + 600, ms));
    }
    for (let i = 0; i < LIGHTNING.length; i++) {
      const [at, x, flip] = LIGHTNING[i]!;
      const t = span(ms, at, at + 280);
      if (t > 0 && t < 1) {
        const flick = Math.floor(e / 45) % 3 === 1 ? 0.35 : 1;
        kit.back('p19Lightning', x + wx, GROUND - 30 + wy, 0, 1.3, (1 - t) * flick * storm, flip);
      }
      if (kit.once(BOLT_NAMES[i]!, at / RISE_MS)) kit.flash(0.2);
    }
    if (kit.once('thunder', 1_250 / RISE_MS)) kit.shout('ゴロゴロ…', -70, -80, -6, 'paper', 1.1, 900);

    // The lift it rides on, and the deck in front of it.
    // The lift under its feet, on a piston that runs down into the hatch.
    const piston = GROUND - body.y - 32;
    if (piston > 0.5) kit.back('p19Piston', 0, 32, 90, 1, deck * smoothstep(5, 9, -riseAt(ms)), piston);
    kit.back('p19Lift', 0, 26, 0, 1, deck * smoothstep(5, 9, -riseAt(ms)));
    if (kit.once('motor', 250 / RISE_MS)) kit.shout('ウィィィン', 62, -6, 8, 'fxOrange', 1.1, 1_200);
    // Steam billowing out of the hatch along the deck as it comes up.
    if (ms > R_START && ms < R_TOP + 400 && kit.every(90)) {
      const side = kit.flip();
      kit.spawn({ kind: 'steamPuff', life: 1_300, x: side * (20 + 10 * kit.random()) + wx, y: GROUND - 2 + wy, vx: side * (60 + 40 * kit.random()), vy: -16, drag: 1.2, scale0: 1, scale1: 2.6 });
    }

    // Silhouetted against the glare, eyes glinting.
    kit.tint('fxBlack', 0.28 * hero * storm);
    if (hero > 0.6 && ms > 1_400 && ms < R_CALM) kit.eyes('fxWhite');

    // The cape: snapping in the wind, then limp.
    if (hero > 0.01) {
      if (wind > 0.5) {
        const frame = Math.floor(e / 80) % 3;
        kit.back(frame === 0 ? 'p19CapeA' : frame === 1 ? 'p19CapeB' : 'p19CapeC', 0, 0, 0, 1, hero);
      } else {
        kit.back('p19CapeLimp', 0, 2 * (1 - smoothstep(R_CALM, R_CALM + 300, ms)), 0, 1, hero);
      }
      if (wind > 0.3 && kit.every(160)) kit.spawn({ kind: 'dashLine', life: 500, x: -90 - 20 * kit.random(), y: -60 + 80 * kit.random(), vx: 300, rot0: 0, scale0: 1.4, scale1: 1 });
    }
    // Arms folded across its chest, feet planted apart.
    // Unfolding: the folded arms fade as the hands come out from where they crossed.
    if (hero > 0.3) kit.front('p19ArmsFolded', 0, 0, 0, 1, smoothstep(0.3, 0.65, hero));
    if (hero < 0.5) {
      const out = smoothstep(0.5, 0, hero);
      kit.hand(lerp(-10, -24, out), lerp(20, 14, out));
      kit.hand(lerp(10, 24, out), lerp(20, 14, out));
    }

    // The deck in front of it all, hiding it until it rises clear.
    if (deck > 0.01) {
      kit.front('p19Deck', wx, GROUND + wy, 0, 1, deck);
      const blink = Math.floor(e / 220) % 2 === 0 && ms < R_TOP + 300 ? 1 : 0.25;
      kit.front('p19Lamp', -46 + wx, GROUND - 2.4 + wy, 0, 1, deck * blink);
      kit.front('p19Lamp', 46 + wx, GROUND - 2.4 + wy, 0, 1, deck * (1.25 - blink));
    }

    // Feet planted apart on the lift, once it is up.
    if (hero > 0.01) {
      kit.front('foot', -15, 24, 0, 1.2, hero);
      kit.front('foot', 15, 24, 0, 1.2, hero);
    }

    // Up: the lift locks, a thunderclap, a glint, the held tableau.
    kit.flash(0.35 * bell(ms, R_TOP - 10, R_TOP, R_TOP + 30, R_TOP + 80));
    if (kit.once('top', R_TOP / RISE_MS)) {
      kit.jolt(5);
      kit.shout('ガシャン', 50, 6, 8, 'paper', 1.1, 600);
      kit.shout('ドーンッ!!', -58, -58, -8, 'fxGold', 1.7, 1_500);
      kit.spawn({ kind: 'glint', life: 600, x: -11, y: -12, scale0: 0.6, scale1: 2, spin: 120 });
      kit.spawn({ kind: 'glint', life: 600, x: 11, y: -12, scale0: 0.6, scale1: 2, spin: 120 });
    }
    const lines = bell(ms, R_TOP, R_TOP + 80, 4_600, R_CALM);
    if (lines > 0.01) kit.back(Math.floor(e / 90) % 2 === 0 ? 'focusA' : 'focusB', 0, -4, 0, 1.4, 0.45 * lines);

    // The wind drops. Silence.
    if (kit.once('hush', (R_CALM + 150) / RISE_MS)) kit.shout('しーん…', 40, -44, 6, 'paper', 1, 1_100);
    if (kit.once('sweat', (R_CALM + 500) / RISE_MS)) kit.sweat();

    return { mouth: hero > 0.5 && ms < R_CALM ? [0, 0] : null, head: null };
  },
};

// ── the docking ──────────────────────────────────────────────────────────────

const DOCK_MS = 8_000;
const K_ENTER = 300;
const K_STATION = 1_500;
/** When each machine starts its dive; it locks on DIVE_MS later. */
const K_DIVE = [1_800, 2_550, 3_300] as const;
const DIVE_MS = 260;
const K_SWORD = 4_000;
const K_RAISE = 4_300;
const K_GLEAM = 4_600;
const K_HELMET_OFF = 5_900;
const K_SWORD_OFF = 6_250;
const K_CHEST_OFF = 6_600;
const K_BOOTS_OFF = 6_950;
const JET_S = 1.9;
/** The machines in order of docking: their drawing, the part they become, its colour burst, where it fits, how it falls. */
const MACHINES = [
  { jet: 'p19JetYellow', part: 'p19Boots', burst: 'p19LockGold', tone: 'fxGold', aim: GROUND - 4, station: [-56, -96] },
  { jet: 'p19JetBlue', part: 'p19Chest', burst: 'p19LockBlue', tone: 'fxBlue', aim: 16, station: [0, -112] },
  { jet: 'p19JetRed', part: 'p19Helmet', burst: 'p19LockRed', tone: 'fxRed', aim: -26, station: [56, -96] },
] as const;
const OFF = [K_BOOTS_OFF, K_CHEST_OFF, K_HELMET_OFF] as const;
const LOCK_NAMES = ['lock0', 'lock1', 'lock2'] as const;
const OFF_NAMES = ['off0', 'off1', 'off2'] as const;
const LOCK_SAY = ['ガチャン!', 'ガシィン!', 'ガキィン!'] as const;

/** Where machine `i` is in the world and which way it points: sweeping in from the left, holding station, diving. */
function flyAt(ms: number, i: number): { x: number; y: number; rot: number } {
  const m = MACHINES[i]!;
  // In along a long arc from off the left of the sky, the three in a staggered line.
  const u = span(ms, K_ENTER + 120 * i, K_STATION + 120 * i);
  const ease = u * (2 - u);
  const sx = m.station[0];
  const sy = m.station[1];
  JET.x = lerp(-260 - 30 * i, sx, ease) + 3 * Math.sin(ms / 260 + i);
  JET.y = lerp(-40, sy, ease) - 30 * Math.sin(Math.PI * ease) + 2.5 * Math.sin(ms / 190 + 2 * i);
  JET.rot = lerp(-14, 0, ease) + 4 * Math.sin(ms / 300 + i);
  const dive = K_DIVE[i]!;
  if (ms >= dive) {
    // Peel off and dive straight at its place on the body.
    const d = span(ms, dive, dive + DIVE_MS);
    const lift = bell(ms, dive - 120, dive - 40, dive, dive + 1);
    JET.x = lerp(JET.x, 0, d * d);
    JET.y = lerp(JET.y - 8 * lift, m.aim, d * d);
    JET.rot = (Math.atan2(m.aim - sy, -sx) * 180) / Math.PI;
  } else {
    // A little rise before it peels off.
    JET.y -= 8 * bell(ms, dive - 160, dive - 40, dive, dive + 1);
  }
  return JET;
}
const JET = { x: 0, y: 0, rot: 0 };
/** A jolt at each lock: up within `rise` ms, held to `hold`, gone by `fall`. */
function lockJolt(ms: number, rise: number, hold: number, fall: number): number {
  let most = 0;
  for (const dive of K_DIVE) {
    const at = dive + DIVE_MS;
    most = Math.max(most, bell(ms, at - 10, at + rise, at + hold, at + fall));
  }
  return most;
}

/**
 * Combining. It plants its feet and looks up: three machines, yellow, blue
 * and red, sweep in across the sky in formation and hold station overhead.
 * One by one they peel off and dive at it, and lock on with a clank, a burst
 * of their colour and a shower of sparks: armoured boots, a chest plate, a
 * crested helmet. A sword flashes into its hand; it raises it high, point to
 * the sky, against a blaze of light, and the blade gleams. Then the parts fall
 * off one by one, clattering, and it hops out of the boots.
 */
const threeMachineCombine: SuperpowerDef = {
  title: 'Three-Machine Combine',
  ms: DOCK_MS,
  pose(p, { q, e, k }) {
    const ms = q * DOCK_MS;
    const watch = bell(ms, 200, 500, K_DIVE[2] + DIVE_MS, K_SWORD - 200);
    const locks = lockJolt(ms, 30, 80, 260);
    const armed = bell(ms, K_SWORD - 200, K_SWORD, K_HELMET_OFF - 100, K_HELMET_OFF + 100);
    const sheepish = bell(ms, K_HELMET_OFF + 100, K_HELMET_OFF + 300, DOCK_MS - 400, DOCK_MS - 100);
    const hop = bell(ms, K_BOOTS_OFF - 60, K_BOOTS_OFF + 120, K_BOOTS_OFF + 160, K_BOOTS_OFF + 320);
    // Watching them come: following whichever is next, eager.
    blend(p, wide, watch * k);
    let next = 2;
    for (let i = 0; i < 3; i++) if (ms < K_DIVE[i]! + DIVE_MS) { next = i; break; }
    const jet = flyAt(ms, next);
    p.gazeX = lerp(p.gazeX, Math.max(-1, Math.min(1, jet.x / 60)), watch * k);
    p.gazeY = lerp(p.gazeY, Math.max(-1, Math.min(1, jet.y / 50)), watch * k);
    // Each part locking on jolts it down.
    p.y += 2.5 * locks * k;
    p.stretch -= 0.1 * locks * k;
    // Armed: tall, fierce, chin up.
    blend(p, fierce, armed * k);
    p.stretch += 0.07 * armed * k;
    p.gazeX = lerp(p.gazeX, 0.4, armed * k);
    p.gazeY = lerp(p.gazeY, -0.6, armed * k);
    p.rot -= 4 * armed * k;
    // Falling apart round it.
    blend(p, round, sheepish * k);
    p.gazeY = lerp(p.gazeY, 0.6, sheepish * k);
    p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 300), sheepish * k);
    p.blush = lerp(p.blush, 0.7, sheepish * k);
    p.y -= 12 * hop * k;
    p.stretch += 0.08 * hop * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * DOCK_MS;
    const wx = -body.x;
    const wy = -body.y;

    // The shots: wide on the sky as they come; in close on each part as it locks; low on the sword; medium as it falls apart.
    let closeOn = -1;
    for (let i = 0; i < 3; i++) {
      const at = K_DIVE[i]! + DIVE_MS;
      if (ms >= at && ms < at + 380) closeOn = i;
    }
    // A few steady set-ups joined by slow pushes; each lock lands with a jolt and a small lean, not a zoom.
    const dock = smoothstep(K_DIVE[0] - 600, K_DIVE[0] + 100, ms);
    const arm = smoothstep(K_SWORD - 300, K_RAISE + 100, ms);
    const after = smoothstep(K_HELMET_OFF - 400, K_HELMET_OFF + 200, ms);
    const open = smoothstep(0, 900, ms);
    const z = Math.exp(lerp(lerp(lerp(lerp(0, Math.log(0.5), open), Math.log(0.72), dock), Math.log(0.88), arm), Math.log(0.88), after));
    const lean = closeOn >= 0 ? (closeOn === 1 ? 3 : -3) * bell(ms, K_DIVE[closeOn]! + DIVE_MS, K_DIVE[closeOn]! + DIVE_MS + 80, K_DIVE[closeOn]! + DIVE_MS + 200, K_DIVE[closeOn]! + DIVE_MS + 380) : 0;
    kit.camera(z, lerp(lerp(-10, 0, dock), 12, arm * (1 - after)), 0, lean - 4 * arm * (1 - after));

    kit.back('p19Ground', wx, GROUND + wy, 0, 1, bell(ms, 0, 300, K_SWORD - 200, K_SWORD));
    if (kit.once('engines', (K_ENTER + 200) / DOCK_MS)) kit.shout('ゴォォォッ', -40, -150, -6, 'paper', 2.2, 1_000);

    for (let i = 0; i < 3; i++) {
      const m = MACHINES[i]!;
      const lock = K_DIVE[i]! + DIVE_MS;
      // Flying in formation, then diving at its place.
      if (ms > K_ENTER && ms < lock) {
        const jet = flyAt(ms, i);
        kit.front(m.jet, jet.x + wx, jet.y + wy, jet.rot, JET_S);
        if (kit.every(60, `trail${i}`)) {
          const a = jet.rot / DEG;
          kit.spawn({ kind: 'puff', life: 500, x: jet.x - 26 * Math.cos(a) + wx, y: jet.y - 26 * Math.sin(a) + wy, scale0: 0.8, scale1: 1.8 });
        }
      }
      // A burst of its colour behind it as it locks.
      const burst = bell(ms, lock - 10, lock + 30, lock + 160, lock + 400);
      if (burst > 0.01) kit.back(m.burst, 0, m.aim, e / 20, 1 + 0.6 * span(ms, lock, lock + 400), burst);
      // Locked on, until it falls off.
      const off = OFF[i]!;
      if (ms >= lock && ms < off) {
        const settle = popOut(span(ms, lock, lock + 220));
        const at = onBody(body.rot, 0, 0);
        if (i === 0) kit.front(m.part, wx, GROUND + wy, 0, lerp(1.3, 1, settle));
        else kit.front(m.part, at.x, at.y, body.rot, lerp(1.3, 1, settle));
      }
      if (kit.once(LOCK_NAMES[i]!, lock / DOCK_MS)) {
        kit.jolt(3);
        kit.shout(LOCK_SAY[i]!, i === 1 ? 34 : -34, m.aim - 18, i === 1 ? 8 : -8, m.tone, 0.9, 700);
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * TAU + i;
          kit.spawn({ kind: 'spark', life: 420, x: 18 * Math.cos(a), y: m.aim + 6 * Math.sin(a), vx: 110 * Math.cos(a), vy: 80 * Math.sin(a) - 30, drag: 3, scale0: 1.1, scale1: 0.3, spin: 240 });
        }
      }
      // Falling off: the helmet and the chest tumble down and clatter; it hops out of the boots.
      if (kit.once(OFF_NAMES[i]!, off / DOCK_MS)) {
        if (i === 0) {
          kit.spawn({ kind: 'p19Boots', life: 420, x: 0, y: GROUND - body.y, scale0: 1, scale1: 0.4 });
          kit.spawn({ kind: 'puff', life: 500, x: 0, y: GROUND - 6, scale0: 1, scale1: 2 });
        } else if (i === 1) {
          kit.spawn({ kind: m.part, life: 950, x: -6, y: -4, vx: -75, vy: -90, gravity: 560, floor: GROUND - 22 - body.y, bounce: 0.3, spin: -160, scale0: 1, scale1: 1 });
        } else {
          // The helmet pops up off its head and away to the right, turning slowly, clear of its face.
          kit.spawn({ kind: m.part, life: 1_450, x: 10, y: -8, vx: 18, vy: -170, gravity: 520, floor: GROUND + 9 - body.y, bounce: 0.3, rot0: 0, spin: 0, scale0: 1, scale1: 1 });
        }
        kit.shout(i === 0 ? 'スポッ' : i === 1 ? 'ゴトッ' : 'ガラン', i === 2 ? 40 : -44, i === 0 ? 4 : -24, i === 2 ? 8 : -8, 'paper', 1, 700);
      }
    }
    kit.flash(0.3 * lockJolt(ms, 0, 30, 60));

    // The sword: it appears in a flash, is raised high, gleams.
    const raise = smoothstep(K_SWORD, K_RAISE, ms);
    if (ms > K_SWORD && ms < K_SWORD_OFF) {
      const sx = lerp(26, 22, raise);
      const sy = lerp(12, -16, raise);
      const tilt = lerp(80, 18, raise);
      kit.front('p19Sword', sx, sy, tilt, lerp(0.6, 1.05, popOut(span(ms, K_SWORD, K_SWORD + 200))));
      const shine = bell(ms, K_GLEAM - 100, K_GLEAM, K_GLEAM + 300, K_GLEAM + 700);
      if (shine > 0.01) kit.front('p19SwordShine', sx, sy, tilt, 1.05, shine);
      kit.hand(sx, sy);
      kit.hand(-24, 13);
    } else {
      kit.hand(-24, 13);
      kit.hand(24, 13);
    }
    if (kit.once('sword', K_SWORD / DOCK_MS)) {
      kit.shout('ジャキーン', 46, 4, 8, 'fxWhite', 1.1, 700);
      kit.spawn({ kind: 'glint', life: 400, x: 26, y: 10, scale0: 0.6, scale1: 2, spin: 200 });
    }
    const glory = bell(ms, K_RAISE - 100, K_GLEAM, K_HELMET_OFF - 300, K_HELMET_OFF);
    if (glory > 0.01) {
      kit.back('veilDark', 0, -30, 0, 0.9, 0.4 * glory);
      kit.back('haloGold', 0, -10, 0, 1.1 + 0.05 * Math.sin(e / 120), 0.8 * glory);
      kit.back('p19GloryRays', 0, -10, e / 40, 0.8, 0.9 * glory);
      kit.back(Math.floor(e / 90) % 2 === 0 ? 'focusA' : 'focusB', 0, -6, 0, 1, 0.45 * glory);
      kit.eyes('fxGold');
    }
    if (kit.once('gleam', K_GLEAM / DOCK_MS)) {
      kit.jolt(2);
      // The point of the sword, raised 18 degrees from straight up.
      kit.spawn({ kind: 'glint', life: 700, x: 22 + 70 * Math.sin(0.31), y: -16 - 70 * Math.cos(0.31), scale0: 0.6, scale1: 3, spin: 180 });
      kit.shout('キラーン', -44, -60, -8, 'fxGold', 1.4, 1_200);
    }
    if (kit.once('swordOff', K_SWORD_OFF / DOCK_MS)) {
      // It slips from its hand, turns point down and sticks in the ground beside it.
      kit.spawn({ kind: 'p19Sword', life: 1_200, x: 40, y: -40, vx: 12, vy: -40, gravity: 560, floor: GROUND - 62 - body.y, bounce: 0, rot0: 180, spin: 0, scale0: 1, scale1: 1 });
      kit.shout('ザクッ', 58, -30, 8, 'paper', 0.9, 600);
    }
    if (kit.once('sweat', 7_100 / DOCK_MS)) kit.sweat();

    const mouth: [number, number] | null = ms > K_RAISE && ms < K_GLEAM + 400 ? [0.55, 0.2] : ms > 7_000 && ms < 7_700 ? [0.1, 0] : null;
    return { mouth, head: null };
  },
};

// ── the rocket boots ─────────────────────────────────────────────────────────

const JET_MS = 7_600;
const J_HAIR = 250;
const J_BOOTS = 500;
const J_IGNITE = 1_000;
const J_LIFT = 1_250;
const J_LOOP = 2_500;
const J_LOOP_END = 4_700;
const J_BACK = 5_000;
const J_COUGH = 5_550;
const J_CUT = 5_900;
const J_DROP = 6_200;
const J_LAND = 6_450;
/** The hover spot, and the great loop it flies through the sky. */
const HOVER_Y = -42;
const LOOP_CX = 55;
const LOOP_CY = -120;
const LOOP_R = Math.hypot(LOOP_CX, LOOP_CY - HOVER_Y);
const LOOP_FROM = Math.atan2(HOVER_Y - LOOP_CY, -LOOP_CX);

/** Where it is, and which way it is heading (a unit vector): hovering, looping, hovering, dropping. */
function jetAt(ms: number, e: number): typeof FLIGHT {
  const up = smoothstep(J_LIFT, J_LIFT + 900, ms);
  let x = 4 * Math.sin(e / 310) * up;
  let y = HOVER_Y * up + 2.4 * Math.sin(e / 150) * up;
  let hx = 0;
  let hy = -1;
  if (ms >= J_LOOP && ms < J_LOOP_END) {
    // Round the loop: off to the right, up, over the top, down the left and home.
    const t = span(ms, J_LOOP, J_LOOP_END);
    const phi = LOOP_FROM - TAU * (t * t * (3 - 2 * t));
    const lx = LOOP_CX + LOOP_R * Math.cos(phi);
    const ly = LOOP_CY + LOOP_R * Math.sin(phi);
    const blendIn = smoothstep(0, 0.06, t) * (1 - smoothstep(0.94, 1, t));
    x = lerp(x, lx, blendIn);
    y = lerp(y, ly, blendIn);
    hx = lerp(0, Math.sin(phi), blendIn);
    hy = lerp(-1, -Math.cos(phi), blendIn);
  } else if (ms >= J_DROP) {
    // The jets are out: it drops like a stone.
    const d = span(ms, J_DROP, J_LAND);
    y = lerp(y, 0, d * d);
    x = lerp(x, 0, d);
  }
  const hl = Math.hypot(hx, hy) || 1;
  FLIGHT.x = x;
  FLIGHT.y = y;
  FLIGHT.hx = hx / hl;
  FLIGHT.hy = hy / hl;
  return FLIGHT;
}
const FLIGHT = { x: 0, y: 0, hx: 0, hy: -1 };

/**
 * The rocket boots. Two little points of hair spring up on its head and red
 * boots snap onto its feet; it stands to attention, arms pinned to its sides.
 * Jets roar out of the boots, smoke billows along the ground, and it lifts
 * off into a wobbly hover. Then it shoots off, one fist forward, and flies a
 * great loop across the sky with a trail behind it, and comes back to hover,
 * pleased with itself. The jets cough, sputter and cut out; it hangs there a
 * moment, looks down, and drops.
 */
const rocketBootHover: SuperpowerDef = {
  title: 'Rocket Boot Hover',
  ms: JET_MS,
  pose(p, { q, e, k }) {
    const ms = q * JET_MS;
    const ready = bell(ms, J_HAIR, J_BOOTS + 200, J_LOOP - 200, J_LOOP);
    const wobble = bell(ms, J_LIFT, J_LIFT + 300, J_LOOP - 100, J_LOOP) + bell(ms, J_LOOP_END, J_BACK, J_CUT, J_CUT + 100);
    const flying = bell(ms, J_LOOP - 150, J_LOOP + 50, J_LOOP_END - 50, J_BACK);
    const proud = bell(ms, J_BACK, J_BACK + 150, J_COUGH, J_COUGH + 80);
    const uhOh = bell(ms, J_CUT, J_CUT + 120, J_DROP, J_DROP + 40);
    const drop = bell(ms, J_DROP, J_DROP + 40, J_LAND - 10, J_LAND);
    const flat = ms < J_LAND ? 0 : Math.max(0, springAt((ms - J_LAND) / 1_000, 1.6, 4)) * (1 - smoothstep(J_LAND + 500, J_LAND + 800, ms));
    const f = jetAt(ms, e);
    p.x += f.x * k;
    p.y += f.y * k;
    // Standing to attention, determined.
    blend(p, fierce, ready * k);
    p.stretch += 0.06 * ready * k;
    p.gazeY = lerp(p.gazeY, -0.4, ready * k);
    // A shaky hover: eyes wide with concentration, rocking.
    blend(p, wide, 0.5 * wobble * k);
    p.rot += 7 * Math.sin(e / 170) * wobble * k;
    // Flying: stretched along its heading, head first, eyes on where it is going.
    p.rot += ((Math.atan2(f.hx, -f.hy) * 180) / Math.PI) * flying * k;
    p.stretch += 0.16 * flying * k;
    blend(p, fierce, flying * k);
    p.gazeY = lerp(p.gazeY, -1, flying * k);
    // Pleased with itself, then the cough, the look down, the drop.
    blend(p, happy, proud * k);
    blend(p, round, uhOh * k);
    p.gazeY = lerp(p.gazeY, 0.9, uhOh * k);
    p.stretch += 0.16 * drop * k;
    blend(p, squeeze, Math.max(drop, flat) * k);
    p.stretch -= 0.3 * flat * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * JET_MS;
    const wx = -body.x;
    const wy = -body.y;
    const f = jetAt(ms, e);
    const kit2 = bell(ms, J_HAIR, J_HAIR + 150, JET_MS - 650, JET_MS - 420);
    const boots = bell(ms, J_BOOTS, J_BOOTS + 150, JET_MS - 650, JET_MS - 420);
    const jets = bell(ms, J_IGNITE, J_IGNITE + 60, J_CUT, J_CUT + 60);
    const sputter = ms > J_COUGH && ms < J_CUT ? (Math.floor(e / 55) % 3 === 0 ? 0.15 : 0.8) : 1;
    const flying = bell(ms, J_LOOP - 150, J_LOOP + 50, J_LOOP_END - 50, J_BACK);
    // Which way is up for it: along its heading in the loop, upright otherwise. Its feet point the other way.
    const rot = body.rot;

    // The shots: medium on the hair and boots; following it up; wide on the loop; back in for the cough and drop.
    // Each change of framing is a slow pull or push, with the pan on the same curve.
    const lifted = smoothstep(J_IGNITE - 300, J_IGNITE + 300, ms);
    const loopOut = smoothstep(J_LOOP - 700, J_LOOP + 100, ms);
    const loopBack = smoothstep(J_LOOP_END - 400, J_LOOP_END + 500, ms);
    const settle = smoothstep(J_DROP - 100, J_LAND + 200, ms);
    const lz = lerp(lerp(lerp(Math.log(1.3), Math.log(0.82), lifted), Math.log(0.43), loopOut), Math.log(0.95), loopBack);
    kit.camera(Math.exp(lerp(lz, Math.log(0.88), settle)), LOOP_CX * loopOut * (1 - loopBack));
    kit.shake(0.9 * bell(ms, J_IGNITE, J_IGNITE + 100, J_LIFT + 200, J_LIFT + 600));

    kit.back('p19Ground', wx, GROUND + wy, 0, 1, bell(ms, J_LOOP - 300, J_LOOP - 100, J_LOOP_END + 100, J_LOOP_END + 300));
    // The jets light the ground below while it is low.
    const low = jets * (1 - smoothstep(-20, -70, f.y)) * (1 - flying);
    if (low > 0.01) kit.back('p19FieldGlow', wx, GROUND + wy, 0, 1.2, low);

    // The hair: two little points, popping up.
    const hairAt = onBody(rot, 0, 0);
    if (kit2 > 0.01) kit.front('p19Hair', hairAt.x, hairAt.y, rot, popOut(span(ms, J_HAIR, J_HAIR + 250)), kit2);
    if (kit.once('hair', (J_HAIR + 100) / JET_MS)) kit.shout('ピョコッ', 26, -42, 8, 'paper', 0.8, 600);
    if (kit.once('boots', J_BOOTS / JET_MS)) {
      kit.shout('ガチャッ', -32, 30, -8, 'paper', 0.8, 600);
      kit.spawn({ kind: 'glint', life: 400, x: 12, y: 22, scale0: 0.4, scale1: 1.4, spin: 160 });
    }

    // Boots on its feet, and the jets out of them, pointing away from its heading.
    for (let side = -1; side <= 1; side += 2) {
      const sole = onBody(rot, side * 9, 25);
      const bx = sole.x;
      const by = sole.y;
      if (boots > 0.01) kit.front('p19RocketBoot', bx, by, rot, popOut(span(ms, J_BOOTS, J_BOOTS + 200)) * 1.1, boots);
      if (jets > 0.01) {
        const kind = Math.floor(e / 45 + (side > 0 ? 1 : 0)) % 2 === 0 ? 'p19FlameA' : 'p19FlameB';
        const long = (1 + 0.6 * flying + 0.12 * Math.sin(e / 30 + side)) * jets * sputter;
        const tip = onBody(rot, side * 9, 30);
        kit.back(kind, tip.x, tip.y, rot, 1.1 * long, Math.min(1, jets * 1.5) * sputter);
      }
    }
    // Arms: pinned to its sides on take-off and hovering; one fist thrust forward in the loop.
    if (flying > 0.3) {
      const fist = onBody(rot, 6, -36);
      kit.hand(fist.x, fist.y);
      const pinned = onBody(rot, -25, 6);
      kit.hand(pinned.x, pinned.y);
    } else if (ms > J_HAIR && ms < J_DROP) {
      kit.hand(-25, 9);
      kit.hand(25, 9);
    } else {
      kit.hand(-24, 14);
      kit.hand(24, 14);
    }

    // Ignition: a roar and a billow of smoke along the ground.
    if (kit.once('ignite', J_IGNITE / JET_MS)) {
      kit.jolt(2);
      kit.shout('ゴォォッ', -44, 4, -8, 'fxOrange', 1.2, 900);
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'smokePuff', life: 1_300, x: side * 10, y: GROUND - 2, vx: side * (60 + 20 * i), vy: -10, drag: 1.6, scale0: 0.9, scale1: 2.6 });
      }
    }
    // Exhaust and a white trail behind it in the loop.
    if (jets > 0.3 && flying < 0.3 && kit.every(160)) {
      kit.spawn({ kind: 'smokePuff', life: 550, x: 6 * kit.flip(), y: 40, vx: 20 * kit.flip(), vy: 70, scale0: 0.4, scale1: 1.1 });
    }
    if (flying > 0.3) {
      if (kit.every(35)) {
        const tail = onBody(rot, 0, 40);
        kit.spawn({ kind: 'puff', life: 1_000, x: tail.x, y: tail.y, scale0: 1.2, scale1: 2.4 });
      }
      kit.back('p19Trail', -f.hx * 22, -f.hy * 22, (Math.atan2(f.hy, f.hx) * 180) / Math.PI, 4, 0.9 * flying, 2.4);
      if (flying > 0.7 && kit.every(60, 'dash')) kit.spawn({ kind: 'dashLine', life: 200, x: -f.hx * 62 + 14 * f.hy * (kit.random() - 0.5), y: -f.hy * 62 - 14 * f.hx * (kit.random() - 0.5), rot0: (Math.atan2(f.hy, f.hx) * 180) / Math.PI, scale0: 2, scale1: 1 });
    }
    if (kit.once('zoom', J_LOOP / JET_MS)) kit.shout('ビューン', 110, -60, 8, 'fxWhite', 2.2, 1_000);
    if (kit.once('proud', (J_BACK + 150) / JET_MS)) kit.shout('へへっ', -36, -48, -8, 'paper', 1, 700);

    // The cut-out: a cough, a sputter, a puff, the drop.
    if (kit.once('cough', J_COUGH / JET_MS)) kit.shout('プスン', 34, 20, 8, 'paper', 1, 600);
    if (kit.once('cough2', (J_COUGH + 200) / JET_MS)) kit.spawn({ kind: 'smokePuff', life: 600, x: 9, y: 30, vy: 10, scale0: 0.5, scale1: 1.1 });
    if (kit.once('cut', J_CUT / JET_MS)) {
      kit.spawn({ kind: 'smokePuff', life: 450, x: -12, y: 34, vx: -30, vy: 10, scale0: 0.4, scale1: 1 });
      kit.spawn({ kind: 'smokePuff', life: 450, x: 12, y: 34, vx: 30, vy: 10, scale0: 0.4, scale1: 1 });
      kit.shout('…あ', -36, -40, -8, 'paper', 1, 800);
    }
    if (kit.once('sweat', (J_CUT + 150) / JET_MS)) kit.sweat();
    kit.flash(0.25 * bell(ms, J_LAND - 10, J_LAND, J_LAND + 30, J_LAND + 60));
    if (kit.once('land', J_LAND / JET_MS)) {
      kit.jolt(5);
      kit.shout('ドテッ', -40, -24, -8, 'paper', 1.3, 800);
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'smokePuff', life: 800, x: side * 22, y: GROUND - 4, vx: side * 50, vy: -8, drag: 2, scale0: 0.9, scale1: 2 });
      }
    }

    const mouth: [number, number] | null = ms > J_IGNITE && ms < J_LIFT + 500 ? [0.4, 0] : ms > J_BACK && ms < J_COUGH ? [0.1, 0.9] : ms > J_CUT && ms < J_LAND ? [0.35, 0] : null;
    return { mouth, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = {
  restrainedBeastPounce,
  octagonBarrierBlock,
  applauseRingEnding,
  skyPiercingDrill,
  armsFoldedRisingPose,
  threeMachineCombine,
  rocketBootHover,
};
