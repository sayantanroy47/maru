/**
 * Superpower pack 27: three more sword styles and a bean. A needle blade
 * that stings and stings again under a cloak of butterfly wings; two great
 * cleavers spun on a chain, scattering little bombs that go off like drums;
 * a blade as thin and long as a gymnast's ribbon; a head harder than a
 * boulder; a breathing drill with gourds; and a small green bean that puts
 * everything right.
 *
 * Each entry is a `SuperpowerDef` (see ../superpower-kit.ts); pack-00.ts is
 * the worked example. Names are generic: no show, character or technique
 * names anywhere in this file. Beats are written in milliseconds and turned
 * into a fraction of the move.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, jitter, springAt, tossAt } from '../physics';
import type { Flight, Toss } from '../physics';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

// ── shared helpers ──────────────────────────────────────────────────────────

const DEG = 180 / Math.PI;
const TAU = Math.PI * 2;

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

// ── the butterfly sting ─────────────────────────────────────────────────────

const STING_MS = 7_600;
/** The training dummy, standing on the ledge far to the right, and its size. */
const DUMMY_X = 150;
const DUMMY_S = 1.35;
/** The middle of the dummy's sack, above the ledge. */
const DUMMY_MID = 26 - 26.6 * DUMMY_S;
/** Where it hangs in the air while it stings, and how high it floats there. */
const AT_X = 88;
const AIR_Y = -12;
/** Where each quick thrust lands, from the middle of the sack. */
const STING_AT: readonly (readonly [number, number])[] = [
  [-5, -7],
  [5, 4],
  [-3, 10],
  [4, -12],
  [-7, 1],
  [3, -3],
  [6, 9],
  [-2, -16],
];
const LEAP_FROM = 2_950;
const LEAP_TO = 3_300;
const STING_FROM = 3_420;
const STING_GAP = 125;
const STINGS = STING_AT.length;
/** The last, deepest thrust, into the heart of the target, held still for an instant. */
const DEEP = STING_FROM + STINGS * STING_GAP + 120;
const HOLD = 90;
const BACK_FROM = DEEP + 380;
const BACK_TO = BACK_FROM + 700;
const STING_NAMES = names('sting', STINGS);
/** When the stung dummy keels over. */
const TOPPLE = BACK_TO - 150;
const TRAIL_NAMES = names('trail', 6);
/** From the hand on the grip to the needle's point, at the size it is drawn. */
const NEEDLE = 46;

const STING = { cape: 0, float: 0, poise: 0, crouch: 0, fight: 0, cheek: 0, x: 0, y: 0, flight: 0 };
function stingBeats(ms: number): typeof STING {
  STING.cape = smoothstep(150, 900, ms) * (1 - smoothstep(6_850, 7_350, ms));
  STING.float = smoothstep(1_500, 2_200, ms) * (1 - smoothstep(BACK_TO - 200, BACK_TO, ms));
  STING.poise = bell(ms, 1_500, 2_000, LEAP_FROM - 200, LEAP_FROM);
  STING.crouch = bell(ms, 2_650, 2_850, LEAP_FROM - 30, LEAP_FROM + 40);
  STING.fight = bell(ms, 1_500, 2_000, BACK_FROM, BACK_TO);
  STING.cheek = bell(ms, 6_350, 6_600, 7_200, 7_480);
  // Where the body is, from where it stands: a light leap across, a hover, a float back.
  const go = clamp((ms - LEAP_FROM) / (LEAP_TO - LEAP_FROM), 0, 1);
  const ret = smoothstep(BACK_FROM, BACK_TO, ms);
  const outK = 1 - (1 - go) * (1 - go);
  STING.x = AT_X * outK * (1 - ret);
  STING.y = AIR_Y * STING.float - 30 * 4 * go * (1 - go) - 26 * 4 * ret * (1 - ret) * (ms < BACK_TO ? 1 : 0);
  STING.flight = Math.max(go > 0 && go < 1 ? 1 : 0, ret > 0 && ret < 1 ? 1 : 0);
  return STING;
}

/** Which thrust is under way, and how far out the needle is: fast out, a little slower back. */
const THRUST = { index: -1, ext: 0 };
function thrustAt(ms: number): typeof THRUST {
  THRUST.index = -1;
  THRUST.ext = 0;
  if (ms >= STING_FROM && ms < STING_FROM + STINGS * STING_GAP) {
    const t = ms - STING_FROM;
    const f = (t % STING_GAP) / STING_GAP;
    THRUST.index = Math.floor(t / STING_GAP);
    THRUST.ext = f < 0.35 ? f / 0.35 : 1 - (f - 0.35) / 0.65;
  } else if (ms >= DEEP - 90 && ms < BACK_FROM) {
    // Drawn back, driven in, held there for a heartbeat, drawn out.
    THRUST.index = STINGS;
    THRUST.ext = ms < DEEP ? -0.6 * bell(ms, DEEP - 90, DEEP - 50, DEEP - 20, DEEP) + smoothstep(DEEP - 20, DEEP, ms) : 1 - smoothstep(DEEP + HOLD + 80, BACK_FROM, ms);
  }
  return THRUST;
}

/**
 * The butterfly sting. A butterfly flutters down and settles in its hair as
 * a short white cloak settles round it, patterned at its edges like a
 * butterfly's wing, mint and pink. Smiling, it rises onto the air and raises a
 * needle of a blade beside its face, point to the far dummy; sinks; and leaps
 * the gap in one light bound, sleeves lifting like wings, a trail of violet
 * butterfly light behind it. A flurry of stings in a blur, each leaving a
 * bead of purple and a butterfly off the point, then one deep sting held for
 * a heartbeat while wings of light bloom out of the target. It floats back,
 * still smiling. The dummy sags, and keels over. A hand to its cheek: oh my.
 */
const wingedNeedleDash: SuperpowerDef = {
  title: 'Winged Needle Dash',
  costume: { body: 'kimono' },
  ms: STING_MS,
  pose(p, { q, e, k }) {
    const ms = q * STING_MS;
    const b = stingBeats(ms);
    const th = thrustAt(ms);
    const jab = th.index >= 0 ? th.ext : 0;
    // The smile never breaks: eyes closed in it at first, then half open on the target.
    blend(p, happy, (1 - b.fight) * smoothstep(0, 400, ms) * k);
    blend(p, halfLid, b.fight * k);
    blend(p, happy, 0.22 * b.fight * k);
    p.gazeX = lerp(p.gazeX, 0.9, b.fight * k);
    p.gazeY = lerp(p.gazeY, 0.1, b.fight * k);
    // Across the gap and back, light as a leaf, bobbing on the air while it hangs there.
    p.x += b.x * k;
    p.y += (b.y + 2 * Math.sin(e / 260) * b.float * (1 - b.flight)) * k;
    // Sinks before the leap; stretched long along the bound.
    p.y += 5 * b.crouch * k;
    p.stretch -= 0.12 * b.crouch * k;
    p.stretch -= 0.16 * (b.flight * (ms < BACK_FROM ? 1 : 0.4)) * k;
    p.rot += (8 * (ms < BACK_FROM ? 1 : -0.6) * b.flight - 6 * b.crouch) * k;
    // Rocking into each sting.
    p.x += 3 * jab * k;
    p.rot += 3 * jab * k;
    // Oh my: head tilted onto its hand.
    p.rot -= 10 * b.cheek * k;
    p.blush = Math.max(p.blush, 0.65 * b.cheek * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * STING_MS;
    const b = stingBeats(ms);
    const th = thrustAt(ms);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots, each change driven slowly on the same curve as the body: close on the cloak, a slow pull back
    // for the stance, a gentle push carried along with the bound onto the flurry, back with it as it floats home,
    // and a little closer for the joke, the fallen dummy still in the picture.
    const pull = smoothstep(1_300, 2_100, ms);
    const bound = smoothstep(LEAP_FROM - 100, LEAP_TO + 150, ms);
    const home = smoothstep(BACK_FROM - 200, BACK_TO - 150, ms);
    const joke = smoothstep(6_150, 6_900, ms);
    const zoom = Math.exp(lerp(lerp(lerp(lerp(Math.log(1.2), Math.log(0.62), pull), Math.log(0.8), bound), Math.log(0.66), home), Math.log(0.74), joke));
    const camX = lerp(lerp(lerp(lerp(0, 60, pull), 112, bound), 54, home), 62, joke);
    kit.camera(zoom, camX);
    // A dark hush round the leap and the flurry.
    const hush = bell(ms, 2_300, 2_900, BACK_FROM, BACK_TO);
    if (hush > 0.01) kit.back('veilDark', DUMMY_X / 2 - bx, -10 - by, 0, 1.3, 0.45 * hush);

    // The cloak: settling on, its sleeves lifting like wings in the bound and the flurry.
    if (b.cape > 0.01) {
      const settle = 1 - smoothstep(150, 900, ms);
      const lift = 22 * b.flight + 4 * Math.sin(e / 150) * b.float + 30 * settle;
      // It swings on rather than fading in: a fade passes through grey on the dark page.
      const op = Math.min(1, b.cape * 5);
      const size = 0.88 * (0.55 + 0.45 * b.cape);
      kit.back('p27Cloak', 0, -2, kit.body.rot - lift, size, op, 1);
      kit.back('p27Cloak', 0, -2, kit.body.rot + lift, size, op, -1);
    }

    // The dummy: standing, stung, sagging, keeling over backwards onto the ledge.
    const dummy = smoothstep(1_300, 1_700, ms) * (1 - smoothstep(6_850, 7_300, ms));
    const sag = smoothstep(DEEP + 200, BACK_TO - 200, ms);
    const fallT = (ms - TOPPLE) / 1000;
    const tip = fallT <= 0 ? 0 : Math.min(84, 0.5 * 900 * fallT * fallT);
    const settle = fallT <= 0 || tip < 84 ? 0 : 6 * springAt(fallT - Math.sqrt(84 / 450), 4, 7);
    // It keels over forward, toward the mascot, so it lies inside the picture.
    const tilt = -(tip - settle) + 4 * sag * Math.sin(e / 70) * (tip > 0 ? 0 : 1);
    const ta = tilt / DEG;
    // Turned about its foot.
    const foot = 26.6 * DUMMY_S;
    const dcx = DUMMY_X + foot * Math.sin(ta) - bx;
    const dcy = 26 - foot * Math.cos(ta) - by;
    if (dummy > 0.01) {
      kit.front('sackDummy', dcx, dcy, tilt, DUMMY_S, dummy);
      const hits = th.index < 0 && ms > STING_FROM ? STINGS : clamp(th.index + (th.ext > 0.9 ? 1 : 0), 0, STINGS);
      const glow = 0.8 + 0.2 * Math.sin(e / 90) + 0.4 * sag;
      for (let i = 0; i < hits; i++) {
        const at = STING_AT[i];
        if (!at) continue;
        const d = onBody(tilt, at[0], at[1]);
        kit.front('p27Poison', dcx + d.x, dcy + d.y, 0, glow, dummy);
      }
      if (ms > DEEP) {
        const d = onBody(tilt, 0, 0.6);
        kit.front('p27Poison', dcx + d.x, dcy + d.y, 0, 1.5 * glow, dummy);
      }
    }
    if (kit.once('sag', (DEEP + 500) / STING_MS)) kit.letter('ぐらっ', DUMMY_X - 10 - bx, -64 - by, 8);
    if (kit.once('topple', (TOPPLE + 1000 * Math.sqrt(84 / 450)) / STING_MS)) {
      kit.jolt(2);
      kit.letter('ぽてっ', DUMMY_X - 40 - bx, -18 - by, -8);
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'p27Dust', life: 700, x: DUMMY_X - 62 + 16 * n - bx, y: 22 - by, vx: -10 + 8 * n, vy: -10, scale0: 1.2, scale1: 2.4 });
    }

    // The needle: raised beside the face, point to the target; then the stings.
    const out = smoothstep(1_500, 1_900, ms) * (1 - smoothstep(BACK_TO, BACK_TO + 400, ms));
    if (out > 0.01) {
      const restX = 4 - 5 * b.crouch;
      const restY = -18 + 2 * b.crouch;
      const mx = DUMMY_X - bx;
      const my = DUMMY_MID - by;
      const at = th.index >= 0 ? STING_AT[th.index] : null;
      const tx = mx + (at ? at[0] : 0);
      const ty = my + (at ? at[1] : 0.6);
      const dl = Math.hypot(tx - restX, ty - restY) || 1;
      const ux = (tx - restX) / dl;
      const uy = (ty - restY) / dl;
      // Fully out, the point is on the mark; at rest the hand is by the face.
      const ext = Math.max(0, th.ext);
      let hx = lerp(restX, tx - ux * NEEDLE, ext) - 6 * Math.min(0, th.ext);
      let hy = lerp(restY, ty - uy * NEEDLE, ext);
      let ang = th.index >= 0 ? Math.atan2(uy, ux) : -0.05;
      // Before it is levelled, the blade comes up out of its hand; after, it is lowered.
      const draw = 1 - smoothstep(1_500, 2_000, ms);
      const lower = smoothstep(BACK_FROM, BACK_TO, ms);
      hx = lerp(lerp(hx, 18, draw), 18, lower);
      hy = lerp(lerp(hy, 12, draw), 12, lower);
      ang = lerp(lerp(ang, 1.2, draw), 0.7, lower);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Ghosts of the last stings: the blade is faster than the eye.
      if (th.index > 0 && th.index < STINGS) {
        for (let g = 1; g <= 3; g++) {
          const was = STING_AT[th.index - g];
          if (!was) continue;
          const gx = mx + was[0];
          const gy = my + was[1];
          const gl = Math.hypot(gx - restX, gy - restY) || 1;
          const gux = (gx - restX) / gl;
          const guy = (gy - restY) / gl;
          kit.front('p27Stinger', gx - gux * NEEDLE, gy - guy * NEEDLE, Math.atan2(guy, gux) * DEG, 1, 0.42 / g);
          kit.front('p27Streak', gx - gux * 40, gy - guy * 40, Math.atan2(guy, gux) * DEG, 1, 0.5 / g);
        }
      }
      kit.front('p27Stinger', hx, hy, ang * DEG, 1, out);
      kit.hand(hx - 3 * ca, hy - 3 * sa);
      // The other hand, light and loose behind it.
      if (b.cheek < 0.05) kit.hand(-24 - 3 * b.flight, 6 - 4 * b.float + 1.5 * Math.sin(e / 200));
      if (kit.once('level', 2_050 / STING_MS)) kit.spawn({ kind: 'glint', life: 420, x: hx + NEEDLE * ca, y: hy + NEEDLE * sa, scale0: 1.8, scale1: 0.3, spin: 160 });

      // Each sting: a prick of violet light, a streak, a butterfly off the point.
      for (let i = 0; i < STINGS; i++) {
        if (!kit.once(STING_NAMES[i] ?? '', (STING_FROM + i * STING_GAP + 0.35 * STING_GAP) / STING_MS)) continue;
        const hit = STING_AT[i];
        if (!hit) continue;
        kit.spawn({ kind: 'p27Prick', life: 240, x: mx + hit[0], y: my + hit[1], scale0: 1.4, scale1: 0.5, spin: 200 });
        if (i % 3 === 1) kit.spawn({ kind: 'p27Fly', life: 1_400, x: mx + hit[0] - 4, y: my + hit[1], vx: -16 - 10 * kit.random(), vy: -30 - 10 * kit.random(), drag: 1.2, wobble: 8, wobbleRate: 5, scale0: 1, scale1: 0.7, rot0: -20 + 40 * kit.random() });
      }
      if (kit.once('flurry', (STING_FROM + 2 * STING_GAP) / STING_MS)) kit.letter('シュシュシュッ', DUMMY_X - 46 - bx, -60 - by, -6);
    }

    // The bound: violet butterfly light left hanging along its path.
    for (let i = 0; i < TRAIL_NAMES.length; i++) {
      const at = LEAP_FROM + ((i + 0.5) / TRAIL_NAMES.length) * (LEAP_TO - LEAP_FROM);
      if (!kit.once(TRAIL_NAMES[i] ?? '', at / STING_MS)) continue;
      kit.spawn({ kind: 'p27WingLight', life: 700, x: -14, y: 2, vx: -12, vy: -10, scale0: 0.75 - 0.05 * i, scale1: 0.3, rot0: -10 + 6 * i });
      if (i % 2 === 0) kit.spawn({ kind: 'p27FlyUp', life: 1_300, x: -20, y: 10 * kit.flip(), vx: -16, vy: -20, drag: 1, wobble: 8, wobbleRate: 4, scale0: 1, scale1: 0.7 });
    }
    if (kit.once('leap', LEAP_FROM / STING_MS)) {
      kit.letter('トンッ', -30, 14, -8);
      for (let n = 0; n < 3; n++) kit.spawn({ kind: 'p27Dust', life: 600, x: -10 + 10 * n, y: 24, vx: -20 + 20 * n, vy: -8, scale0: 0.8, scale1: 1.8 });
    }

    // The deep sting: everything stops for a heartbeat, the target whites out, wings of light bloom from it.
    if (kit.once('deep', DEEP / STING_MS)) {
      kit.jolt(3);
      const mx = DUMMY_X - bx;
      const my = DUMMY_MID - by;
      kit.spawn({ kind: 'veilWhite', life: 140, x: mx, y: my, scale0: 0.35, scale1: 0.45 });
      kit.spawn({ kind: 'p27WingLight', life: 900, x: mx, y: my, scale0: 0.5, scale1: 2.2 });
      kit.spawn({ kind: 'p27Prick', life: 420, x: mx, y: my + 0.6, scale0: 3, scale1: 1, spin: 120 });
      kit.spawn({ kind: 'shockRing', life: 420, x: mx, y: my, scale0: 0.2, scale1: 1.1 });
      kit.shout('ツッ', mx - 8, my - 52, 8, 'fxPurple', 1.5, 1_100);
      for (let n = 0; n < 3; n++) {
        kit.spawn({ kind: n % 2 === 0 ? 'p27Fly' : 'p27FlyUp', life: 1_700, x: mx, y: my, vx: -60 + 30 * n, vy: -50 - 12 * (n % 3), drag: 1.4, wobble: 10, wobbleRate: 4, scale0: 1.2, scale1: 0.8 });
      }
    }

    // Butterflies drift up round it while it floats in the stance.
    if (b.poise > 0.5 && kit.every(600)) {
      kit.spawn({ kind: kit.flip() > 0 ? 'p27Fly' : 'p27FlyUp', life: 1_900, x: -40 + 80 * kit.random(), y: 10 + 10 * kit.random(), vy: -22, wobble: 10, wobbleRate: 3, scale0: 1, scale1: 0.7, rot0: -20 + 40 * kit.random() });
    }

    // The butterfly in its hair: it flutters down at the start and away at the end.
    const land = smoothstep(0, 900, ms);
    const leave = smoothstep(6_900, 7_500, ms);
    const rest = onBody(kit.body.rot, -13, -25);
    const flyX = lerp(lerp(-56, rest.x, land), -40, leave) + 5 * Math.sin(e / 110) * (1 - land + leave);
    const flyY = lerp(lerp(-58, rest.y, land), -78, leave);
    const flapping = land < 1 || leave > 0;
    const flyKind: SpriteKind = flapping && Math.floor(e / 90) % 2 === 0 ? 'p27FlyUp' : 'p27Fly';
    kit.front(flyKind, flyX, flyY, -20 + kit.body.rot * (1 - leave), 1.1, 1 - smoothstep(7_050, 7_350, ms));

    // Oh my.
    if (b.cheek > 0.05) kit.hand(-21, 6 + 2 * b.cheek);
    if (kit.once('oh', 6_500 / STING_MS)) kit.shout('あらあら', 2, -52, -8, 'fxPurple', 1.15, 850);

    return { mouth: th.index === STINGS && th.ext > 0.5 ? [0.15, 0.6] : [0.05, 0.9], head: null };
  },
};

