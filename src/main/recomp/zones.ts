import type { ZoneId } from '../../shared/zones';
import type { Location } from './logic/engine';
import type { RegionName } from './logic/generated/regions';

/**
 * Locations whose name says their zone better than their region does, checked before the region.
 * The `Clock Town` region holds all of the town's checks, and the `Southern Swamp` region holds
 * the road to it. No prefix starts another, so the order doesn't matter.
 */
const namePrefixes: ReadonlyArray<{ readonly prefix: string; readonly zone: ZoneId }> = [
  // The Clock Tower's checks and the starting items are in South Clock Town, as in MM3D.
  { prefix: "Link's Inventory", zone: 'southClockTown' },
  { prefix: 'Clock Tower Happy Mask Salesman', zone: 'southClockTown' },
  { prefix: 'Before Clock Town', zone: 'southClockTown' },
  { prefix: 'Top of Clock Tower', zone: 'southClockTown' },
  { prefix: 'South Clock Town', zone: 'southClockTown' },
  { prefix: 'Clock Town Postbox', zone: 'southClockTown' },

  { prefix: 'North Clock Town', zone: 'northClockTown' },
  { prefix: 'Keaton Quiz', zone: 'northClockTown' },
  // The Bombers' game starts by the tree in North Clock Town.
  { prefix: 'Clock Town Hide-and-Seek', zone: 'northClockTown' },
  // Tingle's maps all sit in the `Clock Town` region, wherever he's selling them.
  { prefix: 'Tingle ', zone: 'northClockTown' },

  { prefix: 'East Clock Town', zone: 'eastClockTown' },
  { prefix: "Bomber's Hideout", zone: 'eastClockTown' },
  { prefix: 'Milk Bar', zone: 'eastClockTown' },

  { prefix: 'West Clock Town', zone: 'westClockTown' },
  { prefix: 'Clock Town Trading Post', zone: 'westClockTown' },
  { prefix: 'Clock Town Bomb Shop', zone: 'westClockTown' },
  { prefix: 'Curiosity Shop', zone: 'westClockTown' },

  { prefix: 'Laundry Pool', zone: 'laundryPool' },
  { prefix: 'Stock Pot Inn', zone: 'stockPotInn' },
  { prefix: 'Oath to Order', zone: 'moon' },

  { prefix: 'Road to Swamp', zone: 'roadToSouthernSwamp' },
  { prefix: 'Swamp Shooting Gallery', zone: 'roadToSouthernSwamp' },
  // The butler's race starts in the Deku Shrine, which the `Southern Swamp (Deku Palace)` region
  // holds.
  { prefix: 'Deku Palace', zone: 'dekuPalace' },
  // The apworld files Snowhead's Great Fairy under `Snowhead Temple`, though the fountain sits in
  // Snowhead outside the temple.
  { prefix: 'Snowhead Great Fairy', zone: 'snowhead' }
];

/**
 * Each logic region's zone, for locations no name prefix sorts. Regions with no locations are here
 * too, so a new apworld version that adds one fails the type check.
 */
const regionZones: Record<RegionName, ZoneId> = {
  // `Clock Town` is left to the name prefixes, so a new town check shows in Other rather than in
  // the wrong part of town.
  Menu: 'other',
  'Clock Town': 'other',
  'The Moon': 'moon',
  'Trading Post': 'westClockTown',
  "Bomber's Hideout": 'eastClockTown',
  'Astral Observatory': 'eastClockTown',
  'Astral Observatory (Outside)': 'eastClockTown',
  'Termina Field': 'terminaField',
  'Southern Swamp': 'southernSwamp',
  'Southern Swamp (Deku Palace)': 'southernSwamp',
  'Swamp Spider House': 'swampSpiderHouse',
  'Deku Palace': 'dekuPalace',
  Woodfall: 'woodfall',
  'Woodfall Temple': 'woodfallTemple',
  'Milk Road': 'milkRoad',
  'Gorman Brothers Track': 'milkRoad',
  'Romani Ranch': 'romaniRanch',
  'Path to Mountain Village': 'mountainVillage',
  'Mountain Village': 'mountainVillage',
  'Twin Islands': 'twinIslands',
  'Goron Village': 'goronVillage',
  'Goron Shrine': 'goronVillage',
  'Path to Snowhead': 'roadToSnowhead',
  Snowhead: 'snowhead',
  'Snowhead Temple': 'snowheadTemple',
  'Great Bay': 'greatBayCoast',
  'Ocean Spider House': 'oceanSpiderHouse',
  "Fisherman's House": 'greatBayCoast',
  "Pirates' Fortress": 'piratesFortress',
  "Pirates' Fortress Sewers": 'piratesFortress',
  "Pirates' Fortress (Interior)": 'piratesFortress',
  'Pinnacle Rock': 'pinnacleRock',
  'Zora Cape': 'zoraCape',
  'Zora Hall': 'zoraHall',
  'Great Bay Temple': 'greatBayTemple',
  'Road to Ikana': 'roadToIkana',
  'Ikana Graveyard': 'ikanaGraveyard',
  'Ikana Canyon': 'ikanaCanyon',
  'Secret Shrine': 'secretShrine',
  'Beneath the Well': 'beneathTheWell',
  'Ikana Castle': 'ikanaCastle',
  'Inside Ikana Castle': 'ikanaCastle',
  'Stone Tower': 'stoneTower',
  'Stone Tower Temple': 'stoneTowerTemple',
  'Stone Tower (Inverted)': 'stoneTower',
  'Stone Tower Temple (Inverted)': 'stoneTowerTemple'
};

/**
 * Sorts an apworld location into its zone: by its name's prefix where one matches, otherwise by its
 * logic region.
 *
 * @param location - A location from the generated logic.
 * @returns Its zone, or `other` for a `Clock Town` check no prefix matches.
 */
export const placeInZone = (location: Pick<Location, 'name' | 'region'>): ZoneId =>
  namePrefixes.find(({ prefix }) => location.name.startsWith(prefix))?.zone ??
  regionZones[location.region];
