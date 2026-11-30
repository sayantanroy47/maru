/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/salutes-armour-and-fuses.ts. Beats are written in
 * milliseconds and turned into fractions of the move, so the fast things (a
 * bite, a strike, a flash) keep their real speed however long the move is.
 */
import { asleep, blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { springAt, tossAt } from '../physics';
import { lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

const TAU = Math.PI * 2;

/** Eased with a little overshoot, for things that pop up and settle. */
const popOut = (t: number): number => {
  const u = Math.min(1, Math.max(0, t)) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};

// ── the bite, the bolt and the giant self ────────────────────────────────────

const SHIFT_MS = 8_600;
/** A moment of the shift, in milliseconds, as a fraction of the move. */
const S = (ms: number): number => ms / SHIFT_MS;
const RAISE = S(350);
const AT_MOUTH = S(1_150);
const BITE = S(1_700);
const STRIKE = S(2_050);
/** The hit-stop: everything holds still for a beat at the strike, then the blast. */
const BLAST = S(2_140);
const RISE_FROM = S(2_300);
const RISE_TO = S(3_400);
const EYES_ON = S(3_000);
const REVEAL = S(3_650);
const ROAR_FROM = S(4_000);
const ROAR_TO = S(5_450);
const SLUMP = S(5_650);
const POP = S(6_050);
const APEX = S(6_330);
const LAND = S(6_800);
/** How many times its own size the giant stands. */
const GIANT = 3;
/** Where the small one pops out (the giant's nape) and how high it flies, from its centre at rest. */
const NAPE_Y = 26 - 52 * GIANT + 22;
const POP_TOP = 26 - 52 * GIANT - 40;

/** The beats of the shift, worked out once a frame for both pose and stage. */
const shift = { size: 1, fade: 1, giant: 0, roar: 0, slump: 0, dark: 0, boil: 0, flying: false, flyX: 0, flyY: 0 };
function shiftAt(q: number): typeof shift {
  const rise = smoothstep(RISE_FROM, RISE_TO, q);
  const boil = q >= LAND ? 0 : smoothstep(POP + S(40), APEX + S(160), q);
  const landed = q >= LAND;
  shift.boil = boil;
  shift.size = landed ? 1 : lerp(1, GIANT, rise * rise * (3 - 2 * rise)) * lerp(1, 0.7, boil);
  shift.fade = landed ? 1 : 1 - boil;
  shift.giant = landed ? 0 : smoothstep(STRIKE, RISE_FROM, q) * (1 - boil);
  shift.roar = bell(q, ROAR_FROM, ROAR_FROM + S(120), ROAR_TO - S(220), ROAR_TO);
  shift.slump = bell(q, SLUMP, SLUMP + S(250), POP + S(100), APEX);
  // A black shape in the steam until the steam is blown off it.
  shift.dark = bell(q, STRIKE, BLAST + S(60), RISE_TO, REVEAL + S(150));
  // Popped out of the nape like a cork, then straight down onto the ground.
  shift.flying = q >= POP && q < LAND;
  if (q < APEX) {
    const t = Math.max(0, (q - POP) / (APEX - POP));
    shift.flyY = lerp(NAPE_Y, POP_TOP, 1 - (1 - t) * (1 - t));
  } else {
    const t = Math.min(1, (q - APEX) / (LAND - APEX));
    shift.flyY = lerp(POP_TOP, 0, t * t);
  }
  shift.flyX = 14 * Math.sin(Math.PI * Math.min(1, Math.max(0, (q - POP) / (LAND - POP))));
  return shift;
}
let shiftTicks = 0;

/**
 * The shift. A level, resolute glare; it raises its fist to its mouth, holds it
 * there trembling, and bites (a sting and a mark, no more). Gold crackles round
 * the hand; then a yellow-orange bolt out of a black sky strikes it: a white
 * frame, a held beat, and a dome of light bursts across the ground with a blast
 * of steam and wind and flying rubble. The camera pulls back and up: in the
 * steam a black shape grows and grows, taller than the houses, until two green
 * eyes open in it. The steam is blown away from a giant of itself, a shaggy
 * mane and a lipless jaw of teeth, standing in the scorched ground. It throws
 * its head back and roars. Spent, it slumps; the small one pops out of the
 * back of its neck like a cork, the giant boils away to steam, and it drops
 * onto the ground below, then blows on its sore hand with a tear in its eye.
 */
const lightningBoltShift: SuperpowerDef = {
  title: 'Lightning Bolt Shift',
  ms: SHIFT_MS,
  pose(p, { q, e, k }) {
    const b = shiftAt(q);
    const resolve = bell(q, 0, S(250), BITE - S(40), BITE);
    const grip = bell(q, AT_MOUTH, AT_MOUTH + S(150), BITE, BITE + S(20));
    const bite = bell(q, BITE - S(20), BITE, STRIKE - S(10), STRIKE);
    const struck = bell(q, STRIKE - S(10), STRIKE, BLAST, RISE_FROM);
    const glare = bell(q, RISE_FROM, RISE_TO, SLUMP, SLUMP + S(200)) * (1 - b.roar);
    const after = bell(q, LAND + S(250), LAND + S(450), S(8_050), S(8_300));
    // Resolute: a level glare straight down the lens, leaning in, then trembling with the fist at its mouth.
    blend(p, fierce, resolve * k);
    p.gazeX = lerp(p.gazeX, 0, resolve * k);
    p.gazeY = lerp(p.gazeY, 0.05, resolve * k);
    p.y += 1.2 * resolve * k;
    p.x += 0.5 * Math.sin(e / 19) * grip * k;
    // The bite: eyes screwed shut, shaking with it.
    blend(p, squeeze, bite * k);
    p.x += 1.1 * Math.sin(e / 15) * bite * k;
    p.y += 1.5 * bite * k;
    // Struck: wide and rigid, held still through the hit-stop.
    blend(p, wide, struck * k);
    // The giant: a heavy, fierce glare down at the little town.
    blend(p, fierce, Math.max(glare, b.dark) * k);
    p.gazeY = lerp(p.gazeY, 0.4, glare * k);
    p.gazeX = lerp(p.gazeX, -0.25 * Math.sin(e / 900), glare * k);
    // The roar: head thrown back, rising up on it.
    blend(p, fierce, b.roar * k);
    p.rot -= 8 * b.roar * k;
    p.gazeY = lerp(p.gazeY, -0.75, b.roar * k);
    p.y -= 4 * b.roar * k;
    // Spent: slumped, lids drooping.
    blend(p, halfLid, b.slump * k);
    p.rot += 6 * b.slump * k;
    p.gazeY = lerp(p.gazeY, 0.6, b.slump * k);
    // Landed with a squash that springs back.
    if (q >= LAND) p.stretch -= 0.26 * springAt(((q - LAND) * SHIFT_MS) / 1000, 2.6, 6) * k;
    // Nursing its bitten hand, eyes watering.
    blend(p, sad, 0.6 * after * k);
    p.gazeX = lerp(p.gazeX, -0.15, after * k);
    p.gazeY = lerp(p.gazeY, 0.65, after * k);
    p.blush = lerp(p.blush, 0.5, after * k);
    p.blush *= 1 - Math.max(b.giant, bite) * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const b = shiftAt(q);
    const g = b.size;
    // The grown body's centre (it grows up from its feet).
    const mid = 26 - 26 * g;
    const ground = 26 - body.y;

    const nurse = bell(q, LAND + S(300), LAND + S(550), S(8_000), S(8_250));

    kit.grow(g);
    kit.fade(b.fade);

    // ── The camera: a slow push in on the bite; a hard cut wide behind the white frame of the strike; further
    // back as the giant rises and roars; a slow push back in as the small one drops, settling medium for the end.
    let zoom = 1.08;
    let tilt = 0;
    if (q < STRIKE) {
      const push = smoothstep(RAISE, BITE, q);
      zoom = lerp(1.08, 1.45, push);
      tilt = -5 * push;
    } else if (q < APEX) {
      const back = smoothstep(BLAST, RISE_TO + S(250), q);
      // Further back still as it roars and flings its fists out wide.
      const roarBack = smoothstep(ROAR_FROM - S(100), ROAR_FROM + S(250), q);
      zoom = lerp(0.5, 0.4, back) - 0.05 * roarBack;
    } else {
      // Log-space push from the wide shot to medium, begun as it falls so it never lurches.
      const down = smoothstep(APEX - S(100), LAND + S(650), q);
      zoom = Math.exp(lerp(Math.log(0.35), Math.log(1.02), down));
    }
    kit.camera(zoom, 0, 0, tilt);
    if (kit.once('strikeCut', STRIKE)) kit.cut();
    kit.shake(0.9 * bell(q, BITE, BITE + S(30), STRIKE - S(20), STRIKE) + 1.3 * bell(q, RISE_FROM, RISE_FROM + S(200), RISE_TO, REVEAL) + 2.4 * b.roar);

    // ── The sky: darkening round the resolve, black and stormy for the strike.
    const dusk = smoothstep(S(200), BITE, q) * (1 - smoothstep(LAND, S(8_200), q));
    kit.back('veilDark', -body.x, (q < STRIKE ? -10 : -90) - body.y, 0, q < STRIKE ? 0.6 : 1.7, (q < STRIKE ? 0.6 : 0.75 * (1 - smoothstep(APEX, LAND + S(200), q))) * dusk);
    const storm = bell(q, STRIKE - S(10), STRIKE, APEX, LAND);
    if (storm > 0.01) {
      // Far off, so it keeps to the top of the picture wherever the camera goes.
      const skyTop = -100 / zoom;
      kit.back('p06Storm', -body.x, skyTop + 26 - body.y, 0, 1, storm);
    }
    const bolt = bell(q, STRIKE - S(10), STRIKE, STRIKE + S(300), STRIKE + S(430));
    if (bolt > 0.01) kit.back('p06StormLit', -body.x, -100 / zoom + 30 - body.y, 0, 1, bolt);
    // The little town it stands in, for scale: only in the wide shots.
    const town = smoothstep(STRIKE - S(5), STRIKE, q) * (1 - smoothstep(APEX + S(150), LAND, q));
    if (town > 0.01) {
      kit.back('p06Town', -112 - body.x, ground, 0, 1, town);
      kit.back('p06Town', 114 - body.x, ground, 0, 0.92, town, -1);
    }
    // The ground scorched where the bolt struck, cracks still glowing.
    const scorch = smoothstep(BLAST, BLAST + S(200), q) * (1 - smoothstep(S(7_900), S(8_250), q));
    if (scorch > 0.01) kit.back('p06Scorch', -body.x, ground, 0, 1, scorch);

    // ── The fist: raised to the mouth, held there trembling, bitten.
    const raise = smoothstep(RAISE, AT_MOUTH, q);
    if (q < BITE) {
      if (raise > 0.01) {
        const tremble = 0.5 * Math.sin(e / 17) * smoothstep(AT_MOUTH, AT_MOUTH + S(150), q);
        const hx = lerp(-24, -1, raise) + tremble;
        const hy = lerp(16, 13.5, raise) - 6 * Math.sin(raise * Math.PI);
        kit.front('saluteFist', hx, hy, lerp(0, -80, raise), lerp(0.95, 1.1, raise));
      } else {
        kit.hand(-24, 15);
      }
      kit.hand(24, 15);
    } else if (q < STRIKE) {
      kit.front('p06Chomp', 0.6 * Math.sin(e / 14), 13, 0, 0.92);
      kit.hand(24, 13);
    }
    const grip = bell(q, AT_MOUTH, AT_MOUTH + S(150), BITE, BITE + S(60));
    if (grip > 0.01) kit.back(Math.floor(e / 90) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.15, 0.5 * grip);
    if (kit.once('bite', BITE)) {
      kit.shout('ガリッ', -40, -26, -12, 'paper', 1.3, 700);
      kit.spawn({ kind: 'shock', life: 380, x: -14, y: 4, rot0: -40, scale0: 0.7, scale1: 1.1 });
      kit.spawn({ kind: 'shock', life: 380, x: 14, y: 4, rot0: 40, scale0: 0.7, scale1: 1.1 });
    }
    // A far flicker in the sky, then the gold crackles round the bitten hand.
    const flicker = bell(q, STRIKE - S(170), STRIKE - S(160), STRIKE - S(130), STRIKE - S(110));
    if (flicker > 0.01) kit.front('veilWhite', -body.x, -body.y, 0, 1.6, 0.35 * flicker);

    // ── The strike: a white frame, then the bolt held still for a beat.
    const whiteOut = bell(q, STRIKE - S(8), STRIKE, STRIKE + S(35), STRIKE + S(60));
    if (bolt > 0.01) {
      const flick = Math.floor(e / 45) % 3 === 2 ? 0.75 : 1;
      kit.front(Math.floor(e / 60) % 2 === 0 ? 'p06BoltA' : 'p06BoltB', 0, 18, 0, 1, bolt * flick);
    }
    if (whiteOut > 0.01) kit.front('veilWhite', -body.x, -70 - body.y, 0, 2.4, whiteOut);
    kit.flash(bell(q, STRIKE - S(8), STRIKE, BLAST, BLAST + S(60)));
    if (kit.once('strike', STRIKE)) {
      kit.jolt(6);
      kit.shout('ピシャァン', -62, -150, -10, 'fxGold', 2.2, 1_100);
    }

    // ── The blast: a dome of light, steam and wind thrown out along the ground, rubble.
    const dome = bell(q, BLAST - S(10), BLAST + S(60), BLAST + S(360), BLAST + S(700));
    if (dome > 0.01) {
      const grow = smoothstep(BLAST - S(10), BLAST + S(520), q);
      kit.front('p06Dome', -body.x, ground, 0, lerp(0.3, 1.05, 1 - (1 - grow) * (1 - grow)), dome);
    }
    if (kit.once('blast', BLAST)) {
      kit.jolt(10);
      kit.shout('ドォォン', 54, -118, 8, 'fxWhite', 2.4, 1_300);
      for (let i = 0; i < 12; i++) {
        const a = Math.PI + (i / 11) * Math.PI;
        kit.spawn({ kind: 'p06SteamThin', life: 2_200, x: 22 * Math.cos(a), y: 16 + 12 * Math.sin(a), vx: 300 * Math.cos(a), vy: 130 * Math.sin(a) - 20, drag: 2.2, scale0: 1.3, scale1: 3.4 });
      }
      for (let i = 0; i < 14; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({
          kind: 'pebble',
          life: 5_900,
          x: side * (6 + 12 * kit.random()),
          y: 18,
          vx: side * (70 + 230 * kit.random()),
          vy: -(170 + 260 * kit.random()),
          gravity: 640,
          floor: 26,
          bounce: 0.4,
          scale0: 1.6 + 1.6 * kit.random(),
          scale1: 1.5,
          spin: side * (240 + 300 * kit.random()),
        });
      }
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({ kind: 'dust', life: 1_500, x: side * 20, y: 22, vx: side * (220 + 140 * kit.random()), vy: -10 - 20 * kit.random(), drag: 2.4, scale0: 3, scale1: 7 });
        kit.spawn({ kind: 'p06Gust', life: 520, x: side * (40 + 10 * i), y: 16 - 11 * i, vx: side * 520, drag: 1.4, scale0: 1.6, scale1: 2.2 });
      }
    }

    // ── The giant rises in the steam: a black shape, then two green eyes.
    const mass = bell(q, BLAST, RISE_FROM, RISE_TO, REVEAL + S(300));
    const blown = smoothstep(RISE_TO, REVEAL + S(300), q);
    if (mass > 0.01) {
      kit.back('p06Steam', -body.x, mid - 4 * g, 0, 2.5 * g, mass * (1 - 0.6 * blown));
      // Banks of steam round its feet, blown off to the sides when it is revealed.
      kit.front('p06Steam', -0.9 * 26 * g - 140 * blown, 18, 0, 0.85 * g, mass * (1 - 0.7 * blown));
      kit.front('p06Steam', 0.9 * 26 * g + 140 * blown, 19, 0, 0.8 * g, mass * (1 - 0.7 * blown), -1);
    }
    const hair = smoothstep(RISE_FROM + S(150), RISE_TO, q) * b.giant;
    const lit = smoothstep(EYES_ON, EYES_ON + S(100), q) * (1 - b.slump) * b.giant;
    kit.tint('fxBlack', Math.max(0.82 * b.dark, 0.16 * b.giant, 0.4 * b.slump));
    if (b.giant > 0.3 && lit > 0.3) kit.eyes('fxGreen');
    else if (b.dark > 0.5) kit.eyes('fxBlack');
    if (hair > 0.01) {
      kit.back('p06Mane', 0, mid, 0, g, hair);
      if (b.dark > 0.01) kit.back('p06ManeShadow', 0, mid, 0, g, hair * b.dark);
      const fx = 0.5 * body.eyeShiftX * g;
      const fy = mid + 0.5 * body.eyeShiftY * g;
      kit.front('p06Fringe', fx, fy, 0, g, hair);
      if (b.dark > 0.01) kit.front('p06FringeShadow', fx, fy, 0, g, hair * b.dark);
      const jawOpen = b.roar > 0.25;
      kit.front(jawOpen ? 'p06JawRoar' : 'p06Jaw', 0.8 * body.eyeShiftX * g, mid + 0.7 * body.eyeShiftY * g, 0, g, Math.max(lit, b.slump) * hair);
      // Its great fists: clenched at its sides as it stands, flung out wide and up for the roar (overshooting
      // and settling), hanging limp when it is spent.
      const fling = q >= ROAR_FROM ? b.roar * (1 + 0.18 * springAt(((q - ROAR_FROM) * SHIFT_MS) / 1000 - 0.12, 2.4, 5)) : 0;
      for (let side = -1; side <= 1; side += 2) {
        const fx = side * lerp(lerp(31, 41, fling), 25, b.slump) * g;
        const fy = mid + lerp(lerp(13, -4, fling), 21, b.slump) * g + 0.8 * Math.sin(e / 140 + side) * (1 - b.roar);
        const rot = side * lerp(lerp(-8, 34, fling), -24, b.slump);
        kit.front('p06GiantFist', fx, fy, rot, g, hair, side);
        if (b.dark > 0.01) kit.front('p06GiantFistShadow', fx, fy, rot, g, hair * b.dark, side);
      }
    }
    if (lit > 0.01) {
      const pulse = 1 + 0.08 * Math.sin(e / 70);
      for (let side = -1; side <= 1; side += 2) {
        kit.front('p06EyeGlow', (side * 10.4 + body.eyeShiftX) * g, mid + (-2.5 + body.eyeShiftY) * g, 0, 0.85 * g * pulse, lit);
      }
    }
    if (kit.once('eyes', EYES_ON)) {
      kit.spawn({ kind: 'p06EyeFlare', life: 600, x: -10.4 * g, y: mid - 2.5 * g, scale0: 1, scale1: 3, rot0: 0, spin: 60 });
      kit.spawn({ kind: 'p06EyeFlare', life: 600, x: 10.4 * g, y: mid - 2.5 * g, scale0: 1, scale1: 3, rot0: 0, spin: -60 });
      kit.shout('ギンッ', 96, -160, 8, 'fxGreen', 2, 900);
    }

    // Steam pouring round it while it rises, off its shoulders while it stands, everywhere as it boils away.
    if (kit.every(45)) {
      shiftTicks++;
      const r = 26 * g;
      if (mass > 0.3 && shiftTicks % 3 === 0) {
        const side = kit.flip();
        kit.spawn({ kind: 'p06SteamThin', life: 1_100, x: side * r * (0.75 + 0.4 * kit.random()), y: mid + r * (0.1 + 0.8 * kit.random()), vx: side * 30, vy: -40, drag: 0.6, scale0: 1.2, scale1: 2.4 });
      }
      if (b.giant > 0.5 && mass < 0.3 && shiftTicks % 4 === 0) {
        const side = kit.flip();
        kit.spawn({ kind: 'p06SteamThin', life: 1_300, x: side * r * (0.75 + 0.2 * kit.random()), y: mid - r * (0.1 + 0.5 * kit.random()), vx: side * 30, vy: -50, scale0: 1, scale1: 2.6 });
      }
      if (b.roar > 0.3 && shiftTicks % 2 === 1) {
        const side = kit.flip();
        kit.spawn({ kind: 'p06Steam', life: 900, x: side * 15 * g, y: mid + 13 * g, vx: side * 200, vy: -70, drag: 2.2, scale0: 0.9, scale1: 2.4 });
      }
      if (b.boil > 0.02 && b.boil < 0.95) {
        kit.spawn({ kind: 'p06SteamThin', life: 800, x: (kit.random() * 2 - 1) * r, y: mid + r * (kit.random() * 2 - 1), vx: 30 * kit.flip(), vy: -60, scale0: 1.6, scale1: 3 });
      }
      if (nurse > 0.6 && shiftTicks % 4 === 0) {
        kit.spawn({ kind: 'puff', life: 500, x: 2, y: 4, vx: -30, vy: -14, scale0: 0.5, scale1: 0.9 });
      }
      if (q > LAND && q < S(7_300) && shiftTicks % 7 === 0) {
        kit.spawn({ kind: 'steamPuff', life: 1_000, x: 10 * kit.flip(), y: -24, vy: -18, scale0: 0.35, scale1: 0.95 });
      }
    }

    // ── The roar.
    if (b.roar > 0.01) {
      kit.back(Math.floor(e / 70) % 2 === 0 ? 'focusA' : 'focusB', 0, mid, 0, 1.25 * g, 0.55 * b.roar);
      if (kit.once('roar', ROAR_FROM + S(60))) {
        kit.shout('オオオオッ!!', -150, -175, -8, 'fxRed', 2.6, 1_800);
      }
    }

    // ── Spent: the small one pops out of the back of its neck and drops to the ground.
    if (kit.once('pop', POP)) {
      kit.shout('ポンッ', 50, POP_TOP - 10, 10, 'paper', 1.8, 800);
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'steamPuff', life: 800, x: -16 + 8 * i, y: NAPE_Y - 10, vx: -60 + 30 * i, vy: -90, drag: 2, scale0: 1, scale1: 2.2 });
      }
    }
    if (b.flying) {
      const spin = q < APEX ? 0 : 20 * Math.sin(e / 60);
      const behind = q < POP + S(120);
      if (behind) kit.back('p06Popped', b.flyX - body.x, b.flyY - body.y, spin, 1, 1);
      else kit.front('p06Popped', b.flyX - body.x, b.flyY - body.y, spin, 1, 1);
    }
    if (kit.once('land', LAND)) {
      kit.jolt(4);
      kit.shout('ドテッ', -40, -28, -10, 'paper', 1.2, 700);
      kit.spawn({ kind: 'dust', life: 700, x: -20, y: 24, vx: -50, vy: -8, drag: 2, scale0: 1.4, scale1: 2.8 });
      kit.spawn({ kind: 'dust', life: 700, x: 20, y: 24, vx: 50, vy: -8, drag: 2, scale0: 1.4, scale1: 2.8 });
    }

    // ── Aftermath: it blows on its sore hand, a tear in its eye.
    if (q > LAND) {
      if (nurse > 0.01) {
        const hx = lerp(-24, -4, nurse);
        const hy = lerp(16, 13, nurse);
        kit.front('saluteFist', hx, hy, lerp(0, -80, nurse), lerp(0.95, 1.25, nurse));
        if (nurse > 0.6) kit.front('biteMark', hx + 1.2, hy - 3, 0, 1.4, nurse);
      } else {
        kit.hand(-24, 15);
      }
      kit.hand(24, 15);
    }
    if (kit.once('blow', S(7_350))) kit.shout('ふーっ', 30, -34, 8, 'paper', 1, 900);
    if (kit.once('blow2', S(7_750))) kit.shout('ふーっ', 34, -26, 6, 'paper', 0.9, 500);
    if (kit.once('tear', S(7_650))) kit.tear();

    const mouth: [number, number] | null =
      q > BITE - S(250) && q < BITE ? [0.5, 0] : q >= STRIKE && q < BLAST + S(100) ? [0.7, 0] : b.flying ? null : q > LAND && q < LAND + S(300) ? [0.3, 0] : nurse > 0.5 ? [0.14, 0] : q < BITE ? [0, 0] : null;
    return { mouth, head: null };
  },
};

