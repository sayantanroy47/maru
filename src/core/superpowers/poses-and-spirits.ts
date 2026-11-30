/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Four moments from a long-running saga of flamboyant poses and spirits that
 * fight beside their owners (time stopped dead, the impossible pose, a
 * spirit's flurry of fists, the freeze-frame cliffhanger) and two from a hero
 * who wins every fight with one punch and is bored by it (the punch that
 * parts the sky, and the blank face).
 *
 * The beats are written in milliseconds of `e`, so the quick ones (an impact
 * frame, a punch, a snap of colour) keep their real speed. The drawings are
 * in ../sprites/superpowers/poses-and-spirits.ts.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';
import { jitter, springAt, tossAt } from '../physics';
import type { SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
const GROUND = 26;

/** 0..1 between two times in milliseconds, unshaped. */
const span = (e: number, from: number, to: number): number => clamp((e - from) / (to - from), 0, 1);
/** Eased out: fast, then settling. */
const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);

/** Scratch for a point turned with the body. */
const TURNED = { x: 0, y: 0 };
/** (x, y) turned by `deg` about the body's centre, as its eyes and outline are. */
function turn(x: number, y: number, deg: number): void {
  const a = deg / DEG;
  const c = Math.cos(a);
  const s = Math.sin(a);
  TURNED.x = x * c - y * s;
  TURNED.y = x * s + y * c;
}

// ── time stopped dead ────────────────────────────────────────────────────────

const STOP_MS = 8_000;
/** Cut to the close-up on its eyes; the yell; the negative sphere; the world settles grey. */
const S_EYE = 800;
const S_YELL = 1_050;
const S_STOP = 1_400;
const S_GREY = 1_800;
/** The fan of knives raised, wound back and thrown. */
const S_FAN = 1_850;
const S_THROW = 2_250;
/** The stroll out, the crooked knife turned true, the stroll back. */
const S_WALK = 2_950;
const S_ARRIVE = 3_850;
const S_FIX = 3_950;
const S_FIXED = 4_450;
const S_BACK = 4_600;
const S_HOME = 5_250;
/** The click; a blink of negative; colour back; every knife home at once; the hit-stop. */
const S_CLICK = 5_450;
const S_GO = 5_650;
const S_HIT = S_GO + 90;
const S_LOOSE = S_HIT + 90;
/** The dummy, stuck full of knives, tips over backwards. */
const S_TOPPLE = 6_700;
const S_THUD = 7_120;
/** The training dummy, in the world: its sack's centre, its size. It stands on the ground. */
const DUMMY = { x: 150, y: -4.6, scale: 1.15 };
/** The street clock's face, in the world. Its post stands on the ground. */
const CLOCK = { x: -32, y: -52, scale: 1.15 };
/** Where the knives leave its hand, in the world. */
const KNIFE_FROM = { x: 22, y: -12 };
const KNIFE_COUNT = 9;
/** The knives hang on an arc this far from the sack's centre, and sink this far from it. */
const HALT_R = 58;
const STUCK_R = 15;
/** The knife that hangs crooked, and how crooked. */
const CROOKED = 5;
const CROOKED_BY = 70;
/** Where the stroll ends: beside the crooked knife. */
const STROLL_X = 54;

/** The angle (degrees, from the sack's centre) of each knife on its arc: a wall facing the thrower. */
const knifeArc = (i: number): number => 150 + (100 * i) / (KNIFE_COUNT - 1);

/** Where it stands: out among the knives, back again, home at the end. */
function stopX(e: number): number {
  let x = STROLL_X * smoothstep(S_WALK, S_ARRIVE, e);
  x = lerp(x, -6, smoothstep(S_BACK, S_HOME, e));
  return lerp(x, 0, smoothstep(7_200, 7_800, e));
}
const strolling = (e: number): number => bell(e, S_WALK, S_WALK + 120, S_ARRIVE - 150, S_ARRIVE) + bell(e, S_BACK, S_BACK + 100, S_HOME - 120, S_HOME);

/** How far the dummy leans back: rocked by the knives, then tipped right over, with a bounce. */
function dummyRot(e: number): number {
  if (e < S_LOOSE) return 0;
  const t = (e - S_LOOSE) / 1_000;
  const rock = 12 * Math.exp(-3 * t) * Math.sin(2 * Math.PI * 1.6 * t);
  const fall = span(e, S_TOPPLE, S_THUD);
  const settle = e > S_THUD ? -7 * Math.exp(-9 * (e - S_THUD) / 1_000) * Math.abs(Math.sin(((e - S_THUD) / 1_000) * Math.PI * 4)) : 0;
  return rock * (1 - fall) + 88 * fall * fall + settle;
}
/** Scratch: the sack's centre this frame, in the world. */
const SACK = { x: 0, y: 0 };
function sackAt(rot: number): void {
  // It pivots on the foot of its post.
  turn(0, (DUMMY.y - GROUND) / DUMMY.scale, rot);
  SACK.x = DUMMY.x + TURNED.x * DUMMY.scale;
  SACK.y = GROUND + TURNED.y * DUMMY.scale;
}

/**
 * Time stopped. It sizes up a training dummy far across the ground, a street
 * clock ticking nearby. Close on its eyes: a yell, and a sphere of negative
 * colour swells out of it until it fills the world, which settles grey and
 * still, the clock's seconds hand frozen. Only it moves. It fans out a hand
 * of knives and throws them: they fly a little way and grind to a halt in
 * mid air, a wall of blades hanging round the dummy, one of them crooked. It
 * strolls out among them, counting the seconds, turns the crooked one true,
 * strolls back and waits, hands on hips. A click: a blink of negative, the
 * colour snaps back and every knife lands at once. The dummy rocks, then
 * slowly tips over backwards with a thud. It looks very pleased with itself.
 */
const frozenTimeBladeVolley: SuperpowerDef = {
  title: 'Frozen Time Blade Volley',
  ms: STOP_MS,
  pose(p, { e, k }) {
    const eye = bell(e, 200, 500, S_YELL - 80, S_YELL);
    const yell = bell(e, S_YELL - 60, S_YELL + 50, S_STOP + 150, S_GREY);
    const cool = bell(e, S_GREY - 100, S_GREY + 100, S_GO, S_GO + 100);
    const wind = bell(e, S_THROW - 240, S_THROW - 60, S_THROW, S_THROW + 40);
    const loose = bell(e, S_THROW, S_THROW + 40, S_THROW + 300, S_THROW + 600);
    const fixing = bell(e, S_ARRIVE - 100, S_FIX, S_FIXED, S_FIXED + 150);
    const folded = bell(e, S_HOME - 100, S_HOME + 100, S_GO, S_GO + 150);
    const startled = bell(e, S_HIT, S_HIT + 60, S_LOOSE + 300, S_LOOSE + 500);
    const pleased = bell(e, S_LOOSE + 400, S_LOOSE + 600, 7_500, 7_850);
    const walking = strolling(e);

    p.x += stopX(e) * k;
    // Sizing up the dummy far off, eyes narrowed.
    blend(p, fierce, eye * k);
    p.gazeX = lerp(p.gazeX, 0.9, eye * k);
    // The yell: arms flung wide, thrown back, tall, wide-eyed.
    blend(p, wide, yell * k);
    p.rot -= 9 * yell * k;
    p.stretch += 0.12 * yell * k;
    p.y -= 3 * yell * k;
    // The world is still and only it moves: cool, heavy-lidded, chin up.
    blend(p, halfLid, cool * k);
    p.lid = lerp(p.lid, 0.45, cool * k);
    p.gazeX = lerp(p.gazeX, 0.7, cool * k);
    // The throw: wound back, then flung forward.
    p.rot -= 9 * wind * k;
    p.x -= 3 * wind * k;
    p.rot += 10 * loose * k;
    p.x += 4 * loose * k;
    // A stroll through stopped time, bobbing.
    p.y -= 2.4 * Math.abs(Math.sin(e / 105)) * walking * k;
    p.rot += 3 * Math.sin(e / 105) * walking * k;
    // Reaching up to turn the crooked knife true.
    p.gazeY = lerp(p.gazeY, -0.6, fixing * k);
    p.gazeX = lerp(p.gazeX, 0.8, fixing * k);
    p.stretch += 0.07 * fixing * k;
    p.rot += 8 * fixing * k;
    // Hands on hips, waiting, chin up.
    p.rot -= 4 * folded * k;
    // Every knife lands at once: a little start at its own handiwork.
    blend(p, round, startled * k);
    p.y -= 2 * startled * k;
    // Very pleased with itself.
    blend(p, happy, pleased * k);
    p.blush += 0.45 * pleased * k;
    p.y -= 1.6 * pleased * Math.abs(Math.sin(e / 150)) * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const scene = bell(e, 0, 250, 7_550, 7_950);
    // The sphere of negative colour, the stopped grey world, and the blink of negative when it ends.
    const sphere = span(e, S_STOP, S_STOP + 330);
    const grey = smoothstep(S_STOP + 280, S_GREY, e) * (e < S_GO ? 1 : 0);
    const blink = e >= S_GO && e < S_GO + 70 ? 1 : 0;
    const negative = Math.max(bell(e, S_STOP, S_STOP + 30, S_STOP + 330, S_GREY), blink);
    const rot = dummyRot(e);
    sackAt(rot);

    // The shots: wide on the dummy far off; close on the eyes; wide as the world stops and the knives fly;
    // tracking the stroll; wide for the knives landing; a little closer for the aftermath.
    // Two hard cuts: in to the eyes behind a blink of white, out to the wide shot on the impact frame.
    if (e < S_EYE) kit.camera(0.56, 64);
    else if (e < S_STOP) kit.camera(lerp(1.36, 1.45, span(e, S_EYE, S_STOP)), 2, 0, -3 * span(e, S_YELL, S_STOP));
    else if (e < S_WALK) kit.camera(lerp(0.52, 0.56, span(e, S_STOP, S_WALK)), 74, -16);
    else if (e < S_BACK) {
      const near = smoothstep(S_WALK, S_ARRIVE, e);
      kit.camera(lerp(0.6, 0.74, near), lerp(70, 100, near), -16);
    } else if (e < S_LOOSE + 600) kit.camera(0.56, 72, -14);
    else {
      // After the thud, an easy push back in on it, pleased, so the move ends near its usual framing.
      const after = smoothstep(S_THUD + 150, 7_800, e);
      kit.camera(lerp(lerp(0.56, 0.52, span(e, S_LOOSE + 600, S_TOPPLE)), 0.64, after), lerp(lerp(72, 92, span(e, S_LOOSE + 600, S_TOPPLE)), 76, after), 0);
    }
    if (kit.once('eyeCut', S_EYE / STOP_MS)) kit.cut();
    if (kit.once('stopCut', S_STOP / STOP_MS)) kit.cut();
    kit.shake(1.4 * bell(e, S_STOP, S_STOP + 40, S_STOP + 250, S_STOP + 400));
    const eyeBlink = bell(e, S_EYE - 10, S_EYE, S_EYE + 30, S_EYE + 90);
    if (eyeBlink > 0.01) kit.back('veilWhite', 0, -10, 0, 0.9, 0.7 * eyeBlink);

    // The world behind: the stopped grey; the sphere swelling out; the negative world inside it.
    if (grey > 0.01) kit.back('p14StopPanel', wx + 75, wy - 10, 0, 1, grey * scene);
    if (blink > 0) kit.back('p14NegPanel', wx + 75, wy - 10, 0, 1, scene);
    if (sphere > 0 && sphere < 1 && e < S_GREY) {
      kit.back('p14NegSphere', 0, wy + GROUND, 0, 0.5 + 3.4 * easeOut(sphere), 1 - smoothstep(S_STOP + 300, S_GREY, e));
    }
    // It alone keeps its colour; for the negative it goes gold with white eyes.
    if (negative > 0.01) {
      kit.tint('fxGold', 0.6 * negative);
      kit.eyes('fxWhite');
    } else if (grey > 0.01) kit.tint('fxGrey', 0.1 * grey);
    kit.flash(Math.max(bell(e, S_STOP - 20, S_STOP, S_STOP + 20, S_STOP + 60), 0.6 * eyeBlink));
    // Greyed with the world: faded into the grey rather than covered.
    const dim = scene * (1 - 0.45 * grey) * (negative > 0.5 ? 0.6 : 1);

    // The street clock. Its seconds hand ticks, freezes with the world, then whirls to catch up.
    if (scene > 0.01) {
      kit.back('p14ClockPost', wx + CLOCK.x, wy + CLOCK.y, 0, CLOCK.scale, dim);
      const ticks = Math.floor(Math.min(e, S_STOP) / 250);
      const whirl = span(e, S_LOOSE + 100, S_LOOSE + 900);
      const after = Math.max(0, Math.floor((e - S_LOOSE - 900) / 250));
      const second = ticks * 30 + easeOut(whirl) * 1_080 + after * 30;
      kit.front('p14ClockLong', wx + CLOCK.x, wy + CLOCK.y, 64 + whirl * 360, CLOCK.scale, dim);
      kit.front('p14ClockShort', wx + CLOCK.x, wy + CLOCK.y, -70 + whirl * 30, CLOCK.scale, dim);
      kit.front('p14ClockSecond', wx + CLOCK.x, wy + CLOCK.y, second, CLOCK.scale, dim);
    }
    if (e > 150 && e < S_EYE && kit.every(500)) kit.shout('チッ', CLOCK.x - 4, CLOCK.y - 26, -8, 'paper', 0.8, 380);

    // The training dummy, pivoting on its foot.
    if (scene > 0.01) kit.back('sackDummy', wx + SACK.x, wy + SACK.y, rot, DUMMY.scale, dim);

    // The fan of knives in its raised hand, wound back, thrown.
    const fan = bell(e, S_FAN, S_FAN + 150, S_THROW - 20, S_THROW);
    const wind = smoothstep(S_THROW - 240, S_THROW - 60, e);
    const fling = bell(e, S_THROW - 40, S_THROW, S_THROW + 250, S_THROW + 450);
    if (fan > 0.01) {
      kit.front('p14KnifeFan', lerp(24, 6, wind), lerp(-16, -26, wind), lerp(-10, -40, wind), 1.25, fan);
      kit.hand(lerp(24, 6, wind), lerp(-14, -24, wind));
      if (kit.once('fanGlint', (S_FAN + 200) / STOP_MS)) kit.spawn({ kind: 'glint', life: 450, x: 38, y: -36, scale0: 0.5, scale1: 1.4, spin: 160 });
    } else if (fling > 0.01) kit.hand(lerp(6, 32, smoothstep(S_THROW - 40, S_THROW + 40, e)), lerp(-24, -6, smoothstep(S_THROW - 40, S_THROW + 40, e)));

    // The knives: thrown, slowed to a halt, hanging in a wall, one turned true, then home all at once.
    if (e > S_THROW && scene > 0.01) {
      const go = span(e, S_GO, S_HIT);
      const turnedTrue = smoothstep(S_FIX + 80, S_FIXED - 60, e);
      for (let i = 0; i < KNIFE_COUNT; i++) {
        const t = span(e, S_THROW + 30 * i, S_THROW + 30 * i + 460);
        if (t <= 0) continue;
        const arc = knifeArc(i) / DEG;
        const haltX = DUMMY.x + HALT_R * Math.cos(arc);
        const haltY = DUMMY.y + HALT_R * Math.sin(arc);
        const glide = 1 - (1 - t) * (1 - t) * (1 - t);
        let x = lerp(KNIFE_FROM.x, haltX, glide);
        let y = lerp(KNIFE_FROM.y, haltY, glide);
        let angle = knifeArc(i) + 180;
        if (i === CROOKED) angle += lerp(CROOKED_BY + 540 * (1 - glide), 0, turnedTrue);
        if (e >= S_HIT) {
          // Stuck in the sack, rocking and falling with it.
          turn(STUCK_R * Math.cos(arc), STUCK_R * Math.sin(arc), rot);
          x = SACK.x + TURNED.x;
          y = SACK.y + TURNED.y;
          angle += rot;
        } else if (go > 0) {
          x = lerp(x, DUMMY.x + STUCK_R * Math.cos(arc), go * go);
          y = lerp(y, DUMMY.y + STUCK_R * Math.sin(arc), go * go);
        }
        kit.front(e >= S_HIT ? 'p14KnifeStuck' : 'p14Knife', wx + x, wy + y, angle, 1.1, scene);
        // Speed lines off each knife as it flies home.
        if (go > 0 && go < 1 && i % 2 === 0) kit.front('p14KnifeStreak', wx + x - 14 * Math.cos(arc + Math.PI), wy + y - 14 * Math.sin(arc + Math.PI), angle, 1.4, 0.8);
      }
    }
    if (kit.once('throw', S_THROW / STOP_MS)) kit.shout('シュシュッ', 40, -36, -8, 'paper', 1.1, 600);

    // Its hands: arms flung wide for the yell, a stroll, a reach to the crooked knife, hands on hips.
    const yell = bell(e, S_YELL - 80, S_YELL + 40, S_STOP + 200, S_GREY);
    const reach = bell(e, S_ARRIVE - 100, S_FIX, S_FIXED, S_FIXED + 150);
    const folded = bell(e, S_HOME - 100, S_HOME + 100, S_LOOSE + 300, S_LOOSE + 600);
    if (yell > 0.05) {
      kit.hand(-26 - 12 * yell, -4 - 18 * yell);
      kit.hand(26 + 12 * yell, -4 - 18 * yell);
    } else if (reach > 0.05) {
      // On the handle of the crooked knife, turning it.
      const arc = knifeArc(CROOKED) / DEG;
      const turnedTrue = smoothstep(S_FIX + 80, S_FIXED - 60, e);
      const angle = (knifeArc(CROOKED) + 180 + lerp(CROOKED_BY, 0, turnedTrue)) / DEG;
      const hx = wx + DUMMY.x + HALT_R * Math.cos(arc) - 9 * Math.cos(angle);
      const hy = wy + DUMMY.y + HALT_R * Math.sin(arc) - 9 * Math.sin(angle);
      // Drawn over the knives, so the hand is seen on the handle.
      kit.front('hand', lerp(22, hx, reach), lerp(8, hy, reach), 0, 1, 1);
    } else if (folded > 0.05) {
      kit.hand(-27, 10 - 2 * folded);
      kit.hand(27, 10 - 2 * folded);
    } else if (strolling(e) > 0.05) {
      // An easy swing of the hands as it strolls.
      const swing = Math.sin(e / 105);
      kit.hand(-25 + 3 * swing, 12);
      kit.hand(25 + 3 * swing, 12);
    }

    // The yell; the deep boom as the world stops; the seconds counted; the click; the knives arriving.
    if (kit.once('yell', S_YELL / STOP_MS)) kit.shout('ハアァッ!', 30, -40, 8, 'fxGold', 1.3, 900);
    if (kit.once('stop', (S_STOP + 30) / STOP_MS)) {
      kit.shout('ドォーン', 24, -72, -8, 'fxPurple', 1.6, 1_200);
      kit.jolt(4);
    }
    for (let s = 1; s <= 3; s++) {
      const at = S_GREY + 900 * s - 400;
      if (kit.once(`count${s}`, at / STOP_MS)) kit.shout(`${s}秒`, -26 + 6 * s, -46, -6, 'paper', 0.95, 700);
    }
    if (kit.once('click', S_CLICK / STOP_MS)) kit.shout('カチッ', -10, -46, -6, 'paper', 1.2, 600);
    if (kit.once('hit', S_HIT / STOP_MS)) {
      kit.jolt(5);
      kit.shout('ドスドスッ', wx + DUMMY.x - 24, wy - 62, 10, 'fxRed', 1.5, 1_000);
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'dust', life: 700, x: wx + DUMMY.x - 10, y: wy + DUMMY.y - 20 + 8 * i, vx: -60 - 40 * kit.random(), vy: -20 + 40 * kit.random(), drag: 4, scale0: 1, scale1: 2 });
      }
    }
    if (kit.once('whirl', (S_LOOSE + 150) / STOP_MS)) kit.shout('カチカチカチ', CLOCK.x + 8, CLOCK.y - 30, 4, 'paper', 0.85, 900);
    if (kit.once('thud', S_THUD / STOP_MS)) {
      kit.jolt(3);
      kit.shout('ドサッ', wx + DUMMY.x + 36, wy - 6, 8, 'paper', 1.2, 800);
      for (let i = -1; i <= 1; i += 2) {
        kit.spawn({ kind: 'dust', life: 900, x: wx + DUMMY.x + 30 + 14 * i, y: wy + GROUND - 3, vx: 50 * i, vy: -14, drag: 3, scale0: 1.2, scale1: 2.6 });
      }
    }

    const yelling = bell(e, S_YELL - 60, S_YELL, S_STOP + 100, S_STOP + 300);
    return { mouth: yelling > 0.05 ? [0.9 * yelling, 0.1] : null, head: null };
  },
};

