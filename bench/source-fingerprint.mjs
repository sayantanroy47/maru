/**
 * A short hash of the source the superpower numbers are measured from, so a
 * saved result says which version of the moves, the drawings and the frame
 * code it describes. The packs are edited while they are being tuned, so two
 * runs a few hours apart can differ for that reason alone.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** The fingerprint and how many files it covers, for a project rooted at `root`. */
export function sourceFingerprint(root) {
  const core = join(root, 'src', 'core');
  const files = [
    join(core, 'superpowers.ts'),
    join(core, 'superpower-kit.ts'),
    join(core, 'flair.ts'),
    join(core, 'animator.ts'),
    join(root, 'src', 'react', 'Maru.tsx'),
    ...listTs(join(core, 'superpowers')),
    ...listTs(join(core, 'sprites')).filter((file) => /super-/.test(file)),
  ];
  const hash = createHash('sha1');
  for (const file of files.sort()) {
    hash.update(file.slice(root.length));
    hash.update(readFileSync(file));
  }
  return { hash: hash.digest('hex').slice(0, 12), files: files.length };
}

function listTs(dir) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .map((name) => join(dir, name));
}
