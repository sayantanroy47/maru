/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Six moves from a story of young ninja: a spinning sphere of wind shaped in
 * the palm with a copy's help, a crowd of copies of itself, lightning
 * crackling in one hand and a sprint through a boulder, a log left in its
 * place, a run with the arms thrown back, and red eyes that copy a hand sign.
 *
 * The beats are written in milliseconds of `e`, so the quick ones (a dash, a
 * pop, an impact frame) keep their real speed. Each is directed in shots
 * (close for the wind-up, wide for the journey, a jolt and a held frame at
 * the impact), and what is thrown or broken falls with weight (../physics).
 * The drawings are in ../sprites/superpowers/young-ninja.ts.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, springAt, tossAt } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

/** Where the ledge it stands on is, in body units. */
const GROUND = 26;
/** 0..1 between two times in milliseconds, unshaped. */
const span = (e: number, from: number, to: number): number => clamp((e - from) / (to - from), 0, 1);
/** Between two zooms by `t`, evenly in log space, so a push in and a pull out feel the same speed. */
const zlerp = (a: number, b: number, t: number): number => a * Math.pow(b / a, t);

/**
 * Repeating effects on their own clocks: `kit.every` is one shared clock, so
 * two kinds of particle would steal each other's turns. True once each time
 * `e` crosses a multiple of `ms` on channel `ch`.
 */
const TICKS = [-1, -1, -1, -1, -1, -1];
function tick(kit: SuperKit, ch: number, ms: number): boolean {
  if (!kit.live) return false;
  const n = Math.floor(kit.e / ms);
  if (TICKS[ch] === n) return false;
  TICKS[ch] = n;
  return true;
}

/**
 * A puff of smoke, `at` ms into the move, centred at (x, y) in the world. It
 * billows out and then shrinks away rather than fading, since a fading white
 * cloud goes a muddy grey on a dark page. Call it every frame.
 */
function poof(kit: SuperKit, at: number, x: number, y: number, size: number, life = 460): void {
  const t = (kit.e - at) / life;
  if (t < 0 || t >= 1) return;
  const grow = t < 0.15 ? 0.55 + 0.45 * smoothstep(0, 0.15, t) : 1 + 0.2 * (t - 0.15);
  kit.front('p11Poof', x - kit.body.x, y - kit.body.y - 6 * t, 0, size * grow * (1 - smoothstep(0.5, 1, t)), 1);
}

// ── the spinning sphere ─────────────────────────────────────────────────────

const SS_MS = 8_400;
const ssQ = (ms: number): number => ms / SS_MS;
/** It hops back to the left to make room, and forms the sphere there. */
const SS_STAND = -52;
/** The copy that helps, standing in the world just right of the palm, facing it. */
const SS_COPY_X = 16;
const SS_COPY_S = 0.92;
const SS_COPY_IN = 650;
const SS_COPY_OUT = 3_250;
/** The boulder, in the world: big, and far off to the right. */
const SS_ROCK_X = 126;
const SS_ROCK_S = 1.6;
const SS_ROCK_Y = GROUND - 16.4 * SS_ROCK_S;
/** The sphere's centre from the body while it is held, and once driven forward. */
const SS_HELD_X = 30;
const SS_HELD_Y = -13;
const SS_PUSH_X = 44;
const SS_PUSH_Y = -6;
/** The beats. */
const SS_FORMED = 3_150;
const SS_WIDE = 3_450;
const SS_DASH = 4_050;
const SS_HIT = 4_210;
/** Everything holds still for a moment at the hit. */
const SS_STOP = 4_300;
const SS_FLING = 4_950;
const SS_AFTER = 6_000;
const SS_HOME = 6_950;
/** Where the dash ends, in the world. */
const SS_HIT_X = 55;
/** The boulder's flight once flung, spun so that it comes to rest the right way up after two turns. */
const SS_TOSS_BASE = { x: SS_ROCK_X + 5, y: SS_ROCK_Y, vx: 85, vy: -340, gravity: 760, floor: SS_ROCK_Y, bounce: 0.3, grip: 0.5, spin: 1 };
const SS_TOSS = { ...SS_TOSS_BASE, spin: 720 / tossAt(20, SS_TOSS_BASE).rot };
/** Scratch: the boulder in flight, how many times it has landed, the copy's hands. */
const SS_FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const SS_LANDED = { n: 0 };
const SS_HANDS = [
  { x: 0, y: 0, behind: false },
  { x: 0, y: 0, behind: false },
];

function ssBodyX(e: number): number {
  let x = lerp(0, SS_STAND, smoothstep(0, 450, e));
  const d = span(e, SS_DASH, SS_HIT);
  x = lerp(x, SS_HIT_X, d * d);
  // Boring into the rock, then thrown back by the burst and settling.
  x += 8 * smoothstep(SS_STOP, SS_FLING, e);
  if (e > SS_FLING) x -= 10 * (1 - springAt((e - SS_FLING) / 1_000, 1.4, 4.5));
  return lerp(x, 0, smoothstep(SS_HOME, SS_HOME + 1_050, e));
}

/** How far round the copy's hands have whirled: faster and faster. */
function churnTurn(e: number): number {
  const t = Math.max(0, (e - 1_100) / 1_000);
  return 7 * t + 5 * t * t;
}

/** Where the wide shot of the boulder's flight centres: the mascot at the left, the landing at the right. */
const SS_FLIGHT_CAM = 135;

/**
 * The camera: a slow push in on the palm, a slow pull out to the wide for the
 * held beat and the dash, a cut in on the grind (behind the white frame), a
 * cut out for the boulder's flight (behind the burst's flash), and a slow push
 * back in on it reeling.
 */
function ssCamera(kit: SuperKit, e: number): void {
  if (e < SS_HIT) {
    const inT = smoothstep(300, 1_400, e);
    const outT = span(e, 2_800, 3_750);
    kit.camera(zlerp(zlerp(1.04, 1.3, inT), 0.52, outT), lerp(-26, 37, smoothstep(0, 1, outT)), 0, 3 * smoothstep(SS_WIDE, SS_DASH, e));
  } else if (e < SS_FLING) kit.camera(lerp(0.9, 0.97, span(e, SS_STOP, SS_FLING)), 88, 0, -4);
  else {
    const back = smoothstep(SS_AFTER, SS_AFTER + 1_100, e);
    kit.camera(zlerp(0.47, 1.1, back), lerp(SS_FLIGHT_CAM, kit.body.x, back));
  }
}

/**
 * The spiralling sphere. It hops back and holds its palm out; with a pop of
 * smoke a copy of itself stands beside it, and the copy's two hands whirl
 * round and round over the palm, churning the air faster and faster, until a
 * blue sphere of wind spins there, banded with white. The copy pops. Wide: a
 * held beat, the sphere whining, a great boulder far off. It dashes, drives
 * the sphere into the stone and everything stops for an instant; the sphere
 * grinds a spiral into the rock, then bursts and flings it away, turning over
 * and over, to crash down far off. Its own eyes go round and round, and it
 * staggers home.
 */