// ── the flashy cleavers ─────────────────────────────────────────────────────

const FLASHY_MS = 8_200;
const fq = (ms: number): number => ms / FLASHY_MS;
const BAND_ON = 520;
const DRAW_FROM = 800;
const SPIN_FROM = 1_900;
const SPIN_TO = 3_900;
/** One turn of the chain, in ms. */
const SPIN_TURN = 340;
/** The little bombs: thrown off the swing one after another, then set off one after another, near to far. */
const BEADS = 9;
const BEAD_LAUNCH = 2_100;
const BEAD_EVERY = 185;
const BOOM_FROM = 4_380;
const BOOM_GAP = 125;
const RAISE = 5_480;
const SLAM = 5_800;
const HOLD_MS = 90;
/** Where the slammed blades strike the ground, and the thunder rolls on from there. */
const SLAM_X = 84;
const ROLL = [0, 44, 88] as const;
const BOOM_NAMES = names('boom', BEADS);
const BEAD_NAMES = names('bead', BEADS);
const ROLL_NAMES = names('roll', ROLL.length);
/** The hand that holds the one blade while the other is swung round it on the chain. */
const PIVOT_X = 26;
const PIVOT_Y = -14;
const CHAIN_R = 30;
/** From a cleaver's grip back to the ring its chain hangs from. */
const POMMEL = 15.6;
const CLEAVER_S = 1;

const spinAngle = (ms: number): number => (TAU * (ms - SPIN_FROM)) / SPIN_TURN;

/** Draw the chain between two points, behind the body or in front. */
function chain(kit: SuperKit, behind: boolean, x0: number, y0: number, x1: number, y1: number, opacity: number): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 1 || opacity < 0.01) return;
  const rot = Math.atan2(y1 - y0, x1 - x0) * DEG;
  if (behind) kit.back('p27Chain', x0, y0, rot, 1, opacity, len / 20);
  else kit.front('p27Chain', x0, y0, rot, 1, opacity, len / 20);
}

const FLASHY = { band: 0, blades: 0, cross: 0, spin: 0, hold: 0, raise: 0, slam: 0, after: 0, slip: 0, beat: 0 };
function flashyBeats(ms: number): typeof FLASHY {
  FLASHY.band = smoothstep(100, BAND_ON, ms) * (1 - smoothstep(7_450, 7_850, ms));
  FLASHY.blades = smoothstep(DRAW_FROM, DRAW_FROM + 300, ms) * (1 - smoothstep(7_500, 7_900, ms));
  FLASHY.cross = bell(ms, DRAW_FROM, DRAW_FROM + 300, SPIN_FROM - 150, SPIN_FROM);
  FLASHY.spin = bell(ms, SPIN_FROM - 150, SPIN_FROM, SPIN_TO - 100, SPIN_TO + 80);
  FLASHY.hold = bell(ms, SPIN_TO - 100, SPIN_TO + 80, RAISE - 60, RAISE + 60);
  FLASHY.raise = bell(ms, RAISE - 60, RAISE + 120, SLAM - 90, SLAM - 30);
  // Down in two or three frames, held there through the hit, lifted out of the ground after.
  FLASHY.slam = smoothstep(SLAM - 70, SLAM, ms) * (1 - smoothstep(6_500, 6_900, ms));
  FLASHY.after = smoothstep(6_500, 6_900, ms);
  FLASHY.slip = smoothstep(6_950, 7_150, ms);
  // A bounce on every bang.
  FLASHY.beat = ms >= BOOM_FROM && ms < BOOM_FROM + BEADS * BOOM_GAP ? 1 - ((ms - BOOM_FROM) % BOOM_GAP) / BOOM_GAP : 0;
  return FLASHY;
}

/** The toss each bomb is thrown with: off the whirling blade, out over the ground in front. World positions. */
const BEAD_TOSS: readonly Toss[] = Array.from({ length: BEADS }, (_, i) => {
  const a = spinAngle(BEAD_LAUNCH + i * BEAD_EVERY);
  return {
    x: PIVOT_X + 26 * Math.cos(a),
    y: PIVOT_Y + 26 * Math.sin(a),
    vx: 60 + 11 * i,
    vy: -170 - 24 * (i % 3),
    gravity: 520,
    floor: 22,
    bounce: 0.32,
    grip: 0.45,
    spin: 500,
  };
});
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/**
 * The flashy cleavers. A jewelled headband drops onto its head with a clink.
 * Two great notched cleavers, longer than it is, chained grip to grip, cross
 * over its head: flashy! It holds one and swings the other round and round
 * on the chain in a wide wheel of light, and little bombs fly off the swing
 * and scatter far over the ground in front, bouncing to rest with their
 * fuses fizzing. It stops, grinning. They go off one after another, near to
 * far, in time like drums, each a print-style bloom of flame and curling
 * smoke that leaves the ground scorched. For the last beat it raises both
 * cleavers and slams them into the ground: a white flash, a thunderclap
 * rolling away across the field. In the clearing smoke the headband has
 * slipped down over one eye. It leaves it there. Very flashy.
 */
