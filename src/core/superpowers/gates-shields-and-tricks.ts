/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/gates-shields-and-tricks.ts.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';
import { arcAt, springAt, tossAt } from '../physics';
import { P26_GATE_EYE_Y, P26_GATE_W, P26_TOP_C, P26_TOP_D, P26_WHIP_ANGLE } from '../sprites/superpowers/gates-shields-and-tricks';

const DEG = 180 / Math.PI;

/** Eased with a little overshoot, for things that pop up and settle. */
const popOut = (t: number): number => {
  const u = Math.min(1, Math.max(0, t)) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};

// ── the door in the white void ───────────────────────────────────────────────

const GATE_MS = 8_000;
/** How big the door is drawn: over three times the height of the little one in front of it, its top still in frame. */
const GATE_S = 1.4;
/** The door's foot, and the eye in the dark, in the scene (from where it stands at rest). */
const GATE_FOOT = 26;
const GATE_EYE = { x: 0, y: GATE_FOOT + P26_GATE_EYE_Y * GATE_S };
/** Where it is hauled to: up into the gap below the eye. */
const HAUL_Y = GATE_EYE.y + 24;
const HAUL_FROM = 0.53;
const HAUL_TO = 0.615;
/** The cuts: into the dark for the flood, and back out as the door slams. */
const FLOOD_FROM = 0.62;
const SLAM_AT = 0.8;
/** Thrown back out of the gap as the door slams: it falls to the floor and bounces. */
const SPAT = { x: 0, y: HAUL_Y, vx: 26, vy: -10, gravity: 1_500, floor: 0, bounce: 0.32, grip: 0.5, spin: 260 };
const SPAT_AT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
/** The shadow arms: where each leaves the gap (from the eye, in the scene) and what it takes hold of (on the body). */
const ARMS = [
  { sx: -9, sy: 12, tx: -27, ty: -2, w: 16 },
  { sx: 9, sy: 14, tx: 27, ty: -4, w: -18 },
  { sx: -3, sy: 18, tx: -15, ty: -23, w: -12 },
  { sx: 4, sy: 20, tx: 16, ty: -22, w: 13 },
  { sx: -6, sy: 16, tx: -24, ty: 16, w: 22 },
  { sx: 7, sy: 18, tx: 22, ty: 18, w: -20 },
] as const;
/** How many lengths each arm is drawn in. */
const ARM_SEGS = 8;

/** How far the door stands open: a creak to a crack, swung wider for the arms, slammed. 0 shut, 1 wide. */
const doorOpen = (q: number): number => {
  const crack = 0.62 * smoothstep(0.19, 0.31, q);
  const wider = 0.38 * smoothstep(0.445, 0.48, q);
  return (crack + wider) * (1 - smoothstep(SLAM_AT, SLAM_AT + 0.006, q));
};
/** How far it has been hauled up into the gap, 0..1. */
const haulOf = (q: number): number => (q < FLOOD_FROM ? smoothstep(HAUL_FROM, HAUL_TO, q) : 0);
/** Seconds since it was thrown back out. */
const spatT = (q: number): number => ((q - SLAM_AT) * GATE_MS) / 1000;

/**
 * The door of all knowledge. Alone in an endless white, it looks about; a
 * rumble, and the picture pulls back on a stone double door four times its
 * height standing behind it, carved with circles joined by lines. It turns
 * and looks up. The door creaks open on the dark; close on the gap, a great
 * calm eye opens, looks about, and looks down at it. The doors swing wider,
 * black ribbon arms with little white eyes pour out, take hold of it and haul
 * it up into the gap. Inside: the dark, lines of light rushing in, glyphs
 * pouring into its head, its eyes glowing violet. Cut: it is thrown back out,
 * the door slams in a white flash, it bounces on the floor; dazed, a last
 * glyph pops out of its ear as the white fades.
 */
const knowledgeGateOpening: SuperpowerDef = {
  title: 'Knowledge Gate Opening',
  ms: GATE_MS,
  pose(p, { q, e, k }) {
    const lost = bell(q, 0, 0.03, 0.12, 0.15);
    const up = bell(q, 0.14, 0.18, 0.3, 0.32);
    const stare = bell(q, 0.32, 0.35, 0.44, 0.46);
    const grabbed = bell(q, 0.49, 0.515, 0.6, 0.62);
    const haul = haulOf(q);
    const flood = bell(q, FLOOD_FROM, FLOOD_FROM + 0.005, SLAM_AT - 0.01, SLAM_AT);
    const out = q >= SLAM_AT && q < 0.9;
    const dazed = bell(q, 0.84, 0.87, 0.95, 0.99);
    // Alone in the white: wide-eyed, looking this way and that.
    blend(p, wide, lost * k);
    p.gazeX = lerp(p.gazeX, 0.8 * Math.sin(e / 300), lost * k);
    p.gazeY = lerp(p.gazeY, 0.1, lost * k);
    // The rumble behind it: it turns and looks up, up, up at the door.
    blend(p, wide, Math.max(up, stare) * k);
    p.gazeY = lerp(p.gazeY, -1, Math.max(up, stare) * k);
    p.gazeX = lerp(p.gazeX, 0.1 * Math.sin(e / 400), up * k);
    p.rot -= 4 * up * k;
    p.stretch -= 0.04 * up * k;
    // The eye looks down at it: frozen stiff, trembling.
    p.gazeX = lerp(p.gazeX, 0, stare * k);
    p.x += 0.5 * Math.sin(e / 22) * stare * k;
    p.stretch += 0.05 * stare * k;
    // Taken hold of and hauled up into the gap, kicking, stretched long by the pull.
    blend(p, squeeze, grabbed * k);
    p.y += (HAUL_Y * smoothstep(0, 1, haul) - 2 * grabbed * (1 - haul)) * k;
    p.x += 1.6 * Math.sin(e / 28) * grabbed * k;
    p.rot += 9 * Math.sin(e / 70) * grabbed * k;
    p.stretch += 0.16 * grabbed * k;
    // Inside: knowledge floods in. Eyes forced wide, juddering, head thrown back.
    blend(p, round, flood * k);
    p.gazeY = lerp(p.gazeY, -0.5, flood * k);
    p.x += 0.9 * Math.sin(e / 14) * flood * k;
    p.y += 0.9 * Math.sin(e / 17) * flood * k;
    p.rot -= 6 * flood * k;
    p.stretch += 0.08 * flood * k;
    // Thrown back out: it falls from the gap to the floor, bounces, lands squashed.
    if (out) {
      const t = spatT(q);
      tossAt(t, SPAT, SPAT_AT);
      p.x += SPAT_AT.x * k;
      p.y += SPAT_AT.y * k;
      p.rot += (SPAT_AT.resting ? 0 : SPAT_AT.rot % 360) * k * (1 - smoothstep(0.83, 0.86, q));
      const landed = SPAT_AT.bounces > 0 ? springAt(t - 0.33, 3, 7) : 0;
      p.stretch -= 0.2 * landed * k;
      blend(p, squeeze, (1 - smoothstep(0.84, 0.87, q)) * k);
    }
    // Dazed: eyes rolling round and round, swaying on the spot; then a blink back to its senses.
    blend(p, round, dazed * k);
    p.gazeX = lerp(p.gazeX, 0.7 * Math.cos(e / 110), dazed * k);
    p.gazeY = lerp(p.gazeY, 0.5 * Math.sin(e / 110), dazed * k);
    p.rot += 7 * Math.sin(e / 150) * dazed * k;
    p.y += 1.5 * dazed * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const inside = q >= FLOOD_FROM && q < SLAM_AT;
    const voidOn = smoothstep(0, 0.012, q) * (1 - smoothstep(0.955, 0.975, q));
    const doorOn = smoothstep(0.075, 0.15, q) * (1 - smoothstep(0.95, 0.97, q));
    const open = doorOpen(q);
    const haul = haulOf(q);

    // ── the shots ──
    // Medium, alone in the white; pulled back wide on the rumble to show the door; close on the eye;
    // wide for the arms; close and juddering inside; wide for the slam; medium for the daze.
    // Pushes and pulls are slow; the two scene changes (into the dark, back out) are hard cuts behind a flash.
    const reveal = smoothstep(0.085, 0.17, q);
    const toEye = smoothstep(0.27, 0.34, q);
    const toArms = smoothstep(0.43, 0.48, q);
    if (inside) kit.camera(1.08 + 0.08 * smoothstep(FLOOD_FROM, SLAM_AT, q), 0, 0, 4 * Math.sin(e / 90));
    else if (q >= SLAM_AT) kit.camera(lerp(0.6, 0.85, smoothstep(0.86, 0.93, q)), 0, 0, 0);
    else kit.camera(lerp(lerp(lerp(0.95, 0.55, reveal), 0.85, toEye), 0.6, toArms) + 0.04 * haul, 0, 0, 0);
    if (kit.once('cutIn', FLOOD_FROM)) kit.cut();
    if (kit.once('cutOut', SLAM_AT)) kit.cut();
    // The ground trembles while the door wakes, and while it swings.
    kit.shake(1.2 * bell(q, 0.1, 0.13, 0.17, 0.2) + 0.6 * bell(q, 0.19, 0.21, 0.28, 0.3) + 0.5 * bell(q, 0.445, 0.45, 0.47, 0.48));

    // Hauled up into the gap it shrinks into the distance and is swallowed by the dark.
    kit.grow(1 - 0.5 * haul);
    if (q < FLOOD_FROM) kit.fade(1 - 0.6 * smoothstep(0.59, FLOOD_FROM, q));
    if (inside) {
      kit.eyes('fxPurple');
      kit.tint('fxPurple', 0.18);
    }
    if (q >= SLAM_AT && q < 0.86) kit.grow(lerp(0.6, 1, smoothstep(SLAM_AT, SLAM_AT + 0.04, q)));

    // ── the white, the door, the eye ──
    if (!inside) {
      if (voidOn > 0.01) kit.back('p26Void', wx, GATE_FOOT - 26 + wy, 0, lerp(0.6, 1, reveal), voidOn);
      if (doorOn > 0.01) {
        kit.back('p26GateBack', wx, GATE_FOOT + wy, 0, GATE_S, doorOn);
        const eyeOn = bell(q, 0.31, 0.33, 0.79, SLAM_AT);
        if (eyeOn > 0.01) {
          const opened = q > 0.335;
          const ex = GATE_EYE.x + wx;
          const ey = GATE_EYE.y + wy;
          kit.back(opened ? 'p26GateEye' : 'p26GateEyeShut', ex, ey, 0, 1.25, eyeOn);
          if (opened) {
            // It looks left, then right, then down at the little one in front of it, and follows it up.
            const look = smoothstep(0.35, 0.365, q) - 2 * smoothstep(0.375, 0.39, q) + smoothstep(0.4, 0.41, q);
            const down = smoothstep(0.405, 0.42, q) * (1 - haul);
            kit.back('p26GateIris', ex - 10 * look, ey + 6.5 * down - 1, 0, 1.25, eyeOn);
          }
        }
        // The two leaves, swinging toward us: the further open, the narrower each looks.
        const rattle = 0.8 * Math.sin(e / 18) * bell(q, 0.1, 0.13, 0.17, 0.2);
        const leaf = Math.cos((open * 70 * Math.PI) / 180);
        kit.back('p26DoorLeaf', -P26_GATE_W * GATE_S + wx + rattle, GATE_FOOT + wy, 0, GATE_S, doorOn, leaf);
        kit.back('p26DoorLeaf', P26_GATE_W * GATE_S + wx + rattle, GATE_FOOT + wy, 0, GATE_S, doorOn, -leaf);
      }
    }
    if (kit.once('rumble', 0.1)) kit.shout('ゴゴゴゴ', -66, -140, -8, 'fxGrey', 1.8, 1_400);
    if (kit.once('creak', 0.2)) kit.shout('ギィィ…', 56, -165, 8, 'fxGrey', 1.7, 1_500);
    if (kit.once('open', 0.335)) {
      kit.jolt(1.5);
    }
    if (kit.once('sweat', 0.42)) kit.sweat();

    // Its own hands: by its sides, up by its mouth as it looks up, flailing as it is hauled.
    const grabbed = bell(q, 0.49, 0.515, 0.6, 0.62);
    if (!inside) {
      if (grabbed > 0.3) {
        kit.hand(-27 + 3 * Math.sin(e / 40), -4 + 6 * Math.sin(e / 33));
        kit.hand(27 - 3 * Math.sin(e / 37), -4 + 6 * Math.cos(e / 31));
      } else if (q > 0.16 && q < 0.48) {
        kit.hand(-9, 15);
        kit.hand(9, 15);
      } else if (q > 0.86) {
        kit.hand(-22 + 2 * Math.sin(e / 150), 15);
        kit.hand(24, 13 + 2 * Math.sin(e / 150));
      }
    }

    // ── the arms: black ribbons pouring out of the gap, snaking down to it, taking hold, hauling it up ──
    const reach = smoothstep(0.455, 0.515, q) * (1 - smoothstep(0.605, FLOOD_FROM, q));
    if (reach > 0.01 && !inside) {
      for (let i = 0; i < ARMS.length; i++) {
        const arm = ARMS[i]!;
        const sx = GATE_EYE.x + arm.sx + wx;
        const sy = GATE_EYE.y + arm.sy + wy;
        const grip = 1 - 0.5 * haul;
        const tx = arm.tx * grip + 2 * Math.sin(e / 110 + i);
        const ty = arm.ty * grip;
        // Each comes out a moment after the last, and snakes as it comes.
        const own = Math.min(1, Math.max(0, reach * 1.35 - i * 0.06));
        if (own < 0.03) continue;
        const dx = tx - sx;
        const dy = ty - sy;
        const len = Math.hypot(dx, dy);
        const nx = -dy / len;
        const ny = dx / len;
        const wave = 1.6 * arm.w * (1 - 0.5 * haul);
        let px = sx;
        let py = sy;
        for (let j = 1; j <= ARM_SEGS; j++) {
          const u = (j / ARM_SEGS) * own;
          const bend = wave * Math.sin(u * Math.PI) * Math.sin(u * Math.PI * 1.6 + e / 140 + i * 1.7);
          const x = sx + dx * u + nx * bend;
          const y = sy + dy * u + ny * bend;
          const sl = Math.hypot(x - px, y - py);
          const thick = 2.1 - 1 * (j / ARM_SEGS);
          kit.front('p26ShadowSeg', (x + px) / 2, (y + py) / 2, (Math.atan2(y - py, x - px) * 180) / Math.PI, thick, 1, (sl + 4) / (12 * thick));
          if (j === 3 && own > 0.5) kit.front('p26ShadowEyes', (x + px) / 2, (y + py) / 2 - 0.5, 0, 1.7);
          if (j === ARM_SEGS) kit.front('p26ShadowHand', x, y, (Math.atan2(y - py, x - px) * 180) / Math.PI + 8 * Math.sin(e / 70 + i), 1.25 - 0.35 * haul);
          px = x;
          py = y;
        }
      }
    }
    if (kit.once('grab', 0.515)) {
      kit.jolt(3);
    }
    if (kit.once('haul', 0.535)) kit.shout('わあああっ!', -86, -30, -10, 'fxPurple', 1.6, 1_100);

    // ── inside: the dark, light rushing in, glyphs pouring into its head ──
    if (inside) {
      const flick = Math.floor(e / 70) % 2 === 0;
      kit.back(flick ? 'p26InsideA' : 'p26InsideB', wx, -42 + wy, 0, 0.9);
      // The great eye looms in the dark behind it, watching.
      kit.back('p26GateEye', wx, -58 + wy, 0, 1.2, 0.6);
      kit.back('p26GateIris', wx, -56 + wy, 0, 1.2, 0.6);
      kit.hand(-23 + 1.5 * Math.sin(e / 20), -17);
      kit.hand(23 - 1.5 * Math.sin(e / 23), -17);
      if (kit.every(50)) {
        const a = kit.random() * Math.PI * 2;
        const r = 70 + 20 * kit.random();
        const fromX = Math.cos(a) * r;
        const fromY = -10 + Math.sin(a) * r * 0.85;
        const roll = kit.random();
        const kind = roll < 0.34 ? 'p26GlyphA' : roll < 0.67 ? 'p26GlyphB' : 'p26GlyphC';
        kit.spawn({ kind, life: 340, x: fromX, y: fromY, vx: ((0 - fromX) * 1000) / 340, vy: ((-14 - fromY) * 1000) / 340, scale0: 1.5, scale1: 0.3, spin: 260 * kit.flip() });
      }
      // Steam from where its ears would be.
      if (kit.every(300)) {
        const side = kit.flip();
        kit.spawn({ kind: 'steamPuff', life: 600, x: side * 26, y: -16, vx: side * 30, vy: -26, scale0: 0.25, scale1: 0.7 });
      }
    }
    if (kit.once('flood', FLOOD_FROM + 0.01)) kit.shout('うわあああっ!', 0, -98, -6, 'fxPurple', 1.05, 1_600);
    kit.flash(bell(q, FLOOD_FROM, FLOOD_FROM + 0.002, FLOOD_FROM + 0.006, FLOOD_FROM + 0.012));

    // ── thrown out; the door slams ──
    kit.flash(bell(q, SLAM_AT, SLAM_AT + 0.001, SLAM_AT + 0.006, SLAM_AT + 0.01));
    if (q >= SLAM_AT && q < SLAM_AT + 0.006) kit.back('veilWhite', wx, -50 + wy, 0, 1.25, 1);
    if (kit.once('slam', SLAM_AT + 0.006)) {
      kit.jolt(9);
      kit.shout('ドンッ!!', 66, -150, 8, 'fxGrey', 2.2, 1_000);
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'dust', life: 900, x: side * (60 + 20 * kit.random()) + wx, y: 22 + wy, vx: side * (60 + 50 * kit.random()), vy: -14, drag: 3, scale0: 1.6, scale1: 3.4 });
      }
    }
    if (kit.once('bump', SLAM_AT + 0.032)) {
      kit.jolt(3);
      kit.spawn({ kind: 'dust', life: 600, x: 18, y: 22, vx: 30, vy: -10, drag: 3, scale0: 0.9, scale1: 1.8 });
      kit.spawn({ kind: 'dust', life: 600, x: -14, y: 22, vx: -30, vy: -10, drag: 3, scale0: 0.9, scale1: 1.8 });
    }

    // ── dazed; a last glyph pops out of its ear as the white fades ──
    if (q > 0.86 && q < 0.89 && kit.every(260)) kit.spawn({ kind: 'steamPuff', life: 600, x: 24 * kit.flip(), y: -20, vy: -18, scale0: 0.25, scale1: 0.6 });
    if (kit.once('last', 0.905)) {
      kit.spawn({ kind: 'p26GlyphA', life: 520, x: 26, y: -6, vx: 50, vy: -80, gravity: 160, scale0: 1.3, scale1: 0.5, spin: 260 });
      kit.shout('ポンッ', 44, -40, 10, 'fxPurple', 1, 500);
    }

    const mouth: [number, number] | null = inside ? [1, 0] : grabbed > 0.3 ? [0.6, 0] : q > 0.33 && q < 0.48 ? [0.22, 0] : q > 0.86 ? [0.14, 0] : null;
    return { mouth, head: null };
  },
};

