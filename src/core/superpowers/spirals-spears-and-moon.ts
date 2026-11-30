/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/spirals-spears-and-moon.ts.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, jitter, springAt, tossAt } from '../physics';
import { lerp, smoothstep } from '../spring';
import type { SpriteKind } from '../shapes';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = 180 / Math.PI;
const GROUND = 26;

/** 0..1 along a stretch of `q`, clamped. */
const along = (q: number, a: number, b: number): number => Math.min(1, Math.max(0, (q - a) / (b - a)));

/** A zoom between two framings, eased in log space so a push and a pull feel the same. */
const zoomTo = (a: number, b: number, t: number): number => Math.exp(lerp(Math.log(a), Math.log(b), t));

/** An overshooting pop from 0 to 1 (t in 0..1 and on). */
const popOut = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 + 0.12 * springAt((t - 1) * 0.6, 2.4, 6) - 0.12 * Math.exp(-6 * (t - 1) * 0.6) : 1 - (1 - t) * (1 - t) * (1 + 1.8 * t));

/**
 * The half-demon swordsman's look, drawn round the body: long hair behind
 * (crown and lower locks, each silver or black), bangs over the brow and a red
 * robe in front. The ears are worn on the head (`p34Ears`). `dark` and
 * `darkLow` turn the upper and lower hair black, 0..1, so the colour can run
 * down the hair from the top.
 */
function wearHero(kit: SuperKit, dark = 0, darkLow = 0, robe = 1): void {
  const rot = kit.body.rot;
  if (dark < 0.99) kit.back('p34ManeTop', 0, 0, rot, 1, 1 - dark);
  if (dark > 0.01) kit.back('p34ManeTopDark', 0, 0, rot, 1, dark);
  if (darkLow < 0.99) kit.back('p34ManeLow', 0, 0, rot, 1, 1 - darkLow);
  if (darkLow > 0.01) kit.back('p34ManeLowDark', 0, 0, rot, 1, darkLow);
  if (dark < 0.99) kit.front('p34Fringe', 0, 0, rot, 1, 1 - dark);
  if (dark > 0.01) kit.front('p34FringeDark', 0, 0, rot, 1, dark);
  if (robe > 0.01) kit.front('p34Robe', 0, 0, rot, 1, robe);
}

// ── the blast turned back ────────────────────────────────────────────────────

/** The beats, in q of an 8.4 s move (0.012 of q is 100 ms). */
const BW_FIRE = 0.13;
const BW_HIT = 0.19;
const BW_TURN = 0.3;
const BW_SWING = 0.375;
const BW_CUT = 0.39;
const BW_GO = 0.4;
const BW_BOOM = 0.535;
const BW_SHOULDER = 0.7;
const BW_TWITCH = [0.84, 0.9];

/** The beast, far off along the ground, and where its blast comes from and lands. */
const BEAST_X = 236;
const BEAST_SCALE = 0.9;
const MAW_X = BEAST_X - 118 * BEAST_SCALE;
const MAW_Y = GROUND - 124 * BEAST_SCALE;
const CORE_X = BEAST_X - 30 * BEAST_SCALE;
const CORE_Y = GROUND - 92 * BEAST_SCALE;
/** Where the blast meets the blade, from where the body stands at rest. */
const MEET_X = 80;
const MEET_Y = -32;
/** The four twisters: where each strikes the beast (off its core), its thickness and its delay. */
const TWISTER_END_X = [0, -34, 22, -52];
const TWISTER_END_Y = [0, 52, -58, -22];
const TWISTER_THICK = [1.7, 1.35, 1.25, 1.05];
const TWISTER_DELAY = [0, 0.012, 0.022, 0.032];
const TWISTER_RUN = 0.1;
const SPIRALS: readonly SpriteKind[] = ['p34SpiralA', 'p34SpiralB', 'p34SpiralC'];

/** Where the grip is and how the blade lies, through the move. */
const BW_GRIP = { x: 0, y: 0, angle: 0 };
function bwGrip(q: number, e: number): void {
  // Ready: held up and forward in both hands.
  let x = 21;
  let y = 4;
  let angle = -42;
  // Braced: the blade levelled into the oncoming blast.
  const brace = smoothstep(BW_FIRE, BW_HIT, q);
  x = lerp(x, 23, brace);
  y = lerp(y, 0, brace);
  angle = lerp(angle, -26, brace);
  // The wind-up for the cut: dipped low and forward.
  const dip = smoothstep(BW_TURN + 0.03, BW_SWING, q);
  x = lerp(x, 22, dip);
  y = lerp(y, 8, dip);
  angle = lerp(angle, 12, dip);
  // The cut: up through the blast and high.
  const cut = smoothstep(BW_SWING, BW_CUT, q);
  x = lerp(x, 16, cut);
  y = lerp(y, -14, cut);
  angle = lerp(angle, -74, cut);
  // Held high while the twisters go, then lowered.
  const lower = smoothstep(0.6, 0.68, q);
  x = lerp(x, 22, lower);
  y = lerp(y, 6, lower);
  angle = lerp(angle, -20, lower);
  // Up onto its shoulder, the blade leaning back past its head, the hilt in its fist; a bounce as it lands there.
  const shoulder = smoothstep(BW_SHOULDER, BW_SHOULDER + 0.04, q);
  const land = q > BW_SHOULDER + 0.04 ? springAt((q - BW_SHOULDER - 0.04) * 8.4, 2.6, 5) : 0;
  x = lerp(x, 19, shoulder);
  y = lerp(y, 10, shoulder);
  angle = lerp(angle, -76, shoulder) + 5 * land * shoulder;
  // The strain while it holds the blast.
  angle += 3.5 * jitter(e, 3) * bell(q, BW_HIT, BW_HIT + 0.02, BW_SWING - 0.01, BW_SWING);
  BW_GRIP.x = x;
  BW_GRIP.y = y;
  BW_GRIP.angle = angle;
}

/** How far each twister's head has run from the blade to the beast, 0..1. */
const twisterRun = (q: number, i: number): number => smoothstep(0, 1, along(q, BW_GO + (TWISTER_DELAY[i] as number), BW_GO + (TWISTER_DELAY[i] as number) + TWISTER_RUN));

/**
 * The blast turned back. A huge broad fang of a sword held ready; far off, a
 * towering beast of dark storm cloud opens its maw and a roaring blast of
 * purple-black power comes down at it. It plants itself and meets the blast
 * head on; pushed back, straining, the dark power coiling round the blade and
 * its own golden wind rising to meet it. It finds the spot and cuts up through
 * the blast: the two whirl together round the blade, and four great twisters
 * of golden wind wrapped round the dark power drill back along the line the
 * blast came, swallowing it, all the way into the beast, which bursts apart.
 * The blade goes onto its shoulder; a scoff; an ear twitches.
 */
