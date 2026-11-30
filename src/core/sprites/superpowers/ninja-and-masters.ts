/**
 * Sprite pack for the superpowers in ../../superpowers/ninja-and-masters.ts: ninjas and martial artists. Five hand signs, a
 * black seal that spreads over the ground, a great cloud of smoke and the huge
 * pipe-smoking toad in a jacket that comes out of it; leg weights that crater
 * the ledge; a fist that gathers light, the hand that aims it and the boulder
 * it breaks; a crackling outline, hair of light and the late afterimages of a
 * body moving faster than it can be seen; hands pressed in prayer and the
 * golden many-armed giant behind them, its palm and the print it leaves.
 *
 * Every name here starts with `p12`, so no two packs can pick the same name.
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, spritePack, star, tilted } from '../../shape-kit';

// ── the summoning ──────────────────────────────────────────────────────────

/**
 * The summoning formula, flat on the ground round the palm and seen from a
 * little above (squashed to an ellipse): two rings, long spokes racing out,
 * and rows of script along every spoke. Drawn at its full size.
 */
const SEAL_SQUASH = 0.17;
function sealLines(): string {
  let d = ellipse(0, 0, 150, 150 * SEAL_SQUASH) + ellipse(0, 0, 92, 92 * SEAL_SQUASH) + ellipse(0, 0, 26, 26 * SEAL_SQUASH);
  const spokes = 18;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.09;
    const c = Math.cos(a);
    const s = Math.sin(a) * SEAL_SQUASH;
    const reach = i % 2 === 0 ? 178 : 158;
    d += `M${r2(26 * c)} ${r2(26 * s)}L${r2(reach * c)} ${r2(reach * s)}`;
  }
  return d;
}
/** Little glyphs of script, a row of them beside every spoke: a box, a bar through it, a tick. */
function sealScript(): string {
  let d = '';
  const spokes = 18;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.09 + 0.1;
    const c = Math.cos(a);
    const s = Math.sin(a) * SEAL_SQUASH;
    for (let j = 0; j < 6; j++) {
      const r = 36 + j * 20 + 4 * noise(i * 7 + j, 4);
      const x = r * c;
      const y = r * s;
      const w = 3 + 1.6 * noise(i * 7 + j, 9);
      const h = 1.3;
      d += `M${r2(x - w)} ${r2(y - h)}H${r2(x + w)}V${r2(y + h)}H${r2(x - w)}Z`;
      if (noise(i * 7 + j, 2) > 0.45) d += `M${r2(x - w * 0.4)} ${r2(y - h - 1.6)}H${r2(x + w * 0.6)}V${r2(y - h - 0.7)}H${r2(x - w * 0.4)}Z`;
    }
  }
  return d;
}
const SEAL_LINES = sealLines();
const SEAL_SCRIPT = sealScript();

/** A great billow of smoke: round lumps on a broad base, about 60 across. */
const BILLOW = circle(-14, 4, 15) + circle(4, -8, 18) + circle(18, 4, 14) + circle(0, 8, 16) + ellipse(0, 14, 30, 8);
const BILLOW_UNDER = 'M-28 10C-24 20 -10 22 0 22C12 22 26 20 30 10C24 15 12 17 0 17C-12 17 -22 15 -28 10Z';
/** The cloud the toad comes out of: lumps piled up into a tower, about 300 across. */
const SMOKE =
  circle(-92, -52, 50) + circle(-46, -104, 62) + circle(18, -126, 66) + circle(78, -82, 56) + circle(0, -76, 74) +
  circle(-124, -30, 30) + circle(124, -30, 30) + circle(62, -36, 34) + ellipse(0, -14, 150, 16);
/** Its shadowed lower half, and the creases between the lumps. */
const SMOKE_UNDER =
  'M-150 -14C-130 4 -40 2 0 2C60 2 130 4 150 -14C120 -4 60 -6 0 -6C-60 -6 -120 -4 -150 -14Z' +
  'M-70 -42C-50 -24 -10 -20 20 -28C-10 -14 -50 -16 -70 -42Z' + 'M30 -72C50 -56 90 -56 110 -68C92 -48 50 -48 30 -72Z';

/**
 * The toad, seen from the front, sitting: feet on the ground at the origin,
 * the top of its broad head 128 up, so the avatar can stand there between
 * its bulging eyes. About eleven times its size.
 */
const TOAD_BODY =
  'M-152 0C-166 -40 -152 -80 -120 -98C-92 -118 -50 -128 0 -128C50 -128 92 -118 120 -98C152 -80 166 -40 152 0Z';
const TOAD_SHADE = 'M70 -122C116 -112 166 -72 152 0H112C126 -48 110 -96 70 -122Z';
const TOAD_SPOTS =
  circle(-34, -112, 7) + circle(-16, -120, 4) + circle(26, -114, 6) + circle(44, -104, 3.6) + circle(-96, -94, 6) +
  circle(98, -92, 7) + circle(-136, -54, 6.4) + circle(134, -50, 5.6) + circle(-118, -30, 3.6) + circle(122, -24, 4);
/** Its jacket: two panels over its shoulders and sides, open over its belly. */
const JACKET =
  'M-120 -98C-152 -80 -166 -40 -152 0H-64C-58 -26 -60 -50 -72 -66C-86 -78 -102 -90 -120 -98Z' +
  'M120 -98C152 -80 166 -40 152 0H64C58 -26 60 -50 72 -66C86 -78 102 -90 120 -98Z';
const JACKET_EDGE = 'M-72 -66C-60 -50 -58 -26 -64 0M72 -66C60 -50 58 -26 64 0';
const JACKET_FOLDS = 'M-128 -72Q-140 -40 -134 -8M-104 -60Q-112 -34 -108 -6M128 -72Q140 -40 134 -8M104 -60Q112 -34 108 -6';
/** Its front feet, splayed on the ground. */
function foot(x: number, side: number): string {
  return (
    tilted(x - 24 * side, -5, 11, 6, 200 * side) + tilted(x - 8 * side, -6, 12, 6.4, 180) +
    tilted(x + 9 * side, -6, 12, 6.4, 180) + tilted(x + 24 * side, -5, 11, 6, -20 * side) + ellipse(x, -14, 26, 12)
  );
}
const TOAD_FEET = foot(-84, -1) + foot(84, 1);
/** A long grumpy mouth, turned down at both corners. */
const TOAD_MOUTH = 'M-102 -76Q-60 -62 0 -64Q60 -62 102 -76M-102 -76Q-110 -72 -108 -62M102 -76Q110 -72 108 -62';
/** Its bulging eyes, on top of its head either side of where the avatar stands. */
const DOMES = circle(-58, -128, 25) + circle(58, -128, 25);
const BALLS = circle(-58, -130, 17.5) + circle(58, -130, 17.5);
/** A heavy lid down to `lineY`, over both eyes. */
function lids(lineY: number, droop: number): string {
  const r = 17.5;
  const half = r2(Math.sqrt(Math.max(1, r * r - (lineY + 130) * (lineY + 130))) + 1.2);
  const large = lineY > -130 ? 1 : 0;
  return (
    `M${r2(-58 - half)} ${lineY + droop}A${r} ${r} 0 ${large} 1 ${r2(-58 + half)} ${lineY - droop}Z` +
    `M${r2(58 - half)} ${lineY - droop}A${r} ${r} 0 ${large} 1 ${r2(58 + half)} ${lineY + droop}Z`
  );
}

