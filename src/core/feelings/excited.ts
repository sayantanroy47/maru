/** The built-in feeling `excited`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, wide } from '../expressions';
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE, SIDES } from './act';

export const excitedFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // A crouch, then it cannot keep still: quick little hops, buzzing all
    // over, eyes wide open.
    const crouch = bump(at, 100, 130);
    const go = smoothstep(170, 250, at);
    const bounce = still ? 0.5 : Math.abs(Math.sin(at / 105));
    p.stretch += (-0.12 * crouch + (0.09 * bounce - 0.03) * go) * k;
    p.pear += (0.3 * crouch - 0.15 * go) * k;
    p.y -= 6 * bounce * go * k;
    p.x += (still ? 0 : 0.7 * Math.sin(at / 28)) * go * k;
    blend(p, wide, k);
    p.open = lerp(p.open, 1.3, k);
    p.gazeX = lerp(p.gazeX, 0, k);
    p.gazeY = lerp(p.gazeY, -0.25, k);
    p.blush = Math.max(p.blush, 0.6 * go * k);
  },
  mouth(m) {
    const now = m.now;
    return [0.75 + 0.15 * Math.sin(now / 50), 0.9];
  },
  hands(m) {
    const at = m.elapsed;
    const still = m.still;
    // Both fists pumping.
    const pump = still ? 0.5 : Math.abs(Math.sin(at / 105));
    return [{ x: -25, y: -4, wy: -5 * pump }, { x: 25, y: -4, wy: -5 * pump }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    if (manga) {
      // Sparks bouncing up off the ledge around its feet.
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        kit.spawn({
          ...FREE,
          kind: 'spark',
          born: now + 200 + i * 150,
          life: 820,
          x: side * (14 + kit.random() * 16),
          y: 20,
          vx: side * (10 + kit.random() * 14),
          vy: -78 - kit.random() * 20,
          gravity: 190,
          scale0: 0.8,
          scale1: 0.5,
          spin: side * 300,
        });
      }
    }
    kit.letter('ワクワク', -34, -42, -10, { tone: 'spark', scale: 1.05, delay: 200 });
  },
  marks(m) {
    const { at, still, body, emotes, fade, flick } = m;
    const on = (still ? 1 : smoothstep(200, 320, at)) * fade;
    for (const side of SIDES) {
      emotes.push({ kind: 'fizzZig', x: body.x + side * (flick ? 35 : 33), y: body.y - 14, scale: 1.1, sx: flick ? 1 : -1, rot: side * 18, opacity: on });
      emotes.push({ kind: 'fizzZig', x: body.x + side * (flick ? 31 : 34), y: body.y + 6, scale: 0.85, sx: flick ? -1 : 1, rot: side * 30, opacity: on });
    }
  },
};
