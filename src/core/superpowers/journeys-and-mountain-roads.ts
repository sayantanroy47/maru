/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Journeys and a mountain road: a silent shadow guest offering gold, a first
 * broom flight by moonlight, a ramshackle house that stands up on bird legs
 * and walks, a run along the backs of fish-shaped storm waves, a digital
 * giant that swallows other people's avatars, and a little hatchback that
 * drifts round a hairpin without spilling its cup of water.
 *
 * Beats are written in milliseconds of `e`, so the quick ones (an impact
 * frame, a bump, a launch) keep their real speed; `once` takes them as a
 * fraction of the move. The drawings are in ../sprites/superpowers/journeys-and-mountain-roads.ts.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';
import { HAIRPIN } from '../sprites/superpowers/journeys-and-mountain-roads';
import { arcAt, tossAt, type Flight, type Toss } from '../physics';
import type { SpriteKind } from '../shapes';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
const GROUND = 26;

/** 0..1 between two times in milliseconds, unshaped. */
const span = (e: number, from: number, to: number): number => clamp((e - from) / (to - from), 0, 1);
/** Eased with a little overshoot, for things that pop out and settle. */
const popOut = (t: number): number => {
  const u = clamp(t, 0, 1) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};
/** Where the grown body puts a point drawn at `y` on the body at its own size. */
const grownY = (y: number, g: number): number => GROUND + (y - GROUND) * g;

/** Scratch for a point turned about the body's centre. */
const PT = { x: 0, y: 0 };
function turn(x: number, y: number, deg: number): void {
  const a = deg / DEG;
  const c = Math.cos(a);
  const s = Math.sin(a);
  PT.x = x * c - y * s;
  PT.y = x * s + y * c;
}

// ── the silent guest's gold ──────────────────────────────────────────────────

const GOLD_MS = 7_000;
const gq = (ms: number): number => ms / GOLD_MS;
/** Where the shadow stands, in the world, how big it is drawn, and where its cupped hands come to. */
const GUEST_X = -86;
const GUEST_SIZE = 1.32;
const GUEST_STEP = 12;
const HANDS_OUT = { x: -37, y: 2 };
const HANDS_REST = { x: -64, y: -4 };
/** Scratch for where its hands are this frame. */
const HANDS = { x: 0, y: 0 };
/** When the gold is let fall, and when what lies on the floor turns out to be dirt. */
const DROP = 4_750;
const CRUMBLE = 5_850;

const guestOn = (e: number): number => smoothstep(150, 1_000, e) * (1 - smoothstep(5_300, 6_100, e));
const guestReach = (e: number): number => smoothstep(1_000, 1_800, e);
const guestDroop = (e: number): number => smoothstep(4_500, 5_300, e);
/** How far the shadow leans toward it, in degrees: in as it offers, back and down as it gives up. */
const guestLean = (e: number): number => 6 * guestReach(e) * (1 - guestDroop(e)) - 4 * guestDroop(e);

function handsAt(e: number): void {
  const out = guestReach(e);
  const sag = guestDroop(e);
  // The offer trembles a little, hopefully.
  const hope = 0.7 * Math.sin(e / 90) * bell(e, 2_000, 2_300, 3_600, 3_900);
  HANDS.x = lerp(lerp(HANDS_REST.x, HANDS_OUT.x, out), HANDS_OUT.x - 9, sag);
  HANDS.y = lerp(lerp(HANDS_REST.y, HANDS_OUT.y, out), HANDS_OUT.y + 12, sag) + hope;
}

/** The nuggets it lets fall, thrown from the hands as they open: each a toss in the world. */
const NUGGET_TOSSES: readonly Toss[] = (() => {
  handsAt(DROP);
  const hx = HANDS.x;
  const hy = HANDS.y - 3;
  const fling: readonly (readonly [number, number, number, number])[] = [
    [-8, 0, -46, -60],
    [-4, -3, -18, -90],
    [0, 0, 8, -50],
    [4, -4, 34, -80],
    [7, 0, 52, -40],
    [-2, -7, -30, -110],
    [3, -8, 20, -120],
  ];
  return fling.map(([dx, dy, vx, vy], i) => ({
    x: hx + dx,
    y: hy + dy,
    vx,
    vy,
    gravity: 560,
    floor: GROUND - 2.6,
    bounce: 0.42,
    grip: 0.55,
    spin: (i % 2 === 0 ? 1 : -1) * (260 + 60 * i),
  }));
})();
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** The camera through the offer: a two-shot, in close on the gold, a medium on the refusal, wide as it falls. */
function goldCamera(kit: SuperKit, e: number): void {
  // Every set-up keeps the whole shadow, its hands and the mascot in frame: the shadow steps in
  // as it offers, so the two-shot can tighten a little round the gold without losing either.
  const inClose = smoothstep(1_500, 2_500, e);
  const refuse = smoothstep(3_300, 3_800, e);
  const fall = smoothstep(4_500, 5_100, e);
  const zoom = lerp(lerp(lerp(0.72, 0.84, inClose), 0.8, refuse), 0.72, fall);
  const x = lerp(lerp(lerp(-40, -38, inClose), -34, refuse), -40, fall);
  kit.camera(zoom, x);
}

/**
 * The silent guest. The hall goes dim and lantern-lit, and a tall,
 * see-through shadow with a pale mask fades up across the floor from it,
 * twice its height. It leans in and holds out its cupped hands, and gold
 * wells up in them, nugget by nugget, glowing on its face, with a small
 * hopeful "ah… ah…". It stares, a held beat; then shakes its head, eyes shut,
 * one hand up: no, thank you. The shadow droops; its hands open and the gold
 * spills through, bouncing and rolling across the floor. It fades away, and
 * the gold lying there crumbles into dirt. A small bow to where it stood.
 */
const goldOfferingRefusal: SuperpowerDef = {
  title: 'Gold Offering Refusal',
  costume: { body: 'kimono' },
  ms: GOLD_MS,
  pose(p, { e, k }) {
    const notice = bell(e, 500, 900, 1_900, 2_100);
    const look = bell(e, 1_900, 2_200, 3_450, 3_560);
    const shake = bell(e, 3_560, 3_680, 4_450, 4_600);
    const sorry = bell(e, 4_550, 4_850, 6_150, 6_350);
    const bow = bell(e, 6_300, 6_450, 6_600, 6_900);
    // It turns to the shadow, eyes gone round.
    blend(p, round, 0.5 * notice * k);
    p.gazeX = lerp(p.gazeX, -0.9, Math.max(notice, look, sorry) * k);
    p.gazeY = lerp(p.gazeY, -0.35, notice * k);
    // The gold: eyes wide and on the hands, leaning toward it in spite of itself.
    blend(p, wide, 0.8 * look * k);
    p.gazeY = lerp(p.gazeY, 0.35, look * k);
    p.x -= 2.5 * look * k;
    p.rot -= 4 * look * k;
    // No, thank you: eyes shut kindly, head shaking.
    blend(p, happy, shake * k);
    const wag = Math.sin((e - 3_560) / 46);
    p.rot += 9 * wag * shake * k;
    p.x += 0.8 * wag * shake * k;
    // Sorry to see it go: watching the gold fall.
    blend(p, sad, 0.85 * sorry * k);
    p.gazeY = lerp(p.gazeY, 0.6, sorry * k);
    // A small bow to where it stood.
    blend(p, happy, bow * k);
    p.rot -= 14 * bow * k;
    p.y += 2.5 * bow * k;
    p.stretch -= 0.05 * bow * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const on = guestOn(e);
    const droop = guestDroop(e);
    const lean = guestLean(e);
    // It glides a step closer as it offers, and drifts back as it gives up.
    const fx = GUEST_X + GUEST_STEP * guestReach(e) * (1 - 0.6 * droop) - body.x;
    const fy = GROUND - body.y;
    handsAt(e);
    goldCamera(kit, e);

    // The hall: dim, warm, two paper lanterns glowing, a polished floor.
    const hall = smoothstep(0, 900, e) * (1 - smoothstep(6_300, 7_000, e));
    if (hall > 0.01) {
      kit.back('veilDark', -36 - body.x, -16 - body.y, 0, 1.15, 0.7 * hall);
      kit.back('p21HallFloor', -40 - body.x, fy, 0, 1, hall);
      kit.back('p21Lantern', -112 - body.x, -74 - body.y, 3 * Math.sin(e / 700), 1.1, hall);
      kit.back('p21Lantern', 22 - body.x, -82 - body.y, 3 * Math.sin(e / 650 + 1), 1, hall);
    }

    if (on > 0.01) {
      // The shadow itself, standing on the floor and leaning in, sinking a little as it gives up.
      kit.back('p21GuestBody', fx, fy + 3 * droop, lean, GUEST_SIZE, on);
      turn(0, -66 * GUEST_SIZE, lean);
      kit.back('p21GuestMask', fx + PT.x + 3 * droop, fy + PT.y + 8 * droop, lean + 10 * droop, GUEST_SIZE, on);
      // Its long thin arms, together, out to the cupped hands.
      const arms = on * smoothstep(0, 0.25, guestReach(e));
      if (arms > 0.01) {
        turn(8 * GUEST_SIZE, -45 * GUEST_SIZE, lean);
        const sx = fx + PT.x;
        const sy = fy + PT.y + 4 * droop;
        const dx = HANDS.x - body.x - 4 - sx;
        const dy = HANDS.y - body.y + 2 - sy;
        kit.back('p21ShadowArm', sx, sy, Math.atan2(dy, dx) * DEG, 1, arms, Math.hypot(dx, dy) / 50);
      }
    }

    // The gold wells up in its hands, a little at a time, and lights the face that looks at it.
    const hx = HANDS.x - body.x;
    const hy = HANDS.y - body.y - 2;
    let pile: SpriteKind | null = null;
    let swell = 1;
    if (e >= 2_000 && e < 2_500) {
      pile = 'p21GoldPileA';
      swell = popOut(span(e, 2_000, 2_250));
    } else if (e >= 2_500 && e < 3_000) {
      pile = 'p21GoldPileB';
      swell = popOut(span(e, 2_500, 2_750));
    } else if (e >= 3_000 && e < DROP) {
      pile = 'p21GoldPileC';
      swell = popOut(span(e, 3_000, 3_250));
    }
    const glow = smoothstep(1_950, 2_300, e) * (1 - smoothstep(DROP - 100, DROP + 250, e)) * on;
    if (glow > 0.01) {
      kit.front('p21GoldLight', hx, hy - 4, 0, 0.8 + 0.35 * smoothstep(2_000, 3_200, e) + 0.04 * Math.sin(e / 110), glow);
      kit.tint('fxGold', 0.1 * glow);
    }
    const arms = on * smoothstep(0, 0.25, guestReach(e));
    if (arms > 0.01) kit.front('p21CuppedHands', hx, hy + 2, 8 * droop, 1, arms);
    if (pile) kit.front(pile, hx, hy, 0, swell, 1);
    for (const [name, at] of GOLD_GLINTS) {
      if (kit.once(name, gq(at))) {
        kit.spawn({ kind: 'glint', life: 420, x: hx - 7 + 14 * kit.random(), y: hy - 6 - 7 * kit.random(), scale0: 0.6, scale1: 1.5, spin: 160 });
      }
    }
    if (kit.once('ah', gq(1_950))) kit.letter('あ…', -70 - body.x, -30, -6);
    if (kit.once('glitter', gq(2_080))) kit.letter('キラッ', hx + 6, hy - 22, 10);
    if (kit.once('ahah', gq(3_050))) kit.letter('あ…あ…', -72 - body.x, -34, -4);
    if (kit.once('shake', gq(3_640))) kit.letter('ふるふる', 24, -36, 8);

    // Its hand comes up, palm out: no, thank you.
    const no = bell(e, 3_500, 3_700, 4_450, 4_650);
    if (no > 0.01) kit.hand(-31 + 1.2 * Math.sin((e - 3_560) / 46), lerp(12, -21, no), 0.6, 0);

    // The shadow gives up: the gold spills through its fingers, bounces and rolls, and lies.
    if (e >= DROP) {
      const t = (e - DROP) / 1000;
      const dirt = smoothstep(CRUMBLE, CRUMBLE + 250, e);
      const gone = 1 - smoothstep(6_350, 6_800, e);
      for (let i = 0; i < NUGGET_TOSSES.length; i++) {
        const toss = NUGGET_TOSSES[i];
        if (!toss) continue;
        tossAt(t, toss, FLIGHT);
        const x = FLIGHT.x - body.x;
        const y = FLIGHT.y - body.y;
        if (dirt < 1) kit.front('p21Nugget', x, y, FLIGHT.rot, 1.1, gone * (1 - dirt));
        if (dirt > 0) kit.front('p21Dirt', x, y + 0.8, FLIGHT.rot * 0.2, 1.1, gone * dirt);
        if (i < 3 && kit.once(`crumble${i}`, gq(CRUMBLE + 60 * i))) {
          for (let j = 0; j < 3; j++) {
            kit.spawn({ kind: 'dust', life: 700, x: x - 3 + 6 * kit.random(), y: y - 1, vx: -12 + 24 * kit.random(), vy: -14 - 10 * kit.random(), scale0: 1, scale1: 1.8 });
          }
        }
      }
    }
    if (kit.once('spill', gq(DROP + 40))) kit.letter('ぱらぱら…', hx - 30, 2, -8);
    if (kit.once('clink', gq(DROP + 330))) kit.letter('チャリン', -70 - body.x, 6, 8);
    if (kit.once('gone', gq(5_350))) kit.letter('…', fx + 12, -84, 0);
    if (kit.once('crumbleWord', gq(CRUMBLE + 80))) kit.letter('さらさら…', -60 - body.x, 2, -6);
    if (kit.once('bow', gq(6_400))) kit.letter('ぺこ', 18, -34, 10);

    const shake = bell(e, 3_560, 3_680, 4_450, 4_600);
    return { mouth: shake > 0.2 ? [0.12, 0.45] : bell(e, 2_000, 2_200, 3_400, 3_550) > 0.3 ? [0.22, 0.9] : null, head: null };
  },
};
const GOLD_GLINTS: readonly (readonly [string, number])[] = [
  ['glintA', 2_040],
  ['glintB', 2_540],
  ['glintC', 3_040],
  ['glintD', 3_300],
];

