import { TRAILING, type AvatarConfig, type TrailingName } from './config';
import type { Costume } from './superpower-kit';
import type { AvatarView, BaseState, EmotionId, PastimeId, TalkPhase } from './events';
import {
  blend,
  fierce,
  gazeToward,
  halfLid,
  happy,
  round,
  sad,
  squeeze,
  wide,
  type Targets,
} from './expressions';
import { dayPart, idleCalm } from './life';
import { Pastimes } from './pastimes';
import { Superpowers } from './superpowers';
import { emitKind, fitProp, isBuiltInProp, type PropDef, type PropHold, type PropPoint, type PropShape } from './props';
import { FACE_WEARABLES, TOOL_PROPS, TOP_WEARABLES, type Paint, type SpriteKind, type WearableName } from './shapes';
import { addedFeeling, addedWearable, addedWearableNames, type FeelingKit, type FeelingMoment } from './registry';
import { NOTHING_WORN, outfitOf, wearInfo, wearing, type WearInfo, type Wearing } from './wardrobe';
import { settleFor, signatureSleep, type Settle, type SignatureSleep } from './sleepwear';
import { Spring, clamp, easeOutBack, hash, lerp, osc, smoothstep } from './spring';
import type { WorldMode } from './world';

/**
 * Everything layered on top of the base character, in the language of manga
 * and anime: oversized props, focus lines, impact flashes, lettered sound
 * effects, the big ! and ?, wearables, the hands, feet and mouth that appear
 * when needed, the staged power-up, and the victory celebration.
 *
 * The animator owns the body and eyes; this adjusts their targets and returns
 * the extra drawings for the frame.
 */

/** One sprite to draw. Coordinates are avatar units around the body's centre. */
export interface SpriteFrame {
  kind: SpriteKind;
  x: number;
  y: number;
  scale: number;
  /** Extra horizontal scale, for flat things that spin. */
  sx?: number;
  /** Degrees. */
  rot: number;
  opacity: number;
  /** For `sfx`: the lettering, and its colour. */
  text?: string;
  tone?: Paint;
  /** For `custom`: the drawing itself, and the point in it that sits at `x`, `y`. */
  shapes?: readonly PropShape[];
  ox?: number;
  oy?: number;
}

/** A free-flying sprite the host animates for us. */
export interface ParticleSpec {
  kind: SpriteKind;
  born: number;
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  wobble: number;
  wobbleRate: number;
  scale0: number;
  scale1: number;
  rot0: number;
  spin: number;
  /** The height of the ground: with it the particle bounces and comes to rest. Needs `gravity`. */
  floor?: number;
  /** How much of its speed a bounce keeps, 0..1. */
  bounce?: number;
  /** How quickly the air slows it, per second. Ignored once it has a `floor` to bounce on. */
  drag?: number;
  text?: string;
  tone?: Paint;
}

/** What the perch physics is doing, in pixels per second. */
export interface WorldInput {
  mode: WorldMode;
  vx: number;
  vy: number;
  facing: -1 | 1;
}

export interface FlairHost {
  spawn(particle: ParticleSpec): void;
  ripple(now: number, from: number, to: number, strength: number, life: number): void;
  random(): number;
}

export interface FlairContext {
  view: AvatarView;
  now: number;
  /** Seconds, or 0 when motion is reduced. */
  t: number;
  dt: number;
  still: boolean;
  config: AvatarConfig;
  pointer: { dx: number; dy: number } | null;
  target: { dx: number; dy: number } | null;
  world: WorldInput | null;
  hover: boolean;
  /** The fidget playing right now and how far through it is. */
  fidget: { kind: string; q: number } | null;
  /** Progress through a wave while blocked on the user, or null. */
  wave: number | null;
}

export interface BodyState {
  x: number;
  y: number;
  rot: number;
  /**
   * The part of `rot` that is a full turn in the air (a celebration's spin),
   * in degrees. What follows the body's lean only loosely still goes all the
   * way round with a turn, so it ends where it began.
   */
  spin: number;
  /** Horizontal speed of the body, avatar units per second. */
  vx: number;
  eyeShiftX: number;
  eyeShiftY: number;
  /** Where each eye is centred. */
  eyes: [{ x: number; y: number }, { x: number; y: number }];
}

export interface FlairFrame {
  emotes: SpriteFrame[];
  /** Behind the body: focus lines and sunbursts. */
  backdrop: SpriteFrame[];
  /** On the body: wearables and moment props. Drawn inside the body's squash. */
  worn: SpriteFrame[];
  /** Clothing on the body, clipped to its outline: the body slot, and a mask that wraps the face. */
  clothes: SpriteFrame[];
  /** Behind the body: what it wears on its back. */
  behind: SpriteFrame[];
  /** Beside the body: props, hands, feet. They follow the body but do not squash. */
  held: SpriteFrame[];
  /** A symbol that replaces both eyes for a moment. */
  eyeGlyph: { kind: SpriteKind; amount: number; rot: number; scale: number } | null;
  mouth: { d: string; opacity: number };
  aura: { outer: string; mid: string; inner: string; opacity: number };
  /** Lightning crawling over the aura. */
  arcs: string[];
  /** 0..1: an impact frame. The body goes white for an instant. */
  flash: number;
  /** A colour washed over the body, under the eyes; null for none. */
  tint: { paint: Paint; amount: number } | null;
  /** The eyes in another colour; null for their own. */
  eyePaint: Paint | null;
  /** The whole body larger or smaller, from where it stands. 1 is its own size. */
  bodyScale: number;
  /** The body itself fading: 0 is gone. */
  bodyOpacity: number;
  /** The cloth trailing behind it for now, in place of the look's own: a move's costume. Null for the look's own. */
  trailing: TrailingName | null;
  /** How solid the cloth trailing behind it is: 0 while its cape is its blanket. */
  trailsOpacity: number;
  /** Where the picture looks from while a superpower directs it; null for the plain view. */
  camera: { x: number; y: number; zoom: number; rot: number; cut?: boolean } | null;
  powered: boolean;
  /** One-shot: stroll this many pixels along the ledge. */
  stroll: number | null;
  /** One-shot: walk back to the home spot. */
  goHome: boolean;
}

const NO_AURA = { outer: '', mid: '', inner: '', opacity: 0 };
/** No lightning: one shared list, never changed. */
const NO_ARCS: string[] = [];
const arcPath = (arc: { d: string }): string => arc.d;
/** How often the aura's flames are redrawn. Faster than this the eye sees no difference. */
const FLAME_MS = 33;
/** What the mouth's path is while it is shut and not drawn. */
const MOUTH_SHUT = 'M-2.2 11.6C-2.2 11.59 2.2 11.59 2.2 11.6C2.2 11.61 -2.2 11.61 -2.2 11.6Z';
/** How long it gathers energy before the transformation bursts. */
const POWER_CHARGE_MS = 950;
/** How much of the aura is left while the mode is on but nothing is happening. */
const POWER_SIMMER = 0.34;
const CELEBRATE = { crouch: 190, leap: 850, land: 260 } as const;
/** The states an exchange with the user is layered over. Waiting on the user, offline and asleep keep their own looks. */
const TALK_STATES: ReadonlySet<BaseState> = new Set<BaseState>(['idle', 'watching', 'thinking', 'streaming', 'working', 'compacting']);
/** A pause this long between the words starts a new burst of them, and each burst gets a nod. */
const TALK_PAUSE_MS = 300;
const TALK_NOD_MS = 360;
/** The mouth shuts between these many milliseconds after the last character of the words. */
const TALK_SHUT_FROM_MS = 180;
const TALK_SHUT_TO_MS = 330;
/** The sound arcs are rebuilt this often, and travel out over this long. */
const SOUND_REBUILD_MS = 50;
const SOUND_PERIOD_MS = 420;
/** Where the arcs start, just outside the head; how far each arc reaches round the head either side of level, in radians; their thickness. */
const SOUND_RADIUS = 27.5;
const SOUND_HALF_ANGLE = 0.5;
const SOUND_WIDTH = 1.8;

type Slot<T extends string = SpriteKind> = { shown: T | null; target: T | null };
/** Where each hold puts a custom prop, relative to the body's centre. */
const HOLD_AT: Record<PropHold, PropPoint> = {
  side: { x: 31, y: 4 },
  front: { x: 0, y: 20 },
  high: { x: 31, y: -12 },
  overhead: { x: 0, y: -45 },
};
/** Where a hand should be, plus any fast wobble laid over the glide. */
type Reach = { x: number; y: number; wx?: number; wy?: number };

/** What it breathes out asleep, and where from. */
export interface Snore {
  kind: SpriteKind;
  /** For lettering: the letter, and its colour. */
  text: string | undefined;
  tone: Paint | undefined;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How big, against the usual z. */
  size: number;
}

/** Where a settled thing is: the change to make to a sprite drawn about the origin. */
interface Placed {
  x: number;
  y: number;
  rot: number;
  scale: number;
  sx: number;
  opacity: number;
  cos: number;
  sin: number;
}

/** The colours a unicorn dreams in. */
const RAINBOW: readonly Paint[] = ['fxRed', 'fxOrange', 'fxGold', 'fxGreen', 'fxCyan', 'fxPurple', 'fxPink'];

export class Flair {
  private seenReactionSince = -1;
  private seenState: BaseState | null = null;
  private stateSince = 0;
  private seenNeedsSince: number | null = null;
  private seenPowered = false;
  private powerBurstAt = Infinity;
  private powerBurstSince = -Infinity;

  private lastBulbAt = -Infinity;
  private failTimes: number[] = [];
  private petTimes: number[] = [];
  private yawnTeared = false;

  private prop: Slot<string> = { shown: null, target: null };
  private readonly propScale = new Spring(0, 300, 20);
  private head: Slot = { shown: null, target: null };
  private readonly headScale = new Spring(0, 300, 20);
  /** What it wears, slot by slot: worked out again only when the look or the packs change. */
  private wearFor: unknown = null;
  private wearPacks: readonly string[] | null = null;
  private wearNow: Wearing = NOTHING_WORN;
  private partyUntil = -Infinity;
  private bandageUntil = -Infinity;
  private readonly bandage = new Spring(0, 200, 22);
  private readonly wornLag = new Spring(0, 110, 7);
  private readonly magnify = new Spring(0, 260, 22);
  private propWanted: string | null = null;
  /** Where a custom prop is, as a direction to look in. */
  private propLook: PropPoint | null = null;
  private customTick = 0;
  private seenCodaSince = -1;
  private nextLifeAt = 0;
  private nextStarAt = 0;
  private readonly moonlight = new Spring(0, 40, 12);
  /** When the work in hand went quiet, and how stalled it looks. */
  private stallSince: number | null = null;
  private readonly stall = new Spring(0, 60, 14);
  /** Seconds as props count them: they slow almost to a stop when nothing is arriving. */
  private propClock = 0;
  private codaFeeling: EmotionId | null = null;
  private propHoldUntil = -Infinity;
  /** Two hands that glide from one job to the next and tuck into the body between them. */
  private readonly handRig = ([-1, 1] as const).map((side) => ({
    side,
    x: new Spring(side * 13, 210, 25),
    y: new Spring(9, 210, 25),
    out: new Spring(0, 260, 25),
  }));

  private readonly mouthOpen = new Spring(0, 300, 24);
  private readonly mouthWide = new Spring(0, 260, 24);
  private readonly mouthTilt = new Spring(0, 220, 22);
  private readonly feetOut = new Spring(0, 320, 24);
  private readonly glyph = new Spring(0, 320, 26);
  private glyphKind: SpriteKind = 'eyeStar';
  private readonly cloud = new Spring(0, 260, 20);

  private readonly power = new Spring(0, 80, 12);
  private nextEmberAt = 0;
  private nextRockAt = 0;
  private nextStreakAt = 0;
  private nextArcAt = 0;
  private nextRumbleAt = 0;
  private nextRingAt = 0;
  private wasBlazing = false;
  private arcs: { d: string; until: number }[] = [];
  /** The arcs as the frame wants them: rebuilt only when one is added or expires. */
  private arcPaths: string[] = NO_ARCS;
  /** The aura's flames, redrawn at most every FLAME_MS: three rings of text are the dearest thing in a powered frame. */
  private readonly flames = { at: Number.NEGATIVE_INFINITY, amount: -1, outer: '', mid: '', inner: '' };
  private flashAt = -Infinity;
  private flashStrength = 0;

  /** The exchange the talking looks follow: its phase start, so one exchange is told from the next. */
  private talkKey = -1;
  /** How many characters of its words have been counted, and how many beats they have made. */
  private talkChars = 0;
  private talkBeats = 0;
  /** When the newest character arrived, how open it asks the mouth to be, when the words last grew, and when the current burst of them began. */
  private talkBeatAt = -Infinity;
  private talkBeatOpen = 0;
  private talkGrowAt = -Infinity;
  private talkBurstAt = -Infinity;
  /** How open the speaking mouth is asked to be, and how wide it grins, as set by `speakingMouth`. */
  private speakOpen = 0;
  private speakGrin = 0;
  /** The sound arcs: how far they have come in, and the bucket and count their drawing was built for. */
  private readonly sound = new Spring(0, 200, 22);
  private soundBucket = -1;
  private soundCount = -1;
  private soundShapes: PropShape[] | null = null;

  private nextTwinkleAt = 0;
  private sweepTick = 0;
  private wrenchTick = 0;
  private nextZapAt = 0;
  private nextGlintAt = 0;
  private glintAt = -Infinity;
  // What it wears: the propeller's spin, the pom-pom's bounce, the lamp, the scope's readings.
  private bladePhase = 0;
  private bladeSpeed = 2.4;
  private readonly pomY = new Spring(0, 150, 6);
  private readonly lampOn = new Spring(0, 90, 14);
  private scopeBlownAt = -Infinity;
  private scopeChargeSeen = -Infinity;
  private nextShadesSweepAt = 0;
  private shadesSweepAt = -Infinity;
  /** Scratch point for placing a moving part, so placing one allocates nothing. */
  private readonly wornAt = { x: 0, y: 0 };
  /**
   * Bedtime: how far each slot has settled for the night. What it carries goes
   * down first, then its glasses slip, then its hat; each overshoots a little
   * and comes back, and the same on waking.
   */
  private readonly bedBack = new Spring(0, 120, 13);
  private readonly bedFace = new Spring(0, 80, 10);
  private readonly bedHead = new Spring(0, 60, 8.5);
  /** How far into its outfit's own sleep it is. */
  private readonly bedPose = new Spring(0, 46, 13.6);
  private readonly bed = { head: 0, face: 0, back: 0, pose: 0, breath: 0.5 };
  /** Each of those springs, with how stiff it is going to sleep and waking up. */
  private readonly bedSprings: readonly (readonly [Spring, number, number])[] = [
    [this.bedBack, 24, 120],
    [this.bedFace, 13, 100],
    [this.bedHead, 8.5, 80],
    [this.bedPose, 11, 60],
  ];
  /** The outfit it is wearing whole, and the signature sleep being played (kept while it fades). */
  private outfitNow: string | null = null;
  private signature: SignatureSleep | null = null;
  /** How shut-eyed the doze pastime has it: its hat and glasses slip then too. */
  private dozing = 0;
  private readonly placed: Placed = { x: 0, y: 0, rot: 0, scale: 1, sx: 1, opacity: 1, cos: 1, sin: 0 };
  /** Where the thing on its back ended up this frame, for what a signature sleep draws with it. */
  private readonly backPlace: Placed = { x: 0, y: 0, rot: 0, scale: 1, sx: 1, opacity: 1, cos: 1, sin: 0 };
  private readonly snoring: Snore = { kind: 'z', text: undefined, tone: undefined, x: 15, y: -19, vx: 5, vy: -9, size: 1 };
  private snoreRainbow = false;
  private snoreCount = 0;
  private trailsSolid = 1;
  /**
   * How far it has changed for a superpower: at 0 it wears its own clothes, by
   * the halfway point they are off, and at 1 the move's costume is fully on.
   */
  private readonly undressed = new Spring(0, 90, 19);
  private wasUndressed = false;
  /** The costume of the move playing (kept while it comes off after), what that comes to slot by slot, and its trailing cloth. */
  private costume: Costume | null = null;
  private costumeWear: Wearing = NOTHING_WORN;
  private costumeTrailing: TrailingName = 'none';
  /** Whether the costume, not its own clothes, is what is drawn this frame. */
  private costumeShown = false;
  private nextPurrAt = 0;
  private nextNightSparkAt = 0;

  private landedAt = -Infinity;
  private landImpact = 0;
  private glance: { x: number; y: number; since: number } | null = null;
  private nextStrollAt = 0;

  private readonly pastimes: Pastimes;
  private readonly supers: Superpowers;

  constructor(private readonly host: FlairHost) {
    this.pastimes = new Pastimes(host);
    this.supers = new Superpowers(host);
  }

  /** The superpower playing now, if any. */
  get superpower(): string | null {
    return this.supers.active;
  }

  /** The pastime playing now, if any. */
  get pastime(): string | null {
    return this.pastimes.active;
  }

  /** A pastime that has just run to its end, once. */
  takePastimeEnd(): { name: PastimeId; good: boolean; greeting: boolean } | null {
    return this.pastimes.takeEnded();
  }

  /** Whether a pastime that is due wants it woken from its nap. */
  takePastimeStir(): boolean {
    return this.pastimes.takeStir();
  }

  /** Which way that pastime is turning out. */
  get pastimeVersion(): string | null {
    return this.pastimes.version;
  }

  /** The mood that pastime is being played in. */
  get pastimeMood(): string | null {
    return this.pastimes.mood;
  }

  /** The feeling a pastime is ending on, while it is acted out. */
  get pastimeFeeling(): string | null {
    return this.codaFeeling;
  }

  /** The body just hit a ledge. `impact` is 0..1. */
  land(impact: number, now: number, sfx = true): void {
    this.landedAt = now;
    this.landImpact = clamp(impact, 0, 1);
    if (impact > 0.3) {
      for (const side of SIDES) {
        this.host.spawn({
          ...FREE,
          kind: 'dust',
          born: now,
          life: 420,
          x: side * 12,
          y: 25,
          vx: side * (22 + 26 * impact),
          vy: -8,
          scale0: 0.7 + impact * 0.6,
          scale1: 1.6,
        });
      }
    }
    if (impact > 0.7 && sfx) this.letter('ドスン', now, 22, 16, 700, 0.85, 'paper', 8);
  }

  /** Something appeared in the UI over there: look at it, startled. */
  noticeAt(dx: number, dy: number, now: number): void {
    const gaze = gazeToward({ dx, dy }, 160) ?? { x: 0, y: 0 };
    this.glance = { x: gaze.x, y: gaze.y, since: now };
  }

  // ── adjusting the pose ──────────────────────────────────────────────────

  pose(p: Targets, ctx: FlairContext): void {
    const { view, now, t, still, config, world } = ctx;
    // Counts the words as they come, whatever the pose is.
    this.followTalk(view, now);
    this.bedtime(ctx);

    if (world && !still) {
      if (world.mode === 'windup') {
        // Crouch before the jump, eyes already on where it is going.
        p.stretch -= 0.15;
        p.pear += 0.35;
        p.gazeX = world.facing * 0.7;
        p.gazeY = -0.55;
        wide(p);
      } else if (world.mode === 'airborne') {
        p.stretch += clamp((Math.abs(world.vy) / 2600) * 0.22, 0, 0.2);
        p.rot += clamp(world.vx * 0.03, -16, 16);
        p.pear -= 0.2;
        if (world.vy > 500) round(p);
        else wide(p);
        p.gazeX = clamp(world.vx / 600, -1, 1);
        p.gazeY = clamp(world.vy / 900, -1, 1);
      } else if (world.mode === 'walking') {
        // A waddle: rock side to side with a little bounce per step.
        p.rot += 7 * Math.sin(t * 12);
        p.y -= Math.abs(Math.sin(t * 12)) * 1.8;
        p.gazeX = lerp(p.gazeX, world.facing * 0.7, 0.8);
        p.gazeY = lerp(p.gazeY, 0.1, 0.8);
      }
    }

    const sinceLanding = now - this.landedAt;
    if (!still && sinceLanding >= 0 && sinceLanding < 300) {
      const q = sinceLanding / 300;
      const hit = this.landImpact * (1 - q);
      p.stretch -= 0.22 * hit;
      p.pear += 0.5 * hit;
      if (q < 0.45 && this.landImpact > 0.55) squeeze(p);
    }

    if (this.glance) {
      const q = (now - this.glance.since) / 1_100;
      if (q >= 1 || still) {
        this.glance = null;
      } else {
        const hold = smoothstep(0, 0.1, q) * (1 - smoothstep(0.75, 1, q));
        p.gazeX = lerp(p.gazeX, this.glance.x, hold);
        p.gazeY = lerp(p.gazeY, this.glance.y, hold);
        if (q < 0.4) blend(p, round, 1);
        p.stretch += 0.05 * Math.sin(Math.PI * Math.min(1, q * 3));
      }
    }

    // Blocked on the user: look back and forth between them and the thing
    // that needs their answer.
    if (view.state === 'needs_input' && ctx.target && view.needsSince !== null && !still) {
      const turn = Math.floor((now - view.needsSince) / 1_300) % 2;
      if (turn === 1) {
        const gaze = gazeToward(ctx.target, 200);
        if (gaze) {
          p.gazeX = gaze.x * 0.95;
          p.gazeY = gaze.y * 0.95;
        }
      }
    }

    // Looking at whatever it is holding.
    const holding = this.prop.shown && this.propScale.value > 0.5 ? this.prop.shown : null;
    const drawn = holding ? customProp(config, holding) : undefined;
    if (drawn) {
      if (this.propLook) {
        p.gazeX = this.propLook.x;
        p.gazeY = this.propLook.y;
      }
      if (drawn.careful) {
        // Eyes narrowed on the job, and holding still.
        p.slant -= 8;
        p.lid = Math.max(p.lid, 0.16);
        p.rot *= 0.3;
      }
    } else if (holding === 'book' || holding === 'bookFlip') {
      p.gazeY = 0.8;
      p.lid = Math.max(p.lid, 0.12);
    } else if (holding === 'pencil') {
      p.gazeX = 0.25 + 0.15 * osc(t, 0.5);
      p.gazeY = 0.85;
    } else if (holding === 'wrench') {
      p.gazeX = 0.6;
      p.gazeY = 0.35;
    } else if (holding === 'globe') {
      p.gazeX = 0.8;
      p.gazeY = -0.25 + 0.15 * osc(t, 2.4);
    } else if (holding === 'broom') {
      p.gazeX = 0.45 * osc(t, 0.7);
      p.gazeY = 0.8;
    } else if (holding === 'magnifier') {
      // One eye, huge through the lens.
      p.asym = 0;
      p.lid = 0;
      p.slant = 0;
    }
    this.magnify.target = holding === 'magnifier' && !drawn ? 1 : 0;
    p.magnify = still ? this.magnify.snap() : clamp(this.magnify.step(ctx.dt), 0, 1.15);

    // Its inner life shows on its face: plainly when idle, faintly at work.
    if (config.behavior.life && view.reaction === null && !this.pastimes.active) {
      const w =
        view.state === 'idle' || view.state === 'watching'
          ? 1
          : view.state === 'thinking' || view.state === 'working' || view.state === 'streaming'
            ? 0.5
            : 0;
      if (w > 0) {
        const { spirits, stress, fatigue } = view.life;
        const up = Math.max(0, spirits) * w;
        const down = Math.max(0, -spirits) * w;
        // Wound up: worried brows, eyes that will not settle, and a tremble once it is bad.
        const frayed = smoothstep(0.4, 0.8, stress) * w;
        p.slant += 12 * stress * w;
        if (!still) {
          p.x += 0.6 * Math.sin(now / 47) * frayed;
          p.gazeX += 0.35 * Math.sin(now / 310) * frayed;
          p.stretch += 0.012 * Math.sin(now / 90) * frayed;
        }
        // Worn out: heavy lids, sagging.
        p.lid = Math.max(p.lid, 0.34 * fatigue * w);
        p.pear += 0.18 * fatigue * w;
        // Pleased: colour in its cheeks and a bounce in it.
        p.blush = Math.max(p.blush, 0.5 * up);
        if (!still) p.y -= 0.9 * Math.abs(Math.sin(now / 380)) * up;
        // Low: drooping, eyes down.
        p.pear += 0.2 * down;
        p.lid = Math.max(p.lid, 0.2 * down);
        p.slant += 5 * down;
        p.gazeY += 0.15 * down;
      }
    }

    // Stalled: it stops acting out the work and waits, looking out at you.
    const stalled = clamp(this.stall.value, 0, 1);
    if (stalled > 0.01) {
      p.lid = Math.max(p.lid, 0.36 * stalled);
      p.pear += 0.14 * stalled;
      p.gazeX = lerp(p.gazeX, 0.1 * Math.sin(now / 2_300), 0.75 * stalled);
      p.gazeY = lerp(p.gazeY, 0.05, 0.75 * stalled);
    }

    // The exchange sits under the pastimes and superpowers, which play over it, and under the reactions, which came before.
    this.sleepPose(p, ctx);
    this.talkPose(p, ctx);
    this.pastimes.pose(p, ctx);
    // Nodded off in a doze: shut the way sleep shuts them.
    this.dozing = this.pastimes.active === 'doze' ? clamp(p.dash, 0, 1) * (1 - clamp(p.open, 0, 1)) : 0;
    this.supers.pose(p, ctx);
    this.expressPose(p, ctx);
    this.celebratePose(p, ctx);
    this.powerPose(p, ctx);
    void config;
  }

