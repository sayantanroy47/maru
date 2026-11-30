/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/harpoons-and-cocoons.ts.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt } from '../physics';
import { lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;
const GROUND = 26;
const CLOAKS = ['p06CloakA', 'p06CloakB', 'p06CloakC', 'p06CloakD'] as const;

/**
 * A deliberate push or pull of the camera: from zoom `a` to `b` over [q0, q1]
 * on a smoothstep, evened out in log space so it reads as one steady move.
 */
const dolly = (q: number, q0: number, q1: number, a: number, b: number): number => a * Math.pow(b / a, smoothstep(q0, q1, q));

/** A scratch point, rewritten by whoever asks: no objects made per frame. */
const PT = { x: 0, y: 0 };

/** The soldier's kit: green cloak behind, gear at the hips, belt, cloak edges over the shoulders. */
function wearKit(kit: SuperKit, flying: number, e: number): void {
  if (flying > 0.2) kit.back(CLOAKS[Math.floor(e / 70) % 4]!, 0, 0, 0, 1, 1, 0.55 + 0.45 * flying);
  else kit.back('p06CloakSlack', 0, 0, 0, 1, 1, 1);
  kit.back('p35Gear', 0, 0, 0, 1, 1);
  kit.front('p35Belt', 0, 0, 0, 1, 1);
  kit.front('p06CloakEdge', 0, 0, 0, 1, 1);
}

// ── the spear volley ─────────────────────────────────────────────────────────

const TS_MS = 8_500;
const ts = (ms: number): number => ms / TS_MS;
/** The beats. */
const TS_WIRES = ts(250);
const TS_UP = ts(380);
const TS_OUT = ts(700);
const TS_SWING = ts(800);
const TS_LAND = ts(1_700);
const TS_RAISE = ts(2_100);
const TS_FIRE = ts(2_950);
const TS_HIT = TS_FIRE + ts(140);
const TS_YANK = ts(3_500);
const TS_BOOM = ts(4_100);
const TS_SQUAD = ts(4_600);
const TS_SLUMP = ts(5_900);
const TS_GONE = ts(6_350);
const TS_DUST = ts(7_000);
const TS_COUGH = [ts(7_350), ts(7_800)] as const;
/** The giant: where its feet stand, how big it is drawn, and where its nape sits in its own drawing. */
const AG_X = 178;
const AG_SCALE = 1.75;
const AG_NAPE = { x: 0, y: -104 };
/** The squad: where each hangs on its wire, where its wire is anchored, what it aims at on the giant, and when it fires. */
const SQUAD = [
  { x: -30, y: -170, ax: -70, ay: -360, tx: -22, ty: -82, fire: ts(4_950) },
  { x: 64, y: -236, ax: 30, ay: -420, tx: 4, ty: -122, fire: ts(5_230) },
  { x: 204, y: -262, ax: 240, ay: -420, tx: 30, ty: -100, fire: ts(5_510) },
] as const;
const SQUAD_FLIGHT = ts(120);
const SQUAD_FUSE = ts(380);
const TS_BOOMS = [TS_BOOM, SQUAD[0].fire + SQUAD_FLIGHT + SQUAD_FUSE, SQUAD[1].fire + SQUAD_FLIGHT + SQUAD_FUSE, SQUAD[2].fire + SQUAD_FLIGHT + SQUAD_FUSE] as const;

/** Where it is: yanked up and away to the upper left on its wires, then gliding back down out of it onto the ground. */
const swingIn = (q: number): { x: number; y: number } => {
  if (q < TS_SWING) {
    const up = Math.min(1, Math.max(0, (q - TS_UP) / (TS_OUT - TS_UP)));
    PT.x = q < TS_OUT ? -160 * up * up : -60;
    PT.y = q < TS_OUT ? -380 * up * up : -420;
    return PT;
  }
  const t = Math.min(1, Math.max(0, (q - TS_SWING) / (TS_LAND - TS_SWING)));
  const u = 1 - (1 - t) * (1 - t);
  PT.x = lerp(-60, 0, u);
  PT.y = -420 * Math.pow(1 - u, 1.7);
  return PT;
};
/** How far the giant leans (degrees, toward the right) and sinks, from each blast and then the slump. */
const giantLean = (q: number): number => {
  let lean = 0;
  for (let i = 0; i < TS_BOOMS.length; i++) {
    const t = ((q - TS_BOOMS[i]!) * TS_MS) / 1000;
    if (t > 0) lean += (i === 0 ? 5 : 2.4) * (1 - springAt(t, 1.4, 3.2));
  }
  return lean + 9 * smoothstep(TS_SLUMP, TS_SLUMP + ts(600), q);
};
const giantSink = (q: number): number => 46 * smoothstep(TS_SLUMP, TS_SLUMP + ts(600), q);
/** A point drawn on the giant, in the world (relative to where the mascot rests). */
const onGiant = (q: number, lx: number, ly: number): { x: number; y: number } => {
  const a = giantLean(q) * RAD;
  const sx = lx * AG_SCALE;
  const sy = ly * AG_SCALE;
  PT.x = AG_X + sx * Math.cos(a) - sy * Math.sin(a);
  PT.y = GROUND + giantSink(q) + sx * Math.sin(a) + sy * Math.cos(a);
  return PT;
};
/** Where its two forearms are, and the angle they aim at the nape along. */
const AIM_A = { x: 20, y: -4 };
const AIM_B = { x: 12, y: 9 };

/**
 * The spear volley. It swings in on its wires out of the upper left, cloak
 * streaming, and lands in a crouch before a towering plated giant that has its
 * back to it. Close: both forearm launchers come up and lock on the nape.
 * Wide: a spear streaks out trailing smoke and bites into the nape with a
 * thunk, a cord still running back to the launcher. A held breath; it yanks
 * the cord, and the fuse fizzes, blinking faster. Then the neck blows apart in
 * an orange-white fireball, plates tumbling down, and the giant staggers.
 * Wider: three more of its squad, hanging on their own wires all round the
 * giant, fire in turn: thunk... boom, thunk... boom, and the giant sinks to its
 * knees and boils away into steam. In the drifting dust it coughs, twice.
 */
const explodingHarpoonVolley: SuperpowerDef = {
  title: 'Exploding Harpoon Volley',
  ms: TS_MS,
  pose(p, { q, e, k }) {
    const flying = q > TS_UP && q < TS_LAND ? 1 : 0;
    const crouch = bell(q, 0, TS_WIRES - ts(100), TS_UP - ts(30), TS_UP);
    const land = bell(q, TS_LAND - ts(30), TS_LAND, TS_LAND + ts(200), TS_LAND + ts(450));
    const aim = bell(q, TS_RAISE - ts(150), TS_RAISE, TS_BOOM + ts(100), TS_BOOM + ts(400));
    const boom = bell(q, TS_BOOM, TS_BOOM + ts(40), TS_BOOM + ts(500), TS_BOOM + ts(800));
    const watch = bell(q, TS_BOOM + ts(500), TS_SQUAD, TS_GONE, TS_GONE + ts(300));
    const dusty = smoothstep(TS_DUST - ts(100), TS_DUST + ts(150), q);
    // In on the wires: a long glide, leaning into it, stretched along the swing.
    if (q < TS_LAND + ts(60)) {
      const at = swingIn(q);
      p.x += at.x * k;
      p.y += at.y * k;
      p.rot += (q < TS_SWING ? -20 : 16) * flying * k;
      p.stretch += 0.1 * flying * k;
      p.gazeX = lerp(p.gazeX, 0.8, flying * k);
    }
    // Crouched, looking up at the heights, before the wires yank it away.
    p.y += 4 * crouch * k;
    p.stretch -= 0.16 * crouch * k;
    p.gazeX = lerp(p.gazeX, -0.6, crouch * k);
    p.gazeY = lerp(p.gazeY, -0.8, crouch * k);
    blend(p, fierce, crouch * k);
    // Lands in a crouch, squashed, then rises.
    p.y += 5 * land * k;
    p.stretch -= 0.22 * land * k;
    blend(p, fierce, Math.max(flying, aim, watch) * k);
    // Aiming up at the nape, the whole body still.
    p.gazeX = lerp(p.gazeX, 0.75, Math.max(aim, watch) * k);
    p.gazeY = lerp(p.gazeY, -0.75, Math.max(aim, watch) * k);
    // The kick of the launcher, and the yank on the cord.
    const kick = q > TS_FIRE ? springAt(((q - TS_FIRE) * TS_MS) / 1000, 3, 7) : 0;
    p.x -= 4 * kick * aim * k;
    p.rot -= 6 * kick * aim * k;
    const yank = q > TS_YANK ? springAt(((q - TS_YANK) * TS_MS) / 1000, 2.4, 6) : 0;
    p.x -= 2.4 * yank * aim * k;
    blend(p, squeeze, bell(q, TS_YANK - ts(20), TS_YANK, TS_YANK + ts(120), TS_YANK + ts(220)) * k);
    // The blast: eyes thrown wide, shoved back by the light and the wind.
    blend(p, wide, boom * k);
    p.x -= 3 * boom * k;
    // The dust: half-lidded and annoyed, coughing twice.
    blend(p, halfLid, dusty * k);
    p.gazeX = lerp(p.gazeX, 0, dusty * k);
    p.gazeY = lerp(p.gazeY, 0.1, dusty * k);
    for (const at of TS_COUGH) {
      const c = bell(q, at - ts(20), at, at + ts(160), at + ts(320));
      blend(p, squeeze, c * k);
      p.stretch += 0.1 * c * k;
      p.y -= 2.4 * c * k;
      p.rot += 4 * c * k;
    }
    p.x += 0.5 * Math.sin(e / 23) * bell(q, TS_YANK, TS_YANK + ts(60), TS_BOOM - ts(20), TS_BOOM) * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const flying = q > TS_UP && q < TS_LAND ? 1 : 0;
    const world = smoothstep(0, ts(250), q);
    const gone = smoothstep(TS_GONE, TS_GONE + ts(650), q);

    // The shots, as glides rather than lurches: a slow pull out to a wide shot
    // as it is hauled away and swings back in; after the landing, a push in to
    // a medium shot on the launchers coming up; out again, so the launchers and
    // the nape are both in frame before the spear leaves, held wide for the
    // blasts and the squad; then a slow push in to a medium shot once the
    // giant is gone and the dust is settling.
    if (q < TS_LAND + ts(50)) {
      const t = smoothstep(0, ts(750), q);
      kit.camera(dolly(q, 0, ts(750), 1, 0.44), 84 * t);
    } else if (q < TS_RAISE + ts(250)) {
      const t = smoothstep(TS_LAND + ts(50), TS_RAISE + ts(250), q);
      kit.camera(dolly(q, TS_LAND + ts(50), TS_RAISE + ts(250), 0.44, 0.8), lerp(84, 30, t), 0, -3 * t);
    } else if (q < TS_BOOM) {
      const t = smoothstep(TS_RAISE + ts(250), TS_FIRE - ts(80), q);
      kit.camera(dolly(q, TS_RAISE + ts(250), TS_FIRE - ts(80), 0.8, 0.48), lerp(30, 88, t), 0, -3 * (1 - t));
    } else if (q < TS_DUST) {
      kit.camera(dolly(q, TS_BOOM, TS_SQUAD, 0.48, 0.41), 88);
    } else {
      const t = smoothstep(TS_DUST, TS_DUST + ts(850), q);
      kit.camera(dolly(q, TS_DUST, TS_DUST + ts(850), 0.41, 0.92), lerp(88, 4, t));
    }
    kit.shake(1.2 * bell(q, TS_YANK + ts(100), TS_BOOM - ts(250), TS_BOOM - ts(10), TS_BOOM));

    // ── The plated giant, back turned, steaming; it staggers, sinks and boils away.
    const giantAlpha = world * (1 - gone);
    if (giantAlpha > 0.01) {
      kit.back('p35PlatedGiant', wx + AG_X, wy + GROUND + giantSink(q), giantLean(q), AG_SCALE, giantAlpha);
      if (kit.every(260, 'agSteam')) {
        const at = onGiant(q, -30 + 60 * kit.random(), -40 - 80 * kit.random());
        kit.spawn({ kind: 'steamPuff', life: 1_500, x: at.x + wx, y: at.y + wy, vx: 6 * kit.flip(), vy: -26, scale0: 0.8, scale1: 2.2 + 0.6 * gone });
      }
    }
    if (q > TS_GONE && q < TS_GONE + ts(550) && kit.every(60, 'agBoil')) {
      const at = onGiant(q, -40 + 80 * kit.random(), -10 - 110 * kit.random());
      kit.spawn({ kind: 'steamPuff', life: 700, x: at.x + wx, y: at.y + wy, vx: 10 * kit.flip(), vy: -110, scale0: 1.4, scale1: 3 });
    }

    // ── Its own kit, and the wires it swings in on.
    wearKit(kit, flying, e);
    // First the pair that hauls it up and away out of the frame.
    if (q > TS_WIRES && q < TS_OUT) {
      const out = smoothstep(TS_WIRES, TS_WIRES + ts(90), q);
      for (let i = 0; i < 2; i++) {
        const hx = i === 0 ? -16 : 16;
        const dx = -170 + 40 * i + wx - hx;
        const dy = -420 + wy - 12;
        kit.front('p04Wire', hx, 12, Math.atan2(dy, dx) * DEG, 1, 1, (Math.hypot(dx, dy) * out) / 50);
      }
    }
    if (kit.once('wires', TS_WIRES)) {
      kit.shout('バシュッ', -50, -40, -10, 'paper', 1.4, 600);
      for (let side = -1; side <= 1; side += 2) kit.spawn({ kind: 'steamPuff', life: 600, x: side * 18, y: 14, vx: side * 40, vy: 10, drag: 2, scale0: 0.6, scale1: 1.6 });
    }
    if (kit.once('haul', TS_UP)) {
      kit.spawn({ kind: 'dust', life: 700, x: 0, y: 24, vx: 30, vy: -10, drag: 2, scale0: 2, scale1: 4 });
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'steamPuff', life: 800, x: -6 + 12 * kit.random(), y: 20, vx: 40 + 40 * kit.random(), vy: 30, drag: 2, scale0: 1, scale1: 2.4 });
    }
    if (q > TS_SWING && q < TS_LAND + ts(140)) {
      const reel = 1 - smoothstep(TS_LAND - ts(60), TS_LAND + ts(140), q);
      for (let i = 0; i < 2; i++) {
        const hx = i === 0 ? -16 : 16;
        const dx = -40 + 26 * i + wx - hx;
        const dy = -340 + wy - 12;
        const length = Math.hypot(dx, dy) * reel;
        kit.front('p04Wire', hx, 12, Math.atan2(dy, dx) * DEG, 1, 1, length / 50);
      }
      if (flying && kit.every(60, 'gas')) kit.spawn({ kind: 'steamPuff', life: 600, x: -20, y: 14, vx: -60, vy: 10, drag: 2.5, scale0: 0.5, scale1: 1.4 });
    }
    if (kit.once('land', TS_LAND)) {
      kit.jolt(3);
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'dust', life: 700, x: side * 16, y: 24, vx: side * 50 + 30, vy: -8, drag: 2, scale0: 1.4, scale1: 3.4 });
        kit.spawn({ kind: 'steamPuff', life: 600, x: side * 20, y: 16, vx: side * 30, vy: -10, drag: 2, scale0: 0.5, scale1: 1.2 });
      }
    }

    // ── The forearms and their launchers: down at its sides, then up and locked on the nape.
    const nape = onGiant(q, AG_NAPE.x, AG_NAPE.y);
    const napeX = nape.x;
    const napeY = nape.y;
    const raise = smoothstep(TS_RAISE - ts(150), TS_RAISE, q) * (1 - smoothstep(TS_SQUAD, TS_SQUAD + ts(250), q));
    const kick = q > TS_FIRE ? springAt(((q - TS_FIRE) * TS_MS) / 1000, 3, 7) : 0;
    const yank = smoothstep(TS_YANK - ts(30), TS_YANK + ts(20), q) * (1 - smoothstep(TS_BOOM, TS_BOOM + ts(200), q));
    // A fist to its mouth while it coughs.
    const coughHand = bell(q, TS_COUGH[0] - ts(120), TS_COUGH[0], TS_COUGH[1] + ts(250), TS_COUGH[1] + ts(450));
    const restAX = q < TS_LAND ? 24 : lerp(26, 7, coughHand);
    const restAY = q < TS_LAND ? 10 : lerp(3, 13, coughHand);
    const handAX = lerp(restAX, AIM_A.x - 6 * kick - 12 * yank, raise);
    const handAY = lerp(restAY, AIM_A.y + 4 * kick + 8 * yank, raise);
    const handBX = lerp(q < TS_LAND ? -25 : -26, AIM_B.x - 5 * kick, raise);
    const handBY = lerp(q < TS_LAND ? 12 : 3, AIM_B.y + 4 * kick, raise);
    const aimA = Math.atan2(napeY + wy - handAY, napeX + wx - handAX) * DEG;
    const aimB = Math.atan2(napeY + wy - handBY, napeX + wx - handBX) * DEG;
    const angA = lerp(q < TS_LAND ? 20 : lerp(50, 70, coughHand), aimA - 4 * kick, raise);
    const angB = lerp(q < TS_LAND ? 160 : 130, aimB - 4 * kick, raise);
    const firedA = q > TS_FIRE;
    kit.front(firedA ? 'p35LauncherEmpty' : 'p35Launcher', handBX, handBY, angB, 1.05);
    kit.front('hand', handBX, handBY, 0, 1);
    kit.front(firedA ? 'p35LauncherEmpty' : 'p35Launcher', handAX, handAY, angA, 1.1);
    kit.front('hand', handAX, handAY, 0, 1);
    if (kit.once('clack', TS_RAISE)) {
      kit.shout('ガチャッ', -44, -40, -8, 'paper', 1.1, 600);
      kit.spawn({ kind: 'p35Glitter', life: 380, x: handAX + 30, y: handAY - 20, scale0: 0.6, scale1: 1.4, spin: 120 });
    }

    // ── The shot: muzzle flash, the spear streaking to the nape trailing smoke, and the thunk.
    const ca = Math.cos(angA * RAD);
    const sa = Math.sin(angA * RAD);
    const muzzleX = handAX + 36 * ca;
    const muzzleY = handAY + 36 * sa;
    const flight = Math.min(1, Math.max(0, (q - TS_FIRE) / (TS_HIT - TS_FIRE)));
    const toNapeX = napeX + wx;
    const toNapeY = napeY + wy;
    const spearX = lerp(muzzleX + 8 * ca, toNapeX, flight);
    const spearY = lerp(muzzleY + 8 * sa, toNapeY, flight);
    const spearAng = Math.atan2(toNapeY - muzzleY, toNapeX - muzzleX) * DEG;
    const muzzle = bell(q, TS_FIRE - ts(5), TS_FIRE, TS_FIRE + ts(60), TS_FIRE + ts(110));
    if (muzzle > 0.01) kit.front('p35Muzzle', muzzleX, muzzleY, angA, 1.3 * muzzle, muzzle);
    if (kit.once('fire', TS_FIRE)) {
      kit.jolt(3);
      kit.shout('バシュッ', -40, -30, -10, 'paper', 1.5, 700);
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'smokePuff', life: 900, x: muzzleX, y: muzzleY, vx: 20 * ca - 20 * kit.random(), vy: 20 * sa - 10, drag: 2, scale0: 0.6, scale1: 1.6 });
    }
    // The trail: from the muzzle to the spear while it flies, then thinning away where it hung.
    const trail = q > TS_FIRE ? 1 - smoothstep(TS_HIT + ts(200), TS_HIT + ts(1_300), q) : 0;
    if (trail > 0.01) {
      const length = Math.hypot(spearX - muzzleX, spearY - muzzleY);
      kit.front('p35Trail', muzzleX, muzzleY, spearAng, 1 + 0.8 * smoothstep(TS_HIT, TS_HIT + ts(900), q), trail, length / 50 / (1 + 0.8 * smoothstep(TS_HIT, TS_HIT + ts(900), q)));
    }
    if (q > TS_FIRE && q < TS_HIT && kit.every(20, 'trailPuffs')) {
      kit.spawn({ kind: 'smokePuff', life: 1_400, x: spearX - 10 * ca, y: spearY - 10 * sa, vx: -6, vy: -8, drag: 1, scale0: 0.5, scale1: 1.4 });
    }
    // The spear, in flight and then stuck fast, its cord running back to the launcher until the blast.
    const lean = giantLean(q);
    if (q > TS_FIRE && q < TS_BOOM) {
      const stuck = q >= TS_HIT;
      if (stuck) kit.front('p35Crack', toNapeX, toNapeY, lean, 1.6);
      kit.front('p35Spear', spearX, spearY, spearAng + (stuck ? lean : 0), 1.5);
      const cord = Math.hypot(spearX - 40 * Math.cos(spearAng * RAD) - muzzleX, spearY - 40 * Math.sin(spearAng * RAD) - muzzleY);
      if (q > TS_HIT) kit.front('p04Wire', muzzleX, muzzleY, Math.atan2(spearY - 40 * Math.sin(spearAng * RAD) - muzzleY, spearX - 40 * Math.cos(spearAng * RAD) - muzzleX) * DEG, 0.7, 1, cord / 50 / 0.7);
    }
    if (kit.once('thunk', TS_HIT)) {
      kit.jolt(2);
      kit.shout('ドスッ', toNapeX - 30, toNapeY - 34, -8, 'paper', 1.8, 900);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'pebble', life: 2_400, x: toNapeX, y: toNapeY, vx: -60 + 50 * kit.random(), vy: -60 - 60 * kit.random(), gravity: 520, floor: GROUND + wy, bounce: 0.35, spin: 400, scale0: 1.4, scale1: 1.2 });
      }
    }
    // The cord yanked: a click, and the fuse fizzes, blinking faster and faster.
    if (kit.once('yank', TS_YANK)) kit.shout('カチッ', handAX - 30, handAY - 26, 6, 'paper', 1.3, 600);
    if (q > TS_YANK && q < TS_BOOM) {
      const t = (q - TS_YANK) / (TS_BOOM - TS_YANK);
      const blink = Math.sin(t * t * 70) > 0 ? 1 : 0.35;
      const tailX = toNapeX - 40 * Math.cos((spearAng + lean) * RAD);
      const tailY = toNapeY - 40 * Math.sin((spearAng + lean) * RAD);
      kit.front('p35Fuse', tailX, tailY, e / 3, 1.1 + 0.6 * t, blink);
      if (kit.every(60, 'fizz')) kit.spawn({ kind: 'spark', life: 360, x: tailX, y: tailY, vx: -40 + 80 * kit.random(), vy: -50 * kit.random(), gravity: 300, scale0: 0.8, scale1: 0.2, spin: 400 });
      if (kit.once('fizzText', TS_YANK + ts(150))) kit.shout('ジジジ…', toNapeX - 70, toNapeY + 30, 4, 'fxOrange', 1.1, 800);
    }

    // ── The blasts: the nape first, then the squad's three.
    for (let i = 0; i < TS_BOOMS.length; i++) {
      const at = TS_BOOMS[i]!;
      const big = i === 0 ? 1 : 0.72;
      const lx = i === 0 ? AG_NAPE.x : SQUAD[i - 1]!.tx;
      const ly = i === 0 ? AG_NAPE.y : SQUAD[i - 1]!.ty;
      const where = onGiant(Math.min(q, at + ts(100)), lx, ly);
      const bx = where.x + wx;
      const by = where.y + wy;
      const grow = smoothstep(at, at + ts(220), q);
      const fade = 1 - smoothstep(at + ts(300), at + ts(1_100), q);
      if (q > at && fade > 0.01) {
        kit.front('veilWhite', bx, by, 0, 0.9 * big, 0.5 * bell(q, at, at + ts(20), at + ts(80), at + ts(200)));
        kit.front(Math.floor(e / 60) % 2 === 0 ? 'p35BlastA' : 'p35BlastB', bx, by, e / 9, big * (0.6 + 2.7 * grow), fade);
      }
      if (kit.once(`boom${i}`, at)) {
        kit.jolt(i === 0 ? 9 : 6);
        kit.shout(i === 0 ? 'ドォォン!!' : 'ドンッ', bx - 50 - 10 * i, by - 70 + 10 * i, -8 + 6 * i, 'fxOrange', i === 0 ? 2.6 : 1.8, 1_200);
        kit.spawn({ kind: 'shockRing', life: i === 0 ? 600 : 380, x: bx, y: by, scale0: 0.6 * big, scale1: (i === 0 ? 4.6 : 2.4) * big });
        for (let j = 0; j < (i === 0 ? 6 : 3); j++) {
          const a = (j / 6) * Math.PI * 2 + kit.random();
          kit.spawn({ kind: 'p35Smoke', life: i === 0 ? 2_600 : 1_700, x: bx + 14 * Math.cos(a), y: by + 10 * Math.sin(a), vx: 70 * Math.cos(a), vy: 40 * Math.sin(a) - 30, drag: 1.6, scale0: 0.7 * big, scale1: 2 * big, spin: 20 * kit.flip() });
        }
        for (let j = 0; j < (i === 0 ? 8 : 4); j++) {
          kit.spawn({ kind: 'p35Plate', life: i === 0 ? 2_300 : 1_300, x: bx, y: by, vx: -90 + 180 * kit.random(), vy: -120 - 160 * kit.random(), gravity: 480, floor: GROUND + wy, bounce: 0.38, spin: 500 * kit.flip(), scale0: 1.8, scale1: 1.6 });
        }
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * Math.PI * 2;
          kit.spawn({ kind: 'spark', life: 600, x: bx, y: by, vx: 220 * Math.cos(a), vy: 220 * Math.sin(a), drag: 3.4, scale0: 1.4, scale1: 0.3, spin: 300 });
        }
      }
      // Steam pouring from the wound afterwards.
      if (q > at + ts(400) && q < TS_GONE && kit.every(180, `wound${i}`)) {
        kit.spawn({ kind: 'steamPuff', life: 1_300, x: bx, y: by, vx: 10 * kit.flip(), vy: -40, scale0: 1, scale1: 2.6 });
      }
    }
    const glare = bell(q, TS_BOOM, TS_BOOM + ts(30), TS_BOOM + ts(300), TS_BOOM + ts(900));
    kit.flash(bell(q, TS_BOOM - ts(5), TS_BOOM, TS_BOOM + ts(40), TS_BOOM + ts(70)));
    if (glare > 0.01) kit.tint('fxGold', 0.16 * glare);

    // ── The squad, each hanging on its own wire round the giant: in, aim, fire, and away up their wires.
    const squadIn = smoothstep(TS_SQUAD, TS_SQUAD + ts(250), q) * (1 - smoothstep(TS_GONE - ts(200), TS_GONE + ts(150), q));
    if (squadIn > 0.01) {
      for (let i = 0; i < SQUAD.length; i++) {
        const s = SQUAD[i]!;
        const drop = (1 - squadIn) * 60;
        const sway = 4 * Math.sin(e / 300 + i * 2);
        const x = s.x + wx + sway;
        const y = s.y + wy - drop;
        const scale = 0.56;
        const wire = Math.hypot(s.ax - s.x, s.ay - s.y + drop);
        kit.front('p04Wire', x, y - 6, Math.atan2(s.ay - s.y + drop + 6, s.ax - s.x - sway) * DEG, 0.8, 1, wire / 50 / 0.8);
        kit.front('p06CloakSlack', x, y, 0, scale, 1, i === 2 ? -1 : 1);
        kit.front('buddy', x, y, 0, scale, 1);
        kit.front('p35Gear', x, y, 0, scale, 1);
        const target = onGiant(Math.min(q, s.fire), s.tx, s.ty);
        const tx = target.x + wx;
        const ty = target.y + wy;
        const hx = x + (i === 2 ? -10 : 10);
        const hy = y + 2;
        const ang = Math.atan2(ty - hy, tx - hx) * DEG;
        const fired = q > s.fire;
        const recoil = fired ? springAt(((q - s.fire) * TS_MS) / 1000, 3, 7) : 0;
        kit.front(fired ? 'p35LauncherEmpty' : 'p35Launcher', hx - 3 * recoil * Math.cos(ang * RAD), hy - 3 * recoil * Math.sin(ang * RAD), ang, 0.7);
        kit.front('hand', hx, hy, 0, 0.6);
        // Its spear: a streak, a thunk, the fuse, then the blast takes it.
        const sFlight = Math.min(1, Math.max(0, (q - s.fire) / SQUAD_FLIGHT));
        const mx = hx + 24 * Math.cos(ang * RAD);
        const my = hy + 24 * Math.sin(ang * RAD);
        const boomAt = TS_BOOMS[i + 1]!;
        if (fired && q < boomAt) {
          const px = lerp(mx, tx, sFlight);
          const py = lerp(my, ty, sFlight);
          kit.front('p35Trail', mx, my, ang, 1, 1 - smoothstep(s.fire + SQUAD_FLIGHT, boomAt, q), Math.hypot(px - mx, py - my) / 50);
          kit.front('p35Spear', px, py, ang, 1);
          if (sFlight >= 1) kit.front('p35Fuse', px - 20 * Math.cos(ang * RAD), py - 20 * Math.sin(ang * RAD), e / 3, 0.9, Math.sin(e / 30) > 0 ? 1 : 0.4);
        }
        if (kit.once(`squadFire${i}`, s.fire)) kit.spawn({ kind: 'smokePuff', life: 700, x: mx, y: my, vx: 10, vy: -10, drag: 2, scale0: 0.4, scale1: 1.2 });
        if (kit.once(`squadThunk${i}`, s.fire + SQUAD_FLIGHT)) kit.shout('ドスッ', tx + (i === 2 ? 10 : -50), ty - 24, -6, 'paper', 1.1, 500);
      }
    }

    // ── The dust settling over it: a grey haze, motes drifting down; it coughs.
    const dust = bell(q, TS_DUST - ts(150), TS_DUST, 0.93, 0.995);
    if (dust > 0.01) {
      kit.front('p35Haze', 0, 4, 0, 1, 0.55 * dust);
      if (kit.every(70, 'motes')) kit.spawn({ kind: 'dust', life: 1_400, x: -50 + 100 * kit.random(), y: -60 - 20 * kit.random(), vx: 6 * kit.flip(), vy: 40, scale0: 1.2, scale1: 0.8 });
    }
    for (let i = 0; i < TS_COUGH.length; i++) {
      if (kit.once(`cough${i}`, TS_COUGH[i]!)) {
        kit.shout('ゲホッ', 18 + 8 * i, -34 - 6 * i, 10, 'paper', 1.2, 600);
        for (let j = 0; j < 3; j++) kit.spawn({ kind: 'p35SmokePale', life: 700, x: 4, y: 12, vx: 30 + 30 * kit.random(), vy: -10 - 20 * kit.random(), drag: 2, scale0: 0.1, scale1: 0.35 });
      }
    }
    let cough = 0;
    for (const at of TS_COUGH) cough = Math.max(cough, bell(q, at - ts(20), at, at + ts(160), at + ts(320)));
    return { mouth: cough > 0.05 ? [0.7 * cough, 0] : glare > 0.1 ? [0.5 * glare, 0] : q > TS_FIRE && q < TS_HIT + ts(100) ? [0.2, 0] : null, head: null };
  },
};

