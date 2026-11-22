#!/usr/bin/env node
/**
 * Bundles bench/bench.ts with the bundler that is already installed and runs
 * it under `node --expose-gc`, with a young generation big enough that no
 * collection lands inside an allocation measurement.
 *
 *   npm run bench                          everything (the long run takes a minute or two)
 *   npm run bench -- --only animator,alloc
 *   npm run bench -- --hours 1 --json out.json --compare bench/baseline.json
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'rolldown';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Inside the project, so `react` resolves from its node_modules.
const outDir = join(root, 'node_modules', '.cache', 'maru-bench');
mkdirSync(outDir, { recursive: true });
const file = join(outDir, 'bench.mjs');

// `--swap <dir>`: build with the files in <dir> in place of the source files of
// the same name, to compare two versions of a few files against the same rest.
const args = process.argv.slice(2);
const swapAt = args.indexOf('--swap');
const swapDir = swapAt >= 0 ? resolve(args[swapAt + 1] ?? '.') : null;
if (swapAt >= 0) args.splice(swapAt, 2);
const swapped = swapDir ? new Set(readdirSync(swapDir)) : new Set();
const swap = {
  name: 'swap',
  load(id) {
    const name = basename(id);
    if (!swapDir || !swapped.has(name) || !id.replaceAll('\\', '/').includes('/src/')) return null;
    return { code: readFileSync(join(swapDir, name), 'utf8'), moduleType: name.endsWith('.tsx') ? 'tsx' : 'ts' };
  },
};
if (swapDir) console.log(`(built with ${[...swapped].join(', ')} from ${swapDir})`);

await build({
  input: join(root, 'bench', 'bench.ts'),
  plugins: [swap],
  platform: 'node',
  external: [/^react(-dom)?(\/.*)?$/, /^node:/],
  transform: { jsx: 'react-jsx', define: { 'import.meta.env.DEV': 'false' } },
  logLevel: 'warn',
  output: { file, format: 'esm' },
});

const result = spawnSync(
  process.execPath,
  ['--expose-gc', '--min-semi-space-size=64', '--max-semi-space-size=64', file, ...args],
  { stdio: 'inherit', cwd: root },
);
process.exit(result.status ?? 1);
