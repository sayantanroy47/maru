/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Five great beams and spheres from one martial-arts saga, each told apart by
 * its pose and its hands: both arms flung wide; palms stacked at the side;
 * one arm straight with an open palm; one finger raised to the sky; one hand
 * only, with a ghost behind it.
 *
 * The drawings are in ../sprites/superpowers/great-beams-and-spheres.ts.
 */
import { blend, fierce, halfLid, happy, round, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, springAt, tossAt } from '../physics';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperKit, SuperpowerDef } from '../superpower-kit';

const DEG = Math.PI / 180;
/** The ground everything stands on, lands on and lies on. */
const GROUND = 26;

/**
 * Draw a beam from (x, y) along `angle` degrees for `length`, `thick` times
 * its drawn width, flickering between two drawings. Returns nothing; the
 * head and muzzle are drawn by the caller.
 */
function drawBeam(kit: SuperKit, a: SpriteKind, b: SpriteKind, x: number, y: number, angle: number, length: number, thick: number, flick: boolean): void {
  if (length <= 0.5 || thick <= 0.01) return;
  kit.front(flick ? a : b, x, y, angle, thick, 1, length / (10 * thick));
}

// ═════════════════════════════════════════════════════════════════════════
// The spread-arms flash.
// ═════════════════════════════════════════════════════════════════════════

const SF_MS = 8_400;
const sf = (ms: number): number => ms / SF_MS;
/** Arms flung wide; the charge; the hands brought together; the release; the beam thinning; gone. */
const SF_SPREAD = 300;
const SF_JOIN = 3_300;
const SF_FIRE = 4_250;
const SF_HIT = 4_420;
const SF_BREAK = 4_700;
const SF_THIN = 5_800;
const SF_GONE = 6_200;
/** The two cuts of the aftermath: the scar on the horizon, then close on its hot palms. */
const SF_LOOK = 6_950;
/** Where the palms are held at arm's length, and where they meet in front of its chest. */
const SF_WIDE_X = 50;
const SF_WIDE_Y = -4;
const SF_JOIN_X = 32;
const SF_JOIN_Y = -3;
/** The beam leaves the palms climbing a little. */
const SF_ANGLE = -7;
/** The ridge on the horizon it is aimed at. */
const SF_RIDGE_X = 105;
/** The ridge is drawn a little smaller, so the wide shot holds both it and the mascot. */
const SF_RIDGE_S = 0.6;

const SF = { set: 0, spread: 0, charge: 0, grow: 0, join: 0, hold: 0, fire: 0, recoil: 0, after: 0, pant: 0, flap: 0, blow: 0, end: 0 };
function sfBeats(q: number): void {
  SF.set = smoothstep(sf(0), sf(300), q);
  SF.end = smoothstep(sf(7_950), sf(8_380), q);
  // The arms snap wide in about a tenth of a second.
  SF.spread = smoothstep(sf(SF_SPREAD), sf(SF_SPREAD + 120), q);
  SF.charge = bell(q, sf(450), sf(900), sf(SF_FIRE - 40), sf(SF_FIRE));
  SF.grow = smoothstep(sf(500), sf(SF_JOIN), q);
  // The hands swing together in 150 ms.
  SF.join = smoothstep(sf(SF_JOIN), sf(SF_JOIN + 150), q);
  SF.hold = bell(q, sf(SF_JOIN + 100), sf(SF_JOIN + 300), sf(SF_FIRE - 30), sf(SF_FIRE));
  SF.fire = bell(q, sf(SF_FIRE - 10), sf(SF_FIRE + 20), sf(SF_THIN), sf(SF_GONE));
  const since = (q - sf(SF_FIRE)) * SF_MS / 1_000;
  SF.recoil = since > 0 ? springAt(since, 1.8, 3.5) : 0;
  SF.after = smoothstep(sf(SF_THIN), sf(SF_GONE + 150), q) * (1 - SF.end);
  SF.pant = bell(q, sf(SF_GONE), sf(SF_GONE + 200), sf(7_200), sf(7_300));
  SF.flap = bell(q, sf(7_250), sf(7_310), sf(7_560), sf(7_620));
  SF.blow = bell(q, sf(7_620), sf(7_700), sf(7_920), sf(8_000));
}

/**
 * The spread-arms flash. Side-on, feet wide, it flings both arms straight out
 * to its sides, palms open and fingers spread. A crackling ball of
 * yellow-white light grows in each palm while its aura burns gold, the ground
 * cracks and pebbles float up round it. It swings both hands together in
 * front of its chest, flat palms forward, one over the other; the light
 * between them swells until it blinds; then the shout, and a colossal gold
 * beam with a white core roars off across the sky, climbing a little, the
 * wind blasting back and the picture shaking for as long as it holds. The
 * ridge it was aimed at is gone, leaving a glowing scar. It stands panting,
 * palms smoking, then finds them too hot and blows on them.
 */