const cloneBuiltWindSphere: SuperpowerDef = {
  title: 'Clone-Built Wind Sphere',
  costume: { head: 'plateHeadband', face: 'whiskerMarks', body: 'gi' },
  ms: SS_MS,
  pose(p, { e, k }) {
    const hop = Math.sin(Math.PI * span(e, 0, 450));
    const ready = bell(e, 350, 650, SS_DASH, SS_DASH + 40);
    const strain = bell(e, 1_300, 1_900, SS_FORMED, SS_FORMED + 300);
    const hold = bell(e, SS_WIDE - 150, SS_WIDE, SS_DASH, SS_DASH + 40);
    const dash = bell(e, SS_DASH - 20, SS_DASH + 40, SS_HIT, SS_HIT + 60);
    const grind = bell(e, SS_HIT, SS_HIT + 30, SS_FLING, SS_FLING + 200);
    const blown = bell(e, SS_FLING, SS_FLING + 60, SS_FLING + 450, SS_FLING + 900);
    const dizzy = bell(e, SS_AFTER - 100, SS_AFTER + 150, SS_HOME + 700, SS_HOME + 1_000);
    const stagger = bell(e, SS_HOME, SS_HOME + 150, SS_HOME + 900, SS_HOME + 1_050);
    p.x = lerp(p.x, ssBodyX(e), k);
    p.y -= 10 * hop * k;
    // Set and serious, eyes on the palm.
    blend(p, fierce, Math.max(ready, grind) * k);
    const palm = ready * (1 - hold);
    p.gazeX = lerp(p.gazeX, 0.85, palm * k);
    p.gazeY = lerp(p.gazeY, -0.2, palm * k);
    // Straining to hold the shape: screwed-up eyes, trembling harder and harder.
    blend(p, squeeze, 0.3 * strain * k);
    p.x += (0.2 + 0.9 * span(e, 1_300, SS_FORMED)) * Math.sin(e / 24) * strain * k;
    p.y += 1.5 * strain * k;
    p.pear += 0.08 * strain * k;
    // The held beat: eyes on the boulder, weight back on its heels.
    const ahead = Math.max(hold, dash, grind);
    p.gazeX = lerp(p.gazeX, 1, ahead * k);
    p.gazeY = lerp(p.gazeY, 0, ahead * k);
    p.rot -= 7 * hold * k;
    p.y += 2.5 * hold * k;
    // The dash: pitched forward and smeared along the run.
    p.rot += 20 * dash * k;
    p.stretch -= 0.16 * dash * k;
    // The grind: mouth wide, leaning in, shaking with it.
    blend(p, wide, 0.4 * grind * k);
    p.rot += 12 * grind * k;
    p.x += 1.4 * Math.sin(e / 15) * bell(e, SS_STOP, SS_STOP + 40, SS_FLING, SS_FLING + 60) * k;
    // Blown back by the burst.
    blend(p, wide, blown * k);
    p.rot -= 16 * blown * k;
    // Dizzy, and a wobbly walk home.
    blend(p, asleep, dizzy * k);
    p.rot += 10 * Math.sin(e / 170) * dizzy * k;
    p.y += 1.5 * dizzy * k;
    p.y -= 3 * Math.abs(Math.sin(e / 110)) * stagger * k;
    p.blush *= 1 - ready * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const bx = body.x;
    const by = body.y;
    const on = smoothstep(0, 300, e) * (1 - smoothstep(8_000, 8_350, e));
    ssCamera(kit, e);

    // ── the boulder: still, ground into, flung far away, crashing down ──
    if (e < SS_FLING) {
      SS_LANDED.n = 0;
      const shove = 5 * smoothstep(SS_STOP, SS_FLING, e);
      const shake = e > SS_STOP ? 1.2 * Math.sin(e / 13) : 0;
      kit.back(e < SS_STOP + 150 ? 'p11Rock' : 'p11RockDrilled', SS_ROCK_X + shove + shake - bx, SS_ROCK_Y - by, 0, SS_ROCK_S, on);
    } else {
      const f = tossAt((e - SS_FLING) / 1_000, SS_TOSS, SS_FLIGHT);
      kit.back('p11Scuff', SS_ROCK_X - bx, GROUND - by, 0, 1.5, on);
      kit.back('p11RockDrilled', f.x - bx, f.y - by, f.rot, SS_ROCK_S, on);
      if (kit.live && f.bounces > SS_LANDED.n) {
        SS_LANDED.n = f.bounces;
        const heavy = f.bounces === 1;
        kit.jolt(heavy ? 6 : 2.5);
        for (let n = 0; n < (heavy ? 6 : 3); n++) {
          const side = n % 2 === 0 ? 1 : -1;
          kit.spawn({ kind: 'dust', life: 900, x: f.x - bx + side * (8 + 10 * kit.random()), y: GROUND - 2 - by, vx: side * (30 + 50 * kit.random()), vy: -14 - 10 * kit.random(), scale0: 2.2, scale1: 3.6 });
        }
        if (heavy) {
          kit.shout('ズズン', f.x - bx - 10, -40 - by, 6, 'paper', 1.7, 900);
          for (let n = 0; n < 5; n++) {
            kit.spawn({ kind: 'pebble', life: 2_600, x: f.x - bx - 10 + 20 * kit.random(), y: GROUND - 6 - by, vx: -60 + 140 * kit.random(), vy: -120 - 100 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, scale0: 1.4 + 0.8 * kit.random(), scale1: 1.2, spin: 400 * kit.flip() });
          }
        }
      }
    }

    // ── the helping copy, just right of the palm, watching it hard ──
    const cx = SS_COPY_X - bx;
    const cy = GROUND - 26 * SS_COPY_S - by;
    const copyOn = e >= SS_COPY_IN + 50 && e < SS_COPY_OUT + 20;
    const strain = bell(e, 1_300, 1_900, SS_FORMED, SS_FORMED + 300);
    if (copyOn) kit.front('p11CopyFierceL', cx + 0.8 * Math.sin(e / 22) * strain, cy + 1.2 * strain, -4 * strain, SS_COPY_S, on);
    poof(kit, SS_COPY_IN, SS_COPY_X, cy + by, 1.15);
    poof(kit, SS_COPY_OUT, SS_COPY_X, cy + by, 1.2);
    if (kit.once('copyIn', ssQ(SS_COPY_IN))) kit.shout('ボンッ', cx + 10, cy - 32, 10, 'paper', 1.2, 800);
    if (kit.once('copyOut', ssQ(SS_COPY_OUT))) kit.shout('ボフン', cx + 10, cy - 32, 10, 'paper', 1.2, 800);

    // ── the sphere: wind churned in, then a sphere grows inside it ──
    const thrust = smoothstep(SS_DASH, SS_HIT, e);
    const sx = lerp(SS_HELD_X, SS_PUSH_X, thrust);
    const sy = lerp(SS_HELD_Y, SS_PUSH_Y, thrust);
    // Its spin stops dead for the instant of the hit.
    const spinE = e < SS_HIT ? e : e < SS_STOP ? SS_HIT : e - (SS_STOP - SS_HIT);
    const churn = bell(e, 1_100, 1_600, 2_800, 3_250);
    const grow = smoothstep(1_700, 3_100, e);
    const alive = e >= 1_700 && e < SS_FLING;
    const glow = grow * (1 - smoothstep(SS_FLING, SS_FLING + 250, e));
    if (glow > 0.01) {
      kit.back('p11FloorCyan', sx, GROUND - by, 0, 0.6 + 0.7 * glow, glow * on);
      kit.tint('fxCyan', 0.15 * glow);
    }

    // The copy's hands whirl round the palm; the one passing behind the sphere is drawn behind it.
    const reach = copyOn ? smoothstep(850, 1_200, e) * (1 - smoothstep(SS_FORMED, SS_FORMED + 200, e)) : 0;
    if (copyOn && e > 850) {
      const a = churnTurn(e);
      const r = 15 + 3 * grow;
      for (let n = 0; n < 2; n++) {
        const th = a + n * Math.PI;
        const h = SS_HANDS[n];
        if (!h) continue;
        h.x = lerp(cx - 18 + 34 * n, sx + r * Math.cos(th), reach);
        h.y = lerp(cy + 10, sy - 1 + 7 * Math.sin(th), reach);
        h.behind = reach > 0.5 && Math.sin(th) < 0;
      }
    }
    for (const h of SS_HANDS) if (copyOn && e > 850 && h.behind) kit.front('hand', h.x, h.y, 0, 1, on);
    if (churn > 0.01) kit.front('p11Churn', sx, sy, -(spinE * 0.9) % 360, 0.55 + 0.6 * churn, churn * on);
    if (alive) {
      const flick = Math.floor(spinE / 45) % 2 === 0;
      const big = 0.2 + 0.8 * grow + 0.2 * smoothstep(SS_STOP, SS_STOP + 250, e) + 0.035 * Math.sin(spinE / 30);
      kit.front(flick ? 'p11SphereA' : 'p11SphereB', sx, sy, -(spinE * 1.5) % 360, big, on);
    }
    for (const h of SS_HANDS) if (copyOn && e > 850 && !h.behind) kit.front('hand', h.x, h.y, 0, 1, on);
    if (kit.once('formed', ssQ(SS_FORMED))) kit.spawn({ kind: 'shockRing', life: 380, x: sx, y: sy, scale0: 0.3, scale1: 1.1 });

    // Its own hands: the palm under the sphere, then behind it to drive it; the other flung back on the run.
    if (e > 300 && e < SS_AFTER + 300) {
      const out = smoothstep(300, 600, e) * (1 - smoothstep(SS_FLING + 200, SS_FLING + 500, e));
      const px = lerp(sx, sx - 13, thrust);
      const py = lerp(sy + 15, sy + 2, thrust);
      kit.hand(lerp(25, px, out), lerp(13, py, out));
      kit.hand(lerp(-25, -31, thrust * out), lerp(12, 3, thrust * out));
    } else if (e > SS_AFTER) {
      // Arms hanging limp while it reels.
      kit.hand(-26, 14 + 2 * Math.sin(e / 150));
      kit.hand(26, 14 - 2 * Math.sin(e / 150));
    }

    // Wind streaking in to the palm while it is churned, and the rumble that comes with it.
    kit.shake(1.1 * strain * span(e, 1_300, SS_FORMED));
    if (churn > 0.3 && tick(kit, 0, 55)) {
      const a = 2 * Math.PI * kit.random();
      const d = 28 + 12 * kit.random();
      kit.spawn({ kind: 'dashLine', life: 260, x: sx + d * Math.cos(a), y: sy + d * Math.sin(a), vx: -d * 3.4 * Math.cos(a), vy: -d * 3.4 * Math.sin(a), rot0: (a * 180) / Math.PI, scale0: 0.5, scale1: 0.15 });
    }
    if (kit.once('churn', ssQ(1_500))) kit.shout('ギュルルル', -24, -46, -8, 'fxCyan', 1.2, 1_400);
    if (kit.once('whine', ssQ(SS_WIDE + 100))) kit.shout('キィィィン', -10, -56, -6, 'fxCyan', 1.6, 1_000);

    // ── the dash: a yell, a smear, afterimages, dust ──
    if (kit.once('dash', ssQ(SS_DASH))) {
      kit.shout('はあああっ!', -20, -60, -10, 'fxBlue', 2.1, 1_300);
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'dust', life: 600, x: -20 + 6 * n, y: 22, vx: -50 - 30 * kit.random(), vy: -12, scale0: 1.6, scale1: 3 });
    }
    if (e > SS_DASH + 20 && e < SS_HIT + 90) {
      for (let n = 1; n <= 3; n++) kit.back('buddy', -24 * n, 2, 16, 1, 0.3 / n);
      if (tick(kit, 1, 25)) kit.spawn({ kind: 'dashLine', life: 200, x: -30 - 50 * kit.random(), y: -20 + 40 * kit.random(), vx: -200, scale0: 1.4, scale1: 0.8 });
    }

    // ── the hit: a white frame, everything stops, then the grind ──
    if (e >= SS_HIT && e < SS_HIT + 45) kit.front('veilWhite', sx, sy, 0, 3.4, 1);
    kit.flash(bell(e, SS_HIT - 10, SS_HIT, SS_STOP - 30, SS_STOP + 30));
    if (kit.once('hit', ssQ(SS_HIT))) {
      kit.cut();
      kit.jolt(4);
      kit.shout('ドッ!!', sx - 4, sy - 36, -8, 'fxBlue', 1.7, 700);
    }
    if (kit.once('grind', ssQ(SS_STOP))) {
      kit.spawn({ kind: 'shockRing', life: 300, x: sx, y: sy, scale0: 0.3, scale1: 1.1 });
      kit.shout('ギャリリリ', sx + 4, sy + 40, -6, 'fxCyan', 1.35, 800);
    }
    if (e > SS_STOP && e < SS_FLING && tick(kit, 2, 40)) {
      // Grit ground off the face of the rock, thrown back and falling to the ground.
      const r = kit.random();
      if (r < 0.5) {
        kit.spawn({ kind: 'pebble', life: 2_400, x: sx + 4, y: sy + 6 * kit.flip(), vx: -40 - 130 * kit.random(), vy: -90 - 120 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, scale0: 0.7 + 0.5 * kit.random(), scale1: 0.7, spin: 500 * kit.flip() });
      } else {
        const a = Math.PI * (0.6 + 0.8 * kit.random());
        kit.spawn({ kind: 'p11Spark', life: 380, x: sx + 6, y: sy, vx: 170 * Math.cos(a), vy: 170 * Math.sin(a), drag: 4, scale0: 1.2, scale1: 0.3, spin: 300 });
      }
    }

    // ── the burst: the sphere lets go and flings the rock away ──
    kit.flash(bell(e, SS_FLING - 10, SS_FLING, SS_FLING + 40, SS_FLING + 100));
    if (kit.once('fling', ssQ(SS_FLING))) {
      kit.cut();
      kit.jolt(7);
      kit.spawn({ kind: 'shockRing', life: 450, x: sx, y: sy, scale0: 0.5, scale1: 2.2 });
      kit.spawn({ kind: 'p11WindBurst', life: 520, x: sx, y: sy, scale0: 0.5, scale1: 2.4, spin: -720 });
      kit.shout('ズドォン!!', sx + 30, sy - 50, 8, 'fxBlue', 2.2, 1_100);
      for (let n = 0; n < 10; n++) {
        const a = (n / 10) * Math.PI * 2;
        kit.spawn({ kind: 'dashLine', life: 400, x: sx + 12 * Math.cos(a), y: sy + 12 * Math.sin(a), vx: 160 * Math.cos(a), vy: 160 * Math.sin(a), rot0: (a * 180) / Math.PI, scale0: 1, scale1: 0.4 });
      }
    }

    // ── round and round go its eyes, stars round its head ──
    const dizzy = bell(e, SS_AFTER - 100, SS_AFTER + 150, SS_HOME + 700, SS_HOME + 1_000);
    if (dizzy > 0.01) {
      const turn = -(e * 0.7) % 360;
      kit.front('p11SpiralEye', body.eyes[0].x, body.eyes[0].y, turn, 1.15, dizzy);
      kit.front('p11SpiralEye', body.eyes[1].x, body.eyes[1].y, turn, 1.15, dizzy);
      for (let n = 0; n < 3; n++) {
        const a = e / 260 + (n * Math.PI * 2) / 3;
        kit.front('dizzyStar', 22 * Math.cos(a), -30 + 5 * Math.sin(a), e / 4, 1.3, dizzy);
      }
    }
    if (kit.once('woozy', ssQ(SS_AFTER + 300))) kit.letter('ぐるぐる…', 28, -42, 8);
    if (kit.once('sweat', ssQ(SS_HOME + 200))) kit.sweat();

    const yell = bell(e, SS_DASH - 100, SS_DASH, SS_FLING + 100, SS_FLING + 300);
    return {
      mouth: yell > 0.05 ? [0.85 * yell, 0.1] : dizzy > 0.3 ? [0.2 + 0.08 * Math.sin(e / 120), 0] : e > 1_300 && e < SS_FORMED ? [0.14, 0] : null,
      head: null,
    };
  },
};

// ── the crowd of copies ─────────────────────────────────────────────────────

