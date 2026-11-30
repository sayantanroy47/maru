/**
 * Superpowers. Each entry is a `SuperpowerDef` (see ../superpower-kit.ts);
 * golden-transformation.ts is the worked example. Names are generic: no show, character or
 * technique names anywhere in this file.
 *
 * Two moves from a cyborg thriller (a cloak that turns it to glass as it
 * drops off a roof, and a green wireframe scan with cables in its neck), one
 * from a space western's last scene (a finger gun and a star going out), two
 * from a country summer with a big grey forest friend (an umbrella in the
 * rain, a dance that grows a tree) and one from an old forest full of small
 * white spirits with rattling heads.
 *
 * The beats are written in milliseconds of `e`, so the quick ones keep their
 * real speed. The drawings are in ../sprites/superpowers/cyborgs-and-forest-spirits.ts.
 */
import { asleep, blend, halfLid, happy, round, sad, squeeze, wide } from '../expressions';
import { bell } from '../pastime-kit';
import { clamp, lerp, smoothstep } from '../spring';
import type { SuperpowerDef } from '../superpower-kit';

const GROUND = 26;

/** Eased with a little overshoot, for things that burst up and settle. */
const popOut = (t: number): number => {
  const u = clamp(t, 0, 1) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};
/** 0..1 between two times in milliseconds, unshaped. */
const span = (e: number, from: number, to: number): number => clamp((e - from) / (to - from), 0, 1);
/** A short, sharp jitter for a rattle or a jolt: flips sign every `ms`. */
const clack = (e: number, ms: number): number => (Math.floor(e / ms) % 2 === 0 ? 1 : -1);

// ── the cloak and the fall ───────────────────────────────────────────────────

/** The roof's edge, just to its right: beyond it there is nothing but the glow of the city far below. */
const EDGE = 34;
/**
 * The same tower seen from across the street, for the fall: where its roof's
 * corner is along the ground, how big it is drawn, and how high its roof is.
 */
const TOWER_X = 40;
const TOWER_S = 1.3;
const ROOF_Y = GROUND - 150 * TOWER_S;
/** The beats, in ms. */
const SHIMMER = 1_700;
const SPREAD = 3_000;
const OVER = 3_650;
const LOST = 4_950;
const SLAP = 5_450;
const HAUL = 6_000;
const BACK = 6_400;
const HOME = 6_700;
const GC_MS = 7_600;
/** Where the copy of it that falls, and later climbs, is, in the world: scratch, rewritten every frame. */
const FALLER = { x: 0, y: 0, rot: 0 };

/**
 * Seen from across the street, a copy of it does the falling and the
 * climbing: tipped back off the roof's corner, dropping slowly down past the
 * tower's face towards the lights, thinning out long before the street; later
 * jumping up out of nowhere to grab the edge, dangling, and hauling itself
 * back onto the roof.
 */
function fallerAt(e: number): void {
  if (e < SLAP - 260) {
    const t = Math.max(0, e - OVER) / 1_000;
    FALLER.x = TOWER_X - 12 + 40 * t;
    FALLER.y = ROOF_Y - 26 + 15 * t + 104 * t * t;
    FALLER.rot = 26 + 96 * t;
    return;
  }
  // Up from below to grab the edge, then dangling under it.
  const dangle = bell(e, SLAP, SLAP + 100, HAUL - 150, HAUL);
  const leap = smoothstep(SLAP - 260, SLAP, e);
  const hangX = TOWER_X + 8 + 3 * Math.sin((e - SLAP) / 130) * dangle;
  // Hauled up over the edge onto the roof.
  const haul = smoothstep(HAUL, HAUL + 330, e);
  FALLER.x = lerp(hangX, TOWER_X - 16, haul);
  FALLER.y = lerp(lerp(ROOF_Y + 110, ROOF_Y + 30, leap), ROOF_Y - 24, haul) - 10 * Math.sin(Math.PI * haul);
  FALLER.rot = 8 * Math.sin((e - SLAP) / 160) * dangle - 14 * bell(e, HAUL, HAUL + 150, HAUL + 250, HAUL + 400);
}

/**
 * The cloak and the fall. Night, the roof of a tower high over a glowing city.
 * It stands at the very edge, calm and half-lidded, looking down at the lights
 * far below. A hum: a shimmer runs over it, and it turns to glass in rippling
 * bands until only a bent outline is left and the city shows through it. It
 * spreads its arms and tips back off the edge. From across the street: the
 * outline drops, slowly, down the tower's face, thinning into the lights until
 * it is gone. A beat on the empty tower. Then it jumps up out of nowhere, the
 * cloak failing as it grabs the edge, dangles, kicking, and hauls itself back
 * over. Back on the roof it hops to its place, as cool as before, a little
 * pink, a bead of sweat.
 */
