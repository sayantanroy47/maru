/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/daily-fire-and-rewind.ts. Beats are written in
 * milliseconds and turned into fractions of the move, so the fast things (a
 * flash, a dash, a throw) keep their real speed.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { jitter, springAt, tossAt, type Flight, type Toss } from '../physics';
import { lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

const TAU = Math.PI * 2;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

/** Eased with a little overshoot, for things that pop up and settle. */
const popOut = (t: number): number => {
  const u = clamp01(t) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};

// ── 1. the one spell a day ──────────────────────────────────────────────────

const BLAST_MS = 8_600;
const B = (ms: number): number => ms / BLAST_MS;
const POINT = 1_050;
const CHANT0 = 1_300;
const CHANT1 = 3_600;
const HOLD0 = 3_650;
const CAST = 4_050;
const BOOM = 4_200;
const AFTER = 5_650;
const TOPPLE = 5_750;
const THUD = 6_000;
const WORD = 6_900;
/** The far spot on the horizon, and the ground. */
const TARGET_X = 182;
const FLOOR_Y = 26;
/** The far horizon the blast stands on, up the picture from the near ground. */
const HORIZON_Y = FLOOR_Y - 14;
/** The magic circles stacking up in the sky over the target, from the lowest up, and when each appears (ms). */
const DISCS: readonly { y: number; s: number; at: number }[] = [
  { y: -34, s: 2.3, at: 1_500 },
  { y: -70, s: 2.0, at: 1_950 },
  { y: -104, s: 1.7, at: 2_400 },
  { y: -136, s: 1.42, at: 2_850 },
  { y: -164, s: 1.15, at: 3_250 },
];
const TOP_DISC = -164;
/** Where the staff is held while it chants: raised, leaning toward the target. */
const STAFF_X = 34;
const STAFF_Y = -8;
const STAFF_ROT = 32;
/** The red stone at the top of the staff, worked out from the grip and the lean. */
const TIP_X = STAFF_X + 7.4 * Math.cos((STAFF_ROT * Math.PI) / 180) + 32.4 * Math.sin((STAFF_ROT * Math.PI) / 180);
const TIP_Y = STAFF_Y + 7.4 * Math.sin((STAFF_ROT * Math.PI) / 180) - 32.4 * Math.cos((STAFF_ROT * Math.PI) / 180);

/**
 * The one spell a day. A pointed hat, a cape and a staff. A swirl of the
 * cape, the staff swung up and levelled at a spot far off on the horizon; it
 * chants on and on, eyes glowing red, while the sky darkens and great magic
 * circles stack up one above another over the spot. Close on its eyes: a held
 * breath. The cast: a shaft of light drops through every circle, the world
 * whites out, and a vast dome of fire swells on the horizon; the wind of it
 * comes rushing back across the plain and whips its cape; a mushroom of fire
 * climbs into the sky and cools to smoke. Then, every drop of magic spent, it
 * topples flat on its face, and says one small, satisfied word.
 */
const onceADayFireBlast: SuperpowerDef = {
  title: 'Once-a-Day Fire Blast',
  costume: { body: 'robe' },
  ms: BLAST_MS,
  pose(p, { q, e, k }) {
    const ms = q * BLAST_MS;
    const flourish = bell(ms, 100, 450, 800, POINT + 100);
    const chant = bell(ms, CHANT0 - 200, CHANT0 + 200, CHANT1, HOLD0);
    const hold = bell(ms, HOLD0 - 50, HOLD0, CAST - 20, CAST);
    const cast = bell(ms, CAST - 20, CAST + 40, BOOM + 150, BOOM + 400);
    const brace = bell(ms, BOOM + 150, BOOM + 300, 5_200, AFTER);
    const spent = bell(ms, AFTER - 150, AFTER, TOPPLE, TOPPLE + 100);
    const tip = bell(ms, TOPPLE, TOPPLE + 180, THUD - 30, THUD);
    const flat = bell(ms, THUD - 30, THUD, 8_100, 8_500);
    const content = smoothstep(WORD - 500, WORD, ms);
    // The flourish: a proud spin of the cape, a little stretch.
    blend(p, happy, flourish * k);
    p.stretch += 0.06 * flourish * k;
    p.rot -= 10 * Math.sin((Math.PI * (ms - 100)) / 900) * flourish * k;
    // The chant: narrowed eyes fixed on the far spot, swaying with the words.
    blend(p, fierce, Math.max(chant, hold) * k);
    p.gazeX = lerp(p.gazeX, 0.85, Math.max(chant, hold, cast, brace) * k);
    p.gazeY = lerp(p.gazeY, -0.35, Math.max(chant, hold) * k);
    p.rot += 3 * Math.sin(e / 260) * chant * k;
    p.stretch += 0.04 * chant * k;
    // The held breath: still, a faint tremble.
    p.x += 0.5 * jitter(e, 11) * hold * k;
    // The cast: eyes thrown wide, up on its toes.
    blend(p, wide, cast * k);
    p.stretch += 0.1 * cast * k;
    p.y -= 2.4 * cast * k;
    // The blast's wind: squinting, leaning back into it, shaken.
    blend(p, squeeze, 0.6 * brace * k);
    p.x -= 4 * brace * k;
    p.rot -= 8 * brace * k;
    p.x += 1.6 * jitter(e, 12) * brace * k;
    // Spent: the light goes out of it; it sways, then tips over and lies flat on its face.
    blend(p, sad, spent * k);
    p.open = lerp(p.open, 0.5, spent * k);
    p.rot += 22 * tip * k;
    p.y -= 2 * tip * k;
    blend(p, round, tip * k);
    blend(p, squeeze, flat * (1 - content) * k);
    blend(p, happy, flat * content * k);
    p.stretch -= 0.36 * flat * k;
    p.pear += 0.3 * flat * k;
    p.rot += 12 * flat * k;
    p.y += 3 * flat * k;
    p.gazeY = lerp(p.gazeY, 0.9, flat * k);
    p.gazeX = lerp(p.gazeX, 0.3, flat * k);
    p.blush = lerp(p.blush, 0.7, flat * content * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * BLAST_MS;
    const tick = kit.every(70);
    const lx = -body.x;
    const ly = -body.y;
    const tx = TARGET_X + lx;
    const ground = FLOOR_Y + ly;
    const horizon = HORIZON_Y + ly;
    const chant = bell(ms, CHANT0 - 200, CHANT0 + 200, CHANT1, HOLD0);
    const hold = bell(ms, HOLD0 - 50, HOLD0, CAST - 20, CAST);
    const raised = smoothstep(500, POINT, ms) * (1 - smoothstep(TOPPLE, THUD, ms));
    const glow = Math.max(chant, hold, bell(ms, CAST, CAST + 10, BOOM + 300, BOOM + 700));
    const out = smoothstep(BOOM, BOOM + 200, ms);
    const end = 1 - smoothstep(7_900, 8_300, ms);

    // The shots: close on the flourish; pulling slowly back across the plain while the circles
    // stack up; close on its eyes for the held breath; wide for the blast; then the little heap in
    // front with the smoke on the horizon.
    if (ms < POINT) kit.camera(1.1, 6, -18);
    else if (ms < HOLD0) {
      const pull = smoothstep(POINT, 2_300, ms);
      kit.camera(lerp(0.92, 0.42, pull), lerp(10, 88, pull), lerp(-16, -72, pull));
    } else if (ms < CAST) kit.camera(1.5 + 0.12 * smoothstep(HOLD0, CAST, ms), 2, -4);
    else if (ms < AFTER) kit.camera(0.42, 88, -72);
    else {
      // The little heap with the smoke on the horizon; then in on it for the one word.
      const push = smoothstep(6_250, 7_000, ms);
      kit.camera(lerp(0.42, 0.86, push), lerp(88, 10, push), lerp(-66, -12, push));
    }
    // Both changes of shot are hard cuts, each hidden behind an impact frame: the eyes flare red
    // as it cuts in on them, and the staff's stone flares white as it cuts back out for the cast.
    if (kit.once('cutIn', B(HOLD0))) kit.cut();
    if (kit.once('cutOut', B(CAST))) kit.cut();
    kit.flash(Math.max(bell(ms, HOLD0 - 10, HOLD0, HOLD0 + 30, HOLD0 + 90), bell(ms, CAST - 10, CAST, CAST + 30, CAST + 90)));
    if (kit.once('eyeFlare', B(HOLD0))) {
      kit.spawn({ kind: 'glint', life: 240, x: -10, y: -4, scale0: 1.6, scale1: 2.4 });
      kit.spawn({ kind: 'glint', life: 240, x: 10, y: -4, scale0: 1.6, scale1: 2.4 });
    }
    if (kit.once('tipFlare', B(CAST))) kit.spawn({ kind: 'glint', life: 420, x: TIP_X, y: TIP_Y, scale0: 2, scale1: 5 });

    // The plain out to the horizon.
    kit.back('p17Plain', lx - 40, ground, 0, 1, end);

    // The sky darkens while the power gathers, then burns orange with the fire.
    const dark = smoothstep(CHANT0, 3_000, ms) * (1 - smoothstep(BOOM, BOOM + 400, ms));
    if (dark > 0.01) kit.back('veilDark', tx - 40, -80 + ly, 0, 2.2, 0.7 * dark);
    const burn = bell(ms, BOOM, BOOM + 200, 5_600, 7_200);
    if (burn > 0.01) kit.back('p17SkyBurn', tx - 30, -70 + ly, 0, 1.7, 0.85 * burn);

    // The cape: swirled on the flourish, stirring while it chants, whipped back by the blast.
    if (ms < THUD) {
      const swirl = Math.sin((Math.PI * 2 * (ms - 100)) / 900) * bell(ms, 100, 300, 800, 1_100);
      const wind = bell(ms, BOOM + 200, BOOM + 300, 5_200, AFTER);
      const settle = ms > AFTER ? springAt((ms - AFTER) / 1_000, 1.6, 4) : 1;
      const flutter = Math.sin(e / 45) * (0.3 * chant + wind);
      kit.back('p17Cape', 0, -2, 12 * swirl - (16 * wind + 3 * flutter) * settle, 1, 1, 1 + 0.15 * wind + 0.12 * Math.abs(swirl));
    }

    // Crimson eyes while the magic builds and bursts; a red glow round them in the close-up.
    if (glow > 0.3) kit.eyes('fxRed');
    if (hold > 0.01) kit.front('p17EyeGlow', 0, 0, 0, 1 + 0.06 * Math.sin(e / 50), 0.8 * hold);

    // The staff: swung up, then held out toward the target; dropped on the ground when it falls.
    if (ms < THUD) {
      const swing = bell(ms, 300, 550, 750, 950);
      const sx = lerp(22, STAFF_X, raised);
      const sy = lerp(8, STAFF_Y, raised) - 6 * swing;
      const sr = lerp(-10, STAFF_ROT, raised) + 40 * swing + 1.2 * Math.sin(e / 70) * hold - 30 * smoothstep(TOPPLE - 200, THUD, ms);
      // Behind the body, so it never crosses its face; both hands on it once it is levelled.
      kit.back('p17Staff', sx, sy, sr, 1.1);
      kit.hand(sx, sy + 2);
      const r = (sr * Math.PI) / 180;
      const lower = Math.max(chant, hold, raised * (1 - smoothstep(TOPPLE - 200, TOPPLE, ms)));
      // The other hand: on the hat brim for the flourish, then lower down the staff.
      const brim = bell(ms, 100, 300, 700, 1_000);
      const gx = lerp(-24, sx - 12 * Math.sin(r), lower);
      const gy = lerp(12, sy + 12 * Math.cos(r), lower);
      kit.hand(lerp(gx, -18, brim), lerp(gy, -20, brim));
    } else {
      const lie = smoothstep(THUD, THUD + 200, ms) * end;
      kit.back('p17Staff', 34, 22, 86, 1.1, lie);
      kit.back('p17Hat', -44, 34, -24, 0.85, lie);
      kit.hand(-30, 22);
      kit.hand(30, 21);
    }
    // A circle turning at the top of the staff while it chants.
    if (glow > 0.01 && ms < BOOM + 600) {
      const grow = smoothstep(CHANT0 - 300, CHANT0 + 100, ms);
      kit.front('p17Circle', TIP_X, TIP_Y, e / 9, 0.55 * grow * (1 + 0.1 * hold), glow * (1 - out));
    }
    // Motes of red light drawn in to the staff.
    if (tick && chant > 0.5) {
      const a = TAU * kit.random();
      kit.spawn({ kind: 'spark', life: 520, x: TIP_X + 30 * Math.cos(a), y: TIP_Y + 30 * Math.sin(a), vx: -52 * Math.cos(a), vy: -52 * Math.sin(a), scale0: 0.9, scale1: 0.3, spin: 200 });
    }
    // The chant itself, muttered on and on.
    if (kit.emotes.sfx && chant > 0.5 && kit.once(`mutter${Math.floor(ms / 520)}`, 0)) {
      kit.spawn({ kind: 'sfx', text: 'ぶつぶつ', tone: 'paper', life: 1_300, x: -34 + 6 * kit.random(), y: -8 - 10 * kit.random(), vx: -12, vy: -16, scale0: 0.75, scale1: 0.95, rot0: -12 });
    }

    // The circles stack up over the far spot, one by one, turning; gone the instant it lands.
    const there = 1 - smoothstep(BOOM, BOOM + 120, ms);
    for (let i = 0; i < DISCS.length; i++) {
      const d = DISCS[i]!;
      if (ms < d.at || there < 0.01) continue;
      const pop = popOut((ms - d.at) / 320);
      const turn = Math.floor(e / 110 + i) % 2 === 0 ? 'p17DiscA' : 'p17DiscB';
      kit.front(turn, tx, d.y + ly, 0, d.s * pop * (1 + 0.06 * hold), there);
      if (kit.once(`disc${i}`, B(d.at))) {
        kit.spawn({ kind: 'glint', life: 420, x: tx - 26 * d.s, y: d.y + ly, scale0: 1, scale1: 3 });
        kit.jolt(1.2);
      }
    }
    kit.shake(1.2 * smoothstep(2_000, CHANT1, ms) * chant);
    if (kit.once('hum', B(2_000))) kit.shout('ゴゴゴゴ…', tx - 60, -150 + ly, 6, 'fxRed', 2, 2_200);

    // The cast: a shaft of light straight down through every circle.
    const pillar = bell(ms, CAST, CAST + 40, BOOM + 30, BOOM + 160);
    if (pillar > 0.01) {
      const reach = smoothstep(CAST, CAST + 110, ms);
      kit.front('p17Pillar', tx, TOP_DISC - 40 + ly, 90, 1, pillar, ((HORIZON_Y - TOP_DISC + 40) / 100) * reach);
    }
    if (kit.once('cast', B(CAST))) kit.shout('はあっ!', -40, -46, -10, 'fxRed', 1.4, 800);

    // The blast: the world whites out, then fire, then a mushroom that cools to smoke.
    kit.flash(bell(ms, BOOM - 5, BOOM, BOOM + 60, BOOM + 120));
    // A full soft flash over the whole wide picture, centred on the shot, gone in a blink.
    const white = bell(ms, BOOM - 10, BOOM, BOOM + 50, BOOM + 130);
    if (white > 0.01) kit.front('veilWhite', 96 + lx, -60 + ly, 0, 9, white);
    const dome = bell(ms, BOOM - 10, BOOM + 30, BOOM + 220, BOOM + 450);
    if (dome > 0.01) kit.back('p17Blast', tx, horizon, 0, lerp(0.6, 2.2, smoothstep(BOOM, BOOM + 300, ms)), dome);
    const fire = bell(ms, BOOM + 120, BOOM + 320, 5_300, 5_900);
    if (fire > 0.01) {
      const flick = Math.floor(e / 70) % 2 === 0 ? 1 : -1;
      kit.back('p17Fireball', tx, horizon, 0, lerp(1.7, 2.5, smoothstep(BOOM + 120, 5_300, ms)), fire, flick);
    }
    const rise = smoothstep(4_800, 7_000, ms);
    const mush = bell(ms, 4_800, 5_200, 6_000, 6_500);
    if (mush > 0.01) kit.back('p17Mushroom', tx, horizon - 8 * rise, 0, lerp(1.8, 2.2, rise), mush);
    // The smoke drifts up and thins away rather than darkening: it lifts, swells and is gone by the end.
    const smoke = bell(ms, 6_000, 6_500, 7_300, 8_100);
    const drift = smoothstep(7_000, 8_100, ms);
    if (smoke > 0.01) kit.back('p17MushroomSmoke', tx, horizon - 8 * rise - 24 * drift, 0, lerp(2.15, 2.35, smoothstep(6_000, 7_300, ms)) + 0.3 * drift, smoke * smoke);
    // The far hills stand dark in front of the foot of it: it is out on the horizon, not here.
    kit.back('p17Hills', tx, horizon, 0, 1.3, end);
    if (kit.once('boom', B(BOOM))) {
      kit.jolt(10);
      kit.shout('ドカアアァン', tx - 40, -190 + ly, 6, 'fxOrange', 2.6, 1_900);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.05 + 0.9 * kit.random());
        const v = 200 + 220 * kit.random();
        kit.spawn({ kind: 'spark', life: 800, x: tx, y: horizon - 30, vx: v * Math.cos(a), vy: v * Math.sin(a), gravity: 120, drag: 1.6, scale0: 2.4, scale1: 0.8, spin: 300 });
      }
    }
    if (kit.once('ring', B(BOOM + 120))) {
      kit.spawn({ kind: 'p17HeatRing', life: 700, x: tx, y: horizon - 30, scale0: 1.5, scale1: 8 });
    }
    // The wind of it rushing back across the plain: a wall of dust, streaks of air past its head.
    if (tick && ms > BOOM + 250 && ms < 5_300) {
      kit.spawn({ kind: 'p17DustPlume', life: 1_000, x: tx - 70 - 40 * kit.random(), y: ground, vx: -220 - 60 * kit.random(), vy: -6, scale0: 1, scale1: 2.2 });
      kit.spawn({ kind: 'speedTrail', life: 320, x: 40 + 30 * kit.random(), y: -50 + 80 * kit.random(), vx: -420, scale0: 1.4, scale1: 1.8 });
    }

    // It topples over: a thud, dust; then one small word.
    if (kit.once('thud', B(THUD))) {
      kit.jolt(3);
      kit.shout('ドサッ', -40, -26, -8, 'paper', 1.3, 800);
      kit.spawn({ kind: 'p17DustPlume', life: 800, x: -22, y: 26, vx: -40, vy: -6, scale0: 0.4, scale1: 0.9 });
      kit.spawn({ kind: 'p17DustPlume', life: 800, x: 22, y: 26, vx: 40, vy: -6, scale0: 0.4, scale1: 0.9 });
    }
    if (kit.once('word', B(WORD))) kit.shout('まんぞく…', -28, -36, -4, 'paper', 1.1, 1_800);

    const mouth: [number, number] | null =
      chant > 0.3 ? [0.12 + 0.22 * Math.abs(Math.sin(e / 85)), 0] : hold > 0.5 ? [0, 0] : ms > CAST && ms < BOOM + 300 ? [0.9, 0.1] : ms > WORD - 100 && ms < 8_100 ? [0.06, 0.7] : null;
    return { mouth, head: ms < THUD ? 'p17Hat' : null };
  },
};

