/**
 * Sprite pack for superpower pack 02.
 *
 * A sprite is a short list of shapes around its own origin, painted back to
 * front, in body units (the body is a circle of radius 26). At most
 * MAX_SPRITE_SHAPES (8) shapes each; put several sub-paths in one `d` when a
 * drawing needs more detail. Names must not repeat a name in another pack or
 * in the core set.
 */
import type { Shape } from '../shapes';
// Path builders and the outline weight: import what you use from '../shape-kit'.

const sprites = {} satisfies Record<string, readonly Shape[]>;

export const SPRITES_SUPER_02: Record<keyof typeof sprites, readonly Shape[]> = sprites;
