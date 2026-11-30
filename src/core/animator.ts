import { DEFAULT_CONFIG, type AvatarConfig, SUPERPOWER_WEAR, TRAILING, type TrailingName } from './config';
import { fixed2 } from './format';
import type { AvatarEngine } from './engine';
import type { AvatarView, BaseState, Tracked, ReactionType } from './events';
import {
  asleep,
  blend,
  gazeToward,
  halfLid,
  happy,
  round,
  sad,
  squeeze,
  wide,
  type EyeKey,
  type Targets,
} from './expressions';
import {
  Flair,
  type BodyState,
  type FlairContext,
  type FlairFrame,
  type ParticleSpec,
  type SpriteFrame,
  type WorldInput,
} from './flair';
import type { Paint, SpriteKind } from './shapes';
import { Spring, clamp, easeOutBack, hash, lerp, osc, smoothstep } from './spring';
import { tossAt, type Flight, type Toss } from './physics';
import { idleCalm } from './life';
import { JellyBody, silhouetteHandles } from './jelly';
import { Trailing, type TrailAnchor, type TrailFrame, type TrailWind } from './trails';
import { SLEEP_STYLES } from './sleepwear';
import { slotOf } from './wardrobe';

/**
 * Turns the engine's state into a drawing, every frame. Framework-free: it
 * returns numbers and path strings and a renderer paints them. All lengths are
 * in avatar units, where the body is roughly a circle of radius BODY_RADIUS
 * centred on the origin.
 */

export const BODY_RADIUS = 26;
export const MAX_TOOL_ELECTRONS = 6;
export const MAX_SUBAGENT_ELECTRONS = 4;
/** Fading copies drawn behind each fast tool electron. */
export const TRAIL_GHOSTS = 2;
export const MAX_EMOTES = 96;
/** Scratch space for particles that bounce or drag. */
const TOSS: Toss = { x: 0, y: 0, vx: 0, vy: 0 };
const FLIGHT: Flight = { x: 0, y: 0, rot: 0, resting: false, bounces: 0 };
/** Focus lines and sunbursts drawn behind the body. */
export const MAX_BACKDROP = 12;
/** Bolts of lightning alive at once. */
export const MAX_ARCS = 4;
/** Wearables and moment props drawn on the body. */
export const MAX_WORN = 10;
/** Clothing drawn on the body, inside its outline: the body slot, and a mask that wraps the face. */
export const MAX_CLOTHES = 4;
/** What it wears on its back, drawn behind the body. */
export const MAX_BEHIND = 4;
/** Props, hands and feet drawn beside the body. */
export const MAX_HELD = 8;
export const MAX_RIPPLES = 3;

/** The two rings: crossed ellipses. */
export const TOOL_RING = { rx: 39, ry: 12.5, tiltDeg: -18 } as const;
export const SUBAGENT_RING = { rx: 46, ry: 16, tiltDeg: 24 } as const;

/** Normal is the signature colour. The others are reserved for exceptions. */
export type Tone = 'normal' | 'attention' | 'error' | 'muted' | 'power';

/** Kept as names for the sprites that float around the avatar. */
export type EmoteKind = SpriteKind;
export type EmoteFrame = SpriteFrame;

export interface ElectronFrame {
  x: number;
  y: number;
  r: number;
  opacity: number;
  /** In front of the body (true) or passing behind it (false). */
  front: boolean;
  failed: boolean;
}

/** One eye: a thick round-capped stroke. `d` is the path, `width` its thickness. */
export interface EyeFrame {
  d: string;
  width: number;
}

export interface RippleFrame {
  r: number;
  opacity: number;
}

export interface Frame {
  bodyX: number;
  bodyY: number;
  bodySx: number;
  bodySy: number;
  /** Degrees the face is turned. The silhouette itself does not rotate. */
  bodyRot: number;
  /** The silhouette, centred on the origin. */
  bodyPath: string;
  /** Offset of the lit region. The shaded crescent shows on the opposite side. */
  shadeX: number;
  shadeY: number;
  /** 0..1 size of the lit region. 0 leaves the whole body in the shade tone. */
  lit: number;
  /** 0..1 opacity of the highlight chip. */
  highlight: number;
  /** 0..1 opacity of the cheeks, and where they sit. */
  blush: number;
  blushX: number;
  blushY: number;
  blushSpread: number;
  /** Left eye, then right. */
  eyes: [EyeFrame, EyeFrame];
  /** Everything of the eyes above this line is hidden (a flat upper lid). */
  lidY: number;
  shadowScale: number;
  shadowOpacity: number;
  tone: Tone;
  toolRingOpacity: number;
  subagentRingOpacity: number;
  tools: ElectronFrame[];
  toolTrails: ElectronFrame[];
  subagents: ElectronFrame[];
  emotes: EmoteFrame[];
  ripples: RippleFrame[];
  /** On the body: wearables and moment props. Draw inside the body's squash, over the eyes. */
  worn: SpriteFrame[];
  /**
   * Clothing on the body: what it wears over its body, and a mask that
   * wraps its face. Draw inside the body's squash and clipped to its outline, over the body's
   * colour and under its eyes.
   */
  clothes: SpriteFrame[];
  /** What it wears on its back. Draw behind the body; it follows the body's position only. */
  behind: SpriteFrame[];
  /** Beside the body: props, hands, feet. They follow the body's position only. */
  held: SpriteFrame[];
  /** Where each eye is centred, for a symbol that replaces them. */
  eyeCenters: [{ x: number; y: number }, { x: number; y: number }];
  /** A symbol to draw in place of both eyes; fade the eyes out by `amount`. */
  eyeGlyph: { kind: SpriteKind; amount: number; rot: number; scale: number } | null;
  mouth: { d: string; opacity: number };
  /** The power-up flames, centred on the body. Empty paths when not powered. */
  aura: { outer: string; mid: string; inner: string; opacity: number };
  /** Lightning crawling over the aura: paths around the body's centre. */
  arcs: string[];
  /** 0..1: an impact frame. Draw the body white at this opacity. */
  flash: number;
  /** A colour to wash over the body, under the eyes; null for none. */
  tint: { paint: Paint; amount: number } | null;
  /** A colour to draw the eyes in instead of their own; null for their own. */
  eyePaint: Paint | null;
  /** 0..1: how much of the body itself is there. 1 except while a superpower fades it. */
  bodyOpacity: number;
  /**
   * Where the picture is looking from, while a superpower directs it. It is
   * pinned at the ground: the line the avatar stands on (`BODY_RADIUS` below
   * its centre) stays where it is, the point `x` along it is centred,
   * everything is `zoom` times its size about that point and turned `rot`
   * degrees, so a wide shot or a close-up grows and shrinks upward from the
   * host's ledge. `y` is a vertical shake only. Draw it as
   * `translate(0 R) scale(zoom) rotate(rot) translate(-x, -R - y)` with R =
   * `BODY_RADIUS`. Null for the plain view.
   */
  camera: { x: number; y: number; zoom: number; rot: number; cut?: boolean } | null;
  /** The superpower playing now, if any. */
  superpower: string | null;
  /** Behind the body: focus lines and sunbursts. */
  backdrop: SpriteFrame[];
  /** Glints in the eyes, two per eye; radius 0 when hidden. */
  eyeShine: { x: number; y: number; r: number }[];
  /** One-shot wishes for whoever moves the avatar around. */
  stroll: number | null;
  goHome: boolean;
  /** The pastime playing now, if any, the mood it is played in, and the feeling it is ending on. */
  pastime: string | null;
  pastimeVersion: string | null;
  pastimeMood: string | null;
  pastimeFeeling: string | null;
  /**
   * The cloth the look wears (a scarf, cape or ribbon), in the body's drawing space. Each frame says
   * whether it is shown and whether it is drawn behind the body or in front of it. Empty unless the look has one.
   */
  trails: readonly TrailFrame[];
  /** How solid the trailing cloth is: 0 while its cape is its blanket. */
  trailsOpacity: number;
}

export interface AnimatorOptions {
  config?: AvatarConfig;
  /** Reduced motion: still poses that change with state, nothing loops. */
  still?: boolean;
  /** Random source, for tests. */
  random?: () => number;
}

export interface AnimatorInputs {
  /** Vector from the avatar's centre to the pointer, in CSS pixels. */
  pointer: { dx: number; dy: number } | null;
  /** Vector from the avatar's centre to the text caret, in CSS pixels. */
  caret: { dx: number; dy: number } | null;
  /** Where the user is dragging the body to, in avatar units. */
  drag: { x: number; y: number } | null;
  /** The pointer is over the avatar. */
  hover: boolean;
  /** What the perch physics is doing, if the avatar is free to move. */
  world: WorldInput | null;
  /** Vector to the thing that needs the user's answer, in CSS pixels. */
  target: { dx: number; dy: number } | null;
}

type FidgetKind =
  | 'glance'
  | 'hop'
  | 'tilt'
  | 'wiggle'
  | 'lookup'
  | 'wink'
  | 'doubleTake'
  | 'stretchUp'
  | 'eyeRoll'
  | 'skeptical'
  | 'sigh'
  | 'yawn'
  | 'glanceUser'
  | 'watchElectron'
  | 'slump'
  | 'whistle';

const IDLE_FIDGETS: readonly FidgetKind[] = [
  'glance',
  'glance',
  'hop',
  'tilt',
  'wiggle',
  'lookup',
  'wink',
  'doubleTake',
  'stretchUp',
  'eyeRoll',
  'skeptical',
];
const BORED_FIDGETS: readonly FidgetKind[] = [
  'sigh',
  'yawn',
  'glanceUser',
  'watchElectron',
  'slump',
  'whistle',
  'eyeRoll',
];
const FIDGET_MS: Record<FidgetKind, number> = {
  glance: 900,
  hop: 520,
  tilt: 1_800,
  wiggle: 700,
  lookup: 1_300,
  wink: 800,
  doubleTake: 1_300,
  stretchUp: 1_400,
  eyeRoll: 1_300,
  skeptical: 1_900,
  sigh: 1_600,
  yawn: 2_000,
  glanceUser: 1_500,
  watchElectron: 2_600,
  slump: 2_600,
  whistle: 2_400,
};

/** Activity energy under this counts as quiet: nothing has arrived for about eight seconds. */
const QUIET_BELOW = 0.1;
const NEEDS_WAVE_MS = 1_200;
const NOD_MS = 360;
const GAZE_REACH_X = 7.5;
const GAZE_REACH_Y = 6;
const RAD = Math.PI / 180;
/** Where the light sits by default: the lit region shifts up and left. */
const REST_SHADE = { x: -3.2, y: -3.6 } as const;
/** Pixels a second at which a held or thrown body stretches by its full amount. */
const THROW_SPEED = 800;
/** The stretch along the way it is flying at that speed, for a jelly of 1. */
const THROW_STRETCH = 0.14;
/** The longest any stretch is held, as a share of the radius, so the ring cannot fold. */
const MAX_STRETCH = 0.25;
/** Pixels per avatar unit at the medium size: 44 px across the 60-unit view. Only sets how speeds read. */
const PX_PER_UNIT = 44 / 60;
/** A drop in speed this sharp, in pixels a second per second, counts as a stop. */
const STOP_DECEL = 6_000;
/** Only a body moving at least this fast, in pixels a second, can stop sharply. */
const STOP_FROM = 300;
/** How hard a stop squashes it, for a jelly of 1 and a throw's speed. */
const STOP_SQUASH = 0.5;
/** The cloth is pushed back by the body's travel: this many units a second squared per unit a second of travel, and no more than the cap. */
const CLOTH_WIND = 0.25;
const MAX_CLOTH_WIND = 400;
/** A landing sends the cloth down by this many units a second: enough to swing it, not to throw it. */
const LANDING_KICK = 70;

interface ElectronRecord {
  id: string;
  offset: number;
  scale: number;
  present: boolean;
  failed: boolean;
  since: number;
  born: number;
}

type Particle = ParticleSpec;

interface Ripple {
  born: number;
  life: number;
  from: number;
  to: number;
  strength: number;
}

export class Animator {
  still: boolean;
  inputs: AnimatorInputs = {
    pointer: null,
    caret: null,
    drag: null,
    hover: false,
    world: null,
    target: null,
  };

  private config: AvatarConfig;
  private readonly random: () => number;
  private last: number | null = null;

