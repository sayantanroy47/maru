import { memo, useEffect, useRef, useState } from 'react';
import { AvatarEngine, Maru, PASTIME_MS, type AvatarEvent, type MaruProps } from '../src';
import { WORK_PROPS } from '../examples/props';

/**
 * The README banner: a manga splash page with the real avatar in it, driven
 * frame by frame on a clock of its own so the loop can be recorded exactly.
 * `tools/banner.mjs` photographs every frame and `tools/banner.py` turns the
 * frames into the animated banner and a still.
 *
 *   #banner          plays the loop once, in real time
 *   #banner?manual   waits for window.__banner.frame(n), called in order
 */

const W = 1280;
const H = 440;
/** One loop, and the time between recorded frames. */
export const LOOP_MS = 4_400;
export const FRAME_MS = 40;
const FRAMES = Math.round(LOOP_MS / FRAME_MS);
/** The clock runs this far before the loop begins, so every avatar is settled. */
const WARM_MS = 9_000;
const GAME_MS = PASTIME_MS.game;
/** Where in its game the samurai is when the loop begins: it wins just before the end. */
const GAME_BEGUN = WARM_MS - (GAME_MS * 1.08 - LOOP_MS);

// Panels, as polygons on the page.
const HERO: [number, number][] = [[432, 18], [932, 18], [882, 422], [388, 422]];
const NIGHT: [number, number][] = [[952, 18], [1262, 18], [1262, 214], [928, 214]];
const PLAY: [number, number][] = [[925, 232], [1262, 232], [1262, 422], [902, 422]];
const points = (poly: [number, number][]): string => poly.map(([x, y]) => `${x},${y}`).join(' ');
const clipOf = (poly: [number, number][]): string => `polygon(${poly.map(([x, y]) => `${x}px ${y}px`).join(', ')})`;

/** The hero's turn, in ms from the start of the loop. */
const HERO_SCRIPT: { at: number; event: AvatarEvent }[] = [
  { at: 0, event: { type: 'message_sent' } },
  { at: 0, event: { type: 'thinking_start' } },
  { at: 480, event: { type: 'thinking_end' } },
  { at: 500, event: { type: 'tool_start', id: 'r1', kind: 'read' } },
  { at: 640, event: { type: 'tool_start', id: 's1', kind: 'search' } },
  { at: 780, event: { type: 'tool_start', id: 'e1', kind: 'edit' } },
  { at: 900, event: { type: 'subagent_start', id: 'a1' } },
  { at: 1_120, event: { type: 'subagent_start', id: 'a2' } },
  { at: 1_300, event: { type: 'tool_start', id: 'x1', kind: 'shell' } },
  { at: 2_300, event: { type: 'tool_end', id: 'r1', ok: true } },
  { at: 2_440, event: { type: 'tool_end', id: 's1', ok: true } },
  { at: 2_580, event: { type: 'tool_end', id: 'e1', ok: true } },
  { at: 2_700, event: { type: 'tool_end', id: 'x1', ok: true } },
  { at: 2_760, event: { type: 'subagent_end', id: 'a1', ok: true } },
  { at: 2_820, event: { type: 'subagent_end', id: 'a2', ok: true } },
  { at: 2_900, event: { type: 'turn_done' } },
  { at: 3_150, event: { type: 'celebrate' } },
];
const RUNNING = ['r1', 's1', 'e1', 'x1'];
const TOOL_SPAN: Record<string, [number, number]> = { r1: [500, 2_300], s1: [640, 2_440], e1: [780, 2_580], x1: [1_300, 2_700] };

function newEngine(clock: { current: number }, hour: number): AvatarEngine {
  return new AvatarEngine({
    now: () => clock.current,
    wallClock: () => new Date(2026, 0, 15, hour, 0),
    life: { greeted: '2026-01-15' },
    sleepAfterMs: 36_000_000,
  });
}

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const painted = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

declare global {
  interface Window {
    __banner?: { ready: boolean; frames: number; frameMs: number; frame: (n: number) => Promise<void> };
  }
}

