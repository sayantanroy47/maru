/**
 * The superpowers as one value: every move and every drawing they use. This
 * is the heavy part of the library (most of its code), so nothing imports it
 * outright: `loadSuperpowers` fetches it the first time it is wanted, and a
 * host that would rather carry it from the start imports it from
 * `maru-kit/superpowers` and hands it to `registerSuperpowers`.
 */
import { SUPER_SPRITES } from '../sprites/superpowers/index';
import type { SuperpowerLibrary } from '../superpowers';
import { SUPERPOWERS } from './index';

export const SUPERPOWER_LIBRARY: SuperpowerLibrary = { moves: SUPERPOWERS, sprites: SUPER_SPRITES };
