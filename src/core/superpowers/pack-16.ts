/**
 * Superpower pack 16: staffs, blades and the worlds they open. A quiet spell
 * that makes a field of flowers; a body turned to stone and freed; a world of
 * swords under a dusk sky; a blade that gathers light and sweeps it out; a
 * two-blade flurry that leaves a star hanging in the air; a whirl of red
 * threads that snaps into a band.
 *
 * Each entry is a `SuperpowerDef` (see ../superpower-kit.ts); pack-00.ts is
 * the worked example. Every move is directed in shots with `kit.camera`, its
 * light drawn with the glowing paints, and what is thrown falls and lies on
 * the ground. Names are generic: no show, character or technique names
 * anywhere in this file.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt } from '../physics';
import type { Flight } from '../physics';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

// ── shared helpers ──────────────────────────────────────────────────────────

const DEG = 180 / Math.PI;
/** Where the ledge it stands on is, in body units. */
const GROUND = 26;
/** True on alternate stretches of `ms`: for flickering a drawing between two versions. */
const flick = (e: number, ms: number): boolean => Math.floor(e / ms) % 2 === 0;
/** 0..1 with a little overshoot past 1 on the way: for things that pop up and settle. */
const pop = (v: number): number => {
  const t = clamp(v, 0, 1) - 1;
  return 1 + 2.2 * t * t * t + 1.2 * t * t;
};
/** From zoom `a` to zoom `b` evenly in log space: a push or pull that reads as one steady move. */
const zlerp = (a: number, b: number, t: number): number => a * (b / a) ** clamp(t, 0, 1);
/** From angle `a` to angle `b` (degrees) the short way round. */
const turn = (a: number, b: number, t: number): number => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
/** Fast out, soft landing: a cut. */
const cutEase = (v: number): number => 1 - (1 - clamp(v, 0, 1)) ** 3;
/** Repeatable noise in 0..1, for laying things out at load. */
const hash = (i: number, seed: number): number => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** A scratch flight, rewritten whenever something thrown is placed. */
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

// ── the flower field ────────────────────────────────────────────────────────

const FF_MS = 7_600;
const ff = (ms: number): number => ms / FF_MS;
/** Where the staff stands, its foot on the ledge. */
const STAFF_X = 27;
/** The grip, where its hand holds the staff: the staff's foot is 30 below it. */
const STAFF_Y = GROUND - 30;
const FF_TAP = 1_500;
const FF_SPREAD = 2_300;
/** How far the blooming runs from the staff's foot: off both edges of the wide shot. */
const FF_REACH = 200;
const FF_SNEEZE = 6_150;
const CLUMPS: readonly SpriteKind[] = ['p16ClumpA', 'p16ClumpB', 'p16ClumpC', 'p16ClumpD'];

/** The meadow, laid out once: three rows of clumps, far to near. Those close behind it stand behind it. */
const FIELD_X: number[] = [];
const FIELD_Y: number[] = [];
const FIELD_SIZE: number[] = [];
const FIELD_KIND: SpriteKind[] = [];
const FIELD_BEHIND: boolean[] = [];
{
  const rows = [
    { y: GROUND - 7, gap: 25, size: 0.55 },
    { y: GROUND - 2, gap: 29, size: 0.74 },
    { y: GROUND + 1, gap: 34, size: 0.95 },
  ];
  rows.forEach((row, r) => {
    for (let x = -175 + r * 9; x <= 175; x += row.gap) {
      const jx = x + 8 * (hash(x, r + 1) - 0.5);
      // Right in front of it the front row leaves a gap, and nearby it stays low, so its face is never hidden.
      if (r === 2 && Math.abs(jx) < 14) continue;
      const near = r === 2 && Math.abs(jx) < 34;
      FIELD_X.push(jx);
      FIELD_Y.push(row.y);
      FIELD_SIZE.push((near ? 0.45 : row.size) * (0.9 + 0.2 * hash(x, r + 5)));
      FIELD_KIND.push(CLUMPS[Math.floor(hash(x, r + 3) * 4) % 4] ?? 'p16ClumpA');
      FIELD_BEHIND.push(r < 2 && Math.abs(jx) < 32);
    }
  });
}
const FIELD_COUNT = FIELD_X.length;
/** How far the blooming has run from the staff's foot. */
const ffSpread = (q: number): number => FF_REACH * cutEase((q - ff(FF_TAP)) / ff(FF_SPREAD));
const PETALS: readonly SpriteKind[] = ['p16Petal', 'p16PetalW', 'p16PetalB'];

/**
 * The flower-field spell. It takes out a long red staff with a gold crescent
 * cradling a red jewel, closes its eyes, and the jewel lights. It taps the
 * staff on the ground: a ring of light, and the camera pulls far back as a
 * seam of soft light runs out along the ground both ways and the whole
 * meadow blooms up behind it, white, pale blue, pink and yellow, petals
 * lifting on the breeze. It watches with its usual half-lidded calm. A petal
 * drifts down onto its face; it sneezes, and the field shakes loose a flurry.
 */
