/** The built-in pastime `cat`, written against the kit (`../pastime-kit.ts`). */
import { blend, happy, sad, wide } from '../expressions';
import { bell, type PastimeDef } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';
import { eyesOn, hop, hush, mouth, place, SPOT } from './stage-helpers';

/** Where the cat sits down beside it, its feet on the ledge. */
const CAT_SEAT = { x: 36, y: 25.5 };

const CAT_SCALE = 0.9;

/** On top of its head. */
const CAT_PERCH = { x: 1, y: -24.6 };

/** Which drawing of the cat this frame: set by `catAt`, with the rest in SPOT. */
let catKind: SpriteKind = 'catSit';

/** Leaving to the right, tail up, without looking back. */
function catLeaves(q: number, e: number, from: number, to: number): void {
  const u = smoothstep(from, to, q);
  catKind = Math.floor(e / 170) % 2 === 0 ? 'catWalk' : 'catStep';
  place(lerp(CAT_SEAT.x, 86, u), CAT_SEAT.y - 0.6 * Math.abs(Math.sin(e / 54)), 0, CAT_SCALE, 1 - smoothstep(to - 0.06, to, q), -1);
}

function catAt(q: number, e: number, v: string): void {
  const walking: SpriteKind = Math.floor(e / 170) % 2 === 0 ? 'catWalk' : 'catStep';
  if (q < 0.2) {
    // In along the ledge, from the right.
    const u = smoothstep(0.01, 0.2, q);
    catKind = u < 0.96 ? walking : 'catSit';
    place(lerp(80, CAT_SEAT.x, u), CAT_SEAT.y - 0.6 * Math.abs(Math.sin(e / 54)) * (1 - u), 0, CAT_SCALE, smoothstep(0, 0.03, q));
    return;
  }
  catKind = 'catSit';
  place(CAT_SEAT.x, CAT_SEAT.y, 0, CAT_SCALE);
  switch (v) {
    case 'purr':
      if (q >= 0.34 && q < 0.7) {
        // Leaning into its hand.
        catKind = 'catPurr';
        SPOT.rot = -9 + 3 * Math.sin(e / 300);
        SPOT.x -= 1;
      } else if (q >= 0.7 && q < 0.78) {
        catKind = walking;
        SPOT.x = lerp(CAT_SEAT.x, 25, smoothstep(0.7, 0.78, q));
      } else if (q >= 0.78) {
        // Curled up against it, breathing.
        catKind = 'catCurl';
        place(25, CAT_SEAT.y, 0, CAT_SCALE * (1 + 0.03 * Math.sin(e / 420)));
      }
      return;
    case 'scratch':
      if (q >= 0.36 && q < 0.47) {
        catKind = 'catHiss';
        SPOT.x += 0.4 * Math.sin(e / 30);
      } else if (q >= 0.47 && q < 0.53) {
        catKind = 'catSwipe';
        SPOT.x -= 3;
      } else if (q >= 0.53 && q < 0.64) {
        catKind = 'catHiss';
      } else if (q >= 0.64) {
        catLeaves(q, e, 0.64, 0.9);
      }
      return;
    case 'snub':
      if (q >= 0.36 && q < 0.6) {
        catKind = 'catSnub';
        // The tail does all the talking.
        SPOT.rot = 2.5 * Math.sin(e / 260);
      } else if (q >= 0.6) {
        catLeaves(q, e, 0.6, 0.86);
      }
      return;
    case 'nap':
      if (q >= 0.28 && q < 0.34) {
        // Crouched, bottom wiggling, eyes on the top of its head.
        SPOT.scale = CAT_SCALE * 0.94;
        SPOT.sx = 1.1;
        SPOT.x += 0.7 * Math.sin(e / 35);
      } else if (q >= 0.34 && q < 0.42) {
        const u = smoothstep(0.34, 0.42, q);
        catKind = 'catLeap';
        place(0, 0, lerp(-28, 22, u), CAT_SCALE);
        hop(CAT_SEAT.x, CAT_SEAT.y, CAT_PERCH.x, CAT_PERCH.y, u, 16);
      } else if (q >= 0.42 && q < 0.5) {
        // Riding down with its head as it squashes under the landing.
        place(CAT_PERCH.x, CAT_PERCH.y + 4 * bell(q, 0.424, 0.434, 0.455, 0.51), 0, CAT_SCALE * 0.85);
      } else if (q >= 0.5 && q < 0.58) {
        // Round and round, treading a bed.
        catKind = walking;
        place(CAT_PERCH.x, CAT_PERCH.y, 0, CAT_SCALE * 0.8, 1, Math.floor(e / 260) % 2 === 0 ? 1 : -1);
      } else if (q >= 0.58) {
        catKind = 'catCurl';
        place(CAT_PERCH.x, CAT_PERCH.y, 0, CAT_SCALE * 0.85 * (1 + 0.03 * Math.sin(e / 520)));
      }
      return;
  }
}

