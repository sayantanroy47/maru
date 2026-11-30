/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/transmutes-and-teachers.ts.
 */
import { asleep, blend, fierce, halfLid, happy, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';
import { arcAt, springAt, tossAt } from '../physics';
import { P33_BLADE_LEN, P33_BLADE_ROOT, P33_BOLT, P33_CUT_DIR, P33_MUZZLE, P33_PIECE_C, P33_PILLAR_CUTS, P33_PILLAR_HAND, P33_TIPS, P33_TOP_C } from '../sprites/superpowers/transmutes-and-teachers';

const DEG = Math.PI / 180;
const FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const PT = { x: 0, y: 0 };

/**
 * A point on a limb drawn from its shoulder along +x, placed at (`ox`, `oy`),
 * turned `rot` degrees and stretched `sx` (−1 points it to the left).
 */
function limbPoint(lx: number, ly: number, ox: number, oy: number, rot: number, sx: number, scale = 1): { x: number; y: number } {
  const c = Math.cos(rot * DEG);
  const s = Math.sin(rot * DEG);
  const x = lx * sx * scale;
  const y = ly * scale;
  PT.x = ox + c * x - s * y;
  PT.y = oy + s * x + c * y;
  return PT;
}

// ── the steel arm that becomes a blade ──────────────────────────────────────

const AB_MS = 8_000;
const AB_WIND = 0.06;
const AB_CLAP = 0.12;
const AB_PART = 0.205;
const AB_RUN = 0.235;
const AB_GROW = 0.325;
const AB_GROWN = 0.352;
const AB_STANCE = 0.39;
const AB_CROUCH = 0.5;
const AB_DASH = 0.52;
const AB_HIT = 0.5275;
const AB_GO = 0.539;
const AB_ARRIVE = 0.551;
/** The real body is hidden while a copy takes the dash exactly (the body's own springs would smooth it out). */
const AB_SHOWN = 0.585;
const AB_GLOW = 0.6;
const AB_SLIDE = 0.618;
const AB_GLANCE = 0.66;
const AB_BACK = 0.7;
const AB_HOME = 0.765;
const AB_CLAP2 = 0.785;
const AB_POP = 0.815;
/** The boulder's foot, in the world (from where it stands at rest), and its size. */
const AB_ROCK_X = -122;
const AB_ROCK_S = 1.75;
/** Where the body is at the hit, and where the dash ends. */
const AB_HIT_X = -92;
const AB_END_X = -196;
const AB_SHOULDER_X = -12;
/** The slash lies along the cut. */
const CUT_SLASH_DEG = 20;
/** The cut-off top: it slides down the cut, tips over the edge and falls. In the boulder's own units. */
const AB_SLIDE_S = 0.3;
const AB_SLIDE_A = 160;
const AB_TIP = {
  x: P33_TOP_C.x + P33_CUT_DIR.x * 0.5 * AB_SLIDE_A * AB_SLIDE_S * AB_SLIDE_S,
  y: P33_TOP_C.y + P33_CUT_DIR.y * 0.5 * AB_SLIDE_A * AB_SLIDE_S * AB_SLIDE_S,
  vx: P33_CUT_DIR.x * AB_SLIDE_A * AB_SLIDE_S,
  vy: P33_CUT_DIR.y * AB_SLIDE_A * AB_SLIDE_S,
  gravity: 420,
  floor: -8,
  bounce: 0.3,
  grip: 0.45,
  spin: 100,
};
const abSec = (q: number, at: number): number => ((q - at) * AB_MS) / 1000;

/** Where the body is told to be along the ground: still, gone ahead to the far side at the dash, the walk back. */
function abBodyX(q: number): number {
  if (q < AB_CROUCH) return 0;
  if (q < AB_DASH) return 5 * smoothstep(AB_CROUCH, AB_DASH, q);
  if (q < AB_BACK) return AB_END_X;
  if (q < AB_HOME) return lerp(AB_END_X, 0, smoothstep(AB_BACK, AB_HOME, q));
  return 0;
}

/** Exactly where the dash is, while the copy takes it: through the boulder, held a beat on the hit, on beyond. */
function abDashX(q: number): number {
  if (q < AB_HIT) return lerp(5, AB_HIT_X, (q - AB_DASH) / (AB_HIT - AB_DASH));
  if (q < AB_GO) return AB_HIT_X;
  if (q < AB_ARRIVE) return lerp(AB_HIT_X, AB_END_X, (q - AB_GO) / (AB_ARRIVE - AB_GO));
  return AB_END_X;
}

/** The angle the steel arm is held at (positive lifts it), and where its shoulder sits. */
function abArm(q: number): number {
  if (q < AB_WIND) return -34;
  if (q < AB_CLAP) return lerp(-34, 22, smoothstep(AB_WIND, AB_CLAP - 0.02, q));
  if (q < AB_STANCE) return lerp(6, 14, smoothstep(AB_PART, AB_RUN, q));
  if (q < AB_CROUCH) return lerp(14, 30, smoothstep(AB_STANCE, AB_STANCE + 0.02, q)) + 2 * Math.sin(q * 90);
  if (q < AB_DASH) return lerp(30, 95, smoothstep(AB_CROUCH, AB_DASH, q));
  if (q < AB_HIT) return lerp(95, 8, (q - AB_DASH) / (AB_HIT - AB_DASH));
  if (q < AB_GO) return 8;
  if (q < AB_ARRIVE) return lerp(8, 62, (q - AB_GO) / (AB_ARRIVE - AB_GO));
  if (q < AB_BACK) return 52 + 10 * springAt(abSec(q, AB_ARRIVE), 2.4, 5);
  if (q < AB_HOME) return lerp(52, 118, smoothstep(AB_BACK, AB_BACK + 0.025, q));
  if (q < AB_POP) return lerp(118, 4, smoothstep(AB_HOME, AB_CLAP2 - 0.002, q));
  return lerp(4, 46, smoothstep(AB_POP + 0.03, AB_POP + 0.06, q));
}

/** The palms are together (in front of it) for the two claps. */
const abClapped = (q: number): boolean => (q > AB_CLAP - 0.004 && q < AB_PART) || (q > AB_CLAP2 - 0.004 && q < AB_POP - 0.012);

/**
 * The steel arm made a blade. A red coat stirring behind it and one steel
 * arm, it claps: blue lightning crackles between the palms. Close on the arm:
 * it runs its other palm down the steel, sparks chasing it, and a long flat
 * blade shoots out past the fist, a gleam running down its edge. A cocky
 * stance and a grin; the picture pulls back on a boulder twice its height.
 * It dashes straight through: a clang, a held instant, blue sparks; it stops
 * beyond, its back to the boulder, the coat streaming. A line of light, and
 * the top slides off down the cut and thumps to the ground. It strolls back,
 * blade on its shoulder, and claps to put the arm back as it was. Smoke: the
 * steel has come back as a horned skull with spikes and a bat wing. It holds
 * it up and admires it, utterly delighted.
 */
const armBladeTransmute: SuperpowerDef = {
  title: 'Arm Blade Transmute',
  ms: AB_MS,
  pose(p, { q, e, k }) {
    const ready = bell(q, 0, 0.04, AB_CLAP, AB_CLAP + 0.01);
    const clap = bell(q, AB_CLAP - 0.004, AB_CLAP, AB_PART - 0.01, AB_PART);
    const watch = bell(q, AB_PART, AB_RUN, AB_GROWN + 0.02, AB_STANCE);
    const cocky = bell(q, AB_STANCE - 0.01, AB_STANCE + 0.015, AB_CROUCH, AB_CROUCH + 0.01);
    const crouch = bell(q, AB_CROUCH, AB_CROUCH + 0.012, AB_DASH, AB_DASH + 0.004);
    const dash = bell(q, AB_DASH, AB_DASH + 0.002, AB_ARRIVE, AB_ARRIVE + 0.004);
    const cool = bell(q, AB_ARRIVE, AB_ARRIVE + 0.01, AB_GLANCE, AB_GLANCE + 0.01);
    const glance = bell(q, AB_GLANCE, AB_GLANCE + 0.01, AB_BACK, AB_BACK + 0.01);
    const stroll = bell(q, AB_BACK, AB_BACK + 0.01, AB_HOME, AB_HOME + 0.01);
    const clap2 = bell(q, AB_CLAP2 - 0.01, AB_CLAP2, AB_POP - 0.01, AB_POP);
    const pop = bell(q, AB_POP, AB_POP + 0.004, AB_POP + 0.02, AB_POP + 0.03);
    const proud = bell(q, AB_POP + 0.025, AB_POP + 0.045, 0.96, 1);

    p.x += abBodyX(q) * k;
    // Ready: set, eyes on the job.
    blend(p, fierce, 0.6 * ready * k);
    p.gazeX = lerp(p.gazeX, -0.4, ready * k);
    // The clap: a hard press, eyes screwed up with it, a tremble.
    blend(p, fierce, clap * k);
    p.y += 1.2 * clap * k;
    p.x += 0.5 * Math.sin(e / 18) * clap * k;
    p.stretch -= 0.04 * clap * k;
    // Watching its own arm change.
    blend(p, fierce, 0.5 * watch * k);
    p.gazeX = lerp(p.gazeX, -0.9, watch * k);
    p.gazeY = lerp(p.gazeY, 0.15, watch * k);
    // Cocky: lids down, leaning back, bobbing on its toes.
    blend(p, halfLid, 0.7 * cocky * k);
    blend(p, fierce, 0.5 * cocky * k);
    p.rot += 6 * cocky * k;
    p.y -= 1.4 * Math.abs(Math.sin(e / 160)) * cocky * k;
    p.gazeX = lerp(p.gazeX, -0.8, cocky * k);
    // Crouched to spring, then the dash: stretched flat along the ground.
    blend(p, fierce, crouch * k);
    p.y += 3 * crouch * k;
    p.stretch -= 0.12 * crouch * k;
    p.rot += 8 * crouch * k;
    p.gazeX = lerp(p.gazeX, -1, Math.max(crouch, dash) * k);
    const moving = q > AB_DASH && q < AB_ARRIVE && !(q > AB_HIT && q < AB_GO);
    p.stretch -= (moving ? 0.22 : 0.05) * dash * k;
    p.rot -= 10 * dash * k;
    blend(p, fierce, dash * k);
    // Stopped beyond it, back turned, cool: eyes shut.
    blend(p, halfLid, cool * k);
    blend(p, squeeze, 0.5 * cool * k);
    p.gazeX = lerp(p.gazeX, -0.6, cool * k);
    p.rot += -4 * springAt(abSec(q, AB_ARRIVE), 2.5, 5) * cool * k;
    // A sidelong look back as the top slides off.
    blend(p, halfLid, 0.6 * glance * k);
    p.gazeX = lerp(p.gazeX, 1, glance * k);
    // Strolling home, pleased with itself.
    blend(p, happy, 0.4 * stroll * k);
    p.y -= 2.5 * Math.abs(Math.sin(e / 75)) * stroll * k;
    p.rot += 3 * Math.sin(e / 75) * stroll * k;
    // The second clap; the pop; delighted.
    blend(p, fierce, 0.7 * clap2 * k);
    blend(p, wide, pop * k);
    p.stretch += 0.08 * pop * k;
    blend(p, happy, proud * k);
    p.blush += 0.9 * proud * k;
    p.rot -= (6 + 3 * Math.sin(e / 140)) * proud * k;
    p.gazeX = lerp(p.gazeX, -0.7, proud * k);
    p.gazeY = lerp(p.gazeY, -0.4, proud * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const ground = 26 + wy;

    // ── the shots ──
    // Medium on the clap and the arm; wide on the stance, the dash and the boulder, panning on to
    // where it stops; following it home; closer on the new arm.
    // The walk home keeps the wide shot and pans on the body's own curve; the cut to the close
    // shot is hidden in the second clap's flash.
    if (q < AB_STANCE) kit.camera(0.96, -38);
    else if (q < AB_ARRIVE) kit.camera(0.52, -72);
    else if (q < AB_BACK) kit.camera(0.52, -165);
    else if (q < AB_CLAP2) {
      const f = smoothstep(AB_BACK, AB_HOME, q);
      kit.camera(lerp(0.52, 0.47, f), lerp(-165, -78, f));
    }
    else kit.camera(1.05, -14);
    if (kit.once('cut2', AB_CLAP2)) kit.cut();

    // ── the boulder, standing far off to the left; cut through; its top sliding off ──
    const rockOn = smoothstep(AB_STANCE - 0.005, AB_STANCE, q) * (1 - smoothstep(AB_HOME - 0.02, AB_HOME, q));
    if (rockOn > 0.01 && q > AB_STANCE - 0.01) {
      const fx = AB_ROCK_X + wx;
      if (q < AB_HIT) kit.back('p33Rock', fx, ground, 0, AB_ROCK_S, rockOn);
      else {
        kit.back('p33RockBase', fx, ground, 0, AB_ROCK_S, rockOn);
        // The top: held on the cut, sliding, tipping off the edge and falling.
        let tx = P33_TOP_C.x;
        let ty = P33_TOP_C.y;
        let tr = 0;
        if (q > AB_SLIDE) {
          const t = abSec(q, AB_SLIDE);
          if (t < AB_SLIDE_S) {
            const s = 0.5 * AB_SLIDE_A * t * t;
            tx += P33_CUT_DIR.x * s;
            ty += P33_CUT_DIR.y * s;
          } else {
            tossAt(t - AB_SLIDE_S, AB_TIP, FLIGHT);
            tx = FLIGHT.x;
            ty = FLIGHT.y;
            tr = FLIGHT.rot;
            if (FLIGHT.bounces > 0 && kit.once('thump', AB_SLIDE)) {
              kit.jolt(6);
              kit.shout('ズズゥン', 10, -70, 6, 'paper', 1.5, 1_000);
              for (let i = 0; i < 6; i++) {
                const side = i % 2 === 0 ? 1 : -1;
                kit.spawn({ kind: 'dust', life: 1_200, x: fx + AB_ROCK_S * tx + side * 14, y: ground - 4, vx: side * (40 + 50 * kit.random()), vy: -20 - 20 * kit.random(), drag: 3, scale0: 2, scale1: 4.2 });
              }
            }
          }
        }
        kit.back('p33RockTop', fx + AB_ROCK_S * tx, ground + AB_ROCK_S * ty, tr, AB_ROCK_S, rockOn);
        // The line of the cut glows white a beat before it parts.
        const glow = bell(q, AB_HIT, AB_HIT + 0.002, AB_GO, AB_GO + 0.01) + bell(q, AB_GLOW, AB_GLOW + 0.006, AB_SLIDE, AB_SLIDE + 0.008);
        if (glow > 0.01) kit.back('p33RockCut', fx, ground, 0, AB_ROCK_S, Math.min(1, glow));
      }
    }

    // ── the dash: the body hides and a copy takes it exactly, smeared, with afterimages and speed lines ──
    const copying = q > AB_DASH && q < AB_SHOWN;
    const ox = copying ? abDashX(q) - body.x : 0;
    if (copying) {
      const back = smoothstep(AB_SHOWN - 0.006, AB_SHOWN, q);
      kit.fade(back);
      const moving = q < AB_HIT || (q > AB_GO && q < AB_ARRIVE);
      if (moving) {
        kit.back('buddy', ox + 26, 0, 0, 1, 0.32, 1.2);
        kit.back('buddy', ox + 52, 0, 0, 1, 0.14, 1.2);
        kit.front('p33Speed', ox + 22, -2, 0, 1.2, 0.9);
      }
    }

    // ── the coat: hanging and stirring, streaming out behind the dash, settling ──
    const streaming = q > AB_DASH && q < AB_BACK;
    const settle = q > AB_ARRIVE ? springAt(abSec(q, AB_ARRIVE), 1.6, 2.2) : 1;
    if (streaming) {
      kit.back('p33CoatFlare', ox, 0, 2 * Math.sin(e / 70) * settle, 1, 1, 0.75 + 0.3 * Math.max(0, settle) + 0.04 * Math.sin(e / 50));
    } else {
      const stir = q < AB_STANCE ? 0.6 : 1.2;
      kit.back('p33Coat', ox, 0, stir * Math.sin(e / 230), 1, 1, 1 + 0.03 * Math.sin(e / 170));
    }

    // ── the arm: where it is and what it has become ──
    const armRot = abArm(q);
    const clapped = abClapped(q);
    const gaudy = q > AB_POP;
    const bladeOn = q > AB_GROW && !gaudy;
    const grow = smoothstep(AB_GROW, AB_GROWN, q);
    const sy = q < AB_WIND ? 0 : -2;
    const armScale = q < AB_CLAP ? lerp(0.9, 1, smoothstep(AB_WIND, AB_CLAP, q)) : 1;
    // The flesh hand (on the right of the picture) and the steel one (on the left).
    // The second clap sits lower, under the mouth, and the steel arm and its blade stay drawn behind the palms.
    const clapY = q > AB_CLAP2 - 0.02 ? 18 : 13;
    if (clapped) {
      const press = 0.6 * Math.sin(e / 18);
      if (q > AB_CLAP2 - 0.02) {
        kit.back('p33SteelArm', AB_SHOULDER_X, sy, armRot, 1, 1, -1);
        const root = limbPoint(P33_BLADE_ROOT.x, P33_BLADE_ROOT.y, AB_SHOULDER_X, sy, armRot, -1);
        kit.back('p33Blade', root.x, root.y, armRot, 1, 1, -1);
      }
      kit.front('p33SteelPalm', -4.6 + press, clapY, 8, 1.15);
      kit.hand(4 + press, clapY);
    } else {
      if (gaudy) kit.back('p33Gaudy', AB_SHOULDER_X + ox, sy, armRot, 1, 1, -1);
      else kit.back('p33SteelArm', AB_SHOULDER_X + ox, sy, armRot, armScale, 1, -1);
      if (bladeOn) {
        // The blade grows from the forearm out past the fist.
        const root = limbPoint(P33_BLADE_ROOT.x, P33_BLADE_ROOT.y, AB_SHOULDER_X + ox, sy, armRot, -1);
        kit.back('p33Blade', root.x, root.y, armRot, 1, 1, -Math.max(0.08, grow));
        // A gleam runs down the edge as it locks; it glints again in the stance.
        const gleam = Math.max(bell(q, AB_GROWN - 0.004, AB_GROWN, AB_GROWN + 0.02, AB_GROWN + 0.03), bell(q, 0.43, 0.435, 0.445, 0.455), 0.9 * bell(q, AB_HIT, AB_HIT + 0.001, AB_GO, AB_GO + 0.006));
        if (gleam > 0.01) kit.back('p33BladeGleam', root.x, root.y, armRot, 1, gleam, -1);
        if (q < AB_GROWN + 0.005 && kit.every(40, 't1')) {
          const tip = limbPoint(P33_BLADE_ROOT.x + P33_BLADE_LEN * grow, 0, AB_SHOULDER_X + ox, sy, armRot, -1);
          kit.spawn({ kind: 'p33Zap', life: 320, x: tip.x, y: tip.y, vx: -60 - 50 * kit.random(), vy: (kit.random() - 0.5) * 90, drag: 4, scale0: 1.4, scale1: 0.3, spin: 300 });
        }
      }
      if (copying) {
        // The copy itself, in front of the coat and arm, as the body would be: stretched along the dash, still on the hit, eyes shut once beyond.
        const moving = q < AB_HIT || (q > AB_GO && q < AB_ARRIVE);
        const shown = 1 - smoothstep(AB_SHOWN - 0.006, AB_SHOWN, q);
        kit.back(q > AB_ARRIVE ? 'buddyShut' : 'buddy', ox, moving ? 2 : 0, moving ? -6 : 0, moving ? 0.94 : 1, shown, moving ? 1.3 : 1);
      }

      // The flesh hand: at its side; reaching out for the clap; running down the steel; beckoning; on the hip.
      if (q < AB_WIND) kit.hand(25, 10);
      else if (copying) kit.hand(ox + 24, 8);
      else if (q < AB_CLAP) {
        const f = smoothstep(AB_WIND, AB_CLAP - 0.02, q);
        kit.hand(lerp(25, 34, f), lerp(10, -6, f));
      } else if (q < AB_RUN) {
        const f = smoothstep(AB_PART, AB_RUN, q);
        kit.hand(lerp(4, -26, f), lerp(4, -9, f));
      } else if (q < AB_GROW) {
        const run = limbPoint(lerp(16, 48, smoothstep(AB_RUN, AB_GROW, q)), -8.6, AB_SHOULDER_X + ox, sy, armRot, -1);
        kit.hand(run.x, run.y);
      } else if (q < AB_STANCE) {
        const f = smoothstep(AB_GROW, AB_GROWN + 0.01, q);
        kit.hand(lerp(-60, 14, f), lerp(-11, 6, f));
      } else if (q < AB_CROUCH) kit.hand(27, -4 - 4 * Math.abs(Math.sin(e / 110)));
      else if (q < AB_HOME) kit.hand(26, 6);
      else if (q < AB_CLAP2) kit.hand(lerp(26, 10, smoothstep(AB_HOME, AB_CLAP2, q)), lerp(2, 16, smoothstep(AB_HOME, AB_CLAP2, q)));
      else kit.hand(q > AB_POP + 0.04 ? 14 : 24, q > AB_POP + 0.04 ? 9 : 6);
    }

    // ── the claps: an impact frame, blue lightning crackling between the palms ──
    kit.flash(0.7 * bell(q, AB_CLAP, AB_CLAP + 0.001, AB_CLAP + 0.004, AB_CLAP + 0.007));
    kit.flash(0.8 * bell(q, AB_CLAP2, AB_CLAP2 + 0.001, AB_CLAP2 + 0.004, AB_CLAP2 + 0.007));
    const arcs = Math.max(bell(q, AB_CLAP, AB_CLAP + 0.004, AB_PART - 0.03, AB_PART), bell(q, AB_CLAP2, AB_CLAP2 + 0.004, AB_POP - 0.02, AB_POP - 0.01));
    if (arcs > 0.01) {
      const flick = Math.floor(e / 60) % 2 === 0;
      kit.front('p33ClapLight', 0, clapY - 1, 0, 0.6 + 0.08 * Math.sin(e / 40), arcs * 0.9);
      kit.front(flick ? 'p33ArcA' : 'p33ArcB', 0, clapY - 1, flick ? 0 : 30, 0.85, arcs);
      kit.tint('fxCyan', 0.14 * arcs);
      kit.shake(0.6 * arcs);
      if (kit.every(90, 't2')) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: 'p33Zap', life: 360, x: 12 * Math.cos(a), y: 12 + 12 * Math.sin(a), vx: 70 * Math.cos(a), vy: 70 * Math.sin(a), drag: 4, scale0: 1.2, scale1: 0.3, spin: 300 });
      }
    }
    if (kit.once('clap', AB_CLAP)) {
      kit.jolt(2);
      kit.spawn({ kind: 'shockRing', life: 360, y: 12, scale0: 0.2, scale1: 0.9 });
      kit.shout('パンッ', 30, -38, 8, 'fxCyan', 1.25, 800);
    }
    if (kit.once('crackle', AB_CLAP + 0.03)) kit.shout('バチバチッ', -40, -34, -8, 'fxWhite', 0.85, 900);

    // ── the steel rippling as the palm runs down it, then the blade shooting out ──
    const crawl = bell(q, AB_RUN, AB_RUN + 0.01, AB_GROWN, AB_GROWN + 0.01);
    if (crawl > 0.01) {
      const from = limbPoint(14, 0, AB_SHOULDER_X, sy, armRot, -1);
      const flick = Math.floor(e / 55) % 2 === 0;
      const reach = q < AB_GROW ? lerp(0.35, 0.75, smoothstep(AB_RUN, AB_GROW, q)) : 0.75 + 1.3 * grow;
      kit.back(flick ? 'p33CrawlA' : 'p33CrawlB', from.x, from.y, 180 + armRot, 0.9, crawl, reach);
      kit.tint('fxCyan', 0.1 * crawl);
      kit.shake(0.4 * crawl);
      if (kit.every(70, 't3')) {
        const at = limbPoint(lerp(16, 48, smoothstep(AB_RUN, AB_GROW, q)), -4 + 8 * kit.random(), AB_SHOULDER_X, sy, armRot, -1);
        kit.spawn({ kind: 'p33Zap', life: 300, x: at.x, y: at.y, vx: (kit.random() - 0.5) * 80, vy: -40 - 50 * kit.random(), drag: 4, scale0: 1.1, scale1: 0.3, spin: 260 });
      }
    }
    if (kit.once('grow', AB_GROW + 0.006)) {
      kit.jolt(2);
      kit.shout('ジャキィン', -70, -40, -8, 'fxWhite', 1.2, 900);
    }

    // ── the stance ──
    if (kit.once('grin', AB_STANCE + 0.02)) kit.shout('ニッ', 22, -40, 8, 'paper', 1, 700);

    const slash = bell(q, AB_HIT - 0.002, AB_HIT, AB_GO, AB_GO + 0.02);
    if (slash > 0.01) kit.front('p33Slash', AB_ROCK_X + wx, ground - 46, CUT_SLASH_DEG, 1.05, slash);
    kit.flash(bell(q, AB_HIT, AB_HIT + 0.001, AB_HIT + 0.005, AB_HIT + 0.008));
    if (kit.once('clang', AB_HIT)) {
      kit.jolt(5);
      kit.shout('ガキィン', -40, -60, -10, 'fxCyan', 1.6, 900);
      for (let i = 0; i < 12; i++) {
        const a = -0.4 - (i / 12) * 2.4;
        const sp = 90 + 140 * kit.random();
        kit.spawn({ kind: 'p33Zap', life: 600, x: AB_ROCK_X + wx + 30, y: ground - 46, vx: sp * Math.cos(a), vy: sp * Math.sin(a), drag: 3.2, scale0: 1.6, scale1: 0.3, spin: 400 });
      }
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'p33Chip', life: 2_600, x: AB_ROCK_X + wx + 20 * (kit.random() - 0.5), y: ground - 46, vx: -10 - 60 * kit.random(), vy: -90 - 120 * kit.random(), gravity: 560, floor: ground, bounce: 0.4, spin: 500 * kit.flip(), scale0: 1.3 + 0.7 * kit.random(), scale1: 1.2 });
      }
    }
    if (kit.once('arrive', AB_ARRIVE)) {
      kit.jolt(2);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 900, x: 10 + 8 * i, y: 22, vx: 30 + 30 * kit.random(), vy: -16, drag: 3, scale0: 1.4, scale1: 3 });
    }
    if (kit.once('heh', AB_GLANCE + 0.01)) kit.shout('フッ', -30, -42, -8, 'paper', 1, 700);

    // ── home again: the second clap, the smoke, the masterpiece ──
    if (kit.once('clap2', AB_CLAP2)) {
      kit.jolt(2);
      kit.shout('パンッ', 30, -38, 8, 'fxCyan', 1.1, 700);
    }
    if (kit.once('pop', AB_POP)) {
      kit.jolt(3);
      kit.shout('ボンッ', -58, -46, -8, 'paper', 1.3, 800);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        kit.spawn({ kind: 'steamPuff', life: 650, x: -42 + 8 * Math.cos(a), y: -4 + 7 * Math.sin(a), vx: 40 * Math.cos(a), vy: 26 * Math.sin(a) - 10, drag: 2.5, scale0: 0.7, scale1: 1.3 });
      }
    }
    if (q > AB_POP + 0.045 && q < 0.95 && kit.every(260, 't4')) {
      const at = limbPoint(20 + 30 * kit.random(), -14 + 16 * kit.random(), AB_SHOULDER_X, sy, armRot, -1);
      kit.spawn({ kind: 'glint', life: 500, x: at.x, y: at.y, scale0: 0.4, scale1: 1.3, spin: 120 });
    }
    if (kit.once('wow', AB_POP + 0.05)) kit.shout('かっこいい…!', 30, -44, 6, 'fxPink', 1.05, 1_400);

    const grin: [number, number, number] = [0.25, 1, -0.6];
    const mouth: [number, number] | [number, number, number] | null =
      q > AB_CLAP - 0.004 && q < AB_PART ? [0.15, 0] : q > AB_STANCE && q < AB_CROUCH ? grin : q > AB_DASH && q < AB_ARRIVE ? [0.5, 0] : q > AB_GLANCE && q < AB_HOME ? [0.15, 0.8, -0.8] : q > AB_POP + 0.04 ? [0.55, 1] : null;
    return { mouth, head: null };
  },
};