const reboundTwisterSpiral: SuperpowerDef = {
  title: 'Rebound Twister Spiral',
  ms: 8_400,
  pose(p, { q, e, k }) {
    const ready = bell(q, 0, 0.03, BW_FIRE, BW_HIT);
    const plant = bell(q, BW_FIRE, BW_FIRE + 0.02, BW_HIT, BW_HIT + 0.02);
    const strain = bell(q, BW_HIT, BW_HIT + 0.015, BW_TURN + 0.03, BW_SWING);
    const spot = bell(q, BW_TURN + 0.03, BW_TURN + 0.04, BW_SWING, BW_CUT);
    const cut = bell(q, BW_SWING, BW_CUT, 0.56, 0.64);
    const smug = smoothstep(BW_SHOULDER, BW_SHOULDER + 0.05, q);
    // Ready, fierce, eyes on the beast far off.
    blend(p, fierce, Math.max(ready, plant) * k);
    p.gazeX = lerp(p.gazeX, 0.85, Math.max(ready, plant) * k);
    p.gazeY = lerp(p.gazeY, -0.35, ready * k);
    // Planting itself: squat and heavy.
    p.stretch -= 0.09 * plant * k;
    p.y += 1.5 * plant * k;
    // Holding the blast: shoved back, leaning into it, eyes screwed up, trembling.
    const shove = smoothstep(BW_HIT, BW_HIT + 0.05, q);
    blend(p, squeeze, 0.75 * strain * k);
    p.x -= 9 * shove * strain * k;
    p.rot += 9 * strain * k;
    p.stretch -= 0.06 * strain * k;
    p.x += 0.9 * jitter(e, 5) * strain * k;
    // It finds the spot: eyes snap open.
    blend(p, wide, spot * k);
    p.gazeX = lerp(p.gazeX, 0.9, spot * k);
    p.x -= 9 * spot * k;
    // The cut: rising up through it, stretched tall, leaning back, yelling.
    blend(p, fierce, cut * k);
    p.stretch += 0.12 * cut * (1 - smoothstep(BW_CUT, 0.46, q) * 0.6) * k;
    p.rot -= 10 * cut * k;
    p.y -= 2 * cut * k;
    p.x -= 6 * cut * k;
    p.gazeX = lerp(p.gazeX, 1, cut * k);
    p.gazeY = lerp(p.gazeY, -0.25, cut * k);
    // Smug: blade on its shoulder, half-lidded, looking away.
    blend(p, halfLid, smug * k);
    p.gazeX = lerp(p.gazeX, -0.65, smug * k);
    p.gazeY = lerp(p.gazeY, 0.05, smug * k);
    p.rot -= 4 * smug * k;
    // An ear twitches: a quick flick of the head, twice.
    for (const at of BW_TWITCH) p.rot += 3.5 * Math.sin((q - at) * 600) * bell(q, at, at + 0.004, at + 0.02, at + 0.03) * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const world = smoothstep(0, 0.03, q) * (1 - smoothstep(0.66, 0.72, q));

    // The shots: wide to see the beast; a hard cut on the blast's impact to
    // close on the strain; a hard cut on the white frame of the cut to wide as
    // the twisters go home, the little thing well inside the left of the
    // frame; a slow push back in for the scoff.
    if (q < BW_HIT) kit.camera(zoomTo(1, 0.44, smoothstep(0, 0.1, q)), lerp(0, 95, smoothstep(0, 0.1, q)));
    else if (q < BW_CUT) kit.camera(lerp(1.04, 1.14, smoothstep(BW_HIT, BW_SWING, q)), 4, 0, -3);
    else if (q < 0.6) kit.camera(0.42, 62);
    else {
      const back = smoothstep(0.6, 0.73, q);
      kit.camera(zoomTo(0.42, 1.05, back), lerp(62, 2, back));
    }
    if (kit.once('camCut', BW_CUT)) kit.cut();
    kit.shake(1.2 * bell(q, BW_HIT, BW_HIT + 0.01, BW_SWING - 0.02, BW_SWING) + 0.6 * bell(q, BW_FIRE - 0.06, BW_FIRE - 0.02, BW_FIRE, BW_HIT));

    wearHero(kit);
    kit.eyes('fxGold');

    // The beast, far off: churning; it rears before it fires; shaken as the twisters bore in; then gone.
    const beastGone = smoothstep(BW_BOOM, BW_BOOM + 0.02, q);
    if (world * (1 - beastGone) > 0.01) {
      const rear = bell(q, BW_FIRE - 0.06, BW_FIRE - 0.01, BW_FIRE, BW_FIRE + 0.03);
      const writhe = bell(q, BW_BOOM - 0.04, BW_BOOM - 0.01, BW_BOOM, BW_BOOM + 0.01);
      const sway = 1.5 * Math.sin(e / 400) + 3 * jitter(e * 2, 9) * writhe;
      kit.back('p34Beast', wx + BEAST_X + sway, wy + GROUND, -4 * rear + 2 * Math.sin(e / 700), BEAST_SCALE * (1 + 0.03 * rear + 0.05 * writhe), world * (1 - beastGone));
    }
    // Its maw fills with dark power before it fires.
    const charge = bell(q, 0.03, BW_FIRE - 0.005, BW_FIRE + 0.01, BW_FIRE + 0.04);
    if (charge > 0.01) kit.back('p34Maw', wx + MAW_X, wy + MAW_Y, (e / 4) % 360, 0.35 + 0.7 * smoothstep(0.03, BW_FIRE, q) + 0.05 * Math.sin(e / 40), charge);
    if (q > 0.04 && q < BW_FIRE && kit.every(90, 'suck')) {
      const a = kit.random() * Math.PI * 2;
      kit.spawn({ kind: 'p34CloudBit', life: 420, x: wx + MAW_X + 60 * Math.cos(a), y: wy + MAW_Y + 40 * Math.sin(a), vx: -140 * Math.cos(a), vy: -95 * Math.sin(a), scale0: 0.8, scale1: 0.2 });
    }
    if (kit.once('fire', BW_FIRE)) {
      kit.jolt(3);
      kit.shout('ゴオオオッ', wx + MAW_X - 10, wy + MAW_Y - 54, -6, 'fxPurple', 2.2, 1_200);
    }

    // The blast: from the maw to its head, which runs down to the blade, holds there, and is swallowed by the twisters.
    const blastOn = smoothstep(BW_FIRE, BW_FIRE + 0.005, q) * (1 - smoothstep(BW_GO + 0.09, BW_GO + 0.11, q));
    if (blastOn > 0.01) {
      const reach = smoothstep(BW_FIRE, BW_HIT, q);
      const eaten = smoothstep(BW_GO, BW_GO + TWISTER_RUN * 0.9, q);
      const headX = lerp(MAW_X, lerp(MEET_X, MAW_X, eaten), reach);
      const headY = lerp(MAW_Y, lerp(MEET_Y, MAW_Y, eaten), reach);
      const dx = MAW_X - headX;
      const dy = MAW_Y - headY;
      const len = Math.hypot(dx, dy);
      const rot = Math.atan2(dy, dx) * DEG;
      const flick = Math.floor(e / 60) % 2 === 0;
      const thick = 1 + 0.08 * Math.sin(e / 30);
      if (len > 2) kit.back(flick ? 'p34BlastA' : 'p34BlastB', wx + headX, wy + headY, rot, thick, blastOn, len / (50 * thick));
      kit.back('p34BlastHead', wx + headX, wy + headY, (e / 3) % 360, (0.7 + 0.1 * Math.sin(e / 35)) * (1 + 0.3 * smoothstep(BW_HIT, BW_SWING, q)), blastOn);
      // The dark light it throws on the little thing.
      kit.tint('fxPurple', 0.22 * blastOn * smoothstep(BW_FIRE, BW_HIT, q));
    }
    // Where the blast meets the blade: dark sparks spraying off it, the ground scoured.
    const meeting = q > BW_HIT && q < BW_SWING;
    if (meeting && kit.every(45, 'spray')) {
      const a = -Math.PI / 2 + (kit.random() - 0.5) * 2.6;
      kit.spawn({ kind: kit.flip() > 0 ? 'spark' : 'p34CloudBit', life: 420, x: wx + MEET_X, y: wy + MEET_Y, vx: 150 * Math.cos(a) - 40, vy: 150 * Math.sin(a), drag: 3, scale0: 0.9, scale1: 0.3, spin: 300 });
    }
    if (meeting && kit.every(140, 'scour')) {
      kit.spawn({ kind: 'dust', life: 700, x: 18 * kit.flip(), y: 22, vx: -50 - 30 * kit.random(), vy: -12, drag: 2, scale0: 1, scale1: 2.2 });
    }
    if (kit.once('meet', BW_HIT)) {
      kit.cut();
      kit.jolt(5);
      kit.flash(0.5);
      kit.shout('ズアアッ', 20, -66, -8, 'fxPink', 1.6, 1_000);
      kit.spawn({ kind: 'p34RingPurple', life: 420, x: wx + MEET_X, y: wy + MEET_Y, scale0: 0.4, scale1: 1.6 });
    }
    if (kit.once('grit', BW_HIT + 0.05)) kit.shout('ぐっ…!', -30, -44, -8, 'paper', 1.1, 900);

    // The sword, gripped in both hands.
    bwGrip(q, e);
    const g = BW_GRIP;
    const onShoulder = q > BW_SHOULDER + 0.015;
    kit.put('p34Fang', g.x, g.y, g.angle, 1);
    const ux = Math.cos(g.angle / DEG);
    const uy = Math.sin(g.angle / DEG);
    kit.hand(g.x - 2 * ux, g.y - 2 * uy);
    if (!onShoulder || q < BW_SHOULDER + 0.03) kit.hand(g.x - 11 * ux, g.y - 11 * uy);
    // Its own wind rising: the blade glows gold while it holds the blast and as it cuts.
    const golden = bell(q, BW_HIT + 0.03, BW_TURN, BW_CUT + 0.02, 0.5);
    if (golden > 0.01) kit.put('p34FangGlow', g.x, g.y, g.angle, 1, golden * (0.5 + 0.15 * Math.sin(e / 45)));

    // The whirl: the dark power and the golden wind spinning together round the blade.
    const whirl = bell(q, BW_TURN, BW_SWING - 0.01, BW_GO + 0.01, BW_GO + 0.05);
    if (whirl > 0.01) {
      const grow = smoothstep(BW_TURN, BW_CUT, q);
      const size = 0.45 + 0.6 * grow + 0.5 * smoothstep(BW_CUT, BW_GO + 0.05, q);
      const mx = lerp(g.x + 34 * ux, wx + MEET_X - 8, 0.5);
      const my = lerp(g.y + 34 * uy, wy + MEET_Y, 0.5);
      kit.front('p34Whirl', mx, my, -(e / 1.6) % 360, size, whirl * 0.95);
      kit.front('p34Whirl', mx, my, -(e / 2.4 + 45) % 360, size * 0.6, whirl * 0.7);
    }
    if (kit.once('spot', BW_TURN + 0.035)) kit.spawn({ kind: 'glint', life: 380, x: wx + MEET_X - 14, y: wy + MEET_Y - 4, scale0: 0.6, scale1: 1.8, spin: 160 });

    // The cut: the trail, a white frame, the yell.
    const smear = bell(q, BW_SWING, BW_SWING + 0.004, BW_CUT + 0.004, BW_CUT + 0.016);
    if (smear > 0.01) kit.front('p34Smear', g.x, g.y, -8, 0.95, smear);
    kit.flash(bell(q, BW_CUT - 0.002, BW_CUT, BW_CUT + 0.004, BW_CUT + 0.008));
    const white = bell(q, BW_CUT - 0.001, BW_CUT, BW_CUT + 0.003, BW_CUT + 0.009);
    if (white > 0.01) kit.front('veilWhite', wx + MEET_X - 10, wy + MEET_Y, 0, 0.8, white);
    if (kit.once('cut', BW_CUT)) {
      kit.jolt(6);
      kit.shout('うおおおっ!', -70, -78, -10, 'fxGold', 2.4, 1_400);
      kit.spawn({ kind: 'p34RingGold', life: 480, x: wx + MEET_X - 10, y: wy + MEET_Y, scale0: 0.5, scale1: 2.6 });
    }

    // The twisters: four of them, drilling back along the blast into the beast; they roar on a while, then unwind upward.
    const twisting = smoothstep(BW_GO, BW_GO + 0.004, q) * (1 - smoothstep(0.6, 0.66, q));
    if (twisting > 0.01) {
      const phase = Math.floor(e / 40);
      const fold = smoothstep(0.58, 0.66, q);
      for (let i = 0; i < 4; i++) {
        const run = twisterRun(q, i);
        if (run <= 0) continue;
        const thick = (TWISTER_THICK[i] as number) * (1 + 0.06 * Math.sin(e / 50 + i));
        // Each sets off from the blade and drills to its own spot on the beast, writhing a little as it goes.
        const x1 = CORE_X + (TWISTER_END_X[i] as number) + 30;
        const y1 = CORE_Y + (TWISTER_END_Y[i] as number) + 6 * Math.sin(e / 160 + i * 1.3);
        const x0 = lerp(MEET_X - 18, x1, fold * 0.8);
        const y0 = lerp(MEET_Y + 7 * (i - 1.5), y1, fold * 0.8);
        const full = Math.hypot(x1 - x0, y1 - y0);
        const len = Math.max(6, full * run);
        const rot = Math.atan2(y1 - y0, x1 - x0) * DEG;
        kit.front(SPIRALS[(phase + i) % 3] as SpriteKind, wx + x0, wy + y0, rot, thick * (1 - 0.5 * fold), twisting, len / (100 * thick * (1 - 0.5 * fold)));
      }
      // Gold and purple light washed along the line and on the little thing.
      kit.back('haloGold', wx + (MEET_X + CORE_X) / 2, wy + (MEET_Y + CORE_Y) / 2, -20, 1.6, 0.6 * twisting, 2.2);
      kit.tint('fxGold', 0.16 * twisting);
      if (kit.every(70, 'gust')) {
        kit.spawn({ kind: 'streak', life: 360, x: wx + MEET_X + 140 * kit.random(), y: wy + MEET_Y - 30 - 50 * kit.random(), vx: 260, vy: -60, scale0: 1.4, scale1: 0.6, rot0: -14 });
      }
    }
    if (kit.once('go', BW_GO)) {
      kit.jolt(4);
      kit.shout('ゴオオオオッ', 70, -110, -6, 'fxGold', 2.2, 1_800);
    }

    // The beast bursts: a white frame on it, the blow, rags of cloud flung far.
    const blast = bell(q, BW_BOOM - 0.003, BW_BOOM, BW_BOOM + 0.015, BW_BOOM + 0.07);
    if (blast > 0.01) {
      kit.front('haloGold', wx + CORE_X, wy + CORE_Y, 0, 1.6 + 1.4 * smoothstep(BW_BOOM, BW_BOOM + 0.05, q), blast);
      kit.front('veilWhite', wx + CORE_X, wy + CORE_Y, 0, 0.9, 0.9 * bell(q, BW_BOOM - 0.002, BW_BOOM, BW_BOOM + 0.006, BW_BOOM + 0.02));
    }
    if (kit.once('boom', BW_BOOM)) {
      kit.jolt(10);
      kit.shout('ドゴオオォン', wx + CORE_X - 80, wy + CORE_Y - 90, 8, 'fxOrange', 2.8, 900);
      kit.spawn({ kind: 'p34RingGold', life: 620, x: wx + CORE_X, y: wy + CORE_Y, scale0: 1, scale1: 5 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.3 * kit.random();
        kit.spawn({ kind: 'p34CloudBit', life: 900 + 250 * kit.random(), x: wx + CORE_X + 20 * Math.cos(a), y: wy + CORE_Y + 20 * Math.sin(a), vx: 240 * Math.cos(a), vy: 180 * Math.sin(a) - 30, drag: 2.4, scale0: 2 + kit.random(), scale1: 1.2, spin: 90 * kit.flip() });
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        kit.spawn({ kind: 'spark', life: 700, x: wx + CORE_X, y: wy + CORE_Y, vx: 260 * Math.cos(a), vy: 260 * Math.sin(a), drag: 3, scale0: 2, scale1: 0.5, spin: 300 });
      }
    }
    // Smoke hanging where it stood.
    if (q > BW_BOOM + 0.02 && q < 0.6 && kit.every(150, 'smoke')) {
      kit.spawn({ kind: 'smokePuff', life: 800, x: wx + CORE_X - 40 + 80 * kit.random(), y: wy + GROUND - 10 - 60 * kit.random(), vx: 10, vy: -18, drag: 1, scale0: 2, scale1: 3.6 });
    }

    // The scoff, and an ear that twitches.
    if (kit.once('feh', 0.77)) kit.shout('けっ!', -52, -44, -10, 'paper', 1.5, 1_100);
    for (let i = 0; i < BW_TWITCH.length; i++) {
      const at = BW_TWITCH[i] as number;
      const twitch = bell(q, at, at + 0.004, at + 0.03, at + 0.045);
      if (twitch > 0.01) kit.front('twitchMarks', 22, -40, 0, 1.4, twitch);
    }

    const yell = q > BW_CUT - 0.005 && q < 0.52;
    const mouth: [number, number] | [number, number, number] | null = yell ? [0.85, 0.2] : q > BW_HIT && q < BW_SWING ? [0.12, 0] : q > 0.76 && q < 0.8 ? [0.35, 0.1] : q > BW_SHOULDER ? [0.04, 0.5, 1] : null;
    return { mouth, head: q < 0.985 ? 'p34Ears' : null };
  },
};

// ── the crystal blade's barrage ──────────────────────────────────────────────

/** The beats, in q of an 8 s move (0.0125 of q is 100 ms). */
const DS_RAISE = 0.06;
const DS_CHANGE = 0.13;
const DS_CRYSTAL = 0.22;
const DS_WIND = 0.27;
const DS_SWING = 0.315;
const DS_CUT = 0.328;
const DS_SHATTER = 0.57;
const DS_FADE = 0.64;
const DS_THROW = 0.71;
const DS_BONK = 0.8;
/** The wall far off along the ground. */
const WALL_X = 162;
const WALL_SCALE = 1.35;
/** The spears: when each leaves, where it sets off and where it strikes the wall. Fixed, so every run is the same. */
const SPEARS = 30;
const SPEAR_FLIGHT = 0.028;
const hash = (i: number, seed: number): number => {
  const x = Math.sin(i * 91.7 + seed * 47.3) * 24634.6345;
  return x - Math.floor(x);
};
const SPEAR_T0: number[] = [];
const SPEAR_SX: number[] = [];
const SPEAR_SY: number[] = [];
const SPEAR_TX: number[] = [];
const SPEAR_TY: number[] = [];
for (let i = 0; i < SPEARS; i++) {
  SPEAR_T0.push(DS_CUT - 0.004 + (0.11 * i) / (SPEARS - 1) + 0.004 * hash(i, 1));
  SPEAR_SX.push(34 + 36 * hash(i, 2));
  SPEAR_SY.push(-40 + 44 * hash(i, 3));
  const h = hash(i, 4);
  SPEAR_TY.push(GROUND - WALL_SCALE * (8 + 84 * h));
  // The wall's face leans in toward its rounded top.
  SPEAR_TX.push(WALL_X + WALL_SCALE * (-58 + 34 * h * h + 10 * hash(i, 5)));
}
const SHARD_OUT = { x: 0, y: 0 };
const SHARD_TOSS = { x: 0, y: -30, vx: 70, vy: -150, gravity: 560, floor: GROUND - 2, bounce: 0.4, grip: 0.6, spin: 620 };
const SHARD_AT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };

const DS_GRIP = { x: 0, y: 0, angle: 0 };
function dsGrip(q: number, e: number): void {
  // Held ready at its side, the blade forward.
  let x = 22;
  let y = 8;
  let angle = -30;
  // Raised straight up over its head.
  const raise = smoothstep(DS_RAISE, DS_CHANGE - 0.01, q);
  x = lerp(x, 6, raise);
  y = lerp(y, -24, raise);
  angle = lerp(angle, -88, raise);
  // Wound back behind its head.
  const wind = smoothstep(DS_WIND, DS_SWING, q);
  x = lerp(x, -6, wind);
  y = lerp(y, -18, wind);
  angle = lerp(angle, -168, wind);
  // The swing: over and down, forward.
  const swing = smoothstep(DS_SWING, DS_CUT, q);
  x = lerp(x, 24, swing);
  y = lerp(y, 2, swing);
  angle = lerp(angle, 12, swing);
  // Lowered, proud, the blade pointing up again.
  const rest = smoothstep(0.6, 0.66, q);
  x = lerp(x, 22, rest);
  y = lerp(y, 6, rest);
  angle = lerp(angle, -40, rest);
  // A tremble of strength as it holds it high, and as it waits for the swing.
  angle += 1.5 * jitter(e, 4) * bell(q, DS_CHANGE, DS_CHANGE + 0.02, DS_SWING - 0.01, DS_SWING);
  DS_GRIP.x = x;
  DS_GRIP.y = y;
  DS_GRIP.angle = angle;
}

/**
 * The crystal blade's barrage. It raises the great fang of a sword high, and
 * the blade turns to crystal from the hilt to the tip, faceted pale blue and
 * white, glittering. Wide: a wall of boulders far off along the ground. It
 * winds back and swings, and a storm of long crystal spears streams from the
 * blade, ringing as they strike, until the wall bristles with them; it cracks
 * and bursts apart. The blade fades back to steel. A last shard comes tumbling
 * back out of the sky and bonks it on the head.
 */
const diamondSpearBarrage: SuperpowerDef = {
  title: 'Diamond Spear Barrage',
  ms: 8_000,
  pose(p, { q, e, k }) {
    const look = bell(q, DS_RAISE, DS_CHANGE, DS_CRYSTAL + 0.02, DS_WIND);
    const marvel = bell(q, DS_CHANGE + 0.03, DS_CRYSTAL, DS_CRYSTAL + 0.02, DS_WIND);
    const wind = bell(q, DS_WIND, DS_SWING, DS_SWING + 0.004, DS_CUT);
    const swing = bell(q, DS_SWING, DS_CUT, 0.5, 0.58);
    const proud = bell(q, 0.6, 0.65, DS_BONK - 0.01, DS_BONK);
    const bonk = bell(q, DS_BONK, DS_BONK + 0.006, DS_BONK + 0.03, DS_BONK + 0.06);
    const dizzy = smoothstep(DS_BONK + 0.02, DS_BONK + 0.05, q);
    // Eyes up on the blade as it rises; wide with wonder as it turns to crystal.
    blend(p, fierce, look * (1 - marvel) * k);
    p.gazeY = lerp(p.gazeY, -0.8, look * k);
    p.gazeX = lerp(p.gazeX, 0.1, look * k);
    blend(p, wide, marvel * k);
    p.stretch += 0.05 * look * k;
    // Wound back: leaning away, squat with the strain.
    blend(p, fierce, wind * k);
    p.rot -= 12 * wind * k;
    p.x -= 4 * wind * k;
    p.stretch -= 0.06 * wind * k;
    p.gazeX = lerp(p.gazeX, 1, wind * k);
    p.gazeY = lerp(p.gazeY, -0.2, wind * k);
    // The swing: thrown forward, then held, eyes on the wall far off.
    blend(p, fierce, swing * k);
    p.rot += 14 * swing * k;
    p.x += 5 * swing * k;
    p.gazeX = lerp(p.gazeX, 1, swing * k);
    p.gazeY = lerp(p.gazeY, -0.15, swing * k);
    // Proud, chin up.
    blend(p, happy, proud * k);
    p.rot -= 4 * proud * k;
    p.stretch += 0.04 * proud * k;
    // It looks up at what is coming, too late.
    const spot = bell(q, DS_BONK - 0.04, DS_BONK - 0.02, DS_BONK, DS_BONK + 0.002);
    blend(p, round, spot * k);
    p.gazeY = lerp(p.gazeY, -1, spot * k);
    p.gazeX = lerp(p.gazeX, 0.5, spot * k);
    // Bonk: squashed flat for an instant, eyes screwed shut.
    blend(p, squeeze, bonk * k);
    p.stretch -= 0.2 * bonk * k;
    p.y += 3 * bonk * k;
    // Dizzy: wobbling, eyes woozy.
    blend(p, sad, dizzy * k);
    blend(p, halfLid, dizzy * k);
    p.rot += 7 * Math.sin(e / 140) * dizzy * k;
    p.x += 1.4 * Math.sin(e / 280) * dizzy * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;

    // The shots: medium; a gentle push in on the blade turning to crystal; back
    // to medium for the wind-up, the raised blade in frame; a hard cut on the
    // white frame of the swing to wide for the storm, the little thing well
    // inside the left; a slow push back in for the end, with room for the
    // shard to fall in.
    if (q < DS_CUT) {
      const push = smoothstep(DS_RAISE - 0.01, DS_CHANGE + 0.02, q) * (1 - smoothstep(DS_CRYSTAL + 0.02, DS_WIND + 0.02, q));
      kit.camera(zoomTo(1.02, 1.3, push), 6, 0);
    } else {
      const back = smoothstep(0.62, 0.76, q);
      kit.camera(zoomTo(0.4, 1.05, back), lerp(78, 26, back));
    }
    if (kit.once('camCut', DS_CUT)) kit.cut();

    wearHero(kit);
    kit.eyes('fxGold');

    // The blade: steel, turning to crystal from the hilt out, then back to steel.
    dsGrip(q, e);
    const g = DS_GRIP;
    const crystal = smoothstep(DS_CHANGE, DS_CRYSTAL, q) * (1 - smoothstep(DS_FADE, DS_FADE + 0.05, q));
    kit.put('p34Fang', g.x, g.y, g.angle, 1, 1 - 0.85 * crystal);
    if (crystal > 0.01) kit.put('p34FangDiamond', g.x, g.y, g.angle, 1, crystal);
    const ux = Math.cos(g.angle / DEG);
    const uy = Math.sin(g.angle / DEG);
    kit.hand(g.x - 2 * ux, g.y - 2 * uy);
    kit.hand(g.x - 11 * ux, g.y - 11 * uy);
    // The change runs up the blade: a ring of light and sparkles at its front.
    if (q > DS_CHANGE && q < DS_CRYSTAL && kit.every(55, 'grow')) {
      const along = 12 + 64 * smoothstep(DS_CHANGE, DS_CRYSTAL, q);
      kit.spawn({ kind: 'glint', life: 420, x: g.x + along * ux + 8 * (kit.random() - 0.5), y: g.y + along * uy + 8 * (kit.random() - 0.5), scale0: 0.5, scale1: 1.2, spin: 200 });
    }
    if (kit.once('ring', DS_CHANGE + 0.01)) kit.shout('キィィン', -36, -66, -8, 'fxCyan', 1.5, 1_200);
    if (kit.once('gleam', DS_CRYSTAL)) {
      kit.spawn({ kind: 'glint', life: 700, x: g.x + 60 * ux, y: g.y + 60 * uy, scale0: 1, scale1: 2.6, spin: 120 });
      kit.spawn({ kind: 'p34RingCyan', life: 400, x: g.x + 40 * ux, y: g.y + 40 * uy, scale0: 0.3, scale1: 1.4 });
    }
    // Pale light off the crystal on the body while it glitters.
    if (crystal > 0.01) {
      kit.back('veilWhite', g.x + 40 * ux, g.y + 40 * uy, 0, 0.35, 0.35 * crystal * bell(q, DS_CHANGE, DS_CRYSTAL, DS_WIND, DS_SWING));
      kit.tint('fxCyan', 0.12 * crystal);
      if (kit.every(260, 'twinkle')) kit.spawn({ kind: 'glint', life: 360, x: g.x + (20 + 50 * kit.random()) * ux, y: g.y + (20 + 50 * kit.random()) * uy - 4, scale0: 0.4, scale1: 1, spin: 160 });
    }

    // The wall far off: whole, bristling, cracking, trembling; then gone.
    const world = smoothstep(DS_WIND - 0.03, DS_WIND, q) * (1 - smoothstep(DS_SHATTER, DS_SHATTER + 0.003, q));
    const tremble = bell(q, 0.5, 0.53, DS_SHATTER - 0.002, DS_SHATTER) * jitter(e * 2, 8);
    if (world > 0.01) {
      kit.front('p34Wall', wx + WALL_X + 1.5 * tremble, wy + GROUND, 0, WALL_SCALE, world);
      const cracks = smoothstep(0.44, 0.55, q);
      if (cracks > 0.01) kit.front('p34WallCracks', wx + WALL_X + 1.5 * tremble, wy + GROUND, 0, WALL_SCALE, cracks * world);
    }

    // The swing's trail and the white frame.
    const smear = bell(q, DS_SWING, DS_SWING + 0.004, DS_CUT + 0.004, DS_CUT + 0.016);
    if (smear > 0.01) kit.front('p34Smear', g.x, g.y, 168, 0.9, smear, -1);
    kit.flash(bell(q, DS_CUT - 0.002, DS_CUT, DS_CUT + 0.003, DS_CUT + 0.007));
    if (kit.once('cut', DS_CUT)) {
      kit.jolt(5);
      kit.shout('うおおおっ!', -60, -70, -10, 'fxCyan', 2.2, 1_300);
    }

    // The storm of spears: each flies straight and fast, then stands in the wall until it bursts.
    const standing = q < DS_SHATTER;
    for (let i = 0; i < SPEARS; i++) {
      const t0 = SPEAR_T0[i] as number;
      if (q < t0 || !standing) continue;
      const sx = SPEAR_SX[i] as number;
      const sy = SPEAR_SY[i] as number;
      const tx = SPEAR_TX[i] as number;
      const ty = SPEAR_TY[i] as number;
      const dx = tx - sx;
      const dy = ty - sy;
      const len = Math.hypot(dx, dy);
      const f = Math.min(1, (q - t0) / SPEAR_FLIGHT);
      const ex = dx / len;
      const ey = dy / len;
      // The tip runs from the blade to the wall and sinks a little way in.
      const tipX = sx + dx * f + ex * 9 * (f >= 1 ? 1 : 0);
      const tipY = sy + dy * f + ey * 9 * (f >= 1 ? 1 : 0);
      const size = 1.1 + 0.3 * hash(i, 6);
      const quiver = f >= 1 ? 2 * springAt((q - t0 - SPEAR_FLIGHT) * 8, 9, 10) : 0;
      kit.front('p34Spear', wx + tipX - ex * 40 * size, wy + tipY - ey * 40 * size, Math.atan2(dy, dx) * DEG + quiver, size, world);
      if (f < 1 && f > 0.15 && i % 3 === 0 && kit.every(60, 'trail')) {
        kit.spawn({ kind: 'glint', life: 220, x: wx + tipX - ex * 30, y: wy + tipY - ey * 30, scale0: 0.5, scale1: 0.2 });
      }
      if (kit.once(`hit${i}`, t0 + SPEAR_FLIGHT)) {
        kit.spawn({ kind: 'spark', life: 260, x: wx + tx, y: wy + ty, vx: -60, vy: -40 * kit.random(), drag: 4, scale0: 0.9, scale1: 0.3 });
        if (i % 6 === 2) kit.shout(i % 12 === 2 ? 'キンッ' : 'カカッ', wx + tx - 30 + 20 * kit.random(), wy + ty - 30, -8 + 16 * kit.random(), 'fxCyan', 1.1, 600);
        if (i % 5 === 0) kit.jolt(1.5);
      }
    }
    if (kit.once('volley', DS_CUT + 0.01)) kit.shout('シュシュシュッ', 60, -96, -6, 'fxWhite', 1.6, 1_200);

    // The wall bursts: a white frame on it, rock and crystal flung out to fall and lie.
    const burst = bell(q, DS_SHATTER - 0.002, DS_SHATTER, DS_SHATTER + 0.01, DS_SHATTER + 0.05);
    if (burst > 0.01) kit.front('veilWhite', wx + WALL_X, wy - 20, 0, 0.7 + 0.4 * burst, burst);
    if (kit.once('shatter', DS_SHATTER)) {
      kit.jolt(8);
      kit.shout('ガシャアァン', wx + WALL_X - 80, wy - 110, 6, 'fxCyan', 2.4, 1_300);
      kit.spawn({ kind: 'p34RingCyan', life: 520, x: wx + WALL_X, y: wy - 30, scale0: 0.8, scale1: 3.4 });
      for (let i = 0; i < 12; i++) {
        kit.spawn({
          kind: i % 3 === 0 ? 'pebble' : 'rock',
          life: 1_700,
          x: wx + WALL_X - 30 + 60 * kit.random(),
          y: wy - 10 - 70 * kit.random(),
          vx: -50 + 230 * kit.random(),
          vy: -120 - 180 * kit.random(),
          gravity: 560,
          floor: wy + GROUND,
          bounce: 0.4,
          spin: 400 * kit.flip(),
          scale0: 2 + 1.6 * kit.random(),
          scale1: 1.8,
        });
      }
      for (let i = 0; i < 10; i++) {
        kit.spawn({ kind: 'p34Spear', life: 1_400, x: wx + WALL_X - 30 + 50 * kit.random(), y: wy - 10 - 70 * kit.random(), vx: -40 + 220 * kit.random(), vy: -160 - 120 * kit.random(), gravity: 560, floor: wy + GROUND - 2, bounce: 0.3, spin: 700 * kit.flip(), scale0: 0.6, scale1: 0.5 });
      }
      for (let i = 0; i < 6; i++) {
        kit.spawn({ kind: 'glint', life: 900, x: wx + WALL_X - 40 + 80 * kit.random(), y: wy - 90 * kit.random(), vy: -20, scale0: 1.4, scale1: 0.4, spin: 200 });
        kit.spawn({ kind: 'smokePuff', life: 900, x: wx + WALL_X - 40 + 16 * i, y: wy + GROUND - 14, vx: -30 + 12 * i, vy: -20, drag: 1.6, scale0: 1.4, scale1: 2.8 });
      }
    }

    // Back to steel, with a last glitter and a soft chime.
    if (q > DS_FADE && q < DS_FADE + 0.05 && kit.every(70, 'melt')) {
      const along = 10 + 64 * kit.random();
      kit.spawn({ kind: 'glint', life: 380, x: g.x + along * ux, y: g.y + along * uy, vy: -20, scale0: 0.8, scale1: 0.2, spin: 200 });
    }
    if (kit.once('chime', DS_FADE)) kit.shout('シャラン', 26, -58, 8, 'fxCyan', 1.1, 900);

    // One shard comes tumbling back out of the sky, onto its head, and off to lie on the ground.
    if (q > DS_THROW && q < DS_BONK) {
      const f = along(q, DS_THROW, DS_BONK);
      arcAt(f * f * (3 - 2 * f) * 0.4 + f * 0.6, 150, -110, 2, -32, 60, SHARD_OUT);
      kit.front('p34Spear', wx + SHARD_OUT.x, wy + SHARD_OUT.y, (e * 1.1) % 360, 0.6, 1);
      if (kit.every(70, 'shardTrail')) kit.spawn({ kind: 'glint', life: 260, x: wx + SHARD_OUT.x, y: wy + SHARD_OUT.y, scale0: 0.5, scale1: 0.2 });
    } else if (q >= DS_BONK) {
      SHARD_TOSS.x = 2;
      tossAt((q - DS_BONK) * 8, SHARD_TOSS, SHARD_AT);
      kit.front('p34Spear', wx + SHARD_AT.x - 12, wy + SHARD_AT.y, SHARD_AT.rot, 0.6, 1);
    }
    if (kit.once('whistle', DS_THROW + 0.02)) kit.shout('ヒュルル…', 60, -86, 10, 'paper', 1, 900);
    kit.flash(0.5 * bell(q, DS_BONK - 0.002, DS_BONK, DS_BONK + 0.003, DS_BONK + 0.006));
    if (kit.once('bonk', DS_BONK)) {
      kit.jolt(3);
      kit.shout('ゴンッ!', -46, -54, -10, 'paper', 1.7, 1_000);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'spark', life: 360, x: 0, y: -30, vx: 90 * Math.cos(i * 1.6 - 2.6), vy: 90 * Math.sin(i * 1.6 - 2.6), drag: 3, scale0: 0.9, scale1: 0.3 });
    }
    // The lump and the stars going round.
    const lump = smoothstep(DS_BONK, DS_BONK + 0.02, q);
    if (lump > 0.01) kit.front('p34Bump', 3, -25, kit.body.rot, popOut(along(q, DS_BONK, DS_BONK + 0.03)) * 1.1, lump);
    const stars = bell(q, DS_BONK + 0.01, DS_BONK + 0.03, 0.95, 0.98);
    if (stars > 0.01) {
      for (let i = 0; i < 3; i++) {
        const a = e / 240 + (i * Math.PI * 2) / 3;
        kit.front('dizzyStar', 24 * Math.cos(a), -30 + 5 * Math.sin(a), e / 5, 1.1, stars * (Math.sin(a) > -0.3 ? 1 : 0.5));
      }
    }
    if (kit.once('sweat', DS_BONK + 0.05)) kit.sweat();

    const yell = q > DS_CUT - 0.004 && q < 0.42;
    const mouth: [number, number] | [number, number, number] | null = yell ? [0.8, 0.2] : q > DS_CHANGE + 0.03 && q < DS_WIND ? [0.3, 0] : q > 0.6 && q < DS_BONK - 0.03 ? [0.1, 0.7] : q > DS_BONK && q < DS_BONK + 0.05 ? [0.5, 0] : q > DS_BONK ? [0.1, 0] : null;
    return { mouth, head: q < 0.985 ? 'p34Ears' : null };
  },
};