const bloomingMeadowStaff: SuperpowerDef = {
  title: 'Blooming Meadow Staff',
  costume: { head: 'flowerCrown', body: 'petalDress' },
  ms: FF_MS,
  pose(p, { q, e, k }) {
    const calm = bell(q, ff(500), ff(900), ff(FF_TAP + 100), ff(FF_TAP + 400));
    const tap = bell(q, ff(FF_TAP - 40), ff(FF_TAP), ff(FF_TAP + 60), ff(FF_TAP + 260));
    const watch = bell(q, ff(FF_TAP + 300), ff(FF_TAP + 700), ff(5_400), ff(5_600));
    const admire = bell(q, ff(3_900), ff(4_300), ff(5_300), ff(5_600));
    const tickle = bell(q, ff(5_650), ff(5_850), ff(FF_SNEEZE - 20), ff(FF_SNEEZE));
    const sneeze = bell(q, ff(FF_SNEEZE), ff(FF_SNEEZE + 40), ff(FF_SNEEZE + 160), ff(FF_SNEEZE + 420));
    const after = bell(q, ff(FF_SNEEZE + 300), ff(FF_SNEEZE + 500), ff(7_200), ff(7_500));
    // Eyes softly closed while it gathers the spell.
    blend(p, asleep, calm * k);
    p.y -= 1 * calm * k;
    // A small nod with the tap.
    p.y += 1.4 * tap * k;
    p.stretch -= 0.03 * tap * k;
    // Watching the flowers run away along the ground with half-lidded calm, then just looking, swaying a little.
    blend(p, halfLid, 0.75 * watch * k);
    p.gazeX = lerp(p.gazeX, -0.8 * Math.sin((q - ff(FF_TAP)) * 7), watch * (1 - admire) * k);
    p.gazeY = lerp(p.gazeY, 0.25, watch * k);
    p.rot += 3 * Math.sin(e / 620) * watch * k;
    p.blush = lerp(p.blush, 0.45, admire * k);
    // The petal tickles: eyes screw up, it draws a breath.
    blend(p, squeeze, tickle * k);
    p.stretch += 0.07 * tickle * k;
    p.y -= 1.6 * tickle * k;
    p.gazeX = lerp(p.gazeX, 0, tickle * k);
    // The sneeze: a jolt down and forward.
    blend(p, squeeze, sneeze * k);
    p.stretch -= 0.12 * sneeze * k;
    p.y += 2.6 * sneeze * k;
    p.rot += 6 * sneeze * k;
    blend(p, happy, after * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const staff = smoothstep(0, ff(450), q) * (1 - smoothstep(ff(7_000), ff(7_400), q));
    const lift = 4.5 * bell(q, ff(1_050), ff(1_350), ff(FF_TAP - 80), ff(FF_TAP));
    const spread = ffSpread(q);
    const wilt = smoothstep(ff(6_900), ff(7_400), q);

    // The shots: a slow push on the staff and its closed eyes; a cut far back as the meadow
    // blooms; drifting slowly in while it looks; close on its face for the petal; out again.
    // Every change of framing is a slow, steady move (evenly in log zoom), so nothing lurches.
    if (q < ff(FF_TAP)) {
      const push = smoothstep(ff(200), ff(FF_TAP), q);
      kit.camera(lerp(1.02, 1.2, push), lerp(4, 12, push));
    } else if (q < ff(4_900)) {
      // The pull back rides out with the blooming, over a full second.
      const pull = smoothstep(ff(FF_TAP), ff(FF_TAP + 1_050), q);
      const drift = smoothstep(ff(2_600), ff(4_900), q);
      kit.camera(zlerp(1.2, 0.55, pull) * lerp(1, 1.08, drift), lerp(12, 6, pull));
    } else if (q < ff(6_600)) {
      // A slow push in on its face as the petal comes down.
      const push = smoothstep(ff(4_900), ff(5_750), q);
      kit.camera(zlerp(0.594, 1.25, push), lerp(6, -2, push));
    } else {
      const out = smoothstep(ff(6_600), ff(7_300), q);
      kit.camera(lerp(1.25, 1, out), lerp(-2, 0, out));
    }

    // The staff, its foot on the ground beside it, and the hand that holds it.
    if (staff > 0.01) {
      kit.front('p16Staff', STAFF_X, STAFF_Y - lift, 2, 1, staff);
      kit.hand(STAFF_X - 2.6, STAFF_Y - lift - 1);
      // The jewel lights as it gathers the spell, flares at the tap, and glows on softly while the field blooms.
      const jewel = Math.max(smoothstep(ff(800), ff(1_400), q) * (1 - smoothstep(ff(FF_TAP + 200), ff(2_600), q)), 0.4 * bell(q, ff(2_400), ff(2_800), ff(4_400), ff(5_000)));
      const flare = bell(q, ff(FF_TAP - 20), ff(FF_TAP), ff(FF_TAP + 80), ff(FF_TAP + 400));
      if (jewel > 0.01) kit.front('p16JewelGlow', STAFF_X + 1.5, STAFF_Y - lift, 0, (0.8 + 0.6 * flare) * (1 + 0.06 * Math.sin(e / 90)), jewel * staff);
    }
    // The free hand: at its side, then opened outward with the spell, softly.
    const open = bell(q, ff(FF_TAP - 100), ff(FF_TAP + 250), ff(3_000), ff(3_500));
    kit.hand(lerp(-24, -32, open), lerp(12, 2, open), 0.4 * open, 0.4 * open);

    if (kit.once('jewel', ff(1_000))) {
      kit.spawn({ kind: 'glint', life: 700, x: STAFF_X + 1, y: STAFF_Y - 49, scale0: 1.8, scale1: 0.3, spin: 120 });
    }
    // The tap: a ring of light on the ground at the staff's foot, spreading.
    const ring = clamp((q - ff(FF_TAP)) / ff(1_100), 0, 1);
    if (ring > 0 && ring < 1) kit.back('p16MagicRing', STAFF_X - bodyX, GROUND - bodyY, 0, lerp(0.3, 3.2, cutEase(ring)), 1 - ring * ring);
    if (kit.once('tap', ff(FF_TAP))) {
      kit.jolt(1);
      kit.shout('ふわっ…', -14, -52, -6, 'fxPink', 1.2, 2_000);
    }

    // The green of the meadow spreading along the ground behind the light.
    if (spread > 1) kit.back('p16Meadow', STAFF_X - bodyX, GROUND - bodyY, 0, 1 - 0.6 * wilt, 0.75 * (1 - wilt), (Math.min(spread, 120) * 2) / 200 + 0.05);

    // A seam of soft light runs ahead of the blooming, both ways.
    const running = clamp((q - ff(FF_TAP)) / ff(FF_SPREAD), 0, 1);
    if (running > 0 && running < 1) {
      const glow = 1 - running ** 2;
      kit.front('p16BloomFront', STAFF_X + spread - bodyX, GROUND - 1 - bodyY, 0, 1.5, glow);
      kit.front('p16BloomFront', STAFF_X - spread - bodyX, GROUND - 1 - bodyY, 0, 1.5, glow, -1);
    }

    // The meadow: each clump pops up as the light reaches it, sways in the breeze, and sinks away at the end.
    if (spread > 0) {
      for (let i = 0; i < FIELD_COUNT; i++) {
        const x = FIELD_X[i] ?? 0;
        const grow = pop((spread - Math.abs(x - STAFF_X)) / 22) * (1 - wilt);
        if (grow < 0.02) continue;
        const sway = 4 * Math.sin(e / 560 + x / 23) + 2 * Math.sin(e / 240 + i);
        const kind = FIELD_KIND[i] ?? 'p16ClumpA';
        const size = (FIELD_SIZE[i] ?? 1) * grow;
        const y = (FIELD_Y[i] ?? GROUND) - bodyY;
        if (FIELD_BEHIND[i]) kit.back(kind, x - bodyX, y, sway, size, 1);
        else kit.front(kind, x - bodyX, y, sway, size, 1);
      }
    }

    // Petals lifted off the field by the breeze, drifting up and away to the right.
    if (spread > 20 && q < ff(6_000) && kit.every(80)) {
      const x = STAFF_X + (kit.random() * 2 - 1) * Math.min(spread, 170);
      kit.spawn({
        kind: PETALS[Math.floor(kit.random() * 3)] ?? 'p16Petal',
        // None outlives the move: every petal is gone by the end.
        life: Math.min(2_600, FF_MS - 450 - e),
        x: x - bodyX,
        y: GROUND - 8 - bodyY,
        vx: 10 + 14 * kit.random(),
        vy: -18 - 18 * kit.random(),
        wobble: 5,
        wobbleRate: 3 + 2 * kit.random(),
        scale0: 1.7,
        scale1: 1.2,
        rot0: 360 * kit.random(),
        spin: 90 * kit.flip(),
      });
    }

    // One petal drifts down onto its face.
    const land = clamp((q - ff(5_200)) / ff(650), 0, 1);
    if (land > 0 && q < ff(FF_SNEEZE)) {
      const fall = 1 - (1 - land) * (1 - land);
      kit.front('p16Petal', lerp(-34, 0, fall) + 4 * Math.sin(land * 9) * (1 - land), lerp(-50, 4, fall), 40 * Math.sin(land * 7) * (1 - land) + 30 * land, 1.8, 1);
    }
    if (kit.once('tickle', ff(5_850))) kit.letter('ふぁ…', -30, -36, -6);
    // The sneeze blows the petal off and shakes the field: a flurry thrown up that hangs and drifts.
    if (kit.once('sneeze', ff(FF_SNEEZE))) {
      kit.jolt(2.5);
      kit.shout('くしゅんっ!', -30, -42, -8, 'fxPink', 1.4, 1_300);
      kit.spawn({ kind: 'p16Petal', life: 900, x: 0, y: 3, vx: 70, vy: -50, gravity: 40, scale0: 1.6, scale1: 1.2, spin: 400 });
      for (let n = 0; n < 16; n++) {
        const x = -60 + 120 * kit.random();
        kit.spawn({
          kind: PETALS[n % 3] ?? 'p16Petal',
          life: 1_050,
          x,
          y: GROUND - 6,
          vx: (x < 0 ? -1 : 1) * (40 + 60 * kit.random()),
          vy: -70 - 60 * kit.random(),
          drag: 2.6,
          gravity: 30,
          scale0: 1.6,
          scale1: 1,
          rot0: 360 * kit.random(),
          spin: 260 * kit.flip(),
        });
      }
    }

    const tickle = bell(q, ff(5_650), ff(5_850), ff(FF_SNEEZE - 20), ff(FF_SNEEZE));
    const sneeze = bell(q, ff(FF_SNEEZE), ff(FF_SNEEZE + 30), ff(FF_SNEEZE + 160), ff(FF_SNEEZE + 300));
    const admire = bell(q, ff(3_900), ff(4_300), ff(5_300), ff(5_600));
    return {
      mouth: sneeze > 0.05 ? [0.75 * sneeze, 0.1] : tickle > 0.05 ? [0.3 * tickle, 0] : admire > 0.1 ? [0.04, 0.35 * admire] : null,
      head: null,
    };
  },
};

// ── turned to stone, and freed ──────────────────────────────────────────────

const SB_MS = 8_000;
const sb = (ms: number): number => ms / SB_MS;
/** The wall of green light: when it sets off far to the left, and how long it takes to cross. */
const SB_SWEEP = 350;
const SB_SWEEP_MS = 800;
const SB_SWEEP_FROM = -300;
const SB_SWEEP_TO = 300;
/** When it reaches the body and turns it to stone. */
const SB_STONE = SB_SWEEP + (SB_SWEEP_MS * -SB_SWEEP_FROM) / (SB_SWEEP_TO - SB_SWEEP_FROM);
const SB_YEARS = 1_300;
const SB_YEARS_MS = 3_000;
const SB_DROP = 4_350;
const SB_LAND = 4_750;
const SB_CRACK_1 = 4_950;
const SB_CRACK_2 = 5_200;
const SB_CRACK_3 = 5_450;
const SB_BURST = 5_750;
const SB_CAP_FALL = 6_850;
/** How far above the body's centre the cap of shell sits on its crown. */
const CAP_Y = 24;
/** The cap is tossed up and off; it turns exactly once on the way, so it lands flat and breaks on the ground line. */
const CAP_VY = -90;
const CAP_G = 600;
const CAP_FLOOR = GROUND - 4;
const CAP_SPIN = 360 / ((-CAP_VY + Math.sqrt(CAP_VY * CAP_VY + 2 * CAP_G * (CAP_FLOOR + CAP_Y))) / CAP_G);
/** Where the sun and moon wheel round: a centre below the ledge, and the radius. */
const SKY_C = 30;
const SKY_R = 150;
/** How many days and nights go by. */
const SB_DAYS = 3;
const SB_COUNTS = ['1年…', '100年…', '3700年…'];
const SB_COUNT_AT = [1_800, 2_800, 3_800];
const SB_COUNT_NAMES = ['count0', 'count1', 'count2'];

/** How turned to stone it is. It creeps over in a third of a second and comes off in one frame. */
const sbStone = (q: number): number => smoothstep(sb(SB_STONE), sb(SB_STONE + 340), q) * (1 - smoothstep(sb(SB_BURST), sb(SB_BURST + 20), q));
const sbBurst = (q: number): number => bell(q, sb(SB_BURST), sb(SB_BURST + 60), sb(SB_BURST + 450), sb(SB_BURST + 800));

/**
 * Turned to stone, and freed. It hears something and looks round: far off
 * to the left a towering wall of green light is racing across the world. It
 * washes over it; close on its face, grey stone creeps over it in mid-gasp,
 * crazed with fine cracks, the eyes gone blank. A long stillness: the sun and
 * the moon wheel over again and again, the years are counted off, leaves fall
 * and lie, snow falls, grass grows up round it, moss creeps up its sides and a
 * sprout grows on its head. A single drop falls on its crown. Cracks run down
 * from where it landed, further and further, and it bursts out of the shell
 * with a shout: slabs of stone fly off and lie where they land. Faint crack
 * scars stay on its brow; one last piece sits on its head like a cap until it
 * shakes it off.
 */
const petrifiedThenFreed: SuperpowerDef = {
  title: 'Petrified Then Freed',
  ms: SB_MS,
  pose(p, { q, e, k }) {
    const look = bell(q, sb(80), sb(260), sb(SB_STONE - 60), sb(SB_STONE));
    const stone = sbStone(q);
    const shock = Math.max(bell(q, sb(500), sb(SB_STONE - 60), sb(SB_STONE), sb(SB_STONE + 1)), stone);
    const quake = smoothstep(sb(SB_CRACK_1), sb(SB_BURST), q) * stone;
    const burst = sbBurst(q);
    const relief = bell(q, sb(SB_BURST + 600), sb(SB_BURST + 800), sb(SB_CAP_FALL - 300), sb(SB_CAP_FALL - 200));
    const notice = bell(q, sb(SB_CAP_FALL - 300), sb(SB_CAP_FALL - 200), sb(SB_CAP_FALL + 150), sb(SB_CAP_FALL + 350));
    const shake = bell(q, sb(SB_CAP_FALL - 160), sb(SB_CAP_FALL - 110), sb(SB_CAP_FALL), sb(SB_CAP_FALL + 80));
    // Something is coming from the left: a look.
    blend(p, wide, look * k);
    p.gazeX = lerp(p.gazeX, -0.9, look * k);
    p.gazeY = lerp(p.gazeY, -0.2, look * k);
    // Startled, and held exactly so as stone: round eyes, stretched up, leaning back from the light.
    blend(p, round, shock * k);
    p.gazeX = lerp(p.gazeX, -0.5, shock * k);
    p.gazeY = lerp(p.gazeY, -0.2, shock * k);
    p.stretch += 0.06 * shock * k;
    p.rot += 4 * shock * k;
    p.blush *= 1 - stone * k;
    // The shell trembles as it cracks.
    p.x += 0.8 * Math.sin(e / 17) * quake * k;
    // Bursting out: tall, eyes wide, arms flung out.
    blend(p, wide, burst * k);
    p.stretch += 0.14 * burst * k;
    p.y -= 4 * burst * k;
    p.gazeX = lerp(p.gazeX, 0, burst * k);
    p.gazeY = lerp(p.gazeY, -0.3, burst * k);
    // Free: a look down at itself, pleased.
    blend(p, happy, relief * k);
    // Something on its head.
    blend(p, round, notice * (1 - shake) * k);
    p.gazeY = lerp(p.gazeY, -0.9, notice * k);
    // A dog's shake.
    blend(p, squeeze, shake * k);
    p.x += 2.4 * Math.sin(e / 15) * shake * k;
    p.rot += 7 * Math.sin(e / 15) * shake * k;
  },
  stage(kit) {
    const { q } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const stone = sbStone(q);
    const burst = sbBurst(q);

    // The shots: medium-wide, gliding wider and left as the wall of light comes; a cut, hidden by the
    // white of the light washing over it, to one close-up as the stone takes it; a slow pull back for
    // the years with the sky above; a slow push in on its crown for the drop and the cracks; a cut on
    // the burst's white frame back to medium.
    if (q < sb(SB_STONE)) {
      const come = smoothstep(sb(SB_SWEEP - 150), sb(SB_SWEEP + 200), q);
      kit.camera(lerp(0.85, 0.56, come), lerp(-10, -60, come));
    } else if (q < sb(SB_YEARS + 1_200)) {
      const pull = smoothstep(sb(SB_YEARS - 100), sb(SB_YEARS + 1_000), q);
      kit.camera(zlerp(1.4, 0.62, pull), 0);
    } else if (q < sb(SB_BURST)) {
      const push = smoothstep(sb(SB_DROP - 500), sb(SB_LAND - 50), q);
      kit.camera(zlerp(0.64, 1.3, push) * lerp(1, 1.08, smoothstep(sb(SB_LAND), sb(SB_BURST), q)), 0);
      kit.shake(1.2 * smoothstep(sb(SB_CRACK_1), sb(SB_BURST), q));
    } else {
      const out = smoothstep(sb(6_400), sb(7_000), q);
      kit.camera(lerp(0.85, 1.05, out), 0);
    }
    // The light washes the screen white as it passes it: the cut to the close-up hides there.
    kit.flash(0.85 * bell(q, sb(SB_STONE - 30), sb(SB_STONE - 5), sb(SB_STONE + 30), sb(SB_STONE + 90)));
    if (kit.once('stoneCut', sb(SB_STONE))) kit.cut();
    if (kit.once('burstCut', sb(SB_BURST))) kit.cut();

    // The wall of green light, towering, racing across the world from far to the left.
    const sweep = clamp((q - sb(SB_SWEEP)) / sb(SB_SWEEP_MS), 0, 1);
    if (sweep > 0 && sweep < 1) {
      const wx = lerp(SB_SWEEP_FROM, SB_SWEEP_TO, sweep);
      // Once past it, the wall thins away quickly so it does not fill the close-up.
      kit.front('p16GreenWall', wx - bodyX, GROUND - 130 - bodyY, 90, 1, 0.9 * (1 - 0.85 * smoothstep(sb(SB_STONE), sb(SB_STONE + 220), q)));
      if (kit.every(40)) kit.spawn({ kind: 'spark', life: 300, x: wx - bodyX + 10 * kit.random(), y: GROUND - 120 * kit.random() - bodyY, vx: 300, scale0: 1, scale1: 0.3 });
    }
    if (kit.once('wall', sb(SB_SWEEP + 100))) kit.letter('ゴオオオ…', -150, -110, -6);
    // It washes green as the light passes, then the stone creeps over it, grey and dead still.
    const green = bell(q, sb(SB_STONE - 60), sb(SB_STONE - 10), sb(SB_STONE + 60), sb(SB_STONE + 260));
    kit.tint(green > stone ? 'fxGreen' : 'fxGrey', green > stone ? 0.6 * green : 0.92 * stone);
    if (stone > 0.5) kit.eyes('fxGrey');
    if (stone > 0.01) kit.front('p16StoneSkin', 0, 0, 0, 1, stone);
    if (kit.once('stone', sb(SB_STONE + 60))) {
      kit.jolt(2);
      kit.letter('ピキピキ…', 30, -40, 8);
    }

    // The years: the sun and moon wheel round, nights fall and lift, leaves and snow come down and lie.
    const years = clamp((q - sb(SB_YEARS)) / sb(SB_YEARS_MS), 0, 1);
    const sky = bell(q, sb(SB_YEARS - 50), sb(SB_YEARS + 200), sb(SB_YEARS + SB_YEARS_MS - 100), sb(SB_YEARS + SB_YEARS_MS + 100));
    const turn = SB_DAYS * Math.PI * 2 * years * years * (3 - 2 * years);
    if (sky > 0.01) {
      const a = Math.PI - turn;
      const height = Math.sin(a);
      kit.back('p16Night', -bodyX, -bodyY, 0, 1, sky * (1 - smoothstep(-0.3, 0.15, height)));
      // Each sets by fading out as it nears the ground, so neither glows below the ground line.
      const sunY = SKY_C - SKY_R * height;
      const sunUp = clamp((GROUND - 16 - sunY) / 30, 0, 1);
      if (sunUp > 0.01) kit.back('p16Sun', SKY_R * Math.cos(a) - bodyX, sunY - bodyY, 0, 1.2, sky * sunUp);
      const moonY = SKY_C + SKY_R * height;
      const moonUp = clamp((GROUND - 16 - moonY) / 30, 0, 1);
      if (moonUp > 0.01) kit.back('p16Moon', -SKY_R * Math.cos(a) - bodyX, moonY - bodyY, -20, 1.4, sky * moonUp);
      // Each day round, a season: the last part of the turn drops leaves, then snow.
      const season = (turn / (Math.PI * 2)) % 1;
      if (years > 0.05 && years < 0.95 && kit.every(110)) {
        const x = -110 + 220 * kit.random();
        if (season > 0.4 && season < 0.7) {
          kit.spawn({ kind: 'p16Leaf', life: 1_400, x: x - bodyX, y: -130 - bodyY, vx: 16, vy: 90, gravity: 60, floor: GROUND - bodyY, bounce: 0.1, wobble: 6, wobbleRate: 6, scale0: 1.5, scale1: 1.3, rot0: 360 * kit.random(), spin: 160 * kit.flip() });
        } else if (season >= 0.7) {
          kit.spawn({ kind: 'flake', life: 1_400, x: x - bodyX, y: -130 - bodyY, vx: 6, vy: 100, wobble: 4, wobbleRate: 4, scale0: 1.6, scale1: 1.4 });
        }
      }
    }
    for (let c = 0; c < SB_COUNTS.length; c++) {
      if (kit.once(SB_COUNT_NAMES[c] ?? 'count', sb(SB_COUNT_AT[c] ?? 0))) kit.shout(SB_COUNTS[c] ?? '', c === 1 ? 46 : -46, -78 + 6 * c, c === 1 ? 6 : -6, c === 2 ? 'fxGreen' : 'fxWhite', 1.1 + 0.25 * c, 1_100);
    }

    // Nature takes it back: grass grows up round it, moss creeps up its sides, a sprout on its crown.
    const nature = smoothstep(sb(1_500), sb(4_000), q) * (1 - smoothstep(sb(SB_BURST), sb(SB_BURST + 30), q));
    const grass = smoothstep(sb(1_600), sb(4_000), q) * (1 - smoothstep(sb(7_200), sb(7_700), q));
    if (grass > 0.01) kit.front('p16Grass', 0, GROUND - 2, 0, 0.35 + 0.45 * grass, Math.min(1, grass * 3), (0.7 + 0.6 * grass) / (0.35 + 0.45 * grass));
    if (nature > 0.01) {
      kit.front('p16MossL', -22, 21, 0, nature, 1);
      kit.front('p16MossR', 21, 22, 0, nature * 0.9, 1);
      kit.front('p16Sprout', 3, -25.4, 0, smoothstep(sb(2_200), sb(3_800), q) * nature, 1);
    }

    // The drop: it falls from out of sight straight onto its crown.
    const drop = clamp((q - sb(SB_DROP)) / sb(SB_LAND - SB_DROP), 0, 1);
    if (drop > 0 && drop < 1) kit.front('waterDrop', 1, lerp(-90, -28, drop * drop), 0, 1.5, 1);
    if (kit.once('land', sb(SB_LAND))) {
      kit.letter('ポタッ', 22, -46, 8);
      for (let n = 0; n < 3; n++) kit.spawn({ kind: 'waterDrop', life: 420, x: 1, y: -28, vx: (n - 1) * 30, vy: -34, gravity: 260, scale0: 0.6, scale1: 0.5 });
      kit.spawn({ kind: 'glint', life: 500, x: 1, y: -27, scale0: 1.5, scale1: 0.3, spin: 120 });
    }

    // The cracks, running further each time, until it bursts.
    if (stone > 0.5 && q >= sb(SB_CRACK_1)) {
      const kind = q >= sb(SB_CRACK_3) ? 'p16Crack3' : q >= sb(SB_CRACK_2) ? 'p16Crack2' : 'p16Crack1';
      kit.front(kind, 0, 0, 0, 1, 1);
    }
    if (kit.once('crack1', sb(SB_CRACK_1))) kit.letter('ピシッ', -26, -40, -6);
    if (kit.once('crack2', sb(SB_CRACK_2))) {
      kit.jolt(1);
      kit.spawn({ kind: 'p16Shard', life: 900, x: 6, y: -18, vx: 24, vy: -40, gravity: 400, floor: GROUND - 5, bounce: 0.3, scale0: 0.9, scale1: 0.8, spin: 300 });
    }
    if (kit.once('crack3', sb(SB_CRACK_3))) {
      kit.jolt(1.5);
      kit.letter('ピキピキッ', 26, -44, 8);
      kit.spawn({ kind: 'p16Shard', life: 900, x: -12, y: -14, vx: -24, vy: -40, gravity: 400, floor: GROUND - 5, bounce: 0.3, scale0: 0.9, scale1: 0.8, spin: -300 });
    }

    // The burst: a white frame, the shell flying off in slabs that fall and lie, a shout.
    kit.flash(bell(q, sb(SB_BURST - 10), sb(SB_BURST), sb(SB_BURST + 30), sb(SB_BURST + 70)));
    if (kit.once('burst', sb(SB_BURST))) {
      kit.jolt(7);
      kit.shout('うおおおっ!', -10, -56, -6, 'fxGreen', 1.6, 1_500);
      kit.spawn({ kind: 'shockRing', life: 480, y: -10, scale0: 0.9, scale1: 1.5 });
      for (let n = 0; n < 16; n++) {
        const a = (n / 16) * Math.PI * 2 + 0.3 * kit.random();
        const speed = 90 + 90 * kit.random();
        const big = n % 3 === 0;
        const size = big ? 1.1 : 1 + 0.3 * kit.random();
        // The slabs fly flat and land flat; the small shards tumble. Each comes to rest on the ground line, never below it.
        kit.spawn({
          kind: big ? 'p16Slab' : 'p16Shard',
          life: 1_400,
          x: 22 * Math.cos(a),
          y: 22 * Math.sin(a),
          vx: speed * Math.cos(a),
          vy: speed * Math.sin(a) - 120,
          gravity: 560,
          floor: GROUND - (big ? 4.5 : 5) * size,
          bounce: 0.32,
          scale0: size,
          scale1: size * 0.95,
          rot0: big ? 20 * (kit.random() - 0.5) : 360 * kit.random(),
          spin: big ? 0 : 500 * kit.flip(),
        });
      }
      kit.spawn({ kind: 'leafBit', life: 1_200, x: -20, y: 18, vx: -60, vy: -90, gravity: 300, floor: GROUND - 3, bounce: 0.2, scale0: 1.3, scale1: 1.2, spin: 200 });
      kit.spawn({ kind: 'leafBit', life: 1_200, x: 3, y: -30, vx: 40, vy: -120, gravity: 300, floor: GROUND - 3, bounce: 0.2, scale0: 1.3, scale1: 1.2, spin: -200 });
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'puff', life: 800, x: -30 + 20 * n, y: 22, vx: -24 + 16 * n, vy: -10, scale0: 0.7, scale1: 1.5 });
    }
    if (burst > 0.3) {
      kit.hand(-33, -16);
      kit.hand(33, -16);
    }

    // The scars the cracks leave on its brow, fading slowly.
    const scars = smoothstep(sb(SB_BURST), sb(SB_BURST + 40), q) * (1 - smoothstep(sb(7_100), sb(7_700), q));
    if (scars > 0.01) kit.front('p16Scars', 0, -4 * burst, 0, 1, 0.9 * scars);

    // One piece of shell left on its head like a cap, until it shakes it off and it tumbles to the ground.
    // It breaks in two where it hits the ground, and the bits are gone by the end.
    if (q > sb(SB_BURST)) {
      const t = ((q - sb(SB_CAP_FALL)) * SB_MS) / 1_000;
      if (t <= 0) kit.front('p16ShellCap', 0, -CAP_Y - 4 * burst, 0, 1, 1);
      else {
        const f = tossAt(t, { x: 0, y: -CAP_Y, vx: 70, vy: CAP_VY, gravity: CAP_G, floor: CAP_FLOOR, spin: CAP_SPIN }, FLIGHT);
        if (f.bounces === 0) kit.front('p16ShellCap', f.x - bodyX, f.y - bodyY, f.rot, 1, 1);
        else if (kit.once('capBreak', q)) {
          for (let n = 0; n < 3; n++) {
            kit.spawn({ kind: 'p16Shard', life: 320, x: f.x - bodyX + 4 * (n - 1), y: GROUND - 6 - bodyY, vx: (n - 1) * 50, vy: -70 - 20 * n, gravity: 500, floor: GROUND - 5 - bodyY, bounce: 0.3, scale0: 0.8, scale1: 0.7, spin: 300 * (n - 1) });
          }
        }
      }
    }
    if (kit.once('capFall', sb(SB_CAP_FALL))) kit.letter('ポロッ', 34, -30, 8);

    const shock = bell(q, sb(500), sb(SB_STONE - 60), sb(SB_STONE), sb(SB_STONE + 1));
    return {
      mouth: burst > 0.05 ? [0.95 * burst, 0.2] : stone > 0.05 || shock > 0.05 ? [0.32, 0] : null,
      head: null,
    };
  },
};

