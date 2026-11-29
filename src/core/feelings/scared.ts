/** The built-in feeling `scared`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, drops, SIDES } from './act';

export const scaredFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    const still = m.still;
    // A jolt, then it cowers small, pale and shivering, eyes darting about.
    const jolt = bump(at, 80, 100);
    const cower = smoothstep(140, 360, at);
    p.y += (-3 * jolt + 2.6 * cower) * k;
    p.stretch += (0.08 * jolt - 0.14 * cower) * k;
    p.pear += 0.3 * cower * k;
    p.x += (still ? 0 : 1.1 * Math.sin(at / 15)) * cower * k;
    p.rot -= 5 * cower * k;
    p.open = lerp(p.open, 0.62, k);
    p.w = lerp(p.w, 0.85, k);
    p.dash = lerp(p.dash, 0, k);
    p.arc = lerp(p.arc, 0, k);
    p.pinch = lerp(p.pinch, 0, k);
    p.lid = lerp(p.lid, 0, k);
    p.slant = lerp(p.slant, 22, k);
    p.gazeX = lerp(p.gazeX, still ? 0.4 : 0.55 * Math.sign(Math.sin(at / 230)), cower * k);
    p.gazeY = lerp(p.gazeY, 0.1, k);
    p.lit = lerp(p.lit, 0.6, cower * k);
  },
  mouth(m) {
    const now = m.now;
    return [0.32 + 0.08 * Math.sin(now / 28), 0];
  },
  hands(m) {
    const s = (period: number): number => (m.still ? 0 : Math.sin(m.elapsed / period));
    // Thrown up beside its face, trembling.
    return [{ x: -26, y: -6, wx: 0.8 * s(15) }, { x: 26, y: -6, wx: 0.8 * s(15) }];
  },
  begin(kit) {
    drops(kit, 2);
    kit.letter('ガクガク', 32, -40, 8, { tone: 'drop', scale: 1, delay: 160 });
  },
  marks(m) {
    const { at, still, body, emotes, worn, fade, flick } = m;
    const cower = (still ? 1 : smoothstep(140, 360, at)) * fade;
    worn.push({ kind: 'chillLines', x: 0, y: 0, scale: 1, rot: body.rot, opacity: cower });
    for (const side of SIDES) {
      emotes.push({ kind: 'shiverLines', x: body.x + side * (flick ? 34 : 33), y: body.y + 2, scale: 1, sx: side, rot: 0, opacity: cower });
    }
  },
};