// ── the first broom flight ───────────────────────────────────────────────────

const BROOM_MS = 8_000;
const bq = (ms: number): number => ms / BROOM_MS;
/** The two trees it knocks about in, the moon, and the town, in the world. */
const TREE_L = { x: -50, y: GROUND };
const TREE_R = { x: 50, y: GROUND };
const MOON = { x: 84, y: -96, r: 52 };
const LIFT_OFF = 1_400;
const BUMP_R = 2_000;
const BUMP_L = 2_600;
const CLIMBED = 3_200;
const ACROSS = 4_750;
const TURNED = 5_250;
const LAND = 6_250;

/** Scratch: where the body is in the world, which way it faces (1 right, -1 left), and its lean. */
const BROOM = { x: 0, y: 0, face: 1, rot: 0 };
const BODY_HOP: Toss = { x: 12, y: 0, vx: 64, vy: -150, gravity: 700, floor: 0, bounce: 0.35, grip: 0.4 };
const HOP: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
function broomAt(e: number): void {
  // The lurching climb: into the right-hand tree, then the left, then up.
  let x = 30 * bell(e, 1_500, BUMP_R - 40, BUMP_R + 80, 2_350) - 28 * bell(e, 2_250, BUMP_L - 40, BUMP_L + 80, 3_000);
  let y = -46 * smoothstep(LIFT_OFF, CLIMBED, e) + 5 * Math.sin(e / 90) * bell(e, LIFT_OFF, 1_600, 2_900, CLIMBED);
  // Up and away across the face of the moon.
  const across = smoothstep(CLIMBED, ACROSS, e);
  x += 140 * across;
  y += -62 * across - 16 * Math.sin(Math.PI * across);
  // A turn at the top of the sky.
  const turn = smoothstep(ACROSS - 50, TURNED, e);
  x += -18 * turn + 12 * Math.sin(Math.PI * turn);
  y += -16 * Math.sin(Math.PI * turn);
  // Down, too steep and getting faster.
  const down = span(e, TURNED, LAND);
  const steep = down * down;
  x += -110 * (down * 0.4 + steep * 0.6);
  y += 108 * steep;
  // The tumble: a bounce and a roll forward, along the ground.
  if (e > LAND) {
    tossAt((e - LAND) / 1000, BODY_HOP, HOP);
    x = lerp(12, HOP.x, 1) - 2 * (HOP.x - 12);
    y = HOP.y;
  }
  BROOM.x = x;
  BROOM.y = y;
  BROOM.face = Math.cos(Math.PI * smoothstep(ACROSS + 80, ACROSS + 330, e));
  BROOM.rot = 0;
}

/** The camera: medium on the ground, back for the lurching climb, wide for the moon, down with it for the landing. */
function broomCamera(kit: SuperKit, e: number): void {
  const climb = smoothstep(1_300, 1_900, e);
  const sky = smoothstep(3_000, 3_700, e);
  const follow = smoothstep(5_000, 5_700, e);
  const land = smoothstep(6_000, 6_300, e);
  const zoom = lerp(lerp(lerp(lerp(0.88, 0.72, climb), 0.5, sky), 0.6, follow), 0.86, land);
  const x = lerp(lerp(lerp(lerp(0, 0, climb), 60 + 20 * smoothstep(3_700, 4_900, e), sky), 34, follow), 0, land);
  const y = lerp(lerp(lerp(lerp(-14, -30, climb), -64, sky), -36, follow), -8, land);
  kit.camera(zoom, x, y, 3 * bell(e, LIFT_OFF, 1_600, 2_900, CLIMBED) * Math.sin(e / 300));
}

/**
 * The first flight. Night, a huge full moon, the lights of the town below.
 * A big red bow on its head, an old broom under it, a little radio hung from
 * the handle, a birdcage parcel swinging below and a black cat hopping on
 * behind. It grips the handle, determined, and kicks off: a wobbly, lurching
 * climb that crashes it into one tree and then the other in a shower of
 * leaves (the cat clinging on, fur on end). Then it is up and away, small
 * against the face of the moon; the cat flicks the radio on and music spills
 * out; it waves to the town. It turns at the top of the sky and comes down
 * too steep and too fast: a thump, a bounce, a roll; the broom skids off and
 * the cat lands on its head.
 */
