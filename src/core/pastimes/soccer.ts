/** The built-in pastime `soccer`, written against the kit (`../pastime-kit.ts`). */
import { blend, fierce, happy, sad, squeeze, wide } from '../expressions';
import { bell, type PastimeDef } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';
import { eyesOn, hush, mouth, place, SPOT } from './stage-helpers';

/**
 * Where the ball is when each kind of touch meets it: right foot, left foot,
 * head. The feet kick out wide, so the ball rises and falls beside its face,
 * never across its eyes.
 */
const TOUCH_X = [24, -24, 0] as const;

const TOUCH_Y = [18, 18, -33] as const;

const TOUCH_GAP = 0.062;

const FIRST_TOUCH = 0.12;

/** Which part of it meets the ball each time, for each version: 0 right foot, 1 left foot, 2 head. */
const KEEPIES: Record<string, readonly number[]> = {
  record: [0, 1, 0, 2, 1, 0, 2, 1, 0, 2],
  face: [0, 1, 0, 2, 1, 0],
  away: [0, 1, 0, 2, 1],
  trick: [0, 1, 0, 2, 0],
};

const touchAt = (i: number): number => FIRST_TOUCH + TOUCH_GAP * i;

/** A name for each touch's one-shot count, made once rather than every frame. */
const COUNTED: readonly string[] = Array.from({ length: 12 }, (_, i) => `count${i}`);

/** Where the ball is, in SPOT: `air` while it is up, `opacity` 0 once it has gone. */
function ballAt(q: number, e: number, v: string): void {
  const touches = KEEPIES[v] ?? [];
  const spin = e * 0.5;
  if (q < FIRST_TOUCH) {
    // Held, then dropped onto its foot.
    const drop = smoothstep(0.08, FIRST_TOUCH, q);
    place(lerp(0, TOUCH_X[0], drop), lerp(12, TOUCH_Y[0], drop * drop), 0);
    return;
  }
  const last = touches.length - 1;
  const index = Math.min(last, Math.floor((q - FIRST_TOUCH) / TOUCH_GAP));
  if (index < last) {
    const from = touches[index] ?? 0;
    const to = touches[index + 1] ?? 0;
    const u = (q - touchAt(index)) / TOUCH_GAP;
    const x0 = TOUCH_X[from as 0 | 1 | 2];
    const y0 = TOUCH_Y[from as 0 | 1 | 2];
    const x1 = TOUCH_X[to as 0 | 1 | 2];
    const y1 = TOUCH_Y[to as 0 | 1 | 2];
    // It only crosses over once it is above its head.
    const across = to === 2 ? smoothstep(0.5, 1, u) : from === 2 ? smoothstep(0, 0.5, u) : smoothstep(0.15, 0.85, u);
    const height = from === 2 || to === 2 ? 30 : 66;
    place(lerp(x0, x1, across), lerp(y0, y1, u) - 4 * height * u * (1 - u), spin, 1, 1, 1, true);
    return;
  }
  const t = touchAt(last);
  switch (v) {
    case 'record':
      // Balanced on its head, as long as it likes.
      place(1.2 * Math.sin(e / 300), TOUCH_Y[2], 8 * Math.sin(e / 300));
      return;
    case 'face': {
      if (q < t + 0.09) {
        // Sliced: straight up, out of sight...
        const u = smoothstep(t, t + 0.09, q);
        place(lerp(TOUCH_X[0], 6, smoothstep(0.5, 1, u)), lerp(TOUCH_Y[0], -96, 1 - (1 - u) * (1 - u)), spin, 1, 1, 1, true);
        return;
      }
      if (q < t + 0.17) {
        // ...and back down on its forehead.
        const u = smoothstep(t + 0.09, t + 0.17, q);
        place(lerp(6, 0, u), lerp(-96, -19, u * u), spin, 1, 1, 1, true);
        return;
      }
      // Bounced off, and away along the floor.
      const u = smoothstep(t + 0.17, t + 0.3, q);
      const roll = smoothstep(t + 0.3, t + 0.46, q);
      place(lerp(lerp(0, -40, u), -96, roll), lerp(-19, 19, u) - 4 * 20 * u * (1 - u), -spin, 1, 1 - smoothstep(t + 0.4, t + 0.46, q), 1, true);
      return;
    }
    case 'away': {
      const volley = t + 0.09;
      if (q < volley) {
        // A soft lob, set up for the big one.
        const u = smoothstep(t, volley, q);
        place(lerp(TOUCH_X[1], 24, smoothstep(0.15, 0.85, u)), lerp(TOUCH_Y[1], 12, u) - 4 * 58 * u * (1 - u), spin, 1, 1, 1, true);
        return;
      }
      const u = smoothstep(volley, volley + 0.14, q);
      place(lerp(24, 66, u), lerp(12, -76, 1 - (1 - u) * (1 - u)), spin * 3, lerp(1, 0.12, u), 1 - smoothstep(0.85, 1, u), 1, true);
      return;
    }
    case 'trick': {
      const volley = t + 0.06;
      if (q < volley) {
        const u = smoothstep(t, volley, q);
        place(lerp(TOUCH_X[0], 24, u), lerp(TOUCH_Y[0], 12, u) - 4 * 18 * u * (1 - u), spin, 1, 1, 1, true);
        return;
      }
      if (q < volley + 0.07) {
        // Off to the left, hard, out of sight.
        const u = smoothstep(volley, volley + 0.07, q);
        place(lerp(24, -100, u * u), lerp(12, -46, 1 - (1 - u) * (1 - u) * (1 - u)), -spin * 3, 1, 1 - smoothstep(0.7, 1, u), 1, true);
        return;
      }
      if (q < 0.66) {
        place(-100, -46, 0, 1, 0);
        return;
      }
      if (q < 0.8) {
        // Round the world and back, from the other side, right onto its head.
        const u = smoothstep(0.66, 0.8, q);
        place(lerp(100, 0, u), lerp(-80, TOUCH_Y[2], u) - 4 * 14 * u * (1 - u), -spin * 2, 1, smoothstep(0, 0.15, u), 1, true);
        return;
      }
      place(0.8 * Math.sin(e / 320), TOUCH_Y[2], 6 * Math.sin(e / 320));
      return;
    }
  }
  place(0, 0, 0, 1, 0);
}

