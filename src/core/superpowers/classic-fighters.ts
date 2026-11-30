/**
 * Superpowers: classic fighters. Each entry is a `SuperpowerDef` (see
 * ../superpower-kit.ts); golden-transformation.ts is the worked example. Names are generic:
 * no show, character or technique names anywhere in this file.
 *
 * Seven moves: a finger gun that fires a bolt of blue-white light; a
 * constellation traced in the air and a flurry of shooting-star punches; a
 * hundred jabs at a boulder that only bursts once it has walked away; a
 * black crescent thrown off a cleaver of a sword; the sword's final release
 * in a whirlwind of dust; a long chant and a red sphere that levels a hill;
 * nine strikes landing at once.
 *
 * The drawings are in ../sprites/superpowers/classic-fighters.ts.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

const RAD = Math.PI / 180;
/** The ledge it stands on, and the ground the world stands on. */
const GROUND = 26;

/** Eased with a little overshoot, for things that pop into place. */
const popOut = (t: number): number => {
  const u = clamp(t, 0, 1) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};
/** A zoom between `a` and `b`, eased in log space so a push reads at an even pace. */
const zlerp = (a: number, b: number, t: number): number => a * Math.pow(b / a, clamp(t, 0, 1));
/**
 * How far below its origin an upright drawing reaches once turned by `rot`
 * degrees: it reaches `up` above the origin, `down` below it and `half` to each
 * side. Keeps a tumbling dummy on top of the ground instead of half through it.
 */
const reachBelow = (rot: number, up: number, down: number, half: number): number => {
  const c = Math.cos(rot * RAD);
  return (c >= 0 ? c * down : -c * up) + Math.abs(Math.sin(rot * RAD)) * half;
};
/** 0..1 across `a..b`, straight, no easing. */
const span = (q: number, a: number, b: number): number => clamp((q - a) / (b - a), 0, 1);

// ═════════════════════════════════════════════════════════════════════════
// The finger gun.
// ═════════════════════════════════════════════════════════════════════════

const GUN_MS = 7_200;
const gt = (ms: number): number => ms / GUN_MS;
const G_STILL = gt(3_950);
const G_SHOT = gt(4_500);
/** The bolt takes 350 ms to cross to the boulder. */
const G_HIT = gt(4_850);
const G_MEDIUM = gt(5_950);
/** The push in on the hand runs from the first gathering light until it is close. */
const G_GATHER = gt(900);
const G_CLOSE_IN = gt(2_700);
/** The hard cut wide, hidden inside the shot's flash, once the bolt is out of the finger. */
const G_CUT = G_SHOT + gt(30);
/** The boulder, far off across the ground. */
const ROCK_X = 182;
const ROCK_SCALE = 1.4;
/** The shooting hand at rest and aimed: the palm, with the finger along +x. */
const GUN_REST_X = 24;
const GUN_REST_Y = 12;
const GUN_AIM_X = 28;
const GUN_AIM_Y = -8;
const GUN_SCALE = 1.3;
/** The fingertip in the hand drawing's own units. */
const TIP_X = 15;
const TIP_Y = -3.4;
/** The fingertip when aimed, from the body's centre: the bolt leaves from here. */
const AIM_TIP_X = GUN_AIM_X + GUN_SCALE * TIP_X;
const AIM_TIP_Y = GUN_AIM_Y + GUN_SCALE * TIP_Y;
/** Moments the gathering light throbs. */
const GUN_THROBS = [gt(1_700), gt(2_600), gt(3_400)] as const;
const GUN_THROB_NAMES = ['throb0', 'throb1', 'throb2'] as const;

const gunSet = (q: number): number => smoothstep(gt(150), gt(700), q) * (1 - smoothstep(gt(6_700), gt(7_050), q));
const gunAim = (q: number): number => bell(q, gt(500), gt(1_100), G_SHOT, G_SHOT + gt(60));
const gunCharge = (q: number): number => smoothstep(gt(1_000), gt(3_900), q);
const gunStill = (q: number): number => bell(q, G_STILL - gt(80), G_STILL, G_SHOT - gt(20), G_SHOT);
/** Seconds since the shot, or a negative number before it. */
const sinceShot = (q: number): number => (q - G_SHOT) * (GUN_MS / 1000);
const gunAfter = (q: number): number => bell(q, G_MEDIUM, G_MEDIUM + gt(250), gt(6_800), gt(7_150));
const gunBlow = (q: number): number => bell(q, gt(6_250), gt(6_350), gt(6_650), gt(6_800));

/** Where the hand is, how it is turned, and where its fingertip is, for this moment. */
const GUN = { hx: 0, hy: 0, rot: 0, tipX: 0, tipY: 0 };
function gunAt(q: number): typeof GUN {
  const set = gunSet(q);
  const t = sinceShot(q);
  // The kick throws the hand up and back; a spring brings it down again.
  const kick = t > 0 ? springAt(t, 1.6, 4.5) * (1 - smoothstep(gt(5_600), gt(5_900), q)) : 0;
  let hx = lerp(GUN_REST_X, GUN_AIM_X, set) - 5 * kick;
  let hy = lerp(GUN_REST_Y, GUN_AIM_Y, set) - 16 * kick;
  let rot = -48 * kick;
  // Afterwards: raised before the mouth, finger up, to blow on.
  const lift = smoothstep(G_MEDIUM, G_MEDIUM + gt(300), q) * (1 - smoothstep(gt(6_750), gt(7_050), q));
  hx = lerp(hx, 27, lift);
  hy = lerp(hy, 18, lift);
  rot = lerp(rot, -82, lift);
  const c = Math.cos(rot * RAD);
  const s = Math.sin(rot * RAD);
  GUN.hx = hx;
  GUN.hy = hy;
  GUN.rot = rot;
  GUN.tipX = hx + GUN_SCALE * (TIP_X * c - TIP_Y * s);
  GUN.tipY = hy + GUN_SCALE * (TIP_X * s + TIP_Y * c);
  return GUN;
}

/**
 * The finger gun. Far off across the ground stands a great boulder. It raises
 * its hand as a gun, index finger out and thumb cocked, the other hand gripping
 * the wrist to steady it, and shuts one eye to aim. A ball of blue-white light
 * gathers at the fingertip, throbbing as it grows. A held beat, dead still;
 * then it fires: a bolt of light as big as itself tears across the ground and
 * blows the boulder apart, while the kick throws its arm up and shoves it back
 * across the ledge. It looks at its smoking finger and blows on it.
 */