  // ── bedtime: how it sleeps in what it wears ─────────────────────────────

  /**
   * Steps how far it has settled for the night, once a frame. Asleep, each
   * slot settles in turn; in a doze only the hat and glasses slip. A whole
   * outfit with a sleep of its own plays that on top.
   */
  private bedtime(ctx: FlairContext): void {
    const { view, t, still, config } = ctx;
    const style = config.behavior.sleepStyle;
    this.wardrobe(config.look);
    const abed = view.state === 'sleeping' && view.reaction === null && this.supers.active === null;
    const settles = style !== 'plain';
    const down = abed && settles ? 1 : 0;
    const nod = down === 1 || (settles && this.dozing > 0.5) ? 1 : 0;
    const signature = abed && style === 'signature' ? signatureSleep(this.outfitNow) : null;
    if (signature) this.signature = signature;
    this.bedBack.target = down;
    this.bedFace.target = nod;
    this.bedHead.target = nod;
    this.bedPose.target = signature ? 1 : 0;
    // Settling down is unhurried and each slot takes longer than the last; waking, everything springs back at once.
    for (const [spring, slow, quick] of this.bedSprings) {
      const k = spring.target > 0.5 ? slow : quick;
      spring.stiffness = k;
      spring.damping = 2 * Math.sqrt(k) * (spring === this.bedPose ? 1 : 0.56);
    }
    const step = (spring: Spring): number => (still ? spring.snap() : spring.step(ctx.dt));
    const bed = this.bed;
    bed.back = clamp(step(this.bedBack), -0.15, 1.15);
    bed.face = clamp(step(this.bedFace), -0.15, 1.15);
    bed.head = clamp(step(this.bedHead), -0.15, 1.15);
    bed.pose = clamp(step(this.bedPose), 0, 1);
    if (!signature && bed.pose < 0.005) this.signature = null;
    // In time with the body's own breathing.
    bed.breath = still ? 0.5 : 0.5 + 0.5 * osc(t, 6.5);
  }

  /** The sleep of a whole outfit: how its body and eyes differ from the plain melted puddle. */
  private sleepPose(p: Targets, ctx: FlairContext): void {
    const k = this.bed.pose;
    const signature = this.signature;
    if (signature === null || k < 0.005) return;
    const { now, t, still } = ctx;
    switch (signature) {
      case 'astronaut':
        // Weightless: off the ground, round again, drifting and slowly turning.
        p.pear = lerp(p.pear, 0.05, k);
        p.stretch = lerp(p.stretch, 0.015 * osc(t, 6.5), k);
        p.y -= k * (13 + 3 * osc(t, 7.3));
        p.x += k * 2.4 * osc(t, 9.1);
        p.rot = lerp(p.rot, 9 * osc(t, 11), k);
        p.shadeY = lerp(p.shadeY, 2, k);
        break;
      case 'hermit':
        p.pear = lerp(p.pear, 0.25, k);
        p.rot = lerp(p.rot, 3 * osc(t, 3.7), k);
        break;
      case 'knight': {
        // Standing guard asleep, leaning on the sword: the head sinks, sinks, and jerks back up.
        const u = still ? 0.3 : (t % 7.2) / 7.2;
        const dip = smoothstep(0.42, 0.84, u) * (1 - smoothstep(0.86, 0.9, u));
        const jolt = still ? 0 : smoothstep(0.86, 0.89, u) * (1 - smoothstep(0.93, 0.99, u));
        p.pear = lerp(p.pear, -0.05, k);
        p.stretch = lerp(p.stretch, 0.02 - 0.075 * dip, k);
        p.rot = lerp(p.rot, 8 + 6 * dip, k);
        p.x += 3 * k;
        p.y += 2 * dip * k;
        // Caught itself: the eyes come half open for a moment.
        const awake = jolt * k;
        p.open = lerp(p.open, 0.6, awake);
        p.dash = lerp(p.dash, 0, awake);
        p.w = lerp(p.w, 1, awake);
        p.arc = lerp(p.arc, 0, awake);
        p.lid = lerp(p.lid, 0.42, awake);
        break;
      }
      case 'wizard':
        p.pear = lerp(p.pear, 0.45, k);
        break;
      case 'dj': {
        // A slow beat, even now.
        const beat = still ? 0 : Math.sin(Math.PI * t * 1.15);
        p.pear = lerp(p.pear, 0.4, k);
        p.y -= 1.4 * Math.abs(beat) * k;
        p.rot = lerp(p.rot, -3 + 3.5 * beat, k);
        break;
      }
      case 'cat': {
        // A loaf: low and wide, purring on the breath out.
        const out = still ? 0 : 0.5 - 0.5 * osc(t, 5.2);
        p.stretch = lerp(p.stretch, -0.15 + 0.035 * osc(t, 5.2), k);
        p.pear = lerp(p.pear, 0.85, k);
        p.rot = lerp(p.rot, 0, k);
        if (!still) p.x += 0.3 * Math.sin(now / 19) * out * k;
        break;
      }
      case 'angel':
        // Afloat on its cloud.
        p.pear = lerp(p.pear, 0.3, k);
        p.y -= k * (9 + 2.2 * osc(t, 8));
        p.rot = lerp(p.rot, -3 + 2 * osc(t, 9.5), k);
        break;
      case 'ninja':
        // Upright, one eye shut and the other on watch, sweeping the room and holding at each side.
        p.pear = lerp(p.pear, 0.1, k);
        p.stretch = lerp(p.stretch, 0.012 * osc(t, 6.5), k);
        p.rot = lerp(p.rot, 0, k);
        p.open = lerp(p.open, 0.62, k);
        p.dash = lerp(p.dash, 0, k);
        p.w = lerp(p.w, 1, k);
        p.arc = lerp(p.arc, 0, k);
        p.lid = lerp(p.lid, 0.38, k);
        p.wink = lerp(p.wink, 1, k);
        p.gazeX = lerp(p.gazeX, still ? 0.5 : 0.75 * Math.tanh(2.6 * osc(t, 9)), k);
        p.gazeY = lerp(p.gazeY, 0, k);
        p.shadeY = lerp(p.shadeY, 3, k);
        break;
    }
  }

  /** What it breathes out asleep, and where from. Pass true when one is really let go, so a rainbow moves on a colour. */
  snore(next = false): Snore {
    const snore = this.snoring;
    if (this.snoreRainbow) {
      if (next) this.snoreCount++;
      snore.tone = RAINBOW[this.snoreCount % RAINBOW.length];
    }
    return snore;
  }

  /** Works out this frame's snore: z's from beside its head, unless what it wears says otherwise. */
  private breatheOut(ctx: FlairContext, body: BodyState, wear: Wearing): void {
    const snore = this.snoring;
    snore.kind = 'z';
    snore.text = undefined;
    snore.tone = undefined;
    snore.x = body.x + 15;
    snore.y = body.y - 19;
    snore.vx = 5;
    snore.vy = -9;
    snore.size = 1;
    this.snoreRainbow = false;
    if (ctx.config.behavior.sleepStyle === 'plain') return;
    if (wear.head === 'unicornHorn') {
      // It dreams in colour.
      snore.kind = 'sfx';
      snore.text = 'Z';
      this.snoreRainbow = true;
    }
    if (this.bed.pose < 0.5) return;
    switch (this.signature) {
      case 'wizard':
        // The hat is the one snoring.
        snore.x = body.x + 19;
        snore.y = body.y - 47;
        break;
      case 'dj':
        snore.kind = 'note';
        snore.x = body.x + 21;
        snore.y = body.y - 22;
        break;
      case 'hermit':
        snore.x = body.x + 16;
        snore.y = body.y - 34;
        break;
      case 'astronaut':
        // Nothing to make them rise.
        snore.vx = 2;
        snore.vy = -4.5;
        break;
      case 'cat':
        snore.size = 0.7;
        break;
      case 'ninja':
        snore.size = 0.6;
        break;
      default:
        break;
    }
  }

  /**
   * Where a worn thing is once it has settled `k` of the way for the night.
   * `r0` is the turn it has while worn, in degrees. The answer is what to give
   * a sprite drawn about the origin, in one shared scratch object; a point of
   * the drawing is then placed with `settledPoint`.
   */
  private settled(rest: Settle, k: number, r0: number, t: number, into: Placed = this.placed): Placed {
    const kk = clamp(k, 0, 1);
    const breath = this.bed.breath;
    const about = rest.about;
    const ax = about ? about[0] : 0;
    const ay = about ? about[1] : 0;
    const dr = (rest.rot ?? 0) * k + (rest.rock ? rest.rock * osc(t, 3.7) * kk : 0);
    const scale = (1 + ((rest.scale ?? 1) - 1) * k) * (1 + (rest.swell ?? 0) * breath * kk);
    const wide = 1 + ((rest.wide ?? 1) - 1) * k;
    const dx = (rest.x ?? 0) * k;
    const dy = (rest.y ?? 0) * k - (rest.breath ?? 0) * breath * kk;
    // The point it turns about stays put while it turns and changes size, then the whole thing is moved.
    const turn = (dr * Math.PI) / 180;
    const c = Math.cos(turn);
    const sn = Math.sin(turn);
    const sax = scale * wide * ax;
    const say = scale * ay;
    const vx = ax - (c * sax - sn * say) + dx;
    const vy = ay - (sn * sax + c * say) + dy;
    const worn = (r0 * Math.PI) / 180;
    const c0 = Math.cos(worn);
    const s0 = Math.sin(worn);
    into.x = vx * c0 - vy * s0;
    into.y = vx * s0 + vy * c0;
    into.rot = r0 + dr;
    into.scale = scale;
    into.sx = wide;
    into.opacity = 1 + ((rest.opacity ?? 1) - 1) * kk;
    into.cos = Math.cos(worn + turn);
    into.sin = Math.sin(worn + turn);
    return into;
  }

  /** A point of a settled drawing, where it is now. Returns the shared scratch point. */
  private settledPoint(x: number, y: number, from: Placed = this.placed): { x: number; y: number } {
    const px = x * from.scale * from.sx;
    const py = y * from.scale;
    this.wornAt.x = from.x + px * from.cos - py * from.sin;
    this.wornAt.y = from.y + px * from.sin + py * from.cos;
    return this.wornAt;
  }

  /** What a signature sleep draws round it: the shell over it, the sword it leans on, the cloud under it. */
  private sleepStage(ctx: FlairContext, body: BodyState, behind: SpriteFrame[], held: SpriteFrame[], hands: Reach[], sfx: boolean): void {
    const k = this.bed.pose;
    const signature = this.signature;
    if (signature === null || k < 0.01) return;
    const { now, still } = ctx;
    const breath = this.bed.breath;
    const back = this.backPlace;
    switch (signature) {
      case 'hermit':
        // Pulled into its shell: the shell it wears, now over it.
        held.push({ kind: 'turtleShell', x: back.x, y: back.y, scale: back.scale, rot: back.rot, opacity: smoothstep(0.2, 0.8, k) });
        break;
      case 'knight':
        // The sword stood in the ground at its side, a hand on the pommel.
        held.push({ kind: 'plantedSword', x: 36, y: 27 - 24 * (1 - smoothstep(0, 0.7, k)), scale: 1, rot: 3, opacity: clamp(k * 3, 0, 1) });
        if (k > 0.6) hands.push({ x: 32 - body.x, y: -27 - body.y });
        break;
      case 'wizard': {
        // The crystal glows and breathes with it, and sheds a spark now and then.
        const tip = this.settledPoint(-38.5, -50.2, back);
        const tx = tip.x;
        const ty = tip.y;
        behind.push({ kind: 'glint', x: tx, y: ty, scale: (1.2 + 0.7 * breath) * k, rot: still ? 0 : (now * 0.04) % 360, opacity: k * (0.6 + 0.4 * breath) });
        if (!still && now >= this.nextNightSparkAt) {
          this.nextNightSparkAt = now + 900 + this.host.random() * 900;
          this.host.spawn({ ...FREE, kind: 'spark', born: now, life: 1_100, x: tx + 6 * (this.host.random() - 0.5), y: ty, vx: 5 * (this.host.random() - 0.5), vy: -9, scale0: 0.5, scale1: 0.9, spin: 80 });
        }
        break;
      }
      case 'cat':
        // Paws tucked under it, and a purr now and then.
        hands.push({ x: -9, y: 23 }, { x: 9, y: 23 });
        if (sfx && !still && now >= this.nextPurrAt) {
          this.nextPurrAt = now + 6_500 + this.host.random() * 5_000;
          this.letter('ゴロゴロ', now, body.x - 30, body.y - 6, 1_600, 0.5, 'paper', -10, -3, -4);
        }
        break;
      case 'angel': {
        // A cloud under it: the far side behind, a near puff over its foot.
        const grow = easeOutBack(clamp(k, 0, 1));
        const drift = still ? 0 : 1.5 * Math.sin(now / 2_300);
        behind.unshift({ kind: 'cloud', x: body.x + 3 + drift, y: body.y + 25, scale: 2.7 * grow, rot: 0, opacity: clamp(k * 2, 0, 1) });
        held.push({ kind: 'cloud', x: body.x - 13 - drift, y: body.y + 31, scale: 1.35 * grow, rot: 0, opacity: clamp(k * 2, 0, 1) });
        break;
      }
      case 'astronaut':
        // Stars, out there.
        if (!still && now >= this.nextNightSparkAt) {
          this.nextNightSparkAt = now + 700 + this.host.random() * 1_100;
          const angle = this.host.random() * Math.PI * 2;
          const reach = 36 + this.host.random() * 16;
          this.host.spawn({ ...FREE, kind: 'glint', born: now, life: 900, x: body.x + Math.cos(angle) * reach, y: body.y + Math.sin(angle) * reach, scale0: 0.3, scale1: 0.75, spin: 40 });
        }
        break;
      default:
        break;
    }
  }

  // ── the exchange with the user: listening, thinking, speaking ───────────

  /**
   * Counts the words of the exchange as they arrive, every frame, whatever is
   * drawn: each new character moves the syllable clock that shapes the mouth, and
   * a pause before new words marks the start of a burst that gets a nod.
   */
  private followTalk(view: AvatarView, now: number): void {
    const key = view.talk === null ? -1 : view.talkSince;
    if (key !== this.talkKey) {
      this.talkKey = key;
      this.talkChars = 0;
      this.talkBeatAt = -Infinity;
      this.talkGrowAt = -Infinity;
      this.talkBurstAt = -Infinity;
    }
    const text = view.talkText ?? '';
    // A text shorter than the one counted is a new one: count it from the start.
    if (text.length < this.talkChars) this.talkChars = 0;
    if (text.length === this.talkChars) return;
    if (now - this.talkGrowAt > TALK_PAUSE_MS) this.talkBurstAt = now;
    this.talkGrowAt = now;
    // Only the newest few characters can be due; a long catch-up counts as a few beats.
    for (let i = Math.max(this.talkChars, text.length - 6); i < text.length; i++) {
      this.talkBeats++;
      this.talkBeatOpen = syllableOpen(text.charCodeAt(i), this.talkBeats);
    }
    this.talkBeatAt = now;
    this.talkChars = text.length;
  }

  /** Whether the exchange is at this phase and is what shows: over a state it is layered on, with no reaction playing. */
  private talkActive(view: AvatarView, phase: TalkPhase): boolean {
    return view.talk === phase && view.reaction === null && TALK_STATES.has(view.state);
  }

  /**
   * The face while the exchange runs. Listening: eyes wide and steady, turned and
   * leaning a little toward the user, and bobbing with the voice. Thinking: eyes up
   * to one side, one narrowed, and a slow sway (the side is kept for the whole
   * thought). Speaking: warm and open, looking at the user, nodding to each burst of
   * words. Still, each is one held pose.
   */
  private talkPose(p: Targets, ctx: FlairContext): void {
    const { view, now, t, still } = ctx;
    const cursor = gazeToward(ctx.pointer, 220);
    if (this.talkActive(view, 'listening')) {
      // Straight out when the pointer is not over the window.
      wide(p);
      p.gazeX = cursor ? cursor.x * 0.55 : 0;
      p.gazeY = cursor ? cursor.y * 0.45 : 0.04;
      p.rot += 5 + 3 * p.gazeX;
      p.x += 1.5 * p.gazeX;
      p.stretch += 0.012;
      if (!still) p.y -= 2.2 * clamp(view.talkLevel, 0, 1);
    } else if (this.talkActive(view, 'thinking')) {
      const side = hash(Math.floor(view.talkSince / 1000) + 0.5) < 0.5 ? -1 : 1;
      const sway = still ? 0 : osc(t, 4.6);
      p.gazeX = 0.62 * side;
      p.gazeY = -0.72 + 0.05 * sway;
      p.asym = -0.5 * side;
      p.open = Math.min(p.open, 0.9);
      p.lid = Math.max(p.lid, 0.14);
      p.rot += 7 * side + 2.5 * sway;
      p.x += 1.2 * sway;
    } else if (this.talkActive(view, 'speaking')) {
      p.gazeX = cursor ? cursor.x * 0.6 : 0;
      p.gazeY = cursor ? cursor.y * 0.5 : 0.05;
      p.open = 1.04;
      p.w = 1;
      p.lid = 0;
      p.blush = Math.max(p.blush, 0.3);
      // A little sway while the words are arriving; once they are whole it holds still.
      if (!still && view.talkStreaming) p.rot += 2 * osc(t, 2.6);
      if (!still) {
        // A slight forward nod on each burst of words: the head dips and comes back.
        const since = now - this.talkBurstAt;
        if (since >= 0 && since < TALK_NOD_MS) {
          const dip = Math.sin((Math.PI * since) / TALK_NOD_MS);
          p.y += 2.4 * dip;
          p.stretch -= 0.04 * dip;
          p.gazeY += 0.1 * dip;
        }
      }
    }
  }

  /**
   * Whether the speaking look asks for its mouth this frame, and sets how open and
   * how wide it asks. While the words are arriving it follows their syllable clock
   * and shuts within a third of a second of the last one; once they are whole it
   * rests in a small smile. Still, it is held open while they arrive.
   */
  private speakingMouth(view: AvatarView, now: number, still: boolean): boolean {
    if (!this.talkActive(view, 'speaking')) return false;
    if (!view.talkStreaming) {
      this.speakOpen = 0.22;
      this.speakGrin = 0.9;
    } else if (still) {
      this.speakOpen = 0.4;
      this.speakGrin = 0.2;
    } else {
      this.speakOpen = this.talkBeatOpen * (1 - smoothstep(TALK_SHUT_FROM_MS, TALK_SHUT_TO_MS, now - this.talkBeatAt));
      this.speakGrin = 0.15;
    }
    return true;
  }

