/**
 * Superpower pack 15. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Modern action: a quiet one whose feelings are counted until they burst, a
 * punch that changes the weather, half ice and half fire, a starter cord, a
 * rank of shadow knights called up by a word, and a floating blue window.
 *
 * Every beat is worked out in milliseconds and turned into a fraction of the
 * move, so the fast things (a flash, a punch, a pull) keep their real speed.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';
import { jitter, springAt, tossAt } from '../physics';
import type { Flight } from '../physics';
import type { SpriteKind } from '../shapes';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
/** Where the ledge it stands on is, in body units. */
const GROUND = 26;

/** Eased with a little overshoot, for things that pop up and settle. */
function pop(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
}

/** Bell-shaped in milliseconds: 0 outside `a..d`, 1 across `b..c`. */
const bellMs = (ms: number, a: number, b: number, c: number, d: number): number => bell(ms, a, b, c, d);

const DIGITS: readonly SpriteKind[] = ['p15D0', 'p15D1', 'p15D2', 'p15D3', 'p15D4', 'p15D5', 'p15D6', 'p15D7', 'p15D8', 'p15D9'];
const DIGIT_STEP = 7.4;

/** A number in the readout's lettering, centred on `x, y` (relative to the body), with a percent sign if asked. */
function drawNumber(kit: SuperKit, n: number, x: number, y: number, s: number, o: number, pct: boolean): void {
  const count = n >= 100 ? 3 : n >= 10 ? 2 : 1;
  const step = DIGIT_STEP * s;
  let cx = x - ((count + (pct ? 1 : 0) - 1) * step) / 2;
  let div = count === 3 ? 100 : count === 2 ? 10 : 1;
  while (div >= 1) {
    kit.front(DIGITS[Math.floor(n / div) % 10] ?? 'p15D0', cx, y, 0, s, o);
    cx += step;
    div /= 10;
  }
  if (pct) kit.front('p15Pct', cx, y, 0, s, o);
}

// ─────────────────────────────────────────────────────────────────────────────
// Holding it all in until the count reaches a hundred.
// ─────────────────────────────────────────────────────────────────────────────

const BURST_MS = 7_600;
/** The bumps that push the count up: when each lands, from which side, how high, and the count after it. */
const BUMP_AT = [800, 1_500, 2_100, 2_600, 3_000] as const;
const BUMP_SIDE = [1, -1, 1, -1, 1] as const;
const BUMP_Y = [-14, -6, -18, -2, -11] as const;
const COUNT = [12, 31, 54, 78, 93, 99] as const;
/** The count turns over to a hundred, then the word under it, then the burst. */
const HUNDRED = 3_500;
const WORD = 3_650;
const BLAST = 4_000;
/** The power gives out and everything it held up comes down; the last rock was right over its head. */
const SPENT = 5_800;
const BONK_DROP = 6_000;
/** Where the readout floats, in the world. */
const READ_X = 31;
const READ_Y = -40;
/** The rocks lying about, in the world: where they lie, how big, where the burst holds them, and their turn to fall. The last one ends on its head. */
const ROCK_X = [-122, -86, -60, -42, 46, 72, 100, 128, 30] as const;
const ROCK_S = [2.0, 1.2, 1.6, 0.75, 0.9, 1.3, 2.2, 1.4, 0.85] as const;
const ROCK_UP_X = [-112, -92, -54, -30, 36, 76, 104, 116, 2] as const;
const ROCK_UP_Y = [-58, -104, -34, -126, -88, -48, -96, -66, -146] as const;
const ROCK_TURN = [3, 0, 6, 1, 4, 7, 2, 5, 0] as const;
/** How far below its centre a rock's underside is, at size 1. */
const ROCK_R = 5.4;
const ROCK_G = 760;
const BONK_I = 8;
/** Where the falling rock's centre meets the top of its head, in the world. */
const HEAD_HIT = -30;

const HELD = { x: 0, y: 0, rot: 0 };
/** Where a rock is while the power holds it (or before it is lifted), in the world. */
function rockHeld(i: number, ms: number): typeof HELD {
  const s = ROCK_S[i] ?? 1;
  const up = pop((ms - BLAST - 45 * i) / 900);
  const sway = clamp((ms - BLAST) / 700, 0, 1);
  HELD.x = lerp(ROCK_X[i] ?? 0, (ROCK_UP_X[i] ?? 0) + 5 * Math.sin(ms / 420 + i) * sway, up);
  HELD.y = lerp(GROUND - ROCK_R * s, (ROCK_UP_Y[i] ?? 0) + 4 * Math.sin(ms / 310 + 2 * i) * sway, up);
  HELD.rot = 25 * i + Math.max(0, ms - BLAST) * 0.05 * (i % 2 === 0 ? 1 : -1);
  return HELD;
}
const BONK_FROM_X = rockHeld(BONK_I, BONK_DROP).x;
const BONK_FROM_Y = rockHeld(BONK_I, BONK_DROP).y;
const BONK_FROM_ROT = rockHeld(BONK_I, BONK_DROP).rot;
/** The instant the last rock lands on its head. */
const BONK = BONK_DROP + 1_000 * Math.sqrt((2 * (HEAD_HIT - BONK_FROM_Y)) / ROCK_G);
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

const BURST = { calm: 0, stress: 0, held: 0, snap: 0, burst: 0, high: 0, spent: 0, bonk: 0, dazed: 0 };

function burstBeats(ms: number): typeof BURST {
  BURST.calm = smoothstep(150, 500, ms) * (1 - smoothstep(HUNDRED + 150, BLAST, ms));
  BURST.stress = smoothstep(700, 3_000, ms) * (1 - smoothstep(HUNDRED + 150, BLAST, ms));
  BURST.held = bellMs(ms, 3_000, 3_150, HUNDRED, HUNDRED + 100);
  BURST.snap = bellMs(ms, HUNDRED, HUNDRED + 60, BLAST, BLAST + 40);
  BURST.burst = bellMs(ms, BLAST - 10, BLAST + 30, SPENT, SPENT + 200);
  BURST.high = bellMs(ms, BLAST - 10, BLAST + 30, BLAST + 400, BLAST + 900);
  BURST.spent = bellMs(ms, SPENT + 50, SPENT + 400, BONK - 40, BONK);
  BURST.bonk = bellMs(ms, BONK, BONK + 40, BONK + 260, BONK + 500);
  BURST.dazed = bellMs(ms, BONK + 250, BONK + 450, 7_150, 7_550);
  return BURST;
}

/** How hard the last bump still rocks it: a kick that dies away, signed by the side it came from. */
function jolt(ms: number): number {
  let push = 0;
  for (let i = 0; i < BUMP_AT.length; i++) {
    const t = ms - (BUMP_AT[i] ?? 0);
    if (t > 0 && t < 600) push -= (BUMP_SIDE[i] ?? 1) * springAt(t / 1_000, 2.6, 7) * Math.min(1, t / 40);
  }
  return push;
}

/** The count showing at this moment. */
function countAt(ms: number): number {
  let n: number = COUNT[0];
  for (let i = 0; i < BUMP_AT.length; i++) if (ms >= (BUMP_AT[i] ?? 0)) n = COUNT[i + 1] ?? n;
  return n;
}

/**
 * The count. It stands deadpan under a black bowl-cut fringe while stones
 * bounce off it; with every knock a readout beside it ticks up in a jump,
 * 12, 31, 54, 78, 93, and the shadow over its eyes deepens as it keeps it
 * in, trembling, the picture pushing in on it. 99 holds. The readout turns
 * over to 100 and a single word appears under it. A white frame, and we are
 * far back: its hair thrown straight up, eyes blank white, a column of light
 * going up out of it into a darkened sky, swirls of pink, violet and cyan,
 * the ground split, and every rock for a hundred paces lifted into the air
 * and hanging. Then the power gives out: the rocks come down, bounce and
 * lie, it sags, spent, and the last one comes down on its head. 1%.
 */
