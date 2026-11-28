import { memo, useState } from 'react';
import { Maru, type AvatarEngine, type MaruProps, type OutfitName, type PaletteName } from '../../src';
import { WORK_PROPS } from '../../examples/props';
import { Caption, Cloud, FocusLines, INK, JP, MOON, NIGHT, Overlay, PAPER, RED, Reel, SHEET, Sfx, clipOf, easeOut, points, puffScale, reelEngine, seeded, useClock, useScript, window01 } from '../manga';
import type { Poly } from '../manga';

/**
 * The README banner: a manga splash page with the real avatar in it.
 *
 * The hero panel runs a whole turn: it thinks, tool calls orbit it with the
 * right prop in hand and subagents circle further out, the turn is done, it
 * powers up in a golden burst and celebrates. Beside it a wizard sleeps its
 * signature sleep under the moon, and below that a lineup of outfits changes
 * in puffs of smoke. An impact flash at the top of the loop hides the seam.
 */

const W = 1280;
const H = 440;
const LOOP = 8_000;
/** Run on before the first frame, so the wizard is already fast asleep. */
const WARM = 4_000;

const HERO: Poly = [[432, 18], [932, 18], [882, 422], [388, 422]];
const NIGHT_PANEL: Poly = [[952, 18], [1262, 18], [1262, 214], [928, 214]];
const DRESS: Poly = [[925, 232], [1262, 232], [1262, 422], [902, 422]];
const HX = 652;
const HY = 236;
const GOLD = '#f2c451';

/** When things happen in the hero's turn, in ms from the top of the loop. */
const POWER_UP = 3_250;
const POWER_DOWN = 5_350;
const CELEBRATE = 5_650;
const TOOLS: { id: string; kind: 'read' | 'search' | 'edit' | 'shell' | 'web'; from: number; to: number }[] = [
  { id: 'r1', kind: 'read', from: 500, to: 2_250 },
  { id: 's1', kind: 'search', from: 640, to: 2_400 },
  { id: 'e1', kind: 'edit', from: 780, to: 2_550 },
  { id: 'x1', kind: 'shell', from: 1_300, to: 2_700 },
];

/** The lineup in the dressing panel: an outfit and a colour each, changed in a puff. */
const DRESSES: { outfit: OutfitName; palette: PaletteName }[] = [
  { outfit: 'samurai', palette: 'classic' },
  { outfit: 'pirate', palette: 'violet' },
  { outfit: 'astronaut', palette: 'mint' },
  { outfit: 'cat', palette: 'rose' },
  { outfit: 'knight', palette: 'sun' },
  { outfit: 'magical', palette: 'violet' },
];
const CHANGE_EVERY = LOOP / DRESSES.length;
/** Each change lands a little after its slot begins, so the loop's flash never hides one. */
const CHANGE_AT = (i: number) => 400 + i * CHANGE_EVERY;

const DX = 1090;
const DY = 330;