  /**
   * The sound arcs at either side of its head while it listens: "((" and "))",
   * one pair for each step up in the voice, pulsing outward and fading as they go.
   * They are ink, drawn as part of the character, and fade out with the voice.
   */
  private hearing(ctx: FlairContext, body: BodyState, emotes: SpriteFrame[]): void {
    const { view, now, still } = ctx;
    const level = !still && this.talkActive(view, 'listening') ? clamp(view.talkLevel, 0, 1) : 0;
    const count = level < 0.02 ? 0 : clamp(Math.ceil(level * 3), 1, 3);
    this.sound.target = count > 0 ? 1 : 0;
    const amount = still ? 0 : clamp(this.sound.step(ctx.dt), 0, 1);
    if (count > 0) {
      // Rebuilt in steps the eye cannot see, not every frame: a new drawing is a new list of paths.
      const bucket = Math.floor(now / SOUND_REBUILD_MS);
      if (bucket !== this.soundBucket || count !== this.soundCount || this.soundShapes === null) {
        this.soundBucket = bucket;
        this.soundCount = count;
        this.soundShapes = soundShapes(now, count, level);
      }
    }
    if (amount < 0.02 || this.soundShapes === null) return;
    emotes.push({ kind: 'custom', shapes: this.soundShapes, x: body.x, y: body.y, scale: 1, rot: 0, opacity: amount });
  }

  /** The feeling being acted out now: one the host sent, or the way a pastime ended. */
  private acting(view: AvatarView, now: number): { emotion: EmotionId; since: number; until: number } | null {
    if (view.reaction === 'express' && view.emotion !== null) {
      return { emotion: view.emotion, since: view.reactionSince, until: view.reactionUntil };
    }
    return view.reaction === null ? this.pastimes.feeling(now) : null;
  }

  /** A feeling acted out on request. */
  private expressPose(p: Targets, ctx: FlairContext): void {
    const { view, now, still } = ctx;
    const act = this.acting(view, now);
    if (!act) return;
    const e = now - act.since;
    const q = still ? 0.5 : clamp(e / Math.max(1, act.until - act.since), 0, 1);
    // Ease into the feeling, hold it, ease back out.
    const hold = still ? 1 : smoothstep(0, 0.14, q) * (1 - smoothstep(0.8, 1, q));
    const wobble = (period: number, amount: number): number =>
      still ? 0 : amount * Math.sin((e / period) * Math.PI * 2);
    const hop = still ? 0 : Math.sin(Math.PI * Math.min(1, q * 3.2));

    // A feeling a pack added acts itself out, timed as the later built-in ones are.
    const added = addedFeeling(act.emotion);
    if (added) {
      added.pose(p, feelingMoment(e, q, still, now));
      return;
    }

    switch (act.emotion) {
      case 'joy':
        blend(p, happy, hold);
        p.blush = Math.max(p.blush, 0.7 * hold);
        p.y -= still ? 0 : 7 * Math.abs(Math.sin(q * Math.PI * 3)) * hold;
        p.rot += wobble(520, 6) * hold;
        break;
      case 'laugh':
        blend(p, squeeze, hold);
        p.blush = Math.max(p.blush, 0.5 * hold);
        p.y -= still ? 0 : 3.6 * Math.abs(Math.sin(e / 88)) * hold;
        p.stretch += wobble(176, 0.03) * hold;
        p.rot -= 6 * hold;
        break;
      case 'love':
        blend(p, happy, hold);
        p.blush = Math.max(p.blush, hold);
        p.rot += wobble(900, 7) * hold;
        p.stretch += 0.03 * hold;
        p.pear += 0.2 * hold;
        break;
      case 'proud':
        blend(p, halfLid, hold);
        p.gazeX = lerp(p.gazeX, 0.3, hold);
        p.gazeY = lerp(p.gazeY, -0.35, hold);
        p.rot -= 7 * hold;
        p.pear -= 0.35 * hold;
        p.stretch += 0.05 * hold;
        break;
      case 'determined':
        blend(p, fierce, hold);
        p.gazeX *= 1 - hold;
        p.gazeY = lerp(p.gazeY, 0, hold);
        p.pear -= 0.25 * hold;
        p.stretch += 0.04 * hold;
        p.x += wobble(60, 0.6) * hold;
        break;
      case 'greet':
        blend(p, happy, hold * 0.9);
        p.rot += 8 * hold;
        p.y -= 4 * hop;
        break;
      case 'yes': {
        // Two nods.
        const nod = still ? 0 : Math.max(0, Math.sin(q * Math.PI * 4));
        blend(p, happy, hold * 0.7);
        p.stretch -= 0.1 * nod * hold;
        p.gazeY = lerp(p.gazeY, 0.55, nod * hold);
        break;
      }
      case 'no':
        // Eyes shut, head shaking.
        p.open = lerp(p.open, 0, hold);
        p.dash = lerp(p.dash, 1, hold);
        p.w = lerp(p.w, 0.44, hold);
        p.lean = lerp(p.lean, 0, hold);
        p.x += wobble(250, 3.4) * hold;
        p.rot += wobble(250, -8) * hold;
        break;
      case 'shock':
        blend(p, round, hold);
        p.y -= 8 * hop;
        p.stretch += 0.12 * hop;
        p.pear -= 0.3 * hold;
        break;
      case 'confused':
        p.asym = lerp(p.asym, 0.75, hold);
        p.lid = lerp(p.lid, 0, hold);
        p.rot += 12 * hold;
        p.gazeX = lerp(p.gazeX, still ? 0.3 : 0.55 * Math.sin((e / 900) * Math.PI * 2), hold);
        p.gazeY = lerp(p.gazeY, -0.3, hold);
        break;
      case 'nervous':
        p.slant = lerp(p.slant, 12, hold);
        p.open = lerp(p.open, 0.8, hold);
        p.gazeX = lerp(p.gazeX, still ? 0.6 : 0.7 * Math.sign(Math.sin(e / 260)), hold);
        p.x += wobble(70, 0.9) * hold;
        p.pear += 0.2 * hold;
        break;
      case 'embarrassed':
        p.blush = Math.max(p.blush, hold);
        p.gazeX = lerp(p.gazeX, -0.7, hold);
        p.gazeY = lerp(p.gazeY, 0.45, hold);
        p.slant = lerp(p.slant, 10, hold);
        p.open = lerp(p.open, 0.8, hold);
        p.rot += 7 * hold;
        p.stretch -= 0.04 * hold;
        break;
      case 'sad':
        blend(p, sad, hold);
        p.gazeY = lerp(p.gazeY, 0.6, hold);
        p.stretch -= 0.07 * hold;
        p.pear += 0.4 * hold;
        p.rot -= 4 * hold;
        p.shadeX *= 1 - hold;
        p.shadeY = lerp(p.shadeY, 5, hold);
        break;
      case 'cry':
        blend(p, sad, hold);
        p.gazeY = lerp(p.gazeY, 0.3, hold);
        p.stretch -= 0.06 * hold;
        p.pear += 0.35 * hold;
        p.x += wobble(110, 0.8) * hold;
        break;
      case 'angry':
        blend(p, fierce, hold);
        p.square = Math.max(p.square, 0.4 * hold);
        p.pear += 0.2 * hold;
        p.stretch -= 0.05 * hold;
        p.x += wobble(55, 1.2) * hold;
        break;
      case 'sleepy': {
        // Heavy lids, then a big yawn that scrunches the eyes shut, then they
        // sink closed and the head starts to nod.
        const yawn = still ? 0 : bump(e, 850, 450);
        const nod = still ? 1 : smoothstep(1_250, 1_650, e);
        p.open = lerp(p.open, 0.7, hold);
        p.dash = lerp(p.dash, 0, hold);
        p.lid = lerp(p.lid, 0.58, hold);
        p.slant = lerp(p.slant, 6, hold);
        blend(p, squeeze, yawn * hold);
        // Shut, lids curving down, as when asleep.
        const shut = 0.9 * nod * hold;
        p.open = lerp(p.open, 0, shut);
        p.dash = lerp(p.dash, 1.05, shut);
        p.w = lerp(p.w, 0.44, shut);
        p.arc = lerp(p.arc, 0.5, shut);
        p.pinch = lerp(p.pinch, 0, shut);
        p.lid = lerp(p.lid, 0, shut);
        p.stretch += (0.13 * yawn - 0.05 * nod) * hold;
        p.gazeY = lerp(p.gazeY, 0.5, nod * hold);
        p.rot -= (6 * yawn + (still ? 3 : 3 + 4 * Math.sin(e / 420)) * nod) * hold;
        p.y += 1.5 * nod * hold;
        break;
      }
      default:
        // The later feelings keep their beats in milliseconds, so they play the
        // same however long the act is; only the fade out follows its length.
        actOut(p, act.emotion, still ? STILL_AT_MS : e, still ? 1 : feelingEnvelope(e, q), still);
        break;
    }
  }

  /** The victory: a deep crouch, a leap with a spin, a hard landing, then bouncing with joy. */
  private celebratePose(p: Targets, ctx: FlairContext): void {
    const { view, now, still } = ctx;
    if (view.reaction !== 'celebrate') return;
    happy(p);
    p.blush = 0.9;
    p.gazeX = 0;
    p.gazeY = 0;
    p.shadeX = 0;
    p.shadeY = 0;
    if (still) return;
    const e = now - view.reactionSince;
    const { crouch, leap, land } = CELEBRATE;
    if (e < crouch) {
      const k = e / crouch;
      p.stretch -= 0.24 * Math.sin((Math.PI * k) / 2);
      p.pear += 0.45 * k;
      squeeze(p);
    } else if (e < crouch + leap) {
      const k = (e - crouch) / leap;
      p.y -= 30 * 4 * k * (1 - k);
      p.stretch += 0.14 * Math.cos(Math.PI * k);
      p.pear -= 0.3;
    } else if (e < crouch + leap + land) {
      const k = (e - crouch - leap) / land;
      p.stretch -= 0.24 * (1 - k);
      p.pear += 0.5 * (1 - k);
    } else {
      const k = e - crouch - leap - land;
      const fade = 1 - smoothstep(1_100, 1_700, k);
      p.y -= 7 * Math.abs(Math.sin((k / 300) * Math.PI)) * fade;
      p.rot += 9 * Math.sin((k / 600) * Math.PI) * fade;
    }
  }

  /** Charging up, the burst, and the hum of power afterwards. */
  private powerPose(p: Targets, ctx: FlairContext): void {
    const { view, now, t, still, config } = ctx;
    const on = view.powered && config.behavior.powerUp;
    const elapsed = now - view.poweredSince;
    const charging = on && elapsed >= 0 && elapsed < POWER_CHARGE_MS;
    // The aura only flickers while it gathers; it roars after the burst.
    this.power.target = !on ? 0 : charging ? 0.3 : this.powerLevel(view, now);
    const a = still ? this.power.snap() : clamp(this.power.step(ctx.dt), 0, 1.3);
    if (a <= 0.01) return;

    const resting = view.state === 'sleeping' || view.state === 'offline';
    if (charging && !still) {
      // Gathering: sinking lower and lower, shaking harder and harder.
      const k = elapsed / POWER_CHARGE_MS;
      p.stretch -= 0.22 * k;
      p.pear += 0.5 * k;
      p.x += 2.8 * k * Math.sin(elapsed / 13);
      p.y += 1.2 * k * Math.sin(elapsed / 9);
      squeeze(p);
      p.shadeX = 0;
      p.shadeY = 4 * k;
      return;
    }
    if (resting) return;

    const since = now - this.powerBurstSince;
    if (!still && since >= 0 && since < 520) {
      // The release: thrown upward, eyes blazing.
      const k = since / 520;
      p.stretch += 0.24 * Math.sin(Math.PI * k);
      p.y -= 12 * Math.sin(Math.PI * k);
      p.pear -= 0.4 * (1 - k);
    }
    // Hovering, humming, fully lit.
    p.y -= (6 + 1.6 * osc(t, 1.1)) * Math.min(1, a);
    p.stretch += 0.02 * osc(t, 0.13) * a;
    p.x += still ? 0 : 0.5 * Math.sin(now / 21) * a;
    p.pear -= 0.2 * a;
    p.shadeX *= 1 - Math.min(1, a);
    p.shadeY *= 1 - Math.min(1, a);
    if (view.reaction === null && view.state !== 'needs_input') blend(p, fierce, Math.min(1, a));
  }

  // ── the extra drawings ──────────────────────────────────────────────────

