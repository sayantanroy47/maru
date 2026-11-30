/** The built-in pastime `cube`, written against the kit (`../pastime-kit.ts`). */
import { blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, MOUTH, type PastimeDef } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';
import { blip, eyesOn, hush, mouth, place, SPOT } from './stage-helpers';

/** How long it twists for, in each version. */
const TWIST_UNTIL: Record<string, number> = { solved: 0.66, oneoff: 0.66, apart: 0.62, peel: 0.46, fluke: 0 };

const cubeTwisting = (q: number, v: string): number => {
  const until = TWIST_UNTIL[v] ?? 0;
  return until > 0 ? bell(q, 0.14, 0.17, until - 0.02, until) : 0;
};

/** Drawn big, the way a chibi character holds things. */
const CUBE_SIZE = 1.15;

/** How it holds the cube this frame: set by `cubeAt`. */
let cubeHands: 'sides' | 'up' | 'under' | 'empty' | 'none' = 'sides';

/** Which drawing of the cube, and where (in SPOT). Null once it has come apart. */
function cubeAt(q: number, e: number, v: string): SpriteKind | null {
  const twisting = cubeTwisting(q, v);
  const fever = twisting * smoothstep(0.2, (TWIST_UNTIL[v] ?? 0.6) - 0.04, q);
  // Two scrambles, flicked between ever faster while it twists.
  const period = lerp(150, 60, fever);
  const inspect = bell(q, 0.05, 0.08, 0.13, 0.16);
  let kind: SpriteKind = twisting > 0.3 && Math.floor(e / period) % 2 === 1 ? 'cubeTwisted' : 'cubeMixed';
  place(0, 18, 4 * Math.sin(e / 700) + 26 * Math.sin((q - 0.05) * 40) * inspect + 9 * Math.sin(e / 70) * twisting, CUBE_SIZE, 1, 1 - 0.18 * Math.abs(Math.sin(e / 55)) * twisting);
  cubeHands = 'sides';
  switch (v) {
    case 'solved':
    case 'oneoff': {
      if (q < 0.66) break;
      kind = v === 'solved' ? 'cubeSolved' : 'cubeAlmost';
      const lift = bell(q, 0.71, 0.74, v === 'solved' ? 0.96 : 0.74, v === 'solved' ? 1 : 0.77);
      place(0, lerp(18, -44, lift), 0, CUBE_SIZE);
      if (v === 'oneoff' && q > 0.83) {
        // Shaken, hard.
        SPOT.x = 3.5 * Math.sin(e / 23);
        SPOT.rot = 18 * Math.sin(e / 31);
      }
      if (lift > 0.5) cubeHands = 'up';
      break;
    }
    case 'apart': {
      if (q > 0.48 && q < 0.62) {
        SPOT.scale = CUBE_SIZE * (1 + 0.07 * Math.sin(e / 28));
        SPOT.sx = 1 + 0.08 * Math.sin(e / 21);
      }
      if (q >= 0.62) {
        // Its hands stay where the cube was, for a moment.
        cubeHands = q < 0.8 ? 'empty' : 'none';
        return null;
      }
      break;
    }
    case 'peel': {
      // Picking at the corners.
      if (q > 0.64 && q < 0.82) SPOT.rot = 6 * Math.sin(e / 90);
      if (q >= 0.8) kind = 'cubeCheat';
      if (q >= 0.82) {
        const show = smoothstep(0.82, 0.86, q);
        place(lerp(0, 27, show), lerp(18, 4, show), lerp(0, -8, show), lerp(CUBE_SIZE, 1, show));
        if (show > 0.5) cubeHands = 'under';
      }
      break;
    }
    case 'fluke': {
      const flick = blip(q, 0.25, 0.03);
      if (q >= 0.26) kind = 'cubeSolved';
      SPOT.rot += 30 * flick;
      SPOT.sx = 1 - 0.5 * flick;
      if (q > 0.46) {
        // Held up, trembling, in disbelief.
        const lift = smoothstep(0.46, 0.54, q);
        place(0.8 * Math.sin(e / 28) * lift, lerp(18, -44, lift), 2 * Math.sin(e / 40) * lift, CUBE_SIZE);
        if (lift > 0.5) cubeHands = 'up';
      }
      break;
    }
  }
  return kind;
}

const CUBE_BITS: readonly SpriteKind[] = ['cubeBitA', 'cubeBitB', 'cubeBitC'];

const STICKERS: readonly SpriteKind[] = ['cubeStickerA', 'cubeStickerB', 'cubeStickerC'];

