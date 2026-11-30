/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Seven schemers: a notebook written in with terrible flourishes, a crisp
 * eaten as if the world hung on it, a detective crouched on a chair stacking
 * sugar, a deduction that lands like lightning, a red-eyed command, a smug
 * little grin, and a psychic too bored to be impressed by anything.
 *
 * The beats are written in milliseconds of `e`, so the quick ones (a snap, a
 * flash, a bite) keep their real speed. The drawings are in
 * ../sprites/superpowers/schemers.ts.
 */
import { blend, fierce, halfLid, happy, round, squeeze, wide, asleep } from '../expressions';
import { bell } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const GROUND = 26;
const TAU = Math.PI * 2;

/** 0..1 between two times in milliseconds, unshaped. */
const span = (e: number, from: number, to: number): number => clamp((e - from) / (to - from), 0, 1);

/** Eased with a little overshoot, for things that pop out and settle. */
const popOut = (t: number): number => {
  const u = clamp(t, 0, 1) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};

/** Where the middle of its two eyes is this frame, relative to the body. */
const MID = { x: 0, y: 0 };
function eyesMid(kit: SuperKit): { x: number; y: number } {
  const [left, right] = kit.body.eyes;
  MID.x = (left.x + right.x) / 2;
  MID.y = (left.y + right.y) / 2;
  return MID;
}

/** Scratch for a hand or a prop worked out each frame. */
const AT = { x: 0, y: 0 };

// ── the black notebook ───────────────────────────────────────────────────────

const NOTE_MS = 7_600;
const noteQ = (ms: number): number => ms / NOTE_MS;
/** The open notebook on the desk, in the world: the middle of its bottom edge. */
const NOTE = { x: 38, y: 21.4 };
/** The notebook is drawn a little larger than its sprite, so the writing reads. */
const NS = 1.45;
/** The writing starts here, four strokes of this long each, then the last great flourish. */
const WRITE_FROM = 2_000;
const STROKE_MS = 650;
const STROKES = 4;
const WRITE_TO = WRITE_FROM + STROKE_MS * STROKES;
/** Each row of writing, in the notebook's own space: where it starts and how far it runs. */
const ROWS: readonly (readonly [number, number, number])[] = [
  [-15.4, -9, 12.4],
  [-16.2, -6.2, 13.2],
  [-17, -3.4, 14],
];
/** The round scrawl on the right-hand page. */
const ROUND = { x: 9, y: -5.6 };
/** Where the pen is raised high at the end of the frenzy. */
const PEN_HIGH = { x: 56, y: -40 };

/** Where the pen's nib is, in the world, this frame. */
function nibAt(e: number): void {
  if (e < WRITE_FROM) {
    // Picked up, then drawn back high over the page: the held breath before the first stroke.
    const lift = smoothstep(900, 1_500, e);
    const row = ROWS[0]!;
    const startX = NOTE.x + NS * row[0];
    const startY = NOTE.y + NS * row[1];
    AT.x = lerp(NOTE.x + 20, startX + 16, lift);
    AT.y = lerp(NOTE.y - 2, startY - 22, lift);
    const dive = smoothstep(1_820, WRITE_FROM, e);
    AT.x = lerp(AT.x, startX, dive);
    AT.y = lerp(AT.y, startY, dive);
    return;
  }
  if (e >= WRITE_TO) {
    // The last flourish whips the pen up high and holds it there; then it is put down.
    const whip = smoothstep(WRITE_TO, WRITE_TO + 260, e);
    const down = smoothstep(5_700, 6_000, e);
    const end = ROUND;
    AT.x = lerp(NOTE.x + NS * end.x + 7, PEN_HIGH.x, whip);
    AT.y = lerp(NOTE.y + NS * end.y, PEN_HIGH.y, whip) - 10 * Math.sin(Math.PI * whip);
    AT.x = lerp(AT.x, NOTE.x + 20, down);
    AT.y = lerp(AT.y, NOTE.y - 2, down);
    return;
  }
  const i = Math.min(STROKES - 1, Math.floor((e - WRITE_FROM) / STROKE_MS));
  const t = (e - WRITE_FROM - i * STROKE_MS) / STROKE_MS;
  const write = clamp(t / 0.62, 0, 1);
  const fly = clamp((t - 0.62) / 0.38, 0, 1);
  let x0: number;
  let y0: number;
  if (i < 3) {
    const row = ROWS[i]!;
    // Along the row, a quick scratchy wobble on the way.
    x0 = NOTE.x + NS * (row[0] + row[2] * write);
    y0 = NOTE.y + NS * row[1] + 0.8 * Math.sin(write * 40);
  } else {
    // Round and round on the right-hand page.
    const a = write * TAU * 1.25 - Math.PI / 2;
    x0 = NOTE.x + NS * (ROUND.x + 5.4 * Math.cos(a));
    y0 = NOTE.y + NS * (ROUND.y + 2.8 * Math.sin(a));
  }
  if (fly <= 0) {
    AT.x = x0;
    AT.y = y0;
    return;
  }
  // The flourish: the pen leaves the page in a great arc, up and out to the right, and swoops back to the next start.
  const next = i + 1 < 3 ? ROWS[i + 1]! : null;
  const x1 = NOTE.x + NS * (next ? next[0] : ROUND.x);
  const y1 = NOTE.y + NS * (next ? next[1] : ROUND.y - 2.8);
  const s = smoothstep(0, 1, fly);
  AT.x = lerp(x0, x1, s) + 22 * Math.sin(Math.PI * s);
  AT.y = lerp(y0, y1, s) - 30 * Math.sin(Math.PI * s);
}

/**
 * The notebook. A desk at night, a black notebook open on it. It takes up the
 * pen, draws it back and holds it; the room goes red and black, lit from
 * below. Then it writes in four wild strokes, each whipped off the page in a
 * great arc, faster than seems possible, its eyes narrowed and its grin
 * thin and far too wide; the last flourish flings the pen high and it holds
 * it there, chuckling. The light goes back to normal. It lifts the notebook
 * and turns it round to show us: it has drawn a biscuit.
 */
