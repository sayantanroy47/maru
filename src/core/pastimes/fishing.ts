/**
 * The built-in pastime `fishing`, written against the kit (`../pastime-kit.ts`).
 *
 * A rod over a little pond just past the ledge. It casts, waits, and then:
 * a fine big fish after a proper fight; a fierce fight that lands a tiddler;
 * a heavy, steady haul that brings up an old boot; a tug of war that snaps
 * the line and sits it down hard; or nothing at all, while a fish leaps
 * behind its sleeping back.
 */
import { asleep, blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type PastimeDef, type PastimeStage, type StageKit } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';
import { groundX, groundY, HUSH, pointOn, PT, pulse, say, snooze, span, sparkle, startle } from './stage-helpers';

/** Water thrown up in drops. */
function splash(kit: StageKit, x: number, y: number, count: number, up = 30): void {
  for (let i = 0; i < count; i++) {
    kit.spawn({ kind: 'drop', life: 560, x, y, vx: (i - (count - 1) / 2) * 13, vy: -up - 12 * kit.random(), gravity: 150, scale0: 0.6, scale1: 0.5 });
  }
}

/** A ring spreading on the water. */
const ripple = (kit: StageKit, x: number, y: number): void =>
  kit.spawn({ kind: 'wavelet', life: 950, x, y, scale0: 0.4, scale1: 1.7 });

const GRIP_X = 21;

const GRIP_Y = 10;

const FLOAT_X = 44;

const FLOAT_Y = 25.4;

const POND_X = 42;

const POND_Y = 27.6;

const ROD_REST = -58;

