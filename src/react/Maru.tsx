import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Animator,
  BODY_RADIUS,
  MAX_ARCS,
  MAX_BACKDROP,
  MAX_BEHIND,
  MAX_CLOTHES,
  MAX_EMOTES,
  MAX_HELD,
  MAX_RIPPLES,
  MAX_SUBAGENT_ELECTRONS,
  MAX_TOOL_ELECTRONS,
  MAX_WORN,
  SUBAGENT_RING,
  TOOL_RING,
  TRAIL_GHOSTS,
  type ElectronFrame,
  type Frame,
} from '../core/animator';
import {
  COLOR_VARIABLES,
  paletteNamed,
  resolveConfig,
  type AvatarBehavior,
  type AvatarColors,
  type LookOverrides,
  type DeepPartial,
  type PaletteId,
  type PersonalityId,
} from '../core/config';
import { AvatarEngine, createAvatarEngine, describeSnapshot, type EngineOptions } from '../core/engine';
import { fixed3 } from '../core/format';
import type { AvatarSnapshot } from '../core/events';
import type { Conversation, ConversationPhase } from '../core/talk';
import { stageZoom } from '../core/superpowers';
import type { SpriteFrame, WorldInput } from '../core/flair';
import { MAX_PROP_SHAPES, fitProp, type PropDef, type PropRegistry, type PropShape } from '../core/props';
import { FX_NAMES, SPRITES, type Paint, type Shape, type SpriteKind } from '../core/shapes';
import { ageStoredLife, type AvatarLife } from '../core/life';
import { World, type Ledge } from '../core/world';
import { MAX_TRAILS, type TrailFrame } from '../core/trails';
import { wearInfo, type WearSlot } from '../core/wardrobe';
import { ActionMenu, type MaruAction } from './ActionMenu';
import { MotionMeter, frameMsFor } from './frame-motion';
import { FramePacer, refinedInterval, refreshInterval } from './frame-pacing';
import { SpeechBubble } from './SpeechBubble';

/** Preset sizes in CSS pixels. */
export const AVATAR_SIZES = { small: 32, medium: 44, large: 60 } as const;
export type AvatarSize = keyof typeof AVATAR_SIZES | number;

/** An element, or a ref to one. */
export type ElementLike = Element | RefObject<Element | null> | null | undefined;

/**
 * Lets the avatar stand on your UI and follow it as it changes. It floats in
 * its own layer and always rides the topmost thing above the composer.
 */
export interface AvatarPerch {
  /** The composer: where it lives when nothing is stacked above it. */
  home: ElementLike;
  /** An element whose direct children are the panels and notifications above the composer. */
  stack?: ElementLike;
  /** Any other elements it may stand on. */
  ledges?: ElementLike[];
  /** 0..1: where along the composer's top edge it lives. Default 0.08. */
  align?: number;
  /** The user dragged or threw it somewhere new. Store this and pass it back as `align`. */
  onAlignChange?: (align: number) => void;
  /** z-index of the floating layer. Default 40. */
  zIndex?: number;
}

/**
 * What `useSyncExternalStore` is given to subscribe to when there is no
 * conversation: one stable function, so the hook is always called the same way.
 */
const subscribeToNothing = (): (() => void) => () => undefined;
/** The phase when there is no conversation: always idle. */
const idlePhase = (): ConversationPhase => 'idle';

/** A layout effect in the browser; on a server, where there is no layout and React 18 warns about one, a plain effect. */
const useBrowserLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface MaruProps {
  /** The engine to mirror. Create one with `useAvatarEngine()`. */
  engine: AvatarEngine;
  /**
   * Width and height of the body's box: a preset name or CSS pixels. Rings,
   * props and symbols paint outside it.
   */
  size?: AvatarSize;

  /**
   * Stand on the host's UI and follow it. Without this the avatar renders
   * in place, wherever you put it.
   */
  perch?: AvatarPerch;
  /** The thing that needs the user's answer; it looks between this and the user. */
  attentionTarget?: ElementLike;

  /** A ready-made colour set. `colors` overrides individual entries. */
  palette?: PaletteId;
  /** Any CSS colours. Unset ones fall back to the palette, then to `--maru-*` variables. */
  colors?: Partial<AvatarColors>;
  /** How it is drawn: shading, eye proportions, wearable, which parts show. */
  look?: LookOverrides;
  /** A named temperament to start `behavior` from. */
  personality?: PersonalityId;
  /** How it moves and what it reacts to. Overrides the personality. */
  behavior?: DeepPartial<AvatarBehavior>;
  /**
   * Props you drew yourself, by name, for your own tools. Name one on
   * `tool_start` (`prop: 'flask'`) or give a whole kind of tool one with
   * `look.kindProps`. Build it once with `defineProps`, outside the component.
   */
  customProps?: PropRegistry;

  /**
   * The powered-up form, declared. Pass your max-effort flag and the avatar
   * sends `power_up` and `power_down` for you. Leave it out to send those yourself.
   */
  powered?: boolean;
  /** Status only: the `calm` personality, no cursor tracking, no play. */
  calm?: boolean;
  /** Still poses instead of animation. `'auto'` follows the OS setting. */
  reducedMotion?: boolean | 'auto';
  /** Follow the pointer with the eyes and treat pointer movement as user activity. */
  trackCursor?: boolean;
  /** Poke, pet, drag and flick. */
  interactive?: boolean;
  /** Where the text caret is, in viewport coordinates, so it can watch typing. */
  getCaretPoint?: () => { x: number; y: number } | null;
  /** Double-click, or Enter when focused. */
  onSideChat?: () => void;
  /**
   * Your own menu. With the action menu on it is its last item, "More…";
   * with it off, a right-click or the context-menu key opens yours directly.
   */
  onOpenMenu?: (position: { x: number; y: number }) => void;
  /**
   * The small text bubble that opens just above its head on a right-click (or
   * the context-menu key). On by default. It lists talking (when `conversation`
   * is given), a side chat (when `onSideChat` is given), a superpower (when those
   * are on), your `actions`, and "More…" (when `onOpenMenu` is given). Off, a
   * right-click goes straight to `onOpenMenu`, or asks for a superpower.
   */
  actionMenu?: boolean;
  /**
   * Choices of your own for the menu. A list is added after the built-in ones
   * and before "More…"; a function is given the built-in ones, with "More…"
   * last when `onOpenMenu` is given, and returns the whole menu, to reorder,
   * drop or replace them.
   */
  actions?: readonly MaruAction[] | ((builtIn: readonly MaruAction[]) => readonly MaruAction[]);
  /**
   * A conversation made with `createConversation` (see `talk.ts`). Given, the
   * action menu offers to talk to it as its first choice, and what is heard and
   * answered shows in a bubble over its head. The exchange shows whether or not
   * `speech` is on, and also when the host drives the engine's talk events itself.
   */
  conversation?: Conversation;
  /**
   * What the host tells it to say (the `say` event) shows in a small bubble just
   * above its head, and is read out to screen readers as it changes. Off, nothing
   * is shown or read; the engine still carries the text. On by default.
   */
  speech?: boolean;
  /** Name used in the accessible label. */
  label?: string;
  /**
   * Announce important changes to screen readers, politely: it needs your
   * answer or approval, a turn failed or finished, or it went offline, or it says
   * something (see `speech`). Nothing else is announced. On by default.
   */
  announce?: boolean;
  /**
   * A nonce for the stylesheet the avatar injects. Needed only if your
   * Content Security Policy does not allow inline styles.
   */
  styleNonce?: string;
  className?: string;
  style?: CSSProperties;
}

const VIEW = 60;
const DRAG_START_PX = 4;
const DRAG_REACH = 34;
const FLICK_SPEED = 0.9; // px per ms
const PET_STROKE_PX = 90;
/** How many times in a row, each within `POWER_INSIST_WINDOW_MS` of the last, an avatar puts the engine's powered form back to what its prop says before it gives way. */
const POWER_INSISTS = 3;
const POWER_INSIST_WINDOW_MS = 1_000;
const BLUSH = { rx: 4.4, ry: 2.7 } as const;
/** Fraction of the box below the body's lowest point, so its base meets the ledge. */
const FOOT_GAP = (VIEW / 2 - BODY_RADIUS - 0.6) / VIEW;
/** A fall this fast (px/s) counts as the hardest landing. */
const HARD_LANDING = 1500;
const SVG_NS = 'http://www.w3.org/2000/svg';
/**
 * Drawn frames. How often follows how fast the fastest thing on screen is
 * moving (`frame-motion.ts`): often enough that it steps about three quarters
 * of a pixel, within these limits. While anything moves, between 60 a second
 * and 30: a thinking avatar at 30, one ringed by electrons at 60. At rest, when
 * only its breathing and a sleeper's z's move, between 30 and 7.5: its
 * breathing steps less than half a pixel at 7.5 even at 160 px. Its own timers
 * (blinks, fidgets, the eyes moving on) go by the clock; at rest a frame is
 * drawn as each begins (`Animator.nextMoveIn`), so none is seen late or begun
 * part-way. Each costs most where it draws least: in a window, Chromium keeps
 * its whole pipeline awake for a few refreshes after every frame.
 */
const FRAME_MS = 1000 / 60;
const CALM_FRAME_MS = 1000 / 30;
const REST_FRAME_MS = 1000 / 7.5;
/** How much after a motion's start the frame that shows it is drawn: just before it, the motion would wait a resting frame. */
const MOVE_MARGIN_MS = 2;
/**
 * A timer this long is too coarse to end a sleep on: Chromium on Windows keeps
 * its fine timer for waits under 32 ms, and a longer one can come 15 ms late.
 * So a long sleep ends with a short timer of its own.
 */
const COARSE_TIMER_MS = 30;
const FINE_TIMER_TAIL_MS = 20;
/** Back-to-back frames used to measure the display, and how often to measure it again. */
const PROBE_FRAMES = 6;
const PROBE_EVERY_MS = 5_000;
/** Scrolled out of view, it only keeps its state up to date, this often. */
const OFFSCREEN_TICK_MS = 500;
/**
 * A headless browser (screenshots, the look tool, tests) reports avatars
 * outside its small layout viewport as off-screen even when they are in the
 * picture, and has no battery to save: there, nothing is paused.
 */
const HEADLESS = typeof navigator !== 'undefined' && /HeadlessChrome/.test(navigator.userAgent ?? '');
/** Hidden from sight, but still read out by a screen reader. */
const VISUALLY_HIDDEN: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: 0,
  padding: 0,
  border: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

/**
 * What a screen reader is told about the avatar, or null when nothing
 * important has happened. `describeSnapshot` gives a reaction precedence over
 * the state, so for a question or an outage it is asked with no reaction.
 */
function importantNotice(snapshot: AvatarSnapshot, label: string): string | null {
  if (snapshot.reaction === 'failed') return `${label}: ${describeSnapshot(snapshot)}.`;
  if (snapshot.state === 'needs_input') return `${label}: ${describeSnapshot({ ...snapshot, reaction: null })}.`;
  if (snapshot.reaction === 'done') return `${label}: ${describeSnapshot(snapshot)}.`;
  if (snapshot.state === 'offline') return `${label}: ${describeSnapshot({ ...snapshot, reaction: null })}.`;
  return null;
}

/**
 * The avatar. All per-frame work writes straight to the DOM through refs, so
 * React only re-renders when the discrete state or the props change.
 */
