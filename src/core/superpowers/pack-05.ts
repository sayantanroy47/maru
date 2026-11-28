/**
 * Superpower pack 05. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Five more homages to the martial-arts saga: the two-finger corkscrew beam
 * that takes an age to charge, the buzzing disc of light thrown overarm, the
 * silver calm that dodges without looking, the blinding flash framed by both hands,
 * and the seven glowing balls that call down the wish dragon.
 *
 * Timings are worked out in milliseconds and turned into fractions of the
 * move, so flashes and dashes keep their real speed whatever the length.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { arcAt, springAt, tossAt } from '../physics';
import { bell } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
/** Where the ledge it stands on is, in body units. */
const GROUND = 26;
/** Alternate between two drawings every `ms`, like a held cel redrawn. */
const flick = (e: number, ms: number): boolean => Math.floor(e / ms) % 2 === 0;
/** Half the width of the picture at zoom 1, in body units. */
const HALF_W = 61;
/**
 * One framing gliding into the next on a single curve: zoom in log space,
 * the centre and tilt alongside. `keep` is a point on the ground (world x)
 * held inside the left edge all the way, so the mascot never slides out.
 */
function glide(kit: SuperKit, t: number, z0: number, x0: number, z1: number, x1: number, keep = Infinity, tilt0 = 0, tilt1 = 0): void {
  const z = Math.exp(lerp(Math.log(z0), Math.log(z1), t));
  kit.camera(z, Math.min(lerp(x0, x1, t), keep + HALF_W / z), 0, lerp(tilt0, tilt1, t));
}

// ═════════════════════════════════════════════════════════════════════════
// The corkscrew beam.
// ═════════════════════════════════════════════════════════════════════════

const DB_MS = 7_800;
const db = (ms: number): number => ms / DB_MS;
/** The boulder it drills, and the far hill behind it, in the world. */
const ROCK_X = 150;
const ROCK_FACE = ROCK_X - 31;
const MESA_X = 222;
const MESA_SIZE = 0.9;
const MESA_FACE = 200;
/** The beam's height in the world: level with the boulder's middle, and with its fingertips. */
const BEAM_Y = -8;
/** Where the fingertips are once thrust out, from the body's centre. */
const TIP_DX = 40;
const FIRE_MS = 4_300;
/** How fast the point travels, units per millisecond: to the boulder, then on to the hill. */
const BEAM_SPEED = 0.75;
const HIT_MS = FIRE_MS + (ROCK_FACE - TIP_DX) / BEAM_SPEED;
const PIERCE_MS = HIT_MS + 170;
const BOOM_MS = PIERCE_MS + (MESA_FACE - ROCK_FACE) / 1.1;
const SPIRAL_TURN = 18;
/** The hand at the brow: the fist between the eyes, the two fingers up against the forehead. */
const HAND_X = 3;
const HAND_Y = -19;
/** The far hill blows apart while the beam is still in it. */
const HILL_MS = 5_300;

const dbPlant = (q: number): number => smoothstep(db(80), db(450), q) * (1 - smoothstep(db(7_350), db(7_700), q));
const dbRaise = (q: number): number => smoothstep(db(450), db(900), q) * (1 - smoothstep(db(FIRE_MS - 20), db(FIRE_MS + 30), q));
const dbCharge = (q: number): number => bell(q, db(900), db(1_300), db(3_800), db(3_950));
const dbGrow = (q: number): number => smoothstep(db(900), db(3_800), q);
const dbHold = (q: number): number => bell(q, db(3_850), db(3_950), db(4_250), db(FIRE_MS));
const dbFire = (q: number): number => bell(q, db(FIRE_MS - 10), db(FIRE_MS + 30), db(5_500), db(5_760));
const dbBlow = (q: number): number => bell(q, db(6_600), db(6_820), db(7_150), db(7_450));

/**
 * The shots: wide to show what it aims at, a slow push in to the brow for the
 * long charge, a cut behind the white frame to the whole field for the beam
 * and the hill, then a slow push to the smoking hole and back home to it.
 */
function dbCamera(kit: SuperKit): void {
  const { q } = kit;
  if (q < db(FIRE_MS)) {
    glide(kit, smoothstep(db(500), db(1_700), q), 0.55, 70, 1.3, 2, -44);
    if (q > db(1_700)) kit.camera(lerp(1.3, 1.5, smoothstep(db(1_700), db(4_100), q)), 2);
  } else if (q < db(5_900)) {
    kit.camera(0.4, 110);
  } else if (q < db(6_500)) {
    glide(kit, smoothstep(db(5_900), db(6_500), q), 0.4, 110, 0.55, 72, -44);
  } else {
    glide(kit, smoothstep(db(6_500), db(7_150), q), 0.55, 72, 1.1, 6, -44);
  }
  if (kit.once('fireCut', db(FIRE_MS))) kit.cut();
}

/**
 * The corkscrew beam. It plants itself, eyes on a boulder far across the
 * ground, and presses two fingers to its brow: a long, long charge, purple
 * lightning crackling at the fingertips and the light on its brow growing
 * while it trembles and sweats. A held breath; its eyes snap open. The
 * fingers thrust out and a thin golden beam wrapped in a turning purple
 * spiral shoots straight across the field, grinds into the boulder, drills
 * clean through it and on into the far hill, which blows apart. The beam
 * roars a while and cuts out. A neat round hole, glowing and smoking. It
 * blows the smoke off its fingertips.
 */
