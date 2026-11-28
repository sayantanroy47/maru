import { useState } from 'react';
import { Maru } from '../../src';
import type { AvatarEvent, MaruProps } from '../../src';
import { Caption, ChapterTitle, FocusLines, Overlay, Panel, Reel, Seal, Sfx, Spot, RED, box, reelEngine, useClock, useScript, window01 } from '../manga';

/**
 * 状態, the agent's states: six panels, all playing at once, each driven only
 * by the events a harness would send. Thinking; working, with a tool of each
 * kind and two subagents; stalled, when a call goes quiet; needs you, while an
 * approval waits; crushed, when a turn fails, then it recovers; and celebrating,
 * when a turn is done.
 */

const W = 1280;
const H = 556;
const MS = 16_000;
const MARGIN = 24;
const GUTTER = 14;
const TOP = 116;
const PH = 204;
const PW = (W - MARGIN * 2 - GUTTER * 2) / 3;
const AVATAR = 100;

/** Six cells, three to a row: where each one's avatar stands, and its box. */
const CELLS = Array.from({ length: 6 }, (_, i) => {
  const x = MARGIN + (i % 3) * (PW + GUTTER);
  const y = TOP + Math.floor(i / 3) * (PH + GUTTER);
  // The celebrating avatar sits lower, so the lettering and hat it throws up stay inside the panel.
  return { x, y, cx: x + PW / 2, cy: y + (i === 5 ? 112 : 100) };
});
const FILLS = ['sheet', 'tone', 'sheet', 'tone', 'sheet', 'tone'] as const;

type Behavior = MaruProps['behavior'];
const CALM: Behavior = { roam: 0, pastimes: false, superpowers: false };
/** The stall: the quiet is noticed after a second and a half, not two minutes. */
const STALL: Behavior = { ...CALM, boredAfterMs: 1_500 };
/** Needs you: it waves sooner and more often while the approval waits. */
const PLEAD: Behavior = { ...CALM, needsFirstWaveMs: 900, needsRepeatFromMs: 2_000, needsRepeatEveryMs: 1_800 };
const BEHAVIOR: Behavior[] = [CALM, CALM, STALL, PLEAD, CALM, CALM];

type Row = [number, AvatarEvent];
type Kind = 'read' | 'search' | 'edit' | 'shell' | 'web';

/** A heartbeat every `every` ms from `from` to `to`: the harness is still doing something. */
const beat = (from: number, to: number, every = 400): Row[] => {
  const rows: Row[] = [];
  for (let at = from; at <= to; at += every) rows.push([at, { type: 'activity' }]);
  return rows;
};

/* ── Panel 1: thinking, twice. ───────────────────────────────────────────── */
const THINK: Row[] = [
  [300, { type: 'thinking_start' }],
  ...beat(800, 7_300, 450),
  [7_600, { type: 'thinking_end' }],
  [8_000, { type: 'thinking_start' }],
  ...beat(8_400, 15_600, 450),
  [15_800, { type: 'thinking_end' }],
];

/* ── Panel 2: working. Each tool of a kind, overlapping, then two subagents. ── */
interface Job {
  id: string;
  kind: Kind;
  at: number;
  end: number;
  label: string;
  sfx: string;
  sx: number;
  sy: number;
}
const JOBS: Job[] = [
  { id: 'r1', kind: 'read', at: 600, end: 2_300, label: 'READING', sfx: 'ガサッ', sx: -86, sy: -44 },
  { id: 's1', kind: 'search', at: 2_500, end: 4_000, label: 'SEARCHING', sfx: 'キョロ', sx: 52, sy: -50 },
  { id: 'e1', kind: 'edit', at: 4_200, end: 5_900, label: 'EDITING', sfx: 'カリカリ', sx: -92, sy: 14 },
  { id: 'h1', kind: 'shell', at: 6_100, end: 7_900, label: 'SHELL', sfx: 'ガチャ', sx: -84, sy: -40 },
  { id: 'w1', kind: 'web', at: 8_100, end: 9_700, label: 'FETCHING', sfx: 'ヒュン', sx: -80, sy: -40 },
  { id: 's2', kind: 'search', at: 10_300, end: 12_200, label: 'SEARCHING', sfx: 'キョロ', sx: 52, sy: -50 },
  { id: 'w2', kind: 'web', at: 10_400, end: 12_600, label: 'FETCHING', sfx: 'ヒュン', sx: -96, sy: 22 },
  { id: 'h2', kind: 'shell', at: 13_800, end: 15_500, label: 'SHELL', sfx: 'ガチャ', sx: -84, sy: -40 },
];
const SUBAGENTS: [number, number] = [9_900, 13_500];
const WORK: Row[] = [
  [300, { type: 'message_sent' }],
  [SUBAGENTS[0], { type: 'subagent_start', id: 'sa' }],
  [10_100, { type: 'subagent_start', id: 'sb' }],
  [12_900, { type: 'subagent_end', id: 'sa' }],
  [SUBAGENTS[1], { type: 'subagent_end', id: 'sb' }],
  ...JOBS.flatMap((job): Row[] => [
    [job.at, { type: 'tool_start', id: job.id, kind: job.kind }],
    [job.end, { type: 'tool_end', id: job.id }],
  ]),
  ...beat(300, 15_800, 400),
];

