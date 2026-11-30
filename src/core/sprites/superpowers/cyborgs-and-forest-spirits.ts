/**
 * Sprite pack for the superpowers in ../../superpowers/cyborgs-and-forest-spirits.ts: a tower roof over a lit night city and a
 * cloak that turns it to glass, a green wireframe with code falling in the
 * dark and the cables that plug into it, a staircase under a tall window with a
 * finger gun and a star that goes out, a rainy bus stop under dripping trees
 * with a lamp and a big grey friend, a moonlit garden and the enormous tree a
 * dance grows, and an old misty forest full of small pale spirits with
 * rattling heads. Every name here starts with `p20`, so no two packs can pick
 * the same name.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail.
 */
import type { Shape } from '../../shapes';
import { circle, ellipse, noise, O, r2, spritePack, star, tilted } from '../../shape-kit';

/** An invisible speck: a corner for a gradient's box. */
const speck = (x: number, y: number): string => `M${x} ${y}h0.01v0.01h-0.01Z`;
/**
 * A path whose soft paint spans the box (x0, y0)..(x1, y1): its gradient is
 * strongest at the box's middle and fades to nothing at its edges, so scenery
 * drawn this way melts away at its outer reach instead of ending in a hard rim.
 */
const within = (d: string, x0: number, y0: number, x1: number, y1: number): string => d + speck(x0, y0) + speck(x1, y1);

// ── the rooftop and the cloak ────────────────────────────────────────────────

/**
 * The tower, seen from across the street, origin at the top corner of the
 * roof's edge: the roof runs off to the left, and the face drops sheer away
 * below to the street, a grid of windows, a few still lit, fading out before
 * it reaches the ground.
 */
const TOWER_W = 330;
const TOWER_H = 150;
const TOWER_FACE = `M${-TOWER_W} 6H0V${TOWER_H}H${-TOWER_W}Z`;
let towerDark = '';
let towerWarm = '';
let towerCold = '';
for (let col = 0; col < 19; col++) {
  for (let row = 0; row < 6; row++) {
    const x = -6 - col * 17;
    const y = 20 + row * 23;
    const pane = `M${x} ${y}h-10v14h10Z`;
    const lit = noise(col * 31 + row, 7);
    if (lit > 0.88) towerWarm += pane;
    else if (lit > 0.78) towerCold += pane;
    else towerDark += pane;
  }
}
/** Floor lines across the face, every other storey. */
const TOWER_FLOORS = Array.from({ length: 3 }, (_, i) => `M${-TOWER_W} ${r2(16 + i * 46)}h${TOWER_W}v1.2h${-TOWER_W}Z`).join('');

/**
 * A skyline of towers standing on the origin, with lit windows. `count`
 * towers from `x0`, each `step` apart, between `lo` and `hi` tall.
 */
function skyline(seed: number, x0: number, count: number, step: number, lo: number, hi: number): { towers: string; warm: string; cold: string; tops: string } {
  let towers = '';
  let warm = '';
  let cold = '';
  let tops = '';
  for (let i = 0; i < count; i++) {
    const x = x0 + i * step + 4 * noise(i, seed);
    const w = step * (0.62 + 0.3 * noise(i, seed + 1));
    const h = lo + (hi - lo) * noise(i, seed + 2);
    const crown = noise(i, seed + 3) > 0.6 ? 0.08 * h : 0;
    towers += `M${r2(x)} 0V${r2(-h)}h${r2(w * 0.3)}v${r2(-crown)}h${r2(w * 0.4)}v${r2(crown)}h${r2(w * 0.3)}V0Z`;
    tops += `M${r2(x + 0.8)} ${r2(-h + 0.6)}h${r2(w - 1.6)}v1.4h${r2(-w + 1.6)}Z`;
    for (let row = 0; row < 40; row++) {
      const y = -h + 6 + row * 9;
      if (y > -6) break;
      for (let c = 0; c < 3; c++) {
        const lit = noise(i * 97 + row * 7 + c, seed + 4);
        if (lit < 0.72) continue;
        const pane = `M${r2(x + 2 + c * (w - 4) / 3)} ${r2(y)}h${r2((w - 4) / 3 - 1.6)}v3.4h${r2(-((w - 4) / 3 - 1.6))}Z`;
        if (lit > 0.9) cold += pane;
        else warm += pane;
      }
    }
  }
  return { towers, warm, cold, tops };
}
/** The tower face, fading out downward and to the left from the roof's corner. */
const R = (d: string): string => within(d, -TOWER_W, -40, TOWER_W, 10);
const T = (d: string): string => within(d, -TOWER_W, -TOWER_H, TOWER_W, TOWER_H);

/** The city round the tower's foot: lower towers, brightly lit. */
const CITY_LOW = skyline(9, -40, 22, 24, 60, 190);
/** The far city behind it all, tall and faint, reaching up past the roof. */
const CITY_FAR = skyline(13, -340, 30, 30, 110, 350);

/** Each city fades out at its sides, its top and its base. */
const CL = (d: string): string => within(d, -70, -260, 530, 20);
const CF = (d: string): string => within(d, -370, -420, 590, 30);

/** Refraction bands that slide down the cloaked body: two wavy lines. */
const RIPPLE = [-3, 3].map((y) => `M-24 ${y}Q-18 ${y - 2.4} -12 ${y}T0 ${y}T12 ${y}T24 ${y}`).join('');

// ── the wireframe and the cables ─────────────────────────────────────────────

/** Latitude rings of a sphere the size of the body, seen a little from above. */
const LATITUDES = [-21, -13, -4.5, 4.5, 13, 21]
  .map((y) => {
    const rx = r2(Math.sqrt(26 * 26 - y * y));
    return ellipse(0, y, rx, r2(rx * 0.18));
  })
  .join('');
/** One meridian: a ring through the poles. Squeezed with `sx`, several make a turning globe. */
const MERIDIAN = ellipse(0, 0, 26, 26);

/** Two thick cables hanging from far above, their plugs at the origin. */
const CABLES = 'M-3.4 -5C-4 -30 -14 -44 -18 -70S-22 -120 -26 -170' + 'M3.4 -5C5 -34 0 -52 2 -80S8 -130 6 -170';
const PLUGS = 'M-6.4 -10H-0.8V1H-6.4Z' + 'M0.8 -10H6.4V1H0.8Z';

/** One glyph of the falling code: dots, bars and blocks, no letters. */
function glyph(kind: number, x: number, y: number): string {
  switch (kind) {
    case 0:
      return circle(x, y, 1.15);
    case 1:
      return `M${r2(x - 2)} ${r2(y - 0.7)}h4v1.4h-4Z`;
    case 2:
      return `M${r2(x - 0.7)} ${r2(y - 2)}h1.4v4h-1.4Z`;
    case 3:
      return circle(r2(x - 1.3), y, 0.85) + circle(r2(x + 1.3), y, 0.85);
    default:
      return `M${r2(x - 1.4)} ${r2(y - 1.4)}h2.8v2.8h-2.8Z`;
  }
}
/** A column of falling code, its head at the origin and its tail fading up behind it. */
function codeColumn(seed: number): { bright: string; mid: string; dim: string; head: string } {
  let bright = '';
  let mid = '';
  let dim = '';
  for (let i = 1; i < 18; i++) {
    const g = glyph(Math.floor(noise(i, seed) * 5), 0, -i * 7.5);
    if (i < 5) bright += g;
    else if (i < 10) mid += g;
    else dim += g;
  }
  return { bright, mid, dim, head: glyph(Math.floor(noise(0, seed) * 5), 0, 0) };
}
const CODE_A = codeColumn(61);
const CODE_B = codeColumn(73);

/** Corner brackets framing it, like a sight on a screen. */
const BRACKETS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
]
  .map(([sx, sy]) => `M${sx! * 40} ${sy! * 28}V${sy! * 38}H${sx! * 30}`)
  .join('');