const spreadArmsFlash: SuperpowerDef = {
  title: 'Spread-Arms Flash',
  costume: { head: 'spikyHair', body: 'battleArmour' },
  ms: SF_MS,
  pose(p, { q, e, k }) {
    sfBeats(q);
    const { set, spread, charge, grow, join, hold, fire, recoil, after, pant, flap, blow, end } = SF;
    const on = set * (1 - end);
    // Side-on: it looks along the line it will fire down, feet planted wide.
    p.gazeX = lerp(p.gazeX, 0.85, on * (1 - after * 0.6) * k);
    p.gazeY = lerp(p.gazeY, -0.05, on * k);
    p.y += 1.6 * set * (1 - after) * k;
    // Arms flung wide: the chest opens, it stands tall and shakes with the power.
    p.stretch += 0.05 * spread * (1 - join) * k;
    p.x += (0.3 + 1.1 * grow) * Math.sin(e / 21) * charge * (1 - hold) * k;
    blend(p, fierce, Math.max(charge, fire) * k);
    // The hands come together: it leans into them; the held breath narrows the eyes.
    p.rot += 5 * join * (1 - after) * k;
    p.lid = lerp(p.lid, 0.4, hold * k);
    p.x += 0.4 * Math.sin(e / 15) * hold * k;
    // Firing: shoved back by its own beam, eyes wide, trembling with it.
    blend(p, wide, 0.45 * fire * k);
    p.x -= (5 + 7 * recoil) * fire * k;
    p.rot -= 6 * recoil * fire * k;
    p.x += 0.9 * Math.sin(e / 13) * fire * k;
    p.y += 0.5 * Math.sin(e / 11) * fire * k;
    // Afterwards: panting, worn out, then its hot palms.
    blend(p, halfLid, after * (1 - flap) * k);
    p.y += 1.4 * Math.sin(e / 140) * pant * k;
    p.stretch += 0.035 * Math.sin(e / 140) * pant * k;
    blend(p, wide, flap * k);
    p.y -= 2 * flap * k;
    p.x += 1.2 * Math.sin(e / 22) * flap * k;
    p.gazeX = lerp(p.gazeX, 0.5, Math.max(flap, blow) * k);
    p.gazeY = lerp(p.gazeY, 0.4, Math.max(flap, blow) * k);
    blend(p, squeeze, 0.6 * blow * k);
    p.blush *= 1 - Math.max(charge, fire) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    sfBeats(q);
    const { set, spread, charge, grow, join, hold, fire, after, pant, flap, blow, end } = SF;
    const bx = kit.body.x;
    const by = kit.body.y;
    const flick = Math.floor(e / 50) % 2 === 0;
    const flick2 = Math.floor(e / 80) % 2 === 0;

    // The shots: eased back a little as the arms go wide and the power builds; a slow push in on
    // the joined palms for the held breath; a hard cut, behind the release flash, to wide for the
    // beam and the ridge; held there on the scar; a slow glide back in on its hot palms.
    if (q < sf(SF_JOIN - 150)) {
      kit.camera(lerp(1, 0.8, smoothstep(sf(0), sf(700), q)), 0);
    } else if (q < sf(SF_FIRE)) {
      const t = smoothstep(sf(SF_JOIN - 150), sf(SF_JOIN + 350), q);
      kit.camera(lerp(0.8, 1.3, t) + 0.1 * smoothstep(sf(SF_JOIN + 350), sf(SF_FIRE), q), lerp(0, 12, t), 0, -2 * t);
    } else if (q < sf(SF_LOOK - 250)) {
      kit.camera(0.45, 20, 0, -3 * (1 - smoothstep(sf(SF_GONE), sf(SF_LOOK - 250), q)));
    } else {
      const t = smoothstep(sf(SF_LOOK - 250), sf(SF_LOOK + 500), q);
      kit.camera(Math.exp(lerp(Math.log(0.45), Math.log(0.95), t)), lerp(20, 8, t));
    }
    if (kit.once('cutWide', sf(SF_FIRE))) kit.cut();
    kit.shake(1.3 * grow * charge * (1 - hold) + 0.5 * hold + 1.9 * fire);

    // The world for the wide shots: the ground and the ridge on the horizon, then its scar.
    const world = smoothstep(sf(SF_FIRE - 20), sf(SF_FIRE), q) * (1 - smoothstep(sf(SF_LOOK - 100), sf(SF_LOOK), q));
    if (world > 0.01) {
      kit.back('p01Ground', -bx, GROUND - by, 0, 1, world);
      const broken = q >= sf(SF_BREAK);
      if (!broken) {
        const tremble = q > sf(SF_HIT) ? 2 * Math.sin(e / 9) : 0;
        kit.back('p28Ridge', SF_RIDGE_X - bx + tremble, GROUND - by, 0, SF_RIDGE_S, world);
      } else {
        kit.back('p28RidgeScar', SF_RIDGE_X - bx, GROUND - by, 0, 1.15 * SF_RIDGE_S, world);
      }
    }

    // Under its feet the ground cracks and glows, and stays cracked until it relaxes.
    const cracks = smoothstep(sf(1_100), sf(1_500), q) * (1 - end);
    if (cracks > 0.01) kit.back('p28Cracks', 2 - bx, GROUND - by, 0, 0.6 + 0.4 * smoothstep(sf(1_100), sf(3_000), q), cracks);
    // Feet planted wide.
    const feet = set * (1 - end);
    if (feet > 0.01) {
      kit.front('foot', -22, GROUND - by + 0.5, -10, 1.05, feet);
      kit.front('foot', 21, GROUND - by + 0.5, 8, 1.05, feet);
    }

    // The golden aura, flickering, from the charge through the beam.
    const auraOn = smoothstep(sf(700), sf(1_200), q) * (1 - smoothstep(sf(SF_THIN), sf(SF_GONE + 200), q));
    if (auraOn > 0.01) {
      kit.back('veilDark', 0, -10, 0, 1.3, 0.35 * auraOn * (1 - hold));
      kit.back(flick2 ? 'p28GoldAuraA' : 'p28GoldAuraB', 0, -2, 0, 1 + 0.18 * grow + 0.04 * Math.sin(e / 60), 0.9 * auraOn, flick2 ? 1 : -1);
      kit.tint('fxGold', 0.14 * auraOn + 0.12 * fire);
    }

    // The hands: from its sides, flung out wide, swung together in front of its chest.
    const snap = spread < 1 ? spread : 1 + 0.06 * Math.sin((q - sf(SF_SPREAD + 120)) * SF_MS / 1_000 * 18) * Math.exp(-((q - sf(SF_SPREAD + 120)) * SF_MS / 1_000) * 6);
    const lx0 = lerp(-24, -SF_WIDE_X * snap, spread);
    const ly0 = lerp(12, SF_WIDE_Y, spread);
    const rx0 = lerp(24, SF_WIDE_X * snap, spread);
    const ry0 = lerp(12, SF_WIDE_Y, spread);
    // The join swings both arms round to the front: an arc, not a straight slide.
    const swing = join;
    let lx = lerp(lx0, SF_JOIN_X - 1, swing);
    let ly = lerp(ly0, SF_JOIN_Y - 5, swing) - 10 * Math.sin(Math.PI * swing);
    let rx = lerp(rx0, SF_JOIN_X + 1, swing);
    let ry = lerp(ry0, SF_JOIN_Y + 5, swing) + 4 * Math.sin(Math.PI * swing);
    // Afterwards the palms sag a little, still held out; then they flap, then come up to be blown on.
    const sag = after;
    lx = lerp(lx, 26, sag);
    ly = lerp(ly, 4, sag);
    rx = lerp(rx, 30, sag);
    ry = lerp(ry, 9, sag);
    const flapY = 5 * Math.sin(e / 32) * flap;
    lx = lerp(lx, 24, flap);
    ly = lerp(ly, 4, flap);
    rx = lerp(rx, 40, flap);
    ry = lerp(ry, 6, flap);
    lx = lerp(lx, 26, blow);
    ly = lerp(ly, 14, blow) + flapY;
    rx = lerp(rx, 36, blow);
    ry = lerp(ry, 17, blow) - flapY;
    // Back to its sides at the very end.
    lx = lerp(lx, -24, end);
    ly = lerp(ly, 12, end);
    rx = lerp(rx, 24, end);
    ry = lerp(ry, 12, end);
    const lrot = lerp(lerp(lerp(-20, -78, spread), 22, swing), 70, Math.max(flap, blow));
    const rrot = lerp(lerp(lerp(20, 78, spread), 158, swing), 110, Math.max(flap, blow));
    const handsOn = set * (1 - end);
    // The balls of light in each palm, growing and crackling, until the hands meet: drawn first,
    // a little out past the palm, so the open hand stays on top of its light.
    const orbs = handsOn * charge * smoothstep(sf(800), sf(1_200), q) * (1 - smoothstep(sf(SF_JOIN + 60), sf(SF_JOIN + 150), q));
    if (orbs > 0.01) {
      const size = (0.5 + 0.6 * grow) * (0.92 + 0.08 * Math.sin(e / 23));
      kit.front(flick ? 'p28PalmOrbA' : 'p28PalmOrbB', lx - 5, ly - 2, e / 7, size, orbs);
      kit.front(flick ? 'p28PalmOrbB' : 'p28PalmOrbA', rx + 5, ry - 2, -e / 7, size, orbs);
    }

    if (spread < 0.05 && end < 0.05) {
      // Before the arms go out: its own round hands at its sides.
      kit.hand(lx, ly);
      kit.hand(rx, ry);
    } else if (spread < 0.05 || end > 0.95) {
      kit.hand(lx, ly);
      kit.hand(rx, ry);
    } else {
      kit.front('p28Palm', lx, ly, lrot - 4 * flap, 1.25, 1);
      kit.front('p28Palm', rx, ry, rrot + 4 * flap, 1.25, 1, swing > 0.5 ? -1 : 1);
    }
    // The light between the joined palms swelling until it blinds.
    const swell = smoothstep(sf(SF_JOIN + 60), sf(SF_FIRE), q);
    if (join > 0.5 && q < sf(SF_FIRE + 40)) {
      const s = 0.5 + 1.4 * swell * swell + 0.08 * Math.sin(e / 19);
      kit.front('p28JoinLight', SF_JOIN_X + 6, SF_JOIN_Y, e / 30, s, 1);
      kit.back('veilWhite', SF_JOIN_X, SF_JOIN_Y, 0, 0.3 + 0.5 * swell, 0.5 * swell);
      kit.tint('fxWhite', 0.25 * swell);
    }

    // Pebbles lift off the cracked ground and hang in the air round it.
    if (charge > 0.4 && join < 0.5 && kit.every(120)) {
      const side = kit.flip();
      kit.spawn({ kind: kit.random() < 0.7 ? 'pebble' : 'p01Chunk', life: 2_200, x: side * (34 + 50 * kit.random()), y: GROUND - 2 - by, vy: -18 - 30 * kit.random(), vx: 3 * side, scale0: 0.6 + 0.5 * kit.random(), scale1: 0.7, spin: 60 * side });
    }
    // Jagged sparks jump off the palms.
    if (charge > 0.5 && join < 0.5 && kit.every(110)) {
      const side = kit.flip();
      kit.spawn({ kind: kit.random() < 0.5 ? 'p28ZapA' : 'p28ZapB', life: 140, x: side * (SF_WIDE_X + 4 + 8 * kit.random()), y: SF_WIDE_Y - 10 + 16 * kit.random(), scale0: 1.1, scale1: 1.5, rot0: 360 * kit.random() });
    }
    if (kit.once('spread', sf(SF_SPREAD + 100))) {
      kit.jolt(2);
      kit.spawn({ kind: 'shockRing', life: 380, x: -SF_WIDE_X, y: SF_WIDE_Y, scale0: 0.1, scale1: 0.55 });
      kit.spawn({ kind: 'shockRing', life: 380, x: SF_WIDE_X, y: SF_WIDE_Y, scale0: 0.1, scale1: 0.55 });
    }
    if (kit.once('rumble', sf(1_500))) kit.shout('ゴゴゴゴ', -62, -52, -8, 'fxGold', 1.1, 1_600);
    if (kit.once('join', sf(SF_JOIN + 140))) {
      kit.jolt(2);
      kit.shout('キィィン', 4, -58, -4, 'fxGold', 0.9, 900);
    }

    // The release: an impact frame, the shout, a ring off the palms, the ground giving under its feet.
    kit.flash(bell(q, sf(SF_FIRE - 10), sf(SF_FIRE), sf(SF_FIRE + 30), sf(SF_FIRE + 70)));
    if (kit.once('fire', sf(SF_FIRE))) {
      kit.jolt(6);
      kit.shout('はあーっ!!', -10, -96, -6, 'fxGold', 2.6, 1_900);
      kit.spawn({ kind: 'shockRing', life: 500, x: SF_JOIN_X + 8, y: SF_JOIN_Y, scale0: 0.4, scale1: 2.4 });
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'pebble', life: 2_200, x: -28 + 20 * kit.random(), y: GROUND - 3 - by, vx: -60 - 120 * kit.random(), vy: -120 - 120 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: -300, scale0: 1.2, scale1: 1 });
      }
    }

    // The beam: colossal, climbing a little, its head gone off the edge of the picture in a blink.
    if (fire > 0.01) {
      const ca = Math.cos(SF_ANGLE * DEG);
      const sa = Math.sin(SF_ANGLE * DEG);
      const fromX = SF_JOIN_X + 4;
      const fromY = SF_JOIN_Y;
      const reach = lerp(8, 1_400, smoothstep(sf(SF_FIRE), sf(SF_FIRE + 420), q));
      const thin = 1 - smoothstep(sf(SF_THIN), sf(SF_GONE), q);
      const thick = (3.5 + 0.14 * Math.sin(e / 23) + 0.1 * Math.sin(e / 7)) * (0.15 + 0.85 * thin) * smoothstep(sf(SF_FIRE - 10), sf(SF_FIRE + 60), q);
      // Light on the ground beneath it.
      kit.back('p28GoldGroundGlow', fromX + Math.min(reach, 420) * 0.5, GROUND - by, 0, 1, 0.9 * fire, Math.min(reach, 420) / 140);
      kit.back('veilWhite', fromX + 120, fromY - 20, 0, 2.6, 0.25 * fire * thin);
      drawBeam(kit, 'p28GoldBeamA', 'p28GoldBeamB', fromX, fromY, SF_ANGLE, reach, thick, flick);
      if (reach < 1_200) kit.front('p28GoldHead', fromX + ca * reach, fromY + sa * reach, SF_ANGLE, thick * 1.05, 1);
      kit.front('p28GoldMuzzle', fromX, fromY, e / 4, thick * 0.9 * (0.9 + 0.12 * Math.sin(e / 19)), fire);
      // The wind of it tears back past the body.
      if (thin > 0.5 && kit.every(35)) {
        kit.spawn({ kind: 'p28Wind', life: 280, x: 10 - 50 * kit.random(), y: -40 + 64 * kit.random(), vx: -420, scale0: 1.2, scale1: 0.8 });
        if (kit.random() < 0.5) kit.spawn({ kind: 'dust', life: 700, x: -10 - 30 * kit.random(), y: GROUND - 3 - by, vx: -160, vy: -20, drag: 1.5, scale0: 1.6, scale1: 3 });
      }
    }
    if (kit.once('hit', sf(SF_HIT))) kit.jolt(4);
    if (kit.once('break', sf(SF_BREAK))) {
      kit.jolt(8);
      kit.shout('ズドドドッ', SF_RIDGE_X - 20 - bx, -100, 8, 'fxOrange', 2.4, 1_500);
      // The ridge bursts: rock thrown up and on along the beam, falling where it falls.
      for (let i = 0; i < 12; i++) {
        kit.spawn({ kind: 'p01Chunk', life: 2_200, x: SF_RIDGE_X - bx - 40 + 80 * kit.random(), y: GROUND - 10 - 40 * kit.random() - by, vx: 40 + 260 * kit.random(), vy: -(120 + 260 * kit.random()), gravity: 520, floor: GROUND - by, bounce: 0.35, spin: 400 * kit.flip(), scale0: 1.4 + 1.4 * kit.random(), scale1: 1.2 });
      }
    }
    // Smoke off the scar on the horizon, and off its palms.
    if (q > sf(SF_BREAK + 200) && q < sf(SF_LOOK - 300) && kit.every(220)) {
      kit.spawn({ kind: 'smokePuff', life: 1_400, x: SF_RIDGE_X - bx - 24 + 48 * kit.random(), y: GROUND - 12 - by, vx: 10, vy: -50, wobble: 3, wobbleRate: 2, scale0: 1.1, scale1: 2.4 });
    }
    if (after > 0.3 && blow < 0.5 && end < 0.1 && kit.every(170)) {
      const side = kit.flip();
      kit.spawn({ kind: 'steamPuff', life: 900, x: (side > 0 ? rx : lx) + 2 - 4 * kit.random(), y: (side > 0 ? ry : ly) - 7, vx: 3 * side, vy: -26, wobble: 2, wobbleRate: 3, scale0: 0.45, scale1: 1 });
    }
    // Too hot: it flaps them, then blows on them.
    if (kit.once('hot', sf(7_270))) {
      kit.shout('あちっ', 30, -40, 8, 'fxOrange', 1, 900);
      kit.sweat();
    }
    if (kit.once('blow', sf(7_700))) kit.spawn({ kind: 'puff', life: 600, x: 6, y: 12, vx: 30, vy: -2, scale0: 0.6, scale1: 1.2 });
    if (kit.once('blow2', sf(7_840))) kit.spawn({ kind: 'puff', life: 600, x: 6, y: 12, vx: 30, vy: 2, scale0: 0.6, scale1: 1.2 });

    return {
      mouth:
        fire > 0.05 && q < sf(SF_THIN)
          ? [0.95 * fire, 0.2]
          : blow > 0.05
            ? [0.3 * blow, 0]
            : flap > 0.05
              ? [0.45, 0.1]
              : pant > 0.05
                ? [0.25 + 0.15 * Math.sin(e / 140), 0]
                : hold > 0.1
                  ? [0.06, 0.4]
                  : charge > 0.2
                    ? [0.18, 0.7]
                    : null,
      head: null,
    };
  },
};


// ═════════════════════════════════════════════════════════════════════════
// The purple wave cannon, and the beam struggle it loses.
// ═════════════════════════════════════════════════════════════════════════

const PW_MS = 8_500;
const pw = (ms: number): number => ms / PW_MS;
/** The release; the rival beam coming in; the two meeting; the rival pushing; the burst. */
const PW_FIRE = 2_800;
const PW_RIVAL = 2_880;
const PW_MEET = 3_150;
const PW_PUSH = 4_700;
const PW_BURST = 5_600;
/** It is back on its feet and proud. */
const PW_PROUD = 7_000;
/** The stacked palms at its side, away from the target, and where they swing to. */
const PW_SIDE_X = -38;
const PW_SIDE_Y = 0;
const PW_AIM_X = 32;
const PW_AIM_Y = -3;
/** Where the two beams first meet, and where the rival push drives the ball to. */
const PW_CLASH_X = 132;
const PW_LOST_X = 44;

const PW = { set: 0, charge: 0, grow: 0, sneer: 0, swing: 0, fire: 0, strain: 0, push: 0, thrown: 0, daze: 0, proud: 0, end: 0, flyX: 0, flyY: 0, landed: 0 };
const PW_FLIGHT = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const PW_TOSS = { x: 0, y: 0, vx: -90, vy: -150, gravity: 700, floor: 0, bounce: 0.3, grip: 0.4 };
function pwBeats(q: number): void {
  PW.set = smoothstep(pw(0), pw(450), q);
  PW.end = smoothstep(pw(8_050), pw(8_480), q);
  PW.charge = bell(q, pw(350), pw(800), pw(PW_FIRE - 30), pw(PW_FIRE + 30));
  PW.grow = smoothstep(pw(500), pw(PW_FIRE), q);
  PW.sneer = bell(q, pw(1_600), pw(1_900), pw(PW_FIRE - 40), pw(PW_FIRE + 60));
  // The swing from the hip to the target: 130 ms.
  PW.swing = smoothstep(pw(PW_FIRE - 30), pw(PW_FIRE + 100), q);
  PW.fire = bell(q, pw(PW_FIRE - 10), pw(PW_FIRE + 20), pw(PW_BURST - 10), pw(PW_BURST));
  PW.strain = bell(q, pw(PW_MEET), pw(PW_MEET + 250), pw(PW_BURST - 20), pw(PW_BURST));
  PW.push = smoothstep(pw(PW_PUSH), pw(PW_BURST), q);
  // Bowled backwards by the burst: an arc back through the air, a bounce, a skid.
  const since = (q - pw(PW_BURST)) * PW_MS / 1_000;
  tossAt(since, PW_TOSS, PW_FLIGHT);
  PW.thrown = since > 0 ? 1 : 0;
  PW.landed = since > 0 ? smoothstep(0.3, 0.55, since) : 0;
  // It marches back to its spot as it collects itself.
  const back = smoothstep(pw(6_700), pw(7_100), q);
  PW.flyX = PW.thrown * PW_FLIGHT.x * (1 - back);
  PW.flyY = PW.thrown * PW_FLIGHT.y * (1 - back);
  PW.daze = bell(q, pw(PW_BURST + 100), pw(PW_BURST + 300), pw(6_800), pw(7_000));
  PW.proud = smoothstep(pw(PW_PROUD), pw(PW_PROUD + 300), q) * (1 - PW.end);
}