// ── the world of swords ─────────────────────────────────────────────────────

const SR_MS = 8_000;
const sr = (ms: number): number => ms / SR_MS;
const SR_FIRE = 1_600;
const SR_FIRE_MS = 700;
const SR_RAIN = 2_700;
const SR_RAIN_MS = 2_300;
const SR_SNAP = 5_800;
const SR_PICK = 6_500;
const SR_TUCK = 6_900;
/** How long a sword takes to fall out of the sky. */
const SR_FALL_MS = 160;
/** The swords, in the order they land: where (world units, from where it stands), their lean, and their size. */
const SWORD_X = [-52, 64, -90, 104, -74, 84, -114, 50, -62, 120, -104, 56, -44, 94, -122, 44];
const SWORD_LEAN = [-8, 6, -12, 10, 4, -5, 9, -4, 11, -9, -6, 7, 3, 8, -10, 5];
const SWORD_SIZE = [1.1, 1.2, 1, 1.05, 1.25, 1, 0.95, 1.2, 1.1, 0.95, 1, 1.15, 1.2, 1.05, 0.9, 1.15];
const SWORD_COUNT = SWORD_X.length;
/** The one left standing afterwards. */
const KEEPER = SWORD_COUNT - 1;
/** When each lands: slow at first, faster and faster. */
const SWORD_AT = SWORD_X.map((_, i) => SR_RAIN + SR_RAIN_MS * (i / (SWORD_COUNT - 1)) ** 0.7);
const SWORD_NAMES = SWORD_X.map((_, i) => `sword${i}`);
/** How far a planted sword's grip stands above the ground at scale 1: its point just touches the ground line. */
const SWORD_STAND = 41;
const KEEPER_SCALE = 0.85;

const srWorld = (q: number): number => smoothstep(sr(1_850), sr(2_400), q) * (1 - smoothstep(sr(SR_SNAP), sr(SR_SNAP + 30), q));
const srCoat = (q: number): number => smoothstep(0, sr(400), q) * (1 - smoothstep(sr(7_400), sr(7_800), q));

