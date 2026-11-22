/**
 * What a superpower is made of. A superpower is a short, spectacular special
 * move the avatar performs when asked: three to five seconds, staged like a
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
  /** Big lettering in a colour of your choice. Does nothing when lettering is switched off. */
  shout(text: string, x: number, y: number, rot: number, tone?: Paint, scale?: number, life?: number): void;
}

export interface SuperpowerDef {
  /** How long it takes, start to finish. Three to five seconds. */
  ms: number;
  /** Shape the face and body for this moment. Called every frame. `at.v` is empty and `at.mood` is `easy`. */
  pose(p: Targets, at: PoseMoment): void;
  /** Place drawings, fire effects, and say what the mouth does. Called every frame. */
  stage(kit: SuperKit): PastimeStage | null;
}
