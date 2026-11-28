import { useMemo, useState } from 'react';
import { Maru, SUPERPOWERS, SUPERPOWER_NAMES, superpowerTitle } from '../../src';
import { Caption, ChapterTitle, FocusLines, HEAVY, INK, JP, LATIN, MOON, Overlay, Panel, points, RED, Reel, SHEET, Sfx, Spot, easeOut, reelEngine, useClock, useScript, window01, type Poly } from '../manga';

/**
 * 必殺技, the superpowers: Maru powers up, holds the golden form, then three
 * moves back to back, each played for its full length with a breath between.
 * The hero panel is night, and the moves are framed inside it.
 */

const GOLD = '#f2c451';
const HERO: Poly = [
  [440, 12],
  [1268, 12],
  [1268, 528],
  [412, 528],
];
const AVATAR_X = 842;
const AVATAR_Y = 282;
const SIZE = 150;
/** The size the moves are framed for: a close-up is kept as framed on this avatar. */
const STAGE = 110;
const BREATH = 600;
const TAIL = 700;
const POWER_DOWN_AT = 3_000;
/** The moves, in order, and where in each the power is let go (a fraction of its length): the burst the focus lines sit on. */
const MOVES: { id: string; release: number }[] = [
  { id: 'chargedPalmBeam', release: 0.52 },
  { id: 'slicingShrineDomain', release: 0.52 },
  { id: 'gatheredEnergySphere', release: 0.77 },
];

interface Beat {
  id: string;
  at: number;
  ms: number;
  /** When the power is let go, in ms from the start of the reel. */
  release: number;
}

/** The script: the power-up, then each move in turn with a breath between, then a last breath. */
function plan(): { beats: Beat[]; ms: number } {
  let at = POWER_DOWN_AT + BREATH;
  const beats: Beat[] = [];
  for (const { id, release } of MOVES) {
    const ms = SUPERPOWERS[id]?.ms ?? 8_000;
    beats.push({ id, at, ms, release: at + ms * release });
    at += ms + BREATH;
  }
  return { beats, ms: at - BREATH + TAIL };
}

export function SuperpowersReel() {
  const [engine] = useState(() => reelEngine(14));
  const [{ beats, ms }] = useState(plan);
  const t = useClock();

  useScript([
    { at: 0, run: () => engine.send({ type: 'power_up' }) },
    { at: POWER_DOWN_AT, run: () => engine.send({ type: 'power_down' }) },
    ...beats.map((beat) => ({ at: beat.at, run: () => engine.send({ type: 'superpower', name: beat.id }) })),
  ]);

  const behavior = useMemo(() => ({ roam: 0, pastimes: false, superpowers: true, superpowerStage: STAGE }), []);

  /** The golden form: rising as the power comes on, gone when it is let go. */
  const aura = window01(t, 0, POWER_DOWN_AT, 700, 400);
  const flashes = [POWER_DOWN_AT, ...beats.map((beat) => beat.release)].map((at) => window01(t, at, at + 320, 40, 260) * 0.45);
  const flash = Math.max(0, ...flashes);

  const back = (
    <>
      <defs>
        <radialGradient id="sr-aura" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={GOLD} stopOpacity="0.95" />
          <stop offset="0.45" stopColor={GOLD} stopOpacity="0.4" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={AVATAR_X} cy={AVATAR_Y} r={330} fill="url(#sr-aura)" opacity={aura} />
      <g opacity={aura * 0.55}>
        <FocusLines cx={AVATAR_X} cy={AVATAR_Y} seed={Math.floor(t / 120)} inner={150} count={34} reach={900} squash={0.9} color={GOLD} />
      </g>
      {beats.map((beat) => {
        const from = beat.release;
        const k = (t - from) / 800;
        if (k < 0 || k > 1) return null;
        return (
          <g key={beat.id} opacity={1 - k}>
            <FocusLines cx={AVATAR_X} cy={AVATAR_Y} seed={Math.floor(t / 80)} inner={90 + 420 * easeOut(k)} count={44} reach={1100} color={MOON} />
          </g>
        );
      })}
    </>
  );

  const rows = [
    { jp: '覚醒', en: 'POWER-UP', from: 0, to: POWER_DOWN_AT },
    ...beats.map((beat) => ({ jp: '必殺技', en: superpowerTitle(beat.id).toUpperCase(), from: beat.at, to: beat.at + beat.ms })),
  ];

  return (
    <Reel width={1280} height={540} ms={ms}>
      <Panel poly={HERO} fill="night" back={back} />

      <Spot x={AVATAR_X} y={AVATAR_Y} size={SIZE * 2.6}>
        <Maru engine={engine} size={SIZE} trackCursor={false} interactive={false} announce={false} behavior={behavior} />
      </Spot>

      <Overlay>
        <ChapterTitle x={40} y={104} jp="必殺技" en="SUPERPOWERS" sub={`${SUPERPOWER_NAMES.length} MOVES · ONE AT RANDOM, ON DEMAND`} size={92} />

        {rows.map((row, i) => {
          const on = t >= row.from && t < row.to;
          return (
            <g key={i} transform={`translate(40 ${236 + i * 76})`} opacity={on ? 1 : 0.38}>
              <text fontFamily={HEAVY} fontSize="40" fill={on ? RED : INK} stroke={INK} strokeWidth={on ? 1.5 : 0}>
                {i + 1}
              </text>
              <text x="40" y="-6" fontFamily={JP} fontWeight="700" fontSize="26" fill={INK}>
                {row.jp}
              </text>
              <text x="41" y="16" fontFamily={LATIN} fontWeight="700" fontSize="11" letterSpacing="1.6" fill={INK}>
                {row.en}
              </text>
            </g>
          );
        })}

        <Caption x={452} y={492} jp="覚醒" en="POWER-UP" opacity={window01(t, 0, POWER_DOWN_AT, 200, 200)} />
        {beats.map((beat) => (
          <Caption key={beat.id} x={452} y={492} jp="必殺技" en={superpowerTitle(beat.id).toUpperCase()} opacity={window01(t, beat.at, beat.at + beat.ms, 200, 300)} />
        ))}

        <Sfx text="ゴゴゴ" x={1010} y={120} size={40} rotate={-8} fill={SHEET} opacity={window01(t, 200, POWER_DOWN_AT, 300, 300)} />
        {flash > 0 && <polygon points={points(HERO)} fill={SHEET} opacity={flash} />}
      </Overlay>
    </Reel>
  );
}