/**
 * The world of swords. In a long red coat, eyes shut, one hand held out and
 * the other gripping its wrist, it murmurs a long chant; embers rise round its
 * feet. Its eyes open and fire races out along the ground both ways as the
 * camera pulls far back; behind the fire the world changes: a dusk sky,
 * amber and burnt red, endless hills bristling with planted swords, great
 * bronze gears turning slowly overhead. It raises a hand and swords rain down
 * out of the sky, faster and faster, standing point-first in the ground all
 * round it, its coat tails streaming in the hot wind. Then the world snaps
 * back. One sword is left. It pulls it out, tucks it behind its back, and
 * whistles.
 */
const endlessSwordField: SuperpowerDef = {
  title: 'Endless Sword Field',
  ms: SR_MS,
  pose(p, { q, e, k }) {
    const chant = bell(q, sr(100), sr(400), sr(SR_FIRE - 60), sr(SR_FIRE));
    const command = bell(q, sr(SR_FIRE), sr(SR_FIRE + 80), sr(SR_SNAP - 40), sr(SR_SNAP));
    const blink = bell(q, sr(SR_SNAP), sr(SR_SNAP + 60), sr(6_300), sr(6_500));
    const reach = bell(q, sr(6_300), sr(SR_PICK), sr(SR_TUCK), sr(SR_TUCK + 200));
    const innocent = bell(q, sr(SR_TUCK + 150), sr(SR_TUCK + 350), sr(7_500), sr(7_700));
    // The chant: eyes shut, murmuring, very still.
    blend(p, asleep, chant * k);
    p.y += 0.6 * chant * k;
    // Eyes open on the fire; fierce, looking up at the sky as it fills with swords.
    blend(p, fierce, command * k);
    p.gazeX = lerp(p.gazeX, 0.1, command * k);
    p.gazeY = lerp(p.gazeY, -0.5, command * k);
    p.stretch += 0.04 * command * k;
    // Every landing shakes it a little.
    let jolt = 0;
    for (let i = 0; i < SWORD_COUNT; i++) {
      const since = e - (SWORD_AT[i] ?? 0) - SR_FALL_MS;
      if (since > 0 && since < 90) jolt = Math.max(jolt, 1 - since / 90);
    }
    p.y += 1.1 * jolt * command * k;
    // Back again: a blink at the one sword left.
    blend(p, round, blink * k);
    p.gazeX = lerp(p.gazeX, 0.8, (blink + reach) * k);
    p.gazeY = lerp(p.gazeY, 0.4, (blink + reach) * k);
    p.x += 3 * reach * k;
    // Hidden behind its back: looking away, whistling.
    blend(p, halfLid, innocent * k);
    blend(p, happy, innocent * 0.4 * k);
    p.gazeX = lerp(p.gazeX, -0.8, innocent * k);
    p.gazeY = lerp(p.gazeY, -0.2, innocent * k);
    p.rot -= 4 * innocent * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const world = srWorld(q);
    const chant = bell(q, sr(100), sr(400), sr(SR_FIRE - 60), sr(SR_FIRE));
    const command = bell(q, sr(SR_FIRE), sr(SR_FIRE + 80), sr(SR_SNAP - 40), sr(SR_SNAP));

    // The shots: close on the chant; a slow pull far back as the fire runs and the world opens round
    // it; edging in while the swords rain; a cut on the white frame back to medium when the world
    // snaps away.
    if (q < sr(SR_FIRE - 50)) kit.camera(lerp(1.22, 1.3, smoothstep(0, sr(SR_FIRE), q)), 8);
    else if (q < sr(SR_SNAP)) {
      const pull = smoothstep(sr(SR_FIRE - 50), sr(SR_FIRE + 1_050), q);
      const edge = smoothstep(sr(SR_RAIN), sr(SR_SNAP), q);
      kit.camera(zlerp(1.3, 0.5, pull) * lerp(1, 1.12, edge), lerp(8, 0, pull));
    } else kit.camera(lerp(1, 1.08, smoothstep(sr(6_400), sr(7_400), q)), lerp(16, 6, smoothstep(sr(6_600), sr(7_200), q)));
    if (kit.once('snapCut', sr(SR_SNAP))) kit.cut();

    // The new world behind it: the dusk sky and the hills of swords, and the gears turning in the sky.
    if (world > 0.01) {
      kit.back('p16DuskSky', -bodyX, -bodyY, 0, 1, world);
      // Hung high in the haze, half see-through, turning slowly.
      kit.back('p16Gear', -96 - bodyX, -150 - bodyY, e / 60, 2, world * 0.5);
      kit.back('p16Gear', 14 - bodyX, -186 - bodyY, -e / 45, 1.4, world * 0.4);
      kit.back('p16Gear', 104 - bodyX, -136 - bodyY, e / 80, 2.3, world * 0.5);
      kit.back('p16Gear', -30 - bodyX, -120 - bodyY, -e / 70, 0.9, world * 0.35);
    }
    // Its coat, the tails streaming harder once the hot wind of the world is blowing.
    const coat = srCoat(q);
    if (coat > 0.01) kit.back(flick(e, world > 0.5 ? 70 : 220) ? 'p16MantleA' : 'p16MantleB', 0, -9, 0, 1, coat);

    // The chant: murmurs, embers lifting from round its feet, a little fire kindling at them.
    if (kit.once('mutter1', sr(250))) kit.letter('ぶつぶつ…', -36, -38, -6);
    if (kit.once('mutter2', sr(800))) kit.letter('……', 34, -42, 6);
    if (kit.once('mutter3', sr(1_250))) kit.letter('ぶつぶつ', -32, -46, -4);
    const kindle = smoothstep(sr(900), sr(SR_FIRE), q) * (1 - smoothstep(sr(SR_FIRE), sr(SR_FIRE + 200), q));
    if (kindle > 0.01) kit.back('p16FireRun', 0, GROUND - 1, 0, 0.5 + 0.5 * kindle, kindle, 1.6);

    // Fire racing out along the ground both ways, then sinking as the new world settles.
    const run = cutEase((q - sr(SR_FIRE)) / sr(SR_FIRE_MS));
    const fire = smoothstep(sr(SR_FIRE), sr(SR_FIRE + 40), q) * (1 - smoothstep(sr(2_500), sr(3_200), q));
    if (fire > 0.01) {
      const reach = 10 + 140 * run;
      for (let x = 10; x <= reach; x += 24) {
        const size = 0.7 + 0.5 * clamp((reach - x) / 50, 0, 1);
        const lick = 1 + 0.12 * Math.sin(e / 40 + x);
        kit.front('p16FireRun', x - bodyX, GROUND - 1 - bodyY, 0, size * lick, fire);
        kit.front('p16FireRun', -x - bodyX, GROUND - 1 - bodyY, 0, size * lick, fire, -1);
      }
    }
    if (kit.once('fire', sr(SR_FIRE))) {
      kit.jolt(3);
      kit.shout('ゴウッ', 0, -70, -4, 'fxOrange', 1.9, 1_100);
    }
    // Ash and embers drifting across the dusk.
    if (world > 0.5 && kit.every(120)) {
      kit.spawn({ kind: 'cinder', life: 1_800, x: -130 + 260 * kit.random() - bodyX, y: GROUND - 60 * kit.random() - bodyY, vx: 30 + 20 * kit.random(), vy: -20 - 20 * kit.random(), wobble: 4, wobbleRate: 3, scale0: 1.4, scale1: 0.6, spin: 160 });
    }

    // The swords: each falls out of the sky in a blink, trailing light, and stands where it lands.
    const keep = q >= sr(SR_SNAP);
    for (let i = 0; i < SWORD_COUNT; i++) {
      if (keep && i !== KEEPER) continue;
      if (i === KEEPER && q >= sr(SR_PICK - 200)) continue;
      const at = SWORD_AT[i] ?? 0;
      if (e < at) continue;
      const fall = clamp((e - at) / SR_FALL_MS, 0, 1);
      const x = SWORD_X[i] ?? 0;
      const lean = SWORD_LEAN[i] ?? 0;
      const size = i === KEEPER ? KEEPER_SCALE : SWORD_SIZE[i] ?? 1;
      const stand = SWORD_STAND * size;
      const groundY = GROUND - stand * Math.cos(lean / DEG);
      const gx = x + stand * Math.sin(lean / DEG);
      const y = lerp(groundY - 230, groundY, fall * fall);
      kit.front('p16Sword', gx - bodyX, y - bodyY, 90 - lean, size, 1);
      if (fall < 1) kit.front('p16FallStreak', gx - bodyX + 40 * size * Math.sin(lean / DEG), y + 40 * size - bodyY, -90 - lean, 1.2, 0.9, 1.3);
      if (kit.once(SWORD_NAMES[i] ?? 'sword', sr(at + SR_FALL_MS))) {
        if (i % 3 === 0) kit.jolt(1.4);
        kit.spawn({ kind: 'dust', life: 600, x: x - 5 - bodyX, y: GROUND - bodyY, vx: -20, vy: -10, scale0: 1.5, scale1: 2.6 });
        kit.spawn({ kind: 'dust', life: 600, x: x + 5 - bodyX, y: GROUND - bodyY, vx: 20, vy: -10, scale0: 1.5, scale1: 2.6 });
        kit.spawn({ kind: 'pebble', life: 1_400, x: x - bodyX, y: GROUND - 2 - bodyY, vx: (kit.random() - 0.5) * 80, vy: -90 - 40 * kit.random(), gravity: 520, floor: GROUND - 3 - bodyY, bounce: 0.35, scale0: 1, scale1: 0.9, spin: 300 });
        if (i % 4 === 1) kit.letter('ザクッ', x - bodyX, -40 - bodyY, x < 0 ? -8 : 8);
      }
    }
    if (kit.once('rain', sr(SR_RAIN + 250))) kit.shout('ズドドドッ', -60, -110, -8, 'fxRed', 2, 1_800);

    // Its hands: one held out in front through the chant with the other gripping its wrist; then one raised to the sky.
    const raise = smoothstep(sr(SR_RAIN - 350), sr(SR_RAIN - 120), q) * command;
    if (chant > 0.05 || command > 0.05) {
      kit.hand(lerp(28, 22, raise), lerp(-2, -36, raise));
      kit.hand(lerp(18, -26, raise), lerp(1, 8, raise));
    }
    if (chant > 0.5 && kit.every(160)) {
      kit.spawn({ kind: 'cinder', life: 1_000, x: -26 + 52 * kit.random(), y: GROUND - 2, vx: -6 + 12 * kit.random(), vy: -26 - 16 * kit.random(), scale0: 1, scale1: 0.4, spin: 160 });
    }

    // The world snaps back: one white frame.
    kit.flash(0.8 * bell(q, sr(SR_SNAP - 10), sr(SR_SNAP), sr(SR_SNAP + 30), sr(SR_SNAP + 70)));
    if (kit.once('snap', sr(SR_SNAP))) kit.letter('シュンッ', -34, -40, -6);

    // The one sword left: pulled out of the ground, then tucked away behind it, its point peeking over its head.
    if (q >= sr(SR_PICK - 200)) {
      const kx = (SWORD_X[KEEPER] ?? 0) - bodyX;
      const pull = smoothstep(sr(SR_PICK - 200), sr(SR_PICK), q);
      const tuck = smoothstep(sr(SR_TUCK), sr(SR_TUCK + 300), q);
      const gone = 1 - smoothstep(sr(7_450), sr(7_750), q);
      const lean = SWORD_LEAN[KEEPER] ?? 0;
      if (tuck < 0.5) {
        const gy = GROUND - SWORD_STAND * KEEPER_SCALE - bodyY;
        const hx = lerp(kx, 30, pull);
        const hy = lerp(gy, gy - 10, pull);
        kit.front('p16Sword', hx, hy, 90 - lean * (1 - pull) - 170 * tuck * 2, KEEPER_SCALE, 1);
        kit.hand(hx - 1, hy);
      } else {
        // Behind its back: grip low, point up.
        kit.back('p16Sword', lerp(14, 6, tuck), lerp(-4, 14, tuck), -92, KEEPER_SCALE * 1.1, gone);
      }
      if (kit.once('pull', sr(SR_PICK))) kit.letter('スポッ', 44, -22, 8);
    }
    if (kit.once('whistle', sr(SR_TUCK + 300))) kit.shout('ひゅ〜♪', -36, -38, -6, 'fxCyan', 1.1, 1_300);

    const innocent = bell(q, sr(SR_TUCK + 150), sr(SR_TUCK + 350), sr(7_500), sr(7_700));
    return {
      mouth: chant > 0.1 ? [0.12 + 0.1 * Math.abs(Math.sin(e / 90)), 0] : innocent > 0.1 ? [0.22 * innocent, 0] : command > 0.1 && q < sr(SR_FIRE + 400) ? [0.5, 0.1] : null,
      head: null,
    };
  },
};

