/**
 * Superpower pack 03: four sword moves, each with its own trick of breath and footwork.
 * Water and fire follow the blade drawn like old woodblock prints: flat bands
 * of colour, a bold outline, claws of foam and licking tongues of flame.
 *
 * Each entry is a `SuperpowerDef` (see ../superpower-kit.ts); pack-00.ts is
 * the worked example. Names are generic: no show, character or technique
 * names anywhere in this file.
 */
import { asleep, blend, fierce, happy, round, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt } from '../physics';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

// ── shared helpers ──────────────────────────────────────────────────────────

const DEG = 180 / Math.PI;
/** How far a blade sprite reaches from the hand to its point. */
const REACH = 47.6;
const STEP = 2;

/** A path sampled at even steps along its length, so a trail can be laid along it. */
interface Track {
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly rot: Float64Array;
  /** 0..1: how far along the curve's own parameter each sample is. */
  readonly t: Float64Array;
  readonly n: number;
  readonly length: number;
}

function track(curve: (t: number, out: [number, number]) => void): Track {
  const fine = 720;
  const fx = new Float64Array(fine + 1);
  const fy = new Float64Array(fine + 1);
  const along = new Float64Array(fine + 1);
  const p: [number, number] = [0, 0];
  for (let i = 0; i <= fine; i++) {
    curve(i / fine, p);
    fx[i] = p[0];
    fy[i] = p[1];
    if (i > 0) along[i] = (along[i - 1] ?? 0) + Math.hypot(p[0] - (fx[i - 1] ?? 0), p[1] - (fy[i - 1] ?? 0));
  }
  const length = along[fine] ?? 0;
  const n = Math.floor(length / STEP) + 1;
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const rot = new Float64Array(n);
  const t = new Float64Array(n);
  let j = 0;
  for (let k = 0; k < n; k++) {
    const s = k * STEP;
    while (j < fine - 1 && (along[j + 1] ?? 0) < s) j++;
    const a = along[j] ?? 0;
    const b = along[j + 1] ?? a + 1;
    const f = clamp((s - a) / Math.max(1e-6, b - a), 0, 1);
    const x0 = fx[j] ?? 0;
    const y0 = fy[j] ?? 0;
    const x1 = fx[j + 1] ?? x0;
    const y1 = fy[j + 1] ?? y0;
    x[k] = lerp(x0, x1, f);
    y[k] = lerp(y0, y1, f);
    rot[k] = Math.atan2(y1 - y0, x1 - x0) * DEG;
    t[k] = (j + f) / fine;
  }
  return { x, y, rot, t, n, length };
}

/** The sample nearest `s` along a track. */
const sample = (tr: Track, s: number): number => clamp(Math.round(s / STEP), 0, tr.n - 1);

/** Draw a blade from the hand at (hx, hy) to its point at (tx, ty), foreshortened when it points at us. */
function blade(kit: SuperKit, kind: SpriteKind, behind: boolean, hx: number, hy: number, tx: number, ty: number, opacity: number, scale = 1): void {
  if (opacity < 0.01) return;
  const dx = tx - hx;
  const dy = ty - hy;
  const sx = Math.max(0.24, Math.hypot(dx, dy) / (REACH * scale));
  const rot = Math.atan2(dy, dx) * DEG;
  if (behind) kit.back(kind, hx, hy, rot, scale, opacity, sx);
  else kit.front(kind, hx, hy, rot, scale, opacity, sx);
}

/** A point on the body, turned with it. */
const ON = { x: 0, y: 0 };
function onBody(kit: SuperKit, x: number, y: number): typeof ON {
  const a = kit.body.rot / DEG;
  ON.x = x * Math.cos(a) - y * Math.sin(a);
  ON.y = x * Math.sin(a) + y * Math.cos(a);
  return ON;
}

// ── the water slash ─────────────────────────────────────────────────────────

const WS_MS = 8_600;
const WS_SEC = WS_MS / 1_000;
/** A moment of the water slash, given in seconds, as a fraction of the move. */
const ws = (s: number): number => s / WS_SEC;

/**
 * The great boulder, drawn at ROCK_S times its sketch so it stands well over
 * three times the swordsman's height: the middle of its cut, and half its
 * width there. The wave runs at the cut's height.
 */
const ROCK_S = 1.4;
const ROCK_X = 168;
const CUT_Y = 26 - 48 * ROCK_S;
const ROCK_HALF = 46 * ROCK_S;

/** The sweep runs round a flat ellipse in front of the body, then the wave runs out right across the boulder. */
const SW_CX = 12;
const SW_CY = -2;
const SW_RX = 42;
const SW_RY = 12;
const SW_TH0 = Math.PI + 0.3;
const SW_TH1 = 0.75;
const SW_SPLIT = 0.3;
const RUN_X0 = SW_CX + SW_RX * Math.cos(SW_TH1);
const RUN_Y0 = SW_CY + SW_RY * Math.sin(SW_TH1);
const RUN_X1 = RUN_X0 + 1.2 * SW_RX * Math.sin(SW_TH1);
const RUN_Y1 = RUN_Y0 - 1.2 * SW_RY * Math.cos(SW_TH1);
const RUN_END = ROCK_X + ROCK_HALF + 8;
const WAVE = track((t, out) => {
  if (t < SW_SPLIT) {
    const th = lerp(SW_TH0, SW_TH1, t / SW_SPLIT);
    out[0] = SW_CX + SW_RX * Math.cos(th);
    out[1] = SW_CY + SW_RY * Math.sin(th);
    return;
  }
  // A smooth run out of the sweep and level across the boulder's face.
  const u = (t - SW_SPLIT) / (1 - SW_SPLIT);
  const a = (1 - u) ** 3;
  const b = 3 * (1 - u) ** 2 * u;
  const c = 3 * (1 - u) * u * u;
  const d = u ** 3;
  out[0] = a * RUN_X0 + b * RUN_X1 + c * (ROCK_X - ROCK_HALF - 14) + d * RUN_END;
  out[1] = a * RUN_Y0 + b * RUN_Y1 + c * (CUT_Y + 2) + d * (CUT_Y - 3);
});
/** How far along the wave the sweep ends and the run begins. */
const SW_LEN = ((): number => {
  for (let i = 0; i < WAVE.n; i++) if ((WAVE.t[i] ?? 0) >= SW_SPLIT) return i * STEP;
  return WAVE.length;
})();
/** The wave grows as it goes. */
const waveSize = (s: number): number => 0.7 + 1.65 * smoothstep(SW_LEN * 0.5, WAVE.length * 0.8, s);

// The beats, in seconds.
const WS_CLOSE = ws(1.45);
const WS_IN0 = ws(1.55);
const WS_IN1 = ws(2.85);
const WS_OPEN = ws(3.08);
const WS_WIDE = ws(3.4);
const WS_SW0 = ws(3.64);
const WS_SW1 = ws(3.8);
const WS_RUN = ws(4.45);
const WS_TAIL0 = ws(4.5);
const WS_TAIL1 = ws(5.05);
const WS_SEAM = ws(5.15);
const WS_SLIDE0 = ws(5.45);
const WS_SLIDE1 = ws(6.05);
const WS_MED = ws(6.75);
const WS_DRIP = ws(7.0);
const WS_SHAKE0 = ws(7.55);
const WS_SHAKE1 = ws(8.1);

/** Where the head of the wave has got to. */
function waveHead(q: number): number {
  if (q < WS_SW0) return 0;
  if (q < WS_SW1) return SW_LEN * ((q - WS_SW0) / (WS_SW1 - WS_SW0)) ** 1.3;
  const u = clamp((q - WS_SW1) / (WS_RUN - WS_SW1), 0, 1);
  return SW_LEN + (WAVE.length - SW_LEN) * (1 - (1 - u) ** 1.7);
}
/** Where its tail has got to: it follows the head at a distance, then dissolves forward into drops. */
const waveTail = (q: number, head: number): number =>
  Math.max(head - 200, head > SW_LEN ? SW_LEN * smoothstep(WS_SW1, WS_SW1 + ws(0.2), q) : 0, WAVE.length * smoothstep(WS_TAIL0, WS_TAIL1, q));

/** The top of the boulder after the cut: it slides off along the cut and slumps over the side. */
const TOP = { x: 0, y: 0, rot: 0 };
function rockTop(q: number): typeof TOP {
  const u = clamp((q - WS_SLIDE0) / (WS_SLIDE1 - WS_SLIDE0), 0, 1);
  const tip = smoothstep(0.55, 1, u) ** 1.6;
  TOP.x = ROCK_X + 58.8 * ROCK_S * u * u;
  TOP.y = CUT_Y + 13.8 * ROCK_S * tip;
  TOP.rot = 48 * tip;
  if (q > WS_SLIDE1) {
    // It lands with a jar and rocks once.
    const t = (q - WS_SLIDE1) * WS_SEC;
    TOP.rot += 3.2 * Math.exp(-7 * t) * Math.sin(2 * Math.PI * 3 * t) * -1;
  }
  return TOP;
}

// Reused every frame for laying the wave.
const LAY = new Float64Array(40);

/**
 * The flowing water slash. A tiny swordsman faces a boulder more than twice
 * its height. It draws the black blade and sets it low behind, breathes in
 * with a long hiss while water coils along the steel, lets the breath out in
 * a white puff and opens its eyes. Then one flat sweep: a woodblock wave
 * pours off the blade and races right across the boulder's face, rearing into
 * a clawed curl. Silence; a white line; the whole top slides off along the cut
 * and slumps to the ground. The spray rains down, a few drops land on its
 * head, and it shakes itself dry like a puppy.
 */