const fiercePenWriting: SuperpowerDef = {
  title: 'Fierce Pen Writing',
  costume: { body: 'blazer' },
  ms: NOTE_MS,
  pose(p, { e, k }) {
    const look = bell(e, 300, 700, 1_500, 1_800);
    const ready = bell(e, 1_300, 1_600, WRITE_FROM, WRITE_FROM + 100);
    const write = bell(e, WRITE_FROM - 60, WRITE_FROM + 60, WRITE_TO, WRITE_TO + 120);
    const peak = bell(e, WRITE_TO, WRITE_TO + 200, 5_600, 5_900);
    const show = bell(e, 6_300, 6_600, 7_100, 7_400);
    // Looking down at the notebook.
    p.gazeX = lerp(p.gazeX, 0.45, look * k);
    p.gazeY = lerp(p.gazeY, 0.55, look * k);
    // The held breath: the eyes narrow, it draws itself up.
    blend(p, fierce, ready * k);
    blend(p, halfLid, ready * k);
    p.gazeX = lerp(p.gazeX, 0.5, ready * k);
    p.gazeY = lerp(p.gazeY, 0.45, ready * k);
    p.stretch += 0.05 * ready * k;
    // The frenzy: leaning into the page, eyes narrow slits following the pen.
    blend(p, fierce, write * k);
    p.lid = lerp(p.lid, 0.5, write * k);
    p.open = lerp(p.open, 0.72, write * k);
    p.gazeX = lerp(p.gazeX, 0.55, write * k);
    p.gazeY = lerp(p.gazeY, 0.5, write * k);
    p.rot += (5 + 1.2 * Math.sin(e / 70)) * write * k;
    p.x += 2 * write * k;
    // The peak: upright, looking straight out under heavy lids.
    blend(p, fierce, peak * k);
    p.lid = lerp(p.lid, 0.42, peak * k);
    p.slant = lerp(p.slant, -24, peak * k);
    p.gazeX = lerp(p.gazeX, 0, peak * k);
    p.gazeY = lerp(p.gazeY, 0, peak * k);
    p.rot -= 4 * peak * k;
    p.stretch += 0.06 * peak * k;
    p.y += 0.6 * Math.sin(e / 55) * peak * k;
    // Showing off the drawing: delighted.
    blend(p, happy, show * k);
    p.blush = Math.max(p.blush, 0.8 * show * k);
    p.y -= 1.5 * show * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const on = smoothstep(0, 400, e) * (1 - smoothstep(6_950, 7_300, e));
    const red = smoothstep(1_350, 1_900, e) * (1 - smoothstep(5_600, 5_950, e));
    const write = e >= WRITE_FROM && e < WRITE_TO;
    const dx = -body.x;
    const dy = -body.y;

    // The shots: the desk; a push in on its face for the held breath; close
    // on the page for the frenzy, the picture swinging round as the pen
    // flies; a low wide angle for the pen held high; the desk again.
    const breath = smoothstep(1_350, 1_900, e);
    let zoom = lerp(1, 1.5, breath);
    let cx = lerp(18, 6, breath);
    let cy = lerp(0, -6, breath);
    let tilt = 0;
    if (e >= WRITE_FROM && e < WRITE_TO + 40) {
      const into = (e - WRITE_FROM) / 1_000;
      zoom = 1.24 + 0.04 * Math.sin(into * 4);
      cx = 18;
      cy = -4;
      tilt = 6 * Math.sin(into * 3.4);
    } else if (e >= WRITE_TO + 40) {
      const settle = smoothstep(5_750, 6_300, e);
      zoom = lerp(0.9, 1.04, settle);
      cx = lerp(16, 18, settle);
      cy = lerp(-12, -6, settle);
      tilt = lerp(-6, 0, settle);
    }
    kit.camera(zoom, cx, cy, tilt);

    // The hard red light, swaying and flipping like a redrawn cel; its rays rise from the desk, never below it.
    if (red > 0.01) {
      const flick = Math.floor(e / 90) % 2 === 0 ? 1 : -1;
      kit.back('p23RedStage', dx + 10, dy - 4, 7 * Math.sin(e / 260), 1 + 0.03 * Math.sin(e / 60), red, flick);
      kit.tint('fxRed', 0.2 * red);
      // Lit from below: shadow falls over the top of its head.
      kit.front('p23BrowShade', 0, 0, 0, 1, 0.85 * red);
      // The wind of it: loose sheets blown across.
      if (write && kit.every(300)) {
        kit.spawn({ kind: 'p23Sheet', life: 1_300, x: -60, y: -40 + 50 * kit.random(), vx: 120 + 60 * kit.random(), vy: -10 - 20 * kit.random(), gravity: 20, scale0: 1.2, scale1: 1.1, rot0: 360 * kit.random(), spin: 380 * kit.flip() });
      }
    }

    // The desk, and the notebook on it until it is lifted.
    kit.front('p23Desk', dx, dy, 0, 1, on);
    const lift = span(e, 6_000, 6_350);
    const turn = span(e, 6_250, 6_550);
    if (turn < 0.5) {
      const nx = lerp(NOTE.x, 38, lift);
      const ny = lerp(NOTE.y, -2, lift);
      // Lying in the world on the desk, then lifted along with its hands.
      kit.front('p23NoteOpen', nx + dx * (1 - lift), ny + dy * (1 - lift), 0, NS, on, 1 - 2 * turn);
      // The writing done so far, while it lies on the desk.
      if (lift < 0.05) {
        for (let i = 0; i < 3; i++) {
          const row = ROWS[i]!;
          const from = WRITE_FROM + i * STROKE_MS;
          const done = span(e, from, from + STROKE_MS * 0.62);
          if (done > 0) kit.front('p23InkRow', NOTE.x + NS * row[0] + dx, NOTE.y + NS * row[1] + dy, 0, NS, on, (done * row[2]) / 14);
        }
        const roundDone = span(e, WRITE_FROM + 3 * STROKE_MS, WRITE_FROM + 3.62 * STROKE_MS);
        if (roundDone > 0) kit.front('p23InkRound', NOTE.x + NS * ROUND.x + dx, NOTE.y + NS * ROUND.y + dy, 0, NS, roundDone * on);
      }
    }
    // Turned round to us: the drawing.
    const shown = turn >= 0.5 ? (turn - 0.5) * 2 : 0;
    const away = smoothstep(7_000, 7_300, e);
    if (shown > 0 && away < 1) {
      kit.front('p23NoteShow', 40, -8 + 30 * away * away, 0, 1.15 * popOut(shown), on * (1 - away));
      kit.hand(13, 2 + 30 * away * away);
      kit.hand(67, 2 + 30 * away * away);
    }
    if (kit.once('tada', noteQ(6_560))) {
      kit.shout('じゃーん', -8, -44, -10, 'fxGold', 1.25, 750);
      kit.spawn({ kind: 'spark', life: 600, x: 70, y: -30, scale0: 1.4, scale1: 0.3, spin: 200 });
      kit.spawn({ kind: 'spark', life: 600, x: 12, y: -32, scale0: 1.1, scale1: 0.3, spin: -200 });
    }

    // The pen and the hand that holds it, until the notebook is lifted.
    if (e < 6_050) {
      nibAt(e);
      const held = smoothstep(500, 900, e);
      const tilt = write ? 10 * Math.sin((e - WRITE_FROM) / 60) : e >= WRITE_TO ? -25 * smoothstep(WRITE_TO, WRITE_TO + 200, e) : 0;
      if (held > 0.01) kit.front('p23Pen', AT.x + dx, AT.y + dy, tilt, 1.75, on * held);
      kit.hand(lerp(24, AT.x + 9 + dx, held), lerp(12, AT.y - 12 + dy, held));
    } else if (shown <= 0) {
      kit.hand(30 + dx, NOTE.y + dy - 4);
    }
    // The other hand flat on the desk, pinning the page.
    if (shown <= 0) kit.hand(-14 + dx, 18 + dy);

    // The flourishes: a smear of the pen through the air, and a hiss.
    for (let i = 0; i < STROKES; i++) {
      const at = WRITE_FROM + (i + 0.7) * STROKE_MS;
      if (kit.once(`swoosh${i}`, noteQ(at))) {
        nibAt(at);
        kit.spawn({ kind: 'p23Swoosh', life: 300, x: AT.x + dx + 8, y: AT.y + dy - 10, rot0: -30 + 12 * i, scale0: 1.4, scale1: 1.9 });
        kit.jolt(1.4);
        kit.shout(i % 2 === 0 ? 'シャッ' : 'ザッ', AT.x + 10, AT.y - 12, 10, 'fxWhite', 0.95, 450);
      }
    }
    if (kit.once('scratch', noteQ(WRITE_FROM + 120))) kit.shout('カリカリカリ', 16, -40, -6, 'paper', 1, 1_100);
    // The last flourish, and the chuckle at the top of it.
    if (kit.once('fling', noteQ(WRITE_TO + 120))) {
      kit.spawn({ kind: 'p23Swoosh', life: 360, x: PEN_HIGH.x - 8 + dx, y: PEN_HIGH.y + 14 + dy, rot0: -50, scale0: 1.8, scale1: 2.6 });
      kit.jolt(3.5);
    }
    kit.flash(0.35 * bell(e, WRITE_TO + 120, WRITE_TO + 140, WRITE_TO + 160, WRITE_TO + 190));
    if (kit.once('chuckle', noteQ(WRITE_TO + 450))) kit.shout('ククク…', -18, -42, -8, 'fxRed', 1.4, 1_300);

    const grin = bell(e, 1_500, 1_900, 5_650, 5_900);
    const show = bell(e, 6_300, 6_600, 7_100, 7_400);
    return {
      mouth: grin > 0.05 ? [(0.3 + 0.2 * bell(e, WRITE_TO, WRITE_TO + 200, 5_400, 5_650)) * grin, 1] : show > 0.05 ? [0.3, 0.8] : null,
      head: null,
    };
  },
};

// ── the crisp ────────────────────────────────────────────────────────────────

const CHIP_MS = 7_400;
const chipQ = (ms: number): number => ms / CHIP_MS;
/** The bag of crisps on the desk, and the textbook, in the world. */
const BAG = { x: -40, y: 21.4 };
const TEXT = { x: 34, y: 10 };
/** Where the crisp is held up beside its face for the slow motion. */
const HOLD = { x: -24, y: -12 };
const BITE = 4_700;

/** Where the reaching hand is, in the world, and whether it holds a crisp. */
function chipHandAt(e: number): boolean {
  const reach = smoothstep(1_800, 2_200, e);
  const dip = bell(e, 2_150, 2_300, 2_450, 2_600);
  const raise = smoothstep(2_550, 3_300, e);
  const snap = smoothstep(BITE - 110, BITE, e);
  const back = smoothstep(5_200, 5_600, e);
  let x = lerp(-18, BAG.x + 2, reach);
  let y = lerp(16, BAG.y - 26, reach) + 8 * dip;
  x = lerp(x, HOLD.x, raise);
  y = lerp(y, HOLD.y, raise);
  // The slow motion: drifting up a hair, turning in the light.
  y -= 2 * smoothstep(3_300, BITE - 120, e) * (1 - snap);
  x = lerp(x, -7, snap);
  y = lerp(y, 9, snap);
  AT.x = lerp(x, -14, back);
  AT.y = lerp(y, 18, back);
  return e >= 2_450 && e < BITE;
}

/**
 * The crisp. At a desk, studying, a textbook open and a bag of crisps beside
 * it. Still reading, it reaches into the bag without looking; draws one out
 * and lifts it beside its face, and the room goes dark: focus lines, a glint
 * along the crisp's edge, its eyes narrowing in slow motion, the moment held
 * as if everything depended on it. Then it snaps the crisp into its mouth:
 * an impact frame, a thunderbolt, a crunch like a thunderclap, the crisp
 * bursting into glittering dust. It chews, satisfied, and goes straight back
 * to its book as if nothing happened.
 */