const chainedCleaverWheel: SuperpowerDef = {
  title: 'Chained Cleaver Wheel',
  ms: FLASHY_MS,
  pose(p, { q, e, k }) {
    const ms = q * FLASHY_MS;
    const b = flashyBeats(ms);
    // Cocky all the way: fierce, wide-eyed on the raise, cool half-lids once the smoke clears.
    blend(p, fierce, smoothstep(DRAW_FROM, DRAW_FROM + 300, ms) * (1 - b.after) * (1 - b.raise) * k);
    blend(p, wide, b.raise * k);
    blend(p, halfLid, b.after * k);
    p.gazeX = lerp(p.gazeX, 0.5 * Math.max(b.hold, b.slam), k);
    p.gazeY = lerp(p.gazeY, -0.05 + 0.2 * b.slam, k);
    // Crossed overhead: tall and proud.
    p.stretch += 0.06 * b.cross * k;
    p.y -= 2 * b.cross * k;
    // The swing: leaning back against the pull of the chain, swaying with it.
    p.rot += (-6 + 5 * Math.sin(spinAngle(ms))) * b.spin * k;
    p.x -= 3 * b.spin * k;
    // A bounce on every bang.
    p.y += 2.4 * b.beat * b.hold * k;
    p.stretch -= 0.05 * b.beat * b.hold * k;
    // Up on its toes, then down into the slam, squashed and leaning into it.
    p.y -= 6 * b.raise * k;
    p.stretch += 0.1 * b.raise * k;
    p.rot -= 6 * b.raise * k;
    const hit = bell(ms, SLAM - 70, SLAM, SLAM + HOLD_MS, SLAM + 400);
    p.stretch -= 0.16 * hit * k;
    p.rot += 10 * hit * k;
    p.x += (6 + 1.4 * Math.sin(e / 20)) * hit * k;
    // Head cocked to the side as the band slips.
    p.rot -= 7 * b.slip * (1 - smoothstep(7_700, 8_100, ms)) * k;
    p.blush *= 1 - b.blades * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * FLASHY_MS;
    const b = flashyBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots, each change a slow push or pull: close on the headband and the crossed blades, pulled back wide
    // for the swing and the drums, in a little on the raise, back out for the slam (a cut behind the white-out),
    // and in again for the joke with the field still behind it.
    const pullOut = smoothstep(SPIN_FROM - 400, SPIN_FROM + 400, ms);
    const up = smoothstep(RAISE - 250, RAISE + 150, ms);
    const after = smoothstep(6_500, 7_200, ms);
    const slammed = ms >= SLAM ? 1 : 0;
    const zoom = Math.exp(lerp(lerp(lerp(lerp(Math.log(0.86), Math.log(0.5), pullOut), Math.log(0.64), up), Math.log(0.56), slammed), Math.log(0.8), after));
    const camX = lerp(lerp(lerp(lerp(0, 46, pullOut), 34, up), 56, slammed), 26, after);
    kit.camera(zoom, camX, 0, -3 * up * (1 - slammed));
    if (kit.once('slamCut', fq(SLAM))) kit.cut();

    // The headband: dropped on, worn, then slipped down over one eye like a patch.
    if (b.band > 0.01) {
      const fall = 1 - smoothstep(100, BAND_ON, ms);
      const at = onBody(kit.body.rot, -3 * b.slip, -70 * fall * fall + 14 * b.slip);
      kit.front('p27Headband', at.x, at.y, kit.body.rot - 22 * b.slip, 1, Math.min(1, b.band * 6));
    }
    if (kit.once('clink', fq(BAND_ON))) {
      kit.letter('カチャッ', 30, -40, 8);
      kit.spawn({ kind: 'glint', life: 420, x: 0, y: -24, scale0: 1.8, scale1: 0.3, spin: 160 });
    }

    // The cleavers: where each grip is and which way each blade points, for each beat.
    if (b.blades > 0.01) {
      let lx = -16;
      let ly = -30;
      let la = -58;
      let rx = 16;
      let ry = -30;
      let ra = -122;
      if (b.spin > 0.01) {
        // One held point-down in the right hand, the other whirled round it on the chain.
        const a = spinAngle(ms);
        lx = lerp(lx, PIVOT_X + CHAIN_R * Math.cos(a), b.spin);
        ly = lerp(ly, PIVOT_Y + CHAIN_R * Math.sin(a), b.spin);
        la = lerp(la, a * DEG, b.spin);
        rx = lerp(rx, PIVOT_X, b.spin);
        ry = lerp(ry, PIVOT_Y, b.spin);
        ra = lerp(ra, 100, b.spin);
        if (b.spin > 0.6) {
          // The wheel of light the swung blade leaves, and two ghosts of it.
          kit.front('p27Sweep', PIVOT_X, PIVOT_Y, a * DEG, 1.05, 0.9 * b.spin);
          for (let g = 1; g <= 2; g++) {
            const ga = a - 0.5 * g;
            kit.front('p27Cleaver', PIVOT_X + CHAIN_R * Math.cos(ga), PIVOT_Y + CHAIN_R * Math.sin(ga), ga * DEG, CLEAVER_S, 0.3 / g);
          }
        }
      }
      // Held out wide while the bombs go off.
      lx = lerp(lx, -30, b.hold);
      ly = lerp(ly, 0, b.hold);
      la = lerp(la, 162, b.hold);
      rx = lerp(rx, 30, b.hold);
      ry = lerp(ry, 0, b.hold);
      ra = lerp(ra, 18, b.hold);
      // Raised high, then slammed into the ground in front.
      lx = lerp(lx, -8, b.raise);
      ly = lerp(ly, -36, b.raise);
      la = lerp(la, -100, b.raise);
      rx = lerp(rx, 8, b.raise);
      ry = lerp(ry, -36, b.raise);
      ra = lerp(ra, -80, b.raise);
      lx = lerp(lx, 18, b.slam);
      ly = lerp(ly, 2, b.slam);
      la = lerp(la, 28, b.slam);
      rx = lerp(rx, 24, b.slam);
      ry = lerp(ry, 8, b.slam);
      ra = lerp(ra, 18, b.slam);
      // After: one over the shoulder, the other planted point-down.
      lx = lerp(lx, -34, b.after);
      ly = lerp(ly, -16, b.after);
      la = lerp(la, 84, b.after);
      rx = lerp(rx, 22, b.after);
      ry = lerp(ry, 4, b.after);
      ra = lerp(ra, -128, b.after);
      const op = b.blades;
      const lpx = lx - POMMEL * Math.cos(la / DEG);
      const lpy = ly - POMMEL * Math.sin(la / DEG);
      const rpx = rx - POMMEL * Math.cos(ra / DEG);
      const rpy = ry - POMMEL * Math.sin(ra / DEG);
      const behind = b.hold > 0.5 || b.after > 0.5;
      chain(kit, behind, lpx, lpy, rpx, rpy, op);
      // Resting after, the one over its shoulder goes behind it.
      if (b.after > 0.5) {
        kit.back('p27Cleaver', rx, ry, ra, CLEAVER_S, op);
        kit.front('p27Cleaver', lx, ly, la, CLEAVER_S, op);
      } else {
        kit.front('p27Cleaver', lx, ly, la, CLEAVER_S, op);
        kit.front('p27Cleaver', rx, ry, ra, CLEAVER_S, op);
      }
      // A hand on each grip; while the chain swings, the free hand is flung up for show.
      kit.hand(rx, ry);
      if (b.spin > 0.5) kit.hand(-28, -24 + 2 * Math.sin(e / 80));
      else kit.hand(lx, ly);
    }
    if (kit.once('flashy', fq(DRAW_FROM + 400))) {
      kit.shout('派手!', -26, -66, -10, 'fxPink', 1.7, 1_300);
      kit.spawn({ kind: 'glint', life: 460, x: 0, y: -64, scale0: 2.2, scale1: 0.4, spin: 160 });
      kit.spawn({ kind: 'glint', life: 460, x: -30, y: -50, scale0: 1.4, scale1: 0.3, spin: -160 });
      kit.spawn({ kind: 'glint', life: 460, x: 30, y: -50, scale0: 1.4, scale1: 0.3, spin: -160 });
    }
    if (b.spin > 0.5 && kit.every(300)) kit.letter('ブンブン', -70, -60, -8);

    // The little bombs: flung off the swing, bouncing to rest on the ground, fizzing, then going off in time.
    for (let i = 0; i < BEADS; i++) {
      const launch = BEAD_LAUNCH + i * BEAD_EVERY;
      const boom = BOOM_FROM + i * BOOM_GAP;
      const toss = BEAD_TOSS[i];
      if (!toss || ms < launch) continue;
      const f = tossAt(Math.min(ms, boom) / 1000 - launch / 1000, toss, FLIGHT);
      if (ms < boom) {
        const fizz = f.resting ? 0.08 * Math.sin(e / 30 + i) : 0;
        kit.front('p27Bead', f.x - bx, f.y - by, f.rot, 2 + fizz);
        if (f.resting && kit.every(90, `fuse${i}`)) kit.spawn({ kind: 'spark', life: 220, x: f.x + 3 - bx, y: f.y - 7 - by, vy: -20, scale0: 0.5, scale1: 0.2 });
      } else {
        // The ground stays scorched where it went off.
        kit.back('p27Scorch', f.x - bx, 26 - by, 0, 1, 1 - smoothstep(7_200, 7_800, ms));
      }
      if (kit.once(BEAD_NAMES[i] ?? '', fq(launch))) kit.spawn({ kind: 'spark', life: 200, x: toss.x, y: toss.y, scale0: 0.8, scale1: 0.2 });
      if (kit.once(BOOM_NAMES[i] ?? '', fq(boom))) {
        const x = f.x - bx;
        const y = f.y - 10 - by;
        kit.jolt(2.2);
        kit.spawn({ kind: i % 2 === 0 ? 'p27Blast' : 'p27BlastB', life: 480, x, y, scale0: 0.5, scale1: 1.8, rot0: -20 + 40 * kit.random() });
        kit.spawn({ kind: 'p27Drum', life: 420, x, y, scale0: 0.4, scale1: 1.6 });
        kit.spawn({ kind: 'smokePuff', life: 1_800, x, y: y - 6, vx: -6 + 12 * kit.random(), vy: -30, drag: 0.8, scale0: 1.2, scale1: 2.6 });
        for (let n = 0; n < 3; n++) {
          kit.spawn({ kind: 'pebble', life: 2_400, x, y: 22 - by, vx: -70 + 140 * kit.random(), vy: -110 - 80 * kit.random(), gravity: 520, floor: 26 - by, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1, scale1: 0.9 });
        }
        if (i % 2 === 0) kit.shout('ドン', x - 10, y - 40, i % 4 === 0 ? -8 : 8, i % 4 === 0 ? 'fxOrange' : 'fxPink', 1.3, 520);
      }
    }
    if (kit.once('grin', fq(SPIN_TO + 120))) kit.shout('ニッ', 26, -52, 10, 'paper', 1.2, 900);

    // The last beat: both cleavers slammed into the ground. A white-out, held still for an instant, then thunder rolling away.
    // Two or three frames of a great round burst of white over the subject, then the white glow held through the rest of the hit-stop.
    if (ms > SLAM - 10 && ms < SLAM + 45) kit.front('p27WhiteOut', 34 - bx, -12 - by, 0, 1, 1);
    if (ms > SLAM - 20 && ms < SLAM + HOLD_MS) kit.back('veilWhite', SLAM_X / 2 - bx, -10 - by, 0, 2.2, 0.9);
    kit.flash(ms > SLAM - 20 && ms < SLAM + 60 ? 1 : bell(ms, SLAM + 40, SLAM + 60, SLAM + 70, SLAM + 120));
    if (ms > SLAM) kit.back('p27Fissure', SLAM_X + 20 - bx, 26 - by, 0, 2.2, 1 - smoothstep(7_200, 7_800, ms));
    for (let n = 0; n < ROLL.length; n++) {
      if (!kit.once(ROLL_NAMES[n] ?? '', fq(SLAM + HOLD_MS + 110 * n))) continue;
      const x = SLAM_X + (ROLL[n] ?? 0) - bx;
      kit.jolt(n === 0 ? 9 : 5);
      kit.spawn({ kind: n % 2 === 0 ? 'p27Blast' : 'p27BlastB', life: 560, x, y: 4 - 6 * n - by, scale0: 0.6, scale1: 1.6 - 0.2 * n, rot0: 30 * n });
      kit.spawn({ kind: 'shockRing', life: 560, x, y: 14 - by, scale0: 0.5, scale1: 2.2 });
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'pebble', life: 1_650, x: x - 10 + 20 * kit.random(), y: 20 - by, vx: -90 + 150 * kit.random(), vy: -150 - 100 * kit.random(), gravity: 600, floor: 26 - by, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1.3 + 0.6 * kit.random(), scale1: 1.1 });
      }
      kit.spawn({ kind: 'smokePuff', life: 1_000, x, y: -4 - by, vx: 10, vy: -24, drag: 0.8, scale0: 1.6, scale1: 2.6 });
      if (n === 0) kit.shout('ドォン!!', x - 40, -96 - by, -8, 'fxGold', 2.2, 1_400);
    }
    // Smoke rolling over the field, then clearing.
    // Kept off its face, out over the field.
    if (ms > SLAM + 200 && ms < 6_100 && kit.every(240)) {
      kit.spawn({ kind: 'smokePuff', life: 850, x: SLAM_X - 4 + 90 * kit.random() - bx, y: 14 - by, vx: 4 + 12 * kit.random(), vy: -14, drag: 0.5, scale0: 1.4, scale1: 2.3 });
    }
    if (kit.once('slip', fq(7_000))) kit.letter('ズルッ', -40, -38, -8);
    if (kit.once('sparkle', fq(7_350))) {
      const gem = onBody(kit.body.rot, 2, -6);
      kit.spawn({ kind: 'glint', life: 520, x: gem.x, y: gem.y, scale0: 2.2, scale1: 0.4, spin: 160 });
      kit.shout('キラッ', 30, -44, 10, 'fxPink', 1.2, 900);
    }
    // A little soot from the blast.
    kit.tint('fxBlack', 0.14 * smoothstep(SLAM, SLAM + 200, ms) * (1 - smoothstep(7_600, 8_000, ms)));

    return { mouth: b.raise > 0.4 ? [0.7, 0.2] : b.blades > 0.3 || b.after > 0.3 ? [0.2, 1] : null, head: null };
  },
};