const spiralDrillBeam: SuperpowerDef = {
  title: 'Spiral Drill Beam',
  costume: { body: 'martialGi' },
  ms: DB_MS,
  pose(p, { q, e, k }) {
    const plant = dbPlant(q);
    const charge = dbCharge(q);
    const grow = dbGrow(q);
    const hold = dbHold(q);
    const fire = dbFire(q);
    const blow = dbBlow(q);
    const intent = Math.max(plant * (1 - blow), fire);
    // Planted, low, a hard stare across at the boulder.
    p.y += 1.5 * plant * k;
    p.x -= 4 * plant * k;
    blend(p, fierce, intent * k);
    p.gazeX = lerp(p.gazeX, 0.85, intent * k);
    p.gazeY = lerp(p.gazeY, -0.05, intent * k);
    // The charge: screwing its eyes up, sinking, trembling harder and harder.
    blend(p, squeeze, (0.2 + 0.55 * grow) * charge * k);
    p.y += 1.4 * charge * k;
    p.pear += 0.12 * charge * k;
    p.x += (0.3 + 1.4 * grow) * Math.sin(e / 23) * charge * k;
    // The held breath: still; then the eyes snap open.
    const snap = smoothstep(db(4_080), db(4_130), q) * hold;
    blend(p, wide, 0.6 * snap * k);
    p.stretch += 0.04 * hold * k;
    // Firing: driven into it, shoved back, shaking with it.
    const since = Math.max(0, e - FIRE_MS) / 1_000;
    p.rot += 8 * fire * k;
    p.x -= 7 * fire * (1 - 0.4 * springAt(since, 3, 5)) * k;
    p.x += 0.8 * Math.sin(e / 15) * fire * k;
    blend(p, wide, 0.4 * fire * k);
    // Blowing the smoke off its fingertips: a cool half-lid.
    blend(p, halfLid, blow * k);
    p.gazeX = lerp(p.gazeX, 0.3, blow * k);
    p.gazeY = lerp(p.gazeY, 0.2, blow * k);
    p.blush *= 1 - intent * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const raise = dbRaise(q);
    const charge = dbCharge(q);
    const grow = dbGrow(q);
    const hold = dbHold(q);
    const fire = dbFire(q);
    const blow = dbBlow(q);
    const tick = kit.every(32);
    dbCamera(kit);
    kit.shake(1.2 * grow * charge + 2.4 * fire);

    // The far hill and the boulder, standing still in the world.
    const there = smoothstep(0, db(250), q) * (1 - smoothstep(db(7_150), db(7_550), q));
    const blown = e >= HILL_MS;
    kit.back(blown ? 'p05MesaBroken' : 'p05Mesa', MESA_X - bodyX, GROUND - bodyY, 0, MESA_SIZE, there);
    const embers = blown ? 1 - smoothstep(HILL_MS + 400, HILL_MS + 1_900, e) : 0;
    if (embers > 0.01) kit.back('p05MesaCracks', MESA_X - bodyX, GROUND - bodyY, 0, MESA_SIZE, embers * there);
    const holed = e >= PIERCE_MS;
    const grind = e >= HIT_MS && e < PIERCE_MS + 80 ? 1.2 * Math.sin(e / 10) : 0;
    kit.front(holed ? 'p05BoulderHoled' : 'p05Boulder', ROCK_X + grind - bodyX, GROUND - bodyY, 0, 1, there);
    const hot = holed ? 1 - smoothstep(db(5_900), db(7_400), q) : 0;
    if (hot > 0.01) kit.front('p05HoleHot', ROCK_X + grind - bodyX, BEAM_Y - bodyY, 0, 1, hot * there);

    // The hand: two fingers raised to the brow, then thrust straight out, then up to its lips.
    const thrust = smoothstep(db(FIRE_MS - 20), db(FIRE_MS + 40), q);
    const lower = smoothstep(db(5_760), db(6_100), q);
    const beamY = BEAM_Y - bodyY;
    if (blow > 0.01) {
      kit.front('p05TwoFingers', lerp(22, 19, blow), lerp(12, 10, blow), lerp(30, -10, blow), 1.2);
    } else if (thrust > 0.01 && lower < 0.99) {
      kit.front('p05TwoFingers', lerp(lerp(HAND_X, TIP_DX - 15, thrust), 22, lower), lerp(lerp(HAND_Y, beamY, thrust), 12, lower), lerp(lerp(-6, 90, thrust), 30, lower), 1.2);
    } else if (raise > 0.01) {
      kit.front('p05TwoFingers', lerp(22, HAND_X, raise), lerp(12, HAND_Y, raise), lerp(30, -6, raise), 1.2);
    }
    kit.hand(-24, 12 + 1.4 * charge, 0.3 * charge, 0.3 * charge);

    // The long charge: light on the brow, purple lightning crackling at the fingertips.
    const gather = Math.max(charge * (0.35 + 0.65 * grow), 0.95 * hold);
    if (gather > 0.01 && thrust < 0.5) {
      const tipX = lerp(22, HAND_X, raise) - 1.5;
      const tipY = lerp(12, HAND_Y, raise) - 15.5;
      kit.front('p05BrowGlow', 3, -25, 0, 0.5 + 0.4 * gather, gather);
      kit.front(flick(e, 50) ? 'p05CrackleA' : 'p05CrackleB', tipX, tipY - 4 * gather, (e / 7) % 360, (0.5 + 0.45 * gather) * (1 + 0.1 * Math.sin(e / 13)), Math.min(1, gather * 1.4));
      kit.tint('fxGold', 0.12 * gather);
      if (tick && charge > 0.3 && kit.random() < 0.3 + 0.5 * grow) {
        // Only above the fingertips, so the lightning never crosses its eyes.
        const a = -Math.PI * (0.1 + 0.8 * kit.random());
        kit.spawn({ kind: kit.random() < 0.5 ? 'p05CrackleA' : 'p05CrackleB', life: 150, x: tipX + 12 * Math.cos(a), y: tipY + 12 * Math.sin(a), scale0: 0.45 + 0.35 * grow, scale1: 0.6 + 0.35 * grow, rot0: a * DEG + 90 });
      }
    }
    if (kit.once('rumble', db(1_250))) kit.shout('ゴゴゴ…', -20, -62, -8, 'fxWhite', 0.9, 1_100);
    if (kit.once('sweat0', db(2_100))) kit.sweat();
    if (kit.once('crackle', db(2_500))) kit.shout('バチバチッ', 20, -52, 8, 'fxPurple', 1.2, 1_000);
    if (kit.once('sweat1', db(3_200))) kit.sweat();
    if (kit.once('snap', db(4_100))) kit.spawn({ kind: 'glint', life: 260, x: 10.4, y: -8, scale0: 1.4, scale1: 0.2, spin: 200 });

    // The beam: the spiral behind, the core, the spiral in front, the point; light thrown on the ground.
    if (fire > 0.01) {
      // Straight out to the boulder; held at its face while it grinds; then on through to the hill.
      const tipX = TIP_DX - 7 * fire;
      const tipW = bodyX + tipX;
      const flown = tipW + Math.max(0, e - FIRE_MS) * BEAM_SPEED;
      const headW = e < PIERCE_MS ? Math.min(flown, ROCK_FACE) : Math.min(MESA_FACE, ROCK_FACE + (e - PIERCE_MS) * 1.1);
      const len = Math.max(4, headW - tipW);
      const thick = fire * (0.9 + 0.1 * Math.sin(e / 21));
      const headX = headW - bodyX;
      kit.front('p05GroundLight', tipX, GROUND - bodyY - 1, 0, 1, 0.8 * fire, len / 100);
      const creep = (e * 0.14) % SPIRAL_TURN;
      for (let x = tipX - SPIRAL_TURN + creep; x < headX - 8; x += SPIRAL_TURN) {
        if (x > tipX - 9) kit.front('p05SpiralBack', x, beamY, 0, thick, 1);
      }
      kit.front('p05BeamCore', tipX, beamY, 0, thick, 1, len / (100 * thick));
      for (let x = tipX - SPIRAL_TURN + creep; x < headX - 8; x += SPIRAL_TURN) {
        if (x > tipX - 9) kit.front('p05SpiralFront', x, beamY, 0, thick, 1);
      }
      if (e < HILL_MS + 60) kit.front('p05DrillHead', headX, beamY, (e / 2) % 360, thick * (1 + 0.15 * Math.sin(e / 17)), 1);
      kit.front('p05Muzzle', tipX, beamY, (e / 3) % 360, thick * (0.9 + 0.15 * Math.sin(e / 19)), 1);
      kit.tint('fxGold', 0.2 * fire);
    }

    // The release: a white frame, a ring off the fingertips, the yell.
    kit.flash(bell(q, db(FIRE_MS - 15), db(FIRE_MS), db(FIRE_MS + 30), db(FIRE_MS + 70)));
    if (kit.once('fire', db(FIRE_MS))) {
      kit.jolt(4);
      kit.spawn({ kind: 'shockRing', life: 420, x: TIP_DX, y: beamY, scale0: 0.2, scale1: 1.3 });
      kit.shout('はあっ!!', -10, -96, -8, 'fxPurple', 2.4, 1_300);
    }
    // Grinding into the rock: chips and sparks sprayed back.
    if (e >= HIT_MS && e < PIERCE_MS && tick) {
      for (let n = 0; n < 2; n++) {
        kit.spawn({ kind: 'spark', life: 400, x: ROCK_FACE - bodyX, y: beamY, vx: -(80 + 160 * kit.random()), vy: -140 + 200 * kit.random(), gravity: 300, scale0: 1.3, scale1: 0.3, spin: 300 });
      }
      kit.spawn({ kind: 'pebble', life: 2_200, x: ROCK_FACE - bodyX, y: beamY, vx: -(40 + 90 * kit.random()), vy: -(60 + 120 * kit.random()), gravity: 520, floor: GROUND - bodyY, bounce: 0.4, scale0: 1.2, scale1: 1, spin: 300 * kit.flip() });
    }
    if (kit.once('grind', db(HIT_MS))) kit.shout('ギュイイイン', ROCK_X - 60 - bodyX, -78 - bodyY, 8, 'fxGold', 2.2, 900);
    // Through: rubble blown out of the far side.
    if (kit.once('pierce', db(PIERCE_MS))) {
      kit.jolt(5);
      for (let n = 0; n < 8; n++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: ROCK_X + 30 - bodyX, y: beamY, vx: 90 + 200 * kit.random(), vy: -(40 + 160 * kit.random()), gravity: 520, floor: GROUND - bodyY, bounce: 0.4, scale0: 1 + 0.8 * kit.random(), scale1: 0.9, spin: 400 * kit.flip() });
      }
    }
    // The point bores into the far hill: sparks and grit sprayed back off it.
    if (e >= BOOM_MS && e < HILL_MS && tick && kit.random() < 0.6) {
      kit.spawn({ kind: 'spark', life: 360, x: MESA_FACE - bodyX, y: beamY, vx: -(60 + 140 * kit.random()), vy: -120 + 160 * kit.random(), gravity: 300, scale0: 1.5, scale1: 0.3, spin: 300 });
      if (kit.random() < 0.3) kit.spawn({ kind: 'smokePuff', life: 900, x: MESA_FACE + 10 * kit.random() - bodyX, y: beamY - 6, vx: -10, vy: -30, scale0: 0.8, scale1: 2 });
    }
    if (kit.once('bore', db(BOOM_MS))) kit.jolt(3);
    // Then the far hill blows apart: a fireball out of its heart, a second out of its top, rock thrown high.
    const boomT = (e - HILL_MS) / 1_000;
    if (boomT > 0 && boomT < 1.1) {
      const swell = Math.min(1, boomT / 0.18);
      const die = 1 - smoothstep(0.5, 1.1, boomT);
      kit.front('p05Boom', MESA_X - 6 - bodyX, GROUND - 32 - bodyY, boomT * 90, (0.35 + 1.05 * swell) * die, die);
      const top = Math.min(1, Math.max(0, boomT - 0.08) / 0.2);
      if (top > 0) kit.front('p05Boom', MESA_X + 12 - bodyX, GROUND - 70 - bodyY - 30 * boomT, -boomT * 70, (0.25 + 0.75 * top) * die, die);
    }
    if (kit.once('boom', db(HILL_MS))) {
      kit.jolt(9);
      kit.shout('ドゴォォン', MESA_X - 70 - bodyX, -140 - bodyY, 8, 'fxOrange', 3, 1_300);
      kit.spawn({ kind: 'p05SoftRing', life: 600, x: MESA_X - 6 - bodyX, y: GROUND - 32 - bodyY, scale0: 0.5, scale1: 2.6 });
      // Rock blown off the top: high and wide, landing round the hill's foot.
      for (let n = 0; n < 12; n++) {
        const side = n % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'pebble', life: 2_150, x: MESA_X - 26 + 52 * kit.random() - bodyX, y: GROUND - 58 - bodyY, vx: side * (30 + 80 * kit.random()), vy: -(220 + 220 * kit.random()), gravity: 520, floor: GROUND - bodyY, bounce: 0.35, scale0: 1.8 + 1.4 * kit.random(), scale1: 1.6, spin: 300 * side });
      }
    }
    if (e > HILL_MS + 120 && e < 6_500 && tick && kit.random() < 0.3) {
      kit.spawn({ kind: 'smokePuff', life: 1_000, x: MESA_X - 26 + 52 * kit.random() - bodyX, y: GROUND - 60 - bodyY, vy: -70, vx: 10, scale0: 1.6, scale1: 3.6 });
    }
    // The hole smoking out of both ends.
    if (holed && e > 5_760 && e < 6_500 && tick && kit.random() < 0.35) {
      const side = kit.flip();
      kit.spawn({ kind: 'smokePuff', life: 1_000, x: ROCK_X + 30 * side - bodyX, y: beamY - 2, vx: 10 * side, vy: -22, scale0: 0.7, scale1: 1.8 });
    }
    if (kit.once('hiss', db(5_950))) kit.letter('シュウゥ…', ROCK_X - 20 - bodyX, -70 - bodyY, 6);

    // Smoke curling off its own fingertips; it blows it away.
    if (blow > 0.3 && tick && kit.random() < 0.3 && q < db(6_900)) {
      kit.spawn({ kind: 'steamPuff', life: 800, x: 17, y: -8, vx: 6, vy: -16, scale0: 0.3, scale1: 0.8 });
    }
    if (kit.once('puff', db(6_900))) {
      kit.letter('ふっ', -6, -36, -6);
      kit.spawn({ kind: 'steamPuff', life: 550, x: 15, y: -6, vx: 40, vy: -24, scale0: 0.6, scale1: 1.4 });
    }

    return {
      mouth: fire > 0.05 ? [0.85 * fire, 0.1] : blow > 0.3 && q > db(6_850) && q < db(7_050) ? [0.2, 0] : charge > 0.2 ? [0.1, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The buzzing disc.
// ═════════════════════════════════════════════════════════════════════════

const DS_MS = 7_600;
const ds = (ms: number): number => ms / DS_MS;
/** The tall rock it cuts, far across the ground, and the height of the cut (world units). */
const SPIRE_X = 200;
const CUT_WORLD_Y = GROUND - 40;
/** The cut-off top's centre, from the rock's base, and how far it slides before it tips. */
const TOP_UP = 70;
const TOP_SLIDE = 13;
/** The hand held up overhead, palm flat to the sky; drawn back for the throw; out in front after it. */
const UP_X = 3;
const UP_Y = -47;
const BACK_X = -9;
const BACK_Y = -51;
const FLING_X = 34;
const FLING_Y = -4;
const BACK_MS = 3_780;
const THROW_MS = 4_060;
const SWING_MS = 140;
/** The disc leaves the hand halfway through the swing, from about here in the world. */
const RELEASE_MS = THROW_MS + SWING_MS / 2;
const DISC_X0 = 20;
const DISC_Y0 = -44;
/** How fast it flies, units per millisecond: across the field in about a third of a second. */
const DISC_SPEED = 0.42;
/** When its rim meets the rock, and when it is through. */
const CUT_MS = RELEASE_MS + (SPIRE_X - 23 - DISC_X0) / DISC_SPEED;
const THROUGH_MS = CUT_MS + 46 / DISC_SPEED;
/** The top slides along the cut, then tips off and falls. */
const SLIDE_MS = 5_150;
const TIP_MS = 5_600;
const TOP_TOSS = { x: SPIRE_X + TOP_SLIDE, y: GROUND - TOP_UP, vx: 62, vy: -26, gravity: 620, floor: GROUND - 21, bounce: 0.22, grip: 0.45, spin: 210 };
const TOP_LAND_MS = TIP_MS + (1_000 * (-TOP_TOSS.vy + Math.sqrt(TOP_TOSS.vy * TOP_TOSS.vy + 2 * TOP_TOSS.gravity * (TOP_TOSS.floor - TOP_TOSS.y)))) / TOP_TOSS.gravity;
const STING_MS = 6_350;

const dsPlant = (q: number): number => smoothstep(ds(80), ds(450), q) * (1 - smoothstep(ds(7_100), ds(7_500), q));
const dsUp = (q: number): number => smoothstep(ds(500), ds(900), q);
const dsCircle = (q: number): number => bell(q, ds(900), ds(1_000), ds(1_450), ds(1_550));
const dsForm = (q: number): number => smoothstep(ds(1_400), ds(3_300), q);
const dsHold = (q: number): number => bell(q, ds(3_250), ds(3_450), ds(BACK_MS), ds(THROW_MS));
const dsBack = (q: number): number => smoothstep(ds(BACK_MS), ds(THROW_MS - 20), q);
const dsSwing = (q: number): number => smoothstep(ds(THROW_MS), ds(THROW_MS + SWING_MS), q);
const dsFollow = (q: number): number => bell(q, ds(THROW_MS), ds(THROW_MS + SWING_MS), ds(4_600), ds(5_100));
const dsArmDown = (q: number): number => smoothstep(ds(4_800), ds(5_250), q);
const dsWatch = (q: number): number => bell(q, ds(4_200), ds(4_400), ds(6_100), ds(6_350));
const dsSting = (q: number): number => bell(q, ds(STING_MS), ds(STING_MS + 150), ds(7_000), ds(7_300));
const dsSlide = (q: number): number => {
  const t = smoothstep(ds(SLIDE_MS), ds(TIP_MS), q);
  return t * t;
};

/** Where the hand is: up overhead, drawn back, whipped over and down, dropped to its side. */
const HAND = { x: 0, y: 0, rot: 0 };
function discHand(q: number, e: number): typeof HAND {
  const up = dsUp(q);
  const back = dsBack(q);
  const swing = dsSwing(q);
  const down = dsArmDown(q);
  // The little circle it traces to call the disc up.
  const spin = dsCircle(q) * 4.5;
  const a = e / 70;
  const x0 = lerp(lerp(22, UP_X, up) + spin * Math.cos(a), BACK_X, back);
  const y0 = lerp(lerp(10, UP_Y, up) + spin * 0.4 * Math.sin(a), BACK_Y, back);
  // Over the top in an arc, not a straight line.
  const x = lerp(x0, FLING_X, swing);
  const y = lerp(y0, FLING_Y, swing) - 16 * Math.sin(Math.PI * swing);
  HAND.x = lerp(x, 22, down);
  HAND.y = lerp(y, 11, down);
  HAND.rot = lerp(lerp(-14 * back, 70, swing), 0, down);
  return HAND;
}

/**
 * The shots: wide on the rock far away, a slow push to a medium for the long
 * spin-up, a slow pull back through the held beat and the draw-back so the
 * throw is already wide, in on the rock, then back across to it for the joke
 * by way of a shot that holds both.
 */
function dsCamera(kit: SuperKit): void {
  const { q } = kit;
  // Opening a touch closer and drifting back, so the move eases in without a lurch.
  if (q < ds(950)) glide(kit, smoothstep(ds(100), ds(950), q), 0.68, 66, 0.48, 102, -44);
  else if (q < ds(1_800)) glide(kit, smoothstep(ds(950), ds(1_800), q), 0.48, 102, 0.95, 6, -44);
  else if (q < ds(3_400)) kit.camera(lerp(0.95, 1.08, smoothstep(ds(1_800), ds(3_400), q)), 6);
  else if (q < ds(RELEASE_MS)) glide(kit, smoothstep(ds(3_400), ds(RELEASE_MS - 20), q), 1.08, 6, 0.64, 46, -44);
  else if (q < ds(THROUGH_MS + 150)) glide(kit, smoothstep(ds(RELEASE_MS), ds(RELEASE_MS + 350), q), 0.64, 46, 0.5, 104, -44, 0, 2);
  else if (q < ds(6_100)) {
    const push = smoothstep(ds(THROUGH_MS + 150), ds(SLIDE_MS + 200), q);
    glide(kit, push, 0.5, 104, 0.74, 170, Infinity, 2, 0);
  } else if (q < ds(6_550)) glide(kit, smoothstep(ds(6_100), ds(6_550), q), 0.74, 170, 0.5, 96);
  else glide(kit, smoothstep(ds(6_550), ds(7_250), q), 0.5, 96, 1, 8, -44);
}

/**
 * The buzzing disc. A tall rock stands far off across the ground. It raises
 * one hand straight up, palm flat to the sky, draws a little circle, and a
 * thin disc of golden light spins up above the palm, growing, whirring like
 * a saw, lighting its face. A still beat, eyes on the rock. It draws back and
 * throws overarm: the disc flies low and flat across the field, kicking up
 * dust, slices clean through the rock and away. Nothing happens. Then the top
 * of the rock slides along the cut, tips and crashes down beside the stump.
 * It shakes out its stinging palm.
 */
const spinningDiscThrow: SuperpowerDef = {
  title: 'Spinning Disc Throw',
  costume: { head: 'plateHeadband', body: 'gi' },
  ms: DS_MS,
  pose(p, { q, e, k }) {
    const plant = dsPlant(q);
    const up = dsUp(q) * (1 - dsBack(q));
    const form = dsForm(q) * (1 - dsSwing(q));
    const hold = dsHold(q);
    const back = dsBack(q) * (1 - dsSwing(q));
    const follow = dsFollow(q);
    const watch = dsWatch(q);
    const sting = dsSting(q);
    // Planted, eyes on the rock far away.
    p.y += 1.2 * plant * k;
    blend(p, fierce, Math.max(plant * (1 - sting), follow) * k);
    p.gazeX = lerp(p.gazeX, 0.85, plant * k);
    p.gazeY = lerp(p.gazeY, -0.1, plant * k);
    // Reaching up, eyes rolled up to the disc as it grows.
    p.stretch += 0.06 * up * k;
    p.rot -= 4 * up * k;
    p.gazeX = lerp(p.gazeX, 0.15, up * (1 - hold) * k);
    p.gazeY = lerp(p.gazeY, -0.95, up * (1 - hold) * k);
    p.x += 0.35 * Math.sin(e / 17) * form * (1 - hold) * k;
    // The held beat: eyes level, on the rock.
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(hold, watch) * k);
    p.gazeY = lerp(p.gazeY, -0.15, Math.max(hold, watch) * k);
    // Drawn back for the throw, then the whip: lunging after it, smeared for a frame.
    p.rot -= 9 * back * k;
    p.x -= 3 * back * k;
    p.stretch += 0.04 * back * k;
    const whip = bell(q, ds(THROW_MS), ds(THROW_MS + 60), ds(THROW_MS + 110), ds(THROW_MS + 190));
    p.rot += 16 * follow * k;
    p.x += 5 * follow * k;
    p.stretch -= (0.05 * follow + 0.1 * whip) * k;
    blend(p, wide, 0.5 * follow * k);
    // The top crashes down: a blink.
    blend(p, round, bell(q, ds(TOP_LAND_MS - 20), ds(TOP_LAND_MS + 20), ds(TOP_LAND_MS + 150), ds(TOP_LAND_MS + 300)) * k);
    // Its palm stings: screwed-up eyes, then a pleased little squint.
    blend(p, squeeze, 0.7 * sting * (1 - smoothstep(ds(6_850), ds(7_000), q)) * k);
    blend(p, happy, smoothstep(ds(6_850), ds(7_000), q) * sting * k);
    p.gazeX = lerp(p.gazeX, 0.4, sting * k);
    p.gazeY = lerp(p.gazeY, 0.3, sting * k);
    p.blush *= 1 - Math.max(up, follow) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const form = dsForm(q);
    const swing = dsSwing(q);
    const sting = dsSting(q);
    const tick = kit.every(32);
    dsCamera(kit);

    // The rock: whole; then a stump with its top sliding along the cut, tipping, crashing down beside it.
    const there = smoothstep(0, ds(250), q) * (1 - smoothstep(ds(6_950), ds(7_350), q));
    const sx = SPIRE_X - bodyX;
    const sy = GROUND - bodyY;
    if (e < CUT_MS + 20) {
      kit.front('p05Spire', sx, sy, 0, 1, there);
    } else {
      // A shiver as the disc goes through.
      const shiver = e < THROUGH_MS + 120 ? 0.8 * Math.sin(e / 9) : 0;
      kit.front('p05SpireLow', sx + shiver, sy, 0, 1, there);
      if (e >= SLIDE_MS) kit.front('p05SpireCut', sx, sy, 0, 1, there);
      if (e < TIP_MS) {
        const slide = dsSlide(q);
        kit.front('p05SpireTop', sx + shiver + TOP_SLIDE * slide, sy - TOP_UP + 1.2 * slide, 3 * slide, 1, there);
      } else {
        const f = tossAt((e - TIP_MS) / 1_000, TOP_TOSS);
        kit.front('p05SpireTop', f.x - bodyX, f.y - bodyY, 3 + f.rot, 1, there);
      }
      // The cut itself: a line of light across the rock for an instant.
      const line = 1 - smoothstep(THROUGH_MS, THROUGH_MS + 260, e);
      if (line > 0.01) kit.front('p05CutLine', sx - 30, CUT_WORLD_Y - bodyY, 0, 1, line, 0.62);
    }

    // The hands: one up with the disc, one clenched at its side; the stung palm shaken out.
    const hand = discHand(q, e);
    const shakeX = 5 * Math.sin(e / 28) * sting;
    kit.front('flatPalm', hand.x + shakeX, hand.y - 6 * sting, hand.rot + 25 * Math.sin(e / 28) * sting, 1.2);
    kit.hand(-23, 11);
    if (sting > 0.3 && tick && kit.random() < 0.18) {
      kit.spawn({ kind: 'steamPuff', life: 700, x: hand.x + shakeX + 4, y: hand.y - 10, vx: 6, vy: -22, scale0: 0.3, scale1: 0.8 });
    }

    // The disc: spinning up above the palm, then flung low and flat across the field and far away.
    const discFrame: SpriteKind = flick(e, 40) ? 'p05DiscA' : 'p05DiscB';
    if (e < RELEASE_MS) {
      const size = form;
      if (size > 0.01) {
        const s = 0.18 + 1.02 * size;
        const dx = hand.x + 2;
        const dy = hand.y - 6 - 5 * s;
        kit.front(discFrame, dx, dy, hand.rot * 0.25, s * (1 + 0.03 * Math.sin(e / 30)), Math.min(1, size * 3));
        if (size > 0.3 && tick && kit.random() < 0.35) {
          const side = kit.flip();
          kit.spawn({ kind: 'spark', life: 320, x: dx + 26 * s * side, y: dy, vx: 70 * side, vy: -30 * kit.random(), drag: 3, scale0: 0.8, scale1: 0.2 });
        }
        // Its light on the face below it.
        kit.tint('fxGold', 0.14 * size * (1 - swing));
      }
      // The circle it draws in the air to call the disc.
      const ring = dsCircle(q);
      if (ring > 0.01) kit.front('shockRing', hand.x + 2, hand.y - 8, 0, 0.18 + 0.12 * ring, 0.8 * ring, 1);
    } else {
      const t = e - RELEASE_MS;
      const x = DISC_X0 + t * DISC_SPEED;
      const y = lerp(CUT_WORLD_Y, DISC_Y0, Math.exp(-t / 70));
      if (x < 560) {
        kit.front(discFrame, x - bodyX, y - bodyY, 0, 1.25, 1, 1.25);
        if (tick) {
          kit.spawn({ kind: 'streak', life: 220, x: x - 30 - bodyX, y: y - bodyY, rot0: 90, scale0: 1.6, scale1: 0.4 });
          if (x < SPIRE_X - 20) kit.spawn({ kind: 'dust', life: 700, x: x - 10 - bodyX, y: GROUND - 2 - bodyY, vx: -20 + 30 * kit.random(), vy: -30 - 30 * kit.random(), drag: 2, scale0: 1.4, scale1: 3 });
        }
      }
    }

    // The buzz of it, rising.
    if (kit.once('hum', ds(1_800))) kit.letter('キィィン', -40, -46, -8);
    if (kit.once('buzz', ds(2_800))) kit.shout('ギュイイイン', -54, -64, -8, 'fxGold', 1.3, 1_400);
    // The throw.
    if (kit.once('throw', ds(RELEASE_MS))) {
      kit.shout('はっ!', -40, -54, -10, 'fxOrange', 1.6, 900);
      kit.spawn({ kind: 'dashLine', life: 180, x: 18, y: -38, rot0: 60, scale0: 1.6, scale1: 0.5 });
      kit.spawn({ kind: 'dashLine', life: 180, x: 26, y: -26, rot0: 75, scale0: 1.6, scale1: 0.5 });
    }
    // Through the rock: sparks and chips sprayed out of the far side.
    if (kit.once('cut', ds(CUT_MS))) {
      kit.jolt(2);
      kit.shout('シュパッ', sx - 40, CUT_WORLD_Y - 70 - bodyY, 8, 'fxOrange', 2.2, 1_000);
      for (let n = 0; n < 6; n++) {
        kit.spawn({ kind: 'spark', life: 420, x: sx + 24, y: CUT_WORLD_Y - bodyY, vx: 120 + 160 * kit.random(), vy: -90 + 140 * kit.random(), drag: 3, scale0: 1.4, scale1: 0.3, spin: 300 });
      }
      for (let n = 0; n < 4; n++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: sx + 22, y: CUT_WORLD_Y - bodyY, vx: 60 + 100 * kit.random(), vy: -(40 + 90 * kit.random()), gravity: 520, floor: sy, bounce: 0.4, scale0: 1 + 0.5 * kit.random(), scale1: 0.9, spin: 400 * kit.flip() });
      }
    }
    // The silence, then the grind of stone on stone, then the crash.
    if (kit.once('hush', ds(THROUGH_MS + 300))) kit.letter('…', sx - 40, CUT_WORLD_Y - 80 - bodyY, 0);
    if (kit.once('creak', ds(SLIDE_MS + 60))) kit.shout('ズズ…', sx + 6, CUT_WORLD_Y - 60 - bodyY, 8, 'fxBrown', 1.6, 900);
    if (kit.once('thud', ds(TOP_LAND_MS))) {
      kit.jolt(7);
      kit.shout('ドシーン', sx - 10, -96 - bodyY, -6, 'fxBrown', 2.4, 1_100);
      const lx = TOP_TOSS.x + TOP_TOSS.vx * 0.6 - bodyX;
      for (let n = 0; n < 8; n++) {
        const side = n % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'smokePuff', life: 1_100, x: lx + side * (10 + 20 * kit.random()), y: sy - 6, vx: side * (60 + 80 * kit.random()), vy: -20 - 20 * kit.random(), drag: 2.5, scale0: 0.8, scale1: 2 });
      }
      for (let n = 0; n < 5; n++) {
        kit.spawn({ kind: 'pebble', life: 1_300, x: lx + 20 * (kit.random() - 0.5), y: sy - 8, vx: 160 * (kit.random() - 0.5), vy: -(80 + 120 * kit.random()), gravity: 520, floor: sy, bounce: 0.4, scale0: 1 + 0.6 * kit.random(), scale1: 0.9, spin: 400 * kit.flip() });
      }
    }
    if (kit.once('sting', ds(STING_MS + 150))) kit.letter('ヒリヒリ', 30, -40, 8);
    if (kit.once('sweat', ds(STING_MS + 300))) kit.sweat();

    return {
      mouth: dsFollow(q) > 0.3 ? [0.8 * dsFollow(q), 0.1] : sting > 0.3 ? [0.12, 0.6] : form > 0.2 && swing < 0.5 ? [0.12, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The silver calm.
// ═════════════════════════════════════════════════════════════════════════

const SC_MS = 8_800;
const sc = (ms: number): number => ms / SC_MS;
/** The eyes open and the form takes hold. */
const WAKE_MS = 1_300;
/**
 * Three punches from a huge fist off to the right: when each lands, its
 * height, and the slip that lets it by: squashed down under the high one,
 * stepped aside from the straight one, a little hop over the low one.
 */
const PUNCH_AT = [2_500, 3_000, 3_450] as const;
const PUNCH_Y = [-34, 0, 23] as const;
const PUNCH_REACH = [2, 5, 2] as const;
const FIST_SIZE = 0.85;
const SLIP_X = [-2, -31, -2] as const;
const SLIP_Y = [8, 0, -22] as const;
const SLIP_SQUASH = [-0.28, 0, 0.06] as const;
const SLIP_ROT = [0, -8, 4] as const;
/** Then a volley of blasts, high, low, high, low: the same duck and hop, quicker. */
const BLAST_AT = [3_980, 4_130, 4_280, 4_430] as const;
const BLAST_Y = [-25, 19, -25, 19] as const;
const SWAY_Y = [8, -19, 8, -19] as const;
const SWAY_SQUASH = [-0.28, 0.05, -0.28, 0.05] as const;
/** How fast a blast flies, units per millisecond. */
const BLAST_SPEED = 0.95;
/** The haymaker, stopped dead on one fingertip; a held beat; then it bursts. */
const TAP_MS = 4_880;
const BURST_MS = 5_650;
/** The hand it holds up for the stop, from its middle: arm's length out to the right, a little above centre. */
const STOP_HAND_X = 33;
const STOP_HAND_Y = -5;
const STOP_HAND_SIZE = 1.25;
/** The fingertip, where the knuckles stop (p05Finger's tip is 14.5 out). Everything here is from the body's centre. */
const TAP_X = STOP_HAND_X + 14.5 * STOP_HAND_SIZE;
const TAP_Y = STOP_HAND_Y;
/** The haymaker's size, and how far it is drawn back, off the right of the shot, before it comes in. */
const BIG_SIZE = 1.15;
const BIG_BACK = 140;
/** Where the fist waits, off to the right of the shot. */
const FIST_OFF = 400;
/** The right edge of the shot during the punches is about x = 120: past it the arm fades out over 50 units. */
const ARM_GONE_AT = 115;

const scOn = (q: number): number => smoothstep(sc(WAKE_MS - 40), sc(WAKE_MS + 60), q) * (1 - smoothstep(sc(6_500), sc(6_900), q));
/** The aura guttering: it flickers out unevenly as the form runs out. */
function scGutter(q: number, e: number): number {
  if (q < sc(6_100)) return 1;
  const fade = 1 - smoothstep(sc(6_100), sc(6_850), q);
  const stutter = Math.sin(e / 23) + Math.sin(e / 61);
  return stutter > 0.6 - fade ? fade : 0.12 * fade;
}
/** A slip: there in two frames, no wind-up; held while the blow passes; back softly. */
const slip = (q: number, t: number): number => bell(q, sc(t - 75), sc(t - 35), sc(t + 200), sc(t + 500));
const sway = (q: number, t: number): number => bell(q, sc(t - 90), sc(t - 40), sc(t + 40), sc(t + 100));
const scFlop = (q: number): number => bell(q, sc(6_750), sc(7_050), sc(8_300), sc(8_650));
const scLift = (q: number): number => bell(q, sc(4_520), sc(4_800), sc(5_900), sc(6_300));
/** Where the slips and sways have put it, away from its own spot. */
const SLID = { x: 0, y: 0, rot: 0, squash: 0 };
function scSlid(q: number): typeof SLID {
  SLID.x = 0;
  SLID.y = 0;
  SLID.rot = 0;
  SLID.squash = 0;
  for (let i = 0; i < PUNCH_AT.length; i++) {
    const s = slip(q, PUNCH_AT[i] ?? 0);
    SLID.x += (SLIP_X[i] ?? 0) * s;
    SLID.y += (SLIP_Y[i] ?? 0) * s;
    SLID.rot += (SLIP_ROT[i] ?? 0) * s;
    SLID.squash += (SLIP_SQUASH[i] ?? 0) * s;
  }
  for (let i = 0; i < BLAST_AT.length; i++) {
    const s = sway(q, BLAST_AT[i] ?? 0);
    SLID.x -= 2 * s;
    SLID.y += (SWAY_Y[i] ?? 0) * s;
    SLID.squash += (SWAY_SQUASH[i] ?? 0) * s;
  }
  return SLID;
}
/**
 * The fist, in the world: where its knuckles are for punch `i` at time `e`.
 * In from well off the right in one stroke, gathering speed, so it crosses
 * the shot in a blink; held out a moment; then drawn back the same way.
 */
function fistX(e: number, t: number, reach: number): number {
  if (e < t - 200 || e > t + 400) return FIST_OFF;
  if (e < t - 50) {
    const u = (e - (t - 200)) / 150;
    return lerp(FIST_OFF, reach, u * u);
  }
  if (e < t + 140) return reach;
  return lerp(reach, FIST_OFF, smoothstep(t + 140, t + 400, e));
}

/**
 * The silver calm. A hush; eyes shut; then they open silver, and a close,
 * shimmering silver-blue light rises off it like heat, flecks drifting up. A
 * huge fist punches in from the right, three times: each time it is simply
 * a little to one side, no wind-up, never looking, and the fist goes through
 * a silver afterimage of where it was. A volley of red blasts; it sways
 * through them by a hair. The last, biggest punch it stops dead on one
 * fingertip. Stillness. Then the pressure bursts out: the fist is blown away,
 * a wave tears across the whole field, the ground splits. The light gutters
 * and goes out, and it flops, spent, and its stomach growls.
 */
const silverEyedDodge: SuperpowerDef = {
  title: 'Silver-Eyed Dodge',
  costume: { body: 'martialGi' },
  ms: SC_MS,
  pose(p, { q, e, k }) {
    const on = scOn(q);
    const flop = scFlop(q);
    const calm = on * (1 - flop);
    const hush = bell(q, sc(150), sc(450), sc(WAKE_MS - 60), sc(WAKE_MS));
    // The hush: eyes shut, a slow breath.
    blend(p, asleep, hush * k);
    p.stretch += 0.04 * hush * Math.sin(e / 320) * k;
    // Calm: level, blank half-lids, looking at nothing in particular.
    blend(p, halfLid, 0.35 * calm * k);
    p.open = lerp(p.open, 0.9, calm * k);
    p.slant = lerp(p.slant, 0, calm * k);
    p.gazeX = lerp(p.gazeX, 0, calm * k);
    p.gazeY = lerp(p.gazeY, 0, calm * k);
    // For the stop it does not even look at the fist: its eyes stay off to the other side.
    p.gazeX = lerp(p.gazeX, -0.25, scLift(q) * calm * k);
    p.y -= 1.5 * calm * k;
    p.y += 0.5 * Math.sin(e / 400) * calm * k;
    // The slips and sways: the body is elsewhere, the face does not change.
    const s = scSlid(q);
    p.x += s.x * k;
    p.y += s.y * k;
    p.rot += s.rot * k;
    p.stretch += s.squash * k;
    // Spent: sagging down onto its bottom, dazed.
    blend(p, sad, 0.6 * flop * k);
    blend(p, halfLid, flop * k);
    p.y += 5 * flop * k;
    p.pear += 0.24 * flop * k;
    p.stretch -= 0.1 * flop * k;
    p.rot += 6 * flop * k;
    p.gazeY = lerp(p.gazeY, 0.5, flop * k);
    p.blush *= 1 - calm * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const on = scOn(q);
    const gutter = scGutter(q, e);
    const aura = on * gutter;
    const flop = scFlop(q);
    const tick = kit.every(32);

    // The shots: close on the eyes for the hush, out to give the attacks room, wide for the burst, home for the flop.
    // The pull out is slow and the burst is a hard cut behind the white frame.
    // For the stop it leans in slowly on the finger and the fist, so the held picture reads.
    const lean = smoothstep(sc(TAP_MS - 250), sc(TAP_MS + 450), q);
    if (q < sc(BURST_MS) && lean > 0) glide(kit, lean, 0.58, 15, 0.86, 30, -38);
    else if (q < sc(BURST_MS)) glide(kit, smoothstep(sc(WAKE_MS), sc(WAKE_MS + 1_000), q), 1.45, 0, 0.58, 18, -90);
    else glide(kit, smoothstep(sc(6_300), sc(7_100), q), 0.48, 88, 1, 0, -40);
    if (kit.once('burstCut', sc(BURST_MS))) kit.cut();
    kit.shake(0.9 * aura * smoothstep(sc(WAKE_MS), sc(WAKE_MS + 500), q) * (1 - smoothstep(sc(2_200), sc(2_500), q)));

    // The light: a shimmer hugging it, redrawn every few frames like heat haze, threads of it rising.
    if (aura > 0.01) {
      kit.back(flick(e, 60) ? 'silverAuraA' : 'silverAuraB', 0, 0, 0, 1.02 + 0.03 * Math.sin(e / 110), aura, flick(e, 150) ? 1 : -1);
      kit.tint('fxCyan', 0.14 * aura);
      if (tick && kit.random() < 0.55) {
        kit.spawn({ kind: 'p05Wisp', life: 700, x: -26 + 52 * kit.random(), y: -30 - 8 * kit.random(), vy: -55 - 25 * kit.random(), wobble: 3, wobbleRate: 6, scale0: 1, scale1: 1.5 });
      }
      if (tick && kit.random() < 0.4) {
        kit.spawn({ kind: 'glint', life: 1_000, x: -36 + 72 * kit.random(), y: -10 + 34 * kit.random(), vy: -30 - 20 * kit.random(), wobble: 3, wobbleRate: 4, scale0: 0.5, scale1: 0.1 });
      }
      // Grit lifting off the ground round it as the power settles in.
      if (tick && q < sc(2_400) && kit.random() < 0.18) {
        kit.spawn({ kind: 'pebble', life: 1_100, x: -50 + 100 * kit.random(), y: GROUND - bodyY - 1, vy: -24 - 20 * kit.random(), scale0: 0.8 + 0.5 * kit.random(), scale1: 0.6, spin: 140 * kit.flip() });
      }
    }
    // Silver eyes, flickering back to its own as the light gutters.
    if (on * (gutter > 0.5 ? 1 : 0) > 0.5) kit.eyes('metal');
    if (kit.once('hush', sc(350))) kit.shout('シーン…', -40, -40, -6, 'fxWhite', 0.9, 900);
    kit.flash(0.55 * bell(q, sc(WAKE_MS - 20), sc(WAKE_MS), sc(WAKE_MS + 30), sc(WAKE_MS + 70)));
    if (kit.once('wake', sc(WAKE_MS))) {
      kit.spawn({ kind: 'p05SoftRing', life: 600, scale0: 0.7, scale1: 2.4 });
      for (const side of [-1, 1]) kit.spawn({ kind: 'glint', life: 420, x: side * 10.4, y: -6, scale0: 1.6, scale1: 0.2, spin: 240 });
      kit.shout('キィィン', -46, -46, -8, 'fxCyan', 1.2, 1_300);
    }

    // The fists: three punches, then the big one, each its own arm, straight in from off to the right of the
    // shot along its own line and straight back out the same way. Body-relative, like the hand that stops it.
    // The arm fades out to nothing behind its cuff, and the whole arm fades as it leaves the shot, so nothing
    // of it lingers past the right edge of the picture.
    const arm = (x: number, y: number, rot: number, size: number, alpha: number): void => {
      if (alpha <= 0.01) return;
      kit.front('p05ArmTail', x, y, rot, size, alpha);
      kit.front('p05Fist', x, y, rot, size, alpha);
    };
    for (let i = 0; i < PUNCH_AT.length; i++) {
      const t = PUNCH_AT[i] ?? 0;
      const fx = fistX(e, t, PUNCH_REACH[i] ?? 0);
      if (fx >= FIST_OFF) continue;
      const fy = PUNCH_Y[i] ?? 0;
      arm(fx - bodyX, fy - bodyY, 0, FIST_SIZE, 1 - smoothstep(ARM_GONE_AT, ARM_GONE_AT + 50, fx));
      if (e > t - 120 && e < t - 50 && fx < ARM_GONE_AT - 20 && tick) {
        for (const dy of [-10, 3.6, 17]) kit.spawn({ kind: 'dashLine', life: 160, x: fx - bodyX + 50 + 40 * kit.random(), y: fy - bodyY + dy, rot0: 0, scale0: 1.6, scale1: 0.6 });
      }
    }
    if (e > TAP_MS - 420) {
      let x: number;
      let y = TAP_Y;
      let rot = 0;
      if (e < TAP_MS - 140) {
        // Drawn back, glowing red, just off the edge of the shot.
        x = lerp(FIST_OFF, BIG_BACK, smoothstep(TAP_MS - 420, TAP_MS - 140, e));
      } else if (e < TAP_MS) {
        // Then in, gathering speed all the way: it is going flat out when it meets the finger.
        const u = (e - (TAP_MS - 140)) / 140;
        x = lerp(BIG_BACK, TAP_X, u * u);
      } else if (e < BURST_MS) {
        // Stopped dead, knuckles on the fingertip, straining: it shudders back and up and down, never into it.
        const strain = 1 - 0.5 * smoothstep(TAP_MS, TAP_MS + 200, e);
        x = TAP_X + strain * 0.45 * (1 + Math.sin(e / 5.3));
        y = TAP_Y + strain * 0.5 * Math.sin(e / 7.9);
      } else {
        // Blown straight back the way it came by the burst, twisting a little.
        const t = (e - BURST_MS) / 1_000;
        x = TAP_X + 1_400 * t;
        y = TAP_Y - 50 * t;
        rot = -12 * Math.min(1, 4 * t);
      }
      // Out of the wide shot after the burst it fades a little later, past that shot's edge.
      const alpha = e < BURST_MS ? 1 - smoothstep(ARM_GONE_AT, ARM_GONE_AT + 50, x) : 1 - smoothstep(190, 250, x);
      if (alpha > 0.01) {
        if (e < BURST_MS) kit.front('p05RedHaze', x + 10, y + 4, 0, BIG_SIZE * (1 + 0.05 * Math.sin(e / 30)), 0.9 * alpha);
        arm(x, y, rot, BIG_SIZE, alpha);
        if (e > TAP_MS - 140 && e < TAP_MS && x < ARM_GONE_AT - 20 && tick) {
          for (const dy of [-12, 4.5, 21]) kit.spawn({ kind: 'dashLine', life: 160, x: x + 50 + 40 * kit.random(), y: y + dy, rot0: 0, scale0: 1.6, scale1: 0.6 });
        }
      }
    }

    // Each punch goes through the silver shell it left behind.
    for (let i = 0; i < PUNCH_AT.length; i++) {
      const t = PUNCH_AT[i] ?? 0;
      const ghost = bell(q, sc(t - 70), sc(t - 40), sc(t + 30), sc(t + 260));
      if (ghost > 0.01) kit.front('p05Ghost', -bodyX, -1.5 - bodyY, 0, 1 + 0.12 * smoothstep(sc(t), sc(t + 260), q), 0.85 * ghost);
    }
    const ghostTip = BLAST_AT.length;
    for (let i = 0; i < ghostTip; i++) {
      const t = BLAST_AT[i] ?? 0;
      const ghost = bell(q, sc(t - 60), sc(t - 35), sc(t + 10), sc(t + 140));
      if (ghost > 0.01) kit.front('p05Ghost', -bodyX, -1.5 - bodyY, 0, 1, 0.45 * ghost);
    }
    if (kit.once('miss0', sc(PUNCH_AT[0] - 30))) kit.letter('ヒュッ', -44, -40, -8);
    if (kit.once('miss1', sc(PUNCH_AT[1] - 30))) kit.letter('スッ', -60, -44, -8);
    if (kit.once('miss2', sc(PUNCH_AT[2] - 30))) kit.letter('ヒュンッ', -40, -40, -8);
    for (let i = 0; i < PUNCH_AT.length; i++) {
      if (kit.once(i === 0 ? 'gust0' : i === 1 ? 'gust1' : 'gust2', sc((PUNCH_AT[i] ?? 0) - 40))) {
        kit.spawn({ kind: 'puff', life: 500, x: -10 - bodyX, y: (PUNCH_Y[i] ?? 0) - bodyY, vx: -90, scale0: 1, scale1: 2.2 });
      }
    }

    // The volley: blasts from the right, passing through where it just was.
    for (let i = 0; i < BLAST_AT.length; i++) {
      const x = ((BLAST_AT[i] ?? 0) - e) * BLAST_SPEED;
      if (x > -260 && x < 260) kit.front('hotBlast', x - bodyX, (BLAST_Y[i] ?? 0) - bodyY, 0, 1.2, 1);
    }
    if (kit.once('volley', sc(BLAST_AT[0] - 200))) kit.shout('ドドドッ', 70, -60, 8, 'fxRed', 1.4, 900);

    // Hands: loose at its sides; then one lifts, unhurried, a single finger held out at arm's length, and the fist meets it.
    const lift = scLift(q);
    kit.hand(-23, 13 + 3 * flop, 0.6, 0.6);
    if (lift > 0.01) {
      kit.front('p05Finger', lerp(23, STOP_HAND_X, lift), lerp(13, STOP_HAND_Y, lift), lerp(70, 0, lift), lerp(0.95, STOP_HAND_SIZE, lift));
    } else kit.hand(23, 13 + 3 * flop, 0.6, 0.6);

    // The tap: a hit-stop, a small shock ring off the fingertip, then a held silence, the air still shivering round the contact.
    if (kit.once('tap', sc(TAP_MS))) {
      kit.jolt(4);
      kit.spawn({ kind: 'p05SoftRing', life: 420, x: TAP_X, y: TAP_Y, scale0: 0.12, scale1: 0.75 });
      kit.spawn({ kind: 'glint', life: 260, x: TAP_X, y: TAP_Y, scale0: 1.4, scale1: 0.2, spin: 200 });
      kit.letter('ピタッ', TAP_X - 6, TAP_Y - 30, 8);
    }
    if (q > sc(TAP_MS + 200) && q < sc(BURST_MS - 100) && kit.every(260, 'shiver')) {
      kit.spawn({ kind: 'p05SoftRing', life: 360, x: TAP_X, y: TAP_Y, scale0: 0.1, scale1: 0.42 });
    }
    if (kit.once('silence', sc(TAP_MS + 300))) kit.letter('…', -20, -44, 0);

    // The burst: a white frame, the jolt, pressure tearing out across the whole field, the ground splitting.
    kit.flash(bell(q, sc(BURST_MS - 15), sc(BURST_MS), sc(BURST_MS + 40), sc(BURST_MS + 80)));
    // Two frames of pure white over everything, cut rather than faded so it never dims to grey.
    if (q > sc(BURST_MS - 15) && q < sc(BURST_MS + 45)) kit.front('whiteOut', 60 - bodyX, -bodyY, 0, 2.4, 1);
    if (kit.once('burst', sc(BURST_MS))) {
      kit.jolt(11);
      kit.shout('ドンッ!!', 60, -70, 8, 'fxCyan', 2.6, 1_400);
      kit.spawn({ kind: 'p05SoftRing', life: 700, x: TAP_X + 4, y: TAP_Y, scale0: 0.4, scale1: 4.2 });
      for (let n = 0; n < 3; n++) {
        kit.spawn({ kind: 'pressureWave', life: 800 + 160 * n, x: TAP_X + 10 + 8 * n, y: TAP_Y, vx: 330 - 50 * n, scale0: 0.7 + 0.3 * n, scale1: 2.6 + 0.4 * n });
      }
      for (let n = 0; n < 10; n++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: TAP_X + 4 + 30 * kit.random(), y: GROUND - bodyY - 2, vx: 120 + 260 * kit.random(), vy: -(80 + 180 * kit.random()), gravity: 520, floor: GROUND - bodyY, bounce: 0.4, scale0: 1.1 + 0.8 * kit.random(), scale1: 1, spin: 400 * kit.flip() });
      }
      kit.spawn({ kind: 'p05Dome', life: 650, x: TAP_X + 4, y: TAP_Y, scale0: 0.3, scale1: 3.2 });
      // A wall of dust driven out along the ground.
      for (let n = 0; n < 9; n++) {
        kit.spawn({ kind: 'smokePuff', life: 1_100 + 500 * kit.random(), x: TAP_X + 40 * kit.random(), y: GROUND - bodyY - 4 - 14 * kit.random(), vx: 200 + 320 * kit.random(), vy: -20 - 30 * kit.random(), drag: 2.2, scale0: 0.8 + kit.random(), scale1: 2.2 + 1.6 * kit.random() });
      }
    }
    // The wind of it, streaming away to the right.
    if (q > sc(BURST_MS) && q < sc(6_300) && tick) {
      kit.spawn({ kind: 'dashLine', life: 260, x: 20 + 120 * kit.random(), y: -60 + 80 * kit.random(), vx: 420, rot0: 0, scale0: 1.6, scale1: 0.6 });
    }
    // The ground it stood on, split.
    const cracked = smoothstep(sc(BURST_MS), sc(BURST_MS + 60), q) * (1 - smoothstep(sc(8_050), sc(8_450), q));
    if (cracked > 0.01) kit.back('p05Crack', 22 - bodyX, GROUND - bodyY, 0, 1.4, cracked);

    // Spent, and hungry.
    if (kit.once('limp', sc(6_900))) kit.letter('へなへな…', -44, -36, -6);
    if (kit.once('sweat', sc(7_050))) kit.sweat();
    if (kit.once('growl', sc(7_600))) kit.shout('ぐぅぅ〜', 16, 22, 6, 'fxOrange', 1.1, 1_000);

    return { mouth: flop > 0.2 ? [0.3 * flop, 0] : lift > 0.5 ? [0.04, 0.3] : null, head: null };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The blinding flash.
// ═════════════════════════════════════════════════════════════════════════

const SF_MS = 7_000;
const sf = (ms: number): number => ms / SF_MS;
/** The sparring partner squaring up to it, in the world. */
const RIVAL_X = 122;
const RIVAL_SIZE = 1;
const FLASH_MS = 3_800;
/** The frame stays pure white this long, then the light shrinks back into it. */
const WHITE_MS = 240;

const sfSet = (q: number): number => smoothstep(sf(300), sf(800), q) * (1 - smoothstep(sf(FLASH_MS), sf(FLASH_MS + 100), q));
const sfHands = (q: number): number => smoothstep(sf(1_150), sf(1_450), q) * (1 - smoothstep(sf(4_500), sf(4_900), q));
const sfCharge = (q: number): number => bell(q, sf(1_450), sf(1_800), sf(3_350), sf(3_450));
const sfHold = (q: number): number => bell(q, sf(3_350), sf(3_450), sf(FLASH_MS - 40), sf(FLASH_MS));
const sfYell = (q: number): number => bell(q, sf(FLASH_MS - 30), sf(FLASH_MS), sf(4_250), sf(4_500));
const sfSmug = (q: number): number => bell(q, sf(4_700), sf(5_000), sf(6_500), sf(6_850));
const sfRival = (q: number): number => smoothstep(sf(0), sf(300), q) * (1 - smoothstep(sf(6_350), sf(6_750), q));

/** The shots: the two of them squared up, a slow push in on the hands at its face, a hard cut on the white to wide on the reeling rival. */
function sfCamera(kit: SuperKit): void {
  const { q } = kit;
  if (q < sf(FLASH_MS)) {
    glide(kit, smoothstep(sf(700), sf(1_700), q), 0.6, 58, 1.35, 0, -44);
    if (q > sf(1_700)) kit.camera(lerp(1.35, 1.5, smoothstep(sf(1_700), sf(FLASH_MS), q)), 0);
  } else kit.camera(lerp(0.56, 0.62, smoothstep(sf(FLASH_MS + WHITE_MS + 300), sf(6_000), q)), 58);
  if (kit.once('flashCut', sf(FLASH_MS))) kit.cut();
}

/**
 * The blinding flash. A sparring partner squares up to it across the ground.
 * It plants itself and brings both hands up beside its face, palms in,
 * fingers spread wide; light gathers on it while it trembles; a held breath;
 * then, eyes screwed shut, a yell and a flash of pure white that swallows
 * the whole picture and shrinks back into it in a burst of rays. The rival
 * reels about, hands clamped over its eyes, tears flying. It opens its eyes,
 * looks, and grins.
 */
const blindingLightFlash: SuperpowerDef = {
  title: 'Blinding Light Flash',
  costume: { body: 'martialGi' },
  ms: SF_MS,
  pose(p, { q, e, k }) {
    const set = sfSet(q);
    const charge = sfCharge(q);
    const hold = sfHold(q);
    const yell = sfYell(q);
    const smug = sfSmug(q);
    // Planted, eyes hard on its rival.
    blend(p, fierce, set * k);
    p.gazeX = lerp(p.gazeX, 0.8, set * k);
    p.gazeY = lerp(p.gazeY, 0, set * k);
    p.y += 1.4 * set * k;
    // Gathering light: trembling harder and harder; then dead still, drawn up.
    p.x += (0.2 + 0.7 * smoothstep(sf(1_450), sf(3_350), q)) * Math.sin(e / 21) * charge * k;
    p.stretch += 0.04 * hold * k;
    // The yell: eyes screwed shut, head back, stretched tall.
    blend(p, squeeze, yell * k);
    p.stretch += 0.09 * yell * k;
    p.rot -= 6 * yell * k;
    p.y -= 2.5 * yell * k;
    // Then a peek at the damage, and a smug grin, edging away.
    blend(p, happy, 0.85 * smug * k);
    p.gazeX = lerp(p.gazeX, 0.85, smug * k);
    p.x -= 5 * smoothstep(sf(5_400), sf(6_300), q) * smug * k;
    p.y -= 1.6 * Math.abs(Math.sin(e / 110)) * smoothstep(sf(5_400), sf(5_600), q) * smug * k;
    p.blush = lerp(p.blush * (1 - set * k), 0.5, smug * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const hands = sfHands(q);
    const charge = sfCharge(q);
    const hold = sfHold(q);
    const rival = sfRival(q);
    const tick = kit.every(32);
    sfCamera(kit);

    // The rival: up on its toes in a guard; after the flash, reeling, hands over its eyes.
    if (rival > 0.01) {
      const blind = e >= FLASH_MS + WHITE_MS;
      const reel = smoothstep(FLASH_MS + WHITE_MS, FLASH_MS + WHITE_MS + 300, e);
      const sway = Math.sin(e / 230);
      const x = RIVAL_X + 14 * sway * reel + 8 * reel - bodyX;
      const hop = blind ? 2.5 * Math.abs(Math.sin(e / 115)) : 2 * Math.abs(Math.sin(e / 170));
      const y = GROUND - 24 * RIVAL_SIZE - hop - bodyY;
      kit.front(blind ? 'p05RivalBlind' : 'p05Rival', x, y, blind ? 14 * sway * reel + 6 : -6, RIVAL_SIZE * rival, 1);
      if (blind && e < 6_000 && tick && kit.random() < 0.12) {
        const side = kit.flip();
        kit.spawn({ kind: 'drop', life: 600, x: x + 22 * side, y: y - 2, vx: 50 * side, vy: -50, gravity: 300, scale0: 0.9, scale1: 0.6 });
      }
      if (blind && e < 6_000 && kit.every(260) && reel > 0.5) {
        kit.spawn({ kind: 'dizzyStar', life: 800, x: x + 14 * kit.flip(), y: y - 30, vy: -14, scale0: 1.3, scale1: 0.6, spin: 200 });
      }
    }

    // Both hands up beside its face, palms in, fingers spread wide.
    if (hands > 0.01) {
      const shake = 0.7 * Math.sin(e / 19) * charge;
      const spread = 1 + 0.1 * sfYell(q);
      kit.front('thrustPalm', lerp(-25, -23.5, hands) * spread + shake, lerp(12, -6, hands), lerp(-150, -12, hands), 1.25);
      kit.front('thrustPalm', lerp(25, 23.5, hands) * spread + shake, lerp(12, -6, hands), lerp(150, 12, hands), 1.25, 1, -1);
    } else {
      kit.hand(-24, 12);
      kit.hand(24, 12);
    }

    // Light gathering in it: a white glow behind growing, glints off the fingertips, the body lit.
    const gather = Math.max(charge * smoothstep(sf(1_450), sf(3_350), q), hold);
    if (gather > 0.01) {
      kit.back('p05Flare', 0, -6, e / 12, 0.08 + 0.1 * gather + 0.02 * Math.sin(e / 45), gather);
      kit.tint('fxWhite', 0.2 * gather);
      if (tick && kit.random() < 0.25 * gather) {
        const side = kit.flip();
        kit.spawn({ kind: 'glint', life: 300, x: side * (26 + 6 * kit.random()), y: -16 - 8 * kit.random(), scale0: 1.2, scale1: 0.2, spin: 200 });
      }
    }
    if (kit.once('build', sf(1_700))) kit.letter('はあああ…', -44, -44, -8);
    if (kit.once('hush', sf(3_400))) kit.letter('…', -30, -40, 0);

    // The flash: the whole picture white, held; then the light shrinks back into it in a burst of rays.
    kit.flash(bell(q, sf(FLASH_MS - 20), sf(FLASH_MS), sf(FLASH_MS + 300), sf(FLASH_MS + 500)));
    if (e >= FLASH_MS - 15 && e < FLASH_MS + WHITE_MS + 320) {
      const t = clamp((e - FLASH_MS - WHITE_MS) / 320, 0, 1);
      if (t < 1) kit.front('whiteOut', 0, -10, 0, 2.8 * (1 - t) * (1 - t) + 0.02, 1);
    }
    const rays = clamp((e - FLASH_MS - WHITE_MS) / 900, 0, 1);
    if (e > FLASH_MS + WHITE_MS - 40 && rays < 1) kit.front('p05Flare', 0, -10, e / 9, 1.5 * (1 - rays) * (1 - rays) + 0.05, 1);
    if (rays > 0 && rays < 1) kit.tint('fxWhite', 0.4 * (1 - rays));
    if (kit.once('flash', sf(FLASH_MS))) {
      kit.jolt(5);
      kit.shout('ピカッ!!', -60, -80, -8, 'fxGold', 2.6, 1_400);
      kit.shout('はっ!!', 34, -60, 8, 'fxWhite', 1.6, 900);
    }
    if (kit.once('ring', sf(FLASH_MS + WHITE_MS))) kit.spawn({ kind: 'shockRing', life: 600, x: 0, y: -10, scale0: 0.8, scale1: 4.5 });
    if (kit.once('ouch', sf(FLASH_MS + WHITE_MS + 250))) kit.shout('うわぁっ!', RIVAL_X - 40 - bodyX, -50 - bodyY, 8, 'fxRed', 1.5, 1_200);
    if (kit.once('grin', sf(5_050))) kit.letter('ニヤッ', -46, -40, -8);
    if (kit.once('sweat', sf(5_600))) kit.sweat();

    return {
      mouth: sfYell(q) > 0.1 ? [0.95 * sfYell(q), 0.2] : charge > 0.2 ? [0.12, 0] : sfSmug(q) > 0.3 ? [0.15, 0.9] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The wish dragon.
// ═════════════════════════════════════════════════════════════════════════

const WD_MS = 9_000;
const wd = (ms: number): number => ms / WD_MS;
const BALL_KINDS: readonly SpriteKind[] = ['wishBall1', 'wishBall2', 'wishBall3', 'wishBall4', 'wishBall5', 'wishBall6', 'wishBall7'];
const BALL_SIZE = 1.4;
/** The heap of balls on the ground to its right, in the world: four below, three on top. */
const HEAP_X = 58;
const BALL_X = [HEAP_X - 22.5, HEAP_X - 7.5, HEAP_X + 7.5, HEAP_X + 22.5, HEAP_X - 15, HEAP_X, HEAP_X + 15] as const;
const BALL_Y = [18.4, 18.4, 18.4, 18.4, 5.3, 5.3, 5.3] as const;
/** When they leave, one at a time: the order, and the way each one goes (degrees). */
const SCATTER_ORDER = [3, 0, 5, 1, 6, 2, 4] as const;
const FLASH_NAMES = ["flash0", "flash1", "flash2", "flash3", "flash4", "flash5", "flash6"] as const;
const SCATTER_DIR = [-158, -131, -110, -90, -70, -49, -22] as const;

/**
 * The dragon's body is laid along this path in the world: straight up the
 * pillar of light, a great loop over to the right, back across the sky, a
 * loop on the left, and the head coming down toward the little summoner.
 * It coils tall rather than wide, so the whole of it fits in one wide shot.
 */
const SEG_STEP = 2;
interface Path {
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly rot: Float64Array;
  readonly n: number;
  readonly length: number;
}
function cubic(a: number, b: number, c: number, d: number, t: number): number {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
}
/** Bezier pieces as [x0 y0 x1 y1 x2 y2 x3 y3], sampled evenly along their length. */
function lay(pieces: readonly (readonly number[])[]): Path {
  const fx: number[] = [];
  const fy: number[] = [];
  for (const c of pieces) {
    for (let i = 0; i < 160; i++) {
      const t = i / 160;
      fx.push(cubic(c[0] ?? 0, c[2] ?? 0, c[4] ?? 0, c[6] ?? 0, t));
      fy.push(cubic(c[1] ?? 0, c[3] ?? 0, c[5] ?? 0, c[7] ?? 0, t));
    }
  }
  const last = pieces[pieces.length - 1] ?? [];
  fx.push(last[6] ?? 0);
  fy.push(last[7] ?? 0);
  const along = [0];
  for (let i = 1; i < fx.length; i++) along.push((along[i - 1] ?? 0) + Math.hypot((fx[i] ?? 0) - (fx[i - 1] ?? 0), (fy[i] ?? 0) - (fy[i - 1] ?? 0)));
  const length = along[along.length - 1] ?? 0;
  const n = Math.floor(length / SEG_STEP) + 1;
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const rot = new Float64Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const s = i * SEG_STEP;
    while (j < fx.length - 2 && (along[j + 1] ?? 0) < s) j++;
    const a = along[j] ?? 0;
    const b = along[j + 1] ?? a + 1;
    const f = clamp((s - a) / Math.max(1e-6, b - a), 0, 1);
    const x0 = fx[j] ?? 0;
    const y0 = fy[j] ?? 0;
    const x1 = fx[j + 1] ?? x0;
    const y1 = fy[j + 1] ?? y0;
    x[i] = lerp(x0, x1, f);
    y[i] = lerp(y0, y1, f);
    rot[i] = Math.atan2(y1 - y0, x1 - x0) * DEG;
  }
  return { x, y, rot, n, length };
}
const COILS = lay([
  [HEAP_X, 22, HEAP_X, -80, HEAP_X, -180, HEAP_X, -260],
  [HEAP_X, -260, HEAP_X, -370, 150, -380, 145, -290],
  [145, -290, 140, -210, 100, -190, 55, -205],
  [55, -205, 10, -220, -40, -300, -85, -255],
  [-85, -255, -115, -215, -118, -150, -75, -120],
]);
const at = (s: number): number => clamp(Math.round(s / SEG_STEP), 0, COILS.n - 1);

/** How long the body is behind the head, and its thickness along it: `u` is 0 at the neck, 1 at the tail. */
const DRAGON_LEN = 820;
const girth = (u: number): number => (u < 0.1 ? lerp(0.82, 1, u / 0.1) : u < 0.55 ? 1 : lerp(1, 0.32, (u - 0.55) / 0.45));
/** Where each length of the body sits behind the head: closer together where it is thin. */
const SEG_D: number[] = [];
for (let d = 16; d < DRAGON_LEN - 30; d += 20 * Math.max(0.5, girth(d / DRAGON_LEN))) SEG_D.push(d);
const TAIL_D = (SEG_D[SEG_D.length - 1] ?? 0) + 8;
/** Its four short legs, by distance behind the head. */
const LEG_D = [150, 215, 540, 600] as const;
const HEAD_SIZE = 1.6;

/** A point on the dragon, `d` behind its head, with the ripple running down its body. */
const SPOT = { x: 0, y: 0, rot: 0 };
function dragonAt(head: number, d: number, e: number, alive: number): typeof SPOT {
  const s = head - d;
  const j = at(s);
  const r = COILS.rot[j] ?? 0;
  const w = alive * (4 * Math.sin(s / 46 - e / 330) + 2.6 * Math.sin(e / 760));
  SPOT.x = (COILS.x[j] ?? 0) - Math.sin(r / DEG) * w;
  SPOT.y = (COILS.y[j] ?? 0) + Math.cos(r / DEG) * w + 3 * alive * Math.sin(e / 900);
  SPOT.rot = r + alive * 5 * Math.cos(s / 46 - e / 330);
  return SPOT;
}

const ERUPT_MS = 1_900;
const EMERGE_MS = 1_960;
const FORMED_MS = 3_900;
const WISH_MS = 5_200;
const EYES_MS = 5_800;
const DROP_MS = 5_880;
const BONK_MS = 6_330;
const CATCH_MS = 6_650;
const GONE_MS = 6_500;
const RISE_MS = 6_850;
const SCATTER_MS = 7_400;
const MUNCH_MS = 7_950;

const wdCall = (q: number): number => bell(q, wd(250), wd(600), wd(1_500), wd(1_800));
const wdDark = (q: number): number => smoothstep(wd(1_150), wd(1_800), q) * (1 - smoothstep(wd(7_300), wd(7_950), q));
const wdPillar = (q: number): number => smoothstep(wd(ERUPT_MS - 10), wd(ERUPT_MS + 30), q) * (1 - smoothstep(wd(3_500), wd(4_200), q));
/** How far the head has come along the path: quick up the pillar, slowing as it settles. */
const wdEmerge = (q: number): number => {
  const t = clamp((q - wd(EMERGE_MS)) / wd(FORMED_MS - EMERGE_MS), 0, 1);
  return 1 - Math.pow(1 - t, 2.2);
};
const wdGone = (q: number): number => smoothstep(wd(GONE_MS), wd(GONE_MS + 700), q);
const wdAwe = (q: number): number => bell(q, wd(1_500), wd(1_900), wd(5_050), wd(5_300));
const wdWish = (q: number): number => bell(q, wd(WISH_MS), wd(WISH_MS + 200), wd(DROP_MS - 100), wd(DROP_MS + 50));
const wdHold = (q: number): number => smoothstep(wd(CATCH_MS - 60), wd(CATCH_MS), q) * (1 - smoothstep(wd(8_400), wd(8_680), q));
const wdMunch = (q: number): number => bell(q, wd(MUNCH_MS), wd(MUNCH_MS + 150), wd(8_400), wd(8_680));

/**
 * The shots: close on the summoner, a slow pull back as the sky goes, a hard
 * cut on the white of the eruption to the whole sky for the dragon, a little
 * closer for the wish, wide again for the farewell, then a slow push home.
 */
function wdCamera(kit: SuperKit): void {
  const { q } = kit;
  if (q < wd(ERUPT_MS)) glide(kit, smoothstep(wd(1_100), wd(1_880), q), 1, 28, 0.78, 34, -30);
  else if (q < wd(WISH_MS - 300)) kit.camera(0.42, 28);
  else if (q < wd(GONE_MS)) glide(kit, smoothstep(wd(WISH_MS - 300), wd(WISH_MS + 200), q), 0.42, 28, 0.5, -18);
  else if (q < wd(7_500)) glide(kit, smoothstep(wd(GONE_MS), wd(GONE_MS + 500), q), 0.5, -18, 0.42, 28);
  else glide(kit, smoothstep(wd(7_500), wd(8_500), q), 0.42, 28, 0.95, 2, -44);
  if (kit.once('eruptCut', wd(ERUPT_MS))) kit.cut();
}

/**
 * The wish dragon. Seven orange balls heaped on the ground before it, each
 * with its red stars, pulse with golden light, quicker and quicker as it
 * calls them. The sky goes black. A pillar of light bursts out of them into
 * the clouds, and up it, out of the light, winds an enormous green dragon,
 * coil over coil across the whole sky, until its great head comes down over
 * the tiny summoner: antlers, whiskers, red eyes. It wishes, very small: a
 * cookie. The dragon's eyes blaze, and a cookie falls out of the sky like a
 * shooting star, bonk, onto its head. The dragon burns away into light from
 * the tail; the balls rise, turn to stone and shoot off one by one; the sky
 * clears. It eats the cookie.
 */
const wishGrantingDragon: SuperpowerDef = {
  title: 'Wish-Granting Dragon',
  costume: { body: 'martialGi' },
  ms: WD_MS,
  pose(p, { q, e, k }) {
    const call = wdCall(q);
    const awe = wdAwe(q);
    const wish = wdWish(q);
    const hold = wdHold(q);
    const munch = wdMunch(q);
    const fright = bell(q, wd(ERUPT_MS), wd(ERUPT_MS + 90), wd(ERUPT_MS + 160), wd(ERUPT_MS + 330));
    const bonk = bell(q, wd(BONK_MS - 10), wd(BONK_MS + 30), wd(BONK_MS + 110), wd(BONK_MS + 300));
    const watch = hold * (1 - munch);
    // Calling them: eyes hard on the heap, leaning in.
    blend(p, fierce, call * k);
    p.gazeX = lerp(p.gazeX, 0.85, call * k);
    p.gazeY = lerp(p.gazeY, 0.45, call * k);
    p.rot += 5 * call * k;
    // The sky goes: a look up.
    const up = smoothstep(wd(1_300), wd(1_700), q) * (1 - call);
    // Awe: eyes round, staring up and up at it, a step back, leaning back.
    blend(p, round, awe * k);
    p.gazeX = lerp(p.gazeX, 0.25, Math.max(up, awe) * k);
    p.gazeY = lerp(p.gazeY, -1, Math.max(up, awe) * k);
    p.rot -= 6 * awe * k;
    p.x -= 6 * smoothstep(wd(ERUPT_MS), wd(ERUPT_MS + 300), q) * (1 - smoothstep(wd(7_700), wd(8_300), q)) * k;
    p.x += 0.5 * Math.sin(e / 40) * awe * (1 - smoothstep(wd(3_000), wd(3_600), q)) * k;
    // Jumping out of its skin as the light bursts up.
    p.y -= 9 * fright * k;
    p.stretch += 0.12 * fright * k;
    blend(p, wide, fright * k);
    // The wish: eyes squeezed shut, hoping hard.
    blend(p, squeeze, wish * k);
    p.stretch += 0.05 * wish * k;
    p.y -= 1.5 * wish * k;
    // The cookie lands on its head.
    p.stretch -= 0.16 * bonk * k;
    p.y += 3 * bonk * k;
    blend(p, wide, bonk * k);
    // Holding it, watching the balls go.
    blend(p, happy, 0.5 * watch * k);
    p.gazeX = lerp(p.gazeX, 0.4, watch * smoothstep(wd(RISE_MS), wd(RISE_MS + 200), q) * k);
    p.gazeY = lerp(p.gazeY, -0.9, watch * smoothstep(wd(RISE_MS), wd(RISE_MS + 200), q) * k);
    // Munching.
    blend(p, happy, munch * k);
    p.gazeX = lerp(p.gazeX, 0, munch * k);
    p.gazeY = lerp(p.gazeY, 0.2, munch * k);
    p.y += 0.8 * Math.sin(e / 70) * munch * k;
    p.blush = lerp(p.blush, 0.8, munch * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const call = wdCall(q);
    const dark = wdDark(q);
    const pillar = wdPillar(q);
    const emerge = wdEmerge(q);
    const gone = wdGone(q);
    const tick = kit.every(32);
    wdCamera(kit);

    // The sky gone black, lightning in the cloud.
    if (dark > 0.01) {
      kit.back('p05Night', 28 - bodyX, -200 - bodyY, 0, 1, dark);
      if (tick && dark > 0.6 && kit.random() < 0.07) {
        const bx = (kit.flip() > 0 ? -90 : 110) + 50 * kit.random() - bodyX;
        kit.spawn({ kind: 'p05CloudFlash', life: 260, x: bx, y: -390 - bodyY, scale0: 1.2, scale1: 1.4 });
        kit.spawn({ kind: kit.random() < 0.5 ? 'p05SkyBoltA' : 'p05SkyBoltB', life: 170, x: bx, y: -386 - bodyY, scale0: 1.6, scale1: 1.7, rot0: -10 + 20 * kit.random() });
      }
    }
    if (kit.once('rumble', wd(1_350))) kit.shout('ゴゴゴゴ…', 8, -84, -8, 'fxPurple', 1.4, 560);
    kit.shake(1.6 * smoothstep(wd(1_150), wd(1_800), q) * (1 - smoothstep(wd(ERUPT_MS - 20), wd(ERUPT_MS), q)) + 5 * bell(q, wd(ERUPT_MS), wd(ERUPT_MS + 200), wd(2_900), wd(3_600)));

    // The pillar of light: up out of the heap into the clouds in a fifth of a second.
    if (pillar > 0.01) {
      const reach = 1 - Math.pow(1 - smoothstep(wd(ERUPT_MS), wd(ERUPT_MS + 200), q), 2);
      const thick = (0.6 + 0.5 * reach) * (1 + 0.07 * Math.sin(e / 23)) * lerp(0.4, 1, pillar);
      kit.back(flick(e, 45) ? 'p05PillarA' : 'p05PillarB', HEAP_X - bodyX, 24 - bodyY, -90, thick, pillar, (560 * reach) / (100 * thick));
      kit.back('p05PillarFoot', HEAP_X - bodyX, 24 - bodyY, 0, 1.3 + 0.1 * Math.sin(e / 31), pillar);
      kit.tint('fxGold', 0.24 * pillar);
    }

    // The dragon: legs, then its tail, then its body from the tail up, then the head over all.
    const head = emerge * COILS.length;
    const alive = smoothstep(wd(3_200), wd(FORMED_MS + 300), q);
    const cut = (1 - gone) * (DRAGON_LEN + 70);
    if (head > 6 && gone < 1) {
      const shrink = (d: number): number => clamp((cut - d) / 50, 0, 1);
      for (const d of LEG_D) {
        if (head - d < 30 || d > cut) continue;
        const u = d / DRAGON_LEN;
        const s = dragonAt(head, d, e, alive);
        const g = girth(u) * shrink(d);
        const r = s.rot / DEG;
        kit.front('p05DragonLeg', s.x - Math.sin(r) * 14 * g - bodyX, s.y + Math.cos(r) * 14 * g - bodyY, s.rot + 10 * Math.sin(e / 400 + d), 1.25 * g, 1);
      }
      if (head - TAIL_D > 0 && TAIL_D < cut) {
        const s = dragonAt(head, TAIL_D, e, alive);
        const g = girth(1) * shrink(TAIL_D);
        kit.front('p05DragonTail', s.x - bodyX, s.y - bodyY, s.rot, g * 1.06, 1, 2.2);
      }
      for (let i = SEG_D.length - 1; i >= 0; i--) {
        const d = SEG_D[i] ?? 0;
        if (head - d < 0 || d > cut) continue;
        const s = dragonAt(head, d, e, alive);
        kit.front('p05Coil', s.x - bodyX, s.y - bodyY, s.rot, girth(d / DRAGON_LEN) * shrink(d), 1);
      }
      // Where it is burning away into light.
      if (gone > 0.01 && cut > 0) {
        const s = dragonAt(head, Math.max(0, cut - 20), e, alive);
        kit.front('haloGold', s.x - bodyX, s.y - bodyY, 0, 0.9, 1);
        if (tick) kit.spawn({ kind: 'glint', life: 600, x: s.x - bodyX + 30 * (kit.random() - 0.5), y: s.y - bodyY + 30 * (kit.random() - 0.5), vy: -40, scale0: 2.4, scale1: 0.4, spin: 200 });
      }
      if (cut > 0) {
        const s = dragonAt(head, 0, e, alive);
        const r = s.rot;
        // Heading left, it is drawn mirrored so its antlers stay up.
        const left = Math.cos(r / DEG) < 0;
        const tilt = (left ? r - 180 : r) + 4 * Math.sin(e / 520) * alive;
        const size = HEAD_SIZE * clamp(cut / 50, 0, 1);
        const hx = s.x - bodyX;
        const hy = s.y - bodyY;
        // While it is still made of light, it shines.
        const forming = 1 - smoothstep(wd(3_400), wd(FORMED_MS + 200), q);
        if (forming > 0.01) kit.back('haloGold', hx + 30 * Math.cos(r / DEG), hy + 30 * Math.sin(r / DEG), 0, 2.2, forming);
        kit.front('p05DragonHead', hx, hy, tilt, size, 1, left ? -1 : 1);
        // Its eyes blaze red as the wish is granted.
        const blaze = bell(q, wd(EYES_MS - 40), wd(EYES_MS + 20), wd(EYES_MS + 380), wd(EYES_MS + 650)) + 0.25 * alive * (1 - gone);
        if (blaze > 0.05) {
          const t = tilt / DEG;
          const lx = 37.5 * size * (left ? -1 : 1);
          const ly = -11.4 * size;
          kit.front('p05EyeGlow', hx + lx * Math.cos(t) - ly * Math.sin(t), hy + lx * Math.sin(t) + ly * Math.cos(t), e / 6, 0.6 + 0.9 * Math.min(1, blaze), Math.min(1, blaze));
        }
        if (kit.once('granted', wd(EYES_MS))) kit.shout('キラーン', hx + 95, hy - 30, 8, 'fxRed', 1.7, 900);
      }
    }

    // The seven balls: heaped and pulsing, quicker and quicker; then risen into a ring; then stone, and away one by one.
    const rise = smoothstep(wd(RISE_MS), wd(RISE_MS + 450), q);
    const speed = 1 + 3.5 * smoothstep(wd(250), wd(1_800), q);
    const pulse = 0.5 + 0.5 * Math.sin((e / 300) * speed);
    const lit = smoothstep(0, wd(300), q) * (q < wd(ERUPT_MS) ? 0.45 + 0.55 * pulse * (0.5 + call) : 0.7 + 0.3 * pulse);
    for (let n = 0; n < 7; n++) {
      const i = SCATTER_ORDER[n] ?? 0;
      const kind = BALL_KINDS[i];
      if (!kind) continue;
      const a = (i / 7) * Math.PI * 2 + e / 500;
      let x = lerp(BALL_X[i] ?? 0, HEAP_X + 30 * Math.cos(a), rise);
      let y = lerp(BALL_Y[i] ?? 0, -66 + 10 * Math.sin(a), rise);
      const leave = SCATTER_MS + n * 70;
      const away = clamp((e - leave) / 420, 0, 1);
      if (away >= 1) continue;
      const stone = e >= leave - 50;
      if (away > 0) {
        const dir = (SCATTER_DIR[i] ?? -90) / DEG;
        const far = 520 * away * away;
        x += far * Math.cos(dir);
        y += far * Math.sin(dir);
        if (tick) kit.spawn({ kind: 'p05Streak', life: 300, x: x - bodyX, y: y - bodyY, rot0: (SCATTER_DIR[i] ?? 0) + 90, scale0: 2.2, scale1: 0.5 });
      }
      if (kit.once(FLASH_NAMES[n] ?? "", wd(leave - 50))) kit.spawn({ kind: 'glint', life: 300, x: x - bodyX, y: y - bodyY, scale0: 3, scale1: 0.4, spin: 300 });
      const glow = stone ? 0 : lit * (1 - gone * (1 - rise));
      if (glow > 0.02) kit.front('wishGlow', x - bodyX, y - bodyY, 0, 0.8 + 0.5 * glow, glow);
      kit.front(stone ? 'stoneBall' : kind, x - bodyX, y - bodyY, 0, BALL_SIZE, 1);
    }
    if (kit.once('beat1', wd(700))) kit.shout('ドクン', HEAP_X - 12 - bodyX, -22 - bodyY, 8, 'fxWhite', 1, 600);
    if (kit.once('beat2', wd(1_250))) kit.shout('ドクン ドクン', HEAP_X - 22 - bodyX, -30 - bodyY, 8, 'fxWhite', 1, 600);
    if (kit.once('scatter', wd(SCATTER_MS))) kit.shout('ヒュンッ', HEAP_X - 20 - bodyX, -150 - bodyY, 8, 'fxWhite', 2.2, 900);

    // The eruption: a white frame, the jolt, the heap blown open, the roar.
    kit.flash(bell(q, wd(ERUPT_MS - 20), wd(ERUPT_MS), wd(ERUPT_MS + 40), wd(ERUPT_MS + 80)));
    if (kit.once('erupt', wd(ERUPT_MS))) {
      kit.jolt(16);
      kit.shout('ゴオオオッ!!', -20, -210, -8, 'fxGold', 4, 1_600);
      kit.spawn({ kind: 'shockRing', life: 700, x: HEAP_X - bodyX, y: 20 - bodyY, scale0: 0.5, scale1: 4.5 });
      for (let n = 0; n < 8; n++) {
        const side = n % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'pebble', life: 3_000, x: HEAP_X + side * (6 + 14 * kit.random()) - bodyX, y: 22 - bodyY, vx: side * (60 + 140 * kit.random()), vy: -(160 + 200 * kit.random()), gravity: 600, floor: GROUND - bodyY, bounce: 0.4, scale0: 1.6 + kit.random(), scale1: 1.4, spin: side * 400 });
      }
    }
    if (kit.once('sweat', wd(1_650))) kit.sweat();

    // Its hands: out to the heap as it calls, flung up in fright, clasped for the wish, then round the cookie.
    const hold = wdHold(q);
    const wish = wdWish(q);
    const awe = wdAwe(q);
    if (hold > 0.01) {
      kit.hand(-7, 15);
      kit.hand(7, 15);
    } else if (wish > 0.1) {
      kit.hand(-4, 10);
      kit.hand(4, 10);
    } else {
      const reach = Math.max(call, smoothstep(wd(1_400), wd(1_700), q) * (1 - awe));
      kit.hand(lerp(-24, -28, awe) + 4 * call, lerp(12, -6, awe) - 6 * reach, 0.4 * call, 0.4 * call);
      kit.hand(lerp(24, 28, awe) + 8 * call, lerp(12, -6, awe) - 8 * reach, 0.4 * call, 0.4 * call);
    }

    // The wish: a thought of a cookie.
    if (wish > 0.01) {
      const bob = 1.5 * Math.sin(e / 200);
      kit.front('cloudTail', 32, -24 + bob, 0, 2.2 * wish, 1);
      kit.front('cloud', 74, -50 + bob, 0, 4.4 * wish, 1);
      kit.front('cookie', 74, -52 + bob, 0, 2.2 * wish, 1);
    }
    if (kit.once('please', wd(WISH_MS + 150))) kit.shout('おねがい…', -70, -40, -6, 'fxWhite', 1.6, 1_100);

    // The cookie: out of the sky like a shooting star, bonk, up, and into its hands.
    if (e >= DROP_MS && e < CATCH_MS) {
      let cx = 0;
      let cy: number;
      let spin = 0;
      if (e < BONK_MS) {
        const f = (e - DROP_MS) / (BONK_MS - DROP_MS);
        cy = lerp(-180, -34, f * (0.35 + 0.65 * f));
        kit.front('p05Trail', cx, cy, 90, 1.5, 1);
        if (tick) kit.spawn({ kind: 'glint', life: 380, x: cx + 8 * (kit.random() - 0.5), y: cy - 20, scale0: 1.6, scale1: 0.2, spin: 200 });
      } else {
        const f = (e - BONK_MS) / (CATCH_MS - BONK_MS);
        const arc = arcAt(f, 0, -34, 2, 13, 26);
        cx = arc.x;
        cy = arc.y;
        spin = 360 * f;
      }
      kit.front('cookie', cx, cy, spin, 0.95, 1);
    }
    if (kit.once('bonk', wd(BONK_MS))) {
      kit.jolt(3);
      kit.letter('ポコッ', 14, -50, 8);
      kit.spawn({ kind: 'dizzyStar', life: 600, x: 10, y: -32, vx: 30, vy: -40, scale0: 1.1, scale1: 0.5, spin: 200 });
    }
    if (hold > 0.01) {
      kit.front(q > wd(8_150) ? 'cookieBite' : 'cookie', 0, 11, 0, 0.75, hold);
      if (q > wd(8_000) && q < wd(8_300) && tick && kit.random() < 0.25) {
        kit.spawn({ kind: 'crumb', life: 500, x: -4 + 8 * kit.random(), y: 12, vx: -30 + 60 * kit.random(), vy: -40, gravity: 300, floor: GROUND - bodyY, bounce: 0.3, scale0: 1, scale1: 0.9, spin: 300 });
      }
    }
    if (kit.once('munch', wd(MUNCH_MS - 200))) kit.letter('もぐもぐ', -40, -38, -6);

    const awed = awe * (1 - wish);
    return {
      mouth: wdMunch(q) > 0.2 ? [0.2 + 0.2 * Math.sin(e / 70), 0.3] : awed > 0.3 ? [0.5 * awed, 0] : hold > 0.5 ? [0.15, 0.8] : call > 0.3 ? [0.12, 0] : null,
      head: null,
    };
  },
};


export const SUPERPOWERS_05: Record<string, SuperpowerDef> = { spiralDrillBeam, spinningDiscThrow, silverEyedDodge, blindingLightFlash, wishGrantingDragon };

