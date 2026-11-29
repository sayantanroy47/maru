/** The built-in pastime `balloon`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** Twisting the balloon dog: one squeak after another. */
const BALLOON_SQUEAKS = [0.3, 0.37, 0.44, 0.5, 0.56] as const;

export const balloonPastime: BuiltInPastime = {
  ms: 7_600,
  versions: [
    { name: 'popped', feelings: ['shock', 'embarrassed', 'laugh', 'scared'] },
    { name: 'away', feelings: ['sad', 'cry', 'greet'] },
    // Squeak, twist, squeak: a balloon dog.
    { name: 'animal', feelings: ['proud', 'joy', 'excited'] },
    // A slow leak, a sad whine, and a limp skin on a string.
    { name: 'deflate', feelings: ['sad', 'sulk', 'exhausted'] },
  ],
  leans: { happy: 1.5 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'animal') {
      const admire = bell(q, 0.06, 0.12, 0.2, 0.24) * k;
      const twist = bell(q, 0.24, 0.28, 0.58, 0.61) * k;
      let squeak = 0;
      for (const when of BALLOON_SQUEAKS) squeak = Math.max(squeak, bell(q, when - 0.01, when, when + 0.015, when + 0.035));
      squeak *= k;
      const reveal = bell(q, 0.61, 0.62, 0.66, 0.7) * k;
      const proud = smoothstep(0.66, 0.72, q) * k;
      blend(p, happy, admire * 0.6);
      p.gazeX = lerp(p.gazeX, 0.6, Math.max(admire, twist));
      p.gazeY = lerp(p.gazeY, -0.3, admire);
      p.gazeY = lerp(p.gazeY, 0.1, twist);
      // Tongue-out concentration, a wince at every squeak.
      p.slant -= 10 * twist;
      p.lid = Math.max(p.lid, 0.2 * twist);
      p.x += 0.8 * Math.sin(e / 40) * twist;
      blend(p, squeeze, squeak * 0.8);
      blend(p, wide, reveal);
      p.y -= 3 * reveal;
      blend(p, happy, proud);
      p.blush = Math.max(p.blush, 0.8 * proud);
      p.rot -= 6 * proud;
      p.stretch += 0.04 * proud;
      p.y -= 1.6 * Math.abs(Math.sin(e / 180)) * proud;
      return;
    }
    if (v === 'deflate') {
      const happyHold = bell(q, 0.06, 0.12, 0.24, 0.28) * k;
      const leak = bell(q, 0.26, 0.28, 0.58, 0.62) * k;
      const blow = bell(q, 0.64, 0.68, 0.76, 0.78) * k;
      const again = bell(q, 0.78, 0.8, 0.84, 0.86) * k;
      const done = smoothstep(0.84, 0.9, q) * k;
      blend(p, happy, happyHold * 0.7);
      p.gazeX = lerp(p.gazeX, 0.55, Math.max(happyHold, leak));
      p.gazeY = lerp(p.gazeY, lerp(-0.7, -0.1, smoothstep(0.26, 0.6, q)), Math.max(happyHold, leak));
      blend(p, wide, bell(q, 0.26, 0.28, 0.34, 0.4) * k);
      blend(p, sad, leak * smoothstep(0.34, 0.5, q) * 0.8);
      p.pear += 0.2 * leak;
      // Blowing it back up: cheeks out, red in the face.
      blend(p, squeeze, blow);
      p.pear += 0.45 * blow;
      p.blush = Math.max(p.blush, blow);
      blend(p, wide, again);
      blend(p, sad, done);
      blend(p, halfLid, done * 0.5);
      p.pear += 0.35 * done;
      p.gazeY = lerp(p.gazeY, 0.7, done);
      return;
    }
    const lift = bell(q, 0.16, 0.34, 0.74, 0.79) * k;
    const after = bell(q, 0.78, 0.8, 0.94, 0.99) * k;
    p.y -= (7 + 1.5 * Math.sin(e / 300)) * lift;
    p.stretch += 0.05 * lift;
    p.pear += 0.25 * lift;
    p.gazeX = lerp(p.gazeX, 0.55, lift);
    p.gazeY = lerp(p.gazeY, -0.75, lift);
    blend(p, happy, lift * 0.5);
    if (v === 'popped') {
      blend(p, wide, after);
      p.y += 2 * bell(q, 0.8, 0.82, 0.86, 0.9) * k;
    } else {
      p.gazeX = lerp(p.gazeX, 0.5, after);
      p.gazeY = lerp(p.gazeY, -0.95, after);
      blend(p, sad, after * 0.5);
    }
  },
  stage(kit) {
    const { q, e, v, out, now, size, body, emotes, put, once, every, spawn, letter, hands, held } = kit;
    if (v === 'animal') {
      const sway = 7 * Math.sin(e / 520);
      const pull = smoothstep(0.22, 0.27, q);
      const fight = bell(q, 0.26, 0.28, 0.59, 0.62);
      if (q < 0.27) {
        put('balloon', lerp(28, 24, pull), lerp(6, 12, pull), sway * (1 - pull), 1.1 - 0.2 * pull);
        hands.push({ x: lerp(28, 24, pull), y: lerp(6, 12, pull) });
      }
      // A scuffle cloud of squeaking rubber, hands going at it inside.
      if (fight > 0.02) {
        for (let i = 0; i < 4; i++) {
          const a = e / 90 + i * 1.6;
          held.push({ kind: 'puff', x: body.x + 33 + 5 * Math.cos(a), y: body.y + 2 + 4 * Math.sin(a * 1.3), scale: (2.1 + 0.4 * Math.sin(e / 70 + i)) * fight * clamp(out, 0, 1), rot: 30 * i + e / 8, opacity: 1 });
        }
        hands.push({ x: 25 + 3 * Math.sin(e / 45), y: 4 + 3 * Math.cos(e / 38) }, { x: 41 + 3 * Math.cos(e / 41), y: 6 + 3 * Math.sin(e / 50) });
      }
      if (q >= 0.6) {
        // Ta-da: held up, and trotted along a little.
        const show = bell(q, 0.6, 0.62, 0.66, 0.7);
        const trot = smoothstep(0.7, 0.74, q);
        const dx = 31 + 3 * Math.sin(e / 260) * trot;
        const dy = 6 - 8 * show - 2 * Math.abs(Math.sin(e / 130)) * trot;
        put('balloonDog', dx, dy, -6 * Math.sin(e / 260) * trot, 1 + 0.18 * show);
        hands.push({ x: dx + 1, y: dy - 4 * size });
      }
      BALLOON_SQUEAKS.forEach((when, i) => {
        if (!once(`kyu${i}`, when)) return;
        letter(i % 2 ? 'キュッ' : 'キュキュッ', i % 2 ? -32 : 40, -30 + 4 * i, i % 2 ? -10 : 10);
      });
      if (once('ta', 0.61)) {
        for (const side of [-1, 1]) spawn({ kind: 'glint', life: 600, x: 26 + 16 * side, y: -22, scale0: 0.7, scale1: 1.7, spin: 180 });
        letter('ポンッ', -30, -34, -10);
      }
      if (once('wan', 0.76)) letter('ワン!', 40, -30, 10);
      if (emotes.love && once('heart', 0.8)) spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
      return { mouth: fight > 0.3 ? [0.16, 0] : q > 0.6 && q < 0.68 ? [0.55, 0] : q >= 0.68 ? [0.45, 1] : q < 0.22 ? [0.3, 1] : null, head: null };
    }
    if (v === 'deflate') {
      const sway = 7 * Math.sin(e / 520);
      const leak = smoothstep(0.27, 0.6, q);
      const jitter = bell(q, 0.27, 0.3, 0.56, 0.6);
      const limp = q >= 0.6;
      const toMouth = bell(q, 0.62, 0.66, 0.8, 0.84);
      const blow = bell(q, 0.66, 0.7, 0.76, 0.78);
      if (!limp) {
        // Shrinking and darting about as the air whistles out.
        put('balloon', 28, 6, sway * (1 - leak) + 12 * Math.sin(e / 45) * jitter, 1.1 * lerp(1, 0.55, leak), 1, 1 + 0.1 * Math.sin(e / 60) * jitter);
        hands.push({ x: 28, y: 6 });
      } else {
        // To blow it up again, its neck goes to its mouth and the skin hangs off to the side.
        const swell = 1 + 0.7 * blow - 0.7 * bell(q, 0.78, 0.79, 0.82, 0.84);
        if (toMouth < 0.5) {
          const x = lerp(32, 14, toMouth * 2);
          const y = lerp(10, 16, toMouth * 2);
          put('balloonLimp', x, y, -20, 1.2);
          hands.push({ x, y });
        } else {
          // Its neck at its mouth, the skin hanging off down to the right.
          put('balloonNeck', MOUTH.x + 2, MOUTH.y + 1, 200, 1.25 * swell);
          hands.push({ x: MOUTH.x + 5, y: MOUTH.y + 4 });
        }
      }
      if (q > 0.28 && q < 0.58 && every(240)) spawn({ kind: 'puff', life: 420, x: 30 + 4 * kit.flip(), y: -18, vx: 14 * kit.flip(), vy: 6, scale0: 0.4, scale1: 0.8 });
      if (once('pshu', 0.28)) letter('ぷしゅ〜〜', -40, -30, -10);
      if (once('ah', 0.42)) letter('あ…あ…', 34, -34, 10);
      if (once('again', 0.66)) letter('ふーっ!', -32, -30, -10);
      if (once('out', 0.79)) {
        spawn({ kind: 'puff', life: 520, x: 12, y: 14, vx: 20, vy: -4, scale0: 0.5, scale1: 1.1 });
        letter('ぷしゅ', 34, -26, 10);
      }
      if (once('gloom', 0.86) && emotes.manga) spawn({ kind: 'gloom', life: 1_500, x: -2, y: -36, scale0: 0.9, scale1: 1 });
      return { mouth: q < 0.26 ? [0.3, 1] : q < 0.6 ? [0.3, 0] : blow > 0.05 ? [0.12, 0] : q > 0.84 ? [0.14, 0] : null, head: null };
    }
    const popped = v === 'popped';
    const sway = 7 * Math.sin(e / 520);
    if (q < 0.78) {
      put('balloon', 28, 6, sway, 1.1);
      hands.push({ x: 28, y: 6 });
    } else if (!popped) {
      // Let go: up and away.
      const away = smoothstep(0.78, 1, q);
      put('balloon', 28 + 14 * away, 6 - 80 * away, sway + 12 * away, 1.1, 1 - smoothstep(0.7, 1, away));
      if (q < 0.94) hands.push({ x: 29, y: -17, wx: 5 * Math.sin(e / 80) });
    }
    if (once('end', 0.78)) {
      if (popped) {
        spawn({ kind: 'burst', life: 260, x: 28, y: -34, scale0: 0.9, scale1: 1.6 });
        kit.ripple(now, 26, 56, 0.5, 400);
        letter('パン!', -32, -32, -10);
      } else {
        letter('あ〜', -30, -32, -8);
      }
    }
    return { mouth: q >= 0.78 && q < 0.94 ? [0.5, 0] : q > 0.2 && q < 0.74 ? [0.3, 1] : null, head: null };
  },
};
