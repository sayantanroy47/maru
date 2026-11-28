import { useMemo, useState } from 'react';
import { Maru, type AvatarEngine, type EmotionId, type MaruProps } from '../../src';
import { Caption, ChapterTitle, FocusLines, INK, Overlay, Panel, RED, Reel, SHEET, Sfx, box, clamp01, easeOut, reelEngine, useClock, useScript, window01, type ReelInput } from '../manga';

/**
 * 会話, talking and soft body: three panels. In the first it says short lines,
 * each with its feeling. In the second it listens to a question, thinks, and
 * answers as the words come, its mouth following them. In the third it is
 * made of jelly, with a cape, and is poked until it wobbles and goes dizzy.
 */

const W = 1280;
const H = 540;
const MS = 11_000;

const P1 = box(36, 150, 380, 360, 12);
const P2 = box(440, 150, 400, 360, 12);
const P3 = box(864, 150, 380, 360, 12);
const SIZE = 104;
/** When the exchange in panel 2 begins: all three panels play the whole reel through. */
const LISTEN_AT = 800;
const C1 = { x: 226, y: 338 };
const C2 = { x: 640, y: 338 };
const C3 = { x: 1054, y: 338 };

const STILL: MaruProps['behavior'] = { roam: 0, pastimes: false, superpowers: false, fidgets: 0 };
const SOFT: MaruProps['behavior'] = { roam: 0, pastimes: false, superpowers: false, fidgets: 0, jelly: 1.5 };
const CAPE: MaruProps['look'] = { trailing: 'cape' };

/** Panel 1: three lines, one after another, each with the feeling it is said with. */
const LINES: { at: number; ms: number; emotion: EmotionId; text: string; jp: string; en: string; sfx: string }[] = [
  { at: 400, ms: 2_700, emotion: 'joy', text: 'Tests are green!', jp: '喜ぶ', en: 'JOY', sfx: 'キラッ' },
  { at: 3_700, ms: 2_700, emotion: 'nervous', text: '…wait, one is flaky.', jp: '不安', en: 'NERVOUS', sfx: 'ドキッ' },
  { at: 7_000, ms: 3_000, emotion: 'proud', text: 'Fixed it.', jp: '得意', en: 'PROUD', sfx: 'ドヤ' },
];

/** Panel 2: the exchange. Listening from 4.6 s, thinking from 6.9 s, speaking from 7.9 s. */
const EXCHANGE = 'q1';
const QUESTION = 'is the build green on main?';
const ANSWER = 'Yes: main is green, all 312 tests pass.';

/** Panel 3: the pokes, down then up a few ms later, at the offset from the avatar's centre. */
const POKES: { at: number; dx: number; dy: number }[] = [
  // Single pokes first, far enough apart to wobble without counting up…
  { at: 1_300, dx: -26, dy: 0 },
  { at: 4_200, dx: 26, dy: 0 },
  // …then four quick ones, and it is dizzy.
  { at: 7_300, dx: -20, dy: 4 },
  { at: 7_800, dx: 0, dy: -22 },
  { at: 8_300, dx: 24, dy: 2 },
  { at: 8_800, dx: -24, dy: -6 },
];

const POKE_TARGET = '#jelly .maru-svg';

const INPUTS: ReelInput[] = POKES.flatMap((poke) => [
  { at: poke.at, type: 'down' as const, selector: POKE_TARGET, dx: poke.dx, dy: poke.dy },
  { at: poke.at + 40, type: 'up' as const, selector: POKE_TARGET, dx: poke.dx, dy: poke.dy },
]);

interface Step {
  at: number;
  run: () => void;
}