const glassCloakFade: SuperpowerDef = {
  title: 'Glass Cloak Fade',
  ms: GC_MS,
  pose(p, { e, k }) {
    const look = bell(e, 0, 400, OVER - 250, OVER);
    const tip = bell(e, SPREAD, OVER - 100, OVER + 200, OVER + 300);
    const cool = smoothstep(HOME, HOME + 250, e);
    // At the edge: calm, half-lidded, looking down at the city.
    blend(p, halfLid, look * k);
    p.gazeX = lerp(p.gazeX, 0.55, look * k);
    p.gazeY = lerp(p.gazeY, 0.6, look * k);
    // Tipping back off the edge: eyes to the sky, still calm.
    p.stretch += 0.05 * tip * k;
    p.rot += 26 * tip * k;
    p.x += 8 * tip * k;
    p.gazeY = lerp(p.gazeY, -0.8, tip * k);
    p.gazeX = lerp(p.gazeX, -0.3, tip * k);
    // Back over the edge and a hop to its place from a crouch, then a landing squash.
    if (e >= BACK) {
      const hop = smoothstep(BACK + 80, HOME, e);
      p.x += lerp(EDGE - 8, 0, hop) * k;
      p.y -= 9 * Math.sin(Math.PI * hop) * k;
      p.stretch -= 0.1 * (1 - smoothstep(BACK, BACK + 120, e)) * k;
      p.rot -= 10 * (1 - hop) * k;
    }
    p.stretch -= 0.14 * bell(e, HOME, HOME + 30, HOME + 110, HOME + 260) * k;
    // As if nothing happened: cool.
    blend(p, halfLid, cool * k);
    p.gazeX = lerp(p.gazeX, 0.6, cool * k);
    p.gazeY = lerp(p.gazeY, 0.35, cool * k);
    p.rot -= 3 * cool * k;
    p.blush += 0.6 * cool * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const scene = bell(e, 0, 350, 6_950, 7_350);
    const wx = -body.x;
    const wy = -body.y;
    fallerAt(e);
    // On the roof, or across the street looking at the tower for the fall and the climb.
    const street = e >= OVER && e < BACK;

    // The shots: wide on the edge; a slow push in on its face as it turns to
    // glass; medium as it tips; a cut across the street, wide on the whole
    // tower for the fall and the climb; a cut back to the roof.
    if (e < OVER) {
      const push = smoothstep(1_500, 2_500, e);
      const pull = smoothstep(3_000, 3_500, e);
      kit.camera(lerp(lerp(0.62, 1.3, push), 0.84, pull), lerp(lerp(30, 4, push), 22, pull), 0, 3 * pull);
    } else if (street) kit.camera(lerp(0.52, 0.6, smoothstep(SLAP - 700, SLAP, e)), 46, 0, -3 * (1 - smoothstep(LOST, SLAP, e)));
    else kit.camera(lerp(0.86, 0.92, smoothstep(HOME, HOME + 500, e)), lerp(16, 6, smoothstep(HOME, HOME + 500, e)));
    if (kit.once('streetCut', OVER / GC_MS)) kit.cut();
    if (kit.once('roofCut', BACK / GC_MS)) kit.cut();

    // Night and the far city, standing beyond everything.
    kit.back('veilDark', 40 + wx, -70 + wy, 0, 2.6, 0.95 * scene);
    // Far off and low from the roof; tall from the street.
    kit.back('p20CityFar', wx, GROUND + wy, 0, street ? 1 : 0.5, street ? scene : 0.8 * scene);
    if (street) {
      // The lit city round the tower's foot, and the tower itself.
      kit.back('p20CityLow', TOWER_X + 16 + wx, GROUND + wy, 0, 0.8, scene);
      kit.back('p20Tower', TOWER_X + wx, ROOF_Y + wy, 0, TOWER_S, scene);
      if (kit.every(260)) {
        kit.spawn({ kind: 'glint', life: 700, x: TOWER_X + 20 + 200 * kit.random() + wx, y: GROUND - 14 - 120 * kit.random() + wy, scale0: 0.3, scale1: 0.8, spin: 90 });
      }
    } else {
      // The roof it stands on, and the glow of the city coming up past the edge.
      kit.back('p20RoofLip', EDGE + wx, GROUND + wy, 0, 1, scene);
      kit.back('p20EdgeGlow', EDGE + wx, GROUND + wy, 0, 1, scene * (0.85 + 0.15 * Math.sin(e / 600)));
      if (scene > 0.5 && e < 6_700 && kit.every(320)) {
        kit.spawn({ kind: 'glint', life: 700, x: EDGE + 10 + 140 * kit.random() + wx, y: GROUND - 10 - 70 * kit.random() + wy, scale0: 0.2, scale1: 0.5, spin: 90 });
      }
    }

    // The cloak: bands of glass rippling over it, then all but gone.
    const glass = smoothstep(SHIMMER + 150, SPREAD - 100, e);
    const patchy = 0.18 * Math.sin(e / 50) * Math.sin(e / 130) * bell(e, SHIMMER, SHIMMER + 300, SPREAD - 300, SPREAD);
    const there = clamp(lerp(1, 0.17, glass) + patchy, 0, 1);
    kit.fade(e < OVER ? there : street ? 0 : 1);
    if (e < OVER) kit.tint('fxCyan', 0.25 * glass);
    if (kit.once('hum', (SHIMMER + 80) / GC_MS)) kit.shout('ヴゥン…', -44, -34, -8, 'fxCyan', 0.95, 1_200);

    // Across the street, a copy of it does the falling, and later the climbing.
    const dropping = e >= OVER && e < LOST;
    const fall = clamp((e - OVER) / (LOST - OVER), 0, 1);
    const fx = FALLER.x + wx;
    const fy = FALLER.y + wy;
    if (dropping) kit.front('buddy', fx, fy, FALLER.rot, 1, 0.22 * (1 - fall));
    const climbing = e >= SLAP - 260 && e < BACK;
    const reveal = smoothstep(SLAP - 260, SLAP - 40, e);
    if (climbing) kit.front(e < HAUL + 300 ? 'buddyShut' : 'buddy', fx, fy, FALLER.rot, 1, reveal);

    // The shimmer: the bent outline and the bands sliding down it, dropping with it.
    const edge = glass * (e < OVER ? 1 : dropping ? 1 - fall * fall * fall : 0);
    const ox = e < OVER ? 0 : fx;
    const oy = e < OVER ? 0 : fy;
    const orot = e < OVER ? 0 : FALLER.rot;
    if (edge > 0.01) {
      kit.front('p20CloakEdge', ox, oy, orot, 1, edge * (0.8 + 0.2 * Math.sin(e / 45)));
      const wave = bell(e, SHIMMER, SHIMMER + 250, LOST - 400, LOST);
      for (let i = 0; i < 2; i++) {
        const t = ((e / 700 + i / 2) % 1) * 2 - 1;
        const sx = 0.15 + 0.85 * Math.sqrt(Math.max(0, 1 - t * t));
        kit.front('p20Ripple', ox + Math.sin(e / 90 + i) * 1.5, oy + 24 * t, orot, 0.85, 0.7 * wave * (1 - Math.abs(t) * 0.6), sx);
      }
    }
    // The cloak failing as it jumps up and grabs: the outline flickers off it.
    const failing = climbing ? (1 - reveal) * smoothstep(SLAP - 260, SLAP - 200, e) : 0;
    if (failing > 0.01) kit.front('p20CloakEdge', fx, fy, FALLER.rot, 1, failing * (Math.floor(e / 40) % 2 === 0 ? 1 : 0.5));
    // Lines of light trailing it as it drops.
    if (dropping && fall < 0.8 && kit.every(70)) {
      kit.spawn({ kind: 'p20Rush', life: 320, x: fx - 18 + 36 * kit.random(), y: fy - 30 - 20 * kit.random(), vy: 90, scale0: 1.2, scale1: 1.2 });
    }

    // Hands: at its sides, spread wide as it tips back, then dropping with it, fading.
    if (e < LOST) {
      const spread = smoothstep(SPREAD, SPREAD + 450, e);
      const hx = lerp(25, 37, spread);
      const hy = lerp(12, -8, spread);
      const a = (orot * Math.PI) / 180;
      const ghost = e < OVER ? Math.max(there, 0.5 * glass) : 0.45 * (1 - fall);
      for (let s = -1; s <= 1; s += 2) {
        const lx = s * hx;
        kit.front('hand', ox + lx * Math.cos(a) - hy * Math.sin(a), oy + lx * Math.sin(a) + hy * Math.cos(a), 0, 1, ghost);
      }
    }

    // It jumps up and grabs the edge; dangles; hauls itself back over.
    const grip = climbing ? bell(e, SLAP - 20, SLAP, HAUL + 250, HAUL + 330) : 0;
    if (grip > 0.01) {
      const tremble = 0.8 * Math.sin(e / 22) * bell(e, HAUL - 200, HAUL - 100, HAUL + 200, HAUL + 300);
      kit.front('hand', TOWER_X - 12 + tremble + wx, ROOF_Y - 1 + wy, 0, 1, grip);
      kit.front('hand', TOWER_X - 1 - tremble + wx, ROOF_Y - 1 + wy, 0, 1, grip);
    }
    if (climbing && e > HAUL + 250) {
      kit.front('hand', fx - 22, fy + 10, 0, 1, 1);
      kit.front('hand', fx + 22, fy + 10, 0, 1, 1);
    }
    if (kit.once('grip', SLAP / GC_MS)) {
      kit.jolt(2);
      kit.shout('ガシッ', TOWER_X + 30 + wx, ROOF_Y - 26 + wy, 8, 'paper', 1.7, 700);
    }
    if (kit.once('up', HAUL / GC_MS)) kit.shout('よいしょ', TOWER_X - 80 + wx, ROOF_Y - 60 + wy, -8, 'paper', 1.5, 800);
    if (kit.once('sweat', (HOME + 400) / GC_MS)) kit.sweat();

    return { mouth: e > SLAP && e < HAUL + 300 ? [0.25, 0] : null, head: null };
  },
};

// ── the wireframe scan ───────────────────────────────────────────────────────

/** Where the plugs are: lowered from far above into the back of its head, then yanked out. */
const plugAt = (e: number): number => {
  const down = span(e, 250, 1_250);
  const up = span(e, 5_450, 5_800);
  return lerp(lerp(-200, -21, 1 - (1 - down) * (1 - down) * (1 - down)), -220, up * up);
};
const CLICK = 1_250;
const SCAN_FROM = 2_650;
const SCAN_TO = 4_250;
const BOOT = 4_300;
/** The columns of falling code: where each runs, how fast, when it starts, which drawing. */
const CODE_COLUMNS = [
  { x: -146, v: 150, at: 1_520, o: 40 },
  { x: -118, v: 110, at: 1_900, o: 300 },
  { x: -90, v: 175, at: 1_650, o: 120 },
  { x: -64, v: 128, at: 2_150, o: 230 },
  { x: -40, v: 160, at: 1_780, o: 350 },
  { x: 40, v: 140, at: 1_580, o: 10 },
  { x: 64, v: 118, at: 2_050, o: 200 },
  { x: 90, v: 170, at: 1_720, o: 380 },
  { x: 118, v: 132, at: 2_250, o: 260 },
  { x: 146, v: 155, at: 1_960, o: 90 },
] as const;

/**
 * The scan. The world goes black. Eyes shut, perfectly still, it waits while
 * two thick cables lower from far above and click into the back of its head.
 * It fades to a ghost and a green wireframe builds over it, outline, rings,
 * turning meridians, framed by sights and readouts, while columns of glowing
 * dot-and-bar code pour down the dark either side. A green scan line sweeps
 * it top to bottom and it fills back in behind it. Close on its face: its eyes
 * snap open, green, and blink. The cables yank out and fly away; the code
 * stops; one stray glyph drops on its head.
 */