// ── the ribbon blade ────────────────────────────────────────────────────────

const RIBBON_MS = 7_800;
const rq = (ms: number): number => ms / RIBBON_MS;
/** Points along the ribbon, from the grip out to the tip, and how far apart they lie when it is straight. */
const RIBBON_N = 22;
const RIBBON_STEP = 6;
const RX = new Float64Array(RIBBON_N);
const RY = new Float64Array(RIBBON_N);
/** The three straw posts the lash cuts, far to the right, and their size. */
const POSTS = [112, 140, 168] as const;
const POST_S = 1.35;
const POST_Y = 26 - 22 * POST_S;
const FLICK = 900;
const TWIRL_FROM = 1_300;
const TWIRL_TO = 3_350;
const RIBBON_TURN = 640;
const DASH = 3_900;
const DASH_X = 66;
const LASH = DASH + 60;
const LASH_MS = 110;
const CUT = LASH + 70;
const HOP_BACK = 5_000;
const BELT_BACK = 5_500;
const POST_NAMES = names('post', POSTS.length);
const CUT_TOSS: readonly Toss[] = POSTS.map((x, i) => ({ x: x + 2, y: POST_Y - 6 * POST_S, vx: 8 + 18 * i, vy: -130 - 30 * (i % 2), gravity: 560, floor: 20, bounce: 0.35, grip: 0.5, spin: 260 + 90 * i }));
const TOP_FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

const RIBBON = { hx: 0, hy: 0, show: 0, belt: 0, twirl: 0, poise: 0, lash: 0, sweep: 0, after: 0, blush: 0, x: 0 };
function ribbonBeats(ms: number): typeof RIBBON {
  RIBBON.show = smoothstep(0, 300, ms) * (1 - smoothstep(7_000, 7_450, ms));
  // Worn round its middle like a belt, flicked loose, and wound back on at the end.
  RIBBON.belt = Math.max(1 - smoothstep(FLICK, FLICK + 260, ms), smoothstep(BELT_BACK, BELT_BACK + 500, ms));
  RIBBON.twirl = bell(ms, FLICK + 160, TWIRL_FROM, TWIRL_TO, TWIRL_TO + 200);
  RIBBON.poise = bell(ms, TWIRL_TO, TWIRL_TO + 200, DASH - 40, DASH + 20);
  RIBBON.lash = bell(ms, DASH - 40, DASH + 20, 4_700, 4_950);
  RIBBON.sweep = smoothstep(LASH, LASH + LASH_MS, ms);
  RIBBON.after = smoothstep(4_700, 4_950, ms) * (1 - RIBBON.belt);
  RIBBON.blush = smoothstep(5_900, 6_300, ms) * (1 - smoothstep(7_400, 7_750, ms));
  // The dash out to the posts and the hop back.
  const back = smoothstep(HOP_BACK, HOP_BACK + 380, ms);
  RIBBON.x = DASH_X * smoothstep(DASH - 30, DASH + 90, ms) * (1 - back);
  return RIBBON;
}

/** Lay the ribbon out for `ms`, writing the grip into RIBBON.hx/hy and the points into RX/RY. */
function layRibbon(ms: number, e: number, by: number): void {
  const b = RIBBON;
  // Loose: out from the hand at its side, rippling.
  let hx = 22;
  let hy = 8;
  for (let i = 0; i < RIBBON_N; i++) {
    const f = i / (RIBBON_N - 1);
    const a = 0.25 + 0.4 * Math.sin(i * 0.45 - e / 110) * f;
    RX[i] = hx + i * RIBBON_STEP * Math.cos(a);
    RY[i] = hy + i * RIBBON_STEP * Math.sin(a) * 0.6 + 10 * f * f;
  }
  // The twirl: the grip circles small while the ribbon trails in a wide spiral round it; flat loops, then tall ones.
  if (b.twirl > 0.01) {
    const tall = smoothstep(2_200, 2_500, ms);
    const sy = lerp(0.42, 0.95, tall);
    const phi = (TAU * (ms - TWIRL_FROM)) / RIBBON_TURN;
    const gx = 16 + 8 * Math.cos(phi);
    const gy = -10 + 8 * Math.sin(phi);
    for (let i = 0; i < RIBBON_N; i++) {
      const a = phi - i * 0.3;
      const r = 24 + 2.8 * i;
      const into = Math.min(1, i / 3);
      RX[i] = lerp(RX[i] ?? 0, lerp(gx, r * Math.cos(a), into), b.twirl);
      // The low side of each loop skims the ground instead of passing below it.
      const dip = r * sy * Math.sin(a);
      RY[i] = lerp(RY[i] ?? 0, lerp(gy, -10 + (dip > 0 ? Math.min(dip, 30 * Math.sin(a)) : dip), into), b.twirl);
    }
    hx = lerp(hx, gx, b.twirl);
    hy = lerp(hy, gy, b.twirl);
  }
  // Poised: grip raised high behind, the ribbon spilling down and forward in loose waves.
  if (b.poise > 0.01) {
    for (let i = 0; i < RIBBON_N; i++) {
      const f = i / (RIBBON_N - 1);
      RX[i] = lerp(RX[i] ?? 0, -4 + i * 4.2, b.poise);
      RY[i] = lerp(RY[i] ?? 0, -40 + 70 * f * f + 6 * Math.sin(i * 0.7 - e / 120) * f, b.poise);
    }
    hx = lerp(hx, -4, b.poise);
    hy = lerp(hy, -40, b.poise);
  }
  // The lash: the whole length swept down from high over its head, out and through the posts, curling behind.
  if (b.lash > 0.01) {
    const s = b.sweep;
    const lx = 24;
    const ly = -8;
    const base = lerp(-1.5, 0.12, s);
    const curl = lerp(0.06, -0.012, s);
    const settle = smoothstep(CUT + 200, 4_700, ms);
    for (let i = 0; i < RIBBON_N; i++) {
      const f = i / (RIBBON_N - 1);
      const a = base + curl * i + 0.25 * settle * Math.sin(i * 0.5 - e / 60) * f;
      const reach = i * RIBBON_STEP * (1 - 0.35 * settle);
      RX[i] = lerp(RX[i] ?? 0, lx + reach * Math.cos(a), b.lash);
      RY[i] = lerp(RY[i] ?? 0, ly + reach * Math.sin(a) + 18 * settle * f * f, b.lash);
    }
    hx = lerp(hx, lx, b.lash);
    hy = lerp(hy, ly, b.lash);
  }
  // Wound round its middle like a belt.
  if (b.belt > 0.01) {
    for (let i = 0; i < RIBBON_N; i++) {
      const a = 0.4 + i * 0.62;
      RX[i] = lerp(RX[i] ?? 0, 27 * Math.cos(a), b.belt);
      RY[i] = lerp(RY[i] ?? 0, 9 + 5 * Math.sin(a) + 1.2 * (i / RIBBON_N), b.belt);
    }
    hx = lerp(hx, RX[0] ?? 0, b.belt);
    hy = lerp(hy, RY[0] ?? 0, b.belt);
  }
  // Whatever hangs low lies along the ground, never below it.
  for (let i = 0; i < RIBBON_N; i++) RY[i] = Math.min(RY[i] ?? 0, 24 - by);
  RX[0] = hx;
  RY[0] = hy;
  b.hx = hx;
  b.hy = hy;
}

/**
 * The ribbon blade. It wears its blade wound round its middle like a belt:
 * a blade as thin and soft as a gymnast's ribbon, pink, with a white edge.
 * It flicks it loose, and twirls it like a gymnast: wide flat loops round
 * itself, then tall ones, pink light trailing the blade and pink and green
 * sparks flying off its tip. Then it stands poised, the ribbon held high and
 * spilling down; three straw posts stand far off. A dash and one lash, the
 * whole length sweeping down through all three at once; a flash, held for an
 * instant; their tops fly off and tumble to the ground. It hops back, winds
 * the blade round its middle again, and then, having been watched, goes pink
 * and hides its face in its hands.
 */