const dramaticCrispBite: SuperpowerDef = {
  title: 'Dramatic Crisp Bite',
  costume: { body: 'jumper' },
  ms: CHIP_MS,
  pose(p, { e, k }) {
    const study = Math.max(bell(e, 300, 700, 2_400, 2_700), bell(e, 5_900, 6_200, 6_900, 7_200));
    const eye = bell(e, 2_500, 3_000, BITE - 120, BITE);
    const slow = bell(e, 3_200, 3_700, BITE - 120, BITE);
    const crunch = bell(e, BITE - 20, BITE, BITE + 80, BITE + 260);
    const chew = bell(e, BITE + 150, BITE + 350, 5_800, 6_000);
    const shake = bell(e, BITE, BITE + 10, BITE + 140, BITE + 160);
    // Studying: eyes down on the book, a little bored.
    blend(p, halfLid, 0.6 * study * k);
    p.gazeX = lerp(p.gazeX, 0.6, study * k);
    p.gazeY = lerp(p.gazeY, 0.6, study * k);
    // The crisp: eyes slide to it and narrow.
    blend(p, fierce, eye * k);
    p.gazeX = lerp(p.gazeX, -0.85, eye * k);
    p.gazeY = lerp(p.gazeY, -0.3, eye * k);
    // Slow motion: tight, still, a breath held, the lids lowering further.
    p.lid = lerp(p.lid, 0.4, slow * k);
    p.slant = lerp(p.slant, -22, slow * k);
    p.rot -= 4 * slow * k;
    p.stretch += 0.04 * slow * k;
    // The crunch: eyes wide, a jolt, a shake.
    blend(p, wide, crunch * k);
    p.stretch -= 0.08 * crunch * k;
    p.x += 1.6 * Math.sin(e / 14) * shake * k;
    // Chewing, with a small satisfied smile.
    blend(p, happy, 0.7 * chew * k);
    p.y += 0.8 * Math.abs(Math.sin(e / 90)) * chew * k;
    p.stretch -= 0.03 * Math.abs(Math.sin(e / 90)) * chew * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const on = smoothstep(0, 400, e) * (1 - smoothstep(6_850, 7_200, e));
    const dx = -body.x;
    const dy = -body.y;
    const dim = smoothstep(3_150, 3_500, e) * (1 - smoothstep(BITE + 300, BITE + 700, e));

    // The shots: the desk; a slow push in on the crisp held up beside its
    // face, the picture leaning; a cut in on the bite; the desk again.
    const lift = smoothstep(2_700, 3_600, e);
    const afterBite = e >= BITE;
    let zoom = lerp(1, 1.48, lift);
    let cx = lerp(-6, -22, lift);
    let cy = lerp(0, -8, lift);
    let tilt = -5 * lift;
    if (afterBite) {
      const back = smoothstep(BITE + 450, BITE + 1_100, e);
      zoom = lerp(1.36, 1, back);
      cx = lerp(-10, -6, back);
      cy = lerp(4, 0, back);
      tilt = lerp(7, 0, back);
    }
    kit.camera(zoom, cx, cy, tilt);

    // The room goes dark, the lines rush in at the crisp, and it shines.
    if (dim > 0.01) {
      kit.back('veilDark', dx - 14, dy - 8, 0, 1.25, 0.95 * dim);
      const fx = afterBite ? 0 : HOLD.x;
      const fy = afterBite ? 6 : HOLD.y - 4;
      kit.back(Math.floor(e / 80) % 2 === 0 ? 'focusA' : 'focusB', fx, fy, 0, 1.05, 0.9 * dim);
      kit.tint('fxBlue', 0.12 * dim);
    }

    kit.front('p23Desk', dx, dy, 0, 1, on);
    kit.front('book', TEXT.x + dx, TEXT.y + dy, -4, 0.7, on);
    kit.front('p23ChipBag', BAG.x + dx, BAG.y + dy, 4, 1, on);

    // The reaching hand, and the crisp in it.
    const holding = chipHandAt(e);
    const hx = AT.x + dx;
    const hy = AT.y + dy;
    if (holding) {
      const spinA = e < 3_300 ? 0 : 18 * Math.sin((e - 3_300) / 260);
      const sizeUp = 1.3 + 0.5 * smoothstep(3_000, 3_600, e);
      // In the slow motion it shines, as if lit from inside.
      if (dim > 0.01) kit.front('p23ChipGlow', hx, hy - 6, 0, 1 + 0.08 * Math.sin(e / 90), 0.9 * dim);
      kit.front('p23Chip', hx, hy - 6, -20 + spinA, sizeUp, on);
    }
    kit.hand(hx, hy);
    if (kit.once('rustle', chipQ(2_300))) kit.shout('ガサッ', BAG.x - 8, -22, -10, 'paper', 1, 700);

    // The pencil hand on the textbook: scribbling, stopping for the crisp, scribbling again.
    const scribble = Math.max(bell(e, 400, 700, 2_500, 2_700), bell(e, 6_000, 6_200, 6_900, 7_100));
    const pw = 2.6 * Math.sin(e / 45) * scribble;
    kit.front('pencil', TEXT.x - 2 + pw + dx, TEXT.y - 14 + dy, -40, 0.75, on);
    kit.hand(TEXT.x + 2 + pw + dx, TEXT.y - 16 + dy);

    // The glint along the crisp's edge, the menace in the air.
    if (kit.once('glint', chipQ(3_650))) {
      kit.spawn({ kind: 'glint', life: 500, x: HOLD.x + 4, y: HOLD.y - 10, scale0: 0.6, scale1: 1.8 });
      kit.shout('ゴゴゴ…', 6, -32, 8, 'fxPurple', 1.1, 1_300);
    }
    if (kit.once('glint2', chipQ(4_250))) kit.spawn({ kind: 'glint', life: 400, x: HOLD.x - 2, y: HOLD.y - 8, scale0: 0.5, scale1: 1.5 });

    // The bite: an impact frame, a thunderbolt, the crunch, the crisp in glittering pieces.
    kit.flash(0.7 * bell(e, BITE - 10, BITE, BITE + 30, BITE + 60));
    const bolt = bell(e, BITE, BITE + 20, BITE + 160, BITE + 240);
    if (bolt > 0.01) {
      kit.back('skyBolt', 34, -24, 0, 1.3, bolt);
      kit.back('skyBolt', -46, -14, 0, 1, bolt, -1);
    }
    if (kit.once('crunch', chipQ(BITE))) {
      kit.jolt(6);
      kit.shout('バリッ!!', 18, -30, 10, 'fxGold', 1.9, 1_100);
      kit.spawn({ kind: 'p23CrunchBurst', life: 200, x: 0, y: 13, scale0: 0.35, scale1: 0.9 });
      kit.spawn({ kind: 'shockRing', life: 360, x: 0, y: 13, scale0: 0.4, scale1: 2.4 });
      // The crisp bursts: glittering dust hangs in the air, and crumbs fall and lie on the desk.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        const v = 90 + 50 * kit.random();
        kit.spawn({ kind: 'spark', life: 600, x: 0, y: 13, vx: v * Math.cos(a), vy: v * Math.sin(a), drag: 4, scale0: 1.2, scale1: 0.2, spin: 300 });
      }
      for (let i = 0; i < 7; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'p23ChipShard', life: 2_300, x: -4 + 4 * side, y: 10, vx: side * (30 + 70 * kit.random()), vy: -(70 + 90 * kit.random()), gravity: 520, floor: 18 - body.y, bounce: 0.35, scale0: 1.5, scale1: 1.3, rot0: 360 * kit.random(), spin: 500 * kit.flip() });
      }
    }
    // Glittering dust drifting down while it chews.
    if (e > BITE + 200 && e < 5_700 && kit.every(160)) {
      kit.spawn({ kind: 'spark', life: 700, x: -12 + 24 * kit.random(), y: 2, vy: 14, scale0: 0.6, scale1: 0.1, spin: 160 });
    }
    // One crumb left at the corner of its mouth, all the way to the end.
    if (e > BITE + 300 && on > 0.01) kit.front('p23ChipShard', 7, 13, 30, 0.9, on * smoothstep(BITE + 300, BITE + 400, e));
    if (kit.once('munch', chipQ(5_150))) kit.shout('もぐ…', -34, -26, -8, 'paper', 1, 900);

    const chew = bell(e, BITE + 150, BITE + 350, 5_800, 6_000);
    const open = bell(e, BITE - 100, BITE - 40, BITE, BITE + 40);
    return {
      mouth: open > 0.05 ? [0.7 * open, 0] : chew > 0.05 ? [(0.1 + 0.2 * Math.abs(Math.sin(e / 90))) * chew, 0.5] : null,
      head: null,
    };
  },
};

// ── the crouching detective ─────────────────────────────────────────────────

const THINK_MS = 7_600;
const thinkQ = (ms: number): number => ms / THINK_MS;
/** The sugar: a little heap on the floor, and the tower it builds beside it. */
const HEAP = { x: -62, y: 22 };
const TOWER_X = -45;
const CUBE_SCALE = 1.4;
const CUBE_STEP = 8;
/** Where a cube in the tower sits: the bottom one on the floor. */
const cubeY = (i: number): number => GROUND - 5.6 - i * CUBE_STEP;
const CUBES = 5;
const STACK_FROM = 1_300;
const STACK_MS = 480;
/** The teacup: on the floor, then dangling from its fingertips. */
const CUP_FLOOR = { x: 52, y: GROUND - 11.6 };
const CUP_HELD = { x: 28, y: 0 };
const FIRST_DROP = 4_500;
const QUICK_FROM = 5_150;
const QUICK_MS = 300;
/** When each cube goes into the cup. */
const dropAt = (i: number): number => (i === 0 ? FIRST_DROP + 560 : QUICK_FROM + (i - 1) * QUICK_MS + QUICK_MS * 0.88);
const SIP = 6_450;

/** How many cubes stand in the tower now. */
function towerCount(e: number): number {
  let n = 0;
  for (let i = 0; i < CUBES; i++) if (e >= STACK_FROM + (i + 0.9) * STACK_MS) n++;
  for (let i = 0; i < CUBES; i++) if (e >= dropAt(i) - (i === 0 ? 300 : QUICK_MS * 0.45)) n--;
  return Math.max(0, n);
}

/**
 * The detective. A chair appears and it hops up and crouches on it, knees
 * drawn up to its chin, toes curled over the edge of the seat, dark rings
 * under wide, unblinking eyes, its thumb pressed to its lip. With the other
 * hand it picks sugar cubes off a heap one at a time, by the fingertips, and
 * stacks them into a tower. Then it lifts a teacup by the very rim, dangling,
 * drops the top cube in, plop; considers; and drops in the whole rest of the
 * tower, plop plop plop plop, and sips, perfectly content.
 */
