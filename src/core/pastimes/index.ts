/** Every built-in pastime, by name, one file each beside this one. */
import type { PastimeName } from '../events';
import type { BuiltInPastime } from '../pastime-kit';
import { coffeePastime } from './coffee';
import { cookiePastime } from './cookie';
import { gamePastime } from './game';
import { gumPastime } from './gum';
import { comicPastime } from './comic';
import { musicPastime } from './music';
import { planePastime } from './plane';
import { stretchPastime } from './stretch';
import { jugglePastime } from './juggle';
import { dozePastime } from './doze';
import { sneezePastime } from './sneeze';
import { bubblesPastime } from './bubbles';
import { selfiePastime } from './selfie';
import { balloonPastime } from './balloon';
import { umbrellaPastime } from './umbrella';
import { dancePastime } from './dance';
import { hiccupPastime } from './hiccup';
import { meditatePastime } from './meditate';
import { workoutPastime } from './workout';
import { butterflyPastime } from './butterfly';
import { plantPastime } from './plant';
import { stargazePastime } from './stargaze';
import { squeezePastime } from './squeeze';
import { teethPastime } from './teeth';
import { noodlesPastime } from './noodles';
import { moviePastime } from './movie';
import { fishingPastime } from './fishing';
import { kitePastime } from './kite';
import { paintingPastime } from './painting';
import { cardsPastime } from './cards';
import { magicPastime } from './magic';
import { teaPastime } from './tea';
import { origamiPastime } from './origami';
import { yoyoPastime } from './yoyo';
import { cubePastime } from './cube';
import { catPastime } from './cat';
import { icecreamPastime } from './icecream';
import { karaokePastime } from './karaoke';
import { soccerPastime } from './soccer';

/** In `PASTIMES` order. */
export const BUILT_IN_PASTIMES: Readonly<Record<PastimeName, BuiltInPastime>> = {
  coffee: coffeePastime,
  cookie: cookiePastime,
  game: gamePastime,
  gum: gumPastime,
  comic: comicPastime,
  music: musicPastime,
  plane: planePastime,
  stretch: stretchPastime,
  juggle: jugglePastime,
  doze: dozePastime,
  sneeze: sneezePastime,
  bubbles: bubblesPastime,
  selfie: selfiePastime,
  balloon: balloonPastime,
  umbrella: umbrellaPastime,
  dance: dancePastime,
  hiccup: hiccupPastime,
  meditate: meditatePastime,
  workout: workoutPastime,
  butterfly: butterflyPastime,
  plant: plantPastime,
  stargaze: stargazePastime,
  squeeze: squeezePastime,
  teeth: teethPastime,
  noodles: noodlesPastime,
  movie: moviePastime,
  fishing: fishingPastime,
  kite: kitePastime,
  painting: paintingPastime,
  cards: cardsPastime,
  magic: magicPastime,
  tea: teaPastime,
  origami: origamiPastime,
  yoyo: yoyoPastime,
  cube: cubePastime,
  cat: catPastime,
  icecream: icecreamPastime,
  karaoke: karaokePastime,
  soccer: soccerPastime,
};