  private readonly springs = {
    x: new Spring(0, 260, 14),
    y: new Spring(0, 320, 16),
    stretch: new Spring(0, 220, 13),
    rot: new Spring(0, 160, 14),
    gazeX: new Spring(0, 420, 34),
    gazeY: new Spring(0, 420, 34),
    open: new Spring(1, 320, 26),
    dash: new Spring(0, 320, 28),
    w: new Spring(1, 320, 26),
    arc: new Spring(0, 300, 26),
    pinch: new Spring(0, 320, 28),
    lean: new Spring(0, 200, 22),
    slant: new Spring(0, 220, 24),
    wink: new Spring(0, 360, 30),
    asym: new Spring(0, 200, 24),
    lid: new Spring(0, 240, 26),
    pear: new Spring(0, 120, 16),
    square: new Spring(0, 140, 18),
    shadeX: new Spring(REST_SHADE.x, 70, 15),
    shadeY: new Spring(REST_SHADE.y, 70, 15),
    lit: new Spring(1, 90, 18),
    hi: new Spring(1, 120, 20),
    blush: new Spring(0, 90, 18),
    toolRing: new Spring(0, 120, 22),
    subagentRing: new Spring(0, 120, 22),
    toolSpeed: new Spring(0.6, 40, 13),
    subagentSpeed: new Spring(0.4, 40, 13),
  };
  /** Damping these were tuned with; `bounce` scales it. */
  private readonly baseDamping = { x: 14, y: 16, stretch: 13, rot: 14 };

  private toolPhase = 0.7;
  private subagentPhase = 2.1;
  private toolElectrons = new Map<string, ElectronRecord>();
  private subagentElectrons = new Map<string, ElectronRecord>();
  /** The same records as the maps, in the order they were added: walked every frame without an iterator. */
  private readonly toolOrder: ElectronRecord[] = [];
  private readonly subagentOrder: ElectronRecord[] = [];

  /** The celebration whose spin was last begun, and when that turn starts and ends. */
  private spinSeen = Number.NaN;
  private spinFrom = 0;
  private spinTo = -Infinity;
  private nextBlinkAt = 0;
  private blinkStart = -Infinity;
  private blinkDouble = false;

  private nextFidgetAt = 0;
  private fidget: { kind: FidgetKind; since: number; side: number } | null = null;
  private fidgetMode: 'idle' | 'bored' | 'none' = 'none';
  private fidgetNoted = false;

  private wanderTarget = { x: 0, y: 0 };
  private wanderUntil = 0;
  /**
   * When, on the engine's clock, each kind of motion it starts of its own accord next begins: Infinity where
   * none will, this frame. Set afresh by every frame that makes them, for `nextMoveIn`.
   */
  private blinkDueAt = Infinity;
  private fidgetDueAt = Infinity;
  private wanderDueAt = Infinity;
  /** The eyes were given somewhere new to rest this frame: they have not moved yet, but are about to. */
  private gazeMoved = false;

  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private seenReactionSince = -1;
  private seenState: BaseState | null = null;
  private seenWave = -1;
  private nextZAt = 0;
  private hadTools = false;
  private nodSince = -Infinity;
  /** How long the agent has been busy with next to nothing arriving. */
  private quietMs = 0;

  private pathSquare = Number.NaN;
  private pathPear = Number.NaN;
  private path = bodyPath(0, 0);
  private readonly flair: Flair;
  private dt = 0;
  /** The outline as a ring of springs. It is reset, and still, while the jelly is off. */
  private readonly jelly = new JellyBody(BODY_RADIUS);
  /** Where the body was last frame, and how fast and which way it was going, for the stretch and the stop. */
  private bodySeen = false;
  /** Whether `bodyX` and `bodyY` hold last frame's drawn position. */
  private travelSeen = false;
  private bodyX = 0;
  private bodyY = 0;
  private bodySpeed = 0;
  private bodyHeading = 0;
  /** The body's travel this frame, in pixels a second, from `estimateTravel`. */
  private travelX = 0;
  private travelY = 0;
  /** The cloth, and the anchor and wind it is stepped with, reused every frame. */
  private readonly trailing = new Trailing();
  private readonly trailAnchor: TrailAnchor = { x: 0, y: 0, rot: 0, scaleX: 1, scaleY: 1 };
  private readonly trailWind: TrailWind = { x: 0, y: 0 };

  // Reused every frame, so a frame at rest makes as little garbage as it can.
  /** The springs that shape the face, which share one stiffness. */
  private readonly faceSprings: readonly Spring[];
  private readonly eyeTargets: Record<EyeKey, number> = { open: 1, dash: 0, w: 1, arc: 0, pinch: 0, lean: 0, slant: 0, wink: 0, asym: 0, lid: 0 };
  private readonly targets: Targets = restingTargets();
  private readonly eyeCache = new EyesCache();
  private readonly present: ElectronRecord[] = [];
  private readonly toolRecords: ElectronRecord[] = [];
  private readonly subagentRecords: ElectronRecord[] = [];
  private readonly context: FlairContext;
  private readonly fidgetNow = { kind: '', q: 0 };
  /** Where the body is this frame, for the flair layer; refilled, never kept by it. */
  private readonly body: BodyState = { x: 0, y: 0, rot: 0, spin: 0, vx: 0, eyeShiftX: 0, eyeShiftY: 0, eyes: [CENTRE, CENTRE] };
  private stepping = false;
  private lastFrame: Frame | null = null;
  /** How many frames in a row nothing has moved. */
  private restFrames = 0;
  /** Whether the flair layer has thrown, and been reported, yet. */
  private flairFailed = false;

  constructor(options: AnimatorOptions = {}) {
    this.config = sanitizeConfig(options.config ?? DEFAULT_CONFIG);
    this.still = options.still ?? false;
    this.random = typeof options.random === 'function' ? options.random : Math.random;
    this.springs.lean.target = this.springs.lean.value = this.config.look.eyeLean;
    const s = this.springs;
    this.faceSprings = [s.open, s.dash, s.w, s.arc, s.pinch, s.lean, s.slant, s.wink, s.asym, s.lid];
    this.flair = new Flair({
      spawn: (particle) => this.spawn(particle),
      ripple: (now, from, to, strength, life) => this.ripple(now, from, to, strength, life),
      random: this.random,
    });
    this.context = {
      view: undefined as unknown as AvatarView,
      now: 0,
      t: 0,
      dt: 0,
      still: false,
      config: this.config,
      pointer: null,
      target: null,
      world: null,
      hover: false,
      fidget: null,
      wave: null,
    };
  }

  /**
   * True once nothing has visibly moved for a few frames and nothing is due
   * to: no reaction, pastime, fidget, blink, particle, ripple or electron, and
   * every spring settled. A renderer may draw less often while this holds; it
   * turns false on the first frame anything starts.
   */
  get atRest(): boolean {
    return this.restFrames >= REST_AFTER_FRAMES;
  }

  /**
   * How long after the frame just made, in ms, it next starts a motion on its
   * own clock: a blink, a fidget, the eyes moving to look somewhere new.
   * Infinity when none is due. A renderer that draws seldom at rest can draw
   * at that moment, so the motion is seen from its start: a blink shuts in
   * 70 ms, less than the gap between two resting frames.
   */
  get nextMoveIn(): number {
    return Math.min(this.blinkDueAt, this.fidgetDueAt, this.wanderDueAt) - (this.last ?? 0);
  }

  /** The body just landed on a ledge. `impact` is 0 (a step) to 1 (a hard fall). */
  land(impact: number): void {
    this.flair.land(impact, this.last ?? 0, this.config.behavior.emotes.sfx);
    // The soft body flattens where it lands, by the more the harder the fall.
    if (!this.still && Number.isFinite(impact) && impact > 0) {
      this.jelly.squash(Math.PI / 2, clamp(impact, 0, 1) * this.config.behavior.jelly);
      // The cloth swings on after the landing, and is not still under the jolt.
      this.trailing.kick(0, LANDING_KICK * clamp(impact, 0, 1));
    }
  }

  /** Something appeared in the UI in that direction (CSS pixels): glance at it. */
  noticeAt(dx: number, dy: number): void {
    this.flair.noticeAt(dx, dy, this.last ?? 0);
  }

  setConfig(config: AvatarConfig): void {
    this.config = sanitizeConfig(config);
    this.context.config = this.config;
  }

  /** Advance to `now` (engine clock, ms) and return what to draw. */
  step(engine: AvatarEngine, at: number = engine.now()): Frame {
    // Asked again from inside its own step (a listener that draws when the
    // engine changes): the frame it is already making is not ready, so the
    // last one is the honest answer.
    if (this.stepping && this.lastFrame) return this.lastFrame;
    this.stepping = true;
    try {
      this.lastFrame = this.makeFrame(engine, at);
      return this.lastFrame;
    } finally {
      this.stepping = false;
    }
  }