// ── the sword of light ──────────────────────────────────────────────────────

const GS_MS = 8_600;
const gs = (ms: number): number => ms / GS_MS;
const GS_RAISE = 600;
const GS_RAISE_MS = 650;
const GS_GATHER = 1_350;
const GS_PILLAR = 2_500;
const GS_CLOSE = 3_800;
const GS_SWING = 4_400;
const GS_SWING_MS = 130;
/** How long the wave of light takes to reach the crag far off to the right. */
const GS_TRAVEL_MS = 380;
const GS_HIT = GS_SWING + GS_SWING_MS + GS_TRAVEL_MS;
const GS_FADE = 5_700;
const GS_HOME = 6_300;
const GS_GROWL = 7_300;
/** The grip when held low, overhead, and after the swing. */
const LOW_X = 20;
const LOW_Y = 8;
const LOW_ROT = 20;
const HIGH_X = 0;
const HIGH_Y = -34;
const DOWN_X = 26;
const DOWN_Y = 4;
const DOWN_ROT = 14;
/** Where the wave of light starts, and the crag it is sent at, far across the ground. */
const WAVE_X = 40;
const CRAG_X = 175;

/** The grip and the blade's angle this moment: a scratch object, rewritten every frame. */
const GRIP = { x: 0, y: 0, rot: 0 };
function gsGrip(q: number): typeof GRIP {
  const raise = smoothstep(gs(GS_RAISE), gs(GS_RAISE + GS_RAISE_MS), q);
  const wind = bell(q, gs(GS_SWING - 250), gs(GS_SWING - 40), gs(GS_SWING), gs(GS_SWING + 1));
  const swing = cutEase((q - gs(GS_SWING)) / gs(GS_SWING_MS));
  const rest = smoothstep(gs(6_400), gs(6_900), q);
  GRIP.x = lerp(lerp(LOW_X, HIGH_X, raise) - 3 * wind, DOWN_X, swing);
  GRIP.y = lerp(lerp(LOW_Y, HIGH_Y, raise) - 3 * wind, DOWN_Y, swing) + 6 * rest;
  // At rest its point just touches the ground line, never through it.
  GRIP.rot = lerp(lerp(LOW_ROT, -90, raise) - 10 * wind, DOWN_ROT, swing) + 5 * rest;
  return GRIP;
}
const gsLight = (q: number): number => smoothstep(gs(GS_GATHER + 200), gs(GS_PILLAR + 600), q) * (1 - smoothstep(gs(GS_SWING + 80), gs(GS_FADE), q));
const gsWave = (q: number): number => smoothstep(gs(GS_SWING + GS_SWING_MS - 20), gs(GS_SWING + GS_SWING_MS + 20), q) * (1 - smoothstep(gs(GS_FADE - 200), gs(GS_HOME), q));
/** How far the wave of light has got. */
const gsFront = (q: number): number => lerp(WAVE_X, CRAG_X, cutEase((q - gs(GS_SWING + GS_SWING_MS)) / gs(GS_TRAVEL_MS)));
/** Seconds since it hit, for the recoil. */
const gsSince = (q: number): number => ((q - gs(GS_SWING + GS_SWING_MS)) * GS_MS) / 1_000;

/**
 * The sword of light. It takes up a broad silver sword and raises it
 * two-handed straight overhead. The camera pulls far back: the sky darkens,
 * and motes of golden light drift up out of the ground all round and stream
 * into the blade, slowly at first, until the blade is pure light and a pillar
 * of gold rises off it into the sky. Close on its eyes, gold in the light. It
 * brings the blade straight down; the camera swings wide and a towering wave
 * of golden light ploughs away along the ground to a crag far off to the
 * right, which vanishes in a blaze; the wave roars on, then dies to sparks,
 * leaving a scorched hollow and rubble. Afterwards it is out of breath, the
 * sword's point on the ground; its stomach growls.
 */
