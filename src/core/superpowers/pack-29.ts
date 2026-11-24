/**
 * Superpower pack 29. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Five more homages to the martial-arts saga, its golden forms and its gods:
 * the bored god's open palm that quietly erases a boulder into rising violet
 * ash; the second golden ascension, born of grief, wrapped in crackling
 * lightning; the third, whose endless scream shakes the world while a mane of
 * gold pours to the ground; the pink beam from a floppy antenna that turns a
 * dummy into a sweet; and a last, dignified stand in a dome of white-gold
 * light that leaves a crater and a very sooty survivor.
 *
 * The drawings are in ../sprites/super-29.ts.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { jitter, springAt, tossAt } from '../physics';
import { lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

/** The ground it stands on, in body units below its centre. */
const GROUND = 26;


// ═════════════════════════════════════════════════════════════════════════
// The bored god's open palm.
// ═════════════════════════════════════════════════════════════════════════

const ERASE_MS = 7_600;
/** The boulder, far off to the right in the world, and how big it is drawn. */
const ROCK_X = 128;
const ROCK_SCALE = 1.3;
/** Where the lifted palm sits, from the body's centre, and the glow just in front of it. */
const PALM_X = 37;
const PALM_Y = -6;
const ORB_X = PALM_X + 9;
const ORB_Y = PALM_Y - 5;

const eraseYawn = (q: number): number => bell(q, 0.04, 0.08, 0.13, 0.17);
const eraseLift = (q: number): number => smoothstep(0.24, 0.3, q) * (1 - smoothstep(0.72, 0.78, q));
/** The glow gathers in the palm, quietly. */
const eraseGather = (q: number): number => smoothstep(0.33, 0.42, q) * (1 - smoothstep(0.5, 0.56, q));
/** The boulder is marked in violet, then crumbles away from the top. */
const MARK_AT = 0.47;
const CRUMBLE = [0.53, 0.585, 0.64, 0.7] as const;
const eraseYawn2 = (q: number): number => bell(q, 0.76, 0.79, 0.83, 0.86);
const eraseNap = (q: number): number => smoothstep(0.85, 0.9, q);

/**
 * The bored god's erasure. It yawns, half-lidded. Far off stands a great
 * boulder. Without getting up from its slouch it lifts one relaxed open palm;
 * a small dark-violet glow gathers there, a black heart with a lilac rim, and
 * nothing explodes. The boulder is outlined in violet, then comes apart from
 * the top into fine glowing flecks that rise and drift away like ash. A tiny
 * "pfft". It yawns again, lies down on its side and is asleep at once.
 */