// ── the spinning blade vortex ────────────────────────────────────────────────

const SV_MS = 8_000;
const sv = (ms: number): number => ms / SV_MS;
/** The beats. */
const SV_HOOK = sv(650);
const SV_REEL = sv(850);
const SV_PATH = [sv(1_000), sv(1_650), sv(2_350), sv(2_850)] as const;
const SV_SLICE = sv(2_880);
const SV_FALL = sv(3_150);
const SV_DOWN = sv(4_450);
const SV_LAND = sv(4_700);
const SV_FLICK = sv(5_050);
const SV_HANKY = sv(5_400);
const SV_WIPE = [sv(5_550), sv(6_050), sv(6_550)] as const;
const SV_TCH = sv(6_650);
const SV_STEAM = sv(6_850);
const SV_DROP = sv(7_150);
const SV_HOP = sv(7_450);
const SV_HOME = sv(7_850);
/** The hairy giant: where its feet stand and how big it is drawn. */
const BX = 190;
const BS = 1.5;
/** The path up its arm, in its own drawing: the wrist, the elbow, the shoulder, the nape. */
const ARM_PATH = [
  [-86, -22],
  [-54, -66],
  [-14, -102],
  [6, -124],
] as const;
/** Where it lands on the fallen giant's back, and where it stands once there. */
const PERCH = { x: BX - 100 * BS, y: -77 };
/** Cuts left along the arm as the spin passes: how far along (0..1) and which side of the line. */
const GASH_AT = [0.06, 0.14, 0.22, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86] as const;