// ── the salute ───────────────────────────────────────────────────────────────

const SALUTE_MS = 7_800;
const L = (ms: number): number => ms / SALUTE_MS;
const EYES_OPEN = L(1_250);
/** The fist drawn back, then struck to its heart. */
const COCK = L(1_480);
const STAMP = L(1_620);
const CUT_WIDE = L(2_550);
const WAVE = L(2_800);
/** One recruit after another answers, this far apart. */
const WAVE_STEP = 110;
const ALL = L(3_550);
const CUT_CLOSE = L(4_350);
const TEAR = L(5_500);
const LOWER = L(6_550);
const WIPE = L(6_950);
/**
 * The squad beside it, in two rows: where each stands (x, its feet's height), how big, and its place in
 * the wave of answers (nearest the leader first). The back row comes last so it is drawn first.
 */
const RANK: readonly (readonly [number, number, number, number])[] = [
  [40, 19, 0.62, 0],
  [66, 19, 0.62, 2],
  [92, 19, 0.62, 4],
  [53, 7, 0.52, 1],
  [78, 7, 0.52, 3],
  [103, 7, 0.52, 5],
];
const CLOAKS = ['p06CloakA', 'p06CloakB', 'p06CloakC', 'p06CloakD'] as const;

/** How far the fist has come up to its heart (0 at its side, 1 on its heart). */
function fistAt(q: number): number {
  // Drawn back first, then struck home in a sixtieth of the move's length.
  const cock = smoothstep(L(1_250), COCK, q) * (1 - smoothstep(COCK, STAMP, q));
  const home = smoothstep(COCK + L(40), STAMP, q) * (1 - smoothstep(LOWER, LOWER + L(350), q));
  return home - 0.25 * cock;
}