const ribbonBladeDash: SuperpowerDef = {
  title: 'Ribbon Blade Dash',
  costume: { head: 'flowerCrown' },
  ms: RIBBON_MS,
  pose(p, { q, e, k }) {
    const ms = q * RIBBON_MS;
    const b = ribbonBeats(ms);
    const phi = (TAU * (ms - TWIRL_FROM)) / RIBBON_TURN;
    // Shy at first: a little blush, eyes on the ground.
    const shy = 1 - smoothstep(FLICK - 200, FLICK, ms);
    blend(p, happy, 0.5 * shy * k);
    p.blush = Math.max(p.blush, 0.4 * shy * k);
    // Twirling: bright-eyed, swaying with the loops and hopping on each one.
    blend(p, wide, b.twirl * 0.6 * k);
    p.rot += 9 * Math.sin(phi) * b.twirl * k;
    p.y -= 7 * Math.abs(Math.sin(phi)) * b.twirl * k;
    p.gazeX = lerp(p.gazeX, 0.6 * Math.cos(phi), b.twirl * k);
    // Poised and serious, then the lash.
    blend(p, fierce, Math.max(b.poise, b.lash * (1 - b.after)) * k);
    p.stretch += 0.07 * b.poise * k;
    p.rot -= 8 * b.poise * k;
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(b.poise, b.lash) * k);
    // The dash: stretched long along it, then leaning into the lash.
    p.x += b.x * k;
    const dash = bell(ms, DASH - 30, DASH + 20, DASH + 60, DASH + 120);
    p.stretch -= 0.2 * dash * k;
    const strike = bell(ms, LASH, LASH + 60, CUT + 200, CUT + 420);
    p.rot += 14 * strike * k;
    p.stretch -= 0.06 * strike * k;
    // The hop back.
    const hop = smoothstep(HOP_BACK, HOP_BACK + 380, ms);
    p.y -= 22 * 4 * hop * (1 - hop) * k;
    // Caught being watched: blushing, eyes squeezed happy, swaying shyly.
    blend(p, happy, b.blush * k);
    p.blush = Math.max(p.blush, b.blush * k);
    p.rot += 6 * Math.sin(e / 260) * b.blush * k;
    p.y += 1.5 * b.blush * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * RIBBON_MS;
    const b = ribbonBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots, each change a slow pull or push: close on the belt and the flick, pulled back for the loops,
    // further and across for the dash and the cut, then a long push back in for the blush.
    const loops = smoothstep(FLICK, FLICK + 750, ms);
    const field = smoothstep(TWIRL_TO - 350, TWIRL_TO + 350, ms);
    // Panned home with the hop back first, then pushed in.
    const home = smoothstep(4_850, 5_650, ms);
    const shy = smoothstep(5_350, 6_300, ms);
    const zoom = Math.exp(lerp(lerp(lerp(Math.log(1.15), Math.log(0.62), loops), Math.log(0.54), field), Math.log(1.05), shy));
    const camX = lerp(lerp(lerp(0, 10, loops), 92, field), 0, home);
    kit.camera(zoom, camX);

    // The three posts: standing until the cut, then their tops thrown off and tumbling to the ground.
    // They fade as the camera pushes back in, before they would slide out of the picture.
    const posts = smoothstep(TWIRL_TO - 300, TWIRL_TO, ms) * (1 - smoothstep(5_250, 5_750, ms));
    if (posts > 0.01) {
      for (let i = 0; i < POSTS.length; i++) {
        const px = (POSTS[i] ?? 0) - bx;
        const py = POST_Y - by;
        if (ms < CUT) kit.back('strawPost', px, py, 0, POST_S, posts);
        else {
          kit.back('strawBase', px, py, 0, POST_S, posts);
          const toss = CUT_TOSS[i];
          if (!toss) continue;
          const f = tossAt(Math.max(0, ms - CUT - 80 - 40 * i) / 1000, toss, TOP_FLIGHT);
          kit.back('strawTop', f.x - bx, f.y - by, f.rot, POST_S, posts);
          if (f.bounces > 0 && kit.once(POST_NAMES[i] ?? '', q)) {
            kit.spawn({ kind: 'p27Dust', life: 600, x: f.x - bx, y: 22 - by, vy: -10, scale0: 1, scale1: 2.2 });
          }
        }
      }
    }

    // The ribbon itself, segment by segment: a haze of pink light under it while it flies, the blade on top.
    if (b.show > 0.01) {
      layRibbon(ms, e, by);
      const moving = Math.max(b.twirl, b.lash * (1 - smoothstep(CUT + 100, CUT + 500, ms)));
      // Three passes so it reads as one unbroken ribbon: the light it leaves while it flies, every dark edge, every pink face.
      for (let pass = 0; pass < 3; pass++) {
        if (pass === 0 && moving < 0.05) continue;
        const step = pass === 0 ? 2 : 1;
        for (let i = 0; i < RIBBON_N - 1; i += step) {
          const j = Math.min(RIBBON_N - 1, i + step);
          const x0 = RX[i] ?? 0;
          const y0 = RY[i] ?? 0;
          const dx = (RX[j] ?? 0) - x0;
          const dy = (RY[j] ?? 0) - y0;
          const len = Math.hypot(dx, dy);
          if (len < 0.2) continue;
          const rot = Math.atan2(dy, dx) * DEG;
          const tip = i >= RIBBON_N - 6;
          if (pass === 0) kit.front('p27RibbonGlow', x0, y0, rot, 1, moving * b.show, (len + 1.5) / 10);
          else if (pass === 1) kit.front(tip ? 'p27RibbonLineTip' : 'p27RibbonLine', x0, y0, rot, 1, b.show, len / 10);
          else kit.front(tip ? 'p27RibbonTip' : 'p27RibbonPink', x0, y0, rot, 1, b.show, len / 10);
        }
      }
      const ga = Math.atan2((RY[1] ?? 0) - RIBBON.hy, (RX[1] ?? 0) - RIBBON.hx);
      kit.front('p27RibbonHilt', RIBBON.hx, RIBBON.hy, ga * DEG, 1, b.show);
      if (b.belt < 0.5) kit.hand(RIBBON.hx - 6 * Math.cos(ga), RIBBON.hy - 6 * Math.sin(ga));
    }
    if (kit.once('flick', rq(FLICK))) {
      kit.letter('シュルルッ', 34, -34, 8);
      kit.spawn({ kind: 'glint', life: 380, x: 30, y: 8, scale0: 1.6, scale1: 0.3, spin: 160 });
    }
    // Sparks off the tip as it twirls: pink and green.
    if (b.twirl > 0.5 && kit.every(90, 'twirl')) {
      const tip = RIBBON_N - 1;
      kit.spawn({ kind: kit.flip() > 0 ? 'p27SparkPink' : 'p27SparkGreen', life: 520, x: RX[tip] ?? 0, y: RY[tip] ?? 0, vx: -30 + 60 * kit.random(), vy: -30 + 60 * kit.random(), drag: 3, scale0: 1.2, scale1: 0.3, spin: 200 });
    }
    if (b.twirl > 0.5 && kit.every(700)) {
      const tip = RIBBON_N - 1;
      kit.spawn({ kind: 'p27Heart', life: 1_100, x: RX[tip] ?? 0, y: RY[tip] ?? 0, vy: -24, wobble: 6, wobbleRate: 4, scale0: 1.2, scale1: 0.25, rot0: -20 + 40 * kit.random() });
    }
    if (kit.once('twirl', rq(1_700))) kit.letter('ヒュルルル', -60, -60, -8);

    // The dash: ghosts left behind.
    if (ms > DASH - 20 && ms < DASH + 260) {
      const fade = 1 - smoothstep(DASH + 60, DASH + 260, ms);
      // Speed lines of pink light from where it stood to where it is, not ghosts (they go muddy on the dark page).
      const run = bx;
      if (run > 4) for (let n = -1; n <= 1; n++) kit.back('p27SpeedPink', -run + 6 * Math.abs(n), 11 * n - 2, 0, 1, fade, (run - 6 * Math.abs(n)) / 10);
    }
    // The lash: the sweep's crescent of pink light, a white flash on the posts held still for an instant, sparks.
    if (ms > LASH && ms < CUT + 260) {
      const fade = 1 - smoothstep(CUT + 60, CUT + 260, ms);
      kit.back('p27Swath', 24, -8, 0, 1, fade);
    }
    if (ms > CUT - 10 && ms < CUT + 80) kit.back('veilWhite', (POSTS[1] ?? 0) - bx, -12 - by, 0, 0.7, 0.85);
    kit.flash(0.5 * bell(ms, CUT - 20, CUT, CUT + 30, CUT + 60));
    if (kit.once('lash', rq(CUT))) {
      kit.jolt(4);
      kit.shout('ヒュンッ', -34, -62, -8, 'fxPink', 1.5, 900);
      for (let i = 0; i < POSTS.length; i++) {
        const px = (POSTS[i] ?? 0) - bx;
        kit.spawn({ kind: 'glint', life: 320, x: px, y: POST_Y - 6 * POST_S - by, scale0: 2.2, scale1: 0.4, spin: 200 });
        for (let n = 0; n < 4; n++) {
          kit.spawn({ kind: n % 2 === 0 ? 'p27SparkPink' : 'p27SparkGreen', life: 700, x: px, y: POST_Y - 6 * POST_S - by, vx: -80 + 160 * kit.random(), vy: -90 + 120 * kit.random(), drag: 3, scale0: 1.4, scale1: 0.3, spin: 300 });
        }
      }
    }
    if (kit.once('slice', rq(CUT + 140))) kit.shout('スパパパッ', 150 - bx, -58 - by, 8, 'fxGreen', 1.3, 1_000);
    if (kit.once('home', rq(BELT_BACK + 300))) kit.letter('シュルッ', 30, -30, 8);

    // Bashful: its face hidden in its hands, one peeking open for a moment, a few small hearts rising.
    if (b.blush > 0.01) {
      const up = smoothstep(5_850, 6_150, ms) * (1 - smoothstep(7_250, 7_600, ms));
      const peek = bell(ms, 6_700, 6_850, 7_000, 7_150);
      for (let side = -1; side <= 1; side += 2) {
        const at = onBody(kit.body.rot, side * lerp(24, 10.5 + (side > 0 ? 7 * peek : 0), up), lerp(12, -2.5 + (side > 0 ? 4 * peek : 0), up) + 1.2 * Math.sin(e / 260 + side));
        const s = lerp(0.7, 1.3, up);
        kit.front('p27Palm', at.x, at.y, kit.body.rot + side * (6 + 10 * (1 - up)), s, Math.min(1, up * 4), -side);
      }
      if (ms < 7_000 && kit.every(520)) kit.spawn({ kind: 'p27Heart', life: 900, x: -20 + 40 * kit.random(), y: -30, vy: -24, wobble: 5, wobbleRate: 3, scale0: 1, scale1: 0.3 });
    }
    if (kit.once('shy', rq(6_200))) kit.shout('きゃっ', -34, -48, -10, 'fxPink', 1.3, 1_300);

    return { mouth: b.blush > 0.3 ? [0.12, 0.2] : b.lash > 0.5 && ms < 4_600 ? [0.45, 0.1] : b.twirl > 0.3 ? [0.3, 0.8] : null, head: null };
  },
};

// ── the hard head ───────────────────────────────────────────────────────────

const HEAD_MS = 7_400;
const hq = (ms: number): number => ms / HEAD_MS;
/** The boulder: where it stands, how big, and where its base sits. */
const ROCK_X = 80;
const ROCK_S = 1.65;
const ROCK_Y = 26 - 20 * ROCK_S;
/** Where its face meets the head, in the world. */
const HIT_X = ROCK_X - 21 * ROCK_S;
const HIT_Y = -14;
const BOW_FROM = 700;
const FOCUS = 1_850;
const REAR = 2_500;
const BUTT = 3_300;
/** How long everything stops at the hit. */
const HEAD_HOLD = 110;
const CRACK1 = 3_800;
const CRACK2 = 4_150;
const SPLIT = 4_550;
const SORRY = 5_250;
/** The halves fall away from each other, each turning about its outer foot. */
const HALF_TURN = 26;

const HEAD = { look: 0, bow: 0, focus: 0, rear: 0, butt: 0, press: 0, still: 0, sorry: 0, bows: 0 };
function headBeats(ms: number): typeof HEAD {
  HEAD.look = smoothstep(300, 700, ms) * (1 - smoothstep(6_900, 7_300, ms));
  HEAD.bow = bell(ms, BOW_FROM, BOW_FROM + 350, BOW_FROM + 750, BOW_FROM + 1_050);
  HEAD.focus = bell(ms, FOCUS, FOCUS + 250, BUTT, BUTT + 300);
  HEAD.rear = bell(ms, REAR, REAR + 450, BUTT - 90, BUTT - 20);
  // Snapped in, held through the hit, eased back off the rock.
  HEAD.butt = smoothstep(BUTT - 90, BUTT, ms) * (1 - smoothstep(BUTT + HEAD_HOLD + 300, BUTT + HEAD_HOLD + 700, ms));
  HEAD.press = bell(ms, BUTT - 10, BUTT + 10, BUTT + HEAD_HOLD, BUTT + HEAD_HOLD + 200);
  HEAD.still = bell(ms, BUTT, BUTT + 40, SORRY - 200, SORRY);
  HEAD.sorry = bell(ms, SORRY - 250, SORRY, 6_800, 7_150);
  // Two deep, apologetic bows.
  HEAD.bows = Math.max(bell(ms, SORRY + 150, SORRY + 400, SORRY + 650, SORRY + 850), bell(ms, SORRY + 1_000, SORRY + 1_250, SORRY + 1_500, SORRY + 1_700));
  return HEAD;
}

/**
 * The hard head. A flame-shaped mark burns on its brow; a great boulder,
 * bigger than it is, stands before it. It bows to the boulder, politely.
 * Then, close on its face, a breath; eyes set. It rears right back,
 * trembling, and snaps its head into the rock: a white frame, and everything
 * stops for an instant. Gong. It holds there, eyes wide and level, not even
 * blinking, while a crack runs down the stone, and the boulder falls open in
 * two halves that thud to the ground. Not a scratch. Then it notices what it
 * has done, and bows to the halves, twice, very sorry.
 */