/** A point in the giant's drawing, in the world. */
const apeAt = (nx: number, ny: number): { x: number; y: number } => {
  PT.x = BX + nx * BS;
  PT.y = GROUND + ny * BS;
  return PT;
};
/** Where the spin is along the arm (0 at the wrist, 1 at the nape) at this moment. */
const pathOf = (q: number): number => {
  if (q <= SV_PATH[0]) return 0;
  for (let i = 0; i < 3; i++) {
    const a = SV_PATH[i]!;
    const b = SV_PATH[i + 1]!;
    if (q <= b) return (i + (q - a) / (b - a)) / 3;
  }
  return 1;
};
/** A point on the path, and the direction of travel there (degrees), for 0..1. */
const DRILL = { x: 0, y: 0, dir: 0 };
const drillAt = (s: number): typeof DRILL => {
  const f = Math.min(2.9999, Math.max(0, s * 3));
  const i = Math.floor(f);
  const t = f - i;
  const [ax, ay] = ARM_PATH[i]!;
  const [bx, by] = ARM_PATH[i + 1]!;
  DRILL.x = BX + lerp(ax, bx, t) * BS;
  DRILL.y = GROUND + lerp(ay, by, t) * BS;
  DRILL.dir = Math.atan2(by - ay, bx - ax) * DEG;
  return DRILL;
};
/** How far the giant has toppled (degrees, forward to the left). Slow at first, then all at once. */
const toppled = (q: number): number => {
  const t = Math.min(1, Math.max(0, (q - SV_FALL) / (SV_DOWN - SV_FALL)));
  return -64 * Math.pow(t, 2.4);
};
/** Where the body is: home, reeled to the wrist, spiralling up the arm, leaping off the nape, on the giant's back, home. */
const BODY = { x: 0, y: 0 };
const bodyAt = (q: number): typeof BODY => {
  if (q < SV_REEL) {
    BODY.x = 0;
    BODY.y = 0;
  } else if (q < SV_PATH[0]) {
    const t = (q - SV_REEL) / (SV_PATH[0] - SV_REEL);
    const at = drillAt(0);
    BODY.x = at.x * t * t;
    BODY.y = at.y * t * t;
  } else if (q < SV_SLICE) {
    const at = drillAt(pathOf(q));
    BODY.x = at.x;
    BODY.y = at.y;
  } else if (q < SV_LAND) {
    // Off the nape in a long slow arc, over and down onto the falling giant's back.
    const t = (q - SV_SLICE) / (SV_LAND - SV_SLICE);
    const u = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
    const from = drillAt(1);
    const x0 = from.x;
    const y0 = from.y;
    BODY.x = lerp(x0, PERCH.x, u);
    BODY.y = lerp(y0, PERCH.y, u) - 4 * 70 * u * (1 - u);
  } else if (q < SV_DROP) {
    BODY.x = PERCH.x;
    BODY.y = PERCH.y;
  } else if (q < SV_HOP) {
    // The giant boils away under it and it drops to the ground.
    const t = Math.min(1, (q - SV_DROP) / (SV_HOP - SV_DROP - sv(80)));
    BODY.x = PERCH.x;
    BODY.y = lerp(PERCH.y, 0, t * t);
  } else {
    const t = Math.min(1, (q - SV_HOP) / (SV_HOME - SV_HOP));
    BODY.x = lerp(PERCH.x, 0, t);
    BODY.y = -22 * 4 * t * (1 - t);
  }
  return BODY;
};

