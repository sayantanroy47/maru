/** The built-in pastime `teeth`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';

export const teethPastime: BuiltInPastime = {
  ms: 7_000,
  versions: [
    { name: 'fresh', feelings: ['proud', 'joy', 'smug'], weight: 2 },
    { name: 'foam', feelings: ['embarrassed', 'laugh', 'shock'] },
    // Far too minty: watering eyes and icy breath.
    { name: 'mint', feelings: ['shock', 'cry', 'laugh'] },
  ],
  leans: { morning: 3, night: 2.5, day: 0.3 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'mint') {
      const brushing = bell(q, 0.1, 0.16, 0.4, 0.42) * k;
      const hit = bell(q, 0.42, 0.43, 0.48, 0.5) * k;
      const icy = bell(q, 0.48, 0.52, 0.62, 0.64) * k;
      const gust = bell(q, 0.64, 0.66, 0.72, 0.76) * k;
      const brave = bell(q, 0.76, 0.8, 0.95, 1.1) * k;
      p.gazeY = lerp(p.gazeY, 0.3, brushing);
      p.x += 0.8 * Math.sin(e / 60) * brushing;
      p.rot += 3 * Math.sin(e / 480) * brushing;
      // The mint arrives all at once.
      blend(p, wide, hit);
      p.open += 0.3 * hit;
      p.y -= 3 * hit;
      // Shivering, eyes streaming.
      blend(p, squeeze, icy * 0.8);
      p.slant += 12 * icy;
      p.x += 1.2 * Math.sin(e / 22) * icy;
      p.stretch -= 0.06 * icy;
      blend(p, wide, gust * 0.7);
      p.stretch += 0.1 * gust;
      p.y -= 2 * gust;
      // Brushing on, tearful and grinning through it.
      blend(p, sad, brave * 0.5);
      p.slant += 6 * brave;
      p.x += 0.6 * Math.sin(e / 60) * brave;
      p.blush = Math.max(p.blush, 0.5 * brave);
      return;
    }
    const brushing = bell(q, 0.1, 0.16, 0.74, 0.78) * k;
    p.gazeY = lerp(p.gazeY, 0.3, brushing);
    p.x += 0.8 * Math.sin(e / 60) * brushing;
    p.rot += 3 * Math.sin(e / 480) * brushing;
    if (v === 'foam') {
      const buried = bell(q, 0.5, 0.62, 0.84, 0.88) * k;
      blend(p, wide, buried * 0.7);
      blend(p, squeeze, bell(q, 0.86, 0.87, 0.9, 0.94) * k);
    } else {
      const grin = smoothstep(0.8, 0.86, q) * k;
      blend(p, happy, grin);
      p.blush = Math.max(p.blush, 0.4 * grin);
    }
  },
  stage(kit) {
    const { q, e, v, size, body, emotes, put, once, every, spawn, letter, tear, hands, held } = kit;
    if (v === 'mint') {
      const brushing = Math.max(bell(q, 0.1, 0.16, 0.4, 0.42), bell(q, 0.78, 0.82, 0.95, 0.98) * 0.6);
      const frozen = bell(q, 0.42, 0.44, 0.74, 0.78);
      if (q < 0.97) {
        const x = 6 + 5 * Math.sin(e / 60) * brushing;
        put('brush', x, MOUTH.y + 0.5 + 2 * frozen, 6 * Math.sin(e / 300) - 10 * frozen, 1.1);
        hands.push({ x: x + 17 * size, y: MOUTH.y + 2 + 2 * frozen, wx: 0.8 * Math.sin(e / 22) * frozen });
      }
      if (brushing > 0.5 && every(320)) {
        spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * kit.flip(), y: MOUTH.y + 3, vx: 6 * kit.flip(), vy: 5, scale0: 0.35, scale1: 0.8 });
      }
      if (once('shaka', 0.18)) letter('シャカシャカ', -38, -30, -10);
      if (once('ki', 0.43)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        letter('キーン', 28, -36, 10);
      }
      if (q > 0.5 && q < 0.64 && every(260)) tear();
      if (once('suu', 0.52)) letter('スースー', -36, -30, -10);
      if (once('gust', 0.65)) {
        // Breathing out a wintry blast, frost glinting in it.
        for (let i = 0; i < 4; i++) {
          spawn({ kind: 'puff', life: 700, x: MOUTH.x - 4, y: MOUTH.y, vx: -34 - 10 * i, vy: -6 + 5 * i, scale0: 0.7, scale1: 1.6 });
          spawn({ kind: 'glint', life: 600, x: MOUTH.x - 8 - 6 * i, y: MOUTH.y - 6 + 4 * i, vx: -30, scale0: 0.5, scale1: 1, spin: 200 });
        }
        letter('ヒュオォ', -38, -34, -10);
      }
      if (q > 0.8 && every(520)) tear();
      if (once('karai', 0.84)) letter('からい…', 28, -30, 10);
      const gasp = bell(q, 0.42, 0.43, 0.5, 0.54);
      const blow = bell(q, 0.64, 0.66, 0.72, 0.76);
      return { mouth: gasp > 0.05 ? [0.5 * gasp, 0] : blow > 0.05 ? [0.6 * blow, 0] : brushing > 0.3 ? [0.35, 0.8] : frozen > 0.3 ? [0.2, 0.6] : null, head: null };
    }
    const foam = v === 'foam';
    const brushing = bell(q, 0.1, 0.16, 0.74, 0.78);
    if (q < 0.8) {
      const x = 6 + 5 * Math.sin(e / 60) * brushing;
      put('brush', x, MOUTH.y + 0.5, 6 * Math.sin(e / 300), 1.1);
      hands.push({ x: x + 17 * size, y: MOUTH.y + 2 });
    }
    if (brushing > 0.5 && every(foam ? 150 : 320, 'foam')) {
      spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * kit.flip(), y: MOUTH.y + 3, vx: 6 * kit.flip(), vy: 5, scale0: 0.35, scale1: 0.8 });
    }
    if (once('shaka', 0.18)) letter('シャカシャカ', -38, -30, -10);
    if (foam) {
      // More foam than face.
      const heap = smoothstep(0.4, 0.8, q) * (1 - smoothstep(0.86, 0.9, q));
      if (heap > 0.03) {
        for (let i = 0; i < 3; i++) {
          held.push({ kind: 'puff', x: body.x + MOUTH.x - 7 + 7 * i, y: body.y + MOUTH.y + 2 + (i === 1 ? 2 : 0), scale: (1 + 0.5 * (i === 1 ? 1 : 0)) * 1.5 * heap, rot: 20 * i, opacity: 1 });
        }
      }
      if (once('blow', 0.87)) {
        for (let i = 0; i < 5; i++) {
          spawn({ kind: 'puff', life: 700, x: MOUTH.x - 8 + 4 * i, y: MOUTH.y + 2, vx: -30 + 15 * i, vy: -10 - 6 * kit.random(), gravity: 40, scale0: 1, scale1: 1.6 });
        }
        letter('ぶはっ', 28, -30, 10);
      }
      return { mouth: brushing > 0.3 ? [0.35, 0.8] : q > 0.86 && q < 0.94 ? [0.6, 0] : null, head: null };
    }
    if (once('pika', 0.84)) {
      spawn({ kind: 'glint', life: 620, x: MOUTH.x + 5, y: MOUTH.y, scale0: 0.6, scale1: 2, spin: 120 });
      letter('ピカッ', 28, -30, 10);
    }
    return { mouth: brushing > 0.3 ? [0.35, 0.8] : q > 0.8 ? [0.5, 1] : null, head: null };
  },
};