export function BannerReel() {
  const [hero] = useState(() => reelEngine(14));
  const [sleeper] = useState(() => reelEngine(23));
  const [dresser] = useState(() => reelEngine(16));
  const t = useClock(WARM);

  // Times are from the top of the loop; the warm-up comes first.
  const at = (ms: number) => WARM + ms;
  useScript([
    { at: 300, run: () => sleeper.send({ type: 'sleep' }) },
    { at: at(0), run: () => hero.send({ type: 'message_sent' }) },
    { at: at(0), run: () => hero.send({ type: 'thinking_start' }) },
    { at: at(480), run: () => hero.send({ type: 'thinking_end' }) },
    ...TOOLS.flatMap((tool) => [
      { at: at(tool.from), run: () => hero.send({ type: 'tool_start', id: tool.id, kind: tool.kind }) },
      { at: at(tool.to), run: () => hero.send({ type: 'tool_end', id: tool.id, ok: true }) },
    ]),
    { at: at(900), run: () => hero.send({ type: 'subagent_start', id: 'a1' }) },
    { at: at(1_120), run: () => hero.send({ type: 'subagent_start', id: 'a2' }) },
    { at: at(2_760), run: () => hero.send({ type: 'subagent_end', id: 'a1', ok: true }) },
    { at: at(2_820), run: () => hero.send({ type: 'subagent_end', id: 'a2', ok: true }) },
    { at: at(2_900), run: () => hero.send({ type: 'turn_done' }) },
    { at: at(POWER_UP), run: () => hero.send({ type: 'power_up' }) },
    { at: at(POWER_DOWN), run: () => hero.send({ type: 'power_down' }) },
    { at: at(CELEBRATE), run: () => hero.send({ type: 'celebrate' }) },
    // While the work goes on, signs of life, or it would look stalled.
    ...Array.from({ length: Math.floor(2_900 / 120) }, (_, i) => ({
      at: at(i * 120),
      run: () => {
        hero.send({ type: 'activity' });
        for (const tool of TOOLS) if (i * 120 >= tool.from && i * 120 < tool.to) hero.send({ type: 'tool_progress', id: tool.id });
      },
    })),
    // The dressing panel acts pleased after some of its changes.
    ...DRESSES.map((_, i) => ({ at: at(CHANGE_AT(i) + 450), run: () => dresser.send({ type: 'express', emotion: i % 2 ? 'joy' : 'smug' }) })),
  ]);

  // The last outfit changed into; before the first change of the loop, the one the loop ends in.
  let dressIndex = DRESSES.length - 1;
  for (let i = 0; i < DRESSES.length; i++) if (t >= CHANGE_AT(i)) dressIndex = i;
  const dress = DRESSES[dressIndex]!;

  return (
    <Reel width={W} height={H} ms={LOOP} warm={WARM}>
      <Page t={t} />
      <Stage engine={hero} size={150} x={HX} y={HY} clip={HERO} />
      <Stage engine={sleeper} size={80} x={1112} y={124} clip={NIGHT_PANEL} ink={MOON} look={WIZARD} />
      <Stage engine={dresser} size={84} x={DX} y={DY} clip={DRESS} look={lookOf(dress.outfit)} palette={dress.palette} />
      <Lettering t={t} />
    </Reel>
  );
}

const WIZARD: MaruProps['look'] = { outfit: 'wizard' };
const LOOKS = new Map<OutfitName, MaruProps['look']>();
/** The same look object for the same outfit every frame. */
function lookOf(outfit: OutfitName): MaruProps['look'] {
  let look = LOOKS.get(outfit);
  if (!look) LOOKS.set(outfit, (look = { outfit }));
  return look;
}
const BEHAVIOR: MaruProps['behavior'] = { superpowers: false, pastimes: false, roam: 0 };

/** One avatar, placed by the centre of its body and cut to its panel. */
const Stage = memo(function Stage({ engine, size, x, y, clip, ink, look, palette }: { engine: AvatarEngine; size: number; x: number; y: number; clip: Poly; ink?: string; look?: MaruProps['look']; palette?: PaletteName }) {
  const box = size * 2.6;
  return (
    <div className="mg-panel" style={{ clipPath: clipOf(clip), color: ink ?? INK }}>
      <div className="mg-spot" style={{ left: x - box / 2, top: y - box / 2, width: box, height: box }}>
        <Maru engine={engine} size={size} palette={palette} trackCursor={false} interactive={false} announce={false} customProps={WORK_PROPS} behavior={BEHAVIOR} look={look} />
      </div>
    </div>
  );
});