// ── the unbreakable shell ────────────────────────────────────────────────────

const SHELL_MS = 8_000;
const HAND_FROM = 0.09;
const RISE_FROM = 0.19;
const RISE_TO = 0.31;
/** The boulder: thrown from far off to the left, it meets its side, hangs there a beat, and bursts. */
const BOULDER_FROM = 0.41;
const BOULDER_HIT = 0.48;
const BOULDER_BURST = 0.49;
const BOULDER_START = { x: -250, y: -50 };
const BOULDER_END = { x: -66, y: -8 };
/** The sword: thrown spinning from the right, it meets the top of its head and snaps. */
const SWORD_FROM = 0.548;
const SWORD_HIT = 0.6;
const SWORD_SNAP = 0.608;
const SWORD_START = { x: 200, y: -80 };
const SWORD_END = { x: 12, y: -31 };
const SHED_AT = 0.895;
/** Where the halves of the sword go once it snaps: the hilt drops at its side, the point spins off and sticks in the ground. */
const HILT_TOSS = { x: 30, y: -44, vx: 70, vy: -110, gravity: 620, floor: 24, bounce: 0.3, grip: 0.5, spin: 520 };
const POINT_TOSS = { x: -2, y: -36, vx: -78, vy: -230, gravity: 560, floor: 14, bounce: 0, grip: 0, spin: -980 };
const FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const ARC = { x: 0, y: 0 };
const secondsSince = (q: number, at: number): number => ((q - at) * SHELL_MS) / 1000;
/** How hard and dark it is: the hand first, then a front climbing the body, held, then shed. */
const shellOf = (q: number): number => smoothstep(RISE_FROM, RISE_TO, q) * (1 - smoothstep(SHED_AT, SHED_AT + 0.012, q));

/** One of its hands: its own, or gone hard and clawed. */
function shellHand(kit: SuperKit, x: number, y: number, hard: boolean, rot = 0): void {
  if (hard) kit.front('p26ShieldHand', x, y, rot, 1.3);
  else kit.hand(x, y);
}

/**
 * The ultimate shield. A cocky grin, one hand on its hip, the other
 * beckoning. Close on that hand: it goes black and hard and grows claws, and
 * a blazing front of red hexagons climbs up its body, leaving a glossy
 * blue-black shell seamed with red. It knocks on itself. Wide: a boulder
 * bigger than it is is lobbed in from far off to the left; it meets its side,
 * hangs there a beat, and bursts into rubble that rains down and lies about.
 * It has not moved. A sword comes spinning in from the right, snaps on its
 * head; the point spins off and sticks in the ground. It flicks the dust off
 * its shoulder. Then an itch it cannot get at through the shell: claws
 * clicking. It gives up, the shell flakes away, and it scratches at last.
 */
