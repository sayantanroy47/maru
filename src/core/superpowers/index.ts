/** Every superpower, one file for each set of moves, named by what is in it. */
import type { SuperpowerDef } from '../superpower-kit';
import { MOVES as goldenTransformation } from './golden-transformation';
import { MOVES as energyWaveAndFusion } from './energy-wave-and-fusion';
import { MOVES as calmSorcererAndShopkeeper } from './calm-sorcerer-and-shopkeeper';
import { MOVES as woodblockSwordStyles } from './woodblock-sword-styles';
import { MOVES as wallGiantsAndSnaps } from './wall-giants-and-snaps';
import { MOVES as spiralBeamAndWishDragon } from './spiral-beam-and-wish-dragon';
import { MOVES as salutesArmourAndFuses } from './salutes-armour-and-fuses';
import { MOVES as shadowHoundsAndRifle } from './shadow-hounds-and-rifle';
import { MOVES as monsterHunters } from './monster-hunters';
import { MOVES as goldenCloudAndSquad } from './golden-cloud-and-squad';
import { MOVES as classicFighters } from './classic-fighters';
import { MOVES as youngNinja } from './young-ninja';
import { MOVES as ninjaAndMasters } from './ninja-and-masters';
import { MOVES as rubberArmsAndThreeBlades } from './rubber-arms-and-three-blades';
import { MOVES as posesAndSpirits } from './poses-and-spirits';
import { MOVES as modernAction } from './modern-action';
import { MOVES as staffsAndBlades } from './staffs-and-blades';
import { MOVES as dailyFireAndRewind } from './daily-fire-and-rewind';
import { MOVES as machinesAndMechs } from './machines-and-mechs';
import { MOVES as machinesAndBarriers } from './machines-and-barriers';
import { MOVES as cyborgsAndForestSpirits } from './cyborgs-and-forest-spirits';
import { MOVES as journeysAndMountainRoads } from './journeys-and-mountain-roads';
import { MOVES as sports } from './sports';
import { MOVES as schemers } from './schemers';
import { MOVES as dancesAndComedy } from './dances-and-comedy';
import { MOVES as sorceryAndHitmen } from './sorcery-and-hitmen';
import { MOVES as gatesShieldsAndTricks } from './gates-shields-and-tricks';
import { MOVES as swordStylesAndABean } from './sword-styles-and-a-bean';
import { MOVES as greatBeamsAndSpheres } from './great-beams-and-spheres';
import { MOVES as goldenFormsAndGods } from './golden-forms-and-gods';
import { MOVES as breathingSwordForms } from './breathing-sword-forms';
import { MOVES as nightSwordsmen } from './night-swordsmen';
import { MOVES as sorceryDomains } from './sorcery-domains';
import { MOVES as transmutesAndTeachers } from './transmutes-and-teachers';
import { MOVES as spiralsSpearsAndMoon } from './spirals-spears-and-moon';
import { MOVES as harpoonsAndCocoons } from './harpoons-and-cocoons';
import { MOVES as scarfChargeAndGiants } from './scarf-charge-and-giants';
import { MOVES as retiredHitmen } from './retired-hitmen';

/** The sets one by one, so a test can catch a name used twice. */
export const SUPERPOWER_PACKS: readonly Record<string, SuperpowerDef>[] = [
  goldenTransformation,
  energyWaveAndFusion,
  calmSorcererAndShopkeeper,
  woodblockSwordStyles,
  wallGiantsAndSnaps,
  spiralBeamAndWishDragon,
  salutesArmourAndFuses,
  shadowHoundsAndRifle,
  monsterHunters,
  goldenCloudAndSquad,
  classicFighters,
  youngNinja,
  ninjaAndMasters,
  rubberArmsAndThreeBlades,
  posesAndSpirits,
  modernAction,
  staffsAndBlades,
  dailyFireAndRewind,
  machinesAndMechs,
  machinesAndBarriers,
  cyborgsAndForestSpirits,
  journeysAndMountainRoads,
  sports,
  schemers,
  dancesAndComedy,
  sorceryAndHitmen,
  gatesShieldsAndTricks,
  swordStylesAndABean,
  greatBeamsAndSpheres,
  goldenFormsAndGods,
  breathingSwordForms,
  nightSwordsmen,
  sorceryDomains,
  transmutesAndTeachers,
  spiralsSpearsAndMoon,
  harpoonsAndCocoons,
  scarfChargeAndGiants,
  retiredHitmen,
];
export const SUPERPOWERS: Record<string, SuperpowerDef> = Object.assign({}, ...SUPERPOWER_PACKS);
