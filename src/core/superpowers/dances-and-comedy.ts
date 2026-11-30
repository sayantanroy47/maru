/**
 * Superpowers: dances and comedy. Each entry is a `SuperpowerDef` (see
 * ../superpower-kit.ts); golden-transformation.ts is the worked example. Names are generic:
 * no show, character or technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/dances-and-comedy.ts. Beats are written in
 * milliseconds and turned into fractions of the move, so the fast things keep
 * their real speed.
 *
 * The three dances share a small rig: a dance is a list of moves, each starting
 * at a moment; a move places the body and both hands, and the change from one
 * move to the next takes a fixed short time, so a routine reads as a sequence
 * of clean, countable steps.
 */
import { blend, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { noise } from '../shape-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** Eased with a little overshoot, for things that pop up and settle. */
const popOut = (t: number): number => {
  const u = Math.min(1, Math.max(0, t)) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};
/** A hump 0..1..0 across `from..from+len`, as a sine. */
const hump = (t: number, from: number, len: number): number => {
  const u = (t - from) / len;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};

// ── the dance rig ────────────────────────────────────────────────────────────

/** Where the body is and where both hands are, for one moment of a dance. Hand kinds index HAND_KINDS. */
interface Rig {
  x: number;
  y: number;
  rot: number;
  st: number;
  lx: number;
  ly: number;
  lr: number;
  lk: number;
  rx: number;
  ry: number;
  rr: number;
  rk: number;
}
const blankRig = (): Rig => ({ x: 0, y: 0, rot: 0, st: 0, lx: 0, ly: 0, lr: 0, lk: 0, rx: 0, ry: 0, rr: 0, rk: 0 });
/** The rig for this frame, and the end of the move before it while the change is under way. */
const RIG = blankRig();
const FROM = blankRig();

const HAND = 0;
const POINT = 1;
const POM_PINK = 2;
const POM_GOLD = 3;
const HAND_KINDS: readonly SpriteKind[] = ['hand', 'p24Point', 'p24PomPink', 'p24PomGold'];

function setBody(r: Rig, x: number, y: number, rot: number, st: number): void {
  r.x = x;
  r.y = y;
  r.rot = rot;
  r.st = st;
}
function setHands(r: Rig, lx: number, ly: number, lr: number, lk: number, rx: number, ry: number, rr: number, rk: number): void {
  r.lx = lx;
  r.ly = ly;
  r.lr = lr;
  r.lk = lk;
  r.rx = rx;
  r.ry = ry;
  r.rr = rr;
  r.rk = rk;
}
/** `r` becomes the mix from `from` (t = 0) to itself (t = 1). The hands change kind halfway. */
function mixRig(r: Rig, from: Rig, t: number): void {
  r.x = lerp(from.x, r.x, t);
  r.y = lerp(from.y, r.y, t);
  r.rot = lerp(from.rot, r.rot, t);
  r.st = lerp(from.st, r.st, t);
  r.lx = lerp(from.lx, r.lx, t);
  r.ly = lerp(from.ly, r.ly, t);
  r.lr = lerp(from.lr, r.lr, t);
  r.rx = lerp(from.rx, r.rx, t);
  r.ry = lerp(from.ry, r.ry, t);
  r.rr = lerp(from.rr, r.rr, t);
  if (t < 0.5) {
    r.lk = from.lk;
    r.rk = from.rk;
  }
}

/** Places the body and hands for move `move` (-1 before the first), `f` ms into it, `ms` into the dance. */
type MoveFn = (r: Rig, move: number, f: number, ms: number) => void;

/** Fill RIG for this moment of a dance and say which move it is in. */
function rigAt(fn: MoveFn, starts: readonly number[], ms: number, change: number): number {
  let move = -1;
  for (let i = 0; i < starts.length; i++) if (ms >= (starts[i] ?? Infinity)) move = i;
  const start = move < 0 ? 0 : (starts[move] ?? 0);
  const f = ms - start;
  fn(RIG, move, f, ms);
  if (move >= 0 && f < change) {
    const before = move === 0 ? 0 : (starts[move - 1] ?? 0);
    fn(FROM, move - 1, start - before, start);
    mixRig(RIG, FROM, smoothstep(0, change, f));
  }
  return move;
}

function drawHands(kit: SuperKit, r: Rig, scale = 1, opacity = 1): void {
  kit.front(HAND_KINDS[r.lk] ?? 'hand', r.lx, r.ly, r.lr, scale, opacity);
  kit.front(HAND_KINDS[r.rk] ?? 'hand', r.rx, r.ry, r.rr, scale, opacity);
}
/** Both feet on the ground under it (not following its bounce), `lift` raising them with a jump. */
function drawFeet(kit: SuperKit, lx: number, rx: number, lift = 0): void {
  const y = 25.6 - kit.body.y - lift;
  kit.front('foot', lx, y, 0, 1);
  kit.front('foot', rx, y, 0, 1);
}

// ── the ending-credits line dance ────────────────────────────────────────────

const ED_MS = 7_800;
const ED = (ms: number): number => ms / ED_MS;
const ED_BEAT = 470;
const ED_POINT = 700;
const ED_HIPS = ED_POINT + 4 * ED_BEAT;
const ED_ROLL = ED_HIPS + 2 * ED_BEAT;
const ED_JUMP = ED_ROLL + 4 * ED_BEAT;
const ED_FINAL = 5_950;
const ED_DONE = 7_000;
/** Four points, the hip sway, the rolled hands, the jump, the finish, and hands down. */
const ED_MOVES = [ED_POINT, ED_POINT + ED_BEAT, ED_POINT + 2 * ED_BEAT, ED_POINT + 3 * ED_BEAT, ED_HIPS, ED_ROLL, ED_JUMP, ED_FINAL, ED_DONE] as const;
const ED_MINI_POSE: readonly SpriteKind[] = ['p24MiniPoint', 'p24MiniPoint', 'p24MiniPoint', 'p24MiniPoint', 'p24MiniHips', 'p24MiniRoll', 'p24MiniUp', 'p24MiniFinal', 'buddy'];
/** The back row: four copies in a line behind it, standing on a line further up the stage. */
const ED_MINI_X = [-74, -42, 42, 74] as const;
const ED_MINI_POP = [450, 150, 300, 600] as const;
const ED_MINI = 0.46;
const ED_ROW_GROUND = 3;

/** One arm up and out on side `s`, the other down and out on the other side; hips out the other way. */
function edPoint(r: Rig, s: number): void {
  if (s > 0) setHands(r, -31, 18, -135, POINT, 31, -28, 45, POINT);
  else setHands(r, -31, -28, -45, POINT, 31, 18, 135, POINT);
  setBody(r, -3 * s, 0, 6 * s, 0.02);
}
/** The rolled hands: two fists circling each other in front of its chest, rolling over from left to right. */
function edRollCentre(ms: number): number {
  return lerp(-10, 10, smoothstep(0.42, 0.58, (ms - ED_ROLL) / (ED_JUMP - ED_ROLL)));
}
const edMove: MoveFn = (r, move, f, ms) => {
  if (move < 0 || move === 8) {
    // Standing ready, hands loose at its sides.
    setHands(r, -24, 13, 0, HAND, 24, 13, 0, HAND);
    setBody(r, 0, 0, 0, 0);
  } else if (move < 4) {
    edPoint(r, move % 2 === 0 ? 1 : -1);
    r.y -= 1.6 * hump(f, 0, ED_BEAT);
  } else if (move === 4) {
    // The hip sway, hands on its hips.
    const ph = f / ED_BEAT;
    setHands(r, -27, 9, 0, HAND, 27, 9, 0, HAND);
    setBody(r, 3 * Math.cos(Math.PI * ph), -1.2 * Math.abs(Math.sin(Math.PI * ph)), -6 * Math.cos(Math.PI * ph), 0);
  } else if (move === 5) {
    const cx = edRollCentre(ms);
    const a = (f / ED_BEAT) * TAU;
    setHands(r, cx - 7 * Math.cos(a), 17 - 4.5 * Math.sin(a), 0, HAND, cx + 7 * Math.cos(a), 17 + 4.5 * Math.sin(a), 0, HAND);
    setBody(r, cx * 0.3, -1 * Math.abs(Math.sin(a)), cx * 0.7, 0);
  } else if (move === 6) {
    // Crouch, a jump with both hands thrown up, land.
    const crouch = bell(f, 0, 90, 150, 210);
    const air = hump(f, 150, 300);
    const land = hump(f, 450, 140);
    setHands(r, -21, -37 + 4 * crouch, 0, HAND, 21, -37 + 4 * crouch, 0, HAND);
    setBody(r, 0, 2 * crouch - 11 * air + 1.5 * land, 0, -0.12 * crouch + 0.07 * air - 0.08 * land);
  } else {
    // The finish: index finger straight up at the sky, the other hand on its hip.
    setHands(r, -27, 9, 0, HAND, 15, -41, 0, POINT);
    setBody(r, 0, -1, -5, 0.04);
  }
};

/**
 * The ending-credits dance. Four small copies of itself pop up in a line
 * behind it and all five dance in unison: the diagonal points, switching side
 * on every beat with the hips swinging the other way; the hip sway, hands on
 * hips; the rolled hands, fists circling round each other as they travel from
 * one side to the other; a jump with both hands up; and the finish, one finger
 * pointed straight up at the sky, the other hand on its hip, a wink. It holds
 * it a beat too long, the finger trembles, and it lets out a puff.
 */
const fiveCopyFinaleDance: SuperpowerDef = {
  title: 'Five-Copy Finale Dance',
  costume: { body: 'sailorTop' },
  ms: ED_MS,
  pose(p, { q, e, k }) {
    const ms = q * ED_MS;
    const move = rigAt(edMove, ED_MOVES, ms, 140);
    p.x += RIG.x * k;
    p.y += RIG.y * k;
    p.rot += RIG.rot * k;
    p.stretch += RIG.st * k;
    const dancing = bell(q, ED(200), ED(600), ED(ED_FINAL), ED(ED_FINAL + 200));
    const finish = bell(q, ED(ED_FINAL - 60), ED(ED_FINAL + 60), ED(ED_DONE), ED(ED_DONE + 200));
    const puff = bell(q, ED(ED_DONE + 100), ED(ED_DONE + 250), ED(7_550), 1);
    // Bright-eyed in the dance, looking along the raised arm.
    blend(p, wide, 0.35 * dancing * k);
    const look = move >= 0 && move < 4 ? (move % 2 === 0 ? 0.45 : -0.45) : move === 5 ? RIG.x / 8 : 0;
    p.gazeX = lerp(p.gazeX, look, dancing * k);
    p.gazeY = lerp(p.gazeY, move === 6 ? -0.5 : 0, dancing * k);
    // The finish: a wink and a cool, level eye.
    blend(p, halfLid, 0.6 * finish * k);
    p.wink = lerp(p.wink, 1, finish * k);
    p.gazeX = lerp(p.gazeX, 0.15, finish * k);
    p.gazeY = lerp(p.gazeY, -0.15, finish * k);
    p.x += 0.5 * Math.sin(e / 22) * bell(q, ED(6_700), ED(6_760), ED(ED_DONE), ED(ED_DONE + 40)) * k;
    // Out of breath and pleased with itself.
    blend(p, happy, puff * k);
    p.y += 1.2 * puff * k;
    p.blush = lerp(p.blush, 1, Math.max(finish, puff) * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * ED_MS;
    const move = rigAt(edMove, ED_MOVES, ms, 140);
    if (move >= 0 && move <= 7 && ms > ED_FINAL + 750 && ms < ED_DONE) RIG.rx += 0.7 * Math.sin(e / 22);
    const shown = smoothstep(ED(100), ED(400), q) * (1 - smoothstep(ED(7_450), ED(7_700), q));
    const air = move === 6 ? hump(ms - ED_JUMP, 150, 300) : 0;

    // The shot: one wide set-up on the whole line of five, drifting in a touch and leaning
    // with the jump; a slow push in on the finish, the finger and the wink, held as the back
    // row bows out; it settles to a medium shot for the puff.
    const push = smoothstep(ED_FINAL - 80, ED_FINAL + 520, ms);
    const settle = smoothstep(ED_DONE + 200, ED_DONE + 700, ms);
    const zoom = lerp(lerp(lerp(1, 0.58, smoothstep(0, 750, ms)), 0.61, smoothstep(ED_POINT + 200, ED_JUMP, ms)), lerp(0.98, 0.95, settle), push);
    const cx = 6 * push * (1 - settle);
    let tilt = 0;
    if (move === 6) tilt = -4 * Math.sin(Math.PI * Math.min(1, (ms - ED_JUMP) / (ED_FINAL - ED_JUMP)));
    kit.camera(zoom, cx, 0, tilt);

    // The stage: a soft wash of sky behind, a pool of light on the floor.
    kit.back('p24HazeCyan', -body.x, -40 - body.y, 0, 1.6, 0.26 * shown);
    kit.back('p24HazePink', -body.x, 6 - body.y, 0, 1, 0.18 * shown);
    kit.back('p24FloorGlow', -body.x, 16 - body.y, 0, 1.25, 0.5 * shown);

    drawHands(kit, RIG, 1.2, shown);
    const stepIn = move >= 0 && move < 4 ? (move % 2 === 0 ? 2 : -2) : 0;
    if (shown > 0.05) drawFeet(kit, -11 + stepIn, 11 + stepIn, 10 * air);

    // The back row of small copies, in step with it.
    const pose = ED_MINI_POSE[Math.max(0, move)] ?? 'buddy';
    const miniSx = move >= 0 && move < 4 ? (move % 2 === 0 ? 1 : -1) : move === 5 && edRollCentre(ms) > 0 ? -1 : 1;
    for (let i = 0; i < ED_MINI_X.length; i++) {
      const born = ED_MINI_POP[i] ?? 0;
      const pop = popOut((ms - born) / 240) * smoothstep(born - 1, born, ms);
      const gone = 1 - smoothstep(ED_DONE + 80 + 80 * i, ED_DONE + 300 + 80 * i, ms);
      const s = ED_MINI * pop * gone;
      if (s < 0.02) continue;
      const mx = ED_MINI_X[i] ?? 0;
      const x = mx - body.x + RIG.x * ED_MINI;
      const y = ED_ROW_GROUND - 26 * s - body.y + RIG.y * ED_MINI - 12 * air * s;
      kit.back(move < 0 ? 'buddy' : pose, x, y, RIG.rot, s, 1, miniSx);
      if (kit.once(`mini${i}`, ED(born))) {
        kit.spawn({ kind: 'puff', life: 500, x: mx - body.x, y: ED_ROW_GROUND - 10 - body.y, vy: -14, scale0: 1, scale1: 1.8 });
        kit.spawn({ kind: 'p24Twinkle', life: 420, x: mx - body.x, y: ED_ROW_GROUND - 34 - body.y, scale0: 0.6, scale1: 1.2, spin: 120 });
      }
      if (kit.once(`miniGone${i}`, ED(ED_DONE + 150 + 50 * i))) {
        // A small twinkle where it was, high and off to the side, clear of its face.
        kit.spawn({ kind: 'p24Twinkle', life: 260, x: mx - body.x, y: ED_ROW_GROUND - 22 - body.y, scale0: 0.7, scale1: 0.2, spin: 140 });
      }
    }

    // Notes drifting up all through it.
    if (ms > 500 && ms < ED_DONE - 300 && kit.every(360)) {
      const side = kit.flip();
      kit.spawn({ kind: kit.random() < 0.5 ? 'p24Note' : 'p24Notes', life: Math.min(1_700, 7_500 - ms), x: side * (40 + 60 * kit.random()), y: -50 - 30 * kit.random(), vx: 6 * side, vy: -18, wobble: 4, wobbleRate: 4, scale0: 1.6, scale1: 2.1, rot0: -12 * side });
    }
    if (kit.once('intro', ED(250))) kit.shout('♪', -60, -70, -12, 'fxPink', 1.6, 900);
    if (kit.once('go', ED(ED_POINT))) kit.shout('♪♪', 56, -74, 10, 'fxGold', 1.6, 900);
    if (kit.once('roll', ED(ED_ROLL))) kit.shout('ルンッ♪', -56, -66, -8, 'fxPink', 1.5, 900);
    if (kit.once('jump', ED(ED_JUMP + 200))) {
      kit.spawn({ kind: 'p24Twinkle', life: 420, x: -25, y: -50, scale0: 0.8, scale1: 1.6, spin: 120 });
      kit.spawn({ kind: 'p24Twinkle', life: 420, x: 25, y: -50, scale0: 0.8, scale1: 1.6, spin: -120 });
    }
    if (kit.once('land', ED(ED_JUMP + 450))) kit.jolt(1.5);

    // The finish: a golden glow behind, the light catching the fingertip.
    const finish = bell(q, ED(ED_FINAL), ED(ED_FINAL + 120), ED(ED_DONE), ED(ED_DONE + 250));
    if (finish > 0.01) kit.back('p24GlowGold', 0, -10, 0, 1.5 + 0.06 * Math.sin(e / 140), 0.8 * finish);
    if (finish > 0.01) kit.front('p24Twinkle', RIG.rx + 1, RIG.ry - 21, e / 6, 0.5 + 0.12 * Math.sin(e / 90), finish);
    if (kit.once('finish', ED(ED_FINAL + 100))) {
      kit.spawn({ kind: 'p24Twinkle', life: 600, x: RIG.rx, y: RIG.ry - 17, scale0: 1, scale1: 2.6, spin: 180 });
      kit.shout('キラーン☆', 36, -64, 8, 'fxGold', 1.2, 1_200);
    }
    if (kit.once('puff', ED(ED_DONE + 250))) {
      kit.letter('ふぅ', -30, -34, -8);
      kit.sweat();
    }

    const dancing = bell(q, ED(200), ED(600), ED(ED_DONE), ED(ED_DONE + 200));
    return { mouth: dancing > 0.1 ? [0.3 * dancing + 0.1 * air, 0.8] : q > ED(ED_DONE) ? [0.18, 0.3] : null, head: null };
  },
};

// ── the cheer routine ────────────────────────────────────────────────────────

const CS_MS = 6_600;
const CS = (ms: number): number => ms / CS_MS;
const CS_BEAT = 330;
/** Each move is a hard cut: four step-touches, two lots of arm pumps, a spin, a V, the kick pose, done. */
const CS_MOVES = [480, 1_140, 1_800, 2_460, 3_120, 3_780, 4_440, 4_980, 5_310, 6_150] as const;
const CS_SPIN = 6;
const CS_FINAL = 8;
const CS_CARDS: readonly SpriteKind[] = ['p24CardPink', 'p24CardGold', 'p24CardCyan'];
/**
 * The camera for each move: zoom, centre x, centre y (ignored), tilt. Before the first move, then each move.
 * Three set-ups, the shot only leaning from side to side between steps: medium on the step-touches,
 * a touch closer on the arm pumps, back for the spin and the V, in on the kick pose.
 */
const CS_SHOTS: readonly (readonly [number, number, number, number])[] = [
  [1, 0, 0, 0],
  [1, 4, 0, 5],
  [1, -4, 0, -5],
  [1, 4, 0, 5],
  [1, -4, 0, -5],
  [1.08, 0, 0, -4],
  [1.08, 0, 0, 4],
  [0.9, 0, 0, 0],
  [0.9, 0, 0, 0],
  [1.15, 8, 0, -5],
  [1, 0, 0, 0],
];

const csMove: MoveFn = (r, move, f, ms) => {
  const beat = Math.floor(f / CS_BEAT);
  const bounce = Math.abs(Math.sin((Math.PI * f) / CS_BEAT));
  if (move < 0) {
    // The pom-poms shaken overhead.
    const shake = 2.6 * Math.sin(ms / 26);
    setHands(r, -17 + shake, -36, 0, POM_PINK, 17 - shake, -36, 0, POM_GOLD);
    setBody(r, 0, -bounce, 0, 0);
  } else if (move < 4) {
    // A step-touch to one side, the pom-pom on that side up and out, punched further on the second beat.
    const s = move % 2 === 0 ? 1 : -1;
    const pump = beat >= 1 ? hump(f, CS_BEAT, 260) : 0;
    const upX = s * (34 + 5 * pump);
    const upY = -28 - 7 * pump;
    if (s > 0) setHands(r, -24, 8, 0, POM_PINK, upX, upY, 0, POM_GOLD);
    else setHands(r, upX, upY, 0, POM_PINK, 24, 8, 0, POM_GOLD);
    setBody(r, 5 * s, -2 * bounce, 6 * s, 0.03 * bounce);
  } else if (move < CS_SPIN) {
    // Arm pumps, one pom-pom straight up and the other down, swapping on every beat.
    const u = (beat + move) % 2 === 0 ? 1 : -1;
    const kick = hump(f - beat * CS_BEAT, 0, 200);
    if (u > 0) setHands(r, -24, 12, 0, POM_PINK, 18, -44 - 4 * kick, 0, POM_GOLD);
    else setHands(r, -18, -44 - 4 * kick, 0, POM_PINK, 24, 12, 0, POM_GOLD);
    setBody(r, 0, -2.4 * bounce, 4 * u, 0.04 * bounce);
  } else if (move === CS_SPIN) {
    // The spin: the pom-poms swing round it, it stretches up on its toes.
    const u = Math.min(1, f / 540);
    const a = TAU * 1.5 * u - Math.PI / 2;
    setHands(r, -30 * Math.cos(a), -6 - 9 * Math.sin(a), 0, POM_PINK, 30 * Math.cos(a), -6 + 9 * Math.sin(a), 0, POM_GOLD);
    setBody(r, 0, -3 * Math.sin(Math.PI * u), 0, 0.12 * Math.sin(Math.PI * u));
  } else if (move === 7) {
    // A V, both pom-poms up and out, with a hop.
    setHands(r, -34, -38, 0, POM_PINK, 34, -38, 0, POM_GOLD);
    setBody(r, 0, -7 * hump(f, 0, 300), 0, 0.05 * hump(f, 0, 300));
  } else if (move === CS_FINAL) {
    // The kick pose: one pom-pom high, the other on its hip.
    setHands(r, -26, 8, 0, POM_PINK, 26, -44, 0, POM_GOLD);
    setBody(r, -2, -1, -5, 0.04);
  } else {
    setHands(r, -24, 12, 0, POM_PINK, 24, 12, 0, POM_GOLD);
    setBody(r, 0, 0, 0, 0);
  }
};

/**
 * The cheer routine. Pom-poms shaken over its head, then a run of moves, each
 * a hard cut onto a bright card of a new colour: step-touch right and left
 * with the pom-pom punched up and out, arm pumps swapping on every beat, a
 * spin with the pom-poms swinging round, a V, and the kick pose with a wink.
 */
const pomPomCheerRoutine: SuperpowerDef = {
  title: 'Pom-Pom Cheer Routine',
  costume: { head: 'bow', body: 'cheerTop' },
  ms: CS_MS,
  pose(p, { q, k }) {
    const ms = q * CS_MS;
    const move = rigAt(csMove, CS_MOVES, ms, 60);
    p.x += RIG.x * k;
    p.y += RIG.y * k;
    p.rot += RIG.rot * k;
    p.stretch += RIG.st * k;
    const on = bell(q, CS(50), CS(300), CS(6_150), CS(6_450));
    blend(p, wide, 0.3 * on * k);
    p.gazeX = lerp(p.gazeX, 0, on * k);
    p.blush = lerp(p.blush, 1, on * k);
    if (move === CS_SPIN) {
      // Its eyes slide round with the spin, and squeeze shut for the half turn away.
      const u = Math.min(1, (ms - (CS_MOVES[CS_SPIN] ?? 0)) / 540);
      p.gazeX = lerp(p.gazeX, Math.sin(TAU * 1.5 * u), k);
      blend(p, squeeze, hump(u, 0.25, 0.5) * k);
    }
    const final = bell(q, CS(CS_MOVES[CS_FINAL] ?? 0), CS((CS_MOVES[CS_FINAL] ?? 0) + 60), CS(6_150), CS(6_300));
    p.wink = lerp(p.wink, 1, final * k);
    p.gazeY = lerp(p.gazeY, -0.2, final * k);
    // Done: a happy little bounce.
    const done = bell(q, CS(6_150), CS(6_250), CS(6_450), 1);
    blend(p, happy, done * k);
    p.y -= 2.5 * hump(q, CS(6_200), CS(250)) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * CS_MS;
    const move = rigAt(csMove, CS_MOVES, ms, 60);
    const shown = smoothstep(CS(0), CS(250), q) * (1 - smoothstep(CS(6_150), CS(6_400), q));
    drawHands(kit, RIG, lerp(0.4, 1.05, shown), shown);

    // Feet: stepping out to the side, planted for the pumps, one kicked up for the pose.
    let lx = -10;
    let rx = 10;
    if (move >= 0 && move < 4) {
      const s = move % 2 === 0 ? 1 : -1;
      lx = s > 0 ? -6 : -20;
      rx = s > 0 ? 20 : 6;
    }
    if (shown > 0.05) {
      if (move === CS_FINAL) {
        kit.front('foot', -9, 25.6 - kit.body.y, 0, 1);
        kit.front('foot', 25, 12, -50, 1);
      } else {
        drawFeet(kit, lx, rx, move === 7 ? 7 * hump(ms - (CS_MOVES[7] ?? 0), 0, 300) : 0);
      }
    }

    // A bright card behind it for every cut, with a little zoom punch on the cut.
    const cut = Math.max(0, move);
    const card = smoothstep(CS(380), CS(480), q) * (1 - smoothstep(CS(6_150), CS(6_450), q));
    const since = ms - (move >= 0 ? (CS_MOVES[move] ?? 0) : 0);
    if (card > 0.01) kit.back(CS_CARDS[cut % 3] ?? 'p24CardPink', -kit.body.x * 0.5, -16 - kit.body.y, 0, 0.6 + 0.05 * (1 - smoothstep(0, 160, since)), card);
    // A hard cut of the camera on every move, as the quick-fire opening does.
    const shot = CS_SHOTS[move + 1] ?? CS_SHOTS[0];
    if (shot) kit.camera(shot[0], shot[1], shot[2], shot[3]);
    if (move >= 0 && move < 9) kit.grow(1 + 0.05 * (1 - smoothstep(0, 120, since)));

    if (move === CS_SPIN) kit.front('p24Whirl', 0, -2, e / 3, 1.05, 1 - smoothstep(380, 540, since));
    if (kit.once('shake', CS(80))) kit.shout('シャカシャカ', -36, -56, -8, 'fxPink', 1.05, 700);
    for (let i = 0; i < CS_MOVES.length - 1; i++) {
      // A clap of sound on each cut.
      if (kit.once(`cut${i}`, CS(CS_MOVES[i] ?? 0))) {
        const side = i % 2 === 0 ? 1 : -1;
        if (i === CS_SPIN) kit.shout('クルッ', -40, -50, -10, 'fxCyan', 1.2, 600);
        else if (i === CS_FINAL) kit.shout('ビシッ☆', 36, -56, 10, 'fxGold', 1.35, 900);
        else kit.letter(i % 3 === 0 ? 'パッ' : 'ハイッ', side * 46, -44, side * 10);
        kit.spawn({ kind: 'spark', life: 360, x: (RIG.rx + RIG.lx) / 2 + 30 * side, y: -40, scale0: 1.1, scale1: 0.4, spin: 200 });
      }
    }
    if (move === CS_FINAL && kit.every(140)) {
      kit.spawn({ kind: 'pinkStar', life: 600, x: -44 + 88 * kit.random(), y: -50 + 50 * kit.random(), scale0: 1.2, scale1: 0.4, spin: 160 * kit.flip() });
    }

    const live = bell(q, CS(80), CS(300), CS(6_150), CS(6_300));
    return { mouth: live > 0.1 ? [0.35 + 0.2 * Math.abs(Math.sin(e / 90)), 0.9] : q > CS(6_150) ? [0.2, 0.8] : null, head: null };
  },
};

// ── the soft idol dance ──────────────────────────────────────────────────────

const SF_MS = 7_600;
const SF = (ms: number): number => ms / SF_MS;
const SF_SWAY_LEN = 1_000;
/** The sway with wrist flicks, the hops, the shoulder shimmy, fingers to its cheeks, the bow, hat back on. */
const SF_MOVES = [700, 2_700, 3_700, 4_800, 5_700, 6_700] as const;
const SF_SLIP = 6_000;
const SF_CATCH = 6_320;
const SF_BACK_ON = 6_960;

const HAT = { x: 0, y: 0, rot: 0 };
/** Where the hat is while it is off its head: tumbling off, caught in its hand, carried back up. */
function sfHat(ms: number, r: Rig): { x: number; y: number; rot: number } {
  const fall = smoothstep(SF_SLIP, SF_CATCH, ms);
  HAT.x = lerp(14, r.rx, fall);
  HAT.y = lerp(-24, r.ry - 6, fall * fall);
  HAT.rot = 70 * Math.sin(Math.PI * fall) + 18 * fall;
  if (ms > SF_CATCH) {
    HAT.x = r.rx;
    HAT.y = r.ry - 6;
    HAT.rot = 18 * (1 - smoothstep(6_700, SF_BACK_ON, ms));
  }
  return HAT;
}

const sfMove: MoveFn = (r, move, f, ms) => {
  if (move < 0) {
    // Hands together at its chest, a little bob in time.
    setHands(r, -5, 10, 0, HAND, 5, 10, 0, HAND);
    setBody(r, 0, -1.2 * (0.5 - 0.5 * Math.cos((TAU * ms) / 600)), 0, 0);
  } else if (move === 0) {
    // The sway, side to side, hands down by its hips flapping out at the wrist on each side it swings to.
    const sw = Math.sin((TAU * f) / SF_SWAY_LEN);
    const flickR = smoothstep(0.55, 1, sw);
    const flickL = smoothstep(0.55, 1, -sw);
    setHands(r, -27 - 7 * flickL, 18 - 6 * flickL, 0, HAND, 27 + 7 * flickR, 18 - 6 * flickR, 0, HAND);
    setBody(r, 4 * sw, -1.4 * Math.abs(Math.cos((TAU * f) / SF_SWAY_LEN)), 7 * sw, 0);
  } else if (move === 1) {
    // Two hops on one foot, hands up by its shoulders.
    const hop = Math.max(hump(f, 100, 300), hump(f, 560, 300));
    setHands(r, -25, -14 - 4 * hop, 0, HAND, 25, -14 - 4 * hop, 0, HAND);
    setBody(r, -2, -8 * hop, -6, 0.05 * hop);
  } else if (move === 2) {
    // The shoulder shimmy: quick, small and fast.
    const sh = Math.sin(ms / 28);
    setHands(r, -25, -3 + 2.4 * sh, 0, HAND, 25, -3 - 2.4 * sh, 0, HAND);
    setBody(r, 1.4 * sh, 0, 2.6 * sh, 0);
  } else if (move === 3) {
    // Index fingers to its cheeks, the head tipped one way then the other.
    const tilt = lerp(-1, 1, smoothstep(400, 560, f));
    setHands(r, -20, 11, 52, POINT, 20, 11, -52, POINT);
    setBody(r, 2 * tilt, 0, 9 * tilt, 0);
  } else if (move === 4) {
    // The bow, hands together low in front; the right hand goes after the hat as it slips.
    const b = bell(f, 0, 260, 600, 900);
    const reach = smoothstep(SF_SLIP + 60 - SF_MOVES[4], SF_CATCH - SF_MOVES[4], f);
    setHands(r, -4, 14 + 2 * b, 0, HAND, lerp(4, 27, reach), lerp(14 + 2 * b, 10, reach), 0, HAND);
    setBody(r, 0, 3 * b, 4 * b, -0.14 * b);
  } else {
    // The hat goes back on, hands down.
    const up = bell(f, 0, 200, 300, 520);
    setHands(r, -24, 13, 0, HAND, lerp(24, 9, up), lerp(13, -30, up), 0, HAND);
    setBody(r, 0, 0, 0, 0);
  }
};

/**
 * The soft idol dance, a big black ribbon in its hair. Hands together, a bob;
 * then the sway from side to side, hands down by its hips flapping out at the
 * wrist at each end, two hops on
 * one foot with the other kicked back, a fast shoulder shimmy, fingers to its
 * cheeks with the head tipped one way and the other, and a deep bow that tips
 * the ribbon off. It catches the ribbon and pops it back on, a little embarrassed.
 * The flicks leave soft smears, the way a traced, fluid move does.
 */
const idolRibbonDance: SuperpowerDef = {
  title: 'Idol Ribbon Dance',
  costume: { body: 'petalDress' },
  ms: SF_MS,
  pose(p, { q, k }) {
    const ms = q * SF_MS;
    const move = rigAt(sfMove, SF_MOVES, ms, 260);
    p.x += RIG.x * k;
    p.y += RIG.y * k;
    p.rot += RIG.rot * k;
    p.stretch += RIG.st * k;
    const on = bell(q, SF(50), SF(400), SF(7_000), SF(7_400));
    blend(p, happy, (move < 0 || move === 2 ? 1 : 0.15) * on * k);
    p.blush = lerp(p.blush, 1, on * k);
    // Looking where it sways, then straight at the viewer for the cheeks.
    p.gazeX = lerp(p.gazeX, move === 0 ? RIG.x / 6 : 0, on * k);
    const cheek = bell(q, SF(4_800), SF(5_000), SF(5_600), SF(5_750));
    blend(p, wide, 0.3 * cheek * k);
    p.wink = lerp(p.wink, smoothstep(5_150, 5_300, ms) * (1 - smoothstep(5_550, 5_650, ms)), cheek * k);
    // Eyes down for the bow, then wide as the hat slips.
    const bow = bell(q, SF(5_700), SF(5_900), SF(6_250), SF(6_500));
    blend(p, happy, bow * (1 - smoothstep(SF_SLIP - 40, SF_SLIP + 60, ms)) * k);
    const oops = bell(q, SF(SF_SLIP), SF(SF_SLIP + 80), SF(SF_CATCH + 200), SF(SF_CATCH + 400));
    blend(p, round, oops * k);
    p.gazeX = lerp(p.gazeX, 0.6 * smoothstep(SF_SLIP, SF_CATCH, ms), oops * k);
    p.gazeY = lerp(p.gazeY, 0.3 + 0.4 * bow, Math.max(bow, oops) * k);
    // Embarrassed, then pleased.
    const sheepish = bell(q, SF(6_700), SF(6_900), SF(7_300), SF(7_500));
    blend(p, happy, sheepish * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const ms = q * SF_MS;
    const move = rigAt(sfMove, SF_MOVES, ms, 260);
    const shown = smoothstep(SF(0), SF(300), q) * (1 - smoothstep(SF(7_150), SF(7_450), q));

    // The shot: a medium shot that drifts with the sway, back a little for the hops,
    // pushed in on the fingers to the cheeks, medium again for the bow and the ribbon.
    let zoom = 1;
    let cx = 0;
    let cy = -6;
    if (move === 0) cx = 0.5 * RIG.x;
    else if (move === 1) {
      zoom = 0.86;
      cy = -10;
    } else if (move === 2) zoom = 1.1;
    else if (move === 3) {
      zoom = 1.32;
      cy = -4;
    } else if (move >= 4) {
      zoom = 0.94;
      cy = -8;
    }
    kit.camera(zoom, cx, cy, move === 3 ? 4 * Math.sign(RIG.rot) : 0);
    // A soft pink wash behind, warm light on the floor.
    kit.back('p24HazePink', -kit.body.x, -12 - kit.body.y, 0, 1.2, 0.4 * shown);
    kit.back('p24FloorGlow', -kit.body.x, 24 - kit.body.y, 0, 0.8, 0.45 * shown);
    drawHands(kit, RIG, 1, shown);

    // Feet: light steps with the sway, one kicked back for the hops.
    if (shown > 0.05) {
      if (move === 1) {
        const f = ms - SF_MOVES[1];
        const hop = Math.max(hump(f, 100, 300), hump(f, 560, 300));
        kit.front('foot', -9, 25.6 - kit.body.y - 8 * hop, 0, 1);
        kit.front('foot', 20, 16 - 8 * hop, -40, 1);
      } else {
        const step = move === 0 ? 2 * Math.sin((TAU * (ms - SF_MOVES[0])) / SF_SWAY_LEN) : 0;
        drawFeet(kit, -10 + step, 10 + step);
      }
    }

    // Soft smears trailing the flicking wrists.
    if (move === 0) {
      const sw = Math.sin((TAU * (ms - SF_MOVES[0])) / SF_SWAY_LEN);
      const vel = Math.cos((TAU * (ms - SF_MOVES[0])) / SF_SWAY_LEN);
      const r = smoothstep(0.3, 0.9, sw) * Math.max(0, vel + 0.3);
      const l = smoothstep(0.3, 0.9, -sw) * Math.max(0, -vel + 0.3);
      if (r > 0.02) kit.front('p24Smear', RIG.rx, RIG.ry, -30, 1.05, Math.min(1, 1.4 * r));
      if (l > 0.02) kit.front('p24Smear', RIG.lx, RIG.ly, 30, 1.05, Math.min(1, 1.4 * l), -1);
    }
    if (move === 1) {
      const f = ms - SF_MOVES[1];
      const hop = Math.max(hump(f, 100, 300), hump(f, 560, 300));
      if (hop > 0.2) kit.front('p24Smear', 22, 22 - kit.body.y, -70, 1, 0.6 * hop);
    }
    if (move === 2) kit.front('p24Shimmy', 0, 0, 0, 1, Math.floor(e / 60) % 2 === 0 ? 1 : 0.6, Math.floor(e / 60) % 2 === 0 ? 1 : -1);

    // Hearts here and there; a big one on the wink.
    if (move >= 0 && move < 4 && kit.every(520) && kit.emotes.love) {
      const side = kit.flip();
      kit.spawn({ kind: 'heart', life: 1_100, x: side * (34 + 10 * kit.random()), y: -30 - 10 * kit.random(), vy: -16, wobble: 3, wobbleRate: 4, scale0: 1, scale1: 1.4 });
    }
    if (kit.once('wink', SF(5_220))) {
      kit.spawn({ kind: 'heart', life: 900, x: -22, y: -30, vy: -20, scale0: 1.4, scale1: 2.2 });
      kit.letter('キュンッ', -46, -40, -10);
    }
    if (kit.once('start', SF(SF_MOVES[0]))) kit.shout('♪', 40, -48, 10, 'fxPink', 1.4, 900);
    if (kit.once('hop', SF(SF_MOVES[1] + 120))) kit.letter('ピョン', -42, -40, -8);
    if (kit.once('shimmy', SF(SF_MOVES[2] + 80))) kit.shout('フリフリ', 38, -46, 8, 'fxPink', 1.1, 800);
    if (kit.once('slip', SF(SF_SLIP + 40))) kit.letter('あっ', -36, -40, -8);
    if (kit.once('catch', SF(SF_CATCH))) kit.letter('パシッ', 46, -12, 10);
    if (kit.once('back', SF(SF_BACK_ON))) kit.sweat();

    // The ribbon: worn, slipping off in the bow, caught, and put back on, where it stays to the end.
    const worn = (ms > 150 && ms < SF_SLIP) || ms > SF_BACK_ON;
    if (!worn && ms >= SF_SLIP && ms <= SF_BACK_ON) {
      const hat = sfHat(ms, RIG);
      kit.front('p24RibbonLoose', hat.x, hat.y, hat.rot, 1);
    }

    const sing = bell(q, SF(600), SF(800), SF(5_700), SF(5_800));
    return {
      mouth: sing > 0.1 ? [0.18 + 0.12 * Math.abs(Math.sin(e / 130)), 0.85] : ms > SF_SLIP && ms < SF_CATCH + 200 ? [0.4, 0] : null,
      head: worn ? 'p24Ribbon' : null,
    };
  },
};

// ── the stage-fright meltdown ────────────────────────────────────────────────

const PM_MS = 7_800;
const PM = (ms: number): number => ms / PM_MS;
const PM_SPOT = 300;
const PM_GLITCH = 1_400;
const PM_ABSTRACT = 2_000;
const PM_MELT = 2_700;
const PM_CLAY = 3_900;
const PM_POOF = 5_000;
const PM_OUT = 7_150;
const PM_SNOW: readonly SpriteKind[] = ['p24SnowA', 'p24SnowB', 'p24SnowC'];

/**
 * The meltdown. A spotlight clicks on and it is caught in it: frozen, then
 * trembling, sweating. It breaks down like a bad signal, its outline sliding
 * apart in blocks and stripes, TV snow over its face, a dial-up shriek; its
 * face goes abstract; it melts into a puddle of itself; the puddle heaves up
 * into a lumpy clay figure that twitches about at stop-motion speed; a puff,
 * and it is back, small, peeking out of a cardboard fruit box. The box drops
 * away and it pulls itself together.
 */
const panicMeltdown: SuperpowerDef = {
  title: 'Panic Meltdown',
  costume: { body: 'hoodie' },
  ms: PM_MS,
  pose(p, { q, e, k }) {
    const ms = q * PM_MS;
    const caught = bell(q, PM(PM_SPOT), PM(PM_SPOT + 120), PM(PM_MELT), PM(PM_MELT + 300));
    const tremble = smoothstep(PM(600), PM(PM_GLITCH), q) * (1 - smoothstep(PM(PM_MELT), PM(PM_MELT + 200), q));
    const glitch = bell(q, PM(PM_GLITCH), PM(PM_GLITCH + 30), PM(PM_MELT), PM(PM_MELT + 100));
    const melt = smoothstep(PM(PM_MELT), PM(3_400), q) * (1 - smoothstep(PM(PM_POOF), PM(PM_POOF + 80), q));
    const boxed = bell(q, PM(PM_POOF), PM(PM_POOF + 60), PM(PM_OUT), PM(PM_OUT + 300));
    // Caught in the light: eyes wide, stiff, darting about.
    blend(p, round, caught * (1 - glitch) * k);
    p.stretch += 0.05 * caught * k;
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(ms / 170), caught * smoothstep(PM(500), PM(900), q) * k);
    p.x += 1.4 * Math.sin(e / 17) * tremble * k;
    // The broken signal: jumps sideways in steps, a frame at a time.
    const step = Math.floor(e / 60);
    p.x += 5 * (noise(step, 3) - 0.5) * glitch * k;
    p.y += 2 * (noise(step, 5) - 0.5) * glitch * k;
    p.square = lerp(p.square, 0.5 * Math.floor(noise(step, 7) * 2), glitch * k);
    // The melt: weight sinking, slumping flat.
    blend(p, sad, melt * k);
    p.pear += 1.1 * melt * k;
    p.stretch -= 0.5 * melt * k;
    p.y += 4 * melt * k;
    // In the box: small and peeking over the rim, one way then the other.
    blend(p, round, boxed * k);
    p.gazeX = lerp(p.gazeX, ms < 6_050 ? -0.8 : ms < 6_600 ? 0.8 : 0, boxed * smoothstep(PM(5_500), PM(5_700), q) * k);
    p.gazeY = lerp(p.gazeY, 0.1, boxed * k);
    p.x += 0.5 * Math.sin(e / 21) * boxed * k;
    p.blush *= 1 - Math.max(glitch, melt) * k;
    // Out of the box, together again: a shake and a sigh.
    const after = bell(q, PM(PM_OUT + 200), PM(PM_OUT + 350), PM(7_550), 1);
    blend(p, happy, after * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * PM_MS;
    const step = Math.floor(e / 60);

    // The shot: back far enough to see the lamp click on overhead; a slow push in on the
    // frozen face; close and jittering, leaning frame to frame, while the signal breaks up;
    // down at the floor for the melt and the clay; in on the box as it peeks out.
    if (ms < 800) kit.camera(0.8, 0, -26);
    else if (ms < PM_GLITCH) kit.camera(lerp(0.95, 1.15, smoothstep(800, PM_GLITCH, ms)), 0, -6);
    else if (ms < PM_MELT) kit.camera(1.4, 2 * (noise(step, 41) - 0.5), -2, 6 * (noise(step, 43) - 0.5));
    else if (ms < PM_POOF) kit.camera(0.95, 0, 4);
    else if (ms < PM_OUT) kit.camera(1.2, 0, 10);
    else kit.camera(1, 0, 0);
    if (kit.once('spotJolt', PM(PM_SPOT))) kit.jolt(2);

    // The spotlight, fixed where it shines, off when it hides.
    const spot = smoothstep(PM(PM_SPOT), PM(PM_SPOT + 30), q) * (1 - smoothstep(PM(PM_POOF), PM(PM_POOF + 200), q));
    if (spot > 0.01) kit.back('p24Spot', -body.x, -body.y, 0, 1, spot * (ms < PM_SPOT + 140 && step % 2 === 0 ? 0.5 : 1));
    if (kit.once('spot', PM(PM_SPOT))) kit.shout('カッ', 34, -60, 10, 'fxWhite', 1.3, 700);
    if (ms > 700 && ms < PM_GLITCH && kit.every(220)) kit.sweat();
    if (kit.once('gulp', PM(900))) kit.letter('ビクッ', -40, -40, -8);

    // The broken signal: slid slices and blocks of colour, snow on its face.
    const glitch = bell(q, PM(PM_GLITCH), PM(PM_GLITCH + 30), PM(PM_MELT), PM(PM_MELT + 100));
    if (glitch > 0.01) {
      const jx = 6 * (noise(step, 11) - 0.5);
      kit.front(step % 2 === 0 ? 'p24GlitchA' : 'p24GlitchB', jx, 4 * (noise(step, 13) - 0.5), 0, 1, glitch, noise(step, 17) < 0.5 ? 1 : -1);
      kit.tint('fxCyan', (step % 3 === 0 ? 0.3 : 0.08) * glitch);
      if (ms < PM_ABSTRACT + 100) kit.front(PM_SNOW[step % 3] ?? 'p24SnowA', jx * 0.5, -3, 0, 1, 0.9 * glitch);
    }
    if (kit.once('dialup', PM(PM_GLITCH))) kit.shout('ピーーガガガッ', -10, -54, -6, 'fxCyan', 1.15, 1_100);
    if (kit.once('static', PM(PM_ABSTRACT + 300))) kit.shout('ザザッ', 40, -36, 10, 'fxPink', 1.1, 700);
    const abstract = bell(q, PM(PM_ABSTRACT), PM(PM_ABSTRACT + 20), PM(PM_MELT + 80), PM(PM_MELT + 180));
    if (abstract > 0.01) kit.front('p24Abstract', 2 * (noise(step, 19) - 0.5), 0, 3 * (noise(step, 23) - 0.5), 1, abstract);

    // The melt: it slumps into a puddle of itself, which wobbles. The body goes quickly, under
    // the puddle as it spreads, so no faded ghost of it hangs over the puddle. The puddle then
    // shrinks back into the clay as the clay heaves up out of it, the two overlapping.
    const puddleIn = smoothstep(PM(3_000), PM(3_200), q);
    const drain = smoothstep(PM(PM_CLAY - 60), PM(PM_CLAY + 320), q);
    const puddle = puddleIn * (1 - drain);
    const clay = smoothstep(PM(PM_CLAY - 60), PM(PM_CLAY + 140), q) * (1 - smoothstep(PM(PM_POOF), PM(PM_POOF + 40), q));
    const hidden = Math.max(smoothstep(PM(3_120), PM(3_220), q) * (1 - smoothstep(PM(PM_POOF + 100), PM(PM_POOF + 220), q)), clay);
    kit.fade(1 - hidden);
    if (puddle > 0.01) {
      const wob = Math.floor(e / 260) % 2 === 0;
      const ps = lerp(0.7, 1, puddleIn) * lerp(1, 0.5, drain);
      kit.front(wob ? 'p24PuddleA' : 'p24PuddleB', -body.x, 26 * (1 - ps) - body.y, 0, ps, Math.min(1, 1.6 * puddle));
    }
    if (kit.once('melt', PM(PM_MELT + 200))) kit.shout('ドロォ…', -44, -30, -8, 'fxPink', 1.15, 1_100);
    if (ms > PM_MELT + 200 && ms < 3_400 && kit.every(160)) {
      kit.spawn({ kind: 'drop', life: 500, x: -18 + 36 * kit.random(), y: 10, vy: 30, gravity: 80, scale0: 0.9, scale1: 0.7 });
    }

    // The clay figure, heaved up out of the puddle and twitching about at eight frames a second.
    if (clay > 0.01) {
      const frame = Math.floor(e / 125);
      const rise = smoothstep(PM_CLAY - 125, PM_CLAY + 375, Math.floor(ms / 125) * 125);
      const cs = lerp(0.3, 1, rise);
      kit.front(frame % 2 === 0 ? 'p24ClayA' : 'p24ClayB', -body.x + 3 * (noise(frame, 29) - 0.5), 26 * (1 - cs) - body.y, 4 * (noise(frame, 31) - 0.5), cs, clay);
    }
    if (kit.once('clay', PM(PM_CLAY))) kit.letter('ムニッ', 40, -36, 10);
    if (kit.once('clay2', PM(PM_CLAY + 600))) kit.letter('カクカク', -44, -30, -8);

    // A puff, and it is in a cardboard box.
    if (kit.once('poof', PM(PM_POOF))) {
      kit.shout('ボフッ', 32, -48, 10, 'paper', 1.2, 700);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        kit.spawn({ kind: 'smokePuff', life: 650, x: 14 * Math.cos(a), y: 10 + 10 * Math.sin(a), vx: 30 * Math.cos(a), vy: 20 * Math.sin(a) - 10, scale0: 1.4, scale1: 2.6 });
      }
    }
    const boxIn = smoothstep(PM(PM_POOF), PM(PM_POOF + 40), q);
    const boxOut = smoothstep(PM(PM_OUT), PM(PM_OUT + 300), q);
    const box = boxIn * (1 - boxOut);
    // Sinking into the puddle as it goes, so the fading body never hangs there full size.
    const sinkIn = smoothstep(PM(3_000), PM(3_220), q) * (1 - smoothstep(PM(PM_POOF - 30), PM(PM_POOF), q));
    kit.grow(lerp(1, 0.62, box) * lerp(1, 0.55, sinkIn));
    if (box > 0.01) {
      const s = lerp(1, 0.3, boxOut);
      const y = 26 * (1 - s) + 10 * boxOut - body.y;
      kit.back('p24BoxBack', -body.x, y, 0, s, box);
      kit.front('p24BoxFront', -body.x, y, 0, s, box);
      if (ms > 5_500 && ms < 6_900 && kit.every(380)) kit.sweat();
    }
    if (kit.once('peek', PM(5_500))) kit.letter('ソ〜ッ', -44, -14, -8);
    if (kit.once('out', PM(PM_OUT + 100))) kit.letter('ぷはっ', 40, -36, 10);

    return {
      mouth: glitch > 0.3 ? [0.3 + 0.3 * noise(step, 37), 0] : bell(q, PM(PM_SPOT), PM(PM_SPOT + 80), PM(PM_GLITCH), PM(PM_GLITCH + 30)) > 0.2 ? [0.14, 0] : null,
      head: null,
    };
  },
};

// ── the princely welcome ─────────────────────────────────────────────────────

const RP_MS = 7_800;
const RP = (ms: number): number => ms / RP_MS;
const RP_OPEN = 550;
const RP_FLOURISH = 1_800;
const RP_BOW = 2_700;
const RP_OFFER = 3_950;
const RP_BULB = 5_700;
const RP_LIT = 6_150;
const RP_DARK = 6_650;

/**
 * The welcome. Two tall doors stand closed, light leaking through the gap. They
 * swing open in a blast of light and a gust of rose petals flung out at the
 * viewer, and there it is, posed, cool-eyed, a red rose in its hand, a soft pink
 * glow and floating bubbles round it. A sweeping flourish of the rose, low on
 * one side, over the top, out on the other, leaving sparkles; a deep, slow bow,
 * hand on its heart; it rises and holds out the rose as a storm of petals bursts
 * round it and the word of welcome rings out. It basks. A bare light bulb drops
 * down over its head and switches on, for no reason at all; it looks up at it,
 * puzzled; it goes off and away.
 */
const rosePetalWelcomeBow: SuperpowerDef = {
  title: 'Rose Petal Welcome Bow',
  costume: { body: 'tuxedo' },
  ms: RP_MS,
  pose(p, { q, e, k }) {
    const ms = q * RP_MS;
    const poise = bell(q, RP(RP_OPEN), RP(RP_OPEN + 300), RP(RP_BULB + 300), RP(RP_BULB + 500));
    const flourish = bell(q, RP(RP_FLOURISH), RP(RP_FLOURISH + 200), RP(RP_BOW - 100), RP(RP_BOW));
    const bow = bell(q, RP(RP_BOW), RP(3_050), RP(3_600), RP(RP_OFFER));
    const offer = bell(q, RP(RP_OFFER), RP(RP_OFFER + 150), RP(RP_BULB + 300), RP(RP_BULB + 500));
    const bulb = bell(q, RP(RP_LIT - 100), RP(RP_LIT), RP(RP_DARK + 200), RP(RP_DARK + 400));
    // Drawn up tall and cool, a sparkle of a blush.
    blend(p, halfLid, poise * (1 - bow) * k);
    p.stretch += 0.04 * poise * (1 - bow) * k;
    p.blush = lerp(p.blush, 0.8, poise * k);
    p.gazeX = lerp(p.gazeX, 0.25, poise * k);
    // The flourish: leaning with the sweep of the hand.
    const u = smoothstep(RP_FLOURISH, RP_BOW - 150, ms);
    p.rot += lerp(-5, 6, u) * flourish * k;
    p.gazeX = lerp(p.gazeX, lerp(-0.6, 0.6, u), flourish * k);
    // The bow: slow, eyes closed, tipped forward: the face dips low and the top of its head
    // comes round towards the viewer, leaning a little to the side of the out-flung rose, with
    // only a shallow give in the body.
    blend(p, happy, bow * k);
    p.stretch -= 0.05 * bow * k;
    p.pear -= 0.06 * bow * k;
    p.y += 2 * bow * k;
    p.rot += 9 * bow * k;
    p.gazeY = lerp(p.gazeY, 1, bow * k);
    // The rose held out: eyes on the viewer, a slow sway.
    p.gazeX = lerp(p.gazeX, 0, offer * k);
    p.gazeY = lerp(p.gazeY, 0, offer * k);
    p.rot += 2.4 * Math.sin(e / 420) * offer * k;
    // The bulb: a puzzled look straight up at it.
    blend(p, round, bulb * k);
    p.gazeX = lerp(p.gazeX, 0, bulb * k);
    p.gazeY = lerp(p.gazeY, -0.9, bulb * k);
    p.stretch += 0.05 * bulb * k;
    const after = bell(q, RP(RP_DARK + 300), RP(RP_DARK + 450), RP(7_550), 1);
    blend(p, halfLid, after * k);
    p.gazeX = lerp(p.gazeX, -0.4, after * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * RP_MS;
    const offer = bell(q, RP(RP_OFFER - 100), RP(RP_OFFER + 60), RP(RP_DARK + 300), RP(RP_DARK + 550));

    // The shot: on the closed doors; back for the reveal; in with the flourish and the bow;
    // a cut in close on the rose held out; back and up to take in the bulb.
    if (ms < RP_OPEN + 200) kit.camera(0.9, 0, -18);
    else if (ms < RP_FLOURISH) kit.camera(lerp(0.78, 0.86, smoothstep(RP_OPEN, RP_FLOURISH, ms)), 0, -16);
    else if (ms < RP_OFFER) kit.camera(lerp(0.95, 1.08, smoothstep(RP_FLOURISH, RP_OFFER, ms)), 0, -8);
    else if (ms < RP_BULB) kit.camera(lerp(1.22, 1.14, smoothstep(RP_OFFER, RP_BULB, ms)), 10, -8);
    else kit.camera(0.88, 0, -26);

    // The room beyond the doors: a soft pink glow, bubbles drifting up.
    const glow = smoothstep(RP(RP_OPEN), RP(RP_OPEN + 300), q) * (1 - smoothstep(RP(6_900), RP(7_500), q));
    const burst = bell(q, RP(RP_OFFER), RP(RP_OFFER + 150), RP(RP_BULB), RP(6_800));
    if (glow > 0.01) {
      kit.back('p24HazePink', -body.x, -20 - body.y, 0, 0.62 + 0.08 * burst, glow * (0.5 + 0.3 * burst));
      kit.back('p24HazeWhite', -body.x, -12 - body.y, 0, 0.4 + 0.05 * Math.sin(e / 300), 0.35 * glow);
      if (kit.every(260)) {
        kit.spawn({ kind: 'p24Bubble', life: 1_800, x: kit.flip() * (42 + 36 * kit.random()), y: 10 - 30 * kit.random(), vy: -16 - 10 * kit.random(), wobble: 4, wobbleRate: 3, scale0: 0.5 + 0.5 * kit.random(), scale1: 1 });
      }
    }

    // The doors: closed, light leaking through; then flung open in a blast of light and petals.
    const open = smoothstep(RP_OPEN, RP_OPEN + 260, ms);
    const doors = 1 - smoothstep(RP_OPEN + 700, RP_OPEN + 1_100, ms);
    if (doors > 0.01) {
      const leaf = lerp(1, 0.1, open);
      kit.front('p24Door', -31 - 14 * open - body.x, -body.y, 0, 1, doors, leaf);
      kit.front('p24Door', 31 + 14 * open - body.x, -body.y, 0, 1, doors, -leaf);
      // Light leaking through the gap and spilling under the doors, brighter just before they open.
      const leak = (1 - open) * (0.55 + 0.45 * smoothstep(RP_OPEN - 300, RP_OPEN, ms)) * (0.85 + 0.15 * Math.sin(e / 70));
      if (leak > 0.01) {
        kit.front('p24Gap', -body.x, -20 - body.y, 0, 1, leak, 0.35);
        kit.front('p24FloorGlow', -body.x, 27 - body.y, 0, 0.5, leak);
      }
    }
    kit.fade(smoothstep(RP_OPEN - 40, RP_OPEN + 40, ms));
    kit.flash(bell(q, RP(RP_OPEN + 60), RP(RP_OPEN + 90), RP(RP_OPEN + 130), RP(RP_OPEN + 220)));
    const blast = bell(q, RP(RP_OPEN), RP(RP_OPEN + 80), RP(RP_OPEN + 250), RP(RP_OPEN + 700));
    if (blast > 0.01) kit.front('p24HazeWhite', -body.x, -18 - body.y, 0, 0.5 + 0.7 * blast, 0.9 * blast);
    if (kit.once('open', RP(RP_OPEN + 60))) {
      kit.jolt(2.5);
      kit.shout('バァン', 50, -70, 10, 'fxPink', 1.3, 800);
      // Petals flung out of the room at the viewer: they fly outward and grow as they come.
      for (let i = 0; i < 22; i++) {
        const t = (i / 22) * TAU + 0.15 * kit.random();
        const v = 90 + 90 * kit.random();
        kit.spawn({ kind: i % 3 === 0 ? 'p24PetalPink' : 'p24PetalRed', life: 1_100, x: 6 * Math.cos(t), y: -18 + 10 * Math.sin(t), vx: v * Math.cos(t), vy: 0.8 * v * Math.sin(t), drag: 1.6, scale0: 0.5, scale1: 1.8, rot0: 360 * kit.random(), spin: 260 * kit.flip() });
      }
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'p24Twinkle', life: 600, x: -40 + 26 * i, y: -44 + 12 * (i % 2), scale0: 0.4, scale1: 1.4, spin: 90 });
    }

    // Petals drifting in from the left all the while, thicker after the burst.
    const stream = smoothstep(RP(RP_OPEN + 200), RP(RP_OPEN + 500), q) * (1 - smoothstep(RP(6_400), RP(6_700), q));
    if (stream > 0.5 && kit.every(burst > 0.5 ? 85 : 150, 'stream')) {
      kit.spawn({
        kind: kit.random() < 0.6 ? 'p24PetalRed' : 'p24PetalPink',
        life: 2_400,
        x: -110 + 14 * kit.random(),
        y: -80 + 90 * kit.random(),
        vx: 70 + 40 * kit.random(),
        vy: 8 + 12 * kit.random(),
        wobble: 6,
        wobbleRate: 3,
        scale0: 0.9 + 0.5 * kit.random(),
        scale1: 1,
        rot0: 360 * kit.random(),
        spin: 160 * kit.flip(),
      });
    }

    // Hands: poised, the rose at its chin; the flourish; hand on heart for the bow; the rose held out.
    const flourish = bell(q, RP(RP_FLOURISH - 150), RP(RP_FLOURISH), RP(RP_BOW - 120), RP(RP_BOW));
    const bow = bell(q, RP(RP_BOW - 150), RP(RP_BOW + 50), RP(RP_OFFER - 150), RP(RP_OFFER));
    const u = smoothstep(RP_FLOURISH, RP_BOW - 150, ms);
    const a = lerp(160, 380, u) * DEG;
    let rx = lerp(13, 34 * Math.cos(a), flourish);
    let ry = lerp(16, -6 + 34 * Math.sin(a), flourish);
    let lx = lerp(-24, -6, flourish);
    let ly = lerp(12, 8, flourish);
    // The bow: the free hand on its heart, the rose swept out and down to its side.
    rx = lerp(rx, 34, bow);
    ry = lerp(ry, 16, bow);
    lx = lerp(lx, -4, bow);
    ly = lerp(ly, 8, bow);
    rx = lerp(rx, 26, offer);
    ry = lerp(ry, 2, offer);
    lx = lerp(lx, -24, offer);
    ly = lerp(ly, 13, offer);
    const shown = smoothstep(RP(RP_OPEN), RP(RP_OPEN + 200), q) * (1 - smoothstep(RP(7_300), RP(7_600), q));
    const roseOn = shown * (1 - smoothstep(RP(RP_DARK + 300), RP(RP_DARK + 550), q));
    if (roseOn > 0.01) kit.put('p24Rose', rx + 1, ry, lerp(lerp(lerp(-14, 60 * u - 20, flourish), 80, bow), 22, offer), lerp(0.95, 1.4, offer));
    kit.front('hand', lx, ly, 0, 1, shown);
    kit.front('hand', rx, ry, 0, 1, shown);
    if (flourish > 0.6 && kit.every(55)) {
      kit.spawn({ kind: 'p24Twinkle', life: 600, x: rx, y: ry - 16, scale0: 0.7, scale1: 0.2, spin: 160 });
    }
    if (kit.once('flourish', RP(RP_FLOURISH + 200))) kit.letter('スッ', -48, -30, -10);
    if (kit.once('bow', RP(RP_BOW + 300))) kit.letter('すっ…', 40, -30, 8);

    // The welcome: a storm of petals bursting out round the rose.
    if (kit.once('welcome', RP(RP_OFFER + 60))) {
      kit.shout('いらっしゃいませ', -4, -54, -4, 'fxPink', 1, 1_700);
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * TAU;
        kit.spawn({ kind: i % 2 === 0 ? 'p24PetalRed' : 'p24PetalPink', life: 1_400, x: 26 + 6 * Math.cos(t), y: -18 + 6 * Math.sin(t), vx: 110 * Math.cos(t), vy: 90 * Math.sin(t) - 10, drag: 1.8, wobble: 4, wobbleRate: 4, scale0: 0.8, scale1: 1.5, rot0: 40 * i, spin: 200 });
      }
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'p24Twinkle', life: 700, x: -40 + 20 * i, y: -38 - 8 * (i % 2), scale0: 0.3, scale1: 1.1, spin: 90 });
      }
    }
    if (burst > 0.5 && kit.every(300)) {
      const eye = kit.body.eyes[kit.flip() > 0 ? 1 : 0];
      kit.spawn({ kind: 'p24Twinkle', life: 420, x: eye.x + 4, y: eye.y - 8, scale0: 0.3, scale1: 0.8, spin: 120 });
    }

    // The bulb drops down over its head, lights, goes dark and away.
    const down = smoothstep(RP(RP_BULB), RP(RP_BULB + 320), q) * (1 - smoothstep(RP(RP_DARK + 100), RP(RP_DARK + 400), q));
    if (down > 0.01) {
      const lit = ms > RP_LIT && ms < RP_DARK;
      const swing = 6 * Math.sin((ms - RP_BULB) / 160) * Math.exp(-(ms - RP_BULB) / 500);
      kit.front(lit ? 'p24BulbOn' : 'p24BulbOff', 0, lerp(-120, -46, down) - kit.body.y, swing, 1.3);
    }
    if (kit.once('lit', RP(RP_LIT))) kit.shout('ピカッ', 34, -62, 10, 'fxGold', 1.2, 700);
    if (kit.once('huh', RP(RP_LIT + 250))) kit.letter('…?', -36, -44, -8);

    return { mouth: offer > 0.3 && ms < RP_LIT ? [0.08, 0.75] : bow > 0.5 ? [0, 0.5] : null, head: null };
  },
};

