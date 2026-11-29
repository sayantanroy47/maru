/** The built-in pastime `plant`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, happy, sad, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';

export const plantPastime: BuiltInPastime = {
  ms: 9_000,
  versions: [
    { name: 'blooms', feelings: ['love', 'proud', 'joy'], weight: 2 },
    { name: 'wilts', feelings: ['sad', 'cry', 'shock'] },
    // It does not stop growing.
    { name: 'giant', feelings: ['shock', 'awe', 'laugh'] },
  ],
  leans: { morning: 1.8, day: 1.3, night: 0.3 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'giant') {
      const pour = bell(q, 0.18, 0.26, 0.54, 0.6) * k;
      const growing = bell(q, 0.62, 0.64, 0.8, 0.84) * k;
      const tower = smoothstep(0.66, 0.8, q);
      const bloom = bell(q, 0.8, 0.82, 0.86, 0.9) * k;
      const laugh = smoothstep(0.88, 0.93, q) * k;
      p.gazeX = lerp(p.gazeX, 0.8, pour);
      p.gazeY = lerp(p.gazeY, 0.6, pour);
      p.rot += 6 * pour;
      // Following it up, and up, leaning back further and further.
      blend(p, wide, Math.max(growing, bloom));
      p.open += 0.2 * bloom;
      p.gazeX = lerp(p.gazeX, 0.6, Math.max(growing, bloom, laugh));
      p.gazeY = lerp(p.gazeY, lerp(0.4, -1, tower), Math.max(growing, bloom, laugh));
      p.rot -= 12 * tower * k;
      p.stretch -= 0.05 * tower * k;
      p.y += 2 * tower * k;
      p.x -= 3 * tower * k;
      blend(p, happy, laugh);
      p.y -= 1.6 * Math.abs(Math.sin(e / 100)) * laugh;
      return;
    }
    const wilts = v === 'wilts';
    const pour = (wilts ? bell(q, 0.18, 0.26, 0.66, 0.72) : bell(q, 0.18, 0.26, 0.54, 0.6)) * k;
    const turn = wilts ? 0.74 : 0.64;
    const after = smoothstep(turn, turn + 0.06, q) * k;
    p.gazeX = lerp(p.gazeX, 0.8, Math.max(pour, after));
    p.gazeY = lerp(p.gazeY, 0.6, Math.max(pour, after));
    p.rot += 6 * pour;
    blend(p, wide, bell(q, turn, turn + 0.02, turn + 0.08, turn + 0.14) * 0.6 * k);
    if (wilts) {
      blend(p, sad, smoothstep(0.84, 0.9, q) * 0.85 * k);
    } else {
      blend(p, happy, smoothstep(0.74, 0.8, q) * k);
      p.blush = Math.max(p.blush, 0.6 * after);
    }
  },
  stage(kit) {
    const { q, e, v, size, emotes, put, once, every, spawn, letter, sweat, hands } = kit;
    if (v === 'giant') {
      const pour = bell(q, 0.18, 0.26, 0.54, 0.6);
      // Shooting up out of the pot, in jerks, with a shake at each.
      const grow = smoothstep(0.64, 0.8, q);
      const jerk = 0.08 * Math.max(0, Math.sin(q * 140)) * bell(q, 0.64, 0.66, 0.78, 0.8);
      const shake = 2 * Math.sin(e / 30) * bell(q, 0.62, 0.64, 0.78, 0.82);
      if (grow > 0.01) put('beanstalk', 30 + shake, 13, shake, (0.15 + 0.85 * grow + jerk) * 1.05);
      put('pot', 30 + shake, 16, 0, 1.05);
      const canOut = bell(q, 0.08, 0.14, 0.56, 0.62);
      if (canOut > 0.05) {
        const cx = lerp(6, 10, pour);
        const cy = lerp(8, -6, pour);
        put('can', cx, cy, 34 * pour, 0.95 * canOut);
        hands.push({ x: cx - 12 * size, y: cy + 1 });
        if (pour > 0.7 && every(130)) spawn({ kind: 'drop', life: 330, x: cx + 17, y: cy + 8, vx: 4, vy: 44, scale0: 0.5, scale1: 0.5 });
      }
      if (once('rumble', 0.62)) letter('ゴゴゴ…', -36, -28, -10);
      if (once('nyoki', 0.68)) {
        for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 30 + 10 * side, y: 22, vx: 16 * side, vy: -6, scale0: 1, scale1: 1.6 });
        letter('ニョキニョキ', 42, -20, 10);
      }
      if (once('don', 0.81)) {
        for (const side of [-1, 1]) spawn({ kind: 'glint', life: 600, x: 30 + 16 * side, y: -66, scale0: 0.8, scale1: 2, spin: 160 });
        if (emotes.manga) spawn({ kind: 'shock', life: 460, x: -20, y: -30, scale0: 0.8, scale1: 1.1 });
        letter('ドーン!', -38, -36, -10);
      }
      if (once('haha', 0.9)) letter('あはは…', -34, -26, -8);
      if (q > 0.84 && q < 0.95) hands.push({ x: -28, y: -10 });
      return { mouth: q > 0.64 && q < 0.88 ? [0.5 + 0.2 * bell(q, 0.8, 0.82, 0.86, 0.9), 0] : q >= 0.88 ? [0.45, 1] : null, head: null };
    }
    const wilts = v === 'wilts';
    const pour = wilts ? bell(q, 0.18, 0.26, 0.66, 0.72) : bell(q, 0.18, 0.26, 0.54, 0.6);
    const turn = wilts ? 0.74 : 0.64;
    const turned = q >= turn;
    put(turned ? (wilts ? 'potWilt' : 'potBloom') : 'pot', 30, 16, 0, 1.05 + (turned && !wilts ? 0.14 * bell(q, turn, turn + 0.02, turn + 0.04, turn + 0.1) : 0));
    const canOut = bell(q, 0.08, 0.14, turn - 0.04, turn + 0.04);
    if (canOut > 0.05) {
      const cx = lerp(6, 10, pour);
      const cy = lerp(8, -6, pour);
      put('can', cx, cy, 34 * pour, 0.95 * canOut);
      hands.push({ x: cx - 12 * size, y: cy + 1 });
      if (pour > 0.7 && every(130)) spawn({ kind: 'drop', life: 330, x: cx + 17, y: cy + 8, vx: 4, vy: 44, scale0: 0.5, scale1: 0.5 });
      // Too much: it runs over the sides.
      if (wilts && q > 0.52 && kit.flip() > 0 && pour > 0.7) {
        if (once(`spill${Math.floor(q * 40)}`, q)) spawn({ kind: 'drop', life: 380, x: 24 + 12 * kit.random(), y: 18, vx: -6 + 12 * kit.random(), vy: 10, scale0: 0.5, scale1: 0.4 });
      }
    } else if (q > turn + 0.08 && q < 0.95) {
      hands.push({ x: 22, y: 12 });
    }
    if (once('turn', turn)) {
      if (wilts) {
        sweat();
        letter('しおしお…', -34, -30, -10);
      } else {
        spawn({ kind: 'glint', life: 560, x: 31, y: -12, scale0: 0.7, scale1: 1.8, spin: 160 });
        if (emotes.love) spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
        letter('ぽんっ', -32, -30, -10);
      }
    }
    return { mouth: q > turn && q < turn + 0.1 ? [0.5, 0] : !wilts && q >= turn + 0.1 ? [0.4, 1] : null, head: null };
  },
};