export function Maru({
  engine,
  size: sizeProp = 'medium',
  perch,
  attentionTarget,
  palette,
  colors,
  look,
  personality = 'balanced',
  behavior,
  customProps,
  powered,
  calm = false,
  reducedMotion = 'auto',
  trackCursor = true,
  interactive = true,
  getCaretPoint,
  onSideChat,
  onOpenMenu,
  actionMenu = true,
  actions,
  conversation,
  speech = true,
  label = 'Maru',
  announce = true,
  styleNonce,
  className,
  style,
}: MaruProps) {
  const uid = useId();
  // A size that is not a usable number of pixels or a known name falls back to medium.
  const size =
    typeof sizeProp === 'number'
      ? Number.isFinite(sizeProp) && sizeProp > 0
        ? sizeProp
        : AVATAR_SIZES.medium
      : (AVATAR_SIZES[sizeProp] ?? AVATAR_SIZES.medium);
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  const still = usePrefersStill(reducedMotion);
  const playful = interactive && !calm;
  const floating = perch !== undefined;

  // Props are usually object literals, so key the memo on their contents.
  const configKey = JSON.stringify([calm ? 'calm' : personality, look, behavior]);
  const config = useMemo(
    () => {
      const resolved = resolveConfig(calm ? 'calm' : personality, { look, behavior, customProps });
      // Calm is status only: no superpower plays, whatever `behavior` asks for.
      if (calm) resolved.behavior.superpowers = false;
      return resolved;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [configKey, customProps],
  );
  const [animator] = useState(() => new Animator({ config }));
  const [world] = useState(() => new World({ radius: size / 2, home: perch?.align }));

  const colorKey = JSON.stringify([palette, colors]);
  const colorStyle = useMemo(() => {
    const merged: Partial<AvatarColors> = { ...paletteNamed(palette), ...colors };
    const vars: Record<string, string> = {};
    for (const key of Object.keys(merged) as (keyof AvatarColors)[]) {
      const value = merged[key];
      if (value) vars[COLOR_VARIABLES[key]] = value;
    }
    return vars as CSSProperties;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorKey]);

  const root = useRef<HTMLDivElement>(null);
  const nodes = useRef<Record<string, SVGElement | null>>({});
  const node = (name: string) => (el: SVGElement | null) => void (nodes.current[name] = el);
  // Made on first use: the factory allocates arrays, and a render should not throw a fresh set away.
  const cache = useRef<PaintCache | null>(null);
  if (cache.current === null) cache.current = createPaintCache();
  const pointerRef = useRef({ x: 0, y: 0, inside: false, lastActiveAt: 0 });
  const ledgeIds = useRef(new WeakMap<Element, string>());
  const nextLedgeId = useRef(1);

  // Latest values the frame loop and listeners read without re-subscribing.
  const stage = config.behavior.superpowerStage;
  const live = useRef({ calm, trackCursor, getCaretPoint, perch, attentionTarget, size, stage });
  live.current = { calm, trackCursor, getCaretPoint, perch, attentionTarget, size, stage };

  const paint = useCallback((frame: Frame) => {
    const rootEl = root.current;
    const seen = cache.current;
    if (!rootEl || !seen) return;
    seen.size = live.current.size;
    seen.stage = live.current.stage;
    paintFrame(rootEl, nodes.current, seen, frame);
  }, []);

  // The portal is taken only once mounted: the server has no document to portal
  // into, so the first client render has to match the server's HTML. A layout
  // effect, so in the browser it has moved before anything is painted.
  const [mounted, setMounted] = useState(false);
  useBrowserLayoutEffect(() => {
    setMounted(true);
  }, []);
  const portaled = floating && mounted;

  // What is painted lives on the root element. A new root (the avatar moved
  // between the portal and its place) has nothing painted yet, so the cache
  // starts afresh. A layout effect runs before the browser paints the new one.
  useBrowserLayoutEffect(() => {
    cache.current = createPaintCache();
  }, [portaled]);

  useEffect(() => {
    animator.setConfig(config);
    animator.still = still;
    if (calm) {
      animator.inputs.pointer = null;
      animator.inputs.hover = false;
    }
  }, [animator, config, calm, still]);

  // The prop is the truth: whenever the engine disagrees (a new engine, or a
  // reset that cleared it), bring it back in line.
  //
  // Two avatars on one engine that are told different things would send it
  // back and forth for ever. So after being overruled a few times in a row
  // within a moment, with nothing new asked of it, this one gives way, until
  // its prop or its engine changes or the engine next disagrees after a pause
  // (a reset an hour later is put right like the first).
  const isPowered = snapshot.powered;
  const insisting = useRef<{ engine: AvatarEngine; powered: boolean | undefined; times: number; at: number }>({ engine, powered, times: 0, at: 0 });
  useEffect(() => {
    let kept = insisting.current;
    const now = engine.now();
    if (kept.engine !== engine || kept.powered !== powered || now - kept.at > POWER_INSIST_WINDOW_MS) {
      kept = insisting.current = { engine, powered, times: 0, at: now };
    }
    if (powered === undefined || powered === isPowered) return;
    kept.at = now;
    if (++kept.times > POWER_INSISTS) return;
    engine.send({ type: powered ? 'power_up' : 'power_down' });
  }, [engine, powered, isPowered]);

  // Where the conversation with the user is, if there is one. Read through a store, so it renders only when the phase changes.
  const talking = useSyncExternalStore(conversation ? conversation.subscribe : subscribeToNothing, () => (conversation ? conversation.phase : 'idle'), idlePhase);

  // What the screen reader hears. It follows the snapshot only, so nothing runs per
  // frame. The notice on mount is not announced: only a change to one is.
  const [spoken, setSpoken] = useState<{ text: string; turn: boolean } | null>(null);
  // What it is saying, as a screen reader hears it: read when the words appear or change, not on mount.
  const saying = announce && speech ? snapshot.speech : null;
  const heardSaying = useRef(saying);
  useEffect(() => {
    const was = heardSaying.current;
    heardSaying.current = saying;
    if (saying === null || saying === was) return;
    setSpoken((prev) => ({ text: `${label} says: ${saying}`, turn: !prev?.turn }));
  }, [saying, label]);

  // A conversation is announced at two moments only, each once: that it has started listening, and an answer
  // once it is whole. Words heard while listening, and an answer's words as they arrive, are not read out.
  const listening = announce && snapshot.talk === 'listening';
  const heardListening = useRef(listening);
  useEffect(() => {
    const was = heardListening.current;
    heardListening.current = listening;
    if (!listening || was) return;
    setSpoken((prev) => ({ text: `${label} is listening`, turn: !prev?.turn }));
  }, [listening, label]);

  const whole = announce && snapshot.talk === 'speaking' && !snapshot.talkStreaming && snapshot.talkText ? snapshot.talkText : null;
  const heardWhole = useRef(whole);
  useEffect(() => {
    const was = heardWhole.current;
    heardWhole.current = whole;
    if (whole === null || whole === was) return;
    setSpoken((prev) => ({ text: `${label} says: ${whole}`, turn: !prev?.turn }));
  }, [whole, label]);

  // Declared after the speech on purpose: when both change in one commit, this update is queued last
  // and so is what the region reads. The speech is then not read for that commit, but follows on its own change.
  const notice = announce ? importantNotice(snapshot, label) : null;
  const heard = useRef(notice);
  useEffect(() => {
    const was = heard.current;
    heard.current = notice;
    if (notice === null || notice === was) return;
    // Flipped each time, so a repeat of the same words still changes the region and is read out.
    setSpoken((prev) => ({ text: notice, turn: !prev?.turn }));
  }, [notice]);

  useEffect(() => {
    world.radius = size / 2;
  }, [world, size]);

  // An avatar that is scrolled out of view does no work until it comes back. Inline
  // that is the avatar itself; perched, it is the composer it stands on.
  const onScreen = useRef(true);
  /** Brings the frame loop back to full rate at once: set by the loop, called on input. */
  const wakeRef = useRef<((urgent?: boolean) => void) | null>(null);
  const home = perch?.home;
  useEffect(() => {
    const el = floating ? resolve(home) : root.current;
    if (!el || typeof IntersectionObserver === 'undefined' || HEADLESS) return;
    const observer = new IntersectionObserver(
      (entries) => {
        onScreen.current = entries[entries.length - 1]?.isIntersecting ?? true;
        wakeRef.current?.();
      },
      { rootMargin: '160px' },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      onScreen.current = true;
    };
  }, [floating, home]);
  const align = perch?.align;
  useEffect(() => {
    if (typeof align === 'number' && Number.isFinite(align)) world.home = Math.min(1, Math.max(0, align));
  }, [world, align]);

  // Frame loop. With reduced motion there is no loop: repaint on state changes
  // and on a slow timer so held states and reactions still expire.
  useEffect(() => {
    let lastTime = 0;
    let rectAt = 0;
    let rect: DOMRect | null = null;
    let targetAt = 0;
    let targetRect: DOMRect | null = null;
    let layerX = Number.NaN;
    let layerY = Number.NaN;
    let layerBox = Number.NaN;
    /** The layer moved in the frame last drawn: it is following the host's UI, and does so at every refresh. */
    let following = false;
    const meter = new MotionMeter();
    /** The stamp of the frame the meter last took in. */
    let measuredAt = 0;
    const pointer = pointerRef.current;
    // Refilled every frame rather than made anew; the animator reads them at once and keeps nothing.
    const centreAt = { x: 0, y: 0 };
    const pointerInput = { dx: 0, dy: 0 };
    const worldInput: WorldInput = { mode: 'perched', vx: 0, vy: 0, facing: 1 };

    /** Read the host's ledges and move the floating layer. Returns the avatar's centre. */
    const stand = (time: number): { x: number; y: number } | null => {
      following = false;
      const { perch: place, size: box } = live.current;
      const layer = root.current;
      if (!place || !layer) return null;
      const ledges = readLedges(place, box, ledgeIds.current, nextLedgeId);
      world.setLedges(ledges, 'home', { width: window.innerWidth, height: window.innerHeight });
      const dt = lastTime === 0 ? 0 : Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;
      if (animator.still) world.settleNow();
      const at = world.step(animator.still ? 0 : dt);

      // Following the host's UI as it moves is motion too, and the host moves at every
      // refresh. A new size moves the layer too: it is placed by its top-left corner.
      if (at.x !== layerX || at.y !== layerY || box !== layerBox) {
        layerX = at.x;
        layerY = at.y;
        layerBox = box;
        following = true;
        layer.style.transform = `translate(${n(at.x - box / 2)}px, ${n(at.y - box + box * FOOT_GAP)}px)`;
      }
      worldInput.mode = at.mode;
      worldInput.vx = at.vx;
      worldInput.vy = at.vy;
      worldInput.facing = at.facing;
      animator.inputs.world = worldInput;
      if (at.landed > 0) animator.land(Math.min(1, at.landed / HARD_LANDING));
      if (at.appeared) animator.noticeAt(at.appeared.dx, at.appeared.dy);
      if (at.homeChanged !== null) place.onAlignChange?.(at.homeChanged);
      centreAt.x = at.x;
      centreAt.y = at.y - box / 2;
      return centreAt;
    };

    const draw = (time: number) => {
      let centre = stand(time);
      if (!centre) {
        animator.inputs.world = null;
        const el = root.current;
        if (el && (!rect || time - rectAt > 250)) {
          rect = el.getBoundingClientRect();
          rectAt = time;
        }
        if (rect) {
          centreAt.x = rect.left + rect.width / 2;
          centreAt.y = rect.top + rect.height / 2;
          centre = centreAt;
        }
      }
      if (centre) {
        const { calm: isCalm, trackCursor: track, getCaretPoint: caretAt, attentionTarget: target } = live.current;
        if (track && !isCalm && pointer.inside) {
          pointerInput.dx = pointer.x - centre.x;
          pointerInput.dy = pointer.y - centre.y;
          animator.inputs.pointer = pointerInput;
        } else {
          animator.inputs.pointer = null;
        }
        const state = engine.getSnapshot().state;
        const caret = state === 'watching' ? caretAt?.() : null;
        animator.inputs.caret = caret ? { dx: caret.x - centre.x, dy: caret.y - centre.y } : null;
        const targetEl = state === 'needs_input' ? resolve(target) : null;
        if (targetEl) {
          // A layout read: a few times a second is plenty for where to look.
          if (!targetRect || time - targetAt > 250) {
            targetRect = targetEl.getBoundingClientRect();
            targetAt = time;
          }
          animator.inputs.target = {
            dx: targetRect.left + targetRect.width / 2 - centre.x,
            dy: targetRect.top + targetRect.height / 2 - centre.y,
          };
        } else {
          targetRect = null;
          animator.inputs.target = null;
        }
      }
      const frame = animator.step(engine);
      meter.measure(frame, measuredAt === 0 ? 0 : time - measuredAt);
      measuredAt = time;
      if (frame.stroll !== null) world.walkBy(frame.stroll);
      if (frame.goHome) world.goHome();
      paint(frame);
    };

    // A frame that throws (a bug in some drawing) is skipped, said once, and
    // the loop carries on, rather than an error every frame or a frozen avatar.
    let failures = 0;
    const drawSafely = (time: number) => {
      try {
        draw(time);
      } catch (error) {
        if (failures++ === 0 && typeof console !== 'undefined') console.error('[maru] a frame failed to draw; carrying on:', error);
      }
    };

    let wake = true;
    if (still) {
      // Hidden, nothing is drawn; the page is drawn again as soon as it is seen.
      const hidden = () => typeof document !== 'undefined' && document.hidden;
      const tick = () => {
        if (!hidden()) drawSafely(performance.now());
      };
      tick();
      const unsubscribe = engine.subscribe(tick);
      // Faster than strictly needed for state, so it keeps up with moving panels.
      const timer = window.setInterval(tick, live.current.perch ? 120 : 400);
      document.addEventListener('visibilitychange', tick);
      return () => {
        unsubscribe();
        window.clearInterval(timer);
        document.removeEventListener('visibilitychange', tick);
      };
    }

    // ── pacing ──────────────────────────────────────────────────────────
    // Frames come as often as the fastest thing on screen needs (see
    // `FRAME_MS`), whatever the display's rate, and not at all while it is
    // hidden or scrolled away. An event brings it straight back to full rate,
    // so nothing reacts late, and the pointer moving ends a rest. Refreshes it
    // does not draw in are slept through on a timer, and it wakes where the
    // browser will give it the fewest frames it has no use for:
    // `frame-pacing.ts` says where that is.
    let raf = 0;
    let timer = 0;
    let lastDrawAt = 0;
    let lastFrameAt = 0;
    /** The display's frame interval, measured from back-to-back frames now and then. */
    let vsync = 1000 / 60;
    let probing = PROBE_FRAMES;
    const probeGaps: number[] = [];
    let nextProbeAt = 0;
    const pacer = new FramePacer();
    /** The sleep under way is a long one, for a rest or while scrolled away: the pointer moving cuts it short. */
    let longSleep = false;
    /** When, on the frames' clock, the animator next starts a motion of its own (`nextMoveIn`); Infinity for none. */
    let moveAt = Infinity;
    /**
     * How long between frames now: by the speed on screen, within the limits for motion or for rest (see
     * `FRAME_MS`). At rest, no later than the first refresh after a motion is due to start.
     */
    const paceMs = (): number => {
      const speedPx = (meter.speed * live.current.size) / VIEW;
      if (!animator.atRest || wake) return frameMsFor(speedPx, FRAME_MS, CALM_FRAME_MS);
      const pace = frameMsFor(speedPx, CALM_FRAME_MS, REST_FRAME_MS);
      if (!(moveAt < Infinity) || lastDrawAt === 0 || !(vsync > 0)) return pace;
      return Math.min(pace, Math.max(1, Math.ceil((moveAt - lastDrawAt) / vsync)) * vsync);
    };
    /** The next frame follows a paced sleep that ran its course, so the pacer learns from its stamp. */
    let paced = false;

    const request = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const sleep = (ms: number) => {
      lastFrameAt = 0;
      longSleep = true;
      timer = window.setTimeout(() => {
        timer = 0;
        request();
      }, ms);
    };
    /** Sleeps `ms`, to the millisecond, then asks for the frame the pacer aimed at. `resting`: it is a rest's sleep. */
    const sleepPaced = (ms: number, resting: boolean) => {
      lastFrameAt = 0;
      longSleep = resting;
      const ask = () => {
        timer = 0;
        paced = true;
        request();
      };
      if (ms < COARSE_TIMER_MS) {
        timer = window.setTimeout(ask, ms);
        return;
      }
      const until = performance.now() + ms;
      timer = window.setTimeout(() => {
        // What the clock says is left, and never more than was planned (a test's clock may stand still).
        const left = Math.min(FINE_TIMER_TAIL_MS, until - performance.now());
        if (left < 1) ask();
        else timer = window.setTimeout(ask, left);
      }, ms - FINE_TIMER_TAIL_MS);
    };
    const cancel = () => {
      if (raf) cancelAnimationFrame(raf);
      if (timer) window.clearTimeout(timer);
      raf = 0;
      timer = 0;
      paced = false;
    };
    /**
     * Ends a rest. `urgent` (an event, a touch): it will react, so frames come at
     * full rate at once. Not urgent (the pointer moved somewhere): the frame that
     * is coming anyway is soon enough, unless it is a rest's.
     */
    const wakeUp = (urgent = true) => {
      wake = true;
      if (urgent) meter.wake();
      if (timer && !document.hidden && (urgent || longSleep)) {
        window.clearTimeout(timer);
        timer = 0;
        request();
      }
    };

    const loop = (time: number) => {
      raf = 0;
      if (probing > 0 && lastFrameAt > 0) {
        const gap = time - lastFrameAt;
        if (gap > 2 && gap < 60) probeGaps.push(gap);
        if (--probing === 0) vsync = refreshInterval(probeGaps) ?? vsync;
      }
      lastFrameAt = time;
      // A frame's stamp and the clock agree in a browser. Where they do not (a
      // test's stand-in for either), go by the stamp.
      const clock = performance.now();
      const now = clock >= time && clock - time < 1_000 ? clock : time;
      if (paced) {
        paced = false;
        pacer.woke(time, vsync, now);
      }
      // A perched avatar rests only while it stands on a ledge: walking, falling or
      // held, it keeps the full rate. An avatar still in view is found so below.
      const mayRest = !live.current.perch || worldInput.mode === 'perched';
      if (!onScreen.current && mayRest && lastDrawAt !== 0) {
        // Woken early (the pointer moved somewhere, an event came in): scrolled
        // away it still keeps to its slow rate, or every pointer move on the
        // page would cost a frame nobody sees.
        const early = OFFSCREEN_TICK_MS - (time - lastDrawAt);
        if (early > vsync) {
          sleep(early);
          return;
        }
        // The observer can be late, or wrong (a page laid out after it looked,
        // a headless browser whose viewport is not the one shot): check for
        // ourselves now and then.
        if (inView(root.current)) onScreen.current = true;
        else {
          // Scrolled away: a couple of frames a second, drawn all the same, so
          // its state stays honest (a pastime asked for meanwhile still runs its
          // course) and an avatar that is in fact visible is never left stale.
          lastDrawAt = time;
          drawSafely(time);
          sleep(OFFSCREEN_TICK_MS);
          return;
        }
      }
      if (following || lastDrawAt === 0 || pacer.due(time, lastDrawAt, paceMs(), vsync)) {
        wake = false;
        // Two drawn frames are a whole number of refreshes apart: a finer measure of the display than back-to-back ones give.
        if (lastDrawAt !== 0) vsync = refinedInterval(vsync, lastDrawAt, time);
        lastDrawAt = time;
        drawSafely(time);
        const moveIn = animator.nextMoveIn;
        moveAt = moveIn > 0 && moveIn < Infinity ? now + moveIn + MOVE_MARGIN_MS : Infinity;
      }
      // Measure the display again every few seconds: the window may have moved to another screen.
      if (probing === 0 && time >= nextProbeAt) {
        probing = PROBE_FRAMES;
        probeGaps.length = 0;
        nextProbeAt = time + PROBE_EVERY_MS;
      }
      // The next frame: at the next refresh if it is to be drawn in, else after a sleep
      // through the ones that are not.
      const wait = probing > 0 || following ? 0 : pacer.sleepFor(lastDrawAt, paceMs(), vsync, now + (performance.now() - clock), time);
      if (wait > 0) sleepPaced(wait, animator.atRest && !wake);
      else request();
    };
    const start = () => {
      cancel();
      lastTime = 0;
      lastFrameAt = 0;
      lastDrawAt = 0;
      moveAt = Infinity;
      measuredAt = 0;
      meter.reset();
      wake = true;
      following = false;
      probing = PROBE_FRAMES;
      probeGaps.length = 0;
      if (!document.hidden) request();
    };
    start();
    wakeRef.current = wakeUp;
    const unsubscribe = engine.subscribe(wakeUp);
    document.addEventListener('visibilitychange', start);
    return () => {
      cancel();
      unsubscribe();
      if (wakeRef.current === wakeUp) wakeRef.current = null;
      document.removeEventListener('visibilitychange', start);
    };
    // Not `config`: its look reaches the animator in the effect above, and a
    // still avatar picks it up on its next tick. `portaled` is here because a
    // new root element needs the layer position and the cached values starting afresh.
  }, [animator, engine, world, paint, still, floating, portaled]);

  // Pointer position anywhere in the window, for the eyes and for staying awake.
  useEffect(() => {
    if (!trackCursor) return;
    const pointer = pointerRef.current;
    const onMove = (event: globalThis.PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
      wakeRef.current?.(false);
      const now = engine.now();
      if (now - pointer.lastActiveAt > 1_000) {
        pointer.lastActiveAt = now;
        engine.send({ type: 'user_active' });
      }
    };
    const onLeave = () => {
      pointer.inside = false;
      wakeRef.current?.(false);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      pointer.inside = false;
    };
  }, [engine, trackCursor]);

  // ── play: poke, pet, drag, flick ────────────────────────────────────────
  const press = useRef<{
    /** The pointer that pressed: a second finger landing on it is not this press. */
    id: number;
    x: number;
    y: number;
    dragging: boolean;
    lastX: number;
    lastY: number;
    lastT: number;
    vx: number;
    vy: number;
  } | null>(null);
  const stroke = useRef({ distance: 0, x: 0, y: 0, t: 0 });

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    // A second finger while the first is still down: the press stays the first one's.
    if (press.current && press.current.id !== event.pointerId) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is a nicety; dragging still works while the pointer stays over it.
    }
    press.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
      lastX: event.clientX,
      lastY: event.clientY,
      lastT: event.timeStamp,
      vx: 0,
      vy: 0,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!playful) return;
    wakeRef.current?.();
    const down = press.current;
    if (down) {
      if (down.id !== event.pointerId) return;
      const dx = event.clientX - down.x;
      const dy = event.clientY - down.y;
      if (!down.dragging && Math.hypot(dx, dy) > DRAG_START_PX) {
        down.dragging = true;
        if (floating) world.grab();
      }
      if (down.dragging) {
        if (floating) {
          // Free to go anywhere: it hangs from the pointer by its middle.
          world.dragTo(event.clientX, event.clientY + size / 2);
          animator.inputs.drag = { x: 0, y: 0 };
        } else {
          const scale = VIEW / size;
          const reach = Math.hypot(dx, dy) * scale;
          const limit = reach > DRAG_REACH ? DRAG_REACH / reach : 1;
          animator.inputs.drag = { x: dx * scale * limit, y: dy * scale * limit };
        }
        const dt = Math.max(1, event.timeStamp - down.lastT);
        down.vx = down.vx * 0.5 + ((event.clientX - down.lastX) / dt) * 0.5;
        down.vy = down.vy * 0.5 + ((event.clientY - down.lastY) / dt) * 0.5;
        down.lastX = event.clientX;
        down.lastY = event.clientY;
        down.lastT = event.timeStamp;
      }
      return;
    }
    // Hovering back and forth over it counts as petting.
    const s = stroke.current;
    if (event.timeStamp - s.t > 400) s.distance = 0;
    else s.distance += Math.hypot(event.clientX - s.x, event.clientY - s.y);
    s.x = event.clientX;
    s.y = event.clientY;
    s.t = event.timeStamp;
    if (s.distance > PET_STROKE_PX) {
      s.distance = PET_STROKE_PX / 2;
      engine.send({ type: 'pet' });
    }
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const down = press.current;
    // Only the pointer that pressed lets go of the press.
    if (!down || down.id !== event.pointerId) return;
    press.current = null;
    if (down.dragging) {
      // Let go of whatever has changed since the drag began: play switched off
      // half-way through must not leave it held in the air for good.
      animator.inputs.drag = null;
      const settled = !playful || event.timeStamp - down.lastT > 120;
      const vx = settled ? 0 : down.vx;
      const vy = settled ? 0 : down.vy;
      if (floating) world.release(vx * 1000, vy * 1000);
      if (playful && Math.hypot(vx, vy) > FLICK_SPEED) engine.send({ type: 'flick' });
      return;
    }
    if (!playful) return;
    if (event.altKey && config.behavior.superpowers) {
      engine.send({ type: 'superpower' });
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const dir = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    engine.send({ type: 'poke', dir });
  };

  const onPointerCancel = (event?: PointerEvent<HTMLDivElement>) => {
    if (event && press.current && press.current.id !== event.pointerId) return;
    press.current = null;
    animator.inputs.drag = null;
    if (floating) world.release(0, 0);
  };
  /** The press went somewhere it will not come back from (capture taken away): the same as it being called off. */
  const onLostPointerCapture = (event: PointerEvent<HTMLDivElement>) => {
    if (press.current) onPointerCancel(event);
  };

  const [menu, setMenu] = useState<{
    anchor: { left: number; top: number; width: number; height: number };
    at: { x: number; y: number };
    focusFirst: boolean;
  } | null>(null);

  /** The first choice when there is a conversation: it follows the phase, and one choice does the next thing. */
  const talkLabel = talking === 'idle' ? 'Talk' : talking === 'listening' ? 'Stop listening' : 'Stop answer';

  /** What the menu would hold right now, built-in choices first. */
  const menuActions = (at: { x: number; y: number }): MaruAction[] => {
    const builtIn: MaruAction[] = [];
    if (conversation) builtIn.push({ id: 'talk', label: talkLabel, onSelect: () => conversation.toggle() });
    if (onSideChat) builtIn.push({ id: 'chat', label: 'Open side chat', onSelect: onSideChat });
    if (playful && config.behavior.superpowers) {
      builtIn.push({ id: 'superpower', label: 'Play a superpower', onSelect: () => engine.send({ type: 'superpower' }) });
    }
    // "More…" is last, and a function is given it with the built-in ones, so the
    // host can keep it, move it or drop it.
    const more: MaruAction[] = onOpenMenu ? [{ id: 'more', label: 'More…', onSelect: () => onOpenMenu(at) }] : [];
    const list: readonly MaruAction[] = typeof actions === 'function' ? actions([...builtIn, ...more]) : [...builtIn, ...(actions ?? []), ...more];
    return list.slice(0, 12);
  };

  const openMenu = (at: { x: number; y: number }, focusFirst: boolean): boolean => {
    if (!actionMenu || !root.current) return false;
    const list = menuActions(at);
    if (list.length === 0) return false;
    // One choice is no choice: just do it, as a right-click always has.
    if (list.length === 1) {
      if (!list[0]!.disabled) list[0]!.onSelect();
      return true;
    }
    const rect = root.current.getBoundingClientRect();
    setMenu({ anchor: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, at, focusFirst });
    return true;
  };

  const closeMenu = useCallback((returnFocus: boolean) => {
    setMenu(null);
    // Without preventScroll, returning focus to an avatar scrolled away would jump the page to it.
    if (returnFocus) root.current?.focus({ preventScroll: true });
  }, []);

  const onContextMenu = (event: MouseEvent<HTMLDivElement>) => {
    // The press that asked for the menu (Ctrl+click on a Mac, a long press) is
    // not also a poke when it is let go.
    if (press.current) onPointerCancel();
    if (openMenu({ x: event.clientX, y: event.clientY }, false)) {
      event.preventDefault();
    } else if (onOpenMenu) {
      event.preventDefault();
      onOpenMenu({ x: event.clientX, y: event.clientY });
    } else if (playful && config.behavior.superpowers) {
      // No menu of the host's own here: a right-click asks for a superpower.
      event.preventDefault();
      engine.send({ type: 'superpower' });
    }
  };

  /**
   * Takes away what is on screen of an exchange, as a click on its bubble does: an answer still arriving is
   * called off, and a finished one is taken away. A host that drives the engine itself gets `talk_end`.
   */
  const endTalk = (): void => {
    if (snapshot.talk === 'speaking' && !snapshot.talkStreaming) engine.send({ type: 'hush' });
    else if (conversation) conversation.cancel();
    else engine.send({ type: 'talk_end' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onSideChat?.();
    } else if (event.key === ' ') {
      event.preventDefault();
      if (playful) engine.send({ type: 'poke' });
    } else if (event.key === 'Escape' && snapshot.talk !== null) {
      event.preventDefault();
      endTalk();
    } else if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      const rect = event.currentTarget.getBoundingClientRect();
      const at = { x: rect.left + rect.width / 2, y: rect.top };
      if (openMenu(at, true)) {
        event.preventDefault();
        return;
      }
      if (!onOpenMenu) return;
      event.preventDefault();
      onOpenMenu(at);
    }
  };

  const hint = onSideChat ? ' Press Enter to open a side chat.' : '';
  const soft = config.look.shading === 'soft';
  const layerStyle: CSSProperties = floating
    ? { position: 'fixed', left: 0, top: 0, zIndex: perch?.zIndex ?? 40, willChange: 'transform' }
    : {};

  // The drawing itself never changes shape, only its attributes, and those
  // are written straight to the DOM. Building it once means a re-render of
  // the host costs this component almost nothing.
  const drawing = useMemo(
    () => (
      <svg
        className="maru-svg"
        viewBox={`${-VIEW / 2} ${-VIEW / 2} ${VIEW} ${VIEW}`}
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
      >
        <style nonce={styleNonce}>{CSS}</style>
        <defs>
          <clipPath id={`${uid}-body`}>
            <path ref={node('clipPath')} />
          </clipPath>
          <clipPath id={`${uid}-lid`}>
            <rect ref={node('lid')} x={-VIEW} y={-100} width={VIEW * 2} height={200} />
          </clipPath>
          {/* Only used by the `soft` shading mode. */}
          <radialGradient id={`${uid}-soft`} cx="0.36" cy="0.28" r="0.8">
            <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
            <stop offset="0.38" stopColor="#fff" stopOpacity="0.06" />
            <stop offset="0.62" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.34" />
          </radialGradient>
        </defs>

        {/* Everything drawn, in one group, so a superpower can move the camera. */}
        <g ref={node('scene')}>
        <g className="maru-backdrop">
          {Array.from({ length: MAX_BACKDROP }, (_, i) => (
            <g key={i} ref={node(`backdrop-${i}`)} opacity={0} />
          ))}
        </g>
  
        <g ref={node('aura')} opacity={0}>
          <path ref={node('auraOuter')} className="maru-aura-outer" />
          <path ref={node('auraMid')} className="maru-aura-mid" />
          <path ref={node('auraInner')} className="maru-aura-inner" />
        </g>
  
        {Array.from({ length: MAX_RIPPLES }, (_, i) => (
          <circle key={i} ref={node(`ripple-${i}`)} className="maru-ripple" r={BODY_RADIUS} opacity={0} />
        ))}
        <ellipse ref={node('shadow')} className="maru-shadow" cx={0} cy={BODY_RADIUS + 0.9} rx={18} ry={2.6} />
  
        <g ref={node('ringsBack')}>
          <g transform={`rotate(${TOOL_RING.tiltDeg})`}>
            <path ref={node('toolRingBack')} className="maru-ring" d={halfEllipse(TOOL_RING, 1)} opacity={0} />
          </g>
          <g transform={`rotate(${SUBAGENT_RING.tiltDeg})`}>
            <path ref={node('subRingBack')} className="maru-ring" d={halfEllipse(SUBAGENT_RING, 1)} opacity={0} />
          </g>
          <DotPool register={node} layer="back" />
        </g>
  
        {/* The cloth behind the body: after the shadow and the rings, so the body covers it. */}
        {Array.from({ length: MAX_TRAILS }, (_, i) => (
          <path key={`trail-back-${i}`} ref={node(`trailBack-${i}`)} opacity={0} />
        ))}

        {/* What it wears on its back: over the cloth behind it, under the body. */}
        <g ref={node('behind')}>
          {Array.from({ length: MAX_BEHIND }, (_, i) => (
            <g key={i} ref={node(`behind-${i}`)} opacity={0} />
          ))}
        </g>

        <g ref={node('body')}>
          <path ref={node('shadePath')} className="maru-shade" />
          <g clipPath={`url(#${uid}-body)`}>
            <path ref={node('litPath')} className="maru-body" />
            <rect
              ref={node('highlight')}
              className="maru-highlight"
              x={-16}
              y={-17.6}
              width={9.6}
              height={4.8}
              rx={2.4}
              transform="rotate(-38 -11.2 -15.2)"
            />
            <g ref={node('blush')} className="maru-blush" opacity={0}>
              <ellipse ref={node('blushLeft')} rx={BLUSH.rx} ry={BLUSH.ry} />
              <ellipse ref={node('blushRight')} rx={BLUSH.rx} ry={BLUSH.ry} />
            </g>
          </g>
          <path
            ref={node('softPath')}
            fill={`url(#${uid}-soft)`}
            style={{ display: soft ? undefined : 'none' }}
          />
          {/* Its clothes: over the body's colour whatever the shading, cut to its outline, under a wash of colour and the face. */}
          <g clipPath={`url(#${uid}-body)`}>
            {Array.from({ length: MAX_CLOTHES }, (_, i) => (
              <g key={i} ref={node(`clothes-${i}`)} opacity={0} />
            ))}
          </g>
          <path ref={node('tintPath')} className="maru-tint" opacity={0} />
          <path ref={node('flashPath')} className="maru-flash" opacity={0} />
          <g ref={node('eyes')}>
            <g ref={node('eyeStrokes')} clipPath={`url(#${uid}-lid)`}>
              <path ref={node('eyeLeft')} className="maru-eye" />
              <path ref={node('eyeRight')} className="maru-eye" />
              {[0, 1, 2, 3].map((i) => (
                <circle key={i} ref={node(`shine-${i}`)} className="maru-shine" r={0} />
              ))}
            </g>
            <g ref={node('eyeGlyph-0')} opacity={0} />
            <g ref={node('eyeGlyph-1')} opacity={0} />
            <path ref={node('mouth')} className="maru-mouth" opacity={0} />
          </g>
          {Array.from({ length: MAX_WORN }, (_, i) => (
            <g key={i} ref={node(`worn-${i}`)} opacity={0} />
          ))}
        </g>
  
        {/* The cloth in front of the body and its face, and behind the props held beside it. */}
        {Array.from({ length: MAX_TRAILS }, (_, i) => (
          <path key={`trail-front-${i}`} ref={node(`trailFront-${i}`)} opacity={0} />
        ))}

        <g ref={node('held')}>
          {Array.from({ length: MAX_HELD }, (_, i) => (
            <g key={i} ref={node(`held-${i}`)} opacity={0} />
          ))}
        </g>
  
        <g ref={node('ringsFront')}>
          <g transform={`rotate(${TOOL_RING.tiltDeg})`}>
            <path ref={node('toolRingFront')} className="maru-ring" d={halfEllipse(TOOL_RING, 0)} opacity={0} />
          </g>
          <g transform={`rotate(${SUBAGENT_RING.tiltDeg})`}>
            <path ref={node('subRingFront')} className="maru-ring" d={halfEllipse(SUBAGENT_RING, 0)} opacity={0} />
          </g>
          <DotPool register={node} layer="front" />
        </g>
  
        <g ref={node('arcs')} className="maru-arcs">
          {Array.from({ length: MAX_ARCS }, (_, i) => (
            <path key={`glow-${i}`} ref={node(`arcGlow-${i}`)} className="maru-arc-glow" opacity={0} />
          ))}
          {Array.from({ length: MAX_ARCS }, (_, i) => (
            <path key={i} ref={node(`arc-${i}`)} className="maru-arc" opacity={0} />
          ))}
        </g>
  
        <g className="maru-emotes">
          {Array.from({ length: MAX_EMOTES }, (_, i) => (
            <g key={i} ref={node(`emote-${i}`)} opacity={0} />
          ))}
        </g>
        </g>
      </svg>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid, size, soft, styleNonce],
  );

  // With nothing left for a key to do it is an image; otherwise a button that can be reached.
  const operable = interactive || onSideChat !== undefined || onOpenMenu !== undefined || (actionMenu && actions !== undefined);
  const avatar = (
    <div
      ref={root}
      className={className ? `maru-root ${className}` : 'maru-root'}
      style={{ width: size, height: size, ...layerStyle, ...colorStyle, ...style }}
      role={operable ? 'button' : 'img'}
      tabIndex={operable ? 0 : undefined}
      aria-label={`${label}: ${describeSnapshot(snapshot)}.${hint}`}
      data-state={snapshot.state}
      data-reaction={snapshot.reaction ?? undefined}
      data-talk={snapshot.talk ?? undefined}
      data-powered={snapshot.powered || undefined}
      data-mood={snapshot.mood}
      data-eyes={config.look.eyeStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onLostPointerCapture}
      onPointerEnter={() => {
        animator.inputs.hover = playful;
        // The pointer coming over it wakes it; moving elsewhere only keeps it awake.
        if (interactive) engine.send({ type: 'wake' });
        wakeRef.current?.();
      }}
      onPointerLeave={() => {
        animator.inputs.hover = false;
        wakeRef.current?.();
      }}
      onDoubleClick={() => onSideChat?.()}
      onContextMenu={onContextMenu}
      onKeyDown={onKeyDown}
    >
      {drawing}
    </div>
  );

  /** Where the avatar's box is now, so an open menu can follow it. */
  const avatarBox = () => {
    const el = root.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  };

  const menuLayer = menu ? (
    <ActionMenu
      items={menuActions(menu.at)}
      anchor={menu.anchor}
      getAnchor={avatarBox}
      focusFirst={menu.focusFirst}
      still={still}
      colorStyle={colorStyle as CSSProperties}
      styleNonce={styleNonce}
      label={label}
      onClose={closeMenu}
    />
  ) : null;

  // What it is hearing, thinking or saying, over its head. An exchange has that spot first; what the host
  // says (`say`) comes back when the exchange ends, if it is still being said. The action menu takes the
  // spot while it is open, and the bubble comes back when the menu closes, if the words are still there.
  let bubble: ReactNode = null;
  if (mounted && !menu) {
    const shared = { getAnchor: avatarBox, still, colorStyle: colorStyle as CSSProperties, styleNonce };
    if (snapshot.talk === 'listening') {
      bubble = <SpeechBubble {...shared} text={snapshot.talkText || 'Listening…'} tone="muted" onDismiss={endTalk} />;
    } else if (snapshot.talk === 'thinking') {
      bubble = <SpeechBubble {...shared} text="" pending onDismiss={endTalk} />;
    } else if (snapshot.talk === 'speaking') {
      bubble = (
        <SpeechBubble
          {...shared}
          text={snapshot.talkText ?? ''}
          lines={6}
          wide
          follow={snapshot.talkStreaming}
          onDismiss={endTalk}
        />
      );
    } else if (speech && snapshot.speech !== null) {
      bubble = <SpeechBubble {...shared} text={snapshot.speech} onDismiss={() => engine.send({ type: 'hush' })} />;
    }
  }

  // Standing on the host's UI means living outside it, in a layer of its own.
  return (
    <>
      {portaled ? createPortal(avatar, document.body) : avatar}
      {announce && (
        <span role="status" aria-live="polite" style={VISUALLY_HIDDEN}>
          {spoken ? spoken.text + (spoken.turn ? ' ' : '') : ''}
        </span>
      )}
      {menuLayer}
      {bubble}
    </>
  );
}