export const catPastime: PastimeDef = {
  ms: 10_000,
  versions: [
    { name: 'purr', feelings: ['love', 'joy', 'grateful'], weight: 2 },
    { name: 'scratch', feelings: ['cry', 'shock', 'sulk'] },
    { name: 'snub', feelings: ['sad', 'sulk', 'confused'] },
    { name: 'nap', feelings: ['love', 'nervous', 'sleepy'] },
  ],
  leans: { morning: 1.3, evening: 1.5, glum: 2.2, tired: 1.4 },
  // A cat dropping by is a good way to say hello.
  greets: ['morning', 'evening'],

  pose(p, { q, e, v, k }) {
    catAt(q, e, v);
    const watch = bell(q, 0.03, 0.06, 0.97, 1) * k;
    eyesOn(p, SPOT.x, SPOT.y - 12 * SPOT.scale, watch);
    const notice = bell(q, 0.04, 0.07, 0.11, 0.14) * k;
    const smitten = bell(q, 0.12, 0.17, 0.27, 0.31) * k;
    const reach = bell(q, 0.26, 0.3, 0.34, 0.36) * k;
    blend(p, wide, notice);
    p.y -= 2.5 * notice;
    blend(p, happy, 0.8 * smitten);
    p.blush = Math.max(p.blush, 0.8 * smitten);
    p.rot += 6 * smitten + 7 * reach;
    p.slant += 6 * reach;
    p.x += 2 * reach;

    switch (v) {
      case 'purr': {
        const petting = bell(q, 0.34, 0.38, 0.7, 0.74) * k;
        const cosy = smoothstep(0.78, 0.84, q) * k;
        blend(p, happy, Math.max(petting, cosy));
        p.blush = Math.max(p.blush, Math.max(petting, cosy));
        p.pear += 0.22 * petting + 0.1 * cosy;
        p.rot += (7 + 4 * Math.sin(e / 300)) * petting;
        p.x += 2 * petting;
        p.y += 1.5 * petting;
        break;
      }
      case 'scratch': {
        const wary = bell(q, 0.36, 0.38, 0.46, 0.47) * k;
        const jolt = bell(q, 0.47, 0.474, 0.5, 0.55) * k;
        const hurt = smoothstep(0.52, 0.58, q) * k;
        blend(p, wide, 0.7 * wary);
        p.slant += 10 * wary;
        p.x -= 1.5 * wary;
        blend(p, wide, jolt);
        p.y -= 5 * jolt;
        p.x -= 4 * jolt;
        p.stretch += 0.08 * jolt;
        blend(p, sad, hurt);
        p.pear += 0.25 * hurt;
        p.y -= 1.6 * Math.max(0, Math.sin(e / 230)) * hurt;
        eyesOn(p, 24, 8, hurt * (1 - smoothstep(0.64, 0.7, q)));
        break;
      }
      case 'snub': {
        const snubbed = bell(q, 0.36, 0.37, 0.43, 0.45) * k;
        const coax = bell(q, 0.44, 0.47, 0.57, 0.6) * k;
        const lonely = smoothstep(0.6, 0.78, q) * k;
        blend(p, wide, 0.6 * snubbed);
        p.slant += 6 * snubbed;
        blend(p, happy, 0.6 * coax);
        p.rot += 8 * coax;
        p.x += 2 * coax;
        p.blush = Math.max(p.blush, 0.5 * coax);
        blend(p, sad, 0.9 * lonely);
        p.pear += 0.3 * lonely;
        p.lid = Math.max(p.lid, 0.2 * smoothstep(0.84, 0.9, q) * k);
        break;
      }
      case 'nap': {
        const uhoh = bell(q, 0.28, 0.3, 0.33, 0.34) * k;
        const leap = bell(q, 0.34, 0.36, 0.41, 0.42) * k;
        const land = bell(q, 0.42, 0.424, 0.45, 0.5) * k;
        const frozen = smoothstep(0.42, 0.46, q) * k;
        const melt = smoothstep(0.66, 0.74, q) * k;
        blend(p, wide, Math.max(0.6 * uhoh, leap));
        p.slant += 6 * uhoh;
        p.stretch -= 0.07 * land;
        p.y += 2.5 * land;
        // Not daring to move a muscle.
        p.rot *= 1 - frozen;
        p.x *= 1 - frozen;
        p.gazeY = lerp(p.gazeY, -1, frozen);
        p.gazeX = lerp(p.gazeX, 0, frozen);
        blend(p, wide, 0.4 * frozen * (1 - melt));
        p.slant += 5 * frozen * (1 - melt);
        blend(p, happy, melt);
        p.blush = Math.max(p.blush, melt);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, emotes } = kit;
    catAt(q, e, v);
    kit.put(catKind, SPOT.x, SPOT.y, SPOT.rot, SPOT.scale, SPOT.opacity, SPOT.sx);

    // A careful hand, held out to it.
    const reaching = smoothstep(0.26, 0.34, q);
    if (q > 0.26 && q < 0.34) kit.hand(lerp(22, 33, reaching), lerp(9, 3, reaching));
    if (kit.once('neko', 0.11)) kit.letter('ねこ…!', -34, -30, -10);
    if (kit.once('nya', 0.21)) kit.letter('にゃ', 44, -8, 10);
    if (kit.once('aww', 0.17) && emotes.love) kit.spawn({ kind: 'heart', life: 1_200, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.6, scale1: 1.1 });
    const watching = bell(q, 0.12, 0.17, 0.27, 0.31);

    switch (v) {
      case 'purr': {
        if (q >= 0.34 && q < 0.7) kit.hand(35, 4, 2.6 * Math.sin(e / 110), Math.sin(e / 90));
        // A hand resting on it, stroking slowly.
        if (q > 0.82 && q < 0.96) kit.hand(24, 17, 2 * Math.sin(e / 400), 0);
        if (kit.once('goro1', 0.4) || kit.once('goro2', 0.58)) kit.letter('ゴロゴロ', 30, -16, 8);
        if (emotes.love && q > 0.38 && q < 0.7 && kit.every(700)) {
          kit.spawn({ kind: 'heart', life: 1_300, x: 20 * kit.flip(), y: -22, vx: 4 * kit.flip(), vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.3 });
        }
        if (emotes.sleep && q > 0.8 && kit.every(1_100)) {
          kit.spawn({ kind: 'z', life: 1_200, x: 30, y: 12, vx: 5, vy: -10, wobble: 2, wobbleRate: 3, scale0: 0.5, scale1: 1 });
        }
        if (kit.once('suya', 0.84)) kit.letter('すぴー', 40, 0, 8);
        return q > 0.34 && q < 0.72 ? mouth(0.35, 1) : q > 0.78 ? mouth(0.25, 1) : watching > 0.3 ? mouth(0.3, 1) : mouth(0.14, 0);
      }
      case 'scratch': {
        if (q >= 0.34 && q < 0.42) kit.hand(31, 0, 0, 0.7 * Math.sin(e / 40));
        else if (q >= 0.42 && q < 0.47) kit.hand(lerp(31, 34, smoothstep(0.42, 0.47, q)), 3);
        else if (q >= 0.47 && q < 0.55) kit.hand(22, -8, 1.8 * Math.sin(e / 24), 0);
        else if (q >= 0.55 && q < 0.95) kit.hand(28, 17, 1.2 * Math.sin(e / 70), 0);
        if (q > 0.48) kit.put('catScratch', 24, 12, 0, 0.9 * smoothstep(0.48, 0.5, q), 1 - smoothstep(0.92, 1, q));
        if (kit.once('shaa', 0.36)) {
          kit.letter('シャーッ!', 40, -26, 10);
          kit.sweat();
        }
        if (kit.once('bari', 0.47)) {
          kit.spawn({ kind: 'burst', life: 200, x: 28, y: 2, scale0: 0.25, scale1: 0.5 });
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
          kit.letter('バリッ', -32, -32, -10);
        }
        if (kit.once('uu', 0.6)) kit.letter('うぅ…', -32, -30, -10);
        if (q > 0.52 && q < 0.95 && kit.every(450)) kit.tear();
        const jolt = bell(q, 0.47, 0.474, 0.5, 0.55);
        return jolt > 0.1 ? mouth(0.7 * jolt, 0) : q > 0.52 ? mouth(0.2 + 0.06 * Math.sin(e / 60), 0) : q > 0.36 ? mouth(0.25, 0) : watching > 0.3 ? mouth(0.3, 1) : mouth(0.14, 0);
      }
      case 'snub': {
        if (q >= 0.34 && q < 0.44) kit.hand(33, -2);
        else if (q >= 0.44 && q < 0.6) kit.hand(25, 4, 3 * Math.sin(e / 110), 0);
        else if (q >= 0.6 && q < 0.86) kit.hand(lerp(30, 27, smoothstep(0.6, 0.8, q)), lerp(8, 15, smoothstep(0.6, 0.8, q)));
        if (kit.once('pui', 0.36)) kit.letter('ぷいっ', 44, -12, 10);
        if (kit.once('oide', 0.45)) kit.letter('おいで〜', -36, -30, -10);
        if (kit.once('suta', 0.62)) kit.letter('スタスタ', 40, 6, 8);
        if (kit.once('hyuu', 0.86)) {
          kit.letter('ひゅ〜', -34, -30, -10);
          if (emotes.manga) kit.spawn({ kind: 'gloom', life: 1_400, x: 0, y: -30, scale0: 1.1, scale1: 1.2 });
        }
        return q > 0.44 && q < 0.6 ? mouth(0.3, 0.6) : q > 0.36 && q < 0.44 ? mouth(0.3, 0) : q > 0.6 ? mouth(0.12, 0) : watching > 0.3 ? mouth(0.3, 1) : mouth(0.14, 0);
      }
      case 'nap': {
        if (q > 0.42 && q < 0.56) {
          // Hovering by its head, not daring to touch.
          kit.hand(-22, -14, 0, 0.6 * Math.sin(e / 50));
          kit.hand(22, -14, 0, 0.6 * Math.cos(e / 50));
        } else if (q >= 0.56 && q < 0.96) {
          kit.hand(-28, 7);
          kit.hand(28, 7);
        }
        if (kit.once('pyon', 0.34)) kit.letter('ぴょん', 40, -20, 10);
        if (kit.once('pofu', 0.42)) {
          kit.spawn({ kind: 'dust', life: 380, x: 0, y: -26, vx: -10, vy: -6, scale0: 0.5, scale1: 1.1 });
          kit.letter('ぽふっ', -32, -36, -10);
        }
        if (kit.once('sweat', 0.5)) kit.sweat();
        if (kit.once('suya', 0.62)) kit.letter('すやぁ…', 28, -44, 8);
        if (emotes.sleep && q > 0.62 && kit.every(900)) {
          kit.spawn({ kind: 'z', life: 1_200, x: 10, y: -40, vx: 6, vy: -10, wobble: 2, wobbleRate: 3, scale0: 0.5, scale1: 1 });
        }
        if (emotes.love && kit.once('heart', 0.76)) kit.spawn({ kind: 'heart', life: 1_300, x: -22, y: -20, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
        const land = bell(q, 0.42, 0.424, 0.45, 0.5);
        return land > 0.1 ? mouth(0.5 * land, 0) : q > 0.66 ? mouth(0.22, 1) : q > 0.44 ? mouth(0.1, 0) : watching > 0.3 ? mouth(0.3, 1) : mouth(0.14, 0);
      }
    }
    return hush();
  },
};