/** One hand of the five signs: a round little fist like its own hands. */
const HAND_FILL = { fill: 'shade', stroke: 'outline', width: 1.9 } as const;
/** The pale light each sign is made in, so the hands stand off the body behind them. */
const SIGN_GLOW = { d: ellipse(0, 0, 14, 12), fill: 'softWhite', opacity: 0.6 } as const;

// ── the weights ────────────────────────────────────────────────────────────

const WEIGHT = 'M-6.5 -4.5H6.5Q8 -4.5 8 -3V3Q8 4.5 6.5 4.5H-6.5Q-8 4.5 -8 3V-3Q-8 -4.5 -6.5 -4.5Z';
/** The stone pillar it stands on to drop them: its top at the origin, its foot on the ground 100 below. */
const PILLAR = 'M-20 6L-23 100H23L20 6Z';
const PILLAR_CAP = 'M-27 0H27V7H-27Z';
const PILLAR_JOINTS = 'M-21 30H21M-21.8 55H21.8M-22.4 80H22.4M-6 7V30M8 30V55M-4 55V80M10 80V100';
const PILLAR_CRACKS = 'M12 7L9 14L13 19M-15 34L-11 40L-14 46M5 60L9 66L6 72M-12 84L-8 90';
/** A crater punched into the ground: a dark pit, a broken rim of earth thrown up round it, cracks. Its middle is on the ground. */
const CRATER_RIM =
  'M-38 0L-34 -5L-28 -3L-24 -8L-17 -5L-10 -9L-3 -6L4 -10L11 -6L18 -9L24 -4L30 -7L35 -3L38 0L30 4L-30 4Z';
const CRATER_CRACKS = 'M-38 1L-50 -2L-58 1M-34 4L-44 8L-52 7M38 1L49 -3L57 0M33 4L43 8L50 7M-14 5L-18 10M12 5L16 10';
/** A great column of dust thrown up by a falling weight: billows on the ground, a rising stem, a rolling head. */
const PLUME =
  ellipse(0, -8, 54, 14) + circle(-34, -12, 16) + circle(34, -12, 16) + circle(-12, -40, 20) + circle(12, -56, 20) +
  circle(-6, -78, 22) + circle(-26, -96, 20) + circle(22, -98, 22) + circle(0, -112, 22);
const PLUME_UNDER =
  'M-54 -4C-40 6 40 6 54 -4C40 2 -40 2 -54 -4Z' + 'M-44 -90C-30 -78 30 -78 42 -90C30 -84 -30 -84 -44 -90Z';

// ── the rock-paper-scissors punch ──────────────────────────────────────────

const OPEN_HAND =
  'M-4.6 4.4Q-6.2 0 -5.4 -3L-7 -7.4Q-7.2 -9.2 -5.6 -8.8L-3 -5.2L-2.8 -9.8Q-2.4 -11.2 -1 -10.8L0 -6L1.2 -10.6Q1.6 -11.8 2.8 -11.2L2.8 -5.6L4.8 -8.6Q6 -9.6 6.6 -8.2L5 -2Q6.4 2 4.4 4.6Q0 6.6 -4.6 4.4Z';
const CHUNK = 'M-6 3L-5 -3L0 -6L5 -4L6 2L1 5Z';
/** The cracks a punch sends through the boulder, from the spot it hit on the left face. */
/** A great craggy boulder, about twice the avatar's height: its foot on the ground at the origin. */
const BOULDER =
  'M-50 0C-56 -18 -52 -40 -40 -56C-30 -72 -12 -84 6 -82C24 -80 40 -70 48 -52C56 -36 58 -16 52 0Z';
const BOULDER_SHADE = 'M18 -80C36 -74 50 -58 54 -36C58 -18 56 -8 52 0H26C40 -20 40 -52 18 -80Z';
const BOULDER_FACETS = 'M-40 -56L-22 -50L-8 -62L6 -82M-22 -50L-26 -24L-48 -16M-26 -24L-4 -18L14 -34L36 -40M-4 -18L-8 0M14 -34L30 -12L28 0';
/** The cracks a punch sends right through it from the spot it hit, low on its left face. */
const CRACKS =
  'M-50 -30L-36 -34L-26 -46L-14 -50L-6 -64L2 -78M-36 -34L-24 -26L-10 -30L4 -40L22 -44L40 -56' +
  'M-24 -26L-20 -12L-6 -6L10 -14L26 -8L46 -14M-50 -30L-38 -20L-34 -6M4 -40L12 -52L10 -66M-6 -6L-2 0';

// ── the electric speed ─────────────────────────────────────────────────────

/** A jagged ring round the body, crackling: `seed` picks the jags. */
function jagRing(radius: number, points: number, amp: number, seed: number): string {
  let d = '';
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = radius + (i % 2 === 0 ? amp : -amp * 0.4) * (0.4 + noise(i, seed));
    d += `${i === 0 ? 'M' : 'L'}${r2(Math.cos(a) * r)} ${r2(Math.sin(a) * r)}`;
  }
  return d + 'Z';
}
/** Hair of light standing straight up off its head: thin spikes, `half` wide at the root. */
function voltSpikes(seed: number, half: number, reach: number): string {
  let d = '';
  const count = 9;
  for (let i = 0; i < count; i++) {
    const x = -19 + (38 * i) / (count - 1) + (noise(i, seed) - 0.5) * 2.4;
    const base = -Math.sqrt(Math.max(0, 26 * 26 - x * x)) + 6;
    const tall = (13 + 11 * noise(i, seed + 3)) * reach * (1 - Math.abs(x) / 44);
    const tipX = x * 1.3 + (noise(i, seed + 5) - 0.5) * 5;
    const tipY = base - 6 - tall;
    const bend = (noise(i, seed + 7) - 0.5) * 4;
    d +=
      `M${r2(x - half)} ${r2(base)}L${r2((x + tipX) / 2 + bend - half * 0.4)} ${r2((base + tipY) / 2)}` +
      `L${r2(tipX)} ${r2(tipY)}L${r2((x + tipX) / 2 + bend + half * 0.4)} ${r2((base + tipY) / 2 + 1.2)}L${r2(x + half)} ${r2(base)}Z`;
  }
  return d;
}
const VOLT_RING_A = jagRing(29.5, 30, 2.6, 2);
const VOLT_RING_B = jagRing(29.5, 30, 2.6, 6);
const ARC_A = 'M-30 -6L-35 -10L-33 -15L-38 -19M31 4L36 0L34 -5L39 -9M-22 22L-27 27L-24 31M20 -24L24 -29L22 -33';
const ARC_B = 'M-31 6L-36 2L-34 -3L-39 -6M30 -8L35 -12L33 -17L38 -21M23 21L28 25L26 30M-19 -25L-23 -30L-21 -34';
/** A jagged bolt of lightning from 0 to 100 along x, with a fork or two: `seed` picks the jags. */
function bolt(seed: number): string {
  let d = 'M0 0';
  for (let i = 1; i < 10; i++) d += `L${r2(i * 10 + (noise(i, seed) - 0.5) * 5)} ${r2((noise(i, seed + 3) - 0.5) * 13)}`;
  return d + 'L100 0';
}
function forks(seed: number): string {
  let d = '';
  for (const i of [3, 6, 8]) {
    const x = i * 10;
    const y = (noise(i, seed + 3) - 0.5) * 13;
    const up = noise(i, seed + 7) > 0.5 ? 1 : -1;
    d += `M${r2(x)} ${r2(y)}L${r2(x + 5)} ${r2(y + 6 * up)}L${r2(x + 4)} ${r2(y + 11 * up)}`;
  }
  return d;
}
const BOLT_A = bolt(3);
const BOLT_B = bolt(8);
const FORK_A = forks(3);
const FORK_B = forks(8);