const hexagonShieldWall: SuperpowerDef = {
  title: 'Hexagon Shield Wall',
  ms: SHELL_MS,
  pose(p, { q, e, k }) {
    const cocky = bell(q, 0, 0.05, 0.76, 0.8);
    const harden = bell(q, HAND_FROM, 0.12, RISE_TO, RISE_TO + 0.03);
    const watch = bell(q, HAND_FROM, 0.11, 0.17, RISE_FROM);
    const hit = bell(q, BOULDER_HIT, BOULDER_HIT + 0.002, BOULDER_BURST + 0.01, BOULDER_BURST + 0.03);
    const bonk = bell(q, SWORD_HIT, SWORD_HIT + 0.002, SWORD_SNAP + 0.01, SWORD_SNAP + 0.03);
    const eyeRock = bell(q, BOULDER_FROM, BOULDER_FROM + 0.01, BOULDER_HIT, BOULDER_BURST);
    const eyeSword = bell(q, SWORD_FROM, SWORD_FROM + 0.01, SWORD_HIT - 0.005, SWORD_HIT);
    const itch = bell(q, 0.78, 0.8, 0.88, SHED_AT);
    const relief = bell(q, 0.92, 0.94, 0.98, 1);
    // Cocky: lids down, leaning back, rocking a little on its heels.
    blend(p, halfLid, cocky * k);
    blend(p, fierce, 0.4 * cocky * k);
    p.rot -= 5 * cocky * k;
    p.y -= 0.8 * Math.abs(Math.sin(e / 300)) * cocky * k;
    p.gazeX = lerp(p.gazeX, -0.35, cocky * k);
    // Watching its own hand change, then the shell climb: a shiver as it goes.
    p.gazeX = lerp(p.gazeX, 0.7, watch * k);
    p.gazeY = lerp(p.gazeY, 0.2, watch * k);
    p.x += 0.5 * Math.sin(e / 20) * harden * k;
    p.stretch += 0.05 * harden * k;
    // Eyes on what is thrown at it, never flinching.
    p.gazeX = lerp(p.gazeX, -1, eyeRock * k);
    p.gazeX = lerp(p.gazeX, 1, eyeSword * k);
    p.gazeY = lerp(p.gazeY, -0.5, eyeSword * k);
    // Hit: it barely moves; a tremor and back.
    p.x += 1.4 * Math.sin(e / 12) * hit * k;
    p.y += 1.4 * bonk * k;
    p.stretch -= 0.05 * bonk * k;
    // The itch: wriggling, eyes screwed up with the effort.
    blend(p, squeeze, itch * k);
    p.rot += 7 * Math.sin(e / 60) * itch * k;
    p.x += 1.4 * Math.sin(e / 60) * itch * k;
    // Scratched at last.
    blend(p, happy, relief * k);
    p.blush += 0.6 * relief * k;
    p.rot += 4 * Math.sin(e / 120) * relief * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const shell = shellOf(q);
    const handHard = smoothstep(HAND_FROM, HAND_FROM + 0.05, q) * (1 - smoothstep(SHED_AT, SHED_AT + 0.012, q));
    const rise = smoothstep(RISE_FROM, RISE_TO, q);
    const sheen = smoothstep(RISE_TO - 0.02, RISE_TO + 0.01, q) * (1 - smoothstep(SHED_AT, SHED_AT + 0.012, q));
    const hardR = handHard > 0.35;
    const hardL = shell > 0.45;

    // ── the shots ──
    // Medium; close on the hand as it changes; medium as the shell climbs; wide left for the boulder;
    // wide right for the sword; medium for the brush-off; close for the itch.
    // The pull back for the boulder is driven slowly here, so the spring never lurches.
    const toRock = smoothstep(0.34, 0.41, q);
    if (q < 0.07) kit.camera(1, 0, -4);
    else if (q < RISE_FROM) kit.camera(1.42 + 0.06 * smoothstep(0.07, RISE_FROM, q), 18, -4);
    else if (q < 0.535) kit.camera(lerp(1.05, 0.55, toRock), lerp(0, -52, toRock), -6);
    else if (q < 0.645) kit.camera(0.62, 50, -34);
    else if (q < 0.78) kit.camera(0.82, -4, -8);
    else if (q < 0.915) kit.camera(1.25, 8, -6);
    else kit.camera(1, 0, -4);

    // ── the shell ──
    if (shell > 0.01) kit.tint('fxBlack', 0.86 * shell);
    // Its eyes burn red through the shell.
    if (shell > 0.6) kit.eyes('fxRed');
    if (sheen > 0.01) {
      kit.front('p26ShieldLines', 0, 0, 0, 1, sheen * (0.8 + 0.2 * Math.sin(e / 120)));
      kit.front('p26ShieldGloss', 0, 0, 0, 1, sheen);
      // The grin goes sharp-toothed with the shell, until the itch wipes it off.
      const grin = sheen * (1 - smoothstep(0.775, 0.79, q));
      if (grin > 0.01) kit.front('p26Grin', 0, 0.6, 0, 1, grin);
      // A sweep of light across it the moment it is done.
      const sweep = smoothstep(RISE_TO, RISE_TO + 0.03, q);
      if (sweep > 0 && sweep < 1) kit.front('p26ShieldSheen', lerp(-16, 16, sweep), 0, 0, 0.9, 0.7 * Math.sin(Math.PI * sweep));
    }
    // The hardening front climbing the body, blazing, sparks thrown off it.
    if (rise > 0.01 && rise < 0.99) {
      const y = lerp(24, -25, rise);
      const width = Math.sqrt(Math.max(0, 26 * 26 - y * y)) / 26;
      kit.front('p26ShieldFront', 0, y, -4, 1, 1, Math.max(0.25, width));
      if (kit.every(80)) kit.spawn({ kind: 'spark', life: 300, x: (kit.random() - 0.5) * 50 * width, y, vx: 30 * kit.flip(), vy: -50, drag: 3, scale0: 0.8, scale1: 0.2, spin: 200 });
      kit.shake(0.5);
    }
    // The hand going hard: a crackle of red light over it.
    const handFlare = bell(q, HAND_FROM, HAND_FROM + 0.01, HAND_FROM + 0.05, HAND_FROM + 0.07);
    if (handFlare > 0.01) {
      kit.front('p26ShieldFront', 28, -3 + 8 * (1 - smoothstep(HAND_FROM, HAND_FROM + 0.05, q)), 0, 0.3, handFlare);
      if (kit.every(60)) kit.spawn({ kind: 'spark', life: 260, x: 28 + 10 * (kit.random() - 0.5), y: -3 + 10 * (kit.random() - 0.5), vy: -30, drag: 3, scale0: 0.6, scale1: 0.2 });
    }
    if (kit.once('hand', HAND_FROM + 0.01)) kit.shout('ピキピキッ', 34, -24, 10, 'fxRed', 0.7, 900);
    if (kit.once('done', RISE_TO)) {
      kit.shout('ガキィン', -46, -38, -8, 'fxBlue', 1.3, 1_000);
      kit.spawn({ kind: 'glint', life: 600, x: 14, y: -18, scale0: 0.6, scale1: 1.8, spin: 120 });
      kit.jolt(2);
    }

    // ── hands: on its hip and beckoning; knocking; flicking the dust; scratching ──
    const knock = bell(q, 0.34, 0.35, 0.385, 0.395);
    const flick = bell(q, 0.67, 0.69, 0.74, 0.76);
    const itch = bell(q, 0.78, 0.8, 0.88, SHED_AT);
    const relief = bell(q, 0.92, 0.94, 0.98, 1);
    if (knock > 0.5) shellHand(kit, 6 + 3 * Math.abs(Math.sin(e / 50)), 4, hardR, -20);
    else if (flick > 0.3) shellHand(kit, -14 - 10 * Math.abs(Math.sin(e / 70)), -18, hardR, -60);
    else if (itch > 0.3) shellHand(kit, 24 + 2 * Math.sin(e / 30), 2 + 6 * Math.sin(e / 35), hardR, 160);
    else if (relief > 0.3) kit.hand(25, 2 + 5 * Math.sin(e / 40));
    else if (q < HAND_FROM) kit.hand(28, -4 - 4 * Math.abs(Math.sin(e / 160)));
    else shellHand(kit, 28, -3, hardR, 10 * Math.sin(e / 400));
    shellHand(kit, -27, 8, hardL, -38);
    if (kit.once('beckon', 0.03)) kit.shout('ほらほら', 34, -42, 8, 'paper', 0.9, 900);
    if (kit.once('knock', 0.35)) kit.shout('コンコン', 16, -42, 6, 'paper', 1, 900);

    // ── the boulder: lobbed from far off, meets its side, hangs a beat, bursts ──
    if (q > BOULDER_FROM && q < BOULDER_BURST) {
      if (q < BOULDER_HIT) {
        const f = (q - BOULDER_FROM) / (BOULDER_HIT - BOULDER_FROM);
        arcAt(f, BOULDER_START.x, BOULDER_START.y, BOULDER_END.x, BOULDER_END.y, 110, ARC);
        kit.front('p26Boulder', ARC.x + wx, ARC.y + wy, -f * 300, 2.9);
        if (kit.every(50)) kit.spawn({ kind: 'dust', life: 300, x: ARC.x + wx - 20, y: ARC.y + wy, scale0: 0.8, scale1: 1.4 });
      } else {
        // Hit-stop: it hangs against the shell, cracking, while everything holds still.
        kit.front('p26BoulderCracked', BOULDER_END.x + wx, BOULDER_END.y + wy, -300, 2.9);
      }
    }
    if (kit.once('whoosh', BOULDER_FROM + 0.01)) kit.shout('ブンッ', -150, -110, -10, 'paper', 1.6, 700);
    kit.flash(bell(q, BOULDER_HIT, BOULDER_HIT + 0.001, BOULDER_HIT + 0.004, BOULDER_HIT + 0.007));
    if (kit.once('thud', BOULDER_HIT)) kit.jolt(3);
    if (kit.once('burst', BOULDER_BURST)) {
      kit.jolt(7);
      kit.shout('ドガァッ', -110, -80, -12, 'paper', 2.1, 1_000);
      kit.spawn({ kind: 'shockRing', life: 420, x: -30, y: -6, scale0: 0.4, scale1: 2.2 });
      // The rubble flies back the way it came, rains down and lies where it falls.
      for (let i = 0; i < 14; i++) {
        const big = i % 3 === 0;
        kit.spawn({
          kind: big ? 'p26Shard' : 'pebble',
          life: 4_200,
          x: -40 - 14 * kit.random(),
          y: -8 + 20 * (kit.random() - 0.5),
          vx: -20 - (i % 2 === 0 ? 70 : 170) * kit.random(),
          vy: -80 - 200 * kit.random(),
          gravity: 560,
          floor: 26,
          bounce: 0.38,
          spin: 500 * kit.flip(),
          scale0: big ? 2.2 + kit.random() : 1.4 + kit.random(),
          scale1: big ? 2 : 1.3,
        });
      }
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 1_100, x: -40, y: -21 + 10 * i, vx: -60 - 60 * kit.random(), vy: -20, drag: 3, scale0: 1.6, scale1: 3.4 });
    }
    if (kit.once('heh', 0.505)) kit.shout('ふん', 26, -42, 8, 'paper', 1, 700);

    // ── the sword: spinning in from the right, snapping on its head ──
    const swordGone = 1 - smoothstep(0.95, 0.97, q);
    if (q > SWORD_FROM && q < SWORD_SNAP) {
      const f = Math.min(1, (q - SWORD_FROM) / (SWORD_HIT - SWORD_FROM));
      arcAt(f, SWORD_START.x, SWORD_START.y, SWORD_END.x, SWORD_END.y, 26, ARC);
      const angle = 145 + (1 - f) * 900;
      const a = (angle * Math.PI) / 180;
      // Placed by its middle, so it turns about its middle as it flies.
      kit.front('p26Sword', ARC.x - 40 * Math.cos(a) + wx, ARC.y - 40 * Math.sin(a) + wy, angle, 1.6);
      if (f < 1 && kit.every(40)) kit.spawn({ kind: 'streak', life: 160, x: ARC.x + wx + 30, y: ARC.y + wy, rot0: 90, scale0: 1.4, scale1: 0.6 });
    }
    kit.flash(bell(q, SWORD_HIT, SWORD_HIT + 0.001, SWORD_HIT + 0.004, SWORD_HIT + 0.007));
    if (kit.once('clang', SWORD_HIT)) {
      kit.jolt(3);
      kit.spawn({ kind: 'glint', life: 500, x: 6, y: -28, scale0: 0.8, scale1: 2.2, spin: 90 });
    }
    if (q >= SWORD_SNAP) {
      const t = secondsSince(q, SWORD_SNAP);
      tossAt(t, HILT_TOSS, FLIGHT);
      kit.front('p26SwordStub', FLIGHT.x + wx, FLIGHT.y + wy, 145 + FLIGHT.rot, 1.6, swordGone);
      tossAt(t, POINT_TOSS, FLIGHT);
      // Once down, it stands stuck in the ground, point first, still quivering.
      const stuck = FLIGHT.resting || FLIGHT.bounces > 0;
      const quiver = stuck ? 6 * springAt(t - 0.9, 7, 6) : 0;
      kit.front('p26SwordTip', FLIGHT.x + wx, FLIGHT.y + wy, stuck ? 68 + quiver : FLIGHT.rot, 1.6, swordGone);
    }
    if (kit.once('snap', SWORD_SNAP)) {
      kit.jolt(4);
      kit.shout('パキィン', 50, -78, 8, 'paper', 1.7, 900);
      for (let i = 0; i < 7; i++) kit.spawn({ kind: 'spark', life: 420, x: 6, y: -30, vx: 120 * Math.cos(-0.3 - i * 0.45), vy: 120 * Math.sin(-0.3 - i * 0.45), drag: 4, scale0: 1.1, scale1: 0.2, spin: 200 });
    }

    // ── the brush-off ──
    if (flick > 0.3 && kit.every(110)) kit.spawn({ kind: 'dust', life: 600, x: -22, y: -18, vx: -40, vy: -6, drag: 2, scale0: 0.5, scale1: 1.2 });
    if (kit.once('flick', 0.69)) kit.shout('パッパッ', -52, -40, -8, 'paper', 1, 800);

    // ── the itch it cannot get at: claws clicking on the shell ──
    if (itch > 0.01) kit.front('p26Itch', 35, -12 + Math.sin(e / 90), 0, 1.3, itch);
    if (itch > 0.4 && kit.every(120)) kit.spawn({ kind: 'spark', life: 220, x: 22, y: 2 + 6 * Math.sin(e / 35), vx: 30, vy: -14, drag: 3, scale0: 0.6, scale1: 0.2 });
    if (kit.once('scratch', 0.8)) kit.shout('カリカリ', 32, -40, 8, 'paper', 1, 900);
    if (kit.once('sweat', 0.84)) kit.sweat();
    if (kit.once('grr', 0.865)) kit.shout('ぐぬぬ…', -48, -36, -6, 'paper', 0.95, 800);
    // It gives up: the shell flakes away and falls.
    if (kit.once('off', SHED_AT)) {
      kit.shout('パキパキッ', -50, -44, -8, 'fxBlue', 1.1, 800);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + 0.4 * kit.random();
        const r = 10 + 14 * kit.random();
        kit.spawn({ kind: 'p26ShellFlake', life: 2_600, x: r * Math.cos(a), y: r * Math.sin(a), vx: (30 + 50 * kit.random()) * Math.cos(a), vy: (20 + 40 * kit.random()) * Math.sin(a) - 50 - 40 * kit.random(), gravity: 520, floor: 26, bounce: 0.3, spin: 500 * kit.flip(), rot0: 360 * kit.random(), scale0: 1 + 0.6 * kit.random(), scale1: 1 });
      }
    }
    if (kit.once('ahh', 0.935)) kit.shout('ふう~', -46, -36, -6, 'paper', 1, 900);

    const grin: [number, number] | null = q < 0.78 ? [0.3, 1] : null;
    return { mouth: itch > 0.3 ? [0.12, 0] : relief > 0.3 ? [0.24, 0.9] : grin, head: null };
  },
};

// ── the steel arm and the flying wrench ──────────────────────────────────────

const WRENCH_MS = 8_000;
/** The steel arm's shoulder, on its own right (the left of the picture), tucked behind the body. */
const SHOULDER = { x: -22, y: -4 };
/** The wrench: a glint far off to the left, a spinning flight, the bonk, a beat held, and off it bounces. */
const GLINT_AT = 0.255;
const THROW_AT = 0.265;
const BONK_AT = 0.33;
const BONK_GO = 0.34;
const THROW_FROM = { x: -200, y: -44 };
const THROW_TO = { x: -10, y: -32 };
const WRENCH_OFF = { x: -10, y: -36, vx: -120, vy: -170, gravity: 720, floor: 24, bounce: 0.35, grip: 0.55, spin: -720 };
const BOLT_AT = 0.905;
const BOLT_DROP = { x: SHOULDER.x - 22, y: 14, vx: -30, vy: -60, gravity: 700, floor: 25, bounce: 0.45, grip: 0.6, spin: -500 };
const WFLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
/** Spiky bubbles of scolding from off to the left, in the scene: when each pops in, where, how big. */
const BUBBLES = [
  { at: 0.42, x: -100, y: -50, rot: -8, s: 1.4 },
  { at: 0.47, x: -82, y: 0, rot: 10, s: 1.15 },
  { at: 0.52, x: -62, y: -90, rot: -14, s: 1 },
  { at: 0.56, x: -118, y: -6, rot: 4, s: 0.9 },
] as const;
const MEEK_FROM = 0.62;
const MEEK_TO = 0.87;
const meekOf = (q: number): number => bell(q, MEEK_FROM, 0.66, 0.85, MEEK_TO);

/**
 * The mechanic's wrench. A steel arm, dented and cracked, flexed proudly as
 * if it were a medal. Wide: a glint far off to the left, and a wrench comes
 * spinning the whole way across and bonks it on the head; everything holds a
 * beat, then the wrench clatters to the ground and a bump rises. Spiky
 * bubbles of furious scolding pop in from off to the left, one after
 * another, while it shrinks. Close: it sits meekly while a gloved hand works
 * a wrench on the elbow and another a screwdriver on the shoulder, and the
 * dents pop out. Good as new: it flexes again, gleaming, and a bolt drops off
 * and bounces away. It glances left in alarm.
 */
