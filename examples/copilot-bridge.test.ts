import { describe, expect, it } from 'vitest';
import { AvatarEngine, defineTools } from '../src/core';
import bridgeSource from './copilot-bridge.ts?raw';
import {
  COPILOT_EVENTS,
  connectCopilotSession,
  type CopilotBridgeOptions,
  type CopilotEventLike,
  type CopilotSessionLike,
} from './copilot-bridge';

/** A stand-in session: emits whatever the test tells it to. */
function setup(options?: CopilotBridgeOptions) {
  let now = 0;
  const handlers = new Set<(event: CopilotEventLike) => void>();
  const session: CopilotSessionLike = {
    on(handler) {
      handlers.add(handler);
      return () => void handlers.delete(handler);
    },
  };
  const avatar = new AvatarEngine({ now: () => now });
  const disconnect = connectCopilotSession(session, avatar, options);
  return {
    avatar,
    disconnect,
    emit(type: string, data: Record<string, unknown> = {}, agentId?: string) {
      for (const handler of handlers) handler({ type, data, agentId });
    },
    wait(ms: number) {
      now += ms;
      avatar.tick();
    },
    shows: () => avatar.getSnapshot().state,
    reaction: () => avatar.getSnapshot().reaction,
  };
}

const TOOLS = defineTools({
  read_file: { kind: 'read' },
  apply_patch: { kind: 'edit' },
  run_command: { kind: 'shell', prop: 'wrench' },
  search_code: { kind: 'search', failureIsNormal: true },
});

