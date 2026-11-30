/**
 * Frame parity for every built-in feeling, acted in motion and with motion
 * reduced, at its own length and stretched, from idle and in the middle of a
 * turn (where a feeling plays over the work). See `record.ts`.
 */
import { describe, expect, it } from 'vitest';
import { EMOTIONS, EMOTION_MS, type Emotion } from '../src/core/events';
import { layout, record, type Take } from './record';

function acted(emotion: Emotion, still: boolean): Take {
  return {
    name: `${emotion}${still ? ', still' : ''}`,
    options: { still },
    script(rec) {
      rec.run(300);
      rec.send({ type: 'express', emotion });
      rec.run(EMOTION_MS[emotion] + 900);
    },
  };
}

const STRETCHED: readonly Emotion[] = ['joy', 'cry', 'nervous', 'proud', 'angry', 'love'];

function stretched(emotion: Emotion): Take {
  return {
    name: `${emotion}, 5 s`,
    script(rec) {
      rec.run(300);
      rec.send({ type: 'express', emotion, ms: 5_000 });
      rec.run(5_900);
    },
  };
}

function overWork(emotion: Emotion): Take {
  return {
    name: `${emotion}, during a turn`,
    script(rec) {
      rec.send({ type: 'message_sent' });
      rec.send({ type: 'tool_start', id: 't', kind: 'edit' });
      rec.run(800);
      rec.send({ type: 'express', emotion });
      rec.run(EMOTION_MS[emotion] + 400);
      rec.send({ type: 'tool_end', id: 't', ok: true });
      rec.send({ type: 'turn_done' });
      rec.run(1_500);
    },
  };
}

/**
 * A feeling acted where something else also wants its hands, its eyes or the
 * air around it: waving for an answer, powered up, celebrating, or the turn
 * just failed. The order those take turns in is part of how it looks.
 */
function inContext(emotion: Emotion, context: 'waving' | 'powered' | 'celebrating' | 'failed'): Take {
  return {
    name: `${emotion}, ${context}`,
    script(rec) {
      const { sim } = rec;
      if (context === 'waving') {
        sim.send({ type: 'message_sent' });
        sim.send({ type: 'needs_input', reason: 'approval' });
        // The first wave comes after 20 s.
        sim.run(20_100);
      } else if (context === 'powered') {
        sim.send({ type: 'power_up' });
        sim.run(2_000);
      } else if (context === 'celebrating') {
        sim.run(300);
        rec.send({ type: 'celebrate' });
        rec.run(900);
      } else {
        sim.send({ type: 'message_sent' });
        sim.run(400);
        rec.send({ type: 'turn_failed' });
        rec.run(300);
      }
      rec.send({ type: 'express', emotion });
      rec.run(EMOTION_MS[emotion] + 600);
    },
  };
}

const CONTEXTS = ['waving', 'powered', 'celebrating', 'failed'] as const;

const TAKES: readonly Take[] = [
  ...EMOTIONS.flatMap((emotion) => [acted(emotion, false), acted(emotion, true)]),
  ...STRETCHED.map(stretched),
  ...EMOTIONS.map(overWork),
  ...EMOTIONS.flatMap((emotion) => CONTEXTS.map((context) => inContext(emotion, context))),
  {
    name: 'said with a feeling',
    script(rec) {
      rec.run(300);
      rec.send({ type: 'say', text: 'Tests passed', emotion: 'proud' });
      rec.run(3_000);
      rec.send({ type: 'say', text: '2 failing', emotion: 'nervous' });
      rec.run(3_000);
    },
  },
];

describe('feelings draw exactly as before', () => {
  it.each(TAKES.map((take) => [take.name, take] as const))('%s', (_name, take) => {
    const { digest, seen } = record(take);
    expect(seen.frames).toBeGreaterThan(60);
    expect(layout(digest)).toMatchSnapshot();
  });

  it('every built-in feeling is really acted in its take', () => {
    for (const emotion of EMOTIONS) {
      expect(record(acted(emotion, false)).seen.emotions.has(emotion), emotion).toBe(true);
    }
  });

  it('a take is the same every time it is played', () => {
    const take = acted('panic', false);
    expect(record(take).digest).toBe(record(take).digest);
  });
});
