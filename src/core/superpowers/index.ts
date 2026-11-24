/** Every superpower, each pack in a file of its own. */
import type { SuperpowerDef } from '../superpower-kit';
import { SUPERPOWERS_00 } from './pack-00';
import { SUPERPOWERS_01 } from './pack-01';
import { SUPERPOWERS_02 } from './pack-02';
import { SUPERPOWERS_03 } from './pack-03';
import { SUPERPOWERS_04 } from './pack-04';
import { SUPERPOWERS_05 } from './pack-05';
import { SUPERPOWERS_06 } from './pack-06';
import { SUPERPOWERS_07 } from './pack-07';
import { SUPERPOWERS_08 } from './pack-08';
import { SUPERPOWERS_09 } from './pack-09';
import { SUPERPOWERS_10 } from './pack-10';
import { SUPERPOWERS_11 } from './pack-11';
import { SUPERPOWERS_12 } from './pack-12';
import { SUPERPOWERS_13 } from './pack-13';
import { SUPERPOWERS_14 } from './pack-14';
import { SUPERPOWERS_15 } from './pack-15';
import { SUPERPOWERS_16 } from './pack-16';
import { SUPERPOWERS_17 } from './pack-17';
import { SUPERPOWERS_18 } from './pack-18';
import { SUPERPOWERS_19 } from './pack-19';
import { SUPERPOWERS_20 } from './pack-20';
import { SUPERPOWERS_21 } from './pack-21';
import { SUPERPOWERS_22 } from './pack-22';
import { SUPERPOWERS_23 } from './pack-23';
import { SUPERPOWERS_24 } from './pack-24';
import { SUPERPOWERS_25 } from './pack-25';
import { SUPERPOWERS_26 } from './pack-26';
import { SUPERPOWERS_27 } from './pack-27';
import { SUPERPOWERS_28 } from './pack-28';
import { SUPERPOWERS_29 } from './pack-29';
import { SUPERPOWERS_30 } from './pack-30';
import { SUPERPOWERS_31 } from './pack-31';
import { SUPERPOWERS_32 } from './pack-32';
import { SUPERPOWERS_33 } from './pack-33';
import { SUPERPOWERS_34 } from './pack-34';
import { SUPERPOWERS_35 } from './pack-35';
import { SUPERPOWERS_36 } from './pack-36';
import { SUPERPOWERS_37 } from './pack-37';

/** The packs one by one, so a test can catch a name used twice. */
export const SUPERPOWER_PACKS: readonly Record<string, SuperpowerDef>[] = [
  SUPERPOWERS_00,
  SUPERPOWERS_01,
  SUPERPOWERS_02,
  SUPERPOWERS_03,
  SUPERPOWERS_04,
  SUPERPOWERS_05,
  SUPERPOWERS_06,
  SUPERPOWERS_07,
  SUPERPOWERS_08,
  SUPERPOWERS_09,
  SUPERPOWERS_10,
  SUPERPOWERS_11,
  SUPERPOWERS_12,
  SUPERPOWERS_13,
  SUPERPOWERS_14,
  SUPERPOWERS_15,
  SUPERPOWERS_16,
  SUPERPOWERS_17,
  SUPERPOWERS_18,
  SUPERPOWERS_19,
  SUPERPOWERS_20,
  SUPERPOWERS_21,
  SUPERPOWERS_22,
  SUPERPOWERS_23,
  SUPERPOWERS_24,
  SUPERPOWERS_25,
  SUPERPOWERS_26,
  SUPERPOWERS_27,
  SUPERPOWERS_28,
  SUPERPOWERS_29,
  SUPERPOWERS_30,
  SUPERPOWERS_31,
  SUPERPOWERS_32,
  SUPERPOWERS_33,
  SUPERPOWERS_34,
  SUPERPOWERS_35,
  SUPERPOWERS_36,
  SUPERPOWERS_37,
];

export const SUPERPOWERS: Record<string, SuperpowerDef> = Object.assign({}, ...SUPERPOWER_PACKS);