/**
 * The salute. The wind rises; a green hooded cloak lifts and streams out behind
 * it; eyes shut, it gathers itself. The eyes open, resolute; the fist is drawn
 * back and struck to its heart with a thump, the other hand tucked behind its
 * back, and it shouts. The camera pulls back: behind it a rank of recruits
 * answers, one after another down the line, fists to their hearts, and the
 * whole line shouts together, cloaks streaming, a white feather and a blue one
 * blown past. Close again: it holds the salute, tall and still, until its lip
 * trembles and one manly tear rolls down. It lowers the fist, the wind drops,
 * and it wipes its eye quickly and glances round in case anyone saw.
 */
const fistToHeartSalute: SuperpowerDef = {
  title: 'Fist-to-Heart Salute',
  ms: SALUTE_MS,
  pose(p, { q, e, k }) {
    const gather = bell(q, L(250), L(600), EYES_OPEN - L(60), EYES_OPEN);
    const resolute = bell(q, EYES_OPEN - L(30), EYES_OPEN + L(60), LOWER, LOWER + L(300));
    const stamp = q >= STAMP ? springAt(((q - STAMP) * SALUTE_MS) / 1000, 3.2, 7) : 0;
    const moved = bell(q, L(4_900), L(5_300), LOWER, LOWER + L(300));
    const wipe = bell(q, WIPE, WIPE + L(120), WIPE + L(300), WIPE + L(450));
    const peek = bell(q, WIPE + L(300), WIPE + L(400), L(7_550), L(7_750));
    // Eyes shut as it gathers itself in the rising wind.
    blend(p, asleep, gather * k);
    // Resolute: tall, chin up, eyes level and fierce.
    blend(p, fierce, resolute * (1 - moved) * k);
    p.stretch += 0.07 * resolute * k;
    p.gazeX = lerp(p.gazeX, 0.05, resolute * k);
    p.gazeY = lerp(p.gazeY, -0.25, resolute * k);
    p.rot -= 2 * resolute * k;
    // Drawn back for the strike, then the hard dip of the thump.
    p.rot += 4 * bell(q, L(1_300), COCK, COCK, STAMP) * k;
    p.y += 2.6 * stamp * k;
    p.stretch -= 0.1 * stamp * k;
    // Moved: the eyes soften and shine, the face quivers.
    blend(p, sad, 0.5 * moved * k);
    p.open = lerp(p.open, 1.08, moved * k);
    p.y += 0.4 * Math.sin(e / 38) * moved * k;
    p.blush = lerp(p.blush, 0.6, moved * k);
    // A quick wipe, then a look round to see if anyone noticed.
    blend(p, squeeze, wipe * k);
    blend(p, round, 0.6 * peek * k);
    p.gazeX = lerp(p.gazeX, q < WIPE + L(560) ? -0.85 : 0.85, peek * k);
    p.gazeY = lerp(p.gazeY, 0.1, peek * k);
    p.blush = lerp(p.blush, 0.8, peek * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wind = bell(q, L(100), L(800), LOWER, LOWER + L(400));
    const fist = fistAt(q);
    const held = bell(q, STAMP, STAMP + L(80), LOWER, LOWER + L(300));
    const moved = bell(q, L(4_900), L(5_300), LOWER, LOWER + L(300));
    const wide = q >= CUT_WIDE && q < CUT_CLOSE;
    const snap = q >= STAMP ? springAt(((q - STAMP) * SALUTE_MS) / 1000, 2.4, 4) : 0;

    // ── The camera: medium with room for the cloak, close on the thump, wide on the rank, close for the tear.
    if (q < STAMP) kit.camera(lerp(0.92, 1.02, smoothstep(L(300), COCK, q)), -18, -4);
    else if (q < CUT_WIDE) kit.camera(lerp(1.03, 1.08, smoothstep(STAMP, CUT_WIDE, q)), -4, 3);
    else if (wide) kit.camera(lerp(0.66, 0.63, smoothstep(CUT_WIDE, CUT_CLOSE, q)), 40, -8);
    else if (q < WIPE) kit.camera(lerp(1.04, 1.1, smoothstep(CUT_CLOSE, TEAR, q)), -5, 3);
    else kit.camera(1, -8, -2);

    // ── The cloak, rippling in the wind; it snaps out at the thump and hangs slack once the wind drops.
    const worn = smoothstep(0, L(250), q) * (1 - smoothstep(L(7_300), L(7_550), q));
    if (worn > 0.01) {
      const rate = 95 - 30 * held;
      const frame = Math.floor(e / rate) % 4;
      const reach = Math.min(1, wind * 1.3) * (1 + 0.12 * snap);
      if (wind > 0.25) kit.back(CLOAKS[frame]!, 0, 0, -3 * snap, 1, worn, Math.max(0.35, reach));
      else kit.back('p06CloakSlack', 0, 0, 0, 1, worn, 1 - 0.3 * wind);
      kit.front('p06CloakEdge', 0, 0, 0, 1, worn);
    }
    if (wind > 0.3 && kit.every(150)) {
      kit.spawn({ kind: 'p06Gust', life: 600, x: 70 + 30 * kit.random(), y: -70 + 34 * kit.random(), vx: -260, scale0: 0.8, scale1: 1.1 });
      if (kit.random() < 0.5) kit.spawn({ kind: 'dust', life: 800, x: 60, y: 23, vx: -120, vy: -6, drag: 1, scale0: 0.8, scale1: 1.6 });
    }

    // ── The fist, struck over its heart; the other hand tucked away behind its back.
    if (fist > 0.01 || fist < -0.01) {
      const f = Math.max(0, fist);
      const fx = lerp(-26, 9, f) - 6 * Math.max(0, -fist);
      const fy = lerp(17, 13, f) - 7 * Math.sin(f * Math.PI) + 4 * Math.max(0, -fist);
      kit.front('saluteFist', fx, fy, lerp(0, -12, f), lerp(1, 1.3, f));
    } else if (q > WIPE - L(60) && q < WIPE + L(450)) {
      // The same hand comes straight back up to wipe its eye.
      const swipe = bell(q, WIPE - L(60), WIPE + L(60), WIPE + L(260), WIPE + L(450));
      kit.hand(lerp(-25, -9, swipe) + 3 * Math.sin(e / 40) * swipe, lerp(15, -1, swipe));
    } else {
      kit.hand(-25, 15);
    }
    // The other hand at its side, then tucked behind its back for the salute.
    if (q < COCK || q > LOWER + L(300)) kit.hand(25, 15);

    // ── The thump and the leader's shout.
    if (kit.once('stamp', STAMP)) {
      kit.jolt(3);
      kit.shout('ドンッ', 40, 24, 10, 'paper', 1.1, 600);
      kit.spawn({ kind: 'shockRing', life: 380, x: 10, y: 12, scale0: 0.15, scale1: 0.7 });
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'dust', life: 700, x: side * 14, y: 24, vx: side * 50, vy: -8, drag: 2, scale0: 1, scale1: 2.2 });
      }
    }
    if (kit.once('shout', STAMP + L(60))) kit.shout('はっ!', -46, -44, -8, 'fxWhite', 1.45, 900);
    const lines = bell(q, STAMP, STAMP + L(40), CUT_WIDE - L(100), CUT_WIDE);
    if (lines > 0.01) kit.back(Math.floor(e / 90) % 2 === 0 ? 'focusA' : 'focusB', 0, 0, 0, 1.1, 0.6 * lines);

    // ── The rank answers, one after another, then all together.
    if (wide) {
      // Back row first, so the nearer ones stand in front.
      for (let i = RANK.length - 1; i >= 0; i--) {
        const [x, feet, s, order] = RANK[i]!;
        const at = WAVE + L(order * WAVE_STEP);
        const up = q >= at;
        const dip = up ? 2.4 * springAt(((q - at) * SALUTE_MS) / 1000, 3, 7) : 0;
        const sway = 0.6 * Math.sin(e / 300 + i);
        kit.back(up ? 'p06TrooperSalute' : 'p06Trooper', x - body.x, feet - 26 * s + dip - body.y, sway, s, 1);
      }
    }
    for (let i = 0; i < RANK.length; i++) {
      const [x, feet, s, order] = RANK[i]!;
      if (kit.once(`answer${i}`, WAVE + L(order * WAVE_STEP)) && order % 2 === 0) {
        kit.shout('ザッ', x - body.x, feet - 56 * s - 8 - body.y, 6, 'paper', 1.2, 500);
      }
    }
    if (kit.once('all', ALL)) {
      kit.jolt(2);
      kit.shout('はっ!!', 70, -100, -6, 'fxWhite', 2.6, 800);
    }

    // ── Two feathers blown past on the wind, one white, one blue.
    const white = smoothstep(L(2_700), L(4_500), q);
    if (white > 0.001 && white < 0.999) {
      kit.front('featherWhite', lerp(200, -90, white) - body.x, -80 + 40 * white + 8 * Math.sin(e / 210) - body.y, 60 + 50 * Math.sin(e / 280), 1.6);
    }
    const blue = smoothstep(L(4_500), L(6_200), q);
    if (blue > 0.001 && blue < 0.999) {
      kit.front('featherBlue', lerp(80, -80, blue) - body.x, -64 + 12 * blue + 7 * Math.sin(e / 180 + 1) - body.y, 40 + 50 * Math.sin(e / 260 + 2), 1.1);
    }

    // ── Moved: a shine in the eyes, a gulp, the one tear.
    if (kit.once('shine', L(5_100))) {
      kit.spawn({ kind: 'glint', life: 500, x: -8, y: -7, scale0: 0.4, scale1: 1 });
      kit.spawn({ kind: 'glint', life: 500, x: 13, y: -7, scale0: 0.4, scale1: 1 });
    }
    if (kit.once('gulp', L(5_250))) kit.shout('ぐっ…', -46, -38, -8, 'paper', 1, 1_000);
    if (kit.once('tear', TEAR)) kit.spawn({ kind: 'drop', life: 1_400, x: -11, y: 6, vy: 6, gravity: 5, scale0: 1.2, scale1: 1.3 });
    if (kit.once('sniff', WIPE + L(100))) kit.shout('ぐすっ', 30, -30, 8, 'paper', 0.9, 550);
    if (kit.once('look', WIPE + L(400)) && kit.emotes.sweat) kit.sweat();

    const tremble = 0.1 + 0.07 * Math.abs(Math.sin(e / 34));
    const mouth: [number, number] | null =
      moved > 0.2 ? [tremble * moved, 0] : q > STAMP && q < STAMP + L(300) ? [0.65, 0] : q > ALL && q < ALL + L(250) ? [0.5, 0] : held > 0.5 ? [0, 0] : null;
    return { mouth, head: null };
  },
};