const ironHeadbutt: SuperpowerDef = {
  title: 'Iron Headbutt',
  costume: { body: 'checkHaori' },
  ms: HEAD_MS,
  pose(p, { q, e, k }) {
    const ms = q * HEAD_MS;
    const b = headBeats(ms);
    p.gazeX = lerp(p.gazeX, 0.85, b.look * (1 - b.still) * k);
    p.gazeY = lerp(p.gazeY, 0.1, b.look * (1 - b.still) * k);
    // A polite bow toward the rock: eyes shut, leaning in.
    blend(p, happy, Math.max(b.bow, b.bows) * k);
    p.rot += 22 * b.bow * k;
    p.y += 5 * b.bow * k;
    p.stretch -= 0.04 * b.bow * k;
    // Set: a breath in, eyes set and steady, reared right back and trembling.
    blend(p, fierce, 0.8 * b.focus * (1 - b.still) * k);
    p.stretch += 0.07 * bell(ms, FOCUS, FOCUS + 300, FOCUS + 500, REAR) * k;
    p.rot -= 26 * b.rear * k;
    p.x -= 12 * b.rear * k;
    p.stretch += 0.05 * b.rear * k;
    p.x += 1.2 * jitter(e, 3) * bell(ms, REAR + 300, REAR + 450, BUTT - 100, BUTT - 90) * k;
    // The headbutt: snapped forward into the rock, stretched along the snap, then squashed flat against it.
    p.x += 22 * b.butt * k;
    p.rot += 26 * b.butt * k;
    p.stretch -= 0.14 * bell(ms, BUTT - 90, BUTT - 40, BUTT - 20, BUTT) * k;
    p.stretch -= 0.12 * b.press * k;
    // Unmoved: eyes wide and level, held open, staring straight ahead.
    blend(p, wide, b.still * k);
    p.gazeX = lerp(p.gazeX, 0, b.still * k);
    p.gazeY = lerp(p.gazeY, 0, b.still * k);
    // Sorry: worried brows, bowing low to the halves, twice.
    blend(p, sad, b.sorry * (1 - b.bows) * k);
    p.gazeX = lerp(p.gazeX, 0.7, b.sorry * k);
    p.rot += 26 * b.bows * k;
    p.y += 5 * b.bows * k;
    p.stretch -= 0.04 * b.bows * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * HEAD_MS;
    const b = headBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots: wide on the two of them; a slow push in on its face for the breath, held through the rear-back
    // with the rock's face still in the picture; a hard cut back on the white impact frame, tilted for the
    // hit-stop; then a slow pull back for the split and the apology.
    const push = smoothstep(FOCUS - 500, FOCUS + 150, ms);
    const struck = ms >= BUTT ? 1 : 0;
    const open = smoothstep(SPLIT - 400, SPLIT + 200, ms);
    const zoom = Math.exp(lerp(lerp(lerp(Math.log(0.72), Math.log(1.2), push), Math.log(0.9), struck), Math.log(0.68), open));
    const camX = lerp(lerp(lerp(38, 20, push), 36, struck), 44, open);
    const tilt = 5 * struck * (1 - smoothstep(BUTT + HEAD_HOLD, BUTT + HEAD_HOLD + 350, ms));
    kit.camera(zoom, camX, 0, tilt);
    if (kit.once('hitCut', hq(BUTT))) kit.cut();

    // The mark on its brow, there throughout, glinting before the strike and after it.
    const mark = smoothstep(0, 400, ms) * (1 - smoothstep(6_500, 6_950, ms));
    if (mark > 0.01) {
      const brow = onBody(kit.body.rot, 12.5, -16);
      kit.front('p27Mark', brow.x, brow.y, kit.body.rot, 1, mark);
    }
    if (kit.once('mark', hq(300))) {
      const brow = onBody(kit.body.rot, 13, -18);
      kit.spawn({ kind: 'glint', life: 420, x: brow.x + 3, y: brow.y - 3, scale0: 1.8, scale1: 0.3, spin: 160 });
    }
    if (kit.once('glint', hq(FOCUS + 350))) {
      const brow = onBody(kit.body.rot, 13, -18);
      kit.spawn({ kind: 'glint', life: 460, x: brow.x + 3, y: brow.y - 3, scale0: 2, scale1: 0.3, spin: 160 });
    }

    // The boulder: whole, cracking from the top down, then falling open in two.
    const rock = smoothstep(0, 400, ms) * (1 - smoothstep(6_500, 6_950, ms));
    const rx = ROCK_X - bx;
    const ry = ROCK_Y - by;
    const quake = jitter(e, 7) * 1.6 * bell(ms, BUTT, BUTT + 10, BUTT + HEAD_HOLD + 100, BUTT + HEAD_HOLD + 250);
    kit.back('p27RockShadow', rx, 26 - by, 0, ROCK_S, rock);
    if (ms < SPLIT) {
      kit.front('p27Rock', rx + quake, ry, 0, ROCK_S, rock);
      if (ms > CRACK1) kit.front(ms < CRACK2 ? 'p27CrackTop' : 'p27Crack', rx + quake, ry, 0, ROCK_S, rock);
      // A white star where the head met it, for the instant of the hit.
      if (ms > BUTT - 10 && ms < BUTT + HEAD_HOLD) kit.front('p27Impact', HIT_X - bx, HIT_Y - by, 0, 1.3, 1);
    } else {
      // Each half tips away from the other about its outer foot: falls, thuds, rocks, settles.
      const t = (ms - SPLIT) / 1000;
      const fall = Math.min(1, (t / 0.32) * (t / 0.32));
      const rebound = t > 0.32 ? -4 * Math.exp(-7 * (t - 0.32)) * Math.sin(TAU * 3.2 * (t - 0.32)) : 0;
      const turn = HALF_TURN * fall + rebound;
      for (let side = -1; side <= 1; side += 2) {
        const a = (side * turn) / DEG;
        // The outer foot it turns about, from the sprite's origin.
        const fx = side * 21 * ROCK_S;
        const fy = 20 * ROCK_S;
        const ox = fx - (fx * Math.cos(a) - fy * Math.sin(a));
        const oy = fy - (fx * Math.sin(a) + fy * Math.cos(a));
        kit.front(side < 0 ? 'p27RockLeft' : 'p27RockRight', rx + ox, ry + oy, side * turn, ROCK_S, rock);
      }
    }

    if (kit.once('bow', hq(BOW_FROM + 300))) kit.letter('ぺこり', -40, -40, -8);
    if (kit.once('breath', hq(FOCUS + 100))) kit.shout('スゥ…', -30, -38, -8, 'paper', 1, 1_100);

    // The snap: ghosts of the head trailing the lunge.
    if (ms > BUTT - 90 && ms < BUTT + 60) {
      const g = smoothstep(BUTT - 90, BUTT, ms);
      kit.front('buddyShut', -bx - 12 + 34 * g - 10, -by, -26 + 52 * g - 14, 1, 0.22);
    }
    // The strike: a white frame, everything still for an instant, then the gong, the rings, the chips.
    if (ms > BUTT - 10 && ms < BUTT + 50) kit.back('veilWhite', HIT_X - bx, -10 - by, 0, 1.6, 0.95);
    kit.flash(bell(ms, BUTT - 10, BUTT, BUTT + 40, BUTT + 90));
    if (kit.once('gong', hq(BUTT + HEAD_HOLD))) {
      kit.jolt(7);
      const hx = HIT_X - bx;
      const hy = HIT_Y - by;
      kit.shout('ゴンッ!!', hx - 30, hy - 56, -8, 'fxOrange', 2, 1_000);
      kit.spawn({ kind: 'shockRing', life: 480, x: hx, y: hy, scale0: 0.3, scale1: 1.9 });
      kit.spawn({ kind: 'shockRing', life: 640, x: hx, y: hy, scale0: 0.2, scale1: 2.8 });
      for (let n = 0; n < 7; n++) {
        kit.spawn({ kind: 'pebble', life: 2_600, x: hx + 2, y: hy - 6 + 12 * kit.random(), vx: -60 + 150 * kit.random(), vy: -120 - 90 * kit.random(), gravity: 520, floor: 26 - by, bounce: 0.4, spin: 300 * kit.flip(), scale0: 0.9 + 0.7 * kit.random(), scale1: 0.9 });
      }
    }
    if (kit.once('crack', hq(CRACK1))) kit.letter('ピシッ', rx + 26, -64 - by, 10);
    if (kit.once('split', hq(SPLIT + 320))) {
      kit.jolt(6);
      kit.shout('ズズンッ', rx - 20, -78 - by, 8, 'paper', 1.6, 1_100);
      for (let n = 0; n < 6; n++) kit.spawn({ kind: 'p27Dust', life: 900, x: rx - 60 + 24 * n, y: 22 - by, vx: (n < 3 ? -1 : 1) * (20 + 10 * n), vy: -12, drag: 1.5, scale0: 1.4, scale1: 3 });
      for (let n = 0; n < 5; n++) {
        kit.spawn({ kind: 'pebble', life: 2_000, x: rx - 10 + 20 * kit.random(), y: 18 - by, vx: -80 + 150 * kit.random(), vy: -80 - 60 * kit.random(), gravity: 520, floor: 26 - by, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1, scale1: 0.9 });
      }
    }
    if (kit.once('pakka', hq(SPLIT + 40))) kit.letter('パカッ', rx - 12, -60 - by, -8);
    // Not a scratch: a glint off the unmarked brow.
    if (kit.once('unfazed', hq(BUTT + 700))) {
      const brow = onBody(kit.body.rot, 10, -18);
      kit.spawn({ kind: 'glint', life: 520, x: brow.x, y: brow.y, scale0: 2, scale1: 0.3, spin: 160 });
    }

        // For the polite bow, hands straight down at its sides; for the apology, pressed together.
    if (b.sorry > 0.05) {
      kit.hand(2, 18);
      kit.hand(9, 17);
    } else {
      const side = onBody(kit.body.rot, 0, 0);
      kit.hand(side.x - 26 + 4 * b.bow, 12 + 6 * b.bow - 2 * b.rear);
      kit.hand(side.x + 26 - 4 * b.bow, 12 + 6 * b.bow - 2 * b.rear);
    }
    if (kit.once('sorry', hq(SORRY + 200))) kit.shout('ごめんね…', -4, -60, -8, 'fxCyan', 1.2, 1_600);
    if (kit.once('sweat', hq(SORRY + 300))) kit.sweat();
    if (kit.once('pekopeko', hq(SORRY + 1_050))) kit.letter('ペコペコ', -14, -70, -6);

    return { mouth: b.press > 0.3 ? [0.3, 0] : b.still > 0.3 ? [0.05, 0] : b.sorry > 0.3 ? [0.2, 0] : b.focus > 0.3 ? [0.04, 0] : null, head: null };
  },
};

// ── the gourd ───────────────────────────────────────────────────────────────

const GOURD_MS = 8_400;
const gq = (ms: number): number => ms / GOURD_MS;
const POP1 = 1_750;
const POP2 = 4_000;
const BANG = 7_050;
const BANG_HOLD = 90;
/** The two gourds held at its mouth, and how big each is drawn. */
const SMALL_S = 0.5;
const MEDIUM_S = 0.78;
/** The giant gourd lies on the ledge with its mouthpiece at its mouth. */
const BIG_X = 4;
const BIG_Y = 12;
const BIG_S = 2;
/** It lies tipped up a little, its neck down at the mouth and its great bulb resting on the ground. */
const BIG_ROT = -12;
/** The middle of the great bulb, from the mouthpiece, at its size and tilt. */
const BULB_X = 92 * BIG_S * 0.5 * Math.cos(BIG_ROT / (180 / Math.PI));
const BULB_Y = 92 * BIG_S * 0.5 * Math.sin(BIG_ROT / (180 / Math.PI));
const BIG_DROP = 4_380;
const BIG_LAND = BIG_DROP + 330;
const SHARD_NAMES = names('shard', 3);

const GOURD = { blow1: 0, blow2: 0, blow3: 0, puff: 0, red: 0, strain: 0, inhale: 0, gulp: 0, dizzy: 0, flop: 0 };
function gourdBeats(ms: number): typeof GOURD {
  GOURD.blow1 = bell(ms, 800, 950, POP1 - 30, POP1);
  GOURD.blow2 = bell(ms, 2_750, 2_900, POP2 - 30, POP2);
  GOURD.blow3 = bell(ms, 5_350, 5_500, BANG - 30, BANG);
  GOURD.puff = Math.max(GOURD.blow1, GOURD.blow2, GOURD.blow3);
  GOURD.red = 0.35 * GOURD.blow1 + GOURD.blow2 * (0.4 + 0.3 * smoothstep(2_750, POP2, ms)) + GOURD.blow3 * (0.6 + 0.4 * smoothstep(5_400, BANG, ms));
  GOURD.strain = GOURD.blow3 * smoothstep(5_500, BANG, ms);
  GOURD.inhale = Math.max(bell(ms, 300, 450, 700, 800), bell(ms, 2_250, 2_400, 2_650, 2_750), bell(ms, 4_850, 5_050, 5_250, 5_350));
  GOURD.gulp = bell(ms, BIG_LAND + 50, BIG_LAND + 150, 4_950, 5_050);
  GOURD.dizzy = smoothstep(BANG + 120, BANG + 320, ms) * (1 - smoothstep(7_880, 8_120, ms));
  // It wobbles, then tips over onto its side, lands with a little bounce, and lies there.
  const t = (ms - 7_700) / 1000;
  GOURD.flop = t <= 0 ? 0 : t < 0.25 ? (t / 0.25) * (t / 0.25) : 1 - 0.12 * Math.exp(-8 * (t - 0.25)) * Math.abs(Math.sin(TAU * 2.5 * (t - 0.25)));
  GOURD.flop *= 1 - smoothstep(8_100, 8_380, ms);
  return GOURD;
}

/**
 * The gourd drill. It blows into a small dried gourd, cheeks out, going
 * pink, the gourd shaking: pop, and it falls to bits. A bigger one, a longer
 * blow, going red, a crack: pop. Then a gourd as big as itself thuds down
 * beside it. Gulp. It takes the deepest breath yet, puffs up, and blows and
 * blows, scarlet and shaking, steam rising off it, the gourd swelling and
 * creaking and cracking, until it bursts with a bang and rains down in
 * pieces. Light-headed, it wobbles and tips over.
 */
