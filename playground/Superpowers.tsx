import { useEffect, useRef, useState } from 'react';
import { DEFAULT_CONFIG, Maru, PALETTES, SUPERPOWERS, SUPERPOWER_NAMES, superpowerTitle, useAvatarEngine, type PaletteName } from '../src';

const SIZES = [32, 40, 44, 60, 96, 140] as const;
/** What the moves can be framed for: 0 is exactly as written. */
const STAGES = [0, 60, 80, 110, 140] as const;
/** A breath between two moves when playing them all. */
const GAP_MS = 900;

/**
 * Every superpower on a stage of its own: big, with room round it, one click
 * each, or all of them one after another.
 */
export function Superpowers() {
  const avatar = useAvatarEngine({ sleepAfterMs: 36_000_000 });
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [palette, setPalette] = useState<PaletteName | 'classic'>('classic');
  const [size, setSize] = useState<number>(140);
  const [framedFor, setFramedFor] = useState<number>(DEFAULT_CONFIG.behavior.superpowerStage);
  const [playing, setPlaying] = useState<string | null>(null);
  /** Where "play all" has got to, or null when it is not running. */
  const [queue, setQueue] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // The avatar says which one it is performing on its root element.
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const read = () => setPlaying(node.querySelector<HTMLElement>('[data-superpower]')?.dataset.superpower ?? null);
    const watch = new MutationObserver(read);
    watch.observe(node, { subtree: true, attributes: true, attributeFilter: ['data-superpower'] });
    read();
    return () => watch.disconnect();
  }, []);

  // Play all: one, wait for it and a breath, the next.
  useEffect(() => {
    if (queue === null) return;
    const name = SUPERPOWER_NAMES[queue];
    if (!name) {
      setQueue(null);
      return;
    }
    avatar.send({ type: 'superpower', name });
    const timer = window.setTimeout(() => setQueue(queue + 1), (SUPERPOWERS[name]?.ms ?? 4_000) + GAP_MS);
    return () => window.clearTimeout(timer);
  }, [avatar, queue]);

  const play = (name?: string) => {
    setQueue(null);
    avatar.send(name ? { type: 'superpower', name } : { type: 'superpower' });
  };

  return (
    <div className="page">
      <header className="masthead">
        <h1>Superpowers</h1>
        <p>
          {SUPERPOWER_NAMES.length} special moves. Click one, or right-click the avatar for one at random.{' '}
          <a href="#">Back to the playground</a>
          {' · '}
          <button type="button" className="linkish" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            Switch to {theme === 'dark' ? 'light' : 'dark'}
          </button>
        </p>
      </header>

      <div className="super-stage" ref={stage}>
        <div className="super-spot">
          <Maru
            engine={avatar}
            size={size}
            palette={palette === 'classic' ? undefined : palette}
            behavior={{ superpowers: true, pastimes: false, superpowerStage: framedFor }}
            label="Buddy"
          />
        </div>
        <div className="super-now" aria-live="polite">
          {playing ? superpowerTitle(playing) : queue !== null ? '…' : 'idle'}
        </div>
      </div>

      <div className="super-bar">
        <button type="button" className="primary" onClick={() => play()}>
          Surprise me
        </button>
        {queue === null ? (
          <button type="button" onClick={() => setQueue(0)}>
            Play all
          </button>
        ) : (
          <button type="button" onClick={() => setQueue(null)}>
            Stop ({Math.min(queue + 1, SUPERPOWER_NAMES.length)} of {SUPERPOWER_NAMES.length})
          </button>
        )}
        <label>
          Size{' '}
          <select value={size} onChange={(event) => setSize(Number(event.target.value))}>
            {SIZES.map((px) => (
              <option key={px} value={px}>
                {px} px
              </option>
            ))}
          </select>
        </label>
        <label title="How big an avatar the moves are framed for: smaller avatars keep their size in wide shots">
          Framed for{' '}
          <select value={framedFor} onChange={(event) => setFramedFor(Number(event.target.value))}>
            {STAGES.map((px) => (
              <option key={px} value={px}>
                {px === 0 ? 'as written' : `${px} px`}
              </option>
            ))}
          </select>
        </label>
        <label>
          Colour{' '}
          <select value={palette} onChange={(event) => setPalette(event.target.value as PaletteName)}>
            {(Object.keys(PALETTES) as PaletteName[]).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="super-grid">
        {SUPERPOWER_NAMES.map((name) => (
          <button key={name} type="button" title={name} aria-pressed={playing === name} onClick={() => play(name)}>
            {superpowerTitle(name)}
          </button>
        ))}
      </div>
    </div>
  );
}