export const fishingPastime: PastimeDef = {
  ms: 10_400,
  versions: [
    { name: 'bigCatch', feelings: ['proud', 'excited', 'joy'], weight: 2 },
    { name: 'tiddler', feelings: ['laugh', 'confused', 'embarrassed'] },
    { name: 'boot', feelings: ['disgust', 'confused', 'sad'] },
    { name: 'snapped', feelings: ['angry', 'shock', 'sad', 'sulk'] },
    { name: 'nothing', feelings: ['bored', 'sleepy', 'sulk'] },
  ],
  leans: { morning: 2, day: 1.4, night: 0.3, glum: 1.3, stressed: 1.6, tired: 1.2 },

  pose(p, { q, e, v, k }) {
    // Casting: back over its shoulder, and out.
    const back = bell(q, 0.01, 0.04, 0.05, 0.075) * k;
    p.rot -= 7 * back;
    p.rot += 5 * bell(q, 0.075, 0.09, 0.1, 0.14) * k;
    // Then eyes on the float.
    const watch = bell(q, 0.1, 0.16, 0.92, 0.98) * k;
    p.gazeX = lerp(p.gazeX, 0.55, watch);
    p.gazeY = lerp(p.gazeY, 0.5, watch);

    switch (v) {
      case 'bigCatch': {
        blend(p, halfLid, 0.3 * bell(q, 0.14, 0.18, 0.26, 0.3) * k);
        const nibble = Math.max(bell(q, 0.3, 0.31, 0.33, 0.35), bell(q, 0.36, 0.37, 0.39, 0.41)) * k;
        blend(p, wide, 0.7 * nibble);
        p.y -= 1.5 * nibble;
        const fight = bell(q, 0.42, 0.44, 0.69, 0.71) * k;
        blend(p, fierce, 0.95 * fight);
        p.rot -= (10 + 3 * Math.sin(e / 90)) * fight;
        p.x -= (2 + Math.sin(e / 50)) * fight;
        p.stretch -= 0.04 * fight;
        p.blush = Math.max(p.blush, 0.4 * fight);
        const heave = bell(q, 0.7, 0.71, 0.74, 0.78) * k;
        blend(p, squeeze, heave);
        p.rot -= 18 * heave;
        p.y -= 4 * heave;
        const joy = smoothstep(0.8, 0.85, q) * k;
        p.gazeX = lerp(p.gazeX, 0.6, joy);
        p.gazeY = lerp(p.gazeY, -0.7, joy);
        blend(p, happy, joy);
        p.y -= 4 * Math.abs(Math.sin(e / 140)) * joy;
        p.blush = Math.max(p.blush, 0.7 * joy);
        break;
      }
      case 'tiddler': {
        const bite = bell(q, 0.16, 0.165, 0.2, 0.22) * k;
        blend(p, wide, bite);
        p.y -= 3 * bite;
        // Everything it has got, for this.
        const fight = bell(q, 0.19, 0.22, 0.45, 0.47) * k;
        blend(p, fierce, fight);
        p.rot -= (12 + 3 * Math.sin(e / 40)) * fight;
        p.x -= (2.5 + 1.2 * Math.sin(e / 33)) * fight;
        p.stretch -= 0.06 * fight;
        p.blush = Math.max(p.blush, 0.5 * fight);
        const heave = bell(q, 0.46, 0.47, 0.5, 0.54) * k;
        blend(p, squeeze, heave);
        p.rot -= 22 * heave;
        p.y -= 6 * heave;
        // A long flat look at what it caught.
        const stare = bell(q, 0.56, 0.6, 0.8, 0.84) * k;
        p.gazeX = lerp(p.gazeX, 0.55, stare);
        p.gazeY = lerp(p.gazeY, -0.55, stare);
        blend(p, halfLid, stare);
        p.lid = Math.max(p.lid, 0.55 * stare);
        p.x += 2 * stare;
        const bye = bell(q, 0.84, 0.87, 0.96, 1) * k;
        blend(p, happy, 0.7 * bye);
        p.blush = Math.max(p.blush, 0.6 * bye);
        break;
      }
      case 'boot': {
        const waiting = bell(q, 0.14, 0.2, 0.36, 0.4) * k;
        blend(p, halfLid, 0.4 * waiting);
        p.rot += 3 * Math.sin(e / 500) * waiting;
        const huh = bell(q, 0.41, 0.43, 0.47, 0.5) * k;
        p.slant += 8 * huh;
        // A slow, heavy, patient haul.
        const pull = bell(q, 0.46, 0.5, 0.66, 0.68) * k;
        blend(p, fierce, 0.6 * pull);
        p.rot -= 8 * pull;
        p.x -= 1.5 * pull;
        const hope = bell(q, 0.68, 0.7, 0.74, 0.76) * k;
        blend(p, wide, 0.5 * hope);
        p.y -= 2 * hope;
        const look = smoothstep(0.72, 0.76, q) * k;
        p.gazeX = lerp(p.gazeX, 0.6, look);
        p.gazeY = lerp(p.gazeY, -0.45, look);
        blend(p, halfLid, 0.8 * bell(q, 0.74, 0.76, 0.8, 0.82) * k);
        const yuck = smoothstep(0.8, 0.85, q) * k;
        blend(p, squeeze, 0.8 * yuck);
        p.slant += 10 * yuck;
        p.rot -= 9 * yuck;
        p.x -= 2 * yuck;
        p.pear += 0.1 * yuck;
        break;
      }
      case 'snapped': {
        const strike = bell(q, 0.24, 0.245, 0.27, 0.3) * k;
        blend(p, wide, strike);
        p.y -= 3 * strike;
        // Dragged toward the water, then digging in.
        const tug = bell(q, 0.26, 0.3, 0.65, 0.66) * k;
        const dragged = smoothstep(0.3, 0.48, q) - 0.7 * smoothstep(0.5, 0.58, q);
        blend(p, fierce, tug);
        p.x += (2 + 4 * dragged + 1.2 * Math.sin(e / 45)) * tug;
        p.rot += (8 * dragged - 6 * (1 - dragged)) * tug;
        p.stretch -= 0.05 * tug;
        p.blush = Math.max(p.blush, 0.5 * tug);
        // Snap: thrown back on its bottom.
        const snap = bell(q, 0.66, 0.665, 0.72, 0.78) * k;
        blend(p, wide, snap);
        p.rot -= 26 * snap;
        p.x -= 6 * snap;
        p.y -= 6 * bell(q, 0.66, 0.665, 0.68, 0.72) * k;
        const stunned = bell(q, 0.76, 0.8, 0.95, 1) * k;
        blend(p, wide, 0.6 * stunned * (1 - smoothstep(0.84, 0.9, q)));
        blend(p, sad, 0.7 * stunned * smoothstep(0.84, 0.9, q));
        p.gazeX = lerp(p.gazeX, 0.5, stunned);
        p.gazeY = lerp(p.gazeY, -0.5, stunned);
        p.slant += 6 * stunned;
        break;
      }
      default: {
        p.rot += 3 * Math.sin(e / 520) * bell(q, 0.14, 0.2, 0.34, 0.38) * k;
        const perk = bell(q, 0.38, 0.39, 0.44, 0.47) * k;
        blend(p, wide, perk);
        p.y -= 2 * perk;
        p.x += 2 * perk;
        p.slant -= 6 * perk;
        const slump = bell(q, 0.47, 0.5, 0.62, 0.66) * k;
        blend(p, halfLid, 0.9 * slump);
        p.pear += 0.2 * slump;
        p.slant += 6 * slump;
        const yawn = bell(q, 0.56, 0.59, 0.63, 0.66) * k;
        blend(p, squeeze, yawn);
        p.stretch += 0.07 * yawn;
        const doze = smoothstep(0.66, 0.74, q) * k;
        blend(p, asleep, doze);
        p.rot += (10 + 2 * Math.sin(e / 700)) * doze;
        p.pear += 0.3 * doze;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    kit.put('pond', groundX(kit, POND_X), groundY(kit, POND_Y), 0, 1);
    const waterX = groundX(kit, FLOAT_X);
    const waterY = groundY(kit, FLOAT_Y);

    const back = bell(q, 0.01, 0.04, 0.05, 0.075);
    let angle = ROD_REST - 54 * back;
    let bent = false;
    // The end of the line: the float bobbing on the water, unless something has it.
    let endX = waterX;
    let endY = waterY + 0.6 * Math.sin(e / 420);
    let floatShown = true;
    let catchKind: SpriteKind | null = null;
    let catchRot = 0;
    let catchOut = 0;
    let arc = 16;
    let loose = false;
    let mouth: PastimeStage = HUSH;

    switch (v) {
      case 'bigCatch': {
        const nibble = Math.max(bell(q, 0.3, 0.31, 0.33, 0.35), bell(q, 0.36, 0.37, 0.39, 0.41));
        endY += 2.4 * nibble;
        angle += 3 * nibble;
        const fight = bell(q, 0.42, 0.44, 0.69, 0.71);
        angle = lerp(angle, -38 + 7 * Math.sin(e / 90), fight);
        angle = lerp(angle, -78, smoothstep(0.7, 0.76, q));
        bent = fight > 0.3;
        if (q > 0.42 && q < 0.7) {
          floatShown = false;
          endX = waterX + 4 * Math.sin(e / 130);
          endY = waterY + 2;
          if (kit.every(260)) ripple(kit, endX, waterY);
        }
        catchOut = smoothstep(0.7, 0.8, q);
        catchKind = 'catchFish';
        catchRot = 16 * Math.sin(e / 65) * (1 - 0.6 * smoothstep(0.86, 1, q));
        if (kit.once('piku1', 0.3) || kit.once('piku2', 0.36)) {
          ripple(kit, waterX, waterY);
          kit.letter('ぴく', -30, -28, -8);
        }
        if (kit.once('strike', 0.42)) {
          startle(kit);
          splash(kit, waterX, waterY - 2, 3, 20);
          kit.letter('グイッ', 28, -34, 10);
        }
        if (kit.once('gugu', 0.52)) kit.letter('ぐぐぐ…', -36, -30, -10);
        if (kit.once('sweat1', 0.56) || kit.once('sweat2', 0.64)) kit.sweat();
        if (kit.once('out', 0.7)) {
          splash(kit, waterX, waterY - 2, 6, 44);
          kit.letter('ザバーッ', -36, -30, -10);
        }
        if (kit.once('big', 0.8)) {
          sparkle(kit, 30, -18, 4, 16);
          kit.letter('でかっ!', -34, -32, -10);
        }
        const heave = bell(q, 0.7, 0.71, 0.74, 0.78);
        if (heave > 0.05) mouth = say(0.7 * heave, 0);
        else if (fight > 0.1) mouth = say(0.28 + 0.08 * Math.abs(Math.sin(e / 70)), 0);
        else if (q > 0.8) mouth = say(0.55, 1);
        break;
      }
      case 'tiddler': {
        if (q > 0.16 && q < 0.46) {
          floatShown = false;
          endX = waterX + 2 * Math.sin(e / 90);
          endY = waterY + 2;
        }
        const fight = bell(q, 0.17, 0.2, 0.45, 0.47);
        // All that heaving, and the rod hardly bends.
        angle = lerp(angle, -52 + 2.5 * Math.sin(e / 45), fight);
        angle = lerp(angle, -96, smoothstep(0.46, 0.5, q));
        angle = lerp(angle, -80, smoothstep(0.52, 0.6, q));
        const release = smoothstep(0.82, 0.88, q);
        angle = lerp(angle, -56, release);
        catchKind = q < 0.84 ? 'tinyFish' : null;
        catchOut = smoothstep(0.46, 0.56, q) * (q < 0.84 ? 1 : 0);
        arc = 30;
        catchRot = 22 * Math.sin(e / 45);
        if (kit.once('kita', 0.16)) {
          startle(kit);
          ripple(kit, waterX, waterY);
          kit.letter('きたっ!', 28, -34, 10);
        }
        if (kit.once('gunu', 0.26)) kit.letter('ぐぬぬ', -34, -30, -10);
        if (kit.once('sweat1', 0.3) || kit.once('sweat2', 0.38)) kit.sweat();
        if (kit.once('out', 0.46)) {
          splash(kit, waterX, waterY - 2, 2, 24);
          kit.letter('ザバッ', -32, -30, -10);
        }
        if (kit.once('pichi', 0.6)) kit.letter('ぴちぴち', 38, -10, 8);
        if (kit.once('chissa', 0.66)) kit.letter('ちっさ…', -34, -32, -8);
        if (kit.once('let', 0.84)) {
          pointOn(GRIP_X, GRIP_Y, angle, size, 48, 0);
          kit.spawn({ kind: 'tinyFish', life: 520, x: PT.x, y: PT.y + 6, vx: 10, vy: 8, gravity: 160, spin: 300, scale0: 1, scale1: 0.9 });
        }
        if (kit.once('plop', 0.9)) {
          ripple(kit, waterX, waterY);
          kit.letter('ばいばい', -34, -30, -8);
        }
        if (fight > 0.1) mouth = say(0.35 + 0.1 * Math.abs(Math.sin(e / 40)), 0);
        else if (bell(q, 0.46, 0.47, 0.5, 0.54) > 0.1) mouth = say(0.7, 0);
        else if (q > 0.85) mouth = say(0.25, 1);
        break;
      }
      case 'boot': {
        // Snagged: the float goes under and stays under.
        endY += 6 * smoothstep(0.4, 0.46, q);
        if (q > 0.44) floatShown = false;
        const pull = bell(q, 0.46, 0.5, 0.67, 0.69);
        angle = lerp(angle, lerp(-44, -66, smoothstep(0.46, 0.68, q)), pull);
        angle = lerp(angle, -74, smoothstep(0.68, 0.74, q));
        bent = pull > 0.3;
        if (q > 0.44 && q < 0.68) endX = lerp(waterX, waterX - 7, smoothstep(0.46, 0.68, q));
        catchKind = 'oldBoot';
        catchOut = smoothstep(0.68, 0.76, q);
        catchRot = 8 * Math.sin(e / 380);
        if (kit.emotes.music && q > 0.16 && q < 0.38 && kit.every(900)) {
          kit.spawn({ kind: 'note', life: 1_300, x: -24, y: -22, vx: -6, vy: -12, wobble: 3, wobbleRate: 4, scale0: 1.1, scale1: 1.6 });
        }
        if (kit.once('n', 0.42)) kit.letter('ん?', 28, -30, 8);
        if (kit.once('yoisho', 0.5)) kit.letter('よいしょ', -36, -30, -10);
        if (kit.once('zuzu', 0.6)) kit.letter('ずずず…', 30, -30, 8);
        if (kit.once('out', 0.68)) {
          splash(kit, waterX - 6, waterY - 2, 4, 30);
          kit.letter('ザバッ', -32, -30, -10);
        }
        if (kit.once('uge', 0.8)) kit.letter('うげっ', -34, -32, -10);
        const yuck = smoothstep(0.8, 0.85, q);
        if (yuck > 0.1) mouth = say(0.35 * yuck, 0);
        else if (pull > 0.3) mouth = say(0.2, 0);
        break;
      }
      case 'snapped': {
        if (q > 0.24) floatShown = false;
        const tug = bell(q, 0.25, 0.29, 0.65, 0.66);
        angle = lerp(angle, -30 + 9 * Math.sin(e / 70), tug);
        bent = tug > 0.3 && q < 0.66;
        if (q > 0.24 && q < 0.66) {
          endX = waterX + 5 * Math.sin(e / 110);
          endY = waterY + 2;
          if (kit.every(240)) ripple(kit, endX, waterY);
        }
        const snapped = smoothstep(0.66, 0.69, q);
        angle = lerp(angle, -104, snapped);
        angle = lerp(angle, -84, smoothstep(0.7, 0.8, q));
        if (q >= 0.66) {
          loose = true;
          // The float, free, drifting off across the pond.
          const drift = smoothstep(0.66, 1, q);
          kit.put('bobber', waterX + 12 * drift, waterY + 0.5 * Math.sin(e / 400), 6 * Math.sin(e / 500), 1, 1 - smoothstep(0.84, 1, q));
        }
        if (kit.once('strike', 0.24)) {
          startle(kit);
          splash(kit, waterX, waterY - 2, 3, 22);
          kit.letter('グイッ!!', 28, -34, 10);
        }
        if (kit.once('gunu', 0.36)) kit.letter('ぐぬぬぬ', -38, -30, -10);
        if (pulse(kit, 0.4, 0.64, 3, 0)) kit.sweat();
        if (kit.once('snap', 0.66)) {
          pointOn(GRIP_X, GRIP_Y, angle, size, 44, 10);
          kit.spawn({ kind: 'burst', life: 240, x: PT.x, y: PT.y, scale0: 0.35, scale1: 0.7 });
          kit.letter('ぷつん', -32, -34, -10);
        }
        if (kit.once('a', 0.82)) kit.letter('あ…', 28, -30, 8);
        const snap = bell(q, 0.66, 0.665, 0.72, 0.78);
        if (snap > 0.1) mouth = say(0.8 * snap, 0);
        else if (tug > 0.1) mouth = say(0.3 + 0.08 * Math.abs(Math.sin(e / 50)), 0);
        else if (q > 0.76) mouth = say(0.2, 0);
        break;
      }
      default: {
        endY += 1.6 * bell(q, 0.38, 0.385, 0.4, 0.42);
        // Its grip goes slack and the rod droops.
        angle = lerp(angle, -26, smoothstep(0.66, 0.8, q));
        if (kit.emotes.music && q > 0.15 && q < 0.36 && kit.every(900)) {
          kit.spawn({ kind: 'note', life: 1_300, x: -24, y: -22, vx: -6, vy: -12, wobble: 3, wobbleRate: 4, scale0: 1.1, scale1: 1.6 });
        }
        if (kit.once('o', 0.385)) {
          ripple(kit, waterX, waterY);
          kit.letter('お?', 28, -32, 10);
        }
        if (kit.once('shiin', 0.48)) kit.letter('しーん', -36, -30, -8);
        if (kit.once('fua', 0.57)) kit.letter('ふぁ〜', 28, -32, 10);
        if (kit.once('z1', 0.7) || kit.once('z2', 0.8) || kit.once('z3', 0.9)) snooze(kit);
        // Behind its back, a fish leaps clean out of the water.
        if (q > 0.78 && q < 0.86) {
          const u = (q - 0.78) / 0.08;
          kit.put('catchFish', groundX(kit, lerp(57, 33, u)), groundY(kit, 28 - 26 * Math.sin(Math.PI * u)), lerp(-60, -120, u), 0.55);
        }
        if (kit.once('leap', 0.78)) {
          splash(kit, groundX(kit, 56), groundY(kit, 26), 3, 26);
          kit.letter('ぴょん', 34, -34, 10);
        }
        if (kit.once('in', 0.86)) {
          splash(kit, groundX(kit, 34), groundY(kit, 26), 3, 20);
          ripple(kit, groundX(kit, 34), groundY(kit, 26.5));
        }
        const perk = bell(q, 0.38, 0.39, 0.44, 0.47);
        const yawn = bell(q, 0.56, 0.59, 0.63, 0.66);
        if (yawn > 0.05) mouth = say(0.9 * yawn, 0);
        else if (perk > 0.1) mouth = say(0.25, 0);
        else if (q > 0.7) mouth = say(0.1, 0);
        break;
      }
    }

    // The rod, and where its tip is.
    kit.put(bent ? 'rodBent' : 'rod', GRIP_X, GRIP_Y, angle);
    pointOn(GRIP_X, GRIP_Y, angle, size, bent ? 44 : 48, bent ? 10 : 0);
    const tipX = PT.x;
    const tipY = PT.y;
    if (q < 0.12) {
      // Cast: from the tip, up and over, to the water.
      const fly = smoothstep(0.06, 0.12, q);
      endX = lerp(tipX, endX, fly);
      endY = lerp(tipY + 7, endY, fly) - 22 * Math.sin(Math.PI * fly);
    }
    if (catchKind && catchOut > 0) {
      endX = lerp(endX, tipX, catchOut);
      endY = lerp(endY, tipY + 6, catchOut) - arc * Math.sin(Math.PI * catchOut);
    }
    if (loose) {
      // What is left of the line, curling from the tip.
      endX = tipX + 3 + 2 * Math.sin(e / 200);
      endY = tipY + 9;
    }
    span(kit, 'reelLine', tipX, tipY, endX, endY);
    if (catchKind && catchOut > 0.02) {
      // The float rides the line above whatever is on the hook.
      kit.put('bobber', lerp(tipX, endX, 0.55), lerp(tipY, endY, 0.55), 0, 0.8);
      kit.put(catchKind, endX, endY, catchRot, 1);
      if (catchKind === 'oldBoot' && catchOut > 0.9 && kit.every(190)) {
        pointOn(endX, endY, catchRot, size, 14, 25);
        kit.spawn({ kind: 'drop', life: 420, x: PT.x, y: PT.y, vy: 20, gravity: 140, scale0: 0.5, scale1: 0.45 });
      }
    } else if (floatShown && !loose) {
      kit.put('bobber', endX, endY, 0, 1);
    }
    if (kit.once('plop', 0.12)) {
      ripple(kit, waterX, waterY);
      kit.letter('ぽちゃ', 34, -10, 8);
    }
    if (floatShown && q > 0.14 && q < 0.4 && kit.every(1_500)) ripple(kit, waterX, waterY);

    // Both hands on the rod, but one free to wave goodbye.
    kit.hand(GRIP_X, GRIP_Y);
    if (v === 'tiddler' && q > 0.88 && q < 0.98) kit.hand(-29, -16, 5 * Math.sin(e / 80));
    else {
      pointOn(GRIP_X, GRIP_Y, angle, size, -8, 0);
      kit.hand(PT.x, PT.y);
    }
    return mouth;
  },
};
