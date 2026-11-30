/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Three moves from a band of monster hunters in an old, haunted land (a cursed
 * wind sealed in a palm, a purifying arrow, a great bone boomerang) and two
 * from a corps of swordsmen who hunt monsters by night (a charge wrapped in
 * fire, and a little sister who rides in a wooden box).
 *
 * Every beat is written in milliseconds of `e`, so the quick ones (a snap, a
 * dash, an impact frame) keep their real speed. Each move is directed in
 * shots: close for the wind-up, wide for the release and what it travels to,
 * a medium shot for the aftermath. The drawings are in ../sprites/superpowers/monster-hunters.ts.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, jitter, springAt, tossAt } from '../physics';
import { noise } from '../shape-kit';
import { clamp, lerp, smoothstep } from '../spring';
import { BOW_TIPS } from '../sprites/superpowers/monster-hunters';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
const GROUND = 26;

/** Eased with a little overshoot, for things that burst up and settle. */
const popOut = (t: number): number => {
  const u = clamp(t, 0, 1) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};
/** 0..1 between two times in milliseconds, unshaped. */
const span = (e: number, from: number, to: number): number => clamp((e - from) / (to - from), 0, 1);

/**
 * A repeating tick of its own for each strand of effects. `kit.every` is one
 * timer shared by the whole move, so two strands on it would starve each other.
 */
const ticks = new Map<string, number>();
function tick(kit: SuperKit, name: string, ms: number): boolean {
  if (!kit.live) return false;
  const bucket = Math.floor(kit.e / ms);
  if (ticks.get(name) === bucket) return false;
  ticks.set(name, bucket);
  return true;
}

/** Scratch for a flight worked out this frame. */
const FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const ARC = { x: 0, y: 0 };

// ── the cursed wind in the palm ──────────────────────────────────────────────

const VORTEX_MS = 8_000;
const vq = (ms: number): number => ms / VORTEX_MS;
/** Where the cursed palm is thrust: out to the left, which is its right hand as it faces us. */
const PALM_AT = { x: -45, y: -6 };
/** The bound fist held up in front of it, before and after. */
const FIST_AT = { x: -27, y: 8 };
/** Where the staff stands, in the world, and where the free hand grips it. */
const STAFF_X = 32;
const STAFF_GRIP_Y = -8;
/** The field it pulls in, in the world: a training dummy, a little tree, tufts of grass. */
const DUMMY_X = -124;
const TREE_X = -194;
const GRASS_X = [-62, -88, -110, -150, -168, -222, -240] as const;
const V_DRAW = 1_450;
const V_THRUST = 2_380;
const V_OPEN = 2_480;
const V_RIP = 3_250;
const V_GULP = 3_950;
const V_STRIP = 3_800;
const V_WASP = 3_600;
const V_NOTICE = 4_650;
const V_SHUT = 4_950;
const V_BOUND = 5_450;
const V_LEAF = 6_250;
const V_LAND = 6_900;
const STREAKS = 22;
const DEBRIS = 14;
const DEBRIS_KINDS = ['leafBit', 'pebble', 'p08StrawBit', 'leafBit', 'p08Grass', 'pebble', 'leafBit', 'p08StrawBit', 'pebble', 'leafBit', 'leafBit', 'p08Grass', 'pebble', 'leafBit'] as const;
/** Scratch: where the cursed hand is this frame, and one thing caught in the wind. */
const CURSED = { x: 0, y: 0 };
const BLOW = { x: 0, y: 0, ang: 0, speed: 0, u: 0 };

function cursedAt(e: number): void {
  const lift = smoothstep(150, 700, e);
  // A small draw back before the thrust, then out in a tenth of a second.
  const cock = bell(e, V_THRUST - 260, V_THRUST - 60, V_THRUST, V_THRUST + 40);
  const thrust = smoothstep(V_THRUST, V_OPEN, e);
  const back = smoothstep(V_SHUT, V_SHUT + 130, e);
  const lower = smoothstep(7_300, 7_700, e);
  const pull = bell(e, V_OPEN, V_OPEN + 300, V_SHUT - 100, V_SHUT);
  let x = lerp(-18, FIST_AT.x, lift) + 6 * cock;
  let y = lerp(14, FIST_AT.y, lift) + 2 * cock;
  x = lerp(x, PALM_AT.x, thrust);
  y = lerp(y, PALM_AT.y, thrust);
  x = lerp(x, FIST_AT.x, back);
  y = lerp(y, FIST_AT.y, back);
  // The arm shakes with the pull.
  CURSED.x = x + 1.3 * jitter(e, 3) * pull;
  CURSED.y = lerp(y, 12, lower) + 1.3 * jitter(e, 4) * pull;
}

/** Where wind line `i` is, spiralling in from far across the field to the palm at (px, py). False while it has not started. */
function windAt(i: number, e: number, px: number, py: number): boolean {
  const period = 620 + 320 * noise(i, 1);
  const since = e - V_OPEN - noise(i, 2) * period * 0.8;
  if (since < 0) return false;
  const u = (since % period) / period;
  const r0 = 130 + 110 * noise(i, 3);
  const th0 = Math.PI * (0.74 + 0.5 * noise(i, 4));
  const at = (v: number, out: { x: number; y: number }): void => {
    const r = r0 * (1 - v) ** 1.8;
    const th = th0 + 2.4 * v * v;
    const s = Math.sin(th);
    out.x = px + r * Math.cos(th);
    out.y = py + r * s * (s > 0 ? 0.18 : 0.55);
  };
  at(Math.max(0, u - 0.03), ARC);
  at(u, BLOW);
  BLOW.ang = Math.atan2(BLOW.y - ARC.y, BLOW.x - ARC.x) * DEG;
  BLOW.speed = Math.hypot(BLOW.x - ARC.x, BLOW.y - ARC.y) / (0.03 * period / 1_000);
  BLOW.u = u;
  return true;
}

/** Where piece of debris `i` is, torn off the ground and dragged into the palm. False while it has not started. */
function debrisAt(i: number, e: number, px: number, py: number, bodyX: number, bodyY: number, treeLean: number): boolean {
  const period = 1_050 + 520 * noise(i, 5);
  const since = e - V_OPEN - 250 - noise(i, 6) * period;
  if (since < 0) return false;
  const u = (since % period) / period;
  // A few come off the tree's crown while it still has leaves; the rest off the ground.
  const fromTree = i % 4 === 0 && e < V_STRIP + 300;
  const sx = fromTree ? TREE_X + 46 * Math.sin(treeLean / DEG) : -58 - 180 * noise(i, 7);
  const sy = fromTree ? GROUND - 46 * Math.cos(treeLean / DEG) : GROUND - 3;
  const at = (v: number, out: { x: number; y: number }): void => {
    const ease = v * v * (1.4 - 0.4 * v);
    out.x = lerp(sx - bodyX, px, ease);
    out.y = lerp(sy - bodyY, py, ease) - Math.sin(Math.PI * Math.min(1, v * 1.1)) * (12 + 18 * noise(i, 8));
  };
  at(Math.max(0, u - 0.03), ARC);
  at(u, BLOW);
  BLOW.ang = Math.atan2(BLOW.y - ARC.y, BLOW.x - ARC.x) * DEG;
  BLOW.speed = Math.hypot(BLOW.x - ARC.x, BLOW.y - ARC.y) / (0.03 * period / 1_000);
  BLOW.u = u;
  return true;
}

/** How far the wind bends things on the ground over: hard while it pulls, springing back after. */
function windLean(e: number, most: number): number {
  if (e < V_SHUT) return most * smoothstep(V_OPEN, V_OPEN + 500, e);
  return most * springAt((e - V_SHUT) / 1_000, 2.2, 3.2);
}

/**
 * The cursed wind. Its right hand is wrapped in dark cloth and bound with
 * prayer beads; a ringed staff stands beside it. Close on the bound fist: its
 * free hand draws the beads off with a rattle; a held breath, eyes narrowing.
 * It thrusts the palm out and the picture jumps back: across a whole field the
 * wind turns and pours into the black hole in its hand. Lines of wind spiral
 * in from far away and stretch as they speed up, grass and grit and leaves
 * are torn up and dragged in, a little tree bends double and is stripped bare,
 * a training dummy is ripped off its post and swallowed, while it braces,
 * leaning back, its feet sliding, the other hand clamping its wrist. Then
 * poison wasps come drifting in on the wind: it sees them, snaps the hand
 * shut (everything still in the air drops), winds the beads back on, and
 * stands panting. A last leaf flutters down and settles on its head.
 */