// ── 2. the return ───────────────────────────────────────────────────────────

const REW_MS = 7_600;
const R = (ms: number): number => ms / REW_MS;
/** The top of the window ledge, high over its head. */
const SILL_Y = -62;
const POT_REST = SILL_Y - 10;
/** Where the pot comes to rest on its head when it is squashed flat. */
const POT_ON_FLAT = -21;
const POT_ON_HEAD = -36;
/** It strolls in from the left and stops under the ledge (story time, ms). */
const WALK_FROM = -46;
const ARRIVE = 650;
/** When the first pot falls and lands (story time, ms). */
const FALL_A = 1_150;
const HIT_A = 1_500;
/** The rewind: cut to black, play backwards, snap back. Real time, ms. */
const CUT = 2_350;
const REPLAY = 2_500;
const SNAP = 3_350;
/** Where the rewind leaves it: standing under the ledge, the moment before the pot tips. */
const CHECKPOINT = ARRIVE + 100;
/** The second time round: stunned, then look up, step aside, the pot misses; then another one. */
const STUNNED = 4_150;
const DODGE = 4_550;
const FALL_B = 4_700;
const SMASH = 5_050;
const FALL_C = 6_150;
const BONK = 6_500;
const STEP_X = -44;
/** The world's ground. */
const STREET_Y = 26;

/** Story time of the first pass, which the rewind runs backwards: real ms in, story ms out. */
function storyMs(ms: number): number {
  if (ms < CUT) return ms;
  if (ms < REPLAY) return CUT;
  if (ms < SNAP) {
    // Backwards in jerky steps like a tape being wound back: quickly over the
    // flattened stretch, slowly while the pot lifts off it and climbs back up,
    // quickly again through the wobble on the ledge.
    const u = (ms - REPLAY) / (SNAP - REPLAY);
    const back =
      u < 0.2 ? lerp(CUT, HIT_A + 50, u / 0.2) : u < 0.78 ? lerp(HIT_A + 50, FALL_A - 40, (u - 0.2) / 0.58) : lerp(FALL_A - 40, CHECKPOINT, (u - 0.78) / 0.22);
    return Math.floor(back / 40) * 40;
  }
  return CHECKPOINT;
}
/** How flat it is in the first pass, at a story time. */
const squashAt = (t: number): number => smoothstep(HIT_A - 10, HIT_A + 50, t);
/** Where the first pot is at a story time (its centre, in the world). */
function firstPotY(t: number): number {
  if (t < FALL_A) return POT_REST;
  if (t < HIT_A) {
    const u = (t - FALL_A) / (HIT_A - FALL_A);
    return lerp(POT_REST, POT_ON_HEAD, u * u);
  }
  // It bounces once on the pancake and settles.
  const bounce = t > HIT_A + 40 ? 5 * Math.abs(springAt((t - HIT_A - 40) / 1_000, 3.2, 7)) : 0;
  return lerp(POT_ON_HEAD, POT_ON_FLAT, squashAt(t)) - bounce;
}
/** Where it is along the street in the first pass, at a story time. */
const walkAt = (t: number): number => WALK_FROM * (1 - smoothstep(0, ARRIVE, t));

/** The second pot's shards: thrown out from where it smashes, falling and lying on the street. */
const SHARDS: readonly Toss[] = Array.from({ length: 7 }, (_, i) => {
  const side = i % 2 === 0 ? 1 : -1;
  return {
    x: side * 3,
    y: STREET_Y - 6,
    vx: side * (40 + 26 * i),
    vy: -(110 + 40 * ((i * 7) % 3)),
    gravity: 600,
    floor: STREET_Y,
    bounce: 0.35,
    grip: 0.5,
    spin: side * (300 + 120 * i),
  };
});
const SHARD: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/**
 * The return. It strolls along a quiet street, whistling, and stops under a
 * window; above it a flower pot wobbles on the ledge, falls, and flattens it
 * (harmless, comic: a pancake with a pot on top). Then the picture cuts to
 * black, tears with static and winds backwards in jerks: the pot lifts off it
 * and climbs back onto the ledge. Snap: it is back in the moment before,
 * stunned, clutching its chest, gasping. It remembers. It looks up, and this
 * time darts aside; the pot smashes where it stood. It wipes its brow,
 * pleased with itself, and a second pot lands on its head.
 */
