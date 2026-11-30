/**
 * Superpowers: four breathing sword forms. A dragon of fire and
 * lightning that runs through a straw dummy in one stroke; a pool of water so
 * still that every thread thrown into it falls apart; a mist that swallows
 * the swordsman and lets it out behind a great pot; and a whirlwind of cuts
 * that ends in four claw marks across a boulder.
 *
 * Each entry is a `SuperpowerDef` (see ../superpower-kit.ts); golden-transformation.ts is
 * the worked example. Names are generic: no show, character or technique
 * names anywhere in this file. Beats are written in milliseconds and turned
 * into a fraction of the move.
 *
 * The drawings are in ../sprites/superpowers/breathing-sword-forms.ts.
 */
import { blend, fierce, halfLid, happy, round, sad, wide } from '../expressions';
import type { Expression } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt } from '../physics';
import type { Flight } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

// ── shared helpers ──────────────────────────────────────────────────────────

const DEG = 180 / Math.PI;

/** A point on the body, turned with it. Hands back the same object each call: read it before the next. */
const ON = { x: 0, y: 0 };
function onBody(rot: number, x: number, y: number): typeof ON {
  const a = rot / DEG;
  ON.x = x * Math.cos(a) - y * Math.sin(a);
  ON.y = x * Math.sin(a) + y * Math.cos(a);
  return ON;
}

/** Names for one-shot effects fired in a row, made once. */
const names = (prefix: string, count: number): readonly string[] => Array.from({ length: count }, (_, i) => `${prefix}${i}`);

/** Eyes shut, level and set: not asleep, gathering itself. */
const shut: Expression = (p) => {
  p.open = 0;
  p.dash = 1.05;
  p.w = 0.56;
  p.arc = 0.12;
  p.pinch = 0;
  p.lean = 0;
  p.slant = -10;
  p.lid = 0;
  p.asym = 0;
};

/** A point on a smooth curve through `pts` (x, y pairs), `h` running 0..1 from the second point to the second-last. */
const CURVE = { x: 0, y: 0, a: 0 };
function curveAt(pts: readonly number[], h: number): typeof CURVE {
  const spans = pts.length / 2 - 3;
  const u = clamp(h, 0, 1) * spans;
  const i = Math.min(spans - 1, Math.floor(u));
  const t = u - i;
  const at = (j: number, o: number): number => pts[(i + j) * 2 + o] ?? 0;
  const t2 = t * t;
  const t3 = t2 * t;
  for (let o = 0; o < 2; o++) {
    const p0 = at(0, o);
    const p1 = at(1, o);
    const p2 = at(2, o);
    const p3 = at(3, o);
    const v = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
    const dv = 0.5 * ((-p0 + p2) + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * t + 3 * (-p0 + 3 * p1 - 3 * p2 + p3) * t2);
    if (o === 0) {
      CURVE.x = v;
      CURVE.a = dv;
    } else {
      CURVE.y = v;
      CURVE.a = Math.atan2(dv, CURVE.a) * DEG;
    }
  }
  return CURVE;
}

// ── the thunder dragon ──────────────────────────────────────────────────────

const TD_MS = 8_000;
const tq = (ms: number): number => ms / TD_MS;
/** The straw dummy on its rise, and where the swordsman stands after the strike. */
const TD_DUMMY = 150;
const TD_FOOT = 26 - 15.5;
/** The dummy is drawn a little larger than life, to read across the wide shot. */
const TD_DS = 1.25;
const TD_ARRIVE_X = 224;
const TD_CROUCH0 = 250;
const TD_CROUCH1 = 950;
const TD_WIDE = 1_800;
const TD_EYES = 3_050;
const TD_OPEN = 3_200;
const TD_GO = 3_420;
const TD_HIT = 3_720;
const TD_STOP = 80;
const TD_ARRIVE = TD_GO + 420;
const TD_GONE = 4_950;
const TD_SLIDE = 4_480;
const TD_SHEATHE0 = 5_350;
/** The wide shot holds until the top of the dummy has landed. */
const TD_WIDE_END = 5_250;
const TD_CLICK = 5_950;
const TD_CLOSE = 6_100;
const TD_SNIFF = 6_950;
const TD_END = 7_550;
/** The dragon's road through the world: up out of where it crouched, down through the dummy, curling away into the sky. */
const TD_PATH: readonly number[] = [-40, 90, 0, 8, 34, -130, 98, -176, TD_DUMMY, -46, 214, -74, 258, -170, 266, -290, 268, -370];
/** Where along its road the head is when it meets the dummy. */
const TD_AT_HIT = 3 / 6;
const TD_LINKS = 16;
const TD_GAP = 0.036;
const TD_EMBERS = names('tdEmber', 18);
/** When link `i` (the head is 0) bursts into sparks: the tail first, the head last. */
const tdBurst = (i: number): number => 4_330 + (16 - i) * 26;

/**
 * How far the world has been redrawn to the left, so that the body, which never
 * moves, stands at the far side. It jumps in the white frame of the strike, on
 * the same frame as the camera's hard cut to the wide shot.
 */
function tdShift(ms: number): number {
  return ms < TD_GO ? 0 : TD_ARRIVE_X;
}
/** The camera's own glide (a critically damped spring), for a world redrawn while the camera pans. */
const CAM_W = Math.sqrt(160);

/** How far along its road the head of the dragon is, 0..1. It hangs still for a heartbeat as it bites through. */
function dragonHead(ms: number): number {
  if (ms < TD_GO) return 0;
  if (ms < TD_HIT) {
    const t = (ms - TD_GO) / (TD_HIT - TD_GO);
    return TD_AT_HIT * (t * (0.6 + 0.4 * t));
  }
  if (ms < TD_HIT + TD_STOP) return TD_AT_HIT;
  if (ms < 4_350) return lerp(TD_AT_HIT, 0.84, smoothstep(TD_HIT + TD_STOP, 4_350, ms) * 0.35 + 0.65 * Math.sin((Math.PI / 2) * clamp((ms - TD_HIT - TD_STOP) / (4_350 - TD_HIT - TD_STOP), 0, 1)));
  return lerp(0.84, 1, smoothstep(4_350, TD_GONE, ms));
}

/** The top of the dummy after the cut: it slides down along the cut, tips off the rise and lands. */
const TD_TOP: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
/** Where the top's middle sits on the sprite, from the foot. */
const TD_TOP_MID = -64;
function dummyTop(ms: number): Flight {
  const t = (ms - TD_SLIDE) / 1000;
  if (t <= 0) {
    TD_TOP.x = 0;
    TD_TOP.y = TD_TOP_MID;
    TD_TOP.rot = 0;
    TD_TOP.resting = false;
    TD_TOP.bounces = 0;
    return TD_TOP;
  }
  // First it slips along the slant of the cut, slowly, then faster.
  if (t < 0.24) {
    const s = 34 * t * t * 4;
    TD_TOP.x = s * 0.92;
    TD_TOP.y = TD_TOP_MID + s * 0.39;
    TD_TOP.rot = 14 * (t / 0.24);
    TD_TOP.resting = false;
    TD_TOP.bounces = 0;
    return TD_TOP;
  }
  // Then it falls free off the side of the rise, turning over, and lands on the slope.
  tossAt(t - 0.24, { x: 7.2, y: TD_TOP_MID + 3, vx: 8, vy: 20, gravity: 720, floor: TD_TOP_MID + 55, bounce: 0.3, grip: 0.5, spin: 260 }, TD_TOP);
  TD_TOP.rot = Math.min(100, 14 + TD_TOP.rot);
  return TD_TOP;
}

/**
 * The flaming thunder dragon. Wide awake and grave, it sinks into a low crouch,
 * a hand on the hilt of the sheathed sword at its hip, eyes shut. A low rumble;
 * yellow lightning crackles round its feet, harder and harder, while a straw
 * dummy waits on a rise far off under a darkening sky. Its eyes open, lit gold.
 * One white flash, and it is gone: a great dragon of fire and jagged lightning
 * pours out of the spot where it crouched, jaws open, coils up and dives through
 * the dummy, and the swordsman is standing beyond it, blade out and high. The
 * dragon curls away into the sky and breaks into sparks. A hairline of light on
 * the dummy; the top slides off along it and lands. The blade goes home, click.
 * Then a single tear for the one it had to stop, and a sniff.
 */
