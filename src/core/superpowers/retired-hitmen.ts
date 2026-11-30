/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/retired-hitmen.ts.
 *
 * Retired hitmen and their shop: a mind reader who steps out of every punch so
 * it lands on someone else, a strike turned into a flick under a wife's smile,
 * a brawl that ends inside a running big wheel, a tipsy swaying fighter, and
 * a father's leap for the last school backpack.
 *
 * Every beat is written in milliseconds and turned into a fraction of the
 * move, so the fast things (a punch, a flick, a snatch) keep their real speed.
 * Things that stand still in the world while the body moves (a dummy, a wheel,
 * a second figure) have the body's own position taken off.
 */
import { asleep, blend, fierce, halfLid, happy, round, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, jitter, springAt, tossAt } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

/** Where the ledge it stands on is, in body units. */
const GROUND = 26;
const VIEW = { zoom: 1, x: 0 };
const POINT = { x: 0, y: 0 };

/** Centre of the eyes this frame, for anything worn over them. */
function eyesMid(kit: SuperKit): { x: number; y: number } {
  const [left, right] = kit.body.eyes;
  MID.x = (left.x + right.x) / 2;
  MID.y = (left.y + right.y) / 2;
  return MID;
}
const MID = { x: 0, y: 0 };

// ─────────────────────────────────────────────────────────────────────────────
// The mind reader who steps out of every punch.
// ─────────────────────────────────────────────────────────────────────────────

const MR_MS = 8_000;
const mr = (ms: number): number => ms / MR_MS;
/** The big boss, to its left: where it stands and how big it is. */
const BOSS_X = -74;
const BOSS_S = 1.26;
const BOSS_Y = GROUND - 26 * BOSS_S;
/** The fist's rest, at the boss's right side. */
const REST = { x: BOSS_X + 36, y: BOSS_Y + 14 };
/** The lab-coat dummy, standing right behind it. */
const DUMMY_X = 34;
const DUMMY_S = 1.1;
/** When each strike lands on the dummy. */
const STRIKES = [2_150, 3_250, 4_350] as const;
const HIT_NAMES = ['hit0', 'hit1', 'hit2'] as const;
const READ_NAMES = ['read0', 'read1', 'read2'] as const;
const PICS = ['p37PicPunch', 'p37PicSweep', 'p37PicSwing'] as const;
/** Where each strike starts its last rush, where it lands (world), and how its path bends. */
const FROM = [
  { x: -62, y: -24 },
  { x: -62, y: 8 },
  { x: 20, y: -118 },
] as const;
const TO = [
  { x: 24, y: -24 },
  { x: 24, y: 15 },
  { x: 33, y: -42 },
] as const;
const BEND = [0, -9, 6] as const;
const HIT_SAY = ['ドゴッ', 'バキッ', 'ゴンッ'] as const;
const TOPPLE = 4_700;
const DAYDREAM = 5_250;
const CAUGHT = 6_300;

const MRB = { set: 0, read: 0, duck: 0, hop: 0, side: 0, stare: 0, sigh: 0, end: 0, smug: 0 };

function mindBeats(ms: number): typeof MRB {
  const [s0, s1, s2] = STRIKES;
  MRB.set = 1 - smoothstep(600, 800, ms);
  MRB.read = bell(ms, 760, 900, 1_380, 1_520);
  // Each dodge starts before the fist has even left: it already knew.
  MRB.duck = bell(ms, s0 - 300, s0 - 200, s0 + 220, s0 + 480);
  MRB.hop = bell(ms, s1 - 300, s1 - 160, s1 + 160, s1 + 420);
  MRB.side = bell(ms, s2 - 330, s2 - 200, s2 + 260, s2 + 560);
  MRB.smug = bell(ms, 1_500, 1_700, DAYDREAM, DAYDREAM + 200);
  MRB.stare = bell(ms, 5_650, 5_800, 7_150, 7_350);
  MRB.sigh = bell(ms, 7_200, 7_350, 7_700, 7_950);
  MRB.end = 1 - smoothstep(7_550, 7_950, ms);
  return MRB;
}

/** The camera: on all three, a push in on its eyes, back on all three for the strikes, a two-shot for the joke. */
function mindView(ms: number): typeof VIEW {
  VIEW.zoom = 0.7;
  VIEW.x = -30;
  if (ms >= 720 && ms < 1_380) {
    VIEW.zoom = lerp(1.26, 1.3, smoothstep(720, 1_380, ms));
    VIEW.x = -4;
  } else if (ms >= 1_380 && ms < DAYDREAM) {
    VIEW.zoom = 0.7;
    VIEW.x = -29;
    for (let i = 0; i < STRIKES.length; i++) {
      const s = STRIKES[i] ?? 0;
      VIEW.zoom += 0.04 * bell(ms, s, s + 30, s + 120, s + 420);
    }
  } else if (ms >= DAYDREAM) {
    VIEW.zoom = lerp(0.8, 0.83, smoothstep(DAYDREAM, 7_400, ms));
    VIEW.x = -40;
  }
  return VIEW;
}

/** Where the boss's punching fist is (world), and how far it is through a rush (0..1, for the smear). */
const FIST = { x: 0, y: 0, rush: 0, rot: 0, len: 0 };
function fistAt(ms: number): typeof FIST {
  FIST.x = REST.x;
  FIST.y = REST.y;
  FIST.rush = 0;
  FIST.rot = 0;
  for (let i = 0; i < STRIKES.length; i++) {
    const s = STRIKES[i] ?? 0;
    const from = FROM[i] ?? FROM[0];
    const to = TO[i] ?? TO[0];
    if (ms < s - 560 || ms > s + 520) continue;
    if (i === 2) {
      // The overhead: hauled high into the air, held, then slammed straight down.
      if (ms < s - 110) {
        const up = smoothstep(s - 540, s - 260, ms);
        FIST.x = lerp(REST.x, from.x, up);
        FIST.y = lerp(REST.y, from.y, up) + 2 * Math.sin(ms / 40) * smoothstep(s - 260, s - 200, ms);
        FIST.rot = lerp(0, 90, up);
        return FIST;
      }
    } else if (ms < s - 120) {
      // The wind-up: drawn back towards the boss, then lined up.
      const back = smoothstep(s - 420, s - 220, ms);
      FIST.x = lerp(REST.x, from.x - 8, back);
      FIST.y = lerp(REST.y, from.y, back);
      return FIST;
    }
    if (ms < s) {
      // The rush: about a tenth of a second.
      const k = (ms - (s - (i === 2 ? 110 : 120))) / (i === 2 ? 110 : 120);
      arcAt(k * k * (3 - 2 * k) * 0.3 + k * 0.7, i === 2 ? from.x : from.x - 8, from.y, to.x, to.y, BEND[i] ?? 0, POINT);
      FIST.x = POINT.x;
      FIST.y = POINT.y;
      FIST.rush = 1;
      FIST.rot = i === 2 ? 90 : i === 1 ? -14 : 0;
      FIST.len = Math.hypot(POINT.x - from.x, POINT.y - from.y);
      return FIST;
    }
    // Held a beat on the hit, then home.
    const home = smoothstep(s + 110, s + 480, ms);
    FIST.x = lerp(to.x, REST.x, home);
    FIST.y = lerp(to.y, REST.y, home);
    FIST.rot = lerp(i === 2 ? 90 : i === 1 ? -14 : 0, 0, home);
    return FIST;
  }
  return FIST;
}

/** How far the dummy is tipped (degrees, about its foot) and lifted. */
const DUMMY = { rot: 0, lift: 0 };
function dummyAt(ms: number): typeof DUMMY {
  DUMMY.rot = 0;
  DUMMY.lift = 0;
  for (let i = 0; i < STRIKES.length; i++) {
    const s = STRIKES[i] ?? 0;
    if (ms < s) break;
    const t = (ms - s) / 1_000;
    DUMMY.rot += (i === 1 ? 6 : 15) * springAt(t, 2.6, 3.4) * (1 - Math.exp(-t * 60));
    if (i === 1) DUMMY.lift = 9 * Math.max(0, Math.sin(Math.min(Math.PI, t * 9)));
  }
  if (ms > TOPPLE) {
    // Over it goes: slow, then faster, a little bounce as it lands flat.
    const t = (ms - TOPPLE) / 1_000;
    const fall = Math.min(1, (t / 0.42) ** 2);
    const settle = t > 0.42 ? 7 * springAt(t - 0.42, 4, 7) : 0;
    DUMMY.rot = lerp(DUMMY.rot, 90, fall) - settle;
  }
  return DUMMY;
}

/**
 * The mind reader. Hands in its pockets, blond hair, green shop apron, utterly
 * bored. The big boss across from it raises his fists; it hears his thoughts
 * click in like a radio, eyes flickering. Each time a thought cloud shows the
 * next blow (a straight punch, a low sweep, a hammer from overhead) it is
 * already moving before the fist leaves: it ducks, it hops, it steps aside,
 * and each blow slams into the lab-coat dummy standing right behind it. The
 * dummy keels over. Then a darker cloud floats over the boss: the little mind
 * reader squashed flat. It turns and stares at him, a vein ticking; he jumps,
 * the thought pops, and he looks away whistling.
 */
