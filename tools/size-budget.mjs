#!/usr/bin/env node
// Bundle-size budget for the built library in dist/.
//
// Every .js file directly in dist/ must belong to a group in
// tools/size-budget.json, and each group's files, gzipped together, must stay
// within the group's gzipLimit. A file that matches no group fails the check,
// so a new chunk cannot appear without being budgeted.
//
// Usage:
//   node tools/size-budget.mjs              print the table, exit 1 on failure
//   node tools/size-budget.mjs --json       print the numbers as JSON
//   node tools/size-budget.mjs --budget <p> read limits from another file
//
// Run "npm run build" first. Paths for dist/ and the default budget are
// resolved from this script's location, not from the working directory.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(here, '..', 'dist');
const defaultBudget = path.join(here, 'size-budget.json');

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

function parseArgs(argv) {
  const opts = { json: false, budget: defaultBudget };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--budget') {
      const value = argv[++i];
      if (!value) fail('size: --budget needs a path');
      opts.budget = path.resolve(value);
    } else if (arg.startsWith('--budget=')) {
      opts.budget = path.resolve(arg.slice('--budget='.length));
    } else {
      fail(`size: unknown argument "${arg}"\nusage: node tools/size-budget.mjs [--json] [--budget <file>]`);
    }
  }
  return opts;
}

function loadBudget(file) {
  if (!existsSync(file)) fail(`size: budget file not found: ${file}`);
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    fail(`size: budget file is not valid JSON (${file}): ${err.message}`);
  }
  if (!Array.isArray(parsed.groups) || parsed.groups.length === 0) {
    fail(`size: budget file has no "groups" array: ${file}`);
  }
  return parsed.groups.map((group, i) => {
    if (typeof group.name !== 'string' || typeof group.match !== 'string' || typeof group.gzipLimit !== 'number') {
      fail(`size: group ${i} in ${file} needs a string "name", a string "match" and a numeric "gzipLimit"`);
    }
    let re;
    try {
      re = new RegExp(group.match);
    } catch (err) {
      fail(`size: group "${group.name}" has an invalid "match" pattern: ${err.message}`);
    }
    return { name: group.name, re, gzipLimit: group.gzipLimit, files: [], raw: 0, gzip: 0 };
  });
}

const kB = (bytes) => (bytes / 1000).toFixed(2);

function printTable(rows) {
  const header = ['group', 'files', 'raw kB', 'gzip kB', 'limit kB', 'headroom', 'status'];
  const body = rows.map((r) => [
    r.name,
    String(r.files.length),
    kB(r.rawBytes),
    kB(r.gzipBytes),
    kB(r.limitBytes),
    `${r.headroomPct.toFixed(1)}%`,
    r.ok ? 'ok' : 'OVER',
  ]);
  const all = [header, ...body];
  const widths = header.map((_, col) => Math.max(...all.map((row) => row[col].length)));
  const line = (row) =>
    row
      .map((cell, col) => (col === 0 || col === header.length - 1 ? cell.padEnd(widths[col]) : cell.padStart(widths[col])))
      .join('  ');
  console.log(line(header));
  console.log(widths.map((w) => '-'.repeat(w)).join('  '));
  for (const row of body) console.log(line(row));
}

const opts = parseArgs(process.argv.slice(2));
const groups = loadBudget(opts.budget);

if (!existsSync(distDir)) {
  fail(`size: dist/ not found at ${distDir}. Run "npm run build" first.`);
}

const jsFiles = readdirSync(distDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
  .map((entry) => entry.name)
  .sort();

const problems = [];
const unmatched = [];

for (const file of jsFiles) {
  const hits = groups.filter((group) => group.re.test(file));
  if (hits.length === 0) {
    unmatched.push(file);
    continue;
  }
  if (hits.length > 1) {
    problems.push(`${file} matches more than one group (${hits.map((h) => `"${h.name}"`).join(', ')}); tighten the patterns`);
  }
  const buffer = readFileSync(path.join(distDir, file));
  const group = hits[0];
  group.files.push(file);
  group.raw += buffer.length;
  group.gzip += gzipSync(buffer).length;
}

const rows = groups.map((group) => {
  const ok = group.files.length > 0 && group.gzip <= group.gzipLimit;
  if (group.files.length === 0) {
    problems.push(`group "${group.name}" matched no files in dist/; check its "match" pattern or the build`);
  } else if (group.gzip > group.gzipLimit) {
    problems.push(
      `group "${group.name}" is ${group.gzip} bytes gzipped, over its limit of ${group.gzipLimit} by ${group.gzip - group.gzipLimit} bytes (${group.files.join(', ')})`,
    );
  }
  return {
    name: group.name,
    files: group.files,
    rawBytes: group.raw,
    gzipBytes: group.gzip,
    limitBytes: group.gzipLimit,
    headroomPct: ((group.gzipLimit - group.gzip) / group.gzipLimit) * 100,
    ok,
  };
});

for (const file of unmatched) {
  problems.push(`${file} matches no group in ${path.relative(process.cwd(), opts.budget) || opts.budget}; add it to a group so it is budgeted`);
}

const passed = problems.length === 0;

if (opts.json) {
  console.log(JSON.stringify({ ok: passed, budget: opts.budget, groups: rows, unmatched, problems }, null, 2));
} else {
  console.log(`Bundle size budget (gzip, default level), limits from ${opts.budget}`);
  printTable(rows);
  console.log('');
  if (passed) {
    console.log('size: ok, every group is within its limit.');
  } else {
    console.log('size: FAILED');
    for (const problem of problems) console.log(`  - ${problem}`);
  }
}

process.exit(passed ? 0 : 1);
