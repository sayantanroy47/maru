/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Three moments from a corps of swordsmen who hunt monsters by night: a little
 * sister whose blood burns as pink fire that harms only monsters; a quiet girl
 * who lets a coin decide everything, until a friend flips it for her; and a
 * demon fighter who reads his opponent on a snowflake of light.
 *
 * Every beat is written in milliseconds of `e`, so the quick ones (a kick, a
 * flash, a dash) keep their real speed. The drawings are in ../sprites/superpowers/night-swordsmen.ts.
 */
import { blend, fierce, happy, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, jitter, springAt, tossAt } from '../physics';
import type { Flight, Toss } from '../physics';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

// ── shared helpers ──────────────────────────────────────────────────────────

const DEG = 180 / Math.PI;
const TAU = Math.PI * 2;
const GROUND = 26;

/** 0..1 between two times in milliseconds, unshaped. */
const span = (e: number, from: number, to: number): number => clamp((e - from) / (to - from), 0, 1);
/** Eased with a little overshoot, for things that burst open and settle. */
const popOut = (t: number): number => {
  const u = clamp(t, 0, 1) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};

/**
 * A point worn on the body: an offset from its centre, as the body is turned
 * by `rot` and grown by `g` from its foot. Hands back the same object each
 * call: read it before the next.
 */
const ON = { x: 0, y: 0 };
function worn(x: number, y: number, rot: number, g = 1): typeof ON {
  const a = rot / DEG;
  const gx = x * g;
  const gy = y * g + GROUND * (1 - g);
  ON.x = gx * Math.cos(a) - gy * Math.sin(a);
  ON.y = gx * Math.sin(a) + gy * Math.cos(a);
  return ON;
}

/** Scratch for a point on an arc worked out this frame. */
const ARC = { x: 0, y: 0 };
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** Names for one-shot effects fired in a row, made once. */
const names = (prefix: string, count: number): readonly string[] => Array.from({ length: count }, (_, i) => `${prefix}${i}`);


// ── the pink fire ───────────────────────────────────────────────────────────

const BLAZE_MS = 8_400;
const bq = (ms: number): number => ms / BLAZE_MS;
/** The world: the wooden box behind it, the little friend, the thread monster far to the right. */
const BOX_X = -84;
const BOX_TOP = GROUND - 30;
const PAL_X = -44;
const PAL_S = 0.42;
const PAL_Y = GROUND - 26 * PAL_S;
const MON_X = 128;
const MON_S = 1;
const KNOT_Y = GROUND - 38 * MON_S;
/** Where the foot lands, on the near side of the monster's knot. */
const HIT_X = MON_X - 17;
const HIT_Y = KNOT_Y + 3;
/** The beats. */
const VINE_A = 420;
const VINE_B = 720;
const VINE_C = 1_020;
const EYES_OPEN = 1_380;
const MON_IN = 1_450;
const LASH = 1_750;
const CROUCH = 2_250;
const LEAP = 2_520;
const KICK = 2_760;
const STOP = 90;
const LAND = 3_260;
const RUN = KICK + STOP + 40;
const MON_GONE = 4_200;
const PETALS = 4_450;
const CALM = 4_650;
const HOP_BACK = 4_750;
const SHRINK = 5_350;
const HOP_IN = 5_900;
const IN_BOX = 6_280;
const SHUT = 6_330;
const CRACK = 6_950;
const BLINK = 7_280;
const DROP = 7_620;
const POP = 7_960;
/** The slow pull from the close-up on the eyes back to the wide shot of the monster. */
const PULL_FROM = EYES_OPEN + 120;
const PULL_TO = PULL_FROM + 900;
/** Where it stands in the air at the kick, and where it lands after. */
const KICK_AT = { x: 74, y: -30 };
const LAND_X = 48;
const BACK_X = 0;
const SMALL = 0.34;

/**
 * The monster's threads, from its knot to where each one catches: the ground
 * by the avatar's feet, the air above it, and the little friend. `delay` is
 * how long after the lash it shoots out; the fire runs them in the same order.
 */
interface Strand {
  x: number;
  y: number;
  delay: number;
  wraps?: boolean;
}
const STRANDS: readonly Strand[] = [
  { x: 36, y: GROUND, delay: 0 },
  { x: -12, y: GROUND, delay: 60 },
  { x: PAL_X + 4, y: PAL_Y, delay: 130, wraps: true },
  { x: 10, y: -90, delay: 40 },
  { x: 66, y: -104, delay: 100 },
  { x: 82, y: GROUND, delay: 170 },
  { x: -30, y: -58, delay: 210 },
  { x: 196, y: -84, delay: 80 },
];
const STRAND_LEN = STRANDS.map((s) => Math.hypot(s.x - MON_X, s.y - KNOT_Y));
const STRAND_ANG = STRANDS.map((s) => Math.atan2(s.y - KNOT_Y, s.x - MON_X) * DEG);
/** How fast the fire runs a thread, units per millisecond. */
const FIRE_SPEED = 0.42;
/** The length of burning thread behind the running front. */
const FIRE_TAIL = 46;
/** When the fire reaches the friend. */
const FIRE_AT_PAL = RUN + 130 + (STRAND_LEN[2] ?? 0) / FIRE_SPEED;
/** Tongues of fire wrapped round the knot, as offsets from it. */
const KNOT_FIRE: readonly (readonly [number, number, number])[] = [
  [-14, 10, 1.2],
  [12, 12, 1.3],
  [0, 16, 1.5],
  [-20, -2, 0.9],
  [20, 0, 1],
  [-6, -14, 0.9],
  [8, -12, 1],
];
const STRAND_NAMES = names('strand', STRANDS.length);

/** Where the body stands, in the world, at a moment. */
function blazeX(e: number): number {
  if (e < LEAP) return 0;
  if (e < KICK) return lerp(0, KICK_AT.x, smoothstep(LEAP, KICK - 30, e));
  if (e < KICK + STOP) return KICK_AT.x;
  if (e < LAND) return lerp(KICK_AT.x, LAND_X, smoothstep(KICK + STOP, LAND, e));
  if (e < HOP_BACK) return LAND_X;
  if (e < SHRINK) return lerp(LAND_X, BACK_X, smoothstep(HOP_BACK, HOP_BACK + 520, e));
  if (e < HOP_IN) return BACK_X;
  if (e < POP - 400) return lerp(BACK_X, BOX_X, smoothstep(HOP_IN, IN_BOX, e));
  return 0;
}
/** How high it is off the ground (negative is up). */
function blazeLift(e: number): number {
  if (e >= LEAP && e < KICK) return KICK_AT.y * Math.sin((Math.PI / 2) * span(e, LEAP, KICK));
  if (e >= KICK && e < KICK + STOP) return KICK_AT.y;
  if (e >= KICK + STOP && e < LAND) {
    const t = span(e, KICK + STOP, LAND);
    return lerp(KICK_AT.y, 0, t) - 26 * Math.sin(Math.PI * t);
  }
  if (e >= HOP_BACK && e < HOP_BACK + 520) {
    const t = span(e, HOP_BACK, HOP_BACK + 520) * 2;
    return -12 * Math.sin(Math.PI * (t % 1));
  }
  if (e >= HOP_IN && e < IN_BOX + 60) {
    // Up in a high little arc, and down into the box, out of sight below its rim.
    const t = span(e, HOP_IN, IN_BOX);
    return lerp(0, -4, t) - 64 * Math.sin(Math.PI * t) + 14 * span(e, IN_BOX - 60, IN_BOX + 60);
  }
  return 0;
}
/** How big the body is: itself, then shrunk small for the box, then itself again. */
const blazeSize = (e: number): number =>
  e < POP ? lerp(1, SMALL, smoothstep(SHRINK, SHRINK + 420, e)) : lerp(SMALL, 1, popOut(span(e, POP, POP + 360)));
const inBox = (e: number): boolean => e >= IN_BOX && e < POP;

/** The vine marks: how far they have grown (0..3), creeping up and later back. */
function vineStage(e: number): number {
  if (e < CALM + 100) return e < VINE_A ? 0 : e < VINE_B ? 1 : e < VINE_C ? 2 : 3;
  return e < CALM + 250 ? 2 : e < CALM + 400 ? 1 : 0;
}
const VINES: readonly SpriteKind[] = ['p31VineA', 'p31VineB', 'p31VineC'];

/**
 * The little sister's blood turned to pink fire. Close on it, dressed as she
 * is (a ribbon, a pink collar under a dark coat, a bamboo muzzle), its eyes
 * shut while vine marks creep up its cheek; they snap open pink, the pupils
 * slit. Wide: a monster of black thread far to the right lashes out, its
 * threads pinning the ground and winding round a little friend behind. It
 * crouches, leaps and kicks the monster's knot; an instant's stop on a white
 * frame, and pink fire opens from the foot like a flower, then runs out along
 * every thread, burning them away. The monster burns to nothing; the friend,
 * wrapped in the same fire, is unhurt and beams. The fire falls as petals; the
 * marks fade; it shrinks small and hops into its wooden box, and the lid
 * claps shut. Close on the box: the lid lifts a crack and two pink eyes peek
 * out, blink, and it drops. Then out it pops, itself again.
 */