/**
 * The spinning blade vortex. Bored and cold-eyed, two long blades held
 * backhanded, it stands before a huge hairy long-armed giant that reaches down
 * at it. Hooks bite into the giant's wrist; it is reeled in, and the moment it
 * arrives it is spinning: a drill of silver steel and wind running up the arm,
 * wrist, elbow, shoulder, leaving a spiral of cuts that burst with steam. At
 * the nape, one crescent of white light. It leaps clear in a long slow arc as
 * the giant, limp, topples forward and hits the ground, and it lands lightly on
 * the fallen giant's back. It flicks the steam off its blades, takes out a
 * handkerchief and wipes each one, distastefully, and clicks its tongue. The
 * giant boils away beneath it; it drops to the ground and hops home.
 */
const spinningBladeVortex: SuperpowerDef = {
  title: 'Spinning Blade Vortex',
  ms: SV_MS,
  pose(p, { q, e, k }) {
    const at = bodyAt(q);
    p.x += at.x * k;
    p.y += at.y * k;
    const spin = bell(q, SV_PATH[0] - sv(60), SV_PATH[0], SV_SLICE, SV_SLICE + sv(80));
    const leap = bell(q, SV_SLICE, SV_SLICE + sv(80), SV_LAND - sv(60), SV_LAND);
    const land = bell(q, SV_LAND - sv(20), SV_LAND, SV_LAND + sv(150), SV_LAND + sv(400));
    const drop = bell(q, SV_HOP - sv(100), SV_HOP - sv(60), SV_HOP + sv(40), SV_HOP + sv(200));
    // Cold, bored eyes from first to last, looking at the job.
    blend(p, halfLid, k);
    blend(p, fierce, 0.35 * k);
    p.gazeX = lerp(p.gazeX, 0.7, (1 - smoothstep(SV_LAND, SV_FLICK, q)) * k);
    p.gazeY = lerp(p.gazeY, -0.3, (1 - smoothstep(SV_LAND, SV_FLICK, q)) * k);
    // Reeled in: stretched along the wire.
    const reel = bell(q, SV_REEL - sv(20), SV_REEL, SV_PATH[0] - sv(20), SV_PATH[0]);
    p.stretch += 0.16 * reel * k;
    p.rot += 30 * reel * k;
    // The spin: the whole body whirls over and over.
    p.rot += ((e * 2.2) % 360) * spin * k;
    p.stretch += 0.08 * spin * k;
    // The leap: one slow turn in the air.
    p.rot -= 360 * smoothstep(SV_SLICE, SV_LAND - sv(200), q) * leap * k;
    // Landings: a soft squash.
    p.stretch -= 0.2 * Math.max(land, drop) * k;
    p.y += 3 * Math.max(land, drop) * k;
    // Looking down the blade while it wipes; a sideways glance of distaste at the tut.
    const wipe = bell(q, SV_WIPE[0] - sv(100), SV_WIPE[0], SV_WIPE[2], SV_WIPE[2] + sv(100));
    p.gazeX = lerp(p.gazeX, q < SV_WIPE[1] ? 0.7 : -0.7, wipe * k);
    p.gazeY = lerp(p.gazeY, 0.2, wipe * k);
    const tch = bell(q, SV_TCH - sv(40), SV_TCH, SV_TCH + sv(250), SV_TCH + sv(400));
    p.gazeX = lerp(p.gazeX, -0.8, tch * k);
    p.rot -= 4 * tch * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const world = smoothstep(0, sv(250), q) * (1 - smoothstep(SV_STEAM, SV_STEAM + sv(500), q));
    const spinning = q > SV_PATH[0] - sv(60) && q < SV_SLICE + sv(60);
    const s = pathOf(q);

    // The shots: wide while it climbs the arm and the giant falls; medium on it
    // standing on the giant's back; medium again as it hops home.
    // The pull out at the start and the push in after the giant lands are slow
    // glides, the pan riding the same curve, so nothing slides out of frame.
    const climbTilt = 3 * smoothstep(SV_PATH[0] - sv(200), SV_PATH[0], q) * (1 - smoothstep(SV_SLICE, SV_SLICE + sv(300), q));
    if (q < SV_DOWN) kit.camera(dolly(q, 0, sv(950), 1, 0.36), 110 * smoothstep(0, sv(950), q), 0, climbTilt);
    else if (q < SV_HOP) kit.camera(dolly(q, SV_DOWN, SV_DOWN + sv(900), 0.36, 0.82), lerp(110, PERCH.x - 6, smoothstep(SV_DOWN, SV_DOWN + sv(900), q)));
    else kit.camera(dolly(q, SV_HOP, SV_HOME, 0.82, 1), lerp(PERCH.x - 6, 0, smoothstep(SV_HOP, SV_HOME, q)));
    kit.shake(0.8 * (spinning ? 1 : 0));

    // ── The giant: reaching, then limp and toppling, then face down; boiling away at the end.
    if (world > 0.01) {
      if (q < SV_SLICE) kit.back('p35Ape', wx + BX, wy + GROUND, 0, BS, world);
      else if (q < SV_DOWN) kit.back('p35ApeLimp', wx + BX, wy + GROUND, toppled(q), BS, world);
      else kit.back('p35ApeDown', wx + BX, wy + GROUND, 0, BS, world);
      // A breath of steam from its mouth now and then while it stands.
      if (q < SV_SLICE && kit.every(700, 'breath')) {
        const m = apeAt(-40, -112);
        kit.spawn({ kind: 'steamPuff', life: 900, x: m.x + wx, y: m.y + wy, vx: -30, vy: -10, drag: 1.5, scale0: 0.6, scale1: 1.6 });
      }
    }
    if (q > SV_STEAM && q < SV_STEAM + sv(450) && kit.every(70, 'boil')) {
      kit.spawn({ kind: 'steamPuff', life: 800, x: wx + BX - 270 * kit.random(), y: wy + GROUND - 10 - 40 * kit.random(), vx: 8 * kit.flip(), vy: -110, scale0: 1, scale1: 2.4 });
    }

    // ── The hooks: two wires from its hips biting into the forearm by the wrist, reeled in.
    if (q > SV_HOOK && q < SV_PATH[0] + sv(40)) {
      const out = smoothstep(SV_HOOK, SV_HOOK + sv(80), q);
      for (let i = 0; i < 2; i++) {
        const hx = i === 0 ? -14 : 14;
        const a = apeAt(i === 0 ? -72 : -80, i === 0 ? -40 : -28);
        const dx = a.x + wx - hx;
        const dy = a.y + wy - 12;
        const length = Math.hypot(dx, dy) * out;
        const ang = Math.atan2(dy, dx);
        kit.front('p04Wire', hx, 12, ang * DEG, 1, 1, length / 50);
        kit.front('gearAnchor', hx + Math.cos(ang) * length, 12 + Math.sin(ang) * length, ang * DEG, 1.8);
      }
    }
    if (kit.once('hook', SV_HOOK)) {
      kit.shout('バシュッ', -46, -46, -10, 'paper', 1.4, 600);
      for (let side = -1; side <= 1; side += 2) kit.spawn({ kind: 'steamPuff', life: 500, x: side * 18, y: 14, vx: side * 30, vy: 6, drag: 2, scale0: 0.5, scale1: 1.3 });
    }
    if (kit.once('reel', SV_REEL)) {
      kit.spawn({ kind: 'dust', life: 700, x: 0, y: 24, vx: -40, vy: -6, drag: 2, scale0: 2, scale1: 4 });
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'steamPuff', life: 700, x: -14, y: 16, vx: -70 * kit.random(), vy: 10, drag: 2, scale0: 0.8, scale1: 2 });
    }

    // ── Its kit: cloak, gear, belt; hidden in the blur of the spin.
    if (!spinning) wearKit(kit, q > SV_SLICE && q < SV_LAND ? 1 : 0, e);

    // ── The spiral of cuts it leaves up the arm, each bursting with steam; gone limp with the arm at the cut.
    for (let i = 0; i < GASH_AT.length; i++) {
      const at = GASH_AT[i]!;
      if (s < at || q > SV_SLICE + sv(100)) continue;
      const g = drillAt(at);
      const side = i % 2 === 0 ? 1 : -1;
      const nx = -Math.sin(g.dir * RAD) * 7 * side;
      const ny = Math.cos(g.dir * RAD) * 7 * side;
      const fresh = 1 - smoothstep(0, 0.08, s - at);
      kit.front('p35Gash', g.x + nx + wx, g.y + ny + wy, g.dir + 62, 1.6 + 0.6 * fresh, q > SV_SLICE ? 1 - smoothstep(SV_SLICE, SV_SLICE + sv(100), q) : 1);
    }
    if (q > SV_PATH[0] && q < SV_SLICE && kit.every(70, 'cutSteam')) {
      const g = drillAt(Math.max(0, s - 0.04 - 0.04 * kit.random()));
      kit.spawn({ kind: kit.random() < 0.5 ? 'p06Steam' : 'steamPuff', life: 800, x: g.x + wx, y: g.y + wy, vx: -70 + 140 * kit.random(), vy: -40 - 50 * kit.random(), drag: 1.4, scale0: 0.6, scale1: 1.8 });
    }
    // The spin itself: the drill of blade-light along the arm, the body a blur inside it.
    if (spinning) {
      const at = drillAt(s);
      const frame = Math.floor(e / 40) % 3;
      kit.fade(0.4);
      kit.front(frame === 0 ? 'p35DrillA' : frame === 1 ? 'p35DrillB' : 'p35DrillC', 0, 0, at.dir, 1.15, 1);
      if (kit.every(60, 'spinSparks')) {
        kit.spawn({ kind: 'spark', life: 300, x: 20 * kit.flip(), y: -10 + 20 * kit.random(), vx: -80 + 160 * kit.random(), vy: -80 * kit.random(), drag: 3, scale0: 1, scale1: 0.3, spin: 400 });
      }
      if (kit.once('zubaba', SV_PATH[0] + sv(150))) kit.shout('ズバババババッ', -90, -70, -12, 'paper', 1.7, 1_600);
    }

    // ── The nape: one crescent of light, a white frame, steam bursting, and a jolt.
    const cut = bell(q, SV_SLICE - sv(10), SV_SLICE, SV_SLICE + sv(90), SV_SLICE + sv(230));
    if (cut > 0.01) {
      const n = drillAt(1);
      kit.front('p35Crescent', n.x + wx + 14, n.y + wy + 6, 160, 1.4 + 0.3 * cut, cut);
    }
    kit.flash(bell(q, SV_SLICE - sv(5), SV_SLICE, SV_SLICE + sv(40), SV_SLICE + sv(70)));
    if (kit.once('slice', SV_SLICE)) {
      const n = drillAt(1);
      kit.jolt(5);
      kit.shout('ザンッ', n.x + wx + 24, n.y + wy - 40, 10, 'paper', 2.4, 1_000);
      // The steam bursts back and up from the cut, away from the way it leaps (to the left).
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'steamPuff', life: 1_100, x: n.x + wx + 12, y: n.y + wy + 4, vx: 70 + 90 * kit.random(), vy: -10 - 50 * kit.random(), drag: 1.6, scale0: 0.7, scale1: 1.9 });
      }
      kit.spawn({ kind: 'shockRing', life: 300, x: n.x + wx + 8, y: n.y + wy, scale0: 0.4, scale1: 2 });
      // The cuts all burst at once as the arm goes limp.
      for (const at of GASH_AT) {
        const g = drillAt(at);
        kit.spawn({ kind: 'p06Steam', life: 1_000, x: g.x + wx, y: g.y + wy, vx: -20 + 60 * kit.random(), vy: -30 - 30 * kit.random(), drag: 1.4, scale0: 0.5, scale1: 1.2 });
      }
    }
    // Hit the ground: a thud, a jolt, a long wave of dust.
    if (kit.once('down', SV_DOWN)) {
      kit.jolt(8);
      kit.shout('ズズゥン', wx + BX - 200, wy - 40, -6, 'paper', 2, 1_100);
      for (let i = 0; i < 10; i++) {
        kit.spawn({ kind: 'p35SmokePale', life: 1_100, x: wx + BX - 280 * kit.random(), y: wy + GROUND - 6, vx: -60 + 120 * kit.random(), vy: -30 - 30 * kit.random(), drag: 1.6, scale0: 0.6, scale1: 1.6 });
      }
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'pebble', life: 2_200, x: wx + BX - 260 * kit.random(), y: wy + GROUND - 4, vx: -80 + 160 * kit.random(), vy: -100 - 80 * kit.random(), gravity: 520, floor: GROUND + wy, bounce: 0.4, spin: 400, scale0: 1.4, scale1: 1.2 });
      }
    }
    if (kit.once('land', SV_LAND)) {
      kit.jolt(2);
      kit.spawn({ kind: 'steamPuff', life: 600, x: -18, y: 22, vx: -24, vy: -6, drag: 2, scale0: 0.6, scale1: 1.4 });
      kit.spawn({ kind: 'steamPuff', life: 600, x: 18, y: 22, vx: 24, vy: -6, drag: 2, scale0: 0.6, scale1: 1.4 });
      kit.shout('スタッ', 26, -36, 8, 'paper', 1.1, 600);
    }
    if (kit.once('drop', SV_HOP - sv(80))) {
      kit.jolt(3);
      kit.spawn({ kind: 'dust', life: 600, x: 0, y: 24, vx: 0, vy: -6, drag: 2, scale0: 2, scale1: 4.4 });
    }

    // ── The blades: backhanded at its sides; out in the blur; flicked; held out to be wiped.
    const flick = q > SV_FLICK ? springAt(((q - SV_FLICK) * SV_MS) / 1000, 2.2, 7) : 0;
    const wipeA = bell(q, SV_WIPE[0] - sv(120), SV_WIPE[0], SV_WIPE[1] - sv(40), SV_WIPE[1] + sv(60));
    const wipeB = bell(q, SV_WIPE[1] - sv(40), SV_WIPE[1] + sv(60), SV_WIPE[2] - sv(40), SV_WIPE[2] + sv(80));
    if (!spinning) {
      const flicking = q > SV_FLICK && q < SV_FLICK + sv(400) ? flick : 0;
      // Right hand: at its side, or held out flat to the right to be wiped.
      const rx = lerp(26, 24, wipeA) + lerp(0, -50, wipeB);
      const ry = lerp(4, -2, wipeA);
      const rAng = lerp(40 - 50 * flicking, -8, wipeA);
      const lx = lerp(-26, -24, wipeB);
      const ly = lerp(4, -2, wipeB);
      const lAng = lerp(140 + 50 * flicking, 188, wipeB);
      if (wipeB < 0.5) kit.front('p35Blade', rx, ry, rAng, 1.05);
      if (wipeA < 0.5) kit.front('p35Blade', lx, ly, lAng, 1.05, 1, 1);
      // The wiping hand, cloth in it, rubbing along the other's blade from hilt to tip.
      if (wipeA > 0.01) {
        const t = ((q - SV_WIPE[0]) / (SV_WIPE[1] - SV_WIPE[0])) * 2;
        const along = 0.5 - 0.5 * Math.cos(Math.PI * 2 * Math.max(0, t));
        const hx = lerp(-26, 32 + 22 * along, wipeA);
        const hy = lerp(4, -4, wipeA);
        kit.front('p35Hanky', hx - 4, hy - 2, -10, 1.2, smoothstep(0.3, 0.6, wipeA));
        kit.front('hand', hx, hy, 0, 1);
        kit.front('hand', rx, ry, 0, 1);
      } else if (wipeB > 0.01) {
        const t = ((q - SV_WIPE[1]) / (SV_WIPE[2] - SV_WIPE[1])) * 2;
        const along = 0.5 - 0.5 * Math.cos(Math.PI * 2 * Math.max(0, t));
        const hx = lerp(26, -32 - 22 * along, wipeB);
        const hy = lerp(4, -4, wipeB);
        kit.front('p35Hanky', hx + 4, hy - 2, 10, 1.2, smoothstep(0.3, 0.6, wipeB), -1);
        kit.front('hand', hx, hy, 0, 1);
        kit.front('hand', lx, ly, 0, 1);
      } else {
        // Out comes the cloth, held up between two fingers before the wiping starts.
        const hanky = bell(q, SV_HANKY, SV_HANKY + sv(100), SV_WIPE[0] - sv(120), SV_WIPE[0]);
        if (hanky > 0.01) kit.front('p35Hanky', lx + 2, ly - 12, -6, 1.2, hanky);
        kit.front('hand', rx, ry, 0, 1);
        kit.front('hand', lx, ly, 0, 1);
      }
      if (kit.once('flick', SV_FLICK)) {
        kit.shout('ピッ', 30, -30, 8, 'paper', 1.1, 500);
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 0; i < 3; i++) {
            kit.spawn({ kind: 'steamPuff', life: 700, x: side * (40 + 10 * i), y: 10 + 6 * i, vx: side * (60 + 40 * kit.random()), vy: 30 + 20 * kit.random(), drag: 1, scale0: 0.4, scale1: 0.9 });
          }
        }
      }
      for (let i = 0; i < 2; i++) {
        if (kit.once(`squeak${i}`, SV_WIPE[i]! + sv(150))) kit.shout('キュッ キュッ', i === 0 ? 24 : -70, -34, i === 0 ? 8 : -8, 'paper', 1, 700);
      }
      if (kit.once('tch', SV_TCH)) kit.shout('チッ', -40, -36, -8, 'paper', 1.4, 700);
    }

    return { mouth: q > SV_TCH - sv(20) && q < SV_TCH + sv(200) ? [0.12, 0, -0.6] : null, head: null };
  },
};

