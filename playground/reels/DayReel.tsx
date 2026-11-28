import { useEffect, useState } from 'react';
import { AvatarEngine, Maru, PASTIMES, type MaruProps } from '../../src';
import { Caption, ChapterTitle, FocusLines, HEAVY, INK, JP, LATIN, MOON, PAPER, Panel, Reel, RED, Overlay, Sfx, SHEET, Spot, box, clamp01, easeOut, seeded, useClock, useScript, window01 } from '../manga';
import type { Poly } from '../manga';

/**
 * 心, its inner life over a day: one Maru through a compressed day, the sky
 * turning with the hour. Its three gauges are read from the engine every frame:
 * spirits rise when a turn goes well, stress when turns fail and it frets, and
 * tiredness builds into the evening. It picks a pastime by its mood, and at
 * night it falls asleep under the moon.
 */

const W = 1280;
const H = 560;
const MS = 18_000;

// The sky panel, and the ground its Maru stands on.
const SX = 520;
const SY = 26;
const SW = 730;
const SH = 506;
const SKY: Poly = box(SX, SY, SW, SH, 6);
const GROUND = 470;
const MX = 880;
const MY = 412;
const AVATAR = 120;

// The gauges, down the left.
const GX = 40;
const BAR = 360;

/**
 * The beats, in reel milliseconds. The engine's own pacing is what it is: a
 * hello about four seconds after it sits idle, a turn that cuts a pastime
 * short, a failed turn that frets for a moment. These are placed around it.
 */
const TL = {
  /** A message, then a turn that goes well: spirits rise, lifted further as it finishes. */
  good: 9_600,
  done: 10_100,
  /** Two turns that fail, one after the other. */
  fail1: 10_800,
  failed1: 11_300,
  fail2: 11_600,
  failed2: 12_100,
  /** Tiredness builds through the afternoon, into the evening. */
  ramp: 9_600,
  rampEnd: 12_800,
  /** Yawns while it is idle, then a pastime, chosen by its mood: it has time to nod off before night. */
  yawns: 13_300,
  pastime: 14_200,
  /** Night: it dozes off under the moon. */
  sleep: 17_300,
};

const BEATS: { from: number; to: number; jp: string; en: string }[] = [
  { from: 0, to: 4_000, jp: '目覚め', en: 'WAKING UP' },
  { from: 4_000, to: TL.good, jp: '朝の挨拶', en: 'THE FIRST HELLO OF THE DAY' },
  { from: TL.good, to: TL.fail1, jp: '好調', en: 'A TURN WELL DONE: SPIRITS RISE' },
  { from: TL.fail1, to: TL.yawns, jp: '失敗', en: 'TURNS FAIL: STRESS, IT FRETS' },
  { from: TL.yawns, to: TL.pastime, jp: '疲れ', en: 'TIRED: YAWNS, SLOWER' },
  { from: TL.pastime, to: TL.sleep, jp: '気分で選ぶ', en: 'A PASTIME, CHOSEN BY ITS MOOD' },
  { from: TL.sleep, to: MS, jp: '夜', en: 'NIGHT: ASLEEP UNDER THE MOON' },
];

/** The clock, as the hour of the day at each reel time: a compressed day, from seven in the morning to past eleven at night. */
const CLOCK: [number, number][] = [
  [0, 7],
  [4_000, 8],
  [9_000, 9.5],
  [10_600, 12],
  [13_300, 16.8],
  [15_800, 19.5],
  [17_300, 22],
  [18_000, 23.2],
];

function hourAt(ms: number): number {
  if (ms <= CLOCK[0]![0]) return CLOCK[0]![1];
  for (let i = 1; i < CLOCK.length; i++) {
    const [t1, h1] = CLOCK[i]!;
    if (ms <= t1) {
      const [t0, h0] = CLOCK[i - 1]!;
      return h0 + ((h1 - h0) * (ms - t0)) / (t1 - t0);
    }
  }
  return CLOCK[CLOCK.length - 1]![1];
}

/** The engine's time of day: a date at the hour the reel has reached. */
function clockDate(ms: number): Date {
  const h = hourAt(ms);
  return new Date(2026, 0, 15, Math.floor(h), Math.floor((h % 1) * 60));
}

const PARTS = (h: number): { jp: string; en: string } => {
  if (h < 11) return { jp: '朝', en: 'MORNING' };
  if (h < 17) return { jp: '昼', en: 'NOON' };
  if (h < 22) return { jp: '夕方', en: 'EVENING' };
  return { jp: '夜', en: 'NIGHT' };
};