const SC_MS = 7_800;
const scQ = (ms: number): number => ms / SC_MS;
const SC_BURST = 1_650;
const SC_LOOK = 2_300;
const SC_HOP = 3_300;
const SC_LAND = 3_700;
const SC_POKE = 4_400;
const SC_JAB = 4_780;
const SC_CHAIN = 5_150;
const SC_STEP = 90;
const SC_ALONE = 6_300;

interface CopySpot {
  /** Where it stands in the world. */
  x: number;
  /** In the back row: a little smaller, a step further off, behind the front row. */
  back: boolean;
  /** When it pops. */
  pop: number;
}
/** The poked copy stands just to its right; the rest pop outward from it, nearest first. */
const SC_POKED_X = 56;
const SC_XS = [56, 28, 84, 112, -28, 140, -56, 168, -84, -112, -140, -168];
const COPIES: readonly CopySpot[] = SC_XS.map((x) => ({
  x,
  back: Math.abs(x) % 56 !== 0,
  pop: x === SC_POKED_X ? SC_JAB : 0,
}))
  .sort((a, b) => Math.abs(a.x - SC_POKED_X) - Math.abs(b.x - SC_POKED_X))
  .map((c, i) => ({ ...c, pop: i === 0 ? SC_JAB : SC_CHAIN + (i - 1) * SC_STEP }));
const SC_BACK_S = 0.84;
/** How far back the back row stands, as a height on the page. */
const SC_BACK_UP = 14;
/** Letters at a few of the pops along the chain. */
const SC_POP_LETTERS = ['popLetter0', 'popLetter1', 'popLetter2', 'popLetter3', 'popLetter4', 'popLetter5', 'popLetter6', 'popLetter7', 'popLetter8', 'popLetter9', 'popLetter10', 'popLetter11'] as const;

/** Everyone hops together: up, and down into the sign. */
function scHop(e: number): number {
  return 16 * Math.max(0, Math.sin(Math.PI * span(e, SC_HOP, SC_LAND)));
}

/**
 * The crowd of copies. Close on its hands: two fingers of each crossed in a
 * plus, trembling as it gathers itself. A yell, and the whole ledge goes up in
 * puffs of white smoke; as the smoke clears a crowd of copies of itself
 * stands there, rows of them, off both edges. They look round at one another.
 * Then every one of them hops at once and lands in the same sign at the same
 * instant. It pokes the copy beside it, which pops, and the pops run out
 * along the crowd one after another, until it stands alone in the smoke,
 * pleased with itself.
 */
const crowdOfCopies: SuperpowerDef = {
  title: 'Crowd of Copies',
  ms: SC_MS,
  pose(p, { e, k }) {
    const seal = bell(e, 300, 600, SC_BURST + 80, SC_BURST + 300);
    const tremble = bell(e, 900, 1_100, SC_BURST, SC_BURST + 40);
    const yell = bell(e, SC_BURST, SC_BURST + 40, SC_BURST + 300, SC_BURST + 500);
    const look = bell(e, SC_LOOK, SC_LOOK + 150, SC_HOP - 100, SC_HOP);
    const sync = bell(e, SC_HOP - 100, SC_HOP, SC_POKE, SC_POKE + 200);
    const turn = bell(e, SC_POKE, SC_POKE + 200, SC_JAB + 300, SC_JAB + 500);
    const jab = bell(e, SC_JAB - 120, SC_JAB - 20, SC_JAB + 80, SC_JAB + 260);
    const watch = bell(e, SC_CHAIN - 100, SC_CHAIN + 100, SC_ALONE - 100, SC_ALONE + 100);
    const done = bell(e, SC_ALONE, SC_ALONE + 250, 7_300, 7_650);
    blend(p, fierce, Math.max(seal, sync) * k);
    p.y += 3 * seal * k;
    p.stretch -= 0.04 * seal * k;
    p.x += 0.9 * Math.sin(e / 19) * tremble * span(e, 900, SC_BURST) * k;
    blend(p, wide, yell * k);
    p.stretch += 0.08 * yell * k;
    // Looking round at its copies: left, then right.
    const lookLeft = bell(e, SC_LOOK, SC_LOOK + 150, SC_LOOK + 450, SC_LOOK + 550);
    const lookRight = bell(e, SC_LOOK + 500, SC_LOOK + 620, SC_HOP - 200, SC_HOP - 80);
    p.gazeX = lerp(p.gazeX, -0.95, lookLeft * k);
    p.gazeX = lerp(p.gazeX, 0.95, lookRight * k);
    p.gazeY = lerp(p.gazeY, -0.1, look * k);
    blend(p, round, 0.45 * look * k);
    // The hop, together, squashing on the landing.
    p.y -= scHop(e) * k;
    p.stretch += 0.08 * Math.sin(Math.PI * span(e, SC_HOP, SC_LAND)) * k;
    p.stretch -= 0.1 * bell(e, SC_LAND - 20, SC_LAND, SC_LAND + 60, SC_LAND + 200) * k;
    // Turning to the copy beside it and poking it.
    p.gazeX = lerp(p.gazeX, 1, turn * k);
    p.gazeY = lerp(p.gazeY, 0, turn * k);
    p.rot += 14 * jab * k;
    p.x += 6 * jab * k;
    // Watching the pops run out along the crowd, then pleased.
    blend(p, round, 0.6 * watch * k);
    p.gazeX = lerp(p.gazeX, Math.sin((e - SC_CHAIN) / 300), watch * k);
    blend(p, happy, done * k);
    p.y -= 2 * Math.abs(Math.sin((e - SC_ALONE) / 140)) * bell(e, SC_ALONE + 300, SC_ALONE + 400, 7_100, 7_300) * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const bx = body.x;
    const by = body.y;
    const hop = scHop(e);
    const on = smoothstep(0, 300, e) * (1 - smoothstep(7_450, 7_750, e));

    // The shot: close on the sign until the burst, a cut behind its flash to
    // one medium shot of the row, held, and a slow push back in at the end.
    if (e < SC_BURST) kit.camera(zlerp(1.3, 1.5, smoothstep(300, SC_BURST, e)), 0);
    else kit.camera(zlerp(0.68, 1, smoothstep(SC_ALONE + 400, 7_100, e)), 6 * (1 - smoothstep(SC_ALONE + 400, 7_100, e)));

    // The sign at its chest; again with everyone at the landing.
    const seal = bell(e, 300, 520, SC_BURST + 60, SC_BURST + 200);
    const together = bell(e, SC_LAND - 60, SC_LAND, SC_POKE, SC_POKE + 150);
    const signAt = Math.max(seal, together);
    if (signAt > 0.01) kit.front('p11CrossSeal', 0, 20 + 6 * (1 - signAt), 0, 1.25, signAt);
    // Gathering itself: focus lines, a flicker of blue round it, the ground trembling.
    const gather = bell(e, 900, 1_050, SC_BURST, SC_BURST + 100);
    if (gather > 0.01) {
      kit.back(Math.floor(e / 70) % 2 === 0 ? 'p11FocusSoftA' : 'p11FocusSoftB', 0, 0, 0, 1.3, 0.85 * gather);
      kit.back('p11Chakra', 0, 0, 0, 1 + 0.06 * Math.sin(e / 40), 0.7 * gather * span(e, 900, SC_BURST));
    }
    kit.shake(0.8 * gather);
    if (kit.once('gather', scQ(950))) kit.letter('ゴゴゴ', -30, -34, -8);

    // The copies: the back row behind it, the front row beside it.
    const looking = e > SC_LOOK && e < SC_HOP - 60;
    for (let i = 0; i < COPIES.length; i++) {
      const c = COPIES[i];
      if (!c || e < SC_BURST + 60 || e >= c.pop) continue;
      const s = c.back ? SC_BACK_S : 1;
      // Each looks at its neighbours, this way and that, out of step with the others.
      const glance = Math.floor((e - SC_LOOK) / 380 + i * 0.5) % 2 === 0;
      const poked = c.x === SC_POKED_X && e > SC_POKE + 150;
      const kind = poked ? 'p11CopyL' : looking ? (glance ? 'p11CopyL' : 'p11CopyR') : together > 0.3 ? 'p11CopyFierce' : 'buddy';
      // On their own, each bobs to its own beat; in the hop they are as one.
      const own = looking ? 1.2 * Math.abs(Math.sin(e / (170 + 23 * i) + i)) : 0;
      const x = c.x - bx;
      const y = GROUND - 26 * s - (c.back ? SC_BACK_UP : 0) - (hop + own) * s - by;
      // The poked one squashes under the finger for an instant before it pops.
      const squish = poked ? bell(e, SC_JAB - 60, SC_JAB - 20, SC_JAB, SC_JAB + 10) : 0;
      if (c.back) kit.back(kind, x, y, 0, s, on);
      else kit.front(kind, x + 2 * squish, y, -6 * squish, s, on, 1 - 0.12 * squish);
      // Only the front row's hands show: the back row's would crowd the foot of the line.
      if (together > 0.01 && !c.back) kit.front('p11CrossSeal', x, y + (18 + 6 * (1 - together)) * s, 0, 1.1 * s, together * on);
    }

    // Smoke: every copy arrives in a puff at once; each goes in a puff of its own.
    for (let i = 0; i < COPIES.length; i++) {
      const c = COPIES[i];
      if (!c) continue;
      const s = c.back ? SC_BACK_S : 1;
      const cy = GROUND - 26 * s - (c.back ? SC_BACK_UP : 0);
      poof(kit, SC_BURST + (i % 3) * 25, c.x, cy, 1.55 * s, 700);
      poof(kit, c.pop, c.x, cy, 1.25 * s, 520);
      const letter = SC_POP_LETTERS[i];
      if (letter && i % 3 === 0 && kit.once(letter, scQ(c.pop))) kit.shout('ボン', c.x - bx + 6, cy - 30 - by, 10 * Math.sign(c.x - 1), 'paper', 1.6, 700);
    }
    if (kit.once('burst', scQ(SC_BURST))) {
      kit.cut();
      kit.jolt(3);
      kit.shout('はあっ!!', -24, -62, -8, 'fxOrange', 2.2, 1_000);
      kit.shout('ボボボボンッ', 30, -36, 6, 'paper', 1.8, 1_000);
    }
    kit.flash(bell(e, SC_BURST - 10, SC_BURST, SC_BURST + 30, SC_BURST + 80));
    if (kit.once('eh', scQ(SC_LOOK + 300))) kit.shout('…?', -10, -50, -6, 'paper', 1.6, 900);
    if (kit.once('land', scQ(SC_LAND))) {
      kit.jolt(2.5);
      kit.shout('ザッ!!', 0, -66, 0, 'fxOrange', 2.2, 900);
      for (const c of COPIES) kit.spawn({ kind: 'dust', life: 500, x: c.x - bx, y: GROUND - 2 - (c.back ? SC_BACK_UP : 0) - by, vy: -8, scale0: 1.4, scale1: 2.6 });
      kit.spawn({ kind: 'dust', life: 500, x: 0, y: GROUND - 2 - by, vy: -8, scale0: 1.4, scale1: 2.6 });
    }

    // Its hands, when not making the sign: at its sides, one poking the copy beside it.
    if (e > SC_POKE && e < 7_300) {
      const out = smoothstep(SC_POKE, SC_POKE + 150, e) * (1 - smoothstep(7_000, 7_300, e));
      const reach = bell(e, SC_JAB - 120, SC_JAB - 20, SC_JAB + 80, SC_JAB + 260);
      kit.hand(-24 * out, 12);
      kit.hand(lerp(24 * out, SC_POKED_X - 23 - bx, reach), lerp(12, -3, reach));
    }
    if (kit.once('jab', scQ(SC_JAB - 30))) {
      kit.shout('ツン', SC_POKED_X - 30 - bx, -24, 8, 'paper', 1.3, 600);
      kit.spawn({ kind: 'glint', life: 260, x: SC_POKED_X - 24 - bx, y: -4, scale0: 1.6, scale1: 0.4, spin: 200 });
    }
    if (kit.once('chain', scQ(SC_CHAIN + 200))) kit.shout('ボボボボボン', -40, -46, -6, 'paper', 1.7, 1_100);
    if (kit.once('alone', scQ(SC_ALONE + 500))) kit.shout('よし!', 26, -40, 8, 'fxOrange', 1.4, 1_000);

    return { mouth: e > SC_BURST - 60 && e < SC_BURST + 450 ? [0.9, 0.1] : e > SC_ALONE + 200 && e < 7_300 ? [0.12, 0.7] : null, head: null };
  },
};