// ── the proud parent and the photographs ────────────────────────────────────

const PP_MS = 8_000;
const PP_SPOT = 0.07;
const PP_RUSH = 0.09;
const PP_SHOW = 0.16;
const PP_SHOW2 = 0.27;
const PP_FAN = 0.37;
const PP_WHIRL = 0.48;
const PP_CHASE = 0.6;
const PP_FLEE = 0.68;
const PP_ALONE = 0.72;
const PP_HOME = 0.8;
const PP_HOMED = 0.85;
const PP_PHONE = 0.86;
/** Where it stands to show the photos, and where the chase ends. */
const PP_NEAR = 30;
const PP_FAR = 92;
/** The little listener: where it stands, backs off to, and runs from. */
const PP_L0 = 74;
const PP_L1 = 104;
const PP_L2 = 150;
const PP_LS = 0.5;
const PP_PHOTOS = ['p33Photo', 'p33PhotoB', 'p33PhotoC'] as const;
const ppPhoto = (i: number): (typeof PP_PHOTOS)[number] => PP_PHOTOS[Math.abs(Math.floor(i)) % 3] ?? 'p33Photo';
/** The desk telephone's foot, in the world, beside it on the left. */
const PP_DESK_X = -52;

/** Where it is told to stand along the ground. */
function ppBodyX(q: number): number {
  if (q < PP_RUSH) return 0;
  if (q < PP_CHASE) return PP_NEAR * smoothstep(PP_RUSH, PP_RUSH + 0.05, q);
  if (q < PP_HOME) return lerp(PP_NEAR, PP_FAR, smoothstep(PP_CHASE, PP_ALONE, q));
  return lerp(PP_FAR, 0, smoothstep(PP_HOME, PP_HOMED, q));
}

