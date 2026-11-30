/**
 * Every name the package exports is documented in API.md, under a heading of
 * its own or declared in the code block under one, and API.md has no heading
 * for a name that is not exported: the reference and the package cannot drift
 * apart.
 */
import { describe, expect, it } from 'vitest';
import * as core from './core/index';
import * as root from './index';
import * as dom from './dom';
import * as superpowers from './superpowers';
import apiText from '../API.md?raw';

/** Type-only exports leave nothing at run time, so they are read from the entry points' source. */
const SOURCES = import.meta.glob(['./index.ts', './core/index.ts', './dom.ts', './superpowers.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

function exportedNames(): Set<string> {
  const names = new Set<string>([...Object.keys(root), ...Object.keys(core), ...Object.keys(dom), ...Object.keys(superpowers)]);
  for (const text of Object.values(SOURCES)) {
    for (const block of text.matchAll(/export (?:type )?\{([^}]*)\}/g)) {
      for (const part of (block[1] ?? '').split(',')) {
        const name = part.replace(/\btype\b/, '').split(' as ').pop()?.trim();
        if (name) names.add(name);
      }
    }
    for (const match of text.matchAll(/export (?:const|function|class|type|interface) (\w+)/g)) if (match[1]) names.add(match[1]);
  }
  names.delete('default');
  return names;
}

/** A name with a heading of its own, or declared in the code block under one (`type SuperpowerWear` under `SUPERPOWER_WEAR`). */
const documented = new Set([
  ...[...apiText.matchAll(/^#{3,4} `([A-Za-z_$][\w$]*)`/gm)].map((match) => match[1] as string),
  ...[...apiText.matchAll(/^(?:export )?(?:const|type|interface|function|class) ([A-Za-z_$][\w$]*)/gm)].map((match) => match[1] as string),
]);

describe('API.md', () => {
  const exported = exportedNames();

  it('documents every exported name under a heading of its own', () => {
    expect([...exported].filter((name) => !documented.has(name)).sort()).toEqual([]);
  });

  it('documents nothing that is not exported (methods aside)', () => {
    const headings = [...apiText.matchAll(/^### `([A-Za-z_$][\w$]*)`/gm)].map((match) => match[1] as string);
    expect(headings.filter((name) => !exported.has(name)).sort()).toEqual([]);
  });
});