const palmWindVortex: SuperpowerDef = {
  title: 'Palm Wind Vortex',
  costume: { body: 'robe' },
  ms: VORTEX_MS,
  pose(p, { e, k }) {
    const look = bell(e, 150, 550, 2_000, 2_250);
    const ready = bell(e, 2_000, 2_200, V_THRUST, V_OPEN);
    const pull = bell(e, V_OPEN - 40, V_OPEN, V_SHUT - 200, V_SHUT);
    const strain = smoothstep(V_OPEN + 500, V_OPEN + 1_400, e);
    const alarm = bell(e, V_NOTICE - 80, V_NOTICE, V_SHUT + 250, V_SHUT + 500);
    const pant = bell(e, 5_500, 5_750, 7_300, 7_700);
    const upLook = bell(e, V_LAND - 100, V_LAND + 100, 7_400, 7_650);
    // Serious, looking down at the bound hand.
    blend(p, halfLid, 0.6 * look * k);
    blend(p, fierce, 0.5 * look * k);
    p.gazeX = lerp(p.gazeX, -0.6, look * k);
    p.gazeY = lerp(p.gazeY, 0.35, look * k);
    // The held breath: still, a little taller, eyes narrowed on the field.
    blend(p, fierce, ready * k);
    p.stretch += 0.05 * ready * k;
    p.gazeX = lerp(p.gazeX, -0.65, ready * k);
    p.gazeY = lerp(p.gazeY, 0, ready * k);
    // The pull: braced, leaning back away from the palm, shaking, dragged a little toward it.
    blend(p, fierce, pull * k);
    blend(p, squeeze, 0.5 * pull * strain * k);
    p.gazeX = lerp(p.gazeX, -0.9, pull * k);
    p.rot += (9 + 1.5 * jitter(e, 9)) * pull * k;
    p.x += (0.9 * jitter(e, 7) - 7 * smoothstep(V_OPEN, V_SHUT, e)) * pull * k;
    p.stretch -= 0.06 * pull * k;
    p.pear += 0.12 * pull * k;
    // The wasps: eyes wide and up.
    blend(p, round, alarm * k);
    p.gazeX = lerp(p.gazeX, -0.8, alarm * k);
    p.gazeY = lerp(p.gazeY, -0.5, alarm * k);
    p.y -= 3 * bell(e, V_NOTICE - 80, V_NOTICE, V_NOTICE + 150, V_NOTICE + 350) * k;
    // Panting, spent.
    blend(p, sad, pant * k);
    blend(p, halfLid, 0.7 * pant * k);
    p.gazeY = lerp(p.gazeY, 0.3, pant * k);
    p.y += (1.5 + 1.2 * Math.sin(e / 95)) * pant * k;
    p.stretch += 0.05 * Math.sin(e / 95) * pant * k;
    // A leaf on its head: eyes roll up to look at it.
    p.gazeY = lerp(p.gazeY, -0.85, upLook * k);
    p.gazeX = lerp(p.gazeX, 0.15, upLook * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const gone = 1 - smoothstep(7_300, 7_750, e);
    const on = smoothstep(0, 300, e) * gone;
    const open = e >= V_OPEN - 30 && e < V_SHUT;
    const pullOn = smoothstep(V_OPEN, V_OPEN + 450, e) * (e < V_SHUT ? 1 : 0);
    cursedAt(e);
    const px = CURSED.x;
    const py = CURSED.y;

    // ── the shots: close on the fist and the beads; wide on the field; medium for the wasps and after.
    if (e < V_OPEN) {
      const push = smoothstep(1_150, 2_350, e);
      kit.camera(lerp(1.1, 1.5, push), lerp(-8, -14, push), lerp(-8, -1, push));
    } else if (e < V_NOTICE) {
      kit.camera(0.5, -92 - 8 * span(e, V_OPEN, V_NOTICE), -8, -3 * smoothstep(V_OPEN, V_OPEN + 1_200, e));
    } else if (e < V_SHUT + 420) {
      kit.camera(0.74, -62, -16);
    } else kit.camera(0.98, -12, -8);
    kit.shake(1.1 * pullOn + 0.6 * bell(e, V_SHUT, V_SHUT + 20, V_SHUT + 120, V_SHUT + 300));

    // ── the world: the sky darkens round the void, the staff stands where it was planted.
    if (pullOn > 0.01) kit.back('p08VoidVeil', px, py, 0, 1.25, 0.8 * pullOn);
    if (on > 0.01) kit.back('monkStaff', STAFF_X - body.x, GROUND - body.y, 0, 1, on);

    // Grass along the field, combed over toward the palm. All of the field stands behind the body.
    // The field: it slips out of the picture as the camera pushes in on the hand, and is there again at the cut.
    const fieldOn = on * (1 - bell(e, 1_200, 1_700, V_OPEN - 60, V_OPEN));
    if (fieldOn > 0.01) {
      for (let i = 0; i < GRASS_X.length; i++) {
        const gx = GRASS_X[i] as number;
        const lean = windLean(e, 30 + 18 * (1 - (-gx - 60) / 180)) + 6 * jitter(e, 20 + i) * pullOn;
        kit.back('p08Grass', gx - body.x, GROUND - body.y, lean, 1.3, fieldOn);
      }
    }
    // The tree: bends double toward the palm and is stripped bare.
    const treeLean = windLean(e, 34) + 5 * jitter(e, 31) * pullOn;
    if (fieldOn > 0.01) kit.back(e < V_STRIP ? 'p08Tree' : 'p08TreeBare', TREE_X - body.x, GROUND - body.y, treeLean, 1.25, fieldOn);
    if (kit.once('strip', vq(V_STRIP))) {
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'leafBit', life: 700, x: TREE_X - body.x + 40 * Math.sin(treeLean / DEG) + 14 * kit.random(), y: GROUND - 52 + 14 * kit.random(), vx: 260 + 120 * kit.random(), vy: 30 * kit.flip(), scale0: 1.6, scale1: 0.6, spin: 600 * kit.flip() });
      }
    }

    // The dummy: it leans, skids, is ripped off the ground and spirals into the palm.
    if (fieldOn > 0.01 && e < V_GULP) {
      const lean = windLean(e, 22) + 7 * jitter(e, 41) * pullOn;
      const skid = 12 * smoothstep(V_OPEN + 200, V_RIP, e);
      const footX = DUMMY_X + skid - body.x;
      const footY = GROUND - body.y;
      if (e < V_RIP) kit.back('strawDummy', footX, footY, lean, 1.2, fieldOn);
      else {
        const f = span(e, V_RIP, V_GULP);
        const ease = f * f * (1.6 - 0.6 * f);
        const scale = 1.2 * (1 - 0.92 * ease ** 1.4);
        const rot = lean + 760 * ease;
        // Its middle flies on a rising spiral to the palm; turn it round its middle, not its foot.
        const cx = lerp(footX, px, ease) + 10 * Math.sin(Math.PI * 2 * f) * (1 - f);
        const cy = lerp(footY - 24, py, ease) - 34 * Math.sin(Math.PI * f) * (1 - 0.4 * f);
        const a = rot / DEG;
        kit.front('strawDummy', cx - 20 * scale * Math.sin(a), cy + 20 * scale * Math.cos(a), rot, scale, 1, 1 + 0.5 * Math.sin(Math.PI * f));
      }
    }
    if (kit.once('rip', vq(V_RIP))) {
      kit.shout('バキッ', DUMMY_X - body.x, -24, -8, 'paper', 1.6, 700);
      for (let i = 0; i < 5; i++) kit.spawn({ kind: 'p08StrawBit', life: 2_200, x: DUMMY_X + 10 - body.x, y: GROUND - 8 - body.y, vx: -60 + 120 * kit.random(), vy: -120 - 80 * kit.random(), gravity: 520, floor: GROUND - body.y, bounce: 0.3, spin: 400 * kit.flip(), scale0: 1.6, scale1: 1.4 });
    }
    if (kit.once('gulp', vq(V_GULP))) {
      kit.jolt(3);
      kit.shout('スポンッ', px + 6, py - 40, 8, 'paper', 1.6, 800);
      kit.spawn({ kind: 'smokePuff', life: 420, x: px, y: py, scale0: 0.4, scale1: 0.9 });
    }

    // Wind pouring in from across the whole field, spiralling and stretching as it speeds up.
    if (pullOn > 0.01) {
      for (let i = 0; i < STREAKS; i++) {
        if (!windAt(i, e, px, py)) continue;
        const near = Math.hypot(BLOW.x - px, BLOW.y - py);
        if (near < 9) continue;
        const op = smoothstep(0, 0.14, BLOW.u) * smoothstep(9, 22, near) * pullOn;
        kit.front('p08WindLine', BLOW.x, BLOW.y, BLOW.ang, 1.15, op, clamp(BLOW.speed / 240, 0.35, 2.8));
      }
      // Grit, grass and leaves torn up and dragged in, stretched along their flight.
      for (let i = 0; i < DEBRIS; i++) {
        if (!debrisAt(i, e, px, py, body.x, body.y, treeLean)) continue;
        const near = Math.hypot(BLOW.x - px, BLOW.y - py);
        if (near < 7) continue;
        const kind = DEBRIS_KINDS[i] ?? 'leafBit';
        const size = (kind === 'p08Grass' ? 0.8 : 1.6) * clamp(near / 34, 0.25, 1);
        kit.front(kind, BLOW.x, BLOW.y, BLOW.ang, size, smoothstep(0, 0.1, BLOW.u) * pullOn, clamp(1 + BLOW.speed / 320, 1, 2.6));
      }
      if (tick(kit, 'feet', 140)) kit.spawn({ kind: 'dust', life: 500, x: -14 + 6 * kit.random(), y: 24, vx: -40, vy: -6, scale0: 1, scale1: 2.2 });
    }

    // The void itself, spinning, over the open palm.
    if (open) {
      const grow = popOut(span(e, V_OPEN, V_OPEN + 380));
      const pulse = 1 + 0.05 * Math.sin(e / 35) + 0.12 * smoothstep(V_OPEN + 800, V_SHUT - 400, e);
      kit.front('p08Void', px - 7, py - 3, (e / 2.2) % 360, (0.25 + 0.75 * grow) * pulse * 1.12, 1);
    }
    // The cursed hand: bound, then bare, then open on the void, then bound again.
    const sealed = e < V_DRAW || e >= V_BOUND;
    const kind = open ? 'voidPalm' : sealed ? 'wrapHandSealed' : 'wrapHandBare';
    const thrustPop = open ? 1 + 0.3 * bell(e, V_OPEN - 30, V_OPEN, V_OPEN + 40, V_OPEN + 180) : 1;
    if (on > 0.01) kit.front(kind, px, py, open ? -10 : 0, (open ? 1.55 : 1.3) * thrustPop, on);

    // The free hand: on the staff, to the beads and drawing them off, clamping the wrist, winding them back on.
    const toFist = smoothstep(950, 1_350, e);
    const draw = smoothstep(V_DRAW, V_DRAW + 260, e);
    const brace = smoothstep(V_THRUST, V_OPEN + 160, e);
    const wind = span(e, V_SHUT + 150, V_BOUND);
    const home = smoothstep(6_600, 7_000, e);
    let hx = lerp(STAFF_X - body.x, px + 7, toFist);
    let hy = lerp(STAFF_GRIP_Y, py - 3, toFist);
    hx = lerp(hx, 24, draw);
    hy = lerp(hy, -20, draw);
    hx = lerp(hx, px + 14, brace);
    hy = lerp(hy, py + 9, brace);
    if (e >= V_SHUT + 150 && e < V_BOUND) {
      // Twice round the fist, winding the beads back on.
      const a = wind * Math.PI * 4;
      hx = px + 10 * Math.cos(a);
      hy = py + 7 * Math.sin(a);
    } else if (e >= V_BOUND) {
      hx = px + 10;
      hy = py;
    }
    hx = lerp(hx, STAFF_X - body.x, home);
    hy = lerp(hy, STAFF_GRIP_Y, home);
    if (on > 0.01) kit.hand(hx, hy);
    // The beads hang from the free hand while they are off, swinging; in the wind they stream toward the palm.
    if (e >= V_DRAW && e < V_BOUND) {
      const swing = 8 * Math.sin(e / 140) * (1 - pullOn) + 60 * pullOn;
      kit.front('beadLoop', hx, hy, swing, 1.15, 1 - 0.7 * smoothstep(V_BOUND - 300, V_BOUND, e));
    }
    if (kit.once('rattle', vq(V_DRAW))) kit.shout('ジャラッ', 8, -34, 8, 'paper', 1.2, 800);

    // The void opens: an impact frame, a blast of air, the roar.
    kit.flash(0.7 * bell(e, V_OPEN - 10, V_OPEN, V_OPEN + 30, V_OPEN + 60));
    if (kit.once('open', vq(V_OPEN))) {
      // Hidden by the impact frame: straight from the close-up to the whole field.
      kit.cut();
      kit.jolt(5);
      kit.spawn({ kind: 'shockRing', life: 420, x: px, y: py, scale0: 1.8, scale1: 0.2 });
      kit.shout('ゴォッ!', -60, -70, -8, 'fxPurple', 2.6, 1_100);
    }
    // Even the lettering is dragged in.
    if (kit.emotes.sfx && kit.once('suckText', vq(V_OPEN + 1_500))) {
      kit.spawn({ kind: 'sfx', text: 'ズズズズ…', tone: 'paper', life: 1_200, x: -180, y: 4, vx: (px + 180) / 1.2, vy: (py - 4) / 1.2, scale0: 2.2, scale1: 0.2, rot0: -10 });
    }

    // The wasps come drifting in on the wind; knocked back off the shut fist, they buzz round its head and away.
    if (e > V_WASP && e < 7_300) {
      for (let j = 0; j < 3; j++) {
        let wx: number;
        let wy: number;
        let flip = 1;
        if (e < V_SHUT) {
          const u = span(e, V_WASP + 150 * j, V_NOTICE + 250) ** 1.1 * 0.74;
          const sx = -236 + 30 * j - body.x;
          const sy = -80 + 26 * j - body.y;
          wx = lerp(sx, px, u) + 6 * Math.sin(e / 60 + j);
          wy = lerp(sy, py - 8, u) + 5 * Math.sin(e / 47 + 2 * j);
        } else {
          const a = ((e - V_SHUT) / 1_000) * (4.6 - 0.6 * j) + j * 2.1;
          const leave = smoothstep(6_500 + 150 * j, 7_200, e);
          wx = lerp(30 * Math.cos(a) + 4 * j, -150 - body.x, leave);
          wy = lerp(-38 - 6 * j + 10 * Math.sin(a), -80, leave);
          flip = Math.sin(a) > 0 || leave > 0.3 ? -1 : 1;
        }
        kit.front(Math.floor(e / 30 + j) % 2 === 0 ? 'hellWaspA' : 'hellWaspB', wx, wy, 8 * Math.sin(e / 70 + j), 1.4, 1, flip);
      }
      if (e < V_SHUT && tick(kit, 'buzz', 420)) kit.letter('ブーン', -120 - body.x + 40 * span(e, V_WASP, V_SHUT), -84, -8);
    }
    if (kit.once('notice', vq(V_NOTICE))) {
      if (kit.emotes.manga) kit.spawn({ kind: 'bang', life: 600, x: 16, y: -40, scale0: 1.2, scale1: 1.5 });
      kit.shout('はっ!', 22, -48, 10, 'paper', 1.3, 600);
    }
    // Snapped shut: the wind dies and everything still in the air drops.
    if (kit.once('shut', vq(V_SHUT))) {
      kit.jolt(4);
      kit.shout('バッ!', -74, -40, -12, 'paper', 1.6, 700);
      kit.spawn({ kind: 'puff', life: 420, x: PALM_AT.x, y: PALM_AT.y, vx: -30, scale0: 0.8, scale1: 1.8 });
      for (let i = 0; i < DEBRIS; i++) {
        if (!debrisAt(i, e - 20, PALM_AT.x, PALM_AT.y, body.x, body.y, 0)) continue;
        if (Math.hypot(BLOW.x - PALM_AT.x, BLOW.y - PALM_AT.y) < 14) continue;
        const kindDrop = DEBRIS_KINDS[i] ?? 'leafBit';
        kit.spawn({ kind: kindDrop, life: 2_400, x: BLOW.x, y: BLOW.y, vx: 0.15 * BLOW.speed * Math.cos(BLOW.ang / DEG), vy: -30, gravity: 480, floor: GROUND - body.y, bounce: 0.3, spin: 300 * kit.flip(), scale0: kindDrop === 'p08Grass' ? 0.8 : 1.5, scale1: kindDrop === 'p08Grass' ? 0.8 : 1.4 });
      }
    }
    if (kit.once('bound', vq(V_BOUND))) kit.shout('ギュッ', -50, -30, -8, 'paper', 1.2, 700);

    // Panting; a last leaf floats down and settles on its head.
    if (kit.once('sweat', vq(5_600))) kit.sweat();
    if (kit.once('pant', vq(5_800))) kit.letter('ハァ…ハァ…', 28, -42, 6);
    // It stays on its head after the staff has gone, and only shrinks away at the very end.
    const leafOn = 1 - smoothstep(7_820, VORTEX_MS, e);
    if (e > V_LEAF && leafOn > 0.01) {
      const f = span(e, V_LEAF, V_LAND);
      const lx = lerp(-4, 7, f) + 12 * Math.sin(f * Math.PI * 3) * (1 - f);
      const ly = lerp(-120, -27, f);
      kit.front('leafBit', lx, ly, 30 * Math.sin(f * Math.PI * 3) * (1 - f) - 20 * f, 1.6 * (0.3 + 0.7 * leafOn), Math.min(1, 2 * leafOn));
    }
    if (kit.once('pat', vq(V_LAND))) kit.letter('ぴと', 24, -40, 8);

    const pant = bell(e, 5_500, 5_750, 7_300, 7_700);
    return {
      mouth: pant > 0.05 ? [0.25 + 0.2 * Math.max(0, Math.sin(e / 95)), 0] : pullOn > 0.3 ? [0.18, 0] : null,
      head: null,
    };
  },
};

