/** The built-in feeling `panic`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { blend, round } from '../expressions';
import { clamp, lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE } from './act';

export const panicFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // A jolt, then it flaps from side to side, looking every way at once.
    const jolt = bump(at, 70, 90);
    const flap = smoothstep(120, 200, at);
    const side = still ? 1 : clamp(Math.sin(at / 85) * 3, -1, 1);
    p.x += 5.5 * side * flap * k;
    p.rot += 11 * side * flap * k;
    p.y -= (6 * jolt + (still ? 0 : 2.2 * Math.abs(Math.sin(at / 45))) * flap) * k;
    p.stretch += (0.12 * jolt + (still ? 0 : 0.04 * Math.sin(at / 45)) * flap) * k;
    blend(p, round, k);
    p.slant = lerp(p.slant, 18, k);
    p.gazeX = lerp(p.gazeX, -0.8 * side, flap * k);
    p.gazeY = lerp(p.gazeY, -0.1, k);
  },
  mouth(m) {
    const now = m.now;
    return [0.85 + 0.15 * Math.sin(now / 40), 0.15];
  },
  reach(m, reach) {
    const s = (period: number): number => (m.still ? 0 : Math.sin(m.raw / period));
    // Flailing.
    reach.push(
      { x: -28, y: -14, wx: 3 * s(40), wy: 6 * s(55) },
      { x: 28, y: -14, wx: -3 * s(40), wy: -6 * s(55) },
    );
    return true;
  },
  begin(kit) {
    const { now } = kit;
    const { sweat } = kit.emotes;
    if (sweat) {
      // A storm of sweat flying off in every direction.
      for (let i = 0; i < 12; i++) {
        const angle = ((-170 + ((i * 7) % 12) * 15 + kit.random() * 10) * Math.PI) / 180;
        const speed = 46 + kit.random() * 26;
        kit.emit({
          ...FREE,
          kind: 'drop',
          born: now + 120 + i * 110,
          life: 700,
          x: Math.cos(angle) * 22,
          y: Math.sin(angle) * 20 - 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 110,
          scale0: 1,
          scale1: 0.9,
          rot0: (angle * 180) / Math.PI + 90,
        });
      }
    }
    kit.say('あわわ', -34, -42, 'drop', -10, 1.15, 140);
  },
  marks(m) {
    const { at, still, body, emotes, fade, flick } = m;
    // Speed lines trailing whichever way it is flapping.
    if (still) return;
    const side = Math.sin(at / 85) >= 0 ? 1 : -1;
    emotes.push({ kind: 'panicLines', x: body.x - side * (flick ? 30 : 32), y: body.y - 2, scale: 1.1, sx: -side, rot: 0, opacity: smoothstep(120, 220, at) * fade });
  },
};