const crimsonBloodBlaze: SuperpowerDef = {
  title: 'Crimson Blood Blaze',
  costume: { back: 'katana' },
  ms: BLAZE_MS,
  pose(p, { e, k }) {
    const strain = bell(e, 250, 500, EYES_OPEN - 60, EYES_OPEN);
    const awake = bell(e, EYES_OPEN - 20, EYES_OPEN + 30, CALM, CALM + 300);
    const shock = bell(e, EYES_OPEN - 20, EYES_OPEN + 20, EYES_OPEN + 220, EYES_OPEN + 400);
    const crouch = bell(e, CROUCH, CROUCH + 180, LEAP - 40, LEAP + 40);
    const air = bell(e, LEAP, LEAP + 80, LAND - 120, LAND);
    const landed = bell(e, LAND - 30, LAND + 30, LAND + 120, LAND + 320);
    const soft = bell(e, CALM, CALM + 300, SHRINK + 300, HOP_IN);
    const pleased = bell(e, POP + 150, POP + 300, BLAZE_MS - 200, BLAZE_MS);
    // Hit-stop: the body hangs at the kick for an instant.
    const te = e < KICK ? e : e < KICK + STOP ? KICK : e;
    p.x = lerp(p.x, blazeX(te), k);
    p.y += blazeLift(te) * k;
    // Waking: eyes screwed shut, trembling as the marks creep up.
    blend(p, squeeze, strain * k);
    p.x += 0.8 * Math.sin(e / 22) * strain * k;
    p.y += 1.4 * strain * k;
    p.pear += 0.12 * strain * k;
    // The eyes snap open, then hold fierce on the monster.
    blend(p, wide, shock * k);
    blend(p, fierce, Math.max(0, awake - shock) * k);
    p.stretch += 0.08 * shock * k;
    p.gazeX = lerp(p.gazeX, 0.85, Math.max(0, awake - 0.6 * shock) * k);
    // Crouched to spring.
    p.y += 5 * crouch * k;
    p.stretch -= 0.16 * crouch * k;
    // In the air: leaning back, foot leading; tucked tight.
    p.rot -= 22 * air * k;
    p.stretch -= 0.08 * air * k;
    p.stretch -= 0.18 * landed * k;
    p.y += 3 * landed * k;
    // The fire out, its eyes soften; it looks back at the friend.
    blend(p, happy, soft * 0.7 * k);
    p.gazeX = lerp(p.gazeX, -0.6, soft * k);
    // Itself again at the end, pleased.
    blend(p, happy, pleased * k);
    p.blush = lerp(p.blush, 0.6, Math.max(soft, pleased) * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const g = blazeSize(e);
    kit.grow(g);
    kit.fade(inBox(e) ? 0 : 1);
    const dressed = e < POP && !inBox(e);

    // ── the shots: close on the waking; wide for the threat and the fire; medium after; close on the box; medium to finish.
    // Opens on a medium shot that holds the friend and the box, pushes in on the waking face, then pulls
    // slowly all the way back as the monster rises (one deliberate pull, not a lurch).
    if (e < PULL_FROM) {
      const t = smoothstep(0, EYES_OPEN, e);
      kit.camera(lerp(1.05, 1.35, t), lerp(-22, 0, t));
    } else if (e < LEAP - 80) {
      const t = smoothstep(PULL_FROM, PULL_TO, e);
      kit.camera(Math.exp(lerp(Math.log(1.35), Math.log(0.55), t)), lerp(0, 30, t));
    } else if (e < RUN + 60) kit.camera(0.6, 72, 0, 4);
    else if (e < PETALS) kit.camera(0.52, 28);
    else if (e < SHRINK) kit.camera(0.72, -10);
    else if (e < POP - 60) {
      // A slow push in on the box as the lid shuts, ready for the peek.
      const t = smoothstep(SHUT + 40, CRACK + 60, e);
      kit.camera(Math.exp(lerp(Math.log(0.8), Math.log(1.5), t)), lerp(-44, BOX_X + 4, t));
    } else kit.camera(1, -20);

    // The world dims to night as the monster comes; pink light while the fire burns.
    const night = smoothstep(MON_IN - 200, MON_IN + 300, e) * (1 - smoothstep(PETALS, PETALS + 800, e));
    if (night > 0.01) kit.back('veilDark', HIT_X - 40 - body.x, -20 - body.y, 0, 1.6, 0.45 * night);
    const fireOn = smoothstep(KICK, KICK + 200, e) * (1 - smoothstep(MON_GONE, PETALS + 300, e));
    if (fireOn > 0.01) kit.tint('fxPink', 0.16 * fireOn);
    if (e > EYES_OPEN - 30 && e < POP) kit.eyes('fxPink');

    // ── the box: there from the start, its lid propped open, then shut over it.
    const boxOn = smoothstep(0, 300, e) * (1 - smoothstep(POP - 40, POP + 40, e));
    const bx = BOX_X - body.x;
    const by = GROUND - body.y;
    if (boxOn > 0.01) {
      kit.front('p31Box', bx, by, 0, boxOn);
      // The lid: propped up on its back edge, clapped shut, lifted a crack, dropped.
      let lid = -72;
      let lift = 0;
      if (e >= SHUT) lid = -72 * (1 - smoothstep(SHUT, SHUT + 110, e)) + 9 * Math.max(0, springAt((e - SHUT - 110) / 1_000, 5, 9)) * (e > SHUT + 110 ? 1 : 0);
      if (e >= CRACK) lift = 4.6 * smoothstep(CRACK, CRACK + 260, e) * (1 - smoothstep(DROP, DROP + 70, e));
      const tilt = -5 * lift / 4.6;
      if (lift > 0.2) {
        kit.front('p31BoxGap', bx, BOX_TOP - body.y, 0, 1, boxOn, 1);
        // Two pink eyes in the dark, looking left, right, and blinking.
        const eyesOn = smoothstep(CRACK + 150, CRACK + 300, e) * (1 - smoothstep(DROP - 60, DROP, e));
        const blinking = e > BLINK && e < BLINK + 90;
        const look = 2.4 * Math.sin(TAU * span(e, CRACK + 300, BLINK - 50));
        if (eyesOn > 0.01 && !blinking) kit.front('p31Peek', bx + look, BOX_TOP - 2.6 - body.y, 0, 0.75, eyesOn);
      }
      // The lid turns on its left (hinge) end.
      const hingeX = bx - 18;
      const a = (lid + tilt) / DEG;
      kit.front('p31Lid', hingeX + 20 * Math.cos(a), BOX_TOP - lift - body.y + 20 * Math.sin(a), lid + tilt, boxOn);
    }
    if (kit.once('shut', bq(SHUT + 100))) {
      kit.jolt(2.5);
      kit.letter('パタン', bx + 16, BOX_TOP - 30 - body.y, 8);
      kit.spawn({ kind: 'dust', life: 600, x: bx - 20, y: by - 2, vx: -24, vy: -6, scale0: 1.2, scale1: 2.4 });
      kit.spawn({ kind: 'dust', life: 600, x: bx + 20, y: by - 2, vx: 24, vy: -6, scale0: 1.2, scale1: 2.4 });
    }
    if (kit.once('peek', bq(CRACK + 200))) kit.letter('ちら…', bx + 22, BOX_TOP - 20 - body.y, 6);
    if (kit.once('drop', bq(DROP + 60))) kit.letter('ことっ', bx - 26, BOX_TOP - 14 - body.y, -6);

    // ── the little friend behind it: watching, wrapped in thread, wrapped in fire, beaming.
    const palOn = smoothstep(0, 300, e) * (1 - smoothstep(POP - 40, POP + 40, e));
    const wrapped = smoothstep(LASH + 130, LASH + 330, e) * (1 - smoothstep(FIRE_AT_PAL + 80, FIRE_AT_PAL + 450, e));
    const saved = e > FIRE_AT_PAL + 250;
    if (palOn > 0.01) {
      const scared = wrapped > 0.2 && !saved;
      const shiver = scared ? 0.7 * Math.sin(e / 18) : 0;
      const bounce = saved ? -3 * Math.abs(Math.sin((e - FIRE_AT_PAL) / 120)) * (1 - smoothstep(PETALS + 600, PETALS + 1_200, e)) : 0;
      const face: SpriteKind = saved ? 'p31PalHappy' : scared || (e > MON_IN && e < LASH) ? 'p31PalUp' : 'p31Pal';
      kit.front(face, PAL_X - body.x + shiver, PAL_Y + bounce - body.y, 0, PAL_S, palOn);
      if (wrapped > 0.01) kit.front('p31Wrap', PAL_X - body.x + shiver, PAL_Y + bounce - body.y, 0, PAL_S * 1.05, wrapped);
      if (kit.once('palSweat', bq(LASH + 400))) kit.spawn({ kind: 'drop', life: 700, x: PAL_X - body.x + 10, y: PAL_Y - 12 - body.y, vy: 18, gravity: 60, scale0: 0.9, scale1: 0.7 });
      // Pink fire all round it, harmless: it only burns monsters.
      const palFire = smoothstep(FIRE_AT_PAL - 40, FIRE_AT_PAL + 200, e) * (1 - smoothstep(PETALS - 250, PETALS + 150, e));
      if (palFire > 0.01) {
        for (let i = 0; i < 4; i++) {
          const fx = PAL_X - body.x - 13 + 9 * i;
          const flick = Math.floor(e / 90 + i) % 2 === 0;
          kit.front(flick ? 'p31FlameA' : 'p31FlameB', fx, GROUND - body.y, 4 * Math.sin(e / 140 + i), (0.42 + 0.16 * (i % 2)) * palFire, 0.85 * palFire);
        }
      }
      if (kit.once('palSafe', bq(FIRE_AT_PAL + 320))) kit.letter('ほっ', PAL_X - body.x - 6, PAL_Y - 26 - body.y, -8);
    }

    // ── the thread monster: it rises out of the dark, lashes, burns, is gone.
    const monIn = smoothstep(MON_IN - 150, MON_IN + 250, e);
    const burnt = smoothstep(RUN + 500, MON_GONE, e);
    const monOn = monIn * (1 - burnt);
    const kickT = e >= KICK && e < KICK + STOP + 160;
    if (monOn > 0.01) {
      const writhe = Math.floor(e / 160) % 2 === 0;
      const recoil = kickT ? 4 * Math.sin(e / 9) : 0;
      kit.front(writhe ? 'p31WeaverA' : 'p31WeaverB', MON_X - body.x + recoil + 6 * burnt, GROUND - body.y + 10 * burnt, 0, MON_S * (1 - 0.35 * burnt), monOn);
    }
    if (kit.once('monster', bq(MON_IN))) kit.letter('ゾワッ', MON_X - body.x - 10, KNOT_Y - 52 - body.y, 8);

    // Its threads: shot out from the knot; burnt from the knot outward by the running fire.
    for (let i = 0; i < STRANDS.length; i++) {
      const s = STRANDS[i] as Strand;
      const len = STRAND_LEN[i] ?? 0;
      const ang = STRAND_ANG[i] ?? 0;
      const out = smoothstep(LASH + s.delay, LASH + s.delay + 140, e);
      if (out <= 0) continue;
      const a = ang / DEG;
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      const ax = MON_X - body.x;
      const ay = KNOT_Y - body.y;
      // The running front, how far along it is.
      const front = e < RUN ? 0 : (e - RUN - s.delay * 0.6) * FIRE_SPEED;
      const dark0 = clamp(front, 0, len);
      // The dark thread still ahead of the fire, quivering taut.
      const quiver = e < RUN ? 1.2 * jitter(e, i) : 0;
      if (dark0 < len * out) {
        kit.front('p31Thread', ax + ux * dark0, ay + uy * dark0 + quiver, ang, 1, monIn, Math.max(0.02, (len * out - dark0) / 50));
      }
      if (front > 0 && front < len + FIRE_TAIL) {
        const t0 = clamp(front - FIRE_TAIL, 0, len);
        const t1 = clamp(front, 0, len);
        if (t1 - t0 > 0.5) kit.front('p31ThreadFire', ax + ux * t0, ay + uy * t0, ang, 1, 0.95, (t1 - t0) / 50);
        if (front < len) {
          // The licking head of the fire.
          const flick = Math.floor(e / 70 + i) % 2 === 0;
          kit.front(flick ? 'p31FlameA' : 'p31FlameB', ax + ux * t1, ay + uy * t1 + 4, 0, 0.55, 0.95);
          if (kit.every(55, STRAND_NAMES[i])) {
            kit.spawn({ kind: 'p31Ash', life: 900, x: ax + ux * t1, y: ay + uy * t1, vx: -10 + 20 * kit.random(), vy: -30 - 20 * kit.random(), gravity: 40, spin: 300 * kit.flip(), scale0: 1.2, scale1: 0.6 });
            kit.spawn({ kind: 'p31Ember', life: 600, x: ax + ux * t1, y: ay + uy * t1, vx: -30 + 60 * kit.random(), vy: -40 - 30 * kit.random(), drag: 2, scale0: 1.1, scale1: 0.3 });
          }
        }
      }
    }
    if (kit.once('lash', bq(LASH))) kit.shout('シュルルッ', MON_X - body.x - 60, KNOT_Y - 70 - body.y, -6, 'fxPurple', 1.5, 900);

    // Fire round the knot, catching from the foot and swallowing the monster whole.
    const knotFire = smoothstep(KICK + STOP, RUN + 400, e) * (1 - smoothstep(MON_GONE - 100, PETALS + 100, e));
    if (knotFire > 0.01) {
      for (let i = 0; i < KNOT_FIRE.length; i++) {
        const [ox, oy, s] = KNOT_FIRE[i] as readonly [number, number, number];
        const grow = smoothstep(KICK + STOP + i * 50, KICK + STOP + 300 + i * 60, e);
        const flick = Math.floor(e / 80 + i) % 2 === 0;
        kit.front(flick ? 'p31FlameA' : 'p31FlameB', MON_X - body.x + ox, KNOT_Y - body.y + oy + 14, 5 * Math.sin(e / 130 + i), s * grow * knotFire, 0.95 * knotFire);
      }
      if (kit.every(70, 'knotEmbers')) {
        kit.spawn({ kind: 'p31Ember', life: 900, x: MON_X - body.x - 20 + 40 * kit.random(), y: KNOT_Y - body.y - 10, vx: -20 + 40 * kit.random(), vy: -60 - 40 * kit.random(), drag: 1.4, scale0: 1.3, scale1: 0.3 });
        kit.spawn({ kind: 'p31Ash', life: 1_200, x: MON_X - body.x - 30 + 60 * kit.random(), y: KNOT_Y - body.y, vx: -15 + 30 * kit.random(), vy: -50, gravity: 30, spin: 200 * kit.flip(), scale0: 1.4, scale1: 0.6 });
      }
    }
    if (kit.once('roar', bq(RUN + 250))) kit.shout('ゴオオッ', MON_X - body.x - 30, KNOT_Y - 64 - body.y, 6, 'fxPink', 1.7, 1_200);

    // ── the kick: a leg out from under the body to the knot, held through the stop, drawn back.
    const kickOut = bell(e, LEAP + 80, KICK - 60, KICK + STOP + 60, KICK + STOP + 260);
    if (kickOut > 0.01) {
      const reach = smoothstep(LEAP + 80, KICK, e) * (1 - smoothstep(KICK + STOP, KICK + STOP + 220, e));
      const hip = worn(10, 16, body.rot);
      const hipX = hip.x;
      const hipY = hip.y;
      const fx = lerp(hipX + 8, HIT_X - body.x, reach * reach);
      const fy = lerp(hipY + 4, HIT_Y - body.y, reach * reach);
      const ang = Math.atan2(fy - hipY, fx - hipX) * DEG;
      const leg = Math.hypot(fx - hipX, fy - hipY);
      kit.front('p31ThreadFire', hipX, hipY, ang, 1.2, kickOut * (e < KICK ? 0.5 : 0.8), Math.max(0.1, leg / 50));
      kit.front('p31Leg', fx, fy, ang, 0.95, kickOut, Math.max(0.1, leg / 50));
      kit.front('p31Foot', fx, fy, ang, 1.3, kickOut);
      // Blood on the foot already catching: a tongue of pink flame licking back off it.
      kit.front(Math.floor(e / 60) % 2 === 0 ? 'p31FlameA' : 'p31FlameB', fx, fy, ang - 90, 0.75, kickOut);
    }
    kit.flash(bell(e, KICK - 10, KICK, KICK + 40, KICK + 70));
    const white = bell(e, KICK - 10, KICK, KICK + 40, KICK + 80);
    if (white > 0.01) kit.front('p31WhiteOut', HIT_X - body.x, HIT_Y - body.y, 0, 0.8, white);
    if (kit.once('kick', bq(KICK))) {
      kit.jolt(7);
      kit.shout('ボウッ!!', HIT_X - body.x - 70, HIT_Y - 64 - body.y, -8, 'fxPink', 2.3, 1_100);
      kit.spawn({ kind: 'shockRing', life: 420, x: HIT_X - body.x, y: HIT_Y - body.y, scale0: 0.4, scale1: 2 });
    }

    // The flower of fire, opening from the point of contact and holding, turning slowly.
    const bloomOn = smoothstep(KICK - 10, KICK + 20, e) * (1 - smoothstep(RUN + 700, MON_GONE, e));
    if (bloomOn > 0.01) {
      const b: SpriteKind = e < KICK + STOP ? 'p31Bloom1' : e < KICK + STOP + 120 ? 'p31Bloom2' : 'p31Bloom3';
      const swell = 1 + 0.05 * Math.sin(e / 90) + 0.25 * (1 - smoothstep(KICK + STOP + 120, KICK + STOP + 500, e));
      kit.front(b, HIT_X - body.x, HIT_Y - body.y, (e - KICK) * 0.02, swell, bloomOn);
      if (kit.once('bloomPetals', bq(KICK + STOP + 60))) {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU;
          kit.spawn({ kind: 'p31Ember', life: 700, x: HIT_X - body.x, y: HIT_Y - body.y, vx: 160 * Math.cos(a), vy: 160 * Math.sin(a), drag: 3.5, scale0: 1.5, scale1: 0.4 });
        }
      }
    }

    // The fire dies into petals, which drift down and lie on the ground.
    if (kit.once('petals', bq(PETALS))) {
      for (let i = 0; i < 16; i++) {
        const atPal = i < 5;
        const x0 = atPal ? PAL_X - 12 + 6 * i : MON_X - 40 + 80 * kit.random();
        kit.spawn({
          kind: 'p31Petal',
          life: 3_200,
          x: x0 - body.x,
          y: (atPal ? GROUND - 20 : KNOT_Y - 10 + 30 * kit.random()) - body.y,
          vx: -40 + 80 * kit.random(),
          vy: -50 - 40 * kit.random(),
          gravity: 110,
          floor: GROUND - body.y,
          bounce: 0.1,
          spin: 180 * kit.flip(),
          rot0: 360 * kit.random(),
          scale0: 1.4,
          scale1: 1.2,
        });
      }
      kit.letter('ふわ…', MON_X - body.x - 40, KNOT_Y - 40 - body.y, -6);
    }

    // ── its look: ribbon, collar, muzzle, vines and slit pupils, all worn on the face.
    if (dressed) {
      const rot = body.rot;
      const [left, right] = body.eyes;
      const mx = (left.x + right.x) / 2;
      const my = (left.y + right.y) / 2;
      kit.front('p31Collar', worn(0, 0, rot, g).x, ON.y, rot, g);
      const stage = vineStage(e);
      if (stage > 0) {
        const vk = VINES[stage - 1] as SpriteKind;
        kit.front(vk, worn(0, 0, rot, g).x, ON.y, rot, g, 0.95);
      }
      kit.front('p31Muzzle', worn(mx, my + 13.6, rot, g).x, ON.y, rot, g);
      kit.front('p31Ribbon', worn(mx - 15, my - 19, rot, g).x, ON.y, rot - 22, g * 1.1);
      // The pupils slit while the monster's blood art is answered.
      const slit = e > EYES_OPEN && e < CALM;
      if (slit) {
        kit.front('p31Slit', worn(left.x, left.y, rot, g).x, ON.y, rot, g);
        kit.front('p31Slit', worn(right.x, right.y, rot, g).x, ON.y, rot, g);
      }
      // A pink haze breathing round it as the marks creep up.
      const haze = bell(e, 300, 700, EYES_OPEN + 200, EYES_OPEN + 700);
      if (haze > 0.01) kit.back('p31Bloom3', 0, 0, e * 0.01, 1.2, 0.25 * haze);
    }
    if (kit.once('vine', bq(VINE_B))) kit.letter('ズズ…', -46, -36, -8);
    if (kit.once('open', bq(EYES_OPEN))) {
      kit.shout('カッ', 30, -46, 8, 'fxPink', 1.6, 700);
      kit.jolt(2);
    }
    if (kit.once('land', bq(LAND))) {
      kit.jolt(2.5);
      kit.spawn({ kind: 'dust', life: 600, x: -12, y: 24, vx: -30, vy: -6, scale0: 1.4, scale1: 2.6 });
      kit.spawn({ kind: 'dust', life: 600, x: 12, y: 24, vx: 30, vy: -6, scale0: 1.4, scale1: 2.6 });
    }
    if (kit.once('shrink', bq(SHRINK + 80))) kit.letter('しゅるる', 14, -30, 8);
    if (kit.once('hopIn', bq(HOP_IN + 40))) kit.letter('ぴょん', -8, -40, -6);

    // Out it pops at the end, itself again, in a puff of petals.
    if (kit.once('pop', bq(POP))) {
      kit.shout('ぽんっ', -30, -48, -8, 'fxPink', 1.4, 700);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        kit.spawn({ kind: 'puff', life: 420, x: bx + 16 * Math.cos(a), y: by - 18 + 14 * Math.sin(a), vx: 60 * Math.cos(a), vy: 50 * Math.sin(a), scale0: 1.4, scale1: 2.2 });
        kit.spawn({ kind: 'p31Petal', life: 1_400, x: 32 * Math.cos(a), y: 32 * Math.sin(a), vx: 90 * Math.cos(a), vy: 70 * Math.sin(a) - 20, drag: 2.4, spin: 200, scale0: 1.3, scale1: 0.6 });
      }
    }

    return { mouth: dressed ? [0, 0] : null, head: null };
  },
};