// ── the potato in the ranks ──────────────────────────────────────────────────

const SPUD_MS = 8_200;
const P = (ms: number): number => ms / SPUD_MS;
const LOOM_AT = P(2_200);
const STARE = P(3_450);
const BITE_AGAIN = P(4_400);
const CLICK = P(5_050);
const OFFER = P(5_350);
const LAPS_FROM = P(6_000);
const LAPS_TO = P(7_150);
const FLAT = P(7_250);

/** Where it is on its laps: back and forth across the ledge, twice. */
function lapX(q: number): number {
  const t = Math.min(1, Math.max(0, (q - LAPS_FROM) / (LAPS_TO - LAPS_FROM)));
  return 54 * Math.sin(t * TAU) * Math.min(1, t * 8) * Math.min(1, (1 - t) * 8);
}

/**
 * The potato in the ranks. Standing at attention in a row with two others, it
 * is calmly eating a steaming potato. A huge shadow falls over it: the
 * instructor, looming. A long, terrible silence; it goes on chewing. Its eyes
 * slide up; they stare at each other; it takes another bite. Then, with a
 * grudging click of the tongue, it breaks off "half" (a very small piece) and
 * holds it out with a faint smirk. Punishment: it runs laps as the sun goes
 * down, and collapses.
 */
const sharedPotatoPunishment: SuperpowerDef = {
  title: 'Shared Potato Punishment',
  costume: { body: 'fieldJacket' },
  ms: SPUD_MS,
  pose(p, { q, e, k }) {
    const eating = bell(q, P(200), P(500), CLICK - P(100), CLICK);
    const stare = bell(q, STARE, STARE + P(200), CLICK - P(100), CLICK);
    const click = bell(q, CLICK, CLICK + P(80), OFFER, OFFER + P(100));
    const smirk = bell(q, OFFER, OFFER + P(150), P(5_950), P(6_100));
    const running = bell(q, LAPS_FROM - P(100), LAPS_FROM, LAPS_TO, LAPS_TO + P(50));
    const flat = bell(q, FLAT - P(60), FLAT, P(7_800), P(8_000));
    // Calm and content, eyes on the potato.
    blend(p, halfLid, eating * k);
    p.gazeX = lerp(p.gazeX, -0.15, eating * (1 - stare) * k);
    p.gazeY = lerp(p.gazeY, 0.3, eating * (1 - stare) * k);
    // The stare: eyes slid up and right to the shadow, still chewing.
    p.gazeX = lerp(p.gazeX, 0.8, stare * k);
    p.gazeY = lerp(p.gazeY, -0.7, stare * k);
    // The click of the tongue, then the faint smirk as it holds out "half".
    blend(p, fierce, 0.5 * click * k);
    p.rot -= 4 * click * k;
    blend(p, halfLid, smirk * k);
    p.gazeX = lerp(p.gazeX, 0.7, smirk * k);
    p.gazeY = lerp(p.gazeY, -0.5, smirk * k);
    p.rot += 3 * smirk * k;
    // Laps: running, leaning into each turn, eyes squeezed.
    const x = lapX(q);
    const ahead = lapX(q + 0.004) - x;
    p.x += x * k;
    p.rot += Math.sign(ahead) * 10 * running * k;
    p.y -= 2 * Math.abs(Math.sin(e / 55)) * running * k;
    blend(p, squeeze, running * k);
    // Collapsed flat.
    blend(p, asleep, flat * k);
    p.y += 10 * flat * k;
    p.stretch -= 0.3 * flat * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const ranks = bell(q, 0, P(300), LAPS_FROM - P(250), LAPS_FROM - P(50));
    const loom = bell(q, LOOM_AT, LOOM_AT + P(500), LAPS_FROM - P(250), LAPS_FROM - P(50));
    const held = bell(q, 0, P(200), LAPS_FROM - P(250), LAPS_FROM - P(80));
    const broken = q > CLICK + P(120);
    const offer = smoothstep(OFFER - P(100), OFFER + P(100), q) * held;
    const sun = bell(q, LAPS_FROM - P(200), LAPS_FROM + P(150), P(7_700), P(8_000));
    const running = bell(q, LAPS_FROM - P(100), LAPS_FROM, LAPS_TO, LAPS_TO + P(50));

    // ── The camera, cut like the scene: the row at attention; low and wide, leaning, as the shadow falls; in the
    // silence a slow push in on the two of them, its eyes sliding up to his glare; a two-shot for the "half"; close on the crumb; his fury;
    // wide on the laps at sundown.
    if (q < LOOM_AT) kit.camera(lerp(0.92, 0.98, smoothstep(0, LOOM_AT, q)), 0, -2);
    else if (q < STARE) kit.camera(lerp(0.8, 0.74, smoothstep(LOOM_AT, STARE, q)), 22, -26, 4);
    else if (q < CLICK) kit.camera(lerp(1.12, 1.3, smoothstep(STARE, CLICK, q)), 20, -20);
    else if (q < OFFER + P(50)) kit.camera(0.86, 22, -18, 2);
    else if (q < P(5_700)) kit.camera(lerp(1.25, 1.35, smoothstep(OFFER + P(50), P(5_700), q)), 14, 2);
    else if (q < LAPS_FROM - P(100)) kit.camera(0.78, 24, -26, 5);
    else kit.camera(0.7, 0, -16);

    // The shadow falls: the instructor looming behind the row, over its shoulder, and the body darkened under it.
    if (loom > 0.01) {
      const slide = smoothstep(LOOM_AT, LOOM_AT + P(500), q);
      const twitch = q > OFFER + P(250) ? 1.2 * Math.sin(e / 20) : 0;
      kit.back('drillShade', lerp(100, 46, slide) - body.x + twitch, -44 - body.y, 0, 1, loom);
      kit.tint('fxBlack', 0.3 * loom);
    }
    // The row: two more recruits standing stiffly at attention, fixed in place.
    if (ranks > 0.01) {
      const shiver = 0.6 * Math.sin(e / 24) * loom;
      kit.back('buddy', -48 - body.x + shiver, 10.4 - body.y, 0, 0.6, ranks);
      kit.back('buddy', 48 - body.x - shiver, 10.4 - body.y, 0, 0.6, ranks);
    }
    if (kit.once('loom', LOOM_AT + P(250))) kit.shout('ズゥン', -54, -46, -8, 'fxPurple', 1.3, 1_000);
    if (kit.once('silence', P(2_850))) kit.shout('シーン…', -50, -56, -6, 'paper', 1.15, 2_200);

    // The potato: held to its mouth and eaten, bite by bite; then broken in two.
    if (held > 0.01) {
      if (!broken) {
        const lift = Math.max(bell(q, P(600), P(700), P(850), P(950)), bell(q, P(1_500), P(1_600), P(1_750), P(1_850)), bell(q, BITE_AGAIN - P(150), BITE_AGAIN - P(50), BITE_AGAIN + P(80), BITE_AGAIN + P(180)));
        const px = lerp(-12, -5, lift);
        const py = lerp(16, 14, lift);
        kit.put(q < P(750) ? 'tuber' : 'tuberBit', px, py, -8, 1.05);
        kit.hand(px - 4, py + 6);
        if (q > CLICK - P(150)) kit.hand(px + 9, py + 4);
        if (kit.every(260)) kit.spawn({ kind: 'steam', life: 900, x: px + 2 * kit.flip(), y: py - 10, vy: -12, scale0: 0.8, scale1: 1.1 });
      } else {
        // The big piece kept close; a very small "half" held out to the shadow.
        kit.put('tuberBig', -15, 15, -8, 1);
        kit.hand(-18, 21);
        const cx = lerp(10, 30, offer);
        const cy = lerp(14, 4, offer);
        kit.put('tuberCrumb', cx, cy - 4, 0, 1.7);
        kit.hand(cx, cy + 2);
      }
    }
    if (kit.once('munch', P(1_000))) kit.shout('もぐもぐ', 30, -42, 8, 'paper', 1, 1_000);
    if (kit.once('again', BITE_AGAIN)) kit.shout('モグ…', 30, -36, 8, 'paper', 0.95, 900);
    if (kit.once('sweatL', P(3_100))) kit.spawn({ kind: 'drop', life: 800, x: -44 - body.x, y: -4, vy: 14, scale0: 0.8, scale1: 0.9 });
    if (kit.once('sweatR', P(4_600))) kit.spawn({ kind: 'drop', life: 800, x: 44 - body.x, y: -4, vy: 14, scale0: 0.8, scale1: 0.9 });
    if (kit.once('click', CLICK)) kit.shout('チッ', -44, -34, -10, 'paper', 1.15, 800);
    if (kit.once('snap', CLICK + P(120))) {
      kit.shout('パキッ', -4, -48, 6, 'paper', 0.95, 600);
      kit.spawn({ kind: 'steam', life: 700, x: -2, y: 4, vy: -16, scale0: 1, scale1: 1.3 });
    }
    if (kit.once('offer', OFFER + P(80))) kit.spawn({ kind: 'glint', life: 380, x: 36, y: -4, scale0: 0.5, scale1: 1.4 });
    // The instructor's fury.
    if (kit.once('fury', P(5_750))) {
      kit.jolt(2.5);
      kit.shout('ゴゴゴ', 14, -62, 8, 'fxRed', 1.35, 900);
      if (kit.emotes.manga) kit.spawn({ kind: 'anger', life: 700, x: 34 - body.x, y: -58, scale0: 1.2, scale1: 1.8 });
    }

    // The sun going down over its laps.
    if (sun > 0.01) {
      const set = smoothstep(LAPS_FROM, P(7_700), q);
      // The sun sinks behind the far edge of the empty parade ground, a fence along it, the sky glowing.
      kit.back('p06DuskSky', -body.x, 6 - body.y, 0, 1, sun);
      kit.back('sunsetSun', -body.x, lerp(-44, -6, set) - body.y, 0, lerp(1.05, 0.85, set), sun);
      kit.back('p06DuskGround', -body.x, 6 - body.y, 0, 1, sun);
      kit.tint('fxOrange', 0.14 * sun);
    }
    if (running > 0.01) {
      const step = Math.floor(e / 80) % 2;
      kit.front('foot', -7 + (step ? 3 : -3), 25 - (step ? 3 : 0), 0, 1, running);
      kit.front('foot', 7 + (step ? -3 : 3), 25 - (step ? 0 : 3), 0, 1, running);
      if (kit.every(110)) {
        const ahead = Math.sign(lapX(q + 0.004) - lapX(q));
        kit.spawn({ kind: 'dust', life: 500, x: -ahead * 14, y: 24, vx: -ahead * 20, vy: -6, scale0: 1, scale1: 2 });
      }
      if (kit.every(500)) kit.sweat();
    }
    if (kit.once('pant', P(6_500))) kit.shout('ハッ ハッ', -52, -44, -6, 'paper', 1, 1_400);
    if (kit.once('flat', FLAT)) {
      kit.shout('バタッ', 26, -26, 8, 'paper', 1.2, 650);
      kit.spawn({ kind: 'dust', life: 600, x: -24, y: 24, vx: -30, vy: -6, scale0: 1.2, scale1: 2.4 });
      kit.spawn({ kind: 'dust', life: 600, x: 24, y: 24, vx: 30, vy: -6, scale0: 1.2, scale1: 2.4 });
    }
    if (kit.once('soul', FLAT + P(100))) kit.spawn({ kind: 'soul', life: 650, x: 2, y: 4, vy: -16, scale0: 0.9, scale1: 1.1 });

    // Chewing, slower in the silence.
    const chewing = q > P(700) && q < CLICK && !(q > STARE + P(100) && q < BITE_AGAIN);
    const chew = chewing ? 0.14 * Math.abs(Math.sin(e / (q > LOOM_AT ? 190 : 110))) : 0;
    const mouth: [number, number] | null =
      chewing ? [chew, 0.3] : q > CLICK && q < OFFER ? [0.08, 0] : q > OFFER && q < P(6_000) ? [0.03, 0.6] : running > 0.3 ? [0.4, 0] : null;
    return { mouth, head: null };
  },
};

