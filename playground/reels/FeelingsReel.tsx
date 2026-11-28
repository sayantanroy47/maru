import { useState, type ReactElement } from 'react';
import { EMOTIONS, EMOTION_MS, Maru, type Emotion, type MaruProps } from '../../src';
import { Caption, ChapterTitle, clamp01, FocusLines, INK, JP, LATIN, Overlay, RED, Reel, Seal, SHEET, Spot, reelEngine, useClock, useScript, window01 } from '../manga';

/**
 * 気持ち, the feelings: every feeling there is, one Maru each on a grid of
 * tiles. Each one acts its feeling out again and again, a wave ripples across
 * the grid, and every couple of seconds one tile is spotlit in a sweep.
 */

const W = 1280;
const H = 620;
const MS = 12_000;

const COLS = 10;
const GX = 24;
const GAP_X = 12;
const GY = 146;
const GAP_Y = 8;
const CW = (W - GX * 2 - GAP_X * (COLS - 1)) / COLS;
const CH = 146;
/** The avatar's box: a little below the tile's top, with room for its label beneath. */
const AV = 84;
const AV_TOP = 12;

/** Japanese and English names, one for every feeling. The record makes a missing one a compile error. */
const LABELS: Record<Emotion, { jp: string; en: string }> = {
  joy: { jp: '喜び', en: 'JOY' },
  laugh: { jp: '大笑い', en: 'LAUGH' },
  love: { jp: '恋', en: 'LOVE' },
  proud: { jp: '誇り', en: 'PROUD' },
  determined: { jp: '決意', en: 'DETERMINED' },
  greet: { jp: '挨拶', en: 'GREET' },
  yes: { jp: 'はい', en: 'YES' },
  no: { jp: 'いいえ', en: 'NO' },
  shock: { jp: '衝撃', en: 'SHOCK' },
  confused: { jp: '困惑', en: 'CONFUSED' },
  nervous: { jp: '緊張', en: 'NERVOUS' },
  embarrassed: { jp: '恥ずかしい', en: 'EMBARRASSED' },
  sad: { jp: '悲しみ', en: 'SAD' },
  cry: { jp: '号泣', en: 'CRY' },
  angry: { jp: '怒り', en: 'ANGRY' },
  sleepy: { jp: '眠気', en: 'SLEEPY' },
  relieved: { jp: '安堵', en: 'RELIEVED' },
  smug: { jp: '得意顔', en: 'SMUG' },
  curious: { jp: '好奇心', en: 'CURIOUS' },
  bored: { jp: '退屈', en: 'BORED' },
  awe: { jp: '感嘆', en: 'AWE' },
  disgust: { jp: '嫌悪', en: 'DISGUST' },
  mischief: { jp: '悪戯', en: 'MISCHIEF' },
  grateful: { jp: '感謝', en: 'GRATEFUL' },
  excited: { jp: '興奮', en: 'EXCITED' },
  scared: { jp: '怖い', en: 'SCARED' },
  sulk: { jp: '拗ね', en: 'SULK' },
  shy: { jp: '照れ', en: 'SHY' },
  exhausted: { jp: '疲労', en: 'EXHAUSTED' },
  panic: { jp: 'パニック', en: 'PANIC' },
};

/** Grid position of the i-th feeling, read along the rows. */
const colOf = (i: number) => i % COLS;
const rowOf = (i: number) => Math.floor(i / COLS);
const tileX = (i: number) => GX + colOf(i) * (CW + GAP_X);
const tileY = (i: number) => GY + rowOf(i) * (CH + GAP_Y);
const centreX = (i: number) => tileX(i) + CW / 2;
const centreY = (i: number) => tileY(i) + AV_TOP + AV / 2;

/** The wave: each tile starts a little after the one to its left and above it. */
const startOf = (i: number) => 250 + colOf(i) * 45 + rowOf(i) * 30;

/** The spotlight: one tile every 1.9 s, through the grid from left to right, by (column, row). */
const SPOT_FIRST = 400;
const SPOT_EVERY = 1_900;
const SPOT_HOLD = 1_700;
const SPOTS: [number, number][] = [
  [0, 1],
  [2, 0],
  [4, 2],
  [5, 1],
  [7, 0],
  [9, 2],
];
const SPOT_INDEX = SPOTS.map(([c, r]) => r * COLS + c);

