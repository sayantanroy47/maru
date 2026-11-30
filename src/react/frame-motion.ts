/**
 * How fast the picture is moving, so the frame loop can draw as often as the
 * motion needs and no oftener.
 *
 * A thing that crosses less than a pixel between two frames looks the same at
 * 30 frames a second as at 60. So the loop asks `MotionMeter` for the speed of
 * the fastest thing on screen and spaces its frames so that thing steps about
 * `STEP_PX`: a thinking avatar at 30 a second, one ringed by electrons at 60.
 * The speed is in view units a second; the loop knows how many pixels a unit
 * is.
 *
 * What it measures: the body, the eyes and their lids, the electrons, every
 * sprite (where it is, how it is turned and how big it is), the ripples and the
 * camera. What it cannot measure, because a frame carries it as path text, it
 * leaves to those: the soft body's outline, cloth, the mouth and the shape of
 * the eyes move with the rest or are fine at 30 a second. The power-up's flames
 * and lightning and every superpower are simply taken as fast.
 *
 * Only motion that lasts counts. A thing that jumps (a symbol starting over, a
 * list that lost its first item, an eye darting to a new point) is in its new
 * place after one frame however many frames there are, so the speed is the
 * slower of the last two steps. Once seen, a speed is held for a moment and
 * fades, so the rate does not flutter.
 */
import { BODY_RADIUS, type ElectronFrame, type Frame, type RippleFrame } from '../core/animator';
import type { SpriteFrame } from '../core/flair';

/** The furthest anything may step between two frames, in pixels, before frames come closer together. */
export const STEP_PX = 0.75;
/** A step longer than this, in view units, is a thing that started over somewhere else. */
const JUMP = 30;
/**
 * How far from its centre a sprite reaches, for what turning and growing move. A frame does not say how big a
 * sprite is: a z is about 2 units to its edge, a mug about 6. Too large a figure here draws a sleeper's z's
 * oftener than they need as each one pops in.
 */
const SPRITE_REACH = 4;
/** The camera turns and scales the whole picture; half the box is how far that reaches. */
const PICTURE_REACH = 30;
/** How far the features of the face are from its centre, for what turning it moves. */
const FACE_REACH = BODY_RADIUS / 2;
/** A seen speed halves in this long once the motion stops. */
const HALF_LIFE_MS = 150;
/** After an event, and after flames or a superpower were last seen, frames come at full rate for this long. */
const FULL_RATE_MS = 200;
/** Frames further apart than this say nothing about speed: it was scrolled away, or the page was busy. */
const TOO_LONG_MS = 250;
const RADIANS = Math.PI / 180;

/** Where each item of one of a frame's lists was, to see how far it has come. */
class Places {
  private length = -1;
  private readonly at: number[] = [];
  private readonly kinds: (string | undefined)[] = [];

  forget(): void {
    this.length = -1;
  }

  /** The furthest any electron moved since the last frame, in view units. */
  electrons(list: readonly ElectronFrame[]): number {
    const at = this.at;
    const comparable = list.length === this.length;
    let most = 0;
    for (let i = 0; i < list.length; i++) {
      const item = list[i] as ElectronFrame;
      if (comparable) {
        const step = Math.hypot(item.x - (at[i * 2] as number), item.y - (at[i * 2 + 1] as number));
        if (step > most && step <= JUMP) most = step;
      }
      at[i * 2] = item.x;
      at[i * 2 + 1] = item.y;
    }
    this.length = list.length;
    return most;
  }

  /** The furthest any sprite moved, turned or grew since the last frame, in view units. */
  sprites(list: readonly SpriteFrame[]): number {
    const at = this.at;
    const kinds = this.kinds;
    const comparable = list.length === this.length;
    let most = 0;
    for (let i = 0; i < list.length; i++) {
      const item = list[i] as SpriteFrame;
      const sx = item.sx ?? 1;
      const o = i * 5;
      if (comparable && kinds[i] === item.kind) {
        const step =
          Math.hypot(item.x - (at[o] as number), item.y - (at[o + 1] as number)) +
          (Math.abs(item.rot - (at[o + 2] as number)) * RADIANS + Math.abs(item.scale - (at[o + 3] as number)) + Math.abs(sx - (at[o + 4] as number))) * SPRITE_REACH;
        if (step > most && step <= JUMP) most = step;
      }
      at[o] = item.x;
      at[o + 1] = item.y;
      at[o + 2] = item.rot;
      at[o + 3] = item.scale;
      at[o + 4] = sx;
      kinds[i] = item.kind;
    }
    this.length = list.length;
    return most;
  }

  /** The furthest any ripple grew since the last frame, in view units. */
  ripples(list: readonly RippleFrame[]): number {
    const at = this.at;
    const comparable = list.length === this.length;
    let most = 0;
    for (let i = 0; i < list.length; i++) {
      const r = (list[i] as RippleFrame).r;
      if (comparable) {
        const step = Math.abs(r - (at[i] as number));
        if (step > most && step <= JUMP) most = step;
      }
      at[i] = r;
    }
    this.length = list.length;
    return most;
  }
}

export class MotionMeter {
  /** The speed kept now, in view units a second. */
  private kept = 0;
  /** The speed of the last step alone. */
  private last = 0;
  /** How much longer frames come at full rate whatever is measured. */
  private fullFor = 0;
  private seen = false;