// ── the hollow armour with a kitten in it ────────────────────────────────────

const ARMOUR_MS = 7_800;
const A = (ms: number): number => ms / ARMOUR_MS;
const SUIT_ON = A(250);
const MEOW = A(2_200);
const CREAK = A(4_000);
const CAUGHT = A(4_500);
const SUIT_OFF = A(6_000);
/** The helmet's visor, where the eyes glow (from the body's centre). */
const VISOR = { x: 0, y: -62 };

/**
 * The hollow armour. In a puff, a great empty suit of armour stands where it
 * was: a spike on its helmet, a white plume, glowing eyes in a dark visor, a
 * loincloth. It clanks from foot to foot, looking innocent. A muffled meow from
 * its chest. It looks away and whistles; another meow. The chest door creaks
 * open and a kitten peeks out. Caught. The armour scratches its helmet,
 * embarrassed, while the kitten nuzzles it. Then the armour is gone and the
 * small one is holding the kitten, which pats its face.
 */
const emptyArmourKitten: SuperpowerDef = {
  title: 'Empty Armour Kitten',
  ms: ARMOUR_MS,
  pose(p, { q, k }) {
    const holding = bell(q, SUIT_OFF, SUIT_OFF + A(150), A(7_100), A(7_450));
    // Holding the kitten: delighted, blushing, eyes on it.
    blend(p, happy, holding * k);
    p.blush = lerp(p.blush, 0.9, holding * k);
    p.gazeY = lerp(p.gazeY, 0.4, holding * k);
    p.y += 1 * holding * k;
  },
  stage(kit) {
    const { q, e } = kit;
    const suit = smoothstep(SUIT_ON - A(60), SUIT_ON, q) * (1 - smoothstep(SUIT_OFF - A(30), SUIT_OFF, q));
    const clank = bell(q, A(500), A(600), A(1_700), A(1_850));
    const away = bell(q, A(2_750), A(2_950), CREAK - A(100), CREAK);
    const shocked = bell(q, CAUGHT, CAUGHT + A(40), A(4_850), A(5_000));
    const scratch = bell(q, A(4_850), A(5_050), A(5_800), A(5_950));
    const open = q > CREAK + A(150);
    const holding = bell(q, SUIT_OFF, SUIT_OFF + A(150), A(7_100), A(7_450));

    kit.fade(1 - smoothstep(A(150), SUIT_ON, q) * (1 - smoothstep(SUIT_OFF - A(30), SUIT_OFF + A(40), q)));

    // ── The camera: back and low so the whole suit stands in frame, plume and all; a nudge in on the chest at
    // the meow, a close-up on the chest door for the peek, a cut back for "caught", close on the kitten at the end.
    if (q < A(150)) kit.camera(1, 0, 0);
    else if (q < SUIT_OFF) {
      const meowPush = bell(q, MEOW + A(80), MEOW + A(260), A(2_650), A(2_800));
      const peekClose = q > CREAK + A(120) && q < CAUGHT + A(60) ? 1 : 0;
      const zoom = peekClose ? lerp(1.4, 1.48, smoothstep(CREAK + A(120), CAUGHT, q)) : 0.84 + 0.22 * meowPush + 0.05 * away;
      const cy = peekClose ? -24 : lerp(-30, -26, meowPush);
      kit.camera(zoom, 0, cy, peekClose ? 0 : -3 * away);
    } else kit.camera(lerp(1.05, 1.25, smoothstep(SUIT_OFF, SUIT_OFF + A(500), q)), 0, 6);
    if (kit.once('clankJolt', A(650))) kit.jolt(1.5);
    if (kit.once('clankJolt2', A(1_350))) kit.jolt(1.5);
    if (kit.once('caughtJolt', CAUGHT)) kit.jolt(3);

    // In a puff, the armour; in a puff, gone again.
    const on = kit.once('on', A(150));
    const off = kit.once('off', SUIT_OFF - A(30));
    if (on || off) {
      kit.shout(on ? 'ボンッ' : 'ポンッ', -46, -60, -10, 'paper', 1.25, 800);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        kit.spawn({ kind: 'steamPuff', life: 600, x: 22 * Math.cos(a), y: -20 + 30 * Math.sin(a), vx: 50 * Math.cos(a), vy: 36 * Math.sin(a), scale0: 1.1, scale1: 1.8 });
      }
    }

    if (suit > 0.01) {
      // Clanking from foot to foot; a jolt when it is caught; still otherwise.
      const sway = 2.2 * Math.sin((q - A(500)) * ARMOUR_MS / 300) * clank;
      const jolt = -3 * shocked;
      const wobble = q > MEOW && q < MEOW + A(250) ? 0.8 * Math.sin(e / 20) : 0;
      const sx = wobble;
      const size = popOut((q - A(150)) / A(300));
      kit.front(open ? 'armourSuitOpen' : 'armourSuit', sx, jolt, sway, size, suit);
      // The arms: one hanging, the other raised to scratch its helmet.
      const reach = scratch;
      const armRot = lerp(sway, 139 + 7 * Math.sin(e / 45), reach);
      kit.front('armourArm', -33 + sx, -36 + jolt, sway - 6, size, suit);
      kit.front('armourArm', 33 + sx, -36 + jolt, lerp(armRot + 6, armRot, reach), size * lerp(1, 0.88, reach), suit);
      // The eyes: glancing round innocently, at the chest, away, then wide.
      let gx = 0;
      let gy = 0;
      if (clank > 0.01) gx = 3 * Math.sin(e / 400) * clank;
      gy -= 1 * bell(q, A(1_800), A(2_000), MEOW, MEOW + A(100));
      gy += 1.2 * bell(q, MEOW + A(200), MEOW + A(300), A(2_600), A(2_750));
      gx -= 4.5 * away;
      gy -= 1 * away;
      gx += 3 * bell(q, CAUGHT - A(400), CAUGHT - A(300), CAUGHT, CAUGHT + A(40));
      gy += 1.2 * bell(q, CAUGHT - A(400), CAUGHT - A(300), CAUGHT, CAUGHT + A(40));
      const blink = Math.floor((q * ARMOUR_MS) / 90) % 37 === 0 ? 0.2 : 1;
      kit.front('armourEyes', VISOR.x + gx + sx, VISOR.y + gy + jolt, 0, (1 + 0.5 * shocked) * size, suit * blink);
      if (scratch > 0.01) kit.front('armourBlush', VISOR.x + sx, VISOR.y + 7 + jolt, 0, 1, scratch);

      // The kitten: peeking out of the open chest, then nuzzling.
      if (open) {
        const peek = smoothstep(CREAK + A(200), CAUGHT, q);
        const nuzzle = scratch > 0.3 ? 2 * Math.sin(e / 120) : 0;
        kit.front('kittenPeek', sx + nuzzle, -18 + 6 * (1 - peek) + jolt, nuzzle * 3, 1.1, suit * peek);
      }
    }

    if (kit.once('clank', A(650))) kit.shout('ガシャン', 40, -30, 8, 'fxGrey', 1.1, 700);
    if (kit.once('clank2', A(1_350))) kit.shout('ガシャ', -50, -20, -8, 'fxGrey', 1, 700);
    if (kit.once('meow', MEOW)) kit.shout('ミャー', 24, -30, 6, 'paper', 0.8, 900);
    // Whistling, looking away.
    if (kit.once('whistle', A(2_950))) kit.shout('ピュ〜', -52, -60, -8, 'fxCyan', 1.05, 1_200);
    if (away > 0.5 && kit.every(380)) kit.spawn({ kind: 'note', life: 1_000, x: -12, y: -60, vx: -18, vy: -16, scale0: 1.2, scale1: 1.5, spin: 40 * kit.flip() });
    if (kit.once('meow2', A(3_500))) kit.shout('ニャ…', 22, -22, 6, 'paper', 0.75, 800);
    if (kit.once('sweatA', A(3_650))) kit.spawn({ kind: 'drop', life: 800, x: 16, y: -70, vy: 14, scale0: 1, scale1: 1.1 });
    if (kit.once('creak', CREAK)) kit.shout('ギィ…', 34, -16, 8, 'paper', 0.95, 900);
    // Caught.
    if (kit.once('caught', CAUGHT)) {
      kit.spawn({ kind: 'bang', life: 700, x: 24, y: -72, scale0: 1.3, scale1: 1.5 });
      kit.shout('ギクッ', -52, -58, -8, 'fxPink', 1.2, 800);
      kit.shout('ミャ', 20, -26, 6, 'paper', 0.8, 700);
    }
    if (kit.once('scratch', A(5_100))) kit.shout('ポリポリ', -54, -56, -8, 'paper', 0.95, 900);
    if (scratch > 0.4 && kit.every(450)) kit.spawn({ kind: 'heart', life: 800, x: 10, y: -30, vy: -18, scale0: 0.9, scale1: 1.2 });

    // Held: the kitten pats its face.
    if (holding > 0.01) {
      const pat = Math.floor(e / 220) % 2 === 0 && q > A(6_500) && q < A(7_050);
      kit.put(pat ? 'kittenPat' : 'kittenHeld', -3, 14, 0, 1.05);
      kit.hand(-15, 20);
      kit.hand(8, 21);
    }
    if (kit.once('pat', A(6_550))) kit.shout('ぽふぽふ', 30, -42, 8, 'fxPink', 1, 1_000);
    if (holding > 0.5 && q < A(6_900) && kit.every(500)) kit.spawn({ kind: 'heart', life: 900, x: 14 * kit.flip(), y: -28, vy: -16, scale0: 0.9, scale1: 1.2 });

    return { mouth: holding > 0.3 ? [0.12, 0.7] : null, head: null };
  },
};