// ── the impossible pose ──────────────────────────────────────────────────────

const POSE_MS = 7_400;
const P_DIM = 250;
const P_ONE = 800;
const P_ONE_SET = 960;
const P_TWO = 3_700;
const P_TWO_SET = 3_860;
const P_DROP = 6_150;
/** The rumbling lettering: columns climbing up either side, each `[x, phase, scale]`. */
const RUMBLES = [
  [-42, 0, 1.25],
  [-62, 0.45, 1.05],
  [44, 0.25, 1.3],
  [64, 0.7, 1.05],
] as const;

/** The two snaps: each a whip into place that overshoots and settles. */
const snapIn = (e: number, at: number): number => {
  if (e < at) return 0;
  const t = (e - at) / 1_000;
  return 1 - springAt(t, 3.2, 7) * Math.min(1, t / 0.05);
};

/**
 * The impossible pose. The light drops, the colours turn, and with a whip it
 * snaps into a contorted fashion pose: leant back hard the wrong way and
 * twisted, one hand splayed over its face with an eye glaring out between the
 * fingers, the other on a cocked hip, half of it in hard shadow, a long
 * shadow thrown across the ground, while columns of rumbling lettering climb
 * the air on both sides. The picture leans with it. It holds, breathing.
 * Then the colours flip again and it whips round into the second pose:
 * leant back the other way, one arm thrown straight out, pointing at its
 * opponent. It holds that too. Then it lets go, and its back gives a crick.
 */
