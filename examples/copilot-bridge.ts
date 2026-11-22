/**
 * A bridge for the Copilot SDK (`@microsoft/copilot-sdk`, written against
 * version 2.0.1).
 *
 *   const tools = defineTools(
 *     { read_file: { kind: 'read' }, run_tests: { kind: 'shell', prop: 'flask' } },
 *     { props: MY_PROPS, onUnknown: (name) => log.warn(`avatar: undeclared tool ${name}`) },
 *   );
 *   const disconnect = connectCopilotSession(session, avatar, { tools });
 *
 * It listens to `session.on(...)` and translates the session's events into
 * avatar events. The event and field names below were taken from the SDK's
 * generated type definitions for 2.0.1, not from memory; if you upgrade the
 * SDK, re-check them (see "Checking against the SDK" in INTEGRATION.md).
 *
 * Nothing is guessed from a tool's name. A tool is what your table says it
 * is; one the table does not list is shown plainly and reported through the
 * table's `onUnknown`, so it can be declared. The only other source is the
 * SDK itself, which marks its own shell tool and read-only tools.
 *
 * This file does not import the SDK, so the avatar library does not depend on
 * it. `CopilotSessionLike` is the small part of a session it needs, and a
 * real `CopilotSession` fits it.
 *
 * Unlike the generic bridge it keeps a little state, because the SDK reports
 * some things as a stream of deltas where the avatar wants a start and a stop,
 * and reports an error and the end of the turn as two separate events.
 */
import type { AvatarEngine, ToolKind, ToolTable } from '../src/core';

/** The part of a Copilot SDK session the bridge uses. */
export interface CopilotSessionLike {
  on(handler: (event: CopilotEventLike) => void): () => void;
}

/** The part of a session event the bridge reads. */
export interface CopilotEventLike {
  type: string;
  /** Set on events that come from a sub-agent; absent for the main agent. */
  agentId?: string;
  data?: unknown;
}

export interface CopilotBridgeOptions {
  /**
   * Your tools, declared with `defineTools`: what kind of work each does,
   * which prop it holds, and whether its failures are ordinary. Without it
   * every tool is shown plainly.
   */
  tools?: ToolTable;
  /**
   * For the rare tool whose look depends on its arguments: one tool that
   * reads or writes, say. Return undefined to use the table.
   */
  lookOf?: (toolName: string, args: unknown) => { kind?: ToolKind; prop?: string } | undefined;
  /**
   * Reasoning efforts that count as the powered-up form, for example
   * `['high', 'xhigh']`. The bridge then powers up and down as the session's
   * model changes. Leave it out and use the component's `powered` prop instead
   * if your harness tracks the mode itself.
   */
  powerEfforts?: readonly string[];
}

/**
 * Every SDK event the bridge listens for. `copilot-bridge.check.ts` compiles
 * this list against the SDK's own event names, so a renamed event is a type
 * error and not an avatar that quietly stops reacting.
 */
export const COPILOT_EVENTS = [
  'user.message',
  'assistant.turn_start',
  'assistant.reasoning_delta',
  'assistant.message_start',
  'assistant.message_delta',
  'assistant.message',
  'assistant.turn_end',
  'assistant.streaming_delta',
  'assistant.tool_call_delta',
  'assistant.server_tool_progress',
  'hook.progress',
  'tool.execution_start',
  'tool.execution_progress',
  'tool.shell_output',
  'tool.execution_complete',
  'subagent.started',
  'subagent.completed',
  'subagent.failed',
  'permission.requested',
  'exit_plan_mode.requested',
  'user_input.requested',
  'elicitation.requested',
  'permission.completed',
  'exit_plan_mode.completed',
  'user_input.completed',
  'elicitation.completed',
  'session.compaction_start',
  'session.compaction_complete',
  'session.model_change',
  'session.context_cleared',
  'session.error',
  'abort',
  'session.idle',
] as const;