export function Banner({ query }: { query: string }) {
  const manual = new URLSearchParams(query).has('manual');
  const clock = useRef(0);
  const [engines] = useState(() => ({
    hero: newEngine(clock, 14),
    night: newEngine(clock, 23),
    play: newEngine(clock, 16),
  }));
  const [t, setT] = useState(-1);
  const sent = useRef(0);
  const at = useRef(-Infinity);

  useEffect(() => {
    document.documentElement.dataset.theme = 'light';
    document.body.style.margin = '0';
    document.body.style.background = '#f2ecdf';
    let cancelled = false;
    const { hero, night, play } = engines;

    /** Moves the clock to `to`, sending what falls due on the way. */
    const reach = async (to: number, step: number, pause: number) => {
      while (clock.current < to && !cancelled) {
        const next = Math.min(to, clock.current + step);
        clock.current = next;
        if (next >= 1_000 && night.getSnapshot().state !== 'sleeping') night.send({ type: 'sleep' });
        if (next >= GAME_BEGUN && at.current === -Infinity) {
          at.current = next;
          play.send({ type: 'pastime', name: 'game', version: 'win', mood: 'easy', feeling: 'proud' });
        }
        if (next >= WARM_MS) {
          const local = next - WARM_MS;
          for (; sent.current < HERO_SCRIPT.length && HERO_SCRIPT[sent.current]!.at <= local; sent.current++) hero.send(HERO_SCRIPT[sent.current]!.event);
          for (const id of RUNNING) {
            const [from, until] = TOOL_SPAN[id]!;
            if (local >= from && local < until) hero.send({ type: 'tool_progress', id });
          }
          if (local < 2_900) hero.send({ type: 'activity' });
        }
        if (play.getSnapshot().state !== 'idle' && play.getSnapshot().state !== 'sleeping') play.send({ type: 'activity' });
        await wait(pause);
      }
    };

    const ready = (async () => {
      await reach(WARM_MS, 48, 8);
      await painted();
    })();

    const frame = async (n: number) => {
      await ready;
      const to = WARM_MS + n * FRAME_MS;
      await reach(to, FRAME_MS / 3, 34);
      setT(n * FRAME_MS);
      await painted();
      await wait(20);
    };

    window.__banner = { ready: false, frames: FRAMES, frameMs: FRAME_MS, frame };
    void ready.then(() => {
      if (window.__banner) window.__banner.ready = true;
      if (manual) return;
      void (async () => {
        for (let n = 0; n < FRAMES && !cancelled; n++) await frame(n);
      })();
    });
    return () => {
      cancelled = true;
    };
  }, [engines, manual]);

  return (
    <div className="bn" style={{ width: W, height: H }}>
      <Page t={t} />
      <Stage engine={engines.hero} size={150} x={652} y={236} clip={HERO} />
      <Stage engine={engines.night} size={78} x={1112} y={120} clip={NIGHT} ink="#f5efe2" look={NINJA} />
      <Stage engine={engines.play} size={78} x={1090} y={330} clip={PLAY} look={SAMURAI} />
      <Overlay t={t} />
    </div>
  );
}

const NINJA: Partial<MaruProps> = { look: { outfit: 'ninja' } };
const SAMURAI: Partial<MaruProps> = { look: { outfit: 'samurai' } };
const BEHAVIOR: MaruProps['behavior'] = { superpowers: false };

/** One avatar, placed by the centre of its body and cut to its panel. */
const Stage = memo(function Stage({ engine, size, x, y, clip, ink, look }: { engine: AvatarEngine; size: number; x: number; y: number; clip: [number, number][]; ink?: string; look?: Partial<MaruProps> }) {
  const box = size * 2.6;
  return (
    <div className="bn-clip" style={{ clipPath: clipOf(clip), color: ink ?? '#141210' }}>
      <div className="bn-stage" style={{ left: x - box / 2, top: y - box / 2, width: box, height: box }}>
        <Maru engine={engine} size={size} trackCursor={false} interactive={false} announce={false} customProps={WORK_PROPS} behavior={BEHAVIOR} {...look} />
      </div>
    </div>
  );
});

