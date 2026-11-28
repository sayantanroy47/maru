import { useState } from 'react';
import { Maru, type Emotion, type PastimeMood, type PaletteName, type PastimeName } from '../../src';
import { Caption, ChapterTitle, FocusLines, INK, MOON, Overlay, Panel, Reel, SpeedLines, Sfx, SHEET, Spot, box, reelEngine, seeded, useClock, useScript, window01 } from '../manga';

/**
 * 暇つぶし, PASTIMES: six panels, each a Maru playing a different pastime to
 * the version and feeling that makes the best punchline. The pastimes start a
 * fraction apart and end one after another, reading left to right, top to
 * bottom, like a page of gags.
 */

const W = 1280;
const H = 576;
const MS = 11_300;

const PANEL_W = 408;
const PANEL_H = 213;
const LEAN = 9;
const COLS = [16, 436, 856];
const ROWS = [124, 349];
const MARU = 88;
/** Each panel in a colour of its own, so the six read apart. */
const PALETTE: Record<string, PaletteName> = { plane: 'classic', gum: 'rose', music: 'violet', game: 'mint', coffee: 'sun', movie: 'classic' };

/** A piece of lettering at an offset from the avatar's centre, shown from `at` for `hold` ms. */
type Beat = { at: number; hold: number; text: string; dx: number; dy: number; size: number; rot: number; burst?: number };

type Spec = {
  name: PastimeName;
  version: string;
  feeling: Emotion;
  hour: number;
  start: number;
  cell: [number, number];
  night?: boolean;
  jp: string;
  en: string;
  beats: Beat[];
  /** When the focus lines come in, for the big punchlines. */
  lines?: { at: number; hold: number; color: string };
  /** Speed lines behind something flying past, from an offset from the avatar's centre. */
  speed?: { at: number; hold: number; dx: number; dy: number; w: number; h: number };
};

const SPECS: Spec[] = [
  {
    name: 'plane',
    version: 'bonk',
    feeling: 'embarrassed',
    hour: 14,
    start: 1_000,
    cell: [0, 0],
    jp: '紙飛行機',
    en: 'PAPER PLANE · BONK',
    beats: [
      { at: 2_000, hold: 900, text: 'ヒュン', dx: 112, dy: -48, size: 24, rot: -12 },
      { at: 3_700, hold: 1_600, text: 'ボコッ', dx: 100, dy: 38, size: 30, rot: -8, burst: 46 },
    ],
    speed: { at: 1_900, hold: 1_700, dx: 56, dy: -34, w: 170, h: 56 },
  },
  {
    name: 'gum',
    version: 'float',
    feeling: 'scared',
    hour: 14,
    start: 1_200,
    cell: [1, 0],
    jp: '風船ガム',
    en: 'BUBBLE GUM · UP AND AWAY',
    beats: [
      { at: 2_200, hold: 1_000, text: 'ぷくぅ', dx: -102, dy: -50, size: 24, rot: -10 },
      { at: 5_500, hold: 1_200, text: 'ガガガ', dx: 100, dy: -48, size: 26, rot: 9 },
    ],
  },
  {
    name: 'music',
    version: 'jam',
    feeling: 'love',
    hour: 14,
    start: 600,
    cell: [2, 0],
    jp: '音楽',
    en: 'MUSIC · JAM SESSION',
    beats: [
      { at: 1_500, hold: 1_500, text: 'ノリノリ', dx: -116, dy: 46, size: 24, rot: -7 },
      { at: 6_900, hold: 1_700, text: 'ドキッ', dx: 86, dy: -66, size: 28, rot: 8 },
    ],
  },
  {
    name: 'game',
    version: 'ragequit',
    feeling: 'angry',
    hour: 14,
    start: 150,
    cell: [0, 1],
    jp: 'ゲーム',
    en: 'GAME · RAGE-QUIT',
    beats: [
      { at: 3_400, hold: 1_300, text: 'ガオッ', dx: -104, dy: -52, size: 26, rot: -9 },
      { at: 5_200, hold: 1_400, text: 'ガン!', dx: 98, dy: -54, size: 40, rot: -10, burst: 58 },
      { at: 7_100, hold: 1_200, text: 'フンッ', dx: -104, dy: 54, size: 22, rot: 7 },
    ],
    lines: { at: 5_150, hold: 1_200, color: INK },
  },
  {
    name: 'coffee',
    version: 'hot',
    feeling: 'panic',
    hour: 14,
    start: 300,
    cell: [1, 1],
    jp: '珈琲',
    en: 'COFFEE · SCALDING',
    beats: [
      { at: 2_300, hold: 1_500, text: 'アチッ', dx: -100, dy: -52, size: 28, rot: -10, burst: 40 },
      { at: 6_300, hold: 1_300, text: 'ヒィッ', dx: 104, dy: -50, size: 24, rot: 8 },
    ],
  },
  {
    name: 'movie',
    version: 'horror',
    feeling: 'scared',
    hour: 22,
    start: 0,
    cell: [2, 1],
    night: true,
    jp: '映画',
    en: 'MOVIE · TOO SCARY',
    beats: [
      { at: 1_600, hold: 1_400, text: 'ゴゴゴ', dx: -104, dy: -52, size: 22, rot: -8 },
      { at: 5_800, hold: 2_400, text: 'ぎゃーっ!', dx: 96, dy: -58, size: 30, rot: 6, burst: 56 },
    ],
    lines: { at: 5_750, hold: 1_800, color: MOON },
  },
];

