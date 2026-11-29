/**
 * The built-in pastime `kite`, written against the kit (`../pastime-kit.ts`).
 *
 * Out on a string from its right hand. It soars and loops the loop; it turns
 * in the wind and wraps it up like a parcel; a gust takes it, string and all;
 * or there is simply no wind, however hard it runs.
 */
import { blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, type PastimeDef, type PastimeStage } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';
import { HUSH, RAD, say, span, sparkle, startle } from './stage-helpers';

const KITE = { x: 0, y: 0, rot: 0, scale: 1, opacity: 1, held: true, endX: 0, endY: 0 };

const STRING_X = 24;

const STRING_Y = 2;

/** Where the kite is, for each way it can go. */
function kiteAt(q: number, e: number, v: string): typeof KITE {
  KITE.scale = 1;
  KITE.opacity = 1;
  KITE.held = true;
  if (v === 'noWind') {
    // Held up high, thrown, and down it comes.
    const toss = smoothstep(0.14, 0.19, q);
    const flop = smoothstep(0.19, 0.26, q);
    KITE.x = lerp(lerp(0, 22, toss), 36, flop) + 4 * Math.sin(e / 60) * toss * (1 - flop);
    KITE.y = lerp(lerp(-62, -62, toss), 15, flop * flop);
    KITE.rot = lerp(0, -80, flop) + 20 * Math.sin(e / 70) * toss * (1 - flop);
    // Dragged along the floor.
    const drag = bell(q, 0.28, 0.32, 0.48, 0.52);
    KITE.y -= 2.2 * Math.abs(Math.sin(e / 100)) * drag;
    KITE.rot += 7 * Math.sin(e / 100) * drag;
    // A breath of wind, and then none.
    const breeze = bell(q, 0.68, 0.71, 0.75, 0.78);
    KITE.y -= 11 * breeze;
    KITE.rot = lerp(KITE.rot, -40, breeze);
    return KITE;
  }
  // Up from low on its right as it runs.
  const rise = smoothstep(0.04, 0.3, q);
  KITE.x = lerp(44, 32, rise) + 9 * Math.sin(e / 900) * rise;
  KITE.y = lerp(16, -50, rise) + 6 * Math.sin(e / 650) * rise;
  KITE.rot = lerp(-70, 0, rise) + 10 * Math.sin(e / 700);
  if (v === 'soar' && q > 0.58 && q < 0.68) {
    // Loop the loop.
    const turn = smoothstep(0.58, 0.68, q) * Math.PI * 2;
    KITE.x += 12 * Math.sin(turn);
    KITE.y -= 12 * (1 - Math.cos(turn));
    KITE.rot += (turn * 180) / Math.PI;
  } else if (v === 'tangled' && q > 0.42) {
    // The wind turns, and it comes round and round it.
    const u = smoothstep(0.44, 0.68, q);
    const lurch = smoothstep(0.42, 0.46, q);
    const theta = (-55 + 540 * u) * RAD;
    const radius = lerp(56, 31, u);
    KITE.x = lerp(KITE.x, radius * Math.cos(theta), lurch);
    KITE.y = lerp(KITE.y, radius * Math.sin(theta) - 4, lurch);
    // Tail outward, so it never trails across its face.
    KITE.rot = lerp(KITE.rot, (theta / RAD) - 90, lurch);
    KITE.opacity = q < 0.68 ? 1 : 0;
  } else if (v === 'away' && q > 0.52) {
    // Up and away, smaller and smaller with distance.
    const u = smoothstep(0.52, 1, q);
    KITE.x += 8 * smoothstep(0.52, 0.55, q) + 22 * u;
    KITE.y -= 6 * smoothstep(0.52, 0.55, q) + 14 * u;
    KITE.scale = 1 - 0.65 * u;
    KITE.opacity = 1 - smoothstep(0.9, 1, q);
    KITE.held = q < 0.53;
    KITE.endX = KITE.x - 6 - 4 * u;
    KITE.endY = KITE.y + 36 * KITE.scale + 3 * Math.sin(e / 300);
  }
  return KITE;
}

