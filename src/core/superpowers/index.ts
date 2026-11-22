/** Every superpower, each pack in a file of its own. */
import type { SuperpowerDef } from '../superpower-kit';
import { SUPERPOWERS_00 } from './pack-00';
import { SUPERPOWERS_01 } from './pack-01';
import { SUPERPOWERS_02 } from './pack-02';
import { SUPERPOWERS_03 } from './pack-03';

export const SUPERPOWERS: Record<string, SuperpowerDef> = {
  ...SUPERPOWERS_00,
  ...SUPERPOWERS_01,
  ...SUPERPOWERS_02,
  ...SUPERPOWERS_03,
};

/** The packs one by one, so a test can catch a name used twice. */
export const SUPERPOWER_PACKS: readonly Record<string, SuperpowerDef>[] = [SUPERPOWERS_00, SUPERPOWERS_01, SUPERPOWERS_02, SUPERPOWERS_03];
