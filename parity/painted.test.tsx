// @vitest-environment jsdom
/**
 * End-to-end parity: the real `<Maru>` component, mounted in a DOM, driven
 * frame by frame on the fake clock of the React test kit, with every frame's
 * markup fingerprinted. Where the other parity takes stop at the animator's
 * frames, these go through the painter and the stylesheet to what a page
 * actually shows: palettes, clothes, the speech bubble and all.
 *
 * Generated ids (React's `useId`) depend on what was mounted before, so they
 * are renamed by order of appearance before hashing: a take gives the same
 * fingerprint whether it runs alone or after the others.
 */
import { describe, expect, it } from 'vitest';
import { seeded } from '../bench/sim';
import { PALETTES, type PaletteName } from '../src/core/config';
import type { AvatarEvent } from '../src/core/events';
import { SUPERPOWER_NAMES } from '../src/core/superpowers';
import { Maru, type MaruProps } from '../src/react/Maru';
import { advance, clock, makeEngine, render, sendEvent, stub } from '../src/react/kit.test';
import { CHUNK_FRAMES, Fingerprint, layout } from './record';

const FRAME_MS = 1000 / 60;

/** Markup with its generated ids renamed in order of appearance. */
function steady(html: string): string {
  const ids: string[] = [];
  for (const match of html.matchAll(/\sid="([^"]+)"/g)) if (match[1] && !ids.includes(match[1])) ids.push(match[1]);
  let out = html;
  ids.forEach((id, i) => {
    out = out.split(id).join(`id-${i}`);
  });
  return out;
}

interface Painted {
  name: string;
  props?: Omit<MaruProps, 'engine'>;
  /** Events, each followed by how many milliseconds to play. */
  steps: readonly (readonly [AvatarEvent | null, number])[];
}

function paint(take: Painted): string {
  stub(Math, 'random', seeded(7));
  clock.now = 1_000;
  const engine = makeEngine();
  const { container } = render(<Maru engine={engine} size={64} {...take.props} />);
  const chunks: string[] = [];
  let chunk = new Fingerprint();
  let inChunk = 0;
  for (const [event, ms] of take.steps) {
    if (event) {
      sendEvent(engine, event);
      chunk.update(`> ${JSON.stringify(event)}\n`);
    }
    for (let done = 0; done < ms; done += FRAME_MS) {
      advance(FRAME_MS);
      chunk.update(steady(container.innerHTML));
      if (++inChunk === CHUNK_FRAMES) {
        chunks.push(chunk.digest());
        chunk = new Fingerprint();
        inChunk = 0;
      }
    }
  }
  if (inChunk > 0) chunks.push(chunk.digest());
  const life = new Fingerprint().update(JSON.stringify(engine.getLife())).digest();
  return `${chunks.join(' ')} | ${life}`;
}

const TAKES: readonly Painted[] = [
  { name: 'idle', steps: [[null, 1_500]] },
  ...(Object.keys(PALETTES) as PaletteName[]).map((palette): Painted => ({ name: `palette: ${palette}`, props: { palette }, steps: [[null, 500]] })),
  {
    name: 'a turn with tools, then joy',
    steps: [
      [{ type: 'message_sent' }, 300],
      [{ type: 'tool_start', id: 'a', kind: 'read' }, 500],
      [{ type: 'tool_start', id: 'b', kind: 'shell' }, 700],
      [{ type: 'tool_end', id: 'a', ok: true }, 200],
      [{ type: 'tool_end', id: 'b', ok: true }, 200],
      [{ type: 'turn_done' }, 1_500],
      [{ type: 'express', emotion: 'joy' }, 2_000],
    ],
  },
  { name: 'crying', steps: [[{ type: 'express', emotion: 'cry' }, 3_000]] },
  { name: 'saying something', steps: [[{ type: 'say', text: 'Tests passed', emotion: 'proud' }, 2_500]] },
  {
    name: 'coffee',
    props: { behavior: { pastimes: true, fidgets: 0 } },
    steps: [
      [null, 300],
      [{ type: 'pastime', name: 'coffee', version: 'good', mood: 'easy', feeling: 'joy' }, 9_000],
    ],
  },
  {
    name: 'a wizard falls asleep',
    props: { look: { outfit: 'wizard' }, behavior: { sleepStyle: 'signature' } },
    steps: [
      [null, 800],
      [{ type: 'sleep' }, 4_000],
    ],
  },
  {
    name: 'dressed piece by piece',
    props: { look: { wear: { head: 'crown', face: 'glasses', body: 'jersey', back: 'quiver' }, trailing: 'scarf' } },
    steps: [
      [null, 800],
      [{ type: 'flick' }, 1_500],
    ],
  },
  {
    name: 'a superpower',
    props: { behavior: { superpowers: true } },
    steps: [
      [null, 300],
      [{ type: 'superpower', name: SUPERPOWER_NAMES[0] }, 9_000],
    ],
  },
  {
    name: 'reduced motion',
    props: { reducedMotion: true },
    steps: [
      [{ type: 'message_sent' }, 300],
      [{ type: 'express', emotion: 'nervous' }, 1_500],
      [{ type: 'turn_failed' }, 1_500],
    ],
  },
];

describe('the mounted component paints exactly as before', () => {
  it.each(TAKES.map((take) => [take.name, take] as const))('%s', (_name, take) => {
    expect(layout(paint(take))).toMatchSnapshot();
  });

  it('a take paints the same however many were mounted before it', () => {
    const take = TAKES.find((t) => t.name === 'saying something')!;
    expect(paint(take)).toBe(paint(take));
  });
});
