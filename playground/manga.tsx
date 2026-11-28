import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AvatarEngine } from '../src';

/**
 * The manga look shared by the README banner and the reels: paper, screen
 * tone, ink-edged panels, focus lines, lettered sound effects and narration
 * captions. Everything is drawn from the reel's clock, so a recorded frame is
 * the same on every run.
 */

export const INK = '#141210';
export const PAPER = '#f2ecdf';
export const SHEET = '#fbf8f1';
export const RED = '#d42a2f';
export const NIGHT = '#1b1a2a';
export const MOON = '#f5efe2';
export const JP = "'Yu Gothic', 'YuGothic', 'Hiragino Sans', 'Meiryo', sans-serif";
export const LATIN = "'Segoe UI', system-ui, sans-serif";
export const HEAVY = "'Arial Black', 'Segoe UI Black', sans-serif";

export type Poly = [number, number][];
export const points = (poly: Poly): string => poly.map(([x, y]) => `${x},${y}`).join(' ');
export const clipOf = (poly: Poly): string => `polygon(${poly.map(([x, y]) => `${x}px ${y}px`).join(', ')})`;
/** A rectangle as a panel outline, with its sides leaning by `lean` pixels. */
export const box = (x: number, y: number, w: number, h: number, lean = 0): Poly => [
  [x + lean, y],
  [x + w + lean, y],
  [x + w - lean, y + h],
  [x - lean, y + h],
];

/** A small seeded random, so a frame always draws the same. */
export function seeded(seed: number): () => number {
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

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
/** 0 before `from`, rising to 1 over `rise`, held, falling to 0 over `fall` ending at `to`. */
export const window01 = (t: number, from: number, to: number, rise = 160, fall = 200) => Math.min(clamp01((t - from) / rise), clamp01((to - t) / fall));

/** Tones, gradients and filters, once per page. */
export function MangaDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <pattern id="mg-tone" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="3.5" cy="3.5" r="1.55" fill={INK} />
        </pattern>
        <pattern id="mg-tone-fine" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="2.5" cy="2.5" r="0.9" fill={INK} />
        </pattern>
        <pattern id="mg-tone-night" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4" height="4" fill={NIGHT} />
          <circle cx="2" cy="2" r="0.8" fill="#34324a" />
        </pattern>
        <linearGradient id="mg-fade-up" x1="0" y1="1" x2="0.35" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.25" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="mg-tone-mask" maskContentUnits="objectBoundingBox">
          <rect width="1" height="1" fill="url(#mg-fade-up)" />
        </mask>
        <radialGradient id="mg-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.55" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id="mg-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" />
        </filter>
        <filter id="mg-stamp" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.55" result="holes" />
          <feComposite in="SourceGraphic" in2="holes" operator="in" result="worn" />
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="11" result="warp" />
          <feDisplacementMap in="worn" in2="warp" scale="2" />
        </filter>
      </defs>
    </svg>
  );
}

const Size = createContext({ width: 1280, height: 480 });

