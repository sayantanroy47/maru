import { useState, type ReactElement } from 'react';
import { Maru, OUTFIT_NAMES, type Emotion, type MaruProps, type OutfitName, type PaletteName } from '../../src';
import { ChapterTitle, clamp01, FocusLines, INK, LATIN, Overlay, Panel, RED, Reel, Seal, Sfx, SHEET, Spot, box, easeOut, reelEngine, useClock, useScript, window01 } from '../manga';

/**
 * 衣装, the wardrobe: a runway of five Marus, each swapping outfits on a beat.
 * Every swap is covered by a white puff that bursts in, swaps the clothes at
 * its fullest, and collapses again. The forty outfits are dealt out across
 * the line so that each Maru wears eight, and the whole line ripples.
 */

const W = 1280;
const H = 500;
const MS = 10_400;

/** Where the feet stand: every Maru's base sits on this line. */
const BASE = 384;
const START = 900;
/** Time between one outfit and the next, on each Maru. */
const PERIOD = 1100;
/** Each Maru in the line swaps this much later than the one before it. */
const RIPPLE = 140;
/** Eight swaps each across five Marus: all forty outfits, once. */
const SWAPS = OUTFIT_NAMES.length / 5;

const LINE: { size: number; palette: PaletteName; glow?: boolean }[] = [
  { size: 124, palette: 'violet' },
  { size: 104, palette: 'mint' },
  { size: 86, palette: 'rose', glow: true },
  { size: 70, palette: 'sun' },
  { size: 56, palette: 'classic' },
];
const X = (i: number) => 168 + i * 226;
const cyOf = (i: number) => BASE - LINE[i]!.size / 2;

/** When Maru i makes its k-th change (k from 0). */
const swapAt = (i: number, k: number) => START + RIPPLE * i + PERIOD * k;

/** What Maru i wears at time t: outfit k is dealt to Maru i as OUTFIT_NAMES[k * 5 + i]. */
function wearingAt(i: number, t: number): OutfitName | 'none' {
  const first = swapAt(i, 0);
  if (t < first) return 'none';
  const n = Math.min(SWAPS, Math.floor((t - first) / PERIOD) + 1);
  return OUTFIT_NAMES[(n - 1) * LINE.length + i] ?? 'none';
}

/** The look for one outfit, cached so a Maru is given the same object every frame. */
const LOOKS = new Map<string, MaruProps['look']>();
function lookFor(outfit: OutfitName | 'none', glow: boolean): MaruProps['look'] {
  const key = `${glow}-${outfit}`;
  let look = LOOKS.get(key);
  if (!look) {
    look = { outfit, eyeStyle: glow ? 'glow' : 'anime' };
    LOOKS.set(key, look);
  }
  return look;
}

/** The feelings each Maru acts out after its third and sixth change. */
const MOODS: [Emotion, Emotion][] = [
  ['excited', 'smug'],
  ['joy', 'shy'],
  ['love', 'proud'],
  ['laugh', 'awe'],
  ['mischief', 'joy'],
];

const BEHAVIOR: MaruProps['behavior'] = { roam: 0, pastimes: false, superpowers: false };

/** The puff's growth: it swells in before the change, then collapses after it. */
function puffScale(t: number, at: number): number {
  const before = at - 130;
  if (t < before) return 0;
  if (t < at) return easeOut((t - before) / 130);
  const u = (t - at) / 360;
  return u >= 1 ? 0 : (1 - u) ** 2;
}

/** Lobes of the cloud, as (x, y, radius) in units of the cloud's radius. */
const LOBES: [number, number, number][] = [[0, 0, 0.7]];
for (let j = 0; j < 9; j++) {
  const a = (j / 9) * Math.PI * 2;
  LOBES.push([Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.42]);
}