export const kitePastime: PastimeDef = {
  ms: 9_800,
  versions: [
    { name: 'soar', feelings: ['joy', 'excited', 'proud'], weight: 2 },
    { name: 'tangled', feelings: ['embarrassed', 'confused', 'laugh'] },
    { name: 'away', feelings: ['sad', 'cry', 'shock'] },
    { name: 'noWind', feelings: ['sulk', 'bored', 'sad'] },
  ],
  leans: { day: 2.5, morning: 1.4, evening: 0.6, night: 0, happy: 2, glum: 0.6, tired: 0.4 },

  pose(p, { q, e, v, k }) {
    const at = kiteAt(q, e, v);
    if (v === 'noWind') {
      const up = bell(q, 0.03, 0.07, 0.13, 0.16) * k;
      p.stretch += 0.08 * up;
      p.y -= 2 * up;
      p.gazeY = lerp(p.gazeY, -0.8, up);
      blend(p, happy, 0.6 * up);
      const watch = bell(q, 0.16, 0.18, 0.26, 0.28) * k;
      p.gazeX = lerp(p.gazeX, 0.6, watch);
      p.gazeY = lerp(p.gazeY, lerp(-0.7, 0.6, smoothstep(0.19, 0.26, q)), watch);
      // Running up and down, towing it.
      const run = bell(q, 0.28, 0.32, 0.48, 0.52) * k;
      p.x += 6 * Math.sin(e / 230) * run;
      p.y -= 2.4 * Math.abs(Math.sin(e / 115)) * run;
      blend(p, fierce, 0.5 * run);
      p.rot += 6 * Math.cos(e / 230) * run;
      // A wet finger held up to the wind.
      const test = bell(q, 0.52, 0.56, 0.66, 0.68) * k;
      p.gazeX = lerp(p.gazeX, 0.3, test);
      p.gazeY = lerp(p.gazeY, -0.8, test);
      p.slant += 6 * test;
      blend(p, halfLid, 0.4 * test);
      const hope = bell(q, 0.68, 0.7, 0.75, 0.78) * k;
      blend(p, wide, hope);
      p.gazeX = lerp(p.gazeX, 0.7, hope);
      p.gazeY = lerp(p.gazeY, 0.4, hope);
      p.y -= 2 * hope;
      const sulk = smoothstep(0.79, 0.86, q) * k;
      blend(p, halfLid, 0.85 * sulk);
      p.pear += 0.35 * sulk;
      p.rot -= 6 * sulk;
      p.slant += 8 * sulk;
      return;
    }
    // Running with it until it takes.
    const run = bell(q, 0.02, 0.05, 0.24, 0.3) * k;
    p.x -= 5 * Math.sin(e / 130) * run + 3 * run;
    p.y -= 3 * Math.abs(Math.sin(e / 130)) * run;
    p.rot += 6 * Math.sin(e / 130) * run;
    blend(p, happy, 0.6 * run);
    // Eyes on the kite.
    const watch = bell(q, 0.1, 0.2, 0.94, 0.99) * k;
    p.gazeX = lerp(p.gazeX, clamp(at.x / 38, -1, 1), watch);
    p.gazeY = lerp(p.gazeY, clamp(at.y / 40, -1, 1), watch);
    if (v === 'soar') {
      const flying = smoothstep(0.3, 0.36, q) * k;
      blend(p, happy, 0.75 * flying);
      p.blush = Math.max(p.blush, 0.45 * flying);
      p.y -= 1.5 * Math.max(0, Math.sin(e / 300)) * flying;
      blend(p, wide, 0.6 * bell(q, 0.58, 0.6, 0.64, 0.68) * k);
      p.y -= 3 * Math.abs(Math.sin(e / 140)) * smoothstep(0.86, 0.9, q) * k;
    } else if (v === 'tangled') {
      blend(p, happy, 0.6 * bell(q, 0.3, 0.34, 0.4, 0.42) * k);
      const spin = bell(q, 0.42, 0.46, 0.66, 0.68) * k;
      blend(p, wide, spin);
      p.rot += 10 * clamp(at.x / 40, -1, 1) * spin;
      const bonk = bell(q, 0.68, 0.685, 0.72, 0.76) * k;
      blend(p, squeeze, bonk);
      p.stretch -= 0.1 * bonk;
      const tied = smoothstep(0.72, 0.78, q) * k;
      p.stretch -= 0.04 * tied;
      p.x += 1.1 * Math.sin(e / 40) * tied * bell(q, 0.74, 0.76, 0.86, 0.9);
      p.slant += 8 * tied;
      p.gazeY = lerp(p.gazeY, -0.8, tied);
      p.gazeX = lerp(p.gazeX, 0, tied);
      p.blush = Math.max(p.blush, 0.7 * tied);
    } else {
      blend(p, happy, 0.7 * bell(q, 0.3, 0.34, 0.5, 0.52) * k);
      const gust = bell(q, 0.52, 0.53, 0.6, 0.64) * k;
      blend(p, wide, gust);
      const jump = bell(q, 0.54, 0.56, 0.58, 0.62) * k;
      p.y -= 9 * jump;
      p.stretch += 0.1 * jump;
      const gone = smoothstep(0.68, 0.8, q) * k;
      blend(p, sad, 0.9 * gone);
      p.lid = Math.max(p.lid, 0.2 * gone);
      p.pear += 0.2 * gone;
    }
  },

  stage(kit) {
    const { q, e, v } = kit;
    const at = kiteAt(q, e, v);
    let mouth: PastimeStage = HUSH;
    if (v === 'noWind') {
      if (q < 0.15) {
        kit.put('kite', at.x, at.y, at.rot, 1);
        kit.hand(-8, -44);
        kit.hand(8, -44);
      } else {
        kit.put('kite', at.x, at.y, at.rot, 1);
        const test = bell(q, 0.52, 0.56, 0.66, 0.68);
        if (test > 0.3) kit.hand(25, -24, 0, -0.5 * Math.sin(e / 90));
        else kit.hand(STRING_X, STRING_Y);
        span(kit, 'kiteString', STRING_X, STRING_Y, at.x, at.y);
      }
      if (kit.once('ei', 0.14)) kit.letter('えいっ', 28, -34, 10);
      if (kit.once('pesha', 0.26)) {
        kit.spawn({ kind: 'dust', life: 500, x: 36, y: 22, vx: 10, vy: -4, scale0: 1, scale1: 1.6 });
        kit.letter('ぺしゃ', -32, -28, -10);
      }
      if (kit.once('zuru', 0.32)) kit.letter('ずるずる', -38, -30, -10);
      if (q > 0.3 && q < 0.5 && kit.every(260)) {
        kit.spawn({ kind: 'dust', life: 420, x: at.x - 4, y: 23, vx: -8, vy: -4, scale0: 0.8, scale1: 1.4 });
      }
      if (q > 0.36 && q < 0.48 && kit.every(700)) kit.sweat();
      if (kit.once('shin', 0.58)) kit.letter('しーん', -36, -30, -8);
      if (kit.once('fuwa', 0.69)) kit.letter('ふわっ', 30, -30, 10);
      if (kit.once('pata', 0.77)) kit.letter('ぱたっ', 30, -26, 8);
      const run = bell(q, 0.28, 0.32, 0.48, 0.52);
      const hope = bell(q, 0.68, 0.7, 0.75, 0.78);
      if (hope > 0.1) mouth = say(0.4, 0.2);
      else if (run > 0.1) mouth = say(0.3 + 0.1 * Math.abs(Math.sin(e / 115)), 0);
      else if (q < 0.15) mouth = say(0.35, 1);
      return mouth;
    }

    if (at.opacity > 0.02) kit.put('kite', at.x, at.y, at.rot, at.scale, at.opacity);
    if (at.held && at.opacity > 0.5) {
      span(kit, 'kiteString', STRING_X, STRING_Y, at.x, at.y);
    } else if (!at.held && at.opacity > 0.02) {
      span(kit, 'kiteString', at.x, at.y, at.endX, at.endY, at.opacity);
    }
    const run = bell(q, 0.02, 0.05, 0.24, 0.3);
    if (kit.once('run', 0.08)) kit.letter('たたたっ', -38, -28, -10);
    if (kit.once('up', 0.3)) {
      kit.letter('あがった!', -38, -32, -10);
      kit.spawn({ kind: 'glint', life: 520, x: at.x, y: at.y - 18, scale0: 0.6, scale1: 1.5, spin: 160 });
    }

    if (v === 'soar') {
      // A tug on the string now and then.
      kit.hand(STRING_X, STRING_Y, 0, -2.5 * Math.max(0, Math.sin(e / 300)));
      if (kit.once('loop', 0.6)) kit.letter('くるん', -34, -34, -10);
      if (kit.once('oo', 0.68)) sparkle(kit, at.x, at.y, 4, 16);
      if (kit.once('yay', 0.86)) kit.letter('わーい', -36, -30, -10);
      mouth = q > 0.3 ? say(0.35 + 0.1 * Math.max(0, Math.sin(e / 300)), 1) : run > 0.1 ? say(0.3, 0.8) : HUSH;
      return mouth;
    }
    if (v === 'tangled') {
      const wound = smoothstep(0.5, 0.68, q);
      if (wound > 0.02) kit.put('kiteWrap', 0, 0, 0, 1, wound);
      if (q >= 0.68) {
        // Pinned, wriggling.
        kit.put('kiteWreck', 0, -25, -4 + 3 * Math.sin(e / 300), 1.2);
        kit.hand(-25, 14, 0.8 * Math.sin(e / 45));
        kit.hand(25, 14, -0.8 * Math.sin(e / 45));
      } else {
        kit.hand(STRING_X, STRING_Y);
      }
      if (kit.once('hyu', 0.42)) kit.letter('ひゅっ', -34, -34, -10);
      if (kit.once('guru', 0.52)) kit.letter('ぐるぐる', 32, -36, 10);
      if (kit.once('bofu', 0.68)) {
        kit.spawn({ kind: 'burst', life: 240, x: 0, y: -32, scale0: 0.35, scale1: 0.7 });
        kit.letter('ぼふっ', 28, -38, 10);
      }
      if (kit.once('sweat', 0.8)) kit.sweat();
      if (kit.once('mogo', 0.84)) kit.letter('うごけない', -40, -28, -10);
      const spin = bell(q, 0.42, 0.46, 0.66, 0.68);
      if (spin > 0.1) mouth = say(0.45, 0);
      else if (q > 0.72) mouth = say(0.2, 0.2);
      else if (q > 0.3) mouth = say(0.35, 1);
      return mouth;
    }
    // Away: the string slips, a grab at it, and a long look after it.
    const reach = bell(q, 0.53, 0.55, 0.6, 0.64);
    if (reach > 0.3) kit.hand(30, -26, 0, -2 * reach);
    else if (q < 0.53) kit.hand(STRING_X, STRING_Y);
    else if (q > 0.7 && q < 0.95) kit.hand(29, -16, 4 * Math.sin(e / 90));
    if (kit.once('byu', 0.52)) {
      kit.spawn({ kind: 'puff', life: 520, x: -30, y: -20, vx: 60, vy: -10, scale0: 0.8, scale1: 1.5 });
      kit.letter('びゅうっ', -38, -32, -10);
    }
    if (kit.once('a', 0.56)) {
      startle(kit);
      kit.letter('あっ!', 26, -36, 10);
    }
    if (kit.once('aa', 0.76)) kit.letter('あ〜…', -34, -30, -8);
    if (kit.once('tear', 0.86)) kit.tear();
    const gasp = bell(q, 0.52, 0.53, 0.62, 0.66);
    if (gasp > 0.1) mouth = say(0.6 * gasp, 0);
    else if (q > 0.66) mouth = say(0.25, 0);
    else if (q > 0.3) mouth = say(0.35, 1);
    return mouth;
  },
};