// ── the lightning in the hand ───────────────────────────────────────────────

const LP_MS = 8_000;
const lpQ = (ms: number): number => ms / LP_MS;
/** Where it crouches, far to the left, and where the sprint ends, in the world. */
const LP_START = -50;
const LP_END = 30;
/** The boulder, big, off to the right. */
const LP_ROCK_X = 90;
const LP_ROCK_S = 1.7;
const LP_ROCK_Y = GROUND - 16.4 * LP_ROCK_S;
/** The beats. */
const LP_CROUCH = 500;
const LP_LIGHT = 950;
const LP_EYES = 3_050;
const LP_WIDE = 3_600;
const LP_RUN = 3_820;
const LP_HIT = 4_030;
/** Everything holds still for an instant at the hit. */
const LP_STOP = 4_120;
const LP_SPLIT = 4_650;
const LP_FIZZLE = 5_000;
const LP_HOME = 6_000;
/** The two halves falling apart. */
const LP_HALF_L = { x: LP_ROCK_X - 1, y: LP_ROCK_Y, vx: -55, vy: -50, gravity: 600, floor: LP_ROCK_Y, bounce: 0.15, grip: 0.3, spin: -40 };
const LP_HALF_R = { x: LP_ROCK_X + 1, y: LP_ROCK_Y, vx: 120, vy: -90, gravity: 600, floor: LP_ROCK_Y, bounce: 0.2, grip: 0.3, spin: 60 };
/** Scratch: the hands, the halves, and whether the halves have landed. */
const LP = { lx: 0, ly: 0, gx: 0, gy: 0, landed: 0 };
const LP_FLIGHT_L = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const LP_FLIGHT_R = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

function lpBodyX(e: number): number {
  let x = lerp(0, LP_START, smoothstep(0, LP_CROUCH, e));
  const d = span(e, LP_RUN, LP_HIT);
  x = lerp(x, LP_END, d * (0.4 + 0.6 * d));
  return lerp(x, 0, smoothstep(LP_HOME, LP_HOME + 1_400, e));
}

/** Where its hands are: the lit hand and the one that grips its wrist. */
function lpHands(e: number): void {
  const set = smoothstep(LP_CROUCH, LP_CROUCH + 300, e);
  const run = smoothstep(LP_RUN - 80, LP_RUN + 30, e);
  const thrust = smoothstep(LP_HIT - 50, LP_HIT, e);
  const rest = smoothstep(LP_FIZZLE, LP_FIZZLE + 250, e);
  const home = smoothstep(LP_HOME - 200, LP_HOME + 100, e);
  // Held low by its side and pointing at the ground, the other hand clamped on the wrist.
  let lx = lerp(24, 27, set);
  let ly = lerp(12, 21, set);
  let gx = lerp(-24, 16, set);
  let gy = lerp(12, 12, set);
  // Running: the lit hand dragged low behind it, the other forward.
  lx = lerp(lx, -32, run);
  ly = lerp(ly, 20, run);
  gx = lerp(gx, 20, run);
  gy = lerp(gy, 4, run);
  // Driven straight out in front.
  lx = lerp(lx, 38, thrust);
  ly = lerp(ly, 0, thrust);
  gx = lerp(gx, -27, thrust);
  gy = lerp(gy, 6, thrust);
  // Drawn back, then shaken out.
  lx = lerp(lx, 25, rest);
  ly = lerp(ly, 6, rest);
  const shake = bell(e, LP_FIZZLE + 250, LP_FIZZLE + 350, LP_FIZZLE + 900, LP_FIZZLE + 1_050);
  lx += 4 * Math.sin(e / 24) * shake;
  ly += 3 * Math.cos(e / 19) * shake;
  LP.lx = lerp(lx, 24, home);
  LP.ly = lerp(ly, 12, home);
  LP.gx = lerp(gx, -24, home);
  LP.gy = lerp(gy, 12, home);
}

/** Where the wide shot centres: the crouch at the left, the boulder at the right. */
const LP_WIDE_CAM = 22;
/** Where the shot of the hit centres: between where the run ends and the boulder. */
const LP_HIT_CAM = 62;

/**
 * The camera: following it into the crouch and pushing slowly in on it as the
 * lightning builds, held close for the stare, then a slow pull back to the
 * wide that shows the boulder before it goes; a cut in on the hit (behind the
 * white frame) and a slow drift back to it at the end.
 */
function lpCamera(kit: SuperKit, e: number): void {
  if (e < LP_HIT) {
    const inT = smoothstep(0, LP_LIGHT + 300, e);
    const push = smoothstep(LP_LIGHT, LP_EYES + 150, e);
    const outT = span(e, LP_EYES + 100, LP_RUN + 120);
    const z = zlerp(zlerp(zlerp(1.05, 1.25, inT), 1.4, push), 0.56, outT);
    const x = lerp(lerp(0, LP_START + 4, inT), LP_WIDE_CAM, smoothstep(0, 1, outT));
    kit.camera(z, x, 0, -4 * bell(e, LP_EYES - 100, LP_EYES + 100, LP_WIDE, LP_RUN) + 2 * outT);
  } else {
    const home = smoothstep(LP_HOME, LP_HOME + 900, e);
    const z = lerp(0.9, 0.84, smoothstep(LP_SPLIT, LP_HOME, e));
    kit.camera(zlerp(z, 1.1, home), lerp(LP_HIT_CAM, kit.body.x, home), 0, -3 * (1 - smoothstep(LP_SPLIT, LP_SPLIT + 400, e)));
  }
}

/**
 * The lightning in the hand. It drops into a low crouch far to the left, one
 * hand held down by its side, the other gripping that wrist. White-blue
 * lightning bursts out of the palm and crackles there, scorching the ground,
 * with a sound like a great flock of birds chirping. Close on its eyes: a
 * held beat. Wide: a great boulder far off. It sprints, the lit hand dragged
 * low behind it tearing a trench of lightning along the ground, and drives
 * the hand into the stone. Everything stops; light blasts out of the far
 * side; cracks glow right across it, and it falls apart in two halves. The
 * lightning fizzles; its hand tingles, it shakes it out, a wisp of smoke
 * comes off it, and it walks home.
 */