const wireframeScan: SuperpowerDef = {
  title: 'Wireframe Scan',
  costume: { body: 'pilotSuit' },
  ms: 7_400,
  pose(p, { e, k }) {
    const shut = bell(e, 150, 450, BOOT - 50, BOOT + 30);
    const jolt = bell(e, CLICK, CLICK + 20, CLICK + 80, CLICK + 170) + bell(e, CLICK + 150, CLICK + 170, CLICK + 230, CLICK + 310);
    const boot = bell(e, BOOT, BOOT + 50, 5_800, 6_000);
    const blink = bell(e, 4_820, 4_860, 4_920, 4_980);
    const unplug = bell(e, 5_450, 5_480, 5_560, 5_700);
    const bonk = bell(e, 6_440, 6_460, 6_600, 6_750);
    const shrug = bell(e, 6_750, 6_850, 7_050, 7_200);
    // Switched off: eyes shut, perfectly still, a little low.
    blend(p, asleep, shut * k);
    p.y += 1 * shut * k;
    p.x += 0.8 * clack(e, 30) * jolt * k;
    p.stretch += 0.04 * jolt * k;
    // Booted: eyes snap wide open, staring straight out; a blink.
    blend(p, wide, boot * k);
    p.gazeX = lerp(p.gazeX, 0, boot * k);
    p.gazeY = lerp(p.gazeY, 0, boot * k);
    p.stretch += 0.05 * bell(e, BOOT, BOOT + 30, BOOT + 90, BOOT + 220) * k;
    blend(p, asleep, blink * k);
    // The cables yanked out: a hop.
    p.y -= 3 * unplug * k;
    p.stretch += 0.06 * unplug * k;
    // A stray glyph bonks it: a squint up at it, then a shake of the head.
    blend(p, squeeze, bonk * k);
    p.stretch -= 0.08 * bonk * k;
    p.gazeY = lerp(p.gazeY, -0.7, shrug * k);
    p.rot += 7 * Math.sin(e / 45) * shrug * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const plugY = plugAt(e);
    const dark = bell(e, 0, 400, 6_500, 7_200);
    const ghost = smoothstep(1_400, 1_900, e);
    const scan = span(e, SCAN_FROM, SCAN_TO);
    const scanning = bell(e, SCAN_FROM - 100, SCAN_FROM, SCAN_TO, SCAN_TO + 150);
    const filled = smoothstep(SCAN_FROM, SCAN_TO, e);
    const rain = bell(e, 1_500, 1_700, 4_700, 5_300);

    // The shots: medium as the cables come down, pushing in as the wire builds
    // and the scan runs, a close-up on the eyes as they open, back out after.
    if (e < CLICK) kit.camera(0.92, 0, -26);
    else if (e < SCAN_FROM) kit.camera(lerp(1.05, 1.3, smoothstep(CLICK, SCAN_FROM, e)), 0, -6);
    else if (e < BOOT) kit.camera(lerp(1.3, 1.18, scan), 0, -4);
    else if (e < 4_900) kit.camera(1.6, 0, -3);
    else kit.camera(0.95, 0, -14);

    // The world goes black, with a green grid floor running off into it.
    kit.back('veilDark', -body.x, -50 - body.y, 0, 1.9, dark);
    kit.back('p20GridFloor', -body.x, GROUND - body.y, 0, 1, smoothstep(1_450, 1_800, e) * (1 - smoothstep(5_400, 6_200, e)));

    // Columns of code pouring down the dark either side.
    if (rain > 0.01) {
      for (let i = 0; i < CODE_COLUMNS.length; i++) {
        const c = CODE_COLUMNS[i]!;
        if (e < c.at) continue;
        // Each head runs down to the ground and fades there, then starts again high up.
        const y = -230 + ((((e - c.at) * c.v) / 1_000 + c.o) % 250);
        const on = smoothstep(c.at, c.at + 200, e) * rain * (1 - smoothstep(GROUND - 50, GROUND - 6, y));
        kit.front(i % 2 === 0 ? 'p20CodeA' : 'p20CodeB', c.x - body.x, y - body.y, 0, 2, on);
      }
    }

    // The body fades to a ghost under the wire and fills back in behind the scan.
    kit.fade(lerp(1, 0.2, ghost * (1 - filled)));
    kit.tint('fxGreen', 0.3 * ghost * (1 - filled));
    const green = bell(e, BOOT, BOOT + 40, 5_700, 6_000);
    if (green > 0.3) kit.eyes('fxGreen');
    if (green > 0.01) kit.front('p20EyeGlow', 0, 0, 0, 1, 0.4 * green * (0.85 + 0.15 * Math.sin(e / 40)));

    // The cables, behind its head.
    if (plugY > -218) kit.back('p20Cables', 0, plugY, 0, 1, 1);
    if (kit.once('click', CLICK / 7_400)) {
      kit.jolt(1.5);
      kit.shout('カチッ', 26, -48, 8, 'fxGreen', 1, 600);
      kit.spawn({ kind: 'spark', life: 260, x: -4, y: -30, scale0: 0.8, scale1: 0.2, spin: 200 });
    }
    if (kit.once('click2', (CLICK + 150) / 7_400)) kit.spawn({ kind: 'spark', life: 260, x: 4, y: -31, scale0: 0.8, scale1: 0.2, spin: -200 });

    // The wireframe builds: outline, then rings, then turning meridians, each with a flicker.
    const wire = 1 - filled;
    const ring = smoothstep(1_500, 1_620, e) * wire;
    const lat = smoothstep(1_760, 1_880, e) * wire;
    const lon = smoothstep(2_020, 2_140, e) * wire;
    const flick = Math.floor(e / 45) % 4 === 0 ? 0.45 : 1;
    if (ring > 0.01) kit.front('p20WireRing', 0, 0, 0, 1, ring * (e < 1_700 ? flick : 1));
    if (lat > 0.01) kit.front('p20WireLat', 0, 0, 0, 1, lat * (e < 1_960 ? flick : 1));
    if (lon > 0.01) {
      for (let i = 0; i < 4; i++) {
        const turn = Math.cos(e / 600 + (i * Math.PI) / 4);
        if (Math.abs(turn) > 0.04) kit.front('p20WireMeridian', 0, 0, 0, 1, lon * (e < 2_220 ? flick : 1), turn);
      }
    }
    const sights = bell(e, 1_600, 1_700, 4_400, 4_600);
    if (sights > 0.01) kit.front('p20Brackets', 0, -10, 0, 0.92 + 0.25 * (1 - smoothstep(1_600, 1_800, e)), sights * (e < 1_800 ? flick : 1));

    // The scan line sweeps top to bottom, shedding glyphs.
    if (scanning > 0.01) {
      const y = lerp(-32, 30, scan);
      kit.front('p20ScanLine', 0, y, 0, 1, scanning);
      if (kit.every(90)) {
        kit.spawn({ kind: 'p20Glyph', life: 500, x: -30 + 60 * kit.random(), y: Math.min(y, GROUND - 8) - 2, vy: -24, vx: 20 * kit.flip(), scale0: 0.8, scale1: 0.3 });
      }
    }
    if (kit.once('beep', (SCAN_FROM + 50) / 7_400)) kit.shout('ピピピ', -50, -42, -6, 'fxGreen', 1, 1_300);

    // Booted: a ping.
    if (kit.once('boot', BOOT / 7_400)) kit.shout('ピッ', 22, -26, 8, 'fxGreen', 0.9, 600);
    // Unplugged.
    if (kit.once('unplug', 5_460 / 7_400)) {
      kit.jolt(2);
      kit.shout('ポンッ', -36, -48, -8, 'paper', 1, 600);
      for (let i = 0; i < 4; i++) kit.spawn({ kind: 'spark', life: 360, x: -6 + 4 * i, y: -28, vx: -60 + 40 * i, vy: -90, gravity: 300, scale0: 0.8, scale1: 0.2, spin: 200 });
    }
    // One stray glyph left behind, dropping on its head.
    if (kit.once('stray', 5_980 / 7_400)) kit.spawn({ kind: 'p20Glyph', life: 470, x: 2, y: -96, vy: 40, gravity: 600, scale0: 1.2, scale1: 1.2 });
    if (kit.once('bonk', 6_450 / 7_400)) {
      kit.spawn({ kind: 'p20Glyph', life: 560, x: 2, y: -28, vx: 50, vy: -90, gravity: 420, floor: GROUND - 2, bounce: 0.4, scale0: 1.2, scale1: 0.8, spin: 300 });
      kit.shout('ピ', -22, -40, -8, 'fxGreen', 0.8, 500);
    }

    return { mouth: null, head: null };
  },
};

// ── the last gesture ─────────────────────────────────────────────────────────

/** The steps: each this long to come down (a slow, heavy hop), and when the first begins. */
const STEP_MS = 620;
const FIRST_STEP = 650;
const AT_FOOT = FIRST_STEP + 4 * STEP_MS;
const RAISE = 3_550;
const BANG = 4_450;
const SLUMP = 5_250;
const SKY = 5_700;
const STAR_OUT = 6_550;
const DOWN = 7_050;
/** Where the star hangs, framed in the window's top arch, in the world. */
const STAR = { x: -27, y: -192 };
/** Where the window stands: its sill, in the world. */
const WINDOW = { x: -46, y: -6 };
/** Where it is on the stairs, from its resting place: scratch, rewritten every frame. */
const STAIRS_AT = { x: 0, y: 0, land: 0 };

/** Down the staircase one heavy step at a time, from the landing to the floor. */
function stairsAt(e: number): void {
  STAIRS_AT.land = 0;
  if (e < FIRST_STEP) {
    // Shuffling to the top of the steps.
    STAIRS_AT.x = lerp(-128, -104, smoothstep(0, FIRST_STEP, e));
    STAIRS_AT.y = -40;
    return;
  }
  const i = Math.min(3, Math.floor((e - FIRST_STEP) / STEP_MS));
  const t = (e - FIRST_STEP - i * STEP_MS) / STEP_MS;
  // Each step: a slow hop down over the first 60%, then a sagging pause.
  const hop = smoothstep(0, 0.6, Math.min(1, t));
  const x0 = -104 + 26 * i;
  const y0 = -40 + 10 * i;
  STAIRS_AT.x = e >= AT_FOOT ? 0 : x0 + 26 * hop;
  STAIRS_AT.y = e >= AT_FOOT ? 0 : y0 + 10 * hop - 6 * Math.sin(Math.PI * hop);
  STAIRS_AT.land = e >= AT_FOOT + 250 ? 0 : bell(t, 0.55, 0.62, 0.7, 0.95);
}

/**
 * The last gesture. Before dawn, a grand staircase under a tall window. It
 * comes down the steps one heavy hop at a time, weary, half-lidded, a thin
 * blue-grey wisp trailing off it. At the foot it stops and looks up at the
 * ones waiting off to the right. Slowly it lifts a finger gun and holds it
 * there. One soft word for a shot; the finger kicks up. It smiles, eyes
 * closing, and slowly tips over onto the floor. The picture rises to the
 * window: one star, twinkling, and then it goes out. A quiet beat. Down again:
 * one eye opens, it looks round to see if anyone saw, and gets up.
 */
