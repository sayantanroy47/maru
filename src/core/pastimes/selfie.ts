/** The built-in pastime `selfie`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';

export const selfiePastime: BuiltInPastime = {
  ms: 6_400,
  versions: [
    { name: 'great', feelings: ['proud', 'joy', 'love', 'smug'], weight: 3 },
    { name: 'blinked', feelings: ['embarrassed', 'laugh', 'no'] },
    // A little bird hops onto its head just as the shutter goes.
    { name: 'photobomb', feelings: ['laugh', 'confused', 'joy'] },
    // The flash goes off in its face: seeing spots.
    { name: 'flash', feelings: ['confused', 'shock', 'exhausted'] },
  ],
  leans: { happy: 2.4, glum: 0.3, stressed: 0.5 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'flash') {
      const posing = bell(q, 0.12, 0.22, 0.39, 0.4) * k;
      const blind = bell(q, 0.4, 0.405, 0.46, 0.5) * k;
      const spots = bell(q, 0.46, 0.5, 0.68, 0.72) * k;
      const check = bell(q, 0.72, 0.76, 0.94, 0.99) * k;
      blend(p, happy, posing * 0.55);
      p.wink = Math.max(p.wink, posing);
      p.rot += 8 * posing;
      p.gazeX = lerp(p.gazeX, 0.8, posing);
      p.gazeY = lerp(p.gazeY, -0.5, posing);
      // Right in the eyes.
      blend(p, squeeze, blind);
      p.y += 3 * blind;
      p.x -= 3 * blind;
      p.rot -= 10 * blind;
      p.stretch -= 0.08 * blind;
      // Seeing spots: squinting, blinking, swaying.
      blend(p, halfLid, spots);
      p.lid = Math.max(p.lid, 0.45 * spots);
      p.open = lerp(p.open, 0.2, spots * Math.max(0, Math.sin(e / 90)) * 0.8);
      p.rot += 8 * Math.sin(e / 210) * spots;
      p.gazeX = lerp(p.gazeX, 0.6 * Math.sin(e / 210), spots);
      p.gazeY = lerp(p.gazeY, 0.85, check);
      p.slant += 10 * check;
      p.lid = Math.max(p.lid, 0.25 * check);
      return;
    }
    if (v === 'photobomb') {
      const posing = bell(q, 0.12, 0.22, 0.52, 0.58) * k;
      const checking = bell(q, 0.62, 0.7, 0.74, 0.76) * k;
      const doubleTake = bell(q, 0.74, 0.76, 0.84, 0.86) * k;
      const laugh = smoothstep(0.85, 0.9, q) * k;
      blend(p, happy, posing * 0.55);
      p.wink = Math.max(p.wink, posing);
      p.rot += 8 * posing;
      p.gazeX = lerp(lerp(p.gazeX, 0.8, posing), 0, Math.max(checking, doubleTake));
      p.gazeY = lerp(lerp(p.gazeY, -0.5, posing), 0.85, checking);
      p.blush = Math.max(p.blush, 0.4 * posing);
      // Photo, head, photo: there is a bird on its head.
      blend(p, wide, doubleTake);
      p.gazeY = lerp(p.gazeY, Math.sin((q - 0.74) * 70) > -0.3 ? -1 : 0.85, doubleTake);
      p.y -= 2 * doubleTake;
      blend(p, happy, laugh);
      p.y -= 2.4 * Math.abs(Math.sin(e / 95)) * laugh;
      p.rot -= 5 * laugh;
      p.blush = Math.max(p.blush, 0.7 * laugh);
      return;
    }
    const blinked = v === 'blinked';
    const posing = bell(q, 0.12, 0.22, 0.52, 0.58) * k;
    const checking = bell(q, 0.62, 0.7, 0.92, 0.98) * k;
    blend(p, happy, posing * 0.55);
    if (blinked) blend(p, squeeze, bell(q, 0.37, 0.39, 0.45, 0.5) * k);
    else p.wink = Math.max(p.wink, posing);
    p.rot += 8 * posing;
    p.gazeX = lerp(lerp(p.gazeX, 0.8, posing), 0, checking);
    p.gazeY = lerp(lerp(p.gazeY, -0.5, posing), 0.85, checking);
    p.blush = Math.max(p.blush, 0.4 * posing);
    if (blinked) {
      const dismay = bell(q, 0.72, 0.78, 0.94, 0.99) * k;
      blend(p, sad, dismay * 0.8);
      p.pear += 0.2 * dismay;
    } else {
      blend(p, happy, bell(q, 0.74, 0.8, 0.94, 0.99) * 0.7 * k);
    }
  },
  stage(kit) {
    const { q, e, v, now, size, body, emotes, put, once, spawn, letter, sweat, hands, held } = kit;
    if (v === 'flash' || v === 'photobomb') {
      const flash = v === 'flash';
      const check = flash ? smoothstep(0.7, 0.76, q) : smoothstep(0.58, 0.68, q);
      const posing = q > 0.14 && q < (flash ? 0.4 : 0.56);
      // Flash: turned round the wrong way, the lens at its face.
      const x = lerp(flash ? 29 : 31, 0, check);
      const y = lerp(-19, 19, check);
      put('phone', x, y, lerp(flash ? -8 : 14, 0, check), 1.15);
      if (check < 0.5) {
        if (flash && q > 0.4) hands.push({ x: x + 1, y: y + 8 * size }, { x: -17, y: -4, wx: 1.6 * Math.sin(e / 55) * (q < 0.68 ? 1 : 0) });
        else hands.push({ x: x + 1, y: y + 8 * size }, { x: -28, y: -8, wx: posing ? 2.5 * Math.sin(e / 90) : 0 });
      } else hands.push({ x: -8 * size, y: y + 2 }, { x: 8 * size, y: y + 2 });
      if (once('flash', 0.4)) {
        kit.ripple(now, 26, flash ? 90 : 72, flash ? 1 : 0.75, 420);
        spawn({ kind: 'glint', life: flash ? 520 : 380, x: flash ? 12 : 31, y: -18, scale0: 1, scale1: flash ? 4.4 : 2.6, spin: 120 });
        letter('パシャ', -34, -30, -10);
      }
      if (flash) {
        if (once('ow', 0.41)) letter('まぶしっ', 28, -36, 10);
        // Spots before its eyes.
        const spots = bell(q, 0.44, 0.48, 0.68, 0.72);
        if (spots > 0.05) {
          for (let i = 0; i < 3; i++) {
            const a = e / 380 + i * 2.1;
            held.push({ kind: 'glint', x: body.x + 16 * Math.cos(a) - 2, y: body.y - 4 + 9 * Math.sin(a * 1.3), scale: (0.9 + 0.3 * Math.sin(e / 120 + i)) * spots, rot: e / 6, opacity: 0.85 * spots });
          }
        }
        if (once('chika', 0.55)) letter('チカチカ', -36, -30, -10);
        if (once('white', 0.8)) {
          spawn({ kind: 'question', life: 1_000, x: 24, y: -30, vy: -3, scale0: 0.4, scale1: 0.5 });
          letter('まっしろ…', -34, -30, -8);
        }
        return { mouth: posing ? [0.45, 1] : q < 0.5 ? [0.5, 0] : q > 0.8 ? [0.16, 0] : null, head: null };
      }
      // The friend hops up behind it and onto its head, just in time for the shot.
      const hop = smoothstep(0.28, 0.37, q);
      const off = smoothstep(0.9, 0.97, q);
      if (q > 0.24 && q < 0.97) {
        const cx = lerp(lerp(52, -4, hop), -40, off);
        const cy = lerp(lerp(26, -23, hop), 26, off) - 18 * Math.sin(hop * Math.PI) * (1 - off) - 16 * Math.sin(off * Math.PI);
        const pose = bell(q, 0.37, 0.39, 0.42, 0.45);
        put('chick', cx, cy, -18 * pose + 8 * Math.sin(e / 200) * (q > 0.45 ? 1 : 0), 1.15, smoothstep(0.24, 0.27, q));
      }
      if (once('piyo', 0.39)) letter('ピヨッ', -34, -44, -10);
      if (once('huh', 0.75)) {
        if (emotes.manga) spawn({ kind: 'shock', life: 420, x: 22, y: -30, scale0: 0.8, scale1: 1.1 });
        letter('えっ', 28, -30, 10);
      }
      if (once('haha', 0.87)) letter('あはは', 28, -32, 10);
      return { mouth: posing ? [0.45, 1] : q > 0.74 && q < 0.85 ? [0.4, 0] : q > 0.85 ? [0.55, 1] : null, head: null };
    }
    const blinked = v === 'blinked';
    const check = smoothstep(0.58, 0.68, q);
    const posing = q > 0.14 && q < 0.56;
    const x = lerp(31, 0, check);
    const y = lerp(-19, 19, check);
    put('phone', x, y, lerp(14, 0, check), 1.15);
    if (check < 0.5) hands.push({ x: x + 1, y: y + 8 * size }, { x: -28, y: -8, wx: posing ? 2.5 * Math.sin(e / 90) : 0 });
    else hands.push({ x: -8 * size, y: y + 2 }, { x: 8 * size, y: y + 2 });
    if (once('flash', 0.4)) {
      kit.ripple(now, 26, 72, 0.75, 420);
      spawn({ kind: 'glint', life: 380, x: 31, y: -22, scale0: 1, scale1: 2.6, spin: 120 });
      letter('パシャ', -34, -30, -10);
    }
    if (blinked && once('acha', 0.76)) {
      sweat();
      letter('あちゃー', -34, -30, -10);
    }
    if (!blinked && once('nice', 0.78)) spawn({ kind: 'glint', life: 520, x: 24, y: -20, scale0: 0.6, scale1: 1.6, spin: 160 });
    return { mouth: posing ? [0.45, 1] : !blinked && q > 0.76 ? [0.4, 1] : null, head: null };
  },
};
