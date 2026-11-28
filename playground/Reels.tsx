import { useEffect, useState, type ComponentType } from 'react';
import { PerchReel } from './reels/PerchReel';
import { SuperpowersReel } from './reels/SuperpowersReel';
import { WardrobeReel } from './reels/WardrobeReel';
import { PastimesReel } from './reels/PastimesReel';
import { SleepReel } from './reels/SleepReel';
import { TalkReel } from './reels/TalkReel';

/**
 * The README's animations, one page each: #reel/perch, #reel/superpowers,
 * #reel/wardrobe, #reel/pastimes, #reel/sleep, #reel/talk. In the playground a
 * reel plays and plays again; tools/reel.mjs records one frame by frame.
 */
export const REELS: Record<string, ComponentType> = {
  perch: PerchReel,
  superpowers: SuperpowersReel,
  wardrobe: WardrobeReel,
  pastimes: PastimesReel,
  sleep: SleepReel,
  talk: TalkReel,
};

/** Sent by a reel when it has finished, so it can be played again from the top. */
export const REEL_END = 'reel:end';

export function Reels({ name }: { name: string }) {
  const [round, setRound] = useState(0);
  useEffect(() => {
    const again = () => setRound((n) => n + 1);
    window.addEventListener(REEL_END, again);
    return () => window.removeEventListener(REEL_END, again);
  }, []);
  const Scene = REELS[name];
  if (!Scene) {
    return (
      <p style={{ font: '14px system-ui', padding: 16 }}>
        No reel called “{name}”. There are: {Object.keys(REELS).join(', ')}.
      </p>
    );
  }
  return <Scene key={round} />;
}