  private makeFrame(engine: AvatarEngine, at: number): Frame {
    this.checkInputs();
    engine.tick(at);
    const view = engine.read(at);
    // The engine's own time from here on: finite, and never running backwards.
    const now = view.now;
    const { look, behavior } = this.config;
    const still = this.still;
    const dt = this.last === null || still ? 0 : clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    this.dt = dt;
    this.blinkDueAt = this.fidgetDueAt = this.wanderDueAt = Infinity;
    this.gazeMoved = false;
    const s = this.springs;

    this.notice(view);

    // Rings first: some poses look at an electron.
    const tools = this.stepElectrons(this.toolElectrons, this.toolOrder, view.tools, MAX_TOOL_ELECTRONS, dt, now, this.toolRecords);
    const subagents = this.stepElectrons(
      this.subagentElectrons,
      this.subagentOrder,
      view.subagents,
      MAX_SUBAGENT_ELECTRONS,
      dt,
      now,
      this.subagentRecords,
    );
    const waiting = view.state === 'needs_input' || view.state === 'offline';
    s.toolSpeed.target = waiting ? 0.15 : view.toolCount > 0 ? 1.3 + 2.4 * view.energy : 0.5;
    s.subagentSpeed.target = waiting ? 0.1 : 0.45 + 0.7 * view.energy;
    s.toolRing.target = look.rings && tools.length > 0 ? 0.55 : 0;
    s.subagentRing.target = look.rings && subagents.length > 0 ? 0.45 : 0;
    if (!still) {
      // Kept within one turn, so a session that runs for weeks keeps its precision.
      this.toolPhase = (this.toolPhase + s.toolSpeed.step(dt) * dt) % TURN;
      this.subagentPhase = (this.subagentPhase - s.subagentSpeed.step(dt) * dt) % TURN;
    }
    // A list is made only where something is about to go into it: most frames have no electrons, and the shared empty list stands in for the rest.
    const toolFrames: ElectronFrame[] = look.electrons && tools.length > 0 ? [] : NONE;
    const toolTrails: ElectronFrame[] = look.electrons && look.trails && tools.length > 0 ? [] : NONE;
    const subagentFrames: ElectronFrame[] = look.electrons && subagents.length > 0 ? [] : NONE;
    if (look.electrons) {
      // Trails only appear at speed, and speed only comes from real events.
      const speed = still ? 0 : clamp((s.toolSpeed.value - 1.2) / 2.2, 0, 1);
      for (const record of tools) {
        toolFrames.push(placeElectron(record, this.toolPhase, TOOL_RING, 2.8, now));
        if (!look.trails || speed < 0.05) continue;
        for (let g = 1; g <= TRAIL_GHOSTS; g++) {
          const ghost = placeElectron(record, this.toolPhase - g * 0.2 * speed, TOOL_RING, 2.8, now);
          ghost.r *= 1 - 0.28 * g;
          ghost.opacity *= (0.5 - 0.18 * g) * speed;
          toolTrails.push(ghost);
        }
      }
      for (const record of subagents) {
        subagentFrames.push(placeElectron(record, this.subagentPhase, SUBAGENT_RING, 4.2, now));
      }
    }

    const target = this.pose(view, toolFrames[0] ?? subagentFrames[0] ?? null);

    // Overall amplitude. Dragging is the user's hand, so it is not scaled.
    const motion = this.inputs.drag ? 1 : behavior.motion;
    s.x.target = target.x * motion;
    s.y.target = target.y * motion;
    s.stretch.target = target.stretch * motion;
    s.rot.target = target.rot * motion;
    s.gazeX.target = clamp(target.gazeX, -1, 1);
    s.gazeY.target = clamp(target.gazeY, -1, 1);
    s.open.target = Math.max(0, target.open);
    s.dash.target = Math.max(0, target.dash);
    s.w.target = Math.max(0.2, target.w);
    s.arc.target = clamp(target.arc, -1.2, 1.2);
    s.pinch.target = clamp(target.pinch, 0, 1);
    s.lean.target = target.lean;
    s.slant.target = target.slant;
    s.wink.target = clamp(target.wink, 0, 1);
    s.asym.target = clamp(target.asym, -1, 1);
    s.lid.target = clamp(target.lid, 0, 0.9);
    s.pear.target = target.pear * look.morph;
    s.square.target = clamp(target.square * look.morph, 0, 1);
    const cel = look.shading === 'cel';
    s.shadeX.target = cel ? target.shadeX * look.shadeDepth : 0;
    s.shadeY.target = cel ? target.shadeY * look.shadeDepth : 0;
    s.lit.target = cel ? clamp(target.lit, 0, 1) : 1;
    s.hi.target = cel && look.highlight ? clamp(target.hi, 0, 1) : 0;
    s.blush.target = look.blush ? clamp(target.blush, 0, 1) : 0;

    const springiness = clamp(1.6 - 0.6 * behavior.bounce, 0.5, 2);
    s.x.damping = this.baseDamping.x * springiness;
    s.y.damping = this.baseDamping.y * springiness;
    s.stretch.damping = this.baseDamping.stretch * springiness;
    s.rot.damping = this.baseDamping.rot * springiness;

    // How the face gets from one expression to the next: eased with no
    // overshoot at one end, snapped like limited animation at the other.
    const snap = clamp(behavior.snap, 0, 1);
    const faceStiffness = lerp(105, 330, snap);
    const faceDamping = 2 * Math.sqrt(faceStiffness) * lerp(1, 0.72, snap);
    for (let i = 0; i < this.faceSprings.length; i++) {
      const spring = this.faceSprings[i] as Spring;
      spring.stiffness = faceStiffness;
      spring.damping = faceDamping;
    }
    const gazeStiffness = lerp(140, 420, snap);
    s.gazeX.stiffness = s.gazeY.stiffness = gazeStiffness;
    s.gazeX.damping = s.gazeY.damping = 2 * Math.sqrt(gazeStiffness) * lerp(1, 0.83, snap);

    const x = this.advance(s.x);
    const rawY = this.advance(s.y);
    let stretch = this.advance(s.stretch);
    const spin = still ? 0 : this.spin(view);
    const rot = this.advance(s.rot) + spin;
    const gazeX = this.advance(s.gazeX);
    const gazeY = this.advance(s.gazeY);
    const eyeTargets = this.eyeTargets;
    eyeTargets.open = this.advance(s.open);
    eyeTargets.dash = this.advance(s.dash);
    eyeTargets.w = this.advance(s.w);
    eyeTargets.arc = this.advance(s.arc);
    eyeTargets.pinch = this.advance(s.pinch);
    eyeTargets.lean = this.advance(s.lean);
    eyeTargets.slant = this.advance(s.slant);
    eyeTargets.wink = this.advance(s.wink);
    eyeTargets.asym = this.advance(s.asym);
    eyeTargets.lid = this.advance(s.lid);
    const pear = this.advance(s.pear);
    const square = this.advance(s.square);
    const shadeX = this.advance(s.shadeX);
    const shadeY = this.advance(s.shadeY);
    const lit = this.advance(s.lit);
    const hi = this.advance(s.hi);
    const blush = this.advance(s.blush);
    const toolRing = this.advance(s.toolRing);
    const subagentRing = this.advance(s.subagentRing);

    // The body is perched: it can leave the perch upward, but pushing down
    // turns into squash instead of sinking through the surface.
    const dragging = this.inputs.drag !== null;
    let y = rawY;
    if (rawY > 0 && !dragging) {
      stretch -= rawY * 0.02;
      y = rawY * 0.25;
    }
    // Stretch along fast vertical motion, squash on landing.
    stretch += clamp(Math.abs(s.y.velocity) * 0.0011, 0, 0.14);
    stretch = clamp(stretch, -0.32, 0.32);

    // Overlap: the eyes trail the body a touch when it moves.
    const lagX = still ? 0 : clamp(-s.x.velocity * 0.012, -2.5, 2.5);
    const lagY = still ? 0 : clamp(-s.y.velocity * 0.012, -2.5, 2.5);
    const eyeShiftX = gazeX * GAZE_REACH_X * look.eyeReach + lagX;
    const eyeShiftY = gazeY * GAZE_REACH_Y * look.eyeReach + lagY;
    const spacing = look.eyeSpacing * (1 - 0.1 * Math.abs(gazeX));
    const blink = this.blink(view, now);
    const { eyes, lidY, centers, shine } = shapeEyes(
      look,
      eyeTargets,
      blink,
      spacing,
      eyeShiftX,
      eyeShiftY,
      clamp(target.magnify, 0, 1.2),
      this.eyeCache,
    );

    // Rebuilt only when it changes by a visible amount.
    const pathSquare = Math.round(square * 200);
    const pathPear = Math.round(pear * 200);
    if (pathSquare !== this.pathSquare || pathPear !== this.pathPear) {
      this.pathSquare = pathSquare;
      this.pathPear = pathPear;
      this.path = bodyPath(square, pear);
    }
    // The ring is fed the body's motion and stepped. While it is moving, its own outline is drawn.
    this.estimateTravel(x, y);
    const outline = this.jellyFrame() ? this.jelly.outline(square, pear) : this.path;

    const body = this.body;
    body.x = x;
    body.y = y;
    body.rot = rot;
    body.spin = spin;
    body.vx = s.x.velocity;
    body.eyeShiftX = eyeShiftX;
    body.eyeShiftY = eyeShiftY;
    body.eyes = centers;
    const flair = this.decorate(view, body);
    // A pastime that ran its course did something for it: a coffee wakes it up.
    const ended = this.flair.takePastimeEnd();
    if (ended) engine.send({ type: 'pastime_end', ...ended }, now);
    // A pastime is due while it naps: it wakes itself up for it.
    if (this.flair.takePastimeStir()) engine.stir(now);
    const tone = toneFor(view);

    // The animator's own symbols go after the flair's, in one list.
    let emotes = flair.emotes;
    const own = this.emotes(view);
    if (own.length > 0) emotes = emotes.concat(own);
    const ripples = this.rippleFrames(now);
    const bodySx = (1 - stretch * 0.75) * flair.bodyScale;
    const bodySy = (1 + stretch) * flair.bodyScale;
    // A move may dress it in a cloth of its own for as long as it plays.
    this.stepCloth(flair.trailing ?? look.trailing, x, y, bodySx, bodySy);

    this.noteRest(view, ripples.length, toolFrames.length + subagentFrames.length, emotes, flair, blink);

    const lift = Math.max(0, -y);
    return {
      bodyX: x,
      bodyY: y,
      bodyRot: rot,
      bodySx,
      bodySy,
      bodyPath: outline,
      shadeX,
      shadeY,
      lit: clamp(lit, 0, 1),
      highlight: clamp(hi, 0, 1),
      blush: clamp(blush, 0, 1),
      blushX: eyeShiftX * 0.7,
      blushY: look.eyeY + look.eyeHeight / 2 + 2.6 + eyeShiftY * 0.5,
      blushSpread: spacing + 6,
      eyes,
      lidY,
      shadowScale: clamp(1 - lift * 0.025, 0.4, 1.1) * (1 - stretch * 0.5),
      shadowOpacity: look.shadow ? clamp(1 - lift * 0.035, 0.25, 1) : 0,
      tone: flair.powered && tone === 'normal' ? 'power' : tone,
      toolRingOpacity: clamp(toolRing, 0, 1),
      subagentRingOpacity: clamp(subagentRing, 0, 1),
      tools: toolFrames.length > 0 ? toolFrames : NONE,
      toolTrails: toolTrails.length > 0 ? toolTrails : NONE,
      subagents: subagentFrames.length > 0 ? subagentFrames : NONE,
      emotes: atMost(emotes, MAX_EMOTES),
      ripples: ripples.length > 0 ? ripples : NONE,
      worn: atMost(flair.worn, MAX_WORN),
      clothes: atMost(flair.clothes, MAX_CLOTHES),
      behind: atMost(flair.behind, MAX_BEHIND),
      held: atMost(flair.held, MAX_HELD),
      pastime: this.flair.pastime,
      pastimeVersion: this.flair.pastimeVersion,
      pastimeMood: this.flair.pastimeMood,
      pastimeFeeling: this.flair.pastimeFeeling,
      eyeCenters: centers,
      eyeGlyph: flair.eyeGlyph,
      mouth: flair.mouth,
      aura: flair.aura,
      arcs: atMost(flair.arcs, MAX_ARCS),
      flash: flair.flash,
      tint: flair.tint,
      eyePaint: flair.eyePaint,
      bodyOpacity: flair.bodyOpacity,
      camera: flair.camera,
      superpower: this.flair.superpower,
      backdrop: atMost(flair.backdrop, MAX_BACKDROP),
      eyeShine: look.eyeStyle === 'anime' ? shine : NONE,
      stroll: flair.stroll,
      goHome: flair.goHome,
      trails: this.trailing.frames(),
      trailsOpacity: flair.trailsOpacity,
    };
  }

  /**
   * Steps the cloth with the body's drawn pose, or puts it at rest on the body
   * when the motion is reduced. Dragged or thrown, the body's travel streams the
   * cloth out behind it.
   */
  private stepCloth(kind: TrailingName, x: number, y: number, sx: number, sy: number): void {
    const trailing = this.trailing;
    trailing.set(kind);
    if (kind === 'none') return;
    const anchor = this.trailAnchor;
    // The body pivots on the ground line, so its centre rises and falls as it squashes.
    anchor.x = x;
    anchor.y = y + BODY_RADIUS * (1 - sy);
    anchor.scaleX = sx;
    anchor.scaleY = sy;
    if (this.still) {
      trailing.snap(anchor);
      return;
    }
    const world = this.inputs.world;
    const moving = this.inputs.drag !== null || (world !== null && world.mode === 'airborne');
    const wind = this.trailWind;
    wind.x = 0;
    wind.y = 0;
    if (moving) {
      // The travel is in pixels a second: in units it is pushed back the other way, and capped.
      let wx = -(this.travelX / PX_PER_UNIT) * CLOTH_WIND;
      let wy = -(this.travelY / PX_PER_UNIT) * CLOTH_WIND;
      const pull = Math.hypot(wx, wy);
      if (pull > MAX_CLOTH_WIND) {
        wx *= MAX_CLOTH_WIND / pull;
        wy *= MAX_CLOTH_WIND / pull;
      }
      wind.x = wx;
      wind.y = wy;
    }
    trailing.step(this.dt, anchor, wind);
  }

  /**
   * The host sets the inputs; one that is not a usable number (a caret
   * position of NaN, say) is dropped rather than carried into the drawing.
   */
  private checkInputs(): void {
    const inputs = this.inputs;
    if (!usableVector(inputs.pointer)) inputs.pointer = null;
    if (!usableVector(inputs.caret)) inputs.caret = null;
    if (!usableVector(inputs.target)) inputs.target = null;
    const drag = inputs.drag;
    if (drag !== null && !(typeof drag === 'object' && Number.isFinite(drag.x) && Number.isFinite(drag.y))) inputs.drag = null;
    const world = inputs.world;
    if (world !== null && !(typeof world === 'object' && Number.isFinite(world.vx) && Number.isFinite(world.vy))) inputs.world = null;
    inputs.hover = inputs.hover === true;
  }

  private advance(spring: Spring): number {
    return this.still ? spring.snap() : spring.step(this.dt);
  }

  /**
   * The context the flair layer works from. One object, refilled: it is read
   * twice a frame (pose, then decorate) and never kept.
   */
  private flairContext(view: AvatarView): FlairContext {
    const still = this.still;
    const fidget = this.fidget;
    const ctx = this.context;
    ctx.view = view;
    ctx.now = view.now;
    ctx.t = still ? 0 : view.now / 1000;
    ctx.dt = this.dt;
    ctx.still = still;
    ctx.config = this.config;
    ctx.pointer = this.inputs.pointer;
    ctx.target = this.inputs.target;
    ctx.world = this.inputs.world;
    ctx.hover = this.inputs.hover;
    if (fidget) {
      this.fidgetNow.kind = fidget.kind;
      this.fidgetNow.q = clamp((view.now - fidget.since) / FIDGET_MS[fidget.kind], 0, 1);
      ctx.fidget = this.fidgetNow;
    } else {
      ctx.fidget = null;
    }
    ctx.wave = still ? null : needsWave(view, this.config);
    return ctx;
  }

  /**
   * The flair layer's drawings for this frame. If it throws (a pastime with a
   * bug in it), the body and eyes carry on without it, and it is reported once.
   */
  private decorate(view: AvatarView, body: BodyState): FlairFrame {
    try {
      return this.flair.decorate(this.flairContext(view), body);
    } catch (error) {
      this.reportFlair(error);
      return EMPTY_FLAIR;
    }
  }

  private reportFlair(error: unknown): void {
    if (this.flairFailed) return;
    this.flairFailed = true;
    if (typeof console !== 'undefined') console.error('[maru] the flair layer threw; drawing without it:', error);
  }