/** Milliseconds since the reel began (less `from`, for a reel that warms up first), redrawn every animation frame. */
export function useClock(from = 0): number {
  const [t, setT] = useState(-from);
  useEffect(() => {
    const start = performance.now() + from;
    let frame = 0;
    const tick = () => {
      setT(performance.now() - start);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from]);
  return t;
}

/** Runs each step at its time after the reel begins. */
export function useScript(steps: { at: number; run: () => void }[]): void {
  useEffect(() => {
    const timers = steps.map((step) => window.setTimeout(step.run, step.at));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // The script is fixed for the life of a reel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** An engine on the page's clock that has already said hello today, at the hour given. */
export function reelEngine(hour = 14, options: ConstructorParameters<typeof AvatarEngine>[0] = {}): AvatarEngine {
  return new AvatarEngine({ wallClock: () => new Date(2026, 0, 15, hour, 7), life: { greeted: '2026-01-15' }, sleepAfterMs: 36_000_000, ...options });
}

export interface ReelInput {
  at: number;
  type: 'down' | 'move' | 'up';
  x?: number;
  y?: number;
  selector?: string;
  dx?: number;
  dy?: number;
}

declare global {
  interface Window {
    __reel?: { width: number; height: number; ms: number; frameMs?: number; inputs?: ReelInput[] };
    /** The recorder's clock, when tools/reel.mjs is recording. */
    __clock?: { now: () => number; advance: (ms: number) => Promise<void> };
  }
}

/**
 * A reel: a fixed-size page on paper that declares itself to tools/reel.mjs.
 * Viewed in the playground it plays, waits a moment and plays again.
 *
 * `warm` runs the page's clock on that far before the first frame, so a reel
 * can begin with an avatar already asleep or halfway through something. When
 * recording, the time passes before the reel declares itself; in the
 * playground it simply plays. Either way the reel's own times count from the
 * end of the warm-up (see `useClock`'s `from`).
 */
export function Reel({ width, height, ms, frameMs, inputs, warm = 0, children }: { width: number; height: number; ms: number; frameMs?: number; inputs?: ReelInput[]; warm?: number; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.theme = 'light';
    document.body.style.margin = '0';
    document.body.style.background = PAPER;
    let gone = false;
    void (async () => {
      if (warm > 0 && window.__clock) await window.__clock.advance(warm);
      if (!gone) window.__reel = { width, height, ms, frameMs, inputs };
    })();
    // Played in the playground: a breath at the end, then again from the top.
    const again = window.setTimeout(() => window.dispatchEvent(new Event('reel:end')), warm + ms + 900);
    return () => {
      gone = true;
      window.clearTimeout(again);
    };
  }, [width, height, ms, frameMs, inputs, warm]);
  return (
    <Size.Provider value={{ width, height }}>
      <div className="mg-reel" style={{ width, height }}>
        <MangaDefs />
        <svg className="mg-layer" width={width} height={height}>
          <rect width={width} height={height} fill={PAPER} />
          <rect width={width} height={height} fill="url(#mg-tone)" mask="url(#mg-tone-mask)" opacity="0.5" />
        </svg>
        {children}
      </div>
    </Size.Provider>
  );
}

/**
 * A panel: a white (or night, or toned) sheet cut to its outline, with what is
 * in it clipped to it and an inked border on top. `back` is drawn on the
 * sheet, under the children; children are positioned in page coordinates.
 */
export function Panel({ poly, fill = 'sheet', back, children, color }: { poly: Poly; fill?: 'sheet' | 'night' | 'tone'; back?: ReactNode; children?: ReactNode; color?: string }) {
  const { width, height } = useContext(Size);
  return (
    <>
      <div className="mg-panel" style={{ clipPath: clipOf(poly), color: color ?? (fill === 'night' ? MOON : INK) }}>
        <svg className="mg-layer" width={width} height={height}>
          {fill === 'night' ? <rect width={width} height={height} fill="url(#mg-tone-night)" /> : <rect width={width} height={height} fill={SHEET} />}
          {fill === 'tone' && <rect width={width} height={height} fill="url(#mg-tone)" opacity="0.22" />}
          {back}
        </svg>
        {children}
      </div>
      <svg className="mg-layer" width={width} height={height}>
        <polygon points={points(poly)} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" filter="url(#mg-ink)" />
      </svg>
    </>
  );
}

/** A layer over everything on the page, for lettering that breaks out of the panels. */
export function Overlay({ children }: { children: ReactNode }) {
  const { width, height } = useContext(Size);
  return (
    <svg className="mg-layer" width={width} height={height}>
      {children}
    </svg>
  );
}

/** A box of the given size centred on (x, y), for an avatar. */
export function Spot({ x, y, size, children }: { x: number; y: number; size: number; children: ReactNode }) {
  return (
    <div className="mg-spot" style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }}>
      {children}
    </div>
  );
}

/** Manga focus lines: thin black wedges toward a centre. Change the seed every few frames and they boil. */
export function FocusLines({ cx, cy, seed, inner, count, reach = 760, squash = 0.86, color = INK }: { cx: number; cy: number; seed: number; inner: number; count: number; reach?: number; squash?: number; color?: string }) {
  const rand = seeded(seed);
  const wedges: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.05;
    const r0 = inner + rand() * 90;
    const w = 0.004 + rand() * 0.014;
    const p = (r: number, ang: number) => `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r * squash).toFixed(1)}`;
    wedges.push(`M${p(r0, a)}L${p(reach, a - w)}L${p(reach, a + w)}Z`);
  }
  return <path d={wedges.join('')} fill={color} />;
}

/** Speed lines: horizontal streaks, for something moving fast across a panel. */
export function SpeedLines({ x, y, w, h, seed, count = 40, color = INK }: { x: number; y: number; w: number; h: number; seed: number; count?: number; color?: string }) {
  const rand = seeded(seed);
  const d: string[] = [];
  for (let i = 0; i < count; i++) {
    const yy = y + rand() * h;
    const len = w * (0.25 + rand() * 0.6);
    const x0 = x + rand() * (w - len);
    const t = 0.6 + rand() * 1.8;
    d.push(`M${x0.toFixed(1)},${yy.toFixed(1)}L${(x0 + len).toFixed(1)},${(yy - t / 2).toFixed(1)}L${(x0 + len).toFixed(1)},${(yy + t / 2).toFixed(1)}Z`);
  }
  return <path d={d.join('')} fill={color} />;
}

/** Lettered sound effects in the manga way: heavy, outlined, a little crooked. */
export function Sfx({ text, x, y, size, rotate = 0, fill = INK, stroke = SHEET, scale = 1, opacity = 1, vertical, gap = 0.86 }: { text: string; x: number; y: number; size: number; rotate?: number; fill?: string; stroke?: string; scale?: number; opacity?: number; vertical?: boolean; gap?: number }) {
  if (opacity <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity} fontFamily={JP} fontWeight="700" fontSize={size}>
      {[...text].map((ch, i) => {
        const cx = vertical ? 0 : i * size * gap;
        const cy = vertical ? i * size * gap : (i % 2) * size * 0.08;
        return (
          <text key={i} x={cx} y={cy} textAnchor="middle" fill={fill} stroke={stroke} strokeWidth={size * 0.16} strokeLinejoin="round" paintOrder="stroke" transform={`rotate(${i % 2 ? 6 : -5} ${cx} ${cy})`}>
            {ch}
          </text>
        );
      })}
    </g>
  );
}

