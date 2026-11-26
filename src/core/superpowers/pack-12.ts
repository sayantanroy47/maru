/**
 * Superpower pack 12. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Ninjas and martial artists: the summoning of a huge toad, the leg weights that come
 * off, the rock-paper-scissors punch, the electric speed whose afterimages
 * arrive late, and the old master's prayer that calls a golden giant.
 *
 * Timings are worked out in milliseconds and turned into fractions of the
 * move, so flashes and dashes keep their real speed whatever the length.
 */
import { asleep, blend, fierce, halfLid, happy, round, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { type Flight, type Toss, arcAt, jitter, springAt, tossAt } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
/** Where the ledge it stands on is, in body units. */
const GROUND = 26;
/** Alternate between two drawings every `ms`, like a held cel redrawn. */
const flick = (e: number, ms: number): boolean => Math.floor(e / ms) % 2 === 0;
/** A fast tremor, for a screen shake. */
const shake = (e: number): number => Math.sin(e / 19);
/** Left, then right. */
const SIDES = [-1, 1] as const;

// ═════════════════════════════════════════════════════════════════════════
// The summoning.
// ═════════════════════════════════════════════════════════════════════════

const TS_MS = 8_400;
/** The five signs, in order, each held this long. */
const SEALS: readonly SpriteKind[] = ['p12SealBoar', 'p12SealDog', 'p12SealBird', 'p12SealMonkey', 'p12SealRam'];
const SEAL_ONCE = ['seal0', 'seal1', 'seal2', 'seal3', 'seal4'] as const;
const SEAL_FROM = 1_050;
const SEAL_MS = 240;
const SEAL_TO = SEAL_FROM + SEALS.length * SEAL_MS;
/** The palm slaps the ground here, in the world, and the formula races out from it. */
const SLAM_MS = 2_650;
const SLAM_X = 16;
/** The smoke bursts; inside it the toad arrives and it is up on its head. */
const POOF_MS = 3_300;
/** The smoke clears and shows the toad. */
const CLEAR_MS = 3_750;
/** Standing on the toad's head: the body's centre this far above where it rests. */
const PERCH = -128;
/** The toad rolls its eyes up at it; then vanishes; it hangs a beat; it drops. */
const GLARE_MS = 5_500;
const GONE_MS = 6_150;
const FALL_MS = 6_420;
const FALL: Toss = { x: 0, y: PERCH, vx: 0, vy: 0, gravity: 1_000, floor: 0, bounce: 0.2 };
const LAND_MS = FALL_MS + Math.round(1_000 * Math.sqrt((-2 * PERCH) / 1_000));
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

const tsBite = (e: number): number => bell(e, 300, 480, 880, 1_000);
const tsSeals = (e: number): number => bell(e, SEAL_FROM - 80, SEAL_FROM, SEAL_TO, SEAL_TO + 80);
const tsHop = (e: number): number => bell(e, SEAL_TO + 60, 2_520, 2_520, SLAM_MS);
const tsSlam = (e: number): number => bell(e, SLAM_MS - 40, SLAM_MS, POOF_MS - 60, POOF_MS + 40);
/** The toad settling under its own weight as it lands, unseen in the smoke. */
const toadBob = (e: number): number => (e < POOF_MS + 40 ? 0 : 7 * springAt((e - POOF_MS - 40) / 1_000, 2.2, 5));
const toadThere = (e: number): boolean => e >= POOF_MS + 40 && e < GONE_MS + 50;
/** How high the body is: on the ledge, up on the toad's head, then falling back down. */
function perchY(e: number): number {
  if (e < POOF_MS) return 0;
  if (e < FALL_MS) return PERCH * smoothstep(POOF_MS, POOF_MS + 140, e) + (toadThere(e) ? toadBob(e) : 0);
  return tossAt((e - FALL_MS) / 1_000, FALL, FLIGHT).y;
}
const tsProud = (e: number): number => bell(e, CLEAR_MS + 200, CLEAR_MS + 500, GLARE_MS + 50, GLARE_MS + 200);
const tsNotice = (e: number): number => bell(e, GLARE_MS + 100, GLARE_MS + 250, GONE_MS, GONE_MS + 60);
const tsHang = (e: number): number => bell(e, GONE_MS, GONE_MS + 60, FALL_MS + 60, LAND_MS);
const tsLand = (e: number): number => bell(e, LAND_MS - 20, LAND_MS + 20, LAND_MS + 140, LAND_MS + 380);
const tsDizzy = (e: number): number => bell(e, LAND_MS + 250, LAND_MS + 420, 7_900, 8_250);

/**
 * The summoning. It bites its thumb, runs through five quick hand signs,
 * hops and slaps its palm flat on the ledge; black lines of script race out
 * across the ground from the palm. A tower of smoke bursts up, and when it
 * clears the avatar is a speck standing on the head of an enormous orange
 * toad in a blue jacket, pipe in its mouth, puffing away. It is very pleased
 * with itself. The toad rolls its eyes up at it, utterly unimpressed, and
 * vanishes in a puff, leaving it hanging in the air for a beat before it
 * drops the whole long way down, and lies there dizzy.
 */
const giantToadSummon: SuperpowerDef = {
  title: 'Giant Toad Summon',
  costume: { head: 'plateHeadband', body: 'gi' },
  ms: TS_MS,
  pose(p, { e, k }) {
    const bite = tsBite(e);
    const seals = tsSeals(e);
    const hop = tsHop(e);
    const slam = tsSlam(e);
    const proud = tsProud(e);
    const notice = tsNotice(e);
    const hang = tsHang(e);
    const land = tsLand(e);
    const dizzy = tsDizzy(e);
    // The bite: eyes screwed up, a wince.
    blend(p, squeeze, 0.85 * bite * k);
    p.y += 1 * bite * k;
    // The signs: intent, eyes on its hands, a little dip with each new sign.
    blend(p, fierce, Math.max(seals, hop, slam) * k);
    p.gazeX = lerp(p.gazeX, 0, seals * k);
    p.gazeY = lerp(p.gazeY, 0.55, seals * k);
    const phase = clamp((e - SEAL_FROM) / SEAL_MS, 0, SEALS.length) % 1;
    p.y += (2 - 1.8 * (1 - phase)) * seals * k;
    // A hop, then the slap: low, squashed, leaning in over its palm.
    p.y -= 14 * hop * k;
    p.stretch += 0.08 * hop * k;
    p.y += 7 * slam * k;
    p.stretch -= 0.12 * slam * k;
    p.pear += 0.14 * slam * k;
    p.rot += 10 * slam * k;
    p.gazeX = lerp(p.gazeX, 0.5, slam * k);
    p.gazeY = lerp(p.gazeY, 0.8, slam * k);
    // Up on the toad's head, then the long drop when the toad is gone.
    p.y += perchY(e) * k;
    // Very pleased with itself.
    blend(p, happy, 0.9 * proud * k);
    p.stretch += 0.05 * proud * k;
    p.rot -= 4 * proud * k;
    // The toad's look: it glances down, uneasy.
    blend(p, round, Math.max(notice, hang) * k);
    p.gazeY = lerp(p.gazeY, 0.9, notice * k);
    p.gazeX = lerp(p.gazeX, 0.1, notice * k);
    // Nothing under it: a beat in the air, stretched tall with alarm.
    blend(p, wide, hang * k);
    p.stretch += 0.08 * hang * k;
    p.gazeY = lerp(p.gazeY, 1, hang * k);
    // The landing: squashed flat, and it wobbles back.
    const since = (e - LAND_MS) / 1_000;
    p.stretch -= 0.26 * land * k;
    p.pear += 0.12 * land * k;
    if (since > 0) p.stretch += 0.06 * springAt(since, 3, 6) * (1 - land) * k;
    // Dizzy, swaying, eyes rolling round.
    blend(p, round, 0.6 * dizzy * k);
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 130), dizzy * k);
    p.gazeY = lerp(p.gazeY, 0.5 * Math.cos(e / 130), dizzy * k);
    p.rot += 7 * Math.sin(e / 210) * dizzy * k;
    p.blush *= 1 - Math.max(seals, slam) * k;
  },
  stage(kit) {
    const { e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const bite = tsBite(e);
    const seals = tsSeals(e);
    const hop = tsHop(e);
    const slam = tsSlam(e);
    const tick = kit.every(110);

    // The shots: close on the bite and the signs, back for the slap and the
    // formula, a cut to a wide shot for the toad, a push in on its glare,
    // wide again for the drop, and a medium shot for the dizzy end.
    if (e < SEAL_FROM - 60) kit.camera(1.4, 0, 2);
    else if (e < SEAL_TO + 60) kit.camera(1.5, 0, 8);
    else if (e < POOF_MS) {
      const pull = smoothstep(SLAM_MS, SLAM_MS + 600, e);
      kit.camera(lerp(1.05, 0.6, pull), lerp(6, SLAM_X, pull), lerp(4, -6, pull));
    } else if (e < 5_150) kit.camera(0.34, 0, -80);
    else if (e < GONE_MS) {
      const push = smoothstep(5_150, 5_800, e);
      kit.camera(lerp(0.34, 0.6, push), lerp(0, 4, push), lerp(-80, -126, push));
    } else {
      const home = smoothstep(LAND_MS + 150, LAND_MS + 950, e);
      kit.camera(lerp(0.46, 0.92, home), lerp(4, 0, home), lerp(-62, -8, home));
    }
    // The tower of smoke hides a hard cut to the wide shot of the toad.
    if (kit.once('poofCut', POOF_MS / TS_MS)) kit.cut();
    kit.shake(1.2 * bell(e, SLAM_MS + 200, SLAM_MS + 400, POOF_MS - 20, POOF_MS));

    // The bite: a hand to its mouth.
    if (bite > 0.01) kit.hand(lerp(22, 5, bite), lerp(13, 11, bite), 0.6 * bite, 0);
    if (kit.once('bite', 650 / TS_MS)) {
      kit.letter('ガリッ', 14, -22, 8);
      kit.spawn({ kind: 'glint', life: 260, x: 6, y: 8, scale0: 1.2, scale1: 0.3 });
    }

    // The five signs, one after another, quick and crisp, each landing with a pop.
    if (seals > 0.01) {
      const index = clamp(Math.floor((e - SEAL_FROM) / SEAL_MS), 0, SEALS.length - 1);
      const into = clamp((e - SEAL_FROM - index * SEAL_MS) / 70, 0, 1);
      kit.front(SEALS[index] ?? 'p12SealRam', 0, 16, 0, 1.55 * (1.12 - 0.12 * into) * (0.7 + 0.3 * seals), seals);
      for (let i = 0; i < SEALS.length; i++) {
        if (kit.once(SEAL_ONCE[i] ?? 'seal', (SEAL_FROM + i * SEAL_MS) / TS_MS)) {
          kit.spawn({ kind: 'glint', life: 180, x: -12 + 24 * kit.random(), y: 2, scale0: 1, scale1: 0.2 });
          kit.spawn({ kind: 'dashLine', life: 140, x: 14 * kit.flip(), y: 13, rot0: 90, scale0: 0.7, scale1: 0.3 });
        }
      }
    }
    if (kit.once('signs', (SEAL_FROM + 120) / TS_MS)) kit.letter('シュババッ', -30, -26, -8);

    // The hop and the slap: the palm flat on the ledge.
    if (hop > 0.01 && e < SLAM_MS) kit.hand(14, -4 - 8 * hop);
    if (slam > 0.01) kit.front('flatPalm', SLAM_X - bodyX, GROUND - 2.4 - bodyY, 0, 1.35, Math.min(1, slam * 2));
    if (slam > 0.3) kit.hand(-20, 14);
    if (kit.once('slam', SLAM_MS / TS_MS)) {
      kit.jolt(3);
      kit.shout('バンッ!', 30, -40, 8, 'fxWhite', 1.3, 800);
      kit.spawn({ kind: 'shockRing', life: 360, x: SLAM_X - bodyX, y: GROUND - bodyY, scale0: 0.2, scale1: 1.1 });
      for (let n = 0; n < 4; n++) {
        const side = n % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'puff', life: 700, x: SLAM_X - bodyX - 10 + 20 * kit.random(), y: GROUND - 3 - bodyY, vx: side * (40 + 40 * kit.random()), vy: -20, drag: 4, scale0: 1.4, scale1: 2.6 });
      }
    }

    // The formula: rows of script racing out over the ground from the palm.
    const spread = smoothstep(SLAM_MS, SLAM_MS + 480, e);
    const sealOn = bell(e, SLAM_MS, SLAM_MS + 30, POOF_MS + 60, POOF_MS + 220);
    if (sealOn > 0.01) {
      const reach = 1 - (1 - spread) * (1 - spread) * (1 - spread);
      kit.back('p12SealRing', SLAM_X - bodyX, GROUND - bodyY, 0, 0.08 + 0.92 * reach, sealOn);
    }
    if (kit.once('rumble', (SLAM_MS + 260) / TS_MS)) kit.letter('ズズズ…', -54, -40, -6);
    // Wisps seeping up out of the formula, just before it goes.
    if (tick && e > POOF_MS - 380 && e < POOF_MS) {
      kit.spawn({ kind: 'steamPuff', life: 500, x: SLAM_X - bodyX - 90 + 180 * kit.random(), y: GROUND - 4 - bodyY, vy: -30, scale0: 0.8, scale1: 1.8 });
    }

    // The burst: a white frame, then a tower of smoke with the toad inside it.
    const white = bell(e, POOF_MS - 10, POOF_MS, POOF_MS + 40, POOF_MS + 90);
    kit.flash(white);
    if (white > 0.01) kit.front('veilWhite', -bodyX, -60 - bodyY, 0, 2.4, white);
    const tower = smoothstep(POOF_MS, POOF_MS + 160, e);
    // It clears fast, swelling as it goes, so it never greys out; the billows thrown off hide the rest.
    const clear = smoothstep(CLEAR_MS, CLEAR_MS + 200, e);
    if (tower > 0.01 && clear < 0.99) {
      kit.front('p12Smoke', -bodyX, GROUND - bodyY, 0, (0.55 + 0.75 * tower) * (1 + 0.25 * clear), 1 - clear * clear);
    }
    if (kit.once('poof', POOF_MS / TS_MS)) {
      kit.jolt(9);
      kit.shout('ボンッ!!', -100 - bodyX, -200 - bodyY, -10, 'fxOrange', 3.4, 900);
    }
    if (kit.once('clear', CLEAR_MS / TS_MS)) {
      // The cloud breaks up into billows thrown out to both sides, hanging as they slow.
      for (let n = 0; n < 12; n++) {
        const side = n % 2 === 0 ? -1 : 1;
        const up = kit.random();
        kit.spawn({
          kind: 'p12Billow',
          life: 900,
          x: -bodyX + side * (60 + 70 * kit.random()),
          y: GROUND - bodyY - 20 - 150 * up,
          vx: side * (420 + 300 * kit.random()),
          vy: -60 * up,
          drag: 3,
          scale0: 1.4 + 0.8 * kit.random(),
          scale1: 0.5,
        });
      }
      // The toad's weight lands: dust along the ground at its feet.
      for (let n = 0; n < 8; n++) {
        const side = n % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'p12Billow', life: 1_200, x: -bodyX + side * (140 + 30 * kit.random()), y: GROUND - 8 - bodyY, vx: side * (120 + 80 * kit.random()), vy: -10, drag: 3.5, scale0: 0.7, scale1: 0.2 });
      }
    }
    if (kit.once('ta-da', (CLEAR_MS + 250) / TS_MS)) kit.shout('ドーン!', 40 - bodyX, -205 - bodyY, 8, 'fxOrange', 2.8, 1_300);

    // The toad, enormous, under its feet.
    if (toadThere(e)) {
      const tx = -bodyX;
      const ty = GROUND - bodyY + toadBob(e);
      // Toad, pipe and eyes go together, inside the puff that takes them.
      const toad = 1 - smoothstep(GONE_MS - 20, GONE_MS + 50, e);
      kit.back('p12Toad', tx, ty, 0, 1, toad);
      kit.back('p12ToadPipe', tx, ty, 0, 1, toad);
      kit.back(e >= GLARE_MS ? 'p12ToadEyesUp' : 'p12ToadEyes', tx, ty, 0, 1, toad);
      // Puffing on its pipe, quite unbothered, until it notices what is on its head.
      if (tick && e > CLEAR_MS + 300 && e < GLARE_MS && kit.random() < 0.35) {
        kit.spawn({ kind: 'steamPuff', life: 1_100, x: tx + 170, y: ty - 140, vx: 10, vy: -30, scale0: 1, scale1: 2.2 });
      }
    }
    // Its proud pose up there: a fist punched at the sky.
    const proud = tsProud(e);
    if (proud > 0.01) {
      kit.hand(-26, 8);
      kit.hand(lerp(24, 26, proud), lerp(8, -30, proud));
    }
    if (kit.once('proud', (CLEAR_MS + 600) / TS_MS)) kit.letter('へへっ!', 26, -42, 8);
    if (kit.once('puff', 4_850 / TS_MS)) {
      kit.letter('プカー', 150 - bodyX, -180 - bodyY, 6);
      kit.spawn({ kind: 'steamPuff', life: 1_300, x: 170 - bodyX, y: GROUND - 140 - bodyY, vx: 14, vy: -36, scale0: 1.6, scale1: 3.4 });
    }
    if (kit.once('glare', GLARE_MS / TS_MS)) kit.shout('ジロッ', -110 - bodyX, GROUND - 190 - bodyY, -6, 'fxRed', 1.5, 1_000);
    if (kit.once('uneasy', (GLARE_MS + 300) / TS_MS)) kit.sweat();
    const notice = tsNotice(e);
    if (notice > 0.01) {
      kit.hand(-18, 14);
      kit.hand(18, 14);
    }

    // Gone in a puff: the cloud is under it, so it is left hanging in the air.
    const vanish = bell(e, GONE_MS - 30, GONE_MS + 40, GONE_MS + 160, GONE_MS + 360);
    if (vanish > 0.01) {
      // It thins by shrinking away rather than greying out.
      const thin = smoothstep(GONE_MS + 160, GONE_MS + 360, e);
      kit.back('p12Smoke', -bodyX, GROUND - bodyY, 0, (0.7 + 0.25 * smoothstep(GONE_MS - 30, GONE_MS + 160, e)) * (1 - 0.55 * thin), Math.min(1, vanish * 1.6));
    }
    if (kit.once('gone', GONE_MS / TS_MS)) {
      kit.jolt(2);
      kit.shout('ドロンッ', 40 - bodyX, -190 - bodyY, 8, 'fxPurple', 2.2, 1_100);
      for (let n = 0; n < 8; n++) {
        const side = n % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'p12Billow', life: 900, x: -bodyX + side * 80 * kit.random(), y: GROUND - bodyY - 40 - 80 * kit.random(), vx: side * (120 + 120 * kit.random()), vy: -30, drag: 3, scale0: 1.2, scale1: 0.3 });
      }
    }
    if (kit.once('oh', (GONE_MS + 120) / TS_MS)) kit.letter('あ', 20, -34, 8);
    const hang = tsHang(e);
    if (hang > 0.01) {
      // Arms up, flapping.
      const flap = 5 * Math.sin(e / 40) * smoothstep(FALL_MS, FALL_MS + 60, e);
      kit.hand(-28, -18 + flap);
      kit.hand(28, -18 - flap);
    }
    if (tick && e > FALL_MS + 60 && e < LAND_MS - 40) {
      kit.spawn({ kind: 'dashLine', life: 160, x: -30 + 60 * kit.random(), y: -40 - 20 * kit.random(), vy: -260, rot0: 90, scale0: 1.4, scale1: 0.6 });
    }
    if (kit.once('fall', (FALL_MS + 80) / TS_MS)) kit.letter('ひゅー…', 34, -50, 8);

    // The drop.
    if (kit.once('land', LAND_MS / TS_MS)) {
      kit.jolt(6);
      kit.shout('ドテッ', 22, -34, 8, 'fxBrown', 1.6, 900);
      for (let n = 0; n < 6; n++) {
        const side = n % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'puff', life: 700, x: side * (14 + 12 * kit.random()), y: 22, vx: side * (50 + 60 * kit.random()), vy: -30, drag: 4, scale0: 1.4, scale1: 2.6 });
      }
      for (let n = 0; n < 4; n++) {
        kit.spawn({ kind: 'pebble', life: 1_400, x: -14 + 28 * kit.random(), y: 22, vx: -90 + 180 * kit.random(), vy: -90 - 60 * kit.random(), gravity: 520, floor: 26, bounce: 0.4, spin: 300 * kit.flip() });
      }
    }
    const dizzy = tsDizzy(e);
    if (dizzy > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 220 + i * 2.09;
        kit.front('dizzyStar', 16 * Math.cos(a), -30 + 4 * Math.sin(a), e / 4, 1.25, dizzy);
      }
    }

    const mouth: [number, number] | null =
      bite > 0.3 ? [0.2, 0]
      : slam > 0.3 && e < SLAM_MS + 300 ? [0.7, 0.1]
      : proud > 0.3 ? [0.4, 0.9]
      : hang > 0.3 ? [0.5, 0]
      : tsLand(e) > 0.3 ? [0.4, 0]
      : notice > 0.3 ? [0.1, -0.4]
      : null;
    return { mouth, head: null };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The weights come off.