const fingerGunFarewell: SuperpowerDef = {
  title: 'Finger-Gun Farewell',
  costume: { body: 'vest' },
  ms: 8_600,
  pose(p, { e, k }) {
    stairsAt(e);
    const walk = bell(e, 0, 200, AT_FOOT, AT_FOOT + 200);
    const weary = bell(e, 0, 400, BANG, BANG + 200);
    const look = bell(e, AT_FOOT + 100, AT_FOOT + 400, BANG, BANG + 200);
    const kick = bell(e, BANG, BANG + 40, BANG + 90, BANG + 260);
    const smile = bell(e, BANG + 250, BANG + 600, DOWN + 100, DOWN + 250);
    const over = bell(e, SLUMP, SLUMP + 650, DOWN + 480, DOWN + 800);
    const peek = bell(e, DOWN + 200, DOWN + 280, DOWN + 560, DOWN + 650);
    const shy = bell(e, DOWN + 650, DOWN + 850, 8_400, 8_600);
    // Down the stairs: each step lands heavily.
    p.x += STAIRS_AT.x * k;
    p.y += STAIRS_AT.y * k;
    p.stretch -= 0.1 * STAIRS_AT.land * k;
    p.rot += 3 * Math.sin(e / 310) * walk * k;
    blend(p, sad, 0.45 * weary * k);
    blend(p, halfLid, weary * k);
    p.gazeY = lerp(p.gazeY, 0.45, walk * k);
    p.pear += 0.1 * weary * k;
    // Looking up at the ones waiting off to the right.
    p.gazeX = lerp(p.gazeX, 0.75, look * k);
    p.gazeY = lerp(p.gazeY, -0.15, look * k);
    p.rot -= 3 * kick * k;
    // A smile, eyes closing.
    blend(p, happy, smile * k);
    p.blush *= 1 - 0.6 * smile * k;
    // Tipping over, slowly, and lying there.
    p.rot += 82 * over * k;
    p.x += 6 * over * k;
    p.stretch -= 0.12 * over * k;
    // Lying there: a slow breath, so it is plainly only resting.
    p.stretch += 0.035 * Math.sin((e - SLUMP) / 420) * bell(e, SLUMP + 650, SLUMP + 850, DOWN + 250, DOWN + 450) * k;
    // One eye opens and looks about.
    p.wink = lerp(p.wink, 1, peek * k);
    p.open = lerp(p.open, 0.8, peek * k);
    p.dash = lerp(p.dash, 0, peek * k);
    p.gazeX = lerp(p.gazeX, 0.8 * Math.sin((e - DOWN) / 120), peek * k);
    // Up again, a little sheepish.
    p.blush += 0.6 * shy * k;
    p.gazeX = lerp(p.gazeX, -0.5, shy * k);
    p.gazeY = lerp(p.gazeY, 0.3, shy * k);
  },
  stage(kit) {
    const { e, body } = kit;
    stairsAt(e);
    const wx = -body.x;
    const wy = -body.y;
    const scene = bell(e, 0, 350, 7_950, 8_350);
    const walk = bell(e, 0, 200, AT_FOOT, AT_FOOT + 200);
    const lift = smoothstep(RAISE, RAISE + 750, e);
    const gun = bell(e, RAISE - 100, RAISE + 100, SLUMP + 250, SLUMP + 500);
    const kick = bell(e, BANG, BANG + 40, BANG + 90, BANG + 300);

    // The shots: wide on the staircase as it comes down; close on its face and
    // the gun; held as it tips over; rising to the star in the window; back down.
    // Each change of framing is a slow push or pull, the position on the same curve.
    const sky = smoothstep(SKY, SKY + 900, e);
    const down = smoothstep(DOWN - 100, DOWN + 500, e);
    if (e < SLUMP) {
      const push = smoothstep(AT_FOOT - 500, AT_FOOT + 300, e);
      kit.camera(lerp(0.6, lerp(1.22, 1.34, smoothstep(AT_FOOT, BANG, e)), push), lerp(lerp(-92, -36, smoothstep(0, AT_FOOT, e)), 14, push));
    } else kit.camera(lerp(lerp(1.05, 0.62, sky), 1.0, down), lerp(lerp(8, -20, sky), 6, down));

    // Dim blue before dawn: the window and its light, the banister, the stairs.
    kit.back('veilDark', -30 + wx, -60 + wy, 0, 2.2, 0.8 * scene);
    kit.back('p20Window', WINDOW.x + wx, WINDOW.y + wy, 0, 1, scene);
    kit.back('p20Shaft', WINDOW.x + 50 + wx, GROUND - 48 + wy, 28, 1, scene);
    kit.back('p20Banister', wx, GROUND + wy, 0, 1, scene);
    kit.back('p20Stairs', wx, GROUND + wy, 0, 1, scene);
    kit.tint('fxBlue', 0.14 * scene);

    // Feet, one heavy step at a time, and on the floor while it stands.
    const feet = bell(e, 0, 150, SLUMP + 200, SLUMP + 400);
    if (feet > 0.01) {
      const lifted = STAIRS_AT.land > 0 ? 0 : 2.4 * Math.max(0, Math.sin(e / 160)) * walk;
      kit.front('foot', -9, GROUND - 1 - lifted, 0, 1, feet);
      kit.front('foot', 9, GROUND - 1, 0, 1, feet);
    }
    // A thin wisp of smoke trailing off it.
    if (e < SLUMP && kit.every(380)) {
      kit.spawn({ kind: 'p20Wisp', life: 1_700, x: -14 + 6 * kit.random(), y: -20, vx: walk > 0.3 ? -22 : -6, vy: -14, scale0: 0.7, scale1: 1.2, rot0: -8 - 8 * kit.random() });
    }

    // The other hand hangs and sways; the right comes up as a finger gun, slowly.
    if (e < SLUMP + 300) kit.hand(-25, 12 + 2 * Math.abs(Math.sin(e / 310)) * walk);
    if (e < RAISE) kit.hand(24, 12 + 2 * Math.abs(Math.cos(e / 310)) * walk);
    if (gun > 0.01) {
      const drop = smoothstep(SLUMP, SLUMP + 450, e);
      const hx = lerp(24, 37, lift) - 6 * drop;
      const hy = lerp(12, -5, lift) - 3 * kick + 18 * drop;
      const rot = lerp(70, -4, lift) - 24 * kick + 60 * drop;
      kit.front('p20FingerGun', hx, hy, rot, 1.35, gun);
    }
    if (kit.once('bang', BANG / 8_600)) {
      kit.shout('ばん', 50, -26, 4, 'paper', 0.75, 1_500);
      kit.spawn({ kind: 'p20Wisp', life: 1_200, x: 61, y: -14, vy: -10, scale0: 0.45, scale1: 0.8 });
    }

    // One star in the window's arch, twinkling, then going out.
    const shine = bell(e, SKY - 300, SKY + 200, STAR_OUT + 300, STAR_OUT + 450);
    if (shine > 0.01) {
      const tw = 0.85 + 0.15 * Math.sin(e / 70) * Math.sin(e / 190);
      const out = 1 - smoothstep(STAR_OUT, STAR_OUT + 350, e);
      kit.back('p20Star', STAR.x + wx, STAR.y + wy, 6 * Math.sin(e / 400), 1.3 * tw * (0.2 + 0.8 * out) + 0.3 * bell(e, STAR_OUT - 60, STAR_OUT - 20, STAR_OUT, STAR_OUT + 60), shine);
    }

    // Down again: a dot of a thought, a look round.
    if (kit.once('peek', (DOWN + 250) / 8_600) && kit.emotes.manga) kit.spawn({ kind: 'dot', life: 700, x: 30, y: -22, scale0: 0.6, scale1: 0.6 });
    if (kit.once('sweat', (DOWN + 650) / 8_600)) kit.sweat();

    return { mouth: e > BANG + 250 && e < DOWN ? [0.04, 0.75] : e > BANG - 60 && e < BANG + 160 ? [0.2, 0.2] : null, head: null };
  },
};

// ── the bus stop in the rain ─────────────────────────────────────────────────

const FRIEND_X = -112;
const LAMP_X = 70;
const STOP_X = 44;
/** Where the umbrella's handle is held, and how it leans so the canopy sits over its head. */
const GRIP = { x: 16, y: 4, rot: -14 };
/** The top of the open umbrella, from the body: the handle plus the shaft leaned over. */
const APEX = { x: 16 - 60 * Math.sin((14 * Math.PI) / 180), y: 4 - 60 * Math.cos((14 * Math.PI) / 180) };
const OPEN = 3_250;
const HIT_1 = 4_100;
const HIT_2 = 4_600;
const CROUCH = 5_000;
const LAND = 5_800;
const POUR = 5_950;

/** How high it is in the jump: a crouch, up, and down with a thud. */
const jumpAt = (e: number): number => {
  const up = span(e, CROUCH + 320, LAND);
  return 5 * bell(e, CROUCH, CROUCH + 250, CROUCH + 300, CROUCH + 340) - 62 * Math.sin(Math.PI * up) * (up > 0 && up < 1 ? 1 : 0);
};

