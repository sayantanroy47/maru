/**
 * Superpower pack 02. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Three moves of a calm, untouchable sorcerer (two orbs merged, a void
 * opened, a punch that sparks black) and two of a retired, round shopkeeper
 * who is far more dangerous than he looks.
 */
import { blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, springAt, tossAt } from '../physics';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const TAU = Math.PI * 2;
/** Where the ledge it stands on is, in body units. */
const GROUND = 26;

/** Centre of the eyes this frame, for anything worn over them. */
function eyesMid(kit: SuperKit): { x: number; y: number } {
  const [left, right] = kit.body.eyes;
  MID.x = (left.x + right.x) / 2;
  MID.y = (left.y + right.y) / 2;
  return MID;
}
const MID = { x: 0, y: 0 };

// ─────────────────────────────────────────────────────────────────────────────
// Two orbs, merged.
// ─────────────────────────────────────────────────────────────────────────────

/** The crack where the two orbs become one. */
const MERGE = 0.43;
/** The flick that lets it go. */
const FLICK = 0.575;
/** How long, as a share of the move, the sphere takes to cross the ground and go out of sight. */
const TRAVEL = 0.13;
const SPHERE_X0 = 56;
const SPHERE_X1 = 470;
/** Full size: radius 40 at scale 1, so about 90 across, three and a half times the body. */
const SPHERE_SCALE = 2.25;
/** Its centre once grown: low enough that its underside bites into the ground. */
const SPHERE_Y = GROUND - 64;
/** Where the trench begins: where the sphere first touches down. */
const TRENCH_FROM = 74;
/** How far ahead of its centre the sphere's front edge reaches. */
const SPHERE_FRONT = 82;

/** When the sphere's front edge reaches `x`. */
function reachesAt(x: number): number {
  return FLICK + TRAVEL * Math.pow(clamp((x - SPHERE_FRONT - SPHERE_X0) / (SPHERE_X1 - SPHERE_X0), 0, 1), 1 / 1.7);
}
function sphereX(q: number): number {
  return SPHERE_X0 + (SPHERE_X1 - SPHERE_X0) * Math.pow(clamp((q - FLICK) / TRAVEL, 0, 1), 1.7);
}

/** What stands in its path, to be erased, far off across the ground. */
const PATH_THINGS: readonly { x: number; kind: SpriteKind; scale: number }[] = [
  { x: 124, kind: 'p02Pine', scale: 0.95 },
  { x: 160, kind: 'p02Pine', scale: 0.8 },
  { x: 204, kind: 'p02Pine', scale: 1.1 },
  { x: 258, kind: 'p02Rock', scale: 1.35 },
  { x: 312, kind: 'p02Pine', scale: 1 },
];
const IN_PATH = PATH_THINGS.map((thing) => ({ ...thing, at: reachesAt(thing.x) }));

/** The moments it throws up rubble from the ground it tears through. */
const RUBBLE: readonly { at: number; name: string }[] = Array.from({ length: 12 }, (_, i) => ({
  at: FLICK + 0.05 + (TRAVEL * 0.6 * i) / 11,
  name: `rubble${i}`,
}));

const ORBS = { blue: 0, red: 0, join: 0, merged: 0, held: 0, wide: 0, grown: 0, after: 0, brush: 0, oops: 0, peek: 0 };

function orbBeats(q: number): typeof ORBS {
  ORBS.blue = smoothstep(0.05, 0.14, q) * (1 - smoothstep(MERGE - 0.003, MERGE, q));
  ORBS.red = smoothstep(0.17, 0.26, q) * (1 - smoothstep(MERGE - 0.003, MERGE, q));
  ORBS.join = smoothstep(0.335, MERGE - 0.02, q);
  ORBS.merged = smoothstep(MERGE - 0.003, MERGE, q) * (1 - smoothstep(FLICK, FLICK + 0.004, q));
  ORBS.held = smoothstep(MERGE, MERGE + 0.03, q) * (1 - smoothstep(FLICK - 0.01, FLICK, q));
  ORBS.wide = q >= FLICK && q < 0.8 ? 1 : 0;
  // It swells as it goes, so it is clear of the body before it is huge.
  ORBS.grown = smoothstep(SPHERE_X0, SPHERE_X0 + 130, sphereX(q));
  ORBS.after = smoothstep(0.8, 0.81, q);
  ORBS.brush = bell(q, 0.805, 0.82, 0.855, 0.87);
  ORBS.oops = bell(q, 0.87, 0.89, 0.935, 0.955);
  ORBS.peek = smoothstep(0.94, 0.965, q);
  return ORBS;
}

/** Where each orb is held while it forms: one hand out to each side, palm up under it. */
const BLUE_AT = { x: -42, y: -16 };
const RED_AT = { x: 42, y: -16 };
/** Where the two meet: out at its side, the side it will fire to. */
const MEET = { x: 46, y: -18 };
/** The pinching hand's fingertips, at scale 1, from its palm. */
const PINCH_TIP = { x: 11.4, y: -4.6 };
const PINCH_SCALE = 1.5;
const ORB_POS = { x: 0, y: 0 };

/** A shove that peaks `peak` seconds after `t = 0` and dies away. */
function kickAt(t: number, peak: number): number {
  if (t <= 0) return 0;
  const s = t / peak;
  return s * Math.exp(1 - s);
}