/** A small seeded random, so a frame always draws the same. */
function seeded(seed: number): () => number {
  let s = (seed * 2_654_435_761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4_294_967_296;
  };
}

/** Manga focus lines: thin black wedges toward a centre, redrawn every fifth frame so they boil. */
function FocusLines({ cx, cy, seed, inner, count }: { cx: number; cy: number; seed: number; inner: number; count: number }) {
  const rand = seeded(seed);
  const R = 760;
  const wedges: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.05;
    const r0 = inner + rand() * 90;
    const w = 0.004 + rand() * 0.014;
    const p = (r: number, ang: number) => `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r * 0.86).toFixed(1)}`;
    wedges.push(`M${p(r0, a)}L${p(R, a - w)}L${p(R, a + w)}Z`);
  }
  return <path d={wedges.join('')} fill="#141210" />;
}

/** Everything under the avatars: paper, tone, panels, focus lines, the title. */
function Page({ t }: { t: number }) {
  const f = Math.max(0, Math.round(t / FRAME_MS));
  const night = t < 0 ? 0 : t;
  return (
    <svg className="bn-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <pattern id="tone" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="3.5" cy="3.5" r="1.55" fill="#141210" />
        </pattern>
        <pattern id="toneFine" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="2.5" cy="2.5" r="0.9" fill="#141210" />
        </pattern>
        <pattern id="toneNight" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4" height="4" fill="#1b1a2a" />
          <circle cx="2" cy="2" r="0.8" fill="#34324a" />
        </pattern>
        <linearGradient id="fadeUp" x1="0" y1="1" x2="0.35" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.25" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="glowCentre" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.55" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="toneMask">
          <rect width={W} height={H} fill="url(#fadeUp)" />
        </mask>
        <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" />
        </filter>
        <filter id="stamp" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.55" result="holes" />
          <feComposite in="SourceGraphic" in2="holes" operator="in" result="worn" />
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="11" result="warp" />
          <feDisplacementMap in="worn" in2="warp" scale="2" />
        </filter>
        <clipPath id="heroClip">
          <polygon points={points(HERO)} />
        </clipPath>
        <clipPath id="nightClip">
          <polygon points={points(NIGHT)} />
        </clipPath>
        <clipPath id="playClip">
          <polygon points={points(PLAY)} />
        </clipPath>
      </defs>

      {/* Paper and the tone that fades up from the bottom left. */}
      <rect width={W} height={H} fill="#f2ecdf" />
      <rect width={W} height={H} fill="url(#tone)" mask="url(#toneMask)" opacity="0.5" />

      {/* The hero panel: white, focus lines, a clear centre. */}
      <g clipPath="url(#heroClip)">
        <rect width={W} height={H} fill="#fbf8f1" />
        <FocusLines cx={652} cy={226} seed={Math.floor(f / 5) + 1} inner={t >= 3_150 ? 128 : 150} count={t >= 3_150 ? 170 : 130} />
        <ellipse cx={652} cy={232} rx={150} ry={130} fill="url(#glowCentre)" />
        <rect x="380" y="330" width="560" height="100" fill="url(#toneFine)" opacity="0.35" />
      </g>

      {/* Night: dark tone, a moon, a few stars. */}
      <g clipPath="url(#nightClip)">
        <rect width={W} height={H} fill="url(#toneNight)" />
        <circle cx={1010} cy={70} r={26} fill="#f5efe2" />
        <circle cx={1021} cy={63} r={23} fill="url(#toneNight)" />
        {[[1190, 50], [1230, 95], [1150, 34], [985, 150], [1238, 170]].map(([x, y], i) => (
          <path
            key={i}
            d={`M${x} ${y! - 5}L${x! + 1.4} ${y! - 1.4}L${x! + 5} ${y}L${x! + 1.4} ${y! + 1.4}L${x} ${y! + 5}L${x! - 1.4} ${y! + 1.4}L${x! - 5} ${y}L${x! - 1.4} ${y! - 1.4}Z`}
            fill="#f5efe2"
            opacity={0.45 + 0.55 * Math.abs(Math.sin(night / 600 + i * 1.7))}
          />
        ))}
      </g>

      {/* Play: light tone, burst lines once it wins. */}
      <g clipPath="url(#playClip)">
        <rect width={W} height={H} fill="#fbf8f1" />
        <rect width={W} height={H} fill="url(#tone)" opacity="0.22" />
        {t >= GAME_MS + GAME_BEGUN - WARM_MS && <FocusLines cx={1090} cy={322} seed={Math.floor(f / 5) + 50} inner={62} count={70} />}
        <ellipse cx={1090} cy={326} rx={70} ry={62} fill="url(#glowCentre)" />
      </g>

      {/* Panel borders, drawn over everything in the panels. */}
      {[HERO, NIGHT, PLAY].map((poly, i) => (
        <polygon key={i} points={points(poly)} fill="none" stroke="#141210" strokeWidth="5" strokeLinejoin="round" filter="url(#ink)" />
      ))}

      <Title />
    </svg>
  );
}