const gourdBlowBurst: SuperpowerDef = {
  title: 'Gourd Blow Burst',
  costume: { body: 'checkHaori' },
  ms: GOURD_MS,
  pose(p, { q, e, k }) {
    const ms = q * GOURD_MS;
    const b = gourdBeats(ms);
    // Breathing in: tall, eyes shut.
    p.stretch += 0.1 * b.inhale * k;
    p.y -= 2.5 * b.inhale * k;
    blend(p, happy, b.inhale * 0.7 * k);
    // Blowing: eyes squeezed, round and red, shaking harder the harder it blows.
    blend(p, squeeze, b.puff * k);
    p.stretch -= 0.06 * b.puff * k;
    p.square += 0.12 * b.puff * k;
    p.blush = Math.max(p.blush, Math.min(1, b.red) * k);
    p.x += (0.3 + 1.8 * b.strain) * jitter(e, 2) * b.puff * k;
    // Leaning down to the giant gourd's mouthpiece.
    p.rot += 6 * b.blow3 * k;
    // A start at each pop: eyes round, a little hop.
    const popped = Math.max(bell(ms, POP1, POP1 + 60, 1_950, 2_150), bell(ms, POP2, POP2 + 60, 4_150, 4_300));
    blend(p, round, popped * k);
    p.y -= 4 * Math.max(bell(ms, POP1, POP1 + 60, POP1 + 160, POP1 + 300), bell(ms, POP2, POP2 + 60, POP2 + 160, POP2 + 300)) * k;
    // Gulp, at the size of the next one.
    blend(p, round, b.gulp * k);
    p.gazeX = lerp(p.gazeX, 0.9, b.gulp * k);
    p.gazeY = lerp(p.gazeY, -0.3, b.gulp * k);
    // Blown back by the bang.
    const blown = bell(ms, BANG, BANG + BANG_HOLD, BANG + 200, BANG + 500);
    p.x -= 8 * blown * k;
    p.rot -= 10 * blown * k;
    blend(p, wide, blown * k);
    // Light-headed: woozy, then over it goes.
    blend(p, asleep, b.dizzy * k);
    p.rot += (8 * Math.sin(e / 160) * (1 - b.flop) - 84 * b.flop) * b.dizzy * k;
    p.y += 4 * b.flop * k;
    p.x -= 6 * b.flop * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * GOURD_MS;
    const b = gourdBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots: close on the small gourd, a little wider for the bigger one, wide when the giant lands, creeping in on the strain, held through the bang.
    // Each change is a slow pull or push; the pull back for the giant runs while it falls, so it is in the picture when it lands.
    const bigger = smoothstep(1_850, 2_350, ms);
    const giant = smoothstep(BIG_DROP - 450, BIG_DROP + 200, ms);
    const strainIn = smoothstep(5_300, BANG, ms);
    const after = smoothstep(BANG, BANG + 400, ms);
    const zoom = Math.exp(lerp(lerp(lerp(lerp(Math.log(1.35), Math.log(1.05), bigger), Math.log(0.6), giant), Math.log(0.66), strainIn), Math.log(0.56), after));
    kit.camera(zoom, lerp(lerp(lerp(lerp(12, 18, bigger), 48, giant), 50, strainIn), 44, after));
    kit.shake(1.6 * b.strain * b.strain);

    // Going red is carried by a flush drawn over the face, not by tinting the body: a red wash turns a blue body purple.
    const flush = Math.min(1, b.red);
    // Sweat flying off it as the strain mounts.
    if (b.strain > 0.25 && kit.every(650)) kit.sweat();
    kit.grow(1 + 0.07 * bell(ms, 4_850, 5_300, 6_600, BANG));

    // Cheeks puffed out with held breath.
    if (flush > 0.01) kit.front('p27Flush', 0, 0, kit.body.rot, 1, flush);
    if (b.puff > 0.01) {
      const c = onBody(kit.body.rot, 0, 0);
      kit.front('p27Cheeks', c.x, c.y, kit.body.rot, 0.85 + 0.15 * b.puff + 0.12 * b.strain, b.puff);
    }

    // The two hand-held gourds: level at its mouth, swelling and shaking as it blows.
    const small = smoothstep(0, 300, ms) * (ms < POP1 ? 1 : 0);
    const medium = smoothstep(2_050, 2_300, ms) * (ms < POP2 ? 1 : 0);
    const held = small + medium;
    if (held > 0.01) {
      const s = small > 0 ? SMALL_S * (1 + 0.12 * smoothstep(900, POP1, ms)) : MEDIUM_S * (1 + 0.14 * smoothstep(2_900, POP2, ms));
      const rot = -4 + 3 * jitter(e, 5) * b.puff + kit.body.rot;
      const m = onBody(kit.body.rot, 1, 11.6);
      kit.front('p27Gourd', m.x, m.y, rot, s, held);
      if (medium > 0 && ms > 3_400) kit.front('p27GourdCracks', m.x, m.y, rot, s, held * smoothstep(3_400, 3_700, ms));
      const a = rot / DEG;
      kit.hand(m.x + Math.cos(a) * 16 * s - Math.sin(a) * 12 * s, m.y + Math.sin(a) * 16 * s + Math.cos(a) * 12 * s);
      kit.hand(m.x + Math.cos(a) * 44 * s - Math.sin(a) * 18 * s, m.y + Math.sin(a) * 44 * s + Math.cos(a) * 18 * s);
    }

    // The giant gourd: dropped beside it with a thud, then blown up until it bursts.
    const big = smoothstep(BIG_DROP, BIG_DROP + 60, ms) * (ms < BANG ? 1 : 0);
    if (big > 0.01) {
      const t = (ms - BIG_DROP) / 1000;
      const land = tossAt(t, { x: 0, y: -150, vx: 0, vy: 0, gravity: 2_750, floor: 0, bounce: 0.22 }, FLIGHT);
      const swell = 1 + 0.12 * smoothstep(5_500, BANG, ms) + 0.02 * Math.sin(e / 22) * b.strain;
      const rot = BIG_ROT + 2.5 * jitter(e, 9) * b.strain;
      const gx = BIG_X - bx;
      const gy = BIG_Y + land.y - by;
      kit.back('p27RockShadow', gx + BULB_X, 26 - by, 0, 1.5, big);
      kit.front('p27Gourd', gx, gy, rot, BIG_S * swell, big);
      if (ms > 6_100) kit.front('p27GourdCracks', gx, gy, rot, BIG_S * swell, smoothstep(6_100, 6_700, ms));
      if (b.blow3 > 0.2 || b.inhale > 0.2) {
        // Hugging the neck and the little bulb.
        const a = rot / DEG;
        const h1x = 12 * BIG_S;
        const h1y = 6 * BIG_S;
        const h2x = 20 * BIG_S;
        const h2y = -9 * BIG_S;
        kit.hand(gx + h1x * Math.cos(a) - h1y * Math.sin(a), gy + h1x * Math.sin(a) + h1y * Math.cos(a));
        kit.hand(gx + h2x * Math.cos(a) - h2y * Math.sin(a), gy + h2x * Math.sin(a) + h2y * Math.cos(a));
      }
    }
    if (kit.once('thud', gq(BIG_LAND))) {
      kit.jolt(5);
      kit.shout('ドスン', BIG_X + 96 - bx, -82 - by, 8, 'paper', 1.5, 1_000);
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'p27Dust', life: 700, x: BIG_X + 6 + 18 * n - bx, y: 23 - by, vx: -24 + 12 * n, vy: -10, drag: 1.5, scale0: 1.2, scale1: 2.6 });
    }
    if (kit.once('gulp', gq(BIG_LAND + 120))) {
      kit.letter('ゴクッ', -40, -40, -8);
      kit.sweat();
    }

    // Breaths and blows.
    if (kit.once('in1', gq(320))) kit.letter('スゥ…', -36, -36, -8);
    if (kit.once('in2', gq(2_270))) kit.letter('スゥゥ…', -40, -38, -8);
    if (kit.once('in3', gq(4_870))) kit.shout('スゥゥゥ…', -50, -50, -8, 'fxCyan', 1.25, 1_300);
    if (kit.once('blow1', gq(1_000))) kit.letter('ぷぅ', 30, -30, 8);
    if (kit.once('blow2', gq(3_000))) kit.letter('ぷうぅぅ', 34, -36, 8);
    if (kit.once('blow3', gq(5_600))) kit.shout('ぷううううっ', -60, -54, -8, 'fxRed', 1.35, 1_600);
    if (b.strain > 0.3 && kit.every(200)) {
      kit.spawn({ kind: 'steam', life: 800, x: -14 + 28 * kit.random(), y: -30, vy: -26, scale0: 1, scale1: 1.7 });
    }
    if (kit.once('creak', gq(6_200))) kit.letter('ミシミシ', BIG_X + 70 - bx, -36 - by, 8);
    if (kit.once('creak2', gq(6_700))) kit.letter('ミシッ', BIG_X + 46 - bx, -52 - by, -8);

    // The pops: the gourd flies apart, the pieces fall and lie on the ground.
    for (let n = 0; n < 2; n++) {
      const when = n === 0 ? POP1 : POP2;
      if (!kit.once(n === 0 ? 'pop1' : 'pop2', gq(when))) continue;
      const s = n === 0 ? SMALL_S : MEDIUM_S;
      const c = onBody(kit.body.rot, 1 + 40 * s, 11.6 - 2 * s);
      kit.jolt(1.5 + 1.5 * n);
      kit.spawn({ kind: 'p27Impact', life: 120, x: c.x, y: c.y, scale0: 0.5 + 0.3 * n, scale1: 0.7 + 0.4 * n });
      kit.spawn({ kind: 'p27Dust', life: 500, x: c.x, y: c.y, vy: -10, scale0: 1, scale1: 2 + n });
      kit.shout(n === 0 ? 'パンッ' : 'パァンッ', 26, -42 - 6 * n, 10, 'fxOrange', 1.25 + 0.2 * n, 900);
      const count = 5 + 2 * n;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + 0.3;
        kit.spawn({ kind: 'p27Shard', life: 3_200, x: c.x + 6 * Math.cos(a), y: c.y + 6 * Math.sin(a), vx: (70 + 40 * n) * Math.cos(a) + 20, vy: (70 + 30 * n) * Math.sin(a) - 80, gravity: 560, floor: 26 - by, bounce: 0.35, spin: 500 * kit.flip(), scale0: 1.2 + 0.5 * n, scale1: 1 + 0.4 * n });
      }
    }

    // The bang: a white frame, everything still for an instant, then the pieces rain down.
    const cx = BIG_X + BULB_X - bx;
    const cy = BIG_Y + BULB_Y - by;
    if (ms > BANG - 10 && ms < BANG + BANG_HOLD) {
      kit.back('veilWhite', cx, cy, 0, 1.6, 0.9);
      kit.front('p27GourdBurst', cx, cy, 0, 1.9, 1);
    }
    kit.flash(bell(ms, BANG - 10, BANG, BANG + 50, BANG + 100));
    if (kit.once('bang', gq(BANG + BANG_HOLD))) {
      kit.jolt(9);
      kit.shout('バァン!!', cx - 40, cy - 74, 8, 'fxOrange', 2.1, 1_000);
      kit.spawn({ kind: 'shockRing', life: 300, x: cx, y: cy, scale0: 0.8, scale1: 2.8 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + 0.35 * kit.random();
        // Thrown up and out, but heavy enough to land in the picture well before the end, then fade where they lie.
        kit.spawn({ kind: 'p27Shard', life: 1_000, x: cx + 30 * Math.cos(a), y: cy + 26 * Math.sin(a), vx: (28 + 52 * kit.random()) * Math.cos(a), vy: (60 + 80 * kit.random()) * Math.sin(a) - 110 - 60 * kit.random(), gravity: 950, floor: 26 - by, bounce: 0.3, spin: 600 * kit.flip(), scale0: 2.6 + 1.2 * kit.random(), scale1: 1.5 });
      }
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'p27Dust', life: 800, x: cx - 30 + 20 * n, y: 22 - by, vx: -40 + 27 * n, vy: -16, drag: 2, scale0: 2, scale1: 3.6 });
    }
    for (let n = 0; n < SHARD_NAMES.length; n++) {
      if (!kit.once(SHARD_NAMES[n] ?? '', gq(BANG + 250 + 110 * n))) continue;
      kit.spawn({ kind: 'p27Shard', life: 640, x: cx - 40 + 40 * n, y: -90 - by, vx: -10 + 20 * kit.random(), vy: 120, gravity: 900, floor: 26 - by, bounce: 0.3, spin: 400 * kit.flip(), scale0: 2.4, scale1: 2.2 });
    }

    // Light-headed: stars round its head, and over it goes.
    if (b.dizzy > 0.01) {
      const head = onBody(kit.body.rot, 0, -34);
      for (let n = 0; n < 3; n++) {
        const a = e / 200 + (n * TAU) / 3;
        kit.front('dizzyStar', head.x + 18 * Math.cos(a), head.y + 4 * Math.sin(a), e / 4, 1.2 * b.dizzy);
      }
    }
    if (kit.once('woozy', gq(BANG + 450))) kit.letter('ふらぁ…', -46, -44, -8);
    if (kit.once('flop', gq(7_950))) {
      kit.jolt(2);
      kit.letter('パタッ', -30, -30, -10);
      kit.spawn({ kind: 'p27Dust', life: 400, x: -30, y: 24, vx: -16, vy: -8, scale0: 1, scale1: 2.2 });
    }

    const blowing = b.puff > 0.3;
    return { mouth: blowing ? [0.02, 0] : b.inhale > 0.3 ? [0.35, 0] : b.dizzy > 0.3 ? [0.25, 0] : null, head: null };
  },
};

// ── the restoring bean ──────────────────────────────────────────────────────

const BEAN_MS = 7_800;
const bq = (ms: number): number => ms / BEAN_MS;
const TOSS = 1_850;
const CATCH = 2_550;
const SNAP = 4_000;
const UP = 4_300;
const LAND = UP + 620;
/** Where the bean is thrown from: off the edge of the picture, far to the right and high. */
const TOSS_X = 230;
const TOSS_Y = -90;
const CHOMPS = names('chomp', 4);
const STRIP_COUNT = 8;