// ═════════════════════════════════════════════════════════════════════════

const DW_MS = 8_200;
/** The stone pillar it stands on, in the world: its middle, and the height of its top. */
const PIL_X = -70;
const PIL_TOP = -74;
/** The body's centre standing on top of it, from where it rests. */
const ON_Y = PIL_TOP - 26;
/** It hops up onto the pillar. */
const HOP_FROM = 150;
const HOP_TO = 700;
/** Where the weights sit round its ankles, and where it holds them out to drop them, from the body. */
const ANKLE_X = 10;
const ANKLE_Y = 24.5;
/** Its stubby legs: where they come out from under the body, and how far they lift it. */
const LEG_Y = 22;
const LEG_LIFT = 4;
/** The weights are smaller strapped round an ankle than held out to show. */
const CUFF = 0.85;
const HELD = 1.25;
const HOLD_X = 31;
const HOLD_Y = 2;
/** How far a weight hangs below the hand holding it. */
const DANGLE = 7.5;
/** Each one is let go here, nudged out from the pillar, and falls its whole height under real weight. */
const DROP_VX = 34;
const DROP_L = 3_000;
const DROP_R = 3_700;
const DROP_G = 900;
const DROP_FROM_Y = ON_Y - LEG_LIFT + HOLD_Y + DANGLE;
const DROP_FALL = Math.round(1_000 * Math.sqrt((2 * (GROUND - 4 - DROP_FROM_Y)) / DROP_G));
const LAND_L = DROP_L + DROP_FALL;
const LAND_R = DROP_R + DROP_FALL;
/** Where each lands, in the world. */
const CRATER_L = PIL_X - HOLD_X - (DROP_VX * DROP_FALL) / 1_000;
const CRATER_R = PIL_X + HOLD_X + (DROP_VX * DROP_FALL) / 1_000;
/** The beat of silence. */
const HUSH_MS = LAND_R + 620;
/** The blur: it is everywhere at once, one spot after another, ending where it rests. */
const BLUR_FROM = 5_350;
const SPOT_MS = 85;
const SPOTS: readonly (readonly [number, number])[] = [
  [40, 0],
  [-140, 0],
  [-24, -112],
  [74, -58],
  [-126, -92],
  [12, 0],
  [62, -120],
  [-46, -40],
  [86, 0],
  [-150, -46],
  [24, -84],
  [-60, 0],
  [56, -30],
  [0, 0],
];
const SPOT_ONCE = SPOTS.map((_, i) => `spot${i}`);
const BLUR_TO = BLUR_FROM + SPOTS.length * SPOT_MS;
/** The wind of its run, catching up with it late. */
const GUST_MS = 7_000;