/**
 * The bus stop. Night, pouring rain, great dark trees overhead, one street
 * lamp; a huge soft grey friend standing beside it. It waits with nothing but a
 * leaf on its head. A hand reaches in with a furled umbrella; it takes it and
 * opens it over itself, and listens to the rain on it. A fat drop falls from
 * the trees and lands with a loud plop: its fur stands on end, its eyes go
 * wide. Another: pure delight. It crouches and jumps, its big friend with it,
 * and lands with a thud that shakes the trees; every drop in them comes
 * crashing down onto the umbrella at once and pours off its rim, and it roars
 * with joy. Its friend, with no umbrella, is drenched.
 */
const rainyBusStopUmbrella: SuperpowerDef = {
  title: 'Rainy Bus Stop Umbrella',
  costume: { body: 'raincoat' },
  ms: 8_000,
  pose(p, { e, k }) {
    const wait = bell(e, 0, 400, 2_000, 2_200);
    const offered = bell(e, 2_000, 2_200, 2_900, 3_100);
    const listen = bell(e, 3_300, 3_500, HIT_1, HIT_1 + 30);
    const struck = bell(e, HIT_1, HIT_1 + 20, HIT_2 + 250, CROUCH);
    const glee = bell(e, HIT_2, HIT_2 + 60, 7_700, 8_000);
    const crouch = bell(e, CROUCH, CROUCH + 250, CROUCH + 300, CROUCH + 340);
    const land = bell(e, LAND, LAND + 20, LAND + 120, LAND + 300);
    const roar = bell(e, POUR + 50, POUR + 150, 6_900, 7_100);
    // Waiting patiently: up at the leaf, across at its friend, back.
    p.gazeY = lerp(p.gazeY, -0.55 + 0.4 * smoothstep(900, 1_200, e), wait * k);
    p.gazeX = lerp(p.gazeX, -0.85 * bell(e, 900, 1_100, 1_500, 1_700), wait * k);
    blend(p, halfLid, 0.3 * wait * k);
    // Something offered from the right.
    blend(p, round, offered * k);
    p.gazeX = lerp(p.gazeX, 0.8, offered * k);
    // Listening to the rain on the umbrella.
    p.gazeY = lerp(p.gazeY, -0.75, listen * k);
    // A plop: eyes wide, a jolt.
    blend(p, wide, struck * k);
    p.gazeY = lerp(p.gazeY, -0.6, struck * k);
    p.stretch += 0.12 * (bell(e, HIT_1, HIT_1 + 20, HIT_1 + 80, HIT_1 + 180) + bell(e, HIT_2, HIT_2 + 20, HIT_2 + 80, HIT_2 + 180)) * k;
    // Delight.
    blend(p, wide, glee * k);
    p.open = lerp(p.open, 1.4, glee * k);
    p.blush += 0.6 * glee * k;
    // The jump: crouch, stretch up, squash on landing.
    p.y += jumpAt(e) * k;
    p.stretch -= 0.16 * crouch * k;
    p.stretch += 0.12 * bell(e, CROUCH + 320, CROUCH + 400, CROUCH + 600, CROUCH + 760) * k;
    p.stretch -= 0.18 * land * k;
    // The roar of joy under the downpour.
    blend(p, happy, roar * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const scene = bell(e, 0, 450, 7_350, 7_750);
    const rain = scene * (1 - 0.6 * smoothstep(7_000, 7_600, e));
    const quake = 3 * Math.sin(e / 18) * bell(e, LAND, LAND + 20, LAND + 300, LAND + 600);

    // The shots: wide on the rainy stop; medium as the umbrella is handed over;
    // close on the umbrella and its eyes for the drops; wide for the jump and
    // the deluge; medium for the end.
    if (e < 2_000) kit.camera(0.55, -20);
    else if (e < 3_500) kit.camera(lerp(0.9, 1, smoothstep(2_000, 3_500, e)), -4);
    else if (e < 4_750) kit.camera(lerp(1.25, 1.35, smoothstep(3_500, 4_750, e)), 4);
    else if (e < 7_000) {
      // A slow pull right back for the jump, finished before it leaves the ground.
      const pull = smoothstep(4_750, 5_650, e);
      kit.camera(lerp(1.35, 0.58, pull), lerp(4, -20, pull));
    } else kit.camera(0.82, -14);

    // Night, the trees and the lamp, the stop, the rain, the big friend.
    kit.back('veilDark', wx, -60 + wy, 0, 2.6, 0.9 * scene);
    kit.back('p20Trunks', wx, GROUND + wy, 0, 1, scene);
    kit.back('p20LampPool', LAMP_X + 12 + wx, GROUND + wy, 0, 1, scene);
    kit.back('p20Lamp', LAMP_X + wx, GROUND + wy, 0, 1, scene);
    kit.back('p20Stop', STOP_X + wx, GROUND + wy, 0, 1, scene);
    kit.back('p20Canopy', quake + wx, -96 + wy, 0, 1, scene);
    kit.back('p20Friend', FRIEND_X + wx, GROUND + 1.15 * jumpAt(e - 70) + wy, 0, 0.86, scene);
    kit.back(Math.floor(e / 90) % 2 === 0 ? 'p20RainA' : 'p20RainB', wx, -170 + wy, 0, 1, rain);
    if (rain > 0.3 && kit.every(140)) {
      kit.spawn({ kind: 'p20Splash', life: 260, x: -150 + 260 * kit.random() + wx, y: GROUND + wy, scale0: 0.4, scale1: 0.8 });
    }

    // A hand reaches in from the right with the umbrella, and goes away again.
    const giver = lerp(110, 42, smoothstep(2_000, 2_600, e)) + 80 * smoothstep(3_000, 3_450, e);
    const took = e > 2_950;
    if (e > 1_950 && e < 3_450) {
      kit.front('p20Giver', giver, -4, -16, 1, 1);
      if (!took) kit.front('p20UmbrellaShut', giver, -6, 24, 1, 1);
    }
    // Its own hand: reaching, taking, bringing it up, opening it over its head.
    const reach = smoothstep(2_550, 2_900, e);
    const bring = smoothstep(2_950, OPEN, e);
    const hx = lerp(lerp(24, 36, reach), GRIP.x, bring);
    const hy = lerp(lerp(12, -4, reach), GRIP.y, bring);
    const bump = 3 * (bell(e, HIT_1, HIT_1 + 20, HIT_1 + 60, HIT_1 + 160) + bell(e, HIT_2, HIT_2 + 20, HIT_2 + 60, HIT_2 + 160)) + 6 * bell(e, POUR, POUR + 30, POUR + 120, POUR + 300);
    if (took) {
      const open = e > OPEN;
      const pop = open ? popOut((e - OPEN) / 180) : 1;
      kit.back(open ? 'p20Umbrella' : 'p20UmbrellaShut', hx, hy + bump, open ? GRIP.rot : lerp(24, GRIP.rot, bring), open ? lerp(0.4, 1, pop) : 1, 1 - smoothstep(7_200, 7_600, e), open ? pop : 1);
    }
    // Hands away once the umbrella has gone.
    if (e < 7_650) {
      kit.hand(hx, hy + bump);
      kit.hand(-24, 12 - 10 * bell(e, POUR + 50, POUR + 150, 6_900, 7_100));
    }
    if (kit.once('open', OPEN / 8_000)) kit.shout('バサッ', -40, -54, -8, 'paper', 1.1, 700);

    // Patter on the leaf, then on the umbrella.
    if (e > 600 && e < OPEN && kit.every(360)) {
      kit.spawn({ kind: 'p20Splash', life: 260, x: -20 + 40 * kit.random(), y: -34, scale0: 0.4, scale1: 0.7 });
    }
    if (e > OPEN + 100 && e < 7_200 && kit.every(240)) {
      kit.spawn({ kind: 'p20Splash', life: 260, x: APEX.x - 26 + 52 * kit.random(), y: APEX.y + 10 + jumpAt(e), scale0: 0.4, scale1: 0.7 });
    }

    // The fat drops from the trees, and the loud plops: its fur stands on end.
    if (kit.once('fall1', (HIT_1 - 330) / 8_000)) kit.spawn({ kind: 'drop', life: 330, x: APEX.x - 4, y: -110, gravity: 900, vy: 40, scale0: 2.6, scale1: 2.6 });
    if (kit.once('hit1', HIT_1 / 8_000)) {
      kit.jolt(1.2);
      kit.shout('ボタッ', -48, -64, -8, 'drop', 1.4, 900);
      kit.spawn({ kind: 'p20Splash', life: 420, x: APEX.x - 4, y: APEX.y - 2, scale0: 1.2, scale1: 1.9 });
    }
    if (kit.once('fall2', (HIT_2 - 330) / 8_000)) kit.spawn({ kind: 'drop', life: 330, x: APEX.x + 10, y: -110, gravity: 900, vy: 40, scale0: 2.4, scale1: 2.4 });
    if (kit.once('hit2', HIT_2 / 8_000)) {
      kit.jolt(1);
      kit.shout('ボタッ', 30, -70, 8, 'drop', 1.2, 800);
      kit.spawn({ kind: 'p20Splash', life: 420, x: APEX.x + 10, y: APEX.y, scale0: 1.1, scale1: 1.7 });
    }
    const bristle = bell(e, HIT_1, HIT_1 + 30, HIT_1 + 220, HIT_1 + 420) + bell(e, HIT_2, HIT_2 + 30, HIT_2 + 200, HIT_2 + 380);
    if (bristle > 0.01) kit.front('p20Bristle', 0, 0, 0, 1 + 0.05 * bristle, bristle);

    // The thud, the trees shaken, and everything in them crashing down at once.
    if (kit.once('land', LAND / 8_000)) {
      kit.jolt(7);
      kit.shout('ドスンッ', -70, -6, -8, 'paper', 1.4, 800);
      for (let s = -1; s <= 1; s += 2) {
        kit.spawn({ kind: 'p20Splash', life: 500, x: s * 22, y: GROUND, scale0: 1.4, scale1: 2.2 });
        kit.spawn({ kind: 'p20Splash', life: 500, x: FRIEND_X + s * 40 + wx, y: GROUND + wy, scale0: 1.6, scale1: 2.6 });
      }
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'drop', life: 900, x: side * 20, y: GROUND - 4, vx: side * (60 + 80 * kit.random()), vy: -(120 + 80 * kit.random()), gravity: 700, floor: GROUND, bounce: 0.1, scale0: 1, scale1: 0.8 });
      }
    }
    // The torrent: a sheet of water dropping out of the trees onto the umbrella.
    const pourY = APEX.y - 120 * (1 - smoothstep(POUR - 150, POUR, e));
    const torrent = bell(e, POUR - 150, POUR - 100, POUR + 450, POUR + 800);
    if (torrent > 0.01) kit.front('p20Torrent', APEX.x, pourY, -6, 1, torrent);
    const cascade = bell(e, POUR + 20, POUR + 120, 6_900, 7_400);
    if (cascade > 0.01) kit.front('p20Cascade', GRIP.x, GRIP.y, GRIP.rot, 1, cascade * (0.85 + 0.15 * Math.sin(e / 40)));
    if (kit.once('crash', POUR / 8_000)) {
      kit.shout('ザバァッ', 34, -96, 8, 'drop', 1.7, 1_100);
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        kit.spawn({ kind: 'drop', life: 1_000, x: APEX.x + side * (20 + 14 * kit.random()), y: APEX.y + 14, vx: side * (50 + 120 * kit.random()), vy: -(40 + 120 * kit.random()), gravity: 800, floor: GROUND, bounce: 0.05, scale0: 1.4, scale1: 1 });
      }
    }
    if (e > POUR && e < 6_700 && kit.every(30)) {
      kit.spawn({ kind: 'drop', life: 700, x: -190 + 300 * kit.random() + wx, y: -110 + wy, vy: 140, gravity: 600, scale0: 1.3 + 0.8 * kit.random(), scale1: 1.2 });
    }
    // Its friend, without an umbrella, drenched and dripping.
    if (e > POUR + 300 && e < 7_000 && kit.every(260)) {
      kit.spawn({ kind: 'drop', life: 600, x: FRIEND_X - 40 + 100 * kit.random() + wx, y: -60 - 70 * kit.random() + wy, vy: 30, gravity: 400, scale0: 1, scale1: 1 });
    }
    if (kit.once('roar', (POUR + 100) / 8_000)) kit.shout('ウオオー!', -66, -46, -10, 'paper', 1.4, 1_200);

    return {
      mouth: e > POUR + 50 && e < 7_000 ? [0.9, 0.5] : e > HIT_2 ? [0.15, 0.95] : null,
      head: e > 150 && e < 7_500 ? 'p20Leaf' : null,
    };
  },
};

