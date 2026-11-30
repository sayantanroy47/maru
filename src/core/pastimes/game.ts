/** The built-in pastime `game`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, fierce, happy, sad, squeeze, wide } from '../expressions';
import { bell, type PastimeDef, MOUTH } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { lerp, smoothstep } from '../spring';

/** Confetti, in every colour there is. */
const CONFETTI: readonly SpriteKind[] = ['confettiA', 'confettiB', 'confettiC', 'confettiD'];

/** Rage quit: the three lost rounds, and which side the buzzer is lettered on. */
const BUZZERS = [
  ['boo0', 0.29, 1],
  ['boo1', 0.51, -1],
  ['boo2', 0.65, 1],
] as const;

export const gamePastime: PastimeDef = {
  ms: 9_000,
  versions: [
    { name: 'win', feelings: ['proud', 'joy', 'excited', 'smug'], weight: 4 },
    { name: 'lose', feelings: ['sad', 'angry', 'cry', 'sulk'], weight: 2 },
    // A new best: stunned stillness, then it goes off like a firework.
    { name: 'highscore', feelings: ['excited', 'awe', 'proud', 'joy'] },
    // Losing, losing, losing again: the console goes down.
    { name: 'ragequit', feelings: ['angry', 'sulk', 'no'] },
    // The battery dies at the worst moment.
    { name: 'battery', feelings: ['shock', 'cry', 'panic', 'sad'] },
  ],
  leans: { evening: 2, happy: 1.5, stressed: 0.6 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'highscore') {
      // Harder and harder, the last move, a long stunned beat, then off like a firework.
      const playing = (1 - smoothstep(0.56, 0.58, q)) * k;
      const push = smoothstep(0.2, 0.55, q);
      const stunned = bell(q, 0.57, 0.59, 0.74, 0.77) * k;
      const dawning = bell(q, 0.68, 0.72, 0.76, 0.78) * k;
      const elated = smoothstep(0.76, 0.8, q) * k;
      p.gazeY = lerp(p.gazeY, 0.85, Math.max(playing, stunned));
      p.gazeX = lerp(p.gazeX, 0.35 * Math.sin(e / 150), playing);
      p.slant -= (9 + 8 * push) * playing;
      p.lid = Math.max(p.lid, 0.2 * playing);
      p.x += (0.7 + 1.1 * push) * Math.sin(e / (55 - 20 * push)) * playing;
      p.y += 2 * push * playing;
      p.rot += 4 * Math.sin(e / 210) * playing;
      blend(p, squeeze, bell(q, 0.54, 0.555, 0.565, 0.58) * k);
      blend(p, wide, stunned);
      p.open += 0.2 * stunned;
      p.x += 0.7 * Math.sin(e / 26) * dawning;
      p.blush = Math.max(p.blush, Math.max(dawning, elated));
      blend(p, happy, elated);
      p.y -= 10 * Math.abs(Math.sin((q - 0.78) * Math.PI * 9)) * elated;
      p.stretch += 0.05 * Math.sin((q - 0.78) * Math.PI * 18) * elated;
      return;
    }
    if (v === 'ragequit') {
      const play = 1 - smoothstep(0.64, 0.68, q);
      const fury = smoothstep(0.26, 0.66, q);
      const mashing = bell(q, 0.52, 0.54, 0.62, 0.64);
      const mash = mashing * k;
      const flinch = Math.max(bell(q, 0.28, 0.29, 0.31, 0.34), bell(q, 0.5, 0.51, 0.53, 0.56), bell(q, 0.64, 0.65, 0.67, 0.7)) * k;
      const raise = bell(q, 0.66, 0.7, 0.73, 0.745) * k;
      const slam = bell(q, 0.74, 0.745, 0.78, 0.82) * k;
      const huff = smoothstep(0.8, 0.85, q) * k;
      p.gazeY = lerp(p.gazeY, 0.85, play * k);
      p.gazeX = lerp(p.gazeX, 0.35 * Math.sin(e / 150), play * k * (1 - mash));
      blend(p, fierce, (0.3 + 0.7 * fury) * play * k);
      p.slant -= 6 * fury * play * k;
      p.x += (0.7 + 2 * mashing) * Math.sin(e / (55 - 30 * mashing)) * play * k;
      blend(p, squeeze, flinch * 0.8);
      p.y += 2 * flinch;
      // Up over its head, and down.
      blend(p, fierce, raise);
      p.gazeY = lerp(p.gazeY, -0.7, raise);
      p.stretch += 0.08 * raise - 0.14 * slam;
      p.y += 4 * slam;
      blend(p, squeeze, slam);
      // Arms folded, eyes shut, turned away.
      p.open = lerp(p.open, 0, huff);
      p.dash = lerp(p.dash, 1.05, huff);
      p.w = lerp(p.w, 0.5, huff);
      p.arc = lerp(p.arc, 0.5, huff);
      p.slant -= 12 * huff;
      p.rot -= 9 * huff;
      p.gazeX = lerp(p.gazeX, -0.6, huff);
      p.pear += 0.15 * huff;
      return;
    }
    if (v === 'battery') {
      const playing = (1 - smoothstep(0.58, 0.6, q)) * k;
      const glance = bell(q, 0.31, 0.33, 0.37, 0.39) * k;
      const frantic = smoothstep(0.42, 0.56, q);
      const dead = bell(q, 0.585, 0.6, 0.66, 0.7) * k;
      const shake = bell(q, 0.61, 0.62, 0.66, 0.68) * k;
      const peer = bell(q, 0.67, 0.7, 0.75, 0.78) * k;
      const despair = smoothstep(0.76, 0.84, q) * k;
      p.gazeY = lerp(p.gazeY, 0.85, playing);
      p.gazeX = lerp(p.gazeX, 0.35 * Math.sin(e / 150), playing);
      p.slant -= 9 * playing * (1 - frantic);
      p.slant += 12 * playing * frantic;
      p.x += (0.7 + 0.9 * frantic) * Math.sin(e / (55 - 22 * frantic)) * playing;
      p.rot += 4 * Math.sin(e / 210) * playing;
      p.gazeX = lerp(p.gazeX, -0.8, glance);
      p.gazeY = lerp(p.gazeY, -0.8, glance);
      blend(p, wide, Math.max(glance * 0.6, dead));
      p.y -= 3 * bell(q, 0.585, 0.59, 0.61, 0.64) * k;
      p.gazeY = lerp(p.gazeY, 0.4, shake);
      p.rot += 6 * Math.sin(e / 60) * shake;
      p.gazeX = lerp(p.gazeX, 0.85, peer);
      p.gazeY = lerp(p.gazeY, -0.9, peer);
      p.slant += 10 * peer;
      p.rot -= 6 * peer;
      blend(p, sad, Math.max(shake * 0.5, despair));
      p.lid = Math.max(p.lid, 0.25 * despair);
      p.pear += 0.35 * despair;
      p.rot += 5 * despair;
      p.gazeY = lerp(p.gazeY, 0.9, despair);
      return;
    }
    const playing = 1 - smoothstep(0.76, 0.8, q);
    const ending = smoothstep(0.78, 0.84, q);
    p.gazeY = lerp(p.gazeY, 0.85, playing * k);
    p.gazeX = lerp(p.gazeX, 0.35 * Math.sin(e / 150), playing * k);
    p.slant -= 9 * playing * k;
    p.lid = Math.max(p.lid, 0.16 * playing * k);
    p.x += 0.7 * Math.sin(e / 55) * playing * k;
    p.rot += 4 * Math.sin(e / 210) * playing * k;
    if (v === 'win') {
      blend(p, happy, ending * k);
      p.y -= 6 * Math.abs(Math.sin((q - 0.8) * Math.PI * 12)) * ending * k;
      p.blush = Math.max(p.blush, 0.6 * ending * k);
    } else {
      blend(p, sad, ending * k);
      p.pear += 0.3 * ending * k;
      p.rot += 5 * ending * k;
    }
  },
  stage(kit) {
    const { q, e, v, now, size, emotes, put, once, every, spawn, letter, sweat, tear } = kit;
    if (v === 'highscore') {
      const playing = 1 - smoothstep(0.56, 0.58, q);
      const push = smoothstep(0.2, 0.55, q);
      const close = bell(q, 0.68, 0.7, 0.75, 0.77);
      const elated = smoothstep(0.765, 0.79, q);
      // Dead still while it sinks in, trembling as it does, then flung up high.
      const y = lerp(20, -30, elated) + (0.9 + push) * Math.sin(e / (50 - 16 * push)) * playing + 0.7 * Math.sin(e / 26) * close;
      put('console', 0, y, 6 * Math.sin(e / 210) * playing + 8 * Math.sin((q - 0.78) * 30) * elated, 1.05);
      const half = 17 * size;
      kit.hand(-half, y + 1, undefined, (1.2 + push) * Math.sin(e / 40) * playing);
      kit.hand(half, y + 1, undefined, (1.2 + push) * Math.cos(e / 33) * playing);
      if (playing > 0.5 && every(520 - 300 * push, 'taps')) {
        spawn({ kind: kit.flip() > 0 ? 'spark' : 'glint', life: 420, x: kit.flip() * (8 + 8 * kit.random()), y: 6, vy: -14, scale0: 0.5, scale1: 1.2, spin: 180 });
      }
      if (once('piko', 0.12)) letter('ピコピコ', -34, -30, -10);
      if (once('push', 0.4)) sweat();
      if (once('last', 0.555)) letter('いけっ', 28, -34, 10);
      if (once('stun', 0.6)) {
        spawn({ kind: 'glint', life: 900, x: 0, y: 4, scale0: 0.6, scale1: 2.4, spin: 60 });
        letter('…', 26, -32, 0);
      }
      if (once('record', 0.7)) letter('しんきろく!?', -38, -32, -10);
      if (once('boom', 0.78)) {
        for (let i = 0; i < 10; i++) {
          const kind = CONFETTI[i % CONFETTI.length] ?? 'confettiA';
          spawn({ kind, life: 1_300, x: -30 + 6.6 * i, y: -40, vx: -30 + 60 * kit.random(), vy: -30 - 20 * kit.random(), gravity: 60, spin: 400 * (kit.random() - 0.5), rot0: 90 * kit.random(), scale0: 1.2, scale1: 1 });
        }
        kit.ripple(now, 26, 70, 0.7, 520);
        letter('やったー!!', 26, -40, 10);
      }
      if (elated > 0.5 && every(300)) spawn({ kind: 'spark', life: 520, x: 30 * kit.flip(), y: -30, vy: -10, scale0: 0.6, scale1: 1.4, spin: 200 });
      const stunned = bell(q, 0.58, 0.6, 0.74, 0.77);
      return { mouth: elated > 0.2 ? [0.75 * elated, 1] : stunned > 0.1 ? [0.32 * stunned, 0] : null, head: null };
    }
    if (v === 'ragequit') {
      const play = 1 - smoothstep(0.64, 0.68, q);
      const mash = bell(q, 0.52, 0.54, 0.62, 0.64);
      const raise = smoothstep(0.66, 0.685, q);
      const slam = smoothstep(0.735, 0.76, q);
      // Over its head, then thrown down, a bounce, and it lies there.
      const bounce = 6 * Math.abs(Math.sin((q - 0.76) * 40)) * (1 - smoothstep(0.76, 0.86, q)) * (q > 0.76 ? 1 : 0);
      const cx = lerp(0, 22, slam);
      const cy = lerp(lerp(20, -26, raise), 26, slam) - bounce + (0.9 + 1.8 * mash) * Math.sin(e / (50 - 30 * mash)) * play;
      const rot = 6 * Math.sin(e / 210) * play + (8 * Math.sin(e / 30) * mash) + 170 * slam;
      put('console', cx, cy, rot, 1.05 - 0.15 * slam);
      if (slam < 0.5) {
        const half = 17 * size;
        kit.hand(cx - half, cy + 1, undefined, (1.2 + 2 * mash) * Math.sin(e / 30) * play);
        kit.hand(cx + half, cy + 1, undefined, (1.2 + 2 * mash) * Math.cos(e / 26) * play);
      } else if (q > 0.8) {
        // Arms folded.
        kit.hand(-7, 15, 0);
        kit.hand(8, 13);
      }
      if (play > 0.5 && mash < 0.3 && every(520)) {
        spawn({ kind: kit.flip() > 0 ? 'spark' : 'glint', life: 420, x: kit.flip() * (8 + 8 * kit.random()), y: 6, vy: -14, scale0: 0.5, scale1: 1.2, spin: 180 });
      }
      if (once('piko', 0.1)) letter('ピコピコ', -34, -30, -10);
      for (const [name, when, side] of BUZZERS) {
        if (!once(name, when)) continue;
        letter('ブー', 30 * side, -30, 10 * side);
      }
      if (emotes.manga && once('cross', 0.51)) spawn({ kind: 'anger', life: 1_800, x: -20, y: -24, scale0: 0.7, scale1: 1.2 });
      if (mash > 0.5 && every(240)) letter('ガチャ', 30 * kit.flip(), -26 - 10 * kit.random(), 10 * kit.flip());
      if (once('slam', 0.76)) {
        spawn({ kind: 'burst', life: 260, x: 22, y: 22, scale0: 0.6, scale1: 1.3 });
        for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 22 + 8 * side, y: 24, vx: 22 * side, vy: -8, scale0: 1, scale1: 1.6 });
        kit.ripple(now, 26, 60, 0.6, 420);
        letter('ガシャン', -36, -32, -10);
      }
      if (once('hmph', 0.84)) {
        spawn({ kind: 'puff', life: 700, x: MOUTH.x - 6, y: MOUTH.y, vx: -16, vy: -4, scale0: 0.7, scale1: 1.4 });
        letter('ふんっ', -34, -28, -8);
      }
      const yell = bell(q, 0.66, 0.68, 0.76, 0.8);
      return { mouth: yell > 0.05 ? [0.65 * yell, 0] : mash > 0.3 ? [0.2, 0] : q > 0.82 ? [0.08, 0] : null, head: null };
    }
    if (v === 'battery') {
      const playing = 1 - smoothstep(0.58, 0.6, q);
      const frantic = smoothstep(0.42, 0.56, q);
      const shake = bell(q, 0.61, 0.62, 0.66, 0.68);
      // Held up high to the light, peered at, lowered.
      const peer = bell(q, 0.67, 0.7, 0.75, 0.78);
      const despair = smoothstep(0.76, 0.84, q);
      const x = 26 * peer;
      const y = lerp(lerp(20, -30, peer), 24, despair) + (0.9 + 0.8 * frantic) * Math.sin(e / (50 - 18 * frantic)) * playing;
      const rot = 6 * Math.sin(e / 210) * playing + 16 * Math.sin(e / 55) * shake * (1 - peer) + 24 * peer + 14 * despair;
      put('console', x, y, rot, 1.05 - 0.08 * despair);
      const half = 17 * size;
      kit.hand(x - half, y + 1, undefined, (1.2 + frantic) * Math.sin(e / 40) * playing);
      kit.hand(x + half, y + 1, undefined, (1.2 + frantic) * Math.cos(e / 34) * playing + 2 * Math.sin(e / 45) * shake);
      // The battery light, blinking, then out.
      if (q > 0.3 && q < 0.94) {
        const blink = q < 0.585 ? (Math.sin(e / 140) > -0.2 ? 1 : 0.15) : 1;
        put(q < 0.585 ? 'batteryLow' : 'batteryDead', -27, -30, 8, 1.25 + 0.35 * bell(q, 0.585, 0.59, 0.61, 0.64), blink * (1 - smoothstep(0.88, 0.94, q)));
      }
      if (playing > 0.5 && every(520 - 250 * frantic, 'taps')) {
        spawn({ kind: kit.flip() > 0 ? 'spark' : 'glint', life: 420, x: kit.flip() * (8 + 8 * kit.random()), y: 6, vy: -14, scale0: 0.5, scale1: 1.2, spin: 180 });
      }
      if (once('piko', 0.1)) letter('ピコピコ', -34, -30, -10);
      if (once('low', 0.31)) letter('ピッ', -38, -14, -10);
      if (once('hurry', 0.46)) {
        sweat();
        letter('もうちょっと…', 34, -32, 10);
      }
      if (once('dead', 0.59)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: 0, y: -30, scale0: 0.8, scale1: 1.1 });
        letter('プツン', 30, -34, 10);
      }
      if (shake > 0.5 && every(260)) letter('カチカチ', 32 * kit.flip(), -20, 8 * kit.flip());
      if (once('gone', 0.8)) {
        if (emotes.manga) spawn({ kind: 'gloom', life: 1_600, x: -2, y: -36, scale0: 0.9, scale1: 1 });
        letter('そんな…', 26, -34, 8);
      }
      if (despair > 0.6 && every(620)) tear();
      const gape = bell(q, 0.59, 0.6, 0.66, 0.7);
      return { mouth: gape > 0.05 ? [0.55 * gape, 0] : despair > 0.3 ? [0.16, 0] : null, head: null };
    }
    const playing = 1 - smoothstep(0.76, 0.8, q);
    const won = v === 'win';
    const ending = smoothstep(0.78, 0.84, q);
    const y = lerp(20, -30, won ? ending : 0) + 0.9 * Math.sin(e / 50) * playing;
    put('console', 0, y, 6 * Math.sin(e / 210) * playing + (won ? 0 : 10 * ending), 1.05);
    const half = 17 * size;
    kit.hand(-half, y + 1, undefined, 1.2 * Math.sin(e / 45) * playing);
    kit.hand(half, y + 1, undefined, 1.2 * Math.cos(e / 38) * playing);
    if (playing > 0.5 && every(520)) {
      spawn({ kind: kit.flip() > 0 ? 'spark' : 'glint', life: 420, x: kit.flip() * (8 + 8 * kit.random()), y: 6, vy: -14, scale0: 0.5, scale1: 1.2, spin: 180 });
    }
    if (once('piko', 0.12)) letter('ピコピコ', -34, -30, -10);
    if (once('end', 0.8)) {
      if (won) {
        for (let i = 0; i < 4; i++) {
          spawn({ kind: i % 2 ? 'glint' : 'spark', life: 620, x: -24 + 16 * i, y: -44 - 6 * (i % 2), scale0: 0.6, scale1: 1.6, spin: 200 });
        }
        letter('やった', 28, -34, 10);
      } else {
        sweat();
        letter('がーん', 28, -32, 10);
      }
    }
    return { mouth: won && ending > 0.3 ? [0.6 * ending, 1] : null, head: null };
  },
};