const broomFlightRide: SuperpowerDef = {
  title: 'Broom Flight Ride',
  costume: { body: 'robe' },
  ms: BROOM_MS,
  pose(p, { e, k }) {
    broomAt(e);
    const ready = bell(e, 700, 1_000, 1_300, LIFT_OFF + 100);
    const wob = bell(e, LIFT_OFF, 1_600, 2_900, CLIMBED);
    const sail = bell(e, CLIMBED, CLIMBED + 300, TURNED, TURNED + 200);
    const bumpR = bell(e, BUMP_R, BUMP_R + 30, BUMP_R + 90, BUMP_R + 280);
    const bumpL = bell(e, BUMP_L, BUMP_L + 30, BUMP_L + 90, BUMP_L + 280);
    const descend = bell(e, TURNED, TURNED + 300, LAND - 30, LAND + 10);
    const thump = bell(e, LAND, LAND + 30, LAND + 90, LAND + 300);
    const dazed = bell(e, LAND + 400, LAND + 600, 7_500, 7_900);
    p.x += BROOM.x * k;
    p.y += BROOM.y * k;
    // Ready: a crouch over the handle, eyes set.
    p.y += 2.5 * ready * k;
    p.stretch -= 0.07 * ready * k;
    blend(p, fierce, 0.6 * ready * k);
    p.gazeX = lerp(p.gazeX, 0.7 * BROOM.face, Math.max(ready, sail, descend) * k);
    // Lurching up, knocked about by the trees.
    p.rot += (13 * Math.sin(e / 95) * wob - 16 * bumpR + 16 * bumpL) * k;
    blend(p, wide, wob * (1 - Math.max(bumpR, bumpL)) * k);
    blend(p, squeeze, Math.max(bumpR, bumpL) * k);
    // Sailing: bobbing gently, leaning into the wind, delighted.
    p.y += 2.4 * Math.sin(e / 260) * sail * k;
    p.rot += (5 + 2 * Math.sin(e / 410)) * BROOM.face * sail * k;
    blend(p, happy, sail * k);
    // Coming down: nose first, too steep, eyes wide.
    p.rot += 18 * BROOM.face * descend * k;
    blend(p, wide, descend * k);
    p.gazeY = lerp(p.gazeY, 0.6, descend * k);
    // The thump, then a roll forward along the ground.
    p.stretch -= 0.2 * thump * k;
    blend(p, squeeze, thump * k);
    p.rot -= 360 * smoothstep(LAND + 20, LAND + 520, e) * (1 - smoothstep(7_700, 7_701, e)) * k;
    blend(p, round, 0.6 * dazed * k);
    p.gazeY = lerp(p.gazeY, -0.6, dazed * k);
  },
  stage(kit) {
    const { e, body } = kit;
    broomAt(e);
    broomCamera(kit, e);
    const face = BROOM.face;
    const r = body.rot;
    const flying = e < LAND;
    const props = smoothstep(0, 400, e) * (1 - smoothstep(7_500, 7_950, e));
    const night = smoothstep(0, 900, e) * (1 - smoothstep(7_300, 7_950, e));
    const wob = bell(e, LIFT_OFF, 1_600, 2_900, CLIMBED);
    const sail = bell(e, CLIMBED, CLIMBED + 300, TURNED, TURNED + 200);

    // The night: deep blue sky and stars, the full moon, the town's lights, two trees by the house.
    if (night > 0.01) {
      kit.back('veilDark', 50 - body.x, -50 - body.y, 0, 1.5, 0.75 * night);
      kit.back('p21NightSky', 50 - body.x, -60 - body.y, 0, 1, night);
      kit.back('p21Moon', MOON.x - body.x, MOON.y - body.y, 0, MOON.r / 30, night);
      kit.back('p21Town', 90 - body.x, GROUND - body.y, 0, 1, night);
      const shakeR = 6 * Math.sin(e / 22) * bell(e, BUMP_R, BUMP_R + 30, BUMP_R + 120, BUMP_R + 500);
      const shakeL = 6 * Math.sin(e / 22) * bell(e, BUMP_L, BUMP_L + 30, BUMP_L + 120, BUMP_L + 500);
      kit.back('p21Tree', TREE_R.x - body.x, TREE_R.y - body.y, shakeR, 1, night);
      kit.back('p21Tree', TREE_L.x - body.x, TREE_L.y - body.y, shakeL, 1.08, night, -1);
    }
    // Small against the moon, it is a silhouette.
    const dist = Math.hypot(BROOM.x - MOON.x, BROOM.y - MOON.y);
    const backlit = (1 - smoothstep(MOON.r * 0.55, MOON.r + 6, dist)) * night;
    if (backlit > 0.01) kit.tint('fxBlack', 0.55 * backlit);

    // The broom under it, with all its cargo, turning with it; skidding off on its own after the landing.
    if (props > 0.01) {
      const swing = -0.6 * r + 9 * Math.sin(e / 170) * wob + 4 * Math.sin(e / 300) * sail;
      let bx: number;
      let by: number;
      let br: number;
      if (flying) {
        turn(2 * face, 21, r);
        bx = PT.x;
        by = PT.y;
        br = r;
      } else {
        // Let go at the landing: it skids on along the ground and lies there.
        const t = (e - LAND) / 1000;
        tossAt(t, BROOM_SKID, FLIGHT);
        bx = FLIGHT.x - body.x;
        by = FLIGHT.y - body.y;
        br = -18 * face * (1 - smoothstep(0, 0.5, t)) + 4;
      }
      kit.front('p21Broom', bx, by, br, 1, props, face);
      const ca = br / DEG;
      const along = (dx: number, dy: number): void => {
        PT.x = bx + dx * Math.cos(ca) - dy * Math.sin(ca);
        PT.y = by + dx * Math.sin(ca) + dy * Math.cos(ca);
      };
      // Once the broom is down, what hung from it sits on the ground.
      const floorY = GROUND - body.y;
      along(-24 * face, 1);
      kit.front('p21Cage', PT.x, Math.min(PT.y, floorY - 16), flying ? swing * 1.2 : 0, 1, props);
      along(28 * face, 0);
      const radioX = PT.x;
      const radioY = Math.min(PT.y, floorY - 14.6);
      kit.front('p21Radio', radioX, radioY, flying ? swing : 0, 1, props);
      // A red streamer flying back off the straw once it is properly up.
      const streaming = smoothstep(2_400, 3_000, e) * (1 - smoothstep(LAND - 100, LAND + 100, e)) * props;
      if (streaming > 0.01) {
        along(-56 * face, 0);
        kit.front(Math.floor(e / 110) % 2 === 0 ? 'p21StreamerA' : 'p21StreamerB', PT.x, PT.y, br + 6 * Math.sin(e / 200), 1, streaming, face);
      }
      // Its hands on the handle; one comes off to wave to the town.
      if (flying) {
        const wave = bell(e, 3_900, 4_050, 4_500, 4_650);
        turn(15 * face, 18, r);
        kit.hand(PT.x, PT.y);
        if (wave > 0.05) kit.hand((lerp(25, 20, wave) + 3 * Math.sin(e / 70) * wave) * face, lerp(19, -20, wave), 0, 0);
        else {
          turn(25 * face, 19, r);
          kit.hand(PT.x, PT.y);
        }
      }
      // Music once the cat has switched the radio on.
      if (e > 3_350 && e < LAND - 200 && kit.every(300)) {
        kit.spawn({ kind: 'note', life: 1_400, x: radioX + 4 * face, y: radioY + 4, vx: -40 * face - 10 * kit.random(), vy: -24, wobble: 3, wobbleRate: 6, scale0: 1.3, scale1: 1.7 });
      }
    }

    // The cat: hops on, clings through the take-off, sits; thrown up at the landing and onto its head.
    if (props > 0.01) {
      const clinging = (e > LIFT_OFF && e < CLIMBED + 50) || (e > TURNED + 300 && e < LAND + 700);
      const kind: SpriteKind = clinging ? 'p21CatCling' : 'p21Cat';
      if (e < 700) {
        const t = span(e, 250, 650);
        kit.front(kind, lerp(-70, -37, t), lerp(24, 18, t) - 18 * Math.sin(Math.PI * t), 0, 1, smoothstep(250, 350, e));
      } else if (flying) {
        turn(-37 * face, 19, r);
        kit.front(kind, PT.x, PT.y, r, 1, props, face);
      } else {
        // Up off the straw, a somersault, and down on top of its head.
        const t = span(e, LAND, LAND + 700);
        const seatX = BODY_HOP.x - 37 * face - body.x;
        const head = -30 + 2 * Math.sin(e / 120) * smoothstep(0.95, 1, t);
        const a = arcAt(t, seatX, 19 - body.y, 0, head, 46);
        kit.front(kind, a.x, a.y, 360 * smoothstep(0, 0.9, t), 1, props, face);
      }
    }

    // The two crashes through the trees: leaves fall and lie on the ground.
    if (kit.once('liftoff', bq(LIFT_OFF + 120))) kit.letter('ふわっ', -26, -30, -10);
    for (const [name, at, tree] of TREE_BUMPS) {
      if (!kit.once(name, bq(at))) continue;
      kit.jolt(2.5);
      kit.letter(tree > 0 ? 'ガサッ' : 'ガサガサッ', tree * 38 - body.x, -40 - body.y, tree * 10);
      for (let i = 0; i < 9; i++) {
        kit.spawn({ kind: 'leafBit', life: 3_400, x: tree * 46 - body.x - 16 + 32 * kit.random(), y: -30 - body.y + 16 * kit.random(), vx: -40 + 80 * kit.random(), vy: -50 - 40 * kit.random(), gravity: 240, floor: GROUND - body.y, bounce: 0.2, wobble: 5, wobbleRate: 5, spin: 220 * kit.flip() });
      }
    }
    if (kit.once('click', bq(3_330))) kit.letter('カチッ', 52, 10, 8);
    if (kit.once('whee', bq(3_700))) kit.shout('♪♪', -30, -30, -8, 'fxRed', 1.2, 1_200);
    // Wisps of cloud going by while it sails.
    if (sail > 0.5 && kit.every(380)) {
      kit.spawn({ kind: 'steamPuff', life: 1_600, x: 120 * face, y: -40 + 60 * kit.random(), vx: -150 * face, scale0: 0.7 + 0.5 * kit.random(), scale1: 0.9 });
    }
    if (kit.once('fast', bq(5_700))) kit.letter('わわわっ', 26, -36, 10);

    // The landing.
    if (kit.once('thump', bq(LAND))) {
      kit.jolt(5);
      kit.shout('どてっ', -40, -40, -10, 'fxRed', 1.4, 1_000);
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'puff', life: 700, x: -10 + 20 * kit.random(), y: GROUND - body.y - 3, vx: -80 + 160 * kit.random(), vy: -30 - 20 * kit.random(), drag: 3, scale0: 1, scale1: 2 });
      }
    }
    if (kit.once('clatter', bq(LAND + 300))) kit.letter('ガチャン', -60, 4, -10);
    if (kit.once('catLands', bq(LAND + 700))) kit.letter('ぽふっ', 18, -46, 10);
    if (kit.once('sweat', bq(LAND + 900))) kit.sweat();

    return {
      mouth: sail > 0.3 ? [0.45, 0.75] : e > TURNED && flying ? [0.5, 0.2] : wob > 0.3 ? [0.3, 0] : null,
      head: e < 7_850 ? 'p21Bow' : null,
    };
  },
};
/** The broom let go at the landing, in the world: it skids on, hops once and lies. */
const BROOM_SKID: Toss = { x: 10, y: 21, vx: -120, vy: -70, gravity: 600, floor: GROUND - 3, bounce: 0.3, grip: 0.45 };
const TREE_BUMPS: readonly (readonly [string, number, number])[] = [
  ['bumpR', BUMP_R, 1],
  ['bumpL', BUMP_L, -1],
];

// ── the walking house ────────────────────────────────────────────────────────

const WALK_MS = 8_000;
const wq = (ms: number): number => ms / WALK_MS;
/** How high the legs hold it, how far one stepping cycle carries it, and how much of it a foot is down. */
const LIFT = 64;
const CYCLE = 36;
const STANCE = 0.68;
const STEP_UP = 14;
const LEG_SIZE = 2.05;
const WALK_FROM = 2_700;
const WALK_TO = 6_200;
const WALK_LEN = 180;
/** The four legs: where each hip is on the body, its step phase, and whether it is a far one (drawn behind). */
const LEGS: readonly { x: number; y: number; phase: number; far: boolean }[] = [
  { x: -22, y: 22, phase: 0.75, far: true },
  { x: 14, y: 22, phase: 0.25, far: true },
  { x: -14, y: 27, phase: 0, far: false },
  { x: 22, y: 27, phase: 0.5, far: false },
];

const massUp = (e: number): number => smoothstep(100, 900, e) * (1 - smoothstep(7_000, 7_500, e));
const legsOut = (e: number): number => smoothstep(1_500, 2_450, e) * (1 - smoothstep(6_250, 6_950, e));
/** How far the land has slid past under it. */
const walked = (e: number): number => WALK_LEN * smoothstep(WALK_FROM, WALK_TO, e);

/** Each footfall as a moment of the move, worked out once: for a thump of dust and a huff of smoke. */
const FOOTFALLS: { q: number; leg: number; name: string }[] = [];
(function findFootfalls() {
  for (let i = 0; i < LEGS.length; i++) {
    const leg = LEGS[i];
    if (!leg) continue;
    for (let n = 1; n < 8; n++) {
      const d = (n - leg.phase) * CYCLE;
      if (d <= 0.5 || d > WALK_LEN - 0.5) continue;
      let lo = WALK_FROM;
      let hi = WALK_TO;
      for (let it = 0; it < 40; it++) {
        const mid = (lo + hi) / 2;
        if (walked(mid) < d) lo = mid;
        else hi = mid;
      }
      FOOTFALLS.push({ q: wq(lo), leg: i, name: `step${i}_${n}` });
    }
  }
  FOOTFALLS.sort((a, b) => a.q - b.q);
})();
const STOMPS = ['ズシン', 'ガシャン', 'ギシッ', 'ズン'] as const;

/** Scratch for the leg solver. */
const KNEE = { x: 0, y: 0 };
const FOOT = { x: 0, y: 0 };
/** Two-bone leg: the joint bends backward (to -x), like a bird's. */
function solveLeg(hx: number, hy: number, fx: number, fy: number, l1: number, l2: number): void {
  const dx = fx - hx;
  const dy = fy - hy;
  const reach = Math.hypot(dx, dy);
  const ux = reach > 1e-3 ? dx / reach : 0;
  const uy = reach > 1e-3 ? dy / reach : 1;
  const d = clamp(reach, Math.abs(l1 - l2) + 0.05, l1 + l2 - 0.05);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let nx = -uy;
  let ny = ux;
  if (nx > 0) {
    nx = -nx;
    ny = -ny;
  }
  KNEE.x = hx + a * ux + h * nx;
  KNEE.y = hy + a * uy + h * ny;
  FOOT.x = hx + d * ux;
  FOOT.y = hy + d * uy;
}

/** The camera: medium while the house grows on it, pulled well back for the walk across the hills, in again as it sits. */
function walkCamera(kit: SuperKit, e: number): void {
  // A slow, even pull-back over the whole of the stand-up (about 1.4 s), driven in log space so the
  // picture shrinks at a steady rate rather than lurching in the middle.
  const back = smoothstep(1_200, 2_600, e);
  const sit = smoothstep(6_200, 7_100, e);
  const zoom = Math.exp(lerp(lerp(Math.log(0.9), Math.log(0.52), back), Math.log(0.86), sit));
  const sway = 1.5 * Math.sin((2 * Math.PI * walked(e)) / CYCLE) * bell(e, WALK_FROM, WALK_FROM + 400, WALK_TO - 400, WALK_TO);
  kit.camera(zoom, 4 * back * (1 - sit), 0, sway);
}

