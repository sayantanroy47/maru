/**
 * Superpower pack 25. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * More sorcery and hitmen: a clap that swaps places, a flood of shadow
 * rabbits, nails hammered through the air and burst, the other one taking
 * over, a face peeled off again and again, and a bullet caught with
 * chopsticks without looking up from the noodles.
 *
 * Every beat is written in milliseconds and turned into a fraction of the
 * move, so the fast things (a clap, a swing, a snap, a catch) keep their real
 * speed. Hands that must land on a beat are drawn exactly with
 * `kit.front('hand', …)`; `kit.hand` is a spring and would smooth them out.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

/** Where the ledge it stands on is, in body units. */
const GROUND = 26;
const DEG = Math.PI / 180;

/** Centre of the eyes this frame, for anything worn over them. */
function eyesMid(kit: SuperKit): { x: number; y: number } {
  const [left, right] = kit.body.eyes;
  MID.x = (left.x + right.x) / 2;
  MID.y = (left.y + right.y) / 2;
  return MID;
}
const MID = { x: 0, y: 0 };
const FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

// ─────────────────────────────────────────────────────────────────────────────
// The clap that swaps places.
// ─────────────────────────────────────────────────────────────────────────────

const SWAP_MS = 7_600;
const sq = (ms: number): number => ms / SWAP_MS;
/** Where the dummy stands to begin with, and the spot to the left things get sent to. */
const RIGHT = 110;
const LEFT = -60;
/** The top of the stone's flight, where it swaps itself up into the air. */
const APEX_Y = -86;
/** Marks a place that is not on the ground: in the hand, in the air. */
const AIR = 999;
const NONE = -999;
/** Every clap, in ms. The last is a feint: a clap that swaps nothing. */
const CLAPS = [1_500, 2_350, 3_300, 3_850, 4_400, 4_700, 4_950, 5_150, 5_300, 5_420, 5_520, 6_500] as const;
const CLAP_NAMES = CLAPS.map((_, i) => `clap${i}`);
const FEINT = CLAPS.length - 1;
const FEINT_AT = 6_500;
// Where it, the dummy and the stone stand after each clap (index = claps so far).
const SELF_AT = [0, RIGHT, 0, AIR, RIGHT, 0, LEFT, RIGHT, 0, LEFT, RIGHT, 0] as const;
const DUMMY_AT = [RIGHT, 0, RIGHT, RIGHT, AIR, LEFT, 0, 0, RIGHT, RIGHT, LEFT, LEFT] as const;
const STONE_AT = [NONE, NONE, AIR, AIR, 0, RIGHT, RIGHT, LEFT, LEFT, 0, 0, RIGHT] as const;
/** The stone leaves its hand here and climbs to the top of its flight on the third clap. */
const THROW = 2_780;
const STONE_TOSS = { x: -22, y: -14, vx: -73, vy: -330, gravity: 750, spin: -420 };
const STONE_REST = GROUND - 6;
/** Up in the air it hangs a moment, then drops. */
const AIR_HANG = 180;
const FALL_G = 900;

/** How many claps have swapped so far (the feint does not count). */
function swapsBy(ms: number): number {
  let n = 0;
  for (let i = 0; i < FEINT; i++) if (ms >= (CLAPS[i] ?? 0)) n = i + 1;
  return n;
}

/** How far apart the palms are, 0..1: flung wide before each clap, smacked together on it. */
function palmsApart(ms: number): number {
  const first = CLAPS[0];
  // Before the first clap: from its sides, flung wide, held, then the smack.
  if (ms < first) return ms < first - 110 ? lerp(0.6, 1, smoothstep(200, 700, ms)) : 1 - smoothstep(first - 110, first, ms);
  let open = 0;
  for (let i = 1; i < CLAPS.length; i++) {
    const c = CLAPS[i] ?? 0;
    const w = Math.min(420, 0.75 * (c - (CLAPS[i - 1] ?? 0)));
    open = Math.max(open, bell(ms, c - w, c - 0.6 * w, c - 0.14 * w, c));
  }
  // After the feint, the hands drift back to its sides.
  return Math.max(open, 0.6 * bell(ms, 5_560, 5_720, 5_980, 6_100), 0.6 * smoothstep(6_680, 6_900, ms));
}

/** Where it is in the world: the body never moves, the world is drawn round it. */
const SELF = { x: 0, y: 0 };
function selfAt(ms: number, n: number): typeof SELF {
  const at = SELF_AT[n] ?? 0;
  if (at === AIR) {
    const t = Math.max(0, ms - (CLAPS[2] + AIR_HANG)) / 1_000;
    SELF.x = LEFT;
    SELF.y = APEX_Y + 0.5 * FALL_G * t * t;
  } else {
    SELF.x = at;
    SELF.y = 0;
  }
  return SELF;
}
/** Its height in the air at the moment of the fourth clap: where the dummy appears. */
const DROP_Y = APEX_Y + 0.5 * FALL_G * ((CLAPS[3] - CLAPS[2] - AIR_HANG) / 1_000) ** 2;

const SWAP = { windup: 0, smack: 0, toss: 0, air: 0, lost: 0, daze: 0, brace: 0, look: 0, relief: 0 };

function swapBeats(q: number): typeof SWAP {
  const ms = q * SWAP_MS;
  SWAP.windup = bell(ms, 200, 700, 1_400, 1_500);
  let smack = 0;
  for (let i = 0; i < CLAPS.length; i++) {
    const c = CLAPS[i] ?? 0;
    smack = Math.max(smack, bell(ms, c - 20, c, c + 50, c + 160));
  }
  SWAP.smack = smack;
  SWAP.toss = bell(ms, 2_450, 2_600, 3_250, 3_320);
  SWAP.air = bell(ms, CLAPS[2], CLAPS[2] + 30, CLAPS[3] - 20, CLAPS[3] + 60);
  // Getting lost: more and more as the claps come faster.
  SWAP.lost = smoothstep(4_300, 5_500, ms) * (1 - smoothstep(6_150, 6_300, ms));
  SWAP.daze = bell(ms, 5_540, 5_700, 6_100, 6_250);
  SWAP.brace = bell(ms, 6_120, 6_250, FEINT_AT, FEINT_AT + 40);
  SWAP.look = bell(ms, 6_620, 6_700, 6_980, 7_060);
  SWAP.relief = bell(ms, 7_020, 7_120, 7_400, 7_580);
  return SWAP;
}

/** The camera's place in the world, and its zoom. */
const VIEW = { x: 0, y: 0, zoom: 1 };
function swapView(ms: number): typeof VIEW {
  // Wide on it and the dummy; then a slow push in on the wind-up, arms flung
  // wide and a fierce grin; the first clap cuts back out wide.
  VIEW.y = 0;
  const push = smoothstep(350, 1_350, ms) * (ms < CLAPS[0] ? 1 : 0);
  VIEW.zoom = lerp(0.6, 1.28, push);
  VIEW.x = lerp(55, 0, push);
  // Pull back to follow the stone up.
  const up = smoothstep(2_450, 2_950, ms) * (1 - smoothstep(4_150, 4_450, ms));
  VIEW.zoom = lerp(VIEW.zoom, 0.47, up);
  VIEW.x = lerp(VIEW.x, 15, up);
  // The flurry: wide enough for all three spots.
  const flurry = smoothstep(4_150, 4_450, ms);
  VIEW.zoom = lerp(VIEW.zoom, 0.52, flurry);
  VIEW.x = lerp(VIEW.x, 25, flurry);
  // The last swap cuts in on it, lost; push in for the feint; ease back for the relief.
  if (ms >= LAST_SWAP) {
    VIEW.zoom = lerp(lerp(0.95, 1.25, smoothstep(6_150, 6_480, ms)), 1.05, smoothstep(6_640, 6_950, ms));
    VIEW.x = 0;
  }
  return VIEW;
}
/** The last clap that really swaps: the camera cuts in close on it. */
const LAST_SWAP: number = CLAPS[FEINT - 1] ?? 5_520;
/** Its height above the ground this moment: only up in the air is it off the ground. */
function swapHeight(ms: number): number {
  const n = swapsBy(ms);
  if (SELF_AT[n] === AIR) return selfAt(ms, n).y;
  // Coming down from the air on the fourth clap: an eased drop, not a jump.
  if (n === 4 && ms < CLAPS[3] + 140) return lerp(DROP_Y, 0, smoothstep(CLAPS[3], CLAPS[3] + 140, ms));
  return 0;
}

/**
 * The clap that swaps places. A training dummy stands across the ground to
 * its right. Arms flung wide, a fierce grin, and a flat, sharp clap: it is
 * where the dummy was and the dummy is where it was, a hard cut. Clap: back
 * again. It tosses a stone high, claps at the top of its flight, and it is up
 * there where the stone was, the stone thudding down at home; it hangs, drops,
 * claps, and is on the ground by the dummy's spot while the dummy falls out of
 * the sky. Then clap, clap, clap, faster and faster, swapping with stone and
 * dummy until it is back home with no idea where it is. One last clap, a
 * feint: nothing moves. It checks. Relief. No glow anywhere: only the swap and
 * the smack of palms.
 */