  decorate(ctx: FlairContext, body: BodyState): FlairFrame {
    const { view, now, t, still, config } = ctx;
    const { look, behavior } = config;
    const emotes: SpriteFrame[] = [];
    const backdrop: SpriteFrame[] = [];
    const worn: SpriteFrame[] = [];
    const clothes: SpriteFrame[] = [];
    const behind: SpriteFrame[] = [];
    const held: SpriteFrame[] = [];
    let stroll: number | null = null;
    let goHome = false;

    const step = (spring: Spring): number => (still ? spring.snap() : spring.step(ctx.dt));
    const elapsed = view.reaction === null ? 0 : now - view.reactionSince;
    const reactionQ =
      view.reaction === null ? 0 : clamp(elapsed / Math.max(1, view.reactionUntil - view.reactionSince), 0, 1);
    const manga = behavior.emotes.manga;
    const sfx = behavior.emotes.sfx;
    const flick = Math.floor(now / 85) % 2 === 0;
    const focusKind: SpriteKind = flick ? 'focusA' : 'focusB';

    // ── things that happen once, when something changes ────────────────────
    if (view.state !== this.seenState) {
      const previous = this.seenState;
      const thought = now - this.stateSince;
      this.seenState = view.state;
      this.stateSince = now;
      if (
        previous === 'thinking' &&
        (view.state === 'working' || view.state === 'streaming') &&
        thought >= 2_500 &&
        // Over a long run a bulb every few seconds would wear thin.
        now - this.lastBulbAt > 60_000 &&
        behavior.emotes.idea
      ) {
        this.lastBulbAt = now;
        this.pop('bulb', now, 0, -44, 1_000, 1.1, 1.5);
        if (sfx) this.letter('ピコーン', now, -24, -40, 900, 0.85, 'spark', -10);
      }
      // Something to do: get back to its spot.
      if (previous === 'idle' && view.state !== 'watching' && view.state !== 'sleeping') goHome = true;
      if (view.state === 'sleeping') goHome = true;
    }

    if (view.reaction !== null && view.reactionSince !== this.seenReactionSince) {
      this.seenReactionSince = view.reactionSince;
      this.onReaction(view, now, config);
    }

    this.powerEvents(ctx, body, sfx);

    // ── needs you: the big ! or ? ─────────────────────────────────────────
    if (view.state === 'needs_input' && view.needsSince !== null && behavior.emotes.attention) {
      this.badge(emotes, backdrop, ctx, body, focusKind);
    }
    this.seenNeedsSince = view.state === 'needs_input' ? view.needsSince : null;

    // ── despair ───────────────────────────────────────────────────────────
    const act = this.acting(view, now);
    const coda = view.reaction === null ? act : null;
    this.codaFeeling = coda?.emotion ?? null;
    if (coda && coda.since !== this.seenCodaSince) {
      this.seenCodaSince = coda.since;
      this.feelingEffects(coda.emotion, now, config);
    }
    const feeling: EmotionId | null = act?.emotion ?? null;
    // Timing for the feeling, wherever it came from.
    const actElapsed = coda ? now - coda.since : elapsed;
    const actQ = coda ? clamp((now - coda.since) / Math.max(1, coda.until - coda.since), 0, 1) : reactionQ;
    const despair = view.reaction === 'failed' || feeling === 'cry' || feeling === 'sad';
    if (manga && despair) {
      const fade = smoothstep(0, 0.12, actQ) * (1 - smoothstep(0.8, 1, actQ));
      emotes.push({ kind: 'gloom', x: body.x, y: body.y - 24 + 4 * actQ, scale: 1.3, rot: 0, opacity: fade });
      // Tears pouring from both eyes, redrawn every few frames like a loop.
      for (const eye of feeling === 'sad' ? [] : body.eyes) {
        emotes.push({
          kind: 'tears',
          x: body.x + eye.x,
          y: body.y + eye.y + 4,
          scale: 1,
          sx: flick ? 1 : -1,
          rot: 0,
          opacity: fade,
        });
      }
      if (!still && elapsed < 480 && view.reaction === 'failed') {
        backdrop.push({ kind: focusKind, x: body.x, y: body.y, scale: 1.05, rot: 0, opacity: 0.7 * (1 - elapsed / 480) });
      }
    }
    // A jolt of focus lines for the feelings that hit hard.
    if (!still && (feeling === 'shock' || feeling === 'determined' || feeling === 'angry') && actElapsed < 520) {
      backdrop.push({ kind: focusKind, x: body.x, y: body.y, scale: 1.05, rot: 0, opacity: 0.8 * (1 - actElapsed / 520) });
    }
    // The marks that stay with the later feelings for as long as they play.
    if (manga && feeling !== null) this.feelingMarks(feeling, actElapsed, actQ, still, body, emotes, backdrop, worn);

    // ── its inner life, in the air around it ──────────────────────────────
    if (behavior.life && !still && view.reaction === null && !this.pastimes.active && now >= this.nextLifeAt) {
      const awake = view.state === 'idle' || view.state === 'watching';
      const { spirits, stress } = view.life;
      this.nextLifeAt = now + (6_000 + this.host.random() * 8_000) * (awake ? idleCalm(now - view.stateSince) : 1);
      if (awake && stress > 0.6 && manga) {
        // A shaky breath.
        this.host.spawn({ ...FREE, kind: 'puff', born: now, life: 800, x: body.x + 6, y: body.y + 12, vx: 10, vy: 2, scale0: 0.4, scale1: 1 });
      } else if (awake && spirits > 0.5 && behavior.emotes.music) {
        // Humming to itself.
        this.host.spawn({ ...FREE, kind: 'note', born: now, life: 1_300, x: body.x + 22, y: body.y - 22, vx: 6, vy: -12, wobble: 3, wobbleRate: 5, scale0: 1.1, scale1: 1.6 });
      } else if (awake && spirits < -0.45 && manga) {
        // A sigh.
        this.host.spawn({ ...FREE, kind: 'puff', born: now, life: 900, x: body.x + 6, y: body.y + 12, vx: 8, vy: 3, scale0: 0.5, scale1: 1.2 });
      }
    }

    // Wound up, a bead of sweat runs down its temple, over and over.
    if (behavior.life && behavior.emotes.sweat && view.reaction === null && !this.pastimes.active) {
      const showing = view.state === 'idle' || view.state === 'watching' || view.state === 'thinking' || view.state === 'working' || view.state === 'streaming';
      const bead = showing ? smoothstep(0.45, 0.7, view.life.stress) : 0;
      if (bead > 0.02) {
        const run = still ? 0.4 : (now % 1_900) / 1_900;
        emotes.push({
          kind: 'drop',
          x: body.x + 20.5,
          y: body.y - 17 + 11 * run,
          scale: 0.95,
          rot: 0,
          opacity: bead * Math.min(1, run * 6) * (1 - smoothstep(0.75, 1, run)),
        });
      }
    }

    // ── asleep at night: a moon over it ───────────────────────────────────
    this.moonlight.target =
      behavior.dayNight && manga && view.state === 'sleeping' && view.reaction === null && dayPart(view.hour) === 'night' ? 1 : 0;
    const moonlight = clamp(step(this.moonlight), 0, 1);
    if (moonlight > 0.02) {
      emotes.push({
        kind: 'moon',
        x: -31,
        y: -40 + (still ? 0 : 1.6 * osc(t, 7)),
        scale: 0.6 + 0.4 * moonlight,
        rot: -16,
        opacity: moonlight,
      });
      if (!still && now >= this.nextStarAt) {
        this.nextStarAt = now + 1_300 + this.host.random() * 1_600;
        this.host.spawn({ ...FREE, kind: 'glint', born: now, life: 1_000, x: -46 + 30 * this.host.random(), y: -58 + 22 * this.host.random(), scale0: 0.35, scale1: 0.8, spin: 30 });
      }
    }

    // ── asleep: the nose bubble ───────────────────────────────────────────
    if (manga && view.state === 'sleeping' && view.reaction === null) {
      const breath = still ? 0.7 : 0.5 + 0.5 * osc(t, 6.5);
      emotes.push({
        kind: 'bubble',
        x: body.x + 12 + 3 * breath,
        y: body.y + 8 - 2 * breath,
        scale: 0.7 + 1.1 * breath,
        rot: 0,
        // Pulled into its shell there is no nose to blow it, and a ninja on watch does not snore.
        opacity: 0.95 * (this.signature === 'hermit' || this.signature === 'ninja' ? 1 - this.bed.pose : 1),
      });
    }
    if (ctx.fidget?.kind === 'yawn' && ctx.fidget.q > 0.55 && !this.yawnTeared && manga) {
      this.yawnTeared = true;
      this.pop('drop', now, body.eyes[1].x + 6, body.eyes[1].y + 1, 800, 0.7, 0.85, 2, 6);
    }
    if (ctx.fidget?.kind !== 'yawn') this.yawnTeared = false;

    // ── thinking: a thought bubble with the dots working away inside ──────
    this.cloud.target =
      view.state === 'thinking' &&
      behavior.emotes.thinking &&
      view.reaction === null &&
      !view.powered &&
      // A think shorter than this is a blip between tools, not worth a bubble.
      (still || now - this.stateSince > 450)
        ? 1
        : 0;
    const cloud = clamp(step(this.cloud), 0, 1.2);
    if (cloud > 0.03) {
      const cx = body.x + 25;
      const cy = body.y - 36 + (still ? 0 : 1.2 * osc(t, 2.6));
      emotes.push({ kind: 'cloudTail', x: body.x + 17, y: body.y - 24, scale: cloud, rot: 0, opacity: clamp(cloud * 2, 0, 1) });
      emotes.push({ kind: 'cloud', x: cx, y: cy, scale: cloud * 1.05, rot: 0, opacity: clamp(cloud * 2, 0, 1) });
      for (let i = 0; i < 3; i++) {
        const pulse = still ? 0.6 : 0.5 + 0.5 * Math.max(0, osc(t - i * 0.2, 1.1));
        emotes.push({
          kind: 'dot',
          x: cx + (i - 1) * 6.4 * cloud,
          y: cy - 1.6 - 1.8 * pulse * cloud,
          scale: (0.6 + 0.5 * pulse) * cloud,
          rot: 0,
          opacity: clamp(cloud * 2, 0, 1),
        });
      }
    }

    // ── listening: the sound arcs at either side of its head ──────────────
    this.hearing(ctx, body, emotes);

    // ── eyes replaced by a symbol ─────────────────────────────────────────
    let wantGlyph: SpriteKind | null = null;
    let glyphRot = 0;
    let glyphScale = 1;
    if (manga && view.reaction === 'dizzy') {
      wantGlyph = 'eyeSpiral';
      glyphRot = still ? 0 : elapsed * 0.55;
      glyphScale = 1.3;
    } else if (manga && view.reaction === 'celebrate' && (still || (elapsed > CELEBRATE.crouch && elapsed < 1_900))) {
      wantGlyph = 'eyeStar';
      glyphScale = still ? 1.1 : 1.1 + 0.16 * osc(t, 0.4);
      glyphRot = still ? 0 : 14 * osc(t, 0.8);
    } else if (manga && ((view.reaction === 'pet' && this.petTimes.length >= 3) || feeling === 'love')) {
      wantGlyph = 'eyeHeart';
      glyphScale = still ? 1.5 : 1.5 + 0.2 * osc(t, 0.45);
    } else if (manga && feeling === 'awe' && (still || (actElapsed > 120 && actQ < 0.86))) {
      // Eyes wet with light, swelling a little with each breath.
      wantGlyph = 'eyeShimmer';
      glyphScale = still ? 1.1 : 1.1 + 0.05 * Math.sin(actElapsed / 420);
    } else if (manga && feeling === 'exhausted' && (still || (actElapsed > 520 && actQ < 0.88))) {
      // Nobody home.
      wantGlyph = 'eyeHollow';
      glyphScale = 1;
    }
    if (wantGlyph) this.glyphKind = wantGlyph;
    this.glyph.target = wantGlyph ? 1 : 0;
    const glyphAmount = clamp(step(this.glyph), 0, 1);
    const eyeGlyph =
      glyphAmount > 0.02
        ? { kind: this.glyphKind, amount: glyphAmount, rot: glyphRot, scale: glyphScale * (0.6 + 0.4 * glyphAmount) }
        : null;

    // ── a pastime, when nothing needs it ───────────────────────────────────
    // A superpower, when asked for: whatever it was doing for itself makes way.
    this.supers.update(ctx);
    if (this.supers.justStarted) this.pastimes.cancel(now);
    // While an exchange is on, no pastime starts by itself: it is paying attention to the user.
    this.pastimes.update(ctx, this.supers.active !== null || view.talk !== null);

    // ── stalled: a tool is running but nothing has come from it for a while ──
    const silent = view.state === 'working' && view.energy < 0.2;
    this.stallSince = silent ? (this.stallSince ?? now) : null;
    this.stall.target = this.stallSince !== null && now - this.stallSince > 2_000 && !this.pastimes.active ? 1 : 0;
    const stalled = clamp(step(this.stall), 0, 1);
    // Props move at the pace of the work.
    this.propClock += ctx.dt * lerp(1, 0.06, stalled);
    if (stalled > 0.05 && manga) {
      // Three dots, the way a manga draws a silence.
      for (let i = 0; i < 3; i++) {
        const bounce = still ? 0.5 : Math.max(0, Math.sin(now / 240 - i * 0.9));
        emotes.push({
          kind: 'pip',
          x: body.x - 8 + 8 * i,
          y: body.y - 38 - 3.5 * bounce,
          scale: 0.95 + 0.3 * bounce,
          rot: 0,
          opacity: stalled * (0.45 + 0.55 * bounce),
        });
      }
    }

    // ── a prop for what the agent is doing, held big ──────────────────────
    let newest = -Infinity;
    for (const tool of view.tools) if (tool.endedAt === null) newest = Math.max(newest, tool.since);
    let wantProp: string | null = !look.activityProps
      ? null
      : view.state === 'working'
        ? this.propFor(view, config)
        : view.state === 'compacting'
          ? 'broom'
          : view.state === 'offline'
            ? 'plug'
            : null;
    // It puts its work down for a break.
    if (this.pastimes.active || this.supers.active) wantProp = null;
    // A tool that is over in a blink does not get its prop out.
    if (wantProp && view.state === 'working' && wantProp !== this.prop.shown && now - newest < 170 && !still) {
      wantProp = null;
    }
    // And it keeps the prop in hand across the short gaps between calls.
    if (wantProp) {
      this.propWanted = wantProp;
      this.propHoldUntil = now + 420;
    } else if (now < this.propHoldUntil && view.turnSince !== null && view.reaction === null && !this.pastimes.active) {
      wantProp = this.propWanted;
    }
    const propScale = this.swap(this.prop, this.propScale, wantProp, step);
    const propHands: Reach[] = [];
    if (this.prop.shown && propScale > 0.02) {
      const first = held.length;
      this.holdProp(this.prop.shown, propScale * look.propScale, ctx, body, held, propHands);
      // Stalled, it lets the prop hang.
      if (stalled > 0.01) {
        for (let i = first; i < held.length; i++) {
          const sprite = held[i];
          if (sprite) sprite.y += 6 * stalled;
        }
        for (const hand of propHands) hand.y += 6 * stalled;
      }
      // It comes out from behind the body, and goes back the same way.
      const out = clamp(propScale, 0, 1);
      if (out < 0.999) {
        for (let i = first; i < held.length; i++) {
          const sprite = held[i];
          if (!sprite) continue;
          sprite.x = body.x + (sprite.x - body.x) * out;
          sprite.y = body.y + lerp(8, sprite.y - body.y, out);
        }
        for (const hand of propHands) {
          hand.x *= out;
          hand.y = lerp(8, hand.y, out);
        }
      }
    }

    // Some props come with something to wear, such as a hard hat.
    const heldDef = this.prop.shown ? customProp(config, this.prop.shown) : undefined;
    const propWear: SpriteKind | null = heldDef?.wear && propScale > 0.4 ? heldDef.wear : null;

    const pastimeHands: Reach[] = [];
    const pastimeStage = this.pastimes.stage(ctx, body, held, pastimeHands);
    const show = this.supers.stage(ctx, body, held, pastimeHands, backdrop, emotes);
    // A superpower's mouth and headwear win over a pastime's.
    const play = this.supers.active ? show : pastimeStage;

    // ── what it is wearing ────────────────────────────────────────────────
    const wear = this.wardrobe(look);
    const momentHead: SpriteKind | null = !look.momentProps
      ? null
      : view.state === 'sleeping'
        ? // A nightcap for a bare head. A hat stays on and settles in its own way, unless sleep is kept plain.
          behavior.sleepStyle === 'plain' || (wear.head === 'none' && this.signature !== 'hermit')
          ? 'nightcap'
          : null
        : now < this.partyUntil
          ? 'partyHat'
          : (play.head ?? propWear);
    // Already wearing the very thing: it stays on rather than swapping for itself.
    const wantHead = momentHead === wear.head ? null : momentHead;
    const headScale = this.swap(this.head, this.headScale, wantHead, step);
    const gust = clamp(this.power.value, 0, 1) * (still ? 0 : 5 * Math.sin(now / 37));
    this.wornLag.target = clamp(-(body.vx * 0.22 + (ctx.world?.vx ?? 0) * 0.03) + gust, -18, 18);
    const lag = step(this.wornLag);
    // It follows the body's lean loosely, and a full turn whole: 0.85 of a
    // turn would leave a hat 54 degrees round when the turn ends, to snap back.
    const headRot = (body.rot - body.spin) * 0.85 + lag + body.spin;
    // A superpower has a costume of its own: what it wears goes in a puff as the move starts,
    // the move's costume (if it has one) goes on, and its own clothes come back when the move ends.
    const wearMode = behavior.superpowerWear;
    const inMove = this.supers.active !== null;
    const undress = inMove && wearMode !== 'own';
    const costume = inMove && wearMode === 'costume' ? this.supers.costume : null;
    if (inMove && costume !== this.costume) {
      this.costume = costume;
      this.costumeWear = costume ? wearing({ wear: costume }) : NOTHING_WORN;
      const cloth = costume?.trailing;
      this.costumeTrailing = cloth !== undefined && (TRAILING as readonly string[]).includes(cloth) ? cloth : 'none';
    }
    this.undressed.target = undress ? 1 : 0;
    const off = clamp(step(this.undressed), 0, 1);
    // The move is over and its costume is off again: forget it.
    if (!inMove && off < 0.5) this.costume = null;
    const costumed = this.costume !== null && off >= 0.5;
    this.costumeShown = costumed;
    const shown = costumed ? this.costumeWear : wear;
    if (undress !== this.wasUndressed) {
      this.wasUndressed = undress;
      const dressed = (each: Wearing, cloth: string): boolean => cloth !== 'none' || each.head !== 'none' || each.face !== 'none' || each.body !== 'none' || each.back !== 'none';
      if (!still && (dressed(wear, look.trailing) || (this.costume !== null && dressed(this.costumeWear, this.costumeTrailing)))) {
        for (const side of SIDES) this.pop('puff', now, body.x + side * 20, body.y - 12, 520, 0.9, 1.9, side * 16, -14);
        this.pop('puff', now, body.x, body.y + 8, 520, 1, 2.1, 0, -8);
      }
    }
    const wornFrom = worn.length;
    const clothesFrom = clothes.length;
    const behindFrom = behind.length;
    this.dress(ctx, body, shown, worn, clothes, behind, headScale, headRot, lag, sfx);
    if (off > 0.005) {
      // Its own clothes are gone by halfway; the costume comes on over the second half.
      const left = costumed ? clamp(2 * off - 1, 0, 1) : clamp(1 - 2 * off, 0, 1);
      for (let i = wornFrom; i < worn.length; i++) worn[i]!.opacity *= left;
      for (let i = clothesFrom; i < clothes.length; i++) clothes[i]!.opacity *= left;
      for (let i = behindFrom; i < behind.length; i++) behind[i]!.opacity *= left;
      this.trailsSolid *= left;
    }
    const sleepHands: Reach[] = [];
    this.sleepStage(ctx, body, behind, held, sleepHands, sfx);
    this.breatheOut(ctx, body, wear);
    if (this.head.shown && headScale > 0.02) {
      // Grows out of the top of the head.
      worn.push({
        kind: this.head.shown,
        x: 0,
        y: -22 * (1 - headScale),
        scale: headScale,
        rot: headRot,
        opacity: clamp(headScale * 2, 0, 1),
      });
    }
    this.bandage.target = look.momentProps && now < this.bandageUntil ? 1 : 0;
    const bandage = clamp(step(this.bandage), 0, 1);
    if (bandage > 0.02) worn.push({ kind: 'bandage', x: 0, y: 0, scale: 1, rot: body.rot, opacity: bandage });

    // ── hands: they glide between jobs and tuck away when there is none ───
    const reach: Reach[] = [];
    if (look.hands) {
      const leaping =
        view.reaction === 'celebrate' && elapsed > CELEBRATE.crouch && elapsed < CELEBRATE.crouch + CELEBRATE.leap;
      if (view.reaction === 'done' && elapsed < 1_050) {
        // Clapping.
        const beat = still ? 0 : Math.cos((elapsed / 1_050) * Math.PI * 2 * 5);
        reach.push({ x: -8.5, y: 16, wx: 4.5 * beat }, { x: 8.5, y: 16, wx: -4.5 * beat });
      } else if (leaping || (view.reaction === 'celebrate' && still)) {
        // Both arms thrown up.
        reach.push({ x: -27, y: -24 }, { x: 27, y: -24 });
      } else if (view.reaction === 'celebrate' && elapsed >= CELEBRATE.crouch + CELEBRATE.leap) {
        const sway = 4 * Math.sin(t * 13);
        reach.push({ x: -30, y: -12, wy: sway }, { x: 30, y: -12, wy: -sway });
      } else if (feeling === 'greet' || (view.state === 'needs_input' && this.waving(ctx))) {
        const swing = still ? 0 : Math.sin(t * 13);
        reach.push({ x: 29, y: -17, wx: 6 * swing, wy: -2 * Math.abs(swing) });
      } else if (feeling === 'determined' || feeling === 'angry' || (this.power.value > 0.6 && view.powered)) {
        // Fists clenched at its sides.
        reach.push({ x: -30, y: 6 }, { x: 30, y: 6 });
      } else if (feeling === 'proud') {
        // Hands on hips.
        reach.push({ x: -27, y: 10 }, { x: 27, y: 10 });
      } else if (feeling === 'shock') {
        reach.push({ x: -28, y: -10 }, { x: 28, y: -10 });
      } else if (feeling === 'embarrassed') {
        // Scratching the back of its head.
        reach.push({ x: 24, y: -18, wx: still ? 0 : 1.3 * Math.sin(t * 9) });
      } else if (feeling !== null && feelingReach(feeling, actElapsed, still, reach, actQ, now)) {
        // The later feelings place their own hands.
      } else if (pastimeHands.length > 0) {
        for (const hand of pastimeHands) reach.push(hand);
      } else if (propHands.length > 0) {
        for (const hand of propHands) reach.push(hand);
      } else if (cloud > 0.5) {
        // Hand to chin.
        reach.push({ x: 11, y: 18 });
      } else if (sleepHands.length > 0) {
        // Asleep in an outfit that has something for them to do.
        for (const hand of sleepHands) reach.push(hand);
      }
    }
    this.moveHands(reach, body, held, step);

    // ── feet, only when it is going somewhere ─────────────────────────────
    const mode = ctx.world?.mode ?? 'perched';
    const leapingNow =
      view.reaction === 'celebrate' && !still && elapsed > CELEBRATE.crouch && elapsed < CELEBRATE.crouch + CELEBRATE.leap;
    const moving = look.feet && (mode === 'walking' || mode === 'airborne' || mode === 'windup' || leapingNow);
    this.feetOut.target = moving ? 1 : 0;
    const feetOut = clamp(step(this.feetOut), 0, 1.2);
    if (feetOut > 0.05) {
      for (const side of SIDES) {
        let fx = side * 8;
        let fy = 25.6;
        let rot = 0;
        if (mode === 'walking' && !still) {
          const phase = t * 12 + (side < 0 ? 0 : Math.PI);
          fx += (ctx.world?.facing ?? 1) * 3 * Math.sin(phase);
          fy -= Math.max(0, Math.cos(phase)) * 2.6;
        } else if (mode === 'airborne' || leapingNow) {
          fy += 3.5;
          rot = side * 18;
        } else if (mode === 'windup') {
          fx = side * 10;
        }
        held.push({
          kind: 'foot',
          x: body.x + fx,
          y: (leapingNow ? body.y : body.y * 0.3) + fy,
          scale: feetOut,
          rot,
          opacity: clamp(feetOut * 2, 0, 1),
        });
      }
    }

    // ── a mouth, only when it has something to say with it ────────────────
    let open = 0;
    let grin = 0;
    let tilt = 0;
    const speaking = this.speakingMouth(view, now, still) && !play.mouth;
    if (look.mouth && !still) {
      const burst = now - this.powerBurstSince;
      if (burst >= 0 && burst < 900) {
        // A battle cry.
        open = 1;
        grin = 0.6;
      } else if (feeling !== null) {
        [open, grin, tilt = 0] = feelingMouth(feeling, now, actElapsed, actQ);
      } else if (view.reaction === 'celebrate' && elapsed > CELEBRATE.crouch) {
        open = 0.85;
        grin = 1;
      } else if (view.reaction === 'done') {
        open = 0.6;
        grin = 1;
      } else if (view.reaction === 'failed') {
        // A wobbling wail.
        open = 0.45 + 0.15 * Math.sin(now / 60);
        grin = 0.25;
      } else if (view.reaction === 'wake' && reactionQ < 0.6) {
        open = 0.7;
      } else if (view.state === 'needs_input' && ctx.wave !== null && behavior.attention >= 1) {
        open = 0.85;
        grin = 0.3;
      } else if (ctx.world?.mode === 'airborne' && ctx.world.vy > 600) {
        open = 0.75;
      } else if (speaking) {
        // The exchange: the mouth follows the words it is speaking. A pastime's or superpower's mouth wins over it.
        open = this.speakOpen;
        grin = this.speakGrin;
      } else if (view.state === 'streaming') {
        // Talking: the mouth moves only while text is really arriving.
        open = (0.18 + 0.5 * Math.abs(Math.sin(now / 70))) * view.energy;
      } else if (play.mouth) {
        [open, grin, tilt = 0] = play.mouth;
      } else if (ctx.fidget?.kind === 'yawn') {
        open = Math.sin(Math.PI * ctx.fidget.q);
      } else if (ctx.fidget?.kind === 'whistle') {
        open = 0.32 * Math.sin(Math.PI * ctx.fidget.q);
      }
    } else if (look.mouth && speaking) {
      // Reduced motion: the exchange's one held mouth.
      open = this.speakOpen;
      grin = this.speakGrin;
    }
    this.mouthOpen.target = open;
    this.mouthWide.target = grin;
    // A smirk lifts the corner on the side it is looking towards.
    this.mouthTilt.target = tilt * (body.eyeShiftX < -0.3 ? -1 : 1);
    const mouthOpen = clamp(step(this.mouthOpen), 0, 1.1);
    const mouthWide = clamp(step(this.mouthWide), 0, 1);
    const mouthTilt = clamp(step(this.mouthTilt), -1, 1);
    const mouthShown = clamp(mouthOpen * 4, 0, 1);
    const mouth = {
      // Shut, it is not drawn at all, so there is no path worth building.
      d: mouthShown <= 0 ? MOUTH_SHUT : mouthPath(body.eyeShiftX * 0.8, look.eyeY + look.eyeHeight / 2 + 4.6 + body.eyeShiftY * 0.6, mouthOpen, mouthWide, mouthTilt),
      opacity: mouthShown,
    };

    // ── the celebration's stage dressing ──────────────────────────────────
    if (view.reaction === 'celebrate') {
      if (!still) {
        if (elapsed > CELEBRATE.crouch - 40 && elapsed < 2_800) {
          const grow = easeOutBack((elapsed - CELEBRATE.crouch + 40) / 420);
          const fade = 1 - smoothstep(2_200, 2_800, elapsed);
          backdrop.push({ kind: 'sunburst', x: body.x * 0.4, y: body.y * 0.4, scale: 1.05 * grow, rot: elapsed * 0.035, opacity: fade });
        }
        if (elapsed > CELEBRATE.crouch && elapsed < 1_150) {
          const k = (elapsed - CELEBRATE.crouch) / (1_150 - CELEBRATE.crouch);
          backdrop.push({ kind: focusKind, x: body.x, y: body.y, scale: 1 + 0.25 * k, rot: 0, opacity: 0.9 * (1 - k) });
        }
        // Twinkles popping all round, for as long as it lasts.
        if (elapsed > 300 && now >= this.nextTwinkleAt) {
          this.nextTwinkleAt = now + 110;
          const angle = this.host.random() * Math.PI * 2;
          const reach = 32 + this.host.random() * 24;
          this.host.spawn({
            ...FREE,
            kind: this.host.random() < 0.5 ? 'glint' : 'spark',
            born: now,
            life: 460,
            x: body.x + Math.cos(angle) * reach,
            y: body.y + Math.sin(angle) * reach - 6,
            scale0: 0.5 + this.host.random() * 0.5,
            scale1: 1.5,
            rot0: this.host.random() * 90,
            spin: 160,
          });
        }
      } else {
        backdrop.push({ kind: 'sunburst', x: 0, y: 0, scale: 1.05, rot: 0, opacity: 1 });
      }
    }

    // ── the aura ──────────────────────────────────────────────────────────
    const a = clamp(this.power.value, 0, 1.2);
    let aura = NO_AURA;
    if (a > 0.02) {
      const flames = this.flames;
      if (now - flames.at >= FLAME_MS || now < flames.at || Math.abs(a - flames.amount) > 0.05) {
        flames.at = now;
        flames.amount = a;
        flames.outer = flamePath(t, a, 30, 50, 0);
        flames.mid = flamePath(t * 1.25, a, 29, 34, 1.7);
        flames.inner = flamePath(t * 1.6, a, 28, 19, 3.1);
      }
      aura = { outer: flames.outer, mid: flames.mid, inner: flames.inner, opacity: clamp(a * 1.6, 0, 1) };
    }
    // Arcs that have run out, dropped in place.
    const arcs = this.arcs;
    let kept = 0;
    for (let i = 0; i < arcs.length; i++) {
      const arc = arcs[i]!;
      if (now < arc.until) arcs[kept++] = arc;
    }
    if (kept !== arcs.length) {
      arcs.length = kept;
      this.arcPaths = kept === 0 ? NO_ARCS : arcs.map(arcPath);
    }

    const flashAge = now - this.flashAt;
    const impact = still || flashAge < 0 || flashAge > 280 ? 0 : this.flashStrength * (1 - flashAge / 280);
    // Powered up, the body itself glows white-hot and flickers.
    const glow = still ? 0.12 * Math.min(1, a) : (0.1 + 0.08 * Math.sin(now / 45)) * Math.min(1, a);
    const flash = Math.max(impact, a > 0.6 ? glow : 0, show.flash);

    // ── wandering ─────────────────────────────────────────────────────────
    if (this.nextStrollAt === 0) this.nextStrollAt = now + 9_000;
    if (
      behavior.roam > 0 &&
      !still &&
      ctx.world?.mode === 'perched' &&
      view.state === 'idle' &&
      view.reaction === null &&
      !ctx.hover &&
      !view.powered &&
      view.talk === null &&
      view.drowsiness < 0.2 &&
      !this.pastimes.active &&
      !this.supers.active &&
      now >= this.nextStrollAt
    ) {
      this.nextStrollAt = now + ((16_000 + this.host.random() * 28_000) * idleCalm(now - view.stateSince)) / behavior.roam;
      stroll = (this.host.random() < 0.5 ? -1 : 1) * (50 + this.host.random() * 110);
    }

    return {
      emotes,
      backdrop,
      worn,
      clothes,
      behind,
      held,
      eyeGlyph,
      mouth,
      aura,
      arcs: this.arcPaths,
      flash,
      tint: show.tint,
      eyePaint: show.eyes,
      // Pulled into its shell, it is smaller than the shell: nothing of it shows round the edge.
      bodyScale: show.size * (this.signature === 'hermit' ? 1 - 0.24 * this.bed.pose : 1),
      bodyOpacity: show.fade,
      trailsOpacity: this.trailsSolid,
      trailing: this.costumeShown ? this.costumeTrailing : null,
      camera: show.camera,
      powered: a > 0.6,
      stroll,
      goHome,
    };
  }

  // ── power-up ────────────────────────────────────────────────────────────