const waveCrestBladeSlash: SuperpowerDef = {
  title: 'Wave-Crest Blade Slash',
  costume: { body: 'checkHaori' },
  ms: WS_MS,
  pose(p, { q, e, k }) {
    const set = smoothstep(ws(0.3), ws(0.9), q) * (1 - smoothstep(ws(6.5), ws(7.0), q));
    const breath = bell(q, WS_IN0, ws(2.3), WS_IN1 - ws(0.05), WS_IN1 + ws(0.15));
    const focus = bell(q, WS_IN0, ws(1.8), ws(2.95), WS_OPEN);
    const snap = bell(q, WS_OPEN - ws(0.02), WS_OPEN + ws(0.04), WS_OPEN + ws(0.18), WS_OPEN + ws(0.4));
    const lunge = smoothstep(WS_SW0, WS_SW1, q) * (1 - smoothstep(ws(6.5), ws(7.0), q));
    const follow = q >= WS_SW1 ? springAt((q - WS_SW1) * WS_SEC, 1.8, 4.5) : 1;
    const hop = bell(q, WS_SW0, ws(3.72), ws(3.8), ws(4.0));
    const smear = bell(q, WS_SW0, ws(3.69), ws(3.75), ws(3.86));
    const startle = bell(q, WS_SLIDE1, WS_SLIDE1 + ws(0.06), WS_SLIDE1 + ws(0.14), WS_SLIDE1 + ws(0.4));
    const drip = bell(q, WS_DRIP + ws(0.25), WS_DRIP + ws(0.33), WS_SHAKE0 - ws(0.05), WS_SHAKE0);
    const shake = bell(q, WS_SHAKE0, WS_SHAKE0 + ws(0.06), WS_SHAKE1 - ws(0.08), WS_SHAKE1);
    const glad = smoothstep(WS_SHAKE1 - ws(0.05), WS_SHAKE1 + ws(0.15), q);

    // Set low and coiled back, eyes on the boulder.
    blend(p, fierce, set * (1 - focus) * (1 - drip) * (1 - shake) * (1 - glad) * k);
    p.gazeX = lerp(p.gazeX, 0.8, set * (1 - focus) * k);
    p.gazeY = lerp(p.gazeY, 0.05, set * k);
    p.x += lerp(-3, 7, lunge) * set * k;
    p.y += 2.4 * set * (1 - lunge) * k;
    p.pear += 0.08 * set * (1 - lunge) * k;
    p.rot += (lerp(-9, 5, lunge) + 10 * lunge * follow) * set * k;
    // The breath: it swells and screws its eyes up in concentration, then they snap open.
    p.stretch += 0.08 * breath * k;
    p.y -= 2 * breath * k;
    blend(p, squeeze, 0.75 * focus * k);
    blend(p, wide, 0.6 * snap * k);
    // The sweep: a hop, smeared wide along the cut.
    p.y -= 9 * hop * k;
    p.stretch -= 0.14 * smear * k;
    // The top crashes down: a startled little hop.
    p.y -= 6 * startle * k;
    blend(p, round, startle * k);
    // Drops on its head, then a dog's shake, then pleased with itself.
    blend(p, round, drip * k);
    p.gazeX = lerp(p.gazeX, 0, drip * k);
    p.gazeY = lerp(p.gazeY, -0.9, drip * k);
    blend(p, squeeze, shake * k);
    p.x += 3 * Math.sin(e / 15) * shake * k;
    p.rot += 9 * Math.sin(e / 15) * shake * k;
    blend(p, happy, glad * k);
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const ground = 26 - bodyY;

    // The shots: wide on the boulder, a cut to close on the breath, a glide back to medium for the sweep,
    // pulled out after the wave as it runs, a slow pan for the slide, medium for the joke, home.
    if (q < WS_CLOSE) {
      // A slow pull back from the swordsman to take in the boulder.
      const open = smoothstep(0, WS_CLOSE - ws(0.2), q);
      kit.camera(Math.exp(lerp(0, Math.log(0.44), open)), lerp(0, 104, open));
    }
    else if (q < WS_WIDE) kit.camera(lerp(1.35, 1.45, smoothstep(WS_CLOSE, WS_WIDE, q)), -12);
    else if (q < WS_MED) {
      const out = smoothstep(WS_SW1 - ws(0.05), WS_SW1 + ws(0.65), q);
      const pan = smoothstep(WS_SEAM, WS_SLIDE1, q);
      kit.camera(Math.exp(lerp(lerp(Math.log(0.85), Math.log(0.44), out), Math.log(0.42), pan)), lerp(lerp(34, 106, out), 140, pan));
    } else {
      const home = smoothstep(ws(7.6), ws(8.15), q);
      kit.camera(lerp(0.56, 1, home), lerp(76, 0, home));
    }
    if (kit.once('closeCut', WS_CLOSE)) kit.cut();
    kit.shake(0.5 * bell(q, WS_IN0 + ws(0.4), WS_IN1 - ws(0.2), WS_IN1, WS_OPEN));

    // The boulder, standing to the right, until the top slides off a beat after the cut.
    // At the end the stump sinks back into itself, shrinking onto its base, so it never fades through a grey ghost.
    const rockGo = smoothstep(ws(7.9), ws(8.28), q);
    const rock = smoothstep(0, ws(0.25), q) * (1 - smoothstep(ws(8.2), ws(8.3), q)) * (q > WS_WIDE ? smoothstep(WS_WIDE, WS_WIDE + ws(0.2), q) : 1);
    const rx = ROCK_X - bodyX;
    const ry = CUT_Y - bodyY;
    if (q > WS_CLOSE && q < WS_WIDE) {
      // Off the frame while the camera is close: nothing is drawn out over the page.
    } else if (q < WS_SEAM + ws(0.12)) kit.back('p03Rock', rx, ry, 0, ROCK_S, rock);
    else {
      const top = rockTop(q);
      const s = 1 - 0.9 * rockGo;
      kit.back('p03RockBase', rx, 26 - 48 * ROCK_S * s - bodyY, 0, ROCK_S * s, rock);
      // The top lies where it fell; it shrinks away as the closer shot comes in.
      const topGo = smoothstep(ws(6.55), ws(6.9), q);
      if (topGo < 0.99) kit.back('p03RockTop', top.x - bodyX, top.y - bodyY + 20 * topGo, top.rot, ROCK_S * (1 - 0.7 * topGo), rock * (1 - topGo));
    }

    // The blade: drawn and set low behind on the left, swept round the front, held out after.
    const head = waveHead(q);
    let hx: number;
    let hy: number;
    let tx: number;
    let ty: number;
    if (q < WS_SW0) {
      const draw = smoothstep(ws(0.2), ws(0.85), q);
      const tremble = 0.5 * Math.sin(e / 24) * bell(q, WS_IN0, ws(2.2), WS_IN1, WS_OPEN);
      hx = lerp(16, -14, draw);
      hy = lerp(4, 13, draw) + tremble;
      tx = lerp(44, -58, draw);
      ty = lerp(-26, 21, draw) + tremble;
    } else if (q < WS_SW1) {
      const i = sample(WAVE, head);
      const th = lerp(SW_TH0, SW_TH1, (WAVE.t[i] ?? 0) / SW_SPLIT);
      hx = SW_CX - bodyX + 20 * Math.cos(th);
      hy = 8 + 7 * Math.sin(th);
      tx = (WAVE.x[i] ?? 0) - bodyX;
      ty = (WAVE.y[i] ?? 0) - bodyY;
    } else {
      // Held out in the follow-through, then lowered and put away.
      const reach = smoothstep(WS_SW1, WS_SW1 + ws(0.1), q);
      const lower = smoothstep(ws(6.4), ws(6.9), q);
      hx = lerp(lerp(SW_CX - bodyX + 20 * Math.cos(SW_TH1), 22, reach), 18, lower);
      hy = lerp(lerp(8 + 7 * Math.sin(SW_TH1), 3, reach), 11, lower);
      tx = lerp(lerp(RUN_X0 - bodyX, 70, reach), 58, lower);
      ty = lerp(lerp(RUN_Y0 - bodyY, -4, reach), 24, lower);
    }
    const held = smoothstep(ws(0.05), ws(0.3), q) * (1 - smoothstep(WS_SHAKE0 - ws(0.15), WS_SHAKE0, q));
    const tucked = q > WS_SW0 && q < WS_SW1 && (WAVE.y[sample(WAVE, head)] ?? 0) < SW_CY - 1;
    blade(kit, 'p03Blade', tucked, hx, hy, tx, ty, held);
    if (held > 0.3) {
      const a = Math.atan2(ty - hy, tx - hx);
      kit.hand(hx, hy);
      kit.hand(hx - 6 * Math.cos(a), hy - 6 * Math.sin(a));
    }

    // The breath: a long hiss in while water coils along the steel; a white puff out; the eyes open.
    const coil = smoothstep(WS_IN0 + ws(0.2), WS_IN1, q) * (1 - smoothstep(WS_SW0, WS_SW0 + ws(0.05), q));
    if (coil > 0.01) {
      const rot = Math.atan2(ty - hy, tx - hx) * DEG;
      const sx = (Math.hypot(tx - hx, ty - hy) / REACH) * coil;
      kit.front('p03BladeWater', hx, hy + 0.6 * Math.sin(e / 70), rot, 1, Math.min(1, coil * 2), Math.max(0.05, sx));
    }
    if (kit.once('inhale', WS_IN0 + ws(0.05))) kit.shout('ヒュウウウ…', -18, -30, -6, 'fxCyan', 0.95, 1_900);
    if (q > WS_IN0 + ws(0.3) && q < WS_IN1 && kit.every(170)) {
      const f = 0.3 + 0.7 * kit.random();
      kit.spawn({ kind: 'waterDrop', life: 650, x: lerp(hx, tx, f), y: lerp(hy, ty, f) - 3, vy: -16, wobble: 3, wobbleRate: 4, scale0: 0.6, scale1: 0.9 });
    }
    if (kit.once('exhale', WS_IN1)) {
      kit.spawn({ kind: 'puff', life: 900, x: 5, y: 12, vx: 20, vy: -4, drag: 2, scale0: 0.9, scale1: 2.2 });
      kit.spawn({ kind: 'puff', life: 750, x: 2, y: 13, vx: 12, vy: 3, drag: 2, scale0: 0.7, scale1: 1.6 });
    }
    if (kit.once('glint', WS_OPEN)) {
      const eye = kit.body.eyes[1];
      kit.spawn({ kind: 'glint', life: 420, x: eye.x + 4, y: eye.y - 7, scale0: 1.8, scale1: 0.4, spin: 160 });
    }
    // The held beat: one drop gathers at the point and falls.
    if (kit.once('bead', ws(3.25))) kit.spawn({ kind: 'waterDrop', life: 700, x: tx, y: ty, vy: 10, gravity: 260, floor: ground, bounce: 0.2, scale0: 0.9, scale1: 0.9 });

    // The sweep: a white arc for a frame or two, a yell and a crack of the blade.
    const arc = bell(q, ws(3.68), ws(3.72), ws(3.84), ws(3.98));
    if (arc > 0.01) kit.front('p03SweepArc', SW_CX - bodyX, SW_CY - bodyY, 0, 1.08, arc);
    if (kit.once('cut', WS_SW1)) {
      kit.jolt(3);
      kit.shout('ザンッ', 8, -46, -10, 'fxBlue', 1.9, 1_500);
    }

    // The wave, laid along its path from the tail up to the head, near end over far.
    const tail = waveTail(q, head);
    const water = 1 - smoothstep(WS_TAIL1 - ws(0.05), WS_TAIL1 + ws(0.05), q);
    let n = 0;
    if (water > 0.01 && head > 4) {
      let s = head - 9 * waveSize(head);
      while (s > tail && n < LAY.length) {
        LAY[n++] = s;
        s -= 14 * waveSize(s);
      }
      for (let j = n - 1; j >= 0; j--) {
        const sj = LAY[j] ?? 0;
        const at = sample(WAVE, sj);
        const x = (WAVE.x[at] ?? 0) - bodyX;
        const y = (WAVE.y[at] ?? 0) + 0.9 * Math.sin(e / 85 + j) - bodyY;
        const size = waveSize(sj) * clamp((sj - tail) / 24, 0.25, 1);
        const kind = j % 2 === 0 ? 'p03Wave' : 'p03WaveB';
        if (sj < SW_LEN && (WAVE.y[at] ?? 0) < SW_CY - 1) kit.back(kind, x, y, WAVE.rot[at] ?? 0, size, water);
        else kit.front(kind, x, y, WAVE.rot[at] ?? 0, size, water);
      }
    }
    // The crest rides the head, and breaks into spray at the far end.
    const crest = smoothstep(SW_LEN * 0.55, SW_LEN, head) * (1 - smoothstep(WS_RUN + ws(0.06), WS_RUN + ws(0.3), q));
    if (crest > 0.01) {
      const at = sample(WAVE, head);
      const rear = 1 + 0.25 * smoothstep(WS_RUN - ws(0.1), WS_RUN + ws(0.1), q);
      kit.front('p03Crest', (WAVE.x[at] ?? 0) - bodyX, (WAVE.y[at] ?? 0) - bodyY, WAVE.rot[at] ?? 0, waveSize(head) * 1.1 * rear * crest);
    }
    const headX = WAVE.x[sample(WAVE, head)] ?? 0;
    if (headX > ROCK_X - ROCK_HALF && kit.once('splash', WS_SW1)) {
      kit.jolt(2);
      kit.spawn({ kind: 'p03Spray', life: 300, x: ROCK_X - ROCK_HALF - bodyX, y: CUT_Y - 14 - bodyY, vy: -16, scale0: 1.6, scale1: 2.8 });
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'foamFleck', life: 700, x: ROCK_X - ROCK_HALF - bodyX, y: CUT_Y - 16 - bodyY, vx: -20 + 60 * kit.random(), vy: -130 - 80 * kit.random(), gravity: 420, floor: ground, bounce: 0.2, scale0: 1.5, scale1: 0.3, spin: 300 * kit.flip() });
      }
    }
    if (kit.once('break', WS_RUN + ws(0.04))) {
      kit.spawn({ kind: 'p03Spray', life: 380, x: RUN_END - bodyX, y: CUT_Y - 30 - bodyY, vy: -20, scale0: 2.4, scale1: 4 });
      for (let i = 0; i < 8; i++) {
        kit.spawn({ kind: i % 2 ? 'foamFleck' : 'waterDrop', life: 1_100, x: RUN_END - 10 - bodyX, y: CUT_Y - 20 - bodyY, vx: -60 + 120 * kit.random(), vy: -120 - 100 * kit.random(), gravity: 420, floor: ground, bounce: 0.2, scale0: 2.2, scale1: 0.5, spin: 300 * kit.flip() });
      }
    }
    // The band lets go from the back forward and falls as rain, darkening the ground.
    if (q > WS_TAIL0 && q < WS_TAIL1 + ws(0.05) && kit.every(55)) {
      const at = sample(WAVE, tail + 10);
      kit.spawn({ kind: 'waterDrop', life: 800, x: (WAVE.x[at] ?? 0) - bodyX + 6 * kit.flip(), y: (WAVE.y[at] ?? 0) - bodyY, vx: 20 * kit.random(), vy: -30 * kit.random(), gravity: 460, floor: ground, bounce: 0.25, scale0: 1.6, scale1: 1.4 });
    }
    const wet = smoothstep(WS_TAIL0, WS_TAIL1, q) * (1 - smoothstep(ws(7.9), ws(8.3), q));
    if (wet > 0.01) kit.back('p03Puddle', ROCK_X - 20 - bodyX, ground + 0.6, 0, 1.15, wet);

    // Silence, then the cut shows: a white line straight through.
    const seam = bell(q, WS_SEAM, WS_SEAM + ws(0.05), WS_SEAM + ws(0.22), WS_SEAM + ws(0.4));
    if (seam > 0.01) kit.front('p03Seam', rx, ry, 0, ROCK_S, seam);
    if (kit.once('ping', WS_SEAM)) {
      kit.shout('ピシッ', rx - 40, ry - 30, -8, 'paper', 1.3, 900);
      kit.spawn({ kind: 'glint', life: 380, x: rx + ROCK_HALF, y: ry, scale0: 2.4, scale1: 0.4, spin: 200 });
    }
    // The top slides, grinding, then slumps over the side and lands.
    if (q > WS_SLIDE0 && q < WS_SLIDE1 && kit.every(90)) {
      kit.spawn({ kind: 'pebble', life: 1_300, x: rx + ROCK_HALF - 4, y: ry, vx: 30 + 30 * kit.random(), vy: -40 * kit.random(), gravity: 520, floor: ground, bounce: 0.35, spin: 300 * kit.flip(), scale0: 1.3, scale1: 1.2 });
    }
    if (kit.once('grind', WS_SLIDE0 + ws(0.1))) kit.shout('ズズズ…', rx - 30, ry - 58, -6, 'paper', 1.3, 900);
    if (kit.once('land', WS_SLIDE1)) {
      kit.jolt(9);
      kit.shout('ズズンッ!!', rx + 50, ry - 100, 8, 'paper', 2.1, 1_300);
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'dust', life: 1_200, x: rx + 90 + 90 * kit.random(), y: ground - 4, vx: -50 + 100 * kit.random(), vy: -30 - 40 * kit.random(), drag: 2.5, scale0: 3.4, scale1: 6 });
      }
      for (let i = 0; i < 8; i++) {
        kit.spawn({ kind: 'pebble', life: 1_500, x: rx + 110 + 60 * kit.random(), y: ground - 6, vx: -120 + 240 * kit.random(), vy: -120 - 120 * kit.random(), gravity: 600, floor: ground, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.5 + kit.random(), scale1: 1.4 });
      }
    }

    // The spray rains down; a few drops land on its head; it shakes itself dry.
    if (kit.once('drip', WS_DRIP)) {
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'waterDrop', life: 480 + 60 * i, x: -9 + 9 * i, y: -64 - 10 * i, vy: 60, gravity: 380, scale0: 1.4, scale1: 1.4 });
    }
    if (kit.once('plip', WS_DRIP + ws(0.3))) kit.letter('ポタッ', 24, -40, 8);
    if (q > WS_SHAKE0 && q < ws(7.9) && kit.every(55)) {
      const side = kit.flip();
      kit.spawn({ kind: 'waterDrop', life: 450, x: 22 * side, y: -10 + 16 * kit.random(), vx: (80 + 60 * kit.random()) * side, vy: -60 - 50 * kit.random(), gravity: 420, floor: ground, bounce: 0.2, scale0: 1.1, scale1: 1, rot0: 70 * side });
    }
    if (kit.once('brr', WS_SHAKE0 + ws(0.05))) kit.letter('ブルルッ', -32, -40, -8);

    return {
      mouth:
        q > WS_SW0 && q < ws(4.05)
          ? [0.7, 0.2]
          : q > WS_IN1 && q < WS_IN1 + ws(0.25)
            ? [0.45, 0]
            : q > WS_IN0 && q < WS_IN1
              ? [0.2, 0]
              : null,
      head: null,
    };
  },
};


