/**
 * The built-in pastime `cards`, written against the kit (`../pastime-kit.ts`).
 *
 * A house of cards on the ledge beside it, built one careful card at a time
 * from a little deck on the floor. It stands; or the very last card brings it
 * down; or a sneeze builds while it holds a card and blows the lot away; or
 * it holds its breath, sets the last one, and tiptoes off before breathing out.
 */
import { blend, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, MOUTH, type PastimeDef, type PastimeStage } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import { groundX, groundY, HUSH, NONE, pulse, say, sparkle } from './stage-helpers';

const HOUSE_X = 40;

const HOUSE_Y = 26;

/** Bigger than life, like every prop it holds. */
const HOUSE_SCALE = 1.3;

const DECK_X = 18;

const DECK_Y = 24.4;

/** Where each placement goes, in the house's own coordinates: two pairs, then the top two. */
const SLOT_X: readonly number[] = [-6.6, 6.6, -1.6, 1.6];

const SLOT_Y: readonly number[] = [-5.5, -5.5, -18.4, -18.4];

const SLOT_LEAN: readonly number[] = [0, 0, -20, 20];

const HOUSE_KINDS: readonly SpriteKind[] = ['cardsOne', 'cardsTwo', 'cardsThree', 'cardsHouse'];

/** When each card is set down, and how long the trip to set it takes. */
const CARD_AT: Record<string, readonly number[]> = {
  stands: [0.14, 0.28, 0.44, 0.6],
  collapse: [0.14, 0.27, 0.4, 0.56],
  sneeze: [0.13, 0.26],
  breath: [0.1, 0.2, 0.3, 0.58],
};

const CARD_TAKES: Record<string, readonly number[]> = {
  stands: [0.1, 0.1, 0.12, 0.12],
  collapse: [0.1, 0.1, 0.1, 0.12],
  sneeze: [0.1, 0.1],
  breath: [0.08, 0.08, 0.08, 0.24],
};

const CARD = { x: 0, y: 0, lean: 0, carrying: false, settling: 0, built: 0 };

/** Its right hand, the card in it, and how many are in place. `hx`, `hy` are where the house stands. */
function cardHand(q: number, v: string, hx: number, hy: number, dx: number, dy: number): typeof CARD {
  const times = CARD_AT[v] ?? NONE;
  const takes = CARD_TAKES[v] ?? NONE;
  CARD.x = 24;
  CARD.y = 13;
  CARD.lean = 0;
  CARD.carrying = false;
  CARD.settling = 0;
  CARD.built = 0;
  for (let i = 0; i < times.length; i++) {
    const t = times[i] ?? 0;
    const take = takes[i] ?? 0.1;
    if (q >= t) CARD.built = i + 1;
    const u = (q - t + take) / take;
    if (u < 0 || u > 1.25) continue;
    const sx = hx + HOUSE_SCALE * (SLOT_X[i] ?? 0);
    const sy = hy + HOUSE_SCALE * (SLOT_Y[i] ?? 0);
    const fetch = smoothstep(0, 0.25, u);
    const lift = smoothstep(0.25, 0.5, u);
    const lower = smoothstep(0.5, 1, u);
    const away = smoothstep(1.05, 1.25, u);
    const x = lerp(lerp(lerp(24, dx, fetch), sx, lift), sx, lower);
    const y = lerp(lerp(lerp(13, dy - 2, fetch), sy - 11, lift), sy, lower);
    CARD.x = lerp(x, 24, away);
    CARD.y = lerp(y, 13, away);
    CARD.lean = SLOT_LEAN[i] ?? 0;
    CARD.carrying = u > 0.25 && u < 1;
    CARD.settling = bell(u, 0.5, 0.6, 1, 1.02);
  }
  return CARD;
}