/** Little readouts beside it: rows of bars of different lengths. */
const READOUT = [0, 1, 2, 3, 4].map((i) => `M44 ${-24 + i * 4}h${r2(4 + 12 * noise(i, 88))}v1.6h${r2(-(4 + 12 * noise(i, 88)))}Z`).join('');

/** A floor of green grid lines running off into the dark behind it, the origin at its near middle, all of it above the ground line. */
const GRID_FLOOR =
  Array.from({ length: 13 }, (_, i) => {
    const x = -150 + i * 25;
    return `M${r2(x * 0.35)} -22L${x} 0`;
  }).join('') +
  [-22, -20, -17, -12.5, -7, 0]
    .map((y) => {
      const w = r2(150 * (0.35 + (0.65 * (y + 22)) / 22));
      return `M${-w} ${y}H${w}`;
    })
    .join('');

// ── the finger gun, the staircase and the star ───────────────────────────────

/** A hand made into a gun: a round fist at the origin, the first finger along +x, the thumb cocked up. */
const GUN_FIST = 'M-5 -1.6C-5 -4.8 -2.8 -6 0.4 -6H3C5 -6 6.2 -4.6 6.2 -3V2.6C6.2 4.8 4.6 6 2.4 6H-1.4C-3.8 6 -5 4.4 -5 2Z';
const GUN_FINGER = 'M2.6 -6H15C17 -6 18.2 -5 18.2 -3.9C18.2 -2.8 17 -1.8 15 -1.8H2.6Z';
const GUN_THUMB = 'M-3.8 -4.4L-3 -12.4C-2.8 -14.4 0 -14.6 0.4 -12.6L1.8 -5Z';
const GUN_CURLS = 'M1.4 -0.4Q4.2 0.4 6 -0.4M1.4 2.8Q4.2 3.6 5.8 2.8M15.6 -5.2Q17.2 -4.6 17.4 -3.6';
const GUN_SHADE = 'M-5 1.6C-5 4.4 -3.8 6 -1.4 6H2.4C4.6 6 6.2 4.8 6.2 2.6V1.4C4 3.8 -1.6 4 -5 1.6Z';

/** A thin curl of smoke. */
const WISP = 'M0 0C-3.4 -4 3.4 -7.6 0 -12C-3.2 -16 2.6 -19.4 0.4 -23';

/**
 * A grand staircase coming down from the left to the floor it ends on, origin
 * on the floor at the foot of the last step: four broad steps, each 26 deep and
 * 10 high, then a landing running off to the left.
 */
const STEP_W = 26;
const STEP_H = 10;
const STAIR_MASS = `M-13 0V-10H-39V-20H-65V-30H-91V-40H-260V0Z`;
/** The staircase and its banister fade out at their far ends and below the floor. */
const S = (d: string): string => within(d, -270, -100, 270, 80);
const STAIR_NOSES = [0, 1, 2, 3, 4]
  .map((k) => (k === 0 ? `M-13 -1.4H260V0H-13Z` : `M${-13 - STEP_W * k} ${-STEP_H * k - 1.4}H${k === 4 ? -260 : 13 - STEP_W * k}V${-STEP_H * k}H${-13 - STEP_W * k}Z`))
  .join('');
const STAIR_RISERS = [1, 2, 3, 4].map((k) => `M${13 - STEP_W * k} ${-STEP_H * k}h1.6v${STEP_H}h-1.6Z`).join('');
/** A carpet runner down the middle of the steps, seen from the front. */
const STAIR_CARPET = `M-200 -40H-91V-30H-65V-20H-39V-10H-13V0H40V3H-16V-7H-42V-17H-68V-27H-94V-37H-200Z`;
/** The banister, sloping down with the steps, on turned posts. */
const BANISTER = `M-250 -82H-104L-4 -42H26`;
const BALUSTERS = Array.from({ length: 15 }, (_, i) => {
  const x = -230 + i * 17;
  const top = x < -104 ? -82 : x < -4 ? -82 + (40 * (x + 104)) / 100 : -42;
  const foot = x < -91 ? -40 : x < -13 ? -STEP_H * Math.ceil((-x - 13) / STEP_W) : 0;
  return `M${r2(x - 0.9)} ${r2(top)}h1.8V${foot}h-1.8Z`;
}).join('');
const NEWEL = 'M18 -50h12v50h-12Z';

/** A tall arched window, origin at the middle of its sill, its glass full of the sky before dawn. */
/** The window glows round its arch and fades away below and to the sides. */
const W = (d: string): string => within(d, -70, -320, 70, 20);
const WIN_OUTER = 'M-46 0V-170C-46 -206 -22 -226 0 -226C22 -226 46 -206 46 -170V0Z';
const WIN_GLASS = 'M-40 -4V-170C-40 -200 -20 -220 0 -220C20 -220 40 -200 40 -170V-4Z';
const WIN_BARS = 'M-1.2 -220h2.4V-4h-2.4Z' + [-40, -80, -120, -160].map((y) => `M-40 ${y - 1.2}H40V${y + 1.2}H-40Z`).join('');

// ── rain, an umbrella, trees and a big grey friend ───────────────────────────

/** Slanting rain across a whole wide shot, origin at the top centre, reaching down to the ground 196 below it and no further. Two drawings to flick between. */
function rain(seed: number): string {
  let d = '';
  for (let i = 0; i < 90; i++) {
    const x = -230 + 460 * noise(i, seed);
    const y = 176 * noise(i, seed + 1);
    const len = 9 + 9 * noise(i, seed + 2);
    d += `M${r2(x)} ${r2(y)}l${r2(-len * 0.18)} ${r2(len)}`;
  }
  return d;
}

/** Clumps of leaves in a band, origin at the middle of the band's lower edge. */
function foliage(seed: number, count: number, spread: number, lift: number, size: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = -spread + ((2 * spread) / (count - 1)) * i + 10 * (noise(i, seed) - 0.5);
    const y = -lift - 26 * noise(i, seed + 1);
    const r = size * (0.7 + 0.5 * noise(i, seed + 2));
    d += ellipse(r2(x), r2(y), r2(r * 1.3), r2(r * 0.72));
  }
  return d;
}
/** Great dark trees overhead: three layers of leaves and the boughs that hold them. */
const CANOPY_FAR = foliage(11, 16, 250, 44, 30);
const CANOPY_MID = foliage(17, 15, 240, 20, 26);
const CANOPY_NEAR = foliage(23, 13, 250, 0, 22);
/** Leaves hanging off the lower edge, each a drop of a shape: where the water gathers. */
const HANGING = Array.from({ length: 16 }, (_, i) => {
  const x = -230 + i * 30 + 10 * noise(i, 31);
  const y = 14 + 10 * noise(i, 37);
  return `M${r2(x)} ${r2(y - 9)}Q${r2(x + 4)} ${r2(y - 2)} ${r2(x)} ${r2(y)}Q${r2(x - 4)} ${r2(y - 2)} ${r2(x)} ${r2(y - 9)}Z`;
}).join('');
const BOUGHS = 'M-250 -40Q-170 -20 -110 0Q-90 6 -70 4M250 -48Q170 -24 120 -4Q96 4 76 2M-110 0Q-120 10 -140 14M120 -4Q134 8 150 10';
/** The trunks of those trees, standing on the origin at either side, rising into the leaves. */
const TRUNKS = 'M-214 0C-206 -60 -208 -130 -200 -190L-176 -190C-180 -130 -180 -60 -186 0Z' + 'M196 0C190 -60 192 -130 186 -190L212 -190C206 -130 210 -60 218 0Z';
const TRUNK_BARK = 'M-204 -20C-200 -70 -200 -120 -194 -170M-194 -40C-192 -90 -192 -130 -188 -160M206 -20C200 -70 200 -120 198 -170M200 -40C198 -90 200 -130 196 -160';

