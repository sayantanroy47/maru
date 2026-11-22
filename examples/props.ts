/**
 * A set of props for the tools of a working engineering harness, one per
 * family of tool:
 *
 *   ticket     an issue tracker             a ticket on a clipboard, boxes being ticked
 *   blueprint  architecture, requirements   a blueprint held open in both hands
 *   page       a wiki                       a ring-bound page with a bookmark
 *   printout   log streams                  a logger feeding out paper tape
 *   cable      network captures             a network plug with packets leaving it
 *   branch     version control              the branch symbol
 *   device     live hardware on a bench     a control unit on probe leads; hard hat on
 *   graph      a code graph                 a little network, one node lit at a time
 *   sonar      static analysis              a sonar scope, sweeping
 *
 * Shell, read, edit and search keep the built-in wrench, book, pencil and
 * magnifier. The drawings are generic objects, not anyone's logo.
 *
 * Which of your tools holds which prop is yours to say, in your tool table:
 *
 *   const tools = defineTools(
 *     { search_issues: { kind: 'search', prop: 'ticket' }, flash_board: { kind: 'other', prop: 'device' } },
 *     { props: WORK_PROPS },
 *   );
 *   <Maru customProps={WORK_PROPS} ... />
 *
 * They also show the whole format: `branch` is a 24 x 24 icon fitted with
 * `viewBox`, `printout`, `graph` and `sonar` flip through several drawings,
 * and `device` is handled with care and puts a hard hat on.
 */
import { defineProps, type PropShape } from '../src/core';

/** Outline weight that matches the built-in props. */
const O = 1.7;

const r2 = (value: number): number => Math.round(value * 100) / 100;

const circle = (cx: number, cy: number, r: number): string =>
  `M${r2(cx - r)} ${cy}a${r} ${r} 0 1 0 ${r2(r * 2)} 0a${r} ${r} 0 1 0 ${r2(-r * 2)} 0Z`;

// ── ticket ────────────────────────────────────────────────────────────────
const ticket = (ticks: number): PropShape[] => [
  { d: 'M-13 -15H13Q15 -15 15 -13V15Q15 17 13 17H-13Q-15 17 -15 15V-13Q-15 -15 -13 -15Z', fill: 'wood', stroke: 'outline', width: O },
  { d: 'M-11.4 -11H11.4V14H-11.4Z', fill: 'paper', stroke: 'outline', width: 1.1 },
  { d: 'M-11.4 -11H11.4V-5.6H-11.4Z', fill: 'drop' },
  { d: 'M-8 -8.3H1', stroke: 'paper', width: 1.5 },
  { d: 'M-5.4 -18.4H5.4V-12.6H-5.4Z', fill: 'metal', stroke: 'outline', width: 1.3 },
  { d: 'M-8.6 -2.6H-4.6V1.4H-8.6ZM-8.6 5H-4.6V9H-8.6Z', fill: 'paper', stroke: 'outline', width: 1.1 },
  { d: 'M-2 -0.6H8M-2 7H6', stroke: 'outline', width: 1.3, opacity: 0.45 },
  {
    d: ticks > 1 ? 'M-8.2 -0.9L-6.8 0.7L-4.2 -3M-8.2 6.7L-6.8 8.3L-4.2 4.6' : 'M-8.2 -0.9L-6.8 0.7L-4.2 -3',
    stroke: 'leaf',
    width: 1.8,
  },
];