const mindReadDodge: SuperpowerDef = {
  title: 'Mind-Read Dodge',
  ms: MR_MS,
  pose(p, { q, e, k }) {
    const ms = q * MR_MS;
    const b = mindBeats(ms);
    // Bored: lids half down, a slow sway, eyes on the boss.
    blend(p, halfLid, 0.85 * k);
    p.gazeX = lerp(p.gazeX, -0.55, k);
    p.gazeY = lerp(p.gazeY, 0, k);
    p.x += 0.6 * Math.sin(e / 520) * b.end * k;
    // Reading: eyes open a touch, level, still.
    blend(p, wide, 0.35 * b.read * k);
    // The duck: down and flat, eyes rolling up to watch the fist go over.
    p.y += 18 * b.duck * k;
    p.gazeY = lerp(p.gazeY, -0.8, b.duck * k);
    // The hop: up, lazily, eyes down at the sweep passing under.
    p.y -= 36 * b.hop * k;
    p.stretch += 0.08 * b.hop * k;
    p.gazeY = lerp(p.gazeY, 0.85, b.hop * k);
    p.gazeX = lerp(p.gazeX, 0.1, b.hop * k);
    // The step aside: a slide to the left, leaning, eyes up at the hammer.
    p.x -= 19 * b.side * k;
    p.rot -= 9 * b.side * k;
    p.gazeX = lerp(p.gazeX, 0.6, b.side * k);
    p.gazeY = lerp(p.gazeY, -0.7, b.side * k);
    // The stare: flat lids, dead level at the boss.
    p.lid = lerp(p.lid, 0.62, b.stare * k);
    p.open = lerp(p.open, 0.75, b.stare * k);
    p.slant = lerp(p.slant, -6, b.stare * k);
    p.gazeX = lerp(p.gazeX, -1, b.stare * k);
    p.gazeY = lerp(p.gazeY, 0, b.stare * k);
    // The sigh: eyes shut, a sag.
    blend(p, happy, 0.6 * b.sigh * k);
    p.y += 2 * b.sigh * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * MR_MS;
    const b = mindBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = mindView(ms);
    kit.camera(view.zoom, view.x);

    // The lab: a pale floor, a flask bubbling away on either side.
    kit.back('p37LabFloor', -20 - bx, GROUND - by, 0, 1, b.end);
    kit.back('p37Flask', -168 - bx, GROUND - by, 0, 1.1, b.end);
    kit.back('p37Flask', 150 - bx, GROUND - by, 0, 0.8, b.end, -1);
    if (b.end > 0.5 && kit.every(380, 'fizz')) {
      const right = kit.flip() > 0;
      kit.spawn({ kind: 'p37Fizz', life: 1_100, x: (right ? 150 : -168) - bx + 4 * kit.random(), y: GROUND - (right ? 34 : 46) - by, vy: -22, wobble: 3, wobbleRate: 5, scale0: 0.6, scale1: 1.1 });
    }

    // The dummy standing behind it: wobbling at each blow, then over it goes.
    const dummy = dummyAt(ms);
    kit.back('p37LabDummy', DUMMY_X - bx, GROUND - by - dummy.lift, dummy.rot, DUMMY_S, b.end);

    // The boss: lunging a step with each blow, jumping when caught out.
    let bossX = BOSS_X;
    for (let i = 0; i < STRIKES.length; i++) {
      const s = STRIKES[i] ?? 0;
      bossX += 12 * bell(ms, s - 200, s - 100, s + 120, s + 450);
    }
    const jump = ms > CAUGHT ? 7 * Math.max(0, Math.sin(Math.min(Math.PI, ((ms - CAUGHT) / 1_000) * 11))) : 0;
    const bossY = BOSS_Y - jump + 0.8 * Math.sin(e / 300);
    const whistling = ms > CAUGHT + 80;
    kit.front(whistling ? 'p37BossWhistle' : 'p37Boss', bossX - bx, bossY - by, whistling ? -6 : 0, BOSS_S, b.end);
    // His other fist, up and ready; the punching one.
    const guard = 1 - smoothstep(CAUGHT, CAUGHT + 300, ms);
    kit.front('p37BossFist', bossX - 27 - bx, bossY + 12 - 8 * guard - by, -30 * guard, 1.2, b.end);
    const fist = fistAt(ms);
    if (fist.rush > 0) kit.front('p37Smear', fist.x - bx, fist.y - by, fist.rot === 90 ? 90 : fist.rot, 1, 0.9, clamp(fist.len / 40, 0.2, 2.4));
    kit.front('p37BossFist', fist.x - bx, fist.y - by - (fist.x === REST.x ? jump : 0), fist.rot, 1.35, b.end);

    // Tuning in: its eyes go cyan and the thought waves ripple out of it towards him.
    let reading = b.read;
    for (let i = 0; i < STRIKES.length; i++) {
      const s = STRIKES[i] ?? 0;
      reading = Math.max(reading, bell(ms, s - 720, s - 690, s - 520, s - 460));
    }
    reading = Math.max(reading, bell(ms, DAYDREAM + 120, DAYDREAM + 150, DAYDREAM + 420, DAYDREAM + 500));
    if (reading > 0.4) kit.eyes('fxCyan');
    if (reading > 0.5 && kit.every(260, 'waves')) {
      kit.spawn({ kind: 'p37Waves', life: 700, x: -22, y: -14, vx: -40, scale0: 0.8, scale1: 1.6, rot0: 180 });
    }
    if (kit.once('tune', mr(800))) {
      kit.shout('キィン', 22, -46, 8, 'fxCyan', 1.1, 800);
      kit.spawn({ kind: 'glint', life: 400, x: -10, y: -6, scale0: 0.4, scale1: 1.3, spin: 140 });
      kit.spawn({ kind: 'glint', life: 400, x: 11, y: -6, scale0: 0.4, scale1: 1.3, spin: -140 });
    }

    // The thought clouds over the boss: each shows the next blow, a beat before it comes.
    for (let i = 0; i < STRIKES.length; i++) {
      const s = STRIKES[i] ?? 0;
      const on = ms > s - 720 && ms < s - 230;
      if (!on) continue;
      const pop = 1 + 0.25 * springAt((ms - (s - 720)) / 1_000, 4, 9) - 0.25;
      const away = 1 - smoothstep(s - 300, s - 230, ms);
      const sc = 0.95 * clamp(pop, 0, 1.3) * smoothstep(s - 720, s - 680, ms) * away;
      kit.front('p37Bubble', BOSS_X + 22 - bx, -88 - by, 0, sc, 1);
      kit.front(PICS[i] ?? 'p37PicPunch', BOSS_X + 22 - bx, -90 - by, 0, sc * 1.05, 1);
      if (kit.once(READ_NAMES[i] ?? 'read', mr(s - 700))) kit.shout('ピッ', 10, -40, 6, 'fxCyan', 0.7, 400);
    }

    // The blows land on the dummy, never on it.
    for (let i = 0; i < STRIKES.length; i++) {
      const s = STRIKES[i] ?? 0;
      const to = TO[i] ?? TO[0];
      const burst = bell(ms, s - 10, s, s + 60, s + 110);
      if (burst > 0.01) kit.front('p37Impact', to.x + 6 - bx, to.y - by, 20 * i, 1.1, burst);
      if (kit.once(HIT_NAMES[i] ?? 'hit', mr(s))) {
        kit.jolt(3);
        kit.shout(HIT_SAY[i] ?? 'ドゴッ', to.x + 18 - bx, to.y - 22 - by, 10, 'fxOrange', 1.3, 700);
        kit.spawn({ kind: 'shockRing', life: 360, x: to.x + 4 - bx, y: to.y - by, scale0: 0.2, scale1: 0.8 });
        for (let j = 0; j < 4; j++) {
          kit.spawn({ kind: 'spark', life: 420, x: to.x + 6 - bx, y: to.y - by, vx: 90 + 60 * kit.random(), vy: -80 + 160 * kit.random(), drag: 4, scale0: 1, scale1: 0.3, spin: 300 });
        }
      }
    }
    // A wisp of hair, clipped by the punch that went over its head.
    if (kit.once('clip', mr((STRIKES[0] ?? 0) - 40))) {
      kit.spawn({ kind: 'p37Lock', life: 1_600, x: 4, y: -38, vx: 26, vy: -30, gravity: 90, wobble: 8, wobbleRate: 6, scale0: 1, scale1: 0.8, spin: 200 });
      kit.shout('シュッ', -30, -36, -8, 'paper', 0.9, 500);
    }
    if (kit.once('hopWhoosh', mr((STRIKES[1] ?? 0) - 80))) kit.shout('ヒョイ', -30, -66, -8, 'paper', 0.9, 500);
    if (kit.once('sideWhoosh', mr((STRIKES[2] ?? 0) - 120))) kit.shout('スッ', -58, -30, -8, 'paper', 0.9, 500);

    // Down goes the dummy: dust, a thud, stars.
    if (kit.once('thud', mr(TOPPLE + 420))) {
      kit.jolt(4);
      kit.shout('ドサッ', DUMMY_X + 52 - bx, -12, 8, 'paper', 1.2, 800);
      for (let j = 0; j < 6; j++) {
        kit.spawn({ kind: 'dust', life: 900, x: DUMMY_X + 20 + 12 * j - bx, y: GROUND - 4 - by, vx: -20 + 40 * kit.random(), vy: -20 - 20 * kit.random(), scale0: 1.4, scale1: 2.4 });
      }
      kit.spawn({ kind: 'p37Goggles', life: 2_600, x: DUMMY_X + 60 - bx, y: GROUND - 14 - by, vx: 60, vy: -150, gravity: 600, floor: GROUND - 2 - by, bounce: 0.4, scale0: 1, scale1: 1, spin: 500 });
    }
    if (ms > TOPPLE + 600 && ms < 7_400 && kit.every(260, 'stars')) {
      kit.spawn({ kind: 'dizzyStar', life: 700, x: DUMMY_X + 72 - bx + 8 * Math.sin(e / 150), y: GROUND - 18 - by, vy: -10, scale0: 0.8, scale1: 0.5, spin: 200 });
    }

    // The joke: a darker thought. It hears it.
    if (ms > DAYDREAM && ms < CAUGHT + 90) {
      const pop = 1 + 0.25 * springAt((ms - DAYDREAM) / 1_000, 4, 9) - 0.25;
      const sc = clamp(pop, 0, 1.3) * smoothstep(DAYDREAM, DAYDREAM + 40, ms) * (1 - smoothstep(CAUGHT + 40, CAUGHT + 90, ms));
      kit.front('p37BubbleDark', BOSS_X + 22 - bx, -92 - by, 0, sc * 1.05, 1);
      kit.front('p37PicSquash', BOSS_X + 22 - bx, -94 - by, 0, sc * 1.1, 1);
    }
    if (kit.once('dark', mr(DAYDREAM))) kit.spawn({ kind: 'glint', life: 500, x: BOSS_X - 14 - bx, y: BOSS_Y - 4 - by, scale0: 0.5, scale1: 1.6, spin: 160 });
    if (kit.once('stare', mr(5_800))) kit.shout('じとー', 18, -50, 6, 'paper', 1, 1_200);
    if (b.stare > 0.3) kit.front('p37Vein', 20, -22, 0, 0.95 + 0.12 * Math.abs(Math.sin(e / 110)), b.stare);
    if (kit.once('caught', mr(CAUGHT))) {
      kit.shout('ギクッ', BOSS_X + 4 - bx, -70, -8, 'fxOrange', 1.2, 700);
      kit.spawn({ kind: 'puff', life: 500, x: BOSS_X + 22 - bx, y: -92 - by, scale0: 2, scale1: 3.4 });
      kit.spawn({ kind: 'puff', life: 500, x: BOSS_X + 4 - bx, y: -84 - by, scale0: 1.4, scale1: 2.6 });
    }
    if (kit.once('whistle', mr(CAUGHT + 400))) kit.shout('ピュ〜♪', BOSS_X + 36 - bx, -56, 8, 'paper', 1, 1_200);
    if (kit.once('sigh', mr(7_300))) kit.shout('はぁ…', 22, -40, 6, 'paper', 0.9, 700);

    const mouth: [number, number] | [number, number, number] | null =
      b.stare > 0.3 ? [0, 0] : b.sigh > 0.3 ? [0.22, 0] : b.smug > 0.5 && (b.duck > 0.5 || b.hop > 0.5 || b.side > 0.5) ? [0.04, 0.4, 0.8] : [0.03, 0];
    return { mouth, head: 'p37ReaderWear' };
  },
};


// ─────────────────────────────────────────────────────────────────────────────
// The household rule: a strike in earnest, turned into a flick.
// ─────────────────────────────────────────────────────────────────────────────

const HR_MS = 8_000;
const hr = (ms: number): number => ms / HR_MS;
/** The enemy dummy, to its right: the sack's centre, and how big. */
const FOE_X = 84;
const FOE_S = 1.3;
/** Where the wife appears: behind it, to the left. */
const WIFE_X = -60;
const LUNGE = 1_420;
const CHILL = 1_640;
const FLICK = 4_520;
const FALL = 4_950;

const HRB = { wind: 0, lunge: 0, freeze: 0, back: 0, flick: 0, home: 0, grin: 0, wife: 0, warm: 0, end: 0, plaque: 0 };

function ruleBeats(ms: number): typeof HRB {
  HRB.wind = smoothstep(80, 1_300, ms) * (1 - smoothstep(CHILL, CHILL + 40, ms));
  HRB.lunge = smoothstep(LUNGE, LUNGE + 130, ms) * (1 - smoothstep(5_700, 6_250, ms));
  HRB.freeze = bell(ms, CHILL, CHILL + 30, 4_100, 4_300);
  HRB.back = bell(ms, 3_450, 3_650, 4_050, 4_250);
  HRB.flick = bell(ms, 4_250, 4_400, 5_300, 5_600);
  HRB.home = smoothstep(5_700, 6_250, ms);
  HRB.grin = bell(ms, 5_900, 6_150, 7_400, 7_700);
  HRB.wife = smoothstep(CHILL + 60, CHILL + 360, ms) * (1 - smoothstep(7_350, 7_750, ms));
  HRB.warm = smoothstep(6_000, 6_200, ms);
  HRB.plaque = smoothstep(2_500, 2_560, ms) * (1 - smoothstep(5_900, 6_100, ms));
  HRB.end = 1 - smoothstep(7_550, 7_950, ms);
  return HRB;
}

/** The camera: in on the build-up, wide to show her, in on her face and the rule, back on it and the dummy, a two-shot. */
function ruleView(ms: number): typeof VIEW {
  if (ms < CHILL) {
    // A slow push in on it and the dummy, both kept in frame; the camera follows the lunge.
    VIEW.zoom = lerp(0.8, 0.9, smoothstep(0, LUNGE, ms));
    VIEW.x = lerp(28, 50, smoothstep(LUNGE - 100, LUNGE + 200, ms));
  } else if (ms < 2_500) {
    VIEW.zoom = 0.68;
    VIEW.x = 9;
  } else if (ms < 3_450) {
    VIEW.zoom = 1.2;
    VIEW.x = WIFE_X + 6;
  } else if (ms < 5_750) {
    VIEW.zoom = 0.68;
    VIEW.x = 8;
  } else {
    VIEW.zoom = 0.74;
    VIEW.x = 8;
  }
  return VIEW;
}