/** Where the listener is, in the world: waiting, edging back, backing off, gone at a run. */
function ppListenerX(q: number): number {
  if (q < PP_WHIRL + 0.02) return PP_L0;
  if (q < PP_CHASE) return lerp(PP_L0, PP_L1, smoothstep(PP_WHIRL + 0.02, PP_CHASE, q));
  if (q < PP_FLEE) return lerp(PP_L1, PP_L2, smoothstep(PP_CHASE, PP_FLEE, q));
  return PP_L2 + 2_600 * (q - PP_FLEE);
}

/**
 * The proud parent. Glasses, stubble, a uniform collar; idling, it catches
 * sight of a tiny passer-by, its glasses flash, and it rushes over waving. A
 * photograph is thrust right in the little one's face: its baby, a ribbon in
 * its hair. Then another in the other hand. Then a whole fan of them whipped
 * out with a flourish, hearts popping and its cheeks pink. The photographs
 * whirl round the pair of them; the little one edges away, sweating, and it
 * follows, photographs raining down and settling on the ground, until the
 * little one turns and flees. Alone, quite undeterred, it hugs its photos,
 * twirls home, and picks up a telephone with a long curly cord to gush to
 * someone else, one more photo held up to admire.
 */
const proudParentPhotos: SuperpowerDef = {
  title: 'Proud Parent Photos',
  ms: PP_MS,
  pose(p, { q, e, k }) {
    const idle = bell(q, 0, 0.02, PP_SPOT, PP_SPOT + 0.01);
    const spot = bell(q, PP_SPOT, PP_SPOT + 0.006, PP_RUSH, PP_RUSH + 0.01);
    const rush = bell(q, PP_RUSH, PP_RUSH + 0.01, PP_SHOW - 0.01, PP_SHOW);
    const gush = bell(q, PP_SHOW - 0.01, PP_SHOW, PP_CHASE, PP_CHASE + 0.01);
    const chase = bell(q, PP_CHASE, PP_CHASE + 0.01, PP_ALONE, PP_ALONE + 0.01);
    const where = bell(q, PP_ALONE, PP_ALONE + 0.008, PP_ALONE + 0.03, PP_ALONE + 0.038);
    const hug = bell(q, PP_ALONE + 0.03, PP_ALONE + 0.04, PP_HOMED, PP_PHONE);
    const phone = bell(q, PP_PHONE - 0.01, PP_PHONE + 0.01, 0.97, 1);
    p.x += ppBodyX(q) * k;
    // Humming to itself, rocking.
    p.rot += 4 * Math.sin(e / 300) * idle * k;
    p.gazeX = lerp(p.gazeX, 0.5, idle * k);
    // Spotted: wide eyes, straight up.
    blend(p, wide, spot * k);
    p.stretch += 0.08 * spot * k;
    p.gazeX = lerp(p.gazeX, 1, spot * k);
    // The rush: happy, bounding.
    blend(p, happy, rush * k);
    p.y -= 5 * Math.abs(Math.sin(e / 70)) * rush * k;
    p.rot += 8 * rush * k;
    // Gushing: eyes shut in bliss, pink, wriggling with pride, leaning in.
    blend(p, happy, gush * k);
    p.blush += gush * k;
    p.rot += (5 + 4 * Math.sin(e / 110)) * gush * k;
    p.y -= 1.5 * Math.abs(Math.sin(e / 140)) * gush * k;
    // The chase: bouncing after it.
    blend(p, happy, chase * k);
    p.blush += 0.8 * chase * k;
    p.y -= 4 * Math.abs(Math.sin(e / 80)) * chase * k;
    p.rot += 6 * chase * k;
    // Where did it go? A blink, a look round.
    p.gazeX = lerp(p.gazeX, 1, where * k);
    p.gazeY = lerp(p.gazeY, -0.1, where * k);
    // Hugging the photos and twirling home.
    blend(p, happy, hug * k);
    p.blush += hug * k;
    p.rot += 9 * Math.sin(e / 160) * hug * k;
    p.stretch -= 0.05 * hug * k;
    // On the phone: gushing all over again.
    blend(p, happy, phone * k);
    p.blush += 0.9 * phone * k;
    p.rot -= (6 + 3 * Math.sin(e / 120)) * phone * k;
    p.y -= 1.2 * Math.abs(Math.sin(e / 130)) * phone * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const ground = 26 - body.y;

    // ── the shots: the pair; closer on the photographs; wide for the chase; with it, alone; home on the phone ──
    if (q < PP_SHOW) kit.camera(0.92, 34);
    else if (q < PP_WHIRL) kit.camera(1.12, 50);
    else if (q < PP_CHASE) kit.camera(0.9, 54);
    else if (q < PP_ALONE) kit.camera(0.7, 110);
    else if (q < PP_HOME) kit.camera(0.96, 84);
    // The walk home: one framing that holds both ends of it, so the camera never chases the body;
    // the push in comes once it has stopped.
    else if (q < PP_HOMED) kit.camera(0.74, 46);
    else kit.camera(lerp(0.74, 1.08, smoothstep(PP_HOMED, PP_PHONE + 0.04, q)), lerp(46, -10, smoothstep(PP_HOMED, PP_PHONE + 0.04, q)));

    // What it wears: glasses and stubble on its face, a uniform collar round the bottom.
    kit.front('p33Uniform', 0, 0, 0, 1, 1);

    // ── the listener: a tiny passer-by ──
    const lx = ppListenerX(q);
    const on = smoothstep(0, 0.03, q) * (1 - smoothstep(PP_FLEE + 0.06, PP_FLEE + 0.07, q));
    if (on > 0.01) {
      const fleeing = q > PP_FLEE;
      const backing = q > PP_WHIRL + 0.02 && q < PP_FLEE;
      const hop = backing ? 3 * Math.abs(Math.sin(e / 90)) : fleeing ? 2 * Math.abs(Math.sin(e / 40)) : 0;
      const lean = q > PP_SHOW && !fleeing ? -10 - 4 * smoothstep(PP_SHOW, PP_FAN, q) : fleeing ? 12 : 0;
      kit.front(fleeing ? 'buddyShut' : 'buddy', lx + wx, ground - 26 * PP_LS - hop, lean, PP_LS, on, fleeing ? 1.2 : 1);
      if (q > PP_SHOW2 && !fleeing) kit.front('drop', lx + wx + 9, ground - 22 + 2 * Math.sin(e / 200), 0, 1.1, on);
      if (fleeing && kit.every(60, 't5')) kit.spawn({ kind: 'dust', life: 500, x: lx + wx - 8, y: ground - 3, vx: -40, vy: -10, drag: 3, scale0: 0.8, scale1: 1.8 });
      if (fleeing) kit.front('p33Speed', lx + wx - 52, ground - 13, 0, 0.6, 0.8, -1);
    }
    if (kit.once('passer', 0.02)) kit.shout('てくてく', PP_L0 + wx, -28, 6, 'paper', 0.75, 900);
    if (kit.once('um', PP_FAN + 0.03)) kit.shout('あ、あの…', PP_L0 + wx + 8, -32, 8, 'fxWhite', 0.8, 1_000);
    if (kit.once('run', PP_FLEE + 0.005)) kit.shout('ピューッ', PP_L2 + wx + 10, -34, 6, 'paper', 1.1, 800);

    // ── spotted: its glasses flash ──
    if (kit.once('spot', PP_SPOT)) {
      kit.spawn({ kind: 'glint', life: 500, x: -12, y: -8, scale0: 0.6, scale1: 2.2, spin: 160 });
      kit.spawn({ kind: 'glint', life: 500, x: 9, y: -8, scale0: 0.6, scale1: 2.2, spin: 160 });
      kit.shout('キラーン', -12, -60, -8, 'fxWhite', 1, 450);
    }
    if (kit.once('hey', PP_RUSH + 0.01)) kit.shout('ねえねえ!', -22, -36, -6, 'fxPink', 1.1, 500);
    if (q > PP_RUSH && q < PP_SHOW && kit.every(90, 't6')) kit.spawn({ kind: 'dust', life: 500, x: -16, y: 23, vx: -30, vy: -10, drag: 3, scale0: 0.8, scale1: 1.8 });

    // ── the photographs ──
    // The first, thrust right in its face; the second, in the other hand; then the fan.
    const show1 = smoothstep(PP_SHOW - 0.012, PP_SHOW, q) * (1 - smoothstep(PP_FAN - 0.01, PP_FAN, q));
    const show2 = smoothstep(PP_SHOW2 - 0.012, PP_SHOW2, q) * (1 - smoothstep(PP_FAN - 0.01, PP_FAN, q));
    const fan = smoothstep(PP_FAN - 0.004, PP_FAN + 0.012, q) * (1 - smoothstep(PP_WHIRL - 0.004, PP_WHIRL + 0.006, q));
    const jab = (from: number): number => 1 + 0.18 * springAt(((q - from) * PP_MS) / 1000, 3, 7);
    if (show1 > 0.01 && q < PP_FAN) {
      const x = lerp(24, PP_L0 - 22 - body.x + 0, show1) + 1.2 * Math.sin(e / 90);
      kit.front('p33Photo', x, -6, 6 + 3 * Math.sin(e / 150), 1.3 * jab(PP_SHOW) * show1);
      kit.hand(x - 6, 2);
    }
    if (show2 > 0.01 && q < PP_FAN) {
      const x = lerp(-20, 12, show2);
      kit.front('p33PhotoB', x, -24, -10 + 3 * Math.sin(e / 130), 1.2 * jab(PP_SHOW2) * show2);
      kit.hand(x - 4, -14);
    } else if (q > PP_SHOW && q < PP_FAN - 0.012) kit.hand(-24, -2 + 3 * Math.sin(e / 120));
    if (kit.once('tada', PP_SHOW)) {
      kit.jolt(1.5);
      kit.shout('ジャーン!', 4, -54, -8, 'fxGold', 1.2, 900);
    }
    if (kit.once('look', PP_SHOW2)) kit.shout('見て見て!', -24, -50, -8, 'fxPink', 1.1, 900);
    if (fan > 0.01) {
      // Five photographs fanned out from the hand like a winning hand of cards.
      const fx = 36;
      const fy = 0;
      for (let i = 0; i < 5; i++) {
        const a = lerp(-12, (i - 2) * 22 - 4, fan);
        const r = (a * Math.PI) / 180;
        kit.front(ppPhoto(i % 3), fx + 16 * Math.sin(r), fy - 16 * Math.cos(r), a, 1.15 * fan);
      }
      if (q > PP_FAN - 0.004 && q < PP_WHIRL) {
        kit.hand(fx, fy + 4);
        kit.hand(-22, -16 + 4 * Math.sin(e / 90));
      }
    }
    if (kit.once('fan', PP_FAN)) {
      kit.jolt(2);
      kit.shout('かわいいだろ~!?', -30, -54, -8, 'fxPink', 1.15, 1_200);
      for (let i = 0; i < 5; i++) kit.spawn({ kind: 'glint', life: 600, x: 36 + 30 * (kit.random() - 0.5), y: -24 + 20 * (kit.random() - 0.5), scale0: 0.4, scale1: 1.4, spin: 120 });
    }
    // Hearts popping off it all the while it gushes.
    if (q > PP_SHOW && q < PP_CHASE && kit.every(240, 't7')) {
      kit.spawn({ kind: 'p33Heart', life: 1_000, x: -14 + 28 * kit.random(), y: -24, vx: 10 * kit.flip(), vy: -36, scale0: 1.1, scale1: 0.15, spin: 30 * kit.flip() });
    }

    // ── the whirl: photographs spinning round the pair of them ──
    const whirl = smoothstep(PP_WHIRL - 0.006, PP_WHIRL + 0.01, q) * (1 - smoothstep(PP_CHASE - 0.02, PP_CHASE, q));
    if (whirl > 0.01) {
      const cx = (PP_NEAR + PP_L0) / 2 + wx;
      for (let i = 0; i < 7; i++) {
        const a = e / 260 + (i / 7) * Math.PI * 2;
        const depth = Math.sin(a);
        const kind = ppPhoto(i % 3);
        const x = cx + 60 * Math.cos(a) * whirl;
        const y = -14 + 16 * depth - 10 * Math.sin(a * 2 + 1);
        if (depth < 0) kit.back(kind, x, y, 40 * Math.cos(a), 0.9 * whirl, 0.9);
        else kit.front(kind, x, y, 40 * Math.cos(a), 1.15 * whirl);
      }
      if (q >= PP_WHIRL) {
        kit.hand(-24, -18 + 3 * Math.sin(e / 80));
        kit.hand(24, -18 - 3 * Math.sin(e / 80));
      }
      if (kit.every(150, 't8')) kit.spawn({ kind: 'glint', life: 500, x: cx + 60 * (kit.random() - 0.5), y: -30 + 30 * kit.random(), scale0: 0.4, scale1: 1.3, spin: 120 });
    }
    if (kit.once('whirl', PP_WHIRL + 0.01)) kit.shout('ほらほら~♡', -8, -54, -6, 'fxPink', 1.05, 1_000);

    // ── the chase: it follows, photos raining down and settling on the ground ──
    if (q > PP_WHIRL + 0.08 && q < PP_ALONE + 0.01 && kit.every(150, 't9')) {
      const life = Math.max(400, Math.min(3_000, (0.95 - q) * PP_MS));
      kit.spawn({
        kind: ppPhoto(Math.floor(kit.random() * 3)),
        life,
        x: Math.max(body.x + 34, lerp(20, 200, kit.random())) + wx,
        y: -140 - body.y,
        vx: 20 * (kit.random() - 0.5),
        vy: 20,
        gravity: 150,
        floor: ground - 2,
        bounce: 0.1,
        spin: 260 * kit.flip(),
        rot0: 360 * kit.random(),
        scale0: 0.8,
        scale1: 0.8,
      });
    }
    if (q > PP_CHASE && q < PP_ALONE) {
      // The fan held out in front as it goes.
      const bob = 2 * Math.sin(e / 80);
      for (let i = 0; i < 3; i++) kit.front(ppPhoto(i), 34 + 6 * i, -8 + bob - 3 * i, -16 + 16 * i, 1);
      kit.hand(36, 0 + bob);
      kit.hand(-24, -6 - 6 * Math.abs(Math.sin(e / 80)));
      if (kit.every(110, 't10')) kit.spawn({ kind: 'dust', life: 500, x: -14, y: 23, vx: -30, vy: -10, drag: 3, scale0: 0.8, scale1: 1.8 });
    }
    if (kit.once('patter', PP_CHASE + 0.01)) kit.shout('待って~!', 14, -50, -6, 'fxPink', 1, 900);

    // ── alone: where did it go? never mind: a hug for the photos, a twirl home ──
    const hug = bell(q, PP_ALONE + 0.03, PP_ALONE + 0.045, PP_HOMED, PP_PHONE);
    if (q > PP_ALONE && q < PP_ALONE + 0.03) {
      for (let i = 0; i < 3; i++) kit.front(ppPhoto(i), 30 + 5 * i, -4 - 2 * i, -10 + 10 * i, 1);
      kit.hand(32, 4);
      kit.hand(-24, 8);
    }
    if (kit.once('huh', PP_ALONE + 0.006)) kit.shout('あれ?', 20, -42, 6, 'paper', 1, 700);
    if (hug > 0.01) {
      for (let i = 0; i < 3; i++) kit.front(ppPhoto(i), -6 + 6 * i, 8 - i, -14 + 14 * i, 1.05 * hug);
      kit.hand(-14, 14);
      kit.hand(14, 14);
      if (kit.every(200, 't11')) kit.spawn({ kind: 'p33Heart', life: 1_000, x: -18 + 36 * kit.random(), y: -26, vx: 8 * kit.flip(), vy: -34, scale0: 1.1, scale1: 0.15, spin: 30 * kit.flip() });
    }
    if (kit.once('hug', PP_ALONE + 0.04)) kit.shout('ぎゅ~♡', -36, -42, -8, 'fxPink', 1.15, 1_100);

    // ── home: the telephone with the long curly cord ──
    const ph = bell(q, PP_PHONE - 0.012, PP_PHONE + 0.01, 0.975, 0.99);
    if (ph > 0.01) {
      const pop = Math.min(1, ph * (1 + 0.25 * springAt(((q - PP_PHONE) * PP_MS) / 1000, 3, 6)));
      const dx = PP_DESK_X + wx;
      kit.front('p33DeskPhone', dx, ground, 0, 1.4 * pop, 1);
      // The handset at the side of its head, the cord curling down to the set.
      const hx = -25;
      const hy = -4 + 1.2 * Math.sin(e / 130);
      kit.front('p33Receiver', hx, hy, 96, 1.25 * pop, 1);
      const cx0 = hx + 1;
      const cy0 = hy + 15;
      const cx1 = dx + 8;
      const cy1 = ground - 10;
      const len = Math.hypot(cx1 - cx0, cy1 - cy0);
      kit.front('p33Cord', cx0, cy0, (Math.atan2(cy1 - cy0, cx1 - cx0) * 180) / Math.PI, 1.3 * pop, 1, len / 65);
      kit.hand(hx + 4, hy + 6);
      // One more photograph, held up to admire while it talks.
      kit.front('p33PhotoC', 22, -22 + 1.5 * Math.sin(e / 150), 10, 1.15 * pop);
      kit.hand(20, -12);
      if (kit.every(260, 't12')) kit.spawn({ kind: 'p33Heart', life: 900, x: -6 + 20 * kit.random(), y: -26, vx: 8 * kit.flip(), vy: -30, scale0: 1, scale1: 0.15 });
    }
    if (kit.once('ring', PP_PHONE)) kit.spawn({ kind: 'puff', life: 500, x: PP_DESK_X + wx, y: ground - 8, scale0: 1, scale1: 2.2 });
    if (kit.once('hello', PP_PHONE + 0.015)) kit.shout('もしもし~♡', 8, -50, 6, 'fxPink', 1.1, 1_100);
    if (kit.once('gush', PP_PHONE + 0.07)) kit.shout('うちの子がね~!', -6, -54, -4, 'fxPink', 0.95, 900);

    // Hands at rest: by its sides, then up waving as it rushes over.
    if (q < PP_SHOW) {
      const r = smoothstep(PP_RUSH, PP_RUSH + 0.01, q);
      kit.hand(25, lerp(10, -20 + 4 * Math.sin(e / 50), r));
      kit.hand(-25, 10);
    } else if (q > PP_HOME && q < PP_PHONE - 0.012 && hug <= 0.01) {
      kit.hand(-24, 8);
      kit.hand(24, 8);
    }

    const talk = 0.3 + 0.35 * Math.abs(Math.sin(e / 70));
    const mouth: [number, number] | null =
      q < PP_SPOT ? [0.08, 0.6] : q < PP_RUSH ? [0.4, 0] : q < PP_ALONE ? [talk, 1] : q < PP_ALONE + 0.03 ? [0.2, 0] : q < PP_PHONE ? [0.3, 1] : [talk, 1];
    return { mouth, head: 'p33ProudFace' };
  },
};