// ── the sacred arrow ─────────────────────────────────────────────────────────

const ARROW_MS = 7_600;
const aq = (ms: number): number => ms / ARROW_MS;
/** The cloud of miasma, in the world: far off to the right, a little above. */
const CLOUD = { x: 174, y: -18, scale: 2 };
/** The bow's grip is held at this height at full draw, so the nock sits at its cheek, under the eyes. */
const DRAW_Y = 1.5;
const A_RAISE = 1_300;
const A_DRAW = 1_950;
const A_FULL = 3_150;
const LOOSE = 3_850;
const A_FLIGHT = 380;
const A_HIT = LOOSE + A_FLIGHT;
const A_STOP = 90;
const A_LOWER = 5_300;
const A_TOSS = 5_500;
const A_CATCH = 6_350;
const ARROW_LEN = 47;
const BOW_SCALE = 1.04;
/** The draw aims a little up, at the cloud. */
const AIM = Math.atan2(CLOUD.y - DRAW_Y, CLOUD.x - 40) * DEG;
/** Scratch: the bow's grip, the arrow's nock, the aim and how far the bow is bent, this frame. */
const BOW = { gx: 0, gy: 0, nx: 0, ny: 0, aim: 0, drawn: false };

function bowAt(e: number): void {
  const raise = smoothstep(A_RAISE, A_DRAW - 50, e);
  const pull = smoothstep(A_DRAW, A_FULL, e);
  const lower = smoothstep(A_LOWER, A_LOWER + 500, e);
  const loosed = e >= LOOSE;
  // At rest by its side; raised overhead; drawn down and apart to full draw.
  let gx = lerp(27, 22, raise);
  let gy = lerp(0, -30, raise);
  // The nock, measured from the grip along the aim.
  let nl = lerp(-6, -18, raise);
  let nd = lerp(0, -2, raise);
  gx = lerp(gx, 38, pull);
  gy = lerp(gy, DRAW_Y + 2, pull);
  nl = lerp(nl, -48, pull);
  nd = lerp(nd, -2, pull);
  // Let go: the string flies home.
  if (loosed) {
    nl = -2;
    nd = 0;
  }
  gx = lerp(gx, 27, lower);
  gy = lerp(gy, 0, lower);
  const aim = (AIM * pull * (1 - lower)) / DEG;
  BOW.gx = gx;
  BOW.gy = gy;
  BOW.nx = gx + nl * Math.cos(aim) - nd * Math.sin(aim);
  BOW.ny = gy + nl * Math.sin(aim) + nd * Math.cos(aim);
  BOW.aim = aim * DEG;
  BOW.drawn = pull > 0.5 && !loosed;
}

/**
 * The purifying arrow. Wide: far off across the ground a dark purple cloud of
 * miasma glares with red eyes, the sky dark round it, and a small archer
 * stands at the other side with a longbow taller than itself. Close: calm,
 * half-lidded, it raises bow and arrow overhead and draws them down and apart
 * until the string is at its cheek; pink-white light gathers on the arrowhead.
 * Closer still: the eye, the glowing tip, a held breath. It looses, and the
 * picture jumps wide: the arrow flies the whole way across as a streak of
 * light wound in pink, strikes the heart of the cloud, a white frame, and the
 * cloud bursts into purifying light that clears the sky. It holds its finish,
 * lowers the bow; a small pink shard of a jewel comes twinkling back across
 * from where the cloud was, and it catches it, pleased.
 */
const purifyingLightArrow: SuperpowerDef = {
  title: 'Purifying Light Arrow',
  costume: { body: 'sailorTop', back: 'quiver' },
  ms: ARROW_MS,
  pose(p, { e, k }) {
    const calm = bell(e, 0, 400, A_DRAW, A_DRAW + 300);
    const aim = bell(e, A_DRAW, A_DRAW + 300, LOOSE, LOOSE + 60);
    const strain = bell(e, 3_400, 3_600, LOOSE, LOOSE + 20);
    const release = bell(e, LOOSE, LOOSE + 30, 4_500, 4_900);
    const finish = bell(e, 4_600, 4_900, A_TOSS, A_TOSS + 200);
    const watch = bell(e, A_TOSS, A_TOSS + 200, A_CATCH, A_CATCH + 100);
    const pleased = bell(e, A_CATCH, A_CATCH + 150, 7_100, 7_450);
    // Serene, eyes on the cloud.
    blend(p, halfLid, calm * k);
    p.gazeX = lerp(p.gazeX, 0.8, Math.max(calm, aim, finish) * k);
    // Full draw: narrowed, utterly still but for the faintest tremble, standing tall.
    blend(p, fierce, aim * k);
    p.stretch += 0.04 * aim * k;
    p.x += 0.35 * Math.sin(e / 19) * strain * k;
    // Loosed: eyes wide on the shot, a small recoil back.
    blend(p, wide, release * k);
    p.gazeX = lerp(p.gazeX, 1, release * k);
    p.x -= 2.5 * bell(e, LOOSE, LOOSE + 40, LOOSE + 200, LOOSE + 600) * k;
    // Holding the finish, calm again.
    blend(p, halfLid, 0.7 * finish * k);
    // The shard: watching it come.
    const f = span(e, A_TOSS, A_CATCH);
    blend(p, round, watch * k);
    p.gazeX = lerp(p.gazeX, lerp(1, -0.9, f), watch * k);
    p.gazeY = lerp(p.gazeY, -0.7 * Math.sin(Math.PI * Math.min(1, f * 1.2)) - 0.1, watch * k);
    // Caught: pleased.
    blend(p, happy, pleased * k);
    p.blush = lerp(p.blush, 0.8, pleased * k);
    p.rot -= 4 * pleased * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const out = smoothstep(0, 400, e);
    const gone = 1 - smoothstep(7_100, 7_550, e);
    bowAt(e);
    // Hit-stop: for a moment after the strike, the flight and the burst hold still.
    const te = e < A_HIT ? e : e < A_HIT + A_STOP ? A_HIT : e - A_STOP;
    const cx = CLOUD.x - body.x;
    const cy = CLOUD.y - body.y;

    // ── the shots: wide on the cloud; close on the draw; closer on the eye and tip; wide for the shot; medium after.
    // The push from the wide shot to the draw is slow and deliberate (a second), zoom and pan on one curve.
    if (e < A_FULL) {
      // It opens by drawing back to show the cloud, then pushes in.
      const open = smoothstep(0, 800, e);
      const push = smoothstep(900, 1_900, e);
      const z = Math.exp(lerp(lerp(Math.log(0.8), Math.log(0.46), open), Math.log(1.22), push)) * lerp(1, 1.1, span(e, 1_900, A_FULL));
      kit.camera(z, lerp(lerp(30, 86, open), 14, push), -16);
    } else if (e < LOOSE) kit.camera(lerp(1.4, 1.5, span(e, A_FULL, LOOSE)), 24, 2);
    else {
      // Cut wide at the loose (behind its flash); after the burst, a slow pull in to a medium shot.
      const settle = smoothstep(A_LOWER, A_LOWER + 800, e);
      kit.camera(Math.exp(lerp(Math.log(0.46), Math.log(0.92), settle)), lerp(86, 20, settle), -16);
    }

    // The cloud of miasma, roiling and glaring, the sky dark round it, until the arrow bursts it.
    const burst = span(te, A_HIT, A_HIT + 240);
    const clear = 1 - smoothstep(A_HIT + A_STOP, A_HIT + 900, e);
    if (clear > 0.01) kit.back('p08VoidVeil', cx, cy, 0, 0.62, 0.7 * clear * gone);
    const cloud = smoothstep(0, 400, e) * (1 - burst);
    if (cloud > 0.01) {
      const roil = Math.floor(e / 180) % 2 === 0;
      const swell = 1 + 0.04 * Math.sin(e / 160) + 0.45 * burst;
      kit.front(roil ? 'miasmaA' : 'miasmaB', cx + 2 * Math.sin(e / 400), cy + 2 * Math.cos(e / 330), 3 * Math.sin(e / 500), CLOUD.scale * swell, cloud);
      if (e < LOOSE && tick(kit, 'wisp', 260)) {
        kit.spawn({ kind: 'p08MiasmaWisp', life: 1_300, x: cx - 30 + 60 * kit.random(), y: cy - 14 + 30 * kit.random(), vx: -14 + 28 * kit.random(), vy: -12, scale0: 0.7, scale1: 1.2 });
      }
    }

    // The bow, the string and the arrow.
    const bowOn = out * gone;
    const tips = BOW.drawn ? BOW_TIPS.drawn : BOW_TIPS.rest;
    const a = BOW.aim / DEG;
    if (bowOn > 0.01) {
      kit.front(BOW.drawn ? 'yumiDrawn' : 'yumiRest', BOW.gx, BOW.gy, BOW.aim, BOW_SCALE, bowOn);
      // The string runs from each tip to the nock.
      for (let i = 0; i < 2; i++) {
        const tip = i === 0 ? tips.top : tips.bottom;
        const tx = BOW.gx + (tip.x * Math.cos(a) - tip.y * Math.sin(a)) * BOW_SCALE;
        const ty = BOW.gy + (tip.x * Math.sin(a) + tip.y * Math.cos(a)) * BOW_SCALE;
        const dx = BOW.nx - tx;
        const dy = BOW.ny - ty;
        kit.front('bowString', tx, ty, Math.atan2(dy, dx) * DEG, 1, bowOn, Math.hypot(dx, dy) / 50);
      }
    }
    // The arrow sits on the string until it is loosed; light gathers on its head.
    const tipX = BOW.nx + ARROW_LEN * Math.cos(a);
    const tipY = BOW.ny + ARROW_LEN * Math.sin(a);
    if (e < LOOSE && bowOn > 0.01) {
      kit.front('holyArrow', BOW.nx, BOW.ny, BOW.aim, 1, bowOn);
      const gather = smoothstep(2_300, 3_500, e);
      if (gather > 0.01) {
        const flick = Math.floor(e / 55) % 2 === 0 ? 1 : 0.88;
        kit.front('arrowAura', tipX, tipY, (e / 6) % 360, (0.3 + 0.95 * gather) * flick, gather);
        kit.tint('fxPink', 0.12 * gather);
        if (tick(kit, 'mote', 70)) {
          const r = kit.random() * Math.PI * 2;
          const d = 22 + 14 * kit.random();
          kit.spawn({ kind: 'glint', life: 320, x: tipX + d * Math.cos(r), y: tipY + d * Math.sin(r), vx: (-d * Math.cos(r)) / 0.32, vy: (-d * Math.sin(r)) / 0.32, scale0: 0.7, scale1: 0.2, spin: 200 });
        }
      }
    }
    if (kit.once('hum', aq(3_250))) kit.letter('キィィン…', -6, -40, -4);

    // Hands: the bow hand on the grip; the drawing hand on the nock, flung back at the loose, then out to catch.
    const flung = smoothstep(LOOSE, LOOSE + 70, e) * (1 - smoothstep(A_LOWER, A_LOWER + 400, e));
    const reach = smoothstep(A_CATCH - 500, A_CATCH - 100, e);
    const settle = smoothstep(A_CATCH + 300, A_CATCH + 700, e);
    let dx = e < LOOSE ? BOW.nx - 1 : -25;
    let dy = e < LOOSE ? BOW.ny : 12;
    dx = lerp(dx, -31, flung);
    dy = lerp(dy, -4, flung);
    dx = lerp(dx, -34, reach);
    dy = lerp(dy, -14, reach);
    dx = lerp(dx, -31, settle);
    dy = lerp(dy, 8, settle);
    if (bowOn > 0.3) {
      kit.hand(BOW.gx + 2, BOW.gy - 1);
      kit.hand(dx, dy);
    }

    // The loose: a twang, the shout, the streak of light the whole way across.
    // The loose: an impact frame, and behind it a hard cut from the eye to the whole field.
    kit.flash(0.8 * bell(e, LOOSE - 10, LOOSE, LOOSE + 30, LOOSE + 60));
    if (kit.once('loose', aq(LOOSE))) {
      kit.cut();
      kit.shout('当たれっ!', -40, -58, -10, 'fxPink', 2.2, 1_000);
      kit.letter('ビィン', 34, -52, 8);
      kit.spawn({ kind: 'shockRing', life: 260, x: tipX, y: tipY, scale0: 0.2, scale1: 0.8 });
    }
    const flight = span(te, LOOSE, A_HIT) ** 1.08;
    const trail = bell(e, LOOSE, LOOSE + 20, A_HIT + A_STOP + 250, A_HIT + A_STOP + 800);
    if (trail > 0.01) {
      const fx = BOW.gx + 6;
      const fy = DRAW_Y + 2 + Math.tan(AIM / DEG) * 6;
      const hx = lerp(tipX, cx, flight);
      const hy = lerp(tipY, cy, flight);
      const len = Math.hypot(hx - fx, hy - fy);
      const ang = Math.atan2(hy - fy, hx - fx) * DEG;
      const thin = 1.1 - 0.6 * smoothstep(A_HIT + A_STOP + 150, A_HIT + A_STOP + 800, e);
      kit.front('holyStreak', fx, fy, ang, thin * (0.9 + 0.1 * Math.sin(te / 20)), trail, len / 50);
      kit.front(Math.floor(te / 40) % 2 === 0 ? 'holySpiralA' : 'holySpiralB', fx, fy, ang, thin, trail, len / 50);
      if (flight < 1) {
        kit.front('holyArrow', hx - ARROW_LEN * Math.cos(ang / DEG), hy - ARROW_LEN * Math.sin(ang / DEG), ang, 1.2, 1);
        kit.front('arrowAura', hx, hy, (e / 4) % 360, 1.5, 1);
      }
    }

    // The strike: a white frame, a held instant, then the cloud bursts into purifying light.
    kit.flash(bell(e, A_HIT - 10, A_HIT, A_HIT + 40, A_HIT + 70));
    const white = bell(e, A_HIT - 10, A_HIT, A_HIT + 50, A_HIT + 110);
    if (white > 0.01) kit.front('veilWhite', cx - 60, cy, 0, 2.4, white);
    const flare = bell(e, A_HIT, A_HIT + 20, A_HIT + A_STOP + 300, A_HIT + A_STOP + 950);
    if (flare > 0.01) {
      const grow = span(e, A_HIT + A_STOP, A_HIT + A_STOP + 700) ** 0.6;
      kit.front('purifyFlare', cx, cy, (te / 12) % 360, 0.55 + 1.9 * grow, flare);
    }
    if (kit.once('hit', aq(A_HIT))) {
      kit.jolt(7);
      kit.shout('パァァッ!', cx - 40, cy - 62, 8, 'fxPink', 2.4, 1_300);
    }
    if (kit.once('burst', aq(A_HIT + A_STOP))) {
      kit.spawn({ kind: 'shockRing', life: 700, x: cx, y: cy, scale0: 0.5, scale1: 4 });
      for (let i = 0; i < 12; i++) {
        const r = (i / 12) * Math.PI * 2 + 0.3;
        const pink = i % 3 === 0;
        kit.spawn({ kind: pink ? 'p08MiasmaWisp' : 'glint', life: pink ? 600 : 1_400, x: cx + 14 * Math.cos(r), y: cy + 14 * Math.sin(r), vx: 260 * Math.cos(r), vy: 220 * Math.sin(r), drag: 3, scale0: pink ? 1.4 : 1.8, scale1: pink ? 0.3 : 0.5, spin: 200 });
      }
    }
    // Sparkles drifting down through the clean air where the cloud was.
    if (e > A_HIT + 400 && e < 5_600 && tick(kit, 'sparkle', 90)) {
      kit.spawn({ kind: 'glint', life: 1_300, x: cx - 50 + 100 * kit.random(), y: cy - 40 + 50 * kit.random(), vy: 22, wobble: 6, wobbleRate: 3, scale0: 1.3, scale1: 0.4, spin: 120 });
    }

    // The shard: it glints where the cloud was, comes twinkling back across in a long arc, and is caught.
    const shardOn = smoothstep(A_HIT + 700, A_HIT + 800, e) * gone;
    if (shardOn > 0.01) {
      const caught = e >= A_CATCH;
      const f = span(e, A_TOSS, A_CATCH);
      arcAt(f, cx, cy, dx + 2, dy - 5, 70, ARC);
      const sx = caught ? dx + 1 : ARC.x;
      const sy = caught ? dy - 5 : ARC.y + (f === 0 ? 2 * Math.sin(e / 160) : 0);
      kit.front('jewelShard', sx, sy, caught ? -10 : (e / 2) % 360, 1.6, shardOn);
      if (tick(kit, 'shard', caught ? 450 : 160)) kit.spawn({ kind: 'glint', life: 420, x: sx + 3, y: sy - 3, scale0: 0.6, scale1: 1.3, spin: 90 });
    }
    if (kit.once('catch', aq(A_CATCH))) kit.letter('パシッ', 30, -30, 8);
    if (kit.once('glow', aq(6_650)) && kit.emotes.love) kit.spawn({ kind: 'heart', life: 900, x: 12, y: -30, vy: -16, scale0: 0.8, scale1: 1.1 });

    return { mouth: e > A_CATCH + 100 && e < 7_200 ? [0.1, 0.8] : e > LOOSE && e < LOOSE + 450 ? [0.45, 0] : null, head: null };
  },
};