  /** Count frames in which nothing moved and nothing is about to. */
  private noteRest(
    view: AvatarView,
    ripples: number,
    electrons: number,
    emotes: readonly SpriteFrame[],
    flair: FlairFrame,
    blink: number,
  ): void {
    let calm =
      !this.still &&
      view.reaction === null &&
      this.fidget === null &&
      this.inputs.drag === null &&
      this.jelly.atRest &&
      this.trailing.atRest &&
      ripples === 0 &&
      electrons === 0 &&
      // Not only open lids: a blink that has just begun has them open still, and is under way all the same.
      blink === 1 &&
      !this.blinking(view.now) &&
      !this.gazeMoved &&
      this.flair.pastime === null &&
      this.flair.superpower === null &&
      flair.held.length === 0 &&
      flair.backdrop.length === 0 &&
      flair.arcs.length === 0 &&
      flair.flash === 0 &&
      flair.aura.opacity === 0 &&
      flair.eyeGlyph === null &&
      flair.mouth.opacity === 0 &&
      (this.inputs.world === null || this.inputs.world.mode === 'perched');
    // Only slow symbols (a nose bubble, a moon, drifting z's) may be showing.
    for (let i = 0; calm && i < emotes.length; i++) calm = SLOW_SYMBOLS.has((emotes[i] as SpriteFrame).kind);
    if (calm) {
      const s = this.springs;
      calm =
        Math.abs(s.x.velocity) < REST_SPEED &&
        Math.abs(s.y.velocity) < REST_SPEED &&
        Math.abs(s.rot.velocity) < REST_TURN_SPEED &&
        Math.abs(s.gazeX.velocity) < REST_GAZE_SPEED &&
        Math.abs(s.gazeY.velocity) < REST_GAZE_SPEED;
      for (let i = 0; calm && i < this.faceSprings.length; i++) calm = Math.abs((this.faceSprings[i] as Spring).velocity) < REST_FACE_SPEED;
    }
    this.restFrames = calm ? this.restFrames + 1 : 0;
  }

  // ── the soft body: the outline as a ring of springs ─────────────────────

  /**
   * A reaction puts its motion into the ring: a poke dents the side it came
   * from, a pet presses down from the top, a dizzy or startled moment shakes it.
   */
  private jellyReaction(reaction: ReactionType, pokeDir: number): void {
    const softness = this.config.behavior.jelly;
    if (this.still || !(softness > 0)) return;
    switch (reaction) {
      case 'poke':
        // The side the poke came from: the right for +1, the left for -1.
        this.jelly.poke(pokeDir < 0 ? Math.PI : 0, softness);
        break;
      case 'pet':
        this.jelly.squash(-Math.PI / 2, 0.4 * softness);
        break;
      case 'dizzy':
        this.jelly.shake(softness);
        break;
      case 'wake':
        this.jelly.shake(0.5 * softness);
        break;
      default:
        break;
    }
  }

  /**
   * The body's travel this frame, into `travelX` and `travelY` in pixels a second.
   * A held body is followed by its drawn position, a flying one by the perch's own
   * velocity; a body that is only posing needs neither. Read by the ring and the cloth.
   */
  private estimateTravel(x: number, y: number): void {
    const world = this.inputs.world;
    const dragging = this.inputs.drag !== null;
    const dt = this.dt;
    let vx = 0;
    let vy = 0;
    if (world !== null && (!dragging || world.mode === 'held')) {
      // On a perch the drawing stays put and the perch moves: carried by the
      // pointer or flying, its travel is the perch's.
      vx = world.vx;
      vy = world.vy;
    } else if (this.travelSeen && !this.still && dt > 0) {
      vx = ((x - this.bodyX) / dt) * PX_PER_UNIT;
      vy = ((y - this.bodyY) / dt) * PX_PER_UNIT;
    }
    // Kept here and not with the ring, so the cloth still feels a drag with the jelly switched off.
    this.travelSeen = true;
    this.bodyX = x;
    this.bodyY = y;
    this.travelX = vx;
    this.travelY = vy;
  }

  /**
   * Feeds the ring what the body did since the last frame, then steps it. A
   * held or thrown body stretches along its travel, in proportion to its speed,
   * and a sharp stop squashes it along the way it was going. Returns whether the
   * ring is moving, in which case its outline is drawn instead of the silhouette.
   */
  private jellyFrame(): boolean {
    const jelly = this.jelly;
    const softness = this.config.behavior.jelly;
    const dt = this.dt;
    if (this.still || !(softness > 0)) {
      jelly.reset();
      this.bodySeen = false;
      return false;
    }
    // Speeds are in pixels a second, as `estimateTravel` left them for this frame.
    const world = this.inputs.world;
    const dragging = this.inputs.drag !== null;
    const vx = this.travelX;
    const vy = this.travelY;
    const speed = Math.hypot(vx, vy);
    const flying = world !== null && world.mode === 'airborne';
    if ((dragging || flying) && speed > 0) {
      const amount = clamp(speed / THROW_SPEED, 0, 1.25) * THROW_STRETCH * softness;
      jelly.stretch(Math.atan2(vy, vx), Math.min(amount, MAX_STRETCH));
    } else {
      jelly.stretch(0, 0);
    }
    if (this.bodySeen && dt > 0 && this.bodySpeed >= STOP_FROM && this.bodySpeed - speed > STOP_DECEL * dt) {
      jelly.squash(this.bodyHeading, clamp(this.bodySpeed / THROW_SPEED, 0, 1) * STOP_SQUASH * softness);
    }
    jelly.step(dt);
    this.bodySeen = true;
    this.bodySpeed = speed;
    if (speed > 0) this.bodyHeading = Math.atan2(vy, vx);
    return !jelly.atRest;
  }

  // ── noticing changes: emotes, ripples, small acknowledgements ────────────

  private notice(view: AvatarView): void {
    const now = view.now;
    const emotes = this.config.behavior.emotes;

    if (view.reaction !== null && view.reactionSince !== this.seenReactionSince) {
      this.seenReactionSince = view.reactionSince;
      this.onReaction(view.reaction, now);
      this.jellyReaction(view.reaction, view.pokeDir);
    }

    if (view.state !== this.seenState) {
      // A blink covers the change of expression, the way an animator hides a cut.
      // It is a single blink: a second one that was scheduled would land in the middle of this one.
      if (this.seenState !== null && view.state !== 'sleeping' && !this.still) this.startBlink(now, false);
      this.seenState = view.state;
      if (view.state === 'needs_input') this.ripple(now, 28, 48, 0.8, 900);
      if (view.state === 'sleeping') this.nextZAt = now + 700;
    }

    // A wave while blocked on the user also sends a ring out.
    const wave = needsWaveIndex(view, this.config);
    if (wave !== this.seenWave) {
      this.seenWave = wave;
      if (wave >= 0) this.ripple(now, 28, 46, 0.7, 900);
    }

    // A batch of tools finishing gets a small satisfied nod.
    const hasTools = view.toolCount > 0;
    if (this.hadTools && !hasTools && view.turnSince !== null && view.reaction === null) {
      this.nodSince = now;
    }
    this.hadTools = hasTools;

    if (this.still) return;
    if (view.state === 'sleeping' && emotes.sleep && now >= this.nextZAt) {
      this.nextZAt = now + 1_250 + this.random() * 500;
      // What it breathes out, and from where, follows how it sleeps in what it wears.
      const snore = this.flair.snore(true);
      this.spawn({
        kind: snore.kind,
        text: snore.text,
        tone: snore.tone,
        born: now,
        life: 2_700,
        x: snore.x,
        y: snore.y,
        vx: snore.vx,
        vy: snore.vy,
        gravity: 0,
        wobble: 2.2,
        wobbleRate: 3,
        scale0: 0.45 * snore.size,
        scale1: 1.1 * snore.size,
        rot0: -12,
        spin: 9,
      });
    }
  }

  private onReaction(reaction: ReactionType, now: number): void {
    const emotes = this.config.behavior.emotes;
    switch (reaction) {
      case 'ack':
        this.ripple(now, 27, 38, 0.5, 500);
        break;
      case 'done':
        this.ripple(now, 28, 44, 0.6, 700);
        if (emotes.celebrate) this.burst('spark', now, 3, 24, 34);
        break;
      case 'celebrate':
        this.ripple(now, 28, 46, 0.7, 700);
        this.ripple(now + 180, 28, 52, 0.5, 900);
        if (emotes.celebrate) this.burst('spark', now, 8, 30, 46);
        break;
      case 'failed':
        if (emotes.sweat) {
          this.drop(now, -1);
          this.drop(now + 220, 1);
        }
        break;
      case 'tool_failed':
        if (emotes.sweat) this.drop(now, 1);
        break;
      case 'pet':
        if (emotes.love) {
          this.spawn({
            kind: 'heart',
            born: now,
            life: 1_250,
            x: (this.random() * 2 - 1) * 10,
            y: -24,
            vx: (this.random() * 2 - 1) * 4,
            vy: -15,
            gravity: 0,
            wobble: 2.6,
            wobbleRate: 5,
            scale0: 0.55,
            scale1: 1,
            rot0: (this.random() * 2 - 1) * 14,
            spin: 0,
          });
        }
        break;
      default:
        break;
    }
  }

  private burst(kind: EmoteKind, now: number, count: number, minSpeed: number, maxSpeed: number): void {
    for (let i = 0; i < count; i++) {
      // Fan out over the upper arc, away from the composer below.
      const angle = (-165 + (150 * (i + 0.5)) / count + (this.random() * 2 - 1) * 8) * RAD;
      const speed = lerp(minSpeed, maxSpeed, this.random());
      this.spawn({
        kind,
        born: now + i * 18,
        life: 850 + this.random() * 350,
        x: Math.cos(angle) * 20,
        y: Math.sin(angle) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 55,
        wobble: 0,
        wobbleRate: 0,
        scale0: 0.5 + this.random() * 0.5,
        scale1: 0.2,
        rot0: this.random() * 90,
        spin: (this.random() * 2 - 1) * 260,
      });
    }
  }

  private drop(now: number, side: number): void {
    this.spawn({
      kind: 'drop',
      born: now,
      life: 950,
      x: side * 19,
      y: -13,
      vx: side * 2,
      vy: 5,
      gravity: 26,
      wobble: 0,
      wobbleRate: 0,
      scale0: 0.75,
      scale1: 0.9,
      rot0: side * 14,
      spin: 0,
    });
  }

  private spawn(particle: Particle): void {
    if (this.still) return;
    if (this.particles.length >= MAX_EMOTES - 10) this.particles.shift();
    this.particles.push(particle);
  }

  private ripple(now: number, from: number, to: number, strength: number, life: number): void {
    if (this.still || !this.config.look.ripples) return;
    if (this.ripples.length >= MAX_RIPPLES) this.ripples.shift();
    this.ripples.push({ born: now, life, from, to, strength });
  }

  private rippleFrames(now: number): RippleFrame[] {
    // Dropped in place: no new list every frame.
    let kept = 0;
    for (const ripple of this.ripples) if (now - ripple.born < ripple.life) this.ripples[kept++] = ripple;
    this.ripples.length = kept;
    if (kept === 0) return NONE;
    const frames: RippleFrame[] = [];
    for (const ripple of this.ripples) {
      const q = (now - ripple.born) / ripple.life;
      if (q < 0) continue;
      const eased = 1 - (1 - q) * (1 - q);
      frames.push({ r: lerp(ripple.from, ripple.to, eased), opacity: ripple.strength * (1 - q) });
    }
    return frames;
  }