/** The title block on the left: the round 丸, MARU, the tagline and a seal. */
function Title() {
  return (
    <g>
      {/* The kanji: white, a heavy outline, a red shadow behind. */}
      <g transform="translate(36 318) rotate(-7)" fontFamily="'Yu Gothic', 'YuGothic', 'Meiryo', sans-serif" fontWeight="700" fontSize="292">
        <text x="12" y="12" fill="#d42a2f" stroke="#141210" strokeWidth="14" strokeLinejoin="round" paintOrder="stroke">
          丸
        </text>
        <text x="0" y="0" fill="#fbf8f1" stroke="#141210" strokeWidth="14" strokeLinejoin="round" paintOrder="stroke" filter="url(#ink)">
          丸
        </text>
      </g>
      {/* MARU, set across the foot of the kanji. */}
      <g transform="translate(52 384) rotate(-7)">
        <text fontFamily="'Arial Black', 'Segoe UI Black', sans-serif" fontSize="78" letterSpacing="4" fill="#141210" stroke="#fbf8f1" strokeWidth="10" strokeLinejoin="round" paintOrder="stroke">
          MARU
        </text>
      </g>
      <text x="58" y="418" fontFamily="'Segoe UI', system-ui, sans-serif" fontWeight="700" fontSize="11.5" letterSpacing="1.9" fill="#141210">
        A ROUND COMPANION FOR YOUR AI AGENT
      </text>
      {/* The tagline, set vertically down the gutter. */}
      <text
        x="356"
        y="36"
        fontFamily="'Yu Gothic', 'YuGothic', 'Meiryo', sans-serif"
        fontWeight="700"
        fontSize="21"
        letterSpacing="3"
        fill="#141210"
        style={{ writingMode: 'vertical-rl' }}
      >
        AIのそばに、まるい相棒。
      </text>
      {/* The seal. */}
      <g transform="translate(286 30) rotate(5)" filter="url(#stamp)">
        <rect width="58" height="58" rx="7" fill="#c8202b" />
        <rect x="4" y="4" width="50" height="50" rx="5" fill="none" stroke="#f6eee0" strokeWidth="2.2" />
        <text x="29" y="27" textAnchor="middle" fontFamily="'Yu Gothic', 'YuGothic', sans-serif" fontWeight="700" fontSize="21" fill="#f6eee0">
          まる
        </text>
        <text x="29" y="48" textAnchor="middle" fontFamily="'Yu Gothic', 'YuGothic', sans-serif" fontWeight="700" fontSize="16" fill="#f6eee0">
          相棒
        </text>
      </g>
    </g>
  );
}