// ── the bone boomerang ───────────────────────────────────────────────────────

const BOOM_MS = 8_400;
const bq = (ms: number): number => ms / BOOM_MS;
/** The little cat, sitting in the world to its left. */
const CAT_X = -50;
/** The targets it cuts through, in the world: a straw post near, a great boulder far. */
const POST_X = 98;
const POST_Y = GROUND - 22;
const ROCK_X = 188;
const ROCK_SCALE = 1.35;
const ROCK_Y = GROUND - 16.4 * ROCK_SCALE;
const B_HAUL = 600;
const B_COIL = 1_450;
const B_WHIP = 2_750;
const B_THROW = 2_880;
const B_FLY = 2_500;
const B_STOP = 70;
const B_CATCH_STOP = 90;
/** The loop it flies, as `u` runs 0..1: out low through the targets, round the far end, home high. */
const LOOP = { cx: 116, rx: 100, y: -14, low: 26, high: 44 };
function loopAt(u: number, out: { x: number; y: number }): void {
  const phi = Math.PI * 2 * (u + 0.1 * Math.sin(Math.PI * 2 * u));
  const s = Math.sin(phi);
  out.x = LOOP.cx - LOOP.rx * Math.cos(phi);
  out.y = LOOP.y + (s > 0 ? LOOP.low : LOOP.high) * s;
}
/** The moment in the loop when it crosses world x, on its way out. */
function crossing(x: number): number {
  let lo = 0;
  let hi = 0.5;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    loopAt(mid, ARC);
    if (ARC.x < x) lo = mid;
    else hi = mid;
  }
  return lo;
}
const B_HIT1 = B_THROW + crossing(POST_X) * B_FLY;
const B_HIT2 = B_THROW + crossing(ROCK_X) * B_FLY + B_STOP;
const B_CATCH = B_THROW + B_FLY + 2 * B_STOP;
/** How far through the loop it is: it hangs for a moment at each thing it cuts through. */
function loopU(e: number): number {
  let t = e - B_THROW;
  if (e > B_HIT1) t -= Math.min(e - B_HIT1, B_STOP);
  if (e > B_HIT2) t -= Math.min(e - B_HIT2, B_STOP);
  return clamp(t / B_FLY, 0, 1);
}
/** Where it is held at the moment of the catch, measured from the body. */
const CATCH_AT = { x: 8, y: -36 };
/** Scratch: where the boomerang is, how it is turned, and whether it is behind the body. */
const BONE = { x: 0, y: 0, rot: 0, scale: 1, behind: true, flying: false };

function boneAt(e: number, bodyX: number, bodyY: number): void {
  BONE.flying = false;
  BONE.scale = 1;
  if (e < B_THROW) {
    // Slung on its back; hauled up over its shoulder; drawn far back behind it; whipped round over its head.
    const lift = smoothstep(B_HAUL, B_HAUL + 650, e);
    const coil = smoothstep(B_COIL, B_WHIP - 150, e);
    let x = lerp(0, 8, lift);
    let y = lerp(-10, -40, lift);
    let rot = lerp(-10, -18, lift);
    x = lerp(x, -34, coil);
    y = lerp(y, -30, coil);
    rot = lerp(rot, -62, coil);
    const swing = span(e, B_WHIP, B_THROW) ** 1.6;
    arcAt(swing, x, y, 24, -16, 20, ARC);
    BONE.x = swing > 0 ? ARC.x : x;
    BONE.y = swing > 0 ? ARC.y : y;
    BONE.rot = lerp(rot, 40, swing);
    BONE.behind = swing < 0.4;
    return;
  }
  if (e < B_CATCH) {
    const u = loopU(e);
    loopAt(u, ARC);
    BONE.flying = true;
    BONE.behind = false;
    // It comes home to where the hands wait for it.
    const home = smoothstep(0.8, 1, u);
    BONE.x = lerp(ARC.x - bodyX, CATCH_AT.x, home);
    BONE.y = lerp(ARC.y - bodyY, CATCH_AT.y, home);
    BONE.rot = 40 + u * 2_120;
    BONE.scale = 1 - 0.18 * Math.sin(Math.PI * u);
    return;
  }
  // Caught, held up in both hands; the cat climbs on; then slung back over its back.
  const sling = smoothstep(7_500, 7_900, e);
  BONE.behind = sling > 0.5;
  BONE.x = lerp(CATCH_AT.x, 0, sling);
  BONE.y = lerp(CATCH_AT.y + 4 * smoothstep(B_CATCH, B_CATCH + 500, e), -10, sling);
  BONE.rot = lerp(2_160, 2_150, sling);
}

/**
 * The great bone boomerang. A boomerang twice as wide as itself is slung on
 * its back; a little cream cat with two tails sits watching. It hauls the
 * boomerang over its shoulder, draws it far back with its whole body, holds,
 * and whips it round over its head. The picture jumps wide: the boomerang
 * whirls away low over the ground, cuts a straw post clean in two, cuts a
 * great boulder in two (it hangs for an instant at each), swings round the far
 * end and comes whirling home high. It catches it; the weight shoves it
 * skidding back right into the cat, who flattens. Then the cat hops up onto
 * the boomerang it is holding, and it slings the lot back over its shoulder.
 */