const dwOn = (e: number): number => smoothstep(HOP_FROM, HOP_TO, e);
const dwLook = (e: number): number => bell(e, 750, 900, 1_050, 1_150);
const dwLeft = (e: number): number => bell(e, 1_100, 1_250, 1_550, 1_700);
const dwRight = (e: number): number => bell(e, 1_750, 1_900, 2_200, 2_350);
const dwHold = (e: number): number => bell(e, 2_300, 2_600, DROP_R + 250, DROP_R + 550);
const dwHush = (e: number): number => bell(e, HUSH_MS, HUSH_MS + 120, BLUR_FROM - 60, BLUR_FROM);
const dwGone = (e: number): number => (e >= BLUR_FROM && e < BLUR_TO ? 1 : 0);
const dwCool = (e: number): number => bell(e, BLUR_TO, BLUR_TO + 60, 7_750, 8_100);
const dwGust = (e: number): number => bell(e, GUST_MS, GUST_MS + 60, GUST_MS + 280, GUST_MS + 520);
/** The pillar, the weights and the craters, gone by the end. */
const dwLeftover = (e: number): number => smoothstep(0, 300, e) * (1 - smoothstep(7_300, 7_750, e));
/** Its legs, out from the start, gone with the body when it blurs away. */
const dwLegs = (e: number): number => (e < BLUR_FROM ? smoothstep(0, 250, e) : 0);

/** Where the body is: on the ledge, hopping up onto the pillar, on top of it; after the blur, home. */
const DW_AT = { x: 0, y: 0 };
const DW_ARC = { x: 0, y: 0 };
function dwBodyAt(e: number): typeof DW_AT {
  if (e >= BLUR_FROM) {
    DW_AT.x = 0;
    DW_AT.y = 0;
  } else {
    const t = dwOn(e);
    arcAt(t, 0, 0, PIL_X, ON_Y, 26, DW_ARC);
    DW_AT.x = DW_ARC.x;
    DW_AT.y = DW_ARC.y;
  }
  return DW_AT;
}

/** Where a weight is: on its ankle or in its hand (from the body), or falling and landed (in the world). */
const WEIGHT = { x: 0, y: 0, s: CUFF, held: false, world: false };
function weightAt(side: number, e: number): typeof WEIGHT {
  const freeAt = side < 0 ? 1_550 : 2_200;
  const drop = side < 0 ? DROP_L : DROP_R;
  WEIGHT.world = false;
  if (e < freeAt) {
    WEIGHT.x = ANKLE_X * side;
    WEIGHT.y = ANKLE_Y;
    WEIGHT.s = CUFF;
    WEIGHT.held = e > freeAt - 450;
  } else if (e < drop) {
    const out = smoothstep(freeAt, freeAt + 500, e);
    WEIGHT.x = lerp(ANKLE_X + 2, HOLD_X, out) * side;
    WEIGHT.y = lerp(ANKLE_Y - 4, HOLD_Y + DANGLE, out);
    WEIGHT.s = lerp(CUFF, HELD, smoothstep(freeAt, freeAt + 200, e));
    WEIGHT.held = true;
  } else {
    const t = (e - drop) / 1_000;
    WEIGHT.world = true;
    WEIGHT.x = PIL_X + (HOLD_X + DROP_VX * Math.min(t, DROP_FALL / 1_000)) * side;
    WEIGHT.y = Math.min(GROUND - 1, DROP_FROM_Y + 0.5 * DROP_G * t * t);
    WEIGHT.s = HELD;
    WEIGHT.held = false;
  }
  return WEIGHT;
}

/**
 * The weights come off. It hops up onto a stone pillar, looks down at its
 * ankles, bends and unstraps one small weight, then the other, and holds
 * them out over the drop as if they were nothing. It lets go of one: it falls
 * the whole height of the pillar and hits the ground like a meteor, a crater,
 * a column of dust, rubble raining down. Then the other. A beat of complete
 * silence. Then it is a blur, here, there, up in the air, afterimages all
 * over the place, and stops dead back on the ledge, cool as anything, the
 * craters smoking. The wind of its own run catches up with it a moment later
 * and makes it squint.
 */