// ── the coin ────────────────────────────────────────────────────────────────

const COIN_MS = 8_400;
const cq = (ms: number): number => ms / COIN_MS;
/** The little friend: where it stands, how big it is. */
const FRIEND_X = 54;
const FRIEND_NEAR = 40;
const FRIEND_S = 0.55;
const FRIEND_Y = GROUND - 26 * FRIEND_S;
const WALK_IN = 150;
const ASK = 800;
const READY = 1_450;
const FLICK = 1_850;
const SLAP = 2_760;
const PEEK = 3_050;
const BORROW = 3_750;
const WISH = 4_000;
const WIND = 4_750;
const THROW = 4_950;
const FALL_END = 6_250;
const OPEN = 6_480;
const GRAB = 6_850;
const BLUSH = 7_150;
const SMILE = 7_350;
/** The wide sky shot holds until here, then pushes back in on the pair. */
const SKY_HOLD = 6_000;
/** The first flip: from its hand up a little way and back down onto the back of the other. */
const FLIP1 = { x0: 30, y0: -4, x1: 31, y1: 3.4, h: 80 };
/** The friend's flip: from the friend's hand very high against the sky and back into its hands. */
const FLIP2 = { x0: FRIEND_NEAR + 6, y0: FRIEND_Y - 8, x1: FRIEND_NEAR + 2, y1: FRIEND_Y - 4, h: 200 };
/** Where the blossoms open round it at the end, when each opens, and which colour. */
const BLOOMS: readonly (readonly [number, number, number, boolean])[] = [
  [-36, -18, 0, true],
  [36, -28, 120, false],
  [-26, -40, 220, false],
  [8, -50, 330, true],
  [44, -4, 420, true],
  [-44, 4, 520, false],
  [28, -46, 600, true],
  [-12, -56, 700, false],
];