/**
 * The walking house. With clanks and creaks a ramshackle heap of iron grows
 * up round it: patched plates and rust, a red dome, a turret with a flag, a
 * wooden room bolted on, then the stovepipes shoot up, a cannon barrel slides
 * out for a nose and a toothy iron jaw clamps on under its face. Four thin
 * iron bird legs unfold beneath and heave it high, wobbling. Then it stomps
 * across the rolling green hills, lurching and swaying, its chimneys huffing
 * smoke at every step, wheezing and coughing. At last it folds its legs and
 * sits down with a thump, the heap sinks away, and one last sooty cough puffs
 * out over its face.
 */
const walkingIronFortress: SuperpowerDef = {
  title: 'Walking Iron Fortress',
  ms: WALK_MS,
  pose(p, { e, k }) {
    const legs = legsOut(e);
    const d = walked(e);
    const walking = bell(e, WALK_FROM - 100, WALK_FROM + 300, WALK_TO - 300, WALK_TO);
    const standUp = bell(e, 1_500, 1_800, 2_300, 2_800);
    const sitDown = bell(e, 6_800, 6_950, 7_000, 7_250);
    const cough = bell(e, 7_250, 7_300, 7_450, 7_700);
    p.y -= LIFT * legs * k;
    // Heaved up unsteadily, then each footfall drops it a little and it sways side to side.
    p.rot += 6 * Math.sin(e / 140) * standUp * k;
    p.y += 3 * (1 - Math.abs(Math.sin((Math.PI * d) / (CYCLE / 2)))) * walking * k;
    p.rot += 4 * Math.sin((2 * Math.PI * d) / CYCLE) * walking * k;
    p.x += 3 * Math.sin((2 * Math.PI * d) / CYCLE) * walking * k;
    blend(p, wide, standUp * k);
    // Lumbering along, pleased with itself under heavy lids.
    blend(p, halfLid, walking * k);
    p.gazeX = lerp(p.gazeX, 0.6, walking * k);
    // Down with a thump.
    p.stretch -= 0.14 * sitDown * k;
    // A sooty cough.
    blend(p, squeeze, cough * k);
    p.stretch -= 0.06 * cough * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const up = massUp(e);
    const legs = legsOut(e);
    const d = walked(e);
    const walking = bell(e, WALK_FROM - 100, WALK_FROM + 300, WALK_TO - 300, WALK_TO);
    walkCamera(kit, e);

    // The hills: far ones drift slowly, the meadow under its feet slides past.
    const land = smoothstep(0, 900, e) * (1 - smoothstep(7_300, 7_950, e));
    if (land > 0.01) {
      kit.back('p21Hills', -0.2 * d - body.x, GROUND - body.y, 0, 1, land);
      for (let i = 0; i < 3; i++) {
        const x = ((((i * 160 - d) % 480) + 480) % 480) - 240;
        const edge = 1 - smoothstep(130, 220, Math.abs(x));
        if (edge > 0.01) kit.back('p21Meadow', x - body.x, GROUND - body.y, 0, 1, land * edge);
      }
    }

    // The house grows up out of it, piece by piece, and sinks away at the end.
    if (up > 0.01) {
      const sink = smoothstep(7_000, 7_500, e);
      kit.back('p21CastleBack', 0, 40 * (1 - popOut(span(e, 100, 900))) + 50 * sink, 0, 0.6 + 0.4 * up, up);
      const stacks = popOut(span(e, 600, 1_000));
      if (stacks > 0.01) kit.back('p21Chimneys', 0, 34 * (1 - stacks) + 60 * sink, 0, 1, up * smoothstep(0, 0.2, stacks));
    }
    if (kit.once('sprout', wq(300))) kit.letter('ニョキニョキッ', -50, -50, -10);
    if (kit.once('pop', wq(700))) kit.letter('ボコッ', 30, -70, 10);

    // The legs: hips on the body, feet planted on the ground sliding back under it, solved each frame.
    if (legs > 0.01) {
      const show = smoothstep(0, 0.3, legs);
      for (let i = 0; i < LEGS.length; i++) {
        const leg = LEGS[i];
        if (!leg) continue;
        const s = (0.4 + 0.6 * legs) * LEG_SIZE * (leg.far ? 0.92 : 1);
        const c = (((d / CYCLE + leg.phase) % 1) + 1) % 1;
        // Where the foot is, against the body: planted, it slides back; lifted, it swings forward.
        let fx = leg.x + 0.5 * STANCE * CYCLE - c * CYCLE;
        let lift = 0;
        if (c >= STANCE) {
          const u = (c - STANCE) / (1 - STANCE);
          const eased = u * u * (3 - 2 * u);
          fx = lerp(leg.x - 0.5 * STANCE * CYCLE, leg.x + 0.5 * STANCE * CYCLE, eased);
          lift = STEP_UP * Math.sin(Math.PI * u);
        }
        fx += 8;
        // Folded up under it before and after: the feet tuck in toward the hips.
        const footY = lerp(leg.y + 6, GROUND - body.y - 4.8 - lift, legs);
        const footX = lerp(leg.x + 4, fx, legs);
        solveLeg(leg.x, leg.y, footX, footY, 16 * s, 19 * s);
        const thighRot = Math.atan2(KNEE.y - leg.y, KNEE.x - leg.x) * DEG;
        const shinRot = Math.atan2(FOOT.y - KNEE.y, FOOT.x - KNEE.x) * DEG;
        const toes = lift > 0.5 ? -16 * Math.sin(Math.PI * clamp(lift / STEP_UP, 0, 1)) : 0;
        if (leg.far) {
          kit.back('p21Thigh', leg.x, leg.y, thighRot, s, show);
          kit.back('p21Shin', KNEE.x, KNEE.y, shinRot, s, show);
          kit.back('p21Talon', FOOT.x, FOOT.y, toes, s, show);
        } else {
          kit.front('p21Thigh', leg.x, leg.y, thighRot, s, show);
          kit.front('p21Shin', KNEE.x, KNEE.y, shinRot, s, show);
          kit.front('p21Talon', FOOT.x, FOOT.y, toes, s, show);
        }
      }
    }
    // The jaw clamps on, the cannon slides out.
    if (up > 0.01) {
      const jaw = popOut(span(e, 1_050, 1_300)) * (1 - smoothstep(6_950, 7_300, e));
      if (jaw > 0.01) kit.front('p21CastleJaw', 0, 2 + 10 * (1 - jaw), 0, 1, smoothstep(0, 0.3, jaw));
      const slide = popOut(span(e, 850, 1_150)) * (1 - smoothstep(6_900, 7_250, e));
      if (slide > 0.01) kit.front('p21Cannon', 22 + 6 * slide, 6, -10, 1.3 * slide, 1);
    }
    if (kit.once('clank', wq(1_150))) {
      kit.letter('ガチャン', 40, -8, 10);
      kit.jolt(2);
    }
    if (kit.once('creak', wq(1_700))) kit.letter('ギギギ…', -60, -20, -8);

    // Every footfall: a thump of dust, a huff of smoke, a jolt for the near feet, now and then a word for it.
    for (let i = 0; i < FOOTFALLS.length; i++) {
      const fall = FOOTFALLS[i];
      if (!fall || !kit.once(fall.name, fall.q)) continue;
      const leg = LEGS[fall.leg];
      const x = (leg ? leg.x : 0) + 6;
      for (let j = 0; j < 3; j++) {
        kit.spawn({ kind: 'dust', life: 700, x: x - 4 + 8 * kit.random(), y: GROUND - body.y - 2, vx: -50 + 60 * kit.random(), vy: -16 - 10 * kit.random(), drag: 3, scale0: 1.2, scale1: 2.4 });
      }
      kit.spawn({ kind: 'smokePuff', life: 1_500, x: i % 2 === 0 ? 15 : -36, y: i % 2 === 0 ? -88 : -70, vx: -40, vy: -30, scale0: 0.8, scale1: 1.8 });
      if (leg && !leg.far) kit.jolt(1.6);
      if (i % 3 === 0) kit.letter(STOMPS[(i / 3) % STOMPS.length] ?? 'ズン', x - 14, GROUND - body.y - 20, i % 2 === 0 ? -8 : 8);
    }
    // Smoke while it stands, and one wheezing cough of soot.
    if (up > 0.6 && legs > 0.5 && walking < 0.5 && kit.every(300)) {
      kit.spawn({ kind: 'smokePuff', life: 1_300, x: 15, y: -88, vx: -12, vy: -26, scale0: 0.6, scale1: 1.5 });
    }
    if (kit.once('wheeze', wq(2_350))) kit.letter('プシュー', 30, -96, 8);
    if (kit.once('cough', wq(4_350))) {
      kit.letter('ゴホッ', 32, -100, 10);
      for (let j = 0; j < 4; j++) kit.spawn({ kind: 'smokePuff', life: 1_400, x: 15, y: -88, vx: -20 - 20 * j, vy: -40, scale0: 0.9, scale1: 2 });
    }
    if (kit.once('fold', wq(6_300))) kit.letter('ガシャガシャ', -56, 6, -6);
    if (kit.once('sit', wq(6_950))) {
      kit.jolt(3);
      for (let j = 0; j < 6; j++) {
        kit.spawn({ kind: 'dust', life: 800, x: -30 + 60 * kit.random(), y: GROUND - body.y - 2, vx: -70 + 140 * kit.random(), vy: -12, drag: 3, scale0: 1.2, scale1: 2.4 });
      }
    }
    // The last puff of soot, right in its face.
    if (kit.once('soot', wq(7_270))) {
      kit.spawn({ kind: 'smokePuff', life: 560, x: 0, y: -6, vx: 0, vy: -10, scale0: 1.2, scale1: 2.2 });
      kit.shout('けほっ', 24, -30, 10, 'fxWhite', 1, 600);
    }
    if (kit.once('sootSweat', wq(7_450))) kit.sweat();

    return { mouth: walking > 0.3 ? [0.1, 0.5] : null, head: null };
  },
};

// ── running on the fish-shaped waves ─────────────────────────────────────────

const WAVE_MS = 8_000;
const vq = (ms: number): number => ms / WAVE_MS;
/** The sea's surface, in the world, and the far cliff road with the little car on it. */
const SEA = 14;
const CLIFF_AT = { x: 104, y: -76 };
const FISH_GAP = 250;
/** The stretch of each fish's back it runs along, in the fish's own x: from above the tail to behind the eye. */
const BACK_FROM = -62;
const BACK_TO = 60;
/** Speed along the fish, units a second: 4.4 s at full speed carries it 750, three fish exactly. */
const RUN_SPEED = 750 / 4.4;
const RUN_FROM = 1_300;
const RUN_TO = 6_250;
const DIVE = 6_650;
/** The fall into the sea when the fish dives from under it: how hard it falls. */
const FALL_G = 900;
/** How far the sea has carried it along the fish, worked out once in 10 ms steps. */
const RUN_STEP = 10;
const RUN_TABLE: number[] = [];
(function buildRun() {
  let d = 0;
  for (let t = 0; t <= WAVE_MS; t += RUN_STEP) {
    RUN_TABLE.push(d);
    const speed = RUN_SPEED * smoothstep(RUN_FROM - 100, RUN_FROM + 500, t) * (1 - smoothstep(RUN_TO - 700, RUN_TO, t));
    d += (speed * RUN_STEP) / 1000;
  }
})();
const ran = (e: number): number => {
  const i = clamp(e / RUN_STEP, 0, RUN_TABLE.length - 1);
  const lo = Math.floor(i);
  const a = RUN_TABLE[lo] ?? 0;
  const b = RUN_TABLE[Math.min(lo + 1, RUN_TABLE.length - 1)] ?? a;
  return lerp(a, b, i - lo);
};
/**
 * Where the first fish lies when it surfaces: right under it. The run is
 * timed to carry it exactly three fish on, so it ends on a back, not in a leap.
 */
