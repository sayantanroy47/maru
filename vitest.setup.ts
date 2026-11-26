/**
 * The tests play superpowers by name and check every one of them, so they
 * carry the whole library from the start instead of fetching it on demand.
 * (The fetch itself is tested in src/core/superpowers.test.ts.)
 */
import { registerSuperpowers } from './src/core/superpowers';
import { SUPERPOWER_LIBRARY } from './src/core/superpowers/library';

registerSuperpowers(SUPERPOWER_LIBRARY);