/**
 * The purple wave cannon. Side-on, it twists its whole body back, both palms
 * stacked together at its side and facing out, and purple lightning crawls
 * over it while crackling violet energy builds between them (a magenta heart,
 * a violet body, a dark-purple edge) and the sky dims. Close on its sneer.
 * Then it swings both palms forward and a thick violet beam roars out; a blue
 * beam comes in from the right to meet it, and the two lock in a huge
 * wobbling ball of light that sways back and forth while it digs in and
 * strains. The blue one wins, as it did: the ball is driven back and bursts
 * in its face, bowling it over. Smoke; it sits sooty and trembling; then it
 * marches back, straightens its back and folds its arms as if it had never
 * strained at all.
 */
const purpleWaveCannon: SuperpowerDef = {
  title: 'Purple Wave Cannon',
  costume: { head: 'spikyHair', body: 'battleArmour' },
  ms: PW_MS,
  pose(p, { q, e, k }) {
    pwBeats(q);
    const { set, charge, grow, sneer, swing, fire, strain, push, thrown, landed, daze, proud, end, flyX, flyY } = PW;
    const on = set * (1 - end);
    // Side-on, eyes down the line it will fire along.
    p.gazeX = lerp(p.gazeX, 0.85, on * (1 - daze) * (1 - proud * 0.5) * k);
    // The twist: the whole body wound back away from the target.
    const wind = charge * (1 - swing);
    p.rot -= (11 + 3 * grow) * wind * k;
    p.x -= (4 + 2 * grow) * wind * k;
    p.y += 1.2 * wind * k;
    p.x += (0.3 + 0.9 * grow) * Math.sin(e / 23) * wind * k;
    blend(p, fierce, Math.max(charge, fire) * (1 - strain) * k);
    // The sneer: eyes narrowed, brows down.
    p.lid = lerp(p.lid, 0.12, sneer * k);
    p.slant -= 8 * sneer * k;
    // Firing: lunging into it.
    p.rot += 9 * swing * fire * (1 - strain) * k;
    // The struggle: eyes squeezed, digging in, shoved back by inches as the rival wins.
    blend(p, squeeze, strain * k);
    p.rot += 4 * strain * k;
    p.x -= (2 + 6 * push) * strain * k;
    p.x += (0.8 + 1.2 * push) * Math.sin(e / 14) * strain * k;
    p.y += 0.6 * Math.sin(e / 11) * strain * k;
    p.pear += 0.12 * strain * k;
    // Thrown back by the burst, tumbling, landing in a heap.
    p.x += flyX * k;
    p.y += flyY * k;
    p.rot -= 38 * thrown * (1 - landed) * (1 - proud) * k;
    p.stretch -= 0.12 * landed * daze * k;
    blend(p, round, daze * k);
    p.x += 0.6 * Math.sin(e / 16) * daze * k;
    p.gazeX = lerp(p.gazeX, -0.2, daze * k);
    // Proud: chin up, chest out, eyes half shut.
    blend(p, halfLid, proud * k);
    p.slant -= 9 * proud * k;
    p.rot -= 6 * proud * k;
    p.stretch += 0.06 * proud * k;
    p.gazeX = lerp(p.gazeX, -0.5, proud * k);
    p.gazeY = lerp(p.gazeY, -0.25, proud * k);
    p.blush *= 1 - Math.max(charge, fire) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    pwBeats(q);
    const { set, charge, grow, sneer, swing, fire, strain, push, daze, proud, end } = PW;
    const bx = kit.body.x;
    const by = kit.body.y;
    const flick = Math.floor(e / 50) % 2 === 0;
    const flick2 = Math.floor(e / 70) % 2 === 0;

    // The shots: medium for the twist; in on the sneer; a hard cut behind the firing flash to wide for
    // the beams, easing in through the struggle; a hard cut behind the burst's white-out to medium,
    // following it as it is bowled back, for the smoke and the pride.
    if (q < pw(1_700)) {
      kit.camera(lerp(1, 1.12, smoothstep(pw(300), pw(1_700), q)), -8);
    } else if (q < pw(PW_FIRE)) {
      kit.camera(lerp(1.12, 1.55, smoothstep(pw(1_700), pw(2_400), q)), lerp(-8, -20, smoothstep(pw(1_700), pw(2_400), q)), 0, 3 * smoothstep(pw(1_700), pw(2_400), q));
    } else if (q < pw(PW_BURST)) {
      // Wide on the two beams, easing in on it as the rival drives the ball back at it.
      const closer = smoothstep(pw(PW_MEET), pw(PW_BURST), q);
      kit.camera(lerp(0.5, 0.66, closer), lerp(64, 40, closer));
    } else {
      const settle = smoothstep(pw(PW_BURST), pw(7_200), q);
      kit.camera(lerp(0.8, 0.95, settle), lerp(12, -4, settle) + 0.8 * PW.flyX);
    }
    if (kit.once('cutFire', pw(PW_FIRE))) kit.cut();
    if (kit.once('cutBurst', pw(PW_BURST))) kit.cut();
    kit.shake(1.1 * grow * charge + (0.8 + 1.2 * push) * strain);

    // The sky dims round it.
    const dim = smoothstep(pw(600), pw(2_000), q) * (1 - smoothstep(pw(PW_BURST), pw(6_400), q));
    if (dim > 0.01) {
      kit.back('veilDark', 40 - bx, -20, 0, 2.4, 0.55 * dim);
      kit.back('p28VioletSky', 0, -20, 0, 1 + grow * 0.3, 0.35 * dim);
    }
    // The world for the wide shots.
    const world = smoothstep(pw(PW_FIRE - 20), pw(PW_FIRE), q) * (1 - smoothstep(pw(PW_BURST + 400), pw(PW_BURST + 600), q));
    if (world > 0.01) kit.back('p01Ground', -bx, GROUND - by, 0, 1, world);

    // Its violet aura with purple lightning, from the charge until the burst.
    const auraOn = smoothstep(pw(600), pw(1_000), q) * (1 - smoothstep(pw(PW_BURST - 20), pw(PW_BURST + 40), q));
    if (auraOn > 0.01) {
      kit.back(flick2 ? 'p28VioletAuraA' : 'p28VioletAuraB', 0, -2, 0, 1 + 0.14 * grow + 0.04 * Math.sin(e / 55), 0.9 * auraOn, flick2 ? 1 : -1);
      kit.tint('fxPurple', 0.16 * auraOn);
    }

    // The hands: stacked palm on back of palm at its side, facing out; swung forward to fire;
    // trembling through the struggle; limp after the burst; arms folded at the end.
    const hx = lerp(PW_SIDE_X - 3 * grow, PW_AIM_X, swing);
    const hy = lerp(PW_SIDE_Y, PW_AIM_Y, swing) - 9 * Math.sin(Math.PI * swing);
    const tremble = (0.6 + 1.2 * push) * Math.sin(e / 12) * strain;
    // The violet energy between the stacked palms, growing; purple sparks off it.
    const orb = charge * smoothstep(pw(700), pw(1_100), q) * (1 - swing);
    if (orb > 0.01) {
      kit.front(flick ? 'p28VioletOrbA' : 'p28VioletOrbB', hx - 6, hy, e / 9, (0.5 + 0.8 * grow) * (0.94 + 0.06 * Math.sin(e / 21)), orb);
      if (kit.every(90)) {
        kit.spawn({ kind: kit.random() < 0.5 ? 'p28VZapA' : 'p28VZapB', life: 130, x: hx - 6 + 30 * (kit.random() - 0.5), y: hy + 30 * (kit.random() - 0.5), scale0: 1, scale1: 1.5, rot0: 360 * kit.random() });
      }
    }
    if (proud > 0.4) {
      kit.front('p28ArmsCrossed', 0, 8, -4, 1, smoothstep(0.4, 0.7, proud));
    } else if (q > pw(PW_BURST)) {
      // Limp and trembling after the burst.
      kit.hand(-22 + 0.8 * Math.sin(e / 18), 16 + 0.6 * Math.sin(e / 13));
      kit.hand(22 + 0.8 * Math.sin(e / 15), 16 + 0.6 * Math.sin(e / 17));
    } else if (set * charge > 0.05 || swing > 0.01) {
      const turn = lerp(-28, 12, swing);
      kit.front('p28Palm', hx + 2, hy + 3 + tremble, turn + 6, 1.2);
      kit.front('p28Palm', hx - 2, hy - 2 + tremble, turn, 1.2, 1, -1);
    } else {
      kit.hand(lerp(-24, PW_SIDE_X, set), lerp(12, PW_SIDE_Y, set));
      kit.hand(lerp(24, PW_SIDE_X + 4, set), lerp(12, PW_SIDE_Y + 4, set));
    }

    // Purple lightning crawling over the body.
    if (auraOn > 0.5 && kit.every(160)) {
      kit.spawn({ kind: kit.random() < 0.5 ? 'p28VZapA' : 'p28VZapB', life: 120, x: -20 + 40 * kit.random(), y: -22 + 40 * kit.random(), scale0: 1.1, scale1: 1.4, rot0: 360 * kit.random() });
    }
    if (kit.once('crackle', pw(1_200))) kit.shout('バチバチッ', -64, -46, -8, 'fxPurple', 1, 1_300);

    // The release.
    kit.flash(bell(q, pw(PW_FIRE - 10), pw(PW_FIRE), pw(PW_FIRE + 30), pw(PW_FIRE + 70)));
    if (kit.once('fire', pw(PW_FIRE))) {
      kit.jolt(5);
      kit.shout('ハァーッ!!', -14, -78, -6, 'fxPurple', 2.2, 1_600);
      kit.spawn({ kind: 'shockRing', life: 450, x: PW_AIM_X + 6, y: PW_AIM_Y, scale0: 0.4, scale1: 1.8 });
    }

    // The beams. Where they meet sways back and forth, and is driven back by the rival push.
    const clashOn = q >= pw(PW_MEET) && q < pw(PW_BURST);
    const cxWorld = lerp(PW_CLASH_X, PW_LOST_X, push * push) + (16 * Math.sin(e / 240) + 6 * Math.sin(e / 97)) * (1 - push * 0.6);
    const fromX = PW_AIM_X + 4;
    const fromY = PW_AIM_Y;
    if (fire > 0.01) {
      const travel = smoothstep(pw(PW_FIRE), pw(PW_MEET), q);
      const headWorld = clashOn ? cxWorld : lerp(fromX + bx + 6, PW_CLASH_X, travel);
      const len = Math.max(0, headWorld - bx - fromX);
      const thick = (1.9 + 0.08 * Math.sin(e / 21)) * smoothstep(pw(PW_FIRE - 10), pw(PW_FIRE + 50), q);
      drawBeam(kit, 'p28VioletBeamA', 'p28VioletBeamB', fromX, fromY, 0, len, thick, flick);
      kit.front('p28VioletMuzzle', fromX, fromY, e / 4, thick * 0.9, 1);
      if (!clashOn) kit.front('p28VioletHead', fromX + len, fromY, 0, thick * 0.75, 1);
    }
    // The rival blue beam, from far off to the right.
    if (q >= pw(PW_RIVAL) && q < pw(PW_BURST)) {
      const come = smoothstep(pw(PW_RIVAL), pw(PW_MEET), q);
      const headWorld = clashOn ? cxWorld : lerp(PW_CLASH_X + 300, PW_CLASH_X, come);
      const thick = 1.95 + 0.08 * Math.sin(e / 19) + 0.3 * push;
      drawBeam(kit, 'p28BlueBeamA', 'p28BlueBeamB', headWorld - bx, fromY, 0, 1_200, thick, !flick);
      if (!clashOn) kit.front('p28BlueHeadIn', headWorld - bx, fromY, 180, thick * 0.8, 1);
      kit.back('p01GroundGlow', headWorld - bx + 150, GROUND - by, 0, 1, 0.7, 3);
    }
    if (clashOn) {
      const cx = cxWorld - bx;
      const swell = 1.45 + 0.16 * Math.sin(e / 45) + 0.06 * Math.sin(e / 17) + 0.35 * push;
      kit.front(flick ? 'p28ClashVBA' : 'p28ClashVBB', cx, fromY, 6 * Math.sin(e / 50), swell, 1);
      kit.back('veilWhite', cx, fromY, 0, 0.8 * swell, 0.4);
      // Sparks and grit thrown off the clash.
      if (kit.every(60)) {
        const a = Math.PI * 2 * kit.random();
        kit.spawn({ kind: 'p01Spark', life: 360, x: cx, y: fromY, vx: 240 * Math.cos(a), vy: 240 * Math.sin(a), drag: 4, scale0: 1.3, scale1: 0.4, rot0: (a * 180) / Math.PI });
        if (kit.random() < 0.4) kit.spawn({ kind: 'pebble', life: 1_400, x: cx - 10 + 20 * kit.random(), y: GROUND - 3 - by, vx: 60 * kit.flip(), vy: -140 - 80 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: 300, scale0: 1, scale1: 1 });
      }
      // Its feet dig in and throw dirt back.
      if (kit.every(110)) kit.spawn({ kind: 'dust', life: 600, x: -18, y: GROUND - 3 - by, vx: -70, vy: -24, drag: 2, scale0: 1.4, scale1: 2.6 });
    }
    if (kit.once('meet', pw(PW_MEET))) {
      kit.jolt(6);
      kit.spawn({ kind: 'shockRing', life: 520, x: PW_CLASH_X - bx, y: fromY, scale0: 0.6, scale1: 2.8 });
      kit.shout('ドォン', PW_CLASH_X - bx - 10, -70, 6, 'fxWhite', 1.8, 1_100);
    }
    if (kit.once('grit', pw(3_650))) kit.shout('ググググ…', -60, -54, -6, 'fxPurple', 1.1, 1_400);
    if (kit.once('sweat', pw(4_300))) kit.sweat();
    if (kit.once('push', pw(PW_PUSH))) kit.shout('ゴゴゴゴ', PW_CLASH_X - bx, -76, 6, 'fxBlue', 1.3, 1_200);
    // Braced feet through the struggle.
    const feet = bell(q, pw(PW_FIRE - 20), pw(PW_FIRE + 40), pw(PW_BURST - 10), pw(PW_BURST + 10));
    if (feet > 0.01) {
      kit.front('foot', -22, GROUND - by + 0.5, -16, 1, feet);
      kit.front('foot', 18, GROUND - by + 0.5, 4, 1, feet);
    }

    // The burst: white frame, the blast in its face, smoke.
    const white = bell(q, pw(PW_BURST - 10), pw(PW_BURST), pw(PW_BURST + 50), pw(PW_BURST + 120));
    if (white > 0.01) kit.front('veilWhite', 0, -20, 0, 4, white);
    const boom = bell(q, pw(PW_BURST), pw(PW_BURST + 50), pw(PW_BURST + 220), pw(PW_BURST + 420));
    if (boom > 0.01) {
      const size = 0.6 + 0.9 * smoothstep(pw(PW_BURST), pw(PW_BURST + 500), q);
      kit.front(flick ? 'p28BlastA' : 'p28BlastB', PW_LOST_X - bx, fromY - 6, 0, size, boom);
    }
    if (kit.once('burst', pw(PW_BURST))) {
      kit.jolt(10);
      kit.shout('ドカーン!!', PW_LOST_X - bx - 30, -96, -8, 'fxPurple', 2.4, 1_500);
      kit.spawn({ kind: 'shockRing', life: 600, x: PW_LOST_X - bx, y: fromY, scale0: 0.6, scale1: 4 });
      for (let i = 0; i < 10; i++) {
        kit.spawn({ kind: 'pebble', life: 2_400, x: PW_LOST_X - bx - 20 + 40 * kit.random(), y: GROUND - 6 - by, vx: -200 + 400 * kit.random(), vy: -(150 + 200 * kit.random()), gravity: 560, floor: GROUND - by, bounce: 0.4, spin: 400 * kit.flip(), scale0: 1.2 + kit.random(), scale1: 1 });
      }
    }
    // Smoke rolling over it, then clearing.
    if (q > pw(PW_BURST + 150) && q < pw(6_400) && kit.every(140)) {
      kit.spawn({ kind: 'p28Smoke', life: 1_500, x: -60 + 120 * kit.random(), y: -30 + 50 * kit.random(), vx: 30 * kit.flip(), vy: -18, wobble: 4, wobbleRate: 2, scale0: 1.2, scale1: 2.4 });
    }
    // Soot on it, until the very end.
    const soot = smoothstep(pw(PW_BURST + 40), pw(PW_BURST + 200), q) * (1 - end);
    if (soot > 0.01) {
      kit.front('p28Soot', 0, 0, 0, 1, soot);
      if (daze > 0.5 && kit.every(260)) kit.spawn({ kind: 'steamPuff', life: 900, x: -10 + 20 * kit.random(), y: -26, vx: 4 * kit.flip(), vy: -22, scale0: 0.4, scale1: 0.9 });
    }
    if (kit.once('fun', pw(PW_PROUD + 200))) kit.shout('フン!', 30, -44, 8, 'fxPurple', 1.2, 1_200);

    return {
      mouth:
        fire > 0.05 && q < pw(PW_MEET)
          ? [0.9, 0.25]
          : strain > 0.1
            ? [0.22, 0.85]
            : daze > 0.1
              ? [0.3 + 0.1 * Math.sin(e / 120), 0]
              : proud > 0.2
                ? [0.04, 0.55, -0.9]
                : sneer > 0.1
                  ? [0.38, 1, 0.9]
                  : charge > 0.2
                    ? [0.15, 0.6]
                    : null,
      head: null,
    };
  },
};