const contortedFashionPose: SuperpowerDef = {
  title: 'Contorted Fashion Pose',
  costume: { body: 'leatherJacket' },
  ms: POSE_MS,
  pose(p, { e, k }) {
    const one = snapIn(e, P_ONE) * (1 - smoothstep(P_TWO - 40, P_TWO + 60, e));
    const two = snapIn(e, P_TWO) * (1 - smoothstep(P_DROP, P_DROP + 220, e));
    const crick = bell(e, P_DROP + 150, P_DROP + 220, 6_750, 7_000);
    const glance = bell(e, 100, 300, P_ONE, P_ONE + 60);
    // A sidelong look before it begins.
    blend(p, halfLid, glance * k);
    p.gazeX = lerp(p.gazeX, 0.7, glance * k);
    p.rot += 3 * glance * k;
    // The first pose: leant far back away from the hand on its face, twisted, a glare through the fingers.
    blend(p, fierce, one * k);
    p.rot -= 24 * one * k;
    p.x += 7 * one * k;
    p.stretch += 0.16 * one * k;
    p.pear -= 0.2 * one * k;
    p.gazeX = lerp(p.gazeX, 0.35, one * k);
    p.gazeY = lerp(p.gazeY, 0.15, one * k);
    // A slow breath while it holds, never quite still.
    p.y -= 0.9 * Math.sin(e / 420) * (one + two) * k;
    p.stretch += 0.015 * Math.sin(e / 420) * (one + two) * k;
    // The second pose: leant back the other way, away from the pointing hand, squared off and tall.
    blend(p, fierce, two * k);
    p.lid = lerp(p.lid, 0.42, two * k);
    p.rot += 18 * two * k;
    p.x -= 8 * two * k;
    p.square += 0.14 * two * k;
    p.stretch += 0.1 * two * k;
    p.gazeX = lerp(p.gazeX, 0.95, two * k);
    // A crick in its back: eyes screwed shut, stuck crooked, a little shudder.
    blend(p, squeeze, crick * k);
    p.rot += 10 * crick * k;
    p.x += 1.2 * Math.sin(e / 18) * crick * k;
    p.blush += 0.45 * crick * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const one = snapIn(e, P_ONE) * (1 - smoothstep(P_TWO - 40, P_TWO + 60, e));
    const oneOn = bell(e, P_ONE, P_ONE + 60, P_TWO - 40, P_TWO + 20);
    const twoOn = bell(e, P_TWO, P_TWO + 60, P_DROP, P_DROP + 220);
    const dark = bell(e, P_DIM, P_ONE, P_DROP, P_DROP + 400);
    const pose = Math.max(oneOn, twoOn);
    const wx = -body.x;
    const wy = -body.y;

    // The shots: a medium shot; a low, leaning push-in on the first pose; a cut the other way for the second.
    if (e < P_ONE + 40) kit.camera(lerp(1, 1.08, span(e, 0, P_ONE)), 0, -4);
    else if (e < P_TWO + 40) kit.camera(lerp(1.18, 1.3, span(e, P_ONE, P_TWO)), 4, -8, -7);
    else if (e < P_DROP + 100) kit.camera(lerp(1.02, 1.1, span(e, P_TWO, P_DROP)), 8, -8, 7);
    else kit.camera(1, 0, -4);

    // The light drops; the colours turn: violet for the first pose, a hot gold for the second.
    if (dark > 0.01) {
      kit.back('p14PoseWash', wx, wy, 0, 1, dark * (1 - twoOn));
      if (twoOn > 0.01) kit.back('p14PoseWashGold', wx, wy, 0, 1, dark * twoOn);
    }
    // A blink of white at each snap, the way the frame flashes on the beat.
    const blink = Math.max(bell(e, P_ONE + 20, P_ONE + 40, P_ONE + 70, P_ONE + 110), bell(e, P_TWO + 20, P_TWO + 40, P_TWO + 70, P_TWO + 110));
    if (blink > 0.01) kit.back('veilWhite', 0, -10, 0, 0.8, 0.8 * blink);
    kit.flash(0.7 * blink);

    // The long hard shadow thrown across the ground, away from the light.
    if (pose > 0.01) {
      const side = oneOn > twoOn ? 1 : -1;
      kit.back('p14LongShadow', side * 24, 25.5 - body.y, 0, 1, 0.8 * pose, side);
    }
    // The rumbling lettering, columns climbing slowly on both sides, shaking.
    if (dark > 0.2 && kit.emotes.sfx) {
      for (const [x, phase, scale] of RUMBLES) {
        const cycle = (e / 2_400 + phase) % 1;
        const fadeIn = smoothstep(0, 0.18, cycle) * (1 - smoothstep(0.78, 1, cycle));
        const tremor = 0.8 * jitter(e, x);
        kit.back('p14Rumble', wx + x + tremor, wy + 30 - 70 * cycle, x < 0 ? -6 : 6, scale * (0.92 + 0.12 * cycle), dark * fadeIn);
      }
    }

    // Half of it in hard shadow, the side away from the light.
    if (pose > 0.01) kit.front('p14HalfShade', 0, 0, body.rot + (oneOn > twoOn ? 180 : 0), 1, pose * 0.9);

    // The first pose's hands: splayed over its right eye (on our left), and one on its cocked hip.
    if (oneOn > 0.01) {
      const settle = 1 - one;
      turn(-12, 4, body.rot);
      kit.front('p14Splay', TURNED.x - 12 * settle, TURNED.y + 10 * settle, body.rot - 18, 1.75, oneOn);
      // The eye glaring out between the fingers.
      turn(-10.4, -4, body.rot);
      kit.front('p14Glare', TURNED.x, TURNED.y, 0, 1 + 0.1 * Math.sin(e / 90), oneOn * smoothstep(P_ONE + 300, P_ONE + 600, e));
      turn(27, 12, body.rot);
      kit.hand(TURNED.x, TURNED.y);
    }
    // The second pose: one arm thrown straight out, pointing; the other hand tucked at its side.
    if (twoOn > 0.01) {
      const thrust = Math.min(1.08, snapIn(e, P_TWO));
      turn(lerp(14, 44, thrust), -8, body.rot);
      kit.front('p14Point', TURNED.x, TURNED.y, body.rot - 6, 2, twoOn);
      if (kit.once('glint', (P_TWO_SET + 250) / POSE_MS)) kit.spawn({ kind: 'glint', life: 650, x: TURNED.x + 34, y: TURNED.y - 6, scale0: 0.6, scale1: 1.8, spin: 120 });
      turn(-26, 13, body.rot);
      kit.hand(TURNED.x, TURNED.y);
    }
    // The snap into each pose.
    if (kit.once('snap1', P_ONE_SET / POSE_MS)) kit.shout('バァーン', 34, -50, 10, 'fxPink', 1.2, 900);
    if (kit.once('snap2', P_TWO_SET / POSE_MS)) kit.shout('ビシッ', 64, -40, -8, 'fxPurple', 1.3, 900);
    // The crick.
    if (kit.once('crick', (P_DROP + 180) / POSE_MS)) {
      kit.shout('ポキッ', 30, -36, 12, 'paper', 1, 700);
      kit.sweat();
    }
    if (kit.once('sweat2', 6_700 / POSE_MS)) kit.sweat();

    return { mouth: null, head: null };
  },
};

// ── the spirit's flurry ──────────────────────────────────────────────────────