// ── the marked arm that breaks stone ────────────────────────────────────────

const DM_MS = 8_000;
const DM_WALK_TO = 0.2;
const DM_RAISE = 0.21;
const DM_TOUCH = 0.27;
const DM_CRACK = 0.31;
const DM_HOLD = 0.35;
const DM_BOOM = 0.375;
const DM_STAND = 0.44;
const DM_CROUCH = 0.5;
const DM_SLAM = 0.535;
const DM_RUN = 0.56;
const DM_RUN_TO = 0.64;
const DM_ERUPT_TO = 0.69;
const DM_RISE = 0.74;
const DM_PRAY = 0.8;
const DM_PRAY_TO = 0.96;
/** Where it walks to, and the boulder it lays its palm on (foot and size), in the world. */
const DM_STOP_X = -14;
const DM_ROCK_X = -84;
const DM_ROCK_S = 1.5;
const DM_SHOULDER = { x: -4, y: -3 };
/** The crack: from the palm on the ground, it runs ahead of it, to the left, this far. */
const DM_CRACK_FROM = -42;
const DM_CRACK_LEN = 135;
const DM_ERUPTS = 6;

/** Where it is told to stand: a slow, heavy walk forward, then still. */
function dmBodyX(q: number): number {
  return DM_STOP_X * smoothstep(0.02, DM_WALK_TO, q);
}

/**
 * The marked arm. The world darkens; scarred across the brow, dark glasses,
 * eyes glinting red, it walks slowly forward, each step heavy. It raises its
 * dark right arm and lays the palm flat on a boulder bigger than itself: the
 * array on the arm lights red, red lightning crackles round the hand, red-hot
 * cracks race across the stone. A held breath; then it bursts, rubble thrown
 * out and raining down to lie on the ground. It straightens, crouches, and
 * lays the palm on the ground: a red crack runs away ahead of it and the
 * ground erupts along it, burst after burst. Then quiet: it puts its hands
 * together, bows its head, and prays a moment.
 */
const destructionArmMark: SuperpowerDef = {
  title: 'Destruction Arm Mark',
  costume: { body: 'trenchCoat' },
  ms: DM_MS,
  pose(p, { q, e, k }) {
    const walk = bell(q, 0.02, 0.04, DM_WALK_TO - 0.02, DM_WALK_TO);
    const press = bell(q, DM_TOUCH, DM_TOUCH + 0.01, DM_BOOM, DM_BOOM + 0.01);
    const boom = bell(q, DM_BOOM, DM_BOOM + 0.004, DM_BOOM + 0.03, DM_BOOM + 0.05);
    const crouch = bell(q, DM_CROUCH, DM_SLAM, DM_RISE - 0.02, DM_RISE);
    const pray = bell(q, DM_PRAY - 0.02, DM_PRAY + 0.01, DM_PRAY_TO, 0.99);
    p.x += dmBodyX(q) * k;
    // Grim throughout: lids low, the brow down, eyes on what it means to break.
    blend(p, fierce, 0.8 * (1 - pray) * k);
    blend(p, halfLid, 0.5 * (1 - pray) * k);
    p.gazeX = lerp(p.gazeX, -0.8, (1 - pray) * k);
    // Each heavy step: a dip and a lean.
    const step = Math.abs(Math.sin(e / 260));
    p.y += 1.6 * (1 - step) * walk * k;
    p.rot += 3 * Math.sin(e / 260) * walk * k;
    p.stretch -= 0.03 * (1 - step) * walk * k;
    // Leaning into the palm; a tremor while the stone gives.
    p.rot -= 6 * press * k;
    p.x += 0.5 * Math.sin(e / 22) * press * k;
    // The blast pushes it back a touch.
    p.x += 3 * boom * k;
    p.rot += 4 * boom * k;
    // Crouched with its palm to the ground.
    p.y += 4 * crouch * k;
    p.stretch -= 0.1 * crouch * k;
    p.rot -= 8 * crouch * k;
    p.gazeY = lerp(p.gazeY, 0.3, crouch * k);
    // The prayer: eyes shut, head bowed.
    blend(p, asleep, pray * k);
    p.y += 2 * pray * k;
    p.rot += 3 * pray * k;
    p.gazeY = lerp(p.gazeY, 0.5, pray * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const ground = 26 - body.y;

    // ── the shots: low and leaning as it walks and lays its palm on; back for the blast;
    // wide for the crack running away across the ground; close for the prayer ──
    // The walk is framed wide enough for the boulder from the first step; the wide shot for the crack
    // keeps the body well in; the push in for the prayer is slow and stops short of a close-up.
    const tilt = 5 * (1 - smoothstep(DM_TOUCH, DM_HOLD, q));
    if (q < DM_RAISE) kit.camera(0.8, -50, 0, tilt);
    else if (q < DM_HOLD) kit.camera(lerp(0.8, 0.95, smoothstep(DM_RAISE, DM_TOUCH, q)), -50, 0, tilt);
    else if (q < DM_CROUCH) kit.camera(0.74, -60);
    else if (q < DM_RISE) kit.camera(0.5, -66);
    else {
      const f = smoothstep(DM_RISE, DM_PRAY + 0.02, q);
      kit.camera(lerp(0.5, 0.95, f), lerp(-66, -14, f));
    }

    // The world darkens round it while it does this.
    const dark = smoothstep(0.01, 0.1, q) * (1 - smoothstep(DM_PRAY, 0.97, q));
    kit.back('veilDark', -30, 0, 0, 1.4, 0.2 * dark);
    // Red eyes behind dark glasses.
    if (q > 0.04 && q < DM_PRAY) kit.eyes('fxRed');

    // ── the boulder: whole, cracking, gone ──
    // The boulder comes nearer as it walks: the picture tracks with it, step by heavy step.
    const rx = DM_ROCK_X - 22 * (1 - smoothstep(0.02, DM_WALK_TO, q)) + wx;
    if (q > 0.03 && q < DM_WALK_TO && kit.every(410, 't13')) {
      kit.spawn({ kind: 'dust', life: 700, x: -8 * kit.flip(), y: ground - 2, vx: 24, vy: -8, drag: 3, scale0: 1, scale1: 2.2 });
      kit.jolt(0.8);
    }
    if (q < DM_BOOM) {
      kit.back('p33Rock', rx, ground, 0, DM_ROCK_S, smoothstep(0.03, 0.07, q));
      const cracks = smoothstep(DM_CRACK - 0.02, DM_CRACK, q);
      if (cracks > 0.01) {
        const many = q > DM_HOLD - 0.02;
        kit.back(many ? 'p33RockCracksB' : 'p33RockCracksA', rx, ground, 0, DM_ROCK_S, cracks * (0.85 + 0.15 * Math.sin(e / 40)));
      }
    }

    // ── the arm: hanging, raised, laid on the stone, at the ground, joined in prayer ──
    const raise = smoothstep(DM_RAISE, DM_TOUCH, q);
    const glow = Math.max(smoothstep(DM_TOUCH, DM_CRACK, q) * (1 - smoothstep(DM_BOOM + 0.02, DM_STAND, q)), smoothstep(DM_SLAM - 0.015, DM_SLAM, q) * (1 - smoothstep(DM_ERUPT_TO, DM_RISE, q)));
    const praying = q > DM_PRAY - 0.015 && q < 0.985;
    let palmX = 0;
    let palmY = 0;
    if (praying) {
      kit.front('p33PrayHands', 0, 14.5, 0, 1.45 * smoothstep(DM_PRAY - 0.015, DM_PRAY, q) * (1 - smoothstep(0.97, 0.985, q)));
    } else if (q > DM_CROUCH && q < DM_RISE) {
      // Down to the ground: the arm straight down at its side, the palm flat.
      const down = smoothstep(DM_CROUCH, DM_SLAM, q);
      const rot = lerp(-30, -90, down);
      const sx = -24 - 4 * down;
      const sy = -10 + 2 * down;
      kit.front('p33MarkArm', sx, sy, rot, 0.92, 1, -1);
      if (glow > 0.01) kit.front('p33MarkGlow', sx, sy, rot, 0.92, glow, -1);
      const palm = limbPoint(34, 0, sx, sy, rot, -1, 0.92);
      palmX = palm.x;
      palmY = palm.y;
      kit.hand(24, 8);
    } else {
      const lift = q < DM_STAND ? raise : 1 - smoothstep(DM_STAND, DM_CROUCH, q);
      const rot = lerp(-40, 4, lift) + (q < DM_RAISE ? 2 * Math.sin(e / 260) : 0);
      const sh = lerp(-10, DM_SHOULDER.x, lift);
      // Folded away as the hands come together for the prayer.
      const away = 1 - smoothstep(DM_PRAY - 0.04, DM_PRAY - 0.015, q);
      kit.back('p33MarkArm', sh, DM_SHOULDER.y, rot, lerp(0.95, 1, lift) * (0.6 + 0.4 * away), away, -1);
      if (glow > 0.01) kit.back('p33MarkGlow', sh, DM_SHOULDER.y, rot, lerp(0.95, 1, lift), glow, -1);
      const palm = limbPoint(34, 0, sh, DM_SHOULDER.y, rot, -1, lerp(0.95, 1, lift));
      palmX = palm.x;
      palmY = palm.y;
      kit.hand(24, 9 + 1.5 * Math.sin(e / 260));
    }

    // ── red lightning crackling round the hand while the array burns ──
    if (glow > 0.3 && !praying) {
      const flick = Math.floor(e / 55) % 2 === 0;
      kit.front(flick ? 'p33RedArcA' : 'p33RedArcB', palmX, palmY, flick ? 0 : 40, 0.85 + 0.15 * glow, glow);
      kit.shake(0.8 * glow);
      kit.tint('fxRed', 0.08 * glow);
      if (kit.every(80, 't14')) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: 'p33Ember', life: 380, x: palmX + 8 * Math.cos(a), y: palmY + 8 * Math.sin(a), vx: 60 * Math.cos(a), vy: 60 * Math.sin(a) - 20, drag: 4, scale0: 1.2, scale1: 0.3 });
      }
    }
    if (kit.once('touch', DM_TOUCH)) {
      kit.jolt(1.5);
      kit.shout('ピタッ', palmX - 10, -40, -6, 'paper', 0.9, 700);
    }
    if (kit.once('crackle', DM_CRACK)) kit.shout('バリバリッ', -60, -52, -8, 'fxRed', 1.1, 900);

    // ── the blast: held breath, then the boulder bursts and its rubble rains down ──
    kit.flash(bell(q, DM_BOOM, DM_BOOM + 0.001, DM_BOOM + 0.006, DM_BOOM + 0.009));
    const blast = bell(q, DM_BOOM, DM_BOOM + 0.002, DM_BOOM + 0.012, DM_BOOM + 0.035);
    if (blast > 0.01) {
      kit.front('p33RedBurst', rx, ground - 33, 0, 2.6 + 1.2 * smoothstep(DM_BOOM, DM_BOOM + 0.03, q), blast);
    }
    if (kit.once('boom', DM_BOOM)) {
      kit.jolt(9);
      kit.shout('ドゴォッ!!', -80, -96, -10, 'fxRed', 2, 1_200);
      kit.spawn({ kind: 'shockRing', life: 520, x: rx, y: ground - 33, scale0: 0.6, scale1: 3.2 });
      const life = Math.min(3_400, (0.98 - DM_BOOM) * DM_MS);
      for (let i = 0; i < 18; i++) {
        const big = i % 3 === 0;
        const a = -Math.PI / 2 - 0.25 + (kit.random() - 0.5) * 2.2;
        const sp = 120 + 200 * kit.random();
        kit.spawn({
          kind: big ? 'p33Chunk' : i % 3 === 1 ? 'p33Chip' : 'pebble',
          life,
          x: rx + 40 * (kit.random() - 0.5),
          y: ground - 10 - 50 * kit.random(),
          vx: sp * Math.cos(a) * 0.9,
          vy: sp * Math.sin(a),
          gravity: 600,
          floor: ground,
          bounce: 0.38,
          spin: 500 * kit.flip(),
          rot0: 360 * kit.random(),
          scale0: big ? 1.5 + 0.6 * kit.random() : 1 + 0.6 * kit.random(),
          scale1: big ? 1.5 : 1,
        });
      }
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'dust', life: 1_600, x: rx + 50 * (kit.random() - 0.5), y: ground - 10 - 30 * kit.random(), vx: 80 * (kit.random() - 0.5), vy: -30 - 20 * kit.random(), drag: 2.4, scale0: 3, scale1: 6 });
      }
    }

    // ── the second strike: palm to the ground; a crack runs ahead; the ground erupts along it ──
    if (kit.once('slam', DM_SLAM)) {
      kit.jolt(3);
      kit.shout('ズン', -40, -40, -6, 'paper', 1.1, 700);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'dust', life: 700, x: palmX, y: ground - 2, vx: (i < 2 ? -1 : 1) * (30 + 30 * kit.random()), vy: -16, drag: 3, scale0: 1, scale1: 2.4 });
    }
    const run = smoothstep(DM_RUN, DM_RUN_TO, q);
    const crackOn = 1 - smoothstep(0.9, 0.97, q);
    if (q > DM_RUN && crackOn > 0.01) {
      kit.back('p33Fissure', DM_CRACK_FROM + wx, ground - 0.5, 180, 2, crackOn * (0.8 + 0.2 * Math.sin(e / 50)), (DM_CRACK_LEN * run) / 100);
      if (run < 1 && kit.every(60, 't15')) {
        const tip = DM_CRACK_FROM - DM_CRACK_LEN * run;
        kit.spawn({ kind: 'p33Ember', life: 360, x: tip + wx, y: ground - 2, vx: -30 - 40 * kit.random(), vy: -50 - 40 * kit.random(), drag: 3, scale0: 1, scale1: 0.3 });
      }
    }
    if (kit.once('rumble', DM_RUN)) kit.shout('ゴゴゴゴ', -120, -70, -8, 'fxRed', 1.3, 1_000);
    // One eruption after another, following the crack out and away.
    for (let i = 0; i < DM_ERUPTS; i++) {
      const at = lerp(DM_RUN + 0.02, DM_ERUPT_TO, i / (DM_ERUPTS - 1));
      const ex = DM_CRACK_FROM - DM_CRACK_LEN * ((i + 1) / DM_ERUPTS) + wx;
      const flare = bell(q, at, at + 0.003, at + 0.012, at + 0.03);
      if (flare > 0.01) kit.front('p33RedBurst', ex, ground - 10, 0, 2 + (1.6 * i) / DM_ERUPTS, flare);
      if (kit.once(`erupt${i}`, at)) {
        const last = i === DM_ERUPTS - 1;
        kit.jolt(last ? 7 : 3.5);
        const life = Math.min(3_000, (0.98 - at) * DM_MS);
        for (let j = 0; j < (last ? 10 : 5); j++) {
          kit.spawn({
            kind: j % 2 === 0 ? 'p33Chunk' : 'p33Chip',
            life,
            x: ex + 14 * (kit.random() - 0.5),
            y: ground - 4,
            vx: 120 * (kit.random() - 0.5),
            vy: -(last ? 300 : 200) - 120 * kit.random(),
            gravity: 620,
            floor: ground,
            bounce: 0.35,
            spin: 520 * kit.flip(),
            rot0: 360 * kit.random(),
            scale0: (last ? 1.6 : 1.1) + 0.6 * kit.random(),
            scale1: last ? 1.5 : 1.1,
          });
        }
        for (let j = 0; j < (last ? 4 : 2); j++) kit.spawn({ kind: 'dust', life: 1_300, x: ex + 8 * (kit.random() - 0.5), y: ground - 8 - 12 * j, vx: 14 * (kit.random() - 0.5), vy: -40 - 20 * j, drag: 2.2, scale0: 2.6, scale1: 5.4 });
        if (last) kit.shout('ドドォン!!', ex + 40, -100, -8, 'fxRed', 1.7, 800);
      }
    }

    // ── the prayer ──
    if (kit.once('pray', DM_PRAY + 0.02)) kit.shout('…', -30, -44, -6, 'paper', 1.5, 1_400);

    return { mouth: q > DM_BOOM && q < DM_BOOM + 0.03 ? [0.3, 0] : null, head: 'p33BrowMark' };
  },
};