// ── the monk's slap ──────────────────────────────────────────────────────────

/** The beats, in q of a 7.6 s move (0.013 of q is 100 ms). */
const SL_SHUFFLE = 0.1;
const SL_GLANCE = 0.19;
const SL_NOTICE = 0.27;
const SL_HIT = [0.33, 0.645];
const SL_SWING = 0.014;
const SL_AGAIN = 0.5;
/** The pal: where it stands, how big it is. */
const PAL_X = 74;
const PAL_SCALE = 0.72;
const PAL_Y = GROUND - 26 * PAL_SCALE;
/** Its own place along the ground: shuffled up close twice, knocked back twice. */
function monkX(q: number): number {
  // Little sideways shuffles: four steps, each a quick slide.
  const steps = (a: number, b: number, n: number): number => {
    const t = along(q, a, b) * n;
    const whole = Math.floor(Math.min(t, n - 0.001));
    return (whole + smoothstep(0.35, 0.85, t - whole)) / n;
  };
  let x = 30 * steps(SL_SHUFFLE, SL_NOTICE + 0.04, 4);
  // The first slap shoves it back a little.
  const shoveA = smoothstep(SL_HIT[0] as number, (SL_HIT[0] as number) + 0.03, q);
  x -= 14 * shoveA;
  // Up close again.
  x += 18 * steps(SL_AGAIN, (SL_HIT[1] as number) - 0.03, 3);
  // The second sends it spinning back home.
  x -= 34 * smoothstep(SL_HIT[1] as number, (SL_HIT[1] as number) + 0.06, q);
  return x;
}
/** A bounce for each shuffling step, 0..1. */
const stepHop = (q: number): number => {
  const run = bell(q, SL_SHUFFLE, SL_SHUFFLE + 0.01, SL_NOTICE + 0.03, SL_NOTICE + 0.04) + bell(q, SL_AGAIN, SL_AGAIN + 0.01, (SL_HIT[1] as number) - 0.04, (SL_HIT[1] as number) - 0.03);
  return run * Math.abs(Math.sin(((q - SL_SHUFFLE) * 7_600) / 160 * Math.PI));
};
/** How far into a slap's swing, 0..1, for slap `i`. */
const slapSwing = (q: number, i: number): number => along(q, (SL_HIT[i] as number) - SL_SWING, SL_HIT[i] as number);

/**
 * The palm-print slap. A monk in a black robe and purple stole, prayer beads
 * on one hand and a ringed staff in the other, eyes closed, serene, holy. It
 * shuffles innocently sideways toward its pal (a little thing with a high
 * ponytail and a giant bone boomerang on its back): a shifty sidelong glance,
 * a whistle. The pal turns: SMACK, a huge open-handed slap, and a glowing red
 * handprint on its cheek. It stays serene, smiling: worth it. It shuffles
 * over again; the pal turns again: a bigger SMACK that spins it round, and a
 * bigger handprint. Still smiling.
 */