const giantBoneBoomerang: SuperpowerDef = {
  title: 'Giant Bone Boomerang',
  costume: { body: 'leatherJacket' },
  ms: BOOM_MS,
  pose(p, { e, k }) {
    const haul = bell(e, B_HAUL, B_HAUL + 200, B_HAUL + 650, B_HAUL + 850);
    const coil = bell(e, B_COIL, B_COIL + 700, B_WHIP - 20, B_WHIP + 40);
    const whip = bell(e, B_WHIP, B_THROW - 30, B_THROW + 250, B_THROW + 700);
    const watch = bell(e, B_THROW + 300, B_THROW + 600, B_CATCH - 500, B_CATCH - 300);
    const ready = bell(e, B_CATCH - 600, B_CATCH - 400, B_CATCH, B_CATCH + 20);
    const after = bell(e, B_CATCH + 900, B_CATCH + 1_200, 7_900, 8_300);
    // Hit-stop at the catch: the body holds still for an instant, then is shoved.
    const ct = e < B_CATCH ? 0 : Math.max(0, e - B_CATCH - B_CATCH_STOP) / 1_000;
    const caught = e >= B_CATCH ? 1 : 0;
    // Hauling it up: stretched tall.
    p.stretch += 0.07 * haul * k;
    p.gazeY = lerp(p.gazeY, -0.6, haul * k);
    // The coil: twisted round and back, low, fierce, trembling at the end.
    blend(p, fierce, Math.max(coil, whip) * k);
    p.rot -= 16 * coil * k;
    p.x -= 7 * coil * k;
    p.y += 3 * coil * k;
    p.stretch -= 0.09 * coil * k;
    p.x += 0.7 * Math.sin(e / 22) * smoothstep(B_WHIP - 500, B_WHIP - 100, e) * coil * k;
    p.gazeX = lerp(p.gazeX, 0.8, coil * k);
    // The throw: whipped round the other way, stretched out after it.
    p.rot += 20 * whip * k;
    p.x += 7 * whip * k;
    p.stretch += 0.1 * whip * k;
    p.gazeX = lerp(p.gazeX, 1, whip * k);
    p.gazeY = lerp(p.gazeY, -0.3, whip * k);
    // Watching it fly, then bracing for it.
    p.gazeX = lerp(p.gazeX, 1, watch * k);
    blend(p, wide, ready * k);
    p.gazeX = lerp(p.gazeX, 0.7, ready * k);
    p.gazeY = lerp(p.gazeY, -0.4, ready * k);
    p.stretch -= 0.05 * ready * k;
    // Caught: shoved skidding back to the left, squashed, rocking back upright.
    blend(p, squeeze, caught * bell(e, B_CATCH, B_CATCH + 20, B_CATCH + 400, B_CATCH + 700) * k);
    p.x -= caught * 20 * (1 - springAt(ct, 1.1, 4.5)) * (1 - smoothstep(7_900, 8_350, e)) * k;
    p.rot -= caught * 12 * Math.max(0, springAt(ct, 1.6, 3.5)) * (ct > 0 ? 1 : 0) * k;
    p.stretch -= caught * 0.16 * Math.max(0, springAt(ct, 2.4, 5)) * k;
    // Afterwards: pleased, a bit puffed.
    blend(p, happy, after * k);
    p.y += 1.2 * Math.sin(e / 110) * after * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const shrinkAway = 1 - smoothstep(7_950, 8_350, e);
    const on = popOut(span(e, 0, 400)) * shrinkAway;
    boneAt(e, body.x, body.y);

    // ── the shots: medium on the haul and the coil, pushing in; wide for the flight; medium-wide for the catch.
    // A hard cut to the wide shot at the throw (behind its impact frame); slow pulls in after that.
    if (e < B_THROW) kit.camera(lerp(0.9, 1.12, smoothstep(B_COIL, B_WHIP, e)), lerp(-14, -10, smoothstep(B_COIL, B_WHIP, e)), -14);
    else if (e < B_CATCH + 700) {
      const back = smoothstep(B_CATCH - 900, B_CATCH - 150, e);
      kit.camera(Math.exp(lerp(Math.log(0.43), Math.log(0.66), back)), lerp(88, 26, back), -16);
    } else {
      const after = smoothstep(B_CATCH + 700, B_CATCH + 1_400, e);
      kit.camera(Math.exp(lerp(Math.log(0.66), Math.log(0.92), after)), lerp(26, -22, after), -10);
    }

    // The targets: a straw post and a great boulder, each cut in two and falling apart with weight.
    // They stand there from the start, far off to its right: what it is about to throw at.
    const worldOn = smoothstep(0, 400, e) * shrinkAway;
    if (worldOn > 0.01) {
      const ox = POST_X - body.x;
      const oy = POST_Y - body.y;
      if (e < B_HIT1) kit.front('strawPost', ox, oy, 0, 1.2, worldOn);
      else {
        kit.front('strawBase', ox, oy, 0, 1.2, worldOn);
        const f = tossAt((e - B_HIT1 - B_STOP) / 1_000, { x: ox, y: oy, vx: 110, vy: -150, gravity: 560, floor: GROUND - 4 - body.y, bounce: 0.35, grip: 0.5, spin: 520 }, FLIGHT);
        kit.front('strawTop', f.x, f.y, f.rot, 1.2, worldOn);
      }
      const rx = ROCK_X - body.x;
      const ry = ROCK_Y - body.y;
      if (e < B_HIT2) kit.front('boulder', rx, ry, 0, ROCK_SCALE, worldOn);
      else {
        kit.front('p08RockBase', rx, ry, 0, ROCK_SCALE, worldOn);
        const f = tossAt((e - B_HIT2 - B_STOP) / 1_000, { x: rx, y: ry, vx: 70, vy: -110, gravity: 600, floor: GROUND - 6 - body.y, bounce: 0.25, grip: 0.4, spin: 110 }, FLIGHT);
        kit.front('p08RockTop', f.x, f.y, f.rot, ROCK_SCALE, worldOn);
        if (f.bounces >= 1 && kit.once('rockDown', 0)) {
          kit.jolt(5);
          kit.shout('ズゥン', f.x + 10, -4, 8, 'paper', 1.6, 900);
          for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dust', life: 700, x: f.x - 14 + 14 * i, y: 24, vx: -30 + 30 * i, vy: -10, scale0: 2, scale1: 4 });
        }
      }
    }
    if (kit.once('hit1', bq(B_HIT1))) {
      kit.jolt(3);
      kit.shout('ズバッ', POST_X - body.x - 10, -40, -8, 'paper', 1.8, 800);
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'p08StrawBit', life: 2_400, x: POST_X - body.x, y: POST_Y - 2 - body.y, vx: 40 + 140 * kit.random(), vy: -80 - 140 * kit.random(), gravity: 520, floor: GROUND - body.y, bounce: 0.3, spin: 500 * kit.flip(), scale0: 1.7, scale1: 1.5 });
    }
    if (kit.once('hit2', bq(B_HIT2))) {
      kit.jolt(6);
      kit.shout('ガゴォン!', ROCK_X - body.x - 30, -58, 8, 'paper', 2.2, 900);
      kit.spawn({ kind: 'shockRing', life: 380, x: ROCK_X - body.x, y: ROCK_Y - body.y, scale0: 0.6, scale1: 2 });
      for (let i = 0; i < 8; i++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: ROCK_X - body.x - 10 + 20 * kit.random(), y: ROCK_Y - body.y, vx: 30 + 160 * kit.random(), vy: -120 - 160 * kit.random(), gravity: 540, floor: GROUND - body.y, bounce: 0.42, spin: 400 * kit.flip(), scale0: 1.4 + 1.2 * kit.random(), scale1: 1.3 });
      }
    }

    // The cat: it watches; it flattens when it is skidded into; then it hops up onto the boomerang.
    const catOn = popOut(span(e, 100, 500)) * shrinkAway;
    const CAT_HOP = B_CATCH + 1_000;
    if (catOn > 0.01) {
      const duck = e > B_CATCH + 120 && e < B_CATCH + 800;
      const look = e > B_THROW && e < B_CATCH + 900 ? 1 : 1;
      const hop = span(e, CAT_HOP, CAT_HOP + 380);
      let x = CAT_X - body.x;
      let y = GROUND - body.y;
      if (hop > 0) {
        arcAt(hop, x, y, BONE.x - 4, BONE.y - 9, 26, ARC);
        x = ARC.x;
        y = ARC.y;
      }
      kit.front(duck ? 'twinCatDuck' : 'twinCat', x, y, hop >= 1 ? -6 : 0, 1.3 * catOn, 1, look);
    }
    if (kit.once('duck', bq(B_CATCH + 150))) kit.letter('ひゃっ', CAT_X - body.x - 18, -16, -10);
    if (kit.once('mew', bq(CAT_HOP + 400))) kit.letter('みゃっ', 30, -50, 8);

    // The boomerang, with its blur while it whirls, and smears of it as it is whipped round.
    if (on > 0.01) {
      const scale = BONE.scale * on;
      if (BONE.behind) kit.back('boneBoomerang', BONE.x, BONE.y, BONE.rot, scale, 1);
      else {
        if (e > B_WHIP && e < B_THROW + 40) {
          for (let i = 2; i >= 1; i--) {
            boneAt(e - 28 * i, body.x, body.y);
            kit.front('boneBoomerang', BONE.x, BONE.y, BONE.rot, scale, 0.25 / i);
          }
          boneAt(e, body.x, body.y);
        }
        if (BONE.flying) kit.front('boneWhirl', BONE.x, BONE.y, BONE.rot, BONE.scale, 0.9);
        kit.front('boneBoomerang', BONE.x, BONE.y, BONE.rot, scale, 1);
      }
    }
    if (BONE.flying) {
      if (kit.once('whirr', bq(B_THROW + 350))) kit.letter('ブォン', BONE.x - 10, BONE.y - 40, 0);
      // Dust ripped up where it skims low over the ground.
      if (BONE.y + body.y > 4 && tick(kit, 'skim', 60)) kit.spawn({ kind: 'dust', life: 600, x: BONE.x, y: 24, vx: 60, vy: -14, scale0: 1.6, scale1: 3 });
    }

    // Hands: both on the grip to haul, coil and throw; flung out after it; both up for the catch and holding it.
    if (e < B_THROW + 40) {
      if (e > B_HAUL - 100) {
        const a = BONE.rot / DEG;
        kit.hand(BONE.x - 5 * Math.cos(a), BONE.y - 5 * Math.sin(a) - 6);
        kit.hand(BONE.x + 5 * Math.cos(a), BONE.y + 5 * Math.sin(a) - 6);
      }
    } else if (e < B_CATCH - 450) {
      const followThrough = 1 - smoothstep(B_THROW + 500, B_THROW + 1_200, e);
      kit.hand(lerp(22, 30, followThrough), lerp(10, -10, followThrough));
      kit.hand(lerp(-24, -26, followThrough), lerp(12, 6, followThrough));
    } else if (e < 7_950) {
      const up = smoothstep(B_CATCH - 450, B_CATCH - 150, e);
      kit.hand(lerp(-24, BONE.x - 15, up), lerp(12, BONE.y + 4, up));
      kit.hand(lerp(22, BONE.x + 15, up), lerp(10, BONE.y + 4, up));
    }

    // The throw.
    if (kit.once('heave', bq(B_HAUL + 300))) kit.letter('グッ…', -40, -52, -8);
    kit.flash(0.75 * bell(e, B_THROW - 10, B_THROW, B_THROW + 30, B_THROW + 60));
    if (kit.once('throw', bq(B_THROW))) {
      kit.cut();
      kit.jolt(3);
      kit.shout('はあっ!', -46, -54, -10, 'paper', 2.2, 900);
      kit.spawn({ kind: 'dust', life: 600, x: -16, y: 24, vx: -50, vy: -8, scale0: 1.4, scale1: 3 });
    }
    // Back it comes; the catch: a held instant, a thump, a skid.
    if (kit.once('back', bq(B_CATCH - 800))) kit.shout('ヒュンヒュン', 60, -66, -8, 'paper', 1.7, 800);
    kit.flash(0.5 * bell(e, B_CATCH, B_CATCH + 10, B_CATCH + 40, B_CATCH + 70));
    if (kit.once('catch', bq(B_CATCH))) {
      kit.jolt(6);
      kit.shout('ガシッ!', 26, -54, 8, 'paper', 1.9, 800);
    }
    if (e > B_CATCH + B_CATCH_STOP && e < B_CATCH + 650 && tick(kit, 'skid', 55)) {
      kit.spawn({ kind: 'dust', life: 600, x: 8 + 6 * kit.random(), y: 24, vx: 50, vy: -10, scale0: 1.3, scale1: 2.6 });
    }
    if (kit.once('skidText', bq(B_CATCH + 200))) kit.letter('ズザザッ', 20, -12, 8);
    if (kit.once('sweat', bq(B_CATCH + 1_100))) kit.sweat();

    return { mouth: e > B_THROW - 40 && e < B_THROW + 350 ? [0.6, 0.1] : e > B_CATCH + 900 && e < 7_900 ? [0.1, 0.7] : null, head: null };
  },
};

// ── the fire charge ──────────────────────────────────────────────────────────

const CHARGE_MS = 8_600;
const cq = (ms: number): number => ms / CHARGE_MS;
const C_STANCE = 500;
const C_FLAMES = 1_200;
const C_CLOSE = 2_850;
const LAUNCH = 3_500;
const DASH_MS = 240;
const ARRIVE = LAUNCH + DASH_MS;
const C_SPLIT = ARRIVE + 450;
const C_SHEATHE = 4_750;
const C_HOME = 5_050;
const BITES = [5_650, 6_300, 7_000] as const;
const BITE_NAMES = ['bite0', 'bite1', 'bite2'] as const;
const BITE_AT = [
  { x: -48, y: -46, rot: -10 },
  { x: 26, y: -52, rot: 10 },
  { x: -40, y: -60, rot: -6 },
] as const;
/** Where it ends the charge, in the world, and the boulder it cuts on the way. */
const END_X = 214;
const C_ROCK_X = 150;
const C_ROCK_SCALE = 1.9;
const C_ROCK_TILT = -18;
const C_ROCK_Y = GROUND - 15 * C_ROCK_SCALE;
/** Where the charging copy is, in the world, while the body itself is hidden. */
function chargeX(e: number): number {
  if (e < LAUNCH) return 0;
  if (e < ARRIVE) return END_X * (1 - (1 - span(e, LAUNCH, ARRIVE)) ** 3);
  // Sliding to a stop, a little past and back.
  return END_X + 10 * (1 - springAt((e - ARRIVE) / 1_000, 1.4, 6));
}
/** The moment it passes through the boulder. */
const C_PASS = LAUNCH + DASH_MS * (1 - Math.cbrt(1 - C_ROCK_X / END_X));
const away = (e: number): boolean => e >= LAUNCH && e < C_HOME;