// ── the thunder dash ────────────────────────────────────────────────────────

const TD_MS = 8_200;
const TD_SEC = TD_MS / 1_000;
/** A moment of the thunder dash, given in seconds, as a fraction of the move. */
const td = (s: number): number => s / TD_SEC;

/**
 * Measured from where it crouches: the post, and the spot past it where the
 * dash stops. The dash is too fast for the body to travel, so it never does:
 * at the instant it arrives, everything else is moved back by the distance
 * and the camera with it, which on screen is the same thing.
 */
const TD_POST = 100;
const TD_STOP = 188;
const TD_BOLT_Y = -12;

const TD_CROUCH0 = td(0.7);
const TD_CROUCH1 = td(1.4);
const TD_MEDIUM = td(1.6);
const TD_HISS = td(1.75);
const TD_INSERT0 = td(2.55);
const TD_INSERT1 = td(2.95);
const TD_WIDE = td(3.05);
const TD_GO = td(3.55);
const TD_ARRIVE = td(3.62);
const TD_TWIRL0 = td(4.15);
const TD_TWIRL1 = td(4.32);
const TD_PUSH0 = td(3.95);
const TD_HOME = td(4.85);
const TD_AFTER = td(5.05);
const TD_SLICE = td(5.25);
const TD_POP = td(6.1);
const TD_BACK = td(7.6);

/** The sheathed sword: the scabbard's mouth at (mx, my), the blade drawn `drawn` units out of it. */
/** The sword worn at the belt is drawn this big: long enough to stick out behind the body. */
const SW_S = 1.1;
function sheathed(kit: SuperKit, mx: number, my: number, rot: number, drawn: number, opacity: number): void {
  const a = rot / DEG;
  const reach = 7.6 * SW_S + drawn;
  kit.front('boltBlade', mx + reach * Math.cos(a), my + reach * Math.sin(a), rot, SW_S, opacity, -1);
  kit.front('scabbard', mx, my, rot, SW_S, opacity);
}

/** A point given on the body (before it leans), turned with it: kept for the sword at its hip. */
const HIP = { x: 0, y: 0 };
function hip(kit: SuperKit, x: number, y: number): typeof HIP {
  const p = onBody(kit, x, y);
  HIP.x = p.x;
  HIP.y = p.y;
  return HIP;
}

/** The top of the post after the cut: it slips down along the cut, then falls over and lies there. */
const POST_FALL = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
function postTop(q: number, x0: number): typeof POST_FALL {
  const t = (q - TD_SLICE) * TD_SEC;
  const slip = clamp(t / 0.2, 0, 1) ** 2;
  if (t < 0.2) {
    POST_FALL.x = x0 + 9 * slip;
    POST_FALL.y = -24 + 4.5 * slip;
    POST_FALL.rot = 6 * slip;
    POST_FALL.resting = false;
    POST_FALL.bounces = 0;
    return POST_FALL;
  }
  tossAt(t - 0.2, { x: x0 + 9, y: -19.5, vx: 46, vy: 10, gravity: 700, floor: 14, bounce: 0.28, grip: 0.45, spin: 250 }, POST_FALL);
  POST_FALL.rot = Math.min(92, 6 + POST_FALL.rot);
  return POST_FALL;
}

/**
 * The lightning dash, asleep. It nods off standing, a bubble swelling at
 * its nose, and still asleep it sinks into a deep crouch, leaning far
 * forward, one hand on the scabbard at its hip and the other open over the
 * hilt. It hisses a long breath and lightning crawls round its feet; the
 * hand over the hilt twitches. A wide, still beat with the post far off.
 * Then a white frame, a boom, and it is simply on the far side: a straight
 * jagged bolt of yellow lightning lies across the whole ground where it ran,
 * the ground scorched along it and cratered where it pushed off. It twirls
 * the blade and slides it home, click. A beat later the post behind it falls
 * in two. The bubble pops, it wakes, looks round, and has no idea.
 */