const handHeldLightningRush: SuperpowerDef = {
  title: 'Hand-Held Lightning Rush',
  costume: { head: 'plateHeadband', body: 'gi' },
  ms: LP_MS,
  pose(p, { e, k }) {
    const hop = Math.sin(Math.PI * span(e, 0, LP_CROUCH));
    const crouch = bell(e, LP_CROUCH, LP_CROUCH + 300, LP_RUN, LP_RUN + 60);
    const stare = bell(e, LP_EYES - 100, LP_EYES, LP_RUN, LP_RUN + 40);
    const wind = bell(e, LP_WIDE, LP_RUN - 60, LP_RUN, LP_RUN + 30);
    const run = bell(e, LP_RUN, LP_RUN + 30, LP_HIT, LP_HIT + 50);
    const thrust = bell(e, LP_HIT - 30, LP_HIT, LP_SPLIT + 200, LP_FIZZLE + 200);
    const zapped = bell(e, LP_FIZZLE + 200, LP_FIZZLE + 300, LP_FIZZLE + 900, LP_FIZZLE + 1_100);
    const walk = bell(e, LP_HOME, LP_HOME + 150, LP_HOME + 1_250, LP_HOME + 1_400);
    p.x = lerp(p.x, lpBodyX(e), k);
    p.y -= 9 * hop * k;
    // The crouch, eyes on the crackling hand.
    blend(p, fierce, Math.max(crouch, run, thrust) * k);
    p.y += 5 * crouch * k;
    p.stretch -= 0.03 * crouch * k;
    p.pear += 0.08 * crouch * k;
    p.rot += 9 * crouch * k;
    p.x += 0.5 * Math.sin(e / 20) * span(e, LP_LIGHT, LP_EYES) * crouch * k;
    const atHand = crouch * (1 - stare);
    p.gazeX = lerp(p.gazeX, 0.7, atHand * k);
    p.gazeY = lerp(p.gazeY, 0.75, atHand * k);
    // The stare at the target, eyes narrowed.
    const ahead = Math.max(stare, run, thrust);
    p.gazeX = lerp(p.gazeX, 1, ahead * k);
    p.gazeY = lerp(p.gazeY, 0, ahead * k);
    p.lid = lerp(p.lid, 0.3, stare * k);
    // Sinking lower still before it goes.
    p.y += 2.5 * wind * k;
    p.rot -= 5 * wind * k;
    // The sprint: thrown forward, low, smeared along the run.
    p.rot += 18 * run * k;
    p.stretch -= 0.14 * run * k;
    p.y += 3 * run * k;
    p.rot += 8 * thrust * k;
    // Zapped by its own hand: round eyes, a buzz.
    blend(p, round, zapped * k);
    p.x += 0.8 * Math.sin(e / 11) * zapped * k;
    // Hopping home.
    p.y -= 3 * Math.abs(Math.sin(e / 95)) * walk * k;
    p.blush *= 1 - crouch * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const bx = body.x;
    const by = body.y;
    const on = smoothstep(0, 300, e) * (1 - smoothstep(7_600, 7_950, e));
    const flick = Math.floor(e / 50) % 2 === 0;
    lpHands(e);
    lpCamera(kit, e);

    // ── the boulder: whole, struck, then falling apart in two ──
    const rockGone = 1 - smoothstep(7_200, 7_600, e);
    if (e < LP_SPLIT) {
      LP.landed = 0;
      const shake = e > LP_STOP ? 1 * Math.sin(e / 12) : 0;
      kit.back(e < LP_HIT ? 'p11Rock' : 'p11RockStruck', LP_ROCK_X + shake - bx, LP_ROCK_Y - by, 0, LP_ROCK_S, on);
    } else {
      const t = (e - LP_SPLIT) / 1_000;
      const l = tossAt(t, LP_HALF_L, LP_FLIGHT_L);
      const r = tossAt(t, LP_HALF_R, LP_FLIGHT_R);
      // The cut faces glow, then cool.
      const hot = e < LP_SPLIT + 900;
      kit.back(hot ? 'p11RockLeft' : 'p11RockLeftCold', l.x - bx, l.y - by, l.rot, LP_ROCK_S, on * rockGone);
      kit.back(hot ? 'p11RockRight' : 'p11RockRightCold', r.x - bx, r.y - by, r.rot, LP_ROCK_S, on * rockGone);
      if (kit.live && LP.landed === 0 && (l.bounces > 0 || r.bounces > 0)) {
        LP.landed = 1;
        kit.jolt(5);
        kit.letter('ズズン', LP_ROCK_X - bx + 20, -30 - by, 8);
        for (let n = 0; n < 6; n++) {
          kit.spawn({ kind: 'dust', life: 900, x: LP_ROCK_X - bx - 30 + 12 * n, y: GROUND - 2 - by, vx: -40 + 16 * n, vy: -12, scale0: 2, scale1: 3.4 });
        }
      }
    }

    // ── the trench it tears along the ground, which stays scorched ──

    if (e > LP_RUN) {
      const x0 = LP_START + 22;
      const x1 = Math.min(bx + LP.lx, LP_ROCK_X - 30);
      const live = 1 - smoothstep(LP_HIT + 300, LP_SPLIT + 200, e);
      if (x1 > x0 + 4) {
        kit.back('p11Groove', x0 - bx, GROUND - by, 0, 1, on * rockGone, (x1 - x0) / 50);
        if (live > 0.01) kit.back(flick ? 'p11TrailA' : 'p11TrailB', x0 - bx, GROUND - 1 - by, 0, 1, live * on, (x1 - x0) / 50);
      }
    }

    // ── lightning in the palm: two drawings flicked, bursting out, growing, then fizzling ──
    const charge = smoothstep(LP_LIGHT - 50, LP_LIGHT + 100, e) * (1 - smoothstep(LP_FIZZLE, LP_FIZZLE + 400, e));
    if (charge > 0.01) {
      const running = smoothstep(LP_RUN - 40, LP_RUN + 30, e) * (1 - smoothstep(LP_HIT - 40, LP_HIT, e));
      // It pours down at the ground, streams back on the run, forward into the stone.
      const rot = lerp(lerp(flick ? 0 : 12, 80, running), -54, smoothstep(LP_HIT - 40, LP_HIT, e));
      const big = (0.5 + 0.6 * smoothstep(LP_LIGHT, LP_EYES, e)) * (1 - 0.35 * bell(e, LP_EYES - 100, LP_EYES, LP_WIDE, LP_RUN)) + 0.3 * bell(e, LP_HIT, LP_STOP, LP_SPLIT, LP_FIZZLE) + 0.06 * Math.sin(e / 23);
      kit.front(flick ? 'p11ChirpA' : 'p11ChirpB', LP.lx, LP.ly, rot, big, charge * on);
      kit.tint('fxCyan', 0.16 * charge);
      // The light it throws on the ground under it, and the ground scorching there.
      if (e < LP_RUN) {
        kit.back('p11FloorCyan', LP.lx, GROUND - by, 0, 0.7 * big, charge * on);
      }
    }
    if (e > LP_LIGHT + 300) kit.back('p11Scorch', LP_START + 27 - bx, GROUND - by, 0, smoothstep(LP_LIGHT, LP_EYES, e), on * rockGone);
    if (on > 0.01 && e < LP_HOME + 300) {
      kit.hand(LP.lx, LP.ly);
      kit.hand(LP.gx, LP.gy);
    }

    // The flock of birds: chirps all round the hand, faster as it builds; quiet for the stare.
    kit.shake(0.9 * charge * span(e, LP_LIGHT, LP_EYES) * (e < LP_EYES ? 1 : 0));
    if (charge > 0.5 && e < LP_EYES && tick(kit, 0, e < 2_000 ? 300 : 170)) {
      kit.shout('チチチチ', LP.lx - 34 + 68 * kit.random(), LP.ly - 26 - 30 * kit.random(), -14 + 28 * kit.random(), 'fxCyan', 0.75, 520);
    }
    if (charge > 0.3 && e < LP_HIT && tick(kit, 1, 70)) {
      // Sparks spat at the ground, bouncing and dying there.
      kit.spawn({ kind: 'p11Spark', life: 500, x: LP.lx - 6 + 12 * kit.random(), y: LP.ly + 4, vx: -70 + 140 * kit.random(), vy: -40 - 70 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.45, scale0: 1, scale1: 0.3, spin: 300 });
    }
    if (kit.once('burst', lpQ(LP_LIGHT))) {
      kit.shout('バチッ!', LP.lx + 8, LP.ly - 34, 10, 'fxCyan', 1.5, 700);
      kit.spawn({ kind: 'shockRing', life: 300, x: LP.lx, y: LP.ly, scale0: 0.2, scale1: 0.9 });
    }
    if (kit.once('flock', lpQ(2_300))) kit.shout('チチチチチチッ!!', -6, -50, -6, 'fxCyan', 1.35, 1_100);

    // ── the sprint: afterimages, dust, a yell ──
    if (e > LP_RUN && e < LP_HIT + 80) {
      for (let n = 1; n <= 3; n++) kit.back('buddy', -22 * n, 3, 18, 1, 0.32 / n);
      if (tick(kit, 2, 25)) kit.spawn({ kind: 'dashLine', life: 200, x: -34 - 50 * kit.random(), y: -22 + 40 * kit.random(), vx: -220, scale0: 1.4, scale1: 0.8 });
    }
    if (kit.once('go', lpQ(LP_RUN))) {
      kit.shout('ダッ!!', -30, -50, -10, 'paper', 1.9, 700);
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'dust', life: 600, x: -24 + 6 * n, y: 22, vx: -60 - 40 * kit.random(), vy: -10, scale0: 1.6, scale1: 3 });
    }

    // ── the hit: a white frame, the stop, light out of the far side ──
    if (e >= LP_HIT && e < LP_HIT + 45) kit.front('veilWhite', LP.lx, LP.ly, 0, 3.4, 1);
    kit.flash(bell(e, LP_HIT - 10, LP_HIT, LP_STOP - 30, LP_STOP + 30));
    const pierce = bell(e, LP_STOP, LP_STOP + 40, LP_SPLIT - 150, LP_SPLIT);
    if (pierce > 0.01) kit.back('p11Pierce', LP_ROCK_X + 17.6 * LP_ROCK_S - bx, LP_ROCK_Y - 3 - by, flick ? -4 : 4, 1.2 + 0.15 * Math.sin(e / 20), pierce * on, flick ? 1 : 1.12);
    if (kit.once('hit', lpQ(LP_HIT))) {
      kit.cut();
      kit.jolt(4);
    }
    if (kit.once('through', lpQ(LP_STOP))) {
      kit.jolt(6);
      kit.shout('ズガンッ!!', LP_ROCK_X - bx - 10, LP_ROCK_Y - by - 62, -6, 'fxCyan', 2.2, 1_100);
      for (let n = 0; n < 8; n++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: LP_ROCK_X + 24 - bx, y: LP_ROCK_Y - by - 10 * kit.random(), vx: 60 + 160 * kit.random(), vy: -60 - 140 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, scale0: 1 + 0.8 * kit.random(), scale1: 1, spin: 400 * kit.flip() });
      }
    }
    if (pierce > 0.3 && tick(kit, 3, 90)) {
      kit.spawn({ kind: 'p11Zap', life: 120, x: LP_ROCK_X - bx - 20 + 40 * kit.random(), y: LP_ROCK_Y - by - 20 + 36 * kit.random(), rot0: 360 * kit.random(), scale0: 1, scale1: 1.2 });
    }
    if (kit.once('split', lpQ(LP_SPLIT))) kit.shout('ガラッ', LP_ROCK_X - bx + 10, LP_ROCK_Y - by - 50, 8, 'paper', 1.5, 800);

    // ── the tingle: it shakes its hand out, a puff of smoke off it ──
    if (kit.once('zap', lpQ(LP_FIZZLE + 250))) {
      kit.shout('ビリビリッ', 30, -44, 10, 'fxCyan', 1.3, 900);
      kit.sweat();
    }
    if (e > LP_FIZZLE + 250 && e < LP_FIZZLE + 1_000 && tick(kit, 4, 110)) {
      kit.spawn({ kind: 'p11Zap', life: 110, x: -22 + 44 * kit.random(), y: -20 + 30 * kit.random(), rot0: 360 * kit.random(), scale0: 0.8, scale1: 0.9 });
    }
    if (kit.once('fizzle', lpQ(LP_FIZZLE + 1_000))) {
      kit.spawn({ kind: 'puff', life: 1_000, x: LP.lx, y: LP.ly - 6, vy: -16, scale0: 1, scale1: 2.2 });
      kit.letter('プスン', LP.lx + 6, LP.ly - 28, 8);
    }

    const yell = bell(e, LP_RUN - 60, LP_RUN, LP_SPLIT, LP_SPLIT + 200);
    const zapped = bell(e, LP_FIZZLE + 200, LP_FIZZLE + 300, LP_FIZZLE + 900, LP_FIZZLE + 1_100);
    return {
      mouth: yell > 0.05 ? [0.8 * yell, 0.1] : zapped > 0.05 ? [0.4 * zapped, 0] : charge > 0.3 && e < LP_EYES ? [0.1, 0] : null,
      head: null,
    };
  },
};

// ── the log left in its place ───────────────────────────────────────────────

const LS_MS = 7_000;
const lsQ = (ms: number): number => ms / LS_MS;
const LS_GLINT = 900;
/** The ball is thrown from far off to the left and arrives at the hit. */
const LS_THROW = 1_050;
const LS_CLOSE = 1_350;
const LS_HIT = 1_800;
/** The instant of the hit holds; then the smoke. */
const LS_POOF = 1_890;
const LS_REVEAL = 2_800;
const LS_SMUG = 3_350;
const LS_LOG_OFF = 4_750;
const LS_WALK = 4_950;
/** Where it turns up, in the world: well off to the right. */
const LS_SIDE = 110;
const LS_LOG_S = 1;
const LS_BALL_S = 1.3;
const LS_FROM_X = -240;
const LS_FROM_Y = -46;
/** Where the ball meets it: its cheek, from the left. */
const LS_MEET_X = -31;
const LS_MEET_Y = -6;
const BALL_REST = GROUND - 5.4 * LS_BALL_S;
/** The ball bounced back off the log: up and away, bouncing, rolling to rest. */
const LS_REBOUND = { x: LS_MEET_X + 12, y: LS_MEET_Y, vx: -95, vy: -150, gravity: 640, floor: BALL_REST, bounce: 0.62, grip: 0.8, spin: -500 };
/** Scratch: the ball, and its last bounce. */
const BALL = { x: 0, y: 0, rot: 0, sx: 1 };
const LS_BALL_FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const LS_ARC = { x: 0, y: 0 };
const LS_BOUNCED = { n: 0 };

function lsBodyX(e: number): number {
  if (e < LS_POOF) return 0;
  return lerp(LS_SIDE, 0, smoothstep(LS_WALK, LS_WALK + 1_500, e));
}

/** The ball: thrown in a long arc from far left, held at the instant of the hit, then rebounding. */
function ballAt(e: number): void {
  BALL.sx = 1;
  if (e < LS_HIT) {
    const t = span(e, LS_THROW, LS_HIT);
    arcAt(t, LS_FROM_X, LS_FROM_Y, LS_MEET_X, LS_MEET_Y, 26, LS_ARC);
    BALL.x = LS_ARC.x;
    BALL.y = LS_ARC.y;
    BALL.rot = 900 * t;
    return;
  }
  if (e < LS_POOF) {
    // Squashed flat against its cheek while everything holds.
    BALL.x = LS_MEET_X + 1.5;
    BALL.y = LS_MEET_Y;
    BALL.rot = 900;
    BALL.sx = 0.72;
    return;
  }
  const f = tossAt((e - LS_POOF) / 1_000, LS_REBOUND, LS_BALL_FLIGHT);
  BALL.x = f.x;
  BALL.y = f.y;
  BALL.rot = 900 + f.rot;
}

/**
 * The camera, one continuous path of glides: pulled back to see the ball come,
 * pushed in on the cool face for the hit, settled on the smoke, pulled back
 * to find it far off, in on the smirk, back to see the log go, and home.
 */