const wrenchBonkScolding: SuperpowerDef = {
  title: 'Wrench Bonk Scolding',
  costume: { body: 'overalls' },
  ms: WRENCH_MS,
  pose(p, { q, e, k }) {
    const proud = bell(q, 0.02, 0.06, 0.24, 0.27);
    const spot = bell(q, GLINT_AT, GLINT_AT + 0.01, BONK_AT - 0.005, BONK_AT);
    const bonk = bell(q, BONK_AT, BONK_AT + 0.002, BONK_GO + 0.02, BONK_GO + 0.05);
    const dizzy = bell(q, BONK_GO, BONK_GO + 0.02, 0.41, 0.43);
    const scolded = bell(q, 0.41, 0.44, 0.6, MEEK_FROM + 0.02);
    const meek = meekOf(q);
    const pleased = bell(q, MEEK_TO, 0.89, 0.925, BOLT_AT);
    const alarm = bell(q, BOLT_AT, BOLT_AT + 0.008, 0.975, 0.995);
    // Proud: beaming, chest out, bouncing.
    blend(p, happy, proud * k);
    p.stretch += 0.06 * proud * k;
    p.rot += 5 * proud * k;
    p.y -= 1.6 * Math.abs(Math.sin(e / 220)) * proud * k;
    // A glint off to the left: eyes swing over, too late.
    blend(p, wide, spot * k);
    p.gazeX = lerp(p.gazeX, -1, spot * k);
    // Bonk: flattened, eyes screwed shut.
    blend(p, squeeze, bonk * k);
    p.y += 4 * bonk * k;
    p.stretch -= 0.24 * bonk * k;
    p.rot += 9 * Math.sin(e / 90) * dizzy * k;
    p.gazeX = lerp(p.gazeX, 0.6 * Math.cos(e / 90), dizzy * k);
    // Scolded: small, sorry, eyes on the scolding.
    blend(p, sad, scolded * k);
    p.gazeX = lerp(p.gazeX, -0.9, scolded * k);
    p.gazeY = lerp(p.gazeY, -0.2, scolded * k);
    p.stretch -= 0.1 * scolded * k;
    p.y += 2.5 * scolded * k;
    p.x += 0.5 * Math.sin(e / 30) * scolded * k;
    // Sitting meekly to be mended, eyes down.
    blend(p, sad, meek * k);
    blend(p, halfLid, 0.6 * meek * k);
    p.gazeY = lerp(p.gazeY, 0.6, meek * k);
    p.gazeX = lerp(p.gazeX, -0.3, meek * k);
    p.y += 5 * meek * k;
    p.stretch -= 0.16 * meek * k;
    p.blush += 0.4 * meek * k;
    // Mended and pleased, then a bolt drops: alarm, a glance to the left.
    blend(p, happy, pleased * k);
    p.rot += 5 * pleased * k;
    blend(p, round, alarm * k);
    p.gazeX = lerp(p.gazeX, -1, alarm * k);
    p.x += 0.7 * Math.sin(e / 25) * alarm * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const meek = meekOf(q);
    const up = q < 0.4 || q > MEEK_TO;
    const dents = 1 - smoothstep(0.72, 0.84, q);
    const proud = bell(q, 0.02, 0.06, 0.24, 0.27);
    const pump = up ? 1 + 0.07 * Math.max(0, Math.sin(e / 140)) * proud : 1;

    // ── the shots ──
    // Medium on the proud flex; wide for the throw; close on the bump; the scolding fills the left;
    // close on the mending; medium for the flex and the bolt.
    // The pull back to the glint is slow; the push in on the bump is a hard cut on the impact frame.
    const toThrow = smoothstep(0.19, 0.255, q);
    if (q < BONK_AT) kit.camera(lerp(1.02, 0.52, toThrow), lerp(-12, -80, toThrow), 0);
    else if (q < 0.41) kit.camera(1.12, -4, 0);
    else if (q < MEEK_FROM + 0.01) kit.camera(0.7, -52, 0);
    else if (q < MEEK_TO) kit.camera(0.96, -20, 0);
    else kit.camera(0.9, -20, 0);
    if (kit.once('cutBonk', BONK_AT)) kit.cut();

    // ── the steel arm, on its right side, its shoulder tucked behind the body ──
    const armOn = bell(q, 0, 0.02, 0.94, 0.965);
    if (armOn > 0.01) {
      const sy = SHOULDER.y + 3 * meek;
      if (up) {
        kit.back('p26SteelArmUp', SHOULDER.x, sy, 0, pump, armOn, -1);
        if (dents > 0.01) kit.back('p26DentsUp', SHOULDER.x, sy, 0, pump, armOn * dents, -1);
      } else {
        // Held out to be mended.
        kit.back('p26SteelArmDown', SHOULDER.x, sy, 60 * meek, 1, armOn, -1);
        if (dents > 0.01) kit.back('p26DentsDown', SHOULDER.x, sy, 60 * meek, 1, armOn * dents, -1);
      }
    }
    if (kit.once('show', 0.06)) kit.shout('ドヤッ', 34, -42, 8, 'paper', 1.3, 900);
    // It still sparks and rattles where it was smashed.
    if (q > 0.08 && q < 0.25 && kit.every(380)) kit.spawn({ kind: 'spark', life: 300, x: SHOULDER.x - 30, y: SHOULDER.y - 16, vx: -40, vy: -30, drag: 3, scale0: 0.9, scale1: 0.2, spin: 200 });
    if (kit.once('clunk', 0.18)) kit.shout('ギギッ', -78, -58, -8, 'paper', 0.8, 600);

    // Its other hand: on its hip; up in protest; in its lap; then pointing at the arm again.
    if (q < GLINT_AT) kit.hand(26, 8 + Math.sin(e / 200));
    else if (q < 0.41) kit.hand(26, -10 + 4 * bell(q, BONK_GO, 0.35, 0.4, 0.41));
    else if (q < MEEK_FROM) kit.hand(24 + 2 * Math.sin(e / 40), 0);
    else if (q < MEEK_TO) kit.hand(8, 20);
    else kit.hand(24, 8);

    // ── the wrench: a glint far off, spinning the whole way across, the bonk held, then off it clatters ──
    if (kit.once('glint', GLINT_AT)) {
      kit.spawn({ kind: 'glint', life: 500, x: THROW_FROM.x + 30, y: THROW_FROM.y, scale0: 0.8, scale1: 2.6, spin: 120 });
      kit.shout('キラッ', THROW_FROM.x + 40, THROW_FROM.y - 40, -8, 'fxGold', 1.3, 600);
    }
    if (q > THROW_AT && q < BONK_GO) {
      const f = Math.min(1, (q - THROW_AT) / (BONK_AT - THROW_AT));
      const x = lerp(THROW_FROM.x, THROW_TO.x, f);
      const y = lerp(THROW_FROM.y, THROW_TO.y, f) - 18 * Math.sin(Math.PI * f);
      kit.front('wrench', x + wx, y + wy, -(1 - f) * 1_260 + 60, 1.5);
      if (f < 1 && kit.every(35)) kit.spawn({ kind: 'streak', life: 180, x: x + wx - 24, y: y + wy, rot0: 90, scale0: 1.6, scale1: 0.6 });
    }
    kit.flash(bell(q, BONK_AT, BONK_AT + 0.001, BONK_AT + 0.004, BONK_AT + 0.007));
    if (kit.once('bonk', BONK_AT)) {
      kit.shout('ゴンッ!!', 22, -74, 8, 'paper', 2.2, 1_000);
      kit.spawn({ kind: 'shockRing', life: 300, x: -6, y: -30, scale0: 0.3, scale1: 1 });
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'spark', life: 360, x: -8, y: -30, vx: 110 * Math.cos(-0.4 - i * 0.5), vy: 110 * Math.sin(-0.4 - i * 0.5), drag: 4, scale0: 1.1, scale1: 0.2, spin: 200 });
    }
    if (kit.once('let go', BONK_GO)) kit.jolt(5);
    if (q >= BONK_GO) {
      tossAt(((q - BONK_GO) * WRENCH_MS) / 1000, WRENCH_OFF, WFLIGHT);
      // Down for good, it lies flat on the ground.
      kit.front('wrench', WFLIGHT.x + wx, WFLIGHT.y + wy - (WFLIGHT.resting ? 2 : 0), WFLIGHT.resting ? 180 : 60 + WFLIGHT.rot, 1.2, 1 - smoothstep(0.55, 0.58, q));
    }
    // The bump, and stars going round it for a moment.
    const bump = popOut((q - BONK_GO) / 0.04) * smoothstep(BONK_GO, BONK_GO + 0.002, q) * (1 - smoothstep(0.95, 0.98, q));
    // The top of its head sinks as it is flattened, scolded and sat down: the bump stays on it.
    const flat = bell(q, BONK_AT, BONK_AT + 0.002, BONK_GO + 0.02, BONK_GO + 0.05);
    const sunk = 9 * meek + 5 * bell(q, 0.41, 0.44, 0.6, MEEK_FROM + 0.02) + 10 * flat;
    if (bump > 0.01) kit.front('p26Bump', -4, -26 - 4 * bump + sunk, 0, 1.2 * bump * (1 + 0.06 * Math.sin(e / 110)));
    const stars = bell(q, BONK_GO, BONK_GO + 0.02, 0.41, 0.43);
    if (stars > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 200 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 22 * Math.cos(a), -36 + sunk + 5 * Math.sin(a), 0, 1, stars * (Math.sin(a) > -0.3 ? 1 : 0.5));
      }
    }

    // ── the scolding: spiky bubbles from off to the left, one after another ──
    for (let i = 0; i < BUBBLES.length; i++) {
      const b = BUBBLES[i]!;
      const on = bell(q, b.at, b.at + 0.01, 0.6, MEEK_FROM + 0.01);
      if (on < 0.01) continue;
      const jig = 1.4 * Math.sin(e / 25 + i * 2);
      kit.front('p26ScoldBubble', b.x + wx + jig, b.y + wy - jig, b.rot, b.s * popOut((q - b.at) / 0.025), on);
      if (kit.once(`scold${i}`, b.at)) kit.jolt(1.5);
    }
    if (kit.once('scoldA', 0.43)) kit.shout('ガミガミ', -88, -118, -6, 'fxRed', 1.4, 1_300);
    if (kit.once('scoldB', 0.53)) kit.shout('ガミガミ!!', 10, -60, 8, 'fxRed', 1.5, 1_200);
    if (kit.once('sweat', 0.45)) kit.sweat();
    if (kit.once('sweat2', 0.55)) kit.sweat();
    if (q > 0.43 && q < MEEK_FROM && kit.emotes.manga) kit.front('anger', -108, -104, 0, 1.5 + 0.2 * Math.sin(e / 60), bell(q, 0.43, 0.45, 0.6, MEEK_FROM));

    // ── mended: a gloved hand works a wrench on the elbow, another a screwdriver at the shoulder ──
    const mend = bell(q, 0.645, 0.67, 0.84, 0.865);
    if (mend > 0.01) {
      const sy = SHOULDER.y + 3 * meek;
      const turn = 40 + 24 * Math.sin(e / 110);
      const ex = SHOULDER.x - 18;
      const ey = sy - 1.5;
      const reach = 1 - mend;
      const ta = (turn * Math.PI) / 180;
      // The wrench's jaw on the elbow; a gloved hand from above and to the left holds the handle and turns it.
      const gx = ex - 30 * Math.cos(ta) - 40 * reach;
      const gy = ey - 30 * Math.sin(ta) - 30 * reach;
      kit.front('wrench', (ex + gx) / 2, (ey + gy) / 2, turn + 180, 1.1, mend);
      kit.front('p26Mender', gx, gy, turn, 1, mend);
      if (kit.every(240)) kit.spawn({ kind: 'spark', life: 260, x: ex, y: ey, vx: 50 * kit.flip(), vy: -50, drag: 3, scale0: 0.8, scale1: 0.2 });
    }
    if (kit.once('tighten', 0.68)) kit.shout('キュッキュッ', 4, -50, 8, 'paper', 1.1, 1_000);
    if (kit.once('tighten2', 0.77)) kit.shout('カチャカチャ', -62, -34, -8, 'paper', 0.95, 900);
    if (kit.once('pop', 0.8)) kit.shout('ポコッ', -60, 4, -6, 'paper', 0.9, 600);

    // ── good as new, flexed again, and a bolt drops off ──
    if (kit.once('shine', MEEK_TO + 0.005)) {
      kit.spawn({ kind: 'glint', life: 800, x: SHOULDER.x - 28, y: SHOULDER.y - 40, scale0: 0.8, scale1: 2.2, spin: 120 });
      kit.spawn({ kind: 'glint', life: 600, x: SHOULDER.x - 14, y: SHOULDER.y - 4, scale0: 0.5, scale1: 1.4, spin: 160 });
      kit.shout('ピカッ', 30, -42, 8, 'fxGold', 1.3, 700);
    }
    if (q >= BOLT_AT) {
      tossAt(((q - BOLT_AT) * WRENCH_MS) / 1000, BOLT_DROP, WFLIGHT);
      kit.front('nut', WFLIGHT.x + wx, WFLIGHT.y + wy, WFLIGHT.rot, 1.1, 1 - smoothstep(0.945, 0.965, q));
    }
    if (kit.once('drop', BOLT_AT + 0.02)) kit.shout('コロン', -70, -10, -8, 'paper', 1, 450);
    if (kit.once('gulp', BOLT_AT + 0.01)) kit.sweat();

    const mouth: [number, number] | null =
      q < GLINT_AT ? [0.3, 0.9] : q > BONK_AT && q < 0.41 ? [0.5, 0] : q > 0.41 && q < MEEK_TO ? [0.1, 0] : q > MEEK_TO && q < BOLT_AT ? [0.25, 0.9] : q > BOLT_AT ? [0.35, 0] : null;
    return { mouth, head: null };
  },
};