// ── printout ──────────────────────────────────────────────────────────────
const printout = (shift: number): PropShape[] => {
  const rows = [-12.6, -9.2, -5.8, -2.4].map((y) => r2(y + shift));
  const widths = [9.4, 10.8, 7, 10];
  const text = rows.map((y, index) => `M-5.4 ${y}H${r2(-5.4 + (widths[index] ?? 9))}`).join('');
  return [
    { d: 'M-8 4V-16L-5.3 -18.4L-2.7 -16L0 -18.4L2.7 -16L5.3 -18.4L8 -16V4Z', fill: 'paper', stroke: 'outline', width: 1.2 },
    { d: text, stroke: 'outline', width: 1.1, opacity: 0.5 },
    { d: `M-5.4 ${rows[1]}H1.4`, stroke: 'error', width: 1.5 },
    { d: 'M-13 3H13Q15 3 15 5V14Q15 16 13 16H-13Q-15 16 -15 14V5Q-15 3 -13 3Z', fill: 'metalShade', stroke: 'outline', width: O },
    { d: 'M-9.6 5.6H9.6', stroke: 'outline', width: 2 },
    { d: circle(-9.6, 11, 1.9), fill: 'metal', stroke: 'outline', width: 0.9 },
    { d: circle(10.2, 11, 1.5), fill: 'leaf' },
    { d: 'M-4 11H5', stroke: 'paper', width: 1.1, opacity: 0.5 },
  ];
};

// ── cable ─────────────────────────────────────────────────────────────────
const envelope = (x: number, y: number): string =>
  `M${x} ${y}h7.6v5.4h-7.6ZM${x} ${y}l3.8 3l3.8 -3`;

const cable = (far: boolean): PropShape[] => [
  { d: 'M0 6C0 15 -11 12 -11 20', stroke: 'outline', width: 5.2 },
  { d: 'M0 6C0 15 -11 12 -11 20', stroke: 'drop', width: 2.9 },
  { d: 'M-3.2 -15.6H3.2V-12H-3.2Z', fill: 'glass', stroke: 'outline', width: 1.2 },
  { d: 'M-7.4 -12H7.4V6H-7.4Z', fill: 'glass', stroke: 'outline', width: O },
  { d: 'M-4.5 -9.6V-3.6M-1.5 -9.6V-3.6M1.5 -9.6V-3.6M4.5 -9.6V-3.6', stroke: 'spark', width: 1.6 },
  { d: 'M-5 1.6H5', stroke: 'paper', width: 1.2, opacity: 0.7 },
  {
    d: far ? envelope(13, -17) + envelope(19.4, -6) : envelope(10.4, -12.6) + envelope(16.4, -1.4),
    fill: 'paper',
    stroke: 'outline',
    width: 1,
  },
];

// ── device ───────────────────────────────────────────────────────────────────
const RED_LEAD = 'M-9 -9C-13 -17 -20 -14 -18.4 -6.4';
const BLACK_LEAD = 'M9 -9C13 -17 20 -14 18.4 -6.4';

const device = (lit: boolean): PropShape[] => [
  { d: RED_LEAD, stroke: 'outline', width: 3.2 },
  { d: RED_LEAD, stroke: 'error', width: 1.6 },
  { d: BLACK_LEAD, stroke: 'outline', width: 3.2 },
  { d: BLACK_LEAD, stroke: 'metalShade', width: 1.6 },
  { d: 'M-20.2 -7L-16.6 -7L-18.4 -1.4ZM20.2 -7L16.6 -7L18.4 -1.4Z', fill: 'metal', stroke: 'outline', width: 0.9 },
  { d: 'M-6 10H6V15.4H-6Z', fill: 'outline' },
  { d: 'M-3.6 12.4V14.4M-1.2 12.4V14.4M1.2 12.4V14.4M3.6 12.4V14.4', stroke: 'spark', width: 1.1 },
  { d: 'M-14 -9H14Q16 -9 16 -7V9Q16 11 14 11H-14Q-16 11 -16 9V-7Q-16 -9 -14 -9Z', fill: 'metal', stroke: 'outline', width: O },
  { d: 'M-11 -4.6H2M-11 -1H2M-11 2.6H2M-11 6.2H2', stroke: 'metalShade', width: 1.6 },
  { d: 'M5.6 -5.6H12.6V-1H5.6Z', fill: 'paper', stroke: 'outline', width: 0.8 },
  { d: circle(9.2, 5.2, 2.1), fill: lit ? 'leaf' : 'metalShade', stroke: 'outline', width: 0.9 },
  { d: 'M-13 -6.6H-4', stroke: 'paper', width: 1.1, opacity: 0.7 },
];