const rewindReset: SuperpowerDef = {
  title: 'Rewind Reset',
  costume: { body: 'hoodie' },
  ms: REW_MS,
  pose(p, { q, e, k }) {
    const ms = q * REW_MS;
    const t = storyMs(ms);
    const first = 1 - smoothstep(SNAP - 1, SNAP, ms);
    const flat = squashAt(t) * first;
    const stroll = (1 - smoothstep(FALL_A - 300, FALL_A - 100, t)) * first;
    const walking = (1 - smoothstep(ARRIVE - 120, ARRIVE, t)) * first;
    const replay = ms > CUT && ms < SNAP ? 1 : 0;
    const stunned = bell(ms, SNAP, SNAP + 40, STUNNED - 100, STUNNED);
    const remember = bell(ms, STUNNED - 150, STUNNED, DODGE - 80, DODGE);
    const aside = smoothstep(DODGE, DODGE + 110, ms);
    const relief = bell(ms, SMASH + 150, SMASH + 400, FALL_C + 150, FALL_C + 250);
    const look = bell(ms, FALL_C + 150, FALL_C + 220, BONK, BONK + 40);
    const bonk = bell(ms, BONK, BONK + 30, BONK + 120, BONK + 260);
    const deadpan = bell(ms, BONK + 120, BONK + 300, 7_200, 7_500);
    // Strolling in along the street, pleased with the day, bobbing with each step.
    p.x += walkAt(t) * first * k;
    blend(p, happy, stroll * k);
    p.y -= (1.2 + 2 * walking) * Math.abs(Math.sin(t / 130)) * stroll * k;
    p.rot += 4 * Math.sin(t / 130) * walking * k;
    // The pot coming down over its head: it glances up, a moment too late.
    p.gazeY = lerp(p.gazeY, -0.9, bell(t, FALL_A - 120, FALL_A, HIT_A, HIT_A + 20) * first * k);
    blend(p, wide, bell(t, FALL_A + 150, FALL_A + 250, HIT_A, HIT_A + 20) * first * k);
    // Flattened, eyes screwed shut.
    blend(p, squeeze, flat * k);
    p.stretch -= 0.36 * flat * k;
    p.pear += 0.25 * flat * k;
    // The tape stutters: the whole picture jitters sideways.
    p.x += 2.4 * Math.sin(e / 9) * replay * k;
    // Back, and alive: stunned, eyes wide and trembling, gasping.
    blend(p, wide, stunned * k);
    p.open = lerp(p.open, 1.15, stunned * k);
    p.x += 0.8 * jitter(e, 21) * stunned * k;
    p.stretch += 0.04 * Math.sin(e / 90) * stunned * k;
    p.gazeX = lerp(p.gazeX, 0, stunned * k);
    p.gazeY = lerp(p.gazeY, 0.1, stunned * k);
    // It remembers: eyes up at the pot.
    blend(p, fierce, 0.5 * remember * k);
    p.gazeY = lerp(p.gazeY, -1, Math.max(remember, look) * k);
    // The dart aside, stretched along the way it goes, and staying there.
    p.x += STEP_X * aside * k;
    p.stretch -= 0.14 * bell(ms, DODGE, DODGE + 40, DODGE + 90, DODGE + 200) * k;
    p.rot -= 12 * bell(ms, DODGE, DODGE + 40, DODGE + 120, DODGE + 300) * k;
    blend(p, happy, relief * k);
    blend(p, round, look * k);
    // Bonk: a small squash, then a flat look under its new hat.
    p.stretch -= 0.2 * bonk * k;
    blend(p, squeeze, bonk * k);
    blend(p, halfLid, deadpan * k);
    p.open = lerp(p.open, 0.7, deadpan * k);
    p.gazeY = lerp(p.gazeY, -0.2, deadpan * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * REW_MS;
    const t = storyMs(ms);
    const first = ms < SNAP;
    const tick = kit.every(90);
    const lx = -body.x;
    const ly = -body.y;
    const end = 1 - smoothstep(7_050, 7_350, ms);

    // The shots: the street and the window high above; the same picture wound backwards; snap
    // in close on its stunned face; back out as it looks up; in on the deadpan under the new pot.
    // The snap in is a hard cut hidden in the flash; the pull back out is slow, as it looks up.
    if (ms < SNAP) kit.camera(0.72 + 0.05 * smoothstep(FALL_A - 400, FALL_A, t), -10, -34);
    else if (ms < BONK + 250) {
      const out = smoothstep(STUNNED - 200, DODGE - 50, ms);
      kit.camera(lerp(1.35, 0.74, out), lerp(0, -16, out), -2);
    }
    else {
      const push = smoothstep(BONK + 250, BONK + 650, ms);
      kit.camera(lerp(0.74, 1.15, push), lerp(-16, STEP_X, push), lerp(-32, -16, push));
    }

    // The street, and the window ledge high above.
    kit.back('p17Street', lx, STREET_Y + ly, 0, 1, end);
    kit.back('p17Sill', lx, SILL_Y + ly, 0, 1, end);

    // The first pot, wherever the story (forwards or backwards) has it.
    if (first) {
      const wobble = bell(t, 800, 870, FALL_A - 60, FALL_A) * Math.sin(t / 30);
      kit.front('p17Pot', lx, firstPotY(t) + ly, 10 * wobble + 6 * squashAt(t), 1);
      if (kit.once('creak', R(820))) kit.letter('グラッ', 26, -76, 8);
      if (kit.once('whistle', R(FALL_A))) kit.shout('ヒュー', 22, -56, 10, 'paper', 0.9, 500);
      if (kit.once('crash', R(HIT_A))) {
        kit.jolt(3);
        kit.shout('ペシャッ!', -50, -40, -10, 'fxOrange', 1.4, 800);
        kit.spawn({ kind: 'dust', life: 600, x: -26, y: 24, vx: -50, vy: -6, scale0: 1.2, scale1: 2.6 });
        kit.spawn({ kind: 'dust', life: 600, x: 26, y: 24, vx: 50, vy: -6, scale0: 1.2, scale1: 2.6 });
      }
      // Stars circling the pancake.
      const dazed = squashAt(t) * (ms < CUT ? 1 : 0);
      if (dazed > 0.01) {
        for (let i = 0; i < 3; i++) {
          const a = e / 240 + (i * TAU) / 3;
          kit.front('dizzyStar', 22 * Math.cos(a), -2 + 4 * Math.sin(a), e / 3, 0.9, dazed);
        }
      }
      if (t < FALL_A - 200 && tick && kit.emotes.music && kit.random() < 0.35) {
        kit.spawn({ kind: 'note', life: 900, x: -18, y: 6, vx: -14, vy: -20, scale0: 0.7, scale1: 1, spin: 40 * kit.flip() });
      }
    }

    // The cut to black, the tear, and the picture winding backwards.
    const black = ms > CUT && ms < SNAP ? (ms < REPLAY ? 1 : 0.36 + 0.08 * Math.sin(e / 23)) : 0;
    if (black > 0.01) {
      kit.front('p17Dark', lx, ly, 0, 1, black);
      // The instant of the cut is solid black.
      if (ms < REPLAY) kit.front('p17Dark', lx, ly, 0, 1, 1);
      // The tear: bands of static kept over the stage, never below the ground.
      kit.front(Math.floor(e / 50) % 2 === 0 ? 'p17StaticA' : 'p17StaticB', lx + 6 * Math.sin(e / 13), ly - 46, 0, 1.4, ms < REPLAY ? 1 : 0.7, 0.95);
      if (ms > REPLAY && Math.floor(e / 220) % 2 === 0) kit.front('p17Rewind', lx - 104, ly - 104, 0, 2, 1);
    }
    if (kit.once('tear', R(CUT))) kit.shout('ザザッ', 40, -70, 8, 'fxWhite', 1.4, 600);
    if (kit.once('wind', R(REPLAY))) kit.shout('キュルルル', -60, -104, -4, 'fxCyan', 1.2, 800);

    // Snap: back in the moment before, alive. A flash, a ring, and a gasp.
    kit.flash(bell(ms, SNAP - 10, SNAP, SNAP + 40, SNAP + 90));
    if (kit.once('snap', R(SNAP))) {
      kit.cut();
      kit.jolt(2);
      kit.shout('ハッ!', 26, -34, 10, 'paper', 1.3, 700);
      kit.spawn({ kind: 'shockRing', life: 280, scale0: 0.6, scale1: 1.7 });
    }
    if (kit.once('sweat', R(SNAP + 250))) kit.sweat();
    if (kit.once('sweat2', R(SNAP + 550))) kit.sweat();
    // A hand clutching its chest while it gets its breath back.
    const clutch = bell(ms, SNAP + 60, SNAP + 200, STUNNED - 120, STUNNED + 60);
    if (clutch > 0.01) kit.hand(lerp(-24, -13, clutch), lerp(12, 19, clutch) + 1.2 * Math.sin(e / 90) * clutch);

    // Second time round: the pot wobbles again, it darts aside, the pot misses.
    if (!first) {
      let y = POT_REST;
      let rot = 0;
      if (ms < FALL_B) rot = 10 * bell(ms, DODGE - 350, DODGE - 280, FALL_B - 40, FALL_B) * Math.sin(ms / 30);
      else if (ms < SMASH) {
        const u = (ms - FALL_B) / (SMASH - FALL_B);
        y = lerp(POT_REST, 16, u * u);
        rot = 40 * u;
      }
      if (ms < SMASH) kit.front('p17Pot', lx, y + ly, rot, 1, 1);
      else {
        kit.back('p17PotShards', lx, STREET_Y + ly, 0, 1.1, end);
        // Shards flung out, falling and lying where they stop.
        const st = (ms - SMASH) / 1_000;
        for (let i = 0; i < SHARDS.length; i++) {
          const f = tossAt(st, SHARDS[i]!, SHARD);
          kit.front('p17Shard', f.x + lx, f.y + ly - 2, f.rot, 1.1, end);
        }
      }
      if (kit.once('creak2', R(DODGE - 350))) kit.letter('グラッ', 26, -76, 8);
      if (kit.once('step', R(DODGE))) {
        kit.letter('サッ', -20, -40, -6);
        kit.spawn({ kind: 'dust', life: 500, x: 10, y: 24, vx: 40, vy: -8, scale0: 1, scale1: 2.2 });
        kit.spawn({ kind: 'speedTrail', life: 220, x: 6, y: -6, scale0: 1.2, scale1: 1.6 });
      }
      if (kit.once('smash', R(SMASH))) {
        kit.jolt(3);
        kit.shout('ガシャーン', 30, -50, 10, 'fxOrange', 1.35, 900);
        kit.spawn({ kind: 'dust', life: 700, x: lx, y: STREET_Y - 4 + ly, vx: 20, vy: -10, scale0: 1.2, scale1: 2.6 });
      }
      if (kit.once('phew', R(SMASH + 500))) kit.letter('ふぅ…', -40, -38, -8);
      // A hand wipes its brow.
      const wipe = bell(ms, SMASH + 300, SMASH + 450, SMASH + 900, SMASH + 1_100);
      if (wipe > 0.01) kit.hand(lerp(-22, 12, smoothstep(SMASH + 400, SMASH + 900, ms)), lerp(10, -18, wipe));

      // And another one.
      if (ms > FALL_C) {
        let py = POT_ON_HEAD;
        if (ms < BONK) {
          const u = (ms - FALL_C) / (BONK - FALL_C);
          py = lerp(-150, POT_ON_HEAD, u * u);
        } else {
          py = POT_ON_HEAD + 8 * bell(ms, BONK, BONK + 30, BONK + 120, BONK + 260);
        }
        kit.front('p17Pot', 0, py, ms > BONK ? -8 : 0, 1, end);
      }
      if (kit.once('whistle2', R(FALL_C + 100))) kit.shout('ヒュー', 20, -70, 10, 'paper', 1, 450);
      if (kit.once('bonk', R(BONK))) {
        kit.jolt(2);
        kit.shout('ゴン', 26, -52, 10, 'paper', 1.4, 700);
        kit.spawn({ kind: 'shock', life: 360, x: -18, y: -30, rot0: -30, scale0: 0.6, scale1: 1 });
      }
      if (kit.once('dots', R(BONK + 500))) kit.letter('…', -30, -30, 0);
      // The picture flickers, as if it might go round again.
      const again = bell(ms, 6_950, 6_980, 7_100, 7_130);
      if (again > 0.01) kit.front('p17StaticA', lx, ly - 46, 0, 1.4, 0.5 * again, 0.95);
    }

    const mouth: [number, number] | null =
      t < FALL_A && first ? [0.1, 0.2] : first && squashAt(t) > 0.5 ? [0.3, 0] : ms > SNAP && ms < STUNNED ? [0.35 + 0.25 * Math.abs(Math.sin(e / 120)), 0] : ms > SMASH + 400 && ms < FALL_C ? [0.05, 0.6] : null;
    return { mouth, head: null };
  },
};

// ── 3. the reflex booster ───────────────────────────────────────────────────

const DASH_MS = 7_400;
const N = (ms: number): number => ms / DASH_MS;
const TOSS = 300;
const ACT = 1_100;
const DASH0 = 1_550;
const DASH1 = 2_000;
const COPIES = 16;
const MERGE0 = 3_750;
const MERGE_STEP = 46;
const MERGE_LEN = 300;
const MERGE1 = MERGE0 + (COPIES - 1) * MERGE_STEP + MERGE_LEN;
const OPEN = 6_050;
/** The dash, a loop across the whole frozen scene: up and back over its own head, out to the can hanging high on the right, down to the far ground, and home along it. */
const WAY_X = [0, -58, 10, 118, 176, 96, 0] as const;
const WAY_Y = [0, -40, -96, -80, -8, 2, 0] as const;
/** Which waypoint is the can. */
const CAN_AT = 3;
/** How far along the loop each waypoint is, 0..1, by distance. */
const WAY_S: readonly number[] = (() => {
  const d = [0];
  for (let i = 1; i < WAY_X.length; i++) d.push(d[i - 1]! + Math.hypot(WAY_X[i]! - WAY_X[i - 1]!, WAY_Y[i]! - WAY_Y[i - 1]!));
  return d.map((v) => v / d[d.length - 1]!);
})();
/** How fast the rest of the world runs while the implant fires. */
const SLOW = 0.025;
/** Raindrops falling across the scene: where across, and how far through their fall. */
const DROPS_X = [-110, -84, -52, -20, 14, 40, 70, 96, 124, 150, 180, 206] as const;
const DROPS_PHASE = [0.1, 0.62, 0.35, 0.8, 0.22, 0.5, 0.9, 0.05, 0.44, 0.7, 0.28, 0.58] as const;
const AT = { x: 0, y: 0, heading: 0 };

/** Where the dash is, `s` from 0 (start) to 1 (home again). Writes into AT. */
function along(s: number): void {
  const k = clamp01(s);
  let i = 0;
  while (i < WAY_S.length - 2 && k > WAY_S[i + 1]!) i++;
  const u = (k - WAY_S[i]!) / Math.max(1e-6, WAY_S[i + 1]! - WAY_S[i]!);
  const dx = WAY_X[i + 1]! - WAY_X[i]!;
  const dy = WAY_Y[i + 1]! - WAY_Y[i]!;
  AT.x = WAY_X[i]! + dx * u;
  AT.y = WAY_Y[i]! + dy * u;
  AT.heading = (Math.atan2(dy, dx) * 180) / Math.PI;
}
/** The world's own clock: normal, then nearly frozen while the implant fires, then normal again. */
function worldMs(ms: number): number {
  if (ms < ACT) return ms;
  if (ms < MERGE1) return ACT + (ms - ACT) * SLOW;
  return ACT + (MERGE1 - ACT) * SLOW + (ms - MERGE1);
}
/** How far along the dash the body is at real time `ms`: off fast, and a hard stop at home. */
function dashS(ms: number): number {
  const u = clamp01((ms - DASH0) / (DASH1 - DASH0));
  return 1 - (1 - u) * (1 - u) * (1 - 0.6 * u);
}
/** The trail's colours: the oldest copies cyan, then magenta, the newest green. */
const ghostOf = (i: number): 'p17GhostGreen' | 'p17GhostPink' | 'p17GhostCyan' =>
  i >= (COPIES * 2) / 3 ? 'p17GhostGreen' : i >= COPIES / 3 ? 'p17GhostPink' : 'p17GhostCyan';
/** Where the can is in world time before it is caught: tossed up and away to the right, to the top of its arc. */
const CAN = { x: 0, y: 0 };
function canAt(wms: number): void {
  const u = clamp01((wms - TOSS) / 820);
  CAN.x = 20 + (WAY_X[CAN_AT]! - 20) * u;
  CAN.y = 2 + (WAY_Y[CAN_AT]! - 2) * (1 - (1 - u) * (1 - u)) - 2;
}
/** The point on the loop where the can is snatched, and when the dash gets there. */
const CATCH_S = WAY_S[CAN_AT]!;
const CATCH_MS = (() => {
  let ms = DASH0;
  while (ms < DASH1 && dashS(ms) < CATCH_S) ms += 5;
  return ms;
})();

/**
 * The reflex booster. Rain is falling; it tosses a can up and away and
 * settles into a crouch; the implant down its back lights up plate by plate.
 * Click: the picture glitches, a ring of cold light, and the world all but
 * stops: the rain hangs in the air, the can hangs at the top of its arc far
 * off to the right. It dashes a great loop through the frozen scene, snatching
 * the can on the way, leaving a stack of frozen copies of itself in cyan,
 * magenta and green, strung along a burnt-in streak of neon. It stands at
 * home, can in hand, cool, while they hang. Then the copies catch up along
 * the path and fold back into it, oldest first; the world starts again with
 * a jolt and the rain falls. It steams, overheated and a little wobbly, and
 * opens the can.
 */
const cyberReflexDash: SuperpowerDef = {
  title: 'Cyber Reflex Dash',
  costume: { body: 'pilotSuit' },
  ms: DASH_MS,
  pose(p, { q, e, k }) {
    const ms = q * DASH_MS;
    const toss = bell(ms, 100, TOSS, TOSS + 150, 600);
    const crouch = bell(ms, 500, 850, ACT, ACT + 150);
    const fire = bell(ms, ACT - 30, ACT, ACT + 120, ACT + 300);
    const ready = bell(ms, ACT + 150, ACT + 250, DASH0 - 40, DASH0);
    const skid = ms > DASH1 ? springAt((ms - DASH1) / 1_000, 2.4, 5) : 0;
    const cool = bell(ms, DASH1 + 200, DASH1 + 400, MERGE0, MERGE0 + 100);
    const merge = bell(ms, MERGE0, MERGE0 + 100, MERGE1 - 40, MERGE1);
    const jolt = bell(ms, MERGE1, MERGE1 + 30, MERGE1 + 150, MERGE1 + 350);
    const hot = bell(ms, MERGE1 + 200, MERGE1 + 500, OPEN - 100, OPEN + 100);
    const sip = bell(ms, 6_250, 6_420, 6_700, 6_880);
    blend(p, happy, toss * k);
    p.gazeY = lerp(p.gazeY, -0.8, toss * k);
    p.gazeX = lerp(p.gazeX, 0.6, toss * k);
    // Crouched and ready, eyes narrowed, the head down.
    blend(p, fierce, Math.max(crouch, fire, ready) * k);
    p.stretch -= 0.14 * crouch * k;
    p.y += 3 * crouch * k;
    p.gazeX = lerp(p.gazeX, 0.7, Math.max(crouch, ready) * k);
    p.gazeY = lerp(p.gazeY, -0.4, ready * k);
    // The click: a jerk upright, eyes thrown open.
    p.stretch += 0.12 * fire * k;
    blend(p, wide, 0.6 * fire * k);
    p.stretch -= 0.06 * ready * k;
    p.y += 1.6 * ready * k;
    // Home again with a hard stop: squashed against the way it came, springing back.
    p.stretch -= 0.16 * skid * k;
    p.rot += 10 * skid * k;
    // The hold: cool, half-lidded, glancing back along the trail.
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0.8, cool * k);
    p.gazeY = lerp(p.gazeY, -0.2, cool * k);
    // The copies fold back in: it braces, then is jolted as the last one lands.
    blend(p, squeeze, merge * 0.6 * k);
    p.x += 1.2 * Math.sin(e / 18) * merge * k;
    blend(p, wide, jolt * k);
    p.stretch += 0.12 * jolt * k;
    // Overheated: a little wobbly and flushed.
    blend(p, sad, hot * 0.5 * k);
    p.open = lerp(p.open, 0.7, hot * k);
    p.rot += 4 * Math.sin(e / 160) * hot * k;
    p.blush = lerp(p.blush, 0.9, hot * k);
    blend(p, happy, sip * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * DASH_MS;
    const wms = worldMs(ms);
    const tick = kit.every(70);
    const lx = -body.x;
    const ly = -body.y;
    const end = 1 - smoothstep(6_850, 7_150, ms);
    const s = dashS(ms);
    const dashing = ms >= DASH0 && ms < DASH1;
    const frozen = ms > ACT && ms < MERGE1;
    const caught = ms >= DASH0 && s >= CATCH_S;

    // The shots: in close on its back lighting up; cut wide on the click to take in the whole
    // frozen scene, pushing in slowly on the hanging trail; back to it when the world restarts.
    if (ms < ACT) kit.camera(1 + 0.3 * smoothstep(450, ACT, ms), 0, -12);
    else if (ms < MERGE1 + 60) kit.camera(0.47 + 0.06 * smoothstep(DASH1, MERGE0, ms), 58, -46, -3 * smoothstep(ACT, ACT + 300, ms));
    else kit.camera(0.95, 4, -8);
    // Both changes of shot are hard cuts, hidden in the glitch and the flash of the click and of the restart.
    if (kit.once('cutWide', N(ACT))) kit.cut();
    if (kit.once('cutBack', N(MERGE1 + 60))) kit.cut();

    // The world goes cold and still while the implant fires.
    const slow = bell(ms, ACT, ACT + 120, MERGE1, MERGE1 + 120);
    if (slow > 0.01) {
      kit.back('veilDark', 58 + lx, -46 + ly, 0, 1.7, 0.45 * slow);
      kit.back(Math.floor(e / 120) % 2 === 0 ? 'focusA' : 'focusB', 58 + lx, -46 + ly, 0, 2.2, 0.18 * slow);
    }

    // The implant lighting up plate by plate, flickering as it powers, then steady; it cools after.
    const power = smoothstep(450, ACT, ms) * (1 - smoothstep(MERGE1 + 300, MERGE1 + 1_100, ms));
    const flicker = ms < ACT ? (Math.floor(e / 60) % 3 === 0 ? 0.35 : 1) : 1;
    if (power > 0.01) {
      kit.back('p17Spine', 0, 0, 0, 1 + 0.03 * Math.sin(e / 50), power * flicker * (dashing ? 0 : 1));
      kit.tint('fxGreen', 0.14 * power);
    }
    if (frozen) kit.eyes('fxGreen');
    if (kit.once('whine', N(500))) kit.letter('ウィィン', -36, -42, -8);
    kit.flash(bell(ms, ACT - 5, ACT, ACT + 30, ACT + 80));
    if (kit.once('click', N(ACT))) {
      kit.jolt(2);
      kit.shout('キィン', 30, -52, 8, 'fxGreen', 1.4, 900);
      kit.spawn({ kind: 'p17SlowRing', life: 520, scale0: 0.4, scale1: 4.4 });
      kit.spawn({ kind: 'p17SlowRing', life: 650, scale0: 0.2, scale1: 3 });
    }
    // The click glitches the picture for a few frames.
    const glitch = bell(ms, ACT, ACT + 10, ACT + 90, ACT + 140) + bell(ms, MERGE1, MERGE1 + 10, MERGE1 + 60, MERGE1 + 100);
    if (glitch > 0.01) kit.front(Math.floor(e / 40) % 2 === 0 ? 'p17StaticA' : 'p17StaticB', 58 + lx, -62 + ly, 0, 1.8, 0.7 * glitch, 1.3);

    // Rain falling across the scene, hanging in the air while the implant fires.
    for (let i = 0; i < DROPS_X.length; i++) {
      const f = (DROPS_PHASE[i]! + wms / 900) % 1;
      const fadeEnds = Math.min(1, f * 6, (1 - f) * 6);
      kit.front('drop', DROPS_X[i]! + lx, -150 + 176 * f + ly, 0, 1.4, 0.85 * fadeEnds * end);
    }

    // The can: held, tossed up and away, hanging at the top of its arc, snatched on the way past.
    if (!caught) {
      if (wms > TOSS) {
        canAt(wms);
        kit.front('tinCan', CAN.x + lx, CAN.y + 6 + ly, (wms - TOSS) * 0.5, 1.4, 1);
        if (frozen && kit.every(400)) kit.spawn({ kind: 'glint', life: 380, x: CAN.x + lx + 4, y: CAN.y - 4 + ly, scale0: 0.6, scale1: 1.4 });
      } else kit.put('tinCan', 22, 10, 0, 1.4);
      if (ms < TOSS + 120) kit.hand(22 + 10 * smoothstep(TOSS - 100, TOSS + 80, ms), 10 - 12 * smoothstep(TOSS - 100, TOSS + 80, ms));
    }

    // The streak of neon burnt into the air along the way it went; it drains back with the copies.
    if (ms >= DASH0) {
      const drain = clamp01((ms - MERGE0) / (MERGE1 - MERGE0));
      const fade = (1 - smoothstep(MERGE1 - 120, MERGE1, ms)) * (0.65 + 0.12 * Math.sin(e / 40));
      for (let i = 0; i < WAY_X.length - 1; i++) {
        const s0 = Math.max(WAY_S[i]!, drain);
        const s1 = Math.min(WAY_S[i + 1]!, s);
        if (s1 <= s0) continue;
        const span = WAY_S[i + 1]! - WAY_S[i]!;
        const x0 = lerp(WAY_X[i]!, WAY_X[i + 1]!, (s0 - WAY_S[i]!) / span);
        const y0 = lerp(WAY_Y[i]!, WAY_Y[i + 1]!, (s0 - WAY_S[i]!) / span);
        const x1 = lerp(WAY_X[i]!, WAY_X[i + 1]!, (s1 - WAY_S[i]!) / span);
        const y1 = lerp(WAY_Y[i]!, WAY_Y[i + 1]!, (s1 - WAY_S[i]!) / span);
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 1) continue;
        kit.back('p17Ribbon', x0 + lx, y0 + ly, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, 1, fade, len / 100);
      }
    }

    // The trail of frozen copies: each left where the body was, hanging, then folding back in along the path.
    for (let i = 0; i < COPIES; i++) {
      // Spread over the loop short of home, so the last of them do not bury it where it stands.
      const si = 0.08 + ((i + 0.5) / COPIES) * 0.78;
      if (s < si) continue;
      const start = MERGE0 + i * MERGE_STEP;
      const u = clamp01((ms - start) / MERGE_LEN);
      if (u >= 1) continue;
      along(lerp(si, 1, u * u));
      const lean = Math.max(-14, Math.min(14, AT.heading * 0.12));
      const shimmer = 0.8 + 0.12 * Math.sin(e / 45 + i * 1.7);
      kit.front(ghostOf(i), AT.x + lx, AT.y + ly, lean, 1 - 0.3 * u, shimmer);
      if (kit.once(`in${i}`, N(start + MERGE_LEN))) kit.spawn({ kind: 'glint', life: 220, x: 4 * (kit.random() - 0.5), y: -6, scale0: 0.8, scale1: 1.6 });
    }

    // The dash itself: the body leaves its place; a stretched copy of it streaks along the path.
    if (dashing) {
      kit.fade(0);
      along(s);
      kit.front('buddy', AT.x + lx, AT.y + ly, AT.heading, 1, 1, 1.35);
      if (caught) kit.front('tinCan', AT.x + lx + 20, AT.y + ly + 10, 0, 1.4, 1);
      if (tick) kit.spawn({ kind: 'dashLine', life: 200, x: AT.x, y: AT.y + 14 * (kit.random() - 0.5), rot0: AT.heading, scale0: 1.2, scale1: 1.5 });
    }
    if (kit.once('zip', N(DASH0))) kit.shout('シュバッ', -40, -70, -6, 'fxPink', 1.5, 1_000);
    if (kit.once('home', N(DASH1))) {
      kit.spawn({ kind: 'dust', life: 600, x: 18, y: 24, vx: 50, vy: -8, scale0: 1.2, scale1: 2.6 });
      kit.spawn({ kind: 'glint', life: 300, x: 22, y: -4, scale0: 0.6, scale1: 1.6 });
    }
    if (kit.once('snatch', N(CATCH_MS))) kit.letter('パシッ', WAY_X[CAN_AT]! + 10, WAY_Y[CAN_AT]! - 30, 6);

    // The last copy folds in; time starts again with a jolt.
    kit.flash(bell(ms, MERGE1 - 5, MERGE1, MERGE1 + 70, MERGE1 + 120));
    if (kit.once('merge', N(MERGE1))) {
      kit.jolt(4);
      kit.shout('ドンッ', -44, -44, -10, 'fxCyan', 1.4, 800);
      kit.spawn({ kind: 'p17SlowRing', life: 500, scale0: 3, scale1: 0.6 });
      kit.spawn({ kind: 'shockRing', life: 400, scale0: 0.6, scale1: 2.1 });
    }
    // Overheated: steam off the top of it.
    if (tick && ms > MERGE1 + 300 && ms < 6_500 && kit.random() < 0.55) {
      kit.spawn({ kind: 'steamPuff', life: 1_000, x: -10 + 20 * kit.random(), y: -28, vx: 6 * kit.flip(), vy: -24, scale0: 0.3, scale1: 0.9 });
    }
    if (kit.once('hiss', N(MERGE1 + 500))) kit.letter('シュゥゥ…', 30, -44, 8);

    // Can in hand: held, opened, sipped.
    if (caught && !dashing) {
      const sip = bell(ms, 6_250, 6_420, 6_700, 6_880);
      const cx = lerp(22, 8, sip);
      const cy = lerp(10, 14, sip);
      kit.put('tinCan', cx, cy, lerp(0, -40, sip), 1.4, end);
      kit.hand(cx - 1, cy - 2);
      if (kit.once('open', N(OPEN))) {
        kit.shout('プシュッ', 36, -20, 10, 'paper', 1.1, 700);
        kit.spawn({ kind: 'glint', life: 300, x: 22, y: -8, scale0: 0.6, scale1: 1.2 });
      }
    }

    const mouth: [number, number] | null = ms > ACT && ms < ACT + 300 ? [0.5, 0] : ms > MERGE1 && ms < MERGE1 + 300 ? [0.5, 0] : ms > 6_250 && ms < 6_800 ? [0.2, 0] : null;
    return { mouth, head: null };
  },
};