// ── the claws ────────────────────────────────────────────────────────────────

const CLAW_MS = 8_000;
/** The boulder, far off to the right, and how big it is drawn. */
const ROCK_X = 150;
const ROCK_S = 2.3;
/** The leap: a crouch, up to the top of the leap over the boulder, a hang, the dive and swipe, the landing beyond. */
const CROUCH_AT = 0.2;
const LEAP_AT = 0.255;
const APEX_AT = 0.33;
const DIVE_AT = 0.352;
const SWIPE_AT = 0.362;
const SWIPE_GO = 0.371;
const LAND_AT = 0.384;
const HOME_FROM = 0.865;
const HOME_TO = 0.955;
const APEX = { x: 118, y: -150 };
const MID = { x: 176, y: -84 };
const LANDING = { x: 274, y: 0 };
/** Where the leap carries it, from where it stands at rest. Scratch, rewritten every frame. */
const LEAP = { x: 0, y: 0 };
function leapAt(q: number): void {
  if (q < LEAP_AT) {
    LEAP.x = 0;
    LEAP.y = 0;
  } else if (q < APEX_AT) {
    // Up, slowing as it rises.
    const k = (q - LEAP_AT) / (APEX_AT - LEAP_AT);
    const out = 1 - (1 - k) * (1 - k);
    LEAP.x = APEX.x * (1 - (1 - k) * (1 - k) * (1 - k));
    LEAP.y = APEX.y * out;
  } else if (q < DIVE_AT) {
    // Hanging at the top, claw raised.
    const k = (q - APEX_AT) / (DIVE_AT - APEX_AT);
    LEAP.x = APEX.x + 4 * k;
    LEAP.y = APEX.y - 3 * Math.sin(Math.PI * k);
  } else if (q < SWIPE_AT) {
    const k = (q - DIVE_AT) / (SWIPE_AT - DIVE_AT);
    LEAP.x = lerp(APEX.x + 4, MID.x, k * k);
    LEAP.y = lerp(APEX.y, MID.y, k * k);
  } else if (q < SWIPE_GO) {
    // Hit-stop: held still as the claws go through.
    LEAP.x = MID.x;
    LEAP.y = MID.y;
  } else if (q < LAND_AT) {
    const k = (q - SWIPE_GO) / (LAND_AT - SWIPE_GO);
    LEAP.x = lerp(MID.x, LANDING.x, k);
    LEAP.y = lerp(MID.y, LANDING.y, k * k);
  } else if (q < HOME_FROM) {
    LEAP.x = LANDING.x;
    LEAP.y = LANDING.y;
  } else {
    // A bound back home over the boulder.
    const k = smoothstep(HOME_FROM, HOME_TO, q);
    arcAt(k, LANDING.x, LANDING.y, 0, 0, 120, LEAP);
  }
}
/** The slabs: how far each parts from the next along the cut, and how far it tips. */
const SLAB_KINDS = ['p26Slab0', 'p26Slab1', 'p26Slab2', 'p26Slab3', 'p26Slab4'] as const;
const PART_AT = 0.56;
const TOPPLE_AT = 0.6;

/**
 * The claw strike. White dog ears, long white hair, a wide red sleeve. Close:
 * it cracks its knuckles, grinning. Wide: a boulder stands far off to the
 * right. It crouches and leaps, high and across; at the top of the leap it
 * hangs, one clawed hand raised; it dives, and the claws go through the
 * boulder in a white flash, everything held for a beat, four golden crescents
 * of claw-light hanging in the air. It lands well beyond, its back to the
 * boulder, cool. A beat; the boulder slides apart in clean slabs and topples.
 * It blows on its claws, sniffs, then shakes out its stinging hand, and
 * bounds back home over the rubble.
 */
const clawedCrescentLeap: SuperpowerDef = {
  title: 'Clawed Crescent Leap',
  ms: CLAW_MS,
  pose(p, { q, e, k }) {
    leapAt(q);
    p.x += LEAP.x * k;
    p.y += LEAP.y * k;
    const ready = bell(q, 0, 0.04, CROUCH_AT, CROUCH_AT + 0.03);
    const crouch = bell(q, CROUCH_AT, CROUCH_AT + 0.04, LEAP_AT - 0.005, LEAP_AT);
    const rise = bell(q, LEAP_AT, LEAP_AT + 0.008, APEX_AT - 0.02, APEX_AT);
    const apex = bell(q, APEX_AT - 0.02, APEX_AT, DIVE_AT, DIVE_AT + 0.005);
    const dive = bell(q, DIVE_AT, DIVE_AT + 0.004, LAND_AT - 0.004, LAND_AT);
    const land = bell(q, LAND_AT, LAND_AT + 0.004, LAND_AT + 0.02, LAND_AT + 0.05);
    const cool = bell(q, LAND_AT + 0.03, LAND_AT + 0.06, 0.79, 0.81);
    const sting = bell(q, 0.8, 0.82, 0.85, HOME_FROM);
    const bound = bell(q, HOME_FROM, HOME_FROM + 0.01, HOME_TO - 0.01, HOME_TO);
    const home = bell(q, HOME_TO, HOME_TO + 0.008, 0.97, 0.99);
    // Sizing up the boulder, grinning.
    blend(p, fierce, Math.max(ready, crouch, rise, apex, dive) * k);
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(ready, crouch, rise) * k);
    // Crouched to spring.
    p.y += 6 * crouch * k;
    p.stretch -= 0.24 * crouch * k;
    p.x += 0.4 * Math.sin(e / 24) * crouch * k;
    // Up: stretched long along the leap, eyes on the target below.
    p.stretch += 0.16 * rise * k;
    p.rot += 14 * rise * k;
    p.gazeY = lerp(p.gazeY, 0.7, Math.max(rise, apex) * k);
    p.gazeX = lerp(p.gazeX, 0.6, apex * k);
    // At the top: coiled, turned back for the swipe.
    p.rot -= 12 * apex * k;
    // The dive: stretched along it, eyes wide.
    blend(p, wide, dive * k);
    p.stretch += 0.2 * dive * k;
    p.rot += 40 * dive * k;
    // Down: squashed flat, then cool with its back to the boulder.
    p.stretch -= 0.26 * land * k;
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0.7, cool * k);
    p.rot += 4 * cool * k;
    // The sting.
    blend(p, squeeze, sting * k);
    p.x += 1.4 * Math.sin(e / 18) * sting * k;
    // The bound home: stretched, then a little squash on arrival.
    p.stretch += 0.12 * bound * k;
    p.stretch -= 0.16 * home * k;
    blend(p, happy, home * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const rockOn = bell(q, 0, 0.02, 0.93, 0.96);
    const part = smoothstep(PART_AT, PART_AT + 0.04, q);
    const fall = smoothstep(TOPPLE_AT, TOPPLE_AT + 0.06, q);

    // ── the shots ──
    // Close on the knuckles; wide for the crouch, leap and swipe; medium on the landing and the
    // boulder parting; close on the cool and the sting; wide again for the bound home.
    // Every change of framing is driven slowly here, so the spring follows without a lurch.
    const toWide = smoothstep(0.13, 0.23, q);
    const toLand = smoothstep(LAND_AT - 0.01, LAND_AT + 0.05, q);
    const toCool = smoothstep(0.64, 0.7, q);
    const toBound = smoothstep(0.81, 0.865, q);
    const across = smoothstep(HOME_FROM, HOME_TO, q);
    const toHome = smoothstep(0.935, 0.985, q);
    let zoom = lerp(1.15, 0.5, toWide);
    zoom = lerp(zoom, 0.52, toLand);
    zoom = lerp(zoom, 0.95, toCool);
    zoom = lerp(zoom, 0.55, toBound);
    zoom = lerp(zoom, 0.95, toHome);
    let cx = lerp(10, 88, toWide);
    cx = lerp(cx, 192, toLand);
    cx = lerp(cx, 280, toCool);
    cx = lerp(cx, 216, toBound);
    cx = lerp(cx, 30, across);
    cx = lerp(cx, 0, toHome);
    kit.camera(zoom, cx, 0);

    // ── long white hair behind it, streaming as it leaps ──
    const trail = 24 * bell(q, LEAP_AT, LEAP_AT + 0.01, APEX_AT - 0.02, APEX_AT) + 44 * bell(q, DIVE_AT, DIVE_AT + 0.004, LAND_AT - 0.002, LAND_AT + 0.004);
    const settle = q > LAND_AT ? -16 * springAt(((q - LAND_AT) * CLAW_MS) / 1000, 2.2, 4) * (q < HOME_FROM ? 1 : 0) : 0;
    const homeTrail = -20 * bell(q, HOME_FROM, HOME_FROM + 0.01, HOME_TO - 0.02, HOME_TO);
    // The mane goes by shrinking as well as fading, so it never lingers as a grey disc.
    const maneOn = bell(q, 0, 0.02, 0.93, 0.96);
    if (maneOn > 0.01) kit.back('p26WhiteMane', 0, -16, trail + settle + homeTrail + 3 * Math.sin(e / 300), 0.6 + 0.4 * maneOn, maneOn);

    // ── the boulder: whole until the claws go through, then slabs that part and topple ──
    const rx = ROCK_X + wx;
    const ry = 26 + wy;
    if (rockOn > 0.01) {
      if (q < SWIPE_AT) kit.front('p26Rock', rx, ry, 0, ROCK_S, rockOn);
      else {
        for (let i = 0; i < SLAB_KINDS.length; i++) {
          // The slices part sideways along the ground, the outer ones leaning away, then settle.
          const settle = q > TOPPLE_AT ? 1 - 0.25 * springAt(((q - TOPPLE_AT) * CLAW_MS) / 1000, 2.5, 5) : 1;
          const spread = (2 - i) * (2.2 * part + 3.4 * fall * settle) * ROCK_S;
          const tip = (2 - i) * 5 * fall * settle;
          kit.front(SLAB_KINDS[i]!, rx + spread, ry, tip, ROCK_S, rockOn);
        }
      }
    }
    // The claw-light hangs in the air over the boulder, flickering, then thins and fades.
    const arcs = bell(q, SWIPE_AT - 0.001, SWIPE_AT + 0.004, 0.5, 0.58);
    if (arcs > 0.01) {
      const flick = Math.floor(e / 60) % 3 === 0;
      const swell = 1 + 0.12 * (1 - smoothstep(SWIPE_AT, SWIPE_AT + 0.02, q));
      kit.front(q > 0.47 || flick ? 'p26ClawArcsThin' : 'p26ClawArcs', rx, ry, 0, ROCK_S * swell, arcs);
    }
    // The impact: the body goes white, the frame holds, then the jolt.
    kit.flash(bell(q, SWIPE_AT, SWIPE_AT + 0.001, SWIPE_AT + 0.005, SWIPE_AT + 0.009));
    if (q > SWIPE_AT && q < SWIPE_AT + 0.005) kit.back('veilWhite', rx, ry - 40, 0, 0.9, 0.8);
    if (kit.once('swipe', SWIPE_AT)) {
      kit.shout('ザシュッ!!', rx - 70, ry - 150, -10, 'fxGold', 2.4, 1_100);
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'spark', life: 520, x: rx - 30 + 60 * kit.random(), y: ry - 90 + 70 * kit.random(), vx: 120 * kit.flip(), vy: -60 - 80 * kit.random(), drag: 4, scale0: 2, scale1: 0.3, spin: 200 });
      }
    }
    if (kit.once('swipeGo', SWIPE_GO)) kit.jolt(5);

    // ── its hands: the clawed one in its red sleeve, and the other ──
    const crack = bell(q, 0.03, 0.05, 0.17, CROUCH_AT);
    const cock = bell(q, CROUCH_AT, CROUCH_AT + 0.02, LEAP_AT, LEAP_AT + 0.01);
    const raised = q >= LEAP_AT && q < DIVE_AT;
    const swinging = q >= DIVE_AT && q < LAND_AT + 0.02;
    const blow = bell(q, 0.68, 0.7, 0.78, 0.8);
    const sting = bell(q, 0.8, 0.82, 0.85, HOME_FROM);
    if (crack > 0.01) {
      // Knuckles cracked one by one: the claws flex in and out.
      const flex = 10 * Math.max(0, Math.sin(e / 80));
      kit.front('p26Claw', 20, -2, 10 + flex, 1.2, crack);
      kit.hand(10, 6 + 2 * Math.max(0, Math.sin(e / 80)));
    } else if (cock > 0.01) {
      kit.front('p26Claw', -24, 10, -80, 1.2, cock);
      kit.hand(20, 14);
    } else if (raised) {
      const up = smoothstep(LEAP_AT, APEX_AT, q);
      kit.front('p26Claw', lerp(-22, -16, up), lerp(4, -40, up), lerp(-70, -20, up), 1.7);
      kit.hand(18, 10);
    } else if (swinging) {
      const sw = smoothstep(DIVE_AT, SWIPE_GO, q);
      kit.front('p26Claw', lerp(-16, 34, sw), lerp(-40, 22, sw), lerp(-20, 160, sw), 1.7);
      kit.hand(-20, -6);
    } else if (blow > 0.01) {
      kit.front('p26Claw', 10, 4, -20, 1.2, blow);
      kit.hand(-24, 10);
    } else if (sting > 0.01) {
      kit.front('p26Claw', 28 + 4 * Math.sin(e / 18), 6, 30 * Math.sin(e / 18), 1.2, sting);
      kit.hand(-24, 10);
    } else if (q >= LAND_AT + 0.02 && q < HOME_FROM) {
      kit.front('p26Claw', 28, 12, 160, 1.2);
      kit.hand(-25, 10);
    } else if (q >= HOME_FROM) {
      kit.front('p26Claw', 26, 4, 40, 1.15, bell(q, HOME_FROM, HOME_FROM + 0.01, 0.94, 0.965));
      kit.hand(-25, 4);
    }
    if (kit.once('crackA', 0.06)) kit.shout('ポキッ', 34, -30, 10, 'paper', 0.8, 600);
    if (kit.once('crackB', 0.11)) kit.shout('ポキッ', 40, -14, 14, 'paper', 0.8, 600);
    if (kit.once('crackC', 0.15)) kit.shout('ポキポキッ', -40, -34, -8, 'paper', 0.9, 700);
    if (kit.once('leap', LEAP_AT)) {
      kit.jolt(2);
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'dust', life: 900, x: side * (10 + 8 * kit.random()), y: 24, vx: side * (50 + 60 * kit.random()), vy: -16, drag: 3, scale0: 1.4, scale1: 2.8 });
      }
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'pebble', life: 2_000, x: -10 + 20 * kit.random(), y: 22, vx: -60 + 120 * kit.random(), vy: -120 - 80 * kit.random(), gravity: 600, floor: 26, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.3, scale1: 1.2 });
    }
    // Speed lines while it rises and dives; a hang at the top, still.
    if (((q > LEAP_AT && q < APEX_AT - 0.02) || (q > DIVE_AT && q < LAND_AT)) && kit.every(40)) {
      kit.spawn({ kind: 'streak', life: 200, x: -14 + 28 * kit.random(), y: 18 + 10 * kit.random(), rot0: q < APEX_AT ? 50 : 140, scale0: 1.5, scale1: 0.6 });
    }
    if (kit.once('land', LAND_AT)) {
      kit.jolt(4);
      for (let side = -1; side <= 1; side += 2) kit.spawn({ kind: 'dust', life: 800, x: side * 20, y: 24, vx: side * 70, vy: -12, drag: 3, scale0: 1.4, scale1: 3 });
    }

    // ── a beat, then the boulder slides apart and topples ──
    if (kit.once('slide', PART_AT)) kit.shout('ズズッ…', rx - 40, ry - 100, 6, 'paper', 1.3, 900);
    if (kit.once('topple', TOPPLE_AT + 0.02)) {
      kit.jolt(5);
      kit.shout('ガラガラッ', rx - 70, ry - 80, -8, 'paper', 1.6, 1_100);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'dust', life: 1_200, x: rx - 40 + 20 * i, y: ry - 4, vx: (i - 2) * 30, vy: -14, drag: 2.5, scale0: 1.8, scale1: 3.4 });
        kit.spawn({ kind: 'pebble', life: 2_800, x: rx - 30 + 15 * i, y: ry - 20, vx: (i - 2) * 50, vy: -90 - 40 * kit.random(), gravity: 600, floor: 26 + wy, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1.5, scale1: 1.3 });
      }
    }
    // ── cool: blows on its claws, sniffs; then the sting ──
    if (kit.once('blow', 0.7)) {
      kit.shout('フッ', -30, -30, -6, 'paper', 1, 700);
      kit.spawn({ kind: 'puff', life: 600, x: 14, y: -6, vx: 30, vy: -20, scale0: 0.5, scale1: 1.1 });
    }
    if (kit.once('feh', 0.745)) kit.shout('ケッ', 34, -40, 8, 'paper', 1.2, 800);
    if (kit.once('sting', 0.81)) {
      kit.shout('ジーン…', 34, -40, 8, 'paper', 1.1, 1_000);
      kit.tear();
    }
    if (kit.once('bound', HOME_FROM)) {
      kit.jolt(1.5);
      kit.spawn({ kind: 'dust', life: 700, x: 0, y: 24, vx: 40, vy: -10, drag: 3, scale0: 1.2, scale1: 2.4 });
    }
    if (kit.once('home', HOME_TO)) kit.spawn({ kind: 'dust', life: 200, x: 0, y: 24, vx: -30, vy: -8, drag: 3, scale0: 1, scale1: 2 });

    const mouth: [number, number] | null = q < CROUCH_AT ? [0.14, 1] : q > DIVE_AT && q < LAND_AT ? [0.85, 0.2] : q > 0.69 && q < 0.79 ? [0.16, 0] : null;
    return { mouth, head: q < 0.965 ? 'p26DogEars' : null };
  },
};