/** Lettered sound effects in the manga way: heavy, outlined, a little crooked. */
function Sfx({ text, x, y, size, rotate, fill = '#141210', stroke = '#fbf8f1', scale = 1, opacity = 1, vertical, gap = 0.82 }: { text: string; x: number; y: number; size: number; rotate: number; fill?: string; stroke?: string; scale?: number; opacity?: number; vertical?: boolean; gap?: number }) {
  if (opacity <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity} fontFamily="'Yu Gothic', 'YuGothic', 'Meiryo', sans-serif" fontWeight="700" fontSize={size}>
      {[...text].map((ch, i) => (
        <text
          key={i}
          x={vertical ? 0 : i * size * gap}
          y={vertical ? i * size * gap : (i % 2) * size * 0.08}
          textAnchor="middle"
          fill={fill}
          stroke={stroke}
          strokeWidth={size * 0.16}
          strokeLinejoin="round"
          paintOrder="stroke"
          transform={`rotate(${(i % 2 ? 6 : -5)} ${vertical ? 0 : i * size * gap} ${vertical ? i * size * gap : 0})`}
        >
          {ch}
        </text>
      ))}
    </g>
  );
}

/** Narration box, the small caption in a panel's corner. */
function Caption({ x, y, jp, en }: { x: number; y: number; jp: string; en: string }) {
  const enAt = 8 + jp.length * 13.5 + 6;
  const width = enAt + en.length * 7.9 + 6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height="25" fill="#fbf8f1" stroke="#141210" strokeWidth="2" />
      <text x="8" y="17.5" fontFamily="'Yu Gothic', 'YuGothic', sans-serif" fontWeight="700" fontSize="13" fill="#141210">
        {jp}
      </text>
      <text x={enAt} y="17" fontFamily="'Segoe UI', system-ui, sans-serif" fontWeight="700" fontSize="10.5" letterSpacing="1.4" fill="#141210">
        {en}
      </text>
    </g>
  );
}

/** Everything over the avatars: sound effects, captions, the impact flash at the top of the loop. */
function Overlay({ t }: { t: number }) {
  const time = Math.max(0, t);
  const f = Math.round(time / FRAME_MS);
  const jitter = (n: number) => (seeded(f * 7 + n)() - 0.5) * 3;
  const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
  const won = GAME_MS + GAME_BEGUN - WARM_MS;

  // ドン: slams in at the start of the loop and fades.
  const don = time < 1_100 ? 1 - Math.max(0, (time - 700) / 400) : 0;
  const donScale = 1.7 - 0.7 * ease(time / 160);
  // ドドド: while the work is going.
  const dodo = time > 520 && time < 2_820 ? Math.min(1, (time - 520) / 160, (2_820 - time) / 160) : 0;
  const flash = time < 200 ? 1 - time / 200 : 0;

  return (
    <svg className="bn-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Sfx text="ドン！" x={826} y={112} size={64} rotate={10} fill="#d42a2f" stroke="#141210" scale={donScale} opacity={don} gap={0.9} />
      <Sfx text="ドドド" x={474 + jitter(1)} y={108 + jitter(2)} size={46} rotate={-14} opacity={dodo} vertical />
      <Sfx text="ドドド" x={842 + jitter(3)} y={252 + jitter(4)} size={34} rotate={12} opacity={dodo * 0.9} vertical />
      <Sfx text="スー…" x={1186} y={158} size={22} rotate={-6} fill="#f5efe2" stroke="#1b1a2a" opacity={0.55 + 0.45 * Math.sin(time / 520)} gap={0.95} />
      <Sfx text="ピコピコ" x={1172} y={268} size={20} rotate={8} opacity={time < won ? 0.6 + 0.4 * (Math.floor(f / 3) % 2) : 0} gap={0.9} />
      <Sfx text="キラッ" x={1176} y={276} size={26} rotate={-8} opacity={time >= won ? Math.min(1, (time - won) / 120) : 0} gap={0.9} />

      <Caption x={444} y={30} jp="仕事" en="AT WORK" />
      <Caption x={962} y={30} jp="夜" en="ASLEEP" />
      <Caption x={936} y={244} jp="遊" en="AT PLAY" />

      {flash > 0 && [HERO, NIGHT, PLAY].map((poly, i) => <polygon key={i} points={points(poly)} fill="#fffdf7" opacity={flash * 0.9} />)}
    </svg>
  );
}