const FLURRY_MS = 8_000;
const F_POINT = 300;
const F_RISE = 900;
const F_RISEN = 2_000;
const F_LUNGE = 2_250;
const F_RUSH = 2_450;
const F_RUSH_END = 4_850;
const F_PUNCH = 5_250;
const F_HIT = F_PUNCH + 110;
/** The hit-stop: everything holds for a moment, then the boulder bursts. */
const F_BURST = F_HIT + 90;
const F_SINK = 6_350;
const F_GONE = 6_950;
const F_BLOW = 7_050;
/** The boulder, in the world: its centre, its size. It stands on the ground. */
const ROCK = { x: 136, y: -11.7, scale: 2.3 };
/** The boulder's face, where the fists land. */
const FACE_X = ROCK.x - 40;
/** Where the spirit stands to strike. */
const STRIKE_X = 44;
/** Scratch for the spirit's place and size. */
const SPIRIT = { x: 0, y: 0, scale: 0 };
/** The three pieces the boulder breaks into: where they start (from its centre), how they are thrown. */
const CHUNKS = [
  { kind: 'p14RockChunkA', dx: -6, dy: -26, vx: 34, vy: -230, spin: 260 },
  { kind: 'p14RockChunkB', dx: 14, dy: -14, vx: 60, vy: -170, spin: 380 },
  { kind: 'p14RockChunkC', dx: 2, dy: 14, vx: 22, vy: -70, spin: 140 },
] as const;
const FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

function spiritAt(e: number): void {
  const rise = easeOut(span(e, F_RISE, F_RISEN));
  const lunge = smoothstep(F_LUNGE, F_RUSH, e);
  const home = smoothstep(F_SINK, F_GONE, e);
  // It rises out of its back and towers behind it, steps forward to strike, then sinks back in.
  SPIRIT.scale = lerp(0.3, 1, rise) * (1 - 0.7 * home);
  SPIRIT.x = lerp(lerp(-2, -10, rise) + (STRIKE_X + 10) * lunge, 0, home);
  SPIRIT.y = lerp(lerp(16, -36, rise), 10, home);
}

/**
 * The spirit's flurry. It points at a great boulder across the ground. A
 * tall, broad figure of violet light rises out of its back and towers over
 * it; its eyes flash. It steps forward and throws a blur of dozens of fists
 * at the boulder, arms everywhere at once, with a rapid battle cry, the
 * boulder shaking and cracking and chips flying. A beat of stillness, one arm
 * drawn back; then one huge last punch, a hit-stop, and the boulder bursts,
 * its pieces thrown far and tumbling to rest. The figure sinks back into it,
 * and it blows on the tip of its pointing finger.
 */
const spiritFistFlurry: SuperpowerDef = {
  title: 'Spirit Fist Flurry',
  costume: { body: 'schoolJacket' },
  ms: FLURRY_MS,
  pose(p, { e, k }) {
    const cool = bell(e, 100, 400, F_SINK, F_GONE);
    const rush = bell(e, F_RUSH, F_RUSH + 100, F_RUSH_END, F_RUSH_END + 150);
    const hit = bell(e, F_HIT, F_HIT + 30, F_BURST + 300, F_BURST + 700);
    const blow = bell(e, F_BLOW, F_BLOW + 150, 7_600, 7_850);
    // Calm and heavy-lidded, looking at the boulder; it is not the one doing the work.
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0.85, cool * k);
    p.lid = lerp(p.lid, 0.5, cool * k);
    // The flurry's wind pushes at it.
    p.x -= (1.5 + 0.6 * Math.sin(e / 23)) * rush * k;
    // The last punch: its eyes snap fierce, and the blast rocks it.
    blend(p, fierce, hit * k);
    p.x -= 3 * hit * k;
    p.rot -= 4 * hit * k;
    // Blowing on its fingertip.
    blend(p, happy, blow * k);
    p.gazeX = lerp(p.gazeX, 0.4, blow * k);
    p.gazeY = lerp(p.gazeY, -0.3, blow * k);
  },
  stage(kit) {
    const { e, body } = kit;
    spiritAt(e);
    const wx = -body.x;
    const wy = -body.y;
    const there = bell(e, F_RISE, F_RISE + 250, F_SINK + 300, F_GONE);
    const rush = bell(e, F_RUSH, F_RUSH + 80, F_RUSH_END, F_RUSH_END + 80);
    const cocked = bell(e, F_RUSH_END + 60, F_PUNCH - 120, F_PUNCH, F_PUNCH + 10);
    const punch = bell(e, F_PUNCH, F_HIT, F_BURST + 450, F_BURST + 700);
    const whole = e < F_BURST;
    const scene = bell(e, 0, 250, 7_450, 7_950);
    const shake = 1.6 * jitter(e, 3) * rush;
    const held = e >= F_HIT && e < F_BURST;

    // The shots: wide on the boulder; low on the spirit rising; wide as it strikes; in close for the
    // last punch; wide for the burst; a medium shot for the aftermath.
    if (e < F_RISE) kit.camera(0.56, 80, -22);
    else if (e < F_LUNGE) kit.camera(lerp(0.86, 0.92, span(e, F_RISE, F_LUNGE)), 4, -34, -4);
    else if (e < F_RUSH) kit.camera(0.58, 78, -26);
    else if (e < F_RUSH_END) kit.camera(lerp(0.5, 0.52, span(e, F_RUSH, F_RUSH_END)), 76, 0, 3);
    else if (e < F_HIT) kit.camera(lerp(0.52, 0.62, smoothstep(F_RUSH_END, F_HIT, e)), 76);
    else if (e < F_SINK) kit.camera(0.58, 84, -24);
    else kit.camera(lerp(0.58, 0.64, span(e, F_SINK, 7_400)), lerp(84, 70, span(e, F_SINK, 7_400)), -16);
    // A hard cut back to the wide shot on the white impact frame.
    if (kit.once('hitCut', F_HIT / FLURRY_MS)) kit.cut();
    kit.shake(1.2 * rush);

    // The figure of light, risen out of its back; a glow round it while it strikes.
    if (there > 0.01) {
      const flicker = Math.floor(e / 70) % 2 === 0 ? 1 : -1;
      kit.back('p14SpiritAura', SPIRIT.x, SPIRIT.y, 0, SPIRIT.scale * (1.02 + 0.04 * Math.sin(e / 80)), there * (0.75 + 0.25 * rush), flicker);
      kit.back('p14Spirit', SPIRIT.x + (held ? 0 : shake), SPIRIT.y, -5 * rush + 4 * cocked - 6 * punch, SPIRIT.scale, there);
    }
    if (kit.once('rise', F_RISE / FLURRY_MS)) kit.shout('ズォッ', -40, -60, -10, 'fxPurple', 1.3, 1_000);
    if (kit.once('glint', (F_RISEN - 50) / FLURRY_MS)) {
      kit.spawn({ kind: 'glint', life: 600, x: SPIRIT.x - 4, y: SPIRIT.y - 42, scale0: 0.6, scale1: 1.6, spin: 90 });
      kit.spawn({ kind: 'glint', life: 600, x: SPIRIT.x + 4, y: SPIRIT.y - 42, scale0: 0.6, scale1: 1.6, spin: -90 });
    }

    // The boulder: shaking under the blows, cracking, held still in the hit-stop, then burst.
    if (scene > 0.01) {
      if (whole) {
        const crack = smoothstep(F_RUSH + 300, F_RUSH_END, e);
        kit.front('p14Rock', wx + ROCK.x + (held ? 0 : shake), wy + ROCK.y, 0, ROCK.scale, scene);
        if (crack > 0.01) kit.front('p14Cracks', wx + FACE_X + 10 + shake, wy + ROCK.y - 12, 0, 1.4 + 1.2 * crack + (held ? 0.4 : 0), crack * scene);
      } else {
        const t = (e - F_BURST) / 1_000;
        for (const chunk of CHUNKS) {
          tossAt(t, { x: ROCK.x + chunk.dx, y: ROCK.y + chunk.dy, vx: chunk.vx, vy: chunk.vy, gravity: 600, floor: GROUND - 10, bounce: 0.35, grip: 0.55, spin: chunk.spin }, FLIGHT);
          kit.front(chunk.kind, wx + FLIGHT.x, wy + FLIGHT.y, FLIGHT.rot, 1.5, scene);
        }
      }
    }

    // The flurry: arms everywhere at once, a cone of fists hammering the boulder's face.
    const sx = SPIRIT.x + 22 * SPIRIT.scale;
    const sy = SPIRIT.y - 24 * SPIRIT.scale;
    if (rush > 0.01) {
      for (let i = 0; i < 9; i++) {
        const tx = wx + FACE_X + 2 + 8 * kit.random();
        const ty = wy + ROCK.y - 46 + 56 * kit.random();
        const dx = tx - sx;
        const dy = ty - sy;
        const reach = Math.hypot(dx, dy) * (0.6 + 0.4 * kit.random());
        kit.front('p14SpiritArm', sx, sy, Math.atan2(dy, dx) * DEG, SPIRIT.scale, rush * (0.3 + 0.5 * kit.random()), reach / (40 * SPIRIT.scale));
      }
      for (let i = 0; i < 16; i++) {
        const fx = wx + FACE_X - 22 + 24 * kit.random();
        const fy = wy + ROCK.y - 50 + 62 * kit.random();
        kit.front('p14FistBlur', fx, fy, Math.atan2(fy - sy, fx - sx) * DEG, 1 + 0.4 * kit.random(), rush * (0.55 + 0.45 * kit.random()));
      }
      if (kit.every(90)) {
        kit.spawn({ kind: 'pebble', life: 2_200, x: wx + FACE_X, y: wy + ROCK.y - 40 + 50 * kit.random(), vx: -40 - 60 * kit.random(), vy: -80 - 80 * kit.random(), gravity: 520, floor: GROUND, bounce: 0.4, spin: 300, scale0: 1.3, scale1: 1.1 });
      }
      if (kit.every(70)) kit.spawn({ kind: 'spark', life: 200, x: wx + FACE_X + 2, y: wy + ROCK.y - 44 + 54 * kit.random(), scale0: 1.4, scale1: 0.3, spin: 200 });
      if (kit.every(240)) kit.shout('オラオラ', SPIRIT.x - 30 + 20 * kit.random(), -96 + 22 * kit.random(), -8 + 6 * kit.flip(), 'fxPurple', 1.1 + 0.4 * kit.random(), 520);
      if (kit.every(330)) kit.shout('ドドドド', wx + ROCK.x - 10, -88 + 14 * kit.random(), 8, 'paper', 1.2, 480);
    }
    // A beat of stillness, one arm drawn far back.
    if (cocked > 0.01) kit.front('p14SpiritArm', sx, sy, 196, SPIRIT.scale * 1.2, cocked, 0.75);
    // The last punch: one great arm straight into the boulder's heart.
    if (punch > 0.01) {
      const reach = easeOut(span(e, F_PUNCH, F_HIT));
      const length = (wx + FACE_X + 12 - sx) * reach;
      kit.front('p14SpiritArm', sx, sy, 6, SPIRIT.scale * 1.35, punch, Math.max(0.25, length / (40 * SPIRIT.scale * 1.35)));
      if (reach > 0.2 && reach < 1) kit.front('p14KnifeStreak', sx + length - 8, sy + 4, 6, 3, 0.8);
    }
    // The impact frame and the hit-stop: white, held; then the burst.
    if (held) kit.front('p14WhiteFrame', 0, 0, 0, 1, e < F_HIT + 50 ? 0.95 : 0.35);
    if (kit.once('last', (F_PUNCH - 100) / FLURRY_MS)) kit.shout('オラァッ!', -10, -96, -10, 'fxPurple', 1.7, 1_100);
    if (kit.once('hit', F_HIT / FLURRY_MS)) kit.jolt(4);
    if (kit.once('burst', F_BURST / FLURRY_MS)) {
      kit.jolt(9);
      kit.shout('ドゴォッ', wx + ROCK.x, wy - 90, 10, 'fxRed', 1.9, 1_200);
      kit.spawn({ kind: 'shockRing', life: 420, x: wx + ROCK.x - 10, y: wy + ROCK.y, scale0: 0.6, scale1: 3.2 });
      for (let i = 0; i < 14; i++) {
        const angle = -Math.PI / 2 + (kit.random() - 0.3) * 2.2;
        kit.spawn({
          kind: 'pebble',
          life: 2_400,
          x: wx + ROCK.x - 10 + 20 * kit.random(),
          y: wy + ROCK.y - 10 + 20 * kit.random(),
          vx: 200 * Math.cos(angle) * (0.4 + 0.6 * kit.random()) + 30,
          vy: 300 * Math.sin(angle) * (0.5 + 0.5 * kit.random()),
          gravity: 560,
          floor: GROUND,
          bounce: 0.4,
          spin: 400 * kit.flip(),
          scale0: 1.6 + 1.4 * kit.random(),
          scale1: 1.4,
        });
      }
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'smokePuff', life: 1_300, x: wx + ROCK.x - 30 + 15 * i, y: wy + GROUND - 8, vx: 40 * (i - 2), vy: -20 - 10 * kit.random(), drag: 2.5, scale0: 1.4, scale1: 3.2 });
      }
    }
    if (kit.once('settle', (F_BURST + 900) / FLURRY_MS)) kit.jolt(2);

    // Its hand pointing at the boulder the whole time; at the end it blows on the fingertip.
    const point = bell(e, F_POINT - 250, F_POINT, F_BLOW - 150, F_BLOW);
    const blow = bell(e, F_BLOW - 100, F_BLOW + 80, 7_550, 7_800);
    if (point > 0.01) kit.front('p14Point', 32 - Math.abs(shake), -4, -4, 1.45, point);
    if (blow > 0.01) kit.front('p14Point', 14, 6, -76, 1.45, blow);
    if (kit.once('blow', (F_BLOW + 200) / FLURRY_MS)) kit.spawn({ kind: 'steamPuff', life: 800, x: 18, y: -26, vx: 6, vy: -18, scale0: 0.25, scale1: 0.65 });

    return { mouth: blow > 0.3 ? [0.2, 0] : null, head: null };
  },
};