const hundredPercentBurst: SuperpowerDef = {
  title: 'Hundred Percent Burst',
  costume: { body: 'schoolJacket' },
  ms: BURST_MS,
  pose(p, { q, e, k }) {
    const ms = q * BURST_MS;
    const b = burstBeats(ms);
    // Holding it in: flat, lidded, giving nothing away, but shaking more and more.
    blend(p, halfLid, b.calm * k);
    p.lid = lerp(p.lid, 0.66, b.stress * k);
    p.gazeX = lerp(p.gazeX, 0, b.calm * k);
    p.gazeY = lerp(p.gazeY, 0.15, b.calm * k);
    p.x += 3.4 * jolt(ms) * b.calm * k;
    p.rot += 6 * jolt(ms) * b.calm * k;
    p.x += (0.2 + 0.7 * b.stress + 0.8 * b.held) * jitter(e, 1) * b.stress * k;
    p.pear += 0.1 * b.stress * k;
    p.blush *= 1 - b.calm * k;
    // A hundred: the eyes snap open.
    blend(p, wide, b.snap * k);
    p.stretch += 0.04 * b.snap * k;
    // The burst: eyes wide and blank, lifted off the ground, stretched tall, humming.
    blend(p, wide, b.burst * k);
    p.gazeX = lerp(p.gazeX, 0, b.burst * k);
    p.gazeY = lerp(p.gazeY, 0, b.burst * k);
    p.y -= (9 + 1.5 * Math.sin(e / 150)) * b.burst * k;
    p.stretch += (0.05 + 0.06 * b.high) * b.burst * k;
    p.x += 0.8 * jitter(e, 3) * b.high * k;
    // Spent: sagging back down, heavy-lidded.
    blend(p, halfLid, b.spent * k);
    p.lid = lerp(p.lid, 0.55, b.spent * k);
    p.gazeY = lerp(p.gazeY, 0.3, b.spent * k);
    p.pear += 0.18 * b.spent * k;
    p.stretch -= 0.05 * b.spent * k;
    p.y += 2 * b.spent * k;
    // Bonked flat, then a little dazed.
    blend(p, squeeze, b.bonk * k);
    p.y += 3 * b.bonk * k;
    p.stretch -= 0.16 * b.bonk * k;
    blend(p, halfLid, b.dazed * k);
    p.gazeY = lerp(p.gazeY, -0.4, b.dazed * k);
    p.rot += 4 * Math.sin(e / 160) * b.dazed * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * BURST_MS;
    const b = burstBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const gy = GROUND - by;

    // The shots: beside it with the readout, pushing in on the shadowed eyes as the count climbs;
    // far back and looking up for the burst; back in as everything comes down.
    if (ms < BLAST) {
      const push = smoothstep(1_100, 3_700, ms);
      kit.camera(lerp(1, 1.4, push), lerp(14, 6, push), -12);
    } else if (ms < SPENT) kit.camera(0.5, 0, -48);
    else if (ms < BONK - 260) kit.camera(0.62, 0, -36);
    else kit.camera(1, 10, -14);
    // The white frame hides a hard cut straight out to the wide shot.
    if (kit.once('blastCut', BLAST / BURST_MS)) kit.cut();
    kit.shake(0.35 * b.stress + 0.9 * b.held + 1.6 * b.burst * (0.4 + 0.6 * b.high));

    // Its hair: a bowl-cut fringe over its eyes, thrown straight up while the power holds.
    const hair = smoothstep(0, 300, ms) * (1 - smoothstep(7_050, 7_350, ms));
    const up = ms >= BLAST && ms < SPENT + 200;
    const gloom = b.calm * (0.45 + 0.55 * b.stress) * (1 - b.snap);
    if (gloom > 0.02) kit.front('p15Gloom', 0, 0, kit.body.rot, 1, gloom);
    if (up) kit.front(Math.floor(e / 90) % 2 === 0 ? 'p15HairUpA' : 'p15HairUpB', 0, 0, kit.body.rot, 1 + 0.04 * Math.sin(e / 50), hair);
    else if (hair > 0.01) kit.front('p15Bowl', 0, 0, kit.body.rot, 1, hair);

    // Hands: at its sides, trembling; lifted out and open in the burst; hanging when spent; rubbing its head after.
    const hands = smoothstep(150, 450, ms) * (1 - smoothstep(7_050, 7_350, ms));
    if (hands > 0.02) {
      const tr = (0.3 + 1.2 * b.held) * jitter(e, 5) * b.stress;
      const rub = smoothstep(BONK + 150, BONK + 350, ms) * (1 - smoothstep(7_100, 7_400, ms));
      const lift = 2 - 4 * b.high;
      const ly = lerp(12, lift, b.burst) + 4 * b.spent;
      kit.hand(lerp(-27 + tr, -38, b.burst), ly);
      kit.hand(lerp(lerp(27 + tr, 38, b.burst), 9 + 2 * Math.sin(e / 60), rub), lerp(ly, -27, rub));
    }

    // Small stones thrown in from either side bounce off it and lie where they fall.
    for (let i = 0; i < BUMP_AT.length; i++) {
      const at = BUMP_AT[i] ?? 0;
      const side = BUMP_SIDE[i] ?? 1;
      const y = BUMP_Y[i] ?? 0;
      if (kit.once(`throw${i}`, (at - 150) / BURST_MS)) {
        kit.spawn({ kind: 'pebble', life: 160, x: side * 90 - bx, y, vx: -side * 430, scale0: 1.5, scale1: 1.5, spin: 700 });
      }
      if (kit.once(`hit${i}`, at / BURST_MS)) {
        kit.spawn({ kind: 'pebble', life: 3_000, x: side * 27, y, vx: side * (70 + 40 * kit.random()), vy: -120, gravity: 600, floor: gy - 2, bounce: 0.4, scale0: 1.5, scale1: 1.4, spin: side * 500 });
        kit.spawn({ kind: 'spark', life: 200, x: side * 26, y, scale0: 1, scale1: 0.3 });
        if (i === 0) kit.shout('コツ', side * 40, -30, 8, 'paper', 0.9, 600);
        if (i === 3) kit.shout('ゴッ', side * 42, -14, -8, 'paper', 1, 600);
      }
    }

    // The readout: the count ticking up in jumps, each new number popping in; 100, and the word under it.
    const shown = smoothstep(250, 550, ms) * (1 - smoothstep(BLAST + 20, BLAST + 60, ms));
    if (shown > 0.02) {
      let since = ms - 250;
      for (let i = 0; i < BUMP_AT.length; i++) if (ms >= (BUMP_AT[i] ?? 0)) since = ms - (BUMP_AT[i] ?? 0);
      const hundred = ms >= HUNDRED;
      if (hundred) since = ms - HUNDRED;
      const n = hundred ? 100 : countAt(ms);
      const bump = 1 + (hundred ? 0.35 : 0.3) * (1 - smoothstep(0, 180, since));
      const shake = (0.3 + 1.2 * b.stress + 1.2 * b.held) * Math.sin(e / 17);
      drawNumber(kit, n, READ_X - bx + shake * b.stress, READ_Y - by, (hundred ? 1.2 : 1.05) * bump, shown, true);
    }
    if (kit.once('word', WORD / BURST_MS)) kit.shout('怒り', READ_X - 2, READ_Y + 17, -4, 'fxRed', 1.6, 650);

    // The world darkens and the power goes up out of it in a column, swirling.
    if (b.burst > 0.01) {
      const flick = Math.floor(e / 70) % 2 === 0;
      kit.back('veilDark', 0, -30, 0, 2.3, 0.7 * b.burst);
      kit.back('p15Column', 0, 4, -90, (1 + 0.35 * b.high) * (0.95 + 0.05 * Math.sin(e / 40)), b.burst, 4.6);
      kit.back(flick ? 'p15PsyA' : 'p15PsyB', 0, 0, (ms / 10) % 360, (1.45 + 0.5 * b.high + 0.05 * Math.sin(e / 60)) * (0.4 + 0.6 * b.burst), Math.min(1, b.burst * 1.4));
      kit.back(Math.floor(e / 110) % 2 === 0 ? 'p15ScribA' : 'p15ScribB', 0, 0, -(ms / 7) % 360, 1.7 + 0.25 * b.high, b.burst);
      kit.eyes('fxWhite');
      kit.tint('fxWhite', 0.1 * b.burst);
      if (b.burst > 0.4 && kit.every(55)) {
        const a = kit.random() * Math.PI * 2;
        const r = kit.random();
        kit.spawn({ kind: r < 0.4 ? 'p15ShardA' : r < 0.75 ? 'p15ShardB' : 'p15ShardC', life: 1_000, x: 36 * Math.cos(a), y: 36 * Math.sin(a), vx: 260 * Math.cos(a), vy: 260 * Math.sin(a) - 40, drag: 2.6, scale0: 1.9, scale1: 0.5, rot0: a * DEG + 90, spin: 200 * kit.flip() });
      }
      // Grit lifting off the ground all round, rising into the column of air.
      if (b.burst > 0.4 && kit.every(80, 'burst')) {
        kit.spawn({ kind: 'pebble', life: 1_600, x: -130 + 260 * kit.random() - bx, y: gy - 2, vx: 10 * kit.flip(), vy: -80 - 90 * kit.random(), drag: 0.7, scale0: 0.8 + 0.9 * kit.random(), scale1: 0.6, spin: 200 * kit.flip() });
      }
    }
    // The ground split where it stood: lit while the power holds, cold after.
    const crack = smoothstep(BLAST, BLAST + 60, ms) * (1 - smoothstep(7_000, 7_350, ms));
    if (crack > 0.01) kit.back(ms < SPENT + 150 ? 'p15Crack' : 'p15CrackCold', -bx, gy, 0, 2.3, crack);

    // The burst: a white frame, a ring tearing outward, the ground's dust thrown clear.
    kit.flash(bellMs(ms, BLAST - 10, BLAST + 10, BLAST + 60, BLAST + 120));
    const white = bellMs(ms, BLAST - 10, BLAST, BLAST + 50, BLAST + 110);
    if (white > 0.01) kit.front('veilWhite', 0, -20, 0, 1.7 * (0.55 + 0.45 * white), white);
    if (kit.once('blast', BLAST / BURST_MS)) {
      kit.jolt(9);
      kit.spawn({ kind: 'shockRing', life: 450, scale0: 1.5, scale1: 6 });
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'dust', life: 900, x: side * (14 + 10 * kit.random()), y: gy - 3, vx: side * (180 + 160 * kit.random()), vy: -20 * kit.random(), drag: 3, scale0: 1.6, scale1: 3.4 });
      }
    }
    if (kit.once('rumble', (BLAST + 500) / BURST_MS)) kit.shout('ゴゴゴゴ', -76, -96, -8, 'fxPurple', 2.2, 1_300);

    // The rocks: lying about, lifted by the burst, dropped when it gives out; the last lands on its head.
    const rockFade = smoothstep(0, 300, ms) * (1 - smoothstep(7_050, 7_350, ms));
    for (let i = 0; i < ROCK_X.length; i++) {
      const s = ROCK_S[i] ?? 1;
      const floor = GROUND - ROCK_R * s;
      const bonker = i === BONK_I;
      const dropAt = bonker ? BONK_DROP : SPENT + 50 * (ROCK_TURN[i] ?? 0);
      let x: number;
      let y: number;
      let rot: number;
      let lit = false;
      if (ms < dropAt) {
        const h = rockHeld(i, ms);
        x = h.x;
        y = h.y;
        rot = h.rot;
        lit = ms > BLAST;
      } else if (!bonker) {
        const h = rockHeld(i, dropAt);
        const fx = h.x;
        const fy = h.y;
        const fr = h.rot;
        const f = tossAt((ms - dropAt) / 1_000, { x: fx, y: fy, vx: 0, vy: 0, gravity: ROCK_G, floor, bounce: 0.3, grip: 0.5, spin: i % 2 === 0 ? 90 : -90 }, FLIGHT);
        x = f.x;
        y = f.y;
        rot = fr + f.rot;
        const land = dropAt + 1_000 * Math.sqrt((2 * Math.max(0, floor - fy)) / ROCK_G);
        if (kit.once(`land${i}`, land / BURST_MS)) {
          kit.spawn({ kind: 'dust', life: 600, x: fx - 4 * s - bx, y: gy - 2, vx: -24, scale0: 0.8 * s, scale1: 1.8 * s });
          kit.spawn({ kind: 'dust', life: 600, x: fx + 4 * s - bx, y: gy - 2, vx: 24, scale0: 0.8 * s, scale1: 1.8 * s });
          if (s > 1.4) kit.jolt(2.5 * s);
        }
      } else if (ms < BONK) {
        const t = (ms - BONK_DROP) / 1_000;
        x = BONK_FROM_X;
        y = BONK_FROM_Y + 0.5 * ROCK_G * t * t;
        rot = BONK_FROM_ROT;
      } else {
        const f = tossAt((ms - BONK) / 1_000, { x: BONK_FROM_X, y: HEAD_HIT, vx: 60, vy: -170, gravity: ROCK_G, floor, bounce: 0.35, grip: 0.6, spin: 420 }, FLIGHT);
        x = f.x;
        y = f.y;
        rot = BONK_FROM_ROT + f.rot;
      }
      kit.front(lit ? 'p15RockLit' : 'p15Rock', x - bx, y - by, rot, s, rockFade);
    }
    if (kit.once('fall', SPENT / BURST_MS)) kit.shout('ふっ…', 30, -36, 6, 'paper', 1.1, 900);

    // The last rock, and the readout come back, very small.
    if (kit.once('bonk', BONK / BURST_MS)) {
      kit.jolt(3);
      kit.shout('ゴン', -32, -42, -10, 'paper', 1.2, 800);
      kit.spawn({ kind: 'spark', life: 260, x: 2, y: -30, scale0: 1.4, scale1: 0.4 });
    }
    const one = bellMs(ms, BONK + 120, BONK + 240, 7_000, 7_300);
    if (one > 0.02) drawNumber(kit, 1, READ_X - 8 - bx, READ_Y + 8 - by, 0.9 * (1 + 0.3 * (1 - smoothstep(BONK + 120, BONK + 320, ms))), one, true);
    if (b.dazed > 0.3 && kit.every(260)) {
      const a = e / 160;
      kit.spawn({ kind: 'dizzyStar', life: 420, x: 12 * Math.cos(a), y: -32 + 3 * Math.sin(a), scale0: 0.7, scale1: 0.5, spin: 200 });
    }

    return {
      mouth: b.bonk > 0.3 ? [0.35, 0] : b.burst > 0.3 ? [0.22 + 0.15 * b.high, 0] : b.spent > 0.3 ? [0.12, 0] : b.calm > 0.3 ? [0.02, 0] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// A punch that changes the weather.
// ─────────────────────────────────────────────────────────────────────────────

const FIST_MS = 7_800;
/** The punch is thrown here and takes 110 ms to land. */
const PUNCH = 3_000;
const PUNCH_LEN = 110;
/** The wind's front leaves the fist, crosses the ground at this speed, and hits the boulder; everything stops for a beat. */
const GUST_FROM = PUNCH + 40;
const GUST_SPEED = 620;
const HIT = PUNCH + 150;
const HOLD = 90;
/** The cut back in to it, sore, in the rain. */
const SORE_CUT = 5_300;
/** Where the fist is: cocked far back, then thrown out to the right. */
const FIST_BACK = { x: -33, y: 4 };
const FIST_OUT = { x: 46, y: -1 };
const FIST_SORE = { x: 22, y: 13 };
/** The boulder across the ground, in the world, and the chunks it breaks into. */
const STONE_X = 150;
const STONE_S = 1.4;
const STONE_Y = GROUND - 16.4 * STONE_S;
const CHUNK_DX = [-8, 6, -2, 10, 0, -12, 14] as const;
const CHUNK_DY = [-16, -10, -30, 0, -4, 6, -22] as const;
const CHUNK_VX = [70, 120, 40, 150, 95, 55, 170] as const;
const CHUNK_VY = [-260, -180, -320, -110, -220, -140, -200] as const;
const CHUNK_S = [1.8, 1.4, 1.2, 1.6, 2.2, 1.0, 1.3] as const;
/** Clouds dragged in by the updraft to wheel over the place it hit: from, to, height, size. */
const CLOUD_FROM = [-60, 290, 20, 240, 110] as const;
const CLOUD_TO = [40, 146, 70, 122, 96] as const;
const CLOUD_Y = [-128, -138, -160, -166, -122] as const;
const CLOUD_S = [1.4, 1.3, 1.1, 1.2, 1.0] as const;
const VORTEX_X = 96;
const VORTEX_Y = -160;

const FISTB = { stance: 0, charge: 0, still: 0, follow: 0, look: 0, sore: 0, blow: 0, sky: 0, rain: 0 };

function fistBeats(ms: number): typeof FISTB {
  FISTB.stance = smoothstep(150, 600, ms) * (1 - smoothstep(PUNCH, PUNCH + PUNCH_LEN, ms));
  FISTB.charge = smoothstep(600, 2_400, ms) * (1 - smoothstep(PUNCH + 500, PUNCH + 1_000, ms));
  FISTB.still = bellMs(ms, 2_500, 2_600, PUNCH - 20, PUNCH);
  FISTB.follow = bellMs(ms, PUNCH, PUNCH + PUNCH_LEN, 3_800, 4_200);
  FISTB.look = bellMs(ms, 3_900, 4_200, 5_000, SORE_CUT);
  FISTB.sore = smoothstep(SORE_CUT - 100, SORE_CUT + 100, ms) * (1 - smoothstep(7_300, 7_700, ms));
  FISTB.blow = bellMs(ms, 6_000, 6_150, 6_700, 6_850);
  FISTB.sky = smoothstep(HIT + 300, 4_700, ms) * (1 - smoothstep(SORE_CUT, SORE_CUT + 350, ms));
  FISTB.rain = smoothstep(4_500, 4_900, ms) * (1 - smoothstep(7_000, 7_350, ms));
  return FISTB;
}

/** Where the fist is at this moment, relative to the body. */
function fistAt(ms: number): { x: number; y: number } {
  const out = smoothstep(PUNCH, PUNCH + PUNCH_LEN, ms);
  const down = smoothstep(4_000, 4_600, ms);
  const pull = smoothstep(600, 2_400, ms) * (1 - out);
  FIST.x = lerp(lerp(FIST_BACK.x - 3 * pull, FIST_OUT.x, out), FIST_SORE.x, down);
  FIST.y = lerp(lerp(FIST_BACK.y + pull, FIST_OUT.y, out), FIST_SORE.y, down);
  return FIST;
}
const FIST = { x: 0, y: 0 };

/** The time the wind sees: it stops dead for the beat of the hit. */
const windMs = (ms: number): number => (ms < HIT ? ms : ms < HIT + HOLD ? HIT : ms - HOLD);

/**
 * The weather punch. It sets its feet and cocks its fist far back; close on the
 * fist, green lightning crackles over it and over its whole body, building
 * for two seconds, red-hot lines glowing through the fist; a beat of dead
 * stillness. Then the punch, a straight right thrown in a tenth of a
 * second: a white frame, and we are far back as a cone of wind tears across
 * the ground, a corkscrew of air spinning in it, and bursts a boulder two
 * hundred paces off; everything stops for a heartbeat, then the rock flies
 * apart and the rubble rains down. The updraft drags the clouds in: we look
 * up as they wheel into a vortex, and it starts to rain. Back on it: its
 * fist has gone purple and sore, and it blows on it, eyes watering.
 */
const greenStormPunch: SuperpowerDef = {
  title: 'Green Storm Punch',
  ms: FIST_MS,
  pose(p, { q, e, k }) {
    const ms = q * FIST_MS;
    const b = fistBeats(ms);
    // The stance: turned, leaning back from the punch, low, fierce, eyes on the target.
    blend(p, fierce, Math.max(b.stance, b.follow) * k);
    p.rot -= 10 * b.stance * k;
    p.x -= 4 * b.stance * k;
    p.y += 2.4 * b.stance * k;
    p.stretch -= 0.06 * b.stance * k;
    p.gazeX = lerp(p.gazeX, 0.8, Math.max(b.stance, b.follow) * k);
    p.gazeY = lerp(p.gazeY, 0, b.stance * k);
    // Crackling with it while it builds; dead still for the held beat.
    p.x += 0.8 * jitter(e, 2) * b.charge * (1 - b.still) * b.stance * k;
    // Thrown: lunged right through, smeared flat by the speed of it for a frame or two.
    p.rot += 13 * b.follow * k;
    p.x += 9 * b.follow * k;
    p.stretch -= 0.16 * bellMs(ms, PUNCH, PUNCH + 40, PUNCH + 90, PUNCH + 160) * k;
    p.stretch += 0.04 * bellMs(ms, PUNCH + 120, PUNCH + 200, PUNCH + 300, PUNCH + 500) * k;
    blend(p, wide, bellMs(ms, PUNCH + 60, PUNCH + 120, PUNCH + 400, PUNCH + 700) * k);
    // The sky changes: it looks up.
    blend(p, wide, b.look * k);
    p.gazeX = lerp(p.gazeX, 0.4, b.look * k);
    p.gazeY = lerp(p.gazeY, -0.9, b.look * k);
    // The sore fist: watery eyes on it, a shiver in the rain.
    blend(p, sad, b.sore * (1 - b.blow) * k);
    blend(p, squeeze, b.blow * k);
    p.gazeX = lerp(p.gazeX, 0.6, b.sore * k);
    p.gazeY = lerp(p.gazeY, 0.5, b.sore * k);
    p.rot += 4 * b.sore * k;
    p.pear += 0.08 * b.sore * k;
    p.x += 0.35 * Math.sin(e / 30) * b.sore * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * FIST_MS;
    const b = fistBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const gy = GROUND - by;
    const fist = fistAt(ms);
    const out = smoothstep(PUNCH, PUNCH + PUNCH_LEN, ms);
    const wm = windMs(ms);

    // The shots: close on the cocked fist, pushing in; the snap of the punch; far back across the
    // ground to the boulder; tilting up to the sky; back in on it, sore, in the rain.
    if (ms < 600) kit.camera(1, 2, -6);
    else if (ms < PUNCH) {
      const push = smoothstep(600, 2_600, ms);
      kit.camera(lerp(1.12, 1.3, push), lerp(-10, -12, push), -4, -5 * smoothstep(2_500, 2_600, ms));
    } else if (ms < PUNCH + 70) kit.camera(1.15, 14, -4);
    else if (ms < SORE_CUT) kit.camera(0.36, 52, -40);
    else kit.camera(1.05, 10, -10);
    // Hard cuts: out to the wide shot behind the punch's white frame, and back in on the sore fist as the scene changes.
    if (kit.once('wideCut', (PUNCH + 70) / FIST_MS)) kit.cut();
    if (kit.once('soreCut', SORE_CUT / FIST_MS)) kit.cut();
    kit.shake(0.5 * b.charge * (1 - b.still) * b.stance);

    // Focus lines while it holds the cocked fist dead still.
    const focus = bellMs(ms, 2_450, 2_600, PUNCH + 40, PUNCH + 80);
    if (focus > 0.02) kit.back(Math.floor(e / 70) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.5, focus);

    // The sky: overcast, clouds dragged in to wheel over the place it hit, a vortex opening.
    if (b.sky > 0.01) {
      kit.back('veilDark', VORTEX_X - bx, -110 - by, 0, 2.6, 0.55 * b.sky);
      const draw = smoothstep(HIT + 300, 4_900, ms);
      const turn = Math.floor(ms / 110) % 3;
      kit.back(turn === 0 ? 'p15SwirlA' : turn === 1 ? 'p15SwirlB' : 'p15SwirlC', VORTEX_X - bx, VORTEX_Y - by, 0, (0.8 + 1.1 * draw) * b.sky, b.sky);
      for (let i = 0; i < CLOUD_FROM.length; i++) {
        const t = smoothstep(HIT + 200 + 120 * i, 4_900 + 120 * i, ms);
        // Drawn in along a curve, as if round the vortex.
        const x = lerp(CLOUD_FROM[i] ?? 0, CLOUD_TO[i] ?? 0, t) + 8 * Math.sin(ms / 500 + i);
        const y = (CLOUD_Y[i] ?? -150) + 18 * Math.sin(t * Math.PI) * (i % 2 === 0 ? 1 : -1);
        kit.back('p15Cloud', x - bx, y - by, 0, CLOUD_S[i] ?? 2, b.sky);
      }
    }
    // The rain: across the whole field from high up while we are far back, close round it after.
    if (b.rain > 0.2) {
      const far = ms < SORE_CUT;
      if (kit.every(far ? 10 : 12, 'rain')) {
        const top = far ? -250 : -90;
        kit.spawn({ kind: 'p15Rain', life: far ? 640 : 290, x: (far ? -60 + 300 * kit.random() : -80 + 170 * kit.random()) - bx, y: top - by, vx: -60, vy: 440, scale0: far ? 1.6 : 1.1, scale1: far ? 1.6 : 1.1, rot0: 8 });
      }
      if (kit.every(far ? 70 : 90, 'splash')) kit.spawn({ kind: 'p15Splash', life: 220, x: (far ? -40 + 280 * kit.random() : -70 + 150 * kit.random()) - bx, y: gy, scale0: far ? 1.6 : 1, scale1: far ? 2 : 1.3 });
    }
    if (kit.once('rain', 4_700 / FIST_MS)) kit.shout('ザァァァ', 30, -150, -8, 'fxCyan', 2.2, 1_300);

    // The other hand: held out in front as a guide, then yanked back as the punch goes; later it cradles the sore fist.
    if (b.stance > 0.02 || b.follow > 0.02) {
      const back = smoothstep(PUNCH, PUNCH + PUNCH_LEN, ms);
      kit.hand(lerp(25, -24, back), lerp(2, 9, back));
    }
    if (b.sore > 0.3) kit.hand(13 + 1.2 * Math.sin(e / 90), 18);

    // A green glow round the whole body while the power runs through it, behind.
    const zap = b.charge * (out < 1 ? 1 : 1 - smoothstep(PUNCH + 200, PUNCH + 700, ms));
    if (zap > 0.02) kit.back('p15CowlHaze', 0, 0, 0, 1 + 0.05 * Math.sin(e / 60), 0.8 * zap);

    // Green lightning crawling up the fist and over the whole body as the power builds.
    if (zap > 0.02) {
      const flick = Math.floor(e / 55) % 2 === 0;
      kit.front(flick ? 'p15ZapA' : 'p15ZapB', fist.x, fist.y, (e / 3) % 360, 0.5 + 0.35 * zap, Math.min(1, zap * 1.5));
      kit.front(Math.floor(e / 85) % 2 === 0 ? 'p15CowlA' : 'p15CowlB', 0, 0, kit.body.rot, 1, 0.55 * smoothstep(0.3, 0.9, zap));
      if (zap > 0.5 && kit.every(120)) {
        kit.spawn({ kind: 'bolt', life: 160, x: fist.x - 12 + 24 * kit.random(), y: fist.y - 14 + 28 * kit.random(), scale0: 0.9, scale1: 1.2, rot0: 360 * kit.random() });
      }
      if (zap > 0.5 && kit.every(260)) {
        kit.spawn({ kind: 'bolt', life: 140, x: -24 + 48 * kit.random(), y: -26 + 40 * kit.random(), scale0: 0.7, scale1: 1, rot0: 360 * kit.random() });
      }
    }
    // Smear: two fading copies of the fist strung out behind it as it is thrown.
    if (ms > PUNCH && ms < PUNCH + 160) {
      const smear = 1 - smoothstep(PUNCH + 60, PUNCH + 160, ms);
      kit.front('p15Fist', lerp(FIST_BACK.x, fist.x, 0.35), fist.y, 0, 1.25, 0.3 * smear, 1.8);
      kit.front('p15Fist', lerp(FIST_BACK.x, fist.x, 0.7), fist.y, 0, 1.25, 0.55 * smear, 1.4);
    }
    // The fist, sore after it is used.
    const shown = smoothstep(100, 500, ms) * (1 - smoothstep(7_150, 7_500, ms));
    const sore = ms > 4_300;
    const throb = 1 + 0.08 * Math.sin(e / 70) * (sore ? 1 : 0);
    kit.front(sore ? 'p15FistSore' : 'p15Fist', fist.x, fist.y, sore ? 20 : 0, 1.25 * throb, shown);
    if (sore && b.sore > 0.2) kit.front('p15Throb', fist.x, fist.y, 20, 0.95 + 0.2 * Math.abs(Math.sin(e / 140)), b.sore);
    // Red-hot lines glowing through it as the power peaks.
    const veins = smoothstep(1_800, 2_500, ms) * (1 - smoothstep(PUNCH + 300, PUNCH + 700, ms));
    if (veins > 0.02) kit.front('p15FistVeins', fist.x, fist.y, 0, 1.25, veins * (0.8 + 0.2 * Math.sin(e / 45)));

    if (kit.once('crackle', 1_000 / FIST_MS)) kit.shout('バチバチ', -44, -34, -10, 'fxGreen', 1.1, 1_200);
    // Dust whipped up round its feet while it builds.
    if (b.charge > 0.5 && b.still < 0.5 && kit.every(170)) kit.spawn({ kind: 'dust', life: 600, x: -26 + 52 * kit.random(), y: gy - 2, vx: 24 * kit.flip(), vy: -10, scale0: 1, scale1: 2 });

    // The punch: a white frame, then the wind tears off across the ground.
    kit.flash(bellMs(ms, PUNCH + 60, PUNCH + 80, PUNCH + 110, PUNCH + 150));
    const white = bellMs(ms, PUNCH + 60, PUNCH + 70, PUNCH + 100, PUNCH + 130);
    if (white > 0.01) kit.front('veilWhite', 40, 0, 0, 1.5 * (0.5 + 0.5 * white), white);
    const fistX = FIST_OUT.x + 9;
    const front = clamp(fistX + 6 + GUST_SPEED * Math.max(0, wm - GUST_FROM) / 1_000, 0, 270);
    const gust = smoothstep(GUST_FROM, GUST_FROM + 60, ms) * (1 - smoothstep(HIT + HOLD + 250, HIT + HOLD + 700, ms));
    if (gust > 0.02) {
      const len = Math.max(4, front - fistX - 6);
      const s = 0.8 + 0.8 * Math.min(1, len / 180);
      kit.front('p15WindCone', fistX + 6 - bx, FIST_OUT.y - 2, 0, s, gust, len / (100 * s));
      if (ms < HIT + HOLD + 200 && kit.every(40)) {
        kit.spawn({ kind: 'p15WindRing', life: 420, x: fistX + 10 - bx, y: FIST_OUT.y - 2, vx: GUST_SPEED, scale0: 0.8, scale1: 2.2, rot0: 0 });
      }
      if (ms < HIT + HOLD + 300 && kit.every(30)) {
        kit.spawn({ kind: 'streak', life: 300, x: fistX + 20 + (front - fistX) * kit.random() - bx, y: FIST_OUT.y - 30 + 60 * kit.random(), vx: 520, rot0: 90, scale0: 1.6, scale1: 1 });
      }
      // The ground is scoured along its path.
      if (ms < HIT + HOLD + 200 && kit.every(50)) kit.spawn({ kind: 'dust', life: 600, x: front - 20 - bx, y: gy - 2, vx: 160, vy: -30, drag: 3, scale0: 1.4, scale1: 3 });
    }
    if (kit.once('whoosh', (PUNCH + 70) / FIST_MS)) kit.shout('ゴォッ', 70, -60, -6, 'fxGreen', 2, 900);

    // The boulder: whole until the wind reaches it, a white burst and a held beat, then it flies apart.
    const stone = smoothstep(0, 300, ms) * (1 - smoothstep(7_150, 7_500, ms));
    if (ms < HIT + HOLD) {
      const tremble = ms > HIT - 120 ? 1.5 * Math.sin(e / 9) : 0;
      kit.front('boulder', STONE_X + tremble - bx, STONE_Y - by, 0, STONE_S, stone);
    }
    const burst = bellMs(ms, HIT, HIT + 10, HIT + HOLD, HIT + HOLD + 120);
    if (burst > 0.01) kit.front('p15Burst', STONE_X - 16 - bx, STONE_Y - by, (ms / 4) % 360, 1.3 + 0.6 * smoothstep(HIT, HIT + HOLD + 120, ms), burst);
    if (kit.once('hit', HIT / FIST_MS)) kit.jolt(4);
    if (kit.once('shatter', (HIT + HOLD) / FIST_MS)) {
      kit.jolt(8);
      kit.shout('ドォォン!!', STONE_X - 50 - bx, -80, -8, 'fxGreen', 2.4, 1_300);
      kit.spawn({ kind: 'shockRing', life: 500, x: STONE_X - bx, y: STONE_Y - by, scale0: 0.6, scale1: 3.4 });
      for (let i = 0; i < 8; i++) {
        kit.spawn({ kind: 'dust', life: 1_000, x: STONE_X - 20 + 40 * kit.random() - bx, y: gy - 4 - 20 * kit.random(), vx: 60 + 200 * kit.random(), vy: -40 - 60 * kit.random(), drag: 2.5, scale0: 2, scale1: 4 });
      }
      for (let i = 0; i < 10; i++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: STONE_X - bx, y: STONE_Y - by, vx: 30 + 150 * kit.random(), vy: -150 - 220 * kit.random(), gravity: 600, floor: gy - 2, bounce: 0.4, scale0: 1.4 + kit.random(), scale1: 1.3, spin: 600 * kit.flip() });
      }
    }
    if (ms >= HIT + HOLD) {
      const t = (ms - HIT - HOLD) / 1_000;
      for (let i = 0; i < CHUNK_DX.length; i++) {
        const s = CHUNK_S[i] ?? 1;
        const f = tossAt(t, { x: STONE_X + (CHUNK_DX[i] ?? 0), y: STONE_Y + (CHUNK_DY[i] ?? 0), vx: CHUNK_VX[i] ?? 100, vy: CHUNK_VY[i] ?? -100, gravity: 640, floor: GROUND - ROCK_R * s, bounce: 0.35, grip: 0.55, spin: 260 * (i % 2 === 0 ? 1 : -1) }, FLIGHT);
        kit.front('p15Rock', f.x - bx, f.y - by, f.rot + 40 * i, s, stone);
        if (f.bounces > 0 && kit.once(`thud${i}`, 0)) {
          kit.spawn({ kind: 'dust', life: 500, x: f.x - bx, y: gy - 2, vx: 30, scale0: 0.6 * s, scale1: 1.6 * s });
          if (s > 1.7) kit.jolt(2);
        }
      }
    }

    // The updraft spiralling up off the place it hit.
    if (kit.once('updraft', (HIT + 350) / FIST_MS)) {
      for (let i = 0; i < 7; i++) kit.spawn({ kind: 'streak', life: 900, x: STONE_X - 70 + 20 * i - bx, y: -20 - 20 * kit.random(), vy: -260, scale0: 2, scale1: 1 });
    }

    // The sore fist: a throb, a tear, and a blow on it.
    if (kit.once('sore', 5_550 / FIST_MS)) kit.shout('ジーン', 40, -12, 10, 'fxPurple', 1, 1_100);
    if (kit.once('tear', 5_700 / FIST_MS)) kit.tear();
    if (b.blow > 0.5 && kit.every(120)) kit.spawn({ kind: 'puff', life: 380, x: 8, y: 13, vx: 40, vy: 6, scale0: 0.5, scale1: 0.9 });

    return {
      mouth: b.blow > 0.3 ? [0.28, 0] : b.follow > 0.3 ? [0.8 * b.follow, 0.1] : b.look > 0.3 ? [0.3, 0] : b.still > 0.3 ? [0.05, 0] : b.charge > 0.4 ? [0.06, 0] : b.sore > 0.3 ? [0.12, 0] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Half ice, half fire.
// ─────────────────────────────────────────────────────────────────────────────

const HALF_MS = 7_800;
/** The icy foot is lifted, then stamped; the glacier runs out a crag at a time. */
const LIFT = 3_150;
const STAMP = 3_500;
/** The crags of the glacier, in the world: where, how big, which way, and when each bursts up. */
const CRAG_X = [-34, -50, -70, -96, -126, -160, -196] as const;
const CRAG_S = [0.75, 1.05, 1.45, 1.95, 2.5, 3.0, 3.3] as const;
const CRAG_FLIP = [1, -1, 1, -1, 1, -1, 1] as const;
const CRAG_GAP = 62;
/** The fire: hand raised, then the torrent swept across the right, high to low. */
const FIRE = 4_700;
const FIRE_END = 5_550;
/** The two hands meet in front and the steam bursts. */
const STEAM = 5_850;
const SNEEZE = 7_150;
/** The torrent's root, relative to the body, and its length. */
const JET_X = 32;
const JET_Y = -8;
const JET_LEN = 190;

const HALF = { frost: 0, fire: 0, both: 0, lift: 0, slam: 0, torrent: 0, steam: 0, after: 0, wind: 0, sneeze: 0 };

function halfBeats(ms: number): typeof HALF {
  const end = 1 - smoothstep(STEAM, STEAM + 400, ms);
  HALF.frost = smoothstep(400, 1_700, ms) * end;
  HALF.fire = smoothstep(1_800, 2_400, ms) * end;
  HALF.both = bellMs(ms, 2_400, 2_600, LIFT - 50, LIFT + 50);
  HALF.lift = bellMs(ms, LIFT, LIFT + 250, STAMP - 40, STAMP);
  HALF.slam = bellMs(ms, STAMP - 40, STAMP, STAMP + 300, STAMP + 600);
  HALF.torrent = bellMs(ms, FIRE - 250, FIRE, FIRE_END, FIRE_END + 250);
  HALF.steam = bellMs(ms, STEAM, STEAM + 150, 6_350, 6_750);
  HALF.after = smoothstep(6_450, 6_750, ms) * (1 - smoothstep(7_400, 7_800, ms));
  HALF.wind = bellMs(ms, SNEEZE - 350, SNEEZE - 60, SNEEZE - 30, SNEEZE);
  HALF.sneeze = bellMs(ms, SNEEZE, SNEEZE + 50, SNEEZE + 200, SNEEZE + 450);
  return HALF;
}

/**
 * Half and half. Its hair is parted white and red. Close on the left side
 * (as we see it): frost crawls up it, ice crystals jutting out bottom to
 * top, its breath steaming cold; then its other side bursts into flame, and
 * it stands holding both, cool as anything. It lifts the icy foot and
 * stamps: far back, a glacier bursts out of the ground and races off to the
 * left, crag after crag, each bigger than the last, until the last towers
 * over it three times its height. It raises the burning side's hand and
 * sweeps a torrent of fire right across the other side of the field. It
 * brings both hands together in front of it and a great cloud of steam
 * bursts out and swallows everything. Out of the steam it shivers, winds
 * up, and sneezes a puff of steam.
 */
const frostAndFlameHalves: SuperpowerDef = {
  title: 'Frost and Flame Halves',
  ms: HALF_MS,
  pose(p, { q, e, k }) {
    const ms = q * HALF_MS;
    const b = halfBeats(ms);
    // Cool and level while the two halves take hold, eyes on each in turn.
    const powered = Math.max(b.frost, b.fire);
    blend(p, halfLid, powered * (1 - b.torrent) * (1 - b.lift) * k);
    p.gazeX = lerp(p.gazeX, -0.6 * (1 - b.fire) + 0.5 * b.fire * (1 - b.both), powered * k);
    p.gazeY = lerp(p.gazeY, 0.1, powered * k);
    p.y -= 1.2 * b.both * k;
    // The stamp: weight thrown onto the other side, then down hard.
    p.rot += 8 * b.lift * k;
    p.x += 3 * b.lift * k;
    p.y -= 2 * b.lift * k;
    p.y += 3 * b.slam * k;
    p.stretch -= 0.12 * bellMs(ms, STAMP - 20, STAMP + 20, STAMP + 100, STAMP + 350) * k;
    blend(p, fierce, Math.max(b.lift, b.slam) * k);
    p.gazeX = lerp(p.gazeX, -0.9, b.slam * k);
    // The fire: fierce, leaning into it, eyes following the sweep.
    blend(p, fierce, b.torrent * k);
    p.rot += 7 * b.torrent * k;
    p.gazeX = lerp(p.gazeX, 0.9, b.torrent * k);
    p.gazeY = lerp(p.gazeY, -0.4 + 0.6 * smoothstep(FIRE, FIRE_END, ms), b.torrent * k);
    // Swallowed by steam: screwed shut.
    blend(p, squeeze, b.steam * k);
    // After: shivering, the sneeze winding up, then out.
    blend(p, sad, b.after * (1 - b.wind) * (1 - b.sneeze) * k);
    p.x += 0.4 * Math.sin(e / 16) * b.after * (1 - b.sneeze) * k;
    blend(p, squeeze, b.wind * k);
    p.rot -= 8 * b.wind * k;
    p.y -= 2 * b.wind * k;
    p.rot += 14 * b.sneeze * k;
    p.x += 3 * b.sneeze * k;
    p.stretch -= 0.08 * b.sneeze * k;
    blend(p, squeeze, b.sneeze * k);
    p.blush = Math.max(p.blush, 0.5 * b.after * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * HALF_MS;
    const b = halfBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const gy = GROUND - by;

    // The shots: close on the frosting side; both halves; far back for the glacier; across for the
    // fire; back to take in the steam; in again for the sneeze.
    if (ms < 1_800) kit.camera(1.35, -10, -8);
    else if (ms < LIFT) kit.camera(1.15, 0, -8);
    else if (ms < FIRE - 300) {
      // A long, steady pull back from the lifted foot as the glacier races out, so the whole of it fits.
      const pull = smoothstep(LIFT - 100, LIFT + 1_150, ms);
      kit.camera(Math.exp(lerp(Math.log(1.1), Math.log(0.32), pull)), lerp(-4, -62, pull), -52);
    }
    else if (ms < STEAM - 250) kit.camera(0.45, 70, -36);
    else if (ms < 6_550) kit.camera(0.56, -10, -30);
    else kit.camera(0.95, -6, -8);

    // Its hair, parted white and red.
    const hair = smoothstep(0, 300, ms) * (1 - smoothstep(7_200, 7_500, ms));
    if (hair > 0.01) kit.front('p15SplitHair', 0, 0, kit.body.rot, 1, hair);

    // Ice climbs its left side a third at a time, bottom first.
    const ice = 1 - smoothstep(STEAM, STEAM + 400, ms);
    const low = smoothstep(400, 800, ms) * ice;
    const mid = smoothstep(850, 1_250, ms) * ice;
    const top = smoothstep(1_300, 1_700, ms) * ice;
    if (low > 0.01) kit.back('p15IceLow', 0, 0, kit.body.rot, 0.6 + 0.4 * pop(low), low);
    if (mid > 0.01) kit.back('p15IceMid', 0, 0, kit.body.rot, 0.6 + 0.4 * pop(mid), mid);
    if (top > 0.01) kit.back('p15IceTop', 0, 0, kit.body.rot, 0.6 + 0.4 * pop(top), top);
    if (b.frost > 0.02) kit.front('p15Frost', 0, 0, kit.body.rot, 1, 0.85 * b.frost);
    if (kit.once('frost', 500 / HALF_MS)) kit.shout('パキパキ', -40, -36, -10, 'fxCyan', 0.9, 1_100);
    // Cold breath, and frost glittering off it.
    if (b.frost > 0.5 && kit.every(520)) kit.spawn({ kind: 'steamPuff', life: 900, x: -3, y: 13, vx: -16, vy: -6, scale0: 0.25, scale1: 0.6 });
    if (b.frost > 0.5 && kit.every(200)) kit.spawn({ kind: 'glint', life: 400, x: -30 + 12 * kit.random(), y: -20 + 40 * kit.random(), scale0: 0.6, scale1: 0.2 });

    // Fire on the other half, licking up and flickering.
    if (b.fire > 0.01) {
      const flick = Math.floor(e / 75) % 2 === 0;
      kit.back(flick ? 'p15FireA' : 'p15FireB', 0, 0, kit.body.rot, (0.5 + 0.5 * b.fire) * (1 + 0.04 * Math.sin(e / 60)), b.fire);
      if (b.fire > 0.5 && kit.every(150)) kit.spawn({ kind: 'cinder', life: 700, x: 22 + 10 * kit.random(), y: -20 + 30 * kit.random(), vx: 8, vy: -40, scale0: 0.8, scale1: 0.3 });
    }
    if (kit.once('fire', 1_900 / HALF_MS)) kit.shout('ボッ', 40, -34, 10, 'fxOrange', 1.2, 900);

    // Hands: the icy one rests low at its side; the burning one is raised to throw the fire; both meet in front.
    const raise = smoothstep(FIRE - 250, FIRE, ms) * (1 - smoothstep(FIRE_END, FIRE_END + 250, ms));
    const meet = bellMs(ms, STEAM - 250, STEAM - 50, 6_100, 6_400);
    const hands = smoothstep(300, 700, ms) * (1 - smoothstep(7_250, 7_550, ms));
    if (hands > 0.02) {
      kit.hand(lerp(-27, -5, meet), lerp(10, 6, meet));
      kit.hand(lerp(lerp(27, JET_X - 2, raise), 5, meet), lerp(lerp(10, JET_Y, raise), 6, meet));
    }

    // The stamp: the icy foot lifted and brought down hard.
    const feet = bellMs(ms, LIFT - 100, LIFT + 50, STAMP + 300, STAMP + 500);
    if (feet > 0.02) {
      kit.front('foot', -11, 25 - 10 * b.lift, 0, 1.2, feet);
      kit.front('foot', 11, 25, 0, 1.2, feet);
    }
    kit.flash(0.75 * bellMs(ms, STAMP - 10, STAMP, STAMP + 40, STAMP + 80));
    if (kit.once('stamp', STAMP / HALF_MS)) {
      kit.jolt(4);
      kit.shout('ドンッ', -10, -60, -8, 'paper', 1.6, 700);
      kit.spawn({ kind: 'dust', life: 600, x: -14, y: gy - 2, vx: -40, scale0: 1.4, scale1: 2.6 });
      kit.spawn({ kind: 'dust', life: 600, x: -4, y: gy - 2, vx: 30, scale0: 1.2, scale1: 2.2 });
    }

    // The glacier: a sheet of ice racing along the ground, crag after crag bursting up behind it, bigger and
    // bigger, running off to the left; at the end it is left standing, sweating meltwater.
    const melt = smoothstep(6_400, 7_450, ms);
    const sheet = clamp((ms - STAMP) / (CRAG_GAP * CRAG_X.length), 0, 1);
    if (sheet > 0) kit.back('p15IceSheet', -8 - bx, gy, 0, 1, 1 - melt, 2.2 * sheet);
    for (let i = 0; i < CRAG_X.length; i++) {
      const at = STAMP + 30 + CRAG_GAP * i;
      const grow = pop((ms - at) / 160);
      if (grow <= 0.01) continue;
      const s = (CRAG_S[i] ?? 1) * grow * (1 - 0.3 * melt);
      kit.front('p15Glacier', (CRAG_X[i] ?? 0) - bx, gy + 2, 0, s, 1 - smoothstep(7_050, 7_450, ms), CRAG_FLIP[i]);
      if (kit.once(`crag${i}`, at / HALF_MS)) {
        if (i >= 3) kit.jolt(1 + i * 0.6);
        for (let j = 0; j < 3; j++) {
          kit.spawn({ kind: 'p15IceBit', life: 1_600, x: (CRAG_X[i] ?? 0) - bx, y: gy - 10 * (CRAG_S[i] ?? 1), vx: -90 + 150 * kit.random(), vy: -140 - 90 * kit.random(), gravity: 600, floor: gy - 1, bounce: 0.4, scale0: 1.2 + 0.4 * i, scale1: 1, spin: 500 * kit.flip() });
        }
        kit.spawn({ kind: 'dust', life: 600, x: (CRAG_X[i] ?? 0) - bx, y: gy - 2, vx: -30, scale0: 0.8 + 0.3 * i, scale1: 1.6 + 0.5 * i });
      }
    }
    if (kit.once('wall', (STAMP + 250) / HALF_MS)) kit.shout('パキィィン!', -150, -150, -10, 'fxCyan', 2.4, 1_100);
    if (melt > 0.05 && melt < 0.95 && kit.every(200)) kit.spawn({ kind: 'drop', life: 400, x: -60 + 30 * kit.random() - bx, y: gy - 30 * kit.random(), vy: 20, gravity: 80, scale0: 0.8, scale1: 0.6 });

    // The fire: a torrent from the raised hand, swept across the right from high to low; the ground scorched where it passed.
    const torrent = bellMs(ms, FIRE - 20, FIRE + 100, FIRE_END - 100, FIRE_END + 150);
    if (torrent > 0.01) {
      const sweep = smoothstep(FIRE, FIRE_END, ms);
      const rot = lerp(-24, 10, sweep);
      const reach = 0.2 + 0.8 * smoothstep(FIRE, FIRE + 180, ms);
      const flick = Math.floor(e / 60) % 2 === 0;
      const s = 2.4 * (0.6 + 0.4 * torrent);
      kit.front(flick ? 'p15JetA' : 'p15JetB', JET_X, JET_Y, rot, s, Math.min(1, torrent * 1.4), (JET_LEN * reach) / (72 * s));
      if (kit.every(45)) {
        const a = rot / DEG;
        const d = 40 + 150 * kit.random() * reach;
        kit.spawn({ kind: 'cinder', life: 700, x: JET_X + d * Math.cos(a), y: JET_Y + d * Math.sin(a), vx: 60 * Math.cos(a), vy: -50, scale0: 1.6, scale1: 0.4 });
      }
      // Billows of flame rolling out along it, swelling as they go.
      if (kit.every(28)) {
        const a = (rot + (kit.random() - 0.5) * 14) / DEG;
        const v = 260 + 120 * kit.random();
        kit.spawn({ kind: 'p15Flame', life: 650, x: JET_X + 20 * Math.cos(a), y: JET_Y + 20 * Math.sin(a), vx: v * Math.cos(a), vy: v * Math.sin(a) - 30, drag: 1.2, scale0: 1.4, scale1: 4.2 });
      }
      kit.tint('fxOrange', 0.16 * torrent);
    }
    const scorch = smoothstep(FIRE + 500, FIRE_END, ms) * (1 - smoothstep(6_500, 7_100, ms));
    if (scorch > 0.01) kit.back('p15Scorch', 70 - bx, gy, 0, 1, scorch, 1.3);
    if (kit.once('torrent', (FIRE + 60) / HALF_MS)) kit.shout('ゴォォッ', 110, -90, 8, 'fxOrange', 2.4, 1_200);

    // The two meet: steam bursts out of its middle and swallows everything.
    const blast = bellMs(ms, STEAM, STEAM + 60, STEAM + 400, 6_600);
    if (blast > 0.01) kit.front('p15SteamBlast', 0, 4, 0, (0.6 + 1.6 * smoothstep(STEAM, STEAM + 500, ms)) , blast);
    if (kit.once('steam', STEAM / HALF_MS)) {
      kit.jolt(7);
      kit.shout('ボフッ!!', -40, -100, -6, 'paper', 2.2, 1_300);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        kit.spawn({ kind: 'p15Steam', life: 1_300 + 400 * kit.random(), x: 8 * Math.cos(a), y: 4 + 10 * Math.sin(a), vx: 200 * Math.cos(a), vy: 130 * Math.sin(a) - 50, drag: 1.8, scale0: 2, scale1: 6 });
      }
    }
    if (b.steam > 0.3 && kit.every(110)) {
      kit.spawn({ kind: 'p15Steam', life: 1_100, x: -20 + 40 * kit.random(), y: -10 + 30 * kit.random(), vx: 50 * kit.flip(), vy: -40, scale0: 2, scale1: 4.4 });
    }

    // The sneeze, and a puff of steam out of it.
    if (kit.once('sneeze', SNEEZE / HALF_MS)) {
      kit.shout('くしゅん!', 30, -40, 10, 'paper', 1.1, 900);
      kit.spawn({ kind: 'steamPuff', life: 480, x: 6, y: 13, vx: 50, vy: -6, scale0: 0.5, scale1: 1.3 });
    }

    return {
      mouth: b.sneeze > 0.3 ? [0.5, 0] : b.wind > 0.3 ? [0.3, 0] : b.torrent > 0.3 ? [0.35, 0.1] : b.slam > 0.3 ? [0.3, 0] : b.after > 0.3 ? [0.1, 0] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The starter cord.
// ─────────────────────────────────────────────────────────────────────────────

const CORD_MS = 7_600;
/** The three pulls: a cough, a splutter, and the roar. */
const PULLS = [700, 1_900, 3_200] as const;
const PULL_OUT = 140;
const ROAR = PULLS[2] + PULL_OUT;
/** Where the cord comes out of its chest, and where a pull yanks the grip to. */
const PORT = { x: 5, y: 19 };
const GRIP_REST = { x: 10, y: 20 };
const GRIP_OUT = { x: 40, y: 14 };
/** The dash across to the log, the cut, and the top half going over. */
const DASH = 4_250;
const DASH_LEN = 150;
const SAW_IN = 4_450;
const SAW_DONE = 5_650;
/** The log, in the world: where it stands, how high it is cut, and its two edges. */
const LOG_X = 150;
const LOG_S = 1.3;
const LOG_HALF = 13 * LOG_S;
const CUT_Y = GROUND - 34 * LOG_S;
/** Where the body stands to saw, in the world, and how far it leans in as the cut goes through. */
const SAW_STAND = 72;
const SAW_LEAN = 24;
const ARM_LEN = 34;
/** It hops back home at the end. */
const HOME = 6_750;
const HOME_LEN = 750;

const CORD = { grip: 0, pull: 0, peek: 0, windup: 0, roar: 0, rev: 0, saw: 0, cut: 0, startle: 0, proud: 0, sink: 0 };

function cordBeats(ms: number): typeof CORD {
  CORD.grip = smoothstep(150, 450, ms) * (1 - smoothstep(ROAR, ROAR + 50, ms));
  let pull = 0;
  for (let i = 0; i < PULLS.length; i++) {
    const at = PULLS[i] ?? 0;
    pull = Math.max(pull, (i === 2 ? 1.15 : 1) * smoothstep(at, at + PULL_OUT, ms) * (1 - smoothstep(at + 260, at + 640, ms)));
  }
  CORD.pull = pull;
  CORD.peek = bellMs(ms, PULLS[1] + 140, PULLS[1] + 280, PULLS[1] + 420, PULLS[1] + 750);
  CORD.windup = bellMs(ms, 2_850, 3_150, PULLS[2], PULLS[2] + 80);
  CORD.roar = bellMs(ms, ROAR, ROAR + 60, 3_950, 4_250);
  CORD.rev = smoothstep(ROAR, ROAR + 100, ms) * (1 - smoothstep(7_000, 7_400, ms));
  CORD.saw = bellMs(ms, SAW_IN - 100, SAW_IN, SAW_DONE, SAW_DONE + 150);
  CORD.cut = smoothstep(SAW_IN, SAW_DONE, ms);
  CORD.startle = bellMs(ms, SAW_DONE + 350, SAW_DONE + 420, SAW_DONE + 600, SAW_DONE + 800);
  CORD.proud = smoothstep(6_250, 6_450, ms) * (1 - smoothstep(7_300, 7_600, ms));
  CORD.sink = smoothstep(7_000, 7_350, ms);
  return CORD;
}

/** Where the body is across the ground, in the world, and how high a hop lifts it. */
function cordBodyX(ms: number): number {
  const dash = smoothstep(DASH, DASH + DASH_LEN, ms);
  const lean = SAW_LEAN * smoothstep(SAW_IN, SAW_DONE, ms) * (1 - smoothstep(SAW_DONE + 300, SAW_DONE + 600, ms));
  const home = smoothstep(HOME, HOME + HOME_LEN, ms);
  return lerp(SAW_STAND * dash + lean, 0, home);
}
function cordHop(ms: number): number {
  const t = clamp((ms - HOME) / HOME_LEN, 0, 1);
  return t > 0 && t < 1 ? 9 * Math.abs(Math.sin(t * Math.PI * 3)) : 0;
}

/** Where the top of the log is while it goes over: it tips about its far edge, then drops flat. */
const TOP = { x: 0, y: 0, rot: 0 };
function logTop(ms: number): typeof TOP {
  const t = Math.max(0, ms - SAW_DONE - 60) / 1_000;
  const phi = Math.min(90, 260 * t * t + 30 * t);
  const a = phi / DEG;
  const drop = Math.min(GROUND - CUT_Y - LOG_HALF, 0.5 * 900 * Math.max(0, t - 0.32) ** 2);
  TOP.x = LOG_X + LOG_HALF - LOG_HALF * Math.cos(a);
  TOP.y = CUT_Y - LOG_HALF * Math.sin(a) + drop;
  TOP.rot = phi;
  return TOP;
}
/** The instant it lands flat. */
const LOG_LAND = SAW_DONE + 60 + 1_000 * (0.32 + Math.sqrt((2 * (GROUND - CUT_Y - LOG_HALF)) / 900));

/**
 * The starter cord. Close on its chest: it takes hold of a T-grip on a
 * cord and yanks. A cough of smoke, nothing. It peers at its chest. Again:
 * a splutter, the tip of a saw peeps out of its head and sinks back. It sets
 * its feet, both hands on the grip, and gives it everything: the engine
 * roars, a power-saw bar stands up out of its head and a saw bursts out of
 * each forearm, revving, exhaust smoking. It charges across to a log
 * standing twice its height and drives a saw through it with enormous
 * enthusiasm, chips spraying; the top goes over and thumps down. It jumps,
 * beams, gives one more rev for luck, and hops home as the saws wind down.
 */
const pullCordSawCharge: SuperpowerDef = {
  title: 'Pull-Cord Saw Charge',
  ms: CORD_MS,
  pose(p, { q, e, k }) {
    const ms = q * CORD_MS;
    const b = cordBeats(ms);
    // Across the ground: the dash, the lean into the cut, and home again in hops.
    p.x += cordBodyX(ms) * k;
    p.y -= cordHop(ms) * k;
    // The dash smears it flat for a moment.
    const dash = bellMs(ms, DASH, DASH + 40, DASH + DASH_LEN - 30, DASH + DASH_LEN + 60);
    p.stretch -= 0.14 * dash * k;
    p.rot += 10 * dash * k;
    // Gripping the cord: eyes on it.
    p.gazeX = lerp(p.gazeX, 0.5, b.grip * k);
    p.gazeY = lerp(p.gazeY, 0.55, b.grip * k);
    // Each pull jerks it back.
    p.rot -= 9 * b.pull * k;
    p.x -= 2.5 * b.pull * k;
    blend(p, squeeze, Math.min(1, b.pull) * (1 - b.rev) * k);
    // Peering at its chest after a dud; frowning after the second.
    blend(p, round, bellMs(ms, 1_000, 1_200, 1_700, 1_850) * k);
    blend(p, fierce, bellMs(ms, 2_450, 2_600, 2_800, 2_900) * k);
    // The wind-up: leaning right back, set.
    blend(p, fierce, b.windup * k);
    p.rot -= 10 * b.windup * k;
    p.x -= 3 * b.windup * k;
    p.y += 1.5 * b.windup * k;
    // The roar: thrilled, shaking with the engine.
    blend(p, wide, b.roar * k);
    p.stretch += 0.07 * b.roar * k;
    p.x += 0.7 * Math.sin(e / 11) * b.rev * k;
    p.y += 0.4 * Math.sin(e / 9) * b.rev * k;
    blend(p, happy, b.rev * (1 - b.roar) * (1 - b.saw) * (1 - b.startle) * k);
    p.gazeX = lerp(p.gazeX, 0.6, b.rev * k);
    p.gazeY = lerp(p.gazeY, 0, b.rev * k);
    // Sawing: leaning in, fierce and gleeful, eyes on the cut.
    blend(p, fierce, b.saw * k);
    p.rot += 8 * b.saw * k;
    p.gazeX = lerp(p.gazeX, 0.9, b.saw * k);
    p.gazeY = lerp(p.gazeY, 0.2, b.saw * k);
    // The top thumps down: it jumps.
    blend(p, round, b.startle * k);
    p.y -= 7 * b.startle * k;
    // Then delighted with itself.
    blend(p, happy, b.proud * k);
    p.gazeX = lerp(p.gazeX, 0, b.proud * k);
    p.blush = Math.max(p.blush, 0.6 * b.proud * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * CORD_MS;
    const b = cordBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const gy = GROUND - by;
    const r = kit.body.rot / DEG;

    // The shots: close on the cord; the saws standing up; wide for the charge; on the cut; the top going over; home.
    if (ms < ROAR - 40) kit.camera(1.35, 8, 2);
    else if (ms < DASH - 50) kit.camera(0.9, 0, -18);
    else if (ms < SAW_IN) kit.camera(0.6, 74, -16);
    else if (ms < SAW_DONE) kit.camera(0.8, 116, -16);
    else if (ms < HOME - 150) kit.camera(0.7, 134, -12);
    else kit.camera(0.6, 76, -14);
    kit.shake(0.5 * b.rev * (0.5 + b.saw));

    // The log: whole until the cut goes through; then its foot stands and the top goes over and thumps down.
    const logShow = smoothstep(0, 400, ms) * (1 - smoothstep(7_050, 7_350, ms));
    if (ms < SAW_DONE) {
      kit.front('p15Log', LOG_X - bx, GROUND - by, 0, LOG_S, logShow);
      const cut = b.cut * 2 * LOG_HALF;
      if (cut > 0.5) kit.front('p15Kerf', LOG_X - LOG_HALF - bx, CUT_Y - by, 0, LOG_S, logShow, cut / (10 * LOG_S));
    } else {
      kit.front('p15LogBase', LOG_X - bx, GROUND - by, 0, LOG_S, logShow);
      const t = logTop(ms);
      kit.front('p15LogTop', t.x - bx, t.y - by, t.rot, LOG_S, logShow);
    }
    if (kit.once('thump', LOG_LAND / CORD_MS)) {
      kit.jolt(6);
      kit.shout('ドスン', LOG_X + 20 - bx, -50, 8, 'paper', 1.6, 900);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 700, x: LOG_X + 10 + 14 * i - bx, y: gy - 2, vx: -30 + 20 * i, vy: -10, scale0: 1.4, scale1: 2.8 });
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'p15Chip', life: 1_000, x: LOG_X + 20 + 20 * kit.random() - bx, y: gy - 4, vx: -60 + 140 * kit.random(), vy: -120 - 80 * kit.random(), gravity: 600, floor: gy - 1, bounce: 0.35, scale0: 1.5, scale1: 1.4, spin: 500 * kit.flip() });
    }

    // The head saw: hidden in its head, a peep on the second pull, standing tall from the roar.
    const head = Math.max(0.36 * b.peek, pop((ms - ROAR) / 160) * (1 - b.sink));
    if (head > 0.01) {
      const reach = lerp(-12, 22, head);
      const flick = b.rev > 0.5 && Math.floor(e / 35) % 2 === 0;
      kit.back(flick ? 'p15SawB' : 'p15SawA', Math.sin(r) * reach, -Math.cos(r) * reach, kit.body.rot, 0.85, 1);
      if (b.rev > 0.5 && ms < 6_700 && kit.every(190)) {
        const px = Math.sin(r) * (reach + 1) + Math.cos(r) * 11;
        const py = -Math.cos(r) * (reach + 1) + Math.sin(r) * 11;
        kit.spawn({ kind: 'smokePuff', life: 700, x: px, y: py, vx: 34, vy: -30, scale0: 0.35, scale1: 0.9 });
      }
    }

    // The cord and its grip; the hand on the grip, and the other on it for the big one.
    if (b.grip > 0.02) {
      const gx = lerp(GRIP_REST.x, GRIP_OUT.x, b.pull);
      const gyR = lerp(GRIP_REST.y, GRIP_OUT.y, b.pull);
      const dx = gx - PORT.x;
      const dy = gyR - PORT.y;
      kit.front('p15Port', PORT.x, PORT.y, 0, 1, b.grip);
      kit.front('p15Cord', PORT.x, PORT.y, Math.atan2(dy, dx) * DEG, 1, b.grip, Math.max(0.05, Math.hypot(dx, dy) / 10));
      kit.front('p15Grip', gx, gyR, 0, 1, b.grip);
      kit.hand(gx + 1, gyR);
      if (bellMs(ms, 2_850, 3_050, PULLS[2] + 300, PULLS[2] + 500) > 0.5) kit.hand(gx - 4, gyR + 3);
      else kit.hand(-25, 10);
    } else {
      // Saws out of both forearms: thrown up in the roar, then one driven into the log, the other cocked behind.
      const arms = pop((ms - ROAR) / 160) * (1 - smoothstep(7_000, 7_350, ms));
      const cutTip = LOG_X - LOG_HALF + 2 * LOG_HALF * b.cut + 4;
      const rock = 2.2 * Math.sin(e / 28) * b.saw;
      const rx = lerp(30, cutTip - ARM_LEN - bx + rock, b.saw);
      const ry = lerp(lerp(-6, 6, b.proud), CUT_Y - by, b.saw);
      const lx = lerp(-30, -26, b.saw);
      const ly = lerp(-6, 2, Math.max(b.saw, b.proud));
      kit.hand(lx, ly);
      kit.hand(rx, ry);
      if (arms > 0.01) {
        const flick = Math.floor(e / 35) % 2 === 0;
        kit.front(flick ? 'p15ArmSawA' : 'p15ArmSawB', rx, ry, lerp(-30, 0, Math.max(b.saw, b.proud)), arms, 1);
        kit.front(flick ? 'p15ArmSawB' : 'p15ArmSawA', lx, ly, lerp(210, 160, Math.max(b.saw, b.proud)), arms, 1);
      }
    }

    // The three pulls.
    if (kit.once('cough', (PULLS[0] + PULL_OUT) / CORD_MS)) {
      kit.shout('プスン', -30, -34, -8, 'paper', 0.95, 800);
      kit.spawn({ kind: 'smokePuff', life: 700, x: 2, y: -28, vx: 4, vy: -16, scale0: 0.3, scale1: 0.7 });
    }
    if (kit.once('splutter', (PULLS[1] + PULL_OUT) / CORD_MS)) {
      kit.shout('ブルルッ…', -32, -36, -8, 'paper', 1, 900);
      kit.spawn({ kind: 'smokePuff', life: 800, x: -2, y: -30, vx: -6, vy: -18, scale0: 0.4, scale1: 0.9 });
    }
    if (kit.once('peer', 1_250 / CORD_MS)) kit.shout('?', 26, -28, 10, 'paper', 0.9, 500);
    kit.flash(bellMs(ms, ROAR, ROAR + 15, ROAR + 40, ROAR + 70));
    if (kit.once('roar', ROAR / CORD_MS)) {
      kit.jolt(5);
      kit.shout('ヴォォォン!!', -10, -78, -6, 'fxOrange', 1.9, 1_300);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'smokePuff', life: 800, x: 10, y: -32, vx: 40 + 60 * kit.random(), vy: -30 - 30 * kit.random(), drag: 2, scale0: 0.5, scale1: 1.3 });
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'spark', life: 300, x: 0, y: -40, vx: -120 + 240 * kit.random(), vy: -60 - 120 * kit.random(), drag: 3, scale0: 1, scale1: 0.3 });
    }

    // The charge across: dust kicked up behind, speed lines.
    if (kit.once('dash', DASH / CORD_MS)) {
      kit.shout('ダッ', -30, -40, -8, 'paper', 1.5, 600);
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'dust', life: 600, x: -10, y: gy - 2, vx: -80 - 40 * i, vy: -10, drag: 2, scale0: 1.4, scale1: 2.6 });
    }
    if (ms > DASH && ms < DASH + DASH_LEN + 40 && kit.every(25)) kit.spawn({ kind: 'streak', life: 220, x: -30 - 20 * kit.random(), y: -20 + 40 * kit.random(), vx: -120, rot0: 90, scale0: 1.5, scale1: 1 });

    // Sawing: chips and sawdust spraying from where the bar goes into the wood, landing and lying.
    if (b.saw > 0.6 && ms < SAW_DONE) {
      const kx = LOG_X - LOG_HALF + 2 * LOG_HALF * b.cut;
      if (kit.every(35)) {
        kit.spawn({ kind: 'p15Chip', life: 1_500, x: kx - bx, y: CUT_Y - by, vx: -40 - 120 * kit.random(), vy: -60 - 120 * kit.random(), gravity: 600, floor: gy - 1, bounce: 0.3, scale0: 1.5, scale1: 1.3, spin: 600 * kit.flip() });
      }
      if (kit.every(90)) kit.spawn({ kind: 'spark', life: 160, x: kx - bx, y: CUT_Y - by, scale0: 0.8, scale1: 0.3 });
      if (kit.every(300)) kit.spawn({ kind: 'dust', life: 500, x: kx - bx, y: CUT_Y + 4 - by, vx: -20, vy: 10, scale0: 1, scale1: 1.8 });
    }
    if (kit.once('saw', (SAW_IN + 100) / CORD_MS)) kit.shout('ギャギャギャッ', LOG_X - 50 - bx, -52, 8, 'fxOrange', 1.4, 1_300);

    // Delighted: one more rev for luck, then it hops home as the saws wind down.
    if (kit.once('luck', 6_500 / CORD_MS)) kit.shout('ヴォン!', -36, -56, -8, 'fxOrange', 1.2, 700);
    if (kit.once('down', 6_950 / CORD_MS)) kit.spawn({ kind: 'smokePuff', life: 420, x: 0, y: -30, vy: -14, scale0: 0.3, scale1: 0.7 });

    return {
      mouth: b.roar > 0.3 ? [0.8, 0.5] : b.proud > 0.3 ? [0.4, 0.9] : b.startle > 0.3 ? [0.45, 0] : b.saw > 0.5 ? [0.45, 0.7] : b.rev > 0.5 ? [0.3, 0.8] : b.windup > 0.3 ? [0.08, 0] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// A rank of shadow knights.
// ─────────────────────────────────────────────────────────────────────────────

const RANK_MS = 7_800;
/** It steps a little to the left to give the rank room. */
const RANK_SHIFT = -12;
/** The pool spreads out from under it across the ground to here (world), this wide. */
const POOL_X = 92;
const POOL_SX = 3.7;
/** The knights, back rank first so the front rank stands in front: where (world), how big, how far back, when each climbs out. */
const KNIGHT_X = [62, 100, 138, 42, 80, 118, 156] as const;
const KNIGHT_S = [1.0, 1.0, 1.0, 1.15, 1.15, 1.15, 1.15] as const;
const KNIGHT_Y = [-9, -9, -9, 0, 0, 0, 0] as const;
const KNIGHT_RISE = [2_900, 3_060, 3_220, 2_600, 2_760, 3_380, 3_540] as const;
/** The last of the front rank is a beat late going down. */
const LATE_I = 6;
/** The word, then all kneel together but the one, the nod, and back into the shadow. */
const COMMAND = 2_300;
const KNEEL = 4_400;
const LATE = 4_950;
const NOD = 5_250;
const SINK = 6_250;
/** The cut out to the field, just after the word. */
const CUT_WIDE = COMMAND + 250;

const RANK = { reach: 0, pool: 0, eyes: 0, still: 0, word: 0, proud: 0, nod: 0, dark: 0 };

function rankBeats(ms: number): typeof RANK {
  RANK.reach = smoothstep(300, 800, ms) * (1 - smoothstep(SINK, SINK + 400, ms));
  RANK.pool = smoothstep(700, 2_600, ms) * (1 - smoothstep(6_700, 7_400, ms));
  RANK.eyes = smoothstep(1_500, 2_100, ms) * (1 - smoothstep(6_900, 7_400, ms));
  RANK.still = bellMs(ms, 1_800, 1_950, COMMAND - 60, COMMAND);
  RANK.word = bellMs(ms, COMMAND - 60, COMMAND, COMMAND + 350, COMMAND + 600);
  RANK.proud = smoothstep(KNEEL, KNEEL + 300, ms) * (1 - smoothstep(SINK, SINK + 500, ms));
  RANK.nod = bellMs(ms, NOD, NOD + 150, NOD + 300, NOD + 500);
  RANK.dark = smoothstep(1_600, 2_800, ms) * (1 - smoothstep(6_600, 7_350, ms));
  return RANK;
}

/**
 * The rising. It steps aside and holds its hand out, palm
 * down; its own shadow runs out from under it and spreads across the
 * ground into a great pool rimmed with violet light, the sky darkening.
 * Close on its eyes as they kindle blue-violet, dead still. One word. Far
 * back: black smoke wells up out of the pool and armoured knights of shadow
 * climb out of it, one after another, two ranks of them, eyes lighting blue
 * in their visors. They stand. Then the whole rank goes down on one knee
 * before it together, all but the last, who is a beat late and scrambles
 * down. It gives a small nod. They sink back into the shadow, the pool
 * draws back under it, and the light comes back.
 */
const shadowKnightArmy: SuperpowerDef = {
  title: 'Shadow Knight Army',
  costume: { body: 'trenchCoat' },
  ms: RANK_MS,
  pose(p, { q, e, k }) {
    const ms = q * RANK_MS;
    const b = rankBeats(ms);
    // Stepped aside, hand out, cool: eyes on the pool.
    p.x += RANK_SHIFT * smoothstep(100, 600, ms) * (1 - smoothstep(7_000, 7_600, ms)) * k;
    blend(p, halfLid, b.reach * (1 - b.word) * k);
    p.gazeX = lerp(p.gazeX, 0.7, b.reach * k);
    p.gazeY = lerp(p.gazeY, 0.35, b.reach * (1 - b.still) * k);
    // Dead still, eyes front, then the word: fierce.
    p.gazeX = lerp(p.gazeX, 0, b.still * k);
    p.gazeY = lerp(p.gazeY, 0, b.still * k);
    blend(p, fierce, b.word * k);
    p.stretch += 0.04 * b.word * k;
    // The knights rising: eyes on them.
    p.gazeY = lerp(p.gazeY, 0.05, bellMs(ms, COMMAND + 200, COMMAND + 500, 6_000, 6_400) * k);
    // The rank kneels: it stands proud and gives a small nod.
    blend(p, halfLid, b.proud * k);
    p.stretch += 0.05 * b.proud * k;
    p.y -= 1.2 * b.proud * k;
    p.rot += 6 * b.nod * k;
    p.y += 2 * b.nod * k;
    p.x += 0.15 * Math.sin(e / 300) * b.eyes * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * RANK_MS;
    const b = rankBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const gy = GROUND - by;

    // The shots: on it as the shadow spreads; close on the eyes for the word; far back for the rising;
    // the kneeling rank; drawing back as they go.
    if (ms < 1_800) kit.camera(1.1, 12, -8);
    else if (ms < CUT_WIDE) kit.camera(lerp(1.4, 1.5, smoothstep(1_800, COMMAND, ms)), -8, -4);
    else if (ms < LATE + 200) kit.camera(0.48, 64, -40, -3 * smoothstep(KNEEL - 300, KNEEL, ms));
    else if (ms < SINK) {
      // A slow push in on it for the nod, the kneeling rank still beside it.
      const push = smoothstep(LATE + 200, NOD + 50, ms);
      kit.camera(Math.exp(lerp(Math.log(0.48), Math.log(0.66), push)), lerp(64, 40, push), -30, -3 * (1 - push));
    } else kit.camera(0.6, 50, -20);
    // The word lands, a white frame, and a hard cut out to the whole field as the shadow wells up.
    if (kit.once('wideCut', CUT_WIDE / RANK_MS)) kit.cut();

    // The world darkens round it.
    if (b.dark > 0.01) kit.back('veilDark', 70 - bx, -40 - by, 0, 2, 0.6 * b.dark);

    // The hand held out over the ground, palm down; the other at its side.
    if (b.reach > 0.02) {
      kit.hand(lerp(22, 32, b.reach), lerp(10, 2, b.reach) + 0.4 * Math.sin(e / 200));
      kit.hand(-25, 11);
    }

    // The pool: its own shadow running out from under it across the ground, rim lit, wisps rising.
    if (b.pool > 0.01) {
      const spread = smoothstep(700, 2_600, ms) * (1 - smoothstep(6_700, 7_400, ms));
      const cx = lerp(0, POOL_X, spread);
      const wobble = 1 + 0.02 * Math.sin(e / 160);
      kit.back('p15Pool', cx - bx, gy + 0.5, 0, 1.25, Math.min(1, b.pool * 1.5), (1 + (POOL_SX - 1) * spread) * wobble);
      if (b.pool > 0.4 && kit.every(90)) {
        const w = 22 * 1.25 * (1 + (POOL_SX - 1) * spread);
        kit.spawn({ kind: 'p15Wisp', life: 1_000, x: cx - w + 2 * w * kit.random() - bx, y: gy - 3, vy: -26, wobble: 4, wobbleRate: 3, scale0: 0.9, scale1: 1.6 });
      }
    }
    if (kit.once('pool', 900 / RANK_MS)) kit.shout('ズズズ', 44, -34, 8, 'fxPurple', 1.1, 1_200);

    // Its eyes kindle blue-violet.
    if (b.eyes > 0.05) {
      kit.eyes('fxPurple');
      kit.front('p15EyeGlow', 0, 0, kit.body.rot, 1, b.eyes * (0.8 + 0.2 * Math.sin(e / 140)));
      kit.tint('fxPurple', 0.12 * b.eyes);
    }

    // The word.
    if (kit.once('command', COMMAND / RANK_MS)) {
      kit.jolt(3);
      kit.shout('立て', -28, -30, -6, 'fxPurple', 1.5, 1_000);
    }
    kit.flash(0.25 * bellMs(ms, COMMAND, COMMAND + 15, COMMAND + 40, COMMAND + 80));
    // The impact frame that hides the cut out to the field.
    kit.flash(0.85 * bellMs(ms, CUT_WIDE - 20, CUT_WIDE, CUT_WIDE + 30, CUT_WIDE + 80));

    // The knights: smoke welling up, each climbing out and growing up out of the shadow; standing; kneeling; sinking.
    for (let i = 0; i < KNIGHT_X.length; i++) {
      const rise = KNIGHT_RISE[i] ?? 0;
      const x = (KNIGHT_X[i] ?? 0) - bx;
      const s0 = KNIGHT_S[i] ?? 1;
      if (ms > rise - 200 && ms < rise + 250 && kit.every(80, `smoke${i}`)) {
        kit.spawn({ kind: 'p15Smoke', life: 700, x: x - 12 + 24 * kit.random(), y: gy - 4, vx: 10 * kit.flip(), vy: -70 - 40 * kit.random(), drag: 1.2, scale0: 0.9 * s0, scale1: 1.8 * s0 });
      }
      if (kit.once(`rise${i}`, rise / RANK_MS)) kit.spawn({ kind: 'shockRing', life: 400, x, y: gy - 2, scale0: 0.2, scale1: 0.9 });
      const up = pop((ms - rise) / 500);
      const sink = smoothstep(SINK + 90 * i, SINK + 90 * i + 450, ms);
      const size = s0 * up * (1 - sink);
      if (size < 0.02) continue;
      const kneelAt = i === LATE_I ? LATE : KNEEL;
      const kneel = ms >= kneelAt;
      const dip = bellMs(ms, kneelAt, kneelAt + 40, kneelAt + 80, kneelAt + 220);
      const y = gy + (KNIGHT_Y[i] ?? 0) + 2 * dip;
      kit.front(kneel ? 'p15KnightKneel' : 'p15KnightStand', x, y, 0, size, 1);
      const eyes = smoothstep(rise + 350, rise + 500, ms) * (1 - sink);
      if (eyes > 0.02) kit.front(kneel ? 'p15KneelEyes' : 'p15KnightEyes', x, y, 0, size, eyes * (0.85 + 0.15 * Math.sin(e / 120 + i)));
    }
    if (kit.once('climb', KNIGHT_RISE[3] / RANK_MS)) kit.shout('ズォォッ', 60, -100, -6, 'fxBlue', 2, 1_000);
    if (kit.once('kneel', KNEEL / RANK_MS)) {
      kit.jolt(2.5);
      kit.shout('ザッ', 90, -70, 8, 'paper', 1.8, 700);
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'dust', life: 600, x: 30 + 26 * i - bx, y: gy - 2, vx: -20 + 40 * kit.random(), scale0: 1, scale1: 2 });
    }
    // The late one, scrambling down with a sweat drop.
    if (kit.once('lateSweat', (LATE - 350) / RANK_MS)) kit.spawn({ kind: 'drop', life: 700, x: (KNIGHT_X[LATE_I] ?? 0) - 6 - bx, y: gy - 84, vx: 14, vy: -14, gravity: 80, scale0: 1.2, scale1: 1 });
    if (kit.once('late', LATE / RANK_MS)) kit.shout('ザッ', (KNIGHT_X[LATE_I] ?? 0) - bx, -78, 10, 'paper', 1.6, 600);
    if (kit.once('sink', SINK / RANK_MS)) kit.shout('トプン', 70, -56, 6, 'fxPurple', 1.4, 800);

    return {
      mouth: b.word > 0.3 ? [0.35, 0] : b.still > 0.3 ? [0.02, 0] : b.proud > 0.5 ? [0.05, 0.4] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The floating window.
// ─────────────────────────────────────────────────────────────────────────────

const PANEL_MS = 6_600;
const PANEL_X = 40;
const PANEL_Y = -50;
const PANEL_S = 1.25;
const CHIME = 450;
const TAP = 3_450;
const CLOSE = 3_800;
const LEVEL = 4_000;
/** The choice it presses, on the panel. */
const PICK = { x: -11.5, y: 15.5 };

const WIN = { startle: 0, read: 0, choose: 0, reach: 0, rise: 0, glow: 0, check: 0, hop: 0 };

function winBeats(ms: number): typeof WIN {
  WIN.startle = bellMs(ms, CHIME, CHIME + 60, 800, 1_100);
  WIN.read = bellMs(ms, 950, 1_200, 2_650, 2_800);
  WIN.choose = bellMs(ms, 2_700, 2_850, TAP + 80, TAP + 250);
  WIN.reach = bellMs(ms, 3_150, 3_400, TAP + 100, TAP + 400);
  WIN.rise = smoothstep(LEVEL, LEVEL + 900, ms);
  WIN.glow = bellMs(ms, LEVEL, LEVEL + 300, 5_200, 5_700);
  WIN.check = bellMs(ms, 5_250, 5_450, 5_800, 5_950);
  WIN.hop = bellMs(ms, 5_950, 6_050, 6_100, 6_300);
  return WIN;
}

/**
 * The system window. A chime, and a translucent blue panel pops up in
 * front of it, bars and lines of glyphs and an alert mark on it. It jumps.
 * It reads, eyes running along the lines; two choices light along the foot
 * and it dithers between them, then reaches out and taps one. The panel
 * snaps shut; a ring of light runs up its body from its feet to the top of
 * its head, eyes glowing, and a little up-arrow and +1 float off. It looks
 * itself over for the difference, and gives a small, pleased hop.
 */
const levelUpChoicePanel: SuperpowerDef = {
  title: 'Level-Up Choice Panel',
  costume: { body: 'hoodie' },
  ms: PANEL_MS,
  pose(p, { q, e, k }) {
    const ms = q * PANEL_MS;
    const b = winBeats(ms);
    // Startled: jumped and leant back, eyes round.
    blend(p, round, b.startle * k);
    p.y -= 5 * bellMs(ms, CHIME, CHIME + 80, CHIME + 200, 800) * k;
    p.rot -= 6 * b.startle * k;
    p.x -= 2 * b.startle * k;
    p.gazeX = lerp(p.gazeX, 0.6, b.startle * k);
    p.gazeY = lerp(p.gazeY, -0.6, b.startle * k);
    // Reading: lidded, eyes running along each line and back.
    blend(p, halfLid, b.read * k);
    const line = ((ms - 1_200) / 450) % 1;
    p.gazeX = lerp(p.gazeX, 0.3 + 0.55 * clamp(line, 0, 1), b.read * k);
    p.gazeY = lerp(p.gazeY, -0.65 + 0.35 * smoothstep(1_200, 2_600, ms), b.read * k);
    // Choosing: eyes flicking between the two, then on the one.
    blend(p, wide, b.choose * 0.6 * k);
    p.gazeX = lerp(p.gazeX, Math.sin(e / 140) > 0 ? 0.35 : 0.85, b.choose * (1 - b.reach) * k);
    p.gazeX = lerp(p.gazeX, 0.35, b.reach * k);
    p.gazeY = lerp(p.gazeY, -0.2, b.choose * k);
    // Levelling up: tall, eyes alight, fierce and cool.
    blend(p, fierce, b.glow * k);
    p.stretch += 0.06 * b.glow * k;
    p.y -= 1.5 * b.glow * k;
    p.gazeX = lerp(p.gazeX, 0, b.glow * k);
    p.gazeY = lerp(p.gazeY, 0, b.glow * k);
    // It looks itself over for the difference, then a pleased hop.
    blend(p, round, b.check * k);
    p.gazeY = lerp(p.gazeY, 0.8, b.check * k);
    p.gazeX = lerp(p.gazeX, 0.3 * Math.sin(e / 120), b.check * k);
    blend(p, happy, smoothstep(5_950, 6_050, ms) * k);
    p.y -= 5 * b.hop * k;
    p.stretch += 0.05 * b.hop * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * PANEL_MS;
    const b = winBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const px = PANEL_X - bx;
    const py = PANEL_Y - by;

    // The shots: it and the window popping up; close on the window and its eyes as it reads; the choice;
    // back to take in the light going up through it; in again for the hop.
    if (ms < 750) kit.camera(1, 22, -22);
    else if (ms < 2_650) kit.camera(lerp(1.06, 1.14, smoothstep(750, 2_600, ms)), 23, -34);
    else if (ms < CLOSE + 100) kit.camera(1.04, 20, -24);
    else if (ms < 5_250) kit.camera(0.82, 0, -30);
    else kit.camera(1.05, 6, -12);

    // The panel: popped up with a chime, snapped shut sideways once chosen.
    const open = pop((ms - CHIME) / 220);
    const shut = smoothstep(CLOSE, CLOSE + 140, ms);
    if (open > 0.01 && shut < 0.99) {
      const s = PANEL_S * open;
      const sx = 1 - shut;
      const hover = 0.8 * Math.sin(e / 300);
      kit.front('p15Panel', px, py + hover, 0, s, 1, sx);
      const text = smoothstep(650, 900, ms);
      if (text > 0.01) kit.front('p15PanelText', px, py + hover, 0, s, text, sx);
      const btns = smoothstep(2_650, 2_850, ms);
      if (btns > 0.01) kit.front('p15PanelBtns', px, py + hover, 0, s, btns, sx);
      if (ms > TAP) kit.front('p15BtnLit', px, py + hover, 0, s * (1 + 0.06 * (1 - smoothstep(TAP, TAP + 150, ms))), 1, sx);
    }
    if (kit.once('chime', CHIME / PANEL_MS)) {
      kit.shout('ピロン', 62, -82, 8, 'fxCyan', 1.1, 800);
      kit.shout('ビクッ', -36, -30, -10, 'paper', 1, 700);
    }
    if (b.choose > 0.5 && kit.once('dither', 2_950 / PANEL_MS)) kit.sweat();

    // The hand goes out and taps the left choice.
    if (b.reach > 0.02) {
      const tx = PANEL_X + PICK.x * PANEL_S - bx;
      const ty = PANEL_Y + PICK.y * PANEL_S - by;
      const press = bellMs(ms, TAP - 80, TAP, TAP + 60, TAP + 160);
      kit.hand(lerp(24, tx + 1, b.reach), lerp(10, ty + 3 - 1.5 * press, b.reach));
    }
    if (kit.once('tap', TAP / PANEL_MS)) {
      kit.shout('ピッ', 6, -52, -6, 'fxCyan', 1, 600);
      kit.spawn({ kind: 'spark', life: 220, x: PANEL_X + PICK.x * PANEL_S - bx, y: PANEL_Y + PICK.y * PANEL_S - by, scale0: 1, scale1: 0.3 });
    }
    if (kit.once('close', CLOSE / PANEL_MS)) kit.spawn({ kind: 'glint', life: 300, x: px, y: py, scale0: 1.4, scale1: 0.3 });

    // Levelling up: a column of light goes up through it, and a ring of light runs up it from its feet to the top of its head.
    const column = bellMs(ms, LEVEL, LEVEL + 120, LEVEL + 900, LEVEL + 1_300);
    if (column > 0.01) {
      kit.back('p15Column', 0, 26, -90, 0.55 * (0.6 + 0.4 * column), column, 0.4 + 1.6 * smoothstep(LEVEL, LEVEL + 300, ms));
      kit.back('veilDark', 0, -20, 0, 1.2, 0.35 * column);
    }
    const ring = bellMs(ms, LEVEL, LEVEL + 100, LEVEL + 800, LEVEL + 950);
    if (ring > 0.01) {
      const ry = lerp(24, -24, smoothstep(LEVEL, LEVEL + 900, ms));
      const width = Math.sqrt(Math.max(0, 1 - (ry / 30) * (ry / 30)));
      const sx = 0.35 + 0.75 * width;
      kit.back('p15RingBack', 0, ry, 0, 1, ring, sx);
      kit.front('p15RingFront', 0, ry, 0, 1, ring, sx);
      if (kit.every(60)) kit.spawn({ kind: 'streak', life: 400, x: -24 + 48 * kit.random(), y: ry, vy: -60, scale0: 0.8, scale1: 0.4 });
    }
    if (b.glow > 0.05) {
      kit.eyes('fxCyan');
      kit.tint('fxCyan', 0.22 * b.glow * (0.8 + 0.2 * Math.sin(e / 90)));
    }
    if (kit.once('level', (LEVEL + 900) / PANEL_MS)) {
      kit.spawn({ kind: 'shockRing', life: 500, x: 0, y: -26, scale0: 0.2, scale1: 1 });
      kit.shout('ピコーン', -44, -62, -8, 'fxCyan', 1.5, 900);
    }

    // The marker: an up-arrow and +1, floating up off its head.
    const mark = bellMs(ms, LEVEL + 900, LEVEL + 1_050, 5_700, 6_000);
    if (mark > 0.01) {
      const rise = smoothstep(LEVEL + 900, 6_000, ms);
      const mx = 24 - bx;
      const my = -44 - 18 * rise - by;
      const s = 1.15 * pop((ms - LEVEL - 900) / 200);
      kit.front('p15UpArrow', mx - 10 * s, my, 0, s, mark);
      kit.front('p15Plus', mx + 1 * s, my, 0, s, mark);
      kit.front('p15D1', mx + 8 * s, my, 0, s, mark);
    }

    return {
      mouth: b.startle > 0.3 ? [0.4, 0] : b.glow > 0.3 ? [0.05, 0.5] : b.hop > 0.2 || ms > 6_000 ? [0.2, 0.9] : b.read > 0.3 ? [0.04, 0] : null,
      head: null,
    };
  },
};

export const SUPERPOWERS_15: Record<string, SuperpowerDef> = { hundredPercentBurst, greenStormPunch, frostAndFlameHalves, pullCordSawCharge, shadowKnightArmy, levelUpChoicePanel };
