import { useState } from 'react';
import { Maru, SUPERPOWERS, SUPERPOWER_NAMES, superpowerTitle } from '../../src';
import { Caption, ChapterTitle, Overlay, Panel, Reel, SHEET, Seal, Sfx, Spot, box, easeOut, points, reelEngine, useClock, useScript, window01 } from '../manga';
import type { Poly } from '../manga';

/**
 * 必殺技 of every kind: a page of panels, each with its own Maru playing a
 * different move, all at once. The moves are released one after another,
 * right to left and top to bottom as a manga page is read. Each panel is
 * lettered with its move and flashes white on its release.
 */

const LEAN = 16;

interface Slot {
  id: string;
  /** The panel's box: left, top, width, height. */
  x: number;
  y: number;
  w: number;
  h: number;
  fill: 'sheet' | 'night';
  /** The avatar's width, in pixels. */
  size: number;
  /** When the move is asked for, in ms from the start of the reel. */
  at: number;
  /** When its release lands, in ms from the start of the reel: the flash. */
  release: number;
}

/** The page: a title column on the left, then three columns of panels. Each slot is in reading order. */
const SLOTS: Slot[] = [
  { id: 'fingerSnapFireBlast', x: 938, y: 12, w: 316, h: 240, fill: 'sheet', size: 150, at: 0, release: 3000 },
  { id: 'longHairAscension', x: 938, y: 266, w: 316, h: 150, fill: 'night', size: 120, at: 400, release: 3900 },
  { id: 'giantRedSphereBlast', x: 938, y: 430, w: 316, h: 158, fill: 'sheet', size: 120, at: 800, release: 4800 },
  { id: 'guidingSpiritWave', x: 594, y: 12, w: 330, h: 170, fill: 'sheet', size: 120, at: 1700, release: 5700 },
  { id: 'frostAndFlameHalves', x: 594, y: 196, w: 330, h: 210, fill: 'sheet', size: 130, at: 2000, release: 6600 },
  { id: 'purpleWaveCannon', x: 594, y: 420, w: 330, h: 168, fill: 'night', size: 150, at: 3200, release: 7500 },
  { id: 'mirrorStepMerge', x: 330, y: 12, w: 250, h: 270, fill: 'sheet', size: 140, at: 3700, release: 8400 },
  { id: 'voidRealmShatter', x: 330, y: 296, w: 250, h: 292, fill: 'night', size: 150, at: 4800, release: 9300 },
];

const FLASH_RISE = 40;
const FLASH_FALL = 260;
const FLASH = 0.45;

const poly = (slot: Slot): Poly => box(slot.x, slot.y, slot.w, slot.h, LEAN);

const BEHAVIOR = { roam: 0, pastimes: false, superpowers: true, superpowerStage: 110 };

/** One panel: its own Maru, asked for its move at its time. */
function Cell({ slot }: { slot: Slot }) {
  const [engine] = useState(() => reelEngine(14));
  useScript([{ at: slot.at, run: () => engine.send({ type: 'superpower', name: slot.id }) }]);
  return (
    <Panel poly={poly(slot)} fill={slot.fill}>
      <Spot x={slot.x + slot.w / 2} y={slot.y + slot.h / 2} size={slot.size * 2.6}>
        <Maru engine={engine} size={slot.size} trackCursor={false} interactive={false} announce={false} behavior={BEHAVIOR} />
      </Spot>
    </Panel>
  );
}

export function RouletteReel() {
  const t = useClock();
  return (
    <Reel width={1280} height={600} ms={10_400}>
      {SLOTS.map((slot) => (
        <Cell key={slot.id} slot={slot} />
      ))}

      <Overlay>
        {SLOTS.map((slot) => {
          const ms = SUPERPOWERS[slot.id]?.ms ?? 8_000;
          const flash = window01(t, slot.release, slot.release + FLASH_FALL, FLASH_RISE, FLASH_FALL) * FLASH;
          return (
            <g key={slot.id}>
              <Caption x={slot.x - LEAN + 10} y={slot.y + slot.h - 34} jp="必殺技" en={superpowerTitle(slot.id).toUpperCase()} opacity={window01(t, slot.at, slot.at + ms, 200, 300)} />
              {flash > 0 && <polygon points={points(poly(slot))} fill={SHEET} opacity={flash} />}
            </g>
          );
        })}

        <g opacity={easeOut(t / 400)}>
          <ChapterTitle x={24} y={104} jp="技の数々" en="ONE AT RANDOM" sub={`${SUPERPOWER_NAMES.length} MOVES · HERE ARE ${SLOTS.length} OF THEM`} size={64} />
        </g>
        <Seal x={236} y={300} top="必" bottom="殺" rotate={5} size={64} />
        <Sfx text="ドドド" x={30} y={560} size={40} rotate={-6} opacity={window01(t, 300, 10_400, 300, 300)} />
      </Overlay>
    </Reel>
  );
}
