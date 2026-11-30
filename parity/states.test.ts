/**
 * Frame parity for what the agent puts it through: every situation the
 * benchmarks measure, and every kind of event played as a short story, from a
 * whole turn to a voice exchange. Content moves should leave all of this
 * untouched; it is here so a change that reaches further shows. See
 * `record.ts`.
 */
import { describe, expect, it } from 'vitest';
import { FRAME_MS, SCENARIOS } from '../bench/sim';
import type { AvatarEvent } from '../src/core/events';
import { layout, record, type Recorder, type Take } from './record';

/** Send each event, then let this much time pass. */
function story(rec: Recorder, steps: readonly (readonly [AvatarEvent, number])[]): void {
  for (const [event, ms] of steps) {
    rec.send(event);
    rec.run(ms);
  }
}

const MEASURED: readonly Take[] = SCENARIOS.filter((s) => !s.name.startsWith('pastime') && !s.name.startsWith('feeling')).map((scenario) => ({
  name: `measured: ${scenario.name}`,
  options: scenario.options,
  script(rec) {
    scenario.setup(rec.sim);
    for (let i = 0; i < scenario.frames; i++) {
      scenario.during?.(rec.sim, i);
      rec.run(FRAME_MS);
    }
  },
}));

const STORIES: readonly Take[] = [
  {
    name: 'a whole turn that goes well',
    script: (rec) =>
      story(rec, [
        [{ type: 'user_typing' }, 400],
        [{ type: 'message_sent' }, 300],
        [{ type: 'thinking_start' }, 1_200],
        [{ type: 'thinking_end' }, 100],
        [{ type: 'tool_start', id: 'a', kind: 'read' }, 600],
        [{ type: 'tool_start', id: 'b', kind: 'search' }, 600],
        [{ type: 'tool_progress', id: 'a' }, 400],
        [{ type: 'tool_end', id: 'a', ok: true }, 300],
        [{ type: 'tool_start', id: 'c', kind: 'shell', prop: 'wrench' }, 900],
        [{ type: 'tool_end', id: 'b', ok: true }, 200],
        [{ type: 'tool_end', id: 'c', ok: false }, 500],
        [{ type: 'stream_start' }, 200],
        [{ type: 'stream_delta' }, 300],
        [{ type: 'stream_delta' }, 300],
        [{ type: 'stream_end' }, 200],
        [{ type: 'turn_done' }, 2_500],
      ]),
  },
  {
    name: 'a turn that fails',
    script: (rec) =>
      story(rec, [
        [{ type: 'message_sent' }, 300],
        [{ type: 'tool_start', id: 'a', kind: 'edit' }, 800],
        [{ type: 'tool_end', id: 'a', ok: false }, 300],
        [{ type: 'turn_failed' }, 3_000],
      ]),
  },
  {
    name: 'a turn that is stopped',
    script: (rec) =>
      story(rec, [
        [{ type: 'message_sent' }, 300],
        [{ type: 'thinking_start' }, 900],
        [{ type: 'turn_stopped' }, 2_000],
      ]),
  },
  {
    name: 'subagents',
    script: (rec) =>
      story(rec, [
        [{ type: 'message_sent' }, 300],
        [{ type: 'subagent_start', id: 's1' }, 500],
        [{ type: 'subagent_start', id: 's2' }, 900],
        [{ type: 'subagent_end', id: 's1', ok: true }, 400],
        [{ type: 'subagent_end', id: 's2', ok: false }, 600],
        [{ type: 'turn_done' }, 2_000],
      ]),
  },
  {
    name: 'blocked on a question, then answered',
    script: (rec) =>
      story(rec, [
        [{ type: 'message_sent' }, 300],
        [{ type: 'needs_input', reason: 'question', id: 'q' }, 3_000],
        [{ type: 'input_resolved', id: 'q' }, 1_500],
      ]),
  },
  {
    name: 'offline, compacting, celebrating',
    script: (rec) =>
      story(rec, [
        [{ type: 'offline' }, 2_000],
        [{ type: 'online' }, 800],
        [{ type: 'compact_start' }, 2_000],
        [{ type: 'compact_end' }, 800],
        [{ type: 'celebrate' }, 3_000],
      ]),
  },
  {
    name: 'saying things',
    script: (rec) =>
      story(rec, [
        [{ type: 'say', text: 'Build passed' }, 1_500],
        [{ type: 'say', text: 'Back in five', ms: 800 }, 1_500],
        [{ type: 'say', text: 'Hold on' }, 500],
        [{ type: 'hush' }, 800],
      ]),
  },
  {
    name: 'a voice exchange',
    script: (rec) =>
      story(rec, [
        [{ type: 'listen_start', id: 'x' }, 400],
        [{ type: 'listen_level', level: 0.6, id: 'x' }, 300],
        [{ type: 'heard', text: 'what time is it', id: 'x' }, 300],
        [{ type: 'listen_end', text: 'what time is it', id: 'x' }, 200],
        [{ type: 'answer_start', id: 'x' }, 900],
        [{ type: 'answer', text: 'Half past two.', id: 'x' }, 600],
        [{ type: 'answer_end', text: 'Half past two.', emotion: 'grateful', id: 'x' }, 2_500],
        [{ type: 'talk_end', id: 'x' }, 1_000],
      ]),
  },
  {
    name: 'poked, petted, flicked, dizzy',
    script: (rec) =>
      story(rec, [
        [{ type: 'poke', dir: 1 }, 300],
        [{ type: 'poke', dir: -1 }, 300],
        [{ type: 'poke', dir: 1 }, 300],
        [{ type: 'poke', dir: -1 }, 300],
        [{ type: 'poke', dir: 1 }, 1_500],
        [{ type: 'pet' }, 600],
        [{ type: 'pet' }, 600],
        [{ type: 'pet' }, 1_200],
        [{ type: 'flick' }, 2_000],
      ]),
  },
  {
    name: 'powered up and down',
    script: (rec) =>
      story(rec, [
        [{ type: 'power_up' }, 2_000],
        [{ type: 'express', emotion: 'determined' }, 2_000],
        [{ type: 'power_down' }, 1_500],
      ]),
  },
  {
    name: 'asleep, then woken',
    script: (rec) =>
      story(rec, [
        [{ type: 'sleep' }, 4_000],
        [{ type: 'user_active' }, 1_000],
        [{ type: 'wake' }, 2_500],
      ]),
  },
  {
    name: 'reduced motion: a whole turn',
    options: { still: true },
    script: (rec) =>
      story(rec, [
        [{ type: 'message_sent' }, 300],
        [{ type: 'tool_start', id: 'a', kind: 'web' }, 800],
        [{ type: 'express', emotion: 'curious' }, 1_000],
        [{ type: 'tool_end', id: 'a', ok: true }, 300],
        [{ type: 'turn_done' }, 1_500],
        [{ type: 'pastime', name: 'coffee' }, 1_000],
      ]),
  },
];

describe('agent states draw exactly as before', () => {
  it.each([...MEASURED, ...STORIES].map((take) => [take.name, take] as const))('%s', (_name, take) => {
    expect(layout(record(take).digest)).toMatchSnapshot();
  });
});