export interface MaruSpriteProps {
  /** A built-in drawing. */
  kind?: SpriteKind;
  /** Or a prop of your own, fitted the way the avatar holds it. */
  prop?: PropDef;
  /** Width and height in CSS pixels. */
  size?: number;
  /** Draw the body underneath: for wearables, which are drawn to sit on it. */
  onBody?: boolean;
  /**
   * Draw it as it is worn in that slot of the wardrobe: on the body, where
   * that slot puts it (clothes cut to the body, a thing for its back behind
   * it). For a wardrobe picker.
   */
  slot?: WearSlot;
  /** Zoom in on the drawing so it fills the box: for icons, whatever the drawing's own size. */
  fill?: boolean;
  palette?: PaletteId;
  colors?: Partial<AvatarColors>;
  /** See `MaruProps.styleNonce`. */
  styleNonce?: string;
  className?: string;
}

/**
 * Where a still drawing sits when it is shown as worn: the box to frame, how
 * the drawing is placed in it, and whether it is cut to the body or drawn
 * behind it. The numbers match how the animator wears each slot at rest.
 */
function wornPlace(slot: WearSlot, kind: string | undefined): { view: string; transform?: string; clip: boolean; behind: boolean } {
  const info = wearInfo(kind);
  switch (slot) {
    case 'face':
      return { view: '-30 -30 60 60', transform: 'translate(0 -2.5) scale(1.18)', clip: info.wraps === true, behind: false };
    case 'body':
      return { view: '-30 -30 60 60', clip: true, behind: false };
    case 'back':
      return { view: '-52 -62 104 94', clip: false, behind: true };
    default:
      return { view: '-36 -60 72 90', clip: false, behind: false };
  }
}