// ── graph ─────────────────────────────────────────────────────────────────
const NODES: readonly [number, number][] = [
  [-12, -10],
  [8, -13],
  [0, 0],
  [-10, 11],
  [13, 8],
];
const EDGES = 'M-12 -10L0 0M8 -13L0 0M0 0L-10 11M0 0L13 8M-12 -10L-10 11M8 -13L13 8';

const graph = (lit: number): PropShape[] => [
  { d: EDGES, stroke: 'outline', width: 3.3 },
  { d: EDGES, stroke: 'paper', width: 1.3 },
  { d: NODES.filter((_, index) => index !== lit).map(([x, y]) => circle(x, y, 3.7)).join(''), fill: 'drop', stroke: 'outline', width: 1.3 },
  { d: circle(NODES[lit]?.[0] ?? 0, NODES[lit]?.[1] ?? 0, 5), fill: 'spark', stroke: 'outline', width: 1.4 },
];

// ── sonar ─────────────────────────────────────────────────────────────────
const sonar = (angle: number): PropShape[] => {
  const at = (deg: number): string => {
    const a = (deg * Math.PI) / 180;
    return `${r2(15 * Math.cos(a))} ${r2(15 * Math.sin(a))}`;
  };
  return [
    { d: 'M-7 14H7L10.4 20H-10.4Z', fill: 'metalShade', stroke: 'outline', width: 1.3 },
    { d: circle(0, 0, 16.4), fill: 'metal', stroke: 'outline', width: O },
    { d: circle(0, 0, 13.6), fill: 'leaf', stroke: 'outline', width: 1.2 },
    { d: circle(0, 0, 9) + circle(0, 0, 4.4) + 'M-13.6 0H13.6M0 -13.6V13.6', stroke: 'paper', width: 0.8, opacity: 0.45 },
    // The sweep: a wedge trailing behind the leading line.
    { d: `M0 0L${at(angle - 46)}A15 15 0 0 1 ${at(angle)}Z`, fill: 'paper', opacity: 0.4 },
    { d: `M0 0L${at(angle)}`, stroke: 'paper', width: 1.4 },
    { d: circle(6.4, -5.4, 1.5) + circle(-5, 6.6, 1.2), fill: 'spark' },
  ];
};

const BRANCH_LINE = 'M6 7.6V16.4M18 10.6A9 9 0 0 1 8.7 19';