const sugarCubeTowerThinking: SuperpowerDef = {
  title: 'Sugar-Cube Tower Thinking',
  costume: { body: 'jumper' },
  ms: THINK_MS,
  pose(p, { e, k }) {
    const crouch = bell(e, 150, 600, 7_000, 7_350);
    const stare = bell(e, 400, 800, SIP - 50, SIP + 150);
    const sip = bell(e, SIP + 100, SIP + 250, 7_000, 7_250);
    // Crouched: squashed down and hunched, weight low.
    p.stretch -= 0.05 * crouch * k;
    p.pear += 0.08 * crouch * k;
    p.y += 2 * crouch * k;
    // The stare: wide, unblinking, fixed on the sugar.
    blend(p, wide, stare * k);
    p.lid = lerp(p.lid, 0, stare * k);
    p.w = lerp(p.w, 1.2, stare * k);
    const look = e < 3_800 ? -0.55 : e < 4_500 ? 0.6 : -0.1;
    p.gazeX = lerp(p.gazeX, look, stare * k);
    p.gazeY = lerp(p.gazeY, e < 3_800 ? 0.25 : 0.1, stare * k);
    p.rot += (e < 3_800 ? -3 : 2) * stare * k;
    // The sip: content.
    blend(p, happy, sip * k);
    p.blush = Math.max(p.blush, 0.7 * sip * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const on = smoothstep(0, 350, e) * (1 - smoothstep(6_950, 7_300, e));
    const dx = -body.x;
    const dy = -body.y;

    // The shots: the chair, the heap and the cup; close on the tower as it
    // is stacked; across to the cup; a little wider for the sugar going in;
    // close on its face for the sip.
    let zoom = 0.84;
    let camX = -12;
    let camY = -6;
    if (e >= STACK_FROM - 200 && e < 3_800) {
      const k = smoothstep(STACK_FROM - 200, STACK_FROM + 500, e);
      zoom = lerp(0.84, 1.12, k);
      camX = lerp(-12, -30, k);
      camY = lerp(-6, -2, k);
    } else if (e >= 3_800 && e < SIP - 150) {
      const k = smoothstep(3_800, 4_400, e);
      zoom = lerp(1.12, 0.98, k);
      camX = lerp(-30, -6, k);
      camY = lerp(-2, -8, k);
    } else if (e >= SIP - 150) {
      // In for the sip, then a slow pull home before the move lets go of the camera.
      const k = smoothstep(SIP - 150, SIP + 350, e) * (1 - smoothstep(6_700, 7_350, e));
      zoom = lerp(0.98, 1.22, k);
      camX = lerp(-6, 6, k) * (1 - smoothstep(6_700, 7_350, e));
      camY = lerp(-8, -6, k);
    }
    kit.camera(zoom, camX, camY);

    // The chair, and the knees drawn up on it.
    // The chair fades first; then the knees fold up and in under the body.
    const chair = on * (1 - smoothstep(6_650, 6_950, e));
    if (chair > 0.01) {
      kit.back('p23ChairBack', dx, dy, 0, 1, chair);
      kit.front('p23ChairSeat', dx, dy, 0, 1, chair);
    }
    const knees = smoothstep(250, 600, e);
    const fold = smoothstep(6_950, 7_300, e);
    if (knees > 0.01 && fold < 0.99) kit.front('p23Knees', 0, 8 + 4 * (1 - knees) - 4 * fold, 0, lerp(1, 0.35, fold), knees * (1 - smoothstep(7_150, 7_300, e)));
    // Dark rings under the eyes.
    const mid = eyesMid(kit);
    const rings = smoothstep(500, 1_000, e) * (1 - smoothstep(6_900, 7_200, e));
    if (rings > 0.01) kit.front('p23EyeRings', mid.x, mid.y + 7.6, 0, 1, 0.9 * rings);

    // The sugar heap on the floor, the tower beside it.
    if (on > 0.01) {
      kit.front('sugarCube', HEAP.x + dx, HEAP.y + dy, 0, CUBE_SCALE, on);
      kit.front('sugarCube', HEAP.x + 6 + dx, HEAP.y + 0.6 + dy, 0, CUBE_SCALE, on * (1 - span(e, dropAt(4) - 50, dropAt(4))));
      kit.front('sugarCube', HEAP.x + 3 + dx, HEAP.y - 6 + dy, 0, CUBE_SCALE, on * (e < STACK_FROM + 2 * STACK_MS ? 1 : 0.0));
    }
    const count = towerCount(e);
    for (let i = 0; i < count; i++) kit.front('sugarCube', TOWER_X + dx + (i % 2 === 0 ? 0 : 0.6), cubeY(i) + dy, 0, CUBE_SCALE, on);

    // The working hand: stacking, then feeding the cup.
    let hx = -26;
    let hy = 6;
    let carrying = false;
    if (e >= STACK_FROM && e < STACK_FROM + CUBES * STACK_MS) {
      const i = Math.floor((e - STACK_FROM) / STACK_MS);
      const t = (e - STACK_FROM - i * STACK_MS) / STACK_MS;
      const down = smoothstep(0, 0.38, t);
      const up = smoothstep(0.48, 0.88, t);
      const topY = cubeY(i) - 5;
      hx = lerp(lerp(TOWER_X, HEAP.x + 2, down), TOWER_X, up);
      hy = lerp(lerp(topY - 4, HEAP.y - 7, down), topY, up) - 8 * Math.sin(Math.PI * up);
      carrying = t > 0.44 && t < 0.9;
    } else if (e >= FIRST_DROP && e < QUICK_FROM + 4 * QUICK_MS) {
      const first = e < QUICK_FROM;
      const i = first ? 0 : 1 + Math.floor((e - QUICK_FROM) / QUICK_MS);
      const from = first ? FIRST_DROP : QUICK_FROM + (i - 1) * QUICK_MS;
      const len = first ? QUICK_FROM - FIRST_DROP : QUICK_MS;
      const t = (e - from) / len;
      const top = CUBES - 1 - i;
      const fetch = smoothstep(0, first ? 0.4 : 0.42, t);
      const carry = smoothstep(first ? 0.5 : 0.45, first ? 0.82 : 0.85, t);
      hx = lerp(lerp(CUP_HELD.x - 4, TOWER_X, fetch), CUP_HELD.x - 2, carry);
      hy = lerp(lerp(CUP_HELD.y - 18, cubeY(top) - 5, fetch), CUP_HELD.y - 20, carry) - 10 * Math.sin(Math.PI * carry);
      carrying = t > (first ? 0.42 : 0.44) && e < dropAt(i);
    } else if (e >= STACK_FROM + CUBES * STACK_MS && e < FIRST_DROP) {
      // Resting on its knee, admiring the tower.
      hx = -20;
      hy = 8;
    }
    if (on > 0.01) {
      kit.hand(hx + dx, hy + dy);
      // A cube held by the fingertips hangs just under them.
      if (carrying) kit.front('sugarCube', hx + dx, hy + 5 + dy, 0, CUBE_SCALE, on);
    }
    for (let i = 0; i < CUBES; i++) {
      if (kit.once(`stack${i}`, thinkQ(STACK_FROM + (i + 0.9) * STACK_MS))) kit.letter('コト', TOWER_X - 10, cubeY(i) - 10, -8);
    }
    // Falling cubes and their plops.
    for (let i = 0; i < CUBES; i++) {
      const at = dropAt(i);
      const fall = span(e, at, at + 130);
      if (fall > 0 && fall < 1) kit.front('sugarCube', CUP_HELD.x + dx, lerp(CUP_HELD.y - 15, CUP_HELD.y - 5, fall * fall) + dy, 30 * fall, CUBE_SCALE, on);
      if (kit.once(`plop${i}`, thinkQ(at + 130))) {
        if (i === 0) kit.shout('ポチャ', CUP_HELD.x + 6, -30, 10, 'paper', 1.1, 650);
        else kit.letter('ポチャ', CUP_HELD.x - 30 + 16 * i, -34 - 7 * (i % 2), i % 2 === 0 ? 10 : -10);
        kit.spawn({ kind: 'drop', life: 360, x: CUP_HELD.x - 3, y: CUP_HELD.y - 8, vx: -22, vy: -36, gravity: 160, scale0: 0.6, scale1: 0.4 });
        kit.spawn({ kind: 'drop', life: 360, x: CUP_HELD.x + 3, y: CUP_HELD.y - 8, vx: 22, vy: -40, gravity: 160, scale0: 0.6, scale1: 0.4 });
      }
    }

    // The thumb hand: at its lip, then off to lift the cup by its rim, then the sip.
    const toCup = smoothstep(3_800, 4_150, e);
    const lift = smoothstep(4_150, 4_500, e);
    const sip = smoothstep(SIP - 150, SIP + 150, e) * (1 - smoothstep(6_900, 7_150, e));
    let cx = lerp(CUP_FLOOR.x, CUP_HELD.x, lift);
    let cy = lerp(CUP_FLOOR.y, CUP_HELD.y, lift);
    cx = lerp(cx, 10, sip);
    cy = lerp(cy, -2, sip);
    const swing = 7 * Math.sin(e / 210) * lift * (1 - sip);
    const lip = { x: 3, y: 9 };
    const rimX = cx + 6;
    const rimY = cy - 8.6;
    const tx = lerp(lip.x, rimX + dx, toCup);
    const ty = lerp(lip.y, rimY + dy, toCup);
    // Back to its lip once the cup is down after the sip.
    const home = smoothstep(7_000, 7_200, e);
    if (on > 0.01) kit.hand(lerp(tx, lip.x, home), lerp(ty, lip.y, home));
    const cupGone = smoothstep(6_950, 7_150, e);
    kit.front('teacup', cx + dx, cy + dy, swing - 24 * bell(e, SIP, SIP + 150, 6_800, 6_950), 1.05, on * (1 - cupGone));
    if (kit.once('sip', thinkQ(SIP + 200))) kit.shout('ズズッ', -30, -40, -8, 'paper', 1.05, 600);
    if (kit.once('glow', thinkQ(SIP + 400)) && kit.emotes.love) kit.spawn({ kind: 'heart', life: 450, x: 24, y: -30, vy: -14, scale0: 0.6, scale1: 1 });

    const sipMouth = bell(e, SIP + 100, SIP + 250, 6_800, 7_000);
    return { mouth: sipMouth > 0.05 ? [0.3 * sipMouth, 0.6] : null, head: null };
  },
};

// ── the deduction ────────────────────────────────────────────────────────────

const POINT_MS = 7_000;
const pointQ = (ms: number): number => ms / POINT_MS;
const REALISE = 2_400;
const POINT = 3_750;
const PUSH = 5_700;
/** The glasses and bow tie go in a puff. */
const OFF = 6_350;
/** The culprit, standing in the dark across the room. */
const CULPRIT = { x: 104 };

/**
 * The deduction. Round glasses and a red bow tie. It thinks, hand at its
 * chin, eyes darting. Then it understands: a cut to its face, the world
 * behind it goes dark, a crack of light shoots across behind its head, its
 * glasses flash blank white and hide its eyes. A held beat, the faintest
 * smile. Then the camera pulls wide: across the room a figure all in shadow
 * has been standing in the dark, and the hand snaps out, finger straight at
 * it. The figure flinches, sweating. Then it lowers its arm and pushes its
 * glasses up its nose, and they glint.
 */
const dramaticDeductionPoint: SuperpowerDef = {
  title: 'Dramatic Deduction Point',
  costume: { head: 'deerstalker' },
  ms: POINT_MS,
  pose(p, { e, k }) {
    const think = bell(e, 500, 900, REALISE - 40, REALISE);
    const jolt = bell(e, REALISE, REALISE + 40, REALISE + 120, REALISE + 300);
    const glare = bell(e, REALISE, REALISE + 60, POINT - 40, POINT);
    const point = bell(e, POINT - 40, POINT + 60, PUSH - 100, PUSH + 200);
    const push = bell(e, PUSH, PUSH + 200, 6_300, 6_600);
    // Thinking: narrowed, eyes darting from side to side.
    blend(p, halfLid, 0.7 * think * k);
    const dart = e < 1_300 ? -0.6 : e < 1_900 ? 0.6 : 0;
    p.gazeX = lerp(p.gazeX, dart, think * k);
    p.gazeY = lerp(p.gazeY, e < 1_900 ? -0.2 : 0.5, think * k);
    p.rot += (e < 1_300 ? -3 : e < 1_900 ? 3 : 0) * think * k;
    // The understanding: a jolt upright.
    p.stretch += 0.1 * jolt * k;
    p.y -= 2.4 * jolt * k;
    blend(p, wide, glare * k);
    // The glare looks straight out; the point is sharp and fierce, eyes on the culprit, leaning in.
    p.gazeX = lerp(p.gazeX, 0, glare * k);
    p.gazeY = lerp(p.gazeY, 0, glare * k);
    blend(p, fierce, point * k);
    p.gazeX = lerp(p.gazeX, 0.85, point * k);
    p.gazeY = lerp(p.gazeY, 0, point * k);
    p.rot += 5 * point * k;
    p.x += 2 * point * k;
    // Pushing its glasses up: eyes shut a moment, pleased.
    blend(p, happy, 0.8 * push * k);
  },
  stage(kit) {
    const { e } = kit;
    const on = smoothstep(150, 450, e) * (1 - smoothstep(6_500, 6_850, e));
    const dark = smoothstep(REALISE - 20, REALISE + 40, e) * (1 - smoothstep(5_000, 5_400, e));
    const glare = e >= REALISE && e < POINT;
    const point = bell(e, POINT - 40, POINT + 60, PUSH - 100, PUSH + 150);

    // The shots: medium while it thinks; a cut to a close-up as it
    // understands, the crack of light right behind its head; a cut back as it
    // points at us, the finger coming at the lens; medium for the glasses.
    let zoom = 1;
    let camY = -4;
    let camX = 0;
    if (e >= REALISE && e < POINT) {
      zoom = 1.6 + 0.08 * smoothstep(REALISE, POINT, e);
      camY = -8;
    } else if (e >= POINT && e < PUSH) {
      zoom = 0.66 + 0.05 * smoothstep(POINT, PUSH, e);
      camX = 56;
      camY = -6;
    } else if (e >= PUSH) {
      zoom = 1.06;
      camY = -6;
    }
    kit.camera(zoom, camX, camY, e >= POINT && e < PUSH ? -4 : 0);
    // Both big changes of framing are hard cuts, each hidden under a white impact frame.
    if (kit.once('cutIn', pointQ(REALISE))) kit.cut();
    if (kit.once('cutWide', pointQ(POINT))) kit.cut();
    kit.flash(0.4 * bell(e, POINT, POINT + 15, POINT + 35, POINT + 60));
    if (kit.once('pointJolt', pointQ(POINT + 40))) kit.jolt(3);
    if (kit.once('realiseJolt', pointQ(REALISE))) kit.jolt(2);

    // The dark behind it, and the crack of light shooting across.
    if (dark > 0.01) kit.back('p23DarkField', 0, -6, 0, 1.1, dark);
    const shoot = span(e, REALISE, REALISE + 150);
    const lineOn = shoot * (1 - smoothstep(REALISE + 700, REALISE + 1_100, e));
    if (lineOn > 0.01) {
      const crackle = Math.floor(e / 50) % 2 === 0 ? 1 : 0.75;
      kit.back('p23Insight', -60, -14, -8, 1.25, crackle * (1 - 0.3 * (1 - shoot)), shoot);
    }
    kit.flash(0.4 * bell(e, REALISE, REALISE + 15, REALISE + 35, REALISE + 60));
    if (kit.once('realise', pointQ(REALISE))) {
      kit.shout('ハッ!', -20, -32, -10, 'fxCyan', 1.2, 1_100);
      kit.spawn({ kind: 'glint', life: 380, x: -14, y: -12, scale0: 0.6, scale1: 2 });
    }

    // Glasses and bow tie, worn all through: they come and go in a puff, the
    // glasses in one step (a fading lens would ghost over the eyes), the bow tie shrinking.
    const mid = eyesMid(kit);
    const pushUp = bell(e, PUSH + 80, PUSH + 220, 6_100, 6_300);
    const tie = popOut(span(e, 150, 450)) * (1 - smoothstep(OFF, OFF + 180, e));
    if (on > 0.01 && e < OFF) kit.front(glare ? 'roundSpecsGlare' : 'roundSpecs', mid.x, mid.y - 1.6 * pushUp, 0, 1, Math.min(1, on * 1.6));
    if (tie > 0.01) kit.front('p23BowTie', 0, 20, 0, 1.05 * tie, on);
    if (kit.once('puff', pointQ(200))) kit.spawn({ kind: 'puff', life: 380, x: 0, y: -2, scale0: 0.8, scale1: 1.6 });
    if (kit.once('puffOff', pointQ(OFF))) kit.spawn({ kind: 'puff', life: 380, x: 0, y: -2, scale0: 0.8, scale1: 1.6 });

    // Hand at its chin while it thinks.
    const think = bell(e, 500, 900, REALISE - 40, REALISE + 100);
    if (think > 0.01) kit.hand(10, 15 - 1.2 * Math.abs(Math.sin(e / 160)));
    if (kit.once('hmm', pointQ(1_000))) kit.letter('うーん…', -46, -34, -6);

    // The culprit, who was standing in the dark all along, across the room.
    const culpritOn = smoothstep(REALISE, REALISE + 300, e) * (1 - smoothstep(PUSH - 200, PUSH + 100, e));
    if (culpritOn > 0.01) {
      const flinch = e >= POINT + 120;
      const back = 6 * smoothstep(POINT + 120, POINT + 220, e);
      const hop = -8 * bell(e, POINT + 120, POINT + 200, POINT + 260, POINT + 380);
      const shiver = flinch ? 0.8 * Math.sin(e / 18) : 0;
      if (point > 0.01) kit.back(Math.floor(e / 80) % 2 === 0 ? 'focusA' : 'focusB', CULPRIT.x + back - kit.body.x, -16 - kit.body.y, 0, 0.9, 0.9 * point);
      kit.front(flinch ? 'p23CulpritShock' : 'p23Culprit', CULPRIT.x + back + shiver - kit.body.x, GROUND + hop - kit.body.y, 0, 1, culpritOn);
    }
    if (kit.once('gulp', pointQ(POINT + 140))) {
      kit.shout('ギクッ', CULPRIT.x + 4, -58, 8, 'fxCyan', 1.2, 900);
      kit.spawn({ kind: 'drop', life: 700, x: CULPRIT.x + 20, y: -40, vx: 20, vy: -30, gravity: 200, scale0: 1.2, scale1: 1 });
    }

    // The point: the hand snaps out at the culprit, finger straight at it.
    if (point > 0.01) {
      const come = popOut(span(e, POINT - 30, POINT + 90));
      kit.front('p23PointHand', lerp(22, 40, come), lerp(10, -2, come), -4, 1.6, point);
    }
    if (kit.once('point', pointQ(POINT))) {
      kit.shout('ビシッ!', 44, -30, 10, 'paper', 1.5, 1_000);
      kit.spawn({ kind: 'shockRing', life: 360, x: 70, y: -5, scale0: 0.15, scale1: 0.8 });
    }
    if (kit.once('bang', pointQ(POINT + 60)) && kit.emotes.manga) kit.spawn({ kind: 'bang', life: 700, x: -22, y: -30, scale0: 1.1, scale1: 1.4 });

    // Lowering the arm, a finger to the bridge of its glasses, a glint.
    const push = bell(e, PUSH - 60, PUSH + 120, 6_150, 6_400);
    if (push > 0.01) kit.hand(mid.x + 1, mid.y + 1 - 2 * pushUp);
    if (kit.once('glintPush', pointQ(PUSH + 200))) {
      kit.spawn({ kind: 'glint', life: 450, x: mid.x + 12, y: mid.y - 7, scale0: 0.5, scale1: 1.8 });
      kit.shout('キラッ', 30, -46, 8, 'fxCyan', 1, 900);
    }

    const smile = bell(e, REALISE + 400, REALISE + 700, POINT - 60, POINT);
    return {
      mouth: point > 0.3 ? [0.3 * point, 0.2] : smile > 0.05 ? [0.28 * smile, 0.8] : null,
      head: null,
    };
  },
};

// ── the command ──────────────────────────────────────────────────────────────

const CMD_MS = 7_400;
const cmdQ = (ms: number): number => ms / CMD_MS;
/** A small copy of itself standing to the right, in the world, who will obey. */
const PAWN = { x: 90, y: GROUND - 0.9 * 26, s: 0.9 };
const COVER = 1_500;
const FLING = 2_600;
const LOCK = 3_050;
/** When the mark leaves the commander's eye. */
const SIGIL_FROM = 2_760;
const FREE = 5_150;

/**
 * The command. A dark cape lined in red. It raises a hand and lays it over
 * one eye, fingers spread, the other eye half-lidded, and chuckles. Then in
 * one movement it flings the cape wide with one arm and throws the covering
 * hand out, palm open, at a small bystander across the way: the uncovered
 * eye glows red, a winged mark burning in it, a ring of red light rolls out,
 * and the mark flies across as a bird of red light into the bystander's eye.
 * Its eyes take red rims; it stiffens, then hops three times on the spot,
 * turning round, as ordered. The rims fade, it
 * blinks, puzzled. The commander throws its head back and laughs, and the
 * laugh ends in a cough.
 */
const redEyeMindCommand: SuperpowerDef = {
  title: 'Red-Eye Mind Command',
  costume: { body: 'royalRobe' },
  ms: CMD_MS,
  pose(p, { e, k }) {
    const cool = bell(e, 100, 600, FLING - 40, FLING);
    const hold = bell(e, COVER - 200, COVER, FLING - 40, FLING);
    const fling = bell(e, FLING - 20, FLING + 60, FREE - 100, FREE + 150);
    const laugh = bell(e, FREE + 100, FREE + 300, 6_250, 6_400);
    const cough = bell(e, 6_250, 6_330, 6_550, 6_750);
    // Cool and still, looking down its nose at the bystander.
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0.5, cool * k);
    p.stretch += 0.04 * cool * k;
    // The hand over the eye: head tilted down, a chuckle shaking it.
    blend(p, fierce, hold * k);
    p.lid = lerp(p.lid, 0.5, hold * k);
    p.rot -= 6 * hold * k;
    p.y += (0.6 * Math.abs(Math.sin(e / 70)) + 0.8) * hold * k;
    // The command: eyes wide and blazing, upright, leaning toward the bystander.
    blend(p, fierce, fling * k);
    p.open = lerp(p.open, 1.15, fling * k);
    p.lid = lerp(p.lid, 0.12, fling * k);
    p.gazeX = lerp(p.gazeX, 0.8, fling * k);
    p.rot += 5 * fling * k;
    p.stretch += 0.06 * fling * k;
    // The laugh: head thrown back.
    blend(p, squeeze, laugh * k);
    p.rot -= 12 * laugh * k;
    p.stretch += 0.06 * laugh * k;
    p.y -= (2 + 1.2 * Math.abs(Math.sin(e / 75))) * laugh * k;
    // The cough: doubled over.
    blend(p, squeeze, cough * k);
    p.rot += 8 * cough * k;
    p.y += 2.5 * cough * k;
    p.stretch -= 0.08 * cough * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const on = smoothstep(0, 400, e) * (1 - smoothstep(6_700, 7_100, e));
    const dx = -body.x;
    const dy = -body.y;

    // The shots: medium; close on the face behind the spread hand; a cut to
    // the cape flung wide; wide as the mark flies across to the bystander
    // and it obeys; close again for the laugh and the cough.
    let zoom = 1;
    let camX = 0;
    let camY = -4;
    let tilt = 0;
    if (e >= COVER - 300 && e < FLING + 60) {
      const k = smoothstep(COVER - 300, COVER + 200, e);
      zoom = lerp(1, 1.5, k);
      camX = lerp(0, 6, k);
      camY = lerp(-4, -6, k);
      tilt = -4 * k;
    } else if (e >= FLING + 60 && e < FLING + 300) {
      zoom = 0.84;
      camX = 4;
      camY = -6;
    } else if (e >= FLING + 300 && e < FREE + 250) {
      // Wide enough for the whole flung cape on the left and the bystander on the right.
      zoom = 0.66;
      camX = 22;
      camY = -8;
    } else if (e >= FREE + 250) {
      zoom = 1.08;
      camX = -4;
      camY = -8;
    }
    kit.camera(zoom, camX, camY, tilt);
    // Out of the close-up as a hard cut, under the white frame as the eye ignites.
    if (kit.once('cutOut', cmdQ(FLING + 60))) kit.cut();
    if (kit.once('flingJolt', cmdQ(FLING + 60))) kit.jolt(3);

    // The world dims while the eye burns.
    const dimmed = smoothstep(FLING, FLING + 200, e) * (1 - smoothstep(FREE - 200, FREE + 200, e));
    if (dimmed > 0.01) kit.back('veilDark', 40 - body.x, -body.y, 0, 1.2, 0.7 * dimmed);

    // The cape: hanging, flung wide, then settling.
    const swept = e >= FLING && e < 5_900;
    kit.back(swept ? 'p23CapeSwept' : 'p23CapeRest', 0, 0, 0, 1 + 0.03 * bell(e, FLING, FLING + 60, FLING + 200, FLING + 500), on, swept ? 1 + 0.06 * Math.sin(e / 120) : 1);
    if (kit.once('swish', cmdQ(FLING))) {
      kit.shout('バサッ', -66, -30, -12, 'paper', 1.3, 800);
      kit.spawn({ kind: 'streak', life: 220, x: -56, y: -4, rot0: 70, scale0: 1.2, scale1: 1.5 });
    }

    // The covering hand: up to the eye, spread over it, then flung out at the bystander.
    const eye = kit.body.eyes[1];
    const up = smoothstep(700, COVER, e);
    const throwOut = smoothstep(FLING - 20, FLING + 100, e);
    const lower = smoothstep(FREE, FREE + 400, e);
    if (e < FLING) {
      if (up < 0.85) kit.hand(lerp(24, eye.x + 4, up), lerp(12, eye.y + 6, up));
      else kit.front('p23SplayHand', eye.x + 1.5, eye.y + 3, 14, 1.05 * (0.7 + 0.3 * popOut(span(e, 1_300, 1_500))), on);
    } else {
      const hx = lerp(lerp(eye.x + 8, 42, throwOut), 26, lower);
      const hy = lerp(lerp(eye.y, -8, throwOut), 12, lower);
      // Thrown out at the bystander, palm open and fingers spread: the command.
      if (throwOut > 0.5 && lower < 0.6) kit.front('p23SplayHand', hx, hy, 72 + 4 * Math.sin(e / 140), 1.1, on);
      else kit.hand(hx, hy);
    }
    // The other hand, flinging the cape out wide and holding it.
    const wide = bell(e, FLING - 60, FLING + 60, 5_700, 6_000);
    kit.hand(lerp(-24, -46, wide), lerp(12, -4, wide));
    if (kit.once('chuckle', cmdQ(1_700))) kit.shout('フフフ…', -52, -32, -8, 'fxPurple', 1.15, 1_200);

    // The eye blazes red, with the winged mark in it.
    const blaze = e >= FLING + 60 && e < FREE;
    if (blaze) {
      kit.eyes('fxRed');
      kit.front('p23Sigil', eye.x, eye.y, 0, 0.95 * popOut(span(e, FLING + 60, FLING + 200)), on);
      kit.tint('fxRed', 0.12);
    }
    kit.flash(0.35 * bell(e, FLING + 45, FLING + 60, FLING + 85, FLING + 115));
    if (kit.once('blaze', cmdQ(FLING + 80))) {
      kit.shout('キィィン', 4, -50, 6, 'fxRed', 1.4, 1_100);
      kit.spawn({ kind: 'p23RedRing', life: 700, x: eye.x, y: eye.y, scale0: 0.15, scale1: 2.6 });
    }
    // The mark leaves the eye as a bird of red light and flies straight into the bystander's eye.
    const fly = span(e, SIGIL_FROM, LOCK);
    if (fly > 0 && fly < 1) {
      const fromX = eye.x;
      const fromY = eye.y;
      const toX = PAWN.x + PAWN.s * 10.4 - body.x;
      const toY = PAWN.y - PAWN.s * 2.5 - body.y;
      const f = fly * fly * (3 - 2 * fly);
      const bx = lerp(fromX, toX, f);
      const by = lerp(fromY, toY, f) - 14 * Math.sin(Math.PI * f);
      kit.front('p23SigilBird', bx, by, 0, 1.3 - 0.5 * f, 1);
      if (kit.every(40)) kit.spawn({ kind: 'p23RedSpark', life: 300, x: bx, y: by, vx: -30, vy: 10 * kit.flip(), scale0: 1, scale1: 0.2 });
    }
    if (kit.once('ring2', cmdQ(FLING + 220))) kit.spawn({ kind: 'p23RedRing', life: 650, x: eye.x, y: eye.y, scale0: 0.1, scale1: 2.2 });

    // The bystander: it stiffens under the red rims, hops three times turning round, then wonders why.
    const pawnOn = smoothstep(0, 500, e) * (1 - smoothstep(6_700, 7_100, e));
    if (pawnOn > 0.01) {
      let hop = 0;
      let turn = 1;
      if (e >= 3_500 && e < 4_950) {
        const t = (e - 3_500) / 480;
        const n = Math.floor(t);
        const f = t - n;
        hop = -12 * Math.sin(Math.PI * f);
        // Turned round in the air: facing away on the middle hop.
        turn = Math.cos(Math.PI * (n + f) * (2 / 3));
      }
      const stiff = bell(e, LOCK, LOCK + 80, 3_450, 3_500);
      const px = PAWN.x + dx;
      const py = PAWN.y + dy + hop;
      const sx = Math.abs(turn) < 0.15 ? 0.15 * Math.sign(turn || 1) : turn;
      kit.front('buddy', px, py, 0, PAWN.s * (1 + 0.08 * stiff), pawnOn, sx);
      const rims = bell(e, LOCK, LOCK + 120, FREE - 100, FREE + 120);
      if (rims > 0.01 && Math.abs(turn) > 0.3) kit.front('p23RedRims', px, py, 0, PAWN.s, rims * pawnOn, turn);
      if (kit.once('pawnHit', cmdQ(LOCK))) kit.spawn({ kind: 'p23RedRing', life: 300, x: PAWN.x + dx, y: PAWN.y + dy, scale0: 0.6, scale1: 0.25 });
      if (kit.once('yes', cmdQ(3_250))) kit.shout('はっ!', PAWN.x - 4, -26, 8, 'fxRed', 0.9, 700);
      for (let i = 0; i < 3; i++) {
        if (kit.once(`hop${i}`, cmdQ(3_500 + i * 480 + 200))) kit.letter('ぴょん', PAWN.x - 14 + 8 * i, -30 - 4 * i, 8);
      }
      if (kit.once('huh', cmdQ(FREE + 250)) && kit.emotes.manga) {
        kit.spawn({ kind: 'question', life: 900, x: PAWN.x + 4, y: -6, vy: -10, scale0: 0.5, scale1: 0.7 });
      }
    }

    // The laugh, and the cough at the end of it.
    if (kit.once('laugh', cmdQ(FREE + 200))) kit.shout('ハーッハッハ!', -46, -46, -8, 'fxRed', 1.25, 1_200);
    if (kit.once('cough', cmdQ(6_300))) {
      kit.shout('ゴホッ', -30, -26, -12, 'paper', 1, 700);
      kit.sweat();
    }

    const smirk = bell(e, 1_200, 1_500, FLING + 40, FLING + 100);
    const laugh = bell(e, FREE + 100, FREE + 300, 6_250, 6_400);
    const cough = bell(e, 6_250, 6_330, 6_550, 6_750);
    return {
      mouth:
        laugh > 0.05
          ? [0.55 + 0.25 * Math.abs(Math.sin(e / 75)), 0.6]
          : cough > 0.05
            ? [0.4 * cough, 0]
            : smirk > 0.05
              ? [0.3 * smirk, 0.9]
              : blaze
                ? [0.3, 0.8]
                : null,
      head: null,
    };
  },
};

