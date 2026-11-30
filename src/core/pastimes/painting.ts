/**
 * The built-in pastime `painting`, written against the kit (`../pastime-kit.ts`).
 *
 * An easel beside it, a palette in its left hand, a brush in its right. It
 * sizes up the view like a proper painter and makes a masterpiece; or smears
 * it with its own arm and scrubs it into mud; or taps its cheek while it
 * thinks and wipes its brow with a loaded brush; or drips a great blot, stares,
 * and turns the blot into a little round friend.
 */
import { blend, fierce, halfLid, happy, sad, wide } from '../expressions';
import { bell, type PastimeDef, type PastimeStage } from '../pastime-kit';
import type { SpriteKind } from '../shapes';
import { clamp, lerp, smoothstep } from '../spring';
import { groundX, groundY, HUSH, pointOn, PT, pulse, say, sparkle, startle } from './stage-helpers';

const EASEL_X = 39;

const EASEL_Y = 1;

const PALETTE_X = -17;

const PALETTE_Y = 19;

const BRUSH = { x: 0, y: 0, rot: 0 };

/** Move the brush toward a spot, by `w`. The tip is at (x, y); the handle points along `rot`. */
function brushTo(x: number, y: number, rot: number, w: number): void {
  if (w <= 0) return;
  BRUSH.x = lerp(BRUSH.x, x, w);
  BRUSH.y = lerp(BRUSH.y, y, w);
  BRUSH.rot = lerp(BRUSH.rot, rot, w);
}

/** Loading the brush on the palette. */
const dip = (w: number): void => brushTo(PALETTE_X + 3, PALETTE_Y - 5, -24, w);

/** Working the canvas: lively strokes over the middle of it. */
function strokes(cx: number, cy: number, e: number, w: number, reach = 1, pace = 1): void {
  brushTo(cx + 7 * reach * Math.sin((e / 110) * pace), cy - 1 + 5 * reach * Math.sin((e / 170) * pace), 140, w);
}

/** Which canvas is on the easel. */
function canvasFor(q: number, v: string): SpriteKind {
  switch (v) {
    case 'smudge':
      return q < 0.2 ? 'canvasBlank' : q < 0.39 ? 'canvasSketch' : q < 0.62 ? 'canvasSmudge' : 'canvasMess';
    case 'facePaint':
      return q < 0.18 ? 'canvasBlank' : q < 0.7 ? 'canvasSketch' : 'canvasArt';
    case 'accident':
      return q < 0.18 ? 'canvasBlank' : q < 0.4 ? 'canvasSketch' : q < 0.7 ? 'canvasBlot' : 'canvasPal';
    default:
      return q < 0.28 ? 'canvasBlank' : q < 0.6 ? 'canvasSketch' : 'canvasArt';
  }
}