// ── the fingers that shoot out as blades ────────────────────────────────────

const SF_MS = 8_000;
const SF_RAISE = 0.11;
const SF_AIM = 0.19;
const SF_SHOOT = 0.245;
const SF_HIT = 0.2525;
const SF_PULL = 0.37;
const SF_PULLED = 0.38;
const SF_TURN = 0.46;
const SF_SWEEP = 0.535;
const SF_SWEPT = 0.548;
const SF_BACK = 0.6;
const SF_FALL = 0.625;
const SF_NAILS = 0.76;
/** The hand held out to the right for the volley, and the targets in a row across the ground (world x, kind, scale, where the blade goes in). */
const SF_HAND = { x: 36, y: -14 };
const SF_TARGETS = [
  { x: 64, kind: 'p33Rock', s: 0.75, y: 26, ax: -2, ay: 9.5 },
  { x: 92, kind: 'sackDummy', s: 0.75, y: 6, ax: 0, ay: 6.5 },
  { x: 120, kind: 'p33Rock', s: 0.9, y: 26, ax: 2, ay: 7 },
  { x: 148, kind: 'strawDummy', s: 0.95, y: 26, ax: 0, ay: -1 },
  { x: 172, kind: 'p33Rock', s: 0.65, y: 26, ax: 0, ay: 13 },
] as const;
/** The pillar, standing to its left, and the hand held out towards it. */
const SF_PILLAR_X = -70;
const SF_PILLAR_S = 1;
const SF_PIECE_TOSS = [
  { at: 0, vx: -70, vy: -40, spin: -260 },
  { at: 0.014, vx: 22, vy: -20, spin: 200 },
  { at: 0.028, vx: -46, vy: -10, spin: -160 },
  { at: 0.042, vx: 12, vy: 0, spin: 120 },
  { at: 0.056, vx: -18, vy: 0, spin: -70 },
] as const;
const SF_PIECES = ['p33Piece0', 'p33Piece1', 'p33Piece2', 'p33Piece3', 'p33Piece4', 'p33Piece5'] as const;
const sfSec = (q: number, at: number): number => ((q - at) * SF_MS) / 1000;
const DEG_OF = 180 / Math.PI;

/**
 * Fingers that shoot out as blades. Long black hair behind it, a fringe over
 * one eye, violet eyes half-lidded, a smirk. It lifts one gloved hand, fingers
 * spread, and the fingertips glint. In an instant five long, thin, glossy
 * black blades shoot right across the picture and through a row of boulders
 * and dummies; they hang there a beat, and snap back with a "shk", leaving
 * neat holes and a dummy spinning. It turns to a stone pillar taller than
 * itself and sweeps the blades through it with the other hand: back they come,
 * a pause, and the pillar comes apart in slices that slide off and fall. It
 * lifts its fingertips to its lips and blows on its nails.
 */
const stretchingSpearFingers: SuperpowerDef = {
  title: 'Stretching Spear Fingers',
  costume: { body: 'leatherJacket' },
  ms: SF_MS,
  pose(p, { q, e, k }) {
    const cool = bell(q, 0, 0.03, 0.97, 1);
    const aim = bell(q, SF_RAISE, SF_AIM, SF_PULLED, SF_PULLED + 0.02);
    const shot = bell(q, SF_SHOOT, SF_SHOOT + 0.003, SF_SHOOT + 0.03, SF_SHOOT + 0.06);
    const turn = bell(q, SF_TURN - 0.03, SF_TURN, SF_BACK + 0.05, SF_NAILS - 0.02);
    const sweep = bell(q, SF_SWEEP, SF_SWEEP + 0.004, SF_SWEPT + 0.02, SF_SWEPT + 0.05);
    const nails = bell(q, SF_NAILS, SF_NAILS + 0.02, 0.96, 1);
    // Cool all the way through: lids low, a little lean back, a slow sway.
    blend(p, halfLid, 0.85 * cool * k);
    p.rot += (-3 + 2 * Math.sin(e / 520)) * cool * k;
    p.y -= 0.6 * Math.sin(e / 420) * cool * k;
    // Aiming to the right, unhurried.
    p.gazeX = lerp(p.gazeX, 0.8, aim * k);
    blend(p, fierce, 0.25 * aim * k);
    // The volley rocks it back a touch.
    p.rot -= 5 * shot * k;
    p.x -= 2 * shot * k;
    // Turned to the pillar on the left; the sweep twists it.
    p.gazeX = lerp(p.gazeX, -0.8, turn * k);
    p.rot += 7 * sweep * k;
    p.x += 2 * sweep * k;
    // Blowing on its nails: eyes on them, nearly shut.
    p.gazeX = lerp(p.gazeX, 0.5, nails * k);
    p.gazeY = lerp(p.gazeY, 0.4, nails * k);
    blend(p, halfLid, 0.4 * nails * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const ground = 26 - body.y;

    // ── the shots: close on it; wide for the volley across the picture; on the pillar; close for the nails ──
    // Each change is a slow, deliberate move driven here, so the spring only smooths it: a pull back
    // as the hand comes up, one framing for the whole volley, a pan over to the pillar with room for
    // its slices, and an unhurried push in once they lie still.
    if (q < SF_TURN - 0.04) {
      // The pan is held back while the picture is still close, so the body never slides off the left.
      const f = smoothstep(SF_RAISE - 0.03, SF_AIM, q);
      const z = Math.exp(lerp(Math.log(1.08), Math.log(0.48), f));
      kit.camera(z, Math.min(lerp(10, 72, f), 57 / z - 42));
    } else if (q < SF_NAILS - 0.02) {
      const f = smoothstep(SF_TURN - 0.04, SF_TURN + 0.02, q);
      kit.camera(lerp(0.48, 0.64, f), lerp(72, -42, f));
    } else {
      const f = smoothstep(SF_NAILS - 0.02, SF_NAILS + 0.07, q);
      kit.camera(lerp(0.64, 1.05, f), lerp(-42, 4, f));
    }

    // The look: long black hair behind, a fringe in front, violet eyes.
    kit.back('p33Hair', 0, 0, 1.5 * Math.sin(e / 600), 1, 1, 1 + 0.02 * Math.sin(e / 450));
    if (q > 0.03 && q < 0.97) kit.eyes('fxPurple');

    // ── the targets in a row ──
    const rowOn = smoothstep(SF_AIM - 0.02, SF_AIM, q) * (1 - smoothstep(SF_TURN, SF_TURN + 0.02, q));
    const pierced = q > SF_HIT;
    if (rowOn > 0.01) {
      for (let i = 0; i < SF_TARGETS.length; i++) {
        const t = SF_TARGETS[i];
        if (!t) continue;
        // Once the blades snap back, a dummy spins round on its post; the boulders rock.
        const after = q > SF_PULLED ? springAt(sfSec(q, SF_PULLED), 2.2 + 0.3 * i, 3) : 0;
        const held = pierced && q < SF_PULLED ? 1.2 * Math.sin(e / 20) : 0;
        const rock = t.kind === 'p33Rock';
        kit.back(t.kind, t.x + wx + held, t.y - body.y, rock ? 3 * after : 16 * after, t.s, rowOn, rock ? 1 : Math.cos(after * 2.6));
        if (pierced) kit.back('p33Hole', t.x + t.ax + wx, t.ay - body.y, 0, 1.4 * t.s, rowOn);
      }
    }

    // ── the hands ──
    const raise = smoothstep(SF_RAISE, SF_AIM, q) * (1 - smoothstep(SF_PULLED, SF_TURN - 0.02, q));
    const turn = smoothstep(SF_TURN - 0.03, SF_TURN, q) * (1 - smoothstep(SF_BACK + 0.04, SF_NAILS - 0.01, q));
    const nails = smoothstep(SF_NAILS - 0.02, SF_NAILS + 0.01, q);
    // The right of the picture: on its hip, then raised to the row; later, up to its lips.
    const hx = lerp(26, SF_HAND.x, raise);
    const hy = lerp(8, SF_HAND.y, raise) + (raise > 0.9 && q < SF_SHOOT ? 0.6 * Math.sin(e / 90) : 0);
    if (nails > 0.01) kit.front('p33Glove', lerp(26, 29, nails), lerp(8, 12, nails), lerp(0, -70, nails), lerp(0.5, 0.85, nails));
    else if (raise > 0.05) kit.front('p33Glove', hx, hy, lerp(30, 4, raise), lerp(0.5, 1.15, raise));
    else kit.hand(26, 8);
    // The left: on its hip, then held out to the pillar.
    const lx = lerp(-26, -34, turn);
    const ly = lerp(8, -12, turn);
    if (turn > 0.05) kit.front('p33Glove', lx, ly, lerp(60, 0, turn), lerp(0.5, 1.15, turn), 1, -1);
    else kit.hand(-26, 8);

    // The fingertips glint as the hand comes up.
    if (kit.once('glint', SF_AIM - 0.01)) {
      for (let i = 0; i < 5; i++) {
        const tip = P33_TIPS[i];
        if (tip) kit.spawn({ kind: 'glint', life: 420, x: SF_HAND.x + tip.x * 1.15, y: SF_HAND.y + tip.y * 1.15, scale0: 0.3, scale1: 1, spin: 200 });
      }
      kit.shout('スッ', 14, -46, 8, 'fxPurple', 1, 700);
    }

    // ── the volley: five blades across the picture, held, snapped back ──
    const out = q < SF_SHOOT ? 0 : q < SF_HIT ? (q - SF_SHOOT) / (SF_HIT - SF_SHOOT) : q < SF_PULL ? 1 : q < SF_PULLED ? 1 - (q - SF_PULL) / (SF_PULLED - SF_PULL) : 0;
    if (out > 0.001) {
      for (let i = 0; i < 5; i++) {
        const tip = P33_TIPS[i];
        const t = SF_TARGETS[4 - i];
        if (!tip || !t) continue;
        const x0 = SF_HAND.x + tip.x * 1.15;
        const y0 = SF_HAND.y + tip.y * 1.15;
        const x1 = t.x + t.ax + 16 + wx;
        const y1 = t.ay - body.y;
        const len = Math.hypot(x1 - x0, y1 - y0);
        const rot = Math.atan2(y1 - y0, x1 - x0) * DEG_OF;
        const quiver = q > SF_HIT && q < SF_PULL ? 0.4 * Math.sin(e / 18 + i) : 0;
        kit.front('p33Spear', x0, y0 + quiver, rot, 1.4, 1, (len * out) / 100 / 1.4);
        if (q < SF_HIT + 0.004) kit.front('p33SpearSmear', x0, y0, rot, 1.4, 0.8, (len * out) / 100 / 1.4);
      }
    }
    kit.flash(0.6 * bell(q, SF_HIT, SF_HIT + 0.001, SF_HIT + 0.004, SF_HIT + 0.007));
    if (kit.once('hit', SF_HIT)) {
      kit.jolt(5);
      kit.shout('ズドドドッ', 96, -60, -8, 'fxPurple', 1.7, 1_000);
      for (let i = 0; i < SF_TARGETS.length; i++) {
        const t = SF_TARGETS[i];
        if (!t) continue;
        const rock = t.kind === 'p33Rock';
        for (let j = 0; j < 3; j++) {
          kit.spawn({ kind: rock ? 'p33Chip' : 'dust', life: rock ? 2_400 : 700, x: t.x + t.ax + 6 + wx, y: t.ay - body.y, vx: 30 + 80 * kit.random(), vy: -60 - 90 * kit.random(), gravity: rock ? 560 : 0, floor: rock ? ground : undefined, bounce: 0.4, drag: rock ? 0 : 3, spin: 400 * kit.flip(), scale0: rock ? 1 + 0.5 * kit.random() : 1.2, scale1: rock ? 0.9 : 2.4 });
        }
        kit.spawn({ kind: 'glint', life: 300, x: t.x + t.ax + wx, y: t.ay - body.y, scale0: 0.6, scale1: 1.8, spin: 200 });
      }
    }
    if (kit.once('shk', SF_PULL)) {
      kit.shout('シュッ', 40, -46, 8, 'fxWhite', 1.3, 700);
      kit.jolt(1.5);
    }

    // ── the pillar: standing; the sweep through it; the slices sliding off ──
    const pillarOn = smoothstep(SF_TURN - 0.03, SF_TURN, q) * (1 - smoothstep(0.93, 0.97, q));
    if (pillarOn > 0.01) {
      const px = SF_PILLAR_X + wx;
      if (q < SF_SWEPT) kit.back('p33Pillar', px, ground, 0, SF_PILLAR_S, pillarOn);
      else {
        for (let i = 0; i < 6; i++) {
          const c = P33_PIECE_C[i];
          const kind = SF_PIECES[i];
          if (!c || !kind) continue;
          let x = c.x;
          let y = c.y;
          let r = 0;
          const toss = SF_PIECE_TOSS[i];
          if (toss && q > SF_FALL + toss.at) {
            tossAt(sfSec(q, SF_FALL + toss.at), { x: c.x, y: c.y, vx: toss.vx, vy: toss.vy, gravity: 520, floor: -5, bounce: 0.28, grip: 0.5, spin: toss.spin }, FLIGHT);
            x = FLIGHT.x;
            y = FLIGHT.y;
            r = FLIGHT.rot;
            if (FLIGHT.bounces > 0 && kit.once(`piece${i}`, SF_FALL)) {
              kit.jolt(i === 0 ? 4 : 2.5);
              kit.spawn({ kind: 'dust', life: 900, x: px + x * SF_PILLAR_S, y: ground - 3, vx: 30 * kit.flip(), vy: -14, drag: 3, scale0: 1.6, scale1: 3.4 });
            }
          } else if (q > SF_BACK && toss) {
            // A tremor along each cut before they part.
            x += 0.5 * Math.sin(e / 16 + i);
          }
          kit.back(kind, px + x * SF_PILLAR_S, ground + y * SF_PILLAR_S, r, SF_PILLAR_S, pillarOn);
        }
      }
    }
    // The sweep: the blades swing down through the pillar in a blink, hang there, snap back.
    const sweepOut = q < SF_SWEEP ? 0 : q < SF_SWEPT ? (q - SF_SWEEP) / (SF_SWEPT - SF_SWEEP) : q < SF_BACK ? 1 : q < SF_BACK + 0.01 ? 1 - (q - SF_BACK) / 0.01 : 0;
    if (sweepOut > 0.001) {
      for (let i = 0; i < 5; i++) {
        const tip = P33_TIPS[i];
        const cut = P33_PILLAR_CUTS[i];
        if (!tip || cut === undefined) continue;
        const x0 = lx - tip.x * 1.15;
        const y0 = ly + tip.y * 1.15;
        const x1 = SF_PILLAR_X + wx - 30;
        const y1 = ground + cut * SF_PILLAR_S + ((cut - P33_PILLAR_HAND.y) * 30) / P33_PILLAR_HAND.x;
        const len = Math.hypot(x1 - x0, y1 - y0);
        const final = Math.atan2(y1 - y0, x1 - x0) * DEG_OF;
        // Swinging round from straight up to where it cuts.
        const rot = q < SF_SWEPT ? lerp(final + 70, final, sweepOut) : final;
        kit.front('p33Spear', x0, y0, rot, 1.2, 1, (len * Math.min(1, 0.5 + sweepOut)) / 100 / 1.2);
        if (q < SF_SWEPT + 0.006) kit.front('p33SpearSmear', x0, y0, rot + 6, 1.2, 0.7, len / 100 / 1.2);
      }
    }
    kit.flash(0.5 * bell(q, SF_SWEPT, SF_SWEPT + 0.001, SF_SWEPT + 0.004, SF_SWEPT + 0.007));
    if (kit.once('sweep', SF_SWEPT)) {
      kit.jolt(4);
      kit.shout('ザンッ', -66, -74, -8, 'fxPurple', 1.6, 900);
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'p33Chip', life: 2_000, x: SF_PILLAR_X + wx + 10 * (kit.random() - 0.5), y: ground - 14 - 50 * kit.random(), vx: -30 - 60 * kit.random(), vy: -50 - 60 * kit.random(), gravity: 560, floor: ground, bounce: 0.4, spin: 400 * kit.flip(), scale0: 0.9, scale1: 0.8 });
    }
    if (kit.once('shk2', SF_BACK)) kit.shout('シャキン', -40, -48, -8, 'fxWhite', 1.1, 700);
    if (kit.once('fall', SF_FALL + 0.01)) kit.shout('ガラガラッ', -80, -40, -6, 'paper', 1.2, 1_000);

    // ── the nails: a breath blown across the fingertips, a glint ──
    if (q > SF_NAILS + 0.03 && q < 0.95 && kit.every(220, 't16')) {
      kit.spawn({ kind: 'puff', life: 600, x: 6, y: 12, vx: 40, vy: -4, drag: 2, scale0: 0.35, scale1: 0.8 });
    }
    if (kit.once('blow', SF_NAILS + 0.03)) kit.shout('ふっ', 30, -36, 8, 'paper', 1, 900);
    if (kit.once('shine', SF_NAILS + 0.08)) {
      for (let i = 0; i < 3; i++) kit.spawn({ kind: 'glint', life: 600, x: 16 + 6 * i, y: -6 - 3 * i, scale0: 0.3, scale1: 1.2, spin: 160 });
    }

    const smirk: [number, number, number] = [0.08, 0.7, 1];
    const mouth: [number, number] | [number, number, number] = q > SF_NAILS + 0.02 && q < 0.95 ? [0.3, 0] : smirk;
    return { mouth, head: 'p33SideFringe' };
  },
};