/** An open black umbrella, held at the handle (the origin). */
const UMB_CANOPY = 'M-34 -36Q-31 -57 0 -60Q31 -57 34 -36Q25.5 -42 17 -36Q8.5 -42 0 -36Q-8.5 -42 -17 -36Q-25.5 -42 -34 -36Z';
const UMB_SHADOW = 'M-34 -36Q-25.5 -42 -17 -36Q-8.5 -42 0 -36Q8.5 -42 17 -36Q25.5 -42 34 -36Q30 -44 20 -48Q0 -50 -20 -48Q-30 -44 -34 -36Z';
const UMB_RIBS = 'M0 -60Q-12 -52 -17 -36M0 -60Q12 -52 17 -36M0 -60Q-24 -54 -34 -36M0 -60Q24 -54 34 -36';
const UMB_SHAFT = 'M0 -60V2Q0 7 -4.6 7Q-8.4 7 -8.4 3.4';

/** The same umbrella furled, held at the handle. */
const FURLED = 'M0 -50L3.4 -40L4 -14Q4 -9 0 -8Q-4 -9 -4 -14L-3.4 -40Z';
const FURLED_STRAP = 'M-3.8 -24L3.8 -22';

/** Moves every point of a path made only of absolute coordinate pairs down by `dy`. */
const lift = (d: string, dy: number): string => {
  let i = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (n) => (i++ % 2 === 1 ? String(r2(Number(n) + dy)) : n));
};
/** A big leaf lying over the top of its head, in body coordinates, so it can be worn. */
const LEAF_Y = -24.6;
const LEAF = lift('M-27 2C-24 -8 -11 -12 0 -12C12 -12 25 -8 29 1C20 5 8 6 -1 5C-11 5 -20 5 -27 2Z', LEAF_Y);
const LEAF_UNDER = lift('M-27 2C-20 5 -11 5 -1 5C8 6 20 5 29 1C20 1 8 2 -1 1C-11 1 -20 1 -27 2Z', LEAF_Y);
const LEAF_VEINS = lift('M-24 1.4Q0 -5 26 0M-12 -0.4L-16 -6M-2 -1.6L-4 -9M8 -1.6L9 -9M17 -0.6L20 -6', LEAF_Y);
const LEAF_STEM = lift('M0 -11Q-2 -16 1 -19', LEAF_Y);
const LEAF_SHINE = lift('M-18 -4Q-10 -9 0 -9.6', LEAF_Y);

/** A big soft grey friend, standing on the origin, much taller than it: a furry flank and a pale belly. */
const FRIEND = 'M-60 0C-74 -50 -66 -110 -30 -138C-6 -156 30 -152 52 -126C74 -100 80 -50 70 0Z';
const FRIEND_SHADE = 'M-60 0C-72 -44 -66 -96 -42 -126C-56 -90 -56 -40 -44 0Z';
const FRIEND_BELLY = 'M12 -14C4 -44 12 -86 36 -98C58 -86 66 -46 60 -14C50 -4 22 -4 12 -14Z';
/** Tufts of fur all round its edge. */
const FRIEND_FUR = [
  [-66, -70],
  [-62, -40],
  [-58, -104],
  [-30, -138],
  [8, -152],
  [44, -134],
  [66, -100],
  [74, -60],
  [72, -24],
]
  .map(([x, y]) => `M${x! - 3} ${y! + 2}l${x! < 0 ? -5 : 5} -2l${x! < 0 ? 4 : -4} -3`)
  .join('');
/** Its fur standing on end: a spiky ring round a body the size of it. */
const BRISTLE = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2;
  const r0 = 27;
  const r1 = 33 + 3 * noise(i, 51);
  return `M${r2(r0 * Math.cos(a))} ${r2(r0 * Math.sin(a))}L${r2(r1 * Math.cos(a + 0.05))} ${r2(r1 * Math.sin(a + 0.05))}`;
}).join('');

/** A crown of water flung off a surface, origin at the point it struck. */
const SPLASH = 'M-1 0Q-6 -4 -9 -9M1 0Q6 -4 9 -9M0 -1V-10';
/** A great sheet of water pouring down, origin at its foot: many long streaks. */
const TORRENT = Array.from({ length: 26 }, (_, i) => {
  const x = -46 + 92 * (i / 25) + 4 * (noise(i, 71) - 0.5);
  const top = -150 + 40 * noise(i, 73);
  return `M${r2(x)} ${r2(top)}L${r2(x - 3)} ${r2(-4 - 10 * noise(i, 79))}`;
}).join('');
/** Water running off the rim of the umbrella either side and down to the ground, origin at the handle. */
const CASCADE = 'M-34 -36Q-42 -20 -44 26M-28 -38Q-36 -18 -36 26M34 -36Q42 -20 44 26M28 -38Q36 -18 36 26';

/** A street lamp on a pole, standing on the origin. */
const LAMP_POLE = 'M-2 0V-118Q-2 -124 4 -124H16';

// ── the growing dance ────────────────────────────────────────────────────────

/** A shoot just out of the ground: two round leaves on a short stem. */
const SPROUT_LEAVES = 'M0 -8C-2 -13 -9 -14 -11 -10C-8 -6 -3 -6 0 -8Z' + 'M0 -8C2 -14 10 -15 11 -11C9 -6 3 -6 0 -8Z';
/** A sapling, standing on the origin, about 44 tall, with leaves up its stem. */
const SHOOT_STEM = 'M0 0C-3 -12 4 -22 0 -32C-2 -38 1 -42 2 -44';
const SHOOT_LEAVES =
  'M1 -14C6 -18 11 -16 12 -12C8 -10 4 -11 1 -14Z' +
  'M-1 -24C-6 -28 -11 -26 -12 -22C-8 -20 -4 -21 -1 -24Z' +
  'M1 -34C5 -39 10 -38 11 -34C7 -31 3 -32 1 -34Z' +
  'M2 -44C0 -49 4 -52 7 -50C7 -46 5 -44 2 -44Z';

/**
 * One enormous tree, standing on the origin, about 300 tall: a trunk of
 * strands twisted together, roots flaring into the ground, and a great
 * billowing crown lit by the moon from the upper right.
 */
const TRUNK =
  'M-34 0C-20 -34 -30 -80 -14 -128C-26 -150 -52 -168 -80 -182L-72 -192C-46 -180 -24 -166 -8 -148C-6 -170 -14 -196 -6 -224L8 -224C4 -196 10 -172 10 -150C26 -168 52 -184 80 -194L86 -184C58 -170 32 -152 18 -126C32 -80 22 -34 36 0Z';
const ROOTS = 'M-34 0C-50 -8 -70 -4 -88 4H-22ZM36 0C52 -8 74 -4 92 4H24ZM-10 0C-14 -6 -24 -6 -30 4H-6Z';
const TRUNK_SHADE = 'M-34 0C-20 -34 -30 -80 -14 -128C-6 -90 -12 -40 -2 0Z';
const TRUNK_TWIST = 'M-24 -8C-10 -40 -22 -80 -4 -120M2 -6C-6 -40 6 -84 -2 -130M20 -10C10 -44 22 -90 6 -128M-2 -150C-6 -170 0 -196 0 -214';
/** Billowing clumps round an ellipse: the crown. */
function crown(seed: number, count: number, cx: number, cy: number, rx: number, ry: number, size: number): string {
  let d = ellipse(cx, cy, r2(rx * 0.85), r2(ry * 0.85));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.3 * noise(i, seed);
    const x = cx + Math.cos(a) * rx + 10 * (noise(i, seed + 1) - 0.5);
    const y = cy + Math.sin(a) * ry + 10 * (noise(i, seed + 2) - 0.5);
    d += circle(r2(x), r2(y), r2(size * (0.75 + 0.45 * noise(i, seed + 3))));
  }
  return d;
}
const CROWN = crown(23, 18, 0, -214, 118, 72, 44);
/** The lower, shaded lobes of the crown. */
const CROWN_SHADE = crown(31, 9, -12, -178, 96, 34, 34);
/** The moonlit lobes, up and to the right. */
const CROWN_LIT = crown(29, 9, 26, -250, 70, 36, 28);
const CROWN_RIM = crown(37, 6, 46, -264, 52, 24, 20);

