import { describe, expect, it } from 'vitest';

import type { ZoneId } from '../../shared/zones';
import type { LocationName } from './logic/generated/locations';
import { locations } from './logic/generated/locations';
import { placeInZone } from './zones';

const zoneOf = (name: LocationName) => {
  const location = locations.find((location) => location.name === name);
  if (!location) throw new Error(`No location ${name}`);

  return placeInZone(location);
};

describe('placeInZone', () => {
  it('sorts every apworld location into a zone', () => {
    const unsorted = locations.filter((location) => placeInZone(location) === 'other');
    expect(unsorted.map((location) => location.name)).toEqual([]);
  });

  it.each<[LocationName, ZoneId]>([
    ["Link's Inventory (Kokiri Sword)", 'southClockTown'],
    ['Top of Clock Tower (Song of Time)', 'southClockTown'],
    ['Tingle Great Bay Map Purchase', 'northClockTown'],
    ['Clock Town Bomb Shop Item 1', 'westClockTown'],
    ['Milk Bar Show', 'eastClockTown'],
    ['Laundry Pool Curiosity Shop Salesman #1', 'laundryPool'],
    ['Stock Pot Inn Anju and Kafei', 'stockPotInn'],
    ['Oath to Order', 'moon'],
    ['Road to Swamp Tree HP', 'roadToSouthernSwamp'],
    ['Southern Swamp Song Tablet', 'southernSwamp'],
    ['Deku Palace Butler Race', 'dekuPalace'],
    ['Milk Road Gorman Ranch Race', 'milkRoad'],
    ['Snowhead Great Fairy Reward', 'snowhead'],
    ['Stone Tower Great Fairy Reward', 'ikanaCanyon'],
    ['Stone Tower Inverted Left Chest', 'stoneTower']
  ])('places %s in %s', (name, zone) => {
    expect(zoneOf(name)).toBe(zone);
  });

  it('folds the inverted temple into Stone Tower Temple', () => {
    const inverted = locations.filter(
      (location) => location.region === 'Stone Tower Temple (Inverted)'
    );
    expect(inverted.length).toBeGreaterThan(0);
    expect(new Set(inverted.map(placeInZone))).toEqual(new Set(['stoneTowerTemple']));
  });
});