const fingerGunBlast: SuperpowerDef = {
  title: 'Finger Gun Blast',
  costume: { body: 'schoolJacket' },
  ms: GUN_MS,
  pose(p, { q, e, k }) {
    const aim = gunAim(q);
    const charge = gunCharge(q);
    const still = gunStill(q);
    const after = gunAfter(q);
    const blow = gunBlow(q);
    const t = sinceShot(q);
    // Aiming: one eye shut, the other narrowed down the finger, leaning into it.
    blend(p, fierce, aim * k);
    p.wink = lerp(p.wink, 1, 0.9 * aim * k);
    p.gazeX = lerp(p.gazeX, 0.95, aim * k);
    p.gazeY = lerp(p.gazeY, -0.1, aim * k);
    p.rot += 4 * aim * k;
    // Trembling harder as the light grows, then dead still for the held beat.
    p.x += (0.3 + 1.2 * charge) * Math.sin(e / 21) * charge * (1 - still) * aim * k;
    p.y += 1.2 * still * k;
    if (t > 0) {
      // The kick: thrown back and squashed, eyes wide; it slides back across the ledge and settles.
      const kick = springAt(t, 2.2, 5);
      const back = 1 - smoothstep(G_MEDIUM - gt(200), gt(6_500), q);
      blend(p, wide, Math.max(0, kick) * back * k);
      p.rot -= 15 * kick * back * k;
      p.stretch -= 0.16 * Math.max(0, kick) * back * k;
      p.x -= 18 * (1 - Math.exp(-7 * t)) * back * k;
    }
    // Afterwards: pleased with itself, eyes on the smoking finger.
    blend(p, halfLid, after * k);
    p.gazeX = lerp(p.gazeX, 0.55, after * k);
    p.gazeY = lerp(p.gazeY, 0.2, after * k);
    blend(p, happy, 0.6 * blow * k);
    p.blush *= 1 - aim * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const charge = gunCharge(q);
    const still = gunStill(q);
    const blow = gunBlow(q);
    const g = gunAt(q);
    const flick = Math.floor(e / 55) % 2 === 0;

    // The shots: wide to show the boulder far off; a slow push in on the hand from the moment the
    // light starts to gather; in on the eye and the fingertip for the held beat, held until the bolt
    // leaves the finger; a hard cut wide inside the shot's flash; a slow push back to a medium shot.
    if (q < G_STILL) {
      const push = smoothstep(G_GATHER, G_CLOSE_IN, q);
      const creep = smoothstep(G_CLOSE_IN, G_STILL, q);
      // It opens on a medium shot and draws back to show the boulder, so the move does not start with a lurch.
      const open = zlerp(0.8, 0.48, smoothstep(0, gt(750), q));
      kit.camera(zlerp(open, 1.34, push) * (1 + 0.08 * creep), lerp(78 * smoothstep(0, gt(750), q), 16, push) + 4 * creep);
    } else if (q < G_CUT) kit.camera(1.6, 28, 0, -3);
    else {
      const back = smoothstep(G_MEDIUM - gt(150), G_MEDIUM + gt(750), q);
      kit.camera(zlerp(0.48, 1.0, back) * (1 + 0.08 * smoothstep(G_MEDIUM + gt(750), gt(7_000), q)), lerp(82, 4, back));
    }
    if (kit.once('cutWide', G_CUT)) kit.cut();
    kit.shake(0.5 * charge * (1 - still) * (q < G_SHOT ? 1 : 0));

    // The world: the ground, the boulder, and once it is hit, its stump in a scorched patch.
    const world = smoothstep(0, gt(200), q) * (1 - smoothstep(gt(6_900), gt(7_200), q));
    kit.back('p10Ground', -bx, GROUND - by, 0, 1, world);
    // The stump and its scorch go first, so nothing of the boulder is left at the end.
    const ruin = world * (1 - smoothstep(gt(6_400), gt(6_900), q));
    const hitT = (q - G_HIT) * (GUN_MS / 1000);
    if (hitT < 0) {
      const near = smoothstep(G_HIT - gt(120), G_HIT, q);
      kit.back('p10Rock', ROCK_X - bx + 1.2 * near * Math.sin(e / 9), GROUND - by, 0, ROCK_SCALE, world);
    } else {
      kit.back('p10Scorch', ROCK_X - bx, GROUND - by, 0, 1, ruin);
      kit.back('p10Stump', ROCK_X - bx, GROUND - by, 0, ROCK_SCALE * (0.85 + 0.15 * ruin), ruin);
    }

    // The steadying hand, gripped under the wrist until the kick tears it loose.
    const grip = smoothstep(gt(300), gt(800), q) * (1 - smoothstep(G_SHOT, G_SHOT + gt(40), q));
    kit.hand(lerp(-24, g.hx - 3, grip), lerp(12, g.hy + 10, grip));
    const shown = smoothstep(0, gt(150), q) * (1 - smoothstep(gt(6_900), gt(7_150), q));
    kit.front('p10GunHand', g.hx, g.hy, g.rot, GUN_SCALE, shown);

    // The light gathering at the fingertip, throbbing as it grows, light on its face.
    if (q > gt(950) && q < G_SHOT + gt(20)) {
      const size = (0.2 + 1.0 * charge) * (0.94 + 0.06 * Math.sin(e / 23)) * (1 + 0.1 * still);
      kit.front(flick ? 'p10GunOrbA' : 'p10GunOrbB', g.tipX + 1, g.tipY, 0, size, smoothstep(gt(950), gt(1_200), q));
      if (charge > 0.1 && still < 0.5 && kit.every(80)) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: 'gatherMote', life: 330, x: g.tipX + 28 * Math.cos(a), y: g.tipY + 28 * Math.sin(a), vx: -80 * Math.cos(a), vy: -80 * Math.sin(a), scale0: 0.9, scale1: 0.3 });
      }
      kit.tint('fxCyan', 0.06 + 0.16 * charge);
    }
    for (let i = 0; i < GUN_THROBS.length; i++) {
      const name = GUN_THROB_NAMES[i];
      const at = GUN_THROBS[i];
      if (name && at !== undefined && kit.once(name, at)) {
        kit.spawn({ kind: 'shockRing', life: 380, x: g.tipX + 1, y: g.tipY, scale0: 0.12 + 0.05 * i, scale1: 0.5 + 0.12 * i });
      }
    }
    // The held beat: a glint along the barrel.
    if (kit.once('glint', gt(4_150))) kit.spawn({ kind: 'glint', life: 320, x: g.tipX - 6, y: g.tipY - 5, scale0: 0.4, scale1: 1.5, spin: 160 });

    // The shot: an impact frame on the body, a flash off the fingertip, the yell.
    kit.flash(bell(q, G_SHOT - gt(10), G_SHOT, G_SHOT + gt(40), G_SHOT + gt(80)));
    const muzzle = bell(q, G_SHOT, G_SHOT + gt(20), G_SHOT + gt(80), G_SHOT + gt(200));
    if (muzzle > 0.01) kit.front('p10Muzzle', AIM_TIP_X + 2, AIM_TIP_Y, 0, 1.2 * muzzle, muzzle);
    if (kit.once('shot', G_SHOT)) {
      kit.jolt(4);
      kit.shout('バンッ!!', -10, -70, -8, 'fxCyan', 2.2, 1_300);
      // The ground gives under its feet as it is shoved back.
      for (let i = 0; i < 4; i++) {
        kit.spawn({ kind: 'pebble', life: 1_500, x: -18 + 12 * kit.random(), y: GROUND - 3 - by, vx: -50 - 70 * kit.random(), vy: -80 - 80 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: -300, scale0: 1.1, scale1: 1 });
      }
    }
    // The bolt: it bulges out of the fingertip, then tears across the ground to the boulder.
    if (q >= G_SHOT && q < G_HIT + gt(30)) {
      const u = span(q, G_SHOT, G_HIT);
      const fromX = AIM_TIP_X + 6;
      const headWorld = lerp(fromX, ROCK_X - 34, u * u * 0.5 + 0.5 * u);
      const headY = lerp(AIM_TIP_Y, -30, u);
      const grow = popOut(span(q, G_SHOT, G_SHOT + gt(90)));
      const tail = Math.min(1, (headWorld - fromX) / 110);
      kit.back('p10GroundGlowCyan', headWorld - 30 - bx, GROUND - by, 0, 1, 0.9, 1 + tail);
      if (tail > 0.02) kit.front('p10BoltTail', headWorld - bx, headY, 0, 0.9 * grow, 1, tail);
      kit.front(flick ? 'p10BoltA' : 'p10BoltB', headWorld - bx, headY, 0, 0.9 * grow * (1 + 0.05 * Math.sin(e / 18)), 1);
      if (kit.every(30)) {
        kit.spawn({ kind: 'dust', life: 600, x: headWorld - bx - 30 - 30 * kit.random(), y: GROUND - 4 - by, vx: 40, vy: -26, drag: 2, scale0: 1.2, scale1: 2.6 });
      }
      kit.tint('fxCyan', 0.3 * (1 - u));
    }

    // The hit: a white frame, then a burst of light where the boulder stood, rock thrown everywhere.
    if (q >= G_HIT && q < G_HIT + gt(55)) kit.front('p10WhiteFrame', 92 - bx, -24 - by, 0, 1, 1);
    const blast = q >= G_HIT + gt(55) ? 1 - smoothstep(G_HIT + gt(300), G_HIT + gt(1_100), q) : 0;
    if (blast > 0.01) {
      // Held still for a beat (the hit-stop), then it swells and burns away.
      const swell = 1 + 0.25 * smoothstep(G_HIT + gt(140), G_HIT + gt(700), q);
      kit.front('p10BlastBlue', ROCK_X - bx, -30 - by, (e / 8) % 360, 0.95 * swell * (0.4 + 0.6 * blast), Math.min(1, 1.6 * blast));
      kit.back('veilDark', 92 - bx, -24 - by, 0, 2.6, 0.35 * blast);
    }
    if (kit.once('hit', G_HIT)) {
      kit.jolt(9);
      kit.shout('ドォンッ', ROCK_X - 50 - bx, -110, 8, 'fxCyan', 2.4, 1_500);
      for (let i = 0; i < 12; i++) {
        const side = i % 3 === 0 ? -1 : 1;
        kit.spawn({ kind: i % 2 === 0 ? 'p01Chunk' : 'pebble', life: 1_900, x: ROCK_X - bx + 36 * (kit.random() - 0.5), y: -40 - by + 30 * kit.random(), vx: side * (side > 0 ? 50 + 150 * kit.random() : 30 + 60 * kit.random()), vy: -(120 + 170 * kit.random()), gravity: 560, floor: GROUND - by, bounce: 0.4, spin: side * (200 + 300 * kit.random()), scale0: 1 + 1.1 * kit.random(), scale1: 1 });
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        kit.spawn({ kind: 'p01Spark', life: 520, x: ROCK_X - bx, y: -30 - by, vx: 260 * Math.cos(a), vy: 260 * Math.sin(a), drag: 4, scale0: 1.6, scale1: 0.4, spin: 200 });
      }
    }
    // Smoke climbing off the stump.
    if (q > G_HIT + gt(300) && q < gt(5_600) && kit.every(120)) {
      kit.spawn({ kind: 'p10Smoke', life: 1_100, x: ROCK_X - bx - 20 + 40 * kit.random(), y: GROUND - 10 - by, vx: 6 * kit.flip(), vy: -34, scale0: 1, scale1: 2.4 });
    }

    // Smoke curling off the fingertip, and a puff of breath to cool it.
    if (q > G_MEDIUM && q < gt(6_550) && kit.every(160)) {
      kit.spawn({ kind: 'puff', life: 600, x: g.tipX, y: g.tipY - 2, vx: 3 * kit.flip(), vy: -16, scale0: 0.5, scale1: 1.2 });
    }
    if (kit.once('blow', gt(6_300))) {
      kit.spawn({ kind: 'puff', life: 500, x: 6, y: 9, vx: 12, vy: -24, scale0: 0.4, scale1: 0.9 });
      kit.letter('ふっ', -26, -34, -8);
    }

    return {
      mouth: sinceShot(q) > 0 && sinceShot(q) < 0.4 ? [0.8, 0.1] : blow > 0.1 ? [0.28 * blow, 0] : charge > 0.1 && q < G_SHOT ? [0.06, 0] : q > gt(6_800) && q < gt(7_100) ? [0.04, 0.5] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The constellation and the shooting-star punches.
// ═════════════════════════════════════════════════════════════════════════

const STAR_MS = 8_000;
const st = (ms: number): number => ms / STAR_MS;

/**
 * The stars of the winged-horse constellation, in body units, high over its
 * head: a great square, the neck and head running down to the right, two
 * forelegs reaching up to the right.
 */
const STAR_POINTS: readonly (readonly [number, number])[] = [
  [-40, -40], // 0: the square
  [10, -46], // 1
  [14, -4], // 2
  [-36, 0], // 3
  [38, 8], // 4: the neck
  [58, 4], // 5
  [80, 14], // 6: the nose
  [34, -62], // 7: a foreleg
  [56, -76], // 8
  [42, -38], // 9: the other
  [66, -44], // 10
];
const STARS: readonly (readonly [number, number])[] = STAR_POINTS.map(([x, y]) => [1.35 * x - 18, 1.35 * y - 82] as const);
/** The lines it traces, in order: the square, the neck and head, then each foreleg. */
const LINES: readonly (readonly [number, number])[] = [
  [3, 0],
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [4, 5],
  [5, 6],
  [1, 7],
  [7, 8],
  [1, 9],
  [9, 10],
];
const TRACE_FROM = st(1_000);
const TRACE_SEG = st(270);
const TRACE_TO = TRACE_FROM + TRACE_SEG * LINES.length;
const S_GATHER = st(4_400);
const S_HOLD = st(4_800);
const FLURRY = st(5_100);
const S_LAUNCH = st(6_000);
/** The close-up on the fists holds into the flurry; then a hard cut wide, hidden in an impact frame. */
const S_CUT = st(5_400);
/** When each star lights: the first time the tracing reaches it. Worked out once. */
const STAR_LIT: readonly number[] = (() => {
  const lit = STARS.map(() => 2);
  LINES.forEach(([a, b], i) => {
    lit[a] = Math.min(lit[a] ?? 2, TRACE_FROM + i * TRACE_SEG);
    lit[b] = Math.min(lit[b] ?? 2, TRACE_FROM + (i + 1) * TRACE_SEG);
  });
  return lit;
})();
const STAR_NAMES = STARS.map((_, i) => `star${i}`);
/** The fist the flurry comes from, drawn back, and the dummy far off across the ground. */
const FIST_X = 30;
const FIST_Y = -6;
/** The fist drawn back at its side before the flurry. */
const FIST_BACK_X = 30;
const FIST_BACK_Y = 8;
const SACK_X = 178;
const SACK_SCALE = 2.4;
/** The sack's centre: the dummy drawing stands on the ledge when drawn at y = 0. */
const SACK_Y = GROUND - 26.6 * SACK_SCALE;

const starAura = (q: number): number => smoothstep(st(100), st(800), q) * (1 - smoothstep(st(6_300), st(6_800), q));
const starTrace = (q: number): number => bell(q, TRACE_FROM - st(250), TRACE_FROM, TRACE_TO, TRACE_TO + st(200));
const starHold = (q: number): number => bell(q, S_GATHER, S_HOLD, FLURRY - st(30), FLURRY);
const starFlurry = (q: number): number => bell(q, FLURRY - st(20), FLURRY + st(30), S_LAUNCH, S_LAUNCH + st(200));
const starDud = (q: number): number => bell(q, st(7_000), st(7_150), st(7_700), st(7_950));

/** Where the tracing has got to on the sky, and where the tracing hand is, for this moment. */
const TRACE = { sx: 0, sy: 0, hx: 0, hy: 0 };
function traceAt(q: number): typeof TRACE {
  const t = clamp((q - TRACE_FROM) / TRACE_SEG, 0, LINES.length - 0.0001);
  const i = Math.floor(t);
  const u = smoothstep(0, 1, t - i);
  const line = LINES[i] ?? LINES[0]!;
  const a = STARS[line[0]] ?? STARS[0]!;
  const b = STARS[line[1]] ?? STARS[0]!;
  TRACE.sx = lerp(a[0], b[0], u);
  TRACE.sy = lerp(a[1], b[1], u);
  // The hand traces a small copy of the figure in the air before it, the sky copying it.
  TRACE.hx = 0.34 * TRACE.sx + 4;
  TRACE.hy = 0.34 * (TRACE.sy + 82) - 14;
  return TRACE;
}

/**
 * The shooting-star punches. Blue-white light stands up off it like flame. Its
 * hand sweeps through the air and, high in the sky behind it, a constellation
 * is traced line by line, each star lighting as the line reaches it: a winged
 * horse's great square, its neck and head, its forelegs. The figure blazes
 * complete; the stars stream down into its drawn-back fist; a held breath;
 * then a flurry of punches too fast to see, and dozens of shooting stars pour
 * across the ground and hammer a training dummy, until the last blow throws it
 * high into the air. When it stops, one last tiny star dribbles out of its
 * fist and drops at its feet.
 */
const constellationPunchFlurry: SuperpowerDef = {
  title: 'Constellation Punch Flurry',
  costume: { body: 'armour' },
  ms: STAR_MS,
  pose(p, { q, e, k }) {
    const aura = starAura(q);
    const trace = starTrace(q);
    const hold = starHold(q);
    const flurry = starFlurry(q);
    const dud = starDud(q);
    const t = traceAt(q);
    // The light rising: stretched tall, chin up.
    blend(p, fierce, Math.max(aura * 0.5, trace * 0.6, hold, flurry) * k);
    p.stretch += 0.05 * aura * (1 - flurry) * k;
    // Tracing: eyes on the line of light across the sky, the body swaying with the hand.
    p.gazeX = lerp(p.gazeX, clamp(t.sx / 70, -1, 1), trace * k);
    p.gazeY = lerp(p.gazeY, -0.85, trace * k);
    p.x += 0.14 * t.hx * trace * k;
    p.rot += 0.25 * t.hx * trace * k;
    // The held breath: low, still, eyes on the target, the fist drawn back.
    p.y += 2.4 * hold * k;
    p.rot -= 6 * hold * k;
    p.gazeX = lerp(p.gazeX, 0.95, Math.max(hold, flurry) * k);
    p.gazeY = lerp(p.gazeY, 0, Math.max(hold, flurry) * k);
    // The flurry: leaning in, shaking with it.
    p.rot += 9 * flurry * k;
    p.x += 4 * flurry * k + 1.1 * Math.sin(e / 15) * flurry * k;
    p.y += 0.7 * Math.sin(e / 11) * flurry * k;
    blend(p, wide, 0.3 * flurry * k);
    // The dud: round eyes on the little star at its feet.
    blend(p, round, dud * k);
    p.gazeX = lerp(p.gazeX, 0.5, dud * k);
    p.gazeY = lerp(p.gazeY, 0.85, dud * k);
    p.blush *= 1 - Math.max(hold, flurry) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const aura = starAura(q);
    const trace = starTrace(q);
    const hold = starHold(q);
    const flurry = starFlurry(q);
    const dud = starDud(q);
    const flip = Math.floor(e / 70) % 2 === 0 ? 1 : -1;

    // The shots: medium as the light rises, easing back to take in the sky as the tracing starts; a slow
    // push in on the fist as the stars stream down into it, held into the first of the flurry; a hard
    // cut wide across the ground inside an impact frame; a slow push back to a medium shot for the joke.
    if (q < S_GATHER - st(200)) {
      const up = smoothstep(st(400), st(1_200), q);
      kit.camera(zlerp(1.05, 0.6, up) * (1 - 0.07 * smoothstep(TRACE_FROM, S_GATHER, q)), 6 * up);
    } else if (q < S_CUT) {
      const push = smoothstep(S_GATHER - st(200), FLURRY, q);
      kit.camera(zlerp(0.56, 1.4, push), lerp(6, 18, push), 0, -3 * push);
    } else {
      const back = smoothstep(st(6_700), st(7_600), q);
      kit.camera(zlerp(0.5, 1.1, back), lerp(80, 8, back));
    }
    if (kit.once('cutWide', S_CUT)) kit.cut();
    kit.shake(0.8 * hold + 1.2 * flurry);

    // The world: the ground and the dummy far across it.
    const world = smoothstep(0, st(200), q) * (1 - smoothstep(st(7_700), st(8_000), q));
    kit.back('p10Ground', -bx, GROUND - by, 0, 1, world);
    const launchT = (q - S_LAUNCH) * (STAR_MS / 1000);
    if (launchT < 0) {
      const pummel = flurry > 0.2 ? 2.4 * Math.sin(e / 13) : 0;
      kit.back('sackDummy', SACK_X - bx + pummel, SACK_Y - by, pummel * 1.5, SACK_SCALE, world);
    } else {
      const f = tossAt(launchT, { x: SACK_X, y: SACK_Y, vx: 55, vy: -280, gravity: 620, floor: GROUND - 12, bounce: 0.35, grip: 0.6, spin: 520 });
      const fy = Math.min(f.y, GROUND - SACK_SCALE * reachBelow(f.rot, 25.6, 28.5, 15.6));
      kit.back('sackDummy', f.x - bx, fy - by, f.rot, SACK_SCALE, world);
      if (f.bounces >= 1 && kit.once('thud', S_LAUNCH + st(400))) {
        kit.jolt(4);
        kit.spawn({ kind: 'dust', life: 700, x: f.x - bx, y: GROUND - 4 - by, vx: 30, vy: -14, scale0: 1.6, scale1: 3 });
        kit.letter('ドサッ', f.x - bx - 10, -40, 8);
      }
    }

    // The light rising off it.
    if (aura > 0.01) {
      kit.back('p10Cosmos', 0, 0, 0, (1 + 0.05 * Math.sin(e / 90) + 0.12 * hold + 0.15 * flurry) * (0.6 + 0.4 * aura), 0.9 * aura, flip);
      kit.tint('fxCyan', 0.08 * aura + 0.14 * hold + 0.12 * flurry);
      if (aura > 0.5 && kit.every(110)) {
        kit.spawn({ kind: 'p01Speck', life: 700, x: -28 + 56 * kit.random(), y: 20 - 20 * kit.random(), vy: -70 - 40 * kit.random(), scale0: 0.9, scale1: 0.3 });
      }
    }

    // The constellation: faint points first, a line of light drawn across the sky with a bright
    // head, each star lighting as the line reaches it. Then the stars stream down into the fist.
    const sky = smoothstep(TRACE_FROM - st(300), TRACE_FROM, q) * (1 - smoothstep(S_GATHER + st(250), S_HOLD, q));
    const gather = smoothstep(S_GATHER, S_HOLD, q);
    if (sky > 0.01) {
      const flare = bell(q, TRACE_TO, TRACE_TO + st(80), TRACE_TO + st(200), S_GATHER);
      kit.back('p10SkyGlow', STARS[1]![0] + 10, STARS[1]![1] + 20, 0, 1 + 0.2 * flare, (0.25 + 0.6 * flare) * sky);
      for (let i = 0; i < LINES.length; i++) {
        const line = LINES[i];
        if (!line) continue;
        const a = STARS[line[0]];
        const b = STARS[line[1]];
        if (!a || !b) continue;
        const grow = smoothstep(0, 1, (q - TRACE_FROM - i * TRACE_SEG) / TRACE_SEG);
        if (grow <= 0.01) continue;
        const ax = a[0];
        const ay = a[1];
        const bxs = b[0];
        const bys = b[1];
        const len = Math.hypot(bxs - ax, bys - ay) * grow;
        if (gather < 0.5) kit.front('p10StarLine', ax - bx, ay - by, Math.atan2(bys - ay, bxs - ax) / RAD, 1 + 0.5 * flare, sky * (1 - 2 * gather), Math.max(0.01, len / 10));
      }
      for (let i = 0; i < STARS.length; i++) {
        const s = STARS[i];
        const at = STAR_LIT[i] ?? 2;
        if (!s) continue;
        const x = lerp(s[0], FIST_BACK_X, gather * gather) - bx;
        const y = lerp(s[1], FIST_BACK_Y, gather * gather) - by;
        if (q < at) kit.front('p10StarDim', x, y, 0, 1.3, sky);
        else {
          const pop = popOut((q - at) / st(200));
          const twinkle = 1 + 0.14 * Math.sin(e / 70 + i * 1.7);
          kit.front('p10Star', x, y, (e / 12 + i * 20) % 90, (0.5 + 0.9 * pop) * twinkle * (1 + 0.4 * flare), sky);
        }
        const name = STAR_NAMES[i];
        if (name && kit.once(name, at)) kit.spawn({ kind: 'glint', life: 380, x: s[0] - bx, y: s[1] - by, scale0: 0.6, scale1: 2, spin: 200 });
      }
      if (trace > 0.3 && q < TRACE_TO) {
        const t = traceAt(q);
        kit.front('p10TraceHead', t.sx - bx, t.sy - by, (e / 3) % 360, 1.1, trace);
      }
    }
    if (kit.once('complete', TRACE_TO + st(60))) {
      kit.spawn({ kind: 'shockRing', life: 620, x: STARS[1]![0] - bx, y: STARS[1]![1] + 20 - by, scale0: 0.6, scale1: 3.6 });
      kit.shout('キィィン', -90, -150, -8, 'fxCyan', 2, 1_300);
    }

    // The hands: one tracing the figure in the air, the other held out to balance; then a fist drawn
    // back; then the flurry; then one fist out, the dud.
    if (q < S_GATHER) {
      const t = traceAt(q);
      kit.hand(lerp(22, t.hx, trace), lerp(12, t.hy, trace));
      kit.hand(lerp(-24, -30, trace), lerp(12, -4 + 0.1 * t.hy, trace));
    } else if (q < FLURRY) {
      const back = smoothstep(S_GATHER, S_HOLD, q);
      kit.hand(lerp(-30, -28, back), lerp(-4, 2, back));
      kit.front('p10PunchFist', lerp(22, FIST_BACK_X, back), lerp(4, FIST_BACK_Y, back), -12 * back, 1.3, 1);
    } else if (q < S_LAUNCH + st(250)) {
      // Two fists pumping, out of step, each jab to a different height, with afterimages fanned out.
      for (let n = 0; n < 2; n++) {
        const tt = e + n * 38;
        const beat = Math.floor(tt / 76);
        const ext = Math.sin(Math.PI * ((tt % 76) / 76));
        // Each fist pulls back only to the cheek's edge, never across the eyes.
        const y = FIST_Y + 2 + 10 * Math.sin(beat * 2.7 + n);
        kit.front('p10PunchFist', lerp(24, FIST_X + 10, ext * flurry), lerp(8, y, flurry), 0, 1.3, 1);
      }
      for (let j = 0; j < 5; j++) {
        if ((Math.floor(e / 45) + j * 2) % 3 === 0) continue;
        kit.front('p10FistBlur', FIST_X + 18 - 2 * Math.abs(j - 2), FIST_Y + 9 * (j - 2), 8 * (j - 2), 1.1, 0.75 * flurry);
      }
    } else {
      kit.front('p10PunchFist', 24, 8, -20 * smoothstep(st(7_000), st(7_150), q), 1.3, 1 - smoothstep(st(7_700), st(7_950), q));
      kit.hand(-22, 12);
    }

    // The stars stream down into the fist.
    if (q > S_GATHER && q < S_HOLD && kit.every(40)) {
      const s = STARS[Math.floor(kit.random() * STARS.length)] ?? STARS[0]!;
      const ang = Math.atan2(FIST_BACK_Y - s[1], FIST_BACK_X - s[0]);
      kit.spawn({ kind: 'p10Meteor', life: 260, x: s[0] - bx, y: s[1] - by, vx: 420 * Math.cos(ang), vy: 420 * Math.sin(ang), rot0: ang / RAD, scale0: 0.9, scale1: 0.5 });
    }

    // The flurry: shooting stars pour from the fist across the ground and strike all over the dummy.
    if (flurry > 0.3 && q < S_LAUNCH && kit.every(22)) {
      for (let n = 0; n < 3; n++) {
        const tx = SACK_X - 12 + 30 * (kit.random() - 0.5);
        const ty = SACK_Y + 70 * (kit.random() - 0.5);
        // They leave from just ahead of the fists and stretch out as they fly, so no tail crosses its face.
        const fx = FIST_X + 22;
        const fy = FIST_Y + 16 * (kit.random() - 0.5);
        const ang = Math.atan2(ty - fy, tx - fx);
        const dist = Math.hypot(tx - fx, ty - fy);
        const speed = 720 + 160 * kit.random();
        kit.spawn({ kind: 'p10Meteor', life: (1000 * dist) / speed + 60, x: fx, y: fy, vx: speed * Math.cos(ang), vy: speed * Math.sin(ang), rot0: ang / RAD, scale0: 0.45, scale1: 1.7 });
      }
      kit.spawn({ kind: 'p10StarHit', life: 160, x: SACK_X - bx - 8 + 22 * (kit.random() - 0.5), y: SACK_Y - by + 46 * (kit.random() - 0.5), scale0: 0.8, scale1: 1.6, rot0: 45 * kit.random() });
    }
    if (flurry > 0.3 && q < S_LAUNCH) kit.back('p10GroundGlowCyan', 100 - bx, GROUND - by, 0, 1, 0.7 * flurry, 1.4);
    if (kit.once('yell', FLURRY)) {
      kit.jolt(3);
      kit.shout('はあああっ!', 14, -80, -8, 'fxCyan', 1.8, 1_500);
    }
    kit.flash(bell(q, FLURRY - st(10), FLURRY, FLURRY + st(30), FLURRY + st(70)));
    // The cut wide: an impact frame as the shooting stars start hammering home.
    if (q >= S_CUT && q < S_CUT + st(40)) kit.front('p10WhiteFrame', 80 - bx, -30 - by, 0, 1, 0.85);
    kit.flash(bell(q, S_CUT - st(10), S_CUT, S_CUT + st(40), S_CUT + st(80)));
    if (kit.once('pound', S_CUT)) {
      kit.jolt(3);
      kit.shout('ドドドドドッ', SACK_X - 60, -96, 8, 'paper', 1.9, 1_100);
    }
    // The last blow: the dummy is thrown high.
    if (kit.once('launch', S_LAUNCH)) {
      kit.jolt(6);
      kit.spawn({ kind: 'shockRing', life: 480, x: SACK_X - 10 - bx, y: SACK_Y - by, scale0: 0.5, scale1: 2.4 });
      for (let n = 0; n < 6; n++) {
        kit.spawn({ kind: 'p08StrawBit', life: 2_000, x: SACK_X - bx, y: SACK_Y - by, vx: 40 + 120 * kit.random(), vy: -160 - 140 * kit.random(), gravity: 500, floor: GROUND - by, bounce: 0.3, spin: 400 * kit.flip(), scale0: 1.4, scale1: 1.2 });
      }
    }

    // The dud: one last tiny star dribbles out of the fist and drops at its feet.
    if (q > st(7_100) && q < st(7_900)) {
      const dropT = (q - st(7_100)) * (STAR_MS / 1000);
      const f = tossAt(dropT, { x: 36, y: 6, vx: 14, vy: -40, gravity: 300, floor: GROUND - 2, bounce: 0.3, spin: 200 });
      // A tiny star, not a streak: it shrinks away as it goes out.
      const out = 1 - smoothstep(st(7_650), st(7_900), q);
      kit.front('p10Star', f.x, f.y, f.rot, 0.42 * (0.4 + 0.6 * out), out);
    }
    if (kit.once('plop', st(7_420))) kit.letter('ぽてっ', 44, 4, 10);
    if (kit.once('sweat', st(7_500))) kit.sweat();

    return {
      mouth: flurry > 0.05 ? [0.55 + 0.25 * Math.abs(Math.sin(kit.e / 60)), 0.1] : dud > 0.3 ? [0.2, 0] : hold > 0.3 ? [0.04, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The hundred jabs and the delayed result.
// ═════════════════════════════════════════════════════════════════════════

const JAB_MS = 8_400;
const jt = (ms: number): number => ms / JAB_MS;
/** The boulder, at arm's length, half again as tall as the avatar. */
const BOULDER_X = 86;
const BOULDER_SCALE = 1.3;
const J_TWO = jt(1_200);
const JABS = jt(1_800);
const FINISH = jt(4_000);
const J_AWAY = jt(4_250);
const J_POINTS = jt(6_000);
const CRACKS = [jt(6_250), jt(6_400), jt(6_550)] as const;
const BURST = jt(6_700);
const J_MEDIUM = jt(7_300);
const BONK = jt(7_750);
/** The points struck, on the boulder's own frame, in the order they light up again before it goes. */
const POINTS: readonly (readonly [number, number])[] = [
  [-14, -30],
  [6, -40],
  [18, -18],
  [-4, -14],
  [-24, -14],
  [12, -48],
  [24, -32],
];
const POINT_NAMES = POINTS.map((_, i) => `point${i}`);
/** The battle cry, one burst of syllables after another, louder each time. */
const CRY = [jt(1_850), jt(2_250), jt(2_650), jt(3_050), jt(3_450)] as const;
const CRY_NAMES = ['cry0', 'cry1', 'cry2', 'cry3', 'cry4'] as const;

const jabCrack = (q: number): number => bell(q, jt(100), jt(300), jt(1_000), jt(1_250));
const jabGuard = (q: number): number => bell(q, jt(1_100), jt(1_400), JABS, JABS + jt(40));
const jabFlurry = (q: number): number => bell(q, JABS, JABS + jt(60), FINISH - jt(60), FINISH);
const jabFinish = (q: number): number => bell(q, FINISH - jt(60), FINISH, FINISH + jt(120), J_AWAY);
const jabWalk = (q: number): number => smoothstep(J_AWAY, jt(4_900), q);
const jabCalm = (q: number): number => smoothstep(J_AWAY - jt(50), J_AWAY + jt(150), q) * (1 - smoothstep(jt(8_150), jt(8_400), q));
const jabBonk = (q: number): number => bell(q, BONK, BONK + jt(40), BONK + jt(250), BONK + jt(450));

/** Where a struck point is, from the body, for this moment. */
const pointX = (px: number, bx: number): number => BOULDER_X + BOULDER_SCALE * px - bx;
const pointY = (py: number, by: number): number => GROUND + BOULDER_SCALE * py - by;

/**
 * The hundred jabs. Close on its hands: it cracks its knuckles. A great
 * boulder stands at arm's length; it settles into a guard and lets go: fists in
 * a fan of blurs too fast to count, a rising yell of rapid syllables, every
 * blow leaving a point of light on the rock, then one last sharp strike. The
 * rock stands there, untouched. It turns its back, eyes shut, and walks calmly
 * away. Silence; a long beat. Then the struck points light up again one by
 * one, cracks race between them with light leaking through, and the boulder
 * bursts apart from inside. It never looks back. A last pebble drops out of
 * the sky onto its head; it keeps its cool, mostly.
 */
const hundredJabFlurry: SuperpowerDef = {
  title: 'Hundred Jab Flurry',
  costume: { body: 'leatherJacket' },
  ms: JAB_MS,
  pose(p, { q, e, k }) {
    const crack = jabCrack(q);
    const guard = jabGuard(q);
    const flurry = jabFlurry(q);
    const finish = jabFinish(q);
    const walk = jabWalk(q);
    const calm = jabCalm(q);
    const bonk = jabBonk(q);
    // Knuckles cracked, a hard look down at them.
    blend(p, fierce, Math.max(crack * 0.8, guard, flurry, finish) * k);
    p.gazeY = lerp(p.gazeY, 0.6, crack * k);
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(guard, flurry, finish) * k);
    p.y += 1.8 * guard * k;
    // The blur of jabs: shaking, leaning in; the last strike a lunge.
    p.x += (5 + 1.4 * Math.sin(e / 13)) * flurry * k;
    p.rot += (6 + 2 * Math.sin(e / 40)) * flurry * k;
    p.rot += 12 * finish * k;
    p.x += 9 * finish * k;
    blend(p, wide, 0.4 * finish * k);
    // Turned away, eyes shut, walking calmly off to the left, a little bob in every step.
    p.x -= 38 * walk * k;
    const stepping = walk > 0.02 && walk < 0.98 ? 1 : 0;
    p.y -= 1.6 * Math.abs(Math.sin(e / 110)) * stepping * k;
    blend(p, asleep, calm * (1 - bonk) * k);
    p.gazeX = lerp(p.gazeX, -0.9, calm * k);
    p.rot -= 3 * calm * k;
    // The pebble on the head: a jolt, one eye squeezed, then cool again.
    p.y += 2.4 * bonk * k;
    p.stretch -= 0.08 * bonk * k;
    blend(p, squeeze, 0.7 * bonk * k);
    p.blush *= 1 - Math.max(flurry, calm) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const crack = jabCrack(q);
    const guard = jabGuard(q);
    const flurry = jabFlurry(q);
    const finish = jabFinish(q);
    const walk = jabWalk(q);
    const rx = BOULDER_X - bx;

    // The shots: close on the knuckles; a two-shot with the boulder; tilted and shaking for the
    // flurry; wide while it walks away and the long beat passes and the rock goes; medium for the pebble.
    // Each change of framing is eased over at least half a second; the last is a gentle push, late.
    if (q < JABS) {
      const out = smoothstep(J_TWO - jt(150), JABS - jt(50), q);
      kit.camera(zlerp(1.4, 0.82, out), lerp(4, 40, out));
    } else if (q < FINISH + jt(120)) kit.camera(lerp(0.9, 1.0, smoothstep(JABS, FINISH, q)), lerp(40, 32, smoothstep(JABS, JABS + jt(300), q)), 0, 6);
    else {
      const late = smoothstep(J_MEDIUM - jt(100), J_MEDIUM + jt(500), q);
      kit.camera(zlerp(lerp(0.7, 0.62, smoothstep(J_AWAY, BURST, q)), 0.95, late), lerp(26, -30, late));
    }
    kit.shake(1.1 * flurry);

    // The world: the ground, and the boulder (shaking under the blows, bulging before it goes).
    const world = smoothstep(0, jt(200), q) * (1 - smoothstep(jt(8_100), jt(8_400), q));
    kit.back('p10Ground', -bx, GROUND - by, 0, 1, world);
    const tremble = smoothstep(J_POINTS, BURST, q);
    const shake = 0.9 * Math.sin(e / 14) * (flurry + finish) + 1.6 * Math.sin(e / 9) * tremble;
    const bulge = 1 + 0.06 * tremble * (0.5 + 0.5 * Math.sin(e / 30));
    if (q < BURST) {
      kit.back('p10Rock', rx + shake, GROUND - by, 0, BOULDER_SCALE * bulge, world);
      const stage = q >= CRACKS[2] ? 'p10CrackC' : q >= CRACKS[1] ? 'p10CrackB' : q >= CRACKS[0] ? 'p10CrackA' : null;
      if (stage) kit.back(stage, rx + shake, GROUND - by, 0, BOULDER_SCALE * bulge, 1);
      // The struck points: lit as each blow lands, fading as it walks off, lighting again one by one.
      for (let i = 0; i < POINTS.length; i++) {
        const pt = POINTS[i];
        if (!pt) continue;
        const struck = smoothstep(JABS + jt(250 * i), JABS + jt(250 * i + 60), q) * (1 - smoothstep(FINISH + jt(300), J_AWAY + jt(600), q));
        const again = smoothstep(J_POINTS + jt(30 * i), J_POINTS + jt(30 * i + 60), q);
        const lit = Math.max(struck, again);
        if (lit > 0.01) kit.back('p10Point', rx + shake + BOULDER_SCALE * bulge * pt[0], GROUND - by + BOULDER_SCALE * bulge * pt[1], 0, (1 + 0.6 * again) * (0.9 + 0.1 * Math.sin(e / 50 + i)), lit);
        const name = POINT_NAMES[i];
        if (name && kit.once(name, J_POINTS + jt(30 * i))) kit.spawn({ kind: 'glint', life: 300, x: pointX(pt[0], bx), y: pointY(pt[1], by), scale0: 0.5, scale1: 1.3, spin: 200 });
      }
    } else {
      kit.back('p10Rubble', rx, GROUND - by, 0, 1.4, world);
    }

    // Knuckles cracked: one fist pressed into the other palm in front of it, popping.
    if (crack > 0.01) {
      const pop = Math.max(bell(q, jt(450), jt(480), jt(520), jt(600)), bell(q, jt(800), jt(830), jt(870), jt(950)));
      kit.front('p10PunchFist', lerp(24, 3, crack), lerp(12, 15, crack), -90 * crack + 10 * pop, 1.25, 1);
      kit.hand(lerp(-24, -6, crack), lerp(12, 15 - 2 * pop, crack));
    }
    if (kit.once('knuckle0', jt(460))) kit.letter('ポキッ', -26, -6, -10);
    if (kit.once('knuckle1', jt(810))) kit.letter('ポキポキ', 12, -4, 10);
    // The guard: fists up.
    if (guard > 0.02) {
      kit.front('p10PunchFist', lerp(5, 24, guard), lerp(15, -6, guard), 0, 1.25, guard);
      kit.hand(lerp(-5, 14, guard), lerp(15, 8, guard));
    }
    // The blur of jabs: two solid fists pumping, a fan of blurs to every height of the rock's face.
    if (flurry > 0.02) {
      for (let n = 0; n < 2; n++) {
        const t = e + n * 40;
        const beat = Math.floor(t / 80);
        const ext = Math.sin(Math.PI * ((t % 80) / 80));
        kit.front('p10PunchFist', 26 + 16 * ext, -10 + 12 * Math.sin(beat * 2.3 + n * 1.3), 0, 1.25, 1);
      }
      // A fan of fists, too many to count, spread from the shoulder to every height of the rock's face,
      // all of it out past the cheek so the eyes stay clear.
      for (let j = 0; j < 9; j++) {
        if ((Math.floor(e / 40) + j) % 3 === 0) continue;
        const a = (-50 + 11 * j) * RAD;
        const reach = 30 + 5 * Math.sin(e / 23 + j * 2.1);
        kit.front('p10FistBlur', 20 + reach * Math.cos(a), -6 + reach * Math.sin(a), a / RAD, 1.05, (0.55 + 0.35 * ((j * 7) % 3) / 2) * flurry);
      }
      if (kit.every(45)) {
        kit.spawn({ kind: 'p01Spark', life: 260, x: rx - 50 + 6 * kit.random(), y: -30 + 36 * kit.random(), vx: -160 * kit.random(), vy: -80 + 160 * kit.random(), drag: 4, scale0: 1.2, scale1: 0.4, rot0: 360 * kit.random() });
      }
      if (kit.every(130)) kit.spawn({ kind: 'pebble', life: 1_200, x: rx - 46, y: -20 + 30 * kit.random(), vx: -20 - 30 * kit.random(), vy: -40 - 50 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1, scale1: 0.9 });
    }
    for (let i = 0; i < CRY.length; i++) {
      const at = CRY[i];
      const name = CRY_NAMES[i];
      if (at !== undefined && name && kit.once(name, at)) {
        const left = i % 2 === 0;
        kit.shout(i === CRY.length - 1 ? 'アタタタタタタッ' : 'アタタタタ', left ? 6 : 34, -58 - 7 * i, left ? -10 : 6, 'paper', 1.1 + 0.12 * i, 750);
      }
    }
    // The last strike: a lunge, an impact frame, a held instant.
    if (finish > 0.02) kit.front('p10PunchFist', lerp(18, 32, finish), -12, 0, 1.5, 1);
    kit.flash(bell(q, FINISH - jt(10), FINISH, FINISH + jt(50), FINISH + jt(90)));
    if (kit.once('finish', FINISH)) {
      kit.jolt(4);
      kit.shout('ホワタァッ!!', 22, -92, -8, 'fxGold', 2.1, 1_400);
      kit.spawn({ kind: 'shockRing', life: 420, x: rx - 48, y: -12, scale0: 0.3, scale1: 1.4 });
    }

    // Walking away: hands at its sides, feet stepping.
    if (walk > 0.01 && q < jt(8_200)) {
      const stepping = walk < 0.98 ? 1 : 0;
      kit.hand(-23, 13 + 1.2 * Math.sin(e / 110) * stepping);
      kit.hand(23, 13 - 1.2 * Math.sin(e / 110) * stepping);
      if (stepping) {
        kit.front('foot', -7 - 6 * Math.max(0, Math.sin(e / 110)), 25.5, 0, 1.1, 1);
        kit.front('foot', 7 - 6 * Math.max(0, -Math.sin(e / 110)), 25.5, 0, 1.1, 1);
      }
    }
    // The long beat: silence, one leaf drifting between them.
    if (kit.once('silence', jt(5_000))) kit.shout('シーン…', -10, -70, -6, 'paper', 1.4, 1_400);
    if (kit.once('leaf', jt(4_900))) {
      kit.spawn({ kind: 'leafBit', life: 2_400, x: rx - 30, y: -80, vx: -30, vy: 22, wobble: 9, wobbleRate: 3, scale0: 1.6, scale1: 1.4, spin: 120 });
    }

    // Then the cracks, and the boulder bursts apart from inside.
    if (kit.once('crackA', CRACKS[0])) kit.letter('ピキッ', rx - 30, -70, 8);
    if (kit.once('crackC', CRACKS[2])) kit.letter('ビキビキッ', rx + 6, -76, -6);
    if (q >= BURST && q < BURST + jt(50)) kit.front('p10WhiteFrame', 26 - bx, -22 - by, 0, 1, 1);
    const glare = q >= BURST + jt(50) ? 1 - smoothstep(BURST + jt(100), BURST + jt(600), q) : 0;
    if (glare > 0.01) kit.front('haloGold', rx, -30 - by, 0, 1.3 * (0.6 + 0.4 * glare), 0.45 * glare);
    if (kit.once('burst', BURST)) {
      kit.jolt(8);
      kit.shout('ドガァッ', rx - 40, -100, 6, 'fxGold', 2.2, 1_400);
      for (let n = 0; n < 16; n++) {
        const side = n % 4 === 0 ? -1 : 1;
        kit.spawn({ kind: n % 2 === 0 ? 'p01Chunk' : 'pebble', life: 2_800, x: rx + 50 * (kit.random() - 0.5), y: -50 - by + 60 * kit.random(), vx: side > 0 ? 40 + 150 * kit.random() : -20 - 50 * kit.random(), vy: -(100 + 220 * kit.random()), gravity: 560, floor: GROUND - by, bounce: 0.4, spin: side * (200 + 300 * kit.random()), scale0: 1.2 + 1.3 * kit.random(), scale1: 1.1 });
      }
      for (let n = 0; n < 7; n++) {
        kit.spawn({ kind: 'p10Smoke', life: 1_700, x: rx + 70 * (kit.random() - 0.5), y: GROUND - 14 - by - 30 * kit.random(), vx: 40 * (kit.random() - 0.5), vy: -16 - 10 * kit.random(), scale0: 1.4, scale1: 3 });
      }
    }

    // The pebble that was thrown highest comes down on its head.
    if (q > BONK - jt(500) && q < BONK + jt(600)) {
      const t = (q - (BONK - jt(500))) * (JAB_MS / 1000);
      const f = tossAt(t, { x: 4, y: -150, vx: 0, vy: 0, gravity: 1_200 });
      const after = q > BONK ? tossAt((q - BONK) * (JAB_MS / 1000), { x: 4, y: -28, vx: 50, vy: -120, gravity: 600, floor: GROUND - 3, bounce: 0.4, spin: 400 }) : f;
      kit.front('p01Chunk', after.x, after.y, after.rot, 1.4, 1 - smoothstep(BONK + jt(450), BONK + jt(600), q));
    }
    if (kit.once('bonk', BONK)) {
      kit.letter('コツン', 18, -48, 10);
      kit.spawn({ kind: 'dizzyStar', life: 500, x: 0, y: -30, vy: -20, scale0: 0.9, scale1: 0.6, spin: 200 });
    }
    if (kit.once('sweat', BONK + jt(300))) kit.sweat();

    const yell = flurry > 0.05 || finish > 0.2;
    return {
      mouth: yell ? [0.7 + 0.25 * Math.abs(Math.sin(e / 45)), 0.1] : crack > 0.4 ? [0.04, 0.3] : jabBonk(q) > 0.3 ? [0.12, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The black crescent off the cleaver.
// ═════════════════════════════════════════════════════════════════════════

const CLEAVE_MS = 7_600;
const ct = (ms: number): number => ms / CLEAVE_MS;
const C_RAISED = ct(1_100);
const SWING = ct(3_900);
/** The swing takes 120 ms. */
const SWUNG = ct(4_020);
/** The crescent takes half a second to cross to the spire. */
const C_HIT = ct(4_520);
const C_MEDIUM = ct(5_900);
/** The hard cut wide, inside the swing's impact frame, as the crescent leaves the blade. */
const C_CUT = SWUNG + ct(30);
const CLEAVER_SCALE = 0.85;
/** The spire far off across the ground. */
const CRAG_X = 205;
const CRAG_SCALE = 1.05;
/** How far (degrees) the halves of the spire lean apart once cut, by seconds since the hit: they tip, thud and wedge. */
const cragLean = (t: number): number => (t <= 0.1 ? 0 : 26 * Math.min(1, ((t - 0.1) / 0.55) ** 2) - (t > 0.65 ? 2.5 * Math.max(0, springAt(t - 0.65, 3, 6)) : 0));

const clvRaise = (q: number): number => smoothstep(ct(250), C_RAISED, q);
const clvGather = (q: number): number => smoothstep(ct(1_200), ct(3_400), q) * (1 - smoothstep(SWUNG, SWUNG + ct(120), q));
const clvHeld = (q: number): number => bell(q, ct(800), ct(1_300), SWING - ct(30), SWING);
const clvSwing = (q: number): number => smoothstep(SWING, SWUNG, q);
const clvHoist = (q: number): number => smoothstep(C_MEDIUM + ct(100), C_MEDIUM + ct(350), q);
const clvTip = (q: number): number => bell(q, ct(6_300), ct(6_450), ct(7_000), ct(7_400));

/** Where the blade's root is, which way the blade points (degrees) and whether it is behind the body, for this moment. */
const CLEAVE = { x: 0, y: 0, rot: 0, behind: false };
function cleaverAt(q: number): typeof CLEAVE {
  const raise = clvRaise(q);
  const swing = clvSwing(q);
  const hoist = clvHoist(q);
  // On its back, then hauled up overhead, then swung down to the ground ahead, then up onto the shoulder.
  let x = lerp(10, 6, raise);
  // Raised high enough that the grip and both hands sit clear above its head.
  let y = lerp(-6, -50, raise);
  let rot = lerp(130, 262, raise);
  x = lerp(x, 34, swing);
  y = lerp(y, 6, swing);
  rot = lerp(rot, 384, swing);
  x = lerp(x, -6, hoist);
  y = lerp(y, -26, hoist);
  rot = lerp(rot, 192, hoist);
  CLEAVE.x = x;
  CLEAVE.y = y;
  CLEAVE.rot = rot;
  CLEAVE.behind = raise < 0.4 || hoist > 0.5;
  return CLEAVE;
}

/**
 * The black crescent. It hauls a cleaver of a sword, longer than itself, off
 * its back and up overhead, the white cloth on its grip streaming. Black power
 * rimmed in red stands up off it and coats the blade while the ground rumbles
 * and the sky darkens. A held beat; then one downward swing, and a crescent of
 * black power taller than the avatar tears away across the ground, ripping a
 * gash behind it, and cuts a spire of rock far off clean down the middle; the
 * two halves lean apart and fall. Then it heaves the cleaver onto its
 * shoulder, and the weight of it tips it over backwards; it totters and only
 * just keeps its feet.
 */
const blackPowerCrescentSlash: SuperpowerDef = {
  title: 'Black Power Crescent Slash',
  costume: { body: 'kimono' },
  ms: CLEAVE_MS,
  pose(p, { q, e, k }) {
    const raise = clvRaise(q) * (1 - clvSwing(q));
    const held = clvHeld(q);
    const swing = bell(q, SWING, SWING + ct(40), SWUNG + ct(80), SWUNG + ct(300));
    const gather = clvGather(q);
    const tip = clvTip(q);
    const t = (q - SWUNG) * (CLEAVE_MS / 1000);
    // Hauled overhead: stretched tall, leaning back, fierce, eyes up the blade then on the target.
    blend(p, fierce, Math.max(raise * 0.8, held, swing) * k);
    p.stretch += 0.08 * raise * k;
    p.rot -= 7 * raise * k;
    p.gazeX = lerp(p.gazeX, 0.8, held * k);
    p.gazeY = lerp(p.gazeY, -0.2, held * k);
    // The power gathering: trembling harder and harder.
    p.x += (0.3 + 1.1 * gather) * Math.sin(e / 23) * held * k;
    // The swing: down and forward, squashed by it, then a spring back up.
    p.rot += 18 * swing * k;
    p.stretch -= 0.14 * swing * k;
    p.x += 8 * swing * k;
    if (t > 0) p.y += 3 * springAt(t, 2.4, 5) * (1 - smoothstep(C_MEDIUM - ct(200), C_MEDIUM, q)) * k;
    p.gazeX = lerp(p.gazeX, 1, swing * k);
    // Hoisted to the shoulder, the weight tips it backwards: a totter.
    p.rot -= (20 + 9 * Math.sin(e / 70)) * tip * k;
    p.x -= 6 * tip * k;
    blend(p, round, tip * k);
    p.gazeY = lerp(p.gazeY, -0.5, tip * k);
    p.blush *= 1 - Math.max(held, swing) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const c = cleaverAt(q);
    const gather = clvGather(q);
    const held = clvHeld(q);
    const flick = Math.floor(e / 60) % 2 === 0;
    const away = 1 - smoothstep(ct(7_200), ct(7_550), q);
    // The cleaver is put away (shrinking off its shoulder) before the end, so no blade is left hanging.
    const stow = 1 - smoothstep(ct(6_950), ct(7_300), q);
    const there = smoothstep(0, ct(120), q) * stow;
    const bladeScale = CLEAVER_SCALE * (0.6 + 0.4 * stow);

    // The shots: medium as it draws; looking up at the raised blade while the power gathers, pushing
    // in, held through the swing; a hard cut wide inside the swing's impact frame, to follow the
    // crescent across; a slow push back to a medium shot for the totter.
    if (q < C_RAISED - ct(200)) kit.camera(1.05, 4);
    else if (q < C_CUT) kit.camera(lerp(0.92, 1.12, smoothstep(C_RAISED, SWING, q)), 10, 0, -4);
    else {
      const back = smoothstep(ct(5_700), ct(6_700), q);
      kit.camera(zlerp(0.42, 1.0, back), lerp(104, -2, back));
    }
    if (kit.once('cutWide', C_CUT)) kit.cut();
    kit.shake(1.1 * gather * held);

    // The world: the ground, the far spire, the sky darkening while the power gathers.
    const world = smoothstep(0, ct(200), q) * away;
    kit.back('p10Ground', -bx, GROUND - by, 0, 1, world);
    if (gather > 0.01) kit.back('veilDark', 40 - bx, -30 - by, 0, 2.4, 0.6 * gather);
    const hitT = (q - C_HIT) * (CLEAVE_MS / 1000);
    if (hitT < 0) kit.back('p10Crag', CRAG_X - bx, GROUND - by, 0, CRAG_SCALE, world);
    else {
      // Cut down the middle: each half pivots on its outer foot and falls away from the other.
      const lean = cragLean(hitT) * RAD;
      const lx = -30 * CRAG_SCALE;
      const rxx = 32 * CRAG_SCALE;
      kit.back('p10CragL', CRAG_X + lx - lx * Math.cos(-lean) - bx, GROUND - lx * Math.sin(-lean) - by, -lean / RAD, CRAG_SCALE, world);
      kit.back('p10CragR', CRAG_X + rxx - rxx * Math.cos(lean) - bx, GROUND - rxx * Math.sin(lean) - by, lean / RAD, CRAG_SCALE, world);
      if (kit.once('fallen', C_HIT + ct(650))) {
        kit.jolt(5);
        kit.letter('ズズゥン', CRAG_X - 40 - bx, -60, 6);
        for (let n = 0; n < 8; n++) {
          const side = n % 2 === 0 ? -1 : 1;
          kit.spawn({ kind: 'dust', life: 900, x: CRAG_X + side * (60 + 60 * kit.random()) - bx, y: GROUND - 4 - by, vx: side * 40, vy: -18, drag: 2, scale0: 1.6, scale1: 3.2 });
        }
      }
    }

    // The power: black flame rimmed in red standing up off it, wisps rising, the blade coated.
    if (gather > 0.01) {
      kit.back('p10DarkAura', 0, 0, 0, (0.7 + 0.5 * gather) * (1 + 0.05 * Math.sin(e / 80)), 0.9 * gather, flick ? 1 : -1);
      kit.tint('fxBlack', 0.14 * gather);
      if (gather > 0.4 && kit.every(160)) {
        kit.spawn({ kind: 'pebble', life: 1_100, x: -50 + 100 * kit.random(), y: GROUND - 2 - by, vy: -24 - 20 * kit.random(), scale0: 0.9 + 0.6 * kit.random(), scale1: 0.6, spin: 160 * kit.flip() });
      }
    }
    if (gather > 0.01 && !c.behind) {
      const dark = flick ? 'p10BladeDarkA' : 'p10BladeDarkB';
      kit.front(dark, c.x, c.y, c.rot, CLEAVER_SCALE * (1 + 0.05 * gather), gather);
    }
    // The cloth off the grip's end, trailing and whipping round with the swing.
    const ux = Math.cos(c.rot * RAD);
    const uy = Math.sin(c.rot * RAD);
    const endX = c.x - 17 * CLEAVER_SCALE * ux;
    const endY = c.y - 17 * CLEAVER_SCALE * uy;
    const whip = -70 * bell(q, SWING, SWUNG, SWUNG + ct(150), SWUNG + ct(600));
    const clothRot = 100 + 14 * Math.sin(e / 160) + whip + 0.3 * (c.rot - 262);
    const cloth = Math.floor(e / 140) % 2 === 0 ? 'p10ClothA' : 'p10ClothB';
    // The cloth always hangs behind it, never across its face.
    kit.back(cloth, endX, endY, clothRot, 0.9, there);
    if (c.behind) kit.back('p10Cleaver', c.x, c.y, c.rot, bladeScale, there);
    else kit.front('p10Cleaver', c.x, c.y, c.rot, bladeScale, there);
    // Hands on the grip: one to draw it, both overhead and through the swing, one to steady it on the
    // shoulder. While the blade is in front, the hands are drawn over the grip, wrapped round it.
    const reach = smoothstep(ct(80), ct(300), q) * stow;
    if (reach > 0.02) {
      const ax = lerp(24, c.x - 4 * ux, reach);
      const ay = lerp(12, c.y - 4 * uy, reach);
      const both = smoothstep(ct(600), ct(1_000), q) * stow;
      const bx2 = lerp(-24, c.x - 11 * ux, both);
      const by2 = lerp(12, c.y - 11 * uy, both);
      if (c.behind) {
        kit.hand(ax, ay);
        kit.hand(bx2, by2);
      } else {
        kit.front('hand', ax, ay, c.rot - 270, 1.15, 1);
        kit.front('hand', bx2, by2, c.rot - 270, 1.15, 1);
      }
    }
    if (kit.once('rumble', ct(2_000))) kit.shout('ゴゴゴゴ', -64, -80, -8, 'fxRed', 1.5, 1_600);

    // The swing: a black trail edged in red, an impact frame on the body, the yell.
    const trail = bell(q, SWING, SWING + ct(60), SWUNG + ct(60), SWUNG + ct(260));
    if (trail > 0.01) kit.front('p10SwingTrail', 6, -2, 0, 1, trail);
    kit.flash(bell(q, SWUNG - ct(10), SWUNG, SWUNG + ct(40), SWUNG + ct(80)));
    if (kit.once('cleave', SWUNG)) {
      kit.jolt(5);
      kit.shout('うおおおっ!', -40, -110, -8, 'fxRed', 2.4, 1_500);
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'dust', life: 700, x: 40 + 10 * n, y: GROUND - 4, vx: 30 + 20 * n, vy: -20, drag: 2, scale0: 1.4, scale1: 2.8 });
    }

    // The crescent tears away across the ground, a gash running behind it.
    const fly = span(q, SWUNG, C_HIT);
    const frontX = lerp(50, CRAG_X - 30, fly * (0.6 + 0.4 * fly));
    if (q >= SWUNG && q < C_HIT + ct(60)) {
      const s = 1 + 0.15 * fly;
      kit.front('p10Crescent', frontX - 38 * s - bx, GROUND - by, 0, s, 1);
      kit.back('veilDark', frontX - 40 - bx, -40 - by, 0, 0.8, 0.4);
      if (kit.every(35)) {
        const kind = kit.random() < 0.5 ? 'pebble' : 'p01Chunk';
        kit.spawn({ kind, life: 1_300, x: frontX - 50 - bx - 10 * kit.random(), y: GROUND - 3 - by, vx: 30 + 60 * kit.random(), vy: -150 - 120 * kit.random(), gravity: 560, floor: GROUND - by, bounce: 0.4, spin: 360 * kit.flip(), scale0: 1.2 + 0.6 * kit.random(), scale1: 1 });
        kit.spawn({ kind: 'dust', life: 700, x: frontX - 60 - bx, y: GROUND - 4 - by, vx: 30, vy: -16, drag: 2, scale0: 1.4, scale1: 2.8 });
      }
    }
    const scar = smoothstep(SWUNG, SWUNG + ct(40), q) * away;
    if (scar > 0.01) {
      const head = q < C_HIT ? frontX - 40 : CRAG_X - 30;
      kit.back('p10Trench', 44 - bx, GROUND - by, 0, 1, scar, Math.max(0.05, (head - 44) / 60));
    }

    // The strike: a white frame, a burst of black power rimmed in red, the spire cut in two.
    if (q >= C_HIT && q < C_HIT + ct(50)) kit.front('p10WhiteFrame', 98 - bx, -40 - by, 0, 1, 1);
    const blast = q >= C_HIT + ct(50) ? 1 - smoothstep(C_HIT + ct(200), C_HIT + ct(900), q) : 0;
    if (blast > 0.01) kit.front('p10DarkBlast', CRAG_X - bx, -50 - by, 0, 1.1 * (0.5 + 0.5 * blast), Math.min(1, 1.5 * blast));
    if (kit.once('hit', C_HIT)) {
      kit.jolt(9);
      kit.shout('ズバァンッ', CRAG_X - 60 - bx, -150, 8, 'fxRed', 2.4, 1_400);
      for (let n = 0; n < 10; n++) {
        const side = n % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: n % 3 === 0 ? 'p01Chunk' : 'pebble', life: 2_400, x: CRAG_X - bx, y: -60 - by + 80 * kit.random(), vx: side * (40 + 140 * kit.random()), vy: -(80 + 200 * kit.random()), gravity: 560, floor: GROUND - by, bounce: 0.4, spin: side * 300, scale0: 1.2 + kit.random(), scale1: 1 });
      }
    }

    // The totter.
    if (kit.once('whoa', ct(6_350))) kit.letter('おっとっと', 22, -44, 10);
    if (kit.once('sweat', ct(6_600))) kit.sweat();

    return {
      mouth: q > SWING - ct(20) && q < SWUNG + ct(400) ? [0.9, 0.15] : clvTip(q) > 0.3 ? [0.35, 0] : held > 0.5 ? [0.1, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The sword's final release.
// ═════════════════════════════════════════════════════════════════════════

const RELEASE_MS = 8_400;
const rt = (ms: number): number => ms / RELEASE_MS;
const RELEASE = rt(2_600);
const CLEAR = rt(4_300);
const BLINK = rt(5_700);
/** It is gone for about 120 ms. */
const BACK = rt(5_820);
const TRIP = rt(6_750);
const R_SPENT = rt(7_500);
/** Where the cleaver is held out, level, at arm's length: the blade's root. */
const HOLD_X = 30;
const HOLD_Y = -4;
/** The leaf, drifting down off to its right. */
const LEAF_X = 62;

const relLevel = (q: number): number => smoothstep(rt(150), rt(700), q) * (1 - smoothstep(RELEASE, RELEASE + rt(60), q));
const relStill = (q: number): number => bell(q, rt(600), rt(900), RELEASE - rt(30), RELEASE);
const relHidden = (q: number): number => smoothstep(RELEASE + rt(40), RELEASE + rt(250), q) * (1 - smoothstep(CLEAR, CLEAR + rt(60), q));
const relChanged = (q: number): number => smoothstep(CLEAR, CLEAR + rt(60), q) * (1 - smoothstep(R_SPENT, R_SPENT + rt(150), q));
const relGone = (q: number): number => (q >= BLINK && q < BACK ? 1 : 0);
const relTrip = (q: number): number => bell(q, TRIP, TRIP + rt(90), rt(7_300), rt(7_600));

/**
 * The final release. It holds the cleaver of a sword straight out before it
 * at arm's length, level, the other hand gripping its wrist, utterly still,
 * the wind rising and the cloth on the grip snapping. Then a whirlwind of dust
 * and power bursts up from where it stands, far up out of the picture, and
 * swallows it. A burst from inside blows the dust apart in rings, and it
 * stands changed: a long ragged black coat lined in red, its hem trailing on
 * the ground, a slim black blade held low, calm half-lidded eyes. A leaf
 * drifts down to its right. It moves once, too fast to see, and is back where
 * it was, the blade now held out: a thin cut hangs in the air, and the leaf
 * falls in two halves. Pleased, it steps forward, treads on the hem of the
 * too-long coat and falls flat on its face.
 */
const bladeUnleashingTransformation: SuperpowerDef = {
  title: 'Blade Unleashing Transformation',
  ms: RELEASE_MS,
  pose(p, { q, e, k }) {
    const level = relLevel(q);
    const still = relStill(q);
    const hidden = relHidden(q);
    const changed = relChanged(q);
    const trip = relTrip(q);
    const step = smoothstep(rt(6_450), TRIP, q) * (1 - smoothstep(rt(7_300), rt(8_000), q));
    // Arm out, utterly still and fierce, eyes down the blade; at the last instant they snap wide.
    blend(p, fierce, Math.max(level, still) * k);
    blend(p, wide, 0.5 * bell(q, RELEASE - rt(200), RELEASE - rt(120), RELEASE, RELEASE + rt(40)) * k);
    p.gazeX = lerp(p.gazeX, 0.7, level * k);
    p.y += 1.2 * still * k;
    // Inside the whirlwind: straining.
    blend(p, squeeze, hidden * k);
    p.x += 0.8 * Math.sin(e / 19) * hidden * k;
    // Changed: calm, half-lidded, stretched a little taller, eyes low.
    const calm = changed * (1 - trip);
    blend(p, fierce, 0.5 * calm * k);
    blend(p, halfLid, calm * k);
    p.gazeX = lerp(p.gazeX, 0.35, calm * k);
    p.gazeY = lerp(p.gazeY, 0.15, calm * k);
    p.stretch += 0.05 * calm * k;
    // Back from the blink: a lurch as it stops dead.
    const tb = (q - BACK) * (RELEASE_MS / 1000);
    if (tb > 0) p.rot += 7 * springAt(tb, 2.6, 6) * (1 - trip) * k;
    // A step forward, onto the hem, and flat on its face.
    p.x += 8 * step * k;
    p.rot += 78 * trip * k;
    p.y += 9 * trip * k;
    p.stretch -= 0.22 * trip * k;
    blend(p, squeeze, trip * k);
    const up = bell(q, rt(7_400), rt(7_600), rt(8_000), rt(8_350));
    blend(p, sad, up * k);
    p.gazeY = lerp(p.gazeY, 0.4, up * k);
    p.blush += 0.7 * up * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const level = relLevel(q);
    const still = relStill(q);
    const hidden = relHidden(q);
    const changed = relChanged(q);
    const gone = relGone(q);
    const trip = relTrip(q);
    const flick = Math.floor(e / 60) % 2 === 0;

    // The shots: on the held-out blade, pushing in slowly; a hard cut wide inside the release's flash
    // for the whirlwind; a hard cut back inside the white-out as the dust is blown apart, to a medium
    // shot for the reveal and the leaf; the same for the fall.
    if (q < RELEASE) {
      const push = smoothstep(rt(500), RELEASE, q);
      kit.camera(zlerp(1.08, 1.3, push), lerp(16, 30, push), 0, -2 * still);
    } else if (q < CLEAR) kit.camera(0.5, 10);
    else kit.camera(lerp(1.1, 1.18, smoothstep(CLEAR, BLINK, q)), 22);
    if (kit.once('cutWide', RELEASE)) kit.cut();
    if (kit.once('cutBack', CLEAR)) kit.cut();
    kit.shake(0.5 * still + 1.6 * hidden);

    // The world: the ground.
    const world = smoothstep(0, rt(200), q) * (1 - smoothstep(rt(8_100), rt(8_400), q));
    kit.back('p10Ground', -bx, GROUND - by, 0, 1, world);

    // The cleaver held straight out, the other hand on the wrist, the cloth snapping in the wind.
    const out = smoothstep(0, rt(150), q) * (1 - smoothstep(RELEASE, RELEASE + rt(60), q));
    if (out > 0.01) {
      const gx = lerp(22, HOLD_X, level);
      const gy = lerp(12, HOLD_Y, level);
      const rot = lerp(70, 0, level);
      const ux = Math.cos(rot * RAD);
      const uy = Math.sin(rot * RAD);
      const endX = gx - 17 * CLEAVER_SCALE * ux;
      const endY = gy - 17 * CLEAVER_SCALE * uy;
      kit.back(Math.floor(e / 90) % 2 === 0 ? 'p10ClothA' : 'p10ClothB', endX, endY, lerp(100, 170 + 10 * Math.sin(e / 70), still), 0.9, out);
      kit.front('p10Cleaver', gx, gy, rot, CLEAVER_SCALE, out);
      kit.hand(gx - 5 * ux, gy - 5 * uy);
      kit.hand(lerp(-24, gx - 16 * ux - 2, level), lerp(12, gy - 16 * uy + 3, level));
    }
    // The wind rising: dust streaming along the ground.
    if (still > 0.3 && kit.every(90)) {
      kit.spawn({ kind: 'dust', life: 800, x: 60 + 20 * kit.random(), y: GROUND - 4 - by - 6 * kit.random(), vx: -110, vy: -8, scale0: 1, scale1: 2.2 });
    }
    if (kit.once('hush', rt(1_700))) kit.letter('……', -28, -38, -6);

    // The release: a whirlwind of dust and power bursts up and swallows it.
    kit.flash(bell(q, RELEASE - rt(10), RELEASE, RELEASE + rt(50), RELEASE + rt(90)));
    if (kit.once('release', RELEASE)) {
      kit.jolt(8);
      kit.shout('ゴオオオオッ', -120, -150, -8, 'paper', 2.6, 1_700);
    }
    const storm = smoothstep(RELEASE, RELEASE + rt(150), q) * (1 - smoothstep(CLEAR, CLEAR + rt(60), q));
    if (storm > 0.01) {
      const rise = smoothstep(RELEASE, RELEASE + rt(250), q);
      kit.back('veilDark', 0, -80 - by, 0, 2.4, 0.5 * storm);
      kit.back(flick ? 'p10HurricaneA' : 'p10HurricaneB', -bx, GROUND - by, 0, (0.5 + 0.5 * rise) * storm, storm, 1 + 0.08 * Math.sin(e / 50));
      kit.front('p10DustBall', 0, 6, (e / 6) % 360, 1.5 + 0.06 * Math.sin(e / 70), hidden);
      if (q < CLEAR - rt(300) && kit.every(50)) {
        const side = kit.flip();
        kit.spawn({ kind: kit.random() < 0.5 ? 'pebble' : 'p01Chunk', life: 1_400, x: side * (40 + 20 * kit.random()), y: GROUND - 6 - by, vx: -side * 30, vy: -220 - 120 * kit.random(), wobble: 26, wobbleRate: 4, scale0: 1 + kit.random(), scale1: 0.6, spin: 400 * side });
        kit.spawn({ kind: 'dust', life: 900, x: side * (60 + 40 * kit.random()), y: GROUND - 4 - by, vx: side * 80, vy: -14, drag: 1.5, scale0: 1.6, scale1: 3.4 });
      }
    }

    // The dust blown apart in rings: a burst of light, rings racing out, gone.
    if (q >= CLEAR && q < CLEAR + rt(40)) kit.front('p10WhiteFrame', 22 - bx, -12 - by, 0, 1, 1);
    for (let i = 0; i < 3; i++) {
      if (kit.once(`ring${i}`, CLEAR + rt(70 * i))) {
        kit.spawn({ kind: 'p10DustRing', life: 460 + 100 * i, x: 0, y: 4 - 6 * i, scale0: 0.6 + 0.15 * i, scale1: 1.8 + 0.3 * i });
      }
    }
    if (kit.once('clear', CLEAR)) {
      kit.jolt(5);
      for (let n = 0; n < 6; n++) {
        const a = (n / 6) * Math.PI * 2 + 0.3;
        kit.spawn({ kind: 'dust', life: 500, x: 30 * Math.cos(a), y: 24 * Math.sin(a), vx: 200 * Math.cos(a), vy: 140 * Math.sin(a), drag: 3, scale0: 1.6, scale1: 2.2 });
      }
    }
    // Inside the dust it is barely there.
    kit.fade(1 - Math.max(0.8 * hidden, gone));

    // Changed: the long coat, the slim black blade held low; after the blink, held out ahead.
    const shown = changed * (1 - gone);
    if (shown > 0.01) {
      const tc = (q - CLEAR) * (RELEASE_MS / 1000);
      const tb = (q - BACK) * (RELEASE_MS / 1000);
      const billow = 0.1 * springAt(tc, 1.4, 2.5) + (tb > 0 ? 0.12 * springAt(tb, 2, 3) : 0);
      kit.back('p10Coat', 0, 0, 0.5 * kit.body.rot, 1, shown, 1 + billow + 0.02 * Math.sin(e / 110));
      const swung = smoothstep(BACK - rt(2), BACK, q);
      // Held low, but the tip never dips through the ground.
      const hx = lerp(24, 28, swung);
      const hy = lerp(8, 0, swung);
      kit.front('p10BlackBlade', hx, hy, Math.min(12, lerp(12, -8, swung) + 0.8 * kit.body.rot * trip), 1.05, shown * (1 - smoothstep(rt(7_300), rt(7_500), q)));
      kit.hand(hx - 2, hy);
    }
    // The blink: an afterimage left behind shrinking away, streaks to the right, a cut in the air.
    // The afterimage keeps the coat's colours and shrinks away rather than fading through grey.
    const ghost = bell(q, BLINK, BLINK + rt(10), BLINK + rt(30), BLINK + rt(160));
    if (ghost > 0.01) {
      const size = 0.55 + 0.45 * ghost;
      kit.back('p10Coat', 0, 26 - 26 * size, 0, size, Math.min(1, 1.5 * ghost));
      kit.front('p10Ghost', 0, 26 - 26 * size, 0, size, Math.min(1, 1.5 * ghost));
    }
    if (kit.once('blink', BLINK)) {
      kit.letter('シュンッ', -40, -40, -8);
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'dashLine', life: 200, x: 20 + 10 * n, y: -22 + 11 * n, vx: 500, scale0: 1.4, scale1: 0.6 });
    }
    kit.front('p10ThinSlash', LEAF_X - bx, -30 - by, -16, 1.3, bell(q, BLINK + rt(50), BLINK + rt(60), BACK + rt(300), BACK + rt(600)));

    // The leaf: drifting down, then in two halves.
    const leafIn = smoothstep(CLEAR + rt(200), CLEAR + rt(500), q);
    if (leafIn > 0.01 && q < rt(7_000)) {
      const lx = LEAF_X - bx + 6 * Math.sin(e / 260);
      const cut = BLINK + rt(60);
      if (q < cut) {
        const ly = lerp(-80, -30, span(q, CLEAR + rt(200), cut)) - by;
        kit.front('p10Leaf', lx, ly, 25 * Math.sin(e / 200), 1.5, leafIn);
      } else {
        const t = (q - cut) * (RELEASE_MS / 1000);
        const fade = 1 - smoothstep(rt(6_700), rt(7_000), q);
        kit.front('p10LeafHalfL', lx - 9 * t, -30 - by + 30 * t + 10 * t * t, -50 * t, 1.5, fade);
        kit.front('p10LeafHalfR', lx + 9 * t, -30 - by + 24 * t + 14 * t * t, 46 * t, 1.5, fade);
      }
    }
    if (kit.once('drift', BACK + rt(250))) kit.letter('ハラリ', LEAF_X - 30, -66, 8);

    // The trip.
    if (kit.once('trip', TRIP + rt(80))) {
      kit.jolt(3);
      kit.shout('ずてっ', 30, -36, 12, 'paper', 1.6, 1_000);
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'dust', life: 650, x: -10 + 40 * kit.random(), y: GROUND - 3, vx: -40 + 80 * kit.random(), vy: -14, drag: 2, scale0: 1.4, scale1: 2.8 });
    }
    if (trip > 0.5 && kit.once('stars', rt(6_950))) kit.spawn({ kind: 'dizzyStar', life: 900, x: 24, y: -20, vy: -12, scale0: 1.2, scale1: 0.8, spin: 200 });
    // The coat goes in a puff when it gets up.
    if (kit.once('poof', R_SPENT)) {
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'p10Smoke', life: 650, x: -40 + 20 * n, y: 14 + 8 * kit.random(), vy: -18, scale0: 0.45, scale1: 1.1 });
    }
    if (kit.once('sweat', rt(7_650))) kit.sweat();

    return { mouth: trip > 0.3 ? [0.3, 0] : hidden > 0.3 ? [0.5, 0.1] : null, head: null };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The great red sphere.
// ═════════════════════════════════════════════════════════════════════════

const BLAST_MS = 8_600;
const bt = (ms: number): number => ms / BLAST_MS;
const B_OPEN = bt(3_800);
const FIRE = bt(4_400);
/** The beam takes 150 ms to cross to the hill. */
const STRIKE = bt(4_550);
const B_MEDIUM = bt(6_300);
/** The hard cut wide, inside the flash as the beam leaves the palms. */
const B_CUT = FIRE + bt(30);
/** The hill, far off across the ground. */
const HILL_X = 212;
/** The murmured chant, one phrase after another. */
const CHANT_AT = [bt(800), bt(1_250), bt(1_700), bt(2_150), bt(2_600), bt(3_050), bt(3_450)] as const;
const CHANT_NAMES = ['chant0', 'chant1', 'chant2', 'chant3', 'chant4', 'chant5', 'chant6'] as const;
/** Where the sphere is held: between the palms before its chest. */
const ORB_X = 30;
const ORB_Y = -2;

const blastSet = (q: number): number => smoothstep(bt(100), bt(600), q);
const blastChant = (q: number): number => bell(q, bt(500), bt(800), B_OPEN - bt(100), B_OPEN);
const blastGrow = (q: number): number => smoothstep(bt(700), B_OPEN, q);
const blastHold = (q: number): number => bell(q, B_OPEN, B_OPEN + bt(100), FIRE - bt(30), FIRE);
const blastFire = (q: number): number => bell(q, FIRE - bt(30), FIRE, bt(5_300), bt(5_700));
const blastProud = (q: number): number => bell(q, B_MEDIUM, B_MEDIUM + bt(200), bt(7_100), bt(7_300));
const blastPale = (q: number): number => bell(q, bt(7_250), bt(7_550), bt(8_250), bt(8_550));

/**
 * The great red sphere. Feet planted, palms held apart before its chest, eyes
 * shut, it murmurs a long chant while the sky darkens and motes of red light
 * stream in between its palms and swell into a sphere. Its eyes snap open; a
 * held breath; then both hands thrust and the sphere pours out as a red beam
 * onto a hill far off across the ground. A white frame, then a dome of
 * red-orange light far bigger than the hill swells up where it stood, the sky
 * burns red and a ring of blast races back along the ground and buffets it. As
 * the light dies the hill is gone, a smoking hollow in its place. It throws up
 * a V for victory; then it goes pale and deflates, out of magic.
 */
const giantRedSphereBlast: SuperpowerDef = {
  title: 'Giant Red Sphere Blast',
  costume: { body: 'robe' },
  ms: BLAST_MS,
  pose(p, { q, e, k }) {
    const chant = blastChant(q);
    const hold = blastHold(q);
    const fire = blastFire(q);
    const proud = blastProud(q);
    const pale = blastPale(q);
    // Chanting: eyes shut, swaying a little, low and planted.
    blend(p, asleep, chant * k);
    p.rot += 2.4 * Math.sin(e / 420) * chant * k;
    p.y += 1.6 * chant * k;
    // Eyes snap open: the held breath.
    blend(p, fierce, Math.max(hold, fire) * k);
    blend(p, wide, 0.4 * bell(q, B_OPEN, B_OPEN + bt(40), B_OPEN + bt(150), B_OPEN + bt(300)) * k);
    p.gazeX = lerp(p.gazeX, 0.95, Math.max(hold, fire) * k);
    p.x += 0.8 * Math.sin(e / 19) * hold * k;
    // The thrust: leaning into it, shaking with the beam.
    p.rot += 9 * fire * k;
    p.x += (4 + 0.9 * Math.sin(e / 14)) * fire * k;
    // The blast comes back along the ground: it is buffeted and squints.
    const tb = (q - bt(5_050)) * (BLAST_MS / 1000);
    if (tb > 0 && q < B_MEDIUM) {
      p.x -= 5 * Math.max(0, springAt(tb, 2.4, 4)) * k;
      blend(p, squeeze, 0.6 * Math.max(0, springAt(tb, 1.2, 3)) * k);
    }
    // Proud: chest out, eyes shut in a smile.
    blend(p, happy, proud * k);
    p.rot -= 7 * proud * k;
    p.stretch += 0.06 * proud * k;
    // Out of magic: drooping, sinking.
    blend(p, sad, pale * k);
    blend(p, halfLid, 0.6 * pale * k);
    p.stretch -= 0.16 * pale * k;
    p.pear += 0.3 * pale * k;
    p.y += 4 * pale * k;
    p.blush *= 1 - Math.max(chant, fire, pale) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const set = blastSet(q);
    const chant = blastChant(q);
    const grow = blastGrow(q);
    const hold = blastHold(q);
    const fire = blastFire(q);
    const proud = blastProud(q);
    const pale = blastPale(q);
    const hx = HILL_X - bx;
    const flick = Math.floor(e / 60) % 2 === 0;

    // The shots: medium, pushing in slowly through the chant; close on its face and the sphere when its
    // eyes open; cut wide for the beam and the blast; medium for the V and the slump.
    // The close-up holds until the beam is out of the palms; the cut wide is hidden in its flash; the
    // way back to a medium shot is a slow push.
    if (q < B_OPEN) kit.camera(zlerp(1.0, 1.3, smoothstep(bt(600), B_OPEN, q)), lerp(4, 16, smoothstep(bt(600), B_OPEN, q)));
    else if (q < B_CUT) kit.camera(1.55, 18, 0, -3);
    else {
      const back = smoothstep(bt(6_000), bt(7_000), q);
      kit.camera(zlerp(0.45, 1.05, back), lerp(98, 0, back));
    }
    if (kit.once('cutWide', B_CUT)) kit.cut();
    kit.shake(0.6 * grow * chant + 0.8 * hold + 1.2 * fire);

    // The world: the ground, the sky darkening through the chant, the hill far off.
    const world = smoothstep(0, bt(200), q) * (1 - smoothstep(bt(8_300), bt(8_600), q));
    kit.back('p10Ground', -bx, GROUND - by, 0, 1, world);
    const dusk = smoothstep(bt(700), B_OPEN, q) * (1 - smoothstep(bt(5_600), B_MEDIUM, q));
    if (dusk > 0.01) kit.back('veilDark', 60 - bx, -40 - by, 0, 3, 0.7 * dusk);
    if (q < STRIKE + bt(150)) kit.back('p10Hill', hx, GROUND - by, 0, 1, world);
    else kit.back('p10HillGone', hx, GROUND - by, 0, 1, world);

    // The sphere between the palms: a speck, swelling through the chant, flaring when the eyes open.
    const drain = smoothstep(FIRE, FIRE + bt(150), q);
    const size = (0.12 + 0.75 * grow + 0.12 * hold) * (1 + 0.06 * Math.sin(e / 30) * (1 + 2 * hold)) * (1 - drain);
    if (size > 0.01 && q > bt(700)) kit.front(flick ? 'p10RedOrbA' : 'p10RedOrbB', ORB_X, ORB_Y, (e / 10) % 360, size, smoothstep(bt(700), bt(900), q));
    // The hands: set before the chest either side of the sphere, palms facing; thrust; then a V; then hanging.
    const half = Math.max(9, 19 * size + 3);
    const thrust = smoothstep(FIRE - bt(30), FIRE + bt(40), q) * (1 - smoothstep(bt(5_600), bt(6_000), q));
    let lx = lerp(-24, ORB_X - half, set);
    let ly = lerp(12, ORB_Y + 1, set);
    let rx = lerp(24, ORB_X + half, set);
    let ry = lerp(12, ORB_Y - 1, set);
    lx = lerp(lx, 36, thrust);
    ly = lerp(ly, -9, thrust);
    rx = lerp(rx, 38, thrust);
    ry = lerp(ry, 4, thrust);
    const after = smoothstep(bt(6_000), B_MEDIUM, q);
    lx = lerp(lx, -24, after) - 3 * pale;
    ly = lerp(ly, 12, after) + 6 * pale;
    rx = lerp(rx, 24, after) + 3 * pale;
    ry = lerp(ry, 12, after) + 6 * pale;
    kit.hand(lx, ly);
    if (proud > 0.02) kit.front('p10VSign', lerp(rx, 30, proud), lerp(ry, -22, proud), lerp(0, 12, proud), 1.3, proud);
    else kit.hand(rx, ry);

    // Red motes streaming in to the sphere, dust stirring at its feet.
    if (q > bt(800) && q < B_OPEN && kit.every(70)) {
      const a = kit.random() * Math.PI * 2;
      const r = 44 + 30 * kit.random();
      kit.spawn({ kind: 'p10RedMote', life: 420, x: ORB_X + r * Math.cos(a), y: ORB_Y + r * Math.sin(a), vx: -r * 2.3 * Math.cos(a), vy: -r * 2.3 * Math.sin(a), scale0: 1.2, scale1: 0.4 });
    }
    if (chant > 0.5 && kit.every(260)) kit.spawn({ kind: 'dust', life: 800, x: -36 + 72 * kit.random(), y: GROUND - 3 - by, vx: 20 * kit.flip(), vy: -14, scale0: 1, scale1: 2.2 });
    for (let i = 0; i < CHANT_AT.length; i++) {
      const at = CHANT_AT[i];
      const name = CHANT_NAMES[i];
      if (at !== undefined && name && kit.once(name, at)) {
        const left = i % 2 === 0;
        kit.shout(i === CHANT_AT.length - 1 ? 'ぶつぶつぶつ…' : 'ぶつぶつ…', left ? -52 : -30, left ? -40 - 2 * i : -52 - i, left ? -8 : 6, 'paper', 0.9, 900);
      }
    }
    const glow = 0.08 * chant * grow + 0.2 * hold + 0.24 * fire;
    if (glow > 0.01 && pale < 0.3) kit.tint('fxRed', glow);
    if (kit.once('open', B_OPEN)) kit.spawn({ kind: 'shockRing', life: 360, x: ORB_X, y: ORB_Y, scale0: 0.3, scale1: 1.2 });

    // The release: the beam from the palms to the hill, roaring.
    const beamOn = q >= FIRE && q < bt(5_500);
    if (beamOn) {
      const reach = span(q, FIRE, STRIKE);
      const fromX = 42;
      const fromY = -2;
      const tx = hx;
      const ty = GROUND - 16 - by;
      const len = Math.hypot(tx - fromX, ty - fromY) * reach;
      const thick = (1 - smoothstep(bt(5_200), bt(5_500), q)) * (1.8 + 0.15 * Math.sin(e / 20));
      kit.front('p10RedBeam', fromX, fromY, Math.atan2(ty - fromY, tx - fromX) / RAD, thick, 1, Math.max(0.01, len / 10));
      kit.front(flick ? 'p10RedOrbA' : 'p10RedOrbB', fromX, fromY, 0, 0.5 * thick, 1);
    }
    if (kit.once('fire', FIRE)) {
      kit.jolt(4);
      kit.shout('はあっ!!', -30, -90, -8, 'fxRed', 2.4, 1_000);
    }
    kit.flash(bell(q, FIRE - bt(10), FIRE, FIRE + bt(40), FIRE + bt(80)));

    // The strike: a white frame, a black frame with the dome cut in white, then the dome swells.
    if (q >= STRIKE && q < STRIKE + bt(50)) kit.front('p10WhiteFrame', 98 - bx, -50 - by, 0, 1, 1);
    else if (q >= STRIKE + bt(50) && q < STRIKE + bt(100)) {
      kit.front('p10BlackFrame', 98 - bx, -50 - by, 0, 1, 1);
      kit.front('p10DomeCut', hx, GROUND - by, 0, 1, 1);
    }
    const dome = q >= STRIKE + bt(100) ? smoothstep(STRIKE + bt(100), STRIKE + bt(500), q) * (1 - smoothstep(bt(5_600), bt(6_200), q)) : 0;
    if (dome > 0.01) {
      const swell = popOut(span(q, STRIKE + bt(100), STRIKE + bt(500)));
      kit.back('p10SkyRed', hx - 40, -60 - by, 0, 1.4, 0.9 * dome);
      kit.front('p10Dome', hx, GROUND - by, 0, (0.35 + 0.65 * swell) * (1 + 0.03 * Math.sin(e / 35)), Math.min(1, 1.6 * dome));
    }
    if (kit.once('strike', STRIKE)) {
      kit.jolt(10);
      kit.shout('ドゴォォン!!', hx - 90, -190, 8, 'fxRed', 2.8, 1_600);
      for (let n = 0; n < 10; n++) {
        kit.spawn({ kind: n % 2 === 0 ? 'p01Chunk' : 'pebble', life: 2_200, x: hx - 30 + 60 * kit.random(), y: GROUND - 20 - by, vx: -160 + 320 * kit.random(), vy: -200 - 180 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1.4 + kit.random(), scale1: 1.2 });
      }
    }
    for (let i = 0; i < 2; i++) {
      if (kit.once(`ring${i}`, STRIKE + bt(120 + 220 * i))) kit.spawn({ kind: 'p10BlastRing', life: 1_000, x: hx, y: GROUND - 1 - by, scale0: 0.6, scale1: 6.5 - i });
    }
    // The blast rolls back across the ground to it.
    if (kit.once('gust', bt(5_050))) {
      kit.letter('ゴォッ', -40, -50, -8);
      for (let n = 0; n < 6; n++) kit.spawn({ kind: 'dust', life: 700, x: 20 + 20 * n, y: GROUND - 4 - by, vx: -140, vy: -16, drag: 2, scale0: 1.6, scale1: 3 });
    }
    // Smoke climbing off the hollow where the hill was.
    if (q > bt(5_300) && q < bt(6_600) && kit.every(110)) {
      kit.spawn({ kind: 'p10Smoke', life: 1_500, x: hx - 40 + 80 * kit.random(), y: GROUND - 10 - by, vx: 6 * kit.flip(), vy: -40, scale0: 1.6, scale1: 4 });
    }

    // Proud, then out of magic.
    if (kit.once('proud', B_MEDIUM + bt(150))) kit.letter('ふふん', -44, -38, -8);
    if (pale > 0.01) kit.tint('fxWhite', 0.32 * pale);
    kit.grow(1 - 0.14 * pale);
    if (kit.once('drained', bt(7_600))) kit.letter('へなへな…', -48, -32, -8);
    if (kit.once('puff', bt(7_700))) kit.spawn({ kind: 'steam', life: 900, x: 0, y: -28, vy: -18, scale0: 1, scale1: 1.6 });

    return {
      mouth:
        fire > 0.05
          ? [0.85 * fire, 0.1]
          : chant > 0.3
            ? [0.08 + 0.12 * Math.abs(Math.sin(e / 110)), 0]
            : hold > 0.2
              ? [0.12, 0]
              : proud > 0.3
                ? [0.1, 0.7]
                : pale > 0.3
                  ? [0.18, 0]
                  : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The nine strikes at once.
// ═════════════════════════════════════════════════════════════════════════

const NINE_MS = 7_800;
const nt = (ms: number): number => ms / NINE_MS;
/** The straw dummy, far across the ground, as tall as two of the avatar. */
const DUMMY_X = 168;
const DUMMY_SCALE = 2.4;
/** Where the nine strikes centre: on the dummy's chest, and how far out they land. */
const NINE_CY = GROUND - 25 * DUMMY_SCALE;
const NINE_R = 26;
const N_CLOSE = nt(1_000);
const DRAW = nt(1_200);
const N_STANCE = nt(2_100);
const DASH = nt(3_300);
/** The dash takes 150 ms; the strikes land as it arrives. */
const HIT = nt(3_450);
const N_FLY = nt(4_100);
/** Where it stops after the dash: just short of the dummy. */
const DASH_TO = 112;
/** Where the sheathed sword sits at its left hip, and which way the scabbard runs (degrees). */
const SHEATH_X = -6;
const SHEATH_Y = 15;
const SHEATH_ROT = -16;
/** The eight cuts round the target, by the direction from the centre to where each lands: down from the top, the diagonals, across, up from below. The ninth is the thrust at the centre. */
const CUT_ANGLES = [-90, -45, 0, 45, 90, 135, 180, 225] as const;

const nineSet = (q: number): number => smoothstep(nt(100), nt(700), q);
const nineClose = (q: number): number => bell(q, N_CLOSE, DRAW, N_STANCE - nt(100), N_STANCE);
const nineStance = (q: number): number => bell(q, N_STANCE - nt(150), N_STANCE + nt(150), DASH - nt(30), DASH);
const nineDash = (q: number): number => smoothstep(DASH, HIT, q);
const nineHome = (q: number): number => smoothstep(nt(5_800), nt(7_500), q);
const nineDizzy = (q: number): number => smoothstep(nt(5_400), nt(5_600), q) * (1 - smoothstep(nt(7_400), nt(7_750), q));

/**
 * The nine strikes. A straw dummy stands far across the ground; it rests a
 * hand on the hilt of a sheathed sword at its hip, a long red tail of hair
 * down its back. Close on the blade as it is drawn: a glint runs along its
 * edge, and the edge is on the inside of the curve. A long, low, still
 * stance, its eyes burning gold. Then it is gone across the ground in a blur,
 * and nine strikes land on the dummy at the same instant: eight streaks of
 * light converging from all round it like the spokes of a wheel, and a ninth
 * straight through the middle, leaving nine star-points. A frozen instant;
 * the dummy is thrown tumbling away. It sheathes the blade with a click, and
 * stands there, swirly-eyed and swaying, with a soft confused sound, and
 * wobbles home.
 */
const nineStrikeBladeDash: SuperpowerDef = {
  title: 'Nine-Strike Blade Dash',
  costume: { face: 'cheekScar', body: 'kimono' },
  ms: NINE_MS,
  pose(p, { q, e, k }) {
    const set = nineSet(q);
    const close = nineClose(q);
    const stance = nineStance(q);
    const dash = nineDash(q);
    const run = bell(q, DASH, DASH + nt(20), HIT - nt(10), HIT + nt(30));
    const strike = bell(q, HIT, HIT + nt(20), N_FLY, N_FLY + nt(300));
    const dizzy = nineDizzy(q);
    const home = nineHome(q);
    // Dashed across to the dummy, then wobbling home while it sways.
    p.x += lerp(DASH_TO * dash, 0, home) * k;
    // Hand on the hilt: fierce, eyes on the dummy.
    blend(p, fierce, Math.max(set * 0.7 * (1 - dizzy), close, stance, strike) * k);
    p.gazeX = lerp(p.gazeX, 0.9, Math.max(set * 0.6, stance) * (1 - dizzy) * k);
    p.gazeX = lerp(p.gazeX, 0.6, close * k);
    p.gazeY = lerp(p.gazeY, 0.3, close * k);
    // The stance: low and still.
    p.y += 3 * Math.max(stance, strike) * k;
    p.stretch -= 0.07 * stance * k;
    p.rot += 6 * stance * k;
    // The dash: stretched long by its own speed.
    p.stretch -= 0.24 * run * k;
    p.rot += 16 * run * k;
    // Struck through: still, low, the blade out.
    p.rot += 8 * strike * k;
    // Dizzy: eyes shut under the spirals, swaying.
    blend(p, asleep, dizzy * k);
    p.rot += 10 * Math.sin(e / 190) * dizzy * k;
    p.x += 2.4 * Math.sin(e / 260) * dizzy * k;
    p.blush *= 1 - Math.max(stance, strike) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bx = kit.body.x;
    const by = kit.body.y;
    const set = nineSet(q);
    const close = nineClose(q);
    const stance = nineStance(q);
    const dizzy = nineDizzy(q);
    const away = 1 - smoothstep(nt(7_450), nt(7_750), q);
    const dx = DUMMY_X - bx;

    // The shots: wide to show the dummy far off, pushing slowly in on the blade as it is drawn; medium
    // for the stance, held as it vanishes out of frame; one hard cut, inside the strikes' white-out, to
    // the dummy as the nine land; then one medium shot that eases back and follows it home.
    if (q < N_STANCE - nt(100)) {
      const push = smoothstep(nt(500), nt(1_700), q);
      kit.camera(zlerp(0.55, 1.45, push), lerp(72, 34, push), 0, -4 * push);
    } else if (q < HIT) kit.camera(lerp(1.1, 1.2, smoothstep(N_STANCE, DASH, q)), 12, 0, 3);
    else {
      const ease = smoothstep(HIT + nt(400), HIT + nt(1_000), q);
      const home = nineHome(q);
      kit.camera(zlerp(1.1, 0.85, ease) * (1 + 0.15 * home), lerp(140, lerp(DASH_TO, 0, home), ease));
    }
    if (kit.once('cutNine', HIT)) kit.cut();

    // The world: the ground and the dummy, rocked by the nine and thrown tumbling away.
    const world = smoothstep(0, nt(200), q) * away;
    kit.back('p10Ground', -bx, GROUND - by, 0, 1, world);
    const flyT = (q - (HIT + nt(420))) * (NINE_MS / 1000);
    // Thrown tumbling away out of the picture, then gone well before the end.
    const dummyThere = world * (1 - smoothstep(nt(5_900), nt(6_600), q));
    if (flyT <= 0) {
      const shudder = q > HIT ? 1.4 * Math.sin(e / 9) : 0;
      kit.back('strawDummy', dx + shudder, GROUND - by, 0, DUMMY_SCALE, world);
    } else if (dummyThere > 0.01) {
      const f = tossAt(flyT, { x: DUMMY_X, y: GROUND, vx: 150, vy: -300, gravity: 640, floor: GROUND, bounce: 0.3, grip: 0.5, spin: 420 });
      // Kept on top of the ground, however it lands: it stands 40 tall on its foot and 14 to each side.
      const fy = Math.min(f.y, GROUND - DUMMY_SCALE * reachBelow(f.rot, 40, 0, 14));
      kit.back('strawDummy', f.x - bx, fy - by, f.rot, DUMMY_SCALE, dummyThere);
      if (f.bounces >= 1 && kit.once('thud', HIT + nt(1_100))) {
        kit.jolt(4);
        kit.spawn({ kind: 'dust', life: 700, x: f.x - bx, y: GROUND - 4 - by, vx: 30, vy: -14, scale0: 1.8, scale1: 3.4 });
        kit.letter('ドサッ', f.x - bx - 20, -50, 8);
      }
    }

    // The long red tail of hair, lagging behind the dash and swinging with the sway.
    const lag = bell(q, DASH, HIT, HIT + nt(150), HIT + nt(500));
    // Lifted a little so its tip never dips through the ground.
    kit.back('p10Ponytail', 0, -6, -28 * lag + 6 * Math.sin(e / 190) * dizzy + 2 * Math.sin(e / 600), 1, smoothstep(0, nt(150), q) * away);

    // The sword: sheathed at the hip, drawn and held up for the close-up, then low ahead; put away after.
    const drawn = smoothstep(DRAW, DRAW + nt(60), q) * (1 - smoothstep(nt(4_700), nt(4_900), q));
    const ux = Math.cos(SHEATH_ROT * RAD);
    const uy = Math.sin(SHEATH_ROT * RAD);
    let gx = lerp(25, 24, stance);
    let gy = lerp(14, 17, stance);
    let rot = lerp(-20, 6, stance);
    // Through the nine and after, thrust out ahead.
    const out = smoothstep(DASH, HIT, q);
    gx = lerp(gx, 26, out);
    gy = lerp(gy, 0, out);
    rot = lerp(rot, -4, out);
    gx = lerp(SHEATH_X + 5 * ux, gx, drawn);
    gy = lerp(SHEATH_Y + 5 * uy, gy, drawn);
    rot = lerp(SHEATH_ROT + 180, rot, drawn);
    const shown = smoothstep(0, nt(150), q) * away;
    if (drawn > 0.05) kit.front('p10RevBlade', gx, gy, rot, 1.15, shown);
    kit.front('scabbard', SHEATH_X, SHEATH_Y, SHEATH_ROT, 1.1, shown);
    kit.hand(lerp(22, gx - 2, set * away), lerp(12, gy, set * away));
    kit.hand(lerp(-24, SHEATH_X - 8, set * away), lerp(12, SHEATH_Y + 2, set * away));
    if (kit.once('draw', DRAW + nt(30))) kit.shout('シャキン', 2, -36, -8, 'fxWhite', 1.3, 900);
    // The close-up: a glint runs along the edge, on the inside of the curve.
    const glint = span(q, DRAW + nt(250), DRAW + nt(700));
    if (glint > 0 && glint < 1 && close > 0.5) {
      const along = 10 + 46 * glint;
      const lift = -2 - 6 * glint * glint;
      const c = Math.cos(rot * RAD);
      const sn = Math.sin(rot * RAD);
      kit.front('p10EdgeGlint', gx + 1.15 * (along * c - lift * sn), gy + 1.15 * (along * sn + lift * c), (e / 3) % 360, 0.8, 1);
    }
    if (kit.once('ring', DRAW + nt(720))) kit.letter('キラッ', 40, -16, 10);
    // The stance: eyes burning gold, the wind tugging at the ground, a breath.
    if (stance > 0.2) kit.eyes('fxGold');
    if (stance > 0.5 && kit.every(150)) {
      kit.spawn({ kind: 'dust', life: 700, x: 40 + 20 * kit.random(), y: GROUND - 3 - by, vx: -60, vy: -6, scale0: 1, scale1: 2 });
    }
    if (kit.once('focus', nt(2_500))) kit.letter('スゥ…', -42, -36, -6);

    // The dash: afterimages left behind and shrinking, speed lines, dust kicked up.
    for (let i = 0; i < 3; i++) {
      const at = DASH + nt(40 * i);
      const ghost = bell(q, at, at + nt(10), at + nt(40), at + nt(260));
      if (ghost > 0.01) kit.front('buddy', (DASH_TO * i) / 3 - bx, 2, 10, 0.9 - 0.25 * (1 - ghost), 0.5 * ghost);
    }
    if (q > DASH && q < HIT + nt(40) && kit.every(20)) {
      kit.spawn({ kind: 'dashLine', life: 240, x: -20 - 20 * kit.random(), y: -24 + 44 * kit.random(), vx: -200, scale0: 1.6, scale1: 0.6 });
      kit.spawn({ kind: 'dust', life: 600, x: -10, y: GROUND - 4 - by, vx: -60, vy: -14, drag: 2, scale0: 1.2, scale1: 2.4 });
    }

    // The nine strikes, all at once: streaks converging from round the dummy, then nine star-points.
    if (q >= HIT && q < HIT + nt(40)) kit.front('p10WhiteFrame', DUMMY_X + 2 - bx, NINE_CY - 4 - by, 0, 1, 1);
    const cx = dx;
    const cy = NINE_CY - by;
    const streak = bell(q, HIT + nt(30), HIT + nt(40), HIT + nt(110), HIT + nt(180));
    if (streak > 0.01) {
      for (let i = 0; i < CUT_ANGLES.length; i++) {
        const a = CUT_ANGLES[i] ?? 0;
        // Each comes in from outside, along its own spoke, and stops on its point.
        kit.front('p10StrikeStreak', cx + NINE_R * Math.cos(a * RAD), cy + NINE_R * Math.sin(a * RAD), a + 180, 1.1, streak);
      }
      kit.front('p10StrikeStreak', cx, cy, 0, 1.3, streak);
    }
    // The star-points go out as the dummy is thrown, so none hang where it was.
    const nine = smoothstep(HIT + nt(30), HIT + nt(40), q) * (1 - smoothstep(HIT + nt(300), HIT + nt(420), q));
    if (nine > 0.01) {
      const pop = popOut(span(q, HIT + nt(30), HIT + nt(110)));
      for (let i = 0; i < CUT_ANGLES.length; i++) {
        const a = (CUT_ANGLES[i] ?? 0) * RAD;
        kit.front('p10StrikeStar', cx + NINE_R * Math.cos(a), cy + NINE_R * Math.sin(a), 45 * (i % 2), 0.7 * pop, nine);
      }
      kit.front('p10StrikeStar', cx, cy, 0, 1 * pop, nine);
    }
    kit.flash(bell(q, HIT - nt(10), HIT, HIT + nt(40), HIT + nt(80)));
    if (kit.once('nine', HIT)) {
      kit.jolt(6);
      kit.shout('ズバババッ!!', DUMMY_X - 70 - bx, -110, -6, 'fxGold', 2.2, 1_300);
    }
    if (kit.once('fly', HIT + nt(420))) {
      for (let n = 0; n < 8; n++) {
        kit.spawn({ kind: 'p08StrawBit', life: 2_000, x: cx, y: cy, vx: 60 + 160 * kit.random(), vy: -120 - 180 * kit.random(), gravity: 500, floor: GROUND - by, bounce: 0.3, spin: 400 * kit.flip(), scale0: 1.6, scale1: 1.4 });
      }
    }
    // Put away with a click.
    if (kit.once('click', nt(4_850))) kit.letter('チン', SHEATH_X + 8, -6, 8);

    // Dizzy: spirals in its eyes, a soft confused sound.
    if (dizzy > 0.01) {
      for (let n = 0; n < 2; n++) {
        const eye = kit.body.eyes[n === 0 ? 0 : 1];
        kit.front('eyeSpiral', eye.x, eye.y, ((e / 3) % 360) * (n === 0 ? 1 : -1), 1.7, dizzy);
      }
    }
    if (kit.once('confused', nt(5_600))) kit.letter('おろろ…?', -40, -40, -8);
    if (kit.once('confused2', nt(6_700))) kit.letter('…ろ?', 26, -40, 8);

    return { mouth: dizzy > 0.3 ? [0.16, 0] : stance > 0.5 ? [0.04, 0] : null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = {
  fingerGunBlast,
  constellationPunchFlurry,
  hundredJabFlurry,
  blackPowerCrescentSlash,
  bladeUnleashingTransformation,
  giantRedSphereBlast,
  nineStrikeBladeDash,
};
