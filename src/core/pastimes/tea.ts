/**
 * The built-in pastime `tea`, written against the kit (`../pastime-kit.ts`).
 *
 * A quiet one. A pot of green tea poured into a cup on the floor, the cup
 * taken up in both hands. Perfect, with a long contented sigh; too hot, and a
 * fanning of the tongue; poured while daydreaming until it runs over; or a tea
 * stalk standing upright in the cup, which is very good luck.
 */
import { blend, fierce, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell, MOUTH, type PastimeDef, type PastimeStage } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';
import { groundX, groundY, HUSH, pointOn, PT, pulse, say, span, startle } from './stage-helpers';

/** When it blows on its tea to cool it. */
const BLOWS: readonly (readonly [string, number])[] = [
  ['blow1', 0.39],
  ['blow2', 0.42],
  ['blow3', 0.45],
];

const POT_SCALE = 0.85;

const CUP_X = -16;

const CUP_Y = 16;

export const teaPastime: PastimeDef = {
  ms: 9_400,
  versions: [
    { name: 'perfect', feelings: ['relieved', 'love', 'joy'], weight: 2 },
    { name: 'hot', feelings: ['shock', 'cry', 'sulk'] },
    { name: 'spilled', feelings: ['panic', 'embarrassed', 'sad'] },
    { name: 'lucky', feelings: ['awe', 'joy', 'love', 'excited'] },
  ],
  leans: { morning: 1.6, evening: 2, night: 1.2, stressed: 3.5, tired: 2, glum: 1.6 },
  greets: ['morning', 'evening'],

  pose(p, { q, e, v, k }) {
    const long = v === 'spilled';
    // Pouring, eyes on the cup.
    const pour = bell(q, 0.04, 0.08, long ? 0.14 : 0.28, long ? 0.16 : 0.32) * k;
    p.gazeX = lerp(p.gazeX, -0.5, pour);
    p.gazeY = lerp(p.gazeY, 0.6, pour);
    blend(p, halfLid, 0.25 * pour);
    switch (v) {
      case 'perfect': {
        const blow = bell(q, 0.38, 0.4, 0.45, 0.47) * k;
        p.pear += 0.2 * blow;
        p.gazeX = lerp(p.gazeX, 0, blow);
        p.gazeY = lerp(p.gazeY, 0.7, blow);
        const sip = bell(q, 0.48, 0.52, 0.58, 0.61) * k;
        blend(p, happy, sip);
        p.rot -= 4 * sip;
        // The long contented sigh.
        const content = smoothstep(0.6, 0.68, q) * k;
        blend(p, happy, content);
        p.pear += 0.25 * content;
        p.stretch -= 0.03 * content;
        p.blush = Math.max(p.blush, 0.6 * Math.max(sip, content));
        p.rot += 4 * Math.sin(e / 900) * content;
        p.y += 1.5 * content;
        break;
      }
      case 'hot': {
        const sip = bell(q, 0.38, 0.4, 0.43, 0.44) * k;
        blend(p, happy, 0.6 * sip);
        const burn = bell(q, 0.44, 0.445, 0.5, 0.54) * k;
        blend(p, wide, burn);
        p.y -= 5 * burn;
        p.x += 1.3 * Math.sin(e / 38) * burn;
        p.blush = Math.max(p.blush, smoothstep(0.44, 0.48, q) * (1 - smoothstep(0.8, 0.9, q)) * k);
        const fan = bell(q, 0.5, 0.52, 0.62, 0.64) * k;
        blend(p, squeeze, 0.8 * fan);
        p.x += 0.6 * Math.sin(e / 45) * fan;
        const blow = bell(q, 0.64, 0.66, 0.79, 0.81) * k;
        p.pear += 0.25 * blow;
        blend(p, fierce, 0.4 * blow);
        p.gazeX = lerp(p.gazeX, 0, blow);
        p.gazeY = lerp(p.gazeY, 0.7, blow);
        const careful = bell(q, 0.82, 0.84, 0.88, 0.9) * k;
        blend(p, squeeze, 0.6 * careful);
        const flinch = bell(q, 0.9, 0.905, 0.94, 0.98) * k;
        blend(p, wide, 0.7 * flinch);
        p.y -= 2 * flinch;
        break;
      }
      case 'spilled': {
        // Pouring, and miles away.
        const dream = bell(q, 0.14, 0.2, 0.5, 0.52) * k;
        p.gazeX = lerp(p.gazeX, 0.5, dream);
        p.gazeY = lerp(p.gazeY, -0.7, dream);
        blend(p, happy, 0.6 * dream);
        p.blush = Math.max(p.blush, 0.4 * dream);
        p.rot += 4 * Math.sin(e / 600) * dream;
        const jolt = bell(q, 0.52, 0.525, 0.56, 0.6) * k;
        blend(p, wide, jolt);
        p.y -= 4 * jolt;
        const panic = bell(q, 0.55, 0.58, 0.74, 0.77) * k;
        blend(p, wide, 0.8 * panic);
        p.slant += 12 * panic;
        p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 90), panic);
        p.gazeY = lerp(p.gazeY, 0.4, panic);
        p.x += 0.9 * Math.sin(e / 40) * panic;
        const sorry = smoothstep(0.76, 0.82, q) * k;
        blend(p, sad, 0.8 * sorry);
        p.gazeX = lerp(p.gazeX, -0.5, sorry);
        p.gazeY = lerp(p.gazeY, 0.9, sorry);
        p.blush = Math.max(p.blush, 0.7 * sorry);
        p.pear += 0.2 * sorry;
        break;
      }
      default: {
        // About to sip... what is that?
        const peer = bell(q, 0.43, 0.46, 0.55, 0.58) * k;
        p.gazeX = lerp(p.gazeX, 0, peer);
        p.gazeY = lerp(p.gazeY, 0.9, peer);
        blend(p, round, peer * smoothstep(0.45, 0.48, q));
        p.y -= 1.5 * peer;
        // Held up high, in wonder.
        const high = bell(q, 0.58, 0.62, 0.7, 0.74) * k;
        p.gazeX = lerp(p.gazeX, 0, high);
        p.gazeY = lerp(p.gazeY, -0.95, high);
        blend(p, round, high);
        p.stretch += 0.06 * high;
        p.blush = Math.max(p.blush, 0.8 * Math.max(peer, high));
        const glow = smoothstep(0.74, 0.8, q) * k;
        blend(p, happy, glow);
        p.blush = Math.max(p.blush, 0.8 * glow);
        p.rot += 5 * Math.sin(e / 250) * glow;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    const long = v === 'spilled';
    // The pot comes up off the floor, pours, and goes back down.
    const potUp = bell(q, 0.02, 0.06, long ? 0.56 : 0.28, long ? 0.6 : 0.33);
    const tilt = long ? bell(q, 0.06, 0.1, 0.52, 0.54) : bell(q, 0.06, 0.1, 0.24, 0.28);
    const potX = lerp(-40, -31, potUp);
    const potY = lerp(groundY(kit, 18.6), -6, potUp);
    const potRot = 40 * tilt + (long ? 8 * Math.sin(e / 50) * bell(q, 0.54, 0.56, 0.62, 0.66) : 0);
    kit.put('teapot', potX, potY, potRot, POT_SCALE);
    pointOn(potX, potY, potRot, size * POT_SCALE, -18.4, 4.4);
    const handleX = PT.x;
    const handleY = PT.y;

    // The cup: on the floor, then in both hands, and up to its mouth.
    const take = v === 'spilled' ? 0 : smoothstep(0.32, 0.38, q);
    let cupX = lerp(CUP_X, 0, take);
    let cupY = lerp(CUP_Y, 19, take);
    let cupRot = 0;
    let cupKind: SpriteKind = 'teacup';
    let mouth: PastimeStage = HUSH;
    let fanning = false;

    if (tilt > 0.75) {
      pointOn(potX, potY, potRot, size * POT_SCALE, 16.4, -5.6);
      span(kit, 'teaPour', PT.x, PT.y, cupX, cupY - 7 * size);
    }
    if (kit.once('topo', 0.12)) kit.letter('とぽぽ', -40, -26, -10);

    switch (v) {
      case 'perfect': {
        const sip = bell(q, 0.47, 0.52, 0.58, 0.62);
        cupY -= 5 * sip;
        cupRot = -12 * sip;
        for (const [name, when] of BLOWS) {
          if (kit.once(name, when)) kit.spawn({ kind: 'puff', life: 520, x: 2, y: 13, vx: 0, vy: 10, scale0: 0.4, scale1: 0.9 });
        }
        if (kit.once('fu', 0.39)) kit.letter('ふー', 28, -28, 10);
        if (kit.once('zuzu', 0.52)) kit.letter('ずず…', 28, -30, 10);
        if (kit.once('ho', 0.64)) {
          kit.spawn({ kind: 'puff', life: 900, x: MOUTH.x + 4, y: MOUTH.y - 2, vx: 9, vy: -6, scale0: 0.6, scale1: 1.5 });
          kit.letter('ほっ…', 30, -30, 8);
        }
        if (kit.once('glint', 0.7)) kit.spawn({ kind: 'glint', life: 700, x: 22, y: -20, scale0: 0.6, scale1: 1.5, spin: 120 });
        if (kit.emotes.love && kit.once('heart', 0.78)) kit.spawn({ kind: 'heart', life: 1_400, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.2 });
        const sigh = bell(q, 0.62, 0.66, 0.72, 0.78);
        if (sigh > 0.1) mouth = say(0.35 * sigh, 0.5);
        break;
      }
      case 'hot': {
        const sip = bell(q, 0.37, 0.4, 0.43, 0.44);
        cupY -= 5 * sip;
        cupRot = -12 * sip;
        // Jerked away, held out in one hand.
        const away = bell(q, 0.44, 0.45, 0.62, 0.65);
        cupX += -4 * away;
        cupY += 3 * away;
        cupRot += 14 * away;
        fanning = bell(q, 0.5, 0.51, 0.62, 0.63) > 0.3;
        const careful = bell(q, 0.82, 0.84, 0.88, 0.9);
        cupY -= 3 * careful;
        cupRot -= 7 * careful;
        if (kit.once('atsu', 0.44)) {
          startle(kit);
          kit.letter('あつっ!', 28, -36, 12);
        }
        // Steam out of its ears, nearly.
        if (q > 0.45 && q < 0.6 && kit.every(220)) {
          kit.spawn({ kind: 'puff', life: 620, x: 16 * kit.flip(), y: -24, vx: 10 * kit.flip(), vy: -18, scale0: 0.6, scale1: 1.2 });
        }
        if (kit.once('tear', 0.52)) kit.tear();
        if (kit.once('fufu', 0.65)) kit.letter('ふーふー', 30, -28, 10);
        if (pulse(kit, 0.65, 0.8, 6, 0)) kit.spawn({ kind: 'puff', life: 420, x: 2, y: 13, vy: 14, scale0: 0.4, scale1: 0.8 });
        if (kit.once('ttsu', 0.9)) kit.letter('っ…', -30, -30, -10);
        const burn = bell(q, 0.44, 0.445, 0.5, 0.54);
        if (burn > 0.05) mouth = say(0.75 * burn, 0);
        else if (fanning) mouth = say(0.5, 0);
        else if (bell(q, 0.64, 0.66, 0.79, 0.81) > 0.1) mouth = say(0.25, 0);
        break;
      }
      case 'spilled': {
        // The cup brims, and runs over, and over.
        const flood = smoothstep(0.24, 0.52, q);
        if (flood > 0.02) kit.put('teaPuddle', groundX(kit, CUP_X), groundY(kit, 26.3), 0, 0.3 + 1.1 * flood);
        if (q > 0.26 && q < 0.52 && kit.every(240)) {
          const side = kit.flip();
          kit.spawn({ kind: 'drop', life: 420, x: cupX + 8 * side, y: cupY - 7, vx: 8 * side, vy: 4, gravity: 140, scale0: 0.5, scale1: 0.45 });
        }
        if (kit.emotes.music && q > 0.16 && q < 0.48 && kit.every(800)) {
          kit.spawn({ kind: 'note', life: 1_300, x: 24, y: -22, vx: 6, vy: -12, wobble: 3, wobbleRate: 4, scale0: 1.1, scale1: 1.6 });
        }
        if (kit.once('fun', 0.2)) kit.letter('ふんふ〜ん', 28, -34, 8);
        if (kit.once('wa', 0.52)) {
          startle(kit);
          kit.letter('わっ!', 28, -36, 10);
        }
        if (kit.once('awa', 0.58)) kit.letter('あわわ', -38, -30, -10);
        if (pulse(kit, 0.58, 0.76, 3, 0)) kit.sweat();
        if (kit.once('aa', 0.8)) kit.letter('あーあ…', 28, -28, 8);
        const jolt = bell(q, 0.52, 0.525, 0.56, 0.6);
        const panic = bell(q, 0.55, 0.58, 0.74, 0.77);
        if (jolt > 0.1) mouth = say(0.6 * jolt, 0);
        else if (panic > 0.1) mouth = say(0.4 + 0.15 * Math.abs(Math.sin(e / 60)), 0);
        else if (q > 0.16 && q < 0.5) mouth = say(0.2, 0.8);
        else if (q > 0.77) mouth = say(0.15, 0);
        break;
      }
      default: {
        // Nearly to its lips, then down again for a closer look.
        const nearly = bell(q, 0.38, 0.41, 0.42, 0.45);
        cupY -= 4 * nearly;
        const high = bell(q, 0.58, 0.63, 0.7, 0.75);
        cupY = lerp(cupY, -39, high);
        cupRot = 4 * Math.sin(e / 200) * high;
        if (q >= 0.43) cupKind = 'teacupStalk';
        if (kit.once('n', 0.44)) kit.letter('ん?', 28, -30, 10);
        if (kit.once('kira', 0.47)) {
          kit.spawn({ kind: 'glint', life: 620, x: cupX + 1.2, y: cupY - 13 * size, scale0: 0.6, scale1: 1.6, spin: 160 });
          kit.letter('キラッ', -32, -30, -10);
        }
        if (kit.once('waa', 0.62)) kit.letter('わぁ…!', -36, -32, -10);
        if (high > 0.5 && kit.every(260)) {
          kit.spawn({ kind: kit.flip() > 0 ? 'glint' : 'spark', life: 560, x: cupX + 14 * kit.flip(), y: cupY - 6, scale0: 0.5, scale1: 1.3, spin: 160 });
        }
        if (kit.emotes.love && q > 0.76 && q < 0.95 && kit.every(650)) {
          kit.spawn({ kind: 'heart', life: 1_300, x: 20 * kit.flip(), y: -22, vx: 4 * kit.flip(), vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.2 });
        }
        if (high > 0.2 || bell(q, 0.45, 0.48, 0.55, 0.58) > 0.2) mouth = say(0.35, 0.2);
        else if (q > 0.76) mouth = say(0.4, 1);
        break;
      }
    }

    // Steam off the cup, while it is not at its mouth. Held up in front, the
    // steam drifts off to one side, so it never clouds its eyes.
    if (v !== 'spilled' && q > 0.12 && q < 0.92 && cupRot > -6 && cupY > 0 && kit.every(v === 'hot' ? 200 : 420, 'steam')) {
      const held = take > 0.5;
      kit.spawn({
        kind: 'steam',
        life: held ? 700 : 1_200,
        x: held ? cupX + 11 : cupX - 2 + 4 * kit.random(),
        y: cupY - (held ? 9 : 12),
        vx: held ? 13 : -9,
        vy: -9,
        wobble: 2.6,
        wobbleRate: 3.4,
        scale0: 0.7,
        scale1: 1.1,
      });
    }
    kit.put(cupKind, cupX, cupY, cupRot, 0.95);

    // Hands: the pot, then the cup.
    if (potUp > 0.2) kit.hand(handleX, handleY);
    if (take > 0.5 || v === 'spilled') {
      if (v === 'spilled') {
        if (potUp < 0.2) kit.hand(-29, 12);
      } else if (fanning) {
        kit.hand(cupX - 9.5, cupY + 2);
        kit.hand(9, 12, 3 * Math.sin(e / 35));
      } else {
        kit.hand(cupX - 9.5, cupY + 2);
        kit.hand(cupX + 9.5, cupY + 2);
      }
    } else if (potUp > 0.2) {
      // Steadying the cup while it pours.
      kit.hand(cupX + 9, cupY + 4);
    }
    return mouth;
  },
};