const twinOrbMerge: SuperpowerDef = {
  title: 'Twin Orb Merge',
  costume: { body: 'schoolJacket' },
  ms: 8_000,
  pose(p, { q, e, k }) {
    const b = orbBeats(q);
    // Cool from first to last: half-lidded, barely bothered, floating a touch.
    blend(p, halfLid, k * (1 - b.oops) * (1 - b.peek));
    p.y -= (2.5 + 0.8 * Math.sin(e / 600)) * k * (1 - b.after);
    // Eyes go to each orb as it forms, then forward while both are held out.
    p.gazeX = lerp(p.gazeX, -0.8, bell(q, 0.04, 0.07, 0.15, 0.18) * k);
    p.gazeX = lerp(p.gazeX, 0.8, bell(q, 0.16, 0.19, 0.27, 0.3) * k);
    p.gazeY = lerp(p.gazeY, 0.1, bell(q, 0.04, 0.07, 0.27, 0.3) * k);
    // A small smug tilt with both held out.
    p.rot -= 4 * bell(q, 0.26, 0.29, 0.33, 0.36) * k;
    // Bringing them together: it follows the blue one over its head.
    p.gazeX = lerp(p.gazeX, lerp(-0.4, 0.8, b.join), bell(q, 0.33, 0.35, MERGE, MERGE + 0.02) * k);
    p.gazeY = lerp(p.gazeY, -0.5 * Math.sin(b.join * Math.PI), bell(q, 0.33, 0.35, MERGE, MERGE + 0.02) * k);
    // Held: a level look past it, at whatever is out there.
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(b.held, b.wide) * k);
    p.gazeY = lerp(p.gazeY, -0.05, b.held * k);
    p.lean = lerp(p.lean, -5, b.held * k);
    // The flick shoves it back a little, and it settles.
    const kick = kickAt(((q - FLICK) * 8_000) / 1_000, 0.12);
    p.x -= 6 * kick * k;
    p.rot -= 8 * kick * k;
    p.stretch -= 0.06 * kick * k;
    // The crack of the merge runs through it.
    p.x += 0.8 * Math.sin(e / 14) * bell(q, MERGE - 0.002, MERGE, MERGE + 0.015, MERGE + 0.03) * k;
    // Afterwards: dusts off its hands, eyes shut, very pleased with itself.
    blend(p, happy, b.brush * k);
    p.rot -= 4 * b.brush * k;
    // Then shades its eyes to see how far the trench runs.
    blend(p, wide, b.oops * k);
    p.gazeX = lerp(p.gazeX, 1, b.oops * k);
    p.gazeY = lerp(p.gazeY, 0.35, b.oops * k);
    p.rot += 6 * b.oops * k;
    p.x += 3 * b.oops * k;
    p.stretch -= 0.05 * b.oops * k;
    // Then a sideways look at whoever is watching, and a sheepish smile.
    p.gazeX = lerp(p.gazeX, -0.4, b.peek * k);
    p.gazeY = lerp(p.gazeY, 0.1, b.peek * k);
    blend(p, happy, 0.55 * b.peek * k);
    p.blush = Math.max(p.blush, 0.5 * b.peek * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = orbBeats(q);
    const tick = kit.every(60);

    // ── The camera: medium on the two orbs, a slow push in on the merge and the hold
    // (still centred on the body, so it never slides out of frame), a hard cut to a
    // wide shot inside the white-out of the release, then a slow push back for the joke.
    const CUT = FLICK + 0.002;
    if (q < CUT) {
      const push = smoothstep(0.335, MERGE, q);
      // Pulled back enough that both orbs, held out wide, sit inside the picture.
      const pan = lerp(lerp(0, -6, smoothstep(0.04, 0.1, q)), 3, smoothstep(0.16, 0.24, q));
      const hold = smoothstep(MERGE, FLICK, q);
      kit.camera(lerp(0.84, 1.15, push), lerp(pan, 16, push), 0, -4 * hold);
    } else if (q < 0.775) {
      const follow = smoothstep(FLICK + 0.03, FLICK + TRAVEL, q);
      kit.camera(0.5, lerp(62, 70, follow));
    } else {
      const back = smoothstep(0.775, 0.855, q);
      kit.camera(lerp(0.5, 0.88, back), lerp(70, 18, back));
    }
    if (kit.once('wideCut', CUT)) kit.cut();
    kit.shake(1.4 * bell(q, 0.37, MERGE - 0.01, MERGE, MERGE + 0.004) + 1.2 * bell(q, FLICK + 0.01, FLICK + 0.03, FLICK + TRAVEL * 0.7, FLICK + TRAVEL));

    // The world darkens round the power from the moment the orbs meet until the sphere is gone.
    const dim = smoothstep(0.35, MERGE, q) * (1 - smoothstep(FLICK + TRAVEL, 0.8, q));
    if (dim > 0.01) kit.back('veilDark', q < FLICK ? 20 : 90, -20, 0, q < FLICK ? 1 : 1.8, 0.6 * dim);
    // White hair standing up off its head, lit by the orbs, over the dark; the eyes burn cold blue while it holds the power.
    kit.back('p02Hair', 0, 0, 0, 1, 1 - smoothstep(0.94, 0.97, q));
    if (b.held > 0.3 || b.wide) kit.eyes('fxCyan');

    // The ground and what stands on it far off to the right, seen once the camera pulls back.
    if (q >= FLICK) {
      kit.back('p02Ground', 0, GROUND, 0, 1, 1 - smoothstep(0.93, 0.97, q));
      // Whatever the sphere's front edge touches is simply gone: no wreckage, nothing left.
      for (const thing of IN_PATH) {
        if (q < thing.at) kit.back(thing.kind, thing.x, GROUND, 0, thing.scale, 1);
      }
    }

    // ── The two orbs: blue first in the hand out to the left, then red to the right.
    const join = b.join;
    const blueGrow = smoothstep(0.05, 0.15, q);
    const redGrow = smoothstep(0.17, 0.27, q);
    // They come to rest a hand's breadth apart, straining, then snap together.
    const gap = lerp(13, 0, smoothstep(MERGE - 0.02, MERGE, q));
    const blueArc = arcAt(join, BLUE_AT.x, BLUE_AT.y, MEET.x - gap, MEET.y, 34, ORB_POS);
    const bx = blueArc.x;
    const by = blueArc.y;
    const rx = lerp(RED_AT.x, MEET.x + gap, join);
    const ry = lerp(RED_AT.y, MEET.y, join);
    // They fight each other as they near: a tremble that grows.
    const grind = smoothstep(0.38, MERGE, q) * (1 - smoothstep(MERGE - 0.002, MERGE, q));
    const jx = 1.4 * grind * Math.sin(e / 11);
    if (b.blue > 0.01) {
      kit.back('p02Blue', bx + jx, by, -e / 3, (0.12 + 0.88 * blueGrow) * (1 + 0.04 * Math.sin(e / 70)), b.blue);
      // Grit drawn in along spiralling paths, the same every run.
      if (join < 0.5) {
        for (let i = 0; i < 7; i++) {
          const life = (e / 900 + i / 7) % 1;
          const angle = i * 2.1 + life * 4.4;
          const reach = 32 * (1 - life);
          kit.front('pebble', bx + reach * Math.cos(angle), by + reach * Math.sin(angle) * 0.85, life * 500, 1.2 - 0.7 * life, b.blue * smoothstep(0.05, 0.09, q) * (1 - life * life) * (1 - 2 * join));
        }
      }
    }
    if (b.red > 0.01) {
      kit.back('p02Red', rx - jx, ry, 0, (0.12 + 0.88 * redGrow) * (1 + 0.06 * Math.sin(e / 35)), b.red);
      // Its push shoves grit outward and away.
      if (join < 0.5) {
        for (let i = 0; i < 6; i++) {
          const life = (e / 700 + i / 6) % 1;
          const angle = -1.25 + i * 0.5;
          const reach = 16 + 34 * life;
          kit.front('pebble', rx + reach * Math.cos(angle), ry + reach * Math.sin(angle), life * 300, 1.1, b.red * smoothstep(0.19, 0.23, q) * (1 - life) * (1 - 2 * join));
        }
      }
    }
    if (kit.once('redPulse', 0.22)) {
      kit.spawn({ kind: 'shockRing', life: 420, x: RED_AT.x, y: RED_AT.y, scale0: 0.3, scale1: 1.1 });
      kit.shout('ボッ', 60, -40, 10, 'fxRed', 1.05, 700);
    }
    if (kit.once('bluePull', 0.1)) kit.shout('ズズ…', -78, -40, -8, 'fxCyan', 1.05, 900);
    // Violet crackles across the gap as they near.
    if (grind > 0.3 && tick) {
      kit.spawn({ kind: kit.flip() > 0 ? 'p02ArcA' : 'p02ArcB', life: 120, x: MEET.x, y: MEET.y + 4 * kit.random(), rot0: 360 * kit.random(), scale0: 0.9, scale1: 1.2 });
    }
    if (kit.once('rumble', 0.36)) kit.shout('ゴゴゴ', -62, -34, -8, 'fxPurple', 1.1, 900);

    // Hands: at its sides, then out under each orb, then carrying them together.
    if (q < MERGE) {
      const blueOut = smoothstep(0.035, 0.09, q);
      const redOut = smoothstep(0.155, 0.21, q);
      kit.hand(lerp(-25, bx, blueOut), lerp(12, by + 14, blueOut));
      kit.hand(lerp(25, rx, redOut), lerp(12, ry + 14, redOut));
    }

    // ── The merge: an instant of white, a ring, and one violet orb.
    const whiteout = bell(q, MERGE - 0.001, MERGE, MERGE + 0.005, MERGE + 0.009);
    kit.flash(whiteout);
    if (whiteout > 0.01) kit.front('veilWhite', MEET.x, MEET.y, 0, 0.9, whiteout);
    if (kit.once('merge', MERGE)) {
      kit.jolt(4);
      kit.spawn({ kind: 'shockRing', life: 480, x: MEET.x, y: MEET.y, scale0: 0.2, scale1: 1.4 });
      kit.shout('バチィッ', 22, -60, 8, 'fxPurple', 1.15, 800);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * TAU + 0.3;
        kit.spawn({ kind: 'p02Mote', life: 420, x: MEET.x, y: MEET.y, vx: 160 * Math.cos(angle), vy: 160 * Math.sin(angle), drag: 5, scale0: 1.6, scale1: 0.4 });
      }
    }

    // Held small at the fingertips of one hand; the other drops to its side.
    const flick = kickAt(((q - FLICK) * 8_000) / 1_000, 0.07);
    const pinchOn = q >= MERGE && q < 0.8;
    const tipX = lerp(MEET.x - 6, MEET.x - 8, b.held);
    const tipY = MEET.y + 3;
    if (pinchOn) {
      kit.front('p02Pinch', tipX - PINCH_TIP.x * PINCH_SCALE + 4 * flick, tipY - PINCH_TIP.y * PINCH_SCALE - 2 * flick, 22 * flick, PINCH_SCALE);
      const drop = smoothstep(MERGE, MERGE + 0.03, q);
      kit.hand(lerp(MEET.x - 8, -26, drop), lerp(MEET.y + 14, 11, drop));
    } else if (q >= 0.8) {
      // Dusting its hands off, one over the other; then one up to shade its eyes.
      const rub = Math.sin(e / 40) * b.brush;
      const shade = smoothstep(0.865, 0.885, q) * (1 - smoothstep(0.935, 0.955, q));
      kit.hand(lerp(lerp(-25, 8, b.brush) + 4 * rub, 14, shade), lerp(lerp(12, 15, b.brush), -20, shade));
      kit.hand(lerp(25, 20, b.brush) - 4 * rub, lerp(12, 13, b.brush));
      if (b.brush > 0.5 && tick && kit.random() < 0.6) kit.spawn({ kind: 'puff', life: 500, x: 14, y: 18, vx: 20 * kit.flip(), vy: -10, scale0: 0.5, scale1: 0.9 });
    }
    if (b.merged > 0.01) {
      const swell = 1 + 0.7 * bell(q, MERGE, MERGE + 0.004, MERGE + 0.012, MERGE + 0.03);
      const frame = Math.floor(e / 60) % 2 === 0 ? 'p02VioletA' : 'p02VioletB';
      kit.front(frame, tipX + 7, tipY - 4, e / 5, (1.05 + 0.05 * Math.sin(e / 40)) * swell, b.merged);
      kit.tint('fxPurple', 0.16 * b.merged);
      // Light drawn in to it from all round while everything waits.
      if (b.held > 0.5) {
        for (let i = 0; i < 6; i++) {
          const life = (e / 650 + i / 6) % 1;
          const angle = i * 1.047 + 0.3;
          const reach = 36 * (1 - life);
          kit.front('p02Mote', tipX + 7 + reach * Math.cos(angle), tipY - 4 + reach * Math.sin(angle), 0, 1 - 0.5 * life, b.held * (1 - life));
        }
      }
    }

    // ── The release: a flick, a white-out, and the sphere swells huge and tears away to the right.
    const launch = bell(q, FLICK, FLICK + 0.002, FLICK + 0.006, FLICK + 0.012);
    if (launch > 0.01) kit.front('veilWhite', 60, -20, 0, 2.4, launch);
    if (kit.once('fire', FLICK)) {
      kit.jolt(7);
      kit.spawn({ kind: 'shockRing', life: 320, x: MEET.x + 4, y: MEET.y, scale0: 0.4, scale1: 1.6 });
      kit.shout('ズオオッ!!', 30, -112, -6, 'fxPurple', 2.7, 1_400);
    }
    const sx = sphereX(q);
    const sy = lerp(MEET.y - 4, SPHERE_Y, b.grown);
    const sphereOn = (q >= FLICK ? 1 : 0) * (1 - smoothstep(FLICK + TRAVEL - 0.01, FLICK + TRAVEL, q));
    if (sphereOn > 0.01) {
      const scale = lerp(0.3, SPHERE_SCALE, b.grown) * (1 + 0.025 * Math.sin(e / 30));
      kit.back('p02FloorGlow', sx, GROUND, 0, scale, b.grown * sphereOn);
      // The torn air behind it reaches back only as far as where it set off.
      kit.front('p02Wake', sx, sy, 0, scale, smoothstep(FLICK + 0.01, FLICK + 0.04, q) * sphereOn, clamp((sx - 40) / (170 * scale), 0.05, 1));
      kit.front(Math.floor(e / 70) % 2 === 0 ? 'p02SphereA' : 'p02SphereB', sx, sy, e / 4, scale, sphereOn);
      kit.tint('fxPurple', 0.22 * (1 - smoothstep(FLICK + 0.02, FLICK + 0.08, q)));
    }
    // It tears up the ground it passes over: rubble thrown up and out, falling back to lie in heaps.
    for (const r of RUBBLE) {
      if (kit.once(r.name, r.at)) {
        const at = Math.max(TRENCH_FROM + 16, sphereX(r.at) - 40);
        for (let i = 0; i < 2; i++) {
          const side = i === 0 ? -1 : 1;
          kit.spawn({
            kind: 'pebble',
            life: 2_000,
            x: at + side * (4 + 8 * kit.random()),
            y: GROUND - 3,
            vx: side * (30 + 70 * kit.random()) + 70,
            vy: -(170 + 200 * kit.random()),
            gravity: 640,
            floor: GROUND,
            bounce: 0.38,
            scale0: 1.3 + 1.1 * kit.random(),
            scale1: 1.3,
            spin: 400 * side,
          });
        }
        kit.spawn({ kind: 'p02Dust', life: 1_500, x: at - 20, y: GROUND - 10, vx: 30, vy: -18, drag: 2, scale0: 1.6, scale1: 3.2 });
      }
    }

    // ── What it leaves: a straight trench from where it touched down far out of sight, glowing as it cools.
    const reach = Math.min(sx - 10, SPHERE_X1) - TRENCH_FROM;
    if (q > FLICK + 0.012 && reach > 1) {
      const fade = 1 - smoothstep(0.92, 0.965, q);
      kit.back('p02Trench', TRENCH_FROM, GROUND, 0, 1, fade, reach / 100);
      const heat = 1 - smoothstep(FLICK + TRAVEL, 0.93, q) * 0.75;
      kit.back('p02TrenchGlow', TRENCH_FROM, GROUND, 0, 1, heat * fade, reach / 100);
      // Smoke curls off its lips for a while.
      if (q > FLICK + TRAVEL && q < 0.77 && tick && kit.random() < 0.5) {
        kit.spawn({ kind: 'p02Dust', life: 1_600, x: TRENCH_FROM + 20 + 260 * kit.random(), y: GROUND - 6, vy: -12, scale0: 1, scale1: 2.2 });
      }
    }
    // Far off, out of sight, it hits something: the ground shudders a moment later.
    if (kit.once('far', FLICK + TRAVEL + 0.01)) kit.jolt(3);

    // ── Afterwards: it dusts off its hands, then sees how far the trench goes.
    if (kit.once('brush', 0.82)) kit.shout('パンパン', -44, -34, -8, 'fxWhite', 0.95, 800);
    if (kit.once('oops', 0.885)) kit.sweat();
    if (kit.once('oops2', 0.915)) kit.sweat();
    if (kit.once('dots', 0.89)) kit.shout('……', 44, -40, 0, 'fxWhite', 1, 1_300);

    return {
      mouth: b.brush > 0.3 ? [0, 0.6] : b.held > 0.3 ? [0, 0.35] : b.oops > 0.3 ? [0.18, 0] : b.peek > 0.4 ? [0.05, 0.5] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The void.
// ─────────────────────────────────────────────────────────────────────────────

/** The void breaks and the world comes back. */
const SHATTER = 0.86;
/** The frozen target, out to its right. */
const MARK_X = 62;
/** The sign, raised beside its face on the far side from the target. */
const SEAL = { x: -31, y: -16 };
/** The hand that pushes the blindfold up rests here, beside its face. */
const PUSH_REST = { x: 25, y: 12 };

const VOID = { lift: 0, down: 0, bare: 0, sign: 0, spread: 0, inside: 0, crack: 0, after: 0, float: 0, topple: 0 };

function voidBeats(q: number): typeof VOID {
  VOID.lift = smoothstep(0.075, 0.125, q);
  VOID.down = smoothstep(0.925, 0.96, q);
  VOID.bare = smoothstep(0.115, 0.13, q) * (1 - VOID.down);
  VOID.sign = smoothstep(0.165, 0.21, q) * (1 - smoothstep(SHATTER + 0.01, SHATTER + 0.05, q));
  VOID.spread = smoothstep(0.285, 0.36, q);
  VOID.inside = smoothstep(0.352, 0.362, q) * (1 - smoothstep(SHATTER - 0.002, SHATTER, q));
  VOID.crack = smoothstep(0.79, 0.85, q);
  VOID.after = smoothstep(SHATTER, SHATTER + 0.02, q);
  VOID.float = smoothstep(0.33, 0.42, q) * (1 - smoothstep(SHATTER, SHATTER + 0.025, q));
  VOID.topple = smoothstep(0.875, 0.915, q);
  return VOID;
}

const voidRealmShatter: SuperpowerDef = {
  title: 'Void Realm Shatter',
  costume: { body: 'schoolJacket' },
  ms: 8_000,
  pose(p, { q, e, k }) {
    const b = voidBeats(q);
    // The blindfold comes up: a beat of wide-open eyes, then cool, level, half-lidded.
    const reveal = bell(q, 0.12, 0.13, 0.15, 0.18);
    blend(p, wide, reveal * k);
    blend(p, halfLid, b.bare * (1 - reveal) * (1 - b.down) * k);
    p.gazeX = lerp(p.gazeX, 0.15, b.bare * k);
    p.gazeY = lerp(p.gazeY, 0, b.bare * k);
    // A small lift of the chin as it raises the sign.
    p.rot -= 3 * b.sign * (1 - b.after) * k;
    // Inside: floating serenely in the middle of it all, bobbing slowly.
    p.y -= (8 + 1.6 * Math.sin(e / 520)) * b.float * k;
    p.stretch += 0.03 * b.float * k;
    // A slow sidelong look at the frozen target, and back.
    p.gazeX = lerp(p.gazeX, 0.85, bell(q, 0.5, 0.55, 0.68, 0.73) * k);
    // Dropped back into the world: a bump as it lands.
    const land = bell(q, SHATTER + 0.012, SHATTER + 0.02, SHATTER + 0.03, SHATTER + 0.05);
    p.stretch -= 0.14 * land * k;
    p.y += 2 * land * k;
    // The blindfold back down, and a pleased little smile under it.
    blend(p, happy, b.down * k);
    p.blush *= 1 - b.float * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = voidBeats(q);
    const tick = kit.every(70);

    // ── The camera: close on the blindfold, medium for the sign, an insert on the
    // hand, a slow pull right back as the void takes everything, then a hard cut
    // to medium inside the white instant it breaks.
    if (q < 0.14) kit.camera(1.42, 2);
    else if (q < 0.215) kit.camera(0.96, 16);
    else if (q < 0.275) kit.camera(1.42, SEAL.x + 10, 0, -3);
    else if (q < SHATTER) {
      const back = smoothstep(0.275, 0.4, q);
      kit.camera(lerp(1.42, 0.6, back) + 0.06 * smoothstep(0.4, 0.84, q), lerp(SEAL.x + 10, 30, back));
    } else kit.camera(0.76, 40);
    if (kit.once('backCut', SHATTER)) kit.cut();
    kit.shake(1.1 * bell(q, 0.28, 0.33, 0.35, 0.37) + 0.9 * b.crack * (1 - b.after));

    // The world dims while the sign is held, before anything else happens.
    const dim = smoothstep(0.17, 0.27, q) * (1 - b.inside) * (1 - b.after);
    if (dim > 0.01) kit.back('veilDark', 0, -6, 0, 1, 0.55 * dim);

    // ── Inside: endless space, a vast black sun behind it, light streaming everywhere.
    if (b.inside > 0.01) {
      // A dome of space over the stage, soft at every edge; it drifts but never turns, so its stars stay above the ground.
      kit.back('p02VoidSky', 30 + 4 * Math.sin(e / 900), -10, 0, 1, b.inside);
      const flow = (e / 1_400) % 1;
      const sway = 3 * Math.sin(e / 700);
      kit.back(Math.floor(e / 90) % 2 === 0 ? 'p02StreamA' : 'p02StreamB', 0, -30, sway, 0.6 + 0.5 * flow, b.inside * (1 - flow));
      kit.back(Math.floor(e / 90) % 2 === 0 ? 'p02StreamB' : 'p02StreamA', 0, -30, -sway, 0.6 + 0.5 * ((flow + 0.5) % 1), b.inside * (1 - ((flow + 0.5) % 1)));
      // The black sun hangs behind and above it, like an eclipse over its head.
      kit.back('p02VoidSun', 0, -34, 0, 0.92 + 0.02 * Math.sin(e / 400), b.inside);
      // Now and then a streak of light crossing the dark, high up.
      if (tick && kit.random() < 0.18) {
        const side = kit.flip();
        kit.spawn({ kind: 'p02Streak', life: 450, x: 30 - side * 90, y: -110 + 80 * kit.random(), vx: side * 400, vy: 30, rot0: side > 0 ? 4 : 184, scale0: 1, scale1: 1 });
      }
    }
    // The cracks: they run across the dark from two points before it breaks.
    if (b.crack > 0.01 && b.inside > 0.01) {
      kit.front('voidCrack', 96, -70, 0, 0.8 + 1.4 * b.crack, b.crack);
      const second = smoothstep(0.815, 0.85, q);
      if (second > 0.01) kit.front('voidCrack', -60, 10, 150, 0.8 + 1.2 * second, second, -1);
    }
    // The darkness swells out of it and takes everything: drawn last behind, so it covers the world.
    if (b.spread > 0.01 && q < 0.37) kit.back('p02VoidShell', 0, -8, 0, 0.12 + 1.0 * b.spread * b.spread, 1);

    // ── The target: it stands there all along, frozen inside, and falls over afterwards.
    const markUp = smoothstep(0.14, 0.18, q);
    const fall = b.topple * b.topple * 84;
    const fallRad = (fall * Math.PI) / 180;
    // Tipped over at its foot: the drawing turns round its middle, so move it to keep the foot planted.
    const base = 26.4;
    const freeze = b.inside > 0.5 ? 0.5 * Math.sin(e / 23) : 0;
    const markX = MARK_X + base * Math.sin(fallRad) - kit.body.x + freeze;
    // It drops in from just above and settles; after it has fallen over it fades away.
    const markY = base - base * Math.cos(fallRad) - kit.body.y - 18 * (1 - markUp) * (1 - markUp);
    const markGone = 1 - smoothstep(0.94, 0.97, q);
    if (markUp > 0.01 && markGone > 0.01) {
      if (b.inside > 0.01) kit.front('p02Flood', markX, markY - 6, e / 7, 1.15 + 0.1 * Math.sin(e / 45), b.inside * smoothstep(0.37, 0.42, q));
      kit.front('sackDummy', markX, markY, fall, 0.86, markUp * markGone);
    }
    if (kit.once('markUp', 0.178)) kit.spawn({ kind: 'p02Dust', life: 600, x: MARK_X, y: GROUND - 6, vy: -10, scale0: 0.8, scale1: 1.6 });

    // ── The blindfold: pushed up off its eyes by one hand, and slid back down at the end.
    const at = eyesMid(kit);
    const up = b.lift * (1 - b.down);
    kit.back('p02Hair', 0, 0, 0, 1, 1 - smoothstep(0.945, 0.97, q));
    kit.front('p02Band', at.x, at.y - 17 * up, -4 * up, 1, 1 - smoothstep(0.945, 0.97, q), 1 - 0.36 * up);
    if (b.bare > 0.5 && b.down < 0.5) kit.eyes('fxCyan');
    if (kit.once('glint', 0.13)) {
      kit.spawn({ kind: 'glint', life: 500, x: at.x - 10, y: at.y - 6, scale0: 0.5, scale1: 1.6, spin: 90 });
      kit.spawn({ kind: 'glint', life: 500, x: at.x + 10, y: at.y - 6, scale0: 0.5, scale1: 1.6, spin: -90 });
    }
    // The hand that does it: up to the band, along with it, then away; and the same at the end.
    const reach = Math.max(bell(q, 0.05, 0.08, 0.13, 0.16), bell(q, 0.9, 0.925, 0.96, 0.98));
    const handY = lerp(at.y + 2, at.y - 15, b.lift * (1 - b.down)) + 4;
    kit.hand(lerp(PUSH_REST.x, at.x + 20, reach), lerp(PUSH_REST.y, handY, reach));

    // ── The sign: raised beside its face, held through it all, lowered after.
    if (b.sign > 0.01) {
      const lift = b.float * 8;
      kit.front('p02Seal', SEAL.x, SEAL.y + 12 * (1 - b.sign) - lift, -6, 1.7, b.sign);
    } else {
      kit.hand(-25, 12);
    }
    // In the insert, the air round the hand trembles.
    if (q > 0.215 && q < 0.275 && tick) {
      kit.spawn({ kind: 'p02Mote', life: 400, x: SEAL.x + 14 * kit.flip(), y: SEAL.y - 10 + 10 * kit.random(), vy: -20, scale0: 0.8, scale1: 0.2 });
    }

    // ── Lettering.
    if (kit.once('hush', 0.38)) kit.shout('シン…', -70, -96, -4, 'fxWhite', 1.8, 2_200);
    if (kit.once('crack', 0.795)) kit.shout('ピシッ', 70, -110, 10, 'fxWhite', 1.8, 900);

    // ── It breaks: a white instant, the shards fall, and the world is back.
    const white = bell(q, SHATTER - 0.001, SHATTER, SHATTER + 0.005, SHATTER + 0.01);
    kit.flash(white);
    if (white > 0.01) kit.front('veilWhite', 20, -10, 0, 1.6, white);
    if (kit.once('shatter', SHATTER)) {
      kit.jolt(6);
      kit.shout('パリンッ', -46, -52, -8, 'fxCyan', 1.4, 900);
      // The pieces fall away round the edges of the picture, clear of it.
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * TAU + 0.3 * kit.random();
        const far = 52 + 30 * kit.random();
        const sx = 26 + far * Math.cos(angle);
        const sy = -14 + far * 0.8 * Math.sin(angle);
        kit.spawn({
          kind: 'voidShard',
          life: 850,
          x: sx,
          y: sy,
          vx: 1.4 * (sx - 26),
          vy: -50 - 60 * kit.random(),
          gravity: 520,
          floor: GROUND,
          bounce: 0.3,
          scale0: 0.6 + 0.5 * kit.random(),
          scale1: 0.5,
          rot0: 360 * kit.random(),
          spin: 360 * kit.flip(),
        });
      }
    }
    if (kit.once('thud', 0.915)) {
      kit.jolt(3);
      kit.spawn({ kind: 'p02Dust', life: 500, x: MARK_X + 22, y: GROUND - 6, vx: 20, vy: -12, scale0: 1, scale1: 2.2 });
      kit.shout('バタン', MARK_X + 4, -26, 10, 'fxWhite', 1.05, 600);
    }

    const say = bell(q, 0.22, 0.23, 0.265, 0.275);
    return {
      mouth: say > 0.05 ? [0.24 * Math.abs(Math.sin(e / 65)) * say, 0] : b.down > 0.5 ? [0, 0.6] : b.inside > 0.5 ? [0, 0.3] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Black sparks.
// ─────────────────────────────────────────────────────────────────────────────

const SPARK_MS = 7_600;
/** The first punch lands. */
const HIT1 = 0.29;
/** The second, harder one. */
const HIT2 = 0.395;
/** Time starts again after the second and the bag is sent flying. */
const LAUNCH = 0.41;
/** Where the bag stands, and where the first punch shoves it to (its centre; it is 46 tall). */
const BAG_X0 = 54;
const BAG_X1 = 72;
const BAG_Y = GROUND - 23;

type Keys = readonly (readonly [number, number])[];

/** A value eased from key to key through the move. */
function track(q: number, keys: Keys): number {
  let prev = keys[0] as readonly [number, number];
  for (const key of keys) {
    if (q <= key[0]) return lerp(prev[1], key[1], smoothstep(prev[0], key[0], q));
    prev = key;
  }
  return prev[1];
}

// Where the body is: back for the wind-up, in for each punch, home again afterwards.
const SPARK_X: Keys = [[0, 0], [0.07, 0], [0.17, -6], [0.272, -6], [HIT1, 16], [0.31, 16], [0.345, 7], [0.378, 5], [HIT2, 34], [0.6, 34], [0.7, 0], [1, 0]];
const SPARK_ROT: Keys = [[0, 0], [0.07, -2], [0.17, -9], [0.272, -9], [HIT1, 11], [0.31, 11], [0.345, 2], [0.378, -7], [HIT2, 13], [0.6, 13], [0.7, 0], [1, 0]];
// The punching fist, from the body: up in guard, cocked low, driven out.
const FIST_X: Keys = [[0, 25], [0.07, 22], [0.17, 14], [0.272, 13], [HIT1, 31], [0.31, 31], [0.345, 20], [0.378, 7], [HIT2, 29], [0.62, 29], [0.7, 24], [1, 25]];
const FIST_Y: Keys = [[0, 12], [0.07, -1], [0.17, 17], [0.272, 17], [HIT1, -3], [0.31, -3], [0.345, 1], [0.378, 10], [HIT2, -3], [0.62, -3], [0.7, 4], [1, 12]];
const GUARD_X: Keys = [[0, -25], [0.07, -14], [0.272, -12], [HIT1, -22], [0.345, -14], [HIT2, -24], [0.7, -24], [1, -25]];
const GUARD_Y: Keys = [[0, 12], [0.07, -4], [0.272, -4], [HIT1, 6], [0.345, -4], [HIT2, 8], [0.7, 10], [1, 12]];

const BAG_BOUNCES: readonly string[] = ['bagLand1', 'bagLand2', 'bagLand3'];
const BAG_FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const BAG_TOSS = { x: BAG_X1, y: BAG_Y, vx: 115, vy: -300, gravity: 560, floor: GROUND - 11, bounce: 0.34, grip: 0.55, spin: 640 };

/** When time restarts after each hit: name, moment, where the contact was, how big. */
const RELEASES: readonly (readonly [string, number, number, number])[] = [
  ['release1', HIT1 + 0.012, BAG_X0 - 12, 0.7],
  ['release2', LAUNCH, BAG_X1 - 12, 1.3],
];
/** The bag dropped in at the start. */
const BAG_DROP = { x: BAG_X0, y: -130, vx: 0, vy: 0, gravity: 1_300, floor: BAG_Y, bounce: 0.25 };

const SPARK = { stance: 0, coil: 0, ink: 0, stop: 0, regroup: 0, wide: 0, after: 0, pump: 0, sting: 0 };

function sparkBeats(q: number): typeof SPARK {
  SPARK.stance = smoothstep(0.02, 0.07, q) * (1 - smoothstep(0.93, 0.99, q));
  SPARK.coil = bell(q, 0.07, 0.17, 0.26, 0.275);
  // The impact frames: an instant of white, then black and red.
  SPARK.ink = Math.max(bell(q, HIT1 + 0.0015, HIT1 + 0.002, HIT1 + 0.007, HIT1 + 0.0075), bell(q, HIT2 + 0.0015, HIT2 + 0.002, HIT2 + 0.01, HIT2 + 0.0105));
  // Everything held still on the hit.
  SPARK.stop = (q >= HIT1 && q < HIT1 + 0.012) || (q >= HIT2 && q < LAUNCH) ? 1 : 0;
  SPARK.regroup = bell(q, 0.31, 0.33, 0.37, 0.38);
  SPARK.wide = q >= LAUNCH && q < 0.7 ? 1 : 0;
  SPARK.after = smoothstep(0.7, 0.72, q);
  SPARK.pump = bell(q, 0.73, 0.75, 0.8, 0.82);
  SPARK.sting = bell(q, 0.82, 0.845, 0.94, 0.98);
  return SPARK;
}

const darkLightningPunches: SuperpowerDef = {
  title: 'Dark Lightning Punches',
  costume: { body: 'hoodie' },
  ms: SPARK_MS,
  pose(p, { q, e, k }) {
    const b = sparkBeats(q);
    // A fighter's stance, eyes hard on the target.
    blend(p, fierce, b.stance * (1 - b.sting) * (1 - b.pump) * k);
    p.gazeX = lerp(p.gazeX, 0.85, b.stance * (1 - b.after) * k);
    p.gazeY = lerp(p.gazeY, 0, b.stance * k);
    // Thrown about by the punches: back for the wind-up, in for each hit.
    p.x += track(q, SPARK_X) * k;
    p.rot += track(q, SPARK_ROT) * k;
    // Coiled: low, heavy, breathing; it shudders twice as the power gathers.
    p.stretch -= 0.12 * b.coil * k;
    p.pear += 0.22 * b.coil * k;
    p.y += 2 * b.coil * k;
    const shudder = Math.max(bell(q, 0.15, 0.16, 0.18, 0.19), bell(q, 0.23, 0.24, 0.26, 0.27));
    p.x += 1.3 * Math.sin(e / 15) * shudder * k;
    // Squashed flat against each hit, eyes wide.
    const hit = Math.max(bell(q, HIT1 - 0.004, HIT1, HIT1 + 0.012, HIT1 + 0.03), bell(q, HIT2 - 0.004, HIT2, LAUNCH, LAUNCH + 0.03));
    p.stretch -= 0.1 * hit * k;
    blend(p, wide, hit * 0.7 * k);
    // Between the two: a wolfish grin, dropping low for the next.
    p.y += 2 * b.regroup * k;
    // Afterwards: a fist pump, then the knuckles sting.
    blend(p, happy, b.pump * k);
    p.y -= 3 * b.pump * k;
    blend(p, squeeze, b.sting * k);
    p.x += 0.9 * Math.sin(e / 22) * b.sting * k;
    p.rot -= 5 * b.sting * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = sparkBeats(q);
    const tick = kit.every(70);
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;

    // ── The camera: medium, then in close on the wind-up, tight on each hit, a hard cut
    // inside the white flash to a wide shot as the bag is sent flying, and a slow
    // pull back in for the joke, on the same curve as the body walking home.
    if (q < 0.07) kit.camera(1, 28);
    else if (q < 0.272) kit.camera(lerp(1.05, 1.4, smoothstep(0.07, 0.26, q)), lerp(24, 10, smoothstep(0.07, 0.26, q)), 0, -5 * smoothstep(0.1, 0.25, q));
    else if (q < 0.378) kit.camera(1.15, 38);
    else if (q < LAUNCH) kit.camera(1.3, 52, 0, 4);
    else {
      // Centred just ahead of the body as it walks home, so it never slides out of the side.
      const home = smoothstep(0.6, 0.7, q);
      kit.camera(lerp(0.5, 0.95, home), track(q, SPARK_X) + lerp(70, 22, smoothstep(0.6, 0.67, q)));
    }
    if (kit.once('wideCut', LAUNCH)) kit.cut();
    kit.shake(1.2 * b.coil * smoothstep(0.1, 0.26, q));

    // Short pink hair, spiky.
    kit.back('p02PinkHair', 0, 0, 0, 1, 1 - smoothstep(0.945, 0.97, q));
    // The ground, a soft shadow for the wide shot; it fades as the camera comes back in.
    const ground = (q >= LAUNCH ? 1 : 0) * (1 - smoothstep(0.64, 0.72, q));
    if (ground > 0.01) kit.back('p02Ground', -bodyX, GROUND - bodyY, 0, 1, ground);

    // ── The impact frame: black, torn by red light from the point of contact.
    const contactX = (q < 0.35 ? BAG_X0 : BAG_X1) - 12;
    if (b.ink > 0.01) {
      kit.back('p02Impact', contactX - bodyX, -2 - bodyY, 0, 1, b.ink);
      kit.tint('fxBlack', 0.92 * b.ink);
    }
    const white = Math.max(
      bell(q, HIT1 - 0.0005, HIT1, HIT1 + 0.0015, HIT1 + 0.002),
      bell(q, HIT2 - 0.0005, HIT2, HIT2 + 0.0015, HIT2 + 0.002),
      // Time starts again: one more white frame, which hides the cut to the wide shot.
      bell(q, LAUNCH - 0.0005, LAUNCH, LAUNCH + 0.002, LAUNCH + 0.003),
    );
    kit.flash(white);
    if (white > 0.01) kit.front('veilWhite', contactX - bodyX, -bodyY, 0, 1.2, white);

    // ── The wind-up: focus lines close in, red flickers round the cocked fist.
    const focusOn = bell(q, 0.12, 0.2, 0.26, 0.272);
    if (focusOn > 0.01) kit.back(Math.floor(e / 80) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.15, 0.8 * focusOn);
    const fx = track(q, FIST_X);
    const fy = track(q, FIST_Y);
    if (b.coil > 0.4 && tick) {
      kit.spawn({ kind: kit.flip() > 0 ? 'p02BoltA' : 'p02BoltC', life: 110, x: fx, y: fy, rot0: 360 * kit.random(), scale0: 0.22, scale1: 0.32 });
      // Grit pulled in toward the fist.
      const angle = kit.random() * TAU;
      kit.spawn({ kind: 'pebble', life: 420, x: fx + 34 * Math.cos(angle), y: fy + 26 * Math.sin(angle), vx: -80 * Math.cos(angle), vy: -62 * Math.sin(angle), scale0: 1.5, scale1: 0.5, spin: 300 * kit.flip() });
    }
    if (kit.once('rumble', 0.15)) kit.shout('ゴゴゴ', -52, -44, -8, 'fxRed', 1.05, 1_400);

    // ── The sandbag: dropped in, shoved back by the first hit, sent flying by the second.
    let bagX = BAG_X0;
    let bagY = BAG_Y;
    let bagRot = 0;
    let squash = 1;
    if (q < HIT1) {
      // Dropped in from above; it lands with a thump and a little bounce.
      const f = tossAt(((q - 0.02) * SPARK_MS) / 1_000, BAG_DROP, BAG_FLIGHT);
      bagY = f.y;
    } else if (q < LAUNCH) {
      const t = ((q - HIT1 - 0.012) * SPARK_MS) / 1_000;
      bagX = q < HIT1 + 0.012 ? BAG_X0 : lerp(BAG_X0, BAG_X1, 1 - Math.exp(-t * 9));
      bagRot = q < HIT1 + 0.012 ? 0 : 16 * springAt(t, 1.6, 3.2) * Math.min(1, t * 20);
      if (b.stop) squash = 0.8;
    } else {
      const f = tossAt(((q - LAUNCH) * SPARK_MS) / 1_000, BAG_TOSS, BAG_FLIGHT);
      bagX = f.x;
      bagY = f.y;
      bagRot = f.rot;
      for (let i = 0; i < BAG_BOUNCES.length; i++) {
        if (f.bounces > i && kit.once(BAG_BOUNCES[i] as string, LAUNCH)) {
          kit.jolt(i === 0 ? 5 : 2);
          kit.spawn({ kind: 'p02Dust', life: 1_300, x: f.x - bodyX, y: GROUND - 8 - bodyY, vx: 30, vy: -14, drag: 2, scale0: 1.6 - 0.4 * i, scale1: 3 - 0.6 * i });
          if (i === 0) {
            kit.shout('ズザァッ', f.x - bodyX - 10, -80 - bodyY, 6, 'fxWhite', 2.2, 900);
            for (let j = 0; j < 5; j++) {
              kit.spawn({ kind: 'pebble', life: 2_000, x: f.x - bodyX, y: GROUND - 4 - bodyY, vx: -80 + 200 * kit.random(), vy: -(120 + 140 * kit.random()), gravity: 600, floor: GROUND - bodyY, bounce: 0.4, scale0: 1.8, scale1: 1.6, spin: 400 * kit.flip() });
            }
          }
        }
      }
      if (!f.resting && tick) kit.spawn({ kind: 'p02Dust', life: 600, x: f.x - bodyX, y: f.y - bodyY, scale0: 0.8, scale1: 1.6 });
    }
    if (kit.once('bagDown', 0.075)) {
      kit.jolt(2);
      kit.spawn({ kind: 'p02Dust', life: 700, x: BAG_X0 - bodyX, y: GROUND - 6, vx: 10, vy: -10, scale0: 0.9, scale1: 1.8 });
    }
    // It lies where it landed, and fades before the camera comes back in and leaves it behind.
    const bagGone = 1 - smoothstep(0.62, 0.67, q);
    if (q > 0.02 && bagGone > 0.01) {
      kit.front(b.ink > 0.5 ? 'p02BagInk' : 'p02Bag', bagX - bodyX + (squash < 1 ? 2 : 0), bagY - bodyY, bagRot + (squash < 1 ? 6 : 0), 1, bagGone, squash);
    }

    // ── The hits: black lightning, edged red, bursting from the fist and held while time stands still.
    if (b.stop) {
      const big = q >= HIT2 ? 1 : 0;
      const cx = contactX - bodyX;
      const cy = -2 - bodyY;
      kit.front('p02Burst', cx, cy, e / 3, big ? 1.25 : 0.85);
      for (let i = 0; i < 6; i++) {
        const angle = -170 + i * 64 + 9 * (i % 2);
        const kind = i % 3 === 0 ? 'p02BoltA' : i % 3 === 1 ? 'p02BoltB' : 'p02BoltC';
        kit.front(kind, cx, cy, angle, (big ? 1.5 : 0.9) + 0.25 * (i % 2), 1, Math.floor(e / 40) % 2 === 0 ? 1 : 0.92);
      }
    }
    if (kit.once('hit1', HIT1)) {
      kit.jolt(4);
      kit.shout('ドッ!', 20, -50, -10, 'fxRed', 1.5, 900);
    }
    if (kit.once('hit2', HIT2)) {
      kit.jolt(9);
      kit.shout('ドンッ!!', 6, -60, -10, 'fxRed', 2, 1_300);
    }
    // When time starts again the lightning flies apart, and a ring of red force spreads
    // out behind everything, so it never crosses the face.
    for (const [name, at, x, reach] of RELEASES) {
      const ring = (q - at) / (380 / SPARK_MS);
      if (ring >= 0 && ring < 1) kit.back('p02RedRing', x - bodyX, -2 - bodyY, 0, lerp(0.4, 1.2 + reach, 1 - (1 - ring) * (1 - ring)), 1 - ring * ring);
      if (kit.once(name, at)) {
        for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * TAU + 0.4;
          kit.spawn({ kind: i % 2 === 0 ? 'p02BoltA' : 'p02BoltB', life: 260, x: x - bodyX, y: -2 - bodyY, vx: 260 * reach * Math.cos(angle), vy: 260 * reach * Math.sin(angle), drag: 5, rot0: (angle * 180) / Math.PI, scale0: 0.7 * reach, scale1: 0.2 });
        }
      }
    }
    if (kit.once('crater', LAUNCH)) {
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'pebble', life: 2_200, x: BAG_X1 - bodyX - 6 + 12 * kit.random(), y: GROUND - 4 - bodyY, vx: 40 + 140 * kit.random(), vy: -(140 + 180 * kit.random()), gravity: 620, floor: GROUND - bodyY, bounce: 0.4, scale0: 1.6, scale1: 1.4, spin: 300 * kit.flip() });
      }
      kit.spawn({ kind: 'p02Dust', life: 900, x: BAG_X1 - bodyX, y: GROUND - 8 - bodyY, vx: 60, vy: -16, drag: 2, scale0: 1.4, scale1: 2.6 });
    }

    // ── The hands: guard up, fist cocked, driven home; afterwards a fist pump and a sting.
    const shake = 2.4 * Math.sin(e / 22) * b.sting;
    kit.hand(lerp(fx, 20, b.sting) + shake, lerp(fy - 16 * b.pump, 9, b.sting) + 1.6 * Math.sin(e / 30) * b.sting);
    kit.hand(track(q, GUARD_X), track(q, GUARD_Y));
    // Black crackle and smoke still on the knuckles afterwards.
    if (b.after > 0.5 && b.sting < 0.6 && tick && kit.random() < 0.5) {
      if (kit.random() < 0.5) kit.spawn({ kind: kit.flip() > 0 ? 'p02BoltB' : 'p02BoltC', life: 110, x: fx, y: fy - 16 * b.pump, rot0: 360 * kit.random(), scale0: 0.25, scale1: 0.32 });
      else kit.spawn({ kind: 'steamCurl', life: 700, x: fx, y: fy - 6 - 16 * b.pump, vy: -16, scale0: 0.5, scale1: 0.9 });
    }
    if (kit.once('sting', 0.85)) {
      kit.shout('ヒリヒリ', 34, -38, 8, 'fxRed', 1, 900);
      kit.tear();
    }

    return {
      mouth: b.stop ? [0.6, 0] : b.regroup > 0.3 || b.pump > 0.3 ? [0.2, 0.9] : b.sting > 0.3 ? [0.3, 0] : b.coil > 0.4 ? [0.12, 0] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The lean form.
// ─────────────────────────────────────────────────────────────────────────────

const SLIM_MS = 8_000;
/** It is knocked back into a stack of crates. */
const CRASH = 0.05;
/** The fat burns off in one burst of steam. */
const BURST = 0.3;

const SLIM = { knocked: 0, dazed: 0, strain: 0, burst: 0, haze: 0, lean: 0, dash: 0, cool: 0, hungry: 0, bite: 0, round: 0, content: 0 };

function slimBeats(q: number): typeof SLIM {
  SLIM.knocked = smoothstep(0.015, CRASH, q);
  SLIM.dazed = bell(q, CRASH, CRASH + 0.01, 0.13, 0.15);
  SLIM.strain = bell(q, 0.14, 0.17, BURST - 0.004, BURST);
  SLIM.burst = bell(q, BURST - 0.002, BURST, BURST + 0.02, BURST + 0.06);
  SLIM.haze = smoothstep(BURST - 0.01, BURST, q) * (1 - smoothstep(BURST + 0.02, 0.4, q));
  SLIM.lean = smoothstep(BURST - 0.002, BURST + 0.004, q) * (1 - smoothstep(0.835, 0.845, q));
  SLIM.dash = bell(q, 0.42, 0.425, 0.565, 0.575);
  SLIM.cool = bell(q, 0.575, 0.6, 0.69, 0.71);
  SLIM.hungry = bell(q, 0.7, 0.72, 0.8, 0.83);
  SLIM.bite = bell(q, 0.78, 0.8, 0.825, 0.84);
  SLIM.round = smoothstep(0.835, 0.845, q);
  SLIM.content = smoothstep(0.86, 0.9, q);
  return SLIM;
}

/** The lean form, measured from the middle of its glasses: the top of its head, its collar, its tie. */
const LEAN_TOP = 43;
const LEAN_COLLAR = 15;
const LEAN_TIE = 18;
/** Where it lands in the crates, knocked back from where it stood. */
const SLUMP_X = -36;
/** The blur: three hard stops far apart across the ground, a can struck at each, then home. */
const DASH_STOPS = [SLUMP_X, 80, -80, 30, 0] as const;
const DASH_FROM = 0.425;
/** How long the whole blur takes, as a share of the move. */
const DASH_SPAN = 0.15;
/** Each leg: a dart over its first 42% (about an eighth of a second), then a dead stop. */
const DART = 0.42;
const DASH_LEG = DASH_SPAN / (DASH_STOPS.length - 1);
/** When it arrives at stop `i` (1-based). */
const arriveAt = (i: number): number => DASH_FROM + DASH_LEG * (i - 1) + DASH_LEG * DART;
/** Which way it darted to reach stop `i`. */
const dashDir = (i: number): number => Math.sign((DASH_STOPS[i] as number) - (DASH_STOPS[i - 1] as number));
/** Three tins kicked up out of the smashed crates, and struck in mid-air at the three stops. */
const TINS = [1, 2, 3].map((i) => ({
  name: `tin${i}`,
  at: arriveAt(i),
  dir: dashDir(i),
  x: (DASH_STOPS[i] as number) + dashDir(i) * 27,
  y: -10,
  rot: 40 * i,
}));
const TIN_POS = { x: 0, y: 0 };
const TIN_FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const TIN_TOSS = { x: 0, y: 0, vx: 0, vy: -210, gravity: 620, floor: GROUND - 6, bounce: 0.4, grip: 0.6, spin: 0 };
/** When the tins are kicked up. */
const KICK = 0.385;
function dashX(q: number): number {
  const t = clamp((q - DASH_FROM) / DASH_SPAN, 0, 1) * (DASH_STOPS.length - 1);
  const leg = Math.min(DASH_STOPS.length - 2, Math.floor(t));
  const from = DASH_STOPS[leg] as number;
  const to = DASH_STOPS[leg + 1] as number;
  // Each leg is a fast dart and a dead stop.
  return lerp(from, to, smoothstep(0, DART, t - leg));
}

/** Where the body is: home, knocked back into the crates, then darting about and home again. */
function slimX(q: number): number {
  return q < 0.425 ? lerp(0, SLUMP_X, smoothstep(0.015, CRASH, q)) : dashX(q);
}

const leanFormDash: SuperpowerDef = {
  title: 'Lean Form Dash',
  ms: SLIM_MS,
  pose(p, { q, e, k }) {
    const b = slimBeats(q);
    const heavy = 1 - b.lean;
    // Round and heavy-set, calm behind glasses that catch the light.
    p.stretch -= 0.09 * heavy * k;
    p.pear += 0.32 * heavy * k;
    blend(p, halfLid, heavy * (1 - b.content) * (1 - b.dazed) * (1 - b.strain) * k);
    // Knocked back across the ground into the crates, spinning, and dumped there, dazed.
    p.x += slimX(q) * k;
    if (q > 0.015 && q < CRASH) p.rot -= 300 * b.knocked * k;
    const thump = bell(q, CRASH, CRASH + 0.004, CRASH + 0.01, CRASH + 0.03);
    p.stretch -= 0.22 * thump * k;
    blend(p, sad, b.dazed * k);
    p.rot += 8 * Math.sin(e / 180) * b.dazed * k;
    p.y += 3 * b.dazed * k;
    // The strain: burning it all off, shaking harder and harder.
    blend(p, squeeze, b.strain * k);
    const shake = 0.6 + 1.6 * smoothstep(0.14, BURST, q);
    p.x += shake * Math.sin(e / 18) * b.strain * k;
    // Pulses as it shrinks, in fits.
    p.stretch += 0.05 * Math.sin(e / 70) * b.strain * smoothstep(0.2, BURST, q) * k;
    p.y += 1.5 * b.strain * k;
    // Lean: tall, narrow, broad across the top, sharp-cornered.
    p.stretch += 0.34 * b.lean * k;
    p.pear -= 0.46 * b.lean * k;
    p.square = Math.max(p.square, 0.55 * b.lean * k);
    blend(p, fierce, b.lean * (1 - b.hungry) * k);
    // Sharp and narrow, not sleepy: long slits slanting down to the nose.
    const sharp = b.lean * (1 - b.hungry) * k;
    p.lid = lerp(p.lid, 0.3, sharp);
    p.open = lerp(p.open, 0.3, sharp);
    p.dash = lerp(p.dash, 0.55, sharp);
    p.w = lerp(p.w, 0.82, sharp);
    p.slant = lerp(p.slant, -24, sharp);
    // The blur.
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sign(dashX(q + 0.01) - dashX(q)), b.dash * k);
    p.gazeX = lerp(p.gazeX, -0.15, b.cool * k);
    // Hungry: the cool slips, eyes go to the bun.
    blend(p, sad, b.hungry * k);
    p.gazeX = lerp(p.gazeX, 0.6, b.hungry * k);
    p.gazeY = lerp(p.gazeY, 0.4, b.hungry * k);
    // Popped back round, a little rounder than before, very pleased.
    const pop = bell(q, 0.835, 0.845, 0.86, 0.9);
    p.stretch -= 0.2 * pop * k;
    blend(p, happy, b.content * k);
    p.y += 1.2 * b.content * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = slimBeats(q);
    const heavy = 1 - b.lean;
    const tick = kit.every(70);
    const end = 1 - smoothstep(0.92, 0.96, q);

    // ── The camera: medium on the crash, a slow push in on the strain, a hard cut
    // back inside the burst of steam, a slow pull out wide for the blur, and a slow
    // push back in for the cool pose and the bun.
    if (q < 0.14) kit.camera(0.85, -20);
    else if (q < BURST) kit.camera(lerp(1.2, 1.45, smoothstep(0.14, BURST, q)), SLUMP_X, 0, -3 * smoothstep(0.2, BURST, q));
    else if (q < 0.33) kit.camera(1.05, SLUMP_X);
    else if (q < 0.575) {
      const out = smoothstep(0.33, 0.42, q);
      kit.camera(lerp(1.05, 0.48, out), lerp(SLUMP_X, 0, out));
    } else {
      const back = smoothstep(0.575, 0.655, q);
      kit.camera(lerp(0.48, 1, back), lerp(0, 4, back));
    }
    if (kit.once('burstCut', BURST)) kit.cut();
    kit.shake(1.4 * b.strain * smoothstep(0.18, BURST, q));

    kit.grow(1.05 + 0.1 * b.lean);

    // ── The crates it was knocked into: smashed, they lie round it for the rest of it.
    if (q > CRASH - 0.002) kit.back('p02Rubble', SLUMP_X - 12 - kit.body.x, GROUND - kit.body.y, 0, 1, end);
    else kit.back('p02Crates', SLUMP_X - 22 - kit.body.x, GROUND - kit.body.y, 0, 1, 1);
    // The blow that sends it flying, from somewhere off to the right.
    if (kit.once('hit', 0.015)) {
      kit.jolt(4);
      kit.spawn({ kind: 'pingFlash', life: 220, x: 26, y: -4, scale0: 1.6, scale1: 2.6 });
      kit.shout('ドカッ', 34, -30, 10, 'fxOrange', 1.3, 600);
    }
    if (kit.once('crash', CRASH)) {
      kit.jolt(6);
      kit.shout('ドガッ', -44, -52, -10, 'fxOrange', 1.4, 900);
      for (let i = 0; i < 8; i++) {
        kit.spawn({
          kind: i % 3 === 0 ? 'pebble' : 'p02Plank',
          life: 2_600,
          x: -24 + 20 * kit.random(),
          y: GROUND - 20 - 16 * kit.random(),
          vx: -150 + 220 * kit.random(),
          vy: -(140 + 200 * kit.random()),
          gravity: 620,
          floor: GROUND,
          bounce: 0.35,
          scale0: 1.2 + 0.4 * kit.random(),
          scale1: 1.2,
          spin: 500 * kit.flip(),
        });
      }
      kit.spawn({ kind: 'p02Dust', life: 1_200, x: -16, y: GROUND - 10, vx: -20, vy: -10, drag: 2, scale0: 1.6, scale1: 3 });
    }
    // Dazed: stars round its head.
    if (b.dazed > 0.3) {
      for (let i = 0; i < 3; i++) {
        const angle = e / 240 + (i * TAU) / 3;
        kit.front('p02Star', 18 * Math.cos(angle), -30 + 5 * Math.sin(angle), e / 4, 1.1, b.dazed);
      }
    }

    // ── Glasses: glaring white while it is round and calm; clear once the eyes turn sharp.
    const at = eyesMid(kit);
    const glare = heavy * (1 - b.strain) * (1 - b.dazed);
    const askew = 14 * b.dazed;
    kit.front(glare > 0.5 ? 'roundSpecsGlare' : 'roundSpecs', at.x + 2 * b.dazed, at.y - 7.5 * b.lean + 3 * b.dazed, askew, 1 + 0.06 * b.lean, 1);
    // The lean form's own outline: black hair slicked back to a swept point, a stiff collar
    // standing out at the sides, a dark tie: the same shopkeeper, now dangerous.
    if (b.lean > 0.01) {
      const gy = at.y - 7.5 * b.lean;
      kit.back('p02Collar', 0, gy + LEAN_COLLAR, 0, 1, b.lean);
      kit.back('p02LeanHair', 0, gy - LEAN_TOP, 0, 1, b.lean);
      kit.front('p02Tie', 0, gy + LEAN_TIE, 0, 1, b.lean);
    }

    // ── The strain: heat, sweat, steam rising off it thicker and thicker.
    if (b.strain > 0.01) {
      kit.tint('fxOrange', 0.22 * b.strain * smoothstep(0.16, 0.26, q));
      kit.back('p02Heat', 0, -6, 0, 1 + 0.08 * Math.sin(e / 60), b.strain * smoothstep(0.16, 0.26, q));
      kit.hand(-28 + 1.5 * Math.sin(e / 19), 8);
      kit.hand(28 - 1.5 * Math.sin(e / 19), 8);
      if (tick) {
        kit.spawn({ kind: 'p02Steam', life: 1_100, x: -18 + 36 * kit.random(), y: -20, vx: 8 * kit.flip(), vy: -30 - 20 * kit.random(), scale0: 0.6, scale1: 1.5 });
        if (kit.random() < 0.3) kit.sweat();
      }
    } else if (b.dazed > 0.01 || q < CRASH) {
      kit.hand(-27, 12);
      kit.hand(27, 12);
    }
    if (kit.once('sizzle', 0.17)) kit.shout('ジュウウ…', -56, -40, -8, 'fxOrange', 1.05, 1_400);
    if (kit.once('sizzle2', 0.24)) kit.shout('ジュワッ', 28, -48, 8, 'fxOrange', 1.15, 1_000);

    // ── Burnt off: a burst of steam fills the picture; out of it, something tall and lean.
    kit.flash(0.5 * b.burst);
    // In front only for the instant of the change; then it drops behind, so the new shape shows through.
    if (b.haze > 0.01) {
      const veil = 1 - smoothstep(BURST + 0.004, BURST + 0.03, q);
      const spread = 1 + 0.5 * smoothstep(BURST, 0.4, q);
      if (veil > 0.01) kit.front('p02SteamCloud', 0, -10, e / 40, spread, b.haze * veil * 0.9);
      kit.back('p02SteamCloud', 0, -10, e / 40, spread, b.haze * (1 - veil) * 0.8);
    }
    if (kit.once('burst', BURST)) {
      kit.jolt(5);
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * TAU;
        kit.spawn({ kind: 'p02Steam', life: 900, x: 28 * Math.cos(angle), y: 24 * Math.sin(angle) - 8, vx: 120 * Math.cos(angle), vy: 90 * Math.sin(angle) - 20, drag: 2.5, scale0: 1.2, scale1: 2 });
      }
      kit.shout('シュウウッ', -50, -58, -8, 'fxWhite', 1.3, 1_000);
    }
    if (kit.once('glint', 0.37)) {
      kit.spawn({ kind: 'glint', life: 500, x: at.x + 13, y: at.y - 9, scale0: 0.5, scale1: 2, spin: 120 });
    }

    // ── Three tins kicked up out of the smashed crates; at each of three far-apart stops it
    // strikes one in mid-air, and the tin goes flying.
    if (kit.once('kick', KICK)) {
      kit.shout('カッ', SLUMP_X - 30 - kit.body.x, -56, -8, 'fxWhite', 1, 500);
      kit.spawn({ kind: 'p02Dust', life: 700, x: SLUMP_X - 12 - kit.body.x, y: GROUND - 8, vy: -14, scale0: 0.9, scale1: 1.8 });
    }
    if (q > KICK && q < 0.965) {
      for (const tin of TINS) {
        let tx: number;
        let ty: number;
        let tr: number;
        if (q < tin.at) {
          // Up out of the heap, arriving where it will be struck just as it gets there.
          const p = arcAt((q - KICK) / (tin.at - KICK), SLUMP_X - 12, GROUND - 8, tin.x, tin.y, 70, TIN_POS);
          tx = p.x;
          ty = p.y;
          tr = tin.rot + 300 * (q - KICK) * 10;
        } else {
          TIN_TOSS.x = tin.x;
          TIN_TOSS.y = tin.y;
          TIN_TOSS.vx = tin.dir * 260;
          TIN_TOSS.spin = tin.dir * 900;
          const f = tossAt(((q - tin.at) * SLIM_MS) / 1_000, TIN_TOSS, TIN_FLIGHT);
          tx = f.x;
          ty = f.y;
          tr = tin.rot + f.rot;
        }
        kit.front('p02Can', tx - kit.body.x, ty - kit.body.y, tr, 1.4, end);
        if (kit.once(tin.name, tin.at)) {
          kit.jolt(2.5);
          kit.spawn({ kind: 'pingFlash', life: 220, x: tin.x - kit.body.x, y: tin.y - kit.body.y, scale0: 1.6, scale1: 2.6 });
          kit.shout('カンッ', tin.x - kit.body.x + tin.dir * 6, tin.y - 36 - kit.body.y, 8 * tin.dir, 'fxWhite', 1.2, 500);
        }
      }
    }

    // ── The blur: a crisp lean afterimage left at each stop, a streak of light along each dart.
    if (b.dash > 0.01) {
      const t = clamp((q - DASH_FROM) / DASH_SPAN, 0, 1) * (DASH_STOPS.length - 1);
      const leg = Math.min(DASH_STOPS.length - 2, Math.floor(t));
      const frac = t - leg;
      const here = dashX(q);
      const from = (DASH_STOPS[leg] as number) - here;
      // The streak hangs only while it darts, and a beat after.
      const streak = 1 - smoothstep(DART, DART + 0.3, frac);
      if (streak > 0.01) kit.back('p02Swish', from / 2, -10, 0, 1, 0.9 * streak * b.dash, Math.abs(from) / 100);
      for (let j = 1; j <= 3; j++) {
        const left = DASH_FROM + DASH_LEG * j;
        const ghost = q >= left ? 0.75 * (1 - smoothstep(left, left + 0.05, q)) : 0;
        if (ghost > 0.01) kit.back('p02Ghost', (DASH_STOPS[j] as number) - here, -12, 0, 1, ghost * b.dash, -dashDir(j));
      }
      // Hands: the lead one out in a strike, the other drawn back.
      const dir = dashDir(leg + 1);
      kit.hand(dir * 25, -8);
      kit.hand(-dir * 19, 14);
      if (frac < DART && tick) kit.spawn({ kind: 'p02Dust', life: 500, x: -dir * 10, y: GROUND - 6, vx: -dir * 30, vy: -8, scale0: 0.7, scale1: 1.4 });
      if (kit.once('whoosh', DASH_FROM + 0.005)) kit.shout('シュッ', 60, -70, 10, 'fxWhite', 1.8, 600);
    }

    // ── Held still, cool: one hand loose at its side, the other pushes the glasses up with one finger.
    if (b.cool > 0.01) {
      const push = bell(q, 0.61, 0.63, 0.67, 0.69);
      kit.hand(-20, 22);
      if (push < 0.2) kit.hand(lerp(22, at.x + 2, push), lerp(22, at.y - 7.5 * b.lean + 12, push));
      else {
        const nudge = 1.4 * bell(q, 0.63, 0.64, 0.66, 0.67);
        // From the side of its face, one finger angled in to the bridge, the hand clear of the face.
        kit.front('p02Point', lerp(24, at.x + 13, push), lerp(22, at.y - 7.5 * b.lean + 12 - nudge, push), lerp(-15, -50, push), 1.3);
      }
      if (kit.once('coolGlint', 0.645)) {
        kit.spawn({ kind: 'glint', life: 420, x: at.x + 14, y: at.y - 16, scale0: 0.6, scale1: 2 });
        kit.shout('キラッ', 30, -58, 8, 'fxCyan', 1, 900);
      }
    } else if (b.lean > 0.5 && b.dash < 0.01 && b.hungry < 0.01) {
      // Standing out of the steam: hands loose and ready.
      kit.hand(-22, 18);
      kit.hand(22, 18);
    }

    // ── Hungry: a rumble, a bun, a bite.
    if (kit.once('rumble', 0.715)) kit.shout('グゥ〜', 26, -46, 8, 'fxOrange', 1.05, 1_300);
    const bunOut = smoothstep(0.72, 0.75, q);
    // What is left of the bun is finished off and gone before the end.
    const bunLeft = 1 - smoothstep(0.93, 0.965, q);
    if (bunOut > 0.01 && bunLeft > 0.01) {
      const toMouth = b.bite;
      const bx = lerp(26, 13, toMouth);
      const by = lerp(12, 14, toMouth);
      kit.put(q > 0.815 ? 'porkBunBit' : 'porkBun', bx, by, -8 + 8 * toMouth, 1.05 * (0.6 + 0.4 * bunLeft), bunLeft);
      kit.hand(bx + 7, by + 6);
      if (q > 0.86) kit.hand(bx - 9, by + 5);
    } else if (b.hungry > 0.01) {
      kit.hand(-20, 22);
      kit.hand(20, 14);
    }
    if (kit.once('bite', 0.815)) kit.shout('パクッ', -40, -30, -8, 'fxWhite', 1, 600);

    // ── And round again, with a pop.
    if (kit.once('pop', 0.84)) {
      kit.jolt(2);
      kit.shout('ポンッ', -42, -48, -10, 'fxPink', 1.35, 900);
      // A soft breath of steam off its sides and top (never down into the ground), shrinking away rather than going grey, and a few sparkles.
      for (let i = 0; i < 7; i++) {
        const angle = Math.PI * (1.05 + (0.9 * i) / 6) + 0.15 * (kit.random() - 0.5);
        kit.spawn({ kind: 'p02Steam', life: 420, x: 24 * Math.cos(angle), y: 24 * Math.sin(angle) - 2, vx: 80 * Math.cos(angle), vy: 80 * Math.sin(angle) - 10, drag: 4, scale0: 1.3, scale1: 0.3 });
      }
      for (let i = 0; i < 3; i++) {
        kit.spawn({ kind: 'glint', life: 420, x: -20 + 20 * i, y: -30 - 6 * (i % 2), scale0: 0.4, scale1: 1.1, spin: 90 * kit.flip() });
      }
    }
    if (b.content > 0.5 && kit.emotes.love && kit.once('yum', 0.93)) kit.spawn({ kind: 'heart', life: 900, x: 20, y: -28, vy: -14, scale0: 1, scale1: 1.4 });

    const chew = b.content > 0.3 ? ([0.14 * Math.abs(Math.sin(e / 110)), 0.4] as [number, number]) : null;
    return { mouth: b.strain > 0.4 ? [0.24, 0] : b.bite > 0.4 ? [0.85, 0] : b.dazed > 0.4 ? [0.2, 0] : chew, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// A shop fight: a sweet against a bullet, then a tin can.
// ─────────────────────────────────────────────────────────────────────────────

const SHOP_MS = 7_600;
/** The shot. */
const BANG = 0.3;
/** It spits. */
const SPIT = 0.44;
/** Sweet meets bullet. */
const CONTACT = 0.452;
/** The tin can leaves its hand, and lands on the goon's head. */
const THROW = 0.535;
const BONK = 0.585;
/** The counter's top, which hides the lower part of the body. */
const COUNTER_TOP = 15;
/** Where the goon stands (its centre) and where its gun's muzzle is. */
const GOON = { x: 86, y: GROUND - 21 };
const MUZZLE = { x: 50, y: 2 };
const MOUTH_AT = { x: 2, y: 11.6 };
/** Where the sweet meets the bullet, mid-air between them. */
const MEET_AT = { x: 30, y: 7 };

const SHOP = { unwrap: 0, suck: 0, walkIn: 0, aim: 0, tense: 0, shot: 0, slow: 0, spit: 0, stunned: 0, throwing: 0, ko: 0, lost: 0, again: 0, end: 0 };

function shopBeats(q: number): typeof SHOP {
  SHOP.unwrap = bell(q, 0.03, 0.05, 0.11, 0.13);
  SHOP.suck = smoothstep(0.12, 0.14, q) * (1 - smoothstep(SPIT - 0.004, SPIT, q));
  SHOP.walkIn = smoothstep(0.13, 0.19, q);
  SHOP.aim = smoothstep(0.19, 0.23, q) * (1 - smoothstep(BONK, BONK + 0.02, q));
  SHOP.tense = q >= 0.235 && q < BANG ? 1 : 0;
  SHOP.shot = q >= BANG && q < CONTACT ? 1 : 0;
  SHOP.slow = bell(q, BANG + 0.03, BANG + 0.05, SPIT, CONTACT);
  SHOP.spit = bell(q, SPIT - 0.006, SPIT, CONTACT + 0.01, CONTACT + 0.04);
  SHOP.stunned = bell(q, CONTACT + 0.01, CONTACT + 0.03, BONK, BONK + 0.01);
  SHOP.throwing = bell(q, 0.5, 0.52, THROW + 0.01, THROW + 0.04);
  SHOP.ko = smoothstep(BONK, BONK + 0.06, q);
  SHOP.lost = bell(q, 0.68, 0.71, 0.79, 0.82);
  SHOP.again = smoothstep(0.82, 0.86, q);
  SHOP.end = smoothstep(0.92, 0.96, q);
  return SHOP;
}

/** The bullet's path: from the muzzle toward its mouth, fast, then slowed almost to nothing near the meeting point. */
function bulletX(q: number): number {
  return lerp(lerp(MUZZLE.x, MEET_AT.x + 5, smoothstep(BANG, BANG + 0.035, q)), MEET_AT.x + 1.5, smoothstep(BANG + 0.035, CONTACT, q));
}

const CAN_FLIGHT = { x: 0, y: 0 };
const CAN_DROP = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const CAN_BOUNCE = { x: GOON.x - 8, y: GOON.y - 22, vx: 40, vy: -190, gravity: 600, floor: GROUND - 6, bounce: 0.45, grip: 0.6, spin: -720 };
const GUN_DROP = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const GUN_FALL = { x: MUZZLE.x + 10, y: MUZZLE.y, vx: 40, vy: -80, gravity: 620, floor: GROUND - 3, bounce: 0.35, grip: 0.5, spin: 500 };
const SWEET_DROP = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const SWEET_FALL = { x: MEET_AT.x, y: MEET_AT.y, vx: -30, vy: -60, gravity: 520, floor: COUNTER_TOP - 3, bounce: 0.5, grip: 0.8, spin: -400 };

const shopCounterShowdown: SuperpowerDef = {
  title: 'Shop Counter Showdown',
  costume: { head: 'cap' },
  ms: SHOP_MS,
  pose(p, { q, e, k }) {
    const b = shopBeats(q);
    // Straight-faced shopkeeper: flat, unbothered, the glasses doing the talking.
    blend(p, halfLid, (1 - b.lost) * (1 - b.end) * k);
    p.y += 0.6 * Math.sin(e / 400) * b.suck * k;
    // The gun comes up: not a flicker of fear.
    // The shot: only its eyes move, sliding across to the bullet.
    p.gazeX = lerp(p.gazeX, 0.95, Math.max(b.slow, b.spit, b.throwing) * k);
    p.gazeY = lerp(p.gazeY, 0.2, b.slow * k);
    blend(p, fierce, Math.max(b.slow, b.spit) * 0.7 * k);
    // The spit: a short forward nod.
    p.rot += 6 * b.spit * k;
    p.x += 1.5 * b.spit * k;
    // The throw: a flick from the shoulder.
    p.rot += 8 * b.throwing * k;
    // Looking down at the lost sweet, deflated.
    blend(p, sad, b.lost * k);
    p.gazeX = lerp(p.gazeX, 0.5, b.lost * k);
    p.gazeY = lerp(p.gazeY, 0.9, b.lost * k);
    p.stretch -= 0.05 * b.lost * k;
    p.pear += 0.15 * b.lost * k;
    // A new one: content again.
    blend(p, happy, smoothstep(0.88, 0.92, q) * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = shopBeats(q);
    const tick = kit.every(80);
    const fade = 1 - b.end;

    // ── The camera: the shopkeeper on its own for the sweet, then one framing that
    // holds the whole exchange, shop, shopkeeper and goon all in the picture,
    // leaning in only a touch through the slowed-down shot.
    const wide = smoothstep(0.12, 0.2, q);
    const lean = bell(q, 0.31, 0.37, 0.47, 0.53);
    kit.camera(lerp(0.88, 0.66, wide) + 0.05 * lean, lerp(10, 38, wide) - 4 * lean);

    // ── The shop: shelves of goods behind, a counter in front.
    kit.back('p02Shelf', -6, GROUND, 0, 1, fade);
    kit.front('p02Counter', 0, GROUND, 0, 1, fade);

    // Glasses, glaring blank except in the moments it actually looks.
    const at = eyesMid(kit);
    const looking = Math.max(b.slow, b.spit, b.throwing, b.lost);
    kit.front(looking > 0.4 ? 'roundSpecs' : 'roundSpecsGlare', at.x, at.y, 0, 1, 1);
    if (kit.once('glint', 0.26)) {
      kit.spawn({ kind: 'glint', life: 450, x: at.x + 14, y: at.y - 7, scale0: 0.5, scale1: 1.8, spin: 120 });
      kit.shout('キラッ', 24, -40, 8, 'fxCyan', 0.9, 700);
    }

    // A sweet unwrapped and popped in; hummed over.
    if (b.unwrap > 0.01) {
      const lift = smoothstep(0.09, 0.12, q);
      const sx = lerp(14, MOUTH_AT.x + 4, lift);
      const sy = lerp(COUNTER_TOP - 6, MOUTH_AT.y, lift);
      kit.front('sweetWrapped', sx, sy, -10 + 12 * Math.sin(e / 60) * (1 - lift), 1.2, b.unwrap);
      kit.hand(sx - 9, sy + 3);
      kit.hand(sx + 9, sy + 3);
    } else if (b.throwing > 0.01) {
      // Into the shelf under the counter, out with a tin can, and over it goes.
      const wind = smoothstep(0.5, 0.52, q);
      const release = smoothstep(THROW - 0.008, THROW, q);
      kit.hand(lerp(lerp(22, 14, wind), 34, release), lerp(lerp(COUNTER_TOP + 2, -12, wind), -6, release));
      if (q < THROW) kit.front('p02Can', lerp(22, 14, wind) + 2, lerp(COUNTER_TOP + 2, -12, wind) - 6, -20 * wind, 1.1);
      kit.hand(-24, COUNTER_TOP - 2);
    } else if (b.again > 0.01) {
      const lift = smoothstep(0.88, 0.92, q);
      const sx = lerp(16, MOUTH_AT.x + 4, lift);
      const sy = lerp(COUNTER_TOP - 6, MOUTH_AT.y, lift);
      if (q < 0.925) {
        kit.front('sweetWrapped', sx, sy, -10, 1.2);
        kit.hand(sx + 9, sy + 3);
      }
      kit.hand(-22, COUNTER_TOP - 2);
    } else {
      // Hands resting on the counter.
      kit.hand(-22, COUNTER_TOP - 2);
      kit.hand(22, COUNTER_TOP - 2);
    }
    if (kit.once('pop', 0.12)) kit.shout('ポイ', 22, -30, 8, 'fxPink', 0.95, 700);
    if (b.suck > 0.5 && q < 0.2 && tick && kit.random() < 0.15) kit.spawn({ kind: 'note', life: 1_000, x: -18, y: -24, vx: -6, vy: -12, scale0: 1.1, scale1: 1.4 });

    // ── The goon: in from the right, gun up; knocked out cold by a tin can.
    const goonX = lerp(GOON.x + 90, GOON.x, b.walkIn) - kit.body.x;
    const topple = b.ko;
    // Round as it is, it rolls back onto its back: it turns, and rolls a little way, but never sinks into the ground.
    const goonRot = 70 * topple * topple;
    const goonY = GOON.y - kit.body.y - 2 * Math.abs(Math.sin(e / 90)) * b.walkIn * (1 - smoothstep(0.17, 0.19, q));
    const goonDX = 12 * topple * topple;
    if (b.walkIn > 0.01) kit.front(q < BONK ? 'p02Goon' : 'p02GoonOut', goonX + goonDX, goonY, goonRot, 1, fade * smoothstep(0.13, 0.15, q));
    if (b.stunned > 0.3 && kit.once('gasp', CONTACT + 0.02)) {
      kit.shout('!?', GOON.x - 6, -40, 10, 'fxWhite', 1.4, 800);
      kit.spawn({ kind: 'drop', life: 700, x: GOON.x + 14, y: GOON.y - 14, vy: 14, scale0: 1, scale1: 1.1 });
    }
    // Its gun: raised, fired, and dropped when the can lands.
    if (b.walkIn > 0.5 && q < BONK) {
      const raise = b.aim;
      const kick = bell(q, BANG, BANG + 0.004, BANG + 0.012, BANG + 0.03);
      kit.front('p02Pistol', goonX - 22, lerp(goonY + 8, MUZZLE.y - kit.body.y + 1, raise) - 3 * kick, lerp(-50, 0, raise) + 14 * kick, 1.1);
    } else if (q >= BONK) {
      const f = tossAt(((q - BONK) * SHOP_MS) / 1_000, GUN_FALL, GUN_DROP);
      kit.front('p02Pistol', f.x - kit.body.x, f.y - kit.body.y, f.rot, 1.1, fade);
      if (f.bounces > 0 && kit.once('clatter', BONK)) kit.shout('カラン', f.x - 10, -10, 8, 'fxWhite', 0.9, 700);
    }
    if (kit.once('cock', 0.21)) kit.shout('チャキ', GOON.x - 18, -38, 8, 'fxWhite', 1, 700);

    // ── The shot: a flash at the muzzle, and the bullet, slowed almost to a stop as it nears its mouth.
    if (kit.once('bang', BANG)) {
      kit.jolt(3);
      kit.spawn({ kind: 'muzzleFlash', life: 160, x: MUZZLE.x - 4, y: MUZZLE.y, scale0: 1.8, scale1: 2.4 });
      kit.shout('パンッ', MUZZLE.x, -36, 10, 'fxOrange', 1.3, 700);
    }
    const bx = bulletX(q) - kit.body.x;
    const by = lerp(MUZZLE.y + 1, MEET_AT.y, smoothstep(BANG, CONTACT, q)) - kit.body.y;
    if (b.shot) {
      kit.front('speedTrail', bx + 4, by, 0, 1, 0.5 + 0.5 * (1 - b.slow));
      kit.front('bulletShot', bx, by, 180, 1.4);
    }
    // Slow time: focus lines round the two of them, nothing else moves.
    if (b.slow > 0.01) kit.back(Math.floor(e / 110) % 2 === 0 ? 'focusA' : 'focusB', 18, 4, 0, 1.2, 0.7 * b.slow);

    // ── The spit: the sweet shoots out and meets the bullet head on.
    const out = smoothstep(SPIT, CONTACT, q);
    if (q > SPIT && q < CONTACT) kit.front('sweetBall', lerp(MOUTH_AT.x + 4, MEET_AT.x - 2, out), lerp(MOUTH_AT.y, MEET_AT.y, out), 0, 1.6);
    if (kit.once('spit', SPIT)) kit.shout('プッ', -30, -30, -8, 'fxWhite', 1.1, 600);
    const ping = bell(q, CONTACT - 0.001, CONTACT, CONTACT + 0.008, CONTACT + 0.016);
    kit.flash(0.4 * ping);
    if (ping > 0.01) kit.front('pingFlash', MEET_AT.x, MEET_AT.y, 0, 1.6 + 0.6 * ping, ping);
    if (kit.once('ping', CONTACT)) {
      kit.jolt(2);
      kit.shout('キンッ!', 24, -44, 8, 'fxCyan', 1.6, 900);
      // The bullet glances off, up and away, spinning: nobody hurt.
      kit.spawn({ kind: 'bulletShot', life: 700, x: MEET_AT.x + 2, y: MEET_AT.y - 2, vx: 110, vy: -260, scale0: 1.4, scale1: 1.2, rot0: -60, spin: 1_100 });
      for (let i = 0; i < 5; i++) {
        const angle = -0.3 - i * 0.6;
        kit.spawn({ kind: 'spark', life: 300, x: MEET_AT.x, y: MEET_AT.y, vx: 90 * Math.cos(angle), vy: 90 * Math.sin(angle), drag: 3, scale0: 1, scale1: 0.2 });
      }
    }
    // The sweet drops onto the counter, bounces, and rolls to rest.
    if (q > CONTACT && q < 0.84) {
      const f = tossAt(((q - CONTACT) * SHOP_MS) / 1_000, SWEET_FALL, SWEET_DROP);
      kit.front('sweetBall', f.x, f.y, f.rot, 1.6, 1 - smoothstep(0.8, 0.84, q));
    }

    // ── The tin can: thrown in an arc, it lands on the goon's head, bounces off and clatters down.
    if (q >= THROW && q < BONK) {
      const k2 = smoothstep(THROW, BONK, q) * 0.6 + ((q - THROW) / (BONK - THROW)) * 0.4;
      const p = arcAt(k2, 36, -8, GOON.x - 8, GOON.y - 22, 30, CAN_FLIGHT);
      kit.front('p02Can', p.x - kit.body.x, p.y - kit.body.y, 900 * k2, 1.1);
    } else if (q >= BONK) {
      const f = tossAt(((q - BONK) * SHOP_MS) / 1_000, CAN_BOUNCE, CAN_DROP);
      kit.front('p02Can', f.x - kit.body.x, f.y - kit.body.y, f.rot, 1.1, fade);
    }
    if (kit.once('throw', THROW)) kit.shout('ヒュッ', 30, -36, 8, 'fxWhite', 0.95, 500);
    if (kit.once('bonk', BONK)) {
      kit.jolt(3);
      kit.spawn({ kind: 'pingFlash', life: 220, x: GOON.x - 8, y: GOON.y - 20, scale0: 1.4, scale1: 2.2 });
      kit.shout('ゴンッ', GOON.x - 20, -52, -8, 'fxOrange', 1.6, 900);
    }
    if (kit.once('thud', BONK + 0.06)) {
      kit.jolt(2);
      kit.spawn({ kind: 'p02Dust', life: 700, x: GOON.x + 20, y: GROUND - 6, vx: 20, vy: -10, scale0: 1, scale1: 2 });
    }
    // Knocked out cold: stars circling its head.
    if (b.ko > 0.5 && fade > 0.05) {
      for (let i = 0; i < 3; i++) {
        const angle = e / 260 + (i * TAU) / 3;
        kit.front('p02Star', GOON.x + 12 + 13 * Math.cos(angle) - kit.body.x, GOON.y - 20 + 4 * Math.sin(angle) - kit.body.y, e / 4, 1.1, fade);
      }
    }

    // ── The lost sweet: a sigh. Then another one out of the jar on the counter.
    if (kit.once('sigh', 0.72)) kit.spawn({ kind: 'puff', life: 900, x: 8, y: 12, vx: 10, vy: 4, scale0: 0.9, scale1: 1.4 });
    if (kit.once('sighWord', 0.73)) kit.shout('はぁ…', -44, -30, -6, 'fxWhite', 0.95, 1_100);

    const mouth: [number, number] | null = b.spit > 0.3 ? [0.4, 0] : b.suck > 0.5 && b.slow < 0.3 ? [0.1, 0] : q > 0.925 ? [0.1, 0.3] : null;
    return { mouth, head: null };
  },
};

export const SUPERPOWERS_02: Record<string, SuperpowerDef> = { twinOrbMerge, voidRealmShatter, darkLightningPunches, leanFormDash, shopCounterShowdown };