const clapPositionSwap: SuperpowerDef = {
  title: 'Clap Position Swap',
  costume: { body: 'gi' },
  ms: SWAP_MS,
  pose(p, { q, k }) {
    const b = swapBeats(q);
    const ms = q * SWAP_MS;
    // Arms flung wide: a fierce grin, leaning back into it, eyes on the dummy.
    blend(p, fierce, Math.max(b.windup, b.brace, 0.7 * palmsApart(ms) * (1 - b.lost) * (1 - b.daze)) * k);
    p.gazeX = lerp(p.gazeX, 0.85, b.windup * k);
    p.rot -= 5 * b.windup * k;
    p.stretch += 0.06 * b.windup * k;
    // The smack of each clap goes right through it.
    p.stretch -= 0.08 * b.smack * k;
    // The stone: eyes up after it.
    p.gazeX = lerp(p.gazeX, -0.75, b.toss * k);
    p.gazeY = lerp(p.gazeY, -0.9, b.toss * k);
    // Up in the air: eyes popped, looking down at the drop.
    blend(p, round, b.air * k);
    p.gazeY = lerp(p.gazeY, 0.8, b.air * smoothstep(CLAPS[2] + 60, CLAPS[2] + 200, ms) * k);
    // Faster and faster: the grin goes, the eyes widen, darting.
    blend(p, wide, b.lost * (1 - b.daze) * k);
    p.gazeX = lerp(p.gazeX, Math.sin(ms / 70), b.lost * (1 - b.daze) * k);
    // Lost: swaying, eyes wandering in circles.
    blend(p, wide, b.daze * k);
    p.gazeX = lerp(p.gazeX, 0.8 * Math.sin(ms / 140), b.daze * k);
    p.gazeY = lerp(p.gazeY, 0.5 * Math.cos(ms / 140), b.daze * k);
    p.rot += 7 * Math.sin(ms / 180) * b.daze * k;
    // The feint: braced, then eyes screwed shut waiting for the swap that never comes.
    blend(p, squeeze, bell(ms, FEINT_AT, FEINT_AT + 30, 6_600, 6_660) * k);
    // A careful look left and right, then relief.
    p.gazeX = lerp(p.gazeX, ms < 6_840 ? -0.95 : 0.95, b.look * k);
    blend(p, round, b.look * 0.5 * k);
    blend(p, happy, b.relief * k);
    p.y += 1.2 * b.relief * k;
    // Up in the air where the stone was: the body itself is lifted there.
    p.y += swapHeight(ms) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = swapBeats(q);
    const ms = q * SWAP_MS;
    const n = swapsBy(ms);
    const bx = kit.body.x;
    const by = kit.body.y;
    // Where it is in the world: everything else is drawn relative to that.
    const self = selfAt(ms, n);
    const sx = self.x;
    const view = swapView(ms);
    // The world is drawn round it, so a swap moves the world: the camera cuts
    // with it on the clap, and the world stays put on screen while it jumps.
    kit.camera(view.zoom, view.x - sx);
    for (let i = 0; i < FEINT; i++) {
      if (kit.once(`swapCut${i}`, sq(CLAPS[i] ?? 0))) kit.cut();
    }
    const fadeOut = 1 - smoothstep(7_100, 7_500, ms);
    const since = n === 0 ? 10_000 : ms - (CLAPS[n - 1] ?? 0);
    // Whatever just arrived rocks a little on the spot.
    const wobble = 8 * springAt(since / 1_000, 4, 9) * (since < 600 ? 1 : 0);

    // The ground, so it is plain where everything stands.
    kit.back('p25Ground', 25 - sx - bx, GROUND - by, 0, 1, fadeOut);

    // Its hands: drawn exactly where they are, so every clap lands on its beat.
    const open = palmsApart(ms);
    let lx = -(5 + 28 * open);
    let ly = 16 - 12 * open;
    const rx = 5 + 28 * open;
    let ry = ly;
    if (b.air > 0.01) {
      // Up in the air: arms up, flailing.
      ly -= 8 * b.air;
      ry -= 8 * b.air + 2 * Math.sin(e / 40) * b.air;
    }
    if (ms > 2_400 && ms < 3_000) {
      // The toss: the left hand dips, then flings up and away.
      const dip = smoothstep(2_450, 2_650, ms) * (1 - smoothstep(2_650, THROW, ms));
      const fling = smoothstep(2_650, THROW, ms) * (1 - smoothstep(THROW + 60, 3_000, ms));
      lx = lerp(lerp(lx, -26, dip), -16, fling);
      ly = lerp(lerp(ly, 16, dip), -20, fling);
    }
    kit.front('hand', lx, ly, 0, 1.1, 1);
    kit.front('hand', rx, ry, 0, 1.1, 1);

    // The training dummy, wherever it has been sent.
    const dummyAt = DUMMY_AT[n] ?? RIGHT;
    let dx: number = dummyAt;
    let dy = 0;
    let dRot = wobble;
    if (dummyAt === AIR) {
      // It took its place in the air: it drops, crashes down and rocks.
      const t = (ms - CLAPS[3]) / 1_000;
      tossAt(t, { x: LEFT, y: DROP_Y, vx: 0, vy: 0, gravity: FALL_G, floor: 0, bounce: 0.28 }, FLIGHT);
      dx = FLIGHT.x;
      dy = FLIGHT.y;
      dRot = FLIGHT.bounces === 0 ? 16 * Math.sin(t * 22) : 14 * springAt(t - 0.33, 3.2, 5);
    }
    kit.front('sackDummy', dx - sx - bx, dy - by, dRot, 1.15 * fadeOut, 1);

    // The stone: picked up, thrown, then wherever it is sent.
    const stoneAt = STONE_AT[n] ?? NONE;
    if (n === 2 && ms > 2_380) {
      if (ms < THROW) {
        const dip = smoothstep(2_450, 2_650, ms) * (1 - smoothstep(2_650, THROW, ms));
        const fling = smoothstep(2_650, THROW, ms);
        kit.front('p25Stone', lerp(lerp(-27, -26, dip), -16, fling), lerp(lerp(4, 12, dip), -26, fling), 0, 1.5 * smoothstep(2_380, 2_460, ms), 1);
      } else {
        tossAt((ms - THROW) / 1_000, STONE_TOSS, FLIGHT);
        kit.front('p25Stone', FLIGHT.x - sx - bx, FLIGHT.y - by, FLIGHT.rot, 1.5, 1);
      }
    } else if (n === 3) {
      // It took its place at home: it drops to the ground with a thud.
      tossAt((ms - CLAPS[2]) / 1_000, { x: 0, y: 0, vx: 0, vy: 0, gravity: 800, floor: STONE_REST, bounce: 0.3, spin: 200 }, FLIGHT);
      kit.front('p25Stone', FLIGHT.x - sx - bx, FLIGHT.y - by, FLIGHT.rot, 1.5, 1);
    } else if (stoneAt !== NONE && stoneAt !== AIR) {
      kit.front('p25Stone', stoneAt - sx - bx, STONE_REST - by, 10 + 0.5 * wobble, 1.5 * fadeOut, 1);
    }

    // The instant after each swap: a ring of displaced air round both of the swapped, for a blink.
    if (n > 0 && since < 110) {
      const prev = selfAt((CLAPS[n - 1] ?? 0) - 1, n - 1);
      const px = prev.x;
      const py = prev.y;
      selfAt(ms, n);
      const pop = since / 110;
      kit.front('p25SwapPop', 0, 0, 0, 1 + 0.35 * pop, 1 - pop);
      kit.front('p25SwapPop', px - sx - bx, py - by, 0, 0.8 + 0.35 * pop, 1 - pop);
    }

    // Each clap: the smack of palms, and the lettering. No light.
    for (let i = 0; i < CLAPS.length; i++) {
      const when = CLAPS[i] ?? 0;
      if (!kit.once(CLAP_NAMES[i] ?? '', sq(when))) continue;
      kit.spawn({ kind: 'p25ClapLines', life: 170, x: 0, y: 16, scale0: 0.5, scale1: 1.2 });
      const fast = i >= 4 && i < FEINT;
      const wideShot = i >= 2 && i < FEINT;
      const side = i % 2 === 0 ? -1 : 1;
      const big = wideShot ? 2.6 : 1.7;
      kit.shout('パンッ', side * (fast ? 40 + 14 * (i % 3) : 50), fast ? -58 - 12 * (i % 2) : -50, side * 10, 'paper', fast ? 2.2 : big, fast ? 380 : 800);
      if (i !== FEINT) {
        kit.jolt(i < 4 ? 2.5 : 1.5);
        // Dust kicked up where it lands and where the other thing lands.
        const prev = SELF_AT[i] ?? 0;
        const next = SELF_AT[i + 1] ?? 0;
        if (next !== AIR) {
          kit.spawn({ kind: 'dust', life: 320, x: -8, y: GROUND - by - 2, vx: -30, scale0: 0.9, scale1: 1.8 });
          kit.spawn({ kind: 'dust', life: 320, x: 8, y: GROUND - by - 2, vx: 30, scale0: 0.9, scale1: 1.8 });
        }
        if (prev !== AIR && next !== AIR) kit.spawn({ kind: 'dust', life: 320, x: prev - next, y: GROUND - by - 2, vx: 20, scale0: 0.9, scale1: 1.8 });
      }
    }
    // The stone and the dummy hitting the ground.
    if (kit.once('thud', sq(CLAPS[2] + 230))) {
      kit.shout('ゴトッ', -LEFT + 16, STONE_REST - by - 26, 8, 'paper', 2, 300);
      kit.spawn({ kind: 'dust', life: 400, x: -LEFT, y: GROUND - by - 2, vx: 24, scale0: 1, scale1: 2 });
    }
    if (kit.once('flop', sq(CLAPS[3] + 330))) {
      kit.jolt(4);
      kit.shout('ドサッ', LEFT - RIGHT, -24, -10, 'paper', 1.8, 700);
      kit.spawn({ kind: 'dust', life: 450, x: LEFT - RIGHT - 12, y: GROUND - by - 2, vx: -40, scale0: 1.2, scale1: 2.6 });
      kit.spawn({ kind: 'dust', life: 450, x: LEFT - RIGHT + 12, y: GROUND - by - 2, vx: 40, scale0: 1.2, scale1: 2.6 });
    }
    // Hanging in mid-air for a beat before it drops.
    if (kit.once('hang', sq(CLAPS[2] + 60))) kit.shout('!?', 34, -40, 8, 'fxWhite', 2, 520);
    // Lost: question marks, and a bead of sweat.
    if (b.daze > 0.4 && kit.every(300)) kit.spawn({ kind: 'question', life: 700, x: 20 * kit.flip(), y: -36, vy: -14, scale0: 0.9, scale1: 1.2 });
    if (b.daze > 0.4 && kit.every(240)) kit.spawn({ kind: 'dizzyStar', life: 600, x: -16 + 32 * kit.random(), y: -32, vx: 20 * kit.flip(), vy: -10, scale0: 1, scale1: 0.7, spin: 300 });
    if (kit.once('nothing', sq(6_640))) kit.shout('……', 30, -40, 6, 'paper', 1.1, 500);
    if (kit.once('sweat', sq(6_760))) kit.sweat();

    const mouth: [number, number] | null =
      b.windup > 0.3 ? [0.55, 1] : b.air > 0.3 ? [0.4, 0] : b.daze > 0.3 ? [0.2, 0] : b.relief > 0.3 ? [0.08, 0.8] : b.look > 0.3 ? [0.08, 0] : b.lost > 0.6 ? [0.25, 0.2] : ms < 6_650 ? [0.3, 1] : null;
    return { mouth, head: 'p25Topknot' };
  },
};
// ─────────────────────────────────────────────────────────────────────────────
// A flood of shadow rabbits.
// ─────────────────────────────────────────────────────────────────────────────

const RABBIT_MS = 7_800;
const rq = (ms: number): number => ms / RABBIT_MS;
/** Where the hand sign is held: out to its right, where it can see it. */
const SIGN = { x: 26, y: 10 };
const FIRST_X = 22;
/** How far it slips out to the left, under cover of the flood. */
const ESCAPE_X = -128;
const FLOOD_AT = 3_300;

const RAB = { join: 0, sign: 0, cast: 0, pool: 0, first: 0, pleased: 0, flood: 0, pile: 0, mound: 0, buried: 0, slip: 0, out: 0, free: 0, sink: 0, walk: 0, rider: 0 };

function rabbitBeats(q: number): typeof RAB {
  const ms = q * RABBIT_MS;
  RAB.join = smoothstep(150, 900, ms) * (1 - smoothstep(3_250, 3_400, ms));
  RAB.sign = smoothstep(820, 900, ms) * (1 - smoothstep(3_250, 3_320, ms));
  RAB.cast = smoothstep(1_250, 1_700, ms) * (1 - smoothstep(2_300, 2_400, ms));
  RAB.pool = smoothstep(1_800, 2_350, ms) * (1 - smoothstep(6_500, 7_200, ms));
  RAB.first = smoothstep(2_380, 2_480, ms) * (1 - smoothstep(FLOOD_AT + 150, FLOOD_AT + 300, ms));
  RAB.pleased = bell(ms, 2_700, 2_850, 3_150, 3_280);
  RAB.flood = bell(ms, FLOOD_AT, FLOOD_AT + 80, 5_000, 5_400);
  RAB.pile = smoothstep(FLOOD_AT, 4_400, ms) * (1 - smoothstep(5_900, 6_600, ms));
  RAB.mound = smoothstep(3_700, 4_100, ms) * (1 - smoothstep(5_800, 6_400, ms));
  RAB.buried = bell(ms, 3_950, 4_100, 4_750, 4_820);
  RAB.slip = bell(ms, 4_780, 4_850, 5_150, 5_280);
  RAB.out = smoothstep(4_800, 5_150, ms) * (1 - smoothstep(6_750, 7_350, ms));
  RAB.free = bell(ms, 5_250, 5_350, 5_850, 6_000);
  RAB.sink = bell(ms, 5_900, 6_000, 6_500, 6_700);
  RAB.walk = bell(ms, 6_750, 6_850, 7_250, 7_350);
  RAB.rider = bell(ms, 6_450, 6_550, 6_930, 6_960);
  return RAB;
}

/** The camera, in the world, for the rabbits. */
function rabbitView(ms: number): typeof VIEW {
  // Close on the hands making the sign, then back as the shadow spreads.
  const back = smoothstep(1_500, 2_300, ms);
  VIEW.zoom = lerp(lerp(1.25, 1.4, smoothstep(0, 1_400, ms)), 0.98, back);
  VIEW.x = lerp(10, 18, back);
  VIEW.y = lerp(0, 2, back);
  // The flood: a hard cut to wide.
  if (ms >= FLOOD_AT) {
    const left = smoothstep(4_700, 5_400, ms);
    const after = smoothstep(5_900, 6_500, ms);
    VIEW.zoom = lerp(0.5, 0.62, after);
    VIEW.x = lerp(lerp(10, -50, left), -58, after);
    VIEW.y = lerp(-22, -10, after);
  }
  // Back to a medium shot for the walk home.
  if (ms >= 6_650) {
    const home = smoothstep(6_650, 7_000, ms);
    VIEW.zoom = lerp(VIEW.zoom, 0.95, home);
    VIEW.x = lerp(VIEW.x, lerp(ESCAPE_X, 0, smoothstep(6_750, 7_350, ms)) * 0.9, home);
    VIEW.y = lerp(VIEW.y, -6, home);
  }
  return VIEW;
}

/**
 * The shadow rabbits. Both hands laced into a rabbit's head, two fingers up
 * for the ears; the shadow of it falls on the ground and spreads into a black
 * pool. One small white rabbit pops out, hops twice, sits up and twitches its
 * nose. Then the pool boils over: a flood of them pours out, hopping every way
 * across the ground, a wall of white that swallows it whole. Under cover of
 * them it slips out flat from the side of the pile and away; from safety it
 * watches the whole lot sink back into the shadow. Walking home, it finds one
 * last rabbit sitting on its head, which hops off into the dark.
 */
