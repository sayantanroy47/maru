/** The built-in pastime `comic`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';

/** Comic: the funny pages. */
function giggling(q: number): number {
  return Math.max(bell(q, 0.4, 0.44, 0.54, 0.58), bell(q, 0.72, 0.76, 0.86, 0.9));
}

export const comicPastime: BuiltInPastime = {
  ms: 9_000,
  versions: [
    { name: 'funny', feelings: ['laugh', 'joy', 'mischief'], weight: 2 },
    { name: 'sad', feelings: ['cry', 'sad', 'love'] },
    { name: 'twist', feelings: ['shock', 'nervous', 'confused', 'awe'] },
    { name: 'romance', feelings: ['love', 'embarrassed', 'shy'] },
    // A page that makes it jump and hide behind the book.
    { name: 'scary', feelings: ['scared', 'panic', 'nervous'] },
  ],
  leans: { evening: 2, night: 1.5 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'scary') {
      const tense = smoothstep(0.1, 0.38, q) * (1 - smoothstep(0.39, 0.4, q)) * k;
      const jump = bell(q, 0.395, 0.405, 0.43, 0.47) * k;
      const hide = bell(q, 0.44, 0.48, 0.68, 0.72) * k;
      const peek = bell(q, 0.7, 0.74, 0.84, 0.86) * k;
      const flinch = bell(q, 0.855, 0.865, 0.9, 0.94) * k;
      const after = smoothstep(0.9, 0.95, q) * k;
      const reading = 1 - Math.max(jump, hide, flinch, after);
      p.gazeY = lerp(p.gazeY, 0.8, reading * k);
      p.gazeX = lerp(p.gazeX, 0.3 * Math.sin(e / 520), reading * k * (1 - tense));
      // Leaning in, holding its breath.
      p.slant += 10 * tense + 14 * Math.max(hide, peek, after);
      p.open += 0.15 * tense;
      p.y += 1.5 * tense;
      p.x += 0.4 * Math.sin(e / 45) * tense;
      blend(p, wide, Math.max(jump, flinch));
      p.y -= 7 * jump + 4 * flinch;
      p.stretch += 0.12 * jump;
      // Peering over the top of the book, shaking.
      blend(p, wide, 0.5 * hide);
      p.gazeX = lerp(p.gazeX, 0.5 * Math.sin(e / 300), hide);
      p.gazeY = lerp(p.gazeY, -0.1, hide);
      p.x += 1 * Math.sin(e / 36) * Math.max(hide, after);
      p.y += 3 * hide;
      p.gazeY = lerp(p.gazeY, 0.8, peek);
      blend(p, sad, after * 0.7);
      p.pear += 0.2 * after;
      return;
    }
    // What the page does to it depends on the story.
    const giggle = v === 'funny' ? giggling(q) : 0;
    const moved = v === 'funny' ? 0 : bell(q, 0.42, 0.5, 0.88, 0.94);
    const reading = 1 - Math.max(giggle, v === 'romance' ? moved : 0);
    p.gazeY = lerp(p.gazeY, 0.8, reading * k);
    p.gazeX = lerp(p.gazeX, 0.45 * Math.sin(e / 460), reading * k);
    p.lid = Math.max(p.lid, 0.12 * reading * (1 - moved) * k);
    blend(p, squeeze, giggle * k);
    p.y -= 3 * Math.abs(Math.sin(e / 88)) * giggle * k;
    p.rot -= 5 * giggle * k;
    p.blush = Math.max(p.blush, 0.5 * giggle * k);
    if (v === 'sad') {
      blend(p, sad, moved * k);
      p.pear += 0.2 * moved * k;
      p.stretch += 0.02 * Math.sin(e / 140) * moved * k;
    } else if (v === 'twist') {
      blend(p, wide, moved * k);
      p.y -= 3 * bell(q, 0.44, 0.46, 0.5, 0.56) * k;
      p.stretch += 0.05 * moved * k;
    } else if (v === 'romance') {
      blend(p, happy, moved * 0.5 * k);
      p.blush = Math.max(p.blush, moved * k);
      p.rot += 4 * Math.sin(e / 200) * moved * k;
    }
  },
  stage(kit) {
    const { q, e, v, now, size, emotes, put, once, every, spawn, letter, sweat, tear, hands } = kit;
    if (v === 'scary') {
      const turning = bell(q, 0.2, 0.21, 0.23, 0.24) + bell(q, 0.37, 0.38, 0.39, 0.4) + bell(q, 0.76, 0.77, 0.79, 0.8) > 0.5;
      const close = smoothstep(0.1, 0.38, q) * (1 - smoothstep(0.39, 0.4, q));
      const toss = bell(q, 0.395, 0.405, 0.43, 0.46);
      const hide = bell(q, 0.44, 0.48, 0.7, 0.74);
      const shut = smoothstep(0.86, 0.9, q);
      const y = 19 - 4 * close - 9 * toss - 4 * hide + 3 * shut;
      const shiver = 1.2 * Math.sin(e / 36) * Math.max(hide, shut * (1 - smoothstep(0.96, 1, q)));
      // Snapped shut: the book folds to its spine.
      put(turning ? 'mangaFlip' : 'manga', shiver, y, 12 * toss - 6 * shut, 0.95 + 0.08 * hide, 1, lerp(1, 0.22, shut));
      const half = lerp(19, 6, shut) * size;
      hands.push({ x: -half + shiver, y: y - 1 }, { x: half + shiver, y: y - 1 });
      if (once('gulp', 0.3)) {
        sweat();
        letter('ごくり', 28, -32, 8);
      }
      if (once('hii', 0.4)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.9, scale1: 1.2 });
        kit.ripple(now, 26, 60, 0.5, 380);
        letter('ひっ!', 26, -38, 12);
      }
      if (hide > 0.5 && every(380)) sweat();
      if (once('again', 0.86)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 420, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        letter('パタン', -34, -28, -10);
      }
      if (once('brr', 0.92)) letter('ガクガク', 26, -30, 8);
      const scream = bell(q, 0.4, 0.405, 0.44, 0.48);
      return { mouth: scream > 0.05 ? [0.75 * scream, 0] : hide > 0.3 || q > 0.88 ? [0.14 + 0.06 * Math.sin(e / 40), 0] : null, head: null };
    }
    const giggle = v === 'funny' ? giggling(q) : 0;
    const moved = v === 'funny' ? 0 : bell(q, 0.42, 0.5, 0.88, 0.94);
    const turning = bell(q, 0.2, 0.21, 0.23, 0.24) + bell(q, 0.38, 0.39, 0.41, 0.42) + bell(q, 0.62, 0.63, 0.65, 0.66) > 0.5;
    // Romance: hiding behind the book. A twist: pulling it close.
    const y = 19 + 2.4 * Math.abs(Math.sin(e / 88)) * giggle - (v === 'romance' ? 17 : v === 'twist' ? 5 : 0) * moved;
    put(turning ? 'mangaFlip' : 'manga', 0, y, -4 * giggle, 0.95 + (v === 'twist' ? 0.1 * moved : 0));
    hands.push({ x: -19 * size, y: y - 1 }, { x: 19 * size, y: y - 1 });
    if (v === 'funny') {
      if (once('ha1', 0.44) || once('ha2', 0.76)) letter('あはは', 28, -32, 10);
    } else if (v === 'sad') {
      if (once('uu', 0.5)) letter('うぅ…', 28, -32, 8);
      if (moved > 0.5 && every(460)) tear();
    } else if (v === 'twist') {
      if (once('eh', 0.45)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        letter('えっ!?', 26, -36, 10);
      }
    } else {
      if (once('kyun', 0.5)) letter('きゅん', 28, -34, 8);
      if (emotes.love && moved > 0.4 && every(620)) {
        spawn({ kind: 'heart', life: 1_300, x: 20 * kit.flip(), y: -22, vx: 4 * kit.flip(), vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.3 });
      }
    }
    const mouth: [number, number] | null =
      giggle > 0.05 ? [0.55 * giggle, 1] : v === 'sad' && moved > 0.3 ? [0.18 + 0.08 * Math.sin(e / 120), 0] : v === 'twist' && moved > 0.2 ? [0.6 * moved, 0] : null;
    return { mouth, head: null };
  },
};