/** The dummy toppling about its foot: where its centre is, and its tilt. */
const FOE = { x: 0, y: 0, rot: 0 };
function foeAt(ms: number): typeof FOE {
  let rot = 0;
  if (ms > FLICK) {
    const t = (ms - FLICK) / 1_000;
    // A tiny rock back from the flick... then, slowly, over it goes anyway.
    rot = 5 * springAt(t, 3, 6) * (1 - Math.exp(-t * 40));
    if (ms > FALL) {
      const f = (ms - FALL) / 1_000;
      const fall = Math.min(1, (f / 0.36) ** 2);
      rot = lerp(rot, 90, fall) - (f > 0.36 ? 6 * springAt(f - 0.36, 4, 7) : 0);
    }
  }
  const foot = 26.6 * FOE_S;
  const r = (rot * Math.PI) / 180;
  FOE.rot = rot;
  FOE.x = FOE_X + Math.sin(r) * foot;
  FOE.y = GROUND - Math.cos(r) * foot;
  return FOE;
}

/**
 * The household rule. Glasses glaring, it squares up to a dummy, and for once
 * it means it: a jagged red aura of real intent flares up round it and its
 * fist burns red. It lunges, and an inch from the target it freezes. A chill.
 * Behind it, small and smiling, stands its wife: eyes shut, the top of her
 * face in shadow, a dark aura boiling up behind her, and a little plaque on a
 * nail over her head: no knives. It breaks out in a cold sweat, trembling,
 * the red draining out of its fist. Slowly the fist uncurls into a finger
 * cocked against a thumb, and it flicks the dummy on the forehead, very
 * gently. The dummy topples over anyway. It turns back to her with a nervous
 * grin, scratching its head; the darkness lifts off her and she nods.
 */
const householdRuleGlare: SuperpowerDef = {
  title: 'Household Rule Glare',
  costume: { body: 'apron' },
  ms: HR_MS,
  pose(p, { q, e, k }) {
    const ms = q * HR_MS;
    const b = ruleBeats(ms);
    // In earnest: low and heavy, eyes hard, trembling with held power.
    blend(p, fierce, b.wind * k);
    p.gazeX = lerp(p.gazeX, 0.85, Math.min(1, b.wind + b.lunge) * (1 - b.back) * (1 - b.home) * k);
    p.pear += 0.14 * b.wind * k;
    p.y += 2 * b.wind * k;
    p.x += 0.8 * jitter(e, 1) * smoothstep(600, 1_300, ms) * b.wind * k;
    // The lunge.
    p.x += 40 * b.lunge * k;
    p.rot += 7 * b.lunge * (1 - b.freeze * 0.6) * (1 - b.home) * k;
    // Frozen: eyes shrunk to dots, shivering.
    blend(p, round, b.freeze * k);
    p.w = lerp(p.w, 0.7, b.freeze * k);
    p.open = lerp(p.open, 0.18, b.freeze * k);
    p.x += 0.7 * Math.sin(e / 24) * b.freeze * k;
    p.stretch -= 0.04 * b.freeze * k;
    // A look back over its shoulder.
    p.gazeX = lerp(p.gazeX, -1, b.back * k);
    p.gazeY = lerp(p.gazeY, -0.2, b.back * k);
    // The flick: eyes on the dummy, careful.
    p.gazeX = lerp(p.gazeX, 0.7, b.flick * (1 - b.home) * k);
    // Home, a nervous grin at her.
    blend(p, happy, b.grin * k);
    p.gazeX = lerp(p.gazeX, -0.6, b.grin * k);
    p.rot -= 6 * b.grin * k;
    p.blush = Math.max(p.blush, 0.45 * b.grin * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * HR_MS;
    const b = ruleBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = ruleView(ms);
    kit.camera(view.zoom, view.x, 0, b.freeze > 0.5 && ms < 2_500 ? 4 : 0);

    // Its glasses: glaring white while it means business.
    const at = eyesMid(kit);
    kit.front(b.freeze > 0.5 || b.grin > 0.3 || b.back > 0.3 ? 'roundSpecs' : 'roundSpecsGlare', at.x, at.y, kit.body.rot, 1, 1);

    // The killing intent: a red blaze that builds, then snuffs out at the chill.
    const intent = smoothstep(300, 1_200, ms) * (1 - smoothstep(CHILL, CHILL + 60, ms));
    if (intent > 0.01) {
      const flip = Math.floor(e / 80) % 2 === 0;
      kit.back('veilDark', 0, 0, 0, 1, 0.25 * intent);
      kit.back(flip ? 'p37IntentA' : 'p37IntentB', 0, 2, 0, 1 + 0.12 * intent + 0.03 * Math.sin(e / 60), 0.9 * intent, flip ? 1 : -1);
      kit.tint('fxRed', 0.14 * intent);
      kit.shake(1.2 * intent);
      if (kit.every(120, 'embers')) {
        kit.spawn({ kind: 'ember', life: 600, x: -26 + 52 * kit.random(), y: 10 - 30 * kit.random(), vy: -50 - 40 * kit.random(), scale0: 1, scale1: 0.3 });
      }
    }
    if (kit.once('gogo', hr(500))) kit.shout('ゴゴゴ', -40, -46, -8, 'fxRed', 1.2, 1_000);
    // The chill: the blaze puffs out, the picture leans, cold sweat flies.
    if (kit.once('chill', hr(CHILL))) {
      kit.jolt(2);
      kit.shout('ゾクッ', -6, -50, -10, 'fxCyan', 1.5, 900);
      kit.spawn({ kind: 'smokePuff', life: 600, x: 0, y: -10, vy: -30, scale0: 1.6, scale1: 3 });
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'drop', life: 700, x: -16 + 32 * (i / 3), y: -24, vx: (i - 1.5) * 50, vy: -90, gravity: 400, scale0: 1.1, scale1: 0.7 });
      }
    }
    if (b.freeze > 0.3) {
      kit.tint('fxBlue', 0.22 * b.freeze);
      if (kit.every(330, 'sweat')) kit.sweat();
      if (kit.every(260, 'drops')) kit.spawn({ kind: 'drop', life: 600, x: kit.flip() * 22, y: -16, vx: kit.flip() * 20, vy: -40, gravity: 380, scale0: 0.9, scale1: 0.6 });
    }

    // The fist: drawn back and burning; thrust out; held there trembling; turning into a flick.
    const lunge = smoothstep(LUNGE, LUNGE + 130, ms);
    const tremble = b.freeze * Math.sin(e / 22);
    if (ms < FLICK - 260) {
      const hx = lerp(-30, 30, lunge) + 0.8 * tremble;
      const hy = lerp(-2, -4, lunge) + 0.6 * Math.sin(e / 31) * b.freeze;
      const glow = intent * (0.7 + 0.3 * Math.sin(e / 50));
      if (glow > 0.01) kit.front('p37FistGlow', hx, hy, 0, 1 + 0.3 * glow, glow);
      if (lunge > 0.05 && lunge < 0.95) kit.front('p37Smear', hx, hy, 0, 0.5, 0.8, 1.2);
      kit.front(ms < 3_900 ? 'p37BossFist' : 'p37FlickReady', hx, hy, 0, ms < 3_900 ? 0.62 : 1.25, 1);
      kit.front('hand', -24, 14, 0, 1, 1);
    } else if (ms < 5_750) {
      // The flick: cocked, a tiny draw back, and snap.
      const snap = ms > FLICK;
      const hx = lerp(30, 24, smoothstep(FLICK - 260, FLICK - 60, ms)) + (snap ? 3 : 0);
      kit.front(snap ? 'p37FlickDone' : 'p37FlickReady', hx, -6, 0, 1.25, 1);
      kit.front('hand', -24, 14, 0, 1, 1);
    } else {
      // Home: one hand scratching the back of its head.
      const scratch = b.grin * Math.sin(e / 70);
      kit.front('hand', -22 + 1.5 * scratch, -22 + 1.2 * scratch, 0, 1, 1);
      kit.front('hand', 24, 14, 0, 1, 1);
    }
    if (kit.once('flick', hr(FLICK))) {
      kit.shout('ペチッ', 50, -34, 10, 'paper', 1, 700);
      kit.spawn({ kind: 'glint', life: 300, x: 44, y: -8, scale0: 0.4, scale1: 1, spin: 200 });
    }

    // The dummy: rocks from the flick, and keels over anyway.
    const foe = foeAt(ms);
    kit.back('sackDummy', foe.x - bx, foe.y - by, foe.rot, FOE_S, b.end);
    if (kit.once('fall', hr(FALL + 360))) {
      kit.jolt(4);
      kit.shout('ドサッ', FOE_X + 50 - bx, -14, 8, 'paper', 1.3, 900);
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'dust', life: 1_000, x: FOE_X + 8 + 10 * i - bx, y: GROUND - 3 - by, vx: -24 + 48 * kit.random(), vy: -16 - 20 * kit.random(), scale0: 1.4, scale1: 2.6 });
      }
    }
    if (ms > FALL + 500 && ms < 7_500 && kit.every(280, 'stars')) {
      kit.spawn({ kind: 'dizzyStar', life: 700, x: FOE_X + 58 - bx + 7 * Math.sin(e / 140), y: GROUND - 16 - by, vy: -10, scale0: 0.8, scale1: 0.5, spin: 200 });
    }

    // The wife, small and smiling, standing behind it: her aura, her rule.
    if (b.wife > 0.01) {
      const rise = b.wife;
      const dark = (1 - b.warm) * rise;
      if (dark > 0.01) {
        const flip = Math.floor(e / 90) % 2 === 0;
        kit.back('p37WifeVeil', WIFE_X - bx, -30 - by, 0, 1, dark);
        kit.back(flip ? 'p37MenaceA' : 'p37MenaceB', WIFE_X - bx, GROUND - by, 0, 0.5 + 0.75 * rise + 0.03 * Math.sin(e / 70), dark, flip ? 1 : -1);
      }
      // Two nods at the end.
      const nodT = (ms - 6_500) / 350;
      const nod = ms > 6_500 && nodT < 2 ? Math.abs(Math.sin(nodT * Math.PI)) : 0;
      kit.back(b.warm > 0.5 ? 'p37WifeWarm' : 'p37WifeScary', WIFE_X - bx, GROUND - by + 2.5 * nod, 6 * nod, 1.15 * (0.85 + 0.15 * rise), rise);
      // The plaque swings down on its nail above her.
      if (b.plaque > 0.01) {
        const swing = 24 * springAt((ms - 2_500) / 1_000, 1.6, 2.6);
        kit.back('p37RulePlaque', WIFE_X - bx, -92 - by, swing, 1.15, b.plaque);
      }
      if (kit.once('plaque', hr(2_520))) kit.shout('カタン', WIFE_X + 30 - bx, -96, 8, 'paper', 0.9, 600);
    }
    if (kit.once('menace', hr(CHILL + 250))) kit.shout('ゴゴゴゴ', WIFE_X - 40 - bx, -64, -8, 'fxPurple', 1.5, 1_700);
    if (kit.once('smile', hr(2_700))) kit.shout('ニコッ', WIFE_X + 26 - bx, -66, 8, 'fxPink', 1.1, 900);
    if (kit.once('melt', hr(6_000))) {
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'glint', life: 900, x: WIFE_X - 20 + 40 * kit.random() - bx, y: -40 + 40 * kit.random() - by, vy: -20, scale0: 0.9, scale1: 0.3, spin: 120 });
      }
    }
    if (kit.once('nod', hr(6_550))) kit.shout('うんうん', WIFE_X + 28 - bx, -62, 8, 'fxPink', 1, 1_000);
    if (kit.once('heh', hr(6_000))) kit.shout('ハハ…', 26, -40, 8, 'paper', 0.9, 900);

    const mouth: [number, number] | null = b.grin > 0.3 ? [0.18, 0.85] : b.freeze > 0.3 ? [0.16, 0] : b.wind > 0.5 ? [0.06, 0] : null;
    return { mouth, head: null };
  },
};


