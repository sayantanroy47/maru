/** The built-in pastime `karaoke`, written against the kit (`../pastime-kit.ts`). */
import { asleep, blend, fierce, halfLid, happy, sad, squeeze, wide } from '../expressions';
import { bell, MOUTH, type PastimeDef, type StageKit } from '../pastime-kit';
import { lerp, smoothstep } from '../spring';
import { eyesOn, hush, mouth, place, SPOT } from './stage-helpers';

/** The microphone, held up to its mouth. */
const MIC = { x: 16, y: 23, rot: -35 };

/** Where the microphone is, in SPOT. */
function micAt(q: number, e: number, v: string): void {
  const slow = v === 'ballad';
  const beat = Math.sin((e / (slow ? 1_300 : 600)) * Math.PI);
  place(MIC.x + 1.2 * beat, MIC.y, MIC.rot + 5 * beat);
  switch (v) {
    case 'highnote': {
      const done = smoothstep(0.82, 0.88, q);
      SPOT.x = lerp(SPOT.x, 25, done);
      SPOT.y = lerp(SPOT.y, 15, done);
      SPOT.rot = lerp(SPOT.rot, -8, done);
      return;
    }
    case 'crack': {
      const lowered = smoothstep(0.62, 0.7, q);
      SPOT.x = lerp(SPOT.x, 24, lowered);
      SPOT.y = lerp(SPOT.y, 21, lowered);
      SPOT.rot = lerp(SPOT.rot, -5, lowered);
      return;
    }
    case 'squeal': {
      // Held out at arm's length, screeching.
      const away = bell(q, 0.4, 0.43, 0.7, 0.74);
      SPOT.x = lerp(SPOT.x, 34 + 1.4 * Math.sin(e / 25), away);
      SPOT.y = lerp(SPOT.y, 6, away);
      SPOT.rot = lerp(SPOT.rot, 18, away);
      const glare = smoothstep(0.8, 0.84, q);
      SPOT.x = lerp(SPOT.x, 22, glare);
      SPOT.y = lerp(SPOT.y, 4, glare);
      SPOT.rot = lerp(SPOT.rot, -10 + 14 * Math.sin(e / 70), glare);
      return;
    }
    case 'blank': {
      const lowered = smoothstep(0.84, 0.9, q);
      SPOT.x = lerp(SPOT.x, 24, lowered);
      SPOT.y = lerp(SPOT.y, 19, lowered);
      SPOT.rot = lerp(SPOT.rot, -10, lowered);
      return;
    }
  }
}

/** Where the head of the microphone is, for one placed in SPOT. */
const grilleX = (): number => SPOT.x + 12.2 * Math.sin((SPOT.rot * Math.PI) / 180);

const grilleY = (): number => SPOT.y - 12.2 * Math.cos((SPOT.rot * Math.PI) / 180);

/** Notes drifting up off its song, every `rate` milliseconds. */
function sing(kit: StageKit, rate: number, rise: number, life: number): void {
  if (kit.emotes.music && kit.every(rate, 'notes')) {
    kit.spawn({ kind: 'note', life, x: 14 + 10 * kit.random(), y: -16, vx: 6 * kit.flip(), vy: -rise, wobble: 3, wobbleRate: 4, scale0: 1.1, scale1: 1.7, rot0: 12 * kit.flip() });
  }
}

/** The big build-up: a breath in, then the note. Shared by the versions that try it. */
const breath = (q: number): number => bell(q, 0.38, 0.44, 0.49, 0.5);

