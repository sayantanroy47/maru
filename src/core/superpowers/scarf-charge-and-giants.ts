/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * The drawings are in ../sprites/superpowers/scarf-charge-and-giants.ts.
 */
import { asleep, blend, fierce, halfLid, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { arcAt, jitter, springAt } from '../physics';
import { lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
const easeOut = (t: number): number => 1 - (1 - clamp01(t)) * (1 - clamp01(t));
const easeIn = (t: number): number => clamp01(t) * clamp01(t);

// ── the red scarf ────────────────────────────────────────────────────────────

const RS_MS = 8_500;
/** How small it is as a child: it grows from where it stands, so a point on it moves toward its feet. */
const CHILD = 0.8;
/** The beats, in q of the move. */
const RS_UNWIND = 0.11;
const RS_STEP = 0.17;
const RS_LIFT = 0.205;
const RS_WRAPPED = 0.275;
const RS_LINE = 0.29;
const RS_GUST = 0.37;
const RS_CUT = 0.412;
const RS_SEE = 0.5;
const RS_REACHED = 0.552;
/** The slow pull back from the close-up on the grown one to the wide shot of the hand. */
const RS_PULL_OUT = 0.46;
const RS_WIDE = 0.55;
const RS_GO = 0.556;
/** The dash takes 130 ms; the hit-stop on the first cut 85 ms; the second cut follows 120 ms later. */
const RS_AT = RS_GO + 130 / RS_MS;
const RS_HIT2 = RS_AT + 140 / RS_MS;
const RS_FALL = RS_HIT2 + 100 / RS_MS;
const RS_LAND = RS_FALL + 380 / RS_MS;
/** The slow push back in on the two of them after it lands. */
const RS_PUSH = RS_LAND + 0.03;
const RS_PULL = 0.71;
const RS_UP = 0.745;
const RS_DUSK = 0.83;
const RS_SHUT = 0.865;
/** Where things stand in the world. */
const RS_BUDDY_X = 50;
const RS_BUDDY_NEAR = 37;
const RS_BUDDY_S = 0.62;
const RS_ADULT_X = 70;
const RS_FRIEND_X = -62;
const RS_FRIEND_S = 0.92;
const RS_HAND_X = -54;
const RS_HAND_Y = -118;
/** The wrist, where the cuts land, above the palm. */
const RS_WRIST = -44;
/** Where it hangs in the air beside the giant's wrist for the two cuts. */
const RS_HANG = { x: -14, y: -150 };

/** A point drawn on its body, seen at its child size (`s`), measured from its centre. */
const onX = (x: number, s: number): number => x * s;
const onY = (y: number, s: number): number => 26 + (y - 26) * s;
/** How big it is now. */
const rsScale = (q: number): number => (q < RS_CUT ? CHILD : 1);

/** Where its body is, relative to where it rests (written into `RS_AT_`). */
const RS_POS = { x: 0, y: 0 };
function rsPos(q: number): void {
  if (q < RS_CUT) {
    RS_POS.x = 0;
    RS_POS.y = 0;
  } else if (q < RS_GO) {
    RS_POS.x = RS_ADULT_X;
    RS_POS.y = 3.5 * bell(q, 0.536, 0.552, RS_GO, RS_GO + 0.002);
  } else if (q < RS_AT) {
    const t = easeOut((q - RS_GO) / (RS_AT - RS_GO));
    RS_POS.x = lerp(RS_ADULT_X, RS_HANG.x, t);
    RS_POS.y = lerp(0, RS_HANG.y, t) - 18 * Math.sin(Math.PI * t);
  } else if (q < RS_FALL) {
    // Hanging there for the two cuts, carried a little along by the swings.
    const t = smoothstep(RS_AT, RS_FALL, q);
    RS_POS.x = RS_HANG.x - 10 * t;
    RS_POS.y = RS_HANG.y - 4 * Math.sin(Math.PI * t);
  } else if (q < RS_LAND) {
    // Dropping back down to the ground in front of the friend it saved.
    const t = (q - RS_FALL) / (RS_LAND - RS_FALL);
    RS_POS.x = lerp(RS_HANG.x - 10, 0, easeOut(t));
    RS_POS.y = lerp(RS_HANG.y, 0, t * t) - 16 * t * (1 - t);
  } else {
    RS_POS.x = 0;
    RS_POS.y = 0;
  }
}
/** Where the giant's open hand is (its palm), in the world. */
const RS_HAND = { x: 0, y: 0, rot: 0 };
function rsHand(q: number): void {
  const down = easeOut(smoothstep(RS_PULL_OUT, RS_REACHED, q));
  const back = easeIn((q - RS_FALL) / 0.038);
  RS_HAND.x = RS_HAND_X + 8 * back;
  RS_HAND.y = lerp(-420, RS_HAND_Y, down) - 460 * back;
  RS_HAND.rot = 6 * (1 - down) - 4 * bell(q, RS_AT, RS_AT + 0.004, RS_HIT2, RS_FALL) + 12 * back;
}

/**
 * The red scarf. A cold blue dusk, a few flakes drifting: it is small, a
 * child, shivering, hugging itself, its breath clouding. A little buddy
 * beside it unwinds its own red scarf, steps close, lifts it over and wraps it
 * round its neck: "warm, isn't it?". Its eyes go wide, then soft; it blushes
 * and clutches the scarf. A gust, a white cut: years later it is grown, short
 * dark hair, the same scarf, two blades, fierce. A giant's skinless hand
 * reaches down at its friend; it dashes, two fast crossing cuts at the wrist,
 * the hand recoils in a gout of steam, and it drops down in front of the
 * friend, the scarf streaming. Then it pulls the scarf up over its mouth,
 * eyes soft, blushing; the dusk and the flakes come back, and its eyes close,
 * warm.
 */
const redScarfWrap: SuperpowerDef = {
  title: 'Red Scarf Wrap',
  costume: { body: 'pufferCoat' },
  ms: RS_MS,
  pose(p, { q, e, k }) {
    rsPos(q);
    p.x += RS_POS.x * k;
    p.y += RS_POS.y * k;
    const child = q < RS_CUT ? 1 : 0;
    const shiver = bell(q, 0, 0.03, RS_WRAPPED, RS_WRAPPED + 0.04) * child;
    const watch = bell(q, RS_UNWIND - 0.02, RS_UNWIND, RS_WRAPPED - 0.01, RS_WRAPPED);
    const startle = bell(q, RS_WRAPPED - 0.012, RS_WRAPPED, 0.3, 0.32);
    const warm = bell(q, 0.3, 0.335, RS_GUST, RS_GUST + 0.02);
    const gust = bell(q, RS_GUST, RS_GUST + 0.01, RS_CUT - 0.004, RS_CUT);
    // Cold: huddled, sorry for itself, trembling, looking down.
    blend(p, sad, 0.8 * shiver * k);
    blend(p, halfLid, 0.4 * shiver * k);
    p.pear += 0.12 * shiver * k;
    p.x += 0.8 * jitter(e * 1.8, 2) * shiver * (1 - 0.6 * startle) * k;
    p.gazeX = lerp(p.gazeX, -0.25, shiver * (1 - watch) * k);
    p.gazeY = lerp(p.gazeY, 0.45, shiver * (1 - watch) * k);
    p.blush *= 1 - shiver * k;
    // It watches the buddy unwind the scarf.
    p.gazeX = lerp(p.gazeX, 0.75, watch * k);
    p.gazeY = lerp(p.gazeY, 0.05, watch * k);
    // The scarf comes round it: eyes wide, a little hop of surprise.
    blend(p, round, startle * k);
    p.gazeX = lerp(p.gazeX, 0.55, startle * k);
    p.y -= 1.6 * startle * k;
    // Warm: soft eyes, the inner ends lifting, blushing, nestled into the wool.
    blend(p, sad, 0.45 * warm * k);
    p.lid = lerp(p.lid, 0.36, warm * k);
    p.gazeX = lerp(p.gazeX, 0.5, warm * k);
    p.gazeY = lerp(p.gazeY, 0.3, warm * k);
    p.blush = lerp(p.blush, 0.75, warm * k);
    p.rot -= 6 * warm * k;
    p.stretch += 0.03 * warm * k;
    // The gust: squinting into it.
    blend(p, squeeze, gust * k);
    p.rot -= 4 * gust * k;

    // Grown: fierce, steady, its eyes snapping to the danger.
    const ready = bell(q, RS_CUT, RS_CUT + 0.006, RS_LAND + 0.06, RS_PULL + 0.01);
    const spot = bell(q, RS_SEE, RS_SEE + 0.006, RS_SEE + 0.02, RS_SEE + 0.03);
    const crouch = bell(q, 0.536, 0.552, RS_GO, RS_GO + 0.002);
    const dash = bell(q, RS_GO, RS_GO + 0.003, RS_AT - 0.004, RS_AT);
    const air = bell(q, RS_AT - 0.002, RS_AT, RS_LAND - 0.006, RS_LAND);
    const land = q > RS_LAND ? springAt((q - RS_LAND) * RS_MS / 1000, 3.2, 6) : 0;
    blend(p, fierce, ready * k);
    blend(p, wide, spot * k);
    const looking = smoothstep(RS_SEE, RS_SEE + 0.01, q) * ready;
    p.gazeX = lerp(p.gazeX, lerp(0.15, -0.85, looking), ready * k);
    p.gazeY = lerp(p.gazeY, lerp(0, -0.4, looking) * (1 - smoothstep(RS_LAND - 0.02, RS_LAND + 0.02, q)), ready * k);
    p.blush *= 1 - ready * k;
    p.rot += 7 * crouch * k;
    p.stretch -= 0.12 * crouch * k;
    p.stretch -= 0.3 * dash * k;
    p.rot -= 20 * dash * k;
    p.rot -= 10 * air * (1 - dash) * k;
    p.stretch -= 0.2 * land * k;
    p.y += 3 * Math.max(0, land) * k;
    // Moved: the scarf pulled up over its mouth, eyes soft, blushing, looking down at its friend.
    const moved = bell(q, RS_PULL, RS_UP, 0.95, 0.99);
    blend(p, sad, 0.4 * moved * k);
    p.lid = lerp(p.lid, 0.42, moved * k);
    p.gazeX = lerp(p.gazeX, -0.6, moved * k);
    p.gazeY = lerp(p.gazeY, 0.25, moved * k);
    p.blush = lerp(p.blush, 0.7, moved * k);
    p.rot -= 4 * moved * k;
    // Its eyes close, at peace.
    const shut = bell(q, RS_SHUT, RS_SHUT + 0.05, 0.97, 0.995);
    blend(p, asleep, shut * k);
    p.gazeX = lerp(p.gazeX, -0.2, shut * k);
    p.gazeY = lerp(p.gazeY, 0.1, shut * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const s = rsScale(q);
    const child = q < RS_CUT;
    const scene = smoothstep(0, 0.03, q);
    const dusk = child ? scene : smoothstep(RS_DUSK, RS_DUSK + 0.05, q) * (1 - smoothstep(0.95, 0.99, q));
    const gone = 1 - smoothstep(0.952, 0.985, q);
    kit.grow(s);

    // The shots: close on the two children, pushing in a little; a hard cut behind the
    // white-out to a low close-up on the grown one; a slow pull back as the hand comes
    // down, wide for the dash and the cuts; a slow push back in on the two of them after.
    if (child) kit.camera(lerp(1.22, 1.4, smoothstep(0.05, 0.36, q)), lerp(16, 12, smoothstep(0.2, 0.36, q)));
    else if (q < RS_PUSH) {
      const out = smoothstep(RS_PULL_OUT, RS_WIDE, q);
      kit.camera(1.25 * Math.pow(0.5 / 1.25, out) * lerp(1, 0.96, smoothstep(RS_CUT, RS_PULL_OUT, q)), lerp(RS_ADULT_X + 4, 8, out), 0, 3 * (1 - out));
    } else kit.camera(0.5 * Math.pow(0.84 / 0.5, smoothstep(RS_PUSH, RS_PUSH + 0.1, q)) * lerp(1, 1.08, smoothstep(RS_PUSH + 0.1, 0.99, q)), lerp(8, -28, smoothstep(RS_PUSH, RS_PUSH + 0.1, q)));
    if (kit.once('grownCut', RS_CUT)) kit.cut();

    // ── the cold dusk, the flakes ──
    if (dusk > 0.01) kit.back('p36Dusk', wx + 10, wy, 0, 1, dusk);
    if (dusk > 0.3 && q < RS_GUST && kit.every(170, 'flake')) {
      kit.spawn({ kind: 'flake', life: 4_200, x: wx - 130 + 260 * kit.random(), y: wy - 150 + 60 * kit.random(), vx: -6 + 4 * kit.random(), vy: 34 + 10 * kit.random(), scale0: 0.6 + 0.6 * kit.random(), scale1: 0.5, floor: wy + 26, gravity: 4, bounce: 0 });
    }
    if (q > RS_DUSK && q < 0.95 && kit.every(240, 'flakeLate')) {
      kit.spawn({ kind: 'flake', life: 3_800, x: wx - 140 + 230 * kit.random(), y: wy - 130 + 40 * kit.random(), vx: -4, vy: 30 + 8 * kit.random(), scale0: 0.6 + 0.5 * kit.random(), scale1: 0.5, floor: wy + 26, gravity: 4, bounce: 0 });
    }
    // Its breath clouding in the cold.
    if (child && q < RS_WRAPPED && kit.every(820, 'breath')) {
      kit.spawn({ kind: 'steamCurl', life: 1_100, x: onX(2, s), y: onY(10, s), vx: 8, vy: -10, drag: 1.2, scale0: 0.45, scale1: 1.1 });
    }
    if (kit.once('brr', 0.045)) kit.shout('ブルブル', -34, -24, -10, 'fxCyan', 0.9, 1_200);

    // ── the buddy and its scarf ──
    const step = easeOut(smoothstep(RS_STEP, RS_STEP + 0.04, q));
    const backOff = smoothstep(RS_WRAPPED, RS_WRAPPED + 0.03, q);
    // It leans in and rises on its toes to bring the scarf round, then settles back.
    const reach = bell(q, RS_LIFT, RS_WRAPPED - 0.02, RS_WRAPPED, RS_WRAPPED + 0.03);
    const bx = wx + lerp(RS_BUDDY_X, RS_BUDDY_NEAR, step) + 3 * backOff - 5 * reach;
    const by = wy + 26 - 26 * RS_BUDDY_S - 4 * Math.sin(Math.PI * smoothstep(RS_STEP, RS_STEP + 0.04, q)) - 5 * reach;
    const buddyOn = child ? scene : 0;
    if (buddyOn > 0.01) {
      const smile = q > RS_LINE - 0.01 && q < RS_GUST;
      const wiggle = 4 * Math.sin(e / 70) * bell(q, RS_UNWIND, RS_UNWIND + 0.01, RS_STEP - 0.01, RS_STEP);
      kit.front(smile ? 'buddyShut' : 'buddy', bx, by, wiggle - 14 * reach - 5 * backOff * (1 - smoothstep(0.33, 0.37, q)), RS_BUDDY_S, buddyOn);
    }
    // Its own scarf, still round its neck until it unwinds it.
    const own = 1 - smoothstep(RS_UNWIND, RS_UNWIND + 0.02, q);
    if (child && own > 0.01) kit.front('p36Scarf', bx, by, 0, RS_BUDDY_S, buddyOn * own);
    // Unwound and held open; then lifted over and brought down round it.
    const holding = smoothstep(RS_UNWIND, RS_UNWIND + 0.02, q) * (q < RS_WRAPPED ? 1 : 0);
    if (holding > 0.01) {
      const lift = smoothstep(RS_LIFT, RS_WRAPPED, q);
      const raise = smoothstep(RS_UNWIND, RS_STEP, q);
      const hx = lerp(bx, wx, lift);
      const hy = lerp(by + lerp(7, 2, raise), wy + onY(15, s) - 1, lift) - 4 * Math.sin(Math.PI * lift);
      const hs = lerp(lerp(0.42, 0.58, raise), 0.82 * s / CHILD * 0.8, lift);
      const sway = 6 * Math.sin(e / 160) * (1 - lift) * raise;
      kit.front('p36ScarfHeld', hx, hy, sway, hs, holding, lerp(1, 1.12, lift));
      // The buddy's hands, holding the two ends.
      const reachX = 24 * hs * lerp(1, 1.12, lift);
      kit.front('hand', hx - reachX, hy - 2.5 * hs, -20, 0.75, holding);
      kit.front('hand', hx + reachX, hy - 2.5 * hs, 20, 0.75, holding, -1);
    }

    // ── the scarf on it ──
    const worn = child ? smoothstep(RS_WRAPPED - 0.004, RS_WRAPPED, q) : 1;
    const pulled = !child && q > RS_UP;
    const scarfOn = worn * gone;
    const tilt = body.rot;
    if (scarfOn > 0.01) {
      // The long end: flung out as it is wrapped, streaming in the gust and the fight, hanging when still.
      const flick = q > RS_WRAPPED ? springAt((q - RS_WRAPPED) * RS_MS / 1000, 2.2, 3.4) : 1;
      const wind = Math.max(bell(q, RS_GUST, RS_GUST + 0.01, RS_SEE, RS_SEE + 0.02), bell(q, RS_GO - 0.01, RS_GO, RS_LAND, RS_LAND + 0.05));
      const settle = q > RS_LAND ? springAt((q - RS_LAND) * RS_MS / 1000, 1.6, 2.6) : 0;
      const dashing = bell(q, RS_GO, RS_GO + 0.004, RS_FALL, RS_FALL + 0.01);
      // Dashing left, it streams out to the right; otherwise to the left.
      const right = dashing > 0.5;
      const droop = lerp(-10, 2, wind) + 34 * flick * (q > RS_WRAPPED && child ? 1 : 0) + 20 * settle + 4 * Math.sin(e / 400);
      const flap = Math.floor(e / (wind > 0.3 ? 90 : 260)) % 2 === 0;
      const stretch = lerp(0.72, 1, Math.max(wind, dashing));
      kit.back(flap ? 'p36ScarfTailA' : 'p36ScarfTailB', onX(right ? 6 : -6, s), onY(15, s), right ? -droop - 8 : droop + tilt, s * stretch, scarfOn, right ? -1 : 1);
      kit.front(pulled ? 'p36ScarfUp' : 'p36Scarf', 0, onY(0, s), tilt, s, scarfOn);
    }
    // It warms through: a soft glow round it.
    const glow = bell(q, 0.29, 0.33, RS_GUST, RS_GUST + 0.02) + 0.8 * bell(q, RS_DUSK, RS_SHUT, 0.95, 0.99);
    if (glow > 0.01) kit.back('p36Warm', 0, onY(4, s), 0, 1.2 * s, glow);
    kit.tint('fxBlue', 0.14 * bell(q, 0, 0.03, RS_WRAPPED, 0.31));
    if (glow > 0.01) kit.tint('fxOrange', 0.08 * glow);

    // Its hands: hugging itself in the cold, then clutching the scarf.
    if (child) {
      const clutch = smoothstep(RS_WRAPPED + 0.01, 0.31, q);
      const tremble = 0.6 * Math.sin(e / 30) * (1 - clutch);
      kit.hand(onX(lerp(-19, -9, clutch), s) + tremble, onY(lerp(6, 14, clutch), s), 0.3, 0);
      kit.hand(onX(lerp(19, 9, clutch), s) - tremble, onY(lerp(6, 14, clutch), s), 0.3, 0);
    }
    if (kit.once('line', RS_LINE)) kit.shout('あったかいだろ', wx + RS_BUDDY_NEAR + 8, wy - 30, -4, 'paper', 0.9, 1_900);

    // ── the gust and the cut to years later ──
    const gust = bell(q, RS_GUST, RS_GUST + 0.01, RS_CUT, RS_CUT + 0.02);
    if (gust > 0.3 && kit.every(55, 'gust')) {
      kit.spawn({ kind: 'flake', life: 600, x: 80 + 40 * kit.random(), y: -60 + 80 * kit.random(), vx: -320 - 120 * kit.random(), vy: 20, scale0: 0.9, scale1: 0.6 });
      kit.spawn({ kind: 'p08WindLine', life: 180, x: 60 + 40 * kit.random(), y: -50 + 70 * kit.random(), vx: -420, scale0: 0.8, scale1: 1 });
    }
    const white = bell(q, RS_CUT - 0.016, RS_CUT - 0.002, RS_CUT + 0.004, RS_CUT + 0.02);
    if (white > 0.01) kit.front('veilWhite', wx + 40, wy - 30, 0, 2.2, white);

    // ── grown: hair, gear, blades ──
    const adult = child ? 0 : gone;
    if (adult > 0.01) {
      kit.front('p36Hair', 0, 0, tilt, 1, adult);
      kit.back('p36HairBack', 0, 0, tilt, 1, adult);
      kit.back('p36GearBox', 21, 16, tilt, 1, adult);
      kit.back('p36GearBox', -21, 16, -tilt, 1, adult, -1);
    }
    // A battlefield haze behind it, steam drifting.
    const field = q > RS_CUT && q < RS_DUSK + 0.05 ? smoothstep(RS_CUT, RS_CUT + 0.02, q) * (1 - smoothstep(RS_DUSK - 0.04, RS_DUSK + 0.04, q)) : 0;
    if (field > 0.01) {
      kit.back('veilDark', wx + RS_ADULT_X * (q < RS_SEE ? 1 : 0), wy - 40, 0, 1.2, 0.45 * field);
      // The town behind: roofs in the smoke, a fire glowing somewhere beyond them.
      kit.back('p36Roofs', wx + 10, wy + 26, 0, 1, field);
      if (kit.every(420, 'haze')) kit.spawn({ kind: 'p36Haze', life: 2_400, x: wx - 160 + 360 * kit.random(), y: wy - 40 - 120 * kit.random(), vx: -14, vy: -8, drag: 0.3, scale0: 0.8, scale1: 1.3 });
    }

    // Blades: held low and back at the ready, trailing in the dash, sweeping through the two cuts.
    const blades = bell(q, RS_CUT, RS_CUT + 0.01, RS_PULL - 0.01, RS_PULL + 0.015);
    if (blades > 0.01) {
      let lx = -25;
      let ly = 10;
      let lr = -40;
      let rx = 25;
      let ry = 10;
      let rr = 40;
      if (q >= RS_GO && q < RS_AT) {
        // Trailing back to the right as it flies left.
        lx = 16;
        ly = -4;
        lr = 170;
        rx = 24;
        ry = 10;
        rr = 4;
      } else if (q >= RS_AT && q < RS_FALL) {
        // First cut: both blades sweep down from the right; second, back up across.
        const one = smoothstep(RS_AT, RS_AT + 0.006, q);
        const two = smoothstep(RS_HIT2 - 0.004, RS_HIT2 + 0.004, q);
        lx = lerp(lerp(14, -30, one), 22, two);
        ly = lerp(lerp(-22, 12, one), -18, two);
        lr = lerp(lerp(-140, 150, one), -40, two);
        rx = lerp(lerp(24, -18, one), 30, two);
        ry = lerp(lerp(-10, 20, one), -6, two);
        rr = lerp(lerp(-120, 170, one), -10, two);
      } else if (q >= RS_FALL && q < RS_LAND) {
        lx = -22;
        ly = -14;
        lr = -150;
        rx = 22;
        ry = -14;
        rr = -30;
      }
      const sink = 8 * smoothstep(RS_PULL - 0.012, RS_PULL + 0.012, q);
      kit.put('gearBlade', lx, ly + sink, lr, 1.05, blades, lr > 90 || lr < -90 ? 1 : lx < 0 ? -1 : 1);
      kit.put('gearBlade', rx, ry + sink, rr, 1.05, blades);
      if (q < RS_PULL) {
        kit.hand(lx, ly);
        kit.hand(rx, ry);
      }
    }
    // Then its hands go to the scarf and draw it up over its mouth.
    if (!child && q >= RS_PULL - 0.005 && q < 0.97) {
      const up = smoothstep(RS_PULL + 0.01, RS_UP, q);
      kit.hand(lerp(-14, -6, up), lerp(16, 9, up), 0.2, 0);
      kit.hand(lerp(14, 7, up), lerp(16, 9, up), 0.2, 0);
    }

    // ── the friend and the giant's hand ──
    const friend = !child && q >= RS_PULL_OUT ? smoothstep(RS_PULL_OUT, RS_PULL_OUT + 0.02, q) * (1 - smoothstep(0.92, 0.97, q)) : 0;
    if (friend > 0.01) {
      const cower = bell(q, RS_SEE, RS_SEE + 0.01, RS_FALL, RS_LAND);
      kit.front(q > RS_SHUT ? 'buddyShut' : 'buddy', wx + RS_FRIEND_X + 0.8 * jitter(e, 4) * cower, wy + 26 - 26 * RS_FRIEND_S + 2 * cower, -4 * cower, RS_FRIEND_S, friend);
    }
    rsHand(q);
    const handOn = q > RS_PULL_OUT && q < RS_FALL + 0.08 ? 1 : 0;
    if (handOn) {
      kit.back('p36Reach', wx + RS_HAND.x, wy + RS_HAND.y, RS_HAND.rot, 1.3, 1);
      // Its shadow falls over the friend.
      kit.back('veilDark', wx + RS_FRIEND_X, wy - 10, 0, 0.35, 0.5 * smoothstep(RS_SEE, RS_REACHED, q) * (1 - smoothstep(RS_FALL, RS_FALL + 0.03, q)));
      if (q < RS_REACHED && kit.every(200, 'reachSteam')) {
        kit.spawn({ kind: 'steamPuff', life: 900, x: wx + RS_HAND.x - 20 + 40 * kit.random(), y: wy + RS_HAND.y - 80 - 60 * kit.random(), vx: 10 * kit.flip(), vy: -20, scale0: 0.8, scale1: 1.6 });
      }
    }
    if (kit.once('fright', RS_SEE + 0.012)) {
      kit.spawn({ kind: 'bang', life: 900, x: wx + RS_FRIEND_X + 4, y: wy - 34, scale0: 1.3, scale1: 1.5 });
      kit.spawn({ kind: 'drop', life: 800, x: wx + RS_FRIEND_X + 16, y: wy - 12, vy: 14, scale0: 1, scale1: 1.1 });
    }
    if (kit.once('looms', RS_SEE + 0.006)) kit.shout('ゴゴゴ', wx + RS_FRIEND_X - 70, wy - 70, -8, 'fxRed', 1.4, 1_100);
    // The cuts in the wrist, steaming, as the hand is snatched away.
    const cuts = smoothstep(RS_AT, RS_AT + 0.002, q) * (q < RS_FALL + 0.08 ? 1 : 0);
    if (cuts > 0.01) kit.back('p36Cut', wx + RS_HAND.x, wy + RS_HAND.y + RS_WRIST, RS_HAND.rot, 0.9, cuts * (q < RS_HIT2 ? 0.55 : 1));
    if (q > RS_HIT2 && q < RS_FALL + 0.07 && kit.every(70, 'gout')) {
      kit.spawn({ kind: 'p04Billow', life: 1_200, x: wx + RS_HAND.x + 10 * kit.flip(), y: wy + RS_HAND.y + RS_WRIST, vx: 60 * kit.flip() + 20, vy: -40 - 50 * kit.random(), drag: 1.6, scale0: 0.5, scale1: 1.3 });
    }

    // ── the dash and the two cuts ──
    if (kit.once('go', RS_GO)) {
      kit.spawn({ kind: 'smokePuff', life: 600, x: 6, y: 22, vx: 60, vy: -10, drag: 3, scale0: 0.6, scale1: 1.2 });
      kit.spawn({ kind: 'p04Speed', life: 220, x: 10, y: -10, scale0: 1.3, scale1: 1.5, rot0: -40 });
    }
    // Afterimages left along the dash.
    if (q > RS_GO && q < RS_AT + 0.02) {
      for (let i = 1; i <= 3; i++) {
        const t = easeOut((Math.min(q, RS_AT) - RS_GO) / (RS_AT - RS_GO) - i * 0.18);
        if (t <= 0) continue;
        const gx = lerp(RS_ADULT_X, RS_HANG.x, t);
        const gy = lerp(0, RS_HANG.y, t) - 18 * Math.sin(Math.PI * t);
        const fade = (1 - smoothstep(RS_AT, RS_AT + 0.02, q)) * (0.42 - 0.1 * i);
        kit.front('buddy', wx + gx, wy + gy, -20, 0.95, fade, 1.25);
      }
    }
    // Two crescents of blade light, crossing; a hit-stop on the first.
    const cut1 = bell(q, RS_AT - 0.001, RS_AT + 0.001, RS_AT + 0.01, RS_AT + 0.02);
    const cut2 = bell(q, RS_HIT2 - 0.001, RS_HIT2 + 0.001, RS_HIT2 + 0.008, RS_HIT2 + 0.018);
    if (cut1 > 0.01) kit.front('p36Slash', wx + RS_HAND.x + 4, wy + RS_HAND.y + RS_WRIST, 32, 1.7, cut1, -1);
    if (cut2 > 0.01) kit.front('p36Slash', wx + RS_HAND.x + 4, wy + RS_HAND.y + RS_WRIST, -30, 1.7, cut2);
    kit.flash(bell(q, RS_AT, RS_AT + 0.001, RS_AT + 0.006, RS_AT + 0.008));
    if (kit.once('cut1', RS_AT)) {
      kit.jolt(4);
      kit.shout('ザンッ', wx + RS_HAND.x - 40, wy + RS_HAND.y - 90, -10, 'paper', 1.4, 700);
    }
    if (kit.once('cut2', RS_HIT2)) {
      kit.jolt(5);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        kit.spawn({ kind: 'p04Billow', life: 1_300, x: wx + RS_HAND.x, y: wy + RS_HAND.y + RS_WRIST, vx: 120 * Math.cos(a), vy: 90 * Math.sin(a) - 30, drag: 2.4, scale0: 0.5, scale1: 1.4 });
      }
      kit.shout('シュウウ', wx + RS_HAND.x + 30, wy + RS_HAND.y - 120, 8, 'paper', 1.3, 1_100);
    }
    if (kit.once('land', RS_LAND)) {
      kit.jolt(3);
      for (let i = 0; i < 2; i++) kit.spawn({ kind: 'smokePuff', life: 700, x: i ? 14 : -14, y: 22, vx: i ? 50 : -50, vy: -8, drag: 3, scale0: 0.5, scale1: 1 });
    }

    const chatter = child && q < RS_WRAPPED ? 0.1 + 0.06 * Math.sin(e / 45) : 0;
    const yell = bell(q, RS_GO, RS_GO + 0.003, RS_FALL, RS_LAND);
    return {
      mouth: yell > 0.05 ? [0.45 * yell, 0] : chatter > 0 ? [chatter, 0] : q > 0.3 && q < RS_GUST ? [0.04, 0.5] : null,
      head: null,
    };
  },
};

// ── the commander's charge ───────────────────────────────────────────────────

const CA_MS = 8_000;
/** How high the saddle is off the ground: it sits this far up while it rides. */
const SADDLE_UP = 38;
const CA_YELL = 0.07;
const CA_WIDE = 0.135;
const CA_WIND1 = 0.33;
const CA_THROW1 = 0.42;
const CA_WIND2 = 0.5;
const CA_THROW2 = 0.56;
const CA_ENGULF = 0.7;
const CA_BURST = 0.785;
const CA_SETTLE = 0.9;
const CA_DOWN = 0.935;
/** The riders behind it, far to near: where they ride, how big, and their stride's phase. */
const RIDER_X = [-170, -132, -96, -150, -112, -70] as const;
const RIDER_S = [0.36, 0.4, 0.43, 0.5, 0.55, 0.62] as const;
const RIDER_PHASE = [40, 170, 90, 250, 10, 130] as const;
/** The signal flares: when each is fired, and by which rider. */
const FLARE_Q = [0.165, 0.19, 0.215, 0.245] as const;
const FLARE_BY = [5, 2, 4, 0] as const;
const FLARE_IDS = ['flare0', 'flare1', 'flare2', 'flare3'] as const;
const FLARE_POP = ['pop0', 'pop1', 'pop2', 'pop3'] as const;
const FLARE_FLY = 0.11;
/** The far-off giant, where it stands, and where the rocks leave its hand. */
const THROWER_X = 270;
const THROWER_S = 1.3;
const HAND_FROM = { x: THROWER_X - 100 * THROWER_S, y: 26 - 120 * THROWER_S };
/** The rocks: when each leaves the hand, when it lands, where (x), and how big. */
const ROCK_N = 22;
const ROCK_GO = Array.from({ length: ROCK_N }, (_, i) => (i < 11 ? CA_THROW1 : CA_THROW2) + 0.003 + 0.0008 * (i % 11));
const ROCK_LAND = Array.from({ length: ROCK_N }, (_, i) => (i < 11 ? 0.488 : 0.618) + 0.0085 * (i % 11));
const ROCK_X = [-40, 34, -124, -78, -190, 62, -12, -152, 16, -100, -58, 46, -170, -30, 70, -116, -6, -140, 24, -84, -210, 4];
const ROCK_S = [2.2, 1.2, 1.6, 2.8, 1.3, 1.1, 1.6, 2.4, 1.2, 1.5, 1.9, 1.3, 2, 1.4, 1, 2.6, 1.3, 1.7, 1.1, 3, 1.5, 1.2];
const ROCK_IDS = ROCK_GO.map((_, i) => `rock${i}`);
const ARC = { x: 0, y: 0 };
/** Where its body is drawn forward or back of its place: swallowed by the dust, then bursting out of it. */
const caShift = (q: number): number =>
  -22 * smoothstep(CA_ENGULF, CA_BURST - 0.01, q) * (1 - smoothstep(CA_BURST - 0.01, CA_BURST, q)) +
  28 * bell(q, CA_BURST - 0.002, CA_BURST + 0.014, CA_BURST + 0.03, CA_SETTLE - 0.04);
/** How much it is up in the saddle. */
const caRide = (q: number): number => smoothstep(0, 0.025, q) * (1 - smoothstep(CA_DOWN, CA_DOWN + 0.02, q));
const GALLOP_MS = 95;
const HORSE_FRAMES = ['p36HorseA', 'p36HorseB', 'p36HorseC'] as const;
/** How high a horse's back rides in each drawing of the stride. */
const STRIDE_LIFT = [-2.4, 1.2, 0] as const;

/**
 * The commander's charge. Low and close on it, astride a galloping horse,
 * one hand only, the blade thrust high, a green cloak streaming: it yells
 * "advance!". Wide: a cavalry of little copies thunders behind it, raising a
 * great bank of dust; green signal flares go up one after another, trailing
 * green smoke. Far ahead a huge hairy giant winds up and hurls a hail of
 * rocks; they arc down and crash all round the riders, throwing up dust, the
 * picture jolting, and the charge rides on into it. A second volley; the dust
 * swallows everything; then it bursts out of the dust still riding, blade
 * high, and yells again. The dust rolls over, and it is standing on its own
 * two feet, coughing.
 */
const commanderChargeAdvance: SuperpowerDef = {
  title: 'Commander Charge Advance',
  costume: { body: 'fieldJacket' },
  ms: CA_MS,
  pose(p, { q, e, k }) {
    const ride = caRide(q);
    const stride = Math.floor(e / GALLOP_MS) % 3;
    p.y -= (SADDLE_UP - (STRIDE_LIFT[stride] ?? 0)) * ride * k;
    p.x += caShift(q) * k;
    const yell = Math.max(bell(q, CA_YELL - 0.01, CA_YELL, CA_YELL + 0.05, CA_YELL + 0.07), bell(q, CA_BURST, CA_BURST + 0.006, CA_BURST + 0.06, CA_BURST + 0.08));
    const hit = bell(q, 0.49, 0.5, 0.69, 0.71);
    const burst = bell(q, CA_BURST - 0.002, CA_BURST + 0.006, CA_BURST + 0.02, CA_BURST + 0.04);
    const after = smoothstep(CA_DOWN, CA_DOWN + 0.03, q);
    // Fierce the whole way, leaning into the gallop, eyes ahead.
    blend(p, fierce, ride * (1 - after) * k);
    blend(p, wide, Math.max(0.6 * yell, burst) * k);
    p.gazeX = lerp(p.gazeX, 0.7, ride * (1 - after) * k);
    p.gazeY = lerp(p.gazeY, -0.15, ride * (1 - after) * k);
    p.rot += (6 + 1.5 * Math.sin(e / 140)) * ride * (1 - after) * k;
    p.stretch += 0.06 * yell * k - 0.12 * burst * k;
    // The rocks crashing round it: it flinches a little and does not slow.
    p.x += 0.7 * jitter(e, 7) * hit * k;
    blend(p, squeeze, 0.25 * hit * k);
    p.blush *= 1 - ride * k;
    // Down on its own feet in the dust: squinting, coughing.
    blend(p, halfLid, after * k);
    blend(p, squeeze, 0.5 * bell(q, 0.95, 0.96, 0.975, 0.99) * k);
    p.y += 1.5 * bell(q, 0.95, 0.96, 0.975, 0.99) * k;
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const ride = caRide(q);
    const stride = Math.floor(e / GALLOP_MS) % 3;
    const scene = smoothstep(0, 0.03, q) * (1 - smoothstep(CA_DOWN + 0.01, 0.99, q));

    // The shots: low and close on its face; wide on the cavalry and the flares; widest for
    // the giant and the rocks; close as it bursts out of the dust; level for the end.
    // Slow pulls between the first three; a hard cut behind the flash as it bursts out.
    if (q < CA_BURST) {
      const out = smoothstep(CA_YELL + 0.03, CA_WIDE + 0.04, q);
      const far = smoothstep(0.29, 0.35, q);
      kit.camera(1.2 * Math.pow(0.6 / 1.2, out) * Math.pow(0.45 / 0.6, far), lerp(lerp(14, -52, out), 24, far), 0, lerp(lerp(-4, 0, out), -2, far));
    } else kit.camera(lerp(1.15, 1, smoothstep(CA_SETTLE, CA_SETTLE + 0.06, q)), lerp(12, 0, smoothstep(CA_SETTLE, CA_SETTLE + 0.06, q)), 0, lerp(-3, 0, smoothstep(CA_SETTLE, CA_SETTLE + 0.06, q)));

    // ── its horse, its cloak, its blade ──
    if (ride > 0.01) {
      kit.back(HORSE_FRAMES[stride] ?? 'p36HorseA', 0, 26, 0, 1, ride);
      kit.front('p36Seat', 0, 26, 0, 1, ride);
    }
    const flap = Math.floor(e / 110) % 2 === 0;
    kit.back(flap ? 'p36CloakA' : 'p36CloakB', -2, -8, -4 * Math.sin(e / 300), 1, scene);
    // One hand only, blade thrust high; flung forward at each yell.
    const raise = smoothstep(0.02, CA_YELL - 0.01, q);
    const thrust = Math.max(bell(q, CA_YELL - 0.01, CA_YELL, CA_YELL + 0.06, CA_YELL + 0.09), bell(q, CA_BURST - 0.004, CA_BURST + 0.004, CA_BURST + 0.07, CA_BURST + 0.1));
    const lower = smoothstep(CA_DOWN - 0.01, CA_DOWN + 0.03, q);
    const hx = lerp(lerp(22, 24, raise), 30, thrust) - 6 * lower;
    const hy = lerp(lerp(4, -30, raise), -34, thrust) + 40 * lower + 1.2 * Math.sin(e / 95);
    const blade = lerp(lerp(-10, -68, raise), -40, thrust) + 50 * lower;
    if (scene > 0.01) {
      kit.put('gearBlade', hx, hy, blade, 1.35, scene * (1 - smoothstep(0.96, 0.99, q)));
      kit.hand(hx, hy);
    }
    if (kit.once('yell', CA_YELL)) {
      kit.shout('進め!', 42, -44, -8, 'paper', 2.2, 1_300);
      kit.jolt(2);
    }

    // ── the ground rushing past, the dust behind ──
    if (scene > 0.3 && kit.every(70, 'tufts')) {
      kit.spawn({ kind: 'p36Tuft', life: 1_100, x: wx + 260 + 60 * kit.random(), y: wy + 26, vx: -520, scale0: 0.5 + 0.5 * kit.random(), scale1: 0.6 });
      if (kit.random() < 0.5) kit.spawn({ kind: 'p08WindLine', life: 300, x: wx + 120 + 140 * kit.random(), y: wy + 24 - 8 * kit.random(), vx: -700, scale0: 0.8, scale1: 1.1 });
    }
    if (scene > 0.3 && kit.every(130, 'kick')) {
      kit.spawn({ kind: 'p36Plume', life: 1_000, x: -56, y: 24, vx: -200, vy: -10, drag: 1.2, scale0: 0.2, scale1: 0.6 });
    }
    if (q > CA_WIDE - 0.02) {
      const roll = 1 + 0.04 * Math.sin(e / 300);
      kit.back('p36DustBank', wx - 150, wy + 26, 0, 1.4 * roll, scene);
      kit.back('p36DustBank', wx - 260, wy + 20, 0, 1.6, 0.8 * scene, -1);
    }

    // ── the cavalry behind it ──
    if (q > 0.1) {
      // They stay solid; they are gone only once the last of the dust hides them.
      const there = smoothstep(0.1, 0.14, q) * (1 - smoothstep(0.93, 0.942, q));
      for (let i = 0; i < RIDER_X.length && there > 0.01; i++) {
        const s = RIDER_S[i] ?? 0.5;
        const f = Math.floor((e + (RIDER_PHASE[i] ?? 0)) / GALLOP_MS) % 3;
        const x = wx + (RIDER_X[i] ?? 0) + 3 * Math.sin(e / 700 + i);
        const saddle = wy + 26 - (SADDLE_UP - (STRIDE_LIFT[f] ?? 0)) * s;
        kit.front(HORSE_FRAMES[f] ?? 'p36HorseA', x, saddle, 0, s, there);
        kit.front(f === 1 ? 'p36CloakA' : 'p36CloakB', x - 1, saddle - 34 * s, 0, s, there);
        kit.front('buddy', x, saddle - 26 * s, 6, s, there);
        kit.front('p36Seat', x, saddle, 0, s, there);
      }
    }

    // ── the green flares ──
    for (let i = 0; i < FLARE_Q.length; i++) {
      const at = FLARE_Q[i] ?? 0;
      const t = (q - at) / FLARE_FLY;
      if (t < 0 || t > 1.05) continue;
      const by = FLARE_BY[i] ?? 0;
      const sx = (RIDER_X[by] ?? 0) + 8;
      const sy = 26 - (SADDLE_UP + 40) * (RIDER_S[by] ?? 0.5);
      arcAt(easeOut(t), sx, sy, sx + 150 + 30 * i, -250 - 20 * (i % 2), 30, ARC);
      kit.front('p36Flare', wx + ARC.x, wy + ARC.y, 0, 1 + 0.15 * Math.sin(e / 40), 1 - smoothstep(0.85, 1.05, t));
      if (kit.every(40, FLARE_IDS[i])) {
        kit.spawn({ kind: 'p36SmokeGreen', life: 2_800, x: wx + ARC.x, y: wy + ARC.y, vx: -70, vy: -4, drag: 0.4, scale0: 0.7, scale1: 2.6 });
      }
      if (kit.once(FLARE_POP[i] ?? 'pop', at)) {
        kit.spawn({ kind: 'p36Flare', life: 260, x: wx + sx, y: wy + sy, scale0: 0.6, scale1: 1.4 });
        if (i === 0) kit.shout('パンッ', wx + sx + 10, wy + sy - 40, -10, 'fxGreen', 1.3, 800);
      }
    }

    // ── the giant ahead, throwing ──
    if (q > 0.2) {
      const there = smoothstep(0.2, 0.3, q) * (1 - smoothstep(0.74, 0.77, q)) * scene;
      const up = (q >= CA_WIND1 && q < CA_THROW1) || (q >= CA_WIND2 && q < CA_THROW2);
      const heave = bell(q, CA_THROW1 - 0.005, CA_THROW1, CA_THROW1 + 0.02, CA_THROW1 + 0.05) + bell(q, CA_THROW2 - 0.005, CA_THROW2, CA_THROW2 + 0.02, CA_THROW2 + 0.05);
      const wind = bell(q, CA_WIND1, CA_THROW1 - 0.02, CA_THROW1 - 0.005, CA_THROW1) + bell(q, CA_WIND2, CA_THROW2 - 0.02, CA_THROW2 - 0.005, CA_THROW2);
      kit.back(up ? 'p36ThrowerUp' : 'p36ThrowerThrow', wx + THROWER_X, wy + 26, 6 * wind - 8 * heave, THROWER_S, there);
    }
    if (kit.once('throw1', CA_THROW1)) kit.shout('ブンッ', wx + THROWER_X - 90, wy - 300, 8, 'paper', 2.4, 900);

    // ── the rocks ──
    for (let i = 0; i < ROCK_GO.length; i++) {
      const go = ROCK_GO[i] ?? 0;
      const land = ROCK_LAND[i] ?? 1;
      const size = ROCK_S[i] ?? 1;
      const x = ROCK_X[i] ?? 0;
      if (q >= go && q < land) {
        const t = (q - go) / (land - go);
        arcAt(t, HAND_FROM.x, HAND_FROM.y, x, 26 - 4 * size, 150, ARC);
        kit.front('p36Rock', wx + ARC.x, wy + ARC.y, t * 540 * (i % 2 ? 1 : -1), size * lerp(0.7, 1, t));
      }
      if (kit.once(ROCK_IDS[i] ?? 'rock', land)) {
        kit.jolt(size > 1.7 ? 5 : 3);
        kit.spawn({ kind: 'p36Plume', life: 1_500, x: wx + x, y: wy + 24, vx: -150, vy: -30, drag: 1.2, scale0: 0.8 * size, scale1: 1.9 * size });
        for (let j = 0; j < 4; j++) {
          kit.spawn({ kind: 'pebble', life: 1_600, x: wx + x, y: wy + 20, vx: -200 + 160 * kit.random(), vy: -120 - 120 * kit.random(), gravity: 600, floor: wy + 26, bounce: 0.35, spin: 400 * kit.flip(), scale0: 1 + size * 0.6 * kit.random(), scale1: 1 });
        }
        if (size > 2.3) kit.shout('ドゴォッ', wx + x - 10, wy - 50 * size, -6, 'paper', 1.8, 800);
      }
    }
    // The second volley's dust thickens until it swallows everything.
    const engulf = bell(q, CA_ENGULF - 0.02, CA_ENGULF + 0.05, CA_BURST - 0.006, CA_BURST + 0.01);
    if (engulf > 0.01) {
      kit.front('p36DustBank', wx + lerp(-200, 20, smoothstep(CA_ENGULF - 0.02, CA_ENGULF + 0.05, q)), wy + 30, 0, 2.6, engulf);
      kit.front('veilDark', wx, wy - 40, 0, 1.1, 0.25 * engulf);
    }
    if (q > CA_ENGULF - 0.01 && q < CA_BURST && kit.every(90, 'thick')) {
      kit.spawn({ kind: 'p36Plume', life: 1_400, x: wx - 120 + 220 * kit.random(), y: wy + 10 - 60 * kit.random(), vx: -90, vy: -14, drag: 0.8, scale0: 1.2, scale1: 2.4 });
    }

    // ── bursting out of the dust ──
    if (kit.once('burst', CA_BURST)) {
      kit.cut();
      kit.jolt(6);
      kit.shout('進め!', 40, -52, -10, 'paper', 2.8, 1_500);
      for (let i = 0; i < 7; i++) {
        kit.spawn({ kind: 'p36Plume', life: 1_100, x: -58, y: -6 + 14 * (i - 3), vx: -140 - 120 * kit.random(), vy: 50 * (i - 3), drag: 2.6, scale0: 0.9, scale1: 2 });
      }
    }
    kit.flash(bell(q, CA_BURST, CA_BURST + 0.002, CA_BURST + 0.006, CA_BURST + 0.01));
    if (q > CA_BURST && q < CA_BURST + 0.03) {
      for (let i = 1; i <= 2; i++) kit.front('buddy', -14 * i, 0, 6, 1, 0.3 - 0.1 * i, 1.2);
    }
    // The dust rolls over it, and leaves it standing.
    const over = bell(q, CA_SETTLE, CA_DOWN, CA_DOWN + 0.02, 0.975);
    if (over > 0.01) kit.front('p36DustBank', wx + lerp(-180, 120, smoothstep(CA_SETTLE, 0.975, q)), wy + 30, 0, 1.8, 0.55 * over);
    if (kit.once('cough', 0.955)) {
      kit.spawn({ kind: 'smokePuff', life: 700, x: 8, y: 12, vx: 26, vy: -10, drag: 1.5, scale0: 0.3, scale1: 0.8 });
      kit.letter('ケホッ', 30, -20, 8);
    }

    const shouting = Math.max(bell(q, CA_YELL - 0.01, CA_YELL, CA_YELL + 0.05, CA_YELL + 0.07), bell(q, CA_BURST, CA_BURST + 0.006, CA_BURST + 0.06, CA_BURST + 0.08));
    const cough = bell(q, 0.95, 0.958, 0.97, 0.985);
    return { mouth: shouting > 0.05 ? [0.95 * shouting, 0.1] : cough > 0.05 ? [0.35 * cough, 0] : ride > 0.5 ? [0.12, 0] : null, head: null };
  },
};


// ── the endless march ────────────────────────────────────────────────────────

const EM_MS = 8_500;
/** The beats, in q. */
const EM_RISE = 0.07;
const EM_TOP = 0.215;
const EM_CRUMBLE = 0.25;
const EM_OPEN = 0.38;
const EM_DESCEND = 0.62;
const EM_LOW = 0.76;
const EM_TEAR = 0.8;
const EM_SHUT = 0.9;
/** The close framing at either end, and the wide one up on the giant. */
const EM_CLOSE = 1.25;
const EM_WIDE = 0.34;
const EM_WIDE_END = 0.38;
/** One slow, heavy step every so often: the whole march keeps time with it. */
const STEP_MS = 1_150;
/** The giant it stands on: its size, and where its feet are as it walks. */
const NEAR_S = 1.25;
const NEAR_X0 = -70;
/** Where its crown is, over its feet, in the giant's own drawing. */
const CROWN = { x: 10, y: -302 };
/** How far a giant's body rises between steps. */
const emBob = (e: number): number => 5 * Math.sin((Math.PI * (e % STEP_MS)) / STEP_MS);
/** The giant walks slowly on through the march; once it has set it down, it strides on past and away. */
const nearX = (q: number): number => NEAR_X0 + 34 * smoothstep(EM_TOP, EM_DESCEND, q) + 180 * smoothstep(EM_LOW - 0.02, 0.97, q);
/**
 * How far up onto the giant's crown it is: up (height) and over (sideways). The
 * height trails the camera's pull back on the way up and leads its push in on the
 * way down, so it stays inside the frame the whole way.
 */
const emUp = (q: number): number => smoothstep(EM_RISE + 0.02, EM_TOP, q) * (1 - smoothstep(EM_DESCEND, EM_LOW - 0.025, q));
const emOver = (q: number): number => smoothstep(EM_RISE, EM_TOP - 0.02, q) * (1 - smoothstep(EM_DESCEND + 0.01, EM_LOW - 0.01, q));
/** How much of the far world (walls, rows, the other giants) shows: only up there. */
const emFar = (q: number): number => smoothstep(EM_RISE + 0.03, EM_TOP, q) * (1 - smoothstep(EM_DESCEND, EM_LOW - 0.02, q));
/** The other giants: x, size, how strong through the haze, their stride's phase. */
const MID_X = [170, 330] as const;
const MID_S = [0.78, 0.6] as const;
const MID_A = [0.9, 0.78] as const;
const MID_PHASE = [400, 760] as const;
const CHUNK_X = [-150, -60, 40, 150, 230] as const;
const CHUNK_IDS = ['chunk0', 'chunk1', 'chunk2', 'chunk3', 'chunk4'] as const;

/**
 * The endless march. Close on it, standing in drifting steam before a
 * colossal skinless giant's feet, the ground shuddering in a slow rhythm; its
 * eyes blank and set. The steam bears it up the giant's front as the picture
 * pulls back and back, until it stands tiny on the crown, under a vast amber sky. On the horizon the
 * great walls shudder, crack and fall away, and rows of colossal giants step
 * out of them, big ones in front, smaller and fainter behind, steam pouring
 * off them, eyes glinting. They march, every slow step shaking the picture,
 * a great bank of steam and dust rising behind them. The steam sets it back
 * down as the picture pushes in; close on its face, the giant it rode strides
 * on past behind it, a single tear runs down, and its eyes close.
 */
const endlessGiantsMarch: SuperpowerDef = {
  title: 'Endless Giants March',
  costume: { body: 'fieldJacket' },
  ms: EM_MS,
  pose(p, { q, e, k }) {
    const up = emUp(q);
    const over = emOver(q);
    p.x += (nearX(q) + CROWN.x * NEAR_S) * over * k;
    p.y += (CROWN.y * NEAR_S - emBob(e)) * up * k;
    // Borne up on the steam, and set back down: drawn out a little while it moves.
    const moving = bell(q, EM_RISE + 0.02, EM_RISE + 0.06, EM_TOP - 0.04, EM_TOP) + bell(q, EM_DESCEND, EM_DESCEND + 0.03, EM_LOW - 0.06, EM_LOW - 0.025);
    p.stretch += 0.08 * moving * k;
    const set = smoothstep(0.02, 0.08, q) * (1 - smoothstep(EM_SHUT, EM_SHUT + 0.04, q));
    // Blank and resolute: lids level and low, no feeling showing, looking out at the march.
    blend(p, halfLid, set * k);
    p.lid = lerp(p.lid, 0.5, set * k);
    p.slant = lerp(p.slant, -4, set * k);
    p.open = lerp(p.open, 0.9, set * k);
    p.gazeX = lerp(p.gazeX, lerp(0.75, 0.35, smoothstep(EM_DESCEND, EM_LOW, q)), set * k);
    p.gazeY = lerp(p.gazeY, 0.25 * up, set * k);
    p.blush *= 1 - set * k;
    // Each step comes up through its feet.
    const thud = 1 - Math.min(1, (e % STEP_MS) / 160);
    p.stretch -= 0.04 * thud * set * k;
    // The tear: the inner ends lift a little; then the eyes close.
    const tear = bell(q, EM_TEAR - 0.02, EM_TEAR + 0.03, 0.97, 0.99);
    p.slant = lerp(p.slant, 8, 0.6 * tear * k);
    blend(p, asleep, bell(q, EM_SHUT, EM_SHUT + 0.04, 0.975, 0.995) * k);
  },
  stage(kit) {
    const { q, e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const t = (q * EM_MS) / 1000;
    const scene = smoothstep(0, 0.04, q) * (1 - smoothstep(0.95, 0.99, q));
    const stride = Math.floor(e / STEP_MS) % 2 === 0;
    const bob = emBob(e);
    const far = emFar(q);
    const aloft = emUp(q) > 0.5;

    // The shots: close on its face; a long pull back as the steam bears it up onto the
    // giant's crown, until the picture is enormous; a very slow push in through the
    // march; a long push back in as it is set down; close for the tear.
    const rise = smoothstep(EM_RISE, EM_TOP, q);
    const fall = smoothstep(EM_DESCEND, EM_LOW, q);
    if (q < EM_DESCEND) {
      const wide = lerp(EM_WIDE, EM_WIDE_END, smoothstep(EM_TOP, EM_DESCEND, q));
      kit.camera(EM_CLOSE * Math.pow(wide / EM_CLOSE, rise), 25 * rise, 0, -2 * rise);
    } else kit.camera(EM_WIDE_END * Math.pow(EM_CLOSE / EM_WIDE_END, fall) * lerp(1, 1.12, smoothstep(EM_LOW, 0.97, q)), 25 * (1 - fall), 0, -2 * (1 - fall));
    // The ground shudders with every step.
    if (kit.every(STEP_MS, 'step') && scene > 0.3) {
      kit.jolt(aloft ? 3 : 2.2);
      kit.spawn({ kind: far > 0.5 ? 'p36Plume' : 'p36Steam', life: 1_600, x: wx + nearX(q) + 60 * NEAR_S, y: wy + 24, vx: 30, vy: -10, drag: 1, scale0: far > 0.5 ? 2 : 1, scale1: far > 0.5 ? 4.4 : 2 });
      if (far > 0.5) kit.spawn({ kind: 'p36Plume', life: 1_600, x: wx + (MID_X[0] ?? 0) + 30 * t, y: wy + 24, vx: 20, vy: -10, drag: 1, scale0: 1, scale1: 2.4 });
      if (!aloft) kit.spawn({ kind: 'p36Steam', life: 1_000, x: -24 + 48 * kit.random(), y: 22, vx: 30 * kit.flip(), vy: -8, drag: 1.5, scale0: 0.3, scale1: 0.6 });
    }
    kit.shake(0.5 * scene);

    // ── the world ──
    const crumble = smoothstep(EM_CRUMBLE, EM_OPEN, q);
    const out = smoothstep(EM_CRUMBLE + 0.03, EM_OPEN + 0.04, q) * far;
    kit.back('p36Sky', wx + 70, wy + 26, 0, 1, scene);
    if (far > 0.01) {
      // The walls on the horizon, shuddering, then broken open.
      const quake = 1.2 * jitter(e, 3) * bell(q, EM_CRUMBLE - 0.02, EM_CRUMBLE, EM_OPEN, EM_OPEN + 0.02);
      if (crumble < 0.99) kit.back('p36Wall', wx + 110 + quake, wy + 26, 0, 1.7, (1 - crumble) * far);
      if (crumble > 0.01) kit.back('p36WallBroken', wx + 110 + quake, wy + 26, 0, 1.7, crumble * far);
    }
    if (out > 0.01) {
      // The steam and dust of the march, rising higher and higher behind it.
      kit.back('p36SteamBank', wx + 120 + 6 * t, wy + 26, 0, lerp(0.9, 1.7, smoothstep(EM_CRUMBLE, EM_DESCEND, q)), out);
      // Far rows: small and faint, then a nearer row, all keeping step.
      kit.back(stride ? 'p36GiantRowA' : 'p36GiantRowB', wx + 150 + 3 * t, wy + 26 - 0.3 * bob, 0, 0.8, 0.45 * out);
      kit.back(stride ? 'p36GiantRowB' : 'p36GiantRowA', wx + 90 + 6 * t, wy + 26 - 0.6 * bob, 0, 1.35, 0.75 * out);
    }
    kit.back('p36Haze', wx + 110, wy + 10, 0, 9, (0.3 + 0.6 * far) * scene);
    if (out > 0.01) {
      kit.back('veilDark', wx + 90, wy - 40, 0, 2.2, 0.25 * out);
      // Two big ones in front of the rows.
      for (let i = 0; i < MID_X.length; i++) {
        const s = MID_S[i] ?? 0.5;
        const ph = Math.floor((e + (MID_PHASE[i] ?? 0)) / STEP_MS) % 2 === 0;
        kit.back(ph ? 'p36ColossusA' : 'p36ColossusB', wx + (MID_X[i] ?? 0) + 9 * t, wy + 26 - 20 * (1 - out) - s * bob, 0, s, (MID_A[i] ?? 1) * out);
      }
    }
    // Close at the end: a shadow behind it as the giant strides on past.
    const shadow = 0.55 * smoothstep(EM_DESCEND + 0.06, EM_LOW, q) * scene;
    if (shadow > 0.01) kit.back('veilDark', 0, -20, 0, 0.9, shadow);
    // The one it rides: the same giant all the way, from first to last.
    kit.back(stride ? 'p36ColossusA' : 'p36ColossusB', wx + nearX(q), wy + 26 - bob, 0, NEAR_S, scene);
    // Steam bearing it up and setting it down: a light veil behind it, puffs rising under it.
    const lift = bell(q, EM_RISE - 0.01, EM_RISE + 0.04, EM_TOP - 0.04, EM_TOP + 0.01) + bell(q, EM_DESCEND - 0.01, EM_DESCEND + 0.04, EM_LOW - 0.05, EM_LOW);
    if (lift > 0.01) {
      kit.back('veilWhite', 0, -10, 0, 1.4, 0.3 * lift);
      if (kit.every(90, 'carry')) {
        kit.spawn({ kind: 'p36Steam', life: 1_400, x: -18 + 36 * kit.random(), y: 26 + 10 * kit.random(), vx: -20 + 40 * kit.random(), vy: -70, drag: 0.8, scale0: 0.6, scale1: 1.6 });
      }
    }
    // The walls coming apart: chunks falling, dust bursting out along the top.
    for (let i = 0; i < CHUNK_X.length; i++) {
      if (kit.once(CHUNK_IDS[i] ?? 'chunk', EM_CRUMBLE + 0.02 * i)) {
        const x = wx + 110 + 1.7 * (CHUNK_X[i] ?? 0);
        kit.spawn({ kind: 'p36Plume', life: 1_800, x, y: wy + 26 - 96, vx: 10 * kit.flip(), vy: -20, drag: 0.8, scale0: 2, scale1: 4.4 });
        for (let j = 0; j < 4; j++) {
          kit.spawn({ kind: 'p36Rock', life: 2_400, x: x - 20 + 40 * kit.random(), y: wy + 26 - 100, vx: -80 + 160 * kit.random(), vy: -60 * kit.random(), gravity: 420, floor: wy + 26, bounce: 0.3, spin: 200 * kit.flip(), scale0: 0.4 + 0.4 * kit.random(), scale1: 0.4 });
        }
        kit.jolt(3);
      }
    }
    if (kit.once('rumble', EM_CRUMBLE + 0.01)) kit.shout('ゴゴゴゴ', wx + 200, wy - 300, -8, 'fxRed', 4.4, 2_400);
    // Steam pouring off the giant under it and the big ones.
    if (far > 0.3 && kit.every(150, 'steam')) {
      kit.spawn({ kind: 'p36Steam', life: 2_600, x: wx + nearX(q) - 40 + 60 * kit.random(), y: wy + 26 - 300 * NEAR_S * (0.55 + 0.3 * kit.random()), vx: -40 - 30 * kit.random(), vy: -40, drag: 0.4, scale0: 1.2, scale1: 3.4 });
      if (out > 0.3) {
        const i = kit.random() < 0.5 ? 0 : 1;
        const s = MID_S[i] ?? 0.5;
        kit.spawn({ kind: 'p36Steam', life: 2_000, x: wx + (MID_X[i] ?? 0) + 9 * t, y: wy + 26 - 230 * s, vx: -20, vy: -30, drag: 0.4, scale0: 1, scale1: 2.6 });
      }
    }
    if (kit.once('thud', EM_OPEN + 0.08)) kit.shout('ズゥン', wx + nearX(q) + 130, wy - 60, 6, 'paper', 3.4, 1_000);
    // Close on it: steam drifting past along the ground.
    if (far < 0.5 && kit.every(130, 'drift')) {
      kit.spawn({ kind: 'p36Steam', life: 1_800, x: -110 + 30 * kit.random(), y: 22 - 14 * kit.random(), vx: 70 + 30 * kit.random(), vy: -4, drag: 0.2, scale0: 0.5, scale1: 1.1 });
    }

    // The single tear: from the eye, slowly down the cheek.
    const tearT = smoothstep(EM_TEAR, 0.93, q);
    if (q > EM_TEAR && q < 0.985) {
      const eye = body.eyes[1];
      const fade = 1 - smoothstep(0.95, 0.985, q);
      kit.front('p36Tear', eye.x + 2, eye.y + 9 + 13 * tearT, 0, 1.4, fade * smoothstep(EM_TEAR, EM_TEAR + 0.01, q));
    }

    return { mouth: q > 0.04 && q < 0.97 ? [0.02, 0] : null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { redScarfWrap, commanderChargeAdvance, endlessGiantsMarch };