/**
 * One drawing on its own, in the avatar's colours: for a wardrobe picker, a
 * settings preview, or a legend of what the props mean.
 */
export function MaruSprite({
  kind,
  prop,
  size = 48,
  onBody = false,
  slot,
  fill = false,
  palette,
  colors,
  styleNonce,
  className,
}: MaruSpriteProps) {
  const clipId = useId();
  const merged: Partial<AvatarColors> = { ...paletteNamed(palette), ...colors };
  const vars: Record<string, string> = {};
  for (const key of Object.keys(merged) as (keyof AvatarColors)[]) {
    const value = merged[key];
    if (value) vars[COLOR_VARIABLES[key]] = value;
  }
  const worn = slot ? wornPlace(slot, kind) : null;
  const view = worn ? worn.view : onBody ? '-36 -52 72 82' : '-30 -30 60 60';
  const svgRef = useRef<SVGSVGElement>(null);
  const drawnRef = useRef<SVGGElement>(null);
  useBrowserLayoutEffect(() => {
    if (!fill || !svgRef.current || !drawnRef.current) return;
    try {
      const b = drawnRef.current.getBBox();
      if (b.width <= 0 || b.height <= 0) return;
      // Square, centred, with room for the outline.
      const side = Math.max(b.width, b.height) * 1.12 + 2;
      svgRef.current.setAttribute(
        'viewBox',
        `${b.x + b.width / 2 - side / 2} ${b.y + b.height / 2 - side / 2} ${side} ${side}`,
      );
    } catch {
      // Not laid out (a test DOM): keep the usual box.
    }
  }, [fill, kind, prop]);
  const fit = prop ? fitProp(prop) : null;
  const shapes: readonly (Shape | PropShape)[] = prop ? prop.shapes.slice(0, MAX_PROP_SHAPES) : kind ? ((SPRITES as Partial<Record<string, readonly Shape[]>>)[kind] ?? []) : [];
  return (
    <span
      className={className ? `maru-root ${className}` : 'maru-root'}
      style={{ width: size, height: size, cursor: 'default', ...(vars as CSSProperties) }}
    >
      <svg ref={svgRef} className="maru-svg" viewBox={view} width={size} height={size} aria-hidden="true" focusable="false">
        <style nonce={styleNonce}>{CSS}</style>
        {worn?.clip && (
          <clipPath id={clipId}>
            <circle r={BODY_RADIUS} />
          </clipPath>
        )}
        {(onBody || worn) && !worn?.behind && <circle className="maru-body" r={BODY_RADIUS} />}
        <g clipPath={worn?.clip ? `url(#${clipId})` : undefined}>
          <g ref={drawnRef} transform={worn ? worn.transform : fit ? `scale(${fit.k}) translate(${-fit.ox} ${-fit.oy})` : undefined}>
            {shapes.map((shape, index) => (
              <path
                key={index}
                d={shape.d}
                style={{
                  fill: paintOf(shape.fill),
                  stroke: paintOf(shape.stroke),
                  strokeWidth: shape.width ?? 0,
                  opacity: shape.opacity ?? 1,
                }}
              />
            ))}
          </g>
        </g>
        {worn?.behind && <circle className="maru-body" r={BODY_RADIUS} />}
      </svg>
    </span>
  );
}