// ── the leaf on its head ─────────────────────────────────────────────────────

const LEAF_MS = 7_600;
/** The four puffs: into a balloon, into a top (in mid-air), into a statue, and back. */
const POOF_BALLOON = 0.15;
const POOF_TOP = 0.39;
const POOF_STATUE = 0.625;
const POOF_BACK = 0.86;
/** High in the air, the balloon drifts and bobs. */
const BALLOON_Y = -84;
/** The top drops from where the balloon was, lands spinning and runs about the ground. */
const TOP_LAND = 0.43;
const TOP_RUN_TO = 0.6;
/** The leaf slips off the statue's head and flutters down. */
const SLIP_AT = 0.79;
const leafSec = (q: number, at: number): number => ((q - at) * LEAF_MS) / 1000;
/** Where the balloon is at `q`, from where it stands at rest. Scratch. */
const BALLOON = { x: 0, y: 0 };
function balloonAt(q: number, e: number): void {
  const rise = smoothstep(POOF_BALLOON + 0.01, POOF_BALLOON + 0.09, q);
  BALLOON.x = 9 * Math.sin((q - POOF_BALLOON) * 26) * rise;
  BALLOON.y = lerp(-8, BALLOON_Y, rise) + 4 * Math.sin(e / 260) * rise;
}
/** Where the top is at `q`: dropping from the balloon's last place, then skittering about on its point. */
const TOP_POS = { x: 0, y: 0, tilt: 0 };
function topAt(q: number): void {
  if (q < TOP_LAND) {
    balloonAt(POOF_TOP, 0);
    const k = smoothstep(POOF_TOP + 0.004, TOP_LAND, q);
    TOP_POS.x = BALLOON.x;
    TOP_POS.y = lerp(BALLOON.y + 30, 26, k * k);
    TOP_POS.tilt = 0;
    return;
  }
  const k = smoothstep(TOP_LAND, TOP_RUN_TO, q);
  balloonAt(POOF_TOP, 0);
  // A figure of eight across the ground, slowing at the end.
  TOP_POS.x = lerp(BALLOON.x, 0, k) + 64 * Math.sin(k * Math.PI * 2) * (1 - 0.3 * k);
  TOP_POS.y = 26 - 2 * Math.abs(Math.sin(k * 30)) * (1 - k);
  TOP_POS.tilt = 10 * Math.cos(k * Math.PI * 2) + 4 * Math.sin(k * 40);
}

/** A puff of smoke where it changes: billows thrown off, the sound of it. The cloud itself is `poofCloud`. */
function poof(kit: SuperKit, x: number, y: number, big: number): void {
  kit.shout('ポンッ', x - 50 * big, y - 44 * big, -8, 'fxPink', 1.3 * big, 800);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    kit.spawn({ kind: 'p26PoofBit', life: 420, x: x + 20 * big * Math.cos(a), y: y + 16 * big * Math.sin(a), vx: 150 * big * Math.cos(a), vy: 110 * big * Math.sin(a) - 20, drag: 4, scale0: 1.2 * big, scale1: 0.2 * big, spin: 120 });
  }
  kit.jolt(1.5);
}
/** The white cloud of a puff that began at `at`: it bursts out, holds a moment, and shrinks away (never fades to grey). */
function poofCloud(kit: SuperKit, at: number, x: number, y: number, big: number): void {
  const k = ((kit.q - at) * LEAF_MS) / 420;
  if (k < 0 || k >= 1) return;
  const size = big * (0.9 + 1.3 * popOut(k * 3.5)) * (1 - smoothstep(0.55, 1, k));
  if (size > 0.05) kit.front('p26Poof', x, y, 30 * k, size);
}

/**
 * The little fox's trick. A fluffy fox tail behind it, it snatches a leaf
 * out of the air, sets it on its head and makes a sign with both hands. Pop:
 * a white puff, and it is a big round pink balloon with a face, drifting high
 * in the sky, bobbing, the tail dangling under it. Pop, in mid-air: a spinning
 * top drops, lands on its point and skitters about the ground, the tail
 * sticking out of its side. Pop: a little stone statue by the road, perfectly
 * still but for the tail, which twitches; a bead of sweat; the leaf slips
 * off. Pop: itself again, sheepish, scratching its head.
 */