  private emotes(view: AvatarView): EmoteFrame[] {
    const now = view.now;
    const emotes = this.config.behavior.emotes;
    const frames: EmoteFrame[] = [];

    if (this.still) {
      // No motion: a fixed row of z's says the same thing.
      if (view.state === 'sleeping' && emotes.sleep) {
        const snore = this.flair.snore();
        const { kind, text, tone, x, y, size } = snore;
        frames.push(
          { kind, text, tone, x, y, scale: 0.55 * size, rot: -8, opacity: 0.9 },
          { kind, text, tone, x: x + 7, y: y - 8, scale: 0.8 * size, rot: 0, opacity: 0.9 },
          { kind, text, tone, x: x + 15, y: y - 17, scale: 1.05 * size, rot: 8, opacity: 0.9 },
        );
      }
    } else {
      let kept = 0;
      for (const p of this.particles) if (now - p.born < p.life) this.particles[kept++] = p;
      this.particles.length = kept;
      for (const p of this.particles) {
        const ms = now - p.born;
        if (ms < 0) continue;
        const age = ms / 1000;
        const q = ms / p.life;
        // One that knows about the ground, or the air, flies by the fuller rules.
        const physical = p.floor !== undefined || (p.drag !== undefined && p.drag > 0);
        if (physical) {
          TOSS.x = p.x;
          TOSS.y = p.y;
          TOSS.vx = p.vx;
          TOSS.vy = p.vy;
          TOSS.gravity = p.gravity;
          TOSS.floor = p.floor;
          TOSS.bounce = p.bounce;
          TOSS.drag = p.drag;
          TOSS.spin = p.spin;
          tossAt(age, TOSS, FLIGHT);
        }
        frames.push({
          kind: p.kind,
          x: (physical ? FLIGHT.x : p.x + p.vx * age) + p.wobble * Math.sin(age * p.wobbleRate),
          y: physical ? FLIGHT.y : p.y + p.vy * age + 0.5 * p.gravity * age * age,
          scale: lerp(p.scale0, p.scale1, q) * easeOutBack(Math.min(1, q * 6)),
          rot: p.rot0 + (physical ? FLIGHT.rot : p.spin * age),
          opacity: Math.min(1, q / 0.1) * (1 - smoothstep(0.6, 1, q)),
          text: p.text,
          tone: p.tone,
        });
      }
    }

    // Stars going round while dizzy.
    if (view.reaction === 'dizzy' && emotes.dizzy && !this.still) {
      const elapsed = now - view.reactionSince;
      const fade = 1 - smoothstep(0.75, 1, elapsed / Math.max(1, view.reactionUntil - view.reactionSince));
      for (let i = 0; i < 3; i++) {
        const angle = elapsed / 240 + (i * Math.PI * 2) / 3;
        frames.push({
          kind: 'spark',
          x: Math.cos(angle) * 14,
          y: -31 + Math.sin(angle) * 3.5,
          scale: 0.5 + 0.12 * Math.sin(angle),
          rot: elapsed / 4,
          opacity: fade,
        });
      }
    }

    return frames.length === 0 ? NONE : frames;
  }

  // ── pose ────────────────────────────────────────────────────────────────

  private pose(view: AvatarView, electron: ElectronFrame | null): Targets {
    const { look, behavior } = this.config;
    const still = this.still;
    const t = still ? 0 : view.now / 1000;
    // How much life the working motions have. Tracks real events, so it fades
    // when the agent goes quiet instead of pretending to be busy.
    const life = still ? 0 : 0.3 + 0.7 * view.energy;
    const cursor = gazeToward(this.inputs.pointer, 220);

    // One object, filled afresh each frame.
    const p = resetTargets(this.targets, look.eyeLean);

    switch (view.state) {
      case 'idle': {
        p.stretch = 0.014 * osc(t, 4.2);
        const rest = still ? CENTRE : this.wander(view.now);
        p.gazeX = cursor ? lerp(rest.x, cursor.x, 0.85) : rest.x;
        p.gazeY = cursor ? lerp(rest.y, cursor.y, 0.85) : rest.y;
        p.rot = p.gazeX * 3;
        break;
      }
      case 'watching': {
        // Leans in over the composer, more eagerly the faster you type.
        const caret = gazeToward(this.inputs.caret, 160);
        p.gazeX = caret ? caret.x * 0.9 : 0;
        p.gazeY = caret ? Math.max(0.35, caret.y * 0.9) : 0.75;
        p.open = 1.06 + 0.14 * view.typing;
        p.w = 1 + 0.06 * view.typing;
        p.rot = p.gazeX * 4;
        p.stretch = -0.012 + (still ? 0 : 0.02 * view.typing * osc(t, 0.26));
        p.pear = 0.1;
        break;
      }
      case 'thinking': {
        // Looks up and away, one eye narrowed, and swaps sides now and then.
        // The shaded crescent circles slowly, like a phase of the moon.
        const side = still ? -1 : Math.tanh(3 * osc(t, 9));
        p.gazeX = 0.6 * side;
        p.gazeY = -0.65 + 0.07 * osc(t, 3.1);
        p.rot = 6 * side;
        p.lean = 11 * side;
        p.asym = -0.55 * side;
        p.open = 0.96;
        p.stretch = 0.012 * osc(t, 3.2);
        p.pear = -0.15;
        const phase = still ? -2.3 : t * 1.15;
        p.shadeX = 4.6 * Math.cos(phase);
        p.shadeY = 4.6 * Math.sin(phase);
        break;
      }
      case 'streaming': {
        // Follows its own writing: sweeps left to right, then returns.
        const sweep = still ? 0 : ((t / 1.6) % 1) * 2 - 1;
        p.gazeX = 0.5 * sweep * life;
        p.gazeY = -0.45;
        p.open = 0.9;
        p.lid = 0.12;
        p.stretch = 0.014 * osc(t, 0.9) * life;
        p.shadeX = REST_SHADE.x + 2.6 * sweep * life;
        break;
      }
      case 'working':
        this.workingPose(p, view, t, life, electron);
        // The shading breathes with real activity.
        p.shadeX *= 1 + 0.35 * osc(t, 1.1) * life;
        p.shadeY *= 1 + 0.35 * osc(t, 1.1) * life;
        break;
      case 'compacting':
        squeeze(p);
        p.stretch = -0.2 + 0.03 * osc(t, 0.6);
        p.square = 0.75;
        p.pear = 0.3;
        p.shadeX = 0;
        p.shadeY = -5;
        break;
      case 'offline':
        p.gazeY = 0.5;
        p.open = 0.55;
        p.lid = 0.3;
        p.slant = 12;
        p.lean = 0;
        p.stretch = -0.04 + 0.008 * osc(t, 6);
        p.rot = -4;
        p.pear = 0.4;
        p.lit = 0;
        p.hi = 0;
        break;
      case 'needs_input': {
        // Big round eyes on you, fully lit, standing tall.
        round(p);
        p.gazeX = cursor ? cursor.x * 0.5 : 0;
        p.gazeY = cursor ? cursor.y * 0.5 : 0.1;
        p.rot = 9;
        p.stretch = 0.03;
        p.pear = -0.25;
        p.shadeX = 0;
        p.shadeY = 0;
        if (view.needsReason === 'question') {
          p.asym = 0.4;
          p.rot = 13;
        }
        const wave = still ? null : needsWave(view, this.config);
        if (wave !== null) {
          // How big the wave is follows the person's own loudness setting.
          const loud = clamp(behavior.attention, 0, 1.5);
          p.y = -10 * loud * Math.sin(Math.PI * Math.min(1, wave * 2.2));
          p.rot += 12 * loud * Math.sin(wave * Math.PI * 6) * (1 - wave);
        }
        break;
      }
      case 'sleeping':
        // Melted into a puddle, shaded from above, breathing slowly.
        asleep(p);
        p.stretch = -0.07 + 0.03 * osc(t, 6.5);
        p.rot = -5;
        p.gazeY = 0.3;
        p.pear = 0.6;
        p.shadeX = 0;
        p.shadeY = 6.5;
        p.hi = 0;
        break;
    }

    if (view.drowsiness > 0) {
      const d = view.drowsiness;
      p.lid = Math.max(p.lid, 0.55 * d);
      p.gazeX *= 1 - 0.7 * d;
      p.gazeY = lerp(p.gazeY, 0.35, 0.7 * d);
      p.pear += 0.3 * d;
      // Nodding off: the head dips, then catches itself.
      if (!still && d > 0.4) p.stretch -= 0.05 * d * Math.max(0, osc(t, 2.8));
    }

    if (
      behavior.hover &&
      this.inputs.hover &&
      view.reaction === null &&
      (view.state === 'idle' || view.state === 'watching')
    ) {
      // Pointer over it: perks up, hoping to be petted.
      p.open *= 1.1;
      p.w *= 1.08;
      p.stretch += 0.025;
      p.blush = Math.max(p.blush, 0.3);
      p.lid = 0;
    }

    if (!still) {
      this.applyFidget(p, view, electron, cursor);
      this.applyNod(p, view.now);
    }
    this.applyReaction(p, view, cursor);
    try {
      this.flair.pose(p, this.flairContext(view));
    } catch (error) {
      this.reportFlair(error);
    }

    const drag = this.inputs.drag;
    if (drag) {
      const reach = Math.hypot(drag.x, drag.y);
      round(p);
      p.x = drag.x;
      p.y = drag.y;
      p.stretch = Math.min(0.16, reach * 0.005);
      p.rot = clamp(drag.x * 0.6, -18, 18);
      p.pear = 0.35;
      p.wink = 0;
    }
    return p;
  }

  private workingPose(
    p: Targets,
    view: AvatarView,
    t: number,
    life: number,
    electron: ElectronFrame | null,
  ): void {
    switch (view.toolKind) {
      case 'read':
        // Eyes travel along the lines.
        p.gazeX = 0.6 * osc(t, 1.7) * life;
        p.gazeY = -0.15;
        p.open = 0.95;
        p.slant = -4;
        break;
      case 'search': {
        // Darts from spot to spot, wide-eyed.
        const slot = Math.floor(view.now / 430);
        p.gazeX = (hash(slot) * 2 - 1) * 0.75 * life;
        p.gazeY = (hash(slot + 91) * 2 - 1) * 0.4 * life;
        wide(p);
        break;
      }
      case 'edit':
        // Head down, concentrating, tapping along.
        p.gazeX = 0.35 * osc(t, 0.7) * life;
        p.gazeY = 0.6;
        p.lid = 0.22;
        p.lean = 2;
        p.slant = -6;
        p.stretch = 0.016 * osc(t, 0.35) * life;
        p.pear = 0.15;
        break;
      case 'shell':
        // Braced and staring it down.
        p.gazeY = 0.1;
        p.lid = 0.28;
        p.lean = 0;
        p.slant = -11;
        p.w = 1.05;
        p.square = 0.35;
        p.stretch = 0.012 * osc(t, 0.5) * life;
        break;
      case 'web':
        // Looking far off.
        p.gazeX = 0.45 * osc(t, 5);
        p.gazeY = -0.65;
        wide(p);
        p.rot = 3 * osc(t, 5);
        p.pear = -0.15;
        break;
      default:
        // No tool of its own (waiting on subagents) or an unclassified one:
        // watch whatever is circling.
        if (electron) lookAt(p, electron, 0.8);
        p.stretch = 0.01 * osc(t, 2.4) * life;
        break;
    }
  }

  /** Where the eyes rest when nothing is asking for them. */
  private wander(now: number): { x: number; y: number } {
    if (!this.config.behavior.saccades) {
      const t = now / 1000;
      return { x: 0.25 * osc(t, 11), y: 0.12 * osc(t, 7, 1) };
    }
    if (now >= this.wanderUntil) {
      const roll = this.random();
      this.wanderTarget =
        roll < 0.2
          ? { x: 0, y: 0.05 }
          : { x: (this.random() * 2 - 1) * 0.6, y: (this.random() * 2 - 1) * 0.3 - 0.05 };
      this.wanderUntil = now + 1_100 + this.random() * 2_600;
      this.gazeMoved = true;
    }
    this.wanderDueAt = this.wanderUntil;
    return this.wanderTarget;
  }

  // ── fidgets: idle life and boredom ──────────────────────────────────────