/**
 * Creates one engine for the lifetime of the component that calls it.
 *
 * With `persistKey`, its inner life (its mood, how tired it is, whether it
 * has said hello today) is kept in `localStorage` under that key, so it is
 * the same character after a restart. Without it, it starts fresh each time.
 */
export function useAvatarEngine(options?: EngineOptions & { persistKey?: string }): AvatarEngine {
  const key = options?.persistKey;
  const givenLife = options?.life !== undefined;
  const [engine] = useState(() => {
    const { persistKey, ...rest } = options ?? {};
    void persistKey;
    return createAvatarEngine(rest);
  });
  // The life kept under the key is taken up before the first paint rather
  // than while rendering: the server has no storage, so reading it during a
  // hydrating render would disagree with the HTML it sent. And again when the
  // key changes (a user who loads late), so the life kept under the new key
  // is carried on with, not written over by this one.
  //
  // Its life is put away under the key in this effect's cleanup, not a later
  // one: that runs before the next key's life is taken up, so the old key
  // keeps its own life rather than being given the new key's, and before a
  // component that takes over the same key in the same update reads it.
  useBrowserLayoutEffect(() => {
    if (!key || typeof window === 'undefined') return;
    if (!givenLife) {
      const stored = readStored(key);
      if (stored) engine.send({ type: 'life', set: stored as Partial<AvatarLife> });
    }
    return () => saveLife(engine, key);
  }, [engine, key, givenLife]);
  useEffect(() => {
    if (!key || typeof window === 'undefined') return;
    const save = () => saveLife(engine, key);
    const timer = window.setInterval(save, 15_000);
    window.addEventListener('pagehide', save);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [engine, key]);
  return engine;
}

/**
 * The shape of what is stored under a persist key. Records written before this
 * had no version, and count as version 1. Bump it with a migration when the shape changes.
 */
const LIFE_STORAGE_VERSION = 1;

/** Whatever was saved under the key. The engine makes sense of it, or ignores it. */
function readStored(key: string | undefined): Record<string, unknown> | undefined {
  if (!key || typeof window === 'undefined') return undefined;
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(key) ?? 'null');
    if (!stored || typeof stored !== 'object') return undefined;
    const life = { ...(stored as Record<string, unknown>) };
    // Written by a version this code does not know: half-understood, so ignored rather than guessed at.
    if (life.v !== undefined && life.v !== LIFE_STORAGE_VERSION) return undefined;
    delete life.v;
    // Age it by the time it was put away, so yesterday's tiredness has slept off.
    const { savedAt, spirits, stress, fatigue } = life;
    delete life.savedAt;
    if (
      typeof savedAt === 'number' &&
      typeof spirits === 'number' &&
      typeof stress === 'number' &&
      typeof fatigue === 'number' &&
      [savedAt, spirits, stress, fatigue].every(Number.isFinite)
    ) {
      const aged = { spirits, stress, fatigue, turns: 0, greeted: null };
      ageStoredLife(aged, Date.now() - savedAt);
      life.spirits = aged.spirits;
      life.stress = aged.stress;
      life.fatigue = aged.fatigue;
    }
    return life;
  } catch {
    return undefined;
  }
}

function saveLife(engine: AvatarEngine, key: string): void {
  writeStored(key, { ...engine.getLife(), v: LIFE_STORAGE_VERSION, savedAt: Date.now() });
}

function writeStored(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: it simply starts fresh next time.
  }
}

// ── painting ────────────────────────────────────────────────────────────────

/** The SVG nodes a frame is painted into, by name. */
export type PaintNodes = Record<string, SVGElement | null>;

/**
 * What was last painted, so unchanged parts cost nothing. Numbers are
 * remembered raw: a part whose numbers are exactly what they were is skipped
 * before any text is built, which is most of a frame at rest.
 */
interface PaintCache {
  tone: string;
  pastime: string | null;
  superpower: string | null;
  tintAmount: number;
  tintPaint: string;
  eyePaint: string | null;
  bodyOpacity: number;
  /** The camera's transform, as last written, and the numbers it was built from. */
  camera: string;
  cameraAt: [zoom: number, rot: number, x: number, y: number];
  /**
   * Not a record but an input: the avatar's size in pixels and the size its
   * superpowers were framed for, set before painting so a wide shot can be
   * fitted to a small avatar (see `stageZoom`). 0 leaves the camera as framed.
   */
  size: number;
  stage: number;
  path: string;
  aura: boolean;
  /** `translate(x y)` for the body's position, rebuilt when it moves. */
  shift: string;
  arcs: number;
  /** How many sprites each layer showed last frame: slots past that are already hidden. */
  shown: Record<'backdrop' | 'worn' | 'clothes' | 'behind' | 'held' | 'emotes', number>;
  /** How many cloth slots were given last frame: the ones past that are already hidden. */
  trailsShown: number;
  /** Per sprite slot: what its children were built for, and whether it is showing. */
  identity: (string | null)[];
  visible: Uint8Array;
  /** Per dot: 0 hidden, 1 showing. */
  dots: Uint8Array;
  nums: Float64Array;
}

// Groups of up to eight remembered numbers.
const G_BODY = 0;
const G_FLASH = 1;
const G_LIT = 2;
const G_HIGHLIGHT = 3;
const G_BLUSH = 4;
const G_EYES = 5;
const G_EYE_WIDTH = 6;
const G_MOUTH = 7;
const G_SHINE = 8; // four
const G_SHIFT = 12;
const G_SHADOW = 13;
const G_RINGS = 14;
const G_RIPPLE = 15; // MAX_RIPPLES
const G_DOT = G_RIPPLE + MAX_RIPPLES;
const DOT_SLOTS = MAX_TOOL_ELECTRONS * (1 + TRAIL_GHOSTS) + MAX_SUBAGENT_ELECTRONS;
const G_SPRITE = G_DOT + DOT_SLOTS;

// Sprite slots, in one numbering.
const S_GLYPH = 0;
const S_BACKDROP = S_GLYPH + 2;
const S_WORN = S_BACKDROP + MAX_BACKDROP;
const S_CLOTHES = S_WORN + MAX_WORN;
const S_BEHIND = S_CLOTHES + MAX_CLOTHES;
const S_HELD = S_BEHIND + MAX_BEHIND;
const S_EMOTE = S_HELD + MAX_HELD;
const SPRITE_SLOTS = S_EMOTE + MAX_EMOTES;

/** The node names, built once rather than every frame. */
const names = (prefix: string, count: number): readonly string[] => Array.from({ length: count }, (_, i) => `${prefix}-${i}`);
const GLYPH_NODES = names('eyeGlyph', 2);
const SHINE_NODES = names('shine', 4);
const BACKDROP_NODES = names('backdrop', MAX_BACKDROP);
const WORN_NODES = names('worn', MAX_WORN);
const CLOTHES_NODES = names('clothes', MAX_CLOTHES);
const BEHIND_NODES = names('behind', MAX_BEHIND);
const HELD_NODES = names('held', MAX_HELD);
const EMOTE_NODES = names('emote', MAX_EMOTES);
const TRAIL_BACK_NODES = names('trailBack', MAX_TRAILS);
const TRAIL_FRONT_NODES = names('trailFront', MAX_TRAILS);
const RIPPLE_NODES = names('ripple', MAX_RIPPLES);
const ARC_NODES = names('arc', MAX_ARCS);
const ARC_GLOW_NODES = names('arcGlow', MAX_ARCS);
const DOT_NODES = {
  tool: { front: names('tool-front', MAX_TOOL_ELECTRONS), back: names('tool-back', MAX_TOOL_ELECTRONS) },
  trail: {
    front: names('trail-front', MAX_TOOL_ELECTRONS * TRAIL_GHOSTS),
    back: names('trail-back', MAX_TOOL_ELECTRONS * TRAIL_GHOSTS),
  },
  sub: { front: names('sub-front', MAX_SUBAGENT_ELECTRONS), back: names('sub-back', MAX_SUBAGENT_ELECTRONS) },
} as const;

