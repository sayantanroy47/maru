/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Sorcery: a shrine that opens with no walls and dices everything in range,
 * a wheel that turns once for every blow until nothing hurts, a gambler's
 * jackpot, a giant spirit called up through a ring, a blindfold lifted on
 * dazzling eyes, and a needle of crimson light fired from pressed palms.
 *
 * Every beat is written in milliseconds and turned into a fraction of the
 * move, so the fast things (a cut, a hit, a beam) keep their real speed.
 * Hands that must land on a beat are drawn exactly with `kit.front('hand', …)`.
 *
 * The drawings are in ../sprites/superpowers/sorcery-domains.ts.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt, type Flight } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SpriteKind } from '../shapes';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

/** Where the ledge it stands on is, in body units. */
const GROUND = 26;
const DEG = Math.PI / 180;
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const VIEW = { zoom: 1, x: 0, tilt: 0 };

/** Centre of the eyes this frame, for anything worn over them. */
const MID = { x: 0, y: 0 };
function eyesMid(kit: SuperKit): { x: number; y: number } {
  const [left, right] = kit.body.eyes;
  MID.x = (left.x + right.x) / 2;
  MID.y = (left.y + right.y) / 2;
  return MID;
}

/** A point on the body, `dx`, `dy` from its centre in its own frame, turned with it. */
const ON = { x: 0, y: 0 };
function onBody(kit: SuperKit, dx: number, dy: number): { x: number; y: number } {
  const r = kit.body.rot * DEG;
  ON.x = dx * Math.cos(r) - dy * Math.sin(r);
  ON.y = dx * Math.sin(r) + dy * Math.cos(r);
  return ON;
}

// ─────────────────────────────────────────────────────────────────────────────
// The shrine that opens with no walls.
// ─────────────────────────────────────────────────────────────────────────────

const SHRINE_MS = 8_000;
const sq = (ms: number): number => ms / SHRINE_MS;
const SEAL = 800;
const MARKS = 1_450;
const OPEN = 2_150;
const FINE = 2_800;
const BIG = [4_200, 4_340, 4_480, 4_620] as const;
const FALL = 5_150;
const CLOSE = 6_300;
const YAWN = 7_000;

/** The things standing in range: two boulders and two dummies, in the world, their bases on the ground. */
interface Target {
  kind: SpriteKind;
  grid: SpriteKind;
  cube: SpriteKind;
  x: number;
  /** Drawn at this y (relative to the ground) and scale. */
  y: number;
  s: number;
  /** The cubes it falls into: where each starts relative to its base, and how it is thrown. */
  cubes: { x: number; y: number; vx: number; vy: number; spin: number; s: number }[];
}

function dice(cols: number, rows: number, w: number, h: number, size: number, seed: number): Target['cubes'] {
  const out: Target['cubes'] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const n = Math.sin((row * 7 + col * 3 + seed) * 12.9898) * 43758.5453;
      const r = n - Math.floor(n);
      const cx = (col + 0.5) / cols - 0.5;
      out.push({
        x: cx * w,
        y: -((row + 0.5) / rows) * h,
        vx: cx * 90 + (r - 0.5) * 40,
        vy: -30 - 60 * r - 20 * row,
        spin: (r - 0.5) * 160,
        s: size * (0.9 + 0.2 * r),
      });
    }
  }
  return out;
}

const TARGETS: readonly Target[] = [
  { kind: 'boulder', grid: 'p32RockGrid', cube: 'p32CubeStone', x: -104, y: -16.4 * 1.55, s: 1.55, cubes: dice(3, 3, 52, 56, 1.3, 1) },
  { kind: 'strawDummy', grid: 'p32StrawGrid', cube: 'p32CubeStraw', x: -54, y: 0, s: 1.3, cubes: dice(2, 3, 22, 50, 0.95, 2) },
  { kind: 'sackDummy', grid: 'p32SackGrid', cube: 'p32CubeStraw', x: 58, y: -26, s: 1.2, cubes: dice(2, 3, 26, 64, 0.95, 3) },
  { kind: 'boulder', grid: 'p32RockGrid', cube: 'p32CubeStone', x: 108, y: -16.4 * 1.75, s: 1.75, cubes: dice(3, 3, 60, 64, 1.45, 4) },
];
/** Which big cut lands on which target, and the angle it comes in at. */
const BIG_ORDER = [3, 1, 2, 0] as const;
const BIG_ANGLE = [-24, 30, -36, 18] as const;
const BIG_NAMES = ['big0', 'big1', 'big2', 'big3'] as const;

const SHR = { reach: 0, seal: 0, look: 0, marks: 0, domain: 0, cutting: 0, hold: 0, yawn: 0, drop: 0 };

function shrineBeats(q: number): typeof SHR {
  const ms = q * SHRINE_MS;
  SHR.reach = smoothstep(200, SEAL, ms);
  SHR.seal = smoothstep(SEAL - 60, SEAL, ms) * (1 - smoothstep(YAWN - 150, YAWN + 50, ms));
  SHR.look = bell(ms, 1_100, 1_350, 2_000, OPEN);
  SHR.marks = smoothstep(MARKS, MARKS + 350, ms) * (1 - smoothstep(CLOSE + 300, CLOSE + 700, ms));
  SHR.domain = smoothstep(OPEN, OPEN + 600, ms) * (1 - smoothstep(CLOSE, CLOSE + 700, ms));
  SHR.cutting = smoothstep(FINE, FINE + 200, ms) * (1 - smoothstep(BIG[3] + 80, BIG[3] + 160, ms));
  SHR.hold = bell(ms, BIG[3] + 100, BIG[3] + 160, FALL - 40, FALL);
  SHR.yawn = bell(ms, YAWN, YAWN + 350, 7_550, 7_850);
  SHR.drop = smoothstep(YAWN - 150, YAWN + 100, ms);
  return SHR;
}

/** The camera for the shrine: medium on the seal, in on the eyes, cut wide for the domain, medium for the yawn. */
function shrineView(ms: number): typeof VIEW {
  VIEW.zoom = lerp(1.2, 1.32, smoothstep(0, SEAL, ms));
  VIEW.x = 0;
  VIEW.tilt = 0;
  // In on the eyes as the marks open.
  const tight = smoothstep(1_150, 1_450, ms);
  VIEW.zoom = lerp(VIEW.zoom, 1.45 + 0.05 * smoothstep(1_450, OPEN, ms), tight);
  // The domain: a hard cut to a wide shot behind the toll's white flash, with a slow creep in while it cuts.
  if (ms >= OPEN) {
    VIEW.zoom = lerp(0.48, 0.52, smoothstep(OPEN, FALL, ms));
    VIEW.x = 2;
    VIEW.tilt = -3 * smoothstep(FINE, BIG[0], ms) * (1 - smoothstep(FALL, FALL + 400, ms));
  }
  // The held beat before it all falls: a little closer.
  VIEW.zoom += 0.03 * bell(ms, BIG[3] + 100, BIG[3] + 200, FALL, FALL + 100);
  // The yawn: back in to a medium shot, the cubes still in view.
  if (ms >= YAWN - 300) {
    const m = smoothstep(YAWN - 300, YAWN + 200, ms);
    VIEW.zoom = lerp(VIEW.zoom, 0.82, m);
    VIEW.x = lerp(VIEW.x, 0, m);
  }
  return VIEW;
}

/**
 * The shrine that opens with no walls. Calm, half-lidded and smirking, it
 * brings its hands together into a seal shaped like a little shrine. Close
 * on its eyes: they go red, and small slit eyes open under them. A cut wide:
 * the domain opens with a toll and no walls at all: a dark red sky over a
 * sheet of dark water, and behind it a looming shrine with horns and a
 * toothed maw. Thin white cuts flicker everywhere, the ground is scored,
 * then four big cuts land, one on each boulder and dummy in range. A held
 * beat: they still stand. Then each falls apart into neat cubes that tumble
 * and settle. The domain closes, the cubes lie there, and it yawns, bored.
 */