const palmPrintSlap: SuperpowerDef = {
  title: 'Palm-Print Slap',
  costume: { body: 'robe' },
  ms: 7_600,
  pose(p, { q, e, k }) {
    const serene = 1 - bell(q, SL_GLANCE, SL_GLANCE + 0.01, SL_GLANCE + 0.05, SL_GLANCE + 0.06) - bell(q, 0.56, 0.57, 0.6, 0.61);
    const glance = 1 - serene;
    // Eyes closed in a calm smile, all the way through.
    blend(p, happy, serene * k);
    p.arc = lerp(p.arc, -0.6, serene * k);
    // A shifty sidelong glance: one eye half open, sliding toward the pal.
    blend(p, halfLid, glance * k);
    p.wink = lerp(p.wink, 0.8, glance * k);
    p.gazeX = lerp(p.gazeX, 1, glance * k);
    p.x += monkX(q) * k;
    p.y -= 2.4 * stepHop(q) * k;
    p.rot += 4 * Math.sin(e / 120) * stepHop(q) * k;
    // Each slap knocks its head round, and it swings back; the second spins it right round.
    const hitA = q - (SL_HIT[0] as number);
    if (hitA > 0) p.rot -= 26 * springAt(hitA * 7.6, 2.4, 4) * (q < SL_AGAIN ? 1 : 0) * k;
    // The second knocks it reeling: spun hard round to the side and held there a beat, a hop back, a wobble, squashed as it lands.
    const hitB = q - (SL_HIT[1] as number);
    if (hitB > 0) {
      const hb = SL_HIT[1] as number;
      p.rot -= (28 * bell(q, hb, hb + 0.012, hb + 0.05, hb + 0.08) + 14 * springAt(Math.max(0, q - hb - 0.06) * 7.6, 2, 3.4) * smoothstep(hb + 0.05, hb + 0.07, q)) * k;
      p.gazeX = lerp(p.gazeX, -1, bell(q, hb, hb + 0.008, hb + 0.04, hb + 0.07) * k);
      p.y -= 7 * bell(q, SL_HIT[1] as number, (SL_HIT[1] as number) + 0.015, (SL_HIT[1] as number) + 0.03, (SL_HIT[1] as number) + 0.055) * k;
    }
    const land = q - (SL_HIT[1] as number) - 0.055;
    if (land > 0) p.stretch -= 0.16 * springAt(land * 7.6, 2.6, 5) * k;
    // Blissful: blushing, a little taller, swaying.
    const bliss = bell(q, (SL_HIT[0] as number) + 0.02, 0.38, 0.48, SL_AGAIN) + smoothstep((SL_HIT[1] as number) + 0.08, 0.76, q);
    p.blush += 0.9 * bliss * k;
    p.stretch += 0.03 * bliss * k;
    p.rot += 3 * Math.sin(e / 400) * bliss * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;

    // The shots: one steady two-shot, the pal always in frame, through both
    // slaps; then a slow push in on its blissful face as the pal stomps off.
    const close = smoothstep(0.72, 0.82, q);
    kit.camera(zoomTo(0.88, 1.22, close), lerp(36, 6, close));

    // Its staff, rings jingling with each step, and the beads on its other hand held up in prayer.
    const jingle = 5 * Math.sin(e / 50) * stepHop(q);
    kit.put('p34Staff', -27, 6, jingle, 0.85);
    kit.hand(-27, 6);
    const pray = q < (SL_HIT[1] as number) ? 1 : 1 - smoothstep(SL_HIT[1] as number, (SL_HIT[1] as number) + 0.02, q) + smoothstep(0.74, 0.78, q);
    kit.hand(17, 16 - 3 * pray);
    kit.front('p34Beads', 17, 16 - 3 * pray, 0, 0.85, 1);
    if (stepHop(q) > 0.9 && kit.every(300, 'shan')) kit.shout('シャン', -30, -70, -8, 'fxGold', 0.8, 500);
    // A whistle as it shuffles.
    if (kit.once('whistleA', SL_SHUFFLE + 0.06) || kit.once('whistleB', SL_AGAIN + 0.02)) kit.shout('ひゅ～♪', -18, -44, -8, 'paper', 1, 1_100);
    if (q > SL_SHUFFLE && q < SL_NOTICE && kit.every(420, 'notes')) kit.spawn({ kind: 'note', life: 900, x: -8, y: 6, vx: -20, vy: -30, scale0: 0.8, scale1: 1 });
    if (kit.once('peek', SL_GLANCE + 0.01)) kit.spawn({ kind: 'glint', life: 300, x: 18, y: -6, scale0: 0.4, scale1: 1 });

    // The pal: minding its own business; turning, cross; huffing off; turning again; stomping away.
    const huffA = q > (SL_HIT[0] as number) + 0.02 && q < 0.6;
    const away = smoothstep(0.7, 0.9, q);
    const palX = PAL_X + 8 * smoothstep((SL_HIT[0] as number) + 0.03, 0.42, q) - 6 * smoothstep(0.58, 0.62, q) + 110 * away;
    const cross = (q > SL_NOTICE && q < (SL_HIT[0] as number) + 0.02) || (q > 0.6 && q < (SL_HIT[1] as number) + 0.03);
    const palKind: SpriteKind = cross ? 'p34PalCross' : huffA || q > (SL_HIT[1] as number) ? 'p34PalHuff' : 'p34Pal';
    const stomp = (huffA || away > 0) ? 2 * Math.abs(Math.sin(e / 90)) : 0;
    const palFlip = huffA || q > (SL_HIT[1] as number) + 0.03 ? -1 : 1;
    kit.front(palKind, wx + palX, wy + PAL_Y - stomp, 0, PAL_SCALE, 1 - smoothstep(0.86, 0.92, q), palFlip);
    if (kit.once('notice', SL_NOTICE)) kit.spawn({ kind: 'anger', life: 900, x: wx + PAL_X + 6, y: wy + PAL_Y - 26, scale0: 0.8, scale1: 1.1 });
    if (kit.once('notice2', 0.6)) kit.spawn({ kind: 'anger', life: 800, x: wx + PAL_X, y: wy + PAL_Y - 26, scale0: 0.9, scale1: 1.2 });

    // The slaps: the palm swings in, a hit-stop with a white frame, the burst, the yell.
    for (let i = 0; i < 2; i++) {
      const hit = SL_HIT[i] as number;
      const big = i === 1 ? 1.35 : 1;
      const swing = slapSwing(q, i);
      const held = bell(q, hit - SL_SWING, hit - SL_SWING + 0.002, hit + 0.012, hit + 0.02);
      if (held > 0.01) {
        const hx = lerp(wx + palX - 8, 22, swing * swing);
        const hy = lerp(wy + PAL_Y - 8, 2, swing);
        kit.front('p34Palm', hx, hy, lerp(50, -12, swing), 0.95 * big, held);
        if (swing < 1) kit.front('streak', hx + 10, hy, 0, 1.2, held * 0.7);
      }
      const still = bell(q, hit, hit + 0.001, hit + 0.009, hit + 0.012);
      kit.flash(0.7 * still);
      if (still > 0.01) kit.front('p34Smack', 20, 3, (e / 2) % 360, 1.1 * big, still);
      if (kit.once(`smack${i}`, hit)) {
        kit.jolt(i === 0 ? 5 : 8);
        kit.shout(i === 0 ? 'バチーンッ!' : 'バッチィィン!!', i === 0 ? -50 : -64, i === 0 ? -56 : -66, -10, 'fxRed', i === 0 ? 2 : 2.6, 1_100);
        kit.spawn({ kind: 'p34RingRed', life: 360, x: 20, y: 3, scale0: 0.3, scale1: 1.4 * big });
        for (let j = 0; j < 5; j++) kit.spawn({ kind: 'spark', life: 360, x: 20, y: 3, vx: 120 * Math.cos(j * 1.25), vy: 120 * Math.sin(j * 1.25), drag: 3, scale0: 1, scale1: 0.3 });
      }
    }
    // The mark on its cheek: one, then a bigger one over it, glowing faintly.
    const markA = smoothstep((SL_HIT[0] as number) + 0.005, (SL_HIT[0] as number) + 0.02, q);
    const markB = smoothstep((SL_HIT[1] as number) + 0.005, (SL_HIT[1] as number) + 0.02, q);
    const glow = 0.85 + 0.15 * Math.sin(e / 160);
    if (markA > 0.01) kit.front('p34Print', 18, 9, body.rot - 12, 0.85 * popOut(along(q, (SL_HIT[0] as number) + 0.005, (SL_HIT[0] as number) + 0.03)), markA * glow * (1 - 0.6 * markB));
    if (markB > 0.01) kit.front('p34Print', 17, 6, body.rot - 4, 1.08 * popOut(along(q, (SL_HIT[1] as number) + 0.005, (SL_HIT[1] as number) + 0.035)), markB * glow);
    // Blissful sparkles: worth it.
    const bliss = bell(q, 0.36, 0.38, 0.48, SL_AGAIN) + smoothstep(0.72, 0.76, q);
    if (bliss > 0.3 && kit.every(220, 'bliss')) kit.spawn({ kind: 'glint', life: 700, x: -34 + 68 * kit.random(), y: -34 + 20 * kit.random(), vy: -10, scale0: 0.4, scale1: 1.1, spin: 90 });
    if (kit.once('sigh', 0.39)) kit.shout('ほわぁ…', -30, -54, -8, 'fxPink', 1.2, 1_200);
    if (kit.once('sigh2', 0.78)) kit.shout('ほわわ～', -30, -58, -8, 'fxPink', 1.3, 1_400);
    if (kit.once('huff', (SL_HIT[0] as number) + 0.04)) kit.shout('ふんっ!', wx + PAL_X - 10, wy - 40, 8, 'paper', 1.2, 800);
    if (kit.once('huff2', 0.72)) kit.shout('もうっ!', 60, -48, 8, 'paper', 1.2, 900);
    if (huffA || away > 0.01) {
      if (kit.every(260, 'steam')) kit.spawn({ kind: 'steamPuff', life: 500, x: wx + palX, y: wy + PAL_Y - 22, vy: -24, scale0: 0.3, scale1: 0.7 });
    }

    const mouth: [number, number] | [number, number, number] | null = q > (SL_HIT[0] as number) + 0.02 ? [0.08, 0.9] : q > SL_SHUFFLE && q < SL_NOTICE ? [0.18, 0.1] : [0.05, 0.6];
    return { mouth, head: q < 0.985 ? 'p34MonkRobe' : null };
  },
};

// ── the flea ─────────────────────────────────────────────────────────────────

/** The beats, in q of a 7.8 s move (0.0128 of q is 100 ms). */
const FL_HOP = [0.05, 0.1, 0.14, 0.19];
const FL_SIP = 0.19;
const FL_SWELL = 0.27;
const FL_SLAP = 0.42;
const FL_PEEL = 0.48;
const FL_LAND = 0.7;
const FL_POP = 0.73;
const FL_BOW = 0.77;
const FL_OFF = 0.88;
/** Where the flea goes: hopping in along the ground, onto its cheek, then fluttering down. */
const FLEA_SCALE = 0.86;
const CHEEK = { x: 19, y: 9 };
const LAND_X = 54;
const FLEA_HOPS_X = [96, 76, 56];
const FLEA_PT = { x: 0, y: 0 };

/**
 * The old flea. Close on its cheek: a tiny old flea (bald dome and topknot,
 * a big nose, four little arms, a little robe) hops along and up onto its
 * cheek, and drinks, blissful, swelling round and red. Its eye twitches. SLAP.
 * The flea is pressed paper-thin, peels off and flutters down like a leaf,
 * rocking side to side, and lands flat. It pops back up, bows, says something
 * sage, and hops away with a little bundle over its shoulder.
 */