export function createPaintCache(): PaintCache {
  return {
    size: 0,
    stage: 0,
    cameraAt: [Number.NaN, 0, 0, 0],
    tone: '',
    pastime: null,
    superpower: null,
    tintAmount: Number.NaN,
    tintPaint: '',
    eyePaint: null,
    bodyOpacity: Number.NaN,
    camera: '',
    path: '',
    aura: false,
    shift: '',
    arcs: -1,
    shown: { backdrop: MAX_BACKDROP, worn: MAX_WORN, clothes: MAX_CLOTHES, behind: MAX_BEHIND, held: MAX_HELD, emotes: MAX_EMOTES },
    trailsShown: 0,
    identity: Array.from({ length: SPRITE_SLOTS }, () => null),
    visible: new Uint8Array(SPRITE_SLOTS).fill(1),
    dots: new Uint8Array(DOT_SLOTS).fill(1),
    nums: new Float64Array((G_SPRITE + SPRITE_SLOTS) * 8).fill(Number.NaN),
  };
}

/** Whether any of these numbers differ from last time; remembers them if so. */
function changed(nums: Float64Array, group: number, a: number, b = 0, c = 0, d = 0): boolean {
  const i = group * 8;
  if (nums[i] === a && nums[i + 1] === b && nums[i + 2] === c && nums[i + 3] === d) return false;
  nums[i] = a;
  nums[i + 1] = b;
  nums[i + 2] = c;
  nums[i + 3] = d;
  return true;
}

function changed8(
  nums: Float64Array,
  group: number,
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
  g: number,
  h: number,
): boolean {
  const i = group * 8;
  if (
    nums[i] === a && nums[i + 1] === b && nums[i + 2] === c && nums[i + 3] === d &&
    nums[i + 4] === e && nums[i + 5] === f && nums[i + 6] === g && nums[i + 7] === h
  ) {
    return false;
  }
  nums[i] = a;
  nums[i + 1] = b;
  nums[i + 2] = c;
  nums[i + 3] = d;
  nums[i + 4] = e;
  nums[i + 5] = f;
  nums[i + 6] = g;
  nums[i + 7] = h;
  return true;
}

/** Reused for the symbol drawn in place of each eye. */
const GLYPHS: [SpriteFrame, SpriteFrame] = [
  { kind: 'eyeStar', x: 0, y: 0, scale: 1, rot: 0, opacity: 0 },
  { kind: 'eyeStar', x: 0, y: 0, scale: 1, rot: 0, opacity: 0 },
];

/**
 * Write one frame into the drawing. Kept outside the component so it can be
 * driven and measured without a frame loop (see bench/).
 * @internal
 */
export function paintFrame(rootEl: HTMLElement, el: PaintNodes, seen: PaintCache, frame: Frame): void {
  const v = seen.nums;
  if (frame.tone !== seen.tone) {
    seen.tone = frame.tone;
    rootEl.dataset.tone = frame.tone;
  }
  if (frame.pastime !== seen.pastime) {
    seen.pastime = frame.pastime;
    if (frame.pastime) rootEl.dataset.pastime = frame.pastime;
    else delete rootEl.dataset.pastime;
  }

  // The silhouette never rotates: tilting turns the face, and it squashes
  // straight down onto the perch.
  if (changed(v, G_BODY, frame.bodyX, frame.bodyY, frame.bodySx, frame.bodySy)) {
    set(
      el.body,
      'transform',
      `translate(${n(frame.bodyX)} ${n(frame.bodyY + BODY_RADIUS)}) ` +
        `scale(${n(frame.bodySx)} ${n(frame.bodySy)}) translate(0 ${-BODY_RADIUS})`,
    );
  }
  if (frame.bodyPath !== seen.path) {
    seen.path = frame.bodyPath;
    set(el.shadePath, 'd', frame.bodyPath);
    set(el.clipPath, 'd', frame.bodyPath);
    set(el.litPath, 'd', frame.bodyPath);
    set(el.softPath, 'd', frame.bodyPath);
    set(el.flashPath, 'd', frame.bodyPath);
    set(el.tintPath, 'd', frame.bodyPath);
  }
  // A superpower may wash the body in a colour, or fade it out altogether.
  const tint = frame.tint;
  const tintAmount = tint ? tint.amount : 0;
  if (tintAmount !== seen.tintAmount || (tint !== null && tint.paint !== seen.tintPaint)) {
    seen.tintAmount = tintAmount;
    if (tint !== null && tint.paint !== seen.tintPaint) {
      seen.tintPaint = tint.paint;
      const path = el.tintPath as SVGElement | null | undefined;
      if (path) path.style.fill = PAINT[tint.paint] ?? PAINT.paper;
    }
    set(el.tintPath, 'opacity', n(tintAmount));
  }
  // A superpower may give it eyes of another colour for a while.
  if (frame.eyePaint !== seen.eyePaint) {
    seen.eyePaint = frame.eyePaint;
    const eyes = el.eyes as SVGElement | null | undefined;
    if (eyes) {
      if (frame.eyePaint) eyes.style.setProperty('--mr-eye', PAINT[frame.eyePaint] ?? PAINT.paper);
      else eyes.style.removeProperty('--mr-eye');
    }
  }
  if (frame.bodyOpacity !== seen.bodyOpacity) {
    seen.bodyOpacity = frame.bodyOpacity;
    set(el.body, 'opacity', n(frame.bodyOpacity));
    // What is on its back goes with it.
    set(el.behind, 'opacity', n(frame.bodyOpacity));
  }
  // A superpower may pull the camera back, push it in, lean it or shake it.
  const cam = frame.camera;
  if (!cam) {
    if (seen.camera !== '') {
      seen.camera = '';
      seen.cameraAt[0] = Number.NaN;
      set(el.scene, 'transform', '');
    }
  } else {
    const zoom = stageZoom(cam.zoom, seen.size, seen.stage);
    const at = seen.cameraAt;
    // Unchanged numbers: nothing to build or write.
    if (zoom !== at[0] || cam.rot !== at[1] || cam.x !== at[2] || cam.y !== at[3]) {
      at[0] = zoom;
      at[1] = cam.rot;
      at[2] = cam.x;
      at[3] = cam.y;
      // Pinned at the ground: the line it stands on stays on the host's ledge
      // whatever the zoom, so a wide shot never floats and a close-up never
      // sinks into the composer; the picture grows and shrinks upward from it.
      const camera =
        `translate(0 ${BODY_RADIUS}) scale(${zoom.toFixed(4)}) rotate(${n(cam.rot)}) ` +
        `translate(${n(-cam.x)} ${n(-BODY_RADIUS - cam.y)})`;
      if (camera !== seen.camera) {
        seen.camera = camera;
        set(el.scene, 'transform', camera);
      }
    }
  }
  if (frame.superpower !== seen.superpower) {
    seen.superpower = frame.superpower;
    if (frame.superpower) rootEl.dataset.superpower = frame.superpower;
    else delete rootEl.dataset.superpower;
  }
  // An impact frame: the whole body goes white for an instant.
  if (changed(v, G_FLASH, frame.flash)) set(el.flashPath, 'opacity', n(frame.flash));
  // Flat shading: the lit copy slides over the shade tone, leaving a crescent.
  if (changed(v, G_LIT, frame.shadeX, frame.shadeY, frame.lit)) {
    set(el.litPath, 'transform', `translate(${n(frame.shadeX)} ${n(frame.shadeY)}) scale(${n(frame.lit)})`);
  }
  if (changed(v, G_HIGHLIGHT, frame.highlight)) set(el.highlight, 'opacity', n(frame.highlight));
  if (changed(v, G_BLUSH, frame.blushX, frame.blushSpread, frame.blushY, frame.blush)) {
    set(el.blushLeft, 'cx', n(frame.blushX - frame.blushSpread));
    set(el.blushRight, 'cx', n(frame.blushX + frame.blushSpread));
    set(el.blushLeft, 'cy', n(frame.blushY));
    set(el.blushRight, 'cy', n(frame.blushY));
    set(el.blush, 'opacity', n(frame.blush));
  }

  // Eyes: the usual strokes, or a symbol in their place.
  const glyph = frame.eyeGlyph;
  const strokes = glyph ? 1 - glyph.amount : 1;
  if (changed(v, G_EYES, frame.bodyRot, frame.lidY, strokes)) {
    set(el.eyes, 'transform', `rotate(${n(frame.bodyRot)})`);
    set(el.lid, 'y', n(frame.lidY));
    set(el.eyeStrokes, 'opacity', n(strokes));
  }
  // The animator hands back the same text while an eye has not moved, so these are cheap.
  set(el.eyeLeft, 'd', frame.eyes[0].d);
  set(el.eyeRight, 'd', frame.eyes[1].d);
  if (changed(v, G_EYE_WIDTH, frame.eyes[0].width, frame.eyes[1].width)) {
    set(el.eyeLeft, 'stroke-width', n(frame.eyes[0].width));
    set(el.eyeRight, 'stroke-width', n(frame.eyes[1].width));
  }
  for (let i = 0; i < 2; i++) {
    let sprite: SpriteFrame | null = null;
    if (glyph) {
      const centre = frame.eyeCenters[i as 0 | 1];
      sprite = GLYPHS[i as 0 | 1];
      sprite.kind = glyph.kind;
      sprite.x = centre.x;
      sprite.y = centre.y;
      sprite.scale = glyph.scale;
      sprite.rot = glyph.rot;
      sprite.opacity = glyph.amount;
    }
    paintSprite(el[GLYPH_NODES[i] as string], seen, S_GLYPH + i, sprite);
  }
  set(el.mouth, 'd', frame.mouth.d);
  if (changed(v, G_MOUTH, frame.mouth.opacity)) set(el.mouth, 'opacity', n(frame.mouth.opacity));
  for (let i = 0; i < 4; i++) {
    const glint = frame.eyeShine[i];
    const r = glint ? Math.max(0, glint.r) : 0;
    if (!changed(v, G_SHINE + i, r, glint ? glint.x : 0, glint ? glint.y : 0, glint ? 1 : 0)) continue;
    const dot = el[SHINE_NODES[i] as string];
    set(dot, 'r', n(r));
    if (glint) {
      set(dot, 'cx', n(glint.x));
      set(dot, 'cy', n(glint.y));
    }
  }

  if (changed(v, G_SHIFT, frame.bodyX, frame.bodyY)) {
    seen.shift = `translate(${n(frame.bodyX)} ${n(frame.bodyY)})`;
    set(el.ringsBack, 'transform', seen.shift);
    set(el.ringsFront, 'transform', seen.shift);
    set(el.arcs, 'transform', seen.shift);
    // Not the held layer: hands and props already carry the body's position.
  }
  if (changed(v, G_SHADOW, frame.bodyX, frame.shadowScale, frame.shadowOpacity)) {
    set(el.shadow, 'transform', `translate(${n(frame.bodyX)} 0) scale(${n(frame.shadowScale)} 1)`);
    set(el.shadow, 'opacity', n(0.2 * frame.shadowOpacity));
  }

  // The power-up flames.
  const lit = frame.aura.opacity > 0.01;
  if (lit || seen.aura) {
    seen.aura = lit;
    set(el.aura, 'transform', seen.shift);
    set(el.aura, 'opacity', n(frame.aura.opacity));
    if (lit) {
      set(el.auraOuter, 'd', frame.aura.outer);
      set(el.auraMid, 'd', frame.aura.mid);
      set(el.auraInner, 'd', frame.aura.inner);
    }
  }
  // Lightning: nothing to do while there is none and there was none.
  if (frame.arcs.length > 0 || seen.arcs !== 0) {
    seen.arcs = frame.arcs.length;
    for (let i = 0; i < MAX_ARCS; i++) {
      const arc = frame.arcs[i];
      const glow = el[ARC_GLOW_NODES[i] as string];
      const bolt = el[ARC_NODES[i] as string];
      set(glow, 'opacity', arc ? '1' : '0');
      set(bolt, 'opacity', arc ? '1' : '0');
      if (arc) {
        set(glow, 'd', arc);
        set(bolt, 'd', arc);
      }
    }
  }
  seen.shown.backdrop = paintLayer(el, seen, BACKDROP_NODES, S_BACKDROP, frame.backdrop, seen.shown.backdrop);

  if (changed(v, G_RINGS, frame.toolRingOpacity, frame.subagentRingOpacity)) {
    set(el.toolRingBack, 'opacity', n(frame.toolRingOpacity * 0.5));
    set(el.toolRingFront, 'opacity', n(frame.toolRingOpacity));
    set(el.subRingBack, 'opacity', n(frame.subagentRingOpacity * 0.5));
    set(el.subRingFront, 'opacity', n(frame.subagentRingOpacity));
  }
  paintDots(el, seen, DOT_NODES.tool, frame.tools, 0);
  paintDots(el, seen, DOT_NODES.trail, frame.toolTrails, MAX_TOOL_ELECTRONS);
  paintDots(el, seen, DOT_NODES.sub, frame.subagents, MAX_TOOL_ELECTRONS * (1 + TRAIL_GHOSTS));

  for (let i = 0; i < MAX_RIPPLES; i++) {
    const ripple = frame.ripples[i];
    if (!changed(v, G_RIPPLE + i, ripple ? ripple.opacity : 0, ripple ? ripple.r : -1)) continue;
    const ring = el[RIPPLE_NODES[i] as string];
    set(ring, 'opacity', n(ripple ? ripple.opacity : 0));
    if (ripple) set(ring, 'r', n(ripple.r));
  }

  seen.shown.worn = paintLayer(el, seen, WORN_NODES, S_WORN, frame.worn, seen.shown.worn);
  seen.shown.clothes = paintLayer(el, seen, CLOTHES_NODES, S_CLOTHES, frame.clothes, seen.shown.clothes);
  seen.shown.behind = paintLayer(el, seen, BEHIND_NODES, S_BEHIND, frame.behind, seen.shown.behind);
  seen.shown.held = paintLayer(el, seen, HELD_NODES, S_HELD, frame.held, seen.shown.held);
  seen.shown.emotes = paintLayer(el, seen, EMOTE_NODES, S_EMOTE, frame.emotes, seen.shown.emotes);
  paintTrails(el, seen, frame.trails, frame.trailsOpacity);
}