// ═════════════════════════════════════════════════════════════════════════
// The open-palm star blast.
// ═════════════════════════════════════════════════════════════════════════

const OP_MS = 7_600;
const op = (ms: number): number => ms / OP_MS;
/** The arm out; the release; the sphere arriving; the shockwave passing it; the arm lowered; the pebble. */
const OP_ARM = 600;
const OP_FIRE = 3_000;
const OP_HIT = 3_560;
const OP_WIND = 4_060;
const OP_LOWER = 5_400;
const OP_BONK = 6_550;
/** The three pulses of the charge. */
const OP_PULSES = [1_500, 2_100, 2_650] as const;
const OP_PULSE_NAMES = ['pulse0', 'pulse1', 'pulse2'] as const;
/** The palm at arm's length, flat at the target, and where the ball sits on it. */
const OP_PALM_X = 36;
const OP_PALM_Y = -4;
const OP_BALL_X = 45;
/** The boulder far across the ground, and how big it is drawn. */
const OP_ROCK_X = 115;
const OP_ROCK_SCALE = 1.7;
/** The pebble that drops out of the sky onto its head: where it starts, and how hard it falls. */
const OP_PEBBLE_Y = -150;
const OP_PEBBLE_G = 760;

const OP = { look: 0, arm: 0, charge: 0, grow: 0, pulse: 0, fire: 0, recoil: 0, wind: 0, lower: 0, smirk: 0, bonk: 0, end: 0 };
const OP_ROCKS = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
const OP_BOUNCE = { x: 0, y: -26, vx: 46, vy: -110, gravity: OP_PEBBLE_G, floor: GROUND, bounce: 0.4, grip: 0.6, spin: 420 };
function opBeats(q: number): void {
  OP.look = smoothstep(op(0), op(400), q);
  OP.end = smoothstep(op(7_200), op(7_580), q);
  // The arm snaps straight out in 120 ms.
  OP.arm = smoothstep(op(OP_ARM), op(OP_ARM + 120), q) * (1 - smoothstep(op(OP_LOWER), op(OP_LOWER + 900), q));
  OP.charge = bell(q, op(800), op(1_100), op(OP_FIRE - 20), op(OP_FIRE + 20));
  OP.grow = smoothstep(op(900), op(OP_FIRE - 100), q);
  let pulse = 0;
  for (const t of OP_PULSES) pulse = Math.max(pulse, bell(q, op(t), op(t + 50), op(t + 110), op(t + 380)));
  OP.pulse = pulse;
  OP.fire = bell(q, op(OP_FIRE - 10), op(OP_FIRE + 20), op(OP_FIRE + 250), op(OP_FIRE + 500));
  const since = (q - op(OP_FIRE)) * OP_MS / 1_000;
  OP.recoil = since > 0 ? springAt(since, 2.4, 5) : 0;
  OP.wind = bell(q, op(OP_WIND - 40), op(OP_WIND + 20), op(OP_WIND + 260), op(OP_WIND + 600));
  OP.lower = smoothstep(op(OP_LOWER), op(OP_LOWER + 900), q);
  OP.smirk = smoothstep(op(OP_LOWER + 200), op(OP_LOWER + 600), q) * (1 - OP.end);
  OP.bonk = bell(q, op(OP_BONK), op(OP_BONK + 30), op(OP_BONK + 260), op(OP_BONK + 600));
}

/**
 * The open-palm star blast. Wide: a boulder stands far off across the ground.
 * It snaps one arm straight out at shoulder height, the palm open and flat at
 * the target like a sign saying stop, the other hand clenched at its side.
 * Close: a single tight ball of blue-white light forms on the palm, a star
 * flare across it, pulsing three times, while its eyes stay cold and calm.
 * Then it lets go: the ball leaves the palm and grows into a great sphere as
 * it flies, and where it meets the boulder a dome of blue-white light swells
 * across the horizon. The shockwave runs back along the ground and whips its
 * aura. It lowers its arm slowly, smirking; and a single pebble falls out of
 * the sky onto its head.
 */