// ── the taste ────────────────────────────────────────────────────────────────

const TB_MS = 7_800;
const TB = (ms: number): number => ms / TB_MS;
const TB_DIP = 1_000;
const TB_BITE = 1_450;
const TB_FREEZE = 2_200;
const TB_ERUPT = 3_300;
const TB_CRASH = 3_950;
const TB_WINGS = 4_300;
const TB_DOWN = 6_100;
const TB_LAND = 6_900;

/**
 * The taste. A plate in one hand, a glossy omelette steaming on it; a spoonful
 * scooped and eaten; a little chewing; and then it freezes, eyes wide, for a
 * long silent moment, two heartbeats. Then it erupts: a flash, golden rays,
 * flowers bursting open, the yell of delight; a great wave rolls in and
 * sweeps it off its feet; wings of light open behind it and it floats there in
 * bliss while flowers fall; at last it drifts back down, blissful and flushed.
 */
const deliciousOmeletteBurst: SuperpowerDef = {
  title: 'Delicious Omelette Burst',
  costume: { head: 'chefHat', body: 'apron' },
  ms: TB_MS,
  pose(p, { q, e, k }) {
    const ms = q * TB_MS;
    const eye = bell(q, TB(0), TB(300), TB(TB_DIP), TB(TB_DIP + 200));
    const chew = bell(q, TB(TB_BITE), TB(TB_BITE + 60), TB(TB_FREEZE - 60), TB(TB_FREEZE));
    const freeze = bell(q, TB(TB_FREEZE), TB(TB_FREEZE + 60), TB(TB_ERUPT - 20), TB(TB_ERUPT));
    const swept = smoothstep(TB(3_600), TB(TB_CRASH + 50), q) * (1 - smoothstep(TB(TB_DOWN), TB(TB_LAND), q));
    const bliss = bell(q, TB(TB_ERUPT), TB(TB_ERUPT + 60), TB(TB_LAND + 200), TB(TB_LAND + 500));
    const after = bell(q, TB(TB_LAND), TB(TB_LAND + 150), TB(7_550), 1);
    // A look at the dish, then the spoon on its way up.
    p.gazeX = lerp(p.gazeX, -0.6, eye * k);
    p.gazeY = lerp(p.gazeY, 0.6, eye * k);
    blend(p, wide, 0.3 * eye * k);
    // Chewing, eyes shut.
    blend(p, happy, chew * k);
    p.stretch += 0.03 * Math.sin(ms / 60) * chew * k;
    // The freeze: eyes snapped wide open and perfectly still; a tremble before it breaks.
    blend(p, wide, freeze * k);
    p.open = lerp(p.open, 1.5, freeze * k);
    p.gazeX = lerp(p.gazeX, 0, freeze * k);
    p.gazeY = lerp(p.gazeY, 0, freeze * k);
    p.x += 0.8 * Math.sin(e / 15) * bell(q, TB(3_000), TB(3_050), TB(TB_ERUPT), TB(TB_ERUPT + 40)) * k;
    // Swept up and floating in bliss.
    blend(p, happy, bliss * k);
    p.blush = lerp(p.blush, 1, Math.max(bliss, after) * k);
    p.y -= (14 * swept + 2 * Math.sin(e / 300) * swept) * k;
    p.rot += (10 * smoothstep(TB(3_600), TB(TB_CRASH), q) * (1 - smoothstep(TB(TB_WINGS), TB(4_700), q)) + 3 * Math.sin(e / 500) * swept) * k;
    p.stretch += 0.05 * swept * k;
    // Back down: a soft landing and a contented sigh.
    p.stretch -= 0.12 * hump(q, TB(TB_LAND), TB(220)) * k;
    blend(p, happy, after * k);
    p.y += 0.8 * after * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * TB_MS;

    // The shot: medium on the dish; in close for the bite; closer still on the frozen eyes,
    // leaning harder on the second heartbeat; a cut out wide for the eruption, the wave and
    // the wings; back to a medium shot for the soft landing.
    if (ms < TB_DIP + 100) kit.camera(1, -8, 0);
    else if (ms < TB_FREEZE) kit.camera(1.22, 4, 0);
    else if (ms < TB_ERUPT) kit.camera(lerp(1.32, 1.48, smoothstep(TB_FREEZE, TB_ERUPT, ms)), 0, 0, ms > 3_000 ? -6 : 0);
    else if (ms < TB_DOWN + 300) kit.camera(lerp(0.62, 0.68, smoothstep(TB_WINGS, TB_DOWN, ms)), -10, 0);
    else kit.camera(1, 0, 0);
    // The cut out wide lands on the white impact frame of the eruption.
    if (kit.once('wideCut', TB(TB_ERUPT))) kit.cut();

    // The plate in its left hand, until the eruption.
    const plate = smoothstep(TB(0), TB(250), q) * (1 - smoothstep(TB(TB_ERUPT), TB(TB_ERUPT + 30), q));
    if (plate > 0.01) {
      kit.put('p24Plate', -25, 12, 0, 1.15);
      kit.front('hand', -25, 15, 0, 1, plate);
      if (ms < TB_BITE && kit.every(260)) kit.spawn({ kind: 'steamPuff', life: 900, x: -25 + 6 * (kit.random() - 0.5), y: -2, vy: -16, wobble: 2, wobbleRate: 3, scale0: 0.3, scale1: 0.7 });
      // The spoon: down into the dish, up to its mouth, away.
      const toDish = smoothstep(700, TB_DIP, ms);
      const toMouth = smoothstep(TB_DIP + 150, TB_BITE, ms);
      const away = smoothstep(TB_BITE + 80, TB_BITE + 350, ms);
      let sx = lerp(20, -7, toDish);
      let sy = lerp(10, -2, toDish) - 8 * hump(ms, 700, TB_DIP - 700);
      let sr = lerp(-10, -100, toDish);
      sx = lerp(sx, 15, toMouth);
      sy = lerp(sy, 14, toMouth) - 10 * hump(ms, TB_DIP + 150, TB_BITE - TB_DIP - 150);
      sr = lerp(sr, -80, toMouth);
      sx = lerp(sx, 22, away);
      sy = lerp(sy, 11, away);
      sr = lerp(sr, -20, away);
      kit.put(ms < TB_BITE ? 'p24Spoon' : 'p24SpoonEmpty', sx, sy, sr, 1.2);
      kit.front('hand', sx, sy, 0, 1, plate);
    }
    if (kit.once('sizzle', TB(150))) kit.letter('ほかほか', -50, -16, -8);
    if (kit.once('bite', TB(TB_BITE))) kit.shout('パクッ', 34, -34, 10, 'paper', 1.2, 700);
    if (ms > TB_BITE + 100 && ms < TB_FREEZE && kit.once('chew', TB(TB_BITE + 200))) kit.letter('もぐもぐ', -44, -34, -8);
    // The long pause, and two heartbeats.
    const freeze = bell(q, TB(2_500), TB(2_600), TB(TB_ERUPT), TB(TB_ERUPT + 30));
    if (freeze > 0.01) kit.back(Math.floor(e / 90) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.1, 0.5 * freeze);
    // Each heartbeat: a red pulse of light behind it, and the body throbs.
    const beat = Math.max(bell(q, TB(2_600), TB(2_630), TB(2_700), TB(2_900)), bell(q, TB(3_000), TB(3_030), TB(3_100), TB(3_250)));
    if (beat > 0.01) kit.back('p24HazePink', 0, -2, 0, 0.5 + 0.25 * beat, beat);
    kit.grow(1 + 0.04 * beat);
    if (kit.once('beat1', TB(2_600))) kit.shout('ドクン', 30, -30, 8, 'fxRed', 1, 600);
    if (kit.once('beat2', TB(3_000))) {
      kit.shout('ドクンッ', -32, -34, -8, 'fxRed', 1.2, 600);
      kit.jolt(1.5);
    }

    // The eruption.
    kit.flash(bell(q, TB(TB_ERUPT - 10), TB(TB_ERUPT), TB(TB_ERUPT + 35), TB(TB_ERUPT + 70)));
    const rays = smoothstep(TB(TB_ERUPT), TB(TB_ERUPT + 120), q) * (1 - smoothstep(TB(TB_DOWN), TB(TB_LAND), q));
    if (rays > 0.01) kit.back('p24Rays', 0, -8, e / 25, 0.8 + 0.3 * smoothstep(TB(TB_ERUPT), TB(TB_ERUPT + 300), q), rays);
    if (rays > 0.01) kit.back('p24HazeGold', 0, -8, 0, 0.85, 0.6 * rays);
    if (kit.once('erupt', TB(TB_ERUPT))) {
      kit.jolt(4);
      kit.shout('うまーいっ!!', 0, -88, -6, 'fxGold', 2, 1_500);
      kit.spawn({ kind: 'shockRing', life: 560, y: -10, scale0: 0.8, scale1: 3 });
      for (let i = 0; i < 12; i++) {
        // Flowers burst open in a fan over its head, never down into the ground.
        const t = Math.PI * (1.04 + 0.92 * (i / 11));
        kit.spawn({ kind: i % 2 === 0 ? 'p24BloomPink' : 'p24BloomWhite', life: 1_000, x: 22 * Math.cos(t), y: -6 + 22 * Math.sin(t), vx: 90 * Math.cos(t), vy: 90 * Math.sin(t), drag: 2, scale0: 0.4, scale1: 1.8, spin: 90 });
      }
    }

    // The wave rolls in from the left, crashes, and melts away where it broke, standing on the
    // ground the whole time; it is carried up on it.
    const roll = smoothstep(TB(TB_ERUPT + 50), TB(TB_CRASH), q);
    const sink = smoothstep(TB(TB_CRASH), TB(4_600), q);
    if (roll > 0.01 && sink < 0.99) {
      const ws = lerp(1.8, 1.4, sink);
      kit.back('p24Wave', lerp(-220, -34, roll) + 14 * sink - body.x, 26 - 30 * ws - body.y, 0, ws, 1 - sink * sink);
    }
    if (kit.once('wave', TB(TB_ERUPT + 300))) kit.shout('ザッパーン', -100, -40, -10, 'fxCyan', 1.8, 1_000);
    if (kit.once('crash', TB(TB_CRASH))) {
      for (let i = 0; i < 9; i++) {
        kit.spawn({ kind: i % 3 === 0 ? 'steamPuff' : 'waterDrop', life: 800, x: 10 + 10 * (kit.random() - 0.5), y: -44, vx: 20 + 60 * kit.random(), vy: -40 - 40 * kit.random(), gravity: 160, scale0: 1.4, scale1: 1 });
      }
    }

    // Wings of light open behind it while it floats.
    const wings = smoothstep(TB(TB_WINGS), TB(TB_WINGS + 300), q) * (1 - smoothstep(TB(TB_DOWN), TB(TB_DOWN + 500), q));
    if (wings > 0.01) {
      const flap = 10 * Math.sin(e / 190);
      kit.back('p24Wing', 8, -4, -flap, 0.3 + 1 * wings, wings);
      kit.back('p24Wing', -8, -4, flap, 0.3 + 1 * wings, wings, -1);
    }
    const bloom = bell(q, TB(TB_ERUPT + 200), TB(TB_WINGS), TB(TB_DOWN), TB(TB_LAND));
    if (bloom > 0.5 && kit.every(120)) {
      kit.spawn({ kind: kit.random() < 0.5 ? 'p24BloomPink' : 'p24BloomWhite', life: 1_800, x: -60 + 120 * kit.random(), y: -62, vy: 26 + 10 * kit.random(), wobble: 5, wobbleRate: 3, scale0: 1.4, scale1: 1.6, spin: 60 * kit.flip() });
      if (kit.random() < 0.5) kit.spawn({ kind: 'p24Sparkle', life: 500, x: -40 + 80 * kit.random(), y: -40 + 60 * kit.random(), scale0: 0.6, scale1: 1.6, spin: 90 });
    }
    // Hands thrown out in delight while it floats; resting on its tummy after.
    const float = bell(q, TB(TB_ERUPT + 60), TB(TB_ERUPT + 200), TB(TB_DOWN + 400), TB(TB_LAND));
    if (float > 0.01) {
      const sway = 3 * Math.sin(e / 300);
      kit.front('hand', -30, -14 + sway, 0, 1, float);
      kit.front('hand', 30, -14 - sway, 0, 1, float);
    }
    const after = bell(q, TB(TB_LAND), TB(TB_LAND + 200), TB(7_450), TB(7_700));
    if (after > 0.01) {
      kit.front('hand', -8, 18, 0, 1, after);
      kit.front('hand', 6, 19, 0, 1, after);
    }
    if (kit.once('land', TB(TB_LAND + 100))) kit.letter('ふわぁ…', 40, -36, 8);

    const bliss = bell(q, TB(TB_ERUPT), TB(TB_ERUPT + 60), TB(TB_LAND), TB(TB_LAND + 200));
    const chew = bell(q, TB(TB_BITE), TB(TB_BITE + 40), TB(TB_FREEZE - 60), TB(TB_FREEZE));
    return {
      mouth: bliss > 0.1 ? [0.7 * bliss, 0.7] : chew > 0.1 ? [0.12 * Math.abs(Math.sin(ms / 85)), 0.2] : ms > 1_200 && ms < TB_BITE ? [0.5, 0] : after > 0.1 ? [0.05, 0.8] : null,
      head: null,
    };
  },
};