  private applyFidget(
    p: Targets,
    view: AvatarView,
    electron: ElectronFrame | null,
    cursor: { x: number; y: number } | null,
  ): void {
    const { behavior } = this.config;
    const now = view.now;
    const busy =
      view.state === 'thinking' || view.state === 'streaming' || view.state === 'working';
    // Boredom comes from quiet, not from length. A long run that is busy
    // throughout keeps it engaged; a long wait with nothing arriving does not.
    // Quiet time builds while no events come in and drains three times as
    // fast once they do, so the odd heartbeat is enough to hold its interest.
    // While an exchange is on, it is paying attention to the user: no boredom builds up, and no idle fidget plays.
    const talking = view.talk !== null;
    if (!busy || talking) this.quietMs = 0;
    else if (view.energy < QUIET_BELOW) this.quietMs += this.dt * 1000;
    else this.quietMs = Math.max(0, this.quietMs - this.dt * 3000);
    const boredom =
      busy && behavior.boredom && !talking
        ? smoothstep(behavior.boredAfterMs, behavior.boredAfterMs * 3, this.quietMs)
        : 0;
    const mode: 'idle' | 'bored' | 'none' =
      behavior.fidgets <= 0 || talking || view.reaction !== null || this.inputs.drag !== null
        ? 'none'
        : view.state === 'idle' && view.drowsiness < 0.3 && !this.inputs.hover
          ? 'idle'
          : boredom > 0
            ? 'bored'
            : 'none';

    if (mode !== this.fidgetMode) {
      this.fidgetMode = mode;
      this.fidget = null;
      this.nextFidgetAt = now + this.fidgetGap(mode, boredom, now - view.stateSince) * 0.6;
    }
    if (boredom > 0) p.lid = Math.max(p.lid, 0.22 * boredom);
    if (mode === 'none') return;

    if (this.fidget && now - this.fidget.since >= FIDGET_MS[this.fidget.kind]) {
      this.fidget = null;
      this.nextFidgetAt = now + this.fidgetGap(mode, boredom, now - view.stateSince);
    }
    if (!this.fidget && now >= this.nextFidgetAt) {
      const pool = mode === 'idle' ? IDLE_FIDGETS : BORED_FIDGETS;
      // Worn out, it mostly yawns and stretches.
      const tired = behavior.life && view.life.fatigue > 0.5 && this.random() < 0.45;
      const kind: FidgetKind = tired
        ? this.random() < 0.6
          ? 'yawn'
          : 'stretchUp'
        : (pool[Math.floor(this.random() * pool.length)] ?? 'glance');
      this.fidget = { kind, since: now, side: this.random() < 0.5 ? -1 : 1 };
      this.fidgetNoted = false;
    }
    if (!this.fidget) this.fidgetDueAt = this.nextFidgetAt;
    const fidget = this.fidget;
    if (!fidget) return;

    const q = clamp((now - fidget.since) / FIDGET_MS[fidget.kind], 0, 1);
    const hump = Math.sin(Math.PI * q);
    // Ease in and out, holding in the middle.
    const hold = smoothstep(0, 0.2, q) * (1 - smoothstep(0.75, 1, q));

    switch (fidget.kind) {
      case 'glance':
        p.gazeX = lerp(p.gazeX, 0.95 * fidget.side, hold);
        p.gazeY = lerp(p.gazeY, -0.1, hold);
        break;
      case 'hop':
        p.y -= 7 * hump;
        blend(p, wide, hump);
        break;
      case 'tilt':
        p.rot += 12 * fidget.side * hold;
        p.asym += 0.35 * fidget.side * hold;
        blend(p, wide, hold * 0.6);
        break;
      case 'wiggle':
        p.rot += 8 * Math.sin(q * Math.PI * 4) * (1 - q);
        p.stretch += 0.035 * Math.sin(q * Math.PI * 4) * (1 - q);
        blend(p, happy, hump);
        break;
      case 'lookup':
        p.gazeX = lerp(p.gazeX, 0.2 * fidget.side, hold);
        p.gazeY = lerp(p.gazeY, -0.95, hold);
        blend(p, wide, hold);
        p.pear -= 0.15 * hold;
        break;
      case 'wink':
        p.wink = hold;
        p.rot += 6 * fidget.side * hold;
        p.blush = Math.max(p.blush, 0.35 * hold);
        break;
      case 'doubleTake': {
        // Glances away, comes back, then snaps back again wide-eyed.
        const first = smoothstep(0, 0.12, q) * (1 - smoothstep(0.28, 0.4, q));
        const second = smoothstep(0.5, 0.58, q) * (1 - smoothstep(0.85, 1, q));
        p.gazeX = lerp(p.gazeX, 0.9 * fidget.side, Math.max(first, second));
        blend(p, round, second);
        p.stretch += 0.04 * second;
        break;
      }
      case 'stretchUp':
        // A long stretch with the eyes scrunched, then a settle.
        p.stretch += 0.16 * hump;
        p.pear -= 0.3 * hump;
        blend(p, squeeze, smoothstep(0.1, 0.3, q) * (1 - smoothstep(0.65, 0.85, q)));
        break;
      case 'eyeRoll': {
        const angle = q * Math.PI * 2 * fidget.side - Math.PI / 2;
        p.gazeX = lerp(p.gazeX, 0.85 * Math.cos(angle), hold);
        p.gazeY = lerp(p.gazeY, 0.75 * Math.sin(angle), hold);
        break;
      }
      case 'skeptical':
        // One eye narrowed at whatever the pointer is doing.
        blend(p, halfLid, hold);
        p.asym += 0.6 * fidget.side * hold;
        p.rot += 5 * fidget.side * hold;
        if (cursor) {
          p.gazeX = lerp(p.gazeX, cursor.x, hold);
          p.gazeY = lerp(p.gazeY, cursor.y, hold);
        }
        break;
      case 'sigh':
        p.stretch += 0.07 * Math.sin(q * Math.PI * 2);
        blend(p, halfLid, hold);
        p.pear += 0.25 * hold;
        break;
      case 'yawn':
        p.stretch += 0.13 * hump;
        p.rot -= 6 * hold;
        blend(p, squeeze, hold);
        break;
      case 'glanceUser':
        // A sideways look at you: are we there yet?
        p.gazeX = lerp(p.gazeX, cursor ? cursor.x : 0, hold);
        p.gazeY = lerp(p.gazeY, cursor ? cursor.y : 0.35, hold);
        blend(p, halfLid, hold);
        break;
      case 'watchElectron':
        if (electron) lookAt(p, electron, hold);
        break;
      case 'slump':
        p.stretch -= 0.08 * hold;
        p.pear += 0.4 * hold;
        blend(p, halfLid, hold);
        p.gazeX = lerp(p.gazeX, 0.3 * fidget.side, hold);
        p.gazeY = lerp(p.gazeY, 0.5, hold);
        break;
      case 'whistle':
        // Looks away and sways, whistling a note or two.
        p.gazeX = lerp(p.gazeX, 0.7 * fidget.side, hold);
        p.gazeY = lerp(p.gazeY, -0.5, hold);
        p.rot += 5 * Math.sin(q * Math.PI * 4) * hold;
        if (!this.fidgetNoted && q > 0.15 && this.config.behavior.emotes.music) {
          this.fidgetNoted = true;
          for (let i = 0; i < 2; i++) {
            this.spawn({
              kind: 'note',
              born: now + i * 520,
              life: 1_500,
              x: 17 * fidget.side,
              y: -15,
              vx: 6 * fidget.side,
              vy: -11,
              gravity: 0,
              wobble: 3,
              wobbleRate: 6,
              scale0: 0.6,
              scale1: 0.95,
              rot0: -8,
              spin: 20,
            });
          }
        }
        break;
    }
  }

  private fidgetGap(mode: 'idle' | 'bored' | 'none', boredom: number, idleMs: number): number {
    const rate = Math.max(0.1, this.config.behavior.fidgets);
    // Idle a long while, it settles down.
    if (mode === 'idle') return ((7_000 + this.random() * 11_000) * idleCalm(idleMs)) / rate;
    // The more bored, the more often.
    return (lerp(16_000, 7_000, boredom) + this.random() * 6_000) / rate;
  }

  /** A small satisfied dip when a batch of tools finishes. */
  private applyNod(p: Targets, now: number): void {
    const q = (now - this.nodSince) / NOD_MS;
    if (q < 0 || q >= 1) return;
    const hump = Math.sin(Math.PI * q);
    p.stretch -= 0.05 * hump;
    p.open *= 1 - 0.45 * hump;
  }

  // ── reactions: short one-shots over the base pose ───────────────────────

  private applyReaction(
    p: Targets,
    view: AvatarView,
    cursor: { x: number; y: number } | null,
  ): void {
    if (view.reaction === null) return;
    const still = this.still;
    const elapsed = view.now - view.reactionSince;
    const q = still
      ? 0.5
      : clamp(elapsed / Math.max(1, view.reactionUntil - view.reactionSince), 0, 1);
    const hump = Math.sin(Math.PI * q);
    const fade = 1 - q;

    switch (view.reaction) {
      case 'ack':
        // Catches the message: a quick eager hop.
        p.y -= 6 * hump;
        p.stretch += 0.06 * hump;
        wide(p);
        p.pear = -0.2 * hump;
        break;
      case 'done':
        // Anticipation: a quick crouch, then two hops.
        if (!still && q < 0.12) p.stretch -= 0.15 * Math.sin((q / 0.12) * Math.PI);
        p.y -= still ? 0 : 11 * Math.abs(Math.sin(smoothstep(0.1, 1, q) * Math.PI * 2));
        p.rot += still ? 0 : 6 * Math.sin(q * Math.PI * 2);
        happy(p);
        p.blush = 0.65;
        p.gazeX *= 0.3;
        p.gazeY = 0;
        p.shadeX = 0;
        p.shadeY = 0;
        break;
      case 'celebrate':
        // The choreography is in the flair layer; this is only the face.
        happy(p);
        p.blush = 0.85;
        break;
      case 'failed':
        if (!still && elapsed < 500) {
          p.x += 3.5 * Math.sin((elapsed / 500) * Math.PI * 6) * (1 - elapsed / 500);
        }
        sad(p);
        p.stretch -= 0.08;
        p.pear = 0.45;
        p.gazeX = 0;
        p.gazeY = 0.6;
        p.rot = -5;
        // Gloom: the shade comes down from the top.
        p.shadeX = 0;
        p.shadeY = 5.5;
        p.hi = 0;
        break;
      case 'tool_failed':
        if (!still) p.x += 2 * Math.sin(q * Math.PI * 5) * fade;
        squeeze(p);
        p.stretch -= 0.04 * fade;
        break;
      case 'poke':
        p.stretch -= 0.16 * fade;
        p.x -= view.pokeDir * 3 * fade;
        p.rot -= view.pokeDir * 7 * fade;
        p.pear = 0.3 * fade;
        if (q < 0.45) {
          squeeze(p);
        } else {
          happy(p);
          p.blush = 0.45;
        }
        break;
      case 'pet':
        happy(p);
        p.blush = 0.9;
        p.stretch -= 0.035;
        p.pear = 0.25;
        p.rot += still ? 0 : 5 * osc(view.now / 1000, 0.8);
        if (cursor) {
          p.gazeX = cursor.x * 0.4;
          p.gazeY = cursor.y * 0.4;
        }
        break;
      case 'dizzy':
        round(p);
        p.w = 1.25;
        if (!still) {
          const angle = (elapsed / 350) * Math.PI * 2;
          p.gazeX = 0.8 * Math.cos(angle) * (0.3 + 0.7 * fade);
          p.gazeY = 0.8 * Math.sin(angle) * (0.3 + 0.7 * fade);
          p.rot += 11 * Math.sin((elapsed / 700) * Math.PI * 2) * fade;
          p.x += 2 * Math.sin(elapsed / 110) * fade;
          p.asym = 0.5 * Math.sin((elapsed / 260) * Math.PI * 2) * fade;
          p.pear = 0.3 * Math.sin((elapsed / 500) * Math.PI * 2) * fade;
        }
        break;
      case 'wake':
        // Startles awake, round-eyed, then settles.
        p.stretch += 0.13 * hump;
        p.y -= 3 * hump;
        if (q < 0.6) round(p);
        p.pear = -0.2 * hump;
        break;
    }
  }

  /** Full turn for a celebration. Added after the spring so it stays crisp. */
  private spin(view: AvatarView): number {
    const now = view.now;
    if (view.reaction === 'celebrate' && view.reactionSince !== this.spinSeen) {
      this.spinSeen = view.reactionSince;
      // One full turn, in the air, during the leap. A celebration that comes
      // while it is still turning does not start the turn over.
      if (!(now < this.spinTo)) {
        const length = Math.max(1, view.reactionUntil - view.reactionSince);
        this.spinFrom = view.reactionSince + 0.09 * length;
        this.spinTo = view.reactionSince + 0.32 * length;
      }
    }
    // The turn runs on its own clock: a reaction that takes over half-way
    // round (a failure, another celebration) lets it finish, instead of the
    // face snapping back the way it came.
    if (!(now < this.spinTo)) return 0;
    return 360 * smoothstep(this.spinFrom, this.spinTo, now);
  }

  // ── blinking ────────────────────────────────────────────────────────────

  /** 1 is open, 0 is shut. */
  private blink(view: AvatarView, now: number): number {
    if (this.still) return 1;
    // Asleep or held it starts no new blink, but one already under way runs
    // its course: lids that are shut do not spring open in a frame.
    if (view.state !== 'sleeping' && this.inputs.drag === null) {
      if (this.nextBlinkAt === 0) this.scheduleBlink(view, now);
      if (now >= this.nextBlinkAt) {
        this.startBlink(now, this.random() < 0.15);
        this.scheduleBlink(view, now);
      }
      this.blinkDueAt = this.nextBlinkAt;
    }
    return this.lids(now);
  }

  /** A blink is under way, from the moment it begins (the lids still open) until the last of it is over. */
  private blinking(now: number): boolean {
    const elapsed = now - this.blinkStart;
    return elapsed >= 0 && elapsed < BLINK_SHUT_MS + BLINK_OPEN_MS + (this.blinkDouble ? BLINK_AGAIN_MS : 0);
  }

  /** How open the lids are from blinking alone: 1 is open, 0 is shut. */
  private lids(now: number): number {
    const single = blinkCurve(now - this.blinkStart);
    const second = this.blinkDouble ? blinkCurve(now - this.blinkStart - BLINK_AGAIN_MS) : 1;
    return Math.min(single, second);
  }