// ── the short fuse ───────────────────────────────────────────────────────────

const FUSE_MS = 8_400;
const F = (ms: number): number => ms / FUSE_MS;
const TAG_IN = F(700);
const VEIN = F(2_200);
const BLOW = F(2_900);
/** It seizes the tall one, yanks it in, swings it round over its head, and flings it. */
const GRAB = F(3_150);
const SWING = F(3_300);
const FLING = F(4_450);
const SPENT = F(5_900);
const MEASURE = F(6_650);
const TIPTOE = F(7_050);
/** How big the outburst makes it. */
const RAGE_SIZE = 1.3;
/** Where the tall passer-by stands (its middle), and how far out it is swung. */
const TOWNIE_X = 66;
const TOWNIE_Y = 26 - 34;
const SWING_R = 60;
/** Two turns and most of a third, ending low on the right so it leaves going up and away to the right. */
const SWING_END = TAU * 2 + (7 * Math.PI) / 4;
/** The throw (its start is filled in at the moment of release, in the picture's own frame). */
const FLUNG = { x: 0, y: 0, vx: 100, vy: -290, gravity: 760, floor: TOWNIE_Y, bounce: 0.3, grip: 0.45, spin: 520 };
const flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

/** How far through the outburst it is (0 before, 1 at its height, 0 again after). */
const rageOn = (q: number): number => bell(q, BLOW - F(30), BLOW + F(60), SPENT, SPENT + F(250));
/** The angle of the swing (0 is out to the right, a quarter turn is straight overhead), speeding up. */
const swingAt = (q: number): number => SWING_END * Math.pow(Math.min(1, Math.max(0, (q - SWING) / (FLING - SWING))), 1.5);