const sleepwalkLightningDash: SuperpowerDef = {
  title: 'Sleepwalk Lightning Dash',
  costume: { head: 'nightcap', face: 'sleepMask' },
  ms: TD_MS,
  pose(p, { q, e, k }) {
    const doze = smoothstep(0, td(0.35), q);
    const wake = smoothstep(TD_POP, TD_POP + td(0.06), q);
    const sleeping = doze * (1 - wake);
    const crouchA = smoothstep(TD_CROUCH0, TD_CROUCH1, q) * (q < TD_ARRIVE ? 1 : 0);
    const arrived = q >= TD_ARRIVE ? 1 : 0;
    const crouchB = arrived * (1 - smoothstep(td(4.25), td(4.9), q));
    const charge = bell(q, TD_HISS, td(2.1), TD_GO - td(0.02), TD_GO);
    const tall = arrived * smoothstep(td(4.3), td(4.9), q) * (1 - wake);
    // Asleep the whole way, head lolling until it sinks into the crouch.
    blend(p, asleep, sleeping * k);
    p.rot += 7 * Math.sin(e / 330) * doze * (1 - crouchA) * (1 - arrived) * k;
    // The crouch: low, squashed, leaning far forward, trembling with the charge.
    const low = Math.max(crouchA, crouchB);
    p.y += 6 * low * k;
    p.stretch -= 0.14 * low * k;
    p.pear += 0.14 * low * k;
    p.rot += (26 * crouchA + 16 * crouchB) * k;
    p.x += (0.3 + 1.1 * smoothstep(TD_HISS, TD_WIDE, q)) * Math.sin(e / 13) * charge * (q < TD_WIDE ? 1 : 0.25) * k;
    // Arrived: it skids a little past, then rises tall and cool, still asleep.
    if (arrived) {
      const t = (q - TD_ARRIVE) * TD_SEC;
      p.x += 9 * Math.sin(Math.min(Math.PI, t * 9)) * Math.exp(-3 * t) * k;
    }
    p.rot -= 4 * tall * k;
    p.stretch += 0.04 * tall * k;
    // Awake: a start, a look back at the post, a look round.
    blend(p, round, wake * (1 - smoothstep(td(7.5), td(7.9), q)) * k);
    p.y -= 8 * bell(q, TD_POP, TD_POP + td(0.05), TD_POP + td(0.1), TD_POP + td(0.3)) * k;
    const lookBack = bell(q, td(6.45), td(6.55), td(6.95), td(7.05));
    const lookUp = bell(q, td(7.05), td(7.15), td(7.5), td(7.65));
    p.gazeX = lerp(p.gazeX, -1, lookBack * k);
    p.gazeY = lerp(p.gazeY, -0.6, lookUp * k);
    p.rot -= 6 * lookBack * k;
    p.blush *= 1 - charge * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const shift = q >= TD_ARRIVE ? TD_STOP : 0;
    /** Where a spot on the ground, measured from the crouch, is drawn now. */
    const wx = (x: number): number => x - shift - bodyX;
    const ground = 26 - bodyY;
    const charge = bell(q, TD_HISS, td(2.1), TD_GO - td(0.02), TD_GO);
    const gone = q >= TD_GO && q < TD_ARRIVE;
    const awake = q >= TD_POP;

    // The sword at its hip, and the hands: worked out first, the camera needs the one over the hilt.
    // Worn at the belt along the bottom of the body: hilt forward, the scabbard sticking out behind; level in the crouch.
    const lean = kit.body.rot;
    const mouth = hip(kit, 17, 11);
    const mx = mouth.x;
    const my = mouth.y;
    const rot = 0.6 * lean - 16;
    const a = rot / DEG;
    const gx = mx + 13 * Math.cos(a) + 9 * Math.sin(a);
    const gy = my + 13 * Math.sin(a) - 9 * Math.cos(a);

    // The shots: close on the sleeper, medium on the crouch with an insert on the hand,
    // then wide and still; the dash; close on the click; back out to see the post fall.
    // The cut to the wide shot comes straight off the insert; the cut at the boom is invisible, since the
    // world and the camera shift together; the push in on the click is slow, zoom and pan on one curve.
    let zoom = 1;
    let cx = 0;
    if (q < TD_MEDIUM) {
      zoom = lerp(1.2, 1.28, q / TD_MEDIUM);
      cx = -12;
    } else if (q < TD_INSERT0) {
      zoom = lerp(0.95, 1.05, smoothstep(TD_MEDIUM, TD_INSERT0, q));
      cx = 4;
    } else if (q < TD_INSERT1) {
      zoom = 1.5;
      cx = 0.6 * gx + bodyX;
    } else if (q < TD_PUSH0) {
      zoom = 0.4;
      cx = 94 - shift;
    } else if (q < TD_AFTER) {
      const push = smoothstep(TD_PUSH0, TD_HOME, q);
      zoom = Math.exp(lerp(Math.log(0.4), Math.log(0.92), push));
      cx = lerp(94 - TD_STOP, 6, push);
    } else if (q < td(6.0)) {
      zoom = 0.62;
      cx = -46;
    } else {
      const home = smoothstep(TD_BACK - td(0.2), td(7.85), q);
      zoom = lerp(0.76, 1, home);
      cx = lerp(-30, 0, home);
    }
    kit.camera(zoom, cx);
    if (kit.once('wideCut', TD_INSERT1)) kit.cut();
    if (kit.once('arriveCut', TD_ARRIVE)) kit.cut();
    kit.shake(1.3 * charge * (q < TD_WIDE ? smoothstep(TD_HISS, TD_WIDE, q) : 0));
    // The world far off is drawn only while the camera is out wide enough to hold it: it comes in on the
    // cut, fades as the camera pushes in on the click, and back as it pulls out again.
    const wideOpen = (q >= TD_INSERT1 ? 1 : 0) * (1 - smoothstep(td(4.68), td(4.8), q) * (1 - smoothstep(TD_AFTER, TD_AFTER + td(0.2), q)));
    /** Everything worn or held leaves at the end: shrinking and fading together. */
    const away = 1 - smoothstep(td(7.6), td(7.95), q);
    // The ground: scorched along the dash and cratered where it pushed off, for the rest of the move.
    const marks = (q >= TD_GO ? 1 : 0) * (1 - smoothstep(td(7.55), td(7.9), q)) * wideOpen;
    if (marks > 0.01) {
      kit.back('p03Scorch', wx(4), ground, 0, 1, marks, (TD_STOP - 14) / 100);
      kit.back('p03Crater', wx(0), ground, 0, 1.2, marks);
    }

    // The post, far off: whole until the cut shows a beat after the click.
    // At the end the pieces shrink away into the ground as they fade, so they never turn to grey ghosts.
    const postGo = smoothstep(td(7.5), td(7.9), q);
    const post = (1 - smoothstep(td(7.7), td(7.9), q)) * wideOpen;
    if (post > 0.01) {
      const ps = 1 - 0.8 * postGo;
      if (q < TD_SLICE) kit.back('p03Post', wx(TD_POST), ground, 0, ps, post);
      else {
        const top = postTop(q, TD_POST);
        kit.back('p03PostBase', wx(TD_POST), ground, 0, ps, post);
        kit.back('p03PostTop', wx(TD_POST + (top.x - TD_POST) * ps), ground + (top.y - 26) * ps, top.rot, ps, post);
        if (top.bounces > 0 && kit.once('flop', TD_SLICE)) {
          kit.jolt(2);
          for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 700, x: wx(top.x + 10 + 10 * i), y: ground - 3, vx: -20 + 40 * kit.random(), vy: -16, drag: 2, scale0: 1.4, scale1: 2.6 });
        }
      }
    }

    // Its coat: it hangs while it sleeps, lifts in the charge, streams back from the dash and swings forward again.
    const coat = smoothstep(td(0.05), td(0.3), q) * (gone ? 0 : 1) * away;
    if (coat > 0.01) {
      const swing = q >= TD_ARRIVE ? -18 * springAt((q - TD_ARRIVE) * TD_SEC, 1.6, 3.2) : 0;
      const lift = 4 * charge * Math.sin(e / 45);
      const c = onBody(kit, 0, 0);
      kit.back('p03CoatGold', c.x, c.y, lean + swing + lift, 0.4 + 0.6 * away, coat, 1 + 0.06 * charge);
    }

    // The nose bubble swells and shrinks with each breath, until it pops.
    if (q > td(0.2) && q < TD_POP && !gone) {
      const swell = q > TD_POP - td(0.3) ? 1.4 + 3 * smoothstep(TD_POP - td(0.3), TD_POP, q) : 0.7 + 0.5 * (0.5 + 0.5 * Math.sin(e / 260));
      const nose = onBody(kit, 3, 7);
      kit.front('bubble', nose.x + 2 + 2 * swell, nose.y, 0, swell * smoothstep(td(0.2), td(0.5), q));
    }
    if (kit.once('snore', td(0.3))) kit.letter('すぴー…', 22, -26, 8);

    // Before the dash: hand on the scabbard, the other open over the hilt, trembling.
    if (q < TD_GO) {
      const ready = smoothstep(TD_CROUCH0, TD_CROUCH1, q);
      sheathed(kit, mx, my, rot, 0, smoothstep(td(0.1), td(0.4), q));
      kit.hand(mx - 7 * Math.cos(a), my - 7 * Math.sin(a));
      if (ready > 0.05) {
        const twitch = q > TD_INSERT0 && q < TD_INSERT1 ? 1.4 * Math.sin(e / 30) : 0.5 * Math.sin(e / 50) * charge;
        kit.front('hiltHand', lerp(mx + 6, gx, ready) + twitch, lerp(my - 14, gy, ready) - Math.abs(twitch), rot, 1.05, ready);
      }
    }

    // The charge: a hiss, lightning crawling round its feet, arcs leaping off, grit lifting.
    if (charge > 0.01 && !gone) {
      const flick = Math.floor(e / 60) % 2 === 0;
      const strength = q < TD_WIDE ? charge : 0.45 * charge;
      kit.front(flick ? 'p03CrackleA' : 'p03CrackleB', 0, ground - 24, 0, 1.1, strength, flick ? 1 : -1);
      kit.tint('fxGold', 0.18 * strength);
    }
    if (kit.once('hiss', TD_HISS)) kit.shout('シィィィ…', -6, -40, -6, 'fxGold', 1.25, 1_350);
    if (kit.once('crack', td(2.3))) kit.letter('バチバチ', 26, -18, 8);
    if (charge > 0.3 && q < TD_WIDE && kit.every(q < td(2.3) ? 200 : 100, 'sparks')) {
      const angle = Math.PI * (0.1 + 0.8 * kit.random());
      kit.spawn({ kind: kit.flip() > 0 ? 'boltLineA' : 'boltLineB', life: 140, x: 30 * Math.cos(angle) - 6, y: 26 * Math.sin(angle) - 2, rot0: 360 * kit.random(), scale0: 0.22, scale1: 0.3 });
      kit.spawn({ kind: 'pebble', life: 500, x: -30 + 60 * kit.random(), y: ground - 1, vy: -26 - 20 * kit.random(), scale0: 0.6, scale1: 0.4, spin: 200 * kit.flip() });
    }
    if (kit.once('spark', TD_INSERT0 + td(0.18))) kit.spawn({ kind: 'spark', life: 260, x: gx, y: gy + 4, scale0: 1.2, scale1: 0.3, spin: 300 });

    // The dash: a white frame, the body gone, smeared once across the gap.
    if (q > TD_GO - td(0.012) && q < TD_GO + td(0.04)) kit.front('veilWhite', wx(100), -10, 0, 2.6, 1);
    kit.fade(gone ? 0 : 1);
    if (gone) kit.front('p03Smear', wx(TD_STOP * 0.55), TD_BOLT_Y - bodyY - 2, 0, 1.1, 1, 1.5);

    // The bolt where it ran: straight across the whole ground, flickering, then gone.
    const bolt = (q >= TD_GO ? 1 : 0) * (1 - smoothstep(td(4.05), td(4.4), q));
    if (bolt * wideOpen > 0.01) {
      const flick = Math.floor(e / 50) % 2 === 0;
      const x0 = -14;
      const x1 = TD_STOP - 8;
      const scale = 1.5 * (1 - 0.35 * smoothstep(td(3.9), td(4.4), q));
      kit.front(flick ? 'p03BoltA' : 'p03BoltB', wx(x0), TD_BOLT_Y - bodyY, flick ? 0 : 1.5, scale, bolt * wideOpen, (x1 - x0) / (100 * scale));
    }
    // Afterimages left along the path, each going out in turn.
    if (q >= TD_ARRIVE && q < td(4.2)) {
      for (let i = 1; i <= 3; i++) {
        const t = (q - TD_ARRIVE) * TD_SEC - 0.06 * i;
        const ghost = 1 - clamp(t / 0.3, 0, 1);
        if (ghost > 0.01) kit.front('p03Ghost', wx((TD_STOP * i) / 4), TD_BOLT_Y - 2 - bodyY, 22, 0.95 * (0.6 + 0.4 * ghost), 0.9 * ghost);
      }
    }
    if (kit.once('boom', TD_ARRIVE)) {
      kit.jolt(8);
      kit.shout('ドンッ!!', wx(8), -58, -10, 'fxGold', 2.3, 1_100);
      kit.spawn({ kind: 'shockRing', life: 460, x: wx(0), y: ground - 4, scale0: 0.6, scale1: 2.2 });
      for (let i = 0; i < 8; i++) {
        kit.spawn({ kind: 'pebble', life: 2_200, x: wx(-8 + 16 * kit.random()), y: ground - 4, vx: -90 + 120 * kit.random(), vy: -140 - 120 * kit.random(), gravity: 600, floor: ground, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.3 + 0.8 * kit.random(), scale1: 1.2 });
      }
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'dust', life: 1_300, x: wx(-10 + 20 * kit.random()), y: ground - 6, vx: -60 + 80 * kit.random(), vy: -30 - 30 * kit.random(), drag: 2.4, scale0: 2.4, scale1: 4.2 });
      }
      // It skids to a stop past the post: dust kicked forward off its feet.
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 800, x: -10 + 8 * i, y: ground - 3, vx: 40 + 40 * kit.random(), vy: -20, drag: 3, scale0: 1.6, scale1: 2.8 });
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'spark', life: 420, x: -20, y: TD_BOLT_Y - bodyY, vx: 60 + 80 * kit.random(), vy: -60 + 120 * kit.random(), drag: 4, scale0: 1, scale1: 0.3, spin: 300 });
    }

    // On the far side: the blade held out from the draw, a twirl, then slid home; click.
    if (q >= TD_ARRIVE) {
      const twirl = smoothstep(TD_TWIRL0, TD_TWIRL1, q);
      const slide = clamp((q - TD_TWIRL1) / (TD_HOME - TD_TWIRL1), 0, 1);
      if (twirl < 1) {
        // Out from the draw: the blade points forward from the hand, then spins round to meet the scabbard.
        const hx = lerp(mx + 26, mx + 50 * Math.cos(a), twirl);
        const hy = lerp(my - 8, my + 50 * Math.sin(a), twirl);
        const turn = (-8 + lean * 0.3) / DEG + twirl * Math.PI * 1.15;
        kit.front('scabbard', mx, my, rot, SW_S, 1);
        blade(kit, 'boltBlade', false, hx, hy, hx + 44 * Math.cos(turn), hy + 44 * Math.sin(turn), 1, 0.9);
        kit.hand(hx, hy);
      } else {
        // Slow at first, then it snaps the last of it home.
        const drawn = 42 * (1 - slide ** 2.2);
        sheathed(kit, mx, my, rot, drawn, away);
        const grip = 7.6 * SW_S + drawn + 5;
        if (q < TD_HOME + td(0.4)) kit.hand(mx + grip * Math.cos(a), my + grip * Math.sin(a));
      }
      if (away > 0.5) kit.hand(mx - 7 * Math.cos(a), my - 7 * Math.sin(a));
    }
    if (kit.once('click', TD_HOME)) {
      kit.jolt(1.5);
      kit.shout('チンッ', mx + 10, my - 22, 10, 'fxWhite', 1, 1_000);
      kit.spawn({ kind: 'glint', life: 340, x: mx + 4, y: my - 2, scale0: 1.6, scale1: 0.3, spin: 140 });
    }

    // A beat later the post behind it falls in two.
    const slash = bell(q, TD_SLICE - td(0.02), TD_SLICE, TD_SLICE + td(0.08), TD_SLICE + td(0.2));
    if (slash > 0.01) kit.front('p03Seam', wx(TD_POST), ground - 50, 27, 0.32, slash);
    if (kit.once('slice', TD_SLICE)) {
      kit.shout('スパッ', wx(TD_POST) - 4, -70, -10, 'fxWhite', 1.4, 1_100);
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'cinder', life: 900, x: wx(TD_POST), y: ground - 50, vx: -40 + 80 * kit.random(), vy: -60 * kit.random(), gravity: 200, floor: ground, scale0: 1.1, scale1: 0.8, spin: 300 * kit.flip() });
    }

    // The bubble pops; awake, with no idea what happened.
    if (kit.once('pop', TD_POP)) {
      kit.letter('パチン', 26, -18, 8);
      const nose = onBody(kit, 3, 7);
      kit.spawn({ kind: 'glint', life: 260, x: nose.x + 6, y: nose.y, scale0: 1.8, scale1: 0.3 });
    }
    if (kit.once('huh', td(6.3))) kit.shout('え…?', -30, -40, -8, 'paper', 1.3, 1_500);
    if (q > td(6.95) && q < td(7.7)) kit.front('question', 20, -42 + 1.5 * Math.sin(e / 120), 10, 1.3 * smoothstep(td(6.95), td(7.05), q));
    if (kit.once('sweat', td(7.0))) kit.sweat();
    if (q > td(7.1) && q < td(7.6)) kit.hand(15 + 2 * Math.sin(e / 45), -27);

    return {
      mouth: awake && q < td(7.7) ? [0.32, 0] : q > td(0.1) && q < TD_POP && !gone ? [0.12 + 0.05 * Math.sin(e / 260), 0] : null,
      head: null,
    };
  },
};