/** A white cloud with an inked edge, made of round lobes: the ink is a ring around the sheet. */
function Cloud({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) {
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

/** A four-point sparkle, swept as a star with eight points. */
function Star({ x, y, s, turn }: { x: number; y: number; s: number; turn: number }) {
  const pts: string[] = [];
  for (let j = 0; j < 8; j++) {
    const r = j % 2 ? s * 0.26 : s;
    const a = turn + (j * Math.PI) / 4;
    pts.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`);
  }
  return <polygon points={pts.join(' ')} fill={SHEET} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />;
}

export function WardrobeReel() {
  const [engines] = useState(() => LINE.map(() => reelEngine(14)));
  const t = useClock();

  // The feelings: each Maru acts one out after its third and sixth change.
  useScript(
    LINE.flatMap((_, i) => [
      { at: swapAt(i, 2) + 260, run: () => engines[i]?.send({ type: 'express', emotion: MOODS[i]![0] }) },
      { at: swapAt(i, 5) + 260, run: () => engines[i]?.send({ type: 'express', emotion: MOODS[i]![1] }) },
    ]),
  );

  // The middle Maru is the one in the light: its focus lines boil every few frames.
  const hub = 2;
  const hubX = X(hub);
  const hubY = cyOf(hub);

  const puffs: ReactElement[] = [];
  const sparkles: ReactElement[] = [];
  LINE.forEach((m, i) => {
    for (let k = 0; k < SWAPS; k++) {
      const at = swapAt(i, k);
      const cx = X(i);
      const cy = cyOf(i);
      const R = m.size * 0.7 + 16;
      const sfx = k % 2 ? 'ボン！' : 'ポン！';
      if (t >= at - 130 && t <= at + 420) {
        // Burst lines out of the change, under the cloud.
        const burst = window01(t, at - 40, at + 260, 40, 200);
        if (burst > 0) {
          puffs.push(
            <g key={`b${i}-${k}`} opacity={burst}>
              <FocusLines cx={cx} cy={cy} seed={k * 7 + i} inner={R * 0.95} count={30} reach={R * 1.7} squash={1} />
            </g>,
          );
        }
        const f = puffScale(t, at);
        if (f > 0) {
          puffs.push(<Cloud key={`p${i}-${k}`} x={cx} y={cy} r={R * f} turn={(i + k) * 0.7} />);
        }
        puffs.push(
          <Sfx
            key={`s${i}-${k}`}
            text={sfx}
            x={cx + R * 0.32}
            y={cy - R * 1.02}
            size={14 + m.size * 0.22}
            rotate={k % 2 ? 8 : -10}
            opacity={window01(t, at - 30, at + 420, 60, 200)}
            scale={1 + 0.16 * (1 - easeOut((t - at) / 240))}
          />,
        );
      }
      // Sparkles on every other change: two stars, and キラッ over the middle Maru.
      if (k % 2 === 1 && t >= at && t < at + 560) {
        const grow = window01(t, at, at + 560, 90, 300);
        const s = (m.size * 0.11 + 4) * grow;
        sparkles.push(<Star key={`k${i}-${k}-a`} x={cx - R * 0.86} y={cy - R * 0.42} s={s} turn={t / 300} />);
        sparkles.push(<Star key={`k${i}-${k}-b`} x={cx + R * 0.9} y={cy + R * 0.22} s={s * 0.7} turn={-t / 240} />);
        if (i === hub) {
          sparkles.push(
            <Sfx key={`kira${k}`} text="キラッ" x={cx - R * 1.3} y={cy - R * 0.98} size={22} rotate={-12} fill={RED} opacity={window01(t, at, at + 560, 80, 300)} />,
          );
        }
      }
    }
  });

  // The label under each Maru: its outfit in caps, popping when it changes.
  const labels = LINE.map((_, i) => {
    const name = wearingAt(i, t);
    const text = name === 'none' ? 'PLAIN' : name.toUpperCase();
    const n = t < swapAt(i, 0) ? 0 : Math.min(SWAPS, Math.floor((t - swapAt(i, 0)) / PERIOD) + 1);
    const since = n ? t - swapAt(i, n - 1) : 1e9;
    const pop = since < 260 ? 1 + 0.22 * (1 - easeOut(since / 260)) : 1;
    const w = text.length * 9.4 + 24;
    const cx = X(i);
    return (
      <g key={i} transform={`translate(${cx} 410) scale(${pop})`}>
        <rect x={-w / 2} y={-14} width={w} height={24} fill={SHEET} stroke={INK} strokeWidth="2.5" />
        <text x="0" y="3" textAnchor="middle" fontFamily={LATIN} fontWeight="700" fontSize="13" letterSpacing="1.6" fill={INK}>
          {text}
        </text>
      </g>
    );
  });

  return (
    <Reel width={W} height={H} ms={MS}>
      <Panel
        poly={box(40, 160, 1200, 310)}
        back={
          <>
            <FocusLines cx={hubX} cy={hubY} seed={Math.floor(t / 110)} inner={120} count={46} reach={860} squash={0.62} color="url(#mg-tone-fine)" />
            <rect x="0" y={BASE} width={W} height={H - BASE} fill="url(#mg-tone)" opacity="0.26" />
            <line x1="0" y1={BASE} x2={W} y2={BASE} stroke={INK} strokeWidth="4" />
          </>
        }
      />

      {LINE.map((m, i) => (
        <Spot key={i} x={X(i)} y={cyOf(i)} size={m.size}>
          {/* Faded in on the clock: the first frames are drawn before the avatar has painted. */}
          <div style={{ opacity: clamp01((t - 120) / 320) }}>
            <Maru
              engine={engines[i]!}
              size={m.size}
              palette={m.palette}
              look={lookFor(wearingAt(i, t), !!m.glow)}
              trackCursor={false}
              interactive={false}
              announce={false}
              behavior={BEHAVIOR}
            />
          </div>
        </Spot>
      ))}

      <Overlay>
        <ChapterTitle x={40} y={80} jp="衣装" en="WARDROBE" sub="40 OUTFITS · 117 PIECES · 6 PALETTES" size={64} />
        <Seal x={1150} y={36} top="衣" bottom="装" size={66} rotate={6} />
        {sparkles}
        {puffs}
        {labels}
      </Overlay>
    </Reel>
  );
}