const BEAN = { lie: 0, twitch: 0, chew: 0, still: 0, wake: 0, air: 0, rise: 0, flex: 0, full: 0, spiral: 0 };
function beanBeats(ms: number): typeof BEAN {
  BEAN.lie = smoothstep(0, 400, ms) * (1 - smoothstep(UP, UP + 260, ms));
  BEAN.twitch = Math.max(bell(ms, 1_000, 1_040, 1_080, 1_140), bell(ms, 1_400, 1_440, 1_480, 1_540));
  BEAN.chew = bell(ms, CATCH, CATCH + 60, 3_400, 3_500);
  BEAN.spiral = smoothstep(0, 300, ms) * (1 - smoothstep(3_500, 3_900, ms));
  BEAN.still = bell(ms, 3_500, 3_700, SNAP - 50, SNAP);
  BEAN.wake = bell(ms, SNAP - 40, SNAP, UP, UP + 120);
  // Up in the air, from the instant of the flash to the landing.
  const t = clamp((ms - UP) / (LAND - UP), 0, 1);
  BEAN.air = 4 * t * (1 - t);
  BEAN.rise = smoothstep(UP, UP + 260, ms);
  BEAN.flex = bell(ms, LAND + 150, LAND + 300, 6_300, 6_500);
  BEAN.full = smoothstep(6_500, 6_800, ms) * (1 - smoothstep(7_450, 7_750, ms));
  return BEAN;
}

/**
 * The restoring bean. It lies flat out on a thin mattress, bandaged all over,
 * eyes spinning, twitching now and then. From far off to the side a small
 * green bean comes sailing in on a high arc and drops into its mouth.
 * Crunch, crunch. A beat; its eyes stop spinning; they snap open. A white
 * flash, and it springs up out of bed high into the air, every bandage
 * flying off and fluttering down to the floor, lands, and flexes, good as
 * new and glowing with it. Then, contented, it pats its round, full belly.
 */
const healingBeanRevival: SuperpowerDef = {
  title: 'Healing Bean Revival',
  costume: { body: 'pyjamas' },
  ms: BEAN_MS,
  pose(p, { q, e, k }) {
    const ms = q * BEAN_MS;
    const b = beanBeats(ms);
    // Flat out on its back, head to the left, squashed low on the mattress.
    blend(p, asleep, b.lie * (1 - b.wake) * k);
    p.rot -= 88 * b.lie * k;
    p.stretch -= 0.2 * b.lie * k;
    p.y += 7 * b.lie * k;
    p.rot += 6 * b.twitch * k;
    p.y -= 2 * b.twitch * k;
    // Chewing: the whole body munches.
    p.stretch += 0.05 * Math.abs(Math.sin(e / 70)) * b.chew * k;
    // Eyes snap open.
    blend(p, wide, b.wake * k);
    // Up! Stretched long on the way up, high in the air, squashed on the landing.
    p.y -= 74 * b.air * k;
    p.stretch += 0.16 * bell(ms, UP, UP + 60, UP + 200, UP + 340) * k;
    p.stretch -= 0.18 * bell(ms, LAND - 30, LAND, LAND + 60, LAND + 260) * k;
    // Flexing: fierce, puffed up, glowing.
    blend(p, fierce, b.flex * k);
    p.pear -= 0.1 * b.flex * k;
    p.x += 0.5 * Math.sin(e / 22) * b.flex * k;
    // Full: eyes happy, a round belly.
    blend(p, happy, b.full * k);
    p.pear += 0.18 * b.full * k;
    p.blush = Math.max(p.blush, 0.5 * b.full * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * BEAN_MS;
    const b = beanBeats(ms);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots: on the bed; a slow pull back across for the bean's flight; a slow push in on the mouth after the
    // catch, creeping a little closer while it waits; a hard cut wide behind the white flash for the leap; then a
    // slow push in for the flex and the pat.
    const across = smoothstep(TOSS - 450, TOSS + 150, ms);
    const close = smoothstep(CATCH + 60, CATCH + 950, ms);
    const creep = smoothstep(3_400, SNAP, ms);
    const leapt = ms >= UP ? 1 : 0;
    const settle = smoothstep(LAND + 100, LAND + 700, ms);
    const patIn = smoothstep(6_250, 6_850, ms);
    let lz = lerp(lerp(lerp(Math.log(0.85), Math.log(0.5), across), Math.log(1.18), close), Math.log(1.3), creep);
    let cx = lerp(lerp(0, 96, across), 4, close);
    lz = lerp(lerp(lerp(lz, Math.log(0.56), leapt), Math.log(0.86), settle), Math.log(1.02), patIn);
    cx = lerp(cx, 0, leapt);
    kit.camera(Math.exp(lz), cx);
    if (kit.once('upCut', bq(UP))) kit.cut();

    // The bed: a thin mattress and a pillow, flat on the ground, there until the end.
    // Done with once it is up: folded away quickly, shrinking as it goes so it never fades through grey.
    const bed = smoothstep(0, 300, ms) * (1 - smoothstep(LAND + 500, LAND + 750, ms));
    // Drawn a little narrower than the sprite, so the close-up does not spill it past the picture.
    if (bed > 0.01) kit.back('p27Futon', -bx, 26 - by, 0, 0.86 * (0.6 + 0.4 * bed), Math.min(1, bed * 2));

    // Spirals for eyes while it is out cold; its own eyes hidden under them.
    if (b.spiral > 0.01) {
      kit.eyes('body');
      const spin = b.still > 0 ? 1 - b.still : 1;
      for (let n = 0; n < 2; n++) {
        // Where its eyes are on the flattened body, not where they would be on a round one.
        const at = onBody(kit.body.rot, n === 0 ? -10.4 : 10.4, -2.5);
        const fx = lerp(at.x, -3, b.lie);
        const fy = lerp(at.y, n === 0 ? 16 : 0.5, b.lie);
        kit.front('eyeSpiral', fx, fy, ((n === 0 ? e : -e) / 3) * spin, lerp(1.5, 1.05, b.lie), b.spiral);
      }
    }

    // Bandages, until they fly off.
    const wraps = smoothstep(0, 300, ms) * (ms < UP ? 1 : 0);
    // Wound round it as it lies flat, so drawn upright in the picture, not turned with the body.
    if (wraps > 0.01) kit.front('p27WrapsFlat', 0, 0, 0, 1, wraps);
    if (kit.once('groan', bq(600))) kit.letter('うぅ…', -40, -30, -8);
    if (kit.once('twitch', bq(1_420))) kit.letter('ピクピク', 30, -30, 8);

    // The bean: thrown from far off on a high arc, spinning, glinting, right into its mouth.
    const mouth = onBody(kit.body.rot, 0, 11.6);
    if (ms > TOSS && ms < CATCH) {
      const f = (ms - TOSS) / (CATCH - TOSS);
      const at = arcAt(f, TOSS_X - bx, TOSS_Y - by, mouth.x, mouth.y, 70);
      // A faint halo only: the bean itself must read as a bean, not a ball of light.
      kit.front('p27BeanGlow', at.x, at.y, 0, 1.5, 0.45);
      kit.front('p27Bean', at.x, at.y, ms * 0.6, 2.3);
      if (kit.every(60)) kit.spawn({ kind: 'p27BeanGlow', life: 360, x: at.x, y: at.y, scale0: 0.6, scale1: 0.15 });
    }
    if (kit.once('toss', bq(TOSS))) kit.letter('ひょいっ', TOSS_X - 70 - bx, TOSS_Y - 10 - by, 8);
    if (kit.once('catch', bq(CATCH))) kit.shout('パクッ', mouth.x - 6, mouth.y - 22, 8, 'paper', 1.2, 800);
    for (let i = 0; i < CHOMPS.length; i++) {
      if (kit.once(CHOMPS[i] ?? '', bq(CATCH + 180 + 210 * i))) {
        kit.letter(i % 2 === 0 ? 'カリッ' : 'ポリッ', mouth.x + (i % 2 === 0 ? -30 + 4 * i : 10 + 3 * i), mouth.y - 16 - 4 * i, i % 2 === 0 ? -8 : 8);
        kit.spawn({ kind: 'p27Crumb', life: 1_400, x: mouth.x + 3, y: mouth.y, vx: 20 + 20 * kit.random(), vy: -50, gravity: 420, floor: 26 - by, bounce: 0.3, scale0: 1, scale1: 0.9, spin: 300 });
      }
    }
    if (kit.once('beat', bq(3_650))) kit.letter('…', 22, -26, 0);
    if (kit.once('snap', bq(SNAP))) {
      const brow = onBody(kit.body.rot, 0, -18);
      kit.spawn({ kind: 'glint', life: 420, x: brow.x, y: brow.y, scale0: 2, scale1: 0.3, spin: 160 });
      kit.letter('カッ', 26, -34, 8);
    }

    // Up: a white frame, light pouring off it, every bandage thrown off and fluttering to the floor.
    if (ms > UP - 20 && ms < UP + 70) kit.back('veilWhite', 0, 0, 0, 1.8, 0.95);
    kit.flash(bell(ms, UP - 20, UP, UP + 60, UP + 140));
    const shine = Math.max(bell(ms, UP, UP + 80, UP + 400, UP + 900), 0.6 * b.flex);
    if (shine > 0.01) kit.back('haloGold', 0, -4, 0, 1 + 0.3 * shine + 0.04 * Math.sin(e / 90), 0.8 * shine);
    if (kit.once('up', bq(UP))) {
      kit.jolt(4);
      kit.shout('シャキーン!!', -60, -96, -8, 'fxGold', 1.8, 1_400);
      kit.spawn({ kind: 'shockRing', life: 520, scale0: 0.6, scale1: 2.8 });
      for (let i = 0; i < STRIP_COUNT; i++) {
        const a = (i / STRIP_COUNT) * TAU + 0.3;
        kit.spawn({ kind: 'p27Strip', life: 2_400, x: 18 * Math.cos(a), y: 14 * Math.sin(a), vx: 60 * Math.cos(a), vy: 60 * Math.sin(a) - 140, gravity: 300, floor: 26 - by, bounce: 0.15, spin: 420 * (i % 2 === 0 ? 1 : -1), rot0: 50 * i, scale0: 1.6, scale1: 1.1 });
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        kit.spawn({ kind: 'spark', life: 600, x: 24 * Math.cos(a), y: 24 * Math.sin(a), vx: 110 * Math.cos(a), vy: 110 * Math.sin(a), drag: 3, scale0: 1.4, scale1: 0.4, spin: 200 });
      }
    }
    if (kit.once('land', bq(LAND))) {
      kit.jolt(5);
      kit.letter('ドンッ', -50, 4, -8);
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'p27Dust', life: 700, x: -24 + 16 * n, y: 24, vx: (n < 2 ? -1 : 1) * 30, vy: -8, drag: 1.5, scale0: 1.2, scale1: 2.4 });
    }

    // Flexing, good as new.
    if (b.flex > 0.01) {
      const s = 0.55 + 0.4 * b.flex;
      kit.back('flexArmUp', 15, -2, 0, s, 1, 1);
      kit.back('flexArmUp', -15, -2, 0, s, 1, -1);
      if (kit.every(130)) {
        const a = kit.random() * TAU;
        kit.spawn({ kind: 'glint', life: 420, x: 42 * Math.cos(a), y: -10 + 34 * Math.sin(a), scale0: 0.4, scale1: 1.5, spin: 120 });
      }
    }
    if (kit.once('flex', bq(LAND + 320))) kit.shout('ふんっ!', 40, -60, 10, 'fxGold', 1.4, 1_000);

    // A full belly, patted: pom, pom.
    if (b.full > 0.01) {
      const pat = Math.max(0, Math.sin(e / 95));
      kit.hand(8, 16 + 4 * pat);
      kit.hand(-20, 14);
    }
    if (kit.once('pat1', bq(6_900))) kit.letter('ぽんっ', 30, -4, 8);
    if (kit.once('pat2', bq(7_200))) kit.letter('ぽんっ', 36, -18, 10);
    if (kit.once('burp', bq(7_450))) {
      kit.letter('けぷっ', -40, -30, -8);
      kit.spawn({ kind: 'puff', life: 500, x: 2, y: 12, vx: -10, vy: -10, scale0: 0.4, scale1: 0.9 });
    }

    const chomp = b.chew > 0.3 ? 0.1 + 0.3 * Math.abs(Math.sin(e / 70)) : 0;
    return {
      mouth: chomp > 0 ? [chomp, 0] : b.lie > 0.5 && ms < CATCH ? [0.25, 0] : b.wake > 0.5 ? [0.3, 0] : b.flex > 0.3 ? [0.25, 1] : b.full > 0.3 ? [0.08, 0.9] : b.air > 0.2 ? [0.6, 0.6] : null,
      head: null,
    };
  },
};

export const SUPERPOWERS_27: Record<string, SuperpowerDef> = { wingedNeedleDash, chainedCleaverWheel, ribbonBladeDash, ironHeadbutt, gourdBlowBurst, healingBeanRevival };