export function connectCopilotSession(
  session: CopilotSessionLike,
  avatar: AvatarEngine,
  options: CopilotBridgeOptions = {},
): () => void {
  // What the SDK does not report as a start and a stop, the bridge tracks.
  let inTurn = false;
  let thinking = false;
  let streaming = false;
  let errored = false;
  let aborted = false;
  /** Running tool calls by id, and whether a failure from each is an ordinary outcome. */
  const running = new Map<string, { failureIsNormal: boolean }>();

  const setThinking = (on: boolean) => {
    if (thinking === on) return;
    thinking = on;
    avatar.send({ type: on ? 'thinking_start' : 'thinking_end' });
  };
  const setStreaming = (on: boolean) => {
    if (streaming === on) return;
    streaming = on;
    avatar.send({ type: on ? 'stream_start' : 'stream_end' });
  };

  /** What a tool looks like: your word first, then what the SDK itself says about it. */
  const lookFor = (name: string, data: Record<string, unknown>): { kind: ToolKind; prop: string | undefined; failureIsNormal: boolean } => {
    const declared = options.tools?.look(name) ?? { kind: 'other' as const, prop: undefined, failureIsNormal: false, declared: false };
    const special = options.lookOf?.(name, data.arguments);
    // Facts from the SDK, used only for a tool you have not declared.
    const fromSdk: ToolKind | undefined = declared.declared ? undefined : data.shellToolInfo ? 'shell' : data.readOnly === true ? 'read' : undefined;
    return {
      kind: special?.kind ?? fromSdk ?? declared.kind,
      prop: special?.prop ?? declared.prop,
      failureIsNormal: declared.failureIsNormal,
    };
  };

  return session.on((event) => {
    const data = (event.data ?? {}) as Record<string, unknown>;
    const id = (key: string): string | undefined =>
      typeof data[key] === 'string' ? (data[key] as string) : undefined;
    // A sub-agent's own steps keep the avatar lively but are not the main
    // agent's work: the sub-agent already has its satellite.
    const fromSubagent = event.agentId !== undefined;

    switch (event.type) {
      // ── the turn ──────────────────────────────────────────────────────
      case 'user.message':
        if (fromSubagent) break;
        inTurn = true;
        errored = false;
        aborted = false;
        avatar.send({ type: 'message_sent' });
        break;

      case 'assistant.turn_start':
        // One model step begins. A session turn is many of these.
        if (fromSubagent) {
          avatar.send({ type: 'activity' });
          break;
        }
        inTurn = true;
        // It got going again, so an earlier error was not the end of it.
        errored = false;
        setThinking(true);
        break;

      case 'assistant.reasoning_delta':
        if (!fromSubagent) setThinking(true);
        avatar.send({ type: 'activity' });
        break;

      case 'assistant.message_start':
        if (fromSubagent) break;
        setThinking(false);
        setStreaming(true);
        break;

      case 'assistant.message_delta':
        if (fromSubagent) {
          avatar.send({ type: 'activity' });
          break;
        }
        setThinking(false);
        setStreaming(true);
        avatar.send({ type: 'stream_delta' });
        break;

      case 'assistant.message':
        if (!fromSubagent) setStreaming(false);
        break;

      case 'assistant.turn_end':
        if (fromSubagent) break;
        setThinking(false);
        setStreaming(false);
        break;

      // Other signs of life.
      case 'assistant.streaming_delta':
      case 'assistant.tool_call_delta':
      case 'assistant.server_tool_progress':
      case 'hook.progress':
        avatar.send({ type: 'activity' });
        break;

      // ── tools ─────────────────────────────────────────────────────────
      case 'tool.execution_start': {
        const callId = id('toolCallId');
        const name = id('toolName');
        if (!callId || !name) break;
        if (fromSubagent) {
          avatar.send({ type: 'activity' });
          break;
        }
        inTurn = true;
        const look = lookFor(name, data);
        running.set(callId, { failureIsNormal: look.failureIsNormal });
        avatar.send({ type: 'tool_start', id: callId, kind: look.kind, prop: look.prop });
        break;
      }

      case 'tool.execution_progress':
      case 'tool.shell_output': {
        const callId = id('toolCallId');
        if (callId && running.has(callId)) avatar.send({ type: 'tool_progress', id: callId });
        else avatar.send({ type: 'activity' });
        break;
      }

      case 'tool.execution_complete': {
        const callId = id('toolCallId');
        if (!callId) break;
        const call = running.get(callId);
        if (call === undefined) {
          // A sub-agent's tool, or one that was handed over to a satellite.
          avatar.send({ type: 'activity' });
          break;
        }
        running.delete(callId);
        const ok = data.success === true || call.failureIsNormal;
        avatar.send({ type: 'tool_end', id: callId, ok });
        break;
      }

      // ── sub-agents ────────────────────────────────────────────────────
      case 'subagent.started': {
        const callId = id('toolCallId');
        if (!callId) break;
        // The tool call that launched it turns into the satellite, so the
        // same piece of work is not shown twice.
        if (running.delete(callId)) avatar.send({ type: 'tool_end', id: callId, ok: true });
        avatar.send({ type: 'subagent_start', id: callId });
        break;
      }
      case 'subagent.completed':
      case 'subagent.failed': {
        const callId = id('toolCallId');
        if (callId) avatar.send({ type: 'subagent_end', id: callId, ok: event.type === 'subagent.completed' });
        break;
      }

      // ── blocked on the user ───────────────────────────────────────────
      case 'permission.requested': {
        const requestId = id('requestId');
        // A hook already answered it: nobody is being asked.
        if (!requestId || data.resolvedByHook === true) break;
        avatar.send({ type: 'needs_input', id: requestId, reason: 'approval' });
        break;
      }
      case 'exit_plan_mode.requested': {
        const requestId = id('requestId');
        if (requestId) avatar.send({ type: 'needs_input', id: requestId, reason: 'approval' });
        break;
      }
      case 'user_input.requested':
      case 'elicitation.requested': {
        const requestId = id('requestId');
        if (requestId) avatar.send({ type: 'needs_input', id: requestId, reason: 'question' });
        break;
      }
      case 'permission.completed':
      case 'exit_plan_mode.completed':
      case 'user_input.completed':
      case 'elicitation.completed': {
        const requestId = id('requestId');
        if (requestId) avatar.send({ type: 'input_resolved', id: requestId });
        break;
      }

      // ── the system ────────────────────────────────────────────────────
      case 'session.compaction_start':
        avatar.send({ type: 'compact_start' });
        break;
      case 'session.compaction_complete':
        avatar.send({ type: 'compact_end' });
        break;

      case 'session.model_change': {
        if (!options.powerEfforts) break;
        const effort = id('reasoningEffort');
        const powered = effort !== undefined && options.powerEfforts.includes(effort);
        avatar.send({ type: powered ? 'power_up' : 'power_down' });
        break;
      }

      case 'session.context_cleared':
        running.clear();
        inTurn = thinking = streaming = errored = aborted = false;
        avatar.send({ type: 'reset' });
        break;

      // ── how the turn ends ─────────────────────────────────────────────
      // The SDK reports the error or the abort first and the end of the turn
      // afterwards, as `session.idle`. Remember which it was until then.
      case 'session.error':
        errored = true;
        break;
      case 'abort':
        aborted = true;
        break;

      case 'session.idle': {
        // Idle can be reported with no turn open, at start-up for instance.
        if (!inTurn) break;
        const stopped = aborted || data.aborted === true;
        avatar.send({ type: stopped ? 'turn_stopped' : errored ? 'turn_failed' : 'turn_done' });
        running.clear();
        inTurn = thinking = streaming = errored = aborted = false;
        break;
      }

      default:
        break;
    }
  });
}
