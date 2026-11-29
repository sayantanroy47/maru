/** The built-in pastime `music`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

export const musicPastime: BuiltInPastime = {
  ms: 8_000,
  versions: [
    { name: 'jam', feelings: ['joy', 'love', 'yes', 'excited'], weight: 3 },
    { name: 'ballad', feelings: ['sad', 'cry', 'love'] },
    // The headphones come off; the tune does not.
    { name: 'earworm', feelings: ['confused', 'exhausted', 'laugh', 'sulk'] },
    // Shuffle picks something soppy. It cringes, gives in, sings along: and sees you watching.
    { name: 'wrong', feelings: ['embarrassed', 'shy', 'laugh'] },
  ],
  leans: { evening: 1.5, happy: 1.5, glum: 1.5 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'earworm') {
      const beat = Math.sin((e / 560) * Math.PI * 2);
      const jam = (1 - smoothstep(0.38, 0.44, q)) * k;
      const off = bell(q, 0.4, 0.44, 0.48, 0.52) * k;
      const notice = bell(q, 0.5, 0.54, 0.6, 0.62) * k;
      const shake = bell(q, 0.6, 0.63, 0.76, 0.8) * k;
      const giveIn = smoothstep(0.78, 0.84, q) * k;
      blend(p, happy, 0.92 * jam + 0.8 * off);
      p.rot += 9 * beat * jam;
      p.x += 1.6 * beat * jam;
      p.y -= 2.4 * Math.abs(beat) * jam;
      p.blush = Math.max(p.blush, 0.4 * Math.max(jam, off));
      // Silence. Except it is still nodding along.
      p.rot += 3 * beat * notice;
      p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 260), notice);
      p.gazeY = lerp(p.gazeY, -0.7, notice);
      p.slant += 8 * notice;
      blend(p, squeeze, shake);
      p.rot += 13 * Math.sin(e / 70) * shake;
      p.x += 1.5 * Math.sin(e / 70) * shake;
      blend(p, halfLid, giveIn);
      p.lid = Math.max(p.lid, 0.4 * giveIn);
      p.slant += 6 * giveIn;
      p.rot += 5 * Math.sin((e / 900) * Math.PI * 2) * giveIn;
      p.pear += 0.2 * giveIn;
      return;
    }
    if (v === 'wrong') {
      const beat = Math.sin((e / 560) * Math.PI * 2);
      const sway = Math.sin((e / 760) * Math.PI * 2);
      const jam = (1 - smoothstep(0.29, 0.31, q)) * k;
      const freeze = bell(q, 0.3, 0.31, 0.35, 0.38) * k;
      const cringe = bell(q, 0.36, 0.4, 0.48, 0.52) * k;
      const along = bell(q, 0.5, 0.6, 0.7, 0.71) * k;
      const caught = bell(q, 0.71, 0.715, 0.77, 0.8) * k;
      const away = smoothstep(0.78, 0.86, q) * k;
      blend(p, happy, 0.92 * jam);
      p.rot += 9 * beat * jam;
      p.y -= 2.4 * Math.abs(beat) * jam;
      blend(p, wide, freeze);
      blend(p, squeeze, cringe);
      p.slant += 10 * cringe;
      p.x += 0.8 * Math.sin(e / 34) * cringe;
      p.stretch -= 0.06 * cringe;
      // Giving in to it, swaying with its eyes shut.
      blend(p, happy, along);
      p.rot += 13 * sway * along;
      p.x += 2.2 * sway * along;
      p.blush = Math.max(p.blush, 0.6 * along);
      // Caught: eyes straight at you.
      blend(p, wide, caught);
      p.gazeX = lerp(p.gazeX, 0, caught);
      p.gazeY = lerp(p.gazeY, 0.05, caught);
      p.blush = Math.max(p.blush, Math.max(caught, away) * 1.1);
      p.gazeX = lerp(p.gazeX, -0.85, away);
      p.gazeY = lerp(p.gazeY, 0.4, away);
      p.slant += 9 * away;
      p.rot -= 9 * away;
      p.stretch -= 0.04 * away;
      return;
    }
    const ballad = v === 'ballad';
    const beat = Math.sin((e / (ballad ? 1_300 : 560)) * Math.PI * 2);
    blend(p, ballad ? sad : happy, (ballad ? 0.6 : 0.92) * k);
    if (ballad) p.lid = Math.max(p.lid, 0.3 * k);
    p.rot += (ballad ? 6 : 9) * beat * k;
    p.x += 1.6 * beat * k;
    p.y -= (ballad ? 0.8 : 2.4) * Math.abs(beat) * k;
    p.blush = Math.max(p.blush, 0.4 * k);
  },
  stage(kit) {
    const { q, e, v, out, body, emotes, once, every, spawn, letter, sweat, tear, hands, held } = kit;
    if (v === 'earworm') {
      const beat = Math.sin((e / 560) * Math.PI * 2);
      if (q < 0.4) hands.push({ x: -29, y: 6, wy: -4 * Math.max(0, beat) }, { x: 29, y: 6, wy: -4 * Math.max(0, -beat) });
      else if (q < 0.5) hands.push({ x: -25, y: -16 }, { x: 25, y: -16 });
      else if (q > 0.6 && q < 0.8) hands.push({ x: -27, y: -4, wy: 1.5 * Math.sin(e / 70) }, { x: 27, y: -4, wy: -1.5 * Math.sin(e / 70) });
      if (emotes.music && q < 0.38 && every(470)) {
        spawn({ kind: 'note', life: 1_300, x: 26 * kit.flip(), y: -24, vx: 7 * kit.flip(), vy: -13, wobble: 3, wobbleRate: 5, scale0: 1.3, scale1: 1.9, rot0: 12 * kit.flip() });
      }
      // The tune, going round and round its head: one note, then two, then three.
      if (emotes.music && q > 0.5) {
        const count = q < 0.6 ? 1 : q < 0.7 ? 2 : 3;
        const fade = smoothstep(0.5, 0.54, q) * (1 - smoothstep(0.95, 1, q));
        for (let i = 0; i < count; i++) {
          const angle = e / 420 + (i * Math.PI * 2) / 3;
          const born = i === 0 ? 1 : smoothstep(i === 1 ? 0.6 : 0.7, i === 1 ? 0.63 : 0.73, q);
          held.push({ kind: 'note', x: body.x + 31 * Math.cos(angle), y: body.y - 33 + 6 * Math.sin(angle), scale: 1.7 * born * clamp(out, 0, 1), rot: 14 * Math.sin(angle * 2), opacity: fade });
        }
      }
      if (once('off', 0.46)) letter('ふぅ', 28, -32, 8);
      if (once('huh', 0.54)) letter('ん?', -30, -34, -8);
      if (once('stop', 0.64)) letter('やめて〜', 28, -36, 10);
      if (once('loop', 0.84)) letter('エンドレス…', -36, -30, -8);
      const hum = bell(q, 0.78, 0.84, 0.97, 1);
      const mouth: [number, number] | null =
        q < 0.4 ? [0.16 + 0.12 * Math.abs(beat), 0.6] : q < 0.5 ? [0.3, 1] : q < 0.6 ? [0.2, 0] : q < 0.78 ? [0.3, 0] : [(0.1 + 0.06 * Math.abs(Math.sin(e / 220))) * hum, 0.3];
      return { mouth, head: q < 0.44 ? 'headphones' : null };
    }
    if (v === 'wrong') {
      const beat = Math.sin((e / 560) * Math.PI * 2);
      const sway = Math.sin((e / 760) * Math.PI * 2);
      if (q < 0.36) hands.push({ x: -29, y: 6, wy: -4 * Math.max(0, beat) * (q < 0.3 ? 1 : 0) }, { x: 29, y: 6, wy: -4 * Math.max(0, -beat) * (q < 0.3 ? 1 : 0) });
      else if (q < 0.5) hands.push({ x: -29, y: 8 }, { x: 25, y: -15, wx: 1.4 * Math.sin(e / 50) });
      else if (q < 0.715) hands.push({ x: -27, y: -14, wy: 5 * sway }, { x: 27, y: -14, wy: -5 * sway });
      else if (q < 0.78) hands.push({ x: -27, y: -14 }, { x: 27, y: -14 });
      else hands.push({ x: -15, y: 10 }, { x: 15, y: 10 });
      if (emotes.music && q < 0.3 && every(470)) {
        spawn({ kind: 'note', life: 1_300, x: 26 * kit.flip(), y: -24, vx: 7 * kit.flip(), vy: -13, wobble: 3, wobbleRate: 5, scale0: 1.3, scale1: 1.9, rot0: 12 * kit.flip() });
      }
      // The soppy one: hearts and twinkles instead of notes.
      if (q > 0.31 && q < 0.71 && every(400)) {
        if (emotes.love && kit.flip() > 0) spawn({ kind: 'heart', life: 1_300, x: 26 * kit.flip(), y: -22, vx: 6 * kit.flip(), vy: -12, wobble: 4, wobbleRate: 6, scale0: 0.8, scale1: 1.4 });
        else spawn({ kind: 'glint', life: 900, x: 26 * kit.flip(), y: -22, vx: 6 * kit.flip(), vy: -12, scale0: 0.6, scale1: 1.3, spin: 160 });
      }
      if (once('kyun', 0.31)) letter('キュンキュン', 30, -34, 10);
      if (once('ugh', 0.38)) letter('うっ…', -30, -32, -8);
      if (once('kyun2', 0.58)) letter('キュンキュン', -36, -32, -10);
      if (once('caught', 0.72)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 420, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        letter('あっ…', 28, -34, 10);
      }
      if (once('sweat', 0.78)) sweat();
      const along = bell(q, 0.5, 0.6, 0.7, 0.71);
      const mouth: [number, number] | null =
        q < 0.3 ? [0.16 + 0.12 * Math.abs(beat), 0.6] : q < 0.5 ? [0.2, 0] : along > 0.3 ? [(0.24 + 0.26 * Math.abs(beat)) * along, 0.6] : q < 0.78 ? [0.42, 0] : [0.12, 0.2];
      return { mouth, head: 'headphones' };
    }
    const ballad = v === 'ballad';
    const beat = Math.sin((e / (ballad ? 1_300 : 560)) * Math.PI * 2);
    const lift = ballad ? 1.5 : 4;
    hands.push({ x: -29, y: 6, wy: -lift * Math.max(0, beat) }, { x: 29, y: 6, wy: -lift * Math.max(0, -beat) });
    if (emotes.music && every(ballad ? 950 : 470, 'notes')) {
      spawn({ kind: 'note', life: ballad ? 1_800 : 1_300, x: 26 * kit.flip(), y: -24, vx: (ballad ? 3 : 7) * kit.flip(), vy: ballad ? -7 : -13, wobble: 3, wobbleRate: ballad ? 2 : 5, scale0: 1.3, scale1: 1.9, rot0: 12 * kit.flip() });
    }
    if (ballad && once('tear', 0.62)) tear();
    return { mouth: ballad ? [0.14, 0] : [0.16 + 0.12 * Math.abs(beat), 0.6], head: 'headphones' };
  },
};
