import { useState, type ReactNode } from 'react';
import { Maru, type MaruProps } from '../../src';
import type { OutfitName } from '../../src/core/wardrobe';
import { Caption, ChapterTitle, FocusLines, MOON, NIGHT, Overlay, Panel, Reel, RED, Seal, Sfx, SHEET, Spot, box, reelEngine, seeded, useClock, useScript, window01 } from '../manga';
import type { Poly } from '../manga';

/**
 * 寝相, asleep in its clothes: a night page of panels, one Maru each, every
 * one in an outfit with a sleep of its own. They nod off one after another,
 * are held asleep long enough to see each signature, then spring awake in turn.
 */

const W = 1280;
const H = 520;
const MS = 11_000;
const TOP = 150;
const PH = 352;
const MARGIN = 22;
const GUTTER = 12;
const AVATAR = 104;
/** Where each Maru sits in its panel: a little below the middle, with room above for its z's and the sky. */
const CENTRE_Y = TOP + 164;
const LEAN = 8;

interface Sleeper {
  outfit: OutfitName;
  jp: string;
  en: string;
  /** The lettering that drifts up while it sleeps. */
  sound: string;
  /** The lettering at the wake. */
  wake: string;
}

/**
 * The panels, left to right. The other two signature sleeps (dj, ninja) stay
 * with their headphones and shades, or upright, so they read as awake.
 */
const SLEEPERS: Sleeper[] = [
  { outfit: 'wizard', jp: '魔法使い', en: 'WIZARD', sound: 'グゥー', wake: 'パッ' },
  { outfit: 'knight', jp: '騎士', en: 'KNIGHT', sound: 'ウトウト', wake: 'ハッ' },
  { outfit: 'hermit', jp: '隠者', en: 'HERMIT', sound: 'モゾ…', wake: 'パッ' },
  { outfit: 'astronaut', jp: '飛行士', en: 'ASTRONAUT', sound: 'フワフワ', wake: 'パッ' },
  { outfit: 'cat', jp: '猫', en: 'CAT', sound: 'ゴロゴロ', wake: 'パッ' },
  { outfit: 'angel', jp: '天使', en: 'ANGEL', sound: 'スヤァ', wake: 'パッ' },
];

const N = SLEEPERS.length;
const PW = (W - MARGIN * 2 - GUTTER * (N - 1)) / N;
const panelX = (i: number) => MARGIN + i * (PW + GUTTER);

/** Nods off one after another, 150 ms apart; then springs awake the same way. */
const sleepAt = (i: number) => 1_000 + i * 150;
const wakeAt = (i: number) => 8_600 + i * 130;

/** The reel plays the same engine behaviour on every panel: no roaming, no pastimes, no hover. */
const BEHAVIOR: MaruProps['behavior'] = { roam: 0, pastimes: false, superpowers: false };

const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`;

/** The sky of one night panel, drawn in page coordinates: a moon, a halo behind the avatar, stars that twinkle. */
function sky(i: number, t: number, x: number, cx: number, cy: number): ReactNode {
  const w = PW;
  const rand = seeded(i * 97 + 5);
  const stars: ReactNode[] = [];
  for (let k = 0; k < 9; k++) {
    const sx = x + 12 + rand() * (w - 24);
    const sy = TOP + 12 + rand() * (PH * 0.5);
    const r = 3 + rand() * 4;
    const phase = rand() * 6.28;
    const speed = 480 + rand() * 900;
    stars.push(<path key={k} d={star(sx, sy, r)} fill={MOON} opacity={0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t / speed + phase))} />);
  }
  return (
    <>
      <ellipse cx={cx} cy={cy - 6} rx={84} ry={74} fill="url(#mg-glow)" opacity={0.16 + 0.03 * Math.sin(t / 900 + i)} />
      <circle cx={x + w - 36} cy={TOP + 42} r={14} fill={MOON} />
      <circle cx={x + w - 30} cy={TOP + 38} r={12} fill="url(#mg-tone-night)" />
      {stars}
    </>
  );
}

export function SleepReel() {
  const [engines] = useState(() => SLEEPERS.map(() => reelEngine(23)));
  const t = useClock();

  useScript(
    SLEEPERS.flatMap((_, i) => [
      { at: sleepAt(i), run: () => engines[i]!.send({ type: 'sleep' }) },
      { at: wakeAt(i), run: () => engines[i]!.send({ type: 'wake' }) },
    ]),
  );

  return (
    <Reel width={W} height={H} ms={MS}>
      {SLEEPERS.map((s, i) => {
        const x = panelX(i);
        const cx = x + PW / 2;
        const cy = CENTRE_Y;
        const poly: Poly = box(x, TOP, PW, PH, LEAN);
        const asleep = t >= sleepAt(i) && t < wakeAt(i);
        // The sound drifts up from above its head while it sleeps, a loop of about 2.6 s.
        const since = t - sleepAt(i) - 700;
        const drift = ((since % 2_600) + 2_600) % 2_600 / 2_600;
        const soundOn = since > 0 && t < wakeAt(i);
        return (
          <Panel
            key={s.outfit}
            poly={poly}
            fill="night"
            back={
              <>
                {sky(i, t, x, cx, cy)}
                <Caption x={x + 8} y={TOP + PH - 36} jp={s.jp} en={s.en} />
                {/* The burst of light on waking. */}
                <g opacity={window01(t, wakeAt(i) - 60, wakeAt(i) + 460, 60, 300)}>
                  <FocusLines cx={cx} cy={cy} seed={Math.floor(t / 120) + i * 7} inner={46} count={30} reach={200} color={SHEET} />
                </g>
                <Sfx text={s.sound} x={cx - 50 + drift * 6} y={cy + 70 - drift * 24} size={17} rotate={-6} fill={MOON} stroke={NIGHT} opacity={soundOn && asleep ? Math.sin(drift * Math.PI) * 0.95 : 0} gap={0.95} />
              </>
            }
          >
            <Spot x={cx} y={cy} size={AVATAR * 2.2}>
              <Maru engine={engines[i]!} size={AVATAR} trackCursor={false} announce={false} interactive={false} behavior={BEHAVIOR} look={{ outfit: s.outfit }} />
            </Spot>
          </Panel>
        );
      })}

      <Overlay>
        <ChapterTitle x={34} y={92} jp="寝相" en="ASLEEP IN ITS CLOTHES" sub="EVERY PIECE SETTLES · 8 SIGNATURE SLEEPS" size={60} />
        <Caption x={540} y={112} jp="順に眠る" en="ONE BY ONE" />
        <Seal x={1190} y={36} top="夜" bottom="眠" rotate={5} />

        {/* The wake: each one springs up with its lettering. */}
        {SLEEPERS.map((s, i) => {
          const cx = panelX(i) + PW / 2;
          return <Sfx key={s.outfit} text={s.wake} x={cx - 62} y={CENTRE_Y - 58} size={30} rotate={-12} fill={RED} stroke={SHEET} opacity={window01(t, wakeAt(i) - 30, wakeAt(i) + 620, 50, 300)} />;
        })}
      </Overlay>
    </Reel>
  );
}