const destructionPalm: SuperpowerDef = {
  title: 'Destruction Palm',
  ms: ERASE_MS,
  pose(p, { q, e, k }) {
    const yawn = Math.max(eraseYawn(q), eraseYawn2(q));
    const lift = eraseLift(q);
    const gather = eraseGather(q);
    const nap = eraseNap(q);
    // Bored throughout: flat lids, eyes drifting.
    blend(p, halfLid, (1 - nap) * k);
    p.lid = lerp(p.lid, 0.52, (1 - nap) * (1 - yawn) * k);
    p.gazeX = lerp(p.gazeX, -0.25 + 0.15 * Math.sin(e / 900), (1 - lift) * (1 - nap) * k);
    p.gazeY = lerp(p.gazeY, 0.15, (1 - lift) * (1 - nap) * k);
    // The yawns: stretched tall, eyes screwed shut, a little lean back.
    blend(p, squeeze, yawn * k);
    p.stretch += 0.08 * yawn * k;
    p.rot -= 5 * yawn * k;
    p.y -= 1.5 * yawn * k;
    // A slouch: it never straightens up for this.
    p.pear += 0.08 * (1 - nap) * k;
    p.rot += 4 * lift * (1 - yawn) * k;
    // Lazily looking at the boulder while the palm is up; a touch more open as it marks it.
    p.gazeX = lerp(p.gazeX, 0.9, lift * k);
    p.gazeY = lerp(p.gazeY, -0.05, lift * k);
    p.lid = lerp(p.lid, 0.42, gather * k);
    // The nap: it tips over onto its side, fast asleep, breathing: flattened under its own weight,
    // sagging to the ground and rolled a little to the left, its eyes turned sideways with it.
    blend(p, asleep, nap * k);
    p.rot -= 80 * nap * k;
    p.x -= 6 * nap * k;
    p.y += 4.5 * nap * k;
    p.stretch += (0.025 * Math.sin(e / 520) - 0.2) * nap * k;
    p.pear -= 0.08 * nap * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const yawn = Math.max(eraseYawn(q), eraseYawn2(q));
    const lift = eraseLift(q);
    const gather = eraseGather(q);
    const nap = eraseNap(q);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots (the camera glides between them): bored, with the boulder far off; in on the palm
    // as it lifts and the glow gathers; wide for the erasure; medium for the nap.
    // Each change of framing is a slow, driven push or pull (most of a second) so the spring follows smoothly,
    // and the mascot stays in frame all the way through it.
    // It opens a little closer, drifting back to reveal the boulder far off.
    const reveal = smoothstep(0.02, 0.18, q);
    const wide = lerp(0.64, 0.5, reveal);
    const wideX = lerp(36, 72, reveal);
    const pushIn = smoothstep(0.2, 0.3, q);
    const pullOut = smoothstep(0.42, 0.52, q);
    const napIn = smoothstep(0.74, 0.84, q);
    let zoom = Math.exp(lerp(Math.log(wide), Math.log(1.0 + 0.08 * smoothstep(0.3, 0.42, q)), pushIn * (1 - pullOut)));
    let camX = lerp(wideX, 20, pushIn * (1 - pullOut));
    zoom = Math.exp(lerp(Math.log(zoom), Math.log(0.86), napIn));
    camX = lerp(camX, 10, napIn);
    kit.camera(zoom, camX);

    // The boulder, far off: whole, then marked, then crumbling from the top, then gone.
    const rx = ROCK_X - bx;
    const ry = GROUND - by;
    if (q < CRUMBLE[0]) kit.back('p29Boulder', rx, ry, 0, ROCK_SCALE);
    else if (q < CRUMBLE[1]) kit.back('p29CrumbleA', rx, ry, 0, ROCK_SCALE);
    else if (q < CRUMBLE[2]) kit.back('p29CrumbleB', rx, ry, 0, ROCK_SCALE);
    else if (q < CRUMBLE[3]) kit.back('p29CrumbleC', rx, ry, 0, ROCK_SCALE, 1 - smoothstep(CRUMBLE[2] + 0.03, CRUMBLE[3], q));
    const mark = smoothstep(MARK_AT, MARK_AT + 0.02, q) * (1 - smoothstep(CRUMBLE[0] - 0.005, CRUMBLE[0] + 0.01, q));
    if (mark > 0.01) {
      const pulse = 1 + 0.03 * Math.sin(e / 60);
      kit.back('p29BoulderMark', rx, ry, 0, ROCK_SCALE * pulse, mark);
    }
    // The ground where it stood: a faint violet scorch that lingers.
    const scar = smoothstep(CRUMBLE[2], CRUMBLE[3], q) * (1 - smoothstep(0.9, 0.98, q));
    if (scar > 0.01) kit.back('p29Scorch', rx, ry, 0, ROCK_SCALE, scar);

    // The ash: as each layer goes, flecks lift off its broken edge and drift up and away.
    const edgeY = q < CRUMBLE[1] ? -38 : q < CRUMBLE[2] ? -20 : -7;
    const crumbling = q >= CRUMBLE[0] - 0.005 && q < CRUMBLE[3] + 0.02;
    if (crumbling && kit.every(28, 'ash')) {
      for (let i = 0; i < 3; i++) {
        const x = rx + (-30 + 62 * kit.random()) * ROCK_SCALE * (edgeY < -30 ? 0.8 : 1);
        const y = ry + edgeY * ROCK_SCALE + (-10 + 16 * kit.random());
        kit.spawn({
          kind: kit.random() < 0.75 ? 'p29Ash' : 'p29AshChip',
          life: 1_000 + 700 * kit.random(),
          x,
          y,
          vx: 6 + 22 * kit.random(),
          vy: -26 - 40 * kit.random(),
          gravity: -18,
          wobble: 6 + 8 * kit.random(),
          wobbleRate: 2 + 2 * kit.random(),
          scale0: 1.3 + 0.9 * kit.random(),
          scale1: 0.2,
          spin: 90 * kit.flip(),
        });
      }
    }
    // Each layer letting go: a soft violet breath and a burst of flecks off the top of what is left.
    for (let i = 0; i < 3; i++) {
      const at = CRUMBLE[i] ?? 0;
      if (kit.once(`layer${i}`, at)) {
        const y = ry + (i === 0 ? -48 : i === 1 ? -30 : -14) * ROCK_SCALE;
        for (let j = 0; j < 14; j++) {
          kit.spawn({
            kind: 'p29Ash',
            life: 1_300 + 500 * kit.random(),
            x: rx + (-34 + 68 * kit.random()) * ROCK_SCALE,
            y: y + 10 * kit.random(),
            vx: -6 + 30 * kit.random(),
            vy: -40 - 50 * kit.random(),
            gravity: -12,
            wobble: 8,
            wobbleRate: 2.5,
            scale0: 1.6 + kit.random(),
            scale1: 0.3,
          });
        }
        // Chunks breaking off the top: they tumble down its sides, and dissolve to nothing as they fall.
        for (let j = 0; j < 5; j++) {
          const side = j % 2 === 0 ? 1 : -1;
          kit.spawn({
            kind: 'p29Chunk',
            life: 900 + 400 * kit.random(),
            x: rx + side * (6 + 22 * kit.random()) * ROCK_SCALE,
            y: y + 4,
            vx: side * (24 + 40 * kit.random()),
            vy: -30 - 50 * kit.random(),
            gravity: 420,
            floor: ry,
            bounce: 0.3,
            spin: side * (200 + 200 * kit.random()),
            scale0: (1.4 + 0.6 * kit.random()) * ROCK_SCALE * (i === 2 ? 0.7 : 1),
            scale1: 0.15,
          });
        }
      }
    }
    if (kit.once('pfft', CRUMBLE[0] + 0.01)) kit.shout('ぷしゅ…', rx - 30, ry - 110, -6, 'fxPurple', 1.4, 1_400);

    // The palm: lifted lazily toward the boulder, the other hand hanging at its side.
    if (q > 0.02 && q < 0.86) {
      const px = lerp(23, PALM_X, lift);
      const py = lerp(11, PALM_Y, lift);
      if (lift > 0.25) kit.front('p29Palm', px, py + 4, lerp(40, 14, lift), lerp(1.1, 1.35, lift));
      else kit.hand(px, py);
      // The other hand: up at the mouth for the first yawn, idle after.
      const cover = eraseYawn(q);
      kit.hand(lerp(-24, -4, cover), lerp(11, 15, cover));
    } else if (nap > 0.3) {
      // Asleep with a hand tucked under its head for a pillow.
      kit.hand(-27, 18);
    }

    // The glow gathered in the palm: a black heart with a lilac rim, wisps curling off it. Quiet.
    if (gather > 0.01) {
      const grow = smoothstep(0.33, 0.42, q);
      const flick = Math.floor(e / 90) % 2 === 0;
      kit.front(flick ? 'p29VoidA' : 'p29VoidB', ORB_X, ORB_Y, 0, (0.45 + 0.85 * grow) * (1 + 0.05 * Math.sin(e / 70)), gather);
      // A faint violet light on the hand and the body's near side.
      kit.tint('fxPurple', 0.12 * gather);
      if (kit.every(120, 'motes') && gather > 0.4) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: 'p29Ash', life: 500, x: ORB_X + 18 * Math.cos(a), y: ORB_Y + 18 * Math.sin(a), vx: -36 * Math.cos(a), vy: -36 * Math.sin(a), scale0: 0.9, scale1: 0.2 });
      }
    }
    // As the mark lands, the glow in the palm closes like a fist of light: a small pulse, nothing more.
    if (kit.once('release', MARK_AT)) {
      kit.spawn({ kind: 'p29VoidA', life: 260, x: ORB_X, y: ORB_Y, scale0: 1, scale1: 0.1 });
      // It lands like a quiet shockwave: violet ripples spreading from the boulder, and along the ground.
      kit.spawn({ kind: 'p29Ripple', life: 700, x: rx, y: ry - 28 * ROCK_SCALE, scale0: 0.6, scale1: 3.4 });
      kit.spawn({ kind: 'p29Ripple', life: 900, x: rx, y: ry - 28 * ROCK_SCALE, scale0: 0.3, scale1: 2.4 });
      kit.spawn({ kind: 'p29GroundRipple', life: 1_000, x: rx, y: ry - 1, scale0: 1, scale1: 5 });
    }

    // The yawns' lettering, the nap's bubble and z's.
    if (kit.once('yawn1', 0.07)) kit.shout('ふわぁ…', -30, -46, -8, 'paper', 1, 1_300);
    if (kit.once('yawn2', 0.78)) kit.shout('ふわぁ…', -34, -48, -8, 'paper', 1.1, 1_200);
    if (nap > 0.5 && q < 0.97) {
      const b = 0.6 + 0.5 * (0.5 + 0.5 * Math.sin(e / 520));
      kit.front('p29SleepBubble', 17, 1, 0, b, nap);
      if (kit.every(700, 'z')) kit.shout('z', 6 + 6 * kit.random(), -30, 10, 'paper', 0.9, 1_100);
    }

    return {
      mouth: yawn > 0.15 ? [0.95 * yawn, 0] : nap > 0.5 ? [0.12, 0] : lift > 0.5 ? [0.05, 0.1, 0.6] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The second golden ascension: grief, then crackling lightning.
// ═════════════════════════════════════════════════════════════════════════

const CRACKLE_MS = 8_000;
/** The little friend and its broken pinwheel, to the left in the world. */
const FRIEND_X = -88;
const FRIEND_SCALE = 0.42;
const TOY_X = -66;
/** The build, the scream, the stillness, the last soft look. */
const BUILD_FROM = 0.1;
const SCREAM = 0.43;
const STILL = 0.6;
const SOFT = 0.875;
/** Rocks the build lifts off the ground: world x, size, how high they float, when they start, whether in front. */
const FLOATERS: readonly (readonly [number, number, number, number, number])[] = [
  [-46, 1.2, 46, 0.14, 0],
  [40, 1.5, 62, 0.17, 0],
  [-82, 0.9, 30, 0.2, 0],
  [70, 1, 38, 0.22, 0],
  [-20, 0.8, 74, 0.25, 0],
  [96, 1.3, 54, 0.27, 0],
  [30, 0.7, 20, 0.3, 0],
  [-100, 1.1, 66, 0.31, 0],
];
const ARC_KINDS = ['p29ArcA', 'p29ArcB', 'p29ArcC'] as const;
/** The two jeering imps who broke the toy, to the right in the world, and how the scream throws them. */
const IMPS: readonly { x: number; scale: number; vx: number; vy: number; spin: number }[] = [
  { x: 40, scale: 1.05, vx: 230, vy: -260, spin: 620 },
  { x: 72, scale: 0.9, vx: 300, vy: -200, spin: 520 },
];
const IMP_TOSS = { x: 0, y: 0, vx: 0, vy: 0, gravity: 640, floor: GROUND, bounce: 0.32, grip: 0.6, spin: 0 };
const IMP_AT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

const crackleBuild = (q: number): number => smoothstep(BUILD_FROM, BUILD_FROM + 0.05, q) * (1 - smoothstep(SCREAM - 0.004, SCREAM, q));
const crackleScream = (q: number): number => smoothstep(SCREAM - 0.004, SCREAM, q) * (1 - smoothstep(0.55, 0.6, q));
const crackleOn = (q: number): number => smoothstep(SCREAM - 0.004, SCREAM + 0.002, q) * (1 - smoothstep(0.95, 0.99, q));
const crackleStill = (q: number): number => smoothstep(STILL - 0.02, STILL + 0.03, q) * (1 - smoothstep(SOFT, SOFT + 0.015, q));
const crackleSoft = (q: number): number => smoothstep(SOFT + 0.012, SOFT + 0.03, q);
/** Gold twice shows through the grief before it breaks. */
const crackleFlicker = (q: number): number => Math.max(bell(q, 0.31, 0.314, 0.322, 0.328), bell(q, 0.37, 0.374, 0.384, 0.39));

/**
 * The second golden ascension. A little friend sits crying over its broken
 * pinwheel while two small imps jeer at it. Head bowed, eyes lost in shadow, tears falling, fists trembling,
 * it says nothing for a long time while the sky darkens, the ground shakes
 * and rocks drift up into the air; gold flickers through it twice. Then it
 * screams: the aura bursts gold, sharp spikes and one hanging lock, and
 * crackling blue-white lightning wraps the gold; a ring of shockwave blows the
 * floating rocks away and sends the imps tumbling. It stands utterly calm, half-lidded and cold, sparks
 * snapping round it. Last, it blinks, and for a moment looks at its friend
 * with its own soft eyes.
 */
const crackleAscension: SuperpowerDef = {
  title: 'Crackle Ascension',
  ms: CRACKLE_MS,
  pose(p, { q, e, k }) {
    const look = 1 - smoothstep(BUILD_FROM, BUILD_FROM + 0.04, q);
    const build = crackleBuild(q);
    const scream = crackleScream(q);
    const on = crackleOn(q);
    const still = crackleStill(q);
    const soft = crackleSoft(q);
    // Looking down at the broken toy, sad.
    blend(p, sad, look * k);
    p.gazeX = lerp(p.gazeX, -0.8, look * k);
    p.gazeY = lerp(p.gazeY, 0.6, look * k);
    // The build: head bowed, hunched, shaking harder and harder; eyes down and pinched with grief.
    const grip = smoothstep(BUILD_FROM, SCREAM, q);
    blend(p, sad, build * k);
    blend(p, squeeze, 0.35 * build * grip * k);
    p.gazeY = lerp(p.gazeY, 0.75, build * k);
    p.gazeX = lerp(p.gazeX, -0.15, build * k);
    p.y += 2.4 * build * k;
    p.pear += 0.16 * build * k;
    p.stretch -= 0.04 * build * k;
    p.x += (0.2 + 1.1 * grip) * jitter(e, 3) * build * k;
    // The scream: stretched tall, eyes wide.
    blend(p, wide, scream * k);
    p.slant = lerp(p.slant, -14, scream * k);
    p.stretch += 0.1 * scream * k;
    p.y -= 3 * scream * k;
    p.x += 0.8 * jitter(e, 7) * scream * k;
    // The stillness: level, cold, half-lidded, looking straight ahead.
    blend(p, fierce, still * k);
    p.lid = lerp(p.lid, 0.5, still * k);
    p.gazeX = lerp(p.gazeX, 0.12, Math.min(1, still + scream) * k);
    p.gazeY = lerp(p.gazeY, 0, Math.min(1, still + scream) * k);
    p.y -= 1.6 * on * (1 - scream) * k;
    p.x += 0.25 * Math.sin(e / 23) * still * k;
    p.blush *= 1 - on * k;
    // The last look: a blink, then soft, happy eyes toward its friend.
    const blink = bell(q, SOFT, SOFT + 0.006, SOFT + 0.012, SOFT + 0.018);
    p.open *= 1 - 0.95 * blink * k;
    blend(p, happy, 0.85 * soft * k);
    p.gazeX = lerp(p.gazeX, -0.7, soft * k);
    p.gazeY = lerp(p.gazeY, 0.3, soft * k);
    p.blush = lerp(p.blush, 0.5, soft * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const build = crackleBuild(q);
    const scream = crackleScream(q);
    const on = crackleOn(q);
    const still = crackleStill(q);
    const soft = crackleSoft(q);
    const flicker = crackleFlicker(q);
    const grip = smoothstep(BUILD_FROM, SCREAM, q);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots: medium on the friend and the toy; a slow push in on the shadowed eyes; a hard cut wide
    // and low for the scream, under its white frame; a slow, deliberate push back in (most of a second)
    // for the stillness, close and leaning; medium for the last look.
    if (q < SCREAM) kit.camera(lerp(0.74, 1.5, smoothstep(0.06, SCREAM, q)), lerp(-6, 0, smoothstep(0.06, 0.25, q)));
    else if (q < SOFT) {
      const push = smoothstep(STILL - 0.04, STILL + 0.06, q);
      kit.camera(lerp(lerp(0.56, 0.64, smoothstep(SCREAM, STILL - 0.04, q)), lerp(1.3, 1.4, smoothstep(STILL + 0.06, SOFT, q)), push), lerp(30, 6, push), 0, lerp(-5, 4, push));
    } else kit.camera(0.84, -34);
    if (kit.once('cutScream', SCREAM)) kit.cut();
    kit.shake((0.3 + 1.5 * grip * grip) * build);

    // The world darkens round it.
    const dark = smoothstep(0.12, 0.36, q) * (1 - smoothstep(0.92, 0.99, q));
    if (dark > 0.01) kit.back('veilDark', 0, -30, 0, 1.6 + 0.4 * dark, 0.6 * dark);

    // The little friend, crying over the pinwheel; it ducks from the blast.
    const fx = FRIEND_X - bx;
    const fy = GROUND - 26 * FRIEND_SCALE - by;
    const duck = bell(q, SCREAM, SCREAM + 0.01, SCREAM + 0.06, SCREAM + 0.1);
    kit.front('p29Pinwheel', TOY_X - bx, GROUND - by, 0, 1.8, 1, -1);
    kit.front(q > SOFT + 0.02 ? 'buddyShut' : 'buddy', fx, fy + 2 * duck, 0, FRIEND_SCALE * (1 - 0.12 * duck), 1);

    // The imps: jeering, then uneasy as the gold shows, then thrown far off by the scream to lie dazed.
    for (let i = 0; i < IMPS.length; i++) {
      const imp = IMPS[i];
      if (!imp) continue;
      if (q < SCREAM) {
        const hop = Math.abs(Math.sin(e / 140 + i * 1.7));
        const scared = q > 0.32;
        kit.front(scared ? 'p29ImpScared' : 'p29Imp', imp.x - bx + (scared ? 0.8 * jitter(e, 20 + i) : 0), GROUND - by - (scared ? 0 : 3 * hop), 0, imp.scale);
      } else {
        IMP_TOSS.x = imp.x;
        IMP_TOSS.y = GROUND;
        IMP_TOSS.vx = imp.vx;
        IMP_TOSS.vy = imp.vy;
        IMP_TOSS.spin = imp.spin;
        const f = tossAt((q - SCREAM) * (CRACKLE_MS / 1000), IMP_TOSS, IMP_AT);
        // They lie dazed where they land, then fade away well before the end.
        const gone = smoothstep(0.82, 0.92, q);
        if (gone >= 1) continue;
        kit.front('p29ImpDazed', f.x - bx, f.y - by, f.resting ? 90 : f.rot, imp.scale * (1 - 0.3 * gone), 1 - gone);
        if (f.resting && gone < 0.3 && kit.every(500, `dizzy${i}`)) kit.spawn({ kind: 'dizzyStar', life: 500, x: f.x - bx, y: f.y - by - 14, vx: 10 * kit.flip(), vy: -10, scale0: 0.6, scale1: 0.3, spin: 200 });
      }
    }
    if (kit.once('jeer', 0.03)) kit.shout('ケケケッ', 34, -40, 8, 'fxCyan', 1, 1_200);
    if (kit.once('jeer2', 0.18)) kit.shout('ケケッ', 70, -34, 10, 'fxCyan', 0.9, 1_000);
    if (kit.once('uneasy', 0.33)) kit.shout('!?', 50, -36, 0, 'paper', 1, 800);
    if (q < SCREAM && kit.every(420, 'friendTears')) {
      for (const side of [-1, 1]) kit.spawn({ kind: 'drop', life: 600, x: fx + side * 4, y: fy - 1, vx: side * 14, vy: -14, gravity: 220, scale0: 0.35, scale1: 0.25 });
    }

    // Head bowed: its eyes lost in shadow, tears running.
    const shade = smoothstep(BUILD_FROM, BUILD_FROM + 0.06, q) * (1 - smoothstep(SCREAM - 0.002, SCREAM + 0.004, q));
    if (shade > 0.01) kit.front('p29EyeShade', 0, 0, 0, 1, shade);
    if (build > 0.5 && kit.every(560, 'tears')) kit.tear();
    if (kit.once('growl', 0.24)) kit.shout('ぐ…ぅぅ…', -46, -36, -6, 'paper', 0.9, 1_600);
    if (kit.once('rumble', 0.35)) kit.shout('ゴゴゴゴ', 30, -48, 8, 'paper', 1.1, 1_400);

    // Fists clenched at its sides, trembling; flung down and out as it screams.
    if (q > 0.02 && q < 0.985) {
      const t = 0.5 * jitter(e, 11) * grip * build;
      kit.hand(-24 - 4 * scream + t, lerp(lerp(8, 12, build), 16, scream));
      kit.hand(24 + 4 * scream + t, lerp(lerp(8, 12, build), 16, scream));
    }

    // Rocks drifting up off the ground while it builds; blown away in a ring by the scream.
    if (q < SCREAM) {
      for (let i = 0; i < FLOATERS.length; i++) {
        const f = FLOATERS[i];
        if (!f) continue;
        const up = smoothstep(f[3], f[3] + 0.16, q);
        if (up <= 0) continue;
        const x = f[0] + 1.5 * jitter(e, i);
        const y = GROUND - 4 - f[2] * up + 2 * Math.sin(e / 300 + i);
        const kind = i % 2 === 0 ? 'p29Rock' : 'p29RockB';
        if (f[4] > 0) kit.front(kind, x - bx, y - by, 20 * jitter(e * 0.3, i), f[1]);
        else kit.back(kind, x - bx, y - by, 20 * jitter(e * 0.3, i), f[1]);
      }
      if (build > 0.4 && kit.every(240, 'pebbles')) {
        kit.spawn({ kind: 'pebble', life: 1_200, x: -70 + 140 * kit.random(), y: GROUND - 1, vy: -16 - 18 * kit.random(), scale0: 0.8 + 0.5 * kit.random(), scale1: 0.6, spin: 80 * kit.flip() });
      }
    }

    // Gold showing through the grief, twice, before it breaks.
    if (flicker > 0.01) {
      kit.back('p29BlazeA', 0, 2, 0, 0.9, 0.5 * flicker);
      kit.back('p29Spikes', 0, 0, 0, 0.92, flicker);
      kit.tint('fxGold', 0.2 * flicker);
    }

    // The scream: a white frame, the burst.
    kit.flash(bell(q, SCREAM - 0.003, SCREAM, SCREAM + 0.004, SCREAM + 0.012));
    if (kit.once('burst', SCREAM)) {
      kit.jolt(10);
      kit.shout('うああああぁっ!!', -64, -78, -8, 'fxGold', 1.9, 1_900);
      kit.spawn({ kind: 'shockRing', life: 520, y: -4, scale0: 0.6, scale1: 3.6 });
      kit.spawn({ kind: 'p09DustRing', life: 900, y: GROUND - 2, scale0: 1, scale1: 6.5 });
      kit.spawn({ kind: 'p09DustRing', life: 1_200, y: GROUND - 2, scale0: 0.6, scale1: 4 });
      // The floating rocks, flung outward in a ring; they fall and lie where they land.
      for (let i = 0; i < FLOATERS.length; i++) {
        const f = FLOATERS[i];
        if (!f) continue;
        const up = smoothstep(f[3], f[3] + 0.16, q);
        const side = f[0] < 0 ? -1 : 1;
        kit.spawn({
          kind: i % 2 === 0 ? 'p29Rock' : 'p29RockB',
          life: 3_200,
          x: f[0] - bx,
          y: GROUND - 4 - f[2] * up - by,
          vx: side * (180 + 160 * kit.random()),
          vy: -(60 + 120 * kit.random()),
          gravity: 520,
          floor: GROUND - 4 - by,
          bounce: 0.4,
          spin: side * (300 + 300 * kit.random()),
          scale0: f[1],
          scale1: f[1],
        });
      }
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'p07Dust', life: 1_100, x: side * (20 + 30 * kit.random()), y: GROUND - 6, vx: side * (120 + 90 * kit.random()), vy: -10, drag: 2.4, scale0: 1.2, scale1: 3 });
      }
    }

    // The aura: a spiky gold blaze, flickering, laced with blue-white lightning.
    if (on > 0.01) {
      const flick = Math.floor(e / 60) % 2 === 0;
      const pop = q > SCREAM ? 1 + 0.3 * springAt((q - SCREAM) * (CRACKLE_MS / 1000), 2.2, 4) : 1;
      const calm = (1 - 0.18 * still) * (1 + 0.35 * scream);
      const gutter = soft > 0 && Math.floor(e / 70) % 3 === 0 ? 0.6 : 1;
      kit.back('haloGold', 0, -8, 0, (1.2 + 0.6 * scream) * pop, 0.7 * on * gutter);
      kit.back(flick ? 'p29BlazeA' : 'p29BlazeB', 0, 0, 0, (1 + 0.04 * Math.sin(e / 50)) * pop * calm, 0.95 * on * gutter, flick ? 1 : -1);
      // The hair: sharp spikes behind, stirring in the aura's wind.
      kit.back('p29Spikes', 0, -1 - 1.5 * scream, 2.5 * jitter(e * 0.6, 5) * on, 1 + 0.05 * scream, on);
      kit.tint('fxWhite', 0.12 * on);
      if (soft < 0.5) kit.eyes('fxCyan');
      // Lightning crawling over the gold: a few arcs at a time, each lasting a few frames.
      const slot = Math.floor(e / 70);
      const many = scream > 0.2 ? 5 : still > 0.2 ? 2 : 1;
      const big = 1 + 0.5 * scream;
      for (let i = 0; i < many; i++) {
        const n = slot * 7 + i * 13;
        const a = ((n * 137) % 360) * (Math.PI / 180);
        const r = (26 + ((n * 53) % 22)) * big;
        if ((n * 31) % 5 < 3) kit.back(ARC_KINDS[(n + i) % 3] ?? 'p29ArcA', r * Math.cos(a), -12 + 0.9 * r * Math.sin(a) * big, (n * 71) % 360, (0.7 + ((n * 17) % 5) * 0.08) * big, on * gutter);
      }
      if (still > 0.3 && kit.every(260, 'sparks')) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: ARC_KINDS[Math.floor(kit.random() * 3)] ?? 'p29ArcA', life: 120, x: 30 * Math.cos(a), y: -8 + 26 * Math.sin(a), rot0: 360 * kit.random(), scale0: 0.45, scale1: 0.6 });
      }
      if (still > 0.3 && kit.every(900, 'crackle')) kit.shout('バチッ', 30 + 12 * kit.random(), -44 - 10 * kit.random(), 10, 'fxCyan', 0.85, 600);
      // Now and then a bolt leaps from the aura down to the ground.
      if (scream > 0.3 && kit.every(150, 'groundBolts')) {
        const side = kit.flip();
        kit.spawn({ kind: 'p29ArcC', life: 110, x: side * (34 + 30 * kit.random()), y: GROUND - 20, rot0: side * 20, scale0: 1.3, scale1: 1.4 });
      }
      // Grit streaming up through the aura.
      if (kit.every(180, 'grit')) kit.spawn({ kind: 'pebble', life: 900, x: kit.flip() * (24 + 14 * kit.random()), y: GROUND - 2, vy: -40 - 30 * kit.random(), scale0: 0.7, scale1: 0.4, spin: 160 * kit.flip() });
      // The single lock hanging forward over the brow.
      kit.front('p29Bang', 0, 0, 2 * jitter(e * 0.5, 9) * on, 1, on);
    }

    return {
      mouth: scream > 0.05 ? [0.95 * scream, 0.1] : soft > 0.3 ? [0.1, 0.65] : build > 0.3 ? [0.14, 0, -0.4] : still > 0.3 ? [0, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The third golden ascension: the scream that takes for ever.
// ═════════════════════════════════════════════════════════════════════════

const MANE_MS = 8_500;
/** The scream runs from here to the flash; the steady form holds after it; then it runs out of breath. */
const ROAR_FROM = 0.06;
const ROAR_FLASH = 0.7;
const MANE_PANT = 0.875;
/** Plates of ground that tear loose and lift: world x, size, how high, when, which drawing. */
const PLATES: readonly (readonly [number, number, number, number, number])[] = [
  [-54, 1.2, 18, 0.22, 0],
  [58, 1.4, 24, 0.25, 1],
  [-86, 1.5, 34, 0.33, 1],
  [96, 1.3, 40, 0.36, 0],
  [-140, 1.9, 52, 0.45, 0],
  [150, 2, 60, 0.47, 1],
  [-200, 2.2, 70, 0.55, 1],
  [210, 2.3, 78, 0.57, 0],
];
/** The long scream, lettered piece by piece across the sky as it goes on and on. */
const SCREAM_BITS: readonly (readonly [number, string, number, number, number])[] = [
  [0.09, 'はぁぁ…', -40, -44, 0.9],
  [0.2, 'ああああ', 26, -60, 1.2],
  [0.32, 'あああああ', -84, -84, 1.5],
  [0.44, 'ああああああ', 40, -120, 1.9],
  [0.56, 'あああああああ', -150, -150, 2.3],
  [0.64, 'ああああああああっ!!!', -40, -190, 2.7],
];
const SCREAM_NAMES = ['bit0', 'bit1', 'bit2', 'bit3', 'bit4', 'bit5'] as const;
const PLATE_KINDS = ['p29Plate', 'p29PlateB'] as const;

const maneRoar = (q: number): number => smoothstep(ROAR_FROM, ROAR_FROM + 0.03, q) * (1 - smoothstep(ROAR_FLASH, ROAR_FLASH + 0.04, q));
/** How far into the scream: 0 at its start, 1 at the flash. */
const maneDepth = (q: number): number => smoothstep(ROAR_FROM, ROAR_FLASH, q);
const maneSteady = (q: number): number => smoothstep(ROAR_FLASH + 0.01, ROAR_FLASH + 0.05, q) * (1 - smoothstep(MANE_PANT, MANE_PANT + 0.02, q));
const manePant = (q: number): number => smoothstep(MANE_PANT, MANE_PANT + 0.02, q);
/** The gold: on from the start, guttering as it runs out of breath, gone by the end. */
const maneGold = (q: number): number => smoothstep(0.005, 0.04, q) * (1 - smoothstep(0.925, 0.965, q));
/** As the gold goes out the hair shrinks back as well as fading, so it never lingers as a dim silhouette. */
const maneShrink = (q: number): number => 1 - 0.35 * smoothstep(0.915, 0.965, q);

/**
 * The third golden ascension. Already golden, it plants its feet wide, fists
 * clenched at its sides, and screams. And screams. The ground cracks into
 * plates that lift, lightning flashes, the gold aura rises in waves, and the
 * camera pulls further and further back as the world shakes; all the while
 * its hair grows, a flood of gold spikes pouring down its back to the ground,
 * and its brow grows heavy over its eyes. A flash, and it stands in a steady
 * golden blaze with soft lightning, its great mane swaying. Then the form
 * drains it: it pants, sweating, the gold guttering out.
 */
const longHairAscension: SuperpowerDef = {
  title: 'Long-Hair Ascension',
  ms: MANE_MS,
  pose(p, { q, e, k }) {
    const roar = maneRoar(q);
    const depth = maneDepth(q);
    const steady = maneSteady(q);
    const pant = manePant(q);
    const gold = maneGold(q);
    // Planted wide and low before it starts.
    const plant = smoothstep(0.01, 0.05, q) * (1 - pant);
    p.square += 0.08 * plant * k;
    p.y += 1.2 * plant * k;
    // The scream: eyes screwed shut at first, then wide and staring as it goes on; shaking harder and harder.
    blend(p, squeeze, roar * (1 - smoothstep(0.3, 0.45, q)) * k);
    blend(p, wide, roar * smoothstep(0.3, 0.45, q) * k);
    p.slant = lerp(p.slant, -18, roar * smoothstep(0.3, 0.5, q) * k);
    p.stretch += (0.05 + 0.06 * depth) * roar * k;
    p.x += (0.3 + 1.4 * depth) * jitter(e, 4) * roar * k;
    p.y += 0.8 * jitter(e, 5) * roar * depth * k;
    // Gold and steady: heavy-lidded under the new brow, looking level and dangerous, hovering a touch.
    blend(p, fierce, steady * k);
    p.lid = lerp(p.lid, 0.55, Math.max(steady, smoothstep(0.4, 0.6, q) * roar * 0.4) * k);
    p.y -= 2 * steady * k + 0.6 * Math.sin(e / 300) * steady * k;
    p.blush *= 1 - gold * k;
    // Out of breath: sagging, eyes tired, heaving.
    blend(p, sad, 0.6 * pant * k);
    p.lid = lerp(p.lid, 0.45, pant * k);
    p.pear += 0.18 * pant * k;
    p.y += (1.6 + 1.2 * Math.sin(e / 140)) * pant * k;
    p.stretch += 0.04 * Math.sin(e / 140) * pant * k;
    p.gazeY = lerp(p.gazeY, 0.4, pant * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const roar = maneRoar(q);
    const depth = maneDepth(q);
    const steady = maneSteady(q);
    const pant = manePant(q);
    const gold = maneGold(q);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots: close on the face as the scream begins; then pulling back and back as the world shakes;
    // a medium shot of the finished form; closer for the panting.
    if (q < 0.18) kit.camera(lerp(1.15, 1.35, smoothstep(0.02, 0.18, q)), 0);
    else if (q < ROAR_FLASH) kit.camera(lerp(0.9, 0.45, smoothstep(0.18, 0.66, q)), 0, 0, 3 * Math.sin(e / 900) * depth);
    else if (q < MANE_PANT) kit.camera(0.66, 0);
    else kit.camera(0.95, 0);
    kit.shake((0.4 + 2.2 * depth * depth) * roar);

    // The sky glows amber as it goes on (warm, not a dark smudge); lightning flashes in it.
    const dark = smoothstep(0.15, 0.5, q) * (1 - smoothstep(0.88, 0.96, q));
    if (dark > 0.01) kit.back('p29WarmHaze', 0, -60, 0, 2.4 * (0.8 + 0.4 * dark), 0.5 * dark);
    if (roar > 0.5 && q > 0.2 && kit.every(lerp(900, 420, depth), 'skyBolts')) {
      const side = kit.flip();
      kit.spawn({ kind: 'skyBolt', life: 140, x: side * (60 + 120 * kit.random() * (0.4 + depth)), y: -40 - 60 * depth, scale0: 1.2 + 1.2 * depth, scale1: 1.3 + 1.2 * depth, rot0: side * 8 });
      if (kit.random() < 0.5) kit.shout('ピシャッ', side * (70 + 60 * depth), -110 - 50 * depth, side * 8, 'fxGold', 0.8 + 0.8 * depth, 500);
    }
    const skyFlash = q > 0.2 && q < ROAR_FLASH && Math.floor(e / 90) % 11 === 0 ? 1 : 0;
    if (skyFlash > 0) kit.back('veilWhite', 0, -80, 0, 2.4, 0.16);

    // The ground: a glowing crack spreading out under it, plates tearing loose and lifting, dust.
    if (q > 0.12 && q < 0.97) {
      const spread = smoothstep(0.12, 0.6, q);
      kit.back('p29GroundCrack', -bx, GROUND - by, 0, 1, 1 - smoothstep(0.9, 0.97, q), 0.7 + 2.6 * spread);
    }
    for (let i = 0; i < PLATES.length; i++) {
      const plate = PLATES[i];
      if (!plate) continue;
      const up = smoothstep(plate[3], plate[3] + 0.2, q);
      if (up <= 0) continue;
      // They lift while it screams and drop back down in the flash.
      const fall = smoothstep(ROAR_FLASH, ROAR_FLASH + 0.04, q);
      const lift = 1.7 * plate[2] * up * (1 - fall);
      const x = plate[0] + 1.2 * jitter(e, 30 + i) * roar;
      const y = GROUND - 2 - lift + Math.sin(e / 260 + i) * 1.5 * roar;
      const gone = smoothstep(ROAR_FLASH + 0.04, ROAR_FLASH + 0.1, q);
      if (gone < 1) kit.front(PLATE_KINDS[plate[4]] ?? 'p29Plate', x - bx, y - by, (i % 2 === 0 ? 1 : -1) * 18 * up + 10 * jitter(e * 0.2, i) * up, plate[1], 1 - gone);
    }
    if (roar > 0.4 && kit.every(lerp(260, 90, depth), 'grit')) {
      const x = kit.flip() * (20 + (40 + 140 * depth) * kit.random());
      kit.spawn({ kind: 'pebble', life: 1_100, x, y: GROUND - 2, vy: -40 - 70 * depth * kit.random(), scale0: 0.8 + 1.2 * depth, scale1: 0.5, spin: 200 * kit.flip() });
    }
    if (roar > 0.4 && depth > 0.3 && kit.every(400, 'dust')) {
      kit.spawn({ kind: 'p07Dust', life: 1_400, x: kit.flip() * (50 + 120 * kit.random()), y: GROUND - 6, vy: -12, vx: 10 * kit.flip(), scale0: 1.5 + 2 * depth, scale1: 3 + 3 * depth });
    }

    // The aura: rising in waves while it screams, a steady blaze after.
    if (gold > 0.01) {
      const flick = Math.floor(e / 60) % 2 === 0;
      const gutter = pant > 0 && Math.floor(e / 80) % 3 === 0 ? 0.35 : 1;
      const size = (1 + 0.5 * depth * roar + 0.35 * steady) * (1 + 0.04 * Math.sin(e / 50));
      kit.back('haloGold', 0, -10, 0, (1.3 + 0.9 * depth * roar + 0.6 * steady) * (1 - 0.3 * pant), 0.75 * gold * gutter);
      // Once the mane is long the blaze thins, so the hair reads against it.
      const thin = 1 - 0.45 * smoothstep(0.42, 0.5, q);
      kit.back(flick ? 'p29BlazeA' : 'p29BlazeB', 0, 0, 0, size * (1 - 0.25 * pant), 0.85 * gold * gutter * thin, flick ? 1 : -1);
      kit.tint('fxWhite', 0.1 * gold);
      kit.eyes('fxCyan');
      if (roar > 0.3 && kit.every(lerp(520, 260, depth), 'waves')) {
        kit.spawn({ kind: 'p29AuraWave', life: 900, y: 6, vy: -70 - 40 * depth, scale0: 0.8 + 0.4 * depth, scale1: 1.6 + 1.2 * depth });
      }
      // Lightning crawling over it: crackling hard while it screams, softly once it holds.
      const slot = Math.floor(e / 80);
      const many = roar > 0.3 ? 2 : steady > 0.3 ? 1 : 0;
      for (let i = 0; i < many; i++) {
        const n = slot * 5 + i * 11;
        if ((n * 7) % 4 === 0) continue;
        const a = ((n * 149) % 360) * (Math.PI / 180);
        const r = 30 + ((n * 41) % 24);
        kit.back(ARC_KINDS[(n + i) % 3] ?? 'p29ArcA', r * Math.cos(a), -14 + r * Math.sin(a), (n * 67) % 360, roar > 0.3 ? 0.9 : 0.6, (roar > 0.3 ? 1 : 0.6) * gold * gutter);
      }
    }

    // The hair: short golden spikes, then longer and longer, a flood of gold pouring down to the ground.
    // It hangs from the crown and swings with lag as the body shakes.
    if (gold > 0.01) {
      const sway = 3 * Math.sin(e / 520) + 2.4 * jitter(e * 0.5, 8) * roar + 4 * springAt((q - ROAR_FLASH) * (MANE_MS / 1000), 1.4, 2.2) * smoothstep(ROAR_FLASH, ROAR_FLASH + 0.005, q);
      const spikes = 1 - smoothstep(0.13, 0.19, q);
      const short = smoothstep(0.13, 0.19, q) * (1 - smoothstep(0.27, 0.33, q));
      const mid = smoothstep(0.27, 0.33, q) * (1 - smoothstep(0.42, 0.48, q));
      const long = smoothstep(0.42, 0.48, q);
      const shrink = maneShrink(q);
      if (spikes > 0.01) kit.back('p29Spikes', 0, -1, sway * 0.3, 0.95, gold * spikes);
      if (short > 0.01) kit.back('p29ManeShort', 0, -24, sway * 0.5, lerp(0.8, 1, smoothstep(0.13, 0.3, q)) * shrink, gold * short);
      if (mid > 0.01) kit.back('p29ManeMid', 0, -24, sway * 0.8, lerp(0.9, 1, smoothstep(0.27, 0.45, q)) * shrink, gold * mid);
      if (long > 0.01) kit.back('p29ManeLong', 0, -24, sway, lerp(0.9, 1.08, smoothstep(0.42, 0.66, q)) * shrink, gold * gold * long);
      // The brow grows heavy as the hair lengthens; its own brows are gone.
      const brow = smoothstep(0.3, 0.5, q) * gold;
      if (brow > 0.01) kit.front('p29Brow', 0, 0, 0, 1, brow);
    }

    // Feet planted wide, fists clenched at its sides and trembling.
    if (q > 0.01 && q < 0.985) {
      const t = 0.7 * jitter(e, 13) * roar * (0.3 + depth);
      kit.front('foot', -18, GROUND - 1, -8, 1.1);
      kit.front('foot', 18, GROUND - 1, 8, 1.1);
      if (pant > 0.3) {
        // Hands on its knees, so to speak: low and forward, heaving.
        const heave = 1.4 * Math.sin(e / 140);
        kit.hand(-20, 18 + heave);
        kit.hand(20, 18 + heave);
      } else {
        kit.hand(-28 + t, 8 + 2 * roar);
        kit.hand(28 + t, 8 + 2 * roar);
      }
    }

    // The scream, lettered piece by piece.
    for (let i = 0; i < SCREAM_BITS.length; i++) {
      const bit = SCREAM_BITS[i];
      const name = SCREAM_NAMES[i];
      if (bit && name && kit.once(name, bit[0])) kit.shout(bit[1], bit[2], bit[3], i % 2 === 0 ? -8 : 6, 'fxGold', bit[4], 1_700);
    }

    // The flash: a white-out, a jolt, a ring; the plates crash down.
    kit.flash(bell(q, ROAR_FLASH - 0.003, ROAR_FLASH, ROAR_FLASH + 0.005, ROAR_FLASH + 0.015));
    const white = bell(q, ROAR_FLASH - 0.004, ROAR_FLASH, ROAR_FLASH + 0.012, ROAR_FLASH + 0.04);
    if (white > 0.01) kit.front('veilWhite', 0, -40, 0, 3.2, white);
    if (kit.once('flash', ROAR_FLASH)) {
      kit.jolt(10);
      kit.spawn({ kind: 'shockRing', life: 600, y: -6, scale0: 0.8, scale1: 4.4 });
      kit.spawn({ kind: 'p09DustRing', life: 1_000, y: GROUND - 2, scale0: 1.2, scale1: 7 });
      kit.shout('ドンッ!!', 40, -70, 8, 'paper', 1.8, 900);
    }

    // Out of breath.
    if (kit.once('pant', MANE_PANT + 0.02)) kit.shout('ぜぇ…はぁ…', -54, -50, -6, 'paper', 1.1, 1_600);
    if (kit.once('sweat0', MANE_PANT + 0.03)) kit.sweat();
    if (kit.once('sweat1', MANE_PANT + 0.07)) kit.sweat();
    if (pant > 0.3 && kit.every(280, 'breath')) kit.spawn({ kind: 'steamPuff', life: 500, x: 4, y: 12, vx: 20, vy: -6, scale0: 0.25, scale1: 0.6 });

    const huff = 0.5 + 0.5 * Math.sin(e / 140);
    return {
      mouth: roar > 0.05 ? [0.9 + 0.1 * Math.sin(e / 90), 0.15] : pant > 0.2 ? [0.3 + 0.35 * huff, 0] : steady > 0.3 ? [0, 0] : null,
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The pink beam that turns things into sweets.
// ═════════════════════════════════════════════════════════════════════════

const CANDY_MS = 7_600;
/** The training dummy, off to the right in the world, and its size. */
const DUMMY_X = 130;
const DUMMY_SCALE = 1.3;
const DUMMY_MID_Y = GROUND - 26.6 * DUMMY_SCALE;
/** How puffed out it is for the whole move. */
const CHUBBY = 1.12;
/** The beats: aim, zap, pop, skip over, three bites, the pat and the burp, skip home. */
const AIM = 0.13;
const ZAP = 0.245;
const POP = 0.315;
const SKIP_FROM = 0.4;
const SKIP_TO = 0.5;
const BITES = [0.56, 0.62, 0.68] as const;
const BITE_NAMES = ['bite0', 'bite1', 'bite2'] as const;
const PAT = 0.74;
const BURP = 0.81;
const HOME_FROM = 0.87;
const HOME_TO = 0.96;
/** Where it stops to eat, and where the sweet comes to rest. */
const EAT_X = 92;
const SWEET_TOSS = { x: DUMMY_X, y: DUMMY_MID_Y, vx: -40, vy: -230, gravity: 620, floor: GROUND - 11, bounce: 0.45, grip: 0.7, spin: -260 };
const SWEET_AT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
/** The antenna's root on top of its puffed-out head, and its tip at rest (sprite units). */
const ANT_Y = -29;
const ANT_TIP_X = 13;
const ANT_TIP_Y = -21;
const ANT_SCALE = 1.2;

/** Where it is along the ground: skipping over in three hops, then home in two. */
function candyX(q: number): number {
  if (q < SKIP_FROM) return 0;
  if (q < SKIP_TO) {
    const t = (q - SKIP_FROM) / (SKIP_TO - SKIP_FROM);
    const hop = Math.min(2, Math.floor(t * 3));
    const within = t * 3 - hop;
    return EAT_X * ((hop + smoothstep(0, 1, within)) / 3);
  }
  if (q < HOME_FROM) return EAT_X;
  if (q < HOME_TO) {
    const t = (q - HOME_FROM) / (HOME_TO - HOME_FROM);
    const hop = Math.min(1, Math.floor(t * 2));
    const within = t * 2 - hop;
    return EAT_X * (1 - (hop + smoothstep(0, 1, within)) / 2);
  }
  return 0;
}
/** How high off the ground it is in its hops. */
function candyHop(q: number): number {
  if (q >= SKIP_FROM && q < SKIP_TO) {
    const t = ((q - SKIP_FROM) / (SKIP_TO - SKIP_FROM)) * 3;
    return Math.sin(Math.PI * (t - Math.floor(t)));
  }
  if (q >= HOME_FROM && q < HOME_TO) {
    const t = ((q - HOME_FROM) / (HOME_TO - HOME_FROM)) * 2;
    return Math.sin(Math.PI * (t - Math.floor(t)));
  }
  // A happy bounce on the spot before it notices the dummy.
  if (q < AIM) return 0.35 * Math.abs(Math.sin(q * 70));
  return 0;
}
const candyAim = (q: number): number => bell(q, AIM, AIM + 0.04, POP, POP + 0.04);
const candyEat = (q: number): number => bell(q, SKIP_TO, SKIP_TO + 0.03, PAT, PAT + 0.02);
const candyPat = (q: number): number => bell(q, PAT, PAT + 0.02, HOME_FROM - 0.01, HOME_FROM + 0.01);
/** 0..1 for each chomp: jaws open just before, shut on the bite. */
function candyChomp(q: number): number {
  let open = 0;
  for (const b of BITES) open = Math.max(open, bell(q, b - 0.025, b - 0.008, b - 0.008, b));
  return open;
}
/** How stuffed its cheeks are: from the first bite till it has swallowed. */
const candyCheeks = (q: number): number => smoothstep(BITES[0], BITES[0] + 0.01, q) * (1 - smoothstep(PAT - 0.02, PAT + 0.01, q));

/**
 * The sweet-making ray. Puffed out and gleeful, a floppy pink antenna on its
 * head, it bounces on the spot until it spies a training dummy. A grin; the
 * antenna's tip glows pink and a zig-zag pink ray zaps across with a "bzzt".
 * Pop: the dummy is a big wrapped sweet in a puff of smoke, which flies up,
 * falls and bounces. It skips over, gobbles it in three big bites (crumbs
 * flying, cheeks bulging), pats its belly, burps enormously, and skips home.
 */
const candyRayTreat: SuperpowerDef = {
  title: 'Candy Ray Treat',
  ms: CANDY_MS,
  pose(p, { q, e, k }) {
    const aim = candyAim(q);
    const eat = candyEat(q);
    const chomp = candyChomp(q);
    const cheeks = candyCheeks(q);
    const pat = candyPat(q);
    const burp = bell(q, BURP, BURP + 0.006, BURP + 0.04, BURP + 0.06);
    const hop = candyHop(q);
    // Chubby and gleeful the whole time.
    p.pear += 0.22 * k;
    p.square += 0.08 * k;
    blend(p, happy, (1 - aim) * (1 - burp) * k);
    p.blush = lerp(p.blush, 0.7, k);
    // Where it is: skipping along, squashing as it lands.
    p.x += candyX(q) * k;
    p.y -= 12 * hop * k;
    p.stretch += (0.08 * hop - 0.06 * (1 - hop) * (hop > 0 || q < AIM ? 1 : 0)) * k;
    // The aim: a mischievous squint at the dummy, head tipped so the antenna points at it.
    blend(p, fierce, 0.5 * aim * k);
    p.lid = lerp(p.lid, 0.35, aim * k);
    p.gazeX = lerp(p.gazeX, 0.95, aim * k);
    p.rot += 9 * aim * k;
    // Eating: eyes shut in bliss, a bob with each bite.
    p.gazeX = lerp(p.gazeX, 0.3, eat * k);
    p.y += 2 * chomp * k;
    p.stretch -= 0.05 * chomp * k;
    p.square += 0.1 * cheeks * k;
    // The pat: fuller still; the burp: thrown back, eyes wide.
    p.pear += 0.08 * pat * k;
    blend(p, wide, burp * k);
    p.rot -= 8 * burp * k;
    p.stretch += 0.06 * burp * k;
    p.x += 0.6 * Math.sin(e / 40) * burp * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const aim = candyAim(q);
    const eat = candyEat(q);
    const chomp = candyChomp(q);
    const cheeks = candyCheeks(q);
    const pat = candyPat(q);
    const bx = kit.body.x;
    const by = kit.body.y;
    kit.grow(CHUBBY);

    // The shots: medium on it bouncing; wide for the zap and the sweet; following it over;
    // close on the feast; back to medium as it skips home.
    // The push in for the feast starts during the last hop and is driven slowly (half a second), so the
    // spring follows it smoothly instead of lurching.
    const feast = smoothstep(SKIP_TO - 0.04, SKIP_TO + 0.026, q);
    if (q < AIM) kit.camera(0.95, 10);
    else if (q < SKIP_FROM) kit.camera(0.62, 62);
    else if (q < HOME_FROM) kit.camera(lerp(0.8, 1.15, feast), lerp(70, EAT_X + 6, feast));
    else kit.camera(0.9, 30);

    // The dummy, then the sweet it becomes: it flies up out of the puff, falls, bounces and lies there.
    const dx = DUMMY_X - bx;
    if (q < POP) {
      const struck = q > ZAP ? 1.2 * Math.sin(e / 20) : 0;
      kit.back('sackDummy', dx + struck, DUMMY_MID_Y - by, struck, DUMMY_SCALE);
    }
    let sweetX = 0;
    let sweetY = 0;
    const held = q >= SKIP_TO + 0.03 && q < BITES[2] + 0.02;
    if (q >= POP && q < SKIP_TO + 0.03) {
      const f = tossAt((q - POP) * (CANDY_MS / 1000), SWEET_TOSS, SWEET_AT);
      sweetX = f.x - bx;
      sweetY = f.y - by;
      kit.front('p29Sweet', sweetX, sweetY, f.rot, 1, 1);
      if (f.bounces >= 1 && kit.once('sweetLand', 0)) {
        kit.jolt(2);
        kit.shout('ぽよん', f.x - bx - 10, f.y - by - 30, -6, 'fxPink', 0.9, 700);
        kit.spawn({ kind: 'p07Dust', life: 600, x: f.x - bx, y: GROUND - 4 - by, scale0: 0.7, scale1: 1.6 });
      }
    }
    // Held up to its mouth in both hands while it eats: whole, bitten, a stub, gone.
    if (held) {
      const lift = smoothstep(SKIP_TO + 0.03, SKIP_TO + 0.06, q);
      const hx = lerp(22, 14, lift);
      const hy = lerp(GROUND - 11, 9, lift) - 2 * chomp;
      const kind = q < BITES[0] ? 'p29Sweet' : q < BITES[1] ? 'p29SweetBitten' : 'p29SweetStub';
      kit.front(kind, hx, hy, -10, 0.85, 1);
      kit.hand(hx - 12, hy + 4);
      kit.hand(hx + 12, hy + 4);
    }

    // The antenna: rooted on top of the head, flopping with lag; tipped toward the dummy while it aims.
    const flop = 10 * Math.sin(e / 180) * (1 - aim) + 14 * springAt((q - POP) * (CANDY_MS / 1000), 2.5, 3) * smoothstep(POP, POP + 0.002, q);
    const tilt = 34 * aim + flop + 18 * candyHop(q);
    kit.back('p29Antenna', 1, ANT_Y, tilt, ANT_SCALE);
    const rad = (tilt * Math.PI) / 180;
    const tipX = 1 + ANT_SCALE * (ANT_TIP_X * Math.cos(rad) - ANT_TIP_Y * Math.sin(rad));
    const tipY = ANT_Y + ANT_SCALE * (ANT_TIP_X * Math.sin(rad) + ANT_TIP_Y * Math.cos(rad));
    // The tip glows pink before it fires.
    const glow = smoothstep(AIM + 0.03, ZAP, q) * (1 - smoothstep(POP, POP + 0.02, q));
    if (glow > 0.01) kit.front('p29TipGlow', tipX, tipY, e / 6, 0.4 + 0.6 * glow + 0.1 * Math.sin(e / 40), glow);

    // The ray: a zig-zag of pink light, flickering, from the antenna's tip to the dummy.
    const ray = bell(q, ZAP, ZAP + 0.006, POP - 0.008, POP);
    if (ray > 0.01) {
      const tx = dx;
      const ty = DUMMY_MID_Y - by;
      const len = Math.hypot(tx - tipX, ty - tipY);
      const ang = (Math.atan2(ty - tipY, tx - tipX) * 180) / Math.PI;
      const reach = smoothstep(ZAP, ZAP + 0.008, q);
      const flick = Math.floor(e / 45) % 2 === 0;
      kit.front(flick ? 'p29ZapA' : 'p29ZapB', tipX, tipY, ang, 0.8 + 0.15 * Math.sin(e / 30), ray, (len / 100) * reach / 0.8);
      if (reach > 0.9) kit.front('p29ZapHit', tx, ty, e / 3, 0.9 + 0.2 * Math.sin(e / 25), ray);
      kit.tint('fxPink', 0.12 * ray);
    }
    if (kit.once('line', AIM + 0.04)) kit.shout('あめになっちゃえー!', -40, -66, -6, 'fxPink', 1.2, 1_600);
    if (kit.once('zap', ZAP)) {
      kit.shout('ビビビッ', DUMMY_X - bx - 60, -60, 8, 'fxPink', 1.4, 900);
      kit.jolt(1.5);
    }
    // Pop: a puff of smoke and pink sparkles where the dummy was.
    if (kit.once('pop', POP)) {
      kit.jolt(3);
      kit.shout('ポンッ!', DUMMY_X - bx + 10, DUMMY_MID_Y - by - 44, 10, 'paper', 1.6, 900);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        kit.spawn({ kind: 'smokePuff', life: 900, x: dx + 10 * Math.cos(a), y: DUMMY_MID_Y - by + 8 * Math.sin(a), vx: 50 * Math.cos(a), vy: 40 * Math.sin(a) - 10, drag: 3, scale0: 1.4, scale1: 2.4 });
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        kit.spawn({ kind: 'pinkStar', life: 700, x: dx, y: DUMMY_MID_Y - by, vx: 70 * Math.cos(a), vy: 70 * Math.sin(a), drag: 3, scale0: 1, scale1: 0.4, spin: 200 });
      }
    }

    // The skip: little puffs of dust where it lands; a hum.
    if (kit.once('hum', 0.02)) kit.shout('♪', 30, -44, 10, 'fxPink', 1.2, 900);
    if (kit.once('hum2', SKIP_FROM + 0.01)) kit.shout('ルン♪', -10, -54, -8, 'fxPink', 1.1, 900);

    // Three big bites: jaws, a chomp, crumbs flying and falling.
    for (let i = 0; i < BITES.length; i++) {
      const at = BITES[i] ?? 0;
      const name = BITE_NAMES[i];
      if (name && kit.once(name, at)) {
        kit.jolt(1.2);
        kit.shout(i === 2 ? 'ガブッ!' : 'もぐっ', 30 + 8 * i, -50 - 6 * i, 8, 'paper', 1 + 0.15 * i, 700);
        for (let j = 0; j < 7; j++) {
          kit.spawn({
            kind: j % 2 === 0 ? 'p29Crumb' : 'p29CrumbW',
            life: 1_100,
            x: 10 + 6 * kit.random(),
            y: 6,
            vx: -30 + 64 * kit.random(),
            vy: -60 - 80 * kit.random(),
            gravity: 520,
            floor: GROUND - 1 - by,
            bounce: 0.3,
            spin: 400 * kit.flip(),
            scale0: 1.1,
            scale1: 0.6,
          });
        }
      }
    }
    if (cheeks > 0.01) {
      const chew = 1 + 0.06 * Math.sin(e / 70);
      kit.front('p29Cheeks', 0, 0, 0, chew, cheeks);
      if (kit.once('munch', BITES[2] + 0.02)) kit.shout('もぐもぐ', -56, -40, -8, 'paper', 1, 1_100);
    }

    // The pat, and an enormous burp.
    if (pat > 0.01) {
      const tap = Math.abs(Math.sin(e / 90));
      kit.hand(-14, 20 - 3 * tap);
      kit.hand(16, 18 - 3 * tap);
      if (kit.every(180, 'pats') && q < BURP - 0.01) kit.letter('ぽん', 26, 14, 8);
    } else if (!held && q > 0.01 && q < 0.985) {
      // Arms up with glee while it bounces and skips; one out, pointing, while it aims.
      const glee = 1 - aim;
      const lift = 3 * Math.sin(e / 120);
      kit.hand(-27, lerp(2 + lift, 8, aim));
      kit.hand(lerp(27, 32, aim), lerp(2 - lift, 4, aim) - 4 * glee * candyHop(q));
    }
    if (kit.once('burp', BURP)) {
      kit.jolt(3);
      kit.shout('げぇ〜っぷ!!', -40, -66, -8, 'fxPink', 1.7, 1_400);
      // The burp's cloud billows out off to the side and up, clear of its face.
      kit.spawn({ kind: 'steamPuff', life: 650, x: 30, y: -8, vx: 16, vy: -50, drag: 1.5, scale0: 0.8, scale1: 1.6 });
      kit.spawn({ kind: 'pinkStar', life: 600, x: 36, y: -14, vx: 30, vy: -50, drag: 2, scale0: 0.8, scale1: 0.3 });
    }
    // Dust as it lands from each hop.
    if (candyHop(q) < 0.05 && ((q > SKIP_FROM && q < SKIP_TO) || (q > HOME_FROM && q < HOME_TO)) && kit.every(200, 'hopDust')) {
      kit.spawn({ kind: 'dust', life: 360, x: -8, y: GROUND - 2, vx: -24, scale0: 0.7, scale1: 1.4 });
    }

    const burp = bell(q, BURP, BURP + 0.006, BURP + 0.04, BURP + 0.06);
    return {
      mouth: burp > 0.05 ? [burp, 0.1] : chomp > 0.05 ? [0.9 * chomp, 0.2] : cheeks > 0.3 ? [0.05, 0.5] : aim > 0.3 ? [0.15, 0.9, 0.6] : eat > 0.3 ? [0.1, 0.8] : [0.25, 0.9],
      head: null,
    };
  },
};

// ═════════════════════════════════════════════════════════════════════════
// The last stand: a dome of white-gold light, and a sooty survivor.
// ═════════════════════════════════════════════════════════════════════════

const BLAST_MS = 8_500;
/** The two little ones behind it, to the left in the world. */
const KIDS: readonly (readonly [number, number])[] = [
  [-48, 0.42],
  [-72, 0.36],
];
/** The great pink blob it faces, off to the right. */
const BLOB_X = 112;
const BLOB_SCALE = 1.15;
/** The beats. */
const LOOK = 0.03;
const HUG = 0.1;
const TAP = 0.19;
const AWAY = 0.22;
const FACE = 0.31;
const BUILD = 0.37;
const BLAST = 0.6;
const CLEAR = 0.7;
const COUGH = 0.775;
const BLINK = 0.83;
const DUST = 0.86;
const PROUD = 0.92;

const blastLook = (q: number): number => bell(q, LOOK, LOOK + 0.03, TAP + 0.03, FACE);
const blastHug = (q: number): number => bell(q, HUG, HUG + 0.025, TAP, TAP + 0.025);
const blastBrace = (q: number): number => bell(q, FACE, FACE + 0.03, BLAST, BLAST + 0.01);
const blastBuild = (q: number): number => smoothstep(BUILD, BLAST, q);
/** The sooty aftermath, from the moment the white clears. */
const blastSoot = (q: number): number => smoothstep(CLEAR - 0.02, CLEAR, q);
const blastBlank = (q: number): number => blastSoot(q) * (1 - smoothstep(BLINK, BLINK + 0.012, q));
const blastProud = (q: number): number => smoothstep(PROUD, PROUD + 0.03, q);
/** The white: the dome swallows everything, holds, then clears. */
const blastWhite = (q: number): number => smoothstep(BLAST + 0.02, BLAST + 0.05, q) * (1 - smoothstep(CLEAR - 0.03, CLEAR + 0.02, q));

/**
 * The last stand. It glances back over its shoulder at two little ones with a
 * calm smile, draws them into a hug, then a gentle tap on the back of the
 * neck and they drop off; they float away to safety, out of it. It turns to
 * face a great pink blob and braces. White-gold light breaks out through
 * cracks in its body, its aura climbs into a pillar, the sky goes white, and
 * it screams for a long time. A vast golden-white dome swallows everything.
 * When the white clears there is a crater and smoke, and in the middle of it
 * the little round thing, soot-black and frazzled, blank-eyed. It coughs a
 * puff of smoke, blinks, is astonished to be alive, and dusts itself off with
 * enormous dignity.
 */
const lastBlastStand: SuperpowerDef = {
  title: 'Last Blast Stand',
  ms: BLAST_MS,
  pose(p, { q, e, k }) {
    const look = blastLook(q);
    const hug = blastHug(q);
    const brace = blastBrace(q);
    const build = blastBuild(q);
    const soot = blastSoot(q);
    const blank = blastBlank(q);
    const proud = blastProud(q);
    const after = soot * (1 - blank);
    // Over its shoulder at the little ones: a calm, soft look.
    blend(p, happy, 0.85 * look * (1 - hug) * k);
    p.gazeX = lerp(p.gazeX, -0.9, look * k);
    p.gazeY = lerp(p.gazeY, 0.35, look * k);
    p.rot -= 6 * look * k;
    // The hug: a step back and a lean into them, eyes shut.
    p.x -= 14 * hug * k;
    p.rot -= 10 * hug * k;
    blend(p, happy, hug * k);
    // Braced to face the blob: low, square, fierce; straining harder as the light breaks out.
    p.gazeX = lerp(p.gazeX, 0.85, brace * k);
    p.gazeY = lerp(p.gazeY, -0.1, brace * k);
    blend(p, fierce, brace * (1 - build) * k);
    blend(p, squeeze, brace * build * (1 - smoothstep(0.5, 0.56, q)) * k);
    blend(p, wide, brace * smoothstep(0.5, 0.56, q) * k);
    p.y += 2.4 * brace * k;
    p.square += 0.1 * brace * k;
    p.stretch += 0.08 * smoothstep(0.5, 0.56, q) * brace * k;
    p.x += (0.2 + 1.6 * build) * jitter(e, 6) * brace * k;
    // Blank, round eyes in a sooty face.
    blend(p, round, blank * k);
    p.gazeX = lerp(p.gazeX, 0, blank * k);
    p.gazeY = lerp(p.gazeY, 0, blank * k);
    p.x += 0.5 * Math.sin(e / 30) * bell(q, COUGH - 0.005, COUGH, COUGH + 0.02, COUGH + 0.03) * k;
    // Astonished, then a look down at itself, then proud: chin up, eyes half shut.
    blend(p, wide, after * (1 - proud) * k);
    p.gazeY = lerp(p.gazeY, 0.7, bell(q, BLINK + 0.01, BLINK + 0.02, DUST + 0.04, PROUD) * k);
    blend(p, halfLid, proud * k);
    blend(p, happy, 0.2 * proud * k);
    p.rot -= 7 * proud * k;
    p.gazeX = lerp(p.gazeX, -0.4, proud * k);
    p.gazeY = lerp(p.gazeY, -0.35, proud * k);
    p.stretch += 0.05 * proud * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const look = blastLook(q);
    const hug = blastHug(q);
    const brace = blastBrace(q);
    const build = blastBuild(q);
    const soot = blastSoot(q);
    const blank = blastBlank(q);
    const proud = blastProud(q);
    const white = blastWhite(q);
    const bx = kit.body.x;
    const by = kit.body.y;

    // The shots: medium on it and the little ones; a two-shot with the blob that creeps in a touch as the
    // light breaks out (the blob stays whole in frame); a hard cut under the blast's flash to the wide
    // shot of the crater; in to medium for the dusting-off.
    if (q < FACE) kit.camera(0.86, -22);
    else if (q < BLAST) kit.camera(lerp(0.56, 0.6, smoothstep(BUILD, BLAST - 0.04, q)), lerp(62, 56, smoothstep(BUILD, BLAST - 0.04, q)));
    else if (q < DUST) kit.camera(0.62, 0);
    else kit.camera(0.95, 0);
    if (kit.once('cutBlast', BLAST)) kit.cut();
    kit.shake((0.3 + 2.2 * build * build) * brace);

    // The little ones: looking up at it; hugged; tapped asleep; floating away to safety, out of it.
    for (let i = 0; i < KIDS.length; i++) {
      const kid = KIDS[i];
      if (!kid) continue;
      const away = smoothstep(AWAY, FACE + 0.02, q);
      if (away >= 1) continue;
      const x = kid[0] - 60 * away * (1 + 0.4 * i) - bx;
      const y = GROUND - 26 * kid[1] - 50 * away * away - 3 * Math.sin(e / 300 + i) * away - by;
      const out = q > TAP + 0.005;
      kit.front(out ? 'buddyShut' : 'buddy', x, y, out ? -14 + 6 * Math.sin(e / 400 + i) : 0, kid[1], 1 - smoothstep(0.75, 1, away));
      if (out && away > 0.05 && kit.every(260, `kidGlow${i}`)) kit.spawn({ kind: 'pinkTwinkle', life: 500, x: x + 10 * kit.flip(), y: y - 8, vy: -14, scale0: 0.5, scale1: 0.2 });
    }
    if (kit.once('tap', TAP)) {
      kit.shout('トン', -44, -30, -8, 'paper', 0.9, 700);
      kit.spawn({ kind: 'dizzyStar', life: 600, x: -46, y: -6, vx: -10, vy: -20, scale0: 0.6, scale1: 0.3, spin: 180 });
      kit.spawn({ kind: 'dizzyStar', life: 600, x: -66, y: 0, vx: -10, vy: -20, scale0: 0.5, scale1: 0.3, spin: -180 });
    }

    // Its hands: hanging easy; round the little one in the hug; the tap; fists clenched as it braces.
    if (q > 0.01 && q < 0.985) {
      if (hug > 0.05) {
        kit.hand(lerp(-24, -40, hug), lerp(10, 2, hug));
        const chop = bell(q, TAP - 0.02, TAP - 0.006, TAP, TAP + 0.015);
        kit.hand(lerp(22, -30, hug), lerp(10, -10 - 6 * chop, hug));
      } else if (brace > 0.05) {
        const t = 0.6 * jitter(e, 14) * build;
        kit.hand(-26 + t, 8 - 2 * build);
        kit.hand(26 + t, 8 - 2 * build);
      } else if (soot > 0.5) {
        // Brushing itself off, briskly, then hands on hips.
        const brush = bell(q, DUST, DUST + 0.01, PROUD, PROUD + 0.01);
        const flick = Math.sin(e / 45);
        kit.hand(lerp(-25, -14 + 6 * flick, brush), lerp(12, 4 + 8 * flick, brush));
        kit.hand(lerp(25, 18 - 6 * flick, brush), lerp(12, 10 - 6 * flick, brush));
      } else {
        kit.hand(-24, 11);
        kit.hand(24, 11);
      }
    }

    // The blob: looming far off to the right while it braces; gone in the white.
    if (q > FACE - 0.04 && q < BLAST + 0.03) {
      const wob = 1 + 0.02 * Math.sin(e / 200);
      kit.back('p29Blob', BLOB_X - bx, GROUND - by, 0, BLOB_SCALE * wob, 1 - smoothstep(BLAST, BLAST + 0.03, q));
    }

    // The light breaking out: cracks of white-gold across the body, the aura climbing into a pillar, the sky whitening.
    const seep = smoothstep(BUILD, BUILD + 0.08, q) * (1 - smoothstep(BLAST + 0.01, BLAST + 0.03, q));
    if (seep > 0.01) {
      const flick = Math.floor(e / 70) % 2 === 0;
      // The sky lit gold from it, whitening only at the very end.
      kit.back('haloGold', 0, -40, 0, 1.6 + 3 * build, 0.55 * build);
      kit.back('veilWhite', 0, -40, 0, 3, 0.9 * smoothstep(0.54, BLAST, q));
      kit.back('p29Pillar', 0, GROUND, -90, 0.5 + 0.9 * build, seep * (0.5 + 0.5 * build), 0.42 + 0.45 * build);
      kit.back('haloGold', 0, -6, 0, 1.2 + 1.4 * build + 0.05 * Math.sin(e / 40), seep);
      kit.back(flick ? 'p29BlazeA' : 'p29BlazeB', 0, 0, 0, 1 + 0.3 * build, 0.7 * seep, flick ? 1 : -1);
      kit.front(flick ? 'p29SeepA' : 'p29SeepB', 0, 0, 0, 1, Math.min(1, seep * (0.4 + build)));
      kit.tint('fxWhite', 0.15 + 0.35 * build * seep);
      if (build > 0.2 && kit.every(lerp(220, 70, build), 'motes')) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: 'spark', life: 420, x: 26 * Math.cos(a), y: 26 * Math.sin(a), vx: 90 * Math.cos(a), vy: 90 * Math.sin(a) - 20, scale0: 0.9, scale1: 0.3 });
      }
      if (build > 0.3 && kit.every(260, 'grit')) kit.spawn({ kind: 'pebble', life: 900, x: kit.flip() * (28 + 30 * kit.random()), y: GROUND - 2, vy: -50 - 50 * build, scale0: 0.8, scale1: 0.4, spin: 200 });
    }
    if (kit.once('scream', 0.47)) kit.shout('うおおおおおっ!!', -70, -70, -8, 'fxGold', 1.7, 2_000);
    if (kit.once('brace', FACE + 0.02)) kit.shout('ザッ', 30, -30, 8, 'paper', 1, 600);

    // The release: an impact frame, the dome rushing out over everything, a white-out.
    kit.flash(bell(q, BLAST - 0.004, BLAST, BLAST + 0.006, BLAST + 0.02));
    // The dome swells to a bit more than the frame, then melts into the white-out rather than growing on.
    const dome = smoothstep(BLAST, BLAST + 0.06, q);
    const domeFade = 1 - smoothstep(BLAST + 0.05, CLEAR - 0.03, q);
    if (dome > 0 && domeFade > 0.01) {
      kit.back('p29Dome', -bx, GROUND - by, 0, 0.3 + 1.0 * dome, domeFade);
      kit.front('p29Dome', -bx, GROUND - by, 0, 0.2 + 0.95 * smoothstep(BLAST + 0.015, BLAST + 0.07, q), 0.8 * smoothstep(BLAST + 0.01, BLAST + 0.03, q) * domeFade);
    }
    if (white > 0.01) kit.front('veilWhite', -bx, -40 - by, 0, 4, white);
    if (kit.once('blast', BLAST)) {
      kit.jolt(10);
      kit.shout('ドォォン!!', 40, -100, 8, 'fxOrange', 2.6, 1_400);
      kit.spawn({ kind: 'shockRing', life: 700, y: -4, scale0: 1, scale1: 6 });
    }

    // The aftermath: the crater, smoke drifting up, the soot.
    if (soot > 0.01) {
      kit.back('p29Crater', -bx, GROUND - by, 0, 1.5, soot);
      kit.back('p29Frazzle', 0, -1, 2 * Math.sin(e / 260), 1, soot * (1 - smoothstep(0.97, 0.99, q)));
      kit.tint('fxBlack', lerp(0.72, 0.4, smoothstep(DUST, PROUD + 0.02, q)) * soot);
      if (blank > 0.3) kit.eyes('paper');
      if (q < 0.95 && kit.every(300, 'smoke')) {
        const side = kit.flip();
        kit.spawn({ kind: 'p07Dust', life: 1_600, x: side * (50 + 70 * kit.random()), y: GROUND - 10, vx: 8 * side, vy: -34, scale0: 1.4, scale1: 3 });
      }
      if (kit.every(420, 'wisps') && q < 0.97) kit.spawn({ kind: 'p09Wisp', life: 1_200, x: -10 + 20 * kit.random(), y: -30, vy: -18, scale0: 0.8, scale1: 1.2 });
    }
    if (kit.once('clear', CLEAR)) {
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: i < 2 ? 'smokePuff' : 'p07Dust', life: 1_500, x: side * (40 + 30 * i), y: GROUND - 16, vx: side * 30, vy: -60, drag: 0.8, scale0: i < 2 ? 1.6 : 3, scale1: i < 2 ? 2.6 : 5 });
      }
    }
    if (kit.once('cough', COUGH)) {
      kit.shout('ケホッ', 22, -34, 8, 'paper', 1.1, 800);
      kit.spawn({ kind: 'smokePuff', life: 900, x: 4, y: 12, vx: 30, vy: -30, drag: 1.5, scale0: 0.5, scale1: 1.3 });
    }
    if (kit.once('blink', BLINK + 0.012)) kit.shout('!?', 24, -40, 6, 'paper', 1.1, 700);
    // Soot flakes falling as it brushes itself off.
    const brushing = q > DUST && q < PROUD;
    if (brushing && kit.every(90, 'flakes')) {
      kit.spawn({ kind: 'pebble', life: 900, x: -18 + 36 * kit.random(), y: 4 + 10 * kit.random(), vx: 30 * kit.flip(), vy: -20, gravity: 300, floor: GROUND - by, bounce: 0.2, scale0: 0.5, scale1: 0.4 });
      kit.spawn({ kind: 'smokePuff', life: 500, x: -16 + 32 * kit.random(), y: 8, vy: -10, scale0: 0.25, scale1: 0.6 });
    }
    if (kit.once('pat', DUST + 0.01)) kit.shout('パッパッ', -50, -36, -8, 'paper', 0.95, 900);
    if (kit.once('proud', PROUD + 0.01)) kit.shout('フン!', 28, -50, 8, 'paper', 1.4, 1_100);

    const scream = bell(q, 0.47, 0.49, BLAST, BLAST + 0.02);
    return {
      mouth: scream > 0.05 ? [0.95 * scream, 0.15] : look > 0.3 && hug < 0.3 ? [0.04, 0.8] : blank > 0.3 ? [0.25, 0] : proud > 0.3 ? [0, 0.3, -0.7] : brace > 0.3 ? [0.1, 0] : null,
      head: null,
    };
  },
};

export const SUPERPOWERS_29: Record<string, SuperpowerDef> = { destructionPalm, crackleAscension, longHairAscension, candyRayTreat, lastBlastStand };