const FISH_X0 = 0;
/** The height of a fish's back above the sea at its own x: high over the shoulders, low at the tail and the head. */
const backAt = (u: number): number => (u < 14 ? -61 + 51 * ((u - 14) / 106) ** 2 : -61 + 43 * ((u - 14) / 80) ** 2);
/** How far the fish have risen out of the sea (1) or sunk (0). */
const fishUp = (e: number): number => smoothstep(300, 1_200, e) * (1 - smoothstep(DIVE, DIVE + 400, e));
/**
 * How big a fish is drawn: it swells up out of the water from its belly on the waterline and
 * shrinks back into it, so nothing of it ever goes below the ground line.
 */
const fishScale = (up: number): number => lerp(0.12, 1, up);
const fishBob = (e: number, i: number): number => 5 * Math.sin(e / 300 + i * 1.9);

/** Scratch: where its feet are this frame, and how far through a leap it is. */
const RUN = { y: 0, air: 0, fish: 0 };
function runAt(e: number): void {
  if (e > DIVE) {
    // The fish has gone from under it: it drops, and stops at the water.
    const t = (e - DIVE) / 1000;
    RUN.y = Math.min(GROUND, FALL_Y0 + 0.5 * FALL_G * t * t);
    RUN.air = 0;
    return;
  }
  riding(e);
}
function riding(e: number): void {
  const d = ran(e);
  const up = fishUp(e);
  const s = fishScale(up);
  // Which fish it is over, and how far along its back.
  const along = d - FISH_X0;
  const i = Math.floor((along - BACK_FROM) / FISH_GAP);
  const u = along - i * FISH_GAP;
  RUN.fish = i;
  if (u <= BACK_TO) {
    RUN.y = SEA + s * backAt(u) + up * fishBob(e, i);
    RUN.air = 0;
  } else {
    // In the air, from behind one head to above the next tail.
    const t = (u - BACK_TO) / (FISH_GAP - (BACK_TO - BACK_FROM));
    const from = SEA + s * backAt(BACK_TO) + up * fishBob(e, i);
    const to = SEA + s * backAt(BACK_FROM) + up * fishBob(e, i + 1);
    RUN.y = lerp(from, to, t) - 46 * Math.sin(Math.PI * t);
    RUN.air = Math.sin(Math.PI * t);
  }
}
/** Where its feet are when the fish dives, and the moment it hits the water. */
const FALL_Y0 = (() => {
  riding(DIVE);
  return RUN.y;
})();
const SPLASH = DIVE + 1000 * Math.sqrt((2 * Math.max(1, GROUND - FALL_Y0)) / FALL_G);
/** Each leap, as a moment of the move: worked out once. */
const LEAPS: { q: number; land: number; name: string; landName: string }[] = [];
(function findLeaps() {
  let wasAir = false;
  let start = 0;
  for (let t = RUN_FROM; t < RUN_TO; t += 5) {
    runAt(t);
    const air = RUN.air > 0;
    if (air && !wasAir) start = t;
    if (!air && wasAir) LEAPS.push({ q: vq(start), land: vq(t), name: `leap${LEAPS.length}`, landName: `splash${LEAPS.length}` });
    wasAir = air;
  }
})();
const LEAP_WORDS = ['ぴょーん', 'ぴょん!', 'ひょいっ', 'ぴょーん'] as const;

/** The camera: medium as the storm comes up, wide for the run with the road in view, a quick close-up of its joy, medium for the dunk. */
function waveCamera(kit: SuperKit, e: number): void {
  const wideShot = smoothstep(1_000, 1_900, e);
  // A slow push in on its joy mid-run, and out again: never so close that a leap leaves the frame.
  const push = smoothstep(3_300, 3_950, e) * (1 - smoothstep(4_450, 5_100, e));
  const after = smoothstep(5_900, 6_500, e);
  const home = smoothstep(SPLASH + 150, SPLASH + 650, e);
  const zoom = lerp(lerp(lerp(lerp(0.85, 0.5, wideShot), 0.72, push), 0.72, after), 0.9, home);
  const x = lerp(lerp(lerp(lerp(0, 46, wideShot), 12, push), 20, after), 0, home);
  kit.camera(zoom, x, 0, 4 * wideShot * (1 - after) * (1 - push));
}

/**
 * Running on the waves. A storm comes down: heavy cloud, slanting rain, the
 * sea heaving up dark. Out of it rises a wave that is a great fish, dark
 * indigo with a crest of foam and a big round eye, and lifts it high. Then it
 * is off, running flat out along the fish's back, arms flung wide, laughing,
 * chasing the little car on the cliff road up ahead; at the fish's head it
 * leaps to the tail of the next great fish, and the next, spray flying at
 * every landing. At the last it stops on a fish's back and waves to the car;
 * the fish dives from under it and it drops into the sea with a splash, and
 * comes up on its ledge soaked as the storm clears, shaking itself dry.
 */
const waveRidingRun: SuperpowerDef = {
  title: 'Wave-Riding Run',
  ms: WAVE_MS,
  pose(p, { e, k }) {
    runAt(e);
    const running = bell(e, RUN_FROM, RUN_FROM + 300, RUN_TO - 300, RUN_TO);
    const wave = bell(e, 6_150, 6_280, DIVE - 80, DIVE + 40);
    const falling = bell(e, DIVE, DIVE + 80, SPLASH - 30, SPLASH);
    const dunk = bell(e, SPLASH, SPLASH + 60, SPLASH + 200, SPLASH + 360);
    const shake = bell(e, SPLASH + 260, SPLASH + 320, SPLASH + 580, SPLASH + 720);
    // Carried up on the fish's back (never below its own ledge).
    p.y += Math.min(0, RUN.y - GROUND) * k;
    // Startled by the storm, then delighted.
    blend(p, wide, bell(e, 200, 500, 900, 1_200) * k);
    blend(p, happy, Math.max(running, wave) * k);
    p.gazeX = lerp(p.gazeX, 0.8, Math.max(running, wave) * k);
    p.gazeY = lerp(p.gazeY, -0.4, wave * k);
    // Running: leaning in, bobbing with every stride, stretching tall in the leaps.
    p.rot += 10 * running * (1 - RUN.air) * k - 8 * RUN.air * running * k;
    p.y -= 3 * Math.abs(Math.sin(e / 70)) * running * (1 - RUN.air) * k;
    p.stretch += 0.1 * RUN.air * running * k;
    p.rot += 4 * Math.sin(e / 120) * wave * k;
    // The fish goes from under it: eyes wide, stretched tall, dropping.
    blend(p, wide, falling * k);
    p.stretch += 0.1 * falling * k;
    p.gazeY = lerp(p.gazeY, 0.7, falling * k);
    // The dunk, and shaking itself dry.
    blend(p, squeeze, Math.max(dunk, shake) * k);
    p.stretch -= 0.16 * dunk * k;
    p.x += 1.6 * Math.sin(e / 18) * shake * k;
  },
  stage(kit) {
    const { e, body } = kit;
    runAt(e);
    waveCamera(kit, e);
    const storm = smoothstep(0, 900, e) * (1 - smoothstep(SPLASH + 100, 7_600, e));
    const running = bell(e, RUN_FROM, RUN_FROM + 300, RUN_TO - 300, RUN_TO);
    const up = fishUp(e);
    const fs = fishScale(up);
    const d = ran(e);

    // The storm: the sky darkens, cloud masses, the far cliff road with the little car on it.
    if (storm > 0.01) {
      kit.back('veilDark', 40 - body.x, -40 - body.y, 0, 1.6, 0.8 * storm);
      kit.back('p21StormSky', -body.x + 20, -150 - body.y, 0, 1, storm);
      kit.back('p21Cliff', CLIFF_AT.x - body.x, CLIFF_AT.y - body.y, 0, 1, storm);
      const carOn = smoothstep(900, 1_500, e) * storm;
      if (carOn > 0.01) kit.back('p21LittleCar', CLIFF_AT.x + 26 + 6 * Math.sin(e / 900) - body.x, CLIFF_AT.y - 6 + 0.8 * Math.sin(e / 60) - body.y, -3, 1.3, carOn);
    }
    // The fish waves, coming up out of the sea and sliding back under it as it runs.
    if (up > 0.01) {
      let drawn = 0;
      for (let i = 0; i < 6 && drawn < 3; i++) {
        const x = FISH_X0 + i * FISH_GAP - d;
        if (x < -360 || x > 360) continue;
        drawn++;
        kit.back('p21FishWave', x * fs - body.x, SEA + up * fishBob(e, i) - body.y, 0, fs, storm * smoothstep(0, 0.3, up));
        // Spray torn off its crest.
        if (up > 0.8 && e < DIVE && kit.every(150, `spray${i}`)) {
          kit.spawn({ kind: 'foamFleck', life: 700, x: x - body.x - 40 + 100 * kit.random(), y: SEA - 50 - body.y, vx: -140 - 60 * kit.random(), vy: -40, gravity: 160, scale0: 1, scale1: 0.5 });
        }
      }
    }
    // The sea over them, heaving.
    if (storm > 0.01) {
      kit.back('p21StormSea', -((d * 1.4) % 20) - body.x + 40, SEA + 2 * Math.sin(e / 230) * storm - body.y, 0, 1, storm);
    }
    // Rain, slanting hard.
    // Each drop lives just long enough to reach the sea, never below it.
    if (storm > 0.4 && e < 7_250 && kit.every(40)) {
      const y0 = -200 + 80 * kit.random();
      kit.spawn({ kind: 'p21Rain', life: (1000 * (SEA + 4 - y0)) / 420, x: -160 + 380 * kit.random() - body.x, y: y0 - body.y, vx: -90, vy: 420, scale0: 1.6, scale1: 1.6 });
    }

    // Arms flung out wide, and feet pounding the fish's back.
    if (running > 0.05) {
      const a = Math.sin(e / 70);
      kit.hand(-28 - 2 * a, -10 - 4 * RUN.air + 2 * a);
      kit.hand(28 + 2 * a, -14 - 4 * RUN.air - 2 * a);
      const tuck = RUN.air;
      kit.put('foot', -6 + 10 * a * (1 - tuck), 25 - 4 * Math.max(0, -a) * (1 - tuck) - 3 * tuck, -10 * a, 1, running);
      kit.put('foot', 6 - 10 * a * (1 - tuck), 25 - 4 * Math.max(0, a) * (1 - tuck) - 3 * tuck, 10 * a, 1, running);
    }
    // Waving to the car up ahead.
    const wave = bell(e, 6_150, 6_280, DIVE - 80, DIVE + 40);
    if (wave > 0.05) {
      kit.hand(25 + 4 * Math.sin(e / 65), -26 * wave + 8, 0, 0);
      kit.hand(-24, 6);
    }
    // Arms thrown up as it drops.
    const falling = bell(e, DIVE + 40, DIVE + 120, SPLASH - 20, SPLASH + 60);
    if (falling > 0.05 && wave < 0.05) {
      kit.hand(-24 - 4 * falling, lerp(4, -24, falling), 0, 0);
      kit.hand(24 + 4 * falling, lerp(4, -26, falling), 0, 0);
    }

    for (let i = 0; i < LEAPS.length; i++) {
      const leap = LEAPS[i];
      if (!leap) continue;
      if (kit.once(leap.name, leap.q)) kit.letter(LEAP_WORDS[i % LEAP_WORDS.length] ?? 'ぴょん', -46, -76, i % 2 === 0 ? -8 : 8);
      if (kit.once(leap.landName, leap.land)) {
        kit.jolt(1.5);
        for (let j = 0; j < 7; j++) {
          kit.spawn({ kind: 'waterDrop', life: 700, x: -16 + 32 * kit.random(), y: 24, vx: -90 + 140 * kit.random(), vy: -80 - 50 * kit.random(), gravity: 420, floor: SEA + 4 - body.y, bounce: 0.1, scale0: 1.1, scale1: 0.7 });
        }
      }
    }
    if (kit.once('rise', vq(700))) {
      kit.letter('ザバァッ', -56, 0, -8);
      kit.jolt(3);
    }
    if (kit.once('laugh', vq(1_800))) kit.shout('きゃははっ', -40, -50, -10, 'fxCyan', 1.4, 1_300);
    if (kit.once('joy', vq(3_650))) kit.letter('わははっ', 26, -42, 8);
    if (kit.once('yay', vq(6_300))) kit.shout('おーい!', 30, -54, 10, 'fxCyan', 1.2, 1_000);
    if (kit.once('drop', vq(DIVE + 60))) kit.letter('あっ', 34, -16, 10);
    // The splash: a crown of water thrown up round it, drops flying and falling back into the sea.
    const crown = span(e, SPLASH, SPLASH + 520);
    if (crown > 0 && crown < 1) {
      const gy = GROUND - body.y + 1;
      kit.front('p21SplashCrown', 0, gy, 0, lerp(0.8, 1.9, 1 - (1 - crown) * (1 - crown)), 1 - smoothstep(0.45, 1, crown));
    }
    if (kit.once('dunk', vq(SPLASH))) {
      kit.shout('ばっしゃーん', -6, -66, -8, 'fxCyan', 1.3, 700);
      kit.jolt(3);
      for (let j = 0; j < 12; j++) {
        kit.spawn({ kind: 'waterDrop', life: 620, x: -24 + 48 * kit.random(), y: GROUND - body.y - 4, vx: -130 + 260 * kit.random(), vy: -150 - 90 * kit.random(), gravity: 520, floor: GROUND - body.y, bounce: 0.1, scale0: 1.4, scale1: 0.8 });
      }
    }
    if (kit.once('drip', vq(SPLASH + 200))) kit.sweat();
    if (kit.once('shakeDry', vq(SPLASH + 260))) kit.shout('ぶるぶる', 22, -34, 8, 'fxCyan', 1, 520);

    return { mouth: running > 0.3 ? [0.6, 0.85] : wave > 0.3 ? [0.55, 0.7] : null, head: null };
  },
};