/** The fire dragon: how many links its body has, and where each is this frame. */
const DRAGON_N = 22;
interface Link { x: number; y: number; rot: number; depth: number; scale: number; op: number }
const LINKS: Link[] = Array.from({ length: DRAGON_N }, () => ({ x: 0, y: 0, rot: 0, depth: 0, scale: 1, op: 1 }));
const DRAGON = { x: 0, y: 0, rot: 0, op: 0 };
/**
 * Where the fire dragon is, in the world, for the charge at world x `at`: its
 * head just ahead of the charge, its body coiled round it in a helix and trailing
 * back along the ground to where it started. When the charge stops the head
 * rears up roaring; then it burns away from the tail to the head.
 */
function dragonAt(e: number, at: number): void {
  const rear = smoothstep(ARRIVE - 40, ARRIVE + 280, e);
  const burn = smoothstep(ARRIVE + 480, ARRIVE + 1_200, e);
  DRAGON.x = at + 30 + 22 * rear;
  DRAGON.y = -6 - 44 * rear + 3 * Math.sin(e / 60);
  DRAGON.rot = -26 * rear + 4 * Math.sin(e / 90);
  DRAGON.op = smoothstep(LAUNCH - 10, LAUNCH + 30, e) * (1 - smoothstep(0.82, 1, burn));
  const len = clamp(at + 50, 80, 250);
  let px = DRAGON.x - 4;
  let py = DRAGON.y + 2;
  for (let i = 0; i < DRAGON_N; i++) {
    const s = (i + 1) / DRAGON_N;
    const th = Math.PI * 2 * 1.7 * s - e / 38;
    const r = 26 * Math.sin((Math.min(1, s * 3) * Math.PI) / 2) * (1 - 0.45 * s);
    const link = LINKS[i] as Link;
    link.depth = Math.cos(th);
    link.x = DRAGON.x - 10 - s * len + 7 * link.depth;
    link.y = lerp(DRAGON.y + 4, -2, smoothstep(0, 0.4, s)) + r * Math.sin(th);
    link.rot = Math.atan2(py - link.y, px - link.x) * DEG;
    link.scale = (2.5 - 1.55 * s) * (1 + 0.14 * link.depth);
    link.op = DRAGON.op > 0 ? 1 - smoothstep(1 - s, 1.14 - s, burn * 1.14) : 0;
    px = link.x;
    py = link.y;
  }
}

/**
 * The all-out fire charge. A white cloak hemmed with flame settles on it and a
 * mane of golden hair, red at the tips, flares up behind its head; wide,
 * staring eyes, gold and red. It sinks into a low stance with the red blade
 * raised high in both hands; fire rises and coils round it, drawn like an old
 * print, roaring higher. Close on the eyes: a long hissing breath. Then the
 * picture jumps wide and it is gone: a great wave of painted fire with a
 * roaring crest crosses the whole ground in an instant, through a boulder, and
 * stops at the far side, the blade levelled, a groove burnt glowing into the
 * ground behind it. A beat, and the boulder's top slides off along the cut and
 * crashes down. It sheathes the blade. Home again, it sits with a boxed lunch
 * and shouts that it is tasty after every bite, eyes as wide as ever.
 */
const flamingManeCharge: SuperpowerDef = {
  title: 'Flaming Mane Charge',
  ms: CHARGE_MS,
  pose(p, { e, k }) {
    const stare = smoothstep(0, 500, e) * (1 - smoothstep(8_000, 8_450, e));
    const stance = bell(e, C_STANCE, C_STANCE + 800, LAUNCH, LAUNCH + 10);
    const hold = bell(e, C_CLOSE, C_CLOSE + 150, LAUNCH - 20, LAUNCH);
    const sit = bell(e, C_HOME, C_HOME + 150, 8_000, 8_450);
    // The stare: wide eyes, straight ahead.
    blend(p, wide, stare * k);
    p.gazeX = lerp(p.gazeX, 0, stare * k);
    p.gazeY = lerp(p.gazeY, 0, stare * k);
    // Low, wide stance, coiled to spring; trembling with the held breath.
    p.y += 4 * stance * k;
    p.stretch -= 0.1 * stance * k;
    p.rot -= 4 * stance * k;
    p.x += 0.5 * Math.sin(e / 21) * hold * k;
    p.gazeX = lerp(p.gazeX, 0.5, stance * k);
    // Sitting with its lunch: plumped down, bouncing at every bite.
    p.y += 5 * sit * k;
    p.stretch -= 0.12 * sit * k;
    let chew = 0;
    for (const bite of BITES) chew = Math.max(chew, bell(e, bite, bite + 50, bite + 120, bite + 260));
    p.stretch += 0.1 * chew * k;
    p.y -= 3 * chew * k;
    p.gazeY = lerp(p.gazeY, 0.1, sit * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const gone = 1 - smoothstep(8_000, 8_450, e);
    const on = smoothstep(0, 400, e) * gone;
    const hidden = away(e);
    kit.fade(hidden ? 0 : 1);
    kit.eyes('fxOrange');

    // ── the shots: medium on the stance, pushing in; close on the eyes; wide for the charge; medium at home.
    // Medium, pushing in to the eyes; a hard cut wide at the launch (behind its white frame), the camera
    // following the charge across; a hard cut home with it.
    if (e < LAUNCH) {
      const close = smoothstep(C_CLOSE - 300, C_CLOSE + 300, e);
      kit.camera(lerp(lerp(0.95, 1.1, smoothstep(C_STANCE, C_CLOSE, e)), 1.48, close), 0, -8);
    } else if (e < C_HOME) kit.camera(0.47, lerp(66, END_X - 70, smoothstep(LAUNCH + 60, ARRIVE + 400, e)), -16);
    else kit.camera(0.95, 16, -8);
    const flames = bell(e, C_FLAMES, 2_400, LAUNCH, LAUNCH + 10);
    kit.shake(1.4 * smoothstep(C_FLAMES, LAUNCH, e) * flames);

    // The world darkens and glows orange from below while the fire rises.
    if (flames > 0.01) {
      kit.back('p08EmberVeil', 0, 0, 0, 1, 0.5 * flames);
      kit.back('haloGold', 0, 10, 0, 1.3 + 0.08 * Math.sin(e / 90), 0.55 * flames);
    }

    // The cloak and the mane, flickering; on the body at home, on the copy while it charges.
    const flick = Math.floor(e / 110) % 2 === 0 ? 1 : -1;
    const cx = chargeX(e) - body.x;
    if (!hidden && on > 0.01) {
      kit.back('flameCloak', 0, 4 * (1 - on), 0, 0.45 + 0.55 * on, Math.min(1, 3 * on), flick);
      // It sinks back behind the head as it goes, rather than fading through muddy layers.
      kit.back('p08Mane', 0, -8 - 2 * flames + 6 * (1 - on), 0, (0.34 + 0.42 * on) * (1 + 0.08 * flames), Math.min(1, 3 * on), flick);
    }
    if (kit.once('hm', cq(300))) kit.shout('うむ!', 26, -48, 8, 'fxOrange', 1.6, 900);

    // Fire rising and coiling round it, higher and higher.
    if (flames > 0.01) {
      const rise = smoothstep(C_FLAMES, 3_000, e);
      let behind = 0;
      for (let i = 0; i < 10; i++) {
        const th = e / 170 + i * 0.95;
        const h = (i / 9) * (20 + 62 * rise);
        const near = Math.sin(th);
        const x = 40 * Math.cos(th) * (1 - 0.25 * (i / 9));
        const y = 28 - h + 8 * near;
        const size = (0.8 + 0.5 * rise) * (1 - 0.35 * (i / 9)) * (0.9 + 0.1 * Math.sin(e / 50 + i));
        const lean = -35 * Math.sin(th);
        if (near < 0) {
          if (behind < 5) kit.back('flameTongue', x, y, lean, size, flames);
          behind++;
        } else if (e < C_CLOSE && (Math.abs(x) > 16 || y > 10)) kit.front('flameTongue', x, y, lean, size, flames);
        // (In the close-up none pass in front, so the stare stays clear.)
      }
      if (tick(kit, 'cinder', 80)) kit.spawn({ kind: 'cinder', life: 900, x: -36 + 72 * kit.random(), y: 20, vy: -70, vx: -10 + 20 * kit.random(), scale0: 1.3, scale1: 0.4, spin: 300 });
      kit.tint('fxOrange', 0.07 * flames);
    }
    if (kit.once('roar', cq(1_700))) kit.shout('ゴオオオッ', -66, -52, -10, 'fxOrange', 1.8, 1_300);
    // The held breath before the charge.
    if (kit.once('breath', cq(C_CLOSE + 100))) {
      kit.letter('スゥゥ…', 22, -26, 8);
      kit.spawn({ kind: 'steam', life: 800, x: 2, y: 12, vx: 16, vy: -6, scale0: 0.6, scale1: 1.4 });
    }
    if (e > C_CLOSE && e < LAUNCH) kit.back(Math.floor(e / 70) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.3, 0.7);

    // The blade: raised high in both hands; levelled at the end of the charge; sheathed.
    const raise = smoothstep(C_STANCE, C_STANCE + 600, e);
    const sheathe = smoothstep(C_SHEATHE, C_SHEATHE + 200, e);
    if (e < C_HOME && on > 0.01) {
      let bx: number;
      let by: number;
      let rot: number;
      if (!hidden) {
        bx = lerp(24, 16, raise);
        by = lerp(12, -24, raise);
        rot = lerp(-50, -112, raise);
      } else {
        // The finishing pose: low, levelled forward and down; then turned and put away.
        const level = smoothstep(LAUNCH, ARRIVE + 60, e);
        bx = cx + lerp(10, 26, level);
        by = lerp(-24, 8, level);
        rot = lerp(-112, 16, level);
        bx = lerp(bx, cx + 20, sheathe);
        by = lerp(by, 16, sheathe);
        rot = lerp(rot, 160, sheathe);
      }
      const a = rot / DEG;
      kit.hand(bx - 2 * Math.cos(a), by - 2 * Math.sin(a));
      kit.hand(bx - 8 * Math.cos(a), by - 8 * Math.sin(a));
      kit.front('emberBlade', bx, by, rot, 1, on * (1 - sheathe));
    }
    if (kit.once('sheathe', cq(C_SHEATHE + 200))) kit.letter('チャキ', cx + 30, -30, 8);

    // The charge: the body is gone; a great wave of painted fire crosses the ground with a copy of it in its heart.
    kit.flash(bell(e, LAUNCH - 40, LAUNCH - 20, LAUNCH, LAUNCH + 20));
    const whiteOut = bell(e, LAUNCH - 30, LAUNCH, LAUNCH + 40, LAUNCH + 110);
    if (whiteOut > 0.01) kit.front('veilWhite', 0, -10, 0, 1.4, whiteOut);
    if (kit.once('launch', cq(LAUNCH))) {
      kit.cut();
      kit.jolt(7);
      kit.shout('ドンッ!!', -50, -70, -10, 'fxRed', 2.6, 900);
      kit.spawn({ kind: 'shockRing', life: 460, y: 6, scale0: 0.5, scale1: 2.6 });
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'pebble', life: 2_200, x: -10 + 20 * kit.random(), y: 22, vx: -40 - 90 * kit.random(), vy: -120 - 90 * kit.random(), gravity: 520, floor: GROUND - body.y, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.5, scale1: 1.3 });
    }
    // The boulder in its path: cut through as it passes; a beat later the top slides off along the cut.
    const rockOn = smoothstep(LAUNCH - 300, LAUNCH, e) * (1 - smoothstep(C_HOME - 100, C_HOME, e));
    if (rockOn > 0.01) {
      const rx = C_ROCK_X - body.x;
      const ry = C_ROCK_Y - body.y;
      if (e < C_PASS) kit.front('boulder', rx, ry, C_ROCK_TILT, C_ROCK_SCALE, rockOn);
      else {
        kit.front('boulderBase', rx, ry, C_ROCK_TILT, C_ROCK_SCALE, rockOn);
        const slide = (e - C_SPLIT) / 1_000;
        const f = slide <= 0 ? null : tossAt(slide, { x: rx, y: ry, vx: 70, vy: -10, gravity: 700, floor: GROUND - 8 - body.y, bounce: 0.2, grip: 0.4, spin: 70 }, FLIGHT);
        kit.front('boulderTop', f ? f.x : rx, f ? f.y : ry, C_ROCK_TILT + (f ? f.rot : 0), C_ROCK_SCALE, rockOn);
        if (f && f.bounces >= 1 && kit.once('rockDown', 0)) {
          kit.jolt(5);
          kit.shout('ドォン', rx + 20, -54, 8, 'paper', 1.9, 900);
          for (let i = 0; i < 6; i++) kit.spawn({ kind: 'pebble', life: 2_000, x: f.x - 10 + 20 * kit.random(), y: GROUND - 6 - body.y, vx: -60 + 120 * kit.random(), vy: -80 - 90 * kit.random(), gravity: 520, floor: GROUND - body.y, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1.4, scale1: 1.2 });
          for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dust', life: 800, x: f.x - 16 + 16 * i, y: 24, vx: -30 + 30 * i, vy: -12, scale0: 2, scale1: 4.2 });
        }
      }
      // The cut itself: a crescent of white fire across the rock.
      const cut = bell(e, C_PASS, C_PASS + 20, C_PASS + 120, C_PASS + 420);
      if (cut > 0.01) kit.front('p08SlashArc', rx, ry - 2, C_ROCK_TILT - 40, 0.9, cut);
    }
    // The fire dragon coiled round the charge: the links behind it, the charge, the links in front, the head.
    const dragonOn = e >= LAUNCH && e < ARRIVE + 1_250;
    if (dragonOn) dragonAt(e, chargeX(e));
    if (dragonOn) {
      // The far side of the coil first, then the near side; the charge in front of both, the head over all.
      for (let pass = 0; pass < 2; pass++) {
        for (let i = DRAGON_N - 1; i >= 0; i--) {
          const link = LINKS[i] as Link;
          if ((link.depth < 0) !== (pass === 0) || link.op < 0.01) continue;
          kit.front(i % 2 === 0 ? 'p08DragonSeg' : 'p08DragonSegPlain', link.x - body.x, link.y - body.y, link.rot, link.scale, link.op);
        }
      }
    }
    if (hidden && e < ARRIVE + 120) {
      // Afterimages of the charge, smeared along the ground.
      for (let i = 2; i >= 1; i--) kit.front('p08BuddyBlaze', chargeX(e - 35 * i) - body.x, 0, 0, 1, 0.25 / i, 1.3);
    }
    if (hidden) {
      const finish = smoothstep(ARRIVE, ARRIVE + 120, e);
      const crouch = bell(e, ARRIVE, ARRIVE + 60, C_SHEATHE - 200, C_SHEATHE + 100);
      kit.front('flameCloak', cx, 2 + 3 * crouch, 6 * crouch, 1, 1, flick);
      kit.front('p08Mane', cx - 3, -8 + 3 * crouch, 6 * crouch - 12, 0.76, 1, flick);
      kit.front('p08BuddyBlaze', cx, 3 * crouch, 8 * crouch, 1, 1, 1 + 0.3 * (1 - finish) * (e < ARRIVE ? 1 : 0));
    }
    if (dragonOn) {
      if (DRAGON.op > 0.01) kit.front('p08DragonHead', DRAGON.x - body.x, DRAGON.y - body.y, DRAGON.rot, 1.55 * (0.96 + 0.04 * Math.sin(e / 30)), DRAGON.op);
    }
    if (kit.once('dragonRoar', cq(ARRIVE + 120))) kit.shout('ゴアアアッ!', END_X - body.x - 20, -118, 8, 'fxOrange', 2.4, 1_000);
    if (kit.once('pass', cq(C_PASS))) {
      kit.jolt(4);
      kit.shout('ザンッ', C_ROCK_X - body.x - 10, -66, -8, 'fxOrange', 2, 800);
    }
    if (kit.once('arrive', cq(ARRIVE))) {
      kit.jolt(5);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 700, x: cx - 10 - 10 * i, y: 24, vx: -40 - 30 * i, vy: -8, scale0: 1.6, scale1: 3.2 });
      for (let i = 0; i < 9; i++) kit.spawn({ kind: 'cinder', life: 1_200, x: cx - 60 * kit.random(), y: -20 + 40 * kit.random(), vx: 60 * kit.random(), vy: -80 * kit.random(), drag: 2, scale0: 1.6, scale1: 0.4, spin: 300 });
    }
    // The groove it burns into the ground: glowing, then cooling to char that stays.
    const scorch = smoothstep(LAUNCH, LAUNCH + 20, e) * gone;
    if (scorch > 0.01) {
      const reach = Math.min(chargeX(e), END_X);
      const gx = 6 - body.x;
      const length = Math.max(1, reach - 6 - 10) / 50;
      kit.front('scorchTrack', gx, GROUND - body.y, 0, 1.2, scorch, length);
      const hot = 1 - smoothstep(ARRIVE + 300, ARRIVE + 1_800, e);
      if (hot > 0.01) kit.front('p08GrooveHot', gx, GROUND - 0.5 - body.y, 0, 1.3, hot * scorch, length);
      if (e < C_HOME - 200 && tick(kit, 'groove', 70)) {
        const at = 10 + (reach - 10) * kit.random();
        kit.spawn({ kind: hot > 0.4 ? 'flameTongue' : 'steam', life: 600, x: at - body.x, y: GROUND - body.y, vy: -20, scale0: 0.55 * hot + 0.3, scale1: 0.2, rot0: -15 + 30 * kit.random() });
      }
    }

    // Home: lunch on its lap, chopsticks scooping, a yell at every bite.
    const lunch = smoothstep(C_HOME, C_HOME + 150, e) * gone;
    if (lunch > 0.01) {
      // Put away by shrinking rather than fading, so it never turns muddy over the body.
      const keep = Math.min(1, 3 * lunch);
      const small = 0.4 + 0.6 * lunch;
      kit.front('bentoBox', -12, 18, 0, 1.15 * small, keep);
      kit.hand(-22, 22);
      let lift = 0;
      for (const bite of BITES) lift = Math.max(lift, bell(e, bite - 260, bite - 60, bite, bite + 140));
      const tx = lerp(-8, 1, lift);
      const ty = lerp(12, 7, lift) - 10 * Math.sin(Math.PI * lift);
      kit.front('chopsticks', tx, ty, 0, 1.25 * small, keep);
      kit.hand(tx + 16, ty + 12);
      let full = false;
      for (const bite of BITES) if (e > bite - 220 && e < bite) full = true;
      if (full) kit.front('bentoBite', tx, ty, 0, 1.1 * small, keep);
    }
    if (kit.once('home', cq(C_HOME))) {
      kit.cut();
      kit.spawn({ kind: 'puff', life: 380, x: 0, y: 6, scale0: 1.4, scale1: 2.4 });
    }
    if (kit.once('plop', cq(C_HOME + 50))) kit.letter('どすっ', -34, -30, -8);
    for (let i = 0; i < BITES.length; i++) {
      const at = BITE_AT[i];
      if (at && kit.once(BITE_NAMES[i] ?? 'bite', cq(BITES[i] ?? 0))) kit.shout('うまい!', at.x, at.y, at.rot, 'fxOrange', 1.6 + 0.25 * i, 650);
    }

    let chomp = 0;
    for (const bite of BITES) chomp = Math.max(chomp, bell(e, bite - 60, bite, bite + 80, bite + 200));
    return {
      mouth: lunch > 0.3 ? [0.2 + 0.6 * chomp, 0.8] : on > 0.3 && !hidden ? [0.2, 1] : null,
      head: null,
    };
  },
};