const fleaSquashFlutter: SuperpowerDef = {
  title: 'Flea Squash Flutter',
  ms: 7_800,
  pose(p, { q, e, k }) {
    const unaware = bell(q, 0, 0.03, FL_SIP, FL_SIP + 0.04);
    const twitch = bell(q, FL_SWELL, FL_SWELL + 0.03, FL_SLAP - 0.004, FL_SLAP);
    const slap = bell(q, FL_SLAP, FL_SLAP + 0.004, FL_PEEL - 0.02, FL_PEEL);
    const watch = bell(q, FL_PEEL, FL_PEEL + 0.03, FL_OFF, 0.94);
    // Unaware, looking off the other way.
    p.gazeX = lerp(p.gazeX, -0.6, unaware * k);
    blend(p, halfLid, 0.5 * unaware * k);
    // Something on its cheek: a sidelong look down at it, one eye twitching harder and harder.
    p.gazeX = lerp(p.gazeX, 0.9, twitch * k);
    p.gazeY = lerp(p.gazeY, 0.55, twitch * k);
    blend(p, halfLid, twitch * k);
    const tick = smoothstep(FL_SWELL, FL_SLAP, q);
    p.asym = lerp(p.asym, 0.35 + 0.35 * Math.max(0, Math.sin(e / (40 - 18 * tick))), twitch * k);
    p.slant = lerp(p.slant, -10, twitch * k);
    // The slap: its own cheek squashed in, eyes screwed shut.
    blend(p, squeeze, slap * k);
    p.rot -= 7 * slap * k;
    p.x -= 2 * slap * k;
    // Watching the flat thing flutter down, then listening to it, unimpressed.
    p.gazeX = lerp(p.gazeX, 0.9, watch * k);
    p.gazeY = lerp(p.gazeY, lerp(0.1, 0.8, smoothstep(FL_PEEL, FL_LAND, q)), watch * k);
    blend(p, halfLid, watch * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;

    // The shots: medium as the flea hops in; a slow push in on its cheek while
    // the flea drinks and through the slap; ease back out for the flutter
    // down; a touch closer on the flea's bow; medium as it hops off. Hero and
    // flea both in frame throughout.
    const inCheek = smoothstep(0.12, 0.2, q) * (1 - smoothstep(FL_PEEL + 0.01, FL_PEEL + 0.08, q));
    const inBow = smoothstep(FL_POP - 0.02, FL_POP + 0.04, q) * (1 - smoothstep(FL_OFF - 0.02, FL_OFF + 0.04, q));
    kit.camera(zoomTo(1, 1.22, inCheek) * zoomTo(1, 1.12, inBow), lerp(lerp(20, 10, inCheek), 24, inBow));

    wearHero(kit);
    kit.eyes('fxGold');

    // The flea: hopping in, on its cheek drinking and swelling, flattened, fluttering, popping up, bowing, hopping off.
    let kind: SpriteKind = 'p34Flea';
    let fx = 0;
    let fy = 0;
    let rot = 0;
    let size = FLEA_SCALE;
    let sx = 1;
    let shown = 1;
    if (q < (FL_HOP[0] as number)) shown = 0;
    else if (q < FL_SIP) {
      // Three hops along the ground, then a leap up onto the cheek.
      let h = 0;
      while (h < 3 && q > (FL_HOP[h + 1] as number)) h++;
      const t = along(q, FL_HOP[h] as number, FL_HOP[h + 1] as number);
      const x0 = FLEA_HOPS_X[h] as number;
      const x1 = h < 2 ? (FLEA_HOPS_X[h + 1] as number) : CHEEK.x;
      arcAt(t, x0, GROUND, x1, h < 2 ? GROUND : CHEEK.y, h < 2 ? 14 : 30, FLEA_PT);
      fx = wx + FLEA_PT.x;
      fy = wy + FLEA_PT.y;
      if (h === 2) {
        fx = lerp(wx + x0, CHEEK.x, t);
        fy = lerp(wy + GROUND, CHEEK.y, t) - 4 * 30 * t * (1 - t);
      }
      rot = -8 * Math.sin(t * Math.PI);
    } else if (q < FL_SLAP) {
      fx = CHEEK.x;
      fy = CHEEK.y;
      const swell = smoothstep(FL_SWELL, FL_SLAP - 0.02, q);
      kind = swell > 0.25 ? 'p34FleaFull' : 'p34FleaSip';
      size = FLEA_SCALE * (1 + 0.55 * swell + 0.04 * Math.sin(e / 90));
      rot = -6;
    } else if (q < FL_PEEL) {
      kind = 'p34FleaFlat';
      fx = CHEEK.x;
      fy = CHEEK.y - 7;
      size = FLEA_SCALE * 1.15;
      shown = smoothstep(FL_SLAP + 0.03, FL_SLAP + 0.035, q);
    } else if (q < FL_LAND) {
      // Fluttering down like a leaf: it swings side to side, tipping with each swing, and hangs at the ends.
      const t = along(q, FL_PEEL, FL_LAND);
      const phase = t * Math.PI * 3.5;
      kind = 'p34FleaFlat';
      size = FLEA_SCALE * 1.15;
      fx = lerp(CHEEK.x, wx + LAND_X, t) + 12 * Math.sin(phase) * (1 - t * 0.4);
      fy = lerp(CHEEK.y - 7, wy + GROUND - 3, t - 0.05 * Math.sin(phase * 2) * (1 - t));
      rot = 34 * Math.cos(phase) * (1 - 0.6 * t);
      sx = 0.45 + 0.55 * Math.abs(Math.cos(phase));
    } else if (q < FL_POP) {
      kind = 'p34FleaLie';
      fx = wx + LAND_X;
      fy = wy + GROUND;
      size = FLEA_SCALE * 1.1;
    } else if (q < FL_OFF) {
      kind = q > FL_BOW && q < FL_BOW + 0.07 ? 'p34FleaBow' : 'p34Flea';
      fx = wx + LAND_X;
      fy = wy + GROUND;
      size = FLEA_SCALE * popOut(along(q, FL_POP, FL_POP + 0.03));
    } else {
      // Hopping off with its bundle: three short hops, shrinking away into the distance on the last.
      kind = 'p34FleaHop';
      const t = along(q, FL_OFF, 0.98) * 3;
      const h = Math.min(2, Math.floor(t));
      const x0 = LAND_X + 9 * h;
      arcAt(Math.min(1, t - h), x0, GROUND, x0 + 9, GROUND, 12, FLEA_PT);
      fx = wx + FLEA_PT.x;
      fy = wy + FLEA_PT.y;
      size = FLEA_SCALE * (1 - 0.5 * smoothstep(0.93, 0.99, q));
      shown = 1 - smoothstep(0.95, 0.99, q);
    }
    if (shown > 0.01) kit.front(kind, fx, fy, rot, size, shown, sx);
    if (kit.once('land', (FL_HOP[0] as number))) kit.shout('ぴょん', wx + 100, wy - 10, 8, 'paper', 0.8, 600);
    if (kit.once('aboard', FL_SIP)) kit.shout('ぴょこっ', 34, -22, 8, 'paper', 0.8, 600);

    // The drinking: little sounds, little hearts.
    if (kit.once('sipA', FL_SIP + 0.03)) kit.shout('ちゅう～', 30, -26, 8, 'fxPink', 0.9, 1_100);
    if (kit.once('sipB', FL_SWELL + 0.03)) kit.shout('ちゅうう～', 34, -30, 10, 'fxPink', 1, 1_100);
    if (q > FL_SIP + 0.02 && q < FL_SLAP - 0.02 && kit.every(500, 'hearts') && kit.emotes.manga) {
      kit.spawn({ kind: 'heart', life: 700, x: CHEEK.x + 6, y: CHEEK.y - 14, vx: 10, vy: -14, scale0: 0.35, scale1: 0.5 });
    }
    // A vein at its temple, throbbing.
    const vein = bell(q, FL_SWELL + 0.04, FL_SWELL + 0.06, FL_SLAP, FL_SLAP + 0.01);
    if (vein > 0.01 && kit.emotes.manga) kit.front('anger', -16, -18, 0, 0.6 + 0.08 * Math.sin(e / 60), vein);
    const twitch = bell(q, FL_SWELL, FL_SWELL + 0.02, FL_SLAP - 0.01, FL_SLAP);
    if (twitch > 0.01) kit.front('twitchMarks', 14, -14, 0, 0.8, twitch * (0.6 + 0.4 * Math.sin(e / 30)));

    // The slap: its hand comes in fast, stays a beat, then lifts away.
    const reach = smoothstep(FL_SLAP - 0.008, FL_SLAP, q) * (1 - smoothstep(FL_SLAP + 0.03, FL_SLAP + 0.05, q));
    if (q > FL_SLAP - 0.012 && q < FL_SLAP + 0.05) kit.hand(lerp(46, CHEEK.x + 1, reach), lerp(-6, CHEEK.y - 6, reach));
    kit.flash(0.6 * bell(q, FL_SLAP, FL_SLAP + 0.001, FL_SLAP + 0.004, FL_SLAP + 0.007));
    if (kit.once('slap', FL_SLAP)) {
      kit.jolt(4);
      kit.shout('ペチンッ!', -34, -44, -10, 'paper', 1.7, 900);
      kit.spawn({ kind: 'p34Squish', life: 260, x: CHEEK.x + 2, y: CHEEK.y - 6, scale0: 0.7, scale1: 1.1 });
    }
    // A small red dot where it drank, fading.
    const dot = bell(q, FL_SLAP + 0.03, FL_SLAP + 0.04, 0.8, 0.9);
    if (dot > 0.01) kit.front('p34Print', CHEEK.x - 2, CHEEK.y - 4, 0, 0.18, dot * 0.7);
    if (kit.once('peel', FL_PEEL)) kit.shout('ぺらっ', CHEEK.x + 6, CHEEK.y - 26, 8, 'paper', 0.9, 700);
    if (q > FL_PEEL && q < FL_LAND && kit.every(500, 'flutter')) kit.shout('ひらり', fx + 10, fy - 14, 8, 'paper', 0.7, 500);
    if (kit.once('flat', FL_LAND)) kit.shout('ぺたっ', wx + LAND_X - 6, wy + GROUND - 18, -6, 'paper', 0.8, 600);

    // It pops back to shape, bows, and says its piece.
    if (kit.once('pop', FL_POP)) {
      kit.shout('ポンッ', wx + LAND_X + 4, wy + GROUND - 24, 8, 'paper', 0.9, 600);
      kit.spawn({ kind: 'puff', life: 400, x: wx + LAND_X, y: wy + GROUND - 6, scale0: 0.4, scale1: 0.9 });
    }
    if (kit.once('sage', FL_BOW + 0.02)) kit.shout('うむ…', wx + LAND_X - 2, wy + GROUND - 26, -6, 'fxGold', 1, 1_100);
    if (kit.once('sage2', FL_BOW + 0.07)) kit.shout('ふぉっふぉっ', wx + LAND_X - 4, wy + GROUND - 32, 4, 'paper', 0.8, 1_100);
    if (kit.once('sigh', 0.93)) kit.shout('はぁ…', -40, -36, -8, 'paper', 0.9, 800);

    return { mouth: q > FL_SLAP && q < FL_PEEL ? [0.3, 0] : q > FL_BOW ? [0.06, 0] : null, head: q < 0.985 ? 'p34Ears' : null };
  },
};

// ── the night of the new moon ────────────────────────────────────────────────

/** The beats, in q of an 8.4 s move (0.012 of q is 100 ms). */
const NM_DARK = 0.2;
const NM_HAIR = 0.24;
const NM_EARS = 0.255;
const NM_SHRINK = 0.3;
const NM_HANDS = 0.36;
const NM_HIDE = 0.48;
const NM_PAL = 0.56;
const NM_DOZE = 0.66;
const NM_DAWN = 0.8;
const NM_BACK = 0.85;
const NM_ROAR = 0.885;
const TREE_X = -50;
const HIDE_X = -26;
/** The framing, worked out once a frame so the sky can be sized to it. */
const NM_CAM = { zoom: 1, x: 0 };
function nmCamera(q: number): void {
  // Wide on the falling night (eased in from the start); a hard cut on the
  // first heartbeat to medium; a slow push on its hands; ease out by the
  // tree; ease out again for the dawn.
  if (q < NM_DARK) {
    const t = smoothstep(0, 0.07, q);
    NM_CAM.zoom = zoomTo(1, 0.85, t);
    NM_CAM.x = lerp(0, -20, t);
    return;
  }
  const hands = smoothstep(NM_HANDS - 0.04, NM_HANDS + 0.01, q);
  const hide = smoothstep(NM_HIDE - 0.01, NM_HIDE + 0.06, q);
  const dawn = smoothstep(NM_DAWN - 0.02, NM_BACK + 0.01, q);
  NM_CAM.zoom = zoomTo(zoomTo(zoomTo(1.22, 1.36, hands), 1.16, hide), 1.04, dawn);
  NM_CAM.x = lerp(lerp(lerp(0, 2, hands), -32, hide), -10, dawn);
}

/**
 * The night of the new moon. Night falls, deep blue, the stars come out, and
 * the thin crescent of the moon fades to nothing. A heartbeat, and another:
 * its silver hair turns black from the crown down, the dog ears sink away, its
 * golden eyes go dark, and the great fang shrinks back to a battered old
 * blade. It stares at its hands, anxious, and scurries to hide by a tree,
 * huddled in its red robe, hugging the old sword. A tiny pal with a fox's tail
 * comes and sits by it, and nods off. The stars wheel. Dawn: a shaft of light
 * finds it, its hair runs back to silver from the crown down, the ears pop up,
 * the sword roars back to full size, and it swaggers out: a scoff.
 */
const newMoonNight: SuperpowerDef = {
  title: 'New Moon Night',
  ms: 8_400,
  pose(p, { q, e, k }) {
    const dusk = bell(q, 0, 0.04, NM_DARK - 0.02, NM_DARK);
    const throb = bell(q, NM_DARK, NM_DARK + 0.01, NM_SHRINK, NM_HANDS);
    const fret = bell(q, NM_HANDS, NM_HANDS + 0.02, NM_HIDE, NM_HIDE + 0.02);
    const hide = bell(q, NM_HIDE, NM_HIDE + 0.06, NM_BACK, NM_BACK + 0.02);
    const doze = bell(q, NM_DOZE, NM_DOZE + 0.04, NM_DAWN - 0.02, NM_DAWN);
    const dawn = bell(q, NM_DAWN, NM_DAWN + 0.02, NM_BACK, NM_BACK + 0.02);
    const swagger = smoothstep(NM_ROAR, NM_ROAR + 0.03, q);
    // Looking up at the sky as night falls.
    p.gazeY = lerp(p.gazeY, -0.7, dusk * k);
    p.gazeX = lerp(p.gazeX, -0.4, dusk * k);
    // The change: each heartbeat a shudder, eyes wide.
    blend(p, wide, throb * k);
    const beat = bell(q, NM_DARK, NM_DARK + 0.004, NM_DARK + 0.01, NM_DARK + 0.02) + bell(q, NM_HAIR - 0.02, NM_HAIR - 0.016, NM_HAIR - 0.01, NM_HAIR);
    p.stretch -= 0.1 * beat * k;
    p.y += 1.6 * beat * k;
    // Anxious: eyes worried, on its hands; trembling; a glance round.
    blend(p, sad, fret * k);
    p.gazeY = lerp(p.gazeY, 0.7, fret * k);
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 300) * smoothstep(0.42, 0.46, q), fret * k);
    p.x += 0.5 * jitter(e, 4) * fret * k;
    // Hidden by the tree, huddled low; watchful, slow blinks; heavy-lidded through the small hours.
    p.x += HIDE_X * hide * k;
    p.y += 2.5 * hide * k;
    p.stretch -= 0.08 * hide * k;
    blend(p, halfLid, hide * k);
    p.gazeX = lerp(p.gazeX, 0.5, hide * k);
    p.gazeY = lerp(p.gazeY, -0.1, hide * k);
    p.lid = lerp(p.lid, 0.6, doze * k);
    // Dawn: eyes up to the light.
    blend(p, wide, dawn * k);
    p.gazeX = lerp(p.gazeX, 0.8, dawn * k);
    p.gazeY = lerp(p.gazeY, -0.6, dawn * k);
    // Swagger: up and out, chin high, half-lidded.
    p.x += HIDE_X * 0.4 * swagger * (1 - smoothstep(0.95, 1, q)) * k;
    blend(p, halfLid, swagger * k);
    p.gazeX = lerp(p.gazeX, -0.6, swagger * k);
    p.rot -= 5 * swagger * k;
    p.stretch += 0.05 * swagger * k;
    const leap = bell(q, NM_ROAR, NM_ROAR + 0.01, NM_ROAR + 0.02, NM_ROAR + 0.04);
    p.y -= 6 * leap * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;

    // The shots: see nmCamera. The cut is hidden by the heartbeat's white frame.
    nmCamera(q);
    kit.camera(NM_CAM.zoom, NM_CAM.x);
    if (kit.once('camCut', NM_DARK)) kit.cut();
    kit.flash(0.55 * bell(q, NM_DARK - 0.002, NM_DARK, NM_DARK + 0.003, NM_DARK + 0.008));
    // The sky is sized to the framing, so it always fades out inside the picture.
    const sky = 1 / NM_CAM.zoom;
    const skyX = wx + NM_CAM.x;

    // The night: the sky darkens, stars come out and twinkle, and wheel slowly as the hours pass.
    const night = smoothstep(0.01, 0.1, q) * (1 - smoothstep(NM_DAWN + 0.02, NM_BACK + 0.02, q));
    if (night > 0.01) {
      const drift = -10 * along(q, 0.1, NM_DAWN);
      const sy = wy + GROUND - GROUND * sky;
      kit.back('p34Night', skyX, sy, 0, sky, night);
      // The stars squeezed into the sky's width, wheeling slowly.
      const tw = 0.5 + 0.5 * Math.sin(e / 260);
      const ss = 0.82 * sky;
      kit.back('p34StarsA', skyX + drift * sky, sy - 8 * sky, drift * 0.05, ss, night * (0.55 + 0.45 * tw), 0.5);
      kit.back('p34StarsB', skyX + drift * sky, sy - 8 * sky, drift * 0.05, ss, night * (1 - 0.45 * tw), 0.5);
      kit.back('p34Twinkles', skyX + drift * sky, sy - 8 * sky, drift * 0.05, ss, night * (0.3 + 0.7 * Math.max(0, Math.sin(e / 190))), 0.5);
    }
    // The thin crescent fades to a thread and then to nothing.
    const moon = smoothstep(0.01, 0.06, q) * (1 - smoothstep(0.07, 0.11, q));
    const thin = bell(q, 0.07, 0.11, 0.13, 0.18);
    if (moon > 0.01) kit.back('p34Moon', wx - 58, wy - 112, -20, 1.1, moon);
    if (thin > 0.01) kit.back('p34MoonThin', wx - 58, wy - 112, -20, 1.1, thin);

    // The tree it hides by.
    const tree = smoothstep(NM_DARK, NM_HIDE, q) * (1 - smoothstep(0.92, 0.98, q));
    if (tree > 0.01) kit.back('p34Tree', wx + TREE_X, wy + GROUND, 0, 0.72, tree);

    // Its hair: black from the crown down, then silver again from the crown down; ears gone and back; eyes dark and gold again.
    const darkTop = smoothstep(NM_HAIR, NM_HAIR + 0.03, q) * (1 - smoothstep(NM_BACK, NM_BACK + 0.015, q));
    const darkLow = smoothstep(NM_HAIR + 0.03, NM_HAIR + 0.07, q) * (1 - smoothstep(NM_BACK + 0.015, NM_BACK + 0.035, q));
    const huddle = smoothstep(NM_HIDE + 0.03, NM_HIDE + 0.07, q) * (1 - smoothstep(NM_BACK, NM_BACK + 0.02, q));
    wearHero(kit, darkTop, darkLow, 1 - huddle);
    if (huddle > 0.01) kit.front('p34Huddle', 0, 0, body.rot, 1, huddle);
    const human = q > NM_EARS && q < NM_BACK + 0.02;
    kit.eyes(q < NM_HAIR + 0.015 || q > NM_BACK + 0.02 ? 'fxGold' : 'fxBlack');
    // The colour running down the hair, as glitter.
    if ((q > NM_HAIR && q < NM_HAIR + 0.07) || (q > NM_BACK && q < NM_BACK + 0.04)) {
      if (kit.every(50, 'hairRun')) {
        const back = q > NM_BACK;
        const t = back ? along(q, NM_BACK, NM_BACK + 0.04) : along(q, NM_HAIR, NM_HAIR + 0.07);
        kit.spawn({ kind: back ? 'glint' : 'spark', life: 300, x: (kit.flip() > 0 ? 1 : -1) * (24 + 8 * t), y: -30 + 52 * t, scale0: back ? 0.9 : 0.5, scale1: 0.2 });
      }
    }
    for (const at of [NM_DARK, NM_HAIR - 0.016]) {
      if (kit.once(`throb${at}`, at)) {
        kit.spawn({ kind: 'p34RingPurple', life: 420, x: 0, y: 0, scale0: 0.5, scale1: 1.5 });
        kit.shout('ドクンッ', -34, at === NM_DARK ? -50 : -30, -8, 'fxPurple', 1.3, 800);
      }
    }

    // The sword: the great fang at rest; shrunk to the battered blade; hugged in the night; roaring back at dawn, onto its shoulder.
    const fang = q < NM_SHRINK || q > NM_ROAR;
    const grow = popOut(along(q, NM_ROAR, NM_ROAR + 0.03));
    let sx = 22;
    let sy = 8;
    let angle = -62;
    if (q > NM_HIDE) {
      const hug = smoothstep(NM_HIDE + 0.02, NM_HIDE + 0.07, q);
      sx = lerp(sx, 6, hug);
      sy = lerp(sy, 12, hug);
      angle = lerp(angle, -84, hug);
    }
    const shoulder = smoothstep(NM_ROAR + 0.03, NM_ROAR + 0.07, q);
    sx = lerp(sx, 19, shoulder);
    sy = lerp(sy, 10, shoulder);
    angle = lerp(angle, -76, shoulder);
    if (fang) {
      kit.put('p34Fang', sx, sy, angle, q > NM_ROAR ? grow : 1);
    } else {
      // Drooping in its grip once it has shrunk.
      kit.put('p34Rusty', sx, sy, angle + 22 * smoothstep(NM_SHRINK, NM_SHRINK + 0.03, q) * (1 - smoothstep(NM_HIDE, NM_HIDE + 0.04, q)), 1.15);
    }
    // Hands: on the sword; up before its eyes, trembling; round the sword; on the sword again.
    const look = bell(q, NM_HANDS, NM_HANDS + 0.02, NM_HIDE - 0.01, NM_HIDE);
    if (look > 0.5) {
      const tremble = 0.7 * jitter(e * 1.3, 2);
      kit.hand(-10 + tremble, 2);
      kit.hand(10 - tremble, 2);
    } else {
      const ux = Math.cos(angle / DEG);
      const uy = Math.sin(angle / DEG);
      kit.hand(sx - 2 * ux, sy - 2 * uy);
      if (q < NM_ROAR + 0.03) kit.hand(sx - 10 * ux, sy - 10 * uy);
    }
    if (kit.once('shrink', NM_SHRINK)) {
      kit.spawn({ kind: 'steamPuff', life: 600, x: sx + 12, y: sy - 18, vy: -10, scale0: 0.6, scale1: 1.4 });
      kit.shout('しゅん…', 36, -52, 8, 'paper', 1, 900);
    }
    if (kit.once('sweat', NM_HANDS + 0.04)) kit.sweat();
    if (kit.once('gasp', NM_HANDS + 0.01)) kit.shout('…っ', 34, -40, 8, 'paper', 1.1, 800);
    if (kit.once('scurry', NM_HIDE + 0.01)) kit.shout('ササッ', 30, -30, 8, 'paper', 1, 700);

    // The tiny pal: hops over, sits by it, leans on it, nods off; startled awake at dawn.
    const pal = smoothstep(NM_PAL, NM_PAL + 0.01, q) * (1 - smoothstep(0.93, 0.97, q));
    if (pal > 0.01) {
      const t = along(q, NM_PAL, NM_PAL + 0.06);
      const px = lerp(56, HIDE_X + 30, t) + 26 * smoothstep(NM_ROAR, NM_ROAR + 0.05, q);
      const hop = 18 * Math.abs(Math.sin(t * Math.PI * 3)) * (1 - t);
      const asleep = q > NM_DOZE && q < NM_ROAR;
      const lean = asleep ? -14 * smoothstep(NM_DOZE, NM_DOZE + 0.05, q) : 0;
      const jump = bell(q, NM_ROAR, NM_ROAR + 0.01, NM_ROAR + 0.02, NM_ROAR + 0.04);
      const py = GROUND - 26 * 0.4 - hop - 10 * jump;
      kit.front('p26FoxTail', wx + px + 9, wy + py + 4, 20 + 6 * Math.sin(e / 400), 0.4, pal);
      kit.front(asleep ? 'buddyShut' : 'buddy', wx + px, wy + py, lean, 0.4, pal);
      if (asleep && kit.every(700, 'zzz')) kit.spawn({ kind: 'z', life: 1_200, x: wx + px + 6, y: wy + py - 12, vx: 8, vy: -16, scale0: 0.5, scale1: 0.9 });
      if (kit.once('startle', NM_ROAR + 0.005)) kit.spawn({ kind: 'bang', life: 600, x: wx + px + 8, y: wy + py - 18, scale0: 0.6, scale1: 0.9 });
    }

    // Dawn: a warm glow along the ground, a shaft of light on it.
    const dawn = smoothstep(NM_DAWN, NM_BACK, q) * (1 - smoothstep(0.93, 0.99, q));
    if (dawn > 0.01) kit.back('p34Dawn', wx + 0, wy + GROUND - 30, 0, 0.9, dawn, 1);
    const ray = bell(q, NM_DAWN + 0.02, NM_BACK - 0.01, NM_ROAR, NM_ROAR + 0.05);
    if (ray > 0.01) {
      // A shaft of light slanting down from the upper right onto its hiding place.
      kit.back('p34Ray', wx + 50, wy - 120, Math.atan2(120, HIDE_X - 50) * DEG, 1.4, ray * 0.8, Math.hypot(120, HIDE_X - 50) / 140);
      kit.tint('fxGold', 0.18 * ray);
    }
    // The sword roars back.
    const white = bell(q, NM_ROAR - 0.002, NM_ROAR, NM_ROAR + 0.004, NM_ROAR + 0.01);
    kit.flash(white);
    if (kit.once('roar', NM_ROAR)) {
      kit.jolt(5);
      kit.shout('ゴオッ!', 34, -66, 8, 'fxGold', 1.8, 900);
      kit.spawn({ kind: 'p34RingGold', life: 460, x: 40, y: -20, scale0: 0.4, scale1: 2 });
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'spark', life: 500, x: 40, y: -20, vx: 140 * Math.cos(i * 1.05), vy: 140 * Math.sin(i * 1.05), drag: 3, scale0: 1.2, scale1: 0.3 });
    }
    if (kit.once('feh', 0.93)) kit.shout('けっ!', -52, -44, -10, 'paper', 1.5, 900);

    const mouth: [number, number] | [number, number, number] | null = q > NM_ROAR + 0.03 ? [0.05, 0.5, 1] : q > NM_HANDS && q < NM_HIDE ? [0.22, 0] : q > NM_HIDE + 0.06 && q < NM_BACK ? null : null;
    return { mouth, head: human || q > 0.985 ? null : 'p34Ears' };
  },
};