// ── the golden giant ───────────────────────────────────────────────────────

/**
 * The giant is drawn at its full size, about ten times the avatar's height,
 * its base on the ground at the origin. Its arms fan out from behind its
 * shoulders in a great ring, each ending in an open palm.
 */
const RING_Y = -178;
const RING_R = 168;
const ARMS_PER_SIDE = 11;
function giantArms(): { arms: string; palms: string; fingers: string; shine: string } {
  let arms = '';
  let palms = '';
  let fingers = '';
  let shine = '';
  for (const side of [-1, 1]) {
    for (let i = 0; i < ARMS_PER_SIDE; i++) {
      // From high up beside the head, round and down to beside the hips.
      const a = -1.42 + (2.5 * i) / (ARMS_PER_SIDE - 1);
      const c = Math.cos(a) * side;
      const s = Math.sin(a);
      const sx = 54 * side;
      const sy = -168;
      const ex = c * RING_R;
      const ey = RING_Y + s * RING_R;
      const mx = (sx + ex) / 2 + c * 22;
      const my = (sy + ey) / 2 + s * 22 - 10;
      arms += `M${sx} ${sy}Q${r2(mx)} ${r2(my)} ${r2(ex)} ${r2(ey)}`;
      const deg = (Math.atan2(s, c) * 180) / Math.PI;
      palms += tilted(r2(ex + c * 6), r2(ey + s * 6), 11, 9, r2(deg));
      for (let f = -1.5; f <= 1.5; f++) {
        const fa = Math.atan2(s, c) + f * 0.2;
        const fx = ex + c * 6 + Math.cos(fa) * 9;
        const fy = ey + s * 6 + Math.sin(fa) * 9;
        fingers += `M${r2(fx)} ${r2(fy)}L${r2(fx + Math.cos(fa) * 9)} ${r2(fy + Math.sin(fa) * 9)}`;
      }
      shine += `M${r2(ex - s * 5 * side)} ${r2(ey + c * 5 * side)}L${r2(ex + c * 8 - s * 4 * side)} ${r2(ey + s * 8 + c * 4 * side)}`;
    }
  }
  return { arms, palms, fingers, shine };
}
const GIANT = giantArms();
/** Its robed body, seated, widening to a broad base. */
const G_ROBE = 'M-62 -172C-92 -150 -106 -90 -114 -24Q-118 0 -96 0H96Q118 0 114 -24C106 -90 92 -150 62 -172Q30 -188 0 -188Q-30 -188 -62 -172Z';
const G_ROBE_SHADE = 'M30 -186C70 -170 96 -130 106 -60C110 -30 112 -10 96 0H64C84 -50 80 -140 30 -186Z';
const G_FOLDS = 'M-40 -150Q-70 -90 -76 -10M40 -150Q70 -90 76 -10M-20 -90Q0 -80 20 -90M-56 -40Q0 -20 56 -40';
/** A row of petals it sits on. */
const G_PETALS =
  tilted(-112, -4, 26, 11, 0) + tilted(-70, -2, 28, 12, 0) + tilted(-24, -1, 28, 12, 0) + tilted(24, -1, 28, 12, 0) +
  tilted(70, -2, 28, 12, 0) + tilted(112, -4, 26, 11, 0);
/** Its head: a calm round face, long ear lobes, its hair in a knot on top. */
const G_HEAD = circle(0, -232, 34) + ellipse(-33, -222, 7, 18) + ellipse(33, -222, 7, 18) + circle(0, -276, 16) + ellipse(0, -262, 24, 9);
const G_FACE = 'M-19 -234Q-11 -227 -3 -234M3 -234Q11 -227 19 -234M-7 -213Q0 -209 7 -213M-2 -224Q0 -220 2 -224';
/** Its own two hands pressed together at its chest. */
const G_HANDS = 'M-1 -96C-16 -96 -19 -112 -18 -128C-17 -144 -10 -158 -1 -164Z' + 'M1 -96C16 -96 19 -112 18 -128C17 -144 10 -158 1 -164Z';

/** Rays of light fanning out from behind the giant's head. */
function rays(cx: number, cy: number, count: number, inner: number, outer: number): string {
  let d = '';
  const half = Math.PI / count / 2.2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    d +=
      `M${r2(cx + Math.cos(a - half * 0.3) * inner)} ${r2(cy + Math.sin(a - half * 0.3) * inner)}` +
      `L${r2(cx + Math.cos(a - half) * outer)} ${r2(cy + Math.sin(a - half) * outer)}` +
      `L${r2(cx + Math.cos(a + half) * outer)} ${r2(cy + Math.sin(a + half) * outer)}` +
      `L${r2(cx + Math.cos(a + half * 0.3) * inner)} ${r2(cy + Math.sin(a + half * 0.3) * inner)}Z`;
  }
  return d;
}

/** The giant's open palm, fingers up, from its centre. */
const PALM =
  ellipse(0, 0, 18, 15) +
  tilted(-10, -19, 10, 4.6, -100) +
  tilted(0, -22, 11, 4.8, -90) +
  tilted(10, -19.5, 10, 4.6, -80) +
  tilted(17.5, -10, 8, 4, -55) +
  tilted(-20, 0, 9, 4.6, -160);