/** 0..1: how high the foot that makes touch `i` is lifted at `q`. */
const kick = (q: number, i: number): number => bell(q, touchAt(i) - 0.025, touchAt(i) - 0.004, touchAt(i) + 0.006, touchAt(i) + 0.03);

export const soccerPastime: PastimeDef = {
  ms: 9_000,
  versions: [
    { name: 'record', feelings: ['proud', 'joy', 'excited'], weight: 2 },
    { name: 'face', feelings: ['cry', 'embarrassed', 'shock'] },
    { name: 'away', feelings: ['shock', 'sad', 'laugh'] },
    { name: 'trick', feelings: ['smug', 'proud', 'awe'] },
  ],
  leans: { morning: 1.3, day: 2, night: 0.3, happy: 1.8, stressed: 1.3, tired: 0.3 },

  pose(p, { q, e, v, k }) {
    ballAt(q, e, v);
    const touches = KEEPIES[v] ?? [];
    const last = touches.length - 1;
    const playing = bell(q, 0.04, 0.08, touchAt(last) + 0.02, touchAt(last) + 0.05) * k;
    eyesOn(p, SPOT.x, SPOT.y, playing * SPOT.opacity);
    p.slant -= 4 * playing;
    // A bob for every touch: a squash for a header, a lean for a kick.
    let header = 0;
    let lean = 0;
    for (let i = 0; i <= last; i++) {
      const touch = touches[i] ?? 0;
      const hit = bell(q, touchAt(i) - 0.012, touchAt(i), touchAt(i) + 0.004, touchAt(i) + 0.03);
      if (touch === 2) header = Math.max(header, hit);
      else lean += (touch === 0 ? 1 : -1) * hit;
    }
    p.stretch -= 0.07 * header * k;
    p.y += 2.5 * header * k;
    blend(p, squeeze, 0.5 * header * k);
    p.rot += 5 * lean * k;
    const t = touchAt(last);

    switch (v) {
      case 'record': {
        const balance = smoothstep(t, t + 0.03, q) * k;
        p.rot *= 1 - balance;
        p.x += 0.8 * Math.sin(e / 300) * balance;
        p.gazeY = lerp(p.gazeY, -1, balance);
        p.gazeX = lerp(p.gazeX, 0, balance);
        blend(p, happy, smoothstep(t + 0.05, t + 0.09, q) * k);
        p.blush = Math.max(p.blush, 0.7 * balance);
        p.stretch += 0.04 * balance;
        break;
      }
      case 'face': {
        const oops = bell(q, t, t + 0.02, t + 0.09, t + 0.1) * k;
        const incoming = bell(q, t + 0.1, t + 0.12, t + 0.165, t + 0.17) * k;
        const hit = bell(q, t + 0.17, t + 0.172, t + 0.22, t + 0.28) * k;
        const after = smoothstep(t + 0.24, t + 0.3, q) * k;
        blend(p, wide, Math.max(oops, incoming));
        p.gazeY = lerp(p.gazeY, -1, oops);
        p.y += 2 * incoming;
        blend(p, squeeze, hit);
        p.rot -= 14 * hit;
        p.y += 3 * hit;
        p.stretch -= 0.1 * hit;
        blend(p, sad, after);
        p.pear += 0.25 * after;
        p.rot += 4 * Math.sin(e / 220) * after;
        p.gazeX = lerp(p.gazeX, 0.3 * Math.sin(e / 180), after);
        p.gazeY = lerp(p.gazeY, -0.2, after);
        break;
      }
      case 'away': {
        const windUp = bell(q, t + 0.03, t + 0.07, t + 0.085, t + 0.09) * k;
        const boot = bell(q, t + 0.09, t + 0.095, t + 0.14, t + 0.18) * k;
        const gaze = smoothstep(t + 0.09, t + 0.2, q) * k;
        const after = smoothstep(t + 0.26, t + 0.34, q) * k;
        blend(p, fierce, windUp);
        p.rot -= 9 * windUp;
        p.x -= 2 * windUp;
        blend(p, fierce, 0.6 * boot);
        p.rot += 10 * boot;
        p.x += 3 * boot;
        p.stretch += 0.06 * boot;
        eyesOn(p, 60, -70, gaze);
        blend(p, wide, gaze * (1 - after));
        blend(p, sad, 0.7 * after);
        p.lid = Math.max(p.lid, 0.25 * after);
        break;
      }
      case 'trick': {
        const boot = bell(q, t + 0.06, t + 0.065, t + 0.09, t + 0.12) * k;
        const cool = bell(q, t + 0.1, t + 0.13, 0.84, 0.86) * k;
        const land = bell(q, 0.8, 0.805, 0.82, 0.86) * k;
        const wink = smoothstep(0.85, 0.88, q) * k;
        blend(p, fierce, boot);
        p.rot -= 8 * boot;
        // Not even watching.
        blend(p, happy, cool);
        p.rot -= 6 * cool;
        p.pear -= 0.15 * cool;
        p.y -= 1 * cool;
        p.stretch -= 0.06 * land;
        p.y += 2 * land;
        p.wink = Math.max(p.wink, wink);
        p.gazeY = lerp(p.gazeY, -0.9, wink);
        p.slant -= 6 * wink;
        p.blush = Math.max(p.blush, 0.4 * wink);
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, emotes } = kit;
    ballAt(q, e, v);
    const touches = KEEPIES[v] ?? [];
    const last = touches.length - 1;
    const t = touchAt(last);
    if (SPOT.opacity > 0.02) kit.put('soccerBall', SPOT.x, SPOT.y, SPOT.rot, SPOT.scale, SPOT.opacity);

    // Its feet, each lifted for the touches it makes.
    let right = 0;
    let left = 0;
    for (let i = 0; i <= last; i++) {
      if (touches[i] === 0) right = Math.max(right, kick(q, i));
      if (touches[i] === 1) left = Math.max(left, kick(q, i));
    }
    let rx = 8 + 12 * right;
    let ry = 25.4 - 3 * right;
    let rr = -30 * right;
    if (v === 'away') {
      const windUp = bell(q, t + 0.03, t + 0.07, t + 0.085, t + 0.09);
      const boot = bell(q, t + 0.09, t + 0.095, t + 0.13, t + 0.17);
      rx += 4 * windUp + 13 * boot;
      ry += -1 * windUp - 9 * boot;
      rr += 30 * windUp - 40 * boot;
    }
    if (v === 'trick') {
      const boot = bell(q, t + 0.055, t + 0.06, t + 0.08, t + 0.11);
      rx += 13 * boot;
      ry -= 9 * boot;
      rr -= 40 * boot;
    }
    kit.put('foot', -8 - 12 * left, 25.4 - 3 * left, 30 * left, 1);
    kit.put('foot', rx, ry, rr, 1);

    // Counting, out loud.
    for (let i = 0; i <= last; i++) {
      if (kit.once(COUNTED[i] ?? 'n', touchAt(i))) {
        const n = i + 1;
        kit.letter(v === 'record' && i === last ? `${n}!!` : `${n}`, (i % 2 ? -1 : 1) * 30, -26 - (i % 3) * 4, (i % 2 ? -1 : 1) * 8);
        if (touches[i] === 2) kit.spawn({ kind: 'dust', life: 300, x: 0, y: -27, vx: 8 * kit.flip(), vy: -4, scale0: 0.4, scale1: 0.9 });
      }
    }

    switch (v) {
      case 'record': {
        const balancing = q > t;
        if (balancing) {
          kit.hand(-28, 0, 0, 2 * Math.sin(e / 300));
          kit.hand(28, 0, 0, -2 * Math.sin(e / 300));
        } else {
          kit.hand(-27, 4, 0, 2 * Math.sin(e / 160));
          kit.hand(27, 4, 0, -2 * Math.sin(e / 160));
        }
        if (kit.once('record', t + 0.04)) {
          kit.letter('しんきろく!', -38, -40, -10);
          if (emotes.celebrate) for (let i = 0; i < 4; i++) kit.spawn({ kind: i % 2 ? 'glint' : 'spark', life: 620, x: -24 + 16 * i, y: -50 - 6 * (i % 2), scale0: 0.6, scale1: 1.6, spin: 200 });
        }
        if (emotes.celebrate && q > t + 0.06 && kit.every(400)) {
          kit.spawn({ kind: 'glint', life: 520, x: -26 + 52 * kit.random(), y: -54 + 16 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
        }
        return q > t + 0.05 ? mouth(0.45, 1) : mouth(0.2, 0.3);
      }
      case 'face': {
        if (q < t + 0.17) {
          kit.hand(-27, 4, 0, 2 * Math.sin(e / 160));
          kit.hand(27, 4, 0, -2 * Math.sin(e / 160));
        } else if (q < 0.96) {
          // Rubbing the sore spot.
          kit.hand(12, -24, 1.4 * Math.sin(e / 60), 0);
        }
        if (q > t + 0.17) kit.put('soccerMark', -1, -18, 0, smoothstep(t + 0.17, t + 0.19, q), 1 - smoothstep(0.92, 1, q));
        if (kit.once('a', t + 0.01)) kit.letter('あっ', -32, -32, -10);
        if (kit.once('bofu', t + 0.17)) {
          kit.spawn({ kind: 'burst', life: 260, x: 0, y: -20, scale0: 0.5, scale1: 1 });
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
          kit.letter('ボフッ', 30, -38, 10);
        }
        if (emotes.dizzy && q > t + 0.22 && q < 0.9 && kit.every(220)) {
          const a = e / 180;
          kit.spawn({ kind: 'spark', life: 360, x: 16 * Math.cos(a), y: -32 + 4 * Math.sin(a), scale0: 0.7, scale1: 0.4, spin: 200 });
        }
        if (q > t + 0.3 && q < 0.95 && kit.every(600)) kit.tear();
        const hit = bell(q, t + 0.17, t + 0.172, t + 0.22, t + 0.28);
        return hit > 0.1 ? mouth(0.6 * hit, 0) : q > t && q < t + 0.17 ? mouth(0.5, 0) : q > t + 0.28 ? mouth(0.2 + 0.05 * Math.sin(e / 60), 0) : mouth(0.2, 0.3);
      }
      case 'away': {
        if (q < t + 0.2) {
          kit.hand(-27, 4, 0, 2 * Math.sin(e / 160));
          kit.hand(27, 4, 0, -2 * Math.sin(e / 160));
        } else if (q < 0.96) {
          // Shading its eyes, looking for it.
          kit.hand(9, -24);
        }
        if (kit.once('doka', t + 0.09)) {
          kit.spawn({ kind: 'burst', life: 220, x: 24, y: 12, scale0: 0.4, scale1: 0.9 });
          kit.letter('ドカッ', -34, -32, -10);
        }
        if (kit.once('kiran', t + 0.23)) {
          kit.spawn({ kind: 'glint', life: 900, x: 66, y: -76, scale0: 0.4, scale1: 2.4, spin: 220 });
          kit.letter('キラーン', 36, -56, 10);
        }
        if (kit.once('aa', t + 0.36)) kit.letter('あ〜あ…', -32, -30, -10);
        if (kit.once('sweat', t + 0.3)) kit.sweat();
        const boot = bell(q, t + 0.09, t + 0.095, t + 0.14, t + 0.18);
        return boot > 0.2 ? mouth(0.7, 0.2) : q > t + 0.2 && q < t + 0.3 ? mouth(0.5, 0) : q > t + 0.3 ? mouth(0.25, 0) : mouth(0.2, 0.3);
      }
      case 'trick': {
        if (q < t + 0.08) {
          kit.hand(-27, 4, 0, 2 * Math.sin(e / 160));
          kit.hand(27, 4, 0, -2 * Math.sin(e / 160));
        } else if (q < 0.97) {
          // Hands on hips: it knows.
          kit.hand(-26, 10);
          kit.hand(26, 10);
        }
        if (kit.once('shu', t + 0.06)) kit.letter('シュッ', -30, -30, -10);
        if (kit.once('fu', t + 0.13)) kit.letter('ふっ', 28, -30, 10);
        if (kit.once('hyuu', 0.68)) kit.letter('ヒュルル…', -38, -36, -10);
        if (kit.once('pita', 0.8)) {
          kit.letter('ピタッ', -32, -40, -10);
          kit.spawn({ kind: 'glint', life: 560, x: 12, y: -44, scale0: 0.6, scale1: 1.6, spin: 160 });
        }
        if (emotes.celebrate && q > 0.84 && kit.every(420)) kit.spawn({ kind: 'glint', life: 520, x: -26 + 52 * kit.random(), y: -54 + 16 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
        return q > t + 0.1 && q < 0.85 ? mouth(0.18, 1) : q >= 0.85 ? mouth(0.3, 1) : mouth(0.2, 0.3);
      }
    }
    return hush();
  },
};