// ── the growing dance ────────────────────────────────────────────────────────

/** Each heave: when it starts. The last one is held, and grows the tree. */
const HEAVES = [800, 1_900, 3_000] as const;
const RUSH = 3_950;
const DREAM = 6_600;
const SD_MS = 8_400;
/** The seedlings, in the world: where, and which heave brings each up. */
const SPROUTS = [
  { x: -64, heave: 0 },
  { x: 50, heave: 0 },
  { x: -36, heave: 1 },
  { x: 84, heave: 1 },
  { x: -96, heave: 2 },
  { x: 34, heave: 2 },
] as const;
/** The one that is still there afterwards. */
const KEEPER = 5;
/** Where the moon hangs, in the world. */
const MOON = { x: 66, y: -92 };

/** How hard it is heaving: -1 crouched down, 1 stretched up on its toes. */
function heaveAt(e: number): number {
  let h = 0;
  for (let i = 0; i < HEAVES.length; i++) {
    const t0 = HEAVES[i] as number;
    const last = i === HEAVES.length - 1;
    const down = bell(e, t0, t0 + 300, t0 + 340, t0 + 420);
    const up = bell(e, t0 + 360, t0 + 520, last ? 4_500 : t0 + 850, last ? 4_800 : t0 + 1_050);
    h += up - down;
  }
  return h;
}

/**
 * The growing dance. Midnight, a full moon, rows of fresh-dug earth. It holds
 * an umbrella up high in both hands and, eyes screwed shut, crouches and heaves
 * itself up onto its toes, straining, again and again; at each heave seedlings
 * pop up out of the rows. On the third heave it strains with everything it has
 * and the shoots surge up, twisting together, and one enormous tree rushes up
 * out of the ground in a welling green light, far over its head, blotting out
 * the moon. It gazes up, tiny at its foot, while leaves drift down. Then the
 * tree is gone like a dream; one little sprout is left, and it is very pleased
 * with it.
 */