const leafTransformationTrick: SuperpowerDef = {
  title: 'Leaf Transformation Trick',
  ms: LEAF_MS,
  pose(p, { q, e, k }) {
    const watch = bell(q, 0, 0.02, 0.05, 0.06);
    const sly = bell(q, 0.05, 0.07, 0.1, 0.11);
    const focus = bell(q, 0.1, 0.115, POOF_BALLOON - 0.005, POOF_BALLOON);
    const sheepish = smoothstep(POOF_BACK, POOF_BACK + 0.03, q);
    // Eyes on the leaf drifting down.
    blend(p, round, watch * k);
    p.gazeX = lerp(p.gazeX, 0.5, watch * k);
    p.gazeY = lerp(p.gazeY, lerp(-0.9, -0.2, smoothstep(0, 0.05, q)), watch * k);
    // A sly grin as it sets the leaf on its head.
    blend(p, halfLid, sly * k);
    p.gazeY = lerp(p.gazeY, -0.6, sly * k);
    p.rot += 5 * sly * k;
    // Screwed up with effort, trembling: the sign.
    blend(p, squeeze, focus * k);
    p.y += 1.6 * focus * k;
    p.stretch -= 0.05 * focus * k;
    p.x += 0.5 * Math.sin(e / 20) * focus * k;
    // Itself again, caught out.
    blend(p, happy, sheepish * k);
    p.blush += 0.7 * sheepish * k;
    p.y += 2 * sheepish * k;
    p.stretch -= 0.06 * sheepish * k;
    p.rot -= 6 * sheepish * k;
    // Popped back with a little bounce.
    p.stretch += 0.12 * springAt(leafSec(q, POOF_BACK), 3, 6) * smoothstep(POOF_BACK, POOF_BACK + 0.004, q) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const hidden = smoothstep(POOF_BALLOON, POOF_BALLOON + 0.004, q) * (1 - smoothstep(POOF_BACK, POOF_BACK + 0.004, q));
    kit.fade(1 - hidden);
    const wag = Math.sin(e / 160);

    // ── the shots ──
    // Close on the leaf and the sign; wide and looking up for the balloon in the sky; wide on the ground for
    // the top; close on the statue; medium for the sheepish end.
    if (q < POOF_BALLOON) kit.camera(1.3, 6, -12);
    else if (q < POOF_TOP + 0.01) {
      // The camera keeps the balloon in the middle of the frame as it drifts.
      balloonAt(q, e);
      kit.camera(0.78, BALLOON.x, 0);
    } else if (q < POOF_STATUE) kit.camera(0.62, 6, -24);
    else if (q < POOF_BACK) kit.camera(1 + 0.08 * smoothstep(POOF_STATUE, SLIP_AT, q), 0, -14);
    else kit.camera(1.05, 0, -8);

    if (kit.once('poof0', POOF_BALLOON)) poof(kit, 0, -4, 1.3);
    if (kit.once('poof1', POOF_TOP)) {
      balloonAt(POOF_TOP, e);
      poof(kit, BALLOON.x, BALLOON.y, 1.5);
    }
    if (kit.once('poof2', POOF_STATUE)) poof(kit, 0, 0, 1.3);
    if (kit.once('poof3', POOF_BACK)) poof(kit, 0, 0, 0.7);

    if (q < POOF_BALLOON) {
      // Itself, a fox's tail wagging behind it.
      kit.back('p26FoxTail', 16, 16, -12 + 12 * wag, 1.15 * popOut(q / 0.03));
      // A leaf drifts down, is snatched out of the air, set on its head; then the sign.
      const fall = smoothstep(0, 0.05, q);
      const place = smoothstep(0.06, 0.1, q);
      const lx = q < 0.05 ? lerp(40, 26, fall) + 8 * Math.sin(e / 140) * (1 - fall) : lerp(26, 2, place);
      const ly = q < 0.05 ? lerp(-76, -14, fall) : lerp(-14, -28, place) - 10 * Math.sin(Math.PI * place);
      const lrot = q < 0.05 ? 40 * Math.sin(e / 160) : lerp(30, -8, place);
      kit.front('p26Leaf', lx, ly, lrot, 1, smoothstep(0, 0.02, q));
      if (q < 0.045) kit.hand(25, 12);
      else if (q < 0.105) kit.hand(lx + 3, ly + 5);
      else {
        // Both hands together in front of it, trembling: the sign.
        const tremble = 0.6 * Math.sin(e / 22);
        kit.hand(-4 + tremble, 15);
        kit.hand(4 + tremble, 14);
      }
      if (q > 0.105 && q < 0.13) kit.hand(-24, 12);
      if (kit.once('snatch', 0.05)) kit.shout('パシッ', 46, -30, 8, 'paper', 0.9, 600);
      if (kit.once('focus', 0.115)) kit.shout('むむむ…', -46, -40, -8, 'paper', 1, 700);
      if (q > 0.115 && kit.every(90)) kit.spawn({ kind: 'spark', life: 260, x: -30 + 60 * kit.random(), y: -30 + 40 * kit.random(), vy: -30, scale0: 0.7, scale1: 0.2 });
    } else if (q < POOF_TOP) {
      // A pink balloon with a face, rising high and bobbing about the sky, the tail dangling under it.
      balloonAt(q, e);
      const swell = popOut((q - POOF_BALLOON) / 0.03);
      const sway = 10 * Math.sin(e / 300);
      kit.back('p26FoxTail', BALLOON.x + 8, BALLOON.y + 44 * swell, 70 + 16 * wag, 1.15 * swell);
      kit.front('p26Balloon', BALLOON.x, BALLOON.y, sway * 0.4, 1.9 * swell);
      kit.front('p26Leaf', BALLOON.x + 3, BALLOON.y - 54 * swell, -10 + sway, 1.05 * swell);
      if (kit.once('float', POOF_BALLOON + 0.06)) kit.shout('ふわ~', 60, -130, 8, 'fxPink', 1.6, 1_400);
      if (kit.every(420)) kit.spawn({ kind: 'leafBit', life: 1_800, x: -150, y: -140 + 120 * kit.random(), vx: 110, vy: 10, wobble: 8, wobbleRate: 4, spin: 220, scale0: 1.2, scale1: 1.2 });
    } else if (q < POOF_STATUE) {
      // A spinning top, dropping from the sky, landing on its point and skittering about.
      topAt(q);
      const swell = popOut((q - POOF_TOP) / 0.02);
      const spin = Math.floor(e / 40) % 2 === 0;
      kit.back('p26FoxTail', TOP_POS.x + 18, TOP_POS.y - 24, -40 + 30 * Math.sin(e / 60), 0.95);
      kit.front(spin ? 'p26TopA' : 'p26TopB', TOP_POS.x, TOP_POS.y, TOP_POS.tilt, 1.6 * swell);
      if (q > TOP_LAND) kit.front('p26SpinLines', TOP_POS.x, TOP_POS.y, TOP_POS.tilt, 1.6, 0.85);
      kit.front('p26Leaf', TOP_POS.x, TOP_POS.y - 56 * swell, TOP_POS.tilt - 10 + 20 * Math.sin(e / 50), 0.9);
      if (kit.once('land', TOP_LAND)) {
        kit.jolt(3);
        kit.shout('ギュルルル', 60, -60, 8, 'paper', 1.4, 1_500);
        for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 700, x: TOP_POS.x + (i - 1.5) * 10, y: 24, vx: (i - 1.5) * 50, vy: -12, drag: 3, scale0: 1.2, scale1: 2.6 });
      }
      if (q > TOP_LAND && kit.every(110)) kit.spawn({ kind: 'dust', life: 600, x: TOP_POS.x + 8 * kit.flip(), y: 24, vx: 30 * kit.flip(), vy: -8, drag: 3, scale0: 0.8, scale1: 1.8 });
      if (q > TOP_LAND && kit.every(160)) kit.spawn({ kind: 'spark', life: 260, x: TOP_POS.x, y: 25, vx: 80 * kit.flip(), vy: -40, drag: 4, scale0: 0.8, scale1: 0.2 });
    } else if (q < POOF_BACK) {
      // A little stone statue, perfectly still but for the tail.
      const twitch = Math.max(bell(q, 0.69, 0.693, 0.7, 0.705), bell(q, 0.735, 0.738, 0.745, 0.75), bell(q, 0.765, 0.767, 0.772, 0.776));
      const swell = popOut((q - POOF_STATUE) / 0.02);
      kit.back('p26FoxTail', 14, 16, -14 - 34 * twitch, 1);
      kit.front('p26Statue', 0, 26, 0, 1.5 * swell);
      if (q < SLIP_AT) kit.front('p26Leaf', 1, 26 - 69 * swell, -10, 0.85);
      else {
        // The leaf slips off and flutters down to the ground.
        const t = leafSec(q, SLIP_AT);
        const drop = Math.min(1, t / 0.5);
        kit.front('p26Leaf', 1 + 34 * drop + 6 * Math.sin(t * 9), lerp(-43, 24, drop), -10 + 60 * Math.sin(t * 7) + 80 * drop, 0.85);
      }
      if (kit.once('twitch', 0.693)) kit.shout('ピクッ', 46, -6, 8, 'paper', 0.9, 500);
      if (kit.once('twitch2', 0.738)) kit.shout('ピクピクッ', 50, -18, 10, 'paper', 0.9, 500);
      if (kit.once('sweat', 0.76)) kit.spawn({ kind: 'drop', life: 700, x: 16, y: -48, vy: 14, gravity: 60, scale0: 1, scale1: 1 });
      if (kit.once('slip', SLIP_AT + 0.004)) kit.shout('あっ', -40, -52, -8, 'paper', 1.1, 700);
    } else {
      // Itself again, the leaf at its feet, scratching its head.
      const after = bell(q, POOF_BACK, POOF_BACK + 0.01, 0.94, 0.965);
      if (after > 0.01) {
        // The tail stays solid and tucks away behind it by shrinking, never a faded ghost.
        const tuck = 1 - smoothstep(0.935, 0.965, q);
        if (tuck > 0.02) kit.back('p26FoxTail', 16 - 6 * (1 - tuck), 16, -12 + 18 * Math.sin(e / 90), 1.15 * tuck);
        kit.front('p26Leaf', 35, 24, 80, 0.85 * (0.5 + 0.5 * after), after);
        kit.hand(-18 + 2 * Math.sin(e / 50), -22 + 1.5 * Math.sin(e / 40));
        kit.hand(24, 12);
      }
      if (kit.once('heh', POOF_BACK + 0.02)) kit.shout('えへへ…', 30, -44, 8, 'paper', 1, 1_000);
      if (kit.once('sweat', POOF_BACK + 0.03)) kit.sweat();
    }

    // The clouds of the puffs, over whatever it has just become.
    poofCloud(kit, POOF_BALLOON, 0, -4, 1.3);
    balloonAt(POOF_TOP, e);
    poofCloud(kit, POOF_TOP, BALLOON.x, BALLOON.y, 1.5);
    poofCloud(kit, POOF_STATUE, 0, 0, 1.3);
    poofCloud(kit, POOF_BACK, 0, 0, 0.66);

    return { mouth: q < 0.05 ? [0.2, 0] : q < 0.11 ? [0.12, 0.9] : q > POOF_BACK ? [0.16, 0.8] : null, head: null };
  },
};

// ── the whip of light ────────────────────────────────────────────────────────

const WHIP_MS = 7_600;
/** The two fingers come up slowly; light gathers at their tips; the flick. */
const RAISE_FROM = 0.06;
const RAISE_TO = 0.19;
const GATHER_FROM = 0.17;
const FLICK_AT = 0.29;
/** Seconds between the points the whip's head passes through. */
const WHIP_STEP = 0.09;
/** Everything holds still this long, in seconds, at the instant the whip goes through the boulder. */
const CUT_HOLD = 0.1;
/**
 * Where the whip's head goes after the flick, in the scene (from where it
 * stands at rest), as x, y pairs: a high loop, another, a dive to the grass,
 * a low sweep along it, up and round, a slash down through the boulder along
 * its cut, and home to the fingers.
 */
const WHIP_PATH = [
  36, -30, 70, -66, 116, -94, 160, -84, 176, -50, 150, -28, 116, -46, 116, -86, 146, -106, 128, -70, 80, -20, 40, 14, 82, 18, 124, 18, 166, 14, 196, -36, 176,
  -96, 126, -92, 100, 6, 204, -29, 296, -60, 262, -100, 196, -86, 130, -84, 80, -56, 40, -32, 36, -30,
];
const WHIP_POINTS = WHIP_PATH.length / 2;
/** The point at the heart of the boulder, where the cut is. */
const CUT_T = 19 * WHIP_STEP;
const WHIP_SECONDS = (WHIP_POINTS - 1) * WHIP_STEP + CUT_HOLD;
const whipQ = (t: number): number => FLICK_AT + (t * 1000) / WHIP_MS;
const CUT_AT = whipQ(CUT_T);
const WHIP_END = whipQ(WHIP_SECONDS);
/** The boulder, far off to the right, and how big it is drawn. */
const WROCK_X = 204;
const WROCK_S = 2.3;
/** The clumps of grass between, cut one after another as the head sweeps low along them (points 11 to 14). */
const TUFTS = [48, 66, 84, 102, 120, 138, 156];
const tuftCutT = (x: number): number => (11 + (3 * (x - 40)) / 126) * WHIP_STEP;
/** Its top, once cut: it slides down along the cut, tips off and falls. */
const SLIDE_AT = 0.68;
const DROP_AT = 0.735;
const WA_RAD = (P26_WHIP_ANGLE * Math.PI) / 180;
const TOP_HOME = { x: WROCK_X + P26_TOP_C.x * WROCK_S, y: 26 + P26_TOP_C.y * WROCK_S };
const TOP_SLIDE = 30;
/** Down the slope of the cut: to the left and a little down. */
const SLIDE_X = -Math.cos(WA_RAD);
const SLIDE_Y = -Math.sin(WA_RAD);
const TOP_DROP = {
  x: TOP_HOME.x + TOP_SLIDE * SLIDE_X,
  y: TOP_HOME.y + TOP_SLIDE * SLIDE_Y,
  vx: -44,
  vy: 20,
  gravity: 760,
  floor: 26 - P26_TOP_D * WROCK_S,
  bounce: 0.18,
  grip: 0.3,
};
const TOP_AT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const WHIP_BITS = 30;
/** Scratch points, rewritten every frame. */
const WP = { x: 0, y: 0 };
const WHIP_X = new Float64Array(WHIP_BITS + 1);
const WHIP_Y = new Float64Array(WHIP_BITS + 1);

/** Seconds of whip-time, with the hold at the cut taken out. */
const whipClock = (t: number): number => (t < CUT_T ? t : t < CUT_T + CUT_HOLD ? CUT_T : t - CUT_HOLD);

/** Where the whip's head is `t` seconds (of whip-time) after the flick: a smooth curve through the path. */
function whipHead(t: number): void {
  const f = Math.max(0, t / WHIP_STEP);
  const i = Math.min(WHIP_POINTS - 2, Math.floor(f));
  const u = Math.min(1, f - i);
  const at = (j: number, axis: number): number => WHIP_PATH[Math.max(0, Math.min(WHIP_POINTS - 1, j)) * 2 + axis]!;
  for (let axis = 0; axis < 2; axis++) {
    const p0 = at(i - 1, axis);
    const p1 = at(i, axis);
    const p2 = at(i + 1, axis);
    const p3 = at(i + 2, axis);
    const v = 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
    if (axis === 0) WP.x = v;
    else WP.y = v;
  }
}

/** Its one hand: where it is, and how far the two fingers are turned from straight up. Scratch. */
const WHAND = { x: 0, y: 0, rot: 0, fingers: false };
function whipHand(q: number, e: number): void {
  const raise = smoothstep(RAISE_FROM, RAISE_TO, q);
  const flick = smoothstep(FLICK_AT - 0.004, FLICK_AT + 0.008, q);
  const lower = smoothstep(WHIP_END + 0.005, WHIP_END + 0.05, q);
  const lashing = q > FLICK_AT && q < WHIP_END;
  WHAND.fingers = raise > 0.05 && lower < 0.95;
  WHAND.x = lerp(lerp(lerp(22, 17, raise), 30, flick), 22, lower);
  WHAND.y = lerp(lerp(lerp(14, -6, raise), -10, flick), 14, lower);
  // A wind-up: the fingers tip back toward it just before the flick.
  const cock = bell(q, FLICK_AT - 0.03, FLICK_AT - 0.012, FLICK_AT - 0.004, FLICK_AT);
  WHAND.rot = lerp(lerp(-30, 0, raise) - 22 * cock, 72, flick) + (lashing ? 6 * Math.sin(e / 70) : 0);
  WHAND.rot = lerp(WHAND.rot, 0, lower);
}

/**
 * The elder brother's whip. A crescent moon on its brow, a great white fur
 * over one shoulder, cold half-lidded eyes, one hand. Close: it raises two
 * fingers, slowly, and light gathers at their tips. A flick, and wide: a
 * whip of yellow-green light lashes out from the fingers across the whole
 * field in loops, dives and sweeps low through the grass, mowing it down
 * clump by clump, rises, and slashes down through a boulder far off; the
 * picture holds a beat on the cut. The whip snaps home. It lowers its hand,
 * shuts its eyes and turns away without looking back; behind it the top of
 * the boulder slides down along the cut and crashes to the ground. A blade of
 * cut grass drifts down onto its head; it does not deign to notice.
 */