function lsCamera(kit: SuperKit, e: number): void {
  const wide = span(e, LS_GLINT - 50, LS_THROW + 300);
  const close = span(e, LS_THROW + 300, LS_HIT);
  const settle = smoothstep(LS_POOF, LS_POOF + 500, e);
  const reveal = smoothstep(LS_REVEAL, LS_REVEAL + 550, e);
  const smirk = smoothstep(LS_SMUG, LS_SMUG + 650, e);
  const back = smoothstep(LS_LOG_OFF - 550, LS_LOG_OFF + 150, e);
  const home = smoothstep(LS_WALK + 400, LS_WALK + 1_500, e);
  let z = zlerp(zlerp(1, 0.56, wide), 1.1, close);
  let x = lerp(lerp(0, -84, smoothstep(0, 1, wide)), -14, smoothstep(0, 1, close));
  z = zlerp(zlerp(zlerp(zlerp(zlerp(z, 1.05, settle), 0.6, reveal), 1.15, smirk), 0.64, back), 1, home);
  x = lerp(lerp(lerp(lerp(x, -12, settle), 54, reveal), LS_SIDE, smirk), 54, back);
  kit.camera(z, lerp(x, kit.body.x, smoothstep(LS_WALK, LS_WALK + 1_500, e)));
}

/**
 * The swap with a log. It stands about humming. A glint far off to the left:
 * a ball, thrown hard, sailing in across the ledge. Close: cool and
 * unhurried, its eyes slide to it and one hand comes up, two fingers raised.
 * The ball strikes its cheek and everything holds for an instant; then a
 * great puff of smoke, and when it clears a stubby log stands where it was,
 * a startled face drawn on it, the ball bouncing away off it. Where did it
 * go? Pull back: it is standing far off to the right, arms folded, smug. The
 * log goes in a puff and it strolls back.
 */
const logStandInSwap: SuperpowerDef = {
  title: 'Log Stand-In Swap',
  costume: { head: 'plateHeadband', body: 'gi' },
  ms: LS_MS,
  pose(p, { e, k }) {
    const idle = smoothstep(0, 300, e) * (1 - smoothstep(LS_GLINT, LS_GLINT + 100, e));
    const notice = bell(e, LS_GLINT, LS_GLINT + 80, LS_CLOSE - 100, LS_CLOSE);
    const cool = bell(e, LS_CLOSE - 100, LS_CLOSE + 50, LS_HIT, LS_POOF);
    const smug = bell(e, LS_POOF, LS_POOF + 100, LS_WALK, LS_WALK + 300);
    const walk = bell(e, LS_WALK, LS_WALK + 150, LS_WALK + 1_350, LS_WALK + 1_500);
    p.x = lerp(p.x, lsBodyX(e), k);
    // Idly humming, rocking a little, looking about.
    p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 400), idle * k);
    p.gazeY = lerp(p.gazeY, -0.3, idle * k);
    p.rot += 4 * Math.sin(e / 260) * idle * k;
    blend(p, happy, 0.5 * idle * k);
    // A glint far off: it looks.
    blend(p, wide, 0.6 * notice * k);
    p.gazeX = lerp(p.gazeX, -1, Math.max(notice, cool) * k);
    p.gazeY = lerp(p.gazeY, -0.15, Math.max(notice, cool) * k);
    // Cool as anything: half-lidded, the eyes slid to the ball.
    blend(p, halfLid, cool * k);
    blend(p, fierce, 0.3 * cool * k);
    // Off to the side: leaning back, half-lidded, looking back at the log.
    blend(p, halfLid, smug * k);
    p.lid = lerp(p.lid, 0.55, smug * k);
    p.rot -= 7 * smug * k;
    p.stretch += 0.03 * smug * k;
    p.gazeX = lerp(p.gazeX, -0.9, smug * k);
    p.gazeY = lerp(p.gazeY, 0.15, smug * k);
    // A stroll home.
    p.y -= 2.5 * Math.abs(Math.sin(e / 100)) * walk * k;
    p.rot += 3 * Math.sin(e / 200) * walk * k;
    blend(p, happy, 0.7 * walk * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const bx = body.x;
    const by = body.y;
    const on = smoothstep(0, 300, e) * (1 - smoothstep(6_600, 6_950, e));
    lsCamera(kit, e);

    // Gone from the smoke until it is found off to the side.
    kit.fade(e >= LS_POOF && e < LS_POOF + 400 ? 0 : 1);
    if (kit.once('hum', lsQ(250))) kit.letter('ふんふ〜ん♪', 24, -38, 8);

    // The glint far off, and the ball sailing in.
    if (kit.once('glint', lsQ(LS_GLINT))) {
      kit.spawn({ kind: 'glint', life: 450, x: LS_FROM_X + 10, y: LS_FROM_Y - 6, scale0: 2.6, scale1: 0.6, spin: 200 });
      if (kit.emotes.manga) kit.spawn({ kind: 'bang', life: 500, x: -18, y: -38, scale0: 1.1, scale1: 1.4 });
    }
    if (e >= LS_THROW && e < 6_900) {
      ballAt(e);
      kit.front('p11Ball', BALL.x - bx, BALL.y - by, BALL.rot, LS_BALL_S, on, BALL.sx);
      if (e < LS_HIT && tick(kit, 0, 30)) kit.spawn({ kind: 'dashLine', life: 180, x: BALL.x - bx - 10, y: BALL.y - by, rot0: 10, scale0: 0.9, scale1: 0.3 });
    }
    if (kit.once('whoosh', lsQ(LS_THROW + 150))) kit.letter('ビュッ', LS_FROM_X + 40, LS_FROM_Y - 22, -8);

    // The sign: one hand, two fingers up, in front of it, the other at its side.
    const sign = bell(e, LS_CLOSE, LS_CLOSE + 120, LS_HIT, LS_HIT + 1);
    if (sign > 0.01) {
      kit.front('p11TwoUp', 12, 22 + 6 * (1 - sign), -8, 1.3, sign);
      kit.hand(-24, 12);
    }
    if (kit.once('sign', lsQ(LS_CLOSE + 120))) kit.letter('スッ', 22, -36, 8);

    // The hit: a white frame, everything holds, then the smoke.
    if (e >= LS_HIT && e < LS_HIT + 40) kit.front('veilWhite', LS_MEET_X, LS_MEET_Y, 0, 2.6, 1);
    kit.flash(bell(e, LS_HIT - 10, LS_HIT, LS_POOF - 30, LS_POOF));
    if (kit.once('hit', lsQ(LS_HIT))) kit.jolt(2);

    // The log, standing where it was, wobbling from the blow, then gone in a puff.
    const logOn = e >= LS_POOF + 40 && e < LS_LOG_OFF + 30;
    if (logOn) {
      const wobble = 8 * Math.sin((e - LS_POOF) / 50) * Math.exp(-(e - LS_POOF) / 300);
      kit.back('p11Log', -bx, GROUND - by, wobble, LS_LOG_S, on);
    }
    poof(kit, LS_POOF - 10, -16, 8, 0.9, 700);
    poof(kit, LS_POOF - 10, 16, 6, 0.9, 700);
    poof(kit, LS_POOF - 20, 0, -6, 1.8, 900);
    poof(kit, LS_POOF, 4, -28, 1, 650);
    poof(kit, LS_LOG_OFF, 0, GROUND - 20, 1.3, 520);
    if (kit.once('swap', lsQ(LS_POOF))) {
      kit.jolt(2);
      kit.shout('ボフンッ!', -bx - 10, -56 - by, -8, 'paper', 1.9, 1_000);
      kit.letter('ポコッ', LS_MEET_X - bx - 6, -30 - by, -10);
    }
    if (kit.live && e > LS_POOF) {
      if (LS_BALL_FLIGHT.bounces > LS_BOUNCED.n) {
        LS_BOUNCED.n = LS_BALL_FLIGHT.bounces;
        if (LS_BOUNCED.n <= 2) kit.letter('ポン', BALL.x - bx - 4, BALL.y - by - 16, -6);
      }
    } else LS_BOUNCED.n = 0;

    // Found: far off to the right, arms folded, a glint of self-satisfaction.
    const smug = bell(e, LS_POOF + 400, LS_POOF + 500, LS_WALK - 100, LS_WALK + 50);
    if (smug > 0.01) {
      kit.front('p11Folded', 0, 4 + 4 * (1 - smug), 0, 1, smug);
    } else if (e > LS_WALK && e < 6_700) {
      kit.hand(-23, 13 + 2 * Math.sin(e / 100));
      kit.hand(23, 13 - 2 * Math.sin(e / 100));
    }
    if (kit.once('found', lsQ(LS_REVEAL + 300))) kit.letter('…!?', -bx - 2, -50 - by, -6);
    if (kit.once('smirk', lsQ(LS_SMUG + 300))) {
      kit.shout('ふっ…', 22, -42, 8, 'paper', 1.4, 1_300);
      kit.spawn({ kind: 'glint', life: 600, x: -16, y: -22, scale0: 2, scale1: 0.4, spin: 180 });
    }
    if (kit.once('logOff', lsQ(LS_LOG_OFF))) kit.letter('ボン', -bx + 10, -24 - by, 8);
    if (kit.once('humAgain', lsQ(LS_WALK + 300))) kit.letter('ふんふ〜ん♪', 24, -38, 8);

    return { mouth: smug > 0.1 ? [0.08, 0.75] : e < LS_GLINT || e > LS_WALK + 200 ? [0.08, 0.5] : null, head: null };
  },
};

// ── the run with the arms thrown back ───────────────────────────────────────

const AR_MS = 6_600;
const arQ = (ms: number): number => ms / AR_MS;
const AR_LEAN = 250;
const AR_REV = 700;
const AR_GO = 1_000;
/** Off the right edge of the ledge. */
const AR_OUT = 1_180;
/** The tracking shot: running flat out through the trees. */
const AR_TRACK = 1_250;
const AR_TRACK_END = 2_750;
const AR_TRACK_X = 400;
const AR_SPEED = 0.42;
/** Gone off ahead, the empty ledge, then in from the left and the skid. */
const AR_EMPTY = 2_900;
const AR_IN = 3_650;
const AR_STOP = 3_880;
const AR_STAND = 5_100;
/** Trees along the way, in the world, for the tracking shot. */
const AR_TREES = [420, 520, 590, 700, 790, 880, 980, 1_070, 1_150, 1_260] as const;
const AR_TUFTS = [460, 640, 760, 940, 1_110, 1_230] as const;

function arBodyX(e: number): number {
  if (e < AR_GO) return -6 * bell(e, AR_LEAN, AR_LEAN + 200, AR_REV - 100, AR_REV + 50);
  if (e < AR_TRACK) {
    const t = span(e, AR_GO, AR_OUT);
    return 200 * t * t;
  }
  if (e < AR_TRACK_END) return AR_TRACK_X + AR_SPEED * (e - AR_TRACK);
  if (e < AR_EMPTY) return AR_TRACK_X + AR_SPEED * (e - AR_TRACK) + 0.0006 * (e - AR_TRACK_END) * (e - AR_TRACK_END);
  if (e < AR_IN) return -200;
  // Tearing in from the left; a skid that overshoots a touch and settles.
  const t = span(e, AR_IN, AR_STOP);
  const x = -200 * (1 - t) * (1 - t);
  return e < AR_STOP ? x : 7 * Math.sin(Math.PI * span(e, AR_STOP, AR_STOP + 260)) * (1 - span(e, AR_STOP, AR_STOP + 260));
}

/** A short arm drawn behind the body from the shoulder (sx, sy) to the hand (hx, hy). */
function limb(kit: SuperKit, sx: number, sy: number, hx: number, hy: number, amount: number): void {
  const dx = hx - sx;
  const dy = hy - sy;
  const len = Math.hypot(dx, dy);
  if (len < 14 || amount < 0.3) return;
  kit.back('p11Arm', sx, sy, (Math.atan2(dy, dx) * 180) / Math.PI, 1, smoothstep(0.3, 0.6, amount), len / 14);
}