export const WORK_PROPS = defineProps({
  ticket: {
    shapes: ticket(1),
    frames: [ticket(2)],
    frameMs: 1_100,
    scale: 1.15,
    motion: 'bob',
    grip: [{ x: 0, y: 17 }],
    emits: { kind: 'glint', everyMs: 2_200, at: { x: -6.4, y: 0 } },
  },

  blueprint: {
    shapes: [
      { d: 'M-16 -10H16V10H-16Z', fill: 'drop', stroke: 'outline', width: O },
      { d: 'M-9 -6H-3V-2H-9ZM3 -6H9V-2H3ZM-3 3H3V7H-3Z', stroke: 'paper', width: 1.3 },
      { d: 'M-6 -2V0.6H0V3M6 -2V0.6H0', stroke: 'paper', width: 1.1 },
      { d: 'M-12.4 6.6H-7M7 6.6H12.4M9.6 4.4V8.8', stroke: 'paper', width: 0.9, opacity: 0.6 },
      { d: 'M-16 -11.4Q-20.4 -11.4 -20.4 0Q-20.4 11.4 -16 11.4Q-12.6 11.4 -12.6 0Q-12.6 -11.4 -16 -11.4Z', fill: 'paper', stroke: 'outline', width: 1.3 },
      { d: 'M16 -11.4Q20.4 -11.4 20.4 0Q20.4 11.4 16 11.4Q12.6 11.4 12.6 0Q12.6 -11.4 16 -11.4Z', fill: 'paper', stroke: 'outline', width: 1.3 },
      { d: 'M-17.4 -7V7M17.4 -7V7', stroke: 'metalShade', width: 1.2, opacity: 0.7 },
    ],
    hold: 'front',
    motion: 'bob',
    scale: 1.1,
    grip: [
      { x: -17, y: 2 },
      { x: 17, y: 2 },
    ],
  },

  page: {
    shapes: [
      { d: 'M-12 -15H12V9L5 16H-12Z', fill: 'paper', stroke: 'outline', width: O },
      { d: 'M12 9H5V16Z', fill: 'metalShade', stroke: 'outline', width: 1.1 },
      { d: 'M5.6 -15V-3.4L8 -6L10.4 -3.4V-15Z', fill: 'love', stroke: 'outline', width: 1 },
      { d: 'M-8.6 -8.6H2', stroke: 'drop', width: 2.8 },
      { d: 'M-8.6 -3.4H8.6M-8.6 0.4H8.6M-8.6 4.2H2', stroke: 'outline', width: 1.2, opacity: 0.45 },
      { d: 'M-8.6 7.6H-1V12.6H-8.6Z', fill: 'leaf', stroke: 'outline', width: 0.8 },
      { d: 'M-8 -17.8V-12.4M-2.7 -17.8V-12.4M2.7 -17.8V-12.4M8 -17.8V-12.4', stroke: 'outline', width: 2.8 },
      { d: 'M-8 -17.4V-12.8M-2.7 -17.4V-12.8M2.7 -17.4V-12.8M8 -17.4V-12.8', stroke: 'metal', width: 1.2 },
    ],
    scale: 1.15,
    motion: 'bob',
    grip: [{ x: 0, y: 16 }],
  },

  printout: {
    shapes: printout(0),
    frames: [printout(-1.15), printout(-2.3)],
    frameMs: 170,
    scale: 1.2,
    motion: 'still',
    grip: [{ x: 0, y: 16 }],
  },

  cable: {
    shapes: cable(false),
    frames: [cable(true)],
    frameMs: 260,
    scale: 1.2,
    motion: 'bob',
    grip: [{ x: 0, y: 6 }],
  },

  // An icon drawn on a 24 x 24 grid, pasted in as it is and fitted by `viewBox`.
  branch: {
    viewBox: [0, 0, 24, 24],
    size: 40,
    shapes: [
      { d: BRANCH_LINE, stroke: 'outline', width: 4.8 },
      { d: BRANCH_LINE, stroke: 'paper', width: 2.2 },
      { d: circle(6, 5, 2.7) + circle(6, 19, 2.7) + circle(18, 8, 2.7), fill: 'spark', stroke: 'outline', width: 1.4 },
    ],
    motion: 'bob',
    grip: [{ x: 6, y: 22 }],
  },

  // Live hardware: held steady, watched closely, hard hat on.
  device: {
    shapes: device(true),
    frames: [device(false)],
    frameMs: 420,
    scale: 1.15,
    motion: 'still',
    careful: true,
    wear: 'hardhat',
    grip: [{ x: 0, y: 14 }],
    emits: { kind: 'bolt', everyMs: 1_700, at: { x: -18.4, y: -3 } },
  },

  graph: {
    shapes: graph(0),
    frames: [graph(2), graph(4), graph(1), graph(2), graph(3)],
    frameMs: 300,
    scale: 1.2,
    hold: 'high',
    motion: 'bob',
    grip: [{ x: 0, y: 14 }],
  },

  sonar: {
    shapes: sonar(-90),
    frames: [sonar(-30), sonar(30), sonar(90), sonar(150), sonar(210)],
    frameMs: 170,
    scale: 1.1,
    hold: 'high',
    motion: 'still',
    grip: [{ x: 0, y: 19 }],
    emits: { kind: 'glint', everyMs: 1_020, at: { x: 6.4, y: -5.4 } },
  },
});

export type WorkProp = keyof typeof WORK_PROPS;