export const cardsPastime: PastimeDef = {
  ms: 10_400,
  versions: [
    { name: 'stands', feelings: ['proud', 'joy', 'relieved'], weight: 2 },
    { name: 'collapse', feelings: ['shock', 'cry', 'angry', 'sad'] },
    { name: 'sneeze', feelings: ['embarrassed', 'shock', 'sulk'] },
    { name: 'breath', feelings: ['relieved', 'proud', 'smug'] },
  ],
  leans: { evening: 1.6, night: 1.2, stressed: 0.4, tired: 0.6, happy: 1.2 },

  pose(p, { q, e, v, k }) {
    // Steady hands, steady eyes, tongue between its teeth.
    const c = cardHand(q, v, HOUSE_X, HOUSE_Y, DECK_X, DECK_Y);
    const intent = bell(q, 0.04, 0.08, v === 'breath' ? 0.6 : 0.58, v === 'breath' ? 0.62 : 0.62) * k;
    p.gazeX = lerp(p.gazeX, clamp((c.x - 4) / 30, -1, 1), intent);
    p.gazeY = lerp(p.gazeY, clamp(c.y / 26, -1, 1), intent);
    p.slant -= 6 * intent;
    p.lid = Math.max(p.lid, 0.2 * intent);
    p.rot *= 1 - 0.8 * c.settling * k;
    switch (v) {
      case 'stands': {
        const still = bell(q, 0.6, 0.62, 0.68, 0.7) * k;
        blend(p, wide, 0.6 * still);
        const proud = smoothstep(0.72, 0.77, q) * k;
        blend(p, happy, proud);
        p.stretch += 0.05 * proud;
        p.y -= 3 * Math.abs(Math.sin(e / 150)) * proud;
        p.blush = Math.max(p.blush, 0.6 * proud);
        break;
      }
      case 'collapse': {
        const wobble = bell(q, 0.56, 0.58, 0.66, 0.67) * k;
        blend(p, wide, 0.8 * wobble);
        p.slant += 10 * wobble;
        p.x += 0.6 * Math.sin(e / 40) * wobble;
        const crash = bell(q, 0.67, 0.675, 0.76, 0.8) * k;
        blend(p, wide, crash);
        p.y -= 4 * bell(q, 0.67, 0.675, 0.7, 0.74) * k;
        p.stretch += 0.06 * crash;
        const gone = smoothstep(0.8, 0.87, q) * k;
        blend(p, sad, gone);
        p.pear += 0.35 * gone;
        p.gazeX = lerp(p.gazeX, 0.6, gone);
        p.gazeY = lerp(p.gazeY, 0.8, gone);
        break;
      }
      case 'sneeze': {
        // Three gasps that build, then a breath held, then not held.
        const gasp = Math.max(bell(q, 0.36, 0.4, 0.42, 0.44), bell(q, 0.45, 0.49, 0.51, 0.53), bell(q, 0.57, 0.61, 0.62, 0.64)) * k;
        blend(p, squeeze, 0.6 * gasp);
        p.slant += 10 * gasp;
        p.stretch += 0.07 * gasp;
        p.rot -= 7 * gasp;
        p.y -= 2 * gasp;
        blend(p, halfLid, 0.6 * bell(q, 0.53, 0.54, 0.56, 0.57) * k);
        const achoo = bell(q, 0.64, 0.65, 0.7, 0.76) * k;
        blend(p, squeeze, achoo);
        p.stretch -= 0.1 * achoo;
        p.rot += 14 * achoo;
        p.y += 4 * achoo;
        const after = smoothstep(0.76, 0.84, q) * k;
        blend(p, wide, 0.5 * after * (1 - smoothstep(0.86, 0.92, q)));
        blend(p, happy, 0.5 * smoothstep(0.86, 0.92, q) * k);
        p.blush = Math.max(p.blush, 0.9 * after);
        p.gazeX = lerp(p.gazeX, 0.8, after);
        break;
      }
      default: {
        // Cheeks puffed, going redder and redder.
        const holding = bell(q, 0.33, 0.37, 0.84, 0.87) * k;
        p.stretch -= 0.07 * holding;
        p.blush = Math.max(p.blush, smoothstep(0.33, 0.8, q) * holding);
        blend(p, squeeze, 0.35 * holding * bell(q, 0.4, 0.45, 0.56, 0.6));
        const freeze = bell(q, 0.58, 0.59, 0.62, 0.64) * k;
        blend(p, wide, freeze);
        // Tiptoeing off, eyes on it all the way.
        const tiptoe = smoothstep(0.64, 0.84, q);
        p.x -= 13 * tiptoe * k;
        p.y -= 1.6 * Math.abs(Math.sin(e / 110)) * bell(q, 0.64, 0.66, 0.82, 0.84) * k;
        const watch = bell(q, 0.62, 0.64, 0.86, 0.88) * k;
        p.gazeX = lerp(p.gazeX, 0.85, watch);
        p.gazeY = lerp(p.gazeY, 0.35, watch);
        const phew = smoothstep(0.86, 0.9, q) * k;
        blend(p, happy, phew);
        p.stretch += 0.05 * phew;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v } = kit;
    const hx = groundX(kit, HOUSE_X);
    const hy = groundY(kit, HOUSE_Y);
    const dx = groundX(kit, DECK_X);
    const dy = groundY(kit, DECK_Y);
    const c = cardHand(q, v, hx, hy, dx, dy);
    let built = c.built;
    let cx = c.x;
    let cy = c.y;
    let lean = c.lean;
    let carrying = c.carrying;
    let mouth: PastimeStage = c.settling > 0.2 ? say(0.12, 0) : HUSH;
    let houseRot = 0;
    let fallen = false;

    // The deck, lying on the floor.
    kit.put('playingCard', dx, dy - 1.4, 90, 1.2, 1, 0.34);
    kit.put('playingCard', dx + 0.6, dy - 2.8, 90, 1.2, 1, 0.34);

    switch (v) {
      case 'stands': {
        houseRot = 2.2 * Math.sin(e / 70) * bell(q, 0.6, 0.61, 0.64, 0.68);
        if (pulse(kit, 0.14, 0.6, 3, 0)) kit.letter('そーっ', -34, -30, -10);
        if (kit.once('jan', 0.73)) {
          sparkle(kit, hx, hy - 18, 4, 22);
          kit.letter('じゃーん', -38, -34, -10);
        }
        if (q > 0.72) {
          kit.hand(-27, -16);
          kit.hand(27, -16);
          cx = 99;
        }
        if (q > 0.73) mouth = say(0.5, 1);
        break;
      }
      case 'collapse': {
        const wobble = bell(q, 0.56, 0.58, 0.66, 0.67);
        houseRot = (2 + 5 * smoothstep(0.58, 0.66, q)) * Math.sin(e / 65) * wobble;
        fallen = q >= 0.67;
        if (kit.once('aa', 0.6)) kit.letter('あ、あ…', -36, -30, -10);
        if (kit.once('crash', 0.67)) {
          for (let i = 0; i < 7; i++) {
            kit.spawn({
              kind: 'playingCard',
              life: 760,
              x: hx - 12 + 4 * i,
              y: hy - 8 - 14 * kit.random(),
              vx: -12 + 12 * i,
              vy: -40 - 30 * kit.random(),
              gravity: 170,
              spin: (kit.random() - 0.5) * 700,
              scale0: 1,
              scale1: 0.9,
            });
          }
          kit.letter('バサバサッ', -40, -32, -10);
        }
        if (kit.once('sweat', 0.72)) kit.sweat();
        if (kit.once('gloom', 0.84) && kit.emotes.manga) kit.spawn({ kind: 'gloom', life: 1_400, x: 0, y: -36, scale0: 0.9, scale1: 1 });
        if (wobble > 0.1) kit.hand(26, 2, 1.2 * Math.sin(e / 45));
        const crash = bell(q, 0.67, 0.675, 0.76, 0.8);
        if (crash > 0.1) mouth = say(0.75 * crash, 0);
        else if (wobble > 0.1) mouth = say(0.3, 0);
        else if (q > 0.8) mouth = say(0.15, 0);
        break;
      }
      case 'sneeze': {
        // The third card, held over its spot, trembling with the sneeze to come.
        if (q > 0.3 && q < 0.64) {
          const reach = smoothstep(0.3, 0.36, q);
          cx = lerp(24, hx + HOUSE_SCALE * (SLOT_X[2] ?? 0), reach);
          cy = lerp(13, hy + HOUSE_SCALE * (SLOT_Y[2] ?? 0) - 8, reach);
          lean = -20;
          carrying = true;
          cx += 0.7 * Math.sin(e / 33) * smoothstep(0.4, 0.6, q);
        }
        fallen = q >= 0.645;
        if (kit.once('ha1', 0.37)) kit.letter('は…', 26, -32, 6);
        if (kit.once('ha2', 0.46)) kit.letter('はっ…', 28, -34, 10);
        if (kit.once('fu', 0.54)) kit.letter('ふぅ', -32, -30, -8);
        if (kit.once('ha3', 0.58)) kit.letter('はっ…', 26, -34, 10);
        if (kit.once('achoo', 0.645)) {
          kit.letter('くしゅん!', -38, -34, -12);
          for (let i = 0; i < 6; i++) {
            kit.spawn({
              kind: 'playingCard',
              life: 900,
              x: hx - 12 + 5 * i,
              y: hy - 6 - 16 * kit.random(),
              vx: 40 + 30 * kit.random(),
              vy: -50 - 30 * kit.random(),
              gravity: 90,
              spin: 300 + 400 * kit.random(),
              scale0: 1,
              scale1: 0.9,
            });
          }
          for (const side of [-1, 1]) {
            kit.spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * side, y: MOUTH.y + 2, vx: 30, vy: 4 * side, scale0: 0.7, scale1: 1.4 });
          }
        }
        if (kit.once('sweat', 0.8)) kit.sweat();
        // A hand over its mouth, trying to hold it in.
        if (q > 0.47 && q < 0.6) kit.hand(-3, 13);
        if (q > 0.82 && q < 0.97) kit.hand(4, 9, 1.2 * Math.sin(e / 70));
        const gasp = Math.max(bell(q, 0.36, 0.4, 0.42, 0.44), bell(q, 0.45, 0.49, 0.51, 0.53), bell(q, 0.57, 0.61, 0.62, 0.64));
        const achoo = bell(q, 0.64, 0.65, 0.7, 0.76);
        if (achoo > 0.05) mouth = say(0.95 * achoo, 0.2);
        else if (gasp > 0.05) mouth = say(0.5 * gasp, 0);
        break;
      }
      default: {
        houseRot = 1.6 * Math.sin(e / 60) * bell(q, 0.58, 0.59, 0.62, 0.64);
        if (kit.once('mu', 0.34)) kit.letter('むぐっ', -34, -30, -10);
        if (kit.once('sweat1', 0.48) || kit.once('sweat2', 0.56)) kit.sweat();
        if (pulse(kit, 0.66, 0.84, 3, 0)) kit.letter('そろ〜', 30, -28, 10);
        if (kit.once('puha', 0.87)) {
          for (const side of [-1, 1]) {
            kit.spawn({ kind: 'puff', life: 700, x: MOUTH.x + 6 * side, y: MOUTH.y, vx: 18 * side, vy: -6, scale0: 0.8, scale1: 1.6 });
          }
          kit.letter('ぷはーっ', -38, -32, -10);
          sparkle(kit, hx, hy - 18, 4, 22);
        }
        if (q > 0.64 && q < 0.86) {
          kit.hand(-20, 18, 0, -1.2 * Math.abs(Math.sin(e / 110)));
          kit.hand(20, 18, 0, -1.2 * Math.abs(Math.cos(e / 110)));
          cx = 99;
        }
        const phew = bell(q, 0.86, 0.88, 0.94, 0.98);
        if (phew > 0.1) mouth = say(0.5 * phew, 0.4);
        else if (q > 0.94) mouth = say(0.4, 1);
        else if (q > 0.34 && q < 0.86) mouth = HUSH;
        break;
      }
    }

    if (fallen) {
      if (v === 'collapse') kit.put('cardsHeap', hx, hy, 0, HOUSE_SCALE * smoothstep(0.67, 0.69, q));
    } else if (built > 0) {
      built = Math.min(built, HOUSE_KINDS.length);
      kit.put(HOUSE_KINDS[built - 1] ?? 'cardsOne', hx, hy, houseRot, HOUSE_SCALE);
    }
    if (carrying && !fallen) kit.put('playingCard', cx, cy, lean, HOUSE_SCALE, 1, 0.55);
    if (cx < 90) kit.hand(cx + 2, cy + 3);
    return mouth;
  },
};
