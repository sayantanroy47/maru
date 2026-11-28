/**
 * Props you draw yourself, for your own tools.
 *
 * A prop is a drawing plus a few words about how it is held and how it moves.
 * Register them once and name one on `tool_start`:
 *
 *   const props = defineProps({
 *     flask: {
 *       shapes: [{ d: 'M-4 -14V-4L-12 12H12L4 -4V-14Z', fill: 'glass', stroke: 'outline', width: 1.7 }],
 *       motion: 'shake',
 *       emits: 'dot',
 *     },
 *   });
 *
 *   <Maru customProps={props} ... />
 *   avatar.send({ type: 'tool_start', id, kind: 'shell', prop: 'flask' });
 *
 * Drawings are SVG path data, painted back to front. Draw them one of two ways:
 *
 * - In body units around the point (0, 0), like the built-in props. The body
 *   is a circle of radius 26, and a prop about 40 units across reads well.
 * - In any coordinate system, with `viewBox` set to its bounds. The drawing is
 *   then fitted and centred for you, so the paths of an existing 24 x 24 icon
 *   can be pasted in unchanged.
 */
import type { Paint, SpriteKind, WearableName } from './shapes';

/** A named colour of the avatar's, which follows its theme, or any CSS colour. */
export type PropPaint = Paint | (string & {});

export interface PropShape {
  /** SVG path data. */
  d: string;
  fill?: PropPaint;
  stroke?: PropPaint;
  /** Stroke width, in the drawing's own units. */
  width?: number;
  opacity?: number;
}

export interface PropPoint {
  x: number;
  y: number;
}

/**
 * Where it is held.
 * `side`: out to one side, in one hand. `front`: low in front, in both hands,
 * like a book. `high`: up beside its head, in one hand. `overhead`: above its
 * head, in both hands.
 */
export type PropHold = 'side' | 'front' | 'high' | 'overhead';

/**
 * How it moves while the tool runs.
 * `bob`: floats gently. `shake`: shudders, faster when output is arriving.
 * `swing`: sweeps side to side about its origin. `ratchet`: winds back slowly,
 * then heaves. `spin`: turns steadily. `pump`: thrust up and down. `still`.
 */
export type PropMotion = 'bob' | 'shake' | 'swing' | 'ratchet' | 'spin' | 'pump' | 'still';

/** Small things a prop can throw off on each beat of its motion. */
export type PropEmit = 'spark' | 'puff' | 'dot' | 'note' | 'bolt' | 'glint' | 'heart' | 'drop' | 'ember' | 'dust';

export interface PropDef {
  /** The drawing, back to front. */
  shapes: readonly PropShape[];
  /**
   * More drawings to flip through after `shapes`, for hand-drawn animation: a
   * flame that flickers, a page that turns. Each replaces the whole drawing.
   */
  frames?: readonly (readonly PropShape[])[];
  /** How long each of those drawings shows. Default 240. */
  frameMs?: number;
  /**
   * The bounds of the drawing, `[minX, minY, width, height]`, when it is not
   * drawn in body units around (0, 0). It is fitted to `size` and centred.
   */
  viewBox?: readonly [number, number, number, number];
  /** With `viewBox`: the length of its longer side, in body units. Default 34. */
  size?: number;
  /** Extra scale on top of everything else. Default 1. */
  scale?: number;
  hold?: PropHold;
  motion?: PropMotion;
  /**
   * Where the hands grip it, in the drawing's own coordinates: one point or
   * two. Defaults to the bottom edge for one hand and the two sides for both.
   */
  grip?: readonly PropPoint[];
  /** A nudge from where the hold puts it, in body units. */
  offset?: PropPoint;
  /**
   * Something it throws off on each beat: a name, or the full form to say
   * where from (in the drawing's coordinates) and how often.
   */
  emits?: PropEmit | { kind: PropEmit; at?: PropPoint; everyMs?: number };
  /** Its eyes follow the prop. Default true. */
  watch?: boolean;
  /**
   * Handle with care: eyes narrowed on the job, no swaying about. For tools
   * that touch something real, such as live hardware.
   */
  careful?: boolean;
  /** Something it puts on its head while it holds this, such as `hardhat`. */
  wear?: Exclude<WearableName, 'none'>;
}

export type PropRegistry = Readonly<Record<string, PropDef>>;

/** The props that come with it. Each has its own choreography. */
export const BUILT_IN_PROPS = ['book', 'magnifier', 'pencil', 'wrench', 'globe', 'broom', 'plug'] as const;
export type BuiltInProp = (typeof BUILT_IN_PROPS)[number];

export function isBuiltInProp(name: string): name is BuiltInProp {
  return (BUILT_IN_PROPS as readonly string[]).includes(name);
}

/** A drawing with more shapes than this is cut off. */
export const MAX_PROP_SHAPES = 16;
/** The longer side of a `viewBox` drawing, in body units, unless `size` says otherwise. */
export const DEFAULT_PROP_SIZE = 34;

const PATH_DATA = /^[\sMmLlHhVvCcSsQqTtAaZz0-9eE.,+-]*$/;
const EMITS: readonly string[] = ['spark', 'puff', 'dot', 'note', 'bolt', 'glint', 'heart', 'drop', 'ember', 'dust'];
const HOLDS: readonly string[] = ['side', 'front', 'high', 'overhead'];
const MOTIONS: readonly string[] = ['bob', 'shake', 'swing', 'ratchet', 'spin', 'pump', 'still'];

/** A finite number above zero. NaN, Infinity and zero would all break the drawing's transform. */
function positive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/** A point with two finite coordinates. */
function finitePoint(point: PropPoint | null | undefined): boolean {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y);
}