/**
 * The camera: a slow push in on the lean; a cut to the tracking shot and a
 * cut back to the empty ledge (each a change of scene); an eased push in on
 * the held pose after the skid, and back out as it stands.
 */
function arCamera(kit: SuperKit, e: number): void {
  if (e < AR_TRACK) kit.camera(zlerp(1.05, 1.25, smoothstep(AR_LEAN, AR_GO, e)), 4);
  else if (e < AR_TRACK_END + 80) kit.camera(0.78, kit.body.x + 22, 0, 3);
  else {
    const push = smoothstep(AR_STOP + 200, AR_STOP + 1_000, e);
    const pull = smoothstep(AR_STAND, AR_STAND + 700, e);
    // (Not exactly 1: a cut to the plain framing would leave no camera to mark the cut on.)
    kit.camera(zlerp(zlerp(0.98, 1.4, push), 1.05, pull), -8 * push * (1 - pull));
  }
  if (e >= AR_TRACK && kit.once('trackCut', arQ(AR_TRACK))) kit.cut();
  if (e >= AR_TRACK_END + 80 && kit.once('emptyCut', arQ(AR_TRACK_END + 80))) kit.cut();
}

/**
 * The run. It rocks back, then drops into the lean: far forward, both arms
 * flung straight back behind it, face set. Its legs go to a blur and it is
 * off the right edge in a blink. Tracking alongside: it tears through a wood,
 * trees whipping past, arms back, head level, utterly serious; it pulls ahead
 * out of the shot. The ledge, empty; dust settling, a leaf drifting down. Then
 * it comes tearing in from the left, skids to a stop in the same pose, and
 * holds it, deadly serious, before standing up.
 */
const armsBackSprint: SuperpowerDef = {
  title: 'Arms-Back Sprint',
  costume: { head: 'plateHeadband', body: 'gi' },
  ms: AR_MS,
  pose(p, { e, k }) {
    const rock = bell(e, AR_LEAN - 100, AR_LEAN + 150, AR_LEAN + 250, AR_LEAN + 450);
    const lean = bell(e, AR_LEAN + 250, AR_LEAN + 550, AR_STAND, AR_STAND + 500);
    const rev = bell(e, AR_REV, AR_REV + 100, AR_GO, AR_GO + 40);
    const running = bell(e, AR_GO - 40, AR_GO, AR_STOP, AR_STOP + 80);
    const skid = bell(e, AR_STOP - 60, AR_STOP, AR_STOP + 200, AR_STOP + 420);
    const blink = bell(e, 2_000, 2_030, 2_090, 2_120);
    p.x = lerp(p.x, arBodyX(e), k);
    // Rocking back on its heels first, then the lean.
    p.rot -= 9 * rock * k;
    blend(p, fierce, lean * k);
    p.lid = lerp(p.lid, 0.3, lean * k);
    p.gazeX = lerp(p.gazeX, 1, lean * k);
    p.gazeY = lerp(p.gazeY, 0, lean * k);
    p.rot += 32 * lean * k;
    p.stretch -= 0.05 * lean * k;
    p.y += 3 * lean * k;
    // Revving on the spot, then the bob of the sprint; head level all the same.
    p.y -= 1.8 * Math.abs(Math.sin(e / 26)) * Math.max(rev, running) * k;
    p.x += 0.5 * Math.sin(e / 13) * rev * k;
    // The skid: pitched back on its heels for a moment.
    p.rot -= 14 * skid * k;
    // It never blinks; well, once.
    p.lid = lerp(p.lid, 1, blink * k);
    p.blush *= 1 - lean * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const bx = body.x;
    const by = body.y;
    const lean = bell(e, AR_LEAN + 200, AR_LEAN + 500, AR_STAND, AR_STAND + 500);
    const legs = bell(e, AR_REV, AR_REV + 100, AR_STOP + 80, AR_STOP + 260);
    const on = smoothstep(0, 300, e) * (1 - smoothstep(6_250, 6_550, e));
    arCamera(kit, e);
    // Unseen while it is between shots.
    const away = (e >= AR_OUT && e < AR_TRACK) || (e >= AR_TRACK_END + 80 && e < AR_IN);
    kit.fade(away ? 0 : 1);

    // The wood it runs through, only in the tracking shot: trees behind, grass flicking past in front.
    if (e >= AR_TRACK && e < AR_TRACK_END + 80) {
      for (let i = 0; i < AR_TREES.length; i++) {
        const x = (AR_TREES[i] ?? 0) - bx;
        if (x < -170 || x > 170) continue;
        kit.back(i % 2 === 0 ? 'trunk' : 'p08Tree', x, GROUND - 4 - by, 0, i % 2 === 0 ? 1.5 : 1.25, on);
      }
      for (const t of AR_TUFTS) {
        const x = t - bx;
        if (x > -170 && x < 170) kit.front('p08Grass', x, GROUND - by, -20, 1.6, on);
      }
      if (tick(kit, 2, 70)) kit.spawn({ kind: 'leafBit', life: 700, x: 60 + 60 * kit.random(), y: -60 + 50 * kit.random(), vx: -260, vy: 30, spin: 400, scale0: 1.5, scale1: 1.5 });
    }

    if (!away) {
      // Arms flung straight back, fluttering in the wind of it.
      if (lean > 0.01) {
        const flutter = legs * Math.sin(e / 30);
        const ax = lerp(-23, -37, lean);
        const ay = lerp(12, -2 + flutter, lean);
        const bx2 = lerp(23, -34, lean);
        const by2 = lerp(12, 8 - flutter, lean);
        // Stubby arms from the shoulders behind it to the hands, so they read as limbs.
        limb(kit, -14, -3, ax, ay, lean);
        limb(kit, -12, 7, bx2, by2, lean);
        kit.hand(ax, ay);
        kit.hand(bx2, by2);
      } else if (e > AR_STAND) {
        kit.hand(-24, 12);
        kit.hand(24, 12);
      }
      // Legs gone to a blur.
      if (legs > 0.01) {
        kit.front('p11Wheel', 6, 24, Math.floor(e / 40) % 2 === 0 ? 0 : 180, 1.15, legs);
        const a = e / 20;
        kit.front('foot', 6 + 11 * Math.cos(a), 24 + 3.4 * Math.sin(a), 0, 1.15, legs);
        kit.front('foot', 6 - 11 * Math.cos(a), 24 - 3.4 * Math.sin(a), 0, 1.15, legs);
      }
      if (legs > 0.3 && tick(kit, 0, 60)) {
        kit.spawn({ kind: 'dust', life: 520, x: -14 - 8 * kit.random(), y: 22, vx: -60 - 50 * kit.random(), vy: -14 - 12 * kit.random(), scale0: 1.3, scale1: 2.6 });
      }
      const running = (e > AR_GO && e < AR_OUT) || (e > AR_TRACK && e < AR_TRACK_END + 80) || (e > AR_IN && e < AR_STOP);
      if (running && tick(kit, 1, 35)) {
        kit.spawn({ kind: 'dashLine', life: 220, x: -36 - 50 * kit.random(), y: -30 + 52 * kit.random(), vx: -300, scale0: 1.3, scale1: 0.7 });
      }
    }
    if (kit.once('rev', arQ(AR_REV + 50))) kit.letter('ドドドド', -44, 30, -6);
    if (kit.once('go', arQ(AR_GO))) {
      kit.shout('シュバッ!', 20, -48, 8, 'paper', 1.6, 800);
      for (let n = 0; n < 6; n++) kit.spawn({ kind: 'dust', life: 1_100, x: -12 + 6 * n, y: 22, vx: -20 + 10 * n, vy: -10 - 6 * kit.random(), scale0: 2, scale1: 3.6 });
    }
    if (kit.once('track', arQ(AR_TRACK + 300))) kit.shout('ザザザザ', -50, 30, -6, 'paper', 1.4, 900);
    if (kit.once('ahead', arQ(AR_TRACK_END - 50))) kit.shout('ギュンッ', 30, -46, 8, 'paper', 1.4, 600);
    // The empty ledge: the wind, a leaf drifting down.
    if (kit.once('wind', arQ(AR_EMPTY + 100))) kit.letter('ヒュウウ…', -30 - bx, -20 - by, -6);
    if (kit.once('leaf', arQ(AR_EMPTY))) {
      kit.spawn({ kind: 'leafBit', life: 1_600, x: 50 - bx, y: -50 - by, vx: -45, vy: 26, wobble: 7, wobbleRate: 5, scale0: 1.8, scale1: 1.8, spin: 160 });
    }
    // In from the left and a skid.
    if (kit.once('skid', arQ(AR_STOP))) {
      kit.jolt(2);
      kit.shout('ズザザッ', -44, 34, -4, 'paper', 1.4, 900);
      for (let n = 0; n < 6; n++) kit.spawn({ kind: 'dust', life: 700, x: -2 + 5 * n, y: 23, vx: 40 + 50 * kit.random(), vy: -18 - 12 * kit.random(), scale0: 1.5, scale1: 2.8 });
    }
    if (kit.once('serious', arQ(AR_STOP + 500))) {
      kit.shout('キリッ', 24, -40, 10, 'fxWhite', 1.3, 1_000);
      kit.spawn({ kind: 'glint', life: 400, x: -12, y: -10, scale0: 1.5, scale1: 0.3, spin: 180 });
    }
    if (kit.once('stand', arQ(AR_STAND + 500))) kit.letter('ふう', 26, -36, 8);

    return { mouth: lean > 0.3 ? [0.06, 0] : null, head: null };
  },
};

// ── the copying eyes ────────────────────────────────────────────────────────

const SE_MS = 8_200;
const seQ = (ms: number): number => ms / SE_MS;
/** The rival, in the world, well off to its left, facing it. */
const RIVAL_X = -96;
const RIVAL_S = 1;
const SE_SHUT = 400;
const SE_OPEN = 1_350;
const SE_WIDE = 2_350;
/** The rival shows its signs alone, slowly, while the red eyes watch. */
const SE_SHOW = 2_550;
const SE_SHOW_STEP = 380;
/** Then it goes fast, and the red eyes match every sign at the same instant. */
const SE_DUEL = 3_900;
const SE_DUEL_STEP = 250;
const SE_DUEL_END = SE_DUEL + 6 * SE_DUEL_STEP;
const SE_GAPE = 5_550;
const SE_RED_OFF = 6_050;
const SE_RUB = 6_150;
/** The signs, in order: the rival's alone, then the flurry. */
const SIGNS = ['p11SignTiger', 'p11SignBird', 'p11SignCap', 'p11SignCross'] as const;
const SIGNS_O = ['p11SignTigerO', 'p11SignBirdO', 'p11SignCapO', 'p11SignCrossO'] as const;
const SHOW_ORDER = [0, 1, 2] as const;
const SHOW_NAMES = ['show0', 'show1', 'show2'] as const;
const DUEL_ORDER = [3, 0, 2, 1, 3, 0] as const;
/** Three leaves drifting down between them: where they start, in the world. */
const LEAF_X = [-58, -30, 22];
const LEAF_Y = [-92, -120, -104];

