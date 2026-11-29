/** The built-in pastime `umbrella`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, FREE } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

export const umbrellaPastime: BuiltInPastime = {
  ms: 8_200,
  versions: [
    { name: 'dry', feelings: ['proud', 'joy', 'smug'], weight: 3 },
    { name: 'soaked', feelings: ['sad', 'angry', 'cry', 'sulk'] },
    // Blown inside out, and it fills with rain.
    { name: 'inside', feelings: ['confused', 'laugh', 'sulk'] },
    // The rain stops and a rainbow comes out.
    { name: 'rainbow', feelings: ['awe', 'joy', 'love'] },
  ],
  leans: { glum: 2, stressed: 1.3 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'inside' || v === 'rainbow') {
      const dismay = bell(q, 0.06, 0.1, 0.2, 0.26) * k;
      p.gazeY = lerp(p.gazeY, -0.85, dismay);
      p.slant += 9 * dismay;
      const smug = bell(q, 0.28, 0.34, 0.42, 0.46) * k;
      blend(p, halfLid, smug * 0.7);
      p.gazeX = lerp(p.gazeX, -0.5 * Math.sin(e / 700), smug);
      if (v === 'inside') {
        const gust = bell(q, 0.42, 0.44, 0.5, 0.54) * k;
        const filling = bell(q, 0.52, 0.56, 0.7, 0.72) * k;
        const dump = bell(q, 0.72, 0.73, 0.78, 0.82) * k;
        const drenched = smoothstep(0.8, 0.86, q) * k;
        blend(p, wide, gust);
        p.x += 4 * gust;
        p.rot += 12 * gust;
        p.gazeX = lerp(p.gazeX, 0.6, Math.max(gust, filling));
        p.gazeY = lerp(p.gazeY, -0.9, Math.max(gust, filling));
        p.slant += 10 * filling;
        p.lid = Math.max(p.lid, 0.25 * filling);
        blend(p, squeeze, dump);
        p.y += 3 * dump;
        p.stretch -= 0.12 * dump;
        blend(p, halfLid, drenched);
        p.lid = Math.max(p.lid, 0.5 * drenched);
        p.pear += 0.35 * drenched;
        p.slant += 5 * drenched;
      } else {
        const stops = bell(q, 0.5, 0.54, 0.6, 0.62) * k;
        const wonder = bell(q, 0.62, 0.66, 0.8, 0.84) * k;
        const glad = smoothstep(0.8, 0.86, q) * k;
        p.gazeX = lerp(p.gazeX, 0.4 * Math.sin((q - 0.5) * 40), stops);
        p.gazeY = lerp(p.gazeY, -0.6, stops);
        p.slant += 6 * stops;
        blend(p, wide, wonder);
        p.open += 0.15 * wonder;
        p.gazeY = lerp(p.gazeY, -1, Math.max(wonder, glad));
        p.gazeX = lerp(p.gazeX, 0, wonder);
        p.stretch += 0.04 * wonder;
        blend(p, happy, glad);
        p.blush = Math.max(p.blush, 0.8 * Math.max(wonder * 0.5, glad));
        p.rot += 5 * Math.sin(e / 300) * glad;
      }
      return;
    }
    const soaked = v === 'soaked';
    const dismay = bell(q, 0.06, 0.1, 0.2, 0.26) * k;
    const shake = bell(q, 0.8, 0.83, 0.9, 0.94) * k;
    p.gazeY = lerp(p.gazeY, -0.85, dismay);
    p.slant += 9 * dismay;
    if (soaked) {
      const gust = bell(q, 0.4, 0.42, 0.48, 0.54) * k;
      const wet = bell(q, 0.48, 0.56, 0.76, 0.82) * k;
      blend(p, wide, gust);
      p.gazeX = lerp(p.gazeX, 0.9, gust);
      p.gazeY = lerp(p.gazeY, -0.6, gust);
      blend(p, sad, wet);
      p.lid = Math.max(p.lid, 0.3 * wet);
      p.pear += 0.3 * wet;
      p.x += 2.2 * Math.sin(e / 36) * shake;
    } else {
      const smug = bell(q, 0.28, 0.36, 0.7, 0.76) * k;
      blend(p, halfLid, smug * 0.7);
      p.gazeX = lerp(p.gazeX, -0.5 * Math.sin(e / 700), smug);
      p.x += 1.2 * Math.sin(e / 40) * shake;
    }
  },
  stage(kit) {
    const { q, e, v, out, now, body, put, once, every, spawn, letter, hands, held } = kit;
    if (v === 'inside' || v === 'rainbow') {
      const inside = v === 'inside';
      const open = smoothstep(0.16, 0.24, q) * (inside ? 1 : 1 - smoothstep(0.56, 0.62, q));
      const flipped = inside && q >= 0.44;
      const cloudIn = smoothstep(0.02, 0.1, q);
      const cloudOut = smoothstep(inside ? 0.8 : 0.5, inside ? 0.94 : 0.64, q);
      const shake = 12 * Math.sin(e / 38) * bell(q, 0.42, 0.44, 0.5, 0.54);
      held.push({
        kind: 'cloud',
        x: lerp(-50, 0, cloudIn) + 70 * cloudOut,
        y: -58 + 2 * Math.sin(e / 500),
        scale: 1.25 * clamp(out, 0, 1),
        rot: 0,
        opacity: clamp(cloudIn * 2, 0, 1) * (1 - cloudOut),
      });
      // Tipped over its head to empty it: right onto itself.
      const tip = inside ? bell(q, 0.7, 0.73, 0.78, 0.82) : 0;
      const lower = inside ? smoothstep(0.84, 0.9, q) : smoothstep(0.56, 0.62, q);
      if (lower < 1) {
        put(flipped ? 'umbrellaInside' : 'umbrella', 21 + 4 * tip, 6 - 6 * tip, -22 + shake - 40 * tip + 50 * lower, 1, 1 - lower, flipped ? 1 : lerp(0.16, 1, open));
        hands.push({ x: 21, y: 7 });
      }
      const raining = inside ? q > 0.12 && q < 0.74 : q > 0.12 && q < 0.5;
      if (raining && every(110)) {
        const x = -22 + 46 * kit.random();
        const sheltered = !flipped && open > 0.5 && x > -16 && x < 32;
        kit.emit({ ...FREE, kind: 'drop', born: now, life: sheltered ? 330 : 720, x, y: -48, vy: 62, scale0: 0.6, scale1: 0.6 });
      }
      if (once('open', 0.18)) letter('バサッ', -34, -30, -10);
      if (inside) {
        if (once('gust', 0.42)) {
          spawn({ kind: 'puff', life: 520, x: -30, y: -10, vx: 60, vy: -6, scale0: 0.8, scale1: 1.5 });
          letter('ひゅ〜', 30, -34, 10);
        }
        if (once('flip', 0.44)) letter('ボフッ', -34, -36, -10);
        if (once('fill', 0.6)) letter('たぷたぷ…', 32, -32, 8);
        if (once('dump', 0.73)) {
          for (let i = 0; i < 8; i++) {
            spawn({ kind: 'drop', life: 560, x: -14 + 4 * i, y: -30, vx: -20 + 6 * i, vy: 10, gravity: 160, scale0: 0.8, scale1: 0.6 });
          }
          kit.ripple(now, 26, 54, 0.4, 360);
          letter('ザバーッ', -36, -34, -10);
        }
        if (q > 0.82 && every(380)) spawn({ kind: 'drop', life: 520, x: -16 + 32 * kit.random(), y: 18, vy: 20, gravity: 60, scale0: 0.5, scale1: 0.4 });
        return { mouth: q > 0.06 && q < 0.2 ? [0.4, 0] : q > 0.42 && q < 0.52 ? [0.5, 0] : q > 0.8 ? [0.12, 0] : null, head: null };
      }
      if (once('stop', 0.52)) letter('あれ?', 30, -34, 10);
      // The rainbow, rising over it.
      const bow = smoothstep(0.6, 0.72, q);
      if (bow > 0.02) {
        held.push({ kind: 'rainbow', x: body.x, y: body.y - 36, scale: 1.35 * lerp(0.8, 1, bow) * clamp(out, 0, 1), rot: 0, opacity: bow });
        for (const side of [-1, 1]) {
          held.push({ kind: 'cloud', x: body.x + 43 * side, y: body.y - 34, scale: 0.75 * bow * clamp(out, 0, 1), rot: 0, opacity: bow });
        }
      }
      if (once('niji', 0.68)) {
        for (const side of [-1, 1]) spawn({ kind: 'glint', life: 700, x: 30 * side, y: -60, scale0: 0.7, scale1: 1.7, spin: 160 });
        letter('にじだ…!', -38, -30, -10);
      }
      if (q > 0.72 && every(500)) spawn({ kind: 'glint', life: 800, x: -40 + 80 * kit.random(), y: -70 + 20 * kit.random(), scale0: 0.4, scale1: 1, spin: 80 });
      return { mouth: q > 0.06 && q < 0.2 ? [0.4, 0] : q > 0.64 && q < 0.82 ? [0.45, 0] : q >= 0.82 ? [0.45, 1] : null, head: null };
    }
    const soaked = v === 'soaked';
    const blown = soaked ? smoothstep(0.4, 0.52, q) : 0;
    const open = smoothstep(0.16, 0.24, q) * (1 - (soaked ? 0 : smoothstep(0.76, 0.82, q)));
    const cloudIn = smoothstep(0.02, 0.1, q);
    const cloudOut = smoothstep(0.72, 0.9, q);
    const shake = bell(q, 0.8, 0.83, 0.9, 0.94);
    // The cloud is the weather's, not its own: it does not ride on the body.
    held.push({
      kind: 'cloud',
      x: lerp(-50, 0, cloudIn) + 70 * cloudOut,
      y: -58 + 2 * Math.sin(e / 500),
      scale: 1.25 * clamp(out, 0, 1),
      rot: 0,
      opacity: clamp(cloudIn * 2, 0, 1) * (1 - cloudOut),
    });
    if (blown < 1) {
      // A gust turns it over and takes it.
      put('umbrella', 21 + 70 * blown, 6 - 46 * blown, -22 + 12 * Math.sin(e / 38) * shake + 110 * blown, 1, 1 - smoothstep(0.6, 1, blown), lerp(0.16, 1, open));
      if (blown < 0.2) hands.push({ x: 21, y: 7 });
    }
    if (q > 0.12 && q < 0.72 && every(110)) {
      const x = -22 + 46 * kit.random();
      // Under the canopy the rain stops short.
      const sheltered = blown < 0.3 && open > 0.5 && x > -16 && x < 32;
      kit.emit({ ...FREE, kind: 'drop', born: now, life: sheltered ? 330 : 720, x, y: -48, vy: 62, scale0: 0.6, scale1: 0.6 });
    }
    if (once('open', 0.18)) letter('バサッ', -34, -30, -10);
    if (soaked) {
      if (once('gust', 0.41)) {
        spawn({ kind: 'puff', life: 520, x: -30, y: -10, vx: 60, vy: -6, scale0: 0.8, scale1: 1.5 });
        letter('ひゅ〜', 30, -34, 10);
      }
      if (once('wet', 0.58)) letter('びしょ…', -34, -30, -10);
    }
    if (once('shake', 0.82)) {
      for (let i = 0; i < (soaked ? 6 : 4); i++) {
        spawn({ kind: 'drop', life: 420, x: soaked ? -15 + 6 * i : 12 + 6 * i, y: soaked ? -8 : -20, vx: -24 + 12 * i, vy: -16, gravity: 140, scale0: 0.6, scale1: 0.5 });
      }
    }
    return { mouth: (q > 0.06 && q < 0.2) || (soaked && q > 0.4 && q < 0.5) ? [0.4, 0] : null, head: null };
  },
};