const MOODS: Record<string, { jp: string; en: string }> = {
  happy: { jp: '上機嫌', en: 'HAPPY' },
  content: { jp: 'ふつう', en: 'CONTENT' },
  glum: { jp: 'しょんぼり', en: 'GLUM' },
  stressed: { jp: '焦り', en: 'STRESSED' },
  tired: { jp: 'へとへと', en: 'TIRED' },
};

/** The sky's colours at each hour, top and bottom: dawn paper, bright day, dusk, night. */
const SKY_KEYS: [number, string, string][] = [
  [0, '#1b1a2a', '#262440'],
  [4.5, '#1b1a2a', '#2c2a4a'],
  [5.8, '#4a3f6b', '#f2b98c'],
  [7.5, '#f1d8b6', '#f8ecd9'],
  [10.5, '#cbe5ea', '#f7f1e3'],
  [14, '#c0e0e9', '#f8f3e6'],
  [16.6, '#cfe2e6', '#f6e6c4'],
  [18.2, '#c9704f', '#f2c58a'],
  [19.3, '#5f4a7e', '#e6935f'],
  [20.8, '#2a2848', '#4a3d6c'],
  [24, '#1b1a2a', '#262440'],
];

function lerpHex(a: string, b: string, k: number): string {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const from = channels(a);
  const to = channels(b);
  return `rgb(${from.map((v, i) => Math.round(v + (to[i]! - v) * k)).join(',')})`;
}

function skyAt(hour: number): [string, string] {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && hour > SKY_KEYS[i + 1]![0]) i++;
  const [h0, top0, bottom0] = SKY_KEYS[i]!;
  const [h1, top1, bottom1] = SKY_KEYS[i + 1]!;
  const k = clamp01((hour - h0) / (h1 - h0));
  return [lerpHex(top0, top1, k), lerpHex(bottom0, bottom1, k)];
}

/** How dark it is, 0 in the day to 1 at full night: the moon and stars show as it darkens. */
function darkAt(hour: number): number {
  return Math.max(clamp01((hour - 19.3) / 1.2), clamp01((6.5 - hour) / 1.5));
}

const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`;

const STARS = (() => {
  const rand = seeded(41);
  return Array.from({ length: 26 }, () => ({
    x: SX + 14 + rand() * (SW - 28),
    y: SY + 14 + rand() * (SH * 0.6),
    r: 2.5 + rand() * 3.5,
    phase: rand() * 6.28,
    speed: 500 + rand() * 900,
  }));
})();

const CLOUDS = [
  { y: 118, base: 180, scale: 1, speed: 0.011 },
  { y: 206, base: 640, scale: 0.7, speed: 0.007 },
];

/** A cloud with an inked edge: the ink shapes go first, the paper shapes on top, so only the outline shows. */
function Cloud({ x, y, scale, opacity }: { x: number; y: number; scale: number; opacity: number }) {
  const parts: [number, number, number, number][] = [
    [0, 0, 48, 20],
    [-24, 6, 28, 17],
    [26, 6, 30, 18],
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      {parts.map(([cx, cy, rx, ry], i) => (
        <ellipse key={`ink${i}`} cx={cx} cy={cy} rx={rx + 3} ry={ry + 3} fill={INK} />
      ))}
      {parts.map(([cx, cy, rx, ry], i) => (
        <ellipse key={`paper${i}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={SHEET} />
      ))}
    </g>
  );
}

/** The sky, the sun or the moon over it, the stars, the clouds and the ground: all drawn from the hour and the clock. */
function Sky({ t, hour }: { t: number; hour: number }) {
  const [top, bottom] = skyAt(hour);
  const dark = darkAt(hour);
  const daylight = clamp01((hour - 5.6) / 0.8) * clamp01((19.4 - hour) / 0.8) * (1 - dark);
  const frac = clamp01((hour - 6) / 13);
  const sunX = SX + 60 + frac * (SW - 120);
  const sunY = GROUND - 30 - Math.sin(frac * Math.PI) * 330;
  return (
    <>
      <defs>
        <linearGradient id="day-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect x={SX} y={SY} width={SW} height={SH} fill="url(#day-sky)" />
      <rect x={SX} y={SY} width={SW} height={SH} fill="url(#mg-tone)" opacity={0.1 + 0.06 * dark} />
      {STARS.map((s, i) => (
        <path key={i} d={star(s.x, s.y, s.r)} fill={MOON} opacity={dark * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / s.speed + s.phase)))} />
      ))}
      <g opacity={dark}>
        <circle cx={SX + SW - 74} cy={SY + 64} r={24} fill={MOON} />
        <circle cx={SX + SW - 66} cy={SY + 58} r={21} fill="url(#mg-tone-night)" />
      </g>
      <g opacity={daylight}>
        <circle cx={sunX} cy={sunY} r={60} fill="url(#mg-glow)" opacity={0.55} />
        <circle cx={sunX} cy={sunY} r={26} fill="#f4b740" stroke={INK} strokeWidth={3} />
      </g>
      {CLOUDS.map((c, i) => {
        const span = SW + 220;
        const x = SX - 110 + (((c.base + t * c.speed) % span) + span) % span;
        return <Cloud key={i} x={x} y={c.y} scale={c.scale} opacity={0.92 * (1 - dark)} />;
      })}
      <rect x={SX} y={GROUND} width={SW} height={SY + SH - GROUND} fill={dark > 0.5 ? '#3a3553' : '#e6d9bd'} />
      <rect x={SX} y={GROUND} width={SW} height={SY + SH - GROUND} fill="url(#mg-tone-fine)" opacity={0.3} />
      <rect x={SX} y={GROUND} width={SW} height={4} fill={INK} />
      <ellipse cx={MX} cy={GROUND - 2} rx={50} ry={9} fill={INK} opacity={0.22} />
    </>
  );
}