/** Draw the spinning coin: a face squeezed by how far it has turned, or its edge when side-on. */
function drawCoin(kit: SuperKit, x: number, y: number, turn: number, scale: number): void {
  const c = Math.cos(turn);
  if (Math.abs(c) < 0.2) kit.front('p31CoinRim', x, y, 0, scale);
  else kit.front(c > 0 ? 'p31CoinFront' : 'p31CoinBack', x, y, 90, scale, 1, Math.abs(c));
}

/**
 * The quiet girl's coin. It stands smiling and silent, a butterfly in its
 * hair, a gold coin in its hand; a little friend in a checked coat trots up
 * and asks it something. It answers nothing: it flicks the coin up with its
 * thumb, catches it and slaps it onto the back of its hand, and peeks: the
 * plain side. Still it smiles and says nothing. The friend borrows the coin
 * (if it comes up flower, it should follow its heart) and flips it very high:
 * the picture pulls back and the coin spins on and on against the open sky,
 * catching the light, and falls into the friend's clapped hands. Close: the
 * hands open, flower up, with a ting. The friend runs to it and squeezes its
 * hands; its eyes go wide, it blushes, and for the first time it smiles a
 * real smile, as blossoms open all round it.
 */
const coinFlipDecision: SuperpowerDef = {
  title: 'Coin Flip Decision',
  costume: { body: 'kimono' },
  ms: COIN_MS,
  pose(p, { e, k }) {
    const calm = bell(e, 0, 250, GRAB, GRAB + 150);
    const flight1 = bell(e, FLICK - 60, FLICK + 40, SLAP - 80, SLAP);
    const down = bell(e, SLAP - 60, SLAP + 40, PEEK + 520, PEEK + 700);
    const toFriend = bell(e, ASK, ASK + 200, READY - 150, READY) + bell(e, BORROW - 100, BORROW + 100, WIND, WIND + 150);
    const skyward = bell(e, THROW, THROW + 150, FALL_END - 150, FALL_END + 60);
    const surprised = bell(e, GRAB - 40, GRAB + 60, BLUSH + 60, SMILE);
    const smile = smoothstep(SMILE - 80, SMILE + 220, e);
    // Its quiet smile: eyes soft under a slight lid, head tilted a little at the question.
    p.lid = lerp(p.lid, 0.18, calm * k);
    p.rot += 5 * bell(e, ASK + 150, ASK + 400, READY - 200, READY) * k;
    p.gazeX = lerp(p.gazeX, 0.7, toFriend * k);
    // Watching the coin up and down, then looking down at the back of its hand.
    p.gazeY = lerp(p.gazeY, -0.7 * Math.sin(Math.PI * span(e, FLICK, SLAP)), flight1 * k);
    p.gazeX = lerp(p.gazeX, 0.3, flight1 * k);
    p.gazeY = lerp(p.gazeY, 0.75, down * k);
    p.gazeX = lerp(p.gazeX, 0.35, down * k);
    p.y += 1.4 * down * k;
    // The coin flipped very high: it watches it all the way, leaning back to see.
    p.gazeY = lerp(p.gazeY, -1, skyward * k);
    p.gazeX = lerp(p.gazeX, 0.35, skyward * k);
    p.rot -= 4 * skyward * k;
    p.stretch += 0.04 * skyward * k;
    // Hands squeezed: eyes wide, startled.
    blend(p, wide, surprised * k);
    p.gazeX = lerp(p.gazeX, 0.6, surprised * k);
    p.stretch += 0.06 * bell(e, GRAB - 40, GRAB + 40, GRAB + 160, GRAB + 320) * k;
    // Then the real smile: eyes shut in arcs, blushing hard, a little sway.
    blend(p, happy, smile * k);
    p.blush = lerp(p.blush, 1, smoothstep(BLUSH - 100, BLUSH + 300, e) * k);
    p.rot += 3 * Math.sin(e / 260) * smile * k;
    p.y -= 1.5 * Math.abs(Math.sin(e / 260)) * smile * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const rot = body.rot;

    // ── the shots: medium on the two; close on the flick and the peek; wide for the high flip; close on the open hands; medium for the smile.
    // The high flip is one slow pull-back as the coin rises, held wide while it spins, and one slow push
    // back to the same two-shot as it falls; that two-shot then holds to the end, the pair centred.
    if (e < READY) kit.camera(1.05, 22);
    else if (e < PEEK + 600) kit.camera(1.4, 14);
    else if (e < WIND) kit.camera(1.05, 22);
    else if (e < SKY_HOLD) {
      const t = smoothstep(WIND, WIND + 900, e);
      kit.camera(Math.exp(lerp(Math.log(1.05), Math.log(0.5), t)), lerp(22, 28, t));
    } else {
      const t = smoothstep(SKY_HOLD, SKY_HOLD + 850, e);
      kit.camera(Math.exp(lerp(Math.log(0.5), Math.log(1.0), t)), lerp(28, 24, t));
    }

    // The butterfly in its hair.
    const [, right] = body.eyes;
    kit.front('p31Butterfly', worn(right.x + 6, right.y - 19, rot).x, ON.y, rot + 18 + 4 * Math.sin(e / 300), 0.95);

    // ── the friend: trots in, asks, waits, borrows, throws, catches, runs to it and holds its hands.
    let fx = FRIEND_X;
    if (e < ASK) fx = lerp(FRIEND_X + 50, FRIEND_X, smoothstep(WALK_IN, ASK - 100, e));
    else if (e >= BORROW - 150 && e < GRAB - 200) fx = lerp(FRIEND_X, FRIEND_NEAR, smoothstep(BORROW - 150, BORROW + 100, e));
    else if (e >= GRAB - 200) fx = lerp(FRIEND_NEAR, 52, smoothstep(GRAB - 200, GRAB, e));
    const trot = e < ASK - 60 ? -2.5 * Math.abs(Math.sin(e / 70)) : 0;
    const crouch = bell(e, WIND, WIND + 150, THROW - 30, THROW + 30);
    const hop = -10 * bell(e, THROW - 20, THROW + 60, THROW + 160, THROW + 300) - 6 * bell(e, GRAB - 200, GRAB - 120, GRAB - 60, GRAB);
    const glad = e > OPEN + 100;
    const up = e > THROW && e < FALL_END;
    const face: SpriteKind = glad ? 'p31PalHappy' : up ? 'p31PalUp' : 'p31Pal';
    const fOn = smoothstep(WALK_IN - 100, WALK_IN + 100, e) * (1 - smoothstep(COIN_MS - 350, COIN_MS - 120, e));
    const fy = FRIEND_Y + trot + hop + 3 * crouch;
    kit.front(face, fx - body.x, fy - body.y, 0, FRIEND_S, fOn, 1 - 0.06 * crouch);
    if (kit.once('trot', cq(WALK_IN + 80))) kit.letter('てくてく', FRIEND_X + 40 - body.x, FRIEND_Y - 30 - body.y, 6);

    // Its question, and later its wish.
    const ask = bell(e, ASK, ASK + 120, READY - 100, READY + 50);
    if (ask > 0.01) kit.front('p31Ask', fx - body.x + 14, fy - 24 - body.y, 0, popOut(span(e, ASK, ASK + 220)) * 1.15, ask);
    const wish = bell(e, WISH, WISH + 120, WIND - 80, WIND + 40);
    if (wish > 0.01) kit.front('p31Wish', fx - body.x + 6, fy - 26 - body.y, 0, popOut(span(e, WISH, WISH + 220)) * 1.2, wish);
    if (kit.once('silent', cq(PEEK + 450))) {
      kit.letter('……', 4, -40, 0);
      kit.spawn({ kind: 'drop', life: 700, x: FRIEND_X + 12 - body.x, y: FRIEND_Y - 14 - body.y, vy: 16, gravity: 50, scale0: 0.8, scale1: 0.6 });
    }

    // ── its hands and the coin.
    if (e < FLICK) {
      // Holding the coin in its right hand, lifting it to flick: thumb under, coin on the curled finger.
      const lift = smoothstep(READY, READY + 300, e);
      const hx = lerp(24, 29, lift);
      const hy = lerp(12, 2, lift);
      kit.hand(hx, hy);
      drawCoin(kit, hx + 1, hy - 5, lerp(0, 1.1, lift), 1);
      if (lift > 0.5 && kit.once('glint0', cq(READY + 250))) kit.spawn({ kind: 'p31Twinkle', life: 320, x: hx + 3, y: hy - 7, scale0: 0.4, scale1: 0.8, spin: 90 });
    } else if (e < SLAP) {
      // Flicked up: the thumb snaps, the coin turns over and over, catches the light at the top, falls.
      const t = span(e, FLICK, SLAP);
      arcAt(t, FLIP1.x0, FLIP1.y0, FLIP1.x1, FLIP1.y1, FLIP1.h, ARC);
      kit.hand(29, 2 - 3 * bell(e, FLICK, FLICK + 30, FLICK + 60, FLICK + 160));
      kit.hand(31, 10);
      drawCoin(kit, ARC.x, ARC.y, (e - FLICK) * 0.034, 1);
    } else if (e < BORROW) {
      // Slapped onto the back of its left hand, the right over it; then the right lifts to peek.
      const lifted = smoothstep(PEEK, PEEK + 220, e);
      kit.hand(31, 8);
      if (lifted > 0.2) kit.front('p31CoinBack', 31, 3.4, 0, 1);
      kit.hand(lerp(31, 42, lifted), lerp(2, -6, lifted) - 2 * bell(e, SLAP - 30, SLAP, SLAP + 20, SLAP + 80));
    } else if (e < THROW) {
      // Handed over: the coin goes from its hand to the friend's; its hands fall to rest.
      const give = smoothstep(BORROW, BORROW + 300, e);
      kit.hand(lerp(31, 22, give), lerp(8, 12, give));
      const cx = lerp(31, fx - 9 * FRIEND_S - body.x, give);
      const cy = lerp(3.4, FRIEND_Y + 6 - body.y + 3 * crouch, give);
      drawCoin(kit, cx, cy - 4 * Math.sin(Math.PI * give), lerp(Math.PI, TAU, give), 1);
      kit.front('p31PalHand', fx - 12 * FRIEND_S - body.x, fy + 9 - body.y + 2 * crouch, 0, 0.9 * smoothstep(BORROW + 100, BORROW + 250, e));
    } else if (e < OPEN + 400) {
      kit.hand(20, 12);
      if (e < FALL_END) {
        // The friend's flip: very high, turning slowly against the sky, glinting each time a face catches the sun.
        const t = span(e, THROW, FALL_END);
        arcAt(t, FLIP2.x0, FLIP2.y0, FLIP2.x1, FLIP2.y1, FLIP2.h, ARC);
        const turn = (e - THROW) * 0.016;
        // It grows from hand size as it climbs into the wide shot, and shrinks back as it drops into the hands.
        drawCoin(kit, ARC.x - body.x, ARC.y - body.y, turn, lerp(1, 2.3, smoothstep(0, 0.25, t) * (1 - smoothstep(0.78, 1, t))));
        if (kit.every(260, 'coinGlint')) kit.spawn({ kind: 'p31Twinkle', life: 280, x: ARC.x - body.x + 3, y: ARC.y - body.y - 3, scale0: 1.2, scale1: 2.2, spin: 120 });
        kit.front('p31PalHand', fx - 10 * FRIEND_S - body.x, fy + 9 - body.y - 14 * bell(e, THROW - 40, THROW, THROW + 80, THROW + 260), 0, 0.9);
        kit.front('p31PalHand', fx + 10 * FRIEND_S - body.x, fy + 9 - body.y, 0, 0.9);
      } else {
        // Caught between the friend's two hands; they open: flower up.
        const open = smoothstep(OPEN, OPEN + 160, e);
        const hx = fx - body.x;
        const hy = fy + 6 - body.y;
        kit.front('p31PalHand', hx - 3 - 8 * open, hy + 2 - 4 * (1 - open), 0, 1);
        kit.front('p31PalHand', hx + 3 + 8 * open, hy + 2, 0, 1);
        if (open > 0.3) kit.front('p31CoinFront', hx, hy + 3, 0, 1.05);
      }
    } else {
      // The friend runs to it and squeezes both its hands, the coin between them.
      const grab = smoothstep(GRAB - 120, GRAB, e);
      const sq = 1.5 * bell(e, GRAB, GRAB + 60, GRAB + 160, GRAB + 300);
      kit.hand(lerp(20, 31, grab), lerp(12, 9, grab) + sq);
      kit.hand(lerp(20, 34, grab), lerp(12, 14, grab) + sq);
      if (grab > 0.5) {
        kit.front('p31PalHand', 37 - body.x, 8 - body.y + sq, 0, 1);
        kit.front('p31PalHand', 39 - body.x, 14 - body.y + sq, 0, 1);
      }
    }
    if (kit.once('flick', cq(FLICK))) kit.letter('ピンッ', 30, -30, 8);
    if (kit.once('top1', cq((FLICK + SLAP) / 2))) kit.spawn({ kind: 'p31Twinkle', life: 300, x: FLIP1.x0 - 2, y: FLIP1.y0 - FLIP1.h, scale0: 0.7, scale1: 1.3, spin: 90 });
    if (kit.once('slap', cq(SLAP))) {
      kit.letter('パシッ', -24, -20, -8);
      kit.jolt(1.5);
    }
    if (kit.once('throw', cq(THROW))) kit.letter('それっ', FRIEND_NEAR - 34 - body.x, FRIEND_Y - 40 - body.y, -8);
    if (kit.once('catch2', cq(FALL_END))) {
      kit.letter('パシッ', FRIEND_NEAR + 14 - body.x, FRIEND_Y - 24 - body.y, 8);
      kit.jolt(1.5);
    }
    if (kit.once('ting', cq(OPEN + 80))) {
      kit.shout('キン', FRIEND_NEAR - 8 - body.x, FRIEND_Y - 30 - body.y, -6, 'fxGold', 1.2, 700);
      kit.spawn({ kind: 'p31Twinkle', life: 420, x: fx - body.x + 8, y: fy - 6 - body.y, scale0: 0.5, scale1: 1.1, spin: 120 });
    }
    if (kit.once('grab', cq(GRAB + 40))) kit.letter('ぎゅっ', 30, -26, 8);

    // The open sky behind the high flip, soft at every edge.
    const sky = bell(e, THROW - 100, THROW + 300, FALL_END - 300, FALL_END + 100);
    if (sky > 0.01) {
      kit.back('p31Sky', FLIP2.x0 - body.x, -150 - body.y, 0, 1.3, 0.18 * sky);
      // The sun, high up, for the coin to pass across and flash.
      kit.back('p31Sun', FLIP2.x0 + 26 - body.x, FLIP2.y0 - FLIP2.h + 10 - body.y, e * 0.006, (1.1 + 0.03 * Math.sin(e / 150)) * Math.sqrt(sky), Math.min(1, 3 * sky));
    }

    // ── the real smile: blossoms open round it one by one and hold; petals drift.
    if (e > SMILE - 100) {
      for (let i = 0; i < BLOOMS.length; i++) {
        const [bx, by, delay, pink] = BLOOMS[i] as readonly [number, number, number, boolean];
        const open = popOut(span(e, SMILE + delay, SMILE + delay + 320));
        if (open <= 0.01) continue;
        const sway = 4 * Math.sin(e / 400 + i);
        kit.front(pink ? 'p31Flower' : 'p31FlowerPale', bx, by + 2 * Math.sin(e / 500 + i), sway + 30 * (1 - open), open * (0.95 + 0.25 * (i % 3) / 2));
      }
      if (kit.every(160, 'smilePetals')) {
        kit.spawn({ kind: 'p31Petal', life: 1_600, x: -50 + 100 * kit.random(), y: -60, vx: 10 + 20 * kit.random(), vy: 24, wobble: 10, wobbleRate: 3, spin: 120 * kit.flip(), scale0: 1, scale1: 0.8 });
      }
    }
    if (kit.once('bloom', cq(SMILE + 100))) kit.letter('ぽっ', -40, -30, -10);

    const quiet: [number, number] = [0, 0.35];
    const beam: [number, number] = [0.25, 0.9];
    return { mouth: e > SMILE ? beam : e > GRAB - 40 && e < BLUSH ? [0.3, 0] : quiet, head: null };
  },
};