// ── the digital giant ────────────────────────────────────────────────────────

const GIANT_MS = 8_000;
const pq = (ms: number): number => ms / GIANT_MS;
/** How much bigger it gets with all of them inside: nearly three times its size. */
const BIG = 1.7;
const ICON_KINDS: readonly SpriteKind[] = ['p21IconCat', 'p21IconBot', 'p21IconBun', 'p21IconStar'];
/** The avatars it swallows: when each sets off, from which direction, how long it takes. */
const ICON_COUNT = 22;
const ICONS: readonly { at: number; from: number; kind: SpriteKind; name: string; land: number }[] = Array.from({ length: ICON_COUNT }, (_, i) => {
  const at = 1_700 + i * 115;
  return {
    at,
    land: at + 620,
    from: ((i * 0.618) % 1) * Math.PI * 2,
    kind: ICON_KINDS[i % ICON_KINDS.length] ?? 'p21IconCat',
    name: `absorb${i}`,
  };
});
const RELEASE = 5_750;
/** How big it is: a step up with every avatar it swallows, back down in three pops when they go. */
function giantSize(e: number): number {
  let n = 0;
  for (let i = 0; i < ICONS.length; i++) {
    const icon = ICONS[i];
    if (icon) n += smoothstep(icon.land, icon.land + 110, e);
  }
  const grown = 1 + (BIG * n) / ICON_COUNT;
  const back = Math.min(1, (smoothstep(RELEASE, RELEASE + 120, e) + smoothstep(RELEASE + 260, RELEASE + 380, e) + smoothstep(RELEASE + 520, RELEASE + 640, e)) / 3);
  return lerp(grown, 1, back);
}
/** How many avatars are sitting in its halo now. */
function crowned(e: number): number {
  if (e >= RELEASE) return 0;
  let n = 0;
  for (let i = 0; i < ICONS.length; i++) {
    const icon = ICONS[i];
    if (icon && e >= icon.land) n++;
  }
  return n;
}
/** The countdown: ten, ticking down every half second, until it stops dead at the release. */
const TICK_FROM = 1_300;
const TICK_MS = 470;
const countdown = (e: number): number => clamp(10 - Math.floor((Math.min(e, RELEASE) - TICK_FROM) / TICK_MS), 0, 10);
const DIGITS: readonly SpriteKind[] = ['p21Dig0', 'p21Dig1', 'p21Dig2', 'p21Dig3', 'p21Dig4', 'p21Dig5', 'p21Dig6', 'p21Dig7', 'p21Dig8', 'p21Dig9'];
const FIST_UP = 4_650;
const FIST_SLAM = 4_950;
/** Where the board hangs in the world: up to the left, clear of the giant. */
const BOARD = { x: -112, y: -128 };

/** The camera: medium on the glitch, pulled far back as it swells, low and tilted for the fist, medium again for the dizzy end. */
function giantCamera(kit: SuperKit, e: number, g: number): void {
  const back = smoothstep(1_200, 2_200, e);
  const low = bell(e, FIST_UP - 300, FIST_UP, RELEASE - 200, RELEASE + 100);
  const home = smoothstep(RELEASE + 100, RELEASE + 900, e);
  const zoom = lerp(lerp(lerp(1, 0.44, back), 0.42, low), 0.95, home);
  const y = lerp(lerp(lerp(-6, -64, back), -56, low), -8, home);
  kit.camera(zoom, lerp(lerp(0, -16, back), 0, home), y, -5 * low);
  if (g > 1.4) kit.shake(0.6 * bell(e, 2_000, 2_400, 4_400, 4_600));
}

/**
 * The digital giant. The world turns into a bright digital space with a
 * grid for a floor, and it glitches: its outline breaks into stepped pixels,
 * cyan and pink bars tear across it. A countdown board lights up and starts
 * ticking. Then little avatars, cats and robots and rabbits and stars on
 * round white tiles, come streaming in from every side, thousands of tiny
 * ones and a stream of big ones, and it swallows them, growing a step with
 * each and darkening, its eyes turning red, the swallowed icons gathering in
 * a great halo behind its head, until it towers over everything. It raises a
 * fist to the sky: an impact, a shockwave. Then the countdown stops dead,
 * every avatar bursts out of it and flies home, and it shrinks back in three
 * pops, left a little scrambled, pixels circling its head.
 */