// ── the smug little grin ────────────────────────────────────────────────────

const SMUG_MS = 6_000;
const smugQ = (ms: number): number => ms / SMUG_MS;
/** The overheard thought hangs up here, to its right. */
const BUBBLE = { x: 40, y: -36 };
const SMUG = 2_000;
const SHOCK = 3_500;

/**
 * The little grin. Two little cone-shaped clips in its hair. A thought bubble pops up beside it, full of somebody
 * else's scribble; it hears it, eyes wide, reading. Then its face goes
 * smug: flat half-lids slid sideways, a small sly grin, a hand to its mouth,
 * blushing, a snicker. A second thought pops up with something alarming in
 * it, and the smugness drops into wide-eyed shock: round eyes, mouth open,
 * lines down its face, a little jump.
 */
const smugGrinToShock: SuperpowerDef = {
  title: 'Smug Grin to Shock',
  costume: { body: 'sailorTop' },
  ms: SMUG_MS,
  pose(p, { e, k }) {
    const read = bell(e, 450, 700, SMUG - 40, SMUG);
    const smug = bell(e, SMUG - 20, SMUG + 100, SHOCK - 40, SHOCK);
    const shock = bell(e, SHOCK, SHOCK + 70, 5_000, 5_400);
    const jump = bell(e, SHOCK, SHOCK + 80, SHOCK + 220, SHOCK + 420);
    // Hearing it: wide, round, eyes up on the bubble, reading along.
    blend(p, wide, read * k);
    p.gazeX = lerp(p.gazeX, 0.55 + 0.25 * Math.sin(e / 180), read * k);
    p.gazeY = lerp(p.gazeY, -0.6, read * k);
    p.rot += 4 * read * k;
    // Smug: flat heavy lids, looking off sideways, head tilted, snickering.
    blend(p, halfLid, smug * k);
    p.lid = lerp(p.lid, 0.58, smug * k);
    p.open = lerp(p.open, 0.72, smug * k);
    p.w = lerp(p.w, 1.15, smug * k);
    p.slant = lerp(p.slant, 6, smug * k);
    p.gazeX = lerp(p.gazeX, -0.85, smug * k);
    p.gazeY = lerp(p.gazeY, 0.15, smug * k);
    p.rot -= 7 * smug * k;
    p.y -= 0.8 * Math.abs(Math.sin(e / 85)) * smug * smoothstep(2_600, 2_800, e) * k;
    p.blush = Math.max(p.blush, 0.75 * smug * k);
    // Shock: huge round eyes, a jump, trembling.
    blend(p, round, shock * k);
    p.gazeX = lerp(p.gazeX, 0, shock * k);
    p.gazeY = lerp(p.gazeY, 0, shock * k);
    p.y -= 7 * jump * k;
    p.stretch += 0.1 * jump * k;
    p.x += 0.5 * Math.sin(e / 18) * shock * (1 - jump) * k;
    p.blush *= 1 - shock * k;
  },
  stage(kit) {
    const { e } = kit;
    // The shots: medium, the overheard thought beside it; a push in on the
    // smug face; a cut back, with a jolt, for the shock.
    const push = smoothstep(SMUG - 100, SMUG + 300, e);
    let zoom = lerp(1, 1.5, push);
    let camX = lerp(12, -2, push);
    let camY = lerp(-14, -2, push);
    let tilt = -3 * push;
    if (e >= SHOCK - 150) {
      zoom = 1.08 - 0.04 * smoothstep(SHOCK, SHOCK + 1_200, e);
      camX = 10;
      camY = -12;
      tilt = 0;
    }
    kit.camera(zoom, camX, camY, tilt);
    if (kit.once('shockJolt', smugQ(SHOCK))) kit.jolt(3);

    // The little cone-shaped clips in its hair, all through.
    const clips = smoothstep(100, 400, e) * (1 - smoothstep(5_500, 5_900, e));
    if (clips > 0.01) kit.front('p23HairCones', 0, 4 * (1 - popOut(span(e, 100, 400))), kit.body.rot, 1, clips);

    // A rosy glow behind the smugness; gloom behind the shock.
    const glow = bell(e, SMUG, SMUG + 200, SHOCK - 200, SHOCK - 60);
    if (glow > 0.01) kit.back('p23SmugGlow', 0, -2, 0, 1, glow);
    const gloom = bell(e, SHOCK, SHOCK + 100, 5_000, 5_400);
    if (gloom > 0.01) kit.back('veilDark', 0, -6, 0, 0.7, 0.8 * gloom);

    // The bubble: the scribble, then the shocking one.
    const pop = span(e, 400, 600);
    const swap = e >= SHOCK - 150;
    const repop = span(e, SHOCK - 150, SHOCK + 20);
    const bubbleOut = smoothstep(4_900, 5_200, e);
    if (pop > 0 && bubbleOut < 1) {
      const size = (swap ? 1.1 * popOut(repop) : 1.1 * popOut(pop)) * (1 - 0.4 * bubbleOut);
      kit.front(swap ? 'p23ThoughtShock' : 'p23Thought', BUBBLE.x, BUBBLE.y + 2 * Math.sin(e / 300), 0, size, 1 - bubbleOut);
    }
    if (kit.once('ping', smugQ(450))) kit.letter('ピコン', 12, -54, 6);

    // The smug face: a hand to its mouth, smug lines, a snort and a snicker.
    const smug = bell(e, SMUG - 20, SMUG + 100, SHOCK - 40, SHOCK);
    if (smug > 0.01) {
      kit.hand(9 + 0.6 * Math.sin(e / 85), 13);
      kit.front('smugLines', -34, -10, 0, 1, smug);
    }
    if (kit.once('heh', smugQ(SMUG + 100))) kit.shout('ふっ', -24, -32, -10, 'paper', 1.3, 900);
    if (kit.once('snicker', smugQ(2_800))) kit.shout('ぷぷっ', 22, -34, 8, 'paper', 1, 800);

    // The shock: lines down its face, hands up at its cheeks, a jolt.
    const shock = bell(e, SHOCK, SHOCK + 70, 5_000, 5_400);
    if (shock > 0.01) {
      kit.front('p23ShockLines', 0, 0, 0, 1, shock);
      kit.hand(-27, 0 - 6 * bell(e, SHOCK, SHOCK + 80, SHOCK + 220, SHOCK + 420));
      kit.hand(27, 0 - 6 * bell(e, SHOCK, SHOCK + 80, SHOCK + 220, SHOCK + 420));
      kit.tint('fxBlue', 0.22 * shock);
    }
    if (kit.once('shock', smugQ(SHOCK))) {
      kit.shout('ガーン', -18, -48, -10, 'fxBlue', 1.5, 1_200);
      kit.spawn({ kind: 'shock', life: 500, x: 0, y: -36, scale0: 1, scale1: 1.4 });
    }

    return {
      mouth: shock > 0.05 ? [0.6 * shock, 0] : smug > 0.05 ? [0.3 * smug, 0.95] : null,
      head: null,
    };
  },
};

