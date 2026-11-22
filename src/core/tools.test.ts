import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineProps } from './props';
import { defineTools } from './tools';

const PROPS = defineProps({
  flask: { shapes: [{ d: 'M0 0L4 4', stroke: 'ink', width: 1 }] },
});

afterEach(() => vi.restoreAllMocks());

describe('a declared tool table', () => {
  it('says what each declared tool looks like', () => {
    const tools = defineTools(
      {
        read_file: { kind: 'read' },
        run_tests: { kind: 'shell', prop: 'flask', failureIsNormal: true },
        fetch_page: { kind: 'web', prop: 'none' },
        open_book: { kind: 'other', prop: 'book' },
      },
      { props: PROPS },
    );
    expect(tools.problems).toEqual([]);
    expect(tools.look('read_file')).toEqual({ kind: 'read', prop: undefined, failureIsNormal: false, declared: true });
    expect(tools.look('run_tests')).toEqual({ kind: 'shell', prop: 'flask', failureIsNormal: true, declared: true });
    expect(tools.look('fetch_page').prop).toBe('none');
    expect(tools.look('open_book').prop).toBe('book');
    expect(tools.names).toEqual(['read_file', 'run_tests', 'fetch_page', 'open_book']);
    expect(tools.has('read_file')).toBe(true);
  });

  it('does not guess at an undeclared tool: it reports it, once', () => {
    const seen: string[] = [];
    const tools = defineTools({ read_file: { kind: 'read' } }, { onUnknown: (name) => seen.push(name) });
    // The name looks like a shell tool. It is not treated as one.
    expect(tools.look('run_shell_command')).toEqual({ kind: 'other', prop: undefined, failureIsNormal: false, declared: false });
    tools.look('run_shell_command');
    tools.look('another');
    expect(seen).toEqual(['run_shell_command', 'another']);
    expect(tools.unknown()).toEqual(['run_shell_command', 'another']);
    expect(tools.has('run_shell_command')).toBe(false);
    // Names that only exist on Object are not tools either.
    expect(tools.look('constructor').declared).toBe(false);
    expect(tools.look('toString').declared).toBe(false);
  });

  it('uses the fallback you give for undeclared tools', () => {
    const tools = defineTools({}, { props: PROPS, fallback: { kind: 'shell', prop: 'flask' } });
    expect(tools.look('whatever')).toMatchObject({ kind: 'shell', prop: 'flask', declared: false });
  });

  it('finds mistakes when the table is defined', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const tools = defineTools(
      {
        a: { kind: 'juggling' as never },
        b: { kind: 'read', prop: 'no-such-prop' as never },
        c: null as never,
        d: { kind: 'edit', prop: '' as never },
      },
      { props: PROPS },
    );
    expect(tools.problems.join('\n')).toMatch(/tool "a": kind "juggling"/);
    expect(tools.problems.join('\n')).toMatch(/tool "b": prop "no-such-prop" is not in the registry/);
    expect(tools.problems.join('\n')).toMatch(/tool "c": expected/);
    expect(tools.problems.join('\n')).toMatch(/tool "d": prop must be a name/);
    expect(warn).toHaveBeenCalledTimes(1);
    // What can be salvaged is: a bad kind becomes `other`, a bad prop is dropped.
    expect(tools.look('a')).toMatchObject({ kind: 'other', declared: true });
    expect(tools.look('b')).toMatchObject({ kind: 'read', prop: undefined, declared: true });
    expect(tools.look('c').declared).toBe(false);
  });

  it('throws on mistakes when asked to be strict', () => {
    expect(() => defineTools({ a: { kind: 'nope' as never } }, { strict: true })).toThrow(/1 problem in the tool table/);
  });

  it('survives a reporter that throws, and stops counting unknown names eventually', () => {
    const tools = defineTools(
      {},
      {
        onUnknown: () => {
          throw new Error('logger broke');
        },
      },
    );
    for (let i = 0; i < 1_000; i++) expect(() => tools.look(`tool-${i}`)).not.toThrow();
    expect(tools.unknown().length).toBe(200);
  });
});