describe('the Copilot SDK bridge', () => {
  it('follows a whole turn', () => {
    const s = setup({ tools: TOOLS });
    s.emit('user.message', { content: 'fix it' });
    s.emit('assistant.turn_start', { turnId: 't1' });
    expect(s.shows()).toBe('thinking');

    s.emit('tool.execution_start', { toolCallId: 'c1', toolName: 'read_file' });
    expect(s.shows()).toBe('working');
    expect(s.avatar.read().toolKind).toBe('read');
    s.wait(800);
    s.emit('tool.execution_complete', { toolCallId: 'c1', success: true });
    s.emit('assistant.turn_end', { turnId: 't1' });

    s.emit('assistant.turn_start', { turnId: 't2' });
    s.emit('assistant.message_start', { messageId: 'm1' });
    s.emit('assistant.message_delta', { messageId: 'm1', deltaContent: 'Done' });
    s.wait(600);
    expect(s.shows()).toBe('streaming');
    s.emit('assistant.message', { content: 'Done.' });
    s.emit('assistant.turn_end', { turnId: 't2' });

    s.emit('session.idle', {});
    expect(s.reaction()).toBe('done');
    s.wait(2_500);
    expect(s.shows()).toBe('idle');
  });

  it('shows a tool as you declared it, and never guesses from a name', () => {
    const look = (toolName: string, extra: Record<string, unknown> = {}, options: CopilotBridgeOptions = { tools: TOOLS }) => {
      const s = setup(options);
      s.emit('tool.execution_start', { toolCallId: 'c', toolName, ...extra });
      const view = s.avatar.read();
      return { kind: view.toolKind, prop: view.toolProp };
    };
    expect(look('apply_patch')).toEqual({ kind: 'edit', prop: null });
    expect(look('run_command')).toEqual({ kind: 'shell', prop: 'wrench' });
    // Not declared: its name says "web fetch", but nothing is read into a name.
    expect(look('web_fetch')).toEqual({ kind: 'other', prop: null });
    // Not declared, but the SDK itself says what it is.
    expect(look('powershell_session', { shellToolInfo: {} }).kind).toBe('shell');
    expect(look('inspect_thing', { readOnly: true }).kind).toBe('read');
    // Declared wins over the SDK's hints.
    expect(look('apply_patch', { readOnly: true }).kind).toBe('edit');
    // With no table at all, everything is shown plainly.
    expect(look('read_file', {}, {})).toEqual({ kind: 'other', prop: null });
  });

  it('reports a tool that was never declared, once', () => {
    const unknown: string[] = [];
    const tools = defineTools({ read_file: { kind: 'read' } }, { onUnknown: (name) => unknown.push(name) });
    const s = setup({ tools });
    s.emit('tool.execution_start', { toolCallId: 'c1', toolName: 'brand_new_tool' });
    s.emit('tool.execution_complete', { toolCallId: 'c1', success: true });
    s.emit('tool.execution_start', { toolCallId: 'c2', toolName: 'brand_new_tool' });
    s.emit('tool.execution_start', { toolCallId: 'c3', toolName: 'read_file' });
    expect(unknown).toEqual(['brand_new_tool']);
  });

  it('lets one tool look different by its arguments', () => {
    const s = setup({
      tools: defineTools({ file_tool: { kind: 'read' } }),
      lookOf: (name, args) => (name === 'file_tool' && (args as { mode?: string })?.mode === 'write' ? { kind: 'edit', prop: 'pencil' } : undefined),
    });
    s.emit('tool.execution_start', { toolCallId: 'c1', toolName: 'file_tool', arguments: { mode: 'write' } });
    expect(s.avatar.read().toolKind).toBe('edit');
    expect(s.avatar.read().toolProp).toBe('pencil');
    s.emit('tool.execution_start', { toolCallId: 'c2', toolName: 'file_tool', arguments: { mode: 'read' } });
    expect(s.avatar.read().toolKind).toBe('read');
  });

  it('ends the turn quietly when the user aborts', () => {
    for (const how of ['event', 'flag'] as const) {
      const s = setup();
      s.emit('user.message', {});
      s.emit('tool.execution_start', { toolCallId: 'c1', toolName: 'run_command' });
      if (how === 'event') s.emit('abort', { reason: 'user_initiated' });
      s.emit('session.idle', how === 'flag' ? { aborted: true } : {});
      expect(s.reaction()).not.toBe('done');
      expect(s.reaction()).not.toBe('failed');
      s.wait(1_000);
      expect(s.shows()).toBe('idle');
      expect(s.avatar.getSnapshot().toolCount).toBe(0);
    }
  });

  it('shows failure when the session errored and then went idle', () => {
    const s = setup();
    s.emit('user.message', {});
    s.emit('assistant.turn_start', {});
    s.emit('session.error', { errorType: 'model', message: 'boom' });
    s.emit('session.idle', {});
    expect(s.reaction()).toBe('failed');
  });

  it('forgives an error the session recovered from', () => {
    const s = setup();
    s.emit('user.message', {});
    s.emit('assistant.turn_start', {});
    s.emit('session.error', { errorType: 'rate_limit', message: 'slow down' });
    // It carried on.
    s.emit('assistant.turn_start', {});
    s.emit('assistant.message', { content: 'ok' });
    s.emit('session.idle', {});
    expect(s.reaction()).toBe('done');
  });

  it('does not clap for an idle with no turn open', () => {
    const s = setup();
    s.emit('session.idle', {});
    expect(s.reaction()).toBeNull();
  });

  it('asks for the user on permission, question and plan approval, by request id', () => {
    const s = setup();
    s.emit('user.message', {});
    s.emit('permission.requested', { requestId: 'p1', permissionRequest: {} });
    expect(s.shows()).toBe('needs_input');
    expect(s.avatar.getSnapshot().needsReason).toBe('approval');

    s.emit('user_input.requested', { requestId: 'q1', question: 'Which one?' });
    expect(s.avatar.getSnapshot().needsReason).toBe('question');

    s.emit('permission.completed', { requestId: 'p1', result: {} });
    // The question is still open.
    expect(s.shows()).toBe('needs_input');
    s.emit('user_input.completed', { requestId: 'q1' });
    s.wait(500);
    expect(s.shows()).toBe('thinking');

    s.emit('exit_plan_mode.requested', { requestId: 'x1' });
    expect(s.shows()).toBe('needs_input');
    s.emit('exit_plan_mode.completed', { requestId: 'x1', approved: true });
    s.wait(500);
    expect(s.shows()).not.toBe('needs_input');
  });

  it('does not ask when a hook already answered', () => {
    const s = setup();
    s.emit('user.message', {});
    s.emit('permission.requested', { requestId: 'p1', resolvedByHook: true });
    expect(s.shows()).not.toBe('needs_input');
  });

  it('turns the launching tool call into one satellite, not a dot and a satellite', () => {
    const s = setup();
    s.emit('user.message', {});
    s.emit('tool.execution_start', { toolCallId: 'task1', toolName: 'task' });
    s.emit('subagent.started', { toolCallId: 'task1', agentName: 'explorer' });
    expect(s.avatar.getSnapshot().subagentCount).toBe(1);
    expect(s.avatar.getSnapshot().toolCount).toBe(0);

    // The sub-agent's own tools keep it lively without adding dots or props.
    s.emit('tool.execution_start', { toolCallId: 'inner', toolName: 'run_command' }, 'agent-7');
    expect(s.avatar.getSnapshot().toolCount).toBe(0);
    s.emit('tool.execution_complete', { toolCallId: 'inner', success: false }, 'agent-7');
    expect(s.reaction()).not.toBe('tool_failed');

    s.emit('subagent.completed', { toolCallId: 'task1', agentName: 'explorer' });
    s.emit('tool.execution_complete', { toolCallId: 'task1', success: true });
    s.wait(1_000);
    expect(s.avatar.getSnapshot().subagentCount).toBe(0);
  });

  it('winces at a real tool failure but not at one declared ordinary', () => {
    const s = setup({ tools: TOOLS });
    s.emit('user.message', {});
    s.wait(1_000);
    s.emit('tool.execution_start', { toolCallId: 'a', toolName: 'search_code' });
    s.emit('tool.execution_complete', { toolCallId: 'a', success: false });
    expect(s.reaction()).not.toBe('tool_failed');

    s.emit('tool.execution_start', { toolCallId: 'b', toolName: 'run_command' });
    s.emit('tool.execution_complete', { toolCallId: 'b', success: false });
    expect(s.reaction()).toBe('tool_failed');
  });

  it('stays lively on shell output and reasoning', () => {
    const s = setup();
    s.emit('user.message', {});
    s.emit('tool.execution_start', { toolCallId: 'a', toolName: 'run_command' });
    s.wait(20_000);
    expect(s.avatar.read().energy).toBeLessThan(0.05);
    s.emit('tool.shell_output', { toolCallId: 'a', text: 'compiling', sequence: 1 });
    expect(s.avatar.read().energy).toBeGreaterThan(0.5);

    s.wait(20_000);
    s.emit('assistant.reasoning_delta', { reasoningId: 'r', deltaContent: 'hm' });
    expect(s.avatar.read().energy).toBeGreaterThan(0.5);
  });

  it('powers up on the efforts you name', () => {
    const s = setup({ powerEfforts: ['high', 'xhigh'] });
    s.emit('session.model_change', { newModel: 'm', reasoningEffort: 'xhigh' });
    expect(s.avatar.getSnapshot().powered).toBe(true);
    s.emit('session.model_change', { newModel: 'm', reasoningEffort: 'low' });
    expect(s.avatar.getSnapshot().powered).toBe(false);
  });

  it('handles compaction and a cleared context', () => {
    const s = setup();
    s.emit('user.message', {});
    s.emit('session.compaction_start', {});
    expect(s.shows()).toBe('compacting');
    s.emit('session.compaction_complete', {});
    s.emit('session.context_cleared', {});
    expect(s.shows()).toBe('idle');
  });

  it('lists exactly the events it handles', () => {
    const handled = [...bridgeSource.matchAll(/case '([a-z_.]+)':/g)].map((match) => match[1]);
    expect([...COPILOT_EVENTS].sort()).toEqual([...new Set(handled)].sort());
  });

  it('stops listening once disconnected', () => {
    const s = setup();
    s.disconnect();
    s.emit('user.message', {});
    expect(s.shows()).toBe('idle');
  });
});