const digitalPixelGiant: SuperpowerDef = {
  title: 'Digital Pixel Giant',
  ms: GIANT_MS,
  pose(p, { e, k }) {
    const glitch = bell(e, 100, 300, 1_300, 1_600);
    const absorb = bell(e, 1_600, 2_000, 4_500, 4_700);
    const fist = bell(e, FIST_UP - 150, FIST_UP + 100, RELEASE - 200, RELEASE);
    const burst = bell(e, RELEASE, RELEASE + 60, RELEASE + 600, RELEASE + 800);
    const dizzy = bell(e, RELEASE + 800, RELEASE + 1_000, 7_400, 7_800);
    // The glitch: jerks sideways in steps, squared off.
    const step = Math.floor(e / 85);
    p.x += 2.4 * Math.sin(step * 12.9898) * glitch * k;
    p.square += 0.7 * Math.max(glitch, absorb, fist) * k;
    blend(p, round, 0.5 * glitch * k);
    // Swallowing: fierce, eyes forward.
    blend(p, fierce, Math.max(absorb, fist) * k);
    p.gazeX = lerp(p.gazeX, 0, absorb * k);
    p.gazeY = lerp(p.gazeY, 0.2, absorb * k);
    // The fist: leaning back into it, eyes up to the sky.
    p.rot -= 5 * fist * k;
    p.gazeY = lerp(p.gazeY, -0.6, fist * k);
    p.x += 1.5 * Math.sin(e / 18) * bell(e, FIST_SLAM, FIST_SLAM + 20, FIST_SLAM + 140, FIST_SLAM + 260) * k;
    // Spat out: eyes screwed shut; then dazed.
    blend(p, squeeze, burst * k);
    blend(p, round, 0.6 * dizzy * k);
    p.rot += 6 * Math.sin(e / 110) * dizzy * k;
    p.gazeX = lerp(p.gazeX, 0.4 * Math.sin(e / 140), dizzy * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const g = giantSize(e);
    kit.grow(g);
    giantCamera(kit, e, g);
    const glitch = bell(e, 100, 300, 1_300, 1_600);
    const dark = smoothstep(1_900, 4_400, e) * (1 - smoothstep(RELEASE, RELEASE + 640, e));
    const cy = grownY(0, g);

    // The digital space: a bright haze and a glowing grid floor.
    const space = smoothstep(0, 700, e) * (1 - smoothstep(7_200, 7_900, e));
    if (space > 0.01) {
      kit.back('p21DataGlow', -body.x, -60 - body.y, 0, 1, space);
      kit.back('p21DataFloor', -body.x, GROUND - body.y, 0, 1, space);
    }

    // Stepped pixels round its edge while it is coming apart.
    const pixels = Math.max(glitch, 0.6 * bell(e, 1_600, 1_800, 3_000, 3_600), bell(e, 6_900, 6_960, 7_060, 7_120));
    if (pixels > 0.01) kit.back('p21PixelEdge', 0, cy, 0, g, pixels);
    if (glitch > 0.3 && Math.floor(e / 70) % 3 === 0) kit.front('p21Glitch', 2 * Math.sin(e), cy, 0, g, 0.9);
    if (glitch > 0.4 && kit.every(110)) {
      const a = kit.random() * Math.PI * 2;
      kit.spawn({ kind: kit.random() < 0.5 ? 'p21Pixel' : 'p21PixelPink', life: 600, x: 26 * Math.cos(a), y: 26 * Math.sin(a), vx: 40 * Math.cos(a), vy: 40 * Math.sin(a) - 10, drag: 2, scale0: 1.2, scale1: 0.5 });
    }
    if (kit.once('glitch', pq(200))) kit.letter('ザザッ', -40, -34, -10);

    // Dark and red-eyed as it swallows them.
    if (dark > 0.01) kit.tint('fxBlack', 0.55 * dark);
    if (dark > 0.25) kit.eyes('fxRed');

    // The countdown board, up to the left.
    const board = smoothstep(1_250, 1_500, e) * (1 - smoothstep(7_000, 7_400, e));
    if (board > 0.01) {
      const frozen = e >= RELEASE;
      const blink = frozen && Math.floor((e - RELEASE) / 180) % 2 === 1 ? 0.25 : 1;
      const n = countdown(e);
      const bx = BOARD.x - body.x;
      const by = BOARD.y - body.y;
      const tick = e < RELEASE && e > TICK_FROM ? 1 + 0.06 * (1 - span((e - TICK_FROM) % TICK_MS, 0, 120)) : 1;
      const s = 1.7 * tick;
      kit.back('p21ClockPanel', bx, by, -4, s, board);
      kit.back(DIGITS[Math.floor(n / 10)] ?? 'p21Dig0', bx + 6 * s, by + 0.4 * s, -4, s, board * blink);
      kit.back(DIGITS[n % 10] ?? 'p21Dig0', bx + 14 * s, by + 1 * s, -4, s, board * blink);
    }
    if (kit.once('board', pq(1_300))) kit.letter('ピッ', BOARD.x + 40 - body.x, BOARD.y + 26 - body.y, -8);
    if (kit.once('stop', pq(RELEASE + 100))) kit.letter('ピタッ', BOARD.x + 44 - body.x, BOARD.y + 30 - body.y, -8);

    // The avatars stream in from every side, curling, and vanish into it.
    for (let i = 0; i < ICONS.length; i++) {
      const icon = ICONS[i];
      if (!icon || e < icon.at || e > icon.land) continue;
      const t = span(e, icon.at, icon.land);
      const ease = t * t;
      const sx = 190 * Math.cos(icon.from);
      const sy = cy - 40 + 140 * Math.sin(icon.from);
      const curl = 34 * Math.sin(Math.PI * t) * (i % 2 === 0 ? 1 : -1);
      kit.front(icon.kind, lerp(sx, 0, ease) - curl * Math.sin(icon.from), lerp(sy, cy, ease) + curl * Math.cos(icon.from), 0, lerp(1.9, 0.8, ease), 1);
    }
    // And thousands of tiny ones, a steady pour.
    if (e > 1_800 && e < 4_500 && kit.every(55)) {
      const a = kit.random() * Math.PI * 2;
      const r = 170 + 40 * kit.random();
      kit.spawn({ kind: ICON_KINDS[Math.floor(kit.random() * 4)] ?? 'p21IconCat', life: 760, x: r * Math.cos(a), y: cy + r * 0.75 * Math.sin(a), vx: (-r * Math.cos(a)) / 0.62, vy: (-r * 0.75 * Math.sin(a)) / 0.62, scale0: 0.8, scale1: 0.3 });
    }
    for (let i = 0; i < ICONS.length; i++) {
      const icon = ICONS[i];
      if (icon && kit.once(icon.name, pq(icon.land))) {
        kit.spawn({ kind: 'glint', life: 260, x: 18 * Math.cos(icon.from), y: cy + 18 * Math.sin(icon.from), scale0: 1.4, scale1: 2.6 });
        if (i % 5 === 2) kit.letter('ゴクン', 30 * g, cy - 30 * g, 8);
      }
    }
    // A great halo of the swallowed icons behind its head.
    const n = crowned(e);
    const halo = smoothstep(2_200, 2_800, e) * (1 - smoothstep(RELEASE, RELEASE + 200, e));
    if (halo > 0.01) {
      const hy = cy - 20 * g;
      const radius = 32 * g;
      kit.back('p21Halo', 0, hy, e / 40, radius / 34, halo);
      for (let j = 0; j < n; j++) {
        const a = -Math.PI / 2 + ((j % 2 === 0 ? 1 : -1) * Math.ceil(j / 2) * Math.PI) / 16 + 0.1 * Math.sin(e / 900);
        kit.front(ICON_KINDS[j % ICON_KINDS.length] ?? 'p21IconCat', radius * Math.cos(a), hy + radius * Math.sin(a), 0, 1.3, halo);
      }
    }
    if (kit.once('rumble', pq(3_700))) kit.shout('ゴゴゴゴ', -120, -40, -8, 'fxPurple', 1.6, 1_400);

    // The fist, raised to the sky.
    const fist = bell(e, FIST_UP - 150, FIST_UP + 100, RELEASE - 200, RELEASE);
    const fx = 30 * g;
    const fy = cy - 36 * g;
    if (fist > 0.01) {
      const lift = popOut(span(e, FIST_UP - 150, FIST_SLAM));
      kit.front('p21Fist', lerp(22 * g, fx, lift), lerp(cy + 6 * g, fy, lift), -10, g * 1.55, fist);
    }
    kit.flash(bell(e, FIST_SLAM, FIST_SLAM + 15, FIST_SLAM + 50, FIST_SLAM + 90));
    const blast = bell(e, FIST_SLAM, FIST_SLAM + 20, FIST_SLAM + 70, FIST_SLAM + 260);
    if (blast > 0.01) kit.front('p21Burst', fx, fy, 0, 1 + 2 * span(e, FIST_SLAM, FIST_SLAM + 260), blast);
    if (kit.once('slam', pq(FIST_SLAM))) {
      kit.jolt(8);
      kit.spawn({ kind: 'shockRing', life: 700, x: fx, y: fy, scale0: 0.6, scale1: 5 });
      kit.spawn({ kind: 'shockRing', life: 900, x: fx, y: fy, scale0: 0.3, scale1: 3.4 });
      kit.shout('ドンッ!!', -70, -140, -8, 'fxRed', 2, 1_000);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        kit.spawn({ kind: i % 2 === 0 ? 'p21Pixel' : 'p21PixelPink', life: 900, x: fx, y: fy, vx: 220 * Math.cos(a), vy: 220 * Math.sin(a), drag: 3, scale0: 2.4, scale1: 1 });
      }
    }

    // Every avatar bursts back out and flies home.
    if (kit.once('release', pq(RELEASE))) {
      kit.shout('ポポポンッ', -60, -110, -8, 'fxCyan', 1.6, 1_000);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + 0.3;
        kit.spawn({ kind: ICON_KINDS[i % ICON_KINDS.length] ?? 'p21IconCat', life: 1_300, x: 30 * g * Math.cos(a), y: cy + 30 * g * Math.sin(a), vx: 300 * Math.cos(a), vy: 300 * Math.sin(a) - 40, drag: 1.6, scale0: 1.7, scale1: 1.2, spin: 90 * (i % 2 === 0 ? 1 : -1) });
      }
    }
    // Pixels circling its scrambled head.
    const dizzy = bell(e, RELEASE + 800, RELEASE + 1_000, 7_400, 7_800);
    if (dizzy > 0.01) {
      for (let j = 0; j < 3; j++) {
        const a = e / 260 + (j * Math.PI * 2) / 3;
        kit.front(j === 1 ? 'p21PixelPink' : 'p21Pixel', 16 * Math.cos(a), -30 + 4 * Math.sin(a), 0, 1.2, dizzy);
      }
    }
    if (kit.once('fizz', pq(6_920))) kit.letter('ピピッ', 24, -36, 8);

    return { mouth: fist > 0.3 ? [0.6, 0.2] : null, head: null };
  },
};

// ── the downhill drift with a cup of water ───────────────────────────────────

const DRIFT_MS = 8_000;
const dq = (ms: number): number => ms / DRIFT_MS;
/** Where the car parks at the end, in the world: right where it stood, so it is itself again there. */
const PARK_X = 0;
/** The close-up of the cup, fixed in the world inside the loop of the bend, and how big it is drawn. */
const INSET = { x: -84, y: -50 };
const INSET_SIZE = 1.5;
const CAR_SIZE = 1.7;
const TOP_LANE = HAIRPIN.cy - HAIRPIN.r;
const BOTTOM_LANE = HAIRPIN.cy + HAIRPIN.r;
const LAUNCH = 1_200;
const ENTER = 1_900;
const TURN_IN = 2_750;
const EXIT = 4_050;
const STOP = 4_850;
const JOLT = 5_500;
const POOF_IN = 450;
const POOF_OUT = 6_050;

/** Scratch: where the car is, which way its nose points, how sideways it is. */
const CAR = { x: 0, y: 0, rot: 180, slide: 0, on: 0 };
function carAt(e: number): void {
  CAR.on = e >= POOF_IN && e < POOF_OUT && !(e > LAUNCH + 300 && e < ENTER) ? 1 : 0;
  CAR.slide = 0;
  if (e < ENTER) {
    // Parked where it changed, nose to the left; it revs and is gone.
    const go = span(e, LAUNCH, LAUNCH + 300);
    CAR.x = -160 * go * go + 1.2 * Math.sin(e / 11) * bell(e, 800, 900, LAUNCH, LAUNCH + 20);
    CAR.y = BOTTOM_LANE;
    CAR.rot = 180;
    return;
  }
  if (e < TURN_IN) {
    // Down the top straight, flat out, a flick of the nose the wrong way before the bend.
    const t = span(e, ENTER, TURN_IN);
    CAR.x = lerp(HAIRPIN.from - 40, HAIRPIN.cx, t * (2 - t) * 0.4 + t * 0.6);
    CAR.y = TOP_LANE;
    CAR.rot = -14 * bell(e, TURN_IN - 320, TURN_IN - 200, TURN_IN - 130, TURN_IN - 20);
    CAR.slide = smoothstep(TURN_IN - 130, TURN_IN, e) * 0.5;
    CAR.rot += 30 * CAR.slide;
    return;
  }
  if (e < EXIT) {
    // Round the hairpin, sideways, nose pointing into the bend.
    const t = span(e, TURN_IN, EXIT);
    const a = -Math.PI / 2 + Math.PI * t;
    CAR.x = HAIRPIN.cx + HAIRPIN.r * Math.cos(a);
    CAR.y = HAIRPIN.cy + HAIRPIN.r * Math.sin(a);
    CAR.slide = 0.5 + 0.5 * smoothstep(0, 0.15, t) - 0.6 * smoothstep(0.8, 1, t);
    CAR.rot = a * DEG + 90 + 44 * CAR.slide + 3 * Math.sin(e / 60) * CAR.slide;
    return;
  }
  // Out of the bend, a wobble of counter-steer, braking hard; a last little slide into the spot.
  const t = span(e, EXIT, STOP);
  const ease = 1 - (1 - t) * (1 - t);
  CAR.x = lerp(HAIRPIN.cx, PARK_X, ease);
  CAR.y = BOTTOM_LANE;
  CAR.slide = 0.4 * (1 - smoothstep(0, 0.4, t)) + 0.5 * bell(t, 0.55, 0.75, 0.85, 1);
  CAR.rot = 180 + 24 * (1 - smoothstep(0, 0.35, t)) - 9 * Math.sin(t * 14) * (1 - t) + 14 * bell(t, 0.55, 0.8, 0.9, 1);
  // The handbrake jolt that undoes it all.
  CAR.y += 1 * Math.sin(e / 14) * bell(e, JOLT, JOLT + 20, JOLT + 120, JOLT + 220);
}
/** How the water stands in the cup: -1 sloshed to the left of the cup, 1 to the right, 0 level. */
function sloshAt(e: number): number {
  const rev = bell(e, LAUNCH, LAUNCH + 60, LAUNCH + 200, LAUNCH + 400);
  const bend = bell(e, TURN_IN - 100, TURN_IN + 150, EXIT - 150, EXIT + 100);
  const brake = bell(e, EXIT, EXIT + 150, STOP - 200, STOP + 100);
  return clamp(0.9 * rev - (0.85 + 0.15 * Math.sin(e / 70)) * bend + 0.9 * brake * Math.sin(e / 90), -1, 1);
}