// ── the fire dance ──────────────────────────────────────────────────────────

const SD_MS = 8_400;
const SD_SEC = SD_MS / 1_000;
/** A moment of the fire dance, given in seconds, as a fraction of the move. */
const sd = (s: number): number => s / SD_SEC;

/** The great circle the blade draws: round the point it leaps to, from straight overhead, forward, down and round. */
const SUN_CX = 0;
const SUN_CY = -62;
const SUN_R = 68;
const SUN_FROM = -Math.PI / 2;
const SUN_TURN = (385 / 360) * Math.PI * 2;
/** Arc length between lengths of flame along the circle. */
const FIRE_GAP = 17;
/** How far round the circle (radians) the trail is still water when it sets out. */
const WATER_ARC = 1.9;

const SD_IGNITE = sd(1.95);
const SD_WIDE = sd(2.6);
const SD_LEAP = sd(2.95);
const SD_DANCE0 = sd(3.15);
const SD_DANCE1 = sd(4.45);
const SD_TURN = sd(3.75);
const SD_LAND = sd(5.25);
const SD_BACK = sd(8.05);

/** How far round the circle the blade has gone, 0..1. */
const danceAt = (q: number): number => {
  const u = clamp((q - SD_DANCE0) / (SD_DANCE1 - SD_DANCE0), 0, 1);
  // Quick to get going, steady, and driven hard into the finish.
  return u < 0.15 ? (u * u) / 0.3 : 0.075 + (u - 0.15) * (0.925 / 0.85);
};

/**
 * The fire dance handed down in a family. Eyes softly shut, it remembers a
 * dance on a winter night: snow drifting, a ring of firelight turning slowly
 * behind it in the dark. Its eyes open, a flame-shaped mark burns in on its
 * brow and the black blade heats red. It crouches and leaps high, and the
 * blade sweeps one great circle round it, its whole body rolling with the
 * swing: the trail sets out as woodblock water and turns to fire in a burst
 * of steam, and when the circle closes a sun blazes up behind. The ring burns
 * and falls as embers; it drops to the ground, overheated, steaming.
 */