const openPalmStarBlast: SuperpowerDef = {
  title: 'Open-Palm Star Blast',
  costume: { body: 'battleArmour' },
  ms: OP_MS,
  pose(p, { q, e, k }) {
    opBeats(q);
    const { look, arm, charge, pulse, fire, recoil, wind, lower, smirk, bonk, end } = OP;
    const on = look * (1 - end);
    // Eyes on the target the whole time, level and cold.
    p.gazeX = lerp(p.gazeX, 0.8, on * (1 - bonk) * k);
    p.gazeY = lerp(p.gazeY, -0.02, on * k);
    blend(p, fierce, Math.max(charge, fire) * k);
    p.lid = lerp(p.lid, 0.32, charge * k);
    p.slant -= 4 * charge * k;
    // The arm out: it turns side-on and squares up to it.
    p.rot += 4 * arm * (1 - lower) * k;
    p.x += 0.25 * Math.sin(e / 19) * pulse * k;
    // The release kicks it back; the shockwave shoves it and makes it squint.
    p.x -= 6 * recoil * k;
    p.rot -= 5 * recoil * k;
    blend(p, squeeze, 0.7 * wind * k);
    p.x -= 4 * wind * k;
    p.rot -= 4 * wind * k;
    // Afterwards: chin up, a confident smirk.
    blend(p, fierce, 0.35 * smirk * (1 - bonk) * k);
    blend(p, halfLid, 0.8 * smirk * (1 - bonk) * k);
    p.slant -= 6 * smirk * (1 - bonk) * k;
    p.rot -= 3 * smirk * k;
    p.gazeX = lerp(p.gazeX, 0.5, smirk * k);
    // The pebble lands on its head: squashed, eyes popped round.
    blend(p, round, bonk * k);
    p.stretch -= 0.1 * bonk * k;
    p.gazeY = lerp(p.gazeY, -0.6, bonk * k);
    p.gazeX = lerp(p.gazeX, 0, bonk * k);
    p.blush *= 1 - Math.max(charge, fire) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    opBeats(q);
    const { look, arm, charge, grow, pulse, fire, wind, lower, smirk, bonk, end } = OP;
    const bx = kit.body.x;
    const by = kit.body.y;
    const flick = Math.floor(e / 60) % 2 === 0;

    // The shots: wide to show the boulder; a slow push in on the palm and the cold eyes as the arm
    // goes out, creeping closer; a hard cut behind the release flash to wide for the flight and the
    // dome; a slow glide in to medium for the aftermath.
    if (q < op(OP_FIRE)) {
      const t = smoothstep(op(OP_ARM - 100), op(OP_ARM + 800), q);
      kit.camera(Math.exp(lerp(Math.log(0.55), Math.log(1.25), t)) + 0.2 * smoothstep(op(OP_ARM + 800), op(OP_FIRE), q), lerp(40, 8, t));
    } else if (q < op(OP_LOWER)) {
      kit.camera(0.55, 40);
    } else {
      const t = smoothstep(op(OP_LOWER), op(OP_LOWER + 800), q);
      kit.camera(Math.exp(lerp(Math.log(0.55), Math.log(1), t)), lerp(40, 8, t));
    }
    if (kit.once('cutWide', op(OP_FIRE))) kit.cut();
    kit.shake(0.4 * charge * grow + 0.8 * pulse);

    // The world: the ground, the boulder, then the crater where it stood.
    const world = 1 - smoothstep(op(OP_LOWER), op(OP_LOWER + 300), q);
    const gone = q >= op(OP_HIT);
    if (world > 0.01) {
      kit.back('p01Ground', -bx, GROUND - by, 0, 1, world);
      // The boulder stays where it is: the push in on the palm simply leaves it out of the picture.
      if (!gone) kit.back('boulder', OP_ROCK_X - bx, GROUND - 16.4 * OP_ROCK_SCALE - by, 0, OP_ROCK_SCALE, world);
      else kit.back('p28StarCrater', OP_ROCK_X - bx, GROUND - by, 0, 1.3, world);
    }

    // A cold blue aura while it charges, whipped back by the shockwave.
    const auraOn = smoothstep(op(900), op(1_400), q) * (1 - smoothstep(op(OP_WIND + 300), op(OP_WIND + 800), q));
    if (auraOn > 0.01) {
      const whip = wind;
      kit.back(flick ? 'p28BlueAuraA' : 'p28BlueAuraB', -8 * whip, -2, -28 * whip, 0.9 + 0.1 * grow + 0.15 * whip, 0.7 * auraOn, flick ? 1 + 0.4 * whip : -1 - 0.4 * whip);
    }

    // The arm: from its side straight out, palm flat at the target; the free hand clenched at its side.
    const hx = lerp(24, OP_PALM_X, arm);
    const hy = lerp(12, OP_PALM_Y, arm) + 2.5 * lower * (1 - end);
    const handsOn = look * (1 - end);
    if (arm > 0.02 && handsOn > 0.5) {
      kit.front('p28Palm', hx, hy, lerp(30, 6, arm), 1.3);
      kit.front('p28Fist', -23, 13, -10, 1.15);
    } else {
      kit.hand(hx, hy);
      kit.hand(-24, 12);
    }

    // The ball on the palm: tight, very bright, a star flare crossing it, pulsing.
    const ball = charge * smoothstep(op(1_000), op(1_300), q);
    if (ball > 0.01) {
      const size = (0.3 + 0.7 * grow + 0.35 * pulse) * (0.95 + 0.05 * Math.sin(e / 17));
      kit.back('p01HipLight', OP_BALL_X, OP_PALM_Y, 0, 0.5 + 0.6 * grow, 0.8 * ball);
      kit.front(pulse > 0.4 ? 'p28StarOrbB' : 'p28StarOrbA', OP_BALL_X, OP_PALM_Y, 4 * Math.sin(e / 200), size, ball);
      kit.tint('fxCyan', (0.05 + 0.08 * grow + 0.06 * pulse) * ball);
      if (kit.every(90)) {
        const a = kit.random() * Math.PI * 2;
        const far = 22 + 10 * kit.random();
        kit.spawn({ kind: 'p01Speck', life: 300, x: OP_BALL_X + far * Math.cos(a), y: OP_PALM_Y + far * Math.sin(a), vx: -far * 3 * Math.cos(a), vy: -far * 3 * Math.sin(a), scale0: 0.6, scale1: 0.2 });
      }
    }
    for (let i = 0; i < OP_PULSES.length; i++) {
      const name = OP_PULSE_NAMES[i];
      const at = OP_PULSES[i];
      if (name && at !== undefined && kit.once(name, op(at))) {
        kit.spawn({ kind: 'p01Ripple', life: 420, x: OP_BALL_X, y: OP_PALM_Y, scale0: 0.15 + 0.05 * i, scale1: 0.7 + 0.15 * i });
      }
    }
    if (kit.once('ring', op(1_250))) kit.shout('キィィン', -50, -44, -6, 'fxCyan', 0.9, 1_300);

    // The release, and the flight: the ball grows into a great sphere as it crosses the ground.
    kit.flash(bell(q, op(OP_FIRE - 10), op(OP_FIRE), op(OP_FIRE + 30), op(OP_FIRE + 60)));
    if (kit.once('fire', op(OP_FIRE))) {
      kit.jolt(4);
      kit.shout('ハッ!', 20, -60, -8, 'fxCyan', 1.6, 1_000);
      kit.spawn({ kind: 'shockRing', life: 380, x: OP_BALL_X, y: OP_PALM_Y, scale0: 0.2, scale1: 1.2 });
    }
    if (q >= op(OP_FIRE) && q < op(OP_HIT)) {
      const t = (q - op(OP_FIRE)) / op(OP_HIT - OP_FIRE);
      const fly = t * t * (1.6 - 0.6 * t);
      const xWorld = lerp(OP_BALL_X, OP_ROCK_X - 20, fly);
      const yWorld = lerp(OP_PALM_Y, GROUND - 40, fly);
      const size = lerp(0.5, 2.1, t);
      const ang = Math.atan2(GROUND - 40 - OP_PALM_Y, OP_ROCK_X - 20 - OP_BALL_X) / DEG;
      kit.front('p28StarTrail', xWorld - bx, yWorld - by, ang, size * 0.9, 0.9, 0.6 + 0.8 * t);
      kit.front('p28StarSphere', xWorld - bx, yWorld - by, ang, size, 1);
      kit.back('p01GroundGlow', xWorld - bx, GROUND - by, 0, 0.6 + size * 0.4, 0.8);
    }
    if (fire > 0.01) kit.front('p01Muzzle', OP_BALL_X, OP_PALM_Y, e / 4, 0.7 * fire, fire);

    // The hit: a white frame, then the dome of light swelling over the horizon.
    const white = bell(q, op(OP_HIT - 10), op(OP_HIT), op(OP_HIT + 40), op(OP_HIT + 70));
    if (white > 0.01) kit.front('veilWhite', OP_ROCK_X - bx, -20 - by, 0, 3, white);
    const dome = smoothstep(op(OP_HIT), op(OP_HIT + 160), q) * (1 - smoothstep(op(5_000), op(5_250), q));
    if (dome > 0.01) {
      const swell = 0.5 + 2.1 * smoothstep(op(OP_HIT), op(OP_HIT + 800), q) - 2 * smoothstep(op(4_500), op(5_250), q);
      kit.back('veilWhite', OP_ROCK_X - bx, -30 - by, 0, 2.2, 0.2 * dome);
      kit.front('p28StarDome', OP_ROCK_X - bx, GROUND - by, 0, swell * (1 + 0.02 * Math.sin(e / 30)), dome);
    }
    if (kit.once('hit', op(OP_HIT))) {
      kit.jolt(10);
      kit.shout('ズドォォン', OP_ROCK_X - bx - 60, -130, 6, 'fxCyan', 2.6, 1_600);
      for (let i = 0; i < 12; i++) {
        const side = kit.random() * 2 - 1;
        kit.spawn({ kind: 'p01Chunk', life: 2_600, x: OP_ROCK_X - bx + 20 * side, y: GROUND - 20 - 30 * kit.random() - by, vx: 260 * side, vy: -(220 + 260 * kit.random()), gravity: 560, floor: GROUND - by, bounce: 0.38, spin: 400 * kit.flip(), scale0: 1.4 + 1.2 * kit.random(), scale1: 1.2 });
      }
    }
    // The shockwave running back along the ground to it.
    if (q > op(OP_HIT + 150) && q < op(OP_WIND + 300)) {
      const t = (q - op(OP_HIT + 150)) / op(OP_WIND + 300 - OP_HIT - 150);
      const xWorld = lerp(OP_ROCK_X - 30, -60, t);
      kit.front('p28ShockFront', xWorld - bx, GROUND - by, 0, 1.2 - 0.3 * t, 1 - smoothstep(0.75, 1, t));
      if (kit.every(50)) kit.spawn({ kind: 'dust', life: 600, x: xWorld - bx + 6, y: GROUND - 3 - by, vx: -120, vy: -30, drag: 2, scale0: 1.6, scale1: 3 });
    }
    if (wind > 0.3 && kit.every(40)) {
      kit.spawn({ kind: 'p28Wind', life: 260, x: 30 - 50 * kit.random(), y: -36 + 60 * kit.random(), vx: -360, scale0: 1.1, scale1: 0.7 });
    }
    if (kit.once('wind', op(OP_WIND))) kit.shout('ゴォッ', -46, -60, -10, 'fxCyan', 2, 900);
    // Smoke rising off the crater.
    if (q > op(4_400) && q < op(OP_LOWER) && kit.every(160)) {
      kit.spawn({ kind: 'smokePuff', life: 1_500, x: OP_ROCK_X - bx - 30 + 60 * kit.random(), y: GROUND - 10 - by, vx: 6, vy: -40, wobble: 3, wobbleRate: 2, scale0: 1.2, scale1: 2.6 });
    }

    // The pebble: it falls out of the sky, bonks its head, bounces off and lies on the ground.
    const fallT = (q - op(OP_BONK - 590)) * OP_MS / 1_000;
    if (fallT > 0 && end < 0.5) {
      const tHead = Math.sqrt((2 * (-26 - OP_PEBBLE_Y)) / OP_PEBBLE_G);
      if (fallT < tHead) {
        kit.front('pebble', 2, OP_PEBBLE_Y + 0.5 * OP_PEBBLE_G * fallT * fallT, fallT * 300, 1.6);
      } else {
        const f = tossAt(fallT - tHead, OP_BOUNCE, OP_ROCKS);
        kit.front('pebble', 2 + f.x, f.y, 170 + f.rot, 1.6);
      }
    }
    if (kit.once('bonk', op(OP_BONK))) {
      kit.jolt(1.5);
      kit.shout('コツン', 18, -48, 10, 'fxWhite', 1, 900);
      kit.spawn({ kind: 'dizzyStar', life: 600, x: -6, y: -30, vx: -30, vy: -40, scale0: 0.8, scale1: 0.5, spin: 200 });
    }
    if (kit.once('sweat', op(OP_BONK + 300))) kit.sweat();

    return {
      mouth:
        bonk > 0.2
          ? [0.25, 0]
          : smirk > 0.1
            ? [0.1, 0.85, 1]
            : fire > 0.1
              ? [0.5 * fire, 0.1]
              : wind > 0.2
                ? [0.12, 0]
                : charge > 0.2 || lower > 0.1
                  ? [0, 0]
                  : null,
      head: null,
    };
  },
};


// ═════════════════════════════════════════════════════════════════════════
// The fingertip sun sphere.
// ═════════════════════════════════════════════════════════════════════════

const FS_MS = 8_500;
const fs = (ms: number): number => ms / FS_MS;
/** The finger up; the dot; the swelling; the flick; the sphere touching down; sunk; the eruption; the gloat. */
const FS_FINGER = 650;
const FS_DOT = 1_000;
const FS_SWELL = 1_300;
const FS_FULL = 4_300;
const FS_FLICK = 4_800;
const FS_LAND = 5_900;
const FS_SUNK = 6_350;
const FS_ERUPT = 6_450;
const FS_GLOAT = 7_350;
const FS_LAUGH = 7_700;
/** Where the finger is held, straight up over its head. */
const FS_HAND_X = 14;
const FS_HAND_Y = -36;
/** How far the fingertip is above the hand drawing's centre, at the scale it is drawn. */
const FS_TIP = 20;
/** The size the pointing hand is drawn at. */
const FS_HAND_SCALE = 1.8;
/** The sphere at its fullest, as a scale of the sun drawing (radius 30). */
const FS_FULL_SCALE = 3.5;
/** Where it comes down, far across the ground. */
const FS_LAND_X = 125;
/** The geysers bursting out of the split ground, and when each one goes. */
const FS_GEYSERS = [[-30, 0, 1, -6], [6, 70, 1.5, 3], [40, 30, 0.8, 8], [74, 150, 1.15, -4], [-62, 190, 0.6, -10], [104, 100, 0.7, 12]] as const;