/** Which sign the rival is making, or -1; `alone` says whether this is the slow showing. */
function rivalSign(e: number): number {
  if (e >= SE_SHOW && e < SE_SHOW + 3 * SE_SHOW_STEP) return SHOW_ORDER[Math.floor((e - SE_SHOW) / SE_SHOW_STEP)] ?? -1;
  return duelSign(e);
}
/** Which sign both are making in the flurry, or -1. */
function duelSign(e: number): number {
  if (e < SE_DUEL || e >= SE_DUEL_END + 200) return -1;
  return DUEL_ORDER[Math.min(5, Math.floor((e - SE_DUEL) / SE_DUEL_STEP))] ?? -1;
}
/** Time as the world feels it: slowed almost to a stop while the red eyes watch. */
function slowTime(e: number): number {
  if (e < SE_OPEN) return e;
  if (e < SE_RED_OFF) return SE_OPEN + 0.06 * (e - SE_OPEN);
  return SE_OPEN + 0.06 * (SE_RED_OFF - SE_OPEN) + (e - SE_RED_OFF);
}
/** How far round the comma marks have turned, in degrees: whirling as they open, then a steady turn. */
function commaTurn(e: number): number {
  const t = Math.max(0, (e - SE_OPEN) / 1_000);
  return 120 * t + 720 * (1 - Math.exp(-t / 0.3));
}

/**
 * The camera: a slow push all the way in on one eye while it is shut, landing
 * as it opens red; a cut out to the wide behind a white flash; a slow push in
 * on the rival's gape, and a slow pan home.
 */
function seCamera(kit: SuperKit, e: number): void {
  if (e < SE_WIDE) {
    const push = smoothstep(SE_SHUT, SE_OPEN + 250, e);
    kit.camera(zlerp(1, 2.6, push), lerp(0, kit.body.eyes[0].x + 2, push));
  } else {
    const gape = span(e, SE_GAPE - 150, SE_GAPE + 450);
    const home = smoothstep(SE_RED_OFF, SE_RED_OFF + 800, e);
    const z = zlerp(zlerp(lerp(0.66, 0.76, smoothstep(SE_DUEL, SE_DUEL_END, e)), 1.3, gape), 1.15, home);
    kit.camera(z, lerp(lerp(-48, RIVAL_X + 4, smoothstep(0, 1, gape)), 0, home));
  }
  if (kit.once('wideCut', seQ(SE_WIDE))) kit.cut();
}

/**
 * The copying eyes. It shuts its eyes and gathers itself. Close on one eye:
 * it opens red, three comma marks round the pupil whirling and then turning
 * steadily. Wide: everything slows, leaves hanging almost still in the air
 * between it and a rival off to the left. The rival makes three hand signs;
 * it watches every one. Then the rival goes fast, and it makes the very same
 * signs at the very same instant, mirrored, even shouting the same words in
 * the same breath. The rival gapes. The red fades, and it rubs its aching
 * eyes.
 */
const mirrorSightEyes: SuperpowerDef = {
  title: 'Mirror-Sight Eyes',
  costume: { head: 'plateHeadband', body: 'gi' },
  ms: SE_MS,
  pose(p, { e, k }) {
    const turn = smoothstep(0, 400, e) * (1 - smoothstep(SE_RUB - 200, SE_RUB, e));
    const shut = bell(e, SE_SHUT, SE_SHUT + 200, SE_OPEN - 60, SE_OPEN);
    const red = bell(e, SE_OPEN, SE_OPEN + 40, SE_RED_OFF - 100, SE_RED_OFF + 100);
    const pop = bell(e, SE_OPEN, SE_OPEN + 30, SE_OPEN + 160, SE_OPEN + 450);
    const duel = bell(e, SE_DUEL - 100, SE_DUEL, SE_DUEL_END, SE_DUEL_END + 300);
    const rub = bell(e, SE_RUB, SE_RUB + 200, 7_500, 7_800);
    // Turned to the rival throughout.
    p.gazeX = lerp(p.gazeX, -0.85, turn * k);
    p.gazeY = lerp(p.gazeY, 0.1, turn * k);
    // Eyes shut, gathering itself.
    blend(p, asleep, shut * k);
    p.y += 1.5 * shut * k;
    // Open, red: wide for an instant, then cool and level.
    blend(p, halfLid, 0.6 * red * k);
    blend(p, fierce, 0.5 * red * k);
    blend(p, wide, pop * k);
    p.stretch += 0.05 * pop * k;
    // Matching the rival: a little jerk at each sign.
    const n = e > SE_DUEL ? (e - SE_DUEL) % SE_DUEL_STEP : SE_DUEL_STEP;
    p.y += 1.4 * bell(n, 0, 30, 80, 180) * duel * k;
    p.rot += 3 * Math.sin((e - SE_DUEL) / 80) * duel * k;
    // Aching eyes.
    blend(p, squeeze, rub * k);
    blend(p, sad, 0.4 * rub * k);
    p.y += 2 * rub * k;
    p.rot -= 4 * rub * k;
    p.blush *= 1 - red * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const bx = body.x;
    const by = body.y;
    const on = smoothstep(0, 350, e) * (1 - smoothstep(7_800, 8_150, e));
    const red = bell(e, SE_OPEN, SE_OPEN + 40, SE_RED_OFF - 100, SE_RED_OFF + 100);
    seCamera(kit, e);

    // The eyes: red, glowing a little, the comma marks turning over each.
    if (red > 0.5) kit.eyes('fxRed');
    if (red > 0.01) {
      const turn = commaTurn(e);
      const flare = 1 + 0.5 * bell(e, SE_OPEN, SE_OPEN + 40, SE_OPEN + 200, SE_OPEN + 700);
      for (const eye of body.eyes) {
        kit.back('p11EyeGlow', eye.x, eye.y, 0, flare, 0.7 * red);
        kit.front('p11Commas', eye.x, eye.y, turn, 1, red);
      }
      // The world dims round the moment.
      kit.back('veilDark', -48, 0, 0, 1.4, 0.4 * red);
    }
    if (kit.once('open', seQ(SE_OPEN))) {
      kit.shout('ギンッ', 6, -14, 8, 'fxRed', 0.8, 900);
    }
    if (kit.once('focus', seQ(SE_SHUT + 200))) kit.letter('スゥ…', 22, -38, 8);
    // The white flash that hides the cut out to the wide: a frame of white, then it shrinks away.
    const white = e >= SE_WIDE && e < SE_WIDE + 130 ? (e < SE_WIDE + 50 ? 1 : 1 - span(e, SE_WIDE + 50, SE_WIDE + 130)) : 0;
    if (white > 0.01) kit.front('veilWhite', -48 - bx, -30 - by, 0, 1.8 * white, 1);
    kit.flash(bell(e, SE_WIDE - 10, SE_WIDE, SE_WIDE + 40, SE_WIDE + 100));

    // The leaves: falling, then hanging almost still, then falling again.
    const tw = slowTime(e);
    for (let i = 0; i < 3; i++) {
      const y = (LEAF_Y[i] ?? 0) + (34 * tw) / 1_000;
      if (y > GROUND - 2) continue;
      const x = (LEAF_X[i] ?? 0) + 8 * Math.sin(tw / 300 + i * 2);
      kit.back('leafBit', x - bx, y - by, 50 * Math.sin(tw / 380 + i), 2.2, on);
    }

    // The rival, its hands or its signs, mirrored to face it.
    const rx = RIVAL_X - bx;
    const ry = GROUND - by;
    const gasp = bell(e, SE_GAPE - 100, SE_GAPE, 7_200, 7_500);
    // The rival goes once the camera has panned off it, so it never lingers by the mascot.
    const rivalOn = on * (1 - smoothstep(SE_RED_OFF + 550, SE_RED_OFF + 850, e));
    kit.front(gasp > 0.5 ? 'p11RivalGasp' : 'p11Rival', rx, ry - 3 * gasp, 0, RIVAL_S * (0.5 + 0.5 * rivalOn), rivalOn, -1);
    const theirs = rivalSign(e);
    if (theirs >= 0) {
      kit.front(SIGNS_O[theirs] ?? 'p11SignTigerO', rx + 3, ry - 5, 0, 0.95, rivalOn, -1);
    } else if (rivalOn > 0.01) {
      kit.front('p11RivalHand', rx - 16, ry - 14 - 6 * gasp, 0, 1, rivalOn);
      kit.front('p11RivalHand', rx + 16, ry - 14 - 6 * gasp, 0, 1, rivalOn);
    }
    for (let i = 0; i < 3; i++) {
      if (kit.once(SHOW_NAMES[i] ?? 'show', seQ(SE_SHOW + i * SE_SHOW_STEP))) kit.letter('ッ', rx + 14, ry - 52, 8);
    }

    // Its own hands: the very same signs at the very same instant, with a blur between them.
    const mine = duelSign(e);
    if (mine >= 0) {
      const since = (e - SE_DUEL) % SE_DUEL_STEP;
      const pop = 1 + 0.1 * bell(since, 0, 25, 50, 140);
      const prev = since < 90 && e > SE_DUEL + SE_DUEL_STEP ? DUEL_ORDER[Math.floor((e - SE_DUEL) / SE_DUEL_STEP) - 1] : undefined;
      if (prev !== undefined) {
        kit.front(SIGNS[prev] ?? 'p11SignTiger', -3, 19, -10, 1.2, 0.35 * (1 - since / 90));
        kit.front(SIGNS_O[prev] ?? 'p11SignTigerO', rx + 6, ry - 7, 10, 0.95, 0.35 * (1 - since / 90), -1);
      }
      kit.front(SIGNS[mine] ?? 'p11SignTiger', 0, 18, 0, 1.2 * pop, on);
    } else if (e > SE_WIDE && e < SE_RUB) {
      kit.hand(-24, 12);
      kit.hand(24, 12);
    }
    if (kit.once('flurry', seQ(SE_DUEL + 100))) {
      kit.shout('シュババババッ', rx + 4, ry - 74, -6, 'paper', 1.4, 1_300);
      kit.shout('シュババババッ', 0, -48, 6, 'fxRed', 1.4, 1_300);
    }
    // The same words in the same breath.
    if (kit.once('same', seQ(SE_DUEL + 3 * SE_DUEL_STEP))) {
      kit.shout('まねするな!', rx + 6, ry - 60, -8, 'fxOrange', 1.3, 800);
      kit.shout('まねするな!', 4, -36, 8, 'fxRed', 1.3, 800);
    }
    if (kit.once('gape', seQ(SE_GAPE))) {
      kit.shout('!?', rx + 22, ry - 54, 10, 'fxOrange', 1.8, 1_000);
      kit.spawn({ kind: 'drop', life: 800, x: rx + 18, y: ry - 34, vy: 14, scale0: 1, scale1: 1.1 });
    }

    // Aching eyes: a hand rubbing one, then the other.
    const rub = bell(e, SE_RUB, SE_RUB + 200, 7_450, 7_700);
    if (rub > 0.01) {
      const eye = body.eyes[e < 6_800 ? 0 : 1];
      const a = e / 55;
      kit.hand(lerp(eye.x < 0 ? -24 : 24, eye.x + 2.5 * Math.cos(a), rub), lerp(12, eye.y + 4 + 2 * Math.sin(a), rub));
      kit.hand(eye.x < 0 ? 24 : -24, 12);
      kit.front('p11Strain', 0, -32, 0, 1.3, rub * (Math.floor(e / 160) % 2 === 0 ? 1 : 0.6));
    }
    if (kit.once('ache', seQ(SE_RUB + 300))) {
      kit.sweat();
      kit.letter('しょぼしょぼ…', 28, -40, 8);
    }

    const same = bell(e, SE_DUEL + 3 * SE_DUEL_STEP - 30, SE_DUEL + 3 * SE_DUEL_STEP, SE_DUEL + 3 * SE_DUEL_STEP + 400, SE_DUEL + 3 * SE_DUEL_STEP + 500);
    return { mouth: same > 0.1 ? [0.6 * same, 0.2] : rub > 0.3 ? [0.16, 0] : null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { cloneBuiltWindSphere, crowdOfCopies, handHeldLightningRush, logStandInSwap, armsBackSprint, mirrorSightEyes };