const flamingCircleSweep: SuperpowerDef = {
  title: 'Flaming Circle Sweep',
  costume: { body: 'checkHaori' },
  ms: SD_MS,
  pose(p, { q, e, k }) {
    const memory = bell(q, 0, sd(0.3), SD_IGNITE - sd(0.1), SD_IGNITE);
    const lit = smoothstep(SD_IGNITE, SD_IGNITE + sd(0.08), q) * (1 - smoothstep(SD_LAND + sd(0.2), SD_LAND + sd(0.5), q));
    const gather = bell(q, SD_WIDE, SD_WIDE + sd(0.2), SD_LEAP - sd(0.04), SD_LEAP + sd(0.04));
    const air = smoothstep(SD_LEAP, SD_LEAP + sd(0.22), q) * (1 - smoothstep(sd(4.75), SD_LAND, q));
    const dance = danceAt(q);
    const rolling = bell(q, SD_DANCE0, SD_DANCE0 + sd(0.1), SD_DANCE1, SD_DANCE1 + sd(0.15));
    const land = bell(q, SD_LAND - sd(0.03), SD_LAND + sd(0.03), SD_LAND + sd(0.12), SD_LAND + sd(0.4));
    const hot = smoothstep(SD_LAND + sd(0.2), SD_LAND + sd(0.5), q) * (1 - smoothstep(sd(7.9), sd(8.3), q));
    // Remembering: eyes softly shut, swaying to a tune.
    blend(p, happy, memory * k);
    p.rot += 5 * Math.sin(e / 300) * memory * k;
    p.x += 2 * Math.sin(e / 600) * memory * k;
    // Lit: eyes snap open, fierce.
    blend(p, fierce, lit * (1 - hot) * k);
    blend(p, wide, bell(q, SD_IGNITE, SD_IGNITE + sd(0.04), SD_IGNITE + sd(0.12), SD_IGNITE + sd(0.3)) * 0.6 * k);
    // Gathering low, then the leap high, stretched as it goes up.
    p.y += 7 * gather * k;
    p.stretch -= 0.16 * gather * k;
    p.y += (SUN_CY - 2) * air * k;
    p.stretch += 0.12 * bell(q, SD_LEAP, SD_LEAP + sd(0.06), SD_LEAP + sd(0.16), SD_DANCE0 + sd(0.1)) * k;
    // The whole body rolls round with the blade.
    p.rot += (360 * (385 / 360)) * dance * rolling * k;
    p.gazeX = lerp(p.gazeX, 0.8, rolling * k);
    // Down with a bump, then overheated: squeezed, flushed, wobbling.
    p.stretch -= 0.2 * land * k;
    p.y += 3 * land * k;
    blend(p, squeeze, hot * k);
    p.blush = lerp(p.blush, 1, hot * k);
    p.x += 0.8 * Math.sin(e / 28) * hot * (1 - smoothstep(sd(7.2), sd(7.6), q)) * k;
    p.rot += 7 * Math.sin(e / 160) * smoothstep(sd(6.6), sd(7.0), q) * (1 - smoothstep(sd(7.5), sd(7.9), q)) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const ground = 26 - bodyY;
    const ignite = smoothstep(SD_IGNITE, SD_IGNITE + sd(0.08), q);
    const fire = smoothstep(SD_DANCE0, SD_DANCE0 + sd(0.1), q) * (1 - smoothstep(sd(4.9), sd(5.3), q));
    const dance = danceAt(q);
    const phi = SUN_FROM + SUN_TURN * dance;
    const cx = SUN_CX - bodyX;
    const cy = SUN_CY - bodyY;

    // The shots: close on the memory, in on the brow, wide and low for the leap and the circle, medium for the joke.
    // Every change of framing is a glide: a slow pull back through the gather and the leap, a gentle push
    // in on the sun as it sinks, and a slow push back to medium after the landing.
    {
      const inBrow = smoothstep(SD_IGNITE - sd(0.1), SD_IGNITE + sd(0.25), q);
      const out = smoothstep(sd(2.3), sd(3.1), q);
      const onSun = smoothstep(sd(4.6), sd(5.1), q);
      const med = smoothstep(sd(5.3), sd(6.0), q);
      const home = smoothstep(SD_BACK - sd(0.1), sd(8.3), q);
      let z = lerp(Math.log(1.15), Math.log(1.25), smoothstep(0, SD_IGNITE, q));
      z = lerp(z, Math.log(1.4), inBrow);
      z = lerp(z, Math.log(0.6), out);
      z = lerp(z, Math.log(0.68), onSun);
      z = lerp(z, Math.log(0.88), med);
      z = lerp(z, 0, home);
      const tilt = 4 * Math.sin(Math.PI * smoothstep(SD_DANCE0, SD_DANCE1, q));
      kit.camera(Math.exp(z), lerp(lerp(lerp(-4, 6, inBrow), 0, out), 4, med) * (1 - home), undefined, tilt);
    }

    // Night: the world dims round the memory and round the fire.
    const night = smoothstep(0, sd(0.4), q) * (1 - smoothstep(sd(5.0), sd(5.6), q));
    if (night > 0.01) {
      if (q < SD_WIDE) kit.back('veilDark', 0, 0, 0, 0.8, 0.6 * night);
      else kit.back('veilDark', cx, cy, 0, 1.8, 0.6 * night);
    }

    // The memory: snow drifting down, a ring of firelight turning slowly behind it.
    const memory = smoothstep(sd(0.2), sd(0.6), q) * (1 - smoothstep(SD_IGNITE - sd(0.15), SD_IGNITE + sd(0.05), q));
    if (memory > 0.01) {
      kit.back('p03GroundGlow', 0, ground, 0, 0.5, 0.7 * memory);
      for (let i = 0; i < 6; i++) {
        const a = e / 1_400 + (i * Math.PI * 2) / 6;
        kit.back(i % 2 ? 'p03Flame' : 'p03FlameB', 40 * Math.cos(a), -6 + 30 * Math.sin(a), a * DEG + 90, 0.62, 0.45 * memory);
      }
    }
    if (q < SD_IGNITE && kit.every(150)) {
      kit.spawn({ kind: 'flake', life: 2_400, x: -50 + 100 * kit.random(), y: -50, vy: 16, wobble: 6, wobbleRate: 2.4, scale0: 1.2, scale1: 1 });
    }
    if (kit.once('breath', sd(0.35))) kit.shout('スゥ…', -26, -36, -8, 'fxWhite', 1, 1_800);

    // Its checked cape, streaming out behind, swinging with the leap and the roll.
    // It comes off at the end, shrinking as it fades.
    const capeOff = smoothstep(sd(7.75), sd(8.1), q);
    const capeOn = smoothstep(0, sd(0.3), q) * (1 - capeOff);
    if (capeOn > 0.01) {
      const c = onBody(kit, 0, 0);
      const swing = 10 * Math.sin(e / 400) * (1 - fire) + 20 * fire;
      kit.back('p03CoatCheck', c.x, c.y, kit.body.rot + swing, 1 - 0.6 * capeOff, capeOn);
    }

    // Lit: the mark burns in on its brow, flickering, and the blade heats through.
    const mark = ignite * (1 - smoothstep(sd(7.6), sd(8.1), q));
    if (mark > 0.01) {
      const brow = onBody(kit, 12.5, -16);
      const flicker = q < SD_IGNITE + sd(0.35) ? 0.55 + 0.45 * (Math.floor(e / 50) % 2) : 1;
      kit.front('browMark', brow.x, brow.y, kit.body.rot, 1, mark * flicker);
    }
    if (kit.once('light', SD_IGNITE)) {
      kit.shout('ゴォッ', 20, -36, 8, 'fxOrange', 1.3, 1_200);
      kit.flash(0.5);
      kit.jolt(2);
    }

    // The blade: held up before the leap, round the circle in the dance, lowered and put away after.
    const ready = 1 - smoothstep(SD_LEAP, SD_DANCE0, q);
    const after = smoothstep(SD_DANCE1 + sd(0.05), SD_DANCE1 + sd(0.4), q);
    const ringX = cx + 22 * Math.cos(phi);
    const ringY = cy + 22 * Math.sin(phi);
    const tipX = cx + (SUN_R + 2) * Math.cos(phi);
    const tipY = cy + (SUN_R + 2) * Math.sin(phi);
    let hx = lerp(lerp(ringX, 18, ready), 20, after);
    let hy = lerp(lerp(ringY, 6, ready), 8, after);
    let tx = lerp(lerp(tipX, 30, ready), 58, after);
    let ty = lerp(lerp(tipY, -40 + 3 * Math.sin(e / 300), ready), 20, after);
    if (q < SD_WIDE) {
      // In the memory the blade rests low; it comes up as the mark burns in.
      const up = smoothstep(SD_IGNITE, SD_IGNITE + sd(0.35), q);
      hx = lerp(16, hx, up);
      hy = lerp(12, hy, up);
      tx = lerp(46, tx, up);
      ty = lerp(26, ty, up);
    }
    const held = smoothstep(0, sd(0.3), q) * (1 - smoothstep(sd(7.55), sd(7.8), q));
    const heat = ignite * (1 - smoothstep(sd(6.0), sd(6.8), q));
    blade(kit, 'p03Blade', false, hx, hy, tx, ty, held * (1 - heat), 0.95);
    blade(kit, 'p03BladeHot', false, hx, hy, tx, ty, held * heat, 0.95);
    if (held > 0.3) {
      const a = Math.atan2(ty - hy, tx - hx);
      kit.hand(hx, hy);
      kit.hand(hx - 6 * Math.cos(a), hy - 6 * Math.sin(a));
    }
    if (heat > 0.3 && q < SD_DANCE0 && kit.every(110)) {
      const f = kit.random();
      kit.spawn({ kind: 'p03Ember', life: 800, x: lerp(hx, tx, f), y: lerp(hy, ty, f), vx: -8 + 16 * kit.random(), vy: -28, wobble: 4, wobbleRate: 3, scale0: 1, scale1: 0.3 });
    }

    // The sky glows and the ground is lit while the fire burns.
    if (fire > 0.01) {
      kit.back('p03SkyGlow', cx, cy, 0, 0.6 + 0.4 * dance, 0.8 * fire);
      kit.back('p03GroundGlow', -bodyX, ground, 0, 1, 0.7 * fire);
      kit.tint('fxOrange', 0.16 * fire);
    }

    // The sun at the finish, behind everything.
    // It blazes up, then sinks back into itself: shrinking as it goes, so it never fades through a muddy grey.
    const sun = bell(q, SD_DANCE1 - sd(0.02), SD_DANCE1 + sd(0.08), sd(4.9), sd(5.12));
    if (sun > 0.01) {
      const sink = smoothstep(sd(4.75), sd(5.12), q);
      const grow = lerp(0.55, 1.08, smoothstep(SD_DANCE1 - sd(0.02), SD_DANCE1 + sd(0.25), q)) * (1 - 0.7 * sink);
      kit.back('p03Sun', cx, cy, e / 50, grow, sun);
    }

    // The trail round the circle: water where it set out, fire everywhere after, the blaze at the point.
    if (fire > 0.01 && dance > 0) {
      const head = dance * SUN_TURN * SUN_R;
      const burn = smoothstep(SD_TURN, SD_TURN + sd(0.12), q);
      const flare = 1 + 0.3 * bell(q, SD_DANCE1 - sd(0.05), SD_DANCE1, SD_DANCE1 + sd(0.1), SD_DANCE1 + sd(0.3));
      const crumble = smoothstep(SD_DANCE1 + sd(0.25), sd(5.2), q);
      const count = Math.floor(head / FIRE_GAP);
      for (let j = 1; j <= count; j++) {
        const along = head - j * FIRE_GAP;
        const a = SUN_FROM + along / SUN_R;
        // The ring crumbles away from where it began, round to where it closed.
        const left = 1 - clamp((crumble * 1.4 - along / (SUN_TURN * SUN_R)) * 3, 0, 1);
        if (left < 0.05) continue;
        const x = cx + SUN_R * Math.cos(a);
        const y = cy + SUN_R * Math.sin(a);
        const rot = a * DEG + 90;
        const wet = a - SUN_FROM < WATER_ARC ? 1 - burn : 0;
        const size = (0.95 + 0.12 * Math.sin(e / 55 + j * 1.7)) * flare * left;
        if (wet > 0.01) kit.front(j % 2 ? 'p03Wave' : 'p03WaveB', x, y, rot, 1.3 * wet, 1);
        if (wet < 0.99) kit.front(j % 2 ? 'p03Flame' : 'p03FlameB', x, y, rot, size * (1 - wet), 1);
      }
      if (dance < 1) kit.front('p03FlameHead', tipX, tipY, phi * DEG + 80, 1.05 + 0.08 * Math.sin(e / 40), 1);
    }
    if (kit.once('whoosh', SD_DANCE0 + sd(0.1))) kit.shout('ゴオオッ', 60, -118, 8, 'fxOrange', 1.6, 1_200);
    // The water bursts into flame: a puff of steam all along it.
    if (kit.once('turn', SD_TURN)) {
      for (let i = 0; i < 6; i++) {
        const a = SUN_FROM + (WATER_ARC * (i + 0.5)) / 6;
        kit.spawn({ kind: 'steam', life: 700, x: cx + SUN_R * Math.cos(a), y: cy + SUN_R * Math.sin(a), vx: 30 * Math.cos(a), vy: 30 * Math.sin(a) - 10, drag: 2, scale0: 1.6, scale1: 3 });
      }
    }

    // The finish: a white frame, the sun, a boom, and embers flung out.
    kit.flash(bell(q, SD_DANCE1 - sd(0.01), SD_DANCE1, SD_DANCE1 + sd(0.04), SD_DANCE1 + sd(0.1)));
    if (q > SD_DANCE1 - sd(0.005) && q < SD_DANCE1 + sd(0.035)) kit.front('veilWhite', cx, cy, 0, 1.8, 0.9);
    if (kit.once('finish', SD_DANCE1)) {
      kit.jolt(8);
      kit.shout('ドォン!!', -64, -122, -10, 'fxRed', 2.2, 1_600);
      kit.spawn({ kind: 'shockRing', life: 560, x: cx, y: cy, scale0: 1, scale1: 3.4 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        kit.spawn({ kind: 'p03Ember', life: 1_200, x: cx + SUN_R * Math.cos(a), y: cy + SUN_R * Math.sin(a), vx: 26 * Math.cos(a), vy: 30 * Math.sin(a) - 30, gravity: 220, floor: ground, bounce: 0.3, scale0: 1.6, scale1: 0.6, spin: 200 });
      }
    }
    // The ring lets go of its embers as it crumbles; they fall and lie glowing on the ground.
    if (q > SD_DANCE1 + sd(0.2) && q < sd(5.2) && kit.every(60)) {
      const a = SUN_FROM + kit.random() * SUN_TURN;
      kit.spawn({ kind: 'p03Ember', life: 1_200, x: cx + SUN_R * Math.cos(a), y: cy + SUN_R * Math.sin(a), vx: -12 + 24 * kit.random(), vy: 10, gravity: 260, floor: ground, bounce: 0.3, scale0: 1.4, scale1: 0.8 });
    }

    // Down with a bump.
    if (kit.once('land', SD_LAND)) {
      kit.jolt(4);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 700, x: -18 + 12 * i, y: ground - 3, vx: (i < 2 ? -1 : 1) * (30 + 20 * kit.random()), vy: -14, drag: 2.5, scale0: 1.4, scale1: 2.6 });
    }

    // Overheated: steam off the top of its head, a fizz, a bead of sweat.
    if (q > sd(5.6) && q < sd(7.15) && kit.every(200)) {
      kit.spawn({ kind: 'steam', life: 1_000, x: -12 + 24 * kit.random(), y: -28, vy: -26, wobble: 4, wobbleRate: 3, scale0: 1.2, scale1: 2 });
    }
    if (kit.once('fizz', sd(5.75))) kit.shout('ぷしゅう…', 24, -38, 8, 'paper', 1.1, 1_400);
    if (kit.once('sweat', sd(6.4))) kit.sweat();
    if (kit.once('phew', sd(7.1))) kit.letter('ふぅ…', -28, -36, -8);

    return {
      mouth: q > SD_DANCE0 && q < SD_DANCE1 + sd(0.15) ? [0.65, 0.15] : q > sd(5.6) && q < sd(7.6) ? [0.3, 0] : null,
      head: null,
    };
  },
};


// ── the boar charge ─────────────────────────────────────────────────────────

const BC_MS = 7_600;
const BC_SEC = BC_MS / 1_000;
/** A moment of the boar charge, given in seconds, as a fraction of the move. */
const bc = (s: number): number => s / BC_SEC;

