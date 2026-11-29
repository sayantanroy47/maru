/** The built-in pastime `noodles`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** Spicy noodles: when it breathes fire, and how much. */
const SPICY_FIRES = [
  ['fire0', 0.43, 1],
  ['fire1', 0.78, 0.7],
] as const;

/** Endless noodle: how far the chopsticks have pulled it up out of the bowl, in three long pulls. */
function endlessLift(q: number): number {
  const pulls = 16 * smoothstep(0.12, 0.22, q) + 16 * smoothstep(0.28, 0.36, q) + 16 * smoothstep(0.42, 0.5, q);
  return pulls * (1 - smoothstep(0.56, 0.6, q));
}

export const noodlesPastime: BuiltInPastime = {
  ms: 8_600,
  versions: [
    { name: 'slurp', feelings: ['joy', 'love', 'proud', 'grateful'], weight: 3 },
    { name: 'splash', feelings: ['shock', 'embarrassed', 'laugh'] },
    // Hot. Hot hot hot. Fire.
    { name: 'spicy', feelings: ['panic', 'cry', 'determined'] },
    // One noodle that never ends.
    { name: 'endless', feelings: ['awe', 'exhausted', 'laugh'] },
  ],
  leans: { day: 2.5, evening: 2, morning: 0.5 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'spicy') {
      const slurp = Math.max(bell(q, 0.2, 0.24, 0.28, 0.3), bell(q, 0.66, 0.7, 0.74, 0.76)) * k;
      const heat = bell(q, 0.3, 0.32, 0.4, 0.42) * k;
      const fire = Math.max(bell(q, 0.42, 0.43, 0.48, 0.5), bell(q, 0.77, 0.78, 0.82, 0.84) * 0.7) * k;
      const fan = bell(q, 0.5, 0.52, 0.6, 0.62) * k;
      const resolve = bell(q, 0.62, 0.64, 0.66, 0.68) * k;
      const tears = smoothstep(0.84, 0.88, q) * k;
      blend(p, happy, slurp * 0.9);
      p.pear += 0.22 * slurp;
      p.gazeY = lerp(p.gazeY, 0.75, bell(q, 0.06, 0.12, 0.2, 0.24) * k);
      // It arrives a moment late, all at once.
      blend(p, wide, heat);
      p.slant += 8 * heat;
      p.blush = Math.max(p.blush, 1.2 * smoothstep(0.3, 0.38, q) * k);
      p.x += 0.8 * Math.sin(e / 30) * Math.max(heat, fan);
      blend(p, squeeze, fire);
      p.stretch += 0.1 * fire;
      p.rot -= 8 * fire;
      blend(p, sad, fan * 0.6);
      p.slant += 8 * fan;
      // And it goes back for more.
      blend(p, fierce, resolve + tears * 0.8);
      p.gazeY = lerp(p.gazeY, 0.75, resolve);
      p.y += 1.5 * Math.abs(Math.sin(e / 90)) * tears;
      return;
    }
    if (v === 'endless') {
      const lifting = endlessLift(q);
      const reach = clamp(lifting / 40, 0, 1) * k;
      const slurp = bell(q, 0.6, 0.62, 0.8, 0.82) * k;
      const full = smoothstep(0.6, 0.82, q);
      const end = bell(q, 0.82, 0.83, 0.86, 0.9) * k;
      const stuffed = smoothstep(0.86, 0.9, q) * k;
      p.gazeY = lerp(p.gazeY, -0.9, reach);
      p.gazeX = lerp(p.gazeX, 0.6, reach);
      p.stretch += 0.12 * reach;
      p.y -= 4 * reach;
      blend(p, wide, smoothstep(0.32, 0.5, q) * reach);
      p.slant += 8 * smoothstep(0.4, 0.58, q) * reach;
      // Slurping it down from the top: cheeks filling up.
      blend(p, squeeze, slurp * 0.7);
      p.pear += 0.5 * full * k;
      p.square += 0.2 * full * k;
      p.stretch -= 0.04 * full * k;
      blend(p, wide, end);
      p.y -= 3 * end;
      blend(p, halfLid, stuffed * 0.7);
      blend(p, happy, stuffed * 0.4);
      p.blush = Math.max(p.blush, 0.8 * Math.max(slurp, stuffed));
      return;
    }
    const slurp = Math.max(bell(q, 0.2, 0.24, 0.3, 0.34), bell(q, 0.42, 0.46, 0.52, 0.56), bell(q, 0.64, 0.68, 0.74, 0.78)) * k;
    blend(p, happy, slurp * 0.9);
    p.pear += 0.22 * slurp;
    p.blush = Math.max(p.blush, 0.5 * slurp);
    p.gazeY = lerp(p.gazeY, 0.75, (1 - slurp) * bell(q, 0.06, 0.12, 0.8, 0.86) * k);
    if (v === 'splash') {
      const splat = bell(q, 0.7, 0.71, 0.8, 0.88) * k;
      blend(p, squeeze, splat);
      p.y -= 3 * bell(q, 0.7, 0.71, 0.74, 0.8) * k;
    } else {
      const full = smoothstep(0.84, 0.9, q) * k;
      blend(p, happy, full);
      p.pear += 0.15 * full;
    }
  },
  stage(kit) {
    const { q, e, v, size, put, once, every, spawn, letter, sweat, tear, hands } = kit;
    if (v === 'spicy') {
      put('bowlSpicy', -4, 21, 0, 1.05);
      hands.push({ x: -4 - 15 * size, y: 22 });
      const lift = Math.max(bell(q, 0.12, 0.18, 0.24, 0.3), bell(q, 0.6, 0.66, 0.7, 0.76));
      if (lift > 0.05) {
        const x = lerp(2, 5, lift);
        const y = lerp(12, -3, lift);
        put('noodle', x, y, 0, 1.05, smoothstep(0.05, 0.3, lift));
        hands.push({ x: x + 14 * size, y: y - 11 * size });
      } else if (q > 0.5 && q < 0.62) {
        // Fanning its mouth, uselessly.
        hands.push({ x: 15, y: 10, wx: 3 * Math.sin(e / 40) });
      } else if (q > 0.3) hands.push({ x: 16, y: 6 });
      if (q < 0.3 && every(520)) spawn({ kind: 'steam', life: 1_200, x: -8 + 8 * kit.random(), y: 12, vy: -8, wobble: 2.4, wobbleRate: 3, scale0: 0.7, scale1: 1.2 });
      // Steam out of the top of its head.
      if (q > 0.32 && q < 0.64 && every(180)) spawn({ kind: 'steam', life: 900, x: -10 + 20 * kit.random(), y: -26, vy: -16, wobble: 2, wobbleRate: 4, scale0: 0.9, scale1: 1.6 });
      if (once('zuru', 0.25)) letter('ずるっ', 28, -30, 10);
      if (once('ka', 0.32)) {
        sweat();
        letter('カーッ', -34, -32, -10);
      }
      for (const [name, when, power] of SPICY_FIRES) {
        if (!once(name, when)) continue;
        for (let i = 0; i < 3; i++) spawn({ kind: 'flame', life: 520, x: MOUTH.x + 6 + 5 * i, y: MOUTH.y - 1, vx: 44 + 12 * i, vy: -4 + 4 * i, scale0: 0.8 * power, scale1: 1.6 * power, rot0: -8 + 8 * i });
        letter(power > 0.9 ? 'ボォッ!' : 'ボッ', 30, -36, 10);
      }
      if (once('hii', 0.52)) letter('ひぃ〜', -32, -30, -10);
      if (once('more', 0.63)) letter('まだまだ!', 30, -34, 10);
      if (q > 0.84 && every(300)) tear();
      if (once('umai', 0.88)) letter('うまい…!', -34, -30, -8);
      const fire = Math.max(bell(q, 0.42, 0.43, 0.48, 0.5), bell(q, 0.77, 0.78, 0.82, 0.84));
      const slurp = Math.max(bell(q, 0.2, 0.24, 0.28, 0.3), bell(q, 0.66, 0.7, 0.74, 0.76));
      return { mouth: fire > 0.05 ? [0.9 * fire, 0] : slurp > 0.05 ? [0.3 * slurp, 0] : q > 0.5 && q < 0.62 ? [0.55, 0] : q > 0.84 ? [0.3, 0.2] : null, head: null };
    }
    if (v === 'endless') {
      const lifted = endlessLift(q);
      const slurping = bell(q, 0.6, 0.62, 0.8, 0.82);
      // Pulled up and out to the side, clear of its face.
      const cx = 3 + 24 * clamp(lifted / 48, 0, 1);
      const cy = q < 0.6 ? 12 - lifted : lerp(-3, 9, slurping);
      // The strand, from the chopsticks down into the bowl, in as many lengths as it takes.
      if (q < 0.83) {
        const running = Math.floor(e / (slurping > 0.3 ? 70 : 160)) % 2 === 0;
        const drop = 18 - cy;
        const lean = Math.atan2(cx - 4, Math.max(1, drop));
        for (let i = 0; i < 3 && i * 22 < drop / Math.cos(lean); i++) {
          const along = 2 + 22 * i;
          put(running === (i % 2 === 0) ? 'strandA' : 'strandB', cx + 1 - along * Math.sin(lean), cy + along * Math.cos(lean), (lean * 180) / Math.PI, 1);
        }
      }
      put('bowl', -4, 21, 0, 1.05);
      hands.push({ x: -4 - 15 * size, y: 22 });
      if (q > 0.1 && q < 0.83) {
        put('noodle', cx, cy, 0, 1.05);
        hands.push({ x: cx + 14 * size, y: cy - 11 * size });
      }
      for (const [name, when] of [['pull0', 0.22], ['pull1', 0.36], ['pull2', 0.5]] as const) {
        if (once(name, when)) letter(when < 0.3 ? 'あれ?' : when < 0.45 ? 'まだ…' : 'ながっ!', when < 0.45 ? -34 : 30, -30, when < 0.45 ? -10 : 10);
      }
      if (slurping > 0.5 && every(300)) letter('ずるずる', 30 * kit.flip(), -26 - 6 * kit.random(), 10 * kit.flip());
      if (once('end', 0.83)) {
        spawn({ kind: 'spark', life: 420, x: MOUTH.x + 4, y: MOUTH.y - 4, scale0: 0.6, scale1: 1.4, spin: 300 });
        letter('ちゅるん', -34, -34, -10);
      }
      if (once('puha', 0.9)) {
        spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
        letter('ぷはー', 28, -30, 8);
      }
      return { mouth: slurping > 0.05 ? [0.25 * slurping, 0] : q > 0.83 && q < 0.88 ? [0.12, 0] : q >= 0.88 ? [0.4, 1] : lifted > 10 ? [0.35, 0] : null, head: null };
    }
    const splash = v === 'splash';
    const lifts = [0.14, 0.36, 0.58] as const;
    const eating = bell(q, 0.04, 0.1, 0.82, 0.9);
    put('bowl', -4, 21, 0, 1.05);
    hands.push({ x: -4 - 15 * size, y: 22 });
    // Lifted from the bowl to its mouth, slurped, gone.
    const lift = Math.max(...lifts.map((when) => bell(q, when, when + 0.06, when + 0.12, when + 0.16)));
    const index = lifts.filter((when) => q >= when).length - 1;
    const since = index >= 0 ? q - (lifts[index] ?? 0) : 1;
    if (lift > 0.05 && since < 0.16) {
      const x = lerp(2, 5, lift);
      const y = lerp(12, -3, lift);
      put('noodle', x, y, 0, 1.05, 1 - smoothstep(0.11, 0.15, since));
      hands.push({ x: x + 14 * size, y: y - 11 * size });
    } else if (eating > 0.3) {
      hands.push({ x: 16, y: 6 });
    }
    if (eating > 0.5 && every(520)) {
      spawn({ kind: 'steam', life: 1_200, x: -8 + 8 * kit.random(), y: 12, vy: -8, wobble: 2.4, wobbleRate: 3, scale0: 0.7, scale1: 1.2 });
    }
    lifts.forEach((when, i) => {
      if (once(`slurp${i}`, when + 0.07)) letter(i === 1 ? 'ずるっ' : 'ずるずる', i % 2 ? -34 : 28, -30, i % 2 ? -10 : 10);
    });
    const slurp = Math.max(bell(q, 0.2, 0.24, 0.3, 0.34), bell(q, 0.42, 0.46, 0.52, 0.56), bell(q, 0.64, 0.68, 0.74, 0.78));
    if (splash) {
      if (once('picha', 0.7)) {
        for (let i = 0; i < 5; i++) {
          spawn({ kind: 'drop', life: 520, x: 4, y: 6, vx: -24 + 12 * i, vy: -26 - 8 * kit.random(), gravity: 150, scale0: 0.6, scale1: 0.5 });
        }
        letter('ぴちゃっ', -34, -30, -10);
      }
      // Wiping its face.
      if (q > 0.8 && q < 0.95) hands.push({ x: 8, y: 2, wx: 3 * Math.sin(e / 70) });
      return { mouth: slurp > 0.05 ? [0.3 * slurp, 0] : null, head: null };
    }
    if (once('puha', 0.86)) {
      spawn({ kind: 'puff', life: 700, x: MOUTH.x + 4, y: MOUTH.y, vx: 9, vy: -5, scale0: 0.6, scale1: 1.3 });
      letter('ぷはー', 28, -30, 8);
    }
    return { mouth: slurp > 0.05 ? [0.3 * slurp, 0] : q > 0.84 ? [0.45, 1] : null, head: null };
  },
};
