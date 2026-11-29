/** The built-in feeling `smug`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump, FREE } from './act';

export const smugFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    // A dip to savour it, then the look: chin up, lids low, eyes slid round
    // at you from the corner, and two little "heh" shrugs.
    const look = smoothstep(160, 400, at);
    const heh = bump(at, 640, 110) + bump(at, 900, 110);
    p.stretch += (-0.06 * bump(at, 110, 120) + 0.03 * look + 0.05 * heh) * k;
    p.y -= 2.2 * heh * k;
    p.rot -= 10 * look * k;
    p.pear -= 0.2 * look * k;
    p.open = lerp(p.open, 0.95, look * k);
    p.dash = lerp(p.dash, 0, k);
    p.lid = lerp(p.lid, 0.52, look * k);
    p.asym = lerp(p.asym, -0.4, look * k);
    p.slant = lerp(p.slant, -8, look * k);
    p.lean = lerp(p.lean, -7, look * k);
    p.gazeX = lerp(p.gazeX, 0.7, look * k);
    p.gazeY = lerp(p.gazeY, 0.1, look * k);
  },
  mouth(_m) {
    // A one-sided smirk.
    return [0.34, 0.8, 1];
  },
  hands(_m) {
    // Thumb and finger on its chin.
    return [{ x: 13, y: 17 }];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    // A sly glint off the eye as it slides round at you.
    if (manga) kit.spawn({ ...FREE, kind: 'glint', born: now + 380, life: 520, x: 15, y: -8, scale0: 0.7, scale1: 1.9, spin: 220 });
    kit.letter('ドヤッ', -32, -40, -10, { tone: 'spark', scale: 1.15, delay: 300 });
  },
  marks(m) {
    const { at, still, body, emotes, fade } = m;
    const on = (still ? 1 : smoothstep(300, 440, at)) * fade;
    emotes.push({ kind: 'smugLines', x: body.x - 31, y: body.y - 8, scale: 1.1, sx: -1, rot: body.rot - 6, opacity: on });
  },
};