  private powerEvents(ctx: FlairContext, body: BodyState, sfx: boolean): void {
    const { view, now, still, config } = ctx;
    if (!config.behavior.powerUp) return;

    if (view.powered !== this.seenPowered) {
      this.seenPowered = view.powered;
      if (view.powered) {
        this.powerBurstAt = view.poweredSince + POWER_CHARGE_MS;
        this.nextRumbleAt = now + 120;
      } else {
        this.powerBurstAt = Infinity;
        this.powerBurstSince = -Infinity;
        for (const side of SIDES) this.pop('puff', now, side * 24, -8, 900, 1.2, 2.2, side * 12, -16);
      }
    }
    if (still || !view.powered) return;

    const elapsed = now - view.poweredSince;
    const charging = elapsed < POWER_CHARGE_MS;

    if (now >= this.powerBurstAt) {
      // The moment of transformation: an impact frame, shockwaves, lightning.
      this.powerBurstAt = Infinity;
      this.powerBurstSince = now;
      this.flashAt = now;
      this.flashStrength = 1;
      this.host.ripple(now, 28, 70, 1, 600);
      this.host.ripple(now + 110, 28, 92, 0.75, 780);
      this.host.ripple(now + 240, 28, 112, 0.5, 950);
      this.pop('rays', now, 0, 0, 520, 1.6, 3.6);
      for (let i = 0; i < 5; i++) this.strike(now + i * 45);
      for (let i = 0; i < 10; i++) this.rock(now, body, 60 + this.host.random() * 60);
      if (sfx) {
        this.letter('ドンッ', now, 4, -84, 1_200, 2, 'powerCore', -6);
        this.letter('ゴゴゴゴ', now + 500, -46, 6, 1_800, 1.15, 'power', -8, 0, -16);
      }
      this.nextRumbleAt = now + 3_500;
    }

    // The mode stays on for as long as the harness says, but how fiercely it
    // burns follows the work. Only the full blaze throws rocks, wind and
    // lightning; the simmer is a few small flames and the odd ember.
    const level = charging ? 1 : this.powerLevel(view, now);
    const blazing = level >= 1;
    if (blazing && !this.wasBlazing && !charging && now - this.powerBurstSince > 3_000) {
      // Work has started again: it flares back up.
      this.flashAt = now;
      this.flashStrength = 0.55;
      this.host.ripple(now, 28, 66, 0.8, 600);
      for (let i = 0; i < 3; i++) this.strike(now + i * 50);
    }
    this.wasBlazing = blazing;
    if (level <= 0) return;

    // Rumbling lettering: once while charging, then every few seconds.
    if (sfx && blazing && now >= this.nextRumbleAt) {
      this.nextRumbleAt = now + (charging ? 9_999 : 4_200 + this.host.random() * 2_000);
      const side = this.host.random() < 0.5 ? -1 : 1;
      this.letter('ゴゴゴゴ', now, side * 40, 8, 1_700, 1.05, 'power', side * 8, 0, -16);
    }

    // Pebbles lifting off the ground, slowly while charging, then steadily.
    if (blazing && now >= this.nextRockAt) {
      this.nextRockAt = now + (charging ? 130 : 300);
      this.rock(now, body, charging ? 16 : 24);
    }

    const amount = clamp(this.power.value, 0, 1);
    if (now >= this.nextEmberAt) {
      this.nextEmberAt = now + (charging ? 120 : blazing ? 42 : 420);
      this.host.spawn({
        ...FREE,
        kind: 'ember',
        born: now,
        life: 700 + this.host.random() * 500,
        x: body.x + (this.host.random() < 0.5 ? -1 : 1) * (27 + this.host.random() * 16),
        y: body.y + 4 + this.host.random() * 22,
        vx: (this.host.random() * 2 - 1) * 8,
        vy: -52 - this.host.random() * 50,
        wobble: 1.6,
        wobbleRate: 9,
        scale0: 0.7 + this.host.random() * 0.8,
        scale1: 0.2,
      });
    }
    if (!charging && blazing && now >= this.nextStreakAt) {
      // Wind tearing upward past it.
      this.nextStreakAt = now + 55;
      const side = this.host.random() < 0.5 ? -1 : 1;
      this.host.spawn({
        ...FREE,
        kind: 'streak',
        born: now,
        life: 380,
        x: body.x + side * (20 + this.host.random() * 26),
        y: body.y + 26,
        vy: -150 - this.host.random() * 90,
        scale0: 0.8 + this.host.random() * 0.9,
        scale1: 1.4,
      });
    }
    if (blazing && now >= this.nextArcAt && amount > 0.2) {
      this.nextArcAt = now + (charging ? 260 : 90) + this.host.random() * 120;
      this.strike(now);
    }
    if (!charging && blazing && now >= this.nextRingAt) {
      this.nextRingAt = now + 900;
      this.host.ripple(now, 28, 56, 0.45, 800);
    }
  }

  /**
   * How strongly the powered form burns right now: 1 a full blaze, a fraction
   * a simmer, 0 nothing. The mode is the harness's; the intensity is earned.
   */
  private powerLevel(view: AvatarView, now: number): number {
    // Asleep or cut off: the flames go out, and come back when it wakes.
    if (view.state === 'sleeping' || view.state === 'offline') return 0;
    // Waiting on the user is not work.
    if (view.state === 'needs_input') return POWER_SIMMER;
    const working =
      view.turnSince !== null ||
      view.state === 'thinking' ||
      view.state === 'streaming' ||
      view.state === 'working' ||
      view.state === 'compacting';
    // It also holds the blaze for a moment after transforming, work or not.
    return working || now - this.powerBurstSince < 2_600 ? 1 : POWER_SIMMER;
  }

  /** One jagged bolt of lightning, crawling outward from the body. */
  private strike(now: number): void {
    let angle = this.host.random() * Math.PI * 2;
    let radius = 27;
    let d = `M${n2(Math.cos(angle) * radius)} ${n2(Math.sin(angle) * radius)}`;
    const steps = 4 + Math.floor(this.host.random() * 3);
    for (let i = 1; i <= steps; i++) {
      radius += 5 + this.host.random() * 7;
      angle += (this.host.random() - 0.5) * 0.95;
      d += `L${n2(Math.cos(angle) * radius)} ${n2(Math.sin(angle) * radius - i * 1.6)}`;
    }
    if (this.arcs.length >= 4) this.arcs.shift();
    this.arcs.push({ d, until: Math.max(now, 0) + 95 });
    this.arcPaths = this.arcs.map(arcPath);
  }

  private rock(now: number, body: BodyState, speed: number): void {
    const side = this.host.random() < 0.5 ? -1 : 1;
    this.host.spawn({
      ...FREE,
      kind: 'rock',
      born: now,
      life: 1_300 + this.host.random() * 900,
      x: body.x + side * (12 + this.host.random() * 34),
      y: 27,
      vx: side * this.host.random() * 5,
      vy: -speed * (0.6 + this.host.random() * 0.8),
      scale0: 0.8 + this.host.random() * 1,
      scale1: 0.7,
      rot0: this.host.random() * 360,
      spin: (this.host.random() * 2 - 1) * 120,
    });
  }

  // ── pieces ──────────────────────────────────────────────────────────────

  /**
   * Send each hand to its job. A hand travels rather than jumping, so going
   * from holding a book to clapping to waving is one continuous movement.
   */
  private moveHands(
    reach: Reach[],
    body: BodyState,
    held: SpriteFrame[],
    step: (spring: Spring) => number,
  ): void {
    const sorted = [...reach].sort((a, b) => a.x - b.x);
    const jobs: (Reach | undefined)[] = [undefined, undefined];
    const only = sorted[0];
    if (sorted.length >= 2) {
      jobs[0] = sorted[0];
      jobs[1] = sorted[sorted.length - 1];
    } else if (only) {
      jobs[only.x < 0 ? 0 : 1] = only;
    }
    this.handRig.forEach((hand, index) => {
      const job = jobs[index];
      // With nothing to do it draws back to the body's side and shrinks away.
      hand.x.target = job ? job.x : hand.side * 13;
      hand.y.target = job ? job.y : 9;
      hand.out.target = job ? 1 : 0;
      const x = step(hand.x);
      const y = step(hand.y);
      const out = clamp(step(hand.out), 0, 1.15);
      if (out <= 0.04) return;
      held.push({
        kind: 'hand',
        x: body.x + x + (job?.wx ?? 0),
        y: body.y + y + (job?.wy ?? 0),
        scale: out,
        // Fingers point away from the middle of the body; the left hand is
        // mirrored so both thumbs are on the inside. From the springs, not the
        // wobble, so the hand turns smoothly.
        sx: hand.side,
        rot: (Math.atan2(x, -(y - 2)) * 180) / Math.PI,
        opacity: clamp(out * 2.5, 0, 1),
      });
    });
  }

  /** Waving at you: on arrival, and again on each escalation. */
  private waving(ctx: FlairContext): boolean {
    const { view, now, config } = ctx;
    if (view.needsSince === null || config.behavior.attention < 0.7) return false;
    return ctx.wave !== null || now - view.needsSince < 1_400;
  }

  /** The ! or ?: slams in, sits in a shout bubble, and keeps a pulse. */
  private badge(
    emotes: SpriteFrame[],
    backdrop: SpriteFrame[],
    ctx: FlairContext,
    body: BodyState,
    focusKind: SpriteKind,
  ): void {
    const { view, now, t, still, config } = ctx;
    const loud = clamp(config.behavior.attention, 0, 1.5);
    const waited = now - (view.needsSince ?? now);
    const size = 0.6 + 0.65 * loud;
    const kind: SpriteKind = view.needsReason === 'question' ? 'question' : 'bang';

    if (view.needsSince !== this.seenNeedsSince && !still && loud >= 0.7) {
      // Impact lines fly out as it lands.
      this.pop('rays', now + 90, 17, -42 - 6 * loud, 420, size * 0.8, size * 1.7);
      if (loud >= 1.2) {
        this.flashAt = now;
        this.flashStrength = 0.5;
      }
    }
    if (!still && loud >= 1 && waited < 480) {
      backdrop.push({ kind: focusKind, x: body.x, y: body.y, scale: 1.05, rot: 0, opacity: 0.8 * (1 - waited / 480) });
    }

    const slam = still ? 1 : lerp(2.6, 1, easeOutBack(waited / 360));
    const pulse = still ? 0 : Math.max(0, osc(t, 1.6)) ** 3;
    const wave = ctx.wave;
    const shake = wave === null ? 0 : 22 * Math.sin(wave * Math.PI * 7) * (1 - wave);
    const scale = size * slam * (1 + 0.07 * loud * pulse) * (wave === null ? 1 : 1.15);
    const x = body.x * 0.5 + 17;
    const y = body.y * 0.6 - 42 - 6 * loud + (still ? 0 : 1.3 * osc(t, 1.6));
    const opacity = still ? 1 : clamp(waited / 90, 0, 1);

    if (loud >= 0.7) {
      // The bubble's outline jitters between two angles, like a hand-drawn loop.
      const boil = still ? 0 : Math.floor(now / 170) % 2 === 0 ? -5 : 4;
      emotes.push({ kind: 'burst', x, y, scale: scale * 0.98, rot: boil + shake * 0.4, opacity });
    }
    emotes.push({ kind, x, y, scale, rot: 9 + shake, opacity });
  }

  /** Glasses flash: the lens catches the light as it pushes them up. */
  private lensGlint(ctx: FlairContext, worn: SpriteFrame[], fx: number, fy: number, sfx: boolean): void {
    const { view, now, still } = ctx;
    if (still) return;
    if (this.nextGlintAt === 0) this.nextGlintAt = now + 6_000;
    const calmEnough = view.reaction === null && (view.state === 'idle' || view.state === 'thinking');
    if (calmEnough && now >= this.nextGlintAt) {
      this.nextGlintAt = now + 14_000 + this.host.random() * 16_000;
      this.glintAt = now;
      if (sfx) this.letter('キラーン', now, -30, -30, 900, 0.8, 'paper', -10);
    }
    const age = now - this.glintAt;
    if (age < 0 || age > 520) return;
    const k = age / 520;
    worn.push({
      kind: 'glint',
      x: fx - 9,
      y: fy + 1,
      scale: 2.6 * Math.sin(Math.PI * k),
      rot: 90 * k,
      opacity: 1,
    });
  }

  /**
   * What it always wears, and the parts of it that move. A hat on top makes
   * way for a party hat; things on the face follow the eyes. Asleep, each
   * piece settles in its own way (`sleepwear.ts`).
   */
  private dress(
    ctx: FlairContext,
    body: BodyState,
    wear: Wearing,
    worn: SpriteFrame[],
    clothes: SpriteFrame[],
    behind: SpriteFrame[],
    headScale: number,
    headRot: number,
    lag: number,
    sfx: boolean,
  ): void {
    const { now, t, still, config } = ctx;
    const { look } = config;
    const bed = this.bed;
    const signature = this.signature;

    // On its back: behind the body, leaning with the head, so only what reaches past the body shows.
    if (wear.back !== 'none') {
      const info = wearInfo(wear.back);
      const rest = settleFor(wear.back, signature);
      const down = clamp(bed.back, 0, 1);
      const at = this.settled(rest, bed.back, (headRot - body.spin) * 0.6 + body.spin, t, this.backPlace);
      // Worn, it follows the body; put down for the night, it stays where it lies.
      const follow = rest.down ? 1 - down : 1;
      at.x += body.x * follow;
      at.y += body.y * follow;
      // Wings and the like beat faster in the air, and are still when folded.
      const flying = ctx.world?.mode === 'airborne';
      const beat = !info.flutter || still ? 0 : (flying ? 0.16 * Math.sin(now / 45) : (info.flutter / 100) * osc(t, 1.9)) * (1 - down);
      const sx = at.sx * (1 + beat);
      if (at.opacity > 0.02) {
        behind.push({ kind: wear.back as SpriteKind, x: at.x, y: at.y, scale: at.scale, sx: sx === 1 ? undefined : sx, rot: at.rot, opacity: at.opacity });
      }
      if (down < 0.3) this.glint(behind, info, now, still, body.x, body.y, at.rot, 1, 1, 1);
    }

    // Over its body: clipped to the outline, turning with the face.
    if (wear.body !== 'none') clothes.push({ kind: wear.body as SpriteKind, x: 0, y: 0, scale: 1, rot: body.rot, opacity: 1 });

    // Its cape, pulled over it for the night as a blanket. A knight on guard keeps the cape on.
    const tucked = look.trailing === 'cape' && signature !== 'knight' ? clamp(bed.back, 0, 1) : 0;
    this.trailsSolid = 1 - smoothstep(0.15, 0.55, tucked);
    const blanket = smoothstep(0.2, 0.85, tucked);
    if (blanket > 0.02) {
      // Drawn up from its feet, and rising a little with each breath.
      clothes.push({ kind: 'blanket', x: 0, y: 30 * (1 - blanket) - 0.8 * bed.breath * blanket, scale: 1, rot: body.rot, opacity: clamp(blanket * 3, 0, 1) });
    }

    // On its face: following the eyes, and fitted to them.
    if (wear.face !== 'none') {
      const face = wear.face;
      const info = wearInfo(face);
      const low = face === 'halfGlasses' ? look.eyeHeight * 0.26 : 0;
      const fx = body.eyeShiftX;
      const fy = look.eyeY + body.eyeShiftY + low;
      // Drawn for eyes 8.8 apart; keep them fitted to whatever the eyes are.
      const fit = Math.max(look.eyeSpacing / 8.8, look.eyeHeight / 16.4);
      const at = this.settled(settleFor(face, signature), bed.face, body.rot, t);
      // A mask that wraps the face is cloth on the body: clipped to it, under the eyes.
      (info.wraps ? clothes : worn).push({
        kind: face as SpriteKind,
        x: fx + fit * at.x,
        y: fy + fit * at.y,
        scale: fit * at.scale,
        sx: at.sx === 1 ? undefined : at.sx,
        rot: at.rot,
        opacity: at.opacity,
      });
      // Nothing reads or glints while its eyes are shut behind them.
      if (bed.face < 0.3) {
        if (face === 'scope') this.scopeReadout(ctx, body, worn, fx, fy, fit, 1, sfx);
        else if (face === 'shades') this.shadesSweep(ctx, worn, fx, fy, fit, body.rot, 1);
        else if (FACE_WEARABLES.has(face as WearableName)) this.lensGlint(ctx, worn, fx, fy, sfx);
      }
    }

    if (wear.head !== 'none') this.wearHead(ctx, body, wear.head, worn, headScale, headRot, lag);
  }

  /**
   * What the look comes to, slot by slot. Worked out again only when the
   * look itself or the wearables packs have registered change.
   */
  private wardrobe(look: FlairContext['config']['look']): Wearing {
    const packs = addedWearableNames();
    if (look !== this.wearFor || packs !== this.wearPacks) {
      this.wearFor = look;
      this.wearPacks = packs;
      this.wearNow = wearing(look);
      this.outfitNow = outfitOf(this.wearNow, look.trailing);
    }
    return this.wearNow;
  }

  /** A glint on a worn thing, at one of its points in turn, every few seconds. Each slot has its own beat. */
  private glint(
    into: SpriteFrame[],
    info: WearInfo,
    now: number,
    still: boolean,
    ox: number,
    oy: number,
    rot: number,
    scale: number,
    opacity: number,
    beat: number,
  ): void {
    const points = info.glints;
    if (!points || points.length === 0 || still) return;
    const every = 3_900 + beat * 800;
    const clock = now + beat * 1_300;
    const k = (clock % every) / 480;
    if (k >= 1) return;
    const point = points[Math.floor(clock / every) % points.length];
    if (!point) return;
    const at = this.turnWorn(point[0], point[1], rot, scale, ox, oy);
    into.push({ kind: 'glint', x: at.x, y: at.y, scale: 1.5 * scale * Math.sin(Math.PI * k), rot: 90 * k, opacity });
  }

  /**
   * What it wears on its head, and the parts of it that move. A hat on top
   * makes way for a party hat, and for the nightcap when sleep is kept plain.
   * Asleep it settles, and its moving parts go with it.
   */
  private wearHead(
    ctx: FlairContext,
    body: BodyState,
    wearable: string,
    worn: SpriteFrame[],
    headScale: number,
    headRot: number,
    lag: number,
  ): void {
    const { view, now, t, still } = ctx;
    // A wearable from a pack says where it sits; a built-in one is known by name.
    const added = addedWearable(wearable);
    const info = wearInfo(wearable);
    const top = added ? added.place === 'top' : TOP_WEARABLES.has(wearable as WearableName) || info.top === true;
    const makesWay = top ? 1 - clamp(headScale, 0, 1) : 1;
    if (makesWay <= 0.02) return;
    const kind = wearable as SpriteKind;
    const abed = this.bed.head;
    const asleep = clamp(abed, 0, 1);
    const breath = this.bed.breath;
    const at = this.settled(settleFor(wearable, this.signature), abed, headRot, t);
    const turn = at.rot;
    const size = at.scale;
    const wide = at.sx === 1 ? undefined : at.sx;
    let solid = makesWay * at.opacity;

    // A halo floats, so it bobs on its own; asleep it glows low and slow, a nightlight.
    const bob = wearable === 'halo' && !still ? 1.8 * osc(t, 2.6) * (1 - 0.6 * asleep) : 0;
    if (wearable === 'halo' && !still) solid *= 1 - 0.3 * asleep * (0.5 + 0.5 * osc(t, 3.1));
    worn.push({ kind, x: at.x, y: at.y + bob, scale: size, sx: wide, rot: turn, opacity: solid });
    if (asleep < 0.3) this.glint(worn, info, now, still, 0, 0, headRot, 1, makesWay, 0);

    switch (wearable) {
      case 'propeller': {
        // It spins with the work: flat out when busy, a lazy turn at rest,
        // and a little faster when it is swung about. Eased, so it spins up.
        const busy = view.state === 'working' || view.state === 'streaming' || view.state === 'compacting';
        const want = view.powered
          ? 34
          : busy
            ? 20 + 12 * view.energy
            : view.state === 'thinking'
              ? 12
              : view.state === 'sleeping' || view.state === 'offline'
                ? 0.5
                : 2.4 + 5 * view.energy;
        this.bladeSpeed += (want + Math.abs(lag) * 0.6 - this.bladeSpeed) * Math.min(1, ctx.dt * 1.4);
        this.bladePhase = (this.bladePhase + this.bladeSpeed * ctx.dt) % (Math.PI * 2);
        const p = this.settledPoint(0, -47.2);
        const blur = still ? 0 : smoothstep(13, 26, this.bladeSpeed);
        const spin = still ? 1 : Math.cos(this.bladePhase);
        worn.push({ kind: 'blade', x: p.x, y: p.y, scale: size, sx: spin, rot: turn, opacity: solid * (1 - 0.5 * blur) });
        if (blur > 0.02) worn.push({ kind: 'bladeBlur', x: p.x, y: p.y, scale: size, rot: turn, opacity: solid * blur });
        break;
      }
      case 'beanie': {
        // The pom-pom lags behind every hop and bounces back.
        this.pomY.target = body.y;
        const sag = still ? 0 : clamp((this.pomY.step(ctx.dt) - body.y) * 0.6, -3.6, 3.6);
        const p = this.settledPoint(1.6 - lag * 0.18, -50.6 + sag + (still ? 0 : 0.35 * osc(t, 1.7)));
        worn.push({ kind: 'beaniePom', x: p.x, y: p.y, scale: size, sx: 1 + sag * 0.03, rot: turn + lag * 0.6, opacity: solid });
        break;
      }
      case 'dish': {
        // Asleep, nothing is coming in.
        const p = this.settledPoint(17, -55);
        const pulse = still ? 0.8 : 0.5 + 0.5 * osc(t, 1.2 - 0.6 * view.energy);
        worn.push({ kind: 'signal', x: p.x, y: p.y, scale: 0.8 + 0.5 * pulse, rot: turn - 58, opacity: solid * pulse * (1 - asleep) });
        break;
      }
      case 'headband': {
        const p = this.settledPoint(25, -10.6);
        const flutter = still ? 0 : (12 * osc(t, 0.5) + 6 * osc(t, 0.19)) * (1 - 0.7 * asleep);
        worn.push({ kind: 'bandTails', x: p.x, y: p.y, scale: size, rot: turn + flutter + lag * 1.5 + 18 * asleep, opacity: solid });
        break;
      }
      case 'strawHat': {
        const p = this.settledPoint(13.4, -25.8);
        const flutter = still ? 0 : (7 * osc(t, 1.1) + 4 * osc(t, 0.37)) * (1 - 0.7 * asleep);
        worn.push({ kind: 'ribbonTails', x: p.x, y: p.y, scale: size, rot: turn + 8 + flutter + lag * 1.6, opacity: solid });
        break;
      }
      case 'bunnyEars': {
        // The folded tip sways, swings with the body, and twitches now and then. Asleep it flops right over.
        const twitch = still ? 0 : now % 4_700;
        const flick = twitch < 280 ? 16 * Math.sin((Math.PI * twitch) / 280) : 0;
        const p = this.settledPoint(13.2, -39.2);
        const sway = still ? 0 : 6 * osc(t, 2.3) * (1 - 0.6 * asleep);
        worn.push({ kind: 'earFlop', x: p.x, y: p.y, scale: size, rot: turn + sway - flick + lag * 1.4 + 48 * asleep, opacity: solid });
        break;
      }
      case 'headlamp': {
        // It switches on to work through the night, with a flicker as it warms.
        const part = dayPart(view.hour);
        const dark = part === 'night' || part === 'evening';
        const working = view.state === 'working' || view.state === 'thinking' || view.state === 'streaming';
        this.lampOn.target = dark && working ? 1 : 0;
        const on = clamp(still ? this.lampOn.snap() : this.lampOn.step(ctx.dt), 0, 1);
        if (on > 0.02) {
          const warming = !still && on < 0.9 && Math.floor(now / 70) % 3 === 0 ? 0.25 : 1;
          const p = this.settledPoint(0, -22.7);
          const glow = still ? 1 : 1 + 0.06 * osc(t, 1.3);
          worn.push({ kind: 'lampGlow', x: p.x, y: p.y, scale: glow * (0.7 + 0.3 * on), rot: turn, opacity: solid * on * warming });
        }
        break;
      }
      case 'crown': {
        const p = this.settledPoint(0, -29);
        this.twinkle(worn, now, still, 5_200, p.x, p.y, 0, 1.7, solid);
        break;
      }
      case 'goggles': {
        const p = this.settledPoint(-9.6, -27.4);
        this.twinkle(worn, now, still, 6_100, p.x, p.y, 0, 1.5, solid);
        break;
      }
      case 'wizardHat': {
        // Its stars take turns to twinkle.
        const which = Math.floor(now / 3_100) % 3;
        const p = this.settledPoint(which === 0 ? -4.6 : which === 1 ? 3.4 : -8.4, which === 0 ? -38 : which === 1 ? -45.4 : -32.6);
        this.twinkle(worn, now, still, 3_100, p.x, p.y, 0, 1.3, solid);
        break;
      }
      case 'spaceHelmet': {
        // Asleep, its breath fogs the glass and clears again.
        if (asleep > 0.05) {
          const p = this.settledPoint(8, 7);
          worn.push({ kind: 'puff', x: p.x, y: p.y, scale: 0.5 + 0.45 * breath, rot: 0, opacity: 0.42 * breath * asleep * makesWay });
        }
        break;
      }
      default:
        break;
    }
  }