// ── the crystal cocoon ───────────────────────────────────────────────────────

const CV_MS = 7_800;
const cv = (ms: number): number => ms / CV_MS;
/** The beats. */
const CV_GROW = [cv(1_150), cv(2_250)] as const;
const CV_SHEEN = cv(2_450);
const CV_STRIKE = [cv(3_150), cv(3_650)] as const;
const CV_LEAP = cv(250);
const CV_PUSH = [cv(4_450), cv(5_350)] as const;
const CV_TEAR = cv(5_150);
const CV_CRACK = [cv(6_000), cv(6_200), cv(6_400)] as const;
const CV_SHATTER = cv(6_600);
const CV_YAWN = [cv(6_800), cv(7_450)] as const;
/** How many spurts the crystal grows in. */
const CV_SPURTS = 6;

/** How far up the crystal has grown, 0..1: in spurts, each a quick crackle of growth and a hold. */
const crystalGrowth = (q: number): number => {
  const t = Math.min(1, Math.max(0, (q - CV_GROW[0]) / (CV_GROW[1] - CV_GROW[0])));
  const n = Math.min(CV_SPURTS - 1, Math.floor(t * CV_SPURTS));
  const f = t * CV_SPURTS - n;
  return (n + smoothstep(0, 0.45, f)) / CV_SPURTS;
};