/* ── Panel 3: stalled. A call starts, then nothing arrives, then it resumes. ── */
const stall = (base: number, id: string): Row[] => [
  [base, { type: 'tool_start', id, kind: 'web' }],
  ...beat(base + 100, base + 1_600, 400),
  ...beat(base + 4_300, base + 5_900, 400),
  [base + 6_200, { type: 'tool_end', id }],
];
const STALLED: Row[] = [...stall(300, 'w1'), ...stall(8_300, 'w2')];

/* ── Panel 4: needs you. Two approvals, each waiting until it is answered. ── */
const PLEADS: Row[] = [
  [300, { type: 'message_sent' }],
  [500, { type: 'tool_start', id: 'e1', kind: 'edit' }],
  ...beat(600, 1_300, 400),
  [1_500, { type: 'tool_end', id: 'e1' }],
  [1_700, { type: 'needs_input', reason: 'approval', id: 'ap' }],
  [6_200, { type: 'input_resolved', id: 'ap' }],
  [6_400, { type: 'tool_start', id: 's2', kind: 'shell' }],
  ...beat(6_500, 7_900, 400),
  [8_000, { type: 'tool_end', id: 's2' }],
  [8_300, { type: 'needs_input', reason: 'question', id: 'qu' }],
  [12_000, { type: 'input_resolved', id: 'qu' }],
  [12_200, { type: 'tool_start', id: 'r3', kind: 'read' }],
  ...beat(12_300, 14_200, 400),
  [14_400, { type: 'tool_end', id: 'r3' }],
  [14_600, { type: 'thinking_start' }],
  ...beat(14_800, 15_800, 400),
];

/* ── Panel 5: crushed. A turn fails, then the next one recovers and finishes. ── */
const CRUSHED: Row[] = [
  [300, { type: 'message_sent' }],
  [500, { type: 'tool_start', id: 'x1', kind: 'shell' }],
  ...beat(600, 2_100, 400),
  [2_300, { type: 'tool_end', id: 'x1', ok: false }],
  [2_500, { type: 'turn_failed' }],
  [7_000, { type: 'message_sent' }],
  [7_200, { type: 'thinking_start' }],
  ...beat(7_500, 8_900, 400),
  [9_000, { type: 'thinking_end' }],
  [9_200, { type: 'tool_start', id: 'y1', kind: 'edit' }],
  ...beat(9_300, 11_100, 400),
  [11_200, { type: 'tool_end', id: 'y1' }],
  [11_500, { type: 'turn_done' }],
  [13_000, { type: 'message_sent' }],
  [13_100, { type: 'tool_start', id: 'z1', kind: 'read' }],
  ...beat(13_200, 15_200, 400),
  [15_400, { type: 'tool_end', id: 'z1' }],
];

/* ── Panel 6: celebrate. A turn is done, then celebrated; then another. ── */
const CHEER: Row[] = [
  [300, { type: 'message_sent' }],
  [500, { type: 'tool_start', id: 'a1', kind: 'read' }],
  ...beat(600, 1_600, 400),
  [1_800, { type: 'tool_end', id: 'a1' }],
  [1_900, { type: 'tool_start', id: 'b1', kind: 'shell' }],
  ...beat(2_000, 4_100, 400),
  [4_300, { type: 'tool_end', id: 'b1' }],
  [4_600, { type: 'turn_done' }],
  [4_800, { type: 'celebrate' }],
  [9_400, { type: 'message_sent' }],
  [9_600, { type: 'tool_start', id: 'c1', kind: 'edit' }],
  ...beat(9_700, 11_200, 400),
  [11_400, { type: 'tool_end', id: 'c1' }],
  [11_600, { type: 'turn_done' }],
  [11_800, { type: 'celebrate' }],
];

const ROWS: Row[][] = [THINK, WORK, STALLED, PLEADS, CRUSHED, CHEER];