// ─────────────────────────────────────────────────────────────────────────────
// The fun-park brawl that ends in the big wheel.
// ─────────────────────────────────────────────────────────────────────────────

const FW_MS = 8_500;
const fw = (ms: number): number => ms / FW_MS;
/** The bomber, across the ground to its right; his throwing hand. */
const BX = 112;
const HAND = { x: BX - 20, y: -30 };
/** The big wheel behind him: hub, radius, and how fast it turns (degrees a second, anticlockwise). */
const HUB = { x: 236, y: -132 };
/** Gondolas are drawn this much bigger than their drawing, so it fits in one. */
const CAB_S = 1.25;
const RIM = 88;
const SPIN = 30;
const CRASH = 4_700;
/** The crash gondola's angle round the hub: 150° (lower left) at the crash, 90° (the bottom) when it lets it out. */
const wheelAngle = (ms: number): number => 150 + (SPIN * (CRASH - ms)) / 1_000;
/** The five ball bombs: when each is thrown and how. The second is the one it catches. */
const BALL_AT = [900, 990, 1_080, 1_170, 1_260] as const;
const BALL_VX = [-130, 0, -86, -170, -54] as const;
const BALL_VY = [-150, 0, -40, -240, -210] as const;
const CATCH = 1_640;
const CLICK = 1_950;
const BOOM = 2_020;
const POP = 2_260;
const LAUNCH = 3_400;
const CLASH = 3_700;
const FLY = 3_830;
const OUT = 6_760;
const FWB = { cool: 0, pop: 0, blow: 0, raise: 0, punch: 0, fly: 0, ride: 0, roll: 0, dizzy: 0, end: 0 };
const BALL = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const TOSS = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

function wheelBeats(ms: number): typeof FWB {
  FWB.cool = bell(ms, 200, 500, POP - 40, POP);
  FWB.pop = bell(ms, POP, POP + 20, POP + 300, POP + 450);
  FWB.blow = bell(ms, 2_600, 2_700, 3_000, 3_150);
  FWB.raise = bell(ms, 3_050, 3_250, CLASH, CLASH + 100);
  FWB.punch = bell(ms, CLASH - 60, CLASH, FLY, FLY + 100);
  FWB.fly = bell(ms, FLY, FLY + 40, CRASH, CRASH + 60);
  FWB.ride = bell(ms, CRASH, CRASH + 30, OUT, OUT + 30);
  FWB.roll = bell(ms, OUT, OUT + 30, 7_700, 7_900);
  FWB.dizzy = bell(ms, 7_500, 7_750, 8_200, 8_450);
  FWB.end = 1 - smoothstep(8_050, 8_450, ms);
  return FWB;
}

/** The camera: wide on the park and the boom, in on its fist, back for the rocket, panning with the flight onto the wheel, a slow push in on the gondola, out with the tumble home, in for the dizzy end. */
function wheelView(ms: number): typeof VIEW {
  if (ms < 2_080) {
    VIEW.zoom = 0.55;
    VIEW.x = 72;
  } else if (ms < 2_980) {
    VIEW.zoom = 0.95;
    VIEW.x = 18;
  } else if (ms < FLY) {
    VIEW.zoom = 0.66;
    VIEW.x = 50;
  } else if (ms < 5_050) {
    // Out a little and along with the flight, so the blast, the flight and the crash each sit mid-frame.
    const k = smoothstep(FLY, CRASH, ms);
    VIEW.zoom = lerp(0.66, 0.5, k);
    VIEW.x = lerp(50, 150, k);
  } else if (ms < OUT) {
    // A slow push in on the gondola as it rides down, rocking (in log zoom, so it reads even).
    const k = smoothstep(5_050, 5_700, ms);
    VIEW.zoom = 0.5 * Math.pow(0.88 / 0.5, k);
    VIEW.x = lerp(150, windowAt(ms).x, k);
  } else if (ms < 7_650) {
    // Out again and along with the tumble home.
    VIEW.zoom = 0.52;
    VIEW.x = lerp(170, 70, smoothstep(OUT, 7_400, ms));
  } else {
    VIEW.zoom = 0.8;
    VIEW.x = 10;
  }
  return VIEW;
}

/** Where the crash gondola's window is (world) at `ms`, and how far the gondola is swinging. */
const WIN = { x: 0, y: 0, pivotX: 0, pivotY: 0, swing: 0 };
function windowAt(ms: number): typeof WIN {
  const a = (wheelAngle(ms) * Math.PI) / 180;
  WIN.pivotX = HUB.x + RIM * Math.cos(a);
  WIN.pivotY = HUB.y + RIM * Math.sin(a);
  WIN.swing = ms > CRASH ? 26 * springAt((ms - CRASH) / 1_000, 1.1, 1.3) : 2 * Math.sin(ms / 400);
  const s = (WIN.swing * Math.PI) / 180;
  WIN.x = WIN.pivotX - Math.sin(s) * 28.5 * CAB_S;
  WIN.y = WIN.pivotY + Math.cos(s) * 28.5 * CAB_S;
  return WIN;
}

/** Where it is as a body (pose units): blown up into the gondola, riding it down, thrown out and bouncing home. */
const RIDE = { x: 0, y: 0, rot: 0, grow: 1 };
function rideAt(ms: number): typeof RIDE {
  RIDE.x = 0;
  RIDE.y = 0;
  RIDE.rot = 0;
  RIDE.grow = 1;
  if (ms < FLY) return RIDE;
  if (ms < CRASH) {
    const w = windowAt(CRASH);
    const k = (ms - FLY) / (CRASH - FLY);
    arcAt(k, 0, 0, w.x - 3, w.y, 90, POINT);
    RIDE.x = POINT.x;
    RIDE.y = POINT.y;
    RIDE.rot = -720 * k;
    RIDE.grow = lerp(1, 0.52, smoothstep(0.4, 1, k));
    return RIDE;
  }
  if (ms < OUT) {
    const w = windowAt(ms);
    RIDE.x = w.x - 3;
    RIDE.y = Math.min(0, w.y);
    RIDE.rot = -0.6 * w.swing;
    RIDE.grow = 0.52;
    return RIDE;
  }
  const w = windowAt(OUT);
  tossAt((ms - OUT) / 1_000, { x: w.x - 3, y: Math.min(0, w.y), vx: -210, vy: -170, gravity: 760, floor: 0, bounce: 0.5, grip: 0.72, spin: -620 }, TOSS);
  const home = smoothstep(7_350, 7_800, ms);
  RIDE.x = lerp(TOSS.x, 0, home);
  RIDE.y = lerp(TOSS.y, 0, home);
  RIDE.rot = TOSS.rot * (1 - home);
  RIDE.grow = lerp(0.52, 1, smoothstep(OUT, OUT + 350, ms));
  return RIDE;
}

/**
 * The fun-park brawl. Night, and a big wheel turning beyond, ringed with
 * lights. A big bearded bomber across the ground tosses a handful of red ball
 * bombs; they bounce all round it, ricocheting, lamps blinking, while it
 * barely moves, glasses glaring. It plucks one out of the air. Click: the
 * rest go off round it. The one in its fist goes off too, a muffled pop and
 * smoke between its fingers; it opens its hand, unharmed, and blows on it.
 * The bomber raises an armoured gauntlet; its rocket roars and the fist comes
 * flying. It meets it with its own punch. The blast throws them both high
 * across the park, and they crash together into a gondola of the turning
 * wheel. The gondola rocks and rides on down; at the bottom the door bursts
 * and it tumbles out, bouncing all the way home, and sits there with its
 * glasses askew and its head spinning.
 */
