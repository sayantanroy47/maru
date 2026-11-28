import { useEffect, useState, type ComponentType } from 'react';
import { FeelingsReel } from './reels/FeelingsReel';
import { BannerReel } from './reels/BannerReel';
import { PerchReel } from './reels/PerchReel';
import { RouletteReel } from './reels/RouletteReel';
import { SuperpowersReel } from './reels/SuperpowersReel';
import { WardrobeReel } from './reels/WardrobeReel';
import { PastimesReel } from './reels/PastimesReel';
import { SleepReel } from './reels/SleepReel';
import { TalkReel } from './reels/TalkReel';
import { StatesReel } from './reels/StatesReel';
import { DayReel } from './reels/DayReel';

/**
 * The README's animations, one page each: #reel/banner (the banner at the
 * top), #reel/states, feelings, perch, talk, pastimes, day, superpowers,
 * roulette, wardrobe and sleep. In the playground a reel plays and plays
 * again; tools/reel.mjs records one frame by frame.
 */
export const REELS: Record<string, ComponentType> = {
  banner: BannerReel,
  perch: PerchReel,
  superpowers: SuperpowersReel,
  roulette: RouletteReel,
  wardrobe: WardrobeReel,
  pastimes: PastimesReel,
  sleep: SleepReel,
  talk: TalkReel,
  states: StatesReel,
  feelings: FeelingsReel,
  day: DayReel,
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
