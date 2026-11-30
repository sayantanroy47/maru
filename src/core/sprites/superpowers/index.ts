/**
 * Every drawing the superpowers use, one file for each set of moves, named
 * as the moves' own file is under ../../superpowers/. Nothing in the base
 * library imports this file's values, only its types, so these drawings stay
 * out of a bundle until the superpowers are loaded (see `loadSuperpowers` in
 * ../../superpowers.ts).
 */
import type { Shape } from '../../shapes';
import { SPRITES as goldenTransformation } from './golden-transformation';
import { SPRITES as energyWaveAndFusion } from './energy-wave-and-fusion';
import { SPRITES as calmSorcererAndShopkeeper } from './calm-sorcerer-and-shopkeeper';
import { SPRITES as woodblockSwordStyles } from './woodblock-sword-styles';
import { SPRITES as wallGiantsAndSnaps } from './wall-giants-and-snaps';
import { SPRITES as spiralBeamAndWishDragon } from './spiral-beam-and-wish-dragon';
import { SPRITES as salutesArmourAndFuses } from './salutes-armour-and-fuses';
import { SPRITES as shadowHoundsAndRifle } from './shadow-hounds-and-rifle';
import { SPRITES as monsterHunters } from './monster-hunters';
import { SPRITES as goldenCloudAndSquad } from './golden-cloud-and-squad';
import { SPRITES as classicFighters } from './classic-fighters';
import { SPRITES as youngNinja } from './young-ninja';
import { SPRITES as ninjaAndMasters } from './ninja-and-masters';
import { SPRITES as rubberArmsAndThreeBlades } from './rubber-arms-and-three-blades';
import { SPRITES as posesAndSpirits } from './poses-and-spirits';
import { SPRITES as modernAction } from './modern-action';
import { SPRITES as staffsAndBlades } from './staffs-and-blades';
import { SPRITES as dailyFireAndRewind } from './daily-fire-and-rewind';
import { SPRITES as machinesAndMechs } from './machines-and-mechs';
import { SPRITES as machinesAndBarriers } from './machines-and-barriers';
import { SPRITES as cyborgsAndForestSpirits } from './cyborgs-and-forest-spirits';
import { SPRITES as journeysAndMountainRoads } from './journeys-and-mountain-roads';
import { SPRITES as sports } from './sports';
import { SPRITES as schemers } from './schemers';
import { SPRITES as dancesAndComedy } from './dances-and-comedy';
import { SPRITES as sorceryAndHitmen } from './sorcery-and-hitmen';
import { SPRITES as gatesShieldsAndTricks } from './gates-shields-and-tricks';
import { SPRITES as swordStylesAndABean } from './sword-styles-and-a-bean';
import { SPRITES as greatBeamsAndSpheres } from './great-beams-and-spheres';
import { SPRITES as goldenFormsAndGods } from './golden-forms-and-gods';
import { SPRITES as breathingSwordForms } from './breathing-sword-forms';
import { SPRITES as nightSwordsmen } from './night-swordsmen';
import { SPRITES as sorceryDomains } from './sorcery-domains';
import { SPRITES as transmutesAndTeachers } from './transmutes-and-teachers';
import { SPRITES as spiralsSpearsAndMoon } from './spirals-spears-and-moon';
import { SPRITES as harpoonsAndCocoons } from './harpoons-and-cocoons';
import { SPRITES as scarfChargeAndGiants } from './scarf-charge-and-giants';
import { SPRITES as retiredHitmen } from './retired-hitmen';

/** The name of any drawing a superpower uses. */
export type SuperSpriteKind =
  | keyof typeof goldenTransformation
  | keyof typeof energyWaveAndFusion
  | keyof typeof calmSorcererAndShopkeeper
  | keyof typeof woodblockSwordStyles
  | keyof typeof wallGiantsAndSnaps
  | keyof typeof spiralBeamAndWishDragon
  | keyof typeof salutesArmourAndFuses
  | keyof typeof shadowHoundsAndRifle
  | keyof typeof monsterHunters
  | keyof typeof goldenCloudAndSquad
  | keyof typeof classicFighters
  | keyof typeof youngNinja
  | keyof typeof ninjaAndMasters
  | keyof typeof rubberArmsAndThreeBlades
  | keyof typeof posesAndSpirits
  | keyof typeof modernAction
  | keyof typeof staffsAndBlades
  | keyof typeof dailyFireAndRewind
  | keyof typeof machinesAndMechs
  | keyof typeof machinesAndBarriers
  | keyof typeof cyborgsAndForestSpirits
  | keyof typeof journeysAndMountainRoads
  | keyof typeof sports
  | keyof typeof schemers
  | keyof typeof dancesAndComedy
  | keyof typeof sorceryAndHitmen
  | keyof typeof gatesShieldsAndTricks
  | keyof typeof swordStylesAndABean
  | keyof typeof greatBeamsAndSpheres
  | keyof typeof goldenFormsAndGods
  | keyof typeof breathingSwordForms
  | keyof typeof nightSwordsmen
  | keyof typeof sorceryDomains
  | keyof typeof transmutesAndTeachers
  | keyof typeof spiralsSpearsAndMoon
  | keyof typeof harpoonsAndCocoons
  | keyof typeof scarfChargeAndGiants
  | keyof typeof retiredHitmen;

/** Every superpower drawing, by name. */
export const SUPER_SPRITES: Record<SuperSpriteKind, readonly Shape[]> = {
  ...goldenTransformation,
  ...energyWaveAndFusion,
  ...calmSorcererAndShopkeeper,
  ...woodblockSwordStyles,
  ...wallGiantsAndSnaps,
  ...spiralBeamAndWishDragon,
  ...salutesArmourAndFuses,
  ...shadowHoundsAndRifle,
  ...monsterHunters,
  ...goldenCloudAndSquad,
  ...classicFighters,
  ...youngNinja,
  ...ninjaAndMasters,
  ...rubberArmsAndThreeBlades,
  ...posesAndSpirits,
  ...modernAction,
  ...staffsAndBlades,
  ...dailyFireAndRewind,
  ...machinesAndMechs,
  ...machinesAndBarriers,
  ...cyborgsAndForestSpirits,
  ...journeysAndMountainRoads,
  ...sports,
  ...schemers,
  ...dancesAndComedy,
  ...sorceryAndHitmen,
  ...gatesShieldsAndTricks,
  ...swordStylesAndABean,
  ...greatBeamsAndSpheres,
  ...goldenFormsAndGods,
  ...breathingSwordForms,
  ...nightSwordsmen,
  ...sorceryDomains,
  ...transmutesAndTeachers,
  ...spiralsSpearsAndMoon,
  ...harpoonsAndCocoons,
  ...scarfChargeAndGiants,
  ...retiredHitmen,
};