/**
 * The cloth the look wears. Each slot is drawn in the layer it asks for and hidden in the other.
 * Slots past this frame's and last frame's are already hidden, so they are not visited.
 */
function paintTrails(el: PaintNodes, seen: PaintCache, trails: readonly TrailFrame[], opacity: number): void {
  const upTo = Math.min(MAX_TRAILS, Math.max(trails.length, seen.trailsShown));
  seen.trailsShown = trails.length;
  for (let i = 0; i < upTo; i++) {
    const trail = i < trails.length ? trails[i] : undefined;
    const live = trail !== undefined && trail.shown ? trail : null;
    paintTrail(el[TRAIL_BACK_NODES[i] as string], live !== null && live.layer === 'back' ? live : null, opacity);
    paintTrail(el[TRAIL_FRONT_NODES[i] as string], live !== null && live.layer === 'front' ? live : null, opacity);
  }
}

/** One cloth path: its shape, paints and outline weight, or hidden when there is nothing to show. */
function paintTrail(node: SVGElement | null | undefined, trail: TrailFrame | null, opacity: number): void {
  if (!node) return;
  if (trail === null || opacity <= 0.01) {
    set(node, 'opacity', '0');
    return;
  }
  set(node, 'd', trail.d);
  set(node, 'opacity', opacity >= 0.99 ? '1' : n(opacity));
  setStyle(node, 'fill', paintOf(trail.fill ?? undefined));
  setStyle(node, 'stroke', paintOf(trail.stroke ?? undefined));
  set(node, 'stroke-width', n(trail.width));
}

/** A CSS property of an element, set only when it changed: the same cache as the attributes. */
function setStyle(el: SVGElement, prop: 'fill' | 'stroke', value: string): void {
  let seen = written.get(el);
  if (!seen) {
    seen = {};
    written.set(el, seen);
  }
  const key = `style.${prop}`;
  if (seen[key] === value) return;
  seen[key] = value;
  el.style[prop] = value;
}

/**
 * One layer of sprite slots. Slots past both this frame's sprites and last
 * frame's are already hidden, so they are not visited. Returns how many were given.
 */
function paintLayer(
  el: PaintNodes,
  seen: PaintCache,
  nodes: readonly string[],
  first: number,
  sprites: readonly SpriteFrame[],
  before: number,
): number {
  const count = Math.min(nodes.length, sprites.length);
  const upTo = Math.min(nodes.length, Math.max(count, before));
  for (let i = 0; i < upTo; i++) paintSprite(el[nodes[i] as string], seen, first + i, i < count ? (sprites[i] ?? null) : null);
  return count;
}

// ── ledges ──────────────────────────────────────────────────────────────────

/** Whether an element is on screen or within the observer's margin of it. A layout read: only for the slow off-screen check. */
function inView(el: Element | null): boolean {
  if (!el || typeof window === 'undefined') return true;
  const rect = el.getBoundingClientRect();
  const margin = 160;
  return (
    rect.bottom >= -margin &&
    rect.right >= -margin &&
    rect.top <= window.innerHeight + margin &&
    rect.left <= window.innerWidth + margin
  );
}

function resolve(target: ElementLike): Element | null {
  if (!target) return null;
  return target instanceof Element ? target : target.current;
}

/** The top edges the avatar may stand on right now. */
function readLedges(
  perch: AvatarPerch,
  size: number,
  ids: WeakMap<Element, string>,
  counter: { current: number },
): Ledge[] {
  const ledges: Ledge[] = [];
  const add = (el: Element | null, id?: string) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Too thin, too narrow or not laid out: nothing to stand on.
    if (rect.height < 2 || rect.width < size) return;
    let ledgeId = id ?? ids.get(el);
    if (!ledgeId) {
      ledgeId = `ledge-${counter.current++}`;
      ids.set(el, ledgeId);
    }
    ledges.push({ id: ledgeId, left: rect.left, right: rect.right, top: rect.top });
  };
  add(resolve(perch.home), 'home');
  const stack = resolve(perch.stack);
  if (stack) for (const child of Array.from(stack.children)) add(child);
  for (const ledge of perch.ledges ?? []) add(resolve(ledge));
  return ledges;
}

// ── drawing ─────────────────────────────────────────────────────────────────

type Register = (name: string) => (el: SVGElement | null) => void;

/** A fixed pool of dots for one depth layer, positioned every frame. */
function DotPool({ register, layer }: { register: Register; layer: 'back' | 'front' }) {
  const pool = (kind: string, count: number, className: string) =>
    Array.from({ length: count }, (_, i) => (
      <circle
        key={`${kind}-${i}`}
        ref={register(`${kind}-${layer}-${i}`)}
        className={className}
        r={0}
        opacity={0}
      />
    ));
  return (
    <>
      {pool('trail', MAX_TOOL_ELECTRONS * TRAIL_GHOSTS, 'maru-electron')}
      {pool('tool', MAX_TOOL_ELECTRONS, 'maru-electron')}
      {pool('sub', MAX_SUBAGENT_ELECTRONS, 'maru-satellite')}
    </>
  );
}

function paintDots(
  el: PaintNodes,
  seen: PaintCache,
  nodes: { front: readonly string[]; back: readonly string[] },
  frames: readonly ElectronFrame[],
  first: number,
): void {
  const v = seen.nums;
  for (let i = 0; i < nodes.front.length; i++) {
    const frame = frames[i];
    const slot = first + i;
    if (!frame) {
      // Already hidden: nothing to write.
      if (seen.dots[slot] === 0) continue;
      seen.dots[slot] = 0;
      v[(G_DOT + slot) * 8] = Number.NaN;
      set(el[nodes.front[i] as string], 'opacity', '0');
      set(el[nodes.back[i] as string], 'opacity', '0');
      continue;
    }
    seen.dots[slot] = 1;
    const r = Math.max(0, frame.r);
    if (!changed8(v, G_DOT + slot, frame.x, frame.y, r, frame.opacity, frame.front ? 1 : 0, frame.failed ? 1 : 0, 0, 0)) continue;
    const front = el[nodes.front[i] as string];
    const back = el[nodes.back[i] as string];
    const shown = frame.front ? front : back;
    set(frame.front ? back : front, 'opacity', '0');
    if (!shown) continue;
    set(shown, 'cx', n(frame.x));
    set(shown, 'cy', n(frame.y));
    set(shown, 'r', n(r));
    set(shown, 'opacity', n(frame.opacity));
    set(shown, 'data-failed', frame.failed ? 'true' : 'false');
  }
}

/** Each named paint is a CSS variable set on the root. */
const PAINT = {
  ink: 'var(--mr-ink)',
  outline: 'var(--mr-outline)',
  paper: 'var(--mr-paper)',
  body: 'var(--mr-fill)',
  shade: 'var(--mr-shade)',
  eye: 'var(--mr-eye)',
  attention: 'var(--mr-attention)',
  error: 'var(--mr-error)',
  spark: 'var(--mr-spark)',
  love: 'var(--mr-love)',
  drop: 'var(--mr-drop)',
  wear: 'var(--mr-wear)',
  wearShade: 'var(--mr-wear-shade)',
  wearAccent: 'var(--mr-wear-accent)',
  power: 'var(--mr-power)',
  powerCore: 'var(--mr-power-core)',
  wood: 'var(--mr-wood)',
  woodLight: 'var(--mr-wood-light)',
  metal: 'var(--mr-metal)',
  metalShade: 'var(--mr-metal-shade)',
  leaf: 'var(--mr-leaf)',
  glass: 'var(--mr-glass)',
  visor: 'var(--mr-visor)',
  mouth: 'var(--mr-mouth)',
  fxRed: 'var(--mr-fx-red)',
  fxOrange: 'var(--mr-fx-orange)',
  fxGold: 'var(--mr-fx-gold)',
  fxGreen: 'var(--mr-fx-green)',
  fxCyan: 'var(--mr-fx-cyan)',
  fxBlue: 'var(--mr-fx-blue)',
  fxPurple: 'var(--mr-fx-purple)',
  fxPink: 'var(--mr-fx-pink)',
  fxWhite: 'var(--mr-fx-white)',
  fxBlack: 'var(--mr-fx-black)',
  fxGrey: 'var(--mr-fx-grey)',
  fxBrown: 'var(--mr-fx-brown)',
} as Record<Paint, string>;
// The paints that are light (`glowBlue`, `softGold`, `beamRed`) fall back to
// their flat colour wherever a gradient cannot be used.
const LIGHTS = ['glow', 'soft', 'beam'] as const;
for (const name of FX_NAMES) for (const light of LIGHTS) PAINT[`${light}${name}`] = `var(--mr-fx-${name.toLowerCase()})`;
const LIGHT_PAINT = new RegExp(`^(${LIGHTS.join('|')})(${FX_NAMES.join('|')})$`);

/** Each drawing's own gradients: made the first time a sprite asks for one. */
const gradients = new WeakMap<SVGSVGElement, { defs: SVGDefsElement; prefix: string; made: Set<string> }>();
let nextGradients = 1;

type Stop = readonly [at: number, colour: string, opacity: number];
function lightStops(light: string, name: string): readonly Stop[] {
  const colour = `var(--mr-fx-${name.toLowerCase()})`;
  // Dark energy has a black heart and a purple rim; everything else burns white.
  const dark = name === 'Black';
  const heart = dark ? colour : '#fff';
  const rim = dark ? 'var(--mr-fx-purple)' : colour;
  if (light === 'glow') return [[0, heart, 1], [0.22, heart, 0.96], [0.5, rim, 0.85], [0.78, rim, 0.35], [1, rim, 0]];
  // A dark haze on a light page reads as a grey smudge: there it becomes a
  // fainter dusk tint instead (see --mr-veil-*).
  const veil = name === 'Black' || name === 'Grey' || name === 'Brown';
  if (light === 'soft') {
    const tone = veil ? `var(--mr-veil-${name.toLowerCase()})` : colour;
    return [[0, tone, 0.85], [0.5, tone, 0.6], [1, tone, 0]];
  }
  return [[0, rim, 0], [0.18, rim, 0.8], [0.4, heart, 1], [0.6, heart, 1], [0.82, rim, 0.8], [1, rim, 0]];
}