/** The events of panel 2's exchange, sent on the reel's clock. */
function exchangeSteps(engine: AvatarEngine): Step[] {
  const steps: Step[] = [{ at: LISTEN_AT, run: () => engine.send({ type: 'listen_start', id: EXCHANGE }) }];
  // The voice rises and falls, a little differently every 50 ms.
  for (let at = LISTEN_AT + 50; at <= LISTEN_AT + 2_250; at += 50) {
    const level = clamp01(0.7 + 0.18 * Math.sin(at / 97) + 0.1 * Math.sin(at / 31 + 1));
    steps.push({ at, run: () => engine.send({ type: 'listen_level', level, id: EXCHANGE }) });
  }
  // The words, as they are recognised.
  for (let k = 1; k <= 6; k++) {
    const text = QUESTION.slice(0, Math.round((QUESTION.length * k) / 6));
    steps.push({ at: LISTEN_AT + k * 330, run: () => engine.send({ type: 'heard', text, id: EXCHANGE }) });
  }
  steps.push({ at: LISTEN_AT + 2_300, run: () => engine.send({ type: 'listen_end', text: QUESTION, id: EXCHANGE }) });
  steps.push({ at: LISTEN_AT + 2_400, run: () => engine.send({ type: 'answer_start', id: EXCHANGE }) });
  // The answer as it streams in: the whole of it so far, each time.
  for (let i = 1; i <= Math.ceil(ANSWER.length / 2); i++) {
    const text = ANSWER.slice(0, 2 * i);
    steps.push({ at: LISTEN_AT + 3_300 + i * 110, run: () => engine.send({ type: 'answer', text, id: EXCHANGE }) });
  }
  steps.push({ at: LISTEN_AT + 5_750, run: () => engine.send({ type: 'answer_end', text: ANSWER, emotion: 'shy', id: EXCHANGE }) });
  return steps.sort((a, b) => a.at - b.at);
}

/** A flash of lettering: in over 120 ms, held, out over 240 ms. */
const flash = (t: number, at: number, hold: number) => window01(t, at, at + hold, 120, 240);

/** The jelly's ripple at a poke: a ring that spreads and fades. */
function Ripple({ x, y, t, at }: { x: number; y: number; t: number; at: number }) {
  const k = clamp01((t - at) / 380);
  if (t < at || k >= 1) return null;
  return <circle cx={x} cy={y} r={8 + 46 * easeOut(k)} fill="none" stroke={INK} strokeWidth={4 - 3 * k} opacity={1 - k} />;
}