// ── 4. the fire kick ────────────────────────────────────────────────────────

const KICK_MS = 7_600;
const F = (ms: number): number => ms / KICK_MS;
const IGNITE = 1_150;
const LAUNCH = 1_850;
const COCK = 3_050;
const SWING = 3_300;
const SWING_LEN = 150;
const KICKED = SWING + SWING_LEN;
const WAVE_LEN = 520;
const HIT = KICKED + WAVE_LEN;
const DESCEND = 4_750;
const LAND = 5_250;
const MEDIUM_AT = 5_900;
/** How high it rockets (body units, negative is up). */
const LIFT = -96;
/** The arc of the kick, degrees round its middle: from behind and above to down in front. */
const ARC_FROM = -170;
const ARC_TO = 20;
/** The straw dummy far off across the ground, and where the wave leaves the kick. */
const DUMMY_X = 160;
const KICK_GROUND = 26;
const WAVE_X0 = 34;
const DUMMY_FLIGHT: Toss = { x: DUMMY_X, y: KICK_GROUND, vx: 18, vy: -150, gravity: 560, floor: KICK_GROUND, bounce: 0.3, grip: 0.4, spin: 300 };
const DUMMY_AT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** How high it is (body units, negative is up) at real time `ms`. */
function kickHeight(ms: number): number {
  const up = clamp01((ms - LAUNCH) / 320);
  const rise = 1 - (1 - up) * (1 - up) * (1 - up);
  const down = clamp01((ms - DESCEND) / (LAND - DESCEND));
  return LIFT * rise * (1 - down * down) + 4 * Math.sin(ms / 170) * rise * (1 - down);
}

/**
 * The fire kick. It stands tense, a grin far too wide splitting its face the
 * way it does when it is nervous, sweat on its brow. It crouches; fire
 * catches under the soles of its feet and roars; it rockets straight up on
 * two jets, scorching two footprints into the ground. High in the air it
 * hangs on the jets, still grinning, draws one foot back over its head and
 * kicks: the foot sweeps over the top in a sheet of fire and throws a wave of
 * flame far across the ground into a straw dummy, which goes up and is
 * knocked flying. The jets sputter; it drops back down beside the smoking
 * footprints and hops about on a burnt foot, still grinning.
 */