export const karaokePastime: PastimeDef = {
  ms: 9_000,
  versions: [
    { name: 'highnote', feelings: ['proud', 'joy', 'excited'], weight: 2 },
    { name: 'crack', feelings: ['embarrassed', 'shy', 'laugh'] },
    { name: 'ballad', feelings: ['cry', 'love', 'grateful'] },
    { name: 'squeal', feelings: ['shock', 'angry', 'embarrassed'] },
    { name: 'blank', feelings: ['nervous', 'embarrassed', 'panic'] },
  ],
  leans: { evening: 2.4, night: 1.2, morning: 0.4, happy: 2, glum: 1.2 },
  // A song to say hello with, of an evening.
  greets: ['evening'],

  pose(p, { q, e, v, k }) {
    const slow = v === 'ballad';
    const beat = Math.sin((e / (slow ? 1_300 : 600)) * Math.PI);
    const singing = bell(q, 0.04, 0.08, 0.94, 0.98) * k;
    p.rot += (slow ? 5 : 7) * beat * singing;
    p.x += 1.4 * beat * singing;
    p.y -= (slow ? 0.6 : 1.8) * Math.abs(beat) * singing;

    switch (v) {
      case 'highnote':
      case 'crack': {
        const verse = bell(q, 0.06, 0.1, 0.36, 0.4) * k;
        const inhale = breath(q) * k;
        blend(p, happy, 0.9 * verse);
        p.blush = Math.max(p.blush, 0.4 * verse);
        blend(p, squeeze, 0.6 * inhale);
        p.y += 3 * inhale;
        p.stretch -= 0.08 * inhale;
        p.pear -= 0.2 * inhale;
        if (v === 'highnote') {
          const belt = bell(q, 0.5, 0.52, 0.8, 0.84) * k;
          const cool = smoothstep(0.84, 0.88, q) * k;
          blend(p, squeeze, belt);
          p.stretch += 0.14 * belt;
          p.y -= 6 * belt;
          p.x += 1 * Math.sin(e / 28) * belt;
          p.rot *= 1 - 0.7 * belt;
          p.blush = Math.max(p.blush, 0.6 * belt);
          blend(p, halfLid, 0.85 * cool);
          p.rot -= 6 * cool;
          p.pear -= 0.2 * cool;
        } else {
          const belt = bell(q, 0.5, 0.52, 0.55, 0.555) * k;
          const crack = bell(q, 0.555, 0.56, 0.6, 0.62) * k;
          const mortified = smoothstep(0.64, 0.7, q) * k;
          blend(p, squeeze, belt);
          p.stretch += 0.1 * belt;
          p.y -= 4 * belt;
          blend(p, wide, crack);
          p.y -= 4 * crack;
          p.stretch += 0.06 * crack;
          p.rot *= 1 - crack;
          blend(p, happy, 0.7 * mortified);
          p.blush = Math.max(p.blush, mortified);
          p.gazeX = lerp(p.gazeX, -0.8, mortified);
          p.gazeY = lerp(p.gazeY, 0.6, mortified);
          p.stretch -= 0.06 * mortified;
          p.y += 2 * mortified;
          p.rot -= 8 * mortified;
        }
        break;
      }
      case 'ballad': {
        const lost = bell(q, 0.06, 0.12, 0.94, 0.98) * k;
        const moved = smoothstep(0.3, 0.45, q) * k;
        const sobbing = bell(q, 0.55, 0.6, 0.86, 0.9) * k;
        blend(p, asleep, lost * (1 - moved));
        blend(p, sad, moved);
        p.lid = Math.max(p.lid, 0.35 * moved);
        p.blush = Math.max(p.blush, 0.5 * lost);
        p.y -= 2 * Math.max(0, Math.sin(e / 160)) * sobbing;
        p.pear += 0.2 * sobbing;
        break;
      }
      case 'squeal': {
        const tap = bell(q, 0.06, 0.08, 0.17, 0.19) * k;
        const verse = bell(q, 0.22, 0.26, 0.38, 0.4) * k;
        const screech = bell(q, 0.4, 0.41, 0.7, 0.73) * k;
        const dazed = bell(q, 0.72, 0.74, 0.8, 0.82) * k;
        const glare = smoothstep(0.8, 0.84, q) * k;
        eyesOn(p, 10, 14, tap);
        p.rot *= 1 - tap;
        blend(p, happy, 0.9 * verse);
        blend(p, squeeze, screech);
        p.stretch -= 0.07 * screech;
        p.x += 1.8 * Math.sin(e / 20) * screech;
        p.rot -= 9 * screech;
        p.slant += 10 * screech;
        blend(p, halfLid, 0.7 * dazed);
        p.rot += 6 * Math.sin(e / 160) * dazed;
        blend(p, fierce, glare);
        eyesOn(p, 22, -10, glare);
        break;
      }
      case 'blank': {
        const ready = bell(q, 0.06, 0.1, 0.26, 0.28) * k;
        const frozen = bell(q, 0.28, 0.29, 0.36, 0.38) * k;
        const darting = bell(q, 0.36, 0.38, 0.6, 0.62) * k;
        const humming = bell(q, 0.62, 0.64, 0.84, 0.86) * k;
        const sheepish = smoothstep(0.86, 0.9, q) * k;
        blend(p, happy, 0.5 * ready);
        p.y += 1.2 * Math.abs(Math.sin(e / 300)) * ready;
        blend(p, wide, Math.max(frozen, 0.8 * darting));
        p.rot *= 1 - frozen;
        p.x *= 1 - frozen;
        p.gazeX = lerp(p.gazeX, Math.sin(((q - 0.36) / 0.06) * Math.PI) > 0 ? 0.95 : -0.95, darting);
        p.gazeY = lerp(p.gazeY, -0.2, darting);
        p.slant += 10 * darting;
        blend(p, happy, 0.85 * humming);
        p.blush = Math.max(p.blush, Math.max(0.8 * humming, sheepish));
        // Off the beat.
        p.rot += 6 * Math.sin(e / 230) * humming;
        blend(p, happy, 0.7 * sheepish);
        p.rot += 6 * sheepish;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, emotes } = kit;
    micAt(q, e, v);
    kit.put('karaokeMic', SPOT.x, SPOT.y, SPOT.rot, 1);
    kit.hand(SPOT.x + 0.5, SPOT.y + 1);
    const gx = grilleX();
    const gy = grilleY();

    switch (v) {
      case 'highnote':
      case 'crack': {
        if (q > 0.08 && q < 0.38) sing(kit, 520, 13, 1_300);
        if (kit.once('la', 0.12)) kit.letter('ラ〜♪', -32, -30, -10);
        if (kit.once('suu', 0.4)) kit.letter('すぅ…', -32, -30, -10);
        // A fist clenched at its side for the big one.
        if (q > 0.38 && q < 0.5) kit.hand(-27, 8, 0.5 * Math.sin(e / 30), 0);
        if (v === 'highnote') {
          const belting = q > 0.5 && q < 0.82;
          if (belting) {
            // The free arm flung up.
            kit.hand(-28, -24, 1.2 * Math.sin(e / 50), 0);
            sing(kit, 150, 22, 1_100);
            if (emotes.celebrate && kit.every(240)) kit.spawn({ kind: 'glint', life: 480, x: -30 + 60 * kit.random(), y: -46 + 20 * kit.random(), scale0: 0.4, scale1: 1.2, spin: 160 });
          }
          if (kit.once('aa1', 0.52) || kit.once('aa2', 0.68)) kit.letter('ア〜〜〜♪', 26, -40, 10);
          if (kit.once('fu', 0.88)) {
            kit.letter('ふっ…', -30, -30, -10);
            kit.spawn({ kind: 'glint', life: 560, x: gx + 4, y: gy - 6, scale0: 0.6, scale1: 1.6, spin: 160 });
          }
          return belting ? mouth(1, 0.3) : breath(q) > 0.3 ? mouth(0.05, 0) : q > 0.84 ? mouth(0.2, 1) : mouth(0.25 + 0.25 * Math.abs(Math.sin(e / 150)), 0.4);
        }
        if (kit.once('aa', 0.505)) kit.letter('ア〜…', 26, -40, 10);
        if (kit.once('crack', 0.555)) {
          kit.letter('ピェッ', -34, -38, -14);
          kit.spawn({ kind: 'burst', life: 200, x: MOUTH.x, y: MOUTH.y - 4, scale0: 0.3, scale1: 0.7 });
          // The notes come out broken, and drop.
          if (emotes.music) {
            for (let i = 0; i < 3; i++) kit.spawn({ kind: 'note', life: 700, x: 8 + 6 * i, y: -10, vx: -6 + 6 * i, vy: -10, gravity: 120, spin: 200 * (i - 1), rot0: 160, scale0: 1.2, scale1: 1 });
          }
        }
        if (kit.once('dots', 0.62)) kit.letter('…', 28, -30, 0);
        if (kit.once('sweat', 0.7)) kit.sweat();
        // Scratching the back of its head.
        if (q > 0.66 && q < 0.96) kit.hand(-24, -17, 1.4 * Math.sin(e / 60), 0);
        const crack = bell(q, 0.555, 0.56, 0.6, 0.62);
        return crack > 0.1 ? mouth(0.75, 0) : q > 0.5 && q < 0.555 ? mouth(0.9, 0.3) : breath(q) > 0.3 ? mouth(0.05, 0) : q > 0.64 ? hush() : mouth(0.25 + 0.25 * Math.abs(Math.sin(e / 150)), 0.4);
      }
      case 'ballad': {
        if (q > 0.08 && q < 0.92) sing(kit, 950, 7, 1_800);
        if (kit.once('tear', 0.42)) kit.tear();
        if (kit.once('uu', 0.5)) kit.letter('うぅ…', -32, -30, -10);
        if (q > 0.55 && q < 0.92) {
          const flood = smoothstep(0.55, 0.62, q) * (1 - smoothstep(0.86, 0.92, q));
          const flick = Math.floor(e / 140) % 2 === 0 ? 1 : -1;
          kit.put('tears', kit.body.eyes[0].x, kit.body.eyes[0].y + 4, 0, 1, flood, flick);
          kit.put('tears', kit.body.eyes[1].x, kit.body.eyes[1].y + 4, 0, 1, flood, -flick);
        }
        // A hand on its heart.
        if (q > 0.6 && q < 0.94) kit.hand(-15, 15);
        if (emotes.love && q > 0.66 && q < 0.9 && kit.every(900)) {
          kit.spawn({ kind: 'heart', life: 1_500, x: -22, y: -20, vx: -3, vy: -8, wobble: 3, wobbleRate: 2, scale0: 0.6, scale1: 1.1 });
        }
        if (kit.once('sniff', 0.92)) kit.letter('ぐすっ', 28, -30, 10);
        return q > 0.06 && q < 0.92 ? mouth(0.22 + 0.1 * Math.sin(e / 300) + (q > 0.55 ? 0.06 * Math.sin(e / 50) : 0), 0) : hush();
      }
      case 'squeal': {
        // Tap, tap: is this on?
        if (q > 0.06 && q < 0.19) kit.hand(gx - 6, gy - 2, 0, -2.2 * Math.max(0, Math.sin(e / 70)));
        if (kit.once('ton', 0.08)) kit.letter('トントン', -34, -30, -10);
        if (kit.once('aa', 0.17)) kit.letter('あー あー', 30, -32, 10);
        if (q > 0.24 && q < 0.4) sing(kit, 480, 13, 1_300);
        const screech = q > 0.4 && q < 0.7;
        if (screech) {
          kit.put('karaokeScreech', gx + 4, gy, -10 + 8 * Math.sin(e / 30), 1.45, Math.floor(e / 60) % 3 === 0 ? 0.4 : 1, 1 + 0.2 * Math.sin(e / 35));
          // A hand clapped over its ear.
          kit.hand(-25, -9, 0.8 * Math.sin(e / 25), 0);
        }
        if (kit.once('kiin', 0.4)) {
          kit.letter('キィィン!!', -36, -36, -12);
          if (emotes.manga) kit.spawn({ kind: 'shock', life: 460, x: -22, y: -26, scale0: 0.8, scale1: 1.1 });
        }
        if (kit.once('kiin2', 0.56)) kit.letter('キィィン', 30, -40, 12);
        if (kit.once('fura', 0.74)) kit.letter('ふら〜', 28, -30, 10);
        if (kit.once('mu', 0.84) && emotes.manga) kit.spawn({ kind: 'anger', life: 1_000, x: -20, y: -24, scale0: 0.8, scale1: 1.1 });
        return q > 0.15 && q < 0.2 ? mouth(0.4, 0) : q > 0.24 && q < 0.4 ? mouth(0.25 + 0.25 * Math.abs(Math.sin(e / 150)), 0.4) : screech ? mouth(0.35, 0) : q > 0.8 ? mouth(0.2, 0) : hush();
      }
      case 'blank': {
        // The backing track plays on regardless.
        if (q > 0.04 && q < 0.86 && emotes.music && kit.every(560)) {
          kit.spawn({ kind: 'note', life: 1_500, x: 44, y: -10 + 16 * kit.random(), vx: -16, vy: -5, wobble: 3, wobbleRate: 4, scale0: 1, scale1: 1.4 });
        }
        if (kit.once('dots', 0.3)) kit.letter('……', 28, -32, 0);
        if (kit.once('sweat1', 0.4) || kit.once('sweat2', 0.5) || kit.once('sweat3', 0.58)) kit.sweat();
        if (kit.once('etto', 0.44)) kit.letter('えっと…', -34, -30, -10);
        if (kit.once('fun', 0.64)) kit.letter('ふんふふ〜ん', 26, -36, 10);
        if (kit.once('ehe', 0.88)) kit.letter('えへへ…', -32, -30, -10);
        return q > 0.28 && q < 0.38 ? mouth(0.6, 0) : q >= 0.38 && q < 0.62 ? mouth(0.2, 0) : q >= 0.62 && q < 0.86 ? mouth(0.12 + 0.06 * Math.sin(e / 90), 0.3) : q >= 0.86 ? mouth(0.35, 0.9) : mouth(0.14, 0.5);
      }
    }
    return hush();
  },
};
