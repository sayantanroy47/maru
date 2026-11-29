/** The built-in pastime `dance`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** Dancing, spin: how many turns it has made, speeding up then slowing to a stop. */
function spinTurns(q: number): number {
  const t = clamp((q - 0.32) / 0.26, 0, 1);
  // Six turns, eased in and out, so it winds up and runs down.
  return 6 * t * t * (3 - 2 * t);
}

export const dancePastime: BuiltInPastime = {
  ms: 7_000,
  versions: [
    { name: 'nailed', feelings: ['proud', 'joy', 'excited'], weight: 2 },
    { name: 'tripped', feelings: ['embarrassed', 'laugh', 'nervous'] },
    // A spin, and another, and the room keeps going after it stops.
    { name: 'spin', feelings: ['confused', 'laugh', 'exhausted'] },
  ],
  leans: { happy: 3.5, tired: 0.3, glum: 0.3, stressed: 0.4 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'spin') {
      const on = bell(q, 0.04, 0.1, 0.3, 0.34) * k;
      const step = Math.sin((e / 840) * Math.PI * 2);
      p.x += 5 * step * on;
      p.y -= 4.2 * Math.abs(Math.sin((e / 420) * Math.PI)) * on;
      p.rot += 11 * step * on;
      blend(p, happy, 0.7 * on);
      p.blush = Math.max(p.blush, 0.4 * on);
      // The spin: its face whipping round, faster and faster.
      const spin = bell(q, 0.32, 0.36, 0.56, 0.58) * k;
      const turn = spinTurns(q);
      const facing = Math.sin(turn * Math.PI * 2);
      p.gazeX = lerp(p.gazeX, facing, spin);
      p.x += 2.4 * facing * spin;
      p.stretch += 0.08 * spin;
      p.y -= 3 * spin;
      blend(p, happy, spin * 0.8);
      // Stopped. The room has not.
      const dizzy = bell(q, 0.58, 0.6, 0.8, 0.82) * k;
      const plop = bell(q, 0.8, 0.81, 0.84, 0.88) * k;
      const giggle = smoothstep(0.86, 0.9, q) * k;
      p.x += 4 * Math.cos(e / 190) * dizzy;
      p.y += 1.5 * Math.sin(e / 190) * dizzy;
      p.rot += 14 * Math.cos(e / 190) * dizzy;
      blend(p, halfLid, dizzy * 0.6);
      p.gazeX = lerp(p.gazeX, 0.8 * Math.sin(e / 140), dizzy);
      p.gazeY = lerp(p.gazeY, 0.6 * Math.cos(e / 140), dizzy);
      p.slant += 8 * dizzy;
      blend(p, squeeze, plop);
      p.stretch -= 0.2 * plop;
      p.y += 3 * plop;
      blend(p, happy, giggle);
      p.y -= 1.8 * Math.abs(Math.sin(e / 100)) * giggle;
      p.blush = Math.max(p.blush, 0.7 * giggle);
      return;
    }
    const tripped = v === 'tripped';
    const on = (tripped ? bell(q, 0.04, 0.1, 0.66, 0.7) : bell(q, 0.04, 0.1, 0.82, 0.86)) * k;
    const step = Math.sin((e / 840) * Math.PI * 2);
    p.x += 5 * step * on;
    p.y -= 4.2 * Math.abs(Math.sin((e / 420) * Math.PI)) * on;
    p.rot += 11 * step * on;
    p.stretch += 0.03 * Math.sin((e / 210) * Math.PI) * on;
    blend(p, happy, 0.7 * on);
    p.blush = Math.max(p.blush, 0.4 * on);
    if (tripped) {
      const stumble = bell(q, 0.68, 0.72, 0.8, 0.88) * k;
      blend(p, wide, stumble);
      p.rot += 36 * stumble;
      p.x += 7 * stumble;
      p.y += 3 * stumble;
      const sheepish = smoothstep(0.88, 0.94, q) * k;
      blend(p, happy, sheepish * 0.7);
      p.blush = Math.max(p.blush, 0.8 * sheepish);
    } else {
      // The big finish.
      const finish = smoothstep(0.86, 0.9, q) * k;
      blend(p, happy, finish);
      p.stretch += 0.06 * finish;
      p.y -= 2 * finish;
    }
  },
  stage(kit) {
    const { q, e, v, body, emotes, once, every, spawn, letter, sweat, hands, held } = kit;
    if (v === 'spin') {
      const on = bell(q, 0.04, 0.1, 0.3, 0.34);
      const step = Math.sin((e / 840) * Math.PI * 2);
      const spin = bell(q, 0.32, 0.36, 0.56, 0.58);
      const dizzy = bell(q, 0.58, 0.6, 0.8, 0.82);
      if (spin > 0.3) {
        // Arms out, swinging round with it.
        const facing = Math.cos(spinTurns(q) * Math.PI * 2);
        hands.push({ x: -30 * facing, y: -6 }, { x: 30 * facing, y: -6 });
      } else if (dizzy > 0.3) {
        hands.push({ x: -30, y: 2 + 4 * Math.sin(e / 190) }, { x: 30, y: 2 - 4 * Math.sin(e / 190) });
      } else if (q < 0.34) hands.push({ x: -28, y: -4 - 14 * step * on }, { x: 28, y: -4 + 14 * step * on });
      if (emotes.music && on > 0.5 && every(560)) {
        spawn({ kind: 'note', life: 1_100, x: 26 * kit.flip(), y: -24, vx: 8 * kit.flip(), vy: -13, wobble: 3, wobbleRate: 5, scale0: 1.2, scale1: 1.8, rot0: 12 * kit.flip() });
      }
      if (spin > 0.4 && every(90)) {
        spawn({ kind: 'streak', life: 260, x: 30 * kit.flip(), y: -10 + 20 * kit.random(), vx: -50 * kit.flip(), scale0: 1, scale1: 0.4, rot0: 90 });
      }
      if (once('run', 0.1)) letter('ルンルン', -36, -32, -10);
      if (once('kuru', 0.38)) letter('くるくる〜', 30, -36, 10);
      // Stars round its head while the room spins.
      if (dizzy > 0.05) {
        for (let i = 0; i < 3; i++) {
          const a = e / 220 + (i * Math.PI * 2) / 3;
          held.push({ kind: 'spark', x: body.x + 22 * Math.cos(a), y: body.y - 30 + 5 * Math.sin(a), scale: 1.2 * dizzy, rot: e / 4, opacity: dizzy });
        }
      }
      if (once('fura', 0.64)) letter('ふらふら〜', -36, -30, -10);
      if (once('pette', 0.81)) {
        for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 12 * side, y: 25, vx: 16 * side, vy: -6, scale0: 1, scale1: 1.6 });
        letter('ぺたん', 30, -28, 10);
      }
      return { mouth: on > 0.3 ? [0.3 + 0.15 * Math.abs(step), 1] : spin > 0.3 ? [0.5, 1] : dizzy > 0.3 ? [0.22 + 0.06 * Math.sin(e / 120), 0] : q > 0.86 ? [0.45, 1] : null, head: null };
    }
    const tripped = v === 'tripped';
    const on = tripped ? bell(q, 0.04, 0.1, 0.66, 0.7) : bell(q, 0.04, 0.1, 0.82, 0.86);
    const step = Math.sin((e / 840) * Math.PI * 2);
    const finish = tripped ? 0 : smoothstep(0.86, 0.9, q);
    if (finish > 0.3) hands.push({ x: -27, y: -18 }, { x: 27, y: -18 });
    else if (q < 0.9) hands.push({ x: -28, y: -4 - 14 * step * on }, { x: 28, y: -4 + 14 * step * on });
    if (emotes.music && on > 0.5 && every(560)) {
      spawn({ kind: 'note', life: 1_100, x: 26 * kit.flip(), y: -24, vx: 8 * kit.flip(), vy: -13, wobble: 3, wobbleRate: 5, scale0: 1.2, scale1: 1.8, rot0: 12 * kit.flip() });
    }
    if (once('run', 0.1)) letter('ルンルン', -36, -32, -10);
    if (tripped) {
      if (once('oto', 0.69)) {
        for (const side of [-1, 1]) spawn({ kind: 'puff', life: 480, x: 10 * side, y: 24, vx: 18 * side, vy: -6, scale0: 0.6, scale1: 1.2 });
        letter('おっと', 30, -30, 10);
      }
      if (once('phew', 0.86)) sweat();
      const yelp = bell(q, 0.68, 0.7, 0.78, 0.84);
      return { mouth: yelp > 0.05 ? [0.6 * yelp, 0] : on > 0.3 ? [0.3 + 0.15 * Math.abs(step), 1] : null, head: null };
    }
    if (once('jan', 0.87)) {
      for (const side of [-1, 1]) spawn({ kind: 'glint', life: 560, x: 30 * side, y: -28, scale0: 0.7, scale1: 1.7, spin: 180 });
      letter('じゃん', 28, -38, 10);
    }
    return { mouth: [0.3 + 0.15 * Math.abs(step) * on + 0.2 * finish, 1], head: null };
  },
};