const fireJetKick: SuperpowerDef = {
  title: 'Fire Jet Kick',
  ms: KICK_MS,
  pose(p, { q, e, k }) {
    const ms = q * KICK_MS;
    const tense = bell(ms, 0, 300, LAUNCH, LAUNCH + 200);
    const crouch = bell(ms, IGNITE - 300, IGNITE, LAUNCH - 30, LAUNCH);
    const launch = bell(ms, LAUNCH, LAUNCH + 40, LAUNCH + 160, LAUNCH + 380);
    const air = bell(ms, LAUNCH + 150, LAUNCH + 400, DESCEND, LAND);
    const cock = bell(ms, COCK, SWING - 40, SWING, SWING + 60);
    const kick = bell(ms, SWING - 40, SWING, KICKED + 120, KICKED + 400);
    const watch = bell(ms, KICKED + 200, HIT, DESCEND, DESCEND + 200);
    const land = bell(ms, LAND, LAND + 30, LAND + 120, LAND + 320);
    const hop = bell(ms, LAND + 400, LAND + 600, 7_000, 7_300);
    const nervous = Math.max(tense, air, hop);
    // The nervous grin: eyes too wide, brows up, trembling.
    blend(p, wide, nervous * k);
    p.slant = lerp(p.slant, 12, nervous * k);
    p.x += 0.8 * jitter(e, 31) * Math.max(tense, hop * 0.5) * k;
    // Crouched for the launch, squeezing.
    p.stretch -= 0.18 * crouch * k;
    p.y += 3.4 * crouch * k;
    blend(p, squeeze, crouch * 0.4 * k);
    // Up: stretched long by the launch, then hanging on the jets.
    p.stretch += 0.26 * launch * k;
    p.y += kickHeight(ms) * k;
    // Drawn back for the kick, then thrown forward through it.
    p.rot -= 16 * cock * k;
    p.rot += 22 * kick * k;
    blend(p, fierce, 0.6 * kick * k);
    p.gazeX = lerp(p.gazeX, 0.85, Math.max(cock, kick, watch) * k);
    p.gazeY = lerp(p.gazeY, 0.5, Math.max(kick, watch) * k);
    // Landing squash, springing back.
    p.stretch -= 0.26 * land * k;
    // Hopping on a burnt foot.
    p.y -= 7 * Math.abs(Math.sin(ms / 120)) * hop * k;
    p.rot += 6 * Math.sin(ms / 240) * hop * k;
    p.gazeY = lerp(p.gazeY, 0.7, hop * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * KICK_MS;
    const tick = kit.every(70);
    const lx = -body.x;
    const ly = -body.y;
    const end = 1 - smoothstep(7_050, 7_350, ms);
    const flickA = Math.floor(e / 55) % 2 === 0;
    const sole = flickA ? 'p17SoleA' : 'p17SoleB';

    // The shots: close on the grin; down on its feet as they catch; cut wide as it rockets up, the
    // dummy far off across the ground; the wave strikes; back to it, hopping.
    if (ms < IGNITE - 100) kit.camera(1.3 + 0.1 * smoothstep(0, IGNITE, ms), 0, 2);
    else if (ms < LAUNCH) kit.camera(1.45, 0, 16);
    else if (ms < MEDIUM_AT) kit.camera(0.5, 84, -52);
    else {
      const back = smoothstep(MEDIUM_AT, MEDIUM_AT + 750, ms);
      kit.camera(lerp(0.5, 0.92, back), lerp(84, 0, back), lerp(-52, -6, back));
    }
    // The cut wide is hard, hidden in the flash and the blast of the launch.
    if (kit.once('cutWide', F(LAUNCH))) kit.cut();
    kit.shake(1.1 * bell(ms, IGNITE + 200, LAUNCH - 300, LAUNCH - 20, LAUNCH));

    // The ground, and the straw dummy waiting far off across it.
    const field = smoothstep(LAUNCH - 1, LAUNCH, ms) * end;
    if (field > 0.01) kit.back('p17Field', lx - 60, KICK_GROUND + ly, 0, 1, field);
    const struck = ms >= HIT;
    if (field > 0.01) {
      const d = tossAt(struck ? (ms - HIT) / 1_000 : 0, DUMMY_FLIGHT, DUMMY_AT);
      kit.back(struck ? 'strawDummyBurnt' : 'strawDummy', d.x + lx, d.y + ly, struck ? Math.min(d.rot, 84) : 0, 1.3, field);
      if (struck && tick && ms < 6_000 && kit.random() < 0.6) {
        kit.spawn({ kind: 'smokePuff', life: 1_200, x: d.x + lx - 6 + 12 * kit.random(), y: d.y - 30 + ly, vx: 8, vy: -26, scale0: 0.4, scale1: 1.1 });
      }
      if (struck && ms < HIT + 900 && tick) kit.spawn({ kind: 'cinder', life: 600, x: d.x + lx, y: d.y - 24 + ly, vx: 40 * (kit.random() - 0.3), vy: -60, gravity: 120, scale0: 1.3, scale1: 0.4, spin: 300 });
    }

    // How big the flames under its feet are.
    const ignite = smoothstep(IGNITE, IGNITE + 250, ms);
    const roar = smoothstep(LAUNCH - 400, LAUNCH, ms);
    const sputter = smoothstep(DESCEND, LAND, ms);
    const jets = ignite * (1 - smoothstep(LAND - 120, LAND, ms));
    const jetScale = lerp(0.55, 1.2, roar) * (1 + 0.6 * bell(ms, LAUNCH, LAUNCH + 40, LAUNCH + 220, LAUNCH + 450)) * lerp(1, 0.5, sputter);
    const out = sputter > 0.4 && Math.floor(e / 80) % 3 === 0 ? 0.15 : 1;
    // The jets never reach below the ground: near it they are cut short and the fire spills
    // sideways along it instead; high up they run full length.
    const room = KICK_GROUND - body.y - 28.5;
    const reach = (scale: number): number => Math.min(scale, Math.max(0.12, room / 40));
    const spill = jets * (1 - clamp01(room / 30)) * (ms < LAND + 200 ? 1 : 0);
    if (spill > 0.05 && tick) {
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'cinder', life: 520, x: side * (10 + 4 * kit.random()), y: KICK_GROUND - body.y - 3, vx: side * (70 + 70 * kit.random()), vy: -18 - 20 * kit.random(), gravity: 260, floor: KICK_GROUND - body.y, bounce: 0.3, scale0: 1.3 * spill, scale1: 0.3, spin: 300 });
      }
    }
    if (spill > 0.05) kit.front('p17Footprint', lx, KICK_GROUND + ly - 1, 0, 2.2 * spill, 0.9 * spill * out);
    if (jets > 0.01) kit.tint('fxOrange', 0.14 * jets * out);

    // The kicking foot drawn back over its head, then swept over the top in an arc; the other hangs below.
    const swing = clamp01((ms - SWING) / SWING_LEN);
    const kicking = ms > COCK && ms < KICKED + 450;
    const burnt = ms > LAND + 300;
    const foot = burnt ? 'p17SootFoot' : 'foot';
    const hop = ms > LAND + 400 && ms < 7_100;
    const lifted = hop && Math.floor(ms / 340) % 2 === 0;
    kit.put(foot, -10, 27 - (lifted ? 7 : 0), 0, 1.2, end);
    if (jets > 0.01) kit.front(sole, -10, 28.5, 0, reach(jetScale) * jets, out);
    if (kicking) {
      const wind = smoothstep(COCK, SWING - 30, ms) * (1 - swing);
      const a = ((ms < SWING ? lerp(90, ARC_FROM, wind) : lerp(ARC_FROM, ARC_TO, swing * swing * (3 - 2 * swing))) * Math.PI) / 180;
      const back = smoothstep(KICKED, KICKED + 400, ms);
      const fx = lerp(36 * Math.cos(a), 10, back);
      const fy = lerp(36 * Math.sin(a), 27, back);
      kit.put('foot', fx, fy, (a * 180) / Math.PI + 90, 1.35);
      if (jets > 0.01) kit.front(sole, fx, fy + 1, (a * 180) / Math.PI - 90 + 180 * back, jetScale * jets * 1.15, out);
    } else {
      kit.put(foot, 10, 27 - (!lifted && hop ? 7 : 0), 0, 1.2, end);
      if (jets > 0.01) kit.front(sole, 10, 28.5, 0, reach(jetScale) * jets, out);
    }

    // Fire catching under its feet.
    if (kit.once('catch', F(IGNITE))) {
      kit.shout('ボッ', 30, 6, 8, 'fxOrange', 1.2, 700);
      kit.spawn({ kind: 'glint', life: 300, x: -10, y: 22, scale0: 0.6, scale1: 1.6 });
      kit.spawn({ kind: 'glint', life: 300, x: 10, y: 22, scale0: 0.6, scale1: 1.6 });
    }
    // Embers off the jets while they roar.
    if (tick && jets > 0.5 && sputter < 0.6 && room > 24) {
      kit.spawn({ kind: 'cinder', life: 600, x: 10 * kit.flip(), y: 34 + 10 * kit.random(), vx: 40 * (kit.random() - 0.5), vy: 70, gravity: 200, floor: KICK_GROUND - body.y, bounce: 0.3, scale0: 1.2, scale1: 0.4, spin: 300 });
    }
    // Footprints scorched into the ground where it took off; they smoke for the rest of it.
    const prints = smoothstep(LAUNCH - 150, LAUNCH + 100, ms) * end;
    if (prints > 0.01) {
      kit.back('p17Footprint', -10 + lx, KICK_GROUND + ly, 0, 1.4, prints);
      kit.back('p17Footprint', 10 + lx, KICK_GROUND + ly, 0, 1.4, prints);
      if (tick && ms > LAUNCH + 300 && ms < DESCEND && kit.random() < 0.35) {
        kit.spawn({ kind: 'smokePuff', life: 1_300, x: lx + 10 * kit.flip(), y: 22 + ly, vy: -20, vx: 4, scale0: 0.3, scale1: 0.9 });
      }
    }
    // The launch: a blast of flame and smoke off the ground, and a ring.
    kit.flash(0.7 * bell(ms, LAUNCH - 5, LAUNCH, LAUNCH + 40, LAUNCH + 90));
    if (kit.once('launch', F(LAUNCH))) {
      kit.jolt(5);
      kit.shout('ドンッ', -60, -10, -10, 'fxOrange', 1.6, 900);
      kit.spawn({ kind: 'p17FireBurst', life: 380, x: 0, y: 6, scale0: 0.5, scale1: 0.66 });
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'smokePuff', life: 1_300, x: side * 14, y: 24, vx: side * (70 + 26 * i), vy: -14 - 6 * i, drag: 2.4, scale0: 0.7, scale1: 1.7 });
      }
    }
    if (kit.once('grin', F(300))) kit.sweat();
    if (kit.once('grin2', F(900))) kit.sweat();
    if (kit.once('grin3', F(LAUNCH + 800))) kit.sweat();

    // The kick: the sweep of fire round it, an impact frame, and the wave thrown across the ground.
    const sweep = bell(ms, SWING + 20, KICKED - 20, KICKED + 60, KICKED + 260);
    if (sweep > 0.01) kit.front('p17FireArc', 0, 0, 0, 1.15, sweep);
    kit.flash(bell(ms, KICKED - 20, KICKED, KICKED + 30, KICKED + 80));
    if (kit.once('kick', F(KICKED))) {
      kit.jolt(3);
      kit.shout('ゴオォッ', -40, -60, -8, 'fxRed', 1.7, 1_000);
    }
    if (ms > KICKED - 20 && ms < HIT) {
      const u = clamp01((ms - KICKED) / WAVE_LEN);
      const k2 = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
      const sx = WAVE_X0;
      const sy = kickHeight(KICKED) - 4;
      const wx = lerp(sx, DUMMY_X - 14, k2);
      const wy = lerp(sy, KICK_GROUND - 26, k2);
      const heading = (Math.atan2(KICK_GROUND - 26 - sy, DUMMY_X - 14 - sx) * 180) / Math.PI;
      const flick = Math.floor(e / 60) % 2 === 0 ? 1 : 0.93;
      kit.front('p17FireWave', wx + lx, wy + ly, heading, (1.1 + 0.5 * u) * flick, smoothstep(0, 0.08, u));
      if (tick) kit.spawn({ kind: 'cinder', life: 500, x: wx + lx - 14, y: wy + ly + 20 * (kit.random() - 0.5), vx: -30, vy: 20, scale0: 1.4, scale1: 0.4, spin: 200 });
    }

    // The wave strikes: a white flash, a burst of fire, the dummy goes up and is knocked flying.
    const strike = bell(ms, HIT - 10, HIT, HIT + 50, HIT + 120);
    if (strike > 0.01) kit.front('veilWhite', DUMMY_X + lx, -60 + ly, 0, 0.7, strike);
    const burst = bell(ms, HIT, HIT + 40, HIT + 200, HIT + 420);
    if (burst > 0.01) kit.front('p17FireBurst', DUMMY_X + lx, KICK_GROUND - 46 + ly, 0, 1.3 + 0.3 * smoothstep(HIT, HIT + 500, ms), burst);
    if (kit.once('hit', F(HIT))) {
      kit.jolt(6);
      kit.shout('ドガァッ', DUMMY_X - 50, -70, 8, 'fxOrange', 1.8, 1_100);
      // A soft ring of heat, not a hard white circle, kept above the ground.
      kit.spawn({ kind: 'p17HeatRing', life: 520, x: DUMMY_X + lx, y: KICK_GROUND - 48 + ly, scale0: 0.5, scale1: 1.5 });
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'pebble', life: 2_400, x: DUMMY_X + lx, y: KICK_GROUND - 4 + ly, vx: -60 + 160 * kit.random(), vy: -(90 + 140 * kit.random()), gravity: 520, floor: KICK_GROUND + ly, bounce: 0.4, scale0: 1, scale1: 0.9, spin: 300 * kit.flip() });
      }
    }

    // The jets sputter out; back down beside the smoking prints, hopping on a burnt foot.
    if (kit.once('land', F(LAND))) {
      kit.jolt(3);
      kit.letter('スタッ', -24, -40, -6);
      kit.spawn({ kind: 'dust', life: 500, x: -20, y: 24, vx: -40, vy: -6, scale0: 1.1, scale1: 2.2 });
      kit.spawn({ kind: 'dust', life: 500, x: 20, y: 24, vx: 40, vy: -6, scale0: 1.1, scale1: 2.2 });
    }
    if (kit.once('hot', F(MEDIUM_AT + 300))) kit.shout('アチチッ', -38, -44, -10, 'fxOrange', 1.2, 1_200);
    // A wisp off the burnt foot, drifting away to the side, clear of its face.
    if (burnt && tick && ms < 6_600 && kit.random() < 0.5) {
      const side = lifted ? -1 : 1;
      kit.spawn({ kind: 'smokePuff', life: 800, x: side * 16, y: 24, vy: -10, vx: side * 26, scale0: 0.25, scale1: 0.6 });
    }

    // The grin never leaves its face, except for the instant of the kick's yell.
    const yell = ms > KICKED - 30 && ms < KICKED + 250;
    if (!yell && ms < 7_200) {
      const ex = (body.eyes[0].x + body.eyes[1].x) / 2;
      const ey = (body.eyes[0].y + body.eyes[1].y) / 2;
      kit.front('p17Grin', ex, ey + 13.6, body.rot * 0.9, 1 + 0.04 * Math.sin(e / 70), end);
    }
    const mouth: [number, number] | null = yell ? [0.8, 0.2] : ms < 7_200 ? [0, 0.4] : null;
    return { mouth, head: null };
  },
};

// ── 5. the clean freak ──────────────────────────────────────────────────────

const CLEAN_MS = 8_800;
const C = (ms: number): number => ms / CLEAN_MS;
const LAY0 = 350;
const LAID = 750;
const TIE = 1_250;
const MASK_ON = 1_550;
const GRAB_BROOM = 1_850;
const SWEEP0 = 2_000;
const SWEEP1 = 3_950;
const SCRUB0 = 4_050;
const CLEARED = 4_650;
const SCRUB1 = 4_950;
const POLISH1 = 5_350;
const GLEAM = 5_400;
const TOUCH0 = 5_950;
const TOUCH1 = 6_400;
const LOOK = 6_600;
const NARROW = 6_800;
const REWIPE = 7_150;
const TEA = 7_500;
const SIP0 = 7_800;
const SIP1 = 8_050;
const CLEAN_OUT = 8_200;
/** The room, in units from where it stands: the window high on the left, the shelf on the right. */
const WINDOW_X = -64;
const WINDOW_Y = -46;
const SHELF_X = 32;
const SHELF_Y = -12;
const SHELF_LEN = 44;
/** Where the blades are laid down: side by side on the floor to its left, grips to the left. */
const BLADE_X = -96;
const BLADE_Y = [23.4, 20] as const;
/** The dust bunnies lying about the floor. */
const BUNNIES_X = [-40, -14, 18, 44] as const;

