/** Pastimes written against the kit, each pack in a file of its own. */
import type { PastimeName } from '../events';
import type { PastimeDef } from '../pastime-kit';
import { PASTIMES_A } from './pack-a';
import { PASTIMES_B } from './pack-b';

export const EXTRA_PASTIMES: Partial<Record<PastimeName, PastimeDef>> = { ...PASTIMES_A, ...PASTIMES_B };