const flamingThunderDragon: SuperpowerDef = {
  title: 'Flaming Thunder Dragon',
  costume: { body: 'checkHaori' },
  ms: TD_MS,
  pose(p, { q, e, k }) {
    const ms = q * TD_MS;
    const crouch = smoothstep(TD_CROUCH0, TD_CROUCH1, ms) * (ms < TD_GO ? 1 : 0);
    const charge = smoothstep(TD_CROUCH1, TD_GO - 100, ms) * (ms < TD_GO ? 1 : 0);
    const open = ms >= TD_OPEN && ms < TD_GO ? 1 : 0;
    const arrived = ms >= TD_ARRIVE ? 1 : 0;
    const follow = arrived * (1 - smoothstep(4_350, 5_000, ms));
    const fierceOn = Math.max(open, follow * (1 - smoothstep(4_300, 4_700, ms)));
    const calm = smoothstep(4_500, 4_900, ms) * (1 - smoothstep(TD_CLOSE, TD_CLOSE + 200, ms));
    const grief = smoothstep(TD_CLOSE, TD_CLOSE + 350, ms) * (1 - smoothstep(TD_END, TD_MS - 150, ms));
    // Eyes shut and set in the crouch; open and fierce at the instant of the strike and through the follow-through.
    blend(p, shut, Math.max(crouch * (1 - open), calm) * k);
    blend(p, fierce, fierceOn * k);
    blend(p, wide, 0.35 * open * k);
    p.gazeX = lerp(p.gazeX, 0.9, open * k);
    p.gazeY = lerp(p.gazeY, 0.05, open * k);
    // The crouch: low and leaning toward the target, trembling as the charge builds.
    p.y += 6.5 * crouch * k;
    p.stretch -= 0.13 * crouch * k;
    p.pear += 0.12 * crouch * k;
    p.rot += 15 * crouch * k;
    p.x += (0.2 + 0.9 * charge) * Math.sin(e / 13) * charge * k;
    // Arrived: low in the follow-through, skidding to a stop, then rising slowly.
    if (arrived) {
      const t = (ms - TD_ARRIVE) / 1000;
      p.x += 10 * Math.sin(Math.min(Math.PI, t * 8)) * Math.exp(-3.5 * t) * k;
      p.y += 5 * follow * k;
      p.stretch -= 0.08 * follow * k;
      p.rot += 12 * follow * k;
    }
    // The grief: eyes shut tight in sorrow, then opened half, looking back the way it came; a sniff.
    blend(p, shut, grief * k);
    p.slant = lerp(p.slant, 14, grief * k);
    const look = smoothstep(7_150, 7_300, ms) * grief;
    blend(p, sad, look * k);
    blend(p, halfLid, 0.6 * look * k);
    p.gazeX = lerp(p.gazeX, -0.9, look * k);
    p.rot -= 5 * look * k;
    const sniff = bell(ms, TD_SNIFF, TD_SNIFF + 50, TD_SNIFF + 90, TD_SNIFF + 260);
    p.y -= 2.2 * sniff * k;
    p.stretch += 0.05 * sniff * k;
    p.blush *= 1 - (charge + follow) * 0.8 * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * TD_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const rot = kit.body.rot;
    const arrived = ms >= TD_ARRIVE;
    const gone = ms >= TD_GO && !arrived;
    const shift = tdShift(ms);
    /** Where a spot in the world, measured from where it crouched, is drawn now. */
    const wx = (x: number): number => x - shift - bx;
    const wy = (y: number): number => y - by;
    const crouch = smoothstep(TD_CROUCH0, TD_CROUCH1, ms) * (ms < TD_GO ? 1 : 0);
    const charge = smoothstep(TD_CROUCH1, TD_GO - 100, ms) * (ms < TD_GO ? 1 : 0);
    // The far rise and dummy go as the camera pushes in on the sheathing, so nothing hangs beside its head.
    const world = smoothstep(500, 1_000, ms) * (1 - smoothstep(TD_WIDE_END + 50, TD_WIDE_END + 450, ms));

    // The shots, four of them: wide on the stand-off, the dummy far off on its rise; a slow push in
    // through the charge until there is nothing but the eyes; pulled right back for the dragon;
    // close for the sheathing and the tear.
    // The push in is slow and stops at 1.45; the strike's white frame hides a hard cut to the wide
    // shot; the pull in for the sheathing is a slow push of more than a second.
    if (ms < TD_WIDE) {
      const out = smoothstep(0, 1_100, ms);
      kit.camera(Math.exp(lerp(0, Math.log(0.44), out)), 84 * out);
    } else if (ms < TD_GO) {
      const push = smoothstep(TD_WIDE, TD_OPEN, ms);
      kit.camera(Math.exp(lerp(Math.log(0.44), Math.log(1.45), push)), lerp(84, 2, push));
    } else {
      const inward = smoothstep(TD_WIDE_END - 450, TD_WIDE_END + 950, ms);
      const near = lerp(1.2, 1.4, smoothstep(TD_WIDE_END + 950, TD_END, ms));
      const nearX = lerp(18, -2, smoothstep(TD_CLOSE - 300, TD_CLOSE + 300, ms));
      kit.camera(Math.exp(lerp(Math.log(0.33), Math.log(near), inward)), lerp(124 - TD_ARRIVE_X, nearX, inward), 0, lerp(-4, 0, smoothstep(TD_GO, TD_WIDE_END, ms)));
    }
    if (kit.once('td-cut-wide', tq(TD_GO))) kit.cut();
    kit.shake(1.6 * charge * charge * (ms < TD_EYES ? 1 : 0.4));
    if (kit.once('td-strike', tq(TD_GO))) kit.jolt(7);
    if (kit.once('td-hit', tq(TD_HIT))) kit.jolt(5);

    // The sky darkens round the stand-off and the strike.
    const dusk = bell(ms, 1_500, 2_200, 4_600, 5_600);
    if (dusk > 0.01) kit.back('veilDark', wx(130), wy(-30), 0, 2.4, 0.55 * dusk);

    // The rise and the dummy, far off to the right.
    if (world > 0.01) {
      kit.back('p30Rise', wx(TD_DUMMY), wy(26), 0, 1, world);
      if (ms < TD_SLIDE) {
        kit.back('p30DummyBase', wx(TD_DUMMY), wy(TD_FOOT), 0, TD_DS, world);
        kit.back('p30DummyTop', wx(TD_DUMMY), wy(TD_FOOT), 0, TD_DS, world);
      } else {
        const top = dummyTop(ms);
        const off = onBody(top.rot, 0, -TD_TOP_MID * TD_DS);
        kit.back('p30DummyBase', wx(TD_DUMMY), wy(TD_FOOT), 0, TD_DS, world);
        kit.back('p30DummyTop', wx(TD_DUMMY + top.x * TD_DS + off.x), wy(TD_FOOT + top.y * TD_DS + off.y), top.rot, TD_DS, world);
        if (top.bounces > 0 && kit.once('td-land', tq(TD_SLIDE))) {
          kit.jolt(2.5);
          kit.letter('ドサッ', wx(TD_DUMMY + 60), wy(-34), 8);
          for (let i = 0; i < 5; i++) {
            kit.spawn({ kind: 'dust', life: 900, x: wx(TD_DUMMY + 30 + 8 * i), y: wy(18), vx: -16 + 10 * i, vy: -14 - 6 * kit.random(), drag: 2.4, scale0: 1.2, scale1: 2.6 });
          }
        }
      }
      // A hairline of light where it was cut, a beat before it opens.
      const glint = bell(ms, TD_HIT + TD_STOP, TD_HIT + 140, 4_250, TD_SLIDE + 60);
      if (glint > 0.01) kit.back('p30CutGlint', wx(TD_DUMMY), wy(TD_FOOT), 0, TD_DS, glint);
    }
    if (kit.once('td-cut', tq(4_300))) kit.letter('スッ', wx(TD_DUMMY - 30), wy(-88), -6);

    // Scorched where it pushed off, smoking a little, from the strike to the end of the wide shot.
    const scorch = (ms >= TD_GO ? 1 : 0) * (1 - smoothstep(TD_WIDE_END - 250, TD_WIDE_END, ms));
    if (scorch > 0.01) kit.back('p30Scorch', wx(0), wy(26), 0, 1.3, scorch);

    // The sword at its hip, worked out from the body: the scabbard's mouth, and its angle.
    const hip = onBody(rot, 9, 18.5);
    const hx = hip.x;
    const hy = hip.y;
    const axis = -12 + 0.55 * rot;
    const ax = Math.cos(axis / DEG);
    const ay = Math.sin(axis / DEG);
    const swordOn = smoothstep(100, 450, ms) * (1 - smoothstep(TD_END, TD_MS - 100, ms));

    if (!gone && swordOn > 0.01) {
      if (ms < TD_GO) {
        // Sheathed: one hand holding the scabbard by its mouth, the other on the hilt, trembling.
        kit.front('p30ThunderSheathed', hx, hy, axis, 1, swordOn);
        kit.hand(hx - 13 * ax, hy - 13 * ay + 1);
        const twitch = (0.4 + 1.2 * smoothstep(TD_EYES, TD_GO, ms)) * Math.sin(e / 24) * charge;
        const ready = crouch;
        kit.hand(lerp(hx + 16, hx + 10 * ax, ready) + twitch, lerp(hy - 8, hy + 10 * ay - 1.5, ready) - Math.abs(twitch));
      } else {
        // Drawn: the blade high and out in the follow-through, lowered, flicked clean, and slid home.
        kit.front('p30ThunderSaya', hx, hy, axis, 1, swordOn);
        kit.hand(hx - 13 * ax, hy - 13 * ay + 1);
        const lower = smoothstep(4_300, 4_900, ms);
        const flick = bell(ms, 5_050, 5_110, 5_150, 5_230);
        const toMouth = smoothstep(TD_SHEATHE0 - 100, TD_SHEATHE0 + 150, ms);
        const home = smoothstep(TD_SHEATHE0 + 150, TD_CLICK, ms);
        // Held out: grip up and right of the body, the blade pointing up and out.
        let gx = lerp(30, 30, lower) - 4 * flick;
        let gy = lerp(-10, 6, lower) + 3 * flick;
        let ang = lerp(-38, 8, lower) + 26 * flick;
        // Turned over, tip to the scabbard's mouth, and slid home along it.
        const reach = lerp(62, 9, home * home);
        gx = lerp(gx, hx + reach * ax, toMouth);
        gy = lerp(gy, hy + reach * ay, toMouth);
        ang = lerp(ang, axis + 180, toMouth);
        if (ms < TD_CLICK) {
          kit.front('p30ThunderBlade', gx, gy, ang, 1, swordOn);
          // The saya again on top, so the blade goes into it.
          kit.front('p30ThunderSaya', hx, hy, axis, 1, swordOn);
          kit.hand(gx, gy);
        } else {
          kit.front('p30ThunderSheathed', hx, hy, axis, 1, swordOn);
          kit.hand(hx + 10 * ax, hy + 10 * ay - 1.5);
        }
        // The arc of the draw, hanging in the air behind the blade for a moment.
        const arc = bell(ms, TD_ARRIVE, TD_ARRIVE + 30, TD_ARRIVE + 250, TD_ARRIVE + 650);
        if (arc > 0.01) kit.front('p30DrawArc', 2, -2, 0, 1.2, arc);
        if (kit.once('td-flick', tq(5_080))) kit.spawn({ kind: 'glint', life: 380, x: gx + 40, y: gy - 4, scale0: 1.6, scale1: 0.4, spin: 180 });
      }
    }
    if (kit.once('td-click', tq(TD_CLICK))) {
      kit.shout('カチン', hx + 18, hy - 30, 8, 'fxGold', 1.15, 900);
      kit.spawn({ kind: 'glint', life: 360, x: hx + 2, y: hy - 2, scale0: 1.5, scale1: 0.3, spin: 200 });
    }

    // The charge: lightning crawling round its feet, sparks leaping, grit lifting off the ground.
    if (charge > 0.01) {
      const flick = Math.floor(e / 55) % 2 === 0;
      // In the insert on the eyes it stays low and behind, so the face is clear.
      const insert = ms >= 2_500;
      if (insert) kit.back(flick ? 'p30CrackleA' : 'p30CrackleB', 0, wy(26), 0, 0.8, 1, flick ? 1 : -1);
      else kit.front(flick ? 'p30CrackleA' : 'p30CrackleB', 0, wy(26), 0, 0.9 + 0.4 * charge, Math.min(1, 1.4 * charge), flick ? 1 : -1);
      kit.tint('fxGold', insert ? 0.06 : 0.1 + 0.1 * charge);
      if (kit.every(lerp(260, 90, charge), 'td-fork')) {
        const side = kit.flip();
        kit.spawn({ kind: 'p30Fork', life: 140, x: side * (16 + 22 * kit.random()), y: wy(26) - 6 - 26 * kit.random(), scale0: 0.9 + 0.6 * charge, scale1: 1.2, rot0: 360 * kit.random() });
      }
      if (charge > 0.3 && ms < TD_ARRIVE - 120 && kit.every(170, 'td-grit')) {
        kit.spawn({ kind: 'pebble', life: Math.min(900, TD_ARRIVE - ms - 20), x: -30 + 60 * kit.random(), y: wy(25), vy: -16 - 18 * kit.random(), scale0: 0.6 + 0.5 * kit.random(), scale1: 0.5, spin: 150 * kit.flip() });
      }
    }
    if (kit.once('td-rumble', tq(900))) kit.shout('ゴロゴロ…', -20, -70, -6, 'fxGold', 2, 1_400);
    if (kit.once('td-crack', tq(2_400))) kit.shout('バチバチッ', 30, -64, 8, 'fxGold', 1.5, 900);
    // The eyes: lit gold the instant before it goes.
    if (ms >= TD_OPEN && ms < TD_GO) {
      kit.eyes('fxOrange');
      if (kit.once('td-glint', tq(TD_OPEN))) {
        kit.spawn({ kind: 'glint', life: 220, x: -16, y: -13, scale0: 0.8, scale1: 0.2, spin: 200 });
        kit.spawn({ kind: 'glint', life: 220, x: 16, y: -13, scale0: 0.8, scale1: 0.2, spin: -200 });
      }
    }

    // Gone: the body vanishes in a white frame.
    kit.fade(gone ? 0 : 1);
    if (ms >= TD_GO && ms < TD_GO + 50) kit.front('veilWhite', 0, -30, 0, 3, 1);
    else if (ms >= TD_HIT && ms < TD_HIT + 45) kit.front('veilWhite', wx(TD_DUMMY), wy(-40), 0, 2.2, 0.9);
    // The push-off: a starburst of lightning where it crouched, drawn in the world for an instant.
    const burst = bell(ms, TD_GO, TD_GO + 20, TD_GO + 120, TD_GO + 260);
    if (burst > 0.01) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 5) * Math.PI;
        const r = 10 + 40 * smoothstep(TD_GO, TD_GO + 260, ms);
        kit.front('p30Fork', wx(r * Math.cos(a)), wy(20 - r * Math.sin(a)), (a * DEG) | 0, 1.6, burst);
      }
      kit.front('p30CrackleA', wx(0), wy(26), 0, 1.6, burst);
    }
    if (kit.once('td-go', tq(TD_GO + 300))) kit.shout('ドンッ', wx(30), wy(-60), -8, 'fxOrange', 2.4, 700);

    // The rubble it kicked up, still in the air when the picture comes back to it: it falls and lies there.
    if (kit.once('td-rubble', tq(TD_ARRIVE))) {
      for (let i = 0; i < 9; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'pebble', life: 2_600, x: wx(side * (8 + 26 * kit.random()) + 12), y: wy(-20 - 50 * kit.random()), vx: side * (10 + 30 * kit.random()), vy: -40 + 90 * kit.random(), gravity: 560, floor: wy(26), bounce: 0.4, scale0: 1 + 0.8 * kit.random(), scale1: 0.9, spin: side * 300 });
      }
    }

    // The dragon: a chain of lightning links behind an open-jawed head, running its road.
    const head = dragonHead(ms);
    const dragon = ms >= TD_GO && ms < tdBurst(0) + 160 ? 1 : 0;
    if (dragon > 0.01) {
      kit.back('p30GroundGold', wx(150), wy(26), 0, 1, 0.8 * (1 - smoothstep(4_400, tdBurst(0) + 150, ms)), 1.9);
      kit.tint('fxGold', 0.1 * dragon * (arrived ? 0.5 : 1));
      const flip = Math.floor(e / 50) % 2;
      // Tail first, so the head lies on top.
      for (let i = TD_LINKS; i >= 1; i--) {
        const h = head - i * TD_GAP;
        if (h < 0) continue;
        // It bursts into sparks from the tail up: each link swells a little and shrinks away to nothing.
        const burst = tdBurst(i);
        const gone = smoothstep(burst, burst + 140, ms);
        if (gone >= 0.95) continue;
        const op = Math.min(1, h / 0.03);
        const c = curveAt(TD_PATH, h);
        if (kit.once(TD_EMBERS[i] ?? '', tq(burst))) {
          for (let n = 0; n < 3; n++) kit.spawn({ kind: 'p30Ember', life: 900 + 300 * kit.random(), x: wx(c.x) - 14 + 28 * kit.random(), y: wy(c.y) - 12 + 24 * kit.random(), vx: -50 + 100 * kit.random(), vy: -30 - 70 * kit.random(), drag: 2, scale0: 1.5, scale1: 0.3 });
        }
        const size = lerp(1.6, 0.8, i / TD_LINKS) * (1 + 0.25 * gone) * (1 - gone * gone);
        const wob = 3 * Math.sin(e / 40 + i * 1.3);
        if (i === TD_LINKS) kit.front('p30DragonTail', wx(c.x), wy(c.y) + wob, c.a, size, op);
        else kit.front((i + flip) % 2 === 0 ? 'p30DragonLinkA' : 'p30DragonLinkB', wx(c.x), wy(c.y) + wob, c.a, size, op, 1);
        // A great talon reaching forward under the neck.
        if (i === 3) kit.front('p30DragonClaw', wx(c.x) + 8, wy(c.y) + 18, c.a + 28, 1.25, op);
      }
      if (head > 0.005) {
        const c = curveAt(TD_PATH, head);
        const gone = smoothstep(tdBurst(0), tdBurst(0) + 160, ms);
        if (gone < 0.95) kit.front('p30DragonHead', wx(c.x), wy(c.y), c.a, 1.75 * (0.97 + 0.03 * Math.sin(e / 25)) * (1 + 0.2 * gone) * (1 - gone * gone), 1);
        if (kit.once(TD_EMBERS[0] ?? '', tq(tdBurst(0)))) {
          kit.shout('バシュッ', wx(c.x) - 30, wy(c.y) - 40, 6, 'fxGold', 1.8, 900);
          for (let n = 0; n < 10; n++) {
            const a = (n / 10) * Math.PI * 2;
            kit.spawn({ kind: 'p30Ember', life: 1_000 + 400 * kit.random(), x: wx(c.x) + 20 * Math.cos(a), y: wy(c.y) + 20 * Math.sin(a), vx: 110 * Math.cos(a), vy: 110 * Math.sin(a) - 30, drag: 2.4, scale0: 1.8, scale1: 0.3 });
          }
        }
      }
    }
    if (kit.once('td-roar', tq(TD_ARRIVE + 20))) kit.shout('ゴォォォッ', wx(236), wy(-150), -8, 'fxOrange', 2.6, 1_100);
    // The far side: it is simply there, low, blade out, with a puff of grit at its feet.
    if (kit.once('td-arrive', tq(TD_ARRIVE))) {
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 700, x: -20 + 6 * i, y: wy(22), vx: -40 - 20 * kit.random(), vy: -10, drag: 2.5, scale0: 1, scale1: 2.2 });
      kit.spawn({ kind: 'glint', life: 420, x: 52, y: -36, scale0: 2, scale1: 0.4, spin: 160 });
    }

    // The tear: it wells, runs down, and falls. Then a sniff.
    const tear = bell(ms, 6_300, 6_600, 7_100, 7_250);
    if (tear > 0.01) {
      const run = smoothstep(6_600, 7_150, ms);
      const eye = kit.body.eyes[0];
      kit.front('p30Tear', eye.x - bx - 1, eye.y - by + 9 + 12 * run * run, 0, 0.8 + 0.3 * smoothstep(6_300, 6_600, ms), tear);
    }
    if (kit.once('td-drip', tq(7_150))) {
      const eye = kit.body.eyes[0];
      kit.spawn({ kind: 'p30Tear', life: 500, x: eye.x - bx - 1, y: eye.y - by + 21, vy: 30, gravity: 240, scale0: 1, scale1: 0.8 });
    }
    if (kit.once('td-sniff', tq(TD_SNIFF))) kit.letter('すんっ', 26, -30, 8);

    const roarMouth = ms >= TD_ARRIVE && ms < 4_200;
    const grief = bell(ms, TD_CLOSE, TD_CLOSE + 350, TD_END, TD_MS - 150);
    return {
      mouth: roarMouth ? [0.35, 0] : grief > 0.2 ? [0.06, 0, 0] : charge > 0.2 ? [0.04, 0] : null,
      head: null,
    };
  },
};