/** Rows of fresh-dug earth, origin at the middle of the front row. */
const FURROWS = [0, -7, -13]
  .map((y, i) => {
    const w = 120 - 16 * i;
    return `M${-w} ${y + 2}Q${-w + 8} ${y - 6} ${-w + 20} ${y - 6}H${w - 20}Q${w - 8} ${y - 6} ${w} ${y + 2}Z`;
  })
  .join('');
const FURROW_TOPS = [0, -7, -13].map((y, i) => `M${-100 + 16 * i} ${y - 5.4}H${100 - 16 * i}`).join('');

/** A low line of dark trees along the far edge of the fields, standing on the origin. */
let treeline = 'M-300 0';
for (let i = 0; i <= 24; i++) {
  const x = -300 + i * 25;
  treeline += `Q${x + 6} ${r2(-30 - 26 * noise(i, 91))} ${x + 12.5} ${r2(-14 - 10 * noise(i, 93))}T${x + 25} -8`;
}
treeline += 'V0H-300Z';
/** The far trees and the garden rows fade out at their ends. */
const TL = (d: string): string => within(d, -310, -90, 310, 70);
const GR = (d: string): string => within(d, -135, -40, 135, 30);

// ── the forest spirits ───────────────────────────────────────────────────────

/** A small, pale body standing on the origin, stubby arms, the neck at y = -13. */
const SPIRIT_BODY = 'M-4.4 0Q-5.6 -7 -3.4 -12.2Q0 -14.4 3.4 -12.2Q5.6 -7 4.4 0Z';
const SPIRIT_ARMS = 'M-3.6 -10Q-7 -8.4 -7.6 -5M3.6 -10Q7 -8.4 7.6 -5';
const SPIRIT_LEGS = 'M-2.2 0V2.6M2.2 0V2.6';
/** A big lumpy head on its neck (the origin): wider than tall, dented, never quite round. */
const SPIRIT_HEAD_A = 'M-1 0.6C-8.4 1 -11.4 -4 -11 -8.6C-10.6 -13.6 -6.4 -17.6 -0.6 -17.4C4.4 -18.2 10.4 -15 10.8 -9.4C11.4 -4 7.4 0.4 -1 0.6Z';
const SPIRIT_HEAD_B = 'M0.4 0.6C-7 0.8 -10 -3 -10.4 -7.4C-10.8 -12.4 -7.6 -15.6 -3.4 -16.4C-1 -18.8 4 -18.4 6.4 -15.6C10 -14 11 -10 10.2 -6.4C9.2 -1.8 5.6 0.6 0.4 0.6Z';
/** Three dark holes: two eyes and a mouth, set a little askew. */
const SPIRIT_HOLES_A = tilted(-4.6, -10, 1.3, 2.4, 14) + tilted(3.6, -10.4, 1.2, 2.2, -10) + ellipse(-0.6, -4.2, 0.9, 1.5);
const SPIRIT_HOLES_B = tilted(-3.8, -9.4, 1.2, 2.5, -8) + tilted(4.2, -9.2, 1.4, 2, 16) + ellipse(0.8, -3.8, 1.2, 1);
/** Short marks either side of a rattling head. */
const RATTLE = 'M-12 -10L-16 -12M-12 -6L-16.6 -6M12 -10L16 -12M12 -6L16.6 -6';

/** A great mossy trunk standing on the origin, its roots spreading over the ground. */
const BIG_TRUNK = 'M-26 0C-20 -40 -24 -120 -18 -240H22C20 -120 18 -40 30 0Z';
const BIG_ROOTS = 'M-26 0C-40 -6 -58 -4 -76 0ZM30 0C46 -8 66 -4 84 0ZM-6 0C-10 -4 -18 -2 -22 0Z';
const BIG_BARK = 'M-14 -10C-10 -60 -14 -140 -10 -230M4 -20C6 -80 2 -150 6 -230M18 -8C14 -50 14 -110 14 -200';
const BIG_MOSS = 'M-26 0C-22 -20 -24 -50 -22 -80C-16 -60 -14 -30 -12 0Z' + 'M-76 0C-60 -4 -44 -4 -30 0Z' + 'M30 0C28 -14 26 -30 24 -44C32 -30 34 -14 40 0Z';

/** A great trunk fades out up into the canopy and at its roots' ends. */
const BT = (d: string): string => within(d, -100, -270, 100, 150);
/** The far forest and the floor fade out on every side. */
const FF = (d: string): string => within(d, -300, -360, 300, 60);
const FL = (d: string): string => within(d, -310, -70, 310, 70);
/** Far trunks in the mist, standing on the origin. */
const FAR_TRUNKS = Array.from({ length: 9 }, (_, i) => {
  const x = -260 + i * 64 + 20 * noise(i, 101);
  const w = 8 + 10 * noise(i, 103);
  return `M${r2(x - w)} 0L${r2(x - w * 0.8)} -320H${r2(x + w * 0.8)}L${r2(x + w)} 0Z`;
}).join('');

/** Fern fronds at the front, standing on the origin. */
const FERNS = Array.from({ length: 7 }, (_, i) => {
  const x = -240 + i * 80 + 20 * noise(i, 107);
  const lean = i % 2 === 0 ? 1 : -1;
  let d = `M${r2(x)} 0Q${r2(x + 8 * lean)} -18 ${r2(x + 22 * lean)} -26`;
  for (let j = 1; j < 5; j++) {
    const px = x + 5 * j * lean;
    const py = -5 * j;
    d += `M${r2(px)} ${r2(py)}l${r2(-5 * lean)} -5M${r2(px)} ${r2(py)}l${r2(6 * lean)} 1`;
  }
  return d;
}).join('');

