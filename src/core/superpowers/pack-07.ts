/**
 * Superpower pack 07. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * pack-00.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Three moves of quiet young sorcerers (two hounds out of a shadow puppet, a
 * cut measured to the tenth, a spoken command), a banked rifle shot with a
 * parrot on its head, and a sentimental strongman's sparkling poses.
 *
 * Every beat is worked out in milliseconds and turned into a fraction of the
 * move, so the fast things (a flash, a strike, a snap) keep their real speed.
 */
import { blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt } from '../physics';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const TAU = Math.PI * 2;
const DEG = 180 / Math.PI;
/** A zoom between `a` and `b`, eased evenly in log space (so a push in and a pull out feel alike). */
const zoomTo = (a: number, b: number, u: number): number => a * Math.pow(b / a, u);
/** Where the ledge it stands on is, in body units. */
const GROUND = 26;

// ─────────────────────────────────────────────────────────────────────────────
// Two hounds out of a shadow puppet.
// ─────────────────────────────────────────────────────────────────────────────

const HOUND_MS = 8_000;
const hq = (ms: number): number => ms / HOUND_MS;
/** Where each wolf stands, either side of it and a step behind, and how big: twice its height at the ears. */
const WOLF_X = 44;
const WOLF_SIZE = 1.55;
/** The body is drawn a little narrower than it is tall: long-legged and lean. */
const LEAN = 0.86;
/** Where a wolf's head sits on its body, facing +x, at size 1; how big the head is drawn; where its nose is on the head. */
const NECK = { x: 20, y: -44 };
const HEAD_SIZE = 1.25;
const SNOUT = 24;
const RISE = hq(3_000);
const HOWL = hq(4_550);
const LICK = hq(5_850);
/** Where the black one stands, turned round, to lick its face. */
const LICK_X = 90;
/** How wide a column of shadow is, whatever its height. */
const SURGE_W = 128;

const HOUND = { sign: 0, puppet: 0, cast: 0, spread: 0, still: 0, rise: 0, grow: 0, white: 0, surge: 0, growl: 0, howl: 0, turn: 0, lunge: 0, over: 0, up: 0 };

function houndBeats(q: number): typeof HOUND {
  HOUND.sign = smoothstep(hq(250), hq(700), q) * (1 - smoothstep(hq(2_850), hq(3_100), q));
  HOUND.puppet = smoothstep(hq(650), hq(720), q) * (1 - smoothstep(hq(2_850), hq(2_920), q));
  HOUND.cast = smoothstep(hq(1_500), hq(1_900), q) * (1 - smoothstep(hq(6_900), hq(7_100), q));
  HOUND.spread = smoothstep(hq(1_900), hq(2_700), q) * (1 - smoothstep(hq(7_250), hq(7_750), q));
  HOUND.still = bell(q, hq(2_600), hq(2_700), RISE - hq(20), RISE);
  // Out of the column they come, a touch small, and swell to their full size.
  HOUND.rise = smoothstep(RISE + hq(60), RISE + hq(260), q) * (1 - smoothstep(hq(6_980), hq(7_080), q));
  HOUND.grow = q < RISE + hq(60) ? 0 : 1 - springAt(((q - RISE - hq(60)) * HOUND_MS) / 1_000, 1.6, 5) * 0.2;
  HOUND.white = smoothstep(RISE + hq(450), RISE + hq(900), q);
  // The columns of shadow: up out of the pool, then falling away off the wolves; and again as they go.
  HOUND.surge = Math.max(
    smoothstep(RISE - hq(20), RISE + hq(110), q) * (1 - smoothstep(RISE + hq(240), RISE + hq(820), q)),
    smoothstep(hq(6_840), hq(6_980), q) * (1 - smoothstep(hq(7_080), hq(7_500), q)),
  );
  HOUND.growl = bell(q, hq(3_700), hq(3_900), HOWL - hq(150), HOWL);
  HOUND.howl = bell(q, HOWL - hq(100), HOWL + hq(100), hq(5_150), hq(5_350));
  HOUND.turn = smoothstep(hq(5_350), hq(5_500), q) * (1 - smoothstep(hq(6_550), hq(6_750), q));
  HOUND.lunge = bell(q, hq(5_500), LICK - hq(60), LICK + hq(160), hq(6_350));
  // Bowled clean over onto its back, feet in the air; then it bounces back up.
  HOUND.over = smoothstep(LICK + hq(60), LICK + hq(330), q) * (1 - smoothstep(hq(7_150), hq(7_400), q));
  HOUND.up = q < hq(7_400) ? 0 : springAt(((q - hq(7_400)) * HOUND_MS) / 1_000, 2.4, 6);
  return HOUND;
}

/** Where the last wolf drawn has its nose this frame (body-relative), for the tongue. */
const NOSE = { x: 0, y: 0 };

/**
 * A wolf standing at world `x`, facing `face` (1 is +x), drawn behind the
 * body or in front of it. Out of the shadow it comes up black; the white
 * one's colour floods in after.
 */
function drawWolf(kit: SuperKit, white: number, x: number, face: number, s: number, headRot: number, open: boolean, opacity: number, behind: boolean): void {
  const put = behind ? kit.back : kit.front;
  const gx = x - kit.body.x;
  const gy = GROUND - kit.body.y;
  const hx = gx + face * NECK.x * s * LEAN;
  const hy = gy + NECK.y * s;
  const rot = face * headRot;
  const hs = s * HEAD_SIZE;
  put('p07WolfBodyB', gx, gy, 0, s, opacity, face * LEAN);
  put(open ? 'p07WolfOpenB' : 'p07WolfHeadB', hx, hy, rot, hs, opacity, face);
  if (white > 0.01) {
    put('p07WolfBodyW', gx, gy, 0, s, opacity * white, face * LEAN);
    put(open ? 'p07WolfOpenW' : 'p07WolfHeadW', hx, hy, rot, hs, opacity * white, face);
  }
  // The nose, turned with the head.
  const r = rot / DEG;
  const lx = face * SNOUT * hs;
  const ly = 2 * hs;
  NOSE.x = hx + lx * Math.cos(r) - ly * Math.sin(r);
  NOSE.y = hy + lx * Math.sin(r) + ly * Math.cos(r);
}

/**
 * The shadow puppet. Calm, eyes narrowed, it lays its hands one on the other
 * into a dog's head, thumbs up for ears. Its shadow on the ground answers: the
 * same dog's head, which spreads into a black pool under it and either side.
 * Shadow surges up out of the pool in two great columns and falls away off two
 * wolves twice its height, one white and one black, a different mark on each
 * brow, standing either side of it and a step behind. They growl, then throw
 * their heads back and howl. The black one turns, leans down and licks its
 * face, and bowls it clean over onto its back; they sink back into the shadow
 * and it bounces upright.
 */
