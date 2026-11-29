/** The built-in pastime `butterfly`: how long it takes, how it can turn out, what it suits, and how it is played. */
import { blend, happy, sad, squeeze, wide } from '../expressions';
import { bell, type BuiltInPastime, MOUTH } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';

/** The butterfly: in from the right, a rest on its head, away to the left. Shy ones do not stay. */
function butterflyAt(q: number, e: number, v: string): { x: number; y: number; rot: number; opacity: number } {
  const flutter = { x: 5 * Math.sin(e / 170), y: 4 * Math.sin(e / 110) };
  if (v === 'sneeze') {
    // In to land on its nose, then sneezed away, tumbling.
    const nose = { x: 0, y: 13 };
    if (q < 0.32) {
      const u = smoothstep(0, 0.32, q);
      return {
        x: lerp(66, nose.x, u) + flutter.x * (1 - u),
        y: lerp(-64, nose.y, u) + 14 * Math.sin(u * Math.PI * 2) * (1 - u) + flutter.y * (1 - u),
        rot: lerp(-30, 0, u),
        opacity: smoothstep(0, 0.06, q),
      };
    }
    if (q < 0.58) return { x: nose.x, y: nose.y, rot: 0, opacity: 1 };
    const u = smoothstep(0.58, 0.8, q);
    return { x: lerp(nose.x, 84, u), y: lerp(nose.y, -36, u) - 20 * Math.sin(u * Math.PI), rot: 900 * u, opacity: 1 - smoothstep(0.7, 0.8, q) };
  }
  const perch = { x: 4, y: -31 };
  const leaves = v === 'shy' ? 0.44 : 0.72;
  if (q < 0.32) {
    const u = smoothstep(0, 0.32, q);
    return {
      x: lerp(66, perch.x, u) + flutter.x * (1 - u),
      y: lerp(-64, perch.y, u) + 14 * Math.sin(u * Math.PI * 2) * (1 - u) + flutter.y * (1 - u),
      rot: lerp(-30, 0, u),
      opacity: smoothstep(0, 0.06, q),
    };
  }
  if (q < leaves - 0.02) return { x: perch.x, y: perch.y, rot: 0, opacity: 1 };
  const u = smoothstep(leaves - 0.02, leaves + 0.24, q);
  return {
    x: lerp(perch.x, -70, u) + flutter.x * u,
    y: lerp(perch.y, -74, u) + flutter.y * u,
    rot: 30 * u,
    opacity: 1 - smoothstep(0.7, 1, u),
  };
}

type Flight = { x: number; y: number; rot: number; opacity: number };

const PAIR_A: Flight = { x: 0, y: 0, rot: 0, opacity: 0 };

const PAIR_B: Flight = { x: 0, y: 0, rot: 0, opacity: 0 };

const PAIR = { a: PAIR_A, b: PAIR_B, ride: 0, restA: false };

/**
 * Butterflies, friends: the first lands on its head as usual; a second comes
 * in from the left; they go round and round its head together, then away up
 * and off. `ride` is 1 while the first rests on its head. Reuses one object,
 * since it is asked for every frame.
 */
function butterflyPair(q: number, e: number): typeof PAIR {
  const first = butterflyAt(Math.min(q, 0.46), e, 'stays');
  const dance = smoothstep(0.46, 0.52, q);
  const leave = smoothstep(0.82, 0.98, q);
  const a = e / 520;
  PAIR.ride = bell(q, 0.24, 0.32, 0.44, 0.48);
  PAIR.restA = q > 0.32 && q < 0.46;
  // Round its head in a figure of eight, the second half a turn behind the first.
  const ax = 34 * Math.sin(a);
  const ay = -30 + 12 * Math.sin(2 * a);
  const bx = 34 * Math.sin(a + Math.PI);
  const by = -30 + 12 * Math.sin(2 * a + Math.PI);
  PAIR_A.x = lerp(lerp(first.x, ax, dance), -40, leave);
  PAIR_A.y = lerp(lerp(first.y, ay, dance), -90, leave);
  PAIR_A.rot = lerp(first.rot, 20 * Math.cos(a), dance);
  PAIR_A.opacity = first.opacity * (1 - smoothstep(0.92, 0.98, q));
  const arrive = smoothstep(0.38, 0.5, q);
  PAIR_B.x = lerp(lerp(-72, -26, arrive), bx, dance);
  PAIR_B.x = lerp(PAIR_B.x, -20, leave);
  PAIR_B.y = lerp(lerp(-60, -40 + 6 * Math.sin(e / 110), arrive), by, dance);
  PAIR_B.y = lerp(PAIR_B.y, -96, leave);
  PAIR_B.rot = 20 * Math.cos(a + Math.PI) * dance;
  PAIR_B.opacity = smoothstep(0.38, 0.42, q) * (1 - smoothstep(0.92, 0.98, q));
  return PAIR;
}