  /**
   * Begin a blink from wherever the lids are. One begun on top of another (a
   * change of state in the middle of a blink, a scheduled blink in the middle
   * of the one that covers a cut) carries on shutting from there, rather than
   * starting again from open, which showed as a one-frame flicker.
   */
  private startBlink(now: number, double: boolean): void {
    this.blinkStart = now - BLINK_SHUT_MS * (1 - this.lids(now));
    this.blinkDouble = double;
  }

  private scheduleBlink(view: AvatarView, now: number): void {
    // People blink less when concentrating; so does this.
    const focused = view.state === 'working' || view.state === 'thinking';
    // Someone listening keeps their eyes on you: far fewer blinks while the voice is being heard.
    const listening = view.talk === 'listening' ? 2.4 : 1;
    const rate = Math.max(0.05, this.config.behavior.blinkRate);
    const min = ((focused ? 4_000 : 2_600) * listening) / rate;
    const max = ((focused ? 9_000 : 6_000) * listening) / rate;
    this.nextBlinkAt = now + min + this.random() * (max - min);
  }

  // ── electrons ───────────────────────────────────────────────────────────

  private stepElectrons(
    records: Map<string, ElectronRecord>,
    order: ElectronRecord[],
    tracked: readonly Tracked[],
    max: number,
    dt: number,
    now: number,
    out: ElectronRecord[],
  ): ElectronRecord[] {
    const still = this.still;
    // \`order\` holds the map's records in the map's own order, so a plain loop over it visits them as iterating the map would.
    for (let i = 0; i < order.length; i++) (order[i] as ElectronRecord).present = false;
    const count = Math.min(max, tracked.length);
    for (let i = 0; i < count; i++) {
      const item = tracked[i] as Tracked;
      let record = records.get(item.id);
      if (!record) {
        record = {
          id: item.id,
          offset: NaN,
          scale: 0,
          present: true,
          failed: false,
          since: item.since,
          born: now,
        };
        records.set(item.id, record);
        order.push(record);
      }
      record.present = true;
      record.failed = item.failed;
    }

    // Scratch lists, reused: this runs twice a frame.
    const present = this.present;
    present.length = 0;
    for (let i = 0; i < order.length; i++) {
      const record = order[i] as ElectronRecord;
      if (record.present) present.push(record);
    }
    sortBySince(present);
    const glide = 1 - Math.exp(-dt * 5);
    for (let index = 0; index < present.length; index++) {
      const record = present[index] as ElectronRecord;
      const slot = (index / present.length) * Math.PI * 2;
      if (Number.isNaN(record.offset) || still) {
        record.offset = slot;
      } else {
        // Ease along the shortest way round to the new slot.
        const diff = Math.atan2(Math.sin(slot - record.offset), Math.cos(slot - record.offset));
        record.offset += diff * glide;
      }
    }

    const ease = still ? 1 : 1 - Math.exp(-dt * 11);
    // The ones that are running come first, and no more than `max` go out in
    // all: a renderer draws only that many, so ones that have finished and
    // are fading must never take the places of ones that have just begun.
    out.length = 0;
    let kept = 0;
    for (let i = 0; i < order.length; i++) {
      const record = order[i] as ElectronRecord;
      record.scale += ((record.present ? 1 : 0) - record.scale) * ease;
      if (!record.present && !(record.scale >= 0.03)) {
        records.delete(record.id);
        continue;
      }
      order[kept++] = record;
      if (record.present && !Number.isNaN(record.offset)) out.push(record);
    }
    order.length = kept;
    for (let i = 0; i < order.length; i++) {
      if (out.length >= max) break;
      const record = order[i] as ElectronRecord;
      if (!record.present && !Number.isNaN(record.offset)) out.push(record);
    }
    return out;
  }
}

// ── helpers ───────────────────────────────────────────────────────────────

/**
 * Builds both eyes. Each is one thick stroke from A to B through a bend, so
 * every expression is the same shape with different numbers and they all
 * morph into each other.
 *
 * Whatever has not changed since the last frame is handed back as the very
 * same object, so an eye at rest makes no garbage. Nothing handed out is ever
 * changed afterwards: a new value always gets a new object.
 */
function shapeEyes(
  look: AvatarConfig['look'],
  t: Record<EyeKey, number>,
  blink: number,
  spacing: number,
  shiftX: number,
  shiftY: number,
  magnify: number,
  cache: EyesCache,
): EyesCache['out'] {
  const bounds = EYE_BOUNDS;
  bounds.top = Infinity;
  bounds.bottom = -Infinity;
  const left = cache.left;
  const right = cache.right;
  shapeEye(-1, look, t, blink, spacing, shiftX, shiftY, magnify, left);
  shapeEye(1, look, t, blink, spacing, shiftX, shiftY, magnify, right);
  const lidY = t.lid > 0.01 ? bounds.top + t.lid * (bounds.bottom - bounds.top) : -100;
  const cy = look.eyeY + shiftY;
  const last = cache.out;
  const eyes: [EyeFrame, EyeFrame] =
    last.eyes[0] === left.frame && last.eyes[1] === right.frame ? last.eyes : [left.frame, right.frame];
  const shine =
    last.shine[0] === left.glints[0] && last.shine[1] === left.glints[1] && last.shine[2] === right.glints[0] && last.shine[3] === right.glints[1]
      ? last.shine
      : [left.glints[0], left.glints[1], right.glints[0], right.glints[1]];
  const centers: EyesCache['out']['centers'] =
    last.centers[0].x === -spacing + shiftX && last.centers[1].x === spacing + shiftX && last.centers[0].y === cy
      ? last.centers
      : [
          { x: -spacing + shiftX, y: cy },
          { x: spacing + shiftX, y: cy },
        ];
  if (eyes === last.eyes && shine === last.shine && centers === last.centers && lidY === last.lidY) return last;
  cache.out = { eyes, lidY, centers, shine };
  return cache.out;
}

/** How far up and down the two eyes reach, filled in as each is shaped. */
const EYE_BOUNDS = { top: Infinity, bottom: -Infinity };

function shapeEye(
  side: -1 | 1,
  look: AvatarConfig['look'],
  t: Record<EyeKey, number>,
  blink: number,
  spacing: number,
  shiftX: number,
  shiftY: number,
  magnify: number,
  cache: EyeCache,
): void {
  const W = look.eyeWidth;
  const baseReach = Math.max(0, look.eyeHeight - W) / 2;
  const shut = Math.max(1 - blink, side === -1 ? clamp(t.wink, 0, 1) : 0);
  const open = Math.max(0, t.open * (1 - side * t.asym * 0.3)) * (1 - shut);
  const dash = Math.max(t.dash, shut);
  // Through a magnifying glass the right eye looms large.
  const loom = side === 1 ? 1 + 0.3 * magnify : 1;
  const reach = baseReach * loom;
  const thickness = W * loom * lerp(Math.max(0.2, t.w), 0.44, shut);
  // Vertical reach closes first, then the dash grows, so a blink squeezes
  // shut rather than tumbling over.
  const ey = Math.max(0.01, reach * open);
  const ex = W * 0.62 * dash * smoothstep(0.15, 1, dash);
  const upright = ey / (ey + ex + 0.001);
  // A slant means "inner ends up" for a dash and "tops inward" for a
  // capsule, which are opposite rotations.
  const angle = (t.lean * upright - side * t.slant * 1.2 * (2 * upright - 1)) * RAD;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  const cx = side * spacing + shiftX;
  const cy = look.eyeY + shiftY;
  // Each point turned by the angle: (x cos - y sin, x sin + y cos).
  const hx0 = side * ex;
  const hx = hx0 * cos - ey * sin;
  const hy = hx0 * sin + ey * cos;
  const bendX = -side * t.pinch * W * 0.75 * upright;
  const bendY = t.arc * W * 0.95 * (1 - upright);
  const bx = bendX * cos - bendY * sin;
  const by = bendX * sin + bendY * cos;
  const sharp = clamp(t.pinch, 0, 1);

  const ax = cx - hx;
  const ay = cy - hy;
  const zx = cx + hx;
  const zy = cy + hy;
  const kx = cx + bx;
  const ky = cy + by;
  // A quadratic bend, raised to a cubic so it can sharpen into a chevron.
  const c1x = lerp(ax + (2 / 3) * (kx - ax), kx, sharp);
  const c1y = lerp(ay + (2 / 3) * (ky - ay), ky, sharp);
  const c2x = lerp(zx + (2 / 3) * (kx - zx), kx, sharp);
  const c2y = lerp(zy + (2 / 3) * (ky - zy), ky, sharp);

  EYE_BOUNDS.top = Math.min(EYE_BOUNDS.top, cy - Math.abs(hy) - thickness / 2);
  EYE_BOUNDS.bottom = Math.max(EYE_BOUNDS.bottom, cy + Math.abs(hy) + thickness / 2);

  // Two glints, a big one up top and a small one below, on an open eye only.
  const glossy = upright * clamp(open * 1.4, 0, 1) * (1 - clamp(t.pinch, 0, 1)) * (1 - shut);
  const g1x0 = -thickness * 0.17;
  const g1y0 = -ey * 0.5 - thickness * 0.1;
  const g2x0 = thickness * 0.2;
  const g2y0 = ey * 0.55 + thickness * 0.06;
  cache.glint(
    cx + (g1x0 * cos - g1y0 * sin),
    cy + (g1x0 * sin + g1y0 * cos),
    thickness * 0.2 * glossy,
    cx + (g2x0 * cos - g2y0 * sin),
    cy + (g2x0 * sin + g2y0 * cos),
    thickness * 0.1 * glossy,
  );
  cache.stroke(ax, ay, c1x, c1y, c2x, c2y, zx, zy, thickness);
}

type Glint = { x: number; y: number; r: number };

/**
 * The last stroke and glints made for one eye. Most frames an eye has not
 * moved by a hundredth of a unit: the same path text and the same objects are
 * handed back instead of being built again.
 */
class EyeCache {
  private readonly keys = new Float64Array(8).fill(Number.NaN);
  private d = '';
  frame: EyeFrame = { d: '', width: Number.NaN };
  glints: [Glint, Glint] = [
    { x: Number.NaN, y: 0, r: 0 },
    { x: Number.NaN, y: 0, r: 0 },
  ];

  stroke(ax: number, ay: number, c1x: number, c1y: number, c2x: number, c2y: number, zx: number, zy: number, width: number): void {
    const k = this.keys;
    const kax = Math.round(ax * 100);
    const kay = Math.round(ay * 100);
    const kc1x = Math.round(c1x * 100);
    const kc1y = Math.round(c1y * 100);
    const kc2x = Math.round(c2x * 100);
    const kc2y = Math.round(c2y * 100);
    const kzx = Math.round(zx * 100);
    const kzy = Math.round(zy * 100);
    if (
      k[0] !== kax || k[1] !== kay || k[2] !== kc1x || k[3] !== kc1y ||
      k[4] !== kc2x || k[5] !== kc2y || k[6] !== kzx || k[7] !== kzy
    ) {
      k[0] = kax;
      k[1] = kay;
      k[2] = kc1x;
      k[3] = kc1y;
      k[4] = kc2x;
      k[5] = kc2y;
      k[6] = kzx;
      k[7] = kzy;
      // The same text `f` would give: each value rounded to hundredths.
      this.d = `M${kax / 100} ${kay / 100}C${kc1x / 100} ${kc1y / 100} ${kc2x / 100} ${kc2y / 100} ${kzx / 100} ${kzy / 100}`;
    }
    if (this.frame.d !== this.d || this.frame.width !== width) this.frame = { d: this.d, width };
  }

  glint(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): void {
    const [a, b] = this.glints;
    if (a.x !== x1 || a.y !== y1 || a.r !== r1 || b.x !== x2 || b.y !== y2 || b.r !== r2) {
      this.glints = [
        { x: x1, y: y1, r: r1 },
        { x: x2, y: y2, r: r2 },
      ];
    }
  }
}

/** Both eyes' caches, and the last set of eyes made from them. */
class EyesCache {
  readonly left = new EyeCache();
  readonly right = new EyeCache();
  out: {
    eyes: [EyeFrame, EyeFrame];
    lidY: number;
    centers: [{ x: number; y: number }, { x: number; y: number }];
    shine: Glint[];
  } = {
    eyes: [this.left.frame, this.right.frame],
    lidY: Number.NaN,
    centers: [
      { x: Number.NaN, y: 0 },
      { x: Number.NaN, y: 0 },
    ],
    shine: [],
  };
}

/** Where the silhouette's handles are written, so the path builder allocates nothing. */
const handles = new Float64Array(5);

/**
 * The silhouette: four curves. `square` pushes it toward a rounded square;
 * `pear` moves the widest point down (positive) or up (negative).
 */