// ── the little sister in the box ─────────────────────────────────────────────

const BOX_MS = 8_600;
const xq = (ms: number): number => ms / BOX_MS;
/** The box, in the world; the body stands at its doorway when it is inside. */
const BOX_X = -56;
/** The training dummy it kicks, in the world, standing on its foot. */
const K_DUMMY_X = 66;
const SMALL = 0.32;
const GO_IN = 650;
const K_PEEK = 1_450;
const COME_OUT = 2_500;
const K_GROW = 3_150;
const K_CROUCH = 3_750;
const K_LEAP = 4_150;
const KICK = 4_430;
const K_STOP = 90;
const K_LAND = 4_950;
const K_PROUD = 5_100;
const K_SHRINK = 5_800;
const BACK_IN = 7_000;
const PATS = [7_350, 7_620] as const;
const POP = 8_000;
/** The flying dummy: its middle's flight, worked out from the moment it is let go. */
const DUMMY_FLY = { x: K_DUMMY_X, y: GROUND - 22, vx: 118, vy: -290, gravity: 560, floor: GROUND - 8, bounce: 0.3, grip: 0.35 };
/** The body is hidden inside the box. */
const inBox = (e: number): boolean => (e >= GO_IN && e < COME_OUT) || (e >= BACK_IN && e < POP);
/** How big the body is: shrunk into the box, grown to fight, shrunk again, itself again at the end. */
const boxSize = (e: number): number => {
  if (e < K_GROW) return lerp(1, SMALL, smoothstep(0, 550, e));
  if (e < K_SHRINK) return lerp(SMALL, 1, popOut(span(e, K_GROW, K_GROW + 500)));
  if (e < POP - 200) return lerp(1, SMALL, smoothstep(K_SHRINK, K_SHRINK + 450, e));
  return 1;
};
/** Where the body stands (world x): hops into the box, out of it, leaps to kick, toddles back. */
const boxX = (e: number): number => {
  if (e < GO_IN) return lerp(0, BOX_X, smoothstep(50, 600, e));
  if (e < COME_OUT) return BOX_X;
  if (e < K_LEAP) return lerp(BOX_X, 0, smoothstep(COME_OUT, 3_050, e));
  if (e < 6_250) return lerp(0, 28, smoothstep(K_LEAP, KICK + 200, e));
  if (e < BACK_IN) return lerp(28, BOX_X, smoothstep(6_250, BACK_IN - 60, e));
  return lerp(BOX_X, 0, smoothstep(POP - 60, POP + 260, e));
};
/** Turn an offset on the body by the body's own lean. */
const turned = (x: number, y: number, rot: number, out: { x: number; y: number }): { x: number; y: number } => {
  const a = rot / DEG;
  out.x = x * Math.cos(a) - y * Math.sin(a);
  out.y = x * Math.sin(a) + y * Math.cos(a);
  return out;
};

/**
 * The little sister in the box. It shrinks small and hops into a pale wooden
 * box with a door in its front; the door shuts. Quiet; a rattle. Close on the
 * door: it creaks open a crack and two pink eyes glow out of the dark. Out it
 * climbs, tiny, a pink ribbon on its head, a tube of green bamboo held in its
 * mouth, its eyes pink. It grows to full size with a muffled "mm!", crouches,
 * and leaps high into a flying kick: a white frame at the hit, an instant
 * held, and the picture jumps wide as the training dummy is sent flying far
 * across the ground, tumbling, bouncing and lying where it lands. It lands,
 * proud; shrinks small again, toddles back into the box and the door shuts. A
 * big hand comes down and pats the box, twice. Then out it pops, itself again.
 */