/** Everything under the avatars: paper, tone, the panels and what is drawn in them, the title. */
function Page({ t }: { t: number }) {
  const time = Math.max(0, t);
  const f = Math.round(time / 40);
  const power = window01(time, POWER_UP, POWER_DOWN, 260, 300);
  const party = time >= CELEBRATE;
  return (
    <svg className="mg-layer" width={W} height={H}>
      <defs>
        <clipPath id="bn-hero">
          <polygon points={points(HERO)} />
        </clipPath>
        <clipPath id="bn-night">
          <polygon points={points(NIGHT_PANEL)} />
        </clipPath>
        <clipPath id="bn-dress">
          <polygon points={points(DRESS)} />
        </clipPath>
        <radialGradient id="bn-gold" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={GOLD} stopOpacity="0.95" />
          <stop offset="0.5" stopColor={GOLD} stopOpacity="0.45" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={W} height={H} fill={PAPER} />
      <rect width={W} height={H} fill="url(#mg-tone)" mask="url(#mg-tone-mask)" opacity="0.5" />

      {/* The hero panel: white, boiling focus lines, gold while it is powered up. */}
      <g clipPath="url(#bn-hero)">
        <rect width={W} height={H} fill={SHEET} />
        <FocusLines cx={HX} cy={HY - 10} seed={Math.floor(f / 5) + 1} inner={party ? 128 : 150} count={party || power > 0.5 ? 170 : 130} />
        {power > 0 && (
          <g opacity={power}>
            <rect width={W} height={H} fill={NIGHT} opacity="0.88" />
            <FocusLines cx={HX} cy={HY - 10} seed={Math.floor(f / 3) + 9} inner={120} count={90} reach={900} color={GOLD} />
            <circle cx={HX} cy={HY} r={250} fill="url(#bn-gold)" />
          </g>
        )}
        <ellipse cx={HX} cy={HY - 4} rx={150} ry={130} fill="url(#mg-glow)" opacity={1 - power} />
        <rect x="380" y="330" width="560" height="100" fill="url(#mg-tone-fine)" opacity={0.35 * (1 - power)} />
      </g>

      {/* Night: dark tone, a moon, a few stars. */}
      <g clipPath="url(#bn-night)">
        <rect width={W} height={H} fill="url(#mg-tone-night)" />
        <circle cx={1010} cy={74} r={26} fill={MOON} />
        <circle cx={1021} cy={67} r={23} fill="url(#mg-tone-night)" />
        {[[1190, 50], [1230, 95], [1150, 34], [985, 150], [1238, 170]].map(([x, y], i) => (
          <path
            key={i}
            d={`M${x} ${y! - 5}L${x! + 1.4} ${y! - 1.4}L${x! + 5} ${y}L${x! + 1.4} ${y! + 1.4}L${x} ${y! + 5}L${x! - 1.4} ${y! + 1.4}L${x! - 5} ${y}L${x! - 1.4} ${y! - 1.4}Z`}
            fill={MOON}
            opacity={0.45 + 0.55 * Math.abs(Math.sin(time / 600 + i * 1.7))}
          />
        ))}
      </g>

      {/* Dressing: light tone, a burst of lines at each change. */}
      <g clipPath="url(#bn-dress)">
        <rect width={W} height={H} fill={SHEET} />
        <rect width={W} height={H} fill="url(#mg-tone)" opacity="0.2" />
        {DRESSES.map((_, i) => {
          const k = (time - CHANGE_AT(i)) / 500;
          if (k < 0 || k > 1) return null;
          return (
            <g key={i} opacity={1 - k}>
              <FocusLines cx={DX} cy={DY - 4} seed={i * 13 + Math.floor(f / 3)} inner={58 + 60 * easeOut(k)} count={60} reach={420} />
            </g>
          );
        })}
        <ellipse cx={DX} cy={DY} rx={74} ry={64} fill="url(#mg-glow)" />
      </g>

      {[HERO, NIGHT_PANEL, DRESS].map((poly, i) => (
        <polygon key={i} points={points(poly)} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" filter="url(#mg-ink)" />
      ))}

      <Title />
    </svg>
  );
}

/** The title block on the left: the round 丸, MARU, the tagline and a seal. */
function Title() {
  return (
    <g>
      <g transform="translate(36 318) rotate(-7)" fontFamily={JP} fontWeight="700" fontSize="292">
        <text x="12" y="12" fill={RED} stroke={INK} strokeWidth="14" strokeLinejoin="round" paintOrder="stroke">
          丸
        </text>
        <text x="0" y="0" fill={SHEET} stroke={INK} strokeWidth="14" strokeLinejoin="round" paintOrder="stroke" filter="url(#mg-ink)">
          丸
        </text>
      </g>
      <g transform="translate(52 384) rotate(-7)">
        <text fontFamily="'Arial Black', 'Segoe UI Black', sans-serif" fontSize="78" letterSpacing="4" fill={INK} stroke={SHEET} strokeWidth="10" strokeLinejoin="round" paintOrder="stroke">
          MARU
        </text>
      </g>
      <text x="58" y="418" fontFamily="'Segoe UI', system-ui, sans-serif" fontWeight="700" fontSize="11.5" letterSpacing="1.9" fill={INK}>
        A ROUND COMPANION FOR YOUR AI AGENT
      </text>
      <text x="356" y="36" fontFamily={JP} fontWeight="700" fontSize="21" letterSpacing="3" fill={INK} style={{ writingMode: 'vertical-rl' }}>
        AIのそばに、まるい相棒。
      </text>
      <g transform="translate(286 30) rotate(5)" filter="url(#mg-stamp)">
        <rect width="58" height="58" rx="7" fill="#c8202b" />
        <rect x="4" y="4" width="50" height="50" rx="5" fill="none" stroke="#f6eee0" strokeWidth="2.2" />
        <text x="29" y="27" textAnchor="middle" fontFamily={JP} fontWeight="700" fontSize="21" fill="#f6eee0">
          まる
        </text>
        <text x="29" y="48" textAnchor="middle" fontFamily={JP} fontWeight="700" fontSize="16" fill="#f6eee0">
          相棒
        </text>
      </g>
    </g>
  );
}

/** Everything over the avatars: sound effects, captions, puffs, and the flash at the top of the loop. */
function Lettering({ t }: { t: number }) {
  const time = Math.max(0, t);
  const f = Math.round(time / 40);
  const jitter = (n: number) => (seeded(f * 7 + n)() - 0.5) * 3;

  const don = window01(time, 0, 1_100, 1, 400);
  const donScale = 1.7 - 0.7 * easeOut(time / 160);
  const dodo = window01(time, 520, 2_820, 160, 160);
  const gogo = window01(time, POWER_UP + 120, POWER_DOWN, 160, 220);
  const flash = time < 200 ? 1 - time / 200 : 0;
  const powerFlash = window01(time, POWER_UP, POWER_UP + 260, 30, 220) * 0.8;

  return (
    <Overlay>
      <Sfx text="ドン！" x={826} y={112} size={64} rotate={10} fill={RED} stroke={INK} scale={donScale} opacity={don} gap={0.9} />
      <Sfx text="ドドド" x={474 + jitter(1)} y={108 + jitter(2)} size={46} rotate={-14} opacity={dodo} vertical gap={0.82} />
      <Sfx text="ドドド" x={842 + jitter(3)} y={252 + jitter(4)} size={34} rotate={12} opacity={dodo * 0.9} vertical gap={0.82} />
      <Sfx text="覚醒" x={810 + jitter(7)} y={118} size={58} rotate={8} fill={SHEET} stroke={INK} scale={1.4 - 0.4 * easeOut((time - POWER_UP) / 200)} opacity={gogo} gap={1} />
      <Sfx text="スー…" x={1186} y={160} size={22} rotate={-6} fill={MOON} stroke={NIGHT} opacity={0.55 + 0.45 * Math.sin(time / 520)} gap={0.95} />

      {/* A puff and a pop at each change of clothes. */}
      {DRESSES.map((_, i) => {
        const s = puffScale(time, CHANGE_AT(i));
        return (
          <g key={i}>
            {s > 0 && <Cloud x={DX} y={DY + 2} r={62 * s} turn={i * 0.7 + time / 900} />}
            <Sfx text={i % 2 ? 'ボン！' : 'ポン！'} x={1182} y={278} size={24} rotate={i % 2 ? 8 : -8} opacity={window01(time, CHANGE_AT(i) - 60, CHANGE_AT(i) + 620, 60, 260)} gap={0.9} />
          </g>
        );
      })}

      <Caption x={444} y={30} jp="仕事" en="AT WORK" />
      <Caption x={962} y={30} jp="夜" en="ASLEEP" />
      <Caption x={936} y={244} jp="衣装" en="WARDROBE" />

      {powerFlash > 0 && <polygon points={points(HERO)} fill="#fff6d6" opacity={powerFlash} />}
      {flash > 0 && [HERO, NIGHT_PANEL, DRESS].map((poly, i) => <polygon key={i} points={points(poly)} fill="#fffdf7" opacity={flash * 0.9} />)}
    </Overlay>
  );
}