const ferrisWheelCrash: SuperpowerDef = {
  title: 'Ferris Wheel Crash',
  // A fun-park day out.
  costume: { body: 'hawaiianShirt' },
  ms: FW_MS,
  pose(p, { q, e, k }) {
    const ms = q * FW_MS;
    const b = wheelBeats(ms);
    const ride = rideAt(ms);
    // Cool under fire: a small sway this way and that as the balls go by, eyes following them.
    blend(p, halfLid, 0.6 * b.cool * k);
    p.x += 5 * Math.sin(e / 110) * bell(ms, 950, 1_150, 1_550, 1_700) * k;
    p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 160), b.cool * k);
    // The pop in its fist: a blink and a jolt.
    blend(p, squeeze, b.pop * k);
    p.y += 3 * b.pop * k;
    // Blowing on its hand.
    p.gazeX = lerp(p.gazeX, 0.8, b.blow * k);
    p.gazeY = lerp(p.gazeY, 0.2, b.blow * k);
    // Squaring up to the rocket fist, punching through it.
    blend(p, fierce, Math.max(b.raise, b.punch) * k);
    p.gazeX = lerp(p.gazeX, 0.9, b.raise * k);
    p.x += 8 * b.punch * k;
    p.rot += 10 * b.punch * k;
    // Blown across the park, riding the wheel, bouncing home.
    const away = Math.max(b.fly, b.ride, b.roll);
    blend(p, wide, b.fly * k);
    blend(p, squeeze, (b.ride * (1 - smoothstep(CRASH, CRASH + 500, ms)) + b.roll * 0.6) * k);
    p.x += ride.x * away * k;
    p.y += ride.y * away * k;
    p.rot += ride.rot * away * k;
    // Home, head spinning.
    blend(p, round, b.dizzy * k);
    p.rot += 6 * Math.sin(e / 140) * b.dizzy * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * FW_MS;
    const b = wheelBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = wheelView(ms);
    kit.camera(view.zoom, view.x);
    const end = b.end;

    // Night over the fun-park, and the big wheel turning, lights chasing round.
    kit.back('p37Night', 150 - bx, -60 - by, 0, 1.2, 0.9 * end);
    kit.back('p37WheelStand', HUB.x - bx, HUB.y - by, 0, 1.17, end);
    kit.back('p37Wheel', HUB.x - bx, HUB.y - by, (-SPIN * ms) / 1_000 + 0.6 * Math.sin(e / 60) * bell(ms, CRASH, CRASH + 30, CRASH + 300, CRASH + 600), 1, end);
    const crashAngle = wheelAngle(ms);
    for (let i = 1; i < 6; i++) {
      const a = ((crashAngle + 60 * i) * Math.PI) / 180;
      kit.back(i % 3 === 0 ? 'p37CabGold' : i % 2 === 0 ? 'p37CabBlue' : 'p37CabRed', HUB.x + RIM * Math.cos(a) - bx, HUB.y + RIM * Math.sin(a) - by, 3 * Math.sin(e / 500 + i), CAB_S, end);
    }
    // (The ride is worked out first: it moves the shared window to where it lets go.)
    const grow = rideAt(ms).grow;
    const win = windowAt(ms);
    kit.back('p37CabBack', win.pivotX - bx, win.pivotY - by, win.swing, CAB_S, end);
    kit.grow(grow);

    // Its glasses: glaring, then askew after the ride.
    const at = eyesMid(kit);
    const askew = b.dizzy > 0.1 || b.roll > 0.1;
    kit.front(askew ? 'roundSpecs' : 'roundSpecsGlare', at.x, at.y + (askew ? 2 : 0), kit.body.rot + (askew ? 14 : 0), grow, 1);

    // The bomber: standing, throwing, raising the gauntlet; then blown into the wheel with it.
    const bomberIn = ms > CRASH;
    if (ms < FLY) {
      const toss = bell(ms, 860, 900, 1_300, 1_400);
      kit.front('p37Bomber', BX - bx, GROUND - by, -3 * toss, 1, end);
      // The gauntlet on his arm, raised and roaring, until it flies.
      if (ms < LAUNCH) {
        const up = smoothstep(3_000, 3_300, ms);
        const gx = lerp(BX - 24, BX - 32, up);
        const gy = lerp(6, -40, up);
        kit.front('p37Gauntlet', gx - bx, gy - by, lerp(0, -10, up), 1.25, 1);
        if (up > 0.2) {
          const flip = Math.floor(e / 60) % 2 === 0;
          kit.front(flip ? 'p37JetA' : 'p37JetB', gx + 22 - bx, gy - 4 - by, -10, 0.5 + 0.5 * up, up);
          kit.shake(0.8 * up);
        }
      } else {
        // The fist in flight: an arc onto it, a jet of flame and a smoke trail behind.
        const k = clamp((ms - LAUNCH) / (CLASH - LAUNCH), 0, 1);
        arcAt(k, BX - 32, -40, 40, -8, 22, POINT);
        const ahead = Math.min(1, k + 0.05);
        const nx = BX - 32 + (40 - BX + 32) * ahead;
        const ny = -40 + (-8 + 40) * ahead - 4 * 22 * ahead * (1 - ahead);
        const ang = (Math.atan2(ny - POINT.y, nx - POINT.x) * 180) / Math.PI + 180;
        const flip = Math.floor(e / 50) % 2 === 0;
        kit.front(flip ? 'p37JetA' : 'p37JetB', POINT.x + 18 * Math.cos((ang * Math.PI) / 180) - bx, POINT.y + 18 * Math.sin((ang * Math.PI) / 180) - by, ang, 1.2, 1);
        kit.front('p37Gauntlet', POINT.x - bx, POINT.y - by, ang, 1.35, 1);
        if (kit.every(50, 'trail')) kit.spawn({ kind: 'smokePuff', life: 700, x: POINT.x - bx, y: POINT.y - by, vy: -10, scale0: 0.8, scale1: 1.8 });
      }
    } else if (!bomberIn) {
      // Blown up and across, tumbling.
      const k = (ms - FLY) / (CRASH - FLY);
      arcAt(k, BX, -34, win.x + 8, win.y, 70, POINT);
      kit.front('p37BomberMad', POINT.x - bx, POINT.y - by, 540 * k, lerp(1, 0.42, k), 1);
    }
    if (kit.once('rocket', fw(3_150))) kit.shout('ゴォォ', BX + 10 - bx, -76, 8, 'fxOrange', 1.3, 900);
    if (kit.once('launch', fw(LAUNCH))) {
      kit.jolt(2);
      kit.spawn({ kind: 'p37Blast', life: 300, x: BX - 14 - bx, y: -44 - by, scale0: 0.5, scale1: 1.2 });
    }

    // The ball bombs: thrown, bouncing and ricocheting, lamps blinking; one is caught.
    if (ms < BOOM) {
      const blink = ms > 1_700 && Math.floor(e / 80) % 2 === 0;
      for (let i = 0; i < BALL_AT.length; i++) {
        const t0 = BALL_AT[i] ?? 0;
        if (ms < t0) continue;
        if (i === 1) {
          if (ms > CATCH) continue;
          arcAt((ms - t0) / (CATCH - t0), HAND.x, HAND.y, 26 + bx, -8, 50, POINT);
          kit.front(blink ? 'p37BallLit' : 'p37Ball', POINT.x - bx, POINT.y - by, (ms - t0) * 0.8, 1.3, 1);
          continue;
        }
        tossAt((ms - t0) / 1_000, { x: HAND.x, y: HAND.y, vx: BALL_VX[i] ?? 0, vy: BALL_VY[i] ?? 0, gravity: 620, floor: GROUND - 6, bounce: 0.82, grip: 0.86, spin: -500 }, BALL);
        kit.front(blink ? 'p37BallLit' : 'p37Ball', BALL.x - bx, BALL.y - by, BALL.rot, 1.3, 1);
      }
    }
    if (kit.once('boing', fw(1_250))) kit.shout('ボヨン', -50, -40, -8, 'fxRed', 1.1, 700);
    if (kit.once('catch', fw(CATCH))) kit.shout('パシッ', 40, -36, 8, 'paper', 1, 600);
    if (kit.once('click', fw(CLICK))) kit.shout('カチッ', BX - 30 - bx, -80, 8, 'paper', 1.1, 600);
    // Click: the loose ones all go off where they are.
    if (kit.once('boom', fw(BOOM))) {
      kit.jolt(6);
      for (let i = 0; i < BALL_AT.length; i++) {
        if (i === 1) continue;
        tossAt((BOOM - (BALL_AT[i] ?? 0)) / 1_000, { x: HAND.x, y: HAND.y, vx: BALL_VX[i] ?? 0, vy: BALL_VY[i] ?? 0, gravity: 620, floor: GROUND - 6, bounce: 0.82, grip: 0.86 }, BALL);
        kit.spawn({ kind: 'p37Blast', life: 520, x: BALL.x - bx, y: BALL.y - by, scale0: 0.8, scale1: 2.6 });
        kit.spawn({ kind: 'smokePuff', life: 800, x: BALL.x - bx, y: BALL.y - 6 - by, vy: -18, scale0: 1.2, scale1: 2.2 });
        for (let j = 0; j < 2; j++) {
          kit.spawn({ kind: 'pebble', life: 2_200, x: BALL.x - bx, y: BALL.y - by, vx: -90 + 180 * kit.random(), vy: -120 - 100 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, scale0: 1.1, scale1: 1, spin: 300 });
        }
      }
      kit.shout('ドドドンッ', -40, -66, -8, 'fxOrange', 1.6, 900);
    }

    // Its hands: loose, then one closes on the ball; the pop; open, blown on; then the punch.
    if (ms < FLY) {
      const reach = bell(ms, CATCH - 200, CATCH - 40, 2_500, 2_650);
      const open = ms > 2_550;
      const hx = lerp(26, 30, reach);
      const hy = lerp(14, -8, reach);
      const fistOut = smoothstep(CLASH - 70, CLASH, ms);
      if (ms > 3_200) {
        kit.front('p37BossFist', lerp(-24, 34, fistOut), lerp(4, -8, fistOut), 0, 0.62, 1);
        kit.front('hand', 24, 14, 0, 1, 1);
        if (fistOut > 0.05 && fistOut < 0.95) kit.front('p37Smear', lerp(-24, 34, fistOut), -8, 0, 0.5, 0.8, 1.4);
      } else if (ms > CATCH - 40 && !open) {
        kit.front('p37Ball', hx - 2, hy - 2, 0, 1.3, ms < POP ? 1 : 0);
        kit.front('p37BossFist', hx, hy, -90, 0.62, 1);
        kit.front('hand', -24, 14, 0, 1, 1);
      } else {
        kit.front('hand', open ? 28 : hx, open ? -2 : hy, 0, 1, 1);
        kit.front('hand', -24, 14, 0, 1, 1);
      }
    }
    if (kit.once('pop', fw(POP))) {
      kit.jolt(2);
      kit.shout('ボンッ', 50, -34, 10, 'fxOrange', 1.2, 700);
      kit.spawn({ kind: 'p37Blast', life: 240, x: 30, y: -10, scale0: 0.4, scale1: 0.9 });
      // A wisp of smoke between its fingers, drifting off to the side, clear of its face.
      for (let j = 0; j < 3; j++) {
        kit.spawn({ kind: 'smokePuff', life: 650, x: 34 + 6 * kit.random(), y: -8, vx: 30 + 20 * kit.random(), vy: -18, scale0: 0.5, scale1: 1.1 });
      }
    }
    if (kit.once('blow', fw(2_700))) {
      kit.shout('フッ', 44, -26, 8, 'paper', 0.9, 600);
      kit.spawn({ kind: 'steamPuff', life: 700, x: 30, y: -8, vx: 30, vy: -10, scale0: 0.6, scale1: 1.4 });
    }

    // The clash: a white frame, a held instant, a huge blast, everything thrown.
    kit.flash(bell(ms, CLASH, CLASH + 10, CLASH + 45, CLASH + 75));
    if (ms > CLASH && ms < CLASH + 50) kit.front('veilWhite', 36, -8, 0, 0.5, 0.8);
    if (kit.once('clash', fw(CLASH + 80))) {
      kit.jolt(10);
      kit.spawn({ kind: 'p37Blast', life: 420, x: 36, y: -8, scale0: 1.4, scale1: 3.6 });
      kit.spawn({ kind: 'shockRing', life: 600, x: 36, y: -8, scale0: 0.6, scale1: 3.6 });
      kit.shout('ドガァァン', -30, -80, -10, 'fxOrange', 2.2, 1_100);
      for (let j = 0; j < 8; j++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: 36, y: 10, vx: -160 + 320 * kit.random(), vy: -160 - 160 * kit.random(), gravity: 520, floor: GROUND, bounce: 0.42, scale0: 1.2 + kit.random(), scale1: 1, spin: 400 });
      }
    }
    if (b.fly > 0.3 && kit.every(70, 'flyTrail')) kit.spawn({ kind: 'smokePuff', life: 500, x: 0, y: 0, scale0: 0.6, scale1: 1.2 });

    // The crash: glass everywhere, the gondola rocking, the wheel shuddering on.
    if (kit.once('crash', fw(CRASH))) {
      kit.jolt(8);
      kit.shout('ガシャーン', win.x - 70 - bx, win.y - 50 - by, -10, 'paper', 1.8, 1_100);
      for (let j = 0; j < 8; j++) {
        kit.spawn({ kind: 'p37Shard', life: 1_800, x: win.x - bx, y: win.y - by, vx: -140 + 200 * kit.random(), vy: -160 * kit.random(), gravity: 500, floor: GROUND - by, bounce: 0.3, scale0: 1.6, scale1: 1.4, spin: 600 });
      }
      // A puff of dust out of the far side, clear of the window it is sitting in.
      kit.spawn({ kind: 'smokePuff', life: 520, x: win.x - 26 - bx, y: win.y - 14 - by, vx: -40, vy: -20, scale0: 1, scale1: 2 });
    }
    if (bomberIn && ms < 8_300) {
      // The bomber squashed in beside it, shaking his fist.
      kit.front('p37BomberMad', win.x + 10 - bx, win.y + 1 - by, win.swing + 4 * Math.sin(e / 70), 0.4, end);
    }
    kit.front(ms > CRASH ? 'p37CabFrontBent' : 'p37CabFront', win.pivotX - bx, win.pivotY - by, win.swing, CAB_S, end);
    if (b.ride > 0.3 && kit.every(300, 'swirl')) {
      kit.spawn({ kind: 'p37Swirl', life: 600, x: win.x - 6 - bx, y: win.y - 20 - by, vy: -10, scale0: 0.6, scale1: 1, spin: 300 });
    }
    if (kit.once('round', fw(5_400))) kit.shout('ぐるぐる', win.x - 40 - bx, win.y - 50 - by, -6, 'paper', 1.2, 1_000);

    // Out at the bottom: the door bursts, out it tumbles and bounces home.
    if (kit.once('out', fw(OUT))) {
      kit.shout('バンッ', win.x - 30 - bx, win.y - 40 - by, -8, 'paper', 1.3, 600);
      kit.spawn({ kind: 'puff', life: 500, x: 0, y: 0, scale0: 1.6, scale1: 3 });
    }
    if (b.roll > 0.3 && kit.every(150, 'rollDust')) kit.spawn({ kind: 'dust', life: 700, x: 0, y: GROUND - 2 - by, vy: -12, scale0: 1.2, scale1: 2.4 });
    if (b.dizzy > 0.3 && kit.every(220, 'stars')) kit.spawn({ kind: 'dizzyStar', life: 700, x: 14 * Math.sin(e / 120), y: -34, vy: -8, scale0: 0.8, scale1: 0.5, spin: 200 });
    if (kit.once('phew', fw(7_850))) kit.shout('ふぅ…', 30, -40, 8, 'paper', 0.9, 700);

    const mouth: [number, number] | null =
      b.blow > 0.3 ? [0.3, 0] : b.punch > 0.3 ? [0.6, 0] : b.fly > 0.3 ? [0.7, 0] : b.dizzy > 0.3 ? [0.2, 0.1] : b.cool > 0.5 ? [0.03, 0] : null;
    return { mouth, head: null };
  },
};


// ─────────────────────────────────────────────────────────────────────────────
// The tipsy swaying fighter in the haunted house.
// ─────────────────────────────────────────────────────────────────────────────