const growingSproutDance: SuperpowerDef = {
  title: 'Growing Sprout Dance',
  costume: { body: 'petalDress' },
  ms: SD_MS,
  pose(p, { e, k }) {
    const h = heaveAt(e);
    const up = Math.max(0, h);
    const down = Math.max(0, -h);
    const effort = bell(e, 700, 800, 4_500, 4_700);
    const last = bell(e, 3_460, 3_520, 4_400, 4_700);
    const awe = bell(e, 4_500, 4_700, DREAM - 100, DREAM + 200);
    const pleased = smoothstep(DREAM + 500, DREAM + 750, e);
    // Eyes screwed shut for each heave.
    blend(p, squeeze, effort * Math.max(up, down, 0.4) * k);
    p.stretch += 0.2 * up * k - 0.16 * down * k;
    p.y += 4 * down * k - 6 * up * k;
    // Trembling on the last, longest strain.
    p.x += 0.9 * Math.sin(e / 20) * last * k;
    // Looking up at the tree, amazed.
    blend(p, wide, awe * k);
    p.gazeY = lerp(p.gazeY, -0.95, awe * k);
    p.gazeX = lerp(p.gazeX, 0.2 * Math.sin(e / 500), awe * k);
    p.blush += 0.3 * awe * k;
    // The one little sprout: looking down at it, pleased.
    blend(p, happy, pleased * k);
    p.gazeX = lerp(p.gazeX, 0.6, pleased * k);
    p.gazeY = lerp(p.gazeY, 0.7, pleased * k);
    p.y -= 4 * bell(e, DREAM + 900, DREAM + 1_000, DREAM + 1_050, DREAM + 1_200) * k;
  },
  stage(kit) {
    const { e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const scene = bell(e, 0, 400, SD_MS - 650, SD_MS - 250);
    const h = heaveAt(e);
    const up = Math.max(0, h);
    const down = Math.max(0, -h);
    const dream = smoothstep(DREAM, DREAM + 500, e);
    const pullOut = smoothstep(RUSH, RUSH + 800, e) * (1 - smoothstep(DREAM + 100, DREAM + 1_100, e));

    // The shots: medium on the dance, pushing in a little with each heave; a
    // pull right back, on the same curve as the tree rushing out of the
    // ground; held wide in awe; a slow push back to medium when it is gone.
    const pushIn = 0.78 + 0.05 * smoothstep(HEAVES[1], HEAVES[1] + 300, e) + 0.05 * smoothstep(HEAVES[2], HEAVES[2] + 300, e) + 0.03 * up;
    kit.camera(lerp(e > DREAM ? 0.85 : pushIn, 0.37, pullOut), lerp(e > DREAM ? 14 : 16, 0, pullOut));
    kit.shake(1.6 * bell(e, RUSH, RUSH + 100, RUSH + 900, RUSH + 1_300));

    // Night: the moon, the far trees, the rows of earth.
    kit.back('veilDark', wx, -80 + wy, 0, 2.6, 0.9 * scene);
    kit.back('p20Moon', MOON.x + wx, MOON.y + wy, 0, 1, scene);
    kit.back('p20Treeline', wx, 6 + wy, 0, 1, scene);
    kit.tint('fxBlue', 0.12 * scene);
    if (scene > 0.5 && e < SD_MS - 1_600 && kit.every(500)) {
      kit.spawn({ kind: 'glint', life: 900, x: -120 + 240 * kit.random() + wx, y: -150 - 100 * kit.random() + wy, scale0: 0.2, scale1: 0.5, spin: 60 });
    }

    // The enormous tree, rushing up out of the ground behind it in a welling light.
    const grown = 0.85 * popOut((e - RUSH - 120) / 800);
    const tree = smoothstep(RUSH + 50, RUSH + 400, e) * (1 - dream);
    if (tree > 0.01) {
      const sway = 1.2 * Math.sin(e / 500) * smoothstep(RUSH + 900, RUSH + 1_300, e);
      const bloom = bell(e, RUSH, RUSH + 250, RUSH + 900, RUSH + 1_600);
      kit.back('p20Bloom', wx, GROUND + wy, 0, lerp(0.3, 1.1, grown), 0.9 * bloom + 0.3 * tree);
      kit.back('p20TreeTrunk', wx, GROUND + wy, sway * 0.5, lerp(0.12, 1, grown), tree);
      kit.back('p20TreeCrown', wx, GROUND + wy, sway, lerp(0.05, 0.85, popOut((e - RUSH - 350) / 900)), tree * smoothstep(RUSH + 350, RUSH + 550, e));
    }
    kit.back('p20Garden', wx, GROUND + wy, 0, 1, scene);

    // The umbrella, held high in both hands, raised with each heave.
    const hy = -32 - 12 * up + 5 * down;
    // Held high to the end, then put away: it fades and the hands go.
    kit.back('p20Umbrella', 2, hy, 0, 1, 1 - smoothstep(SD_MS - 900, SD_MS - 450, e));
    if (e < SD_MS - 400) {
      kit.hand(2, hy - 3);
      kit.hand(2, hy - 12);
    }
    // Feet on the ground, up on tiptoe as it heaves.
    kit.front('foot', -9, GROUND - 1 + wy, -18 * up, 1, scene);
    kit.front('foot', 9, GROUND - 1 + wy, 18 * up, 1, scene);
    if (kit.once('heave1', (HEAVES[0] + 400) / SD_MS)) kit.shout('んっ!', -44, -40, -8, 'paper', 1, 600);
    if (kit.once('heave2', (HEAVES[1] + 400) / SD_MS)) kit.shout('んんっ!', -48, -46, -8, 'paper', 1.15, 600);
    if (kit.once('heave3', (HEAVES[2] + 400) / SD_MS)) kit.shout('んんんっ!', -54, -52, -8, 'paper', 1.3, 1_000);

    // The seedlings pop up at each heave, then surge up and twist into the trunk.
    const rush = span(e, RUSH, RUSH + 500);
    for (let i = 0; i < SPROUTS.length; i++) {
      const s = SPROUTS[i]!;
      const t0 = (HEAVES[s.heave] as number) + 520 + 70 * (i % 2);
      if (e < t0) continue;
      const pop = popOut((e - t0) / 260);
      const x = s.x + wx;
      const y = GROUND + wy;
      if (rush > 0 && rush < 1) {
        // The near four surge up behind it and twist into the trunk; the far two shoot up where they stand and fade.
        if (Math.abs(s.x) < 70) kit.back('p20Shoot', x * (1 - 0.8 * rush), y, -Math.sign(s.x) * 30 * rush, 0.8 + 3.2 * rush, 1 - rush * rush);
        else kit.front('p20Shoot', x * (1 - 0.15 * rush), y, -Math.sign(s.x) * 14 * rush, 0.8 + 1.6 * rush, 1 - smoothstep(0, 0.6, rush));
      } else {
        const fade = i === KEEPER ? (e < RUSH ? 1 : smoothstep(DREAM + 200, DREAM + 500, e) * (1 - smoothstep(SD_MS - 700, SD_MS - 350, e))) : e < RUSH ? 1 : 0;
        if (fade > 0.01) kit.front('p20Sprout', x, y, 0, 1.4 * (i === KEEPER && e > RUSH ? 1 : pop), fade);
      }
      if (kit.once(`pop${i}`, t0 / SD_MS)) {
        kit.spawn({ kind: 'dust', life: 500, x, y: y - 2, vx: -16, vy: -12, scale0: 0.6, scale1: 1.3 });
        kit.spawn({ kind: 'dust', life: 500, x, y: y - 2, vx: 16, vy: -12, scale0: 0.6, scale1: 1.3 });
        kit.spawn({ kind: 'pebble', life: 1_400, x, y: y - 3, vx: 30 * kit.flip(), vy: -90, gravity: 520, floor: GROUND + wy, bounce: 0.35, scale0: 0.6, scale1: 0.5 });
      }
    }
    if (kit.once('pip', (HEAVES[0] + 560) / SD_MS)) kit.shout('ポン', 50, -24, 8, 'fxGreen', 0.8, 500);
    if (kit.once('rush', RUSH / SD_MS)) {
      kit.jolt(6);
      kit.shout('ズモモモッ', 60, -130, 8, 'fxGreen', 2.4, 1_400);
      for (let i = 0; i < 10; i++) {
        kit.spawn({ kind: 'pebble', life: 2_200, x: -30 + 60 * kit.random(), y: GROUND - 4, vx: (kit.random() - 0.5) * 260, vy: -(140 + 160 * kit.random()), gravity: 520, floor: GROUND, bounce: 0.4, spin: 300 * kit.flip(), scale0: 1, scale1: 0.9 });
      }
    }
    // Leaves thrown off as it billows out, then drifting down while it stands.
    if (e > RUSH + 300 && e < RUSH + 1_200 && kit.every(40)) {
      const a = Math.PI * (1.05 + 0.9 * kit.random());
      kit.spawn({ kind: 'leafBit', life: 1_100, x: 120 * Math.cos(a) + wx, y: -190 + 80 * Math.sin(a) + wy, vx: 140 * Math.cos(a), vy: 90 * Math.sin(a), drag: 2.5, spin: 300 * kit.flip(), scale0: 2, scale1: 1.6 });
    }
    if (tree > 0.5 && e > RUSH + 1_000 && e < SD_MS - 2_500 && kit.every(150)) {
      kit.spawn({ kind: 'leafBit', life: 2_200, x: -130 + 260 * kit.random() + wx, y: -170 - 60 * kit.random() + wy, vx: 10 * kit.flip(), vy: 40, wobble: 14, wobbleRate: 2.5, spin: 120 * kit.flip(), scale0: 1.8, scale1: 1.6 });
    }
    if (kit.once('rustle', (RUSH + 1_300) / SD_MS)) kit.shout('ザワザワ…', -100, -230, -8, 'fxGreen', 1.6, 1_400);
    // Gone like a dream: a few motes of green light where it stood.
    if (e > DREAM && e < DREAM + 500 && kit.every(60)) {
      kit.spawn({ kind: 'glint', life: 800, x: -100 + 200 * kit.random() + wx, y: -240 + 220 * kit.random() + wy, vy: -20, scale0: 0.6, scale1: 0.1, spin: 90 });
    }
    if (kit.once('pleased', (DREAM + 800) / SD_MS)) kit.spawn({ kind: 'glint', life: 500, x: SPROUTS[KEEPER].x + wx + 4, y: GROUND - 16 + wy, scale0: 0.5, scale1: 1.2, spin: 120 });

    return { mouth: e > 4_600 && e < DREAM ? [0.5, 0.4] : e > DREAM + 600 ? [0.06, 0.8] : null, head: null };
  },
};

// ── the forest spirits ───────────────────────────────────────────────────────

const HR_MS = 6_800;
/** The spirits, in the world: where, how big, when each appears and when it answers. Small ones stand further off. */
const SPIRITS = [
  { x: 46, y: GROUND, s: 1.3, show: 600, turn: 3_350, b: false },
  { x: -54, y: GROUND, s: 1.1, show: 900, turn: 3_800, b: true },
  { x: -86, y: GROUND - 3, s: 1, show: 1_250, turn: 3_960, b: false },
  { x: 80, y: GROUND, s: 0.95, show: 1_500, turn: 4_120, b: true },
  { x: 62, y: GROUND - 12, s: 0.68, show: 1_950, turn: 4_280, b: false },
  { x: -28, y: GROUND - 16, s: 0.6, show: 1_750, turn: 4_420, b: true },
  { x: -66, y: GROUND - 14, s: 0.55, show: 2_100, turn: 4_540, b: false },
  { x: 24, y: GROUND - 20, s: 0.5, show: 2_250, turn: 4_700, b: true },
] as const;
/** The last, smallest one is slow: it answers late, spinning right round. */
const LATE = 7;
const TILT_AT = 2_550;
const TILT = 84;
const UPRIGHT = 5_400;
const GONE = 5_650;
const HAT = 6_050;

/** How far round a spirit's head has turned, in clicks, with the rattle as it goes. */
function spiritTilt(e: number, i: number): number {
  const sp = SPIRITS[i]!;
  const late = i === LATE;
  const turning = span(e, sp.turn, sp.turn + (late ? 520 : 220));
  const back = span(e, UPRIGHT, UPRIGHT + 120);
  const steps = late ? 10 : 3;
  const angle = turning >= 1 ? TILT : (late ? 360 + TILT : TILT) * (Math.floor(turning * steps) / steps);
  const rattle = turning > 0 && turning < 1 ? 7 * clack(e, 30) : 0;
  return angle * (1 - back) + rattle;
}

/**
 * The forest spirits. An old green forest in the mist, great mossy trunks,
 * shafts of pale light. In the hush, small pale figures with lumpy heads and
 * three dark holes for a face pop up round it one by one, near and far, and
 * stare. It looks at each of them. Close: it tilts its whole head right round
 * with a dry wooden rattle, and the one beside it answers, click by click.
 * Wide: the answer runs through the forest, heads clicking round one after
 * another; the smallest, furthest one is late and spins right round before it
 * clicks into place. All snap upright together, and they are gone. It blinks
 * at the empty forest, and a tiny one pops up on top of its head, clicks once,
 * and is gone too.
 */
const forestSpiritHeadRattle: SuperpowerDef = {
  title: 'Forest Spirit Head Rattle',
  costume: { body: 'furTunic' },
  ms: HR_MS,
  pose(p, { e, k }) {
    const watch = bell(e, 300, 500, TILT_AT - 150, TILT_AT);
    const tilt = bell(e, TILT_AT, TILT_AT + 450, UPRIGHT, UPRIGHT + 120);
    const turning = bell(e, TILT_AT, TILT_AT + 30, TILT_AT + 420, TILT_AT + 460);
    const ripple = bell(e, 3_700, 3_900, 4_900, 5_100);
    const lateLook = bell(e, 4_650, 4_750, 5_200, UPRIGHT);
    const after = bell(e, GONE, GONE + 200, HAT, HAT + 100);
    const up = bell(e, HAT, HAT + 120, 6_550, 6_700);
    const blinkAt = bell(e, 5_850, 5_890, 5_950, 6_010);
    // Spirits appear one by one; its eyes go to each.
    let target = 0;
    for (let i = 0; i < SPIRITS.length; i++) if (e > SPIRITS[i]!.show + 100) target = SPIRITS[i]!.x / 70;
    blend(p, round, 0.6 * watch * k);
    p.gazeX = lerp(p.gazeX, clamp(target, -1, 1), watch * k);
    p.gazeY = lerp(p.gazeY, 0.2, watch * k);
    p.blush *= 1 - 0.6 * watch * k;
    // Its head tilted right round, in clicks, staring flatly at the one beside it.
    const clicks = Math.floor(smoothstep(TILT_AT, TILT_AT + 430, e) * 4) / 4;
    p.rot += TILT * clicks * tilt * k + 5 * clack(e, 35) * turning * k;
    blend(p, round, tilt * k);
    p.gazeX = lerp(p.gazeX, 0.6, tilt * k);
    p.gazeY = lerp(p.gazeY, 0, tilt * k);
    // Watching the answer run through the forest; a glance at the late one.
    p.gazeX = lerp(p.gazeX, -0.6 * Math.sin((e - 3_700) / 260), ripple * k);
    p.gazeX = lerp(p.gazeX, 0.9, lateLook * k);
    // Gone: a blink at the empty forest; then eyes up at the one on its head.
    blend(p, wide, after * k);
    p.gazeX = lerp(p.gazeX, 0.6 * Math.sin((e - GONE) / 200), after * k);
    blend(p, asleep, blinkAt * k);
    p.gazeY = lerp(p.gazeY, -1, up * k);
    p.gazeX = lerp(p.gazeX, 0, up * k);
  },
  stage(kit) {
    const { e, body } = kit;
    const wx = -body.x;
    const wy = -body.y;
    const scene = bell(e, 0, 400, HR_MS - 700, HR_MS - 300);

    // The shots: wide as they appear; a push in on it and the one beside it as
    // it tilts its head; an easy pull back out as the answer runs through the
    // forest; a push to medium after. Each a slow move, the framing and the
    // position on the same curve, so nobody slides out of the frame.
    const closeIn = smoothstep(TILT_AT - 500, TILT_AT + 100, e) * (1 - smoothstep(3_450, 4_150, e));
    const after = smoothstep(GONE + 100, GONE + 600, e);
    kit.camera(lerp(lerp(0.68, 1.15, closeIn), 1.05, after), lerp(20 * closeIn, 0, after));

    // The old forest: mist and far trunks, two great mossy trunks, a shaft of light, the floor.
    kit.back('veilDark', wx, -80 + wy, 0, 2.6, 0.9 * scene);
    kit.back('p20ForestFar', wx, GROUND + wy, 0, 1, scene);
    kit.back('p20Shaft', 40 + wx, -90 + wy, 62, 1.5, scene * (0.8 + 0.2 * Math.sin(e / 700)));
    kit.back('p20BigTrunk', -112 + wx, GROUND + wy, 0, 1, scene);
    kit.back('p20BigTrunk', 124 + wx, GROUND + wy, 0, 1.15, scene, -1);
    kit.back('p20ForestFloor', wx, GROUND + wy, 0, 1, scene);
    if (scene > 0.5 && e < HR_MS - 2_400 && kit.every(300)) {
      kit.spawn({ kind: 'glint', life: 1_600, x: -150 + 300 * kit.random() + wx, y: -20 - 120 * kit.random() + wy, vy: -8, wobble: 6, wobbleRate: 1.5, scale0: 0.25, scale1: 0.1, spin: 40 });
    }

    for (let i = 0; i < SPIRITS.length; i++) {
      const sp = SPIRITS[i]!;
      if (e < sp.show) continue;
      const leave = GONE + 60 * i;
      const there = popOut((e - sp.show) / 300) * (1 - smoothstep(leave, leave + 180, e));
      if (there < 0.01) continue;
      const x = sp.x + wx;
      const y = sp.y + wy;
      const s = sp.s * Math.max(0, there);
      const bob = (i % 2 === 0 ? -1 : 1) * 8 * bell(e, sp.show + 200, sp.show + 260, sp.show + 520, sp.show + 600);
      const tilt = spiritTilt(e, i) + bob;
      // The far ones stand behind it; the near ones in front.
      const far = sp.s < 0.7;
      if (far) {
        kit.back('p20SpiritBody', x, y, 0, s, 0.85);
        kit.back(sp.b ? 'p20SpiritHeadB' : 'p20SpiritHead', x, y - 13 * s, tilt, s, 0.85);
      } else {
        kit.front('p20SpiritBody', x, y, 0, s, 1);
        kit.front(sp.b ? 'p20SpiritHeadB' : 'p20SpiritHead', x, y - 13 * s, tilt, s, 1);
      }
      // A rattle as each appears, and as each head clicks round.
      if (kit.once(`show${i}`, (sp.show + 220) / HR_MS)) kit.shout('カタ', x - 8, y - 40 * sp.s, -6, 'paper', 0.5 + 0.3 * sp.s, 450);
      const lateEnd = sp.turn + (i === LATE ? 520 : 220);
      if (kit.once(`turn${i}`, lateEnd / HR_MS)) {
        kit.shout(i === LATE ? 'カタカタカタッ' : 'カタッ', x - 12, y - 46 * sp.s, -6, 'paper', i === LATE ? 0.9 : 0.5 + 0.35 * sp.s, 520);
      }
      if (e > sp.turn && e < lateEnd + 60) kit.front('p20Rattle', x, y - 22 * s, 0, 0.9 * s, 1);
      // Gone: a mote of light rising where each stood.
      if (kit.once(`gone${i}`, leave / HR_MS)) kit.spawn({ kind: 'glint', life: 600, x, y: y - 20 * sp.s, vy: -30, scale0: 0.7 * sp.s, scale1: 0.1, spin: 90 });
    }

    // Its own rattle as its head goes round.
    const turning = bell(e, TILT_AT, TILT_AT + 30, TILT_AT + 420, TILT_AT + 480);
    if (turning > 0.01) kit.front('p20Rattle', 0, -8, 0, 2.3, turning);
    if (kit.once('tilt', TILT_AT / HR_MS)) kit.shout('カタカタカタ', -58, -40, -8, 'paper', 0.9, 900);
    const together = bell(e, UPRIGHT, UPRIGHT + 20, UPRIGHT + 120, UPRIGHT + 200);
    if (together > 0.01) kit.front('p20Rattle', 0, -8, 0, 2.3, together);
    if (kit.once('upright', UPRIGHT / HR_MS)) kit.shout('カタッ!', -40, -50, -8, 'paper', 1.3, 600);

    // A tiny one pops up on top of its head, clicks its head round once, and is gone.
    const hat = popOut((e - HAT) / 260) * (1 - smoothstep(6_500, 6_650, e));
    if (e > HAT && hat > 0.01) {
      const click = span(e, 6_300, 6_420);
      const hatTilt = TILT * (Math.floor(click * 3) / 3) * (1 - span(e, 6_440, 6_500)) + (click > 0 && click < 1 ? 6 * clack(e, 30) : 0);
      kit.front('p20SpiritBody', 4, -25, 0, 0.5 * Math.max(0, hat), 1);
      kit.front('p20SpiritHead', 4, -25 - 6.5 * hat, -hatTilt, 0.5 * Math.max(0, hat), 1);
    }
    if (kit.once('hat', 6_380 / HR_MS)) kit.shout('カタ', 14, -52, 8, 'paper', 0.7, 220);
    if (kit.once('sweat', 6_200 / HR_MS)) kit.sweat();

    return { mouth: null, head: null };
  },
};

export const MOVES: Record<string, SuperpowerDef> = { glassCloakFade, wireframeScan, fingerGunFarewell, rainyBusStopUmbrella, growingSproutDance, forestSpiritHeadRattle };