// ── the snowflake compass ──────────────────────────────────────────────────

const SNOW_MS = 8_200;
const sq = (ms: number): number => ms / SNOW_MS;
/** How flat the ground is seen (as in the drawing), and how big the compass is laid. */
const FLAT = 0.27;
const PAT_S = 1.4;
/** The compass's middle, set back so its near rim (and its marks) rest on the ground line. */
const PAT_Y = GROUND - 1.13 * 100 * FLAT * PAT_S;
/** The training dummy, far to the right, and its size. */
const DUMMY_X = 150;
const DUMMY_S = 1.3;
const SACK_Y = GROUND - 20 * DUMMY_S;
const HEAD_Y = GROUND - 35 * DUMMY_S;
/** The needle's bearing on the ground when it points at the dummy's foot. */
const AIM = Math.atan2((GROUND - PAT_Y) / FLAT, DUMMY_X);
/** The beats. */
const STANCE = 200;
const FORM = 900;
const FORMED = 1_500;
const NEEDLE_ON = 1_750;
const LOCK = 2_550;
const DASH = 2_950;
const DASH_END = 3_070;
const DASH_TO = 84;
const JAB_FROM = 3_120;
const JAB_GAP = 82;
const JABS = 14;
const KICK_WIND = JAB_FROM + JABS * JAB_GAP + 40;
const SNAP = KICK_WIND + 160;
const HOLD = 90;
const KICK_DONE = SNAP + HOLD + 220;
const FADE = 4_900;
const BOW = 5_550;
const RISE = 6_350;
const OFFER = 6_550;
const TOPPLE = 7_000;
const HOME = 7_450;
/** Where each afterimage fist lands on the dummy's sack (from its middle) and the angle it comes in at. */
const JAB_AT: readonly (readonly [number, number, number])[] = [
  [-8, -6, -10],
  [-9, 10, 24],
  [-6, -18, -34],
  [-10, 2, 6],
  [-7, 14, 36],
  [-9, -10, -22],
  [-8, 6, 14],
  [-6, -22, -44],
  [-9, 12, 30],
  [-10, -2, -4],
  [-7, 16, 40],
  [-7, -14, -28],
  [-9, 4, 10],
  [-8, -6, -14],
];
const JAB_NAMES = names('jab', JABS);
/** The head, knocked flying by the kick. */
const HEAD_FLY: Toss = { x: DUMMY_X, y: HEAD_Y, vx: 45, vy: -250, gravity: 540, floor: GROUND - 6.4 * DUMMY_S, bounce: 0.38, grip: 0.5, spin: 520 };

