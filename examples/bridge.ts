/**
 * The bridge: the one module that connects a harness to the avatar.
 *
 * It listens to the harness and translates each fact into an avatar event.
 * It holds no state of its own and makes no decisions about what the avatar
 * should look like; the engine does that.
 *
 * `Harness` and `HarnessEvents` are stand-ins. Replace them with your
 * harness's real event source and keep the shape of `connectAvatar`.
 * This file has no React in it, so it can be tested without a browser:
 * see bridge.test.ts.
 */
import { defineTools, type AvatarEngine } from '../src/core';

// ── a stand-in for your harness ─────────────────────────────────────────────

export interface ToolCall {
  id: string;
  /** Your tool framework's name for the tool. */
  name: string;
}

export interface HarnessEvents {
  'composer:keystroke': void;
  'session:new': void;
  'turn:start': void;
  /** `cancelled` is the user stopping it; that is neither a success nor a failure. */
  'turn:end': { outcome: 'ok' | 'error' | 'cancelled' };
  'model:thinking': { active: boolean };
  /** A chunk of reasoning: any sign of life that is not text or tool output. */
  'model:heartbeat': void;
  'model:text': { phase: 'start' | 'delta' | 'end' };
  'tool:start': ToolCall;
  'tool:output': ToolCall;
  'tool:end': ToolCall & { ok: boolean };
  'subagent:start': { id: string };
  'subagent:end': { id: string; ok: boolean };
  'approval:request': { id: string; kind: 'permission' | 'question' };
  'approval:resolve': { id: string };
  'context:compact': { phase: 'start' | 'end' };
  'network:status': { online: boolean };
  /** Something worth marking: the test suite went green, a PR merged. */
  milestone: void;
  /** The user reacted to a reply. */
  feedback: { rating: 'up' | 'down' };
  'window:focus': { focused: boolean };
}

export interface Harness {
  on<K extends keyof HarnessEvents>(event: K, handler: (payload: HarnessEvents[K]) => void): () => void;
}

// ── your tools ──────────────────────────────────────────────────────────────

/**
 * What each of your tools is: the kind of work it does (which sets the prop
 * it holds and where it looks), a prop of your own if you drew one, and
 * whether a failure from it is an ordinary outcome. Declare every tool here.
 * Nothing is guessed from a name: a tool that is not listed is shown plainly
 * and reported, so you can add it.
 */
export const TOOLS = defineTools(
  {
    read_file: { kind: 'read' },
    list_directory: { kind: 'search' },
    grep: { kind: 'search', failureIsNormal: true },
    apply_patch: { kind: 'edit' },
    write_file: { kind: 'edit' },
    run_command: { kind: 'shell' },
    fetch_url: { kind: 'web' },
  },
  {
    // Pass your prop registry as `props` and each `prop` named above is checked against it.
    onUnknown: (name) => console.warn(`avatar: tool "${name}" is not declared in TOOLS`),
  },
);

// ── the bridge ──────────────────────────────────────────────────────────────

/** Translate harness events into avatar events. Returns a function that disconnects. */
export function connectAvatar(harness: Harness, avatar: AvatarEngine): () => void {
  const off = [
    // The user.
    harness.on('composer:keystroke', () => avatar.send({ type: 'user_typing' })),
    harness.on('session:new', () => avatar.send({ type: 'reset' })),
    harness.on('turn:start', () => avatar.send({ type: 'message_sent' })),

    // The model. Forward every sign of life: the avatar's motion runs on
    // these, so a stalled agent looks stalled and a busy one looks busy.
    harness.on('model:thinking', ({ active }) =>
      avatar.send({ type: active ? 'thinking_start' : 'thinking_end' }),
    ),
    harness.on('model:heartbeat', () => avatar.send({ type: 'activity' })),
    harness.on('model:text', ({ phase }) =>
      avatar.send({ type: phase === 'start' ? 'stream_start' : phase === 'end' ? 'stream_end' : 'stream_delta' }),
    ),

    // Tools: one electron each, and a prop for the kind of work.
    harness.on('tool:start', ({ id, name }) => {
      const { kind, prop } = TOOLS.look(name);
      avatar.send({ type: 'tool_start', id, kind, prop });
    }),
    harness.on('tool:output', ({ id }) => avatar.send({ type: 'tool_progress', id })),
    harness.on('tool:end', ({ id, name, ok }) => avatar.send({ type: 'tool_end', id, ok: ok || TOOLS.look(name).failureIsNormal })),

    harness.on('subagent:start', ({ id }) => avatar.send({ type: 'subagent_start', id })),
    harness.on('subagent:end', ({ id, ok }) => avatar.send({ type: 'subagent_end', id, ok })),

    // Blocked on the user. The ids let several requests be pending at once.
    harness.on('approval:request', ({ id, kind }) =>
      avatar.send({ type: 'needs_input', id, reason: kind === 'question' ? 'question' : 'approval' }),
    ),
    harness.on('approval:resolve', ({ id }) => avatar.send({ type: 'input_resolved', id })),

    // Every turn must end, one way or another, or it looks busy for ever.
    harness.on('turn:end', ({ outcome }) =>
      avatar.send({
        type: outcome === 'ok' ? 'turn_done' : outcome === 'error' ? 'turn_failed' : 'turn_stopped',
      }),
    ),

    // The system.
    harness.on('context:compact', ({ phase }) =>
      avatar.send({ type: phase === 'start' ? 'compact_start' : 'compact_end' }),
    ),
    harness.on('network:status', ({ online }) => avatar.send({ type: online ? 'online' : 'offline' })),
    harness.on('window:focus', ({ focused }) => {
      if (!focused) avatar.send({ type: 'sleep' });
    }),

    // Feelings the agent's own events cannot express.
    harness.on('milestone', () => avatar.send({ type: 'celebrate' })),
    harness.on('feedback', ({ rating }) =>
      avatar.send({ type: 'express', emotion: rating === 'up' ? 'love' : 'sad' }),
    ),
  ];
  return () => off.forEach((stop) => stop());
}
