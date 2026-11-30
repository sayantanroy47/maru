/**
 * The built-in pastime `magic`, written against the kit (`../pastime-kit.ts`).
 *
 * A top hat on the floor, a wand in its hand, three taps and the magic words.
 * Out comes a rabbit, to a bow; or nothing, twice, and a peer inside; or a
 * fish, which lands on its head; or the wand goes limp; or rabbits, and more
 * rabbits, everywhere.
 */
import { blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type PastimeDef, type PastimeStage, type StageKit } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';
import { groundX, groundY, HUSH, pointOn, PT, pulse, say, sparkle } from './stage-helpers';

const HAT_X = 36;

const HAT_Y = 14;

const HAT_SCALE = 1.05;

/** A puff of magic smoke rising out of the hat. */
function smoke(kit: StageKit, x: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const side = i - (count - 1) / 2;
    kit.spawn({ kind: 'puff', life: 640, x: x + 4 * side, y: y - 3, vx: 7 * side, vy: -22 - 6 * kit.random(), scale0: 0.8, scale1: 1.7 });
  }
}

export const magicPastime: PastimeDef = {
  ms: 9_600,
  versions: [
    { name: 'rabbit', feelings: ['proud', 'joy', 'smug'], weight: 2 },
    { name: 'nothing', feelings: ['confused', 'embarrassed', 'sulk'] },
    { name: 'wrong', feelings: ['confused', 'shock', 'laugh'] },
    { name: 'droop', feelings: ['sad', 'embarrassed', 'sulk'] },
    { name: 'bunnies', feelings: ['panic', 'shock', 'laugh'] },
  ],
  leans: { day: 1.3, evening: 1.5, happy: 2.2, glum: 0.6 },
  greets: ['day', 'evening'],

  pose(p, { q, e, v, k }) {
    // The showman's flourish.
    const intro = bell(q, 0.03, 0.06, 0.12, 0.15) * k;
    blend(p, happy, 0.75 * intro);
    p.rot -= 6 * intro;
    p.blush = Math.max(p.blush, 0.3 * intro);
    // Three taps, eyes on the hat.
    const taps = bell(q, 0.16, 0.18, 0.33, 0.35) * k;
    p.gazeX = lerp(p.gazeX, 0.75, taps);
    p.gazeY = lerp(p.gazeY, 0.45, taps);
    p.slant -= 6 * taps;
    p.y -= 1.5 * Math.abs(Math.sin(((q - 0.18) / 0.05) * Math.PI)) * taps;
    // And... wait for it.
    const wait = bell(q, 0.34, 0.36, 0.42, 0.44) * k;
    blend(p, wide, 0.6 * wait);
    p.x += 1.5 * wait;
    p.stretch -= 0.03 * wait;
    p.gazeX = lerp(p.gazeX, 0.75, wait);
    p.gazeY = lerp(p.gazeY, 0.3, wait);
    switch (v) {
      case 'rabbit': {
        const poof = bell(q, 0.44, 0.445, 0.48, 0.52) * k;
        blend(p, wide, poof);
        p.y -= 3 * poof;
        const tada = smoothstep(0.5, 0.55, q) * k;
        blend(p, happy, tada);
        p.blush = Math.max(p.blush, 0.6 * tada);
        // A bow.
        const bow = bell(q, 0.74, 0.78, 0.82, 0.86) * k;
        p.stretch -= 0.06 * bow;
        p.rot += 12 * bow;
        p.y += 2 * bow;
        break;
      }
      case 'nothing': {
        const blank = bell(q, 0.45, 0.47, 0.54, 0.56) * k;
        blend(p, halfLid, 0.4 * blank);
        const again = bell(q, 0.56, 0.58, 0.62, 0.63) * k;
        blend(p, fierce, again);
        p.y -= 2.5 * Math.abs(Math.sin(((q - 0.56) / 0.035) * Math.PI)) * again;
        const wait2 = bell(q, 0.63, 0.65, 0.7, 0.72) * k;
        blend(p, wide, 0.7 * wait2);
        p.x += 1.5 * wait2;
        const deflate = bell(q, 0.72, 0.73, 0.76, 0.78) * k;
        blend(p, halfLid, 0.8 * deflate);
        // Peering in.
        const peer = smoothstep(0.76, 0.82, q) * k;
        p.gazeX = lerp(p.gazeX, 0.7, peer);
        p.gazeY = lerp(p.gazeY, 0.75, peer);
        p.x += 3 * peer;
        p.rot += 9 * peer;
        p.slant += 8 * peer;
        break;
      }
      case 'wrong': {
        const poof = bell(q, 0.44, 0.445, 0.5, 0.54) * k;
        blend(p, wide, poof);
        // Watching it fly up, and then it lands on its head.
        const up = bell(q, 0.45, 0.47, 0.52, 0.54) * k;
        p.gazeY = lerp(p.gazeY, -0.9, up);
        p.gazeX = lerp(p.gazeX, 0.3, up);
        const slap = bell(q, 0.54, 0.545, 0.58, 0.62) * k;
        blend(p, squeeze, slap);
        p.stretch -= 0.12 * slap;
        p.y += 3 * slap;
        const stunned = smoothstep(0.6, 0.65, q) * k;
        p.gazeX = lerp(p.gazeX, 0, stunned);
        p.gazeY = lerp(p.gazeY, -1, stunned);
        blend(p, wide, 0.75 * stunned);
        p.slant += 10 * stunned;
        p.x += 0.5 * Math.sin(e / 55) * stunned;
        break;
      }
      case 'droop': {
        // Looking at the wand, flat-eyed.
        const flop = Math.max(bell(q, 0.2, 0.22, 0.3, 0.31), bell(q, 0.45, 0.47, 0.6, 0.62)) * k;
        blend(p, halfLid, 0.6 * flop);
        p.gazeX = lerp(p.gazeX, 0.5, flop);
        p.gazeY = lerp(p.gazeY, -0.1, flop);
        const shake = Math.max(bell(q, 0.3, 0.31, 0.36, 0.37), bell(q, 0.49, 0.5, 0.57, 0.58)) * k;
        blend(p, fierce, 0.6 * shake);
        p.x += 0.8 * Math.sin(e / 30) * shake;
        blend(p, happy, 0.5 * bell(q, 0.37, 0.38, 0.41, 0.43) * k);
        const glum = smoothstep(0.66, 0.74, q) * k;
        blend(p, sad, 0.85 * glum);
        p.pear += 0.3 * glum;
        p.rot -= 6 * glum;
        break;
      }
      default: {
        const poof = bell(q, 0.44, 0.445, 0.48, 0.52) * k;
        blend(p, wide, poof);
        const tada = bell(q, 0.48, 0.5, 0.55, 0.57) * k;
        blend(p, happy, tada);
        const more = bell(q, 0.56, 0.57, 0.6, 0.62) * k;
        blend(p, wide, more);
        const panic = smoothstep(0.62, 0.66, q) * k;
        blend(p, wide, panic);
        p.slant += 12 * panic;
        p.gazeX = lerp(p.gazeX, 0.9 * Math.sin(e / 140), panic);
        p.gazeY = lerp(p.gazeY, 0.3 * Math.cos(e / 110), panic);
        p.x += 1 * Math.sin(e / 36) * panic;
        p.blush = Math.max(p.blush, 0.4 * panic);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    const hatX = groundX(kit, HAT_X);
    let hatY = groundY(kit, HAT_Y);
    let hatRot = 0;
    let mouth: PastimeStage = HUSH;
    // Taps: the wand lifts between each.
    const taps = bell(q, 0.16, 0.18, 0.33, 0.35);
    let lift = 0.5 - 0.5 * Math.cos(((q - 0.18) / 0.05) * Math.PI * 2);
    let tapping = taps;
    if (v === 'nothing') {
      const again = bell(q, 0.56, 0.57, 0.62, 0.63);
      if (again > tapping) {
        tapping = again;
        lift = 0.5 - 0.5 * Math.cos(((q - 0.56) / 0.03) * Math.PI * 2);
      }
    }
    // The wand: held up, then pointed at the hat.
    let handX = lerp(26, 24, tapping);
    let handY = lerp(-2, -7 - 5 * lift, tapping);
    let wandRot = lerp(-55, 60, tapping);
    let wand: SpriteKind = 'magicWand';
    // Waved in a little circle during the intro.
    const intro = bell(q, 0.03, 0.06, 0.12, 0.15);
    wandRot += 25 * Math.sin(e / 90) * intro;
    let contents: SpriteKind | null = null;
    let cx = hatX;
    let cy = hatY - 9 * HAT_SCALE;
    let crot = 0;
    let leftX = -26;
    let leftY = 12;
    let leftOut = false;

    if (kit.once('jaja', 0.05)) kit.letter('ジャジャーン', -40, -32, -10);
    if (kit.once('words', 0.17)) kit.letter('ちちんぷいぷい', -42, -34, -8);
    if (pulse(kit, 0.18, 0.33, 3, 0)) {
      pointOn(handX, handY, wandRot, size, 19, 0);
      kit.spawn({ kind: 'spark', life: 360, x: PT.x, y: PT.y, scale0: 0.5, scale1: 1.1, spin: 200 });
    }

    switch (v) {
      case 'rabbit': {
        const rise = smoothstep(0.44, 0.5, q);
        if (rise > 0) {
          contents = 'hatRabbit';
          cy += 24 * (1 - rise) - 1.5 * Math.abs(Math.sin(e / 160)) * smoothstep(0.5, 0.55, q);
          crot = 6 * Math.sin(e / 220) * smoothstep(0.5, 0.55, q);
        }
        if (kit.once('pon', 0.44)) {
          smoke(kit, cx, cy, 5);
          sparkle(kit, cx, cy - 12, 4, 14);
          kit.letter('ポンッ', -32, -32, -10);
        }
        if (kit.once('jan', 0.52)) kit.letter('じゃーん', -38, -34, -10);
        if (kit.emotes.love && kit.once('heart', 0.6)) {
          kit.spawn({ kind: 'heart', life: 1_300, x: cx, y: cy - 26, vx: 3, vy: -10, scale0: 0.7, scale1: 1.2 });
        }
        // Presenting it, arms out.
        if (q > 0.52 && q < 0.74) {
          leftOut = true;
          leftX = -29;
          leftY = -10;
        }
        if (q > 0.5) mouth = say(0.5, 1);
        break;
      }
      case 'nothing': {
        if (kit.once('shin', 0.47)) kit.letter('……', 28, -32, 8);
        if (kit.once('ei', 0.56)) kit.letter('えいっ', -32, -32, -10);
        if (kit.once('pusu', 0.72)) {
          kit.spawn({ kind: 'puff', life: 700, x: cx, y: cy - 3, vy: -12, scale0: 0.3, scale1: 0.7 });
          kit.letter('ぷすっ', 36, -16, 8);
        }
        // Lifting the hat to look inside.
        const peer = smoothstep(0.76, 0.84, q);
        hatY -= 6 * peer;
        hatRot = -24 * peer;
        cy = hatY - 9 * HAT_SCALE;
        if (peer > 0.2) {
          pointOn(hatX, hatY, hatRot, size * HAT_SCALE, -11, 3);
          leftX = PT.x;
          leftY = PT.y;
          leftOut = true;
        }
        if (kit.once('are', 0.84)) {
          if (kit.emotes.manga) kit.spawn({ kind: 'question', life: 1_000, x: 24, y: -32, vy: -3, scale0: 0.4, scale1: 0.5 });
          kit.letter('あれ?', -32, -32, -10);
        }
        if (q > 0.76) mouth = say(0.2, 0);
        break;
      }
      case 'wrong': {
        if (kit.once('doron', 0.44)) {
          smoke(kit, cx, cy, 6);
          kit.letter('ドロンッ', -36, -32, -10);
        }
        // Out it flips, and down it comes, on its head.
        const fly = smoothstep(0.44, 0.54, q);
        if (fly > 0 && q < 0.54) {
          contents = null;
          kit.put('catchFish', lerp(cx, -13, fly), lerp(cy, -30, fly) - 34 * Math.sin(Math.PI * fly), lerp(0, -450, fly), 0.8);
        } else if (q >= 0.54) {
          const flap = Math.sin(e / 55);
          kit.put('catchFish', -13, -30 - 1.6 * Math.abs(flap), -90 + 10 * flap, 0.8);
          if (kit.every(260)) kit.spawn({ kind: 'drop', life: 420, x: -6 + 20 * kit.random(), y: -26, vx: (kit.random() - 0.5) * 30, vy: -10, gravity: 150, scale0: 0.5, scale1: 0.45 });
        }
        if (kit.once('pechi', 0.54)) {
          kit.spawn({ kind: 'burst', life: 240, x: 0, y: -30, scale0: 0.35, scale1: 0.7 });
          kit.letter('べちっ', 30, -36, 10);
        }
        if (kit.once('pichi', 0.66)) kit.letter('ぴちぴち', 30, -40, 10);
        if (kit.once('e', 0.76)) kit.letter('え…?', -32, -30, -10);
        if (kit.once('sweat', 0.8)) kit.sweat();
        const slap = bell(q, 0.54, 0.545, 0.58, 0.62);
        if (slap > 0.1) mouth = say(0.6 * slap, 0);
        else if (q > 0.6) mouth = say(0.3, 0);
        break;
      }
      case 'droop': {
        // Limp after the first tap, stiffened by a shake, limp again.
        const limp = (q > 0.2 && q < 0.37) || q > 0.45;
        if (limp) wand = 'wandDroop';
        const shake = Math.max(bell(q, 0.3, 0.31, 0.36, 0.37), bell(q, 0.49, 0.5, 0.57, 0.58));
        // Held up to look at, shaken.
        const look = Math.max(bell(q, 0.2, 0.22, 0.37, 0.4), bell(q, 0.45, 0.47, 0.62, 0.64));
        handX = lerp(handX, 26, look);
        handY = lerp(handY, -10, look);
        wandRot = lerp(wandRot, -10, look) + 22 * Math.sin(e / 32) * shake;
        if (q > 0.62) {
          handX = 25;
          handY = 10;
          wandRot = 20;
        }
        if (kit.once('funya', 0.21)) kit.letter('ふにゃ', 34, -30, 10);
        if (kit.once('pin', 0.37)) kit.letter('ピン!', 30, -32, 10);
        if (kit.once('funya2', 0.46)) kit.letter('ふにゃ…', 34, -30, 10);
        if (kit.once('fizz', 0.64)) {
          pointOn(handX, handY, wandRot, size, 12.6, 9.6);
          kit.spawn({ kind: 'spark', life: 700, x: PT.x, y: PT.y, vy: 14, gravity: 40, scale0: 0.6, scale1: 0.2 });
          kit.letter('しゅん…', -36, -30, -8);
        }
        if (q > 0.66) mouth = say(0.14, 0);
        break;
      }
      default: {
        const rise = smoothstep(0.44, 0.5, q);
        if (rise > 0 && q < 0.7) {
          contents = 'hatRabbit';
          cy += 24 * (1 - rise);
          crot = 8 * Math.sin(e / 120);
        }
        if (pulse(kit, 0.44, 0.76, 6, 0)) {
          smoke(kit, cx, cy, 3);
        }
        // More come, and then more, and off they hop.
        if (q > 0.57 && q < 0.92 && kit.every(q > 0.66 ? 150 : 320, 'drips')) {
          // Off to the right, or high over its head to the left: never across its face.
          const left = kit.random() < 0.35;
          kit.spawn({
            kind: 'hatRabbit',
            life: 1_200,
            x: cx,
            y: cy,
            vx: left ? -60 - 15 * kit.random() : 24 + 40 * kit.random(),
            vy: left ? -125 : -70 - 30 * kit.random(),
            gravity: 190,
            spin: left ? -40 : 40,
            scale0: 0.9,
            scale1: 0.85,
          });
        }
        if (kit.once('jan', 0.5)) kit.letter('じゃーん', -38, -34, -10);
        if (kit.once('e', 0.58)) kit.letter('え?', -30, -32, -10);
        if (kit.once('wawa', 0.68)) kit.letter('わわわっ', -38, -32, -10);
        if (pulse(kit, 0.7, 0.9, 3, 10)) kit.sweat();
        if (q > 0.5 && q < 0.56) {
          leftOut = true;
          leftX = -29;
          leftY = -10;
        }
        if (q > 0.64) {
          leftOut = true;
          leftX = -27;
          leftY = -14 + 3 * Math.sin(e / 70);
        }
        if (q > 0.62) mouth = say(0.55 + 0.15 * Math.abs(Math.sin(e / 80)), 0);
        else if (q > 0.48) mouth = say(0.5, 1);
        break;
      }
    }

    kit.put('hatInside', hatX, hatY, hatRot, HAT_SCALE);
    if (contents) kit.put(contents, cx, cy, crot, 1.15);
    kit.put('magicHat', hatX, hatY, hatRot, HAT_SCALE);
    // The wand is held a little way along, so its end shows past the hand.
    pointOn(handX, handY, wandRot, size, -4, 0);
    kit.put(wand, PT.x, PT.y, wandRot, 1);
    kit.hand(handX, handY);
    if (leftOut || intro > 0.3) kit.hand(intro > 0.3 ? -28 : leftX, intro > 0.3 ? -6 : leftY);
    return mouth;
  },
};