/**
 * Measured from where it starts: the tree, and how far it has run when its
 * head meets the trunk. The run covers ground too fast for the body's own
 * spring, so the body stays put and the world (and the camera) are moved
 * back by the distance run instead, which on screen is the same thing.
 */
const BC_TREE = 165;
const BC_HIT = BC_TREE - 36;

const BC_LAND = bc(0.5);
const BC_DRAW = bc(0.82);
const BC_MEDIUM = bc(1.1);
const BC_WIDE = bc(2.5);
const BC_YELL = bc(2.85);
const BC_GO = bc(3.1);
const BC_CRASH = bc(3.72);
/** The hit-stop: everything holds still for a moment at the crash. */
const BC_HOLD = bc(3.82);
const BC_DIZZY = bc(4.6);
const BC_AGAIN = bc(5.55);
const BC_FLOP = bc(6.2);
const BC_HOME = bc(7.05);
/** The tree finally gives way: it topples away from the boar and crashes down in a cloud of dust. */
const BC_TOPPLE0 = bc(6.25);
const BC_TOPPLE1 = bc(6.65);

/** The three snorts while it paws the ground: name, when, which side the sound goes. */
const SNORTS: readonly (readonly [string, number, number])[] = [
  ['snortA', bc(1.35), -1],
  ['snortB', bc(1.8), 1],
  ['snortC', bc(2.25), -1],
];

/** How far it has run by `q`: slow off the mark, then flat out into the tree. */
function boarRun(q: number): number {
  if (q < BC_GO) return 0;
  const u = clamp((q - BC_GO) / (BC_CRASH - BC_GO), 0, 1);
  return BC_HIT * u ** 1.7;
}
/** Its speed in the run, units per second, for the dust and speed lines it leaves behind. */
function boarSpeed(q: number): number {
  const u = clamp((q - BC_GO) / (BC_CRASH - BC_GO), 0, 1);
  return (1.7 * BC_HIT * u ** 0.7) / ((BC_CRASH - BC_GO) * BC_SEC);
}

/** Thrown back off the trunk: it flies up and back, tumbling, bounces and sits. */
const BOUNCE = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
function boarBounce(q: number): typeof BOUNCE {
  const t = (q - BC_HOLD) * BC_SEC;
  if (t <= 0) {
    BOUNCE.x = 0;
    BOUNCE.y = 0;
    BOUNCE.rot = 0;
    BOUNCE.resting = false;
    BOUNCE.bounces = 0;
    return BOUNCE;
  }
  return tossAt(t, { x: 0, y: 0, vx: -130, vy: -190, gravity: 980, floor: 0, bounce: 0.32, grip: 0.45, spin: -520 }, BOUNCE);
}

/**
 * The boar charge. A boar's head mask drops onto it out of the sky; two
 * chipped, saw-toothed swords spring out, arms flung wide; it drops into a
 * beast's crouch and paws the ground, snorting. Wide: a great tree far across
 * the ground. It yells and goes, head first and low, the two blades held
 * forward like tusks, dust boiling up behind and speed lines streaming,
 * straight across the ground into the trunk. Everything stops dead for an
 * instant; the tree shudders and rains leaves, and it is flung back, tumbling,
 * to land on its bottom, dizzy, the mask knocked crooked, stars circling. It
 * squares up for another go, and its legs give way.
 */