// ── the dead calm ───────────────────────────────────────────────────────────

const DC_MS = 7_600;
const dq = (ms: number): number => ms / DC_MS;
/** How far from the middle of the body an incoming thread is cut: the reach of the blade. */
const DC_REACH = 62;
/** How far off it starts, and how fast it comes. */
const DC_FROM = 300;
const DC_SPEED = 1_050;
const DC_TRAVEL = ((DC_FROM - DC_REACH) / DC_SPEED) * 1000;
/** Where each thread comes from, in degrees (0 from the right, -90 from straight above), in the order they come. */
const DC_ANGLE: readonly number[] = [-28, -152, -62, -118, -12, -168, -84, -40, -138, -100, -20, -160, -66, -114];
/** When each thread is let go: further apart at first, then faster and faster. */
const DC_GAPS: readonly number[] = [600, 500, 420, 350, 290, 240, 200, 170, 145, 125, 110, 98, 90];
const DC_START = 1_250;
const DC_LAUNCH: readonly number[] = DC_ANGLE.map((_, i) => DC_START + DC_GAPS.slice(0, i).reduce((a, b) => a + b, 0));
const DC_CUT: readonly number[] = DC_LAUNCH.map((t) => t + DC_TRAVEL);
const DC_LAST = DC_CUT[DC_CUT.length - 1] ?? 5_000;
const DC_CUT_NAMES = names('dcCut', DC_ANGLE.length);
const DC_WIDE = 1_100;
const DC_CLOSE = DC_LAST + 450;
const DC_DROP_FROM = DC_LAST + 350;
const DC_DROP_AT = DC_DROP_FROM + 520;
const DC_WAVE = DC_DROP_AT + 560;
const DC_WAVE_END = DC_WAVE + 650;
/** Where its sword hand rests, low and loose, and the blade's resting angle: tip down near the ground. */
const DC_REST_X = 17;
const DC_REST_Y = 13;
const DC_REST_A = 14;
/** Where the one drop falls, in clear water to its left. */
const DC_DROP_X = -36;