const goldenLightSwordSlam: SuperpowerDef = {
  title: 'Golden Light Sword Slam',
  costume: { body: 'plateArmour' },
  ms: GS_MS,
  pose(p, { q, e, k }) {
    const raise = smoothstep(gs(GS_RAISE), gs(GS_RAISE + GS_RAISE_MS), q);
    const hold = bell(q, gs(GS_RAISE), gs(GS_RAISE + GS_RAISE_MS), gs(GS_SWING), gs(GS_SWING + 60));
    const strain = smoothstep(gs(GS_PILLAR), gs(GS_SWING - 100), q) * (1 - smoothstep(gs(GS_SWING - 100), gs(GS_SWING), q));
    const swing = bell(q, gs(GS_SWING), gs(GS_SWING + GS_SWING_MS), gs(5_800), gs(6_300));
    const since = gsSince(q);
    const recoil = since > 0 ? springAt(since, 1.4, 3.2) * (1 - smoothstep(gs(GS_FADE), gs(GS_HOME), q)) : 0;
    const tired = bell(q, gs(6_300), gs(6_600), gs(8_200), gs(8_500));
    const growl = bell(q, gs(GS_GROWL - 40), gs(GS_GROWL + 100), gs(8_200), gs(8_500));
    // Holding it high: stretched up, fierce, eyes on the blade.
    blend(p, fierce, Math.max(hold, swing) * k);
    p.stretch += 0.07 * raise * hold * k;
    p.y -= 1.6 * hold * k;
    p.gazeY = lerp(p.gazeY, -0.9, hold * (1 - smoothstep(gs(GS_CLOSE - 200), gs(GS_CLOSE), q)) * k);
    p.gazeX = lerp(p.gazeX, 0, hold * k);
    // The light gathering: a hum through it.
    p.x += 0.6 * Math.sin(e / 22) * strain * k;
    // The swing: leaning into it, then shoved back by what it let go, and settling.
    p.rot += 10 * swing * k;
    p.gazeX = lerp(p.gazeX, 0.9, swing * k);
    p.gazeY = lerp(p.gazeY, 0.1, swing * k);
    p.stretch -= 0.06 * swing * k;
    p.x -= 6 * (1 - Math.abs(recoil - 1)) * swing * k;
    p.x += 0.9 * Math.sin(e / 18) * bell(q, gs(GS_HIT), gs(GS_HIT + 50), gs(GS_FADE - 300), gs(GS_FADE)) * k;
    // Spent: sagging, panting.
    blend(p, halfLid, tired * k);
    blend(p, sad, tired * 0.4 * k);
    p.pear += 0.14 * tired * k;
    p.y += 1.6 * tired * k + 0.6 * Math.sin(e / 160) * tired * (1 - growl) * k;
    // Its stomach growls: a look down, embarrassed.
    blend(p, round, growl * k);
    p.gazeY = lerp(p.gazeY, 0.9, growl * k);
    p.gazeX = lerp(p.gazeX, 0, growl * k);
    p.blush = lerp(p.blush, 1, growl * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const sword = smoothstep(0, gs(400), q) * (1 - smoothstep(gs(8_100), gs(8_450), q));
    const g = gsGrip(q);
    const dirX = Math.cos(g.rot / DEG);
    const dirY = Math.sin(g.rot / DEG);
    const light = gsLight(q);
    const wave = gsWave(q);
    const front = gsFront(q);
    const hit = q >= gs(GS_HIT);

    // The shots: medium for the raise; far back and looking up as the light gathers and the pillar
    // climbs; close on its eyes for the held breath; wide to the right for the swing, the wave and the
    // blaze at the crag; then back to it, spent.
    // Each change of framing is a slow, steady move, except the one cut, hidden in the white frame of the blow.
    if (q < gs(GS_GATHER)) kit.camera(lerp(1.05, 1.15, smoothstep(gs(GS_RAISE), gs(GS_GATHER), q)), 4);
    else if (q < gs(GS_SWING + 70)) {
      // Pulling slowly back and back as the light gathers, to show the pillar's height; then slowly in to its eyes.
      const pull = smoothstep(gs(GS_GATHER), gs(GS_PILLAR + 500), q);
      const push = smoothstep(gs(GS_CLOSE - 350), gs(GS_SWING - 60), q);
      kit.camera(zlerp(zlerp(1.15, 0.45, pull), 1.1, push), lerp(lerp(4, 0, pull), 4, push));
    } else if (q < gs(GS_HOME)) kit.camera(lerp(0.5, 0.53, smoothstep(gs(GS_HIT), gs(GS_HOME), q)), 84);
    else {
      const home = smoothstep(gs(GS_HOME), gs(6_900), q);
      kit.camera(zlerp(0.53, 1.05, home), lerp(84, 6, home));
    }
    if (kit.once('blowCut', gs(GS_SWING + 70))) kit.cut();
    kit.shake(1.6 * smoothstep(gs(GS_PILLAR), gs(GS_CLOSE), q) * (q < gs(GS_SWING) ? 1 : 0) + 2 * bell(q, gs(GS_HIT), gs(GS_HIT + 40), gs(GS_FADE - 400), gs(GS_FADE)));

    // The sky darkens round the gathering light, and stays dark while the wave roars.
    const dark = bell(q, gs(GS_GATHER), gs(GS_PILLAR), gs(GS_FADE - 200), gs(GS_HOME));
    if (dark > 0.01) kit.back('veilDark', -bodyX, -100 - bodyY, 0, 1.7, 0.5 * dark);
    // Gold light on the ground round its feet while it gathers.
    if (light > 0.01) kit.back('p16GroundGold', -bodyX, GROUND - bodyY, 0, 1 + 0.5 * light, light);

    // The pillar of light rising off the raised blade into the sky, behind everything.
    // It climbs out of the blade, and just before the swing it draws back down into it.
    const pillar = smoothstep(gs(GS_PILLAR), gs(GS_PILLAR + 900), q) * (1 - smoothstep(gs(GS_SWING - 160), gs(GS_SWING - 10), q));
    if (pillar > 0.01) {
      const tipX = g.x + 48 * dirX;
      const tipY = g.y + 48 * dirY;
      kit.back('p16LightPillar', tipX, tipY, g.rot, (0.6 + 0.5 * pillar) * (1 + 0.05 * Math.sin(e / 25)), Math.min(1, pillar * 1.5), 0.05 + 0.55 * pillar);
    }

    // The sword, in both hands, and the light it fills with.
    if (sword > 0.01) {
      kit.front('p16HolySword', g.x, g.y, g.rot, 1, sword);
      if (light > 0.01) kit.front('p16BladeLight', g.x, g.y, g.rot, (0.8 + 0.3 * light) * (1 + 0.05 * Math.sin(e / 30)), light);
      kit.hand(g.x - 1.4 * dirX, g.y - 1.4 * dirY);
      kit.hand(g.x - 7.4 * dirX, g.y - 7.4 * dirY);
    }
    if (light > 0.01) kit.tint('fxGold', 0.16 * light);
    if (q > gs(GS_CLOSE) && q < gs(GS_SWING + 300)) kit.eyes('fxGold');

    // Motes of light drift up out of the ground all round and stream into the blade.
    if (q > gs(GS_GATHER) && q < gs(GS_SWING - 200) && kit.every(q > gs(GS_PILLAR) ? 35 : 70, 'motes')) {
      const x0 = (kit.random() * 2 - 1) * 140;
      const life = 900 + 700 * kit.random();
      const along = 20 + 28 * kit.random();
      const tx = g.x + along * dirX;
      const ty = g.y + along * dirY;
      kit.spawn({
        kind: 'p16Mote',
        life,
        x: x0,
        y: GROUND - 2,
        vx: ((tx - x0) * 1_000) / life,
        vy: ((ty - GROUND + 2) * 1_000) / life,
        wobble: 4,
        wobbleRate: 4,
        scale0: 1.6,
        scale1: 0.7,
      });
    }
    if (kit.once('ring', gs(1_600))) kit.shout('キィィン…', -70, -110, -8, 'fxGold', 1.6, 1_800);
    if (kit.once('rumble', gs(2_900))) kit.shout('ゴゴゴゴ', 64, -120, 8, 'fxGold', 1.8, 1_500);
    if (kit.once('glint', gs(GS_CLOSE + 100))) kit.spawn({ kind: 'glint', life: 420, x: 16, y: -14, scale0: 2.4, scale1: 0.4, spin: 180 });

    // The swing: one white frame, and the wave of light goes.
    kit.flash(bell(q, gs(GS_SWING + 60), gs(GS_SWING + 80), gs(GS_SWING + 110), gs(GS_SWING + 160)));
    if (kit.once('swing', gs(GS_SWING + GS_SWING_MS))) {
      kit.jolt(4);
      kit.shout('ハアアッ!', -20, -70, -8, 'fxGold', 1.9, 1_400);
    }
    if (wave > 0.01) {
      const roar = 1 + 0.06 * Math.sin(e / 27);
      const thin = 1 - 0.7 * smoothstep(gs(GS_FADE - 400), gs(GS_HOME), q);
      kit.front('p16GoldWave', WAVE_X - bodyX, GROUND - bodyY, 0, 1.3 * roar * thin, wave, (front - WAVE_X) / 100);
      kit.front('p16GoldHead', front - bodyX, GROUND - bodyY, 0, (hit ? 1.6 + 0.4 * smoothstep(gs(GS_HIT), gs(GS_HIT + 300), q) : 1) * roar * thin, wave);
      // The ground under the wave lights up.
      kit.back('p16GroundGold', (WAVE_X + front) / 2 - bodyX, GROUND - bodyY, 0, 1.2, wave, (front - WAVE_X) / 150);
      if (kit.every(40)) {
        kit.spawn({ kind: 'streak', life: 260, x: WAVE_X + (front - WAVE_X) * kit.random() - bodyX, y: GROUND - 6 - 60 * kit.random() - bodyY, vx: 420, scale0: 1.2, scale1: 0.4, rot0: 90 });
      }
    }

    // The crag far off: first seen when the camera swings round to it, there until the wave reaches it, then a crater with rubble round it.
    if (!hit) {
      if (q > gs(GS_SWING - 120)) kit.front('p16Crag', CRAG_X - bodyX, GROUND - bodyY, 0, 1.4, 1);
    } else kit.back('p16Crater', CRAG_X - bodyX, GROUND - bodyY, 0, 1.2, 1 - smoothstep(gs(7_600), gs(8_300), q));
    kit.flash(0.6 * bell(q, gs(GS_HIT - 10), gs(GS_HIT), gs(GS_HIT + 30), gs(GS_HIT + 80)));
    if (q > gs(GS_HIT - 10) && q < gs(GS_HIT + 60)) kit.front('veilWhite', CRAG_X - 60 - bodyX, -40 - bodyY, 0, 2.4, 1);
    if (kit.once('hit', gs(GS_HIT))) {
      kit.jolt(9);
      kit.shout('ドオオオンッ', CRAG_X - 50 - bodyX, -130 - bodyY, 8, 'fxGold', 2.4, 1_800);
      kit.spawn({ kind: 'shockRing', life: 600, x: CRAG_X - bodyX, y: GROUND - 62 - bodyY, scale0: 0.8, scale1: 2.2 });
      for (let n = 0; n < 14; n++) {
        const size = 1.4 + kit.random();
        kit.spawn({
          kind: 'pebble',
          life: 3_000,
          x: CRAG_X - 20 + 40 * kit.random() - bodyX,
          y: GROUND - 30 * kit.random() - bodyY,
          vx: (kit.random() - 0.3) * 260,
          vy: -180 - 220 * kit.random(),
          gravity: 520,
          floor: GROUND - 3.4 * size - bodyY,
          bounce: 0.38,
          scale0: size,
          scale1: size,
          spin: 400 * kit.flip(),
        });
      }
    }
    // As it dies away it leaves gold sparks drifting down over the scorched ground.
    if (kit.once('embers', gs(GS_FADE))) {
      for (let n = 0; n < 12; n++) {
        kit.spawn({ kind: 'p16Mote', life: 1_600, x: WAVE_X + 180 * kit.random() - bodyX, y: GROUND - 80 * kit.random() - bodyY, vy: 16, wobble: 3, wobbleRate: 4, scale0: 1.4, scale1: 0.5 });
      }
    }

    // Spent, and hungry.
    if (kit.once('pant', gs(6_550))) kit.letter('ぜぇ…ぜぇ…', -36, -38, -6);
    if (kit.once('growl', gs(GS_GROWL))) kit.shout('ぐぅ〜', -26, 18, -8, 'fxOrange', 1.2, 1_400);
    if (kit.once('sweat', gs(GS_GROWL + 200))) kit.sweat();

    const swing = bell(q, gs(GS_SWING), gs(GS_SWING + 60), gs(5_300), gs(5_800));
    const tired = bell(q, gs(6_300), gs(6_600), gs(GS_GROWL - 100), gs(GS_GROWL));
    return {
      mouth: swing > 0.05 ? [0.85 * swing, 0.15] : tired > 0.05 ? [(0.22 + 0.12 * Math.sin(e / 160)) * tired, 0] : null,
      head: null,
    };
  },
};

// ── the two-blade flurry ────────────────────────────────────────────────────

const SS_MS = 8_000;
const ss = (ms: number): number => ms / SS_MS;
/** The target: a training dummy standing far enough off to be worth the dash; the star hangs on its chest. */
const DUMMY_X = 108;
const DUMMY_SCALE = 1.6;
const DUMMY_Y = GROUND - 26.6 * DUMMY_SCALE;
const STAR_X = DUMMY_X;
const STAR_Y = DUMMY_Y + 1 * DUMMY_SCALE;
const STAR_R = 40;
/** Where it dashes to for the flurry. */
const LUNGE = 44;
const SS_CROUCH = 900;
const SS_FLURRY = 1_750;
const SS_BURST = 4_450;
const SS_HOME = 5_000;
const SS_MENU = 5_900;
const SS_SWIPE = 6_600;
/** The sixteen hits: each stroke's ends (world units, from where it stands), when it starts and how long it takes, and which blade. */
const HITS = 16;
const HIT_X0 = new Float64Array(HITS);
const HIT_Y0 = new Float64Array(HITS);
const HIT_X1 = new Float64Array(HITS);
const HIT_Y1 = new Float64Array(HITS);
const HIT_AT = new Float64Array(HITS);
const HIT_MS = new Float64Array(HITS);
const HIT_NAMES: string[] = [];
{
  const px = (i: number): number => STAR_X + STAR_R * Math.cos(((-90 + 72 * i) * Math.PI) / 180);
  const py = (i: number): number => STAR_Y + STAR_R * Math.sin(((-90 + 72 * i) * Math.PI) / 180);
  // The five long strokes of the star: point to point, skipping one each time.
  const order = [0, 2, 4, 1, 3, 0];
  let t = SS_FLURRY;
  for (let h = 0; h < 5; h++) {
    HIT_X0[h] = px(order[h] ?? 0);
    HIT_Y0[h] = py(order[h] ?? 0);
    HIT_X1[h] = px(order[h + 1] ?? 0);
    HIT_Y1[h] = py(order[h + 1] ?? 0);
    HIT_AT[h] = t;
    HIT_MS[h] = 80;
    t += 170;
  }
  // Nine quick cuts criss-crossing inside it.
  for (let j = 0; j < 9; j++) {
    const h = 5 + j;
    const a = ((j * 47 + 20) * Math.PI) / 180;
    const off = 6 + 8 * hash(j, 4);
    const cx = STAR_X + off * Math.cos(a + 1.9);
    const cy = STAR_Y + off * Math.sin(a + 1.9);
    HIT_X0[h] = cx - 13 * Math.cos(a);
    HIT_Y0[h] = cy - 13 * Math.sin(a);
    HIT_X1[h] = cx + 13 * Math.cos(a);
    HIT_Y1[h] = cy + 13 * Math.sin(a);
    HIT_AT[h] = t;
    HIT_MS[h] = 50;
    t += 110;
  }
  // The finish: a great cross through the middle.
  const reach = STAR_R * 1.2;
  for (let c = 0; c < 2; c++) {
    const h = 14 + c;
    const a = ((c === 0 ? -45 : 45) * Math.PI) / 180;
    const s = c === 0 ? 1 : -1;
    HIT_X0[h] = STAR_X - reach * Math.cos(a) * s;
    HIT_Y0[h] = STAR_Y - reach * Math.sin(a) * s;
    HIT_X1[h] = STAR_X + reach * Math.cos(a) * s;
    HIT_Y1[h] = STAR_Y + reach * Math.sin(a) * s;
    HIT_AT[h] = t + 90;
    HIT_MS[h] = c === 0 ? 90 : 110;
    t += 250;
  }
  for (let h = 0; h < HITS; h++) HIT_NAMES.push(`hit${h}`);
}
const SS_LAST = (HIT_AT[HITS - 1] ?? 0) + (HIT_MS[HITS - 1] ?? 0);
/** The dark blade cuts the even hits, the pale one the odd. */
const HIT_STROKE: readonly SpriteKind[] = ['p16StrokeBlue', 'p16StrokeCyan'];
const BLADES: readonly SpriteKind[] = ['p16DarkBlade', 'p16PaleBlade'];
const HIT_SOUNDS = ['ズバッ', 'シュッ', 'ザシュッ', 'ズバァッ'];
const BLADE_SCALE = 0.8;

/** Where each blade's hand and point are this moment: scratch, rewritten every frame. */
const SS_HAND_X = new Float64Array(2);
const SS_HAND_Y = new Float64Array(2);
const SS_ROT = new Float64Array(2);
const ssFlurry = (q: number): number => bell(q, ss(SS_FLURRY - 120), ss(SS_FLURRY), ss(SS_BURST), ss(SS_HOME));
/** The latest hit landed so far, or -1. */
const ssLast = (e: number): number => {
  let last = -1;
  for (let h = 0; h < HITS; h++) if (e >= (HIT_AT[h] ?? 0)) last = h;
  return last;
};

/**
 * The two-blade flurry. It draws two swords from over its shoulders, a black
 * one and a pale blue one, and sinks into a crouch as both take on a blue
 * glow. Then it dashes at a training dummy across the ground: sixteen hits,
 * alternating blades, so fast it blurs. Five long strokes leave lines of light
 * hanging in the air as a five-pointed star, nine quick cuts land inside it,
 * and a great cross finishes it. A held beat; the dummy bursts into glassy
 * shards of light that drift away. It walks back and sheathes both blades
 * behind its back. A small menu panel pops up beside it; it swipes it away.
 */
const starShapedBladeFlurry: SuperpowerDef = {
  title: 'Star-Shaped Blade Flurry',
  costume: { body: 'trenchCoat' },
  ms: SS_MS,
  pose(p, { q, e, k }) {
    const draw = bell(q, ss(150), ss(500), ss(800), ss(1_000));
    const crouch = bell(q, ss(SS_CROUCH), ss(1_200), ss(SS_FLURRY), ss(SS_FLURRY + 100));
    const flurry = ssFlurry(q);
    const dash = smoothstep(ss(SS_FLURRY - 120), ss(SS_FLURRY), q) * (1 - smoothstep(ss(SS_BURST + 150), ss(SS_HOME), q));
    const done = bell(q, ss(SS_LAST), ss(SS_LAST + 80), ss(SS_BURST), ss(SS_BURST + 300));
    const menu = bell(q, ss(SS_MENU), ss(SS_MENU + 150), ss(SS_SWIPE), ss(SS_SWIPE + 100));
    const cool = bell(q, ss(SS_SWIPE), ss(SS_SWIPE + 100), ss(7_200), ss(7_500));
    const pleased = bell(q, ss(7_200), ss(7_500), ss(7_700), ss(7_950));
    // Drawing: a look up over its shoulders.
    p.gazeY = lerp(p.gazeY, -0.7, draw * k);
    p.stretch += 0.04 * draw * k;
    // The crouch: low, fierce, eyes on the dummy.
    blend(p, fierce, Math.max(crouch, flurry) * k);
    p.pear += 0.16 * crouch * k;
    p.y += 2.4 * crouch * k;
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(crouch, flurry) * k);
    p.gazeY = lerp(p.gazeY, -0.1, Math.max(crouch, flurry) * k);
    // The dash: across to the dummy, stretched along the way for the first frames.
    p.x += LUNGE * dash * k;
    p.stretch -= 0.12 * bell(q, ss(SS_FLURRY - 120), ss(SS_FLURRY - 60), ss(SS_FLURRY), ss(SS_FLURRY + 60)) * k;
    // The flurry: twisting with every hit.
    const last = ssLast(e);
    const kick = last >= 0 ? 1 - clamp((e - (HIT_AT[last] ?? 0)) / 160, 0, 1) : 0;
    const flurrying = q < ss(SS_LAST + 60) ? flurry : 0;
    p.x += 3 * kick * flurrying * k;
    p.rot += (last % 2 === 0 ? 9 : -9) * (0.5 + 0.5 * kick) * flurrying * k;
    p.stretch -= 0.04 * kick * flurrying * k;
    // Held in the finish, low and still.
    p.y += 2 * done * k;
    p.rot += 6 * done * k;
    // The menu: a blink at it, then a cool swipe.
    blend(p, round, menu * k);
    p.gazeX = lerp(p.gazeX, -0.8, (menu + cool * 0.5) * k);
    p.gazeY = lerp(p.gazeY, -0.3, menu * k);
    blend(p, halfLid, cool * k);
    blend(p, happy, pleased * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const blades = smoothstep(ss(150), ss(400), q) * (1 - smoothstep(ss(5_350), ss(5_500), q));
    const drawn = smoothstep(ss(500), ss(800), q);
    const sheathe = smoothstep(ss(SS_HOME), ss(5_350), q);
    const flurry = ssFlurry(q);
    const glow = smoothstep(ss(SS_CROUCH + 100), ss(SS_FLURRY - 200), q) * (1 - smoothstep(ss(SS_BURST), ss(SS_HOME), q));
    const burst = q >= ss(SS_BURST);

    // The shots: medium for the draw; a slow push on the crouch and the glowing blades; pulled back
    // and travelling with the dash, tilted a little, both it and the dummy in frame through the whole
    // flurry, edging in on the cross; then home with it as it walks back, for the menu.
    const out = smoothstep(ss(SS_FLURRY - 220), ss(SS_FLURRY + 200), q);
    // Home on the same curve as its walk back, so it never slides out of the frame.
    const back = smoothstep(ss(SS_BURST + 150), ss(SS_HOME), q);
    const cross = smoothstep(ss(HIT_AT[14] ?? 0) - 0.03, ss(SS_LAST), q);
    const push = smoothstep(ss(SS_CROUCH), ss(SS_FLURRY - 220), q);
    const zoom = zlerp(zlerp(1.05, 1.22, push), 0.7 * lerp(1, 1.08, cross), out);
    kit.camera(zlerp(zoom, lerp(0.95, 1.06, smoothstep(ss(SS_HOME), ss(SS_MENU), q)), back), lerp(lerp(lerp(0, 6, push), 76, out), lerp(6, -10, smoothstep(ss(SS_HOME), ss(SS_MENU), q)), back), 0, 3 * out * (1 - back));

    // The dummy, standing far across the ground until it bursts.
    if (!burst) kit.front('sackDummy', DUMMY_X - bodyX, DUMMY_Y - bodyY, 0, DUMMY_SCALE, 1);
    else if (q < ss(SS_BURST + 60)) kit.front('veilWhite', DUMMY_X - bodyX, STAR_Y - bodyY, 0, 0.5, 1);

    // Each blade's hand: at rest out at its sides, or chasing its latest stroke.
    for (let b = 0; b < 2; b++) {
      const side = b === 0 ? 1 : -1;
      // From over its shoulder, out to its side.
      let hx = lerp(8 * side, 26 * side, drawn);
      let hy = lerp(-22, 8, drawn);
      let rot = lerp(side < 0 ? -110 : -70, side < 0 ? 160 : 20, drawn);
      if (flurry > 0.01) {
        let last = -1;
        for (let h = b; h < HITS; h += 2) if (e >= (HIT_AT[h] ?? 0)) last = h;
        if (last >= 0) {
          const u = cutEase((e - (HIT_AT[last] ?? 0)) / (HIT_MS[last] ?? 1));
          const tx = lerp(HIT_X0[last] ?? 0, HIT_X1[last] ?? 0, u) - bodyX;
          const ty = lerp(HIT_Y0[last] ?? 0, HIT_Y1[last] ?? 0, u) - bodyY;
          const reach = 46 * BLADE_SCALE;
          const d = Math.hypot(tx, ty);
          // The hand stays near the body; the blade reaches out to the stroke.
          const f = clamp((d - reach) / Math.max(d, 1), 0.25, 1);
          const sx = tx * f;
          const sy = ty * f;
          const cap = Math.min(1, 30 / Math.max(1, Math.hypot(sx, sy)));
          hx = lerp(hx, sx * cap, flurry);
          hy = lerp(hy, sy * cap, flurry);
          rot = turn(rot, Math.atan2(ty - sy * cap, tx - sx * cap) * DEG, flurry);
        } else {
          // Leading the dash: both blades swept back.
          hx = lerp(hx, -16 * side + 6, flurry);
          hy = lerp(hy, 6, flurry);
          // Both sweep back over the top, never down through the ground.
          rot = lerp(rot, side > 0 ? -190 : 200, flurry);
        }
      }
      // Sheathing: up and over its shoulders again.
      hx = lerp(hx, 9 * side, sheathe);
      hy = lerp(hy, -20, sheathe);
      rot = turn(rot, side < 0 ? -112 : -68, sheathe);
      SS_HAND_X[b] = hx;
      SS_HAND_Y[b] = hy;
      SS_ROT[b] = rot;
    }
    const behind = drawn < 0.4 || sheathe > 0.6;
    if (blades > 0.01) {
      for (let b = 0; b < 2; b++) {
        const kind = BLADES[b] ?? 'p16DarkBlade';
        const x = SS_HAND_X[b] ?? 0;
        const y = SS_HAND_Y[b] ?? 0;
        const rot = SS_ROT[b] ?? 0;
        if (behind) kit.back(kind, x, y, rot, BLADE_SCALE, blades);
        else {
          kit.front(kind, x, y, rot, BLADE_SCALE, blades);
          if (glow > 0.01) kit.front('p16BladeGlow', x, y, rot, BLADE_SCALE * (1 + 0.06 * Math.sin(e / 50 + b)), glow * blades);
          kit.hand(x, y);
        }
      }
    }
    if (kit.once('sheathe', ss(5_350))) kit.letter('チャキッ', -34, -40, -6);

    // The crouch: a breath, and both blades take on their glow.
    if (kit.once('breath', ss(1_000))) kit.letter('スゥ…', -22, -44, -6);
    if (q > ss(1_000) && q < ss(SS_FLURRY) && kit.every(140)) {
      const b = kit.flip() > 0 ? 1 : 0;
      const a = (SS_ROT[b] ?? 0) / DEG;
      const along = 14 + 22 * kit.random();
      kit.spawn({ kind: 'glint', life: 380, x: (SS_HAND_X[b] ?? 0) + along * Math.cos(a), y: (SS_HAND_Y[b] ?? 0) + along * Math.sin(a), scale0: 1.1, scale1: 0.3, spin: 160 });
    }
    // The dash leaves speed lines behind it.
    if (kit.once('dash', ss(SS_FLURRY - 100))) {
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'dashLine', life: 280, x: -10 - 12 * n, y: -12 + 8 * n, vx: -90, scale0: 1.6, scale1: 0.8 });
      kit.spawn({ kind: 'dust', life: 500, x: -14, y: GROUND - 2, vx: -40, vy: -10, scale0: 1.4, scale1: 2.4 });
    }

    // The strokes: each drawn out fast and left hanging in the air until the dummy bursts.
    const hang = 1 - smoothstep(ss(SS_BURST), ss(SS_BURST + 160), q);
    const blaze = bell(q, ss(SS_BURST - 150), ss(SS_BURST - 40), ss(SS_BURST), ss(SS_BURST + 160));
    if (hang > 0.01) {
      for (let h = 0; h < HITS; h++) {
        const at = HIT_AT[h] ?? 0;
        if (e < at) continue;
        const u = cutEase((e - at) / (HIT_MS[h] ?? 1));
        const x0 = HIT_X0[h] ?? 0;
        const y0 = HIT_Y0[h] ?? 0;
        const x1 = lerp(x0, HIT_X1[h] ?? 0, u);
        const y1 = lerp(y0, HIT_Y1[h] ?? 0, u);
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 1) continue;
        const shimmer = 0.85 + 0.15 * Math.sin(e / 60 + h);
        // The final cross is drawn heavier; everything swells just before it bursts.
        const weight = (h >= 14 ? 1.6 : h >= 5 ? 0.8 : 1.15) * (1 + 0.5 * blaze);
        // Weight thickens the stroke; its length stays exactly the cut's.
        kit.front(HIT_STROKE[h % 2] ?? 'p16StrokeBlue', (x0 + x1) / 2 - bodyX, (y0 + y1) / 2 - bodyY, Math.atan2(y1 - y0, x1 - x0) * DEG, weight, hang * shimmer, len / 40 / weight);
        if (kit.once(HIT_NAMES[h] ?? 'hit', ss(at + (HIT_MS[h] ?? 0)))) {
          kit.spawn({ kind: 'spark', life: 300, x: (HIT_X1[h] ?? 0) - bodyX, y: (HIT_Y1[h] ?? 0) - bodyY, scale0: h >= 14 ? 2 : 1.2, scale1: 0.3, spin: 300 });
          if (h < 5 || h >= 14) kit.jolt(h >= 14 ? 3.5 : 1.2);
          if (h === 0 || h === 5 || h === 10 || h === 15) kit.letter(HIT_SOUNDS[(h / 5) | 0] ?? 'ズバッ', (HIT_X1[h] ?? 0) + 14 - bodyX, (HIT_Y1[h] ?? 0) - 22 - bodyY, 8);
        }
      }
    }
    if (kit.once('yell', ss(SS_FLURRY + 600))) kit.shout('うおおおおっ!', 30, -92, -8, 'fxCyan', 1.6, 1_700);

    // The dummy bursts into glassy shards of light that drift away.
    if (kit.once('burst', ss(SS_BURST))) {
      kit.jolt(6);
      kit.shout('パリィンッ', STAR_X - bodyX, -96 - bodyY, 8, 'fxCyan', 1.8, 1_300);
      kit.spawn({ kind: 'shockRing', life: 420, x: STAR_X - bodyX, y: STAR_Y - bodyY, scale0: 0.5, scale1: 1.4 });
      for (let n = 0; n < 34; n++) {
        // Thrown up and out away from it (never back at its face, never down through the ground), slowing to a hang.
        const a = -1.9 + 2.4 * kit.random();
        const speed = 40 + 100 * kit.random();
        kit.spawn({
          kind: n % 2 === 0 ? 'p16Poly' : 'p16PolyB',
          life: 1_200 + 500 * kit.random(),
          x: DUMMY_X + 18 * Math.cos(a) - bodyX,
          y: STAR_Y + 30 * Math.sin(a) - bodyY,
          vx: speed * Math.cos(a),
          vy: speed * Math.sin(a) - 30,
          drag: 2.2,
          gravity: -20,
          scale0: 0.8 + 1 * kit.random(),
          scale1: 0.3,
          rot0: 360 * kit.random(),
          spin: 300 * kit.flip(),
        });
      }
    }
    kit.flash(0.5 * bell(q, ss(SS_BURST - 10), ss(SS_BURST), ss(SS_BURST + 30), ss(SS_BURST + 70)));

    // The menu: it pops up beside it, uninvited; a swipe of the hand sends it away.
    const menu = pop((q - ss(SS_MENU)) / ss(260));
    const swipe = smoothstep(ss(SS_SWIPE), ss(SS_SWIPE + 260), q);
    if (q > ss(SS_MENU) && swipe < 1) {
      kit.front('p16Menu', -46 - 80 * swipe, -18, -6 * swipe, 0.95 * menu, 1 - swipe);
    }
    if (kit.once('menu', ss(SS_MENU))) kit.letter('ピコン', -46, -50, -6);
    const reach = bell(q, ss(SS_SWIPE - 200), ss(SS_SWIPE - 60), ss(SS_SWIPE + 300), ss(SS_SWIPE + 500));
    if (reach > 0.01 && blades < 0.01) {
      kit.hand(lerp(-24, lerp(-28, -60, swipe), reach), lerp(10, -14, reach));
    }
    if (kit.once('swipe', ss(SS_SWIPE + 60))) {
      kit.letter('シュッ', -64, -40, -8);
      kit.spawn({ kind: 'dashLine', life: 260, x: -50, y: -14, vx: -60, scale0: 1.2, scale1: 0.6 });
    }

    return {
      mouth: flurry > 0.3 && q < ss(SS_LAST) ? [0.55, 0.1] : null,
      head: null,
    };
  },
};

