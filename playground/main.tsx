import { createRoot, type Root } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { loadSuperpowers } from '../src';
import { ArtBoard } from './ArtBoard';
import { Banner } from './Banner';
import { Look } from './Look';
import { Playground } from './Playground';
import { Reels } from './Reels';
import { SettingsDemo } from './SettingsDemo';
import { Superpowers } from './Superpowers';
import './playground.css';

/** #art shows every drawing large, #settings the settings panel, #super the superpowers, #banner the README banner, #reel/<name> its other animations; anything else is the playground. */
function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  if (hash.startsWith('#look?')) return <Look query={hash.slice(6)} />;
  if (hash === '#super') return <Superpowers />;
  if (hash === '#banner' || hash.startsWith('#banner?')) return <Banner query={hash.split('?')[1] ?? ''} />;
  if (hash.startsWith('#reel/')) return <Reels name={hash.slice(6)} />;
  return hash === '#art' ? <ArtBoard /> : hash === '#settings' ? <SettingsDemo /> : <Playground />;
}

// One root, kept across hot reloads of this file.
const slot = globalThis as { __playgroundRoot?: Root };
slot.__playgroundRoot ??= createRoot(document.getElementById('root')!);
// The pages list every superpower, so they are fetched before the first draw:
// the same fetch an avatar makes for itself the first time they are switched on.
void loadSuperpowers().finally(() => slot.__playgroundRoot?.render(<App />));