  /** A body point turned with the head. Returns a shared scratch point. */
  private turnWorn(x: number, y: number, deg: number, scale = 1, ox = 0, oy = 0): { x: number; y: number } {
    const angle = (deg * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    this.wornAt.x = ox + (x * cos - y * sin) * scale;
    this.wornAt.y = oy + (x * sin + y * cos) * scale;
    return this.wornAt;
  }

  /** A glint that flashes on a worn thing once every `every` ms. */
  private twinkle(worn: SpriteFrame[], now: number, still: boolean, every: number, x: number, y: number, rot: number, size: number, opacity: number): void {
    if (still) return;
    const k = (now % every) / 480;
    if (k >= 1) return;
    const at = this.turnWorn(x, y, rot);
    worn.push({ kind: 'glint', x: at.x, y: at.y, scale: size * Math.sin(Math.PI * k), rot: 90 * k, opacity });
  }

  /**
   * The scope reads whatever it looks at: a readout flickers on the lens while
   * it works. Powering up, the numbers race, it beeps, and at the burst the
   * reading is too much for it: it blows out with a pop and a crack, then
   * carries on.
   */
  private scopeReadout(
    ctx: FlairContext,
    body: BodyState,
    worn: SpriteFrame[],
    fx: number,
    fy: number,
    fit: number,
    opacity: number,
    sfx: boolean,
  ): void {
    const { view, now, still, config } = ctx;
    const rot = body.rot;
    const powered = view.powered && config.behavior.powerUp;
    const chargeAge = now - view.poweredSince;
    const charging = powered && chargeAge >= 0 && chargeAge < POWER_CHARGE_MS;
    if (charging && !still && view.poweredSince !== this.scopeChargeSeen) {
      this.scopeChargeSeen = view.poweredSince;
      if (sfx) this.letter('ピピピ', now, body.x + fx + 30 * fit, body.y + fy - 16 * fit, 800, 0.6, 'paper', 8);
    }
    if (!still && this.powerBurstSince > this.scopeBlownAt && now - this.powerBurstSince < 250) {
      this.scopeBlownAt = this.powerBurstSince;
      const lens = this.turnWorn(11, -2, rot, fit, fx, fy);
      this.pop('puff', now, body.x + lens.x + 6, body.y + lens.y - 6, 900, 0.6, 1.5, 8, -14);
      if (sfx) this.letter('ボンッ', now + 60, body.x + lens.x + 22, body.y + lens.y - 18, 900, 0.85, 'paper', 10);
    }

    const working = view.state === 'working' || view.state === 'thinking' || view.state === 'streaming';
    if ((working || powered) && !still) {
      // Faster and brighter the more there is to read.
      const rate = charging ? 45 : powered ? 80 : view.state === 'working' ? 150 : 280;
      const kind: SpriteKind = Math.floor(now / rate) % 2 === 0 ? 'scopeReadA' : 'scopeReadB';
      const strobe = charging ? 0.55 + 0.45 * (Math.floor(now / 35) % 2) : 0.9;
      const at = this.turnWorn(10.9, -1.6, rot, fit, fx, fy);
      worn.push({ kind, x: at.x, y: at.y, scale: fit, rot, opacity: opacity * strobe });
    }
    const blown = now - this.scopeBlownAt;
    if (blown >= 0 && blown < 1_700) {
      const at = this.turnWorn(10.9, -1.6, rot, fit, fx, fy);
      worn.push({ kind: 'scopeCrack', x: at.x, y: at.y, scale: fit, rot, opacity: opacity * clamp((1_700 - blown) / 300, 0, 1) });
    }
  }

  /** Now and then a band of light sweeps across the sunglasses, lens by lens. */
  private shadesSweep(ctx: FlairContext, worn: SpriteFrame[], fx: number, fy: number, fit: number, rot: number, opacity: number): void {
    const { view, now, still } = ctx;
    if (still) return;
    if (this.nextShadesSweepAt === 0) this.nextShadesSweepAt = now + 2_500;
    if (now >= this.nextShadesSweepAt && view.state !== 'sleeping') {
      this.nextShadesSweepAt = now + 6_000 + this.host.random() * 7_000;
      this.shadesSweepAt = now;
    }
    const age = now - this.shadesSweepAt;
    if (age < 0 || age > 640) return;
    const x = -16 + 32 * (age / 640);
    const across = Math.abs(x);
    if (across < 3.4 || across > 15.4) return;
    const at = this.turnWorn(x, -0.4, rot, fit, fx, fy);
    worn.push({ kind: 'shadesGlint', x: at.x, y: at.y, scale: fit, rot, opacity: opacity * Math.sin((Math.PI * (across - 3.4)) / 12) });
  }

  /** Place a prop, anything that goes with it, and the hands that hold it. */
  private holdProp(
    kind: string,
    scale: number,
    ctx: FlairContext,
    body: BodyState,
    held: SpriteFrame[],
    hands: Reach[],
  ): void {
    const { view, now, still } = ctx;
    // Its own clock: the choreography slows when the work goes quiet.
    const t = still ? 0 : this.propClock;
    const life = still ? 0 : 0.3 + 0.7 * view.energy;
    const put = (sprite: SpriteKind, x: number, y: number, rot: number, size = scale, sx?: number, opacity = 1) =>
      held.push({ kind: sprite, x: body.x + x, y: body.y + y, scale: size, sx, rot, opacity });
    const spin = (x: number, y: number, deg: number): { x: number; y: number } => {
      const angle = (deg * Math.PI) / 180;
      return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) };
    };

    // A drawing of the host's own takes the place of a built-in of the same name.
    const drawn = customProp(ctx.config, kind);
    if (drawn) {
      this.holdCustom(drawn, scale, ctx, body, held, hands);
      return;
    }