/** A small soldier of the squad: cloak, body, gear, a blade (or what is left of one) and the hand that holds it. */
function soldier(kit: SuperKit, x: number, y: number, face: 1 | -1, blade: 'p35Blade' | 'p35BladeStub', bladeAng: number, alpha: number, shut = false): void {
  const s = 0.6;
  kit.front('p06CloakSlack', x, y, 0, s, alpha, -face);
  kit.front(shut ? 'buddyShut' : 'buddy', x, y, 0, s, alpha);
  kit.front('p35Gear', x, y, 0, s, alpha);
  const hx = x + face * 13;
  const hy = y + 2;
  kit.front(blade, hx, hy, bladeAng, 0.85, alpha, face);
  kit.front('hand', hx, hy, 0, 0.6, alpha);
}

/**
 * The crystal cocoon. Cornered, two little soldiers closing in on it with
 * blades from either side, it raises its fists: sad, but defiant to the last.
 * Then crystal, pale blue-white and faceted, crackles up out of the ground in
 * spurts and closes over it, and its eyes fall shut. The soldiers strike, one
 * then the other: each blade rings and snaps, the broken half spinning away,
 * and the crystal is as clear as ever. The camera pushes in through the glass
 * to its face, peaceful, one tear frozen on its cheek. Then a crack, more
 * cracks, light pouring out of them, and the crystal bursts into shards: out
 * it steps with an enormous yawn and a stretch, as if from a good long nap.
 */
const crystalCocoon: SuperpowerDef = {
  title: 'Crystal Cocoon',
  costume: { body: 'hoodie' },
  ms: CV_MS,
  pose(p, { q, e, k }) {
    const corner = bell(q, 0, cv(250), CV_GROW[0] + cv(200), CV_GROW[0] + cv(600));
    const sealed = smoothstep(CV_GROW[0] + cv(400), CV_GROW[1] - cv(150), q) * (1 - smoothstep(CV_SHATTER - cv(30), CV_SHATTER + cv(60), q));
    const burst = bell(q, CV_SHATTER - cv(10), CV_SHATTER + cv(20), CV_SHATTER + cv(150), CV_YAWN[0]);
    const yawn = bell(q, CV_YAWN[0] - cv(100), CV_YAWN[0] + cv(150), CV_YAWN[1] - cv(150), CV_YAWN[1]);
    const after = smoothstep(CV_YAWN[1] - cv(100), CV_YAWN[1] + cv(100), q);
    // Cornered: braced and low, sad brows over a level, defiant look; eyes darting from one blade to the other.
    blend(p, sad, 0.7 * corner * k);
    p.lid = lerp(p.lid, 0.32, corner * k);
    p.gazeX = lerp(p.gazeX, Math.sin(e / 260) > 0 ? 0.75 : -0.75, corner * k);
    p.gazeY = lerp(p.gazeY, 0.1, corner * k);
    p.y += 2 * corner * k;
    p.stretch -= 0.06 * corner * k;
    p.x += 0.4 * Math.sin(e / 31) * corner * k;
    // Sealed: eyes shut, peaceful, utterly still.
    blend(p, asleep, sealed * k);
    p.gazeX = lerp(p.gazeX, 0, sealed * k);
    p.gazeY = lerp(p.gazeY, 0, sealed * k);
    // The glass bursts: a start.
    blend(p, wide, burst * k);
    p.stretch += 0.06 * burst * k;
    // The yawn and stretch: tall, eyes screwed shut, then a contented smile.
    blend(p, squeeze, yawn * k);
    p.stretch += 0.18 * yawn * k;
    p.y -= 3 * yawn * k;
    p.rot += 5 * Math.sin(e / 300) * yawn * k;
    blend(p, happy, after * k);
    p.blush = lerp(p.blush, 1, after * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const grow = crystalGrowth(q);
    const glass = q < CV_SHATTER ? smoothstep(CV_GROW[0], CV_GROW[0] + cv(60), q) : 0;
    const push = smoothstep(CV_PUSH[0], CV_PUSH[1], q);

    // The shots: close on its face, the soldiers' blades at the edges of the frame;
    // pull back to hold the soldiers and the crystal; a slow push in through
    // the glass to its face; back out for the shattering and the yawn.
    // Each change of framing is a glide over the beat, never a lurch.
    if (q < CV_PUSH[0]) kit.camera(dolly(q, cv(450), cv(1_250), 1.25, 0.62), 0);
    else if (q < CV_PUSH[1] + cv(100)) kit.camera(dolly(q, CV_PUSH[0], CV_PUSH[1], 0.62, 1.5), lerp(0, -4, push));
    else kit.camera(dolly(q, CV_PUSH[1] + cv(100), CV_CRACK[0] + cv(50), 1.5, 0.8), lerp(-4, 0, smoothstep(CV_PUSH[1] + cv(100), CV_CRACK[0] + cv(50), q)));

    // ── Its fists up in a guard while it is cornered; lowered and still once sealed.
    const guard = bell(q, cv(100), cv(400), CV_GROW[0] + cv(200), CV_GROW[0] + cv(600));
    const stretchUp = bell(q, CV_YAWN[0] - cv(100), CV_YAWN[0] + cv(150), CV_YAWN[1] - cv(150), CV_YAWN[1]);
    if (q < CV_SHATTER) {
      kit.front('hand', lerp(24, 22, guard), lerp(12, 6, guard), 0, 1.05);
      kit.front('hand', lerp(-24, -25, guard), lerp(12, -1, guard), 0, 1.05);
    } else {
      const wave = 1.4 * Math.sin(e / 70) * stretchUp;
      // One fist stretched up high beside its head, the other patting its yawning mouth.
      kit.front('hand', lerp(24, 18, stretchUp) + wave, lerp(12, -31, stretchUp), 0, 1.05);
      kit.front('hand', lerp(-24, -7, stretchUp), lerp(12, 15, stretchUp) + 1.2 * Math.sin(e / 60) * stretchUp, 0, 1.05);
    }
    if (kit.once('sweat', cv(600))) kit.sweat();

    // ── The two soldiers: closing in, waiting, striking in turn, then staring at what is left of their blades.
    const squad = smoothstep(0, cv(200), q) * (1 - smoothstep(CV_PUSH[0] - cv(150), CV_PUSH[0] + cv(100), q));
    if (squad > 0.01) {
      for (let i = 0; i < 2; i++) {
        const face = (i === 0 ? 1 : -1) as 1 | -1;
        const strike = CV_STRIKE[i]!;
        const near = smoothstep(0, cv(900), q);
        let x = -face * lerp(lerp(82, 58, near), 66, smoothstep(CV_GROW[0], CV_GROW[0] + cv(400), q));
        let y = 0;
        // The leap: up and in, the blade swung down onto the glass, then bounced back.
        const t = (q - (strike - CV_LEAP)) / CV_LEAP;
        if (t > 0 && t <= 1) {
          x = -face * lerp(66, 46, t);
          y = -44 * Math.sin(Math.PI * Math.min(1, t * 0.9));
        } else if (t > 1) {
          const back = Math.min(1, (q - strike) / cv(350));
          x = -face * lerp(46, 70, back);
          y = -18 * Math.sin(Math.PI * back);
        }
        const bob = q < cv(900) ? -2 * Math.abs(Math.sin(e / 90)) : 0;
        const broken = q > strike;
        const swing = t > 0.5 && t <= 1 ? (t - 0.5) * 2 : 0;
        const ang = broken ? (face === 1 ? -50 : 230) : face === 1 ? lerp(-70, 20, swing) : lerp(250, 160, swing);
        const stare = broken && q > strike + cv(150);
        soldier(kit, x + wx, y + wy + bob, face, broken ? 'p35BladeStub' : 'p35Blade', ang, squad);
        if (stare && kit.once(`sweatDrop${i}`, strike + cv(300))) {
          kit.spawn({ kind: 'drop', life: 700, x: x + wx + face * 10, y: wy - 18, vy: 20, scale0: 1, scale1: 0.8 });
        }
        if (kit.once(`strike${i}`, strike)) {
          const hx = x + wx + face * 18;
          const hy = y + wy - 6;
          kit.jolt(3);
          kit.shout(i === 0 ? 'キィン!' : 'パキッ', hx + (i === 0 ? -56 : 6), hy - 40, i === 0 ? -10 : 10, 'paper', 1.4, 700);
          kit.spawn({ kind: 'p35BladeTip', life: 1_300, x: hx + face * 14, y: hy - 6, vx: -face * 90, vy: -170, gravity: 520, floor: GROUND + wy, bounce: 0.4, spin: -face * 900, scale0: 0.85, scale1: 0.85 });
          for (let j = 0; j < 8; j++) {
            const a = (j / 8) * Math.PI * 2;
            kit.spawn({ kind: 'spark', life: 420, x: hx, y: hy, vx: 160 * Math.cos(a), vy: 160 * Math.sin(a), drag: 4, scale0: 1.2, scale1: 0.3, spin: 300 });
          }
          kit.spawn({ kind: 'p35Glitter', life: 500, x: hx - face * 4, y: hy, scale0: 0.6, scale1: 2, spin: 160 });
        }
      }
    }

    // ── The crystal: up out of the ground in spurts, glittering; whole; cracking; gone.
    if (glass > 0.01) {
      kit.front('p35Crystal', wx, wy + GROUND, -90, 1, glass, Math.max(0.02, grow));
      // The growing edge throws off glitter and splinters.
      const edge = GROUND - 94 * grow;
      if (q < CV_GROW[1] && kit.every(70, 'grow')) {
        kit.spawn({ kind: 'p35Glitter', life: 380, x: wx - 30 + 60 * kit.random(), y: wy + edge, vy: -20, scale0: 0.5, scale1: 1.2, spin: 200 });
        kit.spawn({ kind: 'p35Shard', life: 300, x: wx - 34 + 68 * kit.random(), y: wy + edge, rot0: -90 + 40 * (kit.random() - 0.5), scale0: 1.4, scale1: 0.4 });
      }
      for (let i = 0; i < CV_SPURTS; i++) {
        if (kit.once(`spurt${i}`, CV_GROW[0] + ((CV_GROW[1] - CV_GROW[0]) * i) / CV_SPURTS)) {
          kit.jolt(1);
          if (i % 2 === 0) kit.shout(i === 0 ? 'ピキッ' : 'ピキピキッ', (i % 4 === 0 ? -58 : 30), -10 - 12 * i, i % 4 === 0 ? -8 : 8, 'fxCyan', 1.1, 500);
        }
      }
      // Once whole: a sheen sliding across the glass.
      const sheen = (q - CV_SHEEN) / cv(500);
      if (sheen > 0 && sheen < 1) kit.front('p35Sheen', wx - 40 + 80 * sheen, wy - 12, 0, 1, Math.sin(Math.PI * sheen));
      const sheen2 = (q - CV_STRIKE[1] - cv(300)) / cv(450);
      if (sheen2 > 0 && sheen2 < 1) kit.front('p35Sheen', wx + 40 - 80 * sheen2, wy - 12, 0, 1, Math.sin(Math.PI * sheen2));
      // The cracks, spreading, and light leaking out of them.
      const crack = q > CV_CRACK[2] ? 'p35CracksC' : q > CV_CRACK[1] ? 'p35CracksB' : q > CV_CRACK[0] ? 'p35CracksA' : null;
      if (crack) kit.front(crack, wx, wy + GROUND, -90, 1, 1);
      if (q > CV_CRACK[2]) kit.tint('fxWhite', 0.25 * smoothstep(CV_CRACK[2], CV_SHATTER, q));
    }
    for (let i = 0; i < 3; i++) {
      if (kit.once(`crack${i}`, CV_CRACK[i]!)) {
        kit.jolt(1 + i);
        kit.shout(i === 0 ? 'ピシッ' : i === 1 ? 'ピシシッ' : 'バキッ', i === 1 ? -60 : 24, -50 - 8 * i, i === 1 ? -8 : 8, 'paper', 1.2 + 0.2 * i, 600);
      }
    }
    // The shattering: a white frame, shards everywhere, falling, bouncing, lying a moment and gone.
    kit.flash(bell(q, CV_SHATTER - cv(5), CV_SHATTER, CV_SHATTER + cv(40), CV_SHATTER + cv(70)));
    if (kit.once('shatter', CV_SHATTER)) {
      kit.jolt(5);
      kit.shout('パリーンッ', -52, -78, -8, 'fxCyan', 1.9, 900);
      kit.spawn({ kind: 'shockRing', life: 420, x: wx, y: wy - 18, scale0: 0.8, scale1: 2.6 });
      for (let i = 0; i < 16; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({
          kind: 'p35Shard',
          life: 1_150,
          x: wx + side * (8 + 26 * kit.random()),
          y: wy + GROUND - 8 - 80 * kit.random(),
          vx: side * (60 + 140 * kit.random()),
          vy: -60 - 160 * kit.random(),
          gravity: 560,
          floor: GROUND + wy,
          bounce: 0.42,
          spin: side * (300 + 500 * kit.random()),
          scale0: 1.2 + 1.2 * kit.random(),
          scale1: 1,
        });
      }
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'p35Glitter', life: 500, x: wx - 40 + 80 * kit.random(), y: wy - 50 + 60 * kit.random(), scale0: 0.5, scale1: 1.6, spin: 200 });
    }

    // ── The close-up: crystal edges sliding past the lens, and one tear frozen on its cheek.
    const lens = bell(q, CV_PUSH[0], CV_PUSH[0] + cv(300), CV_PUSH[1] - cv(100), CV_PUSH[1] + cv(250));
    if (lens > 0.01) kit.front('p35Facets', 0, -6, 0, lerp(0.8, 1.2, push), 0.7 * lens);
    const tear = smoothstep(CV_PUSH[0] + cv(300), CV_TEAR, q) * (1 - smoothstep(CV_SHATTER, CV_SHATTER + cv(60), q));
    if (tear > 0.01) {
      kit.front('p35Tear', -13, 9, 0, 1.15, tear);
      if (kit.once('tearGlint', CV_TEAR)) kit.spawn({ kind: 'p35Glitter', life: 600, x: -14, y: 8, scale0: 0.3, scale1: 1.1, spin: 120 });
    }

    // ── Out it steps: a great yawn.
    if (kit.once('yawn', CV_YAWN[0] + cv(100))) kit.shout('ふわぁ〜', 22, -62, 8, 'paper', 1.3, 1_000);
    return {
      mouth: stretchUp > 0.05 ? [stretchUp, 0] : q > CV_YAWN[1] ? [0, 0.6] : guard > 0.3 ? [0.08, 0] : null,
      head: null,
    };
  },
};

