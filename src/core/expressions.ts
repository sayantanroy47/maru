import { lerp } from './spring';

/** What a pose asks for. Springs chase these. */
export interface Targets {
  x: number;
  y: number;
  /** Positive is taller and thinner; negative is squashed. */
  stretch: number;
  rot: number;
  gazeX: number;
  gazeY: number;
  // Eyes. Each eye is a stroke: `open` is its vertical reach, `dash` its
  // horizontal reach, `w` its thickness. Closed is a dash; open is a capsule.
  open: number;
  dash: number;
  w: number;
  /** -1..1 bends a closed eye up (a smile) or down. */
  arc: number;
  /** 0..1 folds an open eye into a chevron pointing at the nose. */
  pinch: number;
  /** Degrees both eyes lean the same way. */
  lean: number;
  /** Degrees. Positive raises the inner ends (worried), negative lowers them (focused). */
  slant: number;
  /** 0..1 closes the left eye only. */
  wink: number;
  /** -1..1. Positive opens the left eye more than the right. */
  asym: number;
  /** 0..1 flat upper lid, as a fraction of the eye's height. */
  lid: number;
  /** 0..1 enlarges the right eye, as seen through a magnifying glass. */
  magnify: number;
  // Silhouette.
  /** Positive puts the weight low (a drop, a puddle); negative lifts it. */
  pear: number;
  /** 0..1 squares the silhouette off. */
  square: number;
  // Flat shading.
  shadeX: number;
  shadeY: number;
  lit: number;
  hi: number;
  blush: number;
}

export type EyeKey =
  | 'open'
  | 'dash'
  | 'w'
  | 'arc'
  | 'pinch'
  | 'lean'
  | 'slant'
  | 'wink'
  | 'asym'
  | 'lid';

export const EYE_KEYS: readonly EyeKey[] = [
  'open',
  'dash',
  'w',
  'arc',
  'pinch',
  'lean',
  'slant',
  'wink',
  'asym',
  'lid',
];

export type Expression = (p: Targets) => void;

/** Upturned arcs: pleased. */
export const happy: Expression = (p) => {
  p.open = 0;
  p.dash = 1.15;
  p.w = 0.5;
  p.arc = -1;
  p.pinch = 0;
  p.lean = 0;
  p.slant = 0;
  p.lid = 0;
  p.asym = 0;
};

/** Chevrons pointing inward: scrunched shut. */
export const squeeze: Expression = (p) => {
  p.open = 0.72;
  p.dash = 0;
  p.w = 0.48;
  p.pinch = 1;
  p.arc = 0;
  p.lean = 0;
  p.slant = 0;
  p.lid = 0;
  p.asym = 0;
};

/** Big circles: startled, or pleading. */
export const round: Expression = (p) => {
  p.open = 0.3;
  p.dash = 0;
  p.w = 1.55;
  p.pinch = 0;
  p.arc = 0;
  p.lean = 0;
  p.slant = 0;
  p.lid = 0;
};

/** Taller and thicker: alert. */
export const wide: Expression = (p) => {
  p.open = 1.25;
  p.w = 1.1;
  p.lid = 0;
  p.dash = 0;
};

/** Inner ends raised, a little closed: sorry. */
export const sad: Expression = (p) => {
  p.open = 0.72;
  p.dash = 0;
  p.w = 1;
  p.slant = 18;
  p.lean = 0;
  p.lid = 0.16;
  p.arc = 0;
  p.pinch = 0;
};

/** Closed, lids curving down: asleep. */
export const asleep: Expression = (p) => {
  p.open = 0;
  p.dash = 1.05;
  p.w = 0.44;
  p.arc = 0.5;
  p.pinch = 0;
  p.lean = 0;
  p.slant = 0;
  p.lid = 0;
  p.asym = 0;
};

/** Flat-topped and unimpressed. */
export const halfLid: Expression = (p) => {
  p.lid = 0.45;
  p.open = Math.min(p.open, 0.95);
};

/** Lowered inner ends under a flat lid: fierce. */
export const fierce: Expression = (p) => {
  p.open = 0.9;
  p.dash = 0;
  p.w = 1.08;
  p.slant = -16;
  p.lean = 0;
  p.lid = 0.24;
  p.arc = 0;
  p.pinch = 0;
  p.asym = 0;
};

/** Move the eye fields of `p` toward an expression by `amount`. */
export function blend(p: Targets, expression: Expression, amount: number): void {
  if (!(amount > 0)) return;
  // One scratch copy for every call: this runs several times a frame.
  const goal = Object.assign(SCRATCH, p);
  expression(goal);
  const k = Math.min(1, amount);
  for (let i = 0; i < EYE_KEYS.length; i++) {
    const key = EYE_KEYS[i] as EyeKey;
    p[key] = lerp(p[key], goal[key], k);
  }
}

const SCRATCH = {} as Targets;

/** A gaze direction toward a point, saturating at `reach` pixels away. */
export function gazeToward(
  vector: { dx: number; dy: number } | null,
  reach: number,
): { x: number; y: number } | null {
  if (!vector) return null;
  const distance = Math.hypot(vector.dx, vector.dy);
  if (distance < 1) return { x: 0, y: 0 };
  const strength = Math.min(1, distance / reach);
  return { x: (vector.dx / distance) * strength, y: (vector.dy / distance) * strength };
}