const lightWhipLash: SuperpowerDef = {
  title: 'Light Whip Lash',
  ms: WHIP_MS,
  pose(p, { q, e, k }) {
    const cold = bell(q, 0, 0.04, 0.66, 0.7);
    const gather = bell(q, GATHER_FROM, FLICK_AT - 0.02, FLICK_AT, FLICK_AT + 0.01);
    const lash = bell(q, FLICK_AT, FLICK_AT + 0.01, WHIP_END - 0.01, WHIP_END);
    const away = bell(q, 0.66, 0.71, 0.95, 0.99);
    // Cold and still, lids low, eyes on the far boulder.
    blend(p, halfLid, cold * k);
    blend(p, fierce, 0.25 * cold * k);
    p.lid = lerp(p.lid, 0.55 + 0.12 * gather, cold * k);
    p.gazeX = lerp(p.gazeX, 0.6, cold * k);
    p.gazeY = lerp(p.gazeY, 0.05, cold * k);
    p.blush *= 1 - cold * k;
    // The flick: the smallest lean into it, and back.
    p.rot += 3 * bell(q, FLICK_AT - 0.002, FLICK_AT + 0.006, FLICK_AT + 0.02, FLICK_AT + 0.05) * k;
    // Following the whip's head with its eyes only.
    if (lash > 0.01) {
      whipHead(whipClock(((q - FLICK_AT) * WHIP_MS) / 1000));
      p.gazeX = lerp(p.gazeX, Math.min(1, WP.x / 120), lash * k);
      p.gazeY = lerp(p.gazeY, Math.max(-0.8, Math.min(0.6, (WP.y + 10) / 90)), lash * k);
    }
    // Turned away, eyes shut, not looking back; a slow step off to the left.
    blend(p, asleep, away * k);
    p.arc = lerp(p.arc, 0.1, away * k);
    p.gazeX = lerp(p.gazeX, -0.9, away * k);
    p.x -= 4 * smoothstep(0.66, 0.78, q) * away * k;
    p.rot -= 3 * away * k;
    p.y -= 0.8 * Math.abs(Math.sin(e / 260)) * bell(q, 0.67, 0.69, 0.76, 0.78) * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const scene = bell(q, 0, 0.03, 0.93, 0.965);
    const t = ((q - FLICK_AT) * WHIP_MS) / 1000;

    // ── the shots ──
    // Close on the face and the fingers as they rise and the light gathers; cut wide on the flick so the
    // whole field shows, the boulder far off; the aftermath a touch closer; a medium on it for the blade of grass.
    // The close-up to wide is a hard cut on the flick's flash; after it the camera holds steady through the
    // whip, then eases over to keep it in frame as it turns away, and pushes in slowly for the blade of grass.
    const settle = smoothstep(WHIP_END, WHIP_END + 0.05, q);
    const closeIn = smoothstep(0.8, 0.865, q);
    if (q < FLICK_AT) kit.camera(1.3 + 0.12 * smoothstep(GATHER_FROM, FLICK_AT, q), 10, 0);
    else kit.camera(lerp(lerp(0.42, 0.5, settle), 0.95, closeIn), lerp(lerp(80, 56, settle), -4, closeIn), 0);
    if (kit.once('cutWide', FLICK_AT)) kit.cut();

    // ── the fur trailing from its shoulder, lifting in the wind ──
    // Gone by the end: it shrinks back to the shoulder rather than fading to grey.
    const peltOn = 1 - smoothstep(0.94, 0.97, q);
    if (peltOn > 0.02) kit.back(Math.floor(e / 280) % 2 === 0 ? 'p26PeltA' : 'p26PeltB', -18, -12, 4 * bell(q, FLICK_AT, FLICK_AT + 0.01, FLICK_AT + 0.05, FLICK_AT + 0.1), peltOn);
    if (kit.every(700) && q < 0.62) kit.spawn({ kind: 'leafBit', life: 2_400, x: -150 + wx, y: -60 + 50 * kit.random() + wy, vx: 90, vy: 10, wobble: 10, wobbleRate: 4, spin: 220, scale0: 1, scale1: 1 });

    // ── the field: grass between, the boulder far off ──
    if (scene > 0.01) {
      kit.front('p26Tuft', -46 + wx, 26 + wy, 0, 1.3, scene);
      kit.front('p26Tuft', 236 + wx, 26 + wy, 0, 1.4, scene, -1);
      for (let i = 0; i < TUFTS.length; i++) {
        const x = TUFTS[i]!;
        const cut = t > tuftCutT(x);
        kit.front(cut ? 'p26TuftCut' : 'p26Tuft', x + wx, 26 + wy, 0, 1.5, scene, i % 2 === 0 ? 1 : -1);
        if (cut && kit.once(`tuft${i}`, whipQ(tuftCutT(x)))) {
          for (let j = 0; j < 3; j++) {
            kit.spawn({ kind: 'p26GrassBit', life: 3_000, x: x + wx - 6 + 6 * j, y: 14 + wy, vx: 30 + 50 * kit.random(), vy: -90 - 70 * kit.random(), gravity: 420, floor: 24 + wy, bounce: 0.2, spin: 600 * kit.flip(), scale0: 1.2, scale1: 1.1 });
          }
          kit.spawn({ kind: 'spark', life: 260, x: x + wx, y: 16 + wy, vx: 60, vy: -20, drag: 4, scale0: 1.1, scale1: 0.2 });
        }
      }
      // The boulder: whole, then cut, its top sliding off and falling.
      const rx = WROCK_X + wx;
      const ry = 26 + wy;
      if (q < CUT_AT) kit.front('p26Rock', rx, ry, 0, WROCK_S, scene);
      else {
        kit.front('p26RockBase', rx, ry, 0, WROCK_S, scene);
        if (q < DROP_AT) {
          const s = TOP_SLIDE * smoothstep(SLIDE_AT, DROP_AT, q) * smoothstep(SLIDE_AT, DROP_AT, q);
          kit.front('p26RockTopC', TOP_HOME.x + s * SLIDE_X + wx, TOP_HOME.y + s * SLIDE_Y + wy, 0, WROCK_S, scene);
        } else {
          // Off the edge it drops, settling flat on its cut face as it lands.
          const dropT = ((q - DROP_AT) * WHIP_MS) / 1000;
          tossAt(dropT, TOP_DROP, TOP_AT);
          kit.front('p26RockTopC', TOP_AT.x + wx, TOP_AT.y + wy, -P26_WHIP_ANGLE * Math.min(1, dropT / 0.3), WROCK_S, scene);
          if (TOP_AT.bounces > 0 && kit.once('thud', DROP_AT + 0.01)) {
            kit.jolt(6);
            kit.shout('ズズン', rx + 10, ry - 96, 8, 'paper', 1.6, 1_000);
            for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 1_200, x: TOP_AT.x + wx - 20 + 14 * i, y: 22 + wy, vx: (i - 1.5) * 50, vy: -16, drag: 2.5, scale0: 1.8, scale1: 3.6 });
            for (let i = 0; i < 4; i++) kit.spawn({ kind: 'pebble', life: 1_200, x: TOP_AT.x + wx - 10 + 7 * i, y: 16 + wy, vx: (i - 1.5) * 70, vy: -120 - 60 * kit.random(), gravity: 600, floor: 26 + wy, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.6, scale1: 1.5 });
          }
        }
        // The seam of light along the cut, burning for a moment and fading.
        const seam = bell(q, CUT_AT, CUT_AT + 0.004, CUT_AT + 0.06, CUT_AT + 0.16);
        if (seam > 0.01) kit.front('p26CutGlow', rx, ry - 24 * WROCK_S, P26_WHIP_ANGLE, 1, seam, 1.45);
      }
    }

    // ── its hand: hanging, two fingers raised slowly, light gathering, the flick, lowered ──
    whipHand(q, e);
    if (WHAND.fingers) kit.front('p26TwoFingers', WHAND.x, WHAND.y, WHAND.rot, 1.35);
    else kit.hand(WHAND.x, WHAND.y);
    const fr = (WHAND.rot * Math.PI) / 180;
    const tipX = WHAND.x + 18 * Math.sin(fr);
    const tipY = WHAND.y - 18 * Math.cos(fr);
    const gather = bell(q, GATHER_FROM, FLICK_AT - 0.01, FLICK_AT, FLICK_AT + 0.008);
    if (gather > 0.01) {
      const pulse = 1 + 0.08 * Math.sin(e / 40);
      kit.front('p26WhipGather', tipX, tipY, (e / 8) % 360, (0.4 + 0.7 * gather) * pulse, gather);
      kit.tint('fxGreen', 0.12 * gather);
      if (kit.every(70)) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: 'spark', life: 280, x: tipX + 26 * Math.cos(a), y: tipY + 26 * Math.sin(a), vx: -90 * Math.cos(a), vy: -90 * Math.sin(a), scale0: 0.8, scale1: 0.2 });
      }
    }

    // ── the whip: its head runs the path; the rest follows a moment behind, pinned to the fingertips ──
    const whip = bell(q, FLICK_AT, FLICK_AT + 0.002, WHIP_END - 0.012, WHIP_END);
    if (whip > 0.01) {
      const clock = whipClock(t);
      const lag = 0.42 * Math.min(1, t / 0.25);
      whipHead(clock - lag);
      const endX = WP.x;
      const endY = WP.y;
      for (let i = 0; i <= WHIP_BITS; i++) {
        const s = i / WHIP_BITS;
        whipHead(clock - s * lag);
        WHIP_X[i] = WP.x + wx + (tipX - endX - wx) * s;
        WHIP_Y[i] = WP.y + wy + (tipY - endY - wy) * s;
      }
      const flicker = Math.floor(e / 50) % 2 === 0;
      for (let i = 0; i < WHIP_BITS; i++) {
        const x0 = WHIP_X[i]!;
        const y0 = WHIP_Y[i]!;
        const dx = WHIP_X[i + 1]! - x0;
        const dy = WHIP_Y[i + 1]! - y0;
        const len = Math.hypot(dx, dy);
        // Fine at the head, thicker toward the hand.
        const thick = 1.25 + 0.8 * (i / WHIP_BITS);
        kit.front((i % 2 === 0) === flicker ? 'p26WhipSeg' : 'p26WhipSegB', x0 + dx / 2, y0 + dy / 2, Math.atan2(dy, dx) * DEG, thick, whip, Math.max(0.2, (len + 3) / (12 * thick)));
      }
      kit.front('p26WhipTip', WHIP_X[0]!, WHIP_Y[0]!, (e / 4) % 360, 1.4 + 0.2 * Math.sin(e / 30), whip);
      // A green light thrown on its side facing the whip.
      kit.tint('fxGreen', 0.1 * whip);
    }
    // The flick's flash: an impact frame at the fingertips, which the cut to the wide shot hides behind.
    kit.flash(bell(q, FLICK_AT, FLICK_AT + 0.001, FLICK_AT + 0.004, FLICK_AT + 0.007));
    if (q >= FLICK_AT && q < FLICK_AT + 0.005) kit.front('veilWhite', tipX, tipY, 0, 0.45, 0.85);
    if (kit.once('flick', FLICK_AT)) kit.shout('シュッ', -10, -56, -8, 'fxGreen', 1.6, 800);
    if (kit.once('grass', whipQ(tuftCutT(90)))) kit.shout('ザザザッ', 70, -40, 0, 'fxGreen', 1.5, 800);
    // The cut: the picture holds, a white frame, then the jolt.
    if (q > CUT_AT && q < CUT_AT + 0.006) kit.front('veilWhite', WROCK_X + wx, -20 + wy, 0, 1.1, 0.85);
    if (kit.once('cut', CUT_AT + 0.004)) {
      kit.shout('ズバッ', WROCK_X + wx - 40, -110 + wy, 8, 'fxGreen', 2.1, 1_000);
      for (let i = 0; i < 7; i++) kit.spawn({ kind: 'spark', life: 500, x: WROCK_X + wx - 40 + 13 * i, y: 26 + wy - 24 * WROCK_S - 14 + 4.2 * i, vx: 70 + 40 * kit.random(), vy: -60 + 50 * kit.random(), drag: 4, scale0: 1.3, scale1: 0.2, spin: 200 });
    }
    if (kit.once('cutGo', whipQ(CUT_T + CUT_HOLD))) kit.jolt(4);
    if (kit.once('slide', SLIDE_AT + 0.01)) kit.shout('ズズ…', WROCK_X + wx - 30, -90 + wy, 6, 'paper', 1.3, 900);

    // A cut blade of grass drifts down and settles on its head; it does not notice.
    const blade = bell(q, 0.84, 0.9, 0.94, 0.965);
    if (blade > 0.01) {
      const land = smoothstep(0.84, 0.9, q);
      kit.front('p26GrassBit', lerp(36, 4, land) + 6 * Math.sin(e / 140) * (1 - land), lerp(-80, -30, land), lerp(-40, 76, land) + 40 * Math.sin(e / 170) * (1 - land), 1.1, blade);
    }
    if (kit.once('blade', 0.905)) kit.shout('…', 30, -40, 8, 'paper', 1.2, 900);

    return { mouth: [0.05, 0], head: q < 0.97 ? 'p26Lord' : null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { knowledgeGateOpening, hexagonShieldWall, wrenchBonkScolding, clawedCrescentLeap, leafTransformationTrick, lightWhipLash };