const bambooMouthedKick: SuperpowerDef = {
  title: 'Bamboo-Mouthed Kick',
  costume: { body: 'kimono' },
  ms: BOX_MS,
  pose(p, { e, k }) {
    const hopIn = bell(e, 50, 200, 450, 620);
    const hopOut = bell(e, COME_OUT, COME_OUT + 150, 2_900, 3_100);
    const crouch = bell(e, K_CROUCH, K_CROUCH + 200, K_LEAP - 60, K_LEAP + 30);
    const air = bell(e, K_LEAP, K_LEAP + 120, KICK + K_STOP + 80, K_LAND);
    const proud = bell(e, K_PROUD, K_PROUD + 200, K_SHRINK - 150, K_SHRINK);
    const toddle = bell(e, 6_250, 6_350, BACK_IN - 100, BACK_IN);
    // Hit-stop: the body hangs in the air for an instant at the kick.
    const te = e < KICK ? e : e < KICK + K_STOP ? KICK : e - K_STOP;
    p.x = lerp(p.x, boxX(te), k);
    p.y -= 20 * Math.sin(Math.PI * span(e, 50, 600)) * hopIn * k;
    p.y -= 14 * Math.sin(Math.PI * span(e, COME_OUT, 3_100)) * hopOut * k;
    // Crouched to spring, eyes fixed on the dummy.
    blend(p, fierce, Math.max(crouch, air) * k);
    p.y += 4 * crouch * k;
    p.stretch -= 0.16 * crouch * k;
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(crouch, air) * k);
    // The flying kick: high, leaning back, the foot leading.
    p.y -= 44 * Math.sin(Math.PI * span(te, K_LEAP, K_LAND - K_STOP)) * k;
    p.rot -= 24 * air * k;
    p.stretch += 0.08 * bell(e, K_LEAP, K_LEAP + 60, K_LEAP + 160, K_LEAP + 260) * k;
    // Tucked up tight in the air, so the leg does the work.
    p.stretch -= 0.14 * bell(e, K_LEAP + 120, K_LEAP + 220, KICK + K_STOP + 60, K_LAND - 80) * k;
    // The landing.
    p.stretch -= 0.18 * bell(e, K_LAND - 40, K_LAND, K_LAND + 80, K_LAND + 260) * k;
    // Proud: chin up, eyes shut happy.
    blend(p, happy, proud * k);
    p.rot += 6 * proud * k;
    // Toddling back: little bobbing steps.
    p.y -= 3 * Math.abs(Math.sin(e / 70)) * toddle * k;
    p.rot += 6 * Math.sin(e / 70) * toddle * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const g = boxSize(e);
    kit.grow(g);
    kit.fade(inBox(e) ? 0 : 1);
    const bx = BOX_X - body.x;
    const by = GROUND - body.y;
    const flyT = (e - KICK - K_STOP) / 1_000;

    // ── the shots: medium on the box; close on the door; medium as it comes out and grows; wide for the kick; medium after.
    // Slow, deliberate pushes and pulls on the box (each over more than half a second, zoom and pan on one
    // curve); a hard cut wide at the kick, behind its white frame; a slow pull back in afterwards.
    if (e < KICK) {
      const toDoor = smoothstep(K_PEEK - 500, K_PEEK + 150, e);
      const outOf = smoothstep(COME_OUT - 150, COME_OUT + 550, e);
      const ready = smoothstep(K_CROUCH, KICK, e);
      let z = Math.exp(lerp(Math.log(0.92), Math.log(1.5), toDoor) + 0.05 * span(e, K_PEEK, COME_OUT));
      z = Math.exp(lerp(Math.log(z), Math.log(0.88), outOf));
      z = lerp(z, 0.95, ready);
      let x = lerp(-30, BOX_X + 6, toDoor);
      x = lerp(x, -10, outOf);
      kit.camera(z, lerp(x, 22, ready), -12);
    } else if (e < BACK_IN) {
      const back = smoothstep(5_750, 6_550, e);
      kit.camera(Math.exp(lerp(Math.log(0.45), Math.log(0.88), back)), lerp(112, -16, back), -16);
    } else kit.camera(lerp(0.88, 1, smoothstep(BACK_IN, BACK_IN + 600, e)), lerp(-16, -32, smoothstep(BACK_IN, BACK_IN + 600, e)), -10);

    // The box, and its door.
    // It shrinks away into the puff the moment it pops out, while the body hops clear to the right.
    const boxOn = popOut(span(e, 0, 350)) * (1 - smoothstep(POP, POP + 260, e));
    let pat = 0;
    for (const at of PATS) pat = Math.max(pat, bell(e, at - 60, at, at + 30, at + 140));
    if (boxOn > 0.01) {
      const rattle = e > 1_050 && e < 1_250 ? 1.4 * Math.sin(e / 15) : 0;
      kit.back('woodBox', bx + rattle, by, rattle, boxOn * (1 - 0.05 * pat), 1);
      let door = 1;
      if (e >= GO_IN && e < COME_OUT) {
        // Shut behind it; a crack; flung open.
        door = lerp(lerp(0.15, 1, smoothstep(GO_IN, GO_IN + 140, e)), 0.4, smoothstep(K_PEEK, K_PEEK + 400, e));
        door = lerp(door, -0.7, smoothstep(2_350, COME_OUT, e));
      } else if (e >= COME_OUT && e < BACK_IN) door = -0.7;
      else if (e >= BACK_IN && e < POP) door = lerp(-0.7, 1, smoothstep(BACK_IN, BACK_IN + 160, e));
      else if (e >= POP) door = -0.7;
      else door = lerp(1, -0.7, smoothstep(300, 450, e));
      kit.back('boxDoor', bx - 10 + rattle, by - 15 * boxOn, 0, boxOn, 1, door);
      // Two pink eyes glowing in the dark while the door is ajar.
      if (e > K_PEEK + 200 && e < COME_OUT) {
        const blink = e > 2_000 && e < 2_080 ? 0.15 : 1;
        kit.back('peekEyes', bx + 4 + 2 * smoothstep(2_150, 2_400, e), by - 18, 0, 1.6 * blink, 1);
      }
    }
    if (kit.once('shut', xq(GO_IN + 120))) kit.letter('パタン', BOX_X - body.x - 28, -24, -8);
    if (kit.once('rattle', xq(1_050))) kit.letter('ガタッ', BOX_X - body.x + 18, -40, 10);
    if (kit.once('creak', xq(K_PEEK + 50))) kit.letter('ギィ…', BOX_X - body.x + 12, -12, 8);

    // While it is out of the box as the little sister: pink eyes, a ribbon, the bamboo.
    const dressed = e >= COME_OUT && e < BACK_IN;
    if (dressed) {
      kit.eyes('fxPink');
      const lean = body.rot;
      // Both are pinned to the face (the middle of the eyes), grown from its foot with it and turned with it.
      const [left, right] = body.eyes;
      const mx = (left.x + right.x) / 2;
      const my = (left.y + right.y) / 2;
      turned((mx - 13) * g, (my - 18.5) * g + GROUND * (1 - g), lean, ARC);
      kit.front('pinkRibbon', ARC.x, ARC.y, lean - 20, g * 1.15);
      turned(mx * g, (my + 13.4) * g + GROUND * (1 - g), lean, ARC);
      kit.front('bambooGag', ARC.x, ARC.y, lean, g);
    }
    if (kit.once('grow', xq(K_GROW))) {
      kit.shout('むー!', -46, -54, -10, 'fxPink', 1.9, 1_000);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        kit.spawn({ kind: 'puff', life: 500, x: 24 * Math.cos(a), y: 4 + 20 * Math.sin(a), vx: 40 * Math.cos(a), vy: 40 * Math.sin(a), scale0: 1, scale1: 1.8 });
      }
    }
    if (kit.once('pop', xq(COME_OUT))) kit.letter('ぴょこ', BOX_X - body.x + 10, -16, 6);

    // The dummy: it stands, is kicked, flies far, tumbles, bounces and lies where it lands.
    const dummyOn = smoothstep(2_700, 3_100, e) * (1 - smoothstep(7_800, 8_200, e));
    if (dummyOn > 0.01) {
      if (e < KICK + K_STOP) {
        const shudder = e >= KICK ? 2 * Math.sin(e / 10) : 0;
        kit.front('strawDummy', K_DUMMY_X - body.x + shudder, GROUND - body.y, e >= KICK ? 8 : 0, 1.2, dummyOn);
      } else {
        const f = tossAt(flyT, DUMMY_FLY, FLIGHT);
        // Turned end over end in the air, so that it lands lying down; one more half-turn on the bounce.
        const first = 1.08;
        const rot = 810 * Math.min(flyT, first) / first + 180 * smoothstep(first, first + 0.38, flyT);
        const a = rot / DEG;
        kit.front('strawDummy', f.x - body.x - 22 * 1.2 * Math.sin(a), f.y - body.y + 22 * 1.2 * Math.cos(a), rot, 1.2, dummyOn);
        if (f.bounces >= 1 && kit.once('thud1', 0)) {
          kit.jolt(4);
          kit.shout('ドサッ', f.x - body.x - 20, -40, -6, 'paper', 1.7, 800);
          for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dust', life: 700, x: f.x - body.x - 14 + 14 * i, y: 24 - body.y, vx: -20 + 30 * i, vy: -12, scale0: 1.8, scale1: 3.6 });
        }
        if (f.bounces >= 2 && kit.once('thud2', 0)) kit.spawn({ kind: 'dust', life: 600, x: f.x - body.x, y: 24 - body.y, vx: 20, vy: -8, scale0: 1.4, scale1: 2.8 });
        if (flyT < first && tick(kit, 'straw', 50)) kit.spawn({ kind: 'p08StrawBit', life: 2_000, x: f.x - body.x, y: f.y - body.y, vx: -30 + 60 * kit.random(), vy: -40, gravity: 400, floor: GROUND - body.y, bounce: 0.3, spin: 400 * kit.flip(), scale0: 1.5, scale1: 1.3 });
      }
    }

    // The kick: a foot out, leading, a pink streak of speed behind it.
    const kickOut = bell(e, K_LEAP + 60, K_LEAP + 160, KICK + K_STOP + 60, KICK + K_STOP + 300);
    if (kickOut > 0.01) {
      // Out from under the body to the dummy's head, held there through the hit-stop, then drawn back.
      const reach = smoothstep(K_LEAP + 60, KICK, e) * (1 - smoothstep(KICK + K_STOP, KICK + K_STOP + 200, e));
      turned(14, 16, body.rot, ARC);
      const hipX = ARC.x;
      const hipY = ARC.y;
      const fx = lerp(hipX + 6, K_DUMMY_X - 12 - body.x, reach * reach);
      const fy = lerp(hipY + 6, GROUND - 42 - body.y, reach * reach);
      const ang = Math.atan2(fy - hipY, fx - hipX) * DEG;
      const leg = Math.hypot(fx - hipX, fy - hipY);
      kit.front('p08KickTrail', fx, fy + 4, ang + 8, 0.75, kickOut * (e < KICK ? 0.9 : 0.4), Math.max(0.4, leg / 30));
      kit.front('p08Leg', fx, fy, ang, 1, kickOut, Math.max(0.1, leg / 50));
      kit.front('p08KickFoot', fx, fy, ang, 1.45, kickOut);
    }
    kit.flash(bell(e, KICK - 10, KICK, KICK + 40, KICK + 70));
    const white = bell(e, KICK - 10, KICK, KICK + 30, KICK + 70);
    if (white > 0.01) kit.front('p08HitFlash', K_DUMMY_X - body.x - 6, -10 - body.y, 0, 1.6, white);
    if (kit.once('kick', xq(KICK))) {
      kit.cut();
      const hx = K_DUMMY_X - body.x - 4;
      kit.jolt(7);
      kit.shout('ドゴォッ!!', hx - 40, -76, 8, 'fxPink', 2.4, 1_000);
      kit.spawn({ kind: 'shockRing', life: 460, x: hx, y: -8 - body.y, scale0: 0.4, scale1: 2.2 });
      // A burst of pink flame off the blow.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        kit.spawn({ kind: 'pinkFlame', life: 520, x: hx + 8 * Math.cos(a), y: -8 - body.y + 8 * Math.sin(a), vx: 90 * Math.cos(a), vy: 90 * Math.sin(a), drag: 3, rot0: a * DEG + 90, scale0: 0.9, scale1: 0.2 });
      }
    }
    if (kit.once('landed', xq(K_LAND))) kit.spawn({ kind: 'dust', life: 600, x: -10, y: 24, vx: -30, vy: -6, scale0: 1.4, scale1: 2.6 });
    if (kit.once('proud', xq(K_PROUD + 300))) kit.letter('むふー', -36, -44, -8);
    if (kit.once('shrink', xq(K_SHRINK + 100))) kit.letter('しゅるる', 18, -30, 8);
    if (kit.once('toddle', xq(6_350))) kit.letter('てくてく', -10, -6, -4);
    if (kit.once('in', xq(BACK_IN + 100))) kit.letter('パタン', BOX_X - body.x - 28, -24, -8);

    // A big hand comes down and pats the box, twice.
    const hand = bell(e, 7_150, 7_300, 7_750, 7_900);
    if (hand > 0.01) {
      const down = 1 - hand;
      kit.front('patHand', bx + 6 + 30 * down, by - 46 - 30 * down - 4 * (1 - pat), -12, 1.5, hand);
    }
    for (let i = 0; i < PATS.length; i++) {
      if (kit.once(i === 0 ? 'pat0' : 'pat1', xq(PATS[i] ?? 0))) kit.letter('ぽん', BOX_X - body.x + 24, -44 - 8 * i, 8);
    }
    // Out it pops, itself again.
    if (kit.once('out', xq(POP))) {
      kit.shout('ポンッ', -40, -44, -8, 'paper', 1.4, 700);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        kit.spawn({ kind: 'puff', life: 360, x: bx + 18 * Math.cos(a), y: by - 20 + 18 * Math.sin(a), vx: 50 * Math.cos(a), vy: 40 * Math.sin(a), scale0: 1.4, scale1: 2.2 });
      }
    }

    return { mouth: dressed ? [0, 0] : null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { palmWindVortex, purifyingLightArrow, giantBoneBoomerang, flamingManeCharge, bambooMouthedKick };
