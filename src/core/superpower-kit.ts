/**
 * What a superpower is made of. A superpower is a short, spectacular special
 * move the avatar performs when asked: six to eight seconds, staged like a
 * moment from an action cartoon: a wind-up, a held beat, the release, the
 * aftermath. Each lives in a pack file under `superpowers/`.
 *
 * It is written like a pastime (see `pastime-kit.ts`): `pose` shapes the face
 * and body every frame, `stage` places drawings and fires one-shot effects.
 * On top of that a superpower may draw behind the body, tint it, flash it,
 * grow or shrink it and fade it out.
 */
import type { PastimeStage, PoseMoment, StageKit } from './pastime-kit';
import type { Targets } from './expressions';
import type { Paint, SpriteKind } from './shapes';
import type { Outfit } from './wardrobe';

export interface SuperKit extends StageKit {
  /**
   * Draw something behind the body: an aura, a backdrop, a giant figure.
   * Unlike `put`, it is placed exactly where you say, at the size you say.
   */
  back(kind: SpriteKind, x: number, y: number, rot?: number, scale?: number, opacity?: number, sx?: number): void;
  /** Draw something in front of the body and whatever it holds, placed exactly. For beams, orbs, clones. */
  front(kind: SpriteKind, x: number, y: number, rot?: number, scale?: number, opacity?: number, sx?: number): void;
  /** Wash the whole body in a colour, under the eyes. `amount` is 0..1. */
  tint(paint: Paint, amount: number): void;
  /** An impact frame: the body goes white. `amount` is 0..1; use it for one or two frames. */
  flash(amount: number): void;
  /** Grow or shrink the whole body from where it stands. 1 is its own size. */
  grow(factor: number): void;
  /** Fade the body itself: 0 is gone, 1 is there. What it holds and what is drawn round it stay. */
  fade(opacity: number): void;
  /**
   * Colour the eyes themselves for this frame: silver, red, pink. They keep
   * their shape and follow every squash and blink, which a drawing laid over
   * them cannot. Call it every frame the colour should hold.
   */
  eyes(paint: Paint): void;
  /**
   * Direct the camera for this frame (call it every frame it should hold).
   * `zoom` below 1 pulls back for a wide shot, so there is room for distance:
   * a target far across the ground, a sphere high overhead, a long beam. Above
   * 1 pushes in: a close-up on the eyes before the release. The ground never
   * moves: the line it stands on stays on the host's ledge (the composer), and
   * the picture grows or shrinks upward from it. `x` is the point along the
   * ground the camera centres on, measured from where the avatar stands at
   * rest (not from wherever the body has moved to). `y` is ignored (older
   * moves pass it). `tilt` leans the whole picture about the ground under the
   * centre, in degrees. It eases in and out with the move by itself, and
   * glides to each new framing (about a third of a second) instead of cutting.
   */
  camera(zoom: number, x?: number, y?: number, tilt?: number): void;
  /**
   * A hard cut: this frame the camera jumps straight to what `camera` asked
   * for instead of gliding there. Only for a real change of scene hidden by
   * something: a white-out, a flash, an impact frame. Call it once, from
   * `once(...)`, after `camera`.
   */
  cut(): void;
  /** Shake the whole picture this frame by about `amount` units: a rumble while power builds. */
  shake(amount: number): void;
  /** A blow that shakes the whole picture and dies away by itself. Call it once, from `once(...)`. 3 is a hit, 8 is an explosion. */
  jolt(amount: number): void;
  /** Big lettering in a colour of your choice. Does nothing when lettering is switched off. */
  shout(text: string, x: number, y: number, rot: number, tone?: Paint, scale?: number, life?: number): void;
}

/** What a move dresses it in: any of the wardrobe's slots and the trailing cloth, the rest left bare. */
export type Costume = Partial<Outfit>;

export interface SuperpowerDef {
  /** What people see: a short plain-English name, two to four words, Title Case. */
  title: string;
  /** How long it takes, start to finish. Six to eight seconds suits most. */
  ms: number;
  /**
   * The length its beats were written for, when `ms` has since been made
   * longer. The move then plays to `ms`, and `q` still runs 0..1 through the
   * beats as written: the slow parts take longer, the `quick` parts do not.
   */
  scriptMs?: number;
  /**
   * Stretches of the beats, each `[from, to]` in `q`, that keep the speed they
   * were written at however long `ms` is: an impact, a dash, a snap. In order,
   * not overlapping. Only used with `scriptMs`.
   */
  quick?: readonly (readonly [number, number])[];
  /**
   * What it wears for this move, in place of its own clothes: a pick from the
   * wardrobe for any of its slots, and for the cloth that trails behind.
   * Left out, the move is played bare. Name only a slot the move does not
   * draw on itself: a move that gives it hair of its own has no `head`.
   */
  costume?: Costume;
  /** Shape the face and body for this moment. Called every frame. `at.v` is empty and `at.mood` is `easy`. */
  pose(p: Targets, at: PoseMoment): void;
  /** Place drawings, fire effects, and say what the mouth does. Called every frame. */
  stage(kit: SuperKit): PastimeStage | null;
}
