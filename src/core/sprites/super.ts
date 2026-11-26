/**
 * Every drawing the superpowers use, gathered from their packs. Nothing in the
 * base library imports this file's values, only its types, so these drawings
 * stay out of a bundle until the superpowers are loaded (see
 * `loadSuperpowers` in ../superpowers.ts).
 */
import type { Shape } from '../shapes';
import { SPRITES_SUPER_01 } from './super-01';
import { SPRITES_SUPER_02 } from './super-02';
import { SPRITES_SUPER_03 } from './super-03';
import { SPRITES_SUPER_04 } from './super-04';
import { SPRITES_SUPER_05 } from './super-05';
import { SPRITES_SUPER_06 } from './super-06';
import { SPRITES_SUPER_07 } from './super-07';
import { SPRITES_SUPER_08 } from './super-08';
import { SPRITES_SUPER_09 } from './super-09';
import { SPRITES_SUPER_10 } from './super-10';
import { SPRITES_SUPER_11 } from './super-11';
import { SPRITES_SUPER_12 } from './super-12';
import { SPRITES_SUPER_13 } from './super-13';
import { SPRITES_SUPER_14 } from './super-14';
import { SPRITES_SUPER_15 } from './super-15';
import { SPRITES_SUPER_16 } from './super-16';
import { SPRITES_SUPER_17 } from './super-17';
import { SPRITES_SUPER_18 } from './super-18';
import { SPRITES_SUPER_19 } from './super-19';
import { SPRITES_SUPER_20 } from './super-20';
import { SPRITES_SUPER_21 } from './super-21';
import { SPRITES_SUPER_22 } from './super-22';
import { SPRITES_SUPER_23 } from './super-23';
import { SPRITES_SUPER_24 } from './super-24';
import { SPRITES_SUPER_25 } from './super-25';
import { SPRITES_SUPER_26 } from './super-26';
import { SPRITES_SUPER_27 } from './super-27';
import { SPRITES_SUPER_28 } from './super-28';
import { SPRITES_SUPER_29 } from './super-29';
import { SPRITES_SUPER_30 } from './super-30';
import { SPRITES_SUPER_31 } from './super-31';
import { SPRITES_SUPER_32 } from './super-32';
import { SPRITES_SUPER_33 } from './super-33';
import { SPRITES_SUPER_34 } from './super-34';
import { SPRITES_SUPER_35 } from './super-35';
import { SPRITES_SUPER_36 } from './super-36';
import { SPRITES_SUPER_37 } from './super-37';
import { SPRITES_SUPER_KIT } from './super-kit';

/** The names of the drawings that arrive with the superpowers. */
export type SuperSpriteKind =
  | keyof typeof SPRITES_SUPER_KIT
  | keyof typeof SPRITES_SUPER_01
  | keyof typeof SPRITES_SUPER_02
  | keyof typeof SPRITES_SUPER_03
  | keyof typeof SPRITES_SUPER_04
  | keyof typeof SPRITES_SUPER_05
  | keyof typeof SPRITES_SUPER_06
  | keyof typeof SPRITES_SUPER_07
  | keyof typeof SPRITES_SUPER_08
  | keyof typeof SPRITES_SUPER_09
  | keyof typeof SPRITES_SUPER_10
  | keyof typeof SPRITES_SUPER_11
  | keyof typeof SPRITES_SUPER_12
  | keyof typeof SPRITES_SUPER_13
  | keyof typeof SPRITES_SUPER_14
  | keyof typeof SPRITES_SUPER_15
  | keyof typeof SPRITES_SUPER_16
  | keyof typeof SPRITES_SUPER_17
  | keyof typeof SPRITES_SUPER_18
  | keyof typeof SPRITES_SUPER_19
  | keyof typeof SPRITES_SUPER_20
  | keyof typeof SPRITES_SUPER_21
  | keyof typeof SPRITES_SUPER_22
  | keyof typeof SPRITES_SUPER_23
  | keyof typeof SPRITES_SUPER_24
  | keyof typeof SPRITES_SUPER_25
  | keyof typeof SPRITES_SUPER_26
  | keyof typeof SPRITES_SUPER_27
  | keyof typeof SPRITES_SUPER_28
  | keyof typeof SPRITES_SUPER_29
  | keyof typeof SPRITES_SUPER_30
  | keyof typeof SPRITES_SUPER_31
  | keyof typeof SPRITES_SUPER_32
  | keyof typeof SPRITES_SUPER_33
  | keyof typeof SPRITES_SUPER_34
  | keyof typeof SPRITES_SUPER_35
  | keyof typeof SPRITES_SUPER_36
  | keyof typeof SPRITES_SUPER_37;

export const SUPER_SPRITES: Record<SuperSpriteKind, readonly Shape[]> = {
  ...SPRITES_SUPER_KIT,
  ...SPRITES_SUPER_01,
  ...SPRITES_SUPER_02,
  ...SPRITES_SUPER_03,
  ...SPRITES_SUPER_04,
  ...SPRITES_SUPER_05,
  ...SPRITES_SUPER_06,
  ...SPRITES_SUPER_07,
  ...SPRITES_SUPER_08,
  ...SPRITES_SUPER_09,
  ...SPRITES_SUPER_10,
  ...SPRITES_SUPER_11,
  ...SPRITES_SUPER_12,
  ...SPRITES_SUPER_13,
  ...SPRITES_SUPER_14,
  ...SPRITES_SUPER_15,
  ...SPRITES_SUPER_16,
  ...SPRITES_SUPER_17,
  ...SPRITES_SUPER_18,
  ...SPRITES_SUPER_19,
  ...SPRITES_SUPER_20,
  ...SPRITES_SUPER_21,
  ...SPRITES_SUPER_22,
  ...SPRITES_SUPER_23,
  ...SPRITES_SUPER_24,
  ...SPRITES_SUPER_25,
  ...SPRITES_SUPER_26,
  ...SPRITES_SUPER_27,
  ...SPRITES_SUPER_28,
  ...SPRITES_SUPER_29,
  ...SPRITES_SUPER_30,
  ...SPRITES_SUPER_31,
  ...SPRITES_SUPER_32,
  ...SPRITES_SUPER_33,
  ...SPRITES_SUPER_34,
  ...SPRITES_SUPER_35,
  ...SPRITES_SUPER_36,
  ...SPRITES_SUPER_37,
};