// ── the freeze-frame cliffhanger ─────────────────────────────────────────────

const CLIFF_MS = 7_600;
/** The pot on the sill above begins to teeter, and drops. */
const C_TEETER = 500;
const C_DROP = 1_230;
/** A few bars of a bass line creep in before the freeze. */
const C_BASS = 900;
const C_TRIP = 1_450;
const C_FREEZE = 1_800;
const C_ARROW = 2_050;
const C_THAW = 4_500;
const C_LAND = C_THAW + 200;
const C_HOME = 7_000;
/** The stone on the path, the sill the pot stands on, in the world. */
const STONE_X = 40;
const SILL = { x: 52, y: -104 };
/** The pot's fall: its pull, and its speed at the freeze. */
const POT_G = 200;
const POT_SCALE = 1.4;
/** Where the pot comes to rest: on its head as it lies flat. */
const POT_REST_Y = -28;
/** Seconds the pot has fallen, with the freeze taken out. */
const potFallen = (e: number): number => Math.max(0, (Math.min(e, C_FREEZE) - C_DROP) / 1_000) + Math.max(0, (e - C_THAW) / 1_000);
/** The pot's height in the world, unstopped. */
const potFall = (e: number): number => SILL.y - 8 + 0.5 * POT_G * potFallen(e) ** 2;
/** The moment it lands on its head. */
const C_BONK = C_THAW + Math.round((Math.sqrt((POT_REST_Y - SILL.y + 8) / (0.5 * POT_G)) - (C_FREEZE - C_DROP) / 1_000) * 1_000);

/** Where it is: strolling right, then the trip, the fall, and a totter home at the end. */
function cliffBody(e: number, out: { x: number; y: number; rot: number }): void {
  const stroll = smoothstep(150, C_TRIP, e);
  const trip = span(e, C_TRIP, C_FREEZE);
  const fall = span(e, C_THAW, C_LAND);
  const home = smoothstep(C_HOME - 1_200, C_HOME, e);
  // Frozen, the trip goes no further than C_FREEZE.
  const tumble = easeOut(trip);
  let x = lerp(0, 34, stroll) + 14 * tumble + 4 * fall;
  let y = -18 * Math.sin(Math.PI * 0.62 * tumble) + 18 * Math.sin(Math.PI * 0.62) * fall * fall;
  // It comes down the right way up, with a squash, just in time for the pot.
  const rot = 40 * tumble * (1 - fall);
  x = lerp(x, 0, home);
  y = lerp(y, 0, home);
  out.x = x;
  out.y = y;
  out.rot = lerp(rot, 0, smoothstep(C_BONK + 700, C_BONK + 1_000, e));
}
const CLIFF = { x: 0, y: 0, rot: 0 };
/** The frozen frame's camera: framed on the trip, the pot hanging above. */
const FREEZE_CAM = { zoom: 0.78, x: 40, y: -40 };

/**
 * The cliffhanger. It strolls along humming, under a sill where a flowerpot
 * is teetering. A bass line creeps in. The pot drops; it trips on a stone and
 * pitches forward into the air, the pot falling straight at it. On a hard
 * beat the frame freezes: everything hangs in mid-air, the picture goes
 * sepia, and a banner shaped like a left-pointing arrow slides in at the
 * bottom-left corner. It holds. Then it all starts again: it lands flat on its
 * bottom with a squash and the pot lands right side up on its head. Stars. It totters home
 * with the plant still on.
 */