/** The camera: close on car and cup, wide over the whole bend by night (easing in a touch for the cut-in), medium for the parking. */
/** The cut-in to the cup at the apex. */
const cutIn = (e: number): number => bell(e, 3_150, 3_190, 3_700, 3_740);
function driftCamera(kit: SuperKit, e: number): void {
  const wideShot = smoothstep(1_250, 1_950, e);
  const cut = cutIn(e);
  // The parking two-shot keeps both the car and the cup's panel to its left in frame.
  const after = smoothstep(4_550, 5_250, e);
  const zoom = lerp(lerp(lerp(1.05, 0.52, wideShot), 0.5, cut), 0.76, after);
  const x = lerp(lerp(lerp(-40, -12, wideShot), -12, cut), -44, after);
  kit.camera(zoom, x);
}

/**
 * The cup of water. A puff, and it is a boxy little hatchback seen from
 * above, white over black, pop-up lamps up, itself at the wheel; a close-up
 * shows a paper cup of water in the holder, full to the brim. Night on a
 * mountain pass among the pines. It revs and is gone. Then it comes down the
 * top straight of a hairpin flat out, headlights cutting the dark, flicks
 * its nose the wrong way and throws the car sideways round the bend: tyre
 * smoke boiling off the rear wheels, black marks laid on the road, the
 * orange reflectors on the guard rail streaking past. Cut in to the cup: the
 * water swings right up to the brim and not a drop goes over. It slides out
 * of the bend, brakes, and parks, perfectly. A held beat of pride. Then the
 * handbrake goes on with a clunk and the water slops over the side. A puff,
 * and it is itself again, dripping, beside a little puddle.
 */
const fullCupMountainDrift: SuperpowerDef = {
  title: 'Full-Cup Mountain Drift',
  ms: DRIFT_MS,
  pose(p, { e, k }) {
    const crouch = bell(e, 0, 250, 380, 480);
    const back = bell(e, POOF_OUT, POOF_OUT + 80, 7_300, 7_700);
    p.y += 3 * crouch * k;
    p.stretch -= 0.1 * crouch * k;
    blend(p, fierce, crouch * k);
    // Back to itself: dripping, dismayed, staring at the puddle.
    blend(p, sad, back * k);
    blend(p, round, 0.4 * back * k);
    p.gazeY = lerp(p.gazeY, 0.7, back * k);
    p.gazeX = lerp(p.gazeX, -0.5, back * k);
    p.stretch -= 0.05 * back * k;
  },
  stage(kit) {
    const { e, body } = kit;
    carAt(e);
    driftCamera(kit, e);
    const hidden = e >= POOF_IN && e < POOF_OUT;
    kit.fade(hidden ? 0 : 1);
    const night = smoothstep(150, 800, e) * (1 - smoothstep(6_700, 7_600, e));

    // The mountain at night: dark pines and the hairpin with its guard rail, fixed in the world, all
    // within a few body-widths of the bend and fading out at the edges into a soft dark.
    const scene = night;
    if (night > 0.01) {
      kit.back('veilDark', -20 - body.x, -48 - body.y, 0, 1.15, 0.85 * night);
      kit.back('p21Pines', -64 - body.x, -150 - body.y, 0, 0.75, scene, -1);
      kit.back('p21Pines', 146 - body.x, -40 - body.y, 0, 0.75, scene);
      kit.back('p21Pines', -150 - body.x, -6 - body.y, 0, 0.55, scene);
      kit.back('p21Road', -body.x, -body.y, 0, 1, scene);
      kit.back('p21RoadFade', HAIRPIN.from - 36 - body.x, HAIRPIN.cy - body.y, 0, 1, 0.5 * night);
      kit.back('p21Rail', -body.x, -body.y, 0, 1, scene);
    }

    // The car, its lights on, with itself at the wheel.
    if (CAR.on > 0) {
      // It comes out of the dark at the far end of the road, and goes back into it.
      const carSeen = smoothstep(HAIRPIN.from - 40, HAIRPIN.from + 10, CAR.x);
      const cx = CAR.x - body.x;
      const cy = CAR.y - body.y;
      turn(16 * CAR_SIZE, 0, CAR.rot);
      kit.front('p21Headlights', cx + PT.x, cy + PT.y, CAR.rot - 30 * CAR.slide, CAR_SIZE * 1.3, night * carSeen);
      kit.front('p21Car', cx, cy, CAR.rot, CAR_SIZE, carSeen);
      turn(-4, 0, CAR.rot);
      kit.front('buddy', cx + PT.x * CAR_SIZE, cy + PT.y * CAR_SIZE, 0, 0.3, carSeen);
      // Tyre smoke and black marks from the rear wheels while it slides.
      if (CAR.slide > 0.3 && e > ENTER && kit.every(40)) {
        turn(-14 * CAR_SIZE, kit.flip() * 9 * CAR_SIZE, CAR.rot);
        kit.spawn({ kind: 'p21TyreSmoke', life: 900, x: cx + PT.x, y: cy + PT.y, vx: -20 + 40 * kit.random(), vy: -10 - 16 * kit.random(), drag: 1.5, scale0: 0.8, scale1: 2.2 });
        kit.spawn({ kind: 'p21Skid', life: 2_200, x: cx + PT.x, y: cy + PT.y, rot0: CAR.rot - 44 * CAR.slide, scale0: 1.4, scale1: 1.4 });
      }
      // The reflectors on the rail, caught in the lights, streaking by.
      if (e > TURN_IN - 150 && e < EXIT + 100 && kit.every(50)) {
        const along = span(e, TURN_IN, EXIT);
        const a = -Math.PI / 2 + Math.PI * clamp(along + 0.1 + 0.08 * kit.random(), 0, 1);
        const rr = HAIRPIN.rail - 2.4;
        kit.spawn({ kind: 'p21ReflectorStreak', life: 260, x: HAIRPIN.cx + rr * Math.cos(a) - body.x, y: HAIRPIN.cy + rr * Math.sin(a) - body.y, vx: 90 * Math.sin(a), vy: -90 * Math.cos(a), rot0: a * DEG + 90, scale0: 1.4, scale1: 0.8 });
      }
      // Revving where it stands.
      if (e > 800 && e < LAUNCH && kit.every(110)) {
        turn(20 * CAR_SIZE, 4, CAR.rot);
        kit.spawn({ kind: 'smokePuff', life: 600, x: cx + PT.x, y: cy + PT.y, vx: 40, vy: -8, scale0: 0.5, scale1: 1.1 });
      }
    }
    if (kit.once('rev', dq(850))) kit.letter('ブォン ブォン', 10, -32, 8);
    if (kit.once('gone', dq(LAUNCH + 40))) kit.letter('ギュンッ', -60, -20, -8);
    if (kit.once('squeal', dq(TURN_IN + 60))) kit.shout('キュアアアッ', 20, -150, -6, 'fxWhite', 2, 1_300);
    if (kit.once('brake', dq(STOP - 250))) kit.letter('キキーッ', PARK_X - body.x + 30, -26, 8);

    // The close-up of the cup: the water sways to the brim and stays in. Until the handbrake.
    const inset = popOut(span(e, 500, 800)) * (1 - smoothstep(6_500, 6_900, e));
    if (inset > 0.01) {
      // At the apex it swells into a big cut-in panel over the bend, the car still drifting beside it.
      const s = inset * lerp(INSET_SIZE, 2.5, popOut(cutIn(e)));
      const ix = INSET.x - body.x;
      const iy = INSET.y - body.y;
      const spilt = e >= JOLT + 40;
      const shiver = 0.6 * Math.sin(e / 16) * bell(e, JOLT, JOLT + 20, JOLT + 150, JOLT + 250) * s;
      kit.front('p21CupInset', ix, iy, 0, s, 1);
      kit.front('p21Cup', ix + shiver, iy + s, 0, s, 1);
      const slosh = sloshAt(e);
      if (spilt) kit.front('p21WaterSpill', ix + shiver, iy - 5.4 * s, 0, s, 1 - smoothstep(6_300, 6_600, e));
      if (Math.abs(slosh) < 0.25 && !spilt) kit.front('p21Water', ix, iy - 5.6 * s, 0, s, 1);
      else if (!spilt) kit.front('p21WaterSlosh', ix, iy - 5.6 * s, 0, s, 1, slosh > 0 ? Math.min(1, slosh * 1.4) : Math.max(-1, slosh * 1.4));
      else kit.front('p21Water', ix + shiver, iy - 4.6 * s, 0, s * 0.8, 1);
    }
    if (kit.once('level', dq(650))) kit.letter('なみなみ', INSET.x - body.x - 16, INSET.y - body.y - 30, -6);
    if (kit.once('brim', dq(3_250))) kit.letter('ゆら…', INSET.x - body.x + 14, INSET.y - body.y - 26, 8);
    if (kit.once('safe', dq(STOP + 250))) {
      kit.spawn({ kind: 'glint', life: 700, x: INSET.x - body.x + 7, y: INSET.y - body.y - 12, scale0: 0.8, scale1: 1.8, spin: 120 });
      kit.letter('…フッ', PARK_X - body.x + 18, -34, 8);
    }
    if (kit.once('clunk', dq(JOLT))) {
      kit.letter('ガコッ', PARK_X - body.x + 22, -22, 10);
      kit.jolt(2);
    }
    if (kit.once('spill', dq(JOLT + 50))) {
      kit.letter('あっ', INSET.x - body.x + 20, INSET.y - body.y - 26, 8);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'waterDrop', life: 700, x: INSET.x - body.x + 9, y: INSET.y - body.y - 9, vx: 20 + 40 * kit.random(), vy: -40 - 30 * kit.random(), gravity: 300, scale0: 0.8, scale1: 0.5 });
      }
    }

    // In and out of the car in a puff.
    for (const [name, at] of DRIFT_POOFS) {
      if (!kit.once(name, dq(at))) continue;
      const x = PARK_X - body.x;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        kit.spawn({ kind: 'puff', life: 520, x: x + 18 * Math.cos(a), y: -body.y + 15 * Math.sin(a), vx: 70 * Math.cos(a), vy: 50 * Math.sin(a), drag: 3, scale0: 1.4, scale1: 2.4 });
      }
      kit.letter(at < 1_000 ? 'ボンッ' : 'ポンッ', x + 22, -36, 8);
    }
    // Dripping, beside its puddle.
    const puddle = smoothstep(POOF_OUT, POOF_OUT + 200, e) * (1 - smoothstep(7_300, 7_800, e));
    if (puddle > 0.01) kit.front('p21Puddle', PARK_X - body.x - 6, GROUND - body.y + 1, 0, 1.3, puddle);
    if (kit.once('drip', dq(POOF_OUT + 150))) kit.sweat();
    if (kit.once('drip2', dq(POOF_OUT + 450))) kit.tear();
    if (kit.once('sigh', dq(POOF_OUT + 600))) kit.letter('しょぼん', 22, -34, 8);

    return { mouth: e > POOF_OUT && e < 7_400 ? [0.15, 0] : null, head: null };
  },
};
const DRIFT_POOFS: readonly (readonly [string, number])[] = [
  ['poofIn', POOF_IN],
  ['poofOut', POOF_OUT],
];

export const MOVES: Record<string, SuperpowerDef> = { goldOfferingRefusal, broomFlightRide, walkingIronFortress, waveRidingRun, digitalPixelGiant, fullCupMountainDrift };