export const cubePastime: PastimeDef = {
  ms: 9_000,
  versions: [
    { name: 'solved', feelings: ['proud', 'joy', 'excited'], weight: 2 },
    { name: 'oneoff', feelings: ['angry', 'sulk', 'cry'] },
    { name: 'apart', feelings: ['shock', 'embarrassed', 'laugh'] },
    { name: 'peel', feelings: ['smug', 'mischief', 'proud'] },
    { name: 'fluke', feelings: ['awe', 'shock', 'smug'] },
  ],
  leans: { evening: 1.4, night: 1.2, stressed: 1.4, tired: 0.5 },

  pose(p, { q, e, v, k }) {
    const inspect = bell(q, 0.05, 0.08, 0.13, 0.16) * k;
    const twisting = cubeTwisting(q, v) * k;
    // Turning it over to see how bad it is.
    p.gazeY = lerp(p.gazeY, 0.8, Math.max(inspect, twisting));
    p.gazeX = lerp(p.gazeX, 0.4 * Math.sin(e / 300), inspect);
    p.slant += 6 * inspect;
    // Twisting: eyes narrowed, faster and faster.
    const fever = twisting * smoothstep(0.2, (TWIST_UNTIL[v] ?? 0.6) - 0.04, q);
    blend(p, fierce, 0.35 * twisting + 0.5 * fever);
    p.x += (0.5 + 1.2 * fever) * Math.sin(e / 33) * twisting;
    p.y += 1.2 * twisting;

    switch (v) {
      case 'solved':
      case 'oneoff': {
        const click = bell(q, 0.66, 0.665, 0.7, 0.72) * k;
        const lift = bell(q, 0.71, 0.74, v === 'solved' ? 0.96 : 0.74, v === 'solved' ? 1 : 0.76) * k;
        blend(p, wide, click);
        p.y -= 2 * click;
        blend(p, happy, lift);
        p.stretch += 0.08 * lift;
        p.y -= 4 * lift;
        p.blush = Math.max(p.blush, 0.6 * lift);
        if (v === 'oneoff') {
          const proud = bell(q, 0.7, 0.72, 0.74, 0.76) * k;
          blend(p, happy, proud);
          const notice = bell(q, 0.76, 0.78, 0.82, 0.83) * k;
          const twitch = bell(q, 0.8, 0.81, 0.83, 0.84) * k;
          const rage = smoothstep(0.83, 0.86, q) * k;
          blend(p, wide, notice);
          eyesOn(p, -4, 18, notice);
          p.y += 2 * notice;
          // One eye twitching.
          p.asym = lerp(p.asym, Math.sin(e / 22) > 0 ? 0.8 : -0.2, twitch);
          blend(p, fierce, rage);
          p.x += 2.6 * Math.sin(e / 24) * rage;
          p.stretch += 0.05 * Math.sin(e / 50) * rage;
          p.blush = Math.max(p.blush, rage);
          eyesOn(p, 0, 16, rage);
        }
        break;
      }
      case 'apart': {
        const strain = bell(q, 0.48, 0.52, 0.6, 0.62) * k;
        const pop = bell(q, 0.62, 0.625, 0.7, 0.76) * k;
        const bonk = blip(q, 0.71, 0.05) * k;
        const after = smoothstep(0.78, 0.84, q) * k;
        blend(p, fierce, strain);
        p.x += 1.8 * Math.sin(e / 26) * strain;
        p.stretch -= 0.06 * strain;
        p.blush = Math.max(p.blush, 0.7 * strain);
        blend(p, wide, pop);
        p.y -= 4 * pop;
        p.stretch += 0.08 * pop;
        blend(p, squeeze, bonk);
        p.y += 2 * bonk;
        blend(p, sad, 0.8 * after);
        eyesOn(p, 0, 26, after);
        p.pear += 0.25 * after;
        break;
      }
      case 'peel': {
        const glare = bell(q, 0.46, 0.48, 0.52, 0.54) * k;
        const sigh = bell(q, 0.53, 0.55, 0.56, 0.58) * k;
        const shifty = bell(q, 0.57, 0.59, 0.66, 0.68) * k;
        const peeling = bell(q, 0.66, 0.68, 0.8, 0.82) * k;
        const smug = smoothstep(0.82, 0.86, q) * k;
        blend(p, fierce, glare);
        blend(p, halfLid, sigh);
        p.pear += 0.2 * sigh;
        blend(p, halfLid, 0.8 * shifty);
        p.gazeX = lerp(p.gazeX, q < 0.625 ? -0.95 : 0.95, shifty);
        p.gazeY = lerp(p.gazeY, 0, shifty);
        p.x += 1.5 * shifty * (q < 0.625 ? -1 : 1);
        p.gazeY = lerp(p.gazeY, 0.8, peeling);
        p.slant -= 5 * peeling;
        p.lid = Math.max(p.lid, 0.3 * peeling);
        blend(p, halfLid, 0.85 * smug);
        p.rot -= 7 * smug;
        p.pear -= 0.2 * smug;
        eyesOn(p, 30, -10, smug);
        break;
      }
      case 'fluke': {
        const bored = bell(q, 0.16, 0.2, 0.4, 0.42) * k;
        const notice = bell(q, 0.4, 0.42, 0.43, 0.44) * k;
        const jump = bell(q, 0.44, 0.445, 0.48, 0.52) * k;
        const awe = smoothstep(0.5, 0.56, q) * k;
        blend(p, halfLid, 0.9 * bored);
        p.gazeX = lerp(p.gazeX, -0.7, bored * smoothstep(0.27, 0.3, q));
        p.gazeY = lerp(p.gazeY, -0.4, bored * smoothstep(0.27, 0.3, q));
        p.rot -= 4 * bored;
        eyesOn(p, 0, 20, notice);
        blend(p, wide, Math.max(jump, 0.7 * awe));
        p.y -= 6 * jump;
        p.stretch += 0.08 * jump;
        eyesOn(p, 0, -34, awe);
        p.x += 0.8 * Math.sin(e / 30) * awe;
        p.blush = Math.max(p.blush, 0.7 * awe);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, emotes } = kit;
    const twisting = cubeTwisting(q, v);
    const fever = twisting * smoothstep(0.2, (TWIST_UNTIL[v] ?? 0.6) - 0.04, q);
    const kind = cubeAt(q, e, v);
    if (kind) kit.put(kind, SPOT.x, SPOT.y, SPOT.rot, SPOT.scale, 1, SPOT.sx);
    switch (cubeHands) {
      case 'sides':
        kit.hand(-13.5, 20, 1.6 * Math.sin(e / 41) * twisting, 2 * Math.sin(e / 33) * twisting);
        kit.hand(13.5, 20, -1.6 * Math.sin(e / 37) * twisting, 2 * Math.cos(e / 29) * twisting);
        break;
      case 'up':
        kit.hand(SPOT.x - 12.5, SPOT.y + 2);
        kit.hand(SPOT.x + 12.5, SPOT.y + 2);
        break;
      case 'under':
        kit.hand(SPOT.x, SPOT.y + 12);
        break;
      case 'empty':
        kit.hand(-11, 20);
        kit.hand(11, 20);
        break;
      case 'none':
        break;
    }

    if (twisting > 0.3 && kit.every(lerp(320, 140, fever), 'dust')) {
      kit.spawn({ kind: 'dust', life: 300, x: 13 * kit.flip(), y: 10, vx: 10 * kit.flip(), vy: -10, scale0: 0.5, scale1: 1 });
    }
    if (twisting > 0 && (kit.once('kacha1', 0.18) || kit.once('kacha2', 0.36))) kit.letter('カチャカチャ', -38, -30, -10);

    switch (v) {
      case 'solved':
      case 'oneoff': {
        if (kit.once('click', 0.66)) {
          kit.letter('カチッ', 30, -30, 10);
          kit.spawn({ kind: 'glint', life: 460, x: 12, y: 6, scale0: 0.5, scale1: 1.3, spin: 160 });
        }
        if (kit.once('done', 0.73)) {
          kit.letter('できた!', 28, -36, 10);
          if (emotes.celebrate) {
            for (let i = 0; i < 4; i++) kit.spawn({ kind: i % 2 ? 'glint' : 'spark', life: 620, x: -24 + 16 * i, y: -56 - 6 * (i % 2), scale0: 0.6, scale1: 1.6, spin: 200 });
          }
        }
        if (v === 'solved') {
          if (q > 0.76 && emotes.celebrate && kit.every(380)) {
            kit.spawn({ kind: 'glint', life: 520, x: -16 + 32 * kit.random(), y: -58 + 18 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
          }
          if (kit.once('sweat', 0.55)) kit.sweat();
        } else {
          if (kit.once('n', 0.78)) kit.letter('ん?', -30, -32, -10);
          if (kit.once('wrong', 0.8)) kit.spawn({ kind: 'question', life: 900, x: -14, y: 2, vy: -4, scale0: 0.3, scale1: 0.4 });
          if (kit.once('muki', 0.84)) kit.letter('ムキーッ!', 28, -36, 12);
          if (emotes.manga && q > 0.84 && kit.every(420)) {
            kit.spawn({ kind: 'anger', life: 700, x: kit.flip() * 20, y: -24, scale0: 0.7, scale1: 1.1 });
          }
          if (q > 0.83) return mouth(0.55 + 0.15 * Math.sin(e / 40), 0);
          if (q > 0.76) return mouth(0.2, 0);
        }
        const click = bell(q, 0.66, 0.665, 0.7, 0.72);
        return click > 0.1 ? mouth(0.4, 0) : q > 0.72 ? mouth(0.55, 1) : mouth(0.14 + 0.06 * twisting, 0);
      }
      case 'apart': {
        if (kit.once('bara', 0.62)) {
          kit.spawn({ kind: 'burst', life: 260, x: 0, y: 14, scale0: 0.6, scale1: 1.2 });
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2;
            kit.spawn({
              kind: CUBE_BITS[i % 3] ?? 'cubeBitA',
              life: 900,
              x: 6 * Math.cos(a),
              y: 14 + 6 * Math.sin(a),
              vx: 46 * Math.cos(a),
              vy: -40 + 30 * Math.sin(a),
              gravity: 150,
              spin: (i % 2 ? 1 : -1) * 400,
              scale0: 1,
              scale1: 0.9,
            });
          }
          kit.letter('バラバラッ', 30, -34, 10);
        }
        if (kit.once('rain', 0.7)) {
          // The ones that went straight up come down on its head.
          for (let i = 0; i < 2; i++) {
            kit.spawn({ kind: CUBE_BITS[i] ?? 'cubeBitA', life: 700, x: -6 + 12 * i, y: -32, vx: (i ? 1 : -1) * 18, vy: -30, gravity: 160, spin: 300, scale0: 1, scale1: 0.9 });
          }
          kit.letter('コツッ', -32, -36, -10);
        }
        if (kit.once('sweat', 0.8)) kit.sweat();
        const pop = bell(q, 0.62, 0.625, 0.7, 0.76);
        return pop > 0.1 ? mouth(0.7 * pop, 0) : q > 0.8 ? mouth(0.14, 0) : mouth(0.14 + 0.1 * twisting, 0);
      }
      case 'peel': {
        if (q > 0.66 && q < 0.8 && kit.every(130)) {
          kit.spawn({ kind: STICKERS[Math.floor(kit.random() * 3)] ?? 'cubeStickerA', life: 600, x: 4 * kit.flip(), y: 10, vx: 26 * kit.flip(), vy: -26 - 10 * kit.random(), gravity: 120, spin: 300, scale0: 1, scale1: 0.8 });
        }
        if (kit.once('hmm', 0.5) && emotes.manga) kit.spawn({ kind: 'anger', life: 900, x: -20, y: -24, scale0: 0.7, scale1: 1 });
        if (kit.once('haa', 0.55)) {
          kit.spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
          kit.letter('はぁ…', 28, -30, 8);
        }
        if (kit.once('kyoro', 0.58)) kit.letter('キョロ キョロ', -38, -32, -10);
        if (kit.once('peri', 0.67)) kit.letter('ペリペリ', 30, -30, 10);
        if (kit.once('peta', 0.78)) kit.letter('ペタペタ', -34, -30, -10);
        if (kit.once('funfun', 0.86)) {
          kit.letter('ふふん', -32, -32, -10);
          kit.spawn({ kind: 'glint', life: 560, x: 30, y: -14, scale0: 0.6, scale1: 1.6, spin: 160 });
        }
        return q > 0.86 ? mouth(0.2, 1) : q > 0.54 && q < 0.58 ? mouth(0.3, 0) : mouth(0.14, 0);
      }
      case 'fluke': {
        if (emotes.celebrate && q > 0.52 && kit.every(300)) {
          kit.spawn({ kind: 'glint', life: 520, x: -18 + 36 * kit.random(), y: -56 + 18 * kit.random(), scale0: 0.4, scale1: 1.3, spin: 160 });
        }
        if (kit.once('click', 0.255)) kit.letter('カチッ', 30, -30, 10);
        if (kit.once('fuwa', 0.3)) {
          kit.spawn({ kind: 'puff', life: 800, x: MOUTH.x - 4, y: MOUTH.y, vx: -8, vy: -6, scale0: 0.6, scale1: 1.3 });
          kit.letter('ふぁ〜', -32, -30, -10);
        }
        if (kit.once('eh', 0.44)) {
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
          kit.letter('えっ!?', 28, -36, 10);
        }
        if (kit.once('masaka', 0.6)) kit.letter('まさか…', -36, -34, -10);
        const jump = bell(q, 0.44, 0.445, 0.48, 0.52);
        return jump > 0.1 ? mouth(0.7 * jump, 0) : q > 0.29 && q < 0.33 ? mouth(0.7, 0) : q > 0.52 ? mouth(0.35, 0.2) : hush();
      }
    }
    return hush();
  },
};