/** How much a tile is spotlit at time t: 0 to 1. */
function litOf(i: number, t: number): number {
  const k = SPOT_INDEX.indexOf(i);
  if (k < 0) return 0;
  const from = SPOT_FIRST + k * SPOT_EVERY;
  return window01(t, from, from + SPOT_HOLD, 200, 320);
}

const BEHAVIOR: MaruProps['behavior'] = { roam: 0, pastimes: false, superpowers: false };
const LOOK: MaruProps['look'] = { eyeStyle: 'anime' };

export function FeelingsReel() {
  const [engines] = useState(() => EMOTIONS.map(() => reelEngine(14)));
  const t = useClock();

  // Each feeling is acted out again each time its own length runs out, with a
  // little overlap so there is never a moment between two.
  useScript(
    EMOTIONS.flatMap((emotion, i) => {
      const period = EMOTION_MS[emotion];
      const steps: { at: number; run: () => void }[] = [];
      for (let at = startOf(i); at < MS; at += period) {
        steps.push({ at, run: () => engines[i]?.send({ type: 'express', emotion, ms: period + 150 }) });
      }
      return steps;
    }),
  );

  const lit = EMOTIONS.map((_, i) => litOf(i, t));

  const tiles: ReactElement[] = [];
  const clips: ReactElement[] = [];
  EMOTIONS.forEach((_, i) => {
    const x = tileX(i);
    const y = tileY(i);
    clips.push(
      <clipPath key={i} id={`feel-tile-${i}`}>
        <rect x={x} y={y} width={CW} height={CH} />
      </clipPath>,
    );
    const on = lit[i]!;
    tiles.push(
      <g key={i}>
        <rect x={x} y={y} width={CW} height={CH} fill={SHEET} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        {on > 0 && (
          <g clipPath={`url(#feel-tile-${i})`}>
            <g opacity={on * 0.85}>
              <FocusLines cx={centreX(i)} cy={centreY(i)} seed={Math.floor(t / 120) + i * 13} inner={AV * 0.55} count={30} reach={300} squash={0.9} color={RED} />
            </g>
          </g>
        )}
        {on > 0 && <rect x={x + 2} y={y + 2} width={CW - 4} height={CH - 4} fill="none" stroke={RED} strokeWidth={5 * on} strokeLinejoin="round" opacity={on} />}
      </g>,
    );
  });

  return (
    <Reel width={W} height={H} ms={MS}>
      {/* The tiles, under the avatars. */}
      <Overlay>
        <defs>{clips}</defs>
        {tiles}
      </Overlay>

      {EMOTIONS.map((emotion, i) => (
        <Spot key={emotion} x={centreX(i)} y={centreY(i)} size={AV}>
          {/* Faded in on the clock: the first frames are drawn before the avatar has painted. */}
          <div style={{ opacity: clamp01((t - 120) / 320) }}>
            <Maru engine={engines[i]!} size={AV} look={LOOK} trackCursor={false} interactive={false} announce={false} behavior={BEHAVIOR} />
          </div>
        </Spot>
      ))}

      <Overlay>
        <ChapterTitle x={40} y={82} jp="気持ち" en="FEELINGS" sub={`${EMOTIONS.length} FEELINGS, EACH ACTED OUT`} size={52} />
        <Caption x={520} y={96} jp="全部の表情" en="EVERY FACE" />
        <Seal x={1170} y={30} top="気" bottom="持" size={60} rotate={6} />

        {EMOTIONS.map((emotion, i) => {
          const cx = centreX(i);
          const base = tileY(i);
          const on = lit[i]!;
          const { jp, en } = LABELS[emotion];
          return (
            <g key={emotion}>
              <g transform={`translate(${cx} ${base + 116}) scale(${1 + 0.18 * on})`}>
                <text x="0" y="0" textAnchor="middle" fontFamily={JP} fontWeight="700" fontSize="13" fill={on > 0.5 ? RED : INK} stroke={SHEET} strokeWidth="3" strokeLinejoin="round" paintOrder="stroke">
                  {jp}
                </text>
              </g>
              <text x={cx} y={base + 131} textAnchor="middle" fontFamily={LATIN} fontWeight="700" fontSize="10" letterSpacing="0.8" fill={INK}>
                {en}
              </text>
            </g>
          );
        })}
      </Overlay>
    </Reel>
  );
}