const shadowRabbitFlood: SuperpowerDef = {
  title: 'Shadow Rabbit Flood',
  costume: { body: 'schoolJacket' },
  ms: RABBIT_MS,
  pose(p, { q, e, k }) {
    const b = rabbitBeats(q);
    const ms = q * RABBIT_MS;
    // The sign: calm, half-lidded, eyes on the hands, then down at the shadow.
    blend(p, halfLid, b.join * (1 - b.first) * k);
    p.gazeX = lerp(p.gazeX, 0.1, b.join * k);
    p.gazeY = lerp(p.gazeY, 0.4 + 0.5 * b.cast, b.join * (1 - b.flood) * k);
    // The first rabbit: a pleased look over at it.
    p.gazeX = lerp(p.gazeX, 0.9, b.first * (1 - b.flood) * k);
    blend(p, happy, b.pleased * k);
    // The flood: eyes popped wide, looking all round as they pour out.
    blend(p, wide, b.flood * (1 - b.buried) * (1 - b.slip) * k);
    p.gazeX = lerp(p.gazeX, Math.sin(e / 110), b.flood * (1 - b.buried) * (1 - b.slip) * k);
    p.gazeY = lerp(p.gazeY, -0.5, b.flood * (1 - b.buried) * k);
    // Under the pile: squeezed, wriggling.
    blend(p, squeeze, b.buried * k);
    p.x += 0.8 * Math.sin(e / 30) * b.buried * k;
    // Slipping out from under it, flat and low, to the left.
    p.x += ESCAPE_X * b.out * k;
    p.y += 8 * b.slip * k;
    p.stretch -= 0.26 * b.slip * k;
    p.rot -= 10 * b.slip * k;
    blend(p, fierce, b.slip * k);
    p.gazeX = lerp(p.gazeX, -0.95, b.slip * k);
    // Out: a gasp, a look back at the pile.
    p.stretch += 0.08 * bell(ms, 5_250, 5_330, 5_420, 5_600) * k;
    blend(p, round, b.free * 0.6 * k);
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(b.free, b.sink) * k);
    blend(p, halfLid, b.sink * 0.6 * k);
    // Walking home, a hop in each step; eyes up at the rabbit on its head.
    p.y -= 2.6 * Math.abs(Math.sin(e / 105)) * b.walk * k;
    p.gazeY = lerp(p.gazeY, -0.95, b.rider * k);
    p.gazeX = lerp(p.gazeX, 0, b.rider * k);
    blend(p, round, b.rider * 0.5 * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = rabbitBeats(q);
    const ms = q * RABBIT_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const gy = GROUND - by;
    const view = rabbitView(ms);
    kit.camera(view.zoom, view.x, view.y);
    kit.back('p25Ground', -bx, gy, 0, 1, smoothstep(1_600, 2_300, ms) * (1 - smoothstep(7_100, 7_600, ms)));

    // Hands come together into the rabbit sign.
    if (b.join > 0.01 && b.sign < 0.5) {
      const close = smoothstep(150, 820, ms);
      kit.front('hand', lerp(-24, SIGN.x - 5, close), lerp(12, SIGN.y + 1, close), 0, 1, 1);
      kit.front('hand', lerp(24, SIGN.x + 6, close), lerp(12, SIGN.y + 1, close), 0, 1, 1);
    }
    if (b.sign > 0.01) {
      // The ears twitch once it is made.
      const twitch = ms > 1_000 && ms < 1_350 ? 4 * Math.sin(e / 26) : 0;
      kit.front('p25RabbitSign', SIGN.x, SIGN.y, twitch, 1.2, b.sign);
    }
    if (kit.once('sign', rq(860))) kit.shout('スッ', -30, -28, -8, 'paper', 0.75, 700);

    // Its shadow, a rabbit's head, falls on the ground, then spreads into a pool.
    if (b.cast > 0.01 && b.pool < 0.8) {
      kit.front('p25RabbitShadow', 14 - bx, gy, 0, 1.3 + 0.8 * b.pool, b.cast * (1 - b.pool / 0.8));
    }
    if (b.pool > 0.01) {
      const spread = lerp(0.35, 1, b.pool) + 0.9 * b.pile;
      kit.front('p25ShadowPool', 8 - bx, gy + 0.6, 0, 1, Math.min(1, b.pool * 1.6), spread * (1 + 0.03 * Math.sin(e / 140)));
    }

    // One small rabbit pops out, hops twice to the right, then sits up.
    if (b.first > 0.01) {
      const pop = smoothstep(2_380, 2_480, ms);
      const hop1 = clamp((ms - 2_650) / 240, 0, 1);
      const hop2 = clamp((ms - 2_950) / 240, 0, 1);
      const x = FIRST_X + 14 * hop1 + 13 * hop2;
      const air = 11 * Math.sin(Math.PI * hop1) + 9 * Math.sin(Math.PI * hop2) + 10 * Math.sin(Math.PI * clamp((ms - 2_380) / 200, 0, 1));
      const hopping = (hop1 > 0 && hop1 < 1) || (hop2 > 0 && hop2 < 1);
      // A twitch of the nose while it sits.
      const nose = !hopping && ms > 3_100 ? 1 + 0.04 * Math.sin(e / 32) : 1;
      if (hopping) kit.front('p25HopR', x - bx, gy - 7 - air, 0, 1.1, b.first);
      else kit.front(ms > 3_100 ? 'p25BunnyL' : 'p25BunnyR', x - bx, gy - air, 0, 1.1 * pop * nose, b.first);
    }
    if (kit.once('popOut', rq(2_400))) {
      kit.shout('ぴょこっ', FIRST_X + 6, -18, 8, 'fxPink', 0.85, 800);
      kit.spawn({ kind: 'inkDrip', life: 400, x: FIRST_X - bx, y: gy - 2, vy: -20, scale0: 0.8, scale1: 0.3 });
    }

    // The flood: rabbits pouring out of the shadow every way, hopping off across the ground.
    // (Few enough at once that the pool of drawings never overflows: the wall behind carries the numbers.)
    if (b.flood > 0.2 && kit.every(70)) {
      const count = b.buried > 0.5 ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const dir = kit.random() < 0.5 ? -1 : 1;
        const fromTop = b.pile > 0.5 && kit.random() < 0.4;
        kit.spawn({
          kind: dir > 0 ? 'p25HopR' : 'p25HopL',
          life: 1_100 + 400 * kit.random(),
          x: 8 - bx + 70 * (kit.random() - 0.5) * b.pile,
          y: fromTop ? gy - 50 * b.pile : gy - 8,
          vx: dir * (90 + 130 * kit.random()),
          vy: -150 - 120 * kit.random(),
          gravity: 620,
          floor: gy - 7,
          bounce: 0.72,
          scale0: 1 + 0.35 * kit.random(),
          scale1: 1,
          rot0: -12 * dir,
        });
      }
    }
    const flick = Math.floor(e / 110) % 2 === 0;
    const heave = 1 + 0.03 * Math.sin(e / 80) * b.flood;
    if (b.pile > 0.01) {
      // The wall: a long churning bank of them rising behind it, flicking between two drawings.
      kit.back(flick ? 'p25FloodA' : 'p25FloodB', 8 - bx, gy + 1, 0, lerp(0.15, 1, b.pile) * heave, Math.min(1, b.pile * 4));
    }
    if (b.mound > 0.01) {
      // Then they heap up over it in front, until it is buried.
      kit.front(flick ? 'p25MoundB' : 'p25MoundA', 4 - bx, gy + 1, 0, lerp(0.2, 1, b.mound) * heave, Math.min(1, b.mound * 4));
    }
    // The flood bursts out: an impact frame, and a hard cut to wide behind it.
    if (kit.once('floodCut', rq(FLOOD_AT))) kit.cut();
    kit.flash(bell(ms, FLOOD_AT - 10, FLOOD_AT, FLOOD_AT + 40, FLOOD_AT + 80));
    if (kit.once('flood', rq(FLOOD_AT + 20))) {
      kit.jolt(3);
      kit.shout('ドドドドドッ', -10, -86, -6, 'paper', 2.4, 1_500);
    }
    if (kit.once('fluff', rq(4_350))) kit.shout('もふもふもふ', 56, -70, 8, 'fxPink', 1.8, 1_100);
    if (kit.once('muffled', rq(4_200))) kit.shout('むぐっ', -6, -40, -6, 'paper', 1.4, 600);

    // Slipping out from under the pile: dust as it squeezes free.
    if (b.slip > 0.4 && kit.every(90)) kit.spawn({ kind: 'dust', life: 450, x: 22, y: 22, vx: 50, scale0: 1, scale1: 2 });
    if (kit.once('free', rq(5_300))) {
      kit.shout('ぷはっ', -10, -44, -8, 'paper', 1.8, 800);
      kit.spawn({ kind: 'puff', life: 700, x: 18, y: 6, vx: 20, vy: -8, scale0: 1, scale1: 1.8 });
    }
    // The pile sinks back into the shadow.
    if (kit.once('sink', rq(6_150))) kit.shout('トプン', 8 - bx + 20, -40, 8, 'fxPurple', 1.8, 900);
    if (b.sink > 0.3 && kit.every(160)) kit.spawn({ kind: 'inkDrip', life: 500, x: 8 - bx + 120 * (kit.random() - 0.5) * (1 - b.sink * 0.5), y: gy - 2, vy: -18, scale0: 1, scale1: 0.4 });

    // One last rabbit rides home on its head, then hops off into the dark.
    if (b.rider > 0.01) kit.front('p25BunnyR', 1, -24 - 2.6 * Math.abs(Math.sin(e / 105)) * b.walk, kit.body.rot, 1.1 * b.rider, 1);
    if (kit.once('hopOff', rq(6_950))) {
      kit.spawn({ kind: 'p25HopR', life: 480, x: 4, y: -32, vx: 90, vy: -120, gravity: 500, scale0: 1.1, scale1: 0.4 });
      kit.shout('ぴょん', 30, -46, 8, 'fxPink', 0.9, 450);
    }

    const mouth: [number, number] | null =
      b.buried > 0.3 ? [0.12, 0] : b.slip > 0.3 ? [0.1, 0] : b.flood > 0.3 ? [0.45, 0] : b.free > 0.3 ? [0.35, 0.4] : b.pleased > 0.3 ? [0.05, 0.8] : b.rider > 0.3 ? [0.12, 0] : [0.02, 0.3];
    return { mouth, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Nails hammered through the air, then burst.
// ─────────────────────────────────────────────────────────────────────────────

const NAIL_MS = 8_000;
const nq = (ms: number): number => ms / NAIL_MS;
/** The boulder: where it stands in the world (its base on the ground) and its size. */
const ROCK_X = 125;
const ROCK_S = 1.3;
const DOLL_X = -46;
/** The split-off top half: its centre's height above the base, where it comes to rest, how far it slides and how far it tips. */
const TOP_MID = 42;
const TOP_REST = 32;
const TOP_SLIDE = 70;
const TOP_TIP = 18;
/** Where each nail strikes the boulder's face, in the world. */
const STUCK = [
  { x: ROCK_X - 36 * ROCK_S, y: GROUND - 44 * ROCK_S },
  { x: ROCK_X - 39 * ROCK_S, y: GROUND - 31 * ROCK_S },
  { x: ROCK_X - 38 * ROCK_S, y: GROUND - 18 * ROCK_S },
] as const;
/** Where each nail hangs after the toss, waiting for the hammer: up and to its right. */
const HANG = [
  { x: 22, y: -34 },
  { x: 30, y: -23 },
  { x: 37, y: -12 },
] as const;
const SWING = 2_600;
const HIT = [2_628, 2_662, 2_696] as const;
const FLY_MS = 120;
const SNAP = 4_200;
const BURST = 4_280;
const SPLIT = 5_650;
const HIT_NAMES = ['hit0', 'hit1', 'hit2'] as const;
const STICK_NAMES = ['stick0', 'stick1', 'stick2'] as const;
const BURST_NAMES = ['burst0', 'burst1', 'burst2'] as const;

const NAIL = { ready: 0, charge: 0, toss: 0, cock: 0, held: 0, swing: 0, rest: 0, raise: 0, still: 0, boom: 0, cool: 0, blow: 0, proud: 0, oops: 0 };

function nailBeats(q: number): typeof NAIL {
  const ms = q * NAIL_MS;
  NAIL.ready = smoothstep(150, 550, ms) * (1 - smoothstep(1_780, 1_860, ms));
  NAIL.charge = smoothstep(700, 1_500, ms) * (1 - smoothstep(1_800, 1_840, ms));
  NAIL.toss = bell(ms, 1_780, 1_860, 2_150, 2_350);
  NAIL.cock = smoothstep(2_050, 2_400, ms) * (1 - smoothstep(SWING, SWING + 90, ms));
  NAIL.held = bell(ms, 2_380, 2_420, SWING - 20, SWING);
  NAIL.swing = bell(ms, SWING, SWING + 50, 2_950, 3_250);
  NAIL.rest = smoothstep(3_000, 3_400, ms) * (1 - smoothstep(7_500, 7_900, ms));
  NAIL.raise = bell(ms, 3_450, 3_800, BURST + 200, BURST + 600);
  NAIL.still = bell(ms, 3_850, 3_900, SNAP - 20, SNAP);
  NAIL.boom = bell(ms, BURST, BURST + 40, 4_600, 4_900);
  NAIL.cool = bell(ms, 4_800, 5_000, SPLIT, SPLIT + 100);
  NAIL.blow = bell(ms, 5_050, 5_150, 5_450, 5_550);
  NAIL.proud = bell(ms, 5_900, 6_100, 6_800, 7_000);
  NAIL.oops = bell(ms, 6_900, 7_050, 7_600, 7_850);
  return NAIL;
}

/** The camera, in the world, for the hammer and nails. */
function nailView(ms: number): typeof VIEW {
  // Medium on it, then a slow push in on the nails as they charge.
  const inClose = smoothstep(500, 1_400, ms) * (1 - smoothstep(1_700, 2_300, ms));
  VIEW.zoom = lerp(1, 1.4, inClose);
  VIEW.x = lerp(4, -16, inClose);
  VIEW.y = 0;
  // The held beat before the swing: a slow push in.
  const held = smoothstep(2_100, SWING, ms);
  VIEW.zoom = lerp(VIEW.zoom, 1.15, held);
  VIEW.x = lerp(VIEW.x, 14, held);
  // The swing: a hard cut wide so the nails have somewhere to fly.
  if (ms >= SWING) {
    VIEW.zoom = lerp(0.46, 0.5, smoothstep(2_900, 3_400, ms));
    VIEW.x = 60;
  }
  // The hand raised: back on it, pushing in slowly towards the snap.
  if (ms >= 3_300) {
    const on = smoothstep(3_300, SNAP - 30, ms);
    VIEW.zoom = lerp(VIEW.zoom, 1.05, on);
    VIEW.x = lerp(VIEW.x, -4, on);
  }
  // The burst: a hard cut wide enough for both of them, and it holds.
  if (ms >= BURST) {
    VIEW.zoom = 0.5;
    VIEW.x = 60;
  }
  // A medium shot for the end: it, and the doll lying flat.
  if (ms >= 6_400) {
    const end = smoothstep(6_400, 7_200, ms);
    VIEW.zoom = lerp(VIEW.zoom, 0.8, end);
    VIEW.x = lerp(VIEW.x, -34, end);
  }
  return VIEW;
}

/**
 * The hammer and nails. A great boulder stands far across the ground to its
 * right, a little straw doll by its side. Hammer up on its shoulder, three
 * long nails fanned between its fingers, a smug grin; the nails take on a blue
 * glow crackling with black. It tosses them up, cocks the hammer, a held beat
 * with the nails hanging in the air, then one swing: clink, clink, clink, and
 * they shoot across the ground like bullets and bury themselves in the stone,
 * still glowing. Hammer back on its shoulder, it raises its other hand, waits,
 * and snaps: blue energy bursts out of every nail at once, edged in black,
 * and cracks of blue light race over the stone. Cool, it turns away and blows
 * on the hammer; behind it the boulder splits and the top half crashes down.
 * Proud. The straw doll, toppled by the crash, lies flat; a sweat drop.
 */
const hammerAndNailBarrage: SuperpowerDef = {
  title: 'Hammer-and-Nail Barrage',
  costume: { body: 'schoolJacket' },
  ms: NAIL_MS,
  pose(p, { q, e, k }) {
    const b = nailBeats(q);
    const ms = q * NAIL_MS;
    // Ready: a smug half-lidded grin, eyes on the nails as they charge.
    blend(p, halfLid, b.ready * k);
    blend(p, fierce, Math.max(b.charge, b.cock, b.held, b.swing * 0.7) * k);
    p.gazeX = lerp(p.gazeX, -0.8, b.charge * k);
    p.gazeY = lerp(p.gazeY, 0.1, b.charge * k);
    // The toss: eyes up after the nails.
    p.gazeY = lerp(p.gazeY, -0.8, b.toss * k);
    p.gazeX = lerp(p.gazeX, 0.4, b.toss * k);
    // Cocked: wound round to the left, squashed down into the stance, eyes on the boulder.
    p.gazeX = lerp(p.gazeX, 0.95, Math.max(b.cock, b.held) * k);
    p.gazeY = lerp(p.gazeY, -0.2, Math.max(b.cock, b.held) * k);
    p.rot -= 10 * b.cock * k;
    p.x -= 3 * b.cock * k;
    p.stretch -= 0.05 * b.held * k;
    p.x += 0.35 * Math.sin(e / 22) * b.held * k;
    // The swing stretches it through to the right, and it settles with a wobble.
    const through = smoothstep(SWING, SWING + 90, ms);
    p.rot += (18 * through * (1 - smoothstep(2_800, 3_200, ms)) + 6 * springAt((ms - 2_800) / 1_000, 3, 6) * smoothstep(2_780, 2_800, ms)) * k;
    p.x += 4 * b.swing * k;
    p.stretch += 0.1 * bell(ms, SWING, SWING + 40, SWING + 100, SWING + 220) * k;
    // The snap: cool, half-lidded, eyes on the boulder.
    blend(p, halfLid, Math.max(b.raise, b.still) * k);
    p.gazeX = lerp(p.gazeX, 0.95, Math.max(b.raise, b.boom) * k);
    p.gazeY = lerp(p.gazeY, 0, b.raise * k);
    // The blast's light and roar: a lean back from it.
    p.x -= 2 * b.boom * k;
    p.rot -= 4 * b.boom * k;
    // Cool: turned away from it, eyes shut, blowing on the hammer.
    blend(p, happy, b.cool * 0.5 * k);
    p.gazeX = lerp(p.gazeX, -0.6, b.cool * k);
    p.rot += 5 * b.cool * k;
    // Proud: chin up, eyes shut in a grin.
    blend(p, happy, b.proud * k);
    p.rot -= 5 * b.proud * k;
    p.stretch += 0.05 * b.proud * k;
    // The doll lying flat: a look down at it, a little sorry.
    blend(p, sad, b.oops * 0.7 * k);
    p.gazeX = lerp(p.gazeX, -0.95, b.oops * k);
    p.gazeY = lerp(p.gazeY, 0.6, b.oops * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = nailBeats(q);
    const ms = q * NAIL_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = nailView(ms);
    kit.camera(view.zoom, view.x);
    // Hard cuts: on the swing, and on the instant of the burst (behind its black frame).
    if (kit.once('swingCut', nq(SWING))) kit.cut();
    if (kit.once('burstCut', nq(BURST))) kit.cut();
    const end = 1 - smoothstep(7_500, 7_900, ms);
    kit.back('p25Ground', 60 - bx, GROUND - by, 0, 1, end);

    // The world darkens a touch while it waits to snap, and the burst lights it blue.
    const dark = bell(ms, 3_500, 3_900, BURST + 300, 5_000);
    if (dark > 0.01) kit.back('veilDark', ROCK_X * 0.5 - bx, -10 - by, 0, 1.6, 0.55 * dark);

    // The boulder, standing far to its right: whole, glowing with cracks, then split.
    const shake = bell(ms, 2_740, 2_760, 2_830, 2_900) + bell(ms, BURST, BURST + 20, BURST + 220, BURST + 400) + 0.4 * bell(ms, 5_300, 5_400, SPLIT, SPLIT + 30);
    const rx = ROCK_X + 1.6 * Math.sin(e / 14) * shake - bx;
    const ry = GROUND - by;
    if (ms < SPLIT) {
      kit.front('p25Boulder', rx, ry, 0, ROCK_S * end, 1);
    } else {
      // The top half slides off to the right and drops: its right end hits the
      // ground, its left end props on the base, and it rocks to a stop there.
      // Flown by its own centre, so it can never sink through the ground.
      const t = (ms - SPLIT) / 1_000;
      tossAt(t, { x: 0, y: -TOP_MID, vx: 190, vy: -60, gravity: 700, floor: -TOP_REST, bounce: 0.15, grip: 0.4 }, FLIGHT);
      const cx = Math.min(FLIGHT.x, TOP_SLIDE);
      const tip = (TOP_TIP * smoothstep(0, 0.3, t) + 4 * springAt(t - 0.3, 4, 7) * smoothstep(0.28, 0.3, t)) * DEG;
      const ox = cx - TOP_MID * Math.sin(tip);
      const oy = FLIGHT.y + TOP_MID * Math.cos(tip);
      kit.front('p25BoulderBase', rx, ry, 0, ROCK_S * end, 1);
      kit.front('p25BoulderTop', rx + ox * ROCK_S * end, ry + oy * ROCK_S * end, tip / DEG, ROCK_S * end, 1);
    }
    const cracks = smoothstep(BURST, BURST + 140, ms) * (1 - smoothstep(SPLIT, SPLIT + 300, ms));
    if (cracks > 0.01) kit.front('p25RockCracks', rx, ry, 0, ROCK_S, cracks * (0.7 + 0.3 * Math.sin(e / 35)));

    // The straw doll standing by its side; the crash topples it flat.
    const flat = smoothstep(SPLIT + 300, SPLIT + 520, ms);
    kit.front('p25StrawDoll', DOLL_X - bx, GROUND - by, -88 * flat + 6 * springAt((ms - SPLIT - 520) / 1_000, 4, 8) * flat, 1.25 * end, 1);
    if (kit.once('flat', nq(SPLIT + 520))) kit.shout('パタッ', DOLL_X - 4 - bx, -2, -8, 'paper', 1, 700);

    // The hammer: up on its shoulder, cocked back, swung through, back on the shoulder.
    const swung = smoothstep(SWING, SWING + 110, ms);
    let hammerRot = lerp(-30, -72, b.cock);
    hammerRot = lerp(hammerRot, 100, swung * (1 - b.rest));
    hammerRot = lerp(hammerRot, -34, b.rest);
    // Blowing on it: brought up beside the face, head first.
    hammerRot = lerp(hammerRot, -70, b.blow);
    let hammerX = lerp(20, 8, b.cock) + 14 * swung * (1 - b.rest);
    let hammerY = lerp(10, -4, b.cock) + 4 * swung * (1 - b.rest);
    hammerX = lerp(hammerX, 30, b.blow);
    hammerY = lerp(hammerY, 2, b.blow);
    kit.put('p25Hammer', hammerX, hammerY, hammerRot, 1.15);
    kit.front('hand', hammerX, hammerY + 1, 0, 1.1, 1);
    // The smear of the swing.
    const arc = bell(ms, SWING, SWING + 20, SWING + 90, SWING + 170);
    if (arc > 0.01) kit.front('p25SwingArc', 16, -2, 0, 1.2, arc);

    // The nails fanned in the other hand, glowing as it charges them.
    if (b.ready > 0.01) {
      const glow = b.charge * (0.8 + 0.2 * Math.sin(e / 40));
      if (glow > 0.01) kit.put('p25NailFanGlow', -22, 4, -10, 1.1, glow);
      kit.put('p25NailFan', -22, 4, -10, 1.1);
    }
    if (kit.once('ready', nq(550))) kit.shout('スチャッ', -40, -34, -8, 'paper', 1, 700);
    if (b.charge > 0.5 && kit.every(120)) {
      kit.spawn({ kind: 'p25Crackle', life: 160, x: -26 + 12 * kit.random(), y: -26 + 14 * kit.random(), rot0: 360 * kit.random(), scale0: 0.8, scale1: 1.1 });
    }

    // The other hand: holding the fan, tossing, waiting, then raised for the snap.
    const toss = smoothstep(1_780, 1_900, ms);
    const down = 1 - smoothstep(2_000, 2_300, ms);
    const snapPulse = bell(ms, SNAP - 40, SNAP - 10, SNAP + 20, SNAP + 120);
    let ox = -22;
    let oy = 6;
    if (ms > 1_780) {
      ox = lerp(-22, lerp(-14, -24, 1 - down), toss);
      oy = lerp(6, lerp(-18, 12, 1 - down), toss);
    }
    ox = lerp(ox, -20, b.raise);
    oy = lerp(oy, -22, b.raise);
    kit.front('hand', ox, oy, 0, 1.1 + 0.25 * snapPulse, 1);

    // Three nails: tossed up, hanging, struck one by one, shooting into the stone.
    for (let i = 0; i < 3; i++) {
      const hang = HANG[i] ?? HANG[0];
      const stuck = STUCK[i] ?? STUCK[0];
      const hit = HIT[i] ?? SWING;
      const sx = stuck.x - bx;
      const sy = stuck.y - by;
      if (ms >= 1_820 && ms < hit) {
        const up = smoothstep(1_820, 2_150, ms);
        const settle = smoothstep(2_150, 2_400, ms);
        const x = lerp(-22 + 4 * i, hang.x, up);
        const y = lerp(-14, hang.y - 12, up) + 12 * settle;
        // Spinning up, then turning to point at the boulder, hanging still.
        const rot = lerp(-90 + 540 * up + 120 * i, Math.atan2(sy - hang.y, sx - hang.x) / DEG, settle);
        kit.front('p25NailGlow', x, y, rot, 1.1, 0.9 + 0.1 * Math.sin(e / 50 + i));
        kit.front('p25Nail', x, y + 0.5 * Math.sin(e / 70 + i) * settle, rot, 1.1, 1);
      } else if (ms >= hit && ms < hit + FLY_MS) {
        const u = (ms - hit) / FLY_MS;
        const x = lerp(hang.x, sx - 10, u);
        const y = lerp(hang.y, sy, u);
        const rot = Math.atan2(sy - hang.y, sx - 10 - hang.x) / DEG;
        kit.front('p25NailTrail', x, y, rot, 1.2, 1, clamp(Math.hypot(x - hang.x, y - hang.y) / 96, 0.1, 1));
        kit.front('p25NailGlow', x, y, rot, 1.1, 1);
        kit.front('p25Nail', x, y, rot, 1.1, 1);
      } else if (ms >= hit + FLY_MS && ms < BURST + 60) {
        const pulse = 0.75 + 0.25 * Math.sin(e / 55 + i * 2);
        kit.front('p25NailStuck', sx + 1.6 * Math.sin(e / 14) * shake, sy, 0, 1.3, pulse);
        // The streak it left hangs in the air for a blink, shrinking into the stone.
        const after = (ms - hit - FLY_MS) / 140;
        if (after < 1) kit.front('p25NailTrail', sx - 10, sy, Math.atan2(sy - hang.y, sx - 10 - hang.x) / DEG, 1.2, 1 - after, 1 - after);
      }
      if (kit.once(HIT_NAMES[i] ?? 'hit', nq(hit))) {
        kit.spawn({ kind: 'p25Clink', life: 200, x: hang.x, y: hang.y, rot0: 40 * i, scale0: 0.7, scale1: 1.4 });
        kit.shout('カンッ', -14 + 52 * i, -80 + 10 * i, 8, 'fxCyan', 2 + 0.25 * i, 500);
      }
      if (kit.once(STICK_NAMES[i] ?? 'stick', nq(hit + FLY_MS))) {
        kit.jolt(2);
        kit.spawn({ kind: 'dust', life: 420, x: sx - 4, y: sy, vx: -40, vy: -10, scale0: 0.8, scale1: 1.8 });
        kit.spawn({ kind: 'pebble', life: 1_800, x: sx - 2, y: sy, vx: -40 - 40 * kit.random(), vy: -60, gravity: 520, floor: GROUND - by, bounce: 0.4, spin: 300, scale0: 1, scale1: 1 });
      }
      if (kit.once(BURST_NAMES[i] ?? 'burst', nq(BURST + 30 * i))) {
        kit.spawn({ kind: 'p25NailBurst', life: 380, x: sx, y: sy, rot0: 30 * i, scale0: 0.6, scale1: 1.8, spin: 60 });
        for (let j = 0; j < 4; j++) {
          const angle = Math.PI + (j - 1.5) * 0.6 + 0.3 * (kit.random() - 0.5);
          kit.spawn({ kind: 'p25Crackle', life: 260, x: sx + 14 * Math.cos(angle), y: sy + 14 * Math.sin(angle), vx: 120 * Math.cos(angle), vy: 120 * Math.sin(angle), drag: 5, rot0: angle / DEG, scale0: 1.4, scale1: 1 });
        }
      }
    }
    if (kit.once('thunk', nq(HIT[2] + FLY_MS))) kit.shout('ドスッ', ROCK_X - 70 - bx, -70, -8, 'paper', 2, 700);

    // The snap: a click of the fingers, then the energy bursts along every nail.
    if (kit.once('snap', nq(SNAP))) {
      kit.spawn({ kind: 'glint', life: 260, x: -14, y: -30, scale0: 0.5, scale1: 1.4, spin: 200 });
      kit.spawn({ kind: 'p25ClapLines', life: 140, x: -20, y: -22, scale0: 0.4, scale1: 0.8 });
      kit.shout('パチン', -42, -40, -10, 'paper', 1.1, 600);
    }
    // The instant of the burst: everything goes dark but the light of it.
    const black = bell(ms, BURST, BURST + 8, BURST + 60, BURST + 90);
    if (black > 0.01) kit.back('veilDark', ROCK_X * 0.6 - bx, -10 - by, 0, 3, black);
    kit.flash(0.55 * bell(ms, BURST + 60, BURST + 70, BURST + 110, BURST + 160));
    const blaze = bell(ms, BURST, BURST + 30, BURST + 260, BURST + 700);
    if (blaze > 0.01) {
      kit.front('p25BlueHaze', ROCK_X - 44 - bx, GROUND - 32 - by, 0, 1 + 0.4 * blaze, blaze);
      // The light of it falls on its face from the right.
      kit.tint('fxCyan', 0.2 * blaze);
    }
    if (kit.once('boom', nq(BURST))) {
      kit.jolt(9);
      kit.shout('ドンッ!!', ROCK_X - 40 - bx, -96, 8, 'fxBlue', 2.6, 1_100);
      kit.spawn({ kind: 'shockRing', life: 380, x: ROCK_X - 48 - bx, y: GROUND - 40 - by, scale0: 0.6, scale1: 2.2 });
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: ROCK_X - 48 - bx, y: GROUND - 30 - by + 30 * (kit.random() - 0.5), vx: -60 - 120 * kit.random(), vy: -120 - 120 * kit.random(), gravity: 560, floor: GROUND - by, bounce: 0.42, spin: 400 * kit.flip(), scale0: 1 + 0.8 * kit.random(), scale1: 1 });
      }
    }
    if (b.boom > 0.3 && kit.every(70)) {
      const at = STUCK[Math.floor(kit.random() * 3)] ?? STUCK[0];
      kit.spawn({ kind: 'p25Crackle', life: 160, x: at.x - bx + 16 * (kit.random() - 0.5), y: at.y - by + 16 * (kit.random() - 0.5), rot0: 360 * kit.random(), scale0: 1, scale1: 1.3 });
    }
    // Blowing on the hammer, the way you would on a smoking gun.
    if (kit.once('blow', nq(5_150))) {
      kit.shout('ふっ', 50, -28, 8, 'paper', 1.4, 600);
      kit.spawn({ kind: 'steamCurl', life: 700, x: 34, y: -16, vx: 16, vy: -16, scale0: 0.6, scale1: 1.2 });
    }
    // Split: the top half comes away and crashes down.
    if (kit.once('split', nq(SPLIT))) {
      kit.shout('ピシッ', ROCK_X - 20 - bx, -96, 10, 'paper', 1.8, 600);
    }
    if (kit.once('crash', nq(SPLIT + 280))) {
      kit.jolt(6);
      kit.shout('ズズン', ROCK_X + 30 - bx, -70, 10, 'paper', 2.4, 900);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'pebble', life: 2_200, x: ROCK_X + 30 * ROCK_S - bx + 30 * (kit.random() - 0.5), y: GROUND - 6 - by, vx: 120 * (kit.random() - 0.3), vy: -80 - 90 * kit.random(), gravity: 560, floor: GROUND - by, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1.2 + 0.6 * kit.random(), scale1: 1 });
      }
      kit.spawn({ kind: 'dust', life: 800, x: ROCK_X + 50 - bx, y: GROUND - 6 - by, vx: 50, scale0: 2, scale1: 4 });
      kit.spawn({ kind: 'dust', life: 800, x: ROCK_X - 10 - bx, y: GROUND - 6 - by, vx: -40, scale0: 2, scale1: 4 });
    }
    if (kit.once('oops', nq(7_100))) kit.sweat();

    const mouth: [number, number] | null =
      b.boom > 0.3 ? [0.3, 0.6] : b.blow > 0.3 ? [0.18, 0] : b.proud > 0.3 ? [0.25, 1] : b.oops > 0.3 ? [0.08, 0] : b.swing > 0.4 ? [0.5, 0.3] : b.ready > 0.3 || b.raise > 0.3 ? [0.05, 0.9] : null;
    return { mouth, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// The other one takes over.
// ─────────────────────────────────────────────────────────────────────────────

const INK_MS = 8_000;
const iq = (ms: number): number => ms / INK_MS;
const BEAT = 3_100;
const TAKEN = 3_800;
const FIGHT = 5_000;
const BACK = 5_420;
const MOUTH_AT = 5_650;
const SLAP = 6_200;
/** Where the little mouth opens: low on its left cheek. */
const CHEEK = { x: -18.6, y: 10.4 };

const INK = { hold: 0, doubt: 0, feed: 0, gulp: 0, sick: 0, still: 0, marks: 0, other: 0, fight: 0, pant: 0, cheek: 0, hit: 0, rub: 0, sigh: 0 };

function inkBeats(q: number): typeof INK {
  const ms = q * INK_MS;
  INK.hold = smoothstep(100, 400, ms) * (1 - smoothstep(1_800, 1_860, ms));
  INK.doubt = bell(ms, 350, 600, 1_250, 1_450);
  INK.feed = bell(ms, 1_450, 1_600, 1_850, 1_950);
  INK.gulp = bell(ms, 1_950, 2_050, 2_250, 2_400);
  INK.sick = bell(ms, 2_300, 2_450, 2_800, 2_950);
  INK.still = bell(ms, 2_900, 2_960, BEAT + 60, BEAT + 160);
  INK.marks = smoothstep(BEAT + 100, 3_700, ms) * (1 - smoothstep(BACK - 30, BACK, ms));
  INK.other = smoothstep(3_650, TAKEN, ms) * (1 - smoothstep(FIGHT, FIGHT + 80, ms));
  INK.fight = bell(ms, FIGHT, FIGHT + 60, BACK - 40, BACK);
  INK.pant = bell(ms, BACK, BACK + 60, MOUTH_AT + 100, MOUTH_AT + 250);
  INK.cheek = smoothstep(MOUTH_AT, MOUTH_AT + 140, ms) * (1 - smoothstep(SLAP, SLAP + 10, ms));
  INK.hit = bell(ms, SLAP, SLAP + 30, SLAP + 220, SLAP + 520);
  INK.rub = bell(ms, SLAP + 250, SLAP + 400, 7_300, 7_500);
  INK.sigh = bell(ms, 7_250, 7_400, 7_800, 7_980);
  return INK;
}

/** The camera, for the takeover: medium, then closer and closer on the face, out for the grin, in on the cheek. */
function inkView(ms: number): typeof VIEW {
  const push = smoothstep(1_400, 1_900, ms);
  VIEW.zoom = lerp(1.08, 1.38, push);
  VIEW.x = lerp(10, 0, push);
  VIEW.y = -4;
  // The stillness: an eased push right in on the eyes that overshoots a touch
  // and settles, and a small thump on the heartbeat.
  const tight = smoothstep(2_700, 3_340, ms);
  const over = 0.05 * bell(ms, 3_150, 3_300, 3_340, 3_600);
  VIEW.zoom = lerp(VIEW.zoom, 1.55 + over + 0.05 * bell(ms, BEAT, BEAT + 40, BEAT + 100, BEAT + 260), tight);
  VIEW.y = lerp(VIEW.y, -2, tight);
  // Taken: a cut out to a low, leaning shot of the whole of it, arms flung wide, creeping in.
  if (ms >= TAKEN) {
    VIEW.zoom = lerp(1.12, 1.3, smoothstep(TAKEN, FIGHT, ms));
    VIEW.x = 0;
    VIEW.y = -4;
  }
  // The fight back: in on the face.
  if (ms >= FIGHT) {
    VIEW.zoom = lerp(1.2, 1.3, smoothstep(FIGHT, BACK, ms));
    VIEW.x = 0;
    VIEW.y = -2;
  }
  // The mouth on its cheek: in on that side.
  if (ms >= MOUTH_AT - 100) {
    const on = smoothstep(MOUTH_AT - 100, MOUTH_AT + 150, ms);
    VIEW.zoom = lerp(VIEW.zoom, 1.5, on);
    VIEW.x = lerp(VIEW.x, -8, on);
    VIEW.y = lerp(VIEW.y, 4, on);
  }
  // After the slap: back out to a medium shot.
  if (ms >= SLAP + 300) {
    const out = smoothstep(SLAP + 300, SLAP + 700, ms);
    VIEW.zoom = lerp(VIEW.zoom, 1.05, out);
    VIEW.x = lerp(VIEW.x, 0, out);
    VIEW.y = lerp(VIEW.y, -4, out);
  }
  return VIEW;
}

/**
 * The other one takes over. It holds up a small, foul, shrivelled thing wrapped
 * in a paper seal; it does not want to. It does anyway: in it goes, a huge
 * gulp, a shuddering grimace. Right in on its eyes: stillness, a heartbeat,
 * and black ink markings creep out under its eyes, across its cheeks and brow
 * and down its sides; its eyes go red, a small second pair opens under them.
 * Cut wide: the world darkens, it flings its arms wide, chin up, a wicked grin,
 * cackling. Then it fights its way back, flickering between the two, and the
 * marks are gone; panting. A little grinning mouth opens on its cheek and
 * cackles at it. Its own hand slaps that cheek, hard. It rubs it, teary, and
 * sighs.
 */
const inkMarkedTransformation: SuperpowerDef = {
  title: 'Ink-Marked Transformation',
  costume: { head: 'oniHorns' },
  ms: INK_MS,
  pose(p, { q, e, k }) {
    const b = inkBeats(q);
    const ms = q * INK_MS;
    // It looks at the thing, and does not want to.
    blend(p, sad, b.doubt * k);
    p.gazeX = lerp(p.gazeX, 0.7, Math.max(b.hold, b.doubt) * (1 - b.feed) * k);
    p.gazeY = lerp(p.gazeY, -0.3, b.doubt * k);
    p.x -= 2 * b.doubt * k;
    p.rot -= 4 * b.doubt * k;
    // In it goes: eyes screwed shut.
    blend(p, squeeze, Math.max(b.feed * 0.7, b.gulp, b.sick) * k);
    p.y += 1.6 * b.feed * k;
    // The gulp: a bulge travels down it.
    p.pear += 0.32 * b.gulp * k;
    p.stretch += 0.08 * bell(ms, 1_950, 2_020, 2_100, 2_250) * k;
    // The grimace: shuddering.
    p.x += 0.9 * Math.sin(e / 20) * b.sick * k;
    p.stretch -= 0.07 * b.sick * k;
    // Stillness; eyes snap open, blank.
    blend(p, wide, b.still * k);
    p.gazeX = lerp(p.gazeX, 0, b.still * k);
    // The other one: half-lidded, brows down, chin up, head on one side.
    blend(p, fierce, b.other * k);
    blend(p, halfLid, b.other * 0.75 * k);
    p.gazeX = lerp(p.gazeX, 0.1, b.other * k);
    p.gazeY = lerp(p.gazeY, 0.25, b.other * k);
    p.rot += 9 * b.other * k;
    p.y -= 3 * b.other * k;
    p.stretch += 0.07 * b.other * k;
    // Cackling: a shake of the shoulders.
    p.y += 0.8 * Math.sin(e / 45) * bell(ms, 4_250, 4_350, 4_800, FIGHT) * k;
    p.blush *= 1 - b.other * k;
    // The fight back: shaking, eyes screwed shut, swinging between the two.
    blend(p, squeeze, b.fight * k);
    p.x += 1.4 * Math.sin(e / 16) * b.fight * k;
    // Itself again, panting; then a wary side-eye at its own cheek.
    blend(p, wide, Math.max(b.pant, b.cheek) * k);
    p.y += 0.7 * Math.sin(e / 70) * b.pant * k;
    p.gazeX = lerp(p.gazeX, -0.95, b.cheek * k);
    p.gazeY = lerp(p.gazeY, 0.5, b.cheek * k);
    // The slap knocks its head over the other way.
    p.rot += 18 * b.hit * k;
    p.x += 5 * b.hit * k;
    blend(p, squeeze, b.hit * k);
    // Rubbing the cheek, a little teary; then a sigh of relief.
    blend(p, sad, b.rub * k);
    p.blush = Math.max(p.blush, Math.max(b.hit, b.rub) * k);
    blend(p, happy, b.sigh * k);
    p.y += 1.4 * b.sigh * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = inkBeats(q);
    const ms = q * INK_MS;
    const view = inkView(ms);
    const tilt = 7 * smoothstep(TAKEN, TAKEN + 200, ms) * (1 - smoothstep(FIGHT, FIGHT + 100, ms));
    kit.camera(view.zoom, view.x, view.y, tilt);
    if (b.fight > 0.01) kit.shake(1.6 * b.fight);

    // The thing, held up, then into the mouth.
    if (b.hold > 0.01) {
      const toMouth = smoothstep(1_450, 1_800, ms);
      const x = lerp(24, 3, toMouth);
      const y = lerp(-4, 11, toMouth);
      const shiver = 4 * Math.sin(e / 40) * b.doubt;
      kit.put('p25Lump', x, y, lerp(-24, -160, toMouth) + shiver, 1.6);
      kit.front('hand', x + 2, y + 6, 0, 1, 1);
    } else if (ms < 3_000) {
      kit.front('hand', lerp(5, 22, smoothstep(1_800, 2_100, ms)), lerp(17, 14, smoothstep(1_800, 2_100, ms)), 0, 1, 1);
    }
    if (kit.once('ugh', iq(650))) kit.shout('うっ…', 34, -32, 8, 'fxPurple', 0.95, 800);
    if (kit.once('drip', iq(900))) kit.sweat();
    if (kit.once('gulp', iq(2_050))) {
      kit.shout('ゴクンッ', -34, -30, -8, 'paper', 1.15, 800);
      kit.spawn({ kind: 'puff', life: 500, x: 0, y: 18, vy: 8, scale0: 0.6, scale1: 1 });
    }
    if (b.sick > 0.2) kit.tint('fxPurple', 0.2 * b.sick);

    // A heartbeat in the stillness.
    if (kit.once('beat', iq(BEAT))) {
      kit.jolt(2);
      kit.shout('ドクンッ', 24, -26, 8, 'fxRed', 1, 800);
    }
    kit.grow(1 + 0.05 * bell(ms, BEAT, BEAT + 40, BEAT + 100, BEAT + 220));

    // The world goes dark round it while the other one is out.
    const dark = smoothstep(3_600, TAKEN, ms) * (1 - smoothstep(FIGHT + 200, BACK, ms));
    if (dark > 0.01) {
      kit.back('veilDark', 0, -30, 0, 0.75, 0.6 * dark);
      kit.back('p25DarkAura', 0, -4, 0, 1 + 0.04 * Math.sin(e / 90), dark * (Math.floor(e / 80) % 2 === 0 ? 1 : 0.85));
    }

    // The marks creep out: under the eyes, then brow and cheeks, then down its sides.
    // While it fights back they flicker on and off.
    const flicker = b.fight > 0.3 && Math.floor(e / 70) % 2 === 0 ? 0 : 1;
    const o = b.marks * flicker;
    const at = eyesMid(kit);
    if (o > 0.01) {
      const rot = kit.body.rot;
      const a = smoothstep(BEAT + 100, 3_350, ms);
      const full = smoothstep(3_350, 3_550, ms);
      const all = smoothstep(3_500, 3_700, ms);
      const face = all > 0.5 ? 'p25MarksC' : full > 0.5 ? 'p25MarksB' : 'p25MarksA';
      kit.front(face, at.x, at.y + 2.5, rot, 1, o * Math.max(a, full, all));
      if (all > 0.01) kit.front('p25MarksBody', 0, 0, rot, 1, o * all);
      // A second, smaller pair of eyes under its own: shut, then open.
      const open = ms > 3_650;
      const r = rot * DEG;
      for (const eye of kit.body.eyes) {
        const ux = eye.x - Math.sin(r) * 12.5;
        const uy = eye.y + Math.cos(r) * 12.5;
        kit.front(open ? 'p25UnderOpen' : 'p25UnderShut', ux, uy, rot, 1, o * smoothstep(3_150, 3_400, ms));
      }
      if (ms > 3_550) kit.eyes('fxRed');
    }
    
    if (kit.once('rumble', iq(TAKEN + 50))) {
      kit.jolt(3);
      kit.shout('ゴゴゴゴ', 22, -50, 8, 'fxRed', 1.25, 1_500);
    }
    if (kit.once('cackle', iq(4_300))) kit.shout('ケヒッ', -44, -44, -8, 'fxRed', 1.4, 900);
    if (kit.once('cackle2', iq(4_650))) kit.shout('ケヒヒヒ', 38, -24, 8, 'fxRed', 1.1, 700);

    // Arms flung wide while the other one gloats; clutching its head while it fights back.
    if (ms >= 3_000 && ms < SLAP - 140) {
      const spread = smoothstep(3_650, TAKEN + 100, ms) * (1 - smoothstep(FIGHT, FIGHT + 90, ms));
      const clutch = b.fight;
      const lx = lerp(lerp(-24, -40, spread), -22, clutch);
      const ly = lerp(lerp(14, -6, spread), -16, clutch);
      kit.front('hand', lx, ly + 1.5 * Math.sin(e / 45) * spread, 0, 1.1, 1);
      kit.front('hand', -lx, ly - 1.5 * Math.sin(e / 45) * spread, 0, 1.1, 1);
      // The marks reach its wrists too.
      const bands = o * smoothstep(3_550, 3_750, ms);
      if (bands > 0.01) {
        kit.front('p25HandBands', lx, ly + 1.5 * Math.sin(e / 45) * spread, 0, 1.1, bands);
        kit.front('p25HandBands', -lx, ly - 1.5 * Math.sin(e / 45) * spread, 0, 1.1, bands);
      }
    }
    // The other one's grin, wide and full of teeth; flung open as it cackles.
    const grinning = b.other * flicker;
    if (grinning > 0.05) {
      const r = kit.body.rot * DEG;
      const cackle = bell(ms, 4_250, 4_350, 4_800, FIGHT) > 0.3 && Math.floor(e / 90) % 2 === 0;
      kit.front(cackle ? 'p25GrinB' : 'p25GrinA', at.x - Math.sin(r) * 17.5, at.y + Math.cos(r) * 17.5, kit.body.rot, 1.02 * (0.7 + 0.3 * grinning), 1);
    }
    if (kit.once('gasp', iq(BACK + 40))) {
      kit.shout('はぁっ', 34, -30, 8, 'paper', 1, 700);
      kit.sweat();
    }

    // A little mouth opens on its cheek and cackles at it.
    if (b.cheek > 0.01) {
      const chatter = 1 + 0.14 * Math.abs(Math.sin(e / 42));
      kit.front('p25CheekMouth', CHEEK.x, CHEEK.y, kit.body.rot - 16, 0.82 * b.cheek, 1, chatter);
      // And a small red eye above it, leering.
      kit.front('p25UnderOpen', CHEEK.x - 1.6, CHEEK.y - 9.4, kit.body.rot - 16, 0.7 * b.cheek, 1);
    }
    if (kit.once('cheekLaugh', iq(MOUTH_AT + 150))) kit.shout('ケヒヒ', -42, 0, -12, 'fxRed', 0.9, 600);

    // Its own hand flies in and slaps that cheek; then rubs it.
    if (ms > SLAP - 140 && ms < 7_500) {
      // Drawn exactly: back, then in flat against the cheek in a tenth of a second.
      const wind = smoothstep(SLAP - 140, SLAP - 100, ms);
      const swing = smoothstep(SLAP - 90, SLAP, ms);
      const recoil = 3 * springAt((ms - SLAP) / 1_000, 5, 9) * smoothstep(SLAP, SLAP + 10, ms);
      const rub = b.rub;
      const x = ms < SLAP ? lerp(lerp(-24, -46, wind), CHEEK.x - 4, swing) : CHEEK.x - 4 - recoil + 2 * Math.sin(e / 60) * rub;
      const y = ms < SLAP ? lerp(lerp(14, 6, wind), CHEEK.y, swing) : CHEEK.y + 1.5 * Math.cos(e / 60) * rub;
      if (ms < SLAP) kit.front('p25SlapSmear', x + 8, y, 0, 1, swing * (1 - swing) * 4);
      kit.front('hand', x, y, 0, 1.15, 1);
      // The other hand drifts back down to its side.
      kit.front('hand', 24, 14, 0, 1, 1);
    }
    kit.flash(0.7 * bell(ms, SLAP, SLAP + 8, SLAP + 40, SLAP + 70));
    if (kit.once('slap', iq(SLAP))) {
      kit.jolt(5);
      kit.shout('バチンッ!!', -40, -34, -12, 'paper', 1.5, 900);
      kit.spawn({ kind: 'p25ClapLines', life: 200, x: CHEEK.x - 4, y: CHEEK.y, scale0: 0.6, scale1: 1.4 });
      for (let i = 0; i < 3; i++) {
        kit.spawn({ kind: 'dizzyStar', life: 900, x: -8 + 12 * i, y: -32, vx: 14 * (i - 1), vy: -12, scale0: 0.9, scale1: 0.6, spin: 220 });
      }
    }
    if (kit.once('tear', iq(SLAP + 600))) kit.tear();
    if (kit.once('phew', iq(7_350))) kit.shout('ふぅ…', 30, -32, 8, 'paper', 1, 800);

    const mouth: [number, number] | null =
      b.feed > 0.5 && ms < 1_800 ? [0.6, 0] : b.gulp > 0.3 ? [0, 0] : b.sick > 0.3 ? [0.14, 0] : b.other > 0.3 ? null : b.fight > 0.3 ? [0.2, 0] : b.pant > 0.3 ? [0.35, 0] : b.cheek > 0.3 ? [0.22, 0] : b.hit > 0.3 ? [0.3, 0] : b.rub > 0.3 ? [0.14, 0] : b.sigh > 0.3 ? [0.08, 0.7] : null;
    return { mouth, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// A face peeled off again and again, and a giant folding blade.
// ─────────────────────────────────────────────────────────────────────────────

const MASK_MS = 7_800;
const mq = (ms: number): number => ms / MASK_MS;
/** Each peel: the hand reaches the edge of the face, then rips it off. */
const PEELS = [1_250, 2_650, 4_000] as const;
const PEEL_MS = 130;
const FACES = ['p25MaskA', 'p25MaskB', 'p25MaskC'] as const;
const HATS = ['hardhat', 'cap', 'topHat'] as const;
const PEEL_NAMES = ['peel0', 'peel1', 'peel2'] as const;
/** The tool comes out, then each fold-out piece is flicked open. */
const FLICK = 5_100;
const SAW = 5_650;
const SPOON = 6_250;
const FOLD = 6_900;
/** Where the tool's pivot is held: up and to its right. */
const TOOL = { x: 36, y: -36 };
const TOOL_S = 1.05;

/** How many faces it has peeled off. */
function peeledBy(ms: number): number {
  let n = 0;
  for (let i = 0; i < PEELS.length; i++) if (ms >= (PEELS[i] ?? 0) + PEEL_MS) n = i + 1;
  return n;
}

const MASKB = { grab: 0, gruff: 0, cool: 0, gent: 0, grin: 0, draw: 0, show: 0, spoon: 0 };

function maskBeats(q: number): typeof MASKB {
  const ms = q * MASK_MS;
  let grab = 0;
  for (let i = 0; i < PEELS.length; i++) {
    const at = PEELS[i] ?? 0;
    grab = Math.max(grab, bell(ms, at - 300, at - 120, at + PEEL_MS, at + PEEL_MS + 140));
  }
  MASKB.grab = grab;
  MASKB.gruff = bell(ms, 50, 250, 1_000, 1_200);
  MASKB.cool = bell(ms, 1_450, 1_600, 2_400, 2_550);
  MASKB.gent = bell(ms, 2_850, 3_000, 3_750, 3_900);
  MASKB.grin = smoothstep(4_150, 4_300, ms) * (1 - smoothstep(7_400, 7_700, ms));
  MASKB.draw = smoothstep(4_500, 4_900, ms) * (1 - smoothstep(FOLD + 200, FOLD + 500, ms));
  MASKB.show = bell(ms, FLICK, FLICK + 40, SPOON - 100, SPOON);
  MASKB.spoon = bell(ms, SPOON, SPOON + 60, FOLD - 100, FOLD + 100);
  return MASKB;
}

/** The camera, for the disguises: close on the face for the peels, wide for the tool, a gentle push on the spoon. */
function maskView(ms: number): typeof VIEW {
  VIEW.zoom = lerp(1.12, 1.3, smoothstep(600, 1_100, ms));
  VIEW.x = 0;
  VIEW.y = 0;
  // A little snap in on each rip.
  for (let i = 0; i < PEELS.length; i++) {
    const at = PEELS[i] ?? 0;
    VIEW.zoom += 0.08 * bell(ms, at, at + 40, at + 150, at + 420);
  }
  // A slow pull out wide for the tool, centred between it and the tool.
  const out = smoothstep(4_150, 4_850, ms);
  VIEW.zoom = lerp(VIEW.zoom, 0.72, out);
  VIEW.x = lerp(VIEW.x, 18, out);
  // A gentle push in as the spoon pops out, still with all of it in frame.
  const spoon = smoothstep(SPOON, SPOON + 500, ms);
  VIEW.zoom = lerp(VIEW.zoom, 0.86, spoon);
  VIEW.x = lerp(VIEW.x, 16, spoon);
  // Folded away: back to a medium shot, centred on it.
  const home = smoothstep(FOLD - 100, FOLD + 600, ms);
  VIEW.zoom = lerp(VIEW.zoom, 1, home);
  VIEW.x = lerp(VIEW.x, 0, home);
  return VIEW;
}

/**
 * The master of disguise. It starts as someone else: a gruff old workman in a
 * hard hat, all brows and moustache. A hand to the edge of its face, and it
 * rips the whole face off and flings it away, hat and all: underneath, a cool
 * customer in a cap and dark glasses. Rip: a gentleman in a top hat and
 * monocle. Rip: itself, eyes shut in a wide, easy grin, the faces lying in a
 * heap at its feet. It hauls out a great black folding tool, flicks a huge
 * blade up out of it with a snap, then a long saw; grinning, it flicks the
 * next one, and out pops a little spoon. Sheepish, it folds it all away.
 */
const rapidFaceSwap: SuperpowerDef = {
  title: 'Rapid Face Swap',
  costume: { body: 'trenchCoat' },
  ms: MASK_MS,
  pose(p, { q, e, k }) {
    const b = maskBeats(q);
    const ms = q * MASK_MS;
    // Each disguise has its own carriage: hunched and gruff; leaning back, cool; tall and stiff.
    p.y += 1.4 * b.gruff * k;
    p.stretch -= 0.05 * b.gruff * k;
    p.rot -= 7 * b.cool * k;
    p.x += 0.9 * Math.sin(e / 260) * b.cool * k;
    p.stretch += 0.07 * b.gent * k;
    p.rot += 3 * b.gent * k;
    // Peeling: a lean into the pull, a jerk as it comes away.
    p.rot += 5 * b.grab * k;
    for (let i = 0; i < PEELS.length; i++) {
      const at = PEELS[i] ?? 0;
      p.rot -= 6 * bell(ms, at, at + 40, at + 100, at + 260) * k;
    }
    // Itself at last: eyes shut in a wide, easy grin, head on one side.
    blend(p, happy, b.grin * (1 - b.spoon * 0.7) * k);
    p.rot += 5 * b.grin * (1 - b.draw) * k;
    p.y -= 2 * bell(ms, 4_150, 4_250, 4_450, 4_650) * k;
    // The blade: a gleeful little hop as it opens.
    p.y -= 2.6 * bell(ms, FLICK + 100, FLICK + 150, FLICK + 250, FLICK + 450) * k;
    p.y -= 1.6 * bell(ms, SAW + 100, SAW + 150, SAW + 250, SAW + 400) * k;
    // The spoon: eyes open, looking up at it, a little lost.
    blend(p, round, b.spoon * 0.8 * k);
    p.gazeX = lerp(p.gazeX, 0.7, b.spoon * k);
    p.gazeY = lerp(p.gazeY, -0.8, b.spoon * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = maskBeats(q);
    const ms = q * MASK_MS;
    const n = peeledBy(ms);
    const by = kit.body.y;
    const view = maskView(ms);
    kit.camera(view.zoom, view.x);
    const at = eyesMid(kit);
    // The face's hinge: its left edge, so it turns over like a page.
    const hingeX = at.x - 22;
    const faceY = at.y + 2.5;

    // The face on top being ripped off, and the one already there under it.
    const under = FACES[n + 1];
    const top = FACES[n];
    const peelAt = PEELS[n] ?? 0;
    const turn = n < PEELS.length ? clamp((ms - peelAt) / PEEL_MS, 0, 1) : 0;
    if (top) {
      if (turn > 0 && under) kit.front(under, hingeX, faceY, 0, 1, 1);
      const sx = 1 - 1.6 * turn;
      kit.front(sx >= 0 ? top : 'p25MaskBack', hingeX - 4 * turn, faceY - 6 * turn, -10 * turn, 1, 1, sx >= 0 ? Math.max(0.02, sx) : sx);
    }
    // The hand at the face's right edge, then ripping it over and away to the left.
    if (b.grab > 0.01 && n < PEELS.length) {
      const reach = smoothstep(peelAt - 300, peelAt - 120, ms);
      const sx = 1 - 1.6 * turn;
      const x = lerp(30, hingeX + 44 * sx + 2, reach);
      const y = lerp(14, faceY - 2 - 6 * turn, reach);
      kit.front('hand', x, y, 0, 1.05, 1);
    }
    for (let i = 0; i < PEELS.length; i++) {
      const start = PEELS[i] ?? 0;
      if (!kit.once(PEEL_NAMES[i] ?? 'peel', mq(start + PEEL_MS))) continue;
      kit.shout('ベリッ', -30 + 4 * i, -36 - 4 * i, -10, 'paper', 1.1 + 0.1 * i, 600);
      // The face flies off over its shoulder, tumbling, and lands on the ground.
      // Face side out, so it reads as the disguise thrown away; it fades where it lands.
      kit.spawn({ kind: FACES[i] ?? 'p25MaskFly', life: 1_500, x: at.x - 30, y: faceY - 6, vx: -120 - 20 * i, vy: -190, gravity: 640, floor: GROUND - by - 12, bounce: 0.3, scale0: 0.8, scale1: 0.6, rot0: -10, spin: -480 });
      // And the hat goes with it.
      const hat = HATS[i];
      // Kept upright so its brim lands on the ground (its drawing sits above its origin).
      if (hat) kit.spawn({ kind: hat, life: 1_300, x: 2, y: 0, vx: 70 + 10 * i, vy: -200, gravity: 640, floor: GROUND - by + 14, bounce: 0.3, scale0: 1, scale1: 0.85 });
      kit.spawn({ kind: 'puff', life: 400, x: at.x - 20, y: faceY, vx: -30, scale0: 0.8, scale1: 1.4 });
    }
    // A glint off the dark glasses; a glint off the monocle.
    if (kit.once('shades', mq(1_750))) kit.spawn({ kind: 'glint', life: 500, x: at.x + 8, y: at.y - 6, scale0: 0.5, scale1: 1.5, spin: 120 });
    if (kit.once('mono', mq(3_150))) kit.spawn({ kind: 'glint', life: 500, x: at.x + 12, y: at.y - 6, scale0: 0.5, scale1: 1.5, spin: -120 });
    if (kit.once('grumble', mq(500))) kit.shout('むぅ', 30, -36, 8, 'paper', 0.9, 700);
    if (kit.once('hmm', mq(3_250))) kit.shout('ふむ', 30, -38, 8, 'paper', 0.9, 700);
    // Itself: a big easy grin.
    if (kit.once('beam', mq(4_250))) {
      kit.shout('ニコッ', 32, -36, 8, 'fxPink', 1.15, 900);
      kit.spawn({ kind: 'glint', life: 500, x: 24, y: -20, scale0: 0.5, scale1: 1.3, spin: 160 });
    }

    // The giant folding tool: hauled out, flicked open piece by piece, folded away.
    if (b.draw > 0.01) {
      const px = TOOL.x;
      const py = TOOL.y;
      const open = smoothstep(FLICK, FLICK + 110, ms) * (1 - smoothstep(FOLD, FOLD + 160, ms));
      const sawOut = smoothstep(SAW, SAW + 110, ms) * (1 - smoothstep(FOLD + 60, FOLD + 220, ms));
      const spoonOut = smoothstep(SPOON, SPOON + 90, ms) * (1 - smoothstep(FOLD + 120, FOLD + 260, ms));
      // Each piece swings from folded along the handle (pointing down) round the right side to up.
      const wobble = 3 * Math.sin(e / 150) * b.show;
      // Folded, the long blade lies tucked inside the handle; it reaches its full length as it swings out.
      kit.put('p25ToolBlade', px, py, lerp(90, -88, open) + wobble, TOOL_S, 1, lerp(0.62, 1, smoothstep(0, 0.5, open)));
      if (sawOut > 0.01) kit.put('p25ToolSaw', px, py, lerp(90, -40, sawOut) + wobble, TOOL_S);
      if (spoonOut > 0.01) kit.put('p25ToolSpoon', px, py, lerp(90, 0, spoonOut), TOOL_S * 1.2);
      kit.put('p25ToolBody', px, py, -90, TOOL_S);
      kit.front('hand', px, py + 34, 0, 1.1, 1);
      // The sweep of the blade as it flicks open.
      const sweep = bell(ms, FLICK, FLICK + 30, FLICK + 110, FLICK + 220);
      if (sweep > 0.01) kit.front('p25BladeArc', px, py, 0, TOOL_S, sweep);
    }
    kit.flash(0.3 * bell(ms, FLICK + 100, FLICK + 110, FLICK + 140, FLICK + 180));
    if (kit.once('flick', mq(FLICK + 110))) {
      kit.jolt(3);
      kit.shout('ジャキンッ', -44, -70, -10, 'fxCyan', 2, 900);
      kit.spawn({ kind: 'glint', life: 600, x: TOOL.x + 4, y: TOOL.y - 86, scale0: 0.8, scale1: 2.4, spin: 160 });
    }
    if (kit.once('saw', mq(SAW + 110))) {
      kit.jolt(2);
      kit.shout('ジャキッ', 74, -78, 10, 'fxCyan', 1.6, 700);
    }
    if (kit.once('spoon', mq(SPOON + 90))) kit.shout('ポンッ', TOOL.x + 26, TOOL.y - 16, 10, 'paper', 0.8, 700);
    if (kit.once('sheepish', mq(SPOON + 450))) kit.sweat();
    if (kit.once('fold', mq(FOLD + 150))) kit.shout('パチン', 60, -50, 8, 'paper', 1.3, 600);

    const hat = n < HATS.length ? HATS[n] : null;
    const mouth: [number, number] | null = n >= 3 ? (b.spoon > 0.3 ? [0.14, 0.2] : [0.25, 1]) : null;
    return { mouth, head: hat ?? null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// A bullet caught with chopsticks, without looking up from the noodles.
// ─────────────────────────────────────────────────────────────────────────────

const CHOP_MS = 8_000;
const cq = (ms: number): number => ms / CHOP_MS;
const BOWL = { x: -12, y: 17 };
const TRAY_X = 44;
/** Where the shot comes from: far off to the right. */
const GUN_X = 164;
const SHOT = 2_200;
/** The cut wide, a beat before the shot, so the gun is seen aimed. */
const GUN_IN = 1_850;
const CATCH = 3_900;
/** Where the bullet is caught: off to its right, at head height. */
const CATCH_AT = { x: 42, y: -10 };
const DROP = 5_450;
const STICK_LEN = 23;

/** Where the chopsticks are held this frame, their angle, and which way they point. */
const GRIP = { x: 0, y: 0, rot: 0, sx: -1 };
const DIP = { x: 12, y: 8, rot: -30 };
const LIFT = { x: 21, y: 3, rot: -24 };
const TIP = { x: 0, y: 0 };

/** One mouthful from `from`: dip into the bowl, then back up to the mouth. */
function eatGrip(ms: number, from: number): void {
  const down = bell(ms, from, from + 160, from + 320, from + 460);
  GRIP.x = lerp(LIFT.x, DIP.x, down);
  GRIP.y = lerp(LIFT.y, DIP.y, down);
  GRIP.rot = lerp(LIFT.rot, DIP.rot, down);
  GRIP.sx = -1;
}

/** Where the tips of the chopsticks are, from where they are held. */
function tips(): typeof TIP {
  const r = GRIP.rot * DEG;
  TIP.x = GRIP.x + Math.cos(r) * STICK_LEN * GRIP.sx;
  TIP.y = GRIP.y + Math.sin(r) * STICK_LEN * GRIP.sx;
  return TIP;
}

/** Where the bullet is while time crawls: from the gun to the catch, slowly. */
const bulletX = (ms: number): number => lerp(GUN_X - 8, CATCH_AT.x + 3, clamp((ms - SHOT - 40) / (CATCH - SHOT - 40), 0, 1));

const CHOP = { eat: 0, slow: 0, caught: 0, look: 0, drop: 0, back: 0, fog: 0 };

function chopBeats(q: number): typeof CHOP {
  const ms = q * CHOP_MS;
  CHOP.eat = smoothstep(100, 400, ms);
  CHOP.slow = bell(ms, SHOT + 60, SHOT + 250, CATCH - 30, CATCH + 20);
  CHOP.caught = smoothstep(CATCH, CATCH + 20, ms) * (1 - smoothstep(DROP, DROP + 40, ms));
  CHOP.look = bell(ms, 4_400, 4_600, 5_050, 5_200);
  CHOP.drop = bell(ms, 5_150, 5_300, 5_650, 5_850);
  CHOP.back = smoothstep(5_900, 6_100, ms);
  CHOP.fog = bell(ms, 6_700, 6_850, 7_500, 7_800);
  return CHOP;
}

/** The camera for the chopsticks: medium, a cut wide for the shot, tracking the bullet, close on the catch. */
function chopView(ms: number): typeof VIEW {
  VIEW.y = 0;
  if (ms < GUN_IN) {
    // Medium on it, eating.
    VIEW.zoom = 1.1;
    VIEW.x = 6;
  } else if (ms < BULLET_IN) {
    // A hard cut wide: it, eating, and a gun poking out far across the room; then the flash.
    VIEW.zoom = 0.5;
    VIEW.x = 80;
  } else if (ms < CATCH) {
    // A hard cut in beside the bullet, panning with it as it crawls through the
    // air, until the frame settles with it and the bullet both in it.
    VIEW.zoom = 1.05;
    VIEW.x = Math.max(CATCH_VIEW_X, bulletX(ms) - 8);
  } else {
    // The catch, held in frame; a gentle push in while it considers the bullet,
    // easing back over to the ashtray, then home to the noodles.
    VIEW.zoom = 1.05 + 0.12 * smoothstep(CATCH + 100, 4_700, ms) * (1 - smoothstep(5_000, 5_400, ms));
    VIEW.x = lerp(lerp(CATCH_VIEW_X, 16, smoothstep(4_300, 4_700, ms)), 22, smoothstep(5_000, 5_400, ms));
    VIEW.x = lerp(VIEW.x, 6, smoothstep(5_950, 6_500, ms));
    VIEW.zoom = lerp(VIEW.zoom, 1.1, smoothstep(5_950, 6_500, ms));
  }
  return VIEW;
}
/** The cut in beside the bullet, and where the camera rests for the catch: it and the bullet both in frame. */
const BULLET_IN = 2_550;
const CATCH_VIEW_X = 18;

/**
 * Chopsticks. Round glasses glaring blank, it eats its noodles calmly: dip,
 * lift, slurp. A shot cracks far across the room and time slows to a crawl:
 * the bullet creeps through the air, rippling it, while it chews and never
 * looks up. At the last instant the chopsticks flick out and pluck the bullet
 * from the air, still without a glance. It brings the bullet up to its
 * glasses and considers it, like a morsel it did not order; drops it into the
 * ashtray beside it with a clink; and goes back to its noodles, glasses
 * fogging up in the steam.
 */
const chopstickBulletCatch: SuperpowerDef = {
  title: 'Chopstick Bullet Catch',
  costume: { body: 'leatherJacket' },
  ms: CHOP_MS,
  pose(p, { q, e, k }) {
    const b = chopBeats(q);
    const ms = q * CHOP_MS;
    // Calm, unhurried, eyes on the bowl the whole time.
    blend(p, halfLid, b.eat * (1 - b.look) * k);
    p.gazeX = lerp(p.gazeX, -0.35, b.eat * (1 - b.look) * (1 - b.drop) * k);
    p.gazeY = lerp(p.gazeY, 0.6, b.eat * (1 - b.look) * (1 - b.drop) * k);
    // Chewing: a slow bob, slower still while time crawls.
    const chew = Math.sin(e / (b.slow > 0.5 ? 380 : 120));
    p.y += 0.5 * chew * b.eat * k;
    // The catch: the faintest lean, nothing more.
    p.x += 1.6 * bell(ms, CATCH - 70, CATCH, CATCH + 120, CATCH + 400) * k;
    // Considering it: eyes on the bullet, a small tilt.
    p.gazeX = lerp(p.gazeX, 0.15, b.look * k);
    p.gazeY = lerp(p.gazeY, -0.2, b.look * k);
    p.rot += 6 * b.look * k;
    // Dropping it in the tray: a glance across and down.
    p.gazeX = lerp(p.gazeX, 0.9, b.drop * k);
    p.gazeY = lerp(p.gazeY, 0.7, b.drop * k);
    // Back to the noodles, content.
    blend(p, happy, b.fog * k);
    p.blush = Math.max(p.blush, 0.5 * b.fog * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = chopBeats(q);
    const ms = q * CHOP_MS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const view = chopView(ms);
    kit.camera(view.zoom, view.x);
    // Two hard cuts: out to the gun across the room, and in beside the bullet.
    if (kit.once('gunCut', cq(GUN_IN))) kit.cut();
    if (kit.once('bulletCut', cq(BULLET_IN))) kit.cut();
    const end = 1 - smoothstep(7_500, 7_900, ms);
    kit.back('p25Ground', 60 - bx, GROUND - by, 0, 1, end);

    // Time slows: a grey hush over the world.
    if (b.slow > 0.01) {
      kit.back('p25Hush', 90 - bx, -36 - by, 0, 1, 0.75 * b.slow);
      kit.tint('fxGrey', 0.14 * b.slow);
    }

    // Glasses, glaring blank except while it looks at the bullet.
    const at = eyesMid(kit);
    kit.front(b.look > 0.4 ? 'roundSpecs' : 'roundSpecsGlare', at.x, at.y, kit.body.rot, 1, 1);

    // The bowl in one hand, steaming; slow curls while time crawls.
    kit.put('bowl', BOWL.x, BOWL.y, 0, 1);
    kit.front('hand', BOWL.x - 15, BOWL.y + 2, 0, 1, 1);
    if (kit.every(b.slow > 0.5 ? 1_000 : 420, 'steam')) {
      kit.spawn({ kind: 'steamCurl', life: b.slow > 0.5 ? 2_400 : 1_100, x: BOWL.x - 4 + 8 * kit.random(), y: BOWL.y - 8, vy: b.slow > 0.5 ? -3 : -12, scale0: 0.7, scale1: 1.2 });
    }
    // The ashtray on the ground to its right.
    kit.front('p25Ashtray', TRAY_X - bx, GROUND - by, 0, 1.1 * end, 1);

    // The chopsticks: eating, then the flick and the catch, the look, the drop, eating again.
    let kind: 'p25SticksOpen' | 'p25SticksNoodle' | 'p25SticksShut' = 'p25SticksOpen';
    let held = false;
    if (ms < CATCH - 70) {
      // Mouthfuls before the catch; the last one hangs in slow time.
      const from = ms < 1_300 ? 300 : ms < 2_500 ? 1_400 : 2_700;
      eatGrip(ms, from);
      const long = from === 2_700 ? 1_100 : 700;
      kind = ms > from + 320 && ms < from + long ? 'p25SticksNoodle' : 'p25SticksOpen';
    } else if (ms < CATCH) {
      // The flick out: from the mouth to the bullet in a blink.
      const u = smoothstep(CATCH - 70, CATCH, ms);
      GRIP.x = lerp(LIFT.x, CATCH_AT.x - STICK_LEN, u);
      GRIP.y = lerp(LIFT.y, CATCH_AT.y, u);
      GRIP.rot = lerp(LIFT.rot, 0, u);
      GRIP.sx = u > 0.5 ? 1 : -1;
    } else if (ms < 5_150) {
      // Held out where it was caught, then brought up before the glasses.
      const u = smoothstep(4_400, 4_650, ms);
      GRIP.x = lerp(CATCH_AT.x - STICK_LEN, 32, u);
      GRIP.y = lerp(CATCH_AT.y, at.y + 2, u);
      GRIP.rot = lerp(0, 0, u);
      GRIP.sx = u > 0.5 ? -1 : 1;
      kind = 'p25SticksShut';
      held = true;
    } else if (ms < 5_900) {
      // Over the ashtray, and let go.
      const u = smoothstep(5_150, 5_400, ms);
      GRIP.x = lerp(32, TRAY_X - 18, u);
      GRIP.y = lerp(at.y + 2, 4, u);
      GRIP.rot = lerp(0, 45, u);
      GRIP.sx = u > 0.5 ? 1 : -1;
      held = ms < DROP;
      kind = held ? 'p25SticksShut' : 'p25SticksOpen';
    } else {
      eatGrip(ms, 6_100);
      kind = ms > 6_420 && ms < 7_200 ? 'p25SticksNoodle' : 'p25SticksOpen';
    }
    kit.put(kind, GRIP.x, GRIP.y, GRIP.rot, 1, 1, GRIP.sx);
    // The hand on the sticks is drawn exactly, so it keeps up with the flick.
    kit.front('hand', GRIP.x, GRIP.y + 1, 0, 1, 1);
    // The smear of the flick.
    const flick = bell(ms, CATCH - 60, CATCH - 30, CATCH, CATCH + 60);
    if (flick > 0.01) kit.front('p25FlickSmear', CATCH_AT.x - 14, CATCH_AT.y + 6, -20, 1, flick);

    // Slurps.
    if (kit.once('slurp0', cq(700))) kit.shout('ズルッ', -34, -32, -8, 'paper', 0.9, 600);
    if (kit.once('slurp1', cq(1_800))) kit.shout('ズルズル', -36, -32, -8, 'paper', 0.9, 700);

    // The gun, far off to the right: it slides in, aims, kicks on the shot.
    if (ms > GUN_IN - 50 && ms < 2_700) {
      const slide = 24 * (1 - smoothstep(GUN_IN - 50, GUN_IN + 200, ms));
      const kick = ms > SHOT ? 10 * springAt((ms - SHOT) / 1_000, 4, 9) : 0;
      kit.front('p25Gun', GUN_X + slide - bx, CATCH_AT.y - by, -kick, 1.6, 1);
    }
    // The shot.
    if (kit.once('shot', cq(SHOT))) {
      kit.jolt(1.5);
      kit.spawn({ kind: 'muzzleFlash', life: 240, x: GUN_X + 6 - bx, y: CATCH_AT.y - by, scale0: 2.6, scale1: 3.4 });
      kit.spawn({ kind: 'smokePuff', life: 900, x: GUN_X + 10 - bx, y: CATCH_AT.y - 4 - by, vx: 10, vy: -10, scale0: 1, scale1: 2.2 });
      kit.shout('パンッ', GUN_X - 30 - bx, -60, 10, 'fxOrange', 2.8, 700);
    }
    // The bullet crawling through the air, rippling it.
    if (ms > SHOT + 40 && ms < CATCH) {
      const x = bulletX(ms) - bx;
      kit.front('p25Wake', x, CATCH_AT.y - by, 0, 1, b.slow);
      kit.front('p25Bullet', x, CATCH_AT.y - by, 0, 1.3, 1);
      if (kit.every(220)) kit.spawn({ kind: 'p25AirRing', life: 1_400, x: x + 8, y: CATCH_AT.y - by, scale0: 0.6, scale1: 1.8 });
    }
    if (kit.once('slow', cq(2_700))) kit.shout('ヒュ…ゥ…', 50, -30, 6, 'fxWhite', 0.9, 1_100);

    // The catch: a soft click; the bullet held at the tips.
    if (held) {
      const tip = tips();
      kit.front('p25Bullet', tip.x + 2.5 * GRIP.sx, tip.y, GRIP.rot + (GRIP.sx > 0 ? 0 : 180), 1, 1);
    }
    kit.flash(0.2 * bell(ms, CATCH, CATCH + 10, CATCH + 30, CATCH + 60));
    if (kit.once('catch', cq(CATCH))) {
      kit.shout('パシッ', 24, -30, 8, 'paper', 1.2, 800);
      kit.spawn({ kind: 'glint', life: 300, x: CATCH_AT.x, y: CATCH_AT.y, scale0: 0.5, scale1: 1.1, spin: 200 });
    }
    if (kit.once('hmm', cq(4_700))) kit.shout('…', 30, -30, 0, 'paper', 1.1, 800);

    // Let go over the ashtray: it drops in with a clink and stays there.
    if (ms > DROP) {
      tossAt((ms - DROP) / 1_000, { x: TRAY_X - 2, y: 14, vx: 0, vy: 0, gravity: 700, floor: GROUND - 7, bounce: 0.35, spin: 400 }, FLIGHT);
      kit.front('p25Bullet', FLIGHT.x - bx, FLIGHT.y - by, FLIGHT.resting ? 160 : 160 + FLIGHT.rot, 1, end);
    }
    if (kit.once('clink', cq(DROP + 150))) {
      kit.shout('カラン', TRAY_X + 6 - bx, -10, 10, 'fxCyan', 1, 800);
      kit.spawn({ kind: 'glint', life: 300, x: TRAY_X - bx, y: GROUND - 10 - by, scale0: 0.4, scale1: 1, spin: 120 });
    }
    // Back to it, glasses fogged.
    if (kit.once('slurp2', cq(6_500))) kit.shout('ズルズルッ', -38, -32, -8, 'paper', 1, 800);
    if (b.fog > 0.3 && kit.every(320)) kit.spawn({ kind: 'steamCurl', life: 900, x: at.x - 8 + 16 * kit.random(), y: at.y + 4, vy: -14, scale0: 0.5, scale1: 0.9 });

    const slurping = (ms > 700 && ms < 1_100) || (ms > 1_800 && ms < 2_200) || (ms > 3_100 && ms < 3_700) || (ms > 6_500 && ms < 7_100);
    return { mouth: slurping ? [0.2, 0] : [0.05 + 0.05 * Math.abs(Math.sin(e / (b.slow > 0.5 ? 380 : 160))), 0.2], head: null };
  },
};

export const SUPERPOWERS_25: Record<string, SuperpowerDef> = { clapPositionSwap, shadowRabbitFlood, hammerAndNailBarrage, inkMarkedTransformation, rapidFaceSwap, chopstickBulletCatch };