// ── the cold splash ──────────────────────────────────────────────────────────

const SS_MS = 7_200;
const SS = (ms: number): number => ms / SS_MS;
const SS_TIP = 650;
const SS_SPLASH = 780;
const SS_SWAP = 1_150;
const SS_SIGN = 1_950;
const SS_KETTLE = 3_350;
const SS_POUR = 3_700;
const SS_BACK = 4_150;
const SS_SNEEZE = 5_700;
const SS_SIZE = 0.62;

/** How much of a panda it is right now. */
const pandaOf = (ms: number): number => (ms >= SS_SWAP && ms < SS_BACK ? 1 : 0);

/**
 * The cold splash. Whistling, minding its own business, it does not see the
 * bucket tipping over it. Cold water lands with a slosh, a puff of smoke, and
 * it is a small panda: white all over, round black ears, black eye patches, a
 * little black nose. It looks down at itself, then holds up a wooden sign with
 * a startled mark on it. A kettle tips over its head and pours hot water; a
 * puff, and it is itself again, steaming gently. Then it sneezes.
 */
const coldSplashSwap: SuperpowerDef = {
  title: 'Cold Splash Swap',
  ms: SS_MS,
  pose(p, { q, e, k }) {
    const ms = q * SS_MS;
    const whistle = bell(q, SS(0), SS(250), SS(SS_SPLASH - 30), SS(SS_SPLASH));
    const hit = bell(q, SS(SS_SPLASH), SS(SS_SPLASH + 40), SS(SS_SWAP - 50), SS(SS_SWAP));
    const panda = pandaOf(ms) * k;
    const look = bell(q, SS(1_350), SS(1_500), SS(1_800), SS(1_950));
    const deadpan = bell(q, SS(SS_SIGN), SS(SS_SIGN + 200), SS(SS_BACK - 60), SS(SS_BACK));
    const warm = bell(q, SS(SS_BACK), SS(SS_BACK + 100), SS(SS_SNEEZE - 300), SS(SS_SNEEZE - 100));
    const windUp = bell(q, SS(SS_SNEEZE - 300), SS(SS_SNEEZE - 20), SS(SS_SNEEZE), SS(SS_SNEEZE + 20));
    const sneeze = bell(q, SS(SS_SNEEZE), SS(SS_SNEEZE + 30), SS(SS_SNEEZE + 150), SS(SS_SNEEZE + 400));
    const sniff = bell(q, SS(SS_SNEEZE + 400), SS(SS_SNEEZE + 600), SS(6_950), 1);
    // Whistling, eyes shut, looking away.
    blend(p, happy, whistle * k);
    p.gazeX = lerp(p.gazeX, 0.5, whistle * k);
    p.y -= 1 * hump(ms % 500, 0, 500) * whistle * k;
    // Doused: squashed flat, eyes screwed shut.
    blend(p, squeeze, hit * k);
    p.stretch -= 0.18 * hit * k;
    // A panda: eyes become big round black patches, drooping at the outer ends.
    blend(p, round, panda);
    p.open = lerp(p.open, 0.55, panda);
    p.slant = lerp(p.slant, 16, panda);
    p.blush *= 1 - panda;
    // It looks down at itself, then holds the sign up deadpan.
    p.gazeY = lerp(p.gazeY, 0.8, look * k);
    p.gazeX = lerp(p.gazeX, 0, (look + deadpan) * k);
    p.rot += 2 * Math.sin(e / 400) * deadpan * k;
    // Itself again, warm and relieved.
    blend(p, happy, warm * k);
    p.blush = lerp(p.blush, 1, warm * k);
    // The sneeze: a gathering breath, then a jolt forward.
    blend(p, squeeze, windUp * k);
    p.stretch += 0.08 * windUp * k - 0.14 * sneeze * k;
    p.y -= 1.5 * windUp * k;
    p.rot -= 8 * sneeze * k;
    blend(p, happy, sneeze * k);
    blend(p, halfLid, sniff * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ms = q * SS_MS;
    const panda = pandaOf(ms);

    // The shot: back and up enough to see the bucket over its head; a cut in close on the
    // panda and its sign; back and up again for the kettle; a medium shot for the sneeze.
    if (ms < SS_SWAP) kit.camera(0.86, 0, -24);
    else if (ms < SS_KETTLE) kit.camera(lerp(1.18, 1.26, smoothstep(SS_SIGN, SS_KETTLE, ms)), 6, -6);
    else if (ms < SS_BACK + 400) kit.camera(0.9, 0, -24);
    else kit.camera(1, 0, -6);
    if (kit.once('hitJolt', SS(SS_SPLASH))) kit.jolt(3);
    if (kit.once('sneezeJolt', SS(SS_SNEEZE))) kit.jolt(2.5);

    // Whistling notes.
    if (ms < SS_SPLASH - 80 && kit.every(260)) kit.spawn({ kind: 'p24Note', life: 900, x: 10, y: 6, vx: 22, vy: -24, wobble: 3, wobbleRate: 5, scale0: 1, scale1: 1.4 });
    if (kit.once('whistle', SS(100))) kit.letter('ピュ〜♪', 42, -10, 8);

    // The bucket slides in over its head, tips, sloshes, and is gone.
    const bucketIn = smoothstep(SS(250), SS(SS_TIP), q) * (1 - smoothstep(SS(1_000), SS(1_250), q));
    if (bucketIn > 0.01) {
      const tip = smoothstep(SS_TIP, SS_SPLASH, ms);
      kit.front('p24Bucket', -12 + 6 * tip - body.x, lerp(-110, -62, bucketIn) - body.y, 140 * tip, 1.4);
      // The bucketful falling in one lump between the bucket's mouth and its head.
      const fall = bell(q, SS(SS_TIP + 60), SS(SS_TIP + 90), SS(SS_SPLASH - 10), SS(SS_SPLASH + 20));
      if (fall > 0.01) kit.front('p24Pour', -6 - body.x, -60 - body.y, 0, 1, fall, 6);
    }
    const splashA = bell(q, SS(SS_SPLASH - 30), SS(SS_SPLASH), SS(SS_SPLASH + 160), SS(SS_SPLASH + 200));
    const splashB = bell(q, SS(SS_SPLASH + 160), SS(SS_SPLASH + 200), SS(SS_SWAP - 80), SS(SS_SWAP + 40));
    if (splashA > 0.01) kit.front('p24SplashA', 0, lerp(-4, 4, smoothstep(SS_SPLASH - 30, SS_SPLASH + 160, ms)), 0, lerp(0.7, 1.1, smoothstep(SS_SPLASH - 30, SS_SPLASH + 120, ms)), splashA);
    if (splashB > 0.01) kit.front('p24SplashB', 0, lerp(0, 8, smoothstep(SS_SPLASH + 160, SS_SWAP, ms)), 0, 1.05, splashB);
    if (kit.once('splash', SS(SS_SPLASH))) {
      kit.shout('バシャッ!', -40, -60, -10, 'fxCyan', 1.4, 900);
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'waterDrop', life: 600, x: side * (20 + 4 * i), y: -10 + 3 * i, vx: side * (40 + 10 * i), vy: -40, gravity: 200, scale0: 1.3, scale1: 1 });
      }
    }

    // A puff of smoke for each change.
    if (kit.once('puff1', SS(SS_SWAP - 40)) || kit.once('puff2', SS(SS_BACK - 40))) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.3;
        kit.spawn({ kind: 'steamPuff', life: 520, x: 28 * Math.cos(a), y: 6 + 20 * Math.sin(a), vx: 46 * Math.cos(a), vy: 26 * Math.sin(a) - 8, drag: 3, scale0: 0.6, scale1: 1.05 });
      }
      kit.shout(ms < SS_BACK ? 'ボンッ' : 'ポンッ', 38, -46, 10, 'paper', 1.2, 700);
    }

    // The panda: white all over, black eyes, ears, nose and paws, a little smaller.
    kit.grow(panda > 0 ? SS_SIZE : 1);
    if (panda > 0) {
      kit.tint('fxWhite', 0.9);
      kit.eyes('fxBlack');
      const g = SS_SIZE;
      // Where a point on the body lands once it has shrunk from the ground up.
      const at = (y: number): number => 26 + (y - 26) * g;
      // A firm dark rim round it, so the white panda holds its shape on a light page.
      kit.front('p24PandaRim', 0, at(0), 0, g);
      kit.front('p24PandaNose', 0, at(6), 0, g);
      for (let i = 0; i < 2; i++) {
        const eye = body.eyes[i as 0 | 1];
        kit.front('p24Shine', (eye.x - 1.6) * g, at(eye.y - 4), 0, g);
      }
    }
    if (kit.once('what', SS(1_400))) kit.letter('!?', 34, -36, 10);

    // The sign, held up deadpan beside its head.
    const sign = bell(q, SS(SS_SIGN), SS(SS_SIGN + 220), SS(SS_POUR - 150), SS(SS_POUR));
    // Paws and sign sit on the shrunken panda: x scaled in, y measured from the ground up.
    const g = SS_SIZE;
    const pawY = 26 + (lerp(18, 2, sign) - 26) * g;
    if (sign > 0.01) kit.put('p24Sign', 23 * g + 4, pawY + 4, 6 * Math.sin(e / 400), 1.15 * lerp(1, 0.8, panda));
    if (panda > 0) {
      kit.front('p24PandaPaw', (sign > 0.01 ? 21 : 20) * g, sign > 0.01 ? pawY : 26 + (16 - 26) * g, 0, 0.85);
      kit.front('p24PandaPaw', -20 * g, 26 + (16 - 26) * g, 0, 0.85);
    }
    if (kit.once('sign', SS(SS_SIGN + 100))) kit.letter('スッ', -40, -30, -8);

    // The kettle: in over its head from the upper left, tipped, pouring.
    const kettle = smoothstep(SS(SS_KETTLE), SS(SS_POUR - 50), q) * (1 - smoothstep(SS(SS_BACK + 150), SS(SS_BACK + 450), q));
    if (kettle > 0.01) {
      const tilt = smoothstep(SS_POUR - 200, SS_POUR, ms) * (1 - smoothstep(SS_BACK + 100, SS_BACK + 300, ms));
      kit.front('p24Kettle', -26 - body.x, lerp(-120, -50, kettle) - body.y, 40 * tilt, 1.4);
      const pour = bell(q, SS(SS_POUR), SS(SS_POUR + 60), SS(SS_BACK), SS(SS_BACK + 100));
      if (pour > 0.01) {
        kit.front('p24Pour', -2 - body.x, -44 - body.y, 0, 0.95, pour, 1.6);
        if (kit.every(120)) kit.spawn({ kind: 'steamPuff', life: 600, x: -2 + 10 * (kit.random() - 0.5), y: -34, vy: -24, scale0: 0.3, scale1: 0.7 });
      }
    }
    if (kit.once('pour', SS(SS_POUR + 60))) kit.letter('ジョボボ…', -50, -40, -8);

    // Steaming gently as itself again; the sneeze.
    if (ms > SS_BACK + 100 && ms < SS_SNEEZE - 300 && kit.every(220)) {
      kit.spawn({ kind: 'steamPuff', life: 900, x: -14 + 28 * kit.random(), y: -30, vy: -20, wobble: 3, wobbleRate: 3, scale0: 0.3, scale1: 0.75 });
    }
    if (kit.once('relief', SS(SS_BACK + 300))) kit.letter('ほっ', 38, -34, 8);
    if (kit.once('sneeze', SS(SS_SNEEZE))) {
      kit.shout('ハックション!', -6, -54, -6, 'paper', 1.25, 1_000);
      kit.spawn({ kind: 'puff', life: 500, x: -6, y: 14, vx: -40, vy: 6, scale0: 1, scale1: 2.2 });
    }

    const windUp = bell(q, SS(SS_SNEEZE - 300), SS(SS_SNEEZE - 20), SS(SS_SNEEZE), SS(SS_SNEEZE + 20));
    const sneeze = bell(q, SS(SS_SNEEZE), SS(SS_SNEEZE + 30), SS(SS_SNEEZE + 150), SS(SS_SNEEZE + 300));
    return {
      mouth: sneeze > 0.1 ? [0.9 * sneeze, 0] : windUp > 0.1 ? [0.35 * windUp, 0] : ms < SS_SPLASH ? [0.12, 0] : panda > 0 ? [0.05, 0] : null,
      head: panda > 0 ? 'p24PandaEars' : null,
    };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { fiveCopyFinaleDance, pomPomCheerRoutine, idolRibbonDance, panicMeltdown, rosePetalWelcomeBow, deliciousOmeletteBurst, coldSplashSwap };