const twinBladeTuskCharge: SuperpowerDef = {
  title: 'Twin-Blade Tusk Charge',
  costume: { body: 'furTunic' },
  ms: BC_MS,
  pose(p, { q, e, k }) {
    const landed = bell(q, BC_LAND - bc(0.02), BC_LAND + bc(0.04), BC_LAND + bc(0.1), BC_LAND + bc(0.3));
    const spring = bell(q, BC_DRAW - bc(0.04), BC_DRAW, BC_DRAW + bc(0.08), BC_DRAW + bc(0.3));
    const crouch = smoothstep(BC_MEDIUM - bc(0.1), BC_MEDIUM + bc(0.2), q) * (q < BC_GO ? 1 : 0);
    const paw = bell(q, BC_MEDIUM, BC_MEDIUM + bc(0.2), BC_WIDE - bc(0.1), BC_WIDE);
    const coil = bell(q, BC_WIDE - bc(0.05), BC_WIDE + bc(0.15), BC_YELL - bc(0.05), BC_YELL + bc(0.05));
    const yell = bell(q, BC_YELL - bc(0.03), BC_YELL + bc(0.05), BC_GO - bc(0.02), BC_GO + bc(0.08));
    const run = q >= BC_GO && q < BC_CRASH;
    const flat = bell(q, BC_CRASH - bc(0.005), BC_CRASH, BC_HOLD, BC_HOLD + bc(0.08));
    const fly = boarBounce(q);
    const thump = fly.bounces > 0 ? Math.max(0, springAt((q - BC_HOLD) * BC_SEC - 0.4, 3, 6)) : 0;
    const dizzy = smoothstep(BC_HOLD + bc(0.3), BC_DIZZY, q) * (1 - smoothstep(BC_HOME, BC_HOME + bc(0.3), q));
    const again = bell(q, BC_AGAIN, BC_AGAIN + bc(0.12), BC_FLOP - bc(0.1), BC_FLOP);
    const flop = bell(q, BC_FLOP, BC_FLOP + bc(0.08), BC_HOME - bc(0.2), BC_HOME + bc(0.2));

    // It looks up at what is coming down; the mask lands with a squash; the swords spring out with a jolt of its own.
    const above = bell(q, bc(0.05), bc(0.15), BC_LAND - bc(0.06), BC_LAND);
    p.gazeY = lerp(p.gazeY, -1, above * k);
    blend(p, round, above * k);
    p.stretch -= 0.2 * landed * k;
    p.y += 2.5 * landed * k;
    p.stretch += 0.08 * spring * k;
    // Fierce through the eye holes, gaze on the tree, until it hits it.
    blend(p, fierce, smoothstep(BC_LAND, BC_DRAW, q) * (1 - smoothstep(BC_CRASH, BC_HOLD, q)) * k);
    p.gazeX = lerp(p.gazeX, 0.9, smoothstep(BC_MEDIUM, BC_WIDE, q) * (1 - dizzy) * k);
    // The beast's crouch: low, head down toward the tree, rocking as it paws.
    p.y += (4 * crouch + 3 * coil) * k;
    p.stretch -= (0.1 * crouch + 0.06 * coil) * k;
    p.pear += 0.1 * crouch * k;
    p.rot += (10 + 5 * Math.sin(e / 70) * paw + 6 * coil) * crouch * k;
    p.x += 1.2 * Math.sin(e / 18) * coil * k;
    // The yell: it rears up.
    p.rot -= 16 * yell * k;
    p.stretch += 0.1 * yell * k;
    blend(p, wide, 0.5 * yell * k);
    // Flat out: head down, long and low, bobbing at a gallop.
    if (run) {
      p.rot += 20 * k;
      p.stretch -= 0.12 * k;
      p.y += (2 - 4 * Math.abs(Math.sin(e / 42))) * k;
    }
    // Into the trunk: flattened against it.
    p.stretch += 0.26 * flat * k;
    p.rot -= 8 * flat * k;
    p.x += 4 * flat * k;
    // Flung back, tumbling, then sat down with a bump; at the end it scoots back to its spot in a little hop.
    const scoot = smoothstep(BC_HOME, BC_HOME + bc(0.35), q);
    p.x += fly.x * (1 - scoot) * k;
    p.y -= 5 * Math.sin(Math.PI * scoot) * k;
    p.y += fly.y * k;
    p.rot += (fly.resting ? 0 : fly.rot % 360) * k;
    p.stretch -= 0.16 * thump * k;
    // Dizzy: wobbling where it sits.
    blend(p, asleep, dizzy * k);
    p.rot += 10 * Math.sin(e / 170) * dizzy * (1 - again) * k;
    p.x += 3 * Math.sin(e / 230) * dizzy * k;
    // It squares up for another go, then its legs give way and it sits down hard.
    p.rot += 16 * again * k;
    p.y += 3 * again * k;
    p.rot -= 14 * flop * k;
    p.y += 3 * flop * k;
    p.stretch -= 0.1 * bell(q, BC_FLOP, BC_FLOP + bc(0.04), BC_FLOP + bc(0.1), BC_FLOP + bc(0.3)) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const bodyX = kit.body.x;
    const bodyY = kit.body.y;
    const ground = 26 - bodyY;
    const ran = boarRun(q);
    /** Where a spot on the ground, measured from the start, is drawn now. */
    const wx = (x: number): number => x - ran - bodyX;
    const run = q >= BC_GO && q < BC_CRASH;
    const held = q >= BC_CRASH && q < BC_HOLD;
    const fly = boarBounce(q);
    const dizzy = smoothstep(BC_HOLD + bc(0.3), BC_DIZZY, q) * (1 - smoothstep(BC_HOME, BC_HOME + bc(0.3), q));
    const again = bell(q, BC_AGAIN, BC_AGAIN + bc(0.12), BC_FLOP - bc(0.1), BC_FLOP);

    // The shots: close as the mask drops on, medium on the crouch, wide for the run and the crash,
    // medium on the dizzy joke, then home.
    // Every change is a glide: the pull back to wide runs slowly through the last of the pawing, zoom and
    // pan on one curve; after the crash the camera follows the boar to where it lands, and home with it.
    if (q < BC_MEDIUM) kit.camera(lerp(1.35, 1.45, q / BC_MEDIUM), 0);
    else if (q < BC_GO) {
      const wide = smoothstep(BC_WIDE - bc(0.3), BC_WIDE + bc(0.4), q);
      kit.camera(Math.exp(lerp(Math.log(lerp(0.92, 0.98, smoothstep(BC_MEDIUM, BC_WIDE, q))), Math.log(0.41), wide)), lerp(8, 94, wide));
    } else if (q < BC_DIZZY) {
      // The camera stays put in the world as it runs: aimed a little ahead, so its glide does not leave the boar behind.
      const pan = smoothstep(BC_GO, BC_CRASH, q);
      kit.camera(lerp(0.41, 0.47, pan), lerp(94, 70, pan) - boarRun(q + bc(0.12)));
    } else {
      const home = smoothstep(BC_HOME, BC_HOME + bc(0.35), q);
      // Medium on the joke: the dizzy boar where it landed, the tree it hit at the right edge.
      kit.camera(lerp(0.58, 1, home), lerp(-36, 0.7 * bodyX, home));
    }

    // The tree across the ground: there from the wide shot on; it shudders when hit.
    const treeOn = smoothstep(bc(2.68), bc(2.85), q) * (1 - smoothstep(BC_TOPPLE1 + bc(0.2), BC_TOPPLE1 + bc(0.3), q));
    /** Once down, the fallen tree shrinks away inside its own dust, so it never fades through a muddy green. */
    const treeGo = 1 - 0.8 * smoothstep(BC_TOPPLE1 + bc(0.05), BC_TOPPLE1 + bc(0.3), q);
    if (treeOn > 0.01) {
      const shudder = q >= BC_HOLD ? 3.5 * springAt((q - BC_HOLD) * BC_SEC, 5, 5) : held ? 2 : 0;
      const creak = 2 * Math.sin(e / 30) * bell(q, BC_TOPPLE0 - bc(0.25), BC_TOPPLE0 - bc(0.15), BC_TOPPLE0, BC_TOPPLE0 + bc(0.05));
      const u = clamp((q - BC_TOPPLE0) / (BC_TOPPLE1 - BC_TOPPLE0), 0, 1);
      const topple = 88 * u * u + (q > BC_TOPPLE1 ? -3 * springAt((q - BC_TOPPLE1) * BC_SEC, 4, 6) : 0);
      kit.back('p03Tree', wx(BC_TREE), ground, shudder + creak + topple, treeGo, treeOn);
      if (q >= BC_CRASH) kit.back('p03TreeCrack', wx(BC_TREE), ground, shudder + creak + topple, treeGo, treeOn);
    }
    if (kit.once('creak', BC_TOPPLE0 - bc(0.2))) kit.shout('メキメキ…', wx(BC_TREE) - 10, ground - 120, 8, 'paper', 1.1, 700);
    if (kit.once('timber', BC_TOPPLE1)) {
      kit.jolt(5);
      kit.shout('ドサッ', wx(BC_TREE) + 60, ground - 60, 8, 'paper', 1.4, 600);
      for (let n = 0; n < 8; n++) kit.spawn({ kind: 'dust', life: 650, x: wx(BC_TREE) + 10 + 14 * n, y: ground - 8 - 6 * kit.random(), vx: -30 + 60 * kit.random(), vy: -24 - 20 * kit.random(), drag: 2.5, scale0: 3.4, scale1: 5.6 });
    }

    // The mask: it drops out of the sky onto its head; the crash knocks it crooked.
    const drop = clamp((q - bc(0.1)) / (BC_LAND - bc(0.1)), 0, 1);
    const fall = 1 - drop * drop;
    const knock = smoothstep(BC_CRASH, BC_HOLD + bc(0.1), q) * (1 - smoothstep(BC_HOME + bc(0.1), BC_HOME + bc(0.4), q));
    const maskX = 4 * knock;
    const maskY = -84 * fall - 3 * knock;
    const maskRot = 50 * fall + 24 * knock + 4 * Math.sin(e / 170) * dizzy;
    // At the end the mask is pulled off upward, shrinking as it goes.
    const unmask = clamp((q - BC_HOME) / bc(0.25), 0, 1);
    if (unmask < 0.99) kit.front('p03Mask', maskX, maskY - 70 * unmask * unmask, maskRot + kit.body.rot - 40 * unmask, 1 - 0.6 * unmask, smoothstep(bc(0.08), bc(0.14), q) * (1 - smoothstep(0.55, 1, unmask)));
    if (kit.once('whistle', bc(0.12))) kit.shout('ヒュ～', 26, -40, 10, 'paper', 1, 600);
    if (kit.once('plop', BC_LAND)) {
      kit.jolt(2);
      kit.shout('ズボッ', -34, -40, -10, 'paper', 1.2, 900);
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'dust', life: 500, x: -24 + 16 * n, y: -26, vx: -30 + 20 * n, vy: -16, drag: 3, scale0: 1.2, scale1: 2.4 });
    }

    // Spirals for eyes, under the mask, so only what the holes allow shows.
    if (dizzy > 0.01) {
      for (let n = 0; n < 2; n++) {
        const eye = kit.body.eyes[n === 0 ? 0 : 1];
        kit.front('eyeSpiral', eye.x, eye.y, (e / 3) % 360, 1.5, dizzy * (1 - again));
      }
    }

    // Two chipped swords: flung out wide when they spring out, up like horns in the crouch,
    // forward like tusks in the run, drooping when dizzy.
    const out = smoothstep(BC_DRAW - bc(0.04), BC_DRAW + bc(0.06), q) * (1 - smoothstep(BC_HOME - bc(0.05), BC_HOME + bc(0.25), q));
    if (out > 0.01) {
      const pop = 1 + 0.3 * bell(q, BC_DRAW, BC_DRAW + bc(0.05), BC_DRAW + bc(0.08), BC_DRAW + bc(0.25));
      const tusks = run || held ? 1 : q >= BC_HOLD ? 1 - smoothstep(BC_HOLD, BC_HOLD + bc(0.15), q) : 0;
      const droop = dizzy * (1 - again);
      const quiver = 2.5 * Math.sin(e / 35) * bell(q, BC_MEDIUM, BC_MEDIUM + bc(0.2), BC_GO - bc(0.1), BC_GO);
      // The front hand and the back hand.
      const ux = lerp(lerp(30, 14, tusks), 26, droop);
      const uy = lerp(lerp(-8, -20, tusks), 8, droop);
      const ur = lerp(lerp(-62 + quiver, -28, tusks), 20, droop);
      const lx = lerp(lerp(-30, 18, tusks), -26, droop);
      const ly = lerp(lerp(-8, 16, tusks), 8, droop);
      const lr = lerp(lerp(-118 - quiver, 26, tusks), 160, droop);
      kit.front('sawBlade', ux, uy, ur + kit.body.rot * (1 - tusks), 1.3 * out * pop);
      kit.front('sawBlade', lx, ly, lr + kit.body.rot * (1 - tusks), 1.3 * out * pop);
      kit.hand(ux, uy);
      kit.hand(lx, ly);
    }
    if (kit.once('shing', BC_DRAW)) {
      kit.shout('シャキン!', 30, -40, 10, 'fxWhite', 1.2, 800);
      kit.spawn({ kind: 'glint', life: 300, x: 50, y: -40, scale0: 1.6, scale1: 0.3, spin: 200 });
      kit.spawn({ kind: 'glint', life: 300, x: -50, y: -40, scale0: 1.6, scale1: 0.3, spin: -200 });
    }

    // Pawing the ground behind, snorting steam out of the snout.
    const paw = bell(q, BC_MEDIUM, BC_MEDIUM + bc(0.2), BC_WIDE - bc(0.1), BC_WIDE);
    if (paw > 0.05) {
      kit.front('foot', -14 + 9 * Math.sin(e / 55), ground - 1.5, 0, 1.3, paw);
      if (kit.every(150)) kit.spawn({ kind: 'dust', life: 600, x: -26, y: ground - 2, vx: -50 - 20 * kit.random(), vy: -18, drag: 2, scale0: 1.3, scale1: 2.4 });
    }
    for (const [name, at, side] of SNORTS) {
      if (kit.once(name, at)) {
        kit.shout('フンッ', side * 30, -36, side * 10, 'paper', 1, 700);
        kit.spawn({ kind: 'puff', life: 650, x: -5, y: 16, vx: -26, vy: 10, drag: 2, scale0: 0.8, scale1: 1.9 });
        kit.spawn({ kind: 'puff', life: 650, x: 5, y: 16, vx: 26, vy: 10, drag: 2, scale0: 0.8, scale1: 1.9 });
      }
    }

    // The yell, then the run: dust boiling up behind, speed lines streaming past, grit kicked up.
    if (kit.once('yell', BC_YELL)) kit.shout('猪突猛進!!', 20, -72, -8, 'fxCyan', 2.5, 1_000);
    if (kit.once('go', BC_GO)) {
      kit.jolt(2);
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'dust', life: 900, x: -20 + 6 * n, y: ground - 3, vx: -40 - 30 * kit.random(), vy: -24, drag: 2, scale0: 2, scale1: 4 });
    }
    if (run) {
      const speed = boarSpeed(q);
      if (kit.every(40)) {
        kit.spawn({ kind: 'dust', life: 650, x: -18, y: ground - 3, vx: -speed, vy: -20 - 20 * kit.random(), scale0: 1.6, scale1: 3.6 });
        kit.spawn({ kind: 'dashLine', life: 220, x: -30 - 20 * kit.random(), y: -26 + 46 * kit.random(), vx: -1.4 * speed, scale0: 1.3, scale1: 0.8 });
      }
      if (kit.every(90)) kit.spawn({ kind: 'pebble', life: 900, x: -10, y: ground - 2, vx: -speed * 0.8, vy: -90 - 60 * kit.random(), gravity: 600, floor: ground, bounce: 0.3, scale0: 0.9, scale1: 0.7, spin: 300 });
    }

    // Into the trunk: an impact frame, everything still for a moment, then the blow lands.
    kit.flash(held ? 1 : bell(q, BC_HOLD, BC_HOLD, BC_HOLD + bc(0.01), BC_HOLD + bc(0.05)));
    if (kit.once('crash', BC_CRASH)) {
      kit.shout('ドゴォン!!', 30, -76, 10, 'fxRed', 2.1, 1_300);
      kit.spawn({ kind: 'burst', life: 220, x: 30, y: -4, scale0: 1.4, scale1: 2.2, spin: 60 });
    }
    if (kit.once('blow', BC_HOLD)) {
      kit.jolt(8);
      kit.spawn({ kind: 'shockRing', life: 420, x: 32, y: -4, scale0: 0.4, scale1: 2 });
      // The canopy rains leaves: they flutter down and lie on the ground.
      for (let n = 0; n < 16; n++) {
        kit.spawn({
          kind: 'leafBit',
          life: 3_200,
          x: wx(BC_TREE - 60 + 120 * kit.random()),
          y: ground - 104 + 22 * kit.random(),
          vx: -20 + 40 * kit.random(),
          vy: 10 + 30 * kit.random(),
          gravity: 40,
          floor: ground,
          bounce: 0,
          wobble: 10,
          wobbleRate: 3 + 2 * kit.random(),
          scale0: 1.6,
          scale1: 1.4,
          rot0: 360 * kit.random(),
          spin: 200 * kit.flip(),
        });
      }
      for (let n = 0; n < 5; n++) kit.spawn({ kind: 'spark', life: 400, x: 30, y: -6, vx: -60 + 120 * kit.random(), vy: -100 + 160 * kit.random(), drag: 4, scale0: 1.2, scale1: 0.3, spin: 300 });
    }
    // It lands on its bottom with a bump.
    if (fly.bounces > 0 && kit.once('bump', BC_HOLD + bc(0.3))) {
      kit.jolt(3);
      for (let n = 0; n < 4; n++) kit.spawn({ kind: 'dust', life: 700, x: -16 + 10 * n, y: ground - 2, vx: (n < 2 ? -1 : 1) * (30 + 20 * kit.random()), vy: -14, drag: 2.5, scale0: 1.4, scale1: 2.8 });
    }

    // Dizzy: stars circling over the crooked mask, and a late leaf drifting down onto it.
    if (dizzy > 0.01) {
      for (let n = 0; n < 3; n++) {
        const angle = e / 200 + (n * Math.PI * 2) / 3;
        kit.front('dizzyStar', 22 * Math.cos(angle), -46 + 6 * Math.sin(angle), e / 4, 1.3 * dizzy * (1 - again));
      }
    }
    if (kit.once('woozy', BC_DIZZY)) kit.shout('ふらふら…', 30, -60, 8, 'paper', 1.1, 1_200);
    if (kit.once('leaf', BC_DIZZY + bc(0.2))) kit.spawn({ kind: 'leafBit', life: 1_400, x: 4, y: -110, vy: 40, wobble: 12, wobbleRate: 3, scale0: 1.6, scale1: 1.6, spin: 120 });
    if (kit.once('again', BC_AGAIN + bc(0.1))) {
      kit.shout('フンッ!', 30, -44, 10, 'paper', 1.1, 700);
      kit.spawn({ kind: 'dust', life: 500, x: -22, y: ground - 2, vx: -30, vy: -10, scale0: 1.2, scale1: 2.2 });
    }
    if (kit.once('flop', BC_FLOP + bc(0.05))) {
      kit.jolt(2);
      kit.shout('へなっ…', -36, -42, -8, 'paper', 1, 1_000);
    }

    return { mouth: q > BC_YELL && q < BC_GO + bc(0.1) ? [0.95, 0.15] : run ? [0.55, 0.1] : q > BC_FLOP && q < BC_HOME ? [0.25, 0] : null, head: null };
  },
};

export const SUPERPOWERS_03: Record<string, SuperpowerDef> = { waveCrestBladeSlash, sleepwalkLightningDash, flamingCircleSweep, twinBladeTuskCharge };