/** Where the body stands in the world. */
function snowX(e: number): number {
  if (e < DASH) return 0;
  if (e < DASH_END) return lerp(0, DASH_TO, smoothstep(DASH, DASH_END, e));
  if (e < SNAP + HOLD + 60) return DASH_TO;
  if (e < FADE) return lerp(DASH_TO, DASH_TO - 8, smoothstep(SNAP + HOLD, SNAP + HOLD + 300, e));
  if (e < OFFER) return DASH_TO - 8;
  if (e < HOME) return lerp(DASH_TO - 8, DASH_TO + 4, smoothstep(OFFER, OFFER + 300, e));
  return lerp(DASH_TO + 4, 0, smoothstep(HOME, HOME + 600, e));
}

/**
 * A demon fighter's compass. Close: it drops into a low, wide stance, one fist
 * forward and one drawn back at the hip, and dark-blue stripes come up on it.
 * Wide: under its feet a great twelve-pointed snowflake of pale-blue light
 * spreads flat across the ground, ticked round its rim like a dial. A needle
 * of light spins on it and snaps to the straw dummy far to the right, whose
 * fighting spirit flares up pale blue where the needle points. Stillness; then
 * it is there in an instant, and a blizzard of pale-blue afterimage fists
 * hammers the dummy from every angle; a high kick, a white frame, and the
 * sack bursts, straw everywhere, the head flying, blue rings racing out over
 * the ground. The snowflake breaks up into flakes of light and is gone. It
 * bows to its fallen opponent, solemnly, and offers it a hand up; what is left
 * of the dummy keels over flat. It hops home.
 */