const TF_MS = 8_000;
const tf = (ms: number): number => ms / TF_MS;
/** The ghost floats here, to its right, at head height. */
const GX = 64;
const GY = -6;
const BOO = 650;
const SIP = 1_500;
const HIC = 2_350;
/** The ghost's three swipes, and the light taps it lands between them. */
const SWIPES = [2_950, 3_800, 4_650] as const;
const SWIPE_NAMES = ['swipe0', 'swipe1', 'swipe2'] as const;
const TAPS = [3_350, 4_200] as const;
const TAP_NAMES = ['tap0', 'tap1'] as const;
const PUSH = 5_250;
const DOZE = 6_500;
const TFB = { scared: 0, jump: 0, gulp: 0, drunk: 0, lean: 0, low: 0, under: 0, push: 0, giggle: 0, doze: 0, end: 0 };
const GHOST_FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

function tipsyBeats(ms: number): typeof TFB {
  const [s0, s1, s2] = SWIPES;
  TFB.scared = bell(ms, 0, 200, 1_250, 1_400);
  TFB.jump = bell(ms, BOO, BOO + 60, BOO + 260, BOO + 520);
  TFB.gulp = bell(ms, 1_300, 1_450, 2_150, 2_300);
  TFB.drunk = smoothstep(2_150, 2_450, ms) * (1 - smoothstep(7_550, 7_950, ms));
  TFB.lean = bell(ms, s0 - 240, s0 - 120, s0 + 200, s0 + 450);
  TFB.low = bell(ms, s1 - 240, s1 - 120, s1 + 200, s1 + 450);
  TFB.under = bell(ms, s2 - 240, s2 - 120, s2 + 200, s2 + 450);
  TFB.push = bell(ms, PUSH - 220, PUSH - 20, PUSH + 300, PUSH + 600);
  TFB.giggle = bell(ms, 5_700, 5_900, DOZE, DOZE + 200);
  TFB.doze = bell(ms, DOZE, DOZE + 300, 7_800, 8_000);
  TFB.end = 1 - smoothstep(7_550, 7_950, ms);
  return TFB;
}

/** The camera: dim and close-ish, in on the gulp, back for the swaying, wide for the throw, in on the doze. */
function tipsyView(ms: number): typeof VIEW {
  if (ms < 1_300) {
    VIEW.zoom = 0.95;
    VIEW.x = 24;
  } else if (ms < 2_450) {
    VIEW.zoom = 1.35;
    VIEW.x = 2;
  } else if (ms < PUSH + 100) {
    VIEW.zoom = 0.8;
    VIEW.x = 30;
  } else if (ms < DOZE) {
    VIEW.zoom = 0.7;
    VIEW.x = 46;
  } else {
    // A two-shot to the end: it asleep on its feet, the ghost seeing stars across the floor.
    VIEW.zoom = 0.72;
    VIEW.x = 46;
  }
  return VIEW;
}

/** Where the ghost is (world), and which drawing. */
const GHOST_AT = { x: 0, y: 0, rot: 0, scale: 1, kind: 'p37Ghost' as 'p37Ghost' | 'p37GhostBoo' | 'p37GhostDizzy' };
function ghostAt(ms: number, e: number): typeof GHOST_AT {
  GHOST_AT.kind = 'p37Ghost';
  GHOST_AT.rot = 0;
  // The jump scare: it shoots up out of the dark, arms high.
  const rise = smoothstep(BOO - 120, BOO, ms);
  GHOST_AT.scale = lerp(0.4, 1.1, rise) + 0.12 * springAt((ms - BOO) / 1_000, 3, 5) * (ms > BOO ? 1 : 0);
  GHOST_AT.x = GX;
  GHOST_AT.y = lerp(18, GY, rise) + 2.5 * Math.sin(e / 260);
  if (ms > BOO - 120 && ms < 1_350) GHOST_AT.kind = 'p37GhostBoo';
  // Each swipe: a lunge in, a sweep, back out.
  for (let i = 0; i < SWIPES.length; i++) {
    const s = SWIPES[i] ?? 0;
    const lunge = bell(ms, s - 160, s, s + 120, s + 420);
    GHOST_AT.x -= 30 * lunge;
    GHOST_AT.rot -= 22 * lunge * (i === 1 ? -1 : 1);
    GHOST_AT.y -= (i === 2 ? 12 : 0) * lunge;
    if (lunge > 0.3) GHOST_AT.kind = 'p37GhostBoo';
  }
  // A light tap knocks it back a touch.
  for (let i = 0; i < TAPS.length; i++) {
    const t = TAPS[i] ?? 0;
    if (ms > t) GHOST_AT.x += 5 * Math.max(0, springAt((ms - t) / 1_000, 3, 6));
  }
  // The double palm: it is thrown far across the floor, tumbling, and lies there seeing stars.
  if (ms > PUSH) {
    tossAt((ms - PUSH) / 1_000, { x: GX - 10, y: GY, vx: 50, vy: -300, gravity: 640, floor: GROUND - 16, bounce: 0.35, grip: 0.45, spin: 620 }, GHOST_FLIGHT);
    GHOST_AT.x = GHOST_FLIGHT.x;
    GHOST_AT.y = GHOST_FLIGHT.y;
    GHOST_AT.rot = GHOST_FLIGHT.resting ? 90 : GHOST_FLIGHT.rot;
    GHOST_AT.kind = 'p37GhostDizzy';
  }
  return GHOST_AT;
}

/**
 * The tipsy fighter. A haunted house: dark, purple mist on the floor, cold
 * blue wisps drifting. It creeps along, trembling, red braid hanging behind.
 * A ghost shoots up in its face and it leaps a foot in the air. Shaking, it
 * pulls out a little brown bottle of "medicine for the nerves" and downs it.
 * Hic. Its cheeks go pink, its eyes go soft, and it begins to sway like a reed.
 * The ghost swipes at it three times and three times it is not there: it
 * lolls impossibly far back, wobbles down low, staggers right under the arm,
 * its braid whipping round after it; and in between it pats the ghost lightly,
 * pat, pat, giggling. Then both palms, softly, and the ghost is hurled across
 * the room, tumbling, and lies there seeing stars. It giggles, hiccups, and
 * nods off on its feet, a bubble at its nose.
 */
const tipsySwayingFist: SuperpowerDef = {
  title: 'Tipsy Swaying Fist',
  // A drunken fighter's training suit.
  costume: { body: 'martialGi' },
  ms: TF_MS,
  pose(p, { q, e, k }) {
    const ms = q * TF_MS;
    const b = tipsyBeats(ms);
    // Creeping along, scared stiff, eyes darting.
    blend(p, round, b.scared * (1 - b.jump) * k);
    p.x += 0.6 * Math.sin(e / 30) * b.scared * k;
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 300), b.scared * k);
    // The jump scare: straight up, eyes wide.
    blend(p, wide, b.jump * k);
    p.y -= 26 * b.jump * k;
    p.stretch += 0.12 * b.jump * k;
    // The gulp: head back, eyes shut.
    blend(p, squeeze, 0.8 * b.gulp * k);
    p.rot -= 14 * b.gulp * k;
    // Tipsy: soft, sleepy eyes, a slow sway like a reed, cheeks burning.
    blend(p, halfLid, 0.8 * b.drunk * (1 - b.doze) * k);
    p.slant = lerp(p.slant, 8, b.drunk * k);
    p.asym = lerp(p.asym, 0.25 * Math.sin(e / 400), b.drunk * k);
    p.gazeX = lerp(p.gazeX, 0.4 * Math.sin(e / 520), b.drunk * k);
    p.gazeY = lerp(p.gazeY, 0.2 + 0.2 * Math.sin(e / 370), b.drunk * k);
    const reed = b.drunk * (1 - b.doze);
    p.x += 6 * Math.sin(e / 300) * reed * k;
    p.rot += 10 * Math.sin(e / 260 + 1) * reed * k;
    p.blush = Math.max(p.blush, b.drunk * k);
    // The three dodges: lolling far back, wobbling down low, staggering under.
    p.x -= 14 * b.lean * k;
    p.rot -= 32 * b.lean * k;
    p.y += 4 * b.lean * k;
    p.y += 16 * b.low * k;
    p.x -= 6 * b.low * k;
    p.rot += 20 * b.low * k;
    p.x += 6 * b.under * k;
    p.y += 10 * b.under * k;
    p.rot += 30 * b.under * k;
    // The double palm: a lean into it.
    p.x += 8 * b.push * k;
    p.rot += 8 * b.push * k;
    // Giggling, then asleep on its feet.
    blend(p, happy, b.giggle * k);
    p.y -= 2 * Math.abs(Math.sin(e / 90)) * b.giggle * k;
    blend(p, asleep, b.doze * k);
    p.rot += 12 * b.doze * k;
    p.y += 3 * b.doze * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * TF_MS;
    const b = tipsyBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = tipsyView(ms);
    kit.camera(view.zoom, view.x);
    const end = b.end;

    // The haunted house: dark, mist on the floor, a cobweb, cold wisps drifting.
    kit.back('veilDark', 30 - bx, -20 - by, 0, 1.5, 0.45 * end);
    kit.back('p37Fog', 40 - bx, GROUND - by, 0, 1.2, end);
    kit.back('p37Web', -130 - bx, -120 - by, 0, 1.6, end);
    kit.back('p37Wisp', -84 - bx + 6 * Math.sin(e / 700), -56 - by + 5 * Math.sin(e / 430), 0, 1.1, 0.9 * end);
    kit.back('p37Wisp', 140 - bx + 6 * Math.sin(e / 610 + 2), -70 - by + 5 * Math.sin(e / 390 + 1), 0, 0.9, 0.9 * end);

    // The braid, hanging from behind its head: it swings with every lurch.
    const lurch = clamp(-kit.body.vx * 0.35, -60, 60);
    const braid = -38 + 22 * Math.sin(e / 300 - 0.7) * b.drunk + lurch - 60 * b.jump + kit.body.rot * 0.6;
    kit.back('p37Braid', 17, -16, braid, 1.2, 1);

    // The ghost.
    const g = ghostAt(ms, e);
    if (ms > BOO - 120) kit.front(g.kind, g.x - bx, g.y - by, g.rot, g.scale, end);
    if (kit.once('boo', tf(BOO))) {
      kit.jolt(4);
      kit.shout('バァ!!', GX + 6 - bx, -60, 8, 'fxPurple', 1.6, 800);
      kit.shout('ひぃっ', -40, -50, -10, 'paper', 1.1, 700);
      kit.tear();
    }
    for (let i = 0; i < SWIPES.length; i++) {
      const s = SWIPES[i] ?? 0;
      const sweep = bell(ms, s - 60, s - 20, s + 60, s + 160);
      if (sweep > 0.01) kit.front('p37Smear', 4, (i === 1 ? 6 : -12), i === 1 ? 170 : 190, 0.9, 0.8 * sweep, 1.4);
      if (kit.once(SWIPE_NAMES[i] ?? 'swipe', tf(s))) kit.shout(i === 1 ? 'ブンッ' : 'ヒュン', -36, -44 - 6 * i, -10, 'paper', 1, 500);
    }

    // Its hands: up by its face, trembling; the bottle; loose and drifting; the taps; both palms.
    const sway = Math.sin(e / 300);
    if (ms < 1_300) {
      const t = 0.8 * Math.sin(e / 28);
      kit.front('hand', -12 + t, 6 - 10 * b.jump, 0, 1, 1);
      kit.front('hand', 12 + t, 6 - 10 * b.jump, 0, 1, 1);
    } else if (ms < 2_300) {
      // Bottle up to its mouth and tipped right back.
      const up = smoothstep(1_300, 1_450, ms);
      const tip = smoothstep(1_420, 1_560, ms) * (1 - smoothstep(2_050, 2_250, ms));
      const hx = lerp(16, 6, up);
      const hy = lerp(14, 4, up) - 6 * tip;
      kit.put('p37Bottle', hx + 2, hy - 6, -130 * tip, 1.1);
      kit.front('hand', hx, hy, 0, 1, 1);
      kit.front('hand', -20, 12, 0, 1, 1);
    } else {
      // Loose, like a dancer's: one forward, one trailing, drifting with the sway.
      let fx = 24 + 4 * sway;
      let fy = -2 + 4 * Math.sin(e / 230);
      let rx = -24 + 3 * sway;
      let ry = 10 + 3 * Math.cos(e / 250);
      for (let i = 0; i < TAPS.length; i++) {
        const t = TAPS[i] ?? 0;
        const reach = bell(ms, t - 90, t, t + 40, t + 180);
        fx = lerp(fx, GX - 18 - bx, reach);
        fy = lerp(fy, GY - by, reach);
      }
      const palms = bell(ms, PUSH - 120, PUSH - 10, PUSH + 250, PUSH + 600);
      fx = lerp(fx, 34, palms);
      fy = lerp(fy, -12, palms);
      rx = lerp(rx, 34, palms);
      ry = lerp(ry, 6, palms);
      const down = b.doze;
      kit.front('hand', lerp(fx, 20, down), lerp(fy, 14, down), 0, 1, 1);
      kit.front('hand', lerp(rx, -20, down), lerp(ry, 14, down), 0, 1, 1);
    }
    if (kit.once('gulp', tf(SIP))) kit.shout('ゴクゴク', 30, -40, 8, 'paper', 1.1, 800);
    if (kit.once('aah', tf(2_200))) kit.shout('ぷはぁ', 30, -42, 8, 'fxPink', 1.1, 700);
    for (let i = 0; i < TAPS.length; i++) {
      if (kit.once(TAP_NAMES[i] ?? 'tap', tf(TAPS[i] ?? 0))) {
        kit.shout('ペタ', GX - bx - 10, -40, 8, 'fxPink', 0.9, 500);
        kit.spawn({ kind: 'glint', life: 300, x: GX - 18 - bx, y: GY - by, scale0: 0.4, scale1: 1, spin: 200 });
      }
    }
    // Cheeks burning, hiccups bubbling up.
    if (b.drunk > 0.3) {
      kit.tint('fxPink', 0.1 * b.drunk);
      if (kit.every(900, 'hic') && b.doze < 0.3) {
        // A hiccup bubble pops out above its head and floats up.
        kit.spawn({ kind: 'p37Hic', life: 1_100, x: 10, y: -34, vx: 14, vy: -22, wobble: 4, wobbleRate: 5, scale0: 0.8, scale1: 1.4 });
      }
    }
    if (kit.once('hic', tf(HIC))) kit.shout('ヒック', -34, -40, -10, 'fxPink', 1.1, 700);
    if (kit.once('hic2', tf(4_000))) kit.shout('ヒック', -36, -46, -10, 'fxPink', 0.9, 600);

    // The double palm: a soft shove of air, and the ghost goes flying.
    const shove = bell(ms, PUSH - 10, PUSH, PUSH + 120, PUSH + 300);
    if (shove > 0.01) kit.front('p37Push', 44, -4, 0, 0.8 + 0.6 * shove, shove);
    if (kit.once('push', tf(PUSH))) {
      kit.jolt(5);
      kit.shout('ドンッ', 40, -50, 8, 'fxPink', 1.6, 800);
      kit.spawn({ kind: 'shockRing', life: 400, x: 44, y: -4, scale0: 0.3, scale1: 1.4 });
    }
    if (kit.once('land', tf(PUSH + 900))) {
      kit.jolt(3);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'dust', life: 900, x: g.x - bx - 20 + 10 * i, y: GROUND - 4 - by, vx: -20 + 40 * kit.random(), vy: -18, scale0: 1.2, scale1: 2.4 });
      }
    }
    if (ms > PUSH + 1_000 && ms < 7_600 && kit.every(260, 'stars')) {
      kit.spawn({ kind: 'dizzyStar', life: 700, x: g.x - bx + 6 * Math.sin(e / 130), y: g.y - 22 - by, vy: -8, scale0: 0.8, scale1: 0.5, spin: 200 });
    }

    // Giggles; then asleep on its feet, a bubble swelling at its nose.
    if (kit.once('giggle', tf(5_850))) kit.shout('えへへ', 30, -42, 8, 'fxPink', 1.1, 900);
    if (b.doze > 0.05) {
      // The nose bubble: hung off the middle of its face, below the eyes, growing down and forward as it breathes.
      const swell = 1 + 0.7 * (0.5 + 0.5 * Math.sin(e / 330));
      kit.front('p37Hic', 4 + 3.4 * swell, 9 + 3 * swell, 0, swell, Math.min(1, b.doze * 1.5));
    }
    if (kit.once('zzz', tf(DOZE + 300))) kit.shout('zzZ', 26, -40, 8, 'paper', 1, 1_200);

    const mouth: [number, number] | [number, number, number] | null =
      b.jump > 0.3 ? [0.8, 0] : b.scared > 0.3 ? [0.14, 0] : b.gulp > 0.3 ? [0.3, 0] : b.giggle > 0.3 ? [0.4, 0.9] : b.doze > 0.3 ? [0.12, 0] : b.push > 0.3 ? [0.4, 0] : b.drunk > 0.3 ? [0.12, 0.6, 0.6] : null;
    return { mouth, head: 'p37TipsyWear' };
  },
};


