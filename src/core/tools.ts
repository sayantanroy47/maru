/**
 * How the host says what its tools are. Nothing is guessed from a tool's
 * name: the host declares each tool once, the declaration is checked when it
 * is made, and a tool that was never declared is reported instead of being
 * silently made up.
 *
 *   const tools = defineTools(
 *     {
 *       read_file: { kind: 'read' },
 *       run_tests: { kind: 'shell', prop: 'flask', failureIsNormal: true },
 *       flash_device: { kind: 'other', prop: 'device' },
 *     },
 *     { props: MY_PROPS, onUnknown: (name) => log.warn(`avatar: undeclared tool ${name}`) },
 *   );
 *
 *   const { kind, prop } = tools.look(toolName);
 *   avatar.send({ type: 'tool_start', id, kind, prop });
 */
import type { ToolKind } from './events';
import { BUILT_IN_PROPS, type BuiltInProp, type PropRegistry } from './props';

/** What one tool looks like while it runs. */
export interface ToolLook<Prop extends string = string> {
  /** The kind of work it does: sets where the eyes go, and the prop if none is named. */
  kind: ToolKind;
  /** The prop it holds: one of yours, a built-in, or `none`. Left out, the kind's own. */
  prop?: Prop | BuiltInProp | 'none';
  /**
   * This tool reports ordinary outcomes as failures (a search with no
   * matches, a test run that is meant to fail), so a failure from it should
   * not make the avatar wince.
   */
  failureIsNormal?: boolean;
}

export interface ToolTableOptions<Props extends PropRegistry = PropRegistry> {
  /** Your prop registry. With it, every `prop` named in the table is checked to exist. */
  props?: Props;
  /** What a tool that was never declared looks like. Default: kind `other`, no prop. */
  fallback?: ToolLook<keyof Props & string>;
  /**
   * Called the first time each undeclared tool is seen, for the first 200
   * such names. Wire this to your logging: it is how a new tool gets noticed
   * and declared.
   */
  onUnknown?: (toolName: string) => void;
  /** Throw if the table has mistakes, instead of reporting them on the console. */
  strict?: boolean;
}

export interface ToolTable {
  /** What this tool looks like. An undeclared one gets the fallback, and is reported once. */
  look(toolName: string): Required<Pick<ToolLook, 'kind' | 'failureIsNormal'>> & { prop: string | undefined; declared: boolean };
  /** Whether the tool was declared. */
  has(toolName: string): boolean;
  /** Every declared tool. */
  readonly names: readonly string[];
  /** Undeclared tools seen so far. */
  unknown(): string[];
  /** Mistakes found in the table when it was defined. Empty when it is sound. */
  readonly problems: readonly string[];
}

const KINDS: readonly ToolKind[] = ['read', 'search', 'edit', 'shell', 'web', 'other'];
/** A harness with endless undeclared tool names cannot grow this without limit. */
const MAX_UNKNOWN = 200;

/**
 * Declare your tools. The table is checked here, once: an unknown kind, or a
 * prop that is not in your registry, is a mistake reported at start-up and
 * not a missing drawing discovered later.
 */
export function defineTools<const Props extends PropRegistry = PropRegistry>(
  tools: Readonly<Record<string, ToolLook<keyof Props & string>>>,
  options: ToolTableOptions<Props> = {},
): ToolTable {
  const problems: string[] = [];
  const table = new Map<string, ToolLook>();

  const check = (where: string, look: ToolLook | undefined): ToolLook | null => {
    if (look === null || typeof look !== 'object') {
      problems.push(`${where}: expected { kind, prop? }`);
      return null;
    }
    let { kind } = look;
    if (!KINDS.includes(kind)) {
      problems.push(`${where}: kind "${String(kind)}" is not one of ${KINDS.join(', ')}`);
      kind = 'other';
    }
    let { prop } = look;
    if (prop !== undefined) {
      const builtIn = prop === 'none' || (BUILT_IN_PROPS as readonly string[]).includes(prop);
      const registered = options.props !== undefined && Object.hasOwn(options.props, prop);
      if (typeof prop !== 'string' || prop === '') {
        problems.push(`${where}: prop must be a name`);
        prop = undefined;
      } else if (!builtIn && !registered) {
        // Without a registry there is nothing to check a custom name against.
        if (options.props !== undefined) {
          problems.push(`${where}: prop "${prop}" is not in the registry and is not a built-in`);
          prop = undefined;
        }
      }
    }
    return { kind, prop, failureIsNormal: look.failureIsNormal === true };
  };

  if (tools === null || typeof tools !== 'object') problems.push('the tool table must be an object');
  else {
    for (const name of Object.keys(tools)) {
      const look = check(`tool "${name}"`, tools[name]);
      if (look) table.set(name, look);
    }
  }
  const fallback = (options.fallback ? check('fallback', options.fallback) : null) ?? { kind: 'other' as const };

  if (problems.length > 0) {
    const message = `[maru] ${problems.length} problem${problems.length === 1 ? '' : 's'} in the tool table:\n  ${problems.join('\n  ')}`;
    if (options.strict) throw new Error(message);
    if (typeof console !== 'undefined') console.warn(message);
  }

  const unknown = new Set<string>();
  return {
    look(toolName) {
      const name = String(toolName);
      const found = table.get(name);
      if (!found) {
        if (!unknown.has(name) && unknown.size < MAX_UNKNOWN) {
          unknown.add(name);
          try {
            options.onUnknown?.(name);
          } catch {
            // A reporter that throws must not stop the tool from showing.
          }
        }
      }
      const look = found ?? fallback;
      return { kind: look.kind, prop: look.prop, failureIsNormal: look.failureIsNormal === true, declared: found !== undefined };
    },
    has: (toolName) => table.has(String(toolName)),
    names: [...table.keys()],
    unknown: () => [...unknown],
    problems,
  };
}
