/**
 * Compiles only if `copilot-bridge.ts` agrees with the Copilot SDK you have
 * installed: a real session is accepted, every event name exists, and every
 * field the bridge reads exists with the type it expects.
 *
 * Copy it next to your copy of the bridge, in the project where
 * `@microsoft/copilot-sdk` is installed, and include it in that project's
 * type check. It has no runtime effect. Run it again after every SDK upgrade.
 *
 * It is excluded from this repository's own type check, because the avatar
 * library does not depend on the SDK. Last compiled against 2.0.1.
 */
import type { CopilotSession, SessionEvent } from '@microsoft/copilot-sdk';
import type { AvatarEngine } from '../src/core';
import { COPILOT_EVENTS, connectCopilotSession, type CopilotSessionLike } from './copilot-bridge';

type Name = SessionEvent['type'];
type Data<T extends Name> = Extract<SessionEvent, { type: T }>['data'];

// 1. A real session is accepted as it is.
declare const session: CopilotSession;
declare const avatar: AvatarEngine;
export const fits: CopilotSessionLike = session;
export const disconnect: () => void = connectCopilotSession(session, avatar);

// 2. Every event the bridge listens for is a real event.
export const names: readonly Name[] = COPILOT_EVENTS;

// 3. Every field it reads exists, with the type it expects.
declare function field<T extends Name, K extends keyof Data<T>>(type: T, key: K): (value: Data<T>[K]) => void;
type Text = (value: string) => void;
type Flag = (value: boolean) => void;
type MaybeFlag = (value: boolean | undefined) => void;

export const fields: [
  Text, Text, MaybeFlag, unknown, unknown,
  Text, Text, Text, Flag,
  Text, Text, Text,
  Text, MaybeFlag, Text,
  Text, Text, Text, Text, Text, Text,
  MaybeFlag,
  (value: string | null | undefined) => void,
] = [
  field('tool.execution_start', 'toolCallId'),
  field('tool.execution_start', 'toolName'),
  field('tool.execution_start', 'readOnly'),
  field('tool.execution_start', 'arguments'),
  field('tool.execution_start', 'shellToolInfo'),
  field('tool.execution_progress', 'toolCallId'),
  field('tool.shell_output', 'toolCallId'),
  field('tool.execution_complete', 'toolCallId'),
  field('tool.execution_complete', 'success'),
  field('subagent.started', 'toolCallId'),
  field('subagent.completed', 'toolCallId'),
  field('subagent.failed', 'toolCallId'),
  field('permission.requested', 'requestId'),
  field('permission.requested', 'resolvedByHook'),
  field('permission.completed', 'requestId'),
  field('user_input.requested', 'requestId'),
  field('user_input.completed', 'requestId'),
  field('elicitation.requested', 'requestId'),
  field('elicitation.completed', 'requestId'),
  field('exit_plan_mode.requested', 'requestId'),
  field('exit_plan_mode.completed', 'requestId'),
  field('session.idle', 'aborted'),
  field('session.model_change', 'reasoningEffort'),
];

// 4. Sub-agent events are marked the way the bridge assumes.
export const agentId: string | undefined = ({} as SessionEvent).agentId;