const ankleWeightsDrop: SuperpowerDef = {
  title: 'Ankle Weights Drop',
  costume: { body: 'martialGi' },
  ms: DW_MS,
  pose(p, { e, k }) {
    const look = dwLook(e);
    const left = dwLeft(e);
    const right = dwRight(e);
    const hold = dwHold(e);
    const hush = dwHush(e);
    const cool = dwCool(e);
    const gust = dwGust(e);
    const at = dwBodyAt(e);
    p.x += at.x * k;
    p.y += (at.y - LEG_LIFT * dwLegs(e)) * k;
    // The hop: crouch, stretch up, squash on landing.
    p.stretch += 0.1 * bell(e, HOP_FROM, HOP_FROM + 80, HOP_TO - 200, HOP_TO - 80) * k;
    p.stretch -= 0.14 * bell(e, HOP_TO - 60, HOP_TO, HOP_TO + 80, HOP_TO + 260) * k;
    // A look down at the weights.
    p.gazeY = lerp(p.gazeY, 0.9, look * k);
    blend(p, halfLid, look * k);
    // Bending to unstrap each: sunk low, eyes on the strap.
    const bend = Math.max(left, right);
    p.y += 4 * bend * k;
    p.pear += 0.12 * bend * k;
    p.stretch -= 0.05 * bend * k;
    p.rot += (-8 * left + 8 * right) * k;
    p.gazeX = lerp(p.gazeX, -0.6 * left + 0.6 * right, bend * k);
    p.gazeY = lerp(p.gazeY, 0.95, bend * k);
    // Holding them out over the drop: level gaze, quietly confident.
    blend(p, fierce, hold * k);
    blend(p, halfLid, 0.6 * hold * k);
    p.gazeX = lerp(p.gazeX, 0, hold * k);
    p.gazeY = lerp(p.gazeY, 0.2, hold * k);
    // Each landing shakes the pillar, and it with it.
    const quake =
      bell(e, LAND_L, LAND_L + 20, LAND_L + 160, LAND_L + 320) + bell(e, LAND_R, LAND_R + 20, LAND_R + 160, LAND_R + 320);
    p.x += 1.4 * shake(e) * quake * k;
    // The silence: utterly still, half-lidded, a little smug.
    blend(p, halfLid, hush * k);
    blend(p, fierce, 0.5 * hush * k);
    p.gazeX = lerp(p.gazeX, 0.4, hush * k);
    p.gazeY = lerp(p.gazeY, 0, hush * k);
    // Stopped dead, cool: a lean back, half-lidded.
    blend(p, fierce, 0.5 * cool * k);
    blend(p, halfLid, cool * (1 - gust) * k);
    p.rot -= 5 * cool * (1 - gust) * k;
    p.gazeX = lerp(p.gazeX, 0.25, cool * k);
    // The wind of its run, arriving late: it squints and is shoved a little.
    blend(p, squeeze, gust * k);
    p.x += 4 * gust * k;
    p.rot += 6 * Math.sin(e / 60) * gust * k;
    p.blush *= 1 - Math.max(hold, hush) * k;
  },
  stage(kit) {
    const { e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const tick = kit.every(120);
    const left = dwLeft(e);
    const right = dwRight(e);
    const hold = dwHold(e);
    const gone = dwGone(e);
    const leftover = dwLeftover(e);

    // The shots: medium as it hops up, close on the straps, back as it holds
    // them out, a cut to a wide shot for the fall and the two impacts, close
    // on its face for the silence, wide for the blur, medium for the end.
    // The ground is pinned, so the close shot on the straps stays modest
    // enough to keep its head in frame on top of the pillar.
    if (e < HOP_TO + 60) kit.camera(0.8, -36);
    else if (e < 2_300) kit.camera(1.12, PIL_X);
    else if (e < DROP_L) kit.camera(lerp(1.12, 0.78, smoothstep(2_300, 2_950, e)), PIL_X);
    else if (e < HUSH_MS) kit.camera(0.56, -50);
    else if (e < BLUR_FROM) kit.camera(lerp(0.56, 0.78, smoothstep(HUSH_MS, BLUR_FROM, e)), lerp(-50, PIL_X, smoothstep(HUSH_MS, BLUR_FROM, e)));
    else if (e < BLUR_TO + 120) kit.camera(0.5, -34);
    else kit.camera(0.82, -34);

    // The world: the pillar, the craters once each weight lands, the dust over them.
    const landL = e >= LAND_L;
    const landR = e >= LAND_R;
    if (landL) kit.back('p12Crater', CRATER_L - bodyX, GROUND - bodyY, 0, 0.9, leftover);
    if (landR) kit.back('p12Crater', CRATER_R - bodyX, GROUND - bodyY, 0, 0.9, leftover);
    kit.back('p12Pillar', PIL_X - bodyX, PIL_TOP - bodyY, 0, 1, leftover);

    // Its stubby legs, popped out under the body for the weights to sit on.
    const legs = dwLegs(e);
    if (legs > 0.01) {
      for (const side of SIDES) kit.back('p12Leg', ANKLE_X * side, LEG_Y, 0, legs, 1, side);
    }

    // The weights: on its ankles, in its hands, falling, sunk in the ground.
    for (const side of SIDES) {
      const w = weightAt(side, e);
      if (w.world) {
        const landed = side < 0 ? landL : landR;
        if (landed) kit.back('p12Weight', w.x - bodyX, GROUND - 2 - bodyY, side * 10, HELD, leftover);
        else kit.front('p12Weight', w.x - bodyX, w.y - bodyY, side * 20 * ((e - (side < 0 ? DROP_L : DROP_R)) / DROP_FALL), HELD);
      } else {
        const swing = w.held && e > 1_500 ? 8 * Math.sin(e / 170 + side) * hold : 0;
        kit.front('p12Weight', w.x, w.y, swing, w.s * legs, legs);
      }
    }

    // The dust thrown up by each landing: a column that rises, rolls and settles.
    for (const side of SIDES) {
      const land = side < 0 ? LAND_L : LAND_R;
      if (e < land) continue;
      const t = (e - land) / 1_000;
      const rise = 1 - Math.exp(-t * 7);
      const fade = 1 - smoothstep(0.9, 2.2, t);
      // It settles by sinking and thinning, not by greying out.
      if (fade > 0.01) kit.back('p12DustPlume', (side < 0 ? CRATER_L : CRATER_R) - bodyX + 6 * side * rise, GROUND - bodyY, 0, (0.3 + 0.95 * rise) * (0.35 + 0.65 * fade), Math.min(1, 2.5 * fade) * leftover, 0.62);
    }

    // The hands: at each strap, then holding the weights out, then lowered.
    if (left > 0.01) kit.hand(-ANKLE_X - 1, ANKLE_Y - 2, 0.8 * left, 0.4 * left);
    if (right > 0.01) kit.hand(ANKLE_X + 1, ANKLE_Y - 2, 0.8 * right, 0.4 * right);
    if (hold > 0.01 && left < 0.01 && right < 0.01) {
      const outL = smoothstep(1_550, 2_050, e);
      const outR = smoothstep(2_200, 2_700, e);
      const lower = smoothstep(DROP_R + 250, DROP_R + 550, e);
      kit.hand(-lerp(ANKLE_X + 2, HOLD_X, outL), lerp(ANKLE_Y - 4, HOLD_Y, outL) - (e > DROP_L ? 2 : 0) + 12 * lower);
      kit.hand(lerp(ANKLE_X + 2, HOLD_X, outR), lerp(ANKLE_Y - 4, HOLD_Y, outR) - (e > DROP_R ? 2 : 0) + 12 * lower);
    } else if (e > 1_650 && e < 2_300 && right < 0.5) {
      // The left one already free, dangling from its hand while it bends for the other.
      kit.hand(-ANKLE_X - 2, ANKLE_Y - 4);
    }
    if (kit.once('unbuckleL', 1_350 / DW_MS)) kit.letter('カチャ', -36, -6, -8);
    if (kit.once('unbuckleR', 2_000 / DW_MS)) kit.letter('カチャ', 30, -6, 8);
    if (kit.once('heavy', 2_750 / DW_MS)) kit.letter('スッ…', -14, -40, -4);
    // The air whistling past each one as it falls.
    if (tick && ((e > DROP_L + 60 && e < LAND_L) || (e > DROP_R + 60 && e < LAND_R))) {
      const side = e < LAND_L ? -1 : 1;
      const w = weightAt(side, e);
      kit.spawn({ kind: 'dashLine', life: 140, x: w.x - bodyX, y: w.y - 14 - bodyY, rot0: 90, scale0: 1.2, scale1: 0.4 });
    }

    // Each weight hits the ground like a meteor.
    for (const side of SIDES) {
      const land = side < 0 ? LAND_L : LAND_R;
      if (kit.once(side < 0 ? 'boomL' : 'boomR', land / DW_MS)) {
        const cx = (side < 0 ? CRATER_L : CRATER_R) - bodyX;
        const cy = GROUND - bodyY;
        kit.jolt(8);

        kit.shout(side < 0 ? 'ズドンッ!!' : 'ドゴォッ!!', cx + (side < 0 ? 10 : -20), -150 - bodyY, -8 * side, 'fxOrange', 2.4, 800);
        kit.spawn({ kind: 'shockRing', life: 420, x: cx, y: cy - 4, scale0: 0.4, scale1: 2.4 });
        for (let n = 0; n < 7; n++) {
          kit.spawn({ kind: 'p12Chunk', life: 3_200, x: cx - 8 + 16 * kit.random(), y: cy - 6, vx: -150 + 300 * kit.random(), vy: -130 - 130 * kit.random(), gravity: 700, floor: cy, bounce: 0.35, scale0: 0.8 + 0.8 * kit.random(), scale1: 0.8, spin: 400 * kit.flip() });
        }
        for (let n = 0; n < 8; n++) {
          kit.spawn({ kind: 'pebble', life: 2_800, x: cx - 10 + 20 * kit.random(), y: cy - 4, vx: -200 + 400 * kit.random(), vy: -110 - 130 * kit.random(), gravity: 700, floor: cy, bounce: 0.45, scale0: 1.4, scale1: 1.2, spin: 300 * kit.flip() });
        }
      }
    }
    // An impact frame on the body for each landing.
    kit.flash(Math.max(bell(e, LAND_L - 10, LAND_L, LAND_L + 30, LAND_L + 60), bell(e, LAND_R - 10, LAND_R, LAND_R + 30, LAND_R + 60)));
    // The silence after.
    if (kit.once('silence', (HUSH_MS + 100) / DW_MS)) kit.letter('シーン…', -20, -40, 0);

    // The blur: everywhere at once, afterimages left in every spot.
    kit.fade(1 - gone);
    if (gone > 0) {
      const index = clamp(Math.floor((e - BLUR_FROM) / SPOT_MS), 0, SPOTS.length - 1);
      const spot = SPOTS[index] ?? [0, 0];
      kit.front('buddy', spot[0] - bodyX, spot[1] - bodyY, 0, 1, 1);
      if (kit.once(SPOT_ONCE[index] ?? 'spot', (BLUR_FROM + index * SPOT_MS) / DW_MS)) {
        const prev = index === 0 ? ([PIL_X, ON_Y] as const) : (SPOTS[index - 1] ?? [0, 0]);
        const dx = spot[0] - prev[0];
        const dy = spot[1] - prev[1];
        // The ghost of where it just was, shrinking away.
        kit.spawn({ kind: 'buddy', life: 320, x: prev[0] - bodyX, y: prev[1] - bodyY, scale0: 0.95, scale1: 0.6 });
        // A rush of speed lines along the way it went.
        kit.spawn({ kind: 'dashLine', life: 220, x: prev[0] + dx / 2 - bodyX, y: prev[1] + dy / 2 - bodyY, rot0: Math.atan2(dy, dx) * DEG, scale0: Math.hypot(dx, dy) / 24, scale1: 0.4 });
        if (spot[1] === 0) kit.spawn({ kind: 'puff', life: 450, x: spot[0] - bodyX, y: GROUND - 3 - bodyY, vx: -dx, vy: -8, drag: 4, scale0: 1.6, scale1: 2.6 });
      }
    }
    if (kit.once('blur', (BLUR_FROM + 60) / DW_MS)) kit.shout('シュバババッ', -110, -150, -8, 'fxWhite', 2.4, 1_200);
    if (kit.once('stop', BLUR_TO / DW_MS)) {
      kit.jolt(2);
      kit.letter('ザッ', 26, -26, 8);
      for (let n = 0; n < 3; n++) kit.spawn({ kind: 'puff', life: 600, x: -20 - 10 * n, y: 23, vx: -60, vy: -10, drag: 3, scale0: 1.6, scale1: 2.6 });
    }

    // The craters smoking.
    if (tick && e > HUSH_MS && e < 6_300) {
      const side = kit.flip();
      kit.spawn({ kind: 'p12Haze', life: 1_400, x: (side < 0 ? CRATER_L : CRATER_R) - bodyX - 8 + 16 * kit.random(), y: GROUND - 6 - bodyY, vx: 3 * side, vy: -18, scale0: 0.7, scale1: 1.8 });
    }

    // Its own wind, late.
    const gust = dwGust(e);
    if (gust > 0.01 && tick) {
      for (let n = 0; n < 2; n++) kit.spawn({ kind: 'streak', life: 280, x: -90, y: -30 + 56 * kit.random(), vx: 520, rot0: 90, scale0: 1.4, scale1: 0.6 });
    }
    if (kit.once('gust', GUST_MS / DW_MS)) {
      kit.letter('ビュオッ', -40, -40, -8);
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'puff', life: 600, x: -50, y: -14 + 12 * n, vx: 220, vy: -6, drag: 2, scale0: 1.2, scale1: 2.6 });
    }

    const cool = dwCool(e);
    const mouth: [number, number] | null = gust > 0.3 ? [0.3, 0] : cool > 0.5 || dwHush(e) > 0.5 ? [0.04, 0.55] : hold > 0.5 ? [0.04, 0.35] : null;
    return { mouth, head: null };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The rock-paper-scissors punch.
// ═════════════════════════════════════════════════════════════════════════

const RP_MS = 8_400;
/** The boulder, in the world, standing on the ledge: its middle, and its left face where the fist lands. */
const RP_ROCK_X = 150;
const RP_ROCK_FACE = RP_ROCK_X - 50;
const RP_HIT_Y = -12;
/** It hops back into its stance, then dashes in close enough for the punch. */
const RP_STANCE = -20;
const RP_REACH = 30;
const RP_STRIKE_X = RP_ROCK_FACE - RP_REACH;
/** The three calls of the chant, and the throw. */
const CHANT_1 = 950;
const CHANT_2 = 2_300;
const CHANT_3 = 3_100;
const DASH_MS = 4_200;
const DASH_FLY = 120;
const HIT_MS = DASH_MS + DASH_FLY;
/** The hit-stop: everything holds still for a moment, then the boulder bursts. */
const BREAK_MS = HIT_MS + 100;
const STING_MS = 5_950;
const HOME_FROM = 7_050;
const HOME_TO = 7_750;
/** A ring off the fist with each call. */
const CALL_RINGS: readonly (readonly [string, number])[] = [
  ['ring1', CHANT_1],
  ['ring2', CHANT_2],
  ['ring3', CHANT_3],
];

const rpStance = (e: number): number => smoothstep(100, 450, e);
const rpCrouch = (e: number): number => bell(e, 450, 800, DASH_MS, DASH_MS + 60);
const rpGather = (e: number): number => bell(e, CHANT_1, CHANT_1 + 300, BREAK_MS, 5_800);
const rpGrow = (e: number): number => smoothstep(CHANT_1, 3_500, e);
const rpHold = (e: number): number => bell(e, 3_450, 3_600, DASH_MS - 20, DASH_MS);
const rpPunch = (e: number): number => bell(e, DASH_MS, DASH_MS + 60, 5_500, 5_900);
const rpSting = (e: number): number => bell(e, STING_MS, STING_MS + 120, 6_900, 7_100);
/** A pulse with each call of the chant. */
const rpCall = (e: number): number =>
  Math.max(
    bell(e, CHANT_1, CHANT_1 + 60, CHANT_1 + 250, CHANT_1 + 450),
    bell(e, CHANT_2, CHANT_2 + 60, CHANT_2 + 200, CHANT_2 + 380),
    bell(e, CHANT_3, CHANT_3 + 60, CHANT_3 + 200, CHANT_3 + 380),
  );
/** Where the body stands: its stance, the dash in, held there, then two hops home. */
const RP_ARC = { x: 0, y: 0 };
function rpBodyAt(e: number): typeof RP_ARC {
  if (e < DASH_MS) {
    arcAt(rpStance(e), 0, 0, RP_STANCE, 0, 7, RP_ARC);
  } else if (e < HOME_FROM) {
    const t = clamp((e - DASH_MS) / DASH_FLY, 0, 1);
    RP_ARC.x = lerp(RP_STANCE, RP_STRIKE_X, 1 - (1 - t) * (1 - t));
    RP_ARC.y = 0;
  } else {
    // Two hops home, one after the other.
    const t = clamp((e - HOME_FROM) / (HOME_TO - HOME_FROM), 0, 1);
    const first = t < 0.5;
    const k = first ? t * 2 : t * 2 - 1;
    const from = first ? RP_STRIKE_X : RP_STRIKE_X / 2;
    arcAt(smoothstep(0, 1, k), from, 0, first ? RP_STRIKE_X / 2 : 0, 0, 14, RP_ARC);
  }
  return RP_ARC;
}

/** Where the fist is, from the body: cocked at its hip, winding further back with each call, then thrust out. */
const FIST = { x: 0, y: 0 };
function fistAt(e: number): typeof FIST {
  const wind = rpGrow(e);
  // Cocked out past its side, so the blaze round it stays off its face.
  const backX = -36 - 6 * wind;
  const backY = 14 - 3 * wind;
  const thrust = smoothstep(DASH_MS + 30, HIT_MS, e);
  const home = smoothstep(5_500, 5_950, e);
  const sting = rpSting(e);
  FIST.x = lerp(lerp(backX, RP_REACH, thrust), 18, home);
  FIST.y = lerp(lerp(backY, RP_HIT_Y + 2, thrust), 4, home) - 4 * Math.abs(Math.sin(e / 55)) * sting;
  return FIST;
}

/**
 * The rock-paper-scissors punch. A hop back, and it drops into a deep, wide
 * stance, a great boulder waiting across the ground: open hand held out at it
 * like a sight, fist cocked low at its hip. It chants the game, "first comes
 * rock!", and golden light starts pouring into the fist; "jan!", "ken!", each
 * call winding it further back and the light blazing bigger, the ground
 * rumbling. A still beat. Then "rock!": it is across the gap in a blink and
 * the glowing fist lands. Everything holds for an instant, white, then dark
 * with the blaze in it; then the boulder bursts apart and rains down in
 * pieces. Held, savoured, the dust drifting. Then the fist stings, and it
 * shakes it out and hops home.
 */
const rockPaperScissorsPunch: SuperpowerDef = {
  title: 'Rock-Paper-Scissors Punch',
  ms: RP_MS,
  pose(p, { e, k }) {
    const crouch = rpCrouch(e);
    const gather = rpGather(e);
    const grow = rpGrow(e);
    const hold = rpHold(e);
    const punch = rpPunch(e);
    const sting = rpSting(e);
    const call = rpCall(e);
    const at = rpBodyAt(e);
    p.x += at.x * k;
    p.y += at.y * k;
    // The deep stance: low, wide, set, eyes on the rock.
    p.y += 7 * crouch * k;
    p.stretch -= 0.09 * crouch * k;
    p.pear += 0.15 * crouch * k;
    p.rot += 8 * crouch * k;
    blend(p, fierce, Math.max(crouch, punch) * k);
    p.gazeX = lerp(p.gazeX, 0.85, Math.max(crouch, punch) * k);
    p.gazeY = lerp(p.gazeY, 0.05, Math.max(crouch, punch) * k);
    // Each call of the chant: a bounce.
    p.y -= 2 * call * k;
    // The light pouring in: a tremble that grows, stilled for the held beat.
    p.x += (0.2 + 0.8 * grow) * Math.sin(e / 21) * gather * (1 - hold) * (1 - punch) * k;
    blend(p, wide, 0.25 * hold * k);
    // The dash: stretched long along the way it goes, for a frame or two.
    const smear = bell(e, DASH_MS, DASH_MS + 30, HIT_MS - 30, HIT_MS);
    p.stretch -= 0.22 * smear * k;
    p.pear -= 0.1 * smear * k;
    // The punch: thrown in behind it, leaning hard into it.
    p.rot += 12 * punch * k;
    p.stretch -= 0.04 * punch * k;
    p.y += 3 * punch * k;
    blend(p, wide, 0.4 * bell(e, BREAK_MS, BREAK_MS + 40, BREAK_MS + 300, BREAK_MS + 500) * k);
    // The rock bursts: a recoil through the body that dies away.
    if (e > BREAK_MS) p.x -= 3 * springAt((e - BREAK_MS) / 1_000, 4, 7) * (1 - smoothstep(BREAK_MS + 500, BREAK_MS + 700, e)) * k;
    // It stings: eyes screwed up, hopping.
    blend(p, squeeze, sting * k);
    p.y -= 2.2 * Math.abs(Math.sin(e / 110)) * sting * k;
    p.gazeX = lerp(p.gazeX, 0.4, sting * k);
    // Hopping home: squash and stretch with each hop.
    const hop = e > HOME_FROM && e < HOME_TO ? Math.sin(((e - HOME_FROM) / (HOME_TO - HOME_FROM)) * Math.PI * 2) : 0;
    p.stretch += 0.06 * Math.abs(hop) * k;
    p.blush *= 1 - Math.max(crouch, punch) * k;
  },
  stage(kit) {
    const { e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const tick = kit.every(70);
    const crouch = rpCrouch(e);
    const gather = rpGather(e);
    const grow = rpGrow(e);
    const call = rpCall(e);
    const punch = rpPunch(e);
    const fist = fistAt(e);

    // The shots: wide to set up the gap, close on the fist as the chant
    // builds, closer, the eyes on the last call; wide and still for the held
    // beat and the dash; the burst; close on the stinging fist; home.
    // Each change of framing is a slow push or pull, driven here, so the
    // camera never lurches.
    if (e < 3_400) {
      const push = smoothstep(CHANT_1 - 350, CHANT_1 + 450, e);
      const call2 = smoothstep(CHANT_2 - 100, CHANT_2 + 300, e);
      const call3 = smoothstep(CHANT_3 - 100, CHANT_3 + 300, e);
      kit.camera(lerp(0.6, 1, push) * (1 + 0.1 * call2) * (1 + 0.1 * call3), lerp(60, -38, push), 0, -4 * call3);
    } else if (e < BREAK_MS) {
      const pull = smoothstep(3_350, 4_150, e);
      // The pan trails the pull, so the cocked fist stays in shot as it widens.
      kit.camera(lerp(1.21, 0.5, pull), lerp(-38, 75, pull * pull * pull), 0, -4 * (1 - pull));
    } else if (e < STING_MS - 100) kit.camera(lerp(0.5, 0.56, smoothstep(BREAK_MS, BREAK_MS + 400, e)), lerp(75, 96, smoothstep(BREAK_MS, BREAK_MS + 400, e)));
    else if (e < HOME_FROM) {
      const push = smoothstep(STING_MS - 100, STING_MS + 550, e);
      kit.camera(lerp(0.56, 1, push), lerp(96, RP_STRIKE_X + 6, push));
    } else {
      const back = smoothstep(HOME_FROM, HOME_TO, e);
      kit.camera(lerp(1, 0.8, back), lerp(RP_STRIKE_X + 6, 40, back));
    }
    kit.shake((0.3 + 1.2 * grow) * gather * (1 - rpHold(e)) * (e < DASH_MS ? 1 : 0));

    // The boulder, whole, cracked by the fist, then gone to rubble.
    const rock = smoothstep(0, 300, e) * (1 - smoothstep(7_900, 8_350, e));
    const rx = RP_ROCK_X - bodyX;
    const ground = GROUND - bodyY;
    if (e < BREAK_MS) {
      kit.back('p12Boulder', rx, ground, 0, 1, rock);
      if (e >= HIT_MS) kit.back('p12RockCracks', rx, ground, 0, 1, 1);
    }
    const rubble = smoothstep(BREAK_MS, BREAK_MS + 120, e) * rock;
    if (rubble > 0.01) kit.back('p12Rubble', rx, ground, 0, 2.6, rubble);
    // The dust of it, rising and rolling away.
    if (e > BREAK_MS) {
      const t = (e - BREAK_MS) / 1_000;
      const fade = 1 - smoothstep(0.7, 1.9, t);
      if (fade > 0.01) kit.back('p12DustPlume', rx + 10 * t, ground, 0, (0.4 + 0.6 * (1 - Math.exp(-t * 6))) * (0.4 + 0.6 * fade), Math.min(1, 2.5 * fade), 1.5);
    }

    // The aiming hand, held out at the rock; pulled back as the punch goes.
    const aim = crouch * (1 - smoothstep(DASH_MS, DASH_MS + 60, e));
    if (aim > 0.01) kit.front('p12OpenHand', lerp(20, 27, aim), lerp(10, 0, aim), 65, 1.3, Math.min(1, aim * 2));
    if (punch > 0.2) kit.hand(-20, 9);

    // The light gathered into the fist, flaring with each call; motes drawn in from all round.
    const glow = gather * (0.45 + 0.65 * grow + 0.2 * call) * (1 - 0.7 * smoothstep(BREAK_MS + 200, 5_700, e));
    if (glow > 0.02) {
      // Kept to the fist while it is cocked beside the body; full size once it is thrown.
      const size = e < DASH_MS ? Math.min(glow, 0.85) : glow;
      kit.front(flick(e, 60) ? 'p12FistGlowA' : 'p12FistGlowB', fist.x, fist.y, 0, size * (1 + 0.06 * Math.sin(e / 40)), Math.min(1, gather * 1.3));
      kit.back('haloGold', 0, 2, 0, 0.7 + 0.35 * grow, 0.4 * gather * grow);
    }
    const fistOn = smoothstep(300, 600, e) * (1 - smoothstep(7_900, 8_200, e));
    kit.front('p12Fist', fist.x, fist.y, 0, 1.2, fistOn);
    if (glow > 0.3) kit.front('p12FistShine', fist.x, fist.y, 0, 1.2, Math.min(1, 2 * (glow - 0.3)));
    if (tick && gather > 0.3 && e < DASH_MS) {
      const a = kit.random() * Math.PI * 2;
      const r = 34 + 14 * kit.random();
      kit.spawn({ kind: 'p12Ember', life: 360, x: fist.x + r * Math.cos(a), y: fist.y + r * Math.sin(a), vx: (-r * Math.cos(a)) / 0.36, vy: (-r * Math.sin(a)) / 0.36, scale0: 1.4, scale1: 0.5 });
      // The ground rumbling as it builds: grit lifting off the ledge round it.
      if (e > 2_000 && kit.random() < 0.35) kit.spawn({ kind: 'pebble', life: 700, x: (kit.flip() > 0 ? 30 : -50) + 30 * kit.random(), y: GROUND - bodyY - 1, vy: -18 - 14 * kit.random(), scale0: 0.8, scale1: 0.4, spin: 120 * kit.flip() });
    }

    // The chant.
    if (kit.once('call1', CHANT_1 / RP_MS)) kit.shout('さいしょは グー!', -44, -44, -8, 'fxOrange', 1.1, 1_300);
    if (kit.once('rumble', 1_800 / RP_MS)) kit.letter('ゴゴゴ', 24, -36, 8);
    if (kit.once('call2', CHANT_2 / RP_MS)) kit.shout('ジャン!', -58, -26, -10, 'fxOrange', 1.1, 800);
    if (kit.once('call3', CHANT_3 / RP_MS)) kit.shout('ケン!', 12, -28, 8, 'fxOrange', 1.1, 800);
    for (const [name, at] of CALL_RINGS) {
      if (kit.once(name, at / RP_MS)) kit.spawn({ kind: 'shockRing', life: 380, x: fist.x, y: fist.y, scale0: 0.2, scale1: 0.9 });
    }
    if (kit.once('glint', 3_850 / RP_MS)) kit.spawn({ kind: 'glint', life: 360, x: fist.x + 3, y: fist.y - 6, scale0: 2.2, scale1: 0.4, spin: 180 });

    // Rock: the dash and the punch.
    if (kit.once('rock', DASH_MS / RP_MS)) kit.shout('グー!!', -24, -84, -10, 'fxGold', 2.6, 1_200);
    if (kit.once('dash', (DASH_MS + 40) / RP_MS)) {
      // Afterimages left along the dash, and a rush of speed lines.
      for (let n = 0; n < 3; n++) {
        const x = lerp(RP_STANCE, RP_STRIKE_X, 0.15 + 0.25 * n) - bodyX;
        kit.spawn({ kind: 'buddy', life: 220 + 60 * n, x, y: 6 - bodyY, scale0: 0.95, scale1: 0.7 });
      }
      for (let n = 0; n < 6; n++) {
        kit.spawn({ kind: 'dashLine', life: 260, x: lerp(RP_STANCE, RP_STRIKE_X, kit.random()) - bodyX, y: -20 + 40 * kit.random() - bodyY, scale0: 2.4, scale1: 0.6 });
      }
    }
    // The hit: a white frame, then a dark one with the blaze in it, everything held still.
    const white = bell(e, HIT_MS - 5, HIT_MS, HIT_MS + 35, HIT_MS + 45);
    const dark = bell(e, HIT_MS + 35, HIT_MS + 45, BREAK_MS - 10, BREAK_MS + 30);
    kit.flash(white);
    if (white > 0.01) kit.front('veilWhite', RP_ROCK_FACE - bodyX, RP_HIT_Y - bodyY, 0, 2.2, white);
    if (dark > 0.01) kit.back('veilDark', RP_ROCK_FACE - bodyX, RP_HIT_Y - bodyY, 0, 2.2, dark);
    const flare = bell(e, HIT_MS, HIT_MS + 20, BREAK_MS + 60, BREAK_MS + 300);
    if (flare > 0.01) kit.front('p12PunchFlare', RP_ROCK_FACE - bodyX, RP_HIT_Y - bodyY, (e / 6) % 360, (1 + 0.5 * smoothstep(HIT_MS, BREAK_MS + 200, e)) * flare, flare);
    if (kit.once('hit', HIT_MS / RP_MS)) kit.jolt(4);

    // The boulder bursts apart and rains down in pieces.
    if (kit.once('burst', BREAK_MS / RP_MS)) {
      kit.jolt(10);
      kit.shout('ドォォンッ!!', rx - 40, -120 - bodyY, 8, 'fxOrange', 2.6, 1_300);
      kit.spawn({ kind: 'shockRing', life: 520, x: RP_ROCK_FACE - bodyX, y: RP_HIT_Y - bodyY, scale0: 0.6, scale1: 3.4 });
      for (let n = 0; n < 12; n++) {
        kit.spawn({
          kind: 'p12Chunk',
          life: 3_400,
          x: rx - 30 + 60 * kit.random(),
          y: ground - 20 - 50 * kit.random(),
          vx: 30 + 260 * kit.random(),
          vy: -160 - 220 * kit.random(),
          gravity: 620,
          floor: ground,
          bounce: 0.38,
          scale0: 1.6 + 1.6 * kit.random(),
          scale1: 1.6,
          spin: 360 * kit.flip(),
        });
      }
      for (let n = 0; n < 10; n++) {
        kit.spawn({ kind: 'pebble', life: 3_000, x: rx - 30 + 60 * kit.random(), y: ground - 40 * kit.random(), vx: -60 + 300 * kit.random(), vy: -120 - 200 * kit.random(), gravity: 620, floor: ground, bounce: 0.45, scale0: 1.8, scale1: 1.5, spin: 300 * kit.flip() });
      }
    }
    // Dust drifting up off the rubble; the fist smoking.
    if (tick && e > BREAK_MS + 600 && e < 6_900 && kit.random() < 0.25) {
      kit.spawn({ kind: 'p12Haze', life: 1_300, x: rx - 40 + 80 * kit.random(), y: ground - 10, vy: -12, scale0: 0.9, scale1: 2.2 });
    }
    if (tick && e > BREAK_MS + 200 && e < STING_MS && kit.random() < 0.3) {
      kit.spawn({ kind: 'steamPuff', life: 900, x: fist.x, y: fist.y - 6, vy: -20, scale0: 0.3, scale1: 0.9 });
    }

    // It stings.
    const sting = rpSting(e);
    if (sting > 0.01) kit.front('p12Throb', fist.x, fist.y, 0, 1 + 0.15 * Math.abs(Math.sin(e / 90)), sting);
    if (kit.once('sting', (STING_MS + 100) / RP_MS)) kit.letter('ジーン…', 20, -36, 8);
    if (kit.once('tear', (STING_MS + 450) / RP_MS)) kit.tear();

    const mouth: [number, number] | null =
      punch > 0.3 && e < 5_200 ? [0.9 * punch, 0.1] : call > 0.2 ? [0.7 * call, 0.15] : sting > 0.3 ? [0.25, 0] : gather > 0.3 ? [0.06, 0] : null;
    return { mouth, head: null };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The electric speed.
// ═════════════════════════════════════════════════════════════════════════

const SB_MS = 7_400;
/** The training dummy, in the world, far across the ground. */
const SB_DUMMY_X = 176;
/** A blue spark and it is gone; back before anyone could see it go. */
const GO_MS = 2_750;
const BACK_MS = 2_890;
/** The way it went, in the world: in at the dummy, round behind it, over it, and home. */
const PATH: readonly (readonly [number, number])[] = [
  [0, 0],
  [142, -6],
  [204, -4],
  [172, -96],
  [70, -46],
  [0, 0],
];
/** Its afterimages, arriving late, one by one, at the corners of the path: where, and leaning how far. */
const GHOSTS: readonly (readonly [number, number, number])[] = [
  [142, -6, 16],
  [204, -4, -12],
  [172, -96, 0],
  [70, -46, -10],
];
const GHOST_AT = [3_150, 3_420, 3_690, 3_960] as const;
const GHOST_ONCE = ['ghost0', 'ghost1', 'ghost2', 'ghost3'] as const;
/** The dummy feels the hit, late, and is knocked flying. */
const ZAP_MS = 4_250;
const KNOCK: Toss = { x: SB_DUMMY_X, y: 0, vx: 56, vy: -230, gravity: 700, floor: 14, bounce: 0.25, grip: 0.5, spin: 150 };
const DUMMY_FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const OFF_MS = 5_400;
/** Static left over: one last little zap. */
const JOLT_MS = 6_150;

const sbOn = (e: number): number => smoothstep(400, 1_100, e) * (1 - smoothstep(OFF_MS, OFF_MS + 500, e));
const sbHair = (e: number): number => smoothstep(900, 1_500, e) * (1 - smoothstep(OFF_MS, OFF_MS + 400, e));
const sbCharge = (e: number): number => bell(e, 400, 900, GO_MS - 20, GO_MS);
const sbHold = (e: number): number => bell(e, 2_300, 2_450, GO_MS - 20, GO_MS);
const sbGone = (e: number): number => bell(e, GO_MS - 8, GO_MS, BACK_MS, BACK_MS + 8);
const sbCool = (e: number): number => bell(e, BACK_MS, BACK_MS + 30, OFF_MS + 300, OFF_MS + 600);
const sbGlance = (e: number): number => bell(e, ZAP_MS - 120, ZAP_MS, ZAP_MS + 450, ZAP_MS + 650);
const sbJolt = (e: number): number => bell(e, JOLT_MS, JOLT_MS + 40, JOLT_MS + 260, JOLT_MS + 480);
const sbSheepish = (e: number): number => bell(e, JOLT_MS + 450, JOLT_MS + 650, 7_000, 7_300);

/**
 * The electric speed. It looks across at the dummy, and its outline goes
 * white-blue, crackling; its hair of light stands straight up, arcs snapping
 * off it. A close look at its eyes, the light crawling over its face. A still
 * beat, wide, the dummy far off. A blue spark, and it is gone; a blink later
 * it is back where it stood, looking the other way, and a bolt of lightning
 * hangs in the air along the way it went: there and back. Only then do its
 * afterimages arrive, one by one, late: lunging at the dummy, behind it, over
 * it, coming home. Then the dummy feels it, all at once, and is knocked
 * flying, smoking. The crackle dies down; one last bit of static zaps the
 * avatar and it jumps.
 */
const lightningSpeedBlink: SuperpowerDef = {
  title: 'Lightning Speed Blink',
  costume: { body: 'hoodie' },
  ms: SB_MS,
  pose(p, { e, k }) {
    const charge = sbCharge(e);
    const hold = sbHold(e);
    const cool = sbCool(e);
    const glance = sbGlance(e);
    const jolt = sbJolt(e);
    const sheepish = sbSheepish(e);
    // The charge: eyes narrowed on the dummy, set low, buzzing with it.
    blend(p, fierce, 0.7 * charge * k);
    blend(p, halfLid, 0.7 * charge * k);
    p.gazeX = lerp(p.gazeX, 0.8, charge * k);
    p.gazeY = lerp(p.gazeY, 0.05, charge * k);
    p.y += 3 * charge * k;
    p.rot += 5 * charge * k;
    p.pear += 0.06 * charge * k;
    p.x += 0.5 * jitter(e, 3) * charge * (1 - hold) * k;
    // The held beat: still, drawn in.
    p.stretch -= 0.03 * hold * k;
    // Back already: upright, looking away, nothing to see.
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, -0.6, cool * (1 - glance) * k);
    p.gazeY = lerp(p.gazeY, -0.1, cool * k);
    p.rot -= 4 * cool * k;
    p.stretch += 0.03 * cool * k;
    // A sideways glance as the dummy finally feels it.
    p.gazeX = lerp(p.gazeX, 0.8, glance * k);
    // The last zap: it jumps, eyes round.
    blend(p, round, jolt * k);
    p.y -= 9 * bell(e, JOLT_MS, JOLT_MS + 50, JOLT_MS + 60, JOLT_MS + 280) * k;
    p.stretch += 0.08 * jolt * k;
    // Then a sheepish little smile.
    blend(p, happy, 0.8 * sheepish * k);
    p.blush *= 1 - charge * k;
  },
  stage(kit) {
    const { e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const tick = kit.every(60);
    const on = sbOn(e);
    const hair = sbHair(e);
    const gone = sbGone(e);

    // The shots: medium as the charge comes up, close on the eyes, wide and
    // still for the beat and the vanishing, the late afterimages and the
    // dummy knocked flying; medium again for the last zap.
    // A push in on its eyes, then one long pull back through the held beat
    // until the dummy is in shot; held wide; an easy push home at the end.
    if (e < 1_850) {
      const push = smoothstep(1_200, 1_600, e);
      kit.camera(lerp(1.05, 1.35, push), 0, 0, 3 * push);
    } else if (e < 4_950) {
      const pull = smoothstep(1_850, 2_700, e);
      // The pan trails the pull, so it never slides out of the left edge.
      kit.camera(lerp(1.35, 0.5, pull), lerp(0, 84, pull * pull * pull), 0, 3 * (1 - pull));
    } else {
      const home = smoothstep(4_950, 5_750, e);
      kit.camera(lerp(0.5, 1, home), lerp(84, 0, home));
    }
    kit.shake(0.6 * sbCharge(e) * (1 - sbHold(e)));

    // The dummy: standing far off; knocked flying when the hit finally reaches it.
    const dummy = smoothstep(0, 350, e) * (1 - smoothstep(6_300, 6_800, e));
    const ground = -bodyY;
    if (e < ZAP_MS) {
      kit.front('sackDummy', SB_DUMMY_X - bodyX, ground, 0, 1.2, dummy);
    } else {
      const f = tossAt((e - ZAP_MS) / 1_000, KNOCK, DUMMY_FLIGHT);
      const rot = f.resting ? 90 : Math.min(f.rot, 100);
      kit.front('sackDummy', f.x - bodyX, f.y + ground, rot, 1.2, dummy);
      if (kit.once('thud', (ZAP_MS + 700) / SB_MS)) {
        kit.jolt(3);
        for (let n = 0; n < 4; n++) kit.spawn({ kind: 'puff', life: 600, x: f.x - bodyX - 20 + 40 * kit.random(), y: GROUND - 3 - bodyY, vx: -40 + 80 * kit.random(), vy: -14, drag: 3, scale0: 1.4, scale1: 2.4 });
      }
      // Smoking where it lies, crackling now and then.
      if (tick && e < 6_000 && kit.random() < 0.35) {
        kit.spawn({ kind: 'smokePuff', life: 1_000, x: f.x - bodyX + 8 * kit.random(), y: f.y + ground - 8, vy: -18, scale0: 0.4, scale1: 1.2 });
      }
      if (tick && e < ZAP_MS + 700) {
        kit.spawn({ kind: 'blueCrackle', life: 110, x: f.x - bodyX - 14 + 28 * kit.random(), y: f.y + ground - 16 + 28 * kit.random(), rot0: 360 * kit.random(), scale0: 1.4, scale1: 1.6 });
      }
    }

    // The aura: a crackling white-blue outline and hair of light standing up.
    const aura = on * (1 - gone);
    if (aura > 0.01) {
      kit.back(flick(e, 50) ? 'p12VoltRingA' : 'p12VoltRingB', 0, 0, flick(e, 100) ? 0 : 12, 1 + 0.03 * jitter(e, 1), 0.95 * aura);
      kit.tint('fxCyan', 0.1 * aura);
    }
    const spikes = hair * (1 - gone);
    if (spikes > 0.01) kit.back(flick(e, 70) ? 'p12VoltHairA' : 'p12VoltHairB', 0, 6 * (1 - hair), 0, 0.55 + 0.5 * hair, spikes);
    if (tick && aura > 0.2 && kit.random() < 0.7) {
      const a = kit.random() * Math.PI * 2;
      kit.spawn({ kind: 'blueCrackle', life: 110, x: 28 * Math.cos(a), y: 28 * Math.sin(a), rot0: a * DEG + 90, scale0: 0.9 + 0.5 * on, scale1: 1.2 });
    }
    // In the close-up, light crawling over its face.
    if (tick && e > 1_300 && e < 2_350 && kit.random() < 0.5) {
      kit.spawn({ kind: 'blueCrackle', life: 90, x: -16 + 32 * kit.random(), y: -14 + 26 * kit.random(), rot0: 360 * kit.random(), scale0: 0.7, scale1: 0.9 });
    }
    if (kit.once('pop', 650 / SB_MS)) kit.letter('パチッ', 30, -30, 8);
    if (kit.once('crackle', 1_500 / SB_MS)) kit.shout('バチバチッ', -40, -36, -8, 'fxCyan', 1.2, 1_100);

    // Gone: one white frame, a blue spark, and nothing there; back a blink later.
    kit.fade(1 - gone);
    kit.flash(bell(e, GO_MS - 50, GO_MS - 35, GO_MS - 15, GO_MS));
    if (kit.once('go', GO_MS / SB_MS)) {
      kit.jolt(2);
      for (let n = 0; n < 8; n++) {
        const a = (n / 8) * Math.PI * 2;
        kit.spawn({ kind: 'p12SparkBlue', life: 320, x: 8 * Math.cos(a), y: 8 * Math.sin(a), vx: 220 * Math.cos(a), vy: 220 * Math.sin(a), drag: 5, scale0: 1.8, scale1: 0.4, spin: 300 });
      }
      kit.spawn({ kind: 'shockRing', life: 260, scale0: 0.4, scale1: 1.4 });
    }
    if (kit.once('back', BACK_MS / SB_MS)) {
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'p12SparkBlue', life: 240, x: -20 + 40 * kit.random(), y: -20 + 40 * kit.random(), scale0: 1.2, scale1: 0.3 });
    }
    // The way it went, a bolt of lightning hanging in the air, there and back.
    const trail = bell(e, GO_MS, GO_MS + 10, GO_MS + 260, GO_MS + 420);
    if (trail > 0.01) {
      for (let i = 0; i + 1 < PATH.length; i++) {
        const a = PATH[i];
        const b = PATH[i + 1];
        if (!a || !b) continue;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const kind = flick(e + 40 * i, 45) ? 'p12BoltA' : 'p12BoltB';
        kit.front(kind, a[0] - bodyX, a[1] - bodyY, Math.atan2(dy, dx) * DEG, 1, trail, Math.hypot(dx, dy) / 100);
      }
    }

    // The afterimages, arriving late, one by one, each with a crack.
    for (let i = 0; i < GHOSTS.length; i++) {
      const ghost = GHOSTS[i];
      const at = GHOST_AT[i] ?? 0;
      if (!ghost) continue;
      const g = bell(e, at, at + 25, at + 300, at + 420);
      if (g > 0.01) {
        const shrink = 1 - 0.5 * smoothstep(at + 300, at + 420, e);
        kit.front('p12VoltGhost', ghost[0] - bodyX, ghost[1] - bodyY, ghost[2], shrink, g);
      }
      if (kit.once(GHOST_ONCE[i] ?? 'ghost', at / SB_MS)) {
        for (let n = 0; n < 4; n++) {
          const a = kit.random() * Math.PI * 2;
          kit.spawn({ kind: 'p12SparkBlue', life: 280, x: ghost[0] - bodyX + 20 * Math.cos(a), y: ghost[1] - bodyY + 20 * Math.sin(a), vx: 120 * Math.cos(a), vy: 120 * Math.sin(a), drag: 5, scale0: 1.4, scale1: 0.3, spin: 200 });
        }
        kit.letter(i === 0 ? 'シュンッ' : 'ッ', ghost[0] - 10 - bodyX, ghost[1] - 46 - bodyY, -6);
      }
    }

    // The dummy feels it, all at once.
    if (kit.once('zap', ZAP_MS / SB_MS)) {
      kit.jolt(5);
      kit.shout('ビリビリッ!!', SB_DUMMY_X - 40 - bodyX, -90 - bodyY, 8, 'fxCyan', 2.2, 1_200);
      kit.spawn({ kind: 'shockRing', life: 380, x: SB_DUMMY_X - bodyX, y: -bodyY, scale0: 0.4, scale1: 1.8 });
      for (let n = 0; n < 6; n++) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: 'p12SparkBlue', life: 400, x: SB_DUMMY_X - bodyX, y: -bodyY, vx: 200 * Math.cos(a), vy: 200 * Math.sin(a), drag: 4, scale0: 1.8, scale1: 0.4, spin: 300 });
      }
    }
    if (kit.once('cool', 5_000 / SB_MS)) kit.letter('…フッ', -40, -30, -6);

    // One last bit of static.
    const zap = sbJolt(e);
    if (zap > 0.01) kit.back('p12VoltHairA', 0, 2, 0, 0.85, zap);
    if (kit.once('jolt', JOLT_MS / SB_MS)) {
      kit.letter('ピリッ', 22, -40, 8);
      kit.spawn({ kind: 'p12SparkBlue', life: 300, x: 4, y: -28, scale0: 1.8, scale1: 0.4, spin: 300 });
      kit.spawn({ kind: 'blueCrackle', life: 160, x: -6, y: -30, scale0: 1.2, scale1: 1.4, rot0: 20 });
    }

    const mouth: [number, number] | null = zap > 0.3 ? [0.4, 0] : sbSheepish(e) > 0.3 ? [0.05, 0.7] : sbCool(e) > 0.5 ? [0.03, 0.4] : null;
    return { mouth, head: null };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The prayer and the golden giant.
// ═════════════════════════════════════════════════════════════════════════

const PG_MS = 8_400;
/** The giant stands behind it, a little to its right, in the world. */
const GIANT_X = 40;
/** The target, far across the ground: a great boulder, and the print the palm leaves over it. */
const TARGET_X = 196;
/** The giant palm's size, and how far its fingertips reach below its middle when it points down. */
/** The giant's ring of arms (as drawn in its sprite): its middle above the ground, and its radius. */
const G_RING_Y = -178;
const G_RING_R = 168;
const PALM_SIZE = 2.6;
const PALM_REACH = 30 * PALM_SIZE;
/** Its shoulder, where the striking arm comes from, and where the raised palm waits above the target. */
const SHOULDER_X = GIANT_X + 56;
const SHOULDER_Y = GROUND - 168;
const RAISED_X = TARGET_X - 6;
const RAISED_Y = -250;
/** The bow, the prayer, the giant rising, its eyes opening. */
const PRAY_MS = 1_100;
const RISE_FROM = 2_000;
const RISE_TO = 3_700;
const LIFT_FROM = 3_700;
const OPEN_MS = 4_260;
/** The swat: faster than the eye; a hit-stop; pressed there; lifted away. */
const SWAT_MS = 4_750;
const SWAT_FLY = 60;
const SLAP_MS = SWAT_MS + SWAT_FLY;
const STOP_MS = SLAP_MS + 90;
const LIFT_AWAY = 5_450;
const FADE_FROM = 5_900;

const pgBow = (e: number): number => Math.max(bell(e, 150, 450, 750, 1_050), bell(e, 6_900, 7_200, 7_450, 7_700));
const pgPray = (e: number): number => bell(e, PRAY_MS, PRAY_MS + 300, 7_550, 7_900);
const pgEyesOpen = (e: number): number => smoothstep(OPEN_MS, OPEN_MS + 120, e) * (1 - smoothstep(6_300, 6_600, e));
const pgRise = (e: number): number => smoothstep(RISE_FROM, RISE_TO, e);
const pgGiant = (e: number): number => pgRise(e) * (1 - smoothstep(FADE_FROM - 300, 6_400, e));
const pgSnap = (e: number): number => bell(e, SWAT_MS, SWAT_MS + 40, 5_600, 5_950);
/** The palm: raised slowly out of the ring, down in a blink, pressed there, lifted away. */
const pgRaise = (e: number): number => smoothstep(LIFT_FROM, OPEN_MS + 200, e);
const pgSwat = (e: number): number => smoothstep(SWAT_MS, SLAP_MS, e) * (1 - smoothstep(LIFT_AWAY, 5_850, e));
const pgPeek = (e: number): number => bell(e, 7_650, 7_750, 8_050, 8_300);

/** Where the striking palm is, in the world. */
const PALM_AT = { x: 0, y: 0 };
function palmAt(e: number): typeof PALM_AT {
  const raise = pgRaise(e);
  const swat = pgSwat(e);
  const restX = GIANT_X + G_RING_R * 0.82;
  const restY = GROUND + G_RING_Y - G_RING_R * 0.5;
  const upX = lerp(restX, RAISED_X, raise);
  const upY = lerp(restY, RAISED_Y, raise);
  PALM_AT.x = lerp(upX, TARGET_X, swat);
  PALM_AT.y = lerp(upY, GROUND - PALM_REACH, swat) - 30 * smoothstep(LIFT_AWAY, 5_850, e);
  return PALM_AT;
}

/**
 * The prayer. It bows, and presses its palms together, eyes closed, utterly
 * serene and utterly still. Behind it, slowly, an enormous golden figure of
 * light rises, ten times its height: a calm face in a halo, hands pressed
 * together like its own, a great ring of arms fanned out behind. It looms,
 * and one of those arms lifts high over a boulder far across the ground. A
 * held beat. Its eyes open. The palm comes down faster than the eye can
 * follow, in step with its own hand: a white frame, a dark one with the gold
 * hand in it, the ground jumps, and when the palm lifts there is a great
 * handprint pressed into the ground where the boulder was. The giant fades
 * away. It bows again, then peeks one eye open at what it did.
 */
const giantSpiritPalm: SuperpowerDef = {
  title: 'Giant Spirit Palm',
  costume: { body: 'kimono' },
  ms: PG_MS,
  pose(p, { e, k }) {
    const bow = pgBow(e);
    const pray = pgPray(e);
    const open = pgEyesOpen(e);
    const snap = pgSnap(e);
    const peek = pgPeek(e);
    // The bows: head down, eyes closed.
    blend(p, asleep, bow * k);
    p.gazeY = lerp(p.gazeY, 1, bow * k);
    p.y += 3 * bow * k;
    p.stretch -= 0.06 * bow * k;
    p.pear += 0.08 * bow * k;
    p.rot += 4 * bow * k;
    // Prayer: eyes closed, serene, nothing moving but a slow breath.
    blend(p, asleep, pray * (1 - open) * (1 - peek) * k);
    p.gazeX = lerp(p.gazeX, 0, pray * k);
    p.stretch += 0.012 * Math.sin(e / 650) * pray * k;
    // The eyes open, level and steady, on the target.
    blend(p, fierce, 0.6 * open * k);
    blend(p, halfLid, 0.7 * open * k);
    p.gazeX = lerp(p.gazeX, 0.85, open * k);
    p.gazeY = lerp(p.gazeY, 0.1, open * k);
    // The swat: its hand snaps down with the giant's, and the ground shakes.
    p.rot += 6 * snap * k;
    p.y += 1.5 * snap * k;
    if (e > SLAP_MS) p.y -= 2 * Math.max(0, springAt((e - STOP_MS) / 1_000, 4, 8)) * (e > STOP_MS ? 1 : 0) * k;
    // A peek, one eye open, at what it did.
    p.wink = lerp(p.wink, 1, peek * k);
    p.gazeX = lerp(p.gazeX, 0.9, peek * k);
    p.gazeY = lerp(p.gazeY, 0.4, peek * k);
    p.blush = lerp(p.blush, Math.max(p.blush, 0.6), peek * k);
  },
  stage(kit) {
    const { e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const tick = kit.every(110);
    const pray = pgPray(e);
    const snap = pgSnap(e);
    const giant = pgGiant(e);
    const rise = pgRise(e);
    const swat = pgSwat(e);

    // The shots: medium for the bow, close on the praying hands, then a slow
    // pull back as the giant rises until the avatar is a speck at its feet;
    // a cut to its eyes opening; wide for the strike; on the print as the
    // giant fades; medium for the bow and the peek.
    // One push in on the prayer, one long pull back as the giant rises, held;
    // hard cuts, each behind a white frame, to its eyes opening and back out
    // for the hit; then easy moves to the print and home.
    if (e < RISE_FROM) kit.camera(lerp(1, 1.4, smoothstep(PRAY_MS - 100, PRAY_MS + 500, e)), 0);
    else if (e < OPEN_MS) {
      const pull = smoothstep(RISE_FROM, RISE_TO, e);
      kit.camera(lerp(1.4, 0.5, pull), lerp(0, 96, pull));
    } else if (e < SLAP_MS) kit.camera(1.4, 0);
    else if (e < FADE_FROM) kit.camera(0.5, 96);
    else if (e < 6_800) {
      const over = smoothstep(FADE_FROM, 6_500, e);
      kit.camera(lerp(0.5, 0.6, over), lerp(96, 170, over));
    } else {
      const home = smoothstep(6_800, 7_500, e);
      kit.camera(lerp(0.6, 1, home), lerp(170, 20, home));
    }
    if (kit.once('openCut', OPEN_MS / PG_MS)) kit.cut();
    if (kit.once('slapCut', SLAP_MS / PG_MS)) kit.cut();
    // The white frame the cut to its eyes hides behind.
    const blink = bell(e, OPEN_MS - 25, OPEN_MS, OPEN_MS + 30, OPEN_MS + 90);
    if (blink > 0.01) kit.front('veilWhite', 60 - bodyX, -120 - bodyY, 0, 3.4, blink);
    kit.shake(0.8 * bell(e, RISE_FROM, RISE_FROM + 300, RISE_TO - 200, RISE_TO + 100));

    // The giant: the light it stands in, the ring of arms, the calm figure, rising up behind.
    if (giant > 0.01) {
      // It grows up out of its own light, standing on the ground (never below it), and drifts up as it fades.
      const lift = -24 * smoothstep(FADE_FROM, 6_700, e);
      const size = (0.78 + 0.22 * rise) * (1 + 0.008 * Math.sin(e / 700));
      const gx = GIANT_X - bodyX;
      const gy = GROUND - bodyY + lift;
      kit.back('p12GiantGlow', gx, gy, 0, size, giant * (0.85 + 0.15 * Math.sin(e / 320)));
      kit.back('p12GiantArms', gx, gy, 0, size, giant * giant);
      kit.back('p12GiantBody', gx, gy, 0, size, giant * giant);
      // A pale light round the little praying figure, so it holds its own against the gold.
      kit.back('p12PrayGlow', 0, 0, 0, 1.9, 0.55 * giant);
      if (tick && kit.random() < 0.6) {
        kit.spawn({ kind: 'p12Mote', life: 1_400, x: gx - 160 + 320 * kit.random(), y: gy - 260 * kit.random(), vy: -40 - 30 * kit.random(), scale0: 2.2, scale1: 0.6 });
      }
    }
    if (kit.once('hum', (RISE_FROM + 300) / PG_MS)) kit.shout('ゴゴゴゴ', -80, -60, -8, 'fxGold', 2.2, 1_400);

    // The target far across the ground, then the print where it was.
    const world = smoothstep(0, 300, e) * (1 - smoothstep(7_900, 8_350, e));
    const tx = TARGET_X - bodyX;
    const ground = GROUND - bodyY;
    if (e < SLAP_MS) kit.back('p12Boulder', tx, ground, 0, 1, world);
    else {
      kit.back('p12PalmPrint', tx, ground + 2, 0, 3.4, world);
      kit.back('p12Rubble', tx + 96, ground, 0, 1.3, world);
      kit.back('p12Rubble', tx - 100, ground, 0, 1, world, -1);
    }

    // The striking arm and its palm: lifted out of the ring, then down.
    if (giant > 0.01) {
      const palm = palmAt(e);
      const px = palm.x - bodyX;
      const py = palm.y - bodyY;
      const sx = SHOULDER_X - bodyX;
      const sy = SHOULDER_Y - bodyY;
      const lx = px - sx;
      const ly = py - sy;
      const out = Math.max(pgRaise(e), swat);
      if (out > 0.01) {
        kit.back('p12GiantLimb', sx, sy, Math.atan2(ly, lx) * DEG, 1.2, giant * Math.min(1, out * 3), Math.hypot(lx, ly) / 10);
        kit.back('p12GiantPalm', px, py, swat > 0.5 ? 180 : lerp(0, 20, pgRaise(e)), PALM_SIZE, giant * Math.min(1, out * 3));
      }
    }
    // Smear lines down its path, for the frames it takes.
    if (kit.once('swat', SWAT_MS / PG_MS)) {
      kit.jolt(3);
      for (let n = 0; n < 8; n++) {
        kit.spawn({ kind: 'dashLine', life: 200, x: tx - 50 + 100 * kit.random(), y: RAISED_Y + 40 + 160 * kit.random() - bodyY, rot0: 90, scale0: 4, scale1: 1 });
      }
    }
    // The hit: a white frame, then a dark one with the golden hand in it, everything held.
    const white = bell(e, SLAP_MS - 5, SLAP_MS, SLAP_MS + 35, SLAP_MS + 45);
    const dark = bell(e, SLAP_MS + 35, SLAP_MS + 45, STOP_MS - 10, STOP_MS + 40);
    kit.flash(white);
    if (white > 0.01) kit.front('veilWhite', tx, -80 - bodyY, 0, 3.4, white);
    if (dark > 0.01) kit.front('veilDark', tx, -60 - bodyY, 0, 2.6, 0.9 * dark);
    if (dark > 0.01) kit.front('p12GiantPalm', tx, ground - PALM_REACH, 180, PALM_SIZE, dark);
    if (kit.once('slap', STOP_MS / PG_MS)) {
      kit.jolt(12);
      kit.shout('ドンッ!!!', tx - 70, -150 - bodyY, 8, 'fxGold', 3, 1_300);
      kit.spawn({ kind: 'shockRing', life: 600, x: tx, y: ground - 4, scale0: 1, scale1: 5.4 });
      for (let n = 0; n < 10; n++) {
        const side = n % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'p12Billow', life: 1_600, x: tx + side * (50 + 30 * kit.random()), y: ground - 10, vx: side * (220 + 200 * kit.random()), vy: -30 - 40 * kit.random(), drag: 3, scale0: 0.9, scale1: 1.6 });
      }
      for (let n = 0; n < 12; n++) {
        kit.spawn({ kind: 'p12Chunk', life: 3_200, x: tx - 50 + 100 * kit.random(), y: ground - 8, vx: -260 + 520 * kit.random(), vy: -200 - 200 * kit.random(), gravity: 700, floor: ground, bounce: 0.38, scale0: 1.4 + 1.4 * kit.random(), scale1: 1.4, spin: 360 * kit.flip() });
      }
    }
    if (tick && e > LIFT_AWAY && e < 7_400 && kit.random() < 0.4) {
      kit.spawn({ kind: 'smokePuff', life: 1_400, x: tx - 60 + 120 * kit.random(), y: ground - 6, vy: -16, scale0: 0.8, scale1: 2 });
    }

    // Its hands: up and pressed together; one snaps down with the giant's and comes back.
    const meet = smoothstep(PRAY_MS - 50, PRAY_MS + 250, e);
    const praying = pray > 0.5 && meet > 0.98;
    if (praying && snap < 0.05) {
      const glow = bell(e, PRAY_MS + 250, PRAY_MS + 350, PRAY_MS + 800, PRAY_MS + 1_300);
      if (glow > 0.01) kit.front('p12PrayGlow', 0, 12, 0, 0.6 + 0.3 * glow, 0.8 * glow);
      kit.front('p12PrayHands', 0, 19, 0, 1.3);
    } else if (snap >= 0.05) {
      // One hand still raised in prayer, the other struck down and out.
      kit.front('p12PrayHands', -3, 19, -8, 1.3, 1, 0.55);
      kit.hand(lerp(6, 26, snap), lerp(6, 16, snap));
    } else if (pray > 0.01 || meet > 0.01) {
      // Coming together at the start, parting at the end.
      const m = e < 5_000 ? meet : pray;
      kit.hand(lerp(-22, -4, m), lerp(13, 7, m));
      kit.hand(lerp(22, 4, m), lerp(13, 7, m));
    }
    if (kit.once('clasp', (PRAY_MS + 250) / PG_MS)) kit.letter('スッ…', 20, -30, 6);
    if (kit.once('open', OPEN_MS / PG_MS)) kit.letter('カッ', 22, -30, 8);
    if (kit.once('bowEnd', 7_250 / PG_MS)) kit.letter('ぺこり', 22, -36, 8);

    const mouth: [number, number] | null = snap > 0.3 && e < 5_100 ? [0.25, 0] : pgPeek(e) > 0.3 ? [0.04, 0.6] : null;
    return { mouth, head: null };
  },
};

export const SUPERPOWERS_12: Record<string, SuperpowerDef> = { giantToadSummon, ankleWeightsDrop, rockPaperScissorsPunch, lightningSpeedBlink, giantSpiritPalm };