/** The three furious passes of the broom across the floor: [ms, where it stands]. */
const PASSES: readonly (readonly [number, number])[] = [
  [SWEEP0, 0],
  [SWEEP0 + 150, 8],
  [SWEEP0 + 620, -46],
  [SWEEP0 + 720, -46],
  [SWEEP0 + 1_250, 46],
  [SWEEP0 + 1_350, 46],
  [SWEEP0 + 1_800, -6],
  [SWEEP1, 0],
];
/** Where it stands while sweeping, and which way it is going (-1, 0, 1). */
const SWEEP = { x: 0, dir: 0 };
function sweepAt(ms: number): void {
  SWEEP.x = 0;
  SWEEP.dir = 0;
  if (ms <= SWEEP0 || ms >= SWEEP1) return;
  for (let i = 0; i < PASSES.length - 1; i++) {
    const [t0, x0] = PASSES[i]!;
    const [t1, x1] = PASSES[i + 1]!;
    if (ms < t1) {
      SWEEP.x = lerp(x0, x1, smoothstep(t0, t1, ms));
      SWEEP.dir = Math.abs(x1 - x0) > 20 ? Math.sign(x1 - x0) : 0;
      return;
    }
  }
}
/** The broom's head on the floor, ahead of it as it goes. */
const BROOM_REACH = 33;
/** When the broom reaches each dust bunny, worked out once from the passes. */
const BUNNY_GONE: readonly number[] = BUNNIES_X.map((bx) => {
  for (let ms = SWEEP0; ms < SWEEP1; ms += 10) {
    sweepAt(ms);
    if (SWEEP.dir !== 0 && Math.abs(SWEEP.x + SWEEP.dir * BROOM_REACH - bx) < 7) return ms;
  }
  return SWEEP1;
});

/**
 * The clean freak. A dusty, shut-up old room: grimy window, cobweb, dust
 * hanging in the air, dust bunnies on the floor. It lays its two long blades
 * down neatly side by side, ties a white kerchief over its head and a cloth
 * over its mouth, takes up a broom, and sweeps: three furious passes across
 * the floor in clouds of dust. It scrubs the window clear, cobweb and all,
 * polishes itself, and the room gleams. Then it runs one finger along the
 * shelf, holds it up, finds one speck, and its eyes narrow. A blur of the rag
 * along the shelf; then, cloth pulled down, it drinks tea from a cup held by
 * the rim from above.
 */
const franticCleaningSweep: SuperpowerDef = {
  title: 'Frantic Cleaning Sweep',
  costume: { body: 'apron' },
  ms: CLEAN_MS,
  pose(p, { q, e, k }) {
    const ms = q * CLEAN_MS;
    const flat = bell(ms, 100, 400, CLEAN_OUT, CLEAN_MS - 100);
    const lay = bell(ms, LAY0, LAY0 + 200, LAID, LAID + 150);
    const tie = bell(ms, TIE - 300, TIE - 100, MASK_ON, MASK_ON + 150);
    const sweeping = bell(ms, SWEEP0, SWEEP0 + 100, SWEEP1 - 150, SWEEP1);
    const scrub = bell(ms, SCRUB0, SCRUB0 + 150, SCRUB1 - 100, SCRUB1 + 100);
    const polish = bell(ms, SCRUB1, SCRUB1 + 100, POLISH1 - 80, POLISH1);
    const gleam = bell(ms, GLEAM, GLEAM + 120, TOUCH0 - 300, TOUCH0);
    const reach = bell(ms, TOUCH0 - 300, TOUCH0, TOUCH1, LOOK);
    const look = bell(ms, LOOK - 100, LOOK + 50, TEA - 200, TEA);
    const narrow = bell(ms, NARROW, NARROW + 80, REWIPE - 50, REWIPE + 100);
    const tea = bell(ms, TEA, TEA + 200, CLEAN_OUT, CLEAN_MS - 100);
    const sip = bell(ms, SIP0, SIP0 + 150, SIP1, SIP1 + 150);
    // Deadpan all the way through: flat, level lids.
    blend(p, halfLid, flat * k);
    p.slant = lerp(p.slant, -5, flat * k);
    // Laying the blades down, eyes on them.
    p.y += 2.4 * lay * k;
    p.stretch -= 0.05 * lay * k;
    p.gazeX = lerp(p.gazeX, -0.8, lay * k);
    p.gazeY = lerp(p.gazeY, 0.7, lay * k);
    // Tying the kerchief: a little tug up straight.
    p.stretch += 0.05 * tie * k;
    // Sweeping: hurtling back and forth, leaning into each pass, bobbing with every stroke.
    sweepAt(ms);
    p.x += SWEEP.x * sweeping * k;
    p.rot += 9 * SWEEP.dir * sweeping * k;
    p.y += (1 + 1.4 * Math.sin(e / 32)) * sweeping * k;
    p.gazeX = lerp(p.gazeX, 0.8 * SWEEP.dir, sweeping * k);
    p.gazeY = lerp(p.gazeY, 0.65, sweeping * k);
    blend(p, fierce, 0.4 * sweeping * k);
    // Up at the window, bouncing as it scrubs.
    p.x -= 34 * scrub * k;
    p.y -= (20 + 3 * Math.abs(Math.sin(e / 70))) * scrub * k;
    p.gazeX = lerp(p.gazeX, -0.7, scrub * k);
    p.gazeY = lerp(p.gazeY, -0.6, scrub * k);
    // Polishing itself: squeaking, wobbling.
    p.rot += 5 * Math.sin(e / 40) * polish * k;
    p.stretch += 0.05 * Math.sin(e / 28) * polish * k;
    blend(p, squeeze, 0.6 * polish * k);
    p.hi += 0.7 * smoothstep(SCRUB1, POLISH1, ms) * (1 - smoothstep(CLEAN_OUT, CLEAN_MS, ms)) * k;
    // Gleaming: a small satisfied straightening.
    p.stretch += 0.04 * gleam * k;
    // The inspection: eyes on the finger along the shelf, then on the finger held up.
    p.gazeX = lerp(p.gazeX, 0.85, reach * k);
    p.gazeY = lerp(p.gazeY, -0.25, reach * k);
    p.gazeX = lerp(p.gazeX, 0.55, look * k);
    p.gazeY = lerp(p.gazeY, -0.45, look * k);
    // The speck: the eyes narrow to slits.
    blend(p, fierce, narrow * k);
    p.lid = lerp(p.lid, 0.72, narrow * k);
    p.x += 0.6 * jitter(e, 9) * narrow * k;
    // Tea: eyes shut on the sip.
    p.gazeX = lerp(p.gazeX, 0.3, tea * k);
    p.open = lerp(p.open, 0.15, sip * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * CLEAN_MS;
    const lx = -body.x;
    const ly = -body.y;
    const tick = kit.every(70);
    const room = smoothstep(0, 300, ms) * (1 - smoothstep(CLEAN_OUT, CLEAN_OUT + 300, ms));
    sweepAt(ms);
    const sweeping = ms > SWEEP0 && ms < SWEEP1;
    const clean = smoothstep(CLEARED - 250, CLEARED + 100, ms);
    const gleam = smoothstep(GLEAM - 100, GLEAM + 200, ms);

    // The shots: the dusty room; wide for the sweeping; the room gleaming; in on the shelf;
    // close on the finger and the eyes; back for tea.
    if (ms < GRAB_BROOM) kit.camera(0.74, -8, -18);
    else if (ms < GLEAM) kit.camera(0.6, ms > SCRUB0 - 100 && ms < SCRUB1 ? -18 : -6, -20);
    else if (ms < TOUCH0 - 450) kit.camera(0.72, -6, -18);
    else if (ms < LOOK) {
      // A slow push in on the shelf as the finger goes along it.
      const push = smoothstep(TOUCH0 - 450, TOUCH0 + 350, ms);
      kit.camera(lerp(0.72, 1.3, push), lerp(-6, 40, push), lerp(-18, -16, push));
    } else if (ms < REWIPE - 150) {
      // In on the finger and the eyes as they narrow.
      const close = smoothstep(LOOK, NARROW + 100, ms);
      kit.camera(lerp(1.3, 1.5, close), lerp(40, 14, close), -10);
    } else if (ms < TEA) {
      // Eased back out with the blur of the rag.
      const out = smoothstep(REWIPE - 150, REWIPE + 350, ms);
      kit.camera(lerp(1.5, 0.95, out), lerp(14, 26, out), -12);
    } else kit.camera(lerp(0.95, 1, smoothstep(TEA, TEA + 400, ms)), lerp(26, 2, smoothstep(TEA, TEA + 400, ms)), -8);

    // The room: an old stone wall, floorboards, a window, a shelf; dust hanging in the air until it is clean.
    kit.back('p17Wall', lx, 26 + ly, 0, 1, room);
    kit.back('p17Floor', lx, 26 + ly, 0, 1, room);
    const shine = bell(ms, GLEAM, GLEAM + 150, GLEAM + 500, GLEAM + 900);
    if (gleam > 0.01) kit.back('p17FloorShine', lx + 30 * smoothstep(GLEAM, GLEAM + 900, ms), 26 + ly, 0, 1, Math.max(0.35 * gleam, shine) * room);
    if (clean < 0.99) kit.back('p17WindowDusty', WINDOW_X + lx, WINDOW_Y + ly, 0, 1, (1 - clean) * room);
    if (clean > 0.01) kit.back('p17WindowClean', WINDOW_X + lx, WINDOW_Y + ly, 0, 1, clean * room);
    if (gleam > 0.01) kit.back('p17Shaft', WINDOW_X + lx, WINDOW_Y + ly, 0, 1, 0.9 * gleam * room);
    kit.back('p17Shelf', SHELF_X + lx, SHELF_Y + ly, 0, 1, room);
    const shelfDust = 1 - smoothstep(SWEEP1 - 200, SWEEP1, ms);
    if (shelfDust > 0.01) kit.back('p17ShelfDust', SHELF_X + lx, SHELF_Y + ly, 0, 1, shelfDust * room);
    const haze = (1 - 0.45 * smoothstep(SWEEP0, SWEEP1, ms) - 0.55 * smoothstep(SCRUB1, GLEAM + 200, ms)) * room;
    if (haze > 0.01) kit.back('p17Haze', lx, -30 + ly, 0, 1, haze);
    // Motes drifting in the stale air.
    if (tick && haze > 0.4 && kit.random() < 0.5) {
      kit.spawn({ kind: 'dust', life: 1_600, x: lx - 90 + 180 * kit.random(), y: ly - 70 + 80 * kit.random(), vx: 6 * kit.flip(), vy: 4, scale0: 0.5, scale1: 0.8 });
    }

    // The two blades: held at its sides, then laid down side by side on the floor.
    const laid = smoothstep(LAY0, LAID, ms);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const hx = 27 * side;
      const hy = 8;
      const x = lerp(hx, BLADE_X + lx + (i === 0 ? 0 : 3), laid);
      const y = lerp(hy, BLADE_Y[i]! + ly, laid) - 10 * Math.sin(Math.PI * laid);
      const rot = lerp(side > 0 ? 18 : 162, 0, laid);
      kit.back('p17Blade', x, y, rot, 1, room);
      if (ms < LAID) kit.hand(x, y);
    }
    if (kit.once('clank', C(LAID))) {
      kit.shout('カチャ', BLADE_X + 30 + lx, 4 + ly, -6, 'paper', 1, 800);
      kit.spawn({ kind: 'p17DustPlume', life: 700, x: BLADE_X + 26 + lx, y: 26 + ly, vx: -10, vy: -6, scale0: 0.3, scale1: 0.8 });
    }

    // The kerchief, tied on with a tug, then the cloth over its mouth.
    if (ms > LAID && ms < GRAB_BROOM) {
      const up = bell(ms, LAID, TIE - 200, MASK_ON - 150, MASK_ON);
      const toMouth = smoothstep(TIE + 50, MASK_ON - 100, ms);
      kit.hand(lerp(-24, -20, up), lerp(lerp(12, -24, up), 10, toMouth));
      kit.hand(lerp(24, 27, up), lerp(lerp(12, -20, up), 10, toMouth) - 4 * Math.abs(Math.sin(e / 40)) * up);
    }
    if (kit.once('tie', C(TIE))) kit.shout('キュッ', 36, -46, 8, 'paper', 1.1, 800);
    // The cloth over its mouth: tied on, worn through all the cleaning, pulled down for tea.
    const mask = smoothstep(MASK_ON - 120, MASK_ON, ms);
    const down = smoothstep(TEA - 250, TEA, ms);
    if (mask > 0.01 && down < 0.99) kit.front('p17Mask', 0, 8 * down, body.rot * 0.85, 1, mask * (1 - down));
    if (kit.once('mask', C(MASK_ON))) kit.letter('キュッ', -42, 6, -8);

    // The broom: leaning by the shelf, grabbed, and driven across the floor in a fury.
    if (ms < GRAB_BROOM - 120 || ms > SWEEP1 + 200) {
      // Leaning against the wall under the shelf.
      kit.back('p17Broom', 84 + lx, -12 + ly, 12, 1.25, room);
    } else {
      const dir = sweeping && SWEEP.dir !== 0 ? SWEEP.dir : 1;
      const flick = sweeping ? 14 * Math.sin(e / 28) : 0;
      const rot = -dir * 34 + flick;
      const r = (rot * Math.PI) / 180;
      // Held low and well out ahead, so the straw head drives along the boards in front of it.
      const ox = dir * 22;
      const oy = -6;
      const grab = smoothstep(GRAB_BROOM - 120, GRAB_BROOM + 80, ms);
      const bx = lerp(84 + lx, ox, grab);
      const by = lerp(-12 + ly, oy, grab);
      // Behind the body, so the handle never crosses its face; the hands hold it in front.
      kit.back('p17Broom', bx, by, lerp(12, rot, grab), 1.25, room);
      kit.hand(bx + 18 * Math.sin(r), by - 18 * Math.cos(r));
      kit.hand(bx - 2 * Math.sin(r), by + 2 * Math.cos(r));
      if (sweeping && SWEEP.dir !== 0) {
        // A smear of straw behind it, dust kicked ahead in clouds, speed lines.
        kit.front('p17BroomSmear', ox + dir * 4, oy, 0, 1, 0.8);
        if (tick) {
          kit.spawn({ kind: 'p17DustPlume', life: 900, x: ox + dir * 34, y: 26, vx: dir * (70 + 60 * kit.random()), vy: -16 - 12 * kit.random(), drag: 2, scale0: 0.35, scale1: 1 + 0.4 * kit.random() });
          kit.spawn({ kind: 'speedTrail', life: 220, x: -dir * 30, y: -10 + 26 * kit.random(), rot0: dir > 0 ? 180 : 0, scale0: 1, scale1: 1.2 });
        }
      }
    }
    if (kit.once('sweep', C(SWEEP0 + 150))) kit.shout('ザザザザッ', -6, -62, -6, 'paper', 1.35, 1_600);

    // The dust bunnies, each swept off the floor as the broom reaches it.
    for (let i = 0; i < BUNNIES_X.length; i++) {
      const gone = BUNNY_GONE[i]!;
      if (ms < gone) kit.front('p17DustBunny', BUNNIES_X[i]! + lx, 26 + ly, 0, 1.2, room);
      if (kit.once(`bunny${i}`, C(gone))) {
        sweepAt(gone);
        const dir = SWEEP.dir || 1;
        kit.spawn({ kind: 'p17DustBunny', life: 700, x: BUNNIES_X[i]! + lx, y: 22 + ly, vx: dir * 180, vy: -140, gravity: 500, spin: dir * 600, scale0: 1.2, scale1: 0.9 });
      }
    }

    // Up at the window with the rag, scrubbing it clear, cobweb and all.
    if (ms > SCRUB0 - 50 && ms < POLISH1) {
      const atWindow = ms < SCRUB1;
      const cx = atWindow ? WINDOW_X + lx + 9 * Math.cos(e / 34) : -8 + 12 * Math.cos(e / 38);
      const cy = atWindow ? WINDOW_Y + ly + 8 * Math.sin(e / 34) : -4 + 10 * Math.sin(e / 38);
      kit.put('p17Rag', cx, cy, 20 * Math.sin(e / 40), 1.25);
      kit.hand(cx + 1, cy + 1);
      kit.hand(atWindow ? 22 : 24, atWindow ? 4 : 10);
      if (tick && atWindow && kit.random() < 0.7) {
        kit.spawn({ kind: 'smokePuff', life: 600, x: cx, y: cy, vx: 30 * kit.flip(), vy: 10, scale0: 0.25, scale1: 0.6 });
      }
      if (tick && !atWindow) kit.spawn({ kind: 'glint', life: 380, x: -20 + 40 * kit.random(), y: -20 + 40 * kit.random(), scale0: 0.4, scale1: 1.2 });
    }
    if (kit.once('scrub', C(SCRUB0 + 100))) kit.shout('キュキュキュッ', WINDOW_X + 20 + lx, WINDOW_Y - 34 + ly, -6, 'paper', 1.1, 1_000);
    if (kit.once('web', C(CLEARED))) kit.spawn({ kind: 'smokePuff', life: 700, x: WINDOW_X + 16 + lx, y: WINDOW_Y - 18 + ly, vy: -10, scale0: 0.6, scale1: 1.4 });
    if (kit.once('polish', C(SCRUB1 + 80))) kit.letter('キュッキュッ', 34, -34, 8);

    // The room gleams.
    if (kit.once('gleam', C(GLEAM))) {
      kit.shout('ピカーン', 30, -64, 8, 'fxGold', 1.35, 1_200);
      for (let i = 0; i < 8; i++) {
        const gx = -80 + 160 * (i / 7);
        kit.spawn({ kind: 'glint', life: 900, x: gx + lx, y: (i % 2 === 0 ? 22 : -40 + 30 * kit.random()) + ly, scale0: 0.4, scale1: 1.8, spin: 120 });
      }
    }
    if (tick && ms > GLEAM && ms < TOUCH0 - 450 && kit.random() < 0.5) {
      kit.spawn({ kind: 'glint', life: 600, x: lx - 80 + 160 * kit.random(), y: ly - 70 + 96 * kit.random(), scale0: 0.4, scale1: 1.3 });
    }

    // The inspection: one finger drawn along the shelf, turned up and held before its eyes.
    if (ms > TOUCH0 - 300 && ms < TEA - 100) {
      const reach = smoothstep(TOUCH0 - 300, TOUCH0, ms);
      const slide = smoothstep(TOUCH0, TOUCH1, ms);
      const lift = smoothstep(TOUCH1, LOOK, ms);
      const sx = SHELF_X + 4 + (SHELF_LEN - 18) * slide + lx;
      const sy = SHELF_Y - 11 + ly;
      const fx = lerp(lerp(24, sx, reach), 33, lift);
      const fy = lerp(lerp(10, sy, reach), 4, lift);
      const fade = 1 - smoothstep(TEA - 250, TEA - 100, ms);
      kit.front('p17Finger', fx, fy, lerp(180, -8, lift), 1.3, fade);
      kit.hand(-24, 12);
      if (ms > TOUCH1) kit.front('p17Speck', fx - 2.4, fy - 15.6, 0, 2.2 + 0.7 * bell(ms, NARROW, NARROW + 60, NARROW + 160, NARROW + 360), fade);
      if (slide > 0.05 && slide < 0.95 && tick) kit.spawn({ kind: 'glint', life: 300, x: sx + 4, y: SHELF_Y - 2 + ly, scale0: 0.4, scale1: 0.9 });
    }
    if (kit.once('swipe', C(TOUCH0))) kit.letter('スーッ', SHELF_X + 22 + lx, SHELF_Y - 26 + ly, 6);
    // The speck: a dark focus on the eyes, a vein, a click of the tongue.
    const glare = bell(ms, NARROW, NARROW + 80, REWIPE - 60, REWIPE + 60);
    if (glare > 0.01) {
      // A soft dark hush round its head, kept clear of the ground.
      kit.back('veilDark', 0, -16, 0, 0.36, 0.55 * glare);
      kit.front('p17Vein', -20, -20, 0, popOut((ms - NARROW) / 160) * 1.1, glare);
    }
    if (kit.once('tch', C(NARROW + 120))) kit.shout('チッ', -34, -36, -8, 'paper', 1.4, 900);

    // Again, at once: the rag a blur along the shelf.
    const rewipe = clamp01((ms - REWIPE) / 160);
    if (ms > REWIPE - 60 && ms < REWIPE + 260) {
      const rx = SHELF_X + 4 + SHELF_LEN * rewipe + lx;
      kit.front('p17Rag', rx, SHELF_Y - 4 + ly, 0, 1.2, 1 - smoothstep(REWIPE + 160, REWIPE + 260, ms));
      kit.front('p17BroomSmear', rx - 30, SHELF_Y - 34 + ly, 0, 0.7, 0.6 * (1 - rewipe));
    }
    if (kit.once('rewipe', C(REWIPE))) {
      kit.shout('シュッ', SHELF_X + 30 + lx, SHELF_Y - 22 + ly, 8, 'paper', 1.2, 700);
      kit.spawn({ kind: 'glint', life: 500, x: SHELF_X + SHELF_LEN + lx, y: SHELF_Y - 4 + ly, scale0: 0.6, scale1: 1.8, spin: 120 });
    }

    // Tea, held by the rim from above.
    if (ms > TEA - 100) {
      const up = smoothstep(TEA - 100, TEA + 200, ms) * (1 - smoothstep(CLEAN_OUT, CLEAN_OUT + 300, ms));
      const sip = bell(ms, SIP0, SIP0 + 150, SIP1, SIP1 + 150);
      kit.front('p17Teacup', lerp(31, 8, sip), lerp(13, 12, sip), lerp(0, -16, sip), 1.2, up);
      kit.hand(-24, 12);
      if (tick && up > 0.5 && sip < 0.5 && kit.random() < 0.5) {
        kit.spawn({ kind: 'steam', life: 900, x: 31, y: 0, vy: -10, scale0: 0.6, scale1: 0.9 });
      }
    }
    if (kit.once('sip', C(SIP0 + 150))) kit.letter('ズズ…', 34, -24, 8);

    const mouth: [number, number] | null = ms > TEA + 100 && ms < SIP0 ? [0.04, 0] : null;
    return { mouth, head: ms > TIE - 120 && ms < CLEAN_OUT ? 'p17KerchiefBare' : null };
  },
};

