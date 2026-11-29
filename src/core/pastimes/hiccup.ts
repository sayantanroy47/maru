/** The built-in pastime `hiccup`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** Hiccup, jump: how high the one big hiccup throws it, up and back down onto the ledge. */
function hiccupHeight(q: number): number {
  if (q < 0.52 || q > 0.665) return 0;
  const t = (q - 0.52) / 0.145;
  return 30 * 4 * t * (1 - t);
}

export const hiccupPastime: BuiltInPastime = {
  ms: 6_400,
  versions: [
    { name: 'cured', feelings: ['proud', 'joy', 'relieved'], weight: 2 },
    { name: 'again', feelings: ['confused', 'embarrassed', 'angry', 'sulk'] },
    // One hiccup so big it leaves the ground, and that was the last of them.
    { name: 'jump', feelings: ['shock', 'laugh', 'relieved'] },
  ],
  leans: {},
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'jump') {
      const hic = Math.max(bell(q, 0.1, 0.12, 0.14, 0.2), bell(q, 0.26, 0.28, 0.3, 0.36)) * k;
      const brace = bell(q, 0.38, 0.42, 0.5, 0.52) * k;
      const launch = hiccupHeight(q) * k;
      const land = bell(q, 0.66, 0.665, 0.7, 0.75) * k;
      const wait = bell(q, 0.72, 0.76, 0.84, 0.86) * k;
      const cured = smoothstep(0.86, 0.9, q) * k;
      p.y -= 5 * hic;
      p.stretch += 0.08 * hic;
      blend(p, wide, hic);
      // It feels a big one coming.
      blend(p, squeeze, brace);
      p.pear += 0.35 * brace;
      p.slant += 10 * brace;
      p.x += 0.8 * Math.sin(e / 34) * brace;
      p.y -= launch;
      p.stretch += 0.14 * clamp(launch / 10, 0, 1) * (q < 0.58 ? 1 : 0);
      blend(p, wide, clamp(launch / 10, 0, 1));
      p.rot += 20 * Math.sin((q - 0.52) * 30) * clamp(launch / 20, 0, 1);
      blend(p, squeeze, land);
      p.stretch -= 0.2 * land;
      p.y += 2 * land;
      // Waiting for the next one, which does not come.
      p.slant += 10 * wait;
      p.gazeX = lerp(p.gazeX, 0.5 * Math.sin((q - 0.72) * 30), wait);
      blend(p, happy, cured);
      p.blush = Math.max(p.blush, 0.6 * cured);
      return;
    }
    const again = v === 'again' ? bell(q, 0.93, 0.94, 0.955, 0.985) : 0;
    const hic = Math.max(bell(q, 0.1, 0.12, 0.14, 0.2), bell(q, 0.28, 0.3, 0.32, 0.38), bell(q, 0.46, 0.48, 0.5, 0.56), again) * k;
    const hold = bell(q, 0.58, 0.62, 0.82, 0.84) * k;
    const relief = bell(q, 0.84, 0.88, v === 'again' ? 0.92 : 1.1, v === 'again' ? 0.93 : 1.2) * k;
    p.y -= 5 * hic;
    p.stretch += 0.08 * hic - 0.05 * hold;
    blend(p, wide, hic);
    blend(p, squeeze, hold);
    p.pear += 0.42 * hold;
    p.blush = Math.max(p.blush, smoothstep(0.6, 0.82, q) * hold);
    p.x += 0.9 * Math.sin(e / 42) * hold * smoothstep(0.7, 0.82, q);
    blend(p, halfLid, relief * 0.7);
  },
  stage(kit) {
    const { q, v, now, once, spawn, letter, hands } = kit;
    if (v === 'jump') {
      for (const [name, when] of [['hic0', 0.12], ['hic1', 0.28]] as const) {
        if (!once(name, when)) continue;
        spawn({ kind: 'bubble', life: 900, x: MOUTH.x + 3, y: MOUTH.y - 2, vx: 6, vy: -16, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.5 });
        letter(when < 0.2 ? 'ひっく' : 'ひっ', when < 0.2 ? 28 : -32, -30, when < 0.2 ? 10 : -10);
      }
      if (q > 0.38 && q < 0.52) hands.push({ x: 2, y: 12 });
      if (once('big', 0.52)) {
        spawn({ kind: 'bubble', life: 1_100, x: MOUTH.x + 3, y: MOUTH.y - 2, vx: 8, vy: -20, wobble: 3, wobbleRate: 4, scale0: 1.2, scale1: 2.6 });
        for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 10 * side, y: 25, vx: 20 * side, vy: -4, scale0: 1, scale1: 1.8 });
        kit.ripple(now, 26, 70, 0.7, 460);
        letter('ヒック!!', 26, -40, 12);
      }
      // Up in the air, arms flung wide.
      const up = hiccupHeight(q);
      if (up > 6) hands.push({ x: -31, y: -16 }, { x: 31, y: -16 });
      if (once('land', 0.665)) {
        for (const side of [-1, 1]) spawn({ kind: 'dust', life: 520, x: 12 * side, y: 25, vx: 18 * side, vy: -6, scale0: 1, scale1: 1.7 });
        letter('ドスン', -34, -26, -10);
      }
      if (once('wait', 0.76)) letter('……', 28, -30, 0);
      if (once('cured', 0.87)) {
        spawn({ kind: 'glint', life: 560, x: 24, y: -22, scale0: 0.7, scale1: 1.6, spin: 160 });
        letter('とまった!', -36, -32, -10);
      }
      const hic = Math.max(bell(q, 0.1, 0.12, 0.14, 0.2), bell(q, 0.26, 0.28, 0.3, 0.36), bell(q, 0.52, 0.53, 0.56, 0.6));
      return { mouth: hic > 0.05 ? [0.6 * hic, 0] : q > 0.72 && q < 0.86 ? [0.1, 0] : q >= 0.86 ? [0.45, 1] : null, head: null };
    }
    const again = v === 'again';
    const hics: readonly number[] = again ? [0.12, 0.3, 0.48, 0.94] : [0.12, 0.3, 0.48];
    hics.forEach((when, index) => {
      if (!once(`hic${index}`, when)) return;
      spawn({ kind: 'bubble', life: 900, x: MOUTH.x + 3, y: MOUTH.y - 2, vx: 6, vy: -16, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.5 });
      letter(index === 1 ? 'ひっ' : 'ひっく', index % 2 ? -32 : 28, -30, index % 2 ? -10 : 10);
    });
    const hic = Math.max(...hics.map((when) => bell(q, when - 0.02, when, when + 0.02, when + 0.06)));
    // Holding its breath, a hand over its mouth.
    if (q > 0.6 && q < 0.84) hands.push({ x: 2, y: 12 });
    if (once('phew', 0.85)) {
      for (const side of [-1, 1]) {
        spawn({ kind: 'puff', life: 560, x: MOUTH.x + 6 * side, y: MOUTH.y, vx: 18 * side, vy: -6, scale0: 0.7, scale1: 1.4 });
      }
    }
    return { mouth: hic > 0.05 ? [0.6 * hic, 0] : q >= 0.85 && q < 0.92 ? [0.45, 0.4] : null, head: null };
  },
};