    switch (kind) {
      case 'book': {
        // Open in front of it, both hands on the covers, a page turning now and then.
        const turning = !still && life > 0.4 && (t % 2.6) < 0.3;
        const y = 16 + 0.7 * osc(t, 2);
        put(turning ? 'bookFlip' : 'book', 0, y, 2 * osc(t, 2.6), scale * 0.95);
        hands.push({ x: -19 * scale, y: y - 1 }, { x: 19 * scale, y: y - 1 });
        break;
      }
      case 'magnifier': {
        // Held up over one eye, which looms huge through the lens.
        const eye = body.eyes[1];
        put('magnifier', eye.x + 1, eye.y, 0, scale * 1.2);
        hands.push({ x: eye.x + 1 + 23 * scale, y: eye.y + 23 * scale });
        break;
      }
      case 'pencil': {
        // Scribbling furiously: the pencil shudders along its own length.
        const angle = -52;
        const jitter = still ? 0 : 2.2 * osc(t, 0.13) * life;
        const along = spin(jitter, 0, angle);
        const cx = 15 + along.x;
        const cy = 7 + along.y;
        const draw = still ? 1 : 0.25 + 0.75 * (((t * 1.4) % 1));
        put('scribble', -3 - 10 * (1 - draw) * scale, 29, 0, scale * 0.9, draw * life + (still ? 1 : 0.1));
        put('pencil', cx, cy, angle, scale * 0.9);
        hands.push({ x: cx + 3, y: cy - 4 });
        break;
      }
      case 'wrench': {
        // A ratchet: wind back slowly, then heave.
        const phase = still ? 0.4 : (t * 1.5) % 1;
        const angle = phase < 0.72 ? lerp(30, -28, phase / 0.72) : lerp(-28, 30, (phase - 0.72) / 0.28);
        const jaw = spin(-19 * scale * 0.9, 0, angle);
        const grip = spin(15 * scale * 0.9, 0, angle);
        put('nut', 24 + jaw.x, 4 + jaw.y, angle * 2, scale * 0.9);
        put('wrench', 24, 4, angle, scale * 0.9);
        hands.push({ x: 24 + grip.x, y: 4 + grip.y });
        const tick = Math.floor(t * 1.5);
        if (!still && tick !== this.wrenchTick && life > 0.4) {
          this.wrenchTick = tick;
          this.host.spawn({ ...FREE, kind: 'spark', born: now + 480, life: 320, x: body.x + 24 + jaw.x, y: body.y + 4 + jaw.y, scale0: 0.9, scale1: 1.7, spin: 200 });
        }
        break;
      }
      case 'globe': {
        // Held up high, with a paper plane circling it.
        const gx = 26;
        const gy = -8 + 1.4 * osc(t, 1.8);
        const loop = still ? 0.6 : t * 2.6;
        const behind = Math.sin(loop) < 0;
        const plane = { x: gx + Math.cos(loop) * 19 * scale, y: gy + Math.sin(loop) * 6.5 * scale - 2 };
        const heading = (Math.atan2(Math.cos(loop) * 6.5, -Math.sin(loop) * 19) * 180) / Math.PI;
        if (behind) put('plane', plane.x, plane.y, heading, scale * 0.8);
        put('globe', gx, gy, 10 * osc(t, 3), scale * 0.85);
        if (!behind) put('plane', plane.x, plane.y, heading, scale * 0.8);
        hands.push({ x: gx, y: gy + 13 * scale });
        break;
      }
      case 'broom': {
        // Sweeping side to side, kicking up dust at the end of each stroke.
        const swing = still ? 0.4 : osc(t, 0.7);
        const angle = 24 * swing;
        const top = spin(0, -14 * scale, angle);
        const mid = spin(0, -3 * scale, angle);
        put('broom', 14, 6, angle, scale * 0.82);
        hands.push({ x: 14 + top.x, y: 6 + top.y }, { x: 14 + mid.x, y: 6 + mid.y });
        const tick = Math.floor(t / 0.35);
        if (!still && tick !== this.sweepTick) {
          this.sweepTick = tick;
          const end = spin(0, 20 * scale, angle);
          this.host.spawn({ ...FREE, kind: 'puff', born: now, life: 620, x: body.x + 14 + end.x, y: body.y + 24, vx: -swing * 22, vy: -9, scale0: 0.8, scale1: 1.6 });
        }
        break;
      }
      case 'plug': {
        // Unplugged, with the odd spark jumping off the prongs.
        const angle = 12 * osc(t, 2.2);
        put('plug', 25, 2, angle, scale * 0.85);
        hands.push({ x: 25, y: 4 });
        if (!still && now >= this.nextZapAt) {
          this.nextZapAt = now + 900 + this.host.random() * 900;
          this.host.spawn({ ...FREE, kind: 'bolt', born: now, life: 180, x: body.x + 25, y: body.y - 12, scale0: 0.8, scale1: 1.1, rot0: this.host.random() * 360 });
        }
        break;
      }
      default:
        put(kind as SpriteKind, 26, 4, 0);
        hands.push({ x: 22, y: 9 });
    }
  }

  /** Which prop goes with the work in hand: the one the call named, then the one for its kind. */
  private propFor(view: AvatarView, config: AvatarConfig): string | null {
    const known = (name: string | null | undefined): string | null =>
      name && (name === 'none' || isBuiltInProp(name) || customProp(config, name)) ? name : null;
    const kind = view.toolKind;
    const name = known(view.toolProp) ?? (kind ? (known(config.look.kindProps[kind]) ?? TOOL_PROPS[kind]) : null);
    return name === 'none' ? null : name;
  }

  /** A prop the host drew: placed by its hold, moved by its motion. */
  private holdCustom(
    def: PropDef,
    scale: number,
    ctx: FlairContext,
    body: BodyState,
    held: SpriteFrame[],
    hands: Reach[],
  ): void {
    const { view, now, still } = ctx;
    const t = still ? 0 : this.propClock;
    const life = still ? 0 : 0.3 + 0.7 * view.energy;
    const fit = fitProp(def);
    const hold = def.hold ?? 'side';
    const anchor = HOLD_AT[hold];
    let x = anchor.x + (def.offset?.x ?? 0);
    let y = anchor.y + (def.offset?.y ?? 0);
    let rot = 0;
    let grow = 1;
    let beat = 0;
    switch (def.motion ?? 'bob') {
      case 'bob':
        y += still ? 0 : 1.5 * osc(t, 1.8);
        rot = still ? 0 : 4 * osc(t, 2.6);
        beat = Math.floor(t / 0.9);
        break;
      case 'shake':
        x += 1.7 * osc(t, 0.13) * life;
        y += 1.2 * osc(t, 0.11) * life;
        rot = 6 * osc(t, 0.17) * life;
        beat = Math.floor(t / 0.4);
        break;
      case 'swing':
        rot = still ? 9 : 24 * osc(t, 0.7);
        beat = Math.floor(t / 0.35);
        break;
      case 'ratchet': {
        // Wind back slowly, then heave: the beat lands at the end of the heave.
        const phase = still ? 0.4 : (t * 1.5) % 1;
        rot = phase < 0.72 ? lerp(26, -26, phase / 0.72) : lerp(-26, 26, (phase - 0.72) / 0.28);
        beat = Math.floor(t * 1.5);
        break;
      }
      case 'spin':
        rot = still ? 0 : (t * 150) % 360;
        beat = Math.floor(t / 0.6);
        break;
      case 'pump': {
        const up = still ? 0 : Math.max(0, osc(t, 0.5));
        y -= 5 * up;
        grow = 1 + 0.06 * up;
        beat = Math.floor(t / 0.5);
        break;
      }
      case 'still':
        beat = Math.floor(t / 0.9);
        break;
    }

    // Hand-drawn animation: flip through the drawings.
    const count = 1 + (def.frames?.length ?? 0);
    const index = still || count === 1 ? 0 : Math.floor((t * 1_000) / Math.max(40, def.frameMs ?? 240)) % count;
    const shapes = (index === 0 ? def.shapes : def.frames?.[index - 1]) ?? def.shapes;
    const size = scale * fit.k * grow;
    held.push({ kind: 'custom', shapes, ox: fit.ox, oy: fit.oy, x: body.x + x, y: body.y + y, scale: size, rot, opacity: 1 });

    // A point in the drawing, as a place beside the body.
    const angle = (rot * Math.PI) / 180;
    const place = (point: PropPoint): PropPoint => {
      const lx = (point.x - fit.ox) * size;
      const ly = (point.y - fit.oy) * size;
      return { x: x + lx * Math.cos(angle) - ly * Math.sin(angle), y: y + lx * Math.sin(angle) + ly * Math.cos(angle) };
    };
    const width = fit.right - fit.left;
    const grips: readonly PropPoint[] =
      def.grip && def.grip.length > 0
        ? def.grip
        : hold === 'front'
          ? [{ x: fit.left, y: fit.oy }, { x: fit.right, y: fit.oy }]
          : hold === 'overhead'
            ? [{ x: fit.left + width * 0.2, y: fit.bottom }, { x: fit.right - width * 0.2, y: fit.bottom }]
            : [{ x: fit.ox, y: fit.bottom }];
    for (const grip of grips.slice(0, 2)) hands.push(place(grip));

    this.propLook = def.watch === false ? null : { x: clamp(x / 30, -1, 1), y: clamp(y / 24, -0.9, 0.9) };

    const emit = emitKind(def);
    if (emit && !still) {
      const tick = emit.everyMs ? Math.floor(now / Math.max(60, emit.everyMs)) : beat;
      if (tick !== this.customTick) {
        this.customTick = tick;
        // Only while something is really happening.
        if (life > 0.35) {
          const from = place(emit.at ?? { x: fit.ox, y: fit.top });
          this.host.spawn({
            ...FREE,
            kind: emit.kind,
            born: now,
            life: 640,
            x: body.x + from.x,
            y: body.y + from.y,
            vx: (this.host.random() - 0.5) * 26,
            vy: -17,
            scale0: 0.8,
            scale1: 1.5,
            spin: emit.kind === 'spark' || emit.kind === 'glint' ? 200 : 0,
          });
        }
      }
    }
  }

  private onReaction(view: AvatarView, now: number, config: AvatarConfig): void {
    const { emotes } = config.behavior;
    switch (view.reaction) {
      case 'celebrate': {
        this.partyUntil = now + 5_600;
        this.bandageUntil = -Infinity;
        const go = now + CELEBRATE.crouch;
        // The leap is the impact frame.
        this.flashAt = go;
        this.flashStrength = 0.8;
        this.host.ripple(go, 28, 74, 0.9, 700);
        this.host.ripple(go + 150, 28, 96, 0.55, 900);
        if (emotes.confetti) {
          this.confetti(go + 30, 30);
          this.streamers(go + 60, 7);
          this.firework(go + 230, -36, -34);
          this.firework(go + 470, 38, -42);
          this.firework(go + 720, 0, -62);
        }
        if (emotes.sfx) this.letter('やったー', go + 60, -32, -50, 1_700, 1.45, 'spark', -12, 0, -6);
        break;
      }
      case 'done':
        this.bandageUntil = -Infinity;
        if (emotes.confetti) this.confetti(now, 8);
        break;
      case 'failed':
        this.bandageUntil = now + 22_000;
        if (emotes.manga) {
          // Its spirit leaves its body.
          this.host.spawn({ ...FREE, kind: 'soul', born: now + 450, life: 2_300, x: 2, y: -30, vx: 3, vy: -13, wobble: 4, wobbleRate: 4, scale0: 1, scale1: 1.7 });
        }
        if (emotes.sfx) this.letter('ガーン', now + 60, 30, -40, 1_500, 1.35, 'drop', 10);
        break;
      case 'tool_failed':
        this.failTimes = this.failTimes.filter((at) => now - at < 25_000);
        this.failTimes.push(now);
        if (this.failTimes.length >= 2 && emotes.manga) {
          // Twice in a row: now it is annoyed.
          this.pop('anger', now, -20, -24, 1_400, 1.3, 1.9);
          this.pop('puff', now + 120, 22, -26, 1_100, 1, 1.9, 4, -12);
          if (emotes.sfx) this.letter('イラッ', now, -34, -40, 1_000, 0.95, 'error', -10);
        }
        break;
      case 'poke':
        if (emotes.manga) this.pop('shock', now, 0, -36, 420, 1.1, 1.8);
        if (emotes.sfx) this.letter('ぷに', now, -view.pokeDir * 26 - 6, -30, 650, 0.9, 'love', -view.pokeDir * 10);
        break;
      case 'wake':
        if (emotes.manga) this.pop('shock', now, 0, -36, 420, 1.1, 1.8);
        if (emotes.sfx) this.letter('ハッ', now, 26, -38, 700, 1, 'paper', 8);
        break;
      case 'dizzy':
        if (emotes.sfx) this.letter('ぐるぐる', now, 30, -40, 1_400, 0.9, 'paper', 8);
        break;
      case 'pet':
        this.petTimes = this.petTimes.filter((at) => now - at < 4_000);
        this.petTimes.push(now);
        break;
      case 'express':
        if (view.emotion) this.feelingEffects(view.emotion, now, config);
        break;
      default:
        break;
    }
  }

  /** The marks and lettering that go with a feeling. */
  private feelingEffects(emotion: EmotionId, now: number, config: AvatarConfig): void {
    const added = addedFeeling(emotion);
    if (added) {
      added.begin?.(this.feelingKit(now, config));
      return;
    }
    const { manga, sfx, love, sweat } = config.behavior.emotes;
    const say = (text: string, x: number, y: number, tone: Paint, rot: number, scale = 1.05, delay = 60) => {
      if (sfx) this.letter(text, now + delay, x, y, 1_300, scale, tone, rot);
    };
    const twinkle = (count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = this.host.random() * Math.PI * 2;
        const reach = 32 + this.host.random() * 18;
        this.host.spawn({
          ...FREE,
          kind: i % 2 === 0 ? 'glint' : 'spark',
          born: now + i * 130,
          life: 520,
          x: Math.cos(angle) * reach,
          y: Math.sin(angle) * reach - 8,
          scale0: 0.6,
          scale1: 1.6,
          spin: 160,
        });
      }
    };
    const drops = (count: number) => {
      if (!sweat) return;
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        this.host.spawn({ ...FREE, kind: 'drop', born: now + i * 260, life: 900, x: side * 21, y: -14, vx: side * 3, vy: 6, gravity: 26, scale0: 1.1, scale1: 1.3, rot0: side * 14 });
      }
    };

    switch (emotion) {
      case 'joy':
        twinkle(6);
        say('わーい', -30, -42, 'spark', -10);
        break;
      case 'laugh':
        say('あはは', 30, -40, 'spark', 10);
        break;
      case 'love':
        if (love) {
          for (let i = 0; i < 6; i++) {
            this.host.spawn({
              ...FREE,
              kind: 'heart',
              born: now + i * 240,
              life: 1_400,
              x: (this.host.random() * 2 - 1) * 26,
              y: -22,
              vx: (this.host.random() * 2 - 1) * 5,
              vy: -17,
              wobble: 3,
              wobbleRate: 5,
              scale0: 0.9,
              scale1: 1.6,
              rot0: (this.host.random() * 2 - 1) * 14,
            });
          }
        }
        say('ドキドキ', -32, -38, 'love', -10);
        break;
      case 'proud':
        this.host.spawn({ ...FREE, kind: 'glint', born: now + 200, life: 700, x: 24, y: -24, scale0: 1.4, scale1: 3, spin: 120 });
        say('フフン', -30, -40, 'paper', -10);
        break;
      case 'determined':
        this.flashAt = now;
        this.flashStrength = 0.45;
        say('よし', 30, -42, 'attention', 10, 1.3);
        break;
      case 'greet':
        say('やあ', -30, -42, 'paper', -10, 1.2);
        break;
      case 'yes':
        say('うん', 30, -40, 'paper', 8);
        break;
      case 'no':
        say('ブンブン', 30, -40, 'paper', 8, 0.9);
        break;
      case 'shock':
        if (manga) this.pop('shock', now, 0, -38, 520, 1.4, 2.2);
        say('えっ', 30, -44, 'paper', 10, 1.4);
        break;
      case 'confused':
        if (manga) {
          this.pop('question', now, -24, -36, 1_700, 0.5, 0.62, -2, -4);
          this.pop('question', now + 320, 26, -42, 1_500, 0.4, 0.5, 2, -4);
        }
        break;
      case 'nervous':
        drops(4);
        say('あせあせ', -32, -40, 'drop', -10, 0.9);
        break;
      case 'embarrassed':
        drops(1);
        say('てへ', -30, -40, 'love', -10);
        break;
      case 'sad':
        say('しゅん', 30, -38, 'drop', 10);
        break;
      case 'cry':
        say('うわーん', 30, -42, 'drop', 10, 1.2);
        break;
      case 'angry':
        if (manga) {
          this.pop('anger', now, -20, -24, 1_800, 1.4, 2);
          this.pop('puff', now + 100, 24, -26, 1_200, 1, 2, 5, -12);
          this.pop('puff', now + 380, -26, -22, 1_200, 0.9, 1.8, -5, -12);
        }
        say('ムカッ', 30, -44, 'error', 10, 1.25);
        break;
      case 'sleepy':
        say('ふわぁ', 30, -40, 'paper', 8, 1.05, 500);
        if (manga) {
          // A tear squeezed out by the yawn, then the first z's drifting up.
          this.pop('drop', now + 900, 17, -4, 800, 0.7, 0.85, 2, 6);
          for (let i = 0; i < 2; i++) {
            this.host.spawn({ ...FREE, kind: 'z', born: now + 1_250 + i * 380, life: 1_100, x: 18 + i * 5, y: -24 - i * 4, vx: 7, vy: -12, wobble: 2, wobbleRate: 4, scale0: 0.6 + i * 0.2, scale1: 1.1 + i * 0.3, rot0: -10 });
          }
        }
        break;
      case 'relieved':
        if (manga) {
          // The breath it was holding, let out and drifting off.
          this.host.spawn({ ...FREE, kind: 'reliefSigh', born: now + 380, life: 1_400, x: 12, y: 12, vx: 20, vy: -7, wobble: 2, wobbleRate: 4, scale0: 0.9, scale1: 1.9 });
        }
        if (sweat) {
          // Flicked off the brow by the wiping hand.
          this.host.spawn({ ...FREE, kind: 'drop', born: now + 760, life: 700, x: -20, y: -18, vx: -34, vy: -26, gravity: 140, scale0: 1, scale1: 0.9, rot0: -30, spin: -120 });
        }
        say('ほっ', 30, -40, 'paper', 8, 1.25, 380);
        break;
      case 'smug':
        // A sly glint off the eye as it slides round at you.
        if (manga) this.host.spawn({ ...FREE, kind: 'glint', born: now + 380, life: 520, x: 15, y: -8, scale0: 0.7, scale1: 1.9, spin: 220 });
        say('ドヤッ', -32, -40, 'spark', -10, 1.15, 300);
        break;
      case 'curious':
        say('ジーッ', -34, -36, 'paper', -8, 1, 420);
        break;
      case 'bored':
        // A long sigh.
        if (manga) this.host.spawn({ ...FREE, kind: 'puff', born: now + 260, life: 1_000, x: 9, y: 12, vx: 12, vy: 2, scale0: 0.5, scale1: 1.3 });
        say('ひまー', -32, -40, 'paper', -6, 0.95, 500);
        break;
      case 'awe':
        if (manga) {
          // Motes of light drifting up all round it.
          for (let i = 0; i < 7; i++) {
            this.host.spawn({
              ...FREE,
              kind: i % 3 === 0 ? 'spark' : 'glint',
              born: now + 150 + i * 190,
              life: 1_300,
              x: (i % 2 === 0 ? -1 : 1) * (22 + this.host.random() * 20),
              y: 8 - this.host.random() * 26,
              vy: -14,
              wobble: 2.5,
              wobbleRate: 3,
              scale0: 0.5,
              scale1: 1.1,
              spin: 60,
            });
          }
        }
        say('わぁ', 32, -44, 'spark', 10, 1.2, 300);
        break;
      case 'disgust':
        if (manga) {
          for (let i = 0; i < 2; i++) {
            this.host.spawn({ ...FREE, kind: 'stinkWisp', born: now + i * 380, life: 1_300, x: 40 + i * 6, y: 14, vy: -12, wobble: 2, wobbleRate: 5, scale0: 0.9, scale1: 1.3 });
          }
        }
        say('うえっ', -34, -40, 'leaf', -10, 1.2, 200);
        break;
      case 'mischief':
        // The horns catch the light as the grin spreads.
        if (manga) this.host.spawn({ ...FREE, kind: 'glint', born: now + 780, life: 480, x: 20, y: -32, scale0: 0.6, scale1: 1.6, spin: 200 });
        say('ニシシ', 32, -42, 'error', 8, 1.05, 640);
        break;
      case 'grateful':
        if (manga) {
          // Little flowers popping open around the bow.
          for (let i = 0; i < 6; i++) {
            const angle = ((-160 + i * 28 + (this.host.random() * 2 - 1) * 8) * Math.PI) / 180;
            const reach = 34 + this.host.random() * 10;
            this.host.spawn({
              ...FREE,
              kind: 'thanksFlower',
              born: now + 420 + i * 110,
              life: 1_300,
              x: Math.cos(angle) * reach,
              y: Math.sin(angle) * reach - 4,
              vy: -5,
              wobble: 1.5,
              wobbleRate: 4,
              scale0: 0.9,
              scale1: 1.5,
              rot0: this.host.random() * 70,
              spin: 40,
            });
          }
        }
        say('ペコリ', 34, -40, 'love', 8, 1.05, 480);
        break;
      case 'excited':
        if (manga) {
          // Sparks bouncing up off the ledge around its feet.
          for (let i = 0; i < 8; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            this.host.spawn({
              ...FREE,
              kind: 'spark',
              born: now + 200 + i * 150,
              life: 820,
              x: side * (14 + this.host.random() * 16),
              y: 20,
              vx: side * (10 + this.host.random() * 14),
              vy: -78 - this.host.random() * 20,
              gravity: 190,
              scale0: 0.8,
              scale1: 0.5,
              spin: side * 300,
            });
          }
        }
        say('ワクワク', -34, -42, 'spark', -10, 1.05, 200);
        break;
      case 'scared':
        drops(2);
        say('ガクガク', 32, -40, 'drop', 8, 1, 160);
        break;
      case 'sulk':
        // The huff, blown out of the side of its mouth as it turns away.
        if (manga) this.pop('puff', now + 380, -20, 9, 800, 0.8, 1.5, -18, -2);
        say('ぷいっ', -34, -40, 'paper', -10, 1.15, 330);
        break;
      case 'shy':
        if (love) this.host.spawn({ ...FREE, kind: 'heart', born: now + 1_000, life: 1_000, x: 20, y: -26, vy: -10, wobble: 2, wobbleRate: 5, scale0: 0.6, scale1: 1 });
        say('もじもじ', 32, -40, 'love', 8, 0.95, 200);
        break;
      case 'exhausted':
        if (manga) {
          // Its soul slips out of the top of its head and wanders off.
          this.host.spawn({ ...FREE, kind: 'soul', born: now + 620, life: 2_000, x: 3, y: -22, vx: 4, vy: -11, wobble: 4, wobbleRate: 3, scale0: 1, scale1: 1.8 });
        }
        say('ぐったり', 32, -36, 'paper', 8, 1, 450);
        break;
      case 'panic':
        if (sweat) {
          // A storm of sweat flying off in every direction.
          for (let i = 0; i < 12; i++) {
            const angle = ((-170 + ((i * 7) % 12) * 15 + this.host.random() * 10) * Math.PI) / 180;
            const speed = 46 + this.host.random() * 26;
            this.host.spawn({
              ...FREE,
              kind: 'drop',
              born: now + 120 + i * 110,
              life: 700,
              x: Math.cos(angle) * 22,
              y: Math.sin(angle) * 20 - 6,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              gravity: 110,
              scale0: 1,
              scale1: 0.9,
              rot0: (angle * 180) / Math.PI + 90,
            });
          }
        }
        say('あわわ', -34, -42, 'drop', -10, 1.15, 140);
        break;
    }
  }

  /** What a feeling a pack added may do as it begins: let particles go and letter a sound. */
  private feelingKit(now: number, config: AvatarConfig): FeelingKit {
    const emotes = config.behavior.emotes;
    return {
      now,
      emotes,
      spawn: (particle) => this.host.spawn({ ...FREE, born: now, ...particle }),
      letter: (text, x, y, rot) => {
        if (emotes.sfx) this.letter(text, now + 60, x, y, 1_300, 1.05, 'paper', rot);
      },
      random: () => this.host.random(),
    };
  }

  /** The marks that stay with one of the later feelings while it plays, redrawn every frame. */
  private feelingMarks(
    feeling: EmotionId,
    at: number,
    q: number,
    still: boolean,
    body: BodyState,
    emotes: SpriteFrame[],
    backdrop: SpriteFrame[],
    worn: SpriteFrame[],
  ): void {
    const fade = still ? 1 : smoothstep(0, 200, at) * (1 - smoothstep(0.8, 1, q));
    if (fade <= 0.01) return;
    // Hand-inked loops flick between two drawings.
    const flick = still ? false : Math.floor(at / 90) % 2 === 0;
    const rad = (body.rot * Math.PI) / 180;
    switch (feeling) {
      case 'smug': {
        const on = (still ? 1 : smoothstep(300, 440, at)) * fade;
        emotes.push({ kind: 'smugLines', x: body.x - 31, y: body.y - 8, scale: 1.1, sx: -1, rot: body.rot - 6, opacity: on });
        break;
      }
      case 'curious': {
        // A sprout that grows out of the top of its head and curls into a question.
        const grow = still ? 1 : easeOutBack(clamp((at - 280) / 380, 0, 1));
        if (grow <= 0.01) break;
        const sway = still ? 0 : 9 * Math.sin(at / 260);
        worn.push({
          kind: 'curiousSprout',
          x: Math.sin(rad) * 24.6,
          y: -Math.cos(rad) * 24.6,
          scale: 1.25 * grow,
          rot: body.rot + sway,
          opacity: fade,
        });
        break;
      }
      case 'bored': {
        const roll = still ? 0.62 : tumbleAt(at);
        if (roll < 0) break;
        const hop = Math.abs(Math.sin(roll * Math.PI * 3.2));
        const ends = smoothstep(0, 0.08, roll) * (1 - smoothstep(0.92, 1, roll));
        emotes.push({ kind: 'tumbleweed', x: 62 - 124 * roll, y: 20 - 6 * hop, scale: 1.25, rot: -roll * 760, opacity: ends * fade });
        break;
      }
      case 'awe': {
        const shine = still ? 1 : 0.85 + 0.15 * Math.sin(at / 300);
        backdrop.push({ kind: 'aweBeams', x: body.x * 0.4, y: 0, scale: 1, rot: 0, opacity: smoothstep(0, 600, still ? 600 : at) * shine * fade });
        break;
      }
      case 'disgust': {
        const drain = still ? 1 : smoothstep(200, 450, at);
        worn.push({ kind: 'queasyLines', x: 0, y: 0, scale: 1, rot: body.rot, opacity: drain * fade });
        break;
      }
      case 'mischief': {
        // Imp's horns pop up out of its head with the grin.
        const grow = still ? 1 : easeOutBack(clamp((at - 640) / 300, 0, 1));
        if (grow <= 0.01) break;
        worn.push({ kind: 'impHorns', x: 0, y: -8 * (1 - grow), scale: 1, rot: body.rot, opacity: clamp(grow * 2, 0, 1) * fade });
        break;
      }
      case 'excited': {
        const on = (still ? 1 : smoothstep(200, 320, at)) * fade;
        for (const side of SIDES) {
          emotes.push({ kind: 'fizzZig', x: body.x + side * (flick ? 35 : 33), y: body.y - 14, scale: 1.1, sx: flick ? 1 : -1, rot: side * 18, opacity: on });
          emotes.push({ kind: 'fizzZig', x: body.x + side * (flick ? 31 : 34), y: body.y + 6, scale: 0.85, sx: flick ? -1 : 1, rot: side * 30, opacity: on });
        }
        break;
      }
      case 'scared': {
        const cower = (still ? 1 : smoothstep(140, 360, at)) * fade;
        worn.push({ kind: 'chillLines', x: 0, y: 0, scale: 1, rot: body.rot, opacity: cower });
        for (const side of SIDES) {
          emotes.push({ kind: 'shiverLines', x: body.x + side * (flick ? 34 : 33), y: body.y + 2, scale: 1, sx: side, rot: 0, opacity: cower });
        }
        break;
      }
      case 'sulk': {
        // Its own small rain cloud, drizzling on it.
        const grow = still ? 1 : easeOutBack(clamp((at - 380) / 360, 0, 1));
        if (grow <= 0.01) break;
        const kind = still || Math.floor(at / 160) % 2 === 0 ? 'sulkCloudA' : 'sulkCloudB';
        const bob = still ? 0 : 1.2 * Math.sin(at / 400);
        emotes.push({ kind, x: body.x - 3, y: body.y - 44 + bob, scale: 1.35 * grow, rot: 0, opacity: clamp(grow * 2, 0, 1) * fade });
        break;
      }
      case 'shy':
        worn.push({ kind: 'shyLines', x: body.eyeShiftX * 0.7, y: body.eyeShiftY * 0.5, scale: 1, rot: body.rot, opacity: fade });
        break;
      case 'panic': {
        // Speed lines trailing whichever way it is flapping.
        if (still) break;
        const side = Math.sin(at / 85) >= 0 ? 1 : -1;
        emotes.push({ kind: 'panicLines', x: body.x - side * (flick ? 30 : 32), y: body.y - 2, scale: 1.1, sx: -side, rot: 0, opacity: smoothstep(120, 220, at) * fade });
        break;
      }
      default:
        break;
    }
  }

  /** Cross-fade a slot from one sprite to another: shrink out, swap, grow in. */
  private swap<T extends string>(slot: Slot<T>, scale: Spring, want: T | null, step: (spring: Spring) => number): number {
    slot.target = want;
    if (slot.shown !== slot.target) {
      scale.target = 0;
      if (scale.value < 0.06) slot.shown = slot.target;
    }
    if (slot.shown === slot.target) scale.target = slot.shown ? 1 : 0;
    return clamp(step(scale), 0, 1.25);
  }

  /** A sprite that pops up in place, grows a little and fades. */
  private pop(
    kind: SpriteKind,
    now: number,
    x: number,
    y: number,
    life: number,
    scale0: number,
    scale1: number,
    vx = 0,
    vy = 0,
  ): void {
    this.host.spawn({ ...FREE, kind, born: now, life, x, y, vx, vy, scale0, scale1 });
  }

  /** A lettered sound effect: slams in tilted, drifts, fades. */
  private letter(
    text: string,
    now: number,
    x: number,
    y: number,
    life: number,
    scale: number,
    tone: Paint,
    rot: number,
    vx = 0,
    vy = -5,
  ): void {
    this.host.spawn({
      ...FREE,
      kind: 'sfx',
      text,
      tone,
      born: now,
      life,
      x,
      y,
      vx,
      vy,
      scale0: scale,
      scale1: scale * 1.12,
      rot0: rot,
    });
  }

  private confetti(now: number, count: number): void {
    const kinds: SpriteKind[] = ['confettiA', 'confettiB', 'confettiC', 'confettiD'];
    for (let i = 0; i < count; i++) {
      const angle = ((-165 + (150 * (i + 0.5)) / count + (this.host.random() * 2 - 1) * 12) * Math.PI) / 180;
      const speed = 44 + this.host.random() * 58;
      this.host.spawn({
        ...FREE,
        kind: kinds[i % kinds.length] ?? 'confettiA',
        born: now + i * 9,
        life: 1_500 + this.host.random() * 900,
        x: Math.cos(angle) * 16,
        y: Math.sin(angle) * 16 - 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 26,
        gravity: 82,
        wobble: 3,
        wobbleRate: 8 + this.host.random() * 6,
        scale0: 1 + this.host.random() * 0.8,
        scale1: 0.8,
        rot0: this.host.random() * 180,
        spin: (this.host.random() * 2 - 1) * 560,
      });
    }
  }

  private streamers(now: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = ((-150 + (120 * (i + 0.5)) / count) * Math.PI) / 180;
      const speed = 50 + this.host.random() * 36;
      this.host.spawn({
        ...FREE,
        kind: i % 2 === 0 ? 'streamerA' : 'streamerB',
        born: now + i * 30,
        life: 1_900 + this.host.random() * 600,
        x: Math.cos(angle) * 14,
        y: Math.sin(angle) * 14 - 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        gravity: 60,
        wobble: 4,
        wobbleRate: 5,
        scale0: 1.2,
        scale1: 1.5,
        rot0: this.host.random() * 180,
        spin: (this.host.random() * 2 - 1) * 180,
      });
    }
  }

  /** A burst of sparks from one point in the air. */
  private firework(now: number, x: number, y: number): void {
    this.host.spawn({ ...FREE, kind: 'glint', born: now, life: 260, x, y, scale0: 1.2, scale1: 3.4, spin: 240 });
    const count = 10;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      this.host.spawn({
        ...FREE,
        kind: 'spark',
        born: now + 40,
        life: 640,
        x,
        y,
        vx: Math.cos(angle) * 52,
        vy: Math.sin(angle) * 52,
        gravity: 30,
        scale0: 0.9,
        scale1: 0.25,
        spin: 300,
      });
    }
  }
}

// ── helpers ───────────────────────────────────────────────────────────────

/** A particle with nothing set, to spread into the ones that need little. */
/** A prop of the host's own, by name; never something inherited from Object. */
function customProp(config: AvatarConfig, name: string): PropDef | undefined {
  return Object.hasOwn(config.customProps, name) ? config.customProps[name] : undefined;
}

const FREE = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  gravity: 0,
  wobble: 0,
  wobbleRate: 0,
  scale0: 1,
  scale1: 1,
  rot0: 0,
  spin: 0,
};

const n2 = (value: number): string => (Math.round(value * 100) / 100).toString();

/**
 * One moment of a feeling a pack added, for its `pose`, `mouth` and `hands`.
 * One object, filled in again each call, since these run every frame.
 */
const MOMENT: FeelingMoment = { e: 0, q: 0, k: 0, still: false, now: 0 };
function feelingMoment(e: number, q: number, still: boolean, now: number): FeelingMoment {
  MOMENT.e = still ? STILL_AT_MS : e;
  MOMENT.q = still ? 0.5 : q;
  MOMENT.k = still ? 1 : feelingEnvelope(e, q);
  MOMENT.still = still;
  MOMENT.now = now;
  return MOMENT;
}

const SHUT = [0, 0] as const;

/** How the mouth is held for each feeling: how far open, and how much of a grin. */
function feelingMouth(
  emotion: EmotionId,
  now: number,
  e: number,
  q: number,
): readonly [number, number] | readonly [number, number, number] {
  const added = addedFeeling(emotion);
  if (added) {
    // A mouth it cannot draw (missing, or not numbers) stays shut.
    const mouth = added.mouth?.(feelingMoment(e, q, false, now));
    return mouth && mouth.length >= 2 && mouth.every(Number.isFinite) ? mouth : SHUT;
  }
  switch (emotion) {
    case 'relieved':
      // Blowing the breath out, then a small easy smile.
      return e < 1_050 ? [0.15 + 0.4 * smoothstep(300, 450, e), 0] : [0.22, 0.9];
    case 'smug':
      // A one-sided smirk.
      return [0.34, 0.8, 1];
    case 'curious':
      return [0.2, 0];
    case 'bored':
      return [0.1, 0.25];
    case 'awe':
      return [0.55 + 0.05 * Math.sin(now / 300), 0];
    case 'disgust':
      // Curled down on one side.
      return [0.3, 0.55, -0.7];
    case 'mischief':
      // A sly half-smile, then the snicker breaks out of one side of it.
      return e < 620 ? [0.12, 0.7, 1] : [0.55 + 0.1 * Math.sin(now / 75), 1, 0.55];
    case 'grateful':
      return [0.28, 1];
    case 'excited':
      return [0.75 + 0.15 * Math.sin(now / 50), 0.9];
    case 'scared':
      return [0.32 + 0.08 * Math.sin(now / 28), 0];
    case 'sulk':
      return [0.16, 0];
    case 'shy':
      return [0.12, 0.6];
    case 'exhausted':
      return [0.2 + 0.25 * smoothstep(300, 900, e), 0];
    case 'panic':
      return [0.85 + 0.15 * Math.sin(now / 40), 0.15];
    case 'joy':
    case 'greet':
      return [0.7, 1];
    case 'laugh':
      return [0.75 + 0.2 * Math.sin(now / 55), 1];
    case 'love':
      return [0.35, 0.9];
    case 'proud':
      return [0.3, 1];
    case 'shock':
      return [0.9, 0];
    case 'cry':
      return [0.55 + 0.15 * Math.sin(now / 60), 0.2];
    case 'nervous':
      return [0.22 + 0.1 * Math.sin(now / 45), 0.5];
    case 'sleepy':
      return [bump(e, 850, 480), 0];
    case 'angry':
      return [0.3, 0.7];
    default:
      return [0, 0];
  }
}