export const butterflyPastime: BuiltInPastime = {
  ms: 9_000,
  versions: [
    { name: 'stays', feelings: ['love', 'joy', 'awe'], weight: 3 },
    { name: 'shy', feelings: ['sad', 'confused', 'sulk'] },
    // It lands on its nose, tickles, and is sneezed away.
    { name: 'sneeze', feelings: ['laugh', 'embarrassed', 'sad'] },
    // A second one comes, and they dance round its head.
    { name: 'friends', feelings: ['love', 'joy', 'excited'] },
  ],
  leans: { morning: 1.3, day: 1.6, night: 0.2 },
  pose(p, m) {
    const { q, e, v, k } = m;
    if (v === 'sneeze') {
      const fly = butterflyAt(q, e, v);
      const follow = bell(q, 0.02, 0.08, 0.94, 0.99) * k;
      const landed = bell(q, 0.3, 0.34, 0.56, 0.58) * k;
      const tickle = smoothstep(0.38, 0.56, q) * landed;
      const achoo = bell(q, 0.575, 0.58, 0.62, 0.66) * k;
      const sorry = smoothstep(0.7, 0.78, q) * k;
      p.gazeX = lerp(p.gazeX, clamp(fly.x / 34, -1, 1), follow * (1 - landed));
      p.gazeY = lerp(p.gazeY, clamp(fly.y / 30, -1, 1), follow * (1 - landed));
      // Cross-eyed at the thing on its nose, and the tickle building.
      p.gazeX *= 1 - landed;
      p.gazeY = lerp(p.gazeY, 0.4, landed);
      p.rot *= 1 - landed;
      blend(p, wide, 0.4 * landed * (1 - tickle));
      blend(p, squeeze, tickle * 0.7 * (0.6 + 0.4 * Math.sin(e / 60)));
      p.slant += 12 * tickle;
      p.stretch += 0.06 * tickle;
      blend(p, squeeze, achoo);
      p.stretch -= 0.12 * achoo;
      p.y += 4 * achoo;
      p.rot += 14 * achoo;
      blend(p, sad, sorry * 0.7);
      p.blush = Math.max(p.blush, 0.7 * Math.max(landed, sorry));
      return;
    }
    if (v === 'friends') {
      const two = butterflyPair(q, e);
      const follow = bell(q, 0.02, 0.08, 0.94, 0.99) * k;
      const landed = bell(q, 0.3, 0.34, 0.44, 0.48) * k;
      const dance = bell(q, 0.48, 0.52, 0.8, 0.84) * k;
      const bye = smoothstep(0.84, 0.9, q) * k;
      p.gazeX = lerp(p.gazeX, clamp(two.a.x / 34, -1, 1), follow);
      p.gazeY = lerp(p.gazeY, clamp(two.a.y / 30, -1, 1), follow);
      p.rot *= 1 - landed;
      blend(p, wide, 0.3 * landed);
      // Turning with them as they go round.
      blend(p, happy, dance * 0.5 + bye);
      p.rot += clamp(two.a.x / 40, -1, 1) * 10 * dance;
      p.y -= 1.5 * Math.abs(Math.sin(e / 200)) * dance;
      p.blush = Math.max(p.blush, 0.7 * Math.max(landed, dance, bye));
      return;
    }
    const fly = butterflyAt(q, e, v);
    const leaves = v === 'shy' ? 0.44 : 0.72;
    const landed = bell(q, 0.3, 0.34, leaves - 0.02, leaves) * k;
    const follow = bell(q, 0.02, 0.08, 0.94, 0.99) * k;
    p.gazeX = lerp(p.gazeX, clamp(fly.x / 34, -1, 1), follow);
    p.gazeY = lerp(p.gazeY, clamp(fly.y / 30, -1, 1), follow);
    // Holding very still.
    p.rot *= 1 - landed;
    blend(p, wide, 0.3 * landed);
    p.blush = Math.max(p.blush, 0.6 * landed);
    if (v === 'shy') blend(p, sad, bell(q, 0.5, 0.58, 0.9, 0.97) * 0.7 * k);
    else blend(p, happy, smoothstep(0.92, 0.97, q) * k);
  },
  stage(kit) {
    const { q, e, v, now, size, body, emotes, once, every, spawn, letter, sweat, hands, held } = kit;
    if (v === 'sneeze') {
      const fly = butterflyAt(q, e, v);
      const landed = q > 0.32 && q < 0.58;
      const near = bell(q, 0.24, 0.32, 0.56, 0.58);
      const flap = landed ? 0.55 + 0.45 * Math.abs(Math.sin(e / 300)) : 0.2 + 0.8 * Math.abs(Math.sin(e / 62));
      if (fly.opacity > 0.02) {
        held.push({ kind: 'butterfly', x: fly.x + body.x * near, y: fly.y + body.y * near, scale: lerp(1.25, 0.75, near) * size, sx: flap, rot: fly.rot, opacity: fly.opacity });
      }
      if (once('ha', 0.42)) letter('は…', 26, -32, 8);
      if (once('ha2', 0.5)) letter('はっ…', -32, -32, -8);
      if (once('achoo', 0.58)) {
        kit.ripple(now, 28, 58, 0.6, 480);
        for (const side of [-1, 1]) spawn({ kind: 'puff', life: 520, x: MOUTH.x + 5 * side, y: MOUTH.y + 2, vx: 26 * side, vy: 6, scale0: 0.7, scale1: 1.4 });
        letter('くしゅん!', 22, -36, 12);
      }
      if (once('sorry', 0.74)) {
        sweat();
        letter('ごめん…', -34, -30, -8);
      }
      if (q > 0.7 && q < 0.94) hands.push({ x: -29, y: -16, wx: 4 * Math.sin(e / 80) });
      const sneezed = bell(q, 0.575, 0.58, 0.62, 0.66);
      const gasp = Math.max(bell(q, 0.42, 0.46, 0.48, 0.5), bell(q, 0.5, 0.54, 0.57, 0.58));
      return { mouth: sneezed > 0.05 ? [0.95 * sneezed, 0.2] : gasp > 0.05 ? [0.45 * gasp, 0] : null, head: null };
    }
    if (v === 'friends') {
      const two = butterflyPair(q, e);
      const flapA = two.restA ? 0.55 + 0.45 * Math.abs(Math.sin(e / 420)) : 0.2 + 0.8 * Math.abs(Math.sin(e / 62));
      const flapB = 0.2 + 0.8 * Math.abs(Math.sin(e / 58 + 1));
      if (two.a.opacity > 0.02) held.push({ kind: 'butterfly', x: two.a.x + body.x * two.ride, y: two.a.y + body.y * two.ride, scale: 1.25 * size, sx: flapA, rot: two.a.rot, opacity: two.a.opacity });
      if (two.b.opacity > 0.02) held.push({ kind: 'butterfly', x: two.b.x, y: two.b.y, scale: 1 * size, sx: flapB, rot: two.b.rot, opacity: two.b.opacity });
      if (emotes.love && once('heart', 0.4)) spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
      if (once('friend', 0.42)) letter('あ、おともだち', -40, -30, -10);
      if (once('hira', 0.56)) letter('ひらひら〜', 30, -40, 10);
      if (emotes.love && q > 0.52 && q < 0.82 && every(700)) spawn({ kind: 'heart', life: 1_100, x: two.a.x, y: two.a.y, vy: -10, scale0: 0.4, scale1: 0.8 });
      if (q > 0.84 && q < 0.97) hands.push({ x: -29, y: -16, wx: 5 * Math.sin(e / 80) });
      return { mouth: q > 0.3 && q < 0.48 ? [0.22, 0] : q > 0.5 ? [0.4, 1] : null, head: null };
    }
    const shy = v === 'shy';
    const fly = butterflyAt(q, e, v);
    const leaves = shy ? 0.44 : 0.72;
    const landed = q > 0.32 && q < leaves - 0.02;
    // On its head it moves with its head.
    const near = bell(q, 0.24, 0.32, leaves - 0.02, leaves + 0.04);
    const flap = landed ? 0.55 + 0.45 * Math.abs(Math.sin(e / 420)) : 0.2 + 0.8 * Math.abs(Math.sin(e / 62));
    if (fly.opacity > 0.02) {
      held.push({ kind: 'butterfly', x: fly.x + body.x * near, y: fly.y + body.y * near, scale: 1.25 * size, sx: flap, rot: fly.rot, opacity: fly.opacity });
    }
    if (shy) {
      if (once('ah', 0.46)) letter('あ…', 28, -32, 8);
      return { mouth: landed ? [0.22, 0] : q > 0.46 && q < 0.6 ? [0.3, 0] : null, head: null };
    }
    if (emotes.love && once('heart', 0.42)) {
      spawn({ kind: 'heart', life: 1_300, x: -20, y: -22, vx: -4, vy: -10, scale0: 0.7, scale1: 1.3 });
    }
    if (q > 0.76 && q < 0.95) hands.push({ x: -29, y: -16, wx: 5 * Math.sin(e / 80) });
    return { mouth: landed ? [0.22, 0] : q > 0.76 ? [0.4, 1] : null, head: null };
  },
};
