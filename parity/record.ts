/**
 * Frame parity: a fingerprint of everything the avatar draws in a scripted
 * situation, so content can be moved around inside the library without a
 * single frame changing.
 *
 * A take runs on the seeded simulator from `bench/sim.ts` (fake clock, the
 * avatar's own source of chance seeded), records every frame the animator
 * makes, and boils them down to one short hash per half second of play. The
 * hashes are kept as vitest snapshots next to the parity tests: a change that
 * alters what is drawn fails the take that shows it, and the position of the
 * first hash that differs says how far into the take it happened.
 *
 * Numbers are rounded to 1e-4 before hashing (well below anything visible),
 * so a port that only reorders arithmetic does not trip it, while any real
 * change in a pose, a prop or a particle does. The engine's inner life at the
 * end of the take is fingerprinted too, so what a feeling or a pastime does to
 * its mood is covered along with how it looks.
 */
import type { Frame } from '../src/core/animator';
import type { AvatarEvent } from '../src/core/events';
import { FRAME_MS, makeSim, type Sim, type SimOptions } from '../bench/sim';

/**
 * A running 64-bit fingerprint of text (two 32-bit lanes, mixed as in
 * cyrb53). Plain JavaScript, so the parity tests need nothing from Node.
 */
export class Fingerprint {
  private h1 = 0xdeadbeef;
  private h2 = 0x41c6ce57;

  update(text: string): this {
    let h1 = this.h1;
    let h2 = this.h2;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    this.h1 = h1;
    this.h2 = h2;
    return this;
  }

  /** Ten hex digits of it. */
  digest(): string {
    let h1 = this.h1;
    let h2 = this.h2;
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).slice(0, 10);
  }
}

/** Frames per hash: half a second at 60 frames a second. */
export const CHUNK_FRAMES = 30;

/** Round a number for hashing: 1e-4, with -0 folded into 0 and the non-finite kept apart. */
function round(value: number): number | string {
  if (!Number.isFinite(value)) return String(value);
  const r = Math.round(value * 1e4) / 1e4;
  return r === 0 ? 0 : r;
}

/** A frame as stable text: every number rounded, keys in the order the animator writes them. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => (typeof v === 'number' ? round(v) : v));
}

/** What a take saw, besides its fingerprint: so a test can check the take really played what it names. */
export interface Seen {
  pastimes: Set<string>;
  superpowers: Set<string>;
  emotions: Set<string>;
  states: Set<string>;
  frames: number;
}

/** A recorder hands a take's script the simulator, and hashes every frame it runs. */
export interface Recorder {
  readonly sim: Sim;
  send(event: AvatarEvent): void;
  /** Run this many milliseconds of frames, every one of them recorded. */
  run(ms: number): Frame;
  /** Run frames until `done` says so or `capMs` has passed; returns how long it ran. */
  runUntil(done: (frame: Frame) => boolean, capMs: number): number;
}

export interface Take {
  name: string;
  options?: SimOptions;
  script(rec: Recorder): void;
}

export interface Recording {
  /** One hash per `CHUNK_FRAMES` frames, then `|` and the hash of its inner life at the end. */
  digest: string;
  seen: Seen;
}

/** Play a take and fingerprint it. */
export function record(take: Take): Recording {
  const sim = makeSim(take.options);
  const seen: Seen = { pastimes: new Set(), superpowers: new Set(), emotions: new Set(), states: new Set(), frames: 0 };
  const chunks: string[] = [];
  let chunk = new Fingerprint();
  let inChunk = 0;

  const note = (frame: Frame): void => {
    chunk.update(canonical(frame));
    chunk.update('\n');
    seen.frames++;
    if (frame.pastime) seen.pastimes.add(frame.pastime);
    if (frame.superpower) seen.superpowers.add(frame.superpower);
    const snapshot = sim.engine.getSnapshot();
    if (snapshot.emotion) seen.emotions.add(snapshot.emotion);
    seen.states.add(snapshot.state);
    if (++inChunk === CHUNK_FRAMES) {
      chunks.push(chunk.digest());
      chunk = new Fingerprint();
      inChunk = 0;
    }
  };

  const rec: Recorder = {
    sim,
    send(event) {
      sim.send(event);
      chunk.update(`> ${canonical(event)}\n`);
    },
    run(ms) {
      let last = sim.frame();
      note(last);
      for (let done = FRAME_MS; done < ms; done += FRAME_MS) {
        last = sim.frame();
        note(last);
      }
      return last;
    },
    runUntil(done, capMs) {
      let ran = 0;
      while (ran < capMs) {
        const frame = sim.frame();
        note(frame);
        ran += FRAME_MS;
        if (done(frame)) break;
      }
      return ran;
    },
  };

  take.script(rec);
  if (inChunk > 0) chunks.push(chunk.digest());
  const life = new Fingerprint().update(canonical(sim.engine.getLife())).digest();
  return { digest: `${chunks.join(' ')} | ${life}`, seen };
}

/** Lay a digest out a few hashes to a line, so a snapshot diff points at the half second that changed. */
export function layout(digest: string): string {
  const [frames = '', life = ''] = digest.split(' | ');
  const hashes = frames.split(' ');
  const lines: string[] = [];
  for (let i = 0; i < hashes.length; i += 8) lines.push(`${String(i * CHUNK_FRAMES).padStart(5)}: ${hashes.slice(i, i + 8).join(' ')}`);
  lines.push(` life: ${life}`);
  return `\n${lines.join('\n')}\n`;
}