const freezeFrameCliffhanger: SuperpowerDef = {
  title: 'Freeze-Frame Cliffhanger',
  costume: { body: 'jumper' },
  ms: CLIFF_MS,
  pose(p, { e, k }) {
    cliffBody(e, CLIFF);
    const strolling = bell(e, 100, 300, C_TRIP - 100, C_TRIP);
    const tripping = bell(e, C_TRIP - 40, C_TRIP + 60, C_THAW + 100, C_LAND);
    const flat = bell(e, C_LAND - 20, C_LAND + 40, C_BONK + 700, C_BONK + 1_000);
    const dizzy = bell(e, C_BONK, C_BONK + 60, 6_300, 6_600);
    const walking = bell(e, C_HOME - 1_200, C_HOME - 1_100, C_HOME - 100, C_HOME);
    // The freeze stops everything that moves by itself too.
    const live = e < C_FREEZE || e > C_THAW ? 1 : 0;
    p.x += CLIFF.x * k;
    p.y += CLIFF.y * k;
    p.rot += CLIFF.rot * k;
    // Strolling, pleased with life, humming.
    blend(p, happy, strolling * k);
    p.y -= 2 * Math.abs(Math.sin(e / 140)) * strolling * k;
    // Tripped: eyes wide with alarm, staring at the ground coming up, mouth open.
    blend(p, round, tripping * k);
    p.gazeY = lerp(p.gazeY, 0.7, tripping * k);
    p.gazeX = lerp(p.gazeX, 0.6, tripping * k);
    p.stretch += 0.1 * tripping * k;
    // Down with a bump, squashed.
    p.stretch -= 0.22 * flat * k;
    p.y += 4 * flat * k;
    blend(p, squeeze, flat * (1 - dizzy) * k);
    // Dizzy under the pot.
    blend(p, round, dizzy * k);
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 140), dizzy * k * live);
    p.gazeY = lerp(p.gazeY, 0.5 * Math.cos(e / 140), dizzy * k * live);
    // Tottering home.
    p.y -= 1.5 * Math.abs(Math.sin(e / 120)) * walking * k;
    p.rot += 5 * Math.sin(e / 160) * walking * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const frozen = e >= C_FREEZE && e < C_THAW;
    const sepia = frozen ? 1 : 0;
    const arrowIn = easeOut(span(e, C_ARROW, C_ARROW + 380));
    const scene = bell(e, 0, 250, 7_100, 7_400);
    const wx = -body.x;
    const wy = -body.y;

    // The shots: a wide shot following the stroll with the sill above; the frozen frame; a medium shot after.
    if (e < C_FREEZE) {
      const follow = smoothstep(0, C_TRIP, e);
      kit.camera(lerp(0.66, 0.76, follow), lerp(28, 38, follow), lerp(-40, -40, follow));
    } else if (e < C_THAW) kit.camera(FREEZE_CAM.zoom, FREEZE_CAM.x, FREEZE_CAM.y);
    else if (e < C_BONK + 900) kit.camera(0.86, 44, -18);
    else kit.camera(lerp(0.86, 0.95, span(e, C_BONK + 900, C_HOME)), lerp(44, 14, span(e, C_BONK + 900, C_HOME)), -14);
    if (kit.once('freezeJolt', C_FREEZE / CLIFF_MS)) kit.jolt(2);

    // The sepia of the frozen frame, behind everything.
    if (sepia > 0) {
      kit.back('p14SepiaPanel', wx + FREEZE_CAM.x, wy + FREEZE_CAM.y, 0, 1, scene);
      kit.tint('fxBrown', 0.3);
    }

    // The sill above the path, and the stone on it.
    if (scene > 0.01) {
      kit.back('p14Sill', wx + SILL.x, wy + SILL.y, 0, 1.3, scene);
      kit.front('pebble', wx + STONE_X, wy + GROUND - 2.4, 20, 2, scene);
    }
    // Humming as it strolls; then a bass line creeps in from the corner.
    if (e > 300 && e < C_TRIP - 200 && kit.every(420)) kit.spawn({ kind: 'note', life: 900, x: -20, y: -30, vx: -10, vy: -14, scale0: 1.2, scale1: 1.5 });
    if (e > C_BASS && e < C_FREEZE - 150 && kit.every(260)) {
      kit.spawn({ kind: 'note', life: 700, x: wx - 50 + 14 * kit.random(), y: wy + 8, vx: 12, vy: -30, scale0: 1.6, scale1: 2 });
    }
    if (kit.once('bass', C_BASS / CLIFF_MS)) kit.shout('ベン…', -26 - body.x, 4, -6, 'paper', 0.9, 600);
    if (kit.once('bass2', (C_BASS + 420) / CLIFF_MS)) kit.shout('ベン…', -14 - body.x, -10, -6, 'paper', 1, 500);

    // The trip: a stumble and its feet kicking up behind.
    if (kit.once('trip', C_TRIP / CLIFF_MS)) {
      kit.shout('ガッ', 34, 4, 10, 'paper', 1.1, 300);
      kit.spawn({ kind: 'dust', life: 320, x: wx + STONE_X - 4, y: wy + GROUND - 2, vx: -16, vy: -8, scale0: 0.8, scale1: 1.6 });
    }
    const airborne = bell(e, C_TRIP, C_TRIP + 80, C_LAND - 40, C_LAND + 40);
    if (airborne > 0.01) {
      // Feet up behind and hands thrown up in front, turned with the body.
      turn(-18, 24, body.rot);
      kit.front('foot', TURNED.x, TURNED.y, body.rot - 30, 1.2, airborne);
      turn(-8, 26, body.rot);
      kit.front('foot', TURNED.x, TURNED.y, body.rot - 10, 1.2, airborne);
      const flail = frozen ? 0 : 3 * Math.sin(e / 40);
      turn(26, -18 + flail, body.rot);
      kit.hand(TURNED.x, TURNED.y);
      turn(30, -2 - flail, body.rot);
      kit.hand(TURNED.x, TURNED.y);
      // Sweat flung off it, hanging in the air with everything else.
      if (frozen) {
        turn(-24, -22, body.rot);
        kit.front('drop', TURNED.x, TURNED.y, -30, 1.4, 1);
      }
    }

    // The flowerpot: teetering on the sill, then dropping straight at it.
    const potIn = bell(e, 0, 250, 7_250, 7_440);
    if (potIn > 0.01) {
      if (e < C_DROP) {
        // Rocking on the sill's edge, more and more.
        const rock = 10 * Math.sin(e / 70) * smoothstep(C_TEETER, C_DROP, e);
        kit.back('p14Pot', wx + SILL.x + 8, wy + SILL.y - 14, rock, POT_SCALE, potIn);
      } else if (e < C_BONK) {
        const y = potFall(e);
        const tilt = lerp(20, 4, span(e, C_DROP, C_BONK));
        kit.front('p14Pot', wx + lerp(SILL.x + 8, CLIFF.x + 4, span(e, C_DROP, C_FREEZE)), wy + y, tilt, POT_SCALE, potIn);
      } else {
        // Sat on its head, right side up, wobbling with it.
        const settle = 4 * springAt((e - C_BONK) / 1_000, 3, 6);
        turn(0, -32 + settle, body.rot);
        kit.front('p14Pot', TURNED.x, TURNED.y, body.rot, POT_SCALE, potIn);
      }
    }
    if (kit.once('drop', C_DROP / CLIFF_MS)) kit.shout('グラッ', SILL.x + 10, SILL.y - 30, 8, 'paper', 0.9, 500);

    // Over everything, a brown wash; then the arrow banner slides in at the bottom-left of the frame.
    if (sepia > 0) {
      kit.front('p14SepiaVeil', wx + FREEZE_CAM.x, wy + FREEZE_CAM.y, 0, 1, scene);
      const hw = 52 / FREEZE_CAM.zoom;
      const hh = 64 / FREEZE_CAM.zoom;
      const ax = FREEZE_CAM.x - hw + 68 - 140 * (1 - arrowIn) - body.x;
      const ay = FREEZE_CAM.y + hh - 22 - body.y;
      if (arrowIn > 0) kit.front('p14Arrow', ax, ay, 0, 1.5, 1);
    }
    // The hard beat that freezes it: one white frame.
    if (e >= C_FREEZE && e < C_FREEZE + 40) kit.front('p14WhiteFrame', 0, 0, 0, 1, 0.55);
    if (kit.once('beat', C_FREEZE / CLIFF_MS)) kit.shout('ドンッ', -34, -60, -8, 'fxBrown', 1.2, 500);

    // Down it comes: a heavy sit, then the pot.
    if (kit.once('land', C_LAND / CLIFF_MS)) {
      kit.jolt(3);
      kit.shout('ドテッ', 40, 10, 10, 'paper', 1.2, 600);
      for (let i = -1; i <= 1; i += 2) kit.spawn({ kind: 'dust', life: 600, x: i * 22, y: GROUND - body.y - 2, vx: i * 40, vy: -8, drag: 3, scale0: 1, scale1: 2.2 });
    }
    if (kit.once('bonk', C_BONK / CLIFF_MS)) {
      kit.jolt(2);
      kit.shout('ゴンッ', -30, -56, -12, 'fxOrange', 1.5, 800);
      kit.spawn({ kind: 'spark', life: 300, x: 0, y: -40, scale0: 1.6, scale1: 0.4, spin: 200 });
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'pebble', life: 1_600, x: -4 + 4 * i, y: -34, vx: -50 + 50 * i, vy: -90, gravity: 520, floor: GROUND - body.y, bounce: 0.35, scale0: 0.8, scale1: 0.8, spin: 200 });
    }
    // Stars round its head under the pot.
    const stars = bell(e, C_BONK + 60, C_BONK + 200, 6_300, 6_600);
    if (stars > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 260 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 24 * Math.cos(a), -30 + 6 * Math.sin(a), e / 6, 1.3, stars * (Math.sin(a) > -0.3 ? 1 : 0.5));
      }
    }

    return { mouth: airborne > 0.3 ? [0.45, 0] : null, head: null };
  },
};

// ── one plain punch ──────────────────────────────────────────────────────────

const PUNCH_MS = 7_600;
/** The crag monster rumbles up out of the ground and roars. */
const N_RISE = 200;
const N_RISEN = 1_450;
const N_ROAR = 1_500;
/** The close-up on its bored face; the plod up to the crag; the glove raised. */
const N_FACE = 1_900;
const N_WALK = 3_150;
const N_RAISE = 3_550;
const N_PUNCH = 3_850;
const N_HIT = N_PUNCH + 100;
/** A white frame, a black frame, a hit-stop; then the crag bursts and the sky splits. */
const N_BURST = N_HIT + 130;
const N_SIGH = 5_750;
const N_HOME = 6_600;
/** The crag, in the world: its break line, its size. Its foot stands on the ground. */
const CRAG = { x: 150, y: -42, scale: 2.2 };
/** Where it stands to punch. */
const PUNCH_X = 44;
/** The punch's line, in the world: where the lane opens through the clouds. */
const LANE_Y = -10;
/** The two halves of the crag, flung. */
const CRAG_TOP_TOSS = { x: CRAG.x, y: CRAG.y, vx: 240, vy: -380, gravity: 420, floor: GROUND - 40, bounce: 0.25, grip: 0.5, spin: 150 };
const CRAG_LOW_TOSS = { x: CRAG.x, y: CRAG.y, vx: 70, vy: -60, gravity: 500, floor: CRAG.y + 14, bounce: 0.2, grip: 0.4, spin: 40 };

/** Where it stands: plodding up to the crag, home again at the end. */
const punchX = (e: number): number => lerp(PUNCH_X * smoothstep(N_WALK, N_RAISE - 60, e), 0, smoothstep(N_HOME, 7_250, e));

/**
 * One plain punch. Rain falls from a heavy grey sky, and an enormous crag with
 * angry glowing eyes rumbles up out of the ground across the way and roars.
 * Close on its face: blank, bored; it scratches its head. It plods up to the
 * crag, raises a red-gloved fist without any fuss and throws one ordinary
 * punch: a white frame, a black frame, a moment held. Then the crag bursts,
 * its top flung far off, and the blast tears on behind it: the whole bank of
 * cloud splits apart, top and bottom, a clear lane of sunlit sky opening all
 * the way to the horizon. The rain stops. It stands there with its fist out
 * in the sunshine, then sighs, disappointed, and plods home.
 */