const sprites = {
  // ── the rooftop and the cloak ──
  /** The tower seen from across the street, origin at the top corner of the roof's edge. */
  p20Tower: [
    { d: T(TOWER_FACE), fill: 'softBlack' },
    { d: T(TOWER_FACE), fill: 'softBlack' },
    { d: T(TOWER_FACE), fill: 'softBlue', opacity: 0.35 },
    { d: T(TOWER_FLOORS), fill: 'softCyan', opacity: 0.25 },
    { d: T(towerDark), fill: 'softBlue', opacity: 0.45 },
    { d: T(towerCold), fill: 'softCyan', opacity: 0.85 },
    { d: T(towerWarm), fill: 'softGold' },
    // Light from the city below catching the edge of the face.
    { d: T(`M-3 6H0V${TOWER_H}H-3Z`), fill: 'softCyan' },
    // The roof's lip: a concrete coping, lit along its top.
    { d: T(`M${-TOWER_W} 0H1.6V7H${-TOWER_W}Z`), fill: 'softGrey' },
    { d: T(`M${-TOWER_W} 0H1.6V7H${-TOWER_W}Z`), fill: 'softGrey' },
    { d: T(`M${-TOWER_W} 0H1.6V7H${-TOWER_W}Z`), stroke: 'softBlack', width: O },
    { d: T(`M${-TOWER_W} 1.2H1V2.6H${-TOWER_W}Z`), fill: 'softWhite', opacity: 0.8 },
  ],
  /** The roof it stands on: a concrete coping running off to the left from the edge at the origin, all of it above the ground line. */
  p20RoofLip: [
    { d: R(`M${-TOWER_W} -7H1.6V0H${-TOWER_W}Z`), fill: 'softGrey' },
    { d: R(`M${-TOWER_W} -7H1.6V0H${-TOWER_W}Z`), fill: 'softGrey' },
    // A vent and an aerial further back on the roof.
    { d: R('M-150 -7V-26H-118V-7ZM-86 -7V-60H-84V-7ZM-96 -40H-74V-38H-96Z'), fill: 'softBlack' },
    { d: R('M-150 -26H-118V-23H-150Z'), fill: 'softCyan', opacity: 0.5 },
    { d: circle(-85, -62, 1.6), fill: 'fxRed' },
    { d: R(`M${-TOWER_W} -7H1.6V0H${-TOWER_W}Z`), stroke: 'softBlack', width: O },
    { d: R(`M${-TOWER_W} -5.8H1V-4.4H${-TOWER_W}Z`), fill: 'softWhite', opacity: 0.8 },
    // Light from the city below catching the edge.
    { d: R('M-3 -7H1.6V0H-3Z'), fill: 'softCyan' },
  ],
  /** The glow of the city far below, welling up past the roof's edge (the origin). */
  p20EdgeGlow: [
    { d: within('M-10 0a140 70 0 0 1 280 0Z', -10, -70, 270, 70), fill: 'softCyan', opacity: 0.4 },
    { d: within('M20 0a100 34 0 0 1 200 0Z', 20, -34, 220, 34), fill: 'softGold', opacity: 0.35 },
  ],
  /** The city round the tower's foot, standing on the origin: lit towers in a glowing haze. */
  p20CityLow: [
    { d: ellipse(200, -60, 300, 60), fill: 'softCyan', opacity: 0.4 },
    { d: CL(CITY_LOW.towers), fill: 'softBlack' },
    { d: CL(CITY_LOW.towers), fill: 'softBlue', opacity: 0.55 },
    { d: CL(CITY_LOW.towers), stroke: 'softCyan', width: 0.8, opacity: 0.5 },
    { d: CL(CITY_LOW.tops), fill: 'softCyan', opacity: 0.7 },
    { d: CL(CITY_LOW.warm), fill: 'softGold' },
    { d: CL(CITY_LOW.cold), fill: 'softCyan' },
    { d: ellipse(200, -30, 320, 30), fill: 'softGold', opacity: 0.3 },
  ],
  /** The far city behind everything, tall and faint, standing on the origin. */
  p20CityFar: [
    { d: CF(CITY_FAR.towers), fill: 'softBlue', opacity: 0.3 },
    { d: CF(CITY_FAR.towers), stroke: 'softCyan', width: 0.7, opacity: 0.25 },
    { d: CF(CITY_FAR.warm), fill: 'softGold', opacity: 0.45 },
    { d: CF(CITY_FAR.cold), fill: 'softCyan', opacity: 0.55 },
  ],
  /** The edge of a cloaked body: a cyan rim with light bent a hair off it, and a glassy shine. */
  p20CloakEdge: [
    { d: circle(0, 0, 27), stroke: 'softCyan', width: 5 },
    { d: circle(0, 0, 26.2), stroke: 'fxCyan', width: 1.3, opacity: 0.9 },
    { d: circle(1.6, -1.2, 25.4), stroke: 'fxWhite', width: 0.7, opacity: 0.6 },
    { d: circle(-1.4, 1, 25.8), stroke: 'fxPink', width: 0.6, opacity: 0.35 },
    { d: 'M-17 -14Q-10 -21 -2 -22', stroke: 'fxWhite', width: 2, opacity: 0.55 },
    { d: 'M14 16Q19 10 20 4', stroke: 'fxCyan', width: 1.2, opacity: 0.6 },
  ],
  /** Refraction bands rippling down through the cloak. Squeeze them with `sx` near the top and bottom. */
  p20Ripple: [
    { d: RIPPLE, stroke: 'beamCyan', width: 2.6 },
    { d: RIPPLE, stroke: 'fxWhite', width: 0.6, opacity: 0.6 },
  ],
  /** A thin line of light rushing past: a falling body's speed. */
  p20Rush: [
    { d: 'M-0.7 -14H0.7V14H-0.7Z', fill: 'softCyan' },
    { d: 'M-0.25 -9H0.25V9H-0.25Z', fill: 'fxWhite', opacity: 0.7 },
  ],

  // ── the wireframe and the cables ──
  /** The body's outline as a glowing green wire. */
  p20WireRing: [
    { d: circle(0, 0, 26), stroke: 'softGreen', width: 7 },
    { d: circle(0, 0, 26), stroke: 'fxGreen', width: 1.6 },
    { d: circle(0, 0, 26), stroke: 'fxWhite', width: 0.5, opacity: 0.7 },
  ],
  /** The wire's latitude rings. */
  p20WireLat: [
    { d: LATITUDES, stroke: 'fxGreen', width: 2.4, opacity: 0.25 },
    { d: LATITUDES, stroke: 'fxGreen', width: 0.9 },
  ],
  /** One meridian of the wire: squeeze it with `sx` to turn the globe. */
  p20WireMeridian: [
    { d: MERIDIAN, stroke: 'fxGreen', width: 2.4, opacity: 0.22 },
    { d: MERIDIAN, stroke: 'fxGreen', width: 0.9, opacity: 0.95 },
  ],
  /** A scan line: a bar of green light with a white core, in a green haze. */
  p20ScanLine: [
    { d: 'M-52 -14H52V14H-52Z', fill: 'softGreen' },
    { d: 'M-44 -3.6H44V3.6H-44Z', fill: 'beamGreen' },
    { d: 'M-34 -0.5H34V0.5H-34Z', fill: 'fxWhite', opacity: 0.85 },
    { d: 'M-44 -1.4H-36V1.4H-44ZM36 -1.4H44V1.4H36Z', fill: 'fxGreen' },
  ],
  /** A column of falling code, its bright head at the origin. */
  p20CodeA: [
    { d: CODE_A.dim, fill: 'fxGreen', opacity: 0.25 },
    { d: CODE_A.mid, fill: 'fxGreen', opacity: 0.55 },
    { d: CODE_A.bright, fill: 'fxGreen', opacity: 0.9 },
    { d: circle(0, 0, 4.2), fill: 'glowGreen' },
    { d: CODE_A.head, fill: 'fxWhite' },
  ],
  p20CodeB: [
    { d: CODE_B.dim, fill: 'fxGreen', opacity: 0.25 },
    { d: CODE_B.mid, fill: 'fxGreen', opacity: 0.55 },
    { d: CODE_B.bright, fill: 'fxGreen', opacity: 0.9 },
    { d: circle(0, 0, 4.2), fill: 'glowGreen' },
    { d: CODE_B.head, fill: 'fxWhite' },
  ],
  /** One loose glyph, glowing. */
  p20Glyph: [
    { d: circle(0, 0, 4), fill: 'glowGreen' },
    { d: glyph(3, 0, 0), fill: 'fxWhite' },
  ],
  /** Corner brackets and readouts framing it, like a sight on a screen. */
  p20Brackets: [
    { d: BRACKETS, stroke: 'softGreen', width: 4 },
    { d: BRACKETS, stroke: 'fxGreen', width: 1.3 },
    { d: READOUT, fill: 'fxGreen', opacity: 0.75 },
  ],
  /** A floor of green grid lines running off into the dark. */
  p20GridFloor: [
    { d: within('M-150 0a150 22 0 0 1 300 0Z', -150, -22, 150, 22), fill: 'softGreen', opacity: 0.35 },
    { d: GRID_FLOOR, stroke: 'fxGreen', width: 0.8, opacity: 0.5 },
  ],
  /** Green light in its eyes as it boots. */
  p20EyeGlow: [{ d: circle(-10.4, -2.5, 7.5) + circle(10.4, -2.5, 7.5), fill: 'softGreen', opacity: 0.7 }],
  /** Two thick cables from far above, their plugs at the origin, a green light on each. */
  p20Cables: [
    { d: CABLES, stroke: 'outline', width: 5 },
    { d: CABLES, stroke: 'fxGrey', width: 3 },
    { d: CABLES, stroke: 'fxWhite', width: 0.8, opacity: 0.4 },
    { d: PLUGS, fill: 'metal', stroke: 'outline', width: 1.2 },
    { d: 'M-6.4 -4H-0.8M0.8 -4H6.4', stroke: 'metalShade', width: 1.2 },
    { d: circle(-3.6, -7, 1.2) + circle(3.6, -7, 1.2), fill: 'fxGreen' },
  ],

  // ── the finger gun, the staircase and the star ──
  /** A hand made into a gun, the first finger pointing along +x, the thumb cocked. */
  p20FingerGun: [
    { d: GUN_THUMB, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: GUN_FINGER, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: GUN_FIST, fill: 'body', stroke: 'outline', width: 1.4 },
    { d: GUN_SHADE, fill: 'shade', opacity: 0.8 },
    { d: GUN_FIST, stroke: 'outline', width: 1.4 },
    { d: GUN_CURLS, stroke: 'outline', width: 0.9, opacity: 0.6 },
    { d: 'M4 -4.8H13.6', stroke: 'fxWhite', width: 1, opacity: 0.55 },
    { d: 'M-1.8 -11.6L-1.3 -7', stroke: 'fxWhite', width: 0.9, opacity: 0.5 },
  ],
  /** A single star in the sky before dawn: a soft haze, a bright heart, long fine rays. */
  p20Star: [
    { d: circle(0, 0, 16), fill: 'softWhite', opacity: 0.55 },
    { d: circle(0, 0, 6.5), fill: 'glowWhite' },
    { d: 'M-15 -0.45H15V0.45H-15Z', fill: 'beamWhite' },
    { d: star(4, 8.4, 1.3), fill: 'fxWhite', stroke: 'fxCyan', width: 0.5 },
    { d: star(4, 4.4, 0.9, -45), fill: 'fxWhite', opacity: 0.7 },
    { d: circle(0, 0, 1.4), fill: 'fxWhite' },
  ],
  /** A thin blue-grey curl of smoke. */
  p20Wisp: [
    { d: WISP, stroke: 'fxBlue', width: 2.8, opacity: 0.3 },
    { d: WISP, stroke: 'fxGrey', width: 1.2, opacity: 0.8 },
  ],
  /** A grand staircase coming down from the left, origin on the floor at the foot of the last step. */
  p20Stairs: [
    { d: S(STAIR_MASS), fill: 'softGrey' },
    { d: S(STAIR_MASS), fill: 'softGrey' },
    { d: S(STAIR_MASS), fill: 'softBlue', opacity: 0.45 },
    { d: S(STAIR_MASS), fill: 'softBlack', opacity: 0.4 },
    { d: S(STAIR_RISERS), fill: 'softBlack', opacity: 0.6 },
    { d: S(STAIR_CARPET), fill: 'softRed', opacity: 0.8 },
    { d: S(STAIR_NOSES), fill: 'softWhite', opacity: 0.8 },
    { d: S(STAIR_MASS), stroke: 'softBlack', width: O },
  ],
  /** The banister along the far side of the stairs, on turned posts. */
  p20Banister: [
    { d: S(BALUSTERS), fill: 'softGrey', opacity: 0.8 },
    { d: S(BANISTER), stroke: 'softBlack', width: 4.4 },
    { d: S(BANISTER), stroke: 'softBrown', width: 2.8 },
    { d: NEWEL, fill: 'fxBrown', stroke: 'outline', width: 1.2 },
    { d: 'M17 -53h14v4h-14Z', fill: 'fxBrown', stroke: 'outline', width: 1.2 },
  ],
  /** A tall arched window, its glass full of the sky before dawn. */
  p20Window: [
    { d: W(WIN_OUTER), fill: 'softBlack' },
    { d: W(WIN_OUTER), stroke: 'softGrey', width: O },
    { d: W(WIN_GLASS), fill: 'softBlue', opacity: 0.8 },
    { d: ellipse(0, -10, 50, 60), fill: 'softGold', opacity: 0.4 },
    { d: ellipse(0, -150, 40, 70), fill: 'softPurple', opacity: 0.3 },
    { d: W(WIN_BARS), fill: 'softBlack' },
    { d: W('M-34 -168C-32 -196 -16 -212 -4 -214'), stroke: 'softWhite', width: 1.4, opacity: 0.6 },
  ],
  /** A shaft of pale light falling from the window: lies flat, turn it with `rot`. */
  p20Shaft: [{ d: 'M-90 -14H90V14H-90Z', fill: 'beamWhite', opacity: 0.22 }],

  // ── rain, an umbrella, trees and a big grey friend ──
  p20RainA: [
    { d: rain(41), stroke: 'drop', width: 1.1, opacity: 0.75 },
    { d: rain(44), stroke: 'fxWhite', width: 0.6, opacity: 0.35 },
  ],
  p20RainB: [
    { d: rain(57), stroke: 'drop', width: 1.1, opacity: 0.75 },
    { d: rain(63), stroke: 'fxWhite', width: 0.6, opacity: 0.35 },
  ],
  /** Great dark dripping trees overhead, origin at the middle of their lower edge. */
  p20Canopy: [
    { d: CANOPY_FAR, fill: 'fxBlack' },
    { d: CANOPY_FAR, fill: 'fxGreen', opacity: 0.18 },
    { d: BOUGHS, stroke: 'outline', width: 6 },
    { d: BOUGHS, stroke: 'fxBrown', width: 3.6 },
    { d: CANOPY_MID, fill: 'fxBlack' },
    { d: CANOPY_MID, fill: 'fxGreen', opacity: 0.2 },
    { d: CANOPY_NEAR, fill: 'fxBlack' },
    { d: CANOPY_NEAR, fill: 'fxGreen', opacity: 0.3 },
    { d: HANGING, fill: 'fxGreen', opacity: 0.45 },
    // Wet light along the leaves' lower edges.
    { d: CANOPY_NEAR, stroke: 'fxCyan', width: 0.8, opacity: 0.25 },
  ],
  /** The trunks of the trees, standing at either side. */
  p20Trunks: [
    { d: TRUNKS, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: TRUNKS, fill: 'fxBlack', opacity: 0.45 },
    { d: TRUNK_BARK, stroke: 'outline', width: 1.2, opacity: 0.6 },
  ],
  /** An open black umbrella, held at the handle. */
  p20Umbrella: [
    { d: UMB_SHAFT, stroke: 'outline', width: 3.6 },
    { d: UMB_SHAFT, stroke: 'fxBrown', width: 1.8 },
    { d: UMB_CANOPY, fill: 'fxBlack', stroke: 'outline', width: O },
    { d: UMB_CANOPY, fill: 'fxBlue', opacity: 0.28 },
    { d: UMB_SHADOW, fill: 'fxBlack', opacity: 0.6 },
    { d: 'M-33 -38Q-30 -56 0 -59Q30 -56 33 -38', stroke: 'fxGrey', width: 1.1, opacity: 0.8 },
    { d: UMB_RIBS, stroke: 'fxGrey', width: 1, opacity: 0.6 },
    { d: 'M-24 -48Q-15 -56.6 -5 -57.6', stroke: 'fxWhite', width: 1.8, opacity: 0.5 },
    { d: 'M8 -57Q18 -55 25 -48', stroke: 'fxCyan', width: 1, opacity: 0.4 },
    { d: 'M-1.2 -66h2.4v6h-2.4Z', fill: 'fxGrey', stroke: 'outline', width: 0.8 },
    { d: circle(-34, -36, 1.2) + circle(-17, -36, 1.2) + circle(17, -36, 1.2) + circle(34, -36, 1.2), fill: 'fxGrey' },
  ],
  /** The same umbrella furled, for handing over. */
  p20UmbrellaShut: [
    { d: 'M0 -50V2Q0 7 -4.6 7Q-8.4 7 -8.4 3.4', stroke: 'outline', width: 3.2 },
    { d: 'M0 -50V2Q0 7 -4.6 7Q-8.4 7 -8.4 3.4', stroke: 'fxBrown', width: 1.6 },
    { d: FURLED, fill: 'fxBlack', stroke: 'outline', width: 1.6 },
    { d: FURLED, fill: 'fxBlue', opacity: 0.3 },
    // Folds of cloth wrapped round the shaft, and the ribs pressed under them.
    { d: 'M-3.4 -40Q0 -30 -1 -14M3.4 -40Q1.6 -28 2.4 -12M0 -48Q-1.6 -34 0.6 -10', stroke: 'fxGrey', width: 0.9, opacity: 0.8 },
    { d: FURLED_STRAP, stroke: 'fxGrey', width: 1.8 },
    { d: 'M-1.6 -44L-2.6 -18', stroke: 'fxWhite', width: 1, opacity: 0.5 },
    { d: 'M0 -50V-56', stroke: 'outline', width: 2 },
  ],
  /** Someone's hand reaching in from the right, a yellow sleeve behind it. */
  p20Giver: [
    { d: 'M3 -6.4Q30 -8.4 60 -9V9Q30 8.4 3 6.4Z', fill: 'fxGold', stroke: 'outline', width: 1.4 },
    { d: 'M3 2.4Q30 4 60 4.6V9Q30 8.4 3 6.4Z', fill: 'fxOrange', opacity: 0.5 },
    { d: 'M20 -7Q24 -1 21 5M36 -8Q41 0 37 7M48 -8.6Q52 -2 50 8', stroke: 'fxOrange', width: 1.2, opacity: 0.8 },
    { d: 'M3 -6.4H9V6.4H3Z', fill: 'fxOrange', stroke: 'outline', width: 1.2 },
    { d: 'M12 -5.4Q30 -7 56 -7.6', stroke: 'fxWhite', width: 1.2, opacity: 0.45 },
    { d: circle(0, 0, 5), fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: 'M-3 -2Q-1 -4 1.6 -3.4', stroke: 'outline', width: 0.8, opacity: 0.4 },
  ],
  /** A big leaf sitting on its head, worn (drawn in body coordinates). */
  p20Leaf: [
    { d: LEAF_STEM, stroke: 'fxBrown', width: 1.6 },
    { d: LEAF, fill: 'fxGreen', stroke: 'outline', width: O },
    { d: LEAF_UNDER, fill: 'fxBlack', opacity: 0.25 },
    { d: LEAF_VEINS, stroke: 'outline', width: 0.9, opacity: 0.4 },
    { d: LEAF_SHINE, stroke: 'fxWhite', width: 1.2, opacity: 0.5 },
  ],
  /** A big soft grey friend, much taller than it: a furry flank and a pale belly. */
  p20Friend: [
    { d: 'M-22 -146L-28 -184Q-20 -186 -6 -152ZM22 -150L34 -184Q40 -180 38 -142Z', fill: 'fxGrey', stroke: 'outline', width: O },
    { d: FRIEND, fill: 'fxGrey', stroke: 'outline', width: O },
    { d: FRIEND_SHADE, fill: 'fxBlack', opacity: 0.2 },
    { d: FRIEND_BELLY, fill: 'paper', opacity: 0.8 },
    { d: FRIEND_BELLY, fill: 'softBlue', opacity: 0.35 },
    { d: FRIEND_BELLY, stroke: 'outline', width: 1, opacity: 0.3 },
    // Two big round eyes, turned to look down at the little one beside it.
    { d: circle(40, -124, 8) + circle(6, -128, 7), fill: 'paper', stroke: 'outline', width: 1.4 },
    { d: circle(43, -122, 4.4) + circle(9, -126, 3.8), fill: 'outline' },
    { d: circle(44.6, -123.6, 1.3) + circle(10.4, -127.4, 1.1), fill: 'fxWhite' },
    // A small nose, a wide quiet mouth and whiskers.
    { d: ellipse(26, -114, 5, 2.6), fill: 'outline' },
    { d: 'M8 -104Q26 -97 44 -104M14 -112H-6M14 -108L-5 -104M38 -112H58M38 -108L57 -104', stroke: 'outline', width: 1.2, opacity: 0.75 },
    { d: FRIEND_FUR, stroke: 'outline', width: 1.3 },
    { d: 'M-18 -136Q8 -148 34 -136', stroke: 'fxWhite', width: 2, opacity: 0.4 },
    { d: 'M62 -96Q70 -60 66 -20', stroke: 'fxCyan', width: 1.2, opacity: 0.35 },
  ],
  /** Fur standing on end all round it: the thrill of the drop. */
  p20Bristle: [
    { d: BRISTLE, stroke: 'outline', width: 2.4 },
    { d: BRISTLE, stroke: 'body', width: 1.2 },
  ],
  /** A bus stop: a pole and a round sign. */
  p20Stop: [
    { d: 'M0 0V-70', stroke: 'outline', width: 3.6 },
    { d: 'M0 0V-70', stroke: 'metal', width: 1.8 },
    { d: circle(0, -76, 10), fill: 'paper', stroke: 'outline', width: O },
    { d: circle(0, -76, 7), stroke: 'fxRed', width: 2 },
    { d: 'M-5 -76H5', stroke: 'fxRed', width: 2 },
    { d: 'M-5 0H5', stroke: 'outline', width: 2.6 },
  ],
  /** A street lamp on a pole, its bulb lit, standing on the origin. */
  p20Lamp: [
    { d: circle(16, -112, 40), fill: 'softGold', opacity: 0.55 },
    { d: LAMP_POLE, stroke: 'outline', width: 4 },
    { d: LAMP_POLE, stroke: 'metalShade', width: 2.2 },
    { d: 'M8 -124H24L20 -118H12Z', fill: 'fxBlack', stroke: 'outline', width: 1.2 },
    { d: circle(16, -116, 5), fill: 'glowGold' },
    { d: circle(16, -117, 1.8), fill: 'fxWhite' },
  ],
  /** The pool of lamplight on the wet ground, and its shine. */
  p20LampPool: [
    { d: within('M-80 0a80 12 0 0 1 160 0Z', -80, -12, 80, 12), fill: 'softGold', opacity: 0.55 },
    { d: within('M-40 0a40 5 0 0 1 80 0Z', -40, -5, 40, 5), fill: 'softWhite', opacity: 0.35 },
  ],
  /** Water flung up where a drop struck. */
  p20Splash: [
    { d: SPLASH, stroke: 'drop', width: 1.6 },
    { d: circle(-10, -11, 1.3) + circle(10, -11, 1.3) + circle(0, -12.4, 1.3), fill: 'drop' },
    { d: 'M-0.4 -2V-8', stroke: 'fxWhite', width: 0.6, opacity: 0.6 },
  ],
  /** A great sheet of water crashing down, origin at its foot. */
  p20Torrent: [
    { d: ellipse(0, -70, 52, 80), fill: 'softCyan', opacity: 0.55 },
    { d: TORRENT, stroke: 'drop', width: 2.6 },
    { d: TORRENT, stroke: 'fxWhite', width: 0.9, opacity: 0.6 },
  ],
  /** Water pouring off the umbrella's rim either side, origin at the handle. */
  p20Cascade: [
    { d: CASCADE, stroke: 'drop', width: 2.2, opacity: 0.85 },
    { d: CASCADE, stroke: 'fxWhite', width: 0.7, opacity: 0.5 },
  ],

  // ── the growing dance ──
  /** A seedling just out of the ground. */
  p20Sprout: [
    { d: 'M0 0V-8', stroke: 'outline', width: 2.8 },
    { d: 'M0 0V-8', stroke: 'fxGreen', width: 1.4 },
    { d: SPROUT_LEAVES, fill: 'fxGreen', stroke: 'outline', width: 1.1 },
    { d: 'M2 -10Q6 -13 9 -12.4', stroke: 'fxWhite', width: 0.8, opacity: 0.55 },
  ],
  /** A sapling, shooting up. */
  p20Shoot: [
    { d: SHOOT_STEM, stroke: 'outline', width: 3.4 },
    { d: SHOOT_STEM, stroke: 'fxGreen', width: 1.8 },
    { d: SHOOT_LEAVES, fill: 'fxGreen', stroke: 'outline', width: 1 },
  ],
  /** The trunk of the enormous tree, roots and all, standing on the origin. */
  p20TreeTrunk: [
    { d: ROOTS, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: TRUNK, fill: 'fxBrown', stroke: 'outline', width: O },
    { d: TRUNK_SHADE, fill: 'fxBlack', opacity: 0.35 },
    { d: TRUNK_TWIST, stroke: 'outline', width: 1.4, opacity: 0.45 },
    { d: 'M24 -12C16 -50 26 -92 14 -124', stroke: 'fxCyan', width: 1.6, opacity: 0.35 },
  ],
  /** The crown of the enormous tree, billowing, lit by the moon from the upper right. Its origin is the tree's foot. */
  p20TreeCrown: [
    { d: CROWN, stroke: 'outline', width: 2.4 * O },
    { d: CROWN, fill: 'fxGreen' },
    { d: CROWN, fill: 'fxBlue', opacity: 0.42 },
    { d: CROWN, fill: 'fxBlack', opacity: 0.2 },
    { d: CROWN_SHADE, fill: 'fxBlack', opacity: 0.35 },
    { d: CROWN_LIT, fill: 'fxGreen', opacity: 0.6 },
    { d: CROWN_RIM, fill: 'fxWhite', opacity: 0.12 },
    { d: 'M30 -296Q70 -292 96 -262M110 -230Q124 -210 118 -188', stroke: 'fxWhite', width: 2.2, opacity: 0.4 },
  ],
  /** Green light welling up as it grows. */
  p20Bloom: [{ d: ellipse(0, -150, 170, 190), fill: 'softGreen' }],
  /** Rows of fresh-dug earth. */
  p20Garden: [
    { d: GR(FURROWS), fill: 'softBrown' },
    { d: GR(FURROWS), fill: 'softBrown' },
    { d: GR(FURROWS), fill: 'softBlack', opacity: 0.4 },
    { d: GR(FURROWS), stroke: 'softBlack', width: 1.3 },
    { d: GR(FURROW_TOPS), stroke: 'softCyan', width: 0.9, opacity: 0.5 },
  ],
  /** A full moon. */
  p20Moon: [
    { d: circle(0, 0, 46), fill: 'softGold', opacity: 0.5 },
    { d: circle(0, 0, 17), fill: 'paper', stroke: 'fxGold', width: 1 },
    { d: circle(-5, -4, 3.4) + circle(5, 5, 2.4) + circle(6, -6, 1.6), fill: 'fxGold', opacity: 0.3 },
    { d: circle(0, 0, 17), fill: 'softWhite', opacity: 0.6 },
  ],
  /** A low line of dark trees along the far edge of the fields, standing on the origin. */
  p20Treeline: [
    { d: TL(treeline), fill: 'softBlack' },
    { d: TL(treeline), fill: 'softBlue', opacity: 0.35 },
  ],

  // ── the forest spirits ──
  /** A forest spirit's body, standing on the origin, faintly glowing. */
  p20SpiritBody: [
    { d: ellipse(0, -10, 16, 18), fill: 'softWhite', opacity: 0.5 },
    { d: SPIRIT_ARMS, stroke: 'outline', width: 2.8, opacity: 0.6 },
    { d: SPIRIT_ARMS, stroke: 'fxWhite', width: 1.6 },
    { d: SPIRIT_LEGS, stroke: 'outline', width: 2.2, opacity: 0.6 },
    { d: SPIRIT_BODY, fill: 'fxWhite', opacity: 0.88 },
    { d: SPIRIT_BODY, stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: 'M2.4 -11Q4.4 -7 3.6 -1', stroke: 'fxGreen', width: 1, opacity: 0.35 },
  ],
  /** A forest spirit's head, turning on its neck (the origin): lumpy, pale, three dark holes. */
  p20SpiritHead: [
    { d: circle(0, -9, 15), fill: 'softWhite', opacity: 0.45 },
    { d: SPIRIT_HEAD_A, fill: 'fxWhite', opacity: 0.9 },
    { d: SPIRIT_HEAD_A, stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: 'M5 -1.6C9 -4 10.6 -8 9.6 -12', stroke: 'fxGreen', width: 1.4, opacity: 0.3 },
    { d: SPIRIT_HOLES_A, fill: 'fxBlack' },
    { d: 'M-6 -15.6Q-2 -17.4 2 -16.8', stroke: 'fxWhite', width: 1, opacity: 0.8 },
  ],
  /** Another spirit's head, lumpier, its holes set differently. */
  p20SpiritHeadB: [
    { d: circle(0, -9, 15), fill: 'softWhite', opacity: 0.45 },
    { d: SPIRIT_HEAD_B, fill: 'fxWhite', opacity: 0.9 },
    { d: SPIRIT_HEAD_B, stroke: 'outline', width: 0.9, opacity: 0.45 },
    { d: 'M4 -1.4C8 -3 10 -7 9.4 -11', stroke: 'fxGreen', width: 1.4, opacity: 0.3 },
    { d: SPIRIT_HOLES_B, fill: 'fxBlack' },
  ],
  /** The marks of a rattling head. */
  p20Rattle: [
    { d: RATTLE, stroke: 'outline', width: 2.8 },
    { d: RATTLE, stroke: 'fxWhite', width: 1.3 },
  ],
  /** A great mossy trunk standing on the origin, roots spread over the ground. */
  p20BigTrunk: [
    { d: BT(BIG_ROOTS), fill: 'softBrown' },
    { d: BT(BIG_TRUNK), fill: 'softBrown' },
    { d: BT(BIG_TRUNK), fill: 'softBrown' },
    { d: BT(BIG_TRUNK), fill: 'softBlack', opacity: 0.5 },
    { d: BT(BIG_TRUNK + BIG_ROOTS), stroke: 'softBlack', width: O },
    { d: BT(BIG_BARK), stroke: 'softBlack', width: 1.3, opacity: 0.7 },
    { d: BT(BIG_MOSS), fill: 'softGreen' },
    { d: BT('M16 -20C14 -80 18 -160 16 -230'), stroke: 'softGreen', width: 2, opacity: 0.5 },
  ],
  /** The old forest in the mist: far trunks, green haze, standing on the origin. */
  p20ForestFar: [
    { d: ellipse(0, -130, 300, 130), fill: 'softGreen', opacity: 0.45 },
    { d: FF(FAR_TRUNKS), fill: 'softGreen', opacity: 0.35 },
    { d: FF(FAR_TRUNKS), fill: 'softBlack', opacity: 0.35 },
    { d: ellipse(0, -20, 280, 20), fill: 'softWhite', opacity: 0.3 },
  ],
  /** The mossy floor and the ferns at its front, standing on the origin. */
  p20ForestFloor: [
    { d: FL('M-300 0Q-150 -6 0 -3Q150 -6 300 0Z'), fill: 'softGreen', opacity: 0.8 },
    { d: FL('M-300 0Q-150 -6 0 -3Q150 -6 300 0Z'), fill: 'softBlack', opacity: 0.6 },
    { d: FL(FERNS), stroke: 'softBlack', width: 2.6 },
    { d: FL(FERNS), stroke: 'softGreen', width: 1.4 },
  ],

} satisfies Record<string, readonly Shape[]>;

export const SPRITES = /* @__PURE__ */ spritePack(sprites);