// ─────────────────────────────────────────────────────────────────────────────
// The last school backpack: a father's leap.
// ─────────────────────────────────────────────────────────────────────────────

const LB_MS = 8_000;
const lb = (ms: number): number => ms / LB_MS;
/** The stand with the last backpack on it, across the store to its right. */
const STAND_X = 104;
/** The balcony of the floor above: the right end of its rail. */
const RAIL = { x: -12, y: -132 };
const PERCH = { x: -40, y: RAIL.y - 26 };
const LEAP = 2_250;
const DIVE = 2_950;
const SNATCH = 3_260;
const LAND = 3_460;
const LAND_X = 196;
/** The cut in on its glasses and back out, each behind a white flash of the lenses. */
const GLASSES_IN = 1_100;
const GLASSES_OUT = 2_150;
const GIVE = 5_750;
const OFFER = 6_650;
const KID_X = -60;
const LBB = { scrum: 0, glare: 0, memory: 0, crouch: 0, up: 0, perch: 0, dive: 0, land: 0, proud: 0, walk: 0, melt: 0, seethe: 0, end: 0 };
const LEAP_AT = { x: 0, y: 0 };

function backpackBeats(ms: number): typeof LBB {
  LBB.scrum = bell(ms, 0, 200, 1_100, 1_300);
  LBB.glare = bell(ms, 1_100, 1_200, 1_350, 1_450) + bell(ms, 1_950, 2_000, 2_150, 2_250);
  LBB.memory = bell(ms, 1_350, 1_500, 1_850, 1_980);
  LBB.crouch = bell(ms, 2_100, 2_180, LEAP, LEAP + 60);
  LBB.up = bell(ms, LEAP, LEAP + 40, 2_500, 2_600);
  LBB.perch = bell(ms, 2_550, 2_650, DIVE - 40, DIVE);
  LBB.dive = bell(ms, DIVE, DIVE + 40, LAND - 40, LAND);
  LBB.land = bell(ms, LAND, LAND + 20, LAND + 120, LAND + 380);
  LBB.proud = bell(ms, LAND + 200, LAND + 400, 4_450, 4_600);
  LBB.walk = bell(ms, 4_500, 4_600, 5_350, 5_500);
  LBB.melt = bell(ms, 5_500, 5_700, OFFER + 100, OFFER + 250);
  LBB.seethe = bell(ms, OFFER + 150, OFFER + 300, 7_500, 7_750);
  LBB.end = 1 - smoothstep(7_600, 7_950, ms);
  return LBB;
}

/** Where its body is: home; up onto the balcony; diving onto the stand; landing past it; walking home. */
function leapAt(ms: number): typeof LEAP_AT {
  LEAP_AT.x = 0;
  LEAP_AT.y = 0;
  if (ms < LEAP) return LEAP_AT;
  if (ms < DIVE) {
    const k = smoothstep(LEAP, 2_560, ms);
    arcAt(k, 0, 0, PERCH.x, PERCH.y, 30, POINT);
    LEAP_AT.x = POINT.x;
    LEAP_AT.y = POINT.y;
    return LEAP_AT;
  }
  if (ms < SNATCH) {
    // The dive: off the rail in a long swoop down onto the stand.
    const k = (ms - DIVE) / (SNATCH - DIVE);
    arcAt(k * k, PERCH.x, PERCH.y, STAND_X, -44, -30, POINT);
    LEAP_AT.x = POINT.x;
    LEAP_AT.y = POINT.y;
    return LEAP_AT;
  }
  if (ms < LAND) {
    const k = (ms - SNATCH) / (LAND - SNATCH);
    LEAP_AT.x = lerp(STAND_X, LAND_X, k);
    LEAP_AT.y = lerp(-44, 0, k * k);
    return LEAP_AT;
  }
  // Home again, with a spring in its step.
  const home = smoothstep(4_550, 5_450, ms);
  LEAP_AT.x = lerp(LAND_X, 0, home);
  LEAP_AT.y = -5 * Math.abs(Math.sin(home * Math.PI * 4)) * (home > 0 && home < 1 ? 1 : 0);
  return LEAP_AT;
}

/** The camera: the scrum wide; cut in on its glasses (behind their flash); cut out wide for the leap, panning with the dive onto the landing; on its pose; panning with it home to a two-shot with her. */
function backpackView(ms: number): typeof VIEW {
  if (ms < GLASSES_IN) {
    VIEW.zoom = 0.58;
    VIEW.x = 46;
  } else if (ms < GLASSES_OUT) {
    VIEW.zoom = lerp(1.3, 1.38, smoothstep(GLASSES_IN, GLASSES_OUT, ms));
    VIEW.x = 0;
  } else if (ms < LAND + 120) {
    // Wide on the leap to the balcony, then along with the dive so the landing is mid-frame.
    const k = smoothstep(DIVE, LAND + 120, ms);
    VIEW.zoom = lerp(0.52, 0.66, k);
    VIEW.x = lerp(30, 160, k);
  } else if (ms < 4_550) {
    VIEW.zoom = 0.7;
    VIEW.x = 160;
  } else {
    // Home along with it, on the same curve as its walk, to a two-shot with her.
    const home = smoothstep(4_550, 5_450, ms);
    VIEW.zoom = lerp(0.7, 0.86, home);
    VIEW.x = lerp(160, -28, home);
  }
  return VIEW;
}

/**
 * The last school backpack. A department store: on a stand in a spotlight,
 * the very last of the limited backpacks, and round it a scrum of shoppers,
 * a cloud of dust with arms and handbags flailing out of it. Its glasses
 * flash. For a moment it remembers its daughter's first smile, opening like a
 * flower; then the glasses flash again. A crouch, and it is up on the
 * balcony of the floor above. It dives: a long swoop over the scrum, the
 * backpack plucked off the stand, a thundering landing beyond, the backpack
 * held high while the shoppers stand frozen. Home it trots, and its little
 * daughter runs to meet it; she puts the backpack on and hops for joy, and it
 * melts. Then a small hand reaches in from the side, holding out a flower to
 * her, and the glasses go white and the air goes dark and red.
 */