const FS = { set: 0, hover: 0, finger: 0, dot: 0, swell: 0, hold: 0, flick: 0, drift: 0, sink: 0, glow: 0, erupt: 0, gloat: 0, laugh: 0, end: 0, red: 0 };
const FS_ARC = { x: 0, y: 0 };
function fsBeats(q: number): void {
  FS.set = smoothstep(fs(0), fs(500), q);
  FS.end = smoothstep(fs(8_100), fs(8_480), q);
  FS.hover = FS.set * (1 - FS.end);
  FS.finger = smoothstep(fs(FS_FINGER), fs(FS_FINGER + 250), q) * (1 - smoothstep(fs(FS_GLOAT - 200), fs(FS_GLOAT), q));
  FS.dot = smoothstep(fs(FS_DOT), fs(FS_DOT + 80), q);
  // It swells slowly at first, then terribly.
  const t = smoothstep(fs(FS_SWELL), fs(FS_FULL), q);
  FS.swell = t * (0.3 + 0.7 * t);
  FS.hold = bell(q, fs(FS_FULL - 100), fs(FS_FULL), fs(FS_FLICK - 40), fs(FS_FLICK));
  // The flick is lazy: a quarter of a second, and the finger tips forward.
  FS.flick = bell(q, fs(FS_FLICK - 60), fs(FS_FLICK + 120), fs(FS_LAND), fs(FS_LAND + 400));
  FS.drift = clamp((q - fs(FS_FLICK)) / fs(FS_LAND - FS_FLICK), 0, 1);
  FS.sink = smoothstep(fs(FS_LAND), fs(FS_SUNK), q);
  FS.glow = bell(q, fs(FS_LAND + 100), fs(FS_ERUPT), fs(7_000), fs(7_800));
  FS.erupt = bell(q, fs(FS_ERUPT - 10), fs(FS_ERUPT + 60), fs(7_100), fs(7_700));
  FS.gloat = smoothstep(fs(FS_GLOAT), fs(FS_GLOAT + 250), q) * (1 - FS.end);
  FS.laugh = bell(q, fs(FS_LAUGH), fs(FS_LAUGH + 120), fs(8_000), fs(8_150));
  FS.red = smoothstep(fs(FS_SWELL + 600), fs(FS_FULL), q) * (1 - smoothstep(fs(7_600), fs(8_400), q));
}

/** Where the sphere is (world units from its resting spot) and how big, for this moment. */
const FS_SUN = { x: 0, y: 0, s: 0 };
function fsSun(q: number, bodyX: number, bodyY: number): void {
  const s = lerp(0.12, FS_FULL_SCALE, FS.swell);
  // Held on the fingertip, sitting on it.
  const tipX = bodyX + FS_HAND_X;
  const tipY = bodyY + FS_HAND_Y - FS_TIP;
  const heldY = tipY - 30 * s * 0.96;
  if (q < fs(FS_FLICK)) {
    FS_SUN.x = tipX;
    FS_SUN.y = heldY;
    FS_SUN.s = s;
    return;
  }
  // Drifting lazily down and far forward, onto the ground, then sinking into it.
  const k = FS.drift;
  const ease = k * k * (3 - 2 * k);
  arcAt(ease, tipX, heldY, FS_LAND_X, GROUND - 30 * s * 0.96, 30, FS_ARC);
  // Sinking in: pressed flat into the ground, its foot never below it.
  const squash = 1 - 0.88 * FS.sink;
  FS_SUN.x = FS_ARC.x;
  FS_SUN.s = s * squash;
  FS_SUN.y = q < fs(FS_LAND) ? FS_ARC.y : GROUND - 30 * FS_SUN.s * 0.96;
}

/**
 * The fingertip sun sphere. It hovers, calm, a cruel smirk on its face and a
 * tail swishing behind it, and raises one index finger straight up. A tiny
 * red-orange dot appears at the fingertip and swells, slowly and then
 * terribly, into a small sun held high over that one finger, many times its
 * own size: a darker red rim, a white-yellow heart, heat shimmering round it.
 * The sky turns red, the ground glows, the wind pulls in toward it, and it
 * stays tiny underneath. A lazy flick of the finger and the sun drifts down
 * onto the ground far ahead and sinks into it; a red glow spreads under the
 * surface, and the ground splits in a vast eruption of lava light and rock.
 * It floats in the red light with its arms folded, very pleased, and laughs
 * a dainty laugh behind one hand.
 */
const fingertipSunSphere: SuperpowerDef = {
  title: 'Fingertip Sun Sphere',
  ms: FS_MS,
  pose(p, { q, e, k }) {
    fsBeats(q);
    const { hover, finger, swell, hold, flick, gloat, laugh, erupt } = FS;
    // Hovering, calm, bobbing gently.
    p.y -= (14 + 1.6 * Math.sin(e / 300)) * hover * k;
    // The cruel calm: eyes half shut, brows down, looking up at its work and then out at the target.
    blend(p, halfLid, 0.8 * hover * (1 - gloat) * k);
    p.slant -= 7 * hover * (1 - gloat) * k;
    p.gazeY = lerp(p.gazeY, -0.55, finger * (1 - FS.drift) * k);
    p.gazeX = lerp(p.gazeX, 0.25, finger * (1 - FS.drift) * k);
    p.gazeX = lerp(p.gazeX, 0.85, FS.drift * finger * k);
    p.gazeY = lerp(p.gazeY, 0.15, FS.drift * finger * k);
    // Leaning back a little under the weight of what it holds.
    p.rot -= 4 * swell * finger * k;
    p.x += 0.2 * Math.sin(e / 17) * hold * k;
    p.rot += 5 * flick * k;
    p.x -= 2 * erupt * k;
    // The gloat: eyes shut in delight, then the laugh.
    blend(p, happy, gloat * k);
    p.rot += 3 * Math.sin(e / 70) * laugh * k;
    p.y -= 1.2 * Math.abs(Math.sin(e / 70)) * laugh * k;
    p.blush *= 1 - hover * k;
  },
  stage(kit) {
    const { q, e } = kit;
    fsBeats(q);
    const { set, hover, finger, dot, swell, hold, flick, sink, glow, erupt, gloat, laugh, red } = FS;
    const bx = kit.body.x;
    const by = kit.body.y;
    const flick2 = Math.floor(e / 80) % 2 === 0;
    fsSun(q, bx, by);

    // The shots: medium on the smirk and the finger; pulling back and back as the sun grows; held wide,
    // drifting a little ahead, for where it comes down; a slow glide in to medium for the gloat.
    if (q < fs(FS_SWELL)) {
      kit.camera(1, 6);
    } else if (q < fs(FS_GLOAT - 300)) {
      const t = smoothstep(fs(FS_SWELL), fs(FS_FULL), q);
      kit.camera(Math.exp(lerp(0, Math.log(0.4), t)), lerp(6, 24, t) + 24 * smoothstep(fs(FS_FLICK), fs(FS_LAND), q));
    } else {
      const t = smoothstep(fs(FS_GLOAT - 300), fs(FS_GLOAT + 700), q);
      kit.camera(Math.exp(lerp(Math.log(0.4), Math.log(0.92), t)), lerp(48, 4, t));
    }
    kit.shake(1.4 * swell * (1 - FS.drift) + 0.8 * glow + 2 * erupt);

    // The sky turns red round it; the ground glows hot.
    if (red > 0.01) {
      kit.back('p28RedSky', FS_SUN.x - bx, -120 - by, 0, 2.2, 0.42 * red);
      kit.back('p28GroundHeat', FS_SUN.x - bx, GROUND - by, 0, 1.2 + 1.5 * swell, 0.9 * red);
      kit.tint('fxRed', 0.16 * red);
    }
    // The ground for the wide shots.
    const world = smoothstep(fs(FS_SWELL), fs(FS_SWELL + 400), q) * (1 - smoothstep(fs(FS_GLOAT), fs(FS_GLOAT + 300), q));
    if (world > 0.01) kit.back('p01Ground', -bx, GROUND - by, 0, 1, world);

    // The tail: rooted low behind it, swishing lazily, lagging every move.
    if (hover > 0.01) {
      const swish = 10 * Math.sin(e / 380) + 6 * flick + 14 * laugh * Math.sin(e / 90);
      kit.back('p28Tail', 14, 14, swish - 6 * gloat, 0.9 * hover + 0.1, hover);
    }

    // The hands: one finger raised straight up; the other hand easy at its side. A lazy flick.
    const lift = finger;
    let hx = lerp(24, FS_HAND_X, lift);
    let hy = lerp(12, FS_HAND_Y, lift);
    const tilt = 38 * flick;
    hx += 6 * flick;
    hy += 4 * flick;
    if (gloat > 0.5) {
      if (laugh > 0.3) {
        // A dainty laugh behind one hand, the other tucked under the elbow.
        kit.front('p28Palm', 13, 7, -40, 1.05);
        kit.hand(-12, 15);
      } else {
        kit.front('p28ArmsCrossed', 0, 12, -3, 1.05, smoothstep(0.5, 0.8, gloat));
      }
    } else if (lift > 0.05 && set > 0.5) {
      kit.front('fusePoint', hx, hy, tilt, FS_HAND_SCALE);
      kit.hand(-23, 13);
    } else {
      kit.hand(hx, hy);
      kit.hand(-24, 12);
    }

    // The dot at the fingertip, then the sun itself.
    const tipX = hx + Math.sin(tilt * DEG) * FS_TIP;
    const tipY = hy - Math.cos(tilt * DEG) * FS_TIP;
    if (dot > 0.01 && q < fs(FS_SWELL + 300)) {
      kit.front('p28Dot', tipX, tipY - 2, e / 10, 0.6 + 0.6 * dot, dot);
    }
    if (kit.once('dot', fs(FS_DOT))) kit.spawn({ kind: 'glint', life: 300, x: tipX, y: tipY - 2, scale0: 0.6, scale1: 1.4, spin: 90 });
    const sunOn = smoothstep(fs(FS_SWELL - 100), fs(FS_SWELL + 200), q) * (1 - smoothstep(fs(FS_SUNK - 80), fs(FS_SUNK), q));
    if (sunOn > 0.01) {
      const sx = FS_SUN.x - bx;
      const sy = FS_SUN.y - by;
      const s = FS_SUN.s * (1 + 0.025 * Math.sin(e / 60) + 0.04 * hold * Math.sin(e / 25));
      // Held, it sits on the fingertip: draw it from the fingertip up while it is held.
      kit.back('p28RedSky', sx, sy, 0, 0.35 * s, 0.6 * sunOn);
      kit.front(flick2 ? 'p28SunA' : 'p28SunB', sx, sy, sink > 0 ? 0 : e / 90, s, sunOn, 1 + 1.6 * sink);
      if (s > 0.5 && FS.drift < 0.85) kit.front(flick2 ? 'p28ShimmerA' : 'p28ShimmerB', sx, sy, -e / 60, s * (1 + 0.04 * Math.sin(e / 40)), 0.9 * sunOn);
      // The wind pulls in toward it: lines and dust sucked inward.
      if (swell > 0.3 && FS.drift < 0.5 && kit.every(55)) {
        const a = kit.random() * Math.PI * 2;
        const far = 30 * s + 50 + 40 * kit.random();
        const deg = (a * 180) / Math.PI;
        kit.spawn({ kind: 'p28Wind', life: 380, x: sx + far * Math.cos(a), y: sy + far * Math.sin(a), vx: -150 * Math.cos(a), vy: -150 * Math.sin(a), rot0: deg, scale0: 1.2, scale1: 0.6 });
        if (kit.random() < 0.4) {
          const side = kit.flip();
          kit.spawn({ kind: 'dust', life: 900, x: sx + side * (60 + 80 * kit.random()), y: GROUND - 3 - by, vx: -side * 70, vy: -40, scale0: 1.4, scale1: 2.4 });
        }
      }
    }
    if (kit.once('rumble', fs(2_500))) kit.shout('ゴゴゴゴ', -70, -60, -8, 'fxRed', 1.3, 1_600);
    if (kit.once('flick', fs(FS_FLICK + 60))) kit.shout('ピッ', hx + 14, hy - 10, 8, 'fxRed', 1, 700);

    // Where it lands: sinks in, and the red glow spreads under the ground.
    if (glow > 0.01) {
      const spread = smoothstep(fs(FS_LAND), fs(FS_ERUPT + 300), q);
      kit.back('p28LavaCracks', FS_LAND_X - bx, GROUND - by, 0, 1, glow, 0.3 + 1.9 * spread);
      kit.back('p28GroundHeat', FS_LAND_X - bx, GROUND - by, 0, 1 + 2 * spread, glow);
    }
    if (sink > 0.01 && sink < 0.99 && kit.every(70)) {
      kit.spawn({ kind: 'p28Lava', life: 900, x: FS_LAND_X - bx - 30 + 60 * kit.random(), y: GROUND - 4 - by, vx: 60 * kit.flip(), vy: -120 - 60 * kit.random(), gravity: 500, floor: GROUND - by, bounce: 0.3, scale0: 0.8, scale1: 0.8 });
    }
    if (kit.once('land', fs(FS_LAND))) {
      kit.jolt(5);
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'dust', life: 900, x: FS_LAND_X - bx + side * 40, y: GROUND - 4 - by, vx: side * (120 + 160 * kit.random()), vy: -30 - 40 * kit.random(), drag: 2.5, scale0: 2, scale1: 4 });
      }
    }

    // The eruption: the ground splits; lava light bulges up; geysers; rock thrown and falling.
    kit.flash(bell(q, fs(FS_ERUPT - 10), fs(FS_ERUPT), fs(FS_ERUPT + 30), fs(FS_ERUPT + 70)));
    if (erupt > 0.01) {
      const rise = smoothstep(fs(FS_ERUPT), fs(FS_ERUPT + 400), q);
      kit.back('p28Bulge', FS_LAND_X - bx, GROUND - by, 0, (0.8 + 2.4 * rise) * (1 + 0.03 * Math.sin(e / 30)), erupt);
      kit.back('p28RedSky', FS_LAND_X - bx, -40 - by, 0, 1.2 + rise, 0.7 * erupt);
      for (const [dx, delay, size, lean] of FS_GEYSERS) {
        const g = bell(q, fs(FS_ERUPT + delay), fs(FS_ERUPT + delay + 120), fs(6_950 + delay), fs(7_400 + delay));
        if (g > 0.01) kit.front(flick2 ? 'p28GeyserA' : 'p28GeyserB', FS_LAND_X + dx - bx, GROUND - by, lean, size * (1 + 1.8 * g), Math.min(1, g * 1.5), 1);
      }
    }
    if (kit.once('erupt', fs(FS_ERUPT))) {
      kit.jolt(10);
      kit.shout('ドゴォォン!!', FS_LAND_X - bx - 70, -150, 6, 'fxRed', 2.8, 1_000);
      for (let i = 0; i < 14; i++) {
        const side = kit.random() * 2 - 1;
        kit.spawn({ kind: i % 3 === 0 ? 'p01Chunk' : 'p28Lava', life: 1_500, x: FS_LAND_X - bx + 60 * side, y: GROUND - 10 - by, vx: 30 + 130 * side, vy: -(260 + 260 * kit.random()), gravity: 560, floor: GROUND - by, bounce: 0.3, spin: 360 * kit.flip(), scale0: 1.6 + 1.2 * kit.random(), scale1: 1.4 });
      }
    }
    if (erupt > 0.3 && q < fs(7_000) && kit.every(120)) {
      kit.spawn({ kind: 'p28Lava', life: 1_100, x: FS_LAND_X - bx - 70 + 140 * kit.random(), y: GROUND - 20 - by, vx: 20 + 80 * kit.flip(), vy: -(220 + 160 * kit.random()), gravity: 560, floor: GROUND - by, bounce: 0.3, spin: 300, scale0: 1.3, scale1: 1.2 });
    }

    // The gloat in the red light: a laugh.
    if (kit.once('laugh', fs(FS_LAUGH + 60))) kit.shout('ホーッホッホ', -64, -52, -8, 'fxPink', 1.1, 1_200);

    return {
      mouth:
        laugh > 0.2
          ? [0.35 + 0.15 * Math.sin(e / 70), 0.7]
          : gloat > 0.2
            ? [0.06, 0.9, 0.6]
            : hold > 0.2
              ? [0.1, 0.9, 1]
              : hover > 0.2
                ? [0.04, 0.7, 1]
                : null,
      head: null,
    };
  },
};


