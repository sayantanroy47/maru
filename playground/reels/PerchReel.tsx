import { useMemo, useRef, useState } from 'react';
import { Maru } from '../../src';
import { ChapterTitle, INK, JP, LATIN, Overlay, Panel, RED, Reel, Sfx, SHEET, box, reelEngine, useClock, useScript, window01, type ReelInput } from '../manga';

/**
 * 足場, standing on your UI: a mock agent window whose panels come and go
 * above the composer. It hops up onto each one, falls when one goes, and is
 * then picked up and thrown across the page, off the edge and down again.
 */

const W = 1280;
const H = 560;
const MS = 11_400;
const APP = box(330, 22, 920, 516);

type Kind = 'approval' | 'note';

/** The drag and the throw, as real mouse input on the recorder's clock. */
const INPUTS: ReelInput[] = (() => {
  const list: ReelInput[] = [{ at: 7_400, type: 'down', selector: '.maru-svg' }];
  let at = 7_400;
  // Lifted up and to the left, slowly.
  for (let i = 0; i < 12; i++) list.push({ at: (at += 45), type: 'move', dx: -12, dy: -18 });
  // A wind-up back a little further.
  for (let i = 0; i < 4; i++) list.push({ at: (at += 40), type: 'move', dx: -12, dy: 2 });
  // Flung right, hard enough to reach the far side.
  for (let i = 0; i < 5; i++) list.push({ at: (at += 16), type: 'move', dx: 44, dy: -6 });
  list.push({ at: (at += 8), type: 'up', dx: 0, dy: 0 });
  return list;
})();
const THROWN = INPUTS[INPUTS.length - 1]!.at;

const STEPS: { jp: string; en: string; from: number; to: number }[] = [
  { jp: '出る', en: 'A PANEL APPEARS: IT HOPS UP', from: 1_100, to: 4_600 },
  { jp: '消える', en: 'IT GOES: IT FALLS', from: 4_600, to: 7_300 },
  { jp: '投げる', en: 'THROWN: OFF THE EDGE, DIZZY', from: 7_300, to: MS },
];

export function PerchReel() {
  const [engine] = useState(() => reelEngine(14));
  const composer = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const [panels, setPanels] = useState<Kind[]>([]);
  const t = useClock();

  useScript([
    { at: 1_100, run: () => setPanels(['approval']) },
    { at: 2_900, run: () => setPanels(['note', 'approval']) },
    { at: 4_600, run: () => setPanels(['approval']) },
    { at: 6_000, run: () => setPanels([]) },
  ]);

  const perch = useMemo(() => ({ home: composer, stack, align: 0.5 }), []);
  const behavior = useMemo(() => ({ roam: 0, pastimes: false, superpowers: false }), []);

  // Where it is now, for lettering beside it.
  const at = typeof document !== 'undefined' ? document.querySelector('.maru-svg')?.getBoundingClientRect() : undefined;
  const mx = at ? at.left + at.width / 2 : 780;
  const my = at ? at.top + at.height / 2 : 460;

  return (
    <Reel width={W} height={H} ms={MS} inputs={INPUTS}>
      <Panel poly={APP}>
        <div className="pr-app" style={{ left: 352, top: 64, width: 876, height: 456 }}>
          <div className="pr-lines">
            <div className="pr-line you">Rename the settings key and migrate the old ones.</div>
            <div className="pr-line agent">Renamed <code>avatarSize</code> to <code>size</code> in 4 files. One migration left to run.</div>
            <div className="pr-line agent short">Running the tests first.</div>
          </div>
          <div className="pr-stack" ref={stack}>
            {panels.map((kind) =>
              kind === 'approval' ? (
                <div key={kind} className="pr-panel">
                  <span>
                    Allow the agent to run <code>npm run migrate</code>?
                  </span>
                  <b className="pr-button primary">Approve</b>
                  <b className="pr-button">Deny</b>
                </div>
              ) : (
                <div key={kind} className="pr-panel note">
                  <span>✓ 214 tests passed</span>
                </div>
              ),
            )}
          </div>
          <div className="pr-composer" ref={composer}>
            <span>Ask anything…</span>
            <b className="pr-send">↑</b>
          </div>
        </div>
      </Panel>

      <Maru engine={engine} size={80} trackCursor={false} announce={false} perch={perch} behavior={behavior} />

      <Overlay>
        {/* The window's title bar. */}
        <g fontFamily={LATIN}>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={358 + i * 18} cy={43} r={5.5} fill={i === 0 ? RED : SHEET} stroke={INK} strokeWidth="2" />
          ))}
          <text x={790} y={48} textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="1.2" fill={INK}>
            agent · session
          </text>
          <line x1={336} y1={62} x2={1244} y2={62} stroke={INK} strokeWidth="2.5" />
        </g>

        <ChapterTitle x={40} y={86} jp="足場" en="STANDING ON YOUR UI" sub="IT RIDES WHAT IS ABOVE" size={74} />
        <text x={43} y={157} fontFamily={LATIN} fontWeight="700" fontSize="11" letterSpacing="2.2" fill={INK}>
          THE COMPOSER
        </text>

        {/* What is happening, as a list down the left, the current step lettered in red. */}
        {STEPS.map((step, i) => {
          const on = t >= step.from && t < step.to;
          return (
            <g key={step.jp} transform={`translate(40 ${226 + i * 92})`} opacity={on ? 1 : 0.38}>
              <text fontFamily={HEAVY_NUM} fontSize="40" fill={on ? RED : INK} stroke={INK} strokeWidth={on ? 1.5 : 0}>
                {i + 1}
              </text>
              <text x="40" y="-6" fontFamily={JP} fontWeight="700" fontSize="26" fill={INK}>
                {step.jp}
              </text>
              <text x="41" y="16" fontFamily={LATIN} fontWeight="700" fontSize="11" letterSpacing="1.6" fill={INK}>
                {step.en}
              </text>
            </g>
          );
        })}

        {/* Lettering at the moments it moves. */}
        <Sfx text="ピョン" x={mx + 46} y={my - 44} size={26} rotate={-10} opacity={window01(t, 1_350, 2_000) + window01(t, 3_150, 3_800)} />
        <Sfx text="ストン" x={mx + 48} y={my - 30} size={24} rotate={8} opacity={window01(t, 4_850, 5_600) + window01(t, 6_250, 7_000)} />
        <Sfx text="ブンッ" x={mx - 70} y={my - 50} size={34} rotate={-14} fill={RED} stroke={INK} opacity={window01(t, THROWN - 40, THROWN + 700, 60, 300)} />
        <Sfx text="クラクラ" x={mx + 44} y={my - 52} size={22} rotate={6} opacity={window01(t, 8_900, 10_700)} />

      </Overlay>
    </Reel>
  );
}

const HEAVY_NUM = "'Arial Black', 'Segoe UI Black', sans-serif";