const lastBackpackLeap: SuperpowerDef = {
  title: 'Last Backpack Leap',
  costume: { body: 'cardigan' },
  ms: LB_MS,
  pose(p, { q, e, k }) {
    const ms = q * LB_MS;
    const b = backpackBeats(ms);
    const at = leapAt(ms);
    // While it dives, the body itself is hidden and drawn exactly (see `stage`); it waits where it lands.
    const diving = ms >= DIVE && ms < LAND;
    p.x += (diving ? LAND_X : at.x) * k;
    p.y += (diving ? 0 : at.y) * k;
    // Watching the scrum, flat-eyed; then the steel.
    blend(p, halfLid, 0.6 * b.scrum * k);
    p.gazeX = lerp(p.gazeX, 0.8, b.scrum * k);
    blend(p, fierce, Math.min(1, b.glare + b.perch + b.dive) * k);
    // The memory: eyes soften into a smile.
    blend(p, happy, b.memory * k);
    p.blush = Math.max(p.blush, 0.6 * b.memory * k);
    // Crouch, spring, dive.
    p.y += 10 * b.crouch * k;
    p.stretch += 0.16 * b.up * k;
    p.stretch += 0.1 * b.dive * k;
    p.rot += 24 * b.dive * k;
    p.gazeX = lerp(p.gazeX, 0.7, b.dive * k);
    p.gazeY = lerp(p.gazeY, 0.7, b.dive * k);
    // The landing: squashed flat, then up proud.
    p.y += 12 * b.land * k;
    p.stretch += 0.06 * b.proud * k;
    blend(p, happy, b.proud * 0.4 * k);
    // Melting at her joy; then seething.
    blend(p, happy, b.melt * k);
    p.gazeX = lerp(p.gazeX, -0.6, (b.walk + b.melt) * k);
    p.blush = Math.max(p.blush, b.melt * k);
    p.y += 1.5 * Math.sin(e / 120) * b.melt * k;
    blend(p, fierce, b.seethe * k);
    p.gazeX = lerp(p.gazeX, -0.9, b.seethe * k);
    p.x += 0.6 * Math.sin(e / 25) * b.seethe * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * LB_MS;
    const b = backpackBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = backpackView(ms);
    kit.camera(view.zoom, view.x);
    // The two hard cuts, each hidden by the glasses flashing white (an impact frame).
    kit.flash(bell(ms, GLASSES_IN - 20, GLASSES_IN, GLASSES_IN + 40, GLASSES_IN + 70) + bell(ms, GLASSES_OUT - 20, GLASSES_OUT, GLASSES_OUT + 40, GLASSES_OUT + 70));
    if (kit.once('cutIn', lb(GLASSES_IN))) kit.cut();
    if (kit.once('cutOut', lb(GLASSES_OUT))) kit.cut();
    const end = b.end;

    // The store: a warm floor, the balcony above, the stand in its spotlight.
    kit.back('p37StoreFloor', 40 - bx, GROUND - by, 0, 1, end);
    kit.back('p37Balcony', RAIL.x - bx, RAIL.y - by, 0, 1, end);
    kit.back('p37Stand', STAND_X - bx, GROUND - by, 0, 1, end);

    // The scrum round the stand, boiling; frozen after the snatch.
    const stunned = ms > SNATCH + 100;
    const scrumOut = 1 - smoothstep(4_400, 4_800, ms);
    if (!stunned) {
      const flip = Math.floor(e / 90) % 2 === 0;
      kit.back(flip ? 'p37MobA' : 'p37MobB', STAND_X + 6 - bx + 2 * Math.sin(e / 40), GROUND - by, 0, 1.4, end);
      if (kit.every(200, 'scrumDust')) kit.spawn({ kind: 'dust', life: 700, x: STAND_X - 40 + 80 * kit.random() - bx, y: GROUND - 6 - by, vy: -20, scale0: 1.2, scale1: 2.4 });
    } else {
      kit.back('p37MobStunned', STAND_X + 6 - bx, GROUND - by, 0, 1.4, scrumOut * end);
    }
    if (kit.once('scrum', lb(300))) kit.shout('ワーワー', STAND_X - 30 - bx, -60, -6, 'paper', 1.4, 900);
    if (kit.once('scrum2', lb(800))) kit.shout('ドタバタ', STAND_X + 10 - bx, -40, 8, 'paper', 1.2, 700);

    // The last backpack: on the stand, then in its hand.
    const held = ms >= LAND && ms < GIVE;
    if (ms <= SNATCH) {
      kit.back('p37Backpack', STAND_X - bx, GROUND - 46 - by, 0, 1, end);
      if (kit.every(500, 'packGlint')) kit.spawn({ kind: 'glint', life: 400, x: STAND_X + 8 - bx, y: GROUND - 60 - by, scale0: 0.4, scale1: 1.2, spin: 150 });
    }

    // Its glasses: white for the operation; clear while it remembers and melts.
    const at = eyesMid(kit);
    const clear = b.memory > 0.4 || b.melt > 0.4 || (b.proud > 0.5 && b.seethe < 0.3);
    const hidden = ms >= DIVE && ms < LAND;
    if (!hidden) kit.front(clear ? 'roundSpecs' : 'roundSpecsGlare', at.x, at.y, kit.body.rot, 1, 1);
    if (kit.once('glare', lb(1_150))) {
      kit.shout('キラッ', 30, -40, 8, 'fxCyan', 1.1, 600);
      kit.spawn({ kind: 'glint', life: 400, x: at.x + 12, y: at.y - 6, scale0: 0.5, scale1: 1.8, spin: 160 });
    }
    // The memory: her first smile, opening like a flower behind it.
    if (b.memory > 0.01) {
      // A thought cloud over its head, the little smile in it opening into a flower.
      const pop = clamp(1 + 0.2 * springAt((ms - 1_350) / 1_000, 4, 8) - 0.2, 0, 1.3) * b.memory;
      kit.front('p37Bubble', -30, -62, 0, 1.05 * pop, 1, -1);
      kit.front('p37Flower', -30, -64, 30 * smoothstep(1_350, 1_900, ms), lerp(0.25, 0.62, smoothstep(1_400, 1_800, ms)) * pop, 1);
      if (kit.every(140, 'petals')) kit.spawn({ kind: 'p37Petal', life: 1_200, x: -50 + 40 * kit.random(), y: -70, vy: 18, wobble: 6, wobbleRate: 4, scale0: 1.2, scale1: 1, spin: 120 });
    }
    if (kit.once('steel', lb(2_000))) {
      kit.shout('カッ', -30, -44, -8, 'fxCyan', 1.3, 500);
      kit.spawn({ kind: 'glint', life: 400, x: at.x - 10, y: at.y - 6, scale0: 0.5, scale1: 1.8, spin: -160 });
    }

    // The leap: a burst of dust; on the rail; the dive with its streak; the snatch; the landing.
    if (kit.once('leap', lb(LEAP))) {
      kit.jolt(3);
      kit.shout('ダッ', -30, -30, -8, 'paper', 1.2, 500);
      kit.spawn({ kind: 'shockRing', life: 400, x: 0, y: GROUND - by - 2, scale0: 0.3, scale1: 1.4 });
    }
    if (kit.once('perch', lb(2_640))) kit.shout('スタッ', PERCH.x + 30 - bx, PERCH.y - 30 - by, 8, 'paper', 1.2, 600);
    if (ms >= DIVE && ms < LAND) {
      // The dive, drawn exactly: too fast for the body's own springs. A streak and afterimages behind.
      const pos = leapAt(ms);
      kit.fade(0);
      const ang = ms < SNATCH ? 40 : 70;
      kit.front('p37Smear', pos.x - bx - 6, pos.y - by - 6, ang, 1.2, 0.8, 1.8);
      kit.front('buddy', pos.x - bx, pos.y - by, ang - 20, 1, 1);
      kit.front('roundSpecsGlare', pos.x - bx + 0.9, pos.y - by - 2.5, ang - 20, 1, 1);
      if (ms > SNATCH) kit.front('p37Backpack', pos.x - bx + 20, pos.y - by + 4, 20, 0.9, 1);
      if (kit.every(50, 'ghost')) kit.spawn({ kind: 'buddy', life: 220, x: pos.x - bx, y: pos.y - by, rot0: ang - 20, scale0: 0.95, scale1: 0.85 });
    }
    if (kit.once('snatch', lb(SNATCH))) {
      kit.jolt(2);
      kit.shout('シュバッ', STAND_X - 20 - bx, -90, -8, 'fxCyan', 1.6, 700);
    }
    if (kit.once('land', lb(LAND))) {
      kit.jolt(6);
      kit.shout('ズダンッ', LAND_X - 50 - bx, -50, -8, 'paper', 1.6, 800);
      kit.spawn({ kind: 'shockRing', life: 500, x: 0, y: GROUND - 2 - by, scale0: 0.4, scale1: 2.2 });
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'dust', life: 900, x: side * 14, y: GROUND - 3 - by, vx: side * (60 + 40 * kit.random()), vy: -20, drag: 3, scale0: 1.6, scale1: 3 });
      }
    }
    if (b.proud > 0.01) {
      kit.back('p37ProudGlow', 0, -24, e / 60, 0.9, 0.7 * b.proud);
      if (kit.every(220, 'sparkle')) kit.spawn({ kind: 'glint', life: 600, x: -30 + 60 * kit.random(), y: -70 + 30 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
    }
    if (kit.once('proud', lb(LAND + 450))) kit.shout('キラーン', -46, -70, -8, 'fxGold', 1.3, 900);
    if (kit.once('gasp', lb(LAND + 600))) kit.shout('…!!', STAND_X - bx, -70, 0, 'paper', 1.1, 900);

    // Hands: loose; the backpack in one hand, held high; offered to her.
    const high = b.proud;
    const offer = smoothstep(5_400, 5_650, ms) * (1 - smoothstep(GIVE, GIVE + 100, ms));
    if (held) {
      const hx = lerp(lerp(22, 6, high), -30, offer);
      const hy = lerp(lerp(2, -38, high), 0, offer);
      kit.front('p37Backpack', hx, hy - 14, 0, 0.9, 1);
      kit.front('hand', hx, hy, 0, 1, 1);
    } else if (!hidden) {
      const wave = b.melt * Math.sin(e / 90);
      kit.front('hand', 24, 14 - 4 * b.melt + 2 * wave, 0, 1, 1);
    }
    if (!hidden) kit.front('hand', lerp(-24, -20, b.seethe), lerp(14, 6, b.seethe), 0, 1, 1);

    // The daughter runs in; the backpack goes on her back; she hops for joy.
    const kidIn = smoothstep(4_700, 5_350, ms);
    if (kidIn > 0.01) {
      const run = kidIn < 1 ? Math.abs(Math.sin(ms / 70)) * 3 : 0;
      const hop = ms > GIVE + 200 && ms < 6_600 ? 8 * Math.abs(Math.sin(((ms - GIVE - 200) / 220) * Math.PI)) : 0;
      kit.back(ms > GIVE ? 'p37DaughterPack' : 'p37Daughter', lerp(-150, KID_X, kidIn) - bx, GROUND - run - hop - by, 0, 1.2, end);
      if (ms > GIVE && ms < 6_600 && kit.every(180, 'kidPetals')) {
        kit.spawn({ kind: 'p37Petal', life: 1_000, x: KID_X - 20 + 40 * kit.random() - bx, y: -50 - by, vy: 18, wobble: 6, wobbleRate: 4, scale0: 1.1, scale1: 0.9, spin: 120 });
      }
    }
    if (kit.once('give', lb(GIVE))) {
      kit.shout('わぁ!', KID_X - 10 - bx, -56, -8, 'fxPink', 1.3, 900);
      kit.spawn({ kind: 'puff', life: 400, x: KID_X - bx, y: -10 - by, scale0: 1.2, scale1: 2.4 });
    }
    if (kit.once('joyTear', lb(GIVE + 300))) kit.tear();

    // The coda: a small hand offers her a flower. Its glasses go white; the air goes dark and red.
    if (ms > OFFER && ms < 7_700) {
      const inn = smoothstep(OFFER, OFFER + 250, ms);
      const flee = smoothstep(7_250, 7_380, ms);
      kit.front('p37OfferFlower', lerp(-150, KID_X - 22, inn) - 80 * flee - bx, GROUND - 22 - by, -8, 1.1, end);
    }
    if (b.seethe > 0.01) {
      const flip = Math.floor(e / 80) % 2 === 0;
      kit.back(flip ? 'p37IntentA' : 'p37IntentB', 0, 2, 0, 1.05, 0.75 * b.seethe, flip ? 1 : -1);
      kit.tint('fxRed', 0.12 * b.seethe);
    }
    if (kit.once('offer', lb(OFFER + 120))) kit.shout('スッ', KID_X - 40 - bx, -40, -8, 'paper', 1, 500);
    if (kit.once('seethe', lb(OFFER + 400))) kit.shout('ゴゴゴゴ', 20, -56, 8, 'fxRed', 1.4, 1_000);
    if (kit.once('flee', lb(7_260))) kit.shout('ビクッ', KID_X - 60 - bx, -30, -8, 'paper', 1, 500);

    const mouth: [number, number] | null =
      b.seethe > 0.3 ? [0.08, 0] : b.melt > 0.3 ? [0.35, 1] : b.proud > 0.3 ? [0.2, 0.9] : b.dive > 0.3 ? [0.3, 0] : b.memory > 0.3 ? [0.1, 0.8] : null;
    return { mouth, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { mindReadDodge, householdRuleGlare, ferrisWheelCrash, tipsySwayingFist, lastBackpackLeap };