/** A narration box: a word in Japanese and its English, in a panel's corner. */
export function Caption({ x, y, jp, en, opacity = 1 }: { x: number; y: number; jp: string; en: string; opacity?: number }) {
  if (opacity <= 0) return null;
  const enAt = 8 + [...jp].length * 13.5 + 6;
  const width = enAt + en.length * 7.9 + 6;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <rect width={width} height="25" fill={SHEET} stroke={INK} strokeWidth="2" />
      <text x="8" y="17.5" fontFamily={JP} fontWeight="700" fontSize="13" fill={INK}>
        {jp}
      </text>
      <text x={enAt} y="17" fontFamily={LATIN} fontWeight="700" fontSize="10.5" letterSpacing="1.4" fill={INK}>
        {en}
      </text>
    </g>
  );
}

/**
 * A chapter title, as at the top of a manga chapter: a big word in Japanese
 * with a red shadow and a heavy outline, and its English beneath.
 */
export function ChapterTitle({ x, y, jp, en, sub, size = 56 }: { x: number; y: number; jp: string; en: string; sub?: string; size?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform="rotate(-4)" fontFamily={JP} fontWeight="700" fontSize={size}>
        <text x={size * 0.05} y={size * 0.05} fill={RED} stroke={INK} strokeWidth={size * 0.09} strokeLinejoin="round" paintOrder="stroke">
          {jp}
        </text>
        <text fill={SHEET} stroke={INK} strokeWidth={size * 0.09} strokeLinejoin="round" paintOrder="stroke" filter="url(#mg-ink)">
          {jp}
        </text>
      </g>
      <text x="2" y={size * 0.5} fontFamily={HEAVY} fontSize={size * 0.3} letterSpacing="1.5" fill={INK} stroke={SHEET} strokeWidth="4" strokeLinejoin="round" paintOrder="stroke">
        {en}
      </text>
      {sub && (
        <text x="3" y={size * 0.5 + 17} fontFamily={LATIN} fontWeight="700" fontSize="11" letterSpacing="2.2" fill={INK}>
          {sub}
        </text>
      )}
    </g>
  );
}

/** A red seal with a word stacked in two lines. */
export function Seal({ x, y, top, bottom, rotate = 5, size = 58 }: { x: number; y: number; top: string; bottom: string; rotate?: number; size?: number }) {
  const k = size / 58;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${k})`} filter="url(#mg-stamp)">
      <rect width="58" height="58" rx="7" fill="#c8202b" />
      <rect x="4" y="4" width="50" height="50" rx="5" fill="none" stroke="#f6eee0" strokeWidth="2.2" />
      <text x="29" y="27" textAnchor="middle" fontFamily={JP} fontWeight="700" fontSize="21" fill="#f6eee0">
        {top}
      </text>
      <text x="29" y="48" textAnchor="middle" fontFamily={JP} fontWeight="700" fontSize="16" fill="#f6eee0">
        {bottom}
      </text>
    </g>
  );
}

/** A puff's size over time: it swells in before `at` (the moment of a change, hidden by it), then collapses. */
export function puffScale(t: number, at: number): number {
  const before = at - 130;
  if (t < before) return 0;
  if (t < at) return easeOut((t - before) / 130);
  const u = (t - at) / 360;
  return u >= 1 ? 0 : (1 - u) ** 2;
}

/** Lobes of a cloud, as (x, y, radius) in units of the cloud's radius. */
const LOBES: [number, number, number][] = [[0, 0, 0.7]];
for (let j = 0; j < 9; j++) {
  const a = (j / 9) * Math.PI * 2;
  LOBES.push([Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.42]);
}

/** A white cloud with an inked edge, made of round lobes: a puff of smoke, for a costume change. */
export function Cloud({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = LOBES.map(([lx, ly, lr]) => [(lx * c - ly * s) * r, (lx * s + ly * c) * r, lr * r] as const);
  return (
    <g transform={`translate(${x} ${y})`}>
      <g fill={INK}>
        {at.map(([px, py, pr], j) => (
          <circle key={j} cx={px} cy={py} r={pr + r * 0.04} />
        ))}
      </g>
      <g fill={SHEET}>
        {at.map(([px, py, pr], j) => (
          <circle key={j} cx={px} cy={py} r={pr} />
        ))}
      </g>
    </g>
  );
}