// ── the shoulder charge ──────────────────────────────────────────────────────

const CB_MS = 8_000;
const cb = (ms: number): number => ms / CB_MS;
/** The beats. */
const CB_PLATES = [cb(250), cb(500), cb(750)] as const;
const CB_HOPS = [cb(1_350), cb(1_650), cb(1_950)] as const;
const CB_HOP = cb(280);
const CB_LOWER = cb(2_350);
const CB_PAW = [cb(2_550), cb(2_800)] as const;
const CB_RUN = cb(3_000);
const CB_HIT = cb(4_400);
const CB_HOLD = cb(80);
const CB_CLEAR = cb(5_300);
const CB_BRICK = cb(6_250);
const CB_BONK = CB_BRICK + cb(560);
const CB_FADE = cb(7_350);
/** Where the run-up starts, how far each hop back goes, and how big it grows in its armour. */
const CB_START = -210;
const CB_GROW = 1.18;
/** Step every this many units along the run. */
const CB_STRIDE = 30;

/** Where it is along the ground: hopping back for the run-up, then the charge, faster and faster, to the gate. */
const chargeX = (q: number): number => {
  if (q < CB_HOPS[0]) return 0;
  if (q < CB_RUN) {
    let x = 0;
    for (let i = 0; i < 3; i++) x += (CB_START / 3) * smoothstep(CB_HOPS[i]!, CB_HOPS[i]! + CB_HOP, q);
    return x;
  }
  if (q < CB_HIT) {
    const t = (q - CB_RUN) / (CB_HIT - CB_RUN);
    return CB_START * (1 - t * t);
  }
  // Through the gate and a stride on into the hole, stopping hard.
  return 6 * smoothstep(CB_HIT + CB_HOLD, CB_HIT + CB_HOLD + cb(200), q);
};
/** The hop arcs of the run-up. */
const hopY = (q: number): number => {
  for (let i = 0; i < 3; i++) {
    const t = (q - CB_HOPS[i]!) / CB_HOP;
    if (t > 0 && t < 1) return -26 * Math.sin(Math.PI * t);
  }
  return 0;
};
/** How far it has run, for timing the footfalls. */
const strides = (q: number): number => (q > CB_RUN && q < CB_HIT ? (chargeX(q) - CB_START) / CB_STRIDE : 0);
/** The brick that bonks it: falling from above the hole, glancing off its head, landing beside it. */
const BRICK = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const BRICK_OFF = { x: 4, y: -45, vx: -46, vy: -150, gravity: 620, floor: GROUND - 9, bounce: 0.3, grip: 0.5, spin: -520 };

/**
 * The shoulder charge. Pale gold-white plates crackle into being over its brow,
 * its cheeks and its chest, dark seams between them, steam hissing from the
 * joins, and a great plate over its right shoulder. Wide: a huge stone wall
 * with a shut gate stands on the right. It hops back three times for a run-up,
 * lowers its shoulder, paws the ground, and charges: every footfall shakes the
 * picture and kicks up dust, faster and faster. It slams through the gate: a
 * frozen white instant, then the wall bursts into flying blocks and splinters
 * of door, rubble raining down, dust everywhere. As the dust clears it stands
 * in the ragged hole, steaming, very pleased with itself, until one last brick
 * drops out of the wall above onto its head. Bonk.
 */