/** With motion reduced, the later feelings are held at this moment of their act. */
const STILL_AT_MS = 900;
const SIDES = [-1, 1] as const;
/** Bored: when the tumbleweed sets off across the ledge, and how long it takes. */
const TUMBLE_FROM_MS = 380;
const TUMBLE_MS = 1_250;

/** In quickly, held, and out over the last part of the act. */
function feelingEnvelope(e: number, q: number): number {
  return smoothstep(0, 200, e) * (1 - smoothstep(0.82, 1, q));
}

/** A smooth rise and fall, 0 to 1 to 0, peaking at `at` and `half` ms wide on each side. */
function bump(e: number, at: number, half: number): number {
  const x = (e - at) / half;
  return x <= -1 || x >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * x);
}

/** How far across the tumbleweed has rolled, 0..1, or -1 when it is not out. */
function tumbleAt(e: number): number {
  const k = (e - TUMBLE_FROM_MS) / TUMBLE_MS;
  return k < 0 || k > 1 ? -1 : k;
}

/**
 * The face and body of the later feelings. `at` is milliseconds into the act
 * and `k` how fully it is being played. Each has an anticipation, a beat and a
 * settle; the switch is ordered as `EMOTIONS` is.
 */
function actOut(p: Targets, emotion: EmotionId, at: number, k: number, still: boolean): void {
  if (k <= 0) return;
  switch (emotion) {
    case 'relieved': {
      // A breath in, then all of it out: the body sags and the eyes fall shut,
      // brows still worried, because that was close.
      const inhale = bump(at, 200, 220);
      const out = smoothstep(320, 760, at);
      p.stretch += (0.08 * inhale - 0.12 * out) * k;
      p.pear += 0.34 * out * k;
      p.y += (-2.6 * inhale + 2.4 * out) * k;
      blend(p, wide, inhale * k);
      blend(p, happy, out * k);
      p.slant = lerp(p.slant, 16, k);
      p.gazeY = lerp(p.gazeY, -0.3 * inhale, k);
      p.rot += (still ? 2 : 3 * Math.sin(at / 520)) * out * k;
      p.blush = Math.max(p.blush, 0.3 * out * k);
      break;
    }
    case 'smug': {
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
      break;
    }
    case 'curious': {
      // Perks up, then leans right in with its head on one side and one eye
      // gone big; a moment later the head tips the other way. Hm? Hm?
      const perk = bump(at, 140, 160);
      const lean = smoothstep(240, 520, at);
      const other = smoothstep(1_050, 1_250, at);
      p.stretch += (0.08 * perk + 0.05 * lean) * k;
      p.y -= (2.4 * perk + (still ? 0 : 0.8 * Math.abs(Math.sin(at / 95))) * lean) * k;
      p.x += 3.6 * lean * k;
      p.rot += lerp(15, -11, other) * lean * k;
      blend(p, wide, 0.7 * k);
      p.asym = lerp(p.asym, -0.45, lean * k);
      p.magnify = Math.max(p.magnify, 0.4 * lean * k);
      p.gazeX = lerp(p.gazeX, 0.7, lean * k);
      p.gazeY = lerp(p.gazeY, 0.35, lean * k);
      break;
    }
    case 'bored': {
      // A long sigh, then a slump; the eyes follow a tumbleweed across without
      // the head bothering to turn, then drift back to nothing.
      const sigh = bump(at, 220, 240);
      const slump = smoothstep(300, 750, at);
      const roll = tumbleAt(at);
      const watch = roll < 0 ? 0 : bump(roll, 0.5, 0.55);
      p.stretch += (0.06 * sigh - 0.09 * slump) * k;
      p.pear += 0.36 * slump * k;
      p.y += 1.6 * slump * k;
      p.rot += (still ? 4 : 5 * Math.sin(at / 700)) * slump * k;
      p.open = lerp(p.open, 0.8, k);
      p.dash = lerp(p.dash, 0, k);
      p.lid = lerp(p.lid, 0.56, k);
      p.slant = lerp(p.slant, 3, k);
      p.asym = lerp(p.asym, 0, k);
      p.gazeX = lerp(p.gazeX, lerp(-0.55, roll < 0 ? 0 : 1 - 2 * roll, watch), k);
      p.gazeY = lerp(p.gazeY, lerp(-0.3, 0.55, watch), k);
      break;
    }
    case 'awe': {
      // A slow breath in, rising onto its toes, face up into the light.
      const rise = smoothstep(0, 700, at);
      p.stretch += 0.09 * rise * k;
      p.pear -= 0.3 * rise * k;
      p.y -= (3.6 * rise + (still ? 0 : 0.8 * Math.sin(at / 420))) * k;
      blend(p, wide, k);
      p.gazeX = lerp(p.gazeX, 0, k);
      p.gazeY = lerp(p.gazeY, -0.5, rise * k);
      p.blush = Math.max(p.blush, 0.5 * rise * k);
      p.shadeX *= 1 - k;
      p.shadeY = lerp(p.shadeY, -3, k);
      break;
    }
    case 'disgust': {
      // Leans in to see what it is, then recoils hard and shudders.
      const peer = bump(at, 110, 150);
      const recoil = smoothstep(170, 320, at);
      const shudder = still ? 0 : bump(at, 540, 240) * Math.sin(at / 20);
      p.x += (1.6 * peer - 5.4 * recoil + 1.3 * shudder) * k;
      p.rot += (5 * peer - 14 * recoil) * k;
      p.stretch += (0.03 * peer - 0.1 * recoil + 0.03 * shudder) * k;
      p.pear += 0.16 * recoil * k;
      p.open = lerp(p.open, 0.75, recoil * k);
      p.dash = lerp(p.dash, 0, k);
      p.lid = lerp(p.lid, 0.4, recoil * k);
      p.asym = lerp(p.asym, 0.55, recoil * k);
      p.slant = lerp(p.slant, -10, recoil * k);
      p.gazeX = lerp(p.gazeX, 0.8, k);
      p.gazeY = lerp(p.gazeY, 0.45, k);
      p.lit = lerp(p.lit, 0.7, recoil * k);
      break;
    }
    case 'mischief': {
      // Hunches down and checks nobody is looking, left, right, then the grin,
      // snickering into its hands.
      const hunch = smoothstep(0, 240, at);
      const grin = smoothstep(620, 760, at);
      const shifty = still ? 0.25 : at < 380 ? -0.85 : at < 640 ? 0.85 : 0.25;
      p.stretch -= 0.08 * hunch * k;
      p.pear += 0.26 * hunch * k;
      p.y += (1.2 * hunch - (still ? 0 : 1.3 * Math.abs(Math.sin(at / 75))) * grin) * k;
      p.rot += (still ? 0 : 3 * Math.sin(at / 350)) * grin * k;
      p.open = lerp(p.open, 0.85, k);
      p.dash = lerp(p.dash, 0, k);
      p.lid = lerp(p.lid, 0.3 + 0.22 * grin, k);
      p.slant = lerp(p.slant, -16 * grin, k);
      p.asym = lerp(p.asym, 0, k);
      p.gazeX = lerp(p.gazeX, shifty, k);
      p.gazeY = lerp(p.gazeY, 0.1, k);
      break;
    }
    case 'grateful': {
      // Straightens up, then a deep bow and a little one after it, eyes
      // closed in a smile.
      const up = bump(at, 130, 150);
      const bow = bump(at, 640, 360) + 0.45 * bump(at, 1_320, 220);
      p.stretch += (0.06 * up - 0.16 * bow) * k;
      p.pear += 0.3 * bow * k;
      p.y += (-2 * up + 3.6 * bow) * k;
      blend(p, happy, k);
      p.gazeX = lerp(p.gazeX, 0, k);
      p.gazeY = lerp(p.gazeY, 0.95, bow * k);
      p.blush = Math.max(p.blush, 0.7 * k);
      break;
    }
    case 'excited': {
      // A crouch, then it cannot keep still: quick little hops, buzzing all
      // over, eyes wide open.
      const crouch = bump(at, 100, 130);
      const go = smoothstep(170, 250, at);
      const bounce = still ? 0.5 : Math.abs(Math.sin(at / 105));
      p.stretch += (-0.12 * crouch + (0.09 * bounce - 0.03) * go) * k;
      p.pear += (0.3 * crouch - 0.15 * go) * k;
      p.y -= 6 * bounce * go * k;
      p.x += (still ? 0 : 0.7 * Math.sin(at / 28)) * go * k;
      blend(p, wide, k);
      p.open = lerp(p.open, 1.3, k);
      p.gazeX = lerp(p.gazeX, 0, k);
      p.gazeY = lerp(p.gazeY, -0.25, k);
      p.blush = Math.max(p.blush, 0.6 * go * k);
      break;
    }
    case 'scared': {
      // A jolt, then it cowers small, pale and shivering, eyes darting about.
      const jolt = bump(at, 80, 100);
      const cower = smoothstep(140, 360, at);
      p.y += (-3 * jolt + 2.6 * cower) * k;
      p.stretch += (0.08 * jolt - 0.14 * cower) * k;
      p.pear += 0.3 * cower * k;
      p.x += (still ? 0 : 1.1 * Math.sin(at / 15)) * cower * k;
      p.rot -= 5 * cower * k;
      p.open = lerp(p.open, 0.62, k);
      p.w = lerp(p.w, 0.85, k);
      p.dash = lerp(p.dash, 0, k);
      p.arc = lerp(p.arc, 0, k);
      p.pinch = lerp(p.pinch, 0, k);
      p.lid = lerp(p.lid, 0, k);
      p.slant = lerp(p.slant, 22, k);
      p.gazeX = lerp(p.gazeX, still ? 0.4 : 0.55 * Math.sign(Math.sin(at / 230)), cower * k);
      p.gazeY = lerp(p.gazeY, 0.1, k);
      p.lit = lerp(p.lit, 0.6, cower * k);
      break;
    }
    case 'sulk': {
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
      break;
    }
    case 'shy': {
      // Shrinks a little, eyes lowered, swaying; sneaks one peek up at you,
      // then looks away again.
      const shrink = smoothstep(0, 360, at);
      const peek = bump(at, 1_000, 190);
      p.stretch -= 0.05 * shrink * k;
      p.y += 1.2 * shrink * k;
      p.pear += 0.12 * shrink * k;
      p.rot += (still ? 3 : 4 * Math.sin(at / 480)) * shrink * k;
      p.blush = Math.max(p.blush, k);
      p.open = lerp(p.open, 0.8, k);
      p.dash = lerp(p.dash, 0, k);
      p.slant = lerp(p.slant, 12, k);
      p.lid = lerp(p.lid, 0.34 - 0.26 * peek, k);
      p.asym = lerp(p.asym, 0, k);
      p.gazeX = lerp(p.gazeX, -0.25 + 0.3 * peek, k);
      p.gazeY = lerp(p.gazeY, 0.75 - 0.9 * peek, k);
      break;
    }
    case 'exhausted': {
      // One last wobble, then it melts into a puddle.
      const sway = bump(at, 150, 190);
      const melt = smoothstep(240, 900, at);
      p.rot += (5 * sway - 5 * melt) * k;
      p.stretch += (0.03 * sway - 0.26 * melt) * k;
      p.pear += 0.6 * melt * k;
      p.y += 4 * melt * k;
      p.open = lerp(p.open, 0.55, k);
      p.dash = lerp(p.dash, 0, k);
      p.lid = lerp(p.lid, 0.55, k);
      p.slant = lerp(p.slant, 6, k);
      p.gazeY = lerp(p.gazeY, 0.5, k);
      p.hi = lerp(p.hi, 0.2, melt * k);
      p.lit = lerp(p.lit, 0.7, melt * k);
      break;
    }
    case 'panic': {
      // A jolt, then it flaps from side to side, looking every way at once.
      const jolt = bump(at, 70, 90);
      const flap = smoothstep(120, 200, at);
      const side = still ? 1 : clamp(Math.sin(at / 85) * 3, -1, 1);
      p.x += 5.5 * side * flap * k;
      p.rot += 11 * side * flap * k;
      p.y -= (6 * jolt + (still ? 0 : 2.2 * Math.abs(Math.sin(at / 45))) * flap) * k;
      p.stretch += (0.12 * jolt + (still ? 0 : 0.04 * Math.sin(at / 45)) * flap) * k;
      blend(p, round, k);
      p.slant = lerp(p.slant, 18, k);
      p.gazeX = lerp(p.gazeX, -0.8 * side, flap * k);
      p.gazeY = lerp(p.gazeY, -0.1, k);
      break;
    }
    default:
      break;
  }
}

/**
 * Where the hands go for the later feelings. Adds to `reach` and says whether
 * it did, so the caller can fall through to the usual jobs when it did not.
 */
function feelingReach(emotion: EmotionId, at: number, still: boolean, reach: Reach[], q: number, now: number): boolean {
  const added = addedFeeling(emotion);
  if (added) {
    const hands = added.hands?.(feelingMoment(at, q, still, now));
    if (!hands || hands.length === 0) return false;
    for (const hand of hands) if (Number.isFinite(hand.x) && Number.isFinite(hand.y)) reach.push(hand);
    return true;
  }
  const s = (period: number): number => (still ? 0 : Math.sin(at / period));
  switch (emotion) {
    case 'relieved': {
      // Wiping its brow, across and away.
      if (!still && (at < 220 || at > 1_000)) return false;
      const wipe = still ? 1 : smoothstep(350, 820, at);
      reach.push({ x: lerp(22, -12, wipe), y: -18 - 3 * Math.sin(Math.PI * wipe) });
      return true;
    }
    case 'smug':
      // Thumb and finger on its chin.
      reach.push({ x: 13, y: 17 });
      return true;
    case 'bored':
      // Propping up its cheek.
      reach.push({ x: -19, y: 13 });
      return true;
    case 'disgust':
      // Pushing it away.
      if (!still && at < 170) return false;
      reach.push({ x: 31, y: 0, wx: 1.2 * s(20) });
      return true;
    case 'mischief':
      // Rubbing its hands together off to one side: under the chin, two round
      // hands read as a snout.
      reach.push({ x: 19, y: 17, wx: 1.8 * s(45) }, { x: 25, y: 13, wx: -1.8 * s(45), wy: 1.2 * s(45) });
      return true;
    case 'grateful': {
      // Hands straight down at its sides for a proper bow, dipping with it.
      const bow = still ? 0 : bump(at, 640, 360);
      reach.push({ x: -26, y: 13 + 4 * bow }, { x: 26, y: 13 + 4 * bow });
      return true;
    }
    case 'excited': {
      // Both fists pumping.
      const pump = still ? 0.5 : Math.abs(Math.sin(at / 105));
      reach.push({ x: -25, y: -4, wy: -5 * pump }, { x: 25, y: -4, wy: -5 * pump });
      return true;
    }
    case 'scared':
      // Thrown up beside its face, trembling.
      reach.push({ x: -26, y: -6, wx: 0.8 * s(15) }, { x: 26, y: -6, wx: 0.8 * s(15) });
      return true;
    case 'shy':
      // Hands to its hot cheeks, rocking a little.
      reach.push({ x: -24, y: 9, wy: 1.2 * s(240) }, { x: 24, y: 9, wy: -1.2 * s(240) });
      return true;
    case 'panic':
      // Flailing.
      reach.push(
        { x: -28, y: -14, wx: 3 * s(40), wy: 6 * s(55) },
        { x: 28, y: -14, wx: -3 * s(40), wy: -6 * s(55) },
      );
      return true;
    default:
      return false;
  }
}

/**
 * A small mouth. One shape throughout: round when surprised or yawning, and
 * as it turns into a grin the top flattens while the bottom deepens, so it
 * morphs from one to the other with no jump. `tilt` (-1..1) makes it
 * lopsided: one corner lifts and reaches out, the other drops and tucks in,
 * and the bottom deepens on the lifted side, which is what reads as a smirk.
 */
function mouthPath(cx: number, cy: number, open: number, grin: number, tilt = 0): string {
  const rx = 2.2 + 3.2 * grin;
  const ry = Math.max(0.01, (0.5 + 3.4 * (1 - grin * 0.3)) * open);
  const top = Math.max(0.01, ry * (1 - grin));
  const bottom = ry * (1 + 0.7 * grin);
  // Corners: the lifted one (on the +x side for positive tilt) rises and moves out.
  const lift = tilt * (1.1 + 0.9 * grin);
  const lx = cx - rx * (1 - 0.22 * tilt);
  const rxp = cx + rx * (1 + 0.22 * tilt);
  const ly = cy + lift;
  const ry2 = cy - lift;
  // A half-ellipse as one cubic: control points 4/3 of the height out.
  const k = 4 / 3;
  const bl = bottom * (1 - 0.35 * tilt);
  const br = bottom * (1 + 0.35 * tilt);
  return (
    `M${n2(lx)} ${n2(ly)}C${n2(lx)} ${n2(ly - top * k)} ${n2(rxp)} ${n2(ry2 - top * k)} ${n2(rxp)} ${n2(ry2)}` +
    `C${n2(rxp)} ${n2(ry2 + br * k)} ${n2(lx)} ${n2(ly + bl * k)} ${n2(lx)} ${n2(ly)}Z`
  );
}

/**
 * How open the mouth is asked to be for one character of the words: a vowel
 * opens it wide, a consonant part way, a digit about halfway, and a space or a
 * stop shuts it for a beat. `beat` varies each one a little, so the rhythm is
 * not a metronome.
 */
function syllableOpen(code: number, beat: number): number {
  const wobble = hash(beat);
  const lower = code | 0x20;
  if (lower >= 97 && lower <= 122) {
    const vowel = lower === 97 || lower === 101 || lower === 105 || lower === 111 || lower === 117 || lower === 121;
    return vowel ? 0.86 + 0.2 * wobble : 0.4 + 0.28 * wobble;
  }
  if (code >= 48 && code <= 57) return 0.6 + 0.2 * wobble;
  if (code > 127) return 0.5 + 0.2 * wobble;
  return 0.04 + 0.1 * wobble;
}

/**
 * The sound arcs for one moment: `count` of each, at the left of the head as a
 * "(" and at the right as a ")". Each travels out from the head and fades as it
 * goes, one behind another, and reaches further the louder the voice is.
 */
function soundShapes(now: number, count: number, level: number): PropShape[] {
  const shapes: PropShape[] = [];
  const cos = Math.cos(SOUND_HALF_ANGLE);
  const sin = Math.sin(SOUND_HALF_ANGLE);
  const reach = 1 + 2 * level;
  for (const side of SIDES) {
    for (let k = 0; k < count; k++) {
      const phase = (now / SOUND_PERIOD_MS + k / count) % 1;
      const r = SOUND_RADIUS + reach * phase;
      const x = side * r * cos;
      const dy = r * sin;
      shapes.push({
        d: `M${n2(x)} ${n2(-side * dy)}A${n2(r)} ${n2(r)} 0 0 1 ${n2(x)} ${n2(side * dy)}`,
        fill: 'none',
        stroke: 'ink',
        width: SOUND_WIDTH,
        opacity: (1 - phase) * Math.min(1, 0.4 + level),
      });
    }
  }
  return shapes;
}

/**
 * A ring of flames around the body: curved tongues that taper to points,
 * tallest over the head, each flickering to its own rhythm and leaning as
 * it rises.
 */
function flamePath(t: number, amount: number, radius: number, reach: number, seed: number): string {
  let d = '';
  for (let i = 0; i < TONGUES.length; i++) {
    const g = TONGUES[i]!;
    const flicker = 0.62 + 0.38 * Math.sin(t * (7 + (i % 3) * 2.3) + i * 1.9 + seed);
    const length = reach * (0.14 + 0.86 * g.up * g.up) * flicker * amount;
    const sway = 3.4 * g.up * Math.sin(t * 3.1 + i * 1.3 + seed) * amount;
    const lift = length * 0.6 * g.up;
    const tipX = g.cos * (radius + length) + sway;
    const tipY = g.sin * (radius + length) - lift;
    const belly = radius + length * 0.52;
    if (i === 0) d += `M${n2(g.startCos * radius)} ${n2(g.startSin * radius)}`;
    d +=
      `Q${n2(g.inCos * belly)} ${n2(g.inSin * belly - lift * 0.3)} ${n2(tipX)} ${n2(tipY)}` +
      `Q${n2(g.outCos * belly)} ${n2(g.outSin * belly - lift * 0.3)} ${n2(g.endCos * radius)} ${n2(g.endSin * radius)}`;
  }
  return d + 'Z';
}

/** Where each of the aura's eleven tongues sits round the body: fixed, so worked out once. */
const TONGUES = Array.from({ length: 11 }, (_, i) => {
  const half = Math.PI / 11;
  const angle = (i / 11) * Math.PI * 2 - Math.PI / 2;
  return {
    up: (1 - Math.sin(angle)) / 2,
    cos: Math.cos(angle),
    sin: Math.sin(angle),
    startCos: Math.cos(angle - half),
    startSin: Math.sin(angle - half),
    endCos: Math.cos(angle + half),
    endSin: Math.sin(angle + half),
    inCos: Math.cos(angle - half * 0.86),
    inSin: Math.sin(angle - half * 0.86),
    outCos: Math.cos(angle + half * 0.86),
    outSin: Math.sin(angle + half * 0.86),
  };
});