// ── the great white hound ────────────────────────────────────────────────────

/** The beats, in q of an 8.5 s move (0.0118 of q is 100 ms). */
const WH_MIST = 0.1;
const WH_RED = 0.17;
const WH_WHIRL = 0.26;
const WH_FORM = 0.34;
const WH_ROAR = 0.43;
const WH_BREATH = 0.53;
const WH_SHRINK = 0.64;
const WH_FLICK = 0.73;
const WH_IMP = 0.76;
const WH_STEP = 0.87;
const HOUND_X = 24;
const HOUND_SCALE = 0.98;
/** The head is drawn larger than the body's own scale: a great head on a long neck. */
const HEAD_SCALE = 1.45;
const NECK_X = HOUND_X + 64 * HOUND_SCALE;
const NECK_Y = GROUND - 142 * HOUND_SCALE;
const GRASS_X = [112, 132, 152, 172, 192, 212];
/** Where the poison lands along the ground as the breath sweeps right. */
const poisonFront = (q: number): number => lerp(150, 216, smoothstep(WH_BREATH + 0.01, WH_SHRINK - 0.01, q));

/**
 * The great white hound. Elegant and aloof: a crescent on its brow, two
 * stripes on each cheek, a long white fur boa over its shoulder, cold golden
 * eyes. A green-yellow poison mist curls round it; its eyes turn red, the
 * pupils teal. The mist swells into a towering whirlwind and, wide, a giant
 * white hound stands where it was, many times its size: red eyes, the
 * crescent, the stripes, huge fangs. It roars. Its green poison breath sweeps
 * the grass and the grass withers. Then it shrinks back into the mist, and
 * there it stands again, elegant, and flicks its boa. A little green imp with
 * a two-headed staff waddles up, panting, and is stepped on without a glance.
 */