const slicingShrineDomain: SuperpowerDef = {
  title: 'Slicing Shrine Domain',
  costume: { body: 'kimono' },
  ms: SHRINE_MS,
  pose(p, { q, k }) {
    const b = shrineBeats(q);
    const ms = q * SHRINE_MS;
    // Calm all through: half-lidded, chin a touch up, looking down its nose at the world.
    blend(p, halfLid, (1 - b.yawn) * k);
    p.slant -= 6 * b.seal * (1 - b.yawn) * k;
    p.lid = Math.max(p.lid, 0.5 * b.seal * (1 - b.yawn) * k);
    p.rot -= 3 * b.seal * (1 - b.yawn) * k;
    p.gazeX = lerp(p.gazeX, 0.05, b.seal * k);
    p.gazeY = lerp(p.gazeY, 0.1, b.seal * k);
    // The look as the marks open: eyes straight out at us, a slow breath.
    blend(p, fierce, b.look * 0.6 * k);
    p.y -= 0.5 * Math.sin(ms / 400) * b.domain * k;
    // The cuts land: it does not even blink. The fall: the faintest flinch of a smile.
    p.blush *= 1 - b.marks * k;
    // The yawn: stretched tall, eyes squeezed, a little tip back.
    blend(p, squeeze, b.yawn * k);
    p.stretch += 0.05 * b.yawn * k;
    p.rot += 6 * b.yawn * k;
    p.y -= 1.4 * b.yawn * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = shrineBeats(q);
    const ms = q * SHRINE_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = shrineView(ms);
    kit.camera(view.zoom, view.x, 0, view.tilt);
    if (kit.once('domainCut', sq(OPEN))) kit.cut();
    const gone = 1 - smoothstep(7_700, 7_980, ms);

    // The toll: a white-out for a blink, which the cut to the wide shot hides behind.
    // It shrinks away to the middle as it goes, so it never hangs as a grey haze on the dark theme.
    const whiteout = bell(ms, OPEN - 30, OPEN, OPEN + 30, OPEN + 110);
    if (whiteout > 0.01) kit.front('veilWhite', -bx, -40 - by, 0, 2.2 * (0.3 + 0.7 * whiteout), 0.85 * whiteout);
    kit.flash(whiteout);

    // The domain: a dark red sky, the flooded ground, the shrine looming behind.
    if (b.domain > 0.01) {
      const d = b.domain;
      kit.back('p32RedSky', -bx, -40 - by, 0, 1, d);
      kit.back('p32ShrineGlow', -8 - bx, GROUND - by, 0, 1.6 + 0.03 * Math.sin(e / 300), 0.7 * d * (0.85 + 0.15 * Math.sin(e / 160)));
      const rise = smoothstep(OPEN, OPEN + 700, ms);
      kit.back('p32Shrine', -8 - bx, GROUND - by, 0, 1.55 * lerp(0.9, 1, rise), d * rise);
      kit.back('p32Flood', -bx, GROUND - by, 0, 1, d);
      const scored = smoothstep(FINE + 300, BIG[0], ms);
      const scored2 = smoothstep(BIG[0], FALL + 300, ms);
      if (scored > 0.01) kit.back('p32ScoresA', -bx, GROUND - by, 0, 1, scored * Math.max(d, gone * smoothstep(CLOSE, CLOSE + 700, ms)));
      if (scored2 > 0.01) kit.back('p32ScoresB', -bx, GROUND - by, 0, 1, scored2 * Math.max(d, gone * smoothstep(CLOSE, CLOSE + 700, ms)));
    }
    // The scoring stays after the domain closes: the ground is cut.
    if (ms > CLOSE + 300) {
      const stay = gone * smoothstep(CLOSE + 300, CLOSE + 700, ms);
      kit.back('p32ScoresA', -bx, GROUND - by, 0, 1, 0.7 * stay);
      kit.back('p32ScoresB', -bx, GROUND - by, 0, 1, 0.7 * stay);
    }
    if (kit.once('toll', sq(OPEN))) {
      kit.jolt(3);
      kit.shout('ゴォォン', -64, -120, -6, 'fxRed', 1.8, 1_400);
      kit.spawn({ kind: 'p32Ripple', life: 1_100, x: 0, y: GROUND - 2 - by, scale0: 0.4, scale1: 5 });
    }
    if (kit.once('ripple2', sq(OPEN + 350))) kit.spawn({ kind: 'p32Ripple', life: 1_000, x: 0, y: GROUND - 2 - by, scale0: 0.4, scale1: 4 });

    // The hands: in from its sides, then pressed together into the seal at its chest.
    if (b.seal < 0.5 && ms < YAWN) {
      const t = b.reach;
      kit.front('hand', lerp(-24, -6, t), lerp(14, 16, t) - 4 * Math.sin(t * Math.PI), 0, 1.05, 1);
      kit.front('hand', lerp(24, 6, t), lerp(14, 16, t) - 4 * Math.sin(t * Math.PI), 0, 1.05, 1);
    }
    if (b.seal > 0.01) {
      const pop = 1 + 0.12 * bell(ms, SEAL, SEAL + 40, SEAL + 80, SEAL + 220);
      const glow = Math.max(bell(ms, SEAL, SEAL + 60, SEAL + 200, SEAL + 700), 0.6 * b.domain);
      const at = onBody(kit, 0, 22.5);
      if (glow > 0.01) kit.front('p32SealGlow', at.x, at.y - 4, 0, 0.9 + 0.1 * Math.sin(e / 120), glow);
      kit.front('p32ShrineSeal', at.x, at.y, kit.body.rot, 0.82 * pop, 1);
    }
    if (kit.once('seal', sq(SEAL))) kit.spawn({ kind: 'glint', life: 300, x: 0, y: -2, scale0: 0.6, scale1: 1.4, spin: 160 });

    // The marks under its eyes, and the eyes gone red.
    if (b.marks > 0.01) {
      const open = ms > MARKS + 250;
      for (const eye of kit.body.eyes) {
        const at = onBody(kit, 0, 12.6);
        kit.front(open ? 'p32UnderOpen' : 'p32UnderShut', eye.x + at.x, eye.y + at.y, kit.body.rot, 0.95, b.marks);
      }
      if (ms > MARKS + 120 && ms < CLOSE + 500) kit.eyes('fxRed');
    }
    if (kit.once('marks', sq(MARKS + 250))) kit.shout('ギロッ', 30, -36, 8, 'fxRed', 0.9, 700);

    // The fine cuts: thin white slashes flickering all over the wide shot.
    if (b.cutting > 0.05 && kit.every(lerp(60, 22, b.cutting), 'fine')) {
      for (let i = 0; i < 3; i++) {
        kit.spawn({
          kind: 'p32SlashFine',
          life: 110 + 90 * kit.random(),
          x: -150 + 300 * kit.random() - bx,
          y: -200 + 220 * kit.random() - by,
          rot0: -70 + 140 * kit.random(),
          scale0: 0.9 + 1.1 * kit.random(),
          scale1: 1.6 + 1.2 * kit.random(),
        });
      }
    }
    // Sparks where the fine cuts nick the targets.
    if (b.cutting > 0.3 && kit.every(110, 'nick')) {
      const tg = TARGETS[Math.floor(kit.random() * TARGETS.length)] ?? TARGETS[0]!;
      kit.spawn({ kind: 'spark', life: 180, x: tg.x - bx + 20 * (kit.random() - 0.5), y: GROUND - 10 - 40 * kit.random() * tg.s - by, scale0: 0.6, scale1: 1.1, spin: 300 });
    }
    if (kit.once('fine', sq(FINE + 100))) kit.shout('シャシャシャッ', 70, -130, 6, 'paper', 1.3, 1_200);

    // The targets: whole, nicked, diced (cut lines on them), then fallen to cubes.
    for (let i = 0; i < TARGETS.length; i++) {
      const tg = TARGETS[i]!;
      const cutAt = BIG[BIG_ORDER.indexOf(i as 0 | 1 | 2 | 3)] ?? BIG[0];
      const tx = tg.x - bx;
      const tremble = (0.5 * b.cutting + 1.4 * bell(ms, cutAt, cutAt + 20, cutAt + 120, cutAt + 260)) * Math.sin(e / 13 + i);
      if (ms < OPEN) continue;
      if (ms < FALL) {
        kit.front(tg.kind, tx + tremble, GROUND + tg.y - by, 0, tg.s, smoothstep(OPEN, OPEN + 300, ms));
        if (ms >= cutAt) kit.front(tg.grid, tx + tremble, GROUND + tg.y - by, 0, tg.s, smoothstep(cutAt, cutAt + 60, ms));
      } else {
        const t = (ms - FALL) / 1_000;
        for (const c of tg.cubes) {
          const half = 5 * c.s;
          tossAt(t, { x: c.x * tg.s * 0.62, y: c.y, vx: c.vx, vy: c.vy, gravity: 620, floor: -half, bounce: 0.28, grip: 0.45, spin: c.spin }, FLIGHT);
          const rot = FLIGHT.resting ? 0 : FLIGHT.rot;
          kit.front(tg.cube, tx + FLIGHT.x, GROUND + FLIGHT.y - by, rot, c.s * gone, 1);
        }
      }
    }

    // The big cuts: one great crescent across each target, an impact frame, a jolt.
    for (let n = 0; n < 4; n++) {
      const at = BIG[n] ?? BIG[0];
      const tg = TARGETS[BIG_ORDER[n] ?? 0]!;
      const show = bell(ms, at - 10, at, at + 90, at + 200);
      if (show > 0.01) kit.front('p32SlashBig', tg.x - bx, GROUND - 24 * tg.s - by, BIG_ANGLE[n] ?? 0, 1.5 * tg.s, show, 0.7 + 0.6 * smoothstep(at - 10, at + 50, ms));
      if (kit.once(BIG_NAMES[n] ?? 'big', sq(at))) {
        kit.jolt(4);
        kit.shout('ザンッ', tg.x - bx + (n % 2 === 0 ? -20 : 10), -110 + 14 * n, n % 2 === 0 ? -10 : 10, 'fxWhite', 1.6, 700);
        for (let j = 0; j < 3; j++) {
          kit.spawn({ kind: 'spark', life: 260, x: tg.x - bx, y: GROUND - 26 * tg.s - by, vx: 160 * (kit.random() - 0.5), vy: -100 * kit.random(), drag: 4, scale0: 1.2, scale1: 0.4, spin: 300 });
        }
      }
    }
    let hit = 0;
    for (const at of BIG) hit = Math.max(hit, bell(ms, at, at + 10, at + 30, at + 60));
    kit.flash(0.35 * hit);

    // They fall apart: a heavy rumble, dust off every pile.
    if (kit.once('fall', sq(FALL))) {
      kit.jolt(6);
      kit.shout('ガラガラッ', 30, -120, 8, 'paper', 1.7, 1_100);
    }
    if (kit.once('land', sq(FALL + 380))) {
      kit.jolt(3);
      for (const tg of TARGETS) {
        kit.spawn({ kind: 'dust', life: 900, x: tg.x - bx - 16, y: GROUND - 4 - by, vx: -30, vy: -8, scale0: 2, scale1: 5 });
        kit.spawn({ kind: 'dust', life: 900, x: tg.x - bx + 16, y: GROUND - 4 - by, vx: 30, vy: -8, scale0: 2, scale1: 5 });
      }
    }
    // The domain closes: one last toll, the water drains away.
    if (kit.once('closing', sq(CLOSE))) kit.shout('ゴォン…', -60, -110, -6, 'fxRed', 1.3, 1_000);

    // The yawn: one hand drifts up beside its mouth; a tear of boredom.
    if (b.drop > 0.01 && ms < 7_900) {
      kit.front('hand', lerp(-6, -20, b.drop), lerp(16, 15, b.drop), 0, 1.05, 1);
      kit.front('hand', lerp(6, 15, b.drop) - 3 * b.yawn, lerp(16, 9, b.yawn), 0, 1.05, 1);
    }
    if (kit.once('yawn', sq(YAWN + 150))) {
      kit.shout('ふわぁ…', 34, -40, 8, 'paper', 1.1, 1_000);
      kit.spawn({ kind: 'p32YawnLines', life: 600, x: 0, y: -34, scale0: 1, scale1: 1.3 });
    }
    if (kit.once('tear', sq(7_350))) kit.tear();

    const mouth: [number, number] | [number, number, number] | null =
      b.yawn > 0.15 ? [0.95 * b.yawn, 0] : b.seal > 0.3 || b.reach > 0.3 ? [0.04, 0.75, 0.9] : null;
    return { mouth, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The wheel that turns once for every blow.
// ─────────────────────────────────────────────────────────────────────────────

const WHEEL_MS = 8_200;
const wq = (ms: number): number => ms / WHEEL_MS;
/** The wheel over its head, relative to the body. */
const WHEEL = { x: 0, y: -58 };
/** Where blows land: its right side. */
const HIT_X = 21;
/** Where the attacks come from: far off to the right. */
const FROM_X = 230;

type Blow = 'beam' | 'fire' | 'glove';
interface Attack {
  kind: Blow;
  /** When it lands. */
  at: number;
  /** Whether it hurts (it has not adapted yet). */
  hurts: boolean;
  /** Height it comes in at. */
  y: number;
}
const ATTACKS: readonly Attack[] = [
  { kind: 'beam', at: 1_120, hurts: true, y: -4 },
  { kind: 'beam', at: 2_760, hurts: false, y: -6 },
  { kind: 'fire', at: 3_360, hurts: true, y: 4 },
  { kind: 'fire', at: 4_440, hurts: false, y: 0 },
  { kind: 'glove', at: 4_880, hurts: true, y: -6 },
  { kind: 'beam', at: 5_800, hurts: false, y: -14 },
  { kind: 'fire', at: 5_950, hurts: false, y: 8 },
  { kind: 'glove', at: 6_100, hurts: false, y: -2 },
];
const TRAVEL: Record<Blow, number> = { beam: 120, fire: 200, glove: 110 };
const ATTACK_NAMES = ATTACKS.map((_, i) => `attack${i}`);
/** The wheel turns: after each blow that hurt, and once more by itself at the end. */
const TURNS = [1_950, 4_020, 5_380, 7_500] as const;
const TURN_NAMES = ['turn0', 'turn1', 'turn2', 'turn3'] as const;
/** Where each hurt shows on the body, by the blow that made it. */
const SCORCH: Record<Blow, { x: number; y: number }> = { beam: { x: 13, y: -8 }, fire: { x: 9, y: 9 }, glove: { x: 15, y: -14 } };
const WIND = 6_450;
const PUNCH = 6_760;
const DUMMY_X = 178;

/** The first turn after `ms`: the one that heals a blow landed then. */
function healAt(ms: number): number {
  for (const t of TURNS) if (t > ms) return t;
  return WHEEL_MS;
}

/** How much a blow is still hurting, 0..1: from the hit until the wheel turns and heals it. */
function hurting(ms: number, a: Attack): number {
  if (!a.hurts) return 0;
  const heal = healAt(a.at);
  return smoothstep(a.at, a.at + 40, ms) * (1 - smoothstep(heal + 80, heal + 500, ms));
}

/** The wheel's angle: one notch of 45° at each turn, slammed round with an overshoot, a shudder before. */
function wheelAngle(ms: number): number {
  let angle = 0;
  for (const t of TURNS) {
    if (ms < t - 140) break;
    angle -= 3 * bell(ms, t - 140, t - 80, t - 30, t);
    const s = (ms - t - 110) / 1_000;
    angle += 45 * smoothstep(t, t + 110, ms) + (s > 0 ? 7 * Math.exp(-7 * s) * Math.sin(2 * Math.PI * 3.4 * s) : 0);
  }
  return angle;
}

const WHL = { guard: 0, hit: 0, hurt: 0, look: 0, smug: 0, wind: 0, lunge: 0, after: 0, puzzled: 0 };

function wheelBeats(q: number): typeof WHL {
  const ms = q * WHEEL_MS;
  WHL.guard = smoothstep(100, 500, ms) * (1 - smoothstep(WIND - 100, WIND, ms));
  let hit = 0;
  let hurt = 0;
  let smug = 0;
  for (const a of ATTACKS) {
    if (a.hurts) {
      hit = Math.max(hit, bell(ms, a.at, a.at + 30, a.at + 140, a.at + 420));
      hurt = Math.max(hurt, hurting(ms, a));
    } else {
      smug = Math.max(smug, bell(ms, a.at - 100, a.at, a.at + 300, a.at + 600));
    }
  }
  WHL.hit = hit;
  WHL.hurt = hurt;
  WHL.smug = smug;
  let look = 0;
  for (let i = 0; i < 3; i++) {
    const t = TURNS[i] ?? 0;
    look = Math.max(look, bell(ms, t - 250, t - 100, t + 250, t + 450));
  }
  WHL.look = look;
  WHL.wind = bell(ms, WIND, WIND + 220, PUNCH - 20, PUNCH);
  WHL.lunge = bell(ms, PUNCH - 20, PUNCH + 20, PUNCH + 200, PUNCH + 420);
  WHL.after = bell(ms, PUNCH + 300, PUNCH + 450, 7_250, 7_400);
  WHL.puzzled = smoothstep(7_380, 7_620, ms) * (1 - smoothstep(8_000, 8_180, ms));
  return WHL;
}

/** The camera for the wheel: medium-wide with room on the right, in on the wheel at each turn, wide for the punch. */
function wheelView(ms: number): typeof VIEW {
  VIEW.zoom = 0.74;
  VIEW.x = 46;
  VIEW.tilt = 0;
  // In on the wheel for its first turn only, so the turn is learnt; after that it stays put.
  const t = TURNS[0];
  const near = smoothstep(t - 450, t - 150, ms) * (1 - smoothstep(t + 400, t + 700, ms));
  VIEW.zoom = lerp(VIEW.zoom, 1.05, near);
  VIEW.x = lerp(VIEW.x, 4, near);
  // The punch: a cut wide to show the far end, a lean into the blow.
  if (ms >= WIND - 120 && ms < 7_200) {
    VIEW.zoom = lerp(0.53, 0.5, smoothstep(PUNCH, PUNCH + 300, ms));
    VIEW.x = 80;
    VIEW.tilt = 4 * bell(ms, PUNCH - 20, PUNCH, PUNCH + 200, PUNCH + 500);
  }
  // The end: medium on it and the wheel, both in frame.
  if (ms >= 7_250) {
    const m = smoothstep(7_200, 7_700, ms);
    VIEW.zoom = lerp(0.5, 0.98, m);
    VIEW.x = lerp(80, 0, m);
  }
  return VIEW;
}

/**
 * The wheel that turns once for every blow. A heavy gold wheel with eight
 * handles floats over its head, and a pale, muscular giant with folded
 * wings stands faint behind it. A blast of light comes in from off to the
 * right and hurts: knocked back, scorched. A held beat; the wheel turns one
 * notch with a heavy clunk, and the scorch steams away. The same blast again
 * glances off. Fire hurts; clunk; fire fizzles out against it. A punch hurts;
 * clunk. Then everything at once, and none of it lands. It winds up and
 * punches back, and the giant's great fist goes with it across the ground and
 * sends the dummy that was doing all this flying. The wheel turns once more,
 * by itself. It looks up at it, puzzled.
 */
const adaptingWheelTurn: SuperpowerDef = {
  title: 'Adapting Wheel Turn',
  costume: { body: 'schoolJacket' },
  ms: WHEEL_MS,
  pose(p, { q, e, k }) {
    const b = wheelBeats(q);
    const ms = q * WHEEL_MS;
    // On guard: level, steady, eyes on the right where the blows come from.
    blend(p, fierce, b.guard * 0.7 * k);
    p.gazeX = lerp(p.gazeX, 0.75, b.guard * k);
    // A blow that hurts: shoved left, head knocked back, eyes screwed shut.
    let shove = 0;
    for (const a of ATTACKS) {
      if (!a.hurts || ms < a.at) continue;
      const s = (ms - a.at) / 1_000;
      shove = Math.max(shove, (a.kind === 'glove' ? 10 : 7) * springAt(s, 2.4, 7) * (1 - smoothstep(a.at + 500, a.at + 700, ms)));
    }
    p.x -= shove * k;
    p.rot -= 1.3 * shove * k;
    blend(p, squeeze, b.hit * k);
    // Hurting: a slump and a shiver, eyes pained.
    blend(p, sad, b.hurt * (1 - b.hit) * 0.6 * k);
    p.y += 1.6 * b.hurt * k;
    p.x += 0.5 * Math.sin(e / 23) * b.hurt * k;
    // The wheel turns: eyes up at it.
    p.gazeY = lerp(p.gazeY, -0.9, b.look * k);
    p.gazeX = lerp(p.gazeX, 0, b.look * k);
    // Blows that no longer land: it does not even blink. Half-lidded.
    blend(p, halfLid, b.smug * k);
    // The wind-up: drawn back and low. The punch: thrown into it, stretched long.
    p.x -= 5 * b.wind * k;
    p.rot -= 8 * b.wind * k;
    p.stretch -= 0.06 * b.wind * k;
    blend(p, fierce, b.wind * k);
    blend(p, wide, b.lunge * k);
    p.x += 12 * b.lunge * k;
    p.rot += 12 * b.lunge * k;
    p.stretch += 0.08 * bell(ms, PUNCH - 20, PUNCH, PUNCH + 60, PUNCH + 160) * k;
    // After: settles back with a wobble.
    p.rot += 3 * springAt((ms - PUNCH - 420) / 1_000, 3, 6) * b.after * k;
    // Puzzled: looking straight up at the wheel, head on one side.
    blend(p, round, b.puzzled * k);
    p.gazeY = lerp(p.gazeY, -1, b.puzzled * k);
    p.gazeX = lerp(p.gazeX, 0.1, b.puzzled * k);
    p.rot += 9 * b.puzzled * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = wheelBeats(q);
    const ms = q * WHEEL_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = wheelView(ms);
    kit.camera(view.zoom, view.x, 0, view.tilt);

    // The giant, faint and mostly hidden, standing behind it with its head behind the wheel.
    const flare = bell(ms, WIND, PUNCH, PUNCH + 250, PUNCH + 700);
    const ghost = 0.55 + 0.4 * flare + 0.05 * b.look;
    kit.back('p32Giant', -2 - 2 * b.lunge, GROUND - by + 2 * Math.sin(e / 500), 6 * b.lunge, 0.86, ghost);

    // The wheel: gold light behind it, flaring as it turns.
    let turning = 0;
    for (const t of TURNS) turning = Math.max(turning, bell(ms, t, t + 30, t + 150, t + 500));
    const angle = wheelAngle(ms);
    kit.back('p32WheelGlow', WHEEL.x, WHEEL.y, 0, 1 + 0.4 * turning, 0.45 + 0.55 * turning);
    kit.front('p32Wheel', WHEEL.x, WHEEL.y + 1.2 * Math.sin(e / 420), angle, 1.05, 1);
    for (let i = 0; i < TURNS.length; i++) {
      const t = TURNS[i] ?? 0;
      if (kit.once(TURN_NAMES[i] ?? 'turn', wq(t))) {
        const last = i === TURNS.length - 1;
        kit.jolt(last ? 2 : 4);
        kit.shout('ガコンッ', 30, WHEEL.y - 22, 8, 'fxGold', last ? 1.2 : 1.8, 900);
        kit.spawn({ kind: 'p32ClunkRing', life: 420, x: WHEEL.x, y: WHEEL.y, scale0: 0.8, scale1: 1.7 });
        kit.spawn({ kind: 'glint', life: 300, x: WHEEL.x + 22, y: WHEEL.y - 14, scale0: 0.6, scale1: 1.5, spin: 200 });
      }
    }

    // The hurts it is carrying: scorched where each blow landed; when the wheel turns, they steam away.
    for (const a of ATTACKS) {
      const h = hurting(ms, a);
      if (h < 0.01) continue;
      const at = SCORCH[a.kind];
      kit.front('p32Scorch', at.x, at.y, 0, 1.1, h);
      if (ms > healAt(a.at) + 60 && kit.every(90, `steam${a.at}`)) {
        kit.spawn({ kind: 'steamPuff', life: 600, x: at.x + 4 * (kit.random() - 0.5), y: at.y - 4, vy: -40, vx: 8, scale0: 0.4, scale1: 0.9 });
      }
    }
    if (b.hurt > 0.4 && b.hit < 0.2 && kit.every(260, 'smoke')) {
      kit.spawn({ kind: 'smokePuff', life: 700, x: 12, y: -8, vx: 6, vy: -24, scale0: 0.3, scale1: 0.7 });
    }

    // The blows, coming in from off to the right.
    for (let i = 0; i < ATTACKS.length; i++) {
      const a = ATTACKS[i]!;
      const travel = TRAVEL[a.kind];
      const start = a.at - travel;
      if (ms < start || ms > a.at + 700) continue;
      const fly = clamp((ms - start) / travel, 0, 1);
      const y = a.y;
      if (a.kind === 'beam') {
        const head = lerp(FROM_X, HIT_X, fly);
        const hold = a.hurts ? 280 : 200;
        const fade = 1 - smoothstep(a.at + hold - 80, a.at + hold, ms);
        if (fade > 0.01) {
          kit.front('p32Beam', head, y, 0, 1, fade, (FROM_X + 60 - head) / 100);
          kit.front('p32BeamHead', head, y, 0, 1 + 0.15 * Math.sin(e / 20), fade);
        }
        // Glancing off: the light bends away up and to the right.
        if (!a.hurts && ms > a.at) {
          const len = 140 * smoothstep(a.at, a.at + 80, ms);
          kit.front('p32Beam', HIT_X + 4, y, -48, 1, fade, len / 100);
        }
      } else if (a.kind === 'fire' && ms < a.at) {
        kit.front('p32Fireball', lerp(FROM_X, HIT_X + 4, fly), y - 6 * Math.sin(fly * Math.PI), 0, 1.3, 1);
      } else if (a.kind === 'glove') {
        // Flung in on its own; after the blow it drops away on an arc, tumbling, and fades (or bounces straight off).
        if (ms < a.at) {
          kit.front('p32Glove', lerp(FROM_X, HIT_X + 26, fly), y - 4 * Math.sin(fly * Math.PI), 0, 1.3, 1);
        } else {
          const t = Math.max(0, ms - a.at - (a.hurts ? 120 : 0)) / 1_000;
          tossAt(t, { x: HIT_X + 26, y, vx: a.hurts ? 70 : 150, vy: a.hurts ? -60 : -140, gravity: 700, floor: GROUND - 15 - by, bounce: 0.3, grip: 0.5, spin: a.hurts ? 200 : 420 }, FLIGHT);
          const fade = 1 - smoothstep(a.at + 350, a.at + 650, ms);
          if (fade > 0.01) kit.front('p32Glove', FLIGHT.x, FLIGHT.y, FLIGHT.rot, 1.3 * (0.85 + 0.15 * fade), fade);
        }
      }
      if (kit.once(ATTACK_NAMES[i] ?? 'attack', wq(a.at))) {
        if (a.hurts) {
          kit.jolt(a.kind === 'glove' ? 6 : 4);
          kit.shout(a.kind === 'beam' ? 'ぐっ!' : a.kind === 'fire' ? 'ボウッ' : 'ドゴッ', 40, -36 + y, 10, a.kind === 'fire' ? 'fxOrange' : 'paper', 1.4, 700);
          if (a.kind === 'fire') kit.spawn({ kind: 'fireballB', life: 380, x: HIT_X, y, scale0: 0.4, scale1: 0.9 });
          if (a.kind === 'glove') {
            for (let j = 0; j < 3; j++) kit.spawn({ kind: 'dizzyStar', life: 900, x: -10 + 10 * j, y: -32, vx: 16 * (j - 1), vy: -14, scale0: 1, scale1: 0.6, spin: 240 });
          }
          for (let j = 0; j < 4; j++) {
            kit.spawn({ kind: 'spark', life: 260, x: HIT_X, y, vx: 60 + 100 * kit.random(), vy: -80 + 160 * kit.random(), drag: 4, scale0: 1.2, scale1: 0.4, spin: 300 });
          }
        } else {
          kit.jolt(1.5);
          kit.spawn({ kind: 'p32Ricochet', life: 220, x: HIT_X + 4, y, scale0: 0.6, scale1: 1.3, spin: 120 });
          if (a.kind === 'fire') {
            kit.spawn({ kind: 'smokePuff', life: 700, x: HIT_X + 6, y, vx: 30, vy: -30, scale0: 0.6, scale1: 1.4 });
            kit.spawn({ kind: 'steamPuff', life: 600, x: HIT_X + 10, y: y - 4, vx: 40, vy: -40, scale0: 0.5, scale1: 1.1 });
          }
          if (i < 5) kit.shout(a.kind === 'fire' ? 'シュウ…' : 'キンッ', 44, -30 + y, 8, 'fxCyan', 1.2, 600);
        }
      }
    }
    if (kit.once('barrage', wq(6_100))) kit.shout('キキキンッ', 40, -60, 8, 'fxCyan', 1.6, 800);
    let hitFlash = 0;
    for (const a of ATTACKS) if (a.hurts) hitFlash = Math.max(hitFlash, bell(ms, a.at, a.at + 8, a.at + 30, a.at + 60));
    kit.flash(0.5 * hitFlash);

    // Its hands: up on guard, flung about by the hurts; back for the wind-up, then the punch.
    const shoveHand = 6 * b.hit;
    if (ms < WIND) {
      kit.front('hand', -24 - shoveHand, 8 + 4 * b.hurt, 0, 1.05, 1);
      kit.front('hand', 24 - shoveHand, 4 + 4 * b.hurt, 0, 1.05, 1);
    } else if (ms < 7_900) {
      const back = smoothstep(WIND, WIND + 220, ms);
      const throwIt = smoothstep(PUNCH - 30, PUNCH + 30, ms);
      const home = smoothstep(PUNCH + 350, PUNCH + 650, ms);
      kit.front('hand', -26 + 4 * throwIt * (1 - home), 6, 0, 1.05, 1);
      const hx = lerp(lerp(lerp(24, -4, back), 40, throwIt), 24, home);
      const hy = lerp(lerp(4, -2, throwIt), 4, home);
      kit.front('hand', hx, hy, 0, 1.15, 1);
    }

    // The punch back: the giant's fist goes with it, the whole way across the ground.
    const dummyOn = smoothstep(WIND - 140, WIND - 100, ms) * (1 - smoothstep(7_150, 7_400, ms));
    if (dummyOn > 0.01) {
      if (ms < PUNCH + 90) {
        kit.front('sackDummy', DUMMY_X - bx + 0.8 * Math.sin(e / 30) * b.wind, -by, 0, 1.25, dummyOn);
      } else {
        const t = (ms - PUNCH - 90) / 1_000;
        tossAt(t, { x: 0, y: 0, vx: 340, vy: -300, gravity: 700, floor: 0, bounce: 0.35, grip: 0.6, spin: 520 }, FLIGHT);
        kit.front('sackDummy', DUMMY_X - bx + FLIGHT.x, -by + FLIGHT.y, FLIGHT.resting ? 90 : FLIGHT.rot, 1.25, dummyOn);
      }
    }
    const reach = smoothstep(PUNCH - 20, PUNCH + 90, ms);
    const fist = bell(ms, PUNCH - 20, PUNCH, PUNCH + 260, PUNCH + 520);
    if (fist > 0.01) {
      const fx = lerp(30, DUMMY_X - 34, reach);
      const from = -10;
      kit.front('p32GiantArm', fx - 20 - bx, -8 - by, 0, 1.15, fist, Math.max(0.2, (fx - 20 - from) / 115));
      kit.front('p32GiantFist', fx - bx, -8 - by, 0, 1.25, fist);
      if (reach > 0.95) kit.front('p32FistGlow', DUMMY_X - 20 - bx, -10 - by, 0, 1 + 0.3 * fist, fist);
    }
    kit.flash(0.8 * bell(ms, PUNCH + 90, PUNCH + 96, PUNCH + 140, PUNCH + 170));
    if (kit.once('wind', wq(WIND + 100))) kit.shout('ゴゴゴ', -40, -70, -8, 'paper', 1.4, 800);
    if (kit.once('punch', wq(PUNCH + 90))) {
      kit.jolt(9);
      kit.shout('ドォンッ!!', DUMMY_X - 40 - bx, -110, 8, 'fxGold', 2.6, 800);
      kit.spawn({ kind: 'p32SoftRing', life: 480, x: DUMMY_X - 20 - bx, y: -12 - by, scale0: 0.6, scale1: 2.6 });
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'pebble', life: 1_100, x: DUMMY_X - bx + 20 * (kit.random() - 0.5), y: GROUND - 4 - by, vx: 60 + 160 * kit.random(), vy: -140 - 140 * kit.random(), gravity: 600, floor: GROUND - by, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.2 + 0.8 * kit.random(), scale1: 1 });
      }
      kit.spawn({ kind: 'dust', life: 800, x: DUMMY_X - bx, y: GROUND - 6 - by, vx: 60, scale0: 2, scale1: 5 });
    }
    // Speed lines behind the fist as it flies.
    if (fist > 0.3 && reach < 1 && kit.every(30, 'fistLines')) {
      kit.spawn({ kind: 'streak', life: 160, x: lerp(20, DUMMY_X - 60, reach) - bx, y: -8 - by + 20 * (kit.random() - 0.5), vx: -200, scale0: 1.4, scale1: 0.6 });
    }

    // The end: it looks up at the wheel, puzzled.
    if (kit.once('huh', wq(7_700))) {
      kit.shout('?', 26, -44, 10, 'paper', 1.6, 700);
      kit.sweat();
    }

    const mouth: [number, number] | null =
      b.hit > 0.3 ? [0.5, 0] : b.hurt > 0.3 ? [0.14, 0] : b.lunge > 0.3 ? [0.8, 0.2] : b.wind > 0.3 ? [0.1, 0] : b.puzzled > 0.3 ? [0.22, 0] : b.smug > 0.3 ? [0.04, 0.6] : null;
    return { mouth, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The gambler's jackpot.
// ─────────────────────────────────────────────────────────────────────────────

const JACK_MS = 8_000;
const jq = (ms: number): number => ms / JACK_MS;
/** The reels' frame over its head, and its size. */
const REEL = { x: 0, y: -74, s: 1.15 };
const WINDOW_X = [-23, 0, 23] as const;
/** When each reel stops, and how long it takes to slow down before it does. */
const STOP = [2_250, 3_050, 4_700] as const;
const SLOW = [650, 650, 1_350] as const;
const STOP_NAMES = ['stop0', 'stop1', 'stop2'] as const;
/** What passes in a window before the seven: never a seven, so the seven only ever means a stop. */
const SYMBOLS: readonly SpriteKind[] = ['p32Bar', 'p32Cherry', 'p32Bell'];
const JACKPOT = STOP[2];
const HIT = 5_950;
const DARK = 6_950;
const STOPS = 7_650;
/** The machines round the walls, in the world. */
const CABINETS = [-94, 94] as const;

const JCK = { open: 0, watch: 0, pray: 0, win: 0, dance: 0, hit: 0, silent: 0, notice: 0 };

function jackBeats(q: number): typeof JCK {
  const ms = q * JACK_MS;
  JCK.open = smoothstep(0, 500, ms) * (1 - smoothstep(DARK, DARK + 30, ms));
  JCK.watch = smoothstep(300, 700, ms) * (1 - smoothstep(STOP[1] - 50, STOP[1] + 150, ms));
  JCK.pray = smoothstep(STOP[1] + 50, STOP[1] + 300, ms) * (1 - smoothstep(JACKPOT, JACKPOT + 60, ms));
  JCK.win = bell(ms, JACKPOT, JACKPOT + 40, JACKPOT + 300, JACKPOT + 450);
  JCK.dance = smoothstep(JACKPOT + 250, JACKPOT + 450, ms) * (1 - smoothstep(STOPS, STOPS + 120, ms));
  JCK.hit = bell(ms, HIT, HIT + 20, HIT + 120, HIT + 260);
  JCK.silent = smoothstep(DARK, DARK + 30, ms);
  JCK.notice = smoothstep(STOPS, STOPS + 150, ms);
  return JCK;
}

/** The dance's rhythm: about two sways a second. */
const sway = (ms: number): number => Math.sin(((ms - JACKPOT) / 1_000) * Math.PI * 2 * 1.1);

/** The camera for the jackpot: wide on the parlour, a slow push in on the last reel, wide for the win, then still. */
function jackView(ms: number): typeof VIEW {
  VIEW.zoom = lerp(0.62, 0.7, smoothstep(0, 2_000, ms));
  VIEW.x = 0;
  VIEW.tilt = 0;
  const reach = smoothstep(STOP[1] + 100, JACKPOT - 100, ms);
  VIEW.zoom = lerp(VIEW.zoom, 1.12, reach);
  VIEW.x = lerp(VIEW.x, 10, reach);
  if (ms >= JACKPOT) {
    VIEW.zoom = 0.6;
    VIEW.x = 0;
    VIEW.tilt = 3 * sway(ms) * smoothstep(JACKPOT + 400, JACKPOT + 800, ms) * (1 - smoothstep(DARK - 200, DARK, ms));
  }
  if (ms >= DARK) VIEW.zoom = 0.86;
  return VIEW;
}

/** Which symbol a reel shows and how far it has slid down, while it slows to a stop on seven. */
const REEL_AT = { kind: 'p32Seven' as SpriteKind, slide: 0, blur: true };
function reelAt(i: number, ms: number): typeof REEL_AT {
  const stop = STOP[i] ?? 0;
  const slow = SLOW[i] ?? 600;
  if (ms < stop - slow) {
    REEL_AT.blur = true;
    REEL_AT.slide = 0;
    return REEL_AT;
  }
  REEL_AT.blur = false;
  // Symbols left to pass: falls away quadratically, so it slows to a crawl and stops dead on the seven.
  const u = clamp((stop - ms) / slow, 0, 1);
  const left = (i === 2 ? 15 : 10) * u * u;
  const n = Math.floor(left);
  REEL_AT.kind = n === 0 ? 'p32Seven' : (SYMBOLS[n % SYMBOLS.length] ?? 'p32Bar');
  REEL_AT.slide = left - n;
  return REEL_AT;
}

/**
 * The gambler's jackpot. A gaudy parlour lights up round it: pink and green
 * machines, chasing bulbs, three reels spinning over its head. They slow; the
 * first stops on seven; the second on seven: the win line lights and it
 * clasps its hands and prays, sweating, while the last reel crawls round.
 * Seven. Jackpot: a flash, a fanfare, confetti, a green aura pouring off it,
 * and it dances, hands in the air, swaying. Something hits it mid-dance; it
 * heals at once and does not even notice. Then every light goes out, and it
 * keeps dancing in the silence for a second before it notices.
 */
const jackpotReelFever: SuperpowerDef = {
  title: 'Jackpot Reel Fever',
  costume: { body: 'tuxedo' },
  ms: JACK_MS,
  pose(p, { q, k }) {
    const b = jackBeats(q);
    const ms = q * JACK_MS;
    // Watching the reels: eyes up, keen.
    blend(p, wide, b.watch * 0.6 * k);
    p.gazeY = lerp(p.gazeY, -0.9, Math.max(b.watch, b.pray) * k);
    // Praying on the last reel: squashed small, trembling, eyes huge.
    blend(p, round, b.pray * k);
    p.stretch -= 0.05 * b.pray * k;
    p.x += 0.5 * Math.sin(ms / 18) * b.pray * k;
    // The win: thrown up tall.
    blend(p, wide, b.win * k);
    p.stretch += 0.1 * b.win * k;
    p.y -= 4 * b.win * k;
    // The dance: swaying side to side, bobbing on every beat, eyes shut with joy.
    const s = sway(ms);
    blend(p, happy, b.dance * (1 - b.notice) * k);
    p.x += 7 * s * b.dance * k;
    p.rot += 11 * s * b.dance * k;
    p.y -= 3 * Math.abs(Math.cos(((ms - JACKPOT) / 1_000) * Math.PI * 2 * 1.1)) * b.dance * k;
    p.blush = Math.max(p.blush, 0.6 * b.dance * k);
    // The hit: a jolt it shrugs off.
    p.x -= 4 * b.hit * k;
    // In the dark: it stops, and looks round.
    blend(p, halfLid, b.notice * k);
    p.gazeX = lerp(p.gazeX, Math.sin(ms / 160) * 0.8, b.notice * k);
    p.gazeY = lerp(p.gazeY, 0, b.notice * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = jackBeats(q);
    const ms = q * JACK_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = jackView(ms);
    kit.camera(view.zoom, view.x, 0, view.tilt);
    // The jackpot's impact frame hides a hard cut from the close-up to the wide shot.
    if (kit.once('jackCut', jq(JACKPOT))) kit.cut();
    const lit = b.open;
    const fever = smoothstep(JACKPOT, JACKPOT + 60, ms);

    // The parlour: soft neon light, machines round the walls, bulbs chasing overhead.
    if (lit > 0.01) {
      const pulse = 0.85 + 0.15 * Math.sin(e / (fever > 0.5 ? 60 : 200));
      kit.back('p32ParlourGlow', -bx, GROUND - 20 - by, 0, 1, lit * pulse);
      // The machines step back into the gloom while the camera is in close on the last reel.
      const close = smoothstep(STOP[1] + 100, STOP[1] + 500, ms) * (1 - smoothstep(JACKPOT - 40, JACKPOT, ms));
      for (let i = 0; i < CABINETS.length; i++) {
        const x = CABINETS[i] ?? 0;
        kit.back('p32Cabinet', x - bx, GROUND - by, 0, 1.3, lit * (1 - 0.85 * close));
      }
      const chase = Math.floor(e / (fever > 0.5 ? 70 : 180)) % 2 === 0;
      kit.back(chase ? 'p32BulbsA' : 'p32BulbsB', -bx, -150 - by, 0, 1, lit);
    }

    // The reels: the frame, the light it throws when it wins, and the three windows.
    if (lit > 0.01) {
      const win = bell(ms, JACKPOT, JACKPOT + 40, DARK - 300, DARK);
      if (win > 0.01) kit.back('p32ReelBlaze', REEL.x, REEL.y, 0, REEL.s * (1 + 0.1 * Math.sin(e / 50)), win);
      const shudder = 0.6 * Math.sin(e / 15) * b.pray;
      kit.front('p32ReelFrame', REEL.x + shudder, REEL.y, 0, REEL.s, lit);
      for (let i = 0; i < 3; i++) {
        const wx = REEL.x + shudder + (WINDOW_X[i] ?? 0) * REEL.s;
        const r = reelAt(i, ms);
        if (r.blur) {
          kit.front(Math.floor(e / 50 + i) % 2 === 0 ? 'p32ReelBlurA' : 'p32ReelBlurB', wx, REEL.y, 0, REEL.s, lit);
        } else {
          const stop = STOP[i] ?? 0;
          const land = ms >= stop ? 1.6 * springAt((ms - stop) / 1_000, 5, 9) : 0;
          // Flashing once it lands; flashing harder for the jackpot.
          const blink = ms >= JACKPOT && Math.floor(e / 90) % 2 === 0 ? 1.12 : 1;
          kit.front(r.kind, wx, REEL.y - 7 * REEL.s + r.slide * 7 * REEL.s + land, 0, 1.25 * REEL.s * blink, lit);
        }
      }
      // The reach: the win line glows red across the reels.
      const reach = smoothstep(STOP[1], STOP[1] + 60, ms) * (0.7 + 0.3 * Math.sin(e / 40));
      if (reach > 0.01) kit.front('p32WinLine', REEL.x, REEL.y, 0, REEL.s, reach * lit);
    }
    for (let i = 0; i < 3; i++) {
      if (kit.once(STOP_NAMES[i] ?? 'stop', jq(STOP[i] ?? 0))) {
        kit.spawn({ kind: 'glint', life: 300, x: REEL.x + (WINDOW_X[i] ?? 0) * REEL.s + 8, y: REEL.y - 12, scale0: 0.6, scale1: 1.4, spin: 200 });
        if (i < 2) kit.shout('カッ', REEL.x + (WINDOW_X[i] ?? 0) * REEL.s, REEL.y - 40, -6, 'paper', 1, 500);
      }
    }
    if (kit.once('spin', jq(400))) kit.shout('ジャラジャラ', -50, -40, -8, 'fxPink', 1.2, 1_200);
    if (kit.once('reach', jq(STOP[1] + 60))) {
      kit.jolt(2);
      kit.shout('リーチ!', 50, REEL.y - 36, 8, 'fxRed', 1.5, 1_300);
    }
    if (kit.once('sweat', jq(STOP[1] + 500))) kit.sweat();
    if (kit.once('gulp', jq(STOP[1] + 900))) kit.shout('ゴクリ', -34, -26, -8, 'paper', 0.9, 700);

    // Hands: up at its sides watching, clasped tight while it prays, flung up and waving in the dance.
    if (ms < STOPS + 300) {
      const s = sway(ms);
      const up = b.dance;
      const clasp = b.pray;
      const lx = lerp(lerp(-24, -4, clasp), -28 + 5 * s, up);
      const ly = lerp(lerp(10, 12, clasp), -34 + 7 * s, up);
      const rx = lerp(lerp(24, 4, clasp), 28 + 5 * s, up);
      const ry = lerp(lerp(10, 12, clasp), -34 - 7 * s, up);
      kit.front('hand', lx, ly + 0.5 * Math.sin(e / 18) * clasp, 0, 1.05, 1);
      kit.front('hand', rx, ry + 0.5 * Math.sin(e / 18) * clasp, 0, 1.05, 1);
    } else {
      const down = smoothstep(STOPS + 300, STOPS + 500, ms);
      kit.front('hand', lerp(-24, -22, down), lerp(-30, 14, down), 0, 1.05, 1);
      kit.front('hand', lerp(24, 22, down), lerp(-30, 14, down), 0, 1.05, 1);
    }

    // The jackpot: an impact frame, a fanfare, confetti thrown up that rains down and lies on the ground.
    kit.flash(0.8 * bell(ms, JACKPOT, JACKPOT + 8, JACKPOT + 40, JACKPOT + 80));
    if (kit.once('jackpot', jq(JACKPOT))) {
      kit.jolt(6);
      kit.shout('大当たり!!', -10, -132, -6, 'fxGold', 2.4, 1_600);
      kit.shout('パパパーン', 60, -100, 10, 'fxPink', 1.4, 1_200);
      kit.spawn({ kind: 'p32SoftRing', life: 500, x: REEL.x, y: REEL.y, scale0: 0.8, scale1: 3 });
      const pieces: readonly SpriteKind[] = ['confettiA', 'confettiB', 'confettiC', 'confettiD'];
      for (let i = 0; i < 28; i++) {
        kit.spawn({
          kind: pieces[i % 4] ?? 'confettiA',
          life: 2_300,
          x: REEL.x + 60 * (kit.random() - 0.5),
          y: REEL.y,
          vx: 260 * (kit.random() - 0.5),
          vy: -120 - 200 * kit.random(),
          gravity: 300,
          floor: GROUND - 1,
          bounce: 0.1,
          rot0: 360 * kit.random(),
          spin: 600 * kit.flip(),
          scale0: 1.4,
          scale1: 1.2,
        });
      }
    }
    // Coins of light popping off the machines while the fever lasts.
    if (fever > 0.5 && lit > 0.5 && kit.every(160, 'coins')) {
      const x = (CABINETS[Math.floor(kit.random() * CABINETS.length)] ?? 0) - bx;
      kit.spawn({ kind: 'glint', life: 500, x, y: GROUND - 60 - by, vx: 40 * (kit.random() - 0.5), vy: -60, gravity: 200, scale0: 0.8, scale1: 0.4, spin: 300 });
    }

    // The green aura: endless energy pouring off it.
    const aura = fever * lit;
    if (aura > 0.01) {
      kit.back(Math.floor(e / 90) % 2 === 0 ? 'p32GreenAura' : 'p32GreenAuraB', 0, -6, 0, 1.05 + 0.05 * Math.sin(e / 70), aura);
      kit.tint('fxGreen', 0.14 * aura);
      if (kit.every(140, 'auraSpark')) {
        kit.spawn({ kind: 'p32Heal', life: 600, x: -24 + 48 * kit.random(), y: 10 - 20 * kit.random(), vy: -50, scale0: 1, scale1: 0.4, spin: 200 });
      }
    }
    if (kit.once('fever', jq(JACKPOT + 600))) kit.shout('フィーバー!', -60, -60, -10, 'fxGreen', 1.5, 1_200);

    // A rock flung at it mid-dance: it lands, the dent heals in a blink, the dance goes on.
    if (ms > HIT - 200 && ms < HIT) {
      const u = (ms - HIT + 200) / 200;
      kit.front('pebble', lerp(-150, -22, u), lerp(-30, -6, u) - 20 * Math.sin(u * Math.PI), u * 720, 3, 1);
    }
    const dent = bell(ms, HIT, HIT + 20, HIT + 140, HIT + 320);
    if (dent > 0.01) kit.front('p32Scorch', -15, -4, 0, 1.1, dent);
    if (kit.once('hit', jq(HIT))) {
      kit.jolt(3);
      kit.shout('ゴッ', -50, -30, -10, 'paper', 1.3, 600);
      kit.tint('fxWhite', 0.3);
      kit.spawn({ kind: 'pebble', life: 1_800, x: -24, y: -6, vx: -80, vy: -160, gravity: 600, floor: GROUND - by, bounce: 0.4, spin: 400, scale0: 3, scale1: 3 });
    }
    if (kit.once('healed', jq(HIT + 160))) {
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'p32Heal', life: 500, x: -15 + 8 * (kit.random() - 0.5), y: -4 + 8 * (kit.random() - 0.5), vx: -40 * kit.random(), vy: -40, scale0: 1.3, scale1: 0.5, spin: 200 });
      kit.shout('ポンッ', -44, -50, -8, 'fxGreen', 1, 600);
    }

    // The lights go out. No sound, no lettering: just the dark, and it, still dancing.
    if (b.silent > 0.01) kit.back('p32LightsOut', -bx, -30 - by, 0, 1, 0.9 * b.silent);
    if (kit.once('notice', jq(STOPS + 250))) {
      kit.sweat();
      kit.shout('…', 30, -34, 8, 'paper', 1.2, 900);
    }

    const mouth: [number, number] | null =
      b.win > 0.3 ? [0.9, 0.3] : b.dance > 0.3 && b.notice < 0.3 ? [0.45, 1] : b.pray > 0.3 ? [0.1, 0] : b.watch > 0.3 ? [0.2, 0.4] : b.notice > 0.3 ? [0.06, 0] : null;
    return { mouth, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The giant spirit called up through a ring.
// ─────────────────────────────────────────────────────────────────────────────

const RING_MS = 8_000;
const rq = (ms: number): number => ms / RING_MS;
const CALL = 1_000;
const RISE = 1_300;
const WRAP = 2_600;
const ROAR = 3_650;
const LIFT = 4_450;
const SMASH = 4_760;
const SNUG = 5_350;
const SHRINK = 6_400;
const KISS = 7_400;
/** The giant: where its base stands in the world, and its size. */
const SPX = -18;
const SPS = 1.15;
/** Its shoulders, from its base, before scaling. */
const SHOULDER = { x: 46, y: -96 };
const DOLL_AT = 114;
/** Where the hand with the ring is held up, beside its face. */
const RING_HAND = { x: 17, y: -12 };

const RNG = { gentle: 0, raise: 0, rise: 0, wrap: 0, roar: 0, lift: 0, smash: 0, snug: 0, shrink: 0, kiss: 0 };

function ringBeats(q: number): typeof RNG {
  const ms = q * RING_MS;
  RNG.gentle = smoothstep(0, 400, ms) * (1 - smoothstep(7_800, 8_000, ms));
  RNG.raise = smoothstep(250, 800, ms) * (1 - smoothstep(RISE + 200, RISE + 600, ms));
  RNG.rise = smoothstep(RISE, RISE + 1_000, ms) * (1 - smoothstep(SHRINK, SHRINK + 600, ms));
  RNG.wrap = bell(ms, WRAP, WRAP + 450, ROAR - 100, ROAR + 150);
  RNG.roar = bell(ms, ROAR, ROAR + 150, LIFT - 100, LIFT + 100);
  RNG.lift = bell(ms, LIFT, LIFT + 260, SMASH - 10, SMASH);
  RNG.smash = bell(ms, SMASH - 10, SMASH + 20, SMASH + 300, SMASH + 560);
  RNG.snug = bell(ms, SNUG, SNUG + 400, SHRINK - 150, SHRINK + 100);
  RNG.shrink = smoothstep(SHRINK, SHRINK + 800, ms);
  RNG.kiss = bell(ms, KISS, KISS + 200, 7_700, 7_950);
  return RNG;
}

/** The camera: close on the ring, wide while the giant is out, close again for the kiss. */
function ringView(ms: number): typeof VIEW {
  // One slow pull out as the giant rises; one wide framing held right through it shrinking away; then in for the kiss.
  const wideShot = smoothstep(RISE - 250, RISE + 550, ms);
  const back = smoothstep(SHRINK + 700, SHRINK + 1_250, ms);
  VIEW.zoom = Math.exp(lerp(lerp(Math.log(1.25), Math.log(0.47), wideShot), Math.log(1), back));
  VIEW.x = lerp(lerp(6, 12, wideShot), 6, back);
  VIEW.tilt = 0;
  return VIEW;
}

/** Where one of the giant's shoulders is (`side` -1 left, 0 the neck, 1 right), from where its base is drawn. */
const SHOULDER_AT = { x: 0, y: 0 };
function shoulderAt(side: number, lean: number, scale: number, baseX: number, baseY: number): typeof SHOULDER_AT {
  const r = lean * DEG;
  const sx = side * SHOULDER.x * scale;
  const sy = SHOULDER.y * scale;
  SHOULDER_AT.x = baseX + sx * Math.cos(r) - sy * Math.sin(r);
  SHOULDER_AT.y = baseY + sx * Math.sin(r) + sy * Math.cos(r);
  return SHOULDER_AT;
}

/** Draw an arm from a shoulder to a point, its length fitted with a stretch. */
function armTo(kit: SuperKit, from: { x: number; y: number }, x: number, y: number, scale: number, opacity: number): void {
  const dx = x - from.x;
  const dy = y - from.y;
  const len = Math.hypot(dx, dy);
  kit.back('p32SpiritArm', from.x, from.y, Math.atan2(dy, dx) / DEG, 1.3 * scale, opacity, clamp(len / (130 * scale), 0.4, 2));
}

/**
 * The giant spirit called up through a ring. Calm and gentle, it raises one
 * hand: a small silver ring glints on it. A soft "come". Cut wide: dark mist
 * pools behind it and a giant rises out of it, many times its size: grey and
 * hunched, wild dark hair, one eye, a mouth packed with thin teeth, long arms
 * ending in claws. The arms come down and wrap round the little thing,
 * protective. Then its head turns to a straw dummy across the ground: it
 * roars, lifts one great claw, and smashes the dummy flat. It turns back and
 * snuggles in, cheek to cheek; hearts. Then it shrinks away, drawn back into
 * the ring, and the little thing kisses the ring. A small heart.
 */
const ringBoundGiantSpirit: SuperpowerDef = {
  title: 'Ring-Bound Giant Spirit',
  ms: RING_MS,
  pose(p, { q, e, k }) {
    const b = ringBeats(q);
    const ms = q * RING_MS;
    // Calm, gentle: soft half-closed eyes, a little smile.
    blend(p, halfLid, b.gentle * (1 - b.kiss) * 0.8 * k);
    p.slant += 6 * b.gentle * k;
    // Looking at the ring as it lifts it.
    p.gazeX = lerp(p.gazeX, 0.6, b.raise * k);
    p.gazeY = lerp(p.gazeY, -0.6, b.raise * k);
    // The giant rises: a look up and back at it.
    p.gazeX = lerp(p.gazeX, -0.5, b.rise * (1 - b.wrap) * (1 - b.roar) * (1 - b.snug) * k);
    p.gazeY = lerp(p.gazeY, -0.9, b.rise * (1 - b.wrap) * (1 - b.snug) * k);
    // Wrapped up: eyes shut, content, a little squeezed.
    blend(p, happy, Math.max(b.wrap, b.snug) * k);
    p.stretch -= 0.05 * b.wrap * k;
    // The roar and the smash: a glance across at the dummy.
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(b.roar, b.lift, b.smash) * k);
    p.gazeY = lerp(p.gazeY, 0, Math.max(b.roar, b.smash) * k);
    blend(p, wide, b.smash * 0.6 * k);
    // The snuggle: squashed and rubbed side to side, blushing.
    p.stretch -= 0.09 * b.snug * k;
    p.rot += 6 * Math.sin(ms / 140) * b.snug * k;
    p.x += 1.6 * Math.sin(ms / 140) * b.snug * k;
    p.blush = Math.max(p.blush, Math.max(b.snug, b.kiss) * k);
    // The kiss: eyes shut, leaning to the hand.
    blend(p, happy, b.kiss * k);
    p.rot += 6 * b.kiss * k;
    p.y -= 1.5 * b.kiss * k;
    p.y += 0.4 * Math.sin(e / 300) * b.gentle * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = ringBeats(q);
    const ms = q * RING_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = ringView(ms);
    kit.camera(view.zoom, view.x, 0, view.tilt);

    // The giant: it rises out of the mist behind, many times its size, leans in to snuggle, shrinks into the ring.
    const out = b.rise;
    const grow = smoothstep(RISE, RISE + 900, ms);
    const shrink = b.shrink;
    const ringX = RING_HAND.x - 2;
    const ringY = RING_HAND.y - 3;
    const scale = SPS * (1 - 0.14 * b.snug) * lerp(0.35, 1, grow) * (1 + 0.08 * springAt((ms - RISE - 900) / 1_000, 2, 5) * smoothstep(RISE + 850, RISE + 900, ms)) * (1 - shrink);
    const lean = 15 * b.snug + 3 * Math.sin(ms / 140) * b.snug - 6 * b.roar + 3 * b.lift;
    const baseX = lerp(SPX - bx + 4 * b.snug, ringX, shrink);
    const baseY = lerp(GROUND - by, ringY + 40 * (1 - shrink), shrink);
    if (out > 0.01 || (shrink > 0 && shrink < 1)) {
      // Drawn back into the ring by size alone: a fade would turn it a muddy grey.
      const o = smoothstep(RISE, RISE + 300, ms) * (1 - smoothstep(0.85, 1, shrink));
      kit.back('p32SpiritMist', SPX - bx, GROUND - by, 0, 1.4 + 0.2 * grow, o * (1 - shrink) * (0.85 + 0.15 * Math.sin(e / 200)));
      // Arms first (behind the body), then the body over them.
      const left = shoulderAt(-1, lean, scale, baseX, baseY);
      const lx = left.x;
      const ly = left.y;
      const right = shoulderAt(1, lean, scale, baseX, baseY);
      const rx = right.x;
      const ry = right.y;
      const hug = Math.max(b.wrap, b.snug);
      // Left arm: hanging down at its side, or round its left side when it hugs.
      armTo(kit, { x: lx, y: ly }, lerp(lx - 30 * scale, -30, hug * (1 - shrink)), lerp(ly + 80 * scale, 8, hug * (1 - shrink)), scale, o);
      // Right arm: round its right side when it hugs; up high, then slammed down on the dummy.
      let tx = lerp(rx + 26 * scale, 30, hug * (1 - shrink));
      let ty = lerp(ry + 84 * scale, 6, hug * (1 - shrink));
      tx = lerp(tx, rx + 50, b.lift);
      ty = lerp(ty, ry - 90, b.lift);
      const slam = smoothstep(SMASH - 90, SMASH, ms) * (1 - smoothstep(SMASH + 350, SMASH + 650, ms));
      tx = lerp(tx, DOLL_AT - bx, slam);
      ty = lerp(ty, GROUND - 14 - by, slam);
      armTo(kit, { x: rx, y: ry }, tx, ty, scale, o);
      kit.back('p32Spirit', baseX, baseY, lean, scale, o);
      if (b.roar > 0.05) kit.back('p32SpiritRoar', baseX, baseY, lean, scale, o * smoothstep(0.05, 0.3, b.roar));
      // The hands curled round it, in front.
      const cup = hug * (1 - shrink) * o;
      if (cup > 0.05) {
        kit.front('p32SpiritClaw', -33, 8 + 2 * Math.sin(ms / 140) * b.snug, 0, 0.95 * scale / SPS, cup);
        kit.front('p32SpiritClaw', 34, 6 - 2 * Math.sin(ms / 140) * b.snug, 0, 0.95 * scale / SPS, cup, -1);
      }
    }
    if (kit.once('rise', rq(RISE))) {
      kit.jolt(3);
      kit.shout('ズズズ…', -110, -90, -8, 'fxPurple', 1.6, 1_200);
    }
    if (out > 0.3 && ms < WRAP && kit.every(160, 'mist')) {
      kit.spawn({ kind: 'smokePuff', life: 900, x: SPX - bx + 120 * (kit.random() - 0.5), y: GROUND - 6 - by, vy: -20, vx: 30 * (kit.random() - 0.5), scale0: 1, scale1: 2.4 });
    }
    if (kit.once('hug', rq(WRAP + 400))) kit.shout('ギュッ', 40, -40, 8, 'paper', 1.2, 700);

    // The dummy across the ground, flattened by the claw.
    const dollOn = smoothstep(RISE, RISE + 300, ms) * (1 - smoothstep(SHRINK, SHRINK + 400, ms));
    if (dollOn > 0.01) {
      const flat = smoothstep(SMASH, SMASH + 60, ms);
      const wob = 8 * springAt((ms - SMASH - 60) / 1_000, 4, 7) * flat;
      kit.front('strawDummy', DOLL_AT - bx + 0.6 * Math.sin(e / 20) * b.roar, GROUND - by, -88 * flat + wob, 1.5, dollOn);
    }
    if (b.roar > 0.2) {
      kit.shake(1.2 * b.roar);
      if (kit.every(150, 'roarLines')) {
        const head = shoulderAt(0, lean, scale, baseX, baseY);
        kit.spawn({ kind: 'p32RoarLines', life: 400, x: head.x + 30, y: head.y - 26 * SPS, vx: 120, scale0: 1, scale1: 2.2 });
      }
    }
    if (kit.once('roar', rq(ROAR + 80))) kit.shout('ガアアアッ!!', 10, -170, 6, 'paper', 2.2, 1_000);
    kit.flash(0.7 * bell(ms, SMASH, SMASH + 8, SMASH + 50, SMASH + 90));
    if (kit.once('smash', rq(SMASH))) {
      kit.jolt(9);
      kit.shout('ドゴォッ!!', DOLL_AT - 30 - bx, -100, 8, 'paper', 2.4, 900);
      kit.spawn({ kind: 'p32SoftRing', life: 450, x: DOLL_AT - bx, y: GROUND - 8 - by, scale0: 0.6, scale1: 2.2 });
      kit.spawn({ kind: 'dust', life: 900, x: DOLL_AT - 20 - bx, y: GROUND - 4 - by, vx: -50, scale0: 2, scale1: 5 });
      kit.spawn({ kind: 'dust', life: 900, x: DOLL_AT + 20 - bx, y: GROUND - 4 - by, vx: 50, scale0: 2, scale1: 5 });
      for (let i = 0; i < 8; i++) {
        kit.spawn({ kind: 'p32Straw', life: 1_800, x: DOLL_AT - bx, y: GROUND - 20 - by, vx: 220 * (kit.random() - 0.5), vy: -120 - 120 * kit.random(), gravity: 500, floor: GROUND - 1 - by, bounce: 0.2, rot0: 360 * kit.random(), spin: 500 * kit.flip(), scale0: 1.6, scale1: 1.4 });
      }
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'pebble', life: 1_800, x: DOLL_AT - bx, y: GROUND - 4 - by, vx: 200 * (kit.random() - 0.5), vy: -100 - 100 * kit.random(), gravity: 600, floor: GROUND - by, bounce: 0.4, spin: 400, scale0: 1.4, scale1: 1.2 });
      }
    }

    // The snuggle: hearts.
    if (b.snug > 0.5 && kit.every(280, 'hearts') && kit.emotes.love) {
      kit.spawn({ kind: 'heart', life: 900, x: -10 + 20 * kit.random(), y: -34, vy: -30, scale0: 0.8, scale1: 1.2 });
    }
    if (kit.once('snug', rq(SNUG + 400))) kit.shout('スリスリ', 44, -50, 8, 'fxPink', 1.4, 1_000);

    // Shrinking back into the ring: wisps drawn in.
    if (shrink > 0.02 && shrink < 0.95 && kit.every(50, 'wisps')) {
      const a = kit.random() * Math.PI * 2;
      kit.spawn({ kind: 'p32Wisp', life: 260, x: ringX + 60 * Math.cos(a), y: ringY + 60 * Math.sin(a), vx: -220 * Math.cos(a), vy: -220 * Math.sin(a), rot0: (a / DEG) + 180, scale0: 1.4, scale1: 0.3 });
    }

    // The hand with the ring: raised beside its face; down while it is held; up again to be kissed.
    const up = Math.max(b.raise, smoothstep(SHRINK - 100, SHRINK + 300, ms) * (1 - smoothstep(7_800, 7_980, ms)));
    const toLips = smoothstep(KISS - 150, KISS + 150, ms) * (1 - smoothstep(7_700, 7_950, ms));
    let hx = lerp(23, RING_HAND.x, up);
    let hy = lerp(12, RING_HAND.y, up);
    hx = lerp(hx, 5, toLips);
    hy = lerp(hy, 8, toLips);
    kit.front('hand', hx, hy, 0, 1.05, 1);
    kit.front('p32Ring', hx - 2.5, hy - 3, -20, 1.1, 1);
    kit.front('hand', -23, 12, 0, 1.05, 1);
    if (kit.once('glint', rq(900))) kit.spawn({ kind: 'glint', life: 450, x: RING_HAND.x - 2, y: RING_HAND.y - 8, scale0: 0.6, scale1: 1.8, spin: 220 });
    if (kit.once('call', rq(CALL))) kit.shout('…来い', 34, -40, 6, 'paper', 0.95, 1_000);
    if (kit.once('back', rq(SHRINK + 560))) kit.spawn({ kind: 'glint', life: 450, x: ringX, y: ringY - 4, scale0: 0.6, scale1: 1.8, spin: 220 });
    if (kit.once('kiss', rq(KISS + 220))) {
      kit.shout('ちゅっ', 26, -30, 8, 'fxPink', 1, 800);
      kit.spawn({ kind: 'heart', life: 1_000, x: 10, y: 0, vy: -36, vx: 10, scale0: 0.5, scale1: 1.2 });
    }

    const mouth: [number, number] | null =
      b.kiss > 0.3 ? [0.12, 0] : b.snug > 0.3 || b.wrap > 0.3 ? [0.2, 1] : b.smash > 0.3 ? [0.4, 0] : b.gentle > 0.3 ? [0.04, 0.6] : null;
    return { mouth, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The blindfold lifted.
// ─────────────────────────────────────────────────────────────────────────────

const BLIND_MS = 8_200;
const bq = (ms: number): number => ms / BLIND_MS;
const HOOK = 1_150;
const LIFT_AT = 1_450;
const CLEAR = 2_950;
const OPEN_AT = 3_050;
const WIDE_AT = 4_100;
const POKE = 5_750;
const PEACE = 6_150;
const DOWN = 6_950;
const TRIP = 7_380;
const CAUGHT = 7_480;
const UP = 7_850;
/** Where things stop: just short of it, on its right. */
const STOP_X = 40;
/** The rocks thrown at it: when they set off, where from, and the height they stop at. */
const ROCKS = [
  { at: 4_250, y: -18, s: 0.55, kind: 'boulder' as SpriteKind, spin: 140 },
  { at: 4_450, y: 2, s: 2.6, kind: 'pebble' as SpriteKind, spin: -260 },
  { at: 4_600, y: -36, s: 2.2, kind: 'pebble' as SpriteKind, spin: 300 },
] as const;
const ROCK_FROM = 230;
const DROP_NAMES = ['drop0', 'drop1', 'drop2'] as const;
const HALT_NAMES = ['halt0', 'halt1', 'halt2'] as const;
const PUNCH_AT = 4_950;
const PEBBLE_X = 22;

/** How far a thing flung at it has got: fast at first, slower and slower as it nears, never arriving. */
function approach(ms: number, from: number, to: number, start: number): number {
  const t = Math.max(0, ms - start) / 1_000;
  return to + (from - to) * Math.exp(-5.2 * t);
}

const BLD = { cocky: 0, hook: 0, lift: 0, closed: 0, reveal: 0, dazzle: 0, watch: 0, poke: 0, peace: 0, down: 0, trip: 0, caught: 0, pop: 0 };

function blindBeats(q: number): typeof BLD {
  const ms = q * BLIND_MS;
  BLD.cocky = smoothstep(0, 400, ms) * (1 - smoothstep(HOOK, HOOK + 300, ms));
  BLD.hook = smoothstep(HOOK, HOOK + 300, ms) * (1 - smoothstep(OPEN_AT + 200, OPEN_AT + 600, ms));
  BLD.lift = smoothstep(LIFT_AT, CLEAR, ms);
  BLD.closed = 1 - smoothstep(OPEN_AT, OPEN_AT + 160, ms) + smoothstep(DOWN + 150, DOWN + 300, ms);
  BLD.reveal = bell(ms, OPEN_AT, OPEN_AT + 60, OPEN_AT + 300, OPEN_AT + 700);
  BLD.dazzle = smoothstep(OPEN_AT, OPEN_AT + 120, ms) * (1 - smoothstep(DOWN + 100, DOWN + 300, ms));
  BLD.watch = smoothstep(WIDE_AT, WIDE_AT + 300, ms) * (1 - smoothstep(PEACE - 100, PEACE + 100, ms));
  BLD.poke = bell(ms, POKE - 250, POKE - 40, POKE + 100, POKE + 300);
  BLD.peace = bell(ms, PEACE, PEACE + 200, DOWN - 150, DOWN);
  BLD.down = bell(ms, DOWN - 100, DOWN + 100, DOWN + 250, DOWN + 400);
  BLD.trip = bell(ms, TRIP, TRIP + 40, CAUGHT, CAUGHT + 1);
  BLD.caught = bell(ms, TRIP + 80, CAUGHT, UP - 30, UP + 120);
  BLD.pop = bell(ms, UP, UP + 60, UP + 140, 8_050);
  return BLD;
}

/** The camera: medium, then a slow push right in on the face, out wide for the stopped rocks, medium for the end. */
function blindView(ms: number): typeof VIEW {
  VIEW.zoom = lerp(1.1, 1.45, smoothstep(HOOK, CLEAR, ms));
  VIEW.x = 0;
  VIEW.tilt = 0;
  if (ms >= WIDE_AT - 300) {
    const out = smoothstep(WIDE_AT - 300, WIDE_AT + 450, ms);
    VIEW.zoom = lerp(VIEW.zoom, 0.62, out);
    VIEW.x = lerp(VIEW.x, 62, out);
  }
  if (ms >= PEACE - 250) {
    const m = smoothstep(PEACE - 250, PEACE + 250, ms);
    VIEW.zoom = lerp(VIEW.zoom, 1.02, m);
    VIEW.x = lerp(VIEW.x, 12, m);
  }
  return VIEW;
}

/**
 * The blindfold lifted. A black band across its eyes, spiky white hair
 * standing up over it, a cocky grin. Close up and slow: it hooks one finger
 * under the band and draws it up, and up; the hair falls loose over its
 * forehead; its eyes open: dazzling sky blue, long white lashes, twinkling.
 * A burst of wind and light, glitter everywhere. Wide: rocks are flung at it
 * and a dummy charges in with a punch; every one slows and slows and stops
 * just short of it, hanging in the air. It pokes one, and it drops. A peace
 * sign and a wink. It pulls the band back down, the hair springs up, the
 * rest drop, it saunters off, trips on a pebble, and stops in mid-fall an
 * inch off the ground. It pops back up as if nothing happened.
 */
const blindfoldLiftReveal: SuperpowerDef = {
  title: 'Blindfold Lift Reveal',
  costume: { body: 'schoolJacket' },
  ms: BLIND_MS,
  pose(p, { q, e, k }) {
    const b = blindBeats(q);
    const ms = q * BLIND_MS;
    // Behind the band its eyes are shut; a cocky lean.
    const shut = clamp(b.closed, 0, 1);
    p.open = lerp(p.open, 0, shut * k);
    p.dash = lerp(p.dash, 1, shut * k);
    p.rot += (-5 + 2 * Math.sin(e / 400)) * b.cocky * k;
    p.x -= 1.5 * b.cocky * k;
    // The lift: chin up a little, stillness.
    p.rot -= 3 * b.hook * k;
    p.stretch += 0.03 * b.lift * (1 - b.dazzle) * k;
    // The reveal: eyes wide open, straight out at us, a gust that rocks it.
    blend(p, wide, b.reveal * k);
    p.gazeX = lerp(p.gazeX, 0, b.dazzle * (1 - b.watch) * k);
    p.gazeY = lerp(p.gazeY, 0, b.dazzle * (1 - b.watch) * k);
    p.y -= 2 * b.reveal * k;
    p.stretch += 0.06 * b.reveal * k;
    // Watching the rocks stop: half-lidded, smug, eyes on the right.
    blend(p, halfLid, b.watch * 0.6 * k);
    p.gazeX = lerp(p.gazeX, 0.8, b.watch * k);
    // The poke: leaning in.
    p.x += 4 * b.poke * k;
    p.rot += 6 * b.poke * k;
    // The peace sign: a wink and a tilt.
    p.wink = Math.max(p.wink, b.peace * k);
    p.rot -= 7 * b.peace * k;
    // The band back down; then it walks off, trips, and hangs in mid-fall.
    const walk = smoothstep(DOWN + 300, TRIP, ms) * (1 - smoothstep(UP, UP + 300, ms));
    p.x += 9 * walk * k;
    p.rot += (8 * b.trip + 62 * smoothstep(TRIP, CAUGHT, ms) * (1 - smoothstep(UP, UP + 120, ms))) * k;
    p.y += 5 * smoothstep(TRIP, CAUGHT, ms) * (1 - smoothstep(UP, UP + 120, ms)) * k;
    p.y += 0.6 * Math.sin(e / 90) * b.caught * k;
    // Popped back up: a little bounce.
    p.stretch += 0.1 * b.pop * k;
    p.y -= 3 * b.pop * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = blindBeats(q);
    const ms = q * BLIND_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = blindView(ms);
    kit.camera(view.zoom, view.x, 0, view.tilt);
    const rot = kit.body.rot;
    const mid = eyesMid(kit);
    const cx = mid.x;
    const cy = mid.y + 2.5;

    // The band: across its eyes, drawn slowly up, bunched on its forehead, then pulled back down.
    const lifted = smoothstep(LIFT_AT, CLEAR, ms);
    // The finger hooked under it goes in first, so the band lies over its tip.
    if (b.hook > 0.01 && ms < OPEN_AT + 600) {
      const at = onBody(kit, 0, -11 * lifted * lifted);
      kit.front('p32Hook', lerp(23, cx + 2 + at.x, b.hook), lerp(12, cy + 9 + at.y, b.hook), rot, 1.1, 1);
    }
    const banded = ms < CLEAR || ms > DOWN + 150;
    if (banded) {
      const rise = ms < CLEAR ? -11 * lifted * lifted : -11 * (1 - smoothstep(DOWN - 100, DOWN + 150, ms));
      const at = onBody(kit, 0, rise);
      kit.front('p32Blindfold', cx + at.x, cy + at.y, rot, 1, 1);
    } else {
      kit.front('p32BlindfoldUp', cx, cy, rot, 1, 1);
    }

    // The hair: standing up over the band; fallen loose over its forehead once the band is off.
    const loose = smoothstep(CLEAR, CLEAR + 60, ms) * (1 - smoothstep(DOWN + 120, DOWN + 180, ms));
    const flop = 3 * springAt((ms - CLEAR - 60) / 1_000, 3, 5) * loose;
    const gust = 4 * b.reveal;
    if (loose < 0.5) {
      const spring = 2 * springAt((ms - DOWN - 180) / 1_000, 4, 6) * smoothstep(DOWN + 150, DOWN + 180, ms);
      kit.front('p32HairUp', cx, cy - 1 - spring, rot - 2 * Math.sin(e / 500), 0.86, 1);
    } else {
      kit.front('p32HairDown', cx, cy - 2.5 + flop, rot - gust + 2 * Math.sin(e / 250) * b.dazzle, 1, 1);
    }

    // The eyes: sky blue, lit, lashed, twinkling.
    if (b.dazzle > 0.01) {
      kit.eyes('fxCyan');
      kit.back('p32EyeGlow', cx, cy - 2.5, rot, 1 + 0.5 * b.reveal, 0.4 * b.dazzle + 0.6 * b.reveal);
      const [left, right] = kit.body.eyes;
      kit.front('p32Lashes', right.x, right.y, rot, 1, b.dazzle);
      kit.front('p32Lashes', left.x, left.y, rot, 1, b.dazzle, -1);
      const tw = 0.8 + 0.3 * Math.sin(e / 90);
      kit.front('p32EyeStar', right.x - 1.4, right.y - 4.4, rot + e / 20, tw, b.dazzle * (1 - b.peace));
      kit.front('p32EyeStar', left.x - 1.4, left.y - 4.4, rot + e / 20, tw, b.dazzle);
    }
    // The burst: a white frame, wind thrown out all round, glitter filling the air.
    kit.flash(0.6 * bell(ms, OPEN_AT, OPEN_AT + 10, OPEN_AT + 50, OPEN_AT + 90));
    if (kit.once('open', bq(OPEN_AT))) {
      kit.jolt(4);
      kit.shout('キラッ', 30, -44, 8, 'fxCyan', 1.6, 900);
      kit.spawn({ kind: 'p32SoftRingCyan', life: 420, x: cx, y: cy - 2, scale0: 0.5, scale1: 2.6 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.2;
        kit.spawn({ kind: 'p32Gust', life: 320, x: 34 * Math.cos(a), y: -4 + 30 * Math.sin(a), vx: 200 * Math.cos(a), vy: 170 * Math.sin(a), drag: 4, rot0: a / DEG + 90, scale0: 0.6, scale1: 0.9 });
      }
      for (let i = 0; i < 24; i++) {
        const a = kit.random() * Math.PI * 2;
        const v = 60 + 200 * kit.random();
        kit.spawn({ kind: i % 2 === 0 ? 'p32Glitter' : 'p32GlitterW', life: 1_400, x: cx + 30 * Math.cos(a), y: cy - 2 + 28 * Math.sin(a), vx: v * Math.cos(a), vy: v * Math.sin(a), drag: 2.4, gravity: 20, spin: 300 * kit.flip(), scale0: 1.4, scale1: 0.6 });
      }
    }
    if (b.dazzle > 0.3 && ms < WIDE_AT + 600 && kit.every(70, 'glitter')) {
      kit.spawn({ kind: kit.random() < 0.5 ? 'p32Glitter' : 'p32GlitterW', life: 900, x: -60 + 120 * kit.random(), y: -70 + 80 * kit.random(), vy: 12, drag: 1, spin: 200 * kit.flip(), scale0: 1.2, scale1: 0.4 });
    }
    if (kit.once('twinkle', bq(OPEN_AT + 600))) kit.shout('キラキラ', -46, -40, -8, 'fxCyan', 1.2, 900);

    // The rocks: flung in from the right, slower and slower, and they stop just short and hang.
    for (let i = 0; i < ROCKS.length; i++) {
      const r = ROCKS[i]!;
      if (ms < r.at) continue;
      const drop = i === 0 ? POKE : DOWN + 100 + 60 * i;
      let x: number;
      let y: number;
      let spin: number;
      if (ms < drop) {
        x = approach(ms, ROCK_FROM, STOP_X + 6 * i, r.at);
        const arc = Math.exp(-5.2 * ((ms - r.at) / 1_000));
        y = r.y - 30 * arc * (1 - arc) * 4 + 1.2 * Math.sin(e / 300 + i);
        spin = r.spin * (1 - Math.exp(-3 * ((ms - r.at) / 1_000))) / 3;
      } else {
        const at0 = approach(drop, ROCK_FROM, STOP_X + 6 * i, r.at);
        const t = (ms - drop) / 1_000;
        const size = r.kind === 'boulder' ? 16.4 * r.s : 2.6 * r.s;
        tossAt(t, { x: at0, y: r.y, vx: i === 0 ? 30 : 10, vy: i === 0 ? -40 : 0, gravity: 700, floor: GROUND - by - size, bounce: 0.35, grip: 0.5, spin: r.spin * 0.6 }, FLIGHT);
        x = FLIGHT.x;
        y = FLIGHT.y;
        spin = FLIGHT.resting ? 0 : FLIGHT.rot;
      }
      const gone = 1 - smoothstep(7_900, 8_150, ms);
      kit.front(r.kind, x, y, spin, r.s, gone);
      // The space bends where it stops.
      const halt = r.at + 450;
      if (ms > halt - 150 && ms < drop) kit.front('p32Stop', STOP_X - 10 + 6 * i, r.y, 0, 0.8 + 0.08 * Math.sin(e / 80 + i), 0.7 * smoothstep(halt - 150, halt, ms));
      if (kit.once(HALT_NAMES[i] ?? 'halt', bq(halt))) kit.spawn({ kind: 'p32Glitter', life: 400, x: STOP_X - 10 + 6 * i, y: r.y - 6, scale0: 1.4, scale1: 0.4, spin: 300 });
      if (kit.once(DROP_NAMES[i] ?? 'drop', bq(drop + 200))) kit.spawn({ kind: 'dust', life: 600, x, y: GROUND - 4 - by, scale0: 1.4, scale1: 3 });
    }

    // The dummy charging in with a punch, stopped dead an inch from its face.
    const dummyOn = smoothstep(PUNCH_AT - 300, PUNCH_AT - 200, ms) * (1 - smoothstep(7_900, 8_150, ms));
    if (dummyOn > 0.01) {
      const fallBack = smoothstep(DOWN + 200, DOWN + 450, ms);
      const dx = ms < PUNCH_AT - 200 ? ROCK_FROM : approach(ms, ROCK_FROM, 84, PUNCH_AT - 200);
      const lean = -14 * smoothstep(PUNCH_AT - 200, PUNCH_AT, ms) * (1 - fallBack) + 70 * fallBack;
      if (fallBack < 0.5) kit.front('p32GloveShort', dx - 30 - bx, -6 - by + 0.6 * Math.sin(e / 30), 0, 1.25, dummyOn);
      kit.front('sackDummy', dx - bx + 12 * fallBack, -by + 0.6 * Math.sin(e / 30), lean, 1.15, dummyOn);
      if (ms > PUNCH_AT + 250 && ms < DOWN + 200) kit.front('p32Stop', STOP_X + 18, -6, 0, 1, 0.6);
    }
    if (kit.once('fallBack', bq(DOWN + 450))) kit.jolt(3);

    // Hands: a hand on its hip; one finger hooking the band; the poke; the peace sign; the band pulled down.
    const lx = -24;
    const ly = 12;
    kit.front('hand', lx, ly, 0, 1.05, 1);
    if (b.hook > 0.01 && ms < OPEN_AT + 600) {
      // Drawn under the band, above.
    } else if (b.poke > 0.01) {
      kit.front('p32Hook', lerp(23, STOP_X - 2, b.poke), lerp(12, ROCKS[0].y + 6, b.poke), 80 * b.poke, 1.1, 1);
    } else if (b.peace > 0.01) {
      kit.front('p32Peace', lerp(23, 24, b.peace), lerp(12, -10, b.peace), 10 * b.peace, 1.15, 1);
    } else if (b.down > 0.01) {
      kit.front('p32Hook', lerp(23, cx + 2, b.down), lerp(12, cy - 8, b.down), rot, 1.1, 1);
    } else {
      kit.front('hand', 23, 12, 0, 1.05, 1);
    }
    if (kit.once('poke', bq(POKE))) kit.spawn({ kind: 'glint', life: 260, x: STOP_X - 4, y: ROCKS[0].y, scale0: 0.6, scale1: 1.2, spin: 200 });
    if (kit.once('peace', bq(PEACE + 200))) {
      kit.shout('キラン', 40, -30, 10, 'fxCyan', 1.3, 800);
      kit.spawn({ kind: 'p32Glitter', life: 600, x: 30, y: -24, scale0: 2, scale1: 0.5, spin: 300 });
    }

    // The pebble it trips on, and the inch of nothing it stops on.
    const pebbleOn = smoothstep(DOWN, DOWN + 200, ms) * (1 - smoothstep(7_900, 8_150, ms));
    if (pebbleOn > 0.01) kit.front('pebble', PEBBLE_X - bx, GROUND - 2 - by, 0, 1.6, pebbleOn);
    if (b.caught > 0.05) kit.front('p32Stop', 14, 22, 90, 1.1, 0.8 * b.caught);
    if (kit.once('caught', bq(CAUGHT))) kit.spawn({ kind: 'p32GlitterW', life: 500, x: 20, y: 18, scale0: 1.6, scale1: 0.4, spin: 300 });
    if (kit.once('popUp', bq(UP + 60))) {
      kit.shout('キラッ', -36, -36, -8, 'fxCyan', 1.2, 700);
      kit.spawn({ kind: 'p32Glitter', life: 500, x: -20, y: -20, scale0: 1.6, scale1: 0.4, spin: 300 });
    }

    const mouth: [number, number] | null =
      b.reveal > 0.3 ? [0.3, 0.6] : b.caught > 0.3 ? [0.2, 0] : b.cocky > 0.3 || b.watch > 0.3 || b.peace > 0.3 || b.pop > 0.3 ? [0.1, 1] : b.hook > 0.3 ? [0.04, 0.9] : null;
    return { mouth, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The needle of crimson light.
// ─────────────────────────────────────────────────────────────────────────────

const BLOOD_MS = 7_800;
const nq = (ms: number): number => ms / BLOOD_MS;
const CLASP_AT = 950;
const CHARGE = 1_250;
const HUM = 1_700;
const FIRE = 3_350;
const HEAD_MS = 90;
const SWEEP = 4_150;
const SWEEP_END = 4_450;
const BEAM_OFF = 4_650;
const BUDDY = 5_450;
const PAT = 6_250;
/** Where the clasped hands are, and where the needle leaves them. */
const CL = { x: 27, y: 0 };
const MUZZLE = { x: CL.x + 18, y: -1 };
const REACH = 360;
/** How far down the needle swings as it sweeps, in degrees. */
const SWING_TO = 4.2;
/** The boulders in a row across the ground: where each stands and its size. */
const ROW = [
  { x: 100, s: 1.5 },
  { x: 150, s: 1.35 },
  { x: 198, s: 1.2 },
] as const;
/** The height of each boulder's split line (where its top half sits on its base), in the world. */
const SPLIT_Y = ROW.map((r) => GROUND - 16.4 * r.s);

/** The needle's angle while it sweeps. */
const swingAt = (ms: number): number => SWING_TO * smoothstep(SWEEP, SWEEP_END, ms);

/** When the sweeping needle crosses each boulder's split line and cuts its top off. */
const CUT_AT = ROW.map((r, i) => {
  const want = Math.atan2((SPLIT_Y[i] ?? 0) - MUZZLE.y, r.x - MUZZLE.x) / DEG;
  for (let ms = SWEEP; ms <= SWEEP_END; ms += 5) if (swingAt(ms) >= want) return ms;
  return SWEEP_END;
});
const HOLE_NAMES = ['hole0', 'hole1', 'hole2'] as const;
const CUT_NAMES = ['cut0', 'cut1', 'cut2'] as const;
const LAND_NAMES = ['land0', 'land1', 'land2'] as const;

const BLD2 = { stern: 0, clasp: 0, charge: 0, hold: 0, fire: 0, beam: 0, release: 0, buddy: 0, pat: 0 };

function bloodBeats(q: number): typeof BLD2 {
  const ms = q * BLOOD_MS;
  BLD2.stern = smoothstep(0, 400, ms) * (1 - smoothstep(BEAM_OFF, BEAM_OFF + 300, ms));
  BLD2.clasp = smoothstep(500, CLASP_AT, ms) * (1 - smoothstep(BEAM_OFF + 50, BEAM_OFF + 350, ms));
  BLD2.charge = smoothstep(CHARGE, FIRE - 300, ms) * (1 - smoothstep(FIRE, FIRE + 20, ms));
  BLD2.hold = bell(ms, FIRE - 320, FIRE - 250, FIRE - 10, FIRE);
  BLD2.fire = bell(ms, FIRE, FIRE + 20, FIRE + 150, FIRE + 400);
  BLD2.beam = smoothstep(FIRE, FIRE + 20, ms) * (1 - smoothstep(BEAM_OFF - 60, BEAM_OFF, ms));
  BLD2.release = bell(ms, BEAM_OFF, BEAM_OFF + 200, BUDDY, BUDDY + 300);
  BLD2.buddy = smoothstep(BUDDY, BUDDY + 400, ms) * (1 - smoothstep(7_550, 7_780, ms));
  BLD2.pat = bell(ms, PAT - 200, PAT, 7_300, 7_550);
  return BLD2;
}

/** The camera: medium, close on the clasp for the charge, wide for the needle, medium for the little one. */
function bloodView(ms: number): typeof VIEW {
  const close = smoothstep(CHARGE - 200, CHARGE + 200, ms);
  VIEW.zoom = lerp(1.08, 1.4 + 0.06 * smoothstep(CHARGE, FIRE, ms), close);
  VIEW.x = lerp(4, 22, close);
  VIEW.tilt = 0;
  // A hard cut to the wide shot on the firing flash; then back over to it, and in on it for the little one.
  if (ms >= FIRE) {
    const home = smoothstep(BEAM_OFF + 100, BEAM_OFF + 700, ms);
    const near = smoothstep(BUDDY - 100, BUDDY + 600, ms);
    VIEW.zoom = Math.exp(lerp(lerp(Math.log(0.48), Math.log(0.62), home), Math.log(1), near));
    VIEW.x = lerp(lerp(92, 0, home), -14, near);
  }
  return VIEW;
}

/**
 * The needle of crimson light. A dark band across the bridge of its nose,
 * two spiky tufts of black hair. Stern, it presses its palms together, fingers
 * straight out at a row of boulders far across the ground. Close on the
 * hands: a tiny, dense, dark red orb gathers between them, ringed in red
 * light, threads of red drawn into it, humming, trembling. A held beat. Then
 * the needle: a thread-thin beam of crimson light across the whole wide shot
 * in a blink, punching a clean round hole through each boulder. It holds,
 * then sweeps down, and the tops of the boulders slide off and crash down.
 * It lets go, palms steaming. A tiny copy of itself hops up beside it; it
 * pats it on the head. The ultimate big brother.
 */
const crimsonNeedleBeam: SuperpowerDef = {
  title: 'Crimson Needle Beam',
  costume: { body: 'kimono' },
  ms: BLOOD_MS,
  pose(p, { q, e, k }) {
    const b = bloodBeats(q);
    const ms = q * BLOOD_MS;
    // Stern: brows down, lids low, eyes on the target to the right.
    blend(p, fierce, b.stern * k);
    blend(p, halfLid, b.stern * 0.5 * (1 - b.fire) * k);
    p.gazeX = lerp(p.gazeX, 0.85, b.stern * k);
    // The charge: hunched over the hands, trembling more and more.
    p.rot += 5 * b.charge * k;
    p.stretch -= 0.04 * b.charge * k;
    p.x += (0.3 + 0.9 * b.charge) * Math.sin(e / 19) * Math.max(b.charge, b.hold) * k;
    // The held beat: dead still, eyes narrowed to slits.
    p.lid = Math.max(p.lid, 0.55 * b.hold * k);
    // The release: eyes wide, kicked back by it, then braced.
    blend(p, wide, b.fire * k);
    p.x -= 4 * springAt((ms - FIRE) / 1_000, 3, 7) * smoothstep(FIRE, FIRE + 20, ms) * (1 - smoothstep(BEAM_OFF, BEAM_OFF + 200, ms)) * k;
    p.x += 0.4 * Math.sin(e / 15) * b.beam * k;
    // Letting go: a breath out, eyes shut.
    blend(p, happy, b.release * 0.4 * k);
    p.y += 1.2 * b.release * k;
    // The little one: a fond look down at it, a soft smile, a blush.
    blend(p, happy, b.pat * k);
    p.gazeX = lerp(p.gazeX, -0.8, b.buddy * k);
    p.gazeY = lerp(p.gazeY, 0.5, b.buddy * k);
    p.rot -= 6 * b.pat * k;
    p.blush = Math.max(p.blush, 0.8 * b.pat * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = bloodBeats(q);
    const ms = q * BLOOD_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = bloodView(ms);
    kit.camera(view.zoom, view.x, 0, view.tilt);
    if (kit.once('wideCut', nq(FIRE))) kit.cut();
    const rot = kit.body.rot;
    const mid = eyesMid(kit);
    const end = 1 - smoothstep(7_550, 7_780, ms);

    // Its look: the band across its nose, the spiky tufts.
    kit.front('p32NoseBand', mid.x, mid.y + 2.5, rot, 1, 1);
    kit.front('p32Tufts', mid.x, mid.y + 1, rot, 0.88, 1);

    // The boulders, in a row far across the ground: holed, then cut, the tops sliding off.
    const swing = swingAt(ms);
    for (let i = 0; i < ROW.length; i++) {
      const r = ROW[i]!;
      const x = r.x - bx;
      const split = (SPLIT_Y[i] ?? 0) - by;
      const shown = smoothstep(FIRE - 200, FIRE - 100, ms) * end;
      if (shown < 0.01) continue;
      const holeAt = FIRE + HEAD_MS * ((r.x - MUZZLE.x) / (REACH - MUZZLE.x));
      const cut = CUT_AT[i] ?? SWEEP_END;
      const shake = 1.2 * bell(ms, holeAt, holeAt + 20, holeAt + 80, holeAt + 200) * Math.sin(e / 12 + i);
      if (ms < cut + 120) {
        kit.front('boulder', x + shake, split, 0, r.s, shown);
        if (ms >= holeAt) kit.front('p32Hole', x + shake, MUZZLE.y - by, 0, r.s * 0.9, shown);
      } else {
        // A beat after the cut, the top slides off down the slope of the cut and crashes to the ground.
        const t = (ms - cut - 120) / 1_000;
        const lift = split - (GROUND - by);
        tossAt(t, { x: 0, y: 0, vx: 70 + 20 * i, vy: -30, gravity: 650, floor: -lift - 2, bounce: 0.2, grip: 0.4, spin: 80 }, FLIGHT);
        const tip = FLIGHT.resting ? 34 : Math.min(FLIGHT.rot, 34);
        kit.front('boulderBase', x, split, 0, r.s, shown);
        kit.front('boulderTop', x + FLIGHT.x, split + FLIGHT.y, swing + tip, r.s, shown);
        // The hole goes with the top.
        const a = (swing + tip) * DEG;
        const hy = MUZZLE.y - by - split;
        kit.front('p32Hole', x + FLIGHT.x - Math.sin(a) * hy, split + FLIGHT.y + Math.cos(a) * hy, 0, r.s * 0.9, shown * (1 - smoothstep(cut + 300, cut + 700, ms) * 0.5));
        if (kit.once(LAND_NAMES[i] ?? 'land', nq(cut + 500))) {
          kit.jolt(3);
          kit.spawn({ kind: 'dust', life: 700, x: x + 30, y: GROUND - 4 - by, vx: 30, scale0: 1.6, scale1: 4 });
          kit.spawn({ kind: 'pebble', life: 1_600, x: x + 30, y: GROUND - 6 - by, vx: 60, vy: -80, gravity: 600, floor: GROUND - by, bounce: 0.4, spin: 300, scale0: 1.2, scale1: 1 });
        }
      }
      if (kit.once(HOLE_NAMES[i] ?? 'hole', nq(holeAt))) {
        kit.jolt(1.5);
        kit.spawn({ kind: 'dust', life: 500, x: x + 14 * r.s, y: MUZZLE.y - by, vx: 90, scale0: 0.8, scale1: 2.4 });
        kit.spawn({ kind: 'spark', life: 220, x: x - 16 * r.s, y: MUZZLE.y - by, scale0: 1, scale1: 0.4, spin: 300 });
      }
      if (kit.once(CUT_NAMES[i] ?? 'cut', nq(cut))) kit.spawn({ kind: 'spark', life: 220, x, y: split, scale0: 1.2, scale1: 0.4, spin: 300 });
    }
    if (kit.once('pierce', nq(FIRE + HEAD_MS))) kit.shout('ズドドドッ', 140 - bx, -70, 8, 'fxRed', 2, 800);
    if (kit.once('slice', nq(SWEEP + 100))) kit.shout('スパッ', 160 - bx, -60, 8, 'paper', 1.8, 700);
    if (kit.once('crash', nq(SWEEP_END + 400))) kit.shout('ズズン', 170 - bx, -50, 10, 'paper', 1.8, 800);

    // The hands: in from its sides, pressed together, aimed; then apart again, steaming.
    const meet = smoothstep(500, CLASP_AT, ms);
    const part = smoothstep(BEAM_OFF + 50, BEAM_OFF + 350, ms);
    if (meet < 1 || part > 0) {
      const t = meet * (1 - part);
      if (ms < BUDDY + 300) {
        kit.front('hand', lerp(-24, CL.x - 6, t), lerp(12, CL.y - 4, t), 0, 1.05, 1);
        kit.front('hand', lerp(24, CL.x, t), lerp(12, CL.y + 4, t), 0, 1.05, 1);
      }
    } else {
      const tremble = 0.5 * Math.sin(e / 17) * Math.max(b.charge, b.hold);
      kit.front('p32Clasp', CL.x + tremble - 3 * b.fire, CL.y, 0, 1.15, 1);
    }
    if (kit.once('clasp', nq(CLASP_AT))) {
      kit.shout('パンッ', 40, -30, 8, 'paper', 1.1, 600);
      kit.spawn({ kind: 'glint', life: 220, x: CL.x + 6, y: CL.y - 8, scale0: 0.6, scale1: 1.2, spin: 200 });
    }

    // The orb: gathering, the ring tightening round it, threads of red drawn in.
    const orb = smoothstep(CHARGE, FIRE - 400, ms) * (1 - smoothstep(FIRE, FIRE + 30, ms));
    if (orb > 0.01) {
      const ox = MUZZLE.x;
      const oy = MUZZLE.y;
      const pulse = 1 + 0.12 * Math.sin(e / 35) * b.charge;
      kit.front('p32BloodOrb', ox, oy, 0, (0.4 + 0.6 * orb) * pulse, orb);
      const tight = lerp(2.2, 0.75, smoothstep(CHARGE, FIRE - 250, ms));
      kit.front('p32BloodRing', ox, oy, -20 + e / 6, tight, orb);
      kit.front('p32BloodRing', ox, oy, 50 - e / 4, tight * 0.8, orb * 0.7);
      kit.tint('fxRed', 0.12 * orb);
      if (b.charge > 0.1 && kit.every(60, 'threads')) {
        const a = kit.random() * Math.PI * 2;
        const d = 24 + 14 * kit.random();
        kit.spawn({ kind: 'p32RedThread', life: 200, x: ox + d * Math.cos(a), y: oy + d * Math.sin(a), vx: (-d * Math.cos(a)) / 0.2, vy: (-d * Math.sin(a)) / 0.2, rot0: a / DEG, scale0: 1, scale1: 0.3 });
      }
    }
    if (kit.once('hum', nq(HUM))) kit.shout('ヴゥゥン…', -20, -40, -6, 'fxRed', 1.1, 1_300);
    if (b.hold > 0.5) kit.shake(0.5);

    // The needle: across the whole shot in a blink, then held, flickering, then swept down.
    if (b.beam > 0.01) {
      const head = Math.min(REACH, MUZZLE.x + (REACH - MUZZLE.x) * clamp((ms - FIRE) / HEAD_MS, 0, 1));
      const flick = Math.floor(e / 40) % 2 === 0 ? 1 : 0.8;
      const len = (head - MUZZLE.x) / 100;
      kit.front('p32Needle', MUZZLE.x, MUZZLE.y, swing, 1, b.beam * flick, len);
      kit.front('p32Muzzle', MUZZLE.x, MUZZLE.y, 0, 0.9 + 0.2 * Math.sin(e / 25), b.beam);
      if (head < REACH) kit.front('p32NeedleTip', head, MUZZLE.y, 0, 1.2, 1);
      // The light of it on its face, from the front.
      kit.tint('fxRed', 0.16 * b.beam);
    }
    kit.flash(0.7 * bell(ms, FIRE, FIRE + 8, FIRE + 40, FIRE + 70));
    if (kit.once('fire', nq(FIRE))) {
      kit.jolt(4);
      kit.shout('シュンッ', 60, -60, 6, 'fxRed', 1.6, 700);
      kit.spawn({ kind: 'p32SoftRingRed', life: 300, x: MUZZLE.x, y: MUZZLE.y, scale0: 0.3, scale1: 1.2 });
    }
    // Where the swept needle meets the ground far off, it scorches a line that stays.
    const scorch = smoothstep(SWEEP + 150, SWEEP_END, ms) * end;
    if (scorch > 0.01) kit.back('p32Scorch2', 212 - bx, GROUND - 0.5 - by, 0, 1, scorch, scorch);

    // Letting go: steam off its palms.
    if (b.release > 0.3 && kit.every(200, 'steam')) {
      kit.spawn({ kind: 'steamPuff', life: 800, x: CL.x - 2 + 8 * kit.random(), y: CL.y - 6, vy: -30, vx: 6, scale0: 0.4, scale1: 1 });
    }
    if (kit.once('phew', nq(BEAM_OFF + 200))) kit.shout('ふぅ', 36, -30, 8, 'paper', 1, 700);

    // The little one: hops up beside it, and gets its head patted.
    if (b.buddy > 0.01) {
      const arrive = smoothstep(BUDDY, BUDDY + 700, ms);
      const hop = 6 * Math.abs(Math.sin(((ms - BUDDY) / 700) * Math.PI * 3)) * (1 - arrive);
      const patting = b.pat;
      const bob = 1.4 * Math.abs(Math.sin(ms / 110)) * patting;
      const tx = lerp(-90, -40, arrive) - bx;
      const ty = GROUND - 11 - hop + bob * 0.6 - by;
      kit.front(patting > 0.3 ? 'buddyShut' : 'buddy', tx, ty, 0, 0.42 * (1 - smoothstep(7_550, 7_780, ms)), 1, 1 + 0.06 * bob);
      kit.front('hand', lerp(-24, tx + 1, patting), lerp(12, ty - 13 + bob, patting), 0, 1.05, 1);
      kit.front('hand', 24, 12, 0, 1.05, 1);
      if (patting > 0.5 && kit.every(300, 'patHearts') && kit.emotes.love) {
        kit.spawn({ kind: 'heart', life: 800, x: tx + 6, y: ty - 16, vy: -30, vx: 8, scale0: 0.5, scale1: 0.9 });
      }
    }
    if (kit.once('hi', nq(BUDDY + 700))) kit.shout('にいちゃん!', -70, -30, -8, 'fxPink', 0.9, 900);
    if (kit.once('pat', nq(PAT + 100))) kit.shout('よしよし', 30, -40, 8, 'paper', 1.1, 1_100);

    const mouth: [number, number] | null =
      b.fire > 0.3 ? [0.35, 0] : b.release > 0.3 ? [0.25, 0] : b.pat > 0.3 ? [0.12, 1] : b.charge > 0.3 || b.hold > 0.3 ? [0.04, 0] : b.stern > 0.3 ? [0.02, 0] : null;
    return { mouth, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { slicingShrineDomain, adaptingWheelTurn, jackpotReelFever, ringBoundGiantSpirit, blindfoldLiftReveal, crimsonNeedleBeam };

