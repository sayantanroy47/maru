/** The built-in pastime `cookie`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';

/** Cookie: chewing after each bite. */
function chewing(q: number): number {
  return Math.max(bell(q, 0.2, 0.22, 0.36, 0.4), bell(q, 0.42, 0.44, 0.58, 0.62), bell(q, 0.64, 0.66, 0.8, 0.84));
}

export const cookiePastime: BuiltInPastime = {
  ms: 7_600,
  versions: [
    { name: 'yum', feelings: ['love', 'joy', 'laugh', 'grateful'], weight: 3 },
    { name: 'dropped', feelings: ['sad', 'cry', 'shock', 'sulk'] },
    // It looked like chocolate chip.
    { name: 'raisin', feelings: ['disgust', 'sulk', 'angry', 'shock'] },
    // A crumb-sized friend hops up, and gets half.
    { name: 'share', feelings: ['love', 'grateful', 'joy'] },
  ],
  leans: { day: 1.5, evening: 1.3 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'raisin') {
      // Chewing happily, slower, slower, stops. It turns the cookie round to look.
      const chew = bell(q, 0.2, 0.22, 0.4, 0.46) * k;
      const freeze = bell(q, 0.44, 0.46, 0.58, 0.6) * k;
      const stare = bell(q, 0.5, 0.54, 0.62, 0.64) * k;
      const yuck = bell(q, 0.62, 0.65, 0.96, 1.1) * k;
      blend(p, happy, chew * 0.9 + bell(q, 0.06, 0.12, 0.18, 0.2) * 0.6 * k);
      p.blush = Math.max(p.blush, 0.5 * chew);
      p.stretch += 0.03 * Math.sin(e / (90 + 200 * smoothstep(0.32, 0.46, q))) * chew;
      blend(p, wide, freeze * 0.6);
      p.gazeX = lerp(p.gazeX, 0.55, Math.max(freeze, stare));
      p.gazeY = lerp(p.gazeY, -0.15, Math.max(freeze, stare));
      p.slant += 10 * stare;
      // Disgust: a flat lid, a shudder, its head turned from the thing.
      blend(p, halfLid, yuck);
      p.slant -= 4 * yuck;
      p.lid = Math.max(p.lid, 0.5 * yuck);
      p.x += 1.2 * Math.sin(e / 30) * bell(q, 0.64, 0.66, 0.7, 0.74) * k;
      p.gazeX = lerp(p.gazeX, -0.7, bell(q, 0.72, 0.76, 0.96, 1.1) * k);
      p.rot -= 7 * bell(q, 0.72, 0.76, 0.96, 1.1) * k;
      p.pear += 0.2 * yuck;
      return;
    }
    if (v === 'share') {
      const notice = bell(q, 0.22, 0.25, 0.3, 0.34) * k;
      const think = bell(q, 0.3, 0.34, 0.42, 0.46) * k;
      const snap = bell(q, 0.43, 0.45, 0.48, 0.52) * k;
      const give = bell(q, 0.5, 0.54, 0.62, 0.66) * k;
      const munch = bell(q, 0.66, 0.68, 0.84, 0.88) * k;
      const glow = smoothstep(0.85, 0.9, q) * k;
      blend(p, wide, notice * 0.7);
      p.gazeX = lerp(p.gazeX, 0.85, Math.max(notice, give, glow * 0.6));
      p.gazeY = lerp(p.gazeY, 0.75, Math.max(notice, give, glow * 0.6));
      // Cookie, friend, cookie, friend.
      p.gazeX = lerp(p.gazeX, Math.sin((q - 0.3) * 60) > 0 ? 0.85 : 0.25, think);
      p.gazeY = lerp(p.gazeY, Math.sin((q - 0.3) * 60) > 0 ? 0.75 : 0.2, think);
      p.slant += 7 * think;
      blend(p, squeeze, snap);
      blend(p, happy, Math.max(give, munch, glow));
      p.rot += 8 * give;
      p.stretch += 0.03 * Math.sin(e / 90) * munch;
      p.blush = Math.max(p.blush, 0.75 * Math.max(give, munch, glow));
      p.rot += 4 * Math.sin(e / 300) * glow;
      return;
    }
    const dropped = v === 'dropped';
    const chew = dropped ? bell(q, 0.2, 0.22, 0.36, 0.4) : chewing(q);
    const gasp = dropped ? bell(q, 0.42, 0.44, 0.5, 0.56) : 0;
    const dismay = dropped ? smoothstep(0.5, 0.6, q) : 0;
    blend(p, happy, chew * 0.85 * k);
    p.stretch += 0.03 * Math.sin(e / 90) * chew * k;
    p.blush = Math.max(p.blush, 0.5 * chew * k);
    p.gazeX = lerp(p.gazeX, 0.5, (1 - chew) * k);
    p.gazeY = lerp(p.gazeY, lerp(0.45, 0.95, Math.max(gasp, dismay)), (1 - chew) * k);
    blend(p, wide, gasp * k);
    blend(p, sad, dismay * 0.85 * k);
    p.pear += 0.25 * dismay * k;
    if (!dropped) {
      const content = smoothstep(0.82, 0.9, q);
      blend(p, happy, content * k);
      p.rot += 5 * Math.sin(e / 260) * content * k;
    }
  },
  stage(kit) {
    const { q, e, v, size, emotes, put, once, spawn, letter, sweat, hands } = kit;
    if (v === 'raisin') {
      const lunge = bell(q, 0.15, 0.19, 0.21, 0.25);
      // Turned round to be looked at, then held as far away as an arm goes.
      const look = smoothstep(0.46, 0.54, q);
      const away = smoothstep(0.72, 0.8, q);
      const x = lerp(lerp(lerp(24, 12, lunge), 17, look), 37, away);
      const y = lerp(lerp(12, 11, lunge), -3, look) + 7 * away + 0.8 * Math.sin(e / 28) * away;
      const turning = clamp((q - 0.48) / 0.05, 0, 1);
      const kind: SpriteKind = q < 0.2 ? 'cookie' : turning < 0.5 ? 'cookieBite' : 'cookieRaisin';
      put(kind, x, y, -8 + 6 * Math.sin(e / 700) - 20 * look + 30 * away, 1.05 + 0.15 * look - 0.15 * away, 1 - smoothstep(0.93, 1, q), Math.max(0.08, Math.abs(Math.cos(turning * Math.PI))));
      if (away > 0.5) hands.push({ x: x - 1, y: y - 10 * size, wx: 0.6 * Math.sin(e / 28) });
      else hands.push({ x: x + 9 * size, y: y + 5 });
      if (once('bite', 0.2)) {
        for (let i = 0; i < 3; i++) {
          spawn({ kind: 'crumb', life: 620, x: 9 + 3 * i, y: 12, vx: 8 + 9 * kit.random(), vy: -16 - 10 * kit.random(), gravity: 120, scale0: 0.9, scale1: 0.7 });
        }
        letter('もぐ', 30, -28, 10);
      }
      if (once('pause', 0.46)) letter('…ん?', -32, -30, -8);
      if (once('raisin', 0.63)) {
        if (emotes.manga) spawn({ kind: 'gloom', life: 1_500, x: -2, y: -36, scale0: 0.9, scale1: 1 });
        letter('レーズン…', 26, -36, 8);
      }
      if (once('ugh', 0.76)) sweat();
      const chew = bell(q, 0.2, 0.22, 0.4, 0.46);
      const slow = 95 + 260 * smoothstep(0.32, 0.46, q);
      const yuck = bell(q, 0.62, 0.65, 0.96, 1.1);
      const mouth: [number, number] | null =
        chew > 0.05 ? [(0.2 + 0.26 * Math.abs(Math.sin(e / slow))) * chew, 0.35] : yuck > 0.1 ? [0.22 + 0.06 * Math.sin(e / 60), 0] : q > 0.46 ? [0.1, 0] : null;
      return { mouth, head: null };
    }
    if (v === 'share') {
      // A crumb-sized friend hops in along the ledge.
      const arrive = smoothstep(0.12, 0.24, q);
      const cx = lerp(80, 46, arrive);
      const hop = Math.abs(Math.sin(q * 70)) * (1 - arrive) * (q > 0.12 ? 1 : 0) + 3 * Math.abs(Math.sin((q - 0.56) * 40)) * bell(q, 0.56, 0.57, 0.62, 0.64);
      const peck = Math.max(0, Math.sin(e / 85)) * bell(q, 0.66, 0.68, 0.86, 0.88);
      const tilt = -14 * bell(q, 0.26, 0.3, 0.48, 0.52) - 32 * peck;
      put('chick', cx, 26 - 4 * hop, tilt, 1.15, smoothstep(0.12, 0.16, q));
      // Its cookie: lifted to bite, stopped halfway, snapped in two.
      const lift = bell(q, 0.14, 0.2, 0.24, 0.32) * 0.55;
      const broken = q >= 0.44;
      const part = smoothstep(0.44, 0.47, q);
      const bite = bell(q, 0.66, 0.69, 0.71, 0.74) + bell(q, 0.74, 0.77, 0.79, 0.82);
      const mx = lerp(lerp(24, 12, lift) - 5 * part, 12, bite);
      const my = lerp(12, 11, Math.max(lift, bite)) - 3 * part * (1 - bite);
      if (!broken) put('cookie', mx, my, -8 + 10 * Math.sin(e / 700), 1.05);
      else if (q < 0.79) put('cookieLast', mx, my, -6, q < 0.72 ? 1.05 : 0.75);
      if (q < 0.79) hands.push({ x: mx + 9 * size, y: my + 5 });
      if (broken) {
        // The other half, carried down to the friend.
        const give = smoothstep(0.5, 0.6, q);
        const gx = lerp(mx - 2, cx - 10, give);
        const gy = lerp(my, 23, give);
        const left = q < 0.66 ? 1 : lerp(1, 0.45, smoothstep(0.66, 0.88, q));
        put('cookieLast', gx, gy, 180 + 30 * give, lerp(1.05, 0.62, give) * left, 1 - smoothstep(0.92, 1, q));
        if (q < 0.62) hands.push({ x: gx - 4 * size, y: gy - 4 * size });
      }
      if (once('piyo', 0.22)) letter('ピヨ', 52, -4, 10);
      if (once('snap', 0.44)) {
        for (let i = 0; i < 3; i++) {
          spawn({ kind: 'crumb', life: 560, x: 19 + 3 * i, y: 10, vx: -10 + 10 * i, vy: -14, gravity: 120, scale0: 0.9, scale1: 0.7 });
        }
        letter('パキッ', -32, -30, -10);
      }
      if (once('here', 0.56)) {
        if (emotes.love) spawn({ kind: 'heart', life: 1_200, x: cx, y: 4, vy: -12, wobble: 2, wobbleRate: 4, scale0: 0.5, scale1: 1 });
        letter('はい', 26, -34, 8);
      }
      if (once('munch', 0.7)) letter('もぐもぐ', -34, -30, -10);
      if (emotes.love && once('warm', 0.88)) spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
      const chew = bell(q, 0.7, 0.72, 0.84, 0.88);
      const mouth: [number, number] | null =
        chew > 0.05 ? [(0.2 + 0.26 * Math.abs(Math.sin(e / 95))) * chew, 0.35] : q > 0.22 && q < 0.32 ? [0.3, 0] : q > 0.5 ? [0.36, 1] : null;
      return { mouth, head: null };
    }
    const dropped = v === 'dropped';
    const bites: readonly number[] = dropped ? [0.2] : [0.2, 0.42, 0.64];
    const taken = bites.filter((when) => q >= when).length;
    const lunge = Math.max(...bites.map((when) => bell(q, when - 0.05, when - 0.01, when + 0.01, when + 0.05)));
    const x = lerp(24, 12, lunge);
    const y = lerp(12, 11, lunge);
    if (dropped && q >= 0.42) {
      // It slips, bounces, and lies there.
      const fall = smoothstep(0.42, 0.5, q);
      const bounce = 5 * Math.abs(Math.sin((q - 0.5) * 60)) * (1 - smoothstep(0.5, 0.6, q)) * (q > 0.5 ? 1 : 0);
      put('cookieBite', lerp(24, 25, fall), lerp(12, 24.5, fall * fall) - bounce, 160 * fall, 1.05, 1 - smoothstep(0.92, 1, q));
      if (q > 0.6 && q < 0.88) hands.push({ x: 20, y: 17 });
      if (once('land', 0.5)) {
        for (let i = 0; i < 3; i++) {
          spawn({ kind: 'crumb', life: 520, x: 22 + 3 * i, y: 24, vx: -10 + 10 * i, vy: -14, gravity: 120, scale0: 0.9, scale1: 0.7 });
        }
        letter('ぽとっ', 30, -4, 8);
      }
    } else {
      const kind: SpriteKind | null = taken === 0 ? 'cookie' : taken === 1 ? 'cookieBite' : taken === 2 ? 'cookieLast' : null;
      if (kind) {
        put(kind, x, y, -8 + 10 * Math.sin(e / 700), 1.05);
        hands.push({ x: x + 9 * size, y: y + 5 });
      }
    }
    bites.forEach((when, index) => {
      if (!once(`bite${index}`, when)) return;
      for (let i = 0; i < 3; i++) {
        spawn({ kind: 'crumb', life: 620, x: 9 + 3 * i, y: 12, vx: 8 + 9 * kit.random(), vy: -16 - 10 * kit.random(), gravity: 120, scale0: 0.9, scale1: 0.7 });
      }
      if (index === 0) letter('もぐ', 30, -28, 10);
    });
    if (!dropped && once('yum', 0.84)) spawn({ kind: 'glint', life: 520, x: 22, y: -20, scale0: 0.6, scale1: 1.5, spin: 160 });
    const chew = dropped ? bell(q, 0.2, 0.22, 0.36, 0.4) : chewing(q);
    const gasp = dropped ? bell(q, 0.42, 0.44, 0.5, 0.56) : 0;
    return { mouth: gasp > 0.05 ? [0.6 * gasp, 0] : chew > 0.05 ? [(0.2 + 0.26 * Math.abs(Math.sin(e / 95))) * chew, 0.35] : null, head: null };
  },
};