// ── the housewife's throws ──────────────────────────────────────────────────

const TH_MS = 8_000;
const TH_CHARGE = 0.04;
const TH_GRAB = 0.16;
const TH_THROW = 0.175;
const TH_SLAM = 0.23;
const TH_UP = 0.33;
const TH_UPPED = 0.37;
const TH_CHARGE2 = 0.41;
const TH_GRAB2 = 0.46;
const TH_THROW2 = 0.475;
const TH_SLAM2 = 0.53;
const TH_UP2 = 0.57;
const TH_KICK = 0.625;
const TH_DUST = 0.69;
const TH_LINE = 0.71;
const TH_COUGH = 0.8;
const TH_HUSBAND = 0.855;
const TH_HELD = 0.895;
/** The bear: how big, where it stands, where it lands each time (world x). */
const TH_BEAR_S = 1;
const TH_BEAR_Y = 26 - 50;
const TH_START_X = 150;
const TH_GRAB_X = 52;
const TH_LAND1 = -84;
const TH_GRAB2_X = -52;
const TH_LAND2 = 84;
/** Kicked away: up and off to the right, spinning, shrinking into the sky; gone after `TH_GONE` seconds, inside the wide shot. */
const TH_FLY = { x: TH_LAND2, y: TH_BEAR_Y, vx: 40, vy: -430, gravity: 200, spin: 900 };
const TH_GONE = 0.56;
const TH_ARC = { x: 0, y: 0 };
const thSec = (q: number, at: number): number => ((q - at) * TH_MS) / 1000;

/**
 * Where the bear is and how it lies: charging in, flung over its shoulder,
 * flat in the crater, up again, charging back, flung the other way, kicked
 * into the sky. Writes into `TH_BEAR`.
 */
const TH_BEAR = { x: 0, y: 0, rot: 0, sx: 1, dizzy: false, on: true };
function thBear(q: number): void {
  const b = TH_BEAR;
  b.dizzy = false;
  b.on = true;
  b.sx = 1;
  b.rot = 0;
  b.y = TH_BEAR_Y;
  if (q < TH_GRAB) {
    // Charging in from the right, bounding.
    const f = smoothstep(TH_CHARGE, TH_GRAB, q);
    b.x = lerp(TH_START_X, TH_GRAB_X, f);
    b.y = TH_BEAR_Y - 5 * Math.abs(Math.sin(q * 90)) * (f < 1 ? 1 : 0);
    b.rot = -6;
  } else if (q < TH_THROW) {
    b.x = TH_GRAB_X;
    b.rot = -10;
  } else if (q < TH_SLAM) {
    // Over its shoulder: a high arc right over its head, turning over.
    const f = (q - TH_THROW) / (TH_SLAM - TH_THROW);
    const ease = f * f * (3 - 2 * f) * 0.4 + f * 0.6;
    arcAt(ease, TH_GRAB_X, TH_BEAR_Y, TH_LAND1, TH_BEAR_Y + 8, 120, TH_ARC);
    b.x = TH_ARC.x;
    b.y = TH_ARC.y;
    b.rot = -10 - 170 * ease;
  } else if (q < TH_UP) {
    // Upside down in the crater, legs kicking.
    b.x = TH_LAND1;
    b.y = TH_BEAR_Y + 8;
    b.rot = -180 + 4 * Math.sin(q * 400);
    b.dizzy = true;
  } else if (q < TH_CHARGE2) {
    // Rolls back onto its feet and shakes its head.
    const f = smoothstep(TH_UP, TH_UPPED, q);
    b.x = TH_LAND1;
    b.y = TH_BEAR_Y + 8 * (1 - f);
    b.rot = lerp(-180, -360, f) + (q > TH_UPPED ? 6 * Math.sin(q * 300) : 0);
    b.dizzy = q < TH_UPPED + 0.02;
    b.sx = -1;
  } else if (q < TH_GRAB2) {
    // Charging back from the left.
    const f = smoothstep(TH_CHARGE2, TH_GRAB2, q);
    b.x = lerp(TH_LAND1, TH_GRAB2_X, f);
    b.y = TH_BEAR_Y - 4 * Math.abs(Math.sin(q * 90));
    b.rot = 6;
    b.sx = -1;
  } else if (q < TH_THROW2) {
    b.x = TH_GRAB2_X;
    b.rot = 10;
    b.sx = -1;
  } else if (q < TH_SLAM2) {
    const f = (q - TH_THROW2) / (TH_SLAM2 - TH_THROW2);
    const ease = f * f * (3 - 2 * f) * 0.4 + f * 0.6;
    arcAt(ease, TH_GRAB2_X, TH_BEAR_Y, TH_LAND2, TH_BEAR_Y + 8, 120, TH_ARC);
    b.x = TH_ARC.x;
    b.y = TH_ARC.y;
    b.rot = 10 + 170 * ease;
    b.sx = -1;
  } else if (q < TH_UP2) {
    b.x = TH_LAND2;
    b.y = TH_BEAR_Y + 8;
    b.rot = 180 + 4 * Math.sin(q * 400);
    b.sx = -1;
    b.dizzy = true;
  } else if (q < TH_KICK) {
    // Up again, wobbling, seeing stars, facing it.
    const f = smoothstep(TH_UP2, TH_UP2 + 0.03, q);
    b.x = TH_LAND2;
    b.y = TH_BEAR_Y + 8 * (1 - f);
    b.rot = lerp(180, 360, f) + 8 * Math.sin(q * 160);
    b.dizzy = true;
  } else {
    const t = thSec(q, TH_KICK);
    b.x = TH_FLY.x + TH_FLY.vx * t;
    b.y = TH_FLY.y + TH_FLY.vy * t + 0.5 * TH_FLY.gravity * t * t;
    b.rot = TH_FLY.spin * t;
    b.dizzy = true;
    b.on = t < TH_GONE;
  }
}

/**
 * The housewife's throws. Dreadlocks tied back, an apron on, one hand on its
 * hip; a huge bear comes charging. It takes the bear by one arm, one-handed,
 * and flings it right over its shoulder: the bear turns over in the air and
 * slams down head-first into a crater. The bear rolls up, shakes its head and
 * charges again from the other side; the other hand, the same throw, the
 * other way. The bear staggers up seeing stars, and a kick sends it spinning
 * off into the sky, a twinkle. It dusts off its hands: "a housewife!" Then a
 * cough, and another: a little puff each time. Its huge bearded husband comes
 * running in, worried sick, and holds it up; it leans on him, sheepish.
 */