export const paintingPastime: PastimeDef = {
  ms: 10_000,
  versions: [
    { name: 'masterpiece', feelings: ['proud', 'joy', 'love'], weight: 2 },
    { name: 'smudge', feelings: ['sad', 'angry', 'sulk'] },
    { name: 'facePaint', feelings: ['embarrassed', 'laugh', 'confused'] },
    { name: 'accident', feelings: ['love', 'proud', 'smug', 'joy'] },
  ],
  leans: { day: 1.5, morning: 1.2, happy: 1.6, glum: 1.3, stressed: 0.8 },

  pose(p, { q, e, v, k }) {
    // Mostly, eyes on the canvas.
    const working = bell(q, 0.04, 0.1, 0.9, 0.96) * k;
    p.gazeX = lerp(p.gazeX, 0.75, working);
    p.gazeY = lerp(p.gazeY, -0.05, working);
    switch (v) {
      case 'masterpiece': {
        // Brush held up at arm's length, one eye shut, sizing up the view.
        const measure = bell(q, 0.04, 0.07, 0.13, 0.15) * k;
        p.wink = Math.max(p.wink, measure);
        p.gazeX = lerp(p.gazeX, 0.6, measure);
        p.gazeY = lerp(p.gazeY, -0.5, measure);
        p.slant -= 4 * measure;
        const painting = bell(q, 0.2, 0.24, 0.6, 0.64) * k;
        p.slant -= 6 * painting;
        p.rot += 4 * painting;
        p.blush = Math.max(p.blush, 0.3 * painting);
        // A step back to judge it.
        const judge = bell(q, 0.65, 0.7, 0.78, 0.81) * k;
        p.x -= 3 * judge;
        p.rot -= 7 * judge;
        blend(p, halfLid, 0.7 * judge);
        const delight = smoothstep(0.8, 0.85, q) * k;
        blend(p, happy, delight);
        p.blush = Math.max(p.blush, 0.7 * delight);
        p.y -= 3 * Math.abs(Math.sin(e / 150)) * delight;
        break;
      }
      case 'smudge': {
        const painting = bell(q, 0.1, 0.14, 0.34, 0.36) * k;
        p.slant -= 6 * painting;
        p.rot += 4 * painting;
        const shock = bell(q, 0.4, 0.41, 0.46, 0.49) * k;
        blend(p, wide, shock);
        p.y -= 3 * bell(q, 0.4, 0.41, 0.43, 0.47) * k;
        // Scrubbing at it, faster and faster.
        const scrub = bell(q, 0.48, 0.5, 0.68, 0.71) * k;
        blend(p, fierce, 0.8 * scrub);
        p.x += 0.9 * Math.sin(e / 35) * scrub;
        p.rot += 5 * scrub;
        p.blush = Math.max(p.blush, 0.4 * scrub);
        const dismay = smoothstep(0.72, 0.8, q) * k;
        blend(p, sad, dismay);
        p.pear += 0.3 * dismay;
        p.gazeY = lerp(p.gazeY, 0.2, dismay);
        break;
      }
      case 'facePaint': {
        const painting = bell(q, 0.08, 0.12, 0.28, 0.31) * k;
        p.slant -= 6 * painting;
        // Hmm, tapping its cheek with the brush.
        const think = bell(q, 0.31, 0.34, 0.48, 0.5) * k;
        p.gazeX = lerp(p.gazeX, -0.5, think);
        p.gazeY = lerp(p.gazeY, -0.6, think);
        p.slant += 6 * think;
        p.rot -= 5 * think;
        const idea = bell(q, 0.49, 0.5, 0.53, 0.56) * k;
        blend(p, wide, 0.8 * idea);
        p.y -= 2.5 * idea;
        // Painting with gusto.
        const busy = bell(q, 0.53, 0.56, 0.69, 0.72) * k;
        p.slant -= 8 * busy;
        p.rot += 5 * busy;
        p.y -= 1.2 * Math.abs(Math.sin(e / 120)) * busy;
        p.blush = Math.max(p.blush, 0.4 * busy);
        // Then: what is that on its forehead?
        const notice = bell(q, 0.79, 0.81, 0.86, 0.88) * k;
        p.gazeX = lerp(p.gazeX, 0, notice);
        p.gazeY = lerp(p.gazeY, -1, notice);
        blend(p, wide, 0.8 * notice);
        const sheepish = smoothstep(0.86, 0.91, q) * k;
        blend(p, happy, 0.85 * sheepish);
        p.blush = Math.max(p.blush, 0.9 * sheepish);
        p.rot += 4 * Math.sin(e / 160) * sheepish;
        break;
      }
      default: {
        const painting = bell(q, 0.08, 0.12, 0.28, 0.3) * k;
        p.slant -= 6 * painting;
        const drip = bell(q, 0.37, 0.38, 0.43, 0.46) * k;
        blend(p, wide, drip);
        p.y -= 2.5 * bell(q, 0.39, 0.4, 0.42, 0.46) * k;
        // A long hard look, head on one side, then the other.
        const study = bell(q, 0.44, 0.47, 0.55, 0.57) * k;
        blend(p, wide, 0.4 * study);
        p.slant += 10 * study;
        p.rot += 8 * Math.sin(e / 380) * study;
        const idea = bell(q, 0.56, 0.57, 0.6, 0.63) * k;
        blend(p, wide, idea);
        p.y -= 3 * idea;
        const love = smoothstep(0.72, 0.78, q) * k;
        blend(p, happy, love);
        p.blush = Math.max(p.blush, 0.8 * love);
        p.rot += 5 * Math.sin(e / 250) * love;
        break;
      }
    }
  },

  stage(kit) {
    const { q, e, v, size } = kit;
    const cx = groundX(kit, EASEL_X);
    const cy = groundY(kit, EASEL_Y);
    kit.put('easel', cx, cy, 0, 1);
    kit.put(canvasFor(q, v), cx, cy, 0, 1);
    kit.put('paintPalette', PALETTE_X, PALETTE_Y, 8, 0.9);

    // The brush starts held up, at rest.
    BRUSH.x = 27;
    BRUSH.y = -6;
    BRUSH.rot = 125;
    let mouth: PastimeStage = HUSH;
    switch (v) {
      case 'masterpiece': {
        brushTo(30, -26, 90, bell(q, 0.04, 0.07, 0.13, 0.15));
        dip(bell(q, 0.15, 0.17, 0.19, 0.21));
        strokes(cx, cy, e, bell(q, 0.21, 0.23, 0.33, 0.35));
        dip(bell(q, 0.35, 0.37, 0.39, 0.41));
        strokes(cx, cy, e, bell(q, 0.41, 0.43, 0.57, 0.58), 0.8, 1.4);
        // The final flourish: one big sweep.
        const flourish = bell(q, 0.57, 0.58, 0.62, 0.64);
        brushTo(cx + lerp(-3, 10, smoothstep(0.58, 0.62, q)), cy - 6 + 4 * Math.sin(smoothstep(0.58, 0.62, q) * Math.PI), 135, flourish);
        if (kit.once('jii', 0.06)) kit.letter('じーっ', -36, -30, -10);
        if (kit.once('sassa', 0.24)) kit.letter('サッサッ', -38, -30, -10);
        if (kit.once('sha', 0.6)) {
          kit.letter('シャッ', 30, -30, 10);
          sparkle(kit, groundX(kit, EASEL_X), groundY(kit, EASEL_Y), 4, 17);
        }
        if (kit.once('fumu', 0.7)) kit.letter('ふむ…', -34, -30, -8);
        if (kit.once('dekita', 0.81)) {
          kit.letter('できた!', -36, -34, -10);
          if (kit.emotes.love) kit.spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
        }
        if (q > 0.81) mouth = say(0.5, 1);
        else if (bell(q, 0.21, 0.23, 0.57, 0.58) > 0.3) mouth = say(0.12, 0.3);
        break;
      }
      case 'smudge': {
        dip(bell(q, 0.05, 0.07, 0.09, 0.11));
        strokes(cx, cy, e, bell(q, 0.11, 0.13, 0.33, 0.35));
        // Off to the palette: its arm drags right across the wet canvas.
        const drag = smoothstep(0.36, 0.4, q);
        brushTo(cx + lerp(10, -9, drag), cy + lerp(-5, 6, drag), 140, bell(q, 0.35, 0.36, 0.4, 0.42));
        // Scrubbing at the smear.
        brushTo(cx + 6 * Math.sin(e / 38), cy + 1 + 3 * Math.sin(e / 55), 140, bell(q, 0.48, 0.5, 0.68, 0.71));
        brushTo(28, 10, 140, smoothstep(0.72, 0.78, q));
        if (kit.once('zuri', 0.39)) kit.letter('ずりっ', 30, -32, 10);
        if (kit.once('a', 0.41)) {
          startle(kit);
          kit.letter('あっ!', -32, -32, -10);
        }
        if (kit.once('goshi', 0.5)) kit.letter('ゴシゴシ', -38, -30, -10);
        if (pulse(kit, 0.52, 0.7, 3, 0)) kit.sweat();
        if (kit.once('aa', 0.78)) {
          kit.letter('あーあ…', -36, -28, -8);
          if (kit.emotes.manga) kit.spawn({ kind: 'gloom', life: 1_400, x: 0, y: -36, scale0: 0.9, scale1: 1 });
        }
        const shock = bell(q, 0.4, 0.41, 0.46, 0.49);
        const scrub = bell(q, 0.48, 0.5, 0.68, 0.71);
        if (shock > 0.1) mouth = say(0.6 * shock, 0);
        else if (scrub > 0.1) mouth = say(0.25, 0);
        else if (q > 0.74) mouth = say(0.15, 0);
        break;
      }
      case 'facePaint': {
        dip(bell(q, 0.04, 0.06, 0.08, 0.1));
        strokes(cx, cy, e, bell(q, 0.1, 0.12, 0.28, 0.3));
        // Tap, tap, tap on its cheek.
        const think = bell(q, 0.31, 0.33, 0.48, 0.5);
        const tap = Math.abs(Math.sin(((q - 0.33) / 0.06) * Math.PI));
        brushTo(17 + 2.5 * tap, 9 - 1.5 * tap, 28, think);
        strokes(cx, cy, e, bell(q, 0.52, 0.54, 0.68, 0.7), 1.1, 1.6);
        // Wiping its brow with the loaded brush.
        const wipe = smoothstep(0.72, 0.76, q);
        brushTo(lerp(15, -7, wipe), lerp(-17, -19, wipe), 12, bell(q, 0.71, 0.72, 0.76, 0.78));
        const dots = smoothstep(0.34, 0.35, q) * 0.6 + smoothstep(0.4, 0.41, q) * 0.2 + smoothstep(0.46, 0.47, q) * 0.2;
        if (dots > 0.02) kit.put('paintDots', 15, 10, 0, 0.7 + 0.5 * dots, clamp(dots * 1.6, 0, 1));
        const smear = smoothstep(0.73, 0.76, q);
        if (smear > 0.02) kit.put('paintSmear', 3, -18.5, -4, 1.7 * smear);
        if (kit.once('uun', 0.33)) kit.letter('うーん', -34, -32, -10);
        if (pulse(kit, 0.34, 0.5, 3, 0)) kit.letter('ぽん', 30, -4, 10);
        if (kit.once('idea', 0.5)) {
          if (kit.emotes.idea) kit.spawn({ kind: 'bulb', life: 900, x: -22, y: -30, vy: -4, scale0: 0.8, scale1: 1.1 });
          kit.letter('ひらめいた', 26, -36, 10);
        }
        if (kit.once('fuu', 0.74)) kit.letter('ふぅ', -32, -30, -8);
        if (kit.once('n', 0.8)) kit.letter('ん?', 28, -34, 10);
        if (kit.once('ehe', 0.88)) {
          kit.letter('えへへ', 28, -32, 10);
          kit.sweat();
        }
        if (q > 0.86) mouth = say(0.4, 1);
        else if (bell(q, 0.79, 0.81, 0.86, 0.88) > 0.2) mouth = say(0.35, 0);
        else if (think > 0.3) mouth = say(0.12, 0);
        break;
      }
      default: {
        dip(bell(q, 0.04, 0.06, 0.08, 0.1));
        strokes(cx, cy, e, bell(q, 0.1, 0.12, 0.27, 0.29));
        // Loaded right up, and held over the canvas a moment too long.
        dip(bell(q, 0.29, 0.31, 0.33, 0.35));
        brushTo(cx - 2, cy - 12, 135, bell(q, 0.35, 0.36, 0.41, 0.43));
        // Two quick dabs: eyes.
        const dab = Math.abs(Math.sin(((q - 0.6) / 0.05) * Math.PI));
        brushTo(cx + (q < 0.65 ? -1.2 : 3.2) + 1.5 * dab, cy - 1.5 - 2 * dab, 140, bell(q, 0.59, 0.6, 0.69, 0.71));
        if (kit.once('drip', 0.37)) {
          kit.spawn({ kind: 'paintDrop', life: 300, x: cx - 2.4, y: cy - 10, vy: 30, gravity: 200, scale0: 1.1, scale1: 1.3 });
        }
        if (kit.once('bota', 0.4)) {
          startle(kit);
          kit.letter('ぼたっ', -34, -32, -10);
        }
        if (kit.once('sweat', 0.45)) kit.sweat();
        if (kit.once('idea', 0.57)) {
          if (kit.emotes.idea) kit.spawn({ kind: 'bulb', life: 900, x: -22, y: -30, vy: -4, scale0: 0.8, scale1: 1.1 });
          kit.letter('そうだ!', 28, -36, 10);
        }
        if (pulse(kit, 0.6, 0.7, 2, 0)) kit.letter('ちょん', 30, -26, 10);
        if (kit.once('pal', 0.71)) {
          sparkle(kit, cx, cy, 4, 16);
          kit.letter('かわいい!', -38, -32, -10);
        }
        if (kit.emotes.love && q > 0.74 && q < 0.95 && kit.every(700)) {
          kit.spawn({ kind: 'heart', life: 1_300, x: 20 * kit.flip(), y: -22, vx: 4 * kit.flip(), vy: -11, wobble: 3, wobbleRate: 4, scale0: 0.7, scale1: 1.2 });
        }
        const drip = bell(q, 0.37, 0.38, 0.43, 0.46);
        if (drip > 0.1) mouth = say(0.55 * drip, 0);
        else if (q > 0.72) mouth = say(0.45, 1);
        break;
      }
    }
    kit.put('artBrush', BRUSH.x, BRUSH.y, BRUSH.rot, 1);
    pointOn(BRUSH.x, BRUSH.y, BRUSH.rot, size, 18, 0);
    kit.hand(PT.x, PT.y);
    kit.hand(PALETTE_X - 8, PALETTE_Y + 3);
    return mouth;
  },
};