const giantWhiteHoundForm: SuperpowerDef = {
  title: 'Giant White Hound Form',
  // The ermine collar echoes its white fur.
  costume: { body: 'royalRobe' },
  ms: 8_500,
  pose(p, { q, k }) {
    const aloof = 1 - bell(q, WH_RED - 0.02, WH_RED, WH_SHRINK + 0.04, WH_SHRINK + 0.08);
    const menace = bell(q, WH_RED - 0.02, WH_RED, WH_WHIRL + 0.06, WH_FORM);
    // Aloof: half-lidded, looking past everything.
    blend(p, halfLid, aloof * k);
    p.lid = lerp(p.lid, 0.55, aloof * k);
    p.gazeX = lerp(p.gazeX, -0.5, aloof * k);
    p.gazeY = lerp(p.gazeY, 0.05, aloof * k);
    p.stretch += 0.04 * aloof * k;
    // The eyes turn: fierce, staring straight out.
    blend(p, fierce, menace * k);
    p.gazeX = lerp(p.gazeX, 0, menace * k);
    p.y -= 2 * menace * smoothstep(WH_RED, WH_WHIRL, q) * k;
    // The flick of the boa: a little toss of the head.
    const flick = bell(q, WH_FLICK, WH_FLICK + 0.01, WH_FLICK + 0.03, WH_FLICK + 0.05);
    p.rot -= 6 * flick * k;
    // The step: forward onto the imp, standing on it a moment, then back.
    const step = smoothstep(WH_STEP, WH_STEP + 0.025, q) * (1 - smoothstep(0.93, 0.975, q));
    p.x += 18 * step * k;
    p.y -= (3.5 * step + 5 * bell(q, WH_STEP, WH_STEP + 0.012, WH_STEP + 0.014, WH_STEP + 0.025)) * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;

    // The shots: medium on the lord; a push in on the eyes as they turn; a slow
    // pull out as the whirlwind rises, wide enough for the whole hound and its
    // breath; a slow push back in for the end.
    const eyesIn = smoothstep(WH_RED - 0.05, WH_RED, q);
    const out = smoothstep(WH_WHIRL - 0.05, WH_FORM + 0.03, q);
    const back = smoothstep(WH_SHRINK + 0.02, WH_SHRINK + 0.16, q);
    const camZoom = zoomTo(zoomTo(zoomTo(1.12, 1.42, eyesIn), 0.36, out), 1.05, back);
    kit.camera(camZoom, lerp(lerp(lerp(8, 0, eyesIn), 40, out), 22, back), 0, 4 * bell(q, WH_ROAR - 0.01, WH_ROAR, WH_BREATH - 0.02, WH_BREATH));

    // Grass along the ground, withering where the poison falls.
    const grass = smoothstep(0, 0.04, q) * (1 - smoothstep(WH_SHRINK + 0.04, WH_SHRINK + 0.12, q));
    const front = q > WH_BREATH ? poisonFront(q) : -999;
    for (let i = 0; i < GRASS_X.length; i++) {
      const gx = GRASS_X[i] as number;
      const wilted = q > WH_BREATH && gx < front;
      kit.back(wilted ? 'p34GrassWilt' : 'p34Grass', wx + gx, wy + GROUND, 2 * Math.sin(e / 500 + i), 1.1, grass);
    }

    // The boa: trailing behind, stirring; flicked at the end.
    const there = 1 - smoothstep(WH_WHIRL + 0.02, WH_WHIRL + 0.06, q) + smoothstep(WH_SHRINK + 0.02, WH_SHRINK + 0.06, q);
    const flickT = q - WH_FLICK;
    const flickRot = flickT > 0 ? -16 * springAt(flickT * 8.5, 2.2, 4) : 0;
    if (there > 0.01) kit.back(Math.floor(e / 320) % 2 === 0 || (flickT > 0 && flickT < 0.03) ? 'p34BoaB' : 'p34BoaA', -8, -4, body.rot + flickRot - 18, 0.72, Math.min(1, there));
    if (kit.once('flick', WH_FLICK)) kit.shout('ファサッ', -64, -30, -8, 'paper', 1, 800);

    // The eyes: gold, then red with teal pupils, then gold again.
    const red = q > WH_RED && q < WH_SHRINK + 0.04;
    kit.eyes(red ? 'fxRed' : 'fxGold');
    const iris = bell(q, WH_RED + 0.005, WH_RED + 0.015, WH_WHIRL + 0.04, WH_FORM - 0.04);
    if (iris > 0.01) {
      for (const eye of body.eyes) kit.front('p34Iris', eye.x - body.x, eye.y - body.y, 0, 1, iris);
    }
    if (kit.once('redden', WH_RED)) {
      kit.flash(0.3);
      kit.shout('ギンッ', 30, -46, 8, 'fxRed', 1.4, 800);
    }

    // The poison mist: curling round it, thickening.
    const mist = bell(q, WH_MIST, WH_RED + 0.04, WH_FORM, WH_FORM + 0.04);
    if (mist > 0.01) {
      const grow = 0.6 + 0.8 * smoothstep(WH_MIST, WH_WHIRL, q);
      kit.back('p34Mist', 0, -8, (e / 8) % 360, grow * 1.2, mist * 0.9);
      kit.back('p34Mist', 4, -18, -(e / 6) % 360, grow, mist * 0.7);
      kit.front('p34Mist', -8, 2, (e / 5) % 360, grow * 0.65, mist * 0.4);
      kit.tint('fxGreen', 0.18 * mist);
      if (kit.every(120, 'wisp')) {
        const a = kit.random() * Math.PI * 2;
        kit.spawn({ kind: 'p34Mist', life: 900, x: 34 * Math.cos(a), y: 10 + 14 * Math.sin(a), vx: -30 * Math.sin(a), vy: -24, scale0: 0.2, scale1: 0.5, spin: 120 });
      }
    }
    // The whirlwind: the mist swells and towers, hiding it.
    const whirl = bell(q, WH_WHIRL - 0.02, WH_WHIRL + 0.03, WH_FORM + 0.03, WH_FORM + 0.08) + bell(q, WH_SHRINK - 0.02, WH_SHRINK + 0.01, WH_SHRINK + 0.03, WH_SHRINK + 0.06);
    if (whirl > 0.01) {
      const tall = q < WH_SHRINK - 0.03 ? 0.4 + 0.8 * smoothstep(WH_WHIRL - 0.02, WH_FORM, q) : 1.2 - 0.8 * smoothstep(WH_SHRINK, WH_SHRINK + 0.06, q);
      const flip = Math.floor(e / 70) % 2 === 0 ? 1 : -1;
      kit.front('p34Cyclone', wx + (q < WH_SHRINK - 0.03 ? 0 : HOUND_X * 0.3), wy + GROUND, 2 * Math.sin(e / 60), tall, whirl * 0.9, flip);
      kit.shake(1.2 * whirl);
    }
    if (kit.once('gust', WH_WHIRL)) kit.shout('ゴオオオ', -70, -120, -8, 'fxGreen', 2, 1_200);
    kit.fade(1 - smoothstep(WH_WHIRL + 0.02, WH_FORM, q) + smoothstep(WH_SHRINK + 0.03, WH_SHRINK + 0.07, q));

    // A flare of green-white light hides the hound's coming and going, so it never shows half-faded.
    const flare = bell(q, WH_FORM - 0.035, WH_FORM - 0.005, WH_FORM + 0.02, WH_FORM + 0.06) + bell(q, WH_SHRINK - 0.03, WH_SHRINK, WH_SHRINK + 0.025, WH_SHRINK + 0.06);
    if (flare > 0.01) kit.front('p34HoundHaze', wx + HOUND_X, wy + GROUND, 0, 1 + 0.1 * flare, 0.9 * flare);
    // The hound: forming out of the mist, roaring, breathing poison over the grass, then shrinking back into the mist.
    const hound = smoothstep(WH_FORM - 0.012, WH_FORM + 0.012, q) * (1 - smoothstep(WH_SHRINK + 0.002, WH_SHRINK + 0.022, q));
    if (hound > 0.01) {
      const size = HOUND_SCALE * (0.9 + 0.1 * smoothstep(WH_FORM - 0.02, WH_FORM + 0.06, q)) * (1 - 0.25 * smoothstep(WH_SHRINK - 0.01, WH_SHRINK + 0.022, q));
      const breathe = 1 + 0.01 * Math.sin(e / 300);
      const roar = bell(q, WH_ROAR - 0.01, WH_ROAR, WH_BREATH - 0.02, WH_BREATH);
      const breath = bell(q, WH_BREATH - 0.01, WH_BREATH + 0.01, WH_SHRINK - 0.02, WH_SHRINK);
      const headRot = -22 * roar + 26 * breath + 2 * Math.sin(e / 500);
      kit.back('p34HoundHaze', wx + HOUND_X, wy + GROUND, 0, 1, 0.35 * hound);
      kit.back('p34HoundBody', wx + HOUND_X, wy + GROUND, 0, size * breathe, hound);
      kit.back(roar > 0.3 || breath > 0.3 ? 'p34HoundRoar' : 'p34HoundHead', wx + HOUND_X + (NECK_X - HOUND_X) * size / HOUND_SCALE, wy + GROUND + (NECK_Y - GROUND) * size / HOUND_SCALE, headRot, size * HEAD_SCALE, hound);
      // Green poison light dripping from its jaws.
      if (kit.every(260, 'drool') && roar < 0.3) kit.spawn({ kind: 'drop', life: 900, x: wx + NECK_X + 58 * size * HEAD_SCALE, y: wy + NECK_Y + 8 * size * HEAD_SCALE, vy: 30, gravity: 300, floor: wy + GROUND, bounce: 0, scale0: 0.8, scale1: 0.8 });
      // The poison breath: from its jaws down to the ground, sweeping right; the ground smokes where it lands.
      if (breath > 0.01) {
        const a = (headRot * Math.PI) / 180;
        const hs = size * HEAD_SCALE;
        const mx = NECK_X + hs * (70 * Math.cos(a) + 4 * Math.sin(a));
        const my = NECK_Y + hs * (70 * Math.sin(a) - 4 * Math.cos(a));
        const gx = poisonFront(q);
        const dx = gx - mx;
        const dy = GROUND - 6 - my;
        const len = Math.hypot(dx, dy);
        kit.front('p34Poison', wx + mx, wy + my, Math.atan2(dy, dx) * DEG, 1.4 + 0.1 * Math.sin(e / 40), breath, len / 70);
        if (kit.every(70, 'smog')) kit.spawn({ kind: 'p34Mist', life: 1_000, x: wx + gx - 10 + 20 * kit.random(), y: wy + GROUND - 10, vx: 20, vy: -26, drag: 1.2, scale0: 0.4, scale1: 0.9, spin: 60 });
      }
    }
    if (kit.once('form', WH_FORM + 0.02)) {
      kit.jolt(6);
      kit.spawn({ kind: 'p34RingGreen', life: 600, x: wx + HOUND_X, y: wy - 40, scale0: 1, scale1: 4 });
    }
    if (kit.once('roar', WH_ROAR)) {
      kit.jolt(9);
      kit.shout('ガアアアアッ!!', wx + HOUND_X - 60, wy - 230, -6, 'fxRed', 3.4, 1_400);
      kit.spawn({ kind: 'p34RingGreen', life: 560, x: wx + NECK_X + 90, y: wy + NECK_Y - 40, scale0: 0.6, scale1: 3.4 });
      for (let i = 0; i < 6; i++) kit.spawn({ kind: 'dust', life: 900, x: wx + HOUND_X - 100 + 40 * i, y: wy + GROUND - 4, vx: -40 + 16 * i, vy: -10, drag: 2, scale0: 1.6, scale1: 3 });
    }
    if (kit.once('hiss', WH_BREATH + 0.02)) kit.shout('ジュウウウ', wx + 220, wy - 50, 6, 'fxGreen', 2.2, 1_300);
    if (kit.once('back', WH_SHRINK + 0.05)) kit.spawn({ kind: 'glint', life: 600, x: 20, y: -20, scale0: 0.6, scale1: 1.6, spin: 120 });

    // The imp: waddling up, panting, right under its feet; flattened; lying there seeing stars.
    const impOn = smoothstep(WH_IMP, WH_IMP + 0.01, q) * (1 - smoothstep(0.95, 0.99, q));
    if (impOn > 0.01) {
      const flat = q > WH_STEP + 0.02;
      if (flat) {
        kit.front('p34ImpFlat', wx + 22, wy + GROUND, 0, 1, impOn);
        const stars = bell(q, WH_STEP + 0.03, WH_STEP + 0.05, 0.95, 0.98);
        for (let i = 0; i < 3; i++) {
          const a = e / 220 + (i * Math.PI * 2) / 3;
          if (stars > 0.01) kit.front('dizzyStar', wx + 12 + 10 * Math.cos(a), wy + GROUND - 8 + 2.4 * Math.sin(a), e / 5, 0.6, stars);
        }
      } else {
        const t = along(q, WH_IMP, WH_STEP - 0.01);
        const ix = lerp(140, 24, t);
        const bob = Math.abs(Math.sin(e / 90)) * 1.6;
        kit.front(Math.floor(e / 120) % 2 === 0 ? 'p34ImpA' : 'p34ImpB', wx + ix, wy + GROUND - bob, 3 * Math.sin(e / 120), 1, impOn);
        if (kit.every(500, 'pant')) kit.spawn({ kind: 'drop', life: 400, x: wx + ix + 4, y: wy + GROUND - 26, vx: 20, vy: -10, gravity: 100, scale0: 0.5, scale1: 0.5 });
      }
    }
    if (kit.once('pant', WH_IMP + 0.03)) kit.shout('ぜぇっ ぜぇっ', 70, -26, 6, 'fxGreen', 1, 1_000);
    if (kit.once('squash', WH_STEP + 0.015)) {
      kit.jolt(2);
      kit.shout('ぐえっ', 40, -16, 10, 'fxGreen', 1.3, 900);
      kit.spawn({ kind: 'dust', life: 500, x: 30, y: GROUND - 2, vx: 40, scale0: 0.8, scale1: 1.6 });
      kit.spawn({ kind: 'dust', life: 500, x: 4, y: GROUND - 2, vx: -40, scale0: 0.8, scale1: 1.6 });
    }

    return { mouth: [0.03, 0], head: q < 0.985 && (q < WH_WHIRL + 0.06 || q > WH_SHRINK + 0.03) ? 'p34Lord' : null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = {
  reboundTwisterSpiral,
  diamondSpearBarrage,
  palmPrintSlap,
  fleaSquashFlutter,
  newMoonNight,
  giantWhiteHoundForm,
};
