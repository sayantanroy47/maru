import { createRoot, type Root } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { ArtBoard } from './ArtBoard';
import { Look } from './Look';
import { Playground } from './Playground';
import { SettingsDemo } from './SettingsDemo';
import { Superpowers } from './Superpowers';
import './playground.css';

/** #art shows every drawing large, #settings the settings panel, #super the superpowers; anything else is the playground. */
function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  if (hash.startsWith('#look?')) return <Look query={hash.slice(6)} />;
  if (hash === '#super') return <Superpowers />;
  return hash === '#art' ? <ArtBoard /> : hash === '#settings' ? <SettingsDemo /> : <Playground />;
}

// One root, kept across hot reloads of this file.
const slot = globalThis as { __playgroundRoot?: Root };
slot.__playgroundRoot ??= createRoot(document.getElementById('root')!);
slot.__playgroundRoot.render(<App />);