/**
 * Only a short greeting (stretch) and the two pastimes a tired mood reaches
 * for are on, so the hello finishes before the first turn and the mood picks
 * between them.
 */
const KEPT = new Set(['stretch', 'doze']);
const BEHAVIOR: MaruProps['behavior'] = {
  roam: 0,
  pastimes: true,
  superpowers: false,
  pastimeEveryMs: 3_600_000,
  pastimeKinds: Object.fromEntries(PASTIMES.map((name) => [name, KEPT.has(name)])),
};

const signed = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}`;

export function DayReel() {
  const [engine] = useState(() => {
    const started = performance.now();
    return new AvatarEngine({
      wallClock: () => clockDate(performance.now() - started),
      life: {},
      sleepAfterMs: 36_000_000,
      // A failed turn frets for a shorter spell than the default, so the idle beats after it fit the reel.
      reactionMs: { failed: 1_200 },
    });
  });
  const t = useClock();
  const hour = hourAt(t);
  const life = engine.getLife();
  const { mood } = engine.getSnapshot();
  const part = PARTS(hour);
  const beat = BEATS.find((b) => t >= b.from && t < b.to) ?? BEATS[BEATS.length - 1]!;
  const clock = `${Math.floor(hour)}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
  const moodWord = MOODS[mood] ?? MOODS.content!;

  useScript([
    { at: TL.good, run: () => engine.send({ type: 'message_sent' }) },
    { at: TL.done, run: () => engine.send({ type: 'turn_done' }) },
    // Turns that finish lift it, and the one that just did keeps on lifting it as it finishes: a few small steps toward happy.
    ...Array.from({ length: 14 }, (_, k) => ({
      at: TL.done + k * 50,
      run: () => {
        const spirits = engine.getLife().spirits;
        engine.send({ type: 'life', set: { spirits: spirits + (0.62 - spirits) * 0.2 } });
      },
    })),
    { at: TL.fail1, run: () => engine.send({ type: 'message_sent' }) },
    { at: TL.failed1, run: () => engine.send({ type: 'turn_failed' }) },
    { at: TL.fail2, run: () => engine.send({ type: 'message_sent' }) },
    { at: TL.failed2, run: () => engine.send({ type: 'turn_failed' }) },
    // Tiredness builds in small steps, so the gauge climbs smoothly and every value is one the engine was given.
    ...Array.from({ length: 56 }, (_, k) => ({
      at: TL.ramp + (k * (TL.rampEnd - TL.ramp)) / 56,
      run: () => engine.send({ type: 'life', set: { fatigue: 0.72 * ((k + 1) / 56) } }),
    })),
    { at: TL.pastime, run: () => engine.send({ type: 'pastime' }) },
    { at: TL.sleep, run: () => engine.send({ type: 'sleep' }) },
  ]);

  // The engine reads the clock only now and then (every 20 s of its own time). A life event
  // that changes nothing makes it look again, so the hour it sees keeps up with the sky.
  useEffect(() => {
    const again = window.setInterval(() => engine.send({ type: 'life', set: {} }), 200);
    return () => window.clearInterval(again);
  }, [engine]);

  const gauges = [
    { jp: '元気', en: 'SPIRITS', y: 300, value: (life.spirits + 1) / 2, shown: signed(life.spirits), fill: INK },
    { jp: 'ストレス', en: 'STRESS', y: 368, value: life.stress, shown: life.stress.toFixed(2), fill: RED },
    { jp: '疲れ', en: 'TIREDNESS', y: 436, value: life.fatigue, shown: life.fatigue.toFixed(2), fill: 'url(#mg-tone)' },
  ];

  const yawning = t >= TL.yawns && t < TL.pastime;
  const yawnPhase = ((((t - TL.yawns) % 1_600) + 1_600) % 1_600) / 1_600;
  const sleepy = t >= TL.sleep + 500;
  const drift = ((((t - TL.sleep - 500) % 2_600) + 2_600) % 2_600) / 2_600;

  return (
    <Reel width={W} height={H} ms={MS}>
      <Panel poly={SKY} back={<Sky t={t} hour={hour} />}>
        <Spot x={MX} y={MY} size={AVATAR * 2.2}>
          <Maru engine={engine} size={AVATAR} trackCursor={false} announce={false} interactive={false} behavior={BEHAVIOR} />
        </Spot>
      </Panel>

      <Overlay>
        <ChapterTitle x={34} y={92} jp="心" en="ITS INNER LIFE" sub="SPIRITS, STRESS AND TIREDNESS MOVE HOW IT IDLES" size={64} />

        {/* The time of day, and its mood, from the engine. */}
        <text x={GX} y={256} fontFamily={JP} fontWeight="700" fontSize={part.jp.length > 1 ? 54 : 84} fill={INK} stroke={SHEET} strokeWidth={6} paintOrder="stroke">
          {part.jp}
        </text>
        <text x={170} y={190} fontFamily={LATIN} fontWeight="700" fontSize="15" letterSpacing="3" fill={RED}>
          {part.en}
        </text>
        <text x={170} y={238} fontFamily={HEAVY} fontSize="48" fill={INK}>
          {clock}
        </text>
        <text x={170} y={262} fontFamily={JP} fontWeight="700" fontSize="16" fill={INK}>
          {moodWord.jp}
        </text>
        <text x={170 + [...moodWord.jp].length * 16 + 10} y={262} fontFamily={LATIN} fontWeight="700" fontSize="11" letterSpacing="2" fill={INK}>
          {moodWord.en}
        </text>

        {/* Three gauges: each bar is the engine's own value, read this frame. */}
        {gauges.map((g) => (
          <g key={g.en}>
            <text x={GX} y={g.y} fontFamily={JP} fontWeight="700" fontSize="19" fill={INK}>
              {g.jp}
            </text>
            <text x={GX + [...g.jp].length * 19 + 12} y={g.y} fontFamily={LATIN} fontWeight="700" fontSize="11" letterSpacing="2" fill={INK}>
              {g.en}
            </text>
            <rect x={GX} y={g.y + 10} width={BAR} height={24} fill={SHEET} stroke={INK} strokeWidth={3} />
            <rect x={GX} y={g.y + 10} width={Math.max(0, clamp01(g.value)) * BAR} height={24} fill={g.fill} />
            <text x={GX + BAR + 14} y={g.y + 31} fontFamily={HEAVY} fontSize="17" fill={INK}>
              {g.shown}
            </text>
          </g>
        ))}

        <Caption x={GX} y={494} jp={beat.jp} en={beat.en} />

        {/* Lettering at the moments it reacts. The engine draws its own for a failure. */}
        <Sfx text="おはよう" x={690} y={246} size={30} rotate={-7} opacity={window01(t, 4_000, 8_800, 300, 500)} />
        <Sfx text="ヨシ!" x={968} y={250} size={38} rotate={-8} fill={RED} stroke={SHEET} opacity={window01(t, TL.done, TL.fail1 + 200, 120, 300)} />
        <Sfx text="ふぁ〜あ" x={930} y={300} size={22} rotate={6} opacity={yawning ? Math.sin(yawnPhase * Math.PI) * 0.95 : 0} />
        <Sfx text="スヤァ" x={944 - drift * 10} y={330 - drift * 36} size={20} rotate={-6} fill={MOON} stroke={INK} opacity={sleepy ? Math.sin(drift * Math.PI) * 0.95 : 0} />

        {/* A burst of light, as the good turn lands. */}
        <g opacity={window01(t, TL.done, TL.done + 1_400, 200, 500) * 0.9}>
          <FocusLines cx={MX} cy={MY - 30} seed={Math.floor(t / 120)} inner={86} count={24} reach={300} color={SHEET} />
        </g>

        {/* Fades in from the paper. */}
        <rect width={W} height={H} fill={PAPER} opacity={1 - easeOut(t / 420)} />
      </Overlay>
    </Reel>
  );
}