export function PastimesReel() {
  const t = useClock();
  return (
    <Reel width={W} height={H} ms={MS}>
      {SPECS.map((spec) => (
        <Cell key={`${spec.name}-${spec.version}`} spec={spec} t={t} />
      ))}
      <Overlay>
        <ChapterTitle x={40} y={72} jp="暇つぶし" en="PASTIMES" sub="39 PASTIMES · 157 WAYS THEY TURN OUT" size={50} />
        {SPECS.map((spec) => {
          const { x, y, cx, cy } = place(spec);
          return (
            <g key={`${spec.name}-${spec.version}-lettering`}>
              <Caption x={x + 16} y={y + 12} jp={spec.jp} en={spec.en} />
              {spec.beats.map((beat) => {
                const opacity = window01(t, spec.start + beat.at, spec.start + beat.at + beat.hold, 90, 260);
                // Lettering is set from its first character, so centre it on the offset.
                const bx = cx + beat.dx - ((([...beat.text].length - 1) * beat.size * 0.86) / 2);
                const by = cy + beat.dy;
                return (
                  <g key={beat.text}>
                    {beat.burst && opacity > 0 && <Burst x={cx + beat.dx} y={cy + beat.dy} r={beat.burst} opacity={opacity} seed={beat.at} />}
                    <Sfx text={beat.text} x={bx} y={by} size={beat.size} rotate={beat.rot} opacity={opacity} fill={INK} stroke={SHEET} />
                  </g>
                );
              })}
            </g>
          );
        })}
      </Overlay>
    </Reel>
  );
}

/** Where a cell's panel and its avatar sit on the page. */
function place(spec: Spec) {
  const x = COLS[spec.cell[0]]!;
  const y = ROWS[spec.cell[1]]!;
  return { x, y, cx: x + PANEL_W / 2, cy: y + PANEL_H / 2 + 14 };
}

function Cell({ spec, t }: { spec: Spec; t: number }) {
  const [engine] = useState(() => reelEngine(spec.hour));
  useScript([
    {
      at: 0,
      run: () => engine.send({ type: 'pastime', name: spec.name, version: spec.version, mood: 'easy' as PastimeMood, feeling: spec.feeling }),
    },
  ]);
  const { x, y, cx, cy } = place(spec);
  const poly = box(x, y, PANEL_W, PANEL_H, LEAN);
  const lines = spec.lines;
  const linesOn = lines ? window01(t, spec.start + lines.at, spec.start + lines.at + lines.hold, 60, 220) : 0;
  const speed = spec.speed;
  const speedOn = speed ? window01(t, spec.start + speed.at, spec.start + speed.at + speed.hold, 120, 300) : 0;
  const back = (
    <>
      {lines && linesOn > 0 && (
        <g opacity={linesOn * 0.9}>
          <FocusLines cx={cx} cy={cy} seed={Math.floor((t - spec.start) / 120)} inner={58} count={38} reach={520} squash={0.8} color={lines.color} />
        </g>
      )}
      {speed && speedOn > 0 && (
        <g opacity={speedOn}>
          <SpeedLines x={cx + speed.dx} y={cy + speed.dy} w={speed.w} h={speed.h} seed={Math.floor((t - spec.start) / 160) + 3} count={22} />
        </g>
      )}
    </>
  );
  return (
    <Panel poly={poly} fill={spec.night ? 'night' : 'sheet'} back={back}>
      <Spot x={cx} y={cy} size={MARU * 2.6}>
        <Maru engine={engine} size={MARU} palette={PALETTE[spec.name]} trackCursor={false} interactive={false} announce={false} behavior={{ superpowers: false }} />
      </Spot>
    </Panel>
  );
}

/** A jagged burst behind a sound effect, for a hit. */
function Burst({ x, y, r, opacity, seed }: { x: number; y: number; r: number; opacity: number; seed: number }) {
  const rand = seeded(seed + 1);
  const pts: string[] = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = i % 2 === 0 ? 1 : 0.6;
    const rr = r * k * (0.85 + rand() * 0.3);
    pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr * 0.8).toFixed(1)}`);
  }
  return <polygon points={pts.join(' ')} fill={SHEET} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" opacity={opacity} />;
}
