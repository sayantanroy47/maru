/** The built-in feeling `sulk`: how it is acted. Its length and lift are `EMOTION_MS` and `EMOTION_LIFTS` in `events.ts`. */
import { clamp, easeOutBack, lerp, smoothstep } from '../spring';
import { type BuiltInFeeling, bump } from './act';

export const sulkFeeling: BuiltInFeeling = {
  pose(p, m) {
    if (m.k <= 0) return;
    const at = m.e;
    const k = m.k;
    // Puffs its cheeks out, then turns its face away in a huff. It peeks
    // back once to see if you noticed, and huffs away again.
    const puff = smoothstep(0, 280, at);
    const turn = smoothstep(300, 400, at);
    const peek = bump(at, 1_350, 200);
    const away = turn * (1 - 0.85 * peek);
    p.stretch -= 0.07 * puff * k;
    p.pear -= 0.15 * puff * k;
    p.blush = Math.max(p.blush, 0.55 * puff * k);
    p.rot -= 12 * away * k;
    p.x -= 3 * away * k;
    p.y -= 2 * bump(at, 360, 80) * k;
    p.open = lerp(p.open, 0.85, k);
    p.dash = lerp(p.dash, 0, k);
    p.lid = lerp(p.lid, 0.42, k);
    p.slant = lerp(p.slant, -9, k);
    p.asym = lerp(p.asym, 0, k);
    p.gazeX = lerp(p.gazeX, -0.9 * away + 0.45 * peek, k);
    p.gazeY = lerp(p.gazeY, 0.15, k);
  },
  mouth(_m) {
    return [0.16, 0];
  },
  begin(kit) {
    const { now } = kit;
    const { manga } = kit.emotes;
    // The huff, blown out of the side of its mouth as it turns away.
    if (manga) kit.spawn({ kind: 'puff', born: now + 380, life: 800, x: -20, y: 9, vx: -18, vy: -2, scale0: 0.8, scale1: 1.5 });
    kit.letter('ぷいっ', -34, -40, -10, { tone: 'paper', scale: 1.15, delay: 330 });
  },
  marks(m) {
    const { at, still, body, emotes, fade } = m;
    // Its own small rain cloud, drizzling on it.
    const grow = still ? 1 : easeOutBack(clamp((at - 380) / 360, 0, 1));
    if (grow <= 0.01) return;
    const kind = still || Math.floor(at / 160) % 2 === 0 ? 'sulkCloudA' : 'sulkCloudB';
    const bob = still ? 0 : 1.2 * Math.sin(at / 400);
    emotes.push({ kind, x: body.x - 3, y: body.y - 44 + bob, scale: 1.35 * grow, rot: 0, opacity: clamp(grow * 2, 0, 1) * fade });
  },
};