/**
 * The short fuse. Content, until a tall passer-by strolls up, looks down at it
 * and snickers, and a tag with an arrow drops over its head: a small word,
 * pointing at it. It freezes, smile stuck. A vein pops; it trembles; steam
 * starts to whistle out of its head. Then it erupts, drawn the exaggerated way
 * of those outbursts: bigger, a huge furious face with blank white eyes and a
 * mouth full of fangs, steam blasting off its head, a spiky bubble of ranting,
 * the tag blown away. It seizes the tall one, swings it round and round over
 * its head and flings it far across the ground, where it lands in a heap with
 * stars round its head. It runs out of steam, sulks, sidles up to a ruler,
 * measures itself, and stretches up on tiptoe; it is not enough.
 */
const shortFuseEruption: SuperpowerDef = {
  title: 'Short-Fuse Eruption',
  costume: { body: 'hoodie' },
  ms: FUSE_MS,
  pose(p, { q, e, k }) {
    const content = bell(q, 0, F(200), F(500), F(700));
    const frozen = bell(q, F(800), F(900), VEIN, VEIN + F(100));
    const seethe = bell(q, VEIN, VEIN + F(80), BLOW, BLOW + F(30));
    const rage = rageOn(q);
    const swinging = bell(q, GRAB, SWING, FLING, FLING + F(150));
    const sulk = bell(q, SPENT + F(150), SPENT + F(400), F(7_800), F(8_150));
    const stretch = bell(q, TIPTOE, TIPTOE + F(250), F(7_550), F(7_750));
    // Content, a little bounce; eyes up at the tall one as it strolls up.
    blend(p, happy, content * k);
    p.gazeX = lerp(p.gazeX, 0.6, bell(q, F(100), F(400), F(800), F(1_000)) * k);
    // Frozen: smile stuck, eyes round and fixed on the tag.
    blend(p, round, frozen * k);
    p.gazeY = lerp(p.gazeY, -0.75, smoothstep(F(1_300), F(1_500), q) * frozen * k);
    // Seething: trembling harder and harder, squashed down with the pressure.
    blend(p, fierce, seethe * k);
    p.x += (0.4 + 1.4 * smoothstep(VEIN, BLOW, q)) * Math.sin(e / 15) * seethe * k;
    p.stretch -= 0.08 * seethe * k;
    p.gazeY = lerp(p.gazeY, 0, seethe * k);
    // The outburst: hopping mad, shaking, eyes cut short under the furious face.
    blend(p, fierce, rage * k);
    p.open = lerp(p.open, 0.4, rage * k);
    p.gazeX = lerp(p.gazeX, 0, rage * k);
    p.gazeY = lerp(p.gazeY, 0, rage * k);
    const hop = 1 - swinging;
    p.y -= 6 * Math.abs(Math.sin(e / 70)) * rage * hop * k;
    p.x += 1.6 * Math.sin(e / 13) * rage * hop * k;
    p.rot += 7 * Math.sin(e / 95) * rage * hop * k;
    // Swinging: planted, leaning back against the weight going round.
    const a = swingAt(q);
    p.rot -= 9 * Math.cos(a) * swinging * k;
    p.x -= 3 * Math.cos(a) * swinging * k;
    // Sulking: half-lidded, pouting, eyes off to one side, then on the ruler.
    blend(p, halfLid, sulk * k);
    p.gazeX = lerp(p.gazeX, q < MEASURE ? 0.6 : -0.7, sulk * k);
    p.gazeY = lerp(p.gazeY, q < MEASURE ? 0.3 : -0.5, sulk * k);
    p.blush = lerp(p.blush, 0.8, sulk * k);
    // On tiptoe: stretched as tall as it will go, trembling, eyes screwed shut.
    blend(p, squeeze, stretch * k);
    p.stretch += 0.2 * stretch * k;
    p.y -= 5 * stretch * k;
    p.x += 0.6 * Math.sin(e / 18) * stretch * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const rage = rageOn(q);
    const g = 1 + (RAGE_SIZE - 1) * rage;
    const blown = smoothstep(BLOW, BLOW + F(600), q);
    const tag = smoothstep(TAG_IN - F(60), TAG_IN + F(120), q) * (1 - smoothstep(BLOW + F(500), BLOW + F(600), q));
    const ruler = bell(q, SPENT + F(400), SPENT + F(700), F(7_800), F(8_050));
    const stretch = bell(q, TIPTOE, TIPTOE + F(250), F(7_550), F(7_750));

    kit.grow(g);
    const mid = 26 - 26 * g;
    /** The hub of the swing: just over its crown. */
    const hubY = mid - 26 * g + 8;

    // ── The camera: a two-shot as the tall one strolls up; a slow push in on the seething; cut wide for the
    // outburst and the swing; pan after the tall one as it flies and lands; back to it, sulking, at the ruler.
    if (q < F(1_100)) kit.camera(0.86, 32, -12);
    else if (q < BLOW) kit.camera(lerp(0.95, 1.16, smoothstep(F(1_100), BLOW, q)), lerp(16, 0, smoothstep(F(1_100), F(2_000), q)), -18);
    else if (q < FLING) kit.camera(lerp(0.6, 0.54, smoothstep(BLOW, FLING, q)), 4, -42);
    else if (q < SPENT - F(100)) {
      // Pan after the tall one, keeping the furious face in at the left: both of them in one wide frame.
      const pan = smoothstep(FLING, FLING + F(420), q);
      kit.camera(0.54, lerp(4, 50, pan), -26);
    } else {
      // A slow push back in on it, in log space so it never lurches, and the same curve back across.
      const back = smoothstep(SPENT - F(100), SPENT + F(700), q);
      const zoom = Math.exp(lerp(Math.log(0.54), Math.log(1.05), back)) + 0.07 * smoothstep(SPENT + F(700), F(8_200), q);
      kit.camera(zoom, lerp(50, -12, back), -14);
    }
    // The outburst cuts straight to the wide shot behind its white impact frame.
    if (kit.once('blowCut', BLOW)) kit.cut();

    // ── The tall passer-by: strolls in, looks down at it, snickers behind its hand; flinches at the outburst.
    if (q < GRAB) {
      const walk = smoothstep(0, F(650), q);
      const bob = walk < 1 ? 1.6 * Math.abs(Math.sin(e / 90)) : 0;
      const flinch = bell(q, BLOW, BLOW + F(60), GRAB - F(60), GRAB);
      const lean = -4 * bell(q, F(450), F(550), F(1_600), F(1_800)) + 10 * flinch;
      kit.front(q > BLOW ? 'p06TownieDizzy' : 'p06TownieGrin', lerp(150, TOWNIE_X, walk) + 4 * flinch - body.x, TOWNIE_Y - bob - body.y, lean, 1, 1);
    } else if (q < SWING) {
      // Yanked in to the start of the swing.
      const t = smoothstep(GRAB, SWING, q);
      kit.front('p06TownieDizzy', lerp(TOWNIE_X - body.x, SWING_R, t), lerp(TOWNIE_Y - body.y, hubY, t), lerp(0, -90, t), 1, 1);
    } else if (q < FLING) {
      // Round and round over its head, feet flying outward; the wheel leans back, so the low half passes behind it.
      const a = swingAt(q);
      const deg = (a * 180) / Math.PI;
      if (Math.sin(a) < -0.15) kit.back('p06TownieDizzy', SWING_R * Math.cos(a), hubY - SWING_R * Math.sin(a), -90 - deg, 0.94, 1);
      else kit.front('p06TownieDizzy', SWING_R * Math.cos(a), hubY - SWING_R * Math.sin(a), -90 - deg, 1, 1);
      if (kit.every(60)) kit.spawn({ kind: 'p06Gust', life: 260, x: SWING_R * 0.9 * Math.cos(a), y: hubY - SWING_R * 0.9 * Math.sin(a), rot0: 90 - deg, scale0: 1.3, scale1: 0.8 });
    } else {
      // Flung: away up and over to the right, down, a bounce, a heap.
      FLUNG.x = SWING_R * Math.cos(SWING_END) + body.x;
      FLUNG.y = hubY - SWING_R * Math.sin(SWING_END) + body.y;
      tossAt(((q - FLING) * FUSE_MS) / 1000, FLUNG, flight);
      const down = flight.resting ? 1 : 0;
      const gone = 1 - smoothstep(SPENT, SPENT + F(150), q);
      kit.front('p06TownieDizzy', flight.x - body.x, flight.y + 17 * down - body.y, down ? -90 : -45 + flight.rot, 1, gone);
      if (flight.resting && q < SPENT - F(100) && kit.every(240)) {
        const t = e / 300;
        kit.spawn({ kind: 'dizzyStar', life: 520, x: flight.x - 30 - body.x + 14 * Math.cos(t), y: flight.y - 6 - body.y + 5 * Math.sin(t), vx: -24 * Math.sin(t), vy: 8 * Math.cos(t), scale0: 1.6, scale1: 1.2 });
      }
    }
    if (q > FLING && flight.bounces > 0 && kit.once('land', FLING + F(10))) {
      kit.jolt(4);
      kit.shout('ドサッ', flight.x - body.x - 10, flight.y - body.y - 46, 8, 'paper', 1.5, 900);
      for (let side = -1; side <= 1; side += 2) {
        kit.spawn({ kind: 'dust', life: 900, x: flight.x - body.x + side * 14, y: 24 - body.y, vx: side * 70, vy: -12, drag: 2, scale0: 1.6, scale1: 3.2 });
      }
    }
    if (kit.once('snicker', F(500))) kit.shout('クスッ', TOWNIE_X + 16, -66, 10, 'paper', 1.1, 900);

    // The tag drops in, swinging, pointing at it; the outburst blows it away.
    if (tag > 0.01) {
      const drop = popOut((q - TAG_IN + F(60)) / F(260));
      const swing = 6 * Math.sin(e / 160) * (1 - smoothstep(F(1_200), F(1_800), q));
      const tx = -28 - 70 * blown;
      const ty = lerp(-110, -50, drop) - 110 * blown * blown;
      kit.front('shrimpTag', tx, ty, -22 + swing - 540 * blown, 1.05, tag);
    }

    // The vein pops; the pressure builds; steam starts to whistle out.
    if (kit.once('vein', VEIN)) kit.shout('ピキッ', -48, -40, -10, 'fxRed', 1.15, 800);
    const vein = bell(q, VEIN, VEIN + F(40), SPENT, SPENT + F(200));
    if (vein > 0.01 && kit.emotes.manga) {
      const throb = 1 + 0.18 * Math.sin(e / 60);
      kit.front('anger', -16 * g, mid - 16 * g, 0, 1.2 * throb * g, vein);
      if (rage > 0.3) kit.front('anger', 18 * g, mid - 20 * g, 20, 1.1 * throb * g, rage);
    }
    // Reddening as the pressure builds, then full red once it erupts (the jump hidden in the impact frame).
    kit.tint('fxRed', 0.42 * Math.max(rage, q < BLOW + F(90) ? 0.6 * smoothstep(VEIN, BLOW, q) : 0));
    if (q < BLOW) kit.shake(1.2 * smoothstep(VEIN, BLOW, q));
    if (q > VEIN + F(200) && q < BLOW && kit.every(240)) {
      kit.spawn({ kind: 'steamCurl', life: 600, x: 8 * kit.flip(), y: -26, vy: -30, scale0: 0.5, scale1: 0.9 });
    }
    if (kit.once('rumble', F(2_500))) kit.shout('ゴゴゴ', 30, -46, 8, 'fxRed', 1.05, 700);

    // The outburst: an impact frame, a shockwave, the furious face.
    kit.flash(bell(q, BLOW - F(5), BLOW, BLOW + F(30), BLOW + F(55)));
    if (kit.once('blow', BLOW)) {
      kit.jolt(5);
      kit.spawn({ kind: 'shockRing', life: 480, y: -6, scale0: 0.6, scale1: 2.8 });
      for (let i = 0; i < 5; i++) {
        kit.spawn({ kind: 'steamPuff', life: 800, x: -16 + 8 * i, y: -40, vx: -40 + 20 * i, vy: -80, scale0: 1, scale1: 2.4 });
      }
    }
    if (rage > 0.01) {
      const chomp = Math.floor(e / 110) % 2 === 0;
      kit.front(chomp ? 'rageFace' : 'rageFaceShut', 0, mid, 0, g, Math.min(1, rage * 2));
      if (q >= GRAB && q < FLING) {
        // Both fists locked on the tall one's collar, going round with it.
        const a = q < SWING ? 0 : swingAt(q);
        const reach = smoothstep(GRAB - F(40), GRAB + F(40), q);
        const hx = lerp(30 * g, SWING_R * 0.6 * Math.cos(a), reach);
        // Held up over its head, never down over its own face.
        const hy = Math.min(lerp(mid, hubY - SWING_R * 0.6 * Math.sin(a), reach), mid - 22 * g);
        kit.hand(hx - 4 * Math.sin(a), hy - 4 * Math.cos(a));
        kit.hand(hx + 4 * Math.sin(a), hy + 4 * Math.cos(a));
      } else {
        // Limbs flailing every which way.
        const a = e / 55;
        kit.hand(-(30 + 10 * Math.cos(a)) * g, mid + 16 * Math.sin(a) * g - 4);
        kit.hand((30 + 10 * Math.cos(a + 2.2)) * g, mid + 16 * Math.sin(a + 2.2) * g - 4);
      }
      // Feet kicking the air.
      const kick = Math.sin(e / 45);
      kit.front('foot', -9 - 4 * kick, 27 + 2 * kick, -25 * kick, 1.1, rage);
      kit.front('foot', 9 - 4 * kick, 27 - 2 * kick, -25 * kick, 1.1, rage);
      // The shout bubble, off to the side away from the swing, and steam blasting off its head like a kettle.
      const pop = popOut((q - BLOW) / F(200));
      kit.front('rageBubble', -68, 8, 4 + 2 * Math.sin(e / 50), 0.72 * pop, Math.min(1, rage * 2));
      if (kit.every(150)) {
        const side = kit.flip();
        kit.spawn({ kind: 'steamPuff', life: 600, x: side * 12 * g, y: 26 - 52 * g + 4, vx: side * 40, vy: -70, scale0: 0.5, scale1: 1.2 });
      }
    }
    if (kit.once('yell', BLOW + F(40))) {
      kit.shout('ちっちゃく', -68, 2, 4, 'fxRed', 0.85, 1_300);
      kit.shout('ないっ!!', -66, 14, 4, 'fxRed', 0.95, 1_300);
    }
    if (kit.once('grab', GRAB)) {
      kit.shout('ガシッ', 44, -54, 8, 'paper', 1.3, 600);
      kit.jolt(2);
    }
    if (kit.once('spin', SWING + F(300))) kit.shout('ブンブン', 74, -124, 8, 'paper', 1.5, 900);
    if (kit.once('yell2', SWING + F(450))) kit.shout('ムキーッ!!', -68, 8, 4, 'fxRed', 1.05, 1_000);
    if (kit.once('fling', FLING)) {
      kit.jolt(2);
      kit.shout('ドリャーッ!!', -60, -104, -6, 'fxRed', 1.4, 1_000);
    }

    // Spent: panting, then sulking off to a ruler.
    if (kit.once('pant', SPENT + F(100))) kit.shout('ゼェ ゼェ', 30, -40, 8, 'paper', 0.95, 1_000);
    if (ruler > 0.01) {
      kit.back('heightRuler', -34, 26 + 30 * (1 - popOut((q - SPENT - F(400)) / F(300))), 0, 1, ruler);
    }
    // A hand laid flat on its head, slid across to the ruler to mark its height.
    const measure = bell(q, MEASURE - F(150), MEASURE, TIPTOE - F(50), TIPTOE + F(100));
    if (measure > 0.01) {
      const slide = smoothstep(MEASURE, MEASURE + F(350), q);
      kit.hand(lerp(2, -28, slide), -29);
      kit.hand(20, 14);
    } else if (stretch > 0.01) {
      // On tiptoe: hands straight up the ruler, feet on their tips.
      kit.hand(-27, -36 - 4 * stretch);
      kit.hand(14, -30 - 3 * stretch);
      kit.front('foot', -5, 26, -70, 1, stretch);
      kit.front('foot', 5, 26, 70, 1, stretch, -1);
    }
    if (kit.once('mark', MEASURE + F(350))) kit.spawn({ kind: 'spark', life: 500, x: -30, y: -29, scale0: 1, scale1: 0.5 });
    if (kit.once('strain', TIPTOE + F(150))) kit.shout('ぐぐぐ…', 26, -56, 8, 'paper', 1, 900);
    if (kit.once('sag', F(7_500))) kit.shout('しゅん…', 28, -40, 8, 'paper', 0.9, 650);
    if (q > F(7_600) && q < F(8_050) && kit.emotes.manga) kit.front('gloom', 0, -34, 0, 0.9, bell(q, F(7_600), F(7_700), F(7_900), F(8_050)));

    const mouth: [number, number] | null =
      q < F(700) ? [0.12, 0.8] : q < VEIN ? [0.05, 0.8] : q < BLOW ? [0.06, 0] : rage > 0.3 ? null : q < SPENT + F(400) ? [0.3 * Math.abs(Math.sin(e / 90)), 0] : stretch > 0.3 ? [0.1, 0] : q < F(7_900) ? [0.04, 0] : null;
    return { mouth, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { lightningBoltShift, fistToHeartSalute, sharedPotatoPunishment, emptyArmourKitten, shortFuseEruption };
