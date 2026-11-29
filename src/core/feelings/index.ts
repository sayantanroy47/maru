/** Every built-in feeling, by name: how each is acted. One file each, beside this one. */
import type { Emotion } from '../events';
import type { BuiltInFeeling } from './act';
import { joyFeeling } from './joy';
import { laughFeeling } from './laugh';
import { loveFeeling } from './love';
import { proudFeeling } from './proud';
import { determinedFeeling } from './determined';
import { greetFeeling } from './greet';
import { yesFeeling } from './yes';
import { noFeeling } from './no';
import { shockFeeling } from './shock';
import { confusedFeeling } from './confused';
import { nervousFeeling } from './nervous';
import { embarrassedFeeling } from './embarrassed';
import { sadFeeling } from './sad';
import { cryFeeling } from './cry';
import { angryFeeling } from './angry';
import { sleepyFeeling } from './sleepy';
import { relievedFeeling } from './relieved';
import { smugFeeling } from './smug';
import { curiousFeeling } from './curious';
import { boredFeeling } from './bored';
import { aweFeeling } from './awe';
import { disgustFeeling } from './disgust';
import { mischiefFeeling } from './mischief';
import { gratefulFeeling } from './grateful';
import { excitedFeeling } from './excited';
import { scaredFeeling } from './scared';
import { sulkFeeling } from './sulk';
import { shyFeeling } from './shy';
import { exhaustedFeeling } from './exhausted';
import { panicFeeling } from './panic';

export const BUILT_IN_FEELINGS: Readonly<Record<Emotion, BuiltInFeeling>> = {
  joy: joyFeeling,
  laugh: laughFeeling,
  love: loveFeeling,
  proud: proudFeeling,
  determined: determinedFeeling,
  greet: greetFeeling,
  yes: yesFeeling,
  no: noFeeling,
  shock: shockFeeling,
  confused: confusedFeeling,
  nervous: nervousFeeling,
  embarrassed: embarrassedFeeling,
  sad: sadFeeling,
  cry: cryFeeling,
  angry: angryFeeling,
  sleepy: sleepyFeeling,
  relieved: relievedFeeling,
  smug: smugFeeling,
  curious: curiousFeeling,
  bored: boredFeeling,
  awe: aweFeeling,
  disgust: disgustFeeling,
  mischief: mischiefFeeling,
  grateful: gratefulFeeling,
  excited: excitedFeeling,
  scared: scaredFeeling,
  sulk: sulkFeeling,
  shy: shyFeeling,
  exhausted: exhaustedFeeling,
  panic: panicFeeling,
};