export function bodyPath(square: number, pear: number): string {
  const R = BODY_RADIUS;
  silhouetteHandles(square, pear, R, handles);
  const kTopX = handles[0] as number;
  const kTopY = handles[1] as number;
  const kBottomX = handles[2] as number;
  const kBottomY = handles[3] as number;
  const widest = handles[4] as number;
  return (
    `M0 ${-R}` +
    `C${f(kTopX)} ${-R} ${R} ${f(widest - kTopY)} ${R} ${f(widest)}` +
    `C${R} ${f(widest + kBottomY)} ${f(kBottomX)} ${R} 0 ${R}` +
    `C${f(-kBottomX)} ${R} ${-R} ${f(widest + kBottomY)} ${-R} ${f(widest)}` +
    `C${-R} ${f(widest - kTopY)} ${f(-kTopX)} ${-R} 0 ${-R}Z`
  );
}

/** A number for a path, to two decimals (see `format.ts`). */
const f = fixed2;

/** At most `max` items: the list itself when it already fits, which is nearly always. */
function atMost<T>(items: T[], max: number): T[] {
  return items.length <= max ? items : items.slice(0, max);
}

const CENTRE = { x: 0, y: 0 } as const;
const TURN = Math.PI * 2;

function usableVector(vector: { dx: number; dy: number } | null): boolean {
  return vector === null || (typeof vector === 'object' && Number.isFinite(vector.dx) && Number.isFinite(vector.dy));
}
/**
 * The one empty list every frame shares for anything it has none of. Frozen:
 * a frame is something to read, and this makes sure no one writes into it.
 */
const NONE = Object.freeze([]) as unknown as never[];

/** Frames in a row with nothing moving before it counts as at rest. */
const REST_AFTER_FRAMES = 8;
/**
 * Speeds slow enough to draw at half the rate without it showing: under a
 * tenth of a unit between two frames at 30 a second. The body is 52 units
 * across; a gaze of 1 is about 7 units; the face springs are about 10.
 */
const REST_SPEED = 2;
const REST_TURN_SPEED = 5;
const REST_GAZE_SPEED = 0.08;
const REST_FACE_SPEED = 0.08;
/** Symbols that drift slowly enough to be drawn less often. */
const SLOW_SYMBOLS: ReadonlySet<string> = new Set(['bubble', 'moon', 'z']);

/**
 * Sort electrons by when they began, in place and stable, as
 * \`Array.prototype.sort\` with \`a.since - b.since\` would. An insertion sort:
 * the list is short and nearly in order every frame, and it allocates nothing,
 * where the built-in sort makes a working copy each time.
 */
function sortBySince(list: ElectronRecord[]): void {
  for (let i = 1; i < list.length; i++) {
    const record = list[i] as ElectronRecord;
    let j = i - 1;
    while (j >= 0 && (list[j] as ElectronRecord).since - record.since > 0) {
      list[j + 1] = list[j] as ElectronRecord;
      j--;
    }
    list[j + 1] = record;
  }
}

/** A pose's starting point, filled into `p` so no new object is needed. */
function resetTargets(p: Targets, lean: number): Targets {
  p.x = 0;
  p.y = 0;
  p.stretch = 0;
  p.rot = 0;
  p.gazeX = 0;
  p.gazeY = 0;
  p.open = 1;
  p.dash = 0;
  p.w = 1;
  p.arc = 0;
  p.pinch = 0;
  p.lean = lean;
  p.slant = 0;
  p.wink = 0;
  p.asym = 0;
  p.lid = 0;
  p.magnify = 0;
  p.pear = 0;
  p.square = 0;
  p.shadeX = REST_SHADE.x;
  p.shadeY = REST_SHADE.y;
  p.lit = 1;
  p.hi = 1;
  p.blush = 0;
  return p;
}

function restingTargets(): Targets {
  return resetTargets({} as Targets, 0);
}

/**
 * What the flair layer would draw if it had nothing to add. Made once and
 * frozen: it is what a frame gets every time the flair layer throws, and
 * nothing that receives a frame writes into it.
 */
const EMPTY_FLAIR: FlairFrame = Object.freeze({
  emotes: NONE,
  backdrop: NONE,
  worn: NONE,
  clothes: NONE,
  behind: NONE,
  held: NONE,
  eyeGlyph: null,
  mouth: Object.freeze({ d: '', opacity: 0 }),
  aura: Object.freeze({ outer: '', mid: '', inner: '', opacity: 0 }),
  arcs: NONE,
  flash: 0,
  tint: null,
  eyePaint: null,
  camera: null,
  bodyScale: 1,
  bodyOpacity: 1,
  trailsOpacity: 1,
  trailing: null,
  powered: false,
  stroll: null,
  goHome: false,
});

const DAY_MS = 86_400_000;

/** The `[min, max]` the animator accepts for a numeric setting. */
type Bounds = Readonly<Record<string, readonly [number, number]>>;
/** The names a string setting may take: a list of them, or anything that can say whether a name is one. */
type Choices = Readonly<Record<string, { includes(value: unknown): boolean }>>;

/**
 * The widest values the animator accepts for each numeric setting of `look`
 * and `behavior`. Every slider in the settings panel fits inside its range
 * (converted to the stored unit), and so does every preset and the defaults.
 * The upper ends are several times a slider's top: they stop absurd values,
 * not a host that wants more. Durations are in milliseconds, with the floor
 * the code already gives them where it has one.
 */
export const CONFIG_RANGES = {
  look: {
    shadeDepth: [0, 8],
    morph: [0, 4],
    eyeWidth: [0, 40],
    eyeHeight: [0, 88],
    eyeSpacing: [0, 52],
    eyeY: [-40, 24],
    eyeLean: [-100, 100],
    eyeReach: [0, 6],
    propScale: [0.1, 6],
  },
  behavior: {
    motion: [0, 6],
    bounce: [0, 6],
    snap: [0, 4],
    fidgets: [0, 12],
    blinkRate: [0, 12],
    attention: [0, 6],
    roam: [0, 12],
    pastimeEveryMs: [5_000, DAY_MS],
    pastimeWakeMs: [0, DAY_MS],
    pastimeJitterMs: [0, DAY_MS],
    boredAfterMs: [0, DAY_MS],
    needsFirstWaveMs: [0, DAY_MS],
    needsRepeatFromMs: [0, DAY_MS],
    needsRepeatEveryMs: [1_500, DAY_MS],
    superpowerStage: [0, 800],
    jelly: [0, 4],
  },
} as const;

/** The names each string setting of `look` may take. */
const LOOK_CHOICES: Choices = {
  shading: ['cel', 'flat', 'soft'],
  eyeStyle: ['anime', 'glow'],
  // The older single choice: anything in the wardrobe, built in or from a pack, in whichever slot it belongs.
  wearable: { includes: (value) => value === 'none' || slotOf(value) !== null },
  trailing: TRAILING,
};

/** The names each string setting of `behavior` may take. */
const BEHAVIOR_CHOICES: Choices = {
  sleepStyle: SLEEP_STYLES,
  superpowerWear: SUPERPOWER_WEAR,
};

/**
 * The configuration with every number it uses made usable. A setting that is
 * not a finite number (NaN from a bad slider, a string from storage) would
 * otherwise reach a spring and leave the face as NaN for good; it falls back
 * to the default instead. A number outside its range (see CONFIG_RANGES) is
 * brought to the nearest end of it, so a negative size cannot flip a drawing
 * and a huge blink rate cannot blink every frame. A configuration with nothing
 * wrong is returned as is.
 */
export function sanitizeConfig(config: AvatarConfig): AvatarConfig {
  if (config === null || typeof config !== 'object') return DEFAULT_CONFIG;
  const look = fixValues(config.look, DEFAULT_CONFIG.look, CONFIG_RANGES.look, LOOK_CHOICES);
  const behavior = fixValues(config.behavior, DEFAULT_CONFIG.behavior, CONFIG_RANGES.behavior, BEHAVIOR_CHOICES);
  const emotes =
    behavior.emotes !== null && typeof behavior.emotes === 'object' ? behavior.emotes : DEFAULT_CONFIG.behavior.emotes;
  if (look === config.look && behavior === config.behavior && emotes === config.behavior.emotes) return config;
  return { ...config, look, behavior: emotes === behavior.emotes ? behavior : { ...behavior, emotes } };
}

function fixValues<T extends object>(given: T, defaults: T, bounds: Bounds, choices: Choices): T {
  if (given === null || typeof given !== 'object') return defaults;
  let fixed: T | null = null;
  for (const key of Object.keys(defaults) as (keyof T & string)[]) {
    const fallback = defaults[key];
    const value: unknown = given[key];
    let next: unknown = value;
    if (typeof fallback === 'number') {
      const range = bounds[key];
      if (typeof value !== 'number' || !Number.isFinite(value)) next = fallback;
      else if (range) next = clamp(value, range[0], range[1]);
    } else if (choices[key] && !choices[key].includes(value)) {
      next = fallback;
    } else if (fallback !== null && typeof fallback === 'object' && !Array.isArray(fallback) && (value === null || typeof value !== 'object')) {
      // A group of settings (what each kind of tool holds, say) that is not one at all: reading into it would throw.
      next = fallback;
    }
    if (next === value) continue;
    fixed ??= { ...given };
    fixed[key] = next as T[keyof T & string];
  }
  return fixed ?? given;
}

function placeElectron(
  record: ElectronRecord,
  phase: number,
  ring: { rx: number; ry: number; tiltDeg: number },
  radius: number,
  now: number,
): ElectronFrame {
  const angle = phase + record.offset;
  const tilt = ring.tiltDeg * RAD;
  const ex = Math.cos(angle) * ring.rx;
  const ey = Math.sin(angle) * ring.ry;
  const depth = Math.sin(angle);
  // A new electron pops in a little oversized.
  const pop = 1 + 0.6 * Math.max(0, 1 - (now - record.born) / 260);
  return {
    x: ex * Math.cos(tilt) - ey * Math.sin(tilt),
    y: ex * Math.sin(tilt) + ey * Math.cos(tilt),
    r: radius * record.scale * pop * (1 + 0.18 * depth),
    opacity: clamp(record.scale * 1.4, 0, 1) * (depth > 0 ? 1 : 0.6),
    front: depth > 0,
    failed: record.failed,
  };
}

function toneFor(view: AvatarView): Tone {
  if (view.reaction === 'failed') return 'error';
  if (view.state === 'needs_input') return 'attention';
  if (view.state === 'offline') return 'muted';
  return 'normal';
}

/** Which wave this is while blocked on the user: -1 none yet, 0 first, 1.. repeats. */
function needsWaveIndex(view: AvatarView, config: AvatarConfig): number {
  if (view.needsSince === null) return -1;
  const { needsFirstWaveMs, needsRepeatFromMs, needsRepeatEveryMs } = config.behavior;
  const waited = view.now - view.needsSince;
  if (waited >= needsRepeatFromMs) {
    return 1 + Math.floor((waited - needsRepeatFromMs) / Math.max(1_500, needsRepeatEveryMs));
  }
  return waited >= needsFirstWaveMs ? 0 : -1;
}

/** Progress 0..1 through a wave, or null when not waving. */
function needsWave(view: AvatarView, config: AvatarConfig): number | null {
  if (view.needsSince === null) return null;
  const { needsFirstWaveMs, needsRepeatFromMs, needsRepeatEveryMs } = config.behavior;
  const waited = view.now - view.needsSince;
  if (waited >= needsFirstWaveMs && waited < needsFirstWaveMs + NEEDS_WAVE_MS) {
    return (waited - needsFirstWaveMs) / NEEDS_WAVE_MS;
  }
  if (waited >= needsRepeatFromMs) {
    const into = (waited - needsRepeatFromMs) % Math.max(1_500, needsRepeatEveryMs);
    if (into < NEEDS_WAVE_MS) return into / NEEDS_WAVE_MS;
  }
  return null;
}

/** Eye-open multiplier over the course of a blink: shut fast, open slower. */
function blinkCurve(elapsed: number): number {
  if (elapsed < 0 || elapsed > BLINK_SHUT_MS + BLINK_OPEN_MS) return 1;
  if (elapsed < BLINK_SHUT_MS) return lerp(1, 0, elapsed / BLINK_SHUT_MS);
  return lerp(0, 1, (elapsed - BLINK_SHUT_MS) / BLINK_OPEN_MS);
}

/** A blink: how long the lids take to shut, and to open again. */
const BLINK_SHUT_MS = 70;
const BLINK_OPEN_MS = 140;
/** A double blink's second one starts this long after the first. */
const BLINK_AGAIN_MS = 260;

function lookAt(p: Targets, electron: ElectronFrame, amount: number): void {
  p.gazeX = lerp(p.gazeX, clamp(electron.x / 40, -1, 1), amount);
  p.gazeY = lerp(p.gazeY, clamp(electron.y / 22, -1, 1), amount);
}