// ── the bored psychic ────────────────────────────────────────────────────────

const FLOAT_MS = 7_600;
const floatQ = (ms: number): number => ms / FLOAT_MS;
/** How high it floats. */
const HOVER = 11;
/** The three small problems, in the world. */
const POT = { x: -52, y: GROUND - 13 };
const PLANE_GLANCE = 3_400;
const POT_GLANCE = 1_950;
const BOOK_GLANCE = 4_650;
const LANDED = { x: 50, y: GROUND - 10 };

/**
 * The bored psychic. Two little pins pop up on its head and a pair of
 * green-tinted glasses settle on its face; flat, bored, it floats a little way
 * off the ground. A potted sprout beside it starts to topple: it glances,
 * and the pot rights itself. A paper plane nose-dives toward the ground: it
 * glances, and the plane pulls up and glides away. A book falls from above
 * straight at its head: without looking impressed it glances up, the book
 * stops dead a hand's breadth above it, and floats down to land neatly on
 * the ground. It lets out a long sigh and sinks back down.
 */
const boredTelekineticFloat: SuperpowerDef = {
  title: 'Bored Telekinetic Float',
  costume: { body: 'blazer' },
  ms: FLOAT_MS,
  pose(p, { e, k }) {
    const bored = bell(e, 200, 600, 7_000, 7_300);
    const float = smoothstep(600, 1_400, e) * (1 - smoothstep(6_400, 7_100, e));
    const potLook = bell(e, POT_GLANCE - 200, POT_GLANCE, 2_500, 2_800);
    const planeLook = bell(e, PLANE_GLANCE - 200, PLANE_GLANCE, 3_900, 4_200);
    const bookLook = bell(e, BOOK_GLANCE - 150, BOOK_GLANCE, 5_200, 5_500);
    const sigh = bell(e, 5_700, 5_900, 6_300, 6_600);
    // Flat, heavy-lidded, utterly unimpressed.
    blend(p, halfLid, bored * k);
    p.lid = lerp(p.lid, 0.55, bored * k);
    p.open = lerp(p.open, 0.8, bored * k);
    p.gazeY = lerp(p.gazeY, 0.1, bored * k);
    // Floating, with a slow bob.
    p.y -= (HOVER + 1.4 * Math.sin(e / 420)) * float * k;
    // Glances: only the eyes move.
    p.gazeX = lerp(p.gazeX, -0.9, potLook * k);
    p.gazeY = lerp(p.gazeY, 0.5, potLook * k);
    p.gazeX = lerp(p.gazeX, 0.9, planeLook * k);
    p.gazeY = lerp(p.gazeY, 0.2, planeLook * k);
    p.gazeX = lerp(p.gazeX, 0, bookLook * k);
    p.gazeY = lerp(p.gazeY, -0.9, bookLook * k);
    // The sigh: sagging, eyes nearly shut.
    blend(p, asleep, 0.6 * sigh * k);
    p.stretch -= 0.06 * sigh * k;
    p.y += 2 * sigh * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const on = smoothstep(100, 450, e) * (1 - smoothstep(7_000, 7_400, e));
    const dx = -body.x;
    const dy = -body.y;

    // The pins and the glasses.
    const mid = eyesMid(kit);
    if (on > 0.01) {
      kit.front('p23PsiPins', 0, 6 * (1 - popOut(span(e, 100, 400))), body.rot, 1, on);
      kit.front('p23GreenSpecs', mid.x, mid.y, 0, 1, on);
    }
    if (kit.once('puff', floatQ(150))) kit.spawn({ kind: 'puff', life: 380, x: 0, y: -24, scale0: 0.8, scale1: 1.5 });
    // The shots: wide enough for all three problems round it (the book falls
    // from out of the top of the picture); close on the face for the sigh.
    const sighShot = smoothstep(5_550, 5_900, e) * (1 - smoothstep(6_500, 6_900, e));
    kit.camera(lerp(0.82, 1.35, sighShot), lerp(2, 0, sighShot), lerp(-16, -14, sighShot));
    // A puff of dust as it lifts off, and as it settles back down.
    if (kit.once('lift', floatQ(700))) {
      kit.spawn({ kind: 'dust', life: 600, x: -14, y: 24, vx: -30, scale0: 0.8, scale1: 1.4 });
      kit.spawn({ kind: 'dust', life: 600, x: 14, y: 24, vx: 30, scale0: 0.8, scale1: 1.4 });
    }
    if (kit.once('land', floatQ(7_000))) kit.spawn({ kind: 'dust', life: 500, x: 0, y: 24, scale0: 0.8, scale1: 1.6 });

    // The first problem: a potted sprout topples, and is set right with a glance.
    const potOn = smoothstep(300, 700, e) * (1 - smoothstep(6_900, 7_300, e));
    if (potOn > 0.01) {
      const tip = smoothstep(1_300, 1_850, e) * (1 - smoothstep(POT_GLANCE + 120, POT_GLANCE + 500, e));
      const wobble = e < POT_GLANCE ? 5 * Math.sin(e / 50) * smoothstep(1_500, 1_850, e) : 0;
      const settle = e > POT_GLANCE + 500 ? 4 * Math.sin((e - POT_GLANCE - 500) / 40) * (1 - span(e, POT_GLANCE + 500, POT_GLANCE + 800)) : 0;
      kit.front('pot', POT.x + dx, POT.y + dy, -55 * tip + wobble + settle, 1.3, potOn);
    }
    if (kit.once('wobble', floatQ(1_550))) kit.letter('グラッ', POT.x - 4, -30, -10);
    if (kit.once('fixPot', floatQ(POT_GLANCE + 100))) kit.spawn({ kind: 'p23PsiRing', life: 360, x: POT.x + dx, y: POT.y - 4 + dy, scale0: 1, scale1: 2.8 });

    // The second: a paper plane nose-dives, then pulls up and glides away.
    if (e > 2_700 && e < 4_400) {
      const dive = span(e, 2_700, PLANE_GLANCE);
      const away = span(e, PLANE_GLANCE + 150, 4_400);
      let x = lerp(74, 44, dive);
      let y = lerp(-46, 14, dive * dive);
      let rot = 35 + 20 * dive;
      if (e > PLANE_GLANCE) {
        // Stopped in the air, it turns its nose up and sails off.
        const turn = span(e, PLANE_GLANCE, PLANE_GLANCE + 200);
        rot = lerp(55, -25, turn);
        x = lerp(44, 92, away);
        y = lerp(14, -50, away);
      }
      kit.front('plane', x + dx, y + dy, rot, 1.8, 1 - away * away);
    }
    if (kit.once('fixPlane', floatQ(PLANE_GLANCE + 50))) kit.spawn({ kind: 'p23PsiRing', life: 360, x: 44 + dx, y: 14 + dy, scale0: 1, scale1: 2.8 });

    // The third: a book falls at its head, stops dead above it, and floats down to the ground.
    if (e > 4_250 && e < 7_300) {
      const fall = span(e, 4_250, BOOK_GLANCE);
      const drift = smoothstep(BOOK_GLANCE + 350, 5_600, e);
      const gone = smoothstep(6_900, 7_250, e);
      // Falling in the world; once stopped it hangs over the head, then drifts to the ground.
      const headY = -26 - HOVER - 12;
      let x = 4;
      let y = lerp(-110, headY, fall * fall);
      let rot = 20 * fall;
      x = lerp(x, LANDED.x, drift);
      y = lerp(y, LANDED.y, drift) - 14 * Math.sin(Math.PI * drift);
      rot = lerp(rot, 0, drift);
      const hang = e > BOOK_GLANCE && drift < 0.01 ? 0.8 * Math.sin(e / 60) : 0;
      kit.front('book', x + dx, y + dy + hang, rot, 0.7, 1 - gone);
    }
    if (kit.once('fixBook', floatQ(BOOK_GLANCE + 30))) {
      kit.spawn({ kind: 'p23PsiRing', life: 360, x: 4, y: -26 - 12, scale0: 1.2, scale1: 3 });
      kit.letter('ピタッ', 30, -50, 8);
    }
    if (kit.once('landed', floatQ(5_600))) kit.letter('ポン', LANDED.x, -6, 6);

    // The sigh.
    if (kit.once('sigh', floatQ(5_800))) {
      kit.spawn({ kind: 'reliefSigh', life: 1_000, x: -12, y: 8, vx: -16, vy: -6, scale0: 1, scale1: 1.6 });
      kit.shout('はぁ…', -26, -36, -8, 'paper', 1.2, 1_200);
    }

    const sigh = bell(e, 5_700, 5_900, 6_300, 6_600);
    return { mouth: sigh > 0.05 ? [0.35 * sigh, 0] : null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = {
  fiercePenWriting,
  dramaticCrispBite,
  sugarCubeTowerThinking,
  dramaticDeductionPoint,
  redEyeMindCommand,
  smugGrinToShock,
  boredTelekineticFloat,
};