/** The fill or stroke for a sprite's shape: a gradient for the paints that are light, else the colour. */
function lightOf(slot: SVGElement, value: string | undefined): string {
  if (!value) return 'none';
  const match = LIGHT_PAINT.exec(value);
  const svg = match ? slot.ownerSVGElement : null;
  if (!match || !svg) return paintOf(value);
  let own = gradients.get(svg);
  if (!own) {
    const defs = document.createElementNS(SVG_NS, 'defs') as SVGDefsElement;
    svg.appendChild(defs);
    own = { defs, prefix: `maru-light-${nextGradients++}`, made: new Set() };
    gradients.set(svg, own);
  }
  const id = `${own.prefix}-${value}`;
  if (!own.made.has(value)) {
    own.made.add(value);
    const light = match[1] ?? 'glow';
    const gradient = document.createElementNS(SVG_NS, light === 'beam' ? 'linearGradient' : 'radialGradient');
    gradient.setAttribute('id', id);
    if (light === 'beam') {
      // Across the bar, not along it: draw beams lying flat and turn the sprite.
      gradient.setAttribute('x1', '0');
      gradient.setAttribute('y1', '0');
      gradient.setAttribute('x2', '0');
      gradient.setAttribute('y2', '1');
    }
    for (const [at, colour, opacity] of lightStops(light, match[2] ?? 'White')) {
      const stop = document.createElementNS(SVG_NS, 'stop');
      stop.setAttribute('offset', String(at));
      stop.style.stopColor = colour;
      stop.style.stopOpacity = String(opacity);
      gradient.appendChild(stop);
    }
    own.defs.appendChild(gradient);
  }
  return `url(#${id})`;
}

/** A named paint as its CSS variable; anything else is taken as a CSS colour. */
function paintOf(value: string | undefined): string {
  if (!value) return 'none';
  return Object.hasOwn(PAINT, value) ? PAINT[value as Paint] : value;
}

/** A number for each custom drawing, so a slot knows when its drawing changed. */
const drawingIds = new WeakMap<object, number>();
let nextDrawingId = 1;
function drawingId(shapes: object): number {
  let id = drawingIds.get(shapes);
  if (id === undefined) {
    id = nextDrawingId++;
    drawingIds.set(shapes, id);
  }
  return id;
}

const NO_SHAPES: readonly Shape[] = [];

/** The shapes to draw for a sprite, whatever junk a custom prop or an unknown kind brings. */
function shapesFor(frame: SpriteFrame): readonly (Shape | PropShape)[] {
  if (frame.kind === 'custom') return Array.isArray(frame.shapes) ? frame.shapes.slice(0, MAX_PROP_SHAPES) : NO_SHAPES;
  const shapes = (SPRITES as Partial<Record<string, readonly Shape[]>>)[frame.kind];
  return Array.isArray(shapes) ? shapes : NO_SHAPES;
}

/**
 * Draw one sprite into its slot. The slot's paths are only rebuilt when the
 * sprite changes kind (hiding it keeps them); every other frame just moves
 * it, and a sprite that has not moved costs nothing.
 */
function paintSprite(
  slot: SVGElement | null | undefined,
  seen: PaintCache,
  index: number,
  frame: SpriteFrame | null,
): void {
  if (!slot) return;
  if (!frame || !(frame.opacity > 0.005)) {
    if (seen.visible[index] !== 0) {
      seen.visible[index] = 0;
      seen.nums[(G_SPRITE + index) * 8 + 7] = Number.NaN;
      set(slot, 'opacity', '0');
    }
    return;
  }
  seen.visible[index] = 1;
  // Lettering is text, not paths: one <text> in the slot.
  const identity =
    frame.kind === 'sfx'
      ? `sfx:${frame.text ?? ''}:${frame.tone ?? ''}`
      : frame.kind === 'custom' && frame.shapes && typeof frame.shapes === 'object'
        ? `custom:${drawingId(frame.shapes)}`
        : frame.kind;
  if (seen.identity[index] !== identity) {
    seen.identity[index] = identity;
    if (frame.kind === 'sfx') {
      while (slot.firstChild) slot.removeChild(slot.firstChild);
      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('class', 'maru-sfx');
      text.textContent = frame.text ?? '';
      text.style.fill = PAINT[frame.tone ?? 'paper'] ?? PAINT.paper;
      slot.appendChild(text);
    } else {
      // A slot that last held lettering starts again from empty.
      if (slot.firstChild && slot.firstChild.nodeName === 'text') slot.removeChild(slot.firstChild);
      const shapes = shapesFor(frame);
      while (slot.childNodes.length > shapes.length) slot.removeChild(slot.lastChild as ChildNode);
      while (slot.childNodes.length < shapes.length) slot.appendChild(document.createElementNS(SVG_NS, 'path'));
      for (let i = 0; i < shapes.length; i++) {
        const shape = shapes[i];
        const path = slot.childNodes[i] as SVGPathElement;
        if (!shape || typeof shape !== 'object') {
          path.setAttribute('d', '');
          continue;
        }
        path.setAttribute('d', typeof shape.d === 'string' ? shape.d : '');
        path.style.fill = lightOf(slot, shape.fill);
        path.style.stroke = lightOf(slot, shape.stroke);
        path.style.strokeWidth = String(shape.width ?? 0);
        path.style.opacity = String(shape.opacity ?? 1);
      }
    }
  }
  const scaleX = frame.scale * (frame.sx ?? 1);
  const ox = frame.ox ?? 0;
  const oy = frame.oy ?? 0;
  if (!changed8(seen.nums, G_SPRITE + index, frame.x, frame.y, frame.rot, scaleX, frame.scale, ox, oy, frame.opacity)) return;
  // A custom drawing may have its origin anywhere in its own coordinates.
  const origin = ox || oy ? ` translate(${n(-ox)} ${n(-oy)})` : '';
  set(
    slot,
    'transform',
    `translate(${n(frame.x)} ${n(frame.y)}) rotate(${n(frame.rot)}) scale(${n(scaleX)} ${n(frame.scale)})${origin}`,
  );
  set(slot, 'opacity', n(Math.min(1, frame.opacity)));
}

/** What was last written to each element, so unchanged values cost nothing. */
const written = new WeakMap<Element, Record<string, string>>();

/** Set an attribute only if it changed. Most of a frame is the same as the last. */
function set(el: Element | null | undefined, name: string, value: string): void {
  if (!el) return;
  let seen = written.get(el);
  if (!seen) {
    seen = {};
    written.set(el, seen);
  }
  if (seen[name] === value) return;
  seen[name] = value;
  el.setAttribute(name, value);
}

/** Half of an ellipse outline. `sweep` 1 is the far (upper) half, 0 the near half. */
function halfEllipse(ring: { rx: number; ry: number }, sweep: 0 | 1): string {
  return `M ${-ring.rx} 0 A ${ring.rx} ${ring.ry} 0 0 ${sweep} ${ring.rx} 0`;
}

function usePrefersStill(setting: boolean | 'auto'): boolean {
  const [system, setSystem] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setSystem(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return setting === 'auto' ? system : setting;
}

/** A number for an attribute, to three decimals (see `core/format.ts`). */
const n = fixed3;

/**
 * Every colour is a CSS custom property, set from the `colors` and `palette`
 * props or by any ancestor. See `AvatarColors` for the full list.
 */
const CSS = `
.maru-root {
  --mr-fill: var(--maru-body, #4f6ef7);
  --mr-eye: var(--maru-eye, #ffffff);
  --mr-ink: var(--maru-ink, currentColor);
  --mr-shade: var(--maru-shade, color-mix(in oklab, var(--mr-fill) 72%, #050a2c));
  --mr-outline: var(--maru-outline, #17181f);
  --mr-paper: var(--maru-paper, #ffffff);
  --mr-attention: var(--maru-attention, #f5a524);
  --mr-error: var(--maru-error, #e5484d);
  --mr-spark: var(--maru-spark, #ffc83d);
  --mr-love: var(--maru-love, #ff5d8f);
  --mr-drop: var(--maru-drop, #6cc3ff);
  --mr-wear: var(--maru-wear, #ff6b57);
  --mr-wear-accent: var(--maru-wear-accent, #ffffff);
  --mr-wear-shade: color-mix(in oklab, var(--mr-wear) 74%, #1a0a2e);
  --mr-power: var(--maru-power, #25bfff);
  --mr-power-core: var(--maru-power-core, #e9fbff);
  --mr-wood: #b0773f;
  --mr-wood-light: #f2d6ad;
  --mr-metal: #cfd8e6;
  --mr-metal-shade: #8792a6;
  --mr-leaf: #4fc57a;
  --mr-glass: rgb(196 234 255 / 0.42);
  --mr-visor: color-mix(in oklab, var(--mr-power) 46%, transparent);
  --mr-mouth: var(--maru-mouth, #3b1232);
  --mr-fx-red: #ff3b3b;
  --mr-fx-orange: #ff8a1f;
  --mr-fx-gold: #ffd21f;
  --mr-fx-green: #3ddc6a;
  --mr-fx-cyan: #35e0ff;
  --mr-fx-blue: #2f7bff;
  --mr-fx-purple: #a04dff;
  --mr-fx-pink: #ff6fc1;
  --mr-fx-white: #ffffff;
  --mr-fx-black: #14131c;
  --mr-fx-grey: #9aa3b2;
  --mr-fx-brown: #8a5a33;
  /* Soft hazes of the dark paints: themselves on a dark page, a faint dusk tint on a light one. */
  --mr-veil-black: light-dark(color-mix(in oklab, #4b3a7a 24%, transparent), #14131c);
  --mr-veil-grey: light-dark(color-mix(in oklab, #7a86a8 28%, transparent), #9aa3b2);
  --mr-veil-brown: light-dark(color-mix(in oklab, #b08a5a 45%, transparent), #8a5a33);
  display: inline-block;
  position: relative;
  line-height: 0;
  cursor: pointer;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  outline: none;
}
.maru-root[data-tone="attention"] {
  --mr-fill: var(--maru-attention, #f5a524);
  --mr-eye: var(--maru-eye-on-attention, #2b1b04);
}
.maru-root[data-tone="error"] { --mr-fill: var(--maru-error, #e5484d); }
.maru-root[data-tone="muted"] { --mr-fill: var(--maru-muted, #7d828d); }
.maru-root[data-eyes="anime"] { --mr-eye: var(--maru-eye, #161a3a); }
.maru-root[data-eyes="anime"][data-tone="attention"] { --mr-eye: var(--maru-eye-on-attention, #2b1b04); }
.maru-root[data-tone="power"] {
  --mr-fill: var(--maru-power, #25bfff);
  --mr-eye: var(--maru-eye-on-power, #06213f);
}
.maru-root:focus-visible { outline: 2px solid var(--mr-ink); outline-offset: 5px; border-radius: 50%; }
.maru-svg { display: block; overflow: visible; }
.maru-svg path { stroke-linecap: round; stroke-linejoin: round; }
.maru-body { fill: var(--mr-fill); transition: fill 0.35s ease; }
.maru-shade { fill: var(--mr-shade); transition: fill 0.35s ease; }
.maru-highlight {
  fill: var(--maru-highlight, color-mix(in oklab, var(--mr-fill) 55%, white));
  transition: fill 0.35s ease;
}
.maru-blush { fill: var(--maru-blush, #ff86b0); }
.maru-eye { fill: none; stroke: var(--mr-eye); transition: stroke 0.35s ease; }
.maru-mouth { fill: var(--mr-mouth); }
.maru-shadow { fill: var(--maru-shadow, #000); }
.maru-aura-outer {
  fill: color-mix(in oklab, var(--mr-power) 46%, transparent);
  stroke: color-mix(in oklab, var(--mr-power) 80%, #002a66);
  stroke-width: 0.9;
}
.maru-aura-mid { fill: color-mix(in oklab, var(--mr-power) 86%, transparent); }
.maru-aura-inner { fill: color-mix(in oklab, var(--mr-power-core) 90%, transparent); }
.maru-arc-glow { fill: none; stroke: color-mix(in oklab, var(--mr-power) 80%, #002a66); stroke-width: 3.6; }
.maru-arc { fill: none; stroke: var(--mr-power-core); stroke-width: 1.5; }
.maru-arcs, .maru-backdrop { pointer-events: none; }
.maru-flash { fill: #fff; pointer-events: none; }
.maru-tint { pointer-events: none; }
.maru-shine { fill: var(--mr-paper); }
.maru-sfx {
  font-family: 'Yu Gothic UI', 'Yu Gothic', Meiryo, 'Hiragino Sans', 'Noto Sans JP', 'Noto Sans CJK JP', sans-serif;
  font-size: 10px;
  font-weight: 900;
  font-style: italic;
  letter-spacing: -0.4px;
  text-anchor: middle;
  dominant-baseline: central;
  stroke: var(--mr-outline);
  stroke-width: 2.6px;
  stroke-linejoin: round;
  paint-order: stroke fill;
}
.maru-ripple { fill: none; stroke: var(--mr-fill); stroke-width: 1.5px; vector-effect: non-scaling-stroke; }
.maru-ring { fill: none; stroke: var(--mr-ink); stroke-width: 1px; vector-effect: non-scaling-stroke; }
.maru-electron { fill: var(--mr-ink); }
.maru-satellite {
  fill: var(--mr-fill);
  stroke: var(--mr-ink);
  stroke-width: 1px;
  vector-effect: non-scaling-stroke;
  transition: fill 0.35s ease;
}
.maru-electron[data-failed="true"], .maru-satellite[data-failed="true"] { fill: var(--mr-error); }
.maru-emotes { pointer-events: none; }
`;