// ═════════════════════════════════════════════════════════════════════════
// The guiding spirit wave.
// ═════════════════════════════════════════════════════════════════════════

const GW_MS = 8_500;
const gw = (ms: number): number => ms / GW_MS;
/** The hand drawn back; the ghost appearing; its hand on the shoulder; the release; the beams meeting. */
const GW_DRAW = 900;
const GW_GHOST = 1_400;
const GW_TOUCH = 1_900;
const GW_FIRE = 2_750;
const GW_MEET = 3_050;
/** The ghost's hand comes forward beside its own; the surge; the beam thinning; the nod; to its knees. */
const GW_GUIDE = 3_900;
const GW_SURGE = 4_800;
const GW_THIN = 6_000;
const GW_GONE = 6_400;
const GW_NOD = 6_550;
const GW_KNEEL = 7_250;
/** The cupped hand at the back hip; the palm thrust forward; the limp hand hanging in front. */
const GW_HIP_X = -31;
const GW_HIP_Y = 8;
const GW_AIM_X = 34;
const GW_AIM_Y = -2;
/** Where the two beams meet, and how far the dark-green one drives the ball back. */
const GW_CLASH_X = 128;
const GW_LOST_X = 74;
/** The ghost: behind it and above, a bigger copy of itself. */
const GW_GHOST_X = -28;
const GW_GHOST_Y = -34;
const GW_GHOST_SCALE = 1.75;

const GW = { set: 0, battered: 0, draw: 0, charge: 0, grow: 0, ghost: 0, touch: 0, thrust: 0, fire: 0, strain: 0, push: 0, guide: 0, surge: 0, run: 0, thin: 0, nod: 0, kneel: 0, end: 0, recoil: 0 };
function gwBeats(q: number): void {
  GW.set = smoothstep(gw(0), gw(400), q);
  GW.end = smoothstep(gw(8_100), gw(8_480), q);
  GW.battered = GW.set * (1 - smoothstep(gw(GW_KNEEL), gw(GW_KNEEL + 300), q));
  GW.draw = smoothstep(gw(GW_DRAW), gw(GW_DRAW + 350), q);
  GW.charge = bell(q, gw(GW_DRAW + 200), gw(GW_DRAW + 500), gw(GW_FIRE - 30), gw(GW_FIRE + 30));
  GW.grow = smoothstep(gw(GW_DRAW + 300), gw(GW_FIRE), q);
  GW.ghost = smoothstep(gw(GW_GHOST), gw(GW_GHOST + 600), q) * (1 - smoothstep(gw(GW_NOD + 350), gw(GW_NOD + 700), q));
  GW.touch = smoothstep(gw(GW_TOUCH), gw(GW_TOUCH + 400), q);
  // The thrust: a tenth of a second from hip to target.
  GW.thrust = smoothstep(gw(GW_FIRE - 20), gw(GW_FIRE + 90), q) * (1 - smoothstep(gw(GW_GONE), gw(GW_GONE + 400), q));
  GW.fire = bell(q, gw(GW_FIRE - 10), gw(GW_FIRE + 20), gw(GW_THIN), gw(GW_GONE));
  GW.strain = bell(q, gw(GW_MEET), gw(GW_MEET + 200), gw(GW_SURGE - 60), gw(GW_SURGE + 200));
  GW.push = smoothstep(gw(GW_MEET + 300), gw(GW_SURGE - 100), q);
  GW.guide = smoothstep(gw(GW_GUIDE), gw(GW_GUIDE + 500), q) * (1 - smoothstep(gw(GW_THIN), gw(GW_GONE), q));
  GW.surge = bell(q, gw(GW_SURGE - 20), gw(GW_SURGE + 40), gw(GW_THIN), gw(GW_GONE));
  GW.run = smoothstep(gw(GW_SURGE), gw(GW_SURGE + 450), q);
  GW.thin = smoothstep(gw(GW_THIN), gw(GW_GONE), q);
  GW.nod = bell(q, gw(GW_NOD), gw(GW_NOD + 150), gw(GW_NOD + 300), gw(GW_NOD + 450));
  GW.kneel = smoothstep(gw(GW_KNEEL), gw(GW_KNEEL + 350), q) * (1 - GW.end);
  const since = (q - gw(GW_SURGE)) * GW_MS / 1_000;
  GW.recoil = since > 0 ? springAt(since, 2, 4) : 0;
}

/**
 * The guiding spirit wave. It stands battered, steam coming off it, with only
 * one good hand: the other hangs limp. Its aura burns gold and small blue-white
 * lightning crackles in it. It draws the one hand back to its hip, cupped, and
 * a ball of blue light gathers there; behind it a large, faint, golden ghost of
 * a bigger copy of itself appears, haloed, and lays a hand on its shoulder. It
 * fires one-handed: a blue beam, white at the core, straight ahead, and a
 * dark-green beam comes in to meet it. The green one drives the ball of light
 * back; it strains; the ghost's hand comes forward beside its own, and with
 * a scream the blue beam surges, swallows the green one and blasts away to the
 * horizon. The ghost nods and fades. It drops to its knees, worn out, with a
 * small smile and one tear.
 */