const shadowWolfPair: SuperpowerDef = {
  title: 'Shadow Wolf Pair',
  costume: { body: 'schoolJacket' },
  ms: HOUND_MS,
  pose(p, { q, e, k }) {
    const b = houndBeats(q);
    const out = b.rise * (1 - b.howl) * (1 - b.turn);
    // The sign: calm, lids low, eyes on the hands; then down at the shadow.
    blend(p, halfLid, b.sign * (1 - b.rise) * k);
    p.gazeX = lerp(p.gazeX, 0.05, b.sign * k);
    p.gazeY = lerp(p.gazeY, 0.45 + 0.35 * b.cast, b.sign * (1 - b.rise) * k);
    // The held beat before they come: eyes hard, utterly still.
    blend(p, fierce, Math.max(b.still, out) * k);
    p.stretch += 0.04 * b.still * k;
    // They rise: it glances one way and the other at them, then straight ahead.
    p.gazeX = lerp(p.gazeX, Math.sin((q - RISE) * 18) * 0.85 * (1 - b.growl), out * k);
    p.gazeY = lerp(p.gazeY, 0, b.rise * k);
    // The howl: chin up with them, proud.
    blend(p, happy, b.howl * k);
    p.rot -= 5 * b.howl * k;
    p.y -= 1.5 * b.howl * k;
    // The lunge: eyes wide at the jaws coming down.
    blend(p, wide, b.lunge * (1 - b.over) * k);
    p.gazeX = lerp(p.gazeX, 0.8, b.turn * (1 - b.over) * k);
    p.gazeY = lerp(p.gazeY, -0.6, b.lunge * (1 - b.over) * k);
    // Licked, and bowled over backwards onto its back, giggling, feet kicking.
    blend(p, happy, b.over * k);
    p.rot -= 150 * b.over * k;
    p.x -= 16 * b.over * k;
    p.y += 1 * b.over * k;
    p.x += 0.8 * Math.sin(e / 40) * b.over * k;
    p.blush = Math.max(p.blush, 0.9 * b.over * k);
    // Up again with a bounce.
    p.rot += 14 * b.up * k;
    p.stretch += 0.08 * Math.max(0, b.up) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = houndBeats(q);
    const wx = (x: number): number => x - kit.body.x;
    const gy = GROUND - kit.body.y;

    // The shots: close on the hands; a long slow pull back as the shadow answers and spreads, settling
    // wide before the columns burst, held while they growl and howl; a slow push in on the lick; out as they go.
    if (q < hq(1_500)) kit.camera(1.6, 14);
    else if (q < hq(5_300)) {
      const u = smoothstep(hq(1_500), hq(2_850), q);
      kit.camera(zoomTo(1.6, 0.48, u), lerp(14, 0, u), 0, -3 * b.howl);
    } else if (q < hq(6_850)) {
      const u = smoothstep(hq(5_300), hq(5_900), q);
      kit.camera(zoomTo(0.48, 0.72, u), lerp(0, 32, u));
    } else kit.camera(0.6, 4);

    // The hands come in from its sides and are laid one on the other: the puppet, held at its chest.
    if (b.sign > 0.01 && b.puppet < 0.5) {
      const close = smoothstep(hq(250), hq(700), q);
      kit.hand(lerp(-25, 18, close), lerp(14, 11, close));
      kit.hand(lerp(25, 34, close), lerp(14, 11, close));
    }
    if (b.puppet > 0.01) {
      // The thumb-ears twitch once it is made.
      const twitch = q > hq(900) && q < hq(1_250) ? Math.sin(e / 28) * 4 : 0;
      kit.front('p07Puppet', 30, 10 - 1.5 * b.still, -6 + twitch, 1.4, b.puppet);
    }
    if (kit.once('sign', hq(720))) kit.shout('スッ', -34, -30, -8, 'paper', 1.1, 700);
    // Hands lowered to its sides once the wolves are out.
    if (b.puppet < 0.01 && b.sign < 0.5 && b.rise > 0.5 && b.over < 0.05 && q < LICK) {
      kit.hand(-24, 14);
      kit.hand(24, 14);
    }

    // The world goes dark round them while they stand there.
    const dark = Math.max(b.surge, b.rise) * (1 - b.turn);
    if (dark > 0.01) kit.back('p07Dusk', wx(0), gy, 0, 1, 0.85 * dark);
    // Its shadow, the same dog's head, falls on the ground in front of it, then spreads into a black pool.
    if (b.cast > 0.01 && b.spread < 0.7) {
      kit.front('p07PuppetShadow', wx(40), gy + 1, 0, 1.4 * (1 + 0.5 * b.spread), b.cast * (1 - b.spread / 0.7));
    }
    if (b.spread > 0.01) {
      const wobble = 1 + 0.03 * Math.sin(e / 140);
      kit.back('p07Pool', wx(0), gy + 1, 0, 1, Math.min(1, b.spread * 1.6), (0.6 + 2.8 * b.spread) * wobble);
      if (kit.every(240) && q < hq(6_900)) {
        kit.spawn({ kind: 'inkDrip', life: 700, x: wx(-120 + 240 * kit.random()), y: gy - 1, vy: -14, scale0: 0.9, scale1: 0.3 });
      }
    }
    if (kit.once('pool', hq(1_950))) kit.shout('ズズズ…', 20, 34, 6, 'fxPurple', 1.4, 1_300);

    // The wolves: behind it either side, until the black one turns round to it.
    if (b.rise > 0.01) {
      const s = WOLF_SIZE * lerp(0.8, 1, b.grow);
      const opacity = Math.min(1, b.rise * 1.5);
      const growlNod = 5 * b.growl * (1 + 0.4 * Math.sin(e / 50));
      const open = b.howl > 0.4 || b.growl > 0.5;
      // The white one on its left, facing out; it cocks its head at the lick.
      drawWolf(kit, b.white, -WOLF_X, -1, s, -55 * b.howl + growlNod + 12 * b.turn, open, opacity, true);
      // The black one on its right: turned round and stepped across to it, it leans down for the lick.
      const across = b.turn;
      const blackX = lerp(WOLF_X, LICK_X, across) - 8 * b.lunge;
      const blackHead = -55 * b.howl + growlNod + 40 * b.lunge;
      drawWolf(kit, 0, blackX, across > 0.5 ? -1 : 1, s, blackHead, open || b.lunge > 0.3, opacity, across < 0.5);
      // The tongue, out for one great lick up its face.
      const lick = bell(q, LICK - hq(140), LICK - hq(60), LICK + hq(90), LICK + hq(220));
      if (lick > 0.01) {
        const sweep = smoothstep(LICK - hq(140), LICK + hq(90), q);
        kit.front('p07Tongue', NOSE.x + 2, NOSE.y, lerp(-20, -70, sweep), lerp(1.4, 2, sweep), Math.min(1, lick * 3));
      }
      if (b.rise < 0.95 && kit.every(60)) {
        const side = kit.flip();
        kit.spawn({ kind: 'inkDrip', life: 700, x: wx(side * (WOLF_X + 20) + 90 * (kit.random() - 0.5)), y: gy - 90 * kit.random(), vy: 20, gravity: 260, floor: gy, scale0: 1.6, scale1: 0.9 });
      }
    }
    // The columns of shadow, drawn over them: bursting up out of the pool, then falling away down their flanks.
    if (b.surge > 0.01) {
      for (let side = -1; side <= 1; side += 2) {
        const h = 1.5 * b.surge * (1 + 0.04 * Math.sin(e / 45 + side));
        kit.back('p07Surge', wx(side * (WOLF_X + 16)), gy, 0, h, Math.min(1, b.surge * 2.5), side * Math.min(14, SURGE_W / (58 * h)));
      }
    }
    if (kit.once('rise', RISE)) {
      kit.jolt(5);
      kit.shout('ズォッ', -20, -120, -6, 'fxPurple', 2.4, 1_000);
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 5; i++) {
          kit.spawn({ kind: 'inkDrip', life: 1_100, x: wx(side * (WOLF_X + 16) + 14 * (i - 2)), y: gy - 10, vx: side * (10 + 30 * i), vy: -200 - 40 * i, gravity: 520, floor: gy, bounce: 0.2, scale0: 1.8, scale1: 1.1 });
        }
      }
    }
    kit.flash(0.3 * bell(q, RISE - hq(10), RISE, RISE + hq(40), RISE + hq(80)));
    if (kit.once('growl', hq(3_800))) kit.shout('グルル…', 60, -110, 6, 'paper', 1.5, 900);

    // The howl, both muzzles up, the sound rolling off them.
    if (kit.once('howl', HOWL)) {
      kit.shout('アオォーーン', -80, -150, -6, 'paper', 2.4, 1_300);
      kit.jolt(2);
    }
    if (b.howl > 0.5 && kit.every(220)) {
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'shockRing', life: 560, x: wx(side * 112), y: gy - 104, scale0: 0.3, scale1: 1.3 });
      }
    }

    // The lick, and over it goes, feet kicking in the air.
    if (kit.once('lick', LICK - hq(60))) kit.shout('ベロンッ', 40, -66, 10, 'fxPink', 1.9, 800);
    if (kit.once('over', LICK + hq(300))) {
      kit.jolt(3);
      kit.shout('ドテッ', -6, -64, -12, 'paper', 1.7, 800);
      for (let i = 0; i < 5; i++) kit.spawn({ kind: 'p07Dust', life: 900, x: -44 + 10 * i, y: 22, vx: -50 + 20 * i, vy: -14, drag: 3, scale0: 0.5, scale1: 1.4 });
      kit.spawn({ kind: 'drop', life: 700, x: 14, y: -10, vx: 40, vy: -60, gravity: 300, scale0: 1, scale1: 0.8 });
    }
    if (b.over > 0.4) {
      const r = kit.body.rot / DEG;
      for (let side = -1; side <= 1; side += 2) {
        const fx = side * 9 + 2 * Math.sin(e / 45 + side);
        const fy = 27 + 1.5 * Math.sin(e / 60 + 2 * side);
        kit.front('foot', fx * Math.cos(r) - fy * Math.sin(r), fx * Math.sin(r) + fy * Math.cos(r), kit.body.rot + 90 + 12 * side, 1.6, 1);
      }
      if (kit.emotes.love && kit.every(450)) kit.spawn({ kind: 'heart', life: 900, x: -10 + 8 * kit.random(), y: -30, vy: -16, scale0: 0.8, scale1: 1.1 });
    }

    // They sink back into the shadow, and the pool drains away.
    if (kit.once('sink', hq(6_950))) kit.shout('トプン', 60, -90, 8, 'fxPurple', 1.6, 800);
    if (kit.once('upAgain', hq(7_400))) kit.spawn({ kind: 'p07Dust', life: 600, x: -10, y: 22, vx: -20, vy: -10, drag: 3, scale0: 0.5, scale1: 1.1 });

    return {
      mouth: b.still > 0.3 ? [0.06, 0] : b.howl > 0.3 ? [0.45, 0.5] : b.over > 0.3 ? [0.55, 0.8] : b.lunge > 0.3 ? [0.3, 0] : null,
      head: null,
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// A cut measured to the tenth, and then after hours.
// ─────────────────────────────────────────────────────────────────────────────

const CUT_MS = 8_800;
const cq = (ms: number): number => ms / CUT_MS;
/** The stone slab, in the world: its foot, its width and height. */
const SLAB_X = 84;
const SLAB_W = 48;
const SLAB_LEFT = SLAB_X - SLAB_W / 2;
/** The line is laid across the slab at this height; the point is seven tenths along it. */
const LINE_Y = GROUND - 34;
const POINT_X = SLAB_LEFT + 0.7 * SLAB_W;
/** The blade's reach from the hand to its tip. */
const BLADE = 36;
/** The blade at rest, held low and forward with its tip clear of the ground. */
const REST_ROT = 26;
/** How far it steps in to strike. */
const STEP_X = 40;
const STRIKE = cq(3_820);
const SWING_MS = 110;
const CUT_HOLD_MS = 100;
const COLLAPSE = cq(4_600);
const AFTER_HOURS = cq(7_150);
/**
 * The slab breaks into nine blocks and falls in on itself: each block drops
 * from where it was in the slab, slumps a little outward and comes to rest in
 * a heap at the slab's foot (the higher ones land on the lower ones).
 */
const CHUNKS: readonly (readonly [number, number, number, number, number, number, number])[] = [
  // dx, dy from the slab's foot, kind 0..2, vx, vy, spin, the height it comes to rest at
  [-14, -64, 0, -30, -30, -160, 36],
  [1, -64, 2, 12, -60, 120, 44],
  [15, -60, 1, 46, -20, 220, 30],
  [-15, -38, 2, -42, -10, 110, 22],
  [0, -36, 0, 8, -30, -90, 26],
  [14, -36, 1, 50, -10, 180, 20],
  [-14, -12, 1, -24, 0, -50, 11],
  [1, -12, 2, 4, 0, 30, 11],
  [15, -12, 0, 30, 0, -60, 11],
];
const CHUNK_KINDS = ['p07ChunkA', 'p07ChunkB', 'p07ChunkC'] as const;
const CHUNK_SIZE = 1.5;
const CHUNK_TOSS = { x: 0, y: 0, vx: 0, vy: 0, gravity: 900, floor: GROUND, bounce: 0.22, grip: 0.4, spin: 0 };
const CHUNK_AT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

const CUT = { worn: 0, specs: 0, measure: 0, mark: 0, raise: 0, still: 0, step: 0, chop: 0, back: 0, watch: 0, stow: 0, untie: 0, wind: 0, over: 0, look: 0, sigh: 0 };

function cutBeats(q: number): typeof CUT {
  CUT.worn = smoothstep(0, cq(300), q) * (1 - smoothstep(cq(8_450), cq(8_780), q));
  CUT.specs = bell(q, cq(350), cq(600), cq(950), cq(1_150));
  CUT.measure = smoothstep(cq(1_500), cq(2_500), q) * (1 - smoothstep(COLLAPSE - cq(100), COLLAPSE + cq(100), q));
  CUT.mark = smoothstep(cq(2_550), cq(2_700), q) * (1 - smoothstep(COLLAPSE - cq(100), COLLAPSE + cq(100), q));
  CUT.raise = smoothstep(cq(2_900), cq(3_450), q) * (1 - smoothstep(STRIKE + cq(CUT_HOLD_MS + 150), STRIKE + cq(CUT_HOLD_MS + 500), q));
  CUT.still = bell(q, cq(3_400), cq(3_500), STRIKE - cq(SWING_MS + 10), STRIKE - cq(SWING_MS));
  CUT.step = smoothstep(STRIKE - cq(SWING_MS), STRIKE, q) * (1 - smoothstep(STRIKE + cq(CUT_HOLD_MS + 150), cq(4_500), q));
  CUT.chop = smoothstep(STRIKE - cq(SWING_MS), STRIKE, q);
  CUT.back = bell(q, cq(4_150), cq(4_300), cq(4_450), cq(4_550));
  CUT.watch = bell(q, cq(5_400), cq(5_600), cq(6_000), cq(6_200));
  CUT.stow = smoothstep(cq(6_050), cq(6_350), q);
  CUT.untie = smoothstep(cq(6_300), cq(6_650), q);
  CUT.wind = smoothstep(cq(6_650), cq(7_100), q);
  CUT.over = bell(q, AFTER_HOURS - cq(20), AFTER_HOURS, cq(8_000), cq(8_250));
  CUT.look = bell(q, cq(7_500), cq(7_600), cq(7_950), cq(8_050));
  CUT.sigh = smoothstep(cq(8_050), cq(8_300), q) * (1 - smoothstep(cq(8_550), cq(8_800), q));
  return CUT;
}

/**
 * The measured cut. Deadpan behind small square glasses, a tie at its neck, a
 * blunt blade wrapped in spotted cloth in its hand, a slab of stone beside it.
 * It pushes its glasses up; a line of light is laid across the slab and ticked
 * off in ten; the point at seven to three lights up. The blade goes up and
 * holds; one step in, one chop, exactly there. Everything stops. Cracks run
 * out from the point, and as it turns away the whole slab falls in. Its watch
 * beeps: working hours are over. It puts the blade away on its back, pulls its
 * tie off, winds it round its fist, and blue power flares up round it:
 * past working hours. There is nothing left to hit. It sighs.
 */
const preciseStoneCut: SuperpowerDef = {
  title: 'Precise Stone Cut',
  costume: { body: 'vest' },
  ms: CUT_MS,
  pose(p, { q, e, k }) {
    const b = cutBeats(q);
    // Deadpan the whole way through: flat lids, flat brows.
    blend(p, halfLid, (1 - b.over) * (1 - b.sigh) * k);
    p.slant = lerp(p.slant, -4, k);
    p.blush *= 1 - k;
    // Eyes on the slab while the line is laid, following it along.
    p.gazeX = lerp(p.gazeX, 0.5 + 0.4 * b.measure, (1 - b.watch) * (1 - b.sigh) * (1 - b.untie * (1 - b.over)) * k);
    p.gazeY = lerp(p.gazeY, -0.1, b.measure * k);
    // The blade raised: leaning back, utterly still.
    const up = b.raise * (1 - b.chop);
    blend(p, fierce, Math.max(up, b.over) * k);
    p.rot -= 6 * up * k;
    p.x -= 3 * up * k;
    p.stretch += 0.04 * up * k;
    // The step and the chop: in, low, leaning into it; stretched along the dash for a frame.
    p.x += STEP_X * b.step * k;
    p.rot += 10 * b.chop * (1 - b.back) * b.step * k;
    p.stretch -= 0.06 * b.step * k;
    const smear = bell(q, STRIKE - cq(SWING_MS), STRIKE - cq(60), STRIKE - cq(40), STRIKE);
    p.stretch -= 0.12 * smear * k;
    // It turns its back on the slab before it falls: a glance away, eyes shut.
    p.gazeX = lerp(p.gazeX, -0.7, b.back * k);
    // The watch: a glance down at its wrist.
    p.gazeX = lerp(p.gazeX, -0.6, b.watch * k);
    p.gazeY = lerp(p.gazeY, 0.4, b.watch * k);
    // Winding the tie: eyes on the fist.
    p.gazeX = lerp(p.gazeX, -0.5, b.untie * (1 - b.over) * k);
    p.gazeY = lerp(p.gazeY, 0.2, b.untie * (1 - b.over) * k);
    // After hours: awake, taller, humming with it; it looks for something to hit.
    p.stretch += 0.06 * b.over * k;
    p.y -= 2 * b.over * k;
    p.x += 0.5 * Math.sin(e / 22) * b.over * k;
    p.gazeX = lerp(p.gazeX, Math.sin((q - cq(7_500)) * 40) * 0.9, b.look * k);
    // And then the sigh: slumped, lids heavy.
    blend(p, sad, b.sigh * k);
    p.lid = lerp(p.lid, 0.55, b.sigh * k);
    p.y += 2.4 * b.sigh * k;
    p.pear += 0.14 * b.sigh * k;
    p.stretch -= 0.05 * b.sigh * k;
    p.gazeY = lerp(p.gazeY, 0.4, b.sigh * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = cutBeats(q);
    const wx = (x: number): number => x - kit.body.x;
    const wy = (y: number): number => y - kit.body.y;

    // The shots: close on the glasses; the two of them, it and the slab; wider as the slab comes down;
    // close on the watch, close on the fist; back out for after hours.
    if (q < COLLAPSE) {
      // A slow pull back off the glasses to the two of them, then a creep in while the blade is held up.
      const u = smoothstep(cq(1_150), cq(1_900), q);
      kit.camera(zoomTo(1.5, 0.82, u) * lerp(1, 0.92 / 0.82, smoothstep(cq(2_900), STRIKE, q)), lerp(6, 48, u));
    } else if (q < cq(5_250)) kit.camera(0.7, 44);
    else if (q < AFTER_HOURS) {
      // A slow push in on the wrist and the fist, the camera sliding across with it.
      const u = smoothstep(cq(5_250), cq(5_900), q);
      kit.camera(zoomTo(0.7, 1.4, u), lerp(44, -10, u));
    } else kit.camera(lerp(0.8, 0.86, smoothstep(AFTER_HOURS, cq(8_800), q)), 36);
    // After hours hits in one white frame: the camera cuts straight out on it.
    if (kit.once('afterCut', AFTER_HOURS)) kit.cut();

    // The glasses and the tie, worn the whole way through (the tie until it is pulled off).
    const [left, right] = kit.body.eyes;
    const ex = (left.x + right.x) / 2;
    const ey = (left.y + right.y) / 2;
    kit.front('ratioSpecs', ex, ey - 1.6 * b.specs, kit.body.rot, 1, b.worn);
    if (b.untie < 0.02) kit.front('p07Tie', 0, 0, kit.body.rot, 1, b.worn);
    // A hand to the bridge of the glasses: pushed up, and a glint off them.
    if (b.specs > 0.01) kit.hand(ex + 1, ey + 7 - 3 * b.specs);
    if (kit.once('glint', cq(700))) kit.spawn({ kind: 'glint', life: 420, x: right.x + 4, y: right.y - 4, scale0: 0.6, scale1: 1.8, spin: 90 });

    // The slab: whole; struck, and cracking from the point; then in pieces on the ground.
    if (q < COLLAPSE) {
      kit.back('p07Slab', wx(SLAB_X), wy(GROUND), 0, 1, b.worn);
      if (q > STRIKE + cq(CUT_HOLD_MS)) {
        const spread = smoothstep(STRIKE + cq(CUT_HOLD_MS), STRIKE + cq(CUT_HOLD_MS + 120), q);
        kit.back(q > STRIKE + cq(CUT_HOLD_MS + 260) ? 'p07CrackB' : 'p07CrackA', wx(POINT_X), wy(LINE_Y), 0, 0.6 + 0.4 * spread, 1);
      }
      // The last instant before it goes: a shudder.
      if (q > COLLAPSE - cq(200)) kit.shake(0.8);
    } else {
      const t = ((q - COLLAPSE) * CUT_MS) / 1_000;
      for (let i = 0; i < CHUNKS.length; i++) {
        const c = CHUNKS[i] as (typeof CHUNKS)[number];
        CHUNK_TOSS.x = SLAB_X + c[0];
        CHUNK_TOSS.y = GROUND + c[1];
        CHUNK_TOSS.vx = c[3];
        CHUNK_TOSS.vy = c[4];
        CHUNK_TOSS.spin = c[5];
        CHUNK_TOSS.floor = GROUND - c[6];
        const f = tossAt(t, CHUNK_TOSS, CHUNK_AT);
        kit.front(CHUNK_KINDS[c[2]] ?? 'p07ChunkA', wx(f.x), wy(f.y), f.rot, CHUNK_SIZE, b.worn);
      }
    }

    // The measuring line, laid across the slab and ticked off in tenths; the point at seven tenths lit.
    if (b.measure > 0.01) {
      const flick = q > STRIKE && q < STRIKE + cq(CUT_HOLD_MS) ? 0.5 : 1;
      kit.front('p07Ruler', wx(SLAB_LEFT - 4), wy(LINE_Y), 0, 1, Math.min(1, b.measure * 3) * flick, ((SLAB_W + 8) / 40) * Math.max(0.02, smoothstep(cq(1_500), cq(2_300), q)));
      for (let i = 0; i <= 10; i++) {
        const show = smoothstep(cq(1_500 + 80 * i), cq(1_560 + 80 * i), q);
        if (show > 0.01) kit.front('ratioTick', wx(SLAB_LEFT + (SLAB_W * i) / 10), wy(LINE_Y), 0, (i === 0 || i === 10 ? 1.5 : 1.1) * (1 + 0.5 * (1 - show)), show * b.measure * flick);
      }
    }
    if (b.mark > 0.01) {
      const pop = 1 + 0.5 * bell(q, cq(2_550), cq(2_650), cq(2_700), cq(2_900));
      kit.front('ratioMark', wx(POINT_X), wy(LINE_Y), 0, 1.15 * pop * (1 + 0.06 * Math.sin(e / 90)), b.mark);
    }
    if (kit.once('mark', cq(2_600))) kit.shout('7:3', POINT_X - 22, -64, 0, 'fxGold', 1.6, 1_500);

    // The blade: low at its side; raised and held; one chop down onto the point; lowered; then onto its back.
    const down = b.chop * (1 - b.back);
    const lowered = smoothstep(STRIKE + cq(CUT_HOLD_MS + 150), cq(4_500), q);
    const atSide = 1 - b.raise;
    let hx = lerp(lerp(23, 10, b.raise), POINT_X - BLADE - kit.body.x, down);
    let hy = lerp(lerp(7, -32, b.raise), LINE_Y - kit.body.y, down);
    let rot = lerp(lerp(REST_ROT, -104, b.raise), 0, down);
    hx = lerp(hx, 23, lowered * atSide);
    hy = lerp(hy, 7, lowered * atSide);
    rot = lerp(rot, REST_ROT, lowered * atSide);
    if (b.stow < 0.99) {
      kit.front('spotCleaver', hx, hy, rot, 1.05, b.worn * (1 - b.stow));
      kit.hand(hx, hy);
      // The swing leaves a smear of light behind the blade for a frame or two.
      const trail = bell(q, STRIKE - cq(80), STRIKE - cq(30), STRIKE, STRIKE + cq(60));
      if (trail > 0.01) kit.front('p07Swipe', hx, hy, rot, 1, trail);
    }
    if (b.stow > 0.01) kit.back('spotCleaver', -16, -26, 52, 1.05, b.stow);
    if (b.still > 0.5 && kit.once('edge', cq(3_550))) kit.spawn({ kind: 'glint', life: 380, x: hx + 30 * Math.cos(rot / DEG), y: hy + 30 * Math.sin(rot / DEG), scale0: 0.5, scale1: 1.5 });
    // Two afterimages left along the step.
    const ghost = bell(q, STRIKE - cq(SWING_MS), STRIKE - cq(70), STRIKE + cq(40), STRIKE + cq(140));
    if (ghost > 0.01) {
      kit.front('buddy', -STEP_X * 0.45, 0, 0, 0.98, 0.35 * ghost);
      kit.front('buddy', -STEP_X * 0.8, 0, 0, 0.96, 0.2 * ghost);
    }

    // The strike: one frame white, everything held still for a heartbeat, then the force at the point.
    kit.flash(0.6 * bell(q, STRIKE - cq(10), STRIKE, STRIKE + cq(40), STRIKE + cq(70)));
    const impact = bell(q, STRIKE, STRIKE + cq(10), STRIKE + cq(CUT_HOLD_MS), STRIKE + cq(CUT_HOLD_MS + 140));
    if (impact > 0.01) kit.front('p07Impact', wx(POINT_X), wy(LINE_Y), 0, 0.9 + 0.5 * smoothstep(STRIKE + cq(CUT_HOLD_MS), STRIKE + cq(CUT_HOLD_MS + 140), q), impact);
    if (kit.once('strike', STRIKE)) {
      kit.jolt(3);
      kit.shout('ドッ', POINT_X - 30, -40, -6, 'paper', 2, 700);
    }
    if (kit.once('crack', STRIKE + cq(CUT_HOLD_MS))) {
      kit.spawn({ kind: 'shockRing', life: 380, x: wx(POINT_X), y: wy(LINE_Y), scale0: 0.3, scale1: 1.2 });
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * TAU + 0.5;
        kit.spawn({ kind: 'pebble', life: 1_800, x: wx(POINT_X), y: wy(LINE_Y), vx: 90 * Math.cos(angle) + 30, vy: 90 * Math.sin(angle) - 60, gravity: 560, floor: wy(GROUND), bounce: 0.35, spin: 400, scale0: 0.8, scale1: 0.7 });
      }
    }
    if (kit.once('crackSay', STRIKE + cq(CUT_HOLD_MS + 260))) kit.shout('ピシッ', POINT_X - 6, -76, 8, 'paper', 1.4, 700);

    // The collapse: down it comes, in a cloud.
    if (kit.once('collapse', COLLAPSE)) {
      kit.jolt(7);
      kit.shout('ガラガラッ', SLAB_X - 30, -96, -6, 'paper', 2.2, 1_300);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'p07Dust', life: 1_000, x: wx(SLAB_X - 28 + 14 * i), y: wy(GROUND - 8), vx: (i - 2) * 30, vy: -18, drag: 3, scale0: 1, scale1: 2.2 });
      }
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'pebble', life: 2_800, x: wx(SLAB_X - 20 + 8 * i), y: wy(GROUND - 30), vx: (i - 2.5) * 40, vy: -120 - 30 * (i % 3), gravity: 600, floor: wy(GROUND), bounce: 0.35, spin: 300, scale0: 1.1, scale1: 1 });
      }
    }
    if (q > COLLAPSE && q < COLLAPSE + cq(300) && kit.every(110)) {
      kit.spawn({ kind: 'p07Dust', life: 1_000, x: wx(SLAB_X - 26 + 52 * kit.random()), y: wy(GROUND - 4), vx: 20 * kit.flip(), vy: -10, drag: 2, scale0: 0.8, scale1: 2 });
    }

    // The blocks land on one another in a heap.
    if (kit.once('heap', COLLAPSE + cq(330))) kit.jolt(4);

    // The watch: its wrist raised to its face; a beep. The face glows: working hours are over.
    if (b.watch > 0.01) {
      // Raised in front of its chin, below the eyes, the face turned up to them.
      const wxh = lerp(-28, -18, b.watch);
      const wyh = lerp(16, 13, b.watch);
      kit.hand(wxh, wyh);
      kit.front('p07Watch', wxh + 6, wyh + 2, -80, 1.2, b.watch);
    }
    if (kit.once('beep', cq(5_650))) kit.shout('ピピッ', -44, -22, -8, 'fxCyan', 1.2, 800);
    if (b.watch > 0.6 && kit.every(250)) kit.spawn({ kind: 'shockRing', life: 300, x: -12, y: 15, scale0: 0.1, scale1: 0.35 });

    // The tie: tugged loose, pulled off, wound round the fist.
    const fistX = -24;
    const fistY = lerp(6, -4, b.wind);
    if (b.untie > 0.01 && b.wind < 0.99) {
      // The free hand tugs the knot and draws the tie out, dangling.
      const pull = b.untie * (1 - b.wind);
      const tx = lerp(2, 18, smoothstep(0.3, 1, b.untie));
      const ty = lerp(17, 4, smoothstep(0.3, 1, b.untie));
      if (b.wind < 0.01) {
        kit.hand(tx, ty);
        kit.front(b.untie < 0.35 ? 'p07Tie' : 'p07TieStrip', b.untie < 0.35 ? 2 * b.untie : tx, b.untie < 0.35 ? 3 * b.untie : ty, b.untie < 0.35 ? kit.body.rot : 6 * Math.sin(e / 160), 1, 1);
      } else {
        // Winding: the free hand goes round and round the fist, the tie shortening as it goes on.
        const a = b.wind * 3 * TAU;
        const ox = fistX + 10 * Math.cos(a);
        const oy = fistY + 8 * Math.sin(a);
        kit.hand(ox, oy);
        kit.front('p07TieStrip', ox, oy, (a * DEG) % 360, 1 - 0.8 * b.wind, pull);
      }
    }
    if (b.untie > 0.01) {
      kit.hand(fistX, fistY);
      if (b.wind > 0.01) kit.front('p07WrapFist', fistX, fistY, 0, 1.25 * (0.7 + 0.3 * b.wind) * (1 + 0.15 * b.over), Math.min(1, b.wind * 1.5) * b.worn);
    }
    if (kit.once('untie', cq(6_350))) kit.shout('シュルッ', 26, -30, 8, 'paper', 1.2, 600);
    if (kit.once('wind', cq(6_700))) kit.shout('ギュッ', -54, -26, -8, 'paper', 1.2, 700);

    // After hours: the dark comes down, blue power flares up round it, the word for it.
    if (b.over > 0.01) {
      kit.back('veilDark', 0, -4, 0, 1.1, 0.55 * b.over);
      const flip = Math.floor(e / 70) % 2 === 0;
      kit.back(flip ? 'p07AuraA' : 'p07AuraB', 0, 6, 0, (1 + 0.04 * Math.sin(e / 70)) * (1 + 0.3 * bell(q, AFTER_HOURS, AFTER_HOURS + cq(60), AFTER_HOURS + cq(160), AFTER_HOURS + cq(400))), b.over);
      kit.tint('fxBlue', 0.14 * b.over);
      if (kit.every(120)) kit.spawn({ kind: 'p07Ember', life: 600, x: -30 + 60 * kit.random(), y: 18, vy: -70 - 30 * kit.random(), scale0: 1.2, scale1: 0.3 });
    }
    kit.flash(0.5 * bell(q, AFTER_HOURS - cq(10), AFTER_HOURS, AFTER_HOURS + cq(30), AFTER_HOURS + cq(60)));
    if (kit.once('afterHours', AFTER_HOURS)) {
      kit.jolt(5);
      kit.shout('残業', -52, -60, -8, 'fxCyan', 2.2, 1_400);
      kit.spawn({ kind: 'shockRing', life: 300, scale0: 0.8, scale1: 1.5 });
    }
    // Nothing left to hit.
    if (kit.once('nothing', cq(7_800)) && kit.emotes.manga) kit.spawn({ kind: 'dot', life: 900, x: 34, y: -36, scale0: 1, scale1: 1 });

    // The sigh.
    if (kit.once('sigh', cq(8_150))) {
      kit.spawn({ kind: 'puff', life: 900, x: 8, y: 14, vx: 16, vy: 4, scale0: 1, scale1: 1.8 });
      kit.shout('はぁ…', 28, -40, 6, 'paper', 1.2, 900);
    }

    return { mouth: q > STRIKE - cq(40) && q < STRIKE + cq(300) ? [0.3, 0] : b.over > 0.3 ? [0.12, 0] : b.sigh > 0.3 && q < cq(8_550) ? [0.3, 0] : null, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// A spoken command.
// ─────────────────────────────────────────────────────────────────────────────

const WORD_MS = 7_800;
const wq = (ms: number): number => ms / WORD_MS;
const SAY_MS = 2_950;
const SAY = wq(SAY_MS);
/** The word takes this long to cross to the boulder, and then it stops dead. */
const FREEZE_MS = SAY_MS + 200;
const FREEZE = wq(FREEZE_MS);
const LET_GO_MS = 4_400;
const LET_GO = wq(LET_GO_MS);
/** The boulder: where it starts rolling, where it is stopped, its size. */
const ROCK_FROM = 250;
const ROCK_STOP = 104;
const ROCK_R = 40;
const ROCK_HOP = 7;
const ROCK_HOP_MS = 360;

const WORD = { rock: 0, pull: 0, open: 0, breath: 0, say: 0, hold: 0, cough: 0, drink: 0, zip: 0, shut: 0, bubble: 0 };

function wordBeats(q: number): typeof WORD {
  WORD.rock = smoothstep(0, wq(200), q) * (1 - smoothstep(wq(7_300), wq(7_700), q));
  WORD.pull = bell(q, wq(1_400), wq(1_600), wq(2_050), wq(2_300));
  WORD.open = smoothstep(wq(1_900), wq(1_950), q) * (1 - smoothstep(wq(6_200), wq(6_240), q));
  WORD.breath = bell(q, wq(2_350), wq(2_600), SAY - wq(40), SAY);
  WORD.say = bell(q, SAY - wq(30), SAY, wq(3_500), wq(3_700));
  WORD.hold = bell(q, FREEZE, FREEZE + wq(40), LET_GO - wq(40), LET_GO);
  WORD.cough = bell(q, wq(4_450), wq(4_550), wq(5_100), wq(5_300));
  WORD.drink = bell(q, wq(5_250), wq(5_500), wq(5_850), wq(6_000));
  WORD.zip = bell(q, wq(5_950), wq(6_050), wq(6_250), wq(6_400));
  WORD.shut = smoothstep(wq(6_220), wq(6_260), q);
  WORD.bubble = bell(q, wq(6_350), wq(6_500), wq(7_300), wq(7_500));
  return WORD;
}

/** Where the boulder's centre is (world), how far it has turned, and how high it is off the ground. */
const ROCK = { x: 0, lift: 0, rot: 0 };
function rockAt(q: number): typeof ROCK {
  const ms = q * WORD_MS;
  // Rolling in, faster and faster, with a hop over every bump; stopped dead at the top of a hop.
  const t = Math.min(ms, FREEZE_MS) / FREEZE_MS;
  ROCK.x = ROCK_FROM - (ROCK_FROM - ROCK_STOP) * Math.pow(t, 1.5);
  ROCK.lift = ROCK_HOP * Math.abs(Math.cos((Math.PI * (Math.min(ms, FREEZE_MS) - FREEZE_MS)) / ROCK_HOP_MS));
  if (ms > LET_GO_MS) {
    // Let go: it drops, bumps once and lies there, dead still.
    const s = (ms - LET_GO_MS) / 1_000;
    const fall = Math.sqrt((2 * ROCK_HOP) / 900);
    ROCK.lift = s < fall ? ROCK_HOP - 450 * s * s : Math.max(0, 2.4 * Math.sin(Math.min(Math.PI, ((s - fall) * Math.PI) / 0.16)));
  }
  ROCK.rot = ((ROCK.x - ROCK_FROM) / ROCK_R) * DEG;
  return ROCK;
}

/**
 * The spoken command. A high collar zipped over its mouth. A great boulder
 * comes rolling down the street at it, faster and faster. It unzips the
 * collar, showing a ringed seal at each corner of its mouth, draws a breath,
 * and says one word, quietly: stop. The word rolls out at the boulder in
 * waves, and the boulder stops dead in mid-bounce, bound in the same light,
 * trembling. Let go, it drops and lies still. Then the price: a hoarse cough,
 * a swig of throat medicine, collar zipped back up, and a one-word reply.
 */
const spokenStopCommand: SuperpowerDef = {
  title: 'Spoken Stop Command',
  costume: { body: 'leatherJacket' },
  ms: WORD_MS,
  pose(p, { q, e, k }) {
    const b = wordBeats(q);
    const r = rockAt(q);
    // Quiet, watching it come: lids low, not a flicker.
    blend(p, halfLid, (1 - b.breath) * (1 - b.say) * (1 - b.cough) * (1 - b.drink) * (1 - b.bubble) * k);
    const watching = (1 - b.cough) * (1 - b.drink) * (1 - b.bubble) * (1 - b.pull);
    p.gazeX = lerp(p.gazeX, 0.9, watching * k);
    p.gazeY = lerp(p.gazeY, 0.1 - r.lift / 40, watching * k);
    // Unzipping: eyes down at the collar.
    p.gazeY = lerp(p.gazeY, 0.5, b.pull * k);
    p.gazeX = lerp(p.gazeX, 0.1, b.pull * k);
    // A breath in, and the word: eyes hard.
    blend(p, fierce, Math.max(b.breath, b.say, b.hold) * k);
    p.stretch += 0.04 * b.breath * k;
    p.rot -= 3 * b.breath * k;
    p.x -= 1.4 * bell(q, SAY, SAY + wq(30), SAY + wq(90), SAY + wq(300)) * k;
    // The cough: doubled up, eyes screwed shut, shaking.
    blend(p, squeeze, b.cough * k);
    p.y += (1.5 + Math.abs(Math.sin(e / 70)) * 1.6) * b.cough * k;
    p.rot += 6 * Math.sin(e / 90) * b.cough * k;
    p.pear += 0.1 * b.cough * k;
    // The medicine: head back, eyes shut, then better.
    blend(p, happy, Math.max(b.drink, b.bubble) * k);
    p.rot -= 10 * b.drink * k;
    p.gazeY = lerp(p.gazeY, -0.5, b.drink * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = wordBeats(q);
    const r = rockAt(q);
    const wx = (x: number): number => x - kit.body.x;
    const gy = GROUND - kit.body.y;
    const rockY = gy - ROCK_R - r.lift;

    // The shots: the street, the boulder coming; close on the collar; wide for the word and the stop; in for the price.
    if (q < SAY) {
      // The street, and a slow push in on the collar as it reaches for the zip; held close for the breath.
      // It opens a little closer and eases out to the whole street as the boulder comes into view.
      const open = smoothstep(0, wq(1_000), q);
      const u = smoothstep(wq(1_150), wq(2_300), q);
      kit.camera(zoomTo(zoomTo(0.66, 0.46, open), 1.4, u), lerp(lerp(36, 70, open), 4, u));
    } else if (q < LET_GO + wq(100)) kit.camera(lerp(0.62, 0.66, smoothstep(SAY, LET_GO, q)), 54);
    else {
      // In again, slowly, for the price.
      const u = smoothstep(LET_GO + wq(100), LET_GO + wq(800), q);
      kit.camera(zoomTo(0.66, 1.25, u), lerp(54, 6, u));
    }
    // The word goes out on a white frame: the camera cuts wide on it.
    if (kit.once('sayCut', SAY)) kit.cut();
    // The ground trembles as it comes; nothing moves once it is stopped.
    if (q < FREEZE) kit.shake(0.3 + 1.4 * smoothstep(0, FREEZE, q));

    // The street under them both.
    kit.back('p07Street', wx(0), gy, 0, 1, b.rock);

    // The boulder: rolling, hopping; stopped dead and bound; dropped.
    const tremble = b.hold > 0.5 ? 0.8 * Math.sin(e / 16) : 0;
    if (b.rock > 0.01) {
      if (b.hold > 0.01) kit.back('p07Bind', wx(r.x) + tremble, rockY, 6 * Math.sin(e / 200), (ROCK_R / 30) * (1 + 0.04 * Math.sin(e / 60)), b.hold * (Math.floor(e / 60) % 4 === 0 ? 0.7 : 1));
      kit.front('p07Boulder', wx(r.x) + tremble, rockY, r.rot, ROCK_R / 30, b.rock);
    }
    if (q < FREEZE && r.lift < 1 && kit.every(ROCK_HOP_MS - 30)) {
      kit.spawn({ kind: 'p07Dust', life: 900, x: wx(r.x + 18), y: gy - 4, vx: 30, vy: -10, drag: 2, scale0: 0.8, scale1: 1.8 });
      kit.spawn({ kind: 'pebble', life: 1_800, x: wx(r.x + 10), y: gy - 2, vx: 60 + 40 * kit.random(), vy: -90 - 40 * kit.random(), gravity: 520, floor: gy, bounce: 0.35, spin: 300, scale0: 0.8, scale1: 0.7 });
    }
    if (kit.once('rumble', wq(300))) kit.shout('ゴロゴロ…', 150, -66, 6, 'paper', 2.2, 1_400);
    if (kit.once('rumble2', wq(2_400))) kit.shout('ゴロゴロ', 120, -60, 8, 'paper', 1.6, 700);

    // The collar: up over its mouth, unzipped, zipped back up.
    const rot = kit.body.rot;
    const worn = smoothstep(0, wq(250), q) * (1 - smoothstep(wq(7_400), wq(7_750), q));
    const open = b.open > 0.5 && b.shut < 0.5;
    kit.front(open ? 'collarDown' : 'collarUp', 0, 0, rot, 1, worn);
    if (open) {
      kit.front('speechMarks', 0, 11.4, rot, 1, 1);
      // The seals light up as the word comes.
      const glow = Math.max(bell(q, wq(1_950), wq(2_050), wq(2_200), wq(2_400)), b.breath, b.say);
      if (glow > 0.01) kit.front('p07SealGlow', 0, 11.4, rot, 1 + 0.2 * b.say, glow);
    }
    if (b.pull > 0.01) {
      const hy = lerp(7, 17, smoothstep(wq(1_650), wq(1_950), q));
      kit.front('hand', 2, hy, 0, 1, Math.min(1, b.pull * 3));
    }
    if (kit.once('unzip', wq(1_700))) kit.shout('ジィッ', -40, -18, -8, 'paper', 1, 600);
    if (b.zip > 0.01) {
      const hy = lerp(17, 7, smoothstep(wq(6_050), wq(6_250), q));
      kit.front('hand', 2, hy, 0, 1, Math.min(1, b.zip * 3));
    }
    if (kit.once('zip', wq(6_150))) kit.shout('ジィッ', -40, -18, -8, 'paper', 1, 600);

    // The word: one, quiet, and it rolls out at the boulder in waves.
    kit.flash(0.45 * bell(q, SAY - wq(10), SAY, SAY + wq(30), SAY + wq(60)));
    if (kit.once('say', SAY)) {
      kit.shout('止まれ', 6, -56, 0, 'fxPurple', 2.3, 1_300);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'p07Wave', life: 220 + 15 * i, x: 14 + 6 * i, y: 11, vx: 360, scale0: 0.4 + 0.1 * i, scale1: 1.5 + 0.1 * i });
      }
    }
    if (b.say > 0.3 && q < FREEZE + wq(300) && kit.every(90)) {
      kit.spawn({ kind: 'p07Wave', life: 220, x: 14, y: 11, vx: 340, scale0: 0.4, scale1: 1.4 });
    }
    // The boulder stops dead: the bind snaps on with a ring of light.
    if (kit.once('freeze', FREEZE)) {
      kit.jolt(2.5);
      kit.spawn({ kind: 'shockRing', life: 380, x: wx(r.x), y: rockY, scale0: 1, scale1: 2.4 });
      kit.shout('ピタッ', ROCK_STOP - 20, -88, 6, 'paper', 1.8, 1_000);
    }
    if (b.hold > 0.5 && kit.every(280)) kit.spawn({ kind: 'p07Ember', life: 500, x: wx(r.x - 30 + 60 * kit.random()), y: rockY + 20 - 40 * kit.random(), vy: -20, scale0: 1, scale1: 0.4 });

    // Let go: it drops, and lies there.
    if (kit.once('thud', LET_GO + wq(140))) {
      kit.jolt(3);
      kit.shout('ズンッ', ROCK_STOP - 6, -50, 8, 'paper', 1.6, 700);
      kit.spawn({ kind: 'p07Dust', life: 900, x: wx(r.x - 24), y: gy - 4, vx: -30, drag: 2, scale0: 0.8, scale1: 2 });
      kit.spawn({ kind: 'p07Dust', life: 900, x: wx(r.x + 24), y: gy - 4, vx: 30, drag: 2, scale0: 0.8, scale1: 2 });
    }

    // The cough: a fist to its mouth, hoarse little bursts.
    if (b.cough > 0.01) kit.hand(-5, 15 + Math.abs(Math.sin(e / 70)));
    if (kit.once('cough1', wq(4_550))) kit.shout('ゲホッ', -46, -30, -10, 'paper', 1.2, 600);
    if (kit.once('cough2', wq(4_850))) {
      kit.shout('ゴホッ', 26, -36, 10, 'paper', 1.2, 600);
      kit.sweat();
    }
    if (b.cough > 0.5 && kit.every(240)) kit.spawn({ kind: 'puff', life: 400, x: 4, y: 14, vx: 30 * kit.flip(), vy: -6, scale0: 0.5, scale1: 0.9 });

    // The medicine, tipped up to its mouth.
    const bottleOut = bell(q, wq(5_150), wq(5_300), wq(5_900), wq(6_050));
    if (bottleOut > 0.01) {
      const tip = b.drink;
      const bx = lerp(22, 9, tip);
      const by = lerp(12, 2, tip);
      kit.put('throatBottle', bx, by, lerp(0, -140, tip), 1.8);
      kit.hand(bx + 3, by + 3);
    }
    if (kit.once('gulp', wq(5_550))) kit.shout('ゴクッ', 26, -40, 8, 'paper', 1.1, 600);

    // The reply: one rice-ball word.
    if (b.bubble > 0.01) {
      kit.front('speechBubble', 28, -40, 0, 1.25 * b.bubble, 1);
      kit.front('riceBall', 47, -52, 12, 1.2 * b.bubble, 1);
    }
    if (kit.once('reply', wq(6_450))) kit.shout('しゃけ', 26, -39, 0, 'fxBlack', 1.1, 800);

    return { mouth: b.say > 0.3 ? [0.45, 0] : b.cough > 0.3 ? [0.4 + 0.3 * Math.abs(Math.sin(e / 70)), 0] : b.drink > 0.3 ? [0.4, 0] : null, head: null };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// A banked shot.
// ─────────────────────────────────────────────────────────────────────────────

const SHOT_MS = 8_000;
const sq = (ms: number): number => ms / SHOT_MS;
const BANG = sq(3_300);
const FLIGHT_MS = 820;
/** The rifle's grip, relative to the body. */
const GRIP = { x: 2, y: 8 };
const MUZZLE = { x: 50, y: -1.6 };
/** The street, in the world: the shop's corner, the cover wall, the crate with the can on it. */
const FACADE_X = 212;
const WALL_X = 140;
const CRATE_X = 180;
const CAN_FOOT = GROUND - 22;
const CAN_SIZE = 1.5;
/** The path: muzzle, the sign plate on the shop, the pavement, the lamp, the can. */
const PATH_X = [0, FACADE_X - 5, 72, FACADE_X - 40, CRATE_X] as number[];
const PATH_Y = [0, GROUND - 110, GROUND, GROUND - 140, CAN_FOOT - 8] as number[];
const AIM = Math.atan2((PATH_Y[1] as number) - GRIP.y, (PATH_X[1] as number) - GRIP.x);
PATH_X[0] = GRIP.x + MUZZLE.x * Math.cos(AIM) - MUZZLE.y * Math.sin(AIM);
PATH_Y[0] = GRIP.y + MUZZLE.x * Math.sin(AIM) + MUZZLE.y * Math.cos(AIM);
/** How far along the path each point is. */
const PATH_AT: number[] = [0];
for (let i = 1; i < PATH_X.length; i++) {
  PATH_AT.push((PATH_AT[i - 1] as number) + Math.hypot((PATH_X[i] as number) - (PATH_X[i - 1] as number), (PATH_Y[i] as number) - (PATH_Y[i - 1] as number)));
}
const PATH_LEN = PATH_AT[PATH_AT.length - 1] as number;
/** When the shot reaches point `i`, as a fraction of the move. */
const hitAt = (i: number): number => BANG + sq((FLIGHT_MS * (PATH_AT[i] as number)) / PATH_LEN);
const CAN_HIT = hitAt(4);
/** The whole picture holds still this long when the can is hit. */
const HOLD_MS = 90;
const HIT_NAMES = ['', 'ring1', 'ring2', 'ring3', 'ring4'] as const;
const HIT_SAY = ['', 'キンッ', 'チュイン', 'カンッ', 'カコーンッ'] as const;
const DASH = 24;
const POINT = { x: 0, y: 0, rot: 0 };
const CAN_TOSS = { x: CRATE_X, y: CAN_FOOT, vx: 46, vy: -250, gravity: 720, floor: GROUND, bounce: 0.42, grip: 0.55, spin: 760 };

/** The bounce that falls between `from` and `to` along the path, or 0 for none. */
function cornerIn(from: number, to: number): number {
  for (let i = 1; i < PATH_AT.length - 1; i++) {
    const at = PATH_AT[i] as number;
    if (at > from && at < to) return i;
  }
  return 0;
}
/** The can's first landing, ms after it is hit (it is thrown up off the crate and falls to the ground). */
const CAN_LANDS_MS = HOLD_MS + (1_000 * (-CAN_TOSS.vy + Math.sqrt(CAN_TOSS.vy * CAN_TOSS.vy + 2 * CAN_TOSS.gravity * (GROUND - CAN_FOOT)))) / CAN_TOSS.gravity;

/** Where the shot is `d` units along its path. */
function along(d: number): typeof POINT {
  let i = 1;
  while (i < PATH_AT.length - 1 && d > (PATH_AT[i] as number)) i++;
  const a = PATH_AT[i - 1] as number;
  const span = (PATH_AT[i] as number) - a;
  const t = clamp((d - a) / span, 0, 1);
  const x0 = PATH_X[i - 1] as number;
  const y0 = PATH_Y[i - 1] as number;
  const x1 = PATH_X[i] as number;
  const y1 = PATH_Y[i] as number;
  POINT.x = lerp(x0, x1, t);
  POINT.y = lerp(y0, y1, t);
  POINT.rot = Math.atan2(y1 - y0, x1 - x0) * DEG;
  return POINT;
}

const SHOT = { props: 0, spot: 0, glance: 0, lift: 0, aim: 0, wink: 0, still: 0, kick: 0, cool: 0, squawk: 0, glare: 0 };

function shotBeats(q: number): typeof SHOT {
  SHOT.props = smoothstep(0, sq(250), q) * (1 - smoothstep(sq(7_400), sq(7_900), q));
  SHOT.spot = bell(q, sq(350), sq(500), sq(1_250), sq(1_450));
  SHOT.glance = bell(q, sq(650), sq(850), sq(1_250), sq(1_450));
  SHOT.lift = smoothstep(sq(1_500), sq(2_100), q) * (1 - smoothstep(sq(6_700), sq(7_300), q));
  SHOT.aim = smoothstep(sq(1_950), sq(2_400), q) * (1 - smoothstep(sq(5_300), sq(5_800), q));
  SHOT.wink = bell(q, sq(2_250), sq(2_450), sq(4_700), sq(4_900));
  SHOT.still = bell(q, sq(2_850), sq(2_950), BANG - sq(10), BANG);
  SHOT.kick = q < BANG ? 0 : springAt(((q - BANG) * SHOT_MS) / 1_000, 2.6, 7) * (1 - smoothstep(BANG + sq(700), BANG + sq(1_100), q));
  SHOT.cool = bell(q, sq(4_700), sq(4_950), sq(5_950), sq(6_050));
  SHOT.squawk = bell(q, sq(6_000), sq(6_040), sq(6_500), sq(6_700));
  SHOT.glare = bell(q, sq(6_550), sq(6_750), sq(7_500), sq(7_800));
  return SHOT;
}

/**
 * The banked shot. A little yellow parrot on its head spots the target: a tin
 * can on a crate, hidden behind a block wall down the street. It lifts a long
 * rifle and aims at nothing at all, at the side of a shop, one eye shut, the
 * parrot baffled. Bang: the shot rings off a sign plate on the shop, skips off
 * the pavement, rings off a lamp and drops straight down onto the can behind
 * the wall, three bounces and in. The can is knocked flying. Smoke curls off
 * the barrel; it is very cool about it; the parrot shrieks in its ear.
 */
const bankedRifleShot: SuperpowerDef = {
  title: 'Banked Rifle Shot',
  costume: { body: 'trenchCoat' },
  ms: SHOT_MS,
  pose(p, { q, e, k }) {
    const b = shotBeats(q);
    // A look down the street at where the parrot points.
    p.gazeX = lerp(p.gazeX, 0.85, Math.max(b.spot, b.glance) * k);
    p.gazeY = lerp(p.gazeY, 0.25, b.glance * k);
    blend(p, halfLid, b.glance * 0.6 * k);
    // Aimed: one eye shut, the other hard on the scope, utterly still.
    blend(p, fierce, b.aim * (1 - b.cool) * k);
    p.wink = lerp(p.wink, 1, b.wink * k);
    p.gazeX = lerp(p.gazeX, 0.6, b.aim * (1 - b.cool) * k);
    p.gazeY = lerp(p.gazeY, -0.3, b.aim * (1 - b.cool) * k);
    p.rot += 4 * b.aim * k;
    p.stretch -= 0.03 * b.still * k;
    // The kick of the shot, springing back.
    p.x -= 5 * b.kick * k;
    p.rot -= 8 * b.kick * k;
    // Cool, after: lids low, the barrel smoking.
    blend(p, halfLid, b.cool * k);
    p.gazeX = lerp(p.gazeX, 0.3, b.cool * k);
    p.gazeY = lerp(p.gazeY, 0.1, b.cool * k);
    // The shriek in its ear: jolted, eyes screwed shut, a hop.
    blend(p, squeeze, b.squawk * k);
    p.y -= 5 * bell(q, sq(6_000), sq(6_050), sq(6_120), sq(6_350)) * k;
    p.x -= 2 * b.squawk * k;
    p.x += 0.8 * Math.sin(e / 25) * b.squawk * k;
    // Then a long flat look up at the bird.
    blend(p, halfLid, b.glare * k);
    p.gazeX = lerp(p.gazeX, 0.05, b.glare * k);
    p.gazeY = lerp(p.gazeY, -0.95, b.glare * k);
    p.slant = lerp(p.slant, -6, b.glare * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const b = shotBeats(q);
    const wx = (x: number): number => x - kit.body.x;
    const wy = (y: number): number => y - kit.body.y;
    const flown = clamp(((q - BANG) * SHOT_MS) / FLIGHT_MS, 0, 1) * PATH_LEN;

    // The shots: the street to see where everything is; close on the aim; wide for the flight; back in for the joke.
    if (q < BANG) {
      // The street; then a slow push in on the aim as the rifle comes up, creeping closer while it waits.
      // It opens a little closer and eases out to the whole street.
      const open = smoothstep(0, sq(1_000), q);
      const u = smoothstep(sq(1_300), sq(2_500), q);
      kit.camera(zoomTo(zoomTo(0.62, 0.42, open), 1.3, u) * lerp(1, 1.5 / 1.3, smoothstep(sq(2_500), BANG, q)), lerp(lerp(40, 96, open), 14, u));
    } else if (q < sq(5_200)) kit.camera(0.42, 96);
    else {
      // A slow push back in for the joke.
      const u = smoothstep(sq(5_200), sq(6_100), q);
      kit.camera(zoomTo(0.42, 1, u), lerp(96, 12, u));
    }
    // The shot goes off on a white frame: the camera cuts wide on it to follow the ricochets.
    if (kit.once('bangCut', BANG)) kit.cut();

    // The street: the corner of a shop, a block wall, a crate behind it.
    const props = b.props;
    if (props > 0.01) {
      kit.back('p07Street', wx(0), wy(GROUND), 0, 1, props);
      kit.back('p07Facade', wx(FACADE_X), wy(GROUND), 0, 1, props);
      kit.back('p07Crate', wx(CRATE_X), wy(GROUND), 0, 1, props);
      kit.back('p07BlockWall', wx(WALL_X), wy(GROUND), 0, 1, props);
      // The pavement keeps the chip the shot knocked out of it.
      if (q > hitAt(2)) kit.back('p07Scorch', wx(PATH_X[2] as number), wy(GROUND - 0.5), 0, 1.4, props);
    }
    // The can, on its crate until the shot knocks it flying; then it bounces and rolls to rest.
    if (q < CAN_HIT) {
      if (props > 0.01) kit.back('tinCan', wx(CRATE_X), wy(CAN_FOOT), 0, CAN_SIZE, props);
    } else {
      const t = Math.max(0, ((q - CAN_HIT) * SHOT_MS - HOLD_MS) / 1_000);
      const f = tossAt(t, CAN_TOSS, CAN_AT);
      kit.back('tinCanHit', wx(f.x), wy(f.y), f.rot, CAN_SIZE, props);
      if (kit.once('canLands', CAN_HIT + sq(CAN_LANDS_MS))) {
        kit.spawn({ kind: 'dust', life: 600, x: wx(f.x), y: wy(GROUND - 2), vx: -20, scale0: 1.6, scale1: 3 });
        kit.shout('カラン', wx(f.x) - 20, wy(GROUND - 34), -8, 'paper', 1.6, 700);
      }
    }

    // The parrot on its head: it spots the can and points; baffled by the aim; shrieks.
    const r = kit.body.rot / DEG;
    const hop = 3 * bell(q, sq(6_000), sq(6_040), sq(6_150), sq(6_400)) + Math.abs(Math.sin(e / 150)) * 1.4 * b.spot;
    const px = 2 * Math.cos(r) + 25.5 * Math.sin(r);
    const py = 2 * Math.sin(r) - 25.5 * Math.cos(r) - hop;
    const baffled = bell(q, sq(2_450), sq(2_550), sq(3_050), sq(3_200));
    const look = baffled > 0.5 && Math.floor((q - sq(2_450)) / sq(260)) % 2 === 0 ? -1 : 1;
    const parrot = b.squawk > 0.3 ? 'parrotSquawk' : b.spot > 0.3 ? 'p07ParrotPoint' : 'yellowParrot';
    kit.front(parrot, px, py, kit.body.rot + 6 * b.spot, 1.3, smoothstep(0, sq(250), q) * (1 - smoothstep(sq(7_600), sq(7_950), q)), look);
    if (kit.once('spot', sq(500))) {
      kit.shout('ピピッ!', 18, -62, 8, 'fxGold', 2, 900);
    }
    if (kit.once('huh', sq(2_500)) && kit.emotes.manga) kit.spawn({ kind: 'question', life: 650, x: 16, y: -50, vy: -8, scale0: 0.9, scale1: 1.1 });

    // The rifle: lifted to the shoulder and aimed at the side of the shop; kicked; smoking; lowered.
    const aimDeg = AIM * DEG;
    if (b.lift > 0.01) {
      const rest = 1 - b.aim;
      const rot = lerp(aimDeg, 24, rest) - 12 * b.kick;
      const gx = GRIP.x - 3 * b.kick + 10 * rest;
      const gy = GRIP.y + 6 * rest;
      kit.put('p07Rifle', gx, gy, rot, 1);
      const c = Math.cos(rot / DEG);
      const s = Math.sin(rot / DEG);
      kit.hand(gx + 1, gy + 3);
      kit.hand(gx + 26 * c - 1 * s, gy + 26 * s + 1 * c + 2);
      const mx = gx + MUZZLE.x * c - MUZZLE.y * s;
      const my = gy + MUZZLE.x * s + MUZZLE.y * c;
      // A glint off the scope while it waits.
      if (b.still > 0.5 && kit.once('glint', sq(3_000))) kit.spawn({ kind: 'glint', life: 380, x: gx + 18 * c + 10 * s, y: gy + 18 * s - 10 * c, scale0: 0.5, scale1: 1.5 });
      // Smoke curling off the barrel afterwards.
      if (q > BANG + sq(150) && q < sq(6_000) && kit.every(200)) {
        kit.spawn({ kind: 'smokePuff', life: 1_100, x: mx, y: my - 1, vy: -16, vx: 5, wobble: 4, wobbleRate: 3, scale0: 0.3, scale1: 0.9 });
      }
      if (kit.once('bang', BANG)) {
        kit.spawn({ kind: 'p07Muzzle', life: 120, x: mx, y: my, rot0: rot, scale0: 2.2, scale1: 2.8 });
        kit.jolt(3);
      }
    }
    // The held beat before the shot: focus lines close in.
    const focus = bell(q, sq(2_700), sq(2_900), BANG, BANG + sq(40));
    if (focus > 0.01) kit.back(Math.floor(e / 90) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.15, 0.6 * focus);
    kit.flash(0.5 * bell(q, BANG - sq(8), BANG, BANG + sq(30), BANG + sq(60)));
    if (kit.once('bangSay', BANG)) kit.shout('ズドンッ', -20, -74, -8, 'fxOrange', 2.6, 900);

    // The shot along its banked path: a white-hot slug with a short glowing tail, a dotted line left behind it.
    const trail = (q > BANG ? 1 : 0) * (1 - smoothstep(sq(5_400), sq(6_000), q));
    if (trail > 0.01) {
      for (let d = 0; d < flown - 1; d += DASH) {
        const at = along(d + 0.5);
        const piece = Math.min(DASH, flown - d);
        // A piece that turns a corner is drawn in two halves.
        const corner = cornerIn(d, d + piece);
        if (corner > 0) {
          const split = (PATH_AT[corner] as number) - d;
          kit.front('p07PathDash', wx(at.x), wy(at.y), at.rot, 1, trail, split / DASH);
          const turn = along((PATH_AT[corner] as number) + 0.5);
          kit.front('p07PathDash', wx(turn.x), wy(turn.y), turn.rot, 1, trail, (piece - split) / DASH);
        } else {
          kit.front('p07PathDash', wx(at.x), wy(at.y), at.rot, 1, trail, piece / DASH);
        }
      }
      if (flown < PATH_LEN) {
        for (let i = 5; i >= 0; i--) {
          const at = along(Math.max(0, flown - i * 5));
          kit.front('p07Slug', wx(at.x), wy(at.y), 0, (i === 0 ? 1.3 : 1 - i * 0.13) * 2, i === 0 ? 1 : 0.7 - i * 0.1);
        }
      }
    }
    for (let i = 1; i < PATH_X.length; i++) {
      if (kit.once(HIT_NAMES[i] as string, hitAt(i))) {
        const x = wx(PATH_X[i] as number);
        const y = wy(PATH_Y[i] as number);
        kit.spawn({ kind: 'p07Ping', life: 300, x, y, scale0: i === 4 ? 2.6 : 1.8, scale1: i === 4 ? 4.4 : 3.2 });
        for (let j = 0; j < 6; j++) {
          const angle = (j / 6) * TAU + i;
          // Near the ground the sparks only fly upward, so none falls through it.
          const up = i === 2 || i === 4 ? -Math.abs(Math.sin(angle)) : Math.sin(angle);
          kit.spawn({ kind: 'p07Spark', life: 480, x, y, vx: 220 * Math.cos(angle), vy: 220 * up - 60, drag: 4, gravity: 260, scale0: 2, scale1: 0.6 });
        }
        if (i === 2) {
          // The pavement: grit thrown up, falling back to lie where it lands.
          for (let j = 0; j < 5; j++) kit.spawn({ kind: 'pebble', life: 2_600, x: x + 4 * (j - 2), y: y - 2, vx: -50 + 25 * j, vy: -140 - 40 * kit.random(), gravity: 600, floor: wy(GROUND), bounce: 0.35, spin: 300, scale0: 0.7, scale1: 0.6 });
          kit.spawn({ kind: 'dust', life: 600, x, y: y - 3, scale0: 1.6, scale1: 3.4 });
        }
        const right = (PATH_X[i] as number) > 150;
        kit.shout(HIT_SAY[i] as string, x + (right ? -30 : 10), y - (i === 4 ? 34 : 18), right ? 8 : -8, i === 4 ? 'fxOrange' : 'paper', i === 4 ? 2.8 : 2.2, 800);
        kit.jolt(i === 4 ? 4 : 1.2);
      }
    }
    // The cool aftermath: a puff to clear the barrel.
    if (kit.once('puff', sq(5_400))) kit.shout('フッ', 40, -40, 6, 'paper', 1.1, 700);

    // The shriek.
    if (kit.once('squawk', sq(6_000))) {
      kit.shout('ギャーッ!!', -10, -66, -6, 'fxGold', 1.6, 900);
      kit.spawn({ kind: 'shockRing', life: 320, x: px + 6, y: py - 8, scale0: 0.2, scale1: 0.9 });
      kit.sweat();
    }
    if (kit.once('squawk2', sq(6_380))) kit.shout('ギャッ', 34, -54, 10, 'fxGold', 1.1, 600);

    return { mouth: b.squawk > 0.3 ? [0.45, 0] : b.cool > 0.3 && q > sq(5_350) && q < sq(5_600) ? [0.2, 0.2] : b.cool > 0.3 ? [0.05, 0.6] : b.glare > 0.3 ? [0.04, 0] : null, head: null };
  },
};
const CAN_AT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

// ─────────────────────────────────────────────────────────────────────────────
// Sparkling poses.
// ─────────────────────────────────────────────────────────────────────────────

const FLEX_MS = 8_200;
const fq = (ms: number): number => ms / FLEX_MS;
const RIP = fq(1_700);
const POSE_TWO = fq(4_300);
const BIG = 0.24;

const FLEX = { worn: 0, shirt: 0, strain: 0, muscle: 0, pose1: 0, pose3: 0, weep: 0, deflate: 0, shy: 0 };

function flexBeats(q: number): typeof FLEX {
  FLEX.worn = smoothstep(fq(150), fq(400), q) * (1 - smoothstep(fq(7_700), fq(7_950), q));
  FLEX.shirt = smoothstep(0, fq(300), q) * (1 - smoothstep(RIP, RIP + fq(30), q));
  FLEX.strain = bell(q, fq(400), fq(900), RIP - fq(40), RIP);
  FLEX.muscle = smoothstep(RIP, RIP + fq(120), q) * (1 - smoothstep(fq(7_000), fq(7_300), q));
  FLEX.pose1 = bell(q, RIP + fq(40), RIP + fq(140), POSE_TWO - fq(120), POSE_TWO);
  FLEX.pose3 = bell(q, POSE_TWO - fq(60), POSE_TWO + fq(80), fq(7_000), fq(7_300));
  FLEX.weep = bell(q, fq(5_300), fq(5_600), fq(6_800), fq(7_000));
  FLEX.deflate = bell(q, fq(7_000), fq(7_100), fq(7_250), fq(7_400));
  FLEX.shy = smoothstep(fq(7_250), fq(7_500), q) * (1 - smoothstep(fq(7_900), fq(8_200), q));
  return FLEX;
}

/** The body's grow factor this frame, eased by presence the way the kit eases it. */
const flexGrow = (q: number, k: number): number => lerp(1, 1 + 0.06 * FLEX.strain + BIG * flexBeats(q).muscle, k);
/** A point on the body, moved where it is when the body has grown by `g` from its feet. */
const onBody = (x: number, y: number, g: number): { x: number; y: number } => {
  AT.x = x * g;
  AT.y = GROUND + (y - GROUND) * g;
  return AT;
};
const AT = { x: 0, y: 0 };

/**
 * Sparkling poses. A huge sentimental strongman, in miniature: a single curl
 * on its head and a fine moustache. It swells, straining, until the shirt
 * bursts off it in shreds and its buttons go flying. Then the pose: both
 * enormous arms flexed overhead, held, in a rosy blaze, pink sparkles pouring
 * off it. A second pose, arms crushed down in front, trembling with power,
 * and it is so moved by its own beauty it weeps rivers. Then the muscles go
 * down with a hiss, and it is a small round thing again, rather embarrassed.
 */
const sparklingMusclePose: SuperpowerDef = {
  title: 'Sparkling Muscle Pose',
  ms: FLEX_MS,
  pose(p, { q, e, k }) {
    const b = flexBeats(q);
    // Swelling up: chest out, eyes screwed shut, shaking harder and harder.
    blend(p, squeeze, b.strain * k);
    p.x += (0.3 + 1.4 * b.strain) * Math.sin(e / 22) * b.strain * k;
    p.pear -= 0.12 * b.strain * k;
    // The great pose: proud and fierce, chin up, eyes front.
    blend(p, fierce, b.pose1 * k);
    p.slant = lerp(p.slant, -8, b.pose1 * k);
    p.gazeX = lerp(p.gazeX, 0, b.pose1 * k);
    p.gazeY = lerp(p.gazeY, -0.15, b.pose1 * k);
    p.rot += 2 * Math.sin(e / 400) * b.pose1 * k;
    // The second: crushed down and straining, trembling with power...
    blend(p, fierce, b.pose3 * (1 - b.weep) * k);
    p.pear += 0.07 * b.pose3 * k;
    p.stretch -= 0.02 * b.pose3 * k;
    p.x += 0.5 * Math.sin(e / 20) * b.pose3 * (1 - b.weep) * k;
    // ...and overcome: weeping rivers, chin up.
    blend(p, squeeze, b.weep * k);
    p.rot -= 4 * b.weep * k;
    p.y -= 1 * b.weep * k;
    // Down again with a hiss; then small and embarrassed, eyes sliding away.
    p.stretch -= 0.12 * b.deflate * k;
    blend(p, sad, b.shy * 0.6 * k);
    p.gazeX = lerp(p.gazeX, -0.7, b.shy * k);
    p.gazeY = lerp(p.gazeY, 0.5, b.shy * k);
    p.blush = Math.max(p.blush, b.shy * k);
    p.y += 1.2 * b.shy * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const b = flexBeats(q);
    const k = clamp(kit.out, 0, 1);
    const g = flexGrow(q, k);
    kit.grow(1 + 0.06 * b.strain + BIG * b.muscle);

    // The shots: close as it strains; the rip blows the camera back to a low wide angle for the pose;
    // in close on the tears; back to normal for the joke.
    if (q < RIP) kit.camera(lerp(1.1, 1.35, smoothstep(fq(400), RIP, q)), 0, 4);
    else if (q < POSE_TWO) kit.camera(lerp(0.9, 1, smoothstep(RIP, POSE_TWO, q)), 0, -16, -3);
    else if (q < fq(7_000)) kit.camera(lerp(1, 1.2, smoothstep(POSE_TWO, fq(6_600), q)), 0, -6, 2);
    else kit.camera(1.05, 0, 2);
    kit.shake(1.2 * b.strain * b.strain);

    // A rosy blaze behind every pose.
    const glow = Math.max(b.pose1, b.pose3) * (1 - 0.4 * b.weep);
    if (glow > 0.01) {
      const c = onBody(0, -4, g);
      kit.back('p07PinkHalo', c.x, c.y, (e / 50) % 360, (1.15 + 0.05 * Math.sin(e / 200)) * (1 + 0.3 * bell(q, RIP, RIP + fq(80), RIP + fq(200), RIP + fq(500))), glow);
    }

    // The shirt, straining, then gone in shreds, its buttons popping off.
    if (b.shirt > 0.01) {
      const c = onBody(0, 0, g);
      kit.front('uniformShirt', c.x + 0.3 * Math.sin(e / 18) * b.strain, c.y, kit.body.rot, g, b.shirt);
    }
    if (b.strain > 0.5 && kit.every(260)) kit.spawn({ kind: 'drop', life: 500, x: 24 * kit.flip(), y: -12, vy: 10, scale0: 0.7, scale1: 0.8 });
    if (kit.once('pop', RIP - fq(250))) {
      kit.spawn({ kind: 'p07Button', life: 2_600, x: 0, y: 17, vx: 70, vy: -170, gravity: 600, floor: GROUND, bounce: 0.55, spin: 700, scale0: 1.4, scale1: 1.4 });
      kit.shout('プチッ', 20, -10, 8, 'paper', 1, 500);
    }
    if (kit.once('strain', fq(700))) kit.shout('ぬうう…', -46, -36, -8, 'paper', 1.1, 900);
    kit.flash(0.6 * bell(q, RIP - fq(10), RIP, RIP + fq(30), RIP + fq(60)));
    if (kit.once('rip', RIP)) {
      kit.jolt(6);
      kit.shout('バリィッ!!', -56, -86, -8, 'paper', 2.2, 1_000);
      kit.spawn({ kind: 'shockRing', life: 450, y: -4, scale0: 0.8, scale1: 2.6 });
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * TAU + 0.3;
        kit.spawn({
          kind: i % 2 === 0 ? 'shirtShredA' : 'shirtShredB',
          life: 2_600,
          x: 24 * Math.cos(angle),
          y: 10 + 14 * Math.sin(angle),
          vx: 150 * Math.cos(angle),
          vy: 110 * Math.sin(angle) - 160,
          gravity: 420,
          floor: GROUND,
          bounce: 0.2,
          spin: 400 * (i % 2 === 0 ? 1 : -1),
          scale0: 1.8,
          scale1: 1.6,
        });
      }
      for (let i = 0; i < 3; i++) {
        kit.spawn({ kind: 'p07Button', life: 2_800, x: -6 + 6 * i, y: 12 + 5 * i, vx: -90 + 90 * i, vy: -200 - 30 * i, gravity: 600, floor: GROUND, bounce: 0.55, spin: 900, scale0: 1.4, scale1: 1.4 });
      }
      // The sparkles burst off it.
      for (let j = 0; j < 12; j++) {
        const angle = (j / 12) * TAU;
        kit.spawn({ kind: j % 3 === 0 ? 'p07Sparkle' : 'p07Glitter', life: 900, x: 30 * Math.cos(angle), y: -6 + 30 * Math.sin(angle), vx: 260 * Math.cos(angle), vy: 260 * Math.sin(angle), drag: 3.5, scale0: 2.2, scale1: 0.8, spin: 120 });
      }
    }

    // The great pose: both arms flexed overhead.
    if (b.pose1 > 0.01) {
      // They swing up out of the burst shirt: from low at its sides, growing as they curl up into the flex.
      const out = smoothstep(RIP, RIP + fq(260), q);
      const s = g * lerp(0.4, 0.85, out);
      const swing = 70 * (1 - out);
      // One point at a time: `onBody` hands back the same object each call.
      const r = onBody(lerp(8, 13, out), lerp(10, -2, out), g);
      kit.back('flexArmUp', r.x, r.y, swing, s, Math.min(1, b.pose1 * 2), 1);
      const l = onBody(lerp(-8, -13, out), lerp(10, -2, out), g);
      kit.back('flexArmUp', l.x, l.y, -swing, s, Math.min(1, b.pose1 * 2), -1);
    }
    // The second: arms crushed down in front, fists meeting.
    const arms3 = b.pose3 * (1 - b.deflate) + b.deflate * (1 - smoothstep(fq(7_100), fq(7_300), q));
    if (arms3 > 0.01 && q < fq(7_300)) {
      const c = onBody(0, 0, g);
      const shrink = 1 - 0.7 * smoothstep(fq(7_000), fq(7_300), q);
      const s = g * (0.6 + 0.4 * Math.min(1, b.pose3 + b.deflate)) * shrink;
      kit.front('crabArm', c.x, c.y, kit.body.rot, s, 1, 1);
      kit.front('crabArm', c.x, c.y, kit.body.rot, s, 1, -1);
    }
    if (kit.once('pose1', RIP + fq(160))) kit.shout('ふんっ!', 44, -78, 8, 'fxPink', 1.8, 1_000);
    if (kit.once('pose3', POSE_TWO + fq(80))) {
      kit.shout('むんっ!', -60, -64, -8, 'fxPink', 1.7, 1_000);
      kit.jolt(2);
      for (let j = 0; j < 10; j++) {
        const angle = (j / 10) * TAU + 0.3;
        kit.spawn({ kind: j % 2 === 0 ? 'p07Sparkle' : 'p07Glitter', life: 800, x: 34 * Math.cos(angle), y: -4 + 30 * Math.sin(angle), vx: 200 * Math.cos(angle), vy: 200 * Math.sin(angle), drag: 3.5, scale0: 1.8, scale1: 0.6, spin: 120 });
      }
    }
    // Sparkles pour off it while it holds a pose, flung outward and hanging in the air.
    if (glow > 0.5 && kit.every(55)) {
      const angle = kit.random() * TAU;
      const reach = 28 + 8 * kit.random();
      const big = kit.random() < 0.35;
      kit.spawn({ kind: big ? 'p07Sparkle' : 'p07Glitter', life: 900, x: reach * Math.cos(angle) * g, y: -6 + reach * 0.95 * Math.sin(angle) * g, vx: 140 * Math.cos(angle), vy: 140 * Math.sin(angle), drag: 3, scale0: big ? 0.6 : 0.8, scale1: big ? 1.8 : 1.4, spin: 90 * kit.flip() });
    }

    // The curl and the moustache, worn the whole way through.
    if (b.worn > 0.01) {
      const top = onBody(-2, -26, g);
      kit.front('heroCurl', top.x, top.y + 1, kit.body.rot - 8 * b.shy + 6 * Math.sin(e / 160) * b.pose1, g * 1.3, b.worn);
      const [le, re] = kit.body.eyes;
      const lip = onBody(0, (le.y + re.y) / 2 + 10.5, g);
      kit.front('fineMoustache', lip.x, lip.y, kit.body.rot, g, b.worn);
    }

    // Weeping: rivers from both eyes.
    if (b.weep > 0.01) {
      const [left, right] = kit.body.eyes;
      const flick = Math.floor(e / 90) % 2 === 0;
      const r = onBody(right.x + 2, right.y + 7, g);
      kit.front(flick ? 'tearRiverA' : 'tearRiverB', r.x, r.y, 0, g * b.weep, 1, 1);
      const l = onBody(left.x - 2, left.y + 7, g);
      kit.front(flick ? 'tearRiverB' : 'tearRiverA', l.x, l.y, 0, g * b.weep, 1, -1);
      if (kit.every(110)) kit.spawn({ kind: 'drop', life: 900, x: kit.flip() * (30 + 6 * kit.random()) * g, y: 20, vy: -60, vx: kit.flip() * 30, gravity: 400, floor: GROUND, bounce: 0.3, scale0: 0.9, scale1: 0.7 });
    }
    if (kit.once('weep', fq(5_450))) kit.shout('うおおおん…', -60, -40, -10, 'fxCyan', 1.5, 1_400);

    // The hiss as the muscles go down.
    if (kit.once('hiss', fq(7_020))) {
      kit.shout('シュウゥ…', 30, -44, 8, 'paper', 1.2, 900);
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'steamPuff', life: 800, x: side * 26, y: 0, vx: side * 40, vy: -14, scale0: 0.6, scale1: 1.3 });
      }
    }
    if (kit.once('shy', fq(7_350))) kit.sweat();
    if (b.shy > 0.01) {
      kit.hand(-7, 18);
      kit.hand(7, 18);
    }

    return {
      mouth: b.strain > 0.3 ? [0.15, 0] : b.weep > 0.3 ? [0.6 + 0.1 * Math.sin(e / 60), 0] : Math.max(b.pose1, b.pose3) > 0.3 ? [0.3, 0.7] : b.shy > 0.3 ? [0.08, 0] : null,
      head: null,
    };
  },
};

export const SUPERPOWERS_07: Record<string, SuperpowerDef> = { shadowWolfPair, preciseStoneCut, spokenStopCommand, bankedRifleShot, sparklingMusclePose };