const shoulderChargeBreach: SuperpowerDef = {
  title: 'Shoulder Charge Breach',
  ms: CB_MS,
  pose(p, { q, e, k }) {
    p.x += chargeX(q) * k;
    p.y += hopY(q) * k;
    const harden = bell(q, CB_PLATES[0] - cb(80), CB_PLATES[0], CB_PLATES[2] + cb(200), CB_PLATES[2] + cb(450));
    const lowered = bell(q, CB_LOWER - cb(150), CB_LOWER, CB_HIT, CB_HIT + cb(250));
    const running = q > CB_RUN && q < CB_HIT ? 1 : 0;
    const impact = bell(q, CB_HIT - cb(10), CB_HIT, CB_HIT + CB_HOLD + cb(60), CB_HIT + cb(400));
    const proud = bell(q, CB_CLEAR - cb(300), CB_CLEAR, CB_BONK - cb(30), CB_BONK);
    const bonk = q > CB_BONK ? 1 - smoothstep(CB_FADE + cb(250), 0.98, q) : 0;
    // Hardening: eyes screwed shut with the strain, trembling.
    blend(p, squeeze, harden * k);
    p.x += 0.6 * Math.sin(e / 24) * harden * k;
    p.stretch -= 0.06 * harden * k;
    // The charge: shoulder down and forward, eyes fierce on the gate.
    blend(p, fierce, Math.max(lowered, bell(q, CB_PLATES[2], CB_PLATES[2] + cb(250), CB_HOPS[0], CB_LOWER)) * k);
    p.rot += 18 * lowered * k;
    p.stretch -= 0.1 * lowered * k;
    p.y += 3 * lowered * k;
    p.gazeX = lerp(p.gazeX, 0.9, lowered * k);
    p.gazeY = lerp(p.gazeY, 0.05, lowered * k);
    // Each footfall: a bob down and a squash.
    const step = strides(q);
    const fall = running * Math.pow(Math.abs(Math.sin(Math.PI * step)), 0.6);
    p.y -= 4 * fall * k;
    p.stretch += 0.05 * (fall - 0.5) * running * k;
    // The paws at the ground before the run.
    for (const at of CB_PAW) p.x -= 3 * bell(q, at - cb(60), at, at + cb(40), at + cb(140)) * k;
    // The impact: crushed against the gate, eyes wide.
    blend(p, wide, impact * k);
    p.stretch -= 0.22 * impact * k;
    p.rot -= 8 * impact * k;
    // Standing in the hole: chest out, eyes shut in satisfaction.
    blend(p, happy, proud * k);
    p.stretch += 0.05 * proud * k;
    // Bonked: squashed by the brick, then dizzy.
    const squash = bell(q, CB_BONK - cb(10), CB_BONK, CB_BONK + cb(80), CB_BONK + cb(260));
    p.stretch -= 0.28 * squash * k;
    p.y += 4 * squash * k;
    blend(p, squeeze, squash * k);
    blend(p, round, (1 - squash) * bonk * k);
    p.rot += 7 * Math.sin(e / 110) * (1 - squash) * bonk * k;
    p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 140), (1 - squash) * bonk * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const armour = smoothstep(CB_PLATES[0], CB_PLATES[0] + cb(120), q) * (1 - smoothstep(CB_FADE, CB_FADE + cb(350), q));
    const world = smoothstep(CB_PLATES[2] + cb(200), CB_HOPS[0], q) * (1 - smoothstep(CB_FADE, CB_FADE + cb(450), q));
    const broken = q > CB_HIT + CB_HOLD;

    // The shots: close on the plates forming; wide for the run-up, the charge and
    // the breach; in to a medium shot as the dust clears.
    // The pull out is a slow glide, and the wide shot follows it: one smooth
    // drift back with the hops, then riding along just ahead of it on the charge.
    if (q < CB_CLEAR - cb(300)) {
      const back = smoothstep(CB_HOPS[0], CB_HOPS[2] + CB_HOP, q);
      const run = smoothstep(CB_RUN - cb(200), CB_RUN + cb(300), q);
      const pan = lerp(lerp(0, CB_START + 40, back), Math.min(40, chargeX(q) + 60), run);
      kit.camera(dolly(q, cb(950), cb(1_800), 1.25, 0.52), pan);
    } else {
      const t = smoothstep(CB_CLEAR - cb(300), CB_CLEAR + cb(400), q);
      kit.camera(dolly(q, CB_CLEAR - cb(300), CB_CLEAR + cb(400), 0.52, 0.9), lerp(40, 0, t));
    }
    kit.grow(lerp(1, CB_GROW, armour));

    // ── The wall and its gate, then the hole.
    if (world > 0.01) kit.back(broken ? 'p35WallBroken' : 'p35Wall', wx, wy + GROUND, 0, 1, world);

    // ── The armour: brow, cheeks and chest plates, and the great plate on its shoulder. Each forms with a crack and a flash.
    if (armour > 0.01) {
      const a = body.rot;
      const pop = (at: number): number => 0.7 + 0.3 * smoothstep(at, at + cb(90), q) + 0.1 * bell(q, at, at + cb(40), at + cb(60), at + cb(160));
      kit.front('p35Armour', 0, 0, a, pop(CB_PLATES[0]) * (q < CB_PLATES[1] ? 0.98 : 1), armour * smoothstep(CB_PLATES[0], CB_PLATES[0] + cb(60), q));
      kit.front('p35Pauldron', 0, 0, a, pop(CB_PLATES[1]), armour * smoothstep(CB_PLATES[1], CB_PLATES[1] + cb(60), q));
    }
    for (let i = 0; i < 3; i++) {
      if (kit.once(`plate${i}`, CB_PLATES[i]!)) {
        kit.jolt(1.5);
        kit.shout(i === 0 ? 'ピキッ' : i === 1 ? 'ビキキッ' : 'ガキィン', i === 1 ? 8 : -40, -44 - 6 * i, i === 1 ? 10 : -10, 'fxGold', 1 + 0.15 * i, 600);
        for (let j = 0; j < 4; j++) kit.spawn({ kind: 'p35Glitter', life: 400, x: -26 + 52 * kit.random(), y: -26 + 50 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 200 });
      }
    }
    kit.tint('fxGold', 0.14 * bell(q, CB_PLATES[0], CB_PLATES[0] + cb(60), CB_PLATES[2] + cb(100), CB_PLATES[2] + cb(400)));
    // Steam hissing from the joins between the plates.
    if (armour > 0.3 && kit.every(q < CB_HIT ? 170 : 150, 'vent')) {
      const side = kit.flip();
      kit.spawn({ kind: kit.random() < 0.5 ? 'steamPuff' : 'p06Steam', life: 800, x: side * (28 + 4 * kit.random()), y: -4 + 16 * kit.random(), vx: side * 34, vy: -40, drag: 1, scale0: 0.35, scale1: 1.1 });
    }

    // ── The run-up: three hops back, a thud each; paws the ground.
    for (let i = 0; i < 3; i++) {
      if (kit.once(`hop${i}`, CB_HOPS[i]! + CB_HOP)) {
        kit.jolt(3);
        kit.spawn({ kind: 'dust', life: 600, x: 0, y: 24, vx: 30, vy: -6, drag: 2, scale0: 1.8, scale1: 3.6 });
      }
    }
    for (let i = 0; i < 2; i++) {
      if (kit.once(`paw${i}`, CB_PAW[i]!)) {
        kit.spawn({ kind: 'dust', life: 600, x: -18, y: 24, vx: -60, vy: -14, drag: 2, scale0: 1.4, scale1: 3 });
        kit.spawn({ kind: 'pebble', life: 1_200, x: -20, y: 22, vx: -80, vy: -90, gravity: 520, floor: GROUND, bounce: 0.35, spin: 300, scale0: 1.2, scale1: 1 });
        if (i === 1) kit.shout('ザッ ザッ', -70, -26, -8, 'paper', 1.2, 600);
      }
    }

    // ── The charge: every footfall a jolt and a burst of dust, faster and faster; dust streaming behind.
    const step = Math.floor(strides(q));
    for (let i = 1; i <= 7; i++) {
      if (step >= i && kit.once(`step${i}`, 0)) {
        kit.jolt(2 + 0.6 * i);
        kit.spawn({ kind: 'p35SmokePale', life: 800, x: -10, y: 18, vx: -40 - 20 * i, vy: -20, drag: 2, scale0: 0.3, scale1: 0.8 + 0.08 * i });
        kit.spawn({ kind: 'pebble', life: 1_000, x: 0, y: 22, vx: -60 - 40 * kit.random(), vy: -80 - 40 * kit.random(), gravity: 520, floor: GROUND + wy, bounce: 0.35, spin: 300, scale0: 1.1, scale1: 1 });
        if (i === 1) kit.shout('ドシン', -40, -50, -8, 'paper', 1.4, 500);
        if (i === 4) kit.shout('ドドドドッ', -40, -66, -10, 'paper', 1.7, 800);
      }
    }
    if (q > CB_RUN + cb(500) && q < CB_HIT && kit.every(60, 'trail')) {
      kit.spawn({ kind: 'p35SmokePale', life: 700, x: -26, y: 16, vx: -50, vy: -12, drag: 2, scale0: 0.3, scale1: 0.8 });
    }
    if (q > CB_RUN + cb(700) && q < CB_HIT) kit.front('p04Speed', -24, -2, 0, 1.8, smoothstep(CB_RUN + cb(700), CB_HIT, q));

    // ── The breach: a frozen white instant, then the wall bursts.
    const hold = bell(q, CB_HIT - cb(5), CB_HIT, CB_HIT + CB_HOLD, CB_HIT + CB_HOLD + cb(40));
    kit.flash(hold);
    if (hold > 0.01) kit.front('veilWhite', 20, -20, 0, 1.4, 0.7 * hold);
    if (kit.once('hit', CB_HIT)) kit.jolt(4);
    if (kit.once('burst', CB_HIT + CB_HOLD)) {
      kit.jolt(10);
      kit.shout('ドゴォォン!!', wx - 70, wy - 150, -8, 'fxOrange', 2.4, 1_300);
      kit.spawn({ kind: 'shockRing', life: 500, x: wx + 10, y: wy - 40, scale0: 0.8, scale1: 4.4 });
      for (let i = 0; i < 16; i++) {
        kit.spawn({
          kind: 'p35Block',
          life: 2_600,
          x: wx - 40 + 80 * kit.random(),
          y: wy + GROUND - 10 - 110 * kit.random(),
          vx: -260 + 400 * kit.random(),
          vy: -120 - 220 * kit.random(),
          gravity: 560,
          floor: GROUND + wy,
          bounce: 0.36,
          spin: 700 * (kit.random() - 0.5),
          scale0: 1.4 + 1.6 * kit.random(),
          scale1: 1.4,
        });
      }
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'p35Plank', life: 2_200, x: wx - 20 + 40 * kit.random(), y: wy - 30 - 40 * kit.random(), vx: -220 + 440 * kit.random(), vy: -200 - 140 * kit.random(), gravity: 560, floor: GROUND + wy, bounce: 0.3, spin: 900 * kit.flip(), scale0: 1.6, scale1: 1.5 });
      }
      // The dust bursts out round the hole, not over it: it rings the body and thins away from it.
      for (let i = 0; i < 12; i++) {
        const a = Math.PI + (i / 11) * Math.PI;
        kit.spawn({ kind: 'p35SmokePale', life: 1_100, x: wx + 58 * Math.cos(a), y: wy + 10 + 62 * Math.sin(a), vx: 150 * Math.cos(a), vy: 80 * Math.sin(a), drag: 1.7, scale0: 0.6, scale1: 1.7, spin: 20 * kit.flip() });
      }
    }
    // Rubble raining down from the broken wall above the hole for a while.
    if (q > CB_HIT + cb(200) && q < CB_CLEAR + cb(500) && kit.every(130, 'rain')) {
      kit.spawn({ kind: kit.random() < 0.7 ? 'p35Block' : 'pebble', life: 1_500, x: wx + kit.flip() * (30 + 40 * kit.random()), y: wy - 150 - 40 * kit.random(), vx: -20 + 40 * kit.random(), vy: 20, gravity: 600, floor: GROUND + wy, bounce: 0.3, spin: 400 * kit.flip(), scale0: 0.8 + 0.8 * kit.random(), scale1: 0.9 });
    }
    // Dust drifting across while it settles.
    if (q > CB_HIT + cb(600) && q < CB_CLEAR + cb(400) && kit.every(280, 'settle')) {
      const side = kit.flip();
      kit.spawn({ kind: 'p35SmokePale', life: 1_200, x: side * (40 + 40 * kit.random()), y: 16 + 8 * kit.random(), vx: side * (10 + 20 * kit.random()), vy: -6, drag: 0.6, scale0: 0.5, scale1: 1 });
    }

    // ── Its fists: tucked in to its chest for the run, out at its sides otherwise.
    const tuck = bell(q, CB_LOWER - cb(150), CB_LOWER, CB_HIT + CB_HOLD, CB_HIT + cb(300));
    const pump = q > CB_RUN && q < CB_HIT ? Math.sin(Math.PI * strides(q)) : 0;
    kit.front('hand', lerp(24, 12, tuck) + 3 * pump, lerp(12, 10, tuck), 0, 1);
    kit.front('hand', lerp(-24, -20, tuck) - 3 * pump, lerp(12, 4, tuck), 0, 1);

    // ── The last brick: drops out of the wall above, bonks its head, glances off and lands beside it.
    if (q > CB_BRICK && q < CB_FADE + cb(300)) {
      const fallT = ((q - CB_BRICK) * CB_MS) / 1000;
      const hitT = ((CB_BONK - CB_BRICK) * CB_MS) / 1000;
      let bx = 4;
      let by = -45 - 0.5 * 620 * (hitT * hitT - fallT * fallT);
      let rot = 10;
      if (fallT >= hitT) {
        const f = tossAt(fallT - hitT, BRICK_OFF, BRICK);
        bx = f.x;
        by = f.y;
        rot = 10 + f.rot;
      }
      kit.front('p35Block', 6 + bx + wx, by + wy, rot, 1.5, 1 - smoothstep(CB_FADE, CB_FADE + cb(300), q));
    }
    if (kit.once('bonk', CB_BONK)) {
      kit.jolt(2);
      kit.shout('ゴンッ', 20, -60, 10, 'paper', 1.8, 800);
      kit.spawn({ kind: 'p35Glitter', life: 300, x: 4, y: -34, scale0: 0.6, scale1: 1.6, spin: 200 });
    }
    const dizzy = q > CB_BONK + cb(200) ? 1 - smoothstep(CB_FADE + cb(250), 0.98, q) : 0;
    if (dizzy > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 220 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 22 * Math.cos(a), -38 + 5 * Math.sin(a), e / 5, 1.2, dizzy * (Math.sin(a) > -0.3 ? 1 : 0.5));
      }
    }
    // The armour boils off into steam at the end.
    if (q > CB_FADE && q < CB_FADE + cb(350) && kit.every(50, 'shed')) {
      kit.spawn({ kind: 'p06Steam', life: 700, x: -24 + 48 * kit.random(), y: -24 + 44 * kit.random(), vx: 10 * kit.flip(), vy: -50, scale0: 0.5, scale1: 1.4 });
    }

    const proud = bell(q, CB_CLEAR - cb(300), CB_CLEAR, CB_BONK - cb(30), CB_BONK);
    return { mouth: q > CB_RUN && q < CB_HIT ? [0.35, 0] : proud > 0.3 ? [0.1, 0.8] : dizzy > 0.3 ? [0.25, 0, 0.5] : null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { explodingHarpoonVolley, spinningBladeVortex, crystalCocoon, shoulderChargeBreach };