// ── the thread transformation ───────────────────────────────────────────────

const TB_MS = 7_600;
const tb = (ms: number): number => ms / TB_MS;
const TB_PULL = 750;
const TB_WHIRL = 900;
const TB_SNAP = 2_800;
const TB_FREEZE_END = 5_200;
const TB_TIGHT = 5_400;
const TB_UNRAVEL = 6_400;

const tbWhirl = (q: number): number => smoothstep(tb(TB_WHIRL), tb(TB_WHIRL + 200), q) * (1 - smoothstep(tb(TB_SNAP - 20), tb(TB_SNAP), q));
const tbFreeze = (q: number): number => smoothstep(tb(TB_SNAP), tb(TB_SNAP + 20), q) * (1 - smoothstep(tb(TB_FREEZE_END), tb(TB_FREEZE_END + 250), q));
const tbBand = (q: number): number => smoothstep(tb(TB_SNAP), tb(TB_SNAP + 20), q) * (1 - smoothstep(tb(TB_UNRAVEL), tb(TB_UNRAVEL + 120), q));

/**
 * The thread transformation. Close on its side: it tugs a little red tab
 * on its wrist, and red light gushes out. The camera jumps back: red threads
 * whip round and round it in a blur against a red field split by black, four-
 * pointed stars flaring, the picture turning, tighter and tighter, until they
 * snap into place: a black band round its middle with an eye-shaped mark, and
 * one long red blade of a giant pair of shears in its hand. The frame freezes
 * on the pose, tilted, black and red, with huge red lettering. Then it looks
 * down: the band is rather tight. It squeezes, puffs, and the band unravels
 * into threads that fly away.
 */