/** A pointing hand that comes in to the spot and draws back from it. */
function Pointer({ x, y, t, at }: { x: number; y: number; t: number; at: number }) {
  if (t < at - 140 || t > at + 260) return null;
  const come = 1 - easeOut(clamp01((t - (at - 140)) / 140));
  const go = clamp01((t - at) / 260);
  const px = x + come * 34 + go * 18;
  const py = y + come * 34 + go * 18;
  return (
    <g transform={`translate(${px} ${py}) scale(1.2)`} opacity={1 - go}>
      <path d="M0 0 L0 20 L5 15.5 L8.5 23.5 L11.5 22.2 L8 14.5 L14.5 14.5 Z" fill={SHEET} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
}

export function TalkReel() {
  const [sayer] = useState(() => reelEngine(14));
  const [talker] = useState(() => reelEngine(14));
  const [softie] = useState(() => reelEngine(14));
  const t = useClock();

  useScript(
    LINES.map((line) => ({ at: line.at, run: () => sayer.send({ type: 'say', text: line.text, emotion: line.emotion, ms: line.ms }) })),
  );
  const exchange = useMemo(() => exchangeSteps(talker), [talker]);
  useScript(exchange);

  const phase = t < LISTEN_AT + 2_300 ? 'LISTENING' : t < LISTEN_AT + 3_300 ? 'THINKING' : 'SPEAKING';
  const phaseJp = t < LISTEN_AT + 2_300 ? '聞いている' : t < LISTEN_AT + 3_300 ? '考え中' : '話す';
  const talking = t >= LISTEN_AT;
  // Behind the avatar while it is happy: manga focus lines, boiling every few frames.
  const joy = window01(t, 400, 3_100, 200, 300);

  return (
    <Reel width={W} height={H} ms={MS} inputs={INPUTS}>
      {/* Panel 1: saying. */}
      <Panel
        poly={P1}
        back={joy > 0 ? <g opacity={joy * 0.5}><FocusLines cx={C1.x} cy={C1.y} seed={Math.floor(t / 120)} inner={74} count={30} /></g> : undefined}
      >
        <div className="mg-spot" style={{ left: C1.x - SIZE / 2, top: C1.y - SIZE / 2, width: SIZE, height: SIZE }}>
          <Maru engine={sayer} size={SIZE} trackCursor={false} announce={false} behavior={STILL} />
        </div>
      </Panel>

      {/* Panel 2: listening, then speaking. */}
      <Panel poly={P2} fill="tone">
        <div className="mg-spot" style={{ left: C2.x - SIZE / 2, top: C2.y - SIZE / 2, width: SIZE, height: SIZE }}>
          <Maru engine={talker} size={SIZE} trackCursor={false} announce={false} behavior={STILL} />
        </div>
      </Panel>

      {/* Panel 3: soft body, with a cape. */}
      <Panel poly={P3}>
        <div id="jelly" className="mg-spot" style={{ left: C3.x - SIZE / 2, top: C3.y - SIZE / 2, width: SIZE, height: SIZE }}>
          <Maru engine={softie} size={SIZE} trackCursor={false} announce={false} behavior={SOFT} look={CAPE} />
        </div>
      </Panel>

      <Overlay>
        <ChapterTitle x={40} y={64} jp="会話" en="TALKING & SOFT BODY" sub="IT SAYS IT, ANSWERS IT, AND TAKES A POKE" size={50} />

        {/* Panel 1 */}
        <Caption x={48} y={164} jp="言う" en="SAYING" />
        {LINES.map((line) => (
          <g key={line.jp}>
            <Caption x={48} y={476} jp={line.jp} en={line.en} opacity={window01(t, line.at, line.at + line.ms, 120, 200)} />
            <Sfx text={line.sfx} x={C1.x + 60} y={C1.y - 4} size={24} rotate={-8} opacity={flash(t, line.at, line.ms)} />
          </g>
        ))}

        {/* Panel 2 */}
        <Caption x={452} y={164} jp="聞く・話す" en="LISTENING → SPEAKING" />
        {talking && <Caption x={452} y={476} jp={phaseJp} en={phase} />}
        <Sfx text="ウーン" x={C2.x + 58} y={C2.y - 6} size={22} rotate={6} opacity={window01(t, LISTEN_AT + 2_350, LISTEN_AT + 3_300, 120, 200)} />

        {/* Panel 3 */}
        <Caption x={876} y={164} jp="ぷるぷる" en="SOFT BODY" />
        <Caption x={876} y={476} jp="水風船" en="A WATER BALLOON, WITH A CAPE" opacity={window01(t, 1_000, MS, 200, 200)} />
        {POKES.map((poke, i) => {
          const x = C3.x + poke.dx;
          const y = C3.y + poke.dy;
          return (
            <g key={poke.at}>
              <Ripple x={x} y={y} t={t} at={poke.at} />
              <Pointer x={x} y={y} t={t} at={poke.at} />
              <Sfx
                text={i % 2 === 0 ? 'ツン' : 'ポヨン'}
                x={i % 2 === 0 ? C3.x + 66 : C3.x - 118}
                y={i % 2 === 0 ? C3.y - 42 : C3.y + 44}
                size={22}
                rotate={i % 2 ? 7 : -7}
                opacity={flash(t, poke.at + 40, 300)}
              />
            </g>
          );
        })}
        <Sfx text="クラクラ" x={C3.x - 92} y={C3.y - 74} size={24} rotate={-8} fill={RED} opacity={window01(t, POKES[3]!.at + 60, MS, 120, 200)} />
      </Overlay>
    </Reel>
  );
}