export function StatesReel() {
  const [engines] = useState(() => CELLS.map(() => reelEngine(14)));
  const t = useClock();

  useScript(ROWS.flatMap((rows, i) => rows.map(([at, event]) => ({ at, run: () => engines[i]!.send(event) }))));

  const job = JOBS.find((j) => t >= j.at && t < j.end);
  const working = job
    ? `WORKING: ${job.label}`
    : t >= SUBAGENTS[0] && t < SUBAGENTS[1]
      ? 'WORKING: TWO SUBAGENTS'
      : 'WORKING: THE NEXT STEP';

  const [c1, c2, c3, c4, c5, c6] = [CELLS[0]!, CELLS[1]!, CELLS[2]!, CELLS[3]!, CELLS[4]!, CELLS[5]!];

  return (
    <Reel width={W} height={H} ms={MS}>
      {CELLS.map((cell, i) => (
        <Panel
          key={i}
          poly={box(cell.x, cell.y, PW, PH, 8)}
          fill={FILLS[i]}
          back={
            i === 5 ? (
              <g opacity={window01(t, 4_800, 9_400, 200, 300) * 0.7}>
                <FocusLines cx={cell.cx} cy={cell.cy} seed={Math.floor(t / 120)} inner={60} count={28} reach={230} />
              </g>
            ) : undefined
          }
        >
          <Spot x={cell.cx} y={cell.cy} size={AVATAR * 2.2}>
            <Maru engine={engines[i]!} size={AVATAR} trackCursor={false} announce={false} interactive={false} behavior={BEHAVIOR[i]} />
          </Spot>
        </Panel>
      ))}

      <Overlay>
        <ChapterTitle x={34} y={62} jp="状態" en="IT MIRRORS THE AGENT" sub="ONE STATE AT A TIME, ONLY FROM THE EVENTS YOU SEND" size={46} />
        <Seal x={1190} y={20} top="鏡" bottom="映" rotate={5} />

        {/* Panel 1: thinking. */}
        <Caption x={c1.x + 8} y={c1.y + PH - 34} jp="考える" en="THINKING IT THROUGH" />
        <Sfx text="ウーン" x={c1.cx - 100} y={c1.cy - 40} size={20} rotate={-8} opacity={window01(t, 1_000, 2_900, 160, 300) + window01(t, 8_900, 10_700, 160, 300)} />

        {/* Panel 2: working, one tool of each kind, and subagents. */}
        <Caption x={c2.x + 8} y={c2.y + PH - 34} jp="作業" en={working} />
        {JOBS.map((j) => (
          <Sfx key={j.id} text={j.sfx} x={c2.cx + j.sx} y={c2.cy + j.sy} size={20} rotate={j.sx > 0 ? 6 : -6} opacity={window01(t, j.at + 60, j.end, 120, 200)} />
        ))}

        {/* Panel 3: stalled, then the activity coming back. */}
        <Caption x={c3.x + 8} y={c3.y + PH - 34} jp="停滞" en="STALLED: NOTHING ARRIVES" />
        {[300, 8_300].map((base) => (
          <g key={base}>
            <Sfx text="シーン" x={c3.cx + 40} y={c3.cy - 52} size={22} rotate={-6} opacity={window01(t, base + 2_000, base + 4_200, 200, 200)} />
            <Sfx text="キタ!" x={c3.cx + 38} y={c3.cy - 52} size={24} rotate={-8} fill={RED} opacity={window01(t, base + 4_300, base + 5_900, 100, 300)} />
          </g>
        ))}

        {/* Panel 4: needs you, pleading. */}
        <Caption x={c4.x + 8} y={c4.y + PH - 34} jp="お願い" en="NEEDS YOU: IT WAITS FOR AN ANSWER" />
        <Sfx text="お願い!" x={c4.cx + 58} y={c4.cy + 8} size={22} rotate={-6} opacity={window01(t, 1_900, 6_000, 160, 300)} />
        <Sfx text="ねえ?" x={c4.cx + 58} y={c4.cy + 8} size={22} rotate={-6} opacity={window01(t, 8_500, 11_900, 160, 300)} />

        {/* Panel 5: crushed, then back up. */}
        <Caption x={c5.x + 8} y={c5.y + PH - 34} jp="失敗" en="TURN FAILED: THEN IT TRIES AGAIN" />
        <Sfx text="よし!" x={c5.cx + 40} y={c5.cy - 52} size={26} rotate={-8} fill={RED} opacity={window01(t, 11_600, 13_600, 120, 300)} />

        {/* Panel 6: celebrating. */}
        <Caption x={c6.x + 8} y={c6.y + PH - 34} jp="成功" en="TURN DONE: IT CELEBRATES" />
      </Overlay>
    </Reel>
  );
}