const redThreadTransformation: SuperpowerDef = {
  title: 'Red Thread Transformation',
  ms: TB_MS,
  pose(p, { q, e, k }) {
    const reach = bell(q, tb(100), tb(400), tb(TB_PULL), tb(TB_PULL + 150));
    const yank = bell(q, tb(TB_PULL), tb(TB_PULL + 40), tb(TB_PULL + 120), tb(TB_PULL + 300));
    const whirl = tbWhirl(q);
    const freeze = tbFreeze(q);
    const tight = bell(q, tb(TB_TIGHT), tb(TB_TIGHT + 250), tb(TB_UNRAVEL - 60), tb(TB_UNRAVEL));
    const free = bell(q, tb(TB_UNRAVEL), tb(TB_UNRAVEL + 120), tb(7_100), tb(7_400));
    // A look down at the tab at its wrist, steely.
    p.gazeX = lerp(p.gazeX, 0.7, reach * k);
    p.gazeY = lerp(p.gazeY, 0.6, reach * k);
    blend(p, fierce, reach * 0.6 * k);
    // The yank: a jolt.
    p.stretch -= 0.06 * yank * k;
    blend(p, wide, yank * k);
    // Inside the whirl: eyes screwed shut, buffeted, pulsing.
    blend(p, squeeze, whirl * k);
    p.stretch += 0.05 * Math.sin(e / 50) * whirl * k;
    p.x += 1.2 * Math.sin(e / 23) * whirl * k;
    p.rot += 5 * Math.sin(e / 41) * whirl * k;
    // The frozen pose: a cocky tilt, fierce, dead still.
    blend(p, fierce, freeze * k);
    p.rot -= 9 * freeze * k;
    p.stretch += 0.06 * freeze * k;
    p.y -= 2 * freeze * k;
    p.gazeX = lerp(p.gazeX, 0, freeze * k);
    p.gazeY = lerp(p.gazeY, 0, freeze * k);
    // Too tight: pinched in at the middle, eyes on the band, flustered.
    blend(p, round, tight * k);
    p.gazeY = lerp(p.gazeY, 0.9, tight * k);
    p.gazeX = lerp(p.gazeX, 0, tight * k);
    p.pear -= 0.22 * tight * k;
    p.stretch += 0.08 * tight * k;
    p.blush = lerp(p.blush, 1, tight * k);
    // Free again: a bounce, relieved.
    blend(p, happy, free * k);
    p.stretch -= 0.06 * bell(q, tb(TB_UNRAVEL), tb(TB_UNRAVEL + 60), tb(TB_UNRAVEL + 140), tb(TB_UNRAVEL + 320)) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const whirl = tbWhirl(q);
    const freeze = tbFreeze(q);
    const band = tbBand(q);

    // The shots: close on the tab at its wrist; a cut back, hidden in the white of the gush, for the
    // whirl, the picture turning and pushing in; a cut on the snap's white frame to the frozen frame
    // at a hard tilt; a glide to medium for the joke.
    if (q < tb(TB_PULL + 60)) kit.camera(lerp(1.35, 1.45, smoothstep(0, tb(TB_PULL), q)), 14);
    else if (q < tb(TB_SNAP)) {
      const push = smoothstep(tb(TB_PULL + 60), tb(TB_SNAP), q);
      kit.camera(lerp(0.76, 0.95, push), 0, 0, lerp(-10, 10, push));
      kit.shake(0.8 * whirl);
    } else if (q < tb(TB_FREEZE_END)) kit.camera(lerp(0.86, 0.9, smoothstep(tb(TB_SNAP), tb(TB_FREEZE_END), q)), 6, 0, -8);
    else kit.camera(lerp(1.05, 1.12, smoothstep(tb(TB_FREEZE_END), tb(TB_UNRAVEL), q)), 0);
    if (kit.once('gushCut', tb(TB_PULL + 60))) kit.cut();
    if (kit.once('snapCut', tb(TB_SNAP))) kit.cut();
    // The gush of red light whites it out for a moment: the cut back hides there.
    kit.flash(0.8 * bell(q, tb(TB_PULL + 20), tb(TB_PULL + 50), tb(TB_PULL + 80), tb(TB_PULL + 140)));

    // The tab at its wrist: reached for, then yanked out and flung away.
    const tab = smoothstep(tb(150), tb(400), q);
    if (q < tb(TB_PULL + 120)) {
      const pull = smoothstep(tb(TB_PULL), tb(TB_PULL + 100), q);
      const tx = lerp(23, 38, pull);
      const ty = lerp(12, 2, pull);
      kit.front('p16Tab', tx, ty, 20 * pull, 1.4, tab);
      kit.hand(lerp(28, tx + 2, tab), lerp(14, ty - 3, tab));
      kit.hand(25, 14);
    }
    if (kit.once('click', tb(TB_PULL))) {
      kit.jolt(3);
      kit.letter('カチッ', 40, -22, 8);
    }
    // Red light gushing from the wrist.
    const gush = bell(q, tb(TB_PULL), tb(TB_PULL + 60), tb(TB_PULL + 300), tb(TB_WHIRL + 300));
    if (gush > 0.01) kit.front('p16RedRays', 24, 4, e / 8, 0.6 + 0.9 * smoothstep(tb(TB_PULL), tb(TB_WHIRL + 300), q), gush);
    if (kit.once('fling', tb(TB_PULL + 120))) {
      kit.spawn({ kind: 'p16Tab', life: 1_400, x: 38, y: 2, vx: 70, vy: -120, gravity: 420, floor: GROUND - 8, bounce: 0.4, scale0: 1.4, scale1: 1.3, spin: 600 });
    }

    // The red field behind the whirl; the black frame of the freeze.
    if (whirl > 0.01) kit.back('p16RedField', -bodyX, -bodyY, 0, 1, whirl);
    if (freeze > 0.01) kit.back('p16FreezeField', -bodyX, -bodyY, 0, 1, freeze);

    // Red threads whipping round it, tightening as they go.
    if (whirl > 0.01) {
      const tighten = smoothstep(tb(TB_WHIRL), tb(TB_SNAP), q);
      const size = lerp(1.6, 0.82, tighten);
      const spin = e * 0.9;
      const fl = flick(e, 45) ? 1 : -1;
      // A pale light right behind it, so the body stands clear of the red; the threads in front are lighter than those behind.
      kit.back('veilWhite', 0, 0, 0, 0.42, 0.8 * whirl);
      kit.back(flick(e, 60) ? 'p16ThreadsB' : 'p16ThreadsA', 0, 0, -spin * 1.2, size * 1.1, whirl, fl);
      kit.front(flick(e, 60) ? 'p16ThreadsA' : 'p16ThreadsB', 0, 0, spin, size, 0.7 * whirl, -fl);
      kit.tint('fxRed', 0.1 * whirl * (0.7 + 0.3 * Math.sin(e / 40)));
      if (kit.every(70)) {
        const a = kit.random() * Math.PI * 2;
        const r = 30 + 40 * kit.random();
        kit.spawn({ kind: 'p16Flare', life: 300, x: r * Math.cos(a), y: -12 + r * Math.sin(a) * 0.5, scale0: 1.8, scale1: 0.2, spin: 120 });
      }
    }
    if (kit.once('whip', tb(TB_WHIRL + 150))) kit.letter('シュルルルッ', -44, -50, -8);

    // The snap: a white frame, stars flaring all round, the huge lettering.
    kit.flash(bell(q, tb(TB_SNAP - 10), tb(TB_SNAP), tb(TB_SNAP + 40), tb(TB_SNAP + 80)));
    if (kit.once('snap', tb(TB_SNAP))) {
      kit.jolt(6);
      kit.shout('ドドンッ', 8, -72, -7, 'fxRed', 2.4, 2_400);
      kit.spawn({ kind: 'shockRing', life: 420, y: -8, scale0: 0.8, scale1: 1.6 });
      for (let n = 0; n < 8; n++) {
        const a = (n / 8) * Math.PI * 2 + 0.5;
        kit.spawn({ kind: 'p16Flare', life: 520, x: 44 * Math.cos(a), y: -10 + 26 * Math.sin(a), vx: 40 * Math.cos(a), vy: 20 * Math.sin(a), drag: 3, scale0: 2.4, scale1: 0.3, spin: 90 });
      }
    }
    // A flare winks on the blade's edge while the frame is held.
    if (freeze > 0.5 && kit.every(600)) kit.spawn({ kind: 'p16Flare', life: 360, x: 46 + 14 * kit.random(), y: -40 - 18 * kit.random(), scale0: 1.6, scale1: 0.2, spin: 90 });

    // The band round its middle.
    if (band > 0.01) kit.front('p16Band', 0, 0, 0, 1, band);

    // The blade: raised over its shoulder in the frozen pose, then lowered; one hand on its hip.
    const blade = smoothstep(tb(TB_SNAP), tb(TB_SNAP + 20), q) * (1 - smoothstep(tb(6_600), tb(6_900), q));
    if (blade > 0.01) {
      const lower = smoothstep(tb(TB_FREEZE_END), tb(TB_FREEZE_END + 300), q);
      // Held out at its side by the loops, clear of its face.
      const hx = 37;
      const hy = lerp(-4, 8, lower);
      // Lowered, the shears point out level, so their points stay above the ground line.
      kit.front('p16Shear', hx, hy, lerp(-56, 2, lower), 1.1, blade);
      kit.hand(hx, hy);
      kit.hand(lerp(-25, -18, lower), lerp(10, 14, lower));
    }

    // Too tight.
    if (kit.once('squeeze', tb(TB_TIGHT + 150))) kit.letter('ぎゅうっ', -34, -38, -6);
    if (kit.once('sweat', tb(TB_TIGHT + 400))) kit.sweat();
    // It lets go: the band unravels into threads that fly off.
    const unravel = clamp((q - tb(TB_UNRAVEL)) / tb(450), 0, 1);
    if (unravel > 0 && unravel < 1) {
      kit.front('p16ThreadsA', 0, 0, e * 0.5, 0.9 + 1.2 * unravel, 1 - unravel);
      kit.front('p16ThreadsB', 0, 0, -e * 0.4, 1 + 1.4 * unravel, 1 - unravel);
    }
    if (kit.once('puff', tb(TB_UNRAVEL + 60))) kit.letter('ぷはっ', 32, -36, 8);

    const tight = bell(q, tb(TB_TIGHT), tb(TB_TIGHT + 250), tb(TB_UNRAVEL - 60), tb(TB_UNRAVEL));
    return {
      mouth: freeze > 0.3 ? [0.3, 0.7] : tight > 0.1 ? [0.12 + 0.05 * Math.sin(e / 60), 0] : whirl > 0.3 ? [0.45, 0] : null,
      head: null,
    };
  },
};

export const SUPERPOWERS_16: Record<string, SuperpowerDef> = { bloomingMeadowStaff, petrifiedThenFreed, endlessSwordField, goldenLightSwordSlam, starShapedBladeFlurry, redThreadTransformation };