const teacherHipThrow: SuperpowerDef = {
  title: 'Teacher Hip Throw',
  ms: TH_MS,
  pose(p, { q, e, k }) {
    const calm = bell(q, 0, 0.03, TH_GRAB - 0.01, TH_GRAB);
    const throw1 = bell(q, TH_GRAB, TH_THROW, TH_SLAM, TH_SLAM + 0.02);
    const throw2 = bell(q, TH_GRAB2, TH_THROW2, TH_SLAM2, TH_SLAM2 + 0.02);
    const wait = bell(q, TH_SLAM + 0.02, TH_SLAM + 0.04, TH_GRAB2 - 0.01, TH_GRAB2);
    const kick = bell(q, TH_KICK - 0.02, TH_KICK, TH_KICK + 0.03, TH_KICK + 0.05);
    const proud = bell(q, TH_DUST, TH_DUST + 0.01, TH_COUGH - 0.005, TH_COUGH + 0.005);
    const cough = bell(q, TH_COUGH, TH_COUGH + 0.006, TH_HELD, TH_HELD + 0.02);
    const held = bell(q, TH_HELD, TH_HELD + 0.02, 0.97, 1);
    // Calm: a level look, a little smile, unimpressed.
    blend(p, halfLid, 0.7 * calm * k);
    p.gazeX = lerp(p.gazeX, 0.8, calm * k);
    // The throws: down low, then a hard twist over the shoulder.
    const turn1 = smoothstep(TH_THROW, TH_SLAM, q);
    blend(p, fierce, throw1 * k);
    p.y += 3 * throw1 * k;
    p.rot -= 18 * Math.sin(Math.PI * turn1) * throw1 * k;
    p.stretch -= 0.08 * throw1 * k;
    p.gazeX = lerp(p.gazeX, lerp(1, -1, turn1), throw1 * k);
    p.gazeY = lerp(p.gazeY, -0.6 * Math.sin(Math.PI * turn1), throw1 * k);
    const turn2 = smoothstep(TH_THROW2, TH_SLAM2, q);
    blend(p, fierce, throw2 * k);
    p.y += 3 * throw2 * k;
    p.rot += 18 * Math.sin(Math.PI * turn2) * throw2 * k;
    p.stretch -= 0.08 * throw2 * k;
    p.gazeX = lerp(p.gazeX, lerp(-1, 1, turn2), throw2 * k);
    p.gazeY = lerp(p.gazeY, -0.6 * Math.sin(Math.PI * turn2), throw2 * k);
    // Waiting for it to get up: arms folded, cool.
    blend(p, halfLid, 0.8 * wait * k);
    p.gazeX = lerp(p.gazeX, -0.9, wait * k);
    // The kick: a hop and a lean.
    blend(p, fierce, kick * k);
    p.y -= 8 * kick * k;
    p.rot -= 14 * kick * k;
    // Proud: chin up, eyes shut, a grin.
    blend(p, happy, proud * k);
    p.rot -= 4 * proud * k;
    p.stretch += 0.04 * proud * k;
    // The cough: doubled over, eyes screwed shut, jerking with each cough.
    blend(p, squeeze, cough * k);
    const hack = Math.max(0, Math.sin(e / 70));
    p.y += (3 + 2 * hack) * cough * k;
    p.rot += (6 + 4 * hack) * cough * k;
    p.stretch -= 0.06 * cough * k;
    p.x -= 4 * held * k;
    // Held up by him: leaning on him, sheepish, pink.
    blend(p, happy, 0.6 * held * k);
    p.blush += 0.8 * held * k;
    p.rot -= 10 * held * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const ground = 26 - body.y;

    // ── the shots: wide on the charge and both throws; with the kick and the twinkle; closer for the line, the cough and the husband ──
    // The wide shot holds through the kick and the twinkle; the push in is slow and comes with the
    // cough and the husband.
    const push = smoothstep(TH_COUGH - 0.02, TH_HUSBAND + 0.015, q);
    kit.camera(lerp(0.56, 0.95, push), lerp(8, -22, push));

    // The look: dreadlocks tied back, an apron.
    kit.back('p33Dreads', 0, 0, 2 * Math.sin(e / 300) - 8 * (q > TH_THROW && q < TH_SLAM ? Math.sin(Math.PI * (q - TH_THROW) / (TH_SLAM - TH_THROW)) : 0), 1, 1);
    kit.front('p33Apron', 0, 0, 0, 1, 1);

    // ── the craters, left where it came down ──
    const craters = 1 - smoothstep(0.94, 0.98, q);
    if (q > TH_SLAM) kit.back('p33Crater', TH_LAND1 + wx, ground, 0, 1, craters);
    if (q > TH_SLAM2) kit.back('p33Crater', TH_LAND2 + wx, ground, 0, 1, craters);

    // ── the bear ──
    thBear(q);
    const bearOn = smoothstep(TH_CHARGE - 0.03, TH_CHARGE, q);
    if (TH_BEAR.on && bearOn > 0.01) {
      // Kicked into the sky it shrinks away to a speck.
      const away = q > TH_KICK ? 1 - 0.8 * smoothstep(0, TH_GONE, thSec(q, TH_KICK)) : 1;
      kit.front(TH_BEAR.dizzy ? 'p33BearDizzy' : 'p33Bear', TH_BEAR.x + wx, TH_BEAR.y - body.y, TH_BEAR.rot, TH_BEAR_S * away, bearOn, TH_BEAR.sx);
      if (TH_BEAR.dizzy && q < TH_KICK) {
        // Stars round its head (its head is 30 above its middle, turned with it).
        const a = (TH_BEAR.rot * Math.PI) / 180;
        const hx = TH_BEAR.x + wx + 30 * Math.sin(a) * TH_BEAR.sx;
        const hy = TH_BEAR.y - body.y - 30 * Math.cos(a);
        for (let i = 0; i < 3; i++) {
          const s = e / 200 + (i * Math.PI * 2) / 3;
          kit.front('dizzyStar', hx + 16 * Math.cos(s), hy - 6 + 5 * Math.sin(s), 0, 1.4);
        }
      }
    }
    if (q > TH_CHARGE && q < TH_GRAB && kit.every(130, 't17')) kit.spawn({ kind: 'dust', life: 600, x: TH_BEAR.x + wx + 20, y: ground - 2, vx: 30, vy: -10, drag: 3, scale0: 1.4, scale1: 3 });
    if (kit.once('rush', TH_CHARGE + 0.01)) kit.shout('ドドドドド', 80, -90, 6, 'paper', 1.4, 1_100);
    if (kit.once('roar', TH_CHARGE + 0.05)) kit.shout('ガオォッ!', 110, -130, 8, 'fxBrown', 1.4, 900);

    // ── the hands: on the hip; gripping its arm through each throw; folded; dusting off; to its mouth ──
    const grip1 = q > TH_GRAB - 0.004 && q < TH_SLAM + 0.006;
    const grip2 = q > TH_GRAB2 - 0.004 && q < TH_SLAM2 + 0.006;
    if (grip1 || grip2) {
      // The hand rides with the bear's near arm, over its head and down the far side.
      const f = grip1 ? smoothstep(TH_THROW, TH_SLAM, q) : smoothstep(TH_THROW2, TH_SLAM2, q);
      const side = grip1 ? 1 : -1;
      const a = Math.PI * f;
      kit.hand(side * 28 * Math.cos(a), -12 - 26 * Math.sin(a));
      kit.hand(-side * 24, 6);
    } else if (q > TH_KICK - 0.03 && q < TH_KICK + 0.05) {
      kit.hand(-26, -12);
      kit.hand(-14, -24);
    } else if (q > TH_DUST && q < TH_COUGH) {
      // Dusting off: one palm brushing across the other.
      const brush = Math.sin(e / 55);
      kit.hand(-6 + 6 * brush, 10);
      kit.hand(6, 13);
    } else if (q > TH_COUGH && q < TH_HELD) {
      kit.hand(-6, 13);
      kit.hand(22, 8);
    } else if (q > TH_SLAM && q < TH_GRAB2) {
      // Arms folded while it waits.
      kit.hand(-9, 15);
      kit.hand(9, 15);
    } else {
      kit.hand(24, 8);
      kit.hand(-24, 8);
    }
    if (kit.once('grab', TH_GRAB)) {
      kit.jolt(2);
      kit.shout('ガシッ', 30, -48, 8, 'paper', 1.2, 700);
    }
    if (kit.once('grab2', TH_GRAB2)) {
      kit.jolt(2);
      kit.shout('ガシッ', -30, -48, -8, 'paper', 1.2, 700);
    }
    if (q > TH_THROW && q < TH_SLAM && kit.every(40, 't18')) kit.spawn({ kind: 'p33Speed', life: 160, x: TH_BEAR.x + wx, y: TH_BEAR.y - body.y, rot0: TH_BEAR.rot + 90, scale0: 0.9, scale1: 0.6 });
    if (q > TH_THROW2 && q < TH_SLAM2 && kit.every(40, 't19')) kit.spawn({ kind: 'p33Speed', life: 160, x: TH_BEAR.x + wx, y: TH_BEAR.y - body.y, rot0: TH_BEAR.rot - 90, scale0: 0.9, scale1: 0.6 });

    // ── the slams: a white frame, a jolt, the crater, the dirt thrown up and raining back ──
    const slam = (name: string, at: number, x: number): void => {
      kit.flash(bell(q, at, at + 0.001, at + 0.005, at + 0.008));
      if (!kit.once(name, at)) return;
      kit.jolt(9);
      kit.shout('ドォン!!', x + wx - 30, -110, -8, 'paper', 2, 750);
      kit.spawn({ kind: 'shockRing', life: 480, x: x + wx, y: ground - 6, scale0: 0.6, scale1: 2.8 });
      const life = Math.min(2_800, (0.97 - at) * TH_MS);
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: i % 3 === 0 ? 'p33Chip' : 'pebble', life, x: x + wx + side * (10 + 20 * kit.random()), y: ground - 6, vx: side * (40 + 110 * kit.random()), vy: -140 - 160 * kit.random(), gravity: 600, floor: ground, bounce: 0.35, spin: 400 * side, scale0: 1.2 + 0.8 * kit.random(), scale1: 1.1 });
      }
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'dust', life: 1_400, x: x + wx + 50 * (kit.random() - 0.5), y: ground - 6, vx: 60 * (kit.random() - 0.5), vy: -30 - 30 * kit.random(), drag: 2.4, scale0: 3, scale1: 6 });
    };
    slam('slam1', TH_SLAM, TH_LAND1);
    slam('slam2', TH_SLAM2, TH_LAND2);
    if (kit.once('beckon', TH_SLAM + 0.06)) kit.shout('ふん', 18, -46, 8, 'paper', 1.1, 800);

    // ── the kick: a leg shoots out, the bear goes spinning off into the sky, a twinkle ──
    const leg = bell(q, TH_KICK - 0.012, TH_KICK - 0.004, TH_KICK + 0.03, TH_KICK + 0.045);
    if (leg > 0.01) {
      const reach = lerp(16, 40, smoothstep(TH_KICK - 0.012, TH_KICK, q));
      kit.front('p08Leg', reach, 10, -8, 0.55 * leg + 0.1, 1);
      kit.front('p08KickFoot', reach, 10, -8, 1.3, leg);
      if (q > TH_KICK - 0.004 && q < TH_KICK + 0.02) kit.front('p08KickTrail', reach - 4, 6, -30, 0.8, 0.8);
    }
    kit.flash(bell(q, TH_KICK, TH_KICK + 0.001, TH_KICK + 0.004, TH_KICK + 0.007));
    if (kit.once('kick', TH_KICK)) {
      kit.jolt(6);
      kit.shout('ドカッ!', 24, -62, 8, 'paper', 1.6, 800);
      kit.spawn({ kind: 'shockRing', life: 360, x: 52, y: 0, scale0: 0.4, scale1: 1.6 });
    }
    if (kit.once('twinkle', TH_KICK + (TH_GONE * 1000) / TH_MS)) {
      // Where the bear vanished.
      kit.spawn({ kind: 'glint', life: 700, x: TH_BEAR.x + wx, y: TH_BEAR.y - body.y, scale0: 0.6, scale1: 2.6, spin: 200 });
      kit.shout('キラーン', TH_BEAR.x + wx - 50, TH_BEAR.y - body.y - 10, 8, 'fxGold', 1.1, 800);
    }

    // ── the line, the dusting off ──
    if (q > TH_DUST && q < TH_COUGH && kit.every(120, 't20')) kit.spawn({ kind: 'dust', life: 600, x: 0, y: 12, vx: 30 * kit.flip(), vy: -20, drag: 3, scale0: 0.6, scale1: 1.4 });
    if (kit.once('pat', TH_DUST + 0.005)) kit.shout('パンパン', -40, -38, -8, 'paper', 1, 700);
    if (kit.once('line', TH_LINE)) {
      kit.jolt(2);
      kit.shout('主婦だ!', 26, -54, 8, 'fxRed', 1.7, 1_400);
    }

    // ── the cough: a puff each time, no more ──
    if (kit.once('cough1', TH_COUGH + 0.005)) kit.shout('ゴホッ', 24, -36, 8, 'paper', 1.1, 700);
    if (kit.once('cough2', TH_COUGH + 0.03)) kit.shout('ゴホッ', 34, -50, 10, 'paper', 0.95, 700);
    if (q > TH_COUGH && q < TH_HELD && kit.every(190, 't21')) kit.spawn({ kind: 'puff', life: 500, x: 6, y: 12, vx: 26, vy: -8, drag: 2.4, scale0: 0.4, scale1: 1 });
    if (kit.once('sweat', TH_COUGH + 0.02)) kit.sweat();

    // ── the husband: huge, bearded, running in from the left, holding it up ──
    const run = smoothstep(TH_HUSBAND - 0.025, TH_HELD, q);
    const husband = smoothstep(TH_HUSBAND - 0.03, TH_HUSBAND - 0.02, q) * (1 - smoothstep(0.975, 0.995, q));
    if (husband > 0.01) {
      const S = 1.5;
      const hx = lerp(-180, -50, run) + wx;
      const hop = run < 1 ? 4 * Math.abs(Math.sin(e / 60)) : 0;
      const hy = ground - 26 * S - hop;
      const lean = run < 1 ? 10 : 4 + 2 * Math.sin(e / 200);
      kit.back('buddy', hx, hy, lean, S, husband);
      kit.back('p33Beard', hx, hy, lean, S, husband);
      // His big hand at its back, holding it up.
      if (run > 0.9) kit.front('hand', -25, 4, 0, 1.7, husband);
      if (run < 1 && kit.every(80, 't22')) kit.spawn({ kind: 'dust', life: 500, x: hx - 30, y: ground - 2, vx: -30, vy: -10, drag: 3, scale0: 1, scale1: 2.2 });
      if (run > 0.6 && kit.every(400, 't23')) kit.spawn({ kind: 'drop', life: 700, x: hx + 26, y: hy - 30, vy: 14, scale0: 1.2, scale1: 1.2 });
    }
    if (kit.once('husband', TH_HUSBAND - 0.01)) kit.shout('大丈夫か!?', -34, -96, -6, 'paper', 1.1, 1_100);

    const mouth: [number, number] | null =
      q < TH_GRAB ? [0.05, 0.5] : (q > TH_THROW && q < TH_SLAM) || (q > TH_THROW2 && q < TH_SLAM2) || (q > TH_KICK - 0.01 && q < TH_KICK + 0.03) ? [0.75, 0] : q > TH_LINE && q < TH_COUGH ? [0.7, 0.6] : q > TH_COUGH && q < TH_HELD ? [0.5 * Math.max(0, Math.sin(e / 70)) + 0.1, 0] : q > TH_HELD ? [0.15, 0.8] : null;
    return { mouth, head: 'p33TeacherHair' };
  },
};

// ── the rooftop marksman ────────────────────────────────────────────────────

const RM_MS = 8_000;
const RM_SCOPE = 0.12;
const RM_BREATH = 0.25;
const RM_STILL = 0.31;
const RM_FIRE = 0.35;
const RM_SHOTS = [0.35, 0.52, 0.59, 0.66] as const;
/** When each lands: the first a long way off, so the bullet is seen crossing; the quick ones at once. */
const RM_HITS = [0.41, 0.524, 0.594, 0.664] as const;
const RM_PUPPY = 0.75;
const RM_PUPPY_AT = 0.81;
const RM_PET = 0.83;
/** The rifle, held at its side and shouldered (from the butt), and where the muzzle is. */
const RM_RIFLE = { x: 3, y: 6 };
/** The far wall and what stands on it (world x along the wall's top). */
const RM_WALL_X = 160;
const RM_WALL_S = 0.8;
const RM_TARGETS = [
  { x: RM_WALL_X - 18, kind: 'p33Can' },
  { x: RM_WALL_X - 4, kind: 'p33Can' },
  { x: RM_WALL_X + 9, kind: 'p33Can' },
  { x: RM_WALL_X + 20, kind: 'p33Coin' },
] as const;
const RM_WALL_TOP = 26 - 12 * RM_WALL_S;
/** Knocked off the wall when hit: up, back and down behind it. */
const RM_KNOCK = { x: 0, y: 0, vx: 70, vy: -150, gravity: 520, spin: 900 };
const RM_TOSS = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const rmSec = (q: number, at: number): number => ((q - at) * RM_MS) / 1000;