/** The latest cut at or before `ms`, and how long ago, so the blade can flick to it and settle. */
const FLICK = { index: -1, age: 1e9 };
function lastCut(ms: number): typeof FLICK {
  FLICK.index = -1;
  FLICK.age = 1e9;
  for (let i = 0; i < DC_CUT.length; i++) {
    const at = DC_CUT[i] ?? 0;
    if (at > ms) break;
    FLICK.index = i;
    FLICK.age = ms - at;
  }
  return FLICK;
}

/**
 * The dead calm. It stands perfectly still, sword hanging low and loose in one
 * hand, eyes half shut, and round its feet the ground turns into water so still
 * it is a mirror, a pale calm stretching off to the horizon. Hard red threads
 * lash in from off the edges, one, then another, then faster and faster; each
 * one, the instant it crosses the reach of the blade, falls apart: a flick, a
 * short white arc of water, the pieces dropping onto the pool without a ripple.
 * It hardly moves. The last thread falls. One drop lands in the pool and a
 * single ring spreads. It gives a tiny wave. Nobody waves back.
 */
const stillWaterCalm: SuperpowerDef = {
  title: 'Still-Water Calm',
  costume: { head: 'topknot', body: 'kimono' },
  ms: DC_MS,
  pose(p, { q, e, k }) {
    const ms = q * DC_MS;
    const still = smoothstep(200, 900, ms) * (1 - smoothstep(DC_MS - 500, DC_MS - 150, ms));
    const f = lastCut(ms);
    const twitch = f.index >= 0 ? Math.exp(-f.age / 70) : 0;
    const ring = bell(ms, DC_DROP_AT, DC_DROP_AT + 150, DC_WAVE - 100, DC_WAVE);
    const wave = bell(ms, DC_WAVE, DC_WAVE + 150, DC_WAVE_END - 150, DC_WAVE_END);
    const after = smoothstep(DC_WAVE_END - 100, DC_WAVE_END + 200, ms) * (1 - smoothstep(DC_MS - 500, DC_MS - 150, ms));
    // Half-lidded and serene the whole way; the eyes close entirely as the ring spreads.
    blend(p, halfLid, still * k);
    p.lid = lerp(p.lid, 0.55, still * k);
    p.slant = lerp(p.slant, 4, still * k);
    p.gazeX = lerp(p.gazeX, 0.1, still * k);
    p.gazeY = lerp(p.gazeY, 0.2, still * k);
    blend(p, shut, ring * k);
    p.slant = lerp(p.slant, 0, ring * k);
    // Upright and still: a breath so slow it barely shows, and the smallest give with each cut.
    p.y += (0.5 * Math.sin(e / 700) + 0.6 * twitch) * still * k;
    p.rot += 1.2 * twitch * (f.index >= 0 && (DC_ANGLE[f.index] ?? 0) < -90 ? -1 : 1) * still * k;
    // The wave: eyes a touch more open, hopeful; then nothing; then flat.
    p.open = lerp(p.open, 1, 0.4 * wave * k);
    p.lid = lerp(p.lid, 0.3, wave * k);
    p.rot -= 3 * wave * k;
    p.lid = lerp(p.lid, 0.62, after * k);
    p.gazeX = lerp(p.gazeX, -0.5, after * k);
    p.gazeY = lerp(p.gazeY, 0.4, after * k);
    p.blush = Math.max(p.blush * (1 - still * k), 0.35 * after * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * DC_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const ground = 26 - by;
    const calm = smoothstep(300, 1_300, ms) * (1 - smoothstep(DC_MS - 700, DC_MS - 200, ms));

    // The shots: close on the stance as the water spreads; wide and still for the threads, easing in as they
    // come faster; close again for the drop and the wave. Each change is a slow glide, called to the end.
    {
      const out = smoothstep(DC_WIDE - 600, DC_WIDE + 800, ms);
      const wide = lerp(0.6, 0.74, smoothstep(DC_START + 1_500, DC_LAST - 300, ms));
      const back = smoothstep(DC_LAST - 300, DC_CLOSE + 250, ms);
      const zoom = Math.exp(lerp(lerp(Math.log(1.35), Math.log(wide), out), Math.log(1.15), back));
      kit.camera(zoom, -12 * back);
    }

    // The water: the pool spreads out from its feet, the calm stretches to the horizon behind.
    if (calm > 0.01) {
      kit.back('p30CalmSea', -bx, -30 - by, 0, 0.6 + 0.4 * calm, 0.85 * calm);
      kit.back('p30Pool', -bx, ground, 0, 0.15 + 0.85 * smoothstep(300, 1_300, ms), calm);
      kit.back('p30Reach', -bx, ground, 0, 1, smoothstep(DC_START - 400, DC_START, ms) * (1 - smoothstep(DC_LAST, DC_LAST + 500, ms)) * calm);
    }
    if (kit.once('dc-hush', dq(700))) kit.shout('しん…', -44, -48, -4, 'fxCyan', 1.2, 1_300);

    // The cloak hangs straight: there is no wind here. A cut lifts its hem a hair.
    const f = lastCut(ms);
    const twitch = f.index >= 0 ? Math.exp(-f.age / 90) : 0;
    const cloak = smoothstep(0, 400, ms) * (1 - smoothstep(DC_MS - 500, DC_MS - 150, ms));
    if (cloak > 0.01) kit.back('p30SplitCloak', 0, 1, kit.body.rot + 2 * twitch, 1, Math.min(1, cloak * 3), 1 + 0.04 * twitch);

    // The blade: low and loose; on each cut it flicks out across the thread and drops back.
    const swordOn = smoothstep(100, 500, ms) * (1 - smoothstep(DC_MS - 450, DC_MS - 100, ms));
    let hx = DC_REST_X;
    let hy = DC_REST_Y;
    let ang = DC_REST_A;
    if (f.index >= 0 && f.age < 260) {
      const th = (DC_ANGLE[f.index] ?? 0) / DEG;
      // A blink out to the cut, held there an instant while the arc hangs, a blink back.
      const out = f.age < 150 ? 1 : 0;
      hx = lerp(DC_REST_X, 22 * Math.cos(th), out);
      hy = lerp(DC_REST_Y, 22 * Math.sin(th) + 2, out);
      // The blade sweeps across the line the thread came in on.
      const side = Math.cos(th) >= 0 ? 1 : -1;
      ang = lerp(DC_REST_A, (DC_ANGLE[f.index] ?? 0) + side * lerp(-34, 30, smoothstep(0, 60, f.age)), out);
      // A ghost of the blade where it began the stroke, and of where it rests, as it blinks back.
      if (f.age < 90) kit.front('p30WaterBlade', hx, hy, (DC_ANGLE[f.index] ?? 0) - side * 34, 1, 0.3 * (1 - f.age / 90) * swordOn);
      if (f.age >= 150) kit.front('p30WaterBlade', 22 * Math.cos(th), 22 * Math.sin(th) + 2, (DC_ANGLE[f.index] ?? 0) + side * 30, 1, 0.3 * (1 - (f.age - 150) / 110) * swordOn);
    }
    if (swordOn > 0.01) {
      kit.front('p30WaterBlade', hx, hy, ang, 1, swordOn);
      kit.hand(hx, hy);
    }
    // The other hand, at its side; it rises for the wave.
    const wave = bell(ms, DC_WAVE, DC_WAVE + 150, DC_WAVE_END - 150, DC_WAVE_END);
    kit.hand(lerp(-23, -27, wave), lerp(12, -10, wave), 3 * wave * Math.sin(e / 70), 0);

    // The threads: each lashes in from off the edge; at the reach it is cut, and falls apart.
    for (let i = 0; i < DC_ANGLE.length; i++) {
      const launch = DC_LAUNCH[i] ?? 0;
      const cut = DC_CUT[i] ?? 0;
      if (ms < launch || ms > cut + 500) continue;
      const deg = DC_ANGLE[i] ?? 0;
      const ux = Math.cos(deg / DEG);
      const uy = Math.sin(deg / DEG);
      if (ms < cut) {
        // Coming in: the tip races toward it, a slight writhe along its length.
        const dist = DC_FROM - ((ms - launch) / 1000) * DC_SPEED;
        kit.front('p30Thread', ux * dist, uy * dist - 6, deg + 180 + Math.sin(e / 30 + i), 1, 1, 1.3);
      } else {
        // Cut: what was still outside the reach goes slack, sags and slides back out of the picture.
        const t = (ms - cut) / 1000;
        const back = DC_REACH + 30 + 260 * t;
        kit.front('p30Thread', ux * back, uy * back - 6 + 140 * t * t, deg + 180 + 20 * t * (ux >= 0 ? -1 : 1), 1, 1 - smoothstep(120, 320, ms - cut), 1.3);
      }
      if (kit.once(DC_CUT_NAMES[i] ?? '', dq(cut))) {
        const cx = ux * DC_REACH;
        const cy = uy * DC_REACH - 6;
        kit.spawn({ kind: 'p30WaterArc', life: 260, x: cx, y: cy, rot0: deg + 90, scale0: 1, scale1: 1.35 });
        if (i % 3 === 0) kit.spawn({ kind: 'glint', life: 200, x: cx, y: cy, scale0: 1, scale1: 0.3, spin: 200 });
        // The pieces: a few short lengths that fall onto the pool and lie there.
        for (let n = 0; n < 2; n++) {
          kit.spawn({
            kind: 'p30ThreadBit',
            life: 1_500,
            x: cx + ux * (6 + 10 * n),
            y: cy + uy * (6 + 10 * n),
            vx: ux * 30 + (-20 + 40 * kit.random()),
            vy: -30 + 20 * kit.random(),
            gravity: 520,
            floor: ground - 1,
            bounce: 0.15,
            rot0: deg + 40 * n,
            spin: 260 * kit.flip(),
            scale0: 0.85,
            scale1: 0.8,
          });
        }
        if (i === 0) kit.letter('ヒュッ', cx - 10, cy - 18, -6);
        if (i === 6) kit.letter('シュッ', cx + 10, cy - 18, 6);
        if (i === 12) kit.shout('シュシュシュッ', -50, -96, -6, 'fxCyan', 1.6, 900);
      }
    }

    // The last one falls. One drop from above lands in the pool, and a single ring spreads.
    if (ms > DC_DROP_FROM && ms < DC_DROP_AT) {
      const t = (ms - DC_DROP_FROM) / (DC_DROP_AT - DC_DROP_FROM);
      kit.front('p30Drop', DC_DROP_X, lerp(-150, ground - 3, t * t), 0, 1.1, 1);
    }
    if (kit.once('dc-drop', dq(DC_DROP_AT))) {
      kit.spawn({ kind: 'p30Ripple', life: 1_400, x: DC_DROP_X, y: ground - 1.5, scale0: 0.2, scale1: 3.4 });
      kit.spawn({ kind: 'p30Ripple', life: 900, x: DC_DROP_X, y: ground - 1.5, scale0: 0.1, scale1: 1.6 });
      for (let n = 0; n < 3; n++) kit.spawn({ kind: 'p30Drop', life: 380, x: DC_DROP_X, y: ground - 4, vx: -20 + 20 * n, vy: -50, gravity: 400, scale0: 0.4, scale1: 0.3 });
      kit.shout('ぴちょん', DC_DROP_X - 6, -24, -6, 'fxCyan', 1, 650);
    }
    // Nobody waves back.
    if (kit.once('dc-wave', dq(DC_WAVE + 100))) kit.letter('ふりふり', -40, -40, -8);
    if (kit.once('dc-none', dq(DC_WAVE_END + 50))) {
      kit.shout('…', 30, -40, 0, 'paper', 1.6, 1_100);
      kit.sweat();
    }

    return { mouth: wave > 0.2 ? [0.08, 0.2] : null, head: null };
  },
};


// ── the drifting mist ───────────────────────────────────────────────────────

const MB_MS = 7_600;
const mq = (ms: number): number => ms / MB_MS;
/** The great pot, far off to the right, and where it stands after: just past the pot, half hidden behind it. */
const MB_POT = 150;
const MB_POT_S = 1.25;
const MB_BEHIND_X = 222;
const MB_FADE0 = 1_900;
const MB_GONE = 2_350;
/** The world is redrawn round it from here, while it is lost in the mist. */
const MB_SHIFT = 2_400;
const MB_BACK = 3_850;
const MB_CLEAR0 = 4_050;
const MB_PART = 4_650;
const MB_GAZE_SHOT = 5_500;
const MB_CLOUD0 = 5_400;
const MB_CLOUD1 = 7_300;
/** The slashes left hanging in the mist: when, where round the pot (world units), how turned, how big. */
const MB_ARCS: readonly (readonly [number, number, number, number, number])[] = [
  [2_560, MB_POT - 30, -70, -38, 1.1],
  [2_820, MB_POT + 24, -28, 148, 1.25],
  [3_060, MB_POT - 6, -96, 12, 0.95],
  [3_260, MB_POT + 34, -60, -128, 1.15],
  [3_480, MB_POT - 4, -40, 172, 1.35],
];
const MB_ARC_NAMES = names('mbArc', MB_ARCS.length);
/** Where it flickers into view in the mist for an instant: when, x, y (world). */
const MB_FLICKERS: readonly (readonly [number, number, number])[] = [
  [2_620, 92, -28],
  [3_180, 214, -70],
];
const MB_FLICK_MS = 290;

/** How far the world has been redrawn to the left: it glides as the camera does, so nothing seems to slide. */
function mbShift(ms: number): number {
  if (ms < MB_SHIFT) return 0;
  const t = (ms - MB_SHIFT) / 1000;
  return MB_BEHIND_X * (1 - (1 + CAM_W * t) * Math.exp(-CAM_W * t));
}

/**
 * A piece of the pot after it parts, by its middle (sprite units from the foot):
 * it slips down-left along its slanted cut; `fall` pieces then drop off the
 * edge, tipping, and land on the ground; the others come to rest on the piece
 * below, a little out of line, like a cut cake.
 */
const MB_PIECE: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
function potPieceAt(ms: number, mid: number, slip: number, fall: boolean): Flight {
  const t = (ms - MB_PART) / 1000;
  MB_PIECE.resting = false;
  MB_PIECE.bounces = 0;
  MB_PIECE.x = 0;
  MB_PIECE.y = mid;
  MB_PIECE.rot = 0;
  if (t <= 0) return MB_PIECE;
  const go = Math.min(1, t / 0.3);
  const s = slip * go * go;
  MB_PIECE.x = -s;
  MB_PIECE.y = mid + 0.15 * s;
  MB_PIECE.rot = -3 * go;
  if (!fall || t < 0.3) return MB_PIECE;
  // Off the edge: it drops, tipping, and lands on the ground beside the rest.
  tossAt(t - 0.3, { x: -slip, y: mid + 0.15 * slip, vx: -95, vy: 0, gravity: 700, floor: -11, bounce: 0.22, grip: 0.4, spin: -110 }, MB_PIECE);
  MB_PIECE.rot = Math.max(-24, -3 + MB_PIECE.rot);
  return MB_PIECE;
}

/**
 * The drifting mist. Blank pale-mint eyes, long hair to the ground, a mint
 * blade hanging loose in one hand: it is not quite paying attention. Soft mint
 * mist rolls in along the ground from both sides, thicker and thicker, and it
 * drifts forward into it, slowly, and fades. Gone. A flicker of it to one side;
 * long curving mint slashes hang in the fog round the great pot out of nowhere;
 * a flicker far above; then it is simply standing behind the pot, blade lowered,
 * as if it had always been there. The mist thins. The pot falls into neat
 * pieces. It looks up at a passing cloud, and forgets all about it.
 */
const driftingMistBlade: SuperpowerDef = {
  title: 'Drifting Mist Blade',
  costume: { body: 'kimono' },
  ms: MB_MS,
  pose(p, { q, e, k }) {
    const ms = q * MB_MS;
    const blank = smoothstep(150, 700, ms) * (1 - smoothstep(MB_MS - 450, MB_MS - 150, ms));
    const drift = smoothstep(1_200, MB_GONE, ms) * (ms < MB_SHIFT ? 1 : 0);
    const gaze = bell(ms, MB_CLOUD0 + 200, MB_CLOUD0 + 600, MB_CLOUD1 - 300, MB_CLOUD1);
    // Blank, half-lidded, a little vacant: the eyes do not quite focus.
    blend(p, halfLid, blank * k);
    p.lid = lerp(p.lid, 0.38, blank * k);
    p.slant = lerp(p.slant, 6, blank * k);
    p.w = lerp(p.w, 1.15, blank * k);
    // It drifts forward into the mist, slowly, with a lazy sway.
    p.x += 9 * drift * k;
    p.rot += (3 * Math.sin(e / 520) + 5 * drift) * blank * k;
    p.y += 0.8 * Math.sin(e / 610) * blank * k;
    // The cloud: the head tips back, the eyes follow it lazily across the sky.
    const across = smoothstep(MB_CLOUD0, MB_CLOUD1, ms);
    p.gazeY = lerp(p.gazeY, -0.95, gaze * k);
    p.gazeX = lerp(p.gazeX, lerp(0.7, -0.7, across), gaze * k);
    p.rot += lerp(6, -8, across) * gaze * k;
    p.lid = lerp(p.lid, 0.22, gaze * k);
    p.y -= 1.5 * gaze * k;
    p.blush *= 1 - blank * 0.6 * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * MB_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const shift = mbShift(ms);
    const wx = (x: number): number => x - shift - bx;
    const wy = (y: number): number => y - by;
    const world = smoothstep(200, 800, ms) * (1 - smoothstep(MB_MS - 600, MB_MS - 150, ms));

    // The shots: close on the vacant look; wide on the pot as the mist rolls in, held through the
    // vanishing and the slashes; in to medium on it for the cloud.
    // Each change of zoom is a slow glide; the camera is called to the end.
    if (ms < MB_SHIFT) {
      const out = smoothstep(700, 1_900, ms);
      kit.camera(Math.exp(lerp(Math.log(1.3), Math.log(0.5), out)), 78 * out);
    } else {
      const near = smoothstep(MB_GAZE_SHOT - 500, MB_GAZE_SHOT + 600, ms);
      kit.camera(Math.exp(lerp(Math.log(0.5), Math.log(1.05), near)), lerp(118 - MB_BEHIND_X, 26, near));
    }

    // Its presence: here, fading into the mist, gone, back behind the pot.
    const fadeOut = smoothstep(MB_FADE0, MB_GONE, ms);
    const back = smoothstep(MB_BACK, MB_BACK + 160, ms);
    const here = ms < MB_SHIFT ? 1 - fadeOut : back;
    // Shrink a touch as it fades, so the fade does not pass through grey.
    kit.fade(here);
    kit.grow(lerp(0.9, 1, here));
    if (here > 0.02) {
      kit.eyes('fxCyan');
      kit.back('p30MistHair', 0, 0, kit.body.rot * 0.6 + 2 * Math.sin(e / 700), 1, here);
    }

    // The pot, whole, then in pieces.
    if (world > 0.01) {
      const px = wx(MB_POT);
      const py = wy(26);
      const s = MB_POT_S;
      if (ms < MB_PART) kit.front('p30PotWhole', px, py, 0, s, world);
      else {
        kit.front('p30PotLow', px, py, 0, s, world);
        // Each piece is placed by its middle, turned about it.
        const mid = potPieceAt(ms, -32, 9, false);
        const m = onBody(mid.rot, 0, 32 * s);
        kit.front('p30PotMid', px + mid.x * s + m.x, py + mid.y * s + m.y, mid.rot, s, world);
        const top = potPieceAt(ms - 90, -54, 22, true);
        const t2 = onBody(top.rot, 0, 54 * s);
        kit.front('p30PotTop', px + top.x * s + t2.x, py + top.y * s + t2.y, top.rot, s, world);
        if (top.bounces > 0 && kit.once('mb-top', mq(MB_PART))) {
          kit.jolt(2);
          kit.letter('ゴトン', px - 70, py - 40, -8);
          for (let n = 0; n < 4; n++) kit.spawn({ kind: 'dust', life: 800, x: px - 80 + 12 * n, y: py - 3, vx: -14 + 10 * n, vy: -12, drag: 2.4, scale0: 1, scale1: 2.2 });
        }
      }
      const lines = bell(ms, MB_BACK + 200, MB_BACK + 300, MB_PART - 100, MB_PART + 40);
      if (lines > 0.01) kit.front('p30PotCuts', px, py, 0, s, lines);
      if (kit.once('mb-cut', mq(MB_PART - 250))) kit.letter('スッ', px - 6, py - 104, -6);
    }

    // The mist: banks rolling in from both sides along the ground, thickening, standing, thinning away.
    const mist = smoothstep(500, 2_300, ms) * (1 - smoothstep(MB_CLEAR0, MB_CLEAR0 + 1_300, ms));
    if (mist > 0.01) {
      const roll = smoothstep(500, 2_300, ms);
      const clear = smoothstep(MB_CLEAR0, MB_CLEAR0 + 1_300, ms);
      const sway = 14 * Math.sin(e / 1_300);
      // Behind: two broad banks that meet in the middle, and a high veil. Kept to the stage (the pot and
      // the two places it stands), resting on the ground rather than spilling below it.
      kit.back('p30MistA', wx(lerp(-110, 20, roll) - 50 * clear + sway), wy(13), 0, 1.15, mist, 1);
      kit.back('p30MistB', wx(lerp(280, 170, roll) + 50 * clear - sway), wy(13), 0, 1.2, mist, -1);
      kit.back('p30MistC', wx(95 + 10 * Math.sin(e / 900)), wy(-24), 0, 1.4, 0.5 * mist * roll, 1);
      // In front: lower banks that swallow its feet, then all of it.
      const thick = smoothstep(1_500, MB_GONE, ms) * (1 - clear);
      kit.front('p30MistC', wx(lerp(-90, 30, roll) + 0.7 * sway), wy(15), 0, 1.05, 0.8 * mist, 1);
      kit.front('p30MistA', wx(lerp(250, 150, roll) - 0.7 * sway), wy(15), 0, 1.1, 0.75 * mist, -1);
      if (thick > 0.01) kit.front('p30MistB', wx(10 + 6 * Math.sin(e / 700)), wy(10), 0, 1.3, 0.85 * thick, 1);
      if (kit.every(260, 'mb-wisp')) {
        kit.spawn({ kind: 'p30Wisp', life: 1_800, x: wx(-60 + 260 * kit.random()), y: wy(10 - 40 * kit.random()), vx: 10 * kit.flip(), vy: -4, scale0: 1.2, scale1: 2.2 });
      }
    }
    if (kit.once('mb-hush', mq(900))) kit.shout('もや…', -60, -42, -6, 'fxCyan', 1.6, 1_400);

    // The blade, hanging loose in one hand while it is seen; lowered and out to the side when it comes back.
    if (here > 0.02) {
      const settled = ms >= MB_SHIFT ? 1 - smoothstep(4_600, 5_200, ms) : 0;
      // Held loosely upright at its side while it drifts; out low to the side after the cut.
      const hx = lerp(20, 26, settled);
      const hy = lerp(8, 6, settled);
      const ang = lerp(-74, 12, settled) + 2 * Math.sin(e / 600);
      kit.front('p30MistBlade', hx, hy, ang, 1, here);
      kit.hand(hx, hy);
      kit.hand(-21, 13 + Math.sin(e / 650));
    }
    if (kit.once('mb-back', mq(MB_BACK))) kit.spawn({ kind: 'glint', life: 380, x: 56, y: -4, scale0: 1.6, scale1: 0.3, spin: 160 });

    // Flickers: an instant of it, faint, somewhere in the fog.
    for (let i = 0; i < MB_FLICKERS.length; i++) {
      const f = MB_FLICKERS[i];
      if (!f) continue;
      // Fades up and away over about a tenth of a second each way, so it does not pop.
      const on = bell(ms, f[0], f[0] + 100, f[0] + MB_FLICK_MS - 110, f[0] + MB_FLICK_MS);
      if (on < 0.01) continue;
      kit.front('p30Wisp', wx(f[1]), wy(f[2] + 6), 0, 2.4, on);
      kit.front('p30MistHair', wx(f[1]), wy(f[2]), 0, 1, 0.8 * on);
      kit.front('buddy', wx(f[1]), wy(f[2]), 0, 1, 0.85 * on);
      kit.front('p30MistBlade', wx(f[1] + 18), wy(f[2] + 6), -30, 1, 0.85 * on);
      kit.front('p30Wisp', wx(f[1] - 6), wy(f[2] + 18), 0, 1.8, on);
    }

    // Slashes appear in the mist out of nowhere: drawn on in an instant, left hanging, fading.
    for (let i = 0; i < MB_ARCS.length; i++) {
      const a = MB_ARCS[i];
      if (!a) continue;
      const age = ms - a[0];
      if (age < 0 || age > 900) continue;
      const grow = smoothstep(0, 70, age);
      kit.front('p30MistArc', wx(a[1]), wy(a[2]), a[3], 1.5 * a[4] * lerp(0.5, 1, grow), 1 - smoothstep(450, 900, age), lerp(0.3, 1, grow));
      if (kit.once(MB_ARC_NAMES[i] ?? '', mq(a[0]))) {
        kit.spawn({ kind: 'glint', life: 260, x: wx(a[1]), y: wy(a[2]), scale0: 1.2, scale1: 0.3, spin: 180 });
        if (i === 1) kit.shout('シュンッ', wx(a[1] - 20), wy(a[2] - 50), -8, 'fxCyan', 1.8, 800);
      }
    }

    // The passing cloud, and the vacant look up at it.
    const cloud = bell(ms, MB_CLOUD0, MB_CLOUD0 + 500, MB_CLOUD1 - 400, MB_CLOUD1);
    if (cloud > 0.01) {
      const across = (ms - MB_CLOUD0) / (MB_CLOUD1 - MB_CLOUD0);
      kit.back('p30Cloud', lerp(80, -50, across) - bx, -82 - by + 3 * Math.sin(e / 500), 0, 1.1, cloud);
    }
    if (kit.once('mb-cloud', mq(MB_CLOUD0 + 1_200))) kit.shout('ぽけー', 34, -40, 8, 'fxCyan', 1.6, 1_600);

    return { mouth: ms > MB_CLOUD0 + 400 && ms < MB_CLOUD1 - 200 ? [0.12, 0] : null, head: null };
  },
};


// ── the gale ────────────────────────────────────────────────────────────────

const GW_MS = 8_000;
const gq = (ms: number): number => ms / GW_MS;
/** The boulder, off to the right, and its size. */
const GW_ROCK = 170;
const GW_ROCK_S = 1.1;
/** Where the boulder's middle is, above the ground. */
const GW_ROCK_MID = 26 - 38 * GW_ROCK_S;
const GW_WIDE = 1_100;
const GW_WHIRL0 = 1_550;
const GW_WHIRL1 = 3_300;
const GW_LEAP_TO = 3_600;
const GW_RAKE = 3_640;
const GW_RAKE_MS = 80;
const GW_HOLD = 90;
const GW_FALL = GW_RAKE + GW_RAKE_MS + GW_HOLD;
const GW_LAND = GW_FALL + 260;
const GW_SPLIT = 4_250;
const GW_MEDIUM = 5_000;
const GW_NOTICE = 5_450;
const GW_REACH = 5_900;
const GW_PICK = 6_200;
const GW_SET = 6_780;
const GW_HOME0 = 7_350;
const GW_HOME1 = 7_800;
/** Where it springs to (above the boulder's left shoulder), and where it lands after the rake. */
const GW_AIR_X = 104;
const GW_AIR_Y = -62;
const GW_LAND_X = 100;
/** The leaf it sets the beetle on, and where the beetle comes down. */
const GW_LEAF_X = 44;
const GW_SPIN_HZ = 2.4;
const GW_DEBRIS = 12;

/** Where the beetle is, thrown out of the whirlwind: it tumbles, lands on its back, and lies there kicking. */
const GW_BUG: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
function bugFlight(ms: number): Flight {
  const t = (ms - GW_WHIRL1) / 1000;
  tossAt(Math.max(0, t), { x: 14, y: -96, vx: 62, vy: -50, gravity: 400, floor: 26, bounce: 0.25, grip: 0.4, spin: 520 }, GW_BUG);
  return GW_BUG;
}


/** Where the body is, from where it stood: up and out of the whirlwind, down onto the ground by the boulder, and home again. */
const GW_AT = { x: 0, y: 0 };
function gwBody(ms: number): typeof GW_AT {
  if (ms < GW_WHIRL1) {
    GW_AT.x = 0;
    GW_AT.y = -5 * smoothstep(GW_WHIRL0, GW_WHIRL0 + 300, ms);
  } else if (ms < GW_FALL) {
    const k = smoothstep(GW_WHIRL1, GW_LEAP_TO, ms);
    GW_AT.x = GW_AIR_X * k;
    GW_AT.y = lerp(-5, GW_AIR_Y, k) - 30 * Math.sin(Math.PI * k) * (1 - k);
  } else if (ms < GW_HOME0) {
    const t = Math.min(1, (ms - GW_FALL) / (GW_LAND - GW_FALL));
    GW_AT.x = lerp(GW_AIR_X, GW_LAND_X, t);
    GW_AT.y = GW_AIR_Y * (1 - t * t);
    // It shuffles over toward the beetle, then back to where it landed.
    GW_AT.x -= 16 * bell(ms, GW_REACH - 300, GW_REACH, GW_SET, GW_SET + 300);
  } else {
    const k = smoothstep(GW_HOME0, GW_HOME1, ms);
    GW_AT.x = lerp(GW_LAND_X, 0, k);
    GW_AT.y = -34 * Math.sin(Math.PI * k);
  }
  return GW_AT;
}

/**
 * The gale. Veins standing out, eyes bloodshot, teeth bared in a snarl, it
 * holds its green blade high and back. The wind gathers; it whips the blade
 * round in a huge spin and a towering whirlwind of green and white cuts rears
 * up round it, tearing the ground, leaves and stones whirling up inside. It
 * leaps out of the top and rakes the boulder in one swing: four parallel claws
 * of green wind. A held instant. Four deep scratches, and the boulder splits
 * and the top half slides off. Everything the wind threw rains down and lies
 * where it falls. A crazed grin. Then it sees a beetle on its back in the dirt,
 * kicking, goes soft, picks it up gently and sets it on a leaf.
 */
const galeSlashWhirl: SuperpowerDef = {
  title: 'Gale Slash Whirl',
  costume: { body: 'kimono' },
  ms: GW_MS,
  pose(p, { q, e, k }) {
    const ms = q * GW_MS;
    const rage = smoothstep(100, 500, ms) * (1 - smoothstep(GW_NOTICE, GW_NOTICE + 200, ms));
    const spin = bell(ms, GW_WHIRL0, GW_WHIRL0 + 200, GW_WHIRL1 - 100, GW_WHIRL1);
    const grin = bell(ms, GW_LAND + 100, GW_LAND + 250, GW_NOTICE, GW_NOTICE + 150);
    const notice = bell(ms, GW_NOTICE, GW_NOTICE + 120, GW_REACH - 200, GW_REACH);
    const soft = smoothstep(GW_REACH - 250, GW_REACH, ms) * (1 - smoothstep(GW_HOME1, GW_MS - 100, ms));
    // Fierce and wide-eyed with rage, a little mad.
    blend(p, fierce, rage * k);
    blend(p, wide, 0.35 * rage * k);
    p.slant = lerp(p.slant, -20, rage * k);
    // Where it is.
    const at = gwBody(ms);
    p.x += at.x * k;
    p.y += at.y * k;
    // Hunched, shaking with fury, before the spin.
    const wind = smoothstep(300, GW_WHIRL0, ms) * (ms < GW_WHIRL0 ? 1 : 0);
    p.x += 0.8 * Math.sin(e / 17) * wind * k;
    p.pear += 0.08 * wind * k;
    // The spin: it rocks round with the blade, stretched tall.
    p.rot += 9 * Math.sin((ms / 1000) * Math.PI * 2 * GW_SPIN_HZ) * spin * k;
    p.stretch += 0.06 * spin * k;
    // The leap and the rake: stretched up, then thrown forward.
    const leap = bell(ms, GW_WHIRL1, GW_WHIRL1 + 60, GW_RAKE - 40, GW_RAKE);
    const rake = bell(ms, GW_RAKE, GW_RAKE + 40, GW_FALL, GW_LAND);
    p.stretch += 0.16 * leap * k;
    p.rot += (-12 * leap + 22 * rake) * k;
    // The landing squash.
    const land = ms > GW_LAND ? springAt((ms - GW_LAND) / 1000, 3, 7) : 0;
    p.stretch -= 0.16 * Math.max(0, land) * (ms > GW_LAND ? 1 : 0) * k;
    // The grin: eyes wide and mad.
    blend(p, wide, grin * k);
    // It sees the beetle: round eyes, a look down; then soft, happy, leaning over it.
    blend(p, round, notice * k);
    blend(p, happy, soft * k);
    p.gazeX = lerp(p.gazeX, -0.8, Math.max(notice, 0.6 * soft) * k);
    p.gazeY = lerp(p.gazeY, 0.7, Math.max(notice, 0.6 * soft) * k);
    p.rot -= 10 * bell(ms, GW_REACH - 300, GW_REACH, GW_SET, GW_SET + 300) * k;
    p.blush = Math.max(p.blush * (1 - rage * k), 0.6 * soft * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * GW_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const wx = (x: number): number => x - bx;
    const wy = (y: number): number => y - by;
    const ground = 26 - by;
    const world = smoothstep(500, 1_000, ms) * (1 - smoothstep(GW_HOME0, GW_HOME1, ms));
    const rage = smoothstep(100, 500, ms) * (1 - smoothstep(GW_NOTICE, GW_NOTICE + 200, ms));

    // The shots: close on the fury; wide for the whirlwind, the leap and the rake; medium by the
    // boulder for the grin and the beetle; home.
    // Each change is a slow glide: out to wide as the wind gathers, held through the rake and the
    // split, in to the beetle once the half has fallen, and back home with the body. Called to the end.
    {
      const out = smoothstep(GW_WIDE - 500, GW_WIDE + 700, ms);
      const near = smoothstep(GW_MEDIUM - 500, GW_MEDIUM + 600, ms);
      const home = smoothstep(GW_HOME0, GW_HOME1, ms);
      const zoom = Math.exp(lerp(lerp(lerp(Math.log(1.25), Math.log(0.45), out), Math.log(1.1), near), 0, home));
      kit.camera(zoom, lerp(lerp(76 * out, 78, near), 0, home));
    }
    kit.shake(1.2 * bell(ms, GW_WHIRL0, GW_WHIRL0 + 300, GW_WHIRL1 - 200, GW_WHIRL1));
    if (kit.once('gw-land', gq(GW_LAND))) {
      kit.jolt(4);
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'dust', life: 700, x: -16 + 10 * n, y: ground - 3, vx: -30 + 20 * n, vy: -14, drag: 2.5, scale0: 1, scale1: 2.2 });
    }

    // The face of fury: bloodshot eyes, veins, a snarl, wild hair.
    if (rage > 0.3) kit.eyes('fxRed');
    const hair = smoothstep(0, 400, ms) * (1 - smoothstep(GW_HOME1, GW_MS - 100, ms));
    if (hair > 0.01) kit.back('p30WildHair', 0, 0, kit.body.rot * 0.7 - 4 + 3 * Math.sin(e / 90) * rage, 0.95, Math.min(1, hair * 3));
    const throb = 1 + 0.15 * Math.max(0, Math.sin(e / 70));
    if (rage > 0.05 && ms > 300) {
      const v1 = onBody(kit.body.rot, 15, -23);
      kit.front('p30Vein', v1.x, v1.y, 0, 1.1 * throb * rage, rage);
      if (ms > 650) {
        const v2 = onBody(kit.body.rot, -19, -19);
        kit.front('p30Vein', v2.x, v2.y, 20, 0.85 * throb * rage, rage);
      }
    }
    const snarl = rage * (1 - bell(ms, GW_LAND + 100, GW_LAND + 250, GW_NOTICE, GW_NOTICE + 150));
    if (snarl > 0.3) {
      const m = onBody(kit.body.rot, 0, 11.6);
      kit.front('p30Snarl', m.x, m.y, kit.body.rot, 1, 1);
    }
    if (kit.once('gw-grind', gq(400))) kit.shout('ギリッ', 26, -36, 8, 'fxRed', 1.3, 900);

    // The boulder: whole; scored; split, the top half sliding off and toppling.
    if (world > 0.01) {
      const rx = wx(GW_ROCK);
      const ry = ground;
      if (ms < GW_SPLIT) kit.back('p30Rock', rx, ry, 0, GW_ROCK_S, world);
      else {
        kit.back('p30RockA', rx, ry, 0, GW_ROCK_S, world);
        // The other half: it slides off the cut, away from the half that stays, then topples right
        // over onto its side, faster and faster, lands, rocks once and lies there.
        const t = (ms - GW_SPLIT) / 1000;
        const oy = 0;
        let ox = 0;
        let tip = 0;
        if (t < 0.2) {
          const s = (t / 0.2) * (t / 0.2);
          ox = 9 * s;
          tip = 6 * s;
        } else {
          ox = 9;
          const f = Math.min(1, (t - 0.2) / 0.42);
          tip = 6 + 76 * f * f;
          const after = t - 0.62;
          if (after > 0) tip = 82 - 9 * Math.max(0, Math.sin(after * 13)) * Math.exp(-after * 5);
          if (after > 0 && kit.once('gw-thud', gq(GW_SPLIT))) {
            kit.jolt(5);
            kit.letter('ズズン', rx + 30, ry - 100, 8);
            for (let n = 0; n < 6; n++) kit.spawn({ kind: 'dust', life: 900, x: rx + 10 + 10 * n, y: ry - 3, vx: -20 + 12 * n, vy: -16, drag: 2.2, scale0: 1.2, scale1: 2.8 });
          }
        }
        // Turned about the bottom right of the boulder, so it topples away from the cut.
        const pivotX = 44 * GW_ROCK_S;
        const piv = onBody(tip, -pivotX, 0);
        kit.back('p30RockB', rx + ox * GW_ROCK_S + pivotX + piv.x, ry + oy * GW_ROCK_S + piv.y, tip, GW_ROCK_S, world);
      }
      const scar = smoothstep(GW_RAKE + 20, GW_RAKE + GW_RAKE_MS, ms) * world;
      if (scar > 0.01 && ms < GW_SPLIT) kit.back('p30RockScar', rx, ry, 0, GW_ROCK_S, scar);
      else if (scar > 0.01) {
        // The scratches carry on across both halves: draw them on the half that stays.
        kit.back('p30RockScar', rx, ry, 0, GW_ROCK_S, scar * (1 - smoothstep(GW_SPLIT, GW_SPLIT + 200, ms)));
      }
    }
    if (kit.once('gw-split', gq(GW_SPLIT))) {
      kit.letter('バキッ', wx(GW_ROCK) - 10, wy(-80), -6);
      for (let n = 0; n < 6; n++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: wx(GW_ROCK + 4 * n - 8), y: wy(-30 + 8 * n), vx: 30 + 50 * kit.random(), vy: -60 - 60 * kit.random(), gravity: 520, floor: ground, bounce: 0.4, scale0: 1 + 0.6 * kit.random(), scale1: 0.9, spin: 300 });
      }
    }

    // The blade: high and back in fury; whipped round and round; overhead in the leap; raked down; lowered.
    const swordOn = smoothstep(100, 400, ms) * (1 - smoothstep(GW_HOME1, GW_MS - 100, ms));
    const spinning = ms >= GW_WHIRL0 && ms < GW_WHIRL1;
    if (swordOn > 0.01 && ms < GW_REACH - 300) {
      if (spinning) {
        // Round and round: the hand circles the body, the blade pointing out; behind the body on the far side.
        const phi = ((ms - GW_WHIRL0) / 1000) * Math.PI * 2 * GW_SPIN_HZ;
        for (let g = 3; g >= 0; g--) {
          const a = phi - g * 0.42;
          const hx = 26 * Math.cos(a);
          const hy = 7 * Math.sin(a) - 2;
          const ang = Math.atan2(0.3 * Math.sin(a), Math.cos(a)) * DEG;
          const op = g === 0 ? swordOn : 0.35 * (1 - g / 4) * swordOn;
          if (Math.sin(a) < 0) kit.back('p30WindBlade', hx, hy, ang, 1, op);
          else kit.front('p30WindBlade', hx, hy, ang, 1, op);
          if (g === 0) kit.hand(hx, hy);
        }
      } else {
        let hx = 20;
        let hy = -10;
        let ang = -128;
        if (ms >= GW_WHIRL1 && ms < GW_RAKE) {
          // Overhead as it leaps: the blade straight up and back.
          hx = 6;
          hy = -30;
          ang = -100;
        } else if (ms >= GW_RAKE) {
          // The rake: from up and back to down and forward in a blink, held, then lowered to the side.
          const r = smoothstep(GW_RAKE, GW_RAKE + GW_RAKE_MS, ms);
          const low = smoothstep(GW_LAND + 200, GW_LAND + 600, ms);
          hx = lerp(lerp(6, 26, r), 22, low);
          hy = lerp(lerp(-30, 8, r), 12, low);
          ang = lerp(lerp(-100, 40, r), 30, low);
        }
        kit.front('p30WindBlade', hx, hy, ang, 1, swordOn);
        kit.hand(hx, hy);
      }
      // The other hand, clenched at its side; flung out for balance in the leap.
      if (!spinning) kit.hand(ms >= GW_WHIRL1 && ms < GW_LAND ? -28 : -23, ms >= GW_WHIRL1 && ms < GW_LAND ? -8 : 10 + 1.2 * Math.sin(e / 23) * rage);
    } else if (swordOn > 0.01) {
      // Put away to the side while it tends the beetle.
      kit.front('p30WindBlade', 26, 14, 34, 1, swordOn);
    }

    // The wind gathers: streaks and leaves blowing in.
    const gather = bell(ms, 700, 1_100, GW_WHIRL0, GW_WHIRL0 + 200);
    if (gather > 0.2 && kit.every(90, 'gw-gather')) {
      const side = kit.flip();
      kit.spawn({ kind: 'p30Leaf', life: 700, x: side * 90, y: -10 - 40 * kit.random(), vx: -side * 160, vy: 10 + 20 * kit.random(), scale0: 1.3, scale1: 1.1, spin: 600 * side, wobble: 6, wobbleRate: 8 });
    }
    if (kit.once('gw-hiss', gq(800))) kit.shout('ヒュウゥゥ', -60, -50, -6, 'fxGreen', 1.4, 1_000);

    // The whirlwind: it rears up round it, roaring, and blows itself apart as it leaps out.
    const tw = smoothstep(GW_WHIRL0, GW_WHIRL0 + 350, ms) * (1 - smoothstep(GW_WHIRL1, GW_WHIRL1 + 350, ms));
    if (tw > 0.01) {
      const flick = Math.floor(e / 55) % 2 === 0;
      // Kept low enough that its top stays in the wide shot, even at the smallest size.
      const grow = 1.12 * (0.35 + 0.65 * smoothstep(GW_WHIRL0, GW_WHIRL0 + 350, ms) + 0.15 * smoothstep(GW_WHIRL1, GW_WHIRL1 + 350, ms));
      kit.back(flick ? 'p30TornadoA' : 'p30TornadoB', wx(0), ground, 0, grow, tw, flick ? 1 : -1);
      kit.front(flick ? 'p30TornadoB' : 'p30TornadoA', wx(0), ground, 0, grow * 1.04, 0.45 * tw, flick ? -1 : 1);
      // Leaves and stones whirling up inside it.
      const t = (ms - GW_WHIRL0) / 1000;
      for (let i = 0; i < GW_DEBRIS; i++) {
        const h = (t * 120 + i * 15) % 170;
        const a = i * 2.1 + t * Math.PI * 2 * 1.7;
        const r = 26 + h * 0.4;
        const near = Math.sin(a);
        const kind = i % 3 === 0 ? 'pebble' : 'p30Leaf';
        kit.front(kind, wx(r * Math.cos(a)), ground - 6 - h * grow, a * DEG, (i % 3 === 0 ? 1.3 : 1.2) * (0.8 + 0.25 * near), tw * (0.55 + 0.45 * near));
      }
      // Torn up at its foot.
      if (kit.every(110, 'gw-tear')) {
        kit.spawn({ kind: 'pebble', life: 600, x: wx(-40 + 80 * kit.random()), y: ground - 2, vx: 40 * kit.flip(), vy: -120 - 60 * kit.random(), scale0: 1, scale1: 0.7, spin: 400 });
        kit.spawn({ kind: 'dust', life: 600, x: wx(-30 + 60 * kit.random()), y: ground - 4, vx: 60 * kit.flip(), vy: -20, drag: 2, scale0: 1, scale1: 2.4 });
      }
    }
    if (kit.once('gw-roar', gq(GW_WHIRL0 + 250))) kit.shout('ゴオオオッ', wx(-40), wy(-150), -8, 'fxGreen', 2.4, 1_300);
    // Blown apart: everything it carried is flung out, and falls, and lies where it lands.
    if (kit.once('gw-burst', gq(GW_WHIRL1 + 40))) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const leaf = i % 3 !== 0;
        kit.spawn({
          kind: leaf ? 'p30Leaf' : 'pebble',
          life: leaf ? 3_400 : 3_000,
          x: wx(30 * Math.cos(a)),
          y: wy(-40 - 70 * kit.random()),
          vx: 120 * Math.cos(a) + 20,
          vy: -80 - 60 * kit.random(),
          gravity: leaf ? 160 : 520,
          floor: ground - 1,
          bounce: leaf ? 0.05 : 0.4,
          wobble: leaf ? 8 : 0,
          wobbleRate: 5,
          spin: leaf ? 200 : 360,
          scale0: leaf ? 1.3 : 1.2,
          scale1: leaf ? 1.2 : 1,
        });
      }
    }
    // The leap: a burst of wind off the top of it.
    if (kit.once('gw-leap', gq(GW_WHIRL1))) kit.shout('ダッ', wx(20), wy(-110), -8, 'paper', 1.6, 600);

    // The rake: four claws of green wind across the boulder, drawn in a blink and held while everything stops.
    const clawOn = ms >= GW_RAKE ? 1 - smoothstep(GW_FALL + 150, GW_FALL + 600, ms) : 0;
    if (clawOn > 0.01) {
      const draw = smoothstep(GW_RAKE, GW_RAKE + GW_RAKE_MS, ms);
      kit.front('p30Claw', wx(GW_ROCK - 4), wy(GW_ROCK_MID), -18, lerp(0.6, 1.08, draw), clawOn * draw);
    }
    if (ms >= GW_RAKE + GW_RAKE_MS && ms < GW_RAKE + GW_RAKE_MS + 45) kit.front('veilWhite', wx(GW_ROCK), wy(GW_ROCK_MID), 0, 1.2, 0.8);
    if (kit.once('gw-rake', gq(GW_RAKE + GW_RAKE_MS))) {
      kit.jolt(6);
      kit.shout('ザンッ', wx(GW_ROCK + 30), wy(-110), 8, 'fxGreen', 2.2, 1_000);
      for (let n = 0; n < 8; n++) {
        kit.spawn({ kind: 'pebble', life: 2_400, x: wx(GW_ROCK - 20 + 10 * (n % 4)), y: wy(GW_ROCK_MID - 10 + 6 * n), vx: 60 + 80 * kit.random(), vy: -80 - 80 * kit.random(), gravity: 520, floor: ground, bounce: 0.4, scale0: 0.8 + 0.6 * kit.random(), scale1: 0.8, spin: 400 });
      }
    }

    // The beetle: thrown out of the whirlwind, on its back in the dirt kicking; picked up, set on a leaf.
    const bugOn = (ms > GW_WHIRL1 ? 1 : 0) * (1 - smoothstep(GW_HOME0, GW_HOME0 + 300, ms));
    const leafOn = smoothstep(GW_LAND, GW_LAND + 300, ms) * (1 - smoothstep(GW_HOME0, GW_HOME0 + 300, ms));
    if (leafOn > 0.01) kit.back('p30BigLeaf', wx(GW_LEAF_X), ground, 0, 1.5, leafOn);
    if (bugOn > 0.01) {
      const f = bugFlight(ms);
      const kick = Math.floor(e / 90) % 2 === 0 ? 'p30BeetleA' : 'p30BeetleB';
      let x = f.x;
      let y = f.y;
      let rot = f.resting ? 180 : f.rot;
      if (ms >= GW_PICK) {
        // In its hand: lifted, turned upright, carried to the leaf, set down; then it ambles along it.
        const lift = smoothstep(GW_PICK, GW_PICK + 250, ms);
        const carry = smoothstep(GW_PICK + 250, GW_SET, ms);
        const walk = smoothstep(GW_SET + 200, GW_HOME0, ms);
        x = lerp(f.x, GW_LEAF_X + 6, carry) - 10 * walk;
        y = lerp(f.y, 26 - 3, carry) - 18 * lift * (1 - carry) * (1 - carry) - 14 * Math.sin(Math.PI * carry) * lift;
        rot = lerp(180, 0, lift);
      }
      // On its back the drawing hangs below its legs: lift it so its shell lies on the ground.
      const flipped = Math.abs(Math.sin((rot / DEG) / 2));
      kit.front(ms >= GW_PICK && ms < GW_SET ? 'p30BeetleA' : kick, wx(x), wy(y) - 5.4 * flipped, rot, 0.95, bugOn, rot > 90 ? -1 : 1);
      if (ms >= GW_REACH && ms < GW_SET + 120) {
        const reach = smoothstep(GW_REACH, GW_PICK, ms);
        kit.hand(lerp(-22, wx(x) + 3, reach), lerp(10, wy(y) - 6 * flipped - 3, reach));
      } else if (ms >= GW_NOTICE) kit.hand(-23, 12);
    }
    if (kit.once('gw-kick', gq(GW_NOTICE - 150))) kit.letter('ジタバタ', wx(52), wy(-2), -8);
    if (kit.once('gw-gently', gq(GW_SET))) kit.shout('そっ…', wx(GW_LEAF_X) - 10, wy(-16), -6, 'fxGreen', 1.2, 1_200);
    if (kit.once('gw-grin', gq(GW_LAND + 150))) kit.shout('ヒャハッ', 22, -46, 8, 'fxRed', 1.6, 1_100);

    const grin = bell(ms, GW_LAND + 100, GW_LAND + 250, GW_NOTICE, GW_NOTICE + 150);
    const soft = smoothstep(GW_REACH - 250, GW_REACH, ms) * (1 - smoothstep(GW_HOME1, GW_MS - 100, ms));
    return {
      mouth: grin > 0.2 ? [0.5, 1, 0.3] : snarl > 0.3 ? [0, 0] : soft > 0.3 ? [0.05, 0.6] : null,
      head: null,
    };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { flamingThunderDragon, stillWaterCalm, driftingMistBlade, galeSlashWhirl };