const snowflakeCompassStrike: SuperpowerDef = {
  title: 'Snowflake Compass Strike',
  // The tattoo stripes are drawn on the body, so only the head is dressed.
  costume: { head: 'oniHorns' },
  ms: SNOW_MS,
  pose(p, { e, k }) {
    const stance = bell(e, STANCE, STANCE + 300, KICK_WIND - 100, KICK_WIND);
    const read = bell(e, NEEDLE_ON, NEEDLE_ON + 200, DASH, DASH + 60);
    const dash = bell(e, DASH - 20, DASH + 30, DASH_END, DASH_END + 60);
    const barrage = bell(e, JAB_FROM - 40, JAB_FROM, KICK_WIND - 40, KICK_WIND + 40);
    const kick = bell(e, KICK_WIND, KICK_WIND + 80, KICK_DONE - 80, KICK_DONE + 60);
    const bow = bell(e, BOW, BOW + 350, RISE, RISE + 300);
    const offer = bell(e, OFFER, OFFER + 200, HOME - 100, HOME + 100);
    const oops = bell(e, TOPPLE + 120, TOPPLE + 220, HOME - 50, HOME + 100);
    const home = bell(e, HOME, HOME + 100, HOME + 520, HOME + 650);
    const te = e < SNAP ? e : e < SNAP + HOLD ? SNAP : e;
    p.x = lerp(p.x, snowX(te), k);
    // The stance: low and wide, weight sunk, eyes hard on the far dummy.
    p.y += 6 * stance * k;
    p.stretch -= 0.08 * stance * k;
    p.square += 0.06 * stance * k;
    blend(p, fierce, Math.max(stance, kick) * k);
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(stance, kick) * k);
    // Reading the needle: lids lowered, perfectly still.
    p.lid = lerp(p.lid, 0.36, read * k);
    // The dash: a smear along the ground.
    p.stretch -= 0.22 * dash * k;
    p.rot += 10 * dash * k;
    // The barrage: shuddering with the speed of it.
    p.x += 1.4 * Math.sin(e / 14) * barrage * k;
    blend(p, squeeze, barrage * 0.35 * k);
    // The kick: up and leaning back, the leg leading.
    p.y -= 14 * kick * k;
    p.rot -= 20 * kick * k;
    // The bow: leaning toward the dummy, eyes shut, very still.
    p.rot += 36 * bow * k;
    p.y += 4 * bow * k;
    p.stretch -= 0.06 * bow * k;
    p.lid = lerp(p.lid, 0.8, bow * k);
    p.open = lerp(p.open, 0.1, bow * k);
    // A hand offered, and the dummy falls flat: blank, round-eyed.
    p.gazeX = lerp(p.gazeX, 0.8, offer * k);
    p.rot += 6 * offer * k;
    blend(p, wide, oops * k);
    // Home in two small hops.
    p.y -= 9 * Math.abs(Math.sin(TAU * span(e, HOME, HOME + 600))) * home * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const rot = body.rot;

    // ── the shots: close on the stance; wide for the compass and the needle; medium-wide on the strike and what follows; medium home.
    // The pull-back is one slow ease as the compass spreads; the strike is framed close enough to read the fists;
    // the bow closer still on the two of them; home follows the hops on the same curve.
    if (e < DASH - 150) {
      const t = smoothstep(600, 1_450, e);
      kit.camera(Math.exp(lerp(Math.log(1.2), Math.log(0.55), t)), lerp(0, 70, t));
    } else if (e < BOW - 200) kit.camera(0.78, 124);
    else if (e < HOME) kit.camera(0.92, 112);
    else {
      const t = smoothstep(HOME, HOME + 600, e);
      kit.camera(lerp(0.92, 1, t), lerp(112, 16, t));
    }

    // The stripes of its tattoo, coming up with the stance and going at the end.
    const stripes = smoothstep(STANCE + 100, STANCE + 500, e) * (1 - smoothstep(HOME + 300, HOME + 650, e));
    if (stripes > 0.01) kit.front('p31Stripes', worn(0, 0, rot).x, ON.y, rot, 1, stripes);

    // Its fists in the stance: one thrust forward, one drawn back at the hip.
    const stance = bell(e, STANCE, STANCE + 300, KICK_WIND - 100, KICK_WIND);
    const barrage = e >= JAB_FROM - 40 && e < KICK_WIND;
    if (barrage) {
      // The real fists, pumping in turn.
      const n = Math.floor((e - JAB_FROM) / JAB_GAP);
      const t = ((e - JAB_FROM) % JAB_GAP) / JAB_GAP;
      const out = Math.sin(Math.PI * clamp(t, 0, 1));
      kit.hand(26 + 12 * (n % 2 === 0 ? out : 0), (n % 2 === 0 ? 2 : 10) - 2 * out);
      kit.hand(26 + 12 * (n % 2 === 1 ? out : 0), (n % 2 === 1 ? 2 : 10) - 2 * out);
    } else if (e < BOW - 100) {
      kit.hand(lerp(22, 34, stance), lerp(12, 2, stance));
      kit.hand(lerp(-22, -27, stance), lerp(12, 13, stance));
    } else if (e < OFFER) {
      kit.hand(20, 16);
      kit.hand(-20, 16);
    } else {
      const reach = smoothstep(OFFER, OFFER + 250, e) * (1 - smoothstep(HOME - 150, HOME, e));
      kit.hand(lerp(20, 38, reach), lerp(16, 2, reach));
      kit.hand(-20, 16);
    }

    // ── the compass: forms under its feet, spreads, holds, breaks into flakes.
    const patOn = smoothstep(FORM - 50, FORM + 100, e) * (1 - smoothstep(FADE, FADE + 600, e));
    if (patOn > 0.01) {
      const grow = lerp(0.45, 1, smoothstep(FORM, FORMED, e));
      const kind: SpriteKind = e < FORM + 250 ? 'p31SnowA' : e < FORM + 450 ? 'p31SnowB' : 'p31Snow';
      const hum = 1 + 0.012 * Math.sin(e / 140);
      kit.back(kind, -body.x, PAT_Y + (1 - grow) * 10 - body.y, 0, PAT_S * grow * hum, patOn);
      kit.back('veilDark', DUMMY_X / 2 - body.x, PAT_Y - body.y, 0, 1.4, 0.3 * patOn);
    }
    if (kit.once('form', sq(FORM))) {
      kit.shout('キィィン', -60, -66, -6, 'fxCyan', 1.5, 1_000);
    }
    // Rings racing out over the ground as it forms: drawn behind the body, so they pass under it, not across its face.
    for (let i = 0; i < 3; i++) {
      const t = span(e, FORM + 60 * i, FORM + 760 + 200 * i);
      if (t <= 0 || t >= 1) continue;
      kit.back('p31GroundRing', -body.x, PAT_Y - body.y, 0, lerp(0.5, 4.6 + i, 1 - (1 - t) * (1 - t)), 1 - t * t);
    }
    if (e > FADE && e < FADE + 700 && kit.every(40, 'flakes')) {
      // It breaks up into flakes of light that drift up and away.
      const a = TAU * kit.random();
      const r = 140 * Math.sqrt(kit.random());
      kit.spawn({ kind: 'p31Flake', life: 900, x: r * Math.cos(a) - body.x, y: PAT_Y + r * Math.sin(a) * FLAT - body.y, vx: -6 + 12 * kit.random(), vy: -30 - 30 * kit.random(), spin: 90 * kit.flip(), scale0: 1.3, scale1: 0.4 });
    }

    // The needle: spins, slows, quivers and snaps to the dummy, then holds there.
    const needleOn = smoothstep(NEEDLE_ON - 100, NEEDLE_ON + 100, e) * (1 - smoothstep(DASH_END, DASH_END + 350, e));
    if (needleOn > 0.01) {
      let bearing: number;
      if (e < LOCK) {
        const t = span(e, NEEDLE_ON, LOCK);
        bearing = AIM + 3.2 + TAU * 2.3 * (1 - (1 - t) * (1 - t)) + 0.35 * Math.sin(e / 30) * smoothstep(0.6, 0.95, t);
        bearing = AIM + (bearing - AIM) * (1 - smoothstep(0.9, 1, t));
      } else bearing = AIM + 0.06 * springAt((e - LOCK) / 1_000, 7, 9);
      const sx = Math.cos(bearing);
      const sy = Math.sin(bearing) * FLAT;
      const reach = Math.hypot(DUMMY_X, (GROUND - PAT_Y) / FLAT) / 60;
      kit.back('p31Needle', -body.x, PAT_Y - body.y, Math.atan2(sy, sx) * DEG, 1.3, needleOn, (reach / 1.3) * Math.hypot(sx, sy));
    }
    if (kit.once('lock', sq(LOCK))) {
      kit.shout('ピタッ', DUMMY_X - 50 - body.x, -60, 6, 'fxCyan', 1.4, 900);
      kit.spawn({ kind: 'p31Twinkle', life: 320, x: 10.4, y: -6, scale0: 0.5, scale1: 1, spin: 120 });
    }

    // ── the dummy: its fighting spirit flares where the needle points; it is hammered, kicked apart.
    const dx = DUMMY_X - body.x;
    const dy = GROUND - body.y;
    const spirit = bell(e, LOCK - 300, LOCK, SNAP, SNAP + 200);
    if (spirit > 0.01) kit.back('p31Spirit', dx, dy, 0, DUMMY_S * (1 + 0.06 * Math.sin(e / 70)), 0.9 * spirit);
    const fade = 1 - smoothstep(SNOW_MS - 600, SNOW_MS - 250, e);
    if (e < SNAP) {
      const shudder = e > JAB_FROM ? 2.2 * Math.sin(e / 11) : 0;
      kit.front('strawDummy', dx + shudder, dy, shudder, DUMMY_S, smoothstep(0, 250, e));
    } else {
      // The post, left standing; it wobbles; offered a hand, it keels over flat.
      const wob = 12 * springAt((e - SNAP - HOLD) / 1_000, 2.4, 3.2);
      const fall = e < TOPPLE ? 0 : 90 * smoothstep(TOPPLE, TOPPLE + 230, e) - 7 * Math.abs(springAt((e - TOPPLE - 230) / 1_000, 4, 8)) * (e > TOPPLE + 230 ? 1 : 0);
      kit.front('p31Post', dx, dy, (e < TOPPLE ? wob : 0) + fall, DUMMY_S, fade);
      // The head, knocked flying, bouncing, lying where it lands.
      if (e >= SNAP + HOLD) {
        tossAt((e - SNAP - HOLD) / 1_000, HEAD_FLY, FLIGHT);
        kit.front('p31Head', FLIGHT.x - body.x, FLIGHT.y - body.y, FLIGHT.rot, DUMMY_S, fade);
        if (FLIGHT.bounces >= 1 && kit.once('headThud', 0)) kit.spawn({ kind: 'dust', life: 600, x: FLIGHT.x - body.x, y: GROUND - 2 - body.y, vx: 20, vy: -8, scale0: 1.4, scale1: 2.6 });
      }
    }
    if (kit.once('topple', sq(TOPPLE + 220))) {
      kit.letter('パタン', dx + 10, -34, 8);
      kit.jolt(2);
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dust', life: 700, x: dx + 10 + 14 * i, y: dy - 2, vx: -10 + 16 * i, vy: -8, scale0: 1.4, scale1: 3 });
    }
    if (kit.once('oops', sq(TOPPLE + 350))) kit.sweat();

    // ── the dash: afterimages left along the ground.
    if (e > DASH - 20 && e < DASH_END + 220) {
      for (let i = 0; i < 3; i++) {
        const at = DASH_TO * (0.2 + 0.28 * i);
        const ghost = (1 - smoothstep(DASH_END, DASH_END + 220, e)) * smoothstep(DASH + 30 * i, DASH + 30 * i + 20, e) * (0.25 + 0.15 * i);
        if (ghost > 0.01) kit.front('buddy', at - body.x, 6 - body.y, 0, 0.9, ghost, 1.15);
      }
    }
    if (kit.once('dash', sq(DASH))) {
      kit.letter('シュッ', 30, -40, -6);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 500, x: -10 + 8 * i - body.x, y: GROUND - 2 - body.y, vx: -60, vy: -10, scale0: 1.2, scale1: 2.4 });
    }

    // ── the blizzard of fists: each an afterimage of light driven into the sack, a ring where it lands.
    for (let i = 0; i < JABS; i++) {
      const hit = JAB_FROM + i * JAB_GAP;
      if (e < hit - 50 || e > hit + 200) continue;
      const [ox, oy, ang] = JAB_AT[i] as readonly [number, number, number];
      const drive = smoothstep(hit - 50, hit, e);
      const gone = 1 - smoothstep(hit + 50, hit + 200, e);
      const a = ang / DEG;
      const back = 36 * (1 - drive);
      kit.front('p31Fist', dx + ox - 4 - back * Math.cos(a), SACK_Y - body.y + oy - back * Math.sin(a), ang, 1.6, 0.95 * gone);
      if (kit.once(JAB_NAMES[i] as string, sq(hit))) {
        kit.spawn({ kind: 'p31AirRing', life: 220, x: dx + ox + 4, y: SACK_Y - body.y + oy, scale0: 0.3, scale1: 1.1 });
        if (i % 3 === 0) kit.spawn({ kind: 'p31Straw', life: 1_600, x: dx, y: SACK_Y - body.y + oy, vx: 40 + 60 * kit.random(), vy: -80 - 60 * kit.random(), gravity: 480, floor: GROUND - body.y, bounce: 0.3, spin: 500 * kit.flip(), scale0: 1.2, scale1: 1.1 });
      }
    }
    if (kit.once('barrage', sq(JAB_FROM + 200))) kit.shout('ドドドドッ', dx - 60, -70, -6, 'fxCyan', 1.5, 1_300);

    // ── the kick: up and over into the sack, held on a white frame; it bursts.
    const kickOut = bell(e, KICK_WIND + 40, SNAP - 20, SNAP + HOLD + 40, KICK_DONE);
    if (kickOut > 0.01) {
      const reach = smoothstep(KICK_WIND + 40, SNAP, e) * (1 - smoothstep(SNAP + HOLD, KICK_DONE, e));
      const hip = worn(10, 16, rot);
      const hipX = hip.x;
      const hipY = hip.y;
      const fx = lerp(hipX + 8, dx - 10, reach * reach);
      const fy = lerp(hipY + 4, SACK_Y - 8 - body.y, reach * reach);
      const ang = Math.atan2(fy - hipY, fx - hipX) * DEG;
      const leg = Math.hypot(fx - hipX, fy - hipY);
      kit.front('p31KickArc', fx - 22, fy + 4, ang + 12, 1.3, kickOut * reach);
      kit.front('p31Leg', fx, fy, ang, 0.95, kickOut, Math.max(0.1, leg / 50));
      kit.front('p31Foot', fx, fy, ang, 1.35, kickOut);
    }
    kit.flash(bell(e, SNAP - 10, SNAP, SNAP + 40, SNAP + 70));
    const white = bell(e, SNAP - 10, SNAP, SNAP + HOLD, SNAP + HOLD + 40);
    if (white > 0.01) kit.front('p31WhiteOut', dx - 10, SACK_Y - body.y, 0, 0.8, white);
    if (kit.once('kick', sq(SNAP))) {
      kit.jolt(9);
      kit.shout('ドゴォッ!!', dx - 70, -86, 8, 'fxCyan', 2.3, 1_200);
      kit.spawn({ kind: 'p31AirRing', life: 380, x: dx, y: SACK_Y - body.y, scale0: 0.6, scale1: 3 });
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'p31GroundRing', life: 600 + 180 * i, x: dx, y: GROUND - 1 - body.y, scale0: 0.4, scale1: 3.2 + 1.4 * i });
      // The sack bursts: straw thrown far, falling, lying where it lands.
      for (let i = 0; i < 20; i++) {
        kit.spawn({
          kind: 'p31Straw',
          life: 3_200,
          x: dx - 6 + 12 * kit.random(),
          y: SACK_Y - body.y - 10 + 20 * kit.random(),
          vx: -60 + 200 * kit.random(),
          vy: -120 - 200 * kit.random(),
          gravity: 520,
          floor: GROUND - body.y,
          bounce: 0.25,
          spin: 600 * kit.flip(),
          rot0: 360 * kit.random(),
          scale0: 1.3 + 0.5 * kit.random(),
          scale1: 1.2,
        });
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        kit.spawn({ kind: 'p31Flake', life: 700, x: dx, y: SACK_Y - body.y, vx: 170 * Math.cos(a), vy: 170 * Math.sin(a), drag: 3.5, spin: 200, scale0: 1.5, scale1: 0.5 });
      }
    }
    if (kit.once('bow', sq(BOW + 300))) kit.letter('……', -20, -46, 0);

    return { mouth: kit.e > JAB_FROM && kit.e < SNAP + HOLD + 200 ? [0.6, 0.1] : null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { crimsonBloodBlaze, coinFlipDecision, snowflakeCompassStrike };