/** The print it leaves pressed into the ledge, seen from the front: squashed flat. */
const PRINT =
  ellipse(0, 0, 17, 7) +
  tilted(-10.4, -10, 6.6, 2.9, -112) +
  tilted(-3.4, -11.6, 7.2, 3, -96) +
  tilted(3.8, -11.4, 6.8, 2.9, -82) +
  tilted(10.6, -8.6, 5.6, 2.6, -62) +
  tilted(-18.6, 0.6, 6, 2.7, -168);

const sprites = {
  // ── the summoning ────────────────────────────────────────────────────────
  /** The first sign: two fists pressed knuckle to knuckle. */
  p12SealBoar: [
    SIGN_GLOW,
    { d: circle(-4, 0, 4.9) + circle(4, 0, 4.9), ...HAND_FILL },
    { d: 'M-7 -3V-0.6M-3.6 -4.2V-1.8M3.6 -4.2V-1.8M7 -3V-0.6', stroke: 'outline', width: 0.9, opacity: 0.7 },
  ],
  /** The second: one hand laid flat on top of the other fist. */
  p12SealDog: [
    SIGN_GLOW,
    { d: circle(0, 2.6, 5), ...HAND_FILL },
    { d: 'M-8.4 -4.6Q-8.4 -6.8 -6.2 -6.8H7Q9.4 -6.8 9.4 -4.6Q9.4 -2.4 7 -2.4H-6.2Q-8.4 -2.4 -8.4 -4.6Z', ...HAND_FILL },
    { d: 'M-4 -6.8V-2.4M0 -6.8V-2.4M4 -6.8V-2.4', stroke: 'outline', width: 0.8, opacity: 0.6 },
  ],
  /** The third: the hands crossed at the wrists, thumbs hooked. */
  p12SealBird: [
    SIGN_GLOW,
    { d: tilted(-0.6, 0, 9, 3.6, 38), ...HAND_FILL },
    { d: tilted(0.6, 0, 9, 3.6, -38), ...HAND_FILL },
    { d: circle(0, -4.6, 2.2), ...HAND_FILL },
  ],
  /** The fourth: one palm upright, the other laid across it. */
  p12SealMonkey: [
    SIGN_GLOW,
    { d: tilted(0, -1, 9, 3.6, -90), ...HAND_FILL },
    { d: tilted(0, 1.6, 9, 3.4, -8), ...HAND_FILL },
  ],
  /** The fifth: hands clasped, two fingers of each pointing straight up. */
  p12SealRam: [
    SIGN_GLOW,
    { d: 'M-3.2 -1V-11Q-3.2 -12.8 -1.4 -12.8H1.4Q3.2 -12.8 3.2 -11V-1Z', ...HAND_FILL },
    { d: circle(0, 2.4, 5.4), ...HAND_FILL },
    { d: 'M0 -12.6V-3M-3.4 2Q0 0 3.4 2', stroke: 'outline', width: 0.9, opacity: 0.7 },
  ],
  /** The summoning formula spreading over the ground from the palm: black script with a pale edge so it shows on a dark page. Centred on the palm. */
  p12SealRing: [
    { d: ellipse(0, 0, 170, 30), fill: 'softPurple', opacity: 0.35 },
    { d: SEAL_LINES, stroke: 'fxWhite', width: 5.4, opacity: 0.4 },
    { d: SEAL_SCRIPT, stroke: 'fxWhite', width: 2.6, opacity: 0.4 },
    { d: SEAL_LINES, stroke: 'fxBlack', width: 2.4 },
    { d: SEAL_SCRIPT, fill: 'fxBlack' },
  ],
  /** One great billow of smoke, lit from above: for the burst to throw outward. */
  p12Billow: [
    { d: circle(0, 2, 36), fill: 'softWhite', opacity: 0.7 },
    { d: BILLOW, stroke: 'fxGrey', width: 3.2, opacity: 0.8 },
    { d: BILLOW, fill: 'fxWhite' },
    { d: BILLOW_UNDER, fill: 'fxGrey', opacity: 0.45 },
    { d: 'M-20 0Q-14 -6 -8 -1M2 -12Q9 -18 16 -10', stroke: 'fxGrey', width: 1.6, opacity: 0.55 },
  ],
  /** The great tower of smoke the toad comes out of. Its base is on the ground at the origin. */
  p12Smoke: [
    { d: ellipse(0, -100, 210, 125), fill: 'softWhite', opacity: 0.5 },
    { d: SMOKE, stroke: 'fxWhite', width: 22, opacity: 0.22 },
    { d: SMOKE, stroke: 'fxWhite', width: 11, opacity: 0.35 },
    { d: SMOKE, stroke: 'fxGrey', width: 3.4, opacity: 0.45 },
    { d: SMOKE, fill: 'fxWhite', opacity: 0.94 },
    { d: ellipse(30, -40, 150, 46), fill: 'softGrey', opacity: 0.35 },
    { d: SMOKE_UNDER, fill: 'fxGrey', opacity: 0.3 },
    { d: circle(-50, -120, 36) + circle(10, -150, 30), fill: 'softWhite', opacity: 0.9 },
    { d: 'M-80 -72Q-64 -88 -46 -76M-10 -152Q8 -170 28 -154M40 -102Q58 -116 76 -102M-30 -16Q-10 -30 10 -18M60 -22Q78 -34 96 -22', stroke: 'fxGrey', width: 2.6, opacity: 0.4 },
  ],
  /** The huge toad: orange with darker blotches, a pale belly, a blue jacket open over it, a grumpy mouth. Its feet are at the origin. */
  p12Toad: [
    { d: ellipse(0, 0, 176, 14), fill: 'softBlack', opacity: 0.8 },
    { d: TOAD_BODY, fill: 'fxOrange', stroke: 'outline', width: 4 },
    { d: ellipse(0, -34, 70, 36), fill: 'fxGold', opacity: 0.4 },
    { d: TOAD_SHADE, fill: 'fxRed', opacity: 0.3 },
    { d: TOAD_SPOTS, fill: 'fxRed', opacity: 0.75 },
    { d: 'M-96 -72Q0 -46 96 -72Q0 -38 -96 -72Z', fill: 'outline', opacity: 0.16 },
    { d: TOAD_MOUTH, stroke: 'outline', width: 4.4 },
    { d: circle(-12, -94, 2.8) + circle(12, -94, 2.8), fill: 'outline' },
    { d: 'M-124 -88C-96 -112 -56 -122 -18 -124', stroke: 'fxWhite', width: 3.4, opacity: 0.55 },
    { d: JACKET, fill: 'fxBlue', stroke: 'outline', width: 4 },
    { d: 'M120 -98C152 -80 166 -40 152 0H112C124 -40 116 -76 96 -90Z', fill: 'outline', opacity: 0.22 },
    { d: JACKET_FOLDS, stroke: 'outline', width: 2.4, opacity: 0.35 },
    { d: JACKET_EDGE, stroke: 'outline', width: 11 },
    { d: JACKET_EDGE, stroke: 'fxWhite', width: 7 },
    { d: TOAD_FEET, fill: 'fxOrange', stroke: 'outline', width: 3.4 },
    { d: 'M-108 -6V-12M-92 -6V-13M-76 -6V-13M-60 -6V-12M108 -6V-12M92 -6V-13M76 -6V-13M60 -6V-12', stroke: 'outline', width: 2, opacity: 0.4 },
  ],
  /** Its eyes, heavy-lidded and utterly unimpressed, looking straight ahead. */
  p12ToadEyes: [
    { d: DOMES, fill: 'fxOrange', stroke: 'outline', width: 4 },
    { d: 'M-76 -112A25 25 0 0 0 -34 -116M40 -116A25 25 0 0 0 82 -112', stroke: 'fxRed', width: 5, opacity: 0.4 },
    { d: BALLS, fill: 'fxGold', stroke: 'outline', width: 2.6 },
    { d: ellipse(-58, -126, 10, 3.4) + ellipse(58, -126, 10, 3.4), fill: 'fxBlack' },
    { d: lids(-131, -1.5), fill: 'fxOrange', stroke: 'outline', width: 3 },
    { d: circle(-66, -142, 3) + circle(50, -142, 3), fill: 'fxWhite', opacity: 0.7 },
  ],
  /** The same eyes rolled right up at whoever is standing on its head, lids lowered in disgust. */
  p12ToadEyesUp: [
    { d: DOMES, fill: 'fxOrange', stroke: 'outline', width: 4 },
    { d: 'M-76 -112A25 25 0 0 0 -34 -116M40 -116A25 25 0 0 0 82 -112', stroke: 'fxRed', width: 5, opacity: 0.4 },
    { d: BALLS, fill: 'fxGold', stroke: 'outline', width: 2.6 },
    { d: ellipse(-53, -139, 8.6, 3.6) + ellipse(53, -139, 8.6, 3.6), fill: 'fxBlack' },
    { d: lids(-145.5, 2.4), fill: 'fxOrange', stroke: 'outline', width: 3 },
    { d: 'M-74 -158L-60 -152L-44 -160M44 -160L60 -152L74 -158', stroke: 'outline', width: 3.4 },
  ],
  /** Its long pipe, from the corner of its mouth; the ember glows in the bowl. */
  p12ToadPipe: [
    { d: 'M98 -74L168 -112', stroke: 'outline', width: 9 },
    { d: 'M98 -74L168 -112', stroke: 'wood', width: 5.4 },
    { d: 'M154 -132H186V-112Q170 -98 154 -112Z', fill: 'wood', stroke: 'outline', width: 3 },
    { d: 'M176 -130V-112Q173 -106 168 -104', stroke: 'outline', width: 2, opacity: 0.3 },
    { d: ellipse(170, -132, 22, 10), fill: 'glowOrange' },
    { d: ellipse(170, -132, 15, 3.6), fill: 'fxOrange', stroke: 'outline', width: 2 },
  ],

  // ── the weights ──────────────────────────────────────────────────────────
  /** A small, impossibly heavy weight strapped round its ankle, the strap hanging loose. */
  p12Weight: [
    { d: 'M-4.4 -4.4Q-4.6 -8.6 0 -8.8Q4.6 -8.6 4.4 -4.4', stroke: 'outline', width: 3 },
    { d: 'M-4.4 -4.4Q-4.6 -8.6 0 -8.8Q4.6 -8.6 4.4 -4.4', stroke: 'fxBrown', width: 1.7 },
    { d: WEIGHT, fill: 'fxGrey', stroke: 'outline', width: 1.6 },
    { d: 'M-8 1H8V3Q8 4.5 6.5 4.5H-6.5Q-8 4.5 -8 3Z', fill: 'outline', opacity: 0.3 },
    { d: 'M-3 -4.5V4.5M3 -4.5V4.5', stroke: 'outline', width: 1.1, opacity: 0.65 },
    { d: 'M-6 -3.1H6', stroke: 'fxWhite', width: 1.1, opacity: 0.7 },
    { d: 'M-5.4 -1.2H-4.2M4.2 -1.2H5.4', stroke: 'fxWhite', width: 0.9, opacity: 0.5 },
  ],
  /** A stubby leg and foot that pop out under the body, so the weights have an ankle to sit on. Its top is at the origin, the sole 8 below; the toe points to +x. */
  p12Leg: [
    { d: 'M-3.6 -6H3.6V3H-3.6Z', fill: 'body', stroke: 'outline', width: 1.5 },
    { d: ellipse(1.6, 4.6, 6.4, 3.4), fill: 'body', stroke: 'outline', width: 1.5 },
    { d: 'M-1 7.2Q3 8.2 7 6', stroke: 'outline', width: 1, opacity: 0.25 },
    { d: 'M1 -6V2', stroke: 'outline', width: 2.2, opacity: 0.18 },
  ],
  /** The stone pillar it stands on: its top at the origin, its foot 100 below on the ground. */
  p12Pillar: [
    { d: ellipse(0, 100, 36, 4.4), fill: 'softBlack', opacity: 0.8 },
    { d: PILLAR, fill: 'fxGrey', stroke: 'outline', width: 2 },
    { d: 'M8 6L10 100H23L20 6Z', fill: 'outline', opacity: 0.22 },
    { d: 'M-17 8L-19.4 98', stroke: 'fxWhite', width: 2, opacity: 0.35 },
    { d: PILLAR_JOINTS, stroke: 'outline', width: 1.2, opacity: 0.55 },
    { d: PILLAR_CRACKS, stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: PILLAR_CAP, fill: 'fxGrey', stroke: 'outline', width: 2 },
    { d: 'M14 0H27V7H14Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-25 1.6H10', stroke: 'fxWhite', width: 1.4, opacity: 0.5 },
  ],
  /** A crater punched into the ground: a dark pit, a broken rim of earth, cracks running out. Its middle is on the ground. */
  p12Crater: [
    { d: ellipse(0, 1, 62, 9), fill: 'softBlack', opacity: 0.85 },
    { d: CRATER_CRACKS, stroke: 'outline', width: 1.6, opacity: 0.7 },
    { d: CRATER_RIM, fill: 'fxBrown', stroke: 'outline', width: 1.7 },
    { d: 'M-24 -8L-17 -5L-10 -9L-3 -6L4 -10L11 -6L18 -9', stroke: 'fxWhite', width: 1, opacity: 0.35 },
    { d: ellipse(0, 0.6, 26, 4.2), fill: 'fxBlack', opacity: 0.85 },
    { d: ellipse(-3, -0.4, 14, 2), fill: 'glowOrange', opacity: 0.5 },
  ],
  /** A great column of dust thrown up by a weight landing. Its foot is on the ground at the origin. */
  p12DustPlume: [
    { d: ellipse(0, -56, 80, 70), fill: 'softWhite', opacity: 0.4 },
    { d: PLUME, stroke: 'fxWhite', width: 9, opacity: 0.25 },
    { d: PLUME, stroke: 'fxGrey', width: 2.6, opacity: 0.6 },
    { d: PLUME, fill: 'fxWhite', opacity: 0.92 },
    { d: ellipse(14, -40, 46, 46), fill: 'softGrey', opacity: 0.45 },
    { d: PLUME_UNDER, fill: 'fxGrey', opacity: 0.4 },
    { d: circle(-10, -92, 16) + circle(-26, -30, 12), fill: 'softWhite', opacity: 0.9 },
    { d: 'M-22 -44Q-14 -52 -4 -46M2 -84Q10 -92 20 -86M-30 -100Q-22 -108 -12 -102', stroke: 'fxGrey', width: 1.8, opacity: 0.5 },
  ],
  /** A soft drift of dust with no hard edge, for rubble smoking. */
  p12Haze: [
    { d: ellipse(0, 0, 14, 9), fill: 'softGrey', opacity: 0.8 },
    { d: ellipse(-3, -2, 8, 5), fill: 'softWhite', opacity: 0.7 },
  ],

  // ── the rock-paper-scissors punch ───────────────────────────────────────
  /** Its fist, clenched hard, a little bigger than a hand at rest. */
  p12Fist: [
    { d: circle(0, 0, 6.2), fill: 'body', stroke: 'outline', width: 1.6 },
    { d: 'M2 5.4A6.2 6.2 0 0 0 6 -1.4L3.4 0A4 4 0 0 1 1 3.6Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-1.6 -5.6Q2.4 -5.2 3.6 -2M-3.2 -2.2Q1.2 -1.8 3 1.4M-3 1.6Q0.6 2.2 2 4.6', stroke: 'outline', width: 1, opacity: 0.7 },
  ],
  /** The light gathered into the fist: a haze, tongues of golden flame licking up, a white-hot heart. Flick between the two. */
  p12FistGlowA: [
    { d: circle(0, -2, 30), fill: 'softOrange', opacity: 0.9 },
    { d: 'M-15 6C-22 -4 -16 -14 -10 -18C-10 -12 -6 -12 -5 -22C0 -18 2 -30 4 -36C7 -26 12 -24 11 -16C16 -20 20 -12 18 -4C22 2 18 10 12 13C4 17 -8 16 -15 6Z', fill: 'fxOrange', opacity: 0.85 },
    { d: 'M-10 5C-15 -2 -11 -9 -7 -12C-7 -7 -3 -8 -3 -15C1 -12 3 -20 4 -24C6 -17 9 -15 8 -10C12 -12 14 -6 12 -1C14 4 10 9 6 10C0 13 -6 11 -10 5Z', fill: 'fxGold' },
    { d: circle(0, 0, 14), fill: 'glowGold' },
    { d: circle(0, 0, 6.5), fill: 'glowWhite' },
    { d: 'M-18 -20L-15 -16M17 -24L14 -19M22 2L18 1', stroke: 'fxWhite', width: 1.4, opacity: 0.9 },
  ],
  p12FistGlowB: [
    { d: circle(0, -2, 31), fill: 'softOrange', opacity: 0.9 },
    { d: 'M-16 5C-21 -6 -14 -12 -12 -22C-8 -16 -5 -16 -2 -30C2 -24 5 -26 8 -32C9 -22 14 -20 14 -12C18 -14 21 -6 18 0C21 6 16 12 10 14C2 17 -10 15 -16 5Z', fill: 'fxOrange', opacity: 0.85 },
    { d: 'M-11 4C-14 -4 -10 -8 -8 -15C-5 -11 -3 -11 -1 -20C2 -16 4 -17 6 -21C7 -14 10 -13 10 -8C13 -9 15 -4 13 0C15 4 11 8 7 9C1 12 -7 10 -11 4Z', fill: 'fxGold' },
    { d: circle(0, 0, 15), fill: 'glowGold' },
    { d: circle(0, 0, 7), fill: 'glowWhite' },
    { d: 'M-21 -12L-17 -10M14 -30L12 -25M20 -10L16 -8', stroke: 'fxWhite', width: 1.4, opacity: 0.9 },
  ],
  /** Light filling the fist itself, laid over it. */
  p12FistShine: [
    { d: circle(0, 0, 8.6), fill: 'glowGold', opacity: 0.85 },
    { d: circle(0, 0, 6.2), stroke: 'fxGold', width: 1.4 },
  ],
  /** A throbbing sore fist: a soft red glow and three little lines. */
  p12Throb: [
    { d: circle(0, 0, 11), fill: 'softRed' },
    { d: 'M-9 -10L-12 -14M0 -12V-17M9 -10L12 -14', stroke: 'fxRed', width: 1.8 },
  ],
  /** The great boulder, about twice the avatar's height. Its foot is on the ground at the origin. */
  p12Boulder: [
    { d: ellipse(0, 0, 62, 6), fill: 'softBlack', opacity: 0.8 },
    { d: BOULDER, fill: 'fxGrey', stroke: 'outline', width: 2.6 },
    { d: BOULDER_SHADE, fill: 'outline', opacity: 0.24 },
    { d: 'M-40 -56C-30 -72 -12 -84 6 -82C-10 -76 -24 -66 -34 -50Z', fill: 'fxWhite', opacity: 0.3 },
    { d: BOULDER_FACETS, stroke: 'outline', width: 1.4, opacity: 0.45 },
    { d: 'M-30 -40L-24 -36M10 -60L16 -56M-12 -10L-6 -12M34 -24L38 -18', stroke: 'outline', width: 1.2, opacity: 0.5 },
    { d: 'M-46 -4C-30 -1 20 -1 50 -4L52 0H-50Z', fill: 'outline', opacity: 0.25 },
  ],

  /** The open hand held out in front to aim, fingers spread. */
  p12OpenHand: [{ d: OPEN_HAND, fill: 'body', stroke: 'outline', width: 1.4 }],
  /** The burst of light where the punch lands: a white-hot heart, a golden blaze, spikes of light flung out. */
  p12PunchFlare: [
    { d: circle(0, 0, 46), fill: 'softGold' },
    { d: star(14, 44, 12), fill: 'fxGold', opacity: 0.85 },
    { d: star(10, 28, 9, -75), fill: 'fxWhite', opacity: 0.9 },
    { d: circle(0, 0, 20), fill: 'glowWhite' },
    { d: circle(0, 0, 8), fill: 'fxWhite' },
  ],
  /** Cracks shot right through the boulder from the spot the fist hit, glowing gold. Over the boulder, at its size. */
  p12RockCracks: [
    { d: CRACKS, stroke: 'glowGold', width: 7 },
    { d: CRACKS, stroke: 'outline', width: 2.6 },
    { d: CRACKS, stroke: 'fxGold', width: 1.3 },
  ],
  /** A chunk of the boulder, flying. */
  p12Chunk: [
    { d: CHUNK, fill: 'fxGrey', stroke: 'outline', width: 1.4 },
    { d: 'M1 5L6 2L5 -4L3 -2Z', fill: 'outline', opacity: 0.22 },
  ],
  /** What is left of the boulder: a low heap of rubble on the ledge (the origin). */
  p12Rubble: [
    { d: 'M-22 0L-19 -5L-14 -6.4L-10 -3.4L-6 -8L1 -7L4 -3.6L9 -6L15 -4.6L20 0Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: 'M-14 -6.4L-12 -2M1 -7L0 -2.6M9 -6L10 -2', stroke: 'outline', width: 1, opacity: 0.5 },
    { d: 'M-12 0L-10 -3.4L-6 -8L-2 -4Z', fill: 'outline', opacity: 0.18 },
  ],

  // ── the electric speed ───────────────────────────────────────────────────
  /** A crackling white-blue outline round the body, light pouring off it. Behind it, so only the edge shows. Flick between the two. */
  p12VoltRingA: [
    { d: circle(0, 0, 44), fill: 'softCyan', opacity: 0.85 },
    { d: VOLT_RING_A, fill: 'glowCyan', opacity: 0.55 },
    { d: VOLT_RING_A, stroke: 'fxBlue', width: 4.4, opacity: 0.55 },
    { d: VOLT_RING_A, stroke: 'fxCyan', width: 2.6 },
    { d: VOLT_RING_A, stroke: 'fxWhite', width: 1.1 },
    { d: ARC_A, stroke: 'fxBlue', width: 3.4, opacity: 0.6 },
    { d: ARC_A, stroke: 'fxCyan', width: 2 },
    { d: ARC_A, stroke: 'fxWhite', width: 0.9 },
  ],
  p12VoltRingB: [
    { d: circle(0, 0, 46), fill: 'softCyan', opacity: 0.85 },
    { d: VOLT_RING_B, fill: 'glowCyan', opacity: 0.55 },
    { d: VOLT_RING_B, stroke: 'fxBlue', width: 4.4, opacity: 0.55 },
    { d: VOLT_RING_B, stroke: 'fxCyan', width: 2.6 },
    { d: VOLT_RING_B, stroke: 'fxWhite', width: 1.1 },
    { d: ARC_B, stroke: 'fxBlue', width: 3.4, opacity: 0.6 },
    { d: ARC_B, stroke: 'fxCyan', width: 2 },
    { d: ARC_B, stroke: 'fxWhite', width: 0.9 },
  ],
  /** Hair of light standing straight up off its head, white-hot at the roots. Behind the body. Flick between the two. */
  p12VoltHairA: [
    { d: ellipse(0, -30, 30, 22), fill: 'softCyan' },
    { d: voltSpikes(1, 4.6, 1.15), stroke: 'fxBlue', width: 1.6, opacity: 0.6 },
    { d: voltSpikes(1, 4.4, 1.12), fill: 'fxCyan' },
    { d: voltSpikes(1, 2.2, 1), fill: 'fxWhite' },
  ],
  p12VoltHairB: [
    { d: ellipse(0, -30, 30, 22), fill: 'softCyan' },
    { d: voltSpikes(11, 4.6, 1.15), stroke: 'fxBlue', width: 1.6, opacity: 0.6 },
    { d: voltSpikes(11, 4.4, 1.12), fill: 'fxCyan' },
    { d: voltSpikes(11, 2.2, 1), fill: 'fxWhite' },
  ],
  /** The path it took, as a bolt of lightning a hundred long along +x: stretch it with `sx`, turn it with `rot`. Flick between the two. */
  p12BoltA: [
    { d: 'M0 -9H100V9H0Z', fill: 'beamCyan', opacity: 0.7 },
    { d: BOLT_A, stroke: 'fxBlue', width: 6, opacity: 0.55 },
    { d: BOLT_A, stroke: 'fxCyan', width: 3.4 },
    { d: BOLT_A, stroke: 'fxWhite', width: 1.4 },
    { d: FORK_A, stroke: 'fxCyan', width: 1.6 },
    { d: FORK_A, stroke: 'fxWhite', width: 0.7 },
  ],
  p12BoltB: [
    { d: 'M0 -9H100V9H0Z', fill: 'beamCyan', opacity: 0.7 },
    { d: BOLT_B, stroke: 'fxBlue', width: 6, opacity: 0.55 },
    { d: BOLT_B, stroke: 'fxCyan', width: 3.4 },
    { d: BOLT_B, stroke: 'fxWhite', width: 1.4 },
    { d: FORK_B, stroke: 'fxCyan', width: 1.6 },
    { d: FORK_B, stroke: 'fxWhite', width: 0.7 },
  ],
  /** An afterimage of the body in white-blue light, hair of light standing up, left where it was. */
  p12VoltGhost: [
    { d: circle(0, -2, 40), fill: 'softCyan' },
    { d: voltSpikes(5, 3.4, 0.9), fill: 'fxCyan', opacity: 0.8 },
    { d: voltSpikes(5, 1.6, 0.8), fill: 'fxWhite' },
    { d: circle(0, 0, 26), fill: 'glowCyan', opacity: 0.6 },
    { d: circle(0, 0, 26), stroke: 'fxBlue', width: 3.6, opacity: 0.5 },
    { d: circle(0, 0, 26), stroke: 'fxCyan', width: 2.2 },
    { d: circle(0, 0, 26), stroke: 'fxWhite', width: 1 },
    { d: 'M-10.4 -9.5V4.5M10.4 -9.5V4.5', stroke: 'fxWhite', width: 6.4 },
    { d: jagRing(31, 22, 3.4, 9), stroke: 'fxWhite', width: 0.9, opacity: 0.8 },
  ],

  // ── the golden giant ─────────────────────────────────────────────────────
  /** Two hands pressed together in prayer, fingers up, the wrists at the origin. */
  p12PrayHands: [
    { d: 'M-0.3 4C-4.8 4 -5.6 0 -5.4 -4C-5.2 -9 -3.6 -14 -0.3 -15.8Z', fill: 'body', stroke: 'outline', width: 1.6 },
    { d: 'M0.3 4C4.8 4 5.6 0 5.4 -4C5.2 -9 3.6 -14 0.3 -15.8Z', fill: 'body', stroke: 'outline', width: 1.6 },
    { d: 'M0.3 4C4.8 4 5.6 0 5.4 -4C5.3 -7 4.6 -10 3.6 -12C3.8 -6 3 0 0.3 4Z', fill: 'outline', opacity: 0.2 },
    { d: 'M-4.8 -1Q-2.8 -3 -1.6 -6.6M4.8 -1Q2.8 -3 1.6 -6.6', stroke: 'outline', width: 0.9, opacity: 0.65 },
  ],
  /** A soft white radiance round praying hands. */
  p12PrayGlow: [
    { d: circle(0, 0, 24), fill: 'softWhite' },
    { d: rays(0, 0, 12, 8, 24), fill: 'fxWhite', opacity: 0.45 },
    { d: circle(0, 0, 9), fill: 'glowWhite' },
  ],
  /** The light the giant stands in: a golden haze, rays from behind its head. Its base is on the ground at the origin. */
  p12GiantGlow: [
    { d: ellipse(0, -150, 230, 190), fill: 'softGold', opacity: 0.45 },
    { d: rays(0, -232, 28, 70, 300), fill: 'softGold', opacity: 0.22 },
    { d: circle(0, -232, 90), fill: 'glowGold', opacity: 0.45 },
  ],
  /** The giant's ring of arms, fanned out from behind its shoulders, palms open. Its base is on the ground at the origin. */
  p12GiantArms: [
    { d: circle(0, RING_Y, RING_R + 4), stroke: 'fxGold', width: 4, opacity: 0.45 },
    { d: GIANT.arms, stroke: 'fxOrange', width: 13, opacity: 0.85 },
    { d: GIANT.arms, stroke: 'fxGold', width: 9 },
    { d: GIANT.arms, stroke: 'fxWhite', width: 2, opacity: 0.45 },
    { d: GIANT.fingers, stroke: 'fxOrange', width: 6.4, opacity: 0.85 },
    { d: GIANT.fingers, stroke: 'fxGold', width: 4 },
    { d: GIANT.palms, fill: 'fxGold', stroke: 'fxOrange', width: 2.6 },
    { d: GIANT.shine, stroke: 'fxWhite', width: 2, opacity: 0.6 },
  ],
  /** The giant itself: a calm face in a halo, its hands pressed together, seated on petals, all of light. Its base is on the ground at the origin. */
  p12GiantBody: [
    { d: circle(0, -236, 54), stroke: 'fxGold', width: 5, opacity: 0.8 },
    { d: circle(0, -236, 54), stroke: 'fxWhite', width: 1.6, opacity: 0.7 },
    { d: G_PETALS, fill: 'fxGold', stroke: 'fxOrange', width: 3, opacity: 0.6 },
    { d: G_ROBE, fill: 'softGold', opacity: 0.7 },
    { d: G_ROBE, fill: 'fxGold', stroke: 'fxOrange', width: 3.4, opacity: 0.38 },
    { d: G_ROBE_SHADE, fill: 'softOrange', opacity: 0.5 },
    { d: G_FOLDS, stroke: 'fxOrange', width: 3, opacity: 0.6 },
    { d: 'M-58 -168C-84 -146 -98 -90 -104 -30', stroke: 'fxWhite', width: 3, opacity: 0.5 },
    { d: G_HANDS, fill: 'fxGold', stroke: 'fxOrange', width: 3 },
    { d: G_HEAD, fill: 'fxGold', stroke: 'fxOrange', width: 3.4 },
    { d: 'M10 -264C30 -256 36 -236 30 -212C24 -204 16 -200 10 -200C24 -214 26 -242 10 -264Z', fill: 'fxOrange', opacity: 0.3 },
    { d: G_FACE, stroke: 'fxOrange', width: 3 },
    { d: circle(0, -246, 2.8), fill: 'fxOrange' },
    { d: 'M-22 -252Q-10 -262 6 -262', stroke: 'fxWhite', width: 2.6, opacity: 0.6 },
    { d: circle(0, -232, 34), fill: 'softWhite', opacity: 0.35 },
  ],
  /** One of the giant's arms reaching out, ten long along +x: stretch it with `sx`. */
  p12GiantLimb: [
    { d: 'M0 -12H10V12H0Z', fill: 'softGold' },
    { d: 'M0 -7H10V7H0Z', fill: 'fxOrange', opacity: 0.9 },
    { d: 'M0 -5H10V5H0Z', fill: 'fxGold' },
    { d: 'M0 -3.4H10V-1.8H0Z', fill: 'fxWhite', opacity: 0.55 },
  ],
  /** The giant's open palm, fingers up, from its middle: light given a hand's shape. */
  p12GiantPalm: [
    { d: circle(0, -6, 36), fill: 'softGold' },
    { d: PALM, stroke: 'fxOrange', width: 3.4 },
    { d: PALM, fill: 'fxGold' },
    { d: ellipse(0, 0, 12, 10), fill: 'glowWhite', opacity: 0.7 },
    { d: 'M-10 4Q-2 -2 10 2M-8 -6Q0 -10 8 -7M-12 -9Q-15 -4 -14 2', stroke: 'fxOrange', width: 1.3, opacity: 0.6 },
    { d: 'M-12 -24Q-10 -28 -8 -24M-2 -28Q0 -32 2 -28M8 -25Q10 -29 12 -25', stroke: 'fxWhite', width: 1.2, opacity: 0.7 },
  ],
  /** The palm print pressed into the ground, seen from the front. Its middle is on the ground. */
  p12PalmPrint: [
    { d: ellipse(0, 0, 30, 9), fill: 'softBlack' },
    { d: PRINT, stroke: 'fxWhite', width: 1.4, opacity: 0.3 },
    { d: PRINT, fill: 'fxBlack', opacity: 0.6 },
    { d: PRINT, fill: 'glowGold', opacity: 0.35 },
    { d: 'M-16 3Q0 9.4 16 3', stroke: 'outline', width: 1.1, opacity: 0.6 },
    { d: 'M-21 3L-28 5L-33 3M19 2L27 4.4L33 2.4M-8 7L-11 10M8 7L12 10M-24 -4L-30 -7M18 -6L25 -9', stroke: 'outline', width: 1, opacity: 0.55 },
  ],

  // ── small sparks of each colour, for particles ─────────────────────────
  /** A blue-white spark of static. */
  p12SparkBlue: [
    { d: star(4, 6, 1.6), fill: 'fxCyan', stroke: 'fxBlue', width: 0.8 },
    { d: star(4, 3, 0.9), fill: 'fxWhite' },
  ],
  /** A mote of orange-gold light drawn into the fist. */
  p12Ember: [
    { d: star(4, 4.6, 1.8, -90), fill: 'fxOrange', opacity: 0.8 },
    { d: circle(0, 0, 1.6), fill: 'fxGold' },
  ],
  /** A mote of golden light drifting up round the giant. */
  p12Mote: [
    { d: circle(0, 0, 3), fill: 'fxGold', opacity: 0.55 },
    { d: circle(0, 0, 1.4), fill: 'fxWhite' },
  ],
} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