/**
 * The marksman on the roof. Short fair hair clipped up at the back, it
 * kneels at the edge of a roof, a long rifle shouldered, the town's roofs far
 * off. Through the sight: a round field, fine crosshairs drifting over a tin
 * can on a wall a long way away. It breathes out; the crosshairs settle; a
 * held beat. Bang: the flash, the kick, the brass case spinning out and
 * bouncing on the roof. Wide: far, far away the can leaps off the wall. Three
 * more, quick: the bolt worked, a shot, a case, a hit; the last a coin, sent
 * spinning with a glint. Then a black-and-white puppy comes running up, and it
 * lays the rifle down and pets it, with a gentle smile.
 */
const rooftopMarksmanship: SuperpowerDef = {
  title: 'Rooftop Marksmanship',
  ms: RM_MS,
  pose(p, { q, k }) {
    const aim = bell(q, 0, 0.04, RM_PUPPY, RM_PUPPY + 0.03);
    const breath = bell(q, RM_BREATH, RM_BREATH + 0.02, RM_STILL, RM_STILL + 0.01);
    const pet = bell(q, RM_PET - 0.02, RM_PET + 0.01, 0.97, 1);
    // Kneeling: low and steady, its cheek to the stock, one eye along the sight.
    p.y += 3 * aim * k;
    p.stretch -= 0.06 * aim * k;
    blend(p, halfLid, 0.5 * aim * k);
    blend(p, fierce, 0.25 * aim * k);
    p.wink = lerp(p.wink, 0.85, aim * (1 - pet) * k);
    p.gazeX = lerp(p.gazeX, 1, aim * k);
    p.rot += 3 * aim * k;
    // The breath out: a gentle sink.
    p.y += 1.4 * breath * k;
    p.stretch -= 0.03 * breath * k;
    // Each shot kicks it back, and it settles.
    for (const at of RM_SHOTS) {
      if (q > at) {
        const s = springAt(rmSec(q, at), 3, 7);
        p.x -= 2.6 * s * aim * k;
        p.rot -= 4 * s * aim * k;
      }
    }
    // The puppy: a look down, a gentle smile.
    p.gazeX = lerp(p.gazeX, 0.6, pet * k);
    p.gazeY = lerp(p.gazeY, 0.5, pet * k);
    blend(p, happy, pet * k);
    p.blush += 0.6 * pet * k;
    p.rot -= 6 * pet * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const ground = 26 - body.y;

    // ── the shots: on it at the ledge; the sight; wide on the far wall for the hits; on it and the puppy ──
    // The cut to the wide shot is hidden in the first shot's impact frame; the push in on the puppy is slow.
    if (q < RM_FIRE) kit.camera(1.02, 22);
    else if (q < RM_PUPPY - 0.02) kit.camera(0.5, 68);
    else {
      const f = smoothstep(RM_PUPPY - 0.02, RM_PUPPY + 0.07, q);
      kit.camera(lerp(0.5, 0.95, f), lerp(68, 14, f));
    }
    kit.flash(0.7 * bell(q, RM_FIRE, RM_FIRE + 0.001, RM_FIRE + 0.004, RM_FIRE + 0.007));
    if (kit.once('cutWide', RM_FIRE)) kit.cut();

    // The look: fair hair clipped up at the back, a uniform collar.
    kit.back('p33HairClip', 0, 0, 0, 1, 1);
    kit.front('p33Uniform', 0, 0, 0, 1, 1);

    // ── the roof it kneels on, the town far off, the wall with the targets ──
    kit.back('p33Skyline', 140 + wx, ground - 4, 0, 1.4, 0.9);
    kit.back('p33Roof', wx + 10, ground, 0, 1.3, 1);
    kit.back('p33FarWall', RM_WALL_X + wx, ground, 0, RM_WALL_S, 1);
    for (let i = 0; i < RM_TARGETS.length; i++) {
      const t = RM_TARGETS[i];
      const hit = RM_HITS[i];
      if (!t || hit === undefined) continue;
      if (q < hit) kit.back(t.kind, t.x + wx, RM_WALL_TOP - body.y, 0, RM_WALL_S, 1);
      else {
        const time = rmSec(q, hit);
        RM_KNOCK.x = t.x;
        RM_KNOCK.y = RM_WALL_TOP;
        RM_KNOCK.vx = 50 + 20 * i;
        tossAt(time, RM_KNOCK, RM_TOSS);
        if (time < 1.2) kit.back(t.kind, RM_TOSS.x + wx, RM_TOSS.y - body.y, RM_TOSS.rot, RM_WALL_S, 1 - smoothstep(0.7, 1.2, time));
      }
      if (kit.once(`hit${i}`, hit)) {
        kit.spawn({ kind: 'glint', life: 380, x: t.x + wx, y: RM_WALL_TOP - 5 - body.y, scale0: 0.6, scale1: 2, spin: 200 });
        for (let j = 0; j < 4; j++) kit.spawn({ kind: 'spark', life: 300, x: t.x + wx, y: RM_WALL_TOP - 5 - body.y, vx: 60 * (kit.random() - 0.3), vy: -60 * kit.random(), drag: 4, scale0: 0.7, scale1: 0.2 });
        kit.shout(i === 3 ? 'チーン' : 'カン!', t.x + wx - 6, -40 - 10 * (i % 2), 6, i === 3 ? 'fxGold' : 'paper', i === 0 ? 1.6 : 1.2, 700);
      }
    }

    // ── the rifle: shouldered and aimed; the bolt worked between shots; laid down for the puppy ──
    const down = smoothstep(RM_PUPPY, RM_PUPPY_AT, q);
    let kick = 0;
    for (const at of RM_SHOTS) if (q > at) kick += 4 * Math.max(0, springAt(rmSec(q, at), 4, 9));
    const sway = (1 - smoothstep(RM_BREATH, RM_STILL, q)) * (q < RM_FIRE ? 1 : 0);
    // Laid down for the puppy: swung up and over, and laid flat on the roof beside it.
    const rifleRot = lerp(-1 + 1.2 * Math.sin(e / 300) * sway - kick, -180, down);
    const rx = lerp(RM_RIFLE.x - kick, -12, down);
    const ry = lerp(RM_RIFLE.y, 23, down);
    kit.front('p33Rifle', rx, ry, rifleRot, lerp(1, 0.8, down), 1);
    // The bolt: back and forward again after each shot but the last.
    let cycle = 0;
    for (let i = 0; i < 3; i++) {
      const at = RM_SHOTS[i];
      if (at !== undefined) cycle = Math.max(cycle, bell(q, at + 0.035, at + 0.045, at + 0.05, at + 0.06));
    }
    const bolt = limbPoint(P33_BOLT.x - 8 * cycle, P33_BOLT.y, rx, ry, rifleRot, 1, lerp(1, 0.8, down));
    const bx = bolt.x;
    const by = bolt.y;
    kit.front('p33Bolt', bx, by, rifleRot, lerp(1, 0.8, down), 1);
    const muzzle = limbPoint(P33_MUZZLE.x, P33_MUZZLE.y, rx, ry, rifleRot, 1);
    const mx = muzzle.x;
    const my = muzzle.y;
    // Hands: one on the grip, one under the fore-end; then one on the puppy.
    if (q < RM_PET) {
      const grip = limbPoint(20, 4, rx, ry, rifleRot, 1);
      kit.hand(grip.x, grip.y);
      const fore = limbPoint(48, 3, rx, ry, rifleRot, 1);
      kit.hand(fore.x - 3 * cycle, fore.y);
    } else {
      kit.hand(-20, 14);
      kit.hand(54 + 2.4 * Math.sin(e / 110), -5 + 2 * Math.abs(Math.sin(e / 110)));
    }

    // ── each shot: the flash, smoke, the case flung out to bounce on the roof ──
    for (let i = 0; i < RM_SHOTS.length; i++) {
      const at = RM_SHOTS[i];
      if (at === undefined) continue;
      const flash = bell(q, at, at + 0.001, at + 0.004, at + 0.008);
      if (flash > 0.01) kit.front('p33Muzzle', mx, my, rifleRot, i === 0 ? 1.6 : 1.3, flash);
      // The bullet's line across to the wall, for a frame or two (in the wide shot).
      if (i > 0 && flash > 0.01) {
        const t = RM_TARGETS[i];
        if (t) {
          const tx = t.x + wx;
          const ty = RM_WALL_TOP - 5 - body.y;
          kit.front('p33Tracer', mx, my, (Math.atan2(ty - my, tx - mx) * 180) / Math.PI, 1, flash, Math.hypot(tx - mx, ty - my) / 100);
        }
      }
      if (kit.once(`bang${i}`, at)) {
        kit.jolt(i === 0 ? 4 : 2.5);
        kit.shout(i === 0 ? 'ダァン!!' : 'ダン!', mx - 10 + 6 * i, -48 - 8 * i, 6, 'paper', i === 0 ? 1.7 : 1.2, 700);
        kit.spawn({ kind: 'smokePuff', life: 900, x: mx + 4, y: my - 2, vx: 20, vy: -14, drag: 2, scale0: 0.5, scale1: 1.4 });
      }
      if (i === 0 && q > at && q < (RM_HITS[0] ?? at)) {
        // The first bullet, seen crossing the whole distance.
        const t = RM_TARGETS[0];
        if (t) {
          const f = (q - at) / ((RM_HITS[0] ?? at) - at);
          const tx = t.x + wx;
          const ty = RM_WALL_TOP - 5 - body.y;
          const ang = Math.atan2(ty - my, tx - mx);
          kit.front('p33Tracer', lerp(mx, tx, f) - 34 * Math.cos(ang), lerp(my, ty, f) - 34 * Math.sin(ang), (ang * 180) / Math.PI, 1, 1, 0.36);
        }
      }
      if (i < 3 && kit.once(`case${i}`, at + 0.045)) {
        kit.spawn({ kind: 'p33Shell', life: Math.min(2_600, (0.97 - at) * RM_MS), x: bx, y: by - 2, vx: -50 - 30 * kit.random(), vy: -140 - 40 * kit.random(), gravity: 640, floor: ground - 1, bounce: 0.5, spin: 1_100 * kit.flip(), scale0: 1.4, scale1: 1.4 });
        kit.shout('チャキ', bx - 10, -30, -6, 'paper', 0.8, 600);
      }
      if (i < 3 && kit.once(`clink${i}`, at + 0.085)) kit.shout('チャリーン', -46, -10, -6, 'fxGold', 0.75, 700);
    }
    // The last shot's case too, worked out after the hit.
    if (kit.once('case3', 0.72)) {
      kit.spawn({ kind: 'p33Shell', life: 1_800, x: bx, y: by - 2, vx: -60, vy: -150, gravity: 640, floor: ground - 1, bounce: 0.5, spin: 1_100, scale0: 1.4, scale1: 1.4 });
    }

    // ── the sight: a round close view, the can far off, crosshairs drifting, then held dead still ──
    const scope = bell(q, RM_SCOPE - 0.01, RM_SCOPE, RM_FIRE, RM_FIRE + 0.001);
    if (scope > 0.01) {
      // High above it, clear of its face, a touch smaller so it sits inside the close shot.
      const sc = 0.8;
      const sx = 22 + wx;
      const sy = -98 - body.y;
      const drift = 1 - smoothstep(RM_BREATH, RM_STILL, q);
      const dx = (6 * Math.sin(e / 410) + 3 * Math.sin(e / 170)) * drift * sc;
      const dy = (4 * Math.sin(e / 530) + 2 * Math.sin(e / 230)) * drift * sc;
      const recoil = q > RM_FIRE ? 14 * sc * Math.min(1, rmSec(q, RM_FIRE) * 8) : 0;
      kit.front('veilDark', sx, sy, 0, 0.45, 0.5 * scope);
      kit.front('p33Scope', sx, sy, 0, sc, scope);
      // Through the sight: the wall and the can, magnified, slipping about under the crosshairs.
      kit.front('p33FarWall', sx + dx, sy + 40 * sc + dy + recoil, 0, 1.6 * sc, scope);
      const t = q < RM_FIRE + 0.004 ? 0 : rmSec(q, RM_FIRE);
      kit.front('p33Can', sx + (-4 + 30 * t) * sc + dx, sy + (21 - 40 * t) * sc + dy + recoil, 300 * t, 2.6 * sc, scope);
    }
    if (kit.once('scope', RM_SCOPE + 0.01)) kit.shout('スッ', -14, -150, -8, 'paper', 0.9, 700);
    if (kit.once('breath', RM_BREATH)) {
      kit.shout('ふぅ…', -26, -40, -6, 'paper', 1, 1_000);
      kit.spawn({ kind: 'puff', life: 700, x: 8, y: 12, vx: 14, vy: -6, drag: 2, scale0: 0.3, scale1: 0.8 });
    }

    // ── the puppy: running up, sitting, its tail going; petted ──
    const pupOn = smoothstep(RM_PUPPY - 0.01, RM_PUPPY, q) * (1 - smoothstep(0.975, 0.995, q));
    if (pupOn > 0.01) {
      const run = smoothstep(RM_PUPPY, RM_PUPPY_AT, q);
      const px = lerp(-150, 36, run);
      const hop = run < 1 ? 2.4 * Math.abs(Math.sin(e / 50)) : 0;
      const tail = run < 1 ? 20 * Math.sin(e / 40) : 26 * Math.sin(e / 70);
      kit.front('p33PuppyTail', px - 10, 22 - hop, tail, 1.25, pupOn);
      kit.front('p33Puppy', px, 19 - hop, run < 1 ? 4 * Math.sin(e / 50) : 0, 1.25, pupOn);
      if (run < 1 && kit.every(90, 't24')) kit.spawn({ kind: 'dust', life: 500, x: px - 12, y: 24, vx: -26, vy: -8, drag: 3, scale0: 0.6, scale1: 1.4 });
      if (q > RM_PET + 0.03 && kit.every(380, 't25')) kit.spawn({ kind: 'heart', life: 900, x: 30 + 10 * (kit.random() - 0.5), y: -6, vx: 6 * kit.flip(), vy: -26, scale0: 0.6, scale1: 1 });
    }
    if (kit.once('woof', RM_PUPPY + 0.01)) kit.shout('ワン!', -70, -36, -6, 'paper', 1.2, 800);
    if (kit.once('woof2', RM_PET + 0.06)) kit.shout('ワンッ♪', 52, -24, 8, 'paper', 0.9, 700);

    const mouth: [number, number] | null = q > RM_PET ? [0.12, 0.9] : q > RM_PUPPY_AT - 0.03 ? [0.05, 0.5] : [0, 0.1];
    return { mouth, head: 'p33SniperHair' };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { armBladeTransmute, proudParentPhotos, destructionArmMark, stretchingSpearFingers, teacherHipThrow, rooftopMarksmanship };