const guidingSpiritWave: SuperpowerDef = {
  title: 'Guiding Spirit Wave',
  costume: { head: 'headband', body: 'martialGi' },
  ms: GW_MS,
  pose(p, { q, e, k }) {
    gwBeats(q);
    const { set, battered, draw, charge, grow, ghost, thrust, fire, strain, push, surge, thin, nod, kneel, end, recoil } = GW;
    const on = set * (1 - end);
    // Battered: a little hunched, breathing hard, eyes set but hurting.
    p.pear += 0.08 * battered * k;
    p.y += (1.2 + 0.8 * Math.sin(e / 160)) * battered * (1 - fire) * k;
    blend(p, fierce, 0.7 * battered * (1 - strain) * (1 - kneel) * k);
    p.slant += 4 * battered * (1 - fire) * k;
    p.gazeX = lerp(p.gazeX, 0.8, on * (1 - kneel) * k);
    // Wound back toward the hip while it charges.
    p.rot -= 7 * draw * charge * (1 - thrust) * k;
    p.x -= 3 * draw * charge * (1 - thrust) * k;
    p.x += 0.4 * Math.sin(e / 21) * grow * charge * k;
    // The ghost touches it: it looks up and back, just for a moment.
    const feel = bell(q, gw(GW_TOUCH), gw(GW_TOUCH + 200), gw(GW_TOUCH + 500), gw(GW_TOUCH + 750));
    p.gazeX = lerp(p.gazeX, -0.5, feel * k);
    p.gazeY = lerp(p.gazeY, -0.45, feel * k);
    blend(p, wide, 0.5 * feel * k);
    // Firing, losing ground, straining.
    p.rot += 8 * fire * k;
    blend(p, squeeze, strain * k);
    p.x -= (2 + 7 * push) * strain * k;
    p.x += (0.6 + 1.2 * push) * Math.sin(e / 13) * strain * k;
    p.pear += 0.1 * strain * k;
    // The surge: eyes wide, shoved back by its own beam, roaring.
    blend(p, wide, surge * (1 - thin) * k);
    p.x -= 6 * recoil * surge * k;
    p.x += 1 * Math.sin(e / 12) * surge * (1 - thin) * k;
    p.stretch += 0.05 * surge * (1 - thin) * k;
    // Watching the ghost nod.
    p.gazeX = lerp(p.gazeX, -0.6, ghost * (1 - fire) * smoothstep(gw(GW_GONE), gw(GW_NOD), q) * k);
    p.gazeY = lerp(p.gazeY, -0.5, ghost * (1 - fire) * smoothstep(gw(GW_GONE), gw(GW_NOD), q) * k);
    blend(p, happy, 0.3 * nod * k);
    // To its knees: sunk low, squashed, eyes closed in a small, tired smile.
    p.y += 5 * kneel * k;
    p.stretch -= 0.14 * kneel * k;
    p.pear += 0.12 * kneel * k;
    p.rot += 4 * kneel * k;
    blend(p, happy, 0.85 * kneel * k);
    p.gazeY = lerp(p.gazeY, 0.3, kneel * k);
    p.blush *= 1 - (battered - kneel * 0.5) * k;
  },
  stage(kit) {
    const { q, e } = kit;
    gwBeats(q);
    const { set, battered, draw, charge, grow, ghost, touch, thrust, fire, strain, push, guide, surge, run, thin, nod, kneel, end } = GW;
    const bx = kit.body.x;
    const by = kit.body.y;
    const flick = Math.floor(e / 50) % 2 === 0;
    const flick2 = Math.floor(e / 70) % 2 === 0;

    // The shots: close on it, battered; pushing in as it charges and the ghost comes; a hard cut
    // behind the firing flash to wide for the struggle, easing in as it loses ground; easing back out
    // for the surge; a slow glide in on it at the end.
    if (q < gw(GW_FIRE)) {
      kit.camera(lerp(1.2, 1.4, smoothstep(gw(GW_DRAW), gw(GW_FIRE), q)), -8);
    } else if (q < gw(GW_GONE + 100)) {
      const closer = smoothstep(gw(GW_MEET), gw(GW_SURGE), q);
      const out = smoothstep(gw(GW_SURGE - 100), gw(GW_SURGE + 400), q);
      kit.camera(lerp(lerp(0.5, 0.62, closer), 0.5, out), lerp(lerp(48, 34, closer), 44, out));
    } else {
      const t = smoothstep(gw(GW_GONE + 100), gw(GW_GONE + 800), q);
      kit.camera(Math.exp(lerp(Math.log(0.5), Math.log(1.05), t)), lerp(44, -4, t));
    }
    if (kit.once('cutWide', gw(GW_FIRE))) kit.cut();
    kit.shake(0.6 * grow * charge + (0.6 + push) * strain + 2 * surge * (1 - thin));

    // The aura: gold, with blue-white lightning crackling in it, until it kneels.
    const auraOn = set * (1 - smoothstep(gw(GW_KNEEL - 200), gw(GW_KNEEL + 200), q));
    if (auraOn > 0.01) {
      kit.back(flick2 ? 'p28SparkAuraA' : 'p28SparkAuraB', 0, -2, 0, 0.92 + 0.12 * grow + 0.25 * surge * (1 - thin) + 0.03 * Math.sin(e / 60), 0.85 * auraOn, flick2 ? 1 : -1);
      kit.tint('fxGold', 0.12 * auraOn);
      if (kit.every(150)) {
        kit.spawn({ kind: kit.random() < 0.5 ? 'p28ArcA' : 'p28ArcB', life: 110, x: -22 + 44 * kit.random(), y: -24 + 40 * kit.random(), scale0: 1, scale1: 1.3, rot0: 360 * kit.random() });
      }
    }
    // Battle scuffs and steam: no blood, just wear.
    const worn = set * (1 - end);
    if (worn > 0.01) {
      kit.front('p28Scuffs', 0, 0, 0, 1, worn);
      if (battered > 0.5 && fire < 0.5 && q < gw(GW_GONE) && kit.every(300)) {
        kit.spawn({ kind: 'steamPuff', life: 1_000, x: -16 + 32 * kit.random(), y: -20, vx: 4 * kit.flip(), vy: -20, wobble: 2, wobbleRate: 2, scale0: 0.4, scale1: 0.9 });
      }
    }

    // The ghost: a big, faint, golden copy of itself behind it, haloed; it lays a hand on its
    // shoulder, then brings the hand forward beside its own for the surge, nods, and fades.
    if (ghost > 0.01) {
      const lean = 6 * guide;
      const gx = GW_GHOST_X + lean;
      const gy = GW_GHOST_Y + 4 * nod + 1.2 * Math.sin(e / 400);
      const gs = GW_GHOST_SCALE * (0.9 + 0.1 * ghost) * (1 - 0.35 * smoothstep(gw(GW_NOD + 350), gw(GW_NOD + 700), q));
      kit.back('haloGold', gx, gy, 0, 0.75 * gs, 0.35 * ghost);
      kit.back(nod > 0.3 ? 'p28GhostShut' : 'p28Ghost', gx, gy, 4 * guide + 6 * nod, gs, (0.55 + 0.25 * surge) * ghost);
      kit.back('p28Halo', gx + 2, gy - 30 * gs - 4, 0, gs * 0.9, ghost);
      // Its hand: on the shoulder, then forward beside its own.
      const hx = lerp(lerp(GW_GHOST_X + 18, -12, touch), GW_AIM_X + 2, guide);
      const hy = lerp(lerp(GW_GHOST_Y + 22, -22, touch), GW_AIM_Y - 9, guide);
      kit.front('p28GhostHand', hx, hy, 0, 1.3 + 0.2 * surge, ghost * Math.max(touch, guide) * (1 - nod * 0.5));
    }

    // The hands: the good one drawn back to the hip and cupped, then thrust forward; the other
    // hanging limp in front of it, swinging a little.
    const limpX = 18 + 1.5 * Math.sin(e / 260);
    const limpY = 21 + 0.8 * Math.sin(e / 190);
    const kx = lerp(GW_HIP_X, GW_AIM_X, thrust);
    const ky = lerp(GW_HIP_Y, GW_AIM_Y, thrust) - 6 * Math.sin(Math.PI * thrust);
    if (kneel > 0.3) {
      // Both hands pressed flat on the ground either side of it, fingers spread, holding it up.
      kit.front('p28Palm', -24, 22, -100, 1.05);
      kit.front('p28Palm', 24, 22, 100, 1.05, 1, -1);
    } else {
      kit.hand(limpX, limpY);
      if (q > gw(GW_GONE + 100)) {
        // Spent: the good hand drops back to its side.
        const drop = smoothstep(gw(GW_GONE + 100), gw(GW_GONE + 400), q);
        kit.hand(lerp(GW_AIM_X - 6, -23, drop), lerp(GW_AIM_Y + 4, 14, drop));
      } else if (draw < 0.05) {
        kit.hand(-24, 12);
      } else if (thrust < 0.5) {
        const hx = lerp(-24, kx, draw);
        const hy = lerp(12, ky, draw);
        const ball = charge * smoothstep(gw(GW_DRAW + 300), gw(GW_DRAW + 600), q);
        if (ball > 0.01) {
          const size = (0.3 + 0.7 * grow) * (0.95 + 0.05 * Math.sin(e / 21));
          kit.back('p01HipLight', hx, hy, 0, 0.5 + 0.6 * grow, 0.9 * ball);
          kit.front(flick ? 'p01BallA' : 'p01BallB', hx + 1, hy + 2, 0, size, ball);
          kit.tint('fxCyan', (0.04 + 0.06 * grow) * ball);
        }
        kit.front('cuppedClaw', hx, hy - 4 - 6 * grow, 8, 1.2);
      } else {
        kit.front('p28Palm', kx, ky, 90 - 6 * strain, 1.25);
      }
    }
    if (charge > 0.5 && thrust < 0.1 && kit.every(80)) {
      const a = kit.random() * Math.PI * 2;
      const far = 26 + 12 * kit.random();
      kit.spawn({ kind: 'p01Speck', life: 320, x: kx + far * Math.cos(a), y: ky + far * Math.sin(a), vx: -far * 3 * Math.cos(a), vy: -far * 3 * Math.sin(a), scale0: 0.6, scale1: 0.2 });
    }

    // The release.
    kit.flash(bell(q, gw(GW_FIRE - 10), gw(GW_FIRE), gw(GW_FIRE + 30), gw(GW_FIRE + 60)));
    if (kit.once('fire', gw(GW_FIRE))) {
      kit.jolt(5);
      kit.shout('はあっ!', -10, -66, -6, 'fxCyan', 1.8, 1_200);
    }
    // The beams. The clash sways, is driven back, then the blue surges through and runs on.
    const fromX = GW_AIM_X + 5;
    const fromY = GW_AIM_Y;
    const sway = 10 * Math.sin(e / 230) + 4 * Math.sin(e / 90);
    const cxWorld = lerp(lerp(GW_CLASH_X, GW_LOST_X, push * push) + sway * (1 - push * 0.5), GW_LOST_X + 1_800, run * run);
    const clashOn = q >= gw(GW_MEET) && run < 0.35;
    if (fire > 0.01) {
      const travel = smoothstep(gw(GW_FIRE), gw(GW_MEET), q);
      const headWorld = q < gw(GW_MEET) ? lerp(fromX + bx + 6, GW_CLASH_X, travel) : cxWorld;
      const len = Math.max(0, headWorld - bx - fromX);
      const thick = (1.7 + 0.08 * Math.sin(e / 21) + 1.9 * surge) * (1 - 0.85 * thin) * smoothstep(gw(GW_FIRE - 10), gw(GW_FIRE + 50), q);
      drawBeam(kit, 'p28BlueBeamA', 'p28BlueBeamB', fromX, fromY, 0, len, thick, flick);
      kit.front('p28BlueMuzzle', fromX, fromY, e / 4, thick * 0.9, 1);
      if (!clashOn && len < 1_500) kit.front('p28BlueHead', fromX + len, fromY, 0, thick * 0.8, 1);
      if (surge > 0.01) kit.back('p01GroundGlow', fromX + 160, GROUND - by, 0, 1, surge * (1 - thin), 4);
    }
    // The dark-green beam from the right, swallowed when the blue surges.
    if (q >= gw(GW_FIRE + 40) && run < 0.6) {
      const come = smoothstep(gw(GW_FIRE + 40), gw(GW_MEET), q);
      const headWorld = q < gw(GW_MEET) ? lerp(GW_CLASH_X + 300, GW_CLASH_X, come) : cxWorld;
      const thick = (1.8 + 0.08 * Math.sin(e / 19) + 0.3 * push) * (1 - smoothstep(0.2, 0.6, run));
      drawBeam(kit, 'p28GreenBeamA', 'p28GreenBeamB', headWorld - bx, fromY, 0, 1_200, thick, !flick);
      if (q < gw(GW_MEET)) kit.front('p28GreenHeadIn', headWorld - bx, fromY, 180, thick * 0.8, 1);
    }
    if (clashOn) {
      const cx = cxWorld - bx;
      kit.front(flick ? 'p28ClashBGA' : 'p28ClashBGB', cx, fromY, 6 * Math.sin(e / 50), (1.4 + 0.14 * Math.sin(e / 45) + 0.3 * push) * (1 - run), 1);
      kit.back('veilWhite', cx, fromY, 0, 0.8, 0.35);
      if (kit.every(70)) {
        const a = Math.PI * 2 * kit.random();
        kit.spawn({ kind: 'p01Spark', life: 340, x: cx, y: fromY, vx: 220 * Math.cos(a), vy: 220 * Math.sin(a), drag: 4, scale0: 1.2, scale1: 0.4, rot0: (a * 180) / Math.PI });
      }
      if (kit.every(120)) kit.spawn({ kind: 'dust', life: 600, x: -16, y: GROUND - 3 - by, vx: -70, vy: -20, drag: 2, scale0: 1.4, scale1: 2.4 });
    }
    if (kit.once('meet', gw(GW_MEET))) {
      kit.jolt(6);
      kit.spawn({ kind: 'shockRing', life: 500, x: GW_CLASH_X - bx, y: fromY, scale0: 0.6, scale1: 2.6 });
    }
    if (kit.once('grit', gw(3_400))) kit.shout('ぐっ…', -54, -52, -6, 'fxCyan', 1.1, 1_200);
    if (kit.once('sweat', gw(3_700))) kit.sweat();
    // Braced feet through the struggle.
    const feet = bell(q, gw(GW_FIRE - 20), gw(GW_FIRE + 40), gw(GW_THIN), gw(GW_GONE));
    if (feet > 0.01) {
      kit.front('foot', -22, GROUND - by + 0.5, -16, 1, feet);
      kit.front('foot', 18, GROUND - by + 0.5, 4, 1, feet);
    }

    // The surge: a flash, the scream, the wind of it, and the green swallowed.
    kit.flash(bell(q, gw(GW_SURGE - 10), gw(GW_SURGE), gw(GW_SURGE + 30), gw(GW_SURGE + 70)));
    if (kit.once('surge', gw(GW_SURGE))) {
      kit.jolt(9);
      kit.shout('うああああっ!!', -30, -110, -6, 'fxCyan', 2.6, 1_800);
      kit.spawn({ kind: 'shockRing', life: 600, x: GW_LOST_X - bx, y: fromY, scale0: 0.8, scale1: 4 });
      for (let i = 0; i < 8; i++) {
        kit.spawn({ kind: 'pebble', life: 2_000, x: -26 + 30 * kit.random(), y: GROUND - 3 - by, vx: -80 - 140 * kit.random(), vy: -120 - 140 * kit.random(), gravity: 520, floor: GROUND - by, bounce: 0.4, spin: -300, scale0: 1.2, scale1: 1 });
      }
    }
    if (surge > 0.5 && thin < 0.5 && kit.every(35)) {
      kit.spawn({ kind: 'p28Wind', life: 260, x: 10 - 50 * kit.random(), y: -40 + 64 * kit.random(), vx: -420, scale0: 1.2, scale1: 0.8 });
    }

    // Afterwards: one tear.
    if (kit.once('tear', gw(GW_KNEEL + 500))) kit.tear();

    return {
      mouth:
        surge > 0.05 && thin < 0.6
          ? [1, 0.2]
          : fire > 0.05 && q < gw(GW_MEET)
            ? [0.7, 0.2]
            : strain > 0.1
              ? [0.2, 0.8]
              : kneel > 0.2
                ? [0.03, 0.45]
                : nod > 0.1 || (ghost > 0.5 && fire < 0.1 && q > gw(GW_GONE))
                  ? [0.04, 0.3]
                  : charge > 0.2
                    ? [0.12, 0.5]
                    : battered > 0.2
                      ? [0.18 + 0.06 * Math.sin(e / 160), 0]
                      : null,
      head: null,
    };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { spreadArmsFlash, purpleWaveCannon, openPalmStarBlast, fingertipSunSphere, guidingSpiritWave };