const singlePlainPunch: SuperpowerDef = {
  title: 'Single Plain Punch',
  costume: { body: 'heroSuit', trailing: 'cape' },
  ms: PUNCH_MS,
  pose(p, { e, k }) {
    const bored = bell(e, 100, 400, 7_100, 7_450);
    const look = bell(e, N_FACE, N_FACE + 300, N_WALK - 200, N_WALK);
    const jab = bell(e, N_PUNCH, N_HIT, N_BURST + 900, N_BURST + 1_300);
    const shove = bell(e, N_BURST, N_BURST + 40, N_BURST + 150, N_BURST + 500);
    const sigh = bell(e, N_SIGH, N_SIGH + 300, 6_700, 7_100);
    const plod = bell(e, N_WALK, N_WALK + 100, N_RAISE - 160, N_RAISE - 60) + bell(e, N_HOME, N_HOME + 100, 7_150, 7_250);
    p.x += punchX(e) * k;
    // The blank, bored face: flat lids, small plain eyes.
    blend(p, halfLid, bored * k);
    p.lid = lerp(p.lid, 0.5, bored * k);
    p.w = lerp(p.w, 0.7, bored * k);
    p.blush *= 1 - bored * k;
    // Looking up at the crag, unimpressed.
    p.gazeX = lerp(p.gazeX, 0.6, look * k);
    p.gazeY = lerp(p.gazeY, -0.7, look * k);
    // A plod, no hurry.
    p.y -= 1.6 * Math.abs(Math.sin(e / 150)) * plod * k;
    // The punch: a small lean into it, no more.
    p.x += 3 * jab * k;
    p.rot += 5 * jab * k;
    p.gazeX = lerp(p.gazeX, 0.7, jab * k);
    p.x += 1.5 * Math.sin(e / 18) * shove * k;
    // The sigh: sagging, eyes lowered.
    blend(p, sad, 0.4 * sigh * k);
    p.lid = lerp(p.lid, 0.6, sigh * k);
    p.stretch -= 0.08 * sigh * k;
    p.y += 2 * sigh * k;
    p.gazeY = lerp(p.gazeY, 0.4, sigh * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const scene = bell(e, 0, 300, 7_000, 7_350);
    const rise = easeOut(span(e, N_RISE, N_RISEN));
    const split = easeOut(span(e, N_BURST, N_BURST + 900));
    const clear = smoothstep(N_BURST, N_BURST + 1_200, e);
    const burst = e >= N_BURST;
    const t = (e - N_BURST) / 1_000;

    // The shots: wide on the crag rising over it; close on its bored face; medium as it plods up and raises
    // its fist; wide for the punch and the sky splitting; medium for the sigh.
    // Two hard cuts: to its bored face as the scene changes, and out wide on the white impact frame.
    if (e < N_FACE) kit.camera(lerp(0.62, 0.46, smoothstep(N_RISE, N_RISEN, e)), lerp(80, 96, smoothstep(N_RISE, N_RISEN, e)));
    else if (e < N_WALK) kit.camera(lerp(1.28, 1.32, span(e, N_FACE, N_WALK)), 2);
    else if (e < N_HIT) kit.camera(lerp(0.76, 0.8, span(e, N_WALK, N_HIT)), 64);
    else if (e < N_SIGH) kit.camera(lerp(0.46, 0.44, span(e, N_BURST, N_SIGH)), 110);
    else kit.camera(lerp(0.62, 0.7, span(e, N_SIGH, 7_200)), lerp(70, 30, span(e, N_SIGH, 7_200)), -30);
    if (kit.once('faceCut', N_FACE / PUNCH_MS)) kit.cut();
    if (kit.once('hitCut', N_HIT / PUNCH_MS)) kit.cut();
    kit.shake(1.6 * bell(e, N_RISE, N_RISE + 200, N_RISEN - 200, N_RISEN) + 2 * bell(e, N_ROAR, N_ROAR + 80, N_ROAR + 500, N_ROAR + 800));

    // The sky: heavy and grey, then torn open and sunlit; the bank of cloud behind, parted by the blast.
    if (scene > 0.01) {
      kit.back('p14Sky', wx + 110, wy - 90, 0, 1, scene * (1 - clear));
      if (clear > 0.01) kit.back('p14SkyClear', wx + 110, wy - 90, 0, 1, scene * clear);
      kit.back('p14CloudUp', wx + 240, wy + LANE_Y - 30 * split, 6 * split, 1, scene, 0.7);
      kit.back('p14CloudDown', wx + 240, wy + LANE_Y + 14 * split, -3 * split, 1, scene * (1 - 0.7 * split), 0.7);
      if (split > 0.01) kit.back('p14Lane', wx + CRAG.x - 40, wy + LANE_Y - 4, 0, 1, scene * split, 0.3 + 0.4 * split);
      // Rain, until the blast clears it.
      const rain = scene * (1 - smoothstep(N_BURST, N_BURST + 500, e));
      if (rain > 0.01) {
        const fall = (e * 0.42) % 120;
        for (let i = 0; i < 2; i++) kit.back('p14Rain', wx + 20 + 240 * i - 0.3 * fall, wy - 150 + fall, 0, 1, rain * 0.8);
        kit.back('p14Rain', wx + 140 - 0.3 * fall, wy - 270 + fall, 0, 1, rain * 0.8);
      }
    }

    // The crag monster: rumbling up out of the ground; then burst in two, its halves flung.
    if (scene > 0.01 && rise > 0.01) {
      if (!burst) {
        const sink = 150 * (1 - rise);
        const rumble = (e < N_RISEN ? 1.4 : 0.3) * jitter(e, 7);
        kit.front('p14CragLow', wx + CRAG.x + rumble, wy + CRAG.y + sink, 0, CRAG.scale, scene);
        kit.front('p14CragTop', wx + CRAG.x + rumble, wy + CRAG.y + sink, 0, CRAG.scale, scene);
      } else {
        const low = tossAt(t, CRAG_LOW_TOSS, FLIGHT);
        kit.front('p14CragLow', wx + low.x, wy + low.y, low.rot, CRAG.scale, scene);
        const top = tossAt(t, CRAG_TOP_TOSS, FLIGHT);
        kit.front('p14CragTop', wx + top.x, wy + top.y, top.rot, CRAG.scale, scene);
      }
      if (e < N_RISEN && kit.every(90)) {
        kit.spawn({ kind: 'pebble', life: 1_800, x: wx + CRAG.x - 70 + 140 * kit.random(), y: wy + GROUND - 2, vx: 60 * kit.flip(), vy: -120 - 100 * kit.random(), gravity: 520, floor: GROUND, bounce: 0.35, spin: 300, scale0: 1.6, scale1: 1.4 });
        kit.spawn({ kind: 'smokePuff', life: 900, x: wx + CRAG.x - 80 + 160 * kit.random(), y: wy + GROUND - 6, vx: 40 * kit.flip(), vy: -10, drag: 2, scale0: 1.4, scale1: 2.8 });
      }
    }
    if (kit.once('rise', N_RISE / PUNCH_MS)) kit.shout('ズズズズ', CRAG.x - 40, -150, 6, 'paper', 1.6, 1_200);
    if (kit.once('roar', N_ROAR / PUNCH_MS)) {
      kit.jolt(4);
      kit.shout('ゴアアアッ!', CRAG.x - 20, -200, -6, 'fxRed', 2.2, 1_100);
    }
    // In the close-up: a little bored dot of nothing.
    if (kit.once('dots', (N_FACE + 600) / PUNCH_MS)) kit.shout('…', 22, -34, 0, 'paper', 1, 900);

    // Its red-gloved fist: down at its side, raised without fuss, one plain punch, held, lowered.
    const raised = smoothstep(N_RAISE, N_PUNCH - 60, e);
    const reach = easeOut(span(e, N_PUNCH, N_HIT));
    const lowered = smoothstep(N_BURST + 1_300, N_BURST + 1_700, e);
    const gloved = bell(e, N_WALK - 200, N_WALK, 7_000, 7_300);
    if (gloved > 0.01) {
      let gx = lerp(lerp(24, 18, raised), 42, reach);
      let gy = lerp(lerp(12, -4, raised), -6, reach);
      gx = lerp(gx, 24, lowered);
      gy = lerp(gy, 12, lowered);
      kit.front('p14Glove', gx, gy, 0, 1.5 + 0.2 * bell(e, N_PUNCH, N_HIT, N_HIT + 60, N_HIT + 200), gloved);
      if (reach > 0.1 && reach < 1) kit.front('p14KnifeStreak', gx - 10, gy, 0, 1.4, 0.8);
    }
    // Scratching its head while the crag roars.
    const scratch = bell(e, N_FACE + 900, N_FACE + 1_050, N_WALK - 250, N_WALK - 100);
    if (scratch > 0.01) kit.hand(-17 + 1.5 * Math.sin(e / 45), -24 + Math.cos(e / 45));

    // The impact: a white frame, then a black one with the crag's outline in white, a hit-stop; then the burst.
    if (e >= N_HIT && e < N_HIT + 50) kit.front('p14WhiteFrame', 0, 0, 0, 1, 0.95);
    else if (e >= N_HIT + 50 && e < N_BURST) kit.front('p14BlackFrame', 0, 0, 0, 1, 0.9);
    if (kit.once('hit', N_HIT / PUNCH_MS)) kit.jolt(3);
    if (kit.once('burst', N_BURST / PUNCH_MS)) {
      kit.jolt(10);
      kit.shout('ドンッ', PUNCH_X + 40, -110, -8, 'fxRed', 2.4, 1_200);
      kit.spawn({ kind: 'shockRing', life: 450, x: wx + CRAG.x - 60, y: wy + LANE_Y, scale0: 0.6, scale1: 2.2 });
      for (let i = 0; i < 16; i++) {
        kit.spawn({
          kind: 'pebble',
          life: 2_600,
          x: wx + CRAG.x - 60 + 60 * kit.random(),
          y: wy + CRAG.y - 40 + 80 * kit.random(),
          vx: 120 + 260 * kit.random(),
          vy: -320 + 260 * kit.random(),
          gravity: 520,
          floor: GROUND,
          bounce: 0.38,
          spin: 400 * kit.flip(),
          scale0: 2 + 2 * kit.random(),
          scale1: 1.8,
        });
      }
    }
    // The blast tearing on along the lane to the horizon.
    const blast = bell(e, N_BURST, N_BURST + 60, N_BURST + 350, N_BURST + 800);
    if (blast > 0.01) kit.front('p14Blast', wx + PUNCH_X + 60, wy + LANE_Y + 4, 0, 1, blast, 0.6 + 1.6 * easeOut(span(e, N_BURST, N_BURST + 400)));
    if (kit.once('heavy', (N_BURST + 1_000) / PUNCH_MS)) kit.jolt(5);
    // Sunbeams once the sky is open.
    if (clear > 0.01) kit.back('p14SunRays', wx + 200, wy - 120, 4 * Math.sin(e / 900), 1, clear * scene);

    // The sigh.
    if (kit.once('sigh', (N_SIGH + 200) / PUNCH_MS)) {
      kit.shout('はぁ…', -36, -44, -8, 'paper', 1.3, 1_300);
      kit.spawn({ kind: 'steamPuff', life: 1_100, x: -6, y: 12, vx: -14, vy: -6, scale0: 0.4, scale1: 1 });
    }

    const sighing = bell(e, N_SIGH, N_SIGH + 200, 6_400, 6_800);
    return { mouth: sighing > 0.05 ? [0.32 * sighing, 0] : [0, 0.05 * scene], head: null };
  },
};

// ── the blank face ───────────────────────────────────────────────────────────

const OK_MS = 6_600;
/** The rival stomps in and starts; a second bubble; the close-up on the blank face; out of breath. */
const O_IN = 100;
const O_RANT = 550;
const O_MORE = 2_100;
const O_CLOSE = 2_700;
const O_CLOSED = 3_300;
const O_STOP = 3_900;
/** A pause; the tiny reply; the rival deflates and topples. */
const O_REPLY = 4_550;
const O_DEFLATE = 5_200;
const O_TOPPLE = 5_650;
/** The rival, in the world: where it stands, its size. */
const RANTER = { x: -96, scale: 2.6 };
/** Where its bubbles grow from, in the world. */
const BUBBLE = { x: -70, y: -96 };

/** The face draining to two dots and a line: 0 its own, 1 blank. */
const blankness = (e: number): number => smoothstep(O_RANT + 500, O_CLOSE, e) * (1 - smoothstep(6_000, 6_400, e));

/**
 * The blank face. A big round rival stomps up, puffs itself out and starts
 * declaring at it, a speech bubble crammed with scribble that swells and
 * swells, then a second one on top of it, until the words fill the sky. Its
 * own face drains simpler and simpler: two dots and a flat line. Close on it.
 * The rival runs out of breath, panting. A pause. A tiny bubble: two
 * letters, an ordinary word of assent. The rival deflates with a hiss,
 * shrinks and topples over backwards.
 */
const deflatingBlankFace: SuperpowerDef = {
  title: 'Deflating Blank Face',
  ms: OK_MS,
  pose(p, { e, k }) {
    const listen = bell(e, O_IN, O_IN + 250, O_RANT + 400, O_RANT + 800);
    const blank = blankness(e);
    const lean = bell(e, O_MORE - 200, O_MORE + 600, O_STOP, O_STOP + 400);
    const nod = bell(e, O_REPLY, O_REPLY + 100, O_REPLY + 220, O_REPLY + 400);
    // It turns to listen, politely.
    p.gazeX = lerp(p.gazeX, -0.7, listen * k);
    // The face drains to two dots and a line.
    p.open = lerp(p.open, 0, blank * k);
    p.dash = lerp(p.dash, 0, blank * k);
    p.w = lerp(p.w, 0.5, blank * k);
    p.lid = lerp(p.lid, 0, blank * k);
    p.arc = lerp(p.arc, 0, blank * k);
    p.pinch = lerp(p.pinch, 0, blank * k);
    p.slant = lerp(p.slant, 0, blank * k);
    p.gazeX = lerp(p.gazeX, -0.15, blank * k);
    p.gazeY = lerp(p.gazeY, 0, blank * k);
    p.blush *= 1 - blank * k;
    // Leaning away a little as the words crowd in, still blank.
    p.rot += 5 * lean * k;
    p.x += 3 * lean * k;
    // The reply comes with one small nod.
    p.y += 2.2 * nod * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const there = bell(e, O_IN, O_IN + 300, 6_100, 6_450);
    const ranting = bell(e, O_RANT, O_RANT + 100, O_STOP - 60, O_STOP);
    const swell = smoothstep(O_RANT, O_STOP, e);
    const bubble = bell(e, O_RANT, O_RANT + 150, O_REPLY + 200, O_REPLY + 500);
    const more = bell(e, O_MORE, O_MORE + 120, O_REPLY + 200, O_REPLY + 500);
    const panting = bell(e, O_STOP, O_STOP + 100, O_REPLY - 100, O_REPLY + 100);
    const deflate = smoothstep(O_DEFLATE, O_TOPPLE, e);
    const topple = smoothstep(O_TOPPLE, O_TOPPLE + 300, e);

    // The shots: a two-shot that pulls back as the words pile up; a close-up on the blank face twice.
    // A hard cut in to the blank face and a hard cut back out; then a slow push in for the reply and a
    // pull back for the deflating.
    if (e >= O_CLOSE && e < O_CLOSED) kit.camera(lerp(1.36, 1.42, span(e, O_CLOSE, O_CLOSED)), 0);
    else if (e < O_CLOSE) {
      const back = smoothstep(O_RANT, O_CLOSE, e);
      kit.camera(lerp(0.68, 0.56, back), lerp(-50, -54, back));
    } else if (e < O_REPLY + 250) {
      const push = smoothstep(3_700, O_REPLY - 100, e);
      kit.camera(lerp(0.56, 1.12, push), lerp(-54, -6, push));
    } else {
      const pull = smoothstep(O_REPLY + 250, O_TOPPLE, e);
      kit.camera(lerp(1.12, 0.6, pull), lerp(-6, -50, pull));
    }
    if (kit.once('closeCut', O_CLOSE / OK_MS)) kit.cut();
    if (kit.once('backCut', O_CLOSED / OK_MS)) kit.cut();

    // The rival, puffed up, bouncing with every word; then deflating and toppling.
    if (there > 0.01) {
      const talk = Math.floor(e / 110) % 2 === 0;
      const hop = ranting * 3 * Math.abs(Math.sin(e / 90)) + panting * 1.2 * Math.abs(Math.sin(e / 160));
      const kind = deflate > 0.5 ? 'p14RanterFlat' : ranting > 0.3 && talk ? 'p14Ranter' : 'p14RanterShut';
      const scale = RANTER.scale * (1 + 0.06 * swell * (1 - deflate)) * (1 - 0.35 * deflate);
      const enter = 1 - easeOut(span(e, O_IN, O_IN + 450));
      // It stands on the ground: its centre is its radius above it.
      const r = 14 * scale;
      const tilt = ranting * 6 * Math.sin(e / 140) - 80 * topple * topple;
      kit.front(kind, wx + RANTER.x - 60 * enter, wy + GROUND - r - hop + 2 * topple, tilt, scale, there);
      if (ranting > 0.5 && kit.every(600)) kit.spawn({ kind: 'anger', life: 600, x: wx + RANTER.x + 18, y: wy + GROUND - 2 * r + 4, scale0: 1.2, scale1: 1.6 });
    }
    if (kit.once('stomp', (O_IN + 450) / OK_MS)) kit.jolt(2);
    // The bubbles of scribble, swelling, pulsing with each new sentence.
    if (bubble > 0.01) {
      const pulse = 0.04 * Math.max(0, Math.sin(e / 160)) * ranting;
      const s = lerp(0.5, 2.1, swell) + pulse;
      kit.front('p14RantBubble', wx + BUBBLE.x + 12 * s, wy + BUBBLE.y - 16 * s, -4, s, bubble * (1 - 0.5 * deflate));
    }
    if (more > 0.01) {
      const pop = Math.min(1, springAt((e - O_MORE) / 1_000, 3, 7) * -0.3 + 1);
      const s = lerp(0.9, 1.4, smoothstep(O_MORE, O_STOP, e)) * pop;
      kit.front('p14RantBubble', wx + BUBBLE.x + 70, wy + BUBBLE.y - 6, 6, s, more * (1 - 0.5 * deflate), -1);
    }
    if (kit.once('more', O_MORE / OK_MS)) kit.shout('ペラペラ', BUBBLE.x + 40, BUBBLE.y + 30, 8, 'paper', 1.2, 700);
    // Out of breath.
    if (kit.once('pant', (O_STOP + 120) / OK_MS)) kit.shout('ゼェ…ゼェ…', RANTER.x + 10, -36, -6, 'paper', 1, 900);
    // Its tiny reply, one ordinary word. Without lettering it nods instead.
    // It shrinks away with its word rather than fading to a grey blot.
    const reply = bell(e, O_REPLY, O_REPLY + 80, 5_600, 5_820);
    if (reply > 0.01 && kit.emotes.sfx) kit.front('p14ReplyBubble', -18, -34 - 4 * span(e, O_REPLY, O_REPLY + 1_300), 0, 1.1 * (0.3 + 0.7 * reply), Math.min(1, 2 * reply), -1);
    if (kit.once('reply', (O_REPLY + 40) / OK_MS)) kit.shout('OK', -18, -36, 0, 'outline', 0.8, 1_180);
    // The rival deflates with a hiss, and topples.
    if (kit.once('hiss', O_DEFLATE / OK_MS)) {
      kit.shout('プシュー', RANTER.x + 20, -60, 8, 'paper', 1.1, 800);
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'steamPuff', life: 600, x: wx + RANTER.x + 10 * i, y: wy - 20, vx: 20 * (i - 1), vy: -30, drag: 2, scale0: 0.9, scale1: 0.3 });
    }
    if (kit.once('thump', (O_TOPPLE + 300) / OK_MS)) kit.jolt(2);

    const blank = blankness(e);
    return { mouth: blank > 0.3 ? [0, 0] : null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = {
  frozenTimeBladeVolley,
  contortedFashionPose,
  spiritFistFlurry,
  freezeFrameCliffhanger,
  singlePlainPunch,
  deflatingBlankFace,
};