/** What is wrong with a prop, in plain words. An empty list means nothing. */
export function checkProp(def: PropDef): string[] {
  const problems: string[] = [];
  const drawings = [def.shapes, ...(def.frames ?? [])];
  drawings.forEach((shapes, index) => {
    const where = index === 0 ? 'shapes' : `frames[${index - 1}]`;
    if (!Array.isArray(shapes) || shapes.length === 0) {
      problems.push(`${where} is empty`);
      return;
    }
    if (shapes.length > MAX_PROP_SHAPES) {
      problems.push(`${where} has ${shapes.length} shapes; only the first ${MAX_PROP_SHAPES} are drawn`);
    }
    shapes.forEach((shape: PropShape, at: number) => {
      if (shape === null || typeof shape !== 'object') {
        problems.push(`${where}[${at}] is not a shape`);
        return;
      }
      if (typeof shape.d !== 'string' || shape.d.trim() === '') problems.push(`${where}[${at}] has no path data`);
      else if (!PATH_DATA.test(shape.d)) problems.push(`${where}[${at}].d is not SVG path data`);
      else if (!/^\s*[Mm]/.test(shape.d)) problems.push(`${where}[${at}].d must start with M`);
      if (!shape.fill && !shape.stroke) problems.push(`${where}[${at}] has neither fill nor stroke, so it is invisible`);
      if (shape.stroke && !(Number(shape.width) > 0)) problems.push(`${where}[${at}] has a stroke but no width`);
      if (shape.width !== undefined && !Number.isFinite(shape.width)) problems.push(`${where}[${at}].width is not a finite number`);
      if (shape.opacity !== undefined && !(Number.isFinite(shape.opacity) && shape.opacity >= 0 && shape.opacity <= 1)) {
        problems.push(`${where}[${at}].opacity must be between 0 and 1`);
      }
    });
  });
  if (def.frameMs !== undefined && !positive(def.frameMs)) problems.push('frameMs must be a positive number');
  if (def.size !== undefined && !positive(def.size)) problems.push('size must be a positive number');
  if (def.scale !== undefined && !positive(def.scale)) problems.push('scale must be a positive number');
  if (def.viewBox) {
    const [x, y, width, height] = def.viewBox;
    if (def.viewBox.length !== 4 || !positive(width) || !positive(height)) problems.push('viewBox needs a positive width and height');
    if (!Number.isFinite(x) || !Number.isFinite(y)) problems.push('viewBox origin must be finite numbers');
  }
  if (def.hold !== undefined && !HOLDS.includes(def.hold)) problems.push(`hold "${def.hold}" is not one of ${HOLDS.join(', ')}`);
  if (def.motion !== undefined && !MOTIONS.includes(def.motion)) {
    problems.push(`motion "${def.motion}" is not one of ${MOTIONS.join(', ')}`);
  }
  if (def.grip && (def.grip.length < 1 || def.grip.length > 2)) problems.push('grip takes one or two points');
  if (def.grip && !def.grip.every(finitePoint)) problems.push('grip points must have finite x and y');
  if (def.offset !== undefined && !finitePoint(def.offset)) problems.push('offset must have finite x and y');
  const emit = typeof def.emits === 'string' ? def.emits : def.emits?.kind;
  if (emit !== undefined && !EMITS.includes(emit)) problems.push(`emits "${emit}" is not one of ${EMITS.join(', ')}`);
  if (def.emits && typeof def.emits === 'object') {
    if (def.emits.at !== undefined && !finitePoint(def.emits.at)) problems.push('emits position must have finite x and y');
    if (def.emits.everyMs !== undefined && !Number.isFinite(def.emits.everyMs)) problems.push('emits everyMs must be a finite number');
  }
  return problems;
}

/**
 * Declare your props. Returns them unchanged, typed, and reports anything
 * wrong with them on the console once, so a typo in path data is found at
 * start-up and not as a missing drawing later.
 */
export function defineProps<const T extends Record<string, PropDef>>(props: T): T {
  for (const [name, def] of Object.entries(props)) {
    const problems = checkProp(def);
    if (problems.length > 0 && typeof console !== 'undefined') {
      console.warn(`[maru-buddy] prop "${name}": ${problems.join('; ')}`);
    }
  }
  return props;
}

/** How a drawing maps onto the avatar: its scale and the point that becomes its origin. */
export interface PropFit {
  /** Body units per drawing unit. */
  k: number;
  /** The drawing's origin, in its own coordinates. */
  ox: number;
  oy: number;
  /** The drawing's bounds, in its own coordinates. */
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Always finite, even for a definition that checkProp would report: bad sizes and scales fall back to the defaults. */
export function fitProp(def: PropDef): PropFit {
  const extra = positive(def.scale) ? def.scale : 1;
  const box = def.viewBox;
  if (box && positive(box[2]) && positive(box[3]) && Number.isFinite(box[0]) && Number.isFinite(box[1])) {
    const [minX, minY, width, height] = box;
    const size = positive(def.size) ? def.size : DEFAULT_PROP_SIZE;
    return {
      k: (size / Math.max(width, height)) * extra,
      ox: minX + width / 2,
      oy: minY + height / 2,
      left: minX,
      right: minX + width,
      top: minY,
      bottom: minY + height,
    };
  }
  return { k: extra, ox: 0, oy: 0, left: -15, right: 15, top: -15, bottom: 15 };
}

/** The sprite a prop throws off, as the renderer knows it. */
export function emitKind(def: PropDef): { kind: SpriteKind; at: PropPoint | null; everyMs: number | null } | null {
  if (!def.emits) return null;
  if (typeof def.emits === 'string') return { kind: def.emits, at: null, everyMs: null };
  return { kind: def.emits.kind, at: def.emits.at ?? null, everyMs: def.emits.everyMs ?? null };
}