// ── 6. the pitch ────────────────────────────────────────────────────────────

const PITCH_MS = 8_600;
const P = (ms: number): number => ms / PITCH_MS;
const REACH = 250;
const GRAB = 650;
const LIFTED = 1_250;
const CRACK = 1_850;
const CRUSH = 2_300;
/** The hit-stop at the crush: everything holds still for a moment. */
const STILL = 90;
const WIDE = 2_700;
const SET = 2_950;
const KNEE = 3_250;
const TOP = 3_600;
const STRIDE = 3_950;
const THROW = 4_120;
const THROW_END = 4_280;
const RELEASE = THROW + 0.6 * (THROW_END - THROW);
const UPRIGHT = 5_100;
const STEAM = 5_800;
const MEDIUM = 6_250;
const SPECS = 6_900;
const PUSH = 7_450;
const OUT = 8_250;
/** The ground, and the stack of boulders on its left, in units from where it stands. */
const GROUND = 26;
const PILE_X = -64;
/** Where the boulder it takes sits on the stack. */
const ROCK0_X = PILE_X + 12;
const ROCK0_Y = GROUND - 38;
/** Where the stones leave its hand, and how hard they fall. */
const REL_X = 30;
const REL_Y = -40;
const STONE_G = 520;
/** The far row of trees across the field. */
const TREES_X = [128, 160, 192, 224] as const;
const TREES_S = [0.9, 1.05, 0.85, 0.98] as const;

/** A repeatable 0..1 from two numbers, for laying out the spray. */
const hash = (i: number, seed: number): number => {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43_758.5453;
  return v - Math.floor(v);
};

interface Stone {
  toss: Toss;
  /** When it first hits the ground, ms into the move. */
  lands: number;
  size: number;
}
/** The spray: the first four are the stones that find the trees; the rest scatter across the field. */
const STONES: readonly Stone[] = Array.from({ length: 20 }, (_, i) => {
  const tree = i < TREES_X.length;
  const x = tree ? TREES_X[i]! - 4 : 104 + 120 * hash(i, 1);
  const t = tree ? 0.42 + 0.045 * i : 0.34 + 0.34 * hash(i, 2);
  const floor = GROUND - 3;
  const toss: Toss = {
    x: REL_X,
    y: REL_Y,
    vx: (x - REL_X) / t,
    vy: (floor - REL_Y - 0.5 * STONE_G * t * t) / t,
    gravity: STONE_G,
    floor,
    bounce: 0.28,
    grip: 0.45,
    spin: (hash(i, 3) - 0.5) * 1_400,
  };
  return { toss, lands: RELEASE + t * 1_000, size: 0.9 + 0.8 * hash(i, 4) };
});
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
/** The first stone down. */
const FIRST_LAND = Math.min(...STONES.map((s) => s.lands));
/** Where the boulder is held overhead, from the body's centre. */
const HOLD_X = 2;
const HOLD_Y = -50;
/** How big the boulder is: bigger than its own head. */
const ROCK_S = 1.3;
/** When each tree is struck: when its stone lands. */
const treeHit = (i: number): number => STONES[i]!.lands;

/** Where the throwing hand is (from the body's centre): the set, the hands over its head, cocked, over the top, through. Writes into AT. */
function pitchHand(ms: number): void {
  if (ms < KNEE) {
    // From over its head, where the boulder broke, down to the set: hands together low in front.
    const u = smoothstep(CRUSH + 250, SET, ms);
    AT.x = lerp(HOLD_X + 12, 16, u);
    AT.y = lerp(HOLD_Y + 4, 14, u);
    return;
  }
  if (ms < STRIDE) {
    // The hands rise together over its head as the knee comes up.
    const u = smoothstep(KNEE, TOP, ms);
    AT.x = lerp(16, 4, u);
    AT.y = lerp(14, -40, u) - 8 * Math.sin(Math.PI * u);
    return;
  }
  if (ms < THROW) {
    // The hands break: the ball hand swings down and back and comes up cocked behind.
    const u = smoothstep(STRIDE, THROW, ms);
    AT.x = lerp(4, -40, u);
    AT.y = lerp(-40, -22, u) + 22 * Math.sin(Math.PI * u);
    return;
  }
  if (ms < THROW_END) {
    // Over the top in a whip.
    const u = (ms - THROW) / (THROW_END - THROW);
    const a = 1 - u;
    AT.x = a * a * -40 + 2 * a * u * 25 + u * u * 40;
    AT.y = a * a * -22 + 2 * a * u * -66 + u * u * -10;
    return;
  }
  // Through and down across, then home.
  const u = smoothstep(THROW_END, THROW_END + 260, ms);
  const home = smoothstep(UPRIGHT - 300, UPRIGHT + 300, ms);
  AT.x = lerp(lerp(40, -6, u), 24, home);
  AT.y = lerp(lerp(-10, 22, u), 10, home);
}

/**
 * The pitch. It wears a shaggy mane like a great ape; a stack of boulders
 * stands beside it. It takes one off the top in both hands, lifts it over its
 * head and crushes it between them to gravel. Then, far across a field, a row
 * of trees. It comes set, kicks its knee high, holds there, strides long and
 * whips its arm over the top: the gravel flies like buckshot, a fan of stones
 * that lands across the whole field and knocks the trees flat one after
 * another. Steam rises off it; the fur goes; it pushes a pair of small round
 * glasses up its nose.
 */