  private bodyX = 0;
  private bodyY = 0;
  private bodySx = 1;
  private bodySy = 1;
  private bodyRot = 0;
  private lidY = 0;
  private readonly eyes = [0, 0, 0, 0];
  private glyph: { rot: number; scale: number } | null = null;
  private camera: { x: number; y: number; zoom: number; rot: number } | null = null;

  private readonly tools = new Places();
  private readonly toolTrails = new Places();
  private readonly subagents = new Places();
  private readonly emotes = new Places();
  private readonly worn = new Places();
  private readonly clothes = new Places();
  private readonly behind = new Places();
  private readonly held = new Places();
  private readonly backdrop = new Places();
  private readonly ripples = new Places();

  /**
   * The speed of the fastest lasting motion on screen, in view units a second.
   * Infinite for a moment after `wake`, and while flames or a superpower play.
   */
  get speed(): number {
    return this.fullFor > 0 ? Infinity : this.kept;
  }

  /** Something just happened that the avatar will react to: full rate at once, until its motion says otherwise. */
  wake(): void {
    this.fullFor = FULL_RATE_MS;
  }

  /** Start over: the next frame is the first. */
  reset(): void {
    this.seen = false;
    this.kept = 0;
    this.last = 0;
    this.fullFor = 0;
  }

  /** Take in the frame just drawn, `elapsedMs` after the one before it. */
  measure(frame: Frame, elapsedMs: number): void {
    const step = this.step(frame);
    const usable = this.seen && elapsedMs > 0 && elapsedMs <= TOO_LONG_MS;
    this.seen = true;
    if (elapsedMs > 0) {
      this.fullFor = Math.max(0, this.fullFor - elapsedMs);
      this.kept *= Math.pow(0.5, elapsedMs / HALF_LIFE_MS);
    }
    // Flames flicker and lightning crawls as path text, and a superpower cuts, zooms and letters: all fast, none measured.
    if (frame.superpower !== null || frame.aura.opacity > 0 || frame.arcs.length > 0) this.fullFor = FULL_RATE_MS;
    if (!usable) {
      this.last = 0;
      return;
    }
    const now = (step / elapsedMs) * 1000;
    const lasting = Math.min(now, this.last);
    this.last = now;
    if (lasting > this.kept) this.kept = lasting;
  }

  /** How far the fastest thing in `frame` is from where it was in the frame before, in view units; remembers where everything is. */
  private step(frame: Frame): number {
    let most = Math.max(
      Math.abs(frame.bodyX - this.bodyX),
      Math.abs(frame.bodyY - this.bodyY),
      Math.abs(frame.bodySx - this.bodySx) * BODY_RADIUS,
      Math.abs(frame.bodySy - this.bodySy) * BODY_RADIUS,
      Math.abs(frame.bodyRot - this.bodyRot) * RADIANS * FACE_REACH,
      Math.abs(frame.lidY - this.lidY),
    );
    this.bodyX = frame.bodyX;
    this.bodyY = frame.bodyY;
    this.bodySx = frame.bodySx;
    this.bodySy = frame.bodySy;
    this.bodyRot = frame.bodyRot;
    this.lidY = frame.lidY;

    const eyes = this.eyes;
    for (let i = 0; i < 2; i++) {
      const eye = frame.eyeCenters[i as 0 | 1];
      const moved = Math.hypot(eye.x - (eyes[i * 2] as number), eye.y - (eyes[i * 2 + 1] as number));
      if (moved > most && moved <= JUMP) most = moved;
      eyes[i * 2] = eye.x;
      eyes[i * 2 + 1] = eye.y;
    }

    const glyph = frame.eyeGlyph;
    if (glyph && this.glyph) {
      const moved = (Math.abs(glyph.rot - this.glyph.rot) * RADIANS + Math.abs(glyph.scale - this.glyph.scale)) * SPRITE_REACH;
      if (moved > most && moved <= JUMP) most = moved;
    }
    this.glyph = glyph ? { rot: glyph.rot, scale: glyph.scale } : null;

    const camera = frame.camera;
    if (camera && this.camera && !camera.cut) {
      const moved =
        Math.hypot(camera.x - this.camera.x, camera.y - this.camera.y) +
        (Math.abs(camera.zoom - this.camera.zoom) + Math.abs(camera.rot - this.camera.rot) * RADIANS) * PICTURE_REACH;
      if (moved > most && moved <= JUMP) most = moved;
    }
    this.camera = camera ? { x: camera.x, y: camera.y, zoom: camera.zoom, rot: camera.rot } : null;

    most = Math.max(
      most,
      this.tools.electrons(frame.tools),
      this.toolTrails.electrons(frame.toolTrails),
      this.subagents.electrons(frame.subagents),
      this.emotes.sprites(frame.emotes),
      this.worn.sprites(frame.worn),
      this.clothes.sprites(frame.clothes),
      this.behind.sprites(frame.behind),
      this.held.sprites(frame.held),
      this.backdrop.sprites(frame.backdrop),
      this.ripples.ripples(frame.ripples),
    );
    return most;
  }
}

/**
 * How long between frames, in ms, so that something moving at `speedPx` pixels
 * a second steps no more than `STEP_PX`, kept between `fastest` and `slowest`.
 */
export function frameMsFor(speedPx: number, fastest: number, slowest: number): number {
  if (!(speedPx > 0)) return slowest;
  return Math.min(slowest, Math.max(fastest, (1000 * STEP_PX) / speedPx));
}