const stoneScatterKick: SuperpowerDef = {
  title: 'Stone-Scatter Kick',
  costume: { body: 'furTunic' },
  ms: PITCH_MS,
  pose(p, { q, e, k }) {
    const ms = q * PITCH_MS;
    const reach = bell(ms, REACH, GRAB, GRAB + 120, LIFTED);
    const lift = bell(ms, GRAB + 200, LIFTED, CRUSH, CRUSH + 200);
    const strain = smoothstep(LIFTED, CRUSH, ms) * (ms < CRUSH ? 1 : 0);
    const crush = bell(ms, CRUSH, CRUSH + 30, CRUSH + STILL, CRUSH + 300);
    const eye = bell(ms, CRUSH + 250, CRUSH + 450, STRIDE, STRIDE + 100);
    const set = bell(ms, SET, SET + 200, KNEE, KNEE + 100);
    const knee = bell(ms, KNEE, TOP, STRIDE, STRIDE + 100);
    const stride = bell(ms, STRIDE, THROW, THROW_END, THROW_END + 200);
    const throwing = bell(ms, THROW, THROW + 40, THROW_END + 150, THROW_END + 500);
    const watch = bell(ms, UPRIGHT - 300, UPRIGHT, MEDIUM, MEDIUM + 200);
    const calm = bell(ms, STEAM, STEAM + 300, OUT, PITCH_MS);
    // Leaning over to the stack and taking the boulder; looking up at it overhead.
    p.x -= 8 * reach * k;
    p.rot -= 10 * reach * k;
    p.y += 2 * reach * k;
    p.gazeX = lerp(p.gazeX, -0.8, reach * k);
    p.gazeY = lerp(p.gazeY, 0.3, reach * k);
    p.stretch += 0.06 * lift * k;
    p.gazeY = lerp(p.gazeY, -0.85, lift * k);
    // The crush: straining harder and harder, trembling; then still for an instant.
    blend(p, fierce, Math.max(lift, eye) * k);
    blend(p, squeeze, 0.5 * strain * k);
    p.x += 1.1 * strain * jitter(e, 3) * k;
    p.stretch -= 0.1 * crush * k;
    // Eyeing the far trees: level, cold, half-lidded.
    blend(p, halfLid, Math.max(eye, set) * k);
    p.gazeX = lerp(p.gazeX, 0.95, Math.max(eye, set, knee, stride) * k);
    p.gazeY = lerp(p.gazeY, -0.05, Math.max(eye, set, knee, stride) * k);
    p.stretch += 0.05 * set * k;
    // The knee: up on one foot, leaning back over it, holding.
    p.x -= 6 * knee * k;
    p.y -= 6 * knee * k;
    p.rot -= 13 * knee * k;
    p.stretch += 0.07 * knee * k;
    p.x += 0.5 * jitter(e, 5) * bell(ms, TOP, TOP + 60, STRIDE - 60, STRIDE) * k;
    // The stride: low and long toward the target; the throw pitches it forward and it rides it through.
    p.x += 12 * Math.max(stride, throwing) * k;
    p.y += 3 * stride * k;
    p.stretch -= 0.12 * stride * k;
    blend(p, wide, throwing * k);
    const lean = ms < THROW ? 0 : ms < 4_650 ? smoothstep(THROW, THROW_END, ms) : springAt((ms - 4_650) / 1_000, 1.3, 3.2);
    p.rot += 16 * lean * k;
    p.stretch += 0.08 * bell(ms, THROW, THROW + 40, THROW + 80, THROW_END) * k;
    // Watching the stones land, quietly pleased.
    blend(p, halfLid, watch * k);
    p.gazeX = lerp(p.gazeX, 0.9, watch * k);
    // Calm again behind the glasses.
    blend(p, halfLid, calm * k);
    p.gazeX = lerp(p.gazeX, 0.1, calm * k);
    p.gazeY = lerp(p.gazeY, 0, calm * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * PITCH_MS;
    const lx = -body.x;
    const ly = -body.y;
    const end = 1 - smoothstep(8_000, 8_330, ms);
    const tick = kit.every(70);

    // Two shots, and the moves between them slow: close on the stack, the lift and the crush;
    // a slow pull back as it eyes the trees far across the field, held wide through the whole
    // wind-up, the throw and the spray; then a slow push back in for the glasses.
    if (ms < MEDIUM) {
      const close = smoothstep(LIFTED - 300, CRUSH - 100, ms);
      const reveal = smoothstep(CRUSH + 250, WIDE + 450, ms);
      const lean = smoothstep(KNEE, TOP, ms) * (1 - smoothstep(STRIDE, THROW, ms));
      kit.camera(lerp(lerp(0.8, 1.05, close), 0.55, reveal), lerp(lerp(-26, -4, close), 76, reveal), -20, -3 * lean);
    } else {
      const back = smoothstep(MEDIUM, MEDIUM + 800, ms);
      kit.camera(lerp(0.55, 0.95, back), lerp(76, 0, back), -10);
    }

    // The shaggy mane, swinging behind the throw.
    const fur = smoothstep(0, 300, ms) * (1 - smoothstep(6_400, 7_100, ms));
    if (fur > 0.01) {
      const swing = 8 * bell(ms, THROW, THROW_END, THROW_END + 100, THROW_END + 400) - 5 * bell(ms, STRIDE, THROW, THROW, THROW_END);
      kit.back('p17Fur', 0, -1, swing, 1 + 0.015 * Math.sin(e / 140), fur);
    }

    // The field and the trees far off to the right.
    // Always there, far off to the right: out of the close shots, revealed by the pull back.
    const far = smoothstep(0, 300, ms) * end;
    kit.back('p17Field', lx - 60, GROUND + ly, 0, 1, far);
    for (let i = 0; i < TREES_X.length; i++) {
      const t = (ms - treeHit(i)) / 1_000;
      const size = 1.35 * TREES_S[i]!;
      // It tips over, faster and faster, until its crown meets the ground; then it lies flat,
      // trunk along the ground and crown resting at the end, with a small settling bounce.
      const fall = clamp01(t / 0.36);
      const down = smoothstep(0.33, 0.42, t);
      const bounce = t > 0.42 ? 1.5 * Math.exp(-8 * (t - 0.42)) * Math.abs(Math.sin(18 * (t - 0.42))) : 0;
      const tx = TREES_X[i]! + 4 * smoothstep(0, 0.3, t) + lx;
      if (down < 0.99) kit.back('p17Tree', tx, GROUND + ly, t > 0 ? 64 * fall * fall : 0, size, far * (1 - down));
      if (down > 0.01) kit.back('p17TreeDown', tx, GROUND + ly - bounce, 0, size, far * down);
      if (kit.once(`tree${i}`, P(treeHit(i)))) {
        for (let j = 0; j < 5; j++) {
          kit.spawn({ kind: 'p17Leaf', life: 1_600, x: TREES_X[i]! + lx + 6 * (kit.random() - 0.5), y: GROUND - 34 * size + ly, vx: 30 + 50 * kit.random(), vy: -60 - 70 * kit.random(), gravity: 200, floor: GROUND - 1 + ly, bounce: 0.1, spin: 400 * kit.flip(), scale0: 1.3, scale1: 1.1 });
        }
      }
      if (kit.once(`thump${i}`, P(treeHit(i) + 400))) {
        kit.spawn({ kind: 'dust', life: 600, x: TREES_X[i]! + 30 * size + lx, y: GROUND - 2 + ly, vx: 16, vy: -8, scale0: 0.8, scale1: 1.8 });
      }
    }

    // The stack of boulders beside it.
    kit.back('p17RockPile', PILE_X + lx, GROUND + ly, 0, 1, end);

    // The boulder: on the stack, lifted overhead in both hands, crushed.
    if (ms < CRUSH + STILL) {
      let bx = ROCK0_X + lx;
      let by = ROCK0_Y + ly;
      if (ms > GRAB) {
        const u = smoothstep(GRAB, LIFTED, ms);
        bx = lerp(ROCK0_X + lx, HOLD_X, u);
        by = lerp(ROCK0_Y + ly, HOLD_Y, u) - 14 * Math.sin(Math.PI * u);
      }
      const squeezeIn = smoothstep(LIFTED + 100, CRUSH, ms);
      const frozen = ms >= CRUSH;
      const shake = frozen ? 0.6 : 1.2 * squeezeIn * jitter(e, 7);
      bx += shake;
      kit.front(ms > CRACK ? 'p17RockCracked' : 'p17Rock', bx, by, 6 * smoothstep(GRAB, LIFTED, ms), ROCK_S * (1 - 0.1 * squeezeIn), 1);
      if (ms > REACH) {
        const r = smoothstep(REACH, GRAB, ms);
        const grip = 20 - 4.5 * squeezeIn;
        kit.hand(lerp(-24, bx - grip, r), lerp(10, by + 2, r));
        kit.hand(lerp(24, bx + grip, r), lerp(10, by + 2, r));
      }
      if (tick && squeezeIn > 0.3 && !frozen) {
        kit.spawn({ kind: 'p17Stone', life: 1_400, x: bx + 14 * (kit.random() - 0.5), y: by + 10, vx: 20 * kit.flip(), vy: -10, gravity: 520, floor: GROUND - 2 + ly, bounce: 0.3, scale0: 0.35, scale1: 0.3, spin: 300 });
      }
    }
    if (kit.once('heave', P(GRAB + 100))) kit.letter('よっ', -40, -50, -8);
    if (kit.once('creak', P(CRACK))) kit.shout('ミシミシ…', 24, -66, 8, 'paper', 0.9, 900);
    kit.flash(bell(ms, CRUSH - 5, CRUSH, CRUSH + 50, CRUSH + 90));
    if (kit.once('crush', P(CRUSH + STILL))) {
      kit.jolt(3.5);
      kit.shout('バキィッ', -42, -66, -10, 'fxWhite', 1.4, 900);
      kit.spawn({ kind: 'p17DustPlume', life: 900, x: 2, y: -30, vy: -14, scale0: 0.5, scale1: 1.2 });
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({
          kind: 'p17Stone',
          life: 2_000,
          x: HOLD_X + side * (6 + 8 * kit.random()),
          y: HOLD_Y + 6 * (kit.random() - 0.5),
          vx: side * (30 + 90 * kit.random()),
          vy: -(40 + 120 * kit.random()),
          gravity: 520,
          floor: GROUND - 2 + ly,
          bounce: 0.35,
          scale0: 0.7 + 0.6 * kit.random(),
          scale1: 0.6,
          spin: side * (200 + 400 * kit.random()),
        });
      }
    }

    // Gravel in the throwing hand from the crush to the release; the other hand sets with it, then points the way.
    if (ms >= CRUSH + STILL && ms < UPRIGHT + 400) {
      pitchHand(ms);
      const hx = AT.x;
      const hy = AT.y;
      if (ms < RELEASE) kit.put('p17Gravel', hx, hy - 3, 0, ms < SET ? 1.1 : 0.85);
      kit.hand(hx, hy);
      // The glove hand: with the ball at the set and over its head, then out at the target, then tucked.
      const point = bell(ms, STRIDE, THROW - 60, THROW + 40, THROW_END + 80);
      const tuck = smoothstep(THROW, THROW_END + 150, ms) * (1 - smoothstep(UPRIGHT - 300, UPRIGHT + 300, ms));
      const home = smoothstep(UPRIGHT - 300, UPRIGHT + 300, ms);
      let gx = ms < STRIDE ? hx - 9 : 4;
      let gy = ms < STRIDE ? hy + 3 : -40;
      gx = lerp(gx, 38, point);
      gy = lerp(gy, -4, point);
      gx = lerp(gx, -16, tuck);
      gy = lerp(gy, 6, tuck);
      kit.hand(lerp(gx, -24, home), lerp(gy, 10, home));
    }

    // Feet from the set: the front knee kicked high, the long stride, the back foot off the ground after.
    const feet = smoothstep(SET - 200, SET, ms) * (1 - smoothstep(UPRIGHT, UPRIGHT + 300, ms));
    if (feet > 0.01) {
      const kick = smoothstep(KNEE, TOP, ms) * (1 - smoothstep(STRIDE, THROW, ms));
      const reachOut = smoothstep(STRIDE, THROW, ms) * (1 - smoothstep(UPRIGHT - 300, UPRIGHT, ms));
      // The knee comes up in front, clear of the body, toes pointing down; then it reaches out in the stride.
      kit.put('foot', 12 + 24 * kick + 20 * reachOut, 27 - 27 * kick, 60 * kick, 1.6, feet);
      const after = bell(ms, THROW_END, THROW_END + 150, 4_700, UPRIGHT - 100);
      kit.put('foot', -10 + 6 * kick - 14 * after, 27 - 14 * after, 40 * after, 1.5, feet);
    }
    if (kit.once('plant', P(THROW))) kit.spawn({ kind: 'dust', life: 500, x: 32, y: 24, vx: 30, vy: -6, scale0: 1.2, scale1: 2.4 });

    // The whip of the arm over the top: a smear for a few frames, a flash at the release.
    const smear = bell(ms, THROW + 10, THROW + 40, THROW_END - 20, THROW_END + 40);
    if (smear > 0.01) kit.front('p17Swoosh', -2, -18, 0, 1.05, smear);
    kit.flash(0.6 * bell(ms, RELEASE - 5, RELEASE, RELEASE + 30, RELEASE + 60));
    if (kit.once('release', P(RELEASE))) {
      kit.shout('ブンッ', -24, -78, -10, 'paper', 1.5, 800);
      kit.spawn({ kind: 'shockRing', life: 200, x: REL_X - body.x, y: REL_Y - body.y, scale0: 0.2, scale1: 0.6 });
    }

    // The spray: every stone on its own arc, landing across the field and lying where it stops.
    if (ms > RELEASE) {
      for (let i = 0; i < STONES.length; i++) {
        const s = STONES[i]!;
        const t = (ms - RELEASE) / 1_000;
        const f = tossAt(t, s.toss, FLIGHT);
        kit.front('p17Stone', f.x + lx, f.y + ly, f.rot, s.size, end);
        if (f.bounces === 0) {
          const heading = (Math.atan2(s.toss.vy + STONE_G * t, s.toss.vx) * 180) / Math.PI;
          kit.front('p17StoneStreak', f.x + lx, f.y + ly, heading, 0.7 + 0.3 * s.size, 1);
        }
        if (kit.once(`land${i}`, P(s.lands))) {
          if (i < 8) kit.spawn({ kind: 'p17DustPlume', life: 1_400, x: f.x + lx + 4, y: GROUND + ly, vx: 6, vy: -14, scale0: 0.3, scale1: 0.6 + 0.3 * s.size });
          else kit.spawn({ kind: 'dust', life: 700, x: f.x + lx, y: GROUND - 2 + ly, vx: 20, vy: -10, scale0: 1.4, scale1: 3 });
        }
      }
    }
    // The instant the first stones land: a flash out there across the tree line.
    const strike = bell(ms, FIRST_LAND - 10, FIRST_LAND + 10, FIRST_LAND + 60, FIRST_LAND + 160);
    if (strike > 0.01) kit.front('p17Strike', TREES_X[1]! + lx, GROUND - 8 + ly, 0, 1, strike);
    if (kit.once('impact', P(FIRST_LAND))) {
      kit.jolt(6);
      kit.shout('ドドドドッ', 168 + lx, -50 + ly, 8, 'fxWhite', 1.6, 1_300);
    }

    // Steam off it as the beast goes: the fur fades, and there it is in a pair of small round glasses.
    if (tick && ms > STEAM && ms < 7_000 && kit.random() < 0.7) {
      const a = -Math.PI / 2 + (kit.random() - 0.5) * 2.4;
      kit.spawn({ kind: 'p17Steam', life: 1_200, x: 28 * Math.cos(a), y: 28 * Math.sin(a), vx: 12 * Math.cos(a), vy: -26, scale0: 0.5, scale1: 1.6 });
    }
    const specs = smoothstep(SPECS, SPECS + 250, ms) * end;
    if (specs > 0.01) {
      const push = bell(ms, PUSH, PUSH + 120, PUSH + 300, PUSH + 500);
      const glare = bell(ms, PUSH + 200, PUSH + 260, PUSH + 600, PUSH + 700);
      const ey = (body.eyes[0].y + body.eyes[1].y) / 2;
      const ex = (body.eyes[0].x + body.eyes[1].x) / 2;
      kit.front(glare > 0.5 ? 'roundSpecsGlare' : 'roundSpecs', ex, ey - 1.8 * push + 4 * (1 - specs), 0, lerp(0.75, 1, specs), specs);
      const r = bell(ms, PUSH - 300, PUSH, PUSH + 450, PUSH + 750);
      if (r > 0.01) kit.hand(lerp(24, ex + 1, r), lerp(10, ey + 7 - 2 * push, r));
      if (kit.once('push', P(PUSH + 200))) {
        kit.shout('クイッ', 34, -42, 8, 'paper', 1.15, 900);
        kit.spawn({ kind: 'glint', life: 450, x: ex - 15, y: ey - 7, scale0: 0.6, scale1: 1.9, spin: 120 });
      }
    }

    const mouth: [number, number] | null =
      ms > LIFTED + 200 && ms < CRUSH ? [0.1, 0] : ms > THROW && ms < THROW_END + 250 ? [0.75, 0] : ms > 4_900 && ms < MEDIUM ? [0.04, 0.5] : ms > PUSH + 400 && ms < OUT ? [0.02, 0.4] : null;
    return { mouth, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { onceADayFireBlast, rewindReset, cyberReflexDash, fireJetKick, franticCleaningSweep, stoneScatterKick };
